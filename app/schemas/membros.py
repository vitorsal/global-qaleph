# -*- coding: utf-8 -*-
"""
membros.py — Schemas Pydantic para gestão de membros e solicitações ao Comitê Gestor.
"""

import re
from datetime import date, datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


# Domínio em rótulos separados por ponto, sem sobreposição: linear no tamanho da entrada.
# O padrão antigo (`[^@\s]+\.[^@\s]+`) era quadrático com muitos pontos (ReDoS, tarefa 63).
_RE_EMAIL = re.compile(r"^[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+$")
# RFC 5321: caminho máximo de 254 caracteres. Checado antes do regex.
EMAIL_MAX = 254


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
    if not email or len(email) > EMAIL_MAX or not _RE_EMAIL.match(email):
        raise ValueError("E-mail inválido.")
    return email


class MembroRedeItem(BaseModel):
    """Membro vinculado à rede (tipagem pública de GET /api/membros/{rede})."""

    id: str
    vinculo_id: str | None = None
    email: str | None = None
    nome: str | None = None
    papel: str | None = None
    funcao_rede: str | None = None
    cargo: str | None = None
    ies: str | None = None
    ies_origem: str | None = None
    tema_id: UUID | str | None = None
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
    email: str = Field(..., max_length=EMAIL_MAX, description="E-mail institucional do membro")
    papel: str = Field(..., description="Papel na rede")
    funcao_rede: str | None = None
    nome: str | None = None
    cpf: str | None = None
    cargo: str | None = None
    lattes: str | None = None
    orcid: str | None = None
    ies_origem: str | None = None
    tema_id: UUID | str | None = None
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
    email: str | None = Field(None, max_length=EMAIL_MAX)
    uid: str | None = None
    vinculo_id: UUID | str | None = None
    nome: str | None = None
    papel: str | None = None
    funcao_rede: str | None = None
    cpf: str | None = None
    cargo: str | None = None
    lattes: str | None = None
    orcid: str | None = None
    ies_origem: str | None = None
    tema_id: UUID | str | None = None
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
    def _validar_email(cls, v: str | None) -> str | None:
        return validar_email(v)

    @model_validator(mode="after")
    def _exigir_identificador(self) -> "AlterarMembroPayload":
        if not (self.email or self.uid or self.vinculo_id):
            raise ValueError("Informe `email`, `uid` ou `vinculo_id` para alterar o vínculo.")
        return self


class DesativarMembroPayload(BaseModel):
    """Payload para desativação / encerramento de mandato de um membro."""

    rede: str
    email: str | None = Field(None, max_length=EMAIL_MAX)
    uid: str | None = None
    vinculo_id: UUID | str | None = None
    motivo_saida: str = Field("Encerramento de mandato", description="Motivo para auditoria")
    data_fim: str | None = None
    # 4.1 A.1 (item 17.5): obrigatória no fim de mandato do Pró-Reitor (Form. 10.9).
    situacao_prestacao_contas: Literal["registrada", "pendente"] | None = None
    prestacao_contas_arquivo_id: UUID | None = None

    @field_validator("email")
    @classmethod
    def _validar_email(cls, v: str | None) -> str | None:
        return validar_email(v)


