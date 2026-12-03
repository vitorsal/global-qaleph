# -*- coding: utf-8 -*-
"""
auth_service.py — Regras de negócio de autenticação, resolução de papéis e gestão de sessões.
"""

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core import security
from app.core.config import settings
from app.models import Usuario
from app.schemas.auth import (
    DevSimularPapelPayload,
    GoogleAuthPayload,
)
from app.schemas.membros import PAPEIS_VALIDOS


def autenticar_google(payload: GoogleAuthPayload, db: Session) -> dict[str, Any]:
    """
    Autentica o usuário pelo ID Token do Google, atualiza/insere no PostgreSQL
    e resolve sua sessão de trabalho na rede informada.
    """
    id_info = security.verificar_token_google(payload.credential)
    return _concluir_login_federado(
        db=db,
        email=id_info.get("email", ""),
        nome=id_info.get("name"),
        foto=id_info.get("picture"),
        google_id=id_info.get("sub"),
        rede=payload.rede,
    )


def autenticar_microsoft(payload: Any, db: Session) -> dict[str, Any]:
    """Autentica pelo ID Token do Microsoft Entra ID (mesmo fluxo de sessão do Google)."""
    claims = security.verificar_token_microsoft(payload.credential)
    return _concluir_login_federado(
        db=db,
        email=claims["email"],
        nome=claims.get("name"),
        foto=None,
        google_id=None,
        rede=payload.rede,
    )


def _concluir_login_federado(
    *,
    db: Session,
    email: str,
    nome: str | None,
    foto: str | None,
    google_id: str | None,
    rede: str | None,
) -> dict[str, Any]:
    email = (email or "").lower().strip()
    nome = nome or email
    eh_admin_config = email in settings.admin_emails_set

    # Localiza ou cadastra o usuário no banco via SQLAlchemy
    usuario = db.query(Usuario).filter(Usuario.email == email).first()
    agora = datetime.now(UTC)

    if not usuario:
        usuario = Usuario(
            id=uuid.uuid4(),
            google_id=google_id,
            email=email,
            nome=nome,
            foto=foto,
            plataforma=eh_admin_config,
            criado_em=agora,
            atualizado_em=agora,
        )
        db.add(usuario)
    else:
        if google_id:
            usuario.google_id = google_id
        if nome:
            usuario.nome = nome
        if foto:
            usuario.foto = foto
        if eh_admin_config and not usuario.plataforma:
            usuario.plataforma = True
        usuario.atualizado_em = agora

    db.commit()
    db.refresh(usuario)

    is_plat = bool(usuario.plataforma)
    usuario_dict = {
        "id": str(usuario.id),
        "email": usuario.email,
        "nome": usuario.nome,
        "foto": usuario.foto,
        "plataforma": is_plat,
    }
    if is_plat:
        usuario_dict["plataforma_real"] = True

    # Emite JWT assinado
    token_jwt = security.criar_jwt(usuario_dict)

    # Resolve o contexto de membro na rede
    sessao = resolver_sessao_membro(
        email=usuario.email,
        rede=rede,
        is_plataforma=is_plat,
        db=db,
        user_claims=usuario_dict,
    )
    sessao["foto"] = usuario.foto

    return {
        "ok": True,
        "token": token_jwt,
        "usuario": {k: v for k, v in usuario_dict.items() if k != "plataforma_real"},
        "sessao": sessao,
    }


