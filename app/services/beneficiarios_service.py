# -*- coding: utf-8 -*-
"""
beneficiarios_service.py — Serviços compartilhados de beneficiários:
normalização de documento (CPF/passaporte), provisionamento de acesso na rede,
cálculo de completude cadastral e enriquecimento para listagem/painel.
"""

import contextlib
import logging
import re
import uuid
from collections import defaultdict
from datetime import UTC, datetime
from typing import Any

from fastapi import HTTPException
from sqlalchemy import func, text
from sqlalchemy.orm import Session

from app.core.security import gerar_hash_cpf, papeis_do_contexto, valores_escopo_do_papel
from app.models import (
    Arquivo,
    BeneficiarioRede,
    BolsaAnexo,
    BolsaMobilidade,
    Pedido,
    Projeto,
)
from app.schemas.membros import extrair_lattes_id, extrair_orcid_id, validar_cpf
from app.services import membros_repo


logger = logging.getLogger(__name__)

_STATUS_BOLSA_CONCLUIDA = frozenset({"concluida", "finalizada", "cancelada", "desistencia"})
_STATUS_BOLSA_ATIVA = frozenset(
    {
        "implementada",
        "em_andamento",
        "em_curso",
        "concedida",
        "planejada",
        "aguardando_beneficiario",
        "em_analise",
        "devolvido",
        "em_intersticio",
        "suspensa_licenca_parental",
    }
)


def separar_documento_beneficiario(doc: str | None) -> tuple[str | None, str | None]:
    """Classifica documento em (cpf_hash, passaporte). Rejeita CPF numérico de 11 dígitos inválido."""
    if not doc or not str(doc).strip():
        return None, None
    bruto = str(doc).strip()
    if "*" in bruto:
        return None, None
    digitos = re.sub(r"\D", "", bruto)
    if digitos and not re.search(r"[A-Za-z]", bruto):
        cpf_norm = validar_cpf(digitos)
        return (gerar_hash_cpf(cpf_norm) if cpf_norm else None), None
    return None, bruto[:64]


def mascarar_cpf_se_numerico(doc: str | None) -> str | None:
    """Se `doc` for CPF numérico, retorna máscara `***.***.***-XX` para não persistir CPF em claro."""
    if not doc or not str(doc).strip():
        return None
    bruto = str(doc).strip()
    if "*" in bruto:
        return bruto[:64]
    digitos = re.sub(r"\D", "", bruto)
    if digitos and not re.search(r"[A-Za-z]", bruto) and len(digitos) == 11:
        return f"***.***.***-{digitos[-2:]}"
    return bruto[:64]


def tema_valido_na_rede(db: Session, rede_id: str, tema_nome: Any) -> uuid.UUID | None:
    """Resolve UUID do tema se existir na rede (aceita UUID ou nome; evita violação de fk_beneficiarios_tema_id)."""
    from app.services.filtros_service import buscar_tema_por_ref

    tema = buscar_tema_por_ref(db, rede_id, tema_nome)
    return tema.id if tema else None


def garantir_acesso_beneficiario_rede(
    db: Session,
    rede_id: str,
    email: str,
    nome: str,
    ies_origem: str | None = None,
    tema_id: str | None = None,
    projeto_id: str | None = None,
    ppg: str | None = None,
    origem_acao: str = "indicacao_bolsa",
) -> bool:
    """
    Garante usuário em `usuarios` e vínculo ativo com papel `beneficiario` em `membros_rede`
    se ainda não houver vínculo na rede. Retorna True se um novo vínculo foi criado.
    """
    rede_limpa = (rede_id or "").strip().lower()
    email_limpo = (email or "").strip().lower()
    if not rede_limpa or not email_limpo:
        return False
    nome_limpo = (nome or email_limpo).strip()

    db.execute(
        text(
            """
            INSERT INTO usuarios (id, email, nome, criado_em, atualizado_em)
            VALUES (gen_random_uuid(), LOWER(:email), :nome, NOW(), NOW())
            ON CONFLICT (email) DO UPDATE SET nome = COALESCE(usuarios.nome, EXCLUDED.nome);
            """
        ),
        {"email": email_limpo, "nome": nome_limpo},
    )

    existente = membros_repo.obter_dict(db, rede_limpa, email_limpo)
    if existente:
        return False

    agora_iso = datetime.now(UTC).isoformat()
    tema_ok = tema_valido_na_rede(db, rede_limpa, tema_id)
    membro_dados = {
        "email": email_limpo,
        "nome": nome_limpo,
        "papel": "beneficiario",
        "funcao_rede": "beneficiario",
        "ies_origem": ies_origem,
        "tema_id": str(tema_ok) if tema_ok else None,
        "projeto_id": projeto_id,
        "ppg": ppg,
        "data_inicio": datetime.now(UTC).strftime("%Y-%m-%d"),
        "ativo": True,
        "cadastrado_por": origem_acao,
        "cadastrado_em": agora_iso,
        "historico": [
            {
                "acao": origem_acao,
                "em": agora_iso,
                "papel": "beneficiario",
            }
        ],
    }
    membros_repo.salvar(db, rede_limpa, membro_dados, commit=False)
    return True


