# -*- coding: utf-8 -*-
"""
storage_service.py — Gerenciamento padronizado de arquivos locais e registro de metadados no PostgreSQL.
Regra de Arquitetura:
- NUNCA salvar o conteúdo binário do arquivo no PostgreSQL.
- Gravar o arquivo físico na pasta dedicada (UPLOAD_DIR / ./uploads/) com nome único gerado via UUIDv4.
- Persistir apenas os metadados (id, nome_original, caminho_relativo, mime_type, tamanho_bytes, data_upload) na tabela `arquivos`.
"""

import mimetypes
import os
import re
import shutil
import uuid
from contextlib import suppress
from pathlib import Path
from typing import Any, BinaryIO

from fastapi import HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import usuario_eh_plataforma, verificar_pertencimento_rede
from app.models.arquivo import Arquivo
from app.models.base import Base, agora_utc


# Extensões padrão permitidas no upload geral
EXTENSOES_PADRAO: set[str] = {
    ".pdf",
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
    ".doc",
    ".docx",
    ".xls",
    ".xlsx",
    ".csv",
    ".txt",
    ".odt",
    ".ods",
    ".zip",
}

# Extensões restritas por categoria específica (quando informada)
EXTENSOES_PERMITIDAS: dict[str, set[str]] = {
    "membros": {".pdf", ".png", ".jpg", ".jpeg"},
    "solicitacoes_comite_gestor": {".pdf", ".png", ".jpg", ".jpeg"},
    "termos": {".pdf"},
    "reunioes": {
        ".pdf",
        ".ppt",
        ".pptx",
        ".odp",
        ".doc",
        ".docx",
        ".xls",
        ".xlsx",
        ".csv",
        ".png",
        ".jpg",
        ".jpeg",
        ".webp",
    },
    "cotutelas": {".pdf"},
    "setor_nao_academico": {".pdf"},
    "governanca_ies": {".pdf"},
    "pedidos": {".pdf", ".png", ".jpg", ".jpeg"},
    "beneficiarios": {".pdf", ".png", ".jpg", ".jpeg"},
}

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB
MAX_FILE_SIZE_POR_CATEGORIA: dict[str, int] = {
    "termos": 5 * 1024 * 1024,  # 5 MB para Termo de outorga (Edital 20.2)
}


def _gravar_arquivo_em_disco(
    origem: BinaryIO,
    pasta_base: Path,
    caminho_absoluto: Path,
) -> int:
    """Grava o stream enviado em disco fora do event loop e retorna o tamanho em bytes."""
    os.makedirs(pasta_base, exist_ok=True)
    with open(caminho_absoluto, "wb") as buffer:
        shutil.copyfileobj(origem, buffer)
    return os.path.getsize(caminho_absoluto)


def _remover_arquivo_silencioso(caminho: Path) -> None:
    """Remove arquivo em disco ignorando erro de sistema operacional."""
    with suppress(OSError):
        os.remove(caminho)


def sanitizar_segmento(texto: str) -> str:
    """Higieniza nomes de rede e categoria para prevenir directory traversal."""
    limpo = re.sub(r"[^\w\-]", "", texto)
    if not limpo or ".." in limpo:
        raise HTTPException(status_code=400, detail="Segmento de caminho inválido.")
    return limpo


