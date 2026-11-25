# -*- coding: utf-8 -*-
"""
test_seguranca_endurecimento.py — Testes do endurecimento de segurança:
- Endpoints LGPD restritos ao Comitê Gestor / Comitê Administrativo
- Negação por padrão para arquivos órfãos em `validar_acesso_arquivo`
- RBAC explícito no dispatcher legado `/api/functions/{nome}`
- Rate limit, trava de produção e sessão via cookie HttpOnly no `auth.py`
- Remoção de credenciais padrão no frontend e ausência de JWT em `localStorage`
- Validação de segredos obrigatórios em `ENVIRONMENT=production`
"""

import uuid
from pathlib import Path

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.core.config import Settings, settings
from app.core.database import SessionLocal
from app.core.security import COOKIE_SESSAO, criar_jwt
from app.main import app
from app.models.arquivo import Arquivo
from app.routers import auth as auth_router
from app.services import storage_service


client = TestClient(app)


def _headers(
    *,
    email: str = "seg_tester@ufg.br",
    nome: str = "Tester Segurança",
    rede: str | None = None,
    plataforma: bool = False,
    papel: str | None = None,
) -> dict[str, str]:
    dados: dict = {
        "sub": email,
        "email": email,
        "nome": nome,
        "plataforma": plataforma,
    }
    if rede:
        dados["rede"] = rede
    if papel and not plataforma:
        dados["plataforma_real"] = True
        dados["dev_papel_simulado"] = papel
    return {"Authorization": f"Bearer {criar_jwt(dados)}"}


def test_lgpd_exige_papel_gestor():
    uid_alvo = str(uuid.uuid4())
    for papel in ("beneficiario", "responsavel_plano_acao", "coord_tema", "representante_programa"):
        h = _headers(email=f"{papel}@ufg.br", rede="demo", papel=papel)
        r_get = client.get(f"/api/lgpd/demo/beneficiarios/{uid_alvo}/portabilidade", headers=h)
        r_del = client.delete(f"/api/lgpd/demo/beneficiarios/{uid_alvo}/eliminacao", headers=h)
        assert r_get.status_code == 403, f"portabilidade deveria negar {papel}"
        assert r_del.status_code == 403, f"eliminacao deveria negar {papel}"

    # Comitê Gestor e Comitê Administrativo passam do RBAC (chegam até 404 pois o UUID não existe)
    for papel_gestor in ("comite_gestor", "comite_administrativo"):
        h_cg = _headers(email=f"{papel_gestor}_lgpd@ufg.br", rede="demo", papel=papel_gestor)
        r_cg = client.get(f"/api/lgpd/demo/beneficiarios/{uid_alvo}/portabilidade", headers=h_cg)
        assert r_cg.status_code == 404, f"portabilidade deveria autorizar {papel_gestor}"


def test_functions_legacy_exige_rbac():
    h_ben = _headers(email="ben_fn@ufg.br", rede="demo", papel="beneficiario")
    r_orc = client.post(
        "/api/functions/registrarOrcamento",
        json={"rede": "demo", "valor": 100},
        headers=h_ben,
    )
    assert r_orc.status_code == 403

    r_rede = client.post(
        "/api/functions/criarRede",
        json={"id": "outra", "nome": "Outra"},
        headers=h_ben,
    )
    assert r_rede.status_code == 403


def test_storage_arquivo_orfao_bloqueado_por_padrao():
    db = SessionLocal()
    arq_orfao_id = uuid.uuid4()
    arq_demo_id = uuid.uuid4()
    try:
        db.add(
            Arquivo(
                id=arq_orfao_id,
                nome_original="orfao.pdf",
                caminho_relativo=f"{arq_orfao_id}.pdf",
                mime_type="application/pdf",
                tamanho_bytes=10,
                rede_id=None,
            )
        )
        db.add(
            Arquivo(
                id=arq_demo_id,
                nome_original="demo.pdf",
                caminho_relativo=f"{arq_demo_id}.pdf",
                mime_type="application/pdf",
                tamanho_bytes=10,
                rede_id="demo",
            )
        )
        db.commit()

        user_demo = {"email": "ben@ufg.br", "rede": "demo", "papel": "beneficiario"}
        with pytest.raises(HTTPException) as exc_orfao:
            storage_service.validar_acesso_arquivo(db=db, user=user_demo, arquivo_id=arq_orfao_id)
        assert exc_orfao.value.status_code == 403

        with pytest.raises(HTTPException) as exc_missing:
            storage_service.validar_acesso_arquivo(db=db, user=user_demo, arquivo_id=uuid.uuid4())
        assert exc_missing.value.status_code == 404

        # Pertencente à mesma rede via Arquivo.rede_id é permitido
        storage_service.validar_acesso_arquivo(db=db, user=user_demo, arquivo_id=arq_demo_id)

        # Usuário de outra rede é bloqueado
        user_outra = {"email": "outro@ufg.br", "rede": "outra_rede", "papel": "beneficiario"}
        with pytest.raises(HTTPException) as exc_outra:
            storage_service.validar_acesso_arquivo(db=db, user=user_outra, arquivo_id=arq_demo_id)
        assert exc_outra.value.status_code == 403
    finally:
        db.query(Arquivo).filter(Arquivo.id.in_([arq_orfao_id, arq_demo_id])).delete(
            synchronize_session=False
        )
        db.commit()
        db.close()


