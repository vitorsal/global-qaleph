# -*- coding: utf-8 -*-
"""
test_onda1_1e_dimensoes_indicadores.py — Testes de verificação e integridade
da Onda 1.E (passos 1.E.1 a 1.E.9):
  - 1.E.1 (DIM-001): formato, is_brics, mantenedora, categoria_beneficiario='gestor' e ano 2017-2024 em mobilidade.
  - 1.E.2 (DIM-002/003/SEG-004): tipo_manual, is_veiculo_internacional, ck_producoes_criterio_d6 e vw_cota_producao_intelectual.
  - 1.E.3 (DIM-005): regiao_geografica e is_brics em projetos_cooperacao_academica e bancas_internacionais.
  - 1.E.4 (DIM-007): eixos_atuacao, INSTITUICAO_CULTURAL em ck_parceiros_tipo e titulo NOT NULL em producoes_impacto_sociedade.
  - 1.E.5 (DIM-008): dimensao_baseline_item (unique e checks) e dimensao_indicador.fase_projeto/arquivo_id.
  - 1.E.6 (MET-001/GC-011): meta_1_ano/meta_3_ano, ck_plano_acao_progresso, vw_cumprimento_metas_marco e marcos_governanca.
  - 1.E.7 (MET-003): campos qualitativos em dimensao_indicador e ck_relatorios_tipo com PRESTACAO_CONTAS_ANUAL/FINAL.
  - 1.E.8 (SEG-004/FIN-009): 9 colunas em propriedade_intelectual, painel_config.numero_processo_capes e vw_cobertura_beneficiarios_ies.
  - 1.E.9: termos dupla assinatura/coerencia, eventos_iah, visibilidade_internacional, acolhimento_iah,
           diagnostico_bloco_status, catalogo_politica_publica, catalogo_grande_area_capes e ck_tema_ods.
"""

import unittest
import uuid
from datetime import date
from decimal import Decimal

from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.core.database import SessionLocal
from app.models import (
    AcolhimentoIah,
    BancaInternacional,
    BolsaMobilidade,
    CatalogoGrandeAreaCapes,
    CatalogoPoliticaPublica,
    DiagnosticoBlocoStatus,
    DiagnosticoMobilidade,
    DimensaoBaselineItem,
    DimensaoIndicador,
    EventoIaH,
    MarcoGovernanca,
    PainelConfig,
    ParceiroNaoAcademico,
    PlanoAcao,
    ProducaoImpactoSociedade,
    ProducaoIntelectual,
    ProjetoCooperacaoAcademica,
    PropriedadeIntelectual,
    RelatorioPrestacaoContas,
    Tema,
    TermoOutorga,
    VisibilidadeInternacional,
)