def localizar_ou_criar_beneficiario(
    db: Session,
    *,
    rede_id: str,
    nome: str,
    email: str | None = None,
    documento: str | None = None,
    vinculo: str | None = None,
    ies: str | None = None,
    ppg: str | None = None,
    pais_residencia: str | None = None,
    lattes: str | None = None,
    orcid: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
    origem: str = "manual",
    criado_por_pedido: str | None = None,
) -> tuple[BeneficiarioRede, bool]:
    """Localiza ficha em `beneficiarios` por CPF/e-mail/passaporte ou cria nova. Retorna (ben, criado)."""
    rede_limpa = (rede_id or "").strip().lower()
    email_limpo = (email or "").strip().lower() or None
    cpf_hash, passaporte = separar_documento_beneficiario(documento)

    ben: BeneficiarioRede | None = None
    if cpf_hash:
        ben = (
            db.query(BeneficiarioRede)
            .filter(BeneficiarioRede.rede_id == rede_limpa, BeneficiarioRede.cpf_hash == cpf_hash)
            .first()
        )
    if not ben and email_limpo:
        ben = (
            db.query(BeneficiarioRede)
            .filter(
                BeneficiarioRede.rede_id == rede_limpa,
                func.lower(BeneficiarioRede.email) == email_limpo,
            )
            .first()
        )
    if not ben and passaporte:
        ben = (
            db.query(BeneficiarioRede)
            .filter(
                BeneficiarioRede.rede_id == rede_limpa, BeneficiarioRede.passaporte == passaporte
            )
            .first()
        )

    lattes_cod = extrair_lattes_id(lattes)
    orcid_cod = extrair_orcid_id(orcid)
    tema_ok = tema_valido_na_rede(db, rede_limpa, tema_id)
    ano_int = int(ano) if ano is not None and str(ano).isdigit() else None

    if not ben:
        ben = BeneficiarioRede(
            id=uuid.uuid4(),
            rede_id=rede_limpa,
            nome=(nome or email_limpo or "Beneficiário").strip(),
            email=email_limpo,
            cpf_hash=cpf_hash,
            passaporte=passaporte,
            ies=(ies or "").strip() or None,
            ppg=(ppg or "").strip() or None,
            codigo_sucupira_ppg=(ppg or "").strip() or None,
            vinculo=(vinculo or "").strip().lower() or None,
            pais_residencia=(pais_residencia or "").strip() or None,
            lattes_id=lattes_cod,
            orcid_id=orcid_cod,
            tema_id=tema_ok,
            ano=ano_int,
            has_pendencia_orcid=not bool(orcid_cod),
            has_pendencia_lattes=not bool(lattes_cod),
            cadastro_completo=False,
            origem=origem,
            criado_por_pedido=criado_por_pedido,
        )
        db.add(ben)
        db.flush()
        return ben, True

    if email_limpo and not ben.email:
        ben.email = email_limpo
    if cpf_hash and not ben.cpf_hash:
        ben.cpf_hash = cpf_hash
    if passaporte and not ben.passaporte:
        ben.passaporte = passaporte
    if ies and not ben.ies:
        ben.ies = ies.strip()
    if ppg and not ben.ppg:
        ben.ppg = ppg.strip()
        ben.codigo_sucupira_ppg = ben.codigo_sucupira_ppg or ppg.strip()
    if vinculo and not ben.vinculo:
        ben.vinculo = vinculo.strip().lower()
    if pais_residencia and not ben.pais_residencia:
        ben.pais_residencia = pais_residencia.strip()
    if tema_ok and not ben.tema_id:
        ben.tema_id = tema_ok
    if ano_int and not ben.ano:
        ben.ano = ano_int
    if criado_por_pedido and not ben.criado_por_pedido:
        ben.criado_por_pedido = criado_por_pedido
    if lattes_cod and not ben.lattes_id:
        ben.lattes_id = lattes_cod
        ben.has_pendencia_lattes = False
    if orcid_cod and not ben.orcid_id:
        ben.orcid_id = orcid_cod
        ben.has_pendencia_orcid = False
    return ben, False


