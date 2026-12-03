# -*- coding: utf-8 -*-
"""
test_onda7_rbac_acesso.py — Testes dos 7 perfis oficiais, RBAC, escopo por IES/responsável,
promoção Google Admin via ADMIN_EMAILS e seletor de simulação em dev.
"""

import uuid
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.core.config import settings
from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models.acesso import PAPEIS_MEMBRO
from app.models.rede import PlanoAcao
from app.models.usuario import Usuario
from app.schemas.membros import PAPEIS_VALIDOS


client = TestClient(app)


def _headers(
    *,
    email: str = "tester@ufg.br",
    nome: str = "Tester",
    rede: str | None = None,
    plataforma: bool = False,
    plataforma_real: bool = False,
    papel: str | None = None,
    dev_papel_simulado: str | None = None,
    dev_ies_simulada: str | None = None,
) -> dict[str, str]:
    dados: dict = {
        "sub": email,
        "email": email,
        "nome": nome,
        "plataforma": plataforma,
    }
    if rede:
        dados["rede"] = rede
    if plataforma_real:
        dados["plataforma_real"] = True
    if papel:
        dados["papel"] = papel
    if dev_papel_simulado:
        dados["dev_papel_simulado"] = dev_papel_simulado
    if dev_ies_simulada:
        dados["dev_ies_simulada"] = dev_ies_simulada
    return {"Authorization": f"Bearer {criar_jwt(dados)}"}


def test_papeis_oficiais_sem_legados():
    esperados = {
        "comite_administrativo",
        "comite_gestor",
        "coord_tema",
        "representante_programa",
        "responsavel_plano_acao",
        "beneficiario",
    }
    assert set(PAPEIS_MEMBRO) == esperados
    assert set(PAPEIS_VALIDOS) == esperados
    for legado in ("coord_projeto", "representante_ppg", "tecnico", "leitor"):
        assert legado not in PAPEIS_MEMBRO
        assert legado not in PAPEIS_VALIDOS


def test_google_login_promove_admin_por_admin_emails(monkeypatch):
    email_admin = f"admin_google_{uuid.uuid4().hex[:8]}@ufg.br"
    monkeypatch.setattr(settings, "ADMIN_EMAILS", email_admin)
    db = SessionLocal()
    try:
        with patch(
            "app.core.security.verificar_token_google",
            return_value={
                "email": email_admin,
                "sub": "google-sub-123",
                "name": "Admin Google",
                "picture": None,
                "email_verified": True,
            },
        ):
            res = client.post("/api/auth/google", json={"credential": "fake-token", "rede": "demo"})
        assert res.status_code == 200, res.text
        body = res.json()
        assert body["usuario"]["plataforma"] is True
        assert body["sessao"]["plataforma"] is True
    finally:
        db.query(Usuario).filter(Usuario.email == email_admin).delete(synchronize_session=False)
        db.commit()
        db.close()


def test_dev_simular_papel_alterna_entre_seis_papeis_e_volta_para_plataforma():
    headers_admin = _headers(email="admin@qaleph.io", plataforma=True, plataforma_real=True)

    # 1. Alterna para representante_programa
    res_rep = client.post(
        "/api/auth/dev-simular-papel",
        headers=headers_admin,
        json={"papel": "representante_programa", "rede": "demo", "ies_origem": "UFG"},
    )
    assert res_rep.status_code == 200, res_rep.text
    body_rep = res_rep.json()
    assert body_rep["sessao"]["papel"] == "representante_programa"
    assert body_rep["sessao"]["plataforma"] is False
    assert body_rep["sessao"]["simulacao_ativa"] is True
    assert body_rep["sessao"]["simulacao_disponivel"] is True
    assert body_rep["sessao"]["ies_origem"] == "UFG"

    # Enquanto simulando representante_programa, não deve acessar rota exclusiva de plataforma
    token_rep = body_rep["token"]
    res_plat = client.get("/api/redes/", headers={"Authorization": f"Bearer {token_rep}"})
    assert res_plat.status_code == 403

    # 2. Retorna para Admin do Sistema ('plataforma') usando o token simulado (plataforma_real=True)
    res_volta = client.post(
        "/api/auth/dev-simular-papel",
        headers={"Authorization": f"Bearer {token_rep}"},
        json={"papel": "plataforma", "rede": "demo"},
    )
    assert res_volta.status_code == 200, res_volta.text
    body_volta = res_volta.json()
    assert body_volta["sessao"]["plataforma"] is True
    assert body_volta["sessao"]["simulacao_ativa"] is False


