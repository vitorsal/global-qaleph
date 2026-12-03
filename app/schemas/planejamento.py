# -*- coding: utf-8 -*-
"""
planejamento.py — Schemas Pydantic para Temas Estratégicos, Planos de Ação e PEI.
"""

import contextlib
import json
import re
from datetime import date, datetime, timedelta
from enum import StrEnum
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.core.security import gerar_hash_cpf


def _anonimizar_cpf_coordenador(v: str | None) -> str | None:
    """Troca o CPF pelo token `<HMAC-SHA256>|<2 últimos dígitos>` (5.5, LGPD).

    O CPF em claro não sai do validador: o model guarda o hash (busca e unicidade) e os
    2 dígitos finais (exibição mascarada). Máscara reenviada pelo formulário vira None.
    """
    if v is None:
        return None
    texto = str(v).strip()
    if not texto or "*" in texto:
        return None
    if re.fullmatch(r"[0-9a-f]{64}\|\d{2}", texto):
        return texto  # já anonimizado
    limpo = re.sub(r"\D", "", texto)
    if len(limpo) != 11:
        raise ValueError("CPF do coordenador deve ter 11 dígitos.")
    return f"{gerar_hash_cpf(limpo)}|{limpo[-2:]}"


def _mascarar_cpf_resposta(v: str | None) -> str | None:
    """Mascara CPF/hash em respostas de API para impedir exposição em texto claro."""
    if v is None:
        return None
    texto = str(v).strip()
    if not texto:
        return None
    if texto.startswith("***"):
        return texto
    token = re.fullmatch(r"[0-9a-f]{64}\|(\d{2})", texto)
    if token:
        return f"***.***.***-{token.group(1)}"
    limpo = re.sub(r"\D", "", texto)
    if len(limpo) == 11:
        return f"***.***.***-{limpo[-2:]}"
    return "***.***.***-**"


class SituacaoPpgEnum(StrEnum):
    """Situação cadastral do Programa de Pós-Graduação na CAPES."""

    EM_FUNCIONAMENTO = "em_funcionamento"
    EM_DESATIVACAO = "em_desativacao"
    DESATIVADO = "desativado"


class NaturezaPpgEnum(StrEnum):
    """Natureza do Programa de Pós-Graduação na CAPES."""

    ACADEMICO = "ACADEMICO"
    PROFISSIONAL = "PROFISSIONAL"


class RegimeVinculoTemaEnum(StrEnum):
    """Regime de vínculo admitido para coordenador de tema (Manual 7.1.1)."""

    EFETIVO_PERMANENTE = "efetivo_permanente"


# ── 1. Temas Estratégicos ───────────────────────────────────────────────────
class TemaBase(BaseModel):
    numero: int | None = Field(None, description="Número ordinal do tema para ordenação")
    coordenador: str | None = Field(
        None, description="Nome do coordenador do tema (null = pendente)"
    )
    coordenador_id: str | None = Field(
        None, description="ID do usuário (user_id) coordenador do tema"
    )
    user_id: str | None = Field(None, description="Alias para coordenador_id")
    ods: list[int] = Field(default_factory=list, description="Lista de ODS vinculados (1 a 17)")
    politicas: list[str] = Field(
        default_factory=list, description="Siglas das políticas públicas do Anexo IV"
    )
    coordenadores: list[dict[str, Any]] | None = Field(
        None, description="Histórico de coordenadores"
    )
    grandes_areas: list[str] = Field(
        default_factory=list, description="Grandes áreas do conhecimento CAPES"
    )
    ies_participantes: list[str] = Field(
        default_factory=list, description="Siglas das IES participantes"
    )
    justificativa: str | None = Field(None, description="Justificativa da escolha do tema")
    objetivos: str | None = Field(None, description="Objetivos estratégicos do tema")
    coordenador_cpf: str | None = Field(
        None, max_length=67, description="CPF do coordenador do tema (anonimizado na entrada)"
    )
    coordenador_regime_vinculo: str | None = Field(
        None, description="Regime de vínculo institucional (ex: 'efetivo_permanente')"
    )
    coordenador_ppg: str | None = Field(None, description="PPG de vínculo do coordenador")
    coordenador_aposentado: bool | None = Field(
        False, description="Indica se o coordenador está aposentado (vedado pelo Manual 7.1.1)"
    )
    indicado_por_reuniao_id: UUID | None = Field(
        None, description="Reunião do Comitê Gestor que indicou a coordenação"
    )
    coordenador_data_titulacao: date | None = Field(
        None, description="Data da titulação de doutorado do coordenador"
    )
    coordenador_declaracao_cadin: bool | None = Field(
        None, description="Declaração de regularidade perante o CADIN"
    )
    coordenador_adimplente_capes: bool | None = Field(
        None, description="Declaração de adimplência junto à CAPES"
    )
    numero_auxpe: str | None = Field(None, description="Número do instrumento AUXPE associado")
    ano_referencia: int | None = Field(None, description="Ano de referência")
    arquivo_id: UUID | None = Field(None, description="ID do arquivo comprobatório")

    @field_validator("coordenador_cpf")
    @classmethod
    def _tratar_coordenador_cpf(cls, v: str | None) -> str | None:
        return _anonimizar_cpf_coordenador(v)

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
            with contextlib.suppress(Exception):
                v = json.loads(v)
        return v or []

    @field_validator("politicas", "grandes_areas", "ies_participantes", mode="before")
    @classmethod
    def normalizar_listas_str(cls, v):
        if isinstance(v, str):
            with contextlib.suppress(Exception):
                v = json.loads(v)
        return v or []

    @model_validator(mode="after")
    def validar_vinculo_coordenador_tema(self):
        if self.coordenador_aposentado:
            raise ValueError("Coordenador de tema não pode estar aposentado (Manual 7.1.1).")
        if self.coordenador_regime_vinculo is not None:
            reg = self.coordenador_regime_vinculo.strip().lower()
            if reg and reg != "efetivo_permanente":
                raise ValueError(
                    f"Regime de vínculo '{self.coordenador_regime_vinculo}' inválido para coordenador de tema. "
                    "Exige-se vínculo 'efetivo_permanente' (Manual 7.1.1)."
                )
            self.coordenador_regime_vinculo = reg or None
        for item in self.ods or []:
            if not (1 <= item <= 17):
                raise ValueError(f"ODS inválido: {item}. Deve estar entre 1 e 17.")
        return self


class TemaCreate(TemaBase):
    """Payload de criação de Tema Estratégico.

    Nota: ODS e Políticas Públicas (Anexo IV) podem ser preenchidos no cadastro completo
    (Plano de Ação / A4), permitindo o pré-cadastro rápido em Estrutura da Rede apenas
    com nome e coordenador. Valores de ODS informados continuam validados em TemaBase (1..17).
    """

    nome: str = Field(..., description="Nome do tema (imutável e chave natural da entidade)")