def calcular_cadastro_completo(
    ben: BeneficiarioRede, bolsas: list[dict[str, Any]] | None = None
) -> bool:
    """
    Calcula se a ficha do beneficiário em `Meus dados` atende ao conjunto mínimo normativo
    (Edital 13/2025, Anexos XI/XII, Portaria 289/2018 e LGPD).
    """
    if not (ben.nome or "").strip():
        return False
    if not (ben.cpf_hash or (ben.passaporte or "").strip()):
        return False
    if ben.data_nascimento is None:
        return False
    if not (ben.telefone or "").strip():
        return False
    if not (ben.nacionalidade or "").strip():
        return False
    if not (ben.pais_residencia or "").strip():
        return False
    if not (
        (ben.endereco_brasil or "").strip()
        and (ben.cep_brasil or "").strip()
        and (ben.cidade_brasil or "").strip()
        and (ben.uf_brasil or "").strip()
    ):
        return False
    if not bool(getattr(ben, "aceite_domicilio_eletronico", False)):
        return False
    if ben.data_consentimento is None:
        return False

    # Qualificação bancária: se informou dados bancários, exige conta corrente individual (Port. 289/2018 art. 60 §5º)
    if any(
        ((ben.banco or "").strip(), (ben.agencia or "").strip(), (ben.conta or "").strip())
    ) and (getattr(ben, "tipo_conta_bancaria", None) != "conta_corrente_individual"):
        return False

    lista_bolsas = bolsas or []
    tem_out = any(str(b.get("tipo_fluxo") or "").upper() == "OUT" for b in lista_bolsas)
    tem_in = any(str(b.get("tipo_fluxo") or "").upper() == "IN" for b in lista_bolsas)
    tem_pv = any(
        "PROFESSOR_VISITANTE" in str(b.get("modalidade") or "").upper() for b in lista_bolsas
    )

    if tem_out:
        if not ((ben.procurador_nome or "").strip() and (ben.procurador_documento or "").strip()):
            return False
        if getattr(ben, "procuracao_arquivo_id", None) is None:
            return False
        if not (ben.endereco_profissional or "").strip():
            return False
    if tem_in and not (
        (ben.instituicao_exterior or "").strip()
        and (getattr(ben, "endereco_exterior", None) or "").strip()
        and (getattr(ben, "situacao_migratoria", None) or "").strip()
    ):
        return False
    return not (tem_pv and ben.data_titulacao_doutorado is None)


def _resumir_modalidade(mod: str | None) -> str:
    mapa = {
        "DOUTORADO_SANDUICHE_EXTERIOR": "Doutorado Sanduíche (OUT)",
        "DOUTORADO_SANDUICHE": "Doutorado Sanduíche (OUT)",
        "PROFESSOR_VISITANTE_SENIOR": "Prof. Visitante Sênior (OUT)",
        "PROFESSOR_VISITANTE_JUNIOR": "Prof. Visitante Júnior (OUT)",
        "PROFESSOR_VISITANTE_OUT": "Prof. Visitante (OUT)",
        "CAPACITACAO_CURTA_DURACAO": "Capacitação Curta (OUT)",
        "CAPACITACAO_CURTA": "Capacitação Curta (OUT)",
        "PROFESSOR_VISITANTE_BRASIL": "Prof. Visitante no Brasil (IN)",
        "PROFESSOR_VISITANTE_IN": "Prof. Visitante no Brasil (IN)",
        "JOVEM_TALENTO_BRASIL": "Jovem Talento no Brasil (IN)",
        "JOVEM_TALENTO": "Jovem Talento no Brasil (IN)",
        "POS_DOUTORADO_BRASIL": "Pós-Doutorado no Brasil (IN)",
        "POS_DOC_IN": "Pós-Doutorado no Brasil (IN)",
        "DOUTORADO_SANDUICHE_BRASIL": "Doutorado Sanduíche no Brasil (IN)",
    }
    chave = str(mod or "").strip().upper()
    return mapa.get(chave, str(mod or "").strip())


