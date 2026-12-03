# -*- coding: utf-8 -*-
"""
test_onda3_validacoes_backend.py — Testes automatizados dos itens da Onda 3 e 2.10:
  - 3.1 / 3.2 / 3.10: Checklist das 22 vedações do Manual AUXPE, contrato plano de despesa e F-04
  - 3.3 / 3.11 / 3.13: Cálculo Anexos VI/VII, catálogos normativos, renovação 36m (F-23) e N-01
  - 3.4 / 2.10: Remoção de DimensaoBaseline e correção de gravar_indicador + AdaptadorBaselineItem
  - 3.5: Endpoints e validadores anteriormente órfãos (PedidoPayload, SolicitacaoBolsa, ComposicaoRede)
  - 3.6: Travas pessoais e acumulação (D-05..D-08, D-12, D-14, F-20, F-26)
  - 3.7: TipoMarcoEnum (11 valores) e cálculo automático de prazos anuais/final/projeto/desistência
  - 3.8: Campos antes descartados em Tema, Reunião, EditalInterno e AcordoCooperacaoUpdate
  - 3.9: Filtros SQL tema_id/ano nas 7 rotas GET
  - 3.12: Código morto removido (V-01, V-03) e hook on_producao_write conectado (V-02)
  - Estreitamento ck_eventos_iah_publico_internacional no PostgreSQL
"""

import uuid
from datetime import date
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app import models
from app.core.database import SessionLocal
from app.core.security import criar_jwt, gerar_hash_cpf
from app.main import app
from app.models import (
    BeneficiarioRede,
    BolsaMobilidade,
    CatalogoCidadeAltoCusto,
    CatalogoPaisMoeda,
    CatalogoValorBeneficio,
    DiagnosticoIes,
    EventoIaH,
    MissaoTrabalho,
    Orcamento,
    Projeto,
    Rede,
    RepasseRecurso,
    Tema,
    TermoOutorga,
)
from app.schemas.colecoes_onda0 import EditalInternoPayload, PedidoPayload, ReuniaoPayload
from app.schemas.cooperacao import AcordoCooperacaoUpdate
from app.schemas.governanca import TipoMarcoEnum
from app.schemas.mobilidade import BolsaMobilidadeCreate, MissaoTrabalhoCreate
from app.schemas.orcamento import _VEDACOES_MANUAL_22, RegistrarDespesaPayload
from app.schemas.planejamento import ProjetoCreate, TemaCreate, TemaUpdate
from app.services import (
    cooperacao_service,
    governanca_service,
    membros_repo,
    mobilidade_service,
    planejamento_service,
    producoes_service,
)
from app.tasks.coletores.dimensoes_calcular import gravar_indicador
from app.tasks.lib.adaptadores import AdaptadorBaselineItem, _registro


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


def _headers_admin(rede: str) -> dict[str, str]:
    token = criar_jwt(
        {
            "sub": f"onda3_{rede}@qaleph.test",
            "email": f"onda3_{rede}@qaleph.test",
            "nome": "Auditor Onda 3",
            "rede": rede,
            "plataforma": True,
        }
    )
    return {"Authorization": f"Bearer {token}"}


def _garantir_rede(db, rede_id: str, ies: str = "UFG") -> None:
    if not db.query(Rede).filter(Rede.id == rede_id).first():
        db.add(
            Rede(
                id=rede_id,
                nome=f"Rede {rede_id}",
                ativa=True,
                periodo_inicio="2026-01-01",
                periodo_fim="2030-12-31",
            )
        )
        db.commit()
    if (
        not db.query(DiagnosticoIes)
        .filter(DiagnosticoIes.rede_id == rede_id, DiagnosticoIes.ies == ies)
        .first()
    ):
        db.add(
            DiagnosticoIes(
                rede_id=rede_id,
                ies=ies,
                papel="coordenadora",
                is_coordenadora=True,
                uf="GO",
                regiao="CENTRO_OESTE",
            )
        )
        db.commit()


def _limpar_rede(db, rede_id: str, *tabelas: str) -> None:
    db.rollback()
    for tabela in tabelas:
        db.execute(text(f"DELETE FROM {tabela} WHERE rede_id = :r"), {"r": rede_id})
    db.execute(text("DELETE FROM auditoria_mutacao WHERE rede_id = :r"), {"r": rede_id})
    db.execute(text("DELETE FROM diagnostico_ies WHERE rede_id = :r"), {"r": rede_id})
    db.execute(text("DELETE FROM redes WHERE id = :r"), {"r": rede_id})
    db.commit()


