# -*- coding: utf-8 -*-
"""
auth_service.py — Regras de negócio de autenticação, resolução de papéis e gestão de sessões.
"""

import uuid
from datetime import datetime, timezone
from typing import Optional, Dict, Any, List
from sqlalchemy import text
from sqlalchemy.orm import Session

from automacao.core import security
from automacao.models import Usuario
from automacao.schemas.auth import (
    GoogleAuthPayload,
    UsuarioResponse,
    SessaoMembroResponse,
    AuthLoginResponse,
    AuthMeResponse,
    MinhasRedesResponse,
    RedeItem,
)


def autenticar_google(payload: GoogleAuthPayload, db: Session) -> Dict[str, Any]:
    """
    Autentica o usuário pelo ID Token do Google, atualiza/insere no PostgreSQL
    e resolve sua sessão de trabalho na rede informada.
    """
    id_info = security.verificar_token_google(payload.credential)
    
    email = id_info.get("email", "").lower().strip()
    google_id = id_info.get("sub")
    nome = id_info.get("name") or email
    foto = id_info.get("picture")

    # Localiza ou cadastra o usuário no banco via SQLAlchemy
    usuario = db.query(Usuario).filter(Usuario.email == email).first()
    agora = datetime.now(timezone.utc)

    if not usuario:
        usuario = Usuario(
            id=uuid.uuid4(),
            google_id=google_id,
            email=email,
            nome=nome,
            foto=foto,
            plataforma=False,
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
        usuario.atualizado_em = agora

    db.commit()
    db.refresh(usuario)

    usuario_dict = {
        "id": str(usuario.id),
        "email": usuario.email,
        "nome": usuario.nome,
        "foto": usuario.foto,
        "plataforma": bool(usuario.plataforma),
    }

    # Emite JWT assinado
    token_jwt = security.criar_jwt(usuario_dict)

    # Resolve o contexto de membro na rede
    sessao = resolver_sessao_membro(
        email=usuario.email,
        rede=payload.rede,
        is_plataforma=bool(usuario.plataforma),
        db=db,
    )
    sessao["foto"] = usuario.foto

    return {
        "ok": True,
        "token": token_jwt,
        "usuario": usuario_dict,
        "sessao": sessao,
    }


def autenticar_admin(payload: Any, db: Session) -> Dict[str, Any]:
    """
    Autentica o acesso administrativo temporário através de usuário e senha
    configurados nas variáveis de ambiente (.env).
    """
    import hmac
    from fastapi import HTTPException, status
    from automacao.core.config import settings

    usuario_esperado = (settings.ADMIN_USER or "").strip().lower()
    senha_esperada = settings.ADMIN_PASSWORD or ""

    usuario_recebido = (payload.usuario or "").strip().lower()
    senha_recebida = payload.senha or ""

    valido = (
        hmac.compare_digest(usuario_recebido.encode("utf-8"), usuario_esperado.encode("utf-8"))
        and hmac.compare_digest(senha_recebida.encode("utf-8"), senha_esperada.encode("utf-8"))
    )

    if not valido:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuário ou senha administrativa inválidos.",
        )

    agora = datetime.now(timezone.utc)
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
    )
    sessao["foto"] = usuario.foto

    return {
        "ok": True,
        "token": token_jwt,
        "usuario": usuario_dict,
        "sessao": sessao,
    }