def test_sessao_cookie_httponly_e_logout():
    auth_router._buckets.clear()
    try:
        with TestClient(app) as c:
            r_login = c.post(
                "/api/auth/login-admin",
                json={
                    "usuario": settings.ADMIN_USER,
                    "senha": settings.ADMIN_PASSWORD,
                    "rede": "demo",
                },
            )
            assert r_login.status_code == 200
            set_cookie = r_login.headers.get("set-cookie", "")
            assert COOKIE_SESSAO in set_cookie
            assert "httponly" in set_cookie.lower()

            # Autentica via cookie sem enviar Authorization Bearer
            r_me = c.get("/api/auth/me?rede=demo")
            assert r_me.status_code == 200
            assert r_me.json()["usuario"]["plataforma"] is True

            # Logout limpa o cookie
            r_out = c.post("/api/auth/logout")
            assert r_out.status_code == 200
            r_me_after = c.get("/api/auth/me?rede=demo")
            assert r_me_after.status_code == 401
    finally:
        auth_router._buckets.clear()


def test_login_admin_rate_limit_e_bloqueio_producao(monkeypatch):
    auth_router._buckets.clear()
    try:
        for i in range(10):
            r = client.post(
                "/api/auth/login-admin",
                json={"usuario": settings.ADMIN_USER, "senha": f"errada_{i}", "rede": "demo"},
            )
            assert r.status_code == 401

        r_429 = client.post(
            "/api/auth/login-admin",
            json={"usuario": settings.ADMIN_USER, "senha": "errada_11", "rede": "demo"},
        )
        assert r_429.status_code == 429

        monkeypatch.setattr(settings, "ENVIRONMENT", "production")
        r_cfg = client.get("/api/auth/config")
        assert r_cfg.status_code == 200
        assert r_cfg.json()["admin_login_habilitado"] is False

        r_prod = client.post(
            "/api/auth/login-admin",
            json={
                "usuario": settings.ADMIN_USER,
                "senha": settings.ADMIN_PASSWORD,
                "rede": "demo",
            },
        )
        assert r_prod.status_code == 403
    finally:
        auth_router._buckets.clear()


def test_validacao_segredos_producao():
    inseguro = Settings(ENVIRONMENT="production")
    with pytest.raises(RuntimeError) as exc:
        inseguro.validar_seguranca_producao()
    assert "JWT_SECRET" in str(exc.value)
    assert "CPF_HMAC_KEY" in str(exc.value)

    seguro = Settings(
        ENVIRONMENT="production",
        JWT_SECRET="chave_super_secreta_producao_com_mais_de_32_bytes",
        POSTGRES_PASSWORD="senha_forte_postgres_prod",
        CPF_HMAC_KEY="hmac_especifica_producao_32_bytes",
        GOOGLE_CLIENT_ID="123456.apps.googleusercontent.com",
    )
    seguro.validar_seguranca_producao()


def test_frontend_sem_senha_hardcoded_nem_token_localstorage():
    raiz = Path(__file__).resolve().parents[2]
    gate = (raiz / "public/assets/js/core/gate.js").read_text(encoding="utf-8")
    plat_html = (raiz / "public/redes/plataforma/index.html").read_text(encoding="utf-8")

    assert "admin_temporario_2026" not in gate
    assert 'value="admin@qaleph.io"' not in gate
    assert 'value="admin@qaleph.io"' not in plat_html

    for js_path in (raiz / "public/assets/js").rglob("*.js"):
        txt = js_path.read_text(encoding="utf-8")
        assert "setItem('cgt_token'" not in txt
        assert 'setItem("cgt_token"' not in txt
