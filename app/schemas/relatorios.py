# -*- coding: utf-8 -*-
"""
relatorios.py — Schemas Pydantic para os 5 Tipos de Relatórios de Prestação de Contas do Edital CAPES-Global.edu.
Inclui estruturas de dados para cálculo de completude (% de preenchimento) e exportação.
"""

from datetime import date, datetime
from enum import StrEnum
from typing import Annotated, Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


# ── 1. Enums Oficiais ────────────────────────────────────────────────────────


class TipoRelatorioPrestacaoEnum(StrEnum):
    PRESTACAO_CONTAS_ANUAL = "PRESTACAO_CONTAS_ANUAL"
    PRESTACAO_CONTAS_FINAL = "PRESTACAO_CONTAS_FINAL"
    PRESTACAO_CONTAS_FINANCEIRA = "PRESTACAO_CONTAS_FINANCEIRA"
    RELATORIO_ANUAL_MONITORAMENTO = "RELATORIO_ANUAL_MONITORAMENTO"
    AVALIACAO_INTERMEDIARIA = "AVALIACAO_INTERMEDIARIA"
    AVALIACAO_FINAL = "AVALIACAO_FINAL"
    INDICADORES_EVOLUCAO = "INDICADORES_EVOLUCAO"


class StatusRelatorioEnum(StrEnum):
    PENDENTE = "PENDENTE"
    EM_PREENCHIMENTO = "EM_PREENCHIMENTO"
    CONCLUIDO = "CONCLUIDO"
    ENVIADO = "ENVIADO"
    APROVADO = "APROVADO"


class FormatoExportacaoEnum(StrEnum):
    JSON = "json"
    CSV = "csv"
    XLSX = "xlsx"
    PDF = "pdf"


# ── 2. Estruturas Específicas dos 5 Relatórios (Edital CAPES) ────────────────


# 1. Prestação de Contas Financeira (Anual e Final)
class CusteioInstitucionalSchema(BaseModel):
    comprovantes_ted: Any | None = Field(
        None, description="Comprovantes de repasse TED entre IES Coordenadora e Associadas"
    )
    execucao_orcamentaria: Any | None = Field(
        None, description="Planilha/Demonstrativo de execução orçamentária detalhada"
    )
    notas_fiscais: Any | None = Field(
        None, description="Notas fiscais e comprovantes de despesas correntes institucionais"
    )
    recibos_eventos: Any | None = Field(
        None, description="Recibos e despesas de organização de eventos no campus"
    )


class CusteioTemasProjetosSchema(BaseModel):
    extratos_bancarios: Any | None = Field(
        None, description="Extratos bancários da conta específica AUXPE/cartão pesquisador"
    )
    recibos_missoes: Any | None = Field(
        None,
        description="Recibos e diárias de missões de trabalho (7 a 20 dias, passagens e seguro saúde)",
    )
    nfs_consumo: Any | None = Field(
        None, description="Notas fiscais de materiais de consumo e serviços vinculados aos temas"
    )


class BolsasMobilidadeSchema(BaseModel):
    relatorios_frequencia: Any | None = Field(
        None, description="Relatórios mensais de frequência dos bolsistas de mobilidade"
    )
    atividades_individuais: Any | None = Field(
        None, description="Relatórios finais de atividades individuais dos bolsistas"
    )
    comprovantes_embarque_homologados: Any | None = Field(
        None, description="Comprovantes de embarque homologados pelos coordenadores"
    )


class PrestacaoContasFinanceiraConteudo(BaseModel):
    custeio_institucional: CusteioInstitucionalSchema = Field(
        default_factory=CusteioInstitucionalSchema
    )
    custeio_temas_projetos_auxpe: CusteioTemasProjetosSchema = Field(
        default_factory=CusteioTemasProjetosSchema
    )
    bolsas_mobilidade: BolsasMobilidadeSchema = Field(default_factory=BolsasMobilidadeSchema)


class RecursoOutraFonteItem(BaseModel):
    """Linha da planilha de recursos de outras fontes aplicados no exercício (Edital 6.8 / F-24)."""

    fonte: str = Field(
        ..., description="Nome da fonte financiadora (FAP, IES, internacional, etc.)"
    )
    ies: str | None = None
    rubrica: str | None = None
    exercicio: int | None = None
    valor_aprovado: float = 0.0
    valor_executado: float = 0.0
    observacao: str | None = None


