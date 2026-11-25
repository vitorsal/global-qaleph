# -*- coding: utf-8 -*-
"""
test_onda1_tenant_leitura_lgpd.py — Verificação da Onda 1 (item 1.4) do plano de
execução da auditoria de conformidade CAPES × Rede GAIA.

Cobre:
  - **T-01** (`RISCO_TENANT`, Crítica): `GET /api/redes/{rede_id}` exige sessão
    e pertencimento, e a resposta é uma allowlist tipada — `config` não vaza.
  - **1.4**: usuário da rede A não lê *nenhuma* rota `GET` de escopo `{rede}`
    da rede B (varredura do contrato OpenAPI, não lista escrita à mão).
  - **1.3**: domínios dos dados pessoais sensíveis de `beneficiarios` e
    cobertura do middleware de auditoria de acesso (incl. `termos`).
"""

from typing import Any

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core.security import criar_jwt
from app.main import app
from app.middleware.auditoria_acesso import _match_rota_pessoal
from app.schemas.colecoes_onda0 import BeneficiarioPayload
from app.schemas.redes import RedeConfigResponse, RedePublicaResponse


client = TestClient(app)

REDE_PROPRIA = "rede_a"
REDE_ALHEIA = "rede_b"

# Rotas `GET` com `{rede}` deliberadamente abertas a quem não é membro.
# `…/publica` é a allowlist `{id, nome, ativa}` criada na Onda 1.1 para o portão
# de entrada distinguir "rede inexistente" de "sessão ausente" antes do login.
ROTAS_PUBLICAS_POR_DESENHO = frozenset({"/api/redes/{rede_id}/publica"})

# Valores de preenchimento dos demais parâmetros de path. Precisam ser aceitos
# pelo validador de tipo da rota para que a resposta reflita a checagem de
# tenant, e não um 422 de conversão.
PLACEHOLDERS: dict[str, str] = {
    "ies": "UFG",
    "marco": "ano1",
    "tipo_relatorio": "RELATORIO_ANUAL",
    "tema_nome": "tema-teste",
    "categoria": "termos",
    "filename": "arquivo.pdf",
}
UUID_PLACEHOLDER = "00000000-0000-0000-0000-000000000000"


def _headers(rede: str = REDE_PROPRIA, plataforma: bool = False) -> dict[str, str]:
    token = criar_jwt(
        {
            "sub": f"user_{rede}@qaleph.test",
            "email": f"user_{rede}@qaleph.test",
            "rede": rede,
            "plataforma": plataforma,
        }
    )
    return {"Authorization": f"Bearer {token}"}


def _rotas_get_por_rede() -> list[str]:
    """Extrai do contrato OpenAPI toda rota `GET` parametrizada por rede."""
    paths: dict[str, Any] = app.openapi()["paths"]
    return sorted(
        p
        for p, ops in paths.items()
        if "get" in ops
        and ("{rede}" in p or "{rede_id}" in p)
        and p not in ROTAS_PUBLICAS_POR_DESENHO
    )


def _materializar(rota: str, rede: str) -> str:
    """Substitui `{rede}` pela rede alvo e os demais parâmetros por marcadores."""
    url = rota.replace("{rede_id}", rede).replace("{rede}", rede)
    while "{" in url:
        inicio = url.index("{")
        fim = url.index("}", inicio)
        nome = url[inicio + 1 : fim]
        valor = PLACEHOLDERS.get(nome, UUID_PLACEHOLDER)
        url = url[:inicio] + valor + url[fim + 1 :]
    return url


ROTAS_GET_POR_REDE = _rotas_get_por_rede()


def test_varredura_encontrou_rotas_de_rede():
    """Guarda contra uma varredura vazia passar por engano."""
    assert len(ROTAS_GET_POR_REDE) > 100, ROTAS_GET_POR_REDE


@pytest.mark.parametrize("rota", ROTAS_GET_POR_REDE)
def test_leitura_cross_tenant_nao_retorna_dados(rota: str):
    """Usuário só da rede A não obtém 2xx em nenhuma leitura de escopo da rede B."""
    res = client.get(_materializar(rota, REDE_ALHEIA), headers=_headers(REDE_PROPRIA))
    assert res.status_code in (401, 403), f"GET {rota} → {res.status_code}: {res.text[:300]}"


@pytest.mark.parametrize("rota", ROTAS_GET_POR_REDE)
def test_leitura_anonima_nao_retorna_dados(rota: str):
    """Requisição sem sessão não obtém 2xx em nenhuma leitura de escopo de rede."""
    res = client.get(_materializar(rota, REDE_ALHEIA))
    assert res.status_code in (401, 403), f"GET {rota} → {res.status_code}: {res.text[:300]}"


# ── T-01: GET /api/redes/{rede_id} ───────────────────────────────────────────


def test_obter_rede_anonimo_retorna_401():
    """T-01: o endpoint aceitava acesso anônimo e devolvia `**config` cru."""
    res = client.get("/api/redes/demo")
    assert res.status_code == 401