class TestOnda1EDimensoesIndicadores(unittest.TestCase):
    def setUp(self):
        self.db = SessionLocal()
        self.rede_id = "gaia"

    def tearDown(self):
        self.db.close()

    def _colunas_tabela(self, tabela: str) -> set[str]:
        rows = self.db.execute(
            text(
                """
                SELECT column_name
                FROM information_schema.columns
                WHERE table_schema = 'public'
                  AND table_name = :tabela
                """
            ),
            {"tabela": tabela},
        ).fetchall()
        return {row[0] for row in rows}

    def _coluna_nullable(self, tabela: str, coluna: str) -> str | None:
        return self.db.execute(
            text(
                """
                SELECT is_nullable
                FROM information_schema.columns
                WHERE table_schema = 'public'
                  AND table_name = :tabela
                  AND column_name = :coluna
                """
            ),
            {"tabela": tabela, "coluna": coluna},
        ).scalar()

    def _view_existe(self, view_name: str) -> bool:
        return bool(
            self.db.execute(
                text(
                    """
                    SELECT 1
                    FROM information_schema.views
                    WHERE table_schema = 'public'
                      AND table_name = :view_name
                    """
                ),
                {"view_name": view_name},
            ).scalar()
        )

    # ── 1.E.1 (DIM-001) ────────────────────────────────────────────────

    def test_1e1_mobilidade_formato_brics_e_gestor(self):
        """Verifica diagnostico_mobilidade e bolsas_mobilidade (formato, gestor, ano 2017-2024)."""
        cols_diag = self._colunas_tabela("diagnostico_mobilidade")
        self.assertTrue({"is_brics", "formato", "mantenedora"}.issubset(cols_diag))
        cols_bolsas = self._colunas_tabela("bolsas_mobilidade")
        self.assertIn("formato", cols_bolsas)
        self.assertTrue(self._view_existe("bolsas"))

        diag_ids: list[uuid.UUID] = []
        bolsa_ids: list[uuid.UUID] = []
        try:
            # formato inválido em diagnostico_mobilidade
            d_fmt_inv = DiagnosticoMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                continente="EUROPA",
                tipo_fluxo="OUT",
                modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                qtd_bolsas=1,
                formato="telepatico",
            )
            diag_ids.append(d_fmt_inv.id)
            self.db.add(d_fmt_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # categoria_beneficiario inválida em diagnostico_mobilidade
            d_cat_inv = DiagnosticoMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                continente="EUROPA",
                tipo_fluxo="OUT",
                modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                qtd_bolsas=1,
                categoria_beneficiario="aluno_graduacao",
            )
            diag_ids.append(d_cat_inv.id)
            self.db.add(d_cat_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # ano_referencia fora de 2017..2024 em diagnostico_mobilidade
            d_ano_inv = DiagnosticoMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                continente="EUROPA",
                tipo_fluxo="OUT",
                modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                qtd_bolsas=1,
                ano_referencia=2025,
            )
            diag_ids.append(d_ano_inv.id)
            self.db.add(d_ano_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Registro válido em diagnostico_mobilidade com categoria='gestor' e formato='hibrido'
            d_ok = DiagnosticoMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                continente="ASIA",
                tipo_fluxo="OUT",
                modalidade="CAPACITACAO_CURTA_DURACAO",
                qtd_bolsas=2,
                ano_referencia=2022,
                categoria_beneficiario="gestor",
                is_brics=True,
                formato="hibrido",
                mantenedora="CAPES",
            )
            diag_ids.append(d_ok.id)
            self.db.add(d_ok)
            self.db.commit()

            # formato inválido em bolsas_mobilidade
            b_fmt_inv = BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                tipo_fluxo="OUT",
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
                formato="invalido",
            )
            bolsa_ids.append(b_fmt_inv.id)
            self.db.add(b_fmt_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # categoria_beneficiario inválida em bolsas_mobilidade
            b_cat_inv = BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                tipo_fluxo="OUT",
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
                categoria_beneficiario="estagiario",
            )
            bolsa_ids.append(b_cat_inv.id)
            self.db.add(b_cat_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Bolsa válida com formato='virtual' e categoria_beneficiario='gestor'
            b_ok = BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="CAPACITACAO_CURTA_DURACAO",
                tipo_fluxo="OUT",
                duracao_dias=30,
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
                formato="virtual",
                categoria_beneficiario="gestor",
            )
            bolsa_ids.append(b_ok.id)
            self.db.add(b_ok)
            self.db.commit()

            salvo_d = (
                self.db.query(DiagnosticoMobilidade)
                .filter(DiagnosticoMobilidade.id == d_ok.id)
                .first()
            )
            salvo_b = self.db.query(BolsaMobilidade).filter(BolsaMobilidade.id == b_ok.id).first()
            self.assertEqual(salvo_d.categoria_beneficiario, "gestor")
            self.assertTrue(salvo_d.is_brics)
            self.assertEqual(salvo_b.formato, "virtual")
            self.assertEqual(salvo_b.categoria_beneficiario, "gestor")
        finally:
            self.db.rollback()
            if diag_ids:
                self.db.query(DiagnosticoMobilidade).filter(
                    DiagnosticoMobilidade.id.in_(diag_ids)
                ).delete(synchronize_session=False)
            if bolsa_ids:
                self.db.query(BolsaMobilidade).filter(BolsaMobilidade.id.in_(bolsa_ids)).delete(
                    synchronize_session=False
                )
            self.db.commit()

    # ── 1.E.2 (DIM-002 / DIM-003 / SEG-004) ────────────────────────────

    def test_1e2_producoes_tipo_manual_d6_e_view_cotas(self):
        """Verifica tipo_manual, is_veiculo_internacional, ck_producoes_criterio_d6 e vw_cota_producao_intelectual."""
        cols = self._colunas_tabela("producoes_intelectuais")
        self.assertTrue(
            {
                "tipo_manual",
                "is_veiculo_internacional",
                "pais_veiculo",
                "texto_credito_capes",
                "idioma_credito",
            }.issubset(cols)
        )
        self.assertTrue(self._view_existe("producao_cientifica"))
        self.assertTrue(self._view_existe("vw_cota_producao_intelectual"))

        ids_criados: list[uuid.UUID] = []
        tema_teste = f"TEMA_1E2_{uuid.uuid4().hex[:8]}"
        try:
            # tipo_manual inválido
            p_tipo_inv = ProducaoIntelectual(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                tema_id=tema_teste,
                fase_projeto="DIAGNOSTICO_2017_2024",
                categoria="CIENTIFICA",
                titulo="Tipo manual inválido",
                tipo_manual="INEXISTENTE",
                is_veiculo_internacional=True,
            )
            ids_criados.append(p_tipo_inv.id)
            self.db.add(p_tipo_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Violação ck_producoes_criterio_d6 (tipo_manual preenchido sem veículo int. e sem coautores estrangeiros)
            p_d6_inv = ProducaoIntelectual(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                tema_id=tema_teste,
                fase_projeto="DIAGNOSTICO_2017_2024",
                categoria="CIENTIFICA",
                titulo="Sem critério D6",
                tipo_manual="BIBLIOGRAFICA",
                is_veiculo_internacional=False,
                coautores_estrangeiros=None,
            )
            ids_criados.append(p_d6_inv.id)
            self.db.add(p_d6_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Amostra válida via veículo internacional
            p_amostra = ProducaoIntelectual(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                tema_id=tema_teste,
                fase_projeto="DIAGNOSTICO_2017_2024",
                categoria="CIENTIFICA",
                subtipo="artigo",
                titulo="Artigo Internacional",
                tipo_manual="BIBLIOGRAFICA",
                is_veiculo_internacional=True,
                pais_veiculo="Reino Unido",
                texto_credito_capes="CAPES Código 001",
                idioma_credito="en",
                is_destaque_impacto=False,
            )
            # Destaque válido via coautores estrangeiros
            p_destaque = ProducaoIntelectual(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                tema_id=tema_teste,
                fase_projeto="DIAGNOSTICO_2017_2024",
                categoria="TECNOLOGICA",
                subtipo="software",
                titulo="Software Destaque",
                tipo_manual="TECNICA",
                is_veiculo_internacional=False,
                coautores_estrangeiros="Dr. Alan Turing (Cambridge)",
                is_destaque_impacto=True,
            )
            ids_criados.extend([p_amostra.id, p_destaque.id])
            self.db.add_all([p_amostra, p_destaque])
            self.db.commit()

            row = self.db.execute(
                text(
                    """
                    SELECT qtd_amostra, qtd_destaques
                    FROM vw_cota_producao_intelectual
                    WHERE rede_id = :rede_id
                      AND tema_id = :tema_id
                      AND instituicao_id = 'UFG'
                    """
                ),
                {"rede_id": self.rede_id, "tema_id": tema_teste},
            ).fetchone()
            self.assertIsNotNone(row)
            self.assertEqual(row[0], 1)
            self.assertEqual(row[1], 1)
        finally:
            self.db.rollback()
            if ids_criados:
                self.db.query(ProducaoIntelectual).filter(
                    ProducaoIntelectual.id.in_(ids_criados)
                ).delete(synchronize_session=False)
                self.db.commit()

    # ── 1.E.3 (DIM-005) ────────────────────────────────────────────────

    def test_1e3_cooperacao_bancas_regiao_e_brics(self):
        """Verifica regiao_geografica e is_brics em projetos_cooperacao_academica e bancas_internacionais."""
        cols_proj = self._colunas_tabela("projetos_cooperacao_academica")
        cols_bancas = self._colunas_tabela("bancas_internacionais")
        self.assertTrue({"regiao_geografica", "is_brics"}.issubset(cols_proj))
        self.assertTrue({"regiao_geografica", "is_brics"}.issubset(cols_bancas))
        self.assertTrue(self._view_existe("projetos_cooperacao"))

        proj_ids: list[uuid.UUID] = []
        banca_ids: list[uuid.UUID] = []
        try:
            # Região inválida em projetos_cooperacao_academica
            p_inv = ProjetoCooperacaoAcademica(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                nome_projeto="Projeto Inválido",
                fomento="internacional",
                ies_estrangeira_parceira="Peking Univ",
                data_inicio=date(2026, 1, 10),
                regiao_geografica="ANTARTIDA",
            )
            proj_ids.append(p_inv.id)
            self.db.add(p_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            p_ok = ProjetoCooperacaoAcademica(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                nome_projeto="Projeto BRICS",
                fomento="ambos",
                ies_estrangeira_parceira="Peking Univ",
                data_inicio=date(2026, 1, 10),
                regiao_geografica="ASIA",
                is_brics=True,
            )
            proj_ids.append(p_ok.id)
            self.db.add(p_ok)
            self.db.commit()

            # Região inválida em bancas_internacionais
            b_inv = BancaInternacional(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                ppg_id="PPG_TEST",
                nivel="Doutorado",
                titulo_trabalho="Tese Inválida",
                discente_nome="Discente Teste",
                membro_estrangeiro_nome="Prof. Li",
                ies_estrangeira="Tsinghua",
                pais_estrangeiro="China",
                data_defesa=date(2026, 3, 15),
                formato="Remota / Videoconferência",
                regiao_geografica="LUA",
            )
            banca_ids.append(b_inv.id)
            self.db.add(b_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            b_ok = BancaInternacional(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                ppg_id="PPG_TEST",
                nivel="Doutorado",
                titulo_trabalho="Tese BRICS",
                discente_nome="Discente Teste",
                membro_estrangeiro_nome="Prof. Li",
                ies_estrangeira="Tsinghua",
                pais_estrangeiro="China",
                data_defesa=date(2026, 3, 15),
                formato="Remota / Videoconferência",
                regiao_geografica="ASIA",
                is_brics=True,
            )
            banca_ids.append(b_ok.id)
            self.db.add(b_ok)
            self.db.commit()

            salvo_p = (
                self.db.query(ProjetoCooperacaoAcademica)
                .filter(ProjetoCooperacaoAcademica.id == p_ok.id)
                .first()
            )
            salvo_b = (
                self.db.query(BancaInternacional).filter(BancaInternacional.id == b_ok.id).first()
            )
            self.assertEqual(salvo_p.regiao_geografica, "ASIA")
            self.assertTrue(salvo_p.is_brics)
            self.assertEqual(salvo_b.regiao_geografica, "ASIA")
            self.assertTrue(salvo_b.is_brics)
        finally:
            self.db.rollback()
            if proj_ids:
                self.db.query(ProjetoCooperacaoAcademica).filter(
                    ProjetoCooperacaoAcademica.id.in_(proj_ids)
                ).delete(synchronize_session=False)
            if banca_ids:
                self.db.query(BancaInternacional).filter(
                    BancaInternacional.id.in_(banca_ids)
                ).delete(synchronize_session=False)
            self.db.commit()

    # ── 1.E.4 (DIM-007) ────────────────────────────────────────────────

    def test_1e4_setor_nao_academico_eixos_e_instituicao_cultural(self):
        """Verifica eixos_atuacao, INSTITUICAO_CULTURAL em ck_parceiros_tipo e titulo NOT NULL em producoes_impacto_sociedade."""
        cols_parc = self._colunas_tabela("parceiros_nao_academicos")
        self.assertIn("eixos_atuacao", cols_parc)
        self.assertTrue(self._view_existe("setor_nao_academico"))
        self.assertEqual(self._coluna_nullable("producoes_impacto_sociedade", "titulo"), "NO")

        parc_ids: list[uuid.UUID] = []
        imp_ids: list[uuid.UUID] = []
        try:
            # tipo_entidade inválido
            p_inv = ParceiroNaoAcademico(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                tema_id="T1",
                nome_entidade="Entidade Inválida",
                tipo_entidade="CLUBE_PRIVADO",
                justificativa="Teste",
            )
            parc_ids.append(p_inv.id)
            self.db.add(p_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # INSTITUICAO_CULTURAL válido + eixos_atuacao
            p_ok = ParceiroNaoAcademico(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                tema_id="T1",
                nome_entidade="Museu Nacional",
                tipo_entidade="INSTITUICAO_CULTURAL",
                justificativa="Cooperação cultural",
                eixos_atuacao=["cultura", "educacao"],
            )
            parc_ids.append(p_ok.id)
            self.db.add(p_ok)
            self.db.commit()

            # producoes_impacto_sociedade com titulo=None deve falhar
            imp_inv = ProducaoImpactoSociedade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                titulo=None,
            )
            imp_ids.append(imp_inv.id)
            self.db.add(imp_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            imp_ok = ProducaoImpactoSociedade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                parceiro_id=p_ok.id,
                titulo="Exposição Internacional",
            )
            imp_ids.append(imp_ok.id)
            self.db.add(imp_ok)
            self.db.commit()

            salvo_p = (
                self.db.query(ParceiroNaoAcademico)
                .filter(ParceiroNaoAcademico.id == p_ok.id)
                .first()
            )
            self.assertEqual(salvo_p.tipo_entidade, "INSTITUICAO_CULTURAL")
            self.assertEqual(salvo_p.eixos_atuacao, ["cultura", "educacao"])
        finally:
            self.db.rollback()
            if imp_ids:
                self.db.query(ProducaoImpactoSociedade).filter(
                    ProducaoImpactoSociedade.id.in_(imp_ids)
                ).delete(synchronize_session=False)
            if parc_ids:
                self.db.query(ParceiroNaoAcademico).filter(
                    ParceiroNaoAcademico.id.in_(parc_ids)
                ).delete(synchronize_session=False)
            self.db.commit()

    # ── 1.E.5 (DIM-008) ────────────────────────────────────────────────

    def test_1e5_dimensao_baseline_item_e_indicador(self):
        """Verifica dimensao_baseline_item (unique e checks) e dimensao_indicador.fase_projeto/arquivo_id."""
        cols_base = self._colunas_tabela("dimensao_baseline_item")
        self.assertTrue(
            {
                "id",
                "rede_id",
                "ies",
                "dimensao",
                "subdimensao_codigo",
                "ano_referencia",
                "valor",
                "unidade",
                "fonte",
                "arquivo_id",
                "criado_em",
            }.issubset(cols_base)
        )
        cols_ind = self._colunas_tabela("dimensao_indicador")
        self.assertTrue({"arquivo_id", "fase_projeto"}.issubset(cols_ind))

        base_ids: list[uuid.UUID] = []
        ind_ids: list[uuid.UUID] = []
        ies_teste = f"UFG_1E5_{uuid.uuid4().hex[:6]}"
        try:
            # dimensao fora de 1..7
            b_dim_inv = DimensaoBaselineItem(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                ies=ies_teste,
                dimensao=8,
                subdimensao_codigo="8.1",
                ano_referencia=2023,
            )
            base_ids.append(b_dim_inv.id)
            self.db.add(b_dim_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # ano_referencia fora de 2017..2024
            b_ano_inv = DimensaoBaselineItem(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                ies=ies_teste,
                dimensao=2,
                subdimensao_codigo="2.1",
                ano_referencia=2025,
            )
            base_ids.append(b_ano_inv.id)
            self.db.add(b_ano_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Registro válido + violação de unique uq_dim_baseline_item
            b_ok = DimensaoBaselineItem(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                ies=ies_teste,
                dimensao=2,
                subdimensao_codigo="2.1",
                ano_referencia=2023,
                valor=Decimal("42.5"),
                unidade="qtd",
                fonte="CAPES",
            )
            base_ids.append(b_ok.id)
            self.db.add(b_ok)
            self.db.commit()

            b_dup = DimensaoBaselineItem(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                ies=ies_teste,
                dimensao=2,
                subdimensao_codigo="2.1",
                ano_referencia=2023,
                valor=Decimal("99.0"),
            )
            base_ids.append(b_dup.id)
            self.db.add(b_dup)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # fase_projeto inválida em dimensao_indicador
            i_inv = DimensaoIndicador(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                dim=2,
                nome="Indicador Fase Inválida",
                fase_projeto="FASE_INVALIDA",
            )
            ind_ids.append(i_inv.id)
            self.db.add(i_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            i_ok = DimensaoIndicador(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                dim=2,
                nome="Indicador Válido 1E5",
                fase_projeto="DIAGNOSTICO_2017_2024",
                arquivo_id=None,
            )
            ind_ids.append(i_ok.id)
            self.db.add(i_ok)
            self.db.commit()

            salvo_i = (
                self.db.query(DimensaoIndicador).filter(DimensaoIndicador.id == i_ok.id).first()
            )
            self.assertEqual(salvo_i.fase_projeto, "DIAGNOSTICO_2017_2024")
        finally:
            self.db.rollback()
            if base_ids:
                self.db.query(DimensaoBaselineItem).filter(
                    DimensaoBaselineItem.id.in_(base_ids)
                ).delete(synchronize_session=False)
            if ind_ids:
                self.db.query(DimensaoIndicador).filter(DimensaoIndicador.id.in_(ind_ids)).delete(
                    synchronize_session=False
                )
            self.db.commit()

    # ── 1.E.6 (MET-001 / GC-011) ───────────────────────────────────────

    def test_1e6_plano_acao_metas_view_80_e_marcos(self):
        """Verifica meta_1_ano/meta_3_ano, ck_plano_acao_progresso, vw_cumprimento_metas_marco e marcos_governanca."""
        cols_pa = self._colunas_tabela("plano_acao")
        self.assertTrue(
            {"meta_1_ano", "meta_3_ano", "valor_atingido_1_ano", "valor_atingido_3_ano"}.issubset(
                cols_pa
            )
        )
        cols_mg = self._colunas_tabela("marcos_governanca")
        self.assertTrue({"reuniao_id", "liberacao_recursos_suspensa"}.issubset(cols_mg))
        self.assertTrue(self._view_existe("planos_acao"))
        self.assertTrue(self._view_existe("vw_cumprimento_metas_marco"))

        pa_ids: list[uuid.UUID] = []
        mg_ids: list[uuid.UUID] = []
        try:
            # progresso fora de 0..100
            pa_prog_inv = PlanoAcao(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                tema_nome="Tema 1E6",
                progresso=105,
            )
            pa_ids.append(pa_prog_inv.id)
            self.db.add(pa_prog_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # marco_ano_avaliacao inválido
            pa_marco_inv = PlanoAcao(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                tema_nome="Tema 1E6",
                progresso=50,
                marco_ano_avaliacao="ano_4",
            )
            pa_ids.append(pa_marco_inv.id)
            self.db.add(pa_marco_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Contagem prévia na view para (rede_id, 'ano_1')
            prev = self.db.execute(
                text(
                    """
                    SELECT metas_estipuladas, metas_cumpridas
                    FROM vw_cumprimento_metas_marco
                    WHERE rede_id = :rede_id AND marco_ano_avaliacao = 'ano_1'
                    """
                ),
                {"rede_id": self.rede_id},
            ).fetchone()
            prev_est = prev[0] if prev else 0
            prev_cump = prev[1] if prev else 0

            pa_ok1 = PlanoAcao(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                tema_nome="Tema 1E6 Cumprida",
                progresso=100,
                marco_ano_avaliacao="ano_1",
                meta_1_ano=Decimal("10"),
                valor_atingido_1_ano=Decimal("12"),
                meta_3_ano=Decimal("30"),
                valor_atingido_3_ano=Decimal("0"),
            )
            pa_ok2 = PlanoAcao(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                tema_nome="Tema 1E6 Não Cumprida",
                progresso=40,
                marco_ano_avaliacao="ano_1",
                meta_1_ano=Decimal("10"),
                valor_atingido_1_ano=Decimal("4"),
            )
            pa_ids.extend([pa_ok1.id, pa_ok2.id])
            self.db.add_all([pa_ok1, pa_ok2])
            self.db.commit()

            curr = self.db.execute(
                text(
                    """
                    SELECT metas_estipuladas, metas_cumpridas, percentual
                    FROM vw_cumprimento_metas_marco
                    WHERE rede_id = :rede_id AND marco_ano_avaliacao = 'ano_1'
                    """
                ),
                {"rede_id": self.rede_id},
            ).fetchone()
            self.assertIsNotNone(curr)
            self.assertEqual(curr[0], prev_est + 2)
            self.assertEqual(curr[1], prev_cump + 1)
            esperado_pct = round(100.0 * (prev_cump + 1) / (prev_est + 2), 2)
            self.assertEqual(float(curr[2]), esperado_pct)

            # marcos_governanca: percentual_cumprimento_metas fora de 0..100
            mg_inv = MarcoGovernanca(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                tipo_marco="RELATORIO_ANO_1",
                data_limite_capes=date(2026, 12, 31),
                percentual_cumprimento_metas=110.0,
            )
            mg_ids.append(mg_inv.id)
            self.db.add(mg_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            mg_ok = MarcoGovernanca(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                tipo_marco="RELATORIO_ANO_1",
                data_limite_capes=date(2026, 12, 31),
                percentual_cumprimento_metas=75.0,
                liberacao_recursos_suspensa=True,
                reuniao_id=None,
            )
            mg_ids.append(mg_ok.id)
            self.db.add(mg_ok)
            self.db.commit()

            salvo_mg = self.db.query(MarcoGovernanca).filter(MarcoGovernanca.id == mg_ok.id).first()
            self.assertTrue(salvo_mg.liberacao_recursos_suspensa)
            self.assertEqual(salvo_mg.percentual_cumprimento_metas, 75.0)
        finally:
            self.db.rollback()
            if pa_ids:
                self.db.query(PlanoAcao).filter(PlanoAcao.id.in_(pa_ids)).delete(
                    synchronize_session=False
                )
            if mg_ids:
                self.db.query(MarcoGovernanca).filter(MarcoGovernanca.id.in_(mg_ids)).delete(
                    synchronize_session=False
                )
            self.db.commit()

    # ── 1.E.7 (MET-003) ────────────────────────────────────────────────

    def test_1e7_indicadores_qualitativos_e_relatorios_tipo(self):
        """Verifica campos qualitativos em dimensao_indicador e ck_relatorios_tipo com PRESTACAO_CONTAS_ANUAL/FINAL."""
        cols_ind = self._colunas_tabela("dimensao_indicador")
        self.assertTrue(
            {"situacao_atual_qualitativa", "meta_intermediaria_texto", "meta_final_texto"}.issubset(
                cols_ind
            )
        )

        ind_ids: list[uuid.UUID] = []
        rel_ids: list[uuid.UUID] = []
        try:
            # tipo inválido em dimensao_indicador
            i_tipo_inv = DimensaoIndicador(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                dim=4,
                nome="Ind Tipo Inválido",
                tipo="misto",
            )
            ind_ids.append(i_tipo_inv.id)
            self.db.add(i_tipo_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # dim fora de 1..7 em dimensao_indicador
            i_dim_inv = DimensaoIndicador(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                dim=0,
                nome="Ind Dim Inválida",
                tipo="qualitativo",
            )
            ind_ids.append(i_dim_inv.id)
            self.db.add(i_dim_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            i_ok = DimensaoIndicador(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                dim=4,
                nome="Ind Qualitativo 1E7",
                tipo="qualitativo",
                marco_ano_avaliacao="ano_2_intermediario",
                situacao_atual_qualitativa="Em implantação",
                meta_intermediaria_texto="50% dos PPGs atendidos",
                meta_final_texto="100% institucionalizado",
            )
            ind_ids.append(i_ok.id)
            self.db.add(i_ok)
            self.db.commit()

            # tipo_relatorio inválido em relatorios_prestacao_contas
            r_inv = RelatorioPrestacaoContas(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                tipo_relatorio="TIPO_INEXISTENTE",
            )
            rel_ids.append(r_inv.id)
            self.db.add(r_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            r_anual = RelatorioPrestacaoContas(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                tipo_relatorio="PRESTACAO_CONTAS_ANUAL",
                ano_referencia=2026,
            )
            r_final = RelatorioPrestacaoContas(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                tipo_relatorio="PRESTACAO_CONTAS_FINAL",
                ano_referencia=2030,
            )
            rel_ids.extend([r_anual.id, r_final.id])
            self.db.add_all([r_anual, r_final])
            self.db.commit()

            salvos_rel = (
                self.db.query(RelatorioPrestacaoContas)
                .filter(RelatorioPrestacaoContas.id.in_([r_anual.id, r_final.id]))
                .count()
            )
            self.assertEqual(salvos_rel, 2)
        finally:
            self.db.rollback()
            if ind_ids:
                self.db.query(DimensaoIndicador).filter(DimensaoIndicador.id.in_(ind_ids)).delete(
                    synchronize_session=False
                )
            if rel_ids:
                self.db.query(RelatorioPrestacaoContas).filter(
                    RelatorioPrestacaoContas.id.in_(rel_ids)
                ).delete(synchronize_session=False)
            self.db.commit()

    # ── 1.E.8 (SEG-004 / FIN-009) ──────────────────────────────────────

    def test_1e8_propriedade_intelectual_processo_e_view_cobertura(self):
        """Verifica 9 colunas em propriedade_intelectual, painel_config.numero_processo_capes e vw_cobertura_beneficiarios_ies."""
        cols_pi = self._colunas_tabela("propriedade_intelectual")
        novas_9 = {
            "valor_custo_deposito",
            "valor_custo_manutencao",
            "fonte_custeio",
            "percentual_participacao_criadores",
            "norma_interna_referencia",
            "valor_ganho_economico",
            "registrado_lattes",
            "data_comunicacao_licenciamento",
            "possui_credito_capes",
        }
        self.assertTrue(novas_9.issubset(cols_pi))
        self.assertIn("numero_processo_capes", self._colunas_tabela("painel_config"))
        self.assertTrue(self._view_existe("vw_cobertura_beneficiarios_ies"))

        pi_ids: list[uuid.UUID] = []
        bolsa_ids: list[uuid.UUID] = []
        painel = self.db.query(PainelConfig).filter(PainelConfig.rede_id == self.rede_id).first()
        orig_proc = painel.numero_processo_capes if painel else None
        tema_cov = f"TEMA_COV_{uuid.uuid4().hex[:8]}"

        try:
            # tipo inválido em propriedade_intelectual
            pi_tipo_inv = PropriedadeIntelectual(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                titulo="PI Inválida",
                tipo="tipo_invalido",
            )
            pi_ids.append(pi_tipo_inv.id)
            self.db.add(pi_tipo_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # status inválido em propriedade_intelectual
            pi_status_inv = PropriedadeIntelectual(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                titulo="PI Status Inválido",
                tipo="patente_invencao",
                status="arquivado",
            )
            pi_ids.append(pi_status_inv.id)
            self.db.add(pi_status_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            pi_ok = PropriedadeIntelectual(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                titulo="Patente Válida 1E8",
                tipo="patente_invencao",
                status="licenciado",
                valor_custo_deposito=Decimal("1500.00"),
                valor_custo_manutencao=Decimal("800.00"),
                fonte_custeio="AUXPE",
                percentual_participacao_criadores=Decimal("33.33"),
                norma_interna_referencia="Resolução CONSUNI 12/2025",
                valor_ganho_economico=Decimal("25000.00"),
                registrado_lattes=True,
                data_comunicacao_licenciamento=date(2026, 6, 1),
                possui_credito_capes=True,
            )
            pi_ids.append(pi_ok.id)
            self.db.add(pi_ok)
            self.db.commit()

            if painel is not None:
                painel.numero_processo_capes = "23038.001234/2026-01"
                self.db.commit()
                self.db.refresh(painel)
                self.assertEqual(painel.numero_processo_capes, "23038.001234/2026-01")

            b_cov = BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                tema_id=tema_cov,
                modalidade="POS_DOUTORADO_BRASIL",
                tipo_fluxo="IN",
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            bolsa_ids.append(b_cov.id)
            self.db.add(b_cov)
            self.db.commit()

            cov = self.db.execute(
                text(
                    """
                    SELECT bolsas, missoes
                    FROM vw_cobertura_beneficiarios_ies
                    WHERE rede_id = :rede_id
                      AND instituicao_id = 'UFG'
                      AND tema_id = :tema_id
                    """
                ),
                {"rede_id": self.rede_id, "tema_id": tema_cov},
            ).fetchone()
            self.assertIsNotNone(cov)
            self.assertEqual(cov[0], 1)
            self.assertEqual(cov[1], 0)
        finally:
            self.db.rollback()
            if painel is not None:
                painel_rest = (
                    self.db.query(PainelConfig).filter(PainelConfig.rede_id == self.rede_id).first()
                )
                if painel_rest is not None:
                    painel_rest.numero_processo_capes = orig_proc
            if pi_ids:
                self.db.query(PropriedadeIntelectual).filter(
                    PropriedadeIntelectual.id.in_(pi_ids)
                ).delete(synchronize_session=False)
            if bolsa_ids:
                self.db.query(BolsaMobilidade).filter(BolsaMobilidade.id.in_(bolsa_ids)).delete(
                    synchronize_session=False
                )
            self.db.commit()

    # ── 1.E.9 (Complementos e Catálogos) ───────────────────────────────

    def test_1e9_termos_eventos_visibilidade_acolhimento_e_catalogos(self):
        """Verifica termos, eventos_iah, visibilidade_internacional, acolhimento_iah, blocos e catálogos."""
        self.assertTrue(
            {"assinatura_dirigente_maximo", "assinatura_pro_reitor"}.issubset(
                self._colunas_tabela("termos")
            )
        )
        self.assertIn("is_seminario_anual_rede", self._colunas_tabela("eventos_iah"))
        self.assertIn("categoria_participante", self._colunas_tabela("visibilidade_internacional"))
        self.assertIn("qtd_atendidos_internacional", self._colunas_tabela("acolhimento_iah"))

        termo_ids: list[uuid.UUID] = []
        evento_ids: list[uuid.UUID] = []
        vis_ids: list[uuid.UUID] = []
        acol_ids: list[uuid.UUID] = []
        bloco_ies = f"UFG_1E9_{uuid.uuid4().hex[:6]}"
        tema_nome = f"TEMA_1E9_{uuid.uuid4().hex[:6]}"
        tema_criado = False
        bloco_criado = False

        try:
            # Termos: tipo inválido e coerência inválida
            t_tipo_inv = TermoOutorga(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                tipo="termo_invalido",
                parte_tipo="ies",
            )
            termo_ids.append(t_tipo_inv.id)
            self.db.add(t_tipo_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            t_coer_inv = TermoOutorga(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                tipo="adesao_coordenadora",
                parte_tipo="projeto",
            )
            termo_ids.append(t_coer_inv.id)
            self.db.add(t_coer_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            t_ok = TermoOutorga(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                tipo="adesao_coordenadora",
                parte_tipo="ies",
                assinatura_dirigente_maximo=True,
                assinatura_pro_reitor=True,
            )
            termo_ids.append(t_ok.id)
            self.db.add(t_ok)
            self.db.commit()

            # EventoIaH.is_seminario_anual_rede
            ev_ok = EventoIaH(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                titulo="Seminário Anual da Rede",
                tipo_evento="seminario",
                data_realizacao=date(2026, 8, 20),
                descricao="Seminário anual obrigatório",
                is_seminario_anual_rede=True,
            )
            evento_ids.append(ev_ok.id)
            self.db.add(ev_ok)
            self.db.commit()

            # VisibilidadeInternacional.categoria_participante
            v_inv = VisibilidadeInternacional(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                tipo_registro="evento_exterior",
                titulo="Congresso Inválido",
                categoria_participante="visitante_aleatorio",
            )
            vis_ids.append(v_inv.id)
            self.db.add(v_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            v_ok = VisibilidadeInternacional(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                tipo_registro="evento_exterior",
                titulo="Congresso Gestor",
                categoria_participante="gestor",
            )
            vis_ids.append(v_ok.id)
            self.db.add(v_ok)
            self.db.commit()

            # AcolhimentoIah.qtd_atendidos_internacional
            a_inv = AcolhimentoIah(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                ies="UFG",
                qtd_atendidos=5,
                qtd_atendidos_internacional=10,
            )
            acol_ids.append(a_inv.id)
            self.db.add(a_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            a_ok = AcolhimentoIah(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                ies="UFG",
                qtd_atendidos=10,
                qtd_atendidos_internacional=4,
            )
            acol_ids.append(a_ok.id)
            self.db.add(a_ok)
            self.db.commit()

            # DiagnosticoBlocoStatus
            bloco = DiagnosticoBlocoStatus(
                rede_id=self.rede_id,
                ies=bloco_ies,
                bloco="BLOCO_MOBILIDADE",
                nao_possui=False,
                concluido=True,
            )
            self.db.add(bloco)
            self.db.commit()
            bloco_criado = True

            # Catálogos populados
            self.assertGreaterEqual(self.db.query(CatalogoPoliticaPublica).count(), 1)
            self.assertEqual(self.db.query(CatalogoGrandeAreaCapes).count(), 9)

            # Tema ck_tema_ods
            tema_inv = Tema(
                rede_id=self.rede_id,
                nome=f"{tema_nome}_INV",
                ods=[18],
            )
            self.db.add(tema_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            tema_ok = Tema(
                rede_id=self.rede_id,
                nome=tema_nome,
                ods=[4, 17],
            )
            self.db.add(tema_ok)
            self.db.commit()
            tema_criado = True
        finally:
            self.db.rollback()
            if termo_ids:
                self.db.query(TermoOutorga).filter(TermoOutorga.id.in_(termo_ids)).delete(
                    synchronize_session=False
                )
            if evento_ids:
                self.db.query(EventoIaH).filter(EventoIaH.id.in_(evento_ids)).delete(
                    synchronize_session=False
                )
            if vis_ids:
                self.db.query(VisibilidadeInternacional).filter(
                    VisibilidadeInternacional.id.in_(vis_ids)
                ).delete(synchronize_session=False)
            if acol_ids:
                self.db.query(AcolhimentoIah).filter(AcolhimentoIah.id.in_(acol_ids)).delete(
                    synchronize_session=False
                )
            if bloco_criado:
                self.db.query(DiagnosticoBlocoStatus).filter(
                    DiagnosticoBlocoStatus.rede_id == self.rede_id,
                    DiagnosticoBlocoStatus.ies == bloco_ies,
                    DiagnosticoBlocoStatus.bloco == "BLOCO_MOBILIDADE",
                ).delete(synchronize_session=False)
            if tema_criado:
                self.db.query(Tema).filter(
                    Tema.rede_id == self.rede_id,
                    Tema.nome == tema_nome,
                ).delete(synchronize_session=False)
            self.db.commit()


if __name__ == "__main__":
    unittest.main()
