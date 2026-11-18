# -*- coding: utf-8 -*-
"""
orcamento.py — Schemas Pydantic para validação e serialização de dados orçamentários.
"""

from datetime import datetime
from enum import Enum
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class InstrumentoRepasseEnum(str, Enum):
    """Instrumentos de repasse financeiro admitidos na rede."""

    DESCENTRALIZACAO_ORCAMENTARIA = "descentralizacao_orcamentaria"
    TRANSFERENCIA_VOLUNTARIA = "transferencia_voluntaria"
    AUXPE = "auxpe"
    TED_SIMEC = "ted_simec"
    CONVENIO_TRANSFERE_GOV = "convenio_transfere_gov"
    OUTRO = "outro"


class CodigoContrapartidaEnum(str, Enum):
    """Códigos oficiais de contrapartida institucional (incisos I a VIII)."""

    I_ATIVIDADES_LETIVAS_INT = "I_ATIVIDADES_LETIVAS_INT"
    II_PAGINAS_PPG_IDIOMAS = "II_PAGINAS_PPG_IDIOMAS"
    III_TREINAMENTO_CAPACITACAO = "III_TREINAMENTO_CAPACITACAO"
    IV_ACOLHIMENTO_VISITANTES = "IV_ACOLHIMENTO_VISITANTES"
    V_COMPARTILHAMENTO_IDIOMAS = "V_COMPARTILHAMENTO_IDIOMAS"
    VI_MANUTENCAO_INSTITUCIONAL = "VI_MANUTENCAO_INSTITUCIONAL"
    VII_ASSINATURAS_ANUIDADES = "VII_ASSINATURAS_ANUIDADES"
    VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS = "VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS"


class ItemFomentoFapEnum(str, Enum):
    """Itens elegíveis de fomento por Fundações de Amparo à Pesquisa (FAPs)."""

    MOBILIDADE_NACIONAL = "MOBILIDADE_NACIONAL"
    SEMINARIOS_INTERNOS_REDE = "SEMINARIOS_INTERNOS_REDE"
    BOLSAS_APOIO_ADMINISTRATIVO = "BOLSAS_APOIO_ADMINISTRATIVO"
    OUTROS = "OUTROS"


