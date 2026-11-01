# -*- coding: utf-8 -*-
"""
test_monitoramento_prazos.py — Testes unitários para o motor proativo de monitoramento
de prazos de prestação de contas, cruzamento de datas (30, 15, 7 dias), completude e templates de e-mail.
"""

import unittest
import uuid
from datetime import date, timedelta
from fastapi.testclient import TestClient

from automacao.main import app
from automacao.core.security import criar_jwt
from automacao.core.database import SessionLocal
from automacao.models import (
    MarcoGovernanca,
    RelatorioPrestacaoContas,
    PainelConfig,
    ComiteRede,
    MembroComite,
)
from automacao.services import governanca_service, relatorios_service
from automacao.services.email_service import gerar_template_alerta_prazo
from automacao.tasks.monitoramento_prazos import (
    verificar_prazos_relatorios,
    JANELAS_DIAS_ALERTA,
)


class TestMonitoramentoPrazos(unittest.TestCase):
    def setUp(self):
        self.db = SessionLocal()
        self.rede_id = f"test_monit_{uuid.uuid4().hex[:8]}"
        token = criar_jwt({
            "sub": "admin-monitoramento-test",
            "email": "gestor.prazos@ufg.br",
            "nome": "Gestor de Prazos",
            "plataforma": True,
        })
        self.headers = {"Authorization": f"Bearer {token}"}
        self.client = TestClient(app)

        # Configuração da rede no painel
        cfg = PainelConfig(rede_id=self.rede_id, rede_nome="Rede Piloto CAPES")
        self.db.add(cfg)
        self.db.commit()

        self.limpar_banco()

    def tearDown(self):
        self.limpar_banco()
        self.db.close()

    def limpar_banco(self):
        comite_ids = [c.id for c in self.db.query(ComiteRede).filter(ComiteRede.rede_id == self.rede_id).all()]
        if comite_ids:
            self.db.query(MembroComite).filter(MembroComite.comite_id.in_(comite_ids)).delete(synchronize_session=False)
        self.db.query(ComiteRede).filter(ComiteRede.rede_id == self.rede_id).delete()
        self.db.query(MarcoGovernanca).filter(MarcoGovernanca.rede_id == self.rede_id).delete()
        self.db.query(RelatorioPrestacaoContas).filter(RelatorioPrestacaoContas.rede_id == self.rede_id).delete()
        self.db.commit()

    # ── 1. Mapeamento de Destinatários dos Comitês ───────────────────────────

    def test_mapeamento_destinatarios_comite_gestor_e_administrativo(self):
        """Verifica se obter_destinatarios_comites extrai membros de ambos os comitês."""
        # Criar Comitê Gestor
        cg = ComiteRede(rede_id=self.rede_id, tipo_comite="GESTOR", descricao="CG")
        self.db.add(cg)
        self.db.commit()
        self.db.refresh(cg)

        # Criar Comitê Administrativo
        ca = ComiteRede(rede_id=self.rede_id, tipo_comite="ADMINISTRATIVO", descricao="CA")
        self.db.add(ca)
        self.db.commit()
        self.db.refresh(ca)

        # Membro no CG
        m1 = MembroComite(
            comite_id=cg.id,
            instituicao_id="UFG",
            nome_representante="Dra. Gestora UFG",
            cargo_institucional="Pró-Reitora",
            papel_comite="PRESIDENTE",
            email="gestora@ufg.br",
        )
        # Membro no CA
        m2 = MembroComite(
            comite_id=ca.id,
            instituicao_id="USP",
            nome_representante="Dr. Administrador USP",
            cargo_institucional="Secretário de RI",
            papel_comite="MEMBRO_RI",
            email="admin.ri@usp.br",
        )
        self.db.add_all([m1, m2])
        self.db.commit()

        destinatarios = governanca_service.obter_destinatarios_comites(self.db, self.rede_id)
        emails = [d["email"] for d in destinatarios]

        self.assertIn("gestora@ufg.br", emails)
        self.assertIn("admin.ri@usp.br", emails)
        self.assertEqual(len(destinatarios), 2)

    # ── 2. Cruzamento de Datas (30, 15, 7 dias) ─────────────────────────────

    def test_cruzamento_datas_janela_alerta(self):
        """Valida que alertas são disparados exclusivamente a 30, 15 e 7 dias do vencimento."""
        hoje = date(2026, 11, 1)

        # Marco a 30 dias -> DEVE SER DETECTADO
        m30 = MarcoGovernanca(
            rede_id=self.rede_id,
            tipo_marco="RELATORIO_ANO_1",
            data_limite_capes=hoje + timedelta(days=30),
            status_entrega="PENDENTE",
        )
        # Marco a 15 dias -> DEVE SER DETECTADO
        m15 = MarcoGovernanca(
            rede_id=self.rede_id,
            tipo_marco="AVALIACAO_INTERMEDIARIA_ANO_2",
            data_limite_capes=hoje + timedelta(days=15),
            status_entrega="PENDENTE",
        )
        # Marco a 7 dias -> DEVE SER DETECTADO
        m7 = MarcoGovernanca(
            rede_id=self.rede_id,
            tipo_marco="AVALIACAO_FINAL_ANO_5",
            data_limite_capes=hoje + timedelta(days=7),
            status_entrega="PENDENTE",
        )
        # Marco a 20 dias (fora da janela) -> NÃO DEVE SER DETECTADO
        m20 = MarcoGovernanca(
            rede_id=self.rede_id,
            tipo_marco="INDICADORES_EVOLUCAO",
            data_limite_capes=hoje + timedelta(days=20),
            status_entrega="PENDENTE",
        )
        # Marco a 15 dias porém já entregue -> NÃO DEVE SER DETECTADO
        m_entregue = MarcoGovernanca(
            rede_id=self.rede_id,
            tipo_marco="ATA_INICIAL_60_DIAS",
            data_limite_capes=hoje + timedelta(days=15),
            status_entrega="ENTREGUE",
        )

        self.db.add_all([m30, m15, m7, m20, m_entregue])
        self.db.commit()

        # Executar verificação com data simulada
        alertas = verificar_prazos_relatorios(
            db=self.db,
            hoje=hoje,
            dry_run=True,
            rede_id_filtro=self.rede_id,
        )

        # Deve encontrar exatamente os 3 marcos (30, 15 e 7 dias)
        dias_detectados = [a["dias_restantes"] for a in alertas]
        self.assertIn(30, dias_detectados)
        self.assertIn(15, dias_detectados)
        self.assertIn(7, dias_detectados)
        self.assertNotIn(20, dias_detectados)
        self.assertEqual(len(alertas), 3)

    # ── 3. Cruzamento de Pendências de Preenchimento ─────────────────────────

    def test_cruzamento_pendencias_completude(self):
        """Valida que relatório com pendências (< 100%) lista campos faltantes no alerta."""
        hoje = date(2026, 11, 1)

        # Criar marco a 15 dias para AVALIACAO_INTERMEDIARIA
        marco = MarcoGovernanca(
            rede_id=self.rede_id,
            tipo_marco="AVALIACAO_INTERMEDIARIA_ANO_2",
            data_limite_capes=hoje + timedelta(days=15),
            status_entrega="PENDENTE",
        )
        self.db.add(marco)
        self.db.commit()

        # Salvar relatório com preenchimento parcial (1 de 4 campos = 25%)
        relatorios_service.salvar_relatorio_conteudo(
            db=self.db,
            rede_id=self.rede_id,
            tipo_relatorio="AVALIACAO_INTERMEDIARIA",
            dados=relatorios_service.SalvarRelatorioPayload(
                conteudo={
                    "relatorio_consolidado_anos_1_2": "Texto inicial preliminar",
                }
            ),
        )

        alertas = verificar_prazos_relatorios(
            db=self.db,
            hoje=hoje,
            dry_run=True,
            rede_id_filtro=self.rede_id,
        )
        self.assertEqual(len(alertas), 1)
        alerta = alertas[0]

        self.assertEqual(alerta["percentual_completude"], 25.0)
        self.assertEqual(alerta["campos_preenchidos"], 1)
        self.assertEqual(alerta["campos_totais"], 4)
        self.assertEqual(len(alerta["itens_pendentes"]), 3)
        self.assertIn("Matriz de Metas (Cumprimento Mínimo >= 80%)", alerta["itens_pendentes"])

        # Testar se HTML contém a listagem de pendências
        html = alerta["preview_html"]
        self.assertIn("⚠️ Seções e Campos Obrigatórios Não Preenchidos:", html)
        self.assertIn("Matriz de Metas", html)

    # ── 4. Template HTML e Assunto Regulamentar ──────────────────────────────

    def test_template_html_alerta_prazo(self):
        """Valida o formato do assunto estrito e o layout do e-mail."""
        assunto, html = gerar_template_alerta_prazo(
            rede_nome="Rede Piloto",
            nome_peca="Prestação de Contas Financeira",
            dias_restantes=15,
            data_limite=date(2026, 11, 16),
            completude_pct=40.0,
            itens_pendentes=["Comprovantes TED", "Extratos Bancários"],
            link_acesso="https://global.qaleph.com/relatorios",
        )

        self.assertEqual(assunto, "ALERTA CAPES: Prazo próximo para Prestação de Contas Financeira")
        self.assertIn("ATENÇÃO: Restam 15 dias", html)
        self.assertIn("Comprovantes TED", html)
        self.assertIn("Extratos Bancários", html)
        self.assertIn("40.0%", html)
        self.assertIn("Acessar Painel e Completar Relatório", html)

    # ── 5. Endpoint de Teste Manual para Homologação ─────────────────────────

    def test_endpoint_disparar_alerta_teste(self):
        """Testa o endpoint de conveniência POST /disparar-alerta-teste."""
        tipo = "PRESTACAO_CONTAS_FINANCEIRA"

        res = self.client.post(
            f"/api/relatorios/{self.rede_id}/{tipo}/disparar-alerta-teste?email_destino=auditoria.teste@ufg.br&dias_simulados=7",
            headers=self.headers,
        )
        self.assertEqual(res.status_code, 200)
        dados = res.json()

        self.assertTrue(dados["sucesso"])
        self.assertEqual(dados["tipo_relatorio"], tipo)
        self.assertEqual(dados["dias_restantes"], 7)
        self.assertIn("auditoria.teste@ufg.br", dados["destinatarios"])
        self.assertIn("ALERTA CAPES: Prazo próximo para", dados["assunto"])


if __name__ == "__main__":
    unittest.main()
