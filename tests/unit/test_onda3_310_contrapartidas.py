# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.10 (FIN-012):
Atualização da coleção `contrapartidas` em CGT_CAMPOS.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda310Contrapartidas(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)
        self.campos = {c["nome"]: c for c in data["contrapartidas"]["variantes"][""]}

    def test_tipo_removido_e_codigo_contrapartida_obrigatorio(self):
        self.assertNotIn("tipo", self.campos)
        cod = self.campos["codigo_contrapartida"]
        self.assertTrue(cod.get("obrigatorio"))
        self.assertEqual(cod["enum"], "CodigoContrapartidaEnum")
        self.assertEqual(len(cod["opcoes"]), 8)


if __name__ == "__main__":
    unittest.main()