# ── 3.1, 3.2 & 3.10 — Orçamento e Despesas ────────────────────────────────────


def test_contrato_plano_despesa_e_22_vedacoes():
    vedacoes_22 = sorted(_VEDACOES_MANUAL_22)
    assert len(vedacoes_22) == 22
    assert {"NEPOTISMO", "REMARCACAO_BAGAGEM", "TAXA_GERENCIAMENTO"}.issubset(set(vedacoes_22))

    payload = RegistrarDespesaPayload(
        rede_id="demo",
        orcamento_id="ORC-1",
        repasse_id=str(uuid.uuid4()),
        data_despesa="2026-05-10",
        numero_comprovante="NF-2026-001",
        tipo_despesa="custeio",
        natureza_despesa="custeio",
        subrubrica_codigo="EV_PJ_ADMIN_LOGISTICA",
        descricao="Serviço técnico laboratorial",
        valor=500.0,
        exercicio=2026,
        meio_pagamento_auxpe="TED_TAA_BB",
        favorecido_nome="Lab Teste Ltda",
        favorecido_documento="11222333000181",
        favorecido_tipo_documento="CNPJ",
        favorecido_socios_declarados=True,
        justificativa="Ensaio de amostras em laboratório acreditado",
        vedacoes_verificadas=vedacoes_22,
        arquivo_id=uuid.uuid4(),
    )
    assert payload.rede == "demo"
    assert payload.forma_pagamento == "ted"
    assert payload.favorecido is not None
    assert payload.favorecido.nome == "Lab Teste Ltda"


def test_registrar_despesa_saldo_repassado_executa_em_exercicio_posterior():
    """4.1 C.4 (tarefa 70): saldo já repassado se executa depois, na linha do exercício de origem.

    Substitui o antigo F-04, que exigia autorização da CAPES para lançar despesa de 2027 numa
    linha de 2026: pela 4.1 C.4 isso não é remanejamento, e nenhuma autorização libera
    reatribuir a dotação a outro exercício.
    """
    db = SessionLocal()
    rede_id = f"o3_orc_{uuid.uuid4().hex[:6]}"
    try:
        _garantir_rede(db, rede_id, "UFG")
        db.execute(
            text(
                "INSERT INTO catalogo_subrubrica_auxpe "
                "(codigo, categoria, descricao, exige_justificativa, base_normativa, ativo) "
                "VALUES ('EV_PJ_ADMIN_LOGISTICA', 'eventos', 'Logistica PJ', false, 'Manual AUXPE 3.1', true) "
                "ON CONFLICT (codigo) DO NOTHING"
            )
        )
        orc = Orcamento(
            id=f"ORC-{uuid.uuid4().hex[:8]}",
            rede_id=rede_id,
            nivel="instituicao",
            instituicao_id="UFG",
            ies="UFG",
            rubrica="manutencao_projetos",
            natureza_despesa="custeio",
            aprovado=10000.0,
            exercicio=2026,
            permitir_remanejamento=False,
        )
        orc_2027 = Orcamento(
            id=f"ORC-{uuid.uuid4().hex[:8]}",
            rede_id=rede_id,
            nivel="instituicao",
            instituicao_id="UFG",
            ies="UFG",
            rubrica="manutencao_projetos",
            natureza_despesa="custeio",
            aprovado=10000.0,
            exercicio=2027,
            permitir_remanejamento=True,
            autorizacao_previa_capes_numero="OFICIO-CAPES-123/2027",
        )
        rep = RepasseRecurso(
            id=uuid.uuid4(),
            rede_id=rede_id,
            ies="UFG",
            tipo_instrumento="auxpe",
            valor_repassado=10000.0,
            vigencia_inicio=date(2026, 1, 1),
            vigencia_fim=date(2029, 12, 31),
            ano=2026,
        )
        db.add_all([orc, orc_2027, rep])
        db.commit()

        vedacoes_22 = sorted(_VEDACOES_MANUAL_22)
        arq_fake = str(uuid.uuid4())
        body_base = {
            "orcamento_id": orc.id,
            "repasse_id": str(rep.id),
            "data_despesa": "2027-02-01",
            "numero_comprovante": "NF-2027-01",
            "tipo_despesa": "custeio",
            "natureza_despesa": "custeio",
            "subrubrica_codigo": "EV_PJ_ADMIN_LOGISTICA",
            "descricao": "Insumos para pesquisa",
            "valor": 250.0,
            "exercicio": 2027,
            "meio_pagamento_auxpe": "TED_TAA_BB",
            "favorecido_nome": "Fornecedor Alfa",
            "favorecido_documento": "11222333000181",
            "favorecido_tipo_documento": "CNPJ",
            "favorecido_socios_declarados": True,
            "declaracao_ausencia_parentesco": True,
            "justificativa": "Aquisição no exercício seguinte",
            "vedacoes_verificadas": vedacoes_22,
            "comprovante_despesa": {"arquivo_id": arq_fake},
            "arquivo_id": arq_fake,
        }

        hdr = _headers_admin(rede_id)
        # Linha de 2027 para repasse que descentralizou dotação de 2026: reatribuição vedada,
        # mesmo com autorização de remanejamento na linha.
        res_block = client.post(
            f"/api/orcamento/{rede_id}/registrar-despesa",
            headers=hdr,
            json={**body_base, "orcamento_id": orc_2027.id, "numero_comprovante": "NF-X"},
        )
        assert res_block.status_code == 422, res_block.text
        assert "exercício que originou o repasse" in res_block.text

        # Despesa de 2027 na linha de 2026 (exercício de origem): sem autorização.
        res_ok = client.post(
            f"/api/orcamento/{rede_id}/registrar-despesa", headers=hdr, json=body_base
        )
        assert res_ok.status_code in (200, 201), res_ok.text
        dados_ok = res_ok.json()
        assert dados_ok.get("ok") is True
        assert dados_ok["exercicio"] == 2026
        row_desp = db.execute(
            text(
                "SELECT COUNT(*), MAX(exercicio), MAX(subrubrica_codigo), BOOL_AND(vedacao_verificada) "
                "FROM despesas WHERE rede_id = :r"
            ),
            {"r": rede_id},
        ).fetchone()
        assert row_desp == (1, 2026, "EV_PJ_ADMIN_LOGISTICA", True)
    finally:
        db.rollback()
        db.execute(
            text(
                "DELETE FROM despesa_vedacao_checklist "
                "WHERE despesa_id IN (SELECT id FROM despesas WHERE rede_id = :r)"
            ),
            {"r": rede_id},
        )
        _limpar_rede(db, rede_id, "despesas", "repasses", "orcamento")
        db.close()


