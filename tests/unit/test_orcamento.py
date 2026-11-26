# -*- coding: utf-8 -*-
"""
test_orcamento.py — Testes automatizados para gestão de orçamento e callable registrarOrcamento (Defeito B-01).
"""

import unittest

from fastapi.testclient import TestClient

from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.services import membros_repo


EMAIL_TESTE = "teste_orcamento_ca@qaleph.test"


class TestOrcamento(unittest.TestCase):
    def setUp(self):
        from sqlalchemy import text

        self.db = SessionLocal()
        self.rede_id = "gaia"
        self.db.execute(
            text(
                "INSERT INTO redes (id, nome, ativa) VALUES (:r, 'Rede GAIA', TRUE) ON CONFLICT DO NOTHING"
            ),
            {"r": self.rede_id},
        )
        self.db.execute(
            text(
                "INSERT INTO painel_config (rede_id, rede_nome, periodo_inicio, periodo_fim) "
                "VALUES (:r, 'Rede GAIA', '2026-01-01', '2030-12-31') ON CONFLICT DO NOTHING"
            ),
            {"r": self.rede_id},
        )
        self.db.execute(
            text(
                "INSERT INTO diagnostico_ies (rede_id, ies, papel, is_coordenadora) "
                "VALUES (:r, 'UFG', 'coordenadora', TRUE) ON CONFLICT DO NOTHING"
            ),
            {"r": self.rede_id},
        )
        self.db.execute(
            text(
                "INSERT INTO tema (id, nome, rede_id) "
                "VALUES (gen_random_uuid(), 'Biodiversidade e Sustentabilidade', :r) "
                "ON CONFLICT (rede_id, nome) DO NOTHING"
            ),
            {"r": self.rede_id},
        )
        self.db.commit()
        # Vínculo próprio do teste (não depende de membros reais do banco de dev).
        membros_repo.salvar(
            self.db,
            self.rede_id,
            {
                "email": EMAIL_TESTE,
                "nome": "Teste CA",
                "papel": "comite_administrativo",
                "ies_origem": "UFG",
                "ativo": True,
            },
        )
        token = criar_jwt(
            {
                "sub": EMAIL_TESTE,
                "email": EMAIL_TESTE,
                "papel": "comite_administrativo",
                "plataforma": False,
            }
        )
        self.headers = {"Authorization": f"Bearer {token}"}
        self.client = TestClient(app)

    def tearDown(self):
        m = membros_repo.obter(self.db, self.rede_id, EMAIL_TESTE)
        if m is not None:
            self.db.delete(m)
            self.db.commit()
        self.db.close()

    def test_registrar_orcamento_callable_sucesso(self):
        """Valida que POST /api/functions/registrarOrcamento grava a dotação e retorna 200 com orcamento_id."""
        payload = {
            "rede": self.rede_id,
            "exercicio": 2026,
            "fonte": "capes",
            "fonte_nome": "",
            "nivel": "tema",
            "escopo": "tema",
            "nome": "Biodiversidade e Sustentabilidade",
            "rubrica": "missoes_trabalho",
            "ies": "UFG",
            "tema": "Biodiversidade e Sustentabilidade",
            "aprovado": 687282.52,
        }
        res = self.client.post(
            "/api/functions/registrarOrcamento",
            json=payload,
            headers=self.headers,
        )
        self.assertEqual(res.status_code, 200)
        corpo = res.json()
        self.assertTrue(corpo.get("ok"))
        dados = corpo.get("dados")
        self.assertIsNotNone(dados)
        self.assertIn("orcamento_id", dados)
        self.assertEqual(dados["aprovado"], 687282.52)
        self.assertEqual(dados["ies"], "UFG")
        self.assertEqual(dados["tema"], "Biodiversidade e Sustentabilidade")

    def test_listar_e_resumo_orcamento(self):
        """Valida listagem e resumo financeiro de orçamento da rede."""
        self.test_registrar_orcamento_callable_sucesso()
        res_lista = self.client.get(
            f"/api/orcamento/{self.rede_id}",
            headers=self.headers,
        )
        self.assertEqual(res_lista.status_code, 200)
        linhas = res_lista.json()
        self.assertIsInstance(linhas, list)
        self.assertGreaterEqual(len(linhas), 1)

        res_resumo = self.client.get(
            f"/api/orcamento/{self.rede_id}/resumo",
            headers=self.headers,
        )
        self.assertEqual(res_resumo.status_code, 200)
        resumo = res_resumo.json()
        self.assertGreaterEqual(resumo["total_aprovado"], 687282.52)

    def test_alocacao_comite_gestor_acoes_institucionais_e_repasse_simples(self):
        """Valida fluxo Comitê Gestor (Missões, Ações Institucionais, Bolsas), Tema e Repasse."""
        # 1. Comitê Gestor por IES -> aceita acoes_institucionais
        criados_orc: list[str] = []
        for rub, val in (
            ("missoes_trabalho", 50000.0),
            ("acoes_institucionais", 120000.0),
            ("bolsas", 80000.0),
        ):
            r = self.client.post(
                f"/api/orcamento/{self.rede_id}",
                json={
                    "exercicio": 2026,
                    "fonte": "capes",
                    "nivel": "comite_gestor",
                    "instituicao_id": "UFG",
                    "ies": "UFG",
                    "rubrica": rub,
                    "aprovado": val,
                    "solicitado": val,
                },
                headers=self.headers,
            )
            self.assertEqual(r.status_code, 201, r.text)
            body = r.json()
            criados_orc.append(body["id"])
            self.assertEqual(body["nivel"], "comite_gestor")
            self.assertEqual(body["rubrica"], rub)
            self.assertEqual(body["ies"], "UFG")

        # 2. Tema Estratégico -> Missões, Manutenção de Projetos, Bolsas
        for rub, val in (
            ("missoes_trabalho", 30000.0),
            ("manutencao_projetos", 70000.0),
            ("bolsas", 40000.0),
        ):
            r = self.client.post(
                f"/api/orcamento/{self.rede_id}",
                json={
                    "exercicio": 2026,
                    "fonte": "capes",
                    "nivel": "tema",
                    "tema": "Biodiversidade e Sustentabilidade",
                    "ies": "UFG",
                    "rubrica": rub,
                    "aprovado": val,
                    "solicitado": val,
                },
                headers=self.headers,
            )
            self.assertEqual(r.status_code, 201, r.text)
            body = r.json()
            criados_orc.append(body["id"])
            self.assertEqual(body["nivel"], "tema")
            self.assertEqual(body["rubrica"], rub)
            self.assertEqual(body["ies"], "UFG")

        # 3. Repasse simples (valor, data e instrumento) em /api/{rede}/repasses
        r_rep = self.client.post(
            f"/api/{self.rede_id}/repasses",
            json={
                "valor_repassado": 250000.0,
                "data_repasse": "2026-07-10",
                "tipo_instrumento": "ted",
                "ies": "UFG",
                "situacao": "em_execucao",
            },
            headers=self.headers,
        )
        self.assertEqual(r_rep.status_code, 201, r_rep.text)
        rep = r_rep.json()
        self.assertEqual(rep["tipo_instrumento"], "ted")
        self.assertEqual(rep["ano"], 2026)
        self.assertEqual(rep["data_repasse"], "2026-07-10")

        r_rep_list = self.client.get(
            f"/api/orcamento/{self.rede_id}/repasses",
            headers=self.headers,
        )
        self.assertEqual(r_rep_list.status_code, 200)
        self.assertTrue(any(x.get("data_repasse") == "2026-07-10" for x in r_rep_list.json()))

        # Limpa registros criados pelo teste (inclui eventual linha órfã do primeiro run se existir)
        for oid in criados_orc:
            self.client.delete(f"/api/orcamento/{self.rede_id}/{oid}", headers=self.headers)
        r_reps_all = self.client.get(f"/api/{self.rede_id}/repasses", headers=self.headers)
        if r_reps_all.status_code == 200:
            for it in r_reps_all.json():
                if it.get("data_repasse") == "2026-07-10" and it.get("valor_repassado") == 250000.0:
                    self.client.delete(
                        f"/api/{self.rede_id}/repasses/{it['id']}", headers=self.headers
                    )
