# -*- coding: utf-8 -*-
"""
ingestao_service.py — Listagem, triagem e promoção de `ingestao_institucional`
para as tabelas oficiais das dimensões (Produção, Cooperação, Mobilidade, Setor Não Acadêmico).
"""

from __future__ import annotations

import math
import re
import uuid
from datetime import UTC, date, datetime
from decimal import Decimal, InvalidOperation
from typing import TYPE_CHECKING, Any

from fastapi import HTTPException
from sqlalchemy import func, or_, text
from sqlalchemy.exc import IntegrityError


if TYPE_CHECKING:
    from sqlalchemy.orm import Session

from app.core.geografia import derivar_continente_por_pais, is_pais_brics
from app.models.cooperacao import ProjetoCooperacaoAcademica
from app.models.impacto import ParceiroNaoAcademico, ProducaoImpactoSociedade
from app.models.mobilidade import DiagnosticoMobilidade
from app.models.plataforma import IngestaoInstitucional
from app.models.producao import ProducaoIntelectual
from app.models.rede import DiagnosticoIes, Tema
from app.schemas.ingestao import (
    AprovarItensRequest,
    AprovarLoteRequest,
    DimensaoIngestao,
    IngestaoItemResponse,
    IngestaoListaResponse,
    IngestaoResumoDimensao,
    IngestaoResumoResponse,
    ResultadoTriagemResponse,
    TemaSimplesOption,
)


STATUS_PENDENTES = ("auto_rede", "geral_ies", "pendente_triagem")

DIMENSOES_MAP: dict[DimensaoIngestao, dict[str, Any]] = {
    "producao": {
        "titulo": "Produção intelectual",
        "categorias": ("producao", "producao_bibliografica", "producao_tecnica", "teses"),
    },
    "cooperacao": {
        "titulo": "Cooperação internacional",
        "categorias": ("projetos_scba", "financiadores"),
    },
    "mobilidade": {
        "titulo": "Mobilidade acadêmica",
        "categorias": ("bolsas_dri",),
    },
    "setor-nao-academico": {
        "titulo": "Setor não acadêmico",
        "categorias": ("producao_tecnica", "financiadores"),
    },
}


def _norm_chave(val: str | None) -> str:
    return re.sub(r"[^A-Z0-9]", "", str(val or "").upper())


def _limpar_str(val: Any, limite: int | None = None) -> str | None:
    if val is None:
        return None
    s = str(val).strip()
    if not s or s in ("-", "NÃO SE APLICA", "NA", "null", "None"):
        return None
    return s[:limite] if limite else s


def _mapa_ies(db: Session, rede_id: str) -> dict[str, str]:
    rows = db.query(DiagnosticoIes.ies).filter(DiagnosticoIes.rede_id == rede_id).all()
    mapa: dict[str, str] = {}
    for (ies,) in rows:
        if ies:
            mapa[_norm_chave(ies)] = ies
    return mapa


def _conjunto_ppgs(db: Session, rede_id: str) -> set[str]:
    rows = db.execute(
        text("SELECT codigo_ppg FROM ppg_rede WHERE rede_id = :r"),
        {"r": rede_id},
    ).fetchall()
    return {str(c).strip() for (c,) in rows if c}


def _resolver_ies(mapa: dict[str, str], ies_bruta: str | None) -> str | None:
    if not ies_bruta:
        return None
    return mapa.get(_norm_chave(ies_bruta))


def _parse_moeda(raw: Any) -> tuple[Decimal | None, str]:
    if raw is None:
        return None, "BRL"
    txt = str(raw).strip()
    if not txt or txt == "-":
        return None, "BRL"
    moeda = "USD" if ("$" in txt and "R$" not in txt.upper()) else "BRL"
    limpo = re.sub(r"[^\d,.-]", "", txt)
    if not limpo:
        return None, moeda
    if "," in limpo and "." in limpo:
        if limpo.rfind(",") > limpo.rfind("."):
            limpo = limpo.replace(".", "").replace(",", ".")
        else:
            limpo = limpo.replace(",", "")
    elif "," in limpo:
        limpo = limpo.replace(",", ".")
    try:
        dec = Decimal(limpo)
        return (dec if dec >= 0 else None), moeda
    except (InvalidOperation, ValueError):
        return None, moeda


