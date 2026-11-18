# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.22 (DIM-005, DIM-009, ARQ-003):
Campos derivados geográficos, BRICS e IDH-M em `readonly: true`.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda322CamposDerivadosReadonly(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        self.data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)

    def _campos(self, col: str) -> dict[str, dict]:
        return {c["nome"]: c for c in self.data[col]["variantes"][""]}

    def test_campos_derivados_readonly(self):
        esperados = {
            "convenios": ("regiao_geografica", "is_brics"),
            "bolsas": ("continente", "is_brics"),
            "projetos_cooperacao": ("regiao_geografica", "is_brics"),
            "bancas_internacionais": ("regiao_geografica", "is_brics"),
            "tema_ppg": ("idhm_ate_0699",),
        }
        for col, nomes in esperados.items():
            campos = self._campos(col)
            for nome in nomes:
                self.assertIn(nome, campos, f"{col}.{nome} ausente")
                self.assertTrue(
                    campos[nome].get("readonly"),
                    f"{col}.{nome} deve ter readonly=True",
                )


if __name__ == "__main__":
    unittest.main()