class OrcamentoBase(BaseModel):
    """Atributos fundamentais de uma linha orçamentária."""

    exercicio: int = Field(..., description="Ano do exercício financeiro (ex: 2026)")
    ano_exercicio: int | None = Field(
        None, description="Ano do exercício financeiro (trava anual CAPES)"
    )
    rubrica: str | None = Field(
        None, description="Rubrica de custeio/bolsa (ex: 'missoes_trabalho', 'bolsas')"
    )
    fonte: str | None = Field(
        "capes", description="Origem do recurso: 'capes', 'fap', 'contrapartida_ies', etc."
    )
    fonte_nome: str | None = Field(
        None, description="Nome da fonte por extenso (ex: 'FAPEG', 'FAPESP')"
    )
    escopo: str | None = Field("geral", description="'tema' ou 'ies' ou 'geral'")
    nome: str | None = Field(None, description="Nome do tema ou sigla da IES associada")
    coordenador: str | None = Field(None, description="Nome do coordenador responsável")
    papel: str | None = Field(None, description="'Coordenadora' ou 'Associada'")
    aprovado: float | None = Field(0.0, description="Valor aprovado em reais")
    executado: float | None = Field(0.0, description="Valor efetivamente executado")
    solicitado: float | None = Field(0.0, description="Valor originalmente solicitado")
    valor_empenhado: float | None = Field(0.0, description="Valor empenhado aguardando liquidação")
    instrumento_repasse: str | None = Field(
        None,
        description="Instrumento de repasse (ver InstrumentoRepasseEnum: 'ted_simec', 'auxpe', etc.)",
    )
    natureza_despesa: str | None = Field(
        None, description="'custeio', 'capital', 'missoes', 'bolsas'"
    )
    nivel: str | None = Field(None, description="'comite_gestor', 'tema', 'projeto'")
    instituicao_id: str | None = Field(None, description="Vínculo Nível 1: Comitê Gestor / IES")
    tema_id: str | None = Field(None, description="Vínculo Nível 2: Tema Estratégico")
    projeto_id: str | None = Field(None, description="Vínculo Nível 3: Projeto de Cooperação")
    tema: str | None = Field(None, description="Nome do tema estratégico vinculado")
    ies: str | None = Field(None, description="Sigla da IES vinculada (ex: 'UFG', 'UNIFESP')")
    tipo_recurso_auxpe: str | None = Field(
        None, description="Tipo de recurso AUXPE/TED ('custeio_auxpe', 'bolsas', 'ted_convenio')"
    )
    vedacao_verificada: bool = Field(
        False, description="Indica se as vedações do Manual AUXPE foram verificadas"
    )
    missao_parametros: dict[str, Any] | None = Field(
        None, description="Parâmetros de missões (diárias, destino)"
    )
    arquivo_id: UUID | None = Field(
        None, description="ID do documento comprobatório da linha orçamentária (PDF)"
    )

    @model_validator(mode="before")
    @classmethod
    def normalizar_orcamento(cls, data: Any):
        if isinstance(data, dict):
            for campo in ("aprovado", "executado", "solicitado", "valor_empenhado"):
                if data.get(campo) is None:
                    data[campo] = 0.0
            if not data.get("fonte"):
                data["fonte"] = "capes"

            # 1. Trava anual: sincroniza exercicio e ano_exercicio
            ex = data.get("exercicio") or data.get("ano_exercicio")
            if ex is not None:
                try:
                    data["exercicio"] = int(ex)
                    data["ano_exercicio"] = int(ex)
                except (ValueError, TypeError):
                    pass

            # 2. Resolução dos 3 níveis mutuamente exclusivos
            proj = data.get("projeto_id")
            tema = data.get("tema_id") or data.get("tema")
            inst = data.get("instituicao_id") or data.get("ies")
            escopo = data.get("escopo")
            nivel = data.get("nivel")
            nome = data.get("nome")

            if nivel == "projeto" or proj:
                data["projeto_id"] = str(proj or nome)
                data["tema_id"] = None
                data["instituicao_id"] = None
                data["nivel"] = "projeto"
            elif nivel == "tema" or escopo == "tema" or tema:
                data["tema_id"] = str(tema or nome)
                data["tema"] = data["tema_id"]
                data["projeto_id"] = None
                data["instituicao_id"] = None
                data["nivel"] = "tema"
            elif nivel == "comite_gestor" or escopo == "ies" or inst:
                data["instituicao_id"] = str(inst or nome or "geral")
                data["ies"] = data["instituicao_id"]
                data["tema_id"] = None
                data["projeto_id"] = None
                data["nivel"] = "comite_gestor"
            elif nome:
                data["instituicao_id"] = str(nome)
                data["ies"] = str(nome)
                data["tema_id"] = None
                data["projeto_id"] = None
                data["nivel"] = "comite_gestor"
            else:
                data["instituicao_id"] = "comite_gestor"
                data["ies"] = "comite_gestor"
                data["tema_id"] = None
                data["projeto_id"] = None
                data["nivel"] = "comite_gestor"

        return data

    @model_validator(mode="after")
    def validar_recurso_nivel_exclusivo(self):
        niveis = sum(
            [
                1 if self.instituicao_id else 0,
                1 if self.tema_id else 0,
                1 if self.projeto_id else 0,
            ]
        )
        if niveis != 1:
            raise ValueError(
                f"O recurso deve estar vinculado a APENAS UM destes 3 níveis por vez: "
                f"instituicao_id (Comitê Gestor), tema_id OU projeto_id. Quantidade vinculada: {niveis}."
            )
        return self


