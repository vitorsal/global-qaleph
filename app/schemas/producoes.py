# -*- coding: utf-8 -*-
"""
producoes.py — Schemas Pydantic para a dimensão: Produção Intelectual e Tecnológica.
Modelos em modo de Gestão e Acompanhamento da Rede Aprovada (registros ilimitados).
"""

import re
from datetime import date, datetime
from enum import Enum
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


# ── Enums do Edital CAPES ───────────────────────────────────────────────────


class FaseProjetoEnum(str, Enum):
    DIAGNOSTICO_2017_2024 = "DIAGNOSTICO_2017_2024"
    EXECUCAO_VIGENCIA = "EXECUCAO_VIGENCIA"


class CategoriaProducaoEnum(str, Enum):
    CIENTIFICA = "CIENTIFICA"
    TECNOLOGICA = "TECNOLOGICA"
    IMPACTO_SOCIEDADE = "IMPACTO_SOCIEDADE"
    DIVULGACAO = "DIVULGACAO"


class TipoProducaoManualEnum(str, Enum):
    ARTISTICO_CULTURAL = "ARTISTICO_CULTURAL"
    BIBLIOGRAFICA = "BIBLIOGRAFICA"
    TECNICA = "TECNICA"
    TRABALHO_DE_CONCLUSAO = "TRABALHO_DE_CONCLUSAO"


class SubtipoProducaoEnum(str, Enum):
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
    tema_id: str = Field(..., description="Identificador ou nome do Tema Estratégico vinculado")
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
        "artigo", description="Tipo específico (ex: artigo, livro, patente, software, capitulo)"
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
    registrado_lattes_inpi: bool = Field(
        False,
        description="Validação de conformidade com Currículo Lattes e/ou registro no INPI",
    )
    ano: int | None = Field(None, description="Ano de publicação")
    doi: str | None = Field(None, description="DOI ou identificador persistente")
    veiculo: str | None = Field(None, description="Periódico, editora, evento ou veículo")
    issn_isbn: str | None = Field(None, description="ISSN ou ISBN")
    coautores_estrangeiros: str | None = Field(None, description="Coautores estrangeiros")
    paises_coautores: list[str] | None = Field(None, description="Países dos coautores (ISO-3)")
    ppg_id: str | None = Field(None, description="PPG vinculado")
    arquivo_id: UUID | None = Field(None, description="ID do arquivo comprobatório")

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
        # Valida o critério de internacionalização da D6 quando marcado como diagnóstico histórico com veículo/coautoria explícitos
        if (
            self.fase_projeto == FaseProjetoEnum.DIAGNOSTICO_2017_2024
            and self.tipo_manual is not None
            and not self.is_veiculo_internacional
            and not (self.coautores_estrangeiros and self.coautores_estrangeiros.strip())
        ):
            raise ValueError(
                "Produção da amostra D6 exige veículo internacional ou coautoria com pesquisador estrangeiro (Anexo III D6)."
            )
        return self


class ProducaoIntelectualUpdate(BaseModel):
    instituicao_id: str | None = None
    tema_id: str | None = None
    fase_projeto: FaseProjetoEnum | None = None
    categoria: CategoriaProducaoEnum | None = None
    tipo_manual: TipoProducaoManualEnum | None = None
    subtipo: str | None = None
    is_veiculo_internacional: bool | None = None
    pais_veiculo: str | None = None
    titulo: str | None = None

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
    registrado_lattes_inpi: bool | None = None
    ano: int | None = None
    doi: str | None = None
    veiculo: str | None = None
    issn_isbn: str | None = None
    coautores_estrangeiros: str | None = None
    paises_coautores: list[str] | None = None
    ppg_id: str | None = None
    arquivo_id: UUID | None = None


class ProducaoIntelectualResponse(ProducaoIntelectualBase):
    id: UUID
    rede_id: str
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


class ConsolidadoDiagnosticoResponse(BaseModel):
    rede_id: str
    periodo: str
    total_geral: int
    total_coautoria: int
    pct_coautoria_geral: float
    total_veiculo: int
    pct_veiculo_geral: float
    itens: list[ItemConsolidadoDiagnostico]


