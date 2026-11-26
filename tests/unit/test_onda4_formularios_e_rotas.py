# -*- coding: utf-8 -*-
"""
test_onda4_formularios_e_rotas.py — Testes automatizados dos itens da Onda 4:
  - 4.1 (C-03): CategoriaMembroMissaoEnum com 'gestor' (sem 'gestor_comite')
  - 4.2 (S-04 / S-13): 5 novas rotas GET /{id} (compartilhamentos, faps, marcos, tema_ppg, despesas)
  - 4.3 (G-01, G-02, M-03, M-04, D-02, D-10, S-03): /api/metadados/enums + ParteTipoTermoEnum ('comite', 'rede')
  - 4.4 (F-03): RepassePayload com os campos de execução financeira
  - 4.5 (S-05, S-07, S-08, S-09, S-10): GovernancaIes notas 3/4 + porte, Orcamento devolvido/tipo_recurso_auxpe,
        SWOT ano_referencia, PEI anuência/PDI
  - 4.6 (F-06): MissaoTrabalhoCreate com afastamento_arquivo_id, seguro_cortesia, moeda_diaria, taxa_conversao_bc, formato
  - 4.7 (S-06): CRUD completo /api/indicadores/{rede}/baseline-items
  - Frontend (quando public/ está montado): bundles sincronizados, campos obrigatórios e queryString() nos 11 JS
"""

import uuid
from datetime import date
from decimal import Decimal
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import text

from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models import (
    CompartilhamentoInfraestrutura,
    DespesaRede,
    DiagnosticoIes,
    Fap,
    MarcoGovernanca,
    PainelConfig,
    Rede,
    RepasseRecurso,
    Tema,
    TemaPpg,
    TermoOutorga,
)
from app.schemas.colecoes_onda0 import DiagnosticoSwotPayload, RepassePayload, TermoPayload
from app.schemas.diagnostico import GovernancaIesCreate
from app.schemas.mobilidade import MissaoTrabalhoCreate
from app.schemas.orcamento import OrcamentoCreate, OrcamentoUpdate
from app.schemas.planejamento import PlanoAcaoPeiCreate
from app.services import diagnostico_service, orcamento_service, planejamento_service


client = TestClient(app)


def _headers_admin(rede: str) -> dict[str, str]:
    token = criar_jwt(
        {
            "sub": f"onda4_{rede}@qaleph.test",
            "email": f"onda4_{rede}@qaleph.test",
            "nome": "Auditor Onda 4",
            "rede": rede,
            "papel": "comite_gestor",
            "plataforma": True,
        }
    )
    return {"Authorization": f"Bearer {token}"}


