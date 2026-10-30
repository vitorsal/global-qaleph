# -*- coding: utf-8 -*-
"""
uploads.py — Router para armazenamento e visualização de arquivos locais (substitui Firebase Storage).
"""

from fastapi import APIRouter, UploadFile, File, Depends
from fastapi.responses import FileResponse

from automacao.core.security import obter_usuario_logado
from automacao.schemas.uploads import UploadArquivoResponse
from automacao.services import storage_service

router = APIRouter(prefix="/api/uploads", tags=["Uploads"])
legacy_router = APIRouter(tags=["Uploads"])


@router.post("/{rede}/{categoria}", response_model=UploadArquivoResponse, summary="Upload de arquivo local")
async def upload_arquivo(
    rede: str,
    categoria: str,
    file: UploadFile = File(...),
) -> UploadArquivoResponse:
    """
    Grava um arquivo enviado via multipart/form-data no volume local do container.
    """
    resultado = await storage_service.salvar_arquivo(rede=rede, categoria=categoria, file=file)
    return UploadArquivoResponse(**resultado)


@router.get("/{rede}/{categoria}/{filename}", summary="Download ou visualização de arquivo")
def obter_arquivo(rede: str, categoria: str, filename: str):
    """
    Serve o arquivo local a partir do volume de uploads com proteção contra Directory Traversal.
    """
    caminho = storage_service.obter_caminho_arquivo(rede=rede, categoria=categoria, filename=filename)
    return FileResponse(path=caminho)


# ── Rota de Compatibilidade Legada (/api/{rede}/upload/{categoria}) ────────
@legacy_router.post("/api/{rede}/upload/{categoria}", response_model=UploadArquivoResponse, summary="Upload legado")
async def upload_arquivo_legado(
    rede: str,
    categoria: str,
    file: UploadFile = File(...),
) -> UploadArquivoResponse:
    """Suporte retrocompatível com a rota anterior do api.py."""
    return await upload_arquivo(rede=rede, categoria=categoria, file=file)

