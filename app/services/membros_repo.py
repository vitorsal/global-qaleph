# -*- coding: utf-8 -*-
"""
membros_repo.py — Acesso à tabela `membros_rede` (vínculo de acesso usuário × rede).

Expõe os membros no mesmo formato de dicionário que o legado JSONB usava
(`id` = e-mail, datas em ISO, `historico` como lista), para que as regras de
negócio, os hooks e o frontend continuem lendo os mesmos campos.
"""

import uuid
from datetime import UTC, date, datetime
from typing import Any

from sqlalchemy.orm import Session

from app.models.acesso import MembroRede


_CAMPOS_TEXTO = (
    "nome",
    "papel",
    "funcao_rede",
    "cargo",
    "ies_origem",
    "tema_id",
    "projeto_id",
    "ppg",
    "lattes",
    "orcid",
    "cpf_hash",
    "cpf_ultimos2",
    "motivo_saida",
    "status",
    "cadastrado_por",
    "desativado_por",
    "suspenso_por",
)
_CAMPOS_DATA = ("documento_prazo", "data_inicio", "data_fim")


def _norm_rede(rede: str) -> str:
    return (rede or "").strip().lower()


def _norm_email(email: str) -> str:
    return (email or "").strip().lower()


def _para_data(v: Any) -> date | None:
    if v is None or v == "":
        return None
    if isinstance(v, datetime):
        return v.date()
    if isinstance(v, date):
        return v
    try:
        return date.fromisoformat(str(v).strip()[:10])
    except ValueError:
        return None


def _para_datahora(v: Any) -> datetime | None:
    if v is None or v == "":
        return None
    if isinstance(v, datetime):
        return v
    try:
        return datetime.fromisoformat(str(v).strip())
    except ValueError:
        return None


def para_dict(m: MembroRede) -> dict[str, Any]:
    """Serializa no formato que o restante do sistema espera (legado-compatível)."""
    out: dict[str, Any] = {
        "id": m.email,
        "uid": m.email,
        "email": m.email,
        "vinculo_id": str(m.id),
    }
    for c in _CAMPOS_TEXTO:
        v = getattr(m, c)
        out[c] = str(v) if c == "tema_id" and v is not None else v
    for c in _CAMPOS_DATA:
        v = getattr(m, c)
        out[c] = v.isoformat() if v else None
    out["documento"] = m.documento
    out["ativo"] = bool(m.ativo)
    out["historico"] = list(m.historico or [])
    out["suspenso_em"] = m.suspenso_em.isoformat() if m.suspenso_em else None
    out["cadastrado_em"] = m.cadastrado_em.isoformat() if m.cadastrado_em else None
    out["atualizado_em"] = m.atualizado_em.date().isoformat() if m.atualizado_em else None
    return out


def obter(db: Session, rede: str, email: str) -> MembroRede | None:
    return (
        db.query(MembroRede)
        .filter(MembroRede.rede_id == _norm_rede(rede), MembroRede.email == _norm_email(email))
        .order_by(MembroRede.criado_em.asc(), MembroRede.id.asc())
        .first()
    )


def obter_por_id(db: Session, rede: str, vinculo_id: Any) -> MembroRede | None:
    """Recupera um vínculo específico de `membros_rede` pelo seu UUID."""
    try:
        vid = uuid.UUID(str(vinculo_id))
    except (ValueError, TypeError):
        return None
    return (
        db.query(MembroRede)
        .filter(MembroRede.rede_id == _norm_rede(rede), MembroRede.id == vid)
        .first()
    )


def obter_dict_por_id(db: Session, rede: str, vinculo_id: Any) -> dict[str, Any] | None:
    m = obter_por_id(db, rede, vinculo_id)
    return para_dict(m) if m else None


def listar_contextos(db: Session, rede: str, email: str) -> list[MembroRede]:
    """Todos os vínculos ativos (perfis acumulados) de um e-mail na rede, do mais antigo ao mais novo."""
    return (
        db.query(MembroRede)
        .filter(
            MembroRede.rede_id == _norm_rede(rede),
            MembroRede.email == _norm_email(email),
            MembroRede.ativo.isnot(False),
        )
        .order_by(MembroRede.criado_em.asc(), MembroRede.id.asc())
        .all()
    )


def obter_dict(db: Session, rede: str, email: str) -> dict[str, Any] | None:
    m = obter(db, rede, email)
    return para_dict(m) if m else None


def listar(
    db: Session,
    rede: str | None = None,
    *,
    email: str | None = None,
    somente_ativos: bool = False,
    papel: str | None = None,
) -> list[MembroRede]:
    q = db.query(MembroRede)
    if rede is not None:
        q = q.filter(MembroRede.rede_id == _norm_rede(rede))
    if email is not None:
        q = q.filter(MembroRede.email == _norm_email(email))
    if somente_ativos:
        q = q.filter(MembroRede.ativo.is_(True))
    if papel is not None:
        q = q.filter(MembroRede.papel == papel)
    return q.order_by(MembroRede.email).all()


def listar_dicts(db: Session, rede: str | None = None, **filtros: Any) -> list[dict[str, Any]]:
    return [para_dict(m) for m in listar(db, rede, **filtros)]


def salvar(db: Session, rede: str, dados: dict[str, Any], *, commit: bool = True) -> MembroRede:
    """Cria ou substitui o vínculo identificado por (rede, e-mail) a partir de um dict."""
    rede_n = _norm_rede(rede)
    email = _norm_email(dados.get("email") or dados.get("id") or "")
    if not email:
        raise ValueError("Membro sem e-mail.")
    vinculo_id = dados.get("vinculo_id")
    m = obter_por_id(db, rede_n, vinculo_id) if vinculo_id else None
    if m is None and not vinculo_id:
        m = obter(db, rede_n, email)
    if m is None:
        m = MembroRede(rede_id=rede_n, email=email)
        db.add(m)
    for c in _CAMPOS_TEXTO:
        if c in dados:
            v = dados.get(c)
            if c == "tema_id":
                from app.services.filtros_service import resolver_tema_id

                setattr(m, c, resolver_tema_id(db, rede_n, v, obrigatorio=False) if v else None)
            else:
                setattr(m, c, (str(v).strip() or None) if v is not None else None)
    for c in _CAMPOS_DATA:
        if c in dados:
            setattr(m, c, _para_data(dados.get(c)))
    if "documento" in dados:
        m.documento = dados.get("documento") or None
    if "ativo" in dados:
        m.ativo = dados.get("ativo") is not False
    if "historico" in dados:
        m.historico = list(dados.get("historico") or [])
    if "suspenso_em" in dados:
        m.suspenso_em = _para_datahora(dados.get("suspenso_em"))
    if "cadastrado_em" in dados:
        m.cadastrado_em = _para_datahora(dados.get("cadastrado_em")) or datetime.now(UTC)
    m.atualizado_em = datetime.now(UTC)
    if commit:
        db.commit()
    else:
        db.flush()
    return m


def papel_ativo(db: Session, rede: str, email: str) -> str | None:
    """Papel do membro se o vínculo existir e estiver ativo; senão None."""
    m = obter(db, rede, email)
    if m is None or not m.ativo:
        return None
    return m.papel


__all__ = [
    "para_dict",
    "obter",
    "obter_por_id",
    "obter_dict",
    "obter_dict_por_id",
    "listar_contextos",
    "listar",
    "listar_dicts",
    "salvar",
    "papel_ativo",
]
