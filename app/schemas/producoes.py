# -*- coding: utf-8 -*-
"""
producoes.py — Schemas Pydantic para a dimensão: Produção Intelectual e Tecnológica.
Modelos em modo de Gestão e Acompanhamento da Rede Aprovada (registros ilimitados).
"""

from datetime import date, datetime
from enum import Enum, StrEnum
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


# ── Enums do Edital CAPES ───────────────────────────────────────────────────


class FaseProjetoEnum(StrEnum):
    DIAGNOSTICO_2017_2024 = "DIAGNOSTICO_2017_2024"
    EXECUCAO_VIGENCIA = "EXECUCAO_VIGENCIA"


class CategoriaProducaoEnum(StrEnum):
    CIENTIFICA = "CIENTIFICA"
    TECNOLOGICA = "TECNOLOGICA"
    IMPACTO_SOCIEDADE = "IMPACTO_SOCIEDADE"
    DIVULGACAO = "DIVULGACAO"


class TipoProducaoManualEnum(StrEnum):
    ARTISTICO_CULTURAL = "ARTISTICO_CULTURAL"
    BIBLIOGRAFICA = "BIBLIOGRAFICA"
    TECNICA = "TECNICA"
    TRABALHO_DE_CONCLUSAO = "TRABALHO_DE_CONCLUSAO"


class SubtipoProducaoEnum(StrEnum):
    ARTIGO = "artigo"
    CAPITULO = "capitulo"
    LIVRO = "livro"
    ANAIS = "anais"
    PATENTE = "patente"
    SOFTWARE = "software"
    PRODUTO_TECNOLOGICO = "produto_tecnologico"
    RELATORIO_TECNICO = "relatorio_tecnico"
    CURADORIA = "curadoria"
    EXPOSICAO = "exposicao"
    OBRA_ARTISTICA = "obra_artistica"
    APRESENTACAO_ARTISTICA = "apresentacao_artistica"
    DISSERTACAO = "dissertacao"
    TESE = "tese"
    OUTRO = "outro"


_SUBTIPOS_POR_TIPO_MANUAL: dict[str, frozenset[str]] = {
    TipoProducaoManualEnum.ARTISTICO_CULTURAL.value: frozenset(
        {
            SubtipoProducaoEnum.CURADORIA.value,
            SubtipoProducaoEnum.EXPOSICAO.value,
            SubtipoProducaoEnum.OBRA_ARTISTICA.value,
            SubtipoProducaoEnum.APRESENTACAO_ARTISTICA.value,
            SubtipoProducaoEnum.OUTRO.value,
        }
    ),
    TipoProducaoManualEnum.BIBLIOGRAFICA.value: frozenset(
        {
            SubtipoProducaoEnum.ARTIGO.value,
            SubtipoProducaoEnum.CAPITULO.value,
            SubtipoProducaoEnum.LIVRO.value,
            SubtipoProducaoEnum.ANAIS.value,
            SubtipoProducaoEnum.OUTRO.value,
        }
    ),
    TipoProducaoManualEnum.TECNICA.value: frozenset(
        {
            SubtipoProducaoEnum.PATENTE.value,
            SubtipoProducaoEnum.SOFTWARE.value,
            SubtipoProducaoEnum.PRODUTO_TECNOLOGICO.value,
            SubtipoProducaoEnum.RELATORIO_TECNICO.value,
            SubtipoProducaoEnum.OUTRO.value,
        }
    ),
    TipoProducaoManualEnum.TRABALHO_DE_CONCLUSAO.value: frozenset(
        {
            SubtipoProducaoEnum.DISSERTACAO.value,
            SubtipoProducaoEnum.TESE.value,
            SubtipoProducaoEnum.OUTRO.value,
        }
    ),
}


