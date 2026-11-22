# -*- coding: utf-8 -*-
"""
mobilidade_service.py — Serviços e regras de negócio para a Dimensão 5: Mobilidade (IN/OUT).
Gerencia Diagnóstico de Mobilidade Agregado (2017-2024), Bolsas Futuras e Missões de Trabalho Internacionais.
"""

import logging
import re
import uuid
from collections import defaultdict
from datetime import UTC, datetime
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, text
from sqlalchemy.orm import Session

from app.core.geografia import derivar_continente_por_pais, is_pais_brics
from app.core.security import gerar_hash_cpf
from app.models import (
    BolsaAnexo,
    BolsaMobilidade,
    DiagnosticoMobilidade,
    EditalInterno,
    MissaoTrabalho,
)
from app.schemas.membros import extrair_lattes_id, extrair_orcid_id, validar_cpf
from app.schemas.mobilidade import (
    BolsaMobilidadeCreate,
    BolsaMobilidadeUpdate,
    DiagnosticoMobilidadeCreate,
    DiagnosticoMobilidadeUpdate,
    EditalInternoCreate,
    EditalInternoUpdate,
    EstatisticasBolsasResponse,
    EstatisticasMissoesResponse,
    ItemExecucaoMobilidadeResponse,
    MissaoTrabalhoCreate,
    MissaoTrabalhoResponse,
    MissaoTrabalhoUpdate,
    PainelExecucaoMobilidadeResponse,
    ResumoDiagnosticoMobilidadeResponse,
)
from app.schemas.pedidos import (
    MODALIDADE_POS_DOC_IN,
    MODALIDADE_PROF_VISITANTE_IN,
    extrair_dias_do_payload,
    extrair_meses_do_payload,
    identificar_modalidade_bolsa,
    remover_acentos,
)
from app.services.filtros_service import _norm, aplicar_filtros_cruzados


# ── 1. Diagnóstico de Mobilidade (Linha de Base 2017-2024) ──────────────────────


def listar_diagnosticos(
    db: Session,
    rede_id: str,
    instituicao_id: str | None = None,
    tipo_fluxo: str | None = None,
    continente: str | None = None,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[DiagnosticoMobilidade]:
    """Lista linhas de diagnóstico agregado de mobilidade."""
    query = db.query(DiagnosticoMobilidade).filter(DiagnosticoMobilidade.rede_id == rede_id)
    if tipo_fluxo:
        query = query.filter(DiagnosticoMobilidade.tipo_fluxo == tipo_fluxo)
    if continente:
        query = query.filter(DiagnosticoMobilidade.continente == continente)
    query = aplicar_filtros_cruzados(
        query,
        db,
        rede_id,
        DiagnosticoMobilidade,
        ies=ies or instituicao_id,
        tema_id=tema_id,
        ano=ano,
    )

    return query.order_by(
        DiagnosticoMobilidade.instituicao_id,
        DiagnosticoMobilidade.tipo_fluxo,
        DiagnosticoMobilidade.continente,
    ).all()


def obter_diagnostico(db: Session, rede_id: str, diag_id: UUID) -> DiagnosticoMobilidade:
    """Busca registro de diagnóstico por UUID ou lança 404."""
    diag = (
        db.query(DiagnosticoMobilidade)
        .filter(
            DiagnosticoMobilidade.id == diag_id,
            DiagnosticoMobilidade.rede_id == rede_id,
        )
        .first()
    )
    if not diag:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Registro de diagnóstico de mobilidade '{diag_id}' não encontrado na rede '{rede_id}'.",
        )
    return diag


