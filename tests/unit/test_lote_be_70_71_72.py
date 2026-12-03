# -*- coding: utf-8 -*-
"""Testes unitários das tarefas 71 e 72 (storage_service async I/O e finalizar_execucao_coletor)."""

from __future__ import annotations

import asyncio
import io
from unittest.mock import AsyncMock, MagicMock, PropertyMock, patch

import pytest
from fastapi import HTTPException, UploadFile

from app.services import storage_service
from app.tasks.lib import ingestao


def test_salvar_arquivo_usa_run_in_threadpool(tmp_path):
    db = MagicMock()
    db.execute.return_value.scalar.return_value = None

    arquivo = UploadFile(filename="comprovante.pdf", file=io.BytesIO(b"%PDF-1.4\nconteudo"))

    chamadas_threadpool: list[str] = []

    async def _fake_threadpool(func, *args, **kwargs):
        chamadas_threadpool.append(func.__name__)
        return func(*args, **kwargs)

    with (
        patch.object(
            type(storage_service.settings),
            "upload_path",
            new_callable=PropertyMock,
            return_value=str(tmp_path),
        ),
        patch.object(
            storage_service,
            "run_in_threadpool",
            side_effect=AsyncMock(side_effect=_fake_threadpool),
        ),
    ):
        resultado = asyncio.run(storage_service.salvar_arquivo(arquivo, db, rede="demo"))

    assert resultado["ok"] is True
    assert resultado["size"] > 0
    assert chamadas_threadpool == ["_gravar_arquivo_em_disco"]
    assert (tmp_path / resultado["filename"]).is_file()
    db.commit.assert_called_once()


def test_salvar_arquivo_excede_limite_remove_em_threadpool(tmp_path, monkeypatch):
    monkeypatch.setattr(storage_service, "MAX_FILE_SIZE", 4)

    db = MagicMock()
    arquivo = UploadFile(filename="grande.pdf", file=io.BytesIO(b"1234567890"))

    chamadas_threadpool: list[str] = []

    async def _fake_threadpool(func, *args, **kwargs):
        chamadas_threadpool.append(func.__name__)
        return func(*args, **kwargs)

    with (
        patch.object(
            type(storage_service.settings),
            "upload_path",
            new_callable=PropertyMock,
            return_value=str(tmp_path),
        ),
        patch.object(
            storage_service,
            "run_in_threadpool",
            side_effect=AsyncMock(side_effect=_fake_threadpool),
        ),
        pytest.raises(HTTPException) as exc_info,
    ):
        asyncio.run(storage_service.salvar_arquivo(arquivo, db))

    assert exc_info.value.status_code == 413
    assert chamadas_threadpool == ["_gravar_arquivo_em_disco", "_remover_arquivo_silencioso"]
    assert list(tmp_path.iterdir()) == []


def test_finalizar_execucao_coletor_registra_e_faz_commit():
    db = MagicMock()
    stats = {"lidos": 10, "escritos": 8, "erros": 0}
    avisos = ["aviso 1"]

    with (
        patch.object(ingestao, "registrar_execucao_coletor") as mock_reg,
        patch.object(ingestao.time, "time", return_value=112.5),
    ):
        retorno = ingestao.finalizar_execucao_coletor(
            db,
            rede_id="demo",
            nome="openalex_ies",
            descricao="Teste",
            stats=stats,
            avisos=avisos,
            inicio=100.0,
            dry_run=False,
        )

    assert retorno is stats
    mock_reg.assert_called_once_with(
        db,
        rede_id="demo",
        nome="openalex_ies",
        descricao="Teste",
        lidos=10,
        escritos=8,
        erros=0,
        avisos=avisos,
        duracao_s=12.5,
        dry_run=False,
    )
    db.commit.assert_called_once()


def test_finalizar_execucao_coletor_dry_run_nao_faz_commit():
    db = MagicMock()
    stats = {"lidos": 3, "escritos": 0, "erros": 1}

    with patch.object(ingestao, "registrar_execucao_coletor") as mock_reg:
        retorno = ingestao.finalizar_execucao_coletor(
            db,
            rede_id="demo",
            nome="periodicos_capes",
            descricao="Teste dry-run",
            stats=stats,
            avisos=[],
            inicio=0.0,
            dry_run=True,
        )

    assert retorno is stats
    mock_reg.assert_called_once()
    db.commit.assert_not_called()
