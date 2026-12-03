# -*- coding: utf-8 -*-
"""
mobilidade_service.py — Serviços e regras de negócio para a Dimensão 5: Mobilidade (IN/OUT).
Gerencia Diagnóstico de Mobilidade Agregado (2017-2024), Bolsas Futuras e Missões de Trabalho Internacionais.
"""

import logging
import unicodedata
import uuid
from collections import defaultdict
from datetime import UTC, date, datetime, timedelta
from typing import Any
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.geografia import derivar_continente_por_pais, is_pais_brics
from app.models import (
    BolsaAnexo,
    BolsaMobilidade,
    BolsaPeriodo,
    CatalogoCidadeAltoCusto,
    CatalogoPaisMoeda,
    CatalogoValorBeneficio,
    DiagnosticoMobilidade,
    DocumentoRede,
    EditalInterno,
    MissaoTrabalho,
)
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
    calcular_total_concessao_anexos_vi_vii,
    validar_niveis_missao,
)
from app.schemas.pedidos import (
    MODALIDADE_DOUTORADO_SANDUICHE_BRASIL,
    MODALIDADE_POS_DOC_IN,
    MODALIDADE_PROF_VISITANTE_IN,
    extrair_dias_do_payload,
    extrair_meses_do_payload,
    identificar_modalidade_bolsa,
    remover_acentos,
)
from app.services.beneficiarios_service import (
    garantir_acesso_beneficiario_rede as _garantir_acesso_beneficiario_rede,
    localizar_ou_criar_beneficiario,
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
    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=False)
    novo = DiagnosticoMobilidade(
        rede_id=rede_id,
        instituicao_id=dados.instituicao_id,
        continente=dados.continente,
        tipo_fluxo=dados.tipo_fluxo,
        modalidade=dados.modalidade,
        qtd_bolsas=dados.qtd_bolsas,
        ano_referencia=dados.ano_referencia,
        tema_id=tema_uuid,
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
    if "tema_id" in update_data:
        from app.services.filtros_service import resolver_tema_id

        update_data["tema_id"] = resolver_tema_id(
            db, rede_id, update_data["tema_id"], obrigatorio=False
        )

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


def _resolver_ies_item_mobilidade(
    ies_registro: Any = None,
    instituicao_id: Any = None,
    projeto_id: Any = None,
    *,
    projeto_ies_map: dict[str, str] | None = None,
    ies_padrao: str | None = None,
) -> str | None:
    """Deriva a IES do registro, do projeto vinculado ou da rede ativa (sem fallback hardcoded)."""
    for candidato in (ies_registro, instituicao_id):
        texto = str(candidato or "").strip()
        if texto:
            return texto
    if projeto_id and projeto_ies_map:
        ies_proj = str(projeto_ies_map.get(str(projeto_id).strip()) or "").strip()
        if ies_proj:
            return ies_proj
    padrao = str(ies_padrao or "").strip()
    return padrao or None


def _extrair_item_execucao_do_pedido(
    doc_id: str,
    dados: dict,
    *,
    ies_padrao: str | None = None,
    projeto_ies_map: dict[str, str] | None = None,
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
        modalidade_canonica
        in (
            MODALIDADE_PROF_VISITANTE_IN,
            MODALIDADE_POS_DOC_IN,
            MODALIDADE_DOUTORADO_SANDUICHE_BRASIL,
        )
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
        instituicao_id=_resolver_ies_item_mobilidade(
            dados.get("ies"),
            dados.get("instituicao_id"),
            dados.get("projeto_id"),
            projeto_ies_map=projeto_ies_map,
            ies_padrao=ies_padrao,
        ),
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
    *,
    tema_refs: set[str] | None = None,
) -> bool:
    ies_n = _norm(ies)
    tema_n = _norm(tema_id)
    if ies_n and (not item.instituicao_id or item.instituicao_id.strip().lower() != ies_n.lower()):
        return False
    if tema_n:
        item_tema = str(item.tema or "").strip().lower()
        if tema_refs:
            if item_tema not in tema_refs:
                return False
        elif item_tema != tema_n.lower():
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

    from app.models.rede import Projeto
    from app.services.filtros_service import buscar_tema_por_ref
    from app.services.governanca_service import obter_ies_coordenadora

    ies_padrao = obter_ies_coordenadora(db, rede_id)
    projeto_ies_map = {
        str(pid): str(ies_exec).strip()
        for pid, ies_exec in db.query(Projeto.id, Projeto.ies_executora)
        .filter(Projeto.rede_id == rede_id, Projeto.ies_executora.isnot(None))
        .all()
        if str(ies_exec or "").strip()
    }

    tema_refs: set[str] | None = None
    if _norm(tema_id):
        tema_obj = buscar_tema_por_ref(db, rede_id, tema_id)
        if tema_obj:
            tema_refs = {str(tema_obj.id).lower(), (tema_obj.nome or "").strip().lower()}
        else:
            tema_refs = {str(tema_id).strip().lower()}

    for doc_id, dados in rows:
        if not isinstance(dados, dict):
            continue
        item_resp = _extrair_item_execucao_do_pedido(
            doc_id, dados, ies_padrao=ies_padrao, projeto_ies_map=projeto_ies_map
        )
        if item_resp and _item_passa_filtros(
            item_resp, ies=ies, tema_id=tema_id, ano=ano, tema_refs=tema_refs
        ):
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
                instituicao_id=_resolver_ies_item_mobilidade(
                    m.instituicao_id,
                    projeto_id=m.projeto_id,
                    projeto_ies_map=projeto_ies_map,
                    ies_padrao=ies_padrao,
                ),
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


_MAPA_MODALIDADE_CATALOGO = {
    "DOUTORADO_SANDUICHE": "DOUTORADO_SANDUICHE_EXTERIOR",
    "CAPACITACAO_CURTA": "CAPACITACAO_CURTA_DURACAO",
    "PROFESSOR_VISITANTE_OUT": "PROFESSOR_VISITANTE_SENIOR",
    "PROFESSOR_VISITANTE_IN": "PROFESSOR_VISITANTE_BRASIL",
    "JOVEM_TALENTO": "JOVEM_TALENTO_BRASIL",
    "POS_DOC_IN": "POS_DOUTORADO_BRASIL",
}

_PAISES_AMERICA_CENTRAL_CARIBE = frozenset(
    {"cuba", "mexico", "costa rica", "panama", "republica dominicana", "porto rico", "guatemala"}
)


def _norm_catalogo(texto: str | None) -> str:
    nfkd = unicodedata.normalize("NFKD", str(texto or ""))
    sem_acento = "".join(c for c in nfkd if not unicodedata.combining(c))
    return " ".join(sem_acento.lower().split())


def _regiao_catalogo_por_pais(pais: str | None, regiao_pais_moeda: str | None) -> str | None:
    reg = (regiao_pais_moeda or "").strip().upper() or None
    if not reg and pais:
        reg = derivar_continente_por_pais(pais)
    if reg == "AMERICA_LATINA_CARIBE":
        if _norm_catalogo(pais) in _PAISES_AMERICA_CENTRAL_CARIBE:
            return "AMERICA_CENTRAL"
        return "AMERICA_SUL"
    return reg


def _buscar_item_catalogo_beneficio(
    db: Session,
    *,
    beneficio: str,
    moeda: str,
    modalidade: str | None = None,
    regiao: str | None = None,
    condicao_familiar: str | None = None,
) -> CatalogoValorBeneficio | None:
    itens = (
        db.query(CatalogoValorBeneficio)
        .filter(
            CatalogoValorBeneficio.ativo.is_(True),
            CatalogoValorBeneficio.beneficio == beneficio,
            CatalogoValorBeneficio.moeda == moeda,
        )
        .order_by(CatalogoValorBeneficio.vigencia_inicio.desc())
        .all()
    )
    if not itens:
        return None

    def _pontuacao(it: CatalogoValorBeneficio) -> int | None:
        if it.modalidade is not None and it.modalidade != modalidade:
            return None
        if it.regiao is not None and it.regiao != regiao:
            return None
        if it.condicao_familiar is not None and it.condicao_familiar != condicao_familiar:
            return None
        return (
            (4 if it.modalidade == modalidade and modalidade is not None else 0)
            + (2 if it.regiao == regiao and regiao is not None else 0)
            + (
                1
                if it.condicao_familiar == condicao_familiar and condicao_familiar is not None
                else 0
            )
        )

    candidatos = [(_pontuacao(it), it) for it in itens]
    validos = [(p, it) for p, it in candidatos if p is not None]
    if not validos:
        return None
    validos.sort(key=lambda par: par[0], reverse=True)
    return validos[0][1]


def resolver_valores_catalogo_bolsa(
    db: Session,
    *,
    modalidade: str,
    tipo_fluxo: str,
    pais_destino: str | None = None,
    pais_origem: str | None = None,
    cidade_destino: str | None = None,
    duracao_meses: float | None = None,
    duracao_dias: int | None = None,
    periodos: list[Any] | None = None,
    qtd_dependentes: int = 0,
    moeda_informada: str | None = None,
    is_cidade_alto_custo_informado: bool | None = None,
    taxa_conversao: float | None = None,
    valores_informados: dict[str, float | None] | None = None,
) -> dict[str, Any]:
    """Consulta `catalogo_pais_moeda`, `catalogo_cidade_alto_custo` e `catalogo_valor_beneficio`
    para derivar moeda, flag de alto custo, sugerir valores das Portarias 1/2020 e 315/2024
    e registrar divergências quando o usuário informar valor diferente do catálogo (F-13)."""
    fluxo = (tipo_fluxo or "OUT").strip().upper()
    pais_ref = pais_origem if (fluxo == "IN" and pais_origem) else pais_destino
    pais_norm = _norm_catalogo(pais_ref)

    pais_row = None
    if pais_norm:
        for row in db.query(CatalogoPaisMoeda).all():
            if _norm_catalogo(row.pais) == pais_norm:
                pais_row = row
                break

    if fluxo == "IN":
        moeda_efetiva = "BRL"
    elif moeda_informada and moeda_informada.strip().upper() != "BRL":
        moeda_efetiva = moeda_informada.strip().upper()
    elif pais_row is not None:
        moeda_efetiva = pais_row.moeda
    else:
        moeda_efetiva = (moeda_informada or "BRL").strip().upper()

    is_alto_custo = bool(is_cidade_alto_custo_informado)
    if cidade_destino and cidade_destino.strip():
        cid_norm = _norm_catalogo(cidade_destino)
        q_cid = db.query(CatalogoCidadeAltoCusto).filter(
            CatalogoCidadeAltoCusto.ativo.is_(True),
            CatalogoCidadeAltoCusto.cidade_normalizada == cid_norm,
        )
        if pais_norm:
            q_cid = q_cid.filter(CatalogoCidadeAltoCusto.pais_normalizado == pais_norm)
        if q_cid.first() is not None:
            is_alto_custo = True

    mod_cat = _MAPA_MODALIDADE_CATALOGO.get(modalidade, modalidade)
    regiao_viagem = _regiao_catalogo_por_pais(
        pais_ref, pais_row.regiao if pais_row is not None else None
    )
    regiao_local = "BRASIL" if fluxo == "IN" else None
    dep_cond = (
        f"{int(qtd_dependentes)}_dependente{'s' if int(qtd_dependentes) > 1 else ''}"
        if qtd_dependentes > 0
        else None
    )

    consultas: list[tuple[str, str, str | None, str | None, str | None]] = [
        ("valor_mensalidade", "mensalidade", mod_cat, regiao_local, None),
        ("valor_auxilio_deslocamento", "auxilio_deslocamento", None, regiao_viagem, None),
        (
            "valor_auxilio_instalacao",
            "auxilio_instalacao",
            None if fluxo == "IN" else mod_cat,
            regiao_local,
            None,
        ),
        ("valor_seguro_saude", "seguro_saude", None, regiao_local, "solteiro"),
    ]
    if is_alto_custo and fluxo == "OUT":
        consultas.append(("valor_adicional_localidade", "adicional_localidade", None, None, None))
    if qtd_dependentes > 0:
        consultas.extend(
            [
                (
                    "valor_adicional_dependente_mensal",
                    "adicional_dependente_mensalidade",
                    None,
                    None,
                    dep_cond,
                ),
                (
                    "valor_adicional_dependente_deslocamento",
                    "adicional_dependente_deslocamento",
                    None,
                    regiao_viagem,
                    dep_cond,
                ),
                (
                    "valor_adicional_dependente_instalacao",
                    "adicional_dependente_instalacao",
                    None,
                    None,
                    dep_cond,
                ),
                (
                    "valor_adicional_dependente_seguro",
                    "adicional_dependente_seguro",
                    None,
                    None,
                    dep_cond,
                ),
            ]
        )

    informados = dict(valores_informados or {})
    valores_resolvidos: dict[str, float | None] = {k: informados.get(k) for k in informados}
    valores_catalogo: dict[str, float] = {}
    divergencias: list[dict[str, Any]] = []

    for campo, beneficio, mod_q, reg_q, cond_q in consultas:
        item = _buscar_item_catalogo_beneficio(
            db,
            beneficio=beneficio,
            moeda=moeda_efetiva,
            modalidade=mod_q,
            regiao=reg_q,
            condicao_familiar=cond_q,
        )
        if item is None:
            continue
        val_cat = float(item.valor)
        valores_catalogo[campo] = val_cat
        val_inf = informados.get(campo)
        if val_inf is None:
            valores_resolvidos[campo] = val_cat
        elif abs(float(val_inf) - val_cat) > 0.01:
            divergencias.append(
                {
                    "campo": campo,
                    "informado": float(val_inf),
                    "catalogo": val_cat,
                    "moeda": moeda_efetiva,
                    "portaria": item.portaria,
                    "mensagem": (
                        f"{campo}: valor informado ({val_inf:.2f} {moeda_efetiva}) difere do "
                        f"catálogo vigente ({val_cat:.2f} {moeda_efetiva} — {item.portaria})."
                    ),
                }
            )

    total = None
    if any(
        valores_resolvidos.get(k) is not None
        for k in (
            "valor_mensalidade",
            "valor_auxilio_deslocamento",
            "valor_auxilio_instalacao",
            "valor_seguro_saude",
            "valor_adicional_localidade",
            "valor_adicional_dependente_mensal",
            "valor_adicional_dependente_deslocamento",
            "valor_adicional_dependente_instalacao",
            "valor_adicional_dependente_seguro",
        )
    ):
        total = calcular_total_concessao_anexos_vi_vii(
            modalidade=modalidade,
            periodos=periodos,
            duracao_meses=duracao_meses,
            duracao_dias=duracao_dias,
            valor_mensalidade=valores_resolvidos.get("valor_mensalidade"),
            valor_auxilio_deslocamento=valores_resolvidos.get("valor_auxilio_deslocamento"),
            valor_auxilio_instalacao=valores_resolvidos.get("valor_auxilio_instalacao"),
            valor_seguro_saude=valores_resolvidos.get("valor_seguro_saude"),
            valor_adicional_localidade=valores_resolvidos.get("valor_adicional_localidade"),
            valor_adicional_dependente_mensal=valores_resolvidos.get(
                "valor_adicional_dependente_mensal"
            ),
            valor_adicional_dependente_deslocamento=valores_resolvidos.get(
                "valor_adicional_dependente_deslocamento"
            ),
            valor_adicional_dependente_instalacao=valores_resolvidos.get(
                "valor_adicional_dependente_instalacao"
            ),
            valor_adicional_dependente_seguro=valores_resolvidos.get(
                "valor_adicional_dependente_seguro"
            ),
            taxa_conversao=taxa_conversao,
        )

    return {
        "moeda": moeda_efetiva,
        "is_cidade_alto_custo": is_alto_custo,
        "valores_resolvidos": valores_resolvidos,
        "valores_catalogo": valores_catalogo,
        "divergencias_catalogo": divergencias,
        "valor_total_concessao": total,
    }


def _duracao_em_meses_bolsa(duracao_meses: Any, duracao_dias: Any) -> float:
    if duracao_meses is not None:
        return float(duracao_meses)
    if duracao_dias is not None:
        return round(float(duracao_dias) / 30.0, 2)
    return 0.0


def recalcular_duracao_acumulada(
    db: Session,
    *,
    bolsa_id: UUID | None = None,
    bolsa_origem_id: UUID | None = None,
    duracao_meses: float | None = None,
    duracao_dias: int | None = None,
) -> dict[str, Any]:
    """Percorre a cadeia `bolsa_origem_id` e recalcula a duração acumulada (F-23 / Edital 13.4-II/III)."""
    total = 0.0
    cadeia: list[str] = []
    visitados: set[UUID] = set()

    if bolsa_id is not None:
        visitados.add(bolsa_id)
        if duracao_meses is None and duracao_dias is None:
            atual = db.query(BolsaMobilidade).filter(BolsaMobilidade.id == bolsa_id).first()
            if not atual:
                raise HTTPException(status_code=404, detail=f"Bolsa '{bolsa_id}' não encontrada.")
            total += _duracao_em_meses_bolsa(atual.duracao_meses, atual.duracao_dias)
            cadeia.append(str(atual.id))
            if bolsa_origem_id is None:
                bolsa_origem_id = atual.bolsa_origem_id
        else:
            total += _duracao_em_meses_bolsa(duracao_meses, duracao_dias)
            cadeia.append(str(bolsa_id))
    else:
        total += _duracao_em_meses_bolsa(duracao_meses, duracao_dias)

    cursor_id = bolsa_origem_id
    while cursor_id is not None:
        if cursor_id in visitados:
            raise HTTPException(
                status_code=422,
                detail="Ciclo detectado na cadeia de renovações (bolsa_origem_id).",
            )
        visitados.add(cursor_id)
        anterior = db.query(BolsaMobilidade).filter(BolsaMobilidade.id == cursor_id).first()
        if not anterior:
            break
        total += _duracao_em_meses_bolsa(anterior.duracao_meses, anterior.duracao_dias)
        cadeia.append(str(anterior.id))
        cursor_id = anterior.bolsa_origem_id

    total = round(total, 1)
    if total > 36.0:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Renovação excede o teto máximo de 36 meses acumulados ({total:.1f} meses; "
                "Edital 13.4-II/III / F-23)."
            ),
        )

    alerta = None
    if bolsa_origem_id is not None and total >= 30.0:
        alerta = (
            f"Alerta preventivo: duração acumulada na cadeia de renovações atingiu "
            f"{total:.1f} de 36.0 meses permitidos (restam {max(0.0, round(36.0 - total, 1)):.1f} meses)."
        )

    return {
        "duracao_acumulada_meses": total,
        "cadeia_ids": cadeia,
        "alerta_renovacao": alerta,
    }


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


