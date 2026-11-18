# -*- coding: utf-8 -*-
"""
test_onda1_1c_financeiro.py — Testes de verificação e integridade
da Onda 1.C (passos 1.C.1 a 1.C.9):
  - 1.C.1 (FIN-002): rede_parametros_orcamentarios, ck_rede_param_porte_200, ck_rede_param_reducao_30.
  - 1.C.2 (FIN-004): catalogo_subrubrica_auxpe (26 itens), FK despesas.subrubrica_codigo e justificativa_necessidade.
  - 1.C.3 (FIN-005): catalogo_vedacao (19 itens), despesa_vedacao_checklist (PK/FK) e NOT NULL declaracao_ausencia_parentesco.
  - 1.C.4 (FIN-008): devolucoes (CHECK valor > 0) e orcamento.devolvido.
  - 1.C.5 (FIN-001/003/020): domínios de tipo_despesa, rubrica, natureza_despesa e instrumento_repasse.
  - 1.C.6 (FIN-006): Cartão BB, limites saque/TED e colunas favorecido_*.
  - 1.C.7 (FIN-010): exercícios 2026-2030 / 2026-2029, remanejamento/autorização e DEPRECATED em orcamento.ano_exercicio.
  - 1.C.8 (FIN-012): contrapartidas (8 códigos I..VIII, status, obrigatoria e DEPRECATED em contrapartidas.tipo).
  - 1.C.9 (FIN-011): faps (6 colunas ACT, ck_faps_status) e catalogo_item_fomento_fap (4 itens).
"""

import unittest
import uuid
from datetime import date
from decimal import Decimal

from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.core.database import SessionLocal
from app.models import (
    BolsaMobilidade,
    CatalogoItemFomentoFap,
    CatalogoSubrubricaAuxpe,
    CatalogoVedacao,
    Contrapartida,
    DespesaRede,
    DespesaVedacaoChecklist,
    Devolucao,
    Fap,
    MissaoTrabalho,
    Orcamento,
    PainelConfig,
    RedeParametrosOrcamentarios,
    RepasseRecurso,
)