class OrcamentoCreate(OrcamentoBase):
    """Payload para criação de uma nova linha orçamentária."""

    id: str | None = Field(None, description="ID customizado ou gerado automaticamente se omitido")

    @field_validator("rubrica")
    @classmethod
    def validar_rubrica_oficial(cls, v: str | None) -> str | None:
        if v is None or v == "":
            return v
        rubrica_norm = v.strip().lower()
        rubricas_oficiais = ("missoes_trabalho", "manutencao_projetos", "bolsas")
        if rubrica_norm not in rubricas_oficiais:
            raise ValueError(
                f"Rubrica '{v}' não permitida pelo Edital CAPES nº 13/2025. "
                f"Use uma das 3 rubricas oficiais: {', '.join(rubricas_oficiais)}."
            )
        return rubrica_norm

    @model_validator(mode="after")
    def validar_instrumento_por_nivel(self):
        if not self.instrumento_repasse:
            self.instrumento_repasse = "ted" if self.nivel == "comite_gestor" else "auxpe"
        else:
            inst = self.instrumento_repasse.strip().lower()
            if self.nivel == "comite_gestor" and inst == "auxpe":
                raise ValueError(
                    "Nível 'comite_gestor' deve utilizar instrumento 'ted' ou 'convenio', não 'auxpe'."
                )
            if self.nivel in ("tema", "projeto") and inst in ("ted", "ted_simec", "convenio"):
                raise ValueError(
                    f"Nível '{self.nivel}' deve utilizar instrumento 'auxpe' (Manual AUXPE)."
                )
        if not self.tipo_recurso_auxpe:
            if self.nivel == "comite_gestor":
                self.tipo_recurso_auxpe = "ted_convenio"
            elif self.rubrica == "bolsas":
                self.tipo_recurso_auxpe = "bolsas"
            else:
                self.tipo_recurso_auxpe = "custeio_auxpe"
        return self


class OrcamentoUpdate(BaseModel):
    """Campos permitidos para atualização parcial de orçamento."""

    ano_exercicio: int | None = None
    rubrica: str | None = None
    aprovado: float | None = None
    executado: float | None = None
    solicitado: float | None = None
    valor_empenhado: float | None = None
    fonte_nome: str | None = None
    instrumento_repasse: str | None = None
    natureza_despesa: str | None = None
    coordenador: str | None = None
    papel: str | None = None
    nivel: str | None = None
    instituicao_id: str | None = None
    tema_id: str | None = None
    projeto_id: str | None = None
    tema: str | None = None
    ies: str | None = None
    missao_parametros: dict[str, Any] | None = None
    arquivo_id: UUID | None = None

    @field_validator("rubrica")
    @classmethod
    def validar_rubrica_oficial(cls, v: str | None) -> str | None:
        if v is None or v == "":
            return v
        rubrica_norm = v.strip().lower()
        rubricas_oficiais = ("missoes_trabalho", "manutencao_projetos", "bolsas")
        if rubrica_norm not in rubricas_oficiais:
            raise ValueError(
                f"Rubrica '{v}' não permitida pelo Edital CAPES nº 13/2025. "
                f"Use uma das 3 rubricas oficiais: {', '.join(rubricas_oficiais)}."
            )
        return rubrica_norm

    @model_validator(mode="after")
    def validar_instrumento_por_nivel(self):
        if self.nivel is not None and self.instrumento_repasse is not None:
            inst = self.instrumento_repasse.strip().lower()
            if self.nivel == "comite_gestor" and inst == "auxpe":
                raise ValueError(
                    "Nível 'comite_gestor' deve utilizar instrumento 'ted' ou 'convenio', não 'auxpe'."
                )
            if self.nivel in ("tema", "projeto") and inst in ("ted", "ted_simec", "convenio"):
                raise ValueError(
                    f"Nível '{self.nivel}' deve utilizar instrumento 'auxpe' (Manual AUXPE)."
                )
        return self


class OrcamentoResponse(OrcamentoBase):
    """Retorno completo da linha orçamentária persistida."""

    id: str
    rede_id: str

    model_config = ConfigDict(from_attributes=True)


class OrcamentoResumo(BaseModel):
    """Consolidação e balanço orçamentário da rede."""

    total_solicitado: float
    total_aprovado: float
    total_empenhado: float
    total_executado: float
    saldo_remanescente: float
    percentual_executado: float
    por_rubrica: dict[str, dict[str, float]]
    por_exercicio: dict[str, dict[str, float]]
    total_comite_gestor: float = 0.0
    total_temas_projetos: float = 0.0
    teto_global_gaia: float = 62394416.28
    percentual_teto_global: float = 0.0
    por_ies: dict[str, dict[str, float]] = Field(default_factory=dict)
    indice_equidade_ies: float = 100.0


