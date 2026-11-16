# -*- coding: utf-8 -*-
"""
legacy_genericos.py — Rotas genéricas de retrocompatibilidade para consulta de coleções.

O frontend consome GET /api/{rede}/{colecao} e GET /api/{rede}/{colecao}/{doc_id}
para acessar dados semi-estruturados da tabela colecoes_documentos.
Estas rotas devem ser registradas POR ÚLTIMO no FastAPI para não conflitar
com os prefixos dos routers específicos.
"""

import json
import logging
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import ValidationError
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import obter_usuario_logado
from app.schemas.cooperacao import ConvenioCooperacaoLegacyCreate
from app.schemas.diagnostico import GovernancaIesCreate
from app.schemas.governanca import (
    AcaoComunicacaoLegacyCreate,
    PlanoGovernancaRedeCreate,
    RiscoInstitucionalCreate,
)
from app.schemas.pedidos import validar_payload_pedido_bolsa
from app.schemas.planejamento import PlanoAcaoLegacyCreate, PlanoAcaoPeiCreate
from app.schemas.producoes import ProducaoCientificaLegacyCreate


logger = logging.getLogger(__name__)

router = APIRouter(tags=["Coleções Genéricas (Legado)"])


def _sincronizar_tema_relacional(db: Session, rede: str, doc_id: str, dados: dict):
    """Sincroniza criação/atualização de Tema com tabela relacional e cria Plano de Ação rascunho."""
    try:
        from app.models import PlanoAcao, Tema

        tema_nome = str(dados.get("nome") or doc_id).strip()
        if not tema_nome or rede == "__global__":
            return

        coord_id = dados.get("coordenador_id") or dados.get("user_id")
        coord_nome = dados.get("coordenador")

        tema = db.query(Tema).filter(Tema.rede_id == rede, Tema.nome == tema_nome).first()
        if not tema:
            tema = Tema(
                nome=tema_nome,
                rede_id=rede,
                coordenador=coord_nome or (str(coord_id) if coord_id else None),
                coordenador_id=str(coord_id) if coord_id else None,
            )
            db.add(tema)
            db.flush()
        else:
            if coord_nome:
                tema.coordenador = coord_nome
            if coord_id:
                tema.coordenador_id = str(coord_id)
                if not tema.coordenador:
                    tema.coordenador = str(coord_id)

        # Garante criação automática do Plano de Ação rascunho associado
        plano = (
            db.query(PlanoAcao)
            .filter(PlanoAcao.rede_id == rede, PlanoAcao.tema_nome == tema_nome)
            .first()
        )
        if not plano:
            plano = PlanoAcao(
                id=uuid.uuid4(),
                rede_id=rede,
                tema_nome=tema_nome,
                titulo=f"Plano de Ação - {tema_nome}",
                descricao=f"Plano de Ação estratégico para o tema {tema_nome}",
                tipo="plano_estrategico",
                status="rascunho",
                progresso=0,
                responsavel=tema.coordenador,
            )
            db.add(plano)
        db.commit()
    except Exception as e:
        logger.error("[legacy_genericos] Erro ao sincronizar Tema relacional: %s", e)


def _remover_tema_relacional(db: Session, rede: str, doc_id: str):
    """Remove Tema relacional e planos em cascata."""
    try:
        from app.models import PlanoAcao, Tema

        db.query(PlanoAcao).filter(
            PlanoAcao.rede_id == rede,
            (PlanoAcao.tema_nome == doc_id) | (PlanoAcao.tema_nome.ilike(doc_id)),
        ).delete(synchronize_session=False)
        db.query(Tema).filter(
            Tema.rede_id == rede, (Tema.nome == doc_id) | (Tema.nome.ilike(doc_id))
        ).delete(synchronize_session=False)
        db.commit()
    except Exception as e:
        logger.error("[legacy_genericos] Erro ao remover Tema relacional: %s", e)


