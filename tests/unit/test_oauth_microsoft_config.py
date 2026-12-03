"""Testes unitários para validação OAuth (Google/Microsoft), textos e migração de devoluções."""

from pathlib import Path

import pytest
from fastapi import HTTPException
from starlette.requests import Request

from app.core.config import Settings, settings
from app.routers import auth as auth_router
from app.schemas.auth import LoginAdminPayload
from app.services import email_templates


def test_validar_seguranca_producao_aceita_google_ou_microsoft():
    base = {
        "ENVIRONMENT": "production",
        "JWT_SECRET": "chave_super_secreta_producao_com_mais_de_32_bytes",
        "POSTGRES_PASSWORD": "senha_forte_postgres_prod",
        "CPF_HMAC_KEY": "hmac_especifica_producao_32_bytes",
    }

    sem_oauth = Settings(**base, GOOGLE_CLIENT_ID="", MICROSOFT_CLIENT_ID="")
    with pytest.raises(RuntimeError, match="GOOGLE_CLIENT_ID/MICROSOFT_CLIENT_ID"):
        sem_oauth.validar_seguranca_producao()

    apenas_microsoft = Settings(**base, GOOGLE_CLIENT_ID="", MICROSOFT_CLIENT_ID="ms-client-id-123")
    apenas_microsoft.validar_seguranca_producao()

    apenas_google = Settings(
        **base, GOOGLE_CLIENT_ID="google-client-id-123", MICROSOFT_CLIENT_ID=""
    )
    apenas_google.validar_seguranca_producao()


def test_login_admin_producao_cita_google_e_microsoft(monkeypatch):
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    scope = {"type": "http", "method": "POST", "path": "/api/auth/login-admin", "headers": []}
    req = Request(scope)
    from starlette.responses import Response

    with pytest.raises(HTTPException) as exc:
        auth_router.login_admin(
            payload=LoginAdminPayload(usuario="a", senha="b", rede="demo"),
            request=req,
            response=Response(),
            db=None,
        )
    assert exc.value.status_code == 403
    assert "Google" in exc.value.detail
    assert "Microsoft" in exc.value.detail


def test_templates_email_citam_google_e_microsoft():
    _, _, convite = email_templates.build_convite(
        email="user@ufg.br",
        nome="Maria",
        papel="beneficiario",
        rede="gaia",
    )
    assert "Google" in convite and "Microsoft" in convite

    _, _, bolsa_in = email_templates.build_indicacao_bolsa(
        email="vis@uni.edu",
        nome="John",
        rede="gaia",
        tipo_fluxo="IN",
    )
    assert "Entrar" in bolsa_in or "Google" in bolsa_in
    assert "Google" in bolsa_in and "Microsoft" in bolsa_in
    assert "Google or Microsoft" in bolsa_in

    _, _, custeio = email_templates.build_indicacao_custeio(
        email="pesq@ufg.br",
        nome="Ana",
        rede="gaia",
    )
    assert "Google" in custeio and "Microsoft" in custeio


def test_migracao_fn_devolucoes_usa_varchar():
    raiz = Path(__file__).resolve().parents[2]
    mig = (
        raiz
        / "app"
        / "db"
        / "migrations"
        / "versions"
        / "e3f4a5b6c7d8_devolucoes_trigger_v_orc_id_varchar.py"
    ).read_text(encoding="utf-8")
    assert '_funcao("VARCHAR")' in mig
    assert "v_orc_id {tipo_v_orc_id}" in mig