# ── Execução financeira (registrarRepasse, registrarDespesa, corrigirLancamento) ──


class ParcelaPayload(BaseModel):
    numero: int
    valor: float
    data_recebimento: str | None = None
    liberada: bool | None = False
    extrato_bancario_parcial: str | None = None
    relatorio_execucao: str | None = None


class ItemCronogramaPayload(BaseModel):
    exercicio: int
    valor: float
    quantidade_dias: int | None = None


class VigenciaPayload(BaseModel):
    inicio: str
    fim: str


class RegistrarRepassePayload(BaseModel):
    rede: str
    tipo_instrumento: str
    numero_processo: str
    numero_auxpe: str | None = None
    ies: str | None = None
    projeto_id: str | None = None
    fonte: str | None = None
    valor_total: float | None = None
    vigencia: VigenciaPayload
    prazo_prestacao_contas: str
    parcelas: list[ParcelaPayload] | None = None
    cronograma_desembolso: list[ItemCronogramaPayload] | None = None
    situacao: str | None = None
    anexos_formalizacao: list[str | UUID | dict[str, Any]] | None = None
    motivo: str | None = None


class FavorecidoPayload(BaseModel):
    tipo_documento: str
    documento: str
    nome: str


class ComprovantePayload(BaseModel):
    arquivo_id: str | UUID | None = None
    arquivo: str | UUID | None = None
    formato: str | None = "pdf"

    @model_validator(mode="before")
    @classmethod
    def sincronizar_arquivo(cls, data: Any):
        if isinstance(data, str | UUID):
            s = str(data).strip()
            return {"arquivo": s, "arquivo_id": s, "formato": "pdf"}
        if isinstance(data, dict):
            arq = data.get("arquivo_id") or data.get("id") or data.get("arquivo")
            if arq is not None:
                s = str(arq).strip()
                data["arquivo"] = s
                data["arquivo_id"] = s
        return data


class RegistrarDespesaPayload(BaseModel):
    rede: str
    repasse_id: str
    orcamento_id: str | None = None
    exercicio: int | None = None
    fonte: str | None = None
    nivel: str | None = None
    rubrica: str | None = None
    escopo: str | None = None
    nome: str | None = None
    ies: str | None = None
    valor: float
    data_despesa: str
    favorecido: FavorecidoPayload
    numero_comprovante: str
    forma_pagamento: str
    tipo_despesa: str
    subtipo_despesa: str | None = None
    natureza_despesa: str | None = None
    descricao: str | None = None
    comprovante_despesa: ComprovantePayload | str | UUID | list[str | UUID] | None = None
    comprovante_despesa_id: str | UUID | list[str | UUID] | None = None
    comprovante_viagem: dict[str, Any] | str | UUID | list[str | UUID] | None = None
    pesquisa_preco: dict[str, Any] | str | UUID | list[str | UUID] | None = None
    declaracao_ausencia_parentesco: bool | None = None

    @model_validator(mode="before")
    @classmethod
    def sincronizar_comprovante_despesa(cls, data: Any):
        if isinstance(data, dict):
            comp_id = data.get("comprovante_despesa_id")
            if comp_id is not None and not data.get("comprovante_despesa"):
                data["comprovante_despesa"] = (
                    ",".join(str(x).strip() for x in comp_id if x is not None)
                    if isinstance(comp_id, list)
                    else str(comp_id).strip()
                )
        return data

    projeto_id: str | None = None
    pedido_id: str | None = None
    sequencia: str | None = None
    justificativa_exercicio: str | None = None
    permitir_estouro: bool | None = False
    justificativa_estouro: str | None = None


class CorrigirLancamentoPayload(BaseModel):
    rede: str
    colecao: str
    id: str
    campos: dict[str, Any] | None = None
    cancelar: bool | None = False
    motivo: str
    permitir_estouro: bool | None = False


# ── Orçamento por Envelope (novo modelo simplificado) ─────────────────────


