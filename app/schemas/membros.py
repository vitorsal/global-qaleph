# -*- coding: utf-8 -*-
"""
membros.py — Schemas Pydantic para gestão de membros e solicitações ao Comitê Gestor.
"""

import re
from datetime import date, datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


_RE_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def validar_cpf(valor: str | None) -> str | None:
    """Valida CPF pelos 2 dígitos verificadores (aceita com ou sem pontuação)."""
    if valor is None:
        return None
    limpo = re.sub(r"\D", "", str(valor))
    if not limpo:
        return None
    if len(limpo) != 11 or len(set(limpo)) == 1:
        raise ValueError("CPF inválido.")
    for pos in (9, 10):
        soma = sum(int(limpo[i]) * (pos + 1 - i) for i in range(pos))
        digito = ((soma * 10) % 11) % 10
        if digito != int(limpo[pos]):
            raise ValueError("CPF inválido.")
    return limpo


def extrair_lattes_id(valor: str | None) -> str | None:
    """Extrai o identificador numérico de 16 dígitos exigido por ck_beneficiarios_lattes_regex."""
    if not valor:
        return None
    m = re.search(r"(\d{16})", str(valor))
    return m.group(1) if m else None


def extrair_orcid_id(valor: str | None) -> str | None:
    """Extrai ORCID no formato 0000-0000-0000-000X exigido por ck_beneficiarios_orcid_regex."""
    if not valor:
        return None
    m = re.search(r"(\d{4}-\d{4}-\d{4}-\d{3}[\dX])", str(valor).upper())
    return m.group(1) if m else None


def validar_email(valor: str | None) -> str | None:
    """Valida e normaliza endereço de e-mail institucional."""
    if valor is None:
        return None
    email = str(valor).strip().lower()
    if not email or not _RE_EMAIL.match(email):
        raise ValueError("E-mail inválido.")
    return email


class MembroRedeItem(BaseModel):
    """Membro vinculado à rede (tipagem pública de GET /api/membros/{rede})."""

    id: str
    email: str | None = None
    nome: str | None = None
    papel: str | None = None
    funcao_rede: str | None = None
    cargo: str | None = None
    ies: str | None = None
    ies_origem: str | None = None
    tema_id: str | None = None
    projeto_id: str | None = None
    ppg: str | None = None
    lattes: str | None = None
    orcid: str | None = None
    status: str | None = None
    ativo: bool | None = None
    data_inicio: str | None = None
    data_fim: str | None = None
    atualizado_em: str | None = None

    model_config = ConfigDict(extra="ignore")


PAPEIS_VALIDOS = [
    "comite_administrativo",
    "comite_gestor",
    "coord_tema",
    "representante_programa",
    "responsavel_plano_acao",
    "beneficiario",
]


class CadastrarMembroPayload(BaseModel):
    """Payload para cadastro de um novo membro na rede."""

    rede: str = Field(..., description="Slug da rede")
    email: str = Field(..., description="E-mail institucional do membro")
    papel: str = Field(..., description="Papel na rede")
    funcao_rede: str | None = None
    nome: str | None = None
    cpf: str | None = None
    cargo: str | None = None
    lattes: str | None = None
    orcid: str | None = None
    ies_origem: str | None = None
    tema_id: str | None = None
    projeto_id: str | None = None
    ppg: str | None = None
    data_inicio: str | None = None
    documento: dict[str, Any] | str | UUID | list[str | UUID] | None = None
    documento_id: str | UUID | list[str | UUID] | None = None

    @field_validator("cpf")
    @classmethod
    def _validar_cpf(cls, v: str | None) -> str | None:
        return validar_cpf(v)

    @field_validator("email")
    @classmethod
    def _validar_email(cls, v: str) -> str:
        res = validar_email(v)
        if not res:
            raise ValueError("E-mail inválido.")
        return res


class AlterarMembroPayload(BaseModel):
    """Payload para alteração de dados de um membro existente."""

    rede: str
    email: str
    uid: str | None = None
    nome: str | None = None
    papel: str | None = None
    funcao_rede: str | None = None
    cpf: str | None = None
    cargo: str | None = None
    lattes: str | None = None
    orcid: str | None = None
    ies_origem: str | None = None
    tema_id: str | None = None
    projeto_id: str | None = None
    ppg: str | None = None
    data_inicio: str | None = None
    documento: dict[str, Any] | str | UUID | list[str | UUID] | None = None
    documento_id: str | UUID | list[str | UUID] | None = None

    @field_validator("cpf")
    @classmethod
    def _validar_cpf(cls, v: str | None) -> str | None:
        return validar_cpf(v)

    @field_validator("email")
    @classmethod
    def _validar_email(cls, v: str) -> str:
        res = validar_email(v)
        if not res:
            raise ValueError("E-mail inválido.")
        return res


