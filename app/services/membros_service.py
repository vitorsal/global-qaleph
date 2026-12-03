# -*- coding: utf-8 -*-
"""
membros_service.py — Regras de negócio para gestão de membros e solicitações ao Comitê Gestor.
"""

import json
import logging
import re
import threading
import time
import uuid
from datetime import UTC, date, datetime, timedelta
from typing import Any

from fastapi import HTTPException
from sqlalchemy import func, text
from sqlalchemy.orm import Session

from app.core.events import dispatch
from app.models import ComiteRede, MembroComite, Notificacao, SolicitacaoComiteGestor
from app.schemas.membros import (
    PAPEIS_VALIDOS,
    AlterarMembroPayload,
    CadastrarMembroPayload,
    DesativarMembroPayload,
    SolicitarComiteGestorPayload,
    extrair_lattes_id,
    extrair_orcid_id,
)
from app.services import membros_repo
from app.services.redes_service import exigir_pode_gerir_rede


logger = logging.getLogger(__name__)

# Versão vigente do termo de consentimento LGPD (Form 9.9), gravada no aceite.
VERSAO_TERMO_LGPD = "2026.1"


def _resolver_comite_e_papel(membro_dados: dict[str, Any]) -> tuple[str, str] | None:
    """Mapeia papel/funcao_rede de membros-ui.js para (tipo_comite, papel_comite)."""
    funcao = (membro_dados.get("funcao_rede") or "").strip().lower()
    papel = (membro_dados.get("papel") or "").strip().lower()
    cargo = (membro_dados.get("cargo") or "").strip().lower()

    if funcao == "comite_gestor_ri":
        return ("GESTOR", "MEMBRO_RI")
    if funcao == "comite_gestor_prpg":
        return ("GESTOR", "MEMBRO_PRO_REITORIA")
    if papel == "comite_gestor":
        if "ri" in cargo or "internacional" in cargo:
            return ("GESTOR", "MEMBRO_RI")
        return ("GESTOR", "MEMBRO_PRO_REITORIA")
    if funcao == "coord_tema" or papel == "coord_tema":
        return ("ADMINISTRATIVO", "COORDENADOR_TEMA")
    if (
        funcao in ("representante_programa", "representante_ppg")
        or papel == "representante_programa"
    ):
        return ("ADMINISTRATIVO", "REPRESENTANTE_PROGRAMA")
    if funcao == "comite_administrativo" or papel == "comite_administrativo":
        return ("ADMINISTRATIVO", "MEMBRO_EXTERNO")
    return None


def _sincronizar_membro_comite(db: Session, rede: str, membro_dados: dict[str, Any]) -> None:
    """Sincroniza o vínculo de `membros_rede` com comites + membros_comite."""
    email = (membro_dados.get("email") or "").strip().lower()
    if not email:
        return

    ativo = membro_dados.get("ativo", True) is not False
    if not ativo:
        existentes = (
            db.query(MembroComite)
            .join(ComiteRede, MembroComite.comite_id == ComiteRede.id)
            .filter(ComiteRede.rede_id == rede, func.lower(MembroComite.email) == email)
            .all()
        )
        data_fim_val = None
        if membro_dados.get("data_fim"):
            try:
                data_fim_val = date.fromisoformat(str(membro_dados["data_fim"])[:10])
            except ValueError:
                data_fim_val = None
        for mc in existentes:
            mc.status = "encerrado"
            mc.data_fim = data_fim_val or date.today()
            mc.motivo_saida = membro_dados.get("motivo_saida") or "Encerramento de mandato"
            mc.atualizado_em = datetime.now(UTC)
        if existentes:
            db.commit()
        return

    mapeado = _resolver_comite_e_papel(membro_dados)
    if not mapeado:
        return

    tipo_comite, papel_comite = mapeado
    comite = (
        db.query(ComiteRede)
        .filter(ComiteRede.rede_id == rede, ComiteRede.tipo_comite == tipo_comite)
        .first()
    )
    if not comite:
        comite = ComiteRede(
            id=uuid.uuid4(),
            rede_id=rede,
            tipo_comite=tipo_comite,
            descricao=f"Comitê {tipo_comite.title()} da Rede {rede}",
            criado_em=datetime.now(UTC),
            atualizado_em=datetime.now(UTC),
        )
        db.add(comite)
        db.flush()

    ies = (membro_dados.get("ies_origem") or "REDE").strip().upper()
    nome = (membro_dados.get("nome") or email).strip()

    data_inicio_val = None
    if membro_dados.get("data_inicio"):
        try:
            data_inicio_val = date.fromisoformat(str(membro_dados["data_inicio"])[:10])
        except ValueError:
            data_inicio_val = None

    portaria_id = None
    doc = membro_dados.get("documento")
    if isinstance(doc, str) and len(doc) == 36:
        try:
            portaria_id = uuid.UUID(doc)
        except ValueError:
            portaria_id = None

    existente = (
        db.query(MembroComite)
        .join(ComiteRede, MembroComite.comite_id == ComiteRede.id)
        .filter(ComiteRede.rede_id == rede, func.lower(MembroComite.email) == email)
        .first()
    )
    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, rede, membro_dados.get("tema_id"), obrigatorio=False)
    if existente:
        existente.comite_id = comite.id
        existente.instituicao_id = ies
        existente.nome_representante = nome
        existente.cargo_institucional = membro_dados.get("cargo")
        existente.papel_comite = papel_comite
        existente.tema_id = tema_uuid
        existente.ppg_id = membro_dados.get("ppg")
        existente.funcao_rede = membro_dados.get("funcao_rede")
        existente.data_inicio = data_inicio_val
        existente.status = "ativo"
        existente.portaria_arquivo_id = portaria_id or existente.portaria_arquivo_id
        existente.atualizado_em = datetime.now(UTC)
    else:
        db.add(
            MembroComite(
                id=uuid.uuid4(),
                comite_id=comite.id,
                instituicao_id=ies,
                nome_representante=nome,
                cargo_institucional=membro_dados.get("cargo"),
                papel_comite=papel_comite,
                email=email,
                tema_id=tema_uuid,
                ppg_id=membro_dados.get("ppg"),
                funcao_rede=membro_dados.get("funcao_rede"),
                data_inicio=data_inicio_val,
                status="ativo",
                portaria_arquivo_id=portaria_id,
                criado_em=datetime.now(UTC),
                atualizado_em=datetime.now(UTC),
            )
        )
    db.commit()


def _parse_uuid_ou_none(valor: Any) -> uuid.UUID | None:
    if not valor:
        return None
    try:
        return uuid.UUID(str(valor))
    except (ValueError, TypeError):
        return None


def _obter_vinculo_para_mutacao(
    db: Session,
    rede: str,
    *,
    email: str | None = None,
    uid: str | None = None,
    vinculo_id: Any = None,
) -> tuple[dict[str, Any], str]:
    """Localiza o vínculo específico por `vinculo_id` (UUID) ou fallback legado por e-mail/uid."""
    vid = _parse_uuid_ou_none(vinculo_id)
    if vinculo_id is not None and str(vinculo_id).strip():
        if vid is None:
            raise HTTPException(
                status_code=422, detail="Identificador do vínculo (`vinculo_id`) inválido."
            )
        membro = membros_repo.obter_dict_por_id(db, rede, vid)
        if not membro:
            raise HTTPException(status_code=404, detail="Vínculo do membro não encontrado.")
        return membro, str(vid)

    uid_uuid = _parse_uuid_ou_none(uid)
    if uid_uuid is not None:
        membro = membros_repo.obter_dict_por_id(db, rede, uid_uuid)
        if membro:
            return membro, str(uid_uuid)

    doc_id = (uid or email or "").strip().lower()
    membro = membros_repo.obter_dict(db, rede, doc_id) if doc_id else None
    if not membro:
        raise HTTPException(status_code=404, detail="Membro não encontrado.")
    return membro, doc_id


