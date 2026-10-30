# -*- coding: utf-8 -*-
"""
storage_service.py — Gerenciamento de arquivos locais, validação e sanitização de uploads.
"""

import os
import re
import uuid
import shutil
from pathlib import Path
from typing import Dict, Any, Set
from fastapi import UploadFile, HTTPException

from automacao.core.config import settings

# Extensões aceitas por categoria de documento
EXTENSOES_PERMITIDAS: Dict[str, Set[str]] = {
    "membros": {".pdf", ".png", ".jpg", ".jpeg"},
    "solicitacoes_comite_gestor": {".pdf", ".png", ".jpg", ".jpeg"},
    "termos": {".pdf"},
    "cotutelas": {".pdf"},
    "setor_nao_academico": {".pdf"},
    "governanca_ies": {".pdf"},
    "pedidos": {".pdf", ".png", ".jpg", ".jpeg"},
}

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


def sanitizar_segmento(texto: str) -> str:
    """Higieniza nomes de rede e categoria para prevenir directory traversal."""
    limpo = re.sub(r"[^\w\-]", "", texto)
    if not limpo or ".." in limpo:
        raise HTTPException(status_code=400, detail="Segmento de caminho inválido.")
    return limpo


async def salvar_arquivo(rede: str, categoria: str, file: UploadFile) -> Dict[str, Any]:
    """
    Valida a extensão, grava o arquivo no volume em disco correspondente
    e retorna seus metadados públicos.
    """
    rede_limpa = sanitizar_segmento(rede)
    cat_limpa = sanitizar_segmento(categoria)

    nome_orig = file.filename or "arquivo"
    ext = os.path.splitext(nome_orig)[1].lower()

    extensoes = EXTENSOES_PERMITIDAS.get(cat_limpa, {".pdf", ".png", ".jpg", ".jpeg"})
    if ext not in extensoes:
        raise HTTPException(
            status_code=400,
            detail=f"Extensão '{ext}' inválida para '{cat_limpa}'. Aceitas: {', '.join(sorted(extensoes))}"
        )

    pasta_destino = os.path.join(settings.upload_path, rede_limpa, cat_limpa)
    os.makedirs(pasta_destino, exist_ok=True)

    # Nome seguro com prefixo UUID para evitar colisão
    nome_base = re.sub(r"[^\w\.-]", "_", os.path.basename(nome_orig))
    nome_seguro = f"{uuid.uuid4().hex[:8]}_{nome_base}"
    caminho_arquivo = os.path.join(pasta_destino, nome_seguro)

    try:
        with open(caminho_arquivo, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao salvar arquivo em disco: {e}")

    tamanho = os.path.getsize(caminho_arquivo)
    if tamanho > MAX_FILE_SIZE:
        os.remove(caminho_arquivo)
        raise HTTPException(status_code=413, detail="Arquivo excede o limite máximo permitido de 10 MB.")

    return {
        "ok": True,
        "url": f"/uploads/{rede_limpa}/{cat_limpa}/{nome_seguro}",
        "filename": nome_seguro,
        "size": tamanho,
        "content_type": file.content_type,
    }


def obter_caminho_arquivo(rede: str, categoria: str, filename: str) -> str:
    """
    Localiza o arquivo em disco com proteção contra Directory Traversal.
    """
    rede_limpa = sanitizar_segmento(rede)
    cat_limpa = sanitizar_segmento(categoria)

    # Sanitiza o nome do arquivo para garantir que não haja fuga de diretório
    if "/" in filename or "\\" in filename or ".." in filename:
        raise HTTPException(status_code=400, detail="Nome de arquivo inválido.")

    caminho = os.path.join(settings.upload_path, rede_limpa, cat_limpa, filename)
    if not os.path.isfile(caminho):
        raise HTTPException(status_code=404, detail="Arquivo não encontrado.")

    return caminho
