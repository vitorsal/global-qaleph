# -*- coding: utf-8 -*-
"""
Pacote core — Configurações, banco de dados e segurança do Qaleph Global.
"""

from automacao.core.config import settings
from automacao.core.database import engine, SessionLocal, Base, get_db
from automacao.core.security import (
    criar_jwt,
    decodificar_jwt,
    obter_usuario_logado,
    obter_usuario_opcional,
    verificar_token_google,
    gerar_hash_cpf,
)

__all__ = [
    "settings",
    "engine",
    "SessionLocal",
    "Base",
    "get_db",
    "criar_jwt",
    "decodificar_jwt",
    "obter_usuario_logado",
    "obter_usuario_opcional",
    "verificar_token_google",
    "gerar_hash_cpf",
]

