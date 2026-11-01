# -*- coding: utf-8 -*-
"""
relatorios.py — Schemas Pydantic para os 5 Tipos de Relatórios de Prestação de Contas do Edital CAPES-Global.edu.
Inclui estruturas de dados para cálculo de completude (% de preenchimento) e exportação.
"""

from typing import Optional, List, Dict, Any
from datetime import date, datetime
from enum import Enum
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, field_validator


# ── 1. Enums Oficiais ────────────────────────────────────────────────────────

class TipoRelatorioPrestacaoEnum(str, Enum):
    PRESTACAO_CONTAS_FINANCEIRA = "PRESTACAO_CONTAS_FINANCEIRA"
    RELATORIO_ANUAL_MONITORAMENTO = "RELATORIO_ANUAL_MONITORAMENTO"
    AVALIACAO_INTERMEDIARIA = "AVALIACAO_INTERMEDIARIA"
    AVALIACAO_FINAL = "AVALIACAO_FINAL"
    INDICADORES_EVOLUCAO = "INDICADORES_EVOLUCAO"


class StatusRelatorioEnum(str, Enum):
    PENDENTE = "PENDENTE"
    EM_PREENCHIMENTO = "EM_PREENCHIMENTO"
    CONCLUIDO = "CONCLUIDO"
    ENVIADO = "ENVIADO"
    APROVADO = "APROVADO"


class FormatoExportacaoEnum(str, Enum):
    JSON = "json"
    CSV = "csv"
    XLSX = "xlsx"
    PDF = "pdf"


# ── 2. Estruturas Específicas dos 5 Relatórios (Edital CAPES) ────────────────

# 1. Prestação de Contas Financeira (Anual e Final)
class CusteioInstitucionalSchema(BaseModel):
    comprovantes_ted: Optional[Any] = Field(None, description="Comprovantes de repasse TED entre IES Coordenadora e Associadas")
    execucao_orcamentaria: Optional[Any] = Field(None, description="Planilha/Demonstrativo de execução orçamentária detalhada")
    notas_fiscais: Optional[Any] = Field(None, description="Notas fiscais e comprovantes de despesas correntes institucionais")
    recibos_eventos: Optional[Any] = Field(None, description="Recibos e despesas de organização de eventos no campus")


class CusteioTemasProjetosSchema(BaseModel):
    extratos_bancarios: Optional[Any] = Field(None, description="Extratos bancários da conta específica AUXPE/cartão pesquisador")
    recibos_missoes: Optional[Any] = Field(None, description="Recibos e diárias de missões de trabalho (7 a 20 dias, passagens e seguro saúde)")
    nfs_consumo: Optional[Any] = Field(None, description="Notas fiscais de materiais de consumo e serviços vinculados aos temas")


class BolsasMobilidadeSchema(BaseModel):
    relatorios_frequencia: Optional[Any] = Field(None, description="Relatórios mensais de frequência dos bolsistas de mobilidade")
    atividades_individuais: Optional[Any] = Field(None, description="Relatórios finais de atividades individuais dos bolsistas")
    comprovantes_embarque_homologados: Optional[Any] = Field(None, description="Comprovantes de embarque homologados pelos coordenadores")


class PrestacaoContasFinanceiraConteudo(BaseModel):
    custeio_institucional: CusteioInstitucionalSchema = Field(default_factory=CusteioInstitucionalSchema)
    custeio_temas_projetos_auxpe: CusteioTemasProjetosSchema = Field(default_factory=CusteioTemasProjetosSchema)
    bolsas_mobilidade: BolsasMobilidadeSchema = Field(default_factory=BolsasMobilidadeSchema)


# 2. Relatórios Anuais de Monitoramento (Anos 1 e 3)
class RelatorioAnualMonitoramentoConteudo(BaseModel):
    andamento_fisico_academico: Optional[str] = Field(None, description="Texto descritivo do progresso acadêmico por Tema e Projeto")
    missoes_eventos_realizados: Optional[Any] = Field(None, description="Relacionamento com as tabelas de Mobilidade e IaH no período")
    demonstrativo_financeiro_sintetico: Optional[Any] = Field(None, description="Comparativo sintético entre orçado e executado")
    atualizacao_producao_intelectual: Optional[Any] = Field(None, description="Relacionamento com produções contendo o crédito obrigatório à CAPES")


# 3. Avaliação Intermediária (Ano 2)
class AvaliacaoIntermediariaConteudo(BaseModel):
    relatorio_consolidado_anos_1_2: Optional[str] = Field(None, description="Texto de avanço consolidado das metas dos anos 1 e 2")
    matriz_metas: Optional[Any] = Field(None, description="Cálculo automatizado garantindo cumprimento >= 80% do Plano de Ação inicial")
    relatorio_reducao_assimetrias: Optional[str] = Field(None, description="Texto e dados comprobatórios de distribuição equitativa entre as IES")
    parecer_governanca: Optional[str] = Field(None, description="Autoavaliação do Comitê Gestor e gestão/mitigação de riscos")