def _validar_papel_responsavel_plano_acao(
    db: Session,
    rede: str,
    papel: str | None,
    *,
    projeto_id: str | None = None,
    data_inicio: str | None = None,
) -> None:
    """Seção 2.3: Coordenador de Projeto só é habilitado quando houver Projetos no exercício."""
    if papel != "responsavel_plano_acao":
        return
    from app.models.rede import Projeto
    from app.services.orcamento_service import rede_possui_projetos_no_exercicio

    exercicio_ref: int | None = None
    if (
        data_inicio
        and len(str(data_inicio).strip()) >= 4
        and str(data_inicio).strip()[:4].isdigit()
    ):
        exercicio_ref = int(str(data_inicio).strip()[:4])
    if not rede_possui_projetos_no_exercicio(db, rede, exercicio=exercicio_ref):
        raise HTTPException(
            status_code=422,
            detail=(
                "O perfil Coordenador de Projeto (responsavel_plano_acao) não é habilitado "
                "quando a Rede não possui Projetos de Cooperação cadastrados no exercício; "
                "a permissão permanece unificada sob a Coordenação de Tema Estratégico (Seção 2.3)."
            ),
        )
    if projeto_id and str(projeto_id).strip():
        existe_proj = (
            db.query(Projeto.id)
            .filter(Projeto.rede_id == rede, Projeto.id == str(projeto_id).strip())
            .first()
        )
        if not existe_proj:
            raise HTTPException(
                status_code=422,
                detail=f"Projeto '{projeto_id}' não encontrado na rede '{rede}'.",
            )


def listar_membros(db: Session, rede: str, ies: str | None = None) -> list[dict[str, Any]]:
    """Lista os vínculos de acesso da rede (tabela `membros_rede`)."""
    ies_filtro = (
        ies.strip().lower()
        if ies and ies.strip() and ies.strip().lower() not in ("todos", "todas")
        else None
    )
    resultado: list[dict[str, Any]] = []
    for dados in membros_repo.listar_dicts(db, rede):
        if ies_filtro and str(dados.get("ies_origem") or "").strip().lower() != ies_filtro:
            continue
        resultado.append(dados)
    return resultado


def cadastrar_membro(db: Session, dados: CadastrarMembroPayload, user: dict) -> dict[str, Any]:
    """Cadastra ou reativa o vínculo de um membro na rede."""
    rede = dados.rede.strip().lower()
    exigir_pode_gerir_rede(db, user, rede)

    email = dados.email.strip().lower()
    if not email:
        raise HTTPException(status_code=400, detail="E-mail é obrigatório.")
    if dados.papel not in PAPEIS_VALIDOS:
        raise HTTPException(status_code=400, detail=f"Papel '{dados.papel}' inválido.")
    if dados.papel == "coord_tema" and not dados.tema_id:
        raise HTTPException(
            status_code=400, detail="Coordenação de Tema exige o preenchimento do tema."
        )
    if dados.papel == "representante_programa" and not dados.ies_origem:
        raise HTTPException(
            status_code=400, detail="Representante de Programa exige o preenchimento da IES."
        )
    _validar_papel_responsavel_plano_acao(
        db,
        rede,
        dados.papel,
        projeto_id=dados.projeto_id,
        data_inicio=dados.data_inicio,
    )

    nome_informado = (dados.nome or "").strip()
    nome = nome_informado or email
    doc_id = email

    existente = membros_repo.obter_dict(db, rede, doc_id)

    historico = []
    dados_anteriores = None
    if existente:
        dados_atuais = existente
        dados_anteriores = dados_atuais
        if dados_atuais.get("ativo") is True:
            raise HTTPException(
                status_code=400,
                detail=f"{nome} já é membro ativo desta rede (papel: {dados_atuais.get('papel')}). Use alterarMembro para trocar o papel.",
            )
        historico = dados_atuais.get("historico", [])

    historico.append(
        {
            "acao": "cadastro",
            "por": user.get("email"),
            "em": datetime.now(UTC).isoformat(),
            "papel": dados.papel,
        }
    )

    # Regra dos 3 dias: se o papel exige documento e ele não veio, define prazo
    exige_doc = (not user.get("plataforma")) and (
        dados.papel in ("comite_administrativo", "comite_gestor", "coord_tema")
    )
    doc_val = dados.documento_id or dados.documento
    if isinstance(doc_val, uuid.UUID):
        doc_val = str(doc_val)
    elif isinstance(doc_val, list):
        doc_val = [str(x) for x in doc_val if x is not None]
    tem_doc = bool(
        doc_val
        and (
            (
                isinstance(doc_val, dict)
                and (
                    doc_val.get("id")
                    or doc_val.get("arquivo_id")
                    or doc_val.get("arquivo")
                    or doc_val.get("caminho")
                )
            )
            or (isinstance(doc_val, str) and doc_val.strip())
            or (isinstance(doc_val, list) and len(doc_val) > 0)
        )
    )

    documento_prazo = None
    if exige_doc and not tem_doc:
        documento_prazo = (datetime.now(UTC) + timedelta(days=3)).strftime("%Y-%m-%d")

    data_inicio = (dados.data_inicio or "").strip() or datetime.now(UTC).strftime("%Y-%m-%d")

    from app.core.security import gerar_hash_cpf

    cpf_limpo = re.sub(r"\D", "", dados.cpf or "")
    cpf_hash = gerar_hash_cpf(cpf_limpo) if cpf_limpo else None
    cpf_ultimos2 = cpf_limpo[-2:] if len(cpf_limpo) == 11 else None

    from app.services.filtros_service import resolver_tema

    tema_obj = (
        resolver_tema(db, rede, dados.tema_id, obrigatorio=(dados.papel == "coord_tema"))
        if dados.tema_id
        else None
    )
    tema_id_str = str(tema_obj.id) if tema_obj else None

    membro_dados = {
        "email": email,
        "nome": nome_informado,
        "papel": dados.papel,
        "funcao_rede": (dados.funcao_rede or "").strip() or None,
        "cpf_hash": cpf_hash,
        "cpf_ultimos2": cpf_ultimos2,
        "cargo": (dados.cargo or "").strip() or None,
        "lattes": (dados.lattes or "").strip() or None,
        "orcid": (dados.orcid or "").strip() or None,
        "ies_origem": dados.ies_origem,
        "tema_id": tema_id_str,
        "projeto_id": dados.projeto_id,
        "ppg": (dados.ppg or "").strip() or None,
        "data_inicio": data_inicio,
        "documento": doc_val,
        "documento_prazo": documento_prazo,
        "ativo": True,
        "cadastrado_por": user.get("email"),
        "cadastrado_em": datetime.now(UTC).isoformat(),
        "historico": historico,
    }

    db.execute(
        text("""
            INSERT INTO usuarios (id, email, nome, criado_em, atualizado_em)
            VALUES (gen_random_uuid(), LOWER(:email), :nome, NOW(), NOW())
            ON CONFLICT (email) DO UPDATE SET nome = COALESCE(usuarios.nome, EXCLUDED.nome);
        """),
        {"email": email, "nome": nome},
    )

    membro_dados["data_fim"] = None
    membro_dados["motivo_saida"] = None
    membro_dados["desativado_por"] = None
    membros_repo.salvar(db, rede, membro_dados)

    try:
        _sincronizar_membro_comite(db, rede, membro_dados)
    except Exception as e:
        logger.warning("[membros] Falha ao sincronizar membro com membros_comite: %s", e)

    # Dispara hooks de eventos
    try:
        dispatch(db, rede, "membros", doc_id, dados_anteriores, membro_dados)
    except Exception as e:
        logger.error("[membros] Falha ao despachar evento de membro: %s", e)

    convite_enviado = False
    # Dispara e-mail de convite de boas-vindas
    try:
        rede_row = db.execute(
            text("SELECT nome, ies_coordenadora FROM redes WHERE id = :r"), {"r": rede}
        ).fetchone()
        rede_nome = rede_row[0] if rede_row else rede
        ies_coordenadora = (rede_row[1] if rede_row and rede_row[1] else "") or ""

        from app.services.email_service import send_email
        from app.services.email_templates import build_convite
        from app.services.notificacao_service import beneficiario_eh_inbound

        eh_inbound = dados.papel == "beneficiario" and beneficiario_eh_inbound(
            db, rede, email=email
        )
        assunto, _tit, corpo_html = build_convite(
            email=email,
            nome=nome,
            papel=dados.papel,
            rede=rede,
            rede_nome=rede_nome,
            tema=tema_obj.nome if tema_obj else "",
            projeto=dados.projeto_id or "",
            ies_origem=dados.ies_origem or "",
            ies_coordenadora=ies_coordenadora,
            bilingue=eh_inbound,
        )
        convite_enviado = bool(send_email(email, assunto, corpo_html))
    except Exception as e:
        logger.warning("[membros] Convite inicial por e-mail não enviado para %s: %s", email, e)

    return {
        "ok": True,
        "uid": doc_id,
        "mensagem": f"Membro {nome} cadastrado com sucesso.",
        "convite_enviado": convite_enviado,
    }