def validar_cotas_producao_anexo_ii(
    *,
    qtd_ies: int,
    total_tema_ies: int = 0,
    total_amostra_rede: int = 0,
    total_destaques_ies: int = 0,
    total_destaques_rede: int = 0,
    percentual_coordenadora: float = 0.0,
    is_destaque_impacto: bool = False,
) -> None:
    """Valida tetos de produção intelectual do Anexo II 2.4.1 e 2.4.2 e Manual 6.2.5."""
    if is_destaque_impacto:
        if total_destaques_ies >= 3:
            raise ValueError(
                "Limite de 3 destaques de impacto por instituição atingido (Anexo II 2.4.2)."
            )
        teto_destaques = 3 * max(qtd_ies, 4)
        if total_destaques_rede >= teto_destaques:
            raise ValueError(
                f"Limite global de destaques de impacto da rede ({teto_destaques}) atingido (Manual 6.2.5)."
            )
    else:
        if total_tema_ies >= 3:
            raise ValueError(
                "Limite de 3 produções da amostra por tema e por instituição atingido (Anexo II 2.4.1)."
            )
        teto_amostra = 15 * max(qtd_ies, 4)
        if total_amostra_rede >= teto_amostra:
            raise ValueError(
                f"Teto global da amostra da rede ({teto_amostra} produções para {qtd_ies} IES) atingido (Anexo II 2.4.1)."
            )
    if percentual_coordenadora > 50.0:
        raise ValueError(
            f"Participação da IES coordenadora ({percentual_coordenadora:.1f}%) excede o máximo de 50% (Anexo II 2.4.1)."
        )


def _validar_tipo_subtipo_producao(tipo_manual: Any, subtipo: str | None) -> None:
    if tipo_manual is None or subtipo is None:
        return
    tipo_val = (
        tipo_manual.value if isinstance(tipo_manual, Enum) else str(tipo_manual).strip().upper()
    )
    sub_val = subtipo.strip().lower()
    permitidos = _SUBTIPOS_POR_TIPO_MANUAL.get(tipo_val)
    if permitidos is None:
        raise ValueError(f"Tipo de produção '{tipo_manual}' inválido pelo Manual 6.2.5.")
    if sub_val not in permitidos:
        raise ValueError(
            f"Subtipo '{subtipo}' incompatível com o tipo '{tipo_val}' (Manual 6.2.5). "
            f"Subtipos aceitos: {', '.join(sorted(permitidos))}."
        )


# ── Schemas de Produção Intelectual ─────────────────────────────────────────


