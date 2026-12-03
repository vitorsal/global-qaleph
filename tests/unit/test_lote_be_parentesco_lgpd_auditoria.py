# -*- coding: utf-8 -*-
"""Testes unitários do lote [BE] (tarefas 11, 13 e 14):
- Tarefa 11: gestão de `vinculos_parentesco` e travas de bolsa em `pedidos` (`rubrica == "bolsas"`)
- Tarefa 13: mascaramento LGPD completo, filtro `coord_tema` em `pedidos` e desmascaramento para Tema/Projeto
- Tarefa 14: `papel` em `auditoria_acesso_dados`, PK string em `_extrair_pk`, rotas auditadas e resolução de papel
"""

from __future__ import annotations

import uuid
from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from app.db.session import _extrair_pk
from app.middleware import auditoria_acesso, contexto_auditoria as mw_ctx_auditoria
from app.models.auditoria import AuditoriaAcessoDados
from app.schemas.membros import VinculoParentescoCreatePayload
from app.services import (
    beneficiarios_service,
    casa_service,
    colecoes_relacionais_service,
    membros_service,
)


# ── Tarefa 11: vinculos_parentesco e travas em pedidos de bolsas ─────────────


def test_vinculo_parentesco_payload_validacao():
    p = VinculoParentescoCreatePayload(
        email_a="  Alice@UFG.BR ",
        email_b="BOB@ufg.br",
        grau=2,
        tipo="  irmao  ",
    )
    assert p.email_a == "alice@ufg.br"
    assert p.email_b == "bob@ufg.br"
    assert p.grau == 2
    assert p.tipo == "irmao"

    with pytest.raises(ValidationError):
        VinculoParentescoCreatePayload(email_a="a@ufg.br", email_b="A@ufg.br", grau=1)

    with pytest.raises(ValidationError):
        VinculoParentescoCreatePayload(email_a="a@ufg.br", email_b="b@ufg.br", grau=4)

    with pytest.raises(ValidationError):
        VinculoParentescoCreatePayload(email_a="a@ufg.br", email_b="b@ufg.br", grau=-1)


def test_crud_vinculo_parentesco_service(monkeypatch):
    monkeypatch.setattr(membros_service, "exigir_pode_gerir_rede", lambda db, user, rede: None)

    class _QueryFake:
        def __init__(self, rows):
            self._rows = rows

        def filter(self, *args, **kwargs):
            return self

        def order_by(self, *args, **kwargs):
            return self

        def first(self):
            return self._rows[0] if self._rows else None

        def all(self):
            return list(self._rows)

    class _DbFake:
        def __init__(self, rows):
            self.rows = rows
            self.added = []
            self.deleted = []
            self.committed = False

        def query(self, model):
            return _QueryFake(self.rows)

        def add(self, obj):
            self.added.append(obj)

        def delete(self, obj):
            self.deleted.append(obj)

        def commit(self):
            self.committed = True

        def refresh(self, obj):
            pass

    user = {"email": "Gestor@UFG.BR"}
    payload = VinculoParentescoCreatePayload(
        email_a="pessoa.a@ufg.br",
        email_b="pessoa.b@ufg.br",
        grau=0,
        tipo="conjuge",
    )

    # Duplicado -> 409
    db_dup = _DbFake([SimpleNamespace(id=uuid.uuid4())])
    with pytest.raises(HTTPException) as exc_dup:
        membros_service.criar_vinculo_parentesco(db_dup, "demo", payload, user)
    assert exc_dup.value.status_code == 409

    # Criação normal -> normaliza e grava declarado_por
    db_ok = _DbFake([])
    criado = membros_service.criar_vinculo_parentesco(db_ok, "DEMO", payload, user)
    assert criado["rede_id"] == "demo"
    assert criado["email_a"] == "pessoa.a@ufg.br"
    assert criado["email_b"] == "pessoa.b@ufg.br"
    assert criado["grau"] == 0
    assert criado["declarado_por"] == "gestor@ufg.br"
    assert db_ok.committed is True

    # Listagem
    db_list = _DbFake(db_ok.added)
    listado = membros_service.listar_vinculos_parentesco(db_list, "demo", user)
    assert len(listado) == 1
    assert listado[0]["tipo"] == "conjuge"

    # Remoção: UUID inválido -> 422; ausente -> 404; sucesso -> ok
    with pytest.raises(HTTPException) as exc_422:
        membros_service.remover_vinculo_parentesco(db_ok, "demo", "invalido", user)
    assert exc_422.value.status_code == 422

    with pytest.raises(HTTPException) as exc_404:
        membros_service.remover_vinculo_parentesco(db_ok, "demo", str(uuid.uuid4()), user)
    assert exc_404.value.status_code == 404

    vid = db_ok.added[0].id
    db_del = _DbFake(db_ok.added)
    res_del = membros_service.remover_vinculo_parentesco(db_del, "demo", str(vid), user)
    assert res_del["ok"] is True
    assert db_del.deleted == db_ok.added


