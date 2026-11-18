# -*- coding: utf-8 -*-
"""
test_onda2_210_seguranca_rotas.py — Testes unitários do passo 2.10 (SEG-002, ARQ-020):
  1. Autenticação + pertencimento à rede nas 9 rotas antes sem auth (inclusive GET /api/files/{id}).
  2. Depreciação das 15 rotas sem `rede_id` (governanca e relatorios).
  3. Desativação de `legacy_genericos.py` em `app.main`.
  4. Registro explícito `CALLABLE_REGISTRY` em `POST /api/functions/{nome}`.
  5. Endpoints tipados de correção em `orcamento.py` substituindo `corrigir_lancamento` genérico.
"""

import io
import uuid
from unittest.mock import MagicMock, patch

from fastapi.routing import APIRoute
from fastapi.testclient import TestClient

from app.core.config import settings
from app.core.database import get_db
from app.core.security import criar_jwt
from app.main import app
from app.models.arquivo import Arquivo


def _token(email: str = "usuario@ufg.br", plataforma: bool = False) -> dict[str, str]:
    jwt_str = criar_jwt(
        {
            "sub": email,
            "email": email,
            "nome": "Usuário Teste",
            "plataforma": plataforma,
        }
    )
    return {"Authorization": f"Bearer {jwt_str}"}


def _iter_routes(routes, prefix=""):
    for r in routes:
        if isinstance(r, APIRoute):
            yield prefix + r.path, r
        elif hasattr(r, "original_router"):
            p = prefix + getattr(r.include_context, "prefix", "")
            yield from _iter_routes(r.original_router.routes, p)


# ── 1. Autenticação e pertencimento à rede ───────────────────────────────────


def test_rotas_upload_e_producoes_exigem_autenticacao():
    """Sem token JWT, as rotas de upload, files e producoes devem retornar 401."""
    client = TestClient(app)
    arquivo_id = uuid.uuid4()

    assert client.get(f"/api/files/{arquivo_id}").status_code == 401
    assert (
        client.post(
            "/api/upload",
            files={"file": ("doc.pdf", io.BytesIO(b"%PDF-1.4"), "application/pdf")},
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/uploads/demo/termos",
            files={"file": ("doc.pdf", io.BytesIO(b"%PDF-1.4"), "application/pdf")},
        ).status_code
        == 401
    )
    assert client.get("/api/uploads/demo/termos/doc.pdf").status_code == 401
    assert (
        client.post(
            "/api/demo/upload/termos",
            files={"file": ("doc.pdf", io.BytesIO(b"%PDF-1.4"), "application/pdf")},
        ).status_code
        == 401
    )

    for sufixo in ("consolidado-diagnostico", "evolucao-anual", "resumo-painel", "artigos"):
        res = client.get(f"/api/producoes/demo/{sufixo}")
        assert res.status_code == 401, f"Esperado 401 em /api/producoes/demo/{sufixo}"


def test_usuario_sem_vinculo_na_rede_recebe_403_em_producoes_e_upload():
    """Usuário autenticado que não é membro da rede alvo deve receber 403."""
    mock_db = MagicMock()
    mock_db.execute.return_value.fetchone.return_value = None

    app.dependency_overrides[get_db] = lambda: mock_db
    try:
        client = TestClient(app)
        headers = _token("intruso@outra.edu.br", plataforma=False)

        for sufixo in ("consolidado-diagnostico", "evolucao-anual", "resumo-painel", "artigos"):
            res = client.get(f"/api/producoes/rede_secreta/{sufixo}", headers=headers)
            assert res.status_code == 403, f"Esperado 403 em /api/producoes/rede_secreta/{sufixo}"

        res_up = client.post(
            "/api/upload",
            files={"file": ("doc.pdf", io.BytesIO(b"%PDF-1.4"), "application/pdf")},
            data={"rede": "rede_secreta"},
            headers=headers,
        )
        assert res_up.status_code == 403
    finally:
        app.dependency_overrides.clear()


def test_get_file_por_id_bloqueia_arquivo_de_outra_rede(tmp_path, monkeypatch):
    """GET /api/files/{id} deve retornar 403 se o arquivo pertencer a uma rede da qual o usuário não é membro."""
    monkeypatch.setattr(settings, "UPLOAD_DIR", str(tmp_path))
    arquivo_id = uuid.uuid4()
    caminho = tmp_path / f"{arquivo_id}.pdf"
    caminho.write_bytes(b"%PDF-1.4")

    registro = Arquivo(
        id=arquivo_id,
        nome_original="termo.pdf",
        caminho_relativo=f"{arquivo_id}.pdf",
        mime_type="application/pdf",
        tamanho_bytes=8,
    )

    mock_db = MagicMock()
    mock_db.query.return_value.filter.return_value.first.return_value = registro
    # 1ª consulta de tabelas FK retorna rede_outra; consulta de membro retorna None
    execute_mock = MagicMock()
    execute_mock.fetchall.return_value = [("rede_outra",)]
    execute_mock.fetchone.return_value = None
    mock_db.execute.return_value = execute_mock

    app.dependency_overrides[get_db] = lambda: mock_db
    try:
        client = TestClient(app)
        res = client.get(
            f"/api/files/{arquivo_id}", headers=_token("aluno@ufg.br", plataforma=False)
        )
        assert res.status_code == 403
    finally:
        app.dependency_overrides.clear()


