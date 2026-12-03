# -*- coding: utf-8 -*-
"""
colecoes_relacionais.py — Router relacional unificado para as entidades da Onda 0.
Rotas genéricas (listar/obter/criar/atualizar/excluir) sobre tabelas PostgreSQL tipadas;
a lógica fica em `app.services.colecoes_relacionais_service`.
"""

from typing import Any

from fastapi import APIRouter, Body, Depends, Request, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import exigir_membro_da_rede, obter_usuario_logado
from app.services import colecoes_relacionais_service as svc


router = APIRouter(prefix="/api", tags=["Coleções Relacionais (Onda 0)"])


def _registrar_rotas_colecao(colecao_nome: str) -> None:
    """Registra rotas explícitas por coleção relacional."""
    dep_escrita = (
        obter_usuario_logado
        if colecao_nome in svc.COLECOES_SO_PLATAFORMA
        else exigir_membro_da_rede
    )

    @router.get(f"/{{rede}}/{colecao_nome}")
    def _listar(
        rede: str,
        request: Request,
        user: dict = Depends(obter_usuario_logado),
        db: Session = Depends(get_db),
    ):
        return svc.listar_relacional(
            rede=rede, colecao=colecao_nome, query_params=request.query_params, user=user, db=db
        )

    @router.get(f"/{{rede}}/{colecao_nome}/{{doc_id}}")
    def _obter(
        rede: str,
        doc_id: str,
        user: dict = Depends(obter_usuario_logado),
        db: Session = Depends(get_db),
    ):
        return svc.obter_relacional(
            rede=rede, colecao=colecao_nome, doc_id=doc_id, user=user, db=db
        )

    @router.post(f"/{{rede}}/{colecao_nome}", status_code=status.HTTP_201_CREATED)
    def _criar(
        rede: str,
        dados: dict[str, Any] = Body(...),
        user: dict = Depends(dep_escrita),
        db: Session = Depends(get_db),
    ):
        return svc.criar_relacional(rede=rede, colecao=colecao_nome, dados=dados, user=user, db=db)

    @router.put(f"/{{rede}}/{colecao_nome}/{{doc_id}}")
    def _atualizar(
        rede: str,
        doc_id: str,
        dados: dict[str, Any] = Body(...),
        user: dict = Depends(dep_escrita),
        db: Session = Depends(get_db),
    ):
        return svc.atualizar_relacional(
            rede=rede, colecao=colecao_nome, doc_id=doc_id, dados=dados, user=user, db=db
        )

    @router.delete(f"/{{rede}}/{colecao_nome}/{{doc_id}}")
    def _excluir(
        rede: str,
        doc_id: str,
        user: dict = Depends(dep_escrita),
        db: Session = Depends(get_db),
    ):
        return svc.excluir_relacional(
            rede=rede, colecao=colecao_nome, doc_id=doc_id, user=user, db=db
        )


for _colecao_relacional in svc.MODELOS_RELACIONAIS:
    _registrar_rotas_colecao(_colecao_relacional)
