# -*- coding: utf-8 -*-
"""
test_api_refinements.py — Testes para Defeitos B-08 (Coleções inexistentes 404) e B-07 (Autenticação/Admin Fallback).
"""

import unittest

from fastapi.testclient import TestClient

from app.core.config import settings
from app.core.security import criar_jwt
from app.main import app


class TestApiRefinements(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.rede_id = "gaia"
        token = criar_jwt(
            {
                "sub": "admin@qaleph.io",
                "email": "admin@qaleph.io",
                "papel": "plataforma",
                "plataforma": True,
            }
        )
        self.headers = {"Authorization": f"Bearer {token}"}

    def test_b08_colecoes_inexistentes_retornam_404(self):
        """Valida que requisições para coleções não existentes retornam 404 Not Found (Defeito B-08)."""
        for colecao_invalida in ["producoes", "intelectual", "colecao_inexistente_xyz"]:
            res = self.client.get(f"/api/{self.rede_id}/{colecao_invalida}", headers=self.headers)
            self.assertEqual(
                res.status_code,
                404,
                f"Esperado 404 para coleção inexistente '{colecao_invalida}', obteve {res.status_code}",
            )
            data = res.json()
            self.assertIn("detail", data)

    def test_b08_colecao_valida_retorna_200(self):
        """Valida que coleções relacionais válidas retornam 200 OK."""
        for colecao_valida in ["termos", "comunicacao_ppgs", "riscos"]:
            res = self.client.get(f"/api/{self.rede_id}/{colecao_valida}", headers=self.headers)
            self.assertEqual(
                res.status_code,
                200,
                f"Esperado 200 para coleção válida '{colecao_valida}', obteve {res.status_code}",
            )
            data = res.json()
            if isinstance(data, dict):
                self.assertIn("documentos", data)
                self.assertIn("total", data)
            else:
                self.assertIsInstance(data, list)

    def test_b07_auth_config_retorna_status(self):
        """Valida endpoint de configuração pública de autenticação Google."""
        res = self.client.get("/api/auth/config")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("google_client_id", data)

    def test_b07_login_admin_fallback(self):
        """Valida autenticação com credenciais administrativas temporárias (fallback)."""
        payload = {
            "usuario": settings.ADMIN_USER,
            "senha": settings.ADMIN_PASSWORD,
            "rede": self.rede_id,
        }
        res = self.client.post("/api/auth/login-admin", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertTrue(data.get("ok"))
        self.assertIn("token", data)
        self.assertIn("usuario", data)
        self.assertIn("sessao", data)
        self.assertEqual(data["sessao"]["papel"], "plataforma")

    def test_b07_login_admin_senha_incorreta_retorna_401(self):
        """Valida que credenciais administrativas incorretas são rejeitadas com 401."""
        payload = {
            "usuario": settings.ADMIN_USER,
            "senha": "senha_errada_invalida",
            "rede": self.rede_id,
        }
        res = self.client.post("/api/auth/login-admin", json=payload)
        self.assertEqual(res.status_code, 401)

    def test_chamado_suporte_global_sem_fk_auditoria(self):
        """Valida POST/PUT em /api/__global__/chamados sem violar fk_auditoria_mutacao_rede."""
        from sqlalchemy import text

        from app.core.database import SessionLocal
        from app.core.security import criar_jwt

        tok_user = criar_jwt(
            {
                "sub": "suporte_teste@ufg.br",
                "email": "suporte_teste@ufg.br",
                "nome": "Usuário Suporte",
                "plataforma": False,
            }
        )
        res_post = self.client.post(
            "/api/__global__/chamados",
            headers={"Authorization": f"Bearer {tok_user}"},
            json={
                "tipo": "erro",
                "texto": "Erro ao testar suporte global",
                "situacao": "aberto",
                "uid": "suporte_teste@ufg.br",
                "email": "suporte_teste@ufg.br",
                "nome": "Usuário Suporte",
                "url": "/demo/",
            },
        )
        self.assertEqual(res_post.status_code, 201, res_post.text)
        chamado_id = res_post.json()["id"]

        tok_plat = criar_jwt(
            {
                "sub": "admin@qaleph.io",
                "email": "admin@qaleph.io",
                "nome": "Admin Plataforma",
                "plataforma": True,
            }
        )
        try:
            res_put = self.client.put(
                f"/api/__global__/chamados/{chamado_id}",
                headers={"Authorization": f"Bearer {tok_plat}"},
                json={"situacao": "resolvido", "resposta": "Corrigido em teste."},
            )
            self.assertEqual(res_put.status_code, 200, res_put.text)
            self.assertEqual(res_put.json()["situacao"], "resolvido")
        finally:
            db = SessionLocal()
            try:
                db.execute(text("DELETE FROM chamados WHERE id = :id"), {"id": chamado_id})
                db.execute(
                    text("DELETE FROM auditoria_mutacao WHERE registro_id = :id"),
                    {"id": str(chamado_id)},
                )
                db.commit()
            finally:
                db.close()
