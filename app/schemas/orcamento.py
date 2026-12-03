# -*- coding: utf-8 -*-
"""
orcamento.py — Schemas Pydantic para validação e serialização de dados orçamentários.
"""

import contextlib
from datetime import date, datetime
from enum import StrEnum
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class InstrumentoRepasseEnum(StrEnum):
    """Instrumentos de repasse financeiro admitidos na rede."""

    DESCENTRALIZACAO_ORCAMENTARIA = "descentralizacao_orcamentaria"
    TRANSFERENCIA_VOLUNTARIA = "transferencia_voluntaria"
    AUXPE = "auxpe"
    TED_SIMEC = "ted_simec"
    CONVENIO_TRANSFERE_GOV = "convenio_transfere_gov"
    OUTRO = "outro"


_INSTRUMENTOS_EXCLUSIVOS_COMITE_GESTOR = frozenset(
    {
        InstrumentoRepasseEnum.DESCENTRALIZACAO_ORCAMENTARIA.value,
        InstrumentoRepasseEnum.TRANSFERENCIA_VOLUNTARIA.value,
        InstrumentoRepasseEnum.TED_SIMEC.value,
        InstrumentoRepasseEnum.CONVENIO_TRANSFERE_GOV.value,
        "ted",
        "convenio",
    }
)

_INSTRUMENTOS_REPASSE_VALIDOS = _INSTRUMENTOS_EXCLUSIVOS_COMITE_GESTOR | frozenset(
    {
        InstrumentoRepasseEnum.AUXPE.value,
        InstrumentoRepasseEnum.OUTRO.value,
    }
)


def _validar_instrumento_repasse_e_nivel(
    nivel: str | None, instrumento_repasse: str | None
) -> str | None:
    """Valida domínio e compatibilidade entre nível de alocação e instrumento de repasse.

    Alteração de 16/04/2026 (item 13.1.1 do Edital nº 13/2025 e Manual AUXPE Seção 2):
    - 'comite_gestor' admite AUXPE além de TED/SIMEC, Convênio/Transfere.Gov,
      descentralização orçamentária e transferência voluntária;
    - 'tema' e 'projeto' não admitem instrumentos exclusivos de Comitê Gestor.
    """
    if instrumento_repasse is None or instrumento_repasse == "":
        return instrumento_repasse

    inst = instrumento_repasse.strip().lower()
    if inst not in _INSTRUMENTOS_REPASSE_VALIDOS:
        raise ValueError(
            f"Instrumento de repasse '{instrumento_repasse}' inválido. "
            f"Valores admitidos: {', '.join(sorted(_INSTRUMENTOS_REPASSE_VALIDOS))}."
        )

    if nivel in ("tema", "projeto") and inst in _INSTRUMENTOS_EXCLUSIVOS_COMITE_GESTOR:
        raise ValueError(
            f"Nível '{nivel}' não admite instrumento '{inst}'; "
            "instrumentos de TED/Convênio/descentralização são exclusivos de 'comite_gestor'. "
            "Para temas e projetos, utilize 'auxpe'."
        )

    return inst


class CodigoContrapartidaEnum(StrEnum):
    """Códigos oficiais de contrapartida institucional (incisos I a VIII)."""

    I_ATIVIDADES_LETIVAS_INT = "I_ATIVIDADES_LETIVAS_INT"
    II_PAGINAS_PPG_IDIOMAS = "II_PAGINAS_PPG_IDIOMAS"
    III_TREINAMENTO_CAPACITACAO = "III_TREINAMENTO_CAPACITACAO"
    IV_ACOLHIMENTO_VISITANTES = "IV_ACOLHIMENTO_VISITANTES"
    V_COMPARTILHAMENTO_IDIOMAS = "V_COMPARTILHAMENTO_IDIOMAS"
    VI_MANUTENCAO_INSTITUCIONAL = "VI_MANUTENCAO_INSTITUCIONAL"
    VII_ASSINATURAS_ANUIDADES = "VII_ASSINATURAS_ANUIDADES"
    VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS = "VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS"


class ItemFomentoFapEnum(StrEnum):
    """Itens elegíveis de fomento por Fundações de Amparo à Pesquisa (FAPs)."""

    MOBILIDADE_NACIONAL = "MOBILIDADE_NACIONAL"
    SEMINARIOS_INTERNOS_REDE = "SEMINARIOS_INTERNOS_REDE"
    BOLSAS_APOIO_ADMINISTRATIVO = "BOLSAS_APOIO_ADMINISTRATIVO"
    OUTROS = "OUTROS"


class MeioPagamentoAuxpeEnum(StrEnum):
    """Meios de pagamento oficiais do Cartão BB Pesquisa/CAPES (Manual AUXPE)."""

    CARTAO_CREDITO = "CARTAO_CREDITO"
    SAQUE_TAA_BB = "SAQUE_TAA_BB"
    SAQUE_VISA_PLUS_EXTERIOR = "SAQUE_VISA_PLUS_EXTERIOR"
    BOLETO_GRU_TAA = "BOLETO_GRU_TAA"
    BOLETO_GRU_CAIXA = "BOLETO_GRU_CAIXA"
    TED_TAA_BB = "TED_TAA_BB"


