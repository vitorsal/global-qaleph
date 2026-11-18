# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.21 (DIM-001, GC-013):
Checklists `governanca_ies.recursos`, `comunicacao_ppgs.idiomas` e
`plano_acao_pei.eixos` possuem opções populadas.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda321ChecklistsOpcoes(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        self.data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)

    def _campo(self, col: str, nome: str) -> dict:
        return next(c for c in self.data[col]["variantes"][""] if c["nome"] == nome)

    def test_checklists_populados(self):
        recursos = self._campo("governanca_ies", "recursos")
        self.assertEqual(recursos["tipo"], "checklist")
        self.assertGreaterEqual(len(recursos.get("itens") or []), 8)

        idiomas = self._campo("comunicacao_ppgs", "idiomas")
        self.assertEqual(idiomas["tipo"], "checklist")
        self.assertGreaterEqual(len(idiomas.get("itens") or []), 3)

        eixos = self._campo("plano_acao_pei", "eixos")
        self.assertEqual(eixos["tipo"], "checklist")
        self.assertGreaterEqual(len(eixos.get("itens") or []), 5)


if __name__ == "__main__":
    unittest.main()