# ── 3.3, 3.11 & 3.13 — Bolsas Anexos VI/VII, F-23 e N-01 ─────────────────────


def test_calculo_bolsa_anexos_vi_vii_catalogo_e_renovacao_f23():
    b_schema = BolsaMobilidadeCreate(
        categoria_beneficiario="pos_graduando",
        nivel_curso="doutorado",
        instituicao_id="UFG",
        beneficiario_nome="Pesquisador Exemplo",
        modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
        tipo_fluxo="OUT",
        pais_destino="Alemanha",
        cidade_destino="Munique",
        duracao_meses=6,
        qtd_dependentes=1,
        valor_mensalidade=1300.0,
        valor_seguro_saude=90.0,
        valor_adicional_localidade=400.0,
        valor_auxilio_deslocamento=5000.0,
        valor_auxilio_instalacao=1300.0,
        valor_adicional_dependente_mensal=200.0,
        valor_adicional_dependente_seguro=50.0,
        valor_adicional_dependente_deslocamento=800.0,
        valor_adicional_dependente_instalacao=300.0,
        taxa_conversao=6.0,
    )
    assert b_schema.valor_total_concessao == pytest.approx(117840.0)

    # N-01: citação normativa na duração da missão
    with pytest.raises(ValidationError, match="Edital 13.2 e Manual AUXPE 3.1"):
        MissaoTrabalhoCreate(
            titulo="Missão Curta Inválida",
            membro_nome="Docente Teste",
            pais_destino="França",
            duracao_dias=5,
            instituicao_id="UFG",
        )

    db = SessionLocal()
    rede_id = f"o3_bol_{uuid.uuid4().hex[:6]}"
    pais_teste = f"PaisTeste_{uuid.uuid4().hex[:6]}"
    cid_teste = f"CidadeAlto_{uuid.uuid4().hex[:6]}"
    try:
        _garantir_rede(db, rede_id, "UFG")
        if not db.query(CatalogoPaisMoeda).filter(CatalogoPaisMoeda.pais == pais_teste).first():
            db.add(
                CatalogoPaisMoeda(
                    pais=pais_teste,
                    regiao="EUROPA",
                    moeda="EUR",
                    portaria="Portaria 315/2024",
                )
            )
        if (
            not db.query(CatalogoCidadeAltoCusto)
            .filter(
                CatalogoCidadeAltoCusto.cidade == cid_teste,
                CatalogoCidadeAltoCusto.pais == pais_teste,
            )
            .first()
        ):
            db.add(
                CatalogoCidadeAltoCusto(
                    pais=pais_teste,
                    cidade=cid_teste,
                    pais_normalizado=pais_teste.lower(),
                    cidade_normalizada=cid_teste.lower(),
                    portaria="Portaria 1/2020",
                    ativo=True,
                )
            )
        db.add(
            CatalogoValorBeneficio(
                id=uuid.uuid4(),
                modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                beneficio="mensalidade",
                regiao=None,
                moeda="EUR",
                valor=1300.0,
                portaria="Portaria 315/2024",
                vigencia_inicio=date(2024, 1, 1),
                ativo=True,
            )
        )
        db.commit()

        info = mobilidade_service.resolver_valores_catalogo_bolsa(
            db,
            modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
            tipo_fluxo="OUT",
            pais_destino=pais_teste,
            pais_origem=None,
            cidade_destino=cid_teste,
            duracao_meses=6,
            valores_informados={"valor_mensalidade": 1500.0},
        )
        assert info["moeda"] == "EUR"
        assert info["is_cidade_alto_custo"] is True
        assert any(d["campo"] == "valor_mensalidade" for d in info["divergencias_catalogo"])

        # Cadeia de renovação F-23: 10 + 10 + 10 + 2 = 32 meses (alerta >= 30m); 32 + 5 = 37 > 36m (bloqueio)
        b1 = BolsaMobilidade(
            rede_id=rede_id,
            instituicao_id="UFG",
            beneficiario_nome="Bolsista Renovação",
            modalidade="PROFESSOR_VISITANTE_JUNIOR",
            duracao_meses=10,
            tipo_fluxo="OUT",
            pais_destino="Alemanha",
            status="concluida",
        )
        db.add(b1)
        db.flush()
        b2 = BolsaMobilidade(
            rede_id=rede_id,
            instituicao_id="UFG",
            beneficiario_nome="Bolsista Renovação",
            modalidade="PROFESSOR_VISITANTE_JUNIOR",
            duracao_meses=10,
            bolsa_origem_id=b1.id,
            tipo_fluxo="OUT",
            pais_destino="Alemanha",
            status="concluida",
        )
        db.add(b2)
        db.flush()
        b3 = BolsaMobilidade(
            rede_id=rede_id,
            instituicao_id="UFG",
            beneficiario_nome="Bolsista Renovação",
            modalidade="PROFESSOR_VISITANTE_JUNIOR",
            duracao_meses=10,
            bolsa_origem_id=b2.id,
            tipo_fluxo="OUT",
            pais_destino="Alemanha",
            status="concluida",
        )
        db.add(b3)
        db.flush()
        b4 = BolsaMobilidade(
            rede_id=rede_id,
            instituicao_id="UFG",
            beneficiario_nome="Bolsista Renovação",
            modalidade="PROFESSOR_VISITANTE_JUNIOR",
            duracao_meses=2,
            bolsa_origem_id=b3.id,
            tipo_fluxo="OUT",
            pais_destino="Alemanha",
            status="concedida",
        )
        db.add(b4)
        db.commit()

        res_32 = mobilidade_service.recalcular_duracao_acumulada(
            db, bolsa_id=b4.id, bolsa_origem_id=b3.id, duracao_meses=2
        )
        assert res_32["duracao_acumulada_meses"] == 32.0
        assert res_32["alerta_renovacao"] is not None

        with pytest.raises(HTTPException) as exc_ren:
            mobilidade_service.recalcular_duracao_acumulada(
                db, bolsa_origem_id=b4.id, duracao_meses=5
            )
        assert exc_ren.value.status_code == 422
    finally:
        db.rollback()
        db.execute(
            text(
                "DELETE FROM catalogo_valor_beneficio "
                "WHERE portaria = 'Portaria 315/2024' AND valor = 1300.0 "
                "AND regiao IS NULL AND beneficio = 'mensalidade' "
                "AND modalidade = 'DOUTORADO_SANDUICHE_EXTERIOR'"
            )
        )
        db.execute(
            text("DELETE FROM catalogo_cidade_alto_custo WHERE cidade = :c"), {"c": cid_teste}
        )
        db.execute(text("DELETE FROM catalogo_pais_moeda WHERE pais = :p"), {"p": pais_teste})
        db.commit()
        _limpar_rede(db, rede_id, "bolsas_mobilidade")
        db.close()


