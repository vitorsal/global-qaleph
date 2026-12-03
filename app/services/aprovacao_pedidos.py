"""Regras de decisão (aprovar/rejeitar) de pedidos.

- Quem decide (3.3 B.4 e 4.2 A.3): Comitê Administrativo, Comitê Gestor e Plataforma; o
  Coordenador de Tema decide apenas indicações de bolsa cuja cota esteja alocada no seu
  Tema (ou em Projeto do seu Tema).
- Segregação de funções (2.3 e 4.1 A.1): o decisor não pode ser o solicitante, o
  beneficiário nem parente (até o 3º grau, inclusive cônjuge/companheiro) de qualquer deles.
"""

from __future__ import annotations

import uuid
from typing import TYPE_CHECKING, Any

from fastapi import HTTPException
from sqlalchemy import or_

from app.core.security import papeis_do_contexto, valores_escopo_do_papel


if TYPE_CHECKING:
    from sqlalchemy.orm import Session


# Seções 2.3 / 4.2 A.3: alçada plena restrita ao Comitê Administrativo (Comitê Gestor não decide).
PAPEIS_DECISORES_PLENOS = ("comite_administrativo", "plataforma")
RUBRICAS_BOLSA = {"bolsas", "bolsa"}


def _norm(v: Any) -> str:
    return str(v or "").strip().lower()


def _get(pedido: Any, chave: str) -> Any:
    if pedido is None:
        return None
    v = pedido.get(chave) if isinstance(pedido, dict) else getattr(pedido, chave, None)
    if v not in (None, ""):
        return v
    extras = (
        pedido.get("dados_extras")
        if isinstance(pedido, dict)
        else getattr(pedido, "dados_extras", None)
    )
    return extras.get(chave) if isinstance(extras, dict) else None


def _mesclar(atual: Any, dados: dict[str, Any]) -> dict[str, Any]:
    chaves = (
        "rubrica",
        "tema_id",
        "projeto_id",
        "tema",
        "ies",
        "nivel",
        "solicitante_email",
        "solicitante_uid",
        "beneficiario_email",
        "criadoPor",
        "criado_por",
    )
    out = {k: _get(atual, k) for k in chaves}
    for k in chaves:
        if dados.get(k) not in (None, ""):
            out[k] = dados[k]
    return out


def _uuid_ou_none(v: Any):
    try:
        return uuid.UUID(str(v))
    except (ValueError, TypeError):
        return None


def _cota_em_tema_ou_projeto_do_coord(
    db: Session, rede: str, ped: dict[str, Any], tema_coord: str | None
) -> bool:
    """A indicação de bolsa tem cota alocada em Tema/Projeto sob o Tema do coordenador?"""
    from app.models.onda0_entidades import BolsaCota
    from app.models.rede import Projeto, Tema

    tid = _uuid_ou_none(tema_coord)
    if tid is None:
        return False
    tema_pedido = _uuid_ou_none(ped.get("tema_id"))
    projeto_id = str(ped.get("projeto_id") or "").strip() or None
    if tema_pedido is None and projeto_id:
        proj = db.query(Projeto).filter(Projeto.id == projeto_id).first()
        tema_pedido = getattr(proj, "tema_id", None)
    if tema_pedido != tid:
        return False
    tema_obj = db.query(Tema).filter(Tema.id == tid).first()
    nome_tema = getattr(tema_obj, "nome", None)
    filtros = [BolsaCota.alocacao_instancia == "tema"]
    if nome_tema:
        filtros[0] = (BolsaCota.alocacao_instancia == "tema") & (
            BolsaCota.alocacao_tema == nome_tema
        )
    if projeto_id:
        filtros.append(
            (BolsaCota.alocacao_instancia == "projeto")
            & (BolsaCota.alocacao_projeto_id == projeto_id)
        )
    existe = db.query(BolsaCota.id).filter(BolsaCota.rede_id == rede).filter(or_(*filtros)).first()
    return existe is not None


def _parentes_ate_3_grau(
    db: Session, rede: str, email_decisor: str, envolvidos: set[str]
) -> str | None:
    from app.models.acesso import VinculoParentesco as V

    if not email_decisor or not envolvidos:
        return None
    row = (
        db.query(V)
        .filter(V.rede_id == rede, V.grau <= 3)
        .filter(
            or_(
                (V.email_a == email_decisor) & V.email_b.in_(envolvidos),
                (V.email_b == email_decisor) & V.email_a.in_(envolvidos),
            )
        )
        .first()
    )
    if not row:
        return None
    return row.email_b if row.email_a == email_decisor else row.email_a


def validar_decisao_pedido(
    db: Session,
    rede: str,
    ctx: dict[str, Any],
    user: dict[str, Any],
    dados: dict[str, Any],
    atual: Any = None,
) -> None:
    """Levanta 403 se o usuário não puder decidir o pedido ou violar a segregação de funções."""
    papeis = papeis_do_contexto(ctx)
    ped = _mesclar(atual, dados)

    if not ctx.get("plataforma") and not (papeis & set(PAPEIS_DECISORES_PLENOS)):
        temas_coord = valores_escopo_do_papel(ctx, "coord_tema", "tema_id")
        permitido = (
            "coord_tema" in papeis
            and _norm(ped.get("rubrica")) in RUBRICAS_BOLSA
            and any(_cota_em_tema_ou_projeto_do_coord(db, rede, ped, t) for t in temas_coord)
        )
        if not permitido:
            raise HTTPException(
                status_code=403,
                detail=(
                    "Apenas o Comitê Administrativo pode aprovar/rejeitar pedidos; "
                    "o Coordenador de Tema decide somente indicações de bolsa com cota alocada no seu "
                    "Tema ou Projeto."
                ),
            )

    email_decisor = _norm(ctx.get("email") or user.get("email"))
    uid_decisor = _norm(ctx.get("usuario_id") or user.get("uid") or user.get("sub"))
    envolvidos = {
        _norm(ped.get(k))
        for k in ("solicitante_email", "beneficiario_email", "criadoPor", "criado_por")
        if _norm(ped.get(k))
    }
    if (email_decisor and email_decisor in envolvidos) or (
        uid_decisor and uid_decisor == _norm(ped.get("solicitante_uid"))
    ):
        raise HTTPException(
            status_code=403,
            detail="Segregação de funções: quem solicita ou é beneficiário do pedido não pode decidi-lo.",
        )
    parente = _parentes_ate_3_grau(db, rede, email_decisor, envolvidos)
    if parente:
        raise HTTPException(
            status_code=403,
            detail="Segregação de funções: decisor com parentesco até o 3º grau com solicitante/beneficiário.",
        )