class OrcamentoBase(BaseModel):
    """Atributos fundamentais de uma linha orçamentária."""

    exercicio: int = Field(..., description="Ano do exercício financeiro (ex: 2026)")
    rubrica: str | None = Field(
        None, description="Rubrica de custeio/bolsa (ex: 'missoes_trabalho', 'bolsas')"
    )
    fonte: str | None = Field(
        "capes", description="Origem do recurso: 'capes', 'fap', 'contrapartida_ies', etc."
    )
    fonte_nome: str | None = Field(
        None, description="Nome da fonte por extenso (ex: 'FAPEG', 'FAPESP')"
    )
    coordenador: str | None = Field(None, description="Nome do coordenador responsável")
    papel: str | None = Field(None, description="'Coordenadora' ou 'Associada'")
    aprovado: float | None = Field(0.0, description="Valor aprovado em reais")
    executado: float | None = Field(0.0, description="Valor efetivamente executado")
    devolvido: float | None = Field(0.0, ge=0, description="Valor devolvido à CAPES em reais")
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
    tema_id: UUID | str | None = Field(None, description="Vínculo Nível 2: Tema Estratégico")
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
            for campo in ("aprovado", "executado", "devolvido", "solicitado", "valor_empenhado"):
                if data.get(campo) is None:
                    data[campo] = 0.0
            if not data.get("fonte"):
                data["fonte"] = "capes"

            # 1. Trava anual: normaliza exercicio
            ex = data.get("exercicio") or data.get("ano_exercicio")
            if ex is not None:
                with contextlib.suppress(ValueError, TypeError):
                    data["exercicio"] = int(ex)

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


def _validar_remanejamento_interno_campos(
    rubrica: str | None,
    permitir_remanejamento: bool | None,
    autorizacao_previa_capes_numero: str | None,
    *,
    exigir_rubrica_informada: bool = True,
) -> None:
    """Valida trava 4.1 C.4: remanejamento interno só em `manutencao_projetos` com autorização prévia."""
    if not permitir_remanejamento:
        return
    if (exigir_rubrica_informada or rubrica is not None) and (
        rubrica or ""
    ) != "manutencao_projetos":
        raise ValueError(
            "Remanejamento interno só é permitido na rubrica `Manutenção de projetos` (4.1 C.4)."
        )
    if not (autorizacao_previa_capes_numero or "").strip():
        raise ValueError(
            "Remanejamento interno exige o Nº da Autorização Prévia da CAPES (4.1 C.4)."
        )


class OrcamentoCreate(OrcamentoBase):
    """Payload para criação de uma nova linha orçamentária."""

    id: str | None = Field(None, description="ID customizado ou gerado automaticamente se omitido")
    permitir_remanejamento: bool | None = False
    autorizacao_previa_capes_numero: str | None = None
    autorizacao_previa_capes_data: date | None = None
    arquivo_autorizacao_id: UUID | None = None

    @field_validator("rubrica")
    @classmethod
    def validar_rubrica_oficial(cls, v: str | None) -> str | None:
        if v is None or v == "":
            return v
        rubrica_norm = v.strip().lower()
        rubricas_oficiais = (
            "missoes_trabalho",
            "manutencao_projetos",
            "acoes_institucionais",
            "bolsas",
        )
        if rubrica_norm not in rubricas_oficiais:
            raise ValueError(
                f"Rubrica '{v}' não permitida pelo Edital CAPES nº 13/2025. "
                f"Use uma das rubricas oficiais: {', '.join(rubricas_oficiais)}."
            )
        return rubrica_norm

    @model_validator(mode="after")
    def validar_remanejamento_interno(self):
        # 4.1 C.4: alteração interna só em `Manutenção de projetos`, com autorização prévia.
        _validar_remanejamento_interno_campos(
            self.rubrica,
            self.permitir_remanejamento,
            self.autorizacao_previa_capes_numero,
            exigir_rubrica_informada=True,
        )
        return self

    @model_validator(mode="after")
    def validar_instrumento_por_nivel(self):
        if not self.instrumento_repasse:
            self.instrumento_repasse = "ted" if self.nivel == "comite_gestor" else "auxpe"
        else:
            self.instrumento_repasse = _validar_instrumento_repasse_e_nivel(
                self.nivel, self.instrumento_repasse
            )
        if not self.tipo_recurso_auxpe:
            if (
                self.nivel == "comite_gestor"
                and self.instrumento_repasse != InstrumentoRepasseEnum.AUXPE.value
            ):
                self.tipo_recurso_auxpe = "ted_convenio"
            elif self.rubrica == "bolsas":
                self.tipo_recurso_auxpe = "bolsas"
            else:
                self.tipo_recurso_auxpe = "custeio_auxpe"
        return self


