# -*- coding: utf-8 -*-
"""
test_onda5_calculos_alertas_paineis.py — Testes automatizados da Onda 5 da auditoria CAPES-Global:
  - 5.1 (F-07): GET /api/orcamento/{rede}/uso-cartao sobre vw_uso_cartao_dia_mes + alertas em registrar_despesa
  - 5.2 (K-01, K-02, K-03): views vw_cota_producao_intelectual, vw_cobertura_beneficiarios_ies e vw_analitico_execucao_financeira_ies
  - 5.3 / 5.9 (M-01, Edital 27.3): parâmetro tema_id em /cumprimento-metas/{marco}, recorte por_tema e alerta preventivo 2º ano
  - 5.4 (F-15, F-17, D-04, M-03): monitoramento_prazos para chegada (30d), retorno (60d), interstício (60m),
        evento impeditivo (15d) e novos marcos de prestação de contas; auto-criação de documentos na bolsa implementada
  - 5.5 (F-14): interstício exato via adicionar_meses() calendário
  - 5.6 (F-21, F-22): fracionamento PVB com bolsa_periodos, 1 único deslocamento/instalação e conversão dias -> 0,5/1
  - 5.7 (Edital 12.1.11): vw_equidade_ppg_ies com papel coordenadora/associada e aprovado/executado por PPG
  - 5.8 (Anexo II 3.1.2): seed catalogo_idhm_municipio (6 IES da GAIA) e derivação automática em tema_ppg
  - 5.10 (F-24, J-02): recursos_outras_fontes no relatório anual e união discriminada por tipo_relatorio
"""

import uuid
from datetime import date, timedelta

from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import text

from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models import (
    BolsaMobilidade,
    BolsaPeriodo,
    DespesaRede,
    DiagnosticoIes,
    DocumentoRede,
    Fap,
    MarcoGovernanca,
    Orcamento,
    PlanoAcao,
    ProducaoIntelectual,
    Projeto,
    Rede,
    RepasseRecurso,
    Tema,
    TemaPpg,
    TermoOutorga,
)
from app.schemas.mobilidade import (
    BolsaMobilidadeCreate,
    BolsaPeriodoInput,
    calcular_fim_intersticio_exato,
    calcular_total_concessao_anexos_vi_vii,
    converter_dias_pvb_mensalidades,
)
from app.schemas.planejamento import ProjetoResponse, TemaPpgCreate
from app.schemas.relatorios import (
    RelatorioAnualMonitoramentoConteudo,
    SalvarRelatorioPayload,
    validar_conteudo_relatorio_tipado,
)
from app.services import (
    mobilidade_service,
    orcamento_service,
    planejamento_service,
    relatorios_service,
)
from app.tasks.cron.prazos_bolsa import pendencias_da_bolsa
from app.tasks.monitoring.monitoramento_prazos import verificar_prazos_relatorios


client = TestClient(app)


def _headers_admin(rede: str) -> dict[str, str]:
    token = criar_jwt(
        {
            "sub": f"onda5_{rede}@qaleph.test",
            "email": f"onda5_{rede}@qaleph.test",
            "nome": "Auditor Onda 5",
            "rede": rede,
            "papel": "comite_gestor",
            "plataforma": True,
        }
    )
    return {"Authorization": f"Bearer {token}"}


def _garantir_rede_e_ies(db, rede_id: str, ies: str = "UFG", papel: str = "coordenadora") -> None:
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
                papel=papel,
                is_coordenadora=(papel == "coordenadora"),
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
        "documentos",
        "despesas",
        "repasses",
        "orcamento",
        "faps",
        "contrapartidas",
        "bolsas_mobilidade",
        "missoes_trabalho",
        "producoes_intelectuais",
        "plano_acao",
        "marcos_governanca",
        "relatorios_prestacao_contas",
        "termos",
        "projeto",
        "tema_ppg",
        "ppg_rede",
        "tema",
        "diagnostico_ies",
    ):
        db.execute(text(f"DELETE FROM {tbl} WHERE rede_id = :r"), {"r": rede_id})
    db.execute(text("DELETE FROM redes WHERE id = :r"), {"r": rede_id})
    db.commit()


