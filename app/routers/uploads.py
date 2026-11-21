# -*- coding: utf-8 -*-
"""
uploads.py — Router padronizado para upload e entrega de arquivos locais com metadados no PostgreSQL.
"""

from uuid import UUID

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    Request,
    Response,
    UploadFile,
)
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import exigir_membro_da_rede, get_current_user, verificar_pertencimento_rede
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
    rede: str = Form(...),
    categoria: str | None = Form(None),
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UploadArquivoResponse:
    """
    Recebe um arquivo via multipart/form-data, salva fisicamente em UPLOAD_DIR com nome único UUIDv4
    e registra seus metadados na tabela `arquivos` do PostgreSQL, retornando o `id` gravado.
    """
    rede_norm = rede.strip()
    if not rede_norm:
        raise HTTPException(status_code=422, detail="Campo 'rede' é obrigatório.")
    verificar_pertencimento_rede(db=db, user=user, rede_id=rede_norm)
    resultado = await storage_service.salvar_arquivo(
        file=file,
        db=db,
        rede=rede_norm,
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
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FileResponse:
    """
    Localiza os metadados do arquivo pelo ID no PostgreSQL e serve o arquivo físico via FileResponse.
    """
    storage_service.validar_acesso_arquivo(db=db, user=user, arquivo_id=id)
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
    deprecated=True,
)
async def upload_arquivo(
    rede: str,
    categoria: str,
    response: Response,
    file: UploadFile = File(...),
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UploadArquivoResponse:
    """
    Rota compatível que delega para o armazenamento padronizado (UUIDv4 em UPLOAD_DIR + tabela `arquivos`).
    """
    response.headers["Deprecation"] = "true"
    verificar_pertencimento_rede(db=db, user=user, rede_id=rede)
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
    deprecated=True,
)
def obter_arquivo(
    rede: str,
    categoria: str,
    filename: str,
    response: Response,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FileResponse:
    """
    Serve arquivo local com proteção contra Directory Traversal.
    """
    response.headers["Deprecation"] = "true"
    verificar_pertencimento_rede(db=db, user=user, rede_id=rede)
    caminho = storage_service.obter_caminho_arquivo(
        rede=rede,
        categoria=categoria,
        filename=filename,
    )
    return FileResponse(path=caminho)


@legacy_router.get(
    "/api/uploads-protegido/{rede}/{categoria}/{filename}",
    summary="Entrega autenticada de uploads (Nginx X-Accel-Redirect)",
    include_in_schema=False,
)
def servir_upload_protegido(
    rede: str,
    categoria: str,
    filename: str,
    request: Request,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Valida JWT + pertencimento à rede antes de liberar arquivo em /uploads/."""
    verificar_pertencimento_rede(db=db, user=user, rede_id=rede)
    caminho = storage_service.obter_caminho_arquivo(
        rede=rede,
        categoria=categoria,
        filename=filename,
    )
    if request.headers.get("X-Nginx-Accel") == "1":
        return Response(
            status_code=200,
            headers={"X-Accel-Redirect": f"/_protected_uploads/{rede}/{categoria}/{filename}"},
        )
    return FileResponse(path=caminho)


@legacy_router.post(
    "/api/{rede}/upload/{categoria}",
    response_model=UploadArquivoResponse,
    summary="Upload legado",
    deprecated=True,
)
async def upload_arquivo_legado(
    rede: str,
    categoria: str,
    response: Response,
    file: UploadFile = File(...),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> UploadArquivoResponse:
    """Suporte retrocompatível com a rota anterior do api.py."""
    return await upload_arquivo(
        rede=rede,
        categoria=categoria,
        response=response,
        file=file,
        user=user,
        db=db,
    )