def autenticar_admin(payload: Any, db: Session) -> dict[str, Any]:
    """
    Autentica o acesso administrativo temporário através de usuário e senha
    configurados nas variáveis de ambiente (.env).
    """
    import hmac

    from fastapi import HTTPException, status

    from app.core.config import settings

    usuario_esperado = (settings.ADMIN_USER or "").strip().lower()
    senha_esperada = settings.ADMIN_PASSWORD or ""

    usuario_recebido = (payload.usuario or "").strip().lower()
    senha_recebida = payload.senha or ""

    valido = hmac.compare_digest(
        usuario_recebido.encode("utf-8"), usuario_esperado.encode("utf-8")
    ) and hmac.compare_digest(senha_recebida.encode("utf-8"), senha_esperada.encode("utf-8"))

    if not valido:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuário ou senha administrativa inválidos.",
        )

    agora = datetime.now(UTC)
    email_admin = settings.ADMIN_USER.strip().lower()

    # Localiza ou cadastra o usuário com privilégios de plataforma no banco
    usuario = db.query(Usuario).filter(Usuario.email == email_admin).first()
    if not usuario:
        usuario = Usuario(
            id=uuid.uuid4(),
            email=email_admin,
            nome="Administrador Qaleph",
            plataforma=True,
            criado_em=agora,
            atualizado_em=agora,
        )
        db.add(usuario)
        db.commit()
        db.refresh(usuario)
    else:
        if not usuario.plataforma:
            usuario.plataforma = True
            usuario.atualizado_em = agora
            db.commit()
            db.refresh(usuario)

    usuario_dict = {
        "id": str(usuario.id),
        "email": usuario.email,
        "nome": usuario.nome or "Administrador Qaleph",
        "foto": usuario.foto,
        "plataforma": True,
        "plataforma_real": True,
    }

    # Emite JWT assinado com privilégio de plataforma
    token_jwt = security.criar_jwt(usuario_dict)

    # Determina a rede alvo da sessão
    rede_alvo = payload.rede or settings.CGT_REDE or "demo"

    # Resolve o contexto de membro na rede
    sessao = resolver_sessao_membro(
        email=usuario.email,
        rede=rede_alvo,
        is_plataforma=True,
        db=db,
        user_claims=usuario_dict,
    )
    sessao["foto"] = usuario.foto

    return {
        "ok": True,
        "token": token_jwt,
        "usuario": {k: v for k, v in usuario_dict.items() if k != "plataforma_real"},
        "sessao": sessao,
    }


def simular_papel_dev(
    user: dict[str, Any],
    payload: DevSimularPapelPayload,
    db: Session,
) -> dict[str, Any]:
    """Permite ao Administrador do Sistema testar qualquer um dos 6 papéis da rede em dev."""
    from fastapi import HTTPException

    if not settings.simulacao_dev_ativa:
        raise HTTPException(
            status_code=403,
            detail="Simulação de perfil está disponível apenas em ambiente de desenvolvimento.",
        )

    if not security.usuario_pode_simular_dev(user):
        raise HTTPException(
            status_code=403,
            detail="Apenas o Administrador do Sistema pode alternar perfis de teste.",
        )

    papel_alvo = (payload.papel or "").strip()
    if papel_alvo != "plataforma" and papel_alvo not in PAPEIS_VALIDOS:
        raise HTTPException(status_code=400, detail=f"Papel '{papel_alvo}' inválido.")

    rede_alvo = (payload.rede or settings.CGT_REDE or "demo").strip().lower()
    ies_sim = (payload.ies_origem or "").strip().upper() or None
    tema_sim = (payload.tema_id or "").strip() or None
    if tema_sim:
        from app.services.filtros_service import resolver_tema_id

        tema_sim_uuid = resolver_tema_id(db, rede_alvo, tema_sim, obrigatorio=False)
        if tema_sim_uuid:
            tema_sim = str(tema_sim_uuid)

    if papel_alvo in ("representante_programa", "comite_administrativo") and not ies_sim:
        try:
            row_ies = db.execute(
                text(
                    "SELECT sigla FROM diagnostico_ies WHERE rede_id = :r "
                    "ORDER BY CASE WHEN LOWER(papel) = 'coordenadora' THEN 0 ELSE 1 END, sigla LIMIT 1"
                ),
                {"r": rede_alvo},
            ).fetchone()
            if row_ies and row_ies[0]:
                ies_sim = str(row_ies[0]).strip().upper()
        except Exception:
            pass

    if papel_alvo == "coord_tema" and not tema_sim:
        try:
            row_tema = db.execute(
                text(
                    "SELECT id FROM tema WHERE rede_id = :r ORDER BY numero NULLS LAST, nome LIMIT 1"
                ),
                {"r": rede_alvo},
            ).fetchone()
            if row_tema and row_tema[0]:
                tema_sim = str(row_tema[0]).strip()
        except Exception:
            pass

    email = (user.get("email") or settings.ADMIN_USER).strip().lower()
    nome = user.get("nome") or "Administrador Qaleph"
    uid = str(user.get("sub") or email)

    eh_plat_ativo = papel_alvo == "plataforma"
    claims: dict[str, Any] = {
        "id": uid,
        "email": email,
        "nome": nome,
        "foto": user.get("foto"),
        "plataforma": eh_plat_ativo,
        "plataforma_real": True,
    }
    if not eh_plat_ativo:
        claims["dev_papel_simulado"] = papel_alvo
        if ies_sim:
            claims["dev_ies_simulada"] = ies_sim
        if tema_sim:
            claims["dev_tema_simulado"] = tema_sim

    token_jwt = security.criar_jwt(claims)
    sessao = resolver_sessao_membro(
        email=email,
        rede=rede_alvo,
        is_plataforma=eh_plat_ativo,
        db=db,
        user_claims=claims,
    )
    sessao["foto"] = user.get("foto")

    return {
        "ok": True,
        "token": token_jwt,
        "usuario": {
            "id": uid,
            "email": email,
            "nome": nome,
            "foto": user.get("foto"),
            "plataforma": eh_plat_ativo,
        },
        "sessao": sessao,
    }


