# -*- coding: utf-8 -*-
"""
orcamento.py — Schemas Pydantic para validação e serialização de dados orçamentários.
"""

from typing import Optional, Dict, Any, List
from pydantic import BaseModel, ConfigDict, Field, model_validator


class OrcamentoBase(BaseModel):
    """Atributos fundamentais de uma linha orçamentária."""
    exercicio: int = Field(..., description="Ano do exercício financeiro (ex: 2026)")
    ano_exercicio: Optional[int] = Field(None, description="Ano do exercício financeiro (trava anual CAPES)")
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
    instituicao_id: Optional[str] = Field(None, description="Vínculo Nível 1: Comitê Gestor / IES")
    tema_id: Optional[str] = Field(None, description="Vínculo Nível 2: Tema Estratégico")
    projeto_id: Optional[str] = Field(None, description="Vínculo Nível 3: Projeto de Cooperação")
    tema: Optional[str] = Field(None, description="Nome do tema estratégico vinculado")
    ies: Optional[str] = Field(None, description="Sigla da IES vinculada (ex: 'UFG', 'UNIFESP')")
    missao_parametros: Optional[Dict[str, Any]] = Field(None, description="Parâmetros de missões (diárias, destino)")

    @model_validator(mode="before")
    @classmethod
    def normalizar_orcamento(cls, data: Any):
        if isinstance(data, dict):
            # 1. Trava anual: sincroniza exercicio e ano_exercicio
            ex = data.get("exercicio") or data.get("ano_exercicio")
            if ex is not None:
                try:
                    data["exercicio"] = int(ex)
                    data["ano_exercicio"] = int(ex)
                except (ValueError, TypeError):
                    pass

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
        niveis = sum([
            1 if self.instituicao_id else 0,
            1 if self.tema_id else 0,
            1 if self.projeto_id else 0,
        ])
        if niveis != 1:
            raise ValueError(
                f"O recurso deve estar vinculado a APENAS UM destes 3 níveis por vez: "
                f"instituicao_id (Comitê Gestor), tema_id OU projeto_id. Quantidade vinculada: {niveis}."
            )
        return self


class OrcamentoCreate(OrcamentoBase):
    """Payload para criação de uma nova linha orçamentária."""
    id: Optional[str] = Field(None, description="ID customizado ou gerado automaticamente se omitido")


class OrcamentoUpdate(BaseModel):
    """Campos permitidos para atualização parcial de orçamento."""
    ano_exercicio: Optional[int] = None
    aprovado: Optional[float] = None
    executado: Optional[float] = None
    solicitado: Optional[float] = None
    valor_empenhado: Optional[float] = None
    fonte_nome: Optional[str] = None
    instrumento_repasse: Optional[str] = None
    natureza_despesa: Optional[str] = None
    coordenador: Optional[str] = None
    papel: Optional[str] = None
    nivel: Optional[str] = None
    instituicao_id: Optional[str] = None
    tema_id: Optional[str] = None
    projeto_id: Optional[str] = None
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


# ── Execução financeira (registrarRepasse, registrarDespesa, corrigirLancamento) ──

class ParcelaPayload(BaseModel):
    numero: int
    valor: float
    data_recebimento: Optional[str] = None
    liberada: Optional[bool] = False
    extrato_bancario_parcial: Optional[str] = None
    relatorio_execucao: Optional[str] = None


class ItemCronogramaPayload(BaseModel):
    exercicio: int
    valor: float
    quantidade_dias: Optional[int] = None


class VigenciaPayload(BaseModel):
    inicio: str
    fim: str


class RegistrarRepassePayload(BaseModel):
    rede: str
    tipo_instrumento: str
    numero_processo: str
    numero_auxpe: Optional[str] = None
    ies: Optional[str] = None
    projeto_id: Optional[str] = None
    fonte: Optional[str] = None
    valor_total: Optional[float] = None
    vigencia: VigenciaPayload
    prazo_prestacao_contas: str
    parcelas: Optional[List[ParcelaPayload]] = None
    cronograma_desembolso: Optional[List[ItemCronogramaPayload]] = None
    situacao: Optional[str] = None
    anexos_formalizacao: Optional[List[Dict[str, Any]]] = None
    motivo: Optional[str] = None


class FavorecidoPayload(BaseModel):
    tipo_documento: str
    documento: str
    nome: str


class ComprovantePayload(BaseModel):
    arquivo: str
    formato: Optional[str] = "pdf"


class RegistrarDespesaPayload(BaseModel):
    rede: str
    repasse_id: str
    orcamento_id: Optional[str] = None
    exercicio: Optional[int] = None
    fonte: Optional[str] = None
    nivel: Optional[str] = None
    rubrica: Optional[str] = None
    escopo: Optional[str] = None
    nome: Optional[str] = None
    ies: Optional[str] = None
    valor: float
    data_despesa: str
    favorecido: FavorecidoPayload
    numero_comprovante: str
    forma_pagamento: str
    tipo_despesa: str
    subtipo_despesa: Optional[str] = None
    natureza_despesa: Optional[str] = None
    descricao: Optional[str] = None
    comprovante_despesa: ComprovantePayload
    comprovante_viagem: Optional[Dict[str, Any]] = None
    pesquisa_preco: Optional[Dict[str, Any]] = None
    declaracao_ausencia_parentesco: Optional[bool] = None
    projeto_id: Optional[str] = None
    pedido_id: Optional[str] = None
    sequencia: Optional[str] = None
    justificativa_exercicio: Optional[str] = None
    permitir_estouro: Optional[bool] = False
    justificativa_estouro: Optional[str] = None


class CorrigirLancamentoPayload(BaseModel):
    rede: str
    colecao: str
    id: str
    campos: Optional[Dict[str, Any]] = None
    cancelar: Optional[bool] = False
    motivo: str
    permitir_estouro: Optional[bool] = False