def _vincular_ou_criar_beneficiario_indicacao(
    db: Session, rede_id: str, dados: BolsaMobilidadeCreate
):
    """Localiza ou cria ficha mínima do beneficiário indicado na bolsa."""
    pais_res = dados.pais_origem if dados.tipo_fluxo == "IN" and dados.pais_origem else "Brasil"
    ben, _criado = localizar_ou_criar_beneficiario(
        db,
        rede_id=rede_id,
        nome=dados.beneficiario_nome.strip(),
        email=getattr(dados, "beneficiario_email", None),
        documento=getattr(dados, "beneficiario_documento", None),
        vinculo=dados.categoria_beneficiario,
        ies=dados.instituicao_id,
        ppg=dados.ppg_id,
        pais_residencia=pais_res,
        lattes=getattr(dados, "beneficiario_lattes", None),
        orcid=getattr(dados, "beneficiario_orcid", None),
        tema_id=dados.tema_id,
        ano=dados.ano,
        origem="manual",
    )
    return ben


def _validar_elegibilidade_beneficiario_bolsa(
    db: Session,
    rede_id: str,
    ben: Any | None,
    beneficiario_id: UUID | None,
    modalidade: str,
    tipo_fluxo: str | None,
    projeto_id: str | None,
    duracao_meses: Any,
    duracao_dias: Any,
    status_efetivo: str,
    data_inicio: date | None,
    data_fim: date | None,
    indicacao_minima: bool = False,
    bolsa_origem_id: UUID | None = None,
    bolsa_atual_id: UUID | None = None,
) -> None:
    """Valida travas normativas da bolsa: D-12, DOC-18, FIN-28, F-20, D-08, D-14 e F-26."""
    from datetime import date as date_cls

    from fastapi import HTTPException

    from app.models.governanca import Comite, MembroComite
    from app.models.rede import Projeto

    if not beneficiario_id:
        return

    if ben:
        # D-12: Vedado pesquisador aposentado
        if getattr(ben, "aposentado", False):
            raise HTTPException(
                status_code=422,
                detail="Bolsista aposentado é vedado pelas normas do Edital CAPES Global (D-12).",
            )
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
        if projeto_id:
            proj = db.query(Projeto).filter(Projeto.id == projeto_id).first()
            if proj and proj.coordenador_beneficiario_id == ben.id:
                raise HTTPException(
                    status_code=422,
                    detail="Coordenador de projeto não pode ser bolsista do próprio projeto (DOC-18).",
                )
        # FIN-28: Na indicação inicial (rascunho/planejada) o estrangeiro ainda completará em Meus dados;
        # exige ficha completa ao implementar/conceder ou quando beneficiário já vinculado manualmente.
        exigir_ficha_in = tipo_fluxo == "IN" and (
            status_efetivo not in ("rascunho", "aguardando_beneficiario", "planejada")
            or not indicacao_minima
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

    excluir_ids = [uid for uid in (bolsa_atual_id, bolsa_origem_id) if uid is not None]

    # F-20 / MET-18: Vedada nova bolsa na mesma modalidade (Portaria 1/2020 Art. 7º), exceto renovação direta via bolsa_origem_id
    if status_efetivo != "rascunho":
        q_mesma = db.query(BolsaMobilidade).filter(
            BolsaMobilidade.beneficiario_id == beneficiario_id,
            BolsaMobilidade.modalidade == modalidade,
            BolsaMobilidade.status.notin_(("cancelada", "desistencia", "rascunho")),
        )
        if excluir_ids:
            q_mesma = q_mesma.filter(BolsaMobilidade.id.notin_(excluir_ids))
        if q_mesma.first():
            raise HTTPException(
                status_code=422,
                detail=f"Vedada nova concessão na mesma modalidade '{modalidade}' (Portaria 1/2020 Art. 7º / F-20).",
            )

    # D-08 / FIN-30: Vedado acúmulo simultâneo ou períodos sobrepostos para o mesmo beneficiário
    statuses_inativos = (
        "cancelada",
        "desistencia",
        "concluida",
        "finalizada",
        "em_intersticio",
        "rascunho",
    )
    if status_efetivo not in statuses_inativos:
        q_outras = db.query(BolsaMobilidade).filter(
            BolsaMobilidade.beneficiario_id == beneficiario_id,
            BolsaMobilidade.status.notin_(statuses_inativos),
        )
        if excluir_ids:
            q_outras = q_outras.filter(BolsaMobilidade.id.notin_(excluir_ids))
        outras = q_outras.all()
        for outra in outras:
            sobrepoe_datas = bool(
                data_inicio
                and data_fim
                and outra.data_inicio
                and outra.data_fim
                and outra.data_inicio <= data_fim
                and data_inicio <= outra.data_fim
            )
            if sobrepoe_datas or (
                status_efetivo in ("implementada", "em_andamento", "em_curso")
                and outra.status in ("implementada", "em_andamento", "em_curso")
            ):
                raise HTTPException(
                    status_code=422,
                    detail="Vedado acúmulo simultâneo ou sobreposto de bolsas para o mesmo beneficiário (D-08 / Portaria CAPES nº 23/2017).",
                )

    # D-14: Tetos acumulados de 24 meses (Mestrado) e 48 meses (Doutorado)
    mod_up = (modalidade or "").upper()
    dur_atual = _duracao_em_meses_bolsa(duracao_meses, duracao_dias)
    for nivel_key, teto_meses, rotulo in (
        ("DOUTORADO", 48.0, "doutorado"),
        ("MESTRADO", 24.0, "mestrado"),
    ):
        if nivel_key in mod_up:
            q_nivel = db.query(BolsaMobilidade).filter(
                BolsaMobilidade.beneficiario_id == beneficiario_id,
                BolsaMobilidade.modalidade.ilike(f"%{nivel_key}%"),
                BolsaMobilidade.status.notin_(("cancelada", "desistencia", "rascunho")),
            )
            if bolsa_atual_id is not None:
                q_nivel = q_nivel.filter(BolsaMobilidade.id != bolsa_atual_id)
            total_nivel = sum(
                _duracao_em_meses_bolsa(b.duracao_meses, b.duracao_dias) for b in q_nivel.all()
            )
            if total_nivel + dur_atual > teto_meses:
                raise HTTPException(
                    status_code=422,
                    detail=f"Duração total de bolsas de {rotulo} excede o limite de {int(teto_meses)} meses (Portaria 23/2017 / D-14).",
                )

    # F-26: Interstício cumprido antes de iniciar nova bolsa (não se aplica a renovação via bolsa_origem_id)
    if bolsa_origem_id is None and status_efetivo != "rascunho":
        q_inter = db.query(BolsaMobilidade).filter(
            BolsaMobilidade.beneficiario_id == beneficiario_id,
            BolsaMobilidade.status.notin_(("cancelada", "desistencia", "rascunho")),
        )
        if bolsa_atual_id is not None:
            q_inter = q_inter.filter(BolsaMobilidade.id != bolsa_atual_id)
        data_ref = data_inicio or date_cls.today()
        for prev in q_inter.all():
            if prev.intersticio_fim is not None and data_ref < prev.intersticio_fim:
                raise HTTPException(
                    status_code=422,
                    detail=f"Beneficiário ainda em período de interstício obrigatório até {prev.intersticio_fim} antes de nova bolsa (F-26).",
                )
            if prev.status == "em_intersticio" and prev.intersticio_fim is None:
                raise HTTPException(
                    status_code=422,
                    detail="Beneficiário possui bolsa em interstício pendente de conclusão antes de nova bolsa (F-26).",
                )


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


def _sincronizar_periodos_e_documentos_bolsa(
    db: Session,
    rede_id: str,
    bolsa: BolsaMobilidade,
    periodos_in: list[Any] | None = None,
) -> None:
    """Persiste períodos fracionados em `bolsa_periodos` (F-21) e cria documentos de chegada/retorno (F-17)."""
    if periodos_in is not None:
        db.query(BolsaPeriodo).filter(BolsaPeriodo.bolsa_id == bolsa.id).delete()
        for idx, p in enumerate(periodos_in, start=1):
            ini = p.inicio if hasattr(p, "inicio") else p["inicio"]
            fim = p.fim if hasattr(p, "fim") else p["fim"]
            ordem = (p.ordem if hasattr(p, "ordem") else p.get("ordem")) or idx
            db.add(
                BolsaPeriodo(
                    id=uuid.uuid4(),
                    bolsa_id=bolsa.id,
                    ordem=int(ordem),
                    inicio=ini,
                    fim=fim,
                )
            )

    st = (bolsa.status or "").strip().lower()
    if st in ("implementada", "em_andamento", "em_curso"):
        existentes = {
            d.tipo
            for d in db.query(DocumentoRede)
            .filter(DocumentoRede.rede_id == rede_id, DocumentoRede.bolsa_id == bolsa.id)
            .all()
            if d.tipo
        }
        docs_a_criar: list[tuple[str, str, date | None]] = []
        if bolsa.data_inicio is not None:
            prazo_cheg = bolsa.data_inicio + timedelta(days=30)
            docs_a_criar.append(("comprovante_chegada", "chegada", prazo_cheg))
            if (bolsa.tipo_fluxo or "OUT").upper() == "OUT":
                docs_a_criar.append(("apolice_seguro", "chegada", prazo_cheg))
        if bolsa.data_fim is not None:
            prazo_ret = bolsa.data_fim + timedelta(days=60)
            docs_a_criar.append(("comprovante_retorno", "retorno", prazo_ret))
        for tipo_doc, etapa_doc, prazo_doc in docs_a_criar:
            if tipo_doc in existentes:
                continue
            db.add(
                DocumentoRede(
                    id=uuid.uuid4(),
                    rede_id=rede_id,
                    ies=bolsa.instituicao_id,
                    escopo="bolsa",
                    vinculo_id=str(bolsa.id),
                    bolsa_id=bolsa.id,
                    tipo=tipo_doc,
                    etapa=etapa_doc,
                    obrigatorio_para=bolsa.modalidade,
                    prazo=prazo_doc,
                    status="pendente",
                    tema_id=bolsa.tema_id,
                    ano=bolsa.ano,
                )
            )


def _alertar_perda_auxilios_embarque(db: Session, rede_id: str, bolsa: BolsaMobilidade) -> None:
    """Avisa o Comitê Administrativo da perda dos auxílios por embarque antecipado (4.1 B.3)."""
    from app.core.config import settings
    from app.services.notificacao_service import AlvoNotificacao, Mensagem, notificar

    limite = 30 if (bolsa.tipo_fluxo or "").upper() == "OUT" else 60
    nome = bolsa.beneficiario_nome or "bolsista"
    resumo = (
        f"{nome} embarcou em {bolsa.data_embarque:%d/%m/%Y}, mais de {limite} dias antes do início "
        f"({bolsa.data_inicio:%d/%m/%Y}), sem autorização da CAPES: auxílio deslocamento e "
        "auxílio instalação foram zerados na concessão (Anexo XI Cl. 4ª IV / Anexo XII)."
    )
    try:
        notificar(
            db,
            AlvoNotificacao(rede=rede_id, papeis=["comite_administrativo"]),
            Mensagem(
                tipo="bolsa_perda_auxilios_embarque",
                titulo=f"Perda de auxílios por embarque antecipado — {nome}",
                resumo=resumo,
                corpo_html=f"<p>{resumo}</p>",
                link=f"{settings.SITE_URL}/redes/{rede_id}/dimensoes/mobilidade/",
                assunto=f"Perda de auxílios por embarque antecipado — {nome}",
                meta={"bolsa_id": str(bolsa.id)},
            ),
        )
    except Exception as exc:  # o alerta não pode desfazer a gravação da bolsa
        logging.getLogger(__name__).error("[bolsa] falha ao alertar perda de auxílios: %s", exc)


def criar_bolsa(
    db: Session, rede_id: str, dados: BolsaMobilidadeCreate, indicado_por: str | None = None
) -> BolsaMobilidade:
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

    from app.models.onda0_entidades import BeneficiarioRede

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
    _validar_elegibilidade_beneficiario_bolsa(
        db,
        rede_id=rede_id,
        ben=ben,
        beneficiario_id=beneficiario_id_resolvido,
        modalidade=dados.modalidade,
        tipo_fluxo=dados.tipo_fluxo,
        projeto_id=dados.projeto_id,
        duracao_meses=dados.duracao_meses,
        duracao_dias=dados.duracao_dias,
        status_efetivo=status_efetivo,
        data_inicio=dados.data_inicio,
        data_fim=dados.data_fim,
        indicacao_minima=indicacao_minima,
        bolsa_origem_id=dados.bolsa_origem_id,
    )
    if status_efetivo != "rascunho":
        # 4.4: prestação de contas individual vencida bloqueia nova concessão ao inadimplente.
        from app.services.inadimplencia_service import exigir_adimplencia

        exigir_adimplencia(
            db,
            rede_id,
            emails=(email_indicacao, getattr(ben, "email", None)),
            beneficiario_ids=(beneficiario_id_resolvido,),
            acao="a indicação de bolsa",
        )
        # 4.1 A.1: autoindicação, parentesco e conflito com a comissão da chamada.
        from app.services import conflito_interesse_service

        conflito_interesse_service.validar_conflitos_indicacao_bolsa(db, rede_id, dados, ben)
        if status_efetivo in conflito_interesse_service.STATUS_CONCESSAO:
            conflito_interesse_service.exigir_declaracoes_concessao(dados, ben)

    _validar_ppg_rede(db, rede_id, dados.ppg_id)
    if status_efetivo != "rascunho":
        from app.services.elegibilidade_service import validar_elegibilidade_complementar

        validar_elegibilidade_complementar(
            db,
            rede_id,
            ben=ben,
            modalidade=dados.modalidade,
            ppg_id=dados.ppg_id,
            data_inicio=dados.data_inicio,
        )

    # F-23: recalcula a duração acumulada pela cadeia bolsa_origem_id
    alerta_renovacao = None
    dur_acum_recalc = dados.duracao_acumulada_meses
    if dados.bolsa_origem_id is not None:
        info_renov = recalcular_duracao_acumulada(
            db,
            bolsa_origem_id=dados.bolsa_origem_id,
            duracao_meses=dados.duracao_meses,
            duracao_dias=dados.duracao_dias,
        )
        dur_acum_recalc = info_renov["duracao_acumulada_meses"]
        alerta_renovacao = info_renov["alerta_renovacao"]

    # F-13: consulta catálogos normativos (moeda, alto custo, valores Portaria 1/2020 e 315/2024)
    campos_beneficio = (
        "valor_mensalidade",
        "valor_auxilio_deslocamento",
        "valor_auxilio_instalacao",
        "valor_seguro_saude",
        "valor_adicional_localidade",
        "valor_adicional_dependente_mensal",
        "valor_adicional_dependente_deslocamento",
        "valor_adicional_dependente_instalacao",
        "valor_adicional_dependente_seguro",
    )
    info_cat = resolver_valores_catalogo_bolsa(
        db,
        modalidade=dados.modalidade,
        tipo_fluxo=dados.tipo_fluxo,
        pais_destino=dados.pais_destino,
        pais_origem=dados.pais_origem,
        cidade_destino=getattr(dados, "cidade_destino", None),
        duracao_meses=dados.duracao_meses,
        duracao_dias=dados.duracao_dias,
        periodos=getattr(dados, "periodos", None),
        qtd_dependentes=int(getattr(dados, "qtd_dependentes", 0) or 0),
        moeda_informada=dados.moeda,
        is_cidade_alto_custo_informado=dados.is_cidade_alto_custo,
        taxa_conversao=dados.taxa_conversao,
        valores_informados={k: getattr(dados, k, None) for k in campos_beneficio},
    )
    vals_ben = info_cat["valores_resolvidos"]

    origem = dados.origem_registro or "MANUAL_EXTERNO"
    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=False)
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
        nivel_curso=getattr(dados, "nivel_curso", None),
        justificativa_preterir_reserva=getattr(dados, "justificativa_preterir_reserva", None),
        indicado_por=(indicado_por or "").strip().lower() or None,
        ppg_id=dados.ppg_id,
        fonte_recurso=dados.fonte_recurso,
        data_inicio=dados.data_inicio,
        data_fim=dados.data_fim,
        status=status_efetivo,
        janela=getattr(dados, "janela", None),
        situacao_selecao=getattr(dados, "situacao_selecao", None),
        valor_mensal=dados.valor_mensal,
        valor_mensalidade=vals_ben.get("valor_mensalidade"),
        valor_auxilio_deslocamento=vals_ben.get("valor_auxilio_deslocamento"),
        valor_auxilio_instalacao=vals_ben.get("valor_auxilio_instalacao"),
        valor_seguro_saude=vals_ben.get("valor_seguro_saude"),
        valor_adicional_localidade=vals_ben.get("valor_adicional_localidade"),
        qtd_dependentes=int(getattr(dados, "qtd_dependentes", 0) or 0),
        valor_adicional_dependente_mensal=vals_ben.get("valor_adicional_dependente_mensal"),
        valor_adicional_dependente_deslocamento=vals_ben.get(
            "valor_adicional_dependente_deslocamento"
        ),
        valor_adicional_dependente_instalacao=vals_ben.get("valor_adicional_dependente_instalacao"),
        valor_adicional_dependente_seguro=vals_ben.get("valor_adicional_dependente_seguro"),
        is_cidade_alto_custo=info_cat["is_cidade_alto_custo"],
        moeda=info_cat["moeda"],
        taxa_conversao=dados.taxa_conversao,
        valor_total_concessao=info_cat["valor_total_concessao"],
        qtd_periodos_fracionamento=int(dados.qtd_periodos_fracionamento or 1),
        duracao_acumulada_meses=dur_acum_recalc,
        bolsa_origem_id=dados.bolsa_origem_id,
        data_retorno_brasil=dados.data_retorno_brasil,
        data_embarque=getattr(dados, "data_embarque", None),
        autorizacao_embarque_antecipado=bool(
            getattr(dados, "autorizacao_embarque_antecipado", False)
        ),
        autorizacao_embarque_arquivo_id=getattr(dados, "autorizacao_embarque_arquivo_id", None),
        perda_auxilios_embarque=bool(getattr(dados, "perda_auxilios_embarque", False)),
        intersticio_inicio=dados.intersticio_inicio,
        intersticio_fim=dados.intersticio_fim,
        intersticio_adiado_ate=getattr(dados, "intersticio_adiado_ate", None),
        atualizacao_cadastral_em=getattr(dados, "atualizacao_cadastral_em", None),
        finalidade_capacitacao=getattr(dados, "finalidade_capacitacao", None),
        declaracao_nao_acumulacao=bool(dados.declaracao_nao_acumulacao),
        declaracao_ausencia_parentesco=bool(dados.declaracao_ausencia_parentesco),
        edital_interno_id=dados.edital_interno_id,
        tema_id=tema_uuid,
        projeto_id=dados.projeto_id,
        ano=dados.ano,
        arquivo_id=dados.arquivo_id,
        origem_registro=origem,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    from app.services.duracao_canonica import aplicar_canonicos_bolsa

    aplicar_canonicos_bolsa(nova)
    from app.services.cotas_service import validar_saldo_cota

    validar_saldo_cota(db, rede_id, nova)
    from app.services.janelas_service import validar_janela_indicacao

    validar_janela_indicacao(db, rede_id, nova)
    db.add(nova)
    db.flush()

    _sincronizar_periodos_e_documentos_bolsa(
        db,
        rede_id=rede_id,
        bolsa=nova,
        periodos_in=getattr(dados, "periodos", None),
    )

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
    if nova.perda_auxilios_embarque:
        _alertar_perda_auxilios_embarque(db, rede_id, nova)
    nova.divergencias_catalogo = info_cat["divergencias_catalogo"]
    nova.alerta_renovacao = alerta_renovacao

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
    status_anterior = (bolsa.status or "planejada").strip().lower()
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
    if "tema_id" in update_data:
        from app.services.filtros_service import resolver_tema_id

        update_data["tema_id"] = resolver_tema_id(
            db, rede_id, update_data["tema_id"], obrigatorio=False
        )

    if any(k in update_data for k in ("modalidade", "categoria_beneficiario", "nivel_curso")):
        # 4.1 A.3: confere a combinação final (gravada + alterada), não só o que veio no PUT.
        from app.schemas.mobilidade import validar_categoria_e_nivel_curso

        try:
            update_data["nivel_curso"] = validar_categoria_e_nivel_curso(
                update_data.get("modalidade", bolsa.modalidade),
                update_data.get("categoria_beneficiario", bolsa.categoria_beneficiario),
                update_data.get("nivel_curso", bolsa.nivel_curso),
                rascunho=update_data.get("status", bolsa.status) == "rascunho",
            )
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    update_data.pop("perda_auxilios_embarque", None)  # calculado abaixo (4.1 B.3)
    anexos_upd = update_data.pop("anexos", None)
    cidade_destino_upd = update_data.pop("cidade_destino", None)
    periodos_upd = update_data.pop("periodos", None)
    for campo, valor in update_data.items():
        if campo == "beneficiario_nome" and isinstance(valor, str):
            valor = valor.strip()
        if hasattr(bolsa, campo):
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

    if bolsa.beneficiario_id:
        from app.models.onda0_entidades import BeneficiarioRede

        ben_atual = (
            db.query(BeneficiarioRede).filter(BeneficiarioRede.id == bolsa.beneficiario_id).first()
        )
        _validar_elegibilidade_beneficiario_bolsa(
            db,
            rede_id=rede_id,
            ben=ben_atual,
            beneficiario_id=bolsa.beneficiario_id,
            modalidade=bolsa.modalidade,
            tipo_fluxo=bolsa.tipo_fluxo,
            projeto_id=bolsa.projeto_id,
            duracao_meses=bolsa.duracao_meses,
            duracao_dias=bolsa.duracao_dias,
            status_efetivo=bolsa.status or "planejada",
            data_inicio=bolsa.data_inicio,
            data_fim=bolsa.data_fim,
            indicacao_minima=False,
            bolsa_origem_id=bolsa.bolsa_origem_id,
            bolsa_atual_id=bolsa.id,
        )
        if (bolsa.status or "planejada") != "rascunho":
            from app.services.elegibilidade_service import validar_elegibilidade_complementar

            validar_elegibilidade_complementar(
                db,
                rede_id,
                ben=ben_atual,
                modalidade=bolsa.modalidade,
                ppg_id=bolsa.ppg_id,
                data_inicio=bolsa.data_inicio,
            )
            from app.services import conflito_interesse_service

            if any(
                k in update_data
                for k in ("projeto_id", "edital_interno_id", "beneficiario_id", "status")
            ):
                conflito_interesse_service.validar_conflitos_indicacao_bolsa(
                    db, rede_id, bolsa, ben_atual
                )
            if novo_status in conflito_interesse_service.STATUS_CONCESSAO:
                conflito_interesse_service.exigir_declaracoes_concessao(bolsa, ben_atual)
                from app.services.inadimplencia_service import exigir_adimplencia

                exigir_adimplencia(
                    db,
                    rede_id,
                    emails=(getattr(ben_atual, "email", None),),
                    beneficiario_ids=(bolsa.beneficiario_id,),
                    acao="a concessão da bolsa",
                )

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
        bolsa.ano = bolsa.data_inicio.year if 2026 <= bolsa.data_inicio.year <= 2031 else None

    status_novo = (bolsa.status or "planejada").strip().lower()
    saiu_de_rascunho = status_anterior == "rascunho" and status_novo != "rascunho"
    alterou_duracao_ou_retorno = any(
        k in update_data for k in ("data_retorno_brasil", "duracao_meses", "duracao_dias")
    )
    alterou_modalidade_ou_escopo = any(
        k in update_data for k in ("modalidade", "instituicao_id", "tema_id", "projeto_id", "ano")
    )
    alterou_janela = any(
        k in update_data
        for k in ("janela", "situacao_selecao", "justificativa_preterir_reserva", "data_inicio")
    )

    if alterou_duracao_ou_retorno or saiu_de_rascunho or alterou_modalidade_ou_escopo:
        from app.services.cotas_service import validar_saldo_cota
        from app.services.duracao_canonica import aplicar_canonicos_bolsa

        aplicar_canonicos_bolsa(bolsa)
        validar_saldo_cota(db, rede_id, bolsa, excluir_bolsa_id=bolsa.id)

    if (saiu_de_rascunho or alterou_modalidade_ou_escopo or alterou_janela) and status_novo not in (
        "rascunho",
        "cancelada",
        "desistencia",
        "rejeitado",
        "concluida",
        "finalizada",
        "em_intersticio",
        "suspensa_licenca_parental",
    ):
        from app.services.janelas_service import validar_janela_indicacao

        validar_janela_indicacao(db, rede_id, bolsa)

    alerta_renovacao = None
    if bolsa.bolsa_origem_id is not None and any(
        k in update_data for k in ("bolsa_origem_id", "duracao_meses", "duracao_dias")
    ):
        info_renov = recalcular_duracao_acumulada(
            db,
            bolsa_id=bolsa.id,
            bolsa_origem_id=bolsa.bolsa_origem_id,
            duracao_meses=float(bolsa.duracao_meses) if bolsa.duracao_meses is not None else None,
            duracao_dias=bolsa.duracao_dias,
        )
        bolsa.duracao_acumulada_meses = info_renov["duracao_acumulada_meses"]
        alerta_renovacao = info_renov["alerta_renovacao"]

    campos_beneficio = (
        "valor_mensalidade",
        "valor_auxilio_deslocamento",
        "valor_auxilio_instalacao",
        "valor_seguro_saude",
        "valor_adicional_localidade",
        "valor_adicional_dependente_mensal",
        "valor_adicional_dependente_deslocamento",
        "valor_adicional_dependente_instalacao",
        "valor_adicional_dependente_seguro",
    )
    periodos_eff = (
        getattr(dados, "periodos", None)
        if periodos_upd is not None
        else list(getattr(bolsa, "periodos", None) or [])
    )
    # 4.1 B.3: embarque antecipado sem autorização zera deslocamento/instalação.
    from app.schemas.mobilidade import aplicar_perda_auxilios_embarque

    perda_antes = bool(bolsa.perda_auxilios_embarque)
    aplicar_perda_auxilios_embarque(bolsa)
    perda_nova = bool(bolsa.perda_auxilios_embarque) and not perda_antes

    info_cat = resolver_valores_catalogo_bolsa(
        db,
        modalidade=bolsa.modalidade,
        tipo_fluxo=bolsa.tipo_fluxo,
        pais_destino=bolsa.pais_destino,
        pais_origem=bolsa.pais_origem,
        cidade_destino=cidade_destino_upd,
        duracao_meses=float(bolsa.duracao_meses) if bolsa.duracao_meses is not None else None,
        duracao_dias=bolsa.duracao_dias,
        periodos=periodos_eff,
        qtd_dependentes=int(bolsa.qtd_dependentes or 0),
        moeda_informada=bolsa.moeda,
        is_cidade_alto_custo_informado=bolsa.is_cidade_alto_custo,
        taxa_conversao=float(bolsa.taxa_conversao) if bolsa.taxa_conversao is not None else None,
        valores_informados={
            k: (float(getattr(bolsa, k)) if getattr(bolsa, k) is not None else None)
            for k in campos_beneficio
        },
    )
    if info_cat["valor_total_concessao"] is not None:
        bolsa.valor_total_concessao = info_cat["valor_total_concessao"]
    bolsa.is_cidade_alto_custo = info_cat["is_cidade_alto_custo"]
    bolsa.moeda = info_cat["moeda"]

    _sincronizar_periodos_e_documentos_bolsa(
        db,
        rede_id=rede_id,
        bolsa=bolsa,
        periodos_in=getattr(dados, "periodos", None) if periodos_upd is not None else None,
    )

    bolsa.atualizado_em = datetime.now(UTC)
    db.commit()
    db.refresh(bolsa)
    if perda_nova:
        _alertar_perda_auxilios_embarque(db, rede_id, bolsa)
    bolsa.divergencias_catalogo = info_cat["divergencias_catalogo"]
    bolsa.alerta_renovacao = alerta_renovacao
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
        ambito=getattr(missao, "ambito", None) or "internacional",
        uf=getattr(missao, "uf", None),
        municipio=getattr(missao, "municipio", None),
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
        ano=getattr(missao, "ano", None),
        arquivo_id=getattr(missao, "arquivo_id", None),
        tipo_fluxo=getattr(missao, "tipo_fluxo", None)
        or (None if getattr(missao, "ambito", None) == "nacional" else "OUT"),
        pais_origem=getattr(missao, "pais_origem", None),
        grupo_pais_portaria_132=getattr(missao, "grupo_pais_portaria_132", None),
        valor_diaria_unitario=float(missao.valor_diaria_unitario)
        if getattr(missao, "valor_diaria_unitario", None) is not None
        else None,
        moeda_diaria=getattr(missao, "moeda_diaria", None),
        qtd_diarias=float(missao.qtd_diarias)
        if getattr(missao, "qtd_diarias", None) is not None
        else None,
        fonte_recurso=getattr(missao, "fonte_recurso", None),
        recebe_diaria_outra_fonte=bool(getattr(missao, "recebe_diaria_outra_fonte", False)),
        membro_comite_id=getattr(missao, "membro_comite_id", None),
        declaracao_ausencia_parentesco=getattr(missao, "declaracao_ausencia_parentesco", None),
        continente=getattr(missao, "continente", None),
        is_brics=getattr(missao, "is_brics", None),
        nivel_alocacao=nivel,
        origem_registro=getattr(missao, "origem_registro", "MANUAL_EXTERNO") or "MANUAL_EXTERNO",
        # Gravados pelo criar/atualizar; sem eles a response voltava os defaults do schema.
        afastamento_arquivo_id=getattr(missao, "afastamento_arquivo_id", None),
        seguro_cortesia=bool(getattr(missao, "seguro_cortesia", False)),
        taxa_conversao_bc=float(missao.taxa_conversao_bc)
        if getattr(missao, "taxa_conversao_bc", None) is not None
        else None,
        data_pagamento_diaria=getattr(missao, "data_pagamento_diaria", None),
        formato=getattr(missao, "formato", None) or "presencial",
        classe_tarifaria=getattr(missao, "classe_tarifaria", None),
        criado_em=missao.criado_em,
        atualizado_em=missao.atualizado_em,
    )