class TemaUpdate(BaseModel):
    nome: str | None = Field(None, min_length=1, description="Novo nome do tema estratégico")
    numero: int | None = None
    coordenador: str | None = None
    coordenador_id: str | None = None
    user_id: str | None = None
    ods: list[int] | None = None
    politicas: list[str] | None = None
    coordenadores: list[dict[str, Any]] | None = None
    grandes_areas: list[str] | None = None
    ies_participantes: list[str] | None = None
    justificativa: str | None = None
    objetivos: str | None = None
    coordenador_cpf: str | None = Field(None, max_length=67)
    coordenador_regime_vinculo: str | None = None
    coordenador_ppg: str | None = None
    coordenador_aposentado: bool | None = None
    indicado_por_reuniao_id: UUID | None = None
    coordenador_data_titulacao: date | None = None
    coordenador_declaracao_cadin: bool | None = None
    coordenador_adimplente_capes: bool | None = None
    numero_auxpe: str | None = None

    @field_validator("coordenador_cpf")
    @classmethod
    def _tratar_coordenador_cpf(cls, v: str | None) -> str | None:
        return _anonimizar_cpf_coordenador(v)

    ano_referencia: int | None = None
    arquivo_id: UUID | None = None

    @model_validator(mode="after")
    def validar_vinculo_coordenador_tema(self):
        if self.coordenador_aposentado:
            raise ValueError("Coordenador de tema não pode estar aposentado (Manual 7.1.1).")
        if self.coordenador_regime_vinculo is not None:
            reg = self.coordenador_regime_vinculo.strip().lower()
            if reg and reg != "efetivo_permanente":
                raise ValueError(
                    f"Regime de vínculo '{self.coordenador_regime_vinculo}' inválido para coordenador de tema. "
                    "Exige-se vínculo 'efetivo_permanente' (Manual 7.1.1)."
                )
            self.coordenador_regime_vinculo = reg or None
        if self.ods is not None:
            for item in self.ods:
                if not (1 <= item <= 17):
                    raise ValueError(f"ODS inválido: {item}. Deve estar entre 1 e 17.")
        return self


class TemaResponse(TemaBase):
    id: UUID
    nome: str
    rede_id: str
    progresso_medio: float = Field(
        0.0, description="Média do progresso percentual das ações vinculadas"
    )
    total_acoes: int = Field(0, description="Quantidade total de ações cadastradas")

    @field_validator("coordenador_cpf", mode="before")
    @classmethod
    def _tratar_coordenador_cpf(cls, v: str | None) -> str | None:
        return _mascarar_cpf_resposta(v)

    model_config = ConfigDict(from_attributes=True)


# ── 2. Planos de Ação ───────────────────────────────────────────────────────
class PlanoAcaoBase(BaseModel):
    titulo: str | None = Field("Plano de Ação", description="Título da ação ou plano")
    ies: str | None = Field(None, description="Sigla da IES que executa a ação")
    numero: int | None = Field(None, description="Número sequencial da ação no tema")
    descricao: str | None = Field(None, description="Descrição detalhada da ação")
    tipo: str | None = Field(
        "projeto_pesquisa", description="Tipo da ação (ex: 'missao_tecnica', 'workshop')"
    )
    responsavel: str | None = Field(None, description="Pesquisador ou gestor responsável")
    responsavel_email: str | None = Field(
        None,
        max_length=255,
        description="E-mail opcional do responsável pela ação para recebimento de avisos",
    )
    parceiro: str | None = Field(None, description="Instituição estrangeira parceira")
    status: str | None = Field(
        "em_planejamento", description="'em_planejamento', 'em_execucao', 'concluido', 'cancelado'"
    )
    progresso: int = Field(0, description="Progresso percentual (0 a 100)")
    data_inicio: date | None = Field(None, description="Data de início da execução")
    data_fim: date | None = Field(None, description="Término previsto")
    prazo: date | None = Field(None, description="Data-limite para monitoramento")
    orcamento: float | None = Field(None, description="Valor orçado para a ação em reais")
    ods: list[int] = Field(default_factory=list, description="ODS da Agenda 2030")
    politicas: list[str] = Field(default_factory=list, description="Políticas do Anexo IV")
    reduz_assimetrias: bool = Field(
        False, description="Se atua na redução de assimetrias regionais"
    )
    justificativa_nao_execucao: str | None = Field(
        None, description="Justificativa formal quando não cumprida"
    )
    indicadores: list[dict[str, Any]] | None = Field(
        None, description="Lista de indicadores da ação"
    )
    # Campos exigidos pela CAPES (estritamente opcionais/nullable)
    justificativa: str | None = Field(
        None, description="Justificativa estratégica do plano (CAPES)"
    )
    objetivos: str | None = Field(
        None, description="Objetivos e metas estratégicas do plano (CAPES)"
    )
    alinhamento_ods: list[int] | None = Field(
        None, description="Alinhamento com ODS da Agenda 2030 (CAPES)"
    )
    acoes_inclusao: str | None = Field(
        None, description="Ações afirmativas, redução de assimetrias e inclusão (CAPES)"
    )
    indicadores_metas: list[dict[str, Any]] | None = Field(
        None, description="Indicadores e metas detalhadas (CAPES)"
    )
    ies_participantes: list[str] | None = Field(
        None, description="Siglas das IES participantes na ação colaborativa"
    )
    marco_ano_avaliacao: str | None = Field(
        None,
        description="Marco de avaliação: 'ano_1', 'ano_2_intermediario', 'ano_3', 'ano_5_final'",
    )
    meta_1_ano: float | None = Field(None, ge=0, description="Meta quantitativa do 1º ano")
    meta_2_ano: float | None = Field(
        None, ge=0, description="Meta quantitativa do 2º ano (intermediário)"
    )
    meta_3_ano: float | None = Field(None, ge=0, description="Meta quantitativa do 3º ano")
    meta_5_ano: float | None = Field(None, ge=0, description="Meta quantitativa do 5º ano (final)")
    valor_atingido_1_ano: float | None = Field(None, ge=0, description="Valor atingido no 1º ano")
    valor_atingido_2_ano: float | None = Field(None, ge=0, description="Valor atingido no 2º ano")
    valor_atingido_3_ano: float | None = Field(None, ge=0, description="Valor atingido no 3º ano")
    valor_atingido_5_ano: float | None = Field(None, ge=0, description="Valor atingido no 5º ano")
    arquivo_id: UUID | None = Field(None, description="Documento comprobatório (PDF)")
    # Plano de Comunicação e Transferência de Conhecimento (CAPES)
    estrategias_comunicacao_externa: str | None = Field(
        None, description="Estratégias de comunicação externa e divulgação científica (CAPES)"
    )
    mecanismos_transferencia_conhecimento: str | None = Field(
        None,
        description="Mecanismos de transferência de conhecimento e tecnologia para a sociedade (CAPES)",
    )

    @field_validator("data_inicio", "data_fim", "prazo", mode="before")
    @classmethod
    def parsear_datas_plano(cls, v: Any) -> date | None:
        return _parse_data_plano(v)

    @field_validator(
        "numero",
        "orcamento",
        "responsavel",
        "responsavel_email",
        "meta_1_ano",
        "meta_2_ano",
        "meta_3_ano",
        "meta_5_ano",
        "valor_atingido_1_ano",
        "valor_atingido_2_ano",
        "valor_atingido_3_ano",
        "valor_atingido_5_ano",
        "arquivo_id",
        "marco_ano_avaliacao",
        mode="before",
    )
    @classmethod
    def limpar_vazios_opcionais(cls, v: Any) -> Any:
        return _vazio_para_none(v)

    @field_validator("responsavel")
    @classmethod
    def normalizar_responsavel_base(cls, v: str | None) -> str | None:
        return v.strip() or None if isinstance(v, str) else v

    @field_validator("responsavel_email")
    @classmethod
    def validar_responsavel_email_base(cls, v: str | None) -> str | None:
        return _validar_email_responsavel_plano(v)

    @field_validator("progresso", mode="before")
    @classmethod
    def normalizar_progresso_base(cls, v: Any) -> Any:
        if v is None or (isinstance(v, str) and not v.strip()):
            return 0
        return v

    @field_validator("marco_ano_avaliacao")
    @classmethod
    def validar_marco_base(cls, v: str | None) -> str | None:
        return _validar_marco_plano(v)

    @field_validator("ods", mode="before")
    @classmethod
    def normalizar_ods_plano(cls, v):
        if isinstance(v, str):
            with contextlib.suppress(Exception):
                v = json.loads(v)
        return v or []

    @field_validator("politicas", mode="before")
    @classmethod
    def normalizar_politicas_plano(cls, v):
        if isinstance(v, str):
            with contextlib.suppress(Exception):
                v = json.loads(v)
        return v or []