def _garantir_rede_e_ies(db, rede_id: str, ies: str = "UFG") -> None:
    if not db.query(Rede).filter(Rede.id == rede_id).first():
        db.add(Rede(id=rede_id, nome=f"Rede {rede_id}", ativa=True))
        db.commit()
    if not db.query(PainelConfig).filter(PainelConfig.rede_id == rede_id).first():
        db.add(
            PainelConfig(
                rede_id=rede_id,
                rede_nome=f"Rede {rede_id}",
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


def _limpar_rede(db, rede_id: str) -> None:
    db.rollback()
    for tbl in (
        "auditoria_mutacao",
        "auditoria_acesso_dados",
        "despesas",
        "repasses",
        "orcamento",
        "tema_ppg",
        "ppg_rede",
        "tema",
        "compartilhamento_infraestrutura",
        "faps",
        "marcos_governanca",
        "governanca_ies",
        "plano_acao_pei",
        "termos",
        "dimensao_baseline_item",
        "diagnostico_ies",
        "painel_config",
    ):
        db.execute(text(f"DELETE FROM {tbl} WHERE rede_id = :r"), {"r": rede_id})
    db.execute(text("DELETE FROM redes WHERE id = :r"), {"r": rede_id})
    db.commit()


# ── 4.2 — As 5 novas rotas GET /{id} ─────────────────────────────────────────


def test_onda4_42_cinco_rotas_get_por_id():
    rede = f"r_o4_get_{uuid.uuid4().hex[:8]}"
    headers = _headers_admin(rede)
    db = SessionLocal()
    try:
        _garantir_rede_e_ies(db, rede, "UFG")
        if (
            not db.query(DiagnosticoIes)
            .filter(DiagnosticoIes.rede_id == rede, DiagnosticoIes.ies == "UFBA")
            .first()
        ):
            db.add(
                DiagnosticoIes(
                    rede_id=rede,
                    ies="UFBA",
                    papel="associada",
                    is_coordenadora=False,
                    uf="BA",
                    regiao="NORDESTE",
                )
            )
            db.commit()

        comp = CompartilhamentoInfraestrutura(
            id=uuid.uuid4(),
            rede_id=rede,
            ies_cedente_id="UFG",
            ies_beneficiaria_id="UFBA",
            tipo_infraestrutura="laboratorio_pesquisa",
            ano=2026,
        )
        fap = Fap(
            id=uuid.uuid4(),
            rede_id=rede,
            fap="FAPEG",
            ies_beneficiaria="UFG",
            exercicio=2026,
            valor_estimado=Decimal("50000.00"),
            status="vigente",
        )
        marco = MarcoGovernanca(
            id=uuid.uuid4(),
            rede_id=rede,
            tipo_marco="ATA_INICIAL_60_DIAS",
            data_limite_capes=date(2026, 6, 30),
            status_entrega="PENDENTE",
        )
        tema = Tema(
            id=uuid.uuid4(), rede_id=rede, nome="Clima e Energia", coordenador="Prof. Teste"
        )
        db.add_all([comp, fap, marco, tema])
        db.flush()

        tema_ppg = TemaPpg(
            id=uuid.uuid4(),
            rede_id=rede,
            tema_id=tema.id,
            tema_nome="Clima e Energia",
            ies="UFG",
            codigo_ppg="52001016001P1",
            nome_ppg="PPG Teste",
            nota="5",
        )
        repasse = RepasseRecurso(
            id=uuid.uuid4(),
            rede_id=rede,
            ies="UFG",
            tipo_instrumento="auxpe",
            numero_processo="23038.000001/2026-01",
            valor_repassado=Decimal("10000.00"),
            ano=2026,
        )
        db.add_all([tema_ppg, repasse])
        db.flush()

        subrubrica_ok = db.execute(
            text("SELECT codigo FROM catalogo_subrubrica_auxpe LIMIT 1")
        ).scalar()
        despesa = DespesaRede(
            id=uuid.uuid4(),
            rede_id=rede,
            repasse_id=repasse.id,
            ies="UFG",
            exercicio=2026,
            valor=Decimal("1500.00"),
            data_despesa=date(2026, 5, 10),
            tipo_despesa="custeio" if subrubrica_ok else "devolucao",
            subrubrica_codigo=subrubrica_ok,
            forma_pagamento="compra_credito",
            meio_pagamento_auxpe="SAQUE_VISA_PLUS_EXTERIOR",
            declaracao_ausencia_parentesco=True,
            numero_comprovante="NF-100",
        )
        db.add(despesa)
        db.commit()

        r_comp = client.get(f"/api/governanca/{rede}/compartilhamentos/{comp.id}", headers=headers)
        assert r_comp.status_code == 200, r_comp.text
        assert r_comp.json()["tipo_infraestrutura"] == "laboratorio_pesquisa"

        r_fap = client.get(f"/api/orcamento/{rede}/faps/{fap.id}", headers=headers)
        assert r_fap.status_code == 200, r_fap.text
        assert r_fap.json()["fap"] == "FAPEG"

        r_marco = client.get(f"/api/governanca/{rede}/marcos/{marco.id}", headers=headers)
        assert r_marco.status_code == 200, r_marco.text
        assert r_marco.json()["tipo_marco"] == "ATA_INICIAL_60_DIAS"

        r_tppg1 = client.get(f"/api/planejamento/{rede}/temas/ppgs/{tema_ppg.id}", headers=headers)
        r_tppg2 = client.get(f"/api/rede/{rede}/tema_ppgs/{tema_ppg.id}", headers=headers)
        assert r_tppg1.status_code == 200 and r_tppg2.status_code == 200
        assert r_tppg2.json()["codigo_ppg"] == "52001016001P1"

        r_desp = client.get(f"/api/orcamento/{rede}/despesas/{despesa.id}", headers=headers)
        assert r_desp.status_code == 200, r_desp.text
        assert r_desp.json()["meio_pagamento_auxpe"] == "SAQUE_VISA_PLUS_EXTERIOR"
        assert r_desp.json()["numero_comprovante"] == "NF-100"

        # Inexistente -> 404
        assert (
            client.get(
                f"/api/orcamento/{rede}/despesas/{uuid.uuid4()}", headers=headers
            ).status_code
            == 404
        )
    finally:
        _limpar_rede(db, rede)
        db.close()


# ── 4.3 — Enums canônicos SSOT e termos.parte_tipo ('comite', 'rede') ────────


def test_onda4_43_enums_canonicos_e_termos_parte_tipo():
    rede = f"r_o4_enum_{uuid.uuid4().hex[:8]}"
    headers = _headers_admin(rede)

    r = client.get("/api/metadados/enums", headers=headers)
    assert r.status_code == 200, r.text
    enums = r.json()["enums"]

    assert len(enums["PapelComiteEnum"]) == 7
    assert any(m["valor"] == "REPRESENTANTE_PROGRAMA" for m in enums["PapelComiteEnum"])

    assert len(enums["TipoEntidadeNaoAcademicaEnum"]) == 7
    assert any(m["valor"] == "POLO_DESENVOLVIMENTO" for m in enums["TipoEntidadeNaoAcademicaEnum"])

    assert len(enums["TipoMarcoEnum"]) == 11
    assert len(enums["TipoRelatorioPrestacaoEnum"]) == 7

    assert any(m["valor"] == "SAQUE_VISA_PLUS_EXTERIOR" for m in enums["MeioPagamentoAuxpeEnum"])
    assert {m["valor"] for m in enums["ParteTipoTermoEnum"]} == {
        "ies",
        "beneficiario",
        "projeto",
        "comite",
        "rede",
    }
    assert [m["valor"] for m in enums["RegimeVinculoTemaEnum"]] == ["efetivo_permanente"]
    assert "gestor" in {m["valor"] for m in enums["CategoriaMembroMissaoEnum"]}
    assert "gestor_comite" not in {m["valor"] for m in enums["CategoriaMembroMissaoEnum"]}

    # Contrato Pydantic + PostgreSQL aceita parte_tipo='comite' e 'rede'
    termo_ok = TermoPayload(tipo="outorga_comite_gestor", parte_tipo="comite")
    assert termo_ok.parte_tipo == "comite"

    db = SessionLocal()
    try:
        _garantir_rede_e_ies(db, rede, "UFG")
        t1 = TermoOutorga(rede_id=rede, tipo="outorga_comite_gestor", parte_tipo="comite")
        t2 = TermoOutorga(rede_id=rede, tipo="instrumento_repasse_institucional", parte_tipo="rede")
        db.add_all([t1, t2])
        db.commit()
    finally:
        _limpar_rede(db, rede)
        db.close()


# ── 4.4 / 4.5 / 4.6 — Contratos Pydantic e persistência dos campos novos ─────


def test_onda4_44_45_46_schemas_e_servicos():
    rep = RepassePayload(
        ies="UFG",
        numero_auxpe="AUX-123",
        numero_processo="23038.000010/2026-00",
        valor_repassado=100000.0,
        ano=2026,
        data_repasse=date(2026, 3, 15),
        valor_bruto=105000.0,
        valor_liquido=100000.0,
        numero_ordem_bancaria="2026OB800001",
        vigencia_inicio=date(2026, 3, 1),
        vigencia_fim=date(2027, 2, 28),
        prazo_prestacao_contas=date(2027, 4, 29),
        habilitacao_exterior_ate=date(2027, 2, 15),
        cronograma_desembolso=[{"exercicio": 2026, "valor_previsto": 50000.0}],
    )
    assert rep.numero_ordem_bancaria == "2026OB800001"
    assert len(rep.cronograma_desembolso or []) == 1

    swot = DiagnosticoSwotPayload(forcas="Equipe consolidada", ano_referencia=2026)
    assert swot.ano_referencia == 2026

    missao = MissaoTrabalhoCreate(
        titulo="Missão França",
        membro_nome="Profa. Maria",
        pais_destino="França",
        duracao_dias=10,
        instituicao_id="UFG",
        categoria_membro="gestor",
        fonte_recurso="fap",
        moeda_diaria="EUR",
        taxa_conversao_bc=5.95,
        formato="presencial",
        seguro_cortesia=False,
        afastamento_arquivo_id=uuid.uuid4(),
    )
    assert missao.continente == "EUROPA"
    assert missao.formato == "presencial"

    with pytest.raises(ValidationError):
        MissaoTrabalhoCreate(
            titulo="Missão Cortesia",
            membro_nome="Profa. Maria",
            pais_destino="França",
            duracao_dias=10,
            instituicao_id="UFG",
            seguro_cortesia=True,
        )

    rede = f"r_o4_srv_{uuid.uuid4().hex[:8]}"
    db = SessionLocal()
    try:
        _garantir_rede_e_ies(db, rede, "UFG")

        gov = diagnostico_service.salvar_governanca(
            db,
            rede,
            GovernancaIesCreate(
                ies="UFG",
                ano=2026,
                unidade_ri="sim",
                centro_linguistico="sim",
                sem_recursos=True,
                ppgs_nota_3=2,
                ppgs_nota_4=3,
                ppgs_nota_5=4,
                ppgs_nota_6=1,
                ppgs_nota_7=1,
            ),
        )
        assert gov.ppgs_nota_3 == 2 and gov.ppgs_nota_4 == 3
        assert gov.ppgs_total_porte == 11

        orc = orcamento_service.criar_orcamento(
            db,
            rede,
            OrcamentoCreate(
                id=f"orc_o4_{uuid.uuid4().hex[:8]}",
                exercicio=2026,
                rubrica="missoes_trabalho",
                instituicao_id="UFG",
                aprovado=20000.0,
                devolvido=1500.0,
                tipo_recurso_auxpe="custeio_auxpe",
            ),
        )
        assert float(orc.devolvido) == 1500.0
        orc_upd = orcamento_service.atualizar_orcamento(
            db, rede, orc.id, OrcamentoUpdate(devolvido=2200.0, tipo_recurso_auxpe="ted_convenio")
        )
        assert float(orc_upd.devolvido) == 2200.0
        assert orc_upd.tipo_recurso_auxpe == "ted_convenio"

        pei = planejamento_service.salvar_pei(
            db,
            rede,
            PlanoAcaoPeiCreate(
                ies="UFG",
                status="Não possui",
                ano_referencia=2026,
                pdi_inicio=2023,
                pdi_fim=2027,
                pdi_link="https://pdi.ufg.br",
                anuencia_responsavel_nome="Reitor Exemplo",
                anuencia_cargo="Reitor",
                anuencia_data=date(2026, 2, 10),
            ),
        )
        assert pei["pdi_inicio"] == 2023
        assert pei["anuencia_responsavel_nome"] == "Reitor Exemplo"
    finally:
        _limpar_rede(db, rede)
        db.close()


# ── 4.7 (S-06) — CRUD /api/indicadores/{rede}/baseline-items ─────────────────


def test_onda4_47_crud_baseline_items():
    rede = f"r_o4_bl_{uuid.uuid4().hex[:8]}"
    headers = _headers_admin(rede)
    db = SessionLocal()
    try:
        _garantir_rede_e_ies(db, rede, "UFG")

        res_post = client.post(
            f"/api/indicadores/{rede}/baseline-items",
            headers=headers,
            json={
                "ies": "UFG",
                "dimensao": 3,
                "subdimensao_codigo": "D3_DISCIPLINAS_LE",
                "ano_referencia": 2024,
                "valor": 12.5,
                "unidade": "disciplinas",
                "fonte": "ies",
            },
        )
        assert res_post.status_code == 201, res_post.text
        item = res_post.json()
        item_id = item["id"]
        assert item["subdimensao_codigo"] == "D3_DISCIPLINAS_LE"

        res_get = client.get(f"/api/indicadores/{rede}/baseline-items/{item_id}", headers=headers)
        assert res_get.status_code == 200
        assert res_get.json()["valor"] == 12.5

        res_put = client.put(
            f"/api/indicadores/{rede}/baseline-items/{item_id}",
            headers=headers,
            json={"valor": 15.0, "fonte": "manual"},
        )
        assert res_put.status_code == 200
        assert res_put.json()["valor"] == 15.0
        assert res_put.json()["fonte"] == "manual"

        res_del = client.delete(
            f"/api/indicadores/{rede}/baseline-items/{item_id}", headers=headers
        )
        assert res_del.status_code == 204
        assert (
            client.get(
                f"/api/indicadores/{rede}/baseline-items/{item_id}", headers=headers
            ).status_code
            == 404
        )
    finally:
        _limpar_rede(db, rede)
        db.close()


# ── Verificação dos artefatos de frontend quando public/ está montado ─────────


def test_onda4_frontend_contratos_se_public_presente():
    raiz = Path(__file__).resolve().parents[2]
    pub = raiz / "public" / "assets" / "js"
    bundle = pub / "dados" / "cadastro-campos.js"
    if not bundle.exists():
        pytest.skip("Diretório public/assets/js/ não montado neste contêiner.")

    cadastro_campos = bundle.read_text(encoding="utf-8")
    assert '"gestor_comite"' not in cadastro_campos
    assert '"dimensao_baseline_item"' in cadastro_campos
    assert "SAQUE_VISA_PLUS_EXTERIOR" in cadastro_campos

    alvos_49 = [
        pub / "controllers" / "painel-inicio.js",
        pub / "controllers" / "plano-acao.js",
        pub / "controllers" / "relatorios.js",
        pub / "controllers" / "configuracoes.js",
        pub / "controllers" / "beneficiarios.js",
        pub / "dimensoes" / "casa-dashboard.js",
        pub / "dimensoes" / "curriculo-dashboard.js",
        pub / "dimensoes" / "governanca-dashboard.js",
        pub / "dimensoes" / "mobilidade-dashboard.js",
        pub / "dimensoes" / "producao-dashboard.js",
        pub / "dimensoes" / "setor-nao-academico-dashboard.js",
    ]
    for arq in alvos_49:
        txt = arq.read_text(encoding="utf-8")
        assert "CGT_FILTROS_GLOBAIS" in txt and "queryString" in txt, str(arq)
