# -*- coding: utf-8 -*-
"""
planejamento.py — Router para Temas Estratégicos, Planos de Ação e PEI institucional.
"""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import (
    exigir_membro_da_rede,
    exigir_papeis,
    resolver_contexto_acesso,
    usuario_eh_plataforma,
)
from app.schemas.planejamento import (
    PlanoAcaoAvisoPayload,
    PlanoAcaoCreate,
    PlanoAcaoPeiCreate,
    PlanoAcaoPeiResponse,
    PlanoAcaoPeiUpdate,
    PlanoAcaoResponse,
    PlanoAcaoUpdate,
    PorteAgregadoResponse,
    ProjetoCreate,
    ProjetoResponse,
    ProjetoUpdate,
    TemaComPlanosResponse,
    TemaCreate,
    TemaPpgCreate,
    TemaPpgResponse,
    TemaResponse,
    TemaUpdate,
    ValidacaoPpgCoordenadoraResponse,
)
from app.services import planejamento_service


router = APIRouter(prefix="/api/planejamento", tags=["Planejamento Estratégico"])
rede_router = APIRouter(prefix="/api/rede", tags=["Planejamento Estratégico"])


# ── 1. Endpoints de Temas Estratégicos ──────────────────────────────────────
@router.get(
    "/{rede_id}/temas", response_model=list[TemaResponse], summary="Lista temas estratégicos"
)
def listar_temas(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES participante"),
    tema_id: str | None = Query(None, description="Filtrar por nome do Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[TemaResponse]:
    """Lista todos os temas estratégicos cadastrados na rede com métricas de progresso médio."""
    temas = planejamento_service.listar_temas(db=db, rede_id=rede_id)
    if tema_id and tema_id.strip() and tema_id.strip().lower() not in ("todos", "todas"):
        tema_low = tema_id.strip().lower()
        temas = [
            t
            for t in temas
            if str(t.get("id") or "").strip().lower() == tema_low
            or str(t.get("nome") or "").strip().lower() == tema_low
        ]
    if ies and ies.strip() and ies.strip().lower() not in ("todos", "todas"):
        ies_low = ies.strip().lower()
        temas = [
            t
            for t in temas
            if any(str(i).strip().lower() == ies_low for i in (t.get("ies_participantes") or []))
        ]
    if ano is not None:
        temas = [t for t in temas if t.get("ano_referencia") == ano]
    return [TemaResponse(**t) for t in temas]


@router.get(
    "/{rede_id}/temas/{tema_nome}",
    response_model=TemaComPlanosResponse,
    summary="Obtém tema com ações",
)
def obter_tema(
    rede_id: str,
    tema_nome: str,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> TemaComPlanosResponse:
    """Recupera um tema estratégico acompanhado de toda a lista hierárquica de planos de ação."""
    dados = planejamento_service.obter_tema(db=db, rede_id=rede_id, tema_nome=tema_nome)
    return TemaComPlanosResponse(**dados)


@router.post(
    "/{rede_id}/temas",
    response_model=TemaResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra novo tema estratégico",
)
def criar_tema(
    rede_id: str,
    payload: TemaCreate,
    user: dict = Depends(exigir_papeis("comite_administrativo", "comite_gestor", "coord_tema")),
    db: Session = Depends(get_db),
) -> TemaResponse:
    """Cria um tema estratégico na rede garantindo a unicidade de seu nome."""
    novo_tema = planejamento_service.criar_tema(db=db, rede_id=rede_id, dados=payload)
    return TemaResponse(**novo_tema)


@router.put(
    "/{rede_id}/temas/{tema_nome}", response_model=TemaResponse, summary="Atualiza tema estratégico"
)
def atualizar_tema(
    rede_id: str,
    tema_nome: str,
    payload: TemaUpdate,
    user: dict = Depends(exigir_papeis("comite_administrativo", "comite_gestor", "coord_tema")),
    db: Session = Depends(get_db),
) -> TemaResponse:
    """Atualiza as diretrizes, justificativa e ODS de um tema existente."""
    tema = planejamento_service.atualizar_tema(
        db=db,
        rede_id=rede_id,
        tema_nome=tema_nome,
        dados=payload,
    )
    return TemaResponse(**tema)


@router.delete("/{rede_id}/temas/{tema_nome}", summary="Exclui tema e ações vinculadas")
def deletar_tema(
    rede_id: str,
    tema_nome: str,
    user: dict = Depends(exigir_papeis("comite_administrativo", "comite_gestor", "coord_tema")),
    db: Session = Depends(get_db),
):
    """Exclui o tema e todos os planos de ação associados."""
    planejamento_service.deletar_tema(db=db, rede_id=rede_id, tema_nome=tema_nome)
    return {"ok": True, "mensagem": f"Tema '{tema_nome}' e suas ações foram excluídos com sucesso."}


# ── 2. Endpoints de Planos de Ação ──────────────────────────────────────────
@router.get(
    "/{rede_id}/planos", response_model=list[PlanoAcaoResponse], summary="Lista planos de ação"
)
def listar_planos(
    rede_id: str,
    tema_nome: str | None = Query(None, description="Filtrar por nome do tema"),
    ies: str | None = Query(None, description="Filtrar por sigla da IES executora"),
    status_filtro: str | None = Query(None, alias="status", description="Filtrar por status"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico (alias)"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[PlanoAcaoResponse]:
    """Lista as ações planejadas e em execução da rede."""
    planos = planejamento_service.listar_planos_acao(
        db=db,
        rede_id=rede_id,
        tema_nome=tema_nome,
        ies=ies,
        status=status_filtro,
        tema_id=tema_id,
        ano=ano,
    )
    return [PlanoAcaoResponse(**p) for p in planos]


@router.get(
    "/{rede_id}/planos/{plano_id}",
    response_model=PlanoAcaoResponse,
    summary="Obtém ação específica",
)
def obter_plano(
    rede_id: str,
    plano_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> PlanoAcaoResponse:
    """Recupera detalhes de uma ação pelo seu UUID."""
    plano = planejamento_service.obter_plano_acao(db=db, rede_id=rede_id, plano_id=plano_id)
    return PlanoAcaoResponse(**plano)


@router.post(
    "/{rede_id}/planos",
    response_model=PlanoAcaoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cria nova ação de plano",
)
def criar_plano(
    rede_id: str,
    payload: PlanoAcaoCreate,
    user: dict = Depends(exigir_papeis("comite_administrativo", "comite_gestor", "coord_tema")),
    db: Session = Depends(get_db),
) -> PlanoAcaoResponse:
    """Adiciona uma ação vinculada a um tema estratégico."""
    novo_plano = planejamento_service.criar_plano_acao(db=db, rede_id=rede_id, dados=payload)
    return PlanoAcaoResponse(**novo_plano)


@router.put(
    "/{rede_id}/planos/{plano_id}",
    response_model=PlanoAcaoResponse,
    summary="Atualiza ação do plano",
)
def atualizar_plano(
    rede_id: str,
    plano_id: UUID,
    payload: PlanoAcaoUpdate,
    user: dict = Depends(
        exigir_papeis(
            "comite_administrativo", "comite_gestor", "coord_tema", "responsavel_plano_acao"
        )
    ),
    db: Session = Depends(get_db),
) -> PlanoAcaoResponse:
    """Atualiza progresso, prazos ou indicadores da ação."""
    if not usuario_eh_plataforma(user):
        ctx = resolver_contexto_acesso(db, user, rede_id)
        if ctx.get("papel") == "responsavel_plano_acao":
            atual = planejamento_service.obter_plano_acao(db=db, rede_id=rede_id, plano_id=plano_id)
            resp_acao = str(atual.get("responsavel") or "").strip().lower()
            resp_email = str(atual.get("responsavel_email") or "").strip().lower()
            email_u = (ctx.get("email") or "").strip().lower()
            nome_u = (ctx.get("nome") or "").strip().lower()
            # Quando em simulação dev sem ação nominal, permite se responsavel estiver vazio ou corresponder;
            # em uso real, exige correspondência com o e-mail ou nome do responsável pela ação.
            corresponde = bool(
                (email_u and resp_email and email_u == resp_email)
                or (email_u and email_u in resp_acao)
                or (nome_u and nome_u in resp_acao)
                or (ctx.get("simulacao_ativa") and not resp_acao and not resp_email)
            )
            if not corresponde:
                raise HTTPException(
                    status_code=403,
                    detail="Responsável pelo Plano de Ação só pode editar ações sob sua responsabilidade.",
                )
    plano = planejamento_service.atualizar_plano_acao(
        db=db,
        rede_id=rede_id,
        plano_id=plano_id,
        dados=payload,
    )
    return PlanoAcaoResponse(**plano)


@router.delete("/{rede_id}/planos/{plano_id}", summary="Exclui ação do plano")
def deletar_plano(
    rede_id: str,
    plano_id: UUID,
    user: dict = Depends(exigir_papeis("comite_administrativo", "comite_gestor", "coord_tema")),
    db: Session = Depends(get_db),
):
    """Exclui uma ação específica."""
    planejamento_service.deletar_plano_acao(db=db, rede_id=rede_id, plano_id=plano_id)
    return {"ok": True, "mensagem": f"Ação '{plano_id}' excluída com sucesso."}


@router.post(
    "/{rede_id}/planos/{plano_id}/avisar-responsavel",
    summary="Envia aviso ao responsável pela ação do plano",
)
def avisar_responsavel_plano(
    rede_id: str,
    plano_id: UUID,
    payload: PlanoAcaoAvisoPayload | None = None,
    user: dict = Depends(exigir_papeis("comite_administrativo", "comite_gestor", "coord_tema")),
    db: Session = Depends(get_db),
):
    """Dispara aviso imediato (in-app e e-mail) ao responsável cadastrado na ação."""
    mensagem = payload.mensagem if payload else None
    return planejamento_service.enviar_aviso_responsavel_plano(
        db=db,
        rede_id=rede_id,
        plano_id=plano_id,
        mensagem_extra=mensagem,
    )


@router.post(
    "/{rede_id}/planos/sincronizar-indicadores",
    summary="Sincroniza metas de 2 e 5 anos dos Planos de Ação com DimensaoIndicador",
)
def sincronizar_indicadores_planos(
    rede_id: str,
    user: dict = Depends(exigir_papeis("comite_administrativo", "comite_gestor", "coord_tema")),
    db: Session = Depends(get_db),
):
    return planejamento_service.sincronizar_todos_planos_para_indicadores(db=db, rede_id=rede_id)


# ── 3. Endpoints de Plano Estratégico de Internacionalização (PEI) ─────────
@router.get(
    "/{rede_id}/pei", response_model=list[PlanoAcaoPeiResponse], summary="Lista PEIs das IES"
)
def listar_peis(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano de vigência"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[PlanoAcaoPeiResponse]:
    """Lista a situação de entrega do PEI de cada instituição associada e coordenadora."""
    peis = planejamento_service.listar_peis(db=db, rede_id=rede_id)
    if ies and ies.strip() and ies.strip().lower() not in ("todos", "todas"):
        ies_low = ies.strip().lower()
        peis = [p for p in peis if str(p.get("ies") or "").strip().lower() == ies_low]
    if tema_id and tema_id.strip() and tema_id.strip().lower() not in ("todos", "todas"):
        ies_tema = planejamento_service.obter_ies_do_tema(db=db, rede_id=rede_id, tema_id=tema_id)
        peis = [p for p in peis if str(p.get("ies") or "").strip().lower() in ies_tema]
    if ano is not None:
        peis = [
            p
            for p in peis
            if (p.get("ano_inicio") is None or p["ano_inicio"] <= ano)
            and (p.get("ano_fim") is None or p["ano_fim"] >= ano)
        ]
    return [PlanoAcaoPeiResponse(**p) for p in peis]


@router.get(
    "/{rede_id}/pei/{ies}", response_model=PlanoAcaoPeiResponse, summary="Obtém PEI por IES"
)
def obter_pei(
    rede_id: str,
    ies: str,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> PlanoAcaoPeiResponse:
    """Recupera o PEI da IES solicitada."""
    pei = planejamento_service.obter_pei(db=db, rede_id=rede_id, ies=ies)
    return PlanoAcaoPeiResponse(**pei)


@router.post(
    "/{rede_id}/pei", response_model=PlanoAcaoPeiResponse, summary="Salva comprovação do PEI"
)
def salvar_pei(
    rede_id: str,
    payload: PlanoAcaoPeiCreate,
    user: dict = Depends(exigir_papeis("comite_administrativo", "comite_gestor")),
    db: Session = Depends(get_db),
) -> PlanoAcaoPeiResponse:
    """Registra ou atualiza o status de homologação do PEI da IES."""
    pei = planejamento_service.salvar_pei(db=db, rede_id=rede_id, dados=payload)
    return PlanoAcaoPeiResponse(**pei)


@router.put(
    "/{rede_id}/pei/{pei_id}",
    response_model=PlanoAcaoPeiResponse,
    summary="Atualiza comprovação do PEI por ID (VAL-10 / VAL-11)",
)
def atualizar_pei(
    rede_id: str,
    pei_id: UUID,
    payload: PlanoAcaoPeiUpdate,
    user: dict = Depends(exigir_papeis("comite_administrativo", "comite_gestor")),
    db: Session = Depends(get_db),
) -> PlanoAcaoPeiResponse:
    from app.models.governanca import PlanoAcaoPei

    pei = (
        db.query(PlanoAcaoPei)
        .filter(PlanoAcaoPei.rede_id == rede_id, PlanoAcaoPei.id == pei_id)
        .first()
    )
    if not pei:
        raise HTTPException(status_code=404, detail="PEI não encontrado.")
    for campo, valor in payload.model_dump(exclude_unset=True).items():
        if hasattr(pei, campo):
            setattr(pei, campo, valor)
    db.commit()
    db.refresh(pei)
    return PlanoAcaoPeiResponse.model_validate(pei)


# ── 4. Endpoints de Vínculo Tema e PPGs (tema_ppg) ──────────────────────────
@router.get(
    "/{rede_id}/temas/{tema_nome}/ppgs",
    response_model=list[TemaPpgResponse],
    summary="Lista PPGs vinculados a um tema",
)
def listar_ppgs_tema(
    rede_id: str,
    tema_nome: str,
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[TemaPpgResponse]:
    """Lista todos os Programas de Pós-Graduação (PPGs) associados a um Tema estratégico."""
    ppgs = planejamento_service.listar_ppgs_tema(
        db=db, rede_id=rede_id, tema_nome=tema_id or tema_nome
    )
    if ies and ies.strip() and ies.strip().lower() not in ("todos", "todas"):
        ies_low = ies.strip().lower()
        ppgs = [p for p in ppgs if str(p.get("ies") or "").strip().lower() == ies_low]
    if ano is not None:
        ppgs = [
            p
            for p in ppgs
            if str(ano) in str(p.get("quadrienio_referencia") or "")
            or (
                getattr(p.get("criado_em"), "year", None) == ano
                if p.get("criado_em") is not None
                else False
            )
        ]
    return [TemaPpgResponse(**p) for p in ppgs]


@router.post(
    "/{rede_id}/temas/{tema_nome}/ppgs",
    response_model=TemaPpgResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Vincula PPG a um tema com nota",
)
def vincular_ppg_tema(
    rede_id: str,
    tema_nome: str,
    payload: TemaPpgCreate,
    user: dict = Depends(exigir_papeis("comite_administrativo", "comite_gestor", "coord_tema")),
    db: Session = Depends(get_db),
) -> TemaPpgResponse:
    """Vincula um PPG da rede a um Tema Estratégico (por ID ou nome), registrando a nota CAPES e IES."""
    payload.tema_id = tema_nome
    vinculo = planejamento_service.vincular_ppg_tema(db=db, rede_id=rede_id, dados=payload)
    return TemaPpgResponse(**vinculo)


@router.delete(
    "/{rede_id}/temas/ppgs/{vinculo_id}",
    summary="Desvincula PPG de um tema",
)
def desvincular_ppg_tema(
    rede_id: str,
    vinculo_id: UUID,
    user: dict = Depends(exigir_papeis("comite_administrativo", "comite_gestor", "coord_tema")),
    db: Session = Depends(get_db),
):
    """Remove a vinculação do PPG com o tema estratégico."""
    planejamento_service.desvincular_ppg_tema(db=db, rede_id=rede_id, vinculo_id=vinculo_id)
    return {"ok": True, "mensagem": "Vínculo de PPG removido com sucesso."}


def _obter_tema_ppg_or_404(db: Session, rede_id: str, vinculo_id: UUID):
    from app.models.rede import TemaPpg

    v = db.query(TemaPpg).filter(TemaPpg.rede_id == rede_id, TemaPpg.id == vinculo_id).first()
    if not v:
        raise HTTPException(status_code=404, detail="Vínculo PPG não encontrado.")
    return v


@router.get(
    "/{rede_id}/temas/ppgs/{vinculo_id}",
    response_model=TemaPpgResponse,
    summary="Obtém vínculo de PPG com tema por ID",
)
@rede_router.get(
    "/{rede_id}/tema_ppgs/{vinculo_id}",
    response_model=TemaPpgResponse,
    summary="Obtém vínculo de PPG com tema por ID",
)
def obter_ppg_tema(
    rede_id: str,
    vinculo_id: UUID,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> TemaPpgResponse:
    return TemaPpgResponse.model_validate(_obter_tema_ppg_or_404(db, rede_id, vinculo_id))


@router.put(
    "/{rede_id}/temas/ppgs/{vinculo_id}",
    response_model=TemaPpgResponse,
    summary="Atualiza vínculo de PPG com tema (FRM-05)",
)
@rede_router.put(
    "/{rede_id}/tema_ppgs/{vinculo_id}",
    response_model=TemaPpgResponse,
    summary="Atualiza vínculo de PPG com tema (FRM-05)",
)
def atualizar_ppg_tema(
    rede_id: str,
    vinculo_id: UUID,
    payload: TemaPpgCreate,
    user: dict = Depends(exigir_papeis("comite_administrativo", "comite_gestor", "coord_tema")),
    db: Session = Depends(get_db),
) -> TemaPpgResponse:
    from app.services.filtros_service import resolver_tema
    from app.tasks.lib.ingestao import reclassificar_ppg_ingestao

    v = _obter_tema_ppg_or_404(db, rede_id, vinculo_id)
    cod_antigo = v.codigo_ppg
    upd = payload.model_dump(exclude_unset=True)
    if "tema_id" in upd or "tema_nome" in upd:
        ref = upd.pop("tema_id", None) or upd.pop("tema_nome", None)
        if ref is not None:
            tema = resolver_tema(db, rede_id, ref, obrigatorio=True)
            v.tema_id = tema.id
            v.tema_nome = tema.nome
    for campo, valor in upd.items():
        if hasattr(v, campo):
            setattr(v, campo, valor)
    db.commit()
    for cod in {cod_antigo, v.codigo_ppg}:
        if cod:
            reclassificar_ppg_ingestao(db, rede_id=rede_id, codigo_ppg=cod)
    db.commit()
    db.refresh(v)
    return TemaPpgResponse.model_validate(v)


@router.get(
    "/{rede_id}/porte-agregado",
    response_model=PorteAgregadoResponse,
    summary="Calcula porte institucional agregado da rede (GC-012 / item 14.3)",
)
def obter_porte_agregado_endpoint(
    rede_id: str,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
):
    return planejamento_service.obter_porte_agregado(db=db, rede_id=rede_id)


@router.get(
    "/{rede_id}/temas/{tema_nome}/validar-ppgs",
    response_model=ValidacaoPpgCoordenadoraResponse,
    summary="Valida regra CAPES: PPG nota 5-7 da IES Coordenadora",
)
def validar_ppg_coordenadora(
    rede_id: str,
    tema_nome: str,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> ValidacaoPpgCoordenadoraResponse:
    """Valida se o Tema atende à exigência CAPES de possuir pelo menos um PPG nota 5, 6 ou 7 da IES Coordenadora."""
    resultado = planejamento_service.validar_regra_ppg_coordenadora(
        db=db, rede_id=rede_id, tema_nome=tema_nome
    )
    return ValidacaoPpgCoordenadoraResponse(**resultado)


# ── 4B. Endpoints de Projetos da Rede ────────────────────────────────────────
@router.get(
    "/{rede_id}/projetos",
    response_model=list[ProjetoResponse],
    summary="Lista projetos estratégicos da rede",
)
def listar_projetos(
    rede_id: str,
    ies: str | None = Query(None, description="Filtrar por IES executora"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    status_proj: str | None = Query(None, alias="status", description="Filtrar por status"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[ProjetoResponse]:
    itens = planejamento_service.listar_projetos(
        db=db, rede_id=rede_id, ies=ies, tema_id=tema_id, status=status_proj
    )
    return [ProjetoResponse.model_validate(p) for p in itens]


@router.get(
    "/{rede_id}/projetos/{projeto_id}",
    response_model=ProjetoResponse,
    summary="Obtém detalhes de um projeto da rede",
)
def obter_projeto(
    rede_id: str,
    projeto_id: str,
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> ProjetoResponse:
    proj = planejamento_service.obter_projeto(db=db, rede_id=rede_id, projeto_id=projeto_id)
    return ProjetoResponse.model_validate(proj)


@router.post(
    "/{rede_id}/projetos",
    response_model=ProjetoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cria projeto estratégico vinculado a um tema",
)
def criar_projeto(
    rede_id: str,
    payload: ProjetoCreate,
    user: dict = Depends(exigir_papeis("comite_administrativo", "comite_gestor", "coord_tema")),
    db: Session = Depends(get_db),
) -> ProjetoResponse:
    proj = planejamento_service.criar_projeto(db=db, rede_id=rede_id, dados=payload)
    return ProjetoResponse.model_validate(proj)


@router.put(
    "/{rede_id}/projetos/{projeto_id}",
    response_model=ProjetoResponse,
    summary="Atualiza projeto da rede",
)
def atualizar_projeto(
    rede_id: str,
    projeto_id: str,
    payload: ProjetoUpdate,
    user: dict = Depends(exigir_papeis("comite_administrativo", "comite_gestor", "coord_tema")),
    db: Session = Depends(get_db),
) -> ProjetoResponse:
    proj = planejamento_service.atualizar_projeto(
        db=db, rede_id=rede_id, projeto_id=projeto_id, dados=payload
    )
    return ProjetoResponse.model_validate(proj)


@router.delete(
    "/{rede_id}/projetos/{projeto_id}",
    summary="Exclui projeto da rede",
)
def excluir_projeto(
    rede_id: str,
    projeto_id: str,
    user: dict = Depends(exigir_papeis("comite_administrativo", "comite_gestor", "coord_tema")),
    db: Session = Depends(get_db),
):
    planejamento_service.excluir_projeto(db=db, rede_id=rede_id, projeto_id=projeto_id)
    return {"ok": True, "mensagem": f"Projeto '{projeto_id}' removido."}


# ── 5. Endpoints REST diretos para tema_ppg (/api/rede/{rede_id}/tema_ppgs) ──
@rede_router.get(
    "/{rede_id}/tema_ppgs",
    response_model=list[TemaPpgResponse],
    summary="Lista todos os PPGs vinculados por tema e IES na rede",
)
def listar_tema_ppgs(
    rede_id: str,
    tema_nome: str | None = Query(None, description="Filtrar por nome do Tema"),
    ies: str | None = Query(None, description="Filtrar por IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico (alias)"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[TemaPpgResponse]:
    """Lista todos os Programas de Pós-Graduação (PPGs) vinculados na tabela tema_ppg."""
    ppgs = planejamento_service.listar_ppgs_tema(
        db=db, rede_id=rede_id, tema_nome=tema_id or tema_nome
    )
    if ies and ies.strip() and ies.strip().lower() not in ("todos", "todas"):
        ies_low = ies.strip().lower()
        ppgs = [p for p in ppgs if str(p.get("ies") or "").strip().lower() == ies_low]
    if ano is not None:
        ppgs = [
            p
            for p in ppgs
            if str(ano) in str(p.get("quadrienio_referencia") or "")
            or (
                getattr(p.get("criado_em"), "year", None) == ano
                if p.get("criado_em") is not None
                else False
            )
        ]
    return [TemaPpgResponse(**p) for p in ppgs]


@rede_router.post(
    "/{rede_id}/tema_ppgs",
    response_model=TemaPpgResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cria ou atualiza vínculo de PPG a um Tema e IES",
)
def criar_tema_ppg(
    rede_id: str,
    payload: TemaPpgCreate,
    user: dict = Depends(exigir_papeis("comite_administrativo", "comite_gestor", "coord_tema")),
    db: Session = Depends(get_db),
) -> TemaPpgResponse:
    """Vincula um PPG (código Sucupira, nome oficial, nota CAPES, IES e Tema) na tabela tema_ppg."""
    vinculo = planejamento_service.vincular_ppg_tema(db=db, rede_id=rede_id, dados=payload)
    return TemaPpgResponse(**vinculo)


@rede_router.delete(
    "/{rede_id}/tema_ppgs/{vinculo_id}",
    summary="Remove vínculo de PPG da tabela tema_ppg",
)
def remover_tema_ppg(
    rede_id: str,
    vinculo_id: UUID,
    user: dict = Depends(exigir_papeis("comite_administrativo", "comite_gestor", "coord_tema")),
    db: Session = Depends(get_db),
):
    """Remove o vínculo de um PPG da tabela tema_ppg."""
    planejamento_service.desvincular_ppg_tema(db=db, rede_id=rede_id, vinculo_id=vinculo_id)
    return {"ok": True, "mensagem": "Vínculo de PPG removido com sucesso."}
