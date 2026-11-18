"""onda1_1e3_dim005_regiao_brics_cooperacao

Onda 1 - Passo 1.E.3 (DIM-005):
Adiciona regiao_geografica e is_brics em projetos_cooperacao_academica e
bancas_internacionais com CHECK constraints de região geográfica. Atualiza
a view projetos_cooperacao.

Revision ID: bdf4a5c6d7e8
Revises: acf3a4b5c6d7
Create Date: 2026-11-18 13:57:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "bdf4a5c6d7e8"
down_revision: Union[str, Sequence[str], None] = "acf3a4b5c6d7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE projetos_cooperacao_academica
                ADD COLUMN IF NOT EXISTS regiao_geografica VARCHAR(32),
                ADD COLUMN IF NOT EXISTS is_brics BOOLEAN NOT NULL DEFAULT false;

            ALTER TABLE projetos_cooperacao_academica
                DROP CONSTRAINT IF EXISTS ck_projetos_coop_regiao;
            ALTER TABLE projetos_cooperacao_academica
                ADD CONSTRAINT ck_projetos_coop_regiao
                CHECK (
                    regiao_geografica IS NULL
                    OR regiao_geografica IN (
                        'AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE',
                        'ASIA', 'EUROPA', 'OCEANIA'
                    )
                );
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE bancas_internacionais
                ADD COLUMN IF NOT EXISTS regiao_geografica VARCHAR(32),
                ADD COLUMN IF NOT EXISTS is_brics BOOLEAN NOT NULL DEFAULT false;

            ALTER TABLE bancas_internacionais
                DROP CONSTRAINT IF EXISTS ck_bancas_regiao;
            ALTER TABLE bancas_internacionais
                ADD CONSTRAINT ck_bancas_regiao
                CHECK (
                    regiao_geografica IS NULL
                    OR regiao_geografica IN (
                        'AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE',
                        'ASIA', 'EUROPA', 'OCEANIA'
                    )
                );
            """
        )
    )

    conn.execute(
        text("CREATE OR REPLACE VIEW projetos_cooperacao AS SELECT * FROM projetos_cooperacao_academica;")
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(text("DROP VIEW IF EXISTS projetos_cooperacao;"))

    conn.execute(
        text(
            """
            ALTER TABLE projetos_cooperacao_academica
                DROP CONSTRAINT IF EXISTS ck_projetos_coop_regiao,
                DROP COLUMN IF EXISTS regiao_geografica,
                DROP COLUMN IF EXISTS is_brics;
            """
        )
    )

    conn.execute(
        text("CREATE OR REPLACE VIEW projetos_cooperacao AS SELECT * FROM projetos_cooperacao_academica;")
    )

    conn.execute(
        text(
            """
            ALTER TABLE bancas_internacionais
                DROP CONSTRAINT IF EXISTS ck_bancas_regiao,
                DROP COLUMN IF EXISTS regiao_geografica,
                DROP COLUMN IF EXISTS is_brics;
            """
        )
    )