def resolver_sessao_membro(
    email: str,
    rede: Optional[str],
    is_plataforma: bool,
    db: Session,
) -> Dict[str, Any]:
    """
    Verifica no banco os vínculos de membros e configurações da rede
    para determinar permissões (papel, coordenação, vigência).
    """
    if not rede:
        return {
            "uid": email,
            "email": email,
            "nome": email,
            "foto": None,
            "papel": "plataforma" if is_plataforma else None,
            "ativo": is_plataforma,
            "plataforma": is_plataforma,
            "rede": None,
            "tema_id": None,
            "projeto_id": None,
            "ies_origem": None,
            "ies_coordenadora": None,
            "contrato_fim": None,
            "coordenadora": False,
        }

    membro_dados: Dict[str, Any] = {}
    rede_config: Dict[str, Any] = {}
    doc_id = email

    try:
        # 1. Busca vínculo na coleção 'membros' da rede
        membro_row = db.execute(
            text("""
                SELECT doc_id, dados FROM colecoes_documentos
                WHERE rede_id = :r AND colecao = 'membros' 
                AND (LOWER(dados->>'email') = LOWER(:email) OR doc_id = :email)
                LIMIT 1
            """),
            {"r": rede, "email": email}
        ).fetchone()

        if membro_row:
            doc_id = membro_row[0]
            membro_dados = membro_row[1] if isinstance(membro_row[1], dict) else {}

        # 2. Busca configuração da rede para dados de coordenação e vigência
        rede_row = db.execute(
            text("SELECT config FROM redes WHERE id = :r"),
            {"r": rede}
        ).fetchone()
        if rede_row and rede_row[0]:
            rede_config = rede_row[0] if isinstance(rede_row[0], dict) else {}

    except Exception:
        # Fallback de tolerância para banco ainda não populado
        pass

    ies_origem = membro_dados.get("ies_origem")
    ies_coordenadora = rede_config.get("ies_coordenadora")

    papel = membro_dados.get("papel") if membro_dados else ("plataforma" if is_plataforma else None)
    ativo = membro_dados.get("ativo", True) if membro_dados else is_plataforma
    nome = membro_dados.get("nome") or email

    return {
        "uid": doc_id,
        "email": email,
        "nome": nome,
        "foto": None,
        "plataforma": is_plataforma,
        "papel": papel,
        "tema_id": membro_dados.get("tema_id"),
        "projeto_id": membro_dados.get("projeto_id"),
        "ies_origem": ies_origem,
        "ies_coordenadora": ies_coordenadora,
        "contrato_fim": rede_config.get("contrato_fim"),
        "coordenadora": bool(ies_origem and ies_coordenadora and ies_origem == ies_coordenadora),
        "ativo": bool(ativo),
        "rede": rede,
    }


def obter_perfil_atual(user: Dict[str, Any], rede: Optional[str], db: Session) -> Dict[str, Any]:
    """Retorna os dados cadastrais e a sessão resolvida para a rede corrente."""
    sessao = resolver_sessao_membro(
        email=user["email"],
        rede=rede,
        is_plataforma=bool(user.get("plataforma", False)),
        db=db,
    )
    sessao["foto"] = user.get("foto")
    return {
        "ok": True,
        "usuario": user,
        "sessao": sessao,
    }


def listar_minhas_redes(user: Dict[str, Any], db: Session) -> Dict[str, Any]:
    """Retorna a lista de redes das quais o usuário participa."""
    email = user["email"]
    is_plataforma = bool(user.get("plataforma", False))

    try:
        if is_plataforma:
            rows = db.execute(text("SELECT id, nome FROM redes WHERE ativa = TRUE")).fetchall()
            return {
                "plataforma": True,
                "redes": [{"id": r[0], "slug": r[0], "nome": r[1], "papel": "plataforma"} for r in rows]
            }

        rows = db.execute(
            text("""
                SELECT c.rede_id, r.nome, c.dados->>'papel'
                FROM colecoes_documentos c
                JOIN redes r ON r.id = c.rede_id
                WHERE c.colecao = 'membros' 
                  AND (LOWER(c.dados->>'email') = LOWER(:email) OR c.doc_id = :email)
                  AND COALESCE((c.dados->>'ativo')::boolean, TRUE) = TRUE
            """),
            {"email": email}
        ).fetchall()

        return {
            "plataforma": False,
            "redes": [{"id": r[0], "slug": r[0], "nome": r[1], "papel": r[2]} for r in rows]
        }

    except Exception:
        # Fallback de desenvolvimento caso as tabelas ainda não existam no host
        return {
            "plataforma": is_plataforma,
            "redes": [{"id": "demo", "slug": "demo", "nome": "Rede Piloto", "papel": "comite_administrativo" if not is_plataforma else "plataforma"}]
        }