MARCOS_PLANO_AVALIACAO = frozenset({"ano_1", "ano_2_intermediario", "ano_3", "ano_5_final"})


# Mesmo padrão linear de app/schemas/membros.py (ReDoS, tarefa 63).
_RE_EMAIL_PLANO = re.compile(r"^[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+$")


def _vazio_para_none(valor: Any) -> Any:
    """Converte string vazia ou apenas espaços para None."""
    if isinstance(valor, str) and not valor.strip():
        return None
    return valor


def _validar_email_responsavel_plano(valor: str | None) -> str | None:
    """Normaliza em minúsculas e valida o formato do e-mail do responsável quando informado."""
    if valor is None:
        return None
    limpo = valor.strip().lower()
    if not limpo:
        return None
    if len(limpo) > 254 or not _RE_EMAIL_PLANO.match(limpo):
        raise ValueError("Informe um e-mail válido para o responsável pela ação.")
    return limpo


def _validar_marco_plano(valor: str | None) -> str | None:
    """Garante compatibilidade com ck_plano_acao_marco quando informado."""
    if valor is None:
        return None
    limpo = valor.strip().lower()
    if not limpo:
        return None
    if limpo not in MARCOS_PLANO_AVALIACAO:
        permitidos = ", ".join(sorted(MARCOS_PLANO_AVALIACAO))
        raise ValueError(
            f"marco_ano_avaliacao inválido '{valor}'. Valores permitidos: {permitidos}."
        )
    return limpo


def _parse_data_plano(valor: Any) -> date | None:
    """Converte string ISO (YYYY-MM-DD) ou BR (DD/MM/YYYY) para date, ou None se vazia."""
    if valor is None:
        return None
    if isinstance(valor, date) and not isinstance(valor, datetime):
        return valor
    if isinstance(valor, str):
        s = valor.strip()
        if not s:
            return None
        for fmt in ("%Y-%m-%d", "%d/%m/%Y"):
            try:
                return datetime.strptime(s[:10], fmt).date()
            except ValueError:
                continue
    return valor  # type: ignore[return-value]


STATUS_ACAO_EM_ANDAMENTO = {"em_andamento", "em_execucao"}


def validar_justificativa_nao_execucao(modelo: Any) -> None:
    """Justificativa obrigatória: ação cancelada, ou em andamento/execução com progresso < 100."""
    status = str(getattr(modelo, "status", None) or "").strip().lower()
    just = getattr(modelo, "justificativa_nao_execucao", None)
    if isinstance(just, str) and just.strip():
        return
    if status == "cancelado":
        raise ValueError(
            "O campo 'Justificativa de Não Execução' é obrigatório quando a ação está cancelada."
        )
    progresso = getattr(modelo, "progresso", None)
    if status in STATUS_ACAO_EM_ANDAMENTO and (progresso or 0) < 100:
        raise ValueError(
            "O campo 'Justificativa de Não Execução' é obrigatório quando a ação está "
            "em andamento/execução com progresso inferior a 100%."
        )


def _validar_regras_plano_acao(modelo: Any, *, exigir_titulo: bool = True) -> None:
    """Valida regras de domínio da Ação do Plano de Ação."""
    titulo = getattr(modelo, "titulo", None)
    if exigir_titulo and (not isinstance(titulo, str) or not titulo.strip()):
        raise ValueError("O campo 'Título da Ação' é obrigatório.")
    if isinstance(titulo, str) and not titulo.strip() and titulo != "":
        raise ValueError("O campo 'Título da Ação' não pode ser vazio.")

    data_inicio = getattr(modelo, "data_inicio", None)
    data_fim = getattr(modelo, "data_fim", None)
    if data_inicio is not None and data_fim is not None and data_fim < data_inicio:
        raise ValueError("A data 'Término Previsto' deve ser maior ou igual à data 'Início'.")

    progresso = getattr(modelo, "progresso", None)
    if progresso is not None and not (0 <= progresso <= 100):
        raise ValueError(
            f"O campo 'Progresso (%)' deve estar entre 0 e 100 (recebido: {progresso})."
        )

    if exigir_titulo:
        validar_justificativa_nao_execucao(modelo)
    elif str(getattr(modelo, "status", None) or "").strip().lower() == "cancelado":
        # Update parcial: só o cancelamento é verificável sem o registro persistido.
        validar_justificativa_nao_execucao(modelo)


