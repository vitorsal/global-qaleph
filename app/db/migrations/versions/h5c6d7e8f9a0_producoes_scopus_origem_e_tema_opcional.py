# -*- coding: utf-8 -*-
"""Adiciona rastreabilidade de origem (`fonte_dados`, `scopus_eid`, `tipo_documento_fonte`)
e permite `tema_id` nulo para importações em massa da Scopus em `producoes_intelectuais`.

Revision ID: h5c6d7e8f9a0
Revises: g4b5c6d7e8f9
Create Date: 2026-11-27 14:40:00.000000
"""

from __future__ import annotations

from collections.abc import Sequence

from alembic import op
from sqlalchemy import text


revision: str = "h5c6d7e8f9a0"
down_revision: str | Sequence[str] | None = "g4b5c6d7e8f9"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE producoes_intelectuais
                ADD COLUMN IF NOT EXISTS fonte_dados VARCHAR(32) NOT NULL DEFAULT 'manual',
                ADD COLUMN IF NOT EXISTS scopus_eid VARCHAR(64),
                ADD COLUMN IF NOT EXISTS tipo_documento_fonte VARCHAR(64);
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE producoes_intelectuais
                ALTER COLUMN tema_id DROP NOT NULL;

            ALTER TABLE producoes_intelectuais
                DROP CONSTRAINT IF EXISTS ck_producoes_manual_tema;

            ALTER TABLE producoes_intelectuais
                ADD CONSTRAINT ck_producoes_manual_tema
                CHECK (fonte_dados <> 'manual' OR tema_id IS NOT NULL) NOT VALID;
            """
        )
    )

    conn.execute(
        text(
            """
            CREATE UNIQUE INDEX IF NOT EXISTS uq_producoes_rede_ies_scopus_eid
                ON producoes_intelectuais (rede_id, instituicao_id, scopus_eid)
                WHERE scopus_eid IS NOT NULL;

            CREATE INDEX IF NOT EXISTS idx_producoes_fonte_tipo
                ON producoes_intelectuais (rede_id, fonte_dados, tipo_documento_fonte);

            CREATE INDEX IF NOT EXISTS idx_producoes_scopus_eid
                ON producoes_intelectuais (rede_id, scopus_eid)
                WHERE scopus_eid IS NOT NULL;
            """
        )
    )

    # Recria as views dependentes para expor novas colunas e isolar cotas manuais do Anexo II.
    conn.execute(text("CREATE OR REPLACE VIEW producao_cientifica AS SELECT * FROM producoes_intelectuais;"))
    conn.execute(
        text(
            """
            CREATE OR REPLACE VIEW vw_cota_producao_intelectual AS
            SELECT
                rede_id,
                tema_id,
                instituicao_id,
                count(*) FILTER (WHERE NOT is_destaque_impacto) AS qtd_amostra,
                count(*) FILTER (WHERE is_destaque_impacto) AS qtd_destaques
            FROM producoes_intelectuais
            WHERE fase_projeto::text = 'DIAGNOSTICO_2017_2024'::text
              AND COALESCE(fonte_dados, 'manual') <> 'scopus'
            GROUP BY rede_id, tema_id, instituicao_id;
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            CREATE OR REPLACE VIEW vw_cota_producao_intelectual AS
            SELECT
                rede_id,
                tema_id,
                instituicao_id,
                count(*) FILTER (WHERE NOT is_destaque_impacto) AS qtd_amostra,
                count(*) FILTER (WHERE is_destaque_impacto) AS qtd_destaques
            FROM producoes_intelectuais
            WHERE fase_projeto::text = 'DIAGNOSTICO_2017_2024'::text
            GROUP BY rede_id, tema_id, instituicao_id;
            """
        )
    )

    conn.execute(text("DROP VIEW IF EXISTS producao_cientifica;"))

    conn.execute(
        text(
            """
            DROP INDEX IF EXISTS idx_producoes_scopus_eid;
            DROP INDEX IF EXISTS idx_producoes_fonte_tipo;
            DROP INDEX IF EXISTS uq_producoes_rede_ies_scopus_eid;
            ALTER TABLE producoes_intelectuais DROP CONSTRAINT IF EXISTS ck_producoes_manual_tema;
            ALTER TABLE producoes_intelectuais
                DROP COLUMN IF EXISTS tipo_documento_fonte,
                DROP COLUMN IF EXISTS scopus_eid,
                DROP COLUMN IF EXISTS fonte_dados;
            """
        )
    )

    conn.execute(text("CREATE OR REPLACE VIEW producao_cientifica AS SELECT * FROM producoes_intelectuais;"))