class LinhaRateioPayload(BaseModel):
    tema: str | None = None
    rubrica: str | None = None
    ano: int | None = None
    valor: float = 0.0


class OrcamentoEnvelopeCreate(BaseModel):
    """Payload simplificado para cadastro de orçamento por agência financiadora."""

    agenciaFinanciadora: str = Field(
        ..., description="Nome da agência: 'CAPES', 'CNPq', 'FAPESP', etc."
    )
    valorTotalAprovado: float = Field(..., gt=0, description="Valor total aprovado em reais")
    vigenciaInicio: str | None = Field(
        None, description="Início da vigência no formato AAAA-MM (ex: '2026-06')"
    )
    vigenciaFim: str | None = Field(
        None, description="Fim da vigência no formato AAAA-MM (ex: '2031-05')"
    )
    linhas: list[LinhaRateioPayload] | None = Field(
        None, description="Linhas de rateio (tema/rubrica/ano/valor)"
    )


class OrcamentoEnvelopeUpdate(BaseModel):
    """Campos atualizáveis em um envelope orçamentário."""

    agenciaFinanciadora: str | None = None
    valorTotalAprovado: float | None = Field(None, gt=0)
    vigenciaInicio: str | None = None
    vigenciaFim: str | None = None
    linhas: list[LinhaRateioPayload] | None = None


class OrcamentoEnvelopeResponse(BaseModel):
    """Retorno completo de um envelope orçamentário."""

    id: str
    rede_id: str
    agenciaFinanciadora: str
    valorTotalAprovado: float
    vigenciaInicio: str | None
    vigenciaFim: str | None
    fonte: str
    fonte_nome: str
    aprovado: float
    exercicio: int | None
    linhas: list[dict]

    model_config = ConfigDict(from_attributes=False)


# ── Contrapartidas Institucionais e Aportes das FAPs ────────────────────────


MAPA_CONTRAPARTIDAS_GAIA: dict[str, str] = {
    "temas_internacionais_letivas": "I_ATIVIDADES_LETIVAS_INT",
    "i_atividades_letivas_int": "I_ATIVIDADES_LETIVAS_INT",
    "paginas_ppg_outros_idiomas": "II_PAGINAS_PPG_LE",
    "ii_paginas_ppg_le": "II_PAGINAS_PPG_LE",
    "treinamento_capacitacao": "III_CAPACITACAO_EQUIPE",
    "iii_capacitacao_equipe": "III_CAPACITACAO_EQUIPE",
    "acolhimento_visitantes": "IV_ACOLHIMENTO_VISITANTES",
    "iv_acolhimento_visitantes": "IV_ACOLHIMENTO_VISITANTES",
    "compartilhamento_capacitacao_linguistica": "V_COMPARTILHAMENTO_IDIOMAS",
    "v_compartilhamento_idiomas": "V_COMPARTILHAMENTO_IDIOMAS",
}


class ContrapartidaCreate(BaseModel):
    """Payload para criação de contrapartida institucional de uma IES."""

    ies: str = Field(..., min_length=1, description="Sigla da IES participante")
    tipo: str = Field(..., min_length=1, description="Tipo de contrapartida")
    codigo_contrapartida: str | None = Field(
        None,
        description=(
            "Código oficial da contrapartida institucional "
            "(ver CodigoContrapartidaEnum: I_ATIVIDADES_LETIVAS_INT a VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS)"
        ),
    )
    descricao: str = Field(..., min_length=2, description="Descrição da contrapartida")
    valor_estimado: float = Field(0, ge=0, description="Valor financeiro estimado")
    exercicio: int = Field(..., ge=2000, le=2100, description="Ano de exercício")
    responsavel: str | None = None
    status: str = Field(
        "ofertada", description="'ofertada', 'em_execucao', 'cumprida', 'nao_cumprida'"
    )
    comprovacao: str | None = None
    arquivo_url: str | None = None
    tema_id: str | None = None
    arquivo_id: UUID | None = None

    @model_validator(mode="before")
    @classmethod
    def normalizar_ies_contrapartida(cls, data: Any):
        if isinstance(data, dict):
            if not data.get("ies") and data.get("instituicao_id"):
                data["ies"] = data["instituicao_id"]
            if not data.get("arquivo_url") and data.get("arquivo"):
                arq = data["arquivo"]
                if isinstance(arq, dict):
                    data["arquivo_url"] = arq.get("url") or arq.get("caminho") or ""
                elif isinstance(arq, str):
                    data["arquivo_url"] = arq
            tipo_raw = str(data.get("tipo") or "").strip().lower()
            cod_raw = (
                str(data.get("codigo_contrapartida") or data.get("codigo_contrapartida_gaia") or "")
                .strip()
                .lower()
            )
            cod_norm = MAPA_CONTRAPARTIDAS_GAIA.get(cod_raw) or MAPA_CONTRAPARTIDAS_GAIA.get(
                tipo_raw
            )
            if cod_norm:
                data["codigo_contrapartida"] = cod_norm
            elif data.get("codigo_contrapartida") is None and data.get("codigo_contrapartida_gaia"):
                data["codigo_contrapartida"] = data["codigo_contrapartida_gaia"]
        return data


