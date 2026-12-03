# -*- coding: utf-8 -*-
"""
test_onda1_multi_tenant.py — Testes automatizados da Onda 1 (Passos 1 e 2):
  - Passo 1 (TEN-01 a TEN-18): dependência exigir_membro_da_rede bloqueando
    operações de escrita cross-tenant (usuário da rede A recebe 403 na rede B).
  - Passo 2 (TEN-02): POST /api/coletores/executar exige usuario_eh_plataforma
    e parâmetro `rede` obrigatório.
"""

import io
import uuid
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from app.core.security import criar_jwt
from app.main import app


client = TestClient(app)

# Declarações obrigatórias do coordenador (Anexo X Cláusula Terceira) exigidas ao criar projeto
DECLARACOES_COORDENADOR = {
    "declaracao_nacionalidade": True,
    "declaracao_saude": True,
    "declaracao_militar": True,
    "declaracao_eleitoral": True,
    "declaracao_sem_impedimento_saida": True,
    "declaracao_sem_restricao_cadin": True,
    "declaracao_adimplente_capes": True,
}


def _headers_usuario(rede: str = "rede_a", plataforma: bool = False) -> dict[str, str]:
    token = criar_jwt(
        {
            "sub": f"user_{rede}@qaleph.test",
            "email": f"user_{rede}@qaleph.test",
            "rede": rede,
            "plataforma": plataforma,
        }
    )
    return {"Authorization": f"Bearer {token}"}


@pytest.mark.parametrize(
    ("metodo", "url", "kwargs"),
    [
        # TEN-01: casa.py
        ("POST", "/api/casa/rede_b/eventos", {"json": {}}),
        ("PUT", f"/api/casa/rede_b/eventos/{uuid.uuid4()}", {"json": {}}),
        ("DELETE", f"/api/casa/rede_b/eventos/{uuid.uuid4()}", {}),
        # TEN-03: configuracoes.py
        ("PUT", "/api/configuracoes/rede_b", {"json": {}}),
        # TEN-04: cooperacao.py
        ("POST", "/api/cooperacao/rede_b/acordos", {"json": {}}),
        ("DELETE", f"/api/cooperacao/rede_b/cotutelas/{uuid.uuid4()}", {}),
        # TEN-05: curriculo.py
        ("POST", "/api/curriculo/rede_b/disciplinas", {"json": {}}),
        ("DELETE", f"/api/curriculo/rede_b/iniciativas/{uuid.uuid4()}", {}),
        # TEN-06: diagnostico.py
        ("POST", "/api/diagnostico/rede_b", {"json": {}}),
        ("PATCH", "/api/diagnostico/rede_b/ies/UFG", {"json": {}}),
        # TEN-07: governanca.py
        ("POST", "/api/governanca/rede_b/comites", {"json": {}}),
        ("PUT", f"/api/governanca/rede_b/marcos/{uuid.uuid4()}", {"json": {}}),
        # TEN-08: impacto.py
        ("POST", "/api/impacto/rede_b/parceiros", {"json": {}}),
        ("DELETE", f"/api/impacto/rede_b/producoes/{uuid.uuid4()}", {}),
        # TEN-09: indicadores.py
        ("POST", "/api/indicadores/rede_b/baselines", {"json": {}}),
        ("DELETE", f"/api/indicadores/rede_b/{uuid.uuid4()}", {}),
        # TEN-10: lgpd.py
        ("DELETE", f"/api/lgpd/rede_b/beneficiarios/{uuid.uuid4()}/eliminacao", {}),
        # TEN-11: membros.py
        ("PUT", f"/api/membros/rede_b/notificacoes/{uuid.uuid4()}/lida", {}),
        # TEN-12: mobilidade.py
        ("POST", "/api/mobilidade/rede_b/bolsas", {"json": {}}),
        ("DELETE", f"/api/mobilidade/rede_b/missoes/{uuid.uuid4()}", {}),
        # TEN-13: orcamento.py
        ("POST", "/api/orcamento/rede_b/parametros", {"json": {}}),
        ("POST", "/api/orcamento/rede_b/registrar-despesa", {"json": {}}),
        ("POST", "/api/rede/rede_b/orcamentos", {"json": {}}),
        # TEN-14: planejamento.py
        ("POST", "/api/planejamento/rede_b/temas", {"json": {}}),
        ("POST", "/api/planejamento/rede_b/projetos", {"json": {}}),
        ("POST", "/api/rede/rede_b/tema_ppgs", {"json": {}}),
        # TEN-15: producoes.py
        ("POST", "/api/producoes/rede_b", {"json": {}}),
        ("DELETE", f"/api/producoes/rede_b/propriedade-intelectual/{uuid.uuid4()}", {}),
        # TEN-16: relatorios.py
        ("POST", "/api/relatorios/rede_b", {"json": {}}),
        ("PUT", "/api/relatorios/rede_b/RELATORIO_ANUAL", {"json": {}}),
        # TEN-17: uploads.py (rota padronizada)
        (
            "POST",
            "/api/upload",
            {
                "data": {"rede": "rede_b", "categoria": "termos"},
                "files": {"file": ("doc.pdf", io.BytesIO(b"%PDF-1.4"), "application/pdf")},
            },
        ),
        # TEN-18: colecoes_relacionais.py (coleções além de pedidos)
        ("POST", "/api/rede_b/despesas", {"json": {"valor": 100}}),
        ("PUT", f"/api/rede_b/termos/{uuid.uuid4()}", {"json": {}}),
        ("DELETE", f"/api/rede_b/beneficiarios/{uuid.uuid4()}", {}),
        ("POST", "/api/rede_b/repasses", {"json": {}}),
        ("POST", "/api/rede_b/riscos", {"json": {}}),
        ("POST", "/api/rede_b/reunioes", {"json": {}}),
    ],
)
def test_escrita_cross_tenant_retorna_403(metodo: str, url: str, kwargs: dict):
    """Usuário pertencente apenas à rede_a deve receber 403 ao escrever na rede_b."""
    res = client.request(metodo, url, headers=_headers_usuario("rede_a"), **kwargs)
    assert res.status_code == 403, f"{metodo} {url} retornou {res.status_code}: {res.text}"


