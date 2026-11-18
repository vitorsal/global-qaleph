# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.6 (BOL-001, BOL-002, BOL-003, BOL-005, GC-003, SEG-003):
Atualização da coleção `bolsas` em CGT_CAMPOS e suporte em form-cadastro.js.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda36Bolsas(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)
        self.campos = {c["nome"]: c for c in data["bolsas"]["variantes"][""]}

    def test_campos_normativos_adicionados(self):
        esperados = (
            "formato",
            "edital_interno_id",
            "declaracao_ausencia_parentesco",
            "valor_mensalidade",
            "valor_auxilio_deslocamento",
            "valor_auxilio_instalacao",
            "valor_seguro_saude",
            "valor_adicional_localidade",
            "moeda",
            "taxa_conversao",
            "qtd_periodos_fracionamento",
            "duracao_acumulada_meses",
            "data_retorno_brasil",
            "intersticio_inicio",
            "intersticio_fim",
            "declaracao_nao_acumulacao",
            "data_suspensao",
            "data_retomada",
            "motivo_suspensao",
            "duracao_dias",
        )
        for nome in esperados:
            self.assertIn(nome, self.campos)

        self.assertEqual(self.campos["formato"]["enum"], "FormatoMobilidadeEnum")
        self.assertTrue(self.campos["intersticio_inicio"].get("readonly"))
        self.assertTrue(self.campos["intersticio_fim"].get("readonly"))
        self.assertEqual(self.campos["qtd_periodos_fracionamento"]["min"], 1)
        self.assertEqual(self.campos["qtd_periodos_fracionamento"]["max"], 3)
        self.assertEqual(
            self.campos["qtd_periodos_fracionamento"]["visivelQuando"],
            {"campo": "modalidade", "valor": "PROFESSOR_VISITANTE_BRASIL"},
        )
        self.assertEqual(self.campos["duracao_acumulada_meses"]["max"], 36)

    def test_suspensao_parental_condicional(self):
        for nome in ("data_suspensao", "data_retomada", "motivo_suspensao"):
            self.assertEqual(
                self.campos[nome]["visivelQuando"],
                {"campo": "status", "valor": "suspensa_licenca_parental"},
            )
        self.assertEqual(
            self.campos["data_suspensao"]["obrigatorioQuando"],
            {"campo": "status", "valor": "suspensa_licenca_parental"},
        )

    def test_duracao_visivel_quando_e_limites_por_modalidade(self):
        dur_meses = self.campos["duracao_meses"]
        self.assertIn("visivelQuando", dur_meses)
        self.assertNotIn("CAPACITACAO_CURTA_DURACAO", dur_meses["visivelQuando"]["valores"])
        lim = dur_meses["limitesPorModalidade"]
        self.assertEqual(lim["DOUTORADO_SANDUICHE_EXTERIOR"], {"min": 4, "max": 9})
        self.assertEqual(lim["PROFESSOR_VISITANTE_SENIOR"], {"min": 2, "max": 10})
        self.assertEqual(lim["PROFESSOR_VISITANTE_JUNIOR"], {"min": 2, "max": 10})
        self.assertEqual(lim["PROFESSOR_VISITANTE_BRASIL"], {"min": 0.5, "max": 12})
        self.assertEqual(lim["JOVEM_TALENTO_BRASIL"], {"min": 6, "max": 12})
        self.assertEqual(lim["POS_DOUTORADO_BRASIL"], {"min": 6, "max": 12})
        self.assertEqual(lim["DOUTORADO_SANDUICHE_BRASIL"], {"min": 6, "max": 10})

        dur_dias = self.campos["duracao_dias"]
        self.assertEqual(dur_dias["min"], 15)
        self.assertEqual(dur_dias["max"], 90)
        self.assertEqual(
            dur_dias["visivelQuando"],
            {"campo": "modalidade", "valor": "CAPACITACAO_CURTA_DURACAO"},
        )

    def test_enums_status_e_fonte_recurso(self):
        self.assertEqual(self.campos["status"]["enum"], "StatusBolsaEnum")
        self.assertEqual(len(self.campos["status"]["opcoes"]), 10)
        self.assertEqual(self.campos["fonte_recurso"]["enum"], "FonteRecursoEnum")
        self.assertEqual(len(self.campos["fonte_recurso"]["opcoes"]), 5)

    def test_form_cadastro_suporta_limites_e_readonly(self):
        form_txt = (ROOT / "public" / "assets" / "js" / "form-cadastro.js").read_text(
            encoding="utf-8"
        )
        self.assertIn("c.limitesPorModalidade", form_txt)
        self.assertIn("c.readonly", form_txt)


if __name__ == "__main__":
    unittest.main()