def _subtipo_producao(item: IngestaoInstitucional) -> tuple[str, str]:
    d = item.dados or {}
    if item.fonte == "openalex":
        tipo_oa = str(d.get("tipo") or "").lower()
        mapa = {
            "article": "artigo",
            "review": "artigo",
            "book-chapter": "capitulo",
            "book": "livro",
            "proceedings-article": "anais",
            "dissertation": "tese",
            "report": "relatorio_tecnico",
        }
        return "CIENTIFICA", mapa.get(tipo_oa, "artigo")

    if item.categoria == "teses":
        sub = str(d.get("NM_SUBTIPO_PRODUCAO") or d.get("NM_GRAU_ACADEMICO") or "").upper()
        if "DISSERT" in sub or "MESTRADO" in sub:
            return "CIENTIFICA", "dissertacao"
        return "CIENTIFICA", "tese"

    if item.categoria == "producao_tecnica":
        nat = str(d.get("DS_NATUREZA") or d.get("NM_SUBTIPO_PRODUCAO") or "").upper()
        if "PATENT" in nat:
            return "TECNOLOGICA", "patente"
        if "SOFTWARE" in nat or "PROGRAMA DE COMPUTADOR" in nat:
            return "TECNOLOGICA", "software"
        if "RELAT" in nat or "PARECER" in nat or "CONSULTORIA" in nat:
            return "TECNOLOGICA", "relatorio_tecnico"
        if "PRODUTO" in nat or "PROCESSO" in nat or "TECNOLOG" in nat:
            return "TECNOLOGICA", "produto_tecnologico"
        return "TECNOLOGICA", "outro"

    # producao_bibliografica CAPES
    nat = str(d.get("DS_NATUREZA") or d.get("NM_SUBTIPO_PRODUCAO") or "").upper()
    if "LIVRO" in nat:
        return "CIENTIFICA", "livro"
    if "CAP" in nat:
        return "CIENTIFICA", "capitulo"
    if "ANAIS" in nat or "TRABALHO" in nat or "RESUMO" in nat:
        return "CIENTIFICA", "anais"
    return "CIENTIFICA", "artigo"


def _titulo_legivel(item: IngestaoInstitucional, limite: int = 512) -> str:
    d = item.dados or {}
    for candidato in (
        item.titulo,
        d.get("titulo"),
        d.get("NM_PRODUCAO"),
        d.get("NM_TITULO_INGLES"),
        d.get("DS_FINALIDADE"),
        d.get("DS_OBSERVACOES"),
    ):
        limpo = _limpar_str(candidato, limite)
        if limpo:
            return limpo

    nat = _limpar_str(d.get("DS_NATUREZA") or d.get("NM_SUBTIPO_PRODUCAO"))
    alvo = _limpar_str(d.get("NM_EDITORA") or d.get("NM_FINANCIADOR") or d.get("NM_PROGRAMA_IES"))
    if nat and alvo:
        return f"{nat} — {alvo}"[:limite]
    if alvo:
        return f"Produção CAPES — {alvo}"[:limite]
    if nat:
        return nat[:limite]
    return "Registro coletado"


def _resumir_item(item: IngestaoInstitucional) -> IngestaoItemResponse:
    d = item.dados or {}
    titulo = _titulo_legivel(item, 512)
    partes_sub: list[str] = []
    doi = _limpar_str(d.get("doi") or d.get("DS_DOI"))
    pais = None
    coautoria_intl = bool(d.get("coautoria_internacional"))
    veiculo_intl = bool(d.get("is_veiculo_internacional"))

    if item.fonte == "openalex":
        if d.get("veiculo"):
            partes_sub.append(str(d["veiculo"]))
        paises = [str(p).upper() for p in (d.get("paises_coautores") or []) if p]
        estrangeiros = [p for p in paises if p != "BR"]
        if estrangeiros:
            pais = ", ".join(estrangeiros[:4])
            partes_sub.append(f"Coautoria: {pais}")
    elif item.categoria in ("producao_bibliografica", "producao_tecnica"):
        prog = _limpar_str(d.get("NM_PROGRAMA_IES"))
        editora = _limpar_str(d.get("NM_EDITORA") or d.get("NM_FINANCIADOR"))
        pais = _limpar_str(d.get("NM_PAIS"))
        if prog:
            partes_sub.append(f"PPG: {prog}")
        if editora:
            partes_sub.append(editora)
        if pais and pais.upper() not in ("BRASIL", "BR"):
            veiculo_intl = True
            partes_sub.append(pais)
    elif item.categoria == "teses":
        prog = _limpar_str(d.get("NM_PROGRAMA"))
        subtipo = _limpar_str(d.get("NM_SUBTIPO_PRODUCAO") or d.get("NM_GRAU_ACADEMICO"))
        autor = _limpar_str(d.get("NM_DISCENTE"))
        for p in (subtipo, prog, autor):
            if p:
                partes_sub.append(p)
    elif item.categoria == "projetos_scba":
        titulo = (
            _limpar_str(f"[{d.get('SG_PROGRAMA_FOMENTO')}] {d.get('NM_PPG')}")
            if d.get("SG_PROGRAMA_FOMENTO") and d.get("NM_PPG")
            else titulo
        )
        for p in (_limpar_str(d.get("NM_BENEFICIARIO")), _limpar_str(d.get("VL_CONCEDIDO"))):
            if p:
                partes_sub.append(p)
    elif item.categoria == "financiadores":
        titulo = _limpar_str(d.get("NM_FINANCIADOR")) or titulo
        pais = _limpar_str(d.get("NM_PAIS_FINANCIADOR"))
        for p in (
            _limpar_str(d.get("NM_PROGRAMA_FOMENTO")),
            _limpar_str(d.get("NM_PROGRAMA_IES")),
            pais,
        ):
            if p:
                partes_sub.append(p)
    elif item.categoria == "bolsas_dri":
        pais = _limpar_str(d.get("NM_PAIS_IES_ESTUDO"))
        for p in (_limpar_str(d.get("NM_NIVEL")), _limpar_str(d.get("NM_PROGRAMA")), pais):
            if p:
                partes_sub.append(p)

    return IngestaoItemResponse(
        id=item.id,
        ies=item.ies,
        fonte=item.fonte,
        categoria=item.categoria,
        codigo_ppg=item.codigo_ppg,
        tema_id=item.tema_id,
        ano_referencia=item.ano_referencia,
        status_triagem=item.status_triagem,
        titulo=titulo[:512],
        subtitulo=" · ".join(partes_sub)[:300],
        doi=doi,
        pais=pais,
        coautoria_internacional=coautoria_intl,
        is_veiculo_internacional=veiculo_intl,
        atualizado_em=item.atualizado_em,
        metadados={
            "citacoes": d.get("citacoes"),
            "acesso_aberto": d.get("acesso_aberto"),
            "programa": _limpar_str(
                d.get("NM_PROGRAMA_IES") or d.get("NM_PROGRAMA") or d.get("NM_PPG")
            ),
            "estrangeiro": str(d.get("IN_FINANCIADOR_ESTRANGEIRO") or "").upper() == "SIM",
        },
    )