class OrcamentoUpdate(BaseModel):
    """Campos permitidos para atualização parcial de orçamento."""

    rubrica: str | None = None
    aprovado: float | None = None
    executado: float | None = None
    devolvido: float | None = Field(None, ge=0)
    solicitado: float | None = None
    valor_empenhado: float | None = None
    fonte_nome: str | None = None
    instrumento_repasse: str | None = None
    natureza_despesa: str | None = None
    tipo_recurso_auxpe: str | None = None
    coordenador: str | None = None
    papel: str | None = None
    nivel: str | None = None
    instituicao_id: str | None = None
    tema_id: UUID | str | None = None
    projeto_id: str | None = None
    tema: str | None = None
    ies: str | None = None
    missao_parametros: dict[str, Any] | None = None
    arquivo_id: UUID | None = None
    permitir_remanejamento: bool | None = None
    autorizacao_previa_capes_numero: str | None = None
    autorizacao_previa_capes_data: date | None = None
    arquivo_autorizacao_id: UUID | None = None

    @field_validator("rubrica")
    @classmethod
    def validar_rubrica_oficial(cls, v: str | None) -> str | None:
        if v is None or v == "":
            return v
        rubrica_norm = v.strip().lower()
        rubricas_oficiais = (
            "missoes_trabalho",
            "manutencao_projetos",
            "acoes_institucionais",
            "bolsas",
        )
        if rubrica_norm not in rubricas_oficiais:
            raise ValueError(
                f"Rubrica '{v}' não permitida pelo Edital CAPES nº 13/2025. "
                f"Use uma das rubricas oficiais: {', '.join(rubricas_oficiais)}."
            )
        return rubrica_norm

    @model_validator(mode="after")
    def validar_instrumento_por_nivel(self):
        self.instrumento_repasse = _validar_instrumento_repasse_e_nivel(
            self.nivel, self.instrumento_repasse
        )
        return self

    @model_validator(mode="after")
    def validar_remanejamento_interno(self):
        _validar_remanejamento_interno_campos(
            self.rubrica,
            self.permitir_remanejamento,
            self.autorizacao_previa_capes_numero,
            exigir_rubrica_informada=False,
        )
        return self


class OrcamentoResponse(OrcamentoBase):
    """Retorno completo da linha orçamentária persistida."""

    id: str
    rede_id: str
    permitir_remanejamento: bool | None = False
    autorizacao_previa_capes_numero: str | None = None
    autorizacao_previa_capes_data: date | None = None
    arquivo_autorizacao_id: UUID | None = None

    model_config = ConfigDict(from_attributes=True)


class OrcamentoResumo(BaseModel):
    """Consolidação e balanço orçamentário da rede."""

    total_solicitado: float
    total_aprovado: float
    total_empenhado: float
    total_executado: float
    total_devolvido: float = 0.0
    total_devolvido_saldo_nao_executado: float = 0.0
    saldo_remanescente: float
    percentual_executado: float
    por_rubrica: dict[str, dict[str, float]]
    por_exercicio: dict[str, dict[str, float]]
    total_comite_gestor: float = 0.0
    total_temas_projetos: float = 0.0
    total_fap: float = 0.0
    total_capes: float = 0.0
    porte_agregado: int = 0
    teto_anual_rede: float = 0.0
    teto_total_rede: float = 0.0
    percentual_teto_utilizado: float = 0.0
    por_ies: dict[str, dict[str, float]] = Field(default_factory=dict)
    indice_equidade_ies: float | None = None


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
    arquivo_id: UUID | None = None
    formato: str | None = "pdf"


_SUBRUBRICAS_AUXPE_26 = frozenset(
    {
        "PJ_LOCACAO_MAQUINAS",
        "PJ_TRADUCAO_REVISAO",
        "PJ_APOIO_TECNICO",
        "PJ_COMUNICACAO_DIVULGACAO",
        "PJ_INTERPRETACAO_SIMULTANEA",
        "PF_TRADUCAO_REVISAO",
        "PF_TECNICO_PONTUAL",
        "MC_GRAFICOS_TECNICOS",
        "EV_PJ_PASSAGENS_PALESTRANTE",
        "EV_PJ_HOSPEDAGEM_PALESTRANTE",
        "EV_PJ_ANAIS",
        "EV_PJ_MATERIAL_DIVULGACAO",
        "EV_PJ_ESTRUTURA",
        "EV_PJ_EQUIPAMENTOS",
        "EV_PJ_TI",
        "EV_PJ_REGISTRO",
        "EV_PJ_TRADUCAO_LIBRAS",
        "EV_PJ_ADMIN_LOGISTICA",
        "EV_PJ_COFFEE_BREAK",
        "EV_PJ_BRINQUEDOTECA",
        "EV_PF_TRADUCAO_LIBRAS",
        "EV_PF_ADMIN_LOGISTICA",
        "MIS_PASSAGENS",
        "MIS_DIARIAS_INTERNACIONAIS",
        "MIS_DIARIAS_NACIONAIS_ESTRANGEIRO",
        "MIS_SEGURO_SAUDE",
    }
)