def alterar_membro(db: Session, dados: AlterarMembroPayload, user: dict) -> dict[str, Any]:
    """Altera dados, papel ou escopo de um membro existente (por `vinculo_id` ou e-mail)."""
    rede = dados.rede.strip().lower()
    exigir_pode_gerir_rede(db, user, rede)

    membro_dados, doc_id = _obter_vinculo_para_mutacao(
        db,
        rede,
        email=dados.email,
        uid=dados.uid,
        vinculo_id=getattr(dados, "vinculo_id", None),
    )

    dados_anteriores = json.loads(json.dumps(membro_dados))
    historico = membro_dados.get("historico", [])

    mudancas = {}
    campos_alteraveis = [
        "nome",
        "papel",
        "funcao_rede",
        "cpf",
        "cargo",
        "lattes",
        "orcid",
        "ies_origem",
        "tema_id",
        "projeto_id",
        "ppg",
        "data_inicio",
        "documento",
    ]
    payload_dict = dados.model_dump(exclude_unset=True)
    if "documento_id" in payload_dict and payload_dict["documento_id"] is not None:
        payload_dict["documento"] = (
            str(payload_dict["documento_id"])
            if isinstance(payload_dict["documento_id"], uuid.UUID)
            else payload_dict["documento_id"]
        )
    for k in campos_alteraveis:
        if k in payload_dict and payload_dict[k] is not None:
            val_k = (
                str(payload_dict[k]) if isinstance(payload_dict[k], uuid.UUID) else payload_dict[k]
            )
            if k == "cpf":
                from app.core.security import gerar_hash_cpf

                cpf_limpo = re.sub(r"\D", "", str(val_k))
                if cpf_limpo:
                    membro_dados["cpf_hash"] = gerar_hash_cpf(cpf_limpo)
                    membro_dados["cpf_ultimos2"] = cpf_limpo[-2:]
                    membro_dados.pop("cpf", None)
                    mudancas["cpf_hash"] = membro_dados["cpf_hash"]
                continue
            if k == "tema_id":
                from app.services.filtros_service import resolver_tema_id

                t_uuid = resolver_tema_id(db, rede, val_k, obrigatorio=False) if val_k else None
                val_k = str(t_uuid) if t_uuid else None
            mudancas[k] = val_k
            membro_dados[k] = val_k

    # Se o documento chegou na alteração, remove o prazo de cobrança
    if "documento" in mudancas and mudancas["documento"]:
        membro_dados["documento_prazo"] = None

    historico.append(
        {
            "acao": "alteracao",
            "por": user.get("email"),
            "em": datetime.now(UTC).isoformat(),
            "mudancas": {
                k: v
                for k, v in mudancas.items()
                if k in ("papel", "tema_id", "projeto_id", "ies_origem")
            },
        }
    )
    membro_dados["historico"] = historico
    if membro_dados.get("papel") not in PAPEIS_VALIDOS:
        raise HTTPException(
            status_code=400, detail=f"Papel '{membro_dados.get('papel')}' inválido."
        )
    if "papel" in mudancas or "projeto_id" in mudancas:
        _validar_papel_responsavel_plano_acao(
            db,
            rede,
            membro_dados.get("papel"),
            projeto_id=membro_dados.get("projeto_id"),
            data_inicio=membro_dados.get("data_inicio"),
        )
    from sqlalchemy.exc import IntegrityError

    try:
        membros_repo.salvar(db, rede, membro_dados)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Já existe um vínculo com este papel e escopo para este membro.",
        ) from exc

    try:
        _sincronizar_membro_comite(db, rede, membro_dados)
    except Exception as e:
        logger.warning("[membros] Falha ao sincronizar alteração com membros_comite: %s", e)

    try:
        dispatch(db, rede, "membros", doc_id, dados_anteriores, membro_dados)
    except Exception as e:
        logger.error("[membros] Falha ao despachar evento de alteração: %s", e)

    return {"ok": True, "mensagem": "Membro alterado com sucesso."}


def desativar_membro(db: Session, dados: DesativarMembroPayload, user: dict) -> dict[str, Any]:
    """Desativa um vínculo de membro (por `vinculo_id` ou e-mail) sem apagar o histórico."""
    rede = dados.rede.strip().lower()
    exigir_pode_gerir_rede(db, user, rede)

    motivo = (dados.motivo_saida or "").strip() or "Encerramento de mandato"
    data_fim = (dados.data_fim or "").strip() or datetime.now(UTC).strftime("%Y-%m-%d")

    membro_dados, doc_id = _obter_vinculo_para_mutacao(
        db,
        rede,
        email=dados.email,
        uid=dados.uid,
        vinculo_id=getattr(dados, "vinculo_id", None),
    )

    # 4.1 A.1 (item 17.5): o Pró-Reitor só encerra o mandato informando a situação da
    # prestação de contas dos repasses sob sua responsabilidade.
    email_membro = (membro_dados.get("email") or "").strip().lower()
    eh_papel_comite = membro_dados.get("papel") in ("comite_gestor", "comite_administrativo")
    pro_reitorias = (
        db.query(MembroComite)
        .join(ComiteRede, MembroComite.comite_id == ComiteRede.id)
        .filter(
            ComiteRede.rede_id == rede,
            func.lower(MembroComite.email) == email_membro,
            MembroComite.status == "ativo",
            MembroComite.papel_comite.in_(("PRESIDENTE", "MEMBRO_PRO_REITORIA")),
        )
        .all()
        if email_membro and eh_papel_comite
        else []
    )
    situacao_pc = getattr(dados, "situacao_prestacao_contas", None)
    if pro_reitorias and not situacao_pc:
        raise HTTPException(
            status_code=422,
            detail=(
                "Encerramento de mandato de Pró-Reitor exige a Situação da Prestação de Contas "
                "dos repasses (`registrada` ou `pendente`) — Edital, item 17.5 / Form. 10.9."
            ),
        )

    dados_anteriores = json.loads(json.dumps(membro_dados))
    membro_dados["ativo"] = False
    membro_dados["data_fim"] = data_fim
    membro_dados["motivo_saida"] = motivo
    membro_dados["desativado_por"] = user.get("email")

    historico = membro_dados.get("historico", [])
    historico.append(
        {
            "acao": "desativacao",
            "por": user.get("email"),
            "em": datetime.now(UTC).isoformat(),
            "motivo": motivo,
        }
    )
    membro_dados["historico"] = historico
    membros_repo.salvar(db, rede, membro_dados)

    try:
        _sincronizar_membro_comite(db, rede, membro_dados)
    except Exception as e:
        logger.warning("[membros] Falha ao sincronizar alteração com membros_comite: %s", e)

    if pro_reitorias:
        for mc in pro_reitorias:
            mc.situacao_prestacao_contas = situacao_pc
            mc.prestacao_contas_arquivo_id = getattr(dados, "prestacao_contas_arquivo_id", None)
            mc.prestacao_contas_regularizada_em = (
                date.today() if situacao_pc == "registrada" else None
            )
        db.commit()

    try:
        dispatch(db, rede, "membros", doc_id, dados_anteriores, membro_dados)
    except Exception as e:
        logger.error("[membros] Falha ao despachar evento de desativação: %s", e)

    msg = "Membro desativado com sucesso."
    if pro_reitorias and situacao_pc == "pendente":
        msg += " A prestação de contas pendente será cobrada pela régua até a regularização."
    return {"ok": True, "mensagem": msg}


