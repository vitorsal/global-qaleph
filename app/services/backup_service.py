# -*- coding: utf-8 -*-
"""
backup_service.py — Backup automatizado em nuvem (5.5).

Gera dump criptografado do PostgreSQL e sincroniza incrementalmente os arquivos
de `/uploads/` alterados desde o último backup, enviando ambos ao Google Drive
(pasta configurada em GDRIVE_BACKUP_FOLDER_ID) com retenção diária e semanal.
"""

import logging
import subprocess
import tarfile
import tempfile
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

from cryptography.fernet import Fernet

from app.core.config import settings


logger = logging.getLogger(__name__)

ESTADO_DIR = Path(settings.UPLOAD_DIR).resolve().parent / ".backup_estado"
MARCA_ULTIMO_BACKUP = ESTADO_DIR / "ultimo_backup_uploads.txt"


def _fernet() -> Fernet | None:
    chave = (settings.BACKUP_ENCRYPTION_KEY or "").strip()
    if not chave:
        logger.warning("[backup] BACKUP_ENCRYPTION_KEY não configurada — dump não criptografado.")
        return None
    return Fernet(chave.encode("utf-8"))


def _dsn_pg_dump() -> str:
    """Converte DATABASE_URL (driver psycopg) para o DSN aceito pelo binário pg_dump."""
    url = settings.DATABASE_URL
    return url.replace("postgresql+psycopg://", "postgresql://")


def _dump_postgres(destino: Path) -> Path:
    """Executa pg_dump e grava (opcionalmente criptografado) em `destino`."""
    bruto = subprocess.run(
        ["pg_dump", _dsn_pg_dump(), "--no-owner", "--no-privileges"],
        check=True,
        capture_output=True,
    ).stdout

    fernet = _fernet()
    conteudo = fernet.encrypt(bruto) if fernet else bruto
    destino.write_bytes(conteudo)
    return destino


def _arquivos_uploads_alterados() -> list[Path]:
    """Lista arquivos de UPLOAD_DIR modificados desde o último backup incremental."""
    raiz = Path(settings.UPLOAD_DIR)
    if not raiz.exists():
        return []
    desde = 0.0
    if MARCA_ULTIMO_BACKUP.exists():
        try:
            desde = float(MARCA_ULTIMO_BACKUP.read_text().strip())
        except ValueError:
            desde = 0.0
    return [
        p
        for p in raiz.rglob("*")
        if p.is_file() and p.stat().st_mtime > desde
    ]


def _empacotar_uploads_incremental(destino: Path) -> Path | None:
    """Empacota (tar.gz) apenas os arquivos de uploads alterados desde o último backup."""
    arquivos = _arquivos_uploads_alterados()
    if not arquivos:
        return None
    raiz = Path(settings.UPLOAD_DIR)
    with tarfile.open(destino, "w:gz") as tar:
        for p in arquivos:
            tar.add(p, arcname=str(p.relative_to(raiz.parent)))
    ESTADO_DIR.mkdir(parents=True, exist_ok=True)
    MARCA_ULTIMO_BACKUP.write_text(str(datetime.now(UTC).timestamp()))
    return destino


def _drive():
    """Instancia o cliente da Google Drive API via OAuth2 refresh-token (mesmo padrão do Gmail)."""
    if not settings.GDRIVE_REFRESH_TOKEN or not settings.GDRIVE_CLIENT_ID:
        logger.warning("[backup] Credenciais do Google Drive não configuradas — upload pulado.")
        return None
    from google.oauth2.credentials import Credentials
    from googleapiclient.discovery import build

    creds = Credentials(
        token=None,
        refresh_token=settings.GDRIVE_REFRESH_TOKEN,
        token_uri="https://oauth2.googleapis.com/token",
        client_id=settings.GDRIVE_CLIENT_ID,
        client_secret=settings.GDRIVE_CLIENT_SECRET,
    )
    return build("drive", "v3", credentials=creds, cache_discovery=False)


def _subpasta(servico, nome: str) -> str | None:
    """Obtém (ou cria) a subpasta `nome` dentro da pasta raiz de backups do Drive."""
    raiz = settings.GDRIVE_BACKUP_FOLDER_ID
    if not raiz:
        return None
    q = (
        f"'{raiz}' in parents and name = '{nome}' and "
        "mimeType = 'application/vnd.google-apps.folder' and trashed = false"
    )
    resultado = servico.files().list(q=q, fields="files(id)").execute()
    achados = resultado.get("files", [])
    if achados:
        return achados[0]["id"]
    pasta = (
        servico.files()
        .create(
            body={
                "name": nome,
                "mimeType": "application/vnd.google-apps.folder",
                "parents": [raiz],
            },
            fields="id",
        )
        .execute()
    )
    return pasta["id"]


def _upload(servico, caminho: Path, pasta_id: str) -> None:
    from googleapiclient.http import MediaFileUpload

    servico.files().create(
        body={"name": caminho.name, "parents": [pasta_id]},
        media_body=MediaFileUpload(str(caminho), resumable=False),
        fields="id",
    ).execute()


def _aplicar_retencao(servico, pasta_id: str, limite_dias: float) -> int:
    """Remove do Drive, dentro da pasta, arquivos mais antigos que `limite_dias`."""
    corte = datetime.now(UTC) - timedelta(days=limite_dias)
    resultado = (
        servico.files()
        .list(
            q=f"'{pasta_id}' in parents and trashed = false",
            fields="files(id, name, createdTime)",
        )
        .execute()
    )
    removidos = 0
    for arq in resultado.get("files", []):
        criado = datetime.fromisoformat(arq["createdTime"].replace("Z", "+00:00"))
        if criado < corte:
            servico.files().delete(fileId=arq["id"]).execute()
            removidos += 1
    return removidos


def executar_backup(periodicidade: str) -> dict[str, Any]:
    """Executa o backup (`periodicidade` = 'diario' ou 'semanal') e aplica a retenção correspondente."""
    agora = datetime.now(UTC)
    timestamp = agora.strftime("%Y%m%d_%H%M%S")
    resultado: dict[str, Any] = {"periodicidade": periodicidade, "enviado": False, "removidos": 0}

    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        dump_path = _dump_postgres(tmp_dir / f"pg_{timestamp}.sql.enc")
        uploads_path = _empacotar_uploads_incremental(tmp_dir / f"uploads_{timestamp}.tar.gz")

        servico = _drive()
        if servico is None:
            resultado["aviso"] = "Google Drive não configurado; dump gerado apenas localmente."
            return resultado

        pasta_id = _subpasta(servico, periodicidade)
        if not pasta_id:
            resultado["aviso"] = "GDRIVE_BACKUP_FOLDER_ID não configurado."
            return resultado

        _upload(servico, dump_path, pasta_id)
        if uploads_path:
            _upload(servico, uploads_path, pasta_id)
        resultado["enviado"] = True

        limite = (
            settings.BACKUP_RETENCAO_DIARIA_DIAS
            if periodicidade == "diario"
            else settings.BACKUP_RETENCAO_SEMANAL_SEMANAS * 7
        )
        resultado["removidos"] = _aplicar_retencao(servico, pasta_id, limite)

    logger.info("[backup] %s concluído: %s", periodicidade, resultado)
    return resultado
