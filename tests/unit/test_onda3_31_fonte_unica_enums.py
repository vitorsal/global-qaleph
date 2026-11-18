# -*- coding: utf-8 -*-
"""
Testes da Onda 3 — Passo 3.1 (ARQ-005):
Fonte única de domínios: listas.js gerado a partir de GET /api/metadados/enums
e consumido por cadastro-campos.js / form-cadastro.js sem divergências.
"""

from __future__ import annotations

import json
import re
import sys
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from gerar_listas_enums import atualizar_listas_js, extrair_enums_canonicos  # noqa: E402


class TestOnda31FonteUnicaEnums(unittest.TestCase):
    def test_listas_js_sincronizado_com_backend(self):
        self.assertEqual(atualizar_listas_js(check=True), 0)

    def test_listas_js_expoe_api_enums_e_endpoint(self):
        listas_txt = (ROOT / "public" / "assets" / "js" / "listas.js").read_text(encoding="utf-8")
        self.assertIn("/api/metadados/enums", listas_txt)
        for simbolo in (
            "ENUMS",
            "carregarEnums",
            "enumValores",
            "enumOpcoes",
            "hidratarCamposComEnums",
        ):
            self.assertIn(simbolo, listas_txt)

    def test_cadastro_campos_usa_enums_canonicos_sem_divergencias(self):
        enums = extrair_enums_canonicos()
        self.assertGreaterEqual(len(enums), 17)

        campos_txt = (ROOT / "public" / "assets" / "js" / "cadastro-campos.js").read_text(
            encoding="utf-8"
        )
        prefix = "window.CGT_CAMPOS = "
        idx = campos_txt.index(prefix) + len(prefix)
        data, _ = json.JSONDecoder().raw_decode(campos_txt, idx)

        campos_com_enum = 0
        for col, col_def in data.items():
            for _var, campos in col_def.get("variantes", {}).items():
                for c in campos:
                    enum_name = c.get("enum")
                    if not enum_name:
                        continue
                    campos_com_enum += 1
                    self.assertIn(
                        enum_name,
                        enums,
                        f"{col}.{c.get('nome')} referencia enum inexistente: {enum_name}",
                    )
                    esperado = [m["valor"] for m in enums[enum_name]]
                    self.assertEqual(
                        c.get("opcoes"),
                        esperado,
                        f"{col}.{c.get('nome')} ({enum_name}) diverge do backend",
                    )

        self.assertGreaterEqual(campos_com_enum, 24)

        # Verifica especificamente as divergências críticas da Seção 3.2.2
        banca_campos = data["bancas_internacionais"]["variantes"][""]
        tipo_part = next(c for c in banca_campos if c["nome"] == "tipo_participacao")
        self.assertEqual(tipo_part["enum"], "TipoParticipacaoBancaEnum")
        self.assertNotIn("presidente_banca", tipo_part["opcoes"])
        self.assertNotIn("membro_suplente", tipo_part["opcoes"])

        conv_campos = data["convenios"]["variantes"][""]
        tipo_tit = next(c for c in conv_campos if c["nome"] == "tipo_titulacao")
        self.assertEqual(tipo_tit["enum"], "TipoTitulacaoEnum")
        self.assertIn("COTUTELA", tipo_tit["opcoes"])

        bolsa_campos = data["bolsas"]["variantes"][""]
        bolsa_status = next(c for c in bolsa_campos if c["nome"] == "status")
        self.assertEqual(bolsa_status["enum"], "StatusBolsaEnum")
        self.assertIn("em_andamento", bolsa_status["opcoes"])
        self.assertNotIn("em_curso", bolsa_status["opcoes"])

        bolsa_fonte = next(c for c in bolsa_campos if c["nome"] == "fonte_recurso")
        self.assertEqual(bolsa_fonte["enum"], "FonteRecursoEnum")
        self.assertIn("capes", bolsa_fonte["opcoes"])
        self.assertNotIn("CAPES_GLOBAL", bolsa_fonte["opcoes"])

    def test_form_cadastro_resolve_enum_dinamicamente(self):
        form_txt = (ROOT / "public" / "assets" / "js" / "form-cadastro.js").read_text(
            encoding="utf-8"
        )
        self.assertIn("function obterOpcoesCampo(c)", form_txt)
        self.assertGreaterEqual(len(re.findall(r"\bobterOpcoesCampo\(", form_txt)), 4)


if __name__ == "__main__":
    unittest.main()