# ── 3.4 & 2.10 — Dimensões e remoção de DimensaoBaseline ─────────────────────


def test_dimensao_baseline_removida_e_gravar_indicador_normativo():
    assert not hasattr(models, "DimensaoBaseline")
    reg = _registro()
    assert isinstance(reg["dimensoes_baseline"], AdaptadorBaselineItem)
    assert "ano_referencia" in reg["dimensoes"].campos
    assert "fase_projeto" in reg["dimensoes"].campos

    capturado: dict = {}

    class _RefFake:
        def get(self):
            return SimpleNamespace(exists=False, to_dict=lambda: {})

        def set(self, payload, merge=True):
            capturado.update(payload)

    class _ColFake:
        def document(self, _doc_id):
            return _RefFake()

    c_fake = SimpleNamespace(
        rede="gaia",
        dry=False,
        col=lambda _nome: _ColFake(),
    )
    item_fake = {
        "id": "d2-acordos",
        "dim": 2,
        "nome": "Acordos Ativos",
        "unidade": "quantidade",
        "formula": "count(convenios)",
        "fontes": ["convenios"],
    }
    medida_fake = SimpleNamespace(valor=5, meta=10, limitacao=None)

    gravar_indicador(c_fake, item_fake, medida_fake, {"ano": 2026})
    assert capturado["tipo"] == "quantitativo"
    assert capturado["ano_referencia"] == 2026
    assert capturado["fase_projeto"] == "EXECUCAO_VIGENCIA"
    assert capturado["fonte_auto"] == "Calculado de convenios"


