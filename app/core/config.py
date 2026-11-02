# -*- coding: utf-8 -*-
"""
config.py — Gerenciamento de configurações e variáveis de ambiente do Qaleph Global.
Carrega configurações via Pydantic Settings a partir dos arquivos .env.
"""

import os
from pathlib import Path
from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict

# Diretórios base do projeto
AUTOMACAO_DIR = Path(__file__).resolve().parent.parent
ROOT_DIR = AUTOMACAO_DIR.parent
ENV_FILE = ROOT_DIR / ".env"


class Settings(BaseSettings):
    # Aplicação
    PROJECT_NAME: str = "Qaleph Global - Local Container API"
    VERSION: str = "2.0.0"
    API_PREFIX: str = "/api"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True

    # Banco de Dados PostgreSQL 17
    POSTGRES_DB: str = "qaleph_global"
    POSTGRES_USER: str = "qaleph_user"
    POSTGRES_PASSWORD: str = "qaleph_secure_pass_2026"
    POSTGRES_PORT: int = 5432
    DATABASE_URL: str = "postgresql+psycopg://qaleph_user:qaleph_secure_pass_2026@localhost:5432/qaleph_global"

    # Segurança & Autenticação
    JWT_SECRET: str = "chave_secreta_jwt_qaleph_global_2026_desenvolvimento"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRATION_HOURS: int = 168  # 7 dias
    GOOGLE_CLIENT_ID: Optional[str] = ""
    CPF_HMAC_KEY: Optional[str] = None
    ADMIN_USER: str = "admin@qaleph.io"
    ADMIN_PASSWORD: str = "admin_temporario_2026"

    # Armazenamento de Arquivos
    UPLOAD_DIR: str = str(ROOT_DIR / "uploads")

    # Gmail API (OAuth2 com refresh token)
    GMAIL_CLIENT_ID: Optional[str] = ""
    GMAIL_CLIENT_SECRET: Optional[str] = ""
    GMAIL_REFRESH_TOKEN: Optional[str] = ""

    # Endereço público do sistema
    SITE_URL: str = "https://global.qaleph.com"
    FROM_EMAIL: str = "global@qaleph.com"
    FROM_NAME: str = "Global.Qaleph"

    # SMTP / Disparo de E-mails Assíncronos (aiosmtplib)
    SMTP_HOST: Optional[str] = ""
    SMTP_PORT: int = 587
    SMTP_USER: Optional[str] = ""
    SMTP_PASSWORD: Optional[str] = ""
    SMTP_USE_TLS: bool = True
    SMTP_USE_SSL: bool = False

    # Agendamento e Coletores
    SCHEDULE_HOUR: int = 5
    CGT_REDE: str = "demo"
    CGT_CONTATO_EMAIL: str = "global@qaleph.com"
    CGT_INTERVALO_DOMINIO_S: float = 2.0

    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore"
    )

    @property
    def hmac_secret(self) -> str:
        """Retorna a chave HMAC específica para CPF ou o fallback para JWT_SECRET."""
        return self.CPF_HMAC_KEY or self.JWT_SECRET

    @property
    def upload_path(self) -> str:
        """Retorna o caminho de uploads adaptado para Docker (/app/uploads) ou Windows local."""
        if os.name == "nt" and (self.UPLOAD_DIR.startswith("/app") or self.UPLOAD_DIR.startswith("\\app")):
            return str(ROOT_DIR / "uploads")
        return self.UPLOAD_DIR


settings = Settings()