def test_51_uso_cartao_bb_endpoint_e_alertas_nao_bloqueantes():
    """5.1 (F-07): GET /api/orcamento/{rede}/uso-cartao lê vw_uso_cartao_dia_mes com limites diário/mensal."""
    db = SessionLocal()
    rede = f"o5_uc_{uuid.uuid4().hex[:6]}"
    try:
        _garantir_rede_e_ies(db, rede)
        orc = Orcamento(
            id=f"{rede}_orc_1",
            rede_id=rede,
            exercicio=2026,
            rubrica="manutencao_projetos",
            fonte="capes",
            nivel="comite_gestor",
            instituicao_id="UFG",
            ies="UFG",
            aprovado=200000.0,
            executado=0.0,
        )
        rep = RepasseRecurso(
            id=uuid.uuid4(),
            rede_id=rede,
            ies="UFG",
            tipo_instrumento="auxpe",
            numero_processo="23038.0001/2026-01",
            numero_auxpe="AUXPE-2026-01",
            ano=2026,
            valor_repassado=200000.0,
        )
        db.add_all([orc, rep])
        db.flush()

        # 6 saques no mesmo dia (excede limite de 5 saques/dia)
        for _idx in range(6):
            db.add(
                DespesaRede(
                    id=uuid.uuid4(),
                    rede_id=rede,
                    orcamento_id=orc.id,
                    repasse_id=rep.id,
                    instituicao_id="UFG",
                    ies="UFG",
                    exercicio=2026,
                    rubrica="manutencao_projetos",
                    tipo_despesa="custeio",
                    subrubrica_codigo="EV_PJ_ADMIN_LOGISTICA",
                    meio_pagamento_auxpe="SAQUE_TAA_BB",
                    valor=900.0,
                    data_despesa=date(2026, 6, 10),
                    declaracao_ausencia_parentesco=True,
                    vedacao_verificada=True,
                )
            )
        # 7 boletos de R$ 19.000 em dias distintos => R$ 133.000 (> R$ 120.000 no mês)
        for idx in range(7):
            db.add(
                DespesaRede(
                    id=uuid.uuid4(),
                    rede_id=rede,
                    orcamento_id=orc.id,
                    repasse_id=rep.id,
                    instituicao_id="UFG",
                    ies="UFG",
                    exercicio=2026,
                    rubrica="manutencao_projetos",
                    tipo_despesa="custeio",
                    subrubrica_codigo="EV_PJ_ADMIN_LOGISTICA",
                    meio_pagamento_auxpe="BOLETO_GRU_TAA",
                    valor=19000.0,
                    data_despesa=date(2026, 6, 11 + idx),
                    declaracao_ausencia_parentesco=True,
                    vedacao_verificada=True,
                )
            )
        db.commit()

        resp = client.get(f"/api/orcamento/{rede}/uso-cartao", headers=_headers_admin(rede))
        assert resp.status_code == 200, resp.text
        data = resp.json()
        assert data["excede_limite_saques_dia"] is True
        assert data["max_saques_dia"] == 6
        assert data["excede_limite_boletos_mes"] is True
        assert data["maior_valor_boletos_mes"] == 133000.0

        alertas = orcamento_service._verificar_alertas_uso_cartao_despesa(
            db, rede_id=rede, repasse_id=rep.id, data_despesa_str="2026-06-10"
        )
        assert any("5 saques/dia" in a for a in alertas)
        assert any("120.000,00" in a for a in alertas)
    finally:
        _limpar_rede(db, rede)
        db.close()