def test_dev_simular_papel_bloqueado_para_nao_admin_e_em_producao(monkeypatch):
    headers_comum = _headers(
        email="docente@ufg.br",
        plataforma=False,
        plataforma_real=False,
        dev_papel_simulado="coord_tema",
    )
    res = client.post(
        "/api/auth/dev-simular-papel",
        headers=headers_comum,
        json={"papel": "comite_gestor", "rede": "demo"},
    )
    assert res.status_code == 403

    headers_admin = _headers(email="admin@qaleph.io", plataforma=True, plataforma_real=True)
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    monkeypatch.setattr(settings, "DEBUG", False)
    res_prod = client.post(
        "/api/auth/dev-simular-papel",
        headers=headers_admin,
        json={"papel": "beneficiario", "rede": "demo"},
    )
    assert res_prod.status_code == 403


def test_comite_gestor_e_administrativo_podem_gerir_membros_e_aprovar_pedidos():
    from app.services.redes_service import exigir_pode_gerir_rede

    db = SessionLocal()
    try:
        user_cg = {
            "sub": "cg@ufg.br",
            "email": "cg@ufg.br",
            "plataforma": False,
            "plataforma_real": True,
            "dev_papel_simulado": "comite_gestor",
        }
        user_ca = {
            "sub": "ca@ufg.br",
            "email": "ca@ufg.br",
            "plataforma": False,
            "plataforma_real": True,
            "dev_papel_simulado": "comite_administrativo",
        }
        exigir_pode_gerir_rede(db, user_cg, "demo")
        exigir_pode_gerir_rede(db, user_ca, "demo")
    finally:
        db.close()

    # Representante de Programa não pode aprovar pedido
    headers_rep = _headers(
        email="rep@ufg.br",
        plataforma=False,
        plataforma_real=True,
        dev_papel_simulado="representante_programa",
        dev_ies_simulada="UFG",
    )
    res_aprovar = client.post(
        "/api/demo/pedidos",
        headers=headers_rep,
        json={"ies": "UFG", "status": "aprovado", "valor": 1000},
    )
    assert res_aprovar.status_code == 403


def test_representante_programa_escopo_ies_e_bloqueios():
    headers_rep = _headers(
        email="rep@ufg.br",
        plataforma=False,
        plataforma_real=True,
        dev_papel_simulado="representante_programa",
        dev_ies_simulada="UFG",
    )

    # Bloqueado ao tentar escrever em outra IES (UFRRJ)
    res_outra_ies = client.post(
        "/api/curriculo/demo/disciplinas",
        headers=headers_rep,
        json={
            "ppg_id": "PPG-TEST",
            "instituicao_id": "UFRRJ",
            "nome": "Global Science",
            "idioma": "Inglês",
            "ano_letivo": 2026,
            "semestre": 1,
            "matriculados": 10,
        },
    )
    assert res_outra_ies.status_code == 403

    # Bloqueado ao tentar escrever no Plano de Ação ou Orçamento/Envelopes
    res_plano = client.post(
        "/api/planejamento/demo/temas",
        headers=headers_rep,
        json={"nome": "Tema Proibido", "ods": [4]},
    )
    assert res_plano.status_code == 403

    res_orc = client.post(
        "/api/orcamento/demo/parametros",
        headers=headers_rep,
        json={"ppgs_total": 10},
    )
    assert res_orc.status_code == 403


def test_responsavel_plano_acao_edita_apenas_sua_acao():
    db = SessionLocal()
    from app.models import Tema

    tema_rbac = (
        db.query(Tema).filter(Tema.rede_id == "demo", Tema.nome == "Tema Teste RBAC").first()
    )
    criou_tema = False
    if not tema_rbac:
        tema_rbac = Tema(id=uuid.uuid4(), rede_id="demo", nome="Tema Teste RBAC")
        db.add(tema_rbac)
        db.flush()
        criou_tema = True

    acao_prop = PlanoAcao(
        id=uuid.uuid4(),
        rede_id="demo",
        tema_id=tema_rbac.id,
        tema_nome="Tema Teste RBAC",
        titulo="Ação Própria",
        responsavel="Maria Responsável",
        progresso=10,
    )
    acao_outra = PlanoAcao(
        id=uuid.uuid4(),
        rede_id="demo",
        tema_id=tema_rbac.id,
        tema_nome="Tema Teste RBAC",
        titulo="Ação de Outro",
        responsavel="João Outro",
        progresso=10,
    )
    db.add(acao_prop)
    db.add(acao_outra)
    db.commit()

    try:
        headers_resp = _headers(
            email="maria@ufg.br",
            nome="Maria Responsável",
            plataforma=False,
            plataforma_real=True,
            dev_papel_simulado="responsavel_plano_acao",
        )

        # Pode editar a ação sob sua responsabilidade
        res_ok = client.put(
            f"/api/planejamento/demo/planos/{acao_prop.id}",
            headers=headers_resp,
            json={"progresso": 50},
        )
        assert res_ok.status_code == 200, res_ok.text
        assert res_ok.json()["progresso"] == 50

        # Não pode editar ação de outro responsável
        res_neg = client.put(
            f"/api/planejamento/demo/planos/{acao_outra.id}",
            headers=headers_resp,
            json={"progresso": 99},
        )
        assert res_neg.status_code == 403

        # Não pode criar novas ações nem escrever em pedidos/currículo
        res_criar = client.post(
            "/api/planejamento/demo/planos",
            headers=headers_resp,
            json={"tema_nome": "Tema Teste RBAC", "titulo": "Nova"},
        )
        assert res_criar.status_code == 403

        res_ped = client.post(
            "/api/demo/pedidos",
            headers=headers_resp,
            json={"ies": "UFG", "valor": 500},
        )
        assert res_ped.status_code == 403
    finally:
        db.query(PlanoAcao).filter(PlanoAcao.id.in_([acao_prop.id, acao_outra.id])).delete(
            synchronize_session=False
        )
        if criou_tema:
            db.query(Tema).filter(Tema.id == tema_rbac.id).delete(synchronize_session=False)
        db.commit()
        db.close()