def test_coletores_executar_exige_autenticacao():
    res = client.post("/api/coletores/executar?rede=gaia")
    assert res.status_code == 401


def test_coletores_executar_bloqueia_usuario_nao_plataforma():
    res = client.post(
        "/api/coletores/executar?rede=gaia",
        headers=_headers_usuario("gaia", plataforma=False),
    )
    assert res.status_code == 403


def test_coletores_executar_exige_rede_obrigatoria():
    headers_admin = _headers_usuario("gaia", plataforma=True)
    res_sem_rede = client.post("/api/coletores/executar", headers=headers_admin)
    assert res_sem_rede.status_code == 422

    res_vazia = client.post("/api/coletores/executar?rede=%20%20%20", headers=headers_admin)
    assert res_vazia.status_code == 422


def test_coletores_executar_plataforma_com_rede_sucesso():
    """O router só enfileira em `fila_coletores`; quem executa é o worker (não o app)."""
    headers_admin = _headers_usuario("gaia", plataforma=True)
    with patch("app.routers.coletores.enfileirar_coleta") as mock_enf:
        mock_enf.return_value.id = uuid.uuid4()
        res = client.post("/api/coletores/executar?rede=gaia", headers=headers_admin)
    assert res.status_code == 200
    body = res.json()
    assert body["ok"] is True
    assert body["parametros"] == {"rede": "gaia", "modulo": "ciclo"}
    assert mock_enf.call_args.kwargs["rede_id"] == "gaia"
    assert mock_enf.call_args.kwargs["modulo"] == "ciclo"


# ── Passo 4 (TEN-20): POST /api/upload exige rede e pertencimento ────────────


def test_upload_padronizado_exige_rede_obrigatoria():
    headers = _headers_usuario("rede_a")
    res_sem_rede = client.post(
        "/api/upload",
        headers=headers,
        files={"file": ("doc.pdf", io.BytesIO(b"%PDF-1.4"), "application/pdf")},
        data={"categoria": "termos"},
    )
    assert res_sem_rede.status_code == 422

    res_vazia = client.post(
        "/api/upload",
        headers=headers,
        files={"file": ("doc.pdf", io.BytesIO(b"%PDF-1.4"), "application/pdf")},
        data={"rede": "   ", "categoria": "termos"},
    )
    assert res_vazia.status_code == 422


def test_upload_padronizado_bloqueia_cross_tenant():
    res = client.post(
        "/api/upload",
        headers=_headers_usuario("rede_a"),
        files={"file": ("doc.pdf", io.BytesIO(b"%PDF-1.4"), "application/pdf")},
        data={"rede": "rede_b", "categoria": "termos"},
    )
    assert res.status_code == 403


# ── Passo 4 (TEN-21): POST /api/membros/solicitar-comite-gestor ──────────────


def test_solicitar_cg_rejeita_rede_inexistente():
    from app.services import membros_service

    membros_service._rate_limits.clear()
    res = client.post(
        "/api/membros/solicitar-comite-gestor",
        json={
            "rede": "rede_inexistente_xyz",
            "email": "candidato@ufg.br",
            "nome": "Candidato Teste",
        },
    )
    assert res.status_code == 404