def obter_resumo(db: Session, rede_id: str, ies: str | None = None) -> IngestaoResumoResponse:
    """Retorna contagens de `ingestao_institucional` agrupadas por dimensão e status."""
    temas = db.query(Tema).filter(Tema.rede_id == rede_id).order_by(Tema.nome).all()
    dimensoes_out: list[IngestaoResumoDimensao] = []
    tot_pend = 0
    tot_auto = 0
    tot_geral = 0
    tot_prom = 0

    for slug, cfg in DIMENSOES_MAP.items():
        q = db.query(
            IngestaoInstitucional.status_triagem,
            func.count(IngestaoInstitucional.id),
        ).filter(
            IngestaoInstitucional.rede_id == rede_id,
            IngestaoInstitucional.categoria.in_(cfg["categorias"]),
        )
        if ies:
            q = q.filter(func.upper(func.trim(IngestaoInstitucional.ies)) == ies.strip().upper())
        contas = dict(q.group_by(IngestaoInstitucional.status_triagem).all())
        auto_c = int(contas.get("auto_rede", 0))
        geral_c = int(contas.get("geral_ies", 0))
        tri_c = int(contas.get("pendente_triagem", 0))
        prom_c = int(contas.get("promovido", 0))
        desc_c = int(contas.get("descartado", 0))
        pend_c = auto_c + geral_c + tri_c
        tot_c = pend_c + prom_c + desc_c
        dimensoes_out.append(
            IngestaoResumoDimensao(
                dimensao=slug,
                titulo=cfg["titulo"],
                pendentes=pend_c,
                auto_rede=auto_c,
                geral_ies=geral_c,
                promovidos=prom_c,
                descartados=desc_c,
                total=tot_c,
            )
        )
        # Evita contar categorias compartilhadas duas vezes no resumo global
        if slug in ("producao", "mobilidade") or slug == "cooperacao":
            tot_pend += pend_c
            tot_auto += auto_c
            tot_geral += geral_c
            tot_prom += prom_c

    return IngestaoResumoResponse(
        rede_id=rede_id,
        total_pendentes=tot_pend,
        total_auto_rede=tot_auto,
        total_geral_ies=tot_geral,
        total_promovidos=tot_prom,
        dimensoes=dimensoes_out,
        temas=[TemaSimplesOption(id=t.id, nome=t.nome) for t in temas],
    )