class PlanoAcaoCreate(PlanoAcaoBase):
    tema_id: UUID | str | None = Field(
        None, description="ID (UUID) ou nome do tema ao qual a ação pertence"
    )
    tema_nome: str | None = Field(None, description="Nome do tema ao qual a ação pertence")

    @model_validator(mode="before")
    @classmethod
    def sincronizar_tema_nome(cls, data: Any):
        if isinstance(data, dict):
            if "tema" in data and not data.get("tema_id") and not data.get("tema_nome"):
                data["tema_id"] = data["tema"]
                data["tema_nome"] = str(data["tema"])
            if (
                data.get("tema_id") is not None
                and not data.get("tema_nome")
                and not isinstance(data.get("tema_id"), UUID)
            ):
                pass
        return data

    @model_validator(mode="after")
    def validar_plano_create(self):
        if not self.tema_id and not (self.tema_nome or "").strip():
            raise ValueError("Informe 'tema_id' ou 'tema_nome' para vincular a ação a um tema.")
        _validar_regras_plano_acao(self, exigir_titulo=True)
        return self


class PlanoAcaoUpdate(BaseModel):
    tema_id: UUID | str | None = None
    tema_nome: str | None = None
    titulo: str | None = None
    ies: str | None = None
    numero: int | None = None
    descricao: str | None = None
    tipo: str | None = None
    responsavel: str | None = None
    responsavel_email: str | None = Field(None, max_length=255)
    parceiro: str | None = None
    status: str | None = None
    progresso: int | None = None
    data_inicio: date | None = None
    data_fim: date | None = None
    prazo: date | None = None
    orcamento: float | None = None
    ods: list[int] | None = None
    politicas: list[str] | None = None
    reduz_assimetrias: bool | None = None
    justificativa_nao_execucao: str | None = None
    indicadores: list[dict[str, Any]] | None = None
    justificativa: str | None = None
    objetivos: str | None = None
    alinhamento_ods: list[int] | None = None
    acoes_inclusao: str | None = None
    indicadores_metas: list[dict[str, Any]] | None = None
    ies_participantes: list[str] | None = None
    marco_ano_avaliacao: str | None = None
    meta_1_ano: float | None = Field(None, ge=0)
    meta_2_ano: float | None = Field(None, ge=0)
    meta_3_ano: float | None = Field(None, ge=0)
    meta_5_ano: float | None = Field(None, ge=0)
    valor_atingido_1_ano: float | None = Field(None, ge=0)
    valor_atingido_2_ano: float | None = Field(None, ge=0)
    valor_atingido_3_ano: float | None = Field(None, ge=0)
    valor_atingido_5_ano: float | None = Field(None, ge=0)
    arquivo_id: UUID | None = None
    estrategias_comunicacao_externa: str | None = None
    mecanismos_transferencia_conhecimento: str | None = None

    @field_validator("data_inicio", "data_fim", "prazo", mode="before")
    @classmethod
    def parsear_datas_update(cls, v: Any) -> date | None:
        return _parse_data_plano(v)

    @field_validator(
        "numero",
        "progresso",
        "orcamento",
        "responsavel",
        "responsavel_email",
        "meta_1_ano",
        "meta_2_ano",
        "meta_3_ano",
        "meta_5_ano",
        "valor_atingido_1_ano",
        "valor_atingido_2_ano",
        "valor_atingido_3_ano",
        "valor_atingido_5_ano",
        "arquivo_id",
        "marco_ano_avaliacao",
        mode="before",
    )
    @classmethod
    def limpar_vazios_update(cls, v: Any) -> Any:
        return _vazio_para_none(v)

    @field_validator("responsavel")
    @classmethod
    def normalizar_responsavel_update(cls, v: str | None) -> str | None:
        return v.strip() or None if isinstance(v, str) else v

    @field_validator("responsavel_email")
    @classmethod
    def validar_responsavel_email_update(cls, v: str | None) -> str | None:
        return _validar_email_responsavel_plano(v)

    @field_validator("ods", "politicas", mode="before")
    @classmethod
    def normalizar_listas_update(cls, v: Any) -> Any:
        if isinstance(v, str):
            s = v.strip()
            if not s:
                return None
            with contextlib.suppress(Exception):
                return json.loads(s)
        return v

    @field_validator("marco_ano_avaliacao")
    @classmethod
    def validar_marco_update(cls, v: str | None) -> str | None:
        return _validar_marco_plano(v)

    @field_validator("progresso")
    @classmethod
    def validar_progresso_0_100(cls, v: int | None) -> int | None:
        if v is not None and (v < 0 or v > 100):
            raise ValueError("progresso deve estar entre 0 e 100.")
        return v

    @model_validator(mode="after")
    def validar_plano_update(self):
        _validar_regras_plano_acao(self, exigir_titulo=False)
        return self


class PlanoAcaoAvisoPayload(BaseModel):
    """Payload opcional para disparo manual de aviso ao responsável pela ação."""

    mensagem: str | None = Field(None, max_length=1000)

    @field_validator("mensagem", mode="before")
    @classmethod
    def _limpar_mensagem(cls, v: Any) -> Any:
        return _vazio_para_none(v)


class PlanoAcaoResponse(PlanoAcaoBase):
    id: UUID
    rede_id: str
    tema_id: UUID | str | None = None
    tema_nome: str | None = None
    percentual_atingimento: float = Field(
        0.0, description="Percentual de cumprimento da meta / progresso da ação"
    )
    alerta_abaixo_80_porcento: bool = Field(
        False, description="Alerta se a execução estiver abaixo de 80% nos marcos de 2 e 5 anos"
    )
    alerta_marco_anos: str | None = Field(
        None, description="Mensagem de alerta para os marcos de 2 e 5 anos do edital CAPES"
    )

    model_config = ConfigDict(from_attributes=True)

    @model_validator(mode="after")
    def calcular_alerta_80(self):
        prog = float(self.progresso if self.progresso is not None else 0.0)
        self.percentual_atingimento = prog
        if prog < 80.0:
            self.alerta_abaixo_80_porcento = True
            self.alerta_marco_anos = f"Alerta: Execução da ação em {prog}%, abaixo do limiar de 80% exigido nos marcos de 2 anos e 5 anos."
        else:
            self.alerta_abaixo_80_porcento = False
            self.alerta_marco_anos = None
        return self


class TemaComPlanosResponse(TemaResponse):
    """Visão agregada de um tema estratégico com suas respectivas ações."""

    acoes: list[PlanoAcaoResponse] = []


