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
        self.db = SessionLocal()
        self.rede_id = "gaia"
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
