# -*- coding: utf-8 -*-
"""
planejamento.py — Schemas Pydantic para Temas Estratégicos, Planos de Ação e PEI.
"""

import json
from typing import Optional, List, Dict, Any
from datetime import date
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


# ── 1. Temas Estratégicos ───────────────────────────────────────────────────
class TemaBase(BaseModel):
    numero: Optional[int] = Field(None, description="Número ordinal do tema para ordenação")
    coordenador: Optional[str] = Field(None, description="Nome do coordenador do tema (null = pendente)")
    coordenador_id: Optional[str] = Field(None, description="ID do usuário (user_id) coordenador do tema")
    user_id: Optional[str] = Field(None, description="Alias para coordenador_id")
    ods: List[int] = Field(default_factory=list, description="Lista de ODS vinculados (1 a 17)")
    politicas: List[str] = Field(default_factory=list, description="Siglas das políticas públicas do Anexo IV")
    coordenadores: Optional[List[Dict[str, Any]]] = Field(None, description="Histórico de coordenadores")
    grandes_areas: List[str] = Field(default_factory=list, description="Grandes áreas do conhecimento CAPES")
    ies_participantes: List[str] = Field(default_factory=list, description="Siglas das IES participantes")
    justificativa: Optional[str] = Field(None, description="Justificativa da escolha do tema")
    objetivos: Optional[str] = Field(None, description="Objetivos estratégicos do tema")
    ppgs: Optional[List[Dict[str, Any]]] = Field(None, description="PPGs vinculados ao tema")

    @model_validator(mode="before")
    @classmethod
    def sincronizar_coordenador(cls, data: Any):
        if isinstance(data, dict):
            uid = data.get("user_id") or data.get("coordenador_id")
            if uid is not None:
                data["coordenador_id"] = str(uid)
                data["user_id"] = str(uid)
                if not data.get("coordenador"):
                    data["coordenador"] = str(uid)
        return data

    @field_validator("ods", mode="before")
    @classmethod
    def normalizar_ods(cls, v):
        if isinstance(v, str):
            try:
                v = json.loads(v)
            except Exception:
                pass
        return v or []

    @field_validator("politicas", "grandes_areas", "ies_participantes", mode="before")
    @classmethod
    def normalizar_listas_str(cls, v):
        if isinstance(v, str):
            try:
                v = json.loads(v)
            except Exception:
                pass
        return v or []


class TemaCreate(TemaBase):
    nome: str = Field(..., description="Nome do tema (imutável e chave natural da entidade)")


class TemaUpdate(BaseModel):
    numero: Optional[int] = None
    coordenador: Optional[str] = None
    coordenador_id: Optional[str] = None
    user_id: Optional[str] = None
    ods: Optional[List[int]] = None
    politicas: Optional[List[str]] = None
    coordenadores: Optional[List[Dict[str, Any]]] = None
    grandes_areas: Optional[List[str]] = None
    ies_participantes: Optional[List[str]] = None
    justificativa: Optional[str] = None
    objetivos: Optional[str] = None
    ppgs: Optional[List[Dict[str, Any]]] = None


class TemaResponse(TemaBase):
    nome: str
    rede_id: str
    progresso_medio: float = Field(0.0, description="Média do progresso percentual das ações vinculadas")
    total_acoes: int = Field(0, description="Quantidade total de ações cadastradas")

    model_config = ConfigDict(from_attributes=True)