def test_52_e_57_views_orfas_e_equidade_ppg():
    """5.2 (K-01, K-02, K-03) e 5.7: expõe as 3 views órfãs e corrige vw_equidade_ppg_ies."""
    db = SessionLocal()
    rede = f"o5_vw_{uuid.uuid4().hex[:6]}"
    try:
        _garantir_rede_e_ies(db, rede, ies="UFG", papel="coordenadora")
        _garantir_rede_e_ies(db, rede, ies="URCA", papel="associada")
        tema_sust = Tema(id=uuid.uuid4(), nome="Sustentabilidade", rede_id=rede, numero=1)
        db.add(tema_sust)
        db.flush()
        db.add(
            TemaPpg(
                id=uuid.uuid4(),
                rede_id=rede,
                tema_id=tema_sust.id,
                tema_nome="Sustentabilidade",
                ies="UFG",
                codigo_ppg="PPG001",
                nome_ppg="PPG Ecologia",
                nota="6",
                is_ies_coordenadora=True,
                situacao_ppg="em_funcionamento",
            )
        )
        db.add(
            Orcamento(
                id=f"{rede}_orc_ufg",
                rede_id=rede,
                exercicio=2026,
                rubrica="manutencao_projetos",
                fonte="capes",
                nivel="comite_gestor",
                instituicao_id="UFG",
                ies="UFG",
                aprovado=100000.0,
                executado=25000.0,
            )
        )
        db.add(
            Fap(
                id=uuid.uuid4(),
                rede_id=rede,
                fap="FAPEG",
                ies_beneficiaria="UFG",
                exercicio=2026,
                valor_estimado=50000.0,
                valor_repassado=30000.0,
                valor_executado=15000.0,
                status="vigente",
            )
        )
        db.add(
            ProducaoIntelectual(
                id=uuid.uuid4(),
                rede_id=rede,
                tema_id=tema_sust.id,
                instituicao_id="UFG",
                fase_projeto="DIAGNOSTICO_2017_2024",
                categoria="CIENTIFICA",
                tipo_manual="BIBLIOGRAFICA",
                subtipo="artigo",
                titulo="Artigo Exemplo GAIA",
                is_veiculo_internacional=True,
                is_destaque_impacto=False,
                possui_credito_capes=True,
            )
        )
        db.add(
            BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=rede,
                instituicao_id="UFG",
                beneficiario_nome="Bolsista Teste",
                modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                duracao_meses=6,
                tipo_fluxo="OUT",
                pais_destino="França",
                tema_id=tema_sust.id,
                ano=2026,
            )
        )
        db.commit()

        # K-01: vw_cota_producao_intelectual
        r_cotas = client.get(f"/api/producoes/{rede}/cotas-anexo-ii", headers=_headers_admin(rede))
        assert r_cotas.status_code == 200, r_cotas.text
        cotas = r_cotas.json()
        assert cotas["total_amostra"] == 1
        assert cotas["itens"][0]["instituicao_id"] == "UFG"

        # K-02: vw_cobertura_beneficiarios_ies (em cobertura-item-14-5 e endpoint próprio)
        r_cob = client.get(
            f"/api/indicadores/{rede}/cobertura-item-14-5", headers=_headers_admin(rede)
        )
        assert r_cob.status_code == 200, r_cob.text
        cob = r_cob.json()
        assert any(p["instituicao_id"] == "UFG" and p["bolsas"] == 1 for p in cob["por_ies"])

        r_cob_vw = client.get(
            f"/api/indicadores/{rede}/cobertura-beneficiarios-ies", headers=_headers_admin(rede)
        )
        assert r_cob_vw.status_code == 200, r_cob_vw.text
        assert len(r_cob_vw.json()) == 1

        # K-03: vw_analitico_execucao_financeira_ies
        r_exec = client.get(
            f"/api/orcamento/{rede}/execucao-financeira-ies", headers=_headers_admin(rede)
        )
        assert r_exec.status_code == 200, r_exec.text
        exec_ufg = [x for x in r_exec.json() if x["ies"] == "UFG"][0]
        assert exec_ufg["orcamento_aprovado"] == 100000.0
        assert exec_ufg["total_fap_executado"] == 15000.0

        # 5.7: vw_equidade_ppg_ies
        r_eq = client.get(f"/api/indicadores/{rede}/equidade-ppg", headers=_headers_admin(rede))
        assert r_eq.status_code == 200, r_eq.text
        eq_ufg = [x for x in r_eq.json() if x["ies"] == "UFG"][0]
        assert eq_ufg["papel"] == "coordenadora"
        assert eq_ufg["qtd_ppgs"] == 1
        assert eq_ufg["aprovado_por_ppg"] == 100000.0
        assert eq_ufg["executado_por_ppg"] == 25000.0
    finally:
        _limpar_rede(db, rede)
        db.close()


