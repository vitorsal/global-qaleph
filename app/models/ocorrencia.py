"""Formulário 9.12 — Ocorrências, Afastamento Extraordinário e Interrupção/Desistência."""

import uuid

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import UUID

from app.models.base import Base, agora_utc


TIPOS_OCORRENCIA = (
    "afastamento_extraordinario",
    "caso_fortuito_forca_maior",
    "afastamento_coordenador_projeto",
    "interrupcao_desistencia",
)
VINCULOS_OCORRENCIA = ("bolsa", "missao", "projeto")


class OcorrenciaBolsa(Base):
    __tablename__ = "ocorrencias"
    __table_args__ = (
        CheckConstraint(
            "tipo IN (" + ", ".join(f"'{t}'" for t in TIPOS_OCORRENCIA) + ")",
            name="ck_ocorrencias_tipo",
        ),
        CheckConstraint(
            "vinculo_tipo IN (" + ", ".join(f"'{t}'" for t in VINCULOS_OCORRENCIA) + ")",
            name="ck_ocorrencias_vinculo_tipo",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, ForeignKey("redes.id", ondelete="CASCADE"), nullable=False, index=True)
    vinculo_tipo = Column(String(16), nullable=False)
    vinculo_id = Column(String(64), nullable=False)
    tipo = Column(String(48), nullable=False)
    data_ocorrencia = Column(Date, nullable=False)
    data_inicio = Column(Date, nullable=True)
    data_termino = Column(Date, nullable=True)
    justificativa = Column(Text, nullable=False)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    # Prazo normativo (dias) e conformidade da comunicação.
    prazo_dias = Column(Integer, nullable=True)
    data_comunicacao = Column(Date, nullable=False)
    fora_do_prazo = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    # Afastamento extraordinário solicitado com menos de 30 dias de antecedência (exceção).
    justificativa_excepcional = Column(Text, nullable=True)
    # Estorno proporcional (interrupção/desistência de bolsa).
    mensalidades_nao_utilizadas = Column(Numeric(6, 1), nullable=True)
    valor_estorno = Column(Numeric(14, 2), nullable=True)
    orcamento_id = Column(String, ForeignKey("orcamento.id", ondelete="SET NULL"), nullable=True)
    estorno_aplicado = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    # Vínculo ao Formulário 9.11 (GRU) quando há valor já desembolsado a restituir.
    devolucao_id = Column(
        UUID(as_uuid=True), ForeignKey("devolucoes.id", ondelete="SET NULL"), nullable=True
    )
    exige_gru = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    # Afastamento de coordenador: preenchida quando o substituto é indicado (encerra o alerta diário).
    resolvida_em = Column(Date, nullable=True)
    criado_por = Column(String(255), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc, server_default=text("now()"))