# ── 2. Planos de Ação ───────────────────────────────────────────────────────
class PlanoAcaoBase(BaseModel):
    titulo: Optional[str] = Field("Plano de Ação", description="Título da ação ou plano")
    ies: Optional[str] = Field(None, description="Sigla da IES que executa a ação")
    numero: Optional[int] = Field(None, description="Número sequencial da ação no tema")
    descricao: Optional[str] = Field(None, description="Descrição detalhada da ação")
    tipo: Optional[str] = Field("projeto_pesquisa", description="Tipo da ação (ex: 'missao_tecnica', 'workshop')")
    responsavel: Optional[str] = Field(None, description="Pesquisador ou gestor responsável")
    parceiro: Optional[str] = Field(None, description="Instituição estrangeira parceira")
    status: Optional[str] = Field("em_planejamento", description="'em_planejamento', 'em_execucao', 'concluido', 'cancelado'")
    progresso: int = Field(0, description="Progresso percentual (0 a 100)")
    data_inicio: Optional[date] = Field(None, description="Data de início da execução")
    data_fim: Optional[date] = Field(None, description="Término previsto")
    prazo: Optional[date] = Field(None, description="Data-limite para monitoramento")
    orcamento: Optional[float] = Field(None, description="Valor orçado para a ação em reais")
    ods: List[int] = Field(default_factory=list, description="ODS da Agenda 2030")
    politicas: List[str] = Field(default_factory=list, description="Políticas do Anexo IV")
    reduz_assimetrias: bool = Field(False, description="Se atua na redução de assimetrias regionais")
    justificativa_nao_execucao: Optional[str] = Field(None, description="Justificativa formal quando não cumprida")
    indicadores: Optional[List[Dict[str, Any]]] = Field(None, description="Lista de indicadores da ação")
    # Campos exigidos pela CAPES (estritamente opcionais/nullable)
    justificativa: Optional[str] = Field(None, description="Justificativa estratégica do plano (CAPES)")
    objetivos: Optional[str] = Field(None, description="Objetivos e metas estratégicas do plano (CAPES)")
    alinhamento_ods: Optional[List[int]] = Field(None, description="Alinhamento com ODS da Agenda 2030 (CAPES)")
    acoes_inclusao: Optional[str] = Field(None, description="Ações afirmativas, redução de assimetrias e inclusão (CAPES)")
    indicadores_metas: Optional[List[Dict[str, Any]]] = Field(None, description="Indicadores e metas detalhadas (CAPES)")
    # Plano de Comunicação e Transferência de Conhecimento (CAPES)
    estrategias_comunicacao_externa: Optional[str] = Field(None, description="Estratégias de comunicação externa e divulgação científica (CAPES)")
    mecanismos_transferencia_conhecimento: Optional[str] = Field(None, description="Mecanismos de transferência de conhecimento e tecnologia para a sociedade (CAPES)")

    @field_validator("ods", mode="before")
    @classmethod
    def normalizar_ods_plano(cls, v):
        if isinstance(v, str):
            try:
                v = json.loads(v)
            except Exception:
                pass
        return v or []

    @field_validator("politicas", mode="before")
    @classmethod
    def normalizar_politicas_plano(cls, v):
        if isinstance(v, str):
            try:
                v = json.loads(v)
            except Exception:
                pass
        return v or []


class PlanoAcaoCreate(PlanoAcaoBase):
    tema_nome: str = Field(..., description="Nome do tema ao qual a ação pertence")


class PlanoAcaoUpdate(BaseModel):
    titulo: Optional[str] = None
    ies: Optional[str] = None
    numero: Optional[int] = None
    descricao: Optional[str] = None
    tipo: Optional[str] = None
    responsavel: Optional[str] = None
    parceiro: Optional[str] = None
    status: Optional[str] = None
    progresso: Optional[int] = None
    data_inicio: Optional[date] = None
    data_fim: Optional[date] = None
    prazo: Optional[date] = None
    orcamento: Optional[float] = None
    ods: Optional[List[int]] = None
    politicas: Optional[List[str]] = None
    reduz_assimetrias: Optional[bool] = None
    justificativa_nao_execucao: Optional[str] = None
    indicadores: Optional[List[Dict[str, Any]]] = None
    justificativa: Optional[str] = None
    objetivos: Optional[str] = None
    alinhamento_ods: Optional[List[int]] = None
    acoes_inclusao: Optional[str] = None
    indicadores_metas: Optional[List[Dict[str, Any]]] = None
    estrategias_comunicacao_externa: Optional[str] = None
    mecanismos_transferencia_conhecimento: Optional[str] = None


class PlanoAcaoResponse(PlanoAcaoBase):
    id: UUID
    rede_id: str
    tema_nome: str
    percentual_atingimento: float = Field(0.0, description="Percentual de cumprimento da meta / progresso da ação")
    alerta_abaixo_80_porcento: bool = Field(False, description="Alerta se a execução estiver abaixo de 80% nos marcos de 2 e 5 anos")
    alerta_marco_anos: Optional[str] = Field(None, description="Mensagem de alerta para os marcos de 2 e 5 anos do edital CAPES")

    model_config = ConfigDict(from_attributes=True)

    @model_validator(mode="after")
    def calcular_alerta_80(self):
        prog = float(self.progresso if self.progresso is not None else 0.0)
        self.percentual_atingimento = prog
        if prog < 80.0:
            self.alerta_abaixo_80_porcento = True
            self.alerta_marco_anos = (
                f"Alerta: Execução da ação em {prog}%, abaixo do limiar de 80% exigido nos marcos de 2 anos e 5 anos."
            )
        else:
            self.alerta_abaixo_80_porcento = False
            self.alerta_marco_anos = None
        return self