def _sincronizar_diagnostico_relacional(db: Session, rede: str, doc_id: str, dados: dict):
    """Sincroniza criação/atualização de IES (diagnostico) com a tabela diagnostico_ies."""
    try:
        from app.models import DiagnosticoIes

        sigla = str(dados.get("ies") or dados.get("sigla") or doc_id).strip()
        if not sigla or rede == "__global__":
            return

        papel = str(dados.get("papel") or "associada").lower().strip()
        is_coord = papel == "coordenadora" or bool(dados.get("is_coordenadora"))

        diag = (
            db.query(DiagnosticoIes)
            .filter(DiagnosticoIes.rede_id == rede, DiagnosticoIes.ies == sigla)
            .first()
        )
        if not diag:
            diag = DiagnosticoIes(
                ies=sigla,
                rede_id=rede,
                papel=papel,
                is_coordenadora=is_coord,
                nome_completo=dados.get("nome_completo"),
                uf=dados.get("uf"),
                municipio=dados.get("municipio"),
            )
            db.add(diag)
        else:
            diag.papel = papel
            diag.is_coordenadora = is_coord
            if dados.get("nome_completo"):
                diag.nome_completo = dados.get("nome_completo")
            if dados.get("uf"):
                diag.uf = dados.get("uf")
            if dados.get("municipio"):
                diag.municipio = dados.get("municipio")
        db.commit()
    except Exception as e:
        logger.error("[legacy_genericos] Erro ao sincronizar DiagnosticoIes relacional: %s", e)


def _remover_diagnostico_relacional(db: Session, rede: str, doc_id: str):
    """Remove registro de DiagnosticoIes relacional."""
    try:
        from app.models import DiagnosticoIes

        db.query(DiagnosticoIes).filter(
            DiagnosticoIes.rede_id == rede,
            (DiagnosticoIes.ies == doc_id) | (DiagnosticoIes.ies.ilike(doc_id)),
        ).delete(synchronize_session=False)
        db.commit()
    except Exception as e:
        logger.error("[legacy_genericos] Erro ao remover DiagnosticoIes relacional: %s", e)


COLECOES_VALIDAS = {
    "acordos_cooperacao",
    "afastamentos",
    "beneficiarios",
    "bolsas",
    "bolsas_cotas",
    "comunicacao",
    "comunicacao_ppgs",
    "config",
    "contrapartidas",
    "convenios",
    "cotutelas_dupla_titulacao",
    "curriculo_internacional",
    "despesas",
    "diagnostico",
    "diagnostico_ies",
    "diagnostico_mobilidade",
    "diagnostico_swot",
    "dimensoes",
    "dimensoes_baseline",
    "documentos",
    "editais_internos",
    "faps",
    "gestores",
    "governanca",
    "governanca_ies",
    "instituicoes",
    "membros",
    "mobilidade",
    "orcamento",
    "painel",
    "painel_config",
    "parceiros_nao_academicos",
    "pedidos",
    "plano_acao_pei",
    "planos",
    "presencas_internacionais",
    "producao_cientifica",
    "producoes_destaque",
    "producoes_impacto_sociedade",
    "projetos",
    "propriedade_intelectual",
    "relatorios",
    "repasses",
    "reunioes",
    "riscos",
    "setor_nao_academico",
    "solicitacoes_comite_gestor",
    "temas",
    "termos",
    "usuarios",
}


COLECOES_MIGRADAS_RELACIONAL = {
    "acordos_cooperacao",
    "acolhimento_iah",
    "afastamentos",
    "bancas_internacionais",
    "beneficiarios",
    "bolsas",
    "bolsas_cotas",
    "comunicacao",
    "comunicacao_ppgs",
    "contrapartidas",
    "convenios",
    "cotutelas_dupla_titulacao",
    "despesas",
    "diagnostico_mobilidade",
    "diagnostico_swot",
    "dimensoes",
    "dimensoes_baseline",
    "documentos",
    "editais_internos",
    "faps",
    "governanca",
    "governanca_ies",
    "mobilidade",
    "orcamento",
    "parceiros_nao_academicos",
    "plano_acao_pei",
    "planos",
    "presencas_internacionais",
    "producao_cientifica",
    "producoes_destaque",
    "producoes_impacto_sociedade",
    "propriedade_intelectual",
    "relatorios",
    "repasses",
    "reunioes",
    "riscos",
    "setor_nao_academico",
    "temas",
    "termos",
}


