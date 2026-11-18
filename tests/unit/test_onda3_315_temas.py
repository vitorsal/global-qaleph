# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.15 (GC-004, MET-020, ARQ-004):
Atualização da coleção `temas` em CGT_CAMPOS.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda315Temas(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)
        self.campos = {c["nome"]: c for c in data["temas"]["variantes"][""]}

    def test_campos_coordenador_e_checklists(self):
        for esperado in (
            "coordenador_cpf",
            "coordenador_regime_vinculo",
            "coordenador_ppg",
            "coordenadores",
            "ano_referencia",
            "arquivo_id",
        ):
            self.assertIn(esperado, self.campos)

        self.assertTrue(self.campos["coordenador_cpf"].get("obrigatorio"))
        self.assertEqual(self.campos["ods"]["tipo"], "checklist")
        self.assertEqual(self.campos["politicas"]["tipo"], "checklist")
        self.assertEqual(self.campos["arquivo_id"]["tipo"], "arquivo")


if __name__ == "__main__":
    unittest.main()
