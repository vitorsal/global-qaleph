# -*- coding: utf-8 -*-
"""
producao.py — Modelos da Dimensão 6: Produção Intelectual e Tecnológica Internacionalizada.
"""

import uuid

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, UUID

from app.models.base import Base, agora_utc


class ProducaoIntelectual(Base):
    """Produção Intelectual e Tecnológica da Rede (Fases de Diagnóstico e Execução da Vigência)."""

    __tablename__ = "producoes_intelectuais"
    __table_args__ = (
        CheckConstraint(
            "fase_projeto IN ('DIAGNOSTICO_2017_2024', 'EXECUCAO_VIGENCIA')",
            name="ck_producoes_intelectuais_fase",
        ),
        CheckConstraint(
            "categoria IN ('CIENTIFICA', 'TECNOLOGICA', 'IMPACTO_SOCIEDADE', 'DIVULGACAO')",
            name="ck_producoes_intelectuais_categoria",
        ),
        CheckConstraint(
            "tipo_manual IS NULL "
            "OR tipo_manual IN ('ARTISTICO_CULTURAL', 'BIBLIOGRAFICA', 'TECNICA', 'TRABALHO_DE_CONCLUSAO')",
            name="ck_producoes_tipo_manual",
        ),
        CheckConstraint(
            "subtipo IS NULL "
            "OR subtipo IN ("
            "'artigo', 'capitulo', 'livro', 'anais', 'patente', 'software', "
            "'produto_tecnologico', 'relatorio_tecnico', 'curadoria', 'exposicao', "
            "'obra_artistica', 'apresentacao_artistica', 'dissertacao', 'tese', 'outro'"
            ")",
            name="ck_producoes_subtipo",
        ),
        # Critério D6: veículo internacional OU coautoria estrangeira (nomes ou país ≠ BR).
        # No banco é NOT VALID (migração 2e4bf3a4b5c6): legados sem evidência viram pendência.
        CheckConstraint(
            "tipo_manual IS NULL OR is_veiculo_internacional = true "
            "OR NULLIF(TRIM(coautores_estrangeiros), '') IS NOT NULL "
            "OR (paises_coautores IS NOT NULL AND NOT (paises_coautores <@ ARRAY['BR']::varchar[]))",
            name="ck_producoes_criterio_d6",
        ),
        CheckConstraint(
            "fase_projeto <> 'EXECUCAO_VIGENCIA' OR possui_credito_capes = true",
            name="ck_producoes_credito_capes_execucao",
        ),
        CheckConstraint(
            "fonte_dados <> 'manual' OR tema_id IS NOT NULL",
            name="ck_producoes_manual_tema",
        ),
    )

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    rede_id = Column(String, ForeignKey("redes.id"), nullable=False)
    instituicao_id = Column(String, nullable=False)  # IES de origem
    tema_id = Column(
        UUID(as_uuid=True), ForeignKey("tema.id", ondelete="RESTRICT"), nullable=True
    )  # Vínculo com o tema do projeto (opcional para importações em massa)
    fonte_dados = Column(
        String(32), nullable=False, default="manual", server_default=text("'manual'")
    )
    scopus_eid = Column(String(64), nullable=True)
    tipo_documento_fonte = Column(String(64), nullable=True)
    fase_projeto = Column(
        String, default="EXECUCAO_VIGENCIA", nullable=False
    )  # DIAGNOSTICO_2017_2024, EXECUCAO_VIGENCIA
    categoria = Column(
        String, default="CIENTIFICA", nullable=False
    )  # CIENTIFICA, TECNOLOGICA, IMPACTO_SOCIEDADE, DIVULGACAO
    subtipo = Column(String, nullable=True)  # artigo, livro, patente, software, etc.
    titulo = Column(String, nullable=False)
    is_destaque_impacto = Column(
        Boolean, default=False, nullable=False
    )  # Flag: Destaque de impacto na sociedade
    descricao = Column(Text, nullable=True)  # Resumo e contexto da cooperação
    resultados_obtidos_esperados = Column(Text, nullable=True)
    impactos_obtidos_esperados = Column(Text, nullable=True)
    agencias_fomentadoras = Column(String, nullable=True)  # Entidades que financiaram/apoiam
    possui_credito_capes = Column(
        Boolean, default=False, nullable=False
    )  # Menção obrigatória Código 001
    texto_credito_capes = Column(Text, nullable=True)
    registrado_lattes_inpi = Column(
        Boolean, default=False, nullable=False
    )  # Validação de PI e Currículo Lattes
    ano = Column(Integer, nullable=True)
    doi = Column(String, nullable=True)
    veiculo = Column(String, nullable=True)
    issn_isbn = Column(String, nullable=True)
    coautores_estrangeiros = Column(Text, nullable=True)
    paises_coautores = Column(ARRAY(String), nullable=True)
    ppg_id = Column(String, nullable=True)
    tipo_manual = Column(String(32), nullable=True)
    is_veiculo_internacional = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    pais_veiculo = Column(String(128), nullable=True)
    idioma_credito = Column(String(16), nullable=True)
    arquivo_id = Column(
        UUID(as_uuid=True), ForeignKey("arquivos.id", ondelete="SET NULL"), nullable=True
    )
    # Form. 6.1 → 7.2: parceiro não acadêmico vinculado (aciona o espelhamento na D7).
    parceiro_id = Column(
        UUID(as_uuid=True),
        ForeignKey("parceiros_nao_academicos.id", ondelete="SET NULL"),
        nullable=True,
    )
    criado_em = Column(DateTime, default=agora_utc)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc)


# Aliases semânticos
ProducaoCientifica = ProducaoIntelectual


__all__ = [
    "ProducaoIntelectual",
    "ProducaoCientifica",
]
