# -*- coding: utf-8 -*-
"""
colecoes_onda0.py — Schemas Pydantic dedicados para as coleções relacionais
da Onda 0 (substituindo gravações genéricas por dict em colecoes_relacionais.py).
"""

from datetime import date
from enum import StrEnum
from typing import Any, Literal
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    ValidationInfo,
    field_validator,
    model_validator,
)


class ParteTipoTermoEnum(StrEnum):
    """Partes admitidas para termos de adesão, outorga e instrumento de repasse (D-02)."""

    IES = "ies"
    BENEFICIARIO = "beneficiario"
    PROJETO = "projeto"
    COMITE = "comite"
    REDE = "rede"


class _ColecaoBase(BaseModel):
    model_config = ConfigDict(extra="ignore")


def em_criacao(info: ValidationInfo) -> bool:
    """True quando o serviço valida um POST (`context={"criacao": True}`); PUT parcial não exige."""
    return bool((info.context or {}).get("criacao"))


def exigir_preenchidos(modelo: BaseModel, campos: tuple[str, ...]) -> None:
    """Levanta ValueError listando os `campos` ausentes/vazios de `modelo` (vira HTTP 422)."""
    faltando = []
    for campo in campos:
        valor = getattr(modelo, campo, None)
        if valor is None or (isinstance(valor, str) and not valor.strip()) or valor == []:
            faltando.append(campo)
    if faltando:
        raise ValueError("Campos obrigatórios ausentes: " + ", ".join(faltando) + ".")


class TermoPayload(_ColecaoBase):
    ies: str | None = None
    tipo: (
        Literal[
            "adesao_coordenadora",
            "adesao_associada",
            "outorga_projeto",
            "outorga_bolsista_exterior",
            "outorga_bolsista_brasil",
            "outorga_comite_gestor",
            "instrumento_repasse_institucional",
        ]
        | None
    ) = None
    numero_processo: str | None = None
    parte_tipo: (
        Literal["ies", "projeto", "beneficiario", "comite", "rede", "comite_gestor"] | None
    ) = None
    parte_id: str | None = None
    projeto_id: str | None = None
    beneficiario_id: UUID | None = None
    bolsa_id: UUID | None = None
    ies_parte: str | None = None
    data_assinatura: date | None = None
    local_assinatura: str | None = None
    vigencia_inicio: date | None = None
    vigencia_fim: date | None = None
    data_envio_capes: date | None = None
    data_envio_pela_capes: date | None = None
    codigo_validacao_capes: str | None = None
    status: Literal["pendente", "assinado", "enviado", "vigente", "encerrado"] | None = None
    tema_id: UUID | str | None = None
    ano: int | None = Field(None, ge=2025, le=2035)
    arquivo_id: UUID | None = None
    assinatura_dirigente_maximo: bool | None = None
    assinatura_pro_reitor: bool | None = None
    nome_dirigente: str | None = None
    data_assinatura_dirigente: date | None = None
    nome_pro_reitor: str | None = None
    data_assinatura_pro_reitor: date | None = None

    @model_validator(mode="after")
    def validar_obrigatorios_form_10_6(self, info: ValidationInfo):
        """Form 10.6 (3.7.10): `tipo`, `data_assinatura` e PDF assinado; envio à CAPES na outorga do CG."""
        if em_criacao(info):
            exigir_preenchidos(self, ("tipo", "data_assinatura", "arquivo_id"))
            if self.tipo == "outorga_comite_gestor":
                exigir_preenchidos(self, ("data_envio_capes",))
        return self

    @model_validator(mode="after")
    def validar_dupla_assinatura_adesao(self):
        if (
            self.tipo
            and self.tipo.startswith("adesao")
            and self.status in ("assinado", "enviado", "vigente")
            and not (self.assinatura_dirigente_maximo and self.assinatura_pro_reitor)
        ):
            raise ValueError(
                "Termo de adesão assinado/enviado/vigente exige dupla assinatura (dirigente máximo e pró-reitor)."
            )
        return self