def enriquecer_beneficiarios(
    db: Session, rede_id: str, linhas: list[dict[str, Any]]
) -> list[dict[str, Any]]:
    """
    Enriquece os registros serializados de `beneficiarios` com:
    - aliases esperados pelo frontend (`orcid`, `lattes`)
    - bolsas vinculadas (`bolsas`, `bolsa`, `bolsa_status`, `licenca_maternidade`)
    - pedidos vinculados (`pedidos`) e projetos resolvidos (`projetos`, `projeto`)
    - metadados de anexos (`anexos`) sem expor CPF em claro
    """
    if not linhas:
        return []

    rede_limpa = (rede_id or "").strip().lower()
    ids_uuid: list[uuid.UUID] = []
    ids_str: set[str] = set()
    emails: set[str] = set()
    for item in linhas:
        item_id = str(item.get("id") or "")
        if item_id:
            ids_str.add(item_id)
            with contextlib.suppress(ValueError):
                ids_uuid.append(uuid.UUID(item_id))
        em = str(item.get("email") or "").strip().lower()
        if em:
            emails.add(em)

    # 1. Projetos da rede para mapear id -> titulo e tema_id
    mapa_projetos: dict[str, str] = {}
    mapa_projeto_temas: dict[str, str] = {}
    for p_id, p_tit, p_tid in (
        db.query(Projeto.id, Projeto.titulo, Projeto.tema_id)
        .filter(Projeto.rede_id == rede_limpa)
        .all()
    ):
        mapa_projetos[str(p_id)] = p_tit or str(p_id)
        if p_tid:
            mapa_projeto_temas[str(p_id)] = str(p_tid)

    # 2. Bolsas vinculadas em bolsas_mobilidade + anexos
    bolsas_por_ben: dict[str, list[dict[str, Any]]] = defaultdict(list)
    bolsa_ids: list[uuid.UUID] = []
    if ids_uuid:
        bolsas_rows = (
            db.query(BolsaMobilidade)
            .filter(
                BolsaMobilidade.rede_id == rede_limpa,
                BolsaMobilidade.beneficiario_id.in_(ids_uuid),
            )
            .order_by(BolsaMobilidade.criado_em.desc())
            .all()
        )
        bolsa_ids = [b.id for b in bolsas_rows]
        anexos_por_bolsa: dict[str, list[dict[str, Any]]] = defaultdict(list)
        if bolsa_ids:
            for ba in db.query(BolsaAnexo).filter(BolsaAnexo.bolsa_id.in_(bolsa_ids)).all():
                anexos_por_bolsa[str(ba.bolsa_id)].append(
                    {
                        "id": str(ba.id),
                        "arquivo_id": str(ba.arquivo_id),
                        "tipo_documento": ba.tipo_documento,
                    }
                )
        for b in bolsas_rows:
            bid = str(b.beneficiario_id)
            bolsas_por_ben[bid].append(
                {
                    "id": str(b.id),
                    "modalidade": b.modalidade,
                    "modalidade_label": _resumir_modalidade(b.modalidade),
                    "tipo_fluxo": b.tipo_fluxo,
                    "status": b.status or "planejada",
                    "instituicao_id": b.instituicao_id,
                    "projeto_id": b.projeto_id,
                    "projeto_titulo": mapa_projetos.get(
                        str(b.projeto_id or ""), b.projeto_id or ""
                    ),
                    "tema_id": str(b.tema_id) if b.tema_id else None,
                    "projeto_tema_id": mapa_projeto_temas.get(str(b.projeto_id or "")),
                    "data_inicio": b.data_inicio.isoformat() if b.data_inicio else None,
                    "data_fim": b.data_fim.isoformat() if b.data_fim else None,
                    "data_retorno_previsto": (
                        b.data_retorno_previsto.isoformat() if b.data_retorno_previsto else None
                    ),
                    "intersticio_inicio": (
                        b.intersticio_inicio.isoformat() if b.intersticio_inicio else None
                    ),
                    "intersticio_fim": b.intersticio_fim.isoformat() if b.intersticio_fim else None,
                    "valor_seguro_saude": (
                        float(b.valor_seguro_saude) if b.valor_seguro_saude is not None else None
                    ),
                    "pais_destino": b.pais_destino,
                    "pais_origem": b.pais_origem,
                    "data_suspensao": b.data_suspensao.isoformat() if b.data_suspensao else None,
                    "data_retomada": b.data_retomada.isoformat() if b.data_retomada else None,
                    "motivo_suspensao": b.motivo_suspensao,
                    "anexos": anexos_por_bolsa.get(str(b.id), []),
                }
            )

    # 3. Pedidos vinculados (por beneficiario_id ou beneficiario_email)
    pedidos_por_ben: dict[str, list[dict[str, Any]]] = defaultdict(list)
    pedidos_por_email: dict[str, list[dict[str, Any]]] = defaultdict(list)
    pedidos_rows = db.query(Pedido).filter(Pedido.rede_id == rede_limpa).all()
    for p in pedidos_rows:
        p_ben_id = str(p.beneficiario_id or "").strip()
        p_ben_em = str(p.beneficiario_email or "").strip().lower()
        if p_ben_id not in ids_str and p_ben_em not in emails:
            continue
        p_dict = {
            "id": str(p.id),
            "rubrica": p.rubrica,
            "item": p.item,
            "status": p.status,
            "valor": float(p.valor) if p.valor is not None else None,
            "ano": p.ano,
            "ies": p.ies,
            "tema_id": str(p.tema_id) if p.tema_id else (p.tema or None),
            "projeto_tema_id": mapa_projeto_temas.get(str(p.projeto_id or "")),
            "projeto_id": p.projeto_id,
            "projeto_titulo": mapa_projetos.get(str(p.projeto_id or ""), p.projeto_id or ""),
        }
        if p_ben_id in ids_str:
            pedidos_por_ben[p_ben_id].append(p_dict)
        elif p_ben_em in emails:
            pedidos_por_email[p_ben_em].append(p_dict)

    # 4. Arquivos anexados nos registros de beneficiários
    arq_ids: set[uuid.UUID] = set()
    for item in linhas:
        for k_arq in (
            "arquivo_id",
            "carta_anuencia_brasil_arquivo_id",
            "carta_anuencia_exterior_arquivo_id",
            "procuracao_arquivo_id",
        ):
            raw = item.get(k_arq)
            if raw:
                with contextlib.suppress(ValueError):
                    arq_ids.add(uuid.UUID(str(raw)))
    mapa_arquivos: dict[str, str] = {}
    if arq_ids:
        for aid, nome_orig in (
            db.query(Arquivo.id, Arquivo.nome_original).filter(Arquivo.id.in_(list(arq_ids))).all()
        ):
            mapa_arquivos[str(aid)] = nome_orig or "documento.pdf"

    # 5. Composição final de cada beneficiário
    out: list[dict[str, Any]] = []
    for item in linhas:
        d = dict(item)
        # Nunca expõe CPF em claro
        d.pop("cpf", None)
        d["cpf_registrado"] = bool(d.get("cpf_hash"))
        d["cpf_mascarado"] = "***.***.***-**" if d.get("cpf_hash") else ""

        bid = str(d.get("id") or "")
        email_b = str(d.get("email") or "").strip().lower()

        # Aliases esperados pelo frontend
        d["orcid"] = d.get("orcid_id") or ""
        d["lattes"] = d.get("lattes_id") or ""

        bolsas_ben = bolsas_por_ben.get(bid, [])
        pedidos_ben = pedidos_por_ben.get(bid, []) + [
            p
            for p in pedidos_por_email.get(email_b, [])
            if p["id"] not in {x["id"] for x in pedidos_por_ben.get(bid, [])}
        ]
        d["bolsas"] = bolsas_ben
        d["pedidos"] = pedidos_ben

        # Status e resumo de bolsa
        bolsa_status = "sem"
        bolsa_resumo = ""
        licenca = None
        if bolsas_ben:
            ativa = next(
                (
                    b
                    for b in bolsas_ben
                    if str(b.get("status") or "").lower() in _STATUS_BOLSA_ATIVA
                ),
                None,
            )
            principal = ativa or bolsas_ben[0]
            st_p = str(principal.get("status") or "").lower()
            if st_p in _STATUS_BOLSA_CONCLUIDA:
                bolsa_status = "expirada"
            elif st_p:
                bolsa_status = "ativa"
            bolsa_resumo = principal.get("modalidade_label") or principal.get("modalidade") or ""
            lic_b = next(
                (
                    b
                    for b in bolsas_ben
                    if b.get("status") == "suspensa_licenca_parental"
                    or "parental" in str(b.get("motivo_suspensao") or "").lower()
                    or "maternidade" in str(b.get("motivo_suspensao") or "").lower()
                ),
                None,
            )
            if lic_b:
                licenca = {
                    "ativa": lic_b.get("status") == "suspensa_licenca_parental",
                    "inicio": lic_b.get("data_suspensao"),
                    "fim": lic_b.get("data_retomada"),
                }
        d["bolsa"] = bolsa_resumo
        d["bolsa_status"] = bolsa_status
        d["licenca_maternidade"] = licenca

        # Projetos derivados de bolsas e pedidos
        projetos_titulos: list[str] = []
        for origem_lista in (bolsas_ben, pedidos_ben):
            for reg in origem_lista:
                tit = str(reg.get("projeto_titulo") or reg.get("projeto_id") or "").strip()
                if tit and tit not in projetos_titulos:
                    projetos_titulos.append(tit)
        d["projetos"] = projetos_titulos
        d["projeto"] = projetos_titulos[0] if projetos_titulos else ""

        # Modalidades de participação para painéis analíticos
        tipos_part: list[str] = []
        if any(str(b.get("tipo_fluxo") or "").upper() == "OUT" for b in bolsas_ben):
            tipos_part.append("bolsa_out")
        if any(str(b.get("tipo_fluxo") or "").upper() == "IN" for b in bolsas_ben):
            tipos_part.append("bolsa_in")
        if pedidos_ben or d.get("origem") == "pedido":
            tipos_part.append("missao_custeio")
        d["tipos_participacao"] = tipos_part

        # Anexos de ficha
        anexos_ficha: list[dict[str, str]] = []
        for k_arq, rotulo_arq in (
            ("carta_anuencia_brasil_arquivo_id", "Carta de anuência no Brasil"),
            ("carta_anuencia_exterior_arquivo_id", "Carta de anuência no exterior"),
            ("procuracao_arquivo_id", "Procuração no Brasil"),
            ("arquivo_id", "Documento complementar"),
        ):
            arq_val = d.get(k_arq)
            if arq_val:
                anexos_ficha.append(
                    {
                        "campo": k_arq,
                        "arquivo_id": str(arq_val),
                        "rotulo": rotulo_arq,
                        "nome_original": mapa_arquivos.get(str(arq_val), "documento.pdf"),
                    }
                )
        d["anexos_ficha"] = anexos_ficha
        d["cadastro_completo"] = bool(d.get("cadastro_completo"))
        out.append(d)

    return out


