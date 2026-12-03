# -*- coding: utf-8 -*-
"""
test_casa.py — Testes unitários e de integração para a Dimensão 4: Internacionalização em Casa (IaH).
Valida Eventos no Campus, Presença de Estrangeiros (exclusão estrita de mobilidade formal),
Projetos de Cooperação Internacional na Pós-Graduação e Infraestrutura Institucional da Coordenadora.
"""

import unittest
from datetime import date

from app.core.database import SessionLocal
from app.models import (
    AcolhimentoIah,
    EventoIaH,
    PresencaEstrangeiro,
    ProjetoCooperacaoAcademica,
)
from app.schemas.casa import (
    EIXOS_ACOLHIMENTO_VALIDOS,
    AcolhimentoIahCreate,
    AcolhimentoIahUpdate,
    EventoIaHCreate,
    EventoIaHUpdate,
    PresencaEstrangeiroCreate,
    PresencaEstrangeiroUpdate,
)
from app.schemas.cooperacao import ProjetoCooperacaoAcademicaCreate
from app.schemas.diagnostico import DiagnosticoIesUpdate
from app.services import casa_service, cooperacao_service, diagnostico_service


class TestInternacionalizacaoEmCasa(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = SessionLocal()
        cls.rede_id = "demo"

    @classmethod
    def tearDownClass(cls):
        cls.db.close()

    def setUp(self):
        # Limpa registros das tabelas de teste
        self.db.query(AcolhimentoIah).filter(AcolhimentoIah.rede_id == self.rede_id).delete()
        self.db.query(EventoIaH).filter(EventoIaH.rede_id == self.rede_id).delete()
        self.db.query(PresencaEstrangeiro).filter(
            PresencaEstrangeiro.rede_id == self.rede_id
        ).delete()
        self.db.query(ProjetoCooperacaoAcademica).filter(
            ProjetoCooperacaoAcademica.rede_id == self.rede_id
        ).delete()
        from sqlalchemy import text as sql_text

        for ppg in ("PPG-QUI-01", "PPG-ECO-02"):
            self.db.execute(
                sql_text(
                    "INSERT INTO ppg_rede (rede_id, codigo_ppg, criado_em) "
                    "VALUES (:r, :p, NOW()) ON CONFLICT DO NOTHING"
                ),
                {"r": self.rede_id, "p": ppg},
            )
        self.db.commit()

    def test_infraestrutura_coordenadora_unidade_ri(self):
        """Valida a adição e atualização do campo booleano possui_unidade_relacoes_internacionais."""
        diag = diagnostico_service.atualizar_diagnostico(
            db=self.db,
            rede_id=self.rede_id,
            ies="UFG",
            dados=DiagnosticoIesUpdate(possui_unidade_relacoes_internacionais=True),
        )
        self.assertTrue(diag.possui_unidade_relacoes_internacionais)

        diag = diagnostico_service.atualizar_diagnostico(
            db=self.db,
            rede_id=self.rede_id,
            ies="UFG",
            dados=DiagnosticoIesUpdate(possui_unidade_relacoes_internacionais=False),
        )
        self.assertFalse(diag.possui_unidade_relacoes_internacionais)

    def test_eventos_no_campus(self):
        """Valida criação, validação de tipo e regras temporais de eventos acadêmicos no campus."""
        # Evento Histórico (2022)
        ev1 = casa_service.criar_evento(
            self.db,
            self.rede_id,
            EventoIaHCreate(
                instituicao_id="UFG",
                titulo="I Seminário Internacional de Sustentabilidade",
                tipo_evento="Seminário",
                data_realizacao=date(2022, 6, 15),
                descricao="Debates sobre metas climáticas sediados no auditório central da UFG",
                publico_estimado=250,
                publico_internacional=35,
            ),
        )
        self.assertEqual(ev1.tipo_evento, "seminario")
        self.assertTrue(ev1.is_periodo_historico)
        self.assertFalse(ev1.is_vigencia_edital)

        # Evento na Vigência do Edital (2026)
        ev2 = casa_service.criar_evento(
            self.db,
            self.rede_id,
            EventoIaHCreate(
                instituicao_id="UFG",
                titulo="Congresso Mundial de Inteligência Artificial",
                tipo_evento="congresso",
                data_realizacao=date(2026, 9, 20),
                descricao="Congresso científico internacional no campus com palestrantes convidados",
                publico_estimado=500,
                publico_internacional=120,
            ),
        )
        self.assertEqual(ev2.tipo_evento, "congresso")
        self.assertFalse(ev2.is_periodo_historico)
        self.assertTrue(ev2.is_vigencia_edital)

        # Estatísticas
        est = casa_service.obter_estatisticas_eventos(self.db, self.rede_id)
        self.assertEqual(est.total_eventos, 2)
        self.assertEqual(est.por_periodo["historico_2017_2024"], 1)
        self.assertEqual(est.por_periodo["vigencia_2026_mais"], 1)
        self.assertEqual(est.total_publico, 750)
        self.assertEqual(est.total_publico_internacional, 155)

        # Atualização recalcula ano ao alterar data_realizacao e limpa tema_id vazio
        ev2_upd = casa_service.atualizar_evento(
            self.db,
            self.rede_id,
            ev2.id,
            EventoIaHUpdate(data_realizacao=date(2027, 4, 10), tema_id=""),
        )
        self.assertEqual(ev2_upd.ano, 2027)
        self.assertIsNone(ev2_upd.tema_id)

        # Validação de público internacional maior que total estimado
        with self.assertRaises(ValueError):
            EventoIaHCreate(
                instituicao_id="UFG",
                titulo="Evento inconsistente",
                tipo_evento="coloquio",
                data_realizacao=date(2026, 8, 1),
                descricao="Descrição válida com mais de cinco caracteres",
                publico_estimado=20,
                publico_internacional=25,
            )

    def test_presenca_estrangeiros_exclusao_mobilidade_formal(self):
        """
        Garante que a contabilização de estrangeiros da IaH EXCLUA rigorosamente mobilidade formal
        e quantifique pessoas distintas e cortes temporais.
        """
        # Estrangeiro 1: Professor visitante (IaH válida - histórico, com ppg_id)
        p1 = casa_service.criar_presenca(
            self.db,
            self.rede_id,
            PresencaEstrangeiroCreate(
                instituicao_id="UFG",
                ppg_id="PPG-QUI-01",
                identificador="PASS-US-001",
                nome="Dr. John Smith",
                categoria="docente",
                pais_origem="Estados Unidos",
                tipo_vinculo="visitante_convidado",
                is_mobilidade_formal=False,
                data_inicio=date(2023, 3, 1),
            ),
        )
        self.assertEqual(p1.ppg_id, "PPG-QUI-01")

        # Edição recalcula ano ao alterar data_inicio e limpa ppg_id/tema_id vazios
        p1_upd = casa_service.atualizar_presenca(
            self.db,
            self.rede_id,
            p1.id,
            PresencaEstrangeiroUpdate(data_inicio=date(2024, 2, 1), ppg_id="", tema_id=""),
        )
        self.assertEqual(p1_upd.ano, 2024)
        self.assertIsNone(p1_upd.ppg_id)
        self.assertIsNone(p1_upd.tema_id)

        # Data de término anterior à data de início deve falhar
        with self.assertRaises(ValueError):
            PresencaEstrangeiroCreate(
                instituicao_id="UFG",
                nome="Data Inválida",
                categoria="docente",
                pais_origem="Portugal",
                tipo_vinculo="visitante_convidado",
                data_inicio=date(2026, 5, 10),
                data_fim=date(2026, 5, 1),
            )

        # Estrangeiro 2: Pesquisador colaborador (IaH válida - vigência)
        casa_service.criar_presenca(
            self.db,
            self.rede_id,
            PresencaEstrangeiroCreate(
                instituicao_id="UFG",
                identificador="PASS-FR-002",
                nome="Dra. Marie Dubois",
                categoria="pesquisador",
                pais_origem="França",
                tipo_vinculo="cooperacao_sem_bolsa",
                is_mobilidade_formal=False,
                data_inicio=date(2026, 4, 1),
            ),
        )

        # Estrangeiro 3: mobilidade formal NÃO pode ser cadastrada manualmente (D4); ela é
        # projetada das bolsas IN da D5 — o cadastro manual é rejeitado pelo schema.
        with self.assertRaises(ValueError):
            PresencaEstrangeiroCreate(
                instituicao_id="UFG",
                identificador="PASS-DE-003",
                nome="Hans Mueller",
                categoria="docente",
                pais_origem="Alemanha",
                tipo_vinculo="mobilidade_formal",
                is_mobilidade_formal=True,
                data_inicio=date(2026, 5, 1),
            )

        # Contabilização oficial
        cont = casa_service.contabilizar_estrangeiros(self.db, self.rede_id)
        self.assertEqual(cont.total_presencas_computadas, 2)
        self.assertEqual(cont.pessoas_distintas, 2)
        self.assertEqual(cont.total_mobilidade_formal_excluida, 0)
        self.assertEqual(cont.por_categoria.get("docente"), 1)
        self.assertEqual(cont.por_categoria.get("pesquisador"), 1)
        self.assertEqual(cont.por_periodo["historico_2017_2024"], 1)
        self.assertEqual(cont.por_periodo["vigencia_2026_mais"], 1)

    def test_projetos_cooperacao_pos_graduacao(self):
        """Valida cadastro de projetos de cooperação acadêmica com membro estrangeiro (Anexo III 6.2.4)."""
        # Projeto 1: Fomento internacional com data_inicio
        p1 = cooperacao_service.criar_projeto_cooperacao(
            self.db,
            self.rede_id,
            ProjetoCooperacaoAcademicaCreate(
                instituicao_id="UFG",
                ppg_id="PPG-QUI-01",
                nome_projeto="Cooperação Internacional em Materiais Avançados",
                fomento="Internacional",
                ies_estrangeira_parceira="Oxford University",
                pais_parceiro="Reino Unido",
                data_inicio=date(2023, 8, 1),
                descricao="Pesquisa conjunta em síntese de catalisadores",
            ),
        )
        self.assertEqual(p1.fomento, "internacional")
        self.assertTrue(p1.is_periodo_historico)
        self.assertFalse(p1.is_vigencia_edital)

        # Projeto 2: Fomento ambos com data_assinatura
        p2 = cooperacao_service.criar_projeto_cooperacao(
            self.db,
            self.rede_id,
            ProjetoCooperacaoAcademicaCreate(
                instituicao_id="UFG",
                ppg_id="PPG-ECO-02",
                nome_projeto="Rede Pan-Americana de Economia Circular",
                fomento="ambos",
                ies_estrangeira_parceira="Universidad de Buenos Aires",
                pais_parceiro="Argentina",
                data_assinatura=date(2026, 2, 10),
                descricao="Desenvolvimento de modelos de transição energética sustentável",
            ),
        )
        self.assertEqual(p2.fomento, "ambos")
        self.assertFalse(p2.is_periodo_historico)
        self.assertTrue(p2.is_vigencia_edital)

        # Estatísticas
        est = cooperacao_service.obter_estatisticas_projetos_cooperacao(self.db, self.rede_id)
        self.assertEqual(est.total_projetos, 2)
        self.assertEqual(est.por_fomento["internacional"], 1)
        self.assertEqual(est.por_fomento["ambos"], 1)
        self.assertEqual(est.ies_parceiras_distintas, 2)

    def test_acolhimento_iah_eixos_e_validacoes(self):
        """Valida os 5 eixos oficiais, limpeza de strings vazias, sincronização ies/instituicao_id e datas."""
        for eixo in sorted(EIXOS_ACOLHIMENTO_VALIDOS):
            reg = casa_service.criar_acolhimento(
                self.db,
                self.rede_id,
                AcolhimentoIahCreate(
                    instituicao_id="UFG",
                    tipo=eixo,
                    titulo=f"Ação {eixo}",
                    data_inicio=date(2026, 3, 1),
                    atendidos=12,
                    periodicidade="continua",
                    equipe_responsavel="SRI",
                    paises_representados=["França", "Portugal"],
                    tema_id="",
                ),
            )
            self.assertEqual(reg.tipo, eixo)
            self.assertEqual(reg.ies, "UFG")
            self.assertEqual(reg.instituicao_id, "UFG")
            self.assertEqual(reg.qtd_atendidos, 12)
            self.assertEqual(reg.ano, 2026)
            self.assertIsNone(reg.tema_id)

        # Atualização recalcula ano ao mudar data_inicio
        upd = casa_service.atualizar_acolhimento(
            self.db,
            self.rede_id,
            reg.id,
            AcolhimentoIahUpdate(data_inicio=date(2027, 4, 15)),
        )
        self.assertEqual(upd.ano, 2027)

        # Data de fim anterior à data de início deve falhar
        with self.assertRaises(ValueError):
            AcolhimentoIahCreate(
                instituicao_id="UFG",
                tipo="ALJ",
                titulo="Ação inválida",
                data_inicio=date(2026, 5, 10),
                data_fim=date(2026, 5, 1),
            )


if __name__ == "__main__":
    unittest.main()
