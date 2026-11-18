# -*- coding: utf-8 -*-
"""Testes unitários do Passo 2.6: os 28 novos validadores normativos em app/schemas/."""

from datetime import date

import pytest
from pydantic import ValidationError

from app.schemas.cooperacao import BancaInternacionalCreate, ProjetoCooperacaoAcademicaCreate
from app.schemas.diagnostico import (
    ComposicaoRedePayload,
    DiagnosticoIesCreate,
    DiagnosticoIesUpdate,
    RegiaoBrasilEnum,
)
from app.schemas.indicadores import DimensaoIndicadorCreate
from app.schemas.mobilidade import (
    BolsaMobilidadeCreate,
    DiagnosticoMobilidadeCreate,
    EditalInternoCreate,
    MissaoTrabalhoCreate,
)
from app.schemas.orcamento import FavorecidoPayload, RegistrarDespesaPayload
from app.schemas.planejamento import (
    ProjetoCreate,
    TemaCreate,
    TemaPpgCreate,
)
from app.schemas.producoes import (
    ProducaoIntelectualCreate,
    PropriedadeIntelectualCreate,
    validar_cotas_producao_anexo_ii,
)
from app.schemas.relatorios import EnvioRelatorioPayload, RelatorioPrestacaoContasCreate


class TestDiagnosticoValidadores:
    def test_derivar_regiao_de_uf_create_e_update(self):
        ies = DiagnosticoIesCreate(ies="UFG", uf_sede="go")
        assert ies.regiao == RegiaoBrasilEnum.CENTRO_OESTE.value

        upd = DiagnosticoIesUpdate(uf_sede="ce")
        assert upd.regiao == RegiaoBrasilEnum.NORDESTE.value

        with pytest.raises(ValidationError):
            DiagnosticoIesCreate(ies="XXX", uf_sede="ZZ")

    def test_validar_composicao_rede_valida_e_invalidas(self):
        rede_valida = [
            {"ies": "UFG", "is_coordenadora": True, "uf_sede": "GO"},
            {"ies": "UFRRJ", "is_coordenadora": False, "uf_sede": "RJ"},
            {"ies": "UNISC", "is_coordenadora": False, "uf_sede": "RS"},
            {"ies": "URCA", "is_coordenadora": False, "uf_sede": "CE"},
        ]
        comp = ComposicaoRedePayload(instituicoes=rede_valida)
        assert len(comp.instituicoes) == 4

        # Menos de 4 IES
        with pytest.raises(ValidationError):
            ComposicaoRedePayload(instituicoes=rede_valida[:3])

        # Sem N/NE/CO
        with pytest.raises(ValidationError):
            ComposicaoRedePayload(
                instituicoes=[
                    {"ies": "UFRRJ", "is_coordenadora": True, "uf_sede": "RJ"},
                    {"ies": "USP", "is_coordenadora": False, "uf_sede": "SP"},
                    {"ies": "UNISC", "is_coordenadora": False, "uf_sede": "RS"},
                    {"ies": "UFPR", "is_coordenadora": False, "uf_sede": "PR"},
                ]
            )


class TestPlanejamentoValidadores:
    def test_validar_elegibilidade_ppg_faq_iii_e_idhm(self):
        ppg_a = TemaPpgCreate(
            tema_nome="Tema 1",
            ies="UFG",
            codigo_ppg="PPG001",
            nome_ppg="Programa A",
            nota="A",
            situacao_ppg="em_funcionamento",
            natureza_ppg="PROFISSIONAL",
            municipio_ppg="Goiânia",
            uf_ppg="go",
            idhm_municipio=0.650,
        )
        assert ppg_a.elegivel_fomento is False
        assert ppg_a.idhm_ate_0699 is True

        with pytest.raises(ValidationError):
            TemaPpgCreate(
                tema_nome="Tema 1",
                ies="UFG",
                codigo_ppg="PPG002",
                nome_ppg="Desativado",
                nota="4",
                situacao_ppg="desativado",
            )

    def test_validar_elegibilidade_coordenador_anexo_x(self):
        proj = ProjetoCreate(
            tema_id="Tema 1",
            titulo="Projeto Rede",
            regime_vinculo="efetivo_permanente",
            declaracao_nacionalidade=True,
            declaracao_militar=True,
            declaracao_eleitoral=True,
            declaracao_sem_impedimento_saida=True,
            declaracao_sem_restricao_cadin=True,
            declaracao_adimplente_capes=True,
        )
        assert proj.regime_vinculo == "efetivo_permanente"

        with pytest.raises(ValidationError):
            ProjetoCreate(tema_id="Tema 1", titulo="Projeto", regime_vinculo="visitante")

        with pytest.raises(ValidationError):
            ProjetoCreate(tema_id="Tema 1", titulo="Projeto", declaracao_adimplente_capes=False)

    def test_validar_vinculo_coordenador_tema_e_ods_politica(self):
        tema = TemaCreate(
            nome="Sustentabilidade",
            ods=[13, 15],
            coordenador_regime_vinculo="efetivo_permanente",
            coordenador_aposentado=False,
        )
        assert tema.ods == [13, 15]

        with pytest.raises(ValidationError):
            TemaCreate(nome="Sem Vinculo", ods=[], politicas=[])

        with pytest.raises(ValidationError):
            TemaCreate(nome="Aposentado", ods=[1], coordenador_aposentado=True)