def regularizar_prestacao_fim_mandato(
    db: Session, rede: str, membro_comite_id: Any, arquivo_id: Any, user: dict
) -> dict[str, Any]:
    """Registra a prestação de contas do ex-Pró-Reitor e encerra a cobrança da régua (17.5)."""
    exigir_pode_gerir_rede(db, user, rede)
    try:
        mc_id = uuid.UUID(str(membro_comite_id))
    except (TypeError, ValueError) as exc:
        raise HTTPException(status_code=422, detail="Identificador do membro inválido.") from exc
    mc = (
        db.query(MembroComite)
        .join(ComiteRede, MembroComite.comite_id == ComiteRede.id)
        .filter(ComiteRede.rede_id == rede, MembroComite.id == mc_id)
        .first()
    )
    if mc is None:
        raise HTTPException(status_code=404, detail="Membro do comitê não encontrado.")
    if mc.situacao_prestacao_contas != "pendente":
        raise HTTPException(status_code=409, detail="Não há prestação de contas pendente.")
    mc.situacao_prestacao_contas = "registrada"
    if arquivo_id:
        mc.prestacao_contas_arquivo_id = uuid.UUID(str(arquivo_id))
    mc.prestacao_contas_regularizada_em = date.today()
    db.commit()
    return {"ok": True, "mensagem": "Prestação de contas registrada; a cobrança foi encerrada."}


def reenviar_convite(db: Session, rede: str, email: str, user: dict) -> dict[str, Any]:
    exigir_pode_gerir_rede(db, user, rede)

    dados_membro = membros_repo.obter_dict(db, rede, email)
    if not dados_membro:
        raise HTTPException(status_code=404, detail=f"Membro {email} não encontrado na rede.")
    if not dados_membro.get("ativo"):
        raise HTTPException(status_code=400, detail=f"Membro {email} está inativo.")

    rede_row = db.execute(
        text("SELECT nome, ies_coordenadora FROM redes WHERE id = :r"), {"r": rede}
    ).fetchone()
    rede_nome = rede_row[0] if rede_row else rede
    ies_coordenadora = (rede_row[1] if rede_row and rede_row[1] else "") or ""

    from app.services.email_service import send_email
    from app.services.email_templates import build_convite
    from app.services.filtros_service import buscar_tema_por_ref
    from app.services.notificacao_service import beneficiario_eh_inbound

    tema_ref = dados_membro.get("tema_id")
    tema_obj = buscar_tema_por_ref(db, rede, tema_ref) if tema_ref else None
    papel_membro = dados_membro.get("papel") or "beneficiario"
    eh_inbound = papel_membro == "beneficiario" and beneficiario_eh_inbound(db, rede, email=email)
    assunto, _titulo, corpo_html = build_convite(
        email=email,
        nome=dados_membro.get("nome") or "",
        papel=papel_membro,
        rede=rede,
        rede_nome=rede_nome,
        tema=tema_obj.nome if tema_obj else str(tema_ref or ""),
        projeto=dados_membro.get("projeto_id") or "",
        ies_origem=dados_membro.get("ies_origem") or "",
        ies_coordenadora=ies_coordenadora,
        bilingue=eh_inbound,
    )

    enviado = send_email(email, assunto, corpo_html)
    if not enviado:
        raise HTTPException(
            status_code=502,
            detail=f"Falha ao enviar e-mail para {email}. Verifique as configurações do Gmail.",
        )

    return {"ok": True, "mensagem": f"Convite reenviado para {email}."}


def solicitar_comite_gestor(
    db: Session,
    dados: SolicitarComiteGestorPayload,
    client_ip: str = "anon",
) -> dict[str, Any]:
    """Formulário público para indicação de membro do Comitê Gestor."""
    rede = dados.rede.strip().lower()
    email = dados.email.strip().lower()
    nome = dados.nome.strip()

    if not rede or not email or not nome:
        raise HTTPException(status_code=400, detail="Rede, nome e e-mail são obrigatórios.")

    _verificar_rate_limit(f"solic_cg:{client_ip}", max_req=5, janela_s=300)

    rede_row = db.execute(
        text("SELECT nome, ativa FROM redes WHERE id = :r"),
        {"r": rede},
    ).fetchone()
    if not rede_row:
        raise HTTPException(status_code=404, detail=f"Rede '{rede}' não encontrada.")
    if rede_row[1] is False:
        raise HTTPException(status_code=400, detail=f"Rede '{rede}' está inativa.")

    existente = (
        db.query(SolicitacaoComiteGestor)
        .filter(
            SolicitacaoComiteGestor.rede_id == rede,
            SolicitacaoComiteGestor.email == email,
            SolicitacaoComiteGestor.status == "pendente",
        )
        .first()
    )
    if existente:
        raise HTTPException(
            status_code=409,
            detail="Já existe uma solicitação pendente para este e-mail nesta rede.",
        )

    doc_solic = dados.documento_id or dados.documento
    if isinstance(doc_solic, uuid.UUID):
        doc_solic = str(doc_solic)
    solic = SolicitacaoComiteGestor(
        rede_id=rede,
        email=email,
        nome=nome,
        ies=dados.ies,
        cargo=dados.cargo,
        papel=dados.papel or "comite_gestor",
        documento=str(doc_solic) if doc_solic else None,
        status="pendente",
    )
    db.add(solic)
    db.commit()
    doc_id = str(solic.id)

    try:
        from app.services.email_service import send_email

        rede_nome = rede_row[0] or rede
        assunto = f"[{rede_nome}] Confirmação de solicitação ao Comitê Gestor"
        corpo_html = (
            f"<p>Olá, <strong>{nome}</strong>.</p>"
            f"<p>Sua solicitação de indicação ao Comitê Gestor da rede <strong>{rede_nome}</strong> "
            f"foi registrada e aguarda análise.</p>"
        )
        send_email(email, assunto, corpo_html)
    except Exception as e:
        logger.warning(
            "[membros] E-mail de confirmação da solicitação CG não enviado para %s: %s", email, e
        )

    return {"ok": True, "id": doc_id, "mensagem": "Solicitação registrada com sucesso."}


def descartar_solicitacao_comite_gestor(
    db: Session, rede: str, solic_id: str, user: dict
) -> dict[str, Any]:
    exigir_pode_gerir_rede(db, user, rede)

    try:
        solic_uuid = uuid.UUID(str(solic_id))
    except ValueError:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada.") from None
    db.query(SolicitacaoComiteGestor).filter(
        SolicitacaoComiteGestor.rede_id == rede, SolicitacaoComiteGestor.id == solic_uuid
    ).delete(synchronize_session=False)
    db.commit()

    return {"ok": True, "mensagem": "Solicitação descartada."}


# ── hashCpf — anonimização LGPD com rate limit ───────────────────────────

