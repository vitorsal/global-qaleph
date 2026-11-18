# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.13 (DIM-002, DIM-003, SEG-004):
Atualização da coleção `producao_cientifica` em CGT_CAMPOS e contador de cota em form-cadastro.js.
"""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent


class TestOnda313ProducaoCientifica(unittest.TestCase):
    def setUp(self):
        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)
        self.campos = {c["nome"]: c for c in data["producao_cientifica"]["variantes"][""]}

    def test_campos_manual_6_2_5_e_seg004_adicionados(self):
        for esperado in (
            "tipo_manual",
            "is_veiculo_internacional",
            "pais_veiculo",
            "descricao",
            "resultados_obtidos_esperados",
            "impactos_obtidos_esperados",
            "agencias_fomentadoras",
            "registrado_lattes_inpi",
            "texto_credito_capes",
            "paises_coautores",
            "ppg_id",
        ):
            self.assertIn(esperado, self.campos)

        self.assertEqual(self.campos["tipo_manual"]["enum"], "TipoProducaoManualEnum")
        for obg in (
            "tipo_manual",
            "is_veiculo_internacional",
            "descricao",
            "resultados_obtidos_esperados",
            "impactos_obtidos_esperados",
            "agencias_fomentadoras",
            "registrado_lattes_inpi",
        ):
            self.assertTrue(
                self.campos[obg].get("obrigatorio"),
                f"{obg} deve ser obrigatório",
            )

        self.assertEqual(
            self.campos["texto_credito_capes"]["obrigatorioQuando"],
            {"campo": "possui_credito_capes", "valor": "true"},
        )

    def test_contador_cota_restante_em_form_cadastro(self):
        form_txt = (ROOT / "public" / "assets" / "js" / "form-cadastro.js").read_text(
            encoding="utf-8"
        )
        self.assertIn("fc-cota-producao", form_txt)
        self.assertIn("vagas_restantes_rede", form_txt)


if __name__ == "__main__":
    unittest.main()