def enviar_lembrete_meus_dados(
    db: Session, rede_id: str, beneficiario_id: str, user: dict[str, Any]
) -> dict[str, Any]:
    """Reenvia lembrete por e-mail ao beneficiário com link direto para completar Meus dados."""
    from app.services.redes_service import exigir_pode_gerir_rede

    rede_limpa = (rede_id or "").strip().lower()
    exigir_pode_gerir_rede(db, user, rede_limpa)

    try:
        ben_uuid = uuid.UUID(str(beneficiario_id))
    except ValueError:
        raise HTTPException(status_code=404, detail="Beneficiário não encontrado.") from None

    ben = (
        db.query(BeneficiarioRede)
        .filter(BeneficiarioRede.rede_id == rede_limpa, BeneficiarioRede.id == ben_uuid)
        .first()
    )
    if not ben:
        raise HTTPException(status_code=404, detail="Beneficiário não encontrado nesta rede.")

    email = (ben.email or "").strip().lower()
    if not email:
        raise HTTPException(
            status_code=400,
            detail="Beneficiário não possui e-mail cadastrado para envio do lembrete.",
        )

    garantir_acesso_beneficiario_rede(
        db,
        rede_id=rede_limpa,
        email=email,
        nome=ben.nome,
        ies_origem=ben.ies,
        tema_id=ben.tema_id,
        ppg=ben.ppg,
        origem_acao="lembrete_meus_dados",
    )
    db.commit()

    from app.services.email_service import send_email
    from app.services.email_templates import build_lembrete_meus_dados
    from app.services.notificacao_service import beneficiario_eh_inbound, get_rede_info

    info = get_rede_info(db, rede_limpa)
    eh_inbound = beneficiario_eh_inbound(db, rede_limpa, beneficiario_id=ben.id, email=email)
    assunto, _tit, corpo = build_lembrete_meus_dados(
        email=email,
        nome=ben.nome,
        rede=rede_limpa,
        rede_nome=info.get("nome") or rede_limpa,
        bilingue=eh_inbound,
    )
    enviado = bool(send_email(email, assunto, corpo))
    if not enviado:
        raise HTTPException(
            status_code=502,
            detail=f"Falha ao enviar lembrete para {email}. Verifique o serviço de e-mail.",
        )
    return {"ok": True, "mensagem": f"Lembrete encaminhado para {email}."}