class RepassePayload(_ColecaoBase):
    tipo_instrumento: str | None = None
    numero_processo: str | None = None
    numero_auxpe: str | None = None
    ies: str | None = None
    tema_id: UUID | str | None = None
    projeto_id: str | None = None
    ano: int | None = Field(None, ge=2026, le=2029)
    valor_repassado: float | None = Field(None, ge=0)
    valor_bruto: float | None = Field(None, ge=0)
    valor_liquido: float | None = Field(None, ge=0)
    data_repasse: date | None = None
    numero_ordem_bancaria: str | None = None
    habilitacao_exterior_ate: date | None = None
    vigencia_inicio: date | None = None
    vigencia_fim: date | None = None
    prazo_prestacao_contas: date | None = None
    cronograma_desembolso: list[dict[str, Any]] | None = None
    fonte: str | None = None
    situacao: str | None = None
    arquivo_id: UUID | None = None
    chave: str | None = None


class BeneficiarioPayload(_ColecaoBase):
    """
    Cadastro nominal de beneficiário feito pelo gestor.

    Onda 1.3 (parte de P-04): `genero`, `raca_cor` e `situacao_migratoria` são
    dados pessoais sensíveis (LGPD) e passaram a ter domínio fechado aqui,
    espelhando `MeusDadosPayload` e os CheckConstraints de `beneficiarios`.
    """

    nome: str | None = None
    vinculo: str | None = None
    ies: str | None = None
    ppg: str | None = None
    genero: Literal["feminino", "masculino", "nao_binario", "outro", "nao_informado"] | None = None
    pcd: str | None = None
    faixa_socioeconomica: str | None = None
    ordem: int | None = None
    aposentado: bool | None = None
    cpf: str | None = None
    # `base_legal_tratamento` e `finalidade_tratamento` são fixados pelo sistema no aceite LGPD
    # (Form 9.9): não são editáveis pelo payload (extra="ignore" os descarta).
    data_consentimento: date | None = None
    data_expurgo_prevista: date | None = None
    data_nascimento: date | None = None
    email: str | None = None
    endereco_brasil: str | None = None
    cep_brasil: str | None = None
    cidade_brasil: str | None = None
    uf_brasil: str | None = None
    endereco_exterior: str | None = None
    endereco_profissional: str | None = None
    telefone: str | None = None
    instituicao_exterior: str | None = None
    nacionalidade: str | None = None
    orcid_id: str | None = None
    pais_residencia: str | None = None
    passaporte: str | None = None
    raca_cor: Literal["branca", "preta", "parda", "amarela", "indigena", "nao_declarado"] | None = (
        None
    )
    regime_vinculo: str | None = None
    situacao_migratoria: (
        Literal[
            "brasileiro_nato_naturalizado",
            "residencia_permanente_brasil",
            "visto_temporario_compativel",
            "residente_exterior_sem_visto",
            "nao_aplicavel",
        ]
        | None
    ) = None
    servidor_publico: bool | None = None
    afastamento_dou_publicado: bool | None = None
    aceite_domicilio_eletronico: bool | None = None
    lattes_id: str | None = None
    codigo_sucupira_ppg: str | None = None
    data_titulacao_doutorado: date | None = None
    banco: str | None = None
    agencia: str | None = None
    conta: str | None = None
    tipo_conta_bancaria: str | None = None
    beneficiario_acoes_afirmativas: bool | None = None
    carta_anuencia_brasil_arquivo_id: UUID | None = None
    carta_anuencia_exterior_arquivo_id: UUID | None = None
    procurador_nome: str | None = None
    procurador_documento: str | None = None
    procuracao_arquivo_id: UUID | None = None
    cadastro_completo: bool | None = None
    origem: str | None = None
    tema_id: UUID | str | None = None
    ano: int | None = None
    arquivo_id: UUID | None = None

    @field_validator("genero", "raca_cor", "situacao_migratoria", mode="before")
    @classmethod
    def _normalizar_dominios_sensiveis(cls, v: Any) -> Any:
        """Normaliza caixa e trata string vazia como ausência de declaração."""
        if isinstance(v, str):
            limpo = v.strip().lower()
            return limpo or None
        return v


STATUS_DOCUMENTO = ("pendente", "enviado", "validado", "rejeitado", "vencido")


