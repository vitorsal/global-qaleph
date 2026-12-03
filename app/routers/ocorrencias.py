"""Formulário 9.12 — Ocorrências, Afastamento Extraordinário e Interrupção/Desistência."""

from typing import Any

from fastapi import APIRouter, Body, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import obter_usuario_logado, verificar_papeis
from app.models.ocorrencia import OcorrenciaBolsa
from app.services import ocorrencias_service


router = APIRouter(prefix="/api/ocorrencias", tags=["Ocorrências (Formulário 9.12)"])

PAPEIS = (
    "comite_administrativo",
    "comite_gestor",
    "coord_tema",
    "representante_programa",
    "beneficiario",
)


@router.post("/{rede}", status_code=status.HTTP_201_CREATED, summary="Registra ocorrência (9.12)")
def registrar(
    rede: str,
    payload: dict[str, Any] = Body(...),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    ctx = verificar_papeis(db, user, rede, PAPEIS)
    oc = ocorrencias_service.registrar_ocorrencia(db, rede, payload, user, ctx)
    return ocorrencias_service.serializar(oc)


@router.get("/{rede}", summary="Lista ocorrências da rede (ou de um vínculo)")
def listar(
    rede: str,
    vinculo_id: str | None = None,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    ctx = verificar_papeis(db, user, rede, PAPEIS)
    q = db.query(OcorrenciaBolsa).filter(OcorrenciaBolsa.rede_id == rede)
    if vinculo_id:
        q = q.filter(OcorrenciaBolsa.vinculo_id == vinculo_id)
    if ctx.get("papel") == "beneficiario":
        q = q.filter(OcorrenciaBolsa.criado_por == user.get("email"))
    return [ocorrencias_service.serializar(o) for o in q.order_by(OcorrenciaBolsa.criado_em.desc()).all()]
