# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.19 (GC-011, MET-001):
Campos derivados em `marcos_governanca` passam a `readonly: true`.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda319MarcosGovernanca(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)
        self.campos = {c["nome"]: c for c in data["marcos_governanca"]["variantes"][""]}

    def test_campos_derivados_readonly(self):
        self.assertTrue(self.campos["data_limite_capes"].get("readonly"))
        self.assertTrue(self.campos["percentual_cumprimento_metas"].get("readonly"))


if __name__ == "__main__":
    unittest.main()
