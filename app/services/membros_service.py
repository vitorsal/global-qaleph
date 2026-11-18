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
from app.models import ComiteRede, MembroComite
from app.schemas.membros import (
    PAPEIS_VALIDOS,
    AlterarMembroPayload,
    CadastrarMembroPayload,
    DesativarMembroPayload,
    SolicitarComiteGestorPayload,
)
from app.services.redes_service import exigir_pode_gerir_rede


logger = logging.getLogger(__name__)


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
    if funcao == "representante_ppg" or papel == "representante_ppg":
        return ("ADMINISTRATIVO", "REPRESENTANTE_PPG")
    if funcao == "comite_administrativo" or papel == "comite_administrativo":
        return ("ADMINISTRATIVO", "MEMBRO_EXTERNO")
    return None


def _sincronizar_membro_comite(db: Session, rede: str, membro_dados: dict[str, Any]) -> None:
    """Sincroniza o membro de colecoes_documentos ('membros') com comites + membros_comite."""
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
    if existente:
        existente.comite_id = comite.id
        existente.instituicao_id = ies
        existente.nome_representante = nome
        existente.cargo_institucional = membro_dados.get("cargo")
        existente.papel_comite = papel_comite
        existente.tema_id = membro_dados.get("tema_id")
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
                tema_id=membro_dados.get("tema_id"),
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