class DocumentoPayload(_ColecaoBase):
    ies: str | None = None
    escopo: str | None = None
    vinculo_id: str | None = None
    bolsa_id: UUID | None = None
    tipo: str | None = None
    etapa: str | None = None
    obrigatorio_para: str | None = None
    prazo: date | None = None
    data_envio: date | None = None
    status: str | None = None
    tema_id: UUID | str | None = None
    ano: int | None = None
    arquivo_id: UUID | None = None

    @model_validator(mode="after")
    def validar_obrigatorios_form_1_9(self, info: ValidationInfo):
        if self.status is not None and self.status not in STATUS_DOCUMENTO:
            raise ValueError(f"status deve ser um de: {', '.join(STATUS_DOCUMENTO)}.")
        if em_criacao(info):
            exigir_preenchidos(self, ("tipo", "escopo", "etapa", "obrigatorio_para", "status"))
            if self.status == "enviado":
                exigir_preenchidos(self, ("arquivo_id",))
        return self


class ReuniaoAnexoItem(_ColecaoBase):
    arquivo_id: UUID
    tipo_anexo: Literal[
        "ata_assinada",
        "lista_presenca",
        "apresentacao",
        "painel_previo",
        "outro",
    ] = "outro"
    descricao: str | None = None

    @field_validator("descricao", mode="before")
    @classmethod
    def _limpar_descricao(cls, v: Any) -> str | None:
        if v is None:
            return None
        s = str(v).strip()
        return s[:255] if s else None


class ReuniaoPayload(_ColecaoBase):
    titulo: str | None = None
    ies: str | None = None
    instancia: (
        Literal[
            "comite_gestor",
            "comite_administrativo",
            "coordenacao_tema",
            "assembleia_rede",
            "outro",
        ]
        | None
    ) = None
    tipo_reuniao: (
        Literal[
            "ordinaria",
            "extraordinaria",
            "checkpoint_semestral",
            "checkpoint_trimestral_tema",
            "comite_internacionalizacao",
        ]
        | None
    ) = None
    periodo_referencia: str | None = None
    data: date | None = None
    # Sem este campo o schema (extra="ignore") descartava a data de envio em silêncio.
    data_envio_capes: date | None = None
    pauta: str | None = None
    deliberacoes: str | None = None
    participantes: list[Any] | dict[str, Any] | None = None
    primeira_reuniao: bool | None = None
    tema_id: UUID | str | None = None
    ano: int | None = None
    url_gravacao: str | None = None
    arquivo_id: UUID | None = None
    anexos: list[ReuniaoAnexoItem | UUID | str] | None = None

    @field_validator("periodo_referencia", mode="before")
    @classmethod
    def _normalizar_periodo(cls, v: Any) -> str | None:
        if v is None:
            return None
        s = str(v).strip().upper()
        return s[:24] if s else None

    @field_validator("url_gravacao", mode="before")
    @classmethod
    def _validar_url_gravacao(cls, v: Any) -> str | None:
        if v is None:
            return None
        s = str(v).strip()
        if not s:
            return None
        if not (s.startswith("http://") or s.startswith("https://")):
            raise ValueError("A URL da gravação deve começar com http:// ou https://.")
        return s[:1024]

    @field_validator("anexos", mode="before")
    @classmethod
    def _normalizar_anexos(cls, v: Any) -> list[Any] | None:
        if v is None or v == "":
            return None
        if not isinstance(v, list):
            v = [v]
        saida = []
        for item in v:
            if item is None or item == "":
                continue
            if isinstance(item, dict):
                saida.append(item)
            else:
                saida.append({"arquivo_id": item, "tipo_anexo": "outro"})
        return saida

    @model_validator(mode="after")
    def validar_envio_apos_reuniao(self):
        if self.data and self.data_envio_capes and self.data_envio_capes < self.data:
            raise ValueError("A data de envio à CAPES não pode ser anterior à data da reunião.")
        if self.tipo_reuniao == "checkpoint_trimestral_tema" and not self.instancia:
            self.instancia = "coordenacao_tema"
        elif self.tipo_reuniao == "checkpoint_semestral" and not self.instancia:
            self.instancia = "comite_gestor"
        if self.tipo_reuniao in ("checkpoint_semestral", "checkpoint_trimestral_tema"):
            self.primeira_reuniao = False
        return self