# ── 3. Plano de Ação PEI ────────────────────────────────────────────────────
_PEI_STATUS_PUBLICADOS = frozenset(
    {
        "Publicado e integrado ao PDI",
        "Publicado (aguardando integração ao PDI)",
    }
)


def _validar_regras_pei(instancia: Any) -> None:
    """Valida obrigatoriedade condicional e consistência de vigência do PEI/PDI."""
    ies = getattr(instancia, "ies", None)
    if not ies or not str(ies).strip():
        raise ValueError("O campo 'IES da rede' é obrigatório.")

    status = getattr(instancia, "status", None)
    if not status or not str(status).strip():
        raise ValueError("O campo 'Status de aprovação' é obrigatório.")

    papel = str(getattr(instancia, "papel", None) or "").strip().lower()
    if papel == "coordenadora" and str(status).strip() == "Não possui":
        raise ValueError(
            "O PEI é obrigatório para a IES Coordenadora: o status 'Não possui' não é admitido."
        )

    ano_inicio = getattr(instancia, "ano_inicio", None)
    ano_fim = getattr(instancia, "ano_fim", None)
    if (
        ano_inicio is not None
        and str(ano_inicio).strip() != ""
        and ano_fim is not None
        and str(ano_fim).strip() != ""
    ):
        try:
            if int(ano_fim) < int(ano_inicio):
                raise ValueError(
                    "O ano de término da vigência deve ser maior ou igual ao ano de início."
                )
        except (TypeError, ValueError) as exc:
            if "maior ou igual" in str(exc):
                raise
            raise ValueError(
                "Os anos de início e término da vigência devem ser numéricos."
            ) from exc

    if str(status).strip() in _PEI_STATUS_PUBLICADOS:
        ato = getattr(instancia, "ato_normativo", None)
        if not ato or not str(ato).strip():
            raise ValueError(
                "O campo 'Ato normativo / Resolução de aprovação' é obrigatório para planos publicados."
            )
        if getattr(instancia, "data_envio", None) is None:
            raise ValueError(
                "O campo 'Data de aprovação / publicação' é obrigatório para planos publicados."
            )
        if ano_inicio is None or str(ano_inicio).strip() == "":
            raise ValueError(
                "O campo 'Ano de início da vigência' é obrigatório para planos publicados."
            )
        if ano_fim is None or str(ano_fim).strip() == "":
            raise ValueError(
                "O campo 'Ano de término da vigência' é obrigatório para planos publicados."
            )
        eixos = getattr(instancia, "eixos", None)
        if not eixos or not [e for e in eixos if str(e).strip()]:
            raise ValueError(
                "Selecione ao menos um eixo em 'Eixos contemplados no plano' para planos publicados."
            )
        arquivo = getattr(instancia, "arquivo", None) or getattr(instancia, "arquivo_id", None)
        link = getattr(instancia, "link_publico", None)
        if not (str(arquivo or "").strip() or str(link or "").strip()):
            raise ValueError(
                "Para planos publicados, informe o 'Arquivo do PEI / PDI (PDF)' ou o 'Link público / Repositório institucional'."
            )


class PlanoAcaoPeiBase(BaseModel):
    ies: str = Field(..., description="Sigla da IES participante")
    papel: str | None = Field(None, description="'coordenadora' ou 'associada'")
    status: str | None = Field("pendente", description="Status de aprovação do PEI/PDI")
    ato_normativo: str | None = Field(None, description="Ato normativo / Resolução de aprovação")
    data_envio: date | None = Field(None, description="Data de aprovação / publicação")
    ano_inicio: int | str | None = Field(None, description="Ano de início da vigência")
    ano_fim: int | str | None = Field(None, description="Ano de término da vigência")
    arquivo_id: UUID | None = Field(None, description="ID do arquivo retornado por /api/upload")
    link_publico: str | None = Field(None, description="Link público / Repositório institucional")
    eixos: list[str] | None = Field(None, description="Eixos contemplados no plano")
    metas_resumo: str | None = Field(
        None, max_length=1000, description="Principais metas e indicadores de internacionalização"
    )
    alinhamento_pdi: dict[str, Any] | None = Field(
        None, description="Comprovação de alinhamento ao PDI"
    )
    anuencia: dict[str, Any] | None = Field(None, description="Registro formal de 'De acordo'")
    pdi_referencia: dict[str, Any] | None = Field(None, description="Vigência e link do PDI")
    ano_referencia: int | None = Field(None, ge=2017, le=2035)
    pdi_inicio: int | None = Field(None, ge=2015, le=2035)
    pdi_fim: int | None = Field(None, ge=2015, le=2040)
    pdi_link: str | None = Field(None, max_length=512)
    anuencia_responsavel_nome: str | None = Field(None, max_length=255)
    anuencia_cargo: str | None = Field(None, max_length=128)
    anuencia_data: date | None = None
    anuencia_arquivo_id: UUID | None = None

    @model_validator(mode="before")
    @classmethod
    def normalizar_arquivo_alias(cls, data: Any):
        if isinstance(data, dict) and not data.get("arquivo_id") and data.get("arquivo"):
            data = dict(data)
            data["arquivo_id"] = data["arquivo"]
        return data

    @field_validator("data_envio", "anuencia_data", mode="before")
    @classmethod
    def normalizar_data_envio(cls, v: Any):
        return None if v == "" else v


class PlanoAcaoPeiCreate(PlanoAcaoPeiBase):
    @model_validator(mode="after")
    def validar_regras_criacao(self):
        _validar_regras_pei(self)
        return self


class PlanoAcaoPeiUpdate(BaseModel):
    ies: str | None = None
    papel: str | None = None
    status: str | None = None
    ato_normativo: str | None = None
    data_envio: date | None = None
    ano_inicio: int | str | None = None
    ano_fim: int | str | None = None
    arquivo_id: UUID | None = None
    link_publico: str | None = None
    eixos: list[str] | None = None
    metas_resumo: str | None = Field(None, max_length=1000)
    alinhamento_pdi: dict[str, Any] | None = None
    anuencia: dict[str, Any] | None = None
    pdi_referencia: dict[str, Any] | None = None
    ano_referencia: int | None = Field(None, ge=2017, le=2035)
    pdi_inicio: int | None = Field(None, ge=2015, le=2035)
    pdi_fim: int | None = Field(None, ge=2015, le=2040)
    pdi_link: str | None = Field(None, max_length=512)
    anuencia_responsavel_nome: str | None = Field(None, max_length=255)
    anuencia_cargo: str | None = Field(None, max_length=128)
    anuencia_data: date | None = None
    anuencia_arquivo_id: UUID | None = None

    @field_validator("data_envio", "anuencia_data", mode="before")
    @classmethod
    def normalizar_data_envio_upd(cls, v: Any):
        return None if v == "" else v

    @model_validator(mode="after")
    def validar_regras_atualizacao(self):
        if self.status is not None or self.ano_inicio is not None or self.ano_fim is not None:
            _validar_regras_pei(self)
        return self


