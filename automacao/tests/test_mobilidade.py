# -*- coding: utf-8 -*-
"""
test_mobilidade.py — Testes unitários e de integração para a Dimensão 5: Mobilidade (IN/OUT).
Valida Diagnóstico de Mobilidade Agregado (2017-2024), travas de duração por modalidade de bolsa
e regras estritas de missões de trabalho internacionais (7 a 20 dias e nível de alocação exclusivo).
"""

import unittest
from datetime import date
from pydantic import ValidationError
from automacao.core.database import SessionLocal
from automacao.models import DiagnosticoMobilidade, BolsaMobilidade, MissaoTrabalho
from automacao.schemas.mobilidade import (
    DiagnosticoMobilidadeCreate,
    BolsaMobilidadeCreate,
    MissaoTrabalhoCreate,
)
from automacao.services import mobilidade_service


class TestMobilidadeInOut(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = SessionLocal()
        cls.rede_id = "demo"

    @classmethod
    def tearDownClass(cls):
        cls.db.close()

    def setUp(self):
        # Limpa dados de teste
        self.db.query(DiagnosticoMobilidade).filter(DiagnosticoMobilidade.rede_id == self.rede_id).delete()
        self.db.query(BolsaMobilidade).filter(BolsaMobilidade.rede_id == self.rede_id).delete()
        self.db.query(MissaoTrabalho).filter(MissaoTrabalho.rede_id == self.rede_id).delete()
        self.db.commit()

    # ── 1. Diagnóstico de Mobilidade Agregado ──────────────────────────────────

    def test_diagnostico_mobilidade_agregado_sucesso(self):
        """Valida que o diagnóstico armazena contagens agregadas sem exigir dados nominais."""
        d1 = mobilidade_service.criar_diagnostico(
            self.db, self.rede_id,
            DiagnosticoMobilidadeCreate(
                instituicao_id="UFG",
                continente="EUROPA",
                tipo_fluxo="OUT",
                modalidade="Doutorado Sanduíche",
                qtd_bolsas=12,
                ano_referencia=2022,
            )
        )
        self.assertEqual(d1.continente, "EUROPA")
        self.assertEqual(d1.tipo_fluxo, "OUT")
        self.assertEqual(d1.qtd_bolsas, 12)

        d2 = mobilidade_service.criar_diagnostico(
            self.db, self.rede_id,
            DiagnosticoMobilidadeCreate(
                instituicao_id="UFG",
                continente="América do Norte",  # Normalização automática
                tipo_fluxo="Entrada",           # Normalização automática
                modalidade="Professor Visitante",
                qtd_bolsas=4,
                ano_referencia=2023,
            )
        )
        self.assertEqual(d2.continente, "AMERICA_NORTE")
        self.assertEqual(d2.tipo_fluxo, "IN")

        resumo = mobilidade_service.obter_resumo_diagnostico(self.db, self.rede_id)
        self.assertEqual(resumo.total_bolsas, 16)
        self.assertEqual(resumo.total_out, 12)
        self.assertEqual(resumo.total_in, 4)
        self.assertEqual(resumo.por_continente["EUROPA"], 12)
        self.assertEqual(resumo.por_continente["AMERICA_NORTE"], 4)

    def test_diagnostico_mobilidade_validacao_continente_e_fluxo(self):
        """Bloqueia continentes e fluxos inválidos."""
        with self.assertRaises(ValidationError):
            DiagnosticoMobilidadeCreate(
                instituicao_id="UFG",
                continente="CONTINENTE_INEXISTENTE",
                tipo_fluxo="OUT",
                modalidade="Doutorado Sanduíche",
                qtd_bolsas=5,
            )

        with self.assertRaises(ValidationError):
            DiagnosticoMobilidadeCreate(
                instituicao_id="UFG",
                continente="EUROPA",
                tipo_fluxo="TRANSITO_INVALIDO",
                modalidade="Doutorado Sanduíche",
                qtd_bolsas=5,
            )

    # ── 2. Execução de Mobilidade (Bolsas Futuras) - Limites de Duração ────────

    def test_bolsa_doutorado_sanduiche_duracao(self):
        """Valida que Doutorado Sanduíche exige entre 4 e 9 meses."""
        # Válido: 6 meses
        b = BolsaMobilidadeCreate(
            instituicao_id="UFG",
            modalidade="DOUTORADO_SANDUÍCHE",
            duracao_meses=6.0,
            tipo_fluxo="OUT",
        )
        self.assertEqual(b.modalidade, "DOUTORADO_SANDUICHE")

        # Inválido: 3 meses (< 4)
        with self.assertRaises(ValidationError) as ctx:
            BolsaMobilidadeCreate(
                instituicao_id="UFG",
                modalidade="Doutorado Sanduíche",
                duracao_meses=3.0,
                tipo_fluxo="OUT",
            )
        self.assertIn("entre 4 e 9 meses", str(ctx.exception))

        # Inválido: 10 meses (> 9)
        with self.assertRaises(ValidationError) as ctx:
            BolsaMobilidadeCreate(
                instituicao_id="UFG",
                modalidade="Doutorado Sanduíche",
                duracao_meses=10.0,
                tipo_fluxo="OUT",
            )
        self.assertIn("entre 4 e 9 meses", str(ctx.exception))

    def test_bolsa_professor_visitante_out_duracao(self):
        """Valida que Professor Visitante OUT (Sênior/Júnior) exige entre 2 e 10 meses."""
        # Válido: 5 meses
        b = BolsaMobilidadeCreate(
            instituicao_id="UFG",
            modalidade="Professor Visitante no Exterior (Sênior)",
            duracao_meses=5.0,
            tipo_fluxo="OUT",
        )
        self.assertEqual(b.modalidade, "PROFESSOR_VISITANTE_OUT")

        # Inválido: 1 mês (< 2)
        with self.assertRaises(ValidationError):
            BolsaMobilidadeCreate(
                instituicao_id="UFG",
                modalidade="PROFESSOR_VISITANTE_OUT",
                duracao_meses=1.0,
                tipo_fluxo="OUT",
            )

        # Inválido: 11 meses (> 10)
        with self.assertRaises(ValidationError):
            BolsaMobilidadeCreate(
                instituicao_id="UFG",
                modalidade="PROFESSOR_VISITANTE_OUT",
                duracao_meses=11.0,
                tipo_fluxo="OUT",
            )

    def test_bolsa_capacitacao_curta_duracao(self):
        """Valida que Capacitação Curta exige de 15 dias a 3 meses."""
        # Válido: 2 meses
        b1 = BolsaMobilidadeCreate(
            instituicao_id="UFG",
            modalidade="Capacitação",
            duracao_meses=2.0,
            tipo_fluxo="OUT",
        )
        self.assertEqual(b1.modalidade, "CAPACITACAO_CURTA")

        # Válido: 45 dias
        b2 = BolsaMobilidadeCreate(
            instituicao_id="UFG",
            modalidade="CAPACITACAO_CURTA",
            duracao_dias=45,
            tipo_fluxo="OUT",
        )
        self.assertEqual(b2.duracao_dias, 45)

        # Inválido: 4 meses (> 3 meses)
        with self.assertRaises(ValidationError):
            BolsaMobilidadeCreate(
                instituicao_id="UFG",
                modalidade="CAPACITACAO_CURTA",
                duracao_meses=4.0,
                tipo_fluxo="OUT",
            )

        # Inválido: 10 dias (< 15 dias)
        with self.assertRaises(ValidationError):
            BolsaMobilidadeCreate(
                instituicao_id="UFG",
                modalidade="CAPACITACAO_CURTA",
                duracao_dias=10,
                tipo_fluxo="OUT",
            )

    def test_bolsa_professor_visitante_in_duracao(self):
        """Valida que Professor Visitante IN aceita até 12 meses."""
        # Válido: 10 meses
        b = BolsaMobilidadeCreate(
            instituicao_id="UFG",
            modalidade="Professor Visitante no Brasil",
            duracao_meses=10.0,
            tipo_fluxo="IN",
        )
        self.assertEqual(b.modalidade, "PROFESSOR_VISITANTE_IN")

        # Inválido: 13 meses (> 12)
        with self.assertRaises(ValidationError):
            BolsaMobilidadeCreate(
                instituicao_id="UFG",
                modalidade="PROFESSOR_VISITANTE_IN",
                duracao_meses=13.0,
                tipo_fluxo="IN",
            )

    def test_bolsa_jovem_talento_e_posdoc_duracao(self):
        """Valida que Jovem Talento e Pós-Doc IN exigem no mínimo 6 meses."""
        # Válido: 8 meses
        b = BolsaMobilidadeCreate(
            instituicao_id="UFG",
            modalidade="Jovem Talento",
            duracao_meses=8.0,
            tipo_fluxo="IN",
        )
        self.assertEqual(b.modalidade, "JOVEM_TALENTO")

        # Inválido: 5 meses (< 6)
        with self.assertRaises(ValidationError):
            BolsaMobilidadeCreate(
                instituicao_id="UFG",
                modalidade="Pós-Doc IN",
                duracao_meses=5.0,
                tipo_fluxo="IN",
            )

    # ── 3. Missões de Trabalho Internacionais ─────────────────────────────────

    def test_missao_trabalho_duracao_e_nivel_sucesso(self):
        """Valida missão com duração de 7 a 20 dias e nível exclusivo de alocação."""
        # Válida no nível tema
        m1 = casa_service = mobilidade_service.criar_missao(
            self.db, self.rede_id,
            MissaoTrabalhoCreate(
                titulo="Missão de Prospecção Internacional de Parcerias",
                pais_destino="Alemanha",
                duracao_dias=12,
                auxilio_deslocamento=True,
                seguro_viagem=True,
                tema_id="Tema-Transição-Energética",
            )
        )
        self.assertEqual(m1.duracao_dias, 12)
        self.assertTrue(m1.auxilio_deslocamento)
        self.assertTrue(m1.seguro_viagem)
        self.assertEqual(m1.nivel_alocacao, "tema")

        # Válida no nível projeto
        m2 = mobilidade_service.criar_missao(
            self.db, self.rede_id,
            MissaoTrabalhoCreate(
                titulo="Missão Técnica de Experimentos Laboratoriais",
                pais_destino="França",
                duracao_dias=7,  # limite inferior
                auxilio_deslocamento=False,
                seguro_viagem=True,
                projeto_id="PROJ-01",
            )
        )
        self.assertEqual(m2.duracao_dias, 7)
        self.assertEqual(m2.nivel_alocacao, "projeto")

        # Válida no nível institucional (Comitê Gestor)
        m3 = mobilidade_service.criar_missao(
            self.db, self.rede_id,
            MissaoTrabalhoCreate(
                titulo="Missão Institucional do Comitê Gestor",
                pais_destino="Reino Unido",
                duracao_dias=20,  # limite superior
                auxilio_deslocamento=True,
                seguro_viagem=True,
                instituicao_id="UFG",
            )
        )
        self.assertEqual(m3.duracao_dias, 20)
        self.assertEqual(m3.nivel_alocacao, "instituicao")

    def test_missao_trabalho_duracao_invalida(self):
        """Bloqueia missões internacionais com duração inferior a 7 ou superior a 20 dias."""
        # Inválido: 5 dias (< 7)
        with self.assertRaises(ValidationError) as ctx:
            MissaoTrabalhoCreate(
                titulo="Missão Curta Demais",
                pais_destino="Portugal",
                duracao_dias=5,
                tema_id="TEMA-01",
            )
        self.assertIn("entre 7 e 20 dias", str(ctx.exception))

        # Inválido: 22 dias (> 20)
        with self.assertRaises(ValidationError) as ctx:
            MissaoTrabalhoCreate(
                titulo="Missão Longa Demais",
                pais_destino="Portugal",
                duracao_dias=22,
                tema_id="TEMA-01",
            )
        self.assertIn("entre 7 e 20 dias", str(ctx.exception))

    def test_missao_trabalho_nivel_exclusivo_invalido(self):
        """Bloqueia missões sem nível de alocação ou com mais de um nível preenchido."""
        # Inválido: Nenhum nível
        with self.assertRaises(ValidationError):
            MissaoTrabalhoCreate(
                titulo="Missão Sem Nível",
                pais_destino="Espanha",
                duracao_dias=10,
            )

        # Inválido: Dois níveis simultâneos
        with self.assertRaises(ValidationError):
            MissaoTrabalhoCreate(
                titulo="Missão Com Dois Níveis",
                pais_destino="Espanha",
                duracao_dias=10,
                tema_id="TEMA-01",
                projeto_id="PROJ-01",
            )


if __name__ == "__main__":
    unittest.main()
