# -*- coding: utf-8 -*-
"""Testes unitários para o lote BE (tarefas 5, 7 e 9):
- Tarefa 5: remoção de fallback hardcoded "UFG" em `mobilidade_service.py`
- Tarefa 7: multi-papel (`papeis`/`contextos`/`X-Contexto-Ativo`), união aditiva e vínculo por `id`
- Tarefa 9: perfil Coordenador de Projeto (`responsavel_plano_acao`) e unificação sem Projetos
"""

import uuid
from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from app.core.security import exigir_escopo_ies
from app.schemas.auth import SessaoMembroResponse
from app.schemas.membros import AlterarMembroPayload, DesativarMembroPayload
from app.services import (
    aprovacao_pedidos,
    auth_service,
    beneficiarios_service,
    casa_service,
    colecoes_relacionais_service,
    membros_repo,
    membros_service,
    mobilidade_service,
    orcamento_service,
)


# ── Tarefa 5: Multi-rede sem fallback hardcoded "UFG" ────────────────────────


def test_extrair_item_execucao_sem_fallback_ufg():
    item_sem_ies = mobilidade_service._extrair_item_execucao_do_pedido(
        "p-1",
        {"rubrica": "bolsas", "item": "Doutorado Sanduíche", "valor": 1000},
    )
    assert item_sem_ies is not None
    assert item_sem_ies.instituicao_id is None

    item_rede_ativa = mobilidade_service._extrair_item_execucao_do_pedido(
        "p-2",
        {"rubrica": "bolsas", "item": "Doutorado Sanduíche", "valor": 1000},
        ies_padrao="UNICAMP",
    )
    assert item_rede_ativa is not None
    assert item_rede_ativa.instituicao_id == "UNICAMP"

    item_projeto = mobilidade_service._extrair_item_execucao_do_pedido(
        "p-3",
        {"rubrica": "missoes_trabalho", "item": "Missão", "projeto_id": "proj-usp"},
        ies_padrao="UNICAMP",
        projeto_ies_map={"proj-usp": "USP"},
    )
    assert item_projeto is not None
    assert item_projeto.instituicao_id == "USP"


def test_obter_painel_execucao_deriva_ies_sem_ufg(monkeypatch):
    class _FakeQuery:
        def __init__(self, rows):
            self._rows = rows

        def filter(self, *args, **kwargs):
            return self

        def all(self):
            return self._rows

    class _FakeDB:
        def query(self, *models):
            if len(models) == 2:
                return _FakeQuery([("proj-1", "UFRJ")])
            nome = getattr(models[0], "__name__", str(models[0]))
            if "BolsaMobilidade" in nome:
                return _FakeQuery([])
            if "MissaoTrabalho" in nome:
                return _FakeQuery(
                    [
                        SimpleNamespace(
                            id=uuid.uuid4(),
                            origem_registro="MANUAL_EXTERNO",
                            titulo="Missão 1",
                            membro_nome="Docente",
                            instituicao_id=None,
                            duracao_dias=10,
                            valor_total=5000,
                            tema_id=None,
                            projeto_id="proj-1",
                            data_inicio=None,
                            data_fim=None,
                            pais_destino="Alemanha",
                        ),
                        SimpleNamespace(
                            id=uuid.uuid4(),
                            origem_registro="MANUAL_EXTERNO",
                            titulo="Missão 2",
                            membro_nome="Docente 2",
                            instituicao_id=None,
                            duracao_dias=10,
                            valor_total=4000,
                            tema_id=None,
                            projeto_id=None,
                            data_inicio=None,
                            data_fim=None,
                            pais_destino="França",
                        ),
                    ]
                )
            return _FakeQuery([])

    monkeypatch.setattr(
        "app.services.pedidos_repo.listar_dicts",
        lambda db, rede: [{"id": "ped-1", "rubrica": "bolsas", "item": "Doutorado Sanduíche"}],
    )
    monkeypatch.setattr(
        "app.services.governanca_service.obter_ies_coordenadora",
        lambda db, rede: "UNESP",
    )
    monkeypatch.setattr(
        mobilidade_service,
        "aplicar_filtros_cruzados",
        lambda q, *a, **kw: q,
    )

    painel = mobilidade_service.obter_painel_execucao(_FakeDB(), "rede_teste")
    por_item = {it.id: it.instituicao_id for it in painel.itens_em_execucao}
    assert por_item["ped-1"] == "UNESP"
    missao_vals = [it.instituicao_id for it in painel.itens_em_execucao if it.tipo == "missao"]
    assert "UFRJ" in missao_vals
    assert "UNESP" in missao_vals
    assert "UFG" not in por_item.values()


