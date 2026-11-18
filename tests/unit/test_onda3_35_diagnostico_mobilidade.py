# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.5 (DIM-001):
Atualização da coleção `diagnostico_mobilidade` em CGT_CAMPOS.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda35DiagnosticoMobilidade(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)
        self.campos = {c["nome"]: c for c in data["diagnostico_mobilidade"]["variantes"][""]}

    def test_campos_adicionados_dim001(self):
        for esperado in (
            "categoria_beneficiario",
            "com_acordo",
            "agencia_fomento",
            "is_brics",
            "formato",
            "mantenedora",
            "arquivo_id",
        ):
            self.assertIn(esperado, self.campos)

        self.assertTrue(self.campos["is_brics"].get("readonly"))
        self.assertEqual(
            self.campos["categoria_beneficiario"]["enum"],
            "CategoriaBeneficiarioEnum",
        )
        self.assertIn("gestor", self.campos["categoria_beneficiario"]["opcoes"])
        self.assertEqual(self.campos["formato"]["enum"], "FormatoMobilidadeEnum")
        self.assertEqual(self.campos["arquivo_id"]["tipo"], "arquivo")

    def test_ano_referencia_convertido_para_numero_2017_2024(self):
        ano = self.campos["ano_referencia"]
        self.assertEqual(ano["tipo"], "numero")
        self.assertEqual(ano["min"], 2017)
        self.assertEqual(ano["max"], 2024)


if __name__ == "__main__":
    unittest.main()