# ── 3.5 — Endpoints e validadores anteriormente órfãos ───────────────────────


def test_validadores_orfaos_expostos_e_pedido_payload():
    with pytest.raises(ValidationError):
        PedidoPayload(
            ies="UFG",
            item="Doutorado Sanduíche no Exterior",
            meses=18,
        )

    res_comp = client.post(
        "/api/diagnostico/demo/validar-composicao",
        headers=_headers_admin("demo"),
        json={"instituicoes": [{"ies": "UFG", "papel": "coordenadora", "uf": "GO"}]},
    )
    assert res_comp.status_code == 422

    res_val = client.post(
        "/api/mobilidade/demo/pedidos/validar",
        headers=_headers_admin("demo"),
        json={"rubrica": "bolsas", "item": "DOUTORADO_SANDUICHE_EXTERIOR", "meses": 24},
    )
    assert res_val.status_code == 422


# ── 3.6 — Travas pessoais e acumulação ────────────────────────────────────────


def test_travas_pessoais_d05_d06_d07_d08_d12_d14_f20_f26():
    db = SessionLocal()
    rede_id = f"o3_trv_{uuid.uuid4().hex[:6]}"
    try:
        _garantir_rede(db, rede_id, "UFG")

        ben_apos = BeneficiarioRede(
            id=uuid.uuid4(),
            rede_id=rede_id,
            ies="UFG",
            nome="Prof. Aposentado",
            cpf_hash=gerar_hash_cpf("11144477735"),
            aposentado=True,
        )
        ben_ativo = BeneficiarioRede(
            id=uuid.uuid4(),
            rede_id=rede_id,
            ies="UFG",
            nome="Pesquisador Ativo",
            cpf_hash=gerar_hash_cpf("52998224725"),
            aposentado=False,
        )
        ben_mestr = BeneficiarioRede(
            id=uuid.uuid4(),
            rede_id=rede_id,
            ies="UFG",
            nome="Doutorando Beta",
            cpf_hash=gerar_hash_cpf("39053344705"),
            aposentado=False,
        )
        db.add(Tema(nome="Tema Trava", rede_id=rede_id, numero=1, ods=[4]))
        db.add_all([ben_apos, ben_ativo, ben_mestr])
        db.commit()

        # D-12 em Projeto
        with pytest.raises(HTTPException) as exc_proj_apos:
            planejamento_service.criar_projeto(
                db,
                rede_id,
                ProjetoCreate(
                    **DECLARACOES_COORDENADOR,
                    tema_id="Tema Trava",
                    titulo="Projeto Vedado",
                    ies_executora="UFG",
                    coordenador="Prof. Aposentado",
                    coordenador_beneficiario_id=ben_apos.id,
                    coordenador_cpf="11144477735",
                ),
            )
        assert exc_proj_apos.value.status_code == 422

        # D-05: 1 projeto ativo por coordenador
        p1 = planejamento_service.criar_projeto(
            db,
            rede_id,
            ProjetoCreate(
                **DECLARACOES_COORDENADOR,
                tema_id="Tema Trava",
                titulo="Projeto Único",
                ies_executora="UFG",
                coordenador="Pesquisador Ativo",
                coordenador_beneficiario_id=ben_ativo.id,
                coordenador_cpf="52998224725",
            ),
        )
        with pytest.raises(HTTPException) as exc_dup_coord:
            planejamento_service.criar_projeto(
                db,
                rede_id,
                ProjetoCreate(
                    **DECLARACOES_COORDENADOR,
                    tema_id="Tema Trava",
                    titulo="Segundo Projeto Mesmo Coordenador",
                    ies_executora="UFG",
                    coordenador="Pesquisador Ativo",
                    coordenador_beneficiario_id=ben_ativo.id,
                    coordenador_cpf="52998224725",
                ),
            )
        assert exc_dup_coord.value.status_code == 422

        # D-12 em Bolsa
        with pytest.raises(HTTPException) as exc_bol_apos:
            mobilidade_service.criar_bolsa(
                db,
                rede_id,
                BolsaMobilidadeCreate(
                    categoria_beneficiario="docente",
                    instituicao_id="UFG",
                    beneficiario_id=str(ben_apos.id),
                    beneficiario_nome="Prof. Aposentado",
                    modalidade="CAPACITACAO_CURTA_DURACAO",
                    tipo_fluxo="OUT",
                    pais_destino="Portugal",
                    duracao_dias=30,
                    finalidade_capacitacao="curso_especializacao",
                ),
            )
        assert exc_bol_apos.value.status_code == 422

        # Bolsa concluída ainda em interstício futuro -> F-20 e F-26
        db.add(
            BolsaMobilidade(
                rede_id=rede_id,
                instituicao_id="UFG",
                beneficiario_id=ben_mestr.id,
                beneficiario_nome="Doutorando Beta",
                modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                tipo_fluxo="OUT",
                pais_destino="Espanha",
                duracao_meses=6,
                status="em_intersticio",
                intersticio_fim=date(2028, 12, 31),
                data_inicio=date(2026, 2, 1),
                data_fim=date(2026, 8, 1),
            )
        )
        db.commit()

        with pytest.raises(HTTPException) as exc_f20:
            mobilidade_service.criar_bolsa(
                db,
                rede_id,
                BolsaMobilidadeCreate(
                    categoria_beneficiario="pos_graduando",
                    nivel_curso="doutorado",
                    instituicao_id="UFG",
                    beneficiario_id=str(ben_mestr.id),
                    beneficiario_nome="Doutorando Beta",
                    modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                    tipo_fluxo="OUT",
                    pais_destino="França",
                    duracao_meses=6,
                    status="planejada",
                    data_inicio=date(2029, 2, 1),
                    data_fim=date(2029, 7, 31),
                ),
            )
        assert exc_f20.value.status_code == 422

        with pytest.raises(HTTPException) as exc_f26:
            mobilidade_service.criar_bolsa(
                db,
                rede_id,
                BolsaMobilidadeCreate(
                    categoria_beneficiario="docente",
                    instituicao_id="UFG",
                    beneficiario_id=str(ben_mestr.id),
                    beneficiario_nome="Doutorando Beta",
                    modalidade="CAPACITACAO_CURTA_DURACAO",
                    tipo_fluxo="OUT",
                    pais_destino="França",
                    duracao_dias=30,
                    finalidade_capacitacao="curso_especializacao",
                    status="planejada",
                    data_inicio=date(2027, 6, 1),
                    data_fim=date(2027, 6, 30),
                ),
            )
        assert exc_f26.value.status_code == 422

        # D-07 (não-coordenador max 1 missão/ano) & D-06 (coordenador max 180 dias)
        mobilidade_service.criar_missao(
            db,
            rede_id,
            MissaoTrabalhoCreate(
                titulo="Missão Docente 1",
                membro_nome="Docente Comum",
                pais_destino="Chile",
                duracao_dias=10,
                ano=2026,
                tema_id="Tema Trava",  # nível CG exige membro dos comitês (4.1 C.2)
            ),
        )
        with pytest.raises(HTTPException) as exc_d07:
            mobilidade_service.criar_missao(
                db,
                rede_id,
                MissaoTrabalhoCreate(
                    titulo="Missão Docente 2 Mesmo Ano",
                    membro_nome="Docente Comum",
                    pais_destino="Argentina",
                    duracao_dias=10,
                    ano=2026,
                    tema_id="Tema Trava",  # nível CG exige membro dos comitês (4.1 C.2)
                ),
            )
        assert exc_d07.value.status_code == 422

        for _idx in range(9):
            db.add(
                MissaoTrabalho(
                    rede_id=rede_id,
                    titulo="Missão Prévia Coordenador",
                    membro_nome=p1.coordenador,
                    pais_destino="Portugal",
                    duracao_dias=19,
                    ano=2026,
                    projeto_id=p1.id,
                )
            )
        db.commit()

        with pytest.raises(HTTPException) as exc_d06:
            mobilidade_service.criar_missao(
                db,
                rede_id,
                MissaoTrabalhoCreate(
                    titulo="Missão Estourando 180d",
                    membro_nome=p1.coordenador,
                    pais_destino="Espanha",
                    duracao_dias=10,
                    ano=2026,
                    projeto_id=p1.id,
                ),
            )
        assert exc_d06.value.status_code == 422
    finally:
        _limpar_rede(
            db, rede_id, "missoes_trabalho", "bolsas_mobilidade", "projeto", "tema", "beneficiarios"
        )
        db.close()