class PlanoAcaoPeiResponse(PlanoAcaoPeiBase):
    id: UUID
    rede_id: str

    model_config = ConfigDict(from_attributes=True)


# ── 5. Vínculo Tema e PPGs (tema_ppg) ──────────────────────────────────────
class TemaPpgBase(BaseModel):
    tema_id: UUID | str | None = Field(None, description="ID (UUID) ou nome do Tema estratégico")
    tema_nome: str | None = Field(None, description="Nome do Tema estratégico")
    ies: str = Field(..., description="Sigla da IES do PPG (ex: 'UFG')")
    codigo_ppg: str = Field(..., description="Código oficial do PPG na CAPES")
    nome_ppg: str | None = Field(None, description="Nome do programa de pós-graduação")
    nota: int | str = Field(..., description="Nota CAPES do PPG ('A', '3', '4', '5', '6' ou '7')")
    is_ies_coordenadora: bool | None = Field(
        False, description="Indica se o PPG pertence à IES Coordenadora"
    )
    area_avaliacao: str | None = Field(None, description="Área de avaliação CAPES")
    modalidade: str | None = Field(
        None, description="Modalidade ('MESTRADO', 'DOUTORADO', 'AMBOS')"
    )
    situacao_ppg: str | None = Field(
        None, description="Situação do PPG na CAPES (ver SituacaoPpgEnum)"
    )
    natureza_ppg: str | None = Field(
        None, description="Natureza do PPG (ver NaturezaPpgEnum: 'ACADEMICO' ou 'PROFISSIONAL')"
    )
    is_ppg_em_rede: bool | None = Field(None, description="Indica se o PPG é em rede")
    ies_representante_sucupira: str | None = Field(
        None, description="IES representante na Plataforma Sucupira"
    )
    quadrienio_referencia: str | None = Field(None, description="Quadriênio de referência CAPES")
    elegivel_fomento: bool | None = Field(None, description="Se o PPG é elegível ao fomento CAPES")
    status_validacao_quadrienal: str | None = Field(
        None, description="Validação Quadrienal 2021–2024: 'pendente', 'validado' ou 'reprovado'"
    )
    comprovante_quadrienal_id: UUID | None = Field(
        None, description="ID do PDF comprobatório da validação Quadrienal 2021–2024"
    )
    arquivo_id: UUID | None = Field(None, description="ID do arquivo comprobatório")
    declaracao_sem_sombreamento: bool | None = Field(
        None, description="Declaração de ausência de sombreamento"
    )
    municipio_ppg: str | None = Field(None, description="Município do PPG")
    uf_ppg: str | None = Field(None, description="UF do PPG")
    idhm_municipio: float | None = Field(None, description="IDHM do município do PPG")
    idhm_ate_0699: bool | None = Field(None, description="Indica se o IDHM é <= 0.699")

    @field_validator("nota", mode="before")
    @classmethod
    def normalizar_nota(cls, v: Any) -> str:
        if isinstance(v, bool):
            raise ValueError("Nota CAPES inválida: deve ser 'A' ou 3 a 7.")
        if isinstance(v, int):
            if 3 <= v <= 7:
                return str(v)
            raise ValueError("Nota CAPES numérica deve estar entre 3 e 7.")
        if isinstance(v, str):
            norm = v.strip().upper()
            if norm in ("A", "3", "4", "5", "6", "7"):
                return norm
        raise ValueError("Nota CAPES inválida: informe 'A', '3', '4', '5', '6' ou '7'.")

    @model_validator(mode="after")
    def validar_elegibilidade_ppg_faq_iii(self):
        if self.situacao_ppg is not None:
            sit = self.situacao_ppg.strip().lower()
            if sit in (
                SituacaoPpgEnum.EM_DESATIVACAO.value,
                SituacaoPpgEnum.DESATIVADO.value,
            ):
                raise ValueError(
                    f"PPG em situação '{sit}' não pode compor a proposta nem o cômputo do porte (FAQ III 16–17)."
                )
            if sit != SituacaoPpgEnum.EM_FUNCIONAMENTO.value:
                raise ValueError(
                    f"Situação do PPG '{self.situacao_ppg}' inválida. Use 'em_funcionamento'."
                )
            self.situacao_ppg = sit

        if self.natureza_ppg is not None:
            nat = self.natureza_ppg.strip().upper()
            if nat not in (NaturezaPpgEnum.ACADEMICO.value, NaturezaPpgEnum.PROFISSIONAL.value):
                raise ValueError(
                    f"Natureza do PPG '{self.natureza_ppg}' inválida. Use 'ACADEMICO' ou 'PROFISSIONAL'."
                )
            self.natureza_ppg = nat

        if self.status_validacao_quadrienal is not None:
            stq = self.status_validacao_quadrienal.strip().lower()
            if stq not in ("pendente", "validado", "reprovado"):
                raise ValueError(
                    "status_validacao_quadrienal inválido: use 'pendente', 'validado' ou 'reprovado'."
                )
            self.status_validacao_quadrienal = stq

        if str(self.nota) == "A":
            validado = (
                self.status_validacao_quadrienal == "validado"
                and self.comprovante_quadrienal_id is not None
            )
            if self.status_validacao_quadrienal == "validado" and not validado:
                raise ValueError(
                    "Validação Quadrienal 2021–2024 exige o comprovante em PDF "
                    "(comprovante_quadrienal_id)."
                )
            if self.elegivel_fomento is True and not validado:
                raise ValueError(
                    "PPG com conceito 'A' pode constar na proposta, mas só é elegível ao fomento "
                    "após validação da Avaliação Quadrienal 2021–2024 com comprovante PDF "
                    "(FAQ III 15)."
                )
            self.elegivel_fomento = (
                bool(validado)
                if self.elegivel_fomento is None
                else (self.elegivel_fomento and validado)
            )
        elif self.elegivel_fomento is None:
            self.elegivel_fomento = True

        if self.is_ppg_em_rede and not (self.ies_representante_sucupira or "").strip():
            raise ValueError(
                "PPG em rede deve informar a 'ies_representante_sucupira' (item 4.4 / FAQ P8)."
            )
        return self

    @model_validator(mode="after")
    def derivar_idhm_por_municipio(self):
        if self.uf_ppg is not None:
            self.uf_ppg = self.uf_ppg.strip().upper()
        if self.idhm_municipio is not None:
            if not (0.0 <= self.idhm_municipio <= 1.0):
                raise ValueError("IDH-M do município deve estar entre 0.0 e 1.0.")
            self.idhm_ate_0699 = self.idhm_municipio <= 0.699
        return self


