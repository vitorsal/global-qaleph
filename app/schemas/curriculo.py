# -*- coding: utf-8 -*-
"""
curriculo.py — Schemas Pydantic para a Dimensão 3 (Currículo Internacional - IoC).
Modelagem alinhada estritamente às regras do Edital CAPES Global.
"""

from typing import Optional, List, Dict, Any
from datetime import date, datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, field_validator


# ── 1. Disciplinas em Língua Estrangeira ───────────────────────────────────────

class DisciplinaIocBase(BaseModel):
    """Atributos essenciais de disciplina ministrada em língua estrangeira."""
    ppg_id: str = Field(..., description="Vínculo direto com o Programa de Pós-Graduação (PPG)")
    nome: str = Field(..., min_length=2, max_length=255, description="Nome da disciplina")
    idioma: str = Field(..., min_length=2, max_length=64, description="Idioma da disciplina (ex: Inglês, Espanhol, Francês)")
    ano_letivo: int = Field(..., ge=2000, le=2100, description="Ano letivo da oferta (ex: 2024, 2025, 2026)")
    semestre: int = Field(..., ge=1, le=2, description="Semestre letivo (1 ou 2)")
    matriculados: int = Field(..., ge=0, description="Número de discentes matriculados")
    instituicao_id: Optional[str] = Field(None, description="Sigla da IES")
    tema_id: Optional[str] = Field(None, description="Tema Estratégico vinculado")
    arquivo_id: Optional[UUID] = Field(None, description="ID da ementa/plano de ensino (PDF)")


class DisciplinaIocCreate(DisciplinaIocBase):
    """Payload para cadastro de disciplina em língua estrangeira."""
    pass


class DisciplinaIocUpdate(BaseModel):
    """Campos permitidos para atualização parcial de disciplina."""
    ppg_id: Optional[str] = None
    nome: Optional[str] = None
    idioma: Optional[str] = None
    ano_letivo: Optional[int] = Field(None, ge=2000, le=2100)
    semestre: Optional[int] = Field(None, ge=1, le=2)
    matriculados: Optional[int] = Field(None, ge=0)
    instituicao_id: Optional[str] = None
    tema_id: Optional[str] = None
    arquivo_id: Optional[UUID] = None


class DisciplinaIocResponse(DisciplinaIocBase):
    """Retorno completo da disciplina cadastrada."""
    id: UUID
    rede_id: str
    criado_em: Optional[datetime] = None
    atualizado_em: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


# ── 2. Iniciativas de Multilinguismo e Capacitação ────────────────────────────

TIPOS_INICIATIVA_VALIDOS = {
    "PLE_PLA_ESTRANGEIROS",
    "LINGUA_ESTRANGEIRA",
    "REFORMA_MATRIZ_CURRICULAR",
    "COIL_MODULO_INTERNACIONAL",
    "INTERCULTURALIDADE",
    "GESTAO_RI",
}


class IniciativaIocBase(BaseModel):
    """Atributos essenciais de iniciativas e capacitações linguísticas/curriculares."""
    instituicao_id: str = Field(..., description="Vínculo institucional com a IES associada ou coordenadora")
    nome: str = Field(..., min_length=2, max_length=255, description="Nome da iniciativa ou curso")
    tipo: str = Field(
        ...,
        description="Tipo: PLE_PLA_ESTRANGEIROS, LINGUA_ESTRANGEIRA, REFORMA_MATRIZ_CURRICULAR, COIL_MODULO_INTERNACIONAL, INTERCULTURALIDADE, GESTAO_RI",
    )
    data_inicio: date = Field(..., description="Data de início (crucial para aferição do corte histórico 2017-2024 vs >=2026)")
    docentes: int = Field(0, ge=0, description="Número exato de participantes docentes")
    discentes: int = Field(0, ge=0, description="Número exato de participantes discentes")
    tecnicos: int = Field(0, ge=0, description="Número exato de participantes técnico-administrativos")
    ppg_id: Optional[str] = Field(None, description="ID do PPG vinculado")
    tema_id: Optional[str] = Field(None, description="Tema Estratégico vinculado")
    ano: Optional[int] = Field(None, description="Ano de início")
    arquivo_id: Optional[UUID] = Field(None, description="ID do certificado/programa (PDF)")

    @field_validator("tipo")
    @classmethod
    def normalizar_tipo(cls, v: str) -> str:
        s = v.strip().upper()
        if s in TIPOS_INICIATIVA_VALIDOS:
            return s
        raise ValueError(
            f"Tipo de iniciativa '{v}' inválido. Permitidos: {', '.join(sorted(TIPOS_INICIATIVA_VALIDOS))}."
        )


class IniciativaIocCreate(IniciativaIocBase):
    """Payload para criação de iniciativa de multilinguismo ou capacitação."""
    pass


class IniciativaIocUpdate(BaseModel):
    """Campos permitidos para atualização parcial de iniciativa."""
    instituicao_id: Optional[str] = None
    nome: Optional[str] = None
    tipo: Optional[str] = None
    data_inicio: Optional[date] = None
    docentes: Optional[int] = Field(None, ge=0)
    discentes: Optional[int] = Field(None, ge=0)
    tecnicos: Optional[int] = Field(None, ge=0)
    ppg_id: Optional[str] = None
    tema_id: Optional[str] = None
    ano: Optional[int] = None
    arquivo_id: Optional[UUID] = None

    @field_validator("tipo")
    @classmethod
    def normalizar_tipo_update(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        s = v.strip().upper()
        if s in TIPOS_INICIATIVA_VALIDOS:
            return s
        raise ValueError(
            f"Tipo de iniciativa '{v}' inválido. Permitidos: {', '.join(sorted(TIPOS_INICIATIVA_VALIDOS))}."
        )


class IniciativaIocResponse(IniciativaIocBase):
    """Retorno completo da iniciativa cadastrada com campos calculados."""
    id: UUID
    rede_id: str
    total_participantes: int
    is_periodo_historico: bool
    is_vigencia_edital: bool
    criado_em: Optional[datetime] = None
    atualizado_em: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


# ── 3. Cálculos e Médias de Matrículas (CAPES FAQ Q26) ────────────────────────

class PeriodoMatriculadosDetalhe(BaseModel):
    """Detalhamento de matrículas por período letivo individual."""
    ano_letivo: int
    semestre: int
    periodo_formatado: str
    total_matriculados: int
    total_disciplinas: int
    disciplinas: List[str]


class MediaMatriculadosResponse(BaseModel):
    """Média de matrículas calculada segundo a regra dos últimos 4 períodos/anos da CAPES."""
    rede_id: str
    agrupamento: str = Field("periodo_letivo", description="'periodo_letivo' (semestral) ou 'ano_letivo' (anual)")
    criterio_calculo: str = Field(
        "Média de matriculados nos 4 períodos letivos mais recentes (divisor fixo = 4.0 conforme CAPES FAQ Q26)",
        description="Regra de negócio aplicada",
    )
    divisor_utilizado: float = 4.0
    total_periodos_disponiveis: int
    periodos_analisados_qtd: int
    total_matriculados: int
    media_matriculados: float
    periodos_analisados: List[PeriodoMatriculadosDetalhe]
    nota_explicativa: Optional[str] = None


class EstatisticasIniciativasResponse(BaseModel):
    """Consolidação estatística de iniciativas de multilinguismo e capacitação da rede."""
    rede_id: str
    total_iniciativas: int
    por_tipo: Dict[str, int]
    por_periodo: Dict[str, int]
    total_docentes: int
    total_discentes: int
    total_tecnicos: int
    total_participantes: int