def _eh_coordenador_missao(
    db: Session,
    rede_id: str,
    membro_comite_id: UUID | None,
    membro_nome: str | None,
    categoria_membro: str | None,
) -> bool:
    """Identifica se o participante da missão exerce papel de coordenação (exceção D-07 / teto D-06)."""
    from sqlalchemy import func

    from app.models.governanca import Comite, MembroComite
    from app.models.rede import Projeto, Tema

    if (categoria_membro or "").strip().lower() in ("coordenador", "gestor", "gestor_comite"):
        return True
    if membro_comite_id is not None:
        m = (
            db.query(MembroComite)
            .join(Comite, Comite.id == MembroComite.comite_id)
            .filter(
                Comite.rede_id == rede_id,
                MembroComite.id == membro_comite_id,
                MembroComite.papel_comite.in_(
                    ("PRESIDENTE", "COORDENADOR_TEMA", "COORDENADOR_PROJETO")
                ),
            )
            .first()
        )
        if m:
            return True
    nome_limpo = (membro_nome or "").strip().lower()
    if nome_limpo:
        if (
            db.query(Projeto)
            .filter(
                Projeto.rede_id == rede_id, func.lower(func.trim(Projeto.coordenador)) == nome_limpo
            )
            .first()
        ):
            return True
        if (
            db.query(Tema)
            .filter(Tema.rede_id == rede_id, func.lower(func.trim(Tema.coordenador)) == nome_limpo)
            .first()
        ):
            return True
        if (
            db.query(MembroComite)
            .join(Comite, Comite.id == MembroComite.comite_id)
            .filter(
                Comite.rede_id == rede_id,
                func.lower(func.trim(MembroComite.nome_representante)) == nome_limpo,
                MembroComite.papel_comite.in_(
                    ("PRESIDENTE", "COORDENADOR_TEMA", "COORDENADOR_PROJETO")
                ),
            )
            .first()
        ):
            return True
    return False