def test_validar_conflitos_pedido_bolsa_aciona_pro_reitor_e_nepotismo(monkeypatch):
    from app.services import conflito_interesse_service, elegibilidade_service

    chamadas = []

    def _fake_pro_reitor(db, rede_id, ben):
        chamadas.append(
            ("pro_reitor", rede_id, getattr(ben, "email", None), getattr(ben, "id", None))
        )

    def _fake_conflito(db, rede_id, bolsa, ben):
        chamadas.append(
            (
                "conflito",
                rede_id,
                getattr(bolsa, "projeto_id", None),
                getattr(bolsa, "edital_interno_id", None),
                getattr(bolsa, "instituicao_id", None),
                getattr(ben, "email", None),
            )
        )

    monkeypatch.setattr(elegibilidade_service, "validar_pro_reitor_sem_bolsa", _fake_pro_reitor)
    monkeypatch.setattr(
        conflito_interesse_service, "validar_conflitos_indicacao_bolsa", _fake_conflito
    )

    ben_id = uuid.uuid4()

    class _QueryBen:
        def filter(self, *args, **kwargs):
            return self

        def first(self):
            return SimpleNamespace(id=ben_id, email="bolsista@ufg.br")

    fake_db = SimpleNamespace(query=lambda model: _QueryBen())

    # Não-bolsa: não aciona
    ped_custeio = SimpleNamespace(
        rubrica="missoes_trabalho",
        beneficiario_id=None,
        beneficiario_email="a@ufg.br",
        projeto_id="PRJ-1",
        ies="UFG",
        dados_extras={},
    )
    colecoes_relacionais_service._validar_conflitos_pedido_bolsa(fake_db, "demo", ped_custeio)
    assert chamadas == []

    # Bolsa: aciona ambos os validadores com ben e bolsa_ref resolvidos
    edital_id = str(uuid.uuid4())
    ped_bolsa = SimpleNamespace(
        rubrica="bolsas",
        beneficiario_id=None,
        beneficiario_email="BOLSISTA@UFG.BR",
        projeto_id="PRJ-1",
        ies="UFG",
        dados_extras={"edital_interno_id": edital_id},
    )
    colecoes_relacionais_service._validar_conflitos_pedido_bolsa(fake_db, "demo", ped_bolsa)
    assert chamadas == [
        ("pro_reitor", "demo", "bolsista@ufg.br", ben_id),
        ("conflito", "demo", "PRJ-1", edital_id, "UFG", "bolsista@ufg.br"),
    ]


# ── Tarefa 13: mascaramento LGPD, filtro coord_tema e desmascaramento ────────