# ── Tarefa 7: Multi-papel, X-Contexto-Ativo, União Aditiva e Vínculo por ID ──


def test_resolver_sessao_membro_respeita_contexto_ativo_e_expoe_papeis(monkeypatch):
    id1 = uuid.uuid4()
    id2 = uuid.uuid4()
    v1 = SimpleNamespace(
        id=id1,
        email="docente@usp.br",
        nome="Profa. Ana",
        papel="representante_programa",
        funcao_rede="representante_programa",
        cargo=None,
        ies_origem="USP",
        tema_id=None,
        projeto_id=None,
        ppg=None,
        lattes=None,
        orcid=None,
        cpf_hash=None,
        cpf_ultimos2=None,
        motivo_saida=None,
        status=None,
        cadastrado_por=None,
        desativado_por=None,
        suspenso_por=None,
        documento_prazo=None,
        data_inicio=None,
        data_fim=None,
        documento=None,
        ativo=True,
        historico=[],
        suspenso_em=None,
        cadastrado_em=None,
        atualizado_em=None,
    )
    v2 = SimpleNamespace(
        **{
            **v1.__dict__,
            "id": id2,
            "papel": "coord_tema",
            "funcao_rede": "coord_tema",
            "ies_origem": None,
            "tema_id": uuid.uuid4(),
        }
    )

    monkeypatch.setattr(membros_repo, "listar_contextos", lambda db, rede, email: [v1, v2])

    class _FakeDB:
        def execute(self, *args, **kwargs):
            return SimpleNamespace(fetchone=lambda: ("USP",))

    sessao = auth_service.resolver_sessao_membro(
        email="docente@usp.br",
        rede="rede_x",
        is_plataforma=False,
        db=_FakeDB(),
        user_claims={"contexto_ativo": str(id2)},
    )
    resp = SessaoMembroResponse(**sessao)
    assert resp.papel == "coord_tema"
    assert resp.contexto_id == str(id2)
    assert resp.papeis == ["coord_tema", "representante_programa"]
    assert len(resp.contextos) == 2


def test_uniao_aditiva_em_escopo_ies_mascaramento_e_aprovacao():
    # Contexto ativo = representante_programa (UFG), mas usuário também é comite_gestor -> sem trava de IES
    ctx_gestor = {
        "papel": "representante_programa",
        "ies_origem": "UFG",
        "papeis": ["comite_gestor", "representante_programa"],
        "contextos": [
            {"id": "1", "papel": "representante_programa", "ies_origem": "UFG"},
            {"id": "2", "papel": "comite_gestor", "ies_origem": None},
        ],
    }
    assert exigir_escopo_ies(ctx_gestor, "USP") == "USP"
    assert beneficiarios_service.pode_ver_dados_sensiveis(ctx_gestor, {"ies": "USP"}) is True
    assert casa_service.pode_ver_identificador(ctx_gestor, "USP") is True

    # Contexto ativo = beneficiario, mas usuário também é representante_programa (UFG) -> trava IES UFG aplicada!
    ctx_rep_ben = {
        "papel": "beneficiario",
        "ies_origem": None,
        "papeis": ["beneficiario", "representante_programa"],
        "contextos": [
            {"id": "1", "papel": "beneficiario", "ies_origem": None},
            {"id": "2", "papel": "representante_programa", "ies_origem": "UFG"},
        ],
    }
    assert exigir_escopo_ies(ctx_rep_ben, "UFG") == "UFG"
    with pytest.raises(HTTPException) as exc:
        exigir_escopo_ies(ctx_rep_ben, "USP")
    assert exc.value.status_code == 403
    assert beneficiarios_service.pode_ver_dados_sensiveis(ctx_rep_ben, {"ies": "UFG"}) is True
    assert casa_service.pode_ver_identificador(ctx_rep_ben, "UFG") is True

    # Aprovação: usuário com contexto ativo = beneficiario, mas também é comite_administrativo -> pode decidir
    ctx_aprov = {
        "email": "gestor@ufg.br",
        "papel": "beneficiario",
        "papeis": ["beneficiario", "comite_administrativo"],
    }
    fake_db_aprov = SimpleNamespace(
        query=lambda *a: SimpleNamespace(
            filter=lambda *x: SimpleNamespace(
                filter=lambda *y: SimpleNamespace(first=lambda: None),
                first=lambda: None,
            )
        )
    )
    aprovacao_pedidos.validar_decisao_pedido(
        db=fake_db_aprov,
        rede="demo",
        ctx=ctx_aprov,
        user={"email": "gestor@ufg.br"},
        dados={"status": "aprovado", "solicitante_email": "outro@ufg.br"},
    )