def _validar_regras_acumulo_missao(
    db: Session,
    rede_id: str,
    membro_comite_id: UUID | None,
    membro_nome: str | None,
    categoria_membro: str | None,
    ano_ref: int | None,
    duracao_dias: int | None,
    exclude_missao_id: UUID | None = None,
) -> None:
    """Valida D-07 (1 missão/ano para não-coordenador) e D-06 (<= 180 dias para coordenador)."""
    from fastapi import HTTPException
    from sqlalchemy import func, or_

    nome_limpo = (membro_nome or "").strip()
    eh_coord = _eh_coordenador_missao(
        db,
        rede_id=rede_id,
        membro_comite_id=membro_comite_id,
        membro_nome=nome_limpo or None,
        categoria_membro=categoria_membro,
    )

    filtros_pessoa = []
    if membro_comite_id is not None:
        filtros_pessoa.append(MissaoTrabalho.membro_comite_id == membro_comite_id)
    if nome_limpo:
        filtros_pessoa.append(
            func.lower(func.trim(MissaoTrabalho.membro_nome)) == nome_limpo.lower()
        )

    if not filtros_pessoa:
        return

    # D-07 / FIN-18: 1 missão/ano por membro da equipe (exceção para coordenador)
    if ano_ref and not eh_coord:
        q_anual = db.query(MissaoTrabalho).filter(
            MissaoTrabalho.rede_id == rede_id,
            MissaoTrabalho.ano == ano_ref,
            or_(*filtros_pessoa),
        )
        if exclude_missao_id is not None:
            q_anual = q_anual.filter(MissaoTrabalho.id != exclude_missao_id)
        if q_anual.first():
            raise HTTPException(
                status_code=422,
                detail=f"Membro já possui missão registrada em {ano_ref} (limite de 1 missão/ano — Portaria 8/2018 Art. 9º-III / D-07).",
            )

    # D-06: Teto de 180 dias de afastamento em missões para coordenador
    if eh_coord and duracao_dias:
        q_dias = db.query(MissaoTrabalho).filter(
            MissaoTrabalho.rede_id == rede_id,
            or_(*filtros_pessoa),
        )
        if exclude_missao_id is not None:
            q_dias = q_dias.filter(MissaoTrabalho.id != exclude_missao_id)
        dias_existentes = sum(int(m.duracao_dias or 0) for m in q_dias.all())
        if dias_existentes + int(duracao_dias) > 180:
            raise HTTPException(
                status_code=422,
                detail=f"Afastamento acumulado do coordenador em missões ({dias_existentes + int(duracao_dias)} dias) excede o limite de 180 dias (D-06).",
            )