async def salvar_arquivo(
    file: UploadFile,
    db: Session,
    rede: str | None = None,
    categoria: str | None = None,
) -> dict[str, Any]:
    """
    Salva o arquivo físico na pasta configurada em UPLOAD_DIR com nome único UUIDv4
    e registra seus metadados na tabela `arquivos` do PostgreSQL.
    """
    nome_orig_bruto = file.filename or "arquivo"
    nome_original = os.path.basename(nome_orig_bruto).strip() or "arquivo"
    ext = os.path.splitext(nome_original)[1].lower()

    mime_type = (
        file.content_type or mimetypes.guess_type(nome_original)[0] or "application/octet-stream"
    )

    if not ext and mime_type != "application/octet-stream":
        ext_adivinhada = mimetypes.guess_extension(mime_type) or ""
        ext = ext_adivinhada.lower()

    if categoria:
        cat_limpa = sanitizar_segmento(categoria)
        extensoes = EXTENSOES_PERMITIDAS.get(cat_limpa, EXTENSOES_PADRAO)
    else:
        cat_limpa = None
        extensoes = EXTENSOES_PADRAO

    if ext and ext not in extensoes:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Extensão '{ext}' inválida"
                + (f" para '{cat_limpa}'" if cat_limpa else "")
                + f". Aceitas: {', '.join(sorted(extensoes))}"
            ),
        )

    pasta_base = Path(settings.upload_path).resolve()

    # Nome único via UUIDv4 para evitar colisão de nomes em ./uploads/
    arquivo_uuid = uuid.uuid4()
    ext_segura = re.sub(r"[^a-z0-9\.]", "", ext) if ext else ""
    nome_fisico = f"{arquivo_uuid}{ext_segura}"
    caminho_relativo = nome_fisico
    caminho_absoluto = pasta_base / caminho_relativo

    try:
        tamanho_bytes = await run_in_threadpool(
            _gravar_arquivo_em_disco,
            file.file,
            pasta_base,
            caminho_absoluto,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao salvar arquivo em disco: {e}")

    limite_bytes = (
        MAX_FILE_SIZE_POR_CATEGORIA.get(cat_limpa, MAX_FILE_SIZE) if cat_limpa else MAX_FILE_SIZE
    )
    if tamanho_bytes > limite_bytes:
        await run_in_threadpool(_remover_arquivo_silencioso, caminho_absoluto)
        limite_mb = max(1, round(limite_bytes / (1024 * 1024)))
        raise HTTPException(
            status_code=413,
            detail=f"Arquivo excede o limite máximo permitido de {limite_mb} MB.",
        )

    rede_norm = (rede or "").strip().lower() or None
    rede_fk: str | None = None
    if rede_norm:
        try:
            from app.models import Rede

            existe = db.execute(select(Rede.id).where(Rede.id == rede_norm)).scalar()
            if existe:
                rede_fk = rede_norm
        except Exception:
            rede_fk = None

    data_upload = agora_utc()
    registro = Arquivo(
        id=arquivo_uuid,
        nome_original=nome_original[:500],
        caminho_relativo=caminho_relativo,
        mime_type=mime_type[:255],
        tamanho_bytes=tamanho_bytes,
        data_upload=data_upload,
        rede_id=rede_fk,
    )

    try:
        db.add(registro)
        db.commit()
        db.refresh(registro)
    except Exception as e:
        db.rollback()
        await run_in_threadpool(_remover_arquivo_silencioso, caminho_absoluto)
        raise HTTPException(
            status_code=500,
            detail=f"Erro ao registrar metadados do arquivo no banco de dados: {e}",
        )

    url_acesso = f"/api/files/{registro.id}"
    return {
        "id": registro.id,
        "nome_original": registro.nome_original,
        "caminho_relativo": registro.caminho_relativo,
        "mime_type": registro.mime_type,
        "tamanho_bytes": registro.tamanho_bytes,
        "data_upload": registro.data_upload,
        "ok": True,
        "url": url_acesso,
        "filename": registro.caminho_relativo,
        "size": registro.tamanho_bytes,
        "content_type": registro.mime_type,
    }


def obter_arquivo_por_id(db: Session, arquivo_id: uuid.UUID) -> tuple[Arquivo, str]:
    """
    Consulta os metadados do arquivo pelo ID no PostgreSQL e valida a existência
    do arquivo físico correspondente em UPLOAD_DIR com proteção contra Directory Traversal.
    """
    registro = db.query(Arquivo).filter(Arquivo.id == arquivo_id).first()
    if not registro:
        raise HTTPException(status_code=404, detail="Arquivo não encontrado.")

    pasta_base = Path(settings.upload_path).resolve()
    caminho_completo = (pasta_base / registro.caminho_relativo).resolve()

    if not str(caminho_completo).startswith(str(pasta_base)):
        raise HTTPException(status_code=400, detail="Caminho relativo de arquivo inválido.")

    if not caminho_completo.is_file():
        raise HTTPException(status_code=404, detail="Arquivo físico não encontrado no servidor.")

    return registro, str(caminho_completo)


def validar_acesso_arquivo(
    db: Session,
    user: dict[str, Any] | None,
    arquivo_id: uuid.UUID,
) -> None:
    """
    Valida que o usuário autenticado tem permissão para acessar `arquivo_id`,
    verificando se o arquivo pertence a algum registro de uma rede da qual o usuário é membro.
    """
    if not user:
        raise HTTPException(status_code=401, detail="Usuário não autenticado.")

    if usuario_eh_plataforma(user):
        return

    redes_encontradas: set[str] = set()
    try:
        reg_arquivo = db.query(Arquivo).filter(Arquivo.id == arquivo_id).first()
    except Exception:
        reg_arquivo = None

    if reg_arquivo is not None and getattr(reg_arquivo, "rede_id", None):
        redes_encontradas.add(str(reg_arquivo.rede_id))

    for tabela in Base.metadata.tables.values():
        if "rede_id" not in tabela.c:
            continue
        cols_arquivo = [
            col
            for col in tabela.c
            if any(fk.column.table.name == "arquivos" for fk in col.foreign_keys)
        ]
        if not cols_arquivo:
            continue
        for col in cols_arquivo:
            try:
                rows = db.execute(
                    select(tabela.c.rede_id).where(col == arquivo_id).limit(5)
                ).fetchall()
                for row in rows:
                    if row and row[0]:
                        redes_encontradas.add(str(row[0]))
            except Exception:
                # Ignora tabelas ainda não migradas ou mocks em testes unitários
                continue

    if not redes_encontradas:
        if reg_arquivo is None:
            raise HTTPException(status_code=404, detail="Arquivo não encontrado.")
        raise HTTPException(
            status_code=403,
            detail="Acesso negado: arquivo sem vínculo com rede autorizada.",
        )

    for rede_id in redes_encontradas:
        try:
            verificar_pertencimento_rede(db=db, user=user, rede_id=rede_id)
            return
        except HTTPException as exc:
            if exc.status_code != 403:
                raise

    raise HTTPException(
        status_code=403,
        detail="Acesso negado: o arquivo solicitado pertence a uma rede à qual você não tem acesso.",
    )


def obter_caminho_arquivo(rede: str, categoria: str, filename: str) -> str:
    """
    Localiza o arquivo em disco com proteção contra Directory Traversal (suporte legado).
    """
    if "/" in filename or "\\" in filename or ".." in filename:
        raise HTTPException(status_code=400, detail="Nome de arquivo inválido.")

    pasta_base = Path(settings.upload_path).resolve()
    # Verifica primeiro diretamente em UPLOAD_DIR (padrão UUIDv4)
    caminho_direto = (pasta_base / filename).resolve()
    if str(caminho_direto).startswith(str(pasta_base)) and caminho_direto.is_file():
        return str(caminho_direto)

    rede_limpa = sanitizar_segmento(rede)
    cat_limpa = sanitizar_segmento(categoria)
    caminho_legado = (pasta_base / rede_limpa / cat_limpa / filename).resolve()
    if str(caminho_legado).startswith(str(pasta_base)) and caminho_legado.is_file():
        return str(caminho_legado)

    raise HTTPException(status_code=404, detail="Arquivo não encontrado.")