def _validar_colecao(colecao: str, db: Session) -> None:
    """Valida se a coleção solicitada é suportada pelo sistema ou existe no banco de dados.
    Caso contrário, retorna 404 Not Found (Defeito B-08)."""
    if colecao in COLECOES_VALIDAS:
        return
    existe = db.execute(
        text("SELECT 1 FROM colecoes_documentos WHERE colecao = :c LIMIT 1"),
        {"c": colecao},
    ).fetchone()
    if not existe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Coleção '{colecao}' não encontrada.",
        )


@router.get("/api/{rede}/{colecao}", summary="Lista documentos de uma coleção genérica")
def listar_documentos(
    rede: str,
    colecao: str,
    limite: int = Query(50000, le=100000),
    db: Session = Depends(get_db),
):
    """Retorna documentos de uma coleção semi-estruturada do PostgreSQL (retrocompatibilidade)."""
    _validar_colecao(colecao, db)

    limite_efetivo = min(limite, 500) if colecao == "producao_cientifica" else limite
    rows = db.execute(
        text("""
            SELECT doc_id, dados, atualizado_em FROM colecoes_documentos
            WHERE rede_id = :r AND colecao = :c
            ORDER BY doc_id
            LIMIT :lim
        """),
        {"r": rede, "c": colecao, "lim": limite_efetivo},
    ).fetchall()

    documentos = []
    for r in rows:
        dados = dict(r[1]) if isinstance(r[1], dict) else {}
        if not dados.get("atualizado_em") and r[2] is not None:
            dados["atualizado_em"] = (
                r[2].date().isoformat() if hasattr(r[2], "date") else str(r[2])[:10]
            )
        documentos.append({"id": r[0], "dados": dados})
    return {"rede": rede, "colecao": colecao, "total": len(documentos), "documentos": documentos}


@router.get("/api/{rede}/{colecao}/{doc_id}", summary="Obtém um documento específico por ID")
def obter_documento(
    rede: str,
    colecao: str,
    doc_id: str,
    db: Session = Depends(get_db),
):
    """Recupera um documento individual da coleção semi-estruturada."""
    _validar_colecao(colecao, db)

    row = db.execute(
        text("""
            SELECT doc_id, dados, atualizado_em FROM colecoes_documentos
            WHERE rede_id = :r AND colecao = :c AND doc_id = :id
        """),
        {"r": rede, "c": colecao, "id": doc_id},
    ).fetchone()

    if not row:
        if colecao == "painel" and doc_id == "config":
            rede_row = db.execute(
                text("SELECT nome, config, atualizado_em FROM redes WHERE id = :r"),
                {"r": rede},
            ).fetchone()
            if rede_row:
                r_cfg = rede_row[1] if isinstance(rede_row[1], dict) else {}
                vig = r_cfg.get("vigencia") if isinstance(r_cfg.get("vigencia"), dict) else {}
                dt_at = rede_row[2]
                return {
                    "id": "config",
                    "dados": {
                        "id": "config",
                        "rede_nome": rede_row[0],
                        "periodo_inicio": vig.get("inicio") or "",
                        "periodo_fim": vig.get("fim") or "",
                        "atualizado_em": (
                            dt_at.date().isoformat()
                            if hasattr(dt_at, "date")
                            else str(dt_at)[:10]
                            if dt_at
                            else None
                        ),
                    },
                }
        raise HTTPException(status_code=404, detail=f"Documento '{doc_id}' não encontrado.")

    dados = dict(row[1]) if isinstance(row[1], dict) else {}
    if not dados.get("atualizado_em") and row[2] is not None:
        dados["atualizado_em"] = (
            row[2].date().isoformat() if hasattr(row[2], "date") else str(row[2])[:10]
        )

    return {"id": row[0], "dados": dados}