def criar_pedido_bolsa(
    db: Session,
    rede_id: str,
    dados: Any,
    user: dict | None = None,
) -> dict[str, Any]:
    """Cria pedido formal de bolsa usando `SolicitacaoBolsaPayload` (Onda 3.5)."""
    from app.models.acesso import Pedido
    from app.schemas.pedidos import identificar_modalidade_bolsa

    modalidade_canonica = (
        identificar_modalidade_bolsa(dados.modalidade, rubrica="bolsas") or dados.modalidade
    )
    data_inicio = None
    if dados.data_inicio:
        try:
            data_inicio = date.fromisoformat(dados.data_inicio)
        except ValueError as exc:
            raise HTTPException(
                status_code=422, detail="data_inicio deve estar no formato AAAA-MM-DD."
            ) from exc
    novo = Pedido(
        id=uuid.uuid4(),
        rede_id=rede_id,
        status="solicitada",
        rubrica="bolsas",
        item=modalidade_canonica,
        ies=dados.instituicao_id,
        meses=round(dados.duracao_meses) if dados.duracao_meses is not None else None,
        data_inicio=data_inicio,
        valor=dados.valor if dados.valor is not None else 0.0,
        destino_pais=dados.pais_destino,
        projeto_id=dados.projeto_id,
        descricao=dados.observacoes,
        beneficiario=dados.beneficiario_nome,
        beneficiario_email=dados.beneficiario_email,
        solicitante_uid=(user or {}).get("sub"),
        solicitante_email=(user or {}).get("email"),
        solicitante_nome=(user or {}).get("nome"),
        dados_extras={
            "modalidade": modalidade_canonica,
            "duracao_meses": dados.duracao_meses,
            "duracao_dias": dados.duracao_dias,
            "tema_id": str(dados.tema_id) if dados.tema_id else None,
        },
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(novo)
    db.commit()
    db.refresh(novo)
    return {
        "id": str(novo.id),
        "rede_id": novo.rede_id,
        "status": novo.status,
        "rubrica": novo.rubrica,
        "modalidade": modalidade_canonica,
        "duracao_meses": novo.meses,
        "duracao_dias": dados.duracao_dias,
        "pais_destino": novo.destino_pais,
        "beneficiario": novo.beneficiario,
    }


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


def _exigir_participante_dos_comites(db: Session, rede_id: str, missao: Any) -> None:
    """4.1 C.2: missão custeada no nível Comitê Gestor só para membro ativo do CG ou do CA.

    Identifica o participante por `membro_comite_id` ou, sem ele, pelo nome de um membro
    ativo (a missão não guarda e-mail); achando pelo nome, grava o `membro_comite_id`.
    """
    if not getattr(missao, "instituicao_id", None):
        return
    from sqlalchemy import func as sa_func

    from app.models.governanca import Comite, MembroComite

    q = (
        db.query(MembroComite)
        .join(Comite, Comite.id == MembroComite.comite_id)
        .filter(
            Comite.rede_id == rede_id,
            Comite.tipo_comite.in_(("GESTOR", "ADMINISTRATIVO")),
            MembroComite.status == "ativo",
        )
    )
    membro_id = getattr(missao, "membro_comite_id", None)
    nome = str(getattr(missao, "membro_nome", None) or "").strip()
    membro = None
    if membro_id:
        membro = q.filter(MembroComite.id == membro_id).first()
    elif nome:
        candidatos = q.filter(
            sa_func.lower(sa_func.trim(MembroComite.nome_representante)) == nome.lower()
        ).all()
        membro = candidatos[0] if len(candidatos) == 1 else None
    if membro is None:
        raise HTTPException(
            status_code=422,
            detail=(
                "Missão custeada pelo recurso do Comitê Gestor é restrita a membros ativos do "
                "Comitê Gestor ou do Comitê Administrativo (4.1 C.2). Informe o membro "
                "(membro_comite_id) ou vincule a missão a um Tema ou Projeto."
            ),
        )
    if not membro_id and hasattr(missao, "membro_comite_id"):
        missao.membro_comite_id = membro.id


def criar_missao(db: Session, rede_id: str, dados: MissaoTrabalhoCreate) -> MissaoTrabalhoResponse:
    """Cadastra nova missão de trabalho internacional."""
    _exigir_participante_dos_comites(db, rede_id, dados)
    membro_id = getattr(dados, "membro_comite_id", None)
    if membro_id:
        # 4.4: prestação de contas individual vencida bloqueia nova concessão ao inadimplente.
        from app.models.governanca import MembroComite
        from app.services.inadimplencia_service import exigir_adimplencia

        membro = db.query(MembroComite).filter(MembroComite.id == membro_id).first()
        if membro is not None and membro.email:
            exigir_adimplencia(db, rede_id, emails=(membro.email,), acao="a missão de trabalho")
    ano_ref = getattr(dados, "ano", None) or (dados.data_inicio.year if dados.data_inicio else None)
    _validar_regras_acumulo_missao(
        db,
        rede_id=rede_id,
        membro_comite_id=membro_id,
        membro_nome=dados.membro_nome,
        categoria_membro=dados.categoria_membro,
        ano_ref=ano_ref,
        duracao_dias=dados.duracao_dias,
    )
    from app.services.filtros_service import resolver_tema_id

    tema_uuid = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=False)
    nova = MissaoTrabalho(
        rede_id=rede_id,
        titulo=dados.titulo,
        descricao=dados.descricao,
        membro_nome=dados.membro_nome,
        ambito=dados.ambito,
        uf=dados.uf,
        municipio=dados.municipio,
        pais_destino=dados.pais_destino,
        continente=dados.continente,
        is_brics=bool(dados.is_brics) if dados.is_brics is not None else False,
        duracao_dias=dados.duracao_dias,
        auxilio_deslocamento=dados.auxilio_deslocamento,
        seguro_viagem=dados.seguro_viagem,
        instituicao_id=dados.instituicao_id,
        tema_id=tema_uuid,
        projeto_id=dados.projeto_id,
        data_inicio=dados.data_inicio,
        data_fim=dados.data_fim,
        valor_total=dados.valor_total,
        categoria_membro=dados.categoria_membro,
        tipo_missao=dados.tipo_missao,
        com_acordo=dados.com_acordo,
        acordo_id=dados.acordo_id,
        valor_passagens=dados.valor_passagens,
        classe_tarifaria=getattr(dados, "classe_tarifaria", None),
        valor_diarias=dados.valor_diarias,
        valor_seguro=dados.valor_seguro,
        diarias_equivalentes_auxpe=dados.diarias_equivalentes_auxpe,
        ano=ano_ref,
        arquivo_id=getattr(dados, "arquivo_id", None),
        afastamento_arquivo_id=getattr(dados, "afastamento_arquivo_id", None),
        seguro_cortesia=bool(getattr(dados, "seguro_cortesia", False)),
        taxa_conversao_bc=getattr(dados, "taxa_conversao_bc", None),
        data_pagamento_diaria=getattr(dados, "data_pagamento_diaria", None),
        formato=getattr(dados, "formato", None) or "presencial",
        tipo_fluxo=None
        if dados.ambito == "nacional"
        else (getattr(dados, "tipo_fluxo", None) or "OUT"),
        pais_origem=getattr(dados, "pais_origem", None),
        grupo_pais_portaria_132=getattr(dados, "grupo_pais_portaria_132", None),
        valor_diaria_unitario=getattr(dados, "valor_diaria_unitario", None),
        moeda_diaria=getattr(dados, "moeda_diaria", None),
        qtd_diarias=getattr(dados, "qtd_diarias", None),
        fonte_recurso=getattr(dados, "fonte_recurso", None),
        recebe_diaria_outra_fonte=bool(getattr(dados, "recebe_diaria_outra_fonte", False)),
        membro_comite_id=membro_id,
        declaracao_ausencia_parentesco=getattr(dados, "declaracao_ausencia_parentesco", None),
        origem_registro=dados.origem_registro or "MANUAL_EXTERNO",
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(nova)
    db.commit()
    db.refresh(nova)
    return formatar_missao_response(nova)


def registrar_missao_de_pedido(db: Session, rede_id: str, pedido_id: str, ped: dict) -> None:
    """Form 9.3 → 5.5: cria/atualiza a missão de trabalho na aprovação do pedido de missão.

    Idempotente por `pedido_id`. Não gera `Despesa` (a execução financeira é por prestação).
    Pedidos sem dados mínimos (duração/nível) são ignorados e devem ser completados na execução.
    """
    from app.services.filtros_service import resolver_tema_id

    ini, fim = ped.get("data_ida") or ped.get("data_inicio"), ped.get("data_volta")
    try:
        d_ini = date.fromisoformat(str(ini)[:10]) if ini else None
        d_fim = date.fromisoformat(str(fim)[:10]) if fim else None
    except ValueError:
        d_ini = d_fim = None
    ambito = str(ped.get("ambito") or "internacional").strip().lower()
    dias = int(ped["duracao_dias"]) if ped.get("duracao_dias") else None
    if dias is None and d_ini and d_fim:
        dias = (d_fim - d_ini).days + 1
    if not dias:
        logging.getLogger(__name__).warning(
            "[pedido] missão não registrada (sem duração) pedido=%s", pedido_id
        )
        return
    tema_uuid = resolver_tema_id(db, rede_id, ped.get("tema_id") or ped.get("tema"))
    projeto_id = ped.get("projeto_id") or None
    inst = None if (tema_uuid or projeto_id) else (ped.get("ies") or None)
    if projeto_id:
        tema_uuid = None
    campos = {
        "titulo": str(ped.get("descricao") or ped.get("item") or "Missão de trabalho")[:255],
        "descricao": ped.get("descricao"),
        "membro_nome": ped.get("beneficiario"),
        "ambito": ambito,
        "uf": ped.get("uf"),
        "municipio": ped.get("municipio"),
        "pais_destino": ped.get("pais_destino"),
        "pais_origem": ped.get("pais_origem"),
        "tipo_fluxo": None if ambito == "nacional" else (ped.get("tipo_fluxo") or "OUT"),
        "duracao_dias": dias,
        "data_inicio": d_ini,
        "data_fim": d_fim,
        "valor_total": ped.get("valor_aprovado") or ped.get("valor"),
        "fonte_recurso": ped.get("fonte_recurso"),
        "ano": int(ped["ano"]) if ped.get("ano") else (d_ini.year if d_ini else None),
        "tema_id": tema_uuid,
        "projeto_id": projeto_id,
        "instituicao_id": inst,
        "origem_registro": "SISTEMA_PEDIDOS",
        "atualizado_em": datetime.now(UTC),
    }
    pid = UUID(str(pedido_id))
    missao = (
        db.query(MissaoTrabalho)
        .filter(MissaoTrabalho.rede_id == rede_id, MissaoTrabalho.pedido_id == pid)
        .first()
    )
    if missao is None:
        db.add(
            MissaoTrabalho(rede_id=rede_id, pedido_id=pid, criado_em=datetime.now(UTC), **campos)
        )
    else:
        for k, v in campos.items():
            setattr(missao, k, v)
    db.commit()


def _validar_ambito_missao_final(missao: MissaoTrabalho) -> None:
    """Revalida o registro completo após atualização parcial (âmbito, duração, UF/município, fonte)."""
    ambito = getattr(missao, "ambito", None) or "internacional"
    fonte = (missao.fonte_recurso or "").strip().lower()
    erro = None
    if ambito == "internacional":
        fluxo_m = str(missao.tipo_fluxo or "OUT").strip().upper()
        if fluxo_m == "IN" and not (missao.pais_origem or "").strip():
            erro = "Missão internacional de entrada (IN) exige país de origem."
        elif fluxo_m != "IN" and not (missao.pais_destino or "").strip():
            erro = "Missão internacional exige país de destino."
        elif not 7 <= int(missao.duracao_dias or 0) <= 20:
            erro = "A duração da missão internacional deve ser de 7 a 20 dias."
        if not missao.tipo_fluxo:
            missao.tipo_fluxo = "OUT"
    else:
        if not (missao.uf or "").strip() or not (missao.municipio or "").strip():
            erro = "Missão nacional exige UF e Município."
        elif int(missao.duracao_dias or 0) < 1:
            erro = "A duração da missão deve ser de pelo menos 1 dia."
        elif fonte in ("", "capes"):
            erro = "Missão nacional não pode ser custeada com recurso CAPES (Edital 13.1.1/13.1.2)."
        missao.tipo_fluxo = None
        missao.pais_destino = None
        missao.pais_origem = None
        missao.uf = (missao.uf or "").strip().upper() or None
    if erro:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=erro)


