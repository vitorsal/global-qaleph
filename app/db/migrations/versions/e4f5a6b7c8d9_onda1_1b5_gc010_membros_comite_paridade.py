"""onda1_1b5_gc010_membros_comite_paridade

Onda 1 - Passo 1.B.5 (GC-010):
Estende membros_comite com campos de nacionalidade/visto/comunicação CAPES e
vínculo com reunião de indicação, deduplica papéis ativos duplicados por
(comite_id, instituicao_id, papel_comite) e cria índice único parcial de paridade.

Revision ID: e4f5a6b7c8d9
Revises: d3e4f5a6b7c8
Create Date: 2026-11-18 09:00:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "e4f5a6b7c8d9"
down_revision: Union[str, Sequence[str], None] = "d3e4f5a6b7c8"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE membros_comite
                ADD COLUMN IF NOT EXISTS nacionalidade VARCHAR(64),
                ADD COLUMN IF NOT EXISTS possui_visto_permanente BOOLEAN,
                ADD COLUMN IF NOT EXISTS data_comunicacao_capes DATE,
                ADD COLUMN IF NOT EXISTS indicado_por_reuniao_id UUID REFERENCES reunioes(id) ON DELETE SET NULL;
            """
        )
    )

    conn.execute(
        text(
            """
            WITH ranked AS (
                SELECT
                    id,
                    ROW_NUMBER() OVER (
                        PARTITION BY comite_id, instituicao_id, papel_comite
                        ORDER BY criado_em DESC NULLS LAST, id DESC
                    ) AS rn
                FROM membros_comite
                WHERE status = 'ativo'
                  AND papel_comite IN ('MEMBRO_PRO_REITORIA', 'MEMBRO_RI')
            )
            UPDATE membros_comite m
            SET status = 'inativo'
            FROM ranked r
            WHERE m.id = r.id
              AND r.rn > 1;
            """
        )
    )

    conn.execute(
        text(
            """
            CREATE UNIQUE INDEX IF NOT EXISTS uq_membros_comite_ies_papel
                ON membros_comite (comite_id, instituicao_id, papel_comite)
                WHERE status = 'ativo'
                  AND papel_comite IN ('MEMBRO_PRO_REITORIA', 'MEMBRO_RI');
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            DROP INDEX IF EXISTS uq_membros_comite_ies_papel;
            """
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE membros_comite
                DROP COLUMN IF EXISTS indicado_por_reuniao_id,
                DROP COLUMN IF EXISTS data_comunicacao_capes,
                DROP COLUMN IF EXISTS possui_visto_permanente,
                DROP COLUMN IF EXISTS nacionalidade;
            """
        )
    )