# ── Escopo de leitura e mascaramento LGPD (2.3) ───────────────────────────

PAPEIS_GESTAO_NOMINAL = ("comite_administrativo", "comite_gestor", "plataforma")

CAMPOS_SENSIVEIS_BENEFICIARIO = (
    "passaporte",
    "banco",
    "agencia",
    "conta",
    "tipo_conta_bancaria",
    "endereco_brasil",
    "cep_brasil",
    "cidade_brasil",
    "uf_brasil",
    "endereco_exterior",
    "endereco_profissional",
    "telefone",
    "genero",
    "raca_cor",
    "pcd",
    "faixa_socioeconomica",
    "procurador_documento",
    "procurador_nome",
    "data_nascimento",
    "beneficiario_acoes_afirmativas",
)

_SUFIXOS_EMAIL_INSTITUCIONAL = (".edu.br", ".gov.br", ".org.br", ".edu", ".gov")


def _email_institucional(email: str) -> bool:
    dominio = email.rsplit("@", 1)[-1].strip().lower()
    return dominio.endswith(_SUFIXOS_EMAIL_INSTITUCIONAL)


def filtrar_escopo_leitura_beneficiarios(db: Session, rede_id: str, ctx: dict[str, Any], query):
    """Restringe a base nominal ao escopo de IES/Tema de quem consulta (união aditiva 2.3).

    - Comitês e Plataforma: base inteira da rede.
    - Representante de Programa: apenas a IES de origem (sem IES vinculada → nada).
    - Coordenador de Tema: beneficiários do seu Tema, ou com pedido no seu Tema/Projetos do Tema.
    """
    from sqlalchemy import func, or_

    from app.models.acesso import Pedido
    from app.models.onda0_entidades import BeneficiarioRede
    from app.models.rede import Projeto

    papeis = papeis_do_contexto(ctx)
    if ctx.get("plataforma") or (papeis & set(PAPEIS_GESTAO_NOMINAL)):
        return query

    condicoes = []
    if "representante_programa" in papeis:
        ies_list = [
            i.lower() for i in valores_escopo_do_papel(ctx, "representante_programa", "ies_origem")
        ]
        if ies_list:
            condicoes.append(func.lower(BeneficiarioRede.ies).in_(ies_list))

    if "coord_tema" in papeis:
        for tema_raw in valores_escopo_do_papel(ctx, "coord_tema", "tema_id"):
            try:
                tid = uuid.UUID(str(tema_raw))
            except (ValueError, TypeError):
                continue
            projetos_tema = [
                p for (p,) in db.query(Projeto.id).filter(Projeto.tema_id == tid).all()
            ]
            cond_pedido = Pedido.tema_id == tid
            if projetos_tema:
                cond_pedido = or_(cond_pedido, Pedido.projeto_id.in_(projetos_tema))
            ids_pedidos = db.query(Pedido.beneficiario_id).filter(
                Pedido.rede_id == rede_id, Pedido.beneficiario_id.isnot(None), cond_pedido
            )
            condicoes.append(
                or_(BeneficiarioRede.tema_id == tid, BeneficiarioRede.id.in_(ids_pedidos))
            )

    if condicoes:
        return query.filter(or_(*condicoes))
    return query.filter(False)