class DesativarMembroPayload(BaseModel):
    """Payload para desativação / encerramento de mandato de um membro."""

    rede: str
    email: str | None = None
    uid: str | None = None
    motivo_saida: str = Field("Encerramento de mandato", description="Motivo para auditoria")
    data_fim: str | None = None

    @field_validator("email")
    @classmethod
    def _validar_email(cls, v: str | None) -> str | None:
        return validar_email(v)


class ReenviarConvitePayload(BaseModel):
    rede: str
    email: str

    @field_validator("email")
    @classmethod
    def _validar_email(cls, v: str) -> str:
        res = validar_email(v)
        if not res:
            raise ValueError("E-mail inválido.")
        return res


class SolicitarComiteGestorPayload(BaseModel):
    """Formulário público (sem login) para indicação ao Comitê Gestor."""

    rede: str
    email: str
    nome: str
    ies: str | None = None
    cargo: str | None = None
    papel: str | None = "comite_gestor"
    documento: dict[str, Any] | str | UUID | list[str | UUID] | None = None
    documento_id: str | UUID | list[str | UUID] | None = None

    @field_validator("email")
    @classmethod
    def _validar_email(cls, v: str) -> str:
        res = validar_email(v)
        if not res:
            raise ValueError("E-mail inválido.")
        return res


class DescartarSolicitacaoPayload(BaseModel):
    rede: str
    id: str


class HashCpfPayload(BaseModel):
    cpf: str = Field(..., description="CPF com ou sem pontuação")

    @field_validator("cpf")
    @classmethod
    def _validar_cpf(cls, v: str) -> str:
        res = validar_cpf(v)
        if not res:
            raise ValueError("CPF inválido.")
        return res


class HashCpfResponse(BaseModel):
    hash: str
    ultimos2: str


_PCD_VALIDOS = frozenset(
    {"nao_declarado", "nao_possui", "fisica", "visual", "auditiva", "intelectual", "multipla"}
)


def _parse_data_br_ou_iso(valor: Any) -> date | None:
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


class MeusDadosPayload(BaseModel):
    """Payload para o próprio membro/beneficiário completar seus dados pessoais e acadêmicos."""

    nome: str = Field(..., min_length=2, description="Nome completo")
    cargo: str | None = Field(None, description="Cargo ou vínculo na IES")
    ppg: str | None = None
    lattes: str | None = None
    orcid: str | None = None
    cpf: str | None = None
    passaporte: str | None = None
    data_nascimento: date | None = None
    telefone: str | None = Field(None, max_length=32)
    nacionalidade: str | None = None
    pais_residencia: str | None = None
    instituicao_exterior: str | None = None
    endereco_brasil: str | None = None
    endereco_profissional: str | None = None
    data_titulacao_doutorado: str | None = Field(None, max_length=10)
    vinculo: str | None = None
    genero: str | None = None
    raca_cor: str | None = None
    pcd: str | None = None
    faixa_socioeconomica: str | None = None
    banco: str | None = Field(None, max_length=120)
    agencia: str | None = Field(None, max_length=32)
    conta: str | None = Field(None, max_length=32)
    beneficiario_acoes_afirmativas: bool | None = None
    carta_anuencia_brasil_arquivo_id: UUID | None = None
    carta_anuencia_exterior_arquivo_id: UUID | None = None

    @field_validator("data_nascimento", mode="before")
    @classmethod
    def _parse_nasc(cls, v: Any) -> date | None:
        return _parse_data_br_ou_iso(v)

    @field_validator(
        "cargo",
        "ppg",
        "lattes",
        "orcid",
        "passaporte",
        "telefone",
        "nacionalidade",
        "pais_residencia",
        "instituicao_exterior",
        "endereco_brasil",
        "endereco_profissional",
        "data_titulacao_doutorado",
        "vinculo",
        "genero",
        "raca_cor",
        "pcd",
        "faixa_socioeconomica",
        "banco",
        "agencia",
        "conta",
        "carta_anuencia_brasil_arquivo_id",
        "carta_anuencia_exterior_arquivo_id",
        mode="before",
    )
    @classmethod
    def _limpar_vazio(cls, v: Any) -> Any:
        if isinstance(v, str) and not v.strip():
            return None
        return v

    @field_validator("cpf", mode="before")
    @classmethod
    def _validar_cpf_meus_dados(cls, v: str | None) -> str | None:
        if v is None or (isinstance(v, str) and ("*" in v or not v.strip())):
            return None
        return validar_cpf(v)

    @field_validator("pcd")
    @classmethod
    def _validar_pcd(cls, v: str | None) -> str | None:
        if v is None:
            return None
        norm = v.strip().lower()
        if norm not in _PCD_VALIDOS:
            raise ValueError(f"Valor de PcD inválido '{v}'.")
        return norm


class MembroResponse(BaseModel):
    ok: bool = True
    uid: str | None = None
    id: str | None = None
    mensagem: str