_SUBRUBRICAS_EXIGEM_JUSTIFICATIVA = frozenset(
    {
        "PJ_LOCACAO_MAQUINAS",
        "EV_PJ_EQUIPAMENTOS",
        "EV_PJ_COFFEE_BREAK",
        "EV_PJ_BRINQUEDOTECA",
    }
)

_VEDACOES_MANUAL_22 = frozenset(
    {
        *(
            f"MAN_{r}"
            for r in (
                "I",
                "II",
                "III",
                "IV",
                "V",
                "VI",
                "VII",
                "VIII",
                "IX",
                "X",
                "XI",
                "XII",
                "XIII",
                "XIV",
                "XV",
                "XVI",
                "XVII",
                "XVIII",
                "XIX",
            )
        ),
        "NEPOTISMO",
        "REMARCACAO_BAGAGEM",
        "TAXA_GERENCIAMENTO",
    }
)

_MAPA_MEIO_PARA_FORMA_PAGAMENTO = {
    "CARTAO_CREDITO": "compra_credito",
    "SAQUE_TAA_BB": "saque",
    "SAQUE_VISA_PLUS_EXTERIOR": "saque",
    "BOLETO_GRU_TAA": "boleto_gru",
    "BOLETO_GRU_CAIXA": "boleto_gru",
    "TED_TAA_BB": "ted",
}

_MEIOS_PAGAMENTO_DEBITO_VEDADOS = frozenset(
    {"debito", "cartao_debito", "funcao_debito", "débito", "cartão_débito"}
)


