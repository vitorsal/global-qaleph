# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.3 (MET-003):
Reescrita da coleção `dimensoes` em CGT_CAMPOS para alinhamento com
DimensaoIndicadorCreate (dim e nome obrigatórios, remoção de ordem,
campos quantitativos e qualitativos).
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda33Dimensoes(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)
        self.campos = {c["nome"]: c for c in data["dimensoes"]["variantes"][""]}

    def test_campos_obrigatorios_dim_e_nome_presentes(self):
        self.assertIn("dim", self.campos)
        self.assertTrue(self.campos["dim"].get("obrigatorio"))
        valores_dim = [o["valor"] for o in self.campos["dim"]["opcoes"]]
        self.assertEqual(valores_dim, [1, 2, 3, 4, 5, 6, 7])

        self.assertIn("nome", self.campos)
        self.assertTrue(self.campos["nome"].get("obrigatorio"))

    def test_campo_ordem_removido(self):
        self.assertNotIn("ordem", self.campos)

    def test_campos_quantitativos_e_qualitativos_presentes(self):
        for esperado in (
            "tipo",
            "valor",
            "meta",
            "unidade",
            "situacao_atual_qualitativa",
            "meta_intermediaria_texto",
            "meta_final_texto",
            "periodo_referencia",
            "marco_ano_avaliacao",
            "plano_acao_id",
            "tema_id",
            "fonte_auto",
            "observacao",
            "proxima",
            "fase_projeto",
            "arquivo_id",
        ):
            self.assertIn(esperado, self.campos)

        self.assertEqual(
            self.campos["tipo"]["opcoes"],
            ["quantitativo", "qualitativo", "binario"],
        )
        self.assertEqual(
            self.campos["meta"].get("obrigatorioQuando"),
            {"campo": "tipo", "valor": "quantitativo"},
        )
        self.assertEqual(self.campos["fase_projeto"]["enum"], "FaseProjetoEnum")


if __name__ == "__main__":
    unittest.main()