def test_beneficiario_restrito_aos_proprios_dados_e_pedidos():
    headers_ben = _headers(
        email="bolsista@ufg.br",
        nome="Bolsista Teste",
        plataforma=False,
        plataforma_real=True,
        dev_papel_simulado="beneficiario",
    )

    assert client.get("/api/demo/beneficiarios", headers=headers_ben).status_code == 403
    assert (
        client.post("/api/curriculo/demo/disciplinas", headers=headers_ben, json={}).status_code
        == 403
    )
    assert (
        client.post(
            "/api/demo/pedidos",
            headers=headers_ben,
            json={"ies": "UFG", "status": "aprovado"},
        ).status_code
        == 403
    )
    assert client.put("/api/configuracoes/demo", headers=headers_ben, json={}).status_code == 403
    assert (
        client.post(
            "/api/diagnostico/demo/swot", headers=headers_ben, json={"dados": {}}
        ).status_code
        == 403
    )
    assert (
        client.post("/api/cooperacao/demo/acordos", headers=headers_ben, json={}).status_code == 403
    )
    assert (
        client.post("/api/impacto/demo/parceiros", headers=headers_ben, json={}).status_code == 403
    )


def test_rbac_cooperacao_impacto_diagnostico_configuracoes():
    headers_rep = _headers(
        email="rep@ufg.br",
        plataforma=False,
        plataforma_real=True,
        dev_papel_simulado="representante_programa",
        dev_ies_simulada="UFG",
    )
    assert client.put("/api/configuracoes/demo", headers=headers_rep, json={}).status_code == 403
    assert (
        client.post(
            "/api/diagnostico/demo/swot", headers=headers_rep, json={"dados": {}}
        ).status_code
        == 403
    )

    res_coop = client.post(
        "/api/cooperacao/demo/acordos",
        headers=headers_rep,
        json={
            "instituicao_id": "UFRRJ",
            "nome_parceiro": "Univ. Porto",
            "pais": "Portugal",
        },
    )
    assert res_coop.status_code == 403

    res_imp = client.post(
        "/api/impacto/demo/parceiros",
        headers=headers_rep,
        json={
            "instituicao_id": "UFRRJ",
            "tema_id": "Tema 1",
            "nome_entidade": "Empresa X",
            "tipo_entidade": "EMPRESA",
            "justificativa": "Parceria tecnológica para pesquisa aplicada.",
        },
    )
    assert res_imp.status_code == 403


def test_uploads_protegidos_exigem_auth_e_pertencimento(tmp_path, monkeypatch):
    from app.services import storage_service

    monkeypatch.setattr(settings, "UPLOAD_DIR", str(tmp_path))
    pasta = tmp_path / "demo" / "termos"
    pasta.mkdir(parents=True)
    arquivo = pasta / "teste.pdf"
    arquivo.write_bytes(b"%PDF-1.4\n%%EOF\n")

    with TestClient(app) as anon_client:
        assert anon_client.get("/api/uploads-protegido/demo/termos/teste.pdf").status_code == 401

    client.cookies.clear()
    res_cross = client.get(
        "/api/uploads-protegido/demo/termos/teste.pdf",
        headers=_headers(email="outro@ufrrj.br", rede="rede_b", plataforma=False),
    )
    assert res_cross.status_code == 403

    with patch.object(storage_service, "obter_caminho_arquivo", return_value=str(arquivo)):
        res_ok = client.get(
            "/api/uploads-protegido/demo/termos/teste.pdf",
            headers={
                **_headers(email="admin@qaleph.io", plataforma=True),
                "X-Nginx-Accel": "1",
            },
        )
    assert res_ok.status_code == 200
    assert res_ok.headers.get("X-Accel-Redirect") == "/_protected_uploads/demo/termos/teste.pdf"