def resolver_sessao_membro(
    email: str,
    rede: str | None,
    is_plataforma: bool,
    db: Session,
    user_claims: dict[str, Any] | None = None,
    contexto_ativo: str | None = None,
) -> dict[str, Any]:
    """
    Verifica no banco os vínculos de membros e configurações da rede
    para determinar permissões (papel, coordenação, vigência e contextos multi-papel).
    """
    claims = user_claims or {}
    sim_disponivel = settings.simulacao_dev_ativa and bool(
        is_plataforma or claims.get("plataforma") or claims.get("plataforma_real")
    )
    sim_ativa = security.simulacao_dev_ativa(claims)
    papel_sim = claims.get("dev_papel_simulado") if sim_ativa else None

    if not rede:
        papel_atual = papel_sim or ("plataforma" if is_plataforma else None)
        return {
            "uid": email,
            "email": email,
            "nome": claims.get("nome") or email,
            "foto": None,
            "papel": papel_atual,
            "funcao_rede": papel_atual,
            "ativo": is_plataforma or sim_ativa,
            "plataforma": bool(is_plataforma and not sim_ativa),
            "rede": None,
            "tema_id": claims.get("dev_tema_simulado") if sim_ativa else None,
            "projeto_id": None,
            "ies_origem": claims.get("dev_ies_simulada") if sim_ativa else None,
            "ies_coordenadora": None,
            "contrato_fim": None,
            "coordenadora": False,
            "simulacao_disponivel": sim_disponivel,
            "simulacao_ativa": sim_ativa,
            "papel_real": "plataforma" if sim_disponivel else papel_atual,
            "contexto_id": None,
            "papeis": [papel_atual] if papel_atual else [],
            "contextos": [],
        }

    membro_dados: dict[str, Any] = {}
    rede_config: dict[str, Any] = {}
    doc_id = email
    contexto_id: str | None = None
    papeis: list[str] = []
    contextos: list[dict[str, Any]] = []
    ctx_pedido = str(contexto_ativo or claims.get("contexto_ativo") or "").strip()

    try:
        # 1. Busca todos os vínculos ativos na coleção 'membros' da rede (multi-papel 2.3)
        if not sim_ativa:
            from app.services import membros_repo

            vinculos = membros_repo.listar_contextos(db, rede, email)
            if vinculos:
                escolhido = (
                    next((v for v in vinculos if str(v.id) == ctx_pedido), vinculos[0])
                    if ctx_pedido
                    else vinculos[0]
                )
                membro_dados = membros_repo.para_dict(escolhido)
                doc_id = membro_dados["email"]
                contexto_id = str(escolhido.id)
                papeis = sorted({v.papel for v in vinculos if v.papel})
                contextos = [
                    {
                        "id": str(v.id),
                        "papel": v.papel,
                        "funcao_rede": v.funcao_rede,
                        "ies_origem": v.ies_origem,
                        "tema_id": str(v.tema_id) if v.tema_id else None,
                        "projeto_id": v.projeto_id,
                    }
                    for v in vinculos
                ]
            else:
                membro_dados = membros_repo.obter_dict(db, rede, email) or {}
                if membro_dados:
                    doc_id = membro_dados["email"]

        # 2. Busca IES coordenadora da rede
        rede_row = db.execute(
            text("SELECT ies_coordenadora FROM redes WHERE id = :r"), {"r": rede}
        ).fetchone()
        if rede_row and rede_row[0]:
            rede_config = {"ies_coordenadora": rede_row[0]}

    except Exception:
        # Fallback de tolerância para banco ainda não populado
        pass

    ies_coordenadora = rede_config.get("ies_coordenadora")

    if sim_ativa:
        ies_origem = claims.get("dev_ies_simulada") or ies_coordenadora
        tema_id = claims.get("dev_tema_simulado")
        papel = papel_sim
        funcao_rede = papel_sim
        ativo = True
        nome = claims.get("nome") or email
        plataforma_efetiva = False
        papeis = [papel_sim] if papel_sim else []
    else:
        ies_origem = membro_dados.get("ies_origem")
        tema_id = membro_dados.get("tema_id")
        papel = (
            membro_dados.get("papel") if membro_dados else ("plataforma" if is_plataforma else None)
        )
        funcao_rede = membro_dados.get("funcao_rede") if membro_dados else papel
        ativo = membro_dados.get("ativo", True) if membro_dados else is_plataforma
        nome = membro_dados.get("nome") or claims.get("nome") or email
        plataforma_efetiva = is_plataforma
        if not papeis and papel and ativo:
            papeis = [papel]

    return {
        "uid": doc_id,
        "email": email,
        "nome": nome,
        "foto": None,
        "plataforma": plataforma_efetiva,
        "papel": papel,
        "funcao_rede": funcao_rede,
        "tema_id": tema_id,
        "projeto_id": membro_dados.get("projeto_id"),
        "ies_origem": ies_origem,
        "ies_coordenadora": ies_coordenadora,
        "contrato_fim": rede_config.get("contrato_fim"),
        "coordenadora": bool(ies_origem and ies_coordenadora and ies_origem == ies_coordenadora),
        "ativo": bool(ativo),
        "rede": rede,
        "simulacao_disponivel": sim_disponivel,
        "simulacao_ativa": sim_ativa,
        "papel_real": "plataforma" if sim_disponivel else papel,
        "contexto_id": contexto_id,
        "papeis": papeis,
        "contextos": contextos,
    }