class RegistrarDespesaPayload(BaseModel):
    rede: str | None = None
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
    meio_pagamento_auxpe: str | None = None
    tipo_despesa: str
    subtipo_despesa: str | None = None
    subrubrica_codigo: str | None = None
    justificativa_necessidade: str | None = None
    # Legado (checklist manual de 22 vedações): aceito como ciência, mas não é mais exigido completo.
    vedacoes_verificadas: list[str] | None = None
    # 4.1 C.1: declaração única de ciência das vedações (a verificação é automática no backend).
    declaracao_ciencia_vedacoes: bool | None = None
    titular_conta_documento: str | None = None
    # 4.1 C.5: compra parcelada é vedada no Cartão BB Pesquisa/CAPES (crédito à vista).
    parcelas: int | None = Field(None, ge=1)
    compra_parcelada: bool | None = None
    natureza_despesa: str | None = None
    descricao: str | None = None
    comprovante_despesa: ComprovantePayload | UUID | list[UUID] | None = None
    comprovante_despesa_id: UUID | list[UUID] | None = None
    arquivo_id: UUID | None = None
    comprovante_viagem: dict[str, Any] | UUID | list[UUID] | None = None
    pesquisa_preco: dict[str, Any] | UUID | list[UUID] | None = None
    declaracao_ausencia_parentesco: bool | None = None
    favorecido_socios_declarados: bool | None = None
    moeda: str | None = "BRL"
    valor_moeda_original: float | None = Field(None, ge=0)
    taxa_conversao: float | None = Field(None, gt=0)
    fonte_taxa: str | None = None
    plano_trabalho_id: UUID | None = None
    beneficiario_id: UUID | None = None

    projeto_id: str | None = None
    pedido_id: str | None = None
    sequencia: str | None = None
    exercicio_divergente: bool | None = False
    justificativa_exercicio: str | None = None
    permitir_estouro: bool | None = False
    justificativa_estouro: str | None = None

    @model_validator(mode="before")
    @classmethod
    def normalizar_contrato_formulario(cls, data: Any) -> Any:
        """Aceita tanto o formato aninhado legado quanto os campos planos do formulário `despesas`."""
        if not isinstance(data, dict):
            return data
        out = dict(data)
        if not out.get("rede") and out.get("rede_id"):
            out["rede"] = out["rede_id"]

        if not out.get("favorecido"):
            fav_nome = out.get("favorecido_nome")
            fav_doc = out.get("favorecido_documento")
            fav_tipo = out.get("favorecido_tipo_documento")
            if fav_nome or fav_doc or fav_tipo:
                tipo_norm = str(fav_tipo or "").strip().lower()
                if tipo_norm == "estrangeiro":
                    tipo_norm = "outro"
                out["favorecido"] = {
                    "tipo_documento": tipo_norm or "cpf",
                    "documento": str(fav_doc or "").strip(),
                    "nome": str(fav_nome or "").strip(),
                }

        meio = out.get("meio_pagamento_auxpe")
        if not out.get("forma_pagamento") and meio:
            meio_str = str(meio).strip()
            meio_upper = meio_str.upper()
            if meio_str.lower() in _MEIOS_PAGAMENTO_DEBITO_VEDADOS:
                out["forma_pagamento"] = meio_str.lower()
            else:
                out["forma_pagamento"] = _MAPA_MEIO_PARA_FORMA_PAGAMENTO.get(
                    meio_upper, meio_str.lower()
                )

        if (
            not out.get("comprovante_despesa_id")
            and not out.get("comprovante_despesa")
            and out.get("arquivo_id")
        ):
            out["comprovante_despesa_id"] = out["arquivo_id"]

        return out

    @model_validator(mode="after")
    def vedar_capital_e_bolsa_em_custeio(self):
        if (self.tipo_despesa or "").strip().lower() == "capital":
            raise ValueError(
                "Despesa de 'capital' é vedada pelo Edital nº 13/2025 (item 13.5 I) e Manual AUXPE."
            )
        if self.natureza_despesa and self.natureza_despesa.strip().lower() == "capital":
            raise ValueError(
                "Natureza de despesa 'capital' é vedada pelo Edital nº 13/2025 (item 13.5 I)."
            )
        if self.rubrica and self.rubrica.strip().lower() == "bolsas":
            raise ValueError(
                "Rubrica 'bolsas' não é permitida na execução de despesas de custeio (use a gestão de bolsas)."
            )
        return self

    @model_validator(mode="after")
    def validar_subrubrica_e_justificativa(self):
        if self.subrubrica_codigo is not None:
            cod = self.subrubrica_codigo.strip().upper()
            if cod not in _SUBRUBRICAS_AUXPE_26:
                raise ValueError(
                    f"Subrubrica '{self.subrubrica_codigo}' não pertence às 26 subrubricas oficiais do Manual AUXPE."
                )
            self.subrubrica_codigo = cod
            if cod in _SUBRUBRICAS_EXIGEM_JUSTIFICATIVA and not (
                self.justificativa_necessidade and self.justificativa_necessidade.strip()
            ):
                raise ValueError(
                    f"A subrubrica '{cod}' exige o preenchimento de 'justificativa_necessidade'."
                )
        return self

    @model_validator(mode="after")
    def validar_declaracao_ciencia_vedacoes(self):
        if self.declaracao_ciencia_vedacoes is False:
            raise ValueError(
                "É obrigatório declarar ciência das vedações do Manual AUXPE / Edital 13.5 "
                "(declaracao_ciencia_vedacoes)."
            )
        return self

    @model_validator(mode="after")
    def vedar_transferencia_mesmo_titular(self):
        forma = (self.forma_pagamento or "").strip().lower()
        meio_raw = (self.meio_pagamento_auxpe or "").strip().lower()
        if forma in _MEIOS_PAGAMENTO_DEBITO_VEDADOS or meio_raw in _MEIOS_PAGAMENTO_DEBITO_VEDADOS:
            raise ValueError(
                "Função débito é vedada no Cartão BB Pesquisa/CAPES (Manual AUXPE Seções 2 e 4)."
            )
        if self.compra_parcelada or (self.parcelas is not None and self.parcelas > 1):
            raise ValueError(
                "Compra parcelada é vedada no Cartão BB Pesquisa/CAPES: use crédito à vista "
                "(Manual AUXPE, p. 13–15; 4.1 C.5)."
            )
        if self.titular_conta_documento and self.favorecido and self.favorecido.documento:
            doc_titular = "".join(c for c in self.titular_conta_documento if c.isdigit())
            doc_fav = "".join(c for c in self.favorecido.documento if c.isdigit())
            if doc_titular and doc_fav and doc_titular == doc_fav:
                raise ValueError(
                    "Vedada transferência para conta bancária do mesmo titular (Manual AUXPE Seções 2 e 4)."
                )
        return self


class CorrigirLancamentoPayload(BaseModel):
    rede: str
    colecao: str
    id: str
    campos: dict[str, Any] | None = None
    cancelar: bool | None = False
    motivo: str
    permitir_estouro: bool | None = False


class CorrigirOrcamentoPayload(BaseModel):
    """Schema tipado para correção auditável de dotação orçamentária."""

    model_config = ConfigDict(extra="forbid")

    motivo: str = Field(
        ..., min_length=5, description="Motivo da correção para trilha de auditoria"
    )
    aprovado: float | None = Field(None, ge=0)
    solicitado: float | None = Field(None, ge=0)
    valor_empenhado: float | None = Field(None, ge=0)
    data_empenho: str | None = None
    coordenador: str | None = None
    papel: str | None = None
    ordem: int | None = None
    ies_tema: str | None = None
    projeto_id: str | None = None
    instrumento_repasse: str | None = None
    numero_instrumento: str | None = None
    missao_parametros: dict[str, Any] | None = None
    natureza_despesa: str | None = None
    ativa: bool | None = None


