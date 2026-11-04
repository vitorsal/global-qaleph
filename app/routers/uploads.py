# -*- coding: utf-8 -*-
"""
uploads.py — Router padronizado para upload e entrega de arquivos locais com metadados no PostgreSQL.
"""

from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.uploads import UploadArquivoResponse
from app.services import storage_service


# Router principal para /api/upload e /api/files/{id}
router = APIRouter(prefix="/api", tags=["Uploads"])
# Router legado para manter compatibilidade com /api/uploads/{rede}/{categoria} e /api/{rede}/upload/{categoria}
legacy_router = APIRouter(tags=["Uploads"])


@router.post(
    "/upload",
    response_model=UploadArquivoResponse,
    summary="Upload padronizado de arquivo (disco + metadados no PostgreSQL)",
)
async def upload_padronizado(
    file: UploadFile = File(...),
    rede: str | None = Form(None),
    categoria: str | None = Form(None),
    db: Session = Depends(get_db),
) -> UploadArquivoResponse:
    """
    Recebe um arquivo via multipart/form-data, salva fisicamente em UPLOAD_DIR com nome único UUIDv4
    e registra seus metadados na tabela `arquivos` do PostgreSQL, retornando o `id` gravado.
    """
    resultado = await storage_service.salvar_arquivo(
        file=file,
        db=db,
        rede=rede,
        categoria=categoria,
    )
    return UploadArquivoResponse(**resultado)


@router.get(
    "/files/{id}",
    summary="Download ou visualização de arquivo pelo ID (UUIDv4)",
)
def servir_arquivo_por_id(
    id: UUID,
    download: bool = Query(
        False, description="Forçar download como attachment em vez de visualização inline"
    ),
    db: Session = Depends(get_db),
) -> FileResponse:
    """
    Localiza os metadados do arquivo pelo ID no PostgreSQL e serve o arquivo físico via FileResponse.
    """
    registro, caminho_absoluto = storage_service.obter_arquivo_por_id(db=db, arquivo_id=id)
    disposicao = "attachment" if download else "inline"
    return FileResponse(
        path=caminho_absoluto,
        media_type=registro.mime_type,
        filename=registro.nome_original,
        content_disposition_type=disposicao,
    )


# ── Rotas de Compatibilidade (/api/uploads/{rede}/{categoria} e /api/{rede}/upload/{categoria}) ──


@legacy_router.post(
    "/api/uploads/{rede}/{categoria}",
    response_model=UploadArquivoResponse,
    summary="Upload de arquivo local por rede/categoria",
)
async def upload_arquivo(
    rede: str,
    categoria: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
) -> UploadArquivoResponse:
    """
    Rota compatível que delega para o armazenamento padronizado (UUIDv4 em UPLOAD_DIR + tabela `arquivos`).
    """
    resultado = await storage_service.salvar_arquivo(
        file=file,
        db=db,
        rede=rede,
        categoria=categoria,
    )
    return UploadArquivoResponse(**resultado)


@legacy_router.get(
    "/api/uploads/{rede}/{categoria}/{filename}",
    summary="Download ou visualização de arquivo (rota legada)",
)
def obter_arquivo(rede: str, categoria: str, filename: str) -> FileResponse:
    """
    Serve arquivo local com proteção contra Directory Traversal.
    """
    caminho = storage_service.obter_caminho_arquivo(
        rede=rede,
        categoria=categoria,
        filename=filename,
    )
    return FileResponse(path=caminho)


@legacy_router.post(
    "/api/{rede}/upload/{categoria}",
    response_model=UploadArquivoResponse,
    summary="Upload legado",
)
async def upload_arquivo_legado(
    rede: str,
    categoria: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
) -> UploadArquivoResponse:
    """Suporte retrocompatível com a rota anterior do api.py."""
    return await upload_arquivo(rede=rede, categoria=categoria, file=file, db=db)
