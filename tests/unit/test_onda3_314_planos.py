# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.14 (MET-001):
Atualização da coleção `planos` em CGT_CAMPOS.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda314Planos(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)
        self.campos = {c["nome"]: c for c in data["planos"]["variantes"][""]}

    def test_campos_met001_adicionados(self):
        for esperado in (
            "marco_ano_avaliacao",
            "meta_1_ano",
            "valor_atingido_1_ano",
            "meta_3_ano",
            "valor_atingido_3_ano",
            "justificativa",
            "objetivos",
            "acoes_inclusao",
            "alinhamento_ods",
            "indicadores_metas",
            "estrategias_comunicacao_externa",
            "mecanismos_transferencia_conhecimento",
            "ies_participantes",
            "parceiro",
        ):
            self.assertIn(esperado, self.campos)

        self.assertEqual(
            self.campos["marco_ano_avaliacao"]["opcoes"],
            ["ano_1", "ano_2_intermediario", "ano_3", "ano_5_final"],
        )


if __name__ == "__main__":
    unittest.main()