class TestOrcamentoDespesaValidadores:
    def _base_despesa(self, **overrides):
        base = {
            "rede": "gaia",
            "repasse_id": "rep-1",
            "valor": 1500.0,
            "data_despesa": "2026-06-01",
            "favorecido": FavorecidoPayload(
                tipo_documento="CPF", documento="11122233344", nome="Fornecedor"
            ),
            "numero_comprovante": "NF-001",
            "forma_pagamento": "CARTAO_CREDITO",
            "tipo_despesa": "custeio",
            "rubrica": "manutencao_projetos",
            "subrubrica_codigo": "PJ_TRADUCAO_REVISAO",
            "vedacoes_verificadas": [f"VED_{i:02d}" for i in range(1, 20)],
        }
        base.update(overrides)
        return base

    def test_despesa_valida_e_rejeicoes_normativas(self):
        d = RegistrarDespesaPayload(**self._base_despesa())
        assert d.subrubrica_codigo == "PJ_TRADUCAO_REVISAO"

        with pytest.raises(ValidationError):
            RegistrarDespesaPayload(**self._base_despesa(tipo_despesa="capital"))

        with pytest.raises(ValidationError):
            RegistrarDespesaPayload(**self._base_despesa(rubrica="bolsas"))

        with pytest.raises(ValidationError):
            RegistrarDespesaPayload(**self._base_despesa(subrubrica_codigo="PJ_LOCACAO_MAQUINAS"))

        with pytest.raises(ValidationError):
            RegistrarDespesaPayload(**self._base_despesa(vedacoes_verificadas=["VED_01"]))

        with pytest.raises(ValidationError):
            RegistrarDespesaPayload(**self._base_despesa(forma_pagamento="debito"))

        with pytest.raises(ValidationError):
            RegistrarDespesaPayload(**self._base_despesa(titular_conta_documento="111.222.333-44"))


class TestMobilidadeEEditalValidadores:
    def test_edital_item_16_e_lei_15124(self):
        ed = EditalInternoCreate(
            titulo="Edital 01/2026",
            prazo_recurso_dias=5,
            declaracao_lei_15124=True,
        )
        assert ed.prazo_recurso_dias == 5

        with pytest.raises(ValidationError):
            EditalInternoCreate(titulo="Edital 02/2026", declaracao_lei_15124=False)

        with pytest.raises(ValidationError):
            EditalInternoCreate(titulo="Edital 03/2026", prazo_recurso_dias=0)

    def test_missao_portaria_132_e_nacional_capes(self):
        m = MissaoTrabalhoCreate(
            titulo="Missão Lisboa",
            membro_nome="Docente A",
            pais_destino="Portugal",
            duracao_dias=10,
            tema_id="Tema 1",
            grupo_pais_portaria_132="B",
            valor_diaria_unitario=250.0,
            fonte_recurso="capes",
        )
        assert m.grupo_pais_portaria_132 == "B"

        with pytest.raises(ValidationError):
            MissaoTrabalhoCreate(
                titulo="Missão Cara",
                membro_nome="Docente A",
                pais_destino="Portugal",
                duracao_dias=10,
                tema_id="Tema 1",
                grupo_pais_portaria_132="A",
                valor_diaria_unitario=250.0,
            )

        with pytest.raises(ValidationError):
            MissaoTrabalhoCreate(
                titulo="Missão Nacional CAPES",
                membro_nome="Docente A",
                pais_destino="Brasil",
                duracao_dias=8,
                tema_id="Tema 1",
                fonte_recurso="capes",
            )

    def test_bolsa_anexos_vi_vii_fracionamento_renovacao_intersticio_retorno(self):
        b = BolsaMobilidadeCreate(
            instituicao_id="UFG",
            beneficiario_nome="Pesquisador X",
            modalidade="PROFESSOR_VISITANTE_BRASIL",
            duracao_meses=6,
            tipo_fluxo="IN",
            pais_origem="França",
            qtd_periodos_fracionamento=2,
            duracao_acumulada_meses=24,
            valor_mensalidade=1000.0,
            valor_auxilio_deslocamento=500.0,
            taxa_conversao=5.0,
            data_fim=date(2026, 6, 30),
            data_retorno_brasil=date(2026, 7, 15),
        )
        assert b.valor_total_concessao == 7500.0
        assert b.intersticio_inicio == date(2026, 7, 15)
        assert b.intersticio_fim is not None

        with pytest.raises(ValidationError):
            BolsaMobilidadeCreate(
                instituicao_id="UFG",
                beneficiario_nome="Doutorando Y",
                modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                duracao_meses=6,
                tipo_fluxo="OUT",
                pais_destino="Alemanha",
                qtd_periodos_fracionamento=2,
            )

        with pytest.raises(ValidationError):
            BolsaMobilidadeCreate(
                instituicao_id="UFG",
                beneficiario_nome="Pesquisador Z",
                modalidade="PROFESSOR_VISITANTE_BRASIL",
                duracao_meses=6,
                tipo_fluxo="IN",
                duracao_acumulada_meses=40,
            )

        with pytest.raises(ValidationError):
            BolsaMobilidadeCreate(
                instituicao_id="UFG",
                beneficiario_nome="Pesquisador W",
                modalidade="PROFESSOR_VISITANTE_BRASIL",
                duracao_meses=6,
                tipo_fluxo="IN",
                data_fim=date(2026, 1, 1),
                data_retorno_brasil=date(2026, 4, 15),
            )

    def test_derivar_brics_e_regra_mexico(self):
        dm = DiagnosticoMobilidadeCreate(
            instituicao_id="UFG",
            continente="AMERICA_NORTE",
            tipo_fluxo="OUT",
            modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
            qtd_bolsas=2,
            pais="México",
        )
        assert dm.continente == "AMERICA_LATINA_CARIBE"
        assert dm.is_brics is False

        banca = BancaInternacionalCreate(
            ppg_id="PPG1",
            nivel="Doutorado",
            titulo_trabalho="Tese",
            discente_nome="Aluno",
            membro_estrangeiro_nome="Prof. Li",
            ies_estrangeira="Tsinghua",
            pais_estrangeiro="China",
            data_defesa=date(2026, 5, 1),
            formato="Presencial",
        )
        assert banca.is_brics is True

        proj = ProjetoCooperacaoAcademicaCreate(
            instituicao_id="UFG",
            nome_projeto="Acordo México",
            fomento="ambos",
            ies_estrangeira_parceira="UNAM",
            pais_parceiro="México",
            data_inicio=date(2026, 3, 1),
        )
        assert proj.regiao_geografica == "AMERICA_LATINA_CARIBE"