_rate_lock = threading.Lock()
_rate_limits: dict[str, list] = {}
_RATE_MAX = 20
_RATE_WINDOW = 60


def _verificar_rate_limit(
    uid: str,
    max_req: int = _RATE_MAX,
    janela_s: int = _RATE_WINDOW,
):
    agora = time.monotonic()
    with _rate_lock:
        stamps = _rate_limits.get(uid, [])
        stamps = [t for t in stamps if agora - t < janela_s]
        if len(stamps) >= max_req:
            raise HTTPException(
                429, f"Limite de {max_req} requisições atingido. Tente novamente em instantes."
            )
        stamps.append(agora)
        _rate_limits[uid] = stamps


def _validar_cpf(cpf_limpo: str) -> bool:
    if len(cpf_limpo) != 11:
        return False
    if cpf_limpo == cpf_limpo[0] * 11:
        return False
    for i in range(9, 11):
        soma = sum(int(cpf_limpo[j]) * ((i + 1) - j) for j in range(i))
        digito = (soma * 10) % 11
        if digito == 10:
            digito = 0
        if digito != int(cpf_limpo[i]):
            return False
    return True


def hash_cpf(cpf: str, user: dict) -> dict[str, str]:
    uid = user.get("sub") or user.get("email") or "anon"
    _verificar_rate_limit(uid)

    limpo = re.sub(r"\D", "", cpf)
    if not _validar_cpf(limpo):
        raise HTTPException(400, "CPF inválido.")

    from app.core.security import gerar_hash_cpf

    h = gerar_hash_cpf(limpo)
    ultimos2 = limpo[-2:]

    return {"hash": h, "ultimos2": ultimos2}


def _notificacao_para_dict(n: Notificacao) -> dict[str, Any]:
    return {
        "id": str(n.id),
        "tipo": n.tipo,
        "titulo": n.titulo,
        "mensagem": n.mensagem,
        "link": n.link,
        "rede": n.rede_id,
        "meta": n.meta,
        "lida": bool(n.lida),
        "lida_em": n.lida_em.isoformat() if n.lida_em else None,
        "created_at": n.criado_em.isoformat() if n.criado_em else None,
    }


def listar_notificacoes(db: Session, rede: str, uid: str, limite: int = 20) -> list[dict[str, Any]]:
    """Retorna as notificações mais recentes de um membro."""
    rows = (
        db.query(Notificacao)
        .filter(
            Notificacao.rede_id == rede.strip().lower(),
            Notificacao.destinatario == (uid or "").strip().lower(),
        )
        .order_by(Notificacao.criado_em.desc())
        .limit(limite)
        .all()
    )
    return [_notificacao_para_dict(n) for n in rows]


def marcar_notificacao_lida(db: Session, rede: str, uid: str, notif_id: str) -> dict[str, Any]:
    """Marca uma notificação específica como lida."""
    try:
        notif_uuid = uuid.UUID(str(notif_id))
    except ValueError:
        raise HTTPException(status_code=404, detail="Notificação não encontrada.") from None
    n = (
        db.query(Notificacao)
        .filter(
            Notificacao.id == notif_uuid,
            Notificacao.rede_id == rede.strip().lower(),
            Notificacao.destinatario == (uid or "").strip().lower(),
        )
        .first()
    )
    if not n:
        raise HTTPException(status_code=404, detail="Notificação não encontrada.")
    n.lida = True
    n.lida_em = datetime.now(UTC)
    db.commit()
    return {"ok": True, "id": str(n.id), "dados": _notificacao_para_dict(n)}


def _snapshot_beneficiario(ben: Any) -> dict[str, Any]:
    """Snapshot serializável de BeneficiarioRede para auditoria e hooks pós-escrita."""
    return {
        "id": str(ben.id),
        "nome": ben.nome,
        "email": ben.email,
        "ies": ben.ies,
        "ppg": ben.ppg,
        "vinculo": ben.vinculo,
        "orcid_id": ben.orcid_id,
        "lattes_id": ben.lattes_id,
        "has_pendencia_orcid": ben.has_pendencia_orcid,
        "has_pendencia_lattes": ben.has_pendencia_lattes,
        "cadastro_completo": bool(ben.cadastro_completo),
    }


def _ficha_beneficiario_dict(
    db: Session, rede_limpa: str, email: str
) -> tuple[Any, list[dict[str, Any]], list[dict[str, Any]]]:
    """Localiza o registro de beneficiário, bolsas e pedidos na rede pelo e-mail."""
    from app.models.acesso import Pedido
    from app.models.mobilidade import BolsaMobilidade
    from app.models.onda0_entidades import BeneficiarioRede

    ben = (
        db.query(BeneficiarioRede)
        .filter(
            BeneficiarioRede.rede_id == rede_limpa,
            func.lower(BeneficiarioRede.email) == email,
        )
        .first()
    )
    bolsas: list[dict[str, Any]] = []
    pedidos: list[dict[str, Any]] = []
    if ben:
        rows = (
            db.query(BolsaMobilidade)
            .filter(
                BolsaMobilidade.rede_id == rede_limpa,
                BolsaMobilidade.beneficiario_id == ben.id,
            )
            .order_by(BolsaMobilidade.criado_em.desc())
            .all()
        )
        bolsas = [
            {
                "id": str(b.id),
                "modalidade": b.modalidade,
                "tipo_fluxo": b.tipo_fluxo,
                "instituicao_id": b.instituicao_id,
                "status": b.status,
                "duracao_meses": float(b.duracao_meses) if b.duracao_meses is not None else None,
                "duracao_dias": b.duracao_dias,
                "pais_destino": b.pais_destino,
                "pais_origem": b.pais_origem,
                "data_inicio": b.data_inicio.isoformat() if b.data_inicio else None,
                "data_fim": b.data_fim.isoformat() if b.data_fim else None,
                "data_retorno_previsto": (
                    b.data_retorno_previsto.isoformat() if b.data_retorno_previsto else None
                ),
                "intersticio_inicio": (
                    b.intersticio_inicio.isoformat() if b.intersticio_inicio else None
                ),
                "intersticio_fim": b.intersticio_fim.isoformat() if b.intersticio_fim else None,
                "valor_mensalidade": (
                    float(b.valor_mensalidade) if b.valor_mensalidade is not None else None
                ),
                "valor_total_concessao": (
                    float(b.valor_total_concessao) if b.valor_total_concessao is not None else None
                ),
                "valor_seguro_saude": (
                    float(b.valor_seguro_saude) if b.valor_seguro_saude is not None else None
                ),
            }
            for b in rows
        ]
        ped_rows = (
            db.query(Pedido)
            .filter(
                Pedido.rede_id == rede_limpa,
                (Pedido.beneficiario_id == str(ben.id))
                | (func.lower(Pedido.beneficiario_email) == email),
            )
            .order_by(Pedido.criado_em.desc())
            .all()
        )
        pedidos = [
            {
                "id": str(p.id),
                "rubrica": p.rubrica,
                "item": p.item,
                "status": p.status,
                "valor": float(p.valor) if p.valor is not None else None,
                "ano": p.ano,
            }
            for p in ped_rows
        ]
    return ben, bolsas, pedidos