def atualizar_missao(
    db: Session,
    rede_id: str,
    missao_id: UUID,
    dados: MissaoTrabalhoUpdate,
) -> MissaoTrabalhoResponse:
    """Atualização parcial de dados da missão de trabalho."""
    missao = obter_missao(db, rede_id, missao_id)
    update_data = dados.model_dump(exclude_unset=True)
    if "tema_id" in update_data:
        from app.services.filtros_service import resolver_tema_id

        update_data["tema_id"] = resolver_tema_id(
            db, rede_id, update_data["tema_id"], obrigatorio=False
        )

    for campo, valor in update_data.items():
        if hasattr(missao, campo):
            setattr(missao, campo, valor)

    _validar_ambito_missao_final(missao)
    if any(k in update_data for k in ("instituicao_id", "membro_comite_id", "membro_nome")):
        _exigir_participante_dos_comites(db, rede_id, missao)

    # Tema e Projeto exclusivos entre si; IES opcional junto deles (Form. 5.5)
    try:
        validar_niveis_missao(missao.instituicao_id, missao.tema_id, missao.projeto_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    ano_eff = missao.ano or (missao.data_inicio.year if missao.data_inicio else None)
    _validar_regras_acumulo_missao(
        db,
        rede_id=rede_id,
        membro_comite_id=missao.membro_comite_id,
        membro_nome=missao.membro_nome,
        categoria_membro=missao.categoria_membro,
        ano_ref=ano_eff,
        duracao_dias=missao.duracao_dias,
        exclude_missao_id=missao.id,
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
    if payload.get("comissao_avaliacao") is not None:
        from app.services.conflito_interesse_service import validar_comissao_avaliacao

        payload["comissao_avaliacao"] = validar_comissao_avaliacao(
            db, rede_id, payload["comissao_avaliacao"], tema_id=payload.get("tema_id")
        )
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
    if mudancas.get("comissao_avaliacao") is not None:
        from app.services.conflito_interesse_service import validar_comissao_avaliacao

        mudancas["comissao_avaliacao"] = validar_comissao_avaliacao(
            db,
            rede_id,
            mudancas["comissao_avaliacao"],
            edital_id=reg.id,
            tema_id=mudancas.get("tema_id", reg.tema_id),
        )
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
