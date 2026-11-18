# -*- coding: utf-8 -*-
"""
test_uploads.py — Testes unitários da arquitetura padronizada de upload de arquivos:
  1. NUNCA salvar binário no PostgreSQL (modelo Arquivo contém apenas metadados).
  2. Pasta dedicada UPLOAD_DIR (./uploads/) com nome único gerado via UUIDv4.
  3. Tabela arquivos (id, nome_original, caminho_relativo, mime_type, tamanho_bytes, data_upload).
  4. POST /api/upload e GET /api/files/{id} via FileResponse.
  5. Schemas de negócio persistindo apenas ID (ou lista de IDs) do arquivo.
"""

import io
import uuid
from pathlib import Path
from unittest.mock import MagicMock

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import LargeBinary

from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.arquivo import Arquivo
from app.routers.uploads import router as uploads_router
from app.schemas.governanca import AcaoComunicacaoBase, MarcoGovernancaUpdate
from app.schemas.membros import CadastrarMembroPayload
from app.schemas.orcamento import RegistrarDespesaPayload
from app.schemas.planejamento import PlanoAcaoPeiBase
from app.schemas.relatorios import DevolucaoRelatorioPayload, EnvioRelatorioPayload


def test_modelo_arquivo_sem_coluna_binaria():
    """Garante que a tabela arquivos possui as colunas exigidas e nenhuma coluna binária."""
    colunas = {c.name: c for c in Arquivo.__table__.columns}
    esperadas = {
        "id",
        "nome_original",
        "caminho_relativo",
        "mime_type",
        "tamanho_bytes",
        "data_upload",
    }
    assert esperadas.issubset(set(colunas.keys()))
    for col in colunas.values():
        assert not isinstance(col.type, LargeBinary), f"Coluna binária proibida: {col.name}"


def test_post_upload_e_get_file_por_id(tmp_path, monkeypatch):
    """Testa POST /api/upload gravando em disco com UUIDv4 e GET /api/files/{id} via FileResponse."""
    monkeypatch.setattr(settings, "UPLOAD_DIR", str(tmp_path))

    registros_em_memoria: dict[uuid.UUID, Arquivo] = {}
    mock_db = MagicMock()

    def _add(obj):
        if isinstance(obj, Arquivo):
            registros_em_memoria[obj.id] = obj

    def _query_filter(*args, **kwargs):
        q = MagicMock()
        # Retorna o último arquivo inserido quando consultado pelo id
        q.first.side_effect = lambda: next(iter(registros_em_memoria.values()), None)
        return q

    mock_db.add.side_effect = _add
    mock_db.query.return_value.filter.side_effect = _query_filter

    app = FastAPI()
    app.include_router(uploads_router)
    app.dependency_overrides[get_db] = lambda: mock_db
    app.dependency_overrides[get_current_user] = lambda: {
        "email": "gestor@gaia.edu.br",
        "rede": "gaia",
        "plataforma": False,
    }

    client = TestClient(app)

    conteudo_pdf = b"%PDF-1.4 Conteudo de teste do termo assinado"
    res = client.post(
        "/api/upload",
        files={"file": ("termo_adesao.pdf", io.BytesIO(conteudo_pdf), "application/pdf")},
        data={"rede": "gaia", "categoria": "termos"},
    )
    assert res.status_code in (200, 201), res.text
    body = res.json()

    arquivo_id = uuid.UUID(body["id"])
    assert body["nome_original"] == "termo_adesao.pdf"
    assert body["mime_type"] == "application/pdf"
    assert body["tamanho_bytes"] == len(conteudo_pdf)
    assert body["caminho_relativo"].endswith(".pdf")

    # Nome físico no disco deve ser UUIDv4 + extensão, diferente do nome original
    caminho_fisico = Path(tmp_path) / body["caminho_relativo"]
    assert caminho_fisico.is_file()
    assert caminho_fisico.name == f"{arquivo_id}.pdf"
    assert caminho_fisico.read_bytes() == conteudo_pdf

    # Download via GET /api/files/{id} (FileResponse)
    res_get = client.get(f"/api/files/{arquivo_id}")
    assert res_get.status_code == 200
    assert res_get.content == conteudo_pdf
    assert "application/pdf" in res_get.headers.get("content-type", "")


def test_schemas_negocio_persistem_apenas_id_ou_lista_de_ids():
    """Garante que os schemas de anexos aceitam e normalizam ID único ou lista de IDs."""
    id1 = str(uuid.uuid4())
    id2 = str(uuid.uuid4())

    marco = MarcoGovernancaUpdate(arquivo_comprobatorio_id=id1)
    assert marco.arquivo_comprobatorio_url == id1

    marco_multi = MarcoGovernancaUpdate(arquivo_comprobatorio_id=[id1, id2])
    assert marco_multi.arquivo_comprobatorio_url == f"{id1},{id2}"

    com = AcaoComunicacaoBase(
        rede_id="gaia",
        instituicao_id="UFG",
        titulo_acao="Notícia Internacional",
        tipo_midia="SITE_INSTITUCIONAL",
        idioma="INGLES",
        data_publicacao="2026-06-15",
        arquivo_id=id1,
    )
    assert com.arquivo_comprovacao_id == id1
    assert com.url_comprovacao == id1

    pei = PlanoAcaoPeiBase(rede_id="gaia", ies="UFG", arquivo_id=id1)
    assert pei.arquivo == id1

    envio = EnvioRelatorioPayload(
        rede="gaia",
        relatorio_id="anual_2025",
        protocolo_sei="23038.000001/2026-00",
        arquivo_id=id1,
    )
    assert envio.arquivo == id1

    dev = DevolucaoRelatorioPayload(
        rede="gaia",
        relatorio_id="anual_2025",
        valor=1500.0,
        motivo="Saldo não utilizado",
        comprovante_id=id1,
    )
    assert dev.comprovante == id1

    desp = RegistrarDespesaPayload(
        rede="gaia",
        valor=500.0,
        data_despesa="2026-07-10",
        tipo_despesa="custeio",
        forma_pagamento="compra_credito",
        numero_comprovante="NF-123",
        favorecido={
            "tipo_documento": "cnpj",
            "documento": "00.000.000/0001-91",
            "nome": "Fornecedor",
        },
        comprovante_despesa_id=id1,
        repasse_id="rep-1",
    )
    assert (
        desp.comprovante_despesa == id1 or getattr(desp.comprovante_despesa, "arquivo", None) == id1
    )

    membro = CadastrarMembroPayload(
        rede="gaia",
        email="docente@ufg.br",
        papel="comite_gestor",
        documento=id1,
    )
    assert membro.documento == id1