class ContrapartidaResponse(BaseModel):
    """Retorno de contrapartida institucional."""

    id: UUID
    rede_id: str
    ies: str
    tipo: str
    codigo_contrapartida: str | None = None
    descricao: str
    valor_estimado: float
    exercicio: int
    responsavel: str | None = None
    status: str
    comprovacao: str | None = None
    arquivo_url: str | None = None
    tema_id: str | None = None
    arquivo_id: UUID | None = None
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class FapCreate(BaseModel):
    """Payload para criação de aporte de Fundação de Amparo à Pesquisa (FAP)."""

    fap: str = Field(..., min_length=2, description="Sigla/nome da FAP (ex: FAPEG, FAPESP)")
    ies_beneficiaria: str = Field(..., min_length=1, description="Sigla da IES beneficiária")
    itens_fomentados: list[str] | None = Field(
        None, description="Itens fomentados pela FAP (ver ItemFomentoFapEnum)"
    )
    valor_estimado: float = Field(0, ge=0)
    valor_repassado: float | None = Field(0, ge=0)
    valor_executado: float | None = Field(0, ge=0)
    exercicio: int = Field(..., ge=2000, le=2100)
    status: str = Field("vigente", description="'negociacao', 'vigente', 'encerrado'")

    @field_validator("itens_fomentados", mode="before")
    @classmethod
    def normalizar_itens_fomentados(cls, v):
        if isinstance(v, str):
            return [x.strip() for x in v.split(",") if x.strip()]
        return v


class FapResponse(BaseModel):
    """Retorno de aporte de FAP."""

    id: UUID
    rede_id: str
    fap: str
    ies_beneficiaria: str
    itens_fomentados: list[str] | None = Field(
        None, description="Itens fomentados pela FAP (ver ItemFomentoFapEnum)"
    )
    valor_estimado: float
    valor_repassado: float | None = 0
    valor_executado: float | None = 0
    exercicio: int
    status: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


# ── Cotas de Bolsas (bolsas_cotas) ─────────────────────────────────────────────


class BolsaCotaBase(BaseModel):
    """Atributos de cota planejada de bolsa de mobilidade."""

    ies: str | None = None
    tema: str | None = None
    projeto_id: str | None = None
    ano: int | None = None
    modalidade: str | None = None
    destino: str | None = None
    duracao_meses: int | None = None
    quantidade: int | None = None
    valor_unitario: float | None = None
    valor_total: float | None = None
    valor_original_aprovado: float | None = None
    alocacao_instancia: str | None = None
    alocacao_tema: str | None = None
    alocacao_projeto_id: str | None = None

    model_config = ConfigDict(extra="ignore")

    @field_validator(
        "ano",
        "duracao_meses",
        "quantidade",
        "valor_unitario",
        "valor_total",
        "valor_original_aprovado",
        mode="before",
    )
    @classmethod
    def _vazio_para_none(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v


class BolsaCotaCreate(BolsaCotaBase):
    pass


class BolsaCotaUpdate(BolsaCotaBase):
    pass


class BolsaCotaResponse(BolsaCotaBase):
    id: UUID
    rede_id: str
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