# ── 2. Depreciação das 15 rotas sem rede_id ──────────────────────────────────


def test_15_rotas_sem_rede_id_marcadas_como_deprecated():
    """As 15 rotas legadas sem rede_id (11 em governanca + 4 em relatorios) devem ter deprecated=True."""
    esperadas_deprecated = {
        ("POST", "/api/governanca/comites/{comite_id}/membros"),
        ("DELETE", "/api/governanca/comites/{comite_id}/membros/{membro_id}"),
        ("GET", "/api/governanca/plano"),
        ("PUT", "/api/governanca/plano"),
        ("GET", "/api/governanca/marcos"),
        ("POST", "/api/governanca/marcos/inicializar"),
        ("POST", "/api/governanca/marcos"),
        ("PUT", "/api/governanca/marcos/{marco_id}"),
        ("GET", "/api/governanca/comunicacao"),
        ("POST", "/api/governanca/comunicacao"),
        ("DELETE", "/api/governanca/comunicacao/{acao_id}"),
        ("POST", "/api/relatorios/cronograma"),
        ("POST", "/api/relatorios/envio"),
        ("POST", "/api/relatorios/parecer"),
        ("POST", "/api/relatorios/devolucao"),
    }

    encontradas = set()
    for path, route in _iter_routes(app.routes):
        for method in route.methods:
            if (method, path) in esperadas_deprecated:
                assert route.deprecated is True, (
                    f"Rota {method} {path} deveria estar deprecated=True"
                )
                encontradas.add((method, path))

    assert encontradas == esperadas_deprecated


# ── 3. Desativação de legacy_genericos.py ────────────────────────────────────


def test_legacy_genericos_desativado_no_app():
    """Nenhuma rota de app.routers.legacy_genericos deve estar registrada em app.main.app."""
    rotas_legacy = [
        path
        for path, route in _iter_routes(app.routes)
        if route.endpoint.__module__ == "app.routers.legacy_genericos"
    ]
    assert rotas_legacy == []


# ── 4. Registro explícito em POST /api/functions/{nome} ──────────────────────


def test_functions_registro_explicito_e_permissoes():
    """POST /api/functions/{nome} deve rejeitar função desconhecida (404), sem auth (401) e rede alheia (403)."""
    mock_db = MagicMock()
    mock_db.execute.return_value.fetchone.return_value = None

    app.dependency_overrides[get_db] = lambda: mock_db
    try:
        client = TestClient(app)

        res_404 = client.post("/api/functions/funcaoInexistente", json={})
        assert res_404.status_code == 404

        res_401 = client.post("/api/functions/registrarOrcamento", json={"rede": "demo"})
        assert res_401.status_code == 401

        res_403 = client.post(
            "/api/functions/registrarOrcamento",
            json={"rede": "outra_rede"},
            headers=_token("user@ufg.br", plataforma=False),
        )
        assert res_403.status_code == 403
    finally:
        app.dependency_overrides.clear()


# ── 5. Endpoints tipados de correção em orcamento.py ─────────────────────────


def test_endpoints_tipados_correcao_orcamento():
    """Endpoints tipados devem rejeitar campos extras (422) e delegar corretamente ao serviço."""
    mock_db = MagicMock()
    app.dependency_overrides[get_db] = lambda: mock_db
    try:
        client = TestClient(app)
        headers = _token("admin@ufg.br", plataforma=True)

        # Campo desconhecido deve falhar na validação Pydantic (extra='forbid') -> 422
        res_422 = client.post(
            "/api/orcamento/demo/despesas/desp-1/corrigir",
            json={"motivo": "Ajuste de valor", "campo_inventado": 123},
            headers=headers,
        )
        assert res_422.status_code == 422

        # Chamada válida delega ao orcamento_service.corrigir_lancamento com coleção fixa
        with patch("app.routers.orcamento.orcamento_service.corrigir_lancamento") as mock_corrigir:
            mock_corrigir.return_value = {"ok": True, "id": "orc-1"}
            res_ok = client.post(
                "/api/orcamento/demo/orcamentos/orc-1/corrigir",
                json={"motivo": "Correção de valor aprovado", "aprovado": 50000.0},
                headers=headers,
            )
            assert res_ok.status_code == 200
            mock_corrigir.assert_called_once()
            kwargs = mock_corrigir.call_args.kwargs
            assert kwargs["payload"]["colecao"] == "orcamento"
            assert kwargs["payload"]["id"] == "orc-1"
            assert kwargs["payload"]["campos"] == {"aprovado": 50000.0}
    finally:
        app.dependency_overrides.clear()