# ── 3.7 — Marcos ampliados (M-03, D-03) ───────────────────────────────────────


def test_marcos_11_tipos_e_calculo_automatico():
    assert len(TipoMarcoEnum) == 11
    db = SessionLocal()
    rede_id = f"o3_mrc_{uuid.uuid4().hex[:6]}"
    try:
        _garantir_rede(db, rede_id, "UFG")
        tema_mrc = Tema(id=uuid.uuid4(), nome="Tema Marco", rede_id=rede_id, numero=1, ods=[4])
        db.add(tema_mrc)
        db.flush()
        proj = Projeto(
            id=f"PRJ-{uuid.uuid4().hex[:6]}",
            rede_id=rede_id,
            tema_id=tema_mrc.id,
            titulo="Projeto Piloto",
            ies_executora="UFG",
            vigencia_fim=date(2028, 10, 1),
        )
        termo = TermoOutorga(
            id=uuid.uuid4(),
            rede_id=rede_id,
            ies="UFG",
            tipo="outorga_comite_gestor",
            data_assinatura=date(2026, 2, 1),
            data_envio_pela_capes=date(2026, 3, 1),
            status="assinado",
        )
        db.add_all([proj, termo])
        db.commit()

        marcos = governanca_service.inicializar_marcos_padrao(db, rede_id)
        tipos = {m.tipo_marco.value for m in marcos}
        assert {
            "PRESTACAO_CONTAS_ANUAL",
            "PRESTACAO_CONTAS_FINAL",
            "RELATORIO_FINAL_PROJETO_30_DIAS",
            "DESISTENCIA_30_DIAS",
        }.issubset(tipos)

        rel_p = next(
            m for m in marcos if m.tipo_marco == TipoMarcoEnum.RELATORIO_FINAL_PROJETO_30_DIAS
        )
        assert rel_p.data_limite_capes == date(2028, 10, 31)

        desist = next(m for m in marcos if m.tipo_marco == TipoMarcoEnum.DESISTENCIA_30_DIAS)
        assert desist.data_limite_capes == date(2026, 3, 31)
    finally:
        _limpar_rede(db, rede_id, "marcos_governanca", "termos", "projeto", "tema")
        db.close()