def obter_meus_dados(db: Session, rede: str, user: dict) -> dict[str, Any]:
    """Retorna os dados do vínculo (e eventual ficha de beneficiário) do usuário autenticado."""
    from app.core.security import verificar_pertencimento_rede
    from app.services.beneficiarios_service import garantir_acesso_beneficiario_rede

    rede_limpa = rede.strip().lower()
    email = (user.get("email") or "").strip().lower()
    if not email:
        raise HTTPException(status_code=401, detail="Usuário sem e-mail autenticado.")

    membro_atual = membros_repo.obter_dict(db, rede_limpa, email)
    ben, bolsas, pedidos = _ficha_beneficiario_dict(db, rede_limpa, email)
    if not membro_atual and ben:
        garantir_acesso_beneficiario_rede(
            db,
            rede_id=rede_limpa,
            email=email,
            nome=ben.nome or user.get("nome") or email,
            ies_origem=ben.ies,
            tema_id=ben.tema_id,
            ppg=ben.ppg,
            origem_acao="reconciliacao_meus_dados",
        )
        db.commit()
        membro_atual = membros_repo.obter_dict(db, rede_limpa, email)
    elif not membro_atual:
        verificar_pertencimento_rede(db=db, user=user, rede_id=rede_limpa)

    rede_row = db.execute(
        text("SELECT nome FROM redes WHERE id = :r"), {"r": rede_limpa}
    ).fetchone()
    rede_nome = rede_row[0] if rede_row and rede_row[0] else rede_limpa

    if not membro_atual:
        return {
            "email": email,
            "nome": user.get("nome") or (ben.nome if ben else "") or "",
            "rede": rede_limpa,
            "rede_nome": rede_nome,
            "ies_origem": (ben.ies if ben else "") or "",
            "funcao_rede": "",
            "papel": "",
            "cargo": "",
            "ppg": (ben.ppg if ben else "") or "",
            "lattes": (ben.lattes_id if ben else "") or "",
            "orcid": (ben.orcid_id if ben else "") or "",
            "eh_beneficiario": bool(ben),
            "beneficiario": None,
            "bolsas": bolsas,
            "pedidos": pedidos,
            "perfil_completo": False,
            "novo_registro": True,
        }

    membro = dict(membro_atual)
    membro["rede"] = rede_limpa
    membro["rede_nome"] = rede_nome
    if membro.get("tema_id"):
        from app.services.filtros_service import buscar_tema_por_ref

        tema_m = buscar_tema_por_ref(db, rede_limpa, membro["tema_id"])
        if tema_m:
            membro["tema_nome"] = tema_m.nome
    eh_ben = bool(ben) or membro.get("papel") == "beneficiario"
    membro["eh_beneficiario"] = eh_ben
    membro["bolsas"] = bolsas
    membro["pedidos"] = pedidos

    if ben:
        if not membro.get("ppg") and ben.ppg:
            membro["ppg"] = ben.ppg
        if not membro.get("lattes") and ben.lattes_id:
            lid = str(ben.lattes_id).strip()
            membro["lattes"] = lid if lid.startswith("http") else f"http://lattes.cnpq.br/{lid}"
        if not membro.get("orcid") and ben.orcid_id:
            membro["orcid"] = ben.orcid_id
        from app.models.arquivo import Arquivo

        def _nome_arq(arq_id):
            if not arq_id:
                return ""
            row = db.query(Arquivo.nome_original).filter(Arquivo.id == arq_id).first()
            return row[0] if row and row[0] else "documento.pdf"

        membro["beneficiario"] = {
            "id": str(ben.id),
            "cpf_registrado": bool(ben.cpf_hash),
            "cpf_mascarado": "***.***.***-**" if ben.cpf_hash else "",
            "passaporte": ben.passaporte or "",
            "data_nascimento": ben.data_nascimento.isoformat() if ben.data_nascimento else "",
            "telefone": ben.telefone or "",
            "nacionalidade": ben.nacionalidade or "",
            "pais_residencia": ben.pais_residencia or "",
            "instituicao_exterior": ben.instituicao_exterior or "",
            "endereco_brasil": ben.endereco_brasil or "",
            "cep_brasil": ben.cep_brasil or "",
            "cidade_brasil": ben.cidade_brasil or "",
            "uf_brasil": ben.uf_brasil or "",
            "endereco_exterior": ben.endereco_exterior or "",
            "endereco_profissional": ben.endereco_profissional or "",
            "data_titulacao_doutorado": (
                ben.data_titulacao_doutorado.isoformat() if ben.data_titulacao_doutorado else ""
            ),
            "vinculo": ben.vinculo or "",
            "regime_vinculo": ben.regime_vinculo or "",
            "aposentado": bool(ben.aposentado) if ben.aposentado is not None else False,
            "situacao_migratoria": ben.situacao_migratoria or "",
            "servidor_publico": (
                bool(ben.servidor_publico) if ben.servidor_publico is not None else False
            ),
            "afastamento_dou_publicado": (
                bool(ben.afastamento_dou_publicado)
                if ben.afastamento_dou_publicado is not None
                else False
            ),
            "procurador_nome": ben.procurador_nome or "",
            "procurador_documento": ben.procurador_documento or "",
            "procuracao_arquivo_id": (
                str(ben.procuracao_arquivo_id) if ben.procuracao_arquivo_id else ""
            ),
            "procuracao_nome": _nome_arq(ben.procuracao_arquivo_id),
            "genero": ben.genero or "",
            "raca_cor": ben.raca_cor or "",
            "pcd": ben.pcd or "",
            "faixa_socioeconomica": ben.faixa_socioeconomica or "",
            "banco": ben.banco or "",
            "agencia": ben.agencia or "",
            "conta": ben.conta or "",
            "tipo_conta_bancaria": ben.tipo_conta_bancaria or "",
            "beneficiario_acoes_afirmativas": ben.beneficiario_acoes_afirmativas,
            "carta_anuencia_brasil_arquivo_id": str(ben.carta_anuencia_brasil_arquivo_id)
            if ben.carta_anuencia_brasil_arquivo_id
            else "",
            "carta_anuencia_brasil_nome": _nome_arq(ben.carta_anuencia_brasil_arquivo_id),
            "carta_anuencia_exterior_arquivo_id": str(ben.carta_anuencia_exterior_arquivo_id)
            if ben.carta_anuencia_exterior_arquivo_id
            else "",
            "carta_anuencia_exterior_nome": _nome_arq(ben.carta_anuencia_exterior_arquivo_id),
            "aceite_domicilio_eletronico": bool(ben.aceite_domicilio_eletronico),
            "declaracao_nao_acumulacao": bool(ben.declaracao_nao_acumulacao),
            "base_legal_tratamento": ben.base_legal_tratamento or "",
            "finalidade_tratamento": ben.finalidade_tratamento or "",
            "data_consentimento": (
                ben.data_consentimento.isoformat() if ben.data_consentimento else ""
            ),
            "versao_termo_lgpd": ben.versao_termo_lgpd or "",
            "cadastro_completo": bool(ben.cadastro_completo),
        }
        membro["cadastro_completo"] = bool(ben.cadastro_completo)
    else:
        membro["beneficiario"] = None

    nome_ok = bool((membro.get("nome") or "").strip())
    cargo_ok = bool((membro.get("cargo") or "").strip()) or eh_ben
    ficha_ok = (not ben) or bool(ben.cadastro_completo)
    membro["perfil_completo"] = bool(nome_ok and cargo_ok and ficha_ok)
    return membro


