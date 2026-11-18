# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.8 (FIN-003, FIN-004, FIN-005, FIN-006, FIN-007, FIN-020):
Atualização da coleção `despesas` em CGT_CAMPOS.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda38Despesas(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)
        self.campos = {c["nome"]: c for c in data["despesas"]["variantes"][""]}

    def test_subtipo_substituido_por_subrubrica_e_justificativa(self):
        self.assertNotIn("subtipo_despesa", self.campos)
        sub = self.campos["subrubrica_codigo"]
        self.assertEqual(sub["tipo"], "select")
        self.assertTrue(sub.get("obrigatorio"))
        self.assertEqual(sub.get("endpoint"), "/api/orcamento/catalogo-subrubricas")
        self.assertEqual(len(sub["opcoes"]), 26)

        just = self.campos["justificativa_necessidade"]
        self.assertEqual(just["obrigatorioQuando"]["campo"], "subrubrica_codigo")
        self.assertEqual(
            set(just["obrigatorioQuando"]["valores"]),
            {
                "PJ_LOCACAO_MAQUINAS",
                "EV_PJ_EQUIPAMENTOS",
                "EV_PJ_COFFEE_BREAK",
                "EV_PJ_BRINQUEDOTECA",
            },
        )

    def test_checklist_19_vedacoes(self):
        self.assertNotIn("vedacao_verificada", self.campos)
        ved = self.campos["vedacoes_verificadas"]
        self.assertEqual(ved["tipo"], "checklist")
        self.assertTrue(ved.get("obrigatorio"))
        self.assertEqual(len(ved["opcoes"]), 19)
        codigos = [o["valor"] for o in ved["opcoes"]]
        self.assertEqual(codigos, [f"VED_{i:02d}" for i in range(1, 20)])

    def test_dominios_tipo_rubrica_meio_pagamento_repasse_favorecido(self):
        self.assertNotIn("capital", self.campos["tipo_despesa"]["opcoes"])
        self.assertEqual(self.campos["tipo_despesa"]["opcoes"], ["custeio", "devolucao"])

        self.assertNotIn("bolsas", self.campos["rubrica"]["opcoes"])
        self.assertIn("acoes_institucionais", self.campos["rubrica"]["opcoes"])

        self.assertNotIn("forma_pagamento", self.campos)
        self.assertIn("meio_pagamento_auxpe", self.campos)
        meios = [o["valor"] for o in self.campos["meio_pagamento_auxpe"]["opcoes"]]
        self.assertIn("CARTAO_CREDITO", meios)

        self.assertTrue(self.campos["repasse_id"].get("obrigatorio"))
        for fav in (
            "favorecido_nome",
            "favorecido_tipo_documento",
            "favorecido_documento",
        ):
            self.assertIn(fav, self.campos)
            self.assertTrue(self.campos[fav].get("obrigatorio"))


if __name__ == "__main__":
    unittest.main()