def test_editar_e_desativar_vinculo_individual_por_id(monkeypatch):
    id_a = uuid.uuid4()
    id_b = uuid.uuid4()
    registros = {
        str(id_a): {
            "id": "m@ufg.br",
            "uid": "m@ufg.br",
            "vinculo_id": str(id_a),
            "email": "m@ufg.br",
            "nome": "Membro",
            "papel": "representante_programa",
            "ies_origem": "UFG",
            "ativo": True,
            "historico": [],
        },
        str(id_b): {
            "id": "m@ufg.br",
            "uid": "m@ufg.br",
            "vinculo_id": str(id_b),
            "email": "m@ufg.br",
            "nome": "Membro",
            "papel": "coord_tema",
            "tema_id": str(uuid.uuid4()),
            "ativo": True,
            "historico": [],
        },
    }

    monkeypatch.setattr(membros_service, "exigir_pode_gerir_rede", lambda db, user, rede: None)
    monkeypatch.setattr(membros_service, "_sincronizar_membro_comite", lambda *a, **kw: None)
    monkeypatch.setattr(membros_service, "dispatch", lambda *a, **kw: None)
    monkeypatch.setattr(
        membros_repo,
        "obter_dict_por_id",
        lambda db, rede, vid: dict(registros[str(vid)]) if str(vid) in registros else None,
    )

    def _fake_salvar(db, rede, dados, commit=True):
        registros[str(dados["vinculo_id"])] = dict(dados)
        return SimpleNamespace(
            **{k: v for k, v in dados.items() if k not in ("vinculo_id", "id")},
            id=uuid.UUID(dados["vinculo_id"]),
        )

    monkeypatch.setattr(membros_repo, "salvar", _fake_salvar)

    class _FakeDB:
        def query(self, *a):
            return SimpleNamespace(
                join=lambda *x: SimpleNamespace(filter=lambda *y: SimpleNamespace(all=lambda: []))
            )

        def rollback(self):
            pass

    res_alt = membros_service.alterar_membro(
        _FakeDB(),
        AlterarMembroPayload(rede="demo", vinculo_id=id_b, cargo="Coordenador Titular"),
        {"email": "admin@ufg.br"},
    )
    assert res_alt["ok"] is True
    assert registros[str(id_b)]["cargo"] == "Coordenador Titular"
    assert registros[str(id_a)].get("cargo") is None

    res_des = membros_service.desativar_membro(
        _FakeDB(),
        DesativarMembroPayload(rede="demo", vinculo_id=id_b, motivo_saida="Término"),
        {"email": "admin@ufg.br"},
    )
    assert res_des["ok"] is True
    assert registros[str(id_b)]["ativo"] is False
    assert registros[str(id_a)]["ativo"] is True


# ── Tarefa 9: Coordenador de Projeto e unificação sem Projetos ───────────────


def test_responsavel_plano_acao_bloqueado_quando_nao_ha_projetos(monkeypatch):
    monkeypatch.setattr(
        orcamento_service,
        "rede_possui_projetos_no_exercicio",
        lambda db, rede, exercicio=None: False,
    )
    with pytest.raises(HTTPException) as exc:
        membros_service._validar_papel_responsavel_plano_acao(
            db=None, rede="demo", papel="responsavel_plano_acao"
        )
    assert exc.value.status_code == 422
    assert "Coordenação de Tema" in exc.value.detail