def test_53_e_59_metas_por_tema_e_alerta_ano_2():
    """5.3 (M-01) e 5.9: recorte tema_id em /cumprimento-metas/{marco}, por_tema e alerta 2º ano."""
    db = SessionLocal()
    rede = f"o5_mt_{uuid.uuid4().hex[:6]}"
    try:
        _garantir_rede_e_ies(db, rede)
        tema_a = Tema(id=uuid.uuid4(), nome="Tema A", rede_id=rede, numero=1)
        tema_b = Tema(id=uuid.uuid4(), nome="Tema B", rede_id=rede, numero=2)
        db.add_all([tema_a, tema_b])
        db.flush()
        db.add_all(
            [
                PlanoAcao(
                    id=uuid.uuid4(),
                    rede_id=rede,
                    tema_id=tema_a.id,
                    tema_nome="Tema A",
                    titulo="Ação A",
                    indicadores_metas=[
                        {
                            "titulo": "Ind A",
                            "tipo": "quantitativo",
                            "situacao_atual": 9,
                            "meta_2_ano": 10,
                        }
                    ],
                ),
                PlanoAcao(
                    id=uuid.uuid4(),
                    rede_id=rede,
                    tema_id=tema_b.id,
                    tema_nome="Tema B",
                    titulo="Ação B",
                    indicadores_metas=[
                        {
                            "titulo": "Ind B",
                            "tipo": "quantitativo",
                            "situacao_atual": 2,
                            "meta_2_ano": 10,
                        }
                    ],
                ),
            ]
        )
        db.commit()

        r_all = client.get(
            f"/api/indicadores/{rede}/cumprimento-metas/ano_2_intermediario",
            headers=_headers_admin(rede),
        )
        assert r_all.status_code == 200, r_all.text
        d_all = r_all.json()
        assert d_all["metas_estipuladas"] == 2
        assert d_all["metas_cumpridas"] == 0
        assert d_all["atende_80_porcento"] is False
        assert "Avaliação Intermediária" in (d_all["alerta_preventivo_ano_2"] or "")
        assert {pt["tema_nome"] for pt in d_all["por_tema"]} == {"Tema A", "Tema B"}

        r_tema = client.get(
            f"/api/indicadores/{rede}/cumprimento-metas/ano_2_intermediario?tema_id=Tema%20A",
            headers=_headers_admin(rede),
        )
        assert r_tema.status_code == 200, r_tema.text
        d_tema = r_tema.json()
        assert d_tema["tema_id"] == "Tema A"
        assert d_tema["metas_estipuladas"] == 1
        assert len(d_tema["por_tema"]) == 1
    finally:
        _limpar_rede(db, rede)
        db.close()


