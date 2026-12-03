# -*- coding: utf-8 -*-
"""
backup_service.py — Backup automatizado em nuvem (5.5).

Gera dump compactado (gzip) e criptografado do PostgreSQL e sincroniza incrementalmente
os arquivos de `/uploads/` (também compactados e criptografados), enviando ambos ao
Google Drive (pasta configurada em GDRIVE_BACKUP_FOLDER_ID) com retenção diária e semanal.
"""

import gzip
import io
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

PERIODICIDADES_VALIDAS = ("diario", "semanal")


def _estado_dir() -> Path:
    """Diretório de estado persistente dentro do volume de uploads."""
    return Path(settings.upload_path).resolve() / ".backup_estado"


def _arquivo_marca(periodicidade: str) -> Path:
    """Arquivo de marca incremental isolado por periodicidade ('diario' ou 'semanal')."""
    return _estado_dir() / f"ultimo_backup_uploads_{periodicidade}.txt"


def _ler_marca(periodicidade: str) -> float:
    marca = _arquivo_marca(periodicidade)
    if not marca.exists():
        return 0.0
    try:
        return float(marca.read_text(encoding="utf-8").strip())
    except ValueError:
        return 0.0


def _gravar_marca(periodicidade: str, timestamp_epoch: float) -> None:
    estado_dir = _estado_dir()
    estado_dir.mkdir(parents=True, exist_ok=True)
    _arquivo_marca(periodicidade).write_text(str(timestamp_epoch), encoding="utf-8")


def _fernet() -> Fernet | None:
    chave = (settings.BACKUP_ENCRYPTION_KEY or "").strip()
    if not chave:
        logger.warning(
            "[backup] BACKUP_ENCRYPTION_KEY não configurada — arquivo não criptografado."
        )
        return None
    return Fernet(chave.encode("utf-8"))


def _gravar_com_criptografia(conteudo: bytes, destino_plano: Path) -> Path:
    """Grava `conteudo` em disco, criptografando com Fernet quando a chave está definida."""
    fernet = _fernet()
    if fernet is None:
        destino_plano.write_bytes(conteudo)
        return destino_plano
    destino_enc = destino_plano.with_name(f"{destino_plano.name}.enc")
    destino_enc.write_bytes(fernet.encrypt(conteudo))
    return destino_enc


def _dsn_pg_dump() -> str:
    """Converte DATABASE_URL (driver psycopg) para o DSN aceito pelo binário pg_dump."""
    url = settings.DATABASE_URL
    return url.replace("postgresql+psycopg://", "postgresql://")


def _dump_postgres(destino_plano: Path) -> Path:
    """Executa pg_dump, compacta com gzip e grava (criptografado quando configurado)."""
    bruto = subprocess.run(
        ["pg_dump", _dsn_pg_dump(), "--no-owner", "--no-privileges"],
        check=True,
        capture_output=True,
    ).stdout
    comprimido = gzip.compress(bruto)
    return _gravar_com_criptografia(comprimido, destino_plano)


def _arquivos_uploads_alterados(periodicidade: str) -> list[Path]:
    """Lista arquivos de UPLOAD_DIR modificados desde a última marca da periodicidade."""
    raiz = Path(settings.upload_path).resolve()
    if not raiz.exists():
        return []
    estado_dir = _estado_dir()
    desde = _ler_marca(periodicidade)
    return [
        p
        for p in raiz.rglob("*")
        if p.is_file() and not p.resolve().is_relative_to(estado_dir) and p.stat().st_mtime > desde
    ]


def _empacotar_uploads_incremental(destino_plano: Path, *, periodicidade: str) -> Path | None:
    """Empacota (tar.gz) e criptografa apenas os uploads alterados desde o último envio."""
    arquivos = _arquivos_uploads_alterados(periodicidade)
    if not arquivos:
        return None
    raiz = Path(settings.upload_path).resolve()
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz") as tar:
        for p in arquivos:
            tar.add(p, arcname=str(p.relative_to(raiz.parent)))
    return _gravar_com_criptografia(buf.getvalue(), destino_plano)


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
    if periodicidade not in PERIODICIDADES_VALIDAS:
        raise ValueError(
            f"Periodicidade inválida '{periodicidade}'. Use: {', '.join(PERIODICIDADES_VALIDAS)}."
        )

    agora = datetime.now(UTC)
    instante_inicio = agora.timestamp()
    timestamp = agora.strftime("%Y%m%d_%H%M%S")
    resultado: dict[str, Any] = {"periodicidade": periodicidade, "enviado": False, "removidos": 0}

    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        dump_path = _dump_postgres(tmp_dir / f"pg_{timestamp}.sql.gz")
        uploads_path = _empacotar_uploads_incremental(
            tmp_dir / f"uploads_{timestamp}.tar.gz",
            periodicidade=periodicidade,
        )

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
            _gravar_marca(periodicidade, instante_inicio)
        resultado["enviado"] = True

        limite = (
            settings.BACKUP_RETENCAO_DIARIA_DIAS
            if periodicidade == "diario"
            else settings.BACKUP_RETENCAO_SEMANAL_SEMANAS * 7
        )
        resultado["removidos"] = _aplicar_retencao(servico, pasta_id, limite)

    logger.info("[backup] %s concluído: %s", periodicidade, resultado)
    return resultado