class CorrigirRepassePayload(BaseModel):
    """Schema tipado para correção auditável de repasse financeiro."""

    model_config = ConfigDict(extra="forbid")

    motivo: str = Field(
        ..., min_length=5, description="Motivo da correção para trilha de auditoria"
    )
    vigencia: dict[str, Any] | None = None
    prazo_prestacao_contas: str | None = None
    parcelas: list[dict[str, Any]] | None = None
    cronograma_desembolso: list[dict[str, Any]] | None = None
    situacao: str | None = None
    valor_total: float | None = Field(None, ge=0)
    numero_auxpe: str | None = None
    anexos_formalizacao: list[Any] | None = None
    rendimentos_aplicacao: float | None = None
    prorrogacao: dict[str, Any] | None = None
    diligencias: list[dict[str, Any]] | None = None
    declaracao_veracidade: bool | None = None
    cartao_pesquisa: str | None = None
    ies: str | None = None
    projeto_id: str | None = None


class CorrigirDespesaPayload(BaseModel):
    """Schema tipado para correção ou cancelamento auditável de despesa."""

    model_config = ConfigDict(extra="forbid")

    motivo: str = Field(
        ..., min_length=5, description="Motivo da correção para trilha de auditoria"
    )
    cancelar: bool = False
    permitir_estouro: bool = False
    valor: float | None = Field(None, ge=0)
    data_despesa: str | None = None
    descricao: str | None = None
    subtipo_despesa: str | None = None
    tipo_despesa: str | None = None
    forma_pagamento: str | None = None
    natureza_despesa: str | None = None
    comprovante_despesa: str | None = None
    comprovante_viagem: str | None = None
    pesquisa_preco: str | None = None
    declaracao_ausencia_parentesco: bool | None = None
    analise: dict[str, Any] | None = None
    pedido_id: str | None = None
    projeto_id: str | None = None
    repasse_id: str | None = None
    orcamento_id: str | None = None
    favorecido: dict[str, Any] | None = None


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
    # II e III apontam para os códigos do CodigoContrapartidaEnum — os mesmos do
    # pré-carregamento e da auditoria das 30 obrigatórias. Os aliases antigos
    # (_PPG_LE / _CAPACITACAO_EQUIPE) seguem aceitos na entrada.
    "paginas_ppg_outros_idiomas": "II_PAGINAS_PPG_IDIOMAS",
    "ii_paginas_ppg_idiomas": "II_PAGINAS_PPG_IDIOMAS",
    "ii_paginas_ppg_le": "II_PAGINAS_PPG_IDIOMAS",
    "treinamento_capacitacao": "III_TREINAMENTO_CAPACITACAO",
    "iii_treinamento_capacitacao": "III_TREINAMENTO_CAPACITACAO",
    "iii_capacitacao_equipe": "III_TREINAMENTO_CAPACITACAO",
    "acolhimento_visitantes": "IV_ACOLHIMENTO_VISITANTES",
    "iv_acolhimento_visitantes": "IV_ACOLHIMENTO_VISITANTES",
    "compartilhamento_capacitacao_linguistica": "V_COMPARTILHAMENTO_IDIOMAS",
    "v_compartilhamento_idiomas": "V_COMPARTILHAMENTO_IDIOMAS",
}