class ProducaoIntelectualBase(BaseModel):
    """Atributos de produção intelectual ou tecnológica da Rede."""

    instituicao_id: str = Field(
        ..., description="Sigla da IES participante de origem (ex: 'UFG', 'USP')"
    )
    tema_id: UUID | str = Field(
        ..., description="Identificador (UUID) ou nome do Tema Estratégico vinculado"
    )
    fase_projeto: FaseProjetoEnum = Field(
        FaseProjetoEnum.EXECUCAO_VIGENCIA,
        description="Fase da produção: DIAGNOSTICO_2017_2024 ou EXECUCAO_VIGENCIA",
    )
    categoria: CategoriaProducaoEnum = Field(
        CategoriaProducaoEnum.CIENTIFICA,
        description="Categoria: CIENTIFICA, TECNOLOGICA, IMPACTO_SOCIEDADE, DIVULGACAO",
    )
    tipo_manual: TipoProducaoManualEnum | None = Field(
        None,
        description="Tipo oficial do Manual 6.2.5: ARTISTICO_CULTURAL, BIBLIOGRAFICA, TECNICA, TRABALHO_DE_CONCLUSAO",
    )
    subtipo: str | None = Field(
        None, description="Tipo específico (ex: artigo, livro, patente, software, capitulo)"
    )
    is_veiculo_internacional: bool = Field(
        False, description="Indica se a publicação ocorreu em veículo internacional (D6)"
    )
    pais_veiculo: str | None = Field(None, description="País do veículo de publicação")
    titulo: str = Field(
        ..., min_length=2, description="Título da produção intelectual ou tecnológica"
    )
    is_destaque_impacto: bool = Field(False, description="Flag: Destaque de impacto na sociedade")
    descricao: str | None = Field(
        None, description="Resumo e contexto da cooperação internacional ou parcerias"
    )
    resultados_obtidos_esperados: str | None = Field(
        None, description="Resultados concretos obtidos ou esperados"
    )
    impactos_obtidos_esperados: str | None = Field(
        None, description="Impactos sociais, econômicos ou tecnológicos"
    )
    agencias_fomentadoras: str | None = Field(
        None, description="Entidades financiadoras (CAPES, CNPq, FAP, etc.)"
    )
    possui_credito_capes: bool = Field(
        False,
        description="Valida se publicou a menção obrigatória: 'O presente trabalho foi realizado com apoio da CAPES - Código 001'",
    )
    texto_credito_capes: str | None = Field(
        None, description="Transcrição da menção obrigatória de apoio CAPES (Código 001)"
    )
    registrado_lattes_inpi: bool = Field(
        False,
        description="Validação de conformidade com Currículo Lattes e/ou registro no INPI",
    )
    ano: int | None = Field(None, description="Ano de publicação")
    doi: str | None = Field(None, description="DOI ou identificador persistente")
    veiculo: str | None = Field(None, description="Periódico, editora, evento ou veículo")
    issn_isbn: str | None = Field(None, description="ISSN ou ISBN")
    coautores_estrangeiros: str | None = Field(None, description="Coautores estrangeiros")
    paises_coautores: list[str] | None = Field(
        None, description="Países dos coautores (ISO-2/ISO-3)"
    )
    ppg_id: str | None = Field(None, description="PPG vinculado")
    parceiro_id: UUID | None = Field(
        None, description="Parceiro não acadêmico vinculado (espelha a produção na D7)"
    )
    arquivo_id: UUID | None = Field(None, description="ID do arquivo comprobatório")

    @field_validator(
        "tipo_manual",
        "subtipo",
        "pais_veiculo",
        "texto_credito_capes",
        "ppg_id",
        "ano",
        "arquivo_id",
        "parceiro_id",
        mode="before",
    )
    @classmethod
    def _vazio_para_none_prod(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v

    @field_validator("fase_projeto", mode="before")
    @classmethod
    def normalizar_fase(cls, v):
        if isinstance(v, str):
            return v.strip().upper()
        return v

    @field_validator("categoria", mode="before")
    @classmethod
    def normalizar_categoria(cls, v):
        if isinstance(v, str):
            return v.strip().upper()
        return v

    @model_validator(mode="after")
    def validar_tipo_subtipo_manual(self):
        _validar_tipo_subtipo_producao(self.tipo_manual, self.subtipo)
        return self


class ProducaoIntelectualCreate(ProducaoIntelectualBase):
    @model_validator(mode="after")
    def validar_cotas_producao_anexo_ii(self):
        # Valida o critério de internacionalização da D6 (espelha ck_producoes_criterio_d6)
        if (
            self.tipo_manual is not None
            and not self.is_veiculo_internacional
            and not (self.coautores_estrangeiros and self.coautores_estrangeiros.strip())
            and not any(
                str(pc).strip().upper() not in ("", "BR") for pc in (self.paises_coautores or [])
            )
        ):
            raise ValueError(
                "Produção exige publicação em veículo internacional ou coautoria com pesquisador estrangeiro (Critério D6)."
            )
        return self


class ProducaoIntelectualUpdate(BaseModel):
    instituicao_id: str | None = None
    tema_id: UUID | str | None = None
    fase_projeto: FaseProjetoEnum | None = None
    categoria: CategoriaProducaoEnum | None = None
    tipo_manual: TipoProducaoManualEnum | None = None
    subtipo: str | None = None
    is_veiculo_internacional: bool | None = None
    pais_veiculo: str | None = None
    titulo: str | None = None

    @field_validator(
        "tipo_manual",
        "subtipo",
        "pais_veiculo",
        "texto_credito_capes",
        "ppg_id",
        "ano",
        "arquivo_id",
        "parceiro_id",
        mode="before",
    )
    @classmethod
    def _vazio_para_none_upd(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v

    @model_validator(mode="after")
    def validar_tipo_subtipo_manual(self):
        _validar_tipo_subtipo_producao(self.tipo_manual, self.subtipo)
        return self

    is_destaque_impacto: bool | None = None
    descricao: str | None = None
    resultados_obtidos_esperados: str | None = None
    impactos_obtidos_esperados: str | None = None
    agencias_fomentadoras: str | None = None
    possui_credito_capes: bool | None = None
    texto_credito_capes: str | None = None
    registrado_lattes_inpi: bool | None = None
    ano: int | None = None
    doi: str | None = None
    veiculo: str | None = None
    issn_isbn: str | None = None
    coautores_estrangeiros: str | None = None
    paises_coautores: list[str] | None = None
    ppg_id: str | None = None
    parceiro_id: UUID | None = None
    arquivo_id: UUID | None = None


class ProducaoIntelectualResponse(ProducaoIntelectualBase):
    id: UUID
    rede_id: str
    tema_id: UUID | str | None = None
    fonte_dados: str | None = "manual"
    scopus_eid: str | None = None
    tipo_documento_fonte: str | None = None
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class EstatisticasProducoesResponse(BaseModel):
    """Métricas consolidadas de Produção Intelectual para auditoria da CAPES."""

    rede_id: str
    total_producoes: int
    por_fase: dict[str, int]
    por_categoria: dict[str, int]
    total_destaque_impacto: int
    total_execucao: int
    execucao_com_credito_capes: int
    percentual_credito_capes_execucao: float
    total_registrado_lattes_inpi: int


class ItemConsolidadoDiagnostico(BaseModel):
    ies: str
    nome: str
    papel: str
    total: int
    coautoria_int: int
    pct_coautoria: float
    veiculo_int: int
    pct_veiculo: float
    nota_base: int
    pts_coautoria: float = 0.0
    pts_veiculo: float = 0.0
    destaques: int = 0
    destaques_cota: int = 3
    sem_evidencia: int = 0
    sem_ano: int = 0
    execucao: int = 0
    execucao_credito: int = 0


class ConsolidadoDiagnosticoResponse(BaseModel):
    rede_id: str
    periodo: str
    total_geral: int
    total_coautoria: int
    pct_coautoria_geral: float
    total_veiculo: int
    pct_veiculo_geral: float
    pts_coautoria: float = 0.0
    pts_veiculo: float = 0.0
    nota_rede: int = 0
    peso_coautoria: float = 60.0
    peso_veiculo: float = 40.0
    meta_coautoria_pct: float = 50.0
    total_destaques: int = 0
    cota_destaques: int = 0
    total_sem_evidencia: int = 0
    total_sem_ano: int = 0
    total_execucao: int = 0
    execucao_com_credito: int = 0
    itens: list[ItemConsolidadoDiagnostico]


class ArtigoCientificoItem(BaseModel):
    id: str
    titulo: str
    veiculo: str | None = None
    ies: str
    ano: str
    coautoria_internacional: bool
    veiculo_internacional: bool
    pais_veiculo: str | None = None
    paises_coautores: list[str] = []
    doi: str | None = None
    link: str | None = None


class ArtigosPaginadosResponse(BaseModel):
    total: int
    pagina: int
    limite: int
    total_paginas: int
    artigos: list[ArtigoCientificoItem]


class ItemEvolucaoAno(BaseModel):
    ano: str
    total: int
    coautoria_int: int
    pct_coautoria: float
    veiculo_int: int
    pct_veiculo: float
    nota_d6: int


class EvolucaoAnualResponse(BaseModel):
    rede_id: str
    periodo: str
    anos: list[str]
    rede_geral: list[ItemEvolucaoAno]
    por_ies: dict[str, list[ItemEvolucaoAno]]


class TotaisGeraisScopus(BaseModel):
    total_artigos_unicos: int
    coautoria_internacional: int
    pct_coautoria_internacional: float
    revistas_estrangeiras: int
    pct_revistas_estrangeiras: float
    revistas_brasileiras: int
    pct_revistas_brasileiras: float
    revistas_sem_pais: int
    pct_revistas_sem_pais: float
    issns_sem_pais: int
    total_registros_ies: int
    total_publicacoes_scopus: int


class ResumoIesScopusItem(BaseModel):
    ies: str
    nome: str
    total_artigos: int
    coautoria_int: int
    pct_coautoria_int: float
    revista_estrangeira: int
    pct_revista_estrangeira: float
    revista_br: int
    sem_pais: int


class ResumoAnoIesScopusItem(BaseModel):
    ano: int
    ies: str
    total_artigos: int
    coautoria_int: int
    pct_coautoria_int: float
    revista_estrangeira: int
    pct_revista_estrangeira: float
    revista_br: int
    sem_pais: int


class TabelasScopusResponse(BaseModel):
    rede_id: str
    periodo: str
    totais_gerais: TotaisGeraisScopus
    resumo_ies: list[ResumoIesScopusItem]
    por_ano_ies: list[ResumoAnoIesScopusItem]


class BaseComparativoItem(BaseModel):
    base: str
    escopo: str
    periodo: str
    total_publicacoes: int
    total_artigos: int
    coautoria_internacional: int | None = None
    pct_coautoria_int: float | None = None
    revistas_estrangeiras: int | None = None
    pct_revistas_estrangeiras: float | None = None
    revistas_brasileiras: int | None = None
    sem_pais: int | None = None
    status_coleta: str
    observacao: str | None = None


class ComparativoIesBasesItem(BaseModel):
    ies: str
    scopus_artigos: int
    scopus_coautoria_int: int
    scopus_rev_estrangeira: int
    openalex_artigos: int | None = None
    openalex_coautoria_int: int | None = None
    sucupira_total: int
    sucupira_artigos: int


class ComparativoBasesResponse(BaseModel):
    rede_id: str
    bases: list[BaseComparativoItem]
    por_ies: list[ComparativoIesBasesItem]


class DistribuicaoProducaoResponse(BaseModel):
    rede_id: str
    total: int
    total_coautoria_paises: int
    total_veiculo_estrangeiro: int
    paises_coautores: list[dict[str, Any]]
    paises_veiculo: list[dict[str, Any]]
    tipos: list[dict[str, Any]]


# ── Propriedade Intelectual (propriedade_intelectual) ──────────────────────────


_PI_TIPOS_VALIDOS = frozenset(
    {
        "patente_invencao",
        "modelo_utilidade",
        "desenho_industrial",
        "programa_computador",
        "cultivar",
        "topografia",
        "marca",
    }
)
_PI_STATUS_VALIDOS = frozenset({"depositado", "concedido", "licenciado", "comercializado"})


def _validar_regras_pi(instancia: Any) -> None:
    """Valida regras de Propriedade Intelectual do item 29.3 do Edital nº 13/2025."""
    tipo = getattr(instancia, "tipo", None)
    if tipo is not None:
        t_norm = tipo.strip().lower()
        if t_norm not in _PI_TIPOS_VALIDOS:
            raise ValueError(
                f"Tipo de PI '{tipo}' inválido. Permitidos: {', '.join(sorted(_PI_TIPOS_VALIDOS))}."
            )
        instancia.tipo = t_norm

    status = getattr(instancia, "status", None)
    if status is not None:
        s_norm = status.strip().lower()
        if s_norm not in _PI_STATUS_VALIDOS:
            raise ValueError(
                f"Status de PI '{status}' inválido. Permitidos: {', '.join(sorted(_PI_STATUS_VALIDOS))}."
            )
        instancia.status = s_norm

    for campo in ("valor_custo_deposito", "valor_custo_manutencao", "valor_ganho_economico"):
        val = getattr(instancia, campo, None)
        if val is not None and val < 0:
            raise ValueError(f"O campo '{campo}' não pode ser negativo.")

    pct = getattr(instancia, "percentual_participacao_criadores", None)
    if pct is not None and not (0.0 <= pct <= 100.0):
        raise ValueError(
            "Percentual de participação dos criadores deve estar entre 0 e 100 (item 29.3 II)."
        )

    if (
        getattr(instancia, "status", None) in ("licenciado", "comercializado")
        and getattr(instancia, "valor_ganho_economico", None) is not None
        and getattr(instancia, "valor_ganho_economico", 0) > 0
        and pct is None
    ):
        raise ValueError(
            "PI licenciada/comercializada com ganho econômico deve informar "
            "'percentual_participacao_criadores' (item 29.3 II; Lei 10.973/2004)."
        )


class PropriedadeIntelectualBase(BaseModel):
    """Atributos de ativo de Propriedade Intelectual."""

    ies: str | None = None
    projeto_id: str | None = None
    tipo: str | None = None
    titulo: str = Field(..., min_length=2)
    numero_deposito: str | None = None
    data_deposito: date | None = None
    orgao: str | None = None
    pais: str | None = None
    status: str | None = None
    vantagens_auferidas: str | None = None
    data_comunicacao_capes: date | None = None
    valor_custo_deposito: float | None = Field(None, ge=0)
    valor_custo_manutencao: float | None = Field(None, ge=0)
    fonte_custeio: str | None = None
    percentual_participacao_criadores: float | None = Field(None, ge=0, le=100)
    norma_interna_referencia: str | None = None
    valor_ganho_economico: float | None = Field(None, ge=0)
    registrado_lattes: bool | None = None
    data_comunicacao_licenciamento: date | None = None
    possui_credito_capes: bool | None = None
    tema_id: UUID | str | None = None
    ano: int | None = None
    arquivo_id: UUID | None = None

    model_config = ConfigDict(extra="ignore")

    @field_validator(
        "data_deposito",
        "data_comunicacao_capes",
        "data_comunicacao_licenciamento",
        "ano",
        "arquivo_id",
        mode="before",
    )
    @classmethod
    def _vazio_para_none(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v

    @model_validator(mode="after")
    def validar_regras_pi_item_29_3(self):
        _validar_regras_pi(self)
        return self


class PropriedadeIntelectualCreate(PropriedadeIntelectualBase):
    pass


class PropriedadeIntelectualUpdate(BaseModel):
    ies: str | None = None
    projeto_id: str | None = None
    tipo: str | None = None
    titulo: str | None = None
    numero_deposito: str | None = None
    data_deposito: date | None = None
    orgao: str | None = None
    pais: str | None = None
    status: str | None = None
    vantagens_auferidas: str | None = None
    data_comunicacao_capes: date | None = None
    valor_custo_deposito: float | None = Field(None, ge=0)
    valor_custo_manutencao: float | None = Field(None, ge=0)
    fonte_custeio: str | None = None
    percentual_participacao_criadores: float | None = Field(None, ge=0, le=100)
    norma_interna_referencia: str | None = None
    valor_ganho_economico: float | None = Field(None, ge=0)
    registrado_lattes: bool | None = None
    data_comunicacao_licenciamento: date | None = None
    possui_credito_capes: bool | None = None
    tema_id: UUID | str | None = None
    ano: int | None = None
    arquivo_id: UUID | None = None

    model_config = ConfigDict(extra="ignore")

    @field_validator(
        "data_deposito",
        "data_comunicacao_capes",
        "data_comunicacao_licenciamento",
        "ano",
        "arquivo_id",
        mode="before",
    )
    @classmethod
    def _vazio_para_none_upd(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v

    @model_validator(mode="after")
    def validar_regras_pi_item_29_3(self):
        _validar_regras_pi(self)
        return self


class PropriedadeIntelectualResponse(BaseModel):
    id: UUID
    rede_id: str
    ies: str | None = None
    projeto_id: str | None = None
    tipo: str | None = None
    titulo: str
    numero_deposito: str | None = None
    data_deposito: Any = None
    orgao: str | None = None
    pais: str | None = None
    status: str | None = None
    vantagens_auferidas: str | None = None
    data_comunicacao_capes: Any = None
    tema_id: UUID | str | None = None
    ano: int | None = None
    arquivo_id: UUID | None = None
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class CotaProducaoItem(BaseModel):
    """Linha de cota de produção do Anexo II (vw_cota_producao_intelectual — K-01)."""

    rede_id: str
    tema_id: UUID | str | None = None
    tema_nome: str | None = None
    instituicao_id: str | None = None
    qtd_amostra: int = 0
    qtd_destaques: int = 0
    limite_amostra_tema_ies: int = 3
    excede_cota_tema_ies: bool = False


class CotasAnexoIIResponse(BaseModel):
    """Consolidado de cotas da amostra diagnóstico e destaques (Anexo II 2.4.1 / K-01)."""

    rede_id: str
    qtd_ies: int = 0
    teto_amostra_global: int = 60
    teto_destaques_global: int = 12
    total_amostra: int = 0
    total_destaques: int = 0
    itens: list[CotaProducaoItem] = Field(default_factory=list)
