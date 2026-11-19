# -*- coding: utf-8 -*-
"""Testes unitários para o coletor cooperacao_dou."""

import importlib.util
import sys
import tempfile
import types
import unittest
import zipfile
from datetime import date
from pathlib import Path
from unittest.mock import patch


def _carregar_cooperacao_dou():
    """Carrega cooperacao_dou sem disparar imports de app.tasks.__init__ (ex.: googleapiclient)."""
    if "app.tasks.coletores.cooperacao_dou" in sys.modules:
        return sys.modules["app.tasks.coletores.cooperacao_dou"]
    if "app.tasks" not in sys.modules:
        pkg = types.ModuleType("app.tasks")
        pkg.__path__ = [str(Path(__file__).resolve().parents[2] / "app" / "tasks")]
        sys.modules["app.tasks"] = pkg
    if "app.tasks.coletores" not in sys.modules:
        pkg_col = types.ModuleType("app.tasks.coletores")
        pkg_col.__path__ = [
            str(Path(__file__).resolve().parents[2] / "app" / "tasks" / "coletores")
        ]
        sys.modules["app.tasks.coletores"] = pkg_col
    caminho = (
        Path(__file__).resolve().parents[2] / "app" / "tasks" / "coletores" / "cooperacao_dou.py"
    )
    spec = importlib.util.spec_from_file_location("app.tasks.coletores.cooperacao_dou", caminho)
    mod = importlib.util.module_from_spec(spec)
    sys.modules["app.tasks.coletores.cooperacao_dou"] = mod
    spec.loader.exec_module(mod)
    return mod


cooperacao_dou = _carregar_cooperacao_dou()


XML_EXEMPLO_INTL = """<?xml version="1.0" encoding="UTF-8"?>
<xml>
  <article id="987654321" artType="Extrato de Convênio" pubDate="15/03/2025">
    <body>
      <Identifica>EXTRATO DE ACORDO DE COOPERAÇÃO</Identifica>
      <Texto><![CDATA[
        <p>Processo nº 23070.001234/2025-11. Partícipes: Universidade Federal de Goiás (CNPJ 01.567.601/0001-43) e University of Coimbra (Portugal). Objeto: Cooperação científica e mobilidade acadêmica em pós-graduação. Vigência: 10/03/2025 a 09/03/2030. Data de Assinatura: 10/03/2025.</p>
      ]]></Texto>
    </body>
  </article>
  <article id="111222333" artType="Extrato de Convênio" pubDate="16/03/2025">
    <body>
      <Identifica>EXTRATO DE CONVÊNIO</Identifica>
      <Texto>Partícipes: Universidade Federal de Goiás e Prefeitura Municipal de Goiânia (Brasil). Objeto: Estágio curricular.</Texto>
    </body>
  </article>
</xml>
"""


class _FakeQuery:
    def __init__(self, rows):
        self._rows = rows

    def filter(self, *args, **kwargs):
        return self

    def all(self):
        return list(self._rows)


class _FakeSession:
    def __init__(self, banco_acordos):
        self.banco_acordos = banco_acordos
        self._pendentes = []

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        return False

    def query(self, *entities):
        return _FakeQuery(self.banco_acordos)

    def add(self, obj):
        self._pendentes.append(obj)

    def commit(self):
        self.banco_acordos.extend(self._pendentes)
        self._pendentes.clear()


class TestCooperacaoDou(unittest.TestCase):
    def test_extrair_materias_e_filtros(self):
        materias = cooperacao_dou.extrair_materias_xml(XML_EXEMPLO_INTL, origem="teste.xml")
        self.assertEqual(len(materias), 2)
        self.assertEqual(materias[0].fonte_externa_id, "dou:987654321")
        self.assertEqual(materias[0].pub_date, date(2025, 3, 15))
        self.assertTrue(cooperacao_dou.eh_extrato_cooperacao(materias[0]))

        ies = cooperacao_dou.IesAlvo(
            ies="UFG",
            rede_id="gaia",
            nome_completo="Universidade Federal de Goiás",
            cnpj="01567601000143",
        )
        self.assertTrue(cooperacao_dou.corresponde_ies(materias[0], ies))

        campos = cooperacao_dou.extrair_campos_extrato(materias[0], ies)
        self.assertIn("University of Coimbra", campos["nome_parceiro"])
        self.assertEqual(campos["data_inicio"], date(2025, 3, 10))
        self.assertEqual(campos["data_fim"], date(2030, 3, 9))
        self.assertEqual(campos["ano"], 2025)
        self.assertEqual(campos["finalidade"], "MOBILIDADE")
        self.assertEqual(campos["tipo_parceria"], "ACADEMICA_CIENTIFICA")

    def test_processar_zip_com_deduplicacao(self):
        banco_acordos = []
        ies_alvo = [
            cooperacao_dou.IesAlvo(
                ies="UFG",
                rede_id="gaia",
                nome_completo="Universidade Federal de Goiás",
                cnpj="01567601000143",
            )
        ]

        with tempfile.TemporaryDirectory() as tmpdir:
            zip_path = Path(tmpdir) / "S03_2025_03.zip"
            with zipfile.ZipFile(zip_path, "w") as zf:
                zf.writestr("2025_03_15_S03.xml", XML_EXEMPLO_INTL)

            def fake_ror(url, params=None, **kwargs):
                q = (params or {}).get("query", "")
                if "Coimbra" in q:
                    return {
                        "items": [
                            {"locations": [{"geonames_details": {"country_name": "Portugal"}}]}
                        ]
                    }
                if "Prefeitura" in q:
                    return {
                        "items": [{"locations": [{"geonames_details": {"country_name": "Brazil"}}]}]
                    }
                return {"items": []}

            with (
                patch.object(cooperacao_dou, "SessionLocal", lambda: _FakeSession(banco_acordos)),
                patch.object(cooperacao_dou, "carregar_ies_cadastradas", return_value=ies_alvo),
                patch.object(cooperacao_dou, "http_json", side_effect=fake_ror),
            ):
                stats1 = cooperacao_dou.processar_entrada(zip_path)
                self.assertEqual(stats1["lidos"], 2)
                self.assertEqual(stats1["extratos_ies"], 2)
                self.assertEqual(stats1["inseridos"], 1)
                self.assertEqual(stats1["nacionais_ignorados"], 1)
                self.assertEqual(stats1["duplicados"], 0)

                # Segunda execução sobre o mesmo ZIP não pode duplicar
                stats2 = cooperacao_dou.processar_entrada(zip_path)
                self.assertEqual(stats2["inseridos"], 0)
                self.assertEqual(stats2["duplicados"], 1)

        self.assertEqual(len(banco_acordos), 1)
        acordo = banco_acordos[0]
        self.assertEqual(acordo.rede_id, "gaia")
        self.assertEqual(acordo.instituicao_id, "UFG")
        self.assertEqual(acordo.pais, "Portugal")
        self.assertEqual(acordo.regiao_geografica, "EUROPA")
        self.assertEqual(acordo.fonte_externa_id, "dou:987654321")


if __name__ == "__main__":
    unittest.main()