class TemaPpgCreate(TemaPpgBase):
    nome_ppg: str = Field(
        ..., min_length=1, description="Nome oficial do programa de pós-graduação"
    )

    @field_validator("ies", "codigo_ppg", "nome_ppg")
    @classmethod
    def validar_texto_obrigatorio(cls, v: str) -> str:
        texto = (v or "").strip()
        if not texto:
            raise ValueError("Campo obrigatório não pode ser vazio.")
        return texto

    @model_validator(mode="after")
    def validar_tema_informado(self):
        if not self.tema_id and not (self.tema_nome or "").strip():
            raise ValueError("Informe 'tema_id' ou 'tema_nome' para vincular o PPG ao tema.")
        return self


class TemaPpgResponse(TemaPpgBase):
    id: UUID
    rede_id: str

    model_config = ConfigDict(from_attributes=True)


class ValidacaoPpgCoordenadoraResponse(BaseModel):
    tema_id: UUID | str | None = None
    tema_nome: str
    ies_coordenadora: str | None
    atende_regra: bool = Field(
        ..., description="True se possui pelo menos um PPG nota 5, 6 ou 7 da IES Coordenadora"
    )
    total_ppgs_tema: int
    ppgs_validos: list[dict[str, Any]] = Field(default_factory=list)
    mensagem: str


class PorteAgregadoResponse(BaseModel):
    """Porte institucional agregado da rede (GC-012 / item 14.2 e 14.3)."""

    rede_id: str
    qtd_ies: int
    total_ppgs_elegiveis: int
    porte_agregado_limitado: int
    por_ies: dict[str, int] = Field(default_factory=dict)
    ppgs_desconsiderados: int = 0


# ── 6. Projetos da Rede ─────────────────────────────────────────────────────
STATUS_PROJETO_VALIDOS = frozenset({"ativo", "concluido", "suspenso"})


def _normalizar_status_projeto(valor: Any, *, padrao: str | None = None) -> str | None:
    """Normaliza status do projeto e valida domínio permitido."""
    if valor is None:
        return padrao
    if isinstance(valor, str):
        s = valor.strip().lower()
        if not s:
            return padrao
        if s == "concluído":
            s = "concluido"
        if s not in STATUS_PROJETO_VALIDOS:
            permitidos = ", ".join(sorted(STATUS_PROJETO_VALIDOS))
            raise ValueError(f"status inválido '{valor}'. Valores permitidos: {permitidos}.")
        return s
    return valor


def _validar_elegibilidade_coordenador_anexo_x(
    instancia: Any, *, exigir_completo: bool = False
) -> None:
    """Valida requisitos de elegibilidade do coordenador de projeto (Anexo X Cláusula Terceira)."""
    regime = getattr(instancia, "regime_vinculo", None)
    if regime is not None:
        reg_norm = regime.strip().lower()
        if reg_norm and reg_norm != "efetivo_permanente":
            raise ValueError(
                f"Regime de vínculo '{regime}' inválido para coordenador de projeto. "
                "Exige-se vínculo 'efetivo_permanente' (Anexo X Cláusula Terceira III)."
            )
        instancia.regime_vinculo = reg_norm or None

    declaracoes = (
        ("declaracao_nacionalidade", "nacionalidade brasileira ou visto permanente (inciso I)"),
        ("declaracao_saude", "aptidão física e mental (inciso V)"),
        ("declaracao_militar", "quitação com obrigações militares (inciso VI)"),
        ("declaracao_eleitoral", "quitação com obrigações eleitorais (inciso VII)"),
        (
            "declaracao_sem_impedimento_saida",
            "ausência de impedimento para se ausentar do país (inciso VIII)",
        ),
        (
            "declaracao_sem_restricao_cadin",
            "ausência de restrições na Dívida Ativa/CADIN (inciso IX)",
        ),
        ("declaracao_adimplente_capes", "adimplência perante a CAPES (inciso IX)"),
    )
    if exigir_completo and not (getattr(instancia, "coordenador_cpf", None) or "").strip():
        raise ValueError("O CPF do coordenador é obrigatório (Anexo X Cláusula Terceira).")
    for campo, desc in declaracoes:
        valor = getattr(instancia, campo, None)
        if exigir_completo and valor is not True:
            raise ValueError(
                f"Declaração obrigatória não atendida ({campo}): {desc} (Anexo X Cláusula Terceira)."
            )
        if getattr(instancia, campo, None) is False:
            raise ValueError(
                f"Declaração obrigatória não atendida ({campo}): {desc} (Anexo X Cláusula Terceira)."
            )

    vig_ini = getattr(instancia, "vigencia_inicio", None)
    vig_fim = getattr(instancia, "vigencia_fim", None)
    if vig_ini is not None and vig_fim is not None and vig_fim < vig_ini:
        raise ValueError("Data de fim da vigência do projeto não pode ser anterior ao início.")


class ProjetoBase(BaseModel):
    tema_id: UUID | str = Field(..., description="ID (UUID) ou nome do Tema Estratégico vinculado")
    titulo: str = Field(..., min_length=1, description="Título do projeto da rede")
    descricao: str | None = Field(None, description="Descrição e objetivos do projeto")
    coordenador: str | None = Field(None, description="Coordenador responsável pelo projeto")
    ies_executora: str | None = Field(None, description="Sigla da IES executora principal")
    status: str = Field("ativo", description="Status do projeto ('ativo', 'concluido', 'suspenso')")
    coordenador_cpf: str | None = Field(None, max_length=67)
    coordenador_beneficiario_id: UUID | None = None
    data_titulacao_doutorado: date | None = None
    regime_vinculo: str | None = None
    ppg_vinculado: str | None = None
    declaracao_nacionalidade: bool | None = None
    declaracao_militar: bool | None = None
    declaracao_eleitoral: bool | None = None
    declaracao_sem_impedimento_saida: bool | None = None
    declaracao_sem_restricao_cadin: bool | None = None
    declaracao_adimplente_capes: bool | None = None
    declaracao_saude: bool | None = None
    vigencia_inicio: date | None = None
    vigencia_fim: date | None = None
    numero_auxpe: str | None = None
    arquivo_id: UUID | None = None
    evento_impeditivo_data: date | None = None
    evento_impeditivo_tipo: str | None = None
    data_comunicacao_capes: date | None = None

    @field_validator(
        "data_titulacao_doutorado",
        "vigencia_inicio",
        "vigencia_fim",
        "evento_impeditivo_data",
        "data_comunicacao_capes",
        mode="before",
    )
    @classmethod
    def parsear_datas_projeto(cls, v: Any) -> date | None:
        return _parse_data_plano(v)

    @field_validator(
        "coordenador_beneficiario_id",
        "regime_vinculo",
        "ppg_vinculado",
        "numero_auxpe",
        "arquivo_id",
        "evento_impeditivo_tipo",
        mode="before",
    )
    @classmethod
    def limpar_vazios_projeto(cls, v: Any) -> Any:
        return _vazio_para_none(v)

    @field_validator("status", mode="before")
    @classmethod
    def validar_status_projeto(cls, v: Any) -> str:
        return _normalizar_status_projeto(v, padrao="ativo") or "ativo"

    @field_validator("coordenador_cpf")
    @classmethod
    def _tratar_coordenador_cpf(cls, v: str | None) -> str | None:
        return _anonimizar_cpf_coordenador(v)

    @model_validator(mode="before")
    @classmethod
    def normalizar_aliases_projeto(cls, data: Any):
        if isinstance(data, dict):
            out = dict(data)
            if not out.get("tema_id") and out.get("tema"):
                out["tema_id"] = out["tema"]
            if not out.get("titulo") and out.get("nome"):
                out["titulo"] = out["nome"]
            if not out.get("ies_executora") and out.get("ies"):
                out["ies_executora"] = out["ies"]
            return out
        return data