# 2. Relatórios Anuais de Monitoramento (Anos 1 e 3)
class RelatorioAnualMonitoramentoConteudo(BaseModel):
    andamento_fisico_academico: str | None = Field(
        None, description="Texto descritivo do progresso acadêmico por Tema e Projeto"
    )
    missoes_eventos_realizados: Any | None = Field(
        None, description="Relacionamento com as tabelas de Mobilidade e IaH no período"
    )
    demonstrativo_financeiro_sintetico: Any | None = Field(
        None, description="Comparativo sintético entre orçado e executado"
    )
    atualizacao_producao_intelectual: Any | None = Field(
        None, description="Relacionamento com produções contendo o crédito obrigatório à CAPES"
    )
    recursos_outras_fontes: list[RecursoOutraFonteItem] | None = Field(
        None,
        description="Planilha de recursos de outras fontes aplicados no período (Edital 13/2025 item 6.8 / F-24)",
    )


# 3. Avaliação Intermediária (Ano 2)
class AvaliacaoIntermediariaConteudo(BaseModel):
    relatorio_consolidado_anos_1_2: str | None = Field(
        None, description="Texto de avanço consolidado das metas dos anos 1 e 2"
    )
    matriz_metas: Any | None = Field(
        None,
        description="Cálculo automatizado garantindo cumprimento >= 80% do Plano de Ação inicial",
    )
    relatorio_reducao_assimetrias: str | None = Field(
        None, description="Texto e dados comprobatórios de distribuição equitativa entre as IES"
    )
    parecer_governanca: str | None = Field(
        None, description="Autoavaliação do Comitê Gestor e gestão/mitigação de riscos"
    )


# 4. Avaliação Final (Ano 5)
class AvaliacaoFinalConteudo(BaseModel):
    relatorio_final_consolidado: str | None = Field(
        None, description="Síntese conclusiva de impacto dos 5 anos de projeto"
    )
    balanco_final_metas: Any | None = Field(
        None, description="Atingimento global consolidado de metas (>= 80%)"
    )
    destaques_impacto_produtos: Any | None = Field(
        None, description="Consolidação de patentes, artigos e dupla titulação gerados na rede"
    )
    relatorio_sustentabilidade: str | None = Field(
        None, description="Estratégia e plano de sustentabilidade institucional pós-CAPES"
    )


# 5. Formulário de Indicadores de Evolução (Anexo III — 7 Dimensões)
class IndicadoresEvolucaoConteudo(BaseModel):
    governanca_compromisso_institucional: Any | None = Field(
        None,
        description="Dimensão 1: Governança, infraestrutura de RI, PEI, riscos e comunicação",
    )
    novos_acordos_cooperacao: Any | None = Field(
        None,
        description="Dimensão 2: Novos acordos e parcerias internacionais firmados na vigência",
    )
    disciplinas_lingua_estrangeira: Any | None = Field(
        None,
        description="Dimensão 3: Comparativo Linha de Base (2017-2024) vs. Execução atual de disciplinas IoC",
    )
    eventos_iah: Any | None = Field(
        None, description="Dimensão 4: Eventos internacionais realizados no campus local"
    )
    mobilidades_continente: Any | None = Field(
        None,
        description="Dimensão 5: Distribuição de mobilidades de saída e entrada por continente",
    )
    producao_intelectual_internacionalizada: Any | None = Field(
        None,
        description="Dimensão 6: Produção intelectual internacionalizada, coautoria e crédito CAPES",
    )
    projetos_inovacao_sociedade: Any | None = Field(
        None,
        description="Dimensão 7: Parcerias não acadêmicas e projetos de impacto tecnológico/social",
    )


class ConteudoPrestacaoFinanceiraWrapper(PrestacaoContasFinanceiraConteudo):
    tipo_relatorio: Literal[
        "PRESTACAO_CONTAS_FINANCEIRA", "PRESTACAO_CONTAS_ANUAL", "PRESTACAO_CONTAS_FINAL"
    ] = "PRESTACAO_CONTAS_FINANCEIRA"
    model_config = ConfigDict(extra="allow")


class ConteudoRelatorioAnualWrapper(RelatorioAnualMonitoramentoConteudo):
    tipo_relatorio: Literal["RELATORIO_ANUAL_MONITORAMENTO"] = "RELATORIO_ANUAL_MONITORAMENTO"
    model_config = ConfigDict(extra="allow")


class ConteudoAvaliacaoIntermediariaWrapper(AvaliacaoIntermediariaConteudo):
    tipo_relatorio: Literal["AVALIACAO_INTERMEDIARIA"] = "AVALIACAO_INTERMEDIARIA"
    model_config = ConfigDict(extra="allow")


