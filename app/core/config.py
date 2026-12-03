# -*- coding: utf-8 -*-
"""
config.py — Gerenciamento de configurações e variáveis de ambiente do Qaleph Global.
Carrega configurações via Pydantic Settings a partir dos arquivos .env.
"""

import hashlib
import os
from pathlib import Path
from urllib.parse import quote

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


# Diretórios base do projeto
AUTOMACAO_DIR = Path(__file__).resolve().parent.parent
ROOT_DIR = AUTOMACAO_DIR.parent
ENV_FILE = ROOT_DIR / ".env"

# SHA-256 de senhas do PostgreSQL que já foram publicadas (antigo default do repositório):
# recusadas em produção sem manter o valor em texto no código.
_SENHAS_POSTGRES_EXPOSTAS_SHA256 = frozenset(
    {
        "8be07df0b764767284ddf8df12a779099c233b501fc781aa111eaf5c5864e3ee",
    }
)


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
    # Sem default: vem do ambiente/.env (o valor antigo ficou exposto no histórico público).
    POSTGRES_PASSWORD: str
    POSTGRES_HOST: str = "localhost"
    POSTGRES_PORT: int = 5432
    # Vazio = montada a partir de POSTGRES_* (ver _montar_database_url).
    DATABASE_URL: str = ""

    # Segurança & Autenticação
    JWT_SECRET: str = "chave_secreta_jwt_qaleph_global_2026_desenvolvimento"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRATION_HOURS: int = 168  # 7 dias
    GOOGLE_CLIENT_ID: str | None = ""
    # Microsoft Entra ID (2.2): "common" aceita contas corporativas e pessoais.
    MICROSOFT_CLIENT_ID: str | None = ""
    MICROSOFT_TENANT_ID: str = "common"
    CPF_HMAC_KEY: str | None = None
    ADMIN_USER: str = "admin@qaleph.io"
    ADMIN_PASSWORD: str = "admin_temporario_2026"
    ADMIN_EMAILS: str = ""
    CORS_ORIGINS: str = ""

    # Armazenamento de Arquivos
    UPLOAD_DIR: str = str(ROOT_DIR / "uploads")

    # Gmail API (OAuth2 com refresh token)
    GMAIL_CLIENT_ID: str | None = ""
    GMAIL_CLIENT_SECRET: str | None = ""
    GMAIL_REFRESH_TOKEN: str | None = ""

    # Backup automatizado em nuvem (5.5): dump do PostgreSQL + uploads para o Google Drive
    GDRIVE_CLIENT_ID: str | None = ""
    GDRIVE_CLIENT_SECRET: str | None = ""
    GDRIVE_REFRESH_TOKEN: str | None = ""
    GDRIVE_BACKUP_FOLDER_ID: str | None = ""
    BACKUP_ENCRYPTION_KEY: str | None = ""
    BACKUP_RETENCAO_DIARIA_DIAS: int = 7
    BACKUP_RETENCAO_SEMANAL_SEMANAS: int = 8

    # Endereço público do sistema
    SITE_URL: str = "https://global.qaleph.com"
    FROM_EMAIL: str = "global@qaleph.com"
    FROM_NAME: str = "Global.Qaleph"

    # SMTP / Disparo de E-mails Assíncronos (aiosmtplib)
    SMTP_HOST: str | None = ""
    SMTP_PORT: int = 587
    SMTP_USER: str | None = ""
    SMTP_PASSWORD: str | None = ""
    SMTP_USE_TLS: bool = True
    SMTP_USE_SSL: bool = False

    # Agendamento e Coletores
    ENABLE_SCHEDULER: bool = False
    SCHEDULE_HOUR: int = 5
    COLETA_HORARIOS_UTC: str = "5,11,17,23"
    COLETA_CONTINUA_MINUTOS: int = 30
    WORKER_POLL_SECONDS: int = 3
    CGT_REDE: str = "demo"
    CGT_CONTATO_EMAIL: str = "global@qaleph.com"
    CGT_INTERVALO_DOMINIO_S: float = 2.0

    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE), env_file_encoding="utf-8", extra="ignore"
    )

    @property
    def hmac_secret(self) -> str:
        """Retorna a chave HMAC específica para CPF ou o fallback para JWT_SECRET."""
        return self.CPF_HMAC_KEY or self.JWT_SECRET

    @property
    def admin_emails_set(self) -> set[str]:
        """E-mails autorizados automaticamente como Administrador do Sistema (plataforma=True)."""
        brutos = [self.ADMIN_USER or ""]
        if self.ADMIN_EMAILS:
            brutos.extend(self.ADMIN_EMAILS.split(","))
        return {e.strip().lower() for e in brutos if e and e.strip()}

    @property
    def eh_producao(self) -> bool:
        """Indica se a aplicação está rodando em modo de produção."""
        return (self.ENVIRONMENT or "").strip().lower() == "production"

    @property
    def simulacao_dev_ativa(self) -> bool:
        """Indica se a troca simulada de perfil (Dev) está habilitada."""
        return not self.eh_producao or bool(self.DEBUG)

    @property
    def cors_origins_list(self) -> list[str]:
        """Lista de origens permitidas no CORS (restrita em produção)."""
        if self.CORS_ORIGINS:
            origens = [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]
            if origens:
                return origens
        if self.eh_producao:
            return [self.SITE_URL] if self.SITE_URL else []
        return [
            "http://localhost",
            "http://127.0.0.1",
            "http://localhost:8000",
            "http://127.0.0.1:8000",
            *([self.SITE_URL] if self.SITE_URL else []),
        ]

    def validar_seguranca_producao(self) -> None:
        """Impede inicialização em produção com segredos padrão de desenvolvimento."""
        if not self.eh_producao:
            return
        inseguros: list[str] = []
        if (
            not self.JWT_SECRET
            or self.JWT_SECRET == "chave_secreta_jwt_qaleph_global_2026_desenvolvimento"
            or len(self.JWT_SECRET) < 32
        ):
            inseguros.append("JWT_SECRET")
        if (
            hashlib.sha256(self.POSTGRES_PASSWORD.encode()).hexdigest()
            in _SENHAS_POSTGRES_EXPOSTAS_SHA256
        ):
            inseguros.append("POSTGRES_PASSWORD")
        if not self.CPF_HMAC_KEY:
            inseguros.append("CPF_HMAC_KEY")
        tem_google = bool((self.GOOGLE_CLIENT_ID or "").strip())
        tem_microsoft = bool((self.MICROSOFT_CLIENT_ID or "").strip())
        if not tem_google and not tem_microsoft:
            inseguros.append("GOOGLE_CLIENT_ID/MICROSOFT_CLIENT_ID")
        if inseguros:
            raise RuntimeError(
                "Configuração insegura para ENVIRONMENT=production. "
                f"Defina valores seguros para: {', '.join(inseguros)}."
            )

    @model_validator(mode="after")
    def _montar_database_url(self) -> "Settings":
        if not self.DATABASE_URL:
            self.DATABASE_URL = (
                f"postgresql+psycopg://{quote(self.POSTGRES_USER, safe='')}:"
                f"{quote(self.POSTGRES_PASSWORD, safe='')}@{self.POSTGRES_HOST}:"
                f"{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
            )
        return self

    @property
    def upload_path(self) -> str:
        """Retorna o caminho de uploads adaptado para Docker (/app/uploads) ou Windows local."""
        if os.name == "nt" and (
            self.UPLOAD_DIR.startswith("/app") or self.UPLOAD_DIR.startswith("\\app")
        ):
            return str(ROOT_DIR / "uploads")
        return self.UPLOAD_DIR


settings = Settings()
