# -*- coding: utf-8 -*-
"""
test_onda1_1d_bolsas_mobilidade.py — Testes de verificação e integridade
da Onda 1.D (passos 1.D.1 a 1.D.4):
  - 1.D.1 (BOL-001): domínios de modalidade e pareamento modalidade x tipo_fluxo em bolsas_mobilidade.
  - 1.D.2 (BOL-002): limites de duração (meses/dias) por modalidade em bolsas_mobilidade.
  - 1.D.3 (BOL-003/005/SEG-003): 19 novas colunas, fracionamento PVB, duração acumulada <= 36 e status.
  - 1.D.4 (BOL-004): 10 novas colunas em missoes_trabalho, fluxo IN/OUT, Portaria 132 e vedação de dupla diária.
"""

import unittest
import uuid
from datetime import date
from decimal import Decimal

from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.core.database import SessionLocal
from app.models import BolsaMobilidade, MissaoTrabalho


class TestOnda1DBolsasMobilidade(unittest.TestCase):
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

    # ── 1.D.1 (BOL-001) ────────────────────────────────────────────────

    def test_1d1_bolsas_modalidade_e_fluxo(self):
        """Verifica ck_bolsas_modalidade e ck_bolsas_modalidade_fluxo em bolsas_mobilidade."""
        ids_criados: list[uuid.UUID] = []
        try:
            # Modalidade inválida deve violar ck_bolsas_modalidade
            b_mod_inv = BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="MODALIDADE_INVALIDA",
                tipo_fluxo="OUT",
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            ids_criados.append(b_mod_inv.id)
            self.db.add(b_mod_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # POS_DOUTORADO_BRASIL com OUT deve violar ck_bolsas_modalidade_fluxo
            b_in_err = BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="POS_DOUTORADO_BRASIL",
                tipo_fluxo="OUT",
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            ids_criados.append(b_in_err.id)
            self.db.add(b_in_err)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # DOUTORADO_SANDUICHE_EXTERIOR com IN deve violar ck_bolsas_modalidade_fluxo
            b_out_err = BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                tipo_fluxo="IN",
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            ids_criados.append(b_out_err.id)
            self.db.add(b_out_err)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Pares válidos devem persistir
            b_in_ok = BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="POS_DOUTORADO_BRASIL",
                tipo_fluxo="IN",
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            b_out_ok = BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                tipo_fluxo="OUT",
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            ids_criados.extend([b_in_ok.id, b_out_ok.id])
            self.db.add_all([b_in_ok, b_out_ok])
            self.db.commit()

            salvo_in = (
                self.db.query(BolsaMobilidade).filter(BolsaMobilidade.id == b_in_ok.id).first()
            )
            salvo_out = (
                self.db.query(BolsaMobilidade).filter(BolsaMobilidade.id == b_out_ok.id).first()
            )
            self.assertIsNotNone(salvo_in)
            self.assertEqual(salvo_in.tipo_fluxo, "IN")
            self.assertIsNotNone(salvo_out)
            self.assertEqual(salvo_out.tipo_fluxo, "OUT")
        finally:
            self.db.rollback()
            if ids_criados:
                self.db.query(BolsaMobilidade).filter(BolsaMobilidade.id.in_(ids_criados)).delete(
                    synchronize_session=False
                )
                self.db.commit()

    # ── 1.D.2 (BOL-002) ────────────────────────────────────────────────

    def test_1d2_bolsas_duracao_por_modalidade(self):
        """Verifica ck_bolsas_duracao_modalidade para faixas válidas e inválidas por modalidade."""
        ids_criados: list[uuid.UUID] = []
        try:
            # DOUTORADO_SANDUICHE_EXTERIOR com 12 meses (faixa válida: 4 a 9) deve falhar
            b_dse_12 = BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                tipo_fluxo="OUT",
                duracao_meses=12,
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            ids_criados.append(b_dse_12.id)
            self.db.add(b_dse_12)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # DOUTORADO_SANDUICHE_EXTERIOR com 3 meses deve falhar
            b_dse_3 = BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                tipo_fluxo="OUT",
                duracao_meses=3,
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            ids_criados.append(b_dse_3.id)
            self.db.add(b_dse_3)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # CAPACITACAO_CURTA_DURACAO com 100 dias (faixa válida: 15 a 90) deve falhar
            b_cap_100 = BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="CAPACITACAO_CURTA_DURACAO",
                tipo_fluxo="OUT",
                duracao_dias=100,
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            ids_criados.append(b_cap_100.id)
            self.db.add(b_cap_100)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # CAPACITACAO_CURTA_DURACAO com 10 dias deve falhar
            b_cap_10 = BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="CAPACITACAO_CURTA_DURACAO",
                tipo_fluxo="OUT",
                duracao_dias=10,
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            ids_criados.append(b_cap_10.id)
            self.db.add(b_cap_10)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Faixas válidas devem persistir
            validas = [
                BolsaMobilidade(
                    id=uuid.uuid4(),
                    rede_id=self.rede_id,
                    instituicao_id="UFG",
                    modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                    tipo_fluxo="OUT",
                    duracao_meses=6,
                    origem_registro="MANUAL_EXTERNO",
                    ano=2026,
                ),
                BolsaMobilidade(
                    id=uuid.uuid4(),
                    rede_id=self.rede_id,
                    instituicao_id="UFG",
                    modalidade="CAPACITACAO_CURTA_DURACAO",
                    tipo_fluxo="OUT",
                    duracao_dias=30,
                    origem_registro="MANUAL_EXTERNO",
                    ano=2026,
                ),
                BolsaMobilidade(
                    id=uuid.uuid4(),
                    rede_id=self.rede_id,
                    instituicao_id="UFG",
                    modalidade="PROFESSOR_VISITANTE_BRASIL",
                    tipo_fluxo="IN",
                    duracao_meses=Decimal("0.5"),
                    origem_registro="MANUAL_EXTERNO",
                    ano=2026,
                ),
                BolsaMobilidade(
                    id=uuid.uuid4(),
                    rede_id=self.rede_id,
                    instituicao_id="UFG",
                    modalidade="POS_DOUTORADO_BRASIL",
                    tipo_fluxo="IN",
                    duracao_meses=12,
                    origem_registro="MANUAL_EXTERNO",
                    ano=2026,
                ),
            ]
            ids_criados.extend(b.id for b in validas)
            self.db.add_all(validas)
            self.db.commit()

            qtd_salvas = (
                self.db.query(BolsaMobilidade)
                .filter(BolsaMobilidade.id.in_([b.id for b in validas]))
                .count()
            )
            self.assertEqual(qtd_salvas, 4)
        finally:
            self.db.rollback()
            if ids_criados:
                self.db.query(BolsaMobilidade).filter(BolsaMobilidade.id.in_(ids_criados)).delete(
                    synchronize_session=False
                )
                self.db.commit()

    # ── 1.D.3 (BOL-003 / BOL-005 / SEG-003) ────────────────────────────

    def test_1d3_bolsas_beneficios_fracionamento_intersticio_e_status(self):
        """Verifica as 19 novas colunas, fracionamento PVB, duração acumulada <= 36 e status."""
        colunas = self._colunas_tabela("bolsas_mobilidade")
        novas_19 = {
            "valor_mensalidade",
            "valor_auxilio_deslocamento",
            "valor_auxilio_instalacao",
            "valor_seguro_saude",
            "valor_adicional_localidade",
            "is_cidade_alto_custo",
            "moeda",
            "taxa_conversao",
            "valor_total_concessao",
            "qtd_periodos_fracionamento",
            "duracao_acumulada_meses",
            "bolsa_origem_id",
            "data_retorno_brasil",
            "intersticio_inicio",
            "intersticio_fim",
            "declaracao_nao_acumulacao",
            "data_suspensao",
            "data_retomada",
            "motivo_suspensao",
        }
        self.assertTrue(
            novas_19.issubset(colunas),
            f"Colunas ausentes em bolsas_mobilidade: {novas_19 - colunas}",
        )

        ids_criados: list[uuid.UUID] = []
        try:
            # qtd_periodos_fracionamento=2 para não-PVB deve violar ck_bolsas_fracionamento_pvb
            b_frac_inv = BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                tipo_fluxo="OUT",
                qtd_periodos_fracionamento=2,
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            ids_criados.append(b_frac_inv.id)
            self.db.add(b_frac_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # qtd_periodos_fracionamento=4 para PVB deve violar ck_bolsas_fracionamento_range
            b_frac_range_inv = BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="PROFESSOR_VISITANTE_BRASIL",
                tipo_fluxo="IN",
                qtd_periodos_fracionamento=4,
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            ids_criados.append(b_frac_range_inv.id)
            self.db.add(b_frac_range_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # duracao_acumulada_meses > 36 deve violar ck_bolsas_duracao_acumulada_36
            b_acum_inv = BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="POS_DOUTORADO_BRASIL",
                tipo_fluxo="IN",
                duracao_acumulada_meses=Decimal("36.5"),
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            ids_criados.append(b_acum_inv.id)
            self.db.add(b_acum_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # status inválido deve violar ck_bolsas_status
            b_status_inv = BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="POS_DOUTORADO_BRASIL",
                tipo_fluxo="IN",
                status="status_invalido",
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            ids_criados.append(b_status_inv.id)
            self.db.add(b_status_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Bolsa origem válida com status 'suspensa_licenca_parental' e benefícios completos
            b_origem = BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="PROFESSOR_VISITANTE_BRASIL",
                tipo_fluxo="IN",
                duracao_meses=6,
                status="suspensa_licenca_parental",
                valor_mensalidade=Decimal("6500.00"),
                valor_auxilio_deslocamento=Decimal("3000.00"),
                valor_auxilio_instalacao=Decimal("2000.00"),
                valor_seguro_saude=Decimal("1200.00"),
                valor_adicional_localidade=Decimal("500.00"),
                is_cidade_alto_custo=True,
                moeda="BRL",
                taxa_conversao=Decimal("1.0000"),
                valor_total_concessao=Decimal("45700.00"),
                qtd_periodos_fracionamento=2,
                duracao_acumulada_meses=Decimal("12.0"),
                declaracao_nao_acumulacao=True,
                data_suspensao=date(2026, 6, 1),
                data_retomada=date(2026, 10, 1),
                motivo_suspensao="licenca_parental",
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            ids_criados.append(b_origem.id)
            self.db.add(b_origem)
            self.db.commit()

            # Bolsa filha com status 'em_intersticio' e bolsa_origem_id válido
            b_intersticio = BolsaMobilidade(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="POS_DOUTORADO_BRASIL",
                tipo_fluxo="IN",
                duracao_meses=12,
                status="em_intersticio",
                bolsa_origem_id=b_origem.id,
                data_retorno_brasil=date(2027, 1, 15),
                intersticio_inicio=date(2027, 1, 16),
                intersticio_fim=date(2029, 1, 16),
                duracao_acumulada_meses=Decimal("36.0"),
                origem_registro="MANUAL_EXTERNO",
                ano=2027,
            )
            ids_criados.append(b_intersticio.id)
            self.db.add(b_intersticio)
            self.db.commit()
            self.db.expire_all()

            salva_orig = (
                self.db.query(BolsaMobilidade).filter(BolsaMobilidade.id == b_origem.id).first()
            )
            salva_inter = (
                self.db.query(BolsaMobilidade)
                .filter(BolsaMobilidade.id == b_intersticio.id)
                .first()
            )
            self.assertEqual(salva_orig.status, "suspensa_licenca_parental")
            self.assertEqual(salva_orig.qtd_periodos_fracionamento, 2)
            self.assertEqual(salva_inter.status, "em_intersticio")
            self.assertEqual(salva_inter.bolsa_origem_id, b_origem.id)
        finally:
            self.db.rollback()
            # Remover em ordem reversa para respeitar FK bolsa_origem_id
            for bid in reversed(ids_criados):
                self.db.query(BolsaMobilidade).filter(BolsaMobilidade.id == bid).delete(
                    synchronize_session=False
                )
            if ids_criados:
                self.db.commit()

    # ── 1.D.4 (BOL-004) ────────────────────────────────────────────────

    def test_1d4_missoes_in_out_portaria_132_e_diarias(self):
        """Verifica as 10 novas colunas em missoes_trabalho, fluxo IN/OUT, Portaria 132 e vedação de dupla diária."""
        colunas = self._colunas_tabela("missoes_trabalho")
        novas_10 = {
            "tipo_fluxo",
            "pais_origem",
            "grupo_pais_portaria_132",
            "valor_diaria_unitario",
            "moeda_diaria",
            "qtd_diarias",
            "diarias_equivalentes_auxpe",
            "fonte_recurso",
            "recebe_diaria_outra_fonte",
            "membro_comite_id",
        }
        self.assertTrue(
            novas_10.issubset(colunas),
            f"Colunas ausentes em missoes_trabalho: {novas_10 - colunas}",
        )
        self.assertEqual(
            self._coluna_nullable("missoes_trabalho", "pais_destino"),
            "YES",
            "missoes_trabalho.pais_destino deve aceitar NULL para missões IN",
        )

        ids_criados: list[uuid.UUID] = []
        try:
            # Missão IN com pais_destino=None e pais_origem='França' deve persistir
            m_in_ok = MissaoTrabalho(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                titulo="Missão IN França",
                tipo_fluxo="IN",
                pais_destino=None,
                pais_origem="França",
                duracao_dias=10,
                instituicao_id="UFG",
                grupo_pais_portaria_132="C",
                valor_diaria_unitario=Decimal("320.00"),
                moeda_diaria="EUR",
                qtd_diarias=Decimal("10.0"),
                diarias_equivalentes_auxpe=Decimal("8.5"),
                fonte_recurso="capes",
                recebe_diaria_outra_fonte=False,
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            ids_criados.append(m_in_ok.id)
            self.db.add(m_in_ok)
            self.db.commit()

            # Missão OUT com pais_destino='Brasil' deve violar ck_missoes_fluxo_pais
            m_out_brasil = MissaoTrabalho(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                titulo="Missão OUT Brasil Inválida",
                tipo_fluxo="OUT",
                pais_destino="Brasil",
                duracao_dias=10,
                instituicao_id="UFG",
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            ids_criados.append(m_out_brasil.id)
            self.db.add(m_out_brasil)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Missão com recebe_diaria_outra_fonte=True deve violar ck_missoes_sem_diaria_outra_fonte
            m_dupla_diaria = MissaoTrabalho(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                titulo="Missão Dupla Diária Inválida",
                tipo_fluxo="OUT",
                pais_destino="Alemanha",
                duracao_dias=10,
                instituicao_id="UFG",
                recebe_diaria_outra_fonte=True,
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            ids_criados.append(m_dupla_diaria.id)
            self.db.add(m_dupla_diaria)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # grupo_pais_portaria_132 fora de A/B/C/D deve violar ck_missoes_grupo_portaria_132
            m_grupo_inv = MissaoTrabalho(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                titulo="Missão Grupo E Inválida",
                tipo_fluxo="OUT",
                pais_destino="Alemanha",
                duracao_dias=10,
                instituicao_id="UFG",
                grupo_pais_portaria_132="E",
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            ids_criados.append(m_grupo_inv.id)
            self.db.add(m_grupo_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Grupos A, B, C, D válidos devem persistir
            for grupo in ("A", "B", "C", "D"):
                m_grp = MissaoTrabalho(
                    id=uuid.uuid4(),
                    rede_id=self.rede_id,
                    titulo=f"Missão Grupo {grupo}",
                    tipo_fluxo="OUT",
                    pais_destino="Portugal",
                    duracao_dias=8,
                    instituicao_id="UFG",
                    grupo_pais_portaria_132=grupo,
                    origem_registro="MANUAL_EXTERNO",
                    ano=2026,
                )
                ids_criados.append(m_grp.id)
                self.db.add(m_grp)
            self.db.commit()

            salva_in = self.db.query(MissaoTrabalho).filter(MissaoTrabalho.id == m_in_ok.id).first()
            self.assertIsNotNone(salva_in)
            self.assertIsNone(salva_in.pais_destino)
            self.assertEqual(salva_in.pais_origem, "França")
            self.assertEqual(salva_in.diarias_equivalentes_auxpe, Decimal("8.5"))
        finally:
            self.db.rollback()
            if ids_criados:
                self.db.query(MissaoTrabalho).filter(MissaoTrabalho.id.in_(ids_criados)).delete(
                    synchronize_session=False
                )
                self.db.commit()