class ConteudoAvaliacaoFinalWrapper(AvaliacaoFinalConteudo):
    tipo_relatorio: Literal["AVALIACAO_FINAL"] = "AVALIACAO_FINAL"
    model_config = ConfigDict(extra="allow")


class ConteudoIndicadoresEvolucaoWrapper(IndicadoresEvolucaoConteudo):
    tipo_relatorio: Literal["INDICADORES_EVOLUCAO"] = "INDICADORES_EVOLUCAO"
    model_config = ConfigDict(extra="allow")


ConteudoRelatorioTipado = Annotated[
    ConteudoPrestacaoFinanceiraWrapper
    | ConteudoRelatorioAnualWrapper
    | ConteudoAvaliacaoIntermediariaWrapper
    | ConteudoAvaliacaoFinalWrapper
    | ConteudoIndicadoresEvolucaoWrapper,
    Field(discriminator="tipo_relatorio"),
]


class EnvelopeConteudoRelatorioTipado(BaseModel):
    """União discriminada validando `conteudo` conforme `tipo_relatorio` (J-02)."""

    payload: ConteudoRelatorioTipado


def validar_conteudo_relatorio_tipado(
    tipo_relatorio: TipoRelatorioPrestacaoEnum | str, conteudo: dict[str, Any] | None
) -> dict[str, Any]:
    """Valida e normaliza o corpo `conteudo` de acordo com o `tipo_relatorio` via união discriminada (J-02)."""
    tipo_str = (
        (
            tipo_relatorio.value
            if isinstance(tipo_relatorio, TipoRelatorioPrestacaoEnum)
            else str(tipo_relatorio)
        )
        .strip()
        .upper()
    )
    tipo_str = _ALIASES_TIPO_RELATORIO.get(tipo_str, tipo_str)
    bruto = dict(conteudo or {})
    envelope = EnvelopeConteudoRelatorioTipado.model_validate(
        {"payload": {**bruto, "tipo_relatorio": tipo_str}}
    )
    dumped = envelope.payload.model_dump(exclude={"tipo_relatorio"}, exclude_none=True)
    return dumped


# ── 3. Schemas de Status e Cálculo de Completude ────────────────────────────


class ItemStatusRelatorio(BaseModel):
    tipo_relatorio: TipoRelatorioPrestacaoEnum
    titulo: str
    ano_referencia: int | None = None
    prazo_limite: date | None = None
    status: StatusRelatorioEnum
    campos_preenchidos: int
    campos_totais: int
    percentual_completude: float = Field(
        ..., description="Percentual de preenchimento de 0.0 a 100.0%"
    )
    itens_pendentes: list[str] = Field(
        default_factory=list, description="Lista de campos obrigatórios ainda não preenchidos"
    )


class StatusRelatoriosResponse(BaseModel):
    rede_id: str
    completude_global: float = Field(
        ..., description="Média geral de completude de todas as peças de prestação de contas"
    )
    total_relatorios: int
    relatorios_concluidos: int
    relatorios: list[ItemStatusRelatorio]


# ── 4. Schemas de Gravação e Leitura ────────────────────────────────────────


class SalvarRelatorioPayload(BaseModel):
    conteudo: dict[str, Any] = Field(
        ..., description="Dicionário com o conteúdo dos campos do relatório"
    )
    status: StatusRelatorioEnum | None = None
    ano_referencia: int | None = None
    prazo_limite: date | None = None


_ALIASES_TIPO_RELATORIO = {
    "FINANCEIRO": "PRESTACAO_CONTAS_FINANCEIRA",
    "PRESTACAO_CONTAS": "PRESTACAO_CONTAS_FINANCEIRA",
    "PRESTACAO_CONTAS_ANUAL": "PRESTACAO_CONTAS_FINANCEIRA",
    "PRESTACAO_CONTAS_FINAL": "PRESTACAO_CONTAS_FINANCEIRA",
    "PRESTACAO_CONTAS_FINANCEIRA": "PRESTACAO_CONTAS_FINANCEIRA",
    "ANUAL": "RELATORIO_ANUAL_MONITORAMENTO",
    "RELATORIO_ANUAL": "RELATORIO_ANUAL_MONITORAMENTO",
    "RELATORIO_ANUAL_MONITORAMENTO": "RELATORIO_ANUAL_MONITORAMENTO",
    "RELATORIO_TECNICO_PARCIAL": "RELATORIO_ANUAL_MONITORAMENTO",
    "RELATORIO_TECNICO_FINAL": "AVALIACAO_FINAL",
    "INTERMEDIARIO": "AVALIACAO_INTERMEDIARIA",
    "AVALIACAO_INTERMEDIARIA": "AVALIACAO_INTERMEDIARIA",
    "FINAL": "AVALIACAO_FINAL",
    "AVALIACAO_FINAL": "AVALIACAO_FINAL",
    "INDICADORES": "INDICADORES_EVOLUCAO",
    "INDICADORES_EVOLUCAO": "INDICADORES_EVOLUCAO",
}

