# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.23 (GC-021, GC-022, DIM-020, DIM-030, SEG-004, ARQ-004):
Ajustes pontuais em `termos`, `curriculo_internacional/evento`,
`visibilidade_internacional`, `acolhimento_iah`, `propriedade_intelectual` e `reunioes`.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda323AjustesColecoes(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        self.data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)

    def _campos(self, col: str, var: str = "") -> dict[str, dict]:
        return {c["nome"]: c for c in self.data[col]["variantes"][var]}

    def test_termos_gc_022_e_arquivo_id(self):
        campos = self._campos("termos")
        self.assertNotIn("outorga_rede", campos["tipo"]["opcoes"])
        self.assertIn("assinatura_dirigente_maximo", campos)
        self.assertIn("assinatura_pro_reitor", campos)
        self.assertIn("arquivo_id", campos)
        self.assertNotIn("arquivo_assinado", campos)

    def test_curriculo_evento_gc_021(self):
        campos = self._campos("curriculo_internacional", "evento")
        self.assertIn("is_seminario_anual_rede", campos)
        self.assertEqual(campos["is_seminario_anual_rede"]["tipo"], "booleano")

    def test_visibilidade_dim_020(self):
        campos = self._campos("visibilidade_internacional")
        self.assertIn("categoria_participante", campos)
        self.assertEqual(
            campos["categoria_participante"]["opcoes"],
            ["pos_graduando", "docente", "pesquisador", "gestor", "tecnico"],
        )

    def test_acolhimento_dim_030(self):
        campos = self._campos("acolhimento_iah")
        self.assertIn("qtd_atendidos_internacional", campos)
        self.assertIn("ano", campos)

    def test_propriedade_intelectual_seg_004(self):
        campos = self._campos("propriedade_intelectual")
        for nome in (
            "valor_custo_deposito",
            "valor_custo_manutencao",
            "fonte_custeio",
            "percentual_participacao_criadores",
            "norma_interna_referencia",
            "valor_ganho_economico",
            "registrado_lattes",
            "data_comunicacao_licenciamento",
            "possui_credito_capes",
            "ano",
            "arquivo_id",
        ):
            self.assertIn(nome, campos, f"propriedade_intelectual.{nome} ausente")

    def test_reunioes_arq_001_arq_004(self):
        campos = self._campos("reunioes")
        self.assertIn("arquivo_id", campos)
        self.assertNotIn("arquivo_ata", campos)
        self.assertIn("tema_id", campos)
        self.assertIn("ano", campos)


if __name__ == "__main__":
    unittest.main()
