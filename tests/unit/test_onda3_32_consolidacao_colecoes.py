# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.2 (ARQ-003, BOL-001, DIM-002, GC-012):
Eliminação das duplicidades de coleção em CGT_CAMPOS e ALIASES_SSOT,
correção de roteamento de plano_governanca_rede vs governanca_ies,
remoção da variante 'ies' de curriculo_internacional e criação de tema_ppg.
"""

from __future__ import annotations

import json
import re
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda32ConsolidacaoColecoes(unittest.TestCase):
    def setUp(self):
        self.campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = self.campos_txt.index(prefix) + len(prefix)
        self.data, _ = json.JSONDecoder().raw_decode(self.campos_txt, idx)

    def test_duplicidades_removidas_de_cgt_campos(self):
        for removida in (
            "acordos_cooperacao",
            "producoes_destaque",
            "afastamentos",
            "mobilidade",
            "governanca",
        ):
            self.assertNotIn(removida, self.data)

        for mantida in (
            "convenios",
            "producao_cientifica",
            "bolsas",
            "plano_governanca_rede",
            "governanca_ies",
            "tema_ppg",
        ):
            self.assertIn(mantida, self.data)

    def test_variante_ies_removida_de_curriculo_internacional(self):
        variantes = self.data["curriculo_internacional"]["variantes"]
        self.assertNotIn("ies", variantes)
        for esperada in ("disciplina", "curso", "evento"):
            self.assertIn(esperada, variantes)

    def test_aliases_ssot_sem_destinos_removidos_ou_colidentes(self):
        m = re.search(r"const ALIASES_SSOT\s*=\s*\{(.*?)\};", self.campos_txt, re.S)
        self.assertIsNotNone(m)
        bloco = m.group(1)
        for alvo_removido in ("acordos_cooperacao", "governanca_ies"):
            self.assertNotIn(f"'{alvo_removido}'", bloco)
        self.assertIn("governanca: 'plano_governanca_rede'", bloco)

    def test_colecao_tema_ppg_criada_com_campos_normativos(self):
        tema_ppg_campos = self.data["tema_ppg"]["variantes"][""]
        nomes = {c["nome"]: c for c in tema_ppg_campos}
        for obrigatorio in ("tema_nome", "ies", "codigo_ppg", "nome_ppg", "nota"):
            self.assertIn(obrigatorio, nomes)
            self.assertTrue(nomes[obrigatorio].get("obrigatorio"))
        self.assertEqual(nomes["situacao_ppg"]["enum"], "SituacaoPpgEnum")
        self.assertEqual(nomes["natureza_ppg"]["enum"], "NaturezaPpgEnum")
        self.assertTrue(nomes["idhm_ate_0699"].get("readonly"))

    def test_roteamento_db_e_form_cadastro_alinhado(self):
        db_txt = (ROOT / "public" / "assets" / "js" / "db.js").read_text(encoding="utf-8")
        form_txt = (ROOT / "public" / "assets" / "js" / "form-cadastro.js").read_text(
            encoding="utf-8"
        )
        # governanca / plano_governanca_rede não pode colidir com governanca_ies
        self.assertNotIn("c === 'governanca' || c === 'governanca_ies'", db_txt)
        self.assertIn("plano_governanca_rede", db_txt)
        self.assertIn("/api/governanca/${rEnc}/plano", db_txt)
        self.assertIn("/api/rede/${rEnc}/tema_ppgs", db_txt)

        self.assertIn("plano_governanca_rede", form_txt)
        self.assertIn("/api/rede/${r}/tema_ppgs", form_txt)


if __name__ == "__main__":
    unittest.main()