def test_54_prazos_derivados_e_monitoramento():
    """5.4 (F-15, F-17, D-04, M-03): alertas de chegada 30d, retorno 60d, interstício 60m, evento impeditivo 15d e marcos PC."""
    db = SessionLocal()
    rede = f"o5_pz_{uuid.uuid4().hex[:6]}"
    try:
        _garantir_rede_e_ies(db, rede)
        tema_clima = Tema(id=uuid.uuid4(), nome="Clima", rede_id=rede, numero=1)
        db.add(tema_clima)
        db.flush()

        hoje = date(2026, 11, 1)

        # M-03: Marcos de prestação de contas anual e final a 15 dias
        db.add_all(
            [
                MarcoGovernanca(
                    rede_id=rede,
                    tipo_marco="PRESTACAO_CONTAS_ANUAL",
                    ano_referencia=2026,
                    data_limite_capes=hoje + timedelta(days=15),
                    status_entrega="PENDENTE",
                ),
                MarcoGovernanca(
                    rede_id=rede,
                    tipo_marco="PRESTACAO_CONTAS_FINAL",
                    data_limite_capes=hoje + timedelta(days=15),
                    status_entrega="PENDENTE",
                ),
            ]
        )

        # F-17 (chegada 30d e retorno 60d) + F-15 (interstício 60m)
        db.add(
            BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=rede,
                instituicao_id="UFG",
                beneficiario_nome="Bolsista Chegada 30d",
                modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                duracao_meses=6,
                tipo_fluxo="OUT",
                pais_destino="Portugal",
                status="implementada",
                data_inicio=hoje
                - timedelta(days=15),  # prazo chegada = data_inicio + 30 = hoje + 15
                data_fim=date(2027, 4, 15),
                ano=2026,
            )
        )
        db.add(
            BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=rede,
                instituicao_id="UFG",
                beneficiario_nome="Bolsista Intersticio 60m",
                modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                duracao_meses=6,
                tipo_fluxo="OUT",
                pais_destino="Alemanha",
                status="em_intersticio",
                data_inicio=date(2021, 5, 1),
                data_fim=date(2021, 10, 31),
                data_retorno_brasil=date(2021, 11, 16),  # +60 meses = 2026-11-16 (15 dias de hoje)
                intersticio_inicio=date(2021, 11, 16),
                intersticio_fim=date(2022, 5, 16),
                ano=2026,
            )
        )

        # D-04: Evento impeditivo sem comunicação à CAPES (prazo 15 dias)
        db.add(
            Projeto(
                id=f"{rede}_proj_1",
                rede_id=rede,
                tema_id=tema_clima.id,
                titulo="Projeto Impeditivo",
                ies_executora="UFG",
                evento_impeditivo_data=hoje - timedelta(days=8),  # faltam 7 dias
                evento_impeditivo_tipo="afastamento_involuntario",
                data_comunicacao_capes=None,
            )
        )
        db.commit()

        alertas = verificar_prazos_relatorios(db=db, hoje=hoje, dry_run=True, rede_id_filtro=rede)
        tipos_e_cats = {a.get("categoria") or a.get("tipo_relatorio") for a in alertas}
        assert "PRESTACAO_CONTAS_ANUAL" in tipos_e_cats
        assert "PRESTACAO_CONTAS_FINAL" in tipos_e_cats
        # Chegada (D+15/D+25/D+30 do início da bolsa) é régua do evento SEGURO_SAUDE
        assert "SEGURO_SAUDE" in tipos_e_cats
        assert "INTERSTICIO_PRAZO_MAXIMO_60_MESES" in tipos_e_cats
        assert "EVENTO_IMPEDITIVO_15_DIAS" in tipos_e_cats

        # Valida ProjetoResponse derivando prazo de 15 dias
        proj_resp = ProjetoResponse.model_validate(
            db.query(Projeto).filter(Projeto.id == f"{rede}_proj_1").first()
        )
        assert proj_resp.prazo_comunicacao_capes == (hoje - timedelta(days=8) + timedelta(days=15))
        assert proj_resp.alerta_prazo_comunicacao is not None

        # Valida pendencias_da_bolsa (prazos_bolsa.py)
        pends = pendencias_da_bolsa(
            {
                "beneficiario_nome": "Teste",
                "tipo": "DOUTORADO_SANDUICHE_EXTERIOR",
                "status": "implementada",
                "prazo_pc_chegada": (hoje + timedelta(days=10)).isoformat(),
                "intersticio_prazo_limite": (hoje + timedelta(days=20)).isoformat(),
            },
            hoje.isoformat(),
        )
        assert any("chegada" in p.oque.lower() for p in pends)
        assert any("60 meses" in p.oque.lower() for p in pends)

        # Valida auto-criação de documentos ao cadastrar/implementar bolsa
        termo = TermoOutorga(
            id=uuid.uuid4(),
            rede_id=rede,
            tipo="outorga_bolsista_exterior",
            parte_tipo="beneficiario",
            status="assinado",
            assinatura_dirigente_maximo=True,
            assinatura_pro_reitor=True,
        )
        db.add(termo)
        db.flush()
        b_impl = mobilidade_service.criar_bolsa(
            db,
            rede,
            BolsaMobilidadeCreate(
                categoria_beneficiario="pos_graduando",
                nivel_curso="doutorado",
                instituicao_id="UFG",
                beneficiario_nome="Bolsista AutoDocs",
                declaracao_ausencia_parentesco=True,
                declaracao_nao_acumulacao=True,
                modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                duracao_meses=6,
                tipo_fluxo="OUT",
                pais_destino="Espanha",
                status="implementada",
                data_inicio=date(2026, 7, 1),
                data_fim=date(2026, 12, 31),
                ano=2026,
            ),
        )
        docs_criados = (
            db.query(DocumentoRede)
            .filter(DocumentoRede.rede_id == rede, DocumentoRede.bolsa_id == b_impl.id)
            .all()
        )
        assert {d.tipo for d in docs_criados} == {
            "comprovante_chegada",
            "apolice_seguro",
            "comprovante_retorno",
        }
    finally:
        _limpar_rede(db, rede)
        db.close()


