# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.7 (BOL-004, FIN-005, FIN-011):
Atualização da coleção `missoes_trabalho` em CGT_CAMPOS.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda37MissoesTrabalho(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)
        self.campos = {c["nome"]: c for c in data["missoes_trabalho"]["variantes"][""]}

    def test_campos_adicionados_bol004(self):
        for esperado in (
            "tipo_fluxo",
            "pais_origem",
            "grupo_pais_portaria_132",
            "valor_diaria_unitario",
            "qtd_diarias",
            "diarias_equivalentes_auxpe",
            "fonte_recurso",
            "recebe_diaria_outra_fonte",
            "membro_comite_id",
            "declaracao_ausencia_parentesco",
        ):
            self.assertIn(esperado, self.campos)

        self.assertTrue(self.campos["tipo_fluxo"].get("obrigatorio"))
        self.assertTrue(self.campos["grupo_pais_portaria_132"].get("readonly"))
        self.assertEqual(self.campos["grupo_pais_portaria_132"]["enum"], "GrupoPaisPortaria132Enum")
        self.assertTrue(self.campos["diarias_equivalentes_auxpe"].get("readonly"))
        self.assertTrue(self.campos["fonte_recurso"].get("obrigatorio"))
        self.assertEqual(self.campos["fonte_recurso"]["enum"], "FonteRecursoEnum")
        self.assertTrue(self.campos["declaracao_ausencia_parentesco"].get("obrigatorio"))

    def test_visivel_quando_fluxo_em_paises(self):
        self.assertEqual(
            self.campos["pais_destino"]["visivelQuando"],
            {"campo": "tipo_fluxo", "valor": "OUT"},
        )
        self.assertEqual(
            self.campos["pais_origem"]["visivelQuando"],
            {"campo": "tipo_fluxo", "valor": "IN"},
        )


if __name__ == "__main__":
    unittest.main()
