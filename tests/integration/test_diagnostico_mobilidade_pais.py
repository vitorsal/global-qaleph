# -*- coding: utf-8 -*-
"""Linha de base de mobilidade: país deriva continente e BRICS (ortogonal); formato opcional."""

import unittest

from fastapi.testclient import TestClient

from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models import DiagnosticoMobilidade


class TestDiagnosticoMobilidadePais(unittest.TestCase):
    def setUp(self):
        self.db = SessionLocal()
        self.rede = "demo"
        tok = criar_jwt({"sub": "t-mob", "email": "t@t", "nome": "T", "plataforma": True})
        self.h = {"Authorization": f"Bearer {tok}"}
        self.c = TestClient(app)
        self.base = f"/api/mobilidade/{self.rede}/diagnostico"
        self._limpar()

    def tearDown(self):
        self._limpar()
        self.db.close()

    def _limpar(self):
        self.db.query(DiagnosticoMobilidade).filter(
            DiagnosticoMobilidade.rede_id == self.rede,
            DiagnosticoMobilidade.modalidade.like("Teste País%"),
        ).delete(synchronize_session=False)
        self.db.commit()

    def _payload(self, **extra):
        p = {
            "instituicao_id": "UFG",
            "tipo_fluxo": "OUT",
            "modalidade": "Teste País Sanduíche",
            "qtd_bolsas": 3,
        }
        p.update(extra)
        return p

    def test_pais_brics_conta_no_continente_e_em_brics(self):
        r = self.c.post(
            self.base, json=self._payload(pais="China", formato="virtual"), headers=self.h
        )
        self.assertEqual(r.status_code, 201, r.text)
        d = r.json()
        self.assertEqual(d["continente"], "ASIA")
        self.assertTrue(d["is_brics"])
        self.assertEqual(d["pais"], "China")
        self.assertEqual(d["formato"], "virtual")

        r2 = self.c.put(f"{self.base}/{d['id']}", json={"pais": "Portugal"}, headers=self.h)
        self.assertEqual(r2.status_code, 200, r2.text)
        self.assertEqual(r2.json()["continente"], "EUROPA")
        self.assertFalse(r2.json()["is_brics"])

    def test_formato_nao_informado_fica_nulo(self):
        r = self.c.post(self.base, json=self._payload(pais="França"), headers=self.h)
        self.assertEqual(r.status_code, 201, r.text)
        self.assertIsNone(r.json()["formato"])

    def test_sem_pais_nem_continente_rejeita(self):
        r = self.c.post(self.base, json=self._payload(), headers=self.h)
        self.assertEqual(r.status_code, 422)
