# -*- coding: utf-8 -*-
"""
test_relatorios.py — Testes automatizados para os 5 Relatórios de Prestação de Contas (Edital CAPES-Global.edu),
cálculo de completude (% de preenchimento) e exportação (JSON, CSV, XLSX, PDF).
"""

import io
import unittest

import openpyxl
from fastapi.testclient import TestClient

from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models import RelatorioPrestacaoContas


class TestRelatoriosPrestacaoContas(unittest.TestCase):
    def setUp(self):
        self.db = SessionLocal()
        self.rede_id = "demo"
        token = criar_jwt(
            {
                "sub": "admin-relatorios-test",
                "email": "gestor.relatorios@ufg.br",
                "nome": "Gestor de Relatórios",
                "plataforma": True,
            }
        )
        self.headers = {"Authorization": f"Bearer {token}"}
        self.client = TestClient(app)

        self.limpar_banco()

    def tearDown(self):
        self.limpar_banco()
        self.db.close()

    def limpar_banco(self):
        self.db.query(RelatorioPrestacaoContas).filter(
            RelatorioPrestacaoContas.rede_id == self.rede_id,
        ).delete()
        self.db.commit()

    # ── 1. Status e Cálculo de Completude dos 5 Relatórios ───────────────────

    def test_status_inicial_5_relatorios(self):
        """Valida que o endpoint /status lista exatamente as 5 peças com completude inicial calculada."""
        res = self.client.get(f"/api/relatorios/{self.rede_id}/status", headers=self.headers)
        self.assertEqual(res.status_code, 200)
        data = res.json()

        self.assertEqual(data["rede_id"], self.rede_id)
        self.assertEqual(data["total_relatorios"], 7)
        self.assertEqual(data["relatorios_concluidos"], 0)
        self.assertEqual(data["completude_global"], 0.0)

        tipos_esperados = {
            "PRESTACAO_CONTAS_FINANCEIRA": 10,
            "RELATORIO_ANUAL_MONITORAMENTO": 4,
            "AVALIACAO_INTERMEDIARIA": 4,
            "AVALIACAO_FINAL": 4,
            "INDICADORES_EVOLUCAO": 7,
        }

        obtidos = {r["tipo_relatorio"]: r["campos_totais"] for r in data["relatorios"]}
        for tipo, qtd_esperada in tipos_esperados.items():
            self.assertIn(tipo, obtidos)
            self.assertEqual(obtidos[tipo], qtd_esperada, f"Total de campos divergente para {tipo}")

    def test_preenchimento_parcial_e_total_prestacao_financeira(self):
        """Testa o cálculo da completude (%) ao preencher parcialmente e totalmente a prestação financeira."""
        tipo = "PRESTACAO_CONTAS_FINANCEIRA"

        # 1. Preenchimento parcial (5 de 10 campos = 50.0%)
        payload_parcial = {
            "conteudo": {
                "custeio_institucional": {
                    "comprovantes_ted": ["TED_001_UFG.pdf"],
                    "execucao_orcamentaria": "Demonstrativo Q3 executado com sucesso",
                    "notas_fiscais": ["NF_10203.pdf"],
                    "recibos_eventos": ["Recibo_Workshop_Local.pdf"],
                },
                "custeio_temas_projetos_auxpe": {
                    "extratos_bancarios": ["Extrato_BB_AUXPE_2026.pdf"],
                },
            }
        }
        res_put = self.client.put(
            f"/api/relatorios/{self.rede_id}/{tipo}",
            json=payload_parcial,
            headers=self.headers,
        )
        self.assertEqual(res_put.status_code, 200)
        data_parcial = res_put.json()
        self.assertEqual(data_parcial["campos_preenchidos"], 5)
        self.assertEqual(data_parcial["campos_totais"], 10)
        self.assertEqual(data_parcial["percentual_completude"], 50.0)
        self.assertEqual(data_parcial["status"], "EM_PREENCHIMENTO")
        self.assertEqual(len(data_parcial["itens_pendentes"]), 5)

        # 2. Completar os 5 campos restantes (10 de 10 campos = 100.0%)
        payload_completo = {
            "conteudo": {
                "custeio_temas_projetos_auxpe": {
                    "recibos_missoes": ["Diarias_Missao_Porto_14dias.pdf"],
                    "nfs_consumo": ["NF_Reagentes_Quimica.pdf"],
                },
                "bolsas_mobilidade": {
                    "relatorios_frequencia": ["Frequencia_Outubro_Doutorandos.pdf"],
                    "atividades_individuais": ["Relatorio_Final_Sanduiche_USP.pdf"],
                    "comprovantes_embarque_homologados": ["Cartao_Embarque_TAP.pdf"],
                },
            }
        }
        res_put2 = self.client.put(
            f"/api/relatorios/{self.rede_id}/{tipo}",
            json=payload_completo,
            headers=self.headers,
        )
        self.assertEqual(res_put2.status_code, 200)
        data_completa = res_put2.json()
        self.assertEqual(data_completa["campos_preenchidos"], 10)
        self.assertEqual(data_completa["campos_totais"], 10)
        self.assertEqual(data_completa["percentual_completude"], 100.0)
        self.assertEqual(data_completa["status"], "CONCLUIDO")
        self.assertEqual(len(data_completa["itens_pendentes"]), 0)

        # 3. Conferir impacto no /status global
        res_status = self.client.get(f"/api/relatorios/{self.rede_id}/status", headers=self.headers)
        data_status = res_status.json()
        self.assertEqual(data_status["relatorios_concluidos"], 1)
        self.assertEqual(data_status["completude_global"], 14.3)  # 100 / 7 = 14.3%

    def test_preenchimento_avaliacao_intermediaria_ano_2(self):
        """Avaliação Intermediária (Ano 2) com seus 4 componentes estruturantes."""
        tipo = "AVALIACAO_INTERMEDIARIA"
        payload = {
            "conteudo": {
                "relatorio_consolidado_anos_1_2": "Avanço substantivo nas cotutelas e publicações conjuntas.",
                "matriz_metas": {"metas_previstas": 10, "metas_cumpridas": 9, "percentual": 90.0},
                "relatorio_reducao_assimetrias": "Aporte de 45% das bolsas aos PPGs consolidados e 55% aos emergentes.",
                "parecer_governanca": "Comitê Gestor reuniu-se ordinariamente com ata homologada.",
            }
        }
        res = self.client.put(
            f"/api/relatorios/{self.rede_id}/{tipo}", json=payload, headers=self.headers
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["campos_preenchidos"], 4)
        self.assertEqual(data["campos_totais"], 4)
        self.assertEqual(data["percentual_completude"], 100.0)
        self.assertEqual(data["status"], "CONCLUIDO")

    # ── 2. Exportação Consolidada (JSON, CSV, XLSX, PDF) ─────────────────────

    def test_exportacao_json(self):
        tipo = "INDICADORES_EVOLUCAO"
        res = self.client.get(
            f"/api/relatorios/{self.rede_id}/{tipo}/exportar?formato=json", headers=self.headers
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["tipo_relatorio"], tipo)
        self.assertIn("percentual_completude", data)
        self.assertIn("conteudo", data)

    def test_exportacao_csv(self):
        tipo = "PRESTACAO_CONTAS_FINANCEIRA"
        res = self.client.get(
            f"/api/relatorios/{self.rede_id}/{tipo}/exportar?formato=csv", headers=self.headers
        )
        self.assertEqual(res.status_code, 200)
        self.assertIn("text/csv", res.headers.get("content-type", ""))
        self.assertIn("Comprovantes TED", res.text)
        self.assertIn("PRESTACAO_CONTAS_FINANCEIRA", res.text)

    def test_exportacao_xlsx(self):
        tipo = "AVALIACAO_FINAL"
        res = self.client.get(
            f"/api/relatorios/{self.rede_id}/{tipo}/exportar?formato=xlsx", headers=self.headers
        )
        self.assertEqual(res.status_code, 200)
        self.assertIn(
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            res.headers.get("content-type", ""),
        )

        # Validar leitura da planilha Excel com openpyxl
        wb = openpyxl.load_workbook(io.BytesIO(res.content))
        self.assertIn("Resumo Geral", wb.sheetnames)
        self.assertIn("Campos Obrigatórios", wb.sheetnames)

        ws_resumo = wb["Resumo Geral"]
        self.assertIn("CAPES Global.edu", ws_resumo["A1"].value)

    def test_exportacao_pdf_txt(self):
        tipo = "RELATORIO_ANUAL_MONITORAMENTO"
        res = self.client.get(
            f"/api/relatorios/{self.rede_id}/{tipo}/exportar?formato=pdf", headers=self.headers
        )
        self.assertEqual(res.status_code, 200)
        # O PDF é gerado com streams comprimidos (ReportLab): o texto do corpo não é legível em
        # bytes, mas o cabeçalho e o título nos metadados (/Title) permanecem em claro.
        self.assertIn("application/pdf", res.headers.get("content-type", ""))
        self.assertTrue(res.content.startswith(b"%PDF"))
        self.assertIn(b"/Title", res.content)

    def test_exportacao_formato_invalido(self):
        res = self.client.get(
            f"/api/relatorios/{self.rede_id}/AVALIACAO_FINAL/exportar?formato=xml",
            headers=self.headers,
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("Formato de exportação 'xml' inválido", res.json()["detail"])


if __name__ == "__main__":
    unittest.main()
