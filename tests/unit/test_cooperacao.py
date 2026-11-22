# -*- coding: utf-8 -*-
"""
test_cooperacao.py — Testes automatizados para a Dimensão 2:
Cooperação e Visibilidade Internacional e Monitoramento de Metas (80%).
"""

import unittest
import uuid
from datetime import date

from fastapi.testclient import TestClient

from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models import (
    AcordoCooperacao,
    CotutelaDuplaTitulacao,
    DimensaoIndicador,
)
from app.schemas.indicadores import DimensaoIndicadorResponse
from app.schemas.planejamento import PlanoAcaoResponse
from app.services import cooperacao_service


class TestCooperacao(unittest.TestCase):
    def setUp(self):
        self.db = SessionLocal()
        self.rede_id = "demo"
        token = criar_jwt(
            {
                "sub": "admin-cooperacao-test",
                "email": "gestor@ufg.br",
                "nome": "Gestor de Cooperação",
                "plataforma": True,
            }
        )
        self.headers = {"Authorization": f"Bearer {token}"}
        self.client = TestClient(app)

        # Limpeza prévia de registros de teste
        self.limpar_banco()

    def tearDown(self):
        self.limpar_banco()
        self.db.close()

    def limpar_banco(self):
        self.db.query(AcordoCooperacao).filter(AcordoCooperacao.rede_id == self.rede_id).delete()
        self.db.query(CotutelaDuplaTitulacao).filter(
            CotutelaDuplaTitulacao.rede_id == self.rede_id
        ).delete()
        self.db.query(DimensaoIndicador).filter(
            DimensaoIndicador.rede_id == self.rede_id,
            DimensaoIndicador.nome.like("%Teste Cooperacao%"),
        ).delete()
        from sqlalchemy import text as sql_text

        for ppg in ("PPG-CIENCIA-COMP", "PPG-FISICA-UFG", "PPG-QUIMICA-UFG", "PPG-ECOLOGIA"):
            self.db.execute(
                sql_text(
                    "INSERT INTO ppg_rede (rede_id, codigo_ppg, criado_em) "
                    "VALUES (:r, :p, NOW()) ON CONFLICT DO NOTHING"
                ),
                {"r": self.rede_id, "p": ppg},
            )
        for tm in ("TEMA-ENERGIA", "TEMA-1"):
            self.db.execute(
                sql_text(
                    "INSERT INTO tema (nome, rede_id, coordenador_aposentado) "
                    "VALUES (:t, :r, false) ON CONFLICT DO NOTHING"
                ),
                {"t": tm, "r": self.rede_id},
            )
        self.db.commit()

    # ── 1. Parcerias e Acordos de Cooperação ────────────────────────────────

    def test_criar_acordo_sem_pdf_com_sucesso(self):
        payload = {
            "instituicao_id": "UFG",
            "nome_parceiro": "Université Sorbonne Paris Nord",
            "pais": "França",
            "regiao_geografica": "EUROPA",
            "tipo_parceria": "ACADEMICA_CIENTIFICA",
            "tema_id": "TEMA-BIOTEC",
            "data_inicio": "2024-03-01",
            "descricao": "Cooperação para mobilidade e pesquisa conjunta em Biotecnologia",
        }
        res = self.client.post(
            f"/api/cooperacao/{self.rede_id}/acordos", json=payload, headers=self.headers
        )
        self.assertEqual(res.status_code, 201)
        data = res.json()
        self.assertEqual(data["instituicao_id"], "UFG")
        self.assertEqual(data["nome_parceiro"], "Université Sorbonne Paris Nord")
        self.assertEqual(data["regiao_geografica"], "EUROPA")
        self.assertEqual(data["tipo_parceria"], "ACADEMICA_CIENTIFICA")
        self.assertEqual(data["tema_id"], "TEMA-BIOTEC")
        self.assertIn("id", data)

    def test_acordo_enum_invalido_rejeitado(self):
        # Região inválida
        payload_regiao_invalida = {
            "instituicao_id": "UFG",
            "nome_parceiro": "Oxford",
            "pais": "Reino Unido",
            "regiao_geografica": "POLO_NORTE",
            "tipo_parceria": "ACADEMICA_CIENTIFICA",
        }
        res = self.client.post(
            f"/api/cooperacao/{self.rede_id}/acordos",
            json=payload_regiao_invalida,
            headers=self.headers,
        )
        self.assertEqual(res.status_code, 422)

        # Tipo de parceria inválido
        payload_tipo_invalido = {
            "instituicao_id": "UFG",
            "nome_parceiro": "Oxford",
            "pais": "Reino Unido",
            "regiao_geografica": "EUROPA",
            "tipo_parceria": "PARCERIA_COMERCIAL",
        }
        res = self.client.post(
            f"/api/cooperacao/{self.rede_id}/acordos",
            json=payload_tipo_invalido,
            headers=self.headers,
        )
        self.assertEqual(res.status_code, 422)

    def test_listar_e_estatisticas_acordos(self):
        p1 = {
            "instituicao_id": "UFG",
            "nome_parceiro": "MIT",
            "pais": "Estados Unidos",
            "regiao_geografica": "AMERICA_NORTE",
            "tipo_parceria": "MULTISSETORIAL_INOVACAO",
        }
        p2 = {
            "instituicao_id": "USP",
            "nome_parceiro": "Tsinghua University",
            "pais": "China",
            "tipo_parceria": "ACADEMICA_CIENTIFICA",
            "tema_id": "TEMA-ENERGIA",
        }
        self.client.post(f"/api/cooperacao/{self.rede_id}/acordos", json=p1, headers=self.headers)
        self.client.post(f"/api/cooperacao/{self.rede_id}/acordos", json=p2, headers=self.headers)

        # Listagem
        res_lista = self.client.get(f"/api/cooperacao/{self.rede_id}/acordos", headers=self.headers)
        self.assertEqual(res_lista.status_code, 200)
        self.assertEqual(len(res_lista.json()), 2)

        # Filtro por tema
        res_filtro = self.client.get(
            f"/api/cooperacao/{self.rede_id}/acordos?tema_id=TEMA-ENERGIA", headers=self.headers
        )
        self.assertEqual(res_filtro.status_code, 200)
        self.assertEqual(len(res_filtro.json()), 1)
        self.assertEqual(res_filtro.json()[0]["nome_parceiro"], "Tsinghua University")

        # Estatísticas
        res_stats = self.client.get(
            f"/api/cooperacao/{self.rede_id}/acordos/estatisticas", headers=self.headers
        )
        self.assertEqual(res_stats.status_code, 200)
        stats = res_stats.json()
        self.assertEqual(stats["total_acordos"], 2)
        self.assertEqual(stats["por_regiao"].get("AMERICA_NORTE"), 1)
        self.assertEqual(stats["por_regiao"].get("ASIA"), 1)
        self.assertNotIn("BRICS", stats["por_regiao"])
        self.assertEqual(stats["total_brics"], 1)
        self.assertEqual(stats["acordos_com_tema"], 1)

    def test_derivacao_continente_e_brics_por_pais(self):
        from app.schemas.cooperacao import AcordoCooperacaoCreate

        casos = {
            "China": ("ASIA", True),
            "CHN": ("ASIA", True),
            "África do Sul": ("AFRICA", True),
            "Egito": ("AFRICA", True),
            "Rússia": ("EUROPA", True),
            "Emirados Árabes Unidos": ("ASIA", True),
            "Portugal": ("EUROPA", False),
            "México": ("AMERICA_LATINA_CARIBE", False),
            "Estados Unidos": ("AMERICA_NORTE", False),
        }
        for pais, (cont, brics) in casos.items():
            a = AcordoCooperacaoCreate(
                instituicao_id="UFG",
                nome_parceiro="X Univ",
                pais=pais,
                tipo_parceria="ACADEMICA_CIENTIFICA",
            )
            self.assertEqual((a.regiao_geografica.value, a.is_brics), (cont, brics), pais)

    # ── 2. Cotutela e Dupla Titulação ───────────────────────────────────────

    def test_cotutela_e_resumo_por_ppg(self):
        # Linha de Base (2017-2024): PPG de Física
        c1 = {
            "ppg_id": "PPG-FISICA-UFG",
            "instituicao_id": "UFG",
            "tipo_titulacao": "COTUTELA",
            "ies_estrangeira": "University of Cambridge",
            "qtd_alunos_beneficiados": 3,
            "ano_referencia": 2022,
        }
        # Linha de Base: PPG de Química
        c2 = {
            "ppg_id": "PPG-QUIMICA-UFG",
            "instituicao_id": "UFG",
            "tipo_titulacao": "DUPLA_TITULACAO",
            "ies_estrangeira": "Politecnico di Milano",
            "qtd_alunos_beneficiados": 2,
            "ano_referencia": 2023,
        }
        # Execução (2026+): PPG de Física
        c3 = {
            "ppg_id": "PPG-FISICA-UFG",
            "instituicao_id": "UFG",
            "tipo_titulacao": "DUPLA_TITULACAO",
            "ies_estrangeira": "TU Munich",
            "qtd_alunos_beneficiados": 4,
            "ano_referencia": 2026,
        }

        res1 = self.client.post(
            f"/api/cooperacao/{self.rede_id}/cotutelas", json=c1, headers=self.headers
        )
        res2 = self.client.post(
            f"/api/cooperacao/{self.rede_id}/cotutelas", json=c2, headers=self.headers
        )
        res3 = self.client.post(
            f"/api/cooperacao/{self.rede_id}/cotutelas", json=c3, headers=self.headers
        )
        self.assertEqual(res1.status_code, 201)
        self.assertEqual(res2.status_code, 201)
        self.assertEqual(res3.status_code, 201)

        # Resumo consolidado por PPG
        res_resumo = self.client.get(
            f"/api/cooperacao/{self.rede_id}/cotutelas/resumo-ppg", headers=self.headers
        )
        self.assertEqual(res_resumo.status_code, 200)
        data = res_resumo.json()
        self.assertEqual(data["total_programas"], 2)  # PPG-FISICA e PPG-QUIMICA
        self.assertEqual(data["total_alunos_beneficiados"], 9)  # 3 + 2 + 4
        self.assertEqual(data["linha_base_2017_2024"]["total_alunos_beneficiados"], 5)  # 3 + 2
        self.assertEqual(data["execucao_2026_em_diante"]["total_alunos_beneficiados"], 4)

        # Validação do detalhamento do PPG de Física
        ppg_fisica = next(p for p in data["por_ppg"] if p["ppg_id"] == "PPG-FISICA-UFG")
        self.assertEqual(ppg_fisica["total_beneficiados"], 7)  # 3 + 4
        self.assertEqual(ppg_fisica["total_cotutelas"], 1)
        self.assertEqual(ppg_fisica["total_dupla_titulacao"], 1)
        self.assertIn("University of Cambridge", ppg_fisica["ies_estrangeiras"])
        self.assertIn("TU Munich", ppg_fisica["ies_estrangeiras"])

    def test_cotutela_quantidade_negativa_rejeitada(self):
        c_invalida = {
            "ppg_id": "PPG-COMP",
            "tipo_titulacao": "COTUTELA",
            "ies_estrangeira": "Stanford",
            "qtd_alunos_beneficiados": -1,
        }
        res = self.client.post(
            f"/api/cooperacao/{self.rede_id}/cotutelas", json=c_invalida, headers=self.headers
        )
        self.assertEqual(res.status_code, 422)

    # ── 3. Produção Intelectual Relevante (Legado removido na Onda 5.2) ─────

    def test_endpoints_producoes_destaque_removidos_onda52(self):
        res_get = self.client.get(
            f"/api/cooperacao/{self.rede_id}/producoes-destaque", headers=self.headers
        )
        self.assertEqual(res_get.status_code, 404)

        res_est = self.client.get(
            f"/api/cooperacao/{self.rede_id}/producoes-destaque/estatisticas", headers=self.headers
        )
        self.assertEqual(res_est.status_code, 404)

        res_post = self.client.post(
            f"/api/cooperacao/{self.rede_id}/producoes-destaque",
            json={"tema_id": "T1", "titulo": "Paper 1"},
            headers=self.headers,
        )
        self.assertIn(res_post.status_code, (404, 405))

    def test_calculo_teto_global_da_rede(self):
        # Verifica se a fórmula: min(90, max(60, 60 + qtd_associadas * 6)) é estrita
        # Cenário A: Sem associadas (apenas coordenadora) -> 60 produções
        info = cooperacao_service.calcular_limite_global_rede(self.db, self.rede_id)
        qtd_assoc = info["qtd_associadas"]
        limite_esperado = min(90, max(60, 60 + qtd_assoc * 6))
        self.assertEqual(info["limite_global"], limite_esperado)
        self.assertGreaterEqual(info["limite_global"], 60)
        self.assertLessEqual(info["limite_global"], 90)

    # ── 4. Monitoramento de Metas (Execução 80%) ─────────────────────────────

    def test_alerta_meta_abaixo_80_no_schema_indicadores(self):
        # 1. Indicador com execução < 80% (60%) -> DEVE acionar alerta
        ind_abaixo = DimensaoIndicadorResponse(
            id=uuid.uuid4(),
            rede_id=self.rede_id,
            dim=2,
            nome="Acordos Ativos",
            valor=60.0,
            meta=100.0,
        )
        self.assertEqual(ind_abaixo.percentual_atingimento, 60.0)
        self.assertTrue(ind_abaixo.alerta_abaixo_80_porcento)
        self.assertIn("abaixo do limiar de 80%", ind_abaixo.alerta_marco_anos)

        # 2. Indicador com execução >= 80% (85%) -> NÃO deve acionar alerta
        ind_acima = DimensaoIndicadorResponse(
            id=uuid.uuid4(),
            rede_id=self.rede_id,
            dim=2,
            nome="Publicações Internacionais",
            valor=85.0,
            meta=100.0,
        )
        self.assertEqual(ind_acima.percentual_atingimento, 85.0)
        self.assertFalse(ind_acima.alerta_abaixo_80_porcento)
        self.assertIsNone(ind_acima.alerta_marco_anos)

    def test_alerta_meta_abaixo_80_no_schema_planos_acao(self):
        # Ação com progresso 75% -> alerta True
        plano_atrasado = PlanoAcaoResponse(
            id=uuid.uuid4(),
            rede_id=self.rede_id,
            tema_nome="TEMA-BIOTEC",
            titulo="Workshop de Cooperação",
            progresso=75,
        )
        self.assertEqual(plano_atrasado.percentual_atingimento, 75.0)
        self.assertTrue(plano_atrasado.alerta_abaixo_80_porcento)

        # Ação com progresso 80% -> alerta False
        plano_ok = PlanoAcaoResponse(
            id=uuid.uuid4(),
            rede_id=self.rede_id,
            tema_nome="TEMA-BIOTEC",
            titulo="Missão Concluída",
            progresso=80,
        )
        self.assertEqual(plano_ok.percentual_atingimento, 80.0)
        self.assertFalse(plano_ok.alerta_abaixo_80_porcento)

    def test_endpoint_alertas_metas_80(self):
        # Cria um indicador abaixo de 80% no banco de dados
        novo_ind = DimensaoIndicador(
            id=uuid.uuid4(),
            rede_id=self.rede_id,
            dim=2,
            nome="Teste Cooperacao Indicador 1",
            valor=40.0,
            meta=100.0,
            atualizado_em=date.today(),
        )
        self.db.add(novo_ind)
        self.db.commit()

        res = self.client.get(
            f"/api/indicadores/{self.rede_id}/alertas/metas-80", headers=self.headers
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("total_abaixo_80", data)
        self.assertGreaterEqual(data["total_abaixo_80"], 1)
        alerta_encontrado = any(
            a["nome"] == "Teste Cooperacao Indicador 1" for a in data["indicadores_em_alerta"]
        )
        self.assertTrue(alerta_encontrado)

    def test_projetos_cooperacao_e_redes_internacionais_onda2(self):
        """Valida projetos_cooperacao em /api/cooperacao e CRUD de redes_internacionais (Onda 2)."""
        from app.models import ProjetoCooperacaoAcademica, RedeInternacional

        self.db.query(ProjetoCooperacaoAcademica).filter(
            ProjetoCooperacaoAcademica.rede_id == self.rede_id
        ).delete()
        self.db.query(RedeInternacional).filter(RedeInternacional.rede_id == self.rede_id).delete()
        self.db.commit()

        # 1. Projeto de Cooperação Acadêmica em /api/cooperacao/{rede}/projetos-cooperacao
        res_proj = self.client.post(
            f"/api/cooperacao/{self.rede_id}/projetos-cooperacao",
            json={
                "instituicao_id": "UFG",
                "tema_id": "TEMA-1",
                "nome_projeto": "Rede Climática Sul-Americana",
                "fomento": "ambos",
                "ies_estrangeira_parceira": "Universidad de Chile",
                "pais_parceiro": "Chile",
                "data_inicio": "2026-03-01",
                "status": "ativo",
                "valor_captado": 150000.0,
                "moeda": "BRL",
            },
            headers=self.headers,
        )
        self.assertEqual(res_proj.status_code, 201, res_proj.text)
        proj_criado = res_proj.json()
        proj_id = proj_criado["id"]
        self.assertEqual(proj_criado["regiao_geografica"], "AMERICA_LATINA_CARIBE")
        self.assertFalse(proj_criado["is_brics"])

        # Atualização com strings vazias, troca de país (BRICS) e data inválida
        res_proj_invalido = self.client.put(
            f"/api/cooperacao/{self.rede_id}/projetos-cooperacao/{proj_id}",
            json={"data_fim": "2025-01-01"},
            headers=self.headers,
        )
        self.assertEqual(res_proj_invalido.status_code, 400)

        res_proj_upd = self.client.put(
            f"/api/cooperacao/{self.rede_id}/projetos-cooperacao/{proj_id}",
            json={
                "ppg_id": "",
                "pais_parceiro": "China",
                "data_inicio": "2027-05-10",
                "moeda": "usd",
            },
            headers=self.headers,
        )
        self.assertEqual(res_proj_upd.status_code, 200, res_proj_upd.text)
        proj_upd = res_proj_upd.json()
        self.assertIsNone(proj_upd["ppg_id"])
        self.assertEqual(proj_upd["regiao_geografica"], "ASIA")
        self.assertTrue(proj_upd["is_brics"])
        self.assertEqual(proj_upd["ano"], 2027)
        self.assertEqual(proj_upd["ano_inicio"], 2027)
        self.assertEqual(proj_upd["moeda"], "USD")

        res_proj_stats = self.client.get(
            f"/api/cooperacao/{self.rede_id}/projetos-cooperacao/estatisticas",
            headers=self.headers,
        )
        self.assertEqual(res_proj_stats.status_code, 200)
        self.assertEqual(res_proj_stats.json()["total_projetos"], 1)

        # 2. Redes Internacionais
        res_rede = self.client.post(
            f"/api/cooperacao/{self.rede_id}/redes-internacionais",
            json={
                "instituicao_id": "UFG",
                "tema_id": "TEMA-1",
                "nome_rede": "Consórcio BRICS Sustentabilidade",
                "sigla": "CBS",
                "pais_sede": "China",
                "papel_ies": "coordenadora",
                "qtd_paises": 5,
                "ano_ingresso": 2026,
            },
            headers=self.headers,
        )
        self.assertEqual(res_rede.status_code, 201, res_rede.text)
        rede_item = res_rede.json()
        self.assertTrue(rede_item["is_brics"])
        self.assertEqual(rede_item["regiao_geografica"], "ASIA")

        res_rede_stats = self.client.get(
            f"/api/cooperacao/{self.rede_id}/redes-internacionais/estatisticas",
            headers=self.headers,
        )
        self.assertEqual(res_rede_stats.status_code, 200)
        self.assertEqual(res_rede_stats.json()["total_redes"], 1)
        self.assertEqual(res_rede_stats.json()["total_brics"], 1)

        # GET individual (edição) + atualização com membro_pleno, limpeza de FK e novo país/ano
        res_rede_get = self.client.get(
            f"/api/cooperacao/{self.rede_id}/redes-internacionais/{rede_item['id']}",
            headers=self.headers,
        )
        self.assertEqual(res_rede_get.status_code, 200, res_rede_get.text)

        res_rede_upd = self.client.put(
            f"/api/cooperacao/{self.rede_id}/redes-internacionais/{rede_item['id']}",
            json={
                "ppg_id": "",
                "papel_ies": "membro_pleno",
                "pais_sede": "Alemanha",
                "ano_ingresso": 2027,
            },
            headers=self.headers,
        )
        self.assertEqual(res_rede_upd.status_code, 200, res_rede_upd.text)
        rede_upd = res_rede_upd.json()
        self.assertIsNone(rede_upd["ppg_id"])
        self.assertEqual(rede_upd["papel_ies"], "membro_pleno")
        self.assertEqual(rede_upd["regiao_geografica"], "EUROPA")
        self.assertFalse(rede_upd["is_brics"])
        self.assertEqual(rede_upd["ano"], 2027)

        res_rede_sem_pais = self.client.post(
            f"/api/cooperacao/{self.rede_id}/redes-internacionais",
            json={
                "instituicao_id": "UFG",
                "nome_rede": "Rede Sem País",
                "papel_ies": "membro_pleno",
                "ano_ingresso": 2026,
            },
            headers=self.headers,
        )
        self.assertEqual(res_rede_sem_pais.status_code, 422)

        # Cleanup
        self.client.delete(
            f"/api/cooperacao/{self.rede_id}/projetos-cooperacao/{proj_id}",
            headers=self.headers,
        )
        self.client.delete(
            f"/api/cooperacao/{self.rede_id}/redes-internacionais/{rede_item['id']}",
            headers=self.headers,
        )

    def test_visibilidade_internacional_e_banca_tipo_participacao(self):
        """Valida CRUD de visibilidade_internacional e tipo_participacao em bancas_internacionais."""
        from app.models import BancaInternacional, VisibilidadeInternacional

        self.db.query(VisibilidadeInternacional).filter(
            VisibilidadeInternacional.rede_id == self.rede_id
        ).delete()
        self.db.query(BancaInternacional).filter(
            BancaInternacional.rede_id == self.rede_id
        ).delete()
        self.db.commit()

        # 1. Visibilidade Internacional (evento no exterior + prêmio)
        res_ev = self.client.post(
            f"/api/cooperacao/{self.rede_id}/visibilidade-internacional",
            json={
                "instituicao_id": "UFG",
                "tema_id": "TEMA-1",
                "tipo_registro": "evento_exterior",
                "titulo": "Simpósio Internacional de Sustentabilidade",
                "pais": "Portugal",
                "cidade": "Coimbra",
                "data_evento": "2026-09-10",
                "papel_participacao": "organizador",
                "categoria_participante": "docente",
                "publico_estimado": 180,
            },
            headers=self.headers,
        )
        self.assertEqual(res_ev.status_code, 201, res_ev.text)
        ev_data = res_ev.json()
        self.assertEqual(ev_data["regiao_geografica"], "EUROPA")
        self.assertEqual(ev_data["ano"], 2026)
        self.assertEqual(ev_data["categoria_participante"], "docente")

        # GET individual + atualização com limpeza de FK, mudança de país/data e validação de papel
        res_ev_get = self.client.get(
            f"/api/cooperacao/{self.rede_id}/visibilidade-internacional/{ev_data['id']}",
            headers=self.headers,
        )
        self.assertEqual(res_ev_get.status_code, 200, res_ev_get.text)

        res_ev_upd = self.client.put(
            f"/api/cooperacao/{self.rede_id}/visibilidade-internacional/{ev_data['id']}",
            json={
                "ppg_id": "",
                "pais": "Brasil",
                "data_evento": "2027-10-05",
                "categoria_participante": "pesquisador",
                "papel_participacao": "palestrante",
            },
            headers=self.headers,
        )
        self.assertEqual(res_ev_upd.status_code, 200, res_ev_upd.text)
        ev_upd = res_ev_upd.json()
        self.assertIsNone(ev_upd["ppg_id"])
        self.assertTrue(ev_upd["is_brics"])
        self.assertEqual(ev_upd["ano"], 2027)
        self.assertEqual(ev_upd["categoria_participante"], "pesquisador")
        self.assertEqual(ev_upd["papel_participacao"], "palestrante")

        res_ev_inv = self.client.post(
            f"/api/cooperacao/{self.rede_id}/visibilidade-internacional",
            json={
                "instituicao_id": "UFG",
                "tipo_registro": "evento_exterior",
                "titulo": "Papel inválido",
                "papel_participacao": "papel_inexistente",
            },
            headers=self.headers,
        )
        self.assertEqual(res_ev_inv.status_code, 422)

        res_stats = self.client.get(
            f"/api/cooperacao/{self.rede_id}/visibilidade-internacional/estatisticas",
            headers=self.headers,
        )
        self.assertEqual(res_stats.status_code, 200)
        self.assertEqual(res_stats.json()["total_eventos_exterior"], 1)

        # 2. Banca Internacional com tipo_participacao
        res_banca = self.client.post(
            f"/api/cooperacao/{self.rede_id}/bancas",
            json={
                "ppg_id": "PPG-ECOLOGIA",
                "nivel": "Doutorado",
                "titulo_trabalho": "Biodiversidade no Cerrado",
                "discente_nome": "Maria Silva",
                "membro_estrangeiro_nome": "Prof. Jean Dupont",
                "ies_estrangeira": "Sorbonne",
                "pais_estrangeiro": "França",
                "data_defesa": "2026-08-20",
                "formato": "Híbrida",
                "tipo_participacao": "coorientador_estrangeiro",
            },
            headers=self.headers,
        )
        self.assertEqual(res_banca.status_code, 201, res_banca.text)
        self.assertEqual(res_banca.json()["tipo_participacao"], "coorientador_estrangeiro")

        # tipo_participacao inválido deve retornar 422
        res_banca_inv = self.client.post(
            f"/api/cooperacao/{self.rede_id}/bancas",
            json={
                "ppg_id": "PPG-ECOLOGIA",
                "nivel": "Mestrado",
                "titulo_trabalho": "Teste",
                "discente_nome": "João",
                "membro_estrangeiro_nome": "Dr. Smith",
                "ies_estrangeira": "Oxford",
                "pais_estrangeiro": "Reino Unido",
                "data_defesa": "2026-08-20",
                "formato": "Remota",
                "tipo_participacao": "invalido_xyz",
            },
            headers=self.headers,
        )
        self.assertEqual(res_banca_inv.status_code, 422)

        # Cleanup
        self.client.delete(
            f"/api/cooperacao/{self.rede_id}/visibilidade-internacional/{ev_data['id']}",
            headers=self.headers,
        )
        self.client.delete(
            f"/api/cooperacao/{self.rede_id}/bancas/{res_banca.json()['id']}",
            headers=self.headers,
        )

    def test_acordo_nivel_abrangencia_ppg_e_checkbox_nao_academico(self):
        """Valida ppg_id, nivel_abrangencia, checkbox is_parceiro_nao_academico e data_fim vazia."""
        res = self.client.post(
            f"/api/cooperacao/{self.rede_id}/acordos",
            json={
                "instituicao_id": "UFG",
                "nome_parceiro": "Empresa Global Tech",
                "pais": "Alemanha",
                "nivel_abrangencia": "ppg",
                "ppg_id": "PPG-CIENCIA-COMP",
                "is_parceiro_nao_academico": True,
                "data_inicio": "2026-05-01",
                "data_fim": None,
            },
            headers=self.headers,
        )
        self.assertEqual(res.status_code, 201, res.text)
        data = res.json()
        self.assertEqual(data["nivel_abrangencia"], "ppg")
        self.assertEqual(data["ppg_id"], "PPG-CIENCIA-COMP")
        self.assertEqual(data["tipo_parceria"], "MULTISSETORIAL_INOVACAO")
        self.assertIsNone(data["data_fim"])

        # nivel_abrangencia inválido deve retornar 422
        res_inv = self.client.post(
            f"/api/cooperacao/{self.rede_id}/acordos",
            json={
                "instituicao_id": "UFG",
                "nome_parceiro": "Uni Teste",
                "pais": "França",
                "nivel_abrangencia": "invalido",
                "data_inicio": "2026-05-01",
            },
            headers=self.headers,
        )
        self.assertEqual(res_inv.status_code, 422)


if __name__ == "__main__":
    unittest.main()