def _temas_e_projetos_da_linha(
    linha: dict[str, Any],
    mapa_projeto_temas: dict[str, str] | None = None,
) -> tuple[set[str], set[str]]:
    temas: set[str] = set()
    projetos: set[str] = set()
    for chave_t in ("tema_id", "projeto_tema_id"):
        val = str(linha.get(chave_t) or "").strip().lower()
        if val:
            temas.add(val)
    proj_direto = str(linha.get("projeto_id") or "").strip().lower()
    if proj_direto:
        projetos.add(proj_direto)
        if mapa_projeto_temas and proj_direto in mapa_projeto_temas:
            temas.add(mapa_projeto_temas[proj_direto])
    for lista_k in ("bolsas", "pedidos"):
        for item in linha.get(lista_k) or []:
            if not isinstance(item, dict):
                continue
            for chave_t in ("tema_id", "projeto_tema_id"):
                val = str(item.get(chave_t) or "").strip().lower()
                if val:
                    temas.add(val)
            proj = str(item.get("projeto_id") or "").strip().lower()
            if proj:
                projetos.add(proj)
                if mapa_projeto_temas and proj in mapa_projeto_temas:
                    temas.add(mapa_projeto_temas[proj])
    return temas, projetos


def pode_ver_dados_sensiveis(
    ctx: dict[str, Any],
    linha: dict[str, Any],
    *,
    projetos_coordenador: set[str] | None = None,
    mapa_projeto_temas: dict[str, str] | None = None,
) -> bool:
    """Gestão do registro: Comitês, Plataforma, Rep. da IES, gestor do Tema/Projeto ou o próprio titular."""
    papeis = papeis_do_contexto(ctx)
    if ctx.get("plataforma") or (papeis & set(PAPEIS_GESTAO_NOMINAL)):
        return True
    email_u = str(ctx.get("email") or "").strip().lower()
    if email_u and any(
        email_u == str(linha.get(k) or "").strip().lower()
        for k in ("email", "beneficiario_email", "solicitante_email", "criadoPor", "criado_por")
    ):
        return True
    if "representante_programa" in papeis:
        ies_linha = str(linha.get("ies") or linha.get("instituicao_id") or "").strip().lower()
        ies_permitidas = {
            i.lower() for i in valores_escopo_do_papel(ctx, "representante_programa", "ies_origem")
        }
        if bool(ies_linha) and ies_linha in ies_permitidas:
            return True
    temas_linha, projetos_linha = _temas_e_projetos_da_linha(linha, mapa_projeto_temas)
    if "coord_tema" in papeis and temas_linha:
        temas_permitidos = {
            t.strip().lower() for t in valores_escopo_do_papel(ctx, "coord_tema", "tema_id") if t
        }
        if temas_permitidos & temas_linha:
            return True
    if "responsavel_plano_acao" in papeis and projetos_linha:
        projetos_permitidos = {
            p.strip().lower()
            for p in valores_escopo_do_papel(ctx, "responsavel_plano_acao", "projeto_id")
            if p
        }
        if projetos_coordenador:
            projetos_permitidos |= {str(p).strip().lower() for p in projetos_coordenador if p}
        if projetos_permitidos & projetos_linha:
            return True
    return False


