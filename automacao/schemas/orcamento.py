# -*- coding: utf-8 -*-
"""
orcamento.py — Schemas Pydantic para validação e serialização de dados orçamentários.
"""

from typing import Optional, Dict, Any, List
from pydantic import BaseModel, ConfigDict, Field


class OrcamentoBase(BaseModel):
    """Atributos fundamentais de uma linha orçamentária."""
    exercicio: int = Field(..., description="Ano do exercício financeiro (ex: 2026)")
    rubrica: str = Field(..., description="Rubrica de custeio/bolsa (ex: 'missoes_trabalho', 'bolsas')")
    fonte: str = Field("capes", description="Origem do recurso: 'capes', 'fap', 'contrapartida_ies', etc.")
    fonte_nome: Optional[str] = Field(None, description="Nome da fonte por extenso (ex: 'FAPEG', 'FAPESP')")
    escopo: Optional[str] = Field("geral", description="'tema' ou 'ies' ou 'geral'")
    nome: Optional[str] = Field(None, description="Nome do tema ou sigla da IES associada")
    coordenador: Optional[str] = Field(None, description="Nome do coordenador responsável")
    papel: Optional[str] = Field(None, description="'Coordenadora' ou 'Associada'")
    aprovado: float = Field(0.0, description="Valor aprovado em reais")
    executado: float = Field(0.0, description="Valor efetivamente executado")
    solicitado: float = Field(0.0, description="Valor originalmente solicitado")
    valor_empenhado: float = Field(0.0, description="Valor empenhado aguardando liquidação")
    instrumento_repasse: Optional[str] = Field(None, description="'ted_simec', 'auxpe', etc.")
    natureza_despesa: Optional[str] = Field(None, description="'custeio', 'capital', 'missoes', 'bolsas'")
    nivel: Optional[str] = Field(None, description="'comite_gestor', 'tema', 'projeto'")
    projeto_id: Optional[str] = Field(None, description="ID do projeto de cooperação quando aplicável")
    tema: Optional[str] = Field(None, description="Nome do tema estratégico vinculado")
    ies: Optional[str] = Field(None, description="Sigla da IES vinculada (ex: 'UFG', 'UNIFESP')")
    missao_parametros: Optional[Dict[str, Any]] = Field(None, description="Parâmetros de missões (diárias, destino)")


class OrcamentoCreate(OrcamentoBase):
    """Payload para criação de uma nova linha orçamentária."""
    id: Optional[str] = Field(None, description="ID customizado ou gerado automaticamente se omitido")


class OrcamentoUpdate(BaseModel):
    """Campos permitidos para atualização parcial de orçamento."""
    aprovado: Optional[float] = None
    executado: Optional[float] = None
    solicitado: Optional[float] = None
    valor_empenhado: Optional[float] = None
    fonte_nome: Optional[str] = None
    instrumento_repasse: Optional[str] = None
    natureza_despesa: Optional[str] = None
    coordenador: Optional[str] = None
    papel: Optional[str] = None
    tema: Optional[str] = None
    ies: Optional[str] = None
    missao_parametros: Optional[Dict[str, Any]] = None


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
    por_rubrica: Dict[str, Dict[str, float]]
    por_exercicio: Dict[str, Dict[str, float]]