def test_obter_rede_de_outro_tenant_retorna_403():
    res = client.get("/api/redes/demo", headers=_headers(REDE_PROPRIA))
    assert res.status_code == 403


def test_obter_rede_do_proprio_tenant_nao_vaza_chaves_de_config():
    """A resposta é serializada por allowlist: nada fora de `RedeConfigResponse`."""
    res = client.get("/api/redes/demo", headers=_headers("demo", plataforma=True))
    assert res.status_code == 200, res.text
    corpo = res.json()
    assert set(corpo) <= set(RedeConfigResponse.model_fields)
    assert {"id", "nome", "ativa"} <= set(corpo)


def test_rede_config_response_rejeita_chave_nao_declarada():
    """Chave nova em `redes.config` não trafega sem ser declarada no schema."""
    with pytest.raises(ValidationError):
        RedeConfigResponse(
            id="demo",
            nome="Rede Piloto",
            ativa=True,
            orcamento_aprovado=1_000_000,  # type: ignore[call-arg]
        )


def test_rede_publica_expoe_somente_a_allowlist():
    res = client.get("/api/redes/demo/publica")
    assert res.status_code == 200, res.text
    assert set(res.json()) == set(RedePublicaResponse.model_fields) == {"id", "nome", "ativa"}


def test_rede_publica_distingue_rede_inexistente():
    """O portão de entrada depende do 404 para avisar "rede não encontrada"."""
    res = client.get("/api/redes/rede_que_nao_existe_xyz/publica")
    assert res.status_code == 404


# ── 1.3: domínios de dados pessoais sensíveis (parte de P-04) ────────────────


@pytest.mark.parametrize(
    ("campo", "valido", "invalido"),
    [
        ("genero", "nao_binario", "masc"),
        ("raca_cor", "indigena", "indígena"),
        ("situacao_migratoria", "visto_temporario_compativel", "visto"),
    ],
)
def test_beneficiario_payload_fecha_dominio_sensivel(campo: str, valido: str, invalido: str):
    assert getattr(BeneficiarioPayload(**{campo: valido}), campo) == valido
    with pytest.raises(ValidationError):
        BeneficiarioPayload(**{campo: invalido})


@pytest.mark.parametrize("campo", ["genero", "raca_cor", "situacao_migratoria"])
def test_beneficiario_payload_normaliza_caixa_e_vazio(campo: str):
    """Select vazio vira ausência de declaração; caixa não gera 422 nem viola o CHECK."""
    assert getattr(BeneficiarioPayload(**{campo: "   "}), campo) is None
    bruto = {"genero": " Feminino ", "raca_cor": "PARDA", "situacao_migratoria": "Nao_Aplicavel"}
    esperado = {"genero": "feminino", "raca_cor": "parda", "situacao_migratoria": "nao_aplicavel"}
    assert getattr(BeneficiarioPayload(**bruto), campo) == esperado[campo]


# ── 1.3: cobertura do middleware de auditoria de acesso a dados pessoais ─────


@pytest.mark.parametrize(
    ("caminho", "tabela"),
    [
        ("/api/rede_a/beneficiarios", "beneficiarios"),
        (f"/api/rede_a/beneficiarios/{UUID_PLACEHOLDER}", "beneficiarios"),
        ("/api/rede_a/termos", "termos"),
        (f"/api/rede_a/termos/{UUID_PLACEHOLDER}", "termos"),
        ("/api/mobilidade/rede_a/bolsas", "bolsas_mobilidade"),
        (f"/api/mobilidade/rede_a/bolsas/{UUID_PLACEHOLDER}", "bolsas_mobilidade"),
        (f"/api/lgpd/rede_a/beneficiarios/{UUID_PLACEHOLDER}/portabilidade", "beneficiarios"),
    ],
)
def test_middleware_auditoria_cobre_rotas_de_dados_pessoais(caminho: str, tabela: str):
    match = _match_rota_pessoal(caminho)
    assert match is not None, caminho
    assert match[0] == tabela
    assert match[1] == "rede_a"


def test_middleware_auditoria_identifica_leitor_por_cookie_de_sessao():
    """
    A sessão da plataforma é cookie HttpOnly; antes da Onda 1.3 o middleware só
    lia o header Bearer e gravava `usuario_id = NULL` em toda leitura real.
    """
    import uuid as _uuid

    from starlette.requests import Request

    from app.core.security import COOKIE_SESSAO
    from app.middleware.auditoria_acesso import _extrair_usuario_uuid

    esperado = _uuid.uuid4()
    token = criar_jwt({"sub": str(esperado), "email": "leitor@qaleph.test"})
    escopo = {
        "type": "http",
        "method": "GET",
        "path": "/api/rede_a/beneficiarios",
        "headers": [(b"cookie", f"{COOKIE_SESSAO}={token}".encode())],
    }
    assert _extrair_usuario_uuid(Request(escopo)) == esperado