def test_55_e_56_intersticio_exato_e_pvb_fracionamento():
    """5.5 (F-14) e 5.6 (F-21, F-22): interstício exato por calendário e fracionamento PVB."""
    # F-14: meses calendário exatos (não 30 dias fixos)
    assert calcular_fim_intersticio_exato(date(2026, 3, 1), 9.0) == date(2026, 12, 1)
    assert calcular_fim_intersticio_exato(date(2026, 1, 31), 1.0) == date(2026, 2, 28)

    b_schema = BolsaMobilidadeCreate(
        categoria_beneficiario="pos_graduando",
        nivel_curso="doutorado",
        instituicao_id="UFG",
        beneficiario_nome="Bolsista Interstício Exato",
        modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
        duracao_meses=9,
        tipo_fluxo="OUT",
        pais_destino="Alemanha",
        data_inicio=date(2026, 1, 1),
        data_fim=date(2026, 2, 28),
        data_retorno_brasil=date(2026, 3, 1),
        ano=2026,
    )
    assert b_schema.intersticio_fim == date(2026, 12, 1)

    # F-22: PV Brasil <= 15 dias -> 0,5 mensalidade; 16+ dias -> 1 mensalidade
    assert converter_dias_pvb_mensalidades(10) == 0.5
    assert converter_dias_pvb_mensalidades(15) == 0.5
    assert converter_dias_pvb_mensalidades(16) == 1.0
    assert converter_dias_pvb_mensalidades(45) == 1.5
    assert converter_dias_pvb_mensalidades(46) == 2.0

    # F-21: PVB fracionado em 2 períodos (10 dias = 0,5m + 20 dias = 1,0m -> 1,5 mensalidades) e 1 único deslocamento/instalação
    total_pvb = calcular_total_concessao_anexos_vi_vii(
        modalidade="PROFESSOR_VISITANTE_BRASIL",
        periodos=[
            BolsaPeriodoInput(ordem=1, inicio=date(2026, 4, 1), fim=date(2026, 4, 10)),
            BolsaPeriodoInput(ordem=2, inicio=date(2026, 8, 1), fim=date(2026, 8, 20)),
        ],
        valor_mensalidade=14000.0,
        valor_auxilio_deslocamento=2000.0,
        valor_auxilio_instalacao=2200.0,
    )
    assert total_pvb == 14000.0 * 1.5 + 2000.0 + 2200.0

    # Persistência em bolsa_periodos
    db = SessionLocal()
    rede = f"o5_pv_{uuid.uuid4().hex[:6]}"
    try:
        _garantir_rede_e_ies(db, rede)
        criada = mobilidade_service.criar_bolsa(
            db,
            rede,
            BolsaMobilidadeCreate(
                categoria_beneficiario="docente",
                instituicao_id="UFG",
                beneficiario_nome="Prof Visitante Fracionado",
                modalidade="PROFESSOR_VISITANTE_BRASIL",
                tipo_fluxo="IN",
                pais_origem="França",
                qtd_periodos_fracionamento=2,
                periodos=[
                    BolsaPeriodoInput(ordem=1, inicio=date(2026, 4, 1), fim=date(2026, 4, 10)),
                    BolsaPeriodoInput(ordem=2, inicio=date(2026, 8, 1), fim=date(2026, 8, 20)),
                ],
                valor_mensalidade=14000.0,
                valor_seguro_saude=400.0,
                valor_auxilio_deslocamento=2000.0,
                valor_auxilio_instalacao=2200.0,
                ano=2026,
            ),
        )
        periodos_db = db.query(BolsaPeriodo).filter(BolsaPeriodo.bolsa_id == criada.id).all()
        assert len(periodos_db) == 2
        assert float(criada.valor_total_concessao) == 25800.0
    finally:
        _limpar_rede(db, rede)
        db.close()


