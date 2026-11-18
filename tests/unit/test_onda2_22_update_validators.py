# -*- coding: utf-8 -*-
"""Testes unitários para os validadores dos schemas *Update do Passo 2.2 (BOL-002 / R1)."""

from datetime import date

import pytest
from pydantic import ValidationError

from app.schemas.governanca import (
    MarcoGovernancaUpdate,
    StatusEntregaEnum,
    TipoMarcoEnum,
)
from app.schemas.mobilidade import BolsaMobilidadeUpdate, MissaoTrabalhoUpdate
from app.schemas.orcamento import OrcamentoUpdate
from app.schemas.planejamento import PlanoAcaoUpdate


# ── 1. BolsaMobilidadeUpdate ─────────────────────────────────────────────────


class TestBolsaMobilidadeUpdate:
    def test_rejeita_doutorado_sanduiche_com_24_meses(self):
        with pytest.raises(ValidationError):
            BolsaMobilidadeUpdate(modalidade="DOUTORADO_SANDUICHE", duracao_meses=24)

    def test_rejeita_doutorado_sanduiche_abaixo_do_minimo(self):
        with pytest.raises(ValidationError):
            BolsaMobilidadeUpdate(modalidade="DOUTORADO_SANDUICHE", duracao_meses=2)

    def test_rejeita_capacitacao_curta_com_100_dias(self):
        with pytest.raises(ValidationError):
            BolsaMobilidadeUpdate(modalidade="CAPACITACAO_CURTA", duracao_dias=100)

    def test_rejeita_capacitacao_curta_com_5_meses(self):
        with pytest.raises(ValidationError):
            BolsaMobilidadeUpdate(modalidade="CAPACITACAO_CURTA", duracao_meses=5.0)

    def test_rejeita_professor_visitante_out_acima_de_10_meses(self):
        with pytest.raises(ValidationError):
            BolsaMobilidadeUpdate(modalidade="PROFESSOR_VISITANTE_OUT", duracao_meses=12)

    def test_aceita_atualizacao_parcial_sem_modalidade(self):
        upd = BolsaMobilidadeUpdate(status="concedida", valor_mensal=4500.0)
        assert upd.status == "concedida"
        assert upd.valor_mensal == 4500.0

    def test_aceita_duracao_sem_modalidade_em_update_parcial(self):
        upd = BolsaMobilidadeUpdate(duracao_meses=24)
        assert upd.duracao_meses == 24

    def test_aceita_modalidade_com_duracao_valida(self):
        upd = BolsaMobilidadeUpdate(modalidade="DOUTORADO_SANDUICHE", duracao_meses=6)
        assert upd.modalidade == "DOUTORADO_SANDUICHE"
        assert upd.duracao_meses == 6

        upd_curta = BolsaMobilidadeUpdate(modalidade="CAPACITACAO_CURTA", duracao_dias=30)
        assert upd_curta.modalidade == "CAPACITACAO_CURTA"
        assert upd_curta.duracao_dias == 30


# ── 2. MissaoTrabalhoUpdate ──────────────────────────────────────────────────


class TestMissaoTrabalhoUpdate:
    @pytest.mark.parametrize("dias", [0, 6, 21, 30])
    def test_rejeita_duracao_fora_da_faixa_7_a_20(self, dias: int):
        with pytest.raises(ValidationError):
            MissaoTrabalhoUpdate(duracao_dias=dias)

    def test_computa_diarias_equivalentes_auxpe(self):
        upd = MissaoTrabalhoUpdate(duracao_dias=10)
        assert upd.duracao_dias == 10
        assert upd.diarias_equivalentes_auxpe == 9.0

    def test_rejeita_valor_total_inferior_a_soma_dos_componentes(self):
        with pytest.raises(ValidationError):
            MissaoTrabalhoUpdate(
                valor_passagens=3000.0,
                valor_diarias=2000.0,
                valor_seguro=500.0,
                valor_total=4000.0,
            )

    def test_aceita_valor_total_igual_ou_superior_a_soma(self):
        upd = MissaoTrabalhoUpdate(
            valor_passagens=3000.0,
            valor_diarias=2000.0,
            valor_seguro=500.0,
            valor_total=5500.0,
        )
        assert upd.valor_total == 5500.0

    def test_rejeita_multiplos_niveis_de_alocacao(self):
        with pytest.raises(ValidationError):
            MissaoTrabalhoUpdate(instituicao_id="UFG", tema_id="Tema 1")

        with pytest.raises(ValidationError):
            MissaoTrabalhoUpdate(tema_id="Tema 1", projeto_id="Proj 1")

    def test_aceita_atualizacao_parcial_de_campo_unico(self):
        upd = MissaoTrabalhoUpdate(titulo="Missão Atualizada")
        assert upd.titulo == "Missão Atualizada"

        upd_nivel = MissaoTrabalhoUpdate(instituicao_id="UFG")
        assert upd_nivel.instituicao_id == "UFG"


# ── 3. OrcamentoUpdate ───────────────────────────────────────────────────────


