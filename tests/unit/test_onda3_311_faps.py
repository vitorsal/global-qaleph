# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.11 (FIN-011):
Atualização da coleção `faps` em CGT_CAMPOS.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda311Faps(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)
        self.campos = {c["nome"]: c for c in data["faps"]["variantes"][""]}

    def test_campos_act_e_plano_trabalho_adicionados(self):
        for esperado in (
            "numero_act",
            "data_assinatura_act",
            "vigencia_act_inicio",
            "vigencia_act_fim",
            "arquivo_act_id",
            "arquivo_plano_trabalho_id",
        ):
            self.assertIn(esperado, self.campos)
        self.assertEqual(self.campos["arquivo_act_id"]["tipo"], "arquivo")
        self.assertEqual(self.campos["arquivo_plano_trabalho_id"]["tipo"], "arquivo")

    def test_itens_fomentados_checklist_item_15_1(self):
        itens = self.campos["itens_fomentados"]
        self.assertEqual(itens["tipo"], "checklist")
        self.assertEqual(itens["enum"], "ItemFomentoFapEnum")
        self.assertEqual(
            itens["opcoes"],
            [
                "MOBILIDADE_NACIONAL",
                "SEMINARIOS_INTERNOS_REDE",
                "BOLSAS_APOIO_ADMINISTRATIVO",
                "OUTROS",
            ],
        )


if __name__ == "__main__":
    unittest.main()