def test_campos_sensiveis_completos_e_mascaramento_pedidos_e_beneficiarios():
    for campo in ("beneficiario_acoes_afirmativas", "data_nascimento", "procurador_nome"):
        assert campo in beneficiarios_service.CAMPOS_SENSIVEIS_BENEFICIARIO

    tema_1 = str(uuid.uuid4())
    tema_2 = str(uuid.uuid4())
    linha_base = {
        "ies": "UFG",
        "tema_id": tema_1,
        "projeto_id": "PRJ-1",
        "email": "pessoal@gmail.com",
        "beneficiario_email": "bolsista@hotmail.com",
        "beneficiario_documento": "PASS998877",
        "beneficiario_acoes_afirmativas": True,
        "data_nascimento": "1990-05-10",
        "procurador_nome": "Procurador Teste",
        "passaporte": "AB123456",
    }

    # Usuário sem gestão do Tema/Projeto/IES: tudo sensível e e-mail pessoal mascarados
    ctx_outro = {
        "email": "outro@ufg.br",
        "papel": "coord_tema",
        "tema_id": tema_2,
        "papeis": ["coord_tema"],
        "contextos": [{"papel": "coord_tema", "tema_id": tema_2}],
    }
    mascarada = beneficiarios_service.mascarar_dados_sensiveis(ctx_outro, [dict(linha_base)])[0]
    assert mascarada["beneficiario_acoes_afirmativas"] is None
    assert mascarada["data_nascimento"] is None
    assert mascarada["procurador_nome"] is None
    assert mascarada["passaporte"] is None
    assert mascarada["email"] is None
    assert mascarada["email_oculto"] is True
    assert mascarada["beneficiario_email"] is None
    assert mascarada["beneficiario_email_oculto"] is True
    assert mascarada["beneficiario_documento"] is None
    assert mascarada["dados_sensiveis_ocultos"] is True

    # Gestor do respectivo Tema (coord_tema com tema_id == tema_1): desmascarado
    ctx_tema = {
        "email": "coord@ufg.br",
        "papel": "coord_tema",
        "tema_id": tema_1,
        "papeis": ["coord_tema"],
        "contextos": [{"papel": "coord_tema", "tema_id": tema_1}],
    }
    visivel_tema = beneficiarios_service.mascarar_dados_sensiveis(ctx_tema, [dict(linha_base)])[0]
    assert visivel_tema["beneficiario_acoes_afirmativas"] is True
    assert visivel_tema["data_nascimento"] == "1990-05-10"
    assert visivel_tema["procurador_nome"] == "Procurador Teste"
    assert visivel_tema["beneficiario_email"] == "bolsista@hotmail.com"
    assert "dados_sensiveis_ocultos" not in visivel_tema

    # Gestor do respectivo Projeto (responsavel_plano_acao com projeto_id == PRJ-1): desmascarado
    ctx_proj = {
        "email": "proj@ufg.br",
        "papel": "responsavel_plano_acao",
        "projeto_id": "PRJ-1",
        "papeis": ["responsavel_plano_acao"],
        "contextos": [{"papel": "responsavel_plano_acao", "projeto_id": "PRJ-1"}],
    }
    visivel_proj = beneficiarios_service.mascarar_dados_sensiveis(ctx_proj, [dict(linha_base)])[0]
    assert visivel_proj["procurador_nome"] == "Procurador Teste"
    assert visivel_proj["beneficiario_documento"] == "PASS998877"


def test_casa_desmascaramento_para_gestor_tema_e_projeto():
    tema_1 = uuid.uuid4()
    tema_2 = uuid.uuid4()
    ctx_tema = {
        "papel": "coord_tema",
        "tema_id": str(tema_1),
        "papeis": ["coord_tema"],
        "contextos": [{"papel": "coord_tema", "tema_id": str(tema_1)}],
    }
    ctx_proj = {
        "papel": "responsavel_plano_acao",
        "projeto_id": "PRJ-10",
        "papeis": ["responsavel_plano_acao"],
        "contextos": [{"papel": "responsavel_plano_acao", "projeto_id": "PRJ-10"}],
    }
    assert casa_service.pode_ver_identificador(ctx_tema, "UFG", tema_id=tema_1) is True
    assert casa_service.pode_ver_identificador(ctx_tema, "UFG", tema_id=tema_2) is False
    assert casa_service.pode_ver_identificador(ctx_proj, "UFG", projeto_id="PRJ-10") is True
    assert casa_service.pode_ver_identificador(ctx_proj, "UFG", projeto_id="PRJ-99") is False

    itens = [
        SimpleNamespace(
            identificador="PASS1234567", instituicao_id="UFG", tema_id=tema_1, projeto_id=None
        ),
        SimpleNamespace(
            identificador="PASS7654321", instituicao_id="UFG", tema_id=tema_2, projeto_id=None
        ),
    ]
    casa_service.aplicar_mascara_presencas(ctx_tema, itens)
    assert itens[0].identificador == "PASS1234567"
    assert itens[1].identificador == "•••321"


def test_filtrar_pedidos_coord_tema_por_tema_id_e_projeto():
    t1 = uuid.uuid4()
    t2 = uuid.uuid4()

    class _QueryProj:
        def filter(self, *args, **kwargs):
            return self

        def all(self):
            return [("PRJ-T1", t1), ("PRJ-T2", t2)]

    fake_db = SimpleNamespace(query=lambda *a: _QueryProj())
    ctx_coord = {
        "email": "coord@ufg.br",
        "papel": "coord_tema",
        "tema_id": str(t1),
        "papeis": ["coord_tema"],
        "contextos": [{"papel": "coord_tema", "tema_id": str(t1)}],
    }
    pedidos = [
        {"id": "1", "tema_id": str(t1), "projeto_id": None},
        {"id": "2", "tema_id": str(t2), "projeto_id": None},
        {"id": "3", "tema_id": None, "projeto_id": "PRJ-T1"},
        {"id": "4", "tema_id": None, "projeto_id": "PRJ-T2"},
    ]
    filtrados = colecoes_relacionais_service._filtrar_pedidos_escopo(
        fake_db, "demo", ctx_coord, pedidos
    )
    assert [p["id"] for p in filtrados] == ["1", "3"]