class TestOrcamentoUpdate:
    @pytest.mark.parametrize("rubrica_invalida", ["diarias_avulsas", "equipamentos", "invalida"])
    def test_rejeita_rubrica_invalida(self, rubrica_invalida: str):
        with pytest.raises(ValidationError):
            OrcamentoUpdate(rubrica=rubrica_invalida)

    @pytest.mark.parametrize(
        "rubrica_valida",
        ["missoes_trabalho", "manutencao_projetos", "bolsas", "  BOLSAS  "],
    )
    def test_aceita_rubrica_oficial(self, rubrica_valida: str):
        upd = OrcamentoUpdate(rubrica=rubrica_valida)
        assert upd.rubrica == rubrica_valida.strip().lower()

    def test_aceita_comite_gestor_com_auxpe_alteracao_2026(self):
        upd = OrcamentoUpdate(nivel="comite_gestor", instrumento_repasse="auxpe")
        assert upd.instrumento_repasse == "auxpe"

    @pytest.mark.parametrize(
        "instrumento",
        [
            "ted",
            "ted_simec",
            "convenio",
            "convenio_transfere_gov",
            "descentralizacao_orcamentaria",
            "transferencia_voluntaria",
        ],
    )
    def test_rejeita_tema_com_ted_ou_convenio(self, instrumento: str):
        with pytest.raises(ValidationError):
            OrcamentoUpdate(nivel="tema", instrumento_repasse=instrumento)

    def test_aceita_atualizacao_parcial_valida(self):
        upd = OrcamentoUpdate(executado=15000.0, aprovado=20000.0)
        assert upd.executado == 15000.0
        assert upd.aprovado == 20000.0

        upd_cg = OrcamentoUpdate(nivel="comite_gestor", instrumento_repasse="ted")
        assert upd_cg.nivel == "comite_gestor"
        assert upd_cg.instrumento_repasse == "ted"

        upd_tema = OrcamentoUpdate(nivel="tema", instrumento_repasse="auxpe")
        assert upd_tema.nivel == "tema"
        assert upd_tema.instrumento_repasse == "auxpe"


# ── 4. PlanoAcaoUpdate ───────────────────────────────────────────────────────


class TestPlanoAcaoUpdate:
    @pytest.mark.parametrize("progresso", [-1, -50, 101, 150])
    def test_rejeita_progresso_fora_de_0_100(self, progresso: int):
        with pytest.raises(ValidationError):
            PlanoAcaoUpdate(progresso=progresso)

    def test_rejeita_data_fim_anterior_a_data_inicio(self):
        with pytest.raises(ValidationError):
            PlanoAcaoUpdate(
                data_inicio=date(2026, 6, 15),
                data_fim=date(2026, 6, 1),
            )

    def test_rejeita_status_cancelado_sem_justificativa(self):
        with pytest.raises(ValidationError):
            PlanoAcaoUpdate(status="cancelado")

        with pytest.raises(ValidationError):
            PlanoAcaoUpdate(status="cancelado", justificativa_nao_execucao="   ")

    def test_rejeita_titulo_apenas_espacos(self):
        with pytest.raises(ValidationError):
            PlanoAcaoUpdate(titulo="   ")

    def test_aceita_atualizacao_parcial_valida(self):
        upd = PlanoAcaoUpdate(progresso=75)
        assert upd.progresso == 75

        upd_cancelado = PlanoAcaoUpdate(
            status="cancelado",
            justificativa_nao_execucao="Contingenciamento orçamentário.",
        )
        assert upd_cancelado.status == "cancelado"

        upd_datas = PlanoAcaoUpdate(
            data_inicio=date(2026, 5, 1),
            data_fim=date(2026, 5, 20),
        )
        assert upd_datas.data_fim >= upd_datas.data_inicio


# ── 5. MarcoGovernancaUpdate ─────────────────────────────────────────────────


class TestMarcoGovernancaUpdate:
    def test_normaliza_tipo_marco_e_status_entrega(self):
        upd = MarcoGovernancaUpdate(
            tipo_marco="  relatorio_ano_1  ",
            status_entrega="  entregue  ",
            percentual_cumprimento_metas=85.0,
        )
        assert upd.tipo_marco == TipoMarcoEnum.RELATORIO_ANO_1
        assert upd.status_entrega == StatusEntregaEnum.ENTREGUE

    @pytest.mark.parametrize("status", ["ENTREGUE", "APROVADA_CAPES", "  aprovada_capes "])
    def test_rejeita_percentual_menor_que_80_quando_entregue_ou_aprovada(self, status: str):
        with pytest.raises(ValidationError):
            MarcoGovernancaUpdate(
                tipo_marco="AVALIACAO_INTERMEDIARIA_ANO_2",
                status_entrega=status,
                percentual_cumprimento_metas=79.9,
            )

    @pytest.mark.parametrize("status", ["ENTREGUE", "APROVADA_CAPES"])
    @pytest.mark.parametrize("percentual", [80.0, 95.5, 100.0])
    def test_aceita_percentual_maior_ou_igual_a_80(self, status: str, percentual: float):
        upd = MarcoGovernancaUpdate(
            tipo_marco="AVALIACAO_INTERMEDIARIA_ANO_2",
            status_entrega=status,
            percentual_cumprimento_metas=percentual,
        )
        assert upd.percentual_cumprimento_metas == percentual
        assert upd.status_entrega == StatusEntregaEnum(status)

    def test_aceita_atualizacao_parcial_pendente_abaixo_de_80(self):
        upd = MarcoGovernancaUpdate(
            status_entrega="pendente",
            percentual_cumprimento_metas=40.0,
        )
        assert upd.status_entrega == StatusEntregaEnum.PENDENTE
        assert upd.percentual_cumprimento_metas == 40.0