class ContrapartidaCreate(BaseModel):
    """Payload para criação de contrapartida institucional de uma IES."""

    ies: str = Field(..., min_length=1, description="Sigla da IES participante")
    codigo_contrapartida: str = Field(
        ...,
        min_length=1,
        description=(
            "Código oficial da contrapartida institucional "
            "(ver CodigoContrapartidaEnum: I_ATIVIDADES_LETIVAS_INT a VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS)"
        ),
    )
    descricao: str = Field(..., min_length=2, description="Descrição da contrapartida")
    valor_estimado: float = Field(0, ge=0, description="Valor financeiro estimado")
    exercicio: int = Field(..., ge=2026, le=2031, description="Ano de exercício")
    responsavel: str | None = None
    status: str = Field(
        "ofertada", description="'ofertada', 'em_execucao', 'cumprida', 'nao_cumprida'"
    )
    comprovacao: str | None = None
    tema_id: UUID | str | None = None
    arquivo_id: UUID | None = None

    @model_validator(mode="before")
    @classmethod
    def normalizar_ies_contrapartida(cls, data: Any):
        if isinstance(data, dict):
            if not data.get("ies") and data.get("instituicao_id"):
                data["ies"] = data["instituicao_id"]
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
    codigo_contrapartida: str | None = None
    descricao: str
    valor_estimado: float
    exercicio: int
    responsavel: str | None = None
    status: str
    comprovacao: str | None = None
    tema_id: UUID | str | None = None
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
    exercicio: int = Field(..., ge=2026, le=2031)
    status: str = Field("vigente", description="'negociacao', 'vigente', 'encerrado'")
    tema_id: UUID | str | None = None
    numero_act: str | None = None
    data_assinatura_act: date | None = None
    vigencia_act_inicio: date | None = None
    vigencia_act_fim: date | None = None
    arquivo_act_id: UUID | None = None
    arquivo_plano_trabalho_id: UUID | None = None
    arquivo_id: UUID | None = None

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
    tema_id: UUID | str | None = None
    numero_act: str | None = None
    data_assinatura_act: date | None = None
    vigencia_act_inicio: date | None = None
    vigencia_act_fim: date | None = None
    arquivo_act_id: UUID | None = None
    arquivo_plano_trabalho_id: UUID | None = None
    arquivo_id: UUID | None = None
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
    duracao_meses: float | None = None
    duracao_dias: int | None = None
    duracao_dias_corridos: int | None = None
    duracao_mensalidades: float | None = None
    quantidade: int | None = None
    valor_unitario: float | None = None
    valor_total: float | None = None
    valor_original_aprovado: float | None = None
    alocacao_instancia: str | None = None
    alocacao_tema: str | None = None
    alocacao_projeto_id: str | None = None

    model_config = ConfigDict(extra="ignore")

    @model_validator(mode="after")
    def _duracao_canonica(self):
        from app.core.duracao_canonica import normalizar_cota

        normalizar_cota(self)
        return self

    @field_validator(
        "ano",
        "duracao_meses",
        "duracao_dias",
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


class TetoOrcamentarioResponse(BaseModel):
    """Teto orçamentário da rede conforme item 14.3 do Edital nº 13/2025 (FIN-002)."""

    rede_id: str
    qtd_ies: int
    porte_agregado_ppgs: int
    porte_agregado_limitado: int
    teto_anual: float
    teto_total_4_anos: float
    valor_aprovado_atual: float = 0.0
    percentual_utilizado: float = 0.0
    memoria_calculo: str | None = None


class ParametrosOrcamentariosPayload(BaseModel):
    """Parâmetros orçamentários da rede (FIN-002)."""

    qtd_ies: int = Field(..., ge=1, le=10)
    porte_agregado_ppgs: int = Field(..., ge=0)
    valor_solicitado: float | None = Field(None, ge=0)
    valor_aprovado: float | None = Field(None, ge=0)
    percentual_reducao: float | None = Field(None, ge=0, le=30)
    arquivo_readequacao_id: UUID | None = None


class ParametrosOrcamentariosResponse(BaseModel):
    rede_id: str
    qtd_ies: int
    porte_agregado_ppgs: int
    porte_agregado_limitado: int
    teto_anual: float
    teto_total_4_anos: float
    valor_solicitado: float | None = None
    valor_aprovado: float | None = None
    percentual_reducao: float | None = None

    model_config = ConfigDict(from_attributes=True)


class CoberturaContrapartidasResponse(BaseModel):
    """Cobertura de contrapartidas por IES (FIN-012)."""

    rede_id: str
    ies_rede: list[str] = Field(default_factory=list)
    ies_sem_contrapartida: list[str] = Field(default_factory=list)
    obrigatorias_nao_declaradas: list[str] = Field(default_factory=list)
    nao_cumpridas: list[dict[str, Any]] = Field(default_factory=list)
    atende_regra: bool = False


class DespesaItemResponse(BaseModel):
    """Item de despesa executada da rede (Passo 2.9 — tipagem de GET /despesas)."""

    id: str
    rede_id: str
    repasse_id: str | None = None
    orcamento_id: str | None = None
    exercicio: int | None = None
    rubrica: str | None = None
    ies: str | None = None
    tema: str | None = None
    projeto_id: str | None = None
    valor: float = 0.0
    data_despesa: str | None = None
    tipo_despesa: str | None = None
    subtipo_despesa: str | None = None
    forma_pagamento: str | None = None
    meio_pagamento_auxpe: str | None = None
    vedacao_verificada: bool | None = None
    numero_comprovante: str | None = None
    arquivo_id: str | None = None
    moeda: str | None = None
    valor_moeda_original: float | None = None
    taxa_conversao: float | None = None
    favorecido_socios_declarados: bool | None = None
    plano_trabalho_id: str | None = None
    subrubrica_codigo: str | None = None
    declaracao_ausencia_parentesco: bool | None = None

    model_config = ConfigDict(extra="ignore")


class RepasseItemResponse(BaseModel):
    """Item de repasse (AUXPE/TED/Convênio) da rede (Passo 2.9 — tipagem de GET /repasses)."""

    id: str
    rede_id: str
    tipo_instrumento: str | None = None
    numero_processo: str | None = None
    numero_auxpe: str | None = None
    ies: str | None = None
    tema_id: UUID | str | None = None
    ano: int | None = None
    valor_repassado: float = 0.0
    valor_total: float = Field(0.0, description="Alias legado de valor_repassado")
    situacao: str | None = None
    arquivo_id: str | None = None
    data_repasse: str | None = None
    valor_bruto: float | None = None
    valor_liquido: float | None = None
    numero_ordem_bancaria: str | None = None
    habilitacao_exterior_ate: str | None = None
    vigencia_inicio: str | None = None
    vigencia_fim: str | None = None
    prazo_prestacao_contas: str | None = None
    projeto_id: str | None = None

    model_config = ConfigDict(extra="ignore")


class CatalogoSubrubricaItem(BaseModel):
    codigo: str
    categoria: str
    descricao: str
    exige_justificativa: bool = False
    base_normativa: str
    ativo: bool = True

    model_config = ConfigDict(from_attributes=True)


class UsoCartaoItemResponse(BaseModel):
    """Linha agregada de uso do Cartão BB Pesquisa / CAPES (vw_uso_cartao_dia_mes — F-07)."""

    rede_id: str
    repasse_id: UUID
    data_despesa: date
    mes_referencia: date
    qtd_saques_dia: int = 0
    valor_saques_dia: float = 0.0
    valor_boletos_dia: float = 0.0
    valor_ted_dia: float = 0.0
    valor_saques_mes: float = 0.0
    valor_boletos_mes: float = 0.0
    excede_limite_saques_dia: bool = False
    excede_limite_saques_mes: bool = False
    excede_limite_boletos_dia: bool = False
    excede_limite_boletos_mes: bool = False
    excede_limite_ted_dia: bool = False


class UsoCartaoResumoResponse(BaseModel):
    """Resumo e flags de alertas mensais/diários do Cartão BB Pesquisa / CAPES (F-07)."""

    rede_id: str
    total_registros: int = 0
    excede_limite_saques_mes: bool = False
    excede_limite_boletos_mes: bool = False
    excede_limite_saques_dia: bool = False
    excede_limite_boletos_dia: bool = False
    excede_limite_ted_dia: bool = False
    max_saques_dia: int = 0
    limite_saques_dia: int = 5
    limite_saques_mes: float = 40000.0
    limite_boletos_mes: float = 120000.0
    maior_valor_saques_mes: float = 0.0
    maior_valor_boletos_mes: float = 0.0
    itens: list[UsoCartaoItemResponse] = Field(default_factory=list)


class ExecucaoFinanceiraIesItem(BaseModel):
    """Execução financeira, contrapartidas e FAPs por IES (vw_analitico_execucao_financeira_ies — K-03)."""

    rede_id: str
    ies: str
    papel: str | None = None
    regiao: str | None = None
    uf: str | None = None
    orcamento_aprovado: float = 0.0
    orcamento_empenhado: float = 0.0
    orcamento_executado: float = 0.0
    total_contrapartidas: int = 0
    contrapartidas_cumpridas: int = 0
    total_fap_estimado: float = 0.0
    total_fap_executado: float = 0.0


# ── Devoluções via GRU (Form 9.11) ────────────────────────────────────────────

NaturezaDevolucao = Literal["saldo_nao_executado", "valor_ja_executado"]


class DevolucaoBase(BaseModel):
    """Campos comuns da devolução GRU (Form 9.11)."""

    orcamento_id: str | None = Field(None, max_length=128)
    repasse_id: UUID | None = None
    relatorio_id: UUID | None = None
    numero_gru: str = Field(..., min_length=1, max_length=64)
    valor: float = Field(..., gt=0)
    data_devolucao: date
    motivo: str = Field(..., min_length=1)
    natureza: NaturezaDevolucao = "saldo_nao_executado"
    comprovante_arquivo_id: UUID

    @field_validator("numero_gru", "motivo")
    @classmethod
    def _sem_branco(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("não pode ser vazio")
        return v

    @model_validator(mode="after")
    def _exige_vinculo(self):
        if not self.orcamento_id and not self.repasse_id:
            raise ValueError("informe orcamento_id e/ou repasse_id")
        return self

    @field_validator("data_devolucao")
    @classmethod
    def _nao_futura(cls, v: date) -> date:
        if v > date.today():
            raise ValueError("data_devolucao não pode estar no futuro")
        return v


class DevolucaoCreate(DevolucaoBase):
    pass


class DevolucaoUpdate(BaseModel):
    """Atualização parcial; os campos enviados são revalidados pelo serviço."""

    orcamento_id: str | None = Field(None, max_length=128)
    repasse_id: UUID | None = None
    numero_gru: str | None = Field(None, min_length=1, max_length=64)
    valor: float | None = Field(None, gt=0)
    data_devolucao: date | None = None
    motivo: str | None = Field(None, min_length=1)
    natureza: NaturezaDevolucao | None = None
    comprovante_arquivo_id: UUID | None = None


class DevolucaoResponse(BaseModel):
    id: UUID
    rede_id: str
    relatorio_id: UUID | None = None
    orcamento_id: str | None = None
    repasse_id: UUID | None = None
    ies: str | None = None
    exercicio: int
    valor: float
    motivo: str
    natureza: str
    numero_gru: str | None = None
    data_devolucao: date
    comprovante_arquivo_id: UUID | None = None

    model_config = ConfigDict(from_attributes=True)