class ProjetoCreate(ProjetoBase):
    id: str | None = Field(None, description="Identificador customizado (gerado se omitido)")

    @model_validator(mode="after")
    def validar_elegibilidade_coordenador_anexo_x(self):
        _validar_elegibilidade_coordenador_anexo_x(self, exigir_completo=True)
        return self


class ProjetoUpdate(BaseModel):
    tema_id: UUID | str | None = None
    titulo: str | None = None
    descricao: str | None = None
    coordenador: str | None = None
    ies_executora: str | None = None
    status: str | None = None
    coordenador_cpf: str | None = Field(None, max_length=67)
    coordenador_beneficiario_id: UUID | None = None
    data_titulacao_doutorado: date | None = None
    regime_vinculo: str | None = None
    ppg_vinculado: str | None = None
    declaracao_nacionalidade: bool | None = None
    declaracao_militar: bool | None = None
    declaracao_eleitoral: bool | None = None
    declaracao_sem_impedimento_saida: bool | None = None
    declaracao_sem_restricao_cadin: bool | None = None
    declaracao_adimplente_capes: bool | None = None
    declaracao_saude: bool | None = None
    vigencia_inicio: date | None = None
    vigencia_fim: date | None = None
    numero_auxpe: str | None = None
    arquivo_id: UUID | None = None
    evento_impeditivo_data: date | None = None
    evento_impeditivo_tipo: str | None = None
    data_comunicacao_capes: date | None = None

    @field_validator(
        "data_titulacao_doutorado",
        "vigencia_inicio",
        "vigencia_fim",
        "evento_impeditivo_data",
        "data_comunicacao_capes",
        mode="before",
    )
    @classmethod
    def parsear_datas_projeto_update(cls, v: Any) -> date | None:
        return _parse_data_plano(v)

    @field_validator(
        "coordenador_beneficiario_id",
        "regime_vinculo",
        "ppg_vinculado",
        "numero_auxpe",
        "arquivo_id",
        "evento_impeditivo_tipo",
        mode="before",
    )
    @classmethod
    def limpar_vazios_projeto_update(cls, v: Any) -> Any:
        return _vazio_para_none(v)

    @field_validator("status", mode="before")
    @classmethod
    def validar_status_projeto_update(cls, v: Any) -> str | None:
        return _normalizar_status_projeto(v, padrao=None)

    @field_validator("coordenador_cpf")
    @classmethod
    def _tratar_coordenador_cpf(cls, v: str | None) -> str | None:
        return _anonimizar_cpf_coordenador(v)

    @model_validator(mode="before")
    @classmethod
    def normalizar_aliases_projeto(cls, data: Any):
        if isinstance(data, dict):
            out = dict(data)
            if not out.get("tema_id") and out.get("tema"):
                out["tema_id"] = out["tema"]
            if not out.get("titulo") and out.get("nome"):
                out["titulo"] = out["nome"]
            if not out.get("ies_executora") and out.get("ies"):
                out["ies_executora"] = out["ies"]
            # Preserva o hash gravado caso o formulário devolva o CPF mascarado sem alteração.
            if isinstance(out.get("coordenador_cpf"), str) and "*" in out["coordenador_cpf"]:
                out.pop("coordenador_cpf", None)
            return out
        return data

    @model_validator(mode="after")
    def validar_elegibilidade_coordenador_anexo_x(self):
        _validar_elegibilidade_coordenador_anexo_x(self)
        return self


class ProjetoResponse(ProjetoBase):
    id: str
    rede_id: str
    tema_nome: str | None = None
    tema: str | None = None
    prazo_comunicacao_capes: date | None = None
    alerta_prazo_comunicacao: str | None = None
    criado_em: datetime | None = None
    atualizado_em: datetime | None = None

    @field_validator("status", mode="before")
    @classmethod
    def validar_status_projeto_resp(cls, v: Any) -> str:
        if v is None or (isinstance(v, str) and not v.strip()):
            return "ativo"
        return str(v).strip()

    @field_validator("coordenador_cpf", mode="before")
    @classmethod
    def _tratar_coordenador_cpf(cls, v: str | None) -> str | None:
        return _mascarar_cpf_resposta(v)

    @model_validator(mode="after")
    def preencher_tema_alias(self):
        if not self.tema:
            self.tema = self.tema_nome or (str(self.tema_id) if self.tema_id is not None else None)
        if self.evento_impeditivo_data is not None:
            prazo = self.evento_impeditivo_data + timedelta(days=15)
            self.prazo_comunicacao_capes = prazo
            if self.data_comunicacao_capes is None:
                dias_rest = (prazo - date.today()).days
                if dias_rest < 0:
                    self.alerta_prazo_comunicacao = (
                        f"Prazo legal de 15 dias para comunicação de evento impeditivo à CAPES "
                        f"vencido há {-dias_rest} dia(s) (Anexo X Cláusula 8ª §3º/§4º)."
                    )
                else:
                    self.alerta_prazo_comunicacao = (
                        f"Comunicar evento impeditivo à CAPES até {prazo.isoformat()} "
                        f"({dias_rest} dia(s) restante(s) — Anexo X Cláusula 8ª §3º/§4º)."
                    )
        return self

    model_config = ConfigDict(from_attributes=True)