class RiscoPayload(_ColecaoBase):
    titulo: str | None = None
    descricao: str | None = None
    categoria: (
        Literal[
            "Operacional e Sistêmico",
            "Contextual e Ambiental",
            "Orçamentário e Financeiro",
            "Logístico e Migratório",
            "Acadêmico e Institucional",
        ]
        | None
    ) = None
    probabilidade: Literal["baixa", "media", "alta"] | None = None
    impacto: Literal["baixo", "medio", "alto"] | None = None
    responsavel: str | None = None
    status: (
        Literal["identificado", "em_monitoramento", "mitigado", "ocorrido_contingencia"] | None
    ) = None
    mitigacao: str | None = None
    instituicao_id: str | None = None
    tema_id: UUID | str | None = None
    ano_referencia: int | None = None
    prazo_mitigacao: date | None = None
    evidencia_arquivo_id: UUID | None = None

    @model_validator(mode="after")
    def validar_obrigatorios_form_1_5(self, info: ValidationInfo):
        if em_criacao(info):
            exigir_preenchidos(
                self,
                (
                    "titulo",
                    "categoria",
                    "probabilidade",
                    "impacto",
                    "status",
                    "responsavel",
                    "mitigacao",
                ),
            )
        return self


class ComunicacaoPpgPayload(_ColecaoBase):
    ies: str | None = None
    ppg: str | None = None
    codigo_sucupira: str | None = None
    nota: Literal["3", "4", "5", "6", "7"] | None = None
    link: str | None = None
    idiomas: list[str] | str | None = None
    situacao_pagina: str | None = None
    traducao_verificada_em: date | None = None
    traduzido: bool | None = None
    observacoes: str | None = Field(None, max_length=500)
    tema_id: UUID | str | None = None
    ano: int | None = None
    arquivo_id: UUID | None = None

    @field_validator("nota", mode="before")
    @classmethod
    def normalizar_nota(cls, v: Any) -> Any:
        if isinstance(v, (int, float)) and not isinstance(v, bool) and float(v).is_integer():
            return str(int(v))
        return v.strip() if isinstance(v, str) else v

    @field_validator("traducao_verificada_em")
    @classmethod
    def verificacao_nao_futura(cls, v: date | None) -> date | None:
        if v is not None and v > date.today():
            raise ValueError("traducao_verificada_em não pode ser posterior à data atual.")
        return v

    @model_validator(mode="after")
    def validar_obrigatorios_form_3_1(self, info: ValidationInfo):
        if em_criacao(info):
            exigir_preenchidos(
                self,
                (
                    "ies",
                    "ppg",
                    "nota",
                    "situacao_pagina",
                    "idiomas",
                    "link",
                    "traducao_verificada_em",
                ),
            )
        return self

    @model_validator(mode="before")
    @classmethod
    def mapear_nomes_antigos(cls, data: Any) -> Any:
        """Normaliza aliases legados, situação da página, idiomas extras e strings vazias."""
        if not isinstance(data, dict):
            return data
        out = dict(data)
        if not out.get("link") and out.get("url_pagina"):
            out["link"] = out["url_pagina"]
        if not out.get("traducao_verificada_em") and out.get("data_verificacao"):
            out["traducao_verificada_em"] = out["data_verificacao"]

        for campo in (
            "ies",
            "ppg",
            "codigo_sucupira",
            "nota",
            "link",
            "situacao_pagina",
            "traducao_verificada_em",
            "observacoes",
            "tema_id",
            "ano",
            "arquivo_id",
        ):
            if isinstance(out.get(campo), str) and not out[campo].strip():
                out[campo] = None

        sit = out.get("situacao_pagina")
        if isinstance(sit, str):
            s = sit.strip().lower()
            mapa_sit = {
                "publicada e ativa": "ativa",
                "publicada": "ativa",
                "ativa": "ativa",
                "em atualização de conteúdo": "desatualizada",
                "em atualizacao de conteudo": "desatualizada",
                "em atualização": "desatualizada",
                "em atualizacao": "desatualizada",
                "desatualizada": "desatualizada",
                "em processo de tradução": "em_construcao",
                "em processo de traducao": "em_construcao",
                "em tradução": "em_construcao",
                "em traducao": "em_construcao",
                "em construção": "em_construcao",
                "em construcao": "em_construcao",
                "em_construcao": "em_construcao",
                "inativa": "inativa",
                "pendente": "pendente",
            }
            out["situacao_pagina"] = mapa_sit.get(s, s)

        outro_raw = out.get("idioma_outro")
        if (
            isinstance(out.get("idiomas"), list)
            and isinstance(outro_raw, str)
            and outro_raw.strip()
        ):
            extras = [x.strip() for x in outro_raw.replace(";", ",").split(",") if x.strip()]
            base = [
                str(x).strip()
                for x in out["idiomas"]
                if str(x).strip() and str(x).strip() != "Outro(s)"
            ]
            for e in extras:
                if e not in base:
                    base.append(e)
            out["idiomas"] = base

        if out.get("ano") is None and out.get("traducao_verificada_em"):
            dt = out["traducao_verificada_em"]
            if isinstance(dt, date):
                out["ano"] = dt.year
            elif isinstance(dt, str) and len(dt) >= 4 and dt[:4].isdigit():
                out["ano"] = int(dt[:4])

        if out.get("traduzido") is None and (
            out.get("link") or out.get("idiomas") or out.get("situacao_pagina") == "ativa"
        ):
            out["traduzido"] = bool(out.get("link") or out.get("idiomas"))

        return out