def atualizar_meus_dados(db: Session, rede: str, dados: Any, user: dict) -> dict[str, Any]:
    """Permite ao membro/beneficiário completar e atualizar seus dados cadastrais e acadêmicos."""
    from app.services.beneficiarios_service import (
        calcular_cadastro_completo,
        garantir_acesso_beneficiario_rede,
    )

    rede_limpa = rede.strip().lower()
    email = (user.get("email") or "").strip().lower()
    if not email:
        raise HTTPException(status_code=401, detail="Usuário sem e-mail autenticado.")

    ben, bolsas, _pedidos = _ficha_beneficiario_dict(db, rede_limpa, email)
    atual = membros_repo.obter_dict(db, rede_limpa, email)
    if not atual and ben:
        garantir_acesso_beneficiario_rede(
            db,
            rede_id=rede_limpa,
            email=email,
            nome=ben.nome or dados.nome or email,
            ies_origem=ben.ies,
            tema_id=ben.tema_id,
            ppg=ben.ppg,
            origem_acao="reconciliacao_meus_dados",
        )
        db.flush()
        atual = membros_repo.obter_dict(db, rede_limpa, email)

    if not atual:
        raise HTTPException(
            status_code=403,
            detail="Você ainda não tem vínculo com esta rede. Peça o cadastro ao Comitê Administrativo.",
        )
    membro_dados = dict(atual)
    dados_anteriores = json.loads(json.dumps(membro_dados))

    papel = str(membro_dados.get("papel") or "").strip().lower()
    nome = dados.nome.strip()
    cargo = (dados.cargo or "").strip()
    if papel != "beneficiario" and len(cargo) < 2:
        raise HTTPException(
            status_code=422, detail="Cargo na IES é obrigatório (mín. 2 caracteres)."
        )
    if not cargo:
        cargo = membro_dados.get("cargo") or "Bolsista / Beneficiário"

    ppg = (dados.ppg or "").strip() or None
    lattes = (dados.lattes or "").strip() or None
    orcid = (dados.orcid or "").strip() or None

    membro_dados["nome"] = nome
    membro_dados["cargo"] = cargo
    if ppg is not None:
        membro_dados["ppg"] = ppg
    if lattes is not None:
        membro_dados["lattes"] = lattes
    if orcid is not None:
        membro_dados["orcid"] = orcid

    from app.core.security import gerar_hash_cpf

    cpf_limpo = re.sub(r"\D", "", dados.cpf or "") if getattr(dados, "cpf", None) else ""
    if len(cpf_limpo) == 11:
        membro_dados["cpf_hash"] = gerar_hash_cpf(cpf_limpo)
        membro_dados["cpf_ultimos2"] = cpf_limpo[-2:]

    historico = membro_dados.get("historico", [])
    historico.append(
        {
            "acao": "meus_dados",
            "por": email,
            "em": datetime.now(UTC).isoformat(),
        }
    )
    membro_dados["historico"] = historico

    membros_repo.salvar(db, rede_limpa, membro_dados, commit=False)
    db.execute(
        text("UPDATE usuarios SET nome = :nome, atualizado_em = NOW() WHERE LOWER(email) = :email"),
        {"nome": nome, "email": email},
    )

    antes_ben = _snapshot_beneficiario(ben) if ben else None
    depois_ben = None
    if ben:
        ben.nome = nome
        if ppg is not None:
            ben.ppg = ppg
            ben.codigo_sucupira_ppg = ben.codigo_sucupira_ppg or ppg
        lattes_cod = extrair_lattes_id(lattes)
        if lattes_cod is not None:
            ben.lattes_id = lattes_cod
        elif "lattes" in getattr(dados, "model_fields_set", set()) and not lattes:
            ben.lattes_id = None
        orcid_cod = extrair_orcid_id(orcid)
        if orcid_cod is not None:
            ben.orcid_id = orcid_cod
        elif "orcid" in getattr(dados, "model_fields_set", set()) and not orcid:
            ben.orcid_id = None
        if len(cpf_limpo) == 11:
            ben.cpf_hash = gerar_hash_cpf(cpf_limpo)
        fields_set = getattr(dados, "model_fields_set", set())
        for campo_ben in (
            "passaporte",
            "data_nascimento",
            "telefone",
            "nacionalidade",
            "pais_residencia",
            "instituicao_exterior",
            "endereco_brasil",
            "cep_brasil",
            "cidade_brasil",
            "uf_brasil",
            "endereco_exterior",
            "endereco_profissional",
            "data_titulacao_doutorado",
            "vinculo",
            "regime_vinculo",
            "aposentado",
            "situacao_migratoria",
            "servidor_publico",
            "afastamento_dou_publicado",
            "procurador_nome",
            "procurador_documento",
            "procuracao_arquivo_id",
            "genero",
            "raca_cor",
            "pcd",
            "faixa_socioeconomica",
            "banco",
            "agencia",
            "conta",
            "tipo_conta_bancaria",
            "beneficiario_acoes_afirmativas",
            "carta_anuencia_brasil_arquivo_id",
            "carta_anuencia_exterior_arquivo_id",
            "aceite_domicilio_eletronico",
        ):
            val_b = getattr(dados, campo_ben, None)
            if val_b is not None or campo_ben in fields_set:
                if campo_ben in (
                    "aposentado",
                    "servidor_publico",
                    "afastamento_dou_publicado",
                    "aceite_domicilio_eletronico",
                ):
                    setattr(ben, campo_ben, bool(val_b) if val_b is not None else False)
                else:
                    setattr(ben, campo_ben, val_b)

        decl_acum = getattr(dados, "declaracao_nao_acumulacao", None)
        if decl_acum is not None:
            # 4.1 A.4 (Form. 9.9): a declaração vale para as bolsas do beneficiário na rede.
            from app.models.mobilidade import BolsaMobilidade

            ben.declaracao_nao_acumulacao = bool(decl_acum)
            ben.declaracao_nao_acumulacao_em = datetime.now(UTC) if decl_acum else None
            db.query(BolsaMobilidade).filter(
                BolsaMobilidade.rede_id == rede_limpa,
                BolsaMobilidade.beneficiario_id == ben.id,
                BolsaMobilidade.status.notin_(
                    ("concluida", "finalizada", "cancelada", "desistencia", "em_intersticio")
                ),
            ).update({"declaracao_nao_acumulacao": bool(decl_acum)}, synchronize_session=False)

        if getattr(dados, "consentimento_lgpd", None) is True:
            ben.base_legal_tratamento = ben.base_legal_tratamento or "consentimento"
            ben.finalidade_tratamento = (
                ben.finalidade_tratamento
                or "Gestão de bolsas, auxílios e prestação de contas no âmbito do programa CAPES-Global.edu."
            )
            if ben.data_consentimento is None:
                ben.data_consentimento = date.today()
                ben.versao_termo_lgpd = VERSAO_TERMO_LGPD
            else:
                ben.versao_termo_lgpd = ben.versao_termo_lgpd or VERSAO_TERMO_LGPD
        elif getattr(dados, "consentimento_lgpd", None) is False:
            ben.data_consentimento = None
            ben.versao_termo_lgpd = None

        ben.has_pendencia_orcid = not bool((ben.orcid_id or "").strip())
        ben.has_pendencia_lattes = not bool((ben.lattes_id or "").strip())
        ben.cadastro_completo = calcular_cadastro_completo(ben, bolsas)
        depois_ben = _snapshot_beneficiario(ben)

    db.commit()
    membro_dados["perfil_completo"] = bool(not ben or ben.cadastro_completo)
    membro_dados["cadastro_completo"] = bool(ben.cadastro_completo) if ben else False

    try:
        dispatch(db, rede_limpa, "membros", email, dados_anteriores, membro_dados)
    except Exception as e:
        logger.error("[membros] Falha ao despachar evento de meus_dados: %s", e)

    if ben and depois_ben is not None:
        try:
            dispatch(db, rede_limpa, "beneficiarios", str(ben.id), antes_ben, depois_ben)
        except Exception as e:
            logger.error("[membros] Falha ao despachar evento de beneficiarios: %s", e)

    return {"ok": True, "mensagem": "Dados atualizados com sucesso.", "dados": membro_dados}


# ── Acúmulo de perfis (2.3) ───────────────────────────────────────────────