def test_solicitar_cg_duplicidade_e_rate_limit():
    from app.core.database import SessionLocal
    from app.models.plataforma import SolicitacaoComiteGestor
    from app.services import membros_service

    membros_service._rate_limits.clear()
    email_teste = f"cg_teste_{uuid.uuid4().hex[:8]}@ufg.br"
    payload = {
        "rede": "demo",
        "email": email_teste,
        "nome": "Candidato CG",
        "ies": "UFG",
    }
    try:
        with patch("app.services.email_service.send_email", return_value=True):
            res1 = client.post("/api/membros/solicitar-comite-gestor", json=payload)
            assert res1.status_code == 201, res1.text

            # Duplicidade pendente -> 409
            res_dup = client.post("/api/membros/solicitar-comite-gestor", json=payload)
            assert res_dup.status_code == 409

            # Exceder rate limit (5 req/300s por IP) -> 429
            for _ in range(3):
                client.post("/api/membros/solicitar-comite-gestor", json=payload)
            res_rl = client.post("/api/membros/solicitar-comite-gestor", json=payload)
            assert res_rl.status_code == 429
    finally:
        membros_service._rate_limits.clear()
        db = SessionLocal()
        try:
            db.query(SolicitacaoComiteGestor).filter(
                SolicitacaoComiteGestor.email == email_teste
            ).delete(synchronize_session=False)
            db.commit()
        finally:
            db.close()


# ── Passo 4 (TEN-22): GET /{rede}/... bloqueia acesso cross-tenant ───────────


@pytest.mark.parametrize(
    "url",
    [
        "/api/casa/rede_b/eventos",
        "/api/configuracoes/rede_b",
        "/api/cooperacao/rede_b/acordos",
        "/api/curriculo/rede_b/disciplinas",
        "/api/diagnostico/rede_b",
        "/api/governanca/rede_b/comites",
        "/api/impacto/rede_b/parceiros",
        "/api/indicadores/rede_b",
        f"/api/lgpd/rede_b/beneficiarios/{uuid.uuid4()}/portabilidade",
        "/api/membros/rede_b",
        "/api/mobilidade/rede_b/bolsas",
        "/api/orcamento/rede_b",
        "/api/planejamento/rede_b/temas",
        "/api/producoes/rede_b/estatisticas",
        "/api/relatorios/rede_b",
    ],
)
def test_leitura_get_cross_tenant_retorna_403(url: str):
    """Usuário pertencente apenas à rede_a deve receber 403 ao ler dados da rede_b."""
    res = client.get(url, headers=_headers_usuario("rede_a"))
    assert res.status_code == 403, f"GET {url} retornou {res.status_code}: {res.text}"


# ── Passo 5 (TEN-23 e DOC-23): LGPD — MembroRedeItem e CPF coordenadores ────


def test_membro_rede_item_ignora_campos_extras_sensiveis():
    from app.schemas.membros import MembroRedeItem

    item = MembroRedeItem.model_validate(
        {
            "id": "membro@ufg.br",
            "email": "membro@ufg.br",
            "nome": "Membro Teste",
            "papel": "coord_tema",
            "cpf_hash": "segredo_hash",
            "cpf_ultimos2": "99",
            "historico": [{"acao": "interno"}],
            "campo_desconhecido": "nao_deve_vazar",
        }
    )
    dump = item.model_dump()
    assert "cpf_hash" not in dump
    assert "cpf_ultimos2" not in dump
    assert "historico" not in dump
    assert "campo_desconhecido" not in dump
    assert dump["nome"] == "Membro Teste"


def test_coordenador_cpf_hasheado_na_entrada_e_mascarado_na_saida():
    from app.schemas.planejamento import ProjetoCreate, ProjetoResponse, TemaCreate, TemaResponse

    cpf_claro = "123.456.789-01"
    tema_in = TemaCreate(nome="Clima", ods=[13], coordenador_cpf=cpf_claro)
    assert tema_in.coordenador_cpf is not None
    assert tema_in.coordenador_cpf != cpf_claro
    assert "12345678901" not in tema_in.coordenador_cpf
    # 5.5 (tarefa 85): token `<HMAC-SHA256>|<2 últimos dígitos>`; o model grava só hash e final.
    hash_cpf, final = tema_in.coordenador_cpf.split("|")
    assert len(hash_cpf) == 64 and final == "01"

    tema_out = TemaResponse(
        id=uuid.uuid4(),
        nome="Clima",
        rede_id="gaia",
        ods=[13],
        coordenador_cpf=tema_in.coordenador_cpf,
    )
    assert tema_out.coordenador_cpf == "***.***.***-01"

    # Legado em texto claro também deve sair mascarado na resposta
    proj_out_legado = ProjetoResponse(
        id="p1",
        rede_id="gaia",
        tema_id="Clima",
        titulo="Projeto 1",
        coordenador_cpf=cpf_claro,
    )
    assert proj_out_legado.coordenador_cpf == "***.***.***-01"

    # ProjetoCreate também aplica hash determinístico
    proj_in = ProjetoCreate(
        **DECLARACOES_COORDENADOR,
        tema_id="Clima",
        titulo="Projeto 1",
        coordenador_cpf=cpf_claro,
    )
    assert proj_in.coordenador_cpf == tema_in.coordenador_cpf