class AcolhimentoIahPayload(_ColecaoBase):
    instituicao_id: str | None = None
    tipo: str | None = None
    titulo: str | None = None
    descricao: str | None = None
    publico_alvo: str | None = None
    qtd_atendidos: int | None = Field(None, ge=0)
    qtd_atendidos_internacional: int | None = Field(None, ge=0)
    idioma_atendimento: str | None = None
    canal_atendimento: str | None = None
    data_inicio: date | None = None
    tema_id: UUID | str | None = None
    ano: int | None = None
    arquivo_id: UUID | None = None

    @model_validator(mode="after")
    def validar_obrigatorios_form_4_3(self, info: ValidationInfo):
        if em_criacao(info):
            exigir_preenchidos(self, ("titulo", "tipo", "instituicao_id", "data_inicio"))
        return self


class PropriedadeIntelectualPayload(_ColecaoBase):
    ies: str | None = None
    projeto_id: str | None = None
    tipo: str | None = None
    titulo: str | None = None
    numero_deposito: str | None = None
    data_deposito: date | None = None
    orgao: str | None = None
    pais: str | None = None
    status: str | None = None
    vantagens_auferidas: str | None = None
    data_comunicacao_capes: date | None = None
    valor_custo_deposito: float | None = Field(None, ge=0)
    valor_custo_manutencao: float | None = Field(None, ge=0)
    fonte_custeio: str | None = None
    percentual_participacao_criadores: float | None = Field(None, ge=0, le=100)
    norma_interna_referencia: str | None = None
    valor_ganho_economico: float | None = Field(None, ge=0)
    registrado_lattes: bool | None = None
    data_comunicacao_licenciamento: date | None = None
    possui_credito_capes: bool | None = None
    tema_id: UUID | str | None = None
    ano: int | None = None
    arquivo_id: UUID | None = None


class EditalInternoPayload(_ColecaoBase):
    ies_emissora: str | None = None
    numero: str | None = None
    titulo: str | None = None
    tipo_fluxo: Literal["IN", "OUT", "AMBOS"] | None = None
    publico_alvo: str | None = None
    vagas: int | None = Field(None, ge=0)
    data_publicacao: date | None = None
    data_resultado: date | None = None
    link: str | None = None
    prazo_inscricoes: date | None = None
    criterios_merito: str | None = None
    criterios_inelegibilidade: str | None = None
    prazo_recurso_dias: int | None = Field(None, gt=0)
    data_limite_recurso: date | None = None
    qtd_recursos_interpostos: int | None = Field(None, ge=0)
    data_resposta_recursos: date | None = None
    arquivo_decisao_recursos_id: UUID | None = None
    meios_divulgacao: list[str] | None = None
    declaracao_lei_15124: bool | None = None
    comissao_avaliacao: list[dict[str, Any] | str] | None = None
    tema_id: UUID | str | None = None
    ano: int | None = None
    arquivo_id: UUID | None = None

    @model_validator(mode="before")
    @classmethod
    def _normalizar_campos_edital(cls, data: Any) -> Any:
        if not isinstance(data, dict):
            return data
        from app.schemas.mobilidade import (
            _normalizar_lista_meios,
            _normalizar_publico_alvo_edital,
        )

        out = dict(data)
        if "publico_alvo" in out:
            out["publico_alvo"] = _normalizar_publico_alvo_edital(out["publico_alvo"])
        if "meios_divulgacao" in out:
            out["meios_divulgacao"] = _normalizar_lista_meios(out["meios_divulgacao"])
        if isinstance(out.get("tipo_fluxo"), str):
            fluxo = out["tipo_fluxo"].strip().upper()
            out["tipo_fluxo"] = fluxo or None
        return out

    @model_validator(mode="after")
    def _validar_regras_edital(self) -> "EditalInternoPayload":
        from app.schemas.mobilidade import _validar_requisitos_edital_item_16

        _validar_requisitos_edital_item_16(self)
        if self.declaracao_lei_15124 is False:
            raise ValueError(
                "É obrigatória a conformidade com a vedação de discriminação por gestação, parto, "
                "nascimento, adoção ou guarda judicial (item 16.2; Lei nº 15.124/2025)."
            )
        return self


