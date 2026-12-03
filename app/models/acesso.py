# -*- coding: utf-8 -*-
"""
acesso.py — Vínculo de acesso usuário × rede, notificações in-app e pedidos.

Substituem as antigas coleções do armazenamento JSONB genérico (removido):
  - `membros`                      → membros_rede
  - `membros/<uid>/notificacoes`   → notificacoes
  - `pedidos`                      → pedidos

`membros_rede` é a fonte de autorização (quem acessa a rede e com que papel).
A composição formal dos comitês continua em `membros_comite`, sincronizada a
partir daqui por `membros_service._sincronizar_membro_comite`.
"""

import uuid

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID

from app.models.base import Base, agora_utc


PAPEIS_MEMBRO = (
    "comite_administrativo",
    "comite_gestor",
    "coord_tema",
    "representante_programa",
    "responsavel_plano_acao",
    "beneficiario",
)


class MembroRede(Base):
    """Vínculo de acesso de uma pessoa (e-mail) a uma rede, com papel e escopo."""

    __tablename__ = "membros_rede"
    __table_args__ = (
        # 2.3: um e-mail pode acumular perfis na mesma rede; único por (papel, tema, IES).
        Index(
            "uq_membros_rede_rede_email_papel_escopo",
            "rede_id",
            "email",
            "papel",
            text("COALESCE(tema_id::text, '')"),
            text("COALESCE(ies_origem, '')"),
            unique=True,
        ),
        Index("ix_membros_rede_rede_email", "rede_id", "email"),
        CheckConstraint(
            "papel IN (" + ", ".join(f"'{p}'" for p in PAPEIS_MEMBRO) + ")",
            name="ck_membros_rede_papel",
        ),
        CheckConstraint("email = LOWER(email)", name="ck_membros_rede_email_minusculo"),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String(64),
        ForeignKey("redes.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    email = Column(String(255), nullable=False, index=True)
    nome = Column(String(255), nullable=True)
    papel = Column(String(32), nullable=False)
    funcao_rede = Column(String(64), nullable=True)
    cargo = Column(String(255), nullable=True)
    ies_origem = Column(String(64), nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    projeto_id = Column(String(255), ForeignKey("projeto.id", ondelete="SET NULL"), nullable=True)
    ppg = Column(String(255), nullable=True)
    lattes = Column(String(512), nullable=True)
    orcid = Column(String(64), nullable=True)
    cpf_hash = Column(String(128), nullable=True)
    cpf_ultimos2 = Column(String(2), nullable=True)
    # Ato de designação: id de arquivo (str) ou lista de ids.
    documento = Column(JSONB, nullable=True)
    documento_prazo = Column(Date, nullable=True)
    data_inicio = Column(Date, nullable=True)
    data_fim = Column(Date, nullable=True)
    motivo_saida = Column(Text, nullable=True)
    ativo = Column(Boolean, nullable=False, default=True, server_default=text("true"))
    status = Column(String(32), nullable=True)
    cadastrado_por = Column(String(255), nullable=True)
    cadastrado_em = Column(DateTime(timezone=True), default=agora_utc)
    desativado_por = Column(String(255), nullable=True)
    # Suspensão automática (cron cobrar_documento): motivo e quando.
    suspenso_por = Column(String(32), nullable=True)
    suspenso_em = Column(DateTime(timezone=True), nullable=True)
    # Trilha de auditoria do vínculo (cadastro, alterações, desativação).
    historico = Column(JSONB, nullable=False, default=list, server_default=text("'[]'::jsonb"))
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class Notificacao(Base):
    """Notificação in-app destinada a um membro (identificado por e-mail/uid)."""

    __tablename__ = "notificacoes"
    __table_args__ = (
        Index("ix_notificacoes_rede_destinatario", "rede_id", "destinatario", "criado_em"),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String(64), ForeignKey("redes.id", ondelete="CASCADE"), nullable=False
    )
    destinatario = Column(String(255), nullable=False)
    tipo = Column(String(64), nullable=True)
    titulo = Column(String(512), nullable=True)
    mensagem = Column(Text, nullable=True)
    link = Column(String(1024), nullable=True)
    meta = Column(JSONB, nullable=True)
    lida = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    lida_em = Column(DateTime(timezone=True), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc, nullable=False)


class Pedido(Base):
    """Pedido de recurso (mobilidade, missão, despesa) e sua prestação de contas."""

    __tablename__ = "pedidos"
    __table_args__ = (
        Index("ix_pedidos_rede_status", "rede_id", "status"),
        Index("ix_pedidos_orcamento_id", "orcamento_id"),
        CheckConstraint(
            "valor_reservado IS NULL OR valor_reservado >= 0",
            name="ck_pedidos_valor_reservado_nao_negativo",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(
        String(64),
        ForeignKey("redes.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    status = Column(String(32), nullable=False, default="rascunho", server_default="rascunho")
    ies = Column(String(64), nullable=True)
    tema = Column(String(255), nullable=True)
    tema_id = Column(UUID(as_uuid=True), ForeignKey("tema.id", ondelete="SET NULL"), nullable=True)
    projeto_id = Column(String(255), ForeignKey("projeto.id", ondelete="SET NULL"), nullable=True)
    rubrica = Column(String(64), nullable=True)
    item = Column(String(255), nullable=True)
    item_id = Column(String(128), nullable=True)
    descricao = Column(Text, nullable=True)
    ano = Column(Integer, nullable=True)
    valor = Column(Numeric(14, 2), nullable=True)
    valor_aprovado = Column(Numeric(14, 2), nullable=True)
    # Reserva na Linha Orçamentária (4.1 C.3 / 4.2 A.6): linha em que o pedido reservou e
    # quanto da reserva ainda está de pé. Mantidos por `reserva_orcamentaria`, não pelo formulário.
    orcamento_id = Column(String, ForeignKey("orcamento.id", ondelete="SET NULL"), nullable=True)
    valor_reservado = Column(Numeric(14, 2), nullable=True)
    meses = Column(Integer, nullable=True)
    data_inicio = Column(Date, nullable=True)
    data_ida = Column(Date, nullable=True)
    data_volta = Column(Date, nullable=True)
    prazo_prestacao = Column(Date, nullable=True)
    destino_pais = Column(String(128), nullable=True)
    nivel = Column(String(64), nullable=True)
    beneficiario = Column(String(255), nullable=True)
    beneficiario_email = Column(String(255), nullable=True)
    beneficiario_vinculo = Column(String(64), nullable=True)
    beneficiario_id = Column(
        UUID(as_uuid=True), ForeignKey("beneficiarios.id", ondelete="SET NULL"), nullable=True
    )
    solicitante_uid = Column(String(255), nullable=True)
    solicitante_nome = Column(String(255), nullable=True)
    solicitante_email = Column(String(255), nullable=True)
    # Estruturas aninhadas do fluxo (prestação, histórico, anexos, cálculo) e
    # demais campos do formulário, que variam por rubrica.
    historico = Column(JSONB, nullable=True)
    dados_extras = Column(JSONB, nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc)
    atualizado_em = Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)


class VinculoParentesco(Base):
    """Vínculo declarado de parentesco/conjugalidade entre duas pessoas (por e-mail).

    Base da trava de segregação de funções (2.3 e 4.1 A.1): quem aprova não pode ser
    solicitante, beneficiário nem parente até o 3º grau (grau 0 = cônjuge/companheiro).
    """

    __tablename__ = "vinculos_parentesco"
    __table_args__ = (
        CheckConstraint("grau BETWEEN 0 AND 3", name="ck_vinculos_parentesco_grau"),
        CheckConstraint(
            "email_a = LOWER(email_a) AND email_b = LOWER(email_b) AND email_a <> email_b",
            name="ck_vinculos_parentesco_emails",
        ),
        Index("ix_vinculos_parentesco_rede_a", "rede_id", "email_a"),
        Index("ix_vinculos_parentesco_rede_b", "rede_id", "email_b"),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String(64), ForeignKey("redes.id", ondelete="CASCADE"), nullable=False)
    email_a = Column(String(255), nullable=False)
    email_b = Column(String(255), nullable=False)
    grau = Column(Integer, nullable=False)
    tipo = Column(String(64), nullable=True)
    declarado_por = Column(String(255), nullable=True)
    criado_em = Column(DateTime(timezone=True), default=agora_utc, server_default=text("now()"))


__all__ = ["MembroRede", "Notificacao", "Pedido", "VinculoParentesco", "PAPEIS_MEMBRO"]