class TestOnda1CFinanceiro(unittest.TestCase):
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

    def _comentario_coluna(self, tabela: str, coluna: str) -> str | None:
        return self.db.execute(
            text(
                """
                SELECT col_description(
                    ('public.' || :tabela)::regclass,
                    attnum
                )
                FROM pg_attribute
                WHERE attrelid = ('public.' || :tabela)::regclass
                  AND attname = :coluna
                  AND NOT attisdropped
                """
            ),
            {"tabela": tabela, "coluna": coluna},
        ).scalar()

    # ── 1.C.1 (FIN-002) ────────────────────────────────────────────────

    def test_1c1_rede_parametros_orcamentarios(self):
        """Verifica tabela rede_parametros_orcamentarios, ck_rede_param_porte_200 e ck_rede_param_reducao_30."""
        colunas = self._colunas_tabela("rede_parametros_orcamentarios")
        esperadas = {
            "rede_id",
            "qtd_ies",
            "porte_agregado_ppgs",
            "porte_agregado_limitado",
            "teto_anual",
            "teto_total_4_anos",
            "valor_solicitado",
            "valor_aprovado",
            "percentual_reducao",
            "data_readequacao",
            "arquivo_readequacao_id",
            "criado_em",
            "atualizado_em",
        }
        self.assertTrue(
            esperadas.issubset(colunas),
            f"Colunas ausentes em rede_parametros_orcamentarios: {esperadas - colunas}",
        )

        sufixo = uuid.uuid4().hex[:8]
        rede_tmp = f"rede_1c1_{sufixo}"
        try:
            self.db.add(PainelConfig(rede_id=rede_tmp))
            self.db.commit()

            # porte_agregado_limitado > 200 deve violar ck_rede_param_porte_200
            param_porte_inv = RedeParametrosOrcamentarios(
                rede_id=rede_tmp,
                qtd_ies=5,
                porte_agregado_ppgs=230,
                porte_agregado_limitado=201,
                teto_anual=Decimal("500000.00"),
                teto_total_4_anos=Decimal("2000000.00"),
            )
            self.db.add(param_porte_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # percentual_reducao > 30 deve violar ck_rede_param_reducao_30
            param_red_inv = RedeParametrosOrcamentarios(
                rede_id=rede_tmp,
                qtd_ies=5,
                porte_agregado_ppgs=200,
                porte_agregado_limitado=200,
                teto_anual=Decimal("500000.00"),
                teto_total_4_anos=Decimal("2000000.00"),
                percentual_reducao=Decimal("30.01"),
            )
            self.db.add(param_red_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Registro válido nos limites (porte=200, reducao=30.00) deve persistir
            param_ok = RedeParametrosOrcamentarios(
                rede_id=rede_tmp,
                qtd_ies=5,
                porte_agregado_ppgs=220,
                porte_agregado_limitado=200,
                teto_anual=Decimal("500000.00"),
                teto_total_4_anos=Decimal("2000000.00"),
                valor_solicitado=Decimal("2000000.00"),
                valor_aprovado=Decimal("1400000.00"),
                percentual_reducao=Decimal("30.00"),
                data_readequacao=date(2026, 3, 15),
            )
            self.db.add(param_ok)
            self.db.commit()
            self.db.expire_all()

            salvo = (
                self.db.query(RedeParametrosOrcamentarios)
                .filter(RedeParametrosOrcamentarios.rede_id == rede_tmp)
                .first()
            )
            self.assertIsNotNone(salvo)
            self.assertEqual(salvo.porte_agregado_limitado, 200)
            self.assertEqual(salvo.percentual_reducao, Decimal("30.00"))
        finally:
            self.db.rollback()
            self.db.query(RedeParametrosOrcamentarios).filter(
                RedeParametrosOrcamentarios.rede_id == rede_tmp
            ).delete(synchronize_session=False)
            self.db.query(PainelConfig).filter(PainelConfig.rede_id == rede_tmp).delete(
                synchronize_session=False
            )
            self.db.commit()

    # ── 1.C.2 (FIN-004) ────────────────────────────────────────────────

    def test_1c2_catalogo_subrubrica_auxpe(self):
        """Verifica 26 itens em catalogo_subrubrica_auxpe e FK despesas.subrubrica_codigo + justificativa_necessidade."""
        cat_cols = self._colunas_tabela("catalogo_subrubrica_auxpe")
        self.assertTrue(
            {
                "codigo",
                "categoria",
                "descricao",
                "exige_justificativa",
                "base_normativa",
                "ativo",
            }.issubset(cat_cols),
            f"Colunas ausentes em catalogo_subrubrica_auxpe: {cat_cols}",
        )
        qtd = self.db.query(CatalogoSubrubricaAuxpe).count()
        self.assertEqual(
            qtd, 26, f"Esperados 26 itens em catalogo_subrubrica_auxpe, encontrados {qtd}"
        )

        desp_cols = self._colunas_tabela("despesas")
        self.assertTrue(
            {"subrubrica_codigo", "justificativa_necessidade"}.issubset(desp_cols),
            "Colunas subrubrica_codigo / justificativa_necessidade ausentes em despesas.",
        )

        repasse_id = uuid.uuid4()
        desp_ok_id = uuid.uuid4()
        desp_inv_id = uuid.uuid4()
        try:
            self.db.add(
                RepasseRecurso(
                    id=repasse_id,
                    rede_id=self.rede_id,
                    ies="UFG",
                    tipo_instrumento="auxpe",
                    ano=2026,
                )
            )
            self.db.commit()

            # Subrubrica válida deve persistir
            desp_ok = DespesaRede(
                id=desp_ok_id,
                rede_id=self.rede_id,
                repasse_id=repasse_id,
                exercicio=2026,
                valor=Decimal("500.00"),
                subrubrica_codigo="PJ_APOIO_TECNICO",
                justificativa_necessidade="Contratação de apoio técnico para plataforma da rede.",
            )
            self.db.add(desp_ok)
            self.db.commit()

            # Subrubrica inexistente deve violar FK
            desp_inv = DespesaRede(
                id=desp_inv_id,
                rede_id=self.rede_id,
                repasse_id=repasse_id,
                exercicio=2026,
                valor=Decimal("500.00"),
                subrubrica_codigo="SUBRUBRICA_INEXISTENTE",
            )
            self.db.add(desp_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()
        finally:
            self.db.rollback()
            self.db.query(DespesaRede).filter(DespesaRede.id.in_([desp_ok_id, desp_inv_id])).delete(
                synchronize_session=False
            )
            self.db.query(RepasseRecurso).filter(RepasseRecurso.id == repasse_id).delete(
                synchronize_session=False
            )
            self.db.commit()

    # ── 1.C.3 (FIN-005) ────────────────────────────────────────────────

    def test_1c3_catalogo_vedacao_checklist_e_parentesco(self):
        """Verifica 19 itens em catalogo_vedacao, PK/FK em despesa_vedacao_checklist e NOT NULL declaracao_ausencia_parentesco."""
        qtd_ved = self.db.query(CatalogoVedacao).count()
        self.assertEqual(
            qtd_ved, 19, f"Esperados 19 itens em catalogo_vedacao, encontrados {qtd_ved}"
        )

        obrig = {
            row.codigo
            for row in self.db.query(CatalogoVedacao)
            .filter(CatalogoVedacao.contrapartida_obrigatoria.is_(True))
            .all()
        }
        self.assertTrue(
            {"VED_08", "VED_12", "VED_13"}.issubset(obrig),
            f"VED_08, VED_12, VED_13 devem ter contrapartida_obrigatoria=true; encontradas: {obrig}",
        )

        chk_cols = self._colunas_tabela("despesa_vedacao_checklist")
        self.assertTrue(
            {
                "despesa_id",
                "vedacao_codigo",
                "verificado",
                "verificado_por",
                "verificado_em",
            }.issubset(chk_cols)
        )

        for tabela in ("despesas", "bolsas_mobilidade", "missoes_trabalho"):
            self.assertEqual(
                self._coluna_nullable(tabela, "declaracao_ausencia_parentesco"),
                "NO",
                f"{tabela}.declaracao_ausencia_parentesco deve ser NOT NULL",
            )

        repasse_id = uuid.uuid4()
        despesa_id = uuid.uuid4()
        bolsa_id = uuid.uuid4()
        missao_id = uuid.uuid4()
        try:
            self.db.add(
                RepasseRecurso(
                    id=repasse_id,
                    rede_id=self.rede_id,
                    ies="UFG",
                    tipo_instrumento="auxpe",
                    ano=2026,
                )
            )
            self.db.commit()

            desp = DespesaRede(
                id=despesa_id,
                rede_id=self.rede_id,
                repasse_id=repasse_id,
                exercicio=2026,
                valor=Decimal("300.00"),
                declaracao_ausencia_parentesco=True,
            )
            self.db.add(desp)
            self.db.commit()

            # Checklist válido
            chk = DespesaVedacaoChecklist(
                despesa_id=despesa_id,
                vedacao_codigo="VED_01",
                verificado=True,
                verificado_por="verificador@ufg.br",
            )
            self.db.add(chk)
            self.db.commit()

            # Duplicata de PK (despesa_id, vedacao_codigo) deve falhar
            chk_dup = DespesaVedacaoChecklist(
                despesa_id=despesa_id,
                vedacao_codigo="VED_01",
                verificado=False,
            )
            self.db.add(chk_dup)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Código de vedação inexistente deve violar FK
            chk_fk_inv = DespesaVedacaoChecklist(
                despesa_id=despesa_id,
                vedacao_codigo="VED_999",
                verificado=True,
            )
            self.db.add(chk_fk_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # NOT NULL em bolsas_mobilidade e missoes_trabalho (valor default e rejeição de NULL)
            bolsa = BolsaMobilidade(
                id=bolsa_id,
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="DOUTORADO_SANDUICHE",
                tipo_fluxo="OUT",
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            self.db.add(bolsa)
            self.db.commit()
            self.db.refresh(bolsa)
            self.assertIs(bolsa.declaracao_ausencia_parentesco, False)

            missao = MissaoTrabalho(
                id=missao_id,
                rede_id=self.rede_id,
                titulo="Missão Teste 1C3",
                pais_destino="Portugal",
                duracao_dias=10,
                instituicao_id="UFG",
                origem_registro="MANUAL_EXTERNO",
                ano=2026,
            )
            self.db.add(missao)
            self.db.commit()
            self.db.refresh(missao)
            self.assertIs(missao.declaracao_ausencia_parentesco, False)

            # Tentar gravar NULL em declaracao_ausencia_parentesco deve falhar
            with self.assertRaises(IntegrityError):
                self.db.execute(
                    text(
                        "UPDATE despesas SET declaracao_ausencia_parentesco = NULL WHERE id = :id"
                    ),
                    {"id": despesa_id},
                )
                self.db.commit()
            self.db.rollback()
        finally:
            self.db.rollback()
            self.db.query(DespesaVedacaoChecklist).filter(
                DespesaVedacaoChecklist.despesa_id == despesa_id
            ).delete(synchronize_session=False)
            self.db.query(DespesaRede).filter(DespesaRede.id == despesa_id).delete(
                synchronize_session=False
            )
            self.db.query(RepasseRecurso).filter(RepasseRecurso.id == repasse_id).delete(
                synchronize_session=False
            )
            self.db.query(BolsaMobilidade).filter(BolsaMobilidade.id == bolsa_id).delete(
                synchronize_session=False
            )
            self.db.query(MissaoTrabalho).filter(MissaoTrabalho.id == missao_id).delete(
                synchronize_session=False
            )
            self.db.commit()

    # ── 1.C.4 (FIN-008) ────────────────────────────────────────────────

    def test_1c4_devolucoes_e_orcamento_devolvido(self):
        """Verifica tabela devolucoes, CHECK valor > 0 e coluna orcamento.devolvido."""
        dev_cols = self._colunas_tabela("devolucoes")
        esperadas = {
            "id",
            "rede_id",
            "relatorio_id",
            "orcamento_id",
            "ies",
            "tema_id",
            "exercicio",
            "valor",
            "motivo",
            "numero_gru",
            "data_devolucao",
            "comprovante_arquivo_id",
            "criado_em",
            "atualizado_em",
        }
        self.assertTrue(
            esperadas.issubset(dev_cols),
            f"Colunas ausentes em devolucoes: {esperadas - dev_cols}",
        )
        self.assertIn("devolvido", self._colunas_tabela("orcamento"))

        sufixo = uuid.uuid4().hex[:8]
        orc_id = f"orc_1c4_{sufixo}"
        dev_ok_id = uuid.uuid4()
        dev_inv_id = uuid.uuid4()
        try:
            orc = Orcamento(
                id=orc_id,
                rede_id=self.rede_id,
                instituicao_id="UFG",
                exercicio=2026,
                natureza_despesa="custeio",
                instrumento_repasse="auxpe",
                devolvido=Decimal("150.00"),
            )
            self.db.add(orc)
            self.db.commit()

            # valor <= 0 deve violar CHECK (valor > 0)
            dev_zero = Devolucao(
                id=dev_inv_id,
                rede_id=self.rede_id,
                orcamento_id=orc_id,
                ies="UFG",
                exercicio=2026,
                valor=Decimal("0.00"),
                motivo="Teste valor inválido",
                data_devolucao=date(2026, 12, 10),
            )
            self.db.add(dev_zero)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # valor > 0 deve persistir
            dev_ok = Devolucao(
                id=dev_ok_id,
                rede_id=self.rede_id,
                orcamento_id=orc_id,
                ies="UFG",
                exercicio=2026,
                valor=Decimal("250.50"),
                motivo="Saldo não utilizado",
                numero_gru="GRU-2026-001",
                data_devolucao=date(2026, 12, 15),
            )
            self.db.add(dev_ok)
            self.db.commit()
            self.db.expire_all()

            salvo = self.db.query(Devolucao).filter(Devolucao.id == dev_ok_id).first()
            self.assertIsNotNone(salvo)
            self.assertEqual(salvo.valor, Decimal("250.50"))
        finally:
            self.db.rollback()
            self.db.query(Devolucao).filter(Devolucao.id.in_([dev_ok_id, dev_inv_id])).delete(
                synchronize_session=False
            )
            self.db.query(Orcamento).filter(Orcamento.id == orc_id).delete(
                synchronize_session=False
            )
            self.db.commit()

    # ── 1.C.5 (FIN-001 / FIN-003 / FIN-020) ────────────────────────────

    def test_1c5_dominios_rubrica_natureza_tipo_instrumento(self):
        """Verifica domínios ck_despesas_tipo, ck_despesas_rubrica, ck_orcamento_natureza, ck_orcamento_instrumento e ck_repasses_instrumento."""
        sufixo = uuid.uuid4().hex[:8]
        repasse_id = uuid.uuid4()
        repasse_inv_id = uuid.uuid4()
        desp_ids = [uuid.uuid4() for _ in range(3)]
        orc_ids = [f"orc_1c5_{sufixo}_{i}" for i in range(3)]
        try:
            # 1) ck_repasses_instrumento rejeita inválido e aceita válido
            rep_inv = RepasseRecurso(
                id=repasse_inv_id,
                rede_id=self.rede_id,
                ies="UFG",
                tipo_instrumento="instrumento_invalido",
                ano=2026,
            )
            self.db.add(rep_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            rep_ok = RepasseRecurso(
                id=repasse_id,
                rede_id=self.rede_id,
                ies="UFG",
                tipo_instrumento="convenio_transfere_gov",
                ano=2026,
            )
            self.db.add(rep_ok)
            self.db.commit()

            # 2) ck_despesas_tipo rejeita 'capital'
            self.db.add(
                DespesaRede(
                    id=desp_ids[0],
                    rede_id=self.rede_id,
                    repasse_id=repasse_id,
                    exercicio=2026,
                    tipo_despesa="capital",
                    valor=Decimal("100.00"),
                )
            )
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # 3) ck_despesas_rubrica rejeita 'bolsas'
            self.db.add(
                DespesaRede(
                    id=desp_ids[1],
                    rede_id=self.rede_id,
                    repasse_id=repasse_id,
                    exercicio=2026,
                    tipo_despesa="custeio",
                    rubrica="bolsas",
                    valor=Decimal("100.00"),
                )
            )
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # 4) ck_despesas_rubrica aceita 'acoes_institucionais'
            self.db.add(
                DespesaRede(
                    id=desp_ids[2],
                    rede_id=self.rede_id,
                    repasse_id=repasse_id,
                    exercicio=2026,
                    tipo_despesa="custeio",
                    rubrica="acoes_institucionais",
                    valor=Decimal("100.00"),
                )
            )
            self.db.commit()

            # 5) ck_orcamento_natureza rejeita 'capital'
            self.db.add(
                Orcamento(
                    id=orc_ids[0],
                    rede_id=self.rede_id,
                    instituicao_id="UFG",
                    exercicio=2026,
                    natureza_despesa="capital",
                    instrumento_repasse="auxpe",
                )
            )
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # 6) ck_orcamento_instrumento rejeita inválido
            self.db.add(
                Orcamento(
                    id=orc_ids[1],
                    rede_id=self.rede_id,
                    instituicao_id="UFG",
                    exercicio=2026,
                    natureza_despesa="custeio",
                    instrumento_repasse="instrumento_invalido",
                )
            )
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # 7) ck_orcamento_natureza + ck_orcamento_instrumento válidos
            self.db.add(
                Orcamento(
                    id=orc_ids[2],
                    rede_id=self.rede_id,
                    instituicao_id="UFG",
                    exercicio=2026,
                    natureza_despesa="custeio",
                    instrumento_repasse="ted_simec",
                )
            )
            self.db.commit()
        finally:
            self.db.rollback()
            self.db.query(DespesaRede).filter(DespesaRede.id.in_(desp_ids)).delete(
                synchronize_session=False
            )
            self.db.query(RepasseRecurso).filter(
                RepasseRecurso.id.in_([repasse_id, repasse_inv_id])
            ).delete(synchronize_session=False)
            self.db.query(Orcamento).filter(Orcamento.id.in_(orc_ids)).delete(
                synchronize_session=False
            )
            self.db.commit()

    # ── 1.C.6 (FIN-006) ────────────────────────────────────────────────

    def test_1c6_cartao_bb_limites_e_favorecido(self):
        """Verifica ck_despesas_meio_pagamento, ck_despesas_saque_limite, ck_despesas_ted_limite e favorecido_*."""
        desp_cols = self._colunas_tabela("despesas")
        self.assertTrue(
            {"favorecido_documento", "favorecido_nome", "favorecido_tipo_documento"}.issubset(
                desp_cols
            ),
            "Colunas favorecido_* ausentes em despesas.",
        )

        repasse_id = uuid.uuid4()
        desp_ids = [uuid.uuid4() for _ in range(6)]
        try:
            self.db.add(
                RepasseRecurso(
                    id=repasse_id,
                    rede_id=self.rede_id,
                    ies="UFG",
                    tipo_instrumento="auxpe",
                    ano=2026,
                )
            )
            self.db.commit()

            # Meio de pagamento inválido deve violar ck_despesas_meio_pagamento
            self.db.add(
                DespesaRede(
                    id=desp_ids[0],
                    rede_id=self.rede_id,
                    repasse_id=repasse_id,
                    exercicio=2026,
                    meio_pagamento_auxpe="PIX_INVALIDO",
                    valor=Decimal("100.00"),
                )
            )
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # SAQUE_TAA_BB > 1000 deve violar ck_despesas_saque_limite
            self.db.add(
                DespesaRede(
                    id=desp_ids[1],
                    rede_id=self.rede_id,
                    repasse_id=repasse_id,
                    exercicio=2026,
                    meio_pagamento_auxpe="SAQUE_TAA_BB",
                    valor=Decimal("1000.01"),
                )
            )
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # SAQUE_TAA_BB == 1000.00 deve persistir
            self.db.add(
                DespesaRede(
                    id=desp_ids[2],
                    rede_id=self.rede_id,
                    repasse_id=repasse_id,
                    exercicio=2026,
                    meio_pagamento_auxpe="SAQUE_TAA_BB",
                    valor=Decimal("1000.00"),
                )
            )
            self.db.commit()

            # TED_TAA_BB > 20000 deve violar ck_despesas_ted_limite
            self.db.add(
                DespesaRede(
                    id=desp_ids[3],
                    rede_id=self.rede_id,
                    repasse_id=repasse_id,
                    exercicio=2026,
                    meio_pagamento_auxpe="TED_TAA_BB",
                    valor=Decimal("20000.01"),
                )
            )
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # BOLETO_GRU_TAA > 20000 deve violar ck_despesas_ted_limite
            self.db.add(
                DespesaRede(
                    id=desp_ids[4],
                    rede_id=self.rede_id,
                    repasse_id=repasse_id,
                    exercicio=2026,
                    meio_pagamento_auxpe="BOLETO_GRU_TAA",
                    valor=Decimal("20000.01"),
                )
            )
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # TED_TAA_BB == 20000.00 com favorecido_* deve persistir
            self.db.add(
                DespesaRede(
                    id=desp_ids[5],
                    rede_id=self.rede_id,
                    repasse_id=repasse_id,
                    exercicio=2026,
                    meio_pagamento_auxpe="TED_TAA_BB",
                    valor=Decimal("20000.00"),
                    favorecido_documento="12345678000199",
                    favorecido_nome="Empresa Teste LTDA",
                    favorecido_tipo_documento="CNPJ",
                )
            )
            self.db.commit()
        finally:
            self.db.rollback()
            self.db.query(DespesaRede).filter(DespesaRede.id.in_(desp_ids)).delete(
                synchronize_session=False
            )
            self.db.query(RepasseRecurso).filter(RepasseRecurso.id == repasse_id).delete(
                synchronize_session=False
            )
            self.db.commit()

    # ── 1.C.7 (FIN-010) ────────────────────────────────────────────────

    def test_1c7_exercicios_e_remanejamento(self):
        """Verifica CHECKs 2026-2030/2026-2029, ck_orcamento_remanejamento_autorizacao e DEPRECATED em orcamento.ano_exercicio."""
        orc_cols = self._colunas_tabela("orcamento")
        self.assertTrue(
            {
                "autorizacao_previa_capes_numero",
                "autorizacao_previa_capes_data",
                "arquivo_autorizacao_id",
                "permitir_remanejamento",
            }.issubset(orc_cols)
        )

        comentario = self._comentario_coluna("orcamento", "ano_exercicio")
        self.assertIsNotNone(
            comentario, "orcamento.ano_exercicio deve possuir comentário DEPRECATED."
        )
        self.assertIn("DEPRECATED", comentario)

        sufixo = uuid.uuid4().hex[:8]
        orc_inv_rem_id = f"orc_1c7_inv_{sufixo}"
        orc_ok_rem_id = f"orc_1c7_ok_{sufixo}"
        orc_inv_ano_id = f"orc_1c7_ano_{sufixo}"
        repasse_ok_id = uuid.uuid4()
        repasse_inv_id = uuid.uuid4()
        desp_inv_id = uuid.uuid4()
        contra_inv_id = uuid.uuid4()
        fap_inv_id = uuid.uuid4()
        bolsa_inv_id = uuid.uuid4()
        missao_inv_id = uuid.uuid4()
        try:
            # Remanejamento sem autorização deve violar ck_orcamento_remanejamento_autorizacao
            self.db.add(
                Orcamento(
                    id=orc_inv_rem_id,
                    rede_id=self.rede_id,
                    instituicao_id="UFG",
                    exercicio=2026,
                    permitir_remanejamento=True,
                    autorizacao_previa_capes_numero=None,
                )
            )
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Remanejamento com autorização deve persistir
            self.db.add(
                Orcamento(
                    id=orc_ok_rem_id,
                    rede_id=self.rede_id,
                    instituicao_id="UFG",
                    exercicio=2026,
                    permitir_remanejamento=True,
                    autorizacao_previa_capes_numero="OFICIO-CAPES-2026-01",
                    autorizacao_previa_capes_data=date(2026, 4, 1),
                )
            )
            self.db.commit()

            # Exercício fora de 2026-2030 em orcamento
            self.db.add(
                Orcamento(
                    id=orc_inv_ano_id,
                    rede_id=self.rede_id,
                    instituicao_id="UFG",
                    exercicio=2025,
                )
            )
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Repasse fora de 2026-2029 (2030 deve falhar)
            self.db.add(
                RepasseRecurso(
                    id=repasse_inv_id,
                    rede_id=self.rede_id,
                    ies="UFG",
                    ano=2030,
                )
            )
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Repasse válido para testar despesas
            self.db.add(
                RepasseRecurso(
                    id=repasse_ok_id,
                    rede_id=self.rede_id,
                    ies="UFG",
                    ano=2029,
                )
            )
            self.db.commit()

            # Despesa fora de 2026-2030
            self.db.add(
                DespesaRede(
                    id=desp_inv_id,
                    rede_id=self.rede_id,
                    repasse_id=repasse_ok_id,
                    exercicio=2031,
                    valor=Decimal("10.00"),
                )
            )
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Contrapartida fora de 2026-2030
            self.db.add(
                Contrapartida(
                    id=contra_inv_id,
                    rede_id=self.rede_id,
                    ies="UFG",
                    tipo="I_ATIVIDADES_LETIVAS_INT",
                    codigo_contrapartida="I_ATIVIDADES_LETIVAS_INT",
                    descricao="Teste",
                    exercicio=2025,
                    status="ofertada",
                )
            )
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # FAP fora de 2026-2030
            self.db.add(
                Fap(
                    id=fap_inv_id,
                    rede_id=self.rede_id,
                    fap="FAPEG",
                    ies_beneficiaria="UFG",
                    exercicio=2031,
                    status="vigente",
                )
            )
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # BolsaMobilidade fora de 2026-2030
            self.db.add(
                BolsaMobilidade(
                    id=bolsa_inv_id,
                    rede_id=self.rede_id,
                    instituicao_id="UFG",
                    modalidade="DOUTORADO_SANDUICHE",
                    tipo_fluxo="OUT",
                    origem_registro="MANUAL_EXTERNO",
                    ano=2025,
                )
            )
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # MissaoTrabalho fora de 2026-2030
            self.db.add(
                MissaoTrabalho(
                    id=missao_inv_id,
                    rede_id=self.rede_id,
                    titulo="Missão Ano Inválido",
                    pais_destino="Espanha",
                    duracao_dias=10,
                    instituicao_id="UFG",
                    origem_registro="MANUAL_EXTERNO",
                    ano=2031,
                )
            )
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()
        finally:
            self.db.rollback()
            self.db.query(DespesaRede).filter(DespesaRede.id == desp_inv_id).delete(
                synchronize_session=False
            )
            self.db.query(RepasseRecurso).filter(
                RepasseRecurso.id.in_([repasse_ok_id, repasse_inv_id])
            ).delete(synchronize_session=False)
            self.db.query(Orcamento).filter(
                Orcamento.id.in_([orc_inv_rem_id, orc_ok_rem_id, orc_inv_ano_id])
            ).delete(synchronize_session=False)
            self.db.query(Contrapartida).filter(Contrapartida.id == contra_inv_id).delete(
                synchronize_session=False
            )
            self.db.query(Fap).filter(Fap.id == fap_inv_id).delete(synchronize_session=False)
            self.db.query(BolsaMobilidade).filter(BolsaMobilidade.id == bolsa_inv_id).delete(
                synchronize_session=False
            )
            self.db.query(MissaoTrabalho).filter(MissaoTrabalho.id == missao_inv_id).delete(
                synchronize_session=False
            )
            self.db.commit()

    # ── 1.C.8 (FIN-012) ────────────────────────────────────────────────

    def test_1c8_contrapartidas_obrigatorias_e_status(self):
        """Verifica ck_contrapartidas_codigo (8 códigos I..VIII), ck_contrapartidas_status, obrigatoria e DEPRECATED em tipo."""
        self.assertIn("obrigatoria", self._colunas_tabela("contrapartidas"))

        comentario = self._comentario_coluna("contrapartidas", "tipo")
        self.assertIsNotNone(comentario, "contrapartidas.tipo deve possuir comentário DEPRECATED.")
        self.assertIn("DEPRECATED", comentario)

        codigos_validos = [
            "I_ATIVIDADES_LETIVAS_INT",
            "II_PAGINAS_PPG_IDIOMAS",
            "III_TREINAMENTO_CAPACITACAO",
            "IV_ACOLHIMENTO_VISITANTES",
            "V_COMPARTILHAMENTO_IDIOMAS",
            "VI_MANUTENCAO_INSTITUCIONAL",
            "VII_ASSINATURAS_ANUIDADES",
            "VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS",
        ]
        ids_criados: list[uuid.UUID] = []
        try:
            # Código inválido deve violar ck_contrapartidas_codigo
            id_cod_inv = uuid.uuid4()
            ids_criados.append(id_cod_inv)
            self.db.add(
                Contrapartida(
                    id=id_cod_inv,
                    rede_id=self.rede_id,
                    ies="UFG",
                    tipo="IX_INVALIDO",
                    codigo_contrapartida="IX_INVALIDO",
                    descricao="Código inválido",
                    exercicio=2026,
                    status="ofertada",
                )
            )
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Status inválido deve violar ck_contrapartidas_status
            id_st_inv = uuid.uuid4()
            ids_criados.append(id_st_inv)
            self.db.add(
                Contrapartida(
                    id=id_st_inv,
                    rede_id=self.rede_id,
                    ies="UFG",
                    tipo="VI_MANUTENCAO_INSTITUCIONAL",
                    codigo_contrapartida="VI_MANUTENCAO_INSTITUCIONAL",
                    descricao="Status inválido",
                    exercicio=2026,
                    status="status_invalido",
                )
            )
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Todos os 8 códigos válidos (incluindo VI, VII, VIII) devem persistir
            for idx, codigo in enumerate(codigos_validos):
                cid = uuid.uuid4()
                ids_criados.append(cid)
                self.db.add(
                    Contrapartida(
                        id=cid,
                        rede_id=self.rede_id,
                        ies="UFG",
                        tipo=codigo,
                        codigo_contrapartida=codigo,
                        descricao=f"Contrapartida {codigo}",
                        exercicio=2026,
                        status="cumprida" if idx % 2 == 0 else "ofertada",
                        obrigatoria=codigo.startswith(("VI_", "VII_", "VIII_")),
                    )
                )
            self.db.commit()
        finally:
            self.db.rollback()
            if ids_criados:
                self.db.query(Contrapartida).filter(Contrapartida.id.in_(ids_criados)).delete(
                    synchronize_session=False
                )
                self.db.commit()

    # ── 1.C.9 (FIN-011) ────────────────────────────────────────────────

    def test_1c9_faps_act_e_catalogo_fomento(self):
        """Verifica 6 colunas ACT em faps, ck_faps_status e 4 itens em catalogo_item_fomento_fap."""
        faps_cols = self._colunas_tabela("faps")
        esperadas_act = {
            "numero_act",
            "data_assinatura_act",
            "vigencia_act_inicio",
            "vigencia_act_fim",
            "arquivo_act_id",
            "arquivo_plano_trabalho_id",
        }
        self.assertTrue(
            esperadas_act.issubset(faps_cols),
            f"Colunas ACT ausentes em faps: {esperadas_act - faps_cols}",
        )

        cat_cols = self._colunas_tabela("catalogo_item_fomento_fap")
        self.assertTrue({"codigo", "descricao", "base_normativa"}.issubset(cat_cols))
        itens = {row.codigo for row in self.db.query(CatalogoItemFomentoFap).all()}
        self.assertEqual(
            itens,
            {
                "MOBILIDADE_NACIONAL",
                "SEMINARIOS_INTERNOS_REDE",
                "BOLSAS_APOIO_ADMINISTRATIVO",
                "OUTROS",
            },
        )

        fap_ok_id = uuid.uuid4()
        fap_inv_id = uuid.uuid4()
        try:
            # Status inválido deve violar ck_faps_status
            self.db.add(
                Fap(
                    id=fap_inv_id,
                    rede_id=self.rede_id,
                    fap="FAPEG",
                    ies_beneficiaria="UFG",
                    exercicio=2026,
                    status="cancelado",
                )
            )
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Registro válido com colunas ACT
            self.db.add(
                Fap(
                    id=fap_ok_id,
                    rede_id=self.rede_id,
                    fap="FAPEG",
                    ies_beneficiaria="UFG",
                    itens_fomentados=["MOBILIDADE_NACIONAL", "OUTROS"],
                    exercicio=2026,
                    status="negociacao",
                    numero_act="ACT-FAPEG-2026-01",
                    data_assinatura_act=date(2026, 2, 10),
                    vigencia_act_inicio=date(2026, 2, 10),
                    vigencia_act_fim=date(2029, 12, 31),
                )
            )
            self.db.commit()
            self.db.expire_all()

            salvo = self.db.query(Fap).filter(Fap.id == fap_ok_id).first()
            self.assertIsNotNone(salvo)
            self.assertEqual(salvo.numero_act, "ACT-FAPEG-2026-01")
        finally:
            self.db.rollback()
            self.db.query(Fap).filter(Fap.id.in_([fap_ok_id, fap_inv_id])).delete(
                synchronize_session=False
            )
            self.db.commit()


if __name__ == "__main__":
    unittest.main()