_ALIASES_STATUS_RELATORIO = {
    "PENDENTE": "PENDENTE",
    "RASCUNHO": "EM_PREENCHIMENTO",
    "EM_PREENCHIMENTO": "EM_PREENCHIMENTO",
    "EM_ELABORACAO": "EM_PREENCHIMENTO",
    "EM_ANALISE": "ENVIADO",
    "COM_PENDENCIA": "EM_PREENCHIMENTO",
    "CONCLUIDO": "CONCLUIDO",
    "ENVIADO": "ENVIADO",
    "APROVADO": "APROVADO",
}


def _normalizar_payload_relatorio(data: Any) -> Any:
    if not isinstance(data, dict):
        return data
    out = dict(data)
    if not out.get("tipo_relatorio") and out.get("tipo"):
        out["tipo_relatorio"] = out["tipo"]
    if out.get("tipo_relatorio") is not None:
        raw_tipo = str(out["tipo_relatorio"]).strip().upper()
        out["tipo_relatorio"] = _ALIASES_TIPO_RELATORIO.get(raw_tipo, raw_tipo)
    if out.get("status") is not None:
        raw_status = str(out["status"]).strip().upper()
        out["status"] = _ALIASES_STATUS_RELATORIO.get(raw_status, raw_status)
    if not out.get("prazo_limite") and out.get("prazo"):
        out["prazo_limite"] = out["prazo"]
    if not out.get("arquivo_id") and out.get("arquivo"):
        arq = out["arquivo"]
        out["arquivo_id"] = arq[0] if isinstance(arq, list) and arq else arq
    return out


def _validar_limiar_80_relatorio(percentual: float | None, justificativa: str | None) -> None:
    """Exige justificativa fundamentada quando o cumprimento de metas é inferior a 80% (item 27.3)."""
    sem_justificativa = not (justificativa and justificativa.strip())
    if percentual is not None and percentual < 80.0 and sem_justificativa:
        raise ValueError(
            f"Cumprimento de metas ({percentual:.1f}%) abaixo de 80% exige preenchimento de "
            "'justificativa_nao_execucao' (Edital nº 13/2025 item 27.3 II/III)."
        )


class RelatorioPrestacaoContasCreate(BaseModel):
    """Payload de criação de registro de relatório/prestação de contas."""

    tipo_relatorio: TipoRelatorioPrestacaoEnum = Field(
        ..., description="Tipo oficial do relatório conforme Edital CAPES nº 13/2025"
    )
    ies: str | None = Field(None, description="Sigla da IES responsável pela entrega")
    tema_id: UUID | str | None = Field(None, description="ID do Tema Estratégico vinculado")
    ano_referencia: int | None = Field(None, ge=2020, le=2040, description="Ano de referência")
    titulo: str | None = Field(None, description="Título descritivo do relatório")
    prazo_limite: date | None = Field(None, description="Data-limite de entrega à CAPES")
    status: StatusRelatorioEnum = Field(
        StatusRelatorioEnum.PENDENTE, description="Status atual do relatório"
    )
    arquivo_id: UUID | None = Field(None, description="ID do PDF comprobatório do relatório")
    protocolo_sei: str | None = Field(None, description="Número do protocolo SEI/CAPES")
    data_envio: date | None = Field(None, description="Data efetiva de envio à CAPES")
    justificativa_nao_execucao: str | None = Field(
        None, description="Justificativa fundamentada caso cumprimento de metas < 80%"
    )
    percentual_metas_cumpridas: float | None = Field(
        None, ge=0, le=100, description="Percentual de cumprimento das metas (0 a 100)"
    )
    parecer_capes: str | None = Field(None, description="Parecer/retorno oficial da CAPES")
    pendencias: str | list[str] | None = Field(None, description="Pendências registradas")
    conteudo: dict[str, Any] = Field(
        default_factory=dict, description="Conteúdo estruturado adicional"
    )

    @model_validator(mode="before")
    @classmethod
    def normalizar_aliases(cls, data: Any):
        return _normalizar_payload_relatorio(data)

    @model_validator(mode="after")
    def exigir_justificativa_abaixo_80(self):
        _validar_limiar_80_relatorio(
            self.percentual_metas_cumpridas, self.justificativa_nao_execucao
        )
        self.conteudo = validar_conteudo_relatorio_tipado(self.tipo_relatorio, self.conteudo)
        return self