class BolsaCotaPayload(_ColecaoBase):
    ies: str | None = None
    tema: str | None = None
    projeto_id: str | None = None
    ano: int | None = Field(None, ge=2026, le=2031)
    modalidade: str | None = None
    destino: str | None = None
    duracao_meses: float | None = Field(None, ge=0)
    duracao_dias: int | None = Field(None, ge=0)
    duracao_dias_corridos: int | None = None
    duracao_mensalidades: float | None = None
    quantidade: int | None = Field(None, ge=0)
    valor_unitario: float | None = Field(None, ge=0)
    valor_total: float | None = Field(None, ge=0)
    valor_original_aprovado: float | None = Field(None, ge=0)
    alocacao_instancia: str | None = None
    alocacao_tema: str | None = None
    alocacao_projeto_id: str | None = None
    arquivo_id: UUID | None = None

    @model_validator(mode="after")
    def normalizar_duracao_canonica(self):
        from app.core.duracao_canonica import normalizar_cota

        normalizar_cota(self)
        return self


class JanelaIndicacaoPayload(_ColecaoBase):
    exercicio: int | None = Field(None, ge=2026, le=2031)
    janela: str | None = None
    data_abertura: date | None = None
    data_encerramento: date | None = None
    reaberta_ate: date | None = None
    cotas_previstas: int | None = Field(None, ge=0)
    regra_agrupamento_lotes: str | None = None

    @field_validator("janela")
    @classmethod
    def _janela(cls, v):
        if v is None:
            return v
        s = str(v).strip().lower().replace("ª", "a").replace(" ", "_")
        if s in ("1_janela", "1a_janela"):
            return "1_janela"
        if s in ("2_janela", "2a_janela"):
            return "2_janela"
        raise ValueError("Janela inválida. Use '1_janela' ou '2_janela'.")

    @model_validator(mode="after")
    def _periodo(self):
        if (
            self.data_abertura
            and self.data_encerramento
            and self.data_encerramento < self.data_abertura
        ):
            raise ValueError("A data de encerramento não pode ser anterior à de abertura.")
        return self


class DiagnosticoSwotPayload(_ColecaoBase):
    forcas: str | list[str] | None = None
    fraquezas: str | list[str] | None = None
    oportunidades: str | list[str] | None = None
    ameacas: str | list[str] | None = None
    sintese: str | None = None
    tema_id: UUID | str | None = None
    ano: int | None = None
    ano_referencia: int | None = Field(None, ge=2025, le=2035)
    arquivo_id: UUID | None = None