def _validar_documento_colecao(colecao: str, dados: dict) -> None:
    """Executa validações específicas de domínio para coleções legadas antes de persistir."""
    if colecao == "pedidos":
        try:
            validar_payload_pedido_bolsa(dados)
        except ValueError as e:
            raise HTTPException(status_code=422, detail=str(e))
    elif colecao == "plano_acao_pei":
        try:
            PlanoAcaoPeiCreate.model_validate(dados)
        except ValidationError as e:
            msg = "; ".join(err.get("msg", "").replace("Value error, ", "") for err in e.errors())
            raise HTTPException(status_code=422, detail=msg or "Dados inválidos para o PEI / PDI.")
    elif colecao == "governanca_ies":
        try:
            GovernancaIesCreate.model_validate(dados)
        except ValidationError as e:
            msg = "; ".join(err.get("msg", "").replace("Value error, ", "") for err in e.errors())
            raise HTTPException(
                status_code=422, detail=msg or "Dados inválidos para Infraestrutura da IES."
            )
    elif colecao == "governanca":
        try:
            PlanoGovernancaRedeCreate.model_validate(dados)
        except ValidationError as e:
            msg = "; ".join(err.get("msg", "").replace("Value error, ", "") for err in e.errors())
            raise HTTPException(
                status_code=422,
                detail=msg or "Dados inválidos para o Plano de Governança da Rede.",
            )
    elif colecao == "riscos":
        try:
            RiscoInstitucionalCreate.model_validate(dados)
        except ValidationError as e:
            msg = "; ".join(err.get("msg", "").replace("Value error, ", "") for err in e.errors())
            raise HTTPException(
                status_code=422,
                detail=msg or "Dados inválidos para Risco Institucional.",
            )
    elif colecao == "comunicacao":
        try:
            AcaoComunicacaoLegacyCreate.model_validate(dados)
        except ValidationError as e:
            msg = "; ".join(err.get("msg", "").replace("Value error, ", "") for err in e.errors())
            raise HTTPException(
                status_code=422,
                detail=msg or "Dados inválidos para Ação de Comunicação e Divulgação.",
            )
    elif colecao == "convenios":
        try:
            validado = ConvenioCooperacaoLegacyCreate.model_validate(dados)
            # Persiste os campos derivados do país (continente + flag BRICS transversal)
            if validado.regiao_geografica:
                dados["regiao_geografica"] = validado.regiao_geografica
            else:
                dados.pop("regiao_geografica", None)
            dados["is_brics"] = validado.is_brics
        except ValidationError as e:
            msg = "; ".join(err.get("msg", "").replace("Value error, ", "") for err in e.errors())
            raise HTTPException(
                status_code=422,
                detail=msg or "Dados inválidos para Acordo / Convênio Internacional.",
            )
    elif colecao == "producao_cientifica":
        try:
            ProducaoCientificaLegacyCreate.model_validate(dados)
        except ValidationError as e:
            msg = "; ".join(err.get("msg", "").replace("Value error, ", "") for err in e.errors())
            raise HTTPException(
                status_code=422,
                detail=msg
                or "Dados inválidos para Produção Intelectual em Colaboração Internacional.",
            )
    elif colecao == "planos":
        try:
            PlanoAcaoLegacyCreate.model_validate(dados)
        except ValidationError as e:
            msg = "; ".join(err.get("msg", "").replace("Value error, ", "") for err in e.errors())
            raise HTTPException(
                status_code=422,
                detail=msg or "Dados inválidos para Ação do Plano de Ação.",
            )


