"""onda5_52_dim002_drop_producoes_destaque

Onda 5 - Passo 5.2 (DIM-002):
Realiza backfill final idempotente de producoes_destaque para producoes_intelectuais
(caso existam registros residuais) e remove a tabela legada producoes_destaque.

Revision ID: 25b2c3d4e5f6
Revises: 24a1b2c3d4e5
Create Date: 2026-11-18 15:56:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "25b2c3d4e5f6"
down_revision: Union[str, Sequence[str], None] = "24a1b2c3d4e5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _tabela_existe(conn, tabela: str) -> bool:
    return (
        conn.execute(
            text(
                """
                SELECT 1
                FROM information_schema.tables
                WHERE table_schema = 'public'
                  AND table_name = :tabela
                """
            ),
            {"tabela": tabela},
        ).scalar()
        is not None
    )


def upgrade() -> None:
    conn = op.get_bind()

    if _tabela_existe(conn, "producoes_destaque") and _tabela_existe(conn, "producoes_intelectuais"):
        conn.execute(
            text(
                """
                INSERT INTO producoes_intelectuais (
                    id,
                    rede_id,
                    tema_id,
                    instituicao_id,
                    fase_projeto,
                    categoria,
                    subtipo,
                    titulo,
                    is_destaque_impacto,
                    ano,
                    doi,
                    veiculo,
                    coautores_estrangeiros,
                    impactos_obtidos_esperados,
                    criado_em,
                    atualizado_em
                )
                SELECT
                    pd.id,
                    pd.rede_id,
                    pd.tema_id,
                    COALESCE(NULLIF(btrim(pd.instituicao_id), ''), 'REDE'),
                    'EXECUCAO_VIGENCIA',
                    CASE
                        WHEN pd.is_impacto_nao_academico THEN 'IMPACTO_SOCIEDADE'
                        ELSE 'CIENTIFICA'
                    END,
                    pd.tipo_producao,
                    pd.titulo,
                    true,
                    pd.ano,
                    pd.doi,
                    pd.veiculo,
                    pd.autores,
                    pd.detalhes_impacto,
                    pd.criado_em,
                    pd.atualizado_em
                FROM producoes_destaque pd
                WHERE NOT EXISTS (
                    SELECT 1 FROM producoes_intelectuais pi WHERE pi.id = pd.id
                )
                """
            )
        )

    op.execute("DROP INDEX IF EXISTS idx_producoes_destaque_rede")
    op.execute("DROP TABLE IF EXISTS producoes_destaque")


def downgrade() -> None:
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS producoes_destaque (
            id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id                  VARCHAR NOT NULL REFERENCES painel_config(rede_id),
            tema_id                  VARCHAR NOT NULL,
            instituicao_id           VARCHAR,
            titulo                   VARCHAR NOT NULL,
            tipo_producao            VARCHAR NOT NULL,
            ano                      INTEGER,
            doi                      VARCHAR,
            veiculo                  VARCHAR,
            autores                  TEXT,
            is_impacto_nao_academico BOOLEAN NOT NULL DEFAULT false,
            detalhes_impacto         TEXT,
            criado_em                TIMESTAMP DEFAULT now(),
            atualizado_em            TIMESTAMP DEFAULT now()
        )
        """
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS idx_producoes_destaque_rede ON producoes_destaque (rede_id, tema_id)"
    )