class RelatorioPrestacaoContasUpdate(BaseModel):
    """Payload de atualização parcial de registro de relatório/prestação de contas."""

    tipo_relatorio: TipoRelatorioPrestacaoEnum | None = None
    ies: str | None = None
    tema_id: UUID | str | None = None
    ano_referencia: int | None = Field(None, ge=2020, le=2040)
    titulo: str | None = None
    prazo_limite: date | None = None
    status: StatusRelatorioEnum | None = None
    arquivo_id: UUID | None = None
    protocolo_sei: str | None = None
    data_envio: date | None = None
    justificativa_nao_execucao: str | None = None
    parecer_capes: str | None = None
    pendencias: str | list[str] | None = None
    conteudo: dict[str, Any] | None = None

    @model_validator(mode="before")
    @classmethod
    def normalizar_aliases(cls, data: Any):
        return _normalizar_payload_relatorio(data)


class RelatorioItemResponse(BaseModel):
    """Registro de relatório serializado (Passo 2.9 — tipagem de POST /api/relatorios/{rede_id})."""

    id: str
    rede_id: str
    ies: str | None = None
    tema_id: UUID | str | None = None
    tipo: str | None = None
    tipo_relatorio: str | None = None
    ano_referencia: int | None = None
    titulo: str | None = None
    prazo: str | None = None
    prazo_limite: str | None = None
    status: str | None = None
    arquivo_id: str | None = None
    percentual_completude: float | None = None
    data_envio: str | None = None
    protocolo_sei: str | None = None
    percentual_metas_cumpridas: float | None = None
    justificativa_nao_execucao: str | None = None
    parecer_capes: str | None = None
    pendencias: list[Any] | dict[str, Any] | None = None
    conteudo: dict[str, Any] | None = None

    model_config = ConfigDict(extra="ignore")


class ExclusaoRelatorioResponse(BaseModel):
    ok: bool = True
    id: str


class RelatorioDetalheResponse(BaseModel):
    id: UUID
    rede_id: str
    tipo_relatorio: TipoRelatorioPrestacaoEnum
    titulo: str | None = None
    ano_referencia: int | None = None
    prazo_limite: date | None = None
    status: StatusRelatorioEnum
    conteudo: dict[str, Any]
    percentual_completude: float
    campos_preenchidos: int
    campos_totais: int
    itens_pendentes: list[str] = []
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


# ── 5. Schemas Legados (Preservados para Compatibilidade) ───────────────────


class GerarCronogramaPayload(BaseModel):
    rede: str = Field(..., description="Slug da rede")


class GerarCronogramaResponse(BaseModel):
    ok: bool = True
    relatorios: list[str] = Field(..., description="IDs dos relatórios gerados")


class EnvioRelatorioPayload(BaseModel):
    rede: str
    relatorio_id: str
    protocolo_sei: str
    arquivo_id: UUID | list[UUID] | None = None
    data_envio: str | None = None
    percentual_metas_cumpridas: float | None = None
    justificativa_nao_execucao: str | None = None
    observacoes: str | None = None

    @model_validator(mode="after")
    def bloquear_envio_sem_80_ou_justificativa(self):
        _validar_limiar_80_relatorio(
            self.percentual_metas_cumpridas, self.justificativa_nao_execucao
        )
        return self


class ParecerRelatorioPayload(BaseModel):
    rede: str
    relatorio_id: str
    resultado: str = Field(..., description="aprovado | com_pendencia | reprovado")
    parecer_capes: str
    pendencias: list[str] | None = None
    prazo_resposta: str | None = None
    data_parecer: str | None = None


class DevolucaoRelatorioPayload(BaseModel):
    rede: str
    relatorio_id: str
    valor: float
    motivo: str
    data: str | None = None
    comprovante_id: UUID | list[UUID] | None = None
    numero_gru: str | None = None
    natureza: str | None = None  # saldo_nao_executado (padrão) | valor_ja_executado (glosa)