class ArtigoCientificoItem(BaseModel):
    id: str
    titulo: str
    veiculo: str | None = None
    ies: str
    ano: str
    coautoria_internacional: bool
    veiculo_internacional: bool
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


# ── Validação da Coleção Legada 'producao_cientifica' (Dimensão 6) ──────────


TIPOS_PRODUCAO_OFICIAIS: tuple[str, ...] = (
    "Artigo em periódico indexado",
    "Capítulo de livro",
    "Livro publicado",
    "Trabalho completo em anais de evento",
    "Patente / Registro de propriedade intelectual",
    "Software / Produto tecnológico",
    "Outro",
)

_MAPA_TIPO_PRODUCAO_LEGADO: dict[str, str] = {
    "artigo": "Artigo em periódico indexado",
    "capitulo": "Capítulo de livro",
    "livro": "Livro publicado",
    "trabalho_evento": "Trabalho completo em anais de evento",
    "patente": "Patente / Registro de propriedade intelectual",
    "software": "Software / Produto tecnológico",
    "tecnica": "Software / Produto tecnológico",
    "outro": "Outro",
}

_RE_DOI_PURO = re.compile(r"^10\.\d{4,9}/\S+$", re.IGNORECASE)
_RE_URL_HTTP = re.compile(r"^https?://\S+$", re.IGNORECASE)
_RE_ISSN_8 = re.compile(r"^\d{4}-?\d{3}[\dXx]$")
_RE_ISBN_10_13 = re.compile(r"^(?:\d{9}[\dXx]|\d{13})$")
_RE_REGISTRO_ALFA = re.compile(r"^[A-Za-z0-9][A-Za-z0-9.\-/\s]{2,38}[A-Za-z0-9]$")