def listar_itens(
    db: Session,
    rede_id: str,
    dimensao: DimensaoIngestao,
    status_triagem: str = "pendentes",
    ies: str | None = None,
    categoria: str | None = None,
    ano: int | None = None,
    busca: str | None = None,
    pagina: int = 1,
    limite: int = 25,
) -> IngestaoListaResponse:
    cfg = DIMENSOES_MAP[dimensao]
    cats = list(cfg["categorias"])

    base_q = db.query(IngestaoInstitucional).filter(
        IngestaoInstitucional.rede_id == rede_id,
        IngestaoInstitucional.categoria.in_(cats),
    )
    if ies:
        base_q = base_q.filter(
            func.upper(func.trim(IngestaoInstitucional.ies)) == ies.strip().upper()
        )
    if categoria and categoria in cats:
        base_q = base_q.filter(IngestaoInstitucional.categoria == categoria)
    if ano is not None:
        base_q = base_q.filter(IngestaoInstitucional.ano_referencia == ano)
    if busca and busca.strip():
        termo = f"%{busca.strip()}%"
        base_q = base_q.filter(
            or_(
                IngestaoInstitucional.titulo.ilike(termo),
                IngestaoInstitucional.codigo_ppg.ilike(termo),
                IngestaoInstitucional.ies.ilike(termo),
            )
        )

    contas_rows = (
        base_q.with_entities(
            IngestaoInstitucional.status_triagem, func.count(IngestaoInstitucional.id)
        )
        .group_by(IngestaoInstitucional.status_triagem)
        .all()
    )
    contagens = {st: int(cnt) for st, cnt in contas_rows}

    q = base_q
    if status_triagem == "pendentes":
        q = q.filter(IngestaoInstitucional.status_triagem.in_(STATUS_PENDENTES))
    elif status_triagem in (
        "auto_rede",
        "geral_ies",
        "pendente_triagem",
        "promovido",
        "descartado",
    ):
        q = q.filter(IngestaoInstitucional.status_triagem == status_triagem)

    total = q.count()
    total_paginas = max(1, math.ceil(total / limite)) if total else 1
    pagina_ef = min(pagina, total_paginas)
    offset = (pagina_ef - 1) * limite

    # Prioriza auto_rede e anos mais recentes na triagem
    itens_db = (
        q.order_by(
            (IngestaoInstitucional.status_triagem == "auto_rede").desc(),
            IngestaoInstitucional.ano_referencia.desc().nullslast(),
            IngestaoInstitucional.atualizado_em.desc(),
        )
        .offset(offset)
        .limit(limite)
        .all()
    )

    ies_rows = (
        db.query(IngestaoInstitucional.ies)
        .filter(
            IngestaoInstitucional.rede_id == rede_id,
            IngestaoInstitucional.categoria.in_(cats),
        )
        .distinct()
        .order_by(IngestaoInstitucional.ies)
        .all()
    )

    return IngestaoListaResponse(
        rede_id=rede_id,
        dimensao=dimensao,
        total=total,
        pagina=pagina_ef,
        limite=limite,
        total_paginas=total_paginas,
        contagens={
            "pendentes": contagens.get("auto_rede", 0)
            + contagens.get("geral_ies", 0)
            + contagens.get("pendente_triagem", 0),
            "auto_rede": contagens.get("auto_rede", 0),
            "geral_ies": contagens.get("geral_ies", 0),
            "promovido": contagens.get("promovido", 0),
            "descartado": contagens.get("descartado", 0),
        },
        categorias=cats,
        ies_disponiveis=[r[0] for r in ies_rows if r[0]],
        itens=[_resumir_item(i) for i in itens_db],
    )


