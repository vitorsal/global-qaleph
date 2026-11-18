# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.18 (SEG-001, ARQ-004):
Atualização da coleção `beneficiarios` em CGT_CAMPOS.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda318Beneficiarios(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)
        self.campos = {c["nome"]: c for c in data["beneficiarios"]["variantes"][""]}

    def test_tipos_corrigidos_de_area_para_texto_select(self):
        self.assertEqual(self.campos["cpf"]["tipo"], "texto")
        self.assertEqual(self.campos["cpf"].get("mascara"), "cpf")
        self.assertEqual(self.campos["cpf"].get("validacao"), "cpf")
        self.assertEqual(self.campos["email"]["tipo"], "texto")
        self.assertEqual(self.campos["email"].get("validacao"), "email")
        self.assertEqual(self.campos["raca_cor"]["tipo"], "select")
        for nome in (
            "nacionalidade",
            "pais_residencia",
            "passaporte",
            "instituicao_exterior",
        ):
            self.assertEqual(self.campos[nome]["tipo"], "texto")

    def test_pcd_e_campos_lgpd(self):
        self.assertIn("nao_declarado", self.campos["pcd"]["opcoes"])
        self.assertIn("nao_possui", self.campos["pcd"]["opcoes"])
        for nome in (
            "base_legal_tratamento",
            "finalidade_tratamento",
            "data_consentimento",
            "tema_id",
            "ano",
            "arquivo_id",
        ):
            self.assertIn(nome, self.campos)


if __name__ == "__main__":
    unittest.main()