class ReenviarConvitePayload(BaseModel):
    rede: str
    email: str = Field(..., max_length=EMAIL_MAX)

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
    email: str = Field(..., max_length=EMAIL_MAX)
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
_GENERO_VALIDOS = frozenset({"feminino", "masculino", "nao_binario", "outro", "nao_informado"})
_RACA_COR_VALIDOS = frozenset({"branca", "preta", "parda", "amarela", "indigena", "nao_declarado"})
_FAIXA_SOCIO_VALIDOS = frozenset({"A", "B", "C", "D-E"})
_REGIME_VINCULO_VALIDOS = frozenset(
    {
        "efetivo_permanente",
        "substituto",
        "visitante",
        "voluntario",
        "temporario",
        "aposentado",
        "discente",
        "pos_doc",
        "sem_vinculo",
    }
)
_VINCULO_VALIDOS = frozenset({"docente", "discente", "tecnico", "pesquisador", "externo"})
_TIPO_CONTA_VALIDOS = frozenset({"conta_corrente_individual"})
_SITUACAO_MIGRATORIA_VALIDOS = frozenset(
    {
        "brasileiro_nato_naturalizado",
        "residencia_permanente_brasil",
        "visto_temporario_compativel",
        "residente_exterior_sem_visto",
        "nao_aplicavel",
    }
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
    cep_brasil: str | None = Field(None, max_length=16)
    cidade_brasil: str | None = Field(None, max_length=120)
    uf_brasil: str | None = Field(None, max_length=2)
    endereco_exterior: str | None = None
    endereco_profissional: str | None = None
    data_titulacao_doutorado: date | None = None
    vinculo: str | None = None
    regime_vinculo: str | None = None
    aposentado: bool | None = None
    situacao_migratoria: str | None = None
    servidor_publico: bool | None = None
    afastamento_dou_publicado: bool | None = None
    procurador_nome: str | None = Field(None, max_length=255)
    procurador_documento: str | None = Field(None, max_length=64)
    procuracao_arquivo_id: UUID | None = None
    genero: str | None = None
    raca_cor: str | None = None
    pcd: str | None = None
    faixa_socioeconomica: str | None = None
    banco: str | None = Field(None, max_length=120)
    agencia: str | None = Field(None, max_length=32)
    conta: str | None = Field(None, max_length=32)
    tipo_conta_bancaria: str | None = None
    beneficiario_acoes_afirmativas: bool | None = None
    carta_anuencia_brasil_arquivo_id: UUID | None = None
    carta_anuencia_exterior_arquivo_id: UUID | None = None
    aceite_domicilio_eletronico: bool | None = None
    # 4.1 A.4 (Form. 9.9): não acumula outra bolsa pública federal do mesmo nível.
    declaracao_nao_acumulacao: bool | None = None
    consentimento_lgpd: bool | None = None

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
        "cep_brasil",
        "cidade_brasil",
        "uf_brasil",
        "endereco_exterior",
        "endereco_profissional",
        "data_titulacao_doutorado",
        "vinculo",
        "regime_vinculo",
        "situacao_migratoria",
        "procurador_nome",
        "procurador_documento",
        "procuracao_arquivo_id",
        "genero",
        "raca_cor",
        "pcd",
        "faixa_socioeconomica",
        "banco",
        "agencia",
        "conta",
        "tipo_conta_bancaria",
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

    @field_validator("data_titulacao_doutorado", mode="before")
    @classmethod
    def _normalizar_data_titulacao(cls, v: Any) -> date | None:
        """Onda 2.5 (P-08): a coluna virou `DATE`; aceita ISO, DD/MM/AAAA e ano isolado."""
        if v is None or (isinstance(v, str) and not v.strip()):
            return None
        if isinstance(v, date):
            return v
        texto = str(v).strip()
        if re.fullmatch(r"\d{4}", texto):
            return date(int(texto), 1, 1)
        dt = _parse_data_br_ou_iso(texto)
        if isinstance(dt, date):
            return dt
        raise ValueError("Data de titulação de doutorado inválida (use AAAA-MM-DD ou DD/MM/AAAA).")

    @field_validator("cep_brasil")
    @classmethod
    def _normalizar_cep(cls, v: str | None) -> str | None:
        if v is None:
            return None
        dig = re.sub(r"\D", "", v)
        if len(dig) != 8:
            raise ValueError("CEP no Brasil inválido (informe 8 dígitos).")
        return f"{dig[:5]}-{dig[5:]}"

    @field_validator("uf_brasil")
    @classmethod
    def _normalizar_uf(cls, v: str | None) -> str | None:
        if v is None:
            return None
        uf = v.strip().upper()
        if not re.match(r"^[A-Z]{2}$", uf):
            raise ValueError("UF no Brasil inválida (use 2 letras, ex.: GO).")
        return uf

    @field_validator("vinculo")
    @classmethod
    def _validar_vinculo(cls, v: str | None) -> str | None:
        if v is None:
            return None
        norm = v.strip().lower()
        if norm not in _VINCULO_VALIDOS:
            raise ValueError(f"Vínculo inválido '{v}'.")
        return norm

    @field_validator("regime_vinculo")
    @classmethod
    def _validar_regime_vinculo(cls, v: str | None) -> str | None:
        if v is None:
            return None
        norm = v.strip().lower()
        if norm not in _REGIME_VINCULO_VALIDOS:
            raise ValueError(f"Regime de vínculo inválido '{v}'.")
        return norm

    @field_validator("genero")
    @classmethod
    def _validar_genero(cls, v: str | None) -> str | None:
        if v is None:
            return None
        norm = v.strip().lower()
        if norm not in _GENERO_VALIDOS:
            raise ValueError(f"Gênero inválido '{v}'.")
        return norm

    @field_validator("raca_cor")
    @classmethod
    def _validar_raca_cor(cls, v: str | None) -> str | None:
        if v is None:
            return None
        norm = v.strip().lower()
        if norm not in _RACA_COR_VALIDOS:
            raise ValueError(f"Raça/Cor inválida '{v}'.")
        return norm

    @field_validator("faixa_socioeconomica")
    @classmethod
    def _validar_faixa_socio(cls, v: str | None) -> str | None:
        if v is None:
            return None
        norm = v.strip().upper()
        if norm not in _FAIXA_SOCIO_VALIDOS:
            raise ValueError(f"Faixa socioeconômica inválida '{v}'.")
        return norm

    @field_validator("tipo_conta_bancaria")
    @classmethod
    def _validar_tipo_conta(cls, v: str | None) -> str | None:
        if v is None:
            return None
        norm = v.strip().lower()
        if norm not in _TIPO_CONTA_VALIDOS:
            raise ValueError("SIAFI aceita exclusivamente conta corrente individual no Brasil.")
        return norm

    @field_validator("situacao_migratoria")
    @classmethod
    def _validar_situacao_migratoria(cls, v: str | None) -> str | None:
        if v is None:
            return None
        norm = v.strip().lower()
        if norm not in _SITUACAO_MIGRATORIA_VALIDOS:
            raise ValueError(f"Situação migratória inválida '{v}'.")
        return norm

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


class VinculoParentescoCreatePayload(BaseModel):
    """Payload para declaração de vínculo de parentesco/conjugalidade até 3º grau (4.1 A.1)."""

    email_a: str = Field(..., max_length=EMAIL_MAX, description="E-mail da primeira pessoa")
    email_b: str = Field(..., max_length=EMAIL_MAX, description="E-mail da segunda pessoa")
    grau: int = Field(
        ...,
        ge=0,
        le=3,
        description="Grau de parentesco (0 = cônjuge/companheiro, 1 a 3 = parentesco até 3º grau)",
    )
    tipo: str | None = Field(
        None,
        max_length=64,
        description="Tipo/relação declarada (ex.: conjuge, pai_mae, irmao, tio_sobrinho)",
    )

    @field_validator("email_a", "email_b")
    @classmethod
    def _validar_emails(cls, v: str) -> str:
        res = validar_email(v)
        if not res:
            raise ValueError("E-mail inválido.")
        return res

    @field_validator("tipo")
    @classmethod
    def _normalizar_tipo(cls, v: str | None) -> str | None:
        if v is None:
            return None
        limpo = v.strip()
        return limpo[:64] if limpo else None

    @model_validator(mode="after")
    def _validar_emails_distintos(self) -> "VinculoParentescoCreatePayload":
        if self.email_a == self.email_b:
            raise ValueError("Os dois e-mails do vínculo de parentesco devem ser distintos.")
        return self


class VinculoParentescoItem(BaseModel):
    """Representação pública de um vínculo de parentesco declarado na rede."""

    id: str
    rede_id: str
    email_a: str
    email_b: str
    grau: int
    tipo: str | None = None
    declarado_por: str | None = None
    criado_em: str | None = None

    model_config = ConfigDict(extra="ignore")
