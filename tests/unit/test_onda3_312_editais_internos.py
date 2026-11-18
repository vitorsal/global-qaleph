# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.12 (GC-003, SEG-003):
Atualização da coleção `editais_internos` em CGT_CAMPOS.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda312EditaisInternos(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)
        self.campos = {c["nome"]: c for c in data["editais_internos"]["variantes"][""]}

    def test_campos_gc003_e_lei_15124_adicionados(self):
        for esperado in (
            "criterios_merito",
            "criterios_inelegibilidade",
            "prazo_recurso_dias",
            "data_limite_recurso",
            "qtd_recursos_interpostos",
            "data_resposta_recursos",
            "arquivo_decisao_recursos_id",
            "meios_divulgacao",
            "declaracao_lei_15124",
        ):
            self.assertIn(esperado, self.campos)

        self.assertTrue(self.campos["criterios_merito"].get("obrigatorio"))
        self.assertTrue(self.campos["criterios_inelegibilidade"].get("obrigatorio"))
        self.assertTrue(self.campos["declaracao_lei_15124"].get("obrigatorio"))
        self.assertEqual(self.campos["arquivo_decisao_recursos_id"]["tipo"], "arquivo")


if __name__ == "__main__":
    unittest.main()