def obter_perfil_atual(user: dict[str, Any], rede: str | None, db: Session) -> dict[str, Any]:
    """Retorna os dados cadastrais e a sessão resolvida para a rede corrente."""
    sessao = resolver_sessao_membro(
        email=user["email"],
        rede=rede,
        is_plataforma=security.usuario_eh_plataforma(user),
        db=db,
        user_claims=user,
    )
    sessao["foto"] = user.get("foto")
    return {
        "ok": True,
        "usuario": user,
        "sessao": sessao,
    }


def listar_minhas_redes(user: dict[str, Any], db: Session) -> dict[str, Any]:
    """Retorna a lista de redes das quais o usuário participa."""
    email = user["email"]
    is_plataforma = bool(user.get("plataforma", False))

    try:
        if is_plataforma:
            rows = db.execute(text("SELECT id, nome FROM redes WHERE ativa = TRUE")).fetchall()
            return {
                "plataforma": True,
                "redes": [
                    {"id": r[0], "slug": r[0], "nome": r[1], "papel": "plataforma"} for r in rows
                ],
            }

        rows = db.execute(
            text("""
                SELECT m.rede_id, r.nome, m.papel
                FROM membros_rede m
                JOIN redes r ON r.id = m.rede_id
                WHERE m.email = LOWER(:email) AND m.ativo = TRUE
                ORDER BY m.rede_id
            """),
            {"email": email},
        ).fetchall()

        return {
            "plataforma": False,
            "redes": [{"id": r[0], "slug": r[0], "nome": r[1], "papel": r[2]} for r in rows],
        }

    except Exception:
        # Fallback de desenvolvimento caso as tabelas ainda não existam no host
        return {
            "plataforma": is_plataforma,
            "redes": [
                {
                    "id": "demo",
                    "slug": "demo",
                    "nome": "Rede Piloto",
                    "papel": "comite_administrativo" if not is_plataforma else "plataforma",
                }
            ],
        }
