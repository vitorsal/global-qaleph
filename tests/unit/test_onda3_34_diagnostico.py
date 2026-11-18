# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.4 (GC-001, GC-020):
Atualização da coleção `diagnostico` em CGT_CAMPOS.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda34Diagnostico(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)
        self.campos = {c["nome"]: c for c in data["diagnostico"]["variantes"][""]}

    def test_campos_removidos_sigla_e_ordem(self):
        self.assertNotIn("sigla", self.campos)
        self.assertNotIn("ordem", self.campos)

    def test_campos_adicionados_gc001_e_gc020(self):
        for esperado in (
            "uf_sede",
            "municipio_sede",
            "regiao",
            "cnpj",
            "natureza_juridica",
            "nome_completo",
            "endereco_sede",
            "dirigente_maximo",
        ):
            self.assertIn(esperado, self.campos)

        self.assertEqual(len(self.campos["uf_sede"]["opcoes"]), 27)
        self.assertTrue(self.campos["regiao"].get("readonly"))
        self.assertEqual(self.campos["regiao"]["enum"], "RegiaoBrasilEnum")
        self.assertEqual(
            self.campos["natureza_juridica"]["opcoes"],
            [
                "PUBLICA_FEDERAL",
                "PUBLICA_ESTADUAL",
                "PUBLICA_MUNICIPAL",
                "PRIVADA_SEM_FINS_LUCRATIVOS",
                "IP_PUBLICA",
                "IP_PRIVADA_SEM_FINS_LUCRATIVOS",
            ],
        )

    def test_enum_status_corrigido(self):
        self.assertEqual(
            self.campos["status"]["opcoes"],
            ["rascunho", "enviado", "validado"],
        )


if __name__ == "__main__":
    unittest.main()