class TemaComPlanosResponse(TemaResponse):
    """Visão agregada de um tema estratégico com suas respectivas ações."""
    acoes: List[PlanoAcaoResponse] = []


# ── 3. Plano de Ação PEI ────────────────────────────────────────────────────
class PlanoAcaoPeiBase(BaseModel):
    ies: str = Field(..., description="Sigla da IES participante")
    papel: Optional[str] = Field(None, description="'coordenadora' ou 'associada'")
    status: Optional[str] = Field("pendente", description="'aprovado', 'enviado', 'revisao', 'pendente'")
    data_envio: Optional[date] = Field(None, description="Data de envio da comprovação")
    arquivo: Optional[str] = Field(None, description="Nome ou caminho do arquivo no storage")
    tamanho: Optional[str] = Field(None, description="Ex: '2.4 MB'")
    alinhamento_pdi: Optional[Dict[str, Any]] = Field(None, description="Comprovação de alinhamento ao PDI")
    anuencia: Optional[Dict[str, Any]] = Field(None, description="Registro formal de 'De acordo'")
    pdi_referencia: Optional[Dict[str, Any]] = Field(None, description="Vigência e link do PDI")


class PlanoAcaoPeiCreate(PlanoAcaoPeiBase):
    pass


class PlanoAcaoPeiUpdate(BaseModel):
    papel: Optional[str] = None
    status: Optional[str] = None
    data_envio: Optional[date] = None
    arquivo: Optional[str] = None
    tamanho: Optional[str] = None
    alinhamento_pdi: Optional[Dict[str, Any]] = None
    anuencia: Optional[Dict[str, Any]] = None
    pdi_referencia: Optional[Dict[str, Any]] = None


class PlanoAcaoPeiResponse(PlanoAcaoPeiBase):
    id: UUID
    rede_id: str

    model_config = ConfigDict(from_attributes=True)


# ── 4. Projetos de Cooperação (Opcionais dentro do Tema) ───────────────────
class ProjetoBase(BaseModel):
    tema_id: str = Field(..., description="Nome ou ID do Tema ao qual o projeto pertence")
    titulo: str = Field(..., description="Título do projeto de cooperação")
    descricao: Optional[str] = Field(None, description="Descrição detalhada do projeto")
    coordenador: Optional[str] = Field(None, description="Pesquisador responsável pelo projeto")
    ies_executora: Optional[str] = Field(None, description="IES executora ou líder do projeto")
    status: Optional[str] = Field("ativo", description="Status do projeto ('ativo', 'concluido', 'cancelado')")


class ProjetoCreate(ProjetoBase):
    id: Optional[str] = Field(None, description="ID customizado do projeto (gerado automaticamente se omitido)")


class ProjetoUpdate(BaseModel):
    titulo: Optional[str] = None
    descricao: Optional[str] = None
    coordenador: Optional[str] = None
    ies_executora: Optional[str] = None
    status: Optional[str] = None


class ProjetoResponse(ProjetoBase):
    id: str
    rede_id: str

    model_config = ConfigDict(from_attributes=True)


# ── 5. Vínculo Tema e PPGs (tema_ppg) ──────────────────────────────────────
class TemaPpgBase(BaseModel):
    tema_nome: str = Field(..., description="Nome do Tema estratégico")
    ies: str = Field(..., description="Sigla da IES do PPG (ex: 'UFG')")
    codigo_ppg: str = Field(..., description="Código oficial do PPG na CAPES")
    nome_ppg: Optional[str] = Field(None, description="Nome do programa de pós-graduação")
    nota: int = Field(..., ge=3, le=7, description="Nota CAPES do PPG (3, 4, 5, 6 ou 7)")
    is_ies_coordenadora: Optional[bool] = Field(False, description="Indica se o PPG pertence à IES Coordenadora")
    area_avaliacao: Optional[str] = Field(None, description="Área de avaliação CAPES")
    modalidade: Optional[str] = Field(None, description="Modalidade ('MESTRADO', 'DOUTORADO', 'AMBOS')")


class TemaPpgCreate(TemaPpgBase):
    pass


class TemaPpgResponse(TemaPpgBase):
    id: UUID
    rede_id: str

    model_config = ConfigDict(from_attributes=True)


class ValidacaoPpgCoordenadoraResponse(BaseModel):
    tema_nome: str
    ies_coordenadora: Optional[str]
    atende_regra: bool = Field(..., description="True se possui pelo menos um PPG nota 5, 6 ou 7 da IES Coordenadora")
    total_ppgs_tema: int
    ppgs_validos: List[Dict[str, Any]] = Field(default_factory=list)
    mensagem: str