@router.post(
    "/api/{rede}/{colecao}",
    status_code=status.HTTP_201_CREATED,
    summary="Cria novo documento na coleção genérica",
)
def criar_documento(
    rede: str,
    colecao: str,
    payload: dict,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Grava um novo documento na coleção semi-estruturada e dispara os hooks registrados."""
    if rede != "__global__" and colecao in COLECOES_MIGRADAS_RELACIONAL:
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail=f"Coleção '{colecao}' migrada para persistência relacional PostgreSQL. Utilize o endpoint dedicado.",
        )
    doc_id = str(payload.get("id") or f"doc_{uuid.uuid4().hex[:12]}")
    depois = dict(payload)
    if "id" not in depois:
        depois["id"] = doc_id

    _validar_documento_colecao(colecao, depois)

    db.execute(
        text("""
            INSERT INTO colecoes_documentos (rede_id, colecao, doc_id, dados, criado_em, atualizado_em)
            VALUES (:r, :c, :id, CAST(:dados AS jsonb), NOW(), NOW())
            ON CONFLICT (rede_id, colecao, doc_id) DO UPDATE SET dados = CAST(:dados AS jsonb), atualizado_em = NOW();
        """),
        {"r": rede, "c": colecao, "id": doc_id, "dados": json.dumps(depois)},
    )
    db.commit()

    if colecao == "temas":
        _sincronizar_tema_relacional(db, rede, doc_id, depois)
    elif colecao == "diagnostico":
        _sincronizar_diagnostico_relacional(db, rede, doc_id, depois)

    from app.core.events import dispatch, dispatch_global

    try:
        if rede and rede != "__global__":
            dispatch(db, rede, colecao, doc_id, None, depois)
        else:
            dispatch_global(db, colecao, doc_id, None, depois)
    except Exception as e:
        logger.error("[legacy_genericos] Erro no dispatch de %s: %s", colecao, e)

    return {"ok": True, "id": doc_id, "dados": depois}


@router.put(
    "/api/{rede}/{colecao}/{doc_id}", summary="Grava ou atualiza documento na coleção genérica"
)
def gravar_documento(
    rede: str,
    colecao: str,
    doc_id: str,
    payload: dict,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Atualiza documento na coleção semi-estruturada e dispara os hooks pós-escrita."""
    if rede != "__global__" and colecao in COLECOES_MIGRADAS_RELACIONAL:
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail=f"Coleção '{colecao}' migrada para persistência relacional PostgreSQL. Utilize o endpoint dedicado.",
        )
    row = db.execute(
        text(
            "SELECT dados FROM colecoes_documentos WHERE rede_id = :r AND colecao = :c AND doc_id = :id"
        ),
        {"r": rede, "c": colecao, "id": doc_id},
    ).fetchone()
    antes = row[0] if row and isinstance(row[0], dict) else {}

    depois = dict(antes)
    for k, v in payload.items():
        if v is None:
            depois.pop(k, None)
        else:
            depois[k] = v
    if "id" not in depois:
        depois["id"] = doc_id

    _validar_documento_colecao(colecao, depois)

    db.execute(
        text("""
            INSERT INTO colecoes_documentos (rede_id, colecao, doc_id, dados, criado_em, atualizado_em)
            VALUES (:r, :c, :id, CAST(:dados AS jsonb), NOW(), NOW())
            ON CONFLICT (rede_id, colecao, doc_id) DO UPDATE SET dados = CAST(:dados AS jsonb), atualizado_em = NOW();
        """),
        {"r": rede, "c": colecao, "id": doc_id, "dados": json.dumps(depois)},
    )
    db.commit()

    if colecao == "temas":
        _sincronizar_tema_relacional(db, rede, doc_id, depois)
    elif colecao == "diagnostico":
        _sincronizar_diagnostico_relacional(db, rede, doc_id, depois)

    from app.core.events import dispatch, dispatch_global

    try:
        if rede and rede != "__global__":
            dispatch(db, rede, colecao, doc_id, antes, depois)
        else:
            dispatch_global(db, colecao, doc_id, antes, depois)
    except Exception as e:
        logger.error("[legacy_genericos] Erro no dispatch de %s: %s", colecao, e)

    return {"ok": True, "id": doc_id, "dados": depois}


@router.delete("/api/{rede}/{colecao}/{doc_id}", summary="Remove documento da coleção genérica")
def excluir_documento(
    rede: str,
    colecao: str,
    doc_id: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    """Remove documento e notifica os hooks da exclusão."""
    row = db.execute(
        text(
            "SELECT dados FROM colecoes_documentos WHERE rede_id = :r AND colecao = :c AND doc_id = :id"
        ),
        {"r": rede, "c": colecao, "id": doc_id},
    ).fetchone()
    antes = row[0] if row and isinstance(row[0], dict) else None

    db.execute(
        text(
            "DELETE FROM colecoes_documentos WHERE rede_id = :r AND colecao = :c AND doc_id = :id"
        ),
        {"r": rede, "c": colecao, "id": doc_id},
    )
    db.commit()

    if colecao == "temas":
        _remover_tema_relacional(db, rede, doc_id)
    elif colecao == "diagnostico":
        _remover_diagnostico_relacional(db, rede, doc_id)

    from app.core.events import dispatch, dispatch_global

    try:
        if rede and rede != "__global__":
            dispatch(db, rede, colecao, doc_id, antes, None)
        else:
            dispatch_global(db, colecao, doc_id, antes, None)
    except Exception as e:
        logger.error("[legacy_genericos] Erro no dispatch de exclusão de %s: %s", colecao, e)

    return {"ok": True, "id": doc_id, "mensagem": f"Documento '{doc_id}' excluído com sucesso."}