def criar_diagnostico(
    db: Session, rede_id: str, dados: DiagnosticoMobilidadeCreate
) -> DiagnosticoMobilidade:
    """Cadastra nova linha agregada de diagnóstico de mobilidade (sem dados nominais)."""
    novo = DiagnosticoMobilidade(
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id,
        continente=dados.continente,
        tipo_fluxo=dados.tipo_fluxo,
        modalidade=dados.modalidade,
        qtd_bolsas=dados.qtd_bolsas,
        ano_referencia=dados.ano_referencia,
        tema_id=dados.tema_id,
        categoria_beneficiario=dados.categoria_beneficiario,
        agencia_fomento=dados.agencia_fomento,
        com_acordo=dados.com_acordo,
        pais=dados.pais,
        is_brics=bool(dados.is_brics),
        formato=dados.formato,
        mantenedora=dados.mantenedora,
        arquivo_id=dados.arquivo_id,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(novo)
    db.commit()
    db.refresh(novo)
    return novo


def atualizar_diagnostico(
    db: Session,
    rede_id: str,
    diag_id: UUID,
    dados: DiagnosticoMobilidadeUpdate,
) -> DiagnosticoMobilidade:
    """Atualização parcial de dados do diagnóstico de mobilidade."""
    diag = obter_diagnostico(db, rede_id, diag_id)
    update_data = dados.model_dump(exclude_unset=True)

    # País informado: continente e BRICS passam a ser derivados dele (BRICS é ortogonal).
    if update_data.get("pais"):
        continente = derivar_continente_por_pais(update_data["pais"])
        if continente:
            update_data["continente"] = continente
        update_data["is_brics"] = is_pais_brics(update_data["pais"])

    for campo, valor in update_data.items():
        setattr(diag, campo, valor)

    diag.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(diag)
    return diag


def remover_diagnostico(db: Session, rede_id: str, diag_id: UUID) -> bool:
    """Remove linha de diagnóstico."""
    diag = obter_diagnostico(db, rede_id, diag_id)
    db.delete(diag)
    db.commit()
    return True


def obter_resumo_diagnostico(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> ResumoDiagnosticoMobilidadeResponse:
    """Consolidação agregada da linha de base de mobilidade por fluxo, continente e modalidade."""
    query = db.query(DiagnosticoMobilidade).filter(DiagnosticoMobilidade.rede_id == rede_id)
    query = aplicar_filtros_cruzados(
        query, db, rede_id, DiagnosticoMobilidade, ies=ies, tema_id=tema_id, ano=ano
    )
    registros = query.all()

    total_bolsas = 0
    total_in = 0
    total_out = 0
    por_continente = defaultdict(int)
    por_modalidade = defaultdict(int)

    for r in registros:
        qtd = r.qtd_bolsas or 0
        total_bolsas += qtd
        if r.tipo_fluxo == "IN":
            total_in += qtd
        elif r.tipo_fluxo == "OUT":
            total_out += qtd

        por_continente[r.continente] += qtd
        por_modalidade[r.modalidade] += qtd

    # BRICS transversal: bolsas/missões em execução cujo país de destino/origem é BRICS
    total_brics = sum(
        1
        for (pais,) in db.query(BolsaMobilidade.pais_destino)
        .filter(BolsaMobilidade.rede_id == rede_id)
        .all()
        if is_pais_brics(pais)
    ) + sum(
        1
        for (pais,) in db.query(MissaoTrabalho.pais_destino)
        .filter(MissaoTrabalho.rede_id == rede_id)
        .all()
        if is_pais_brics(pais)
    )

    return ResumoDiagnosticoMobilidadeResponse(
        rede_id=rede_id,
        total_bolsas=total_bolsas,
        total_in=total_in,
        total_out=total_out,
        por_continente=dict(por_continente),
        por_modalidade=dict(por_modalidade),
        total_brics=total_brics,
    )


# ── 2. Execução de Mobilidade (Painel de Acompanhamento via Módulo de Pedidos) ─


def _extrair_item_execucao_do_pedido(
    doc_id: str, dados: dict
) -> ItemExecucaoMobilidadeResponse | None:
    """Converte um documento da coleção 'pedidos' em um ItemExecucaoMobilidadeResponse se for bolsa ou missão."""
    rubrica = str(dados.get("rubrica") or "")
    item = str(dados.get("item") or dados.get("item_id") or "")
    calc = str(dados.get("calculo") or (dados.get("memoria_calculo") or {}).get("modo") or "")
    texto_item = remover_acentos(item)
    texto_rub = remover_acentos(rubrica)

    modalidade_canonica = identificar_modalidade_bolsa(item, rubrica, calc)
    eh_bolsa = bool(
        modalidade_canonica or texto_rub == "bolsas" or calc in ("bolsa_brasil", "bolsa_exterior")
    )
    eh_missao = bool(
        "missao" in texto_item or calc == "missao" or texto_rub in ("passagens", "diarias")
    )

    if not eh_bolsa and not eh_missao:
        return None

    tipo = "bolsa" if eh_bolsa else "missao"
    modalidade = modalidade_canonica or (
        item if item else ("Bolsa" if eh_bolsa else "Missão de Trabalho")
    )

    # Sentido do fluxo (IN vs OUT)
    sentido = "OUT"
    if (
        modalidade_canonica in (MODALIDADE_PROF_VISITANTE_IN, MODALIDADE_POS_DOC_IN)
        or "brasil" in texto_item
        or "estrangeiro" in texto_item
        or " in" in texto_item
    ):
        sentido = "IN"

    meses = extrair_meses_do_payload(dados)
    dias = extrair_dias_do_payload(dados)
    status_pedido = str(dados.get("status") or "enviado")
    valor = float(dados.get("valor_aprovado") or dados.get("valor") or 0.0)

    # Beneficiário
    benef = (
        dados.get("beneficiario_nome")
        or dados.get("beneficiario")
        or dados.get("clientName")
        or "Não informado"
    )

    return ItemExecucaoMobilidadeResponse(
        id=doc_id,
        tipo=tipo,
        modalidade=modalidade,
        item=item or None,
        beneficiario_nome=str(benef),
        instituicao_id=dados.get("ies") or dados.get("instituicao_id") or "UFG",
        tipo_fluxo=sentido,
        duracao_meses=meses,
        duracao_dias=dias,
        status=status_pedido,
        valor=valor,
        tema=dados.get("tema") or dados.get("tema_id"),
        projeto_id=dados.get("projeto_id"),
        origem_registro="SISTEMA_PEDIDOS",
        data_inicio=dados.get("data_inicio") or dados.get("data_ida"),
        data_fim=dados.get("data_fim") or dados.get("data_volta"),
        pais_destino=dados.get("destino_pais") or dados.get("pais"),
    )


def _item_passa_filtros(
    item: ItemExecucaoMobilidadeResponse,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> bool:
    ies_n = _norm(ies)
    tema_n = _norm(tema_id)
    if ies_n and (not item.instituicao_id or item.instituicao_id.strip().lower() != ies_n.lower()):
        return False
    if tema_n and (not item.tema or item.tema.strip().lower() != tema_n.lower()):
        return False
    if ano is not None:
        dt = item.data_inicio or ""
        if not dt or not str(dt).startswith(str(ano)):
            return False
    return True


def obter_painel_execucao(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> PainelExecucaoMobilidadeResponse:
    """
    Painel de Acompanhamento da Execução de Mobilidade (Dimensão 5 - Modelo Híbrido).
    Consolida o Fluxo Automático (Módulo de Pedidos) com o Fluxo Manual Excepcional (MANUAL_EXTERNO).
    """
    # 1. Fluxo Automático: tabela pedidos
    from app.services import pedidos_repo

    rows = [(p["id"], p) for p in pedidos_repo.listar_dicts(db, rede_id)]

    itens: list[ItemExecucaoMobilidadeResponse] = []
    por_origem = defaultdict(int)
    por_status = defaultdict(int)
    por_modalidade = defaultdict(int)
    por_fluxo = defaultdict(int)
    por_ies = defaultdict(int)

    total_bolsas = 0
    total_missoes = 0
    valor_total = 0.0

    for doc_id, dados in rows:
        if not isinstance(dados, dict):
            continue
        item_resp = _extrair_item_execucao_do_pedido(doc_id, dados)
        if item_resp and _item_passa_filtros(item_resp, ies=ies, tema_id=tema_id, ano=ano):
            itens.append(item_resp)
            por_origem[item_resp.origem_registro] += 1
            por_status[item_resp.status] += 1
            por_modalidade[item_resp.modalidade] += 1
            if item_resp.tipo_fluxo:
                por_fluxo[item_resp.tipo_fluxo] += 1
            if item_resp.instituicao_id:
                por_ies[item_resp.instituicao_id] += 1
            if item_resp.tipo == "bolsa":
                total_bolsas += 1
            else:
                total_missoes += 1
            if item_resp.valor:
                valor_total += item_resp.valor

    # 2. Fluxo Manual / Exceção: bolsas implementadas externamente cadastradas em bolsas_mobilidade
    q_bolsas = db.query(BolsaMobilidade).filter(BolsaMobilidade.rede_id == rede_id)
    q_bolsas = aplicar_filtros_cruzados(
        q_bolsas, db, rede_id, BolsaMobilidade, ies=ies, tema_id=tema_id, ano=ano
    )
    bolsas_relacionais = q_bolsas.all()
    for b in bolsas_relacionais:
        origem = b.origem_registro or "MANUAL_EXTERNO"
        if not any(it.id == str(b.id) for it in itens):
            item_rel = ItemExecucaoMobilidadeResponse(
                id=str(b.id),
                tipo="bolsa",
                modalidade=b.modalidade,
                item=b.modalidade,
                beneficiario_nome=b.beneficiario_nome or "Beneficiário Externo",
                instituicao_id=b.instituicao_id,
                tipo_fluxo=b.tipo_fluxo,
                duracao_meses=float(b.duracao_meses) if b.duracao_meses else None,
                duracao_dias=b.duracao_dias,
                status=b.status or "planejada",
                valor=float(b.valor_mensal) if b.valor_mensal else 0.0,
                tema=b.tema_id,
                projeto_id=b.projeto_id,
                origem_registro=origem,
                data_inicio=str(b.data_inicio) if b.data_inicio else None,
                data_fim=str(b.data_fim) if b.data_fim else None,
                pais_destino=b.pais_destino,
            )
            itens.append(item_rel)
            por_origem[origem] += 1
            por_status[item_rel.status] += 1
            por_modalidade[item_rel.modalidade] += 1
            if item_rel.tipo_fluxo:
                por_fluxo[item_rel.tipo_fluxo] += 1
            if item_rel.instituicao_id:
                por_ies[item_rel.instituicao_id] += 1
            total_bolsas += 1
            if item_rel.valor:
                valor_total += item_rel.valor

    # 3. Fluxo Manual / Exceção: missões cadastradas em missoes_trabalho
    q_missoes = db.query(MissaoTrabalho).filter(MissaoTrabalho.rede_id == rede_id)
    q_missoes = aplicar_filtros_cruzados(
        q_missoes, db, rede_id, MissaoTrabalho, ies=ies, tema_id=tema_id, ano=ano
    )
    missoes_relacionais = q_missoes.all()
    for m in missoes_relacionais:
        origem = m.origem_registro or "MANUAL_EXTERNO"
        if not any(it.id == str(m.id) for it in itens):
            item_missao = ItemExecucaoMobilidadeResponse(
                id=str(m.id),
                tipo="missao",
                modalidade="Missão de Trabalho",
                item=m.titulo,
                beneficiario_nome=m.membro_nome or "Membro da Rede",
                instituicao_id=m.instituicao_id or "UFG",
                tipo_fluxo="OUT",
                duracao_meses=None,
                duracao_dias=m.duracao_dias,
                status="planejada",
                valor=float(m.valor_total) if m.valor_total else 0.0,
                tema=m.tema_id,
                projeto_id=m.projeto_id,
                origem_registro=origem,
                data_inicio=str(m.data_inicio) if m.data_inicio else None,
                data_fim=str(m.data_fim) if m.data_fim else None,
                pais_destino=m.pais_destino,
            )
            itens.append(item_missao)
            por_origem[origem] += 1
            por_status[item_missao.status] += 1
            por_modalidade[item_missao.modalidade] += 1
            por_fluxo["OUT"] += 1
            if item_missao.instituicao_id:
                por_ies[item_missao.instituicao_id] += 1
            total_missoes += 1
            if item_missao.valor:
                valor_total += item_missao.valor

    return PainelExecucaoMobilidadeResponse(
        rede_id=rede_id,
        total_pedidos_mobilidade=len(itens),
        total_bolsas=total_bolsas,
        total_missoes=total_missoes,
        valor_total_aprovado=round(valor_total, 2),
        por_origem=dict(por_origem),
        por_status=dict(por_status),
        por_modalidade=dict(por_modalidade),
        por_tipo_fluxo=dict(por_fluxo),
        por_instituicao=dict(por_ies),
        itens_em_execucao=itens,
    )


def listar_bolsas(
    db: Session,
    rede_id: str,
    instituicao_id: str | None = None,
    modalidade: str | None = None,
    tipo_fluxo: str | None = None,
    status_bolsa: str | None = None,
    origem_registro: str | None = None,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[ItemExecucaoMobilidadeResponse]:
    """Lista bolsas em execução da rede (Modelo Híbrido: Pedidos e Manuais Externos)."""
    painel = obter_painel_execucao(
        db=db, rede_id=rede_id, ies=ies or instituicao_id, tema_id=tema_id, ano=ano
    )
    itens = [it for it in painel.itens_em_execucao if it.tipo == "bolsa"]

    if modalidade:
        itens = [it for it in itens if modalidade.lower() in it.modalidade.lower()]
    if tipo_fluxo:
        itens = [it for it in itens if it.tipo_fluxo == tipo_fluxo]
    if status_bolsa:
        itens = [it for it in itens if it.status == status_bolsa]
    if origem_registro:
        itens = [it for it in itens if it.origem_registro == origem_registro]

    return itens


def obter_bolsa(db: Session, rede_id: str, bolsa_id: UUID) -> BolsaMobilidade:
    """Busca bolsa por UUID ou lança 404."""
    bolsa = (
        db.query(BolsaMobilidade)
        .filter(
            BolsaMobilidade.id == bolsa_id,
            BolsaMobilidade.rede_id == rede_id,
        )
        .first()
    )
    if not bolsa:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Bolsa de mobilidade '{bolsa_id}' não encontrada na rede '{rede_id}'.",
        )
    return bolsa


def _validar_ppg_rede(db: Session, rede_id: str, ppg_id: str | None) -> None:
    """Garante que `ppg_id`, quando informado, pertence a `ppg_rede` da rede."""
    if not ppg_id:
        return
    from fastapi import HTTPException
    from sqlalchemy import text as sql_text

    existe = db.execute(
        sql_text("SELECT 1 FROM ppg_rede WHERE rede_id = :r AND codigo_ppg = :p"),
        {"r": rede_id, "p": ppg_id},
    ).first()
    if not existe:
        raise HTTPException(
            status_code=422,
            detail=f"PPG '{ppg_id}' não encontrado no cadastro da rede '{rede_id}'.",
        )


def _separar_documento_beneficiario(doc: str | None) -> tuple[str | None, str | None]:
    """Classifica documento em (cpf_hash, passaporte). Rejeita CPF numérico de 11 dígitos inválido."""
    if not doc or not doc.strip():
        return None, None
    bruto = doc.strip()
    digitos = re.sub(r"\D", "", bruto)
    if digitos and not re.search(r"[A-Za-z]", bruto):
        cpf_norm = validar_cpf(digitos)
        return (gerar_hash_cpf(cpf_norm) if cpf_norm else None), None
    return None, bruto[:64]


def _vincular_ou_criar_beneficiario_indicacao(
    db: Session, rede_id: str, dados: BolsaMobilidadeCreate
):
    """Localiza ou cria ficha mínima do beneficiário indicado na bolsa."""
    from app.models.onda0_entidades import BeneficiarioRede

    email = (getattr(dados, "beneficiario_email", None) or "").strip().lower() or None
    cpf_hash, passaporte = _separar_documento_beneficiario(
        getattr(dados, "beneficiario_documento", None)
    )

    ben = None
    if cpf_hash:
        ben = (
            db.query(BeneficiarioRede)
            .filter(BeneficiarioRede.rede_id == rede_id, BeneficiarioRede.cpf_hash == cpf_hash)
            .first()
        )
    if not ben and email:
        ben = (
            db.query(BeneficiarioRede)
            .filter(
                BeneficiarioRede.rede_id == rede_id,
                func.lower(BeneficiarioRede.email) == email,
            )
            .first()
        )
    if not ben and passaporte:
        ben = (
            db.query(BeneficiarioRede)
            .filter(BeneficiarioRede.rede_id == rede_id, BeneficiarioRede.passaporte == passaporte)
            .first()
        )

    pais_res = dados.pais_origem if dados.tipo_fluxo == "IN" and dados.pais_origem else "Brasil"
    lattes = extrair_lattes_id(getattr(dados, "beneficiario_lattes", None))
    orcid = extrair_orcid_id(getattr(dados, "beneficiario_orcid", None))
    if not ben:
        ben = BeneficiarioRede(
            id=uuid.uuid4(),
            rede_id=rede_id,
            nome=dados.beneficiario_nome.strip(),
            email=email,
            cpf_hash=cpf_hash,
            passaporte=passaporte,
            ies=dados.instituicao_id,
            ppg=dados.ppg_id,
            codigo_sucupira_ppg=dados.ppg_id,
            vinculo=dados.categoria_beneficiario,
            pais_residencia=pais_res,
            lattes_id=lattes,
            orcid_id=orcid,
            tema_id=dados.tema_id,
            ano=dados.ano,
            has_pendencia_orcid=not bool(orcid),
            has_pendencia_lattes=not bool(lattes),
            cadastro_completo=False,
            origem="manual",
        )
        db.add(ben)
        db.flush()
    else:
        if email and not ben.email:
            ben.email = email
        if cpf_hash and not ben.cpf_hash:
            ben.cpf_hash = cpf_hash
        if passaporte and not ben.passaporte:
            ben.passaporte = passaporte
        if dados.instituicao_id and not ben.ies:
            ben.ies = dados.instituicao_id
        if dados.ppg_id and not ben.ppg:
            ben.ppg = dados.ppg_id
            ben.codigo_sucupira_ppg = ben.codigo_sucupira_ppg or dados.ppg_id
        if lattes and not ben.lattes_id:
            ben.lattes_id = lattes
            ben.has_pendencia_lattes = False
        if orcid and not ben.orcid_id:
            ben.orcid_id = orcid
            ben.has_pendencia_orcid = False

    return ben


def _garantir_acesso_beneficiario_rede(
    db: Session,
    rede_id: str,
    email: str,
    nome: str,
    ies_origem: str | None,
    tema_id: str | None,
    projeto_id: str | None,
    ppg: str | None,
) -> None:
    """Garante usuário e vínculo ativo com papel `beneficiario` se ainda não for membro da rede."""
    from app.services import membros_repo

    db.execute(
        text(
            """
            INSERT INTO usuarios (id, email, nome, criado_em, atualizado_em)
            VALUES (gen_random_uuid(), LOWER(:email), :nome, NOW(), NOW())
            ON CONFLICT (email) DO UPDATE SET nome = COALESCE(usuarios.nome, EXCLUDED.nome);
            """
        ),
        {"email": email, "nome": nome},
    )

    existente = membros_repo.obter_dict(db, rede_id, email)
    if existente:
        return

    membro_dados = {
        "email": email,
        "nome": nome,
        "papel": "beneficiario",
        "funcao_rede": "beneficiario",
        "ies_origem": ies_origem,
        "tema_id": tema_id,
        "projeto_id": projeto_id,
        "ppg": ppg,
        "data_inicio": datetime.now(UTC).strftime("%Y-%m-%d"),
        "ativo": True,
        "cadastrado_por": "indicacao_bolsa",
        "cadastrado_em": datetime.now(UTC).isoformat(),
        "historico": [
            {
                "acao": "indicacao_bolsa",
                "em": datetime.now(UTC).isoformat(),
                "papel": "beneficiario",
            }
        ],
    }
    membros_repo.salvar(db, rede_id, membro_dados, commit=False)


def _enviar_email_indicacao_bolsa(db: Session, rede_id: str, dados: BolsaMobilidadeCreate) -> bool:
    """Envia convite por e-mail ao bolsista indicado com link direto para Meus dados."""
    email = (getattr(dados, "beneficiario_email", None) or "").strip().lower()
    if not email:
        return False
    log = logging.getLogger(__name__)
    try:
        from app.services.email_service import send_email
        from app.services.email_templates import build_indicacao_bolsa

        rede_row = db.execute(
            text("SELECT nome FROM redes WHERE id = :r"), {"r": rede_id}
        ).fetchone()
        rede_nome = rede_row[0] if rede_row and rede_row[0] else rede_id
        duracao = ""
        if dados.duracao_dias:
            duracao = f"{int(dados.duracao_dias)} dias"
        elif dados.duracao_meses:
            m_txt = str(dados.duracao_meses).rstrip("0").rstrip(".")
            duracao = f"{m_txt} {'mês' if m_txt == '1' else 'meses'}"

        assunto, _tit, corpo = build_indicacao_bolsa(
            email=email,
            nome=dados.beneficiario_nome.strip(),
            rede=rede_id,
            rede_nome=rede_nome,
            ies=dados.instituicao_id or "",
            modalidade=dados.modalidade or "",
            tipo_fluxo=dados.tipo_fluxo or "",
            tema=dados.tema_id or "",
            duracao=duracao,
        )
        return bool(send_email(email, assunto, corpo))
    except Exception as exc:
        log.warning("[bolsas] Falha ao enviar e-mail de indicação para %s: %s", email, exc)
        return False


def criar_bolsa(db: Session, rede_id: str, dados: BolsaMobilidadeCreate) -> BolsaMobilidade:
    """
    Cadastra bolsa de mobilidade na execução via Fluxo Manual Excepcional (origem_registro='MANUAL_EXTERNO').
    Quando dados mínimos de beneficiário são informados, cria/vincula a ficha em `beneficiarios`,
    garante acesso na rede com papel `beneficiario` e dispara e-mail para completar `Meus dados`.
    """
    if not dados.beneficiario_nome or not dados.beneficiario_nome.strip():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="O nome do beneficiário é obrigatório para cadastro nominal na execução.",
        )

    from app.models.governanca import Comite, MembroComite
    from app.models.onda0_entidades import BeneficiarioRede
    from app.models.rede import Projeto

    beneficiario_id_resolvido: UUID | None = None
    if dados.beneficiario_id:
        try:
            beneficiario_id_resolvido = UUID(str(dados.beneficiario_id))
        except ValueError:
            beneficiario_id_resolvido = None

    email_indicacao = (getattr(dados, "beneficiario_email", None) or "").strip().lower() or None
    doc_indicacao = (getattr(dados, "beneficiario_documento", None) or "").strip() or None
    indicacao_minima = bool(not beneficiario_id_resolvido and (email_indicacao or doc_indicacao))

    ben = None
    if beneficiario_id_resolvido:
        ben = (
            db.query(BeneficiarioRede)
            .filter(BeneficiarioRede.id == beneficiario_id_resolvido)
            .first()
        )
    elif indicacao_minima:
        try:
            ben = _vincular_ou_criar_beneficiario_indicacao(db, rede_id, dados)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        beneficiario_id_resolvido = ben.id

    status_efetivo = dados.status or "planejada"
    if beneficiario_id_resolvido:
        if ben:
            # DOC-18: Pró-Reitor ativo ou coordenador de projeto não pode ser bolsista
            pr_ativo = (
                db.query(MembroComite)
                .join(Comite, Comite.id == MembroComite.comite_id)
                .filter(
                    Comite.rede_id == rede_id,
                    MembroComite.status == "ativo",
                    MembroComite.papel_comite.in_(("PRESIDENTE", "MEMBRO_PRO_REITORIA")),
                    MembroComite.nome_representante == ben.nome,
                )
                .first()
            )
            if pr_ativo:
                raise HTTPException(
                    status_code=422,
                    detail="Pró-Reitor ativo no Comitê Gestor não pode ser bolsista (Edital 17.7 / DOC-18).",
                )
            if dados.projeto_id:
                proj = db.query(Projeto).filter(Projeto.id == dados.projeto_id).first()
                if proj and proj.coordenador_beneficiario_id == ben.id:
                    raise HTTPException(
                        status_code=422,
                        detail="Coordenador de projeto não pode ser bolsista do próprio projeto (DOC-18).",
                    )
            # FIN-28: Na indicação inicial (rascunho/planejada) o estrangeiro ainda completará em Meus dados;
            # exige ficha completa ao implementar/conceder ou quando beneficiário já vinculado manualmente.
            exigir_ficha_in = dados.tipo_fluxo == "IN" and (
                status_efetivo not in ("rascunho", "planejada") or not indicacao_minima
            )
            if exigir_ficha_in:
                if not ben.pais_residencia or ben.pais_residencia.strip().lower() in (
                    "brasil",
                    "br",
                ):
                    raise HTTPException(
                        status_code=422,
                        detail="Bolsista no Brasil (Anexo XII) exige país de residência no exterior (FIN-28).",
                    )
                if not ben.data_nascimento or not ben.instituicao_exterior:
                    raise HTTPException(
                        status_code=422,
                        detail="Bolsista no Brasil (Anexo XII) exige data_nascimento e instituicao_exterior (FIN-28).",
                    )

        # MET-18: Vedada nova bolsa na mesma modalidade (Portaria 1/2020 Art. 7º)
        mesma_mod = (
            db.query(BolsaMobilidade)
            .filter(
                BolsaMobilidade.beneficiario_id == beneficiario_id_resolvido,
                BolsaMobilidade.modalidade == dados.modalidade,
                BolsaMobilidade.status.notin_(("cancelada", "desistencia", "rascunho")),
            )
            .first()
        )
        if mesma_mod and status_efetivo != "rascunho":
            raise HTTPException(
                status_code=422,
                detail=f"Vedada nova concessão na mesma modalidade '{dados.modalidade}' (Portaria 1/2020 Art. 7º / MET-18).",
            )

        # FIN-30: Vedado acúmulo simultâneo e limite de 48 meses de doutorado (Portaria 23/2017)
        ativas = (
            db.query(BolsaMobilidade)
            .filter(
                BolsaMobilidade.beneficiario_id == beneficiario_id_resolvido,
                BolsaMobilidade.status.in_(("implementada", "em_andamento", "em_curso")),
            )
            .all()
        )
        if ativas and status_efetivo in ("implementada", "em_andamento", "em_curso"):
            raise HTTPException(
                status_code=422,
                detail="Vedado acúmulo simultâneo de bolsas (Portaria CAPES nº 23/2017 / FIN-30).",
            )
        if "DOUTORADO" in (dados.modalidade or "").upper():
            total_doc = sum(
                float(b.duracao_meses or 0)
                for b in db.query(BolsaMobilidade)
                .filter(
                    BolsaMobilidade.beneficiario_id == beneficiario_id_resolvido,
                    BolsaMobilidade.modalidade.ilike("%DOUTORADO%"),
                    BolsaMobilidade.status.notin_(("cancelada", "desistencia")),
                )
                .all()
            )
            if total_doc + float(dados.duracao_meses or 0) > 48:
                raise HTTPException(
                    status_code=422,
                    detail="Duração total de bolsas de doutorado excede o limite de 48 meses (Portaria 23/2017 / FIN-30).",
                )

    _validar_ppg_rede(db, rede_id, dados.ppg_id)

    origem = dados.origem_registro or "MANUAL_EXTERNO"
    nova = BolsaMobilidade(
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id,
        beneficiario_id=beneficiario_id_resolvido,
        beneficiario_nome=dados.beneficiario_nome.strip(),
        modalidade=dados.modalidade,
        duracao_meses=dados.duracao_meses,
        duracao_dias=dados.duracao_dias,
        tipo_fluxo=dados.tipo_fluxo,
        pais_destino=dados.pais_destino,
        pais_origem=dados.pais_origem,
        continente=dados.continente,
        is_brics=bool(dados.is_brics) if dados.is_brics is not None else False,
        formato=dados.formato or "presencial",
        com_acordo=bool(dados.com_acordo),
        acordo_id=dados.acordo_id,
        categoria_beneficiario=dados.categoria_beneficiario,
        ppg_id=dados.ppg_id,
        fonte_recurso=dados.fonte_recurso,
        data_inicio=dados.data_inicio,
        data_fim=dados.data_fim,
        status=status_efetivo,
        janela=getattr(dados, "janela", None),
        situacao_selecao=getattr(dados, "situacao_selecao", None),
        valor_mensal=dados.valor_mensal,
        tema_id=dados.tema_id,
        projeto_id=dados.projeto_id,
        ano=dados.ano,
        arquivo_id=dados.arquivo_id,
        origem_registro=origem,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(nova)
    db.flush()

    anexos_in = getattr(dados, "anexos", None) or []
    for item in anexos_in:
        arq_uuid = None
        tipo_doc = "Comprovante da Indicação"
        if isinstance(item, dict):
            raw_id = item.get("arquivo_id") or item.get("id")
            if raw_id:
                arq_uuid = UUID(str(raw_id))
            if item.get("tipo_documento") or item.get("label"):
                tipo_doc = str(item.get("tipo_documento") or item.get("label"))[:64]
        elif item:
            arq_uuid = UUID(str(item))
        if arq_uuid:
            if not nova.arquivo_id:
                nova.arquivo_id = arq_uuid
            db.add(
                BolsaAnexo(
                    id=uuid.uuid4(),
                    bolsa_id=nova.id,
                    tipo_documento=tipo_doc,
                    arquivo_id=arq_uuid,
                    observacao=getattr(dados, "justificativa_indicacao", None),
                )
            )

    if email_indicacao and status_efetivo != "rascunho":
        _garantir_acesso_beneficiario_rede(
            db,
            rede_id=rede_id,
            email=email_indicacao,
            nome=dados.beneficiario_nome.strip(),
            ies_origem=dados.instituicao_id,
            tema_id=dados.tema_id,
            projeto_id=dados.projeto_id,
            ppg=dados.ppg_id,
        )

    db.commit()
    db.refresh(nova)

    if email_indicacao and status_efetivo != "rascunho":
        _enviar_email_indicacao_bolsa(db, rede_id, dados)

    return nova


def atualizar_bolsa(
    db: Session,
    rede_id: str,
    bolsa_id: UUID,
    dados: BolsaMobilidadeUpdate,
) -> BolsaMobilidade:
    """Atualização parcial de dados da bolsa de mobilidade."""
    from fastapi import HTTPException

    from app.core.geografia import derivar_continente_por_pais, is_pais_brics
    from app.schemas.mobilidade import validar_regras_duracao_bolsa

    bolsa = obter_bolsa(db, rede_id, bolsa_id)
    update_data = dados.model_dump(exclude_unset=True)

    novo_status = update_data.get("status")
    if novo_status in ("concedida", "implementada", "em_andamento", "em_curso"):
        fluxo_efetivo = update_data.get("tipo_fluxo") or bolsa.tipo_fluxo
        if fluxo_efetivo == "IN" and bolsa.beneficiario_id:
            from app.models.onda0_entidades import BeneficiarioRede

            ben_chk = (
                db.query(BeneficiarioRede)
                .filter(BeneficiarioRede.id == bolsa.beneficiario_id)
                .first()
            )
            if ben_chk:
                if not ben_chk.pais_residencia or ben_chk.pais_residencia.strip().lower() in (
                    "brasil",
                    "br",
                ):
                    raise HTTPException(
                        status_code=422,
                        detail="Bolsista no Brasil (Anexo XII) exige país de residência no exterior (FIN-28).",
                    )
                if not ben_chk.data_nascimento or not ben_chk.instituicao_exterior:
                    raise HTTPException(
                        status_code=422,
                        detail="Bolsista no Brasil (Anexo XII) exige data_nascimento e instituicao_exterior (FIN-28).",
                    )

    if novo_status in ("implementada", "em_andamento", "em_curso"):
        from app.models.onda0_entidades import TermoOutorga

        termo_assinado = (
            db.query(TermoOutorga)
            .filter(
                TermoOutorga.rede_id == rede_id,
                TermoOutorga.tipo.in_(("outorga_bolsista_exterior", "outorga_bolsista_brasil")),
                TermoOutorga.status.in_(("assinado", "enviado", "vigente")),
                (TermoOutorga.bolsa_id == bolsa.id) | (TermoOutorga.parte_id == str(bolsa.id)),
            )
            .first()
        )
        if not termo_assinado:
            raise HTTPException(
                status_code=422,
                detail="Implementação da bolsa exige Termo de Outorga assinado (Portaria 289/2018 Art. 47 / DOC-09).",
            )

    if "ppg_id" in update_data:
        _validar_ppg_rede(db, rede_id, update_data["ppg_id"])

    anexos_upd = update_data.pop("anexos", None)
    for campo, valor in update_data.items():
        if campo == "beneficiario_nome" and isinstance(valor, str):
            valor = valor.strip()
        setattr(bolsa, campo, valor)

    for item in anexos_upd or []:
        arq_uuid = None
        tipo_doc = "Comprovante da Indicação"
        if isinstance(item, dict):
            raw_id = item.get("arquivo_id") or item.get("id")
            if raw_id:
                arq_uuid = UUID(str(raw_id))
            if item.get("tipo_documento") or item.get("label"):
                tipo_doc = str(item.get("tipo_documento") or item.get("label"))[:64]
        elif item:
            arq_uuid = UUID(str(item))
        if arq_uuid:
            if not bolsa.arquivo_id:
                bolsa.arquivo_id = arq_uuid
            db.add(
                BolsaAnexo(
                    id=uuid.uuid4(),
                    bolsa_id=bolsa.id,
                    tipo_documento=tipo_doc,
                    arquivo_id=arq_uuid,
                )
            )

    if bolsa.data_inicio and bolsa.data_fim and bolsa.data_fim < bolsa.data_inicio:
        raise HTTPException(
            status_code=422,
            detail="A data de fim não pode ser anterior à data de início.",
        )

    if any(k in update_data for k in ("modalidade", "duracao_meses", "duracao_dias")):
        try:
            validar_regras_duracao_bolsa(
                modalidade_norm=bolsa.modalidade,
                duracao_meses=float(bolsa.duracao_meses)
                if bolsa.duracao_meses is not None
                else None,
                duracao_dias=bolsa.duracao_dias,
            )
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    if any(k in update_data for k in ("tipo_fluxo", "pais_destino", "pais_origem")):
        pais_ref = (
            bolsa.pais_origem
            if (bolsa.tipo_fluxo == "IN" and bolsa.pais_origem)
            else bolsa.pais_destino
        )
        if pais_ref:
            bolsa.continente = derivar_continente_por_pais(pais_ref)
            bolsa.is_brics = is_pais_brics(pais_ref)

    if "data_inicio" in update_data and "ano" not in update_data and bolsa.data_inicio:
        bolsa.ano = bolsa.data_inicio.year if 2026 <= bolsa.data_inicio.year <= 2030 else None

    bolsa.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(bolsa)
    return bolsa


def remover_bolsa(db: Session, rede_id: str, bolsa_id: UUID) -> bool:
    """Remove bolsa cadastrada."""
    bolsa = obter_bolsa(db, rede_id, bolsa_id)
    db.delete(bolsa)
    db.commit()
    return True


def obter_estatisticas_bolsas(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> EstatisticasBolsasResponse:
    """Consolida estatísticas de bolsas da rede diretamente a partir do Módulo de Pedidos."""
    painel = obter_painel_execucao(db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, ano=ano)
    por_instituicao: dict[str, int] = defaultdict(int)
    for item in painel.itens_em_execucao:
        if getattr(item, "tipo", "bolsa") == "bolsa":
            ies_chave = (item.instituicao_id or "").strip() or "NAO_INFORMADA"
            por_instituicao[ies_chave] += 1

    return EstatisticasBolsasResponse(
        rede_id=rede_id,
        total_bolsas=painel.total_bolsas,
        por_tipo_fluxo=painel.por_tipo_fluxo,
        por_modalidade=painel.por_modalidade,
        por_status=painel.por_status,
        por_instituicao=dict(por_instituicao),
    )


# ── 3. Missões de Trabalho Internacionais ─────────────────────────────────────


def formatar_missao_response(missao: MissaoTrabalho) -> MissaoTrabalhoResponse:
    """Determina o nível de alocação ('instituicao', 'tema' ou 'projeto') e monta a response."""
    nivel = "instituicao"
    if missao.tema_id:
        nivel = "tema"
    elif missao.projeto_id:
        nivel = "projeto"

    return MissaoTrabalhoResponse(
        id=missao.id,
        rede_id=missao.rede_id,
        titulo=missao.titulo,
        descricao=missao.descricao,
        membro_nome=missao.membro_nome,
        pais_destino=missao.pais_destino,
        duracao_dias=missao.duracao_dias,
        auxilio_deslocamento=missao.auxilio_deslocamento,
        seguro_viagem=missao.seguro_viagem,
        instituicao_id=missao.instituicao_id,
        tema_id=missao.tema_id,
        projeto_id=missao.projeto_id,
        data_inicio=missao.data_inicio,
        data_fim=missao.data_fim,
        valor_total=missao.valor_total,
        categoria_membro=getattr(missao, "categoria_membro", None),
        tipo_missao=getattr(missao, "tipo_missao", None),
        com_acordo=bool(getattr(missao, "com_acordo", False)),
        acordo_id=getattr(missao, "acordo_id", None),
        valor_passagens=getattr(missao, "valor_passagens", None),
        valor_diarias=getattr(missao, "valor_diarias", None),
        valor_seguro=getattr(missao, "valor_seguro", None),
        diarias_equivalentes_auxpe=float(missao.duracao_dias - 1)
        if missao.duracao_dias and missao.duracao_dias >= 2
        else None,
        nivel_alocacao=nivel,
        origem_registro=getattr(missao, "origem_registro", "MANUAL_EXTERNO") or "MANUAL_EXTERNO",
        criado_em=missao.criado_em,
        atualizado_em=missao.atualizado_em,
    )


def listar_missoes(
    db: Session,
    rede_id: str,
    instituicao_id: str | None = None,
    tema_id: str | None = None,
    projeto_id: str | None = None,
    ies: str | None = None,
    ano: int | None = None,
) -> list[MissaoTrabalhoResponse]:
    """Lista missões de trabalho internacionais com filtros opcionais por nível."""
    query = db.query(MissaoTrabalho).filter(MissaoTrabalho.rede_id == rede_id)
    if projeto_id:
        query = query.filter(MissaoTrabalho.projeto_id == projeto_id)
    query = aplicar_filtros_cruzados(
        query,
        db,
        rede_id,
        MissaoTrabalho,
        ies=ies or instituicao_id,
        tema_id=tema_id,
        ano=ano,
    )

    missoes = query.order_by(
        MissaoTrabalho.data_inicio.desc().nullslast(), MissaoTrabalho.titulo
    ).all()
    return [formatar_missao_response(m) for m in missoes]


def obter_missao(db: Session, rede_id: str, missao_id: UUID) -> MissaoTrabalho:
    """Busca missão por UUID ou lança 404."""
    missao = (
        db.query(MissaoTrabalho)
        .filter(
            MissaoTrabalho.id == missao_id,
            MissaoTrabalho.rede_id == rede_id,
        )
        .first()
    )
    if not missao:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Missão de trabalho '{missao_id}' não encontrada na rede '{rede_id}'.",
        )
    return missao


def criar_missao(db: Session, rede_id: str, dados: MissaoTrabalhoCreate) -> MissaoTrabalhoResponse:
    """Cadastra nova missão de trabalho internacional."""
    membro_id = getattr(dados, "membro_comite_id", None)
    ano_ref = getattr(dados, "ano", None) or (dados.data_inicio.year if dados.data_inicio else None)
    if membro_id and ano_ref:
        existente = (
            db.query(MissaoTrabalho)
            .filter(
                MissaoTrabalho.rede_id == rede_id,
                MissaoTrabalho.membro_comite_id == membro_id,
                MissaoTrabalho.ano == ano_ref,
            )
            .first()
        )
        if existente:
            raise HTTPException(
                status_code=422,
                detail=f"Membro já possui missão registrada em {ano_ref} (limite de 1 missão/ano — Portaria 8/2018 Art. 9º-III / FIN-18).",
            )
    nova = MissaoTrabalho(
        rede_id=rede_id,
        titulo=dados.titulo,
        descricao=dados.descricao,
        membro_nome=dados.membro_nome,
        pais_destino=dados.pais_destino,
        duracao_dias=dados.duracao_dias,
        auxilio_deslocamento=dados.auxilio_deslocamento,
        seguro_viagem=dados.seguro_viagem,
        instituicao_id=dados.instituicao_id,
        tema_id=dados.tema_id,
        projeto_id=dados.projeto_id,
        data_inicio=dados.data_inicio,
        data_fim=dados.data_fim,
        valor_total=dados.valor_total,
        categoria_membro=dados.categoria_membro,
        tipo_missao=dados.tipo_missao,
        com_acordo=dados.com_acordo,
        acordo_id=dados.acordo_id,
        valor_passagens=dados.valor_passagens,
        valor_diarias=dados.valor_diarias,
        valor_seguro=dados.valor_seguro,
        origem_registro=dados.origem_registro or "MANUAL_EXTERNO",
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(nova)
    db.commit()
    db.refresh(nova)
    return formatar_missao_response(nova)


def atualizar_missao(
    db: Session,
    rede_id: str,
    missao_id: UUID,
    dados: MissaoTrabalhoUpdate,
) -> MissaoTrabalhoResponse:
    """Atualização parcial de dados da missão de trabalho."""
    missao = obter_missao(db, rede_id, missao_id)
    update_data = dados.model_dump(exclude_unset=True)

    for campo, valor in update_data.items():
        setattr(missao, campo, valor)

    # Validação do nível exclusivo se algum foi modificado
    niveis = [
        ("instituicao_id", missao.instituicao_id),
        ("tema_id", missao.tema_id),
        ("projeto_id", missao.projeto_id),
    ]
    preenchidos = [nome for nome, val in niveis if val is not None and str(val).strip()]
    if len(preenchidos) != 1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A missão deve estar vinculada a EXATAMENTE UM nível: 'instituicao_id', 'tema_id' ou 'projeto_id'.",
        )

    missao.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(missao)
    return formatar_missao_response(missao)


def remover_missao(db: Session, rede_id: str, missao_id: UUID) -> bool:
    """Remove missão cadastrada."""
    missao = obter_missao(db, rede_id, missao_id)
    db.delete(missao)
    db.commit()
    return True


def obter_estatisticas_missoes(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> EstatisticasMissoesResponse:
    """Consolida estatísticas e custos de missões da rede."""
    query = db.query(MissaoTrabalho).filter(MissaoTrabalho.rede_id == rede_id)
    query = aplicar_filtros_cruzados(
        query, db, rede_id, MissaoTrabalho, ies=ies, tema_id=tema_id, ano=ano
    )
    missoes = query.all()

    total_dias = 0
    com_auxilio = 0
    com_seguro = 0
    por_nivel = defaultdict(int)
    por_pais = defaultdict(int)
    por_instituicao = defaultdict(int)

    for m in missoes:
        total_dias += m.duracao_dias
        if m.auxilio_deslocamento:
            com_auxilio += 1
        if m.seguro_viagem:
            com_seguro += 1

        if m.instituicao_id:
            por_nivel["instituicao"] += 1
        elif m.tema_id:
            por_nivel["tema"] += 1
        elif m.projeto_id:
            por_nivel["projeto"] += 1

        por_pais[m.pais_destino] += 1
        ies_chave = (m.instituicao_id or "").strip() or "NAO_INFORMADA"
        por_instituicao[ies_chave] += 1

    return EstatisticasMissoesResponse(
        rede_id=rede_id,
        total_missoes=len(missoes),
        total_dias_em_missao=total_dias,
        com_auxilio_deslocamento=com_auxilio,
        com_seguro_viagem=com_seguro,
        por_nivel=dict(por_nivel),
        por_pais_destino=dict(por_pais),
        por_instituicao=dict(por_instituicao),
    )


# ── 4. Editais Internos de Mobilidade (editais_internos) ──────────────────────


def listar_editais_internos(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
    tipo_fluxo: str | None = None,
) -> list[EditalInterno]:
    """Lista editais internos de seleção de mobilidade da rede."""
    query = db.query(EditalInterno).filter(EditalInterno.rede_id == rede_id)
    if ies and _norm(ies):
        query = query.filter(EditalInterno.ies_emissora.ilike(f"%{ies.strip()}%"))
    if tipo_fluxo:
        query = query.filter(EditalInterno.tipo_fluxo == tipo_fluxo.strip().upper())
    if ano is not None:
        from sqlalchemy import extract

        query = query.filter(extract("year", EditalInterno.data_publicacao) == ano)
    return query.order_by(
        EditalInterno.data_publicacao.desc().nullslast(), EditalInterno.criado_em.desc()
    ).all()


def obter_edital_interno(db: Session, rede_id: str, edital_id: UUID) -> EditalInterno:
    """Obtém um edital interno pelo ID."""
    reg = (
        db.query(EditalInterno)
        .filter(EditalInterno.id == edital_id, EditalInterno.rede_id == rede_id)
        .first()
    )
    if not reg:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Edital interno não encontrado.",
        )
    return reg


def criar_edital_interno(db: Session, rede_id: str, dados: EditalInternoCreate) -> EditalInterno:
    """Cria novo edital interno na tabela editais_internos."""
    payload = dados.model_dump()
    payload["declaracao_lei_15124"] = bool(payload.get("declaracao_lei_15124"))
    if payload.get("qtd_recursos_interpostos") is None:
        payload["qtd_recursos_interpostos"] = 0
    if payload.get("ano") is None and payload.get("data_publicacao") is not None:
        payload["ano"] = payload["data_publicacao"].year
    reg = EditalInterno(rede_id=rede_id, **payload)
    db.add(reg)
    db.commit()
    db.refresh(reg)
    return reg


def atualizar_edital_interno(
    db: Session, rede_id: str, edital_id: UUID, dados: EditalInternoUpdate
) -> EditalInterno:
    """Atualiza parcialmente um edital interno."""
    reg = obter_edital_interno(db, rede_id, edital_id)
    mudancas = dados.model_dump(exclude_unset=True)
    if "declaracao_lei_15124" in mudancas and mudancas["declaracao_lei_15124"] is None:
        mudancas["declaracao_lei_15124"] = False
    for k, v in mudancas.items():
        setattr(reg, k, v)
    if (
        reg.data_publicacao is not None
        and reg.data_resultado is not None
        and reg.data_resultado < reg.data_publicacao
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="A data de resultado não pode ser anterior à data de publicação.",
        )
    if (
        reg.data_publicacao is not None
        and reg.data_limite_recurso is not None
        and reg.data_limite_recurso < reg.data_publicacao
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="A data limite para recurso não pode ser anterior à data de publicação.",
        )
    if (
        reg.data_limite_recurso is not None
        and reg.data_resposta_recursos is not None
        and reg.data_resposta_recursos < reg.data_limite_recurso
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="A data de resposta aos recursos não pode ser anterior ao prazo limite de recurso.",
        )
    if "data_publicacao" in mudancas and "ano" not in mudancas and reg.data_publicacao is not None:
        reg.ano = reg.data_publicacao.year
    reg.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(reg)
    return reg


def remover_edital_interno(db: Session, rede_id: str, edital_id: UUID) -> None:
    """Remove um edital interno."""
    reg = obter_edital_interno(db, rede_id, edital_id)
    db.delete(reg)
    db.commit()