def test_58_idhm_seed_e_derivacao_automatica():
    """5.8: confirma catálogo IDH-M para municípios das 6 IES da GAIA e derivação automática em tema_ppg."""
    db = SessionLocal()
    rede = f"o5_id_{uuid.uuid4().hex[:6]}"
    try:
        _garantir_rede_e_ies(db, rede)
        db.add(Tema(nome="Equidade", rede_id=rede, numero=1))
        db.commit()

        municipios = {
            r[0]: float(r[1])
            for r in db.execute(
                text("SELECT municipio, idhm FROM catalogo_idhm_municipio")
            ).fetchall()
        }
        for mun in (
            "Goiânia",
            "Rio Verde",
            "Seropédica",
            "São Paulo",
            "Santa Cruz do Sul",
            "Crato",
        ):
            assert mun in municipios

        res_ppg = planejamento_service.vincular_ppg_tema(
            db,
            rede,
            TemaPpgCreate(
                tema_nome="Equidade",
                ies="UFG",
                codigo_ppg="PPG_CAV_01",
                nome_ppg="PPG Interior",
                nota="5",
                municipio_ppg="Cavalcante",
                uf_ppg="GO",
            ),
        )
        assert res_ppg["idhm_municipio"] == 0.584
        assert res_ppg["idhm_ate_0699"] is True
    finally:
        _limpar_rede(db, rede)
        db.close()


def test_510_relatorio_anual_outras_fontes_e_uniao_discriminada():
    """5.10 (F-24, J-02): consolida recursos_outras_fontes e valida conteudo via união discriminada."""
    # J-02: validação via união discriminada
    validado = validar_conteudo_relatorio_tipado(
        "RELATORIO_ANUAL_MONITORAMENTO",
        {
            "andamento_fisico_academico": "Avanço regular",
            "recursos_outras_fontes": [
                {"fonte": "FAPEG", "ies": "UFG", "exercicio": 2026, "valor_aprovado": 50000.0}
            ],
        },
    )
    assert validado["andamento_fisico_academico"] == "Avanço regular"
    assert len(validado["recursos_outras_fontes"]) == 1

    # Tipo inválido na lista de recursos_outras_fontes falha via união discriminada
    try:
        validar_conteudo_relatorio_tipado(
            "RELATORIO_ANUAL_MONITORAMENTO",
            {"recursos_outras_fontes": [{"valor_aprovado": "nao_numero"}]},
        )
        raise AssertionError("Deveria falhar na união discriminada para valor_aprovado inválido")
    except ValidationError:
        pass

    assert "recursos_outras_fontes" in RelatorioAnualMonitoramentoConteudo.model_fields

    # F-24: consolidação automática de recursos de outras fontes e FAPs
    db = SessionLocal()
    rede = f"o5_rl_{uuid.uuid4().hex[:6]}"
    try:
        _garantir_rede_e_ies(db, rede)
        db.add(
            Orcamento(
                id=f"{rede}_orc_fap",
                rede_id=rede,
                exercicio=2026,
                rubrica="manutencao_projetos",
                fonte="fap",
                fonte_nome="FAPEG",
                nivel="comite_gestor",
                instituicao_id="UFG",
                ies="UFG",
                aprovado=40000.0,
                executado=10000.0,
            )
        )
        db.add(
            Fap(
                id=uuid.uuid4(),
                rede_id=rede,
                fap="FAPESP",
                ies_beneficiaria="UFG",
                exercicio=2026,
                valor_estimado=30000.0,
                valor_repassado=20000.0,
                valor_executado=5000.0,
                numero_act="ACT-01/2026",
                status="vigente",
            )
        )
        db.commit()

        relatorios_service.salvar_relatorio_conteudo(
            db,
            rede,
            "RELATORIO_ANUAL_MONITORAMENTO",
            SalvarRelatorioPayload(
                ano_referencia=2026,
                conteudo={"andamento_fisico_academico": "Resumo ano 1"},
            ),
        )
        detalhe = relatorios_service.obter_relatorio_detalhe(
            db, rede, "RELATORIO_ANUAL_MONITORAMENTO"
        )
        fontes = detalhe.conteudo.get("recursos_outras_fontes") or []
        assert len(fontes) == 2
        assert {f["fonte"] for f in fontes} == {"FAPEG", "FAPESP"}
    finally:
        _limpar_rede(db, rede)
        db.close()