# ── 3.8, 3.9, 3.12 & ck_eventos_iah_publico_internacional ────────────────────


def test_campos_antes_descartados_filtros_get_codigo_morto_e_evento_iah():
    reun_id = uuid.uuid4()
    t_upd = TemaUpdate(
        indicado_por_reuniao_id=reun_id,
        coordenador_data_titulacao=date(2015, 6, 1),
        coordenador_declaracao_cadin=True,
        coordenador_adimplente_capes=True,
        numero_auxpe="AUXPE-999/2026",
    )
    assert t_upd.numero_auxpe == "AUXPE-999/2026"
    assert ReuniaoPayload(titulo="Ata 1", ies="UFG").ies == "UFG"
    ed = EditalInternoPayload(
        titulo="Chamada Interna",
        vagas=4,
        prazo_recurso_dias=5,
        meios_divulgacao=["Site PPG", "Boletim"],
    )
    assert ed.vagas == 4 and ed.prazo_recurso_dias == 5
    ac_upd = AcordoCooperacaoUpdate(is_parceiro_nao_academico=True)
    assert ac_upd.tipo_parceria.value == "MULTISSETORIAL_INOVACAO"

    assert not hasattr(membros_repo, "redes_do_email")
    assert not hasattr(cooperacao_service, "calcular_limite_global_rede")
    assert (
        client.post("/api/rede_b/upload/termos", headers=_headers_admin("rede_b")).status_code
        == 404
    )

    db = SessionLocal()
    rede_id = f"o3_f_{uuid.uuid4().hex[:6]}"
    try:
        _garantir_rede(db, rede_id, "UFG")
        criado_tema = planejamento_service.criar_tema(
            db,
            rede_id,
            TemaCreate(
                nome="Tema Filtrado",
                numero=1,
                ods=[4],
                ies_participantes=["UFG"],
                ano_referencia=2026,
                coordenador_data_titulacao=date(2016, 4, 10),
                coordenador_declaracao_cadin=True,
                coordenador_adimplente_capes=True,
                numero_auxpe="AUXPE-777/2026",
            ),
        )
        assert criado_tema["numero_auxpe"] == "AUXPE-777/2026"
        assert criado_tema["coordenador_adimplente_capes"] is True

        hdr = _headers_admin(rede_id)
        r_diag_match = client.get(f"/api/diagnostico/{rede_id}?tema_id=Tema Filtrado", headers=hdr)
        r_diag_miss = client.get(f"/api/diagnostico/{rede_id}?tema_id=Inexistente", headers=hdr)
        assert r_diag_match.status_code == 200 and len(r_diag_match.json()) == 1
        assert r_diag_miss.status_code == 200 and r_diag_miss.json() == []

        r_temas_26 = client.get(f"/api/planejamento/{rede_id}/temas?ano=2026", headers=hdr)
        r_temas_27 = client.get(f"/api/planejamento/{rede_id}/temas?ano=2027", headers=hdr)
        assert r_temas_26.status_code == 200 and len(r_temas_26.json()) == 1
        assert r_temas_27.status_code == 200 and r_temas_27.json() == []

        from app.services.hooks import registrar_hooks

        registrar_hooks()
        with patch("app.services.hooks.producao_hooks.requests.get") as mock_get:
            mock_get.return_value.status_code = 404
            from app.schemas.producoes import ProducaoIntelectualCreate

            producoes_service.criar_producao(
                db,
                rede_id,
                ProducaoIntelectualCreate(
                    instituicao_id="UFG",
                    tema_id="Tema Filtrado",
                    fase_projeto="EXECUCAO_VIGENCIA",
                    categoria="CIENTIFICA",
                    subtipo="artigo",
                    titulo="Artigo DOI",
                    doi="10.1000/test-onda3",
                    possui_credito_capes=True,
                    registrado_lattes_inpi=True,
                ),
            )
            assert mock_get.called

        ev_bad = EventoIaH(
            id=uuid.uuid4(),
            rede_id=rede_id,
            instituicao_id="UFG",
            titulo="Evento Inválido",
            tipo_evento="seminario",
            data_realizacao=date(2026, 6, 1),
            descricao="Teste constraint",
            publico_estimado=50,
            publico_internacional=80,
        )
        db.add(ev_bad)
        with pytest.raises(IntegrityError):
            db.commit()
        db.rollback()
    finally:
        _limpar_rede(
            db,
            rede_id,
            "eventos_iah",
            "producoes_intelectuais",
            "dimensao_indicador",
            "plano_acao",
            "tema",
        )
        db.close()