# 4. Avaliação Final (Ano 5)
class AvaliacaoFinalConteudo(BaseModel):
    relatorio_final_consolidado: Optional[str] = Field(None, description="Síntese conclusiva de impacto dos 5 anos de projeto")
    balanco_final_metas: Optional[Any] = Field(None, description="Atingimento global consolidado de metas (>= 80%)")
    destaques_impacto_produtos: Optional[Any] = Field(None, description="Consolidação de patentes, artigos e dupla titulação gerados na rede")
    relatorio_sustentabilidade: Optional[str] = Field(None, description="Estratégia e plano de sustentabilidade institucional pós-CAPES")


# 5. Formulário de Indicadores de Evolução (Anexo III)
class IndicadoresEvolucaoConteudo(BaseModel):
    disciplinas_lingua_estrangeira: Optional[Any] = Field(None, description="Comparativo Linha de Base (2017-2024) vs. Execução atual de disciplinas IoC")
    eventos_iah: Optional[Any] = Field(None, description="Eventos internacionais realizados no campus local")
    mobilidades_continente: Optional[Any] = Field(None, description="Distribuição de mobilidades de saída e entrada por continente")
    novos_acordos_cooperacao: Optional[Any] = Field(None, description="Novos acordos e parcerias internacionais firmados na vigência")
    projetos_inovacao_sociedade: Optional[Any] = Field(None, description="Parcerias não acadêmicas e projetos de impacto tecnológico/social")


# ── 3. Schemas de Status e Cálculo de Completude ────────────────────────────

class ItemStatusRelatorio(BaseModel):
    tipo_relatorio: TipoRelatorioPrestacaoEnum
    titulo: str
    ano_referencia: Optional[int] = None
    prazo_limite: Optional[date] = None
    status: StatusRelatorioEnum
    campos_preenchidos: int
    campos_totais: int
    percentual_completude: float = Field(..., description="Percentual de preenchimento de 0.0 a 100.0%")
    itens_pendentes: List[str] = Field(default_factory=list, description="Lista de campos obrigatórios ainda não preenchidos")


class StatusRelatoriosResponse(BaseModel):
    rede_id: str
    completude_global: float = Field(..., description="Média geral de completude de todas as peças de prestação de contas")
    total_relatorios: int
    relatorios_concluidos: int
    relatorios: List[ItemStatusRelatorio]


# ── 4. Schemas de Gravação e Leitura ────────────────────────────────────────

class SalvarRelatorioPayload(BaseModel):
    conteudo: Dict[str, Any] = Field(..., description="Dicionário com o conteúdo dos campos do relatório")
    status: Optional[StatusRelatorioEnum] = None
    ano_referencia: Optional[int] = None
    prazo_limite: Optional[date] = None


class RelatorioDetalheResponse(BaseModel):
    id: UUID
    rede_id: str
    tipo_relatorio: TipoRelatorioPrestacaoEnum
    titulo: Optional[str] = None
    ano_referencia: Optional[int] = None
    prazo_limite: Optional[date] = None
    status: StatusRelatorioEnum
    conteudo: Dict[str, Any]
    percentual_completude: float
    campos_preenchidos: int
    campos_totais: int
    itens_pendentes: List[str] = []
    criado_em: Optional[datetime] = None
    atualizado_em: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


# ── 5. Schemas Legados (Preservados para Compatibilidade) ───────────────────

class GerarCronogramaPayload(BaseModel):
    rede: str = Field(..., description="Slug da rede")


class GerarCronogramaResponse(BaseModel):
    ok: bool = True
    relatorios: List[str] = Field(..., description="IDs dos relatórios gerados")


class EnvioRelatorioPayload(BaseModel):
    rede: str
    relatorio_id: str
    protocolo_sei: str
    arquivo: str
    data_envio: Optional[str] = None
    percentual_metas_cumpridas: Optional[float] = None
    justificativa_nao_execucao: Optional[str] = None
    observacoes: Optional[str] = None


class ParecerRelatorioPayload(BaseModel):
    rede: str
    relatorio_id: str
    resultado: str = Field(..., description="aprovado | com_pendencia | reprovado")
    parecer_capes: str
    pendencias: Optional[List[str]] = None
    prazo_resposta: Optional[str] = None
    data_parecer: Optional[str] = None


class DevolucaoRelatorioPayload(BaseModel):
    rede: str
    relatorio_id: str
    valor: float
    motivo: str
    data: Optional[str] = None
    comprovante: Optional[str] = None
    numero_gru: Optional[str] = None