class ProducaoCientificaLegacyCreate(BaseModel):
    """DEPRECATED (Onda 2.4 / ARQ-020): remoção prevista na Onda 5 (5.4).

    Payload de validação para a coleção 'producao_cientifica' (Dimensão 6).
    """

    ies: str = Field(..., description="IES de vínculo")
    tema_rede: str | None = Field(None, description="Tema estratégico da rede")
    tipo: str = Field(..., description="Tipo de produção")
    titulo: str = Field(..., description="Título da produção")
    ano: int = Field(..., description="Ano de publicação")
    veiculo: str = Field(..., description="Veículo / Periódico / Órgão de registro")
    issn_isbn: str | None = Field(None, description="ISSN / ISBN / Nº de registro")
    doi: str | None = Field(None, description="DOI / URL")
    coautores_estrangeiros: str = Field(..., description="Coautores internacionais")
    destaque_impacto_sociedade: str | None = Field(
        None, description="Destaque de impacto na sociedade (setor não acadêmico)"
    )
    fomentadoras: str | None = Field(None, description="Agências fomentadoras / Crédito CAPES")

    model_config = ConfigDict(extra="allow")

    @model_validator(mode="before")
    @classmethod
    def sincronizar_aliases_legados(cls, data: Any):
        """Preserva retrocompatibilidade com chaves legadas em documentos existentes."""
        if not isinstance(data, dict):
            return data

        copia = dict(data)
        aliases: tuple[tuple[str, tuple[str, ...]], ...] = (
            ("ies", ("instituicao_id",)),
            ("tema_rede", ("tema_id", "tema")),
            ("veiculo", ("fonte", "periodico")),
            (
                "coautores_estrangeiros",
                ("coautores_internacionais", "autores_internacionais", "coautores"),
            ),
            ("issn_isbn", ("issn", "isbn")),
            ("doi", ("url",)),
            ("fomentadoras", ("agencias_fomentadoras",)),
        )
        for principal, fontes in aliases:
            atual = copia.get(principal)
            if not isinstance(atual, str) or not atual.strip():
                for fonte in fontes:
                    val = copia.get(fonte)
                    if val is not None and str(val).strip():
                        copia[principal] = str(val).strip()
                        break

        if not copia.get("destaque_impacto_sociedade") and "is_destaque_impacto" in copia:
            copia["destaque_impacto_sociedade"] = (
                "Sim" if bool(copia["is_destaque_impacto"]) else "Não"
            )

        tipo_raw = copia.get("tipo") or copia.get("tipo_producao")
        if isinstance(tipo_raw, str):
            tipo_limpo = tipo_raw.strip()
            copia["tipo"] = _MAPA_TIPO_PRODUCAO_LEGADO.get(tipo_limpo.lower(), tipo_limpo)

        for opcional in (
            "tema_rede",
            "issn_isbn",
            "doi",
            "destaque_impacto_sociedade",
            "fomentadoras",
        ):
            val = copia.get(opcional)
            if isinstance(val, str) and not val.strip():
                copia[opcional] = None

        return copia

    @model_validator(mode="after")
    def validar_regras_producao(self):
        """Valida obrigatoriedade, taxonomia de tipo, ano, DOI/URL, ISSN/ISBN e coautores."""
        obrigatorios: tuple[tuple[str, str], ...] = (
            ("ies", "IES de vínculo"),
            ("tipo", "Tipo de produção"),
            ("titulo", "Título da produção"),
            ("veiculo", "Veículo / Periódico / Órgão de registro"),
            ("coautores_estrangeiros", "Coautores internacionais"),
        )
        for campo, rotulo in obrigatorios:
            val = getattr(self, campo, None)
            if not isinstance(val, str) or not val.strip():
                raise ValueError(f"O campo '{rotulo}' é obrigatório.")
            setattr(self, campo, val.strip())

        if self.tipo not in TIPOS_PRODUCAO_OFICIAIS:
            opcoes_str = ", ".join(TIPOS_PRODUCAO_OFICIAIS)
            raise ValueError(
                f"Tipo de produção inválido: '{self.tipo}'. Opções aceitas: {opcoes_str}."
            )

        if not (2017 <= self.ano <= 2031):
            raise ValueError(
                f"O 'Ano de publicação' deve estar entre 2017 e 2031 (recebido: {self.ano})."
            )

        if len(self.coautores_estrangeiros.strip()) < 5:
            raise ValueError(
                "O campo 'Coautores internacionais' deve conter descrição substantiva (mínimo 5 caracteres) identificando coautor e instituição estrangeira."
            )

        if self.doi is not None:
            doi_limpo = re.sub(r"\s+", "", self.doi.strip())
            if not doi_limpo:
                self.doi = None
            elif _RE_DOI_PURO.match(doi_limpo):
                self.doi = doi_limpo.rstrip(".,;)")
            elif _RE_URL_HTTP.match(doi_limpo):
                self.doi = doi_limpo
            else:
                raise ValueError(
                    "O campo 'DOI / URL' deve ser um DOI iniciado por '10.' ou uma URL válida ('http://' ou 'https://')."
                )

        if self.issn_isbn is not None:
            reg_limpo = re.sub(r"\s+", " ", self.issn_isbn.strip())
            if not reg_limpo:
                self.issn_isbn = None
            else:
                somente_digitos_hifen = re.sub(r"[\s]", "", reg_limpo)
                isbn_compacto = re.sub(r"[\s\-]", "", reg_limpo)
                valido_issn = bool(_RE_ISSN_8.match(somente_digitos_hifen))
                valido_isbn = bool(_RE_ISBN_10_13.match(isbn_compacto))
                valido_registro = bool(
                    _RE_REGISTRO_ALFA.match(reg_limpo) and any(ch.isdigit() for ch in reg_limpo)
                )
                if not (valido_issn or valido_isbn or valido_registro):
                    raise ValueError(
                        "O campo 'ISSN / ISBN / Nº de registro' possui formato inválido (informe ISSN de 8 dígitos, ISBN de 10/13 dígitos ou código alfanumérico de registro)."
                    )
                self.issn_isbn = reg_limpo

        return self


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
    tema_id: str | None = None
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
    tema_id: str | None = None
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
    tema_id: str | None = None
    ano: int | None = None
    arquivo_id: UUID | None = None
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