def listar_membros(db: Session, rede: str, ies: str | None = None) -> list[dict[str, Any]]:
    """Lista todos os membros cadastrados na rede a partir da coleção 'membros'."""
    rows = db.execute(
        text(
            "SELECT doc_id, dados, atualizado_em FROM colecoes_documentos "
            "WHERE rede_id = :r AND colecao = 'membros' ORDER BY doc_id"
        ),
        {"r": rede.strip().lower()},
    ).fetchall()

    ies_filtro = (
        ies.strip().lower()
        if ies and ies.strip() and ies.strip().lower() not in ("todos", "todas")
        else None
    )
    resultado: list[dict[str, Any]] = []
    for row in rows:
        dados = dict(row[1]) if isinstance(row[1], dict) else {}
        if ies_filtro:
            ies_membro = str(dados.get("ies") or dados.get("instituicao_id") or "").strip().lower()
            if ies_membro != ies_filtro:
                continue
        if not dados.get("atualizado_em") and row[2] is not None:
            dados["atualizado_em"] = (
                row[2].date().isoformat() if hasattr(row[2], "date") else str(row[2])[:10]
            )
        resultado.append({"id": row[0], **dados})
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
    if dados.papel == "coord_projeto" and not dados.projeto_id:
        raise HTTPException(
            status_code=400, detail="Coordenação de Projeto exige o preenchimento do projeto."
        )

    nome_informado = (dados.nome or "").strip()
    nome = nome_informado or email
    doc_id = email

    existente = db.execute(
        text(
            "SELECT dados FROM colecoes_documentos WHERE rede_id = :r AND colecao = 'membros' AND doc_id = :id"
        ),
        {"r": rede, "id": doc_id},
    ).fetchone()

    historico = []
    dados_anteriores = None
    if existente and isinstance(existente[0], dict):
        dados_atuais = existente[0]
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
        "tema_id": dados.tema_id,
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

    db.execute(
        text("""
            INSERT INTO colecoes_documentos (rede_id, colecao, doc_id, dados, criado_em, atualizado_em)
            VALUES (:r, 'membros', :doc_id, CAST(:dados AS jsonb), NOW(), NOW())
            ON CONFLICT (rede_id, colecao, doc_id) DO UPDATE SET dados = CAST(:dados AS jsonb), atualizado_em = NOW();
        """),
        {"r": rede, "doc_id": doc_id, "dados": json.dumps(membro_dados)},
    )
    db.commit()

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
            text("SELECT nome, config FROM redes WHERE id = :r"), {"r": rede}
        ).fetchone()
        rede_nome = rede_row[0] if rede_row else rede
        config = (rede_row[1] if rede_row and rede_row[1] else {}) if rede_row else {}
        ies_coordenadora = config.get("ies_coordenadora", "")

        from app.services.email_service import send_email
        from app.services.email_templates import build_convite

        assunto, _tit, corpo_html = build_convite(
            email=email,
            nome=nome,
            papel=dados.papel,
            rede=rede,
            rede_nome=rede_nome,
            tema=dados.tema_id or "",
            projeto=dados.projeto_id or "",
            ies_origem=dados.ies_origem or "",
            ies_coordenadora=ies_coordenadora,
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
    """Altera dados, papel ou escopo de um membro existente."""
    rede = dados.rede.strip().lower()
    exigir_pode_gerir_rede(db, user, rede)

    doc_id = dados.uid or dados.email.strip().lower()

    membro = db.execute(
        text(
            "SELECT dados FROM colecoes_documentos WHERE rede_id = :r AND colecao = 'membros' AND doc_id = :id"
        ),
        {"r": rede, "id": doc_id},
    ).fetchone()
    if not membro or not isinstance(membro[0], dict):
        raise HTTPException(status_code=404, detail="Membro não encontrado.")

    membro_dados = membro[0]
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
    membro_dados["atualizado_em"] = datetime.now(UTC).isoformat()

    db.execute(
        text(
            "UPDATE colecoes_documentos SET dados = CAST(:dados AS jsonb), atualizado_em = NOW() WHERE rede_id = :r AND colecao = 'membros' AND doc_id = :id"
        ),
        {"r": rede, "id": doc_id, "dados": json.dumps(membro_dados)},
    )
    db.commit()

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
    """Desativa um membro sem apagar o histórico de auditoria."""
    rede = dados.rede.strip().lower()
    exigir_pode_gerir_rede(db, user, rede)

    doc_id = dados.uid or (dados.email or "").strip().lower()
    motivo = (dados.motivo_saida or "").strip() or "Encerramento de mandato"
    data_fim = (dados.data_fim or "").strip() or datetime.now(UTC).strftime("%Y-%m-%d")

    membro = db.execute(
        text(
            "SELECT dados FROM colecoes_documentos WHERE rede_id = :r AND colecao = 'membros' AND doc_id = :id"
        ),
        {"r": rede, "id": doc_id},
    ).fetchone()
    if not membro:
        raise HTTPException(status_code=404, detail="Membro não encontrado.")

    membro_dados = membro[0]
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

    db.execute(
        text(
            "UPDATE colecoes_documentos SET dados = CAST(:dados AS jsonb), atualizado_em = NOW() WHERE rede_id = :r AND colecao = 'membros' AND doc_id = :id"
        ),
        {"r": rede, "id": doc_id, "dados": json.dumps(membro_dados)},
    )
    db.commit()

    try:
        _sincronizar_membro_comite(db, rede, membro_dados)
    except Exception as e:
        logger.warning("[membros] Falha ao sincronizar alteração com membros_comite: %s", e)

    try:
        dispatch(db, rede, "membros", doc_id, dados_anteriores, membro_dados)
    except Exception as e:
        logger.error("[membros] Falha ao despachar evento de desativação: %s", e)

    return {"ok": True, "mensagem": "Membro desativado com sucesso."}


def reenviar_convite(db: Session, rede: str, email: str, user: dict) -> dict[str, Any]:
    exigir_pode_gerir_rede(db, user, rede)

    membro = db.execute(
        text(
            "SELECT dados FROM colecoes_documentos WHERE rede_id = :r AND colecao = 'membros' AND doc_id = :id"
        ),
        {"r": rede, "id": email},
    ).fetchone()
    if not membro or not isinstance(membro[0], dict):
        raise HTTPException(status_code=404, detail=f"Membro {email} não encontrado na rede.")
    dados_membro = membro[0]
    if not dados_membro.get("ativo"):
        raise HTTPException(status_code=400, detail=f"Membro {email} está inativo.")

    rede_row = db.execute(
        text("SELECT nome, config FROM redes WHERE id = :r"), {"r": rede}
    ).fetchone()
    rede_nome = rede_row[0] if rede_row else rede
    config = (rede_row[1] if rede_row and rede_row[1] else {}) if rede_row else {}
    ies_coordenadora = config.get("ies_coordenadora", "")

    from app.services.email_service import send_email
    from app.services.email_templates import build_convite

    assunto, _titulo, corpo_html = build_convite(
        email=email,
        nome=dados_membro.get("nome") or "",
        papel=dados_membro.get("papel") or "leitor",
        rede=rede,
        rede_nome=rede_nome,
        tema=dados_membro.get("tema_id") or "",
        projeto=dados_membro.get("projeto_id") or "",
        ies_origem=dados_membro.get("ies_origem") or "",
        ies_coordenadora=ies_coordenadora,
    )

    enviado = send_email(email, assunto, corpo_html)
    if not enviado:
        raise HTTPException(
            status_code=502,
            detail=f"Falha ao enviar e-mail para {email}. Verifique as configurações do Gmail.",
        )

    return {"ok": True, "mensagem": f"Convite reenviado para {email}."}


def solicitar_comite_gestor(db: Session, dados: SolicitarComiteGestorPayload) -> dict[str, Any]:
    """Formulário público para indicação de membro do Comitê Gestor."""
    rede = dados.rede.strip().lower()
    email = dados.email.strip().lower()
    nome = dados.nome.strip()

    if not rede or not email or not nome:
        raise HTTPException(status_code=400, detail="Rede, nome e e-mail são obrigatórios.")

    doc_solic = dados.documento_id or dados.documento
    if isinstance(doc_solic, uuid.UUID):
        doc_solic = str(doc_solic)
    doc_id = f"solic_{uuid.uuid4().hex[:12]}"
    solic_dados = {
        "id": doc_id,
        "rede": rede,
        "email": email,
        "nome": nome,
        "ies": dados.ies,
        "cargo": dados.cargo,
        "papel": dados.papel or "comite_gestor",
        "documento": doc_solic,
        "status": "pendente",
        "criado_em": datetime.now(UTC).isoformat(),
    }

    db.execute(
        text("""
            INSERT INTO colecoes_documentos (rede_id, colecao, doc_id, dados, criado_em, atualizado_em)
            VALUES (:r, 'solicitacoes_comite_gestor', :id, CAST(:dados AS jsonb), NOW(), NOW());
        """),
        {"r": rede, "id": doc_id, "dados": json.dumps(solic_dados)},
    )
    db.commit()

    return {"ok": True, "id": doc_id, "mensagem": "Solicitação registrada com sucesso."}


def descartar_solicitacao_comite_gestor(
    db: Session, rede: str, solic_id: str, user: dict
) -> dict[str, Any]:
    exigir_pode_gerir_rede(db, user, rede)

    db.execute(
        text(
            "DELETE FROM colecoes_documentos WHERE rede_id = :r AND colecao = 'solicitacoes_comite_gestor' AND doc_id = :id"
        ),
        {"r": rede, "id": solic_id},
    )
    db.commit()

    return {"ok": True, "mensagem": "Solicitação descartada."}


# ── hashCpf — anonimização LGPD com rate limit ───────────────────────────

_rate_lock = threading.Lock()
_rate_limits: dict[str, list] = {}
_RATE_MAX = 20
_RATE_WINDOW = 60


def _verificar_rate_limit(uid: str):
    agora = time.monotonic()
    with _rate_lock:
        stamps = _rate_limits.get(uid, [])
        stamps = [t for t in stamps if agora - t < _RATE_WINDOW]
        if len(stamps) >= _RATE_MAX:
            raise HTTPException(429, f"Limite de {_RATE_MAX} consultas por minuto atingido.")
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


def listar_notificacoes(db: Session, rede: str, uid: str, limite: int = 20) -> list[dict[str, Any]]:
    """Retorna as notificações mais recentes de um membro."""
    rede_limpa = rede.strip().lower()
    col = f"membros/{uid}/notificacoes"
    rows = db.execute(
        text("""
            SELECT doc_id, dados, criado_em FROM colecoes_documentos
            WHERE rede_id = :r AND colecao = :c
            ORDER BY criado_em DESC
            LIMIT :lim
        """),
        {"r": rede_limpa, "c": col, "lim": limite},
    ).fetchall()

    notificacoes = []
    for r in rows:
        d = r[1] if isinstance(r[1], dict) else {}
        item = {"id": r[0], **d}
        if "created_at" not in item and r[2]:
            item["created_at"] = r[2].isoformat()
        notificacoes.append(item)
    return notificacoes


def marcar_notificacao_lida(db: Session, rede: str, uid: str, notif_id: str) -> dict[str, Any]:
    """Marca uma notificação específica como lida."""
    rede_limpa = rede.strip().lower()
    col = f"membros/{uid}/notificacoes"
    row = db.execute(
        text(
            "SELECT dados FROM colecoes_documentos WHERE rede_id = :r AND colecao = :c AND doc_id = :id"
        ),
        {"r": rede_limpa, "c": col, "id": notif_id},
    ).fetchone()

    if not row or not isinstance(row[0], dict):
        raise HTTPException(status_code=404, detail="Notificação não encontrada.")

    dados = dict(row[0])
    dados["lida"] = True
    dados["lida_em"] = datetime.now(UTC).isoformat()

    db.execute(
        text("""
            UPDATE colecoes_documentos
            SET dados = CAST(:dados AS jsonb), atualizado_em = NOW()
            WHERE rede_id = :r AND colecao = :c AND doc_id = :id
        """),
        {"r": rede_limpa, "c": col, "id": notif_id, "dados": json.dumps(dados)},
    )
    db.commit()
    return {"ok": True, "id": notif_id, "dados": dados}


def obter_meus_dados(db: Session, rede: str, user: dict) -> dict[str, Any]:
    """Retorna os dados do vínculo do próprio usuário autenticado na rede."""
    rede_limpa = rede.strip().lower()
    email = (user.get("email") or "").strip().lower()
    if not email:
        raise HTTPException(status_code=401, detail="Usuário sem e-mail autenticado.")

    row = db.execute(
        text(
            "SELECT dados FROM colecoes_documentos WHERE rede_id = :r AND colecao = 'membros' AND doc_id = :id"
        ),
        {"r": rede_limpa, "id": email},
    ).fetchone()
    rede_row = db.execute(
        text("SELECT nome FROM redes WHERE id = :r"), {"r": rede_limpa}
    ).fetchone()
    rede_nome = rede_row[0] if rede_row and rede_row[0] else rede_limpa

    if not row or not isinstance(row[0], dict):
        return {
            "email": email,
            "nome": user.get("nome") or "",
            "rede": rede_limpa,
            "rede_nome": rede_nome,
            "ies_origem": "",
            "funcao_rede": "",
            "papel": "",
            "cargo": "",
            "ppg": "",
            "lattes": "",
            "orcid": "",
            "perfil_completo": False,
            "novo_registro": True,
        }

    membro = dict(row[0])
    membro["rede"] = rede_limpa
    membro["rede_nome"] = rede_nome
    return membro


def atualizar_meus_dados(db: Session, rede: str, dados: Any, user: dict) -> dict[str, Any]:
    """Permite ao próprio membro completar/atualizar nome, cargo, PPG, Lattes e ORCID."""
    rede_limpa = rede.strip().lower()
    email = (user.get("email") or "").strip().lower()
    if not email:
        raise HTTPException(status_code=401, detail="Usuário sem e-mail autenticado.")

    row = db.execute(
        text(
            "SELECT dados FROM colecoes_documentos WHERE rede_id = :r AND colecao = 'membros' AND doc_id = :id"
        ),
        {"r": rede_limpa, "id": email},
    ).fetchone()

    existente = bool(row and isinstance(row[0], dict))
    membro_dados = (
        dict(row[0])
        if existente
        else {
            "email": email,
            "ativo": True,
            "cadastrado_por": email,
            "cadastrado_em": datetime.now(UTC).isoformat(),
        }
    )
    dados_anteriores = json.loads(json.dumps(membro_dados)) if existente else None

    nome = dados.nome.strip()
    cargo = dados.cargo.strip()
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
    membro_dados["perfil_completo"] = True
    membro_dados["atualizado_em"] = datetime.now(UTC).isoformat()

    historico = membro_dados.get("historico", [])
    historico.append(
        {
            "acao": "meus_dados",
            "por": email,
            "em": datetime.now(UTC).isoformat(),
        }
    )
    membro_dados["historico"] = historico

    db.execute(
        text("""
            INSERT INTO colecoes_documentos (rede_id, colecao, doc_id, dados, criado_em, atualizado_em)
            VALUES (:r, 'membros', :id, CAST(:dados AS jsonb), NOW(), NOW())
            ON CONFLICT (rede_id, colecao, doc_id)
            DO UPDATE SET dados = CAST(:dados AS jsonb), atualizado_em = NOW()
        """),
        {"r": rede_limpa, "id": email, "dados": json.dumps(membro_dados)},
    )
    db.execute(
        text("UPDATE usuarios SET nome = :nome, atualizado_em = NOW() WHERE LOWER(email) = :email"),
        {"nome": nome, "email": email},
    )
    db.commit()

    try:
        dispatch(db, rede_limpa, "membros", email, dados_anteriores, membro_dados)
    except Exception as e:
        logger.error("[membros] Falha ao despachar evento de meus_dados: %s", e)

    return {"ok": True, "mensagem": "Dados atualizados com sucesso.", "dados": membro_dados}
