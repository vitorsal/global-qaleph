# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.17 (DIM-007):
Atualização da coleção `setor_nao_academico` em CGT_CAMPOS.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda317SetorNaoAcademico(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)
        self.campos = {c["nome"]: c for c in data["setor_nao_academico"]["variantes"][""]}

    def test_tema_dinamico_sem_hardcode_gaia(self):
        tema = self.campos["tema_id"]
        self.assertEqual(tema["lista"], "temas")
        self.assertEqual(tema["opcoes"], [])

    def test_eixos_atuacao_e_novos_campos_dim007(self):
        eixos = self.campos["eixos_atuacao"]
        self.assertEqual(eixos["tipo"], "checklist")
        self.assertTrue(eixos.get("obrigatorio"))
        self.assertEqual(eixos["enum"], "EixoAtuacaoD7Enum")
        self.assertEqual(len(eixos["opcoes"]), 9)

        for nome in (
            "is_internacional",
            "instrumento_formalizacao",
            "status",
            "arquivo_id",
        ):
            self.assertIn(nome, self.campos)

        self.assertIn("INSTITUICAO_CULTURAL", self.campos["tipo_entidade"]["opcoes"])


if __name__ == "__main__":
    unittest.main()