# ── Tarefa 14: trilha de auditoria ───────────────────────────────────────────


def test_auditoria_acesso_dados_possui_papel_e_rotas_completas():
    assert hasattr(AuditoriaAcessoDados, "papel")

    uid = str(uuid.uuid4())
    assert auditoria_acesso._match_rota_pessoal("/api/demo/pedidos") == ("pedidos", "demo", None)
    assert auditoria_acesso._match_rota_pessoal(f"/api/demo/pedidos/{uid}") == (
        "pedidos",
        "demo",
        uid,
    )
    assert auditoria_acesso._match_rota_pessoal("/api/relatorios/demo/exportar") == (
        "relatorios",
        "demo",
        None,
    )
    assert auditoria_acesso._match_rota_pessoal(
        "/api/relatorios/demo/AVALIACAO_FINAL/exportar"
    ) == (
        "relatorios",
        "demo",
        "AVALIACAO_FINAL",
    )
    assert auditoria_acesso._match_rota_pessoal(f"/api/files/{uid}") == ("arquivos", None, uid)
    assert auditoria_acesso._match_rota_pessoal("/api/uploads-protegido/demo/termos/doc.pdf") == (
        "arquivos",
        "demo",
        "termos/doc.pdf",
    )
    assert auditoria_acesso._match_rota_pessoal("/api/casa/demo/estrangeiros/contagem") is None

    assert auditoria_acesso._operacao_por_rota("/api/relatorios/demo/exportar") == "EXPORT"
    assert auditoria_acesso._operacao_por_rota(f"/api/files/{uid}") == "DOWNLOAD"
    assert (
        auditoria_acesso._operacao_por_rota("/api/uploads-protegido/demo/termos/a.pdf")
        == "DOWNLOAD"
    )
    assert auditoria_acesso._operacao_por_rota("/api/demo/pedidos") == "READ"


def test_extrair_pk_aceita_uuid_e_pk_string():
    uid = uuid.uuid4()
    obj_uuid = SimpleNamespace(__mapper__=None)
    # Usa modelos reais para validar inspect(type(obj))
    from app.models.acesso import Pedido
    from app.models.orcamento import Orcamento
    from app.models.rede import Projeto, Rede

    p = Pedido(id=uid, rede_id="demo")
    orc = Orcamento(id="orc_demo_2026_bolsas", rede_id="demo", rubrica="bolsas")
    prj = Projeto(id="PRJ-2026-01", rede_id="demo", titulo="Projeto 1")
    rede = Rede(id="gaia", nome="Rede GAIA")

    assert _extrair_pk(p) == str(uid)
    assert _extrair_pk(orc) == "orc_demo_2026_bolsas"
    assert _extrair_pk(prj) == "PRJ-2026-01"
    assert _extrair_pk(rede) == "gaia"


def test_resolver_papel_requisicao_em_contexto_auditoria(monkeypatch):
    from starlette.requests import Request

    def _req(path: str, headers: list[tuple[bytes, bytes]] | None = None) -> Request:
        return Request(
            {
                "type": "http",
                "method": "POST",
                "path": path,
                "query_string": b"",
                "headers": headers or [],
            }
        )

    assert (
        mw_ctx_auditoria._resolver_papel_requisicao(_req("/api/demo/pedidos"), {"plataforma": True})
        == "plataforma"
    )
    assert (
        mw_ctx_auditoria._resolver_papel_requisicao(
            _req("/api/demo/pedidos"),
            {"papel": "coord_tema"},
        )
        == "coord_tema"
    )

    class _FakeDb:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            pass

        def execute(self, stmt, params):
            return SimpleNamespace(scalar=lambda: "comite_gestor")

    monkeypatch.setattr(mw_ctx_auditoria, "SessionLocal", lambda: _FakeDb())
    assert (
        mw_ctx_auditoria._resolver_papel_requisicao(
            _req("/api/membros/cadastrar"),
            {"email": "membro@ufg.br"},
        )
        == "comite_gestor"
    )