class PedidoPayload(BaseModel):
    model_config = ConfigDict(extra="allow")

    tipo: str | None = None
    ies: str | None = None
    tema: str | None = None
    tema_id: UUID | str | None = None
    projeto_id: str | None = None
    rubrica: str | None = None
    item: str | None = None
    item_id: str | None = None
    descricao: str | None = None
    status: str | None = None
    ano: int | None = None
    valor: float | None = None
    meses: int | None = None
    data_inicio: date | None = None
    data_ida: date | None = None
    data_volta: date | None = None
    beneficiario: str | None = None
    beneficiario_documento: str | None = None
    beneficiario_email: str | None = None
    beneficiario_vinculo: str | None = None
    arquivo_id: UUID | None = None

    @model_validator(mode="before")
    @classmethod
    def _normalizar_pedido(cls, data: Any) -> Any:
        if not isinstance(data, dict):
            return data
        out = dict(data)
        campos_texto = (
            "tipo",
            "ies",
            "tema",
            "tema_id",
            "projeto_id",
            "rubrica",
            "item",
            "item_id",
            "descricao",
            "status",
            "beneficiario",
            "beneficiario_documento",
            "beneficiario_email",
            "beneficiario_vinculo",
            "arquivo_id",
            "ano",
            "valor",
            "meses",
        )
        for campo in campos_texto:
            if campo in out and isinstance(out[campo], str):
                limpo = out[campo].strip()
                out[campo] = limpo if limpo else None

        for campo_data in ("data_inicio", "data_ida", "data_volta"):
            val = out.get(campo_data)
            if isinstance(val, str):
                limpo = val.strip()
                if not limpo:
                    out[campo_data] = None
                elif len(limpo) == 10 and limpo[2] == "/" and limpo[5] == "/":
                    out[campo_data] = f"{limpo[6:10]}-{limpo[3:5]}-{limpo[0:2]}"
                else:
                    out[campo_data] = limpo

        if out.get("tema") and not out.get("tema_id"):
            out["tema_id"] = out["tema"]
        if isinstance(out.get("beneficiario_email"), str):
            out["beneficiario_email"] = out["beneficiario_email"].strip().lower()
        doc_ben = out.get("beneficiario_documento")
        if isinstance(doc_ben, str):
            import re

            bruto = doc_ben.strip()
            if "*" in bruto:
                out["beneficiario_documento"] = bruto[:64]
            else:
                digitos = re.sub(r"\D", "", bruto)
                if digitos and not re.search(r"[A-Za-z]", bruto):
                    from app.schemas.membros import validar_cpf

                    out["beneficiario_documento"] = validar_cpf(digitos)
                else:
                    out["beneficiario_documento"] = bruto[:64]
        return out

    @model_validator(mode="after")
    def _validar_regras_pedido(self) -> "PedidoPayload":
        if self.valor is not None and self.valor < 0:
            raise ValueError("O valor solicitado não pode ser negativo.")
        if (
            self.data_ida is not None
            and self.data_volta is not None
            and self.data_volta < self.data_ida
        ):
            raise ValueError("A data de volta não pode ser anterior à data de ida.")
        extras = self.model_extra or {}
        fonte = str(extras.get("fonte_recurso") or "").strip().lower()
        ambito = str(extras.get("ambito") or "").strip().lower()
        rubrica_norm = str(self.rubrica or "").strip().lower()
        if (
            rubrica_norm in ("missoes_trabalho", "missoes")
            and ambito == "nacional"
            and fonte == "capes"
        ):
            raise ValueError(
                "Missão nacional não pode ser custeada com recurso CAPES (Edital 13.1.1/13.1.2)."
            )
        dados_dict = self.model_dump(exclude_none=True)
        from app.schemas.pedidos import (
            identificar_modalidade_bolsa,
            validar_payload_pedido_bolsa,
        )

        modalidade_identificada = identificar_modalidade_bolsa(
            self.item,
            self.rubrica,
            dados_dict.get("calculo"),
        )
        if self.rubrica == "bolsas" or modalidade_identificada is not None:
            validar_payload_pedido_bolsa(dados_dict)
        return self


class ChamadoPayload(BaseModel):
    model_config = ConfigDict(extra="allow")

    titulo: str | None = None
    descricao: str | None = None
    categoria: str | None = None
    prioridade: str | None = None
    status: str | None = None
    arquivo_id: UUID | None = None


SCHEMAS_RELACIONAIS: dict[str, type[BaseModel]] = {
    "termos": TermoPayload,
    "repasses": RepassePayload,
    "beneficiarios": BeneficiarioPayload,
    "documentos": DocumentoPayload,
    "reunioes": ReuniaoPayload,
    "riscos": RiscoPayload,
    "comunicacao_ppgs": ComunicacaoPpgPayload,
    "acolhimento_iah": AcolhimentoIahPayload,
    "propriedade_intelectual": PropriedadeIntelectualPayload,
    "editais_internos": EditalInternoPayload,
    "bolsas_cotas": BolsaCotaPayload,
    "janelas_indicacao": JanelaIndicacaoPayload,
    "diagnostico_swot": DiagnosticoSwotPayload,
    "pedidos": PedidoPayload,
    "chamados": ChamadoPayload,
}