def listar_contextos_usuario(db: Session, rede: str, user: dict) -> dict[str, Any]:
    """Perfis (contextos) acumulados do usuário logado na rede e o contexto ativo."""
    from app.core.security import resolver_contexto_acesso, verificar_pertencimento_rede
    from app.services.orcamento_service import rede_possui_projetos_no_exercicio

    rede_norm = rede.strip().lower()
    verificar_pertencimento_rede(db=db, user=user, rede_id=rede_norm)
    ctx = resolver_contexto_acesso(db, user, rede_norm)
    vinculos = membros_repo.listar_contextos(db, rede_norm, user.get("email") or "")
    return {
        "ativo": ctx.get("contexto_id"),
        "papeis": ctx.get("papeis") or ([ctx["papel"]] if ctx.get("papel") else []),
        "responsavel_plano_acao_habilitado": rede_possui_projetos_no_exercicio(db, rede_norm),
        "contextos": [
            {
                "id": str(m.id),
                "papel": m.papel,
                "funcao_rede": m.funcao_rede,
                "ies_origem": m.ies_origem,
                "tema_id": str(m.tema_id) if m.tema_id else None,
                "projeto_id": m.projeto_id,
            }
            for m in vinculos
        ],
    }


def adicionar_papel_membro(
    db: Session,
    rede: str,
    email: str,
    papel: str,
    ies_origem: str | None,
    tema_id: str | None,
    user: dict,
    projeto_id: str | None = None,
) -> dict[str, Any]:
    """Acrescenta um perfil a quem já é membro da rede (sem substituir os existentes)."""
    import uuid as _uuid

    from app.models.acesso import MembroRede

    rede_norm = rede.strip().lower()
    exigir_pode_gerir_rede(db, user, rede_norm)
    email_n = (email or "").strip().lower()
    if papel not in PAPEIS_VALIDOS:
        raise HTTPException(status_code=400, detail=f"Papel '{papel}' inválido.")
    if papel == "coord_tema" and not tema_id:
        raise HTTPException(status_code=400, detail="Coordenação de Tema exige o tema.")
    if papel == "representante_programa" and not ies_origem:
        raise HTTPException(status_code=400, detail="Representante de Programa exige a IES.")
    _validar_papel_responsavel_plano_acao(db, rede_norm, papel, projeto_id=projeto_id)
    base = membros_repo.obter(db, rede_norm, email_n)
    if not base:
        raise HTTPException(status_code=404, detail="Membro não encontrado; cadastre-o primeiro.")
    tid = _uuid.UUID(str(tema_id)) if tema_id else None
    ja_existe = (
        db.query(MembroRede)
        .filter(
            MembroRede.rede_id == rede_norm,
            MembroRede.email == email_n,
            MembroRede.papel == papel,
            MembroRede.tema_id == tid,
            MembroRede.ies_origem == (ies_origem or None),
        )
        .first()
    )
    if ja_existe:
        if ja_existe.ativo is not False:
            raise HTTPException(status_code=409, detail="Este perfil já está atribuído ao membro.")
        ja_existe.ativo = True
        if projeto_id is not None:
            ja_existe.projeto_id = str(projeto_id).strip() or None
        hist = list(ja_existe.historico or [])
        hist.append(
            {
                "acao": "reativacao_papel",
                "por": user.get("email"),
                "papel": papel,
                "em": datetime.now(UTC).isoformat(),
            }
        )
        ja_existe.historico = hist
        ja_existe.atualizado_em = datetime.now(UTC)
        db.commit()
        return {"ok": True, "id": str(ja_existe.id), "papel": papel}
    novo = MembroRede(
        rede_id=rede_norm,
        email=email_n,
        nome=base.nome,
        papel=papel,
        funcao_rede=papel,
        ies_origem=ies_origem or None,
        tema_id=tid,
        projeto_id=str(projeto_id).strip() or None if projeto_id else None,
        ativo=True,
        cadastrado_por=user.get("email"),
        historico=[
            {
                "acao": "papel_adicional",
                "por": user.get("email"),
                "papel": papel,
                "em": datetime.now(UTC).isoformat(),
            }
        ],
    )
    db.add(novo)
    db.commit()
    return {"ok": True, "id": str(novo.id), "papel": papel}


# ── Vínculos de parentesco / trava de nepotismo (2.3 e 4.1 A.1) ───────────────


def _vinculo_parentesco_para_dict(v: Any) -> dict[str, Any]:
    return {
        "id": str(v.id),
        "rede_id": v.rede_id,
        "email_a": v.email_a,
        "email_b": v.email_b,
        "grau": int(v.grau),
        "tipo": v.tipo,
        "declarado_por": v.declarado_por,
        "criado_em": v.criado_em.isoformat() if getattr(v, "criado_em", None) else None,
    }


def listar_vinculos_parentesco(
    db: Session,
    rede: str,
    user: dict,
    email: str | None = None,
) -> list[dict[str, Any]]:
    """Lista vínculos de parentesco (até 3º grau) cadastrados na rede."""
    from sqlalchemy import or_

    from app.models.acesso import VinculoParentesco

    rede_norm = rede.strip().lower()
    exigir_pode_gerir_rede(db, user, rede_norm)

    q = db.query(VinculoParentesco).filter(VinculoParentesco.rede_id == rede_norm)
    email_norm = (email or "").strip().lower()
    if email_norm:
        q = q.filter(
            or_(
                func.lower(VinculoParentesco.email_a) == email_norm,
                func.lower(VinculoParentesco.email_b) == email_norm,
            )
        )
    rows = q.order_by(VinculoParentesco.criado_em.desc()).all()
    return [_vinculo_parentesco_para_dict(v) for v in rows]


def criar_vinculo_parentesco(
    db: Session,
    rede: str,
    dados: Any,
    user: dict,
) -> dict[str, Any]:
    """Registra um vínculo de parentesco/conjugalidade até 3º grau na rede."""
    from sqlalchemy import and_, or_

    from app.models.acesso import VinculoParentesco

    rede_norm = rede.strip().lower()
    exigir_pode_gerir_rede(db, user, rede_norm)

    email_a = dados.email_a.strip().lower()
    email_b = dados.email_b.strip().lower()
    existente = (
        db.query(VinculoParentesco)
        .filter(
            VinculoParentesco.rede_id == rede_norm,
            or_(
                and_(
                    func.lower(VinculoParentesco.email_a) == email_a,
                    func.lower(VinculoParentesco.email_b) == email_b,
                ),
                and_(
                    func.lower(VinculoParentesco.email_a) == email_b,
                    func.lower(VinculoParentesco.email_b) == email_a,
                ),
            ),
        )
        .first()
    )
    if existente:
        raise HTTPException(
            status_code=409,
            detail="Vínculo de parentesco entre estes e-mails já cadastrado nesta rede.",
        )

    declarado_por = (
        str(user.get("email") or user.get("uid") or user.get("sub") or "").strip().lower() or None
    )
    novo = VinculoParentesco(
        id=uuid.uuid4(),
        rede_id=rede_norm,
        email_a=email_a,
        email_b=email_b,
        grau=int(dados.grau),
        tipo=dados.tipo,
        declarado_por=declarado_por,
        criado_em=datetime.now(UTC),
    )
    db.add(novo)
    db.commit()
    db.refresh(novo)
    return _vinculo_parentesco_para_dict(novo)


def remover_vinculo_parentesco(
    db: Session,
    rede: str,
    vinculo_id: str,
    user: dict,
) -> dict[str, Any]:
    """Remove um vínculo de parentesco cadastrado na rede."""
    from app.models.acesso import VinculoParentesco

    rede_norm = rede.strip().lower()
    exigir_pode_gerir_rede(db, user, rede_norm)

    vid = _parse_uuid_ou_none(vinculo_id)
    if vid is None:
        raise HTTPException(
            status_code=422, detail="Identificador do vínculo de parentesco inválido."
        )

    existente = (
        db.query(VinculoParentesco)
        .filter(VinculoParentesco.rede_id == rede_norm, VinculoParentesco.id == vid)
        .first()
    )
    if not existente:
        raise HTTPException(status_code=404, detail="Vínculo de parentesco não encontrado.")

    db.delete(existente)
    db.commit()
    return {
        "ok": True,
        "id": str(vid),
        "mensagem": "Vínculo de parentesco removido com sucesso.",
    }
