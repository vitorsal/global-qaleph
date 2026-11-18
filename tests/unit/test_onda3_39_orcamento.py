# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.9 (FIN-001, FIN-003, FIN-010):
Atualização da coleção `orcamento` em CGT_CAMPOS.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda39Orcamento(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)
        self.campos = {c["nome"]: c for c in data["orcamento"]["variantes"][""]}

    def test_instrumento_repasse_6_opcoes(self):
        inst = self.campos["instrumento_repasse"]
        self.assertEqual(inst["enum"], "InstrumentoRepasseEnum")
        self.assertEqual(len(inst["opcoes"]), 6)
        self.assertIn("auxpe", inst["opcoes"])

    def test_nivel_sem_vinculacao_fixa_ted_convenio(self):
        for opt in self.campos["nivel"]["opcoes"]:
            self.assertNotIn("TED / Convênio", opt["label"])
            self.assertNotIn("(AUXPE)", opt["label"])

    def test_natureza_despesa_sem_capital(self):
        self.assertNotIn("capital", self.campos["natureza_despesa"]["opcoes"])
        self.assertEqual(
            self.campos["natureza_despesa"]["opcoes"],
            ["custeio", "missoes", "bolsas"],
        )

    def test_campos_autorizacao_previa_capes(self):
        for nome in (
            "permitir_remanejamento",
            "autorizacao_previa_capes_numero",
            "autorizacao_previa_capes_data",
            "arquivo_autorizacao_id",
        ):
            self.assertIn(nome, self.campos)
        self.assertEqual(
            self.campos["autorizacao_previa_capes_numero"]["visivelQuando"],
            {"campo": "permitir_remanejamento", "valor": "true"},
        )
        self.assertEqual(
            self.campos["autorizacao_previa_capes_numero"]["obrigatorioQuando"],
            {"campo": "permitir_remanejamento", "valor": "true"},
        )


if __name__ == "__main__":
    unittest.main()