def mascarar_dados_sensiveis(
    ctx: dict[str, Any],
    linhas: list[dict[str, Any]],
    *,
    db: Session | None = None,
    rede_id: str | None = None,
) -> list[dict[str, Any]]:
    """Remove dados pessoais/sensíveis das linhas fora do escopo de gestão de quem consulta."""
    papeis = papeis_do_contexto(ctx)
    projetos_coord: set[str] | None = None
    mapa_projeto_temas: dict[str, str] | None = None
    if db is not None and rede_id:
        if "responsavel_plano_acao" in papeis:
            from app.services import orcamento_service

            projetos_coord = orcamento_service.projetos_do_coordenador(db, rede_id, ctx)
        if "coord_tema" in papeis:
            mapa_projeto_temas = {
                str(pid).strip().lower(): str(tid).strip().lower()
                for pid, tid in (
                    db.query(Projeto.id, Projeto.tema_id)
                    .filter(Projeto.rede_id == rede_id, Projeto.tema_id.isnot(None))
                    .all()
                )
            }

    for linha in linhas:
        if pode_ver_dados_sensiveis(
            ctx,
            linha,
            projetos_coordenador=projetos_coord,
            mapa_projeto_temas=mapa_projeto_temas,
        ):
            continue
        for campo in CAMPOS_SENSIVEIS_BENEFICIARIO:
            if campo in linha:
                linha[campo] = None
        if "cpf" in linha:
            linha["cpf"] = None
        if "beneficiario_documento" in linha and linha.get("beneficiario_documento"):
            linha["beneficiario_documento"] = None
            linha["beneficiario_documento_oculto"] = True
        for campo_email, flag_oculto in (
            ("email", "email_oculto"),
            ("beneficiario_email", "beneficiario_email_oculto"),
            ("solicitante_email", "solicitante_email_oculto"),
        ):
            val_email = str(linha.get(campo_email) or "")
            if val_email and not _email_institucional(val_email):
                linha[campo_email] = None
                linha[flag_oculto] = True
        linha["dados_sensiveis_ocultos"] = True
    return linhas