def test_pedido_coordenador_projeto_regras_9_3_e_9_10(monkeypatch):
    monkeypatch.setattr(
        orcamento_service,
        "rede_possui_projetos_no_exercicio",
        lambda db, rede, exercicio=None: True,
    )
    monkeypatch.setattr(
        orcamento_service,
        "projetos_do_coordenador",
        lambda db, rede, ctx: {"proj-1"},
    )

    ctx_coord_proj = {
        "email": "coord_proj@ufg.br",
        "papel": "responsavel_plano_acao",
        "projeto_id": "proj-1",
        "papeis": ["responsavel_plano_acao"],
    }

    class _FakeDB:
        def query(self, *a):
            return SimpleNamespace(
                filter=lambda *x: SimpleNamespace(
                    first=lambda: SimpleNamespace(tema_id=uuid.uuid4())
                )
            )

    # 1. Rubrica não permitida (bolsas) -> 403
    with pytest.raises(HTTPException) as exc_rub:
        colecoes_relacionais_service._validar_e_enquadrar_pedido_coord_projeto(
            _FakeDB(),
            "demo",
            ctx_coord_proj,
            {"rubrica": "bolsas", "projeto_id": "proj-1", "ano": 2026, "valor": 1000},
        )
    assert exc_rub.value.status_code == 403

    # 2. Projeto de outro coordenador -> 403
    with pytest.raises(HTTPException) as exc_proj:
        colecoes_relacionais_service._validar_e_enquadrar_pedido_coord_projeto(
            _FakeDB(),
            "demo",
            ctx_coord_proj,
            {
                "rubrica": "manutencao_projetos",
                "projeto_id": "proj-outro",
                "ano": 2026,
                "valor": 1000,
            },
        )
    assert exc_proj.value.status_code == 403

    # 3. Custeio acima do saldo do Projeto -> 422
    def _saldo_insuficiente(db, rede, proj_id, rub, ex, val, excluir_pedido_id=None):
        if val > 5000:
            raise HTTPException(status_code=422, detail="Saldo insuficiente do Projeto")
        return {"disponivel": 5000.0, "orcamento_ids": ["orc-1"]}

    monkeypatch.setattr(
        orcamento_service, "validar_custeio_projeto_coordenador", _saldo_insuficiente
    )

    with pytest.raises(HTTPException) as exc_saldo:
        colecoes_relacionais_service._validar_e_enquadrar_pedido_coord_projeto(
            _FakeDB(),
            "demo",
            ctx_coord_proj,
            {"rubrica": "manutencao_projetos", "ano": 2026, "valor": 8000, "status": "enviado"},
        )
    assert exc_saldo.value.status_code == 422

    # 4. Custeio válido em Missões de trabalho -> preenche projeto_id automaticamente e passa
    payload_ok = {"rubrica": "missoes_trabalho", "ano": 2026, "valor": 3000, "status": "enviado"}
    colecoes_relacionais_service._validar_e_enquadrar_pedido_coord_projeto(
        _FakeDB(), "demo", ctx_coord_proj, payload_ok
    )
    assert payload_ok["projeto_id"] == "proj-1"

    # 5. Submissão Form 9.10 (prest_em_analise) -> passa
    pedido_atual = SimpleNamespace(
        id=uuid.uuid4(),
        projeto_id="proj-1",
        rubrica="manutencao_projetos",
        ano=2026,
        valor=3000,
        tema_id=uuid.uuid4(),
        status="prest_pendente",
        dados_extras={},
    )
    colecoes_relacionais_service._validar_e_enquadrar_pedido_coord_projeto(
        _FakeDB(),
        "demo",
        ctx_coord_proj,
        {"status": "prest_em_analise"},
        atual=pedido_atual,
    )


def test_registrar_despesa_restringe_coord_projeto_a_devolucao_gru(monkeypatch):
    monkeypatch.setattr(
        "app.core.security.usuario_eh_plataforma",
        lambda u: False,
    )
    monkeypatch.setattr(
        "app.core.security.resolver_contexto_acesso",
        lambda db, u, r: {
            "email": "cp@ufg.br",
            "papel": "responsavel_plano_acao",
            "projeto_id": "proj-1",
            "papeis": ["responsavel_plano_acao"],
        },
    )
    with pytest.raises(HTTPException) as exc:
        orcamento_service.registrar_despesa(
            db=None,
            rede="demo",
            payload={"tipo_despesa": "custeio", "valor": 100},
            user={"email": "cp@ufg.br"},
        )
    assert exc.value.status_code == 403
    assert "GRU" in exc.value.detail
