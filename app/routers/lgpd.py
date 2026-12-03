# -*- coding: utf-8 -*-
"""
lgpd.py — Router para direitos do titular (portabilidade e eliminação, LGPD art. 18 / SEG-001).
"""

from datetime import UTC, date, datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.core import contexto_auditoria
from app.core.database import get_db
from app.core.security import exigir_papeis
from app.models import AuditoriaAcessoDados, BeneficiarioRede


router = APIRouter(prefix="/api/lgpd", tags=["LGPD e Privacidade"])


def _registrar_evento_lgpd(
    db: Session,
    rede_id: str,
    beneficiario_id: UUID,
    operacao: str,
    user: dict,
    request: Request,
) -> None:
    uid = user.get("uid") or user.get("id")
    uid_uuid = None
    if uid:
        try:
            uid_uuid = UUID(str(uid))
        except ValueError:
            uid_uuid = None
    db.add(
        AuditoriaAcessoDados(
            usuario_id=uid_uuid,
            tabela="beneficiarios",
            registro_id=str(beneficiario_id),
            operacao=operacao,
            rede_id=rede_id,
            papel=contexto_auditoria.obter().get("papel"),
            ip=request.client.host if request.client else None,
            ocorrido_em=datetime.now(UTC),
        )
    )


@router.get(
    "/{rede_id}/beneficiarios/{beneficiario_id}/portabilidade",
    summary="Exporta dados pessoais do beneficiário em formato estruturado (LGPD art. 18, V)",
)
def portabilidade_beneficiario(
    rede_id: str,
    beneficiario_id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    user: dict = Depends(exigir_papeis("comite_gestor", "comite_administrativo")),
):
    b = (
        db.query(BeneficiarioRede)
        .filter(BeneficiarioRede.id == beneficiario_id, BeneficiarioRede.rede_id == rede_id)
        .first()
    )
    if not b:
        raise HTTPException(status_code=404, detail="Beneficiário não encontrado nesta rede.")

    _registrar_evento_lgpd(db, rede_id, beneficiario_id, "PORTAB", user, request)
    db.commit()

    return {
        "id": str(b.id),
        "rede_id": b.rede_id,
        "nome": b.nome,
        "vinculo": b.vinculo,
        "ies": b.ies,
        "ppg": b.ppg,
        "genero": b.genero,
        "pcd": b.pcd,
        "faixa_socioeconomica": b.faixa_socioeconomica,
        "cpf_hash": b.cpf_hash,
        "base_legal_tratamento": getattr(b, "base_legal_tratamento", None),
        "finalidade_tratamento": getattr(b, "finalidade_tratamento", None),
        "data_consentimento": (
            b.data_consentimento.isoformat() if getattr(b, "data_consentimento", None) else None
        ),
        "data_expurgo_prevista": (
            b.data_expurgo_prevista.isoformat()
            if getattr(b, "data_expurgo_prevista", None)
            else None
        ),
        "exportado_em": datetime.now(UTC).isoformat(),
    }


@router.delete(
    "/{rede_id}/beneficiarios/{beneficiario_id}/eliminacao",
    summary="Anonimiza/elimina dados pessoais do beneficiário (LGPD art. 18, VI)",
)
def eliminar_dados_beneficiario(
    rede_id: str,
    beneficiario_id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    user: dict = Depends(exigir_papeis("comite_gestor", "comite_administrativo")),
):
    b = (
        db.query(BeneficiarioRede)
        .filter(BeneficiarioRede.id == beneficiario_id, BeneficiarioRede.rede_id == rede_id)
        .first()
    )
    if not b:
        raise HTTPException(status_code=404, detail="Beneficiário não encontrado nesta rede.")

    b.nome = "TITULAR_ELIMINADO_LGPD"
    b.cpf_hash = None
    b.genero = None
    b.pcd = "nao_declarado"
    b.faixa_socioeconomica = None
    for campo_opc in (
        "email",
        "passaporte",
        "endereco_brasil",
        "cep_brasil",
        "cidade_brasil",
        "uf_brasil",
        "endereco_exterior",
        "endereco_profissional",
        "telefone",
        "banco",
        "agencia",
        "conta",
        "tipo_conta_bancaria",
        "procurador_nome",
        "procurador_documento",
        "data_nascimento",
        "raca_cor",
    ):
        if hasattr(b, campo_opc):
            setattr(b, campo_opc, None)
    if hasattr(b, "data_expurgo_prevista"):
        b.data_expurgo_prevista = date.today()

    _registrar_evento_lgpd(db, rede_id, beneficiario_id, "DELETE", user, request)
    db.commit()

    return {
        "ok": True,
        "id": str(b.id),
        "rede_id": rede_id,
        "mensagem": "Dados pessoais do titular eliminados/anonimizados em conformidade com a LGPD.",
    }
