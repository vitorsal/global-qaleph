# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.20 (MET-001, MET-003):
Coleção `relatorios`: 6 tipos oficiais (separando prestação anual de final) e
`obrigatorioQuando` em `justificativa_nao_execucao` vinculado a metas < 80%.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda320Relatorios(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)
        self.campos = {c["nome"]: c for c in data["relatorios"]["variantes"][""]}

    def test_seis_tipos_oficiais_relatorio(self):
        opcoes = self.campos["tipo_relatorio"]["opcoes"]
        self.assertEqual(
            opcoes,
            [
                "PRESTACAO_CONTAS_ANUAL",
                "PRESTACAO_CONTAS_FINAL",
                "RELATORIO_ANUAL_MONITORAMENTO",
                "AVALIACAO_INTERMEDIARIA",
                "AVALIACAO_FINAL",
                "INDICADORES_EVOLUCAO",
            ],
        )

    def test_justificativa_obrigatoria_abaixo_80(self):
        self.assertIn("percentual_metas_cumpridas", self.campos)
        self.assertEqual(self.campos["percentual_metas_cumpridas"]["tipo"], "numero")
        regra = self.campos["justificativa_nao_execucao"].get("obrigatorioQuando")
        self.assertEqual(
            regra,
            {"campo": "percentual_metas_cumpridas", "menorQue": 80},
        )

    def test_form_cadastro_suporta_menor_que(self):
        form_txt = (ROOT / "public" / "assets" / "js" / "form-cadastro.js").read_text(
            encoding="utf-8"
        )
        self.assertIn("reg.menorQue", form_txt)


if __name__ == "__main__":
    unittest.main()