class TestProducoesRelatoriosIndicadoresValidadores:
    def test_producoes_tipo_subtipo_e_cotas(self):
        p = ProducaoIntelectualCreate(
            instituicao_id="UFG",
            tema_id="Tema 1",
            tipo_manual="BIBLIOGRAFICA",
            subtipo="artigo",
            titulo="Artigo Internacional",
            is_veiculo_internacional=True,
        )
        assert p.tipo_manual.value == "BIBLIOGRAFICA"

        with pytest.raises(ValidationError):
            ProducaoIntelectualCreate(
                instituicao_id="UFG",
                tema_id="Tema 1",
                tipo_manual="ARTISTICO_CULTURAL",
                subtipo="artigo",
                titulo="Incompatível",
            )

        with pytest.raises(ValueError):
            validar_cotas_producao_anexo_ii(qtd_ies=6, total_tema_ies=3)

        with pytest.raises(ValueError):
            validar_cotas_producao_anexo_ii(qtd_ies=6, percentual_coordenadora=55.0)

    def test_propriedade_intelectual_item_29_3(self):
        pi = PropriedadeIntelectualCreate(
            titulo="Patente Verde",
            tipo="patente_invencao",
            status="licenciado",
            valor_custo_deposito=2500.0,
            percentual_participacao_criadores=33.3,
            valor_ganho_economico=10000.0,
        )
        assert pi.tipo == "patente_invencao"

        with pytest.raises(ValidationError):
            PropriedadeIntelectualCreate(
                titulo="Patente Inválida",
                percentual_participacao_criadores=120.0,
            )

    def test_relatorios_limiar_80_e_indicadores_por_tipo(self):
        with pytest.raises(ValidationError):
            EnvioRelatorioPayload(
                rede="gaia",
                relatorio_id="rel-1",
                protocolo_sei="SEI-123",
                percentual_metas_cumpridas=65.0,
            )

        env = EnvioRelatorioPayload(
            rede="gaia",
            relatorio_id="rel-1",
            protocolo_sei="SEI-123",
            percentual_metas_cumpridas=65.0,
            justificativa_nao_execucao="Atraso na liberação do repasse.",
        )
        assert env.percentual_metas_cumpridas == 65.0

        with pytest.raises(ValidationError):
            RelatorioPrestacaoContasCreate(
                tipo_relatorio="RELATORIO_ANUAL_MONITORAMENTO",
                percentual_metas_cumpridas=50.0,
            )

        ind_q = DimensaoIndicadorCreate(
            dim=1, nome="Taxa", tipo="qualitativo", situacao_atual_qualitativa="Em curso"
        )
        assert ind_q.tipo == "qualitativo"

        with pytest.raises(ValidationError):
            DimensaoIndicadorCreate(dim=1, nome="Quantitativo sem meta", tipo="quantitativo")