def _promover_para_producao(
    db: Session,
    item: IngestaoInstitucional,
    ies_oficial: str,
    ppg_valido: str | None,
    tema_id: uuid.UUID,
    possui_credito_capes: bool,
) -> str:
    d = item.dados or {}
    categoria, subtipo = _subtipo_producao(item)
    titulo = _titulo_legivel(item, 500)
    ano = item.ano_referencia
    doi = _limpar_str(d.get("doi") or d.get("DS_DOI"), 255)

    if doi:
        dup = (
            db.query(ProducaoIntelectual.id)
            .filter(
                ProducaoIntelectual.rede_id == item.rede_id,
                ProducaoIntelectual.instituicao_id == ies_oficial,
                func.lower(ProducaoIntelectual.doi) == doi.lower(),
            )
            .first()
        )
        if dup:
            return "duplicado"
    else:
        dup = (
            db.query(ProducaoIntelectual.id)
            .filter(
                ProducaoIntelectual.rede_id == item.rede_id,
                ProducaoIntelectual.instituicao_id == ies_oficial,
                func.lower(ProducaoIntelectual.titulo) == titulo.lower(),
                ProducaoIntelectual.ano == ano,
            )
            .first()
        )
        if dup:
            return "duplicado"

    credito_capes = bool(possui_credito_capes or d.get("menciona_capes_funder"))
    fase_projeto = (
        "EXECUCAO_VIGENCIA" if (ano and ano >= 2025 and credito_capes) else "DIAGNOSTICO_2017_2024"
    )

    paises = None
    if isinstance(d.get("paises_coautores"), list) and d["paises_coautores"]:
        paises = [str(p).strip().upper()[:16] for p in d["paises_coautores"] if p][:20]

    parceiros_nomes = [
        p.get("nome")
        for p in (d.get("parceiros_estrangeiros") or [])
        if isinstance(p, dict) and p.get("nome")
    ]
    coautores_txt = ", ".join(parceiros_nomes) if parceiros_nomes else None

    funders_nomes = [
        f.get("nome") for f in (d.get("funders") or []) if isinstance(f, dict) and f.get("nome")
    ]
    agencias = _limpar_str(
        ", ".join(funders_nomes) if funders_nomes else d.get("NM_FINANCIADOR"),
        255,
    )

    veiculo = _limpar_str(
        d.get("veiculo") or d.get("NM_EDITORA") or d.get("DS_BIBLIOTECA_DEPOSITARIA"), 500
    )
    issn = _limpar_str(d.get("issn_l") or d.get("DS_ISBN_ISSN") or d.get("DS_ISSN"), 64)
    pais_veic = _limpar_str(d.get("pais_veiculo") or d.get("NM_PAIS"), 128)
    veiculo_intl = bool(
        d.get("is_veiculo_internacional")
        or (pais_veic and pais_veic.upper() not in ("BR", "BRASIL"))
    )
    descricao = _limpar_str(
        d.get("DS_OBSERVACOES") or d.get("DS_FINALIDADE") or d.get("DS_RESUMO"),
        4000,
    )

    nova = ProducaoIntelectual(
        id=uuid.uuid4(),
        rede_id=item.rede_id,
        instituicao_id=ies_oficial,
        tema_id=tema_id,
        fase_projeto=fase_projeto,
        categoria=categoria,
        tipo_manual=None,
        subtipo=subtipo,
        titulo=titulo,
        is_veiculo_internacional=veiculo_intl,
        pais_veiculo=pais_veic,
        is_destaque_impacto=False,
        descricao=descricao,
        agencias_fomentadoras=agencias,
        possui_credito_capes=credito_capes,
        ano=ano,
        doi=doi,
        veiculo=veiculo,
        issn_isbn=issn,
        coautores_estrangeiros=coautores_txt,
        paises_coautores=paises,
        ppg_id=ppg_valido,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(nova)
    db.flush()
    return "promovido"


def _promover_para_cooperacao(
    db: Session,
    item: IngestaoInstitucional,
    ies_oficial: str,
    ppg_valido: str | None,
    tema_id: uuid.UUID | None,
) -> str:
    d = item.dados or {}
    ano = item.ano_referencia
    data_ini = date(max(1990, min(2100, ano)), 1, 1) if ano else date.today()

    if item.categoria == "projetos_scba":
        prog = _limpar_str(d.get("SG_PROGRAMA_FOMENTO")) or "SCBA"
        ppg_nome = (
            _limpar_str(d.get("NM_PPG")) or _limpar_str(item.titulo) or "Projeto de Cooperação"
        )
        benef = _limpar_str(d.get("NM_BENEFICIARIO"))
        nome_proj = f"[{prog}] {ppg_nome}" + (f" — {benef}" if benef else "")
        nome_proj = nome_proj[:255]
        parceira = "Parceiro Internacional (CAPES SCBA)"
        pais = None
        fomento = "internacional"
        valor, moeda = _parse_moeda(d.get("VL_CONCEDIDO") or d.get("VL_EMPENHADO"))
        desc = _limpar_str(
            f"Natureza: {d.get('TP_NATUREZA_DESPESA') or 'Auxílio Pesquisa'} · Área: {d.get('NM_AREA_AVALIACAO') or '-'}",
            2000,
        )
    else:
        # financiadores
        parceira = (_limpar_str(d.get("NM_FINANCIADOR"), 255) or "Financiador")[:255]
        prog_fom = (
            _limpar_str(d.get("NM_PROGRAMA_FOMENTO") or d.get("NM_NATUREZA_FINANCIAMENTO"))
            or "Apoio à Pesquisa"
        )
        ppg_nome = _limpar_str(d.get("NM_PROGRAMA_IES"))
        nome_proj = (f"{prog_fom} — {ppg_nome}" if ppg_nome else prog_fom)[:255]
        pais = _limpar_str(d.get("NM_PAIS_FINANCIADOR"), 128)
        eh_est = str(d.get("IN_FINANCIADOR_ESTRANGEIRO") or "").upper() == "SIM"
        fomento = (
            "internacional"
            if (eh_est or (pais and pais.upper() not in ("BRASIL", "BR")))
            else "nacional"
        )
        valor, moeda = None, "BRL"
        desc = _limpar_str(f"Financiador: {parceira} · Programa PPG: {ppg_nome or '-'}", 2000)

    dup = (
        db.query(ProjetoCooperacaoAcademica.id)
        .filter(
            ProjetoCooperacaoAcademica.rede_id == item.rede_id,
            ProjetoCooperacaoAcademica.instituicao_id == ies_oficial,
            func.lower(ProjetoCooperacaoAcademica.nome_projeto) == nome_proj.lower(),
            ProjetoCooperacaoAcademica.ano == ano,
        )
        .first()
    )
    if dup:
        return "duplicado"

    regiao = derivar_continente_por_pais(pais) if pais else None
    novo = ProjetoCooperacaoAcademica(
        id=uuid.uuid4(),
        rede_id=item.rede_id,
        instituicao_id=ies_oficial,
        ppg_id=ppg_valido,
        nome_projeto=nome_proj,
        fomento=fomento,
        ies_estrangeira_parceira=parceira,
        pais_parceiro=pais,
        regiao_geografica=regiao,
        is_brics=is_pais_brics(pais) if pais else False,
        data_inicio=data_ini,
        descricao=desc,
        tema_id=tema_id,
        ano=ano,
        ano_inicio=ano,
        status="ativo",
        valor_captado=valor,
        moeda=moeda,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(novo)
    db.flush()
    return "promovido"


def _promover_para_mobilidade(
    db: Session,
    item: IngestaoInstitucional,
    ies_oficial: str,
    tema_id: uuid.UUID | None,
) -> str:
    d = item.dados or {}
    pais = _limpar_str(d.get("NM_PAIS_IES_ESTUDO"), 128) or "Não informado"
    continente = derivar_continente_por_pais(pais) or "EUROPA"
    tipo_fluxo = "IN" if pais.strip().upper() in ("BRASIL", "BRA", "BR") else "OUT"
    modalidade = (
        _limpar_str(d.get("NM_NIVEL") or d.get("NM_PROGRAMA"), 128) or "Mobilidade CAPES DRI"
    )[:128]
    ano = item.ano_referencia
    ano_diag = ano if (ano and 2017 <= ano <= 2024) else None

    nivel_up = modalidade.upper()
    if "VISITANTE" in nivel_up or "DOCENTE" in nivel_up:
        cat_ben = "docente"
    elif "POS" in nivel_up or "PÓS" in nivel_up or "ESTAGIO SENIOR" in nivel_up:
        cat_ben = "pesquisador"
    else:
        cat_ben = "pos_graduando"

    proc = _limpar_str(d.get("ID_PROCESSO"), 120)
    mant = f"CAPES DRI {proc}"[:128] if proc else "CAPES DRI"
    if proc:
        dup = (
            db.query(DiagnosticoMobilidade.id)
            .filter(
                DiagnosticoMobilidade.rede_id == item.rede_id,
                DiagnosticoMobilidade.instituicao_id == ies_oficial,
                DiagnosticoMobilidade.mantenedora == mant,
            )
            .first()
        )
        if dup:
            return "duplicado"

    novo = DiagnosticoMobilidade(
        id=uuid.uuid4(),
        rede_id=item.rede_id,
        instituicao_id=ies_oficial,
        continente=continente,
        tipo_fluxo=tipo_fluxo,
        modalidade=modalidade,
        qtd_bolsas=1,
        ano_referencia=ano_diag,
        tema_id=tema_id,
        categoria_beneficiario=cat_ben,
        agencia_fomento="capes",
        pais=pais if pais != "Não informado" else None,
        is_brics=is_pais_brics(pais),
        mantenedora=mant,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(novo)
    db.flush()
    return "promovido"


def _inferir_tipo_entidade(nome: str) -> str:
    n = nome.upper()
    if any(
        k in n
        for k in (
            "PREFEITURA",
            "SECRETARIA",
            "MINIST",
            "GOVERNO",
            "ESTADO ",
            "MUNICIP",
            "EMBRAPA",
            "FIOCRUZ",
            "CNPQ",
            "CAPES",
            "FAP",
            "FUNDAÇÃO DE AMPARO",
        )
    ):
        return "GOVERNO"
    if any(k in n for k in ("ASSOCIA", "ONG", "INSTITUTO", "FUNDA", "SOCIEDADE", "ORGANIZA")):
        return "TERCEIRO_SETOR"
    if any(k in n for k in ("PARQUE", "POLO", "INCUBADORA", "HUB")):
        return "POLO_INOVACAO"
    return "EMPRESA"


def _promover_para_impacto(
    db: Session,
    item: IngestaoInstitucional,
    ies_oficial: str,
    tema_id: uuid.UUID | None,
) -> str:
    d = item.dados or {}
    ano = item.ano_referencia
    if item.categoria == "producao_tecnica":
        titulo = _limpar_str(item.titulo, 500) or "Produção técnica coletada"
        dup = (
            db.query(ProducaoImpactoSociedade.id)
            .filter(
                ProducaoImpactoSociedade.rede_id == item.rede_id,
                ProducaoImpactoSociedade.instituicao_id == ies_oficial,
                func.lower(ProducaoImpactoSociedade.titulo) == titulo.lower(),
                ProducaoImpactoSociedade.ano == ano,
            )
            .first()
        )
        if dup:
            return "duplicado"
        _, subtipo = _subtipo_producao(item)
        novo = ProducaoImpactoSociedade(
            id=uuid.uuid4(),
            rede_id=item.rede_id,
            instituicao_id=ies_oficial,
            tema_id=tema_id,
            nome_parceiro=_limpar_str(d.get("NM_FINANCIADOR"), 255),
            titulo=titulo,
            tipo_producao=subtipo,
            impacto_gerado=_limpar_str(d.get("DS_FINALIDADE") or d.get("DS_OBSERVACOES"), 2000),
            ano=ano,
            criado_em=datetime.now(UTC),
            atualizado_em=datetime.now(UTC),
        )
        db.add(novo)
        db.flush()
        return "promovido"

    # financiadores -> ParceiroNaoAcademico (exige tema_id)
    if tema_id is None:
        raise HTTPException(
            status_code=422,
            detail="Selecione um Tema Estratégico para promover financiadores em Setor Não Acadêmico.",
        )
    nome_ent = (_limpar_str(d.get("NM_FINANCIADOR"), 255) or "Entidade Parceira")[:255]
    dup = (
        db.query(ParceiroNaoAcademico.id)
        .filter(
            ParceiroNaoAcademico.rede_id == item.rede_id,
            ParceiroNaoAcademico.instituicao_id == ies_oficial,
            func.lower(ParceiroNaoAcademico.nome_entidade) == nome_ent.lower(),
        )
        .first()
    )
    if dup:
        return "duplicado"
    pais = _limpar_str(d.get("NM_PAIS_FINANCIADOR"), 128) or "Brasil"
    eh_est = str(d.get("IN_FINANCIADOR_ESTRANGEIRO") or "").upper() == "SIM"
    novo = ParceiroNaoAcademico(
        id=uuid.uuid4(),
        rede_id=item.rede_id,
        instituicao_id=ies_oficial,
        tema_id=tema_id,
        nome_entidade=nome_ent,
        tipo_entidade=_inferir_tipo_entidade(nome_ent),
        eixos_atuacao=["pesquisa"],
        justificativa=f"Parceiro/financiador importado da base CAPES ({_limpar_str(d.get('NM_PROGRAMA_FOMENTO')) or 'Fomento'}).",
        status="ativa",
        pais=pais,
        is_internacional=bool(eh_est or pais.upper() not in ("BRASIL", "BRA", "BR")),
        ano=ano,
        criado_em=datetime.now(UTC),
        atualizado_em=datetime.now(UTC),
    )
    db.add(novo)
    db.flush()
    return "promovido"


def _promover_conjunto(
    db: Session,
    rede_id: str,
    itens: list[IngestaoInstitucional],
    dimensao: DimensaoIngestao,
    tema_fallback: uuid.UUID | None,
    possui_credito_capes: bool,
) -> ResultadoTriagemResponse:
    mapa_ies = _mapa_ies(db, rede_id)
    ppgs_validos = _conjunto_ppgs(db, rede_id)

    promovidos = 0
    duplicados = 0
    ja_promovidos = 0
    erros = 0
    detalhes_erro: list[str] = []

    for item in itens:
        if item.status_triagem == "promovido":
            ja_promovidos += 1
            continue

        ies_oficial = _resolver_ies(mapa_ies, item.ies)
        if not ies_oficial:
            erros += 1
            if len(detalhes_erro) < 5:
                detalhes_erro.append(f"IES '{item.ies}' não encontrada no diagnóstico da rede.")
            continue

        tema_efetivo = item.tema_id or tema_fallback
        if dimensao == "producao" and tema_efetivo is None:
            raise HTTPException(
                status_code=422,
                detail="Selecione um Tema Estratégico para aprovar produções sem tema vinculado.",
            )

        ppg_valido = (
            item.codigo_ppg.strip()
            if item.codigo_ppg and item.codigo_ppg.strip() in ppgs_validos
            else None
        )

        try:
            with db.begin_nested():
                if dimensao == "producao":
                    status_op = _promover_para_producao(
                        db, item, ies_oficial, ppg_valido, tema_efetivo, possui_credito_capes
                    )
                elif dimensao == "cooperacao":
                    status_op = _promover_para_cooperacao(
                        db, item, ies_oficial, ppg_valido, tema_efetivo
                    )
                elif dimensao == "mobilidade":
                    status_op = _promover_para_mobilidade(db, item, ies_oficial, tema_efetivo)
                else:
                    status_op = _promover_para_impacto(db, item, ies_oficial, tema_efetivo)
                item.status_triagem = "promovido"
                if tema_efetivo and not item.tema_id:
                    item.tema_id = tema_efetivo
                item.atualizado_em = datetime.now(UTC)
                db.flush()

            if status_op == "duplicado":
                duplicados += 1
            else:
                promovidos += 1
        except HTTPException:
            raise
        except IntegrityError as exc:
            erros += 1
            if len(detalhes_erro) < 5:
                detalhes_erro.append(str(getattr(exc, "orig", exc)).splitlines()[0][:180])

    if promovidos > 0:
        if dimensao == "producao":
            from app.services.producoes_service import invalidar_cache_producoes

            invalidar_cache_producoes(rede_id)
        from app.tasks.lib.ingestao import disparar_coleta_reativa

        disparar_coleta_reativa(
            db,
            rede_id=rede_id,
            modulos=("dimensoes_calcular",),
            motivo=f"aprovacao_ingestao_{dimensao}",
        )

    db.commit()
    return ResultadoTriagemResponse(
        ok=True,
        promovidos=promovidos,
        duplicados=duplicados,
        ja_promovidos=ja_promovidos,
        erros=erros,
        detalhes_erro=detalhes_erro,
    )


def aprovar_itens(
    db: Session,
    rede_id: str,
    dados: AprovarItensRequest,
    escopo_ies: str | None = None,
) -> ResultadoTriagemResponse:
    cats = DIMENSOES_MAP[dados.dimensao]["categorias"]
    q = db.query(IngestaoInstitucional).filter(
        IngestaoInstitucional.rede_id == rede_id,
        IngestaoInstitucional.id.in_(dados.ids),
        IngestaoInstitucional.categoria.in_(cats),
    )
    if escopo_ies:
        q = q.filter(func.upper(func.trim(IngestaoInstitucional.ies)) == escopo_ies.strip().upper())
    itens = q.all()
    if not itens:
        raise HTTPException(
            status_code=404, detail="Nenhum registro compatível encontrado para aprovação."
        )

    return _promover_conjunto(
        db,
        rede_id=rede_id,
        itens=itens,
        dimensao=dados.dimensao,
        tema_fallback=dados.tema_id,
        possui_credito_capes=dados.possui_credito_capes,
    )


def aprovar_lote(
    db: Session,
    rede_id: str,
    dados: AprovarLoteRequest,
    escopo_ies: str | None = None,
) -> ResultadoTriagemResponse:
    cats = DIMENSOES_MAP[dados.dimensao]["categorias"]
    q = db.query(IngestaoInstitucional).filter(
        IngestaoInstitucional.rede_id == rede_id,
        IngestaoInstitucional.categoria.in_(cats),
    )
    if dados.apenas_auto_rede:
        q = q.filter(IngestaoInstitucional.status_triagem == "auto_rede")
    else:
        q = q.filter(IngestaoInstitucional.status_triagem.in_(STATUS_PENDENTES))

    ies_alvo = escopo_ies or dados.ies
    if ies_alvo:
        q = q.filter(func.upper(func.trim(IngestaoInstitucional.ies)) == ies_alvo.strip().upper())
    if dados.categoria and dados.categoria in cats:
        q = q.filter(IngestaoInstitucional.categoria == dados.categoria)
    if dados.ano is not None:
        q = q.filter(IngestaoInstitucional.ano_referencia == dados.ano)

    itens = (
        q.order_by(IngestaoInstitucional.ano_referencia.desc().nullslast())
        .limit(dados.limite)
        .all()
    )
    if not itens:
        return ResultadoTriagemResponse(ok=True)

    return _promover_conjunto(
        db,
        rede_id=rede_id,
        itens=itens,
        dimensao=dados.dimensao,
        tema_fallback=dados.tema_id,
        possui_credito_capes=dados.possui_credito_capes,
    )


def descartar_itens(
    db: Session,
    rede_id: str,
    ids: list[uuid.UUID],
    escopo_ies: str | None = None,
) -> ResultadoTriagemResponse:
    q = db.query(IngestaoInstitucional).filter(
        IngestaoInstitucional.rede_id == rede_id,
        IngestaoInstitucional.id.in_(ids),
        IngestaoInstitucional.status_triagem != "promovido",
    )
    if escopo_ies:
        q = q.filter(func.upper(func.trim(IngestaoInstitucional.ies)) == escopo_ies.strip().upper())
    itens = q.all()
    agora = datetime.now(UTC)
    for item in itens:
        item.status_triagem = "descartado"
        item.atualizado_em = agora
    db.commit()
    return ResultadoTriagemResponse(ok=True, descartados=len(itens))
