"""onda1_1a3_seg001_beneficiarios_lgpd

Onda 1 - Passo 1.A.3 (SEG-001):
Adequação LGPD da tabela beneficiarios:
  - Adiciona colunas cpf_hash, base_legal_tratamento, finalidade_tratamento,
    data_consentimento e data_expurgo_prevista.
  - Cria índice idx_beneficiarios_cpf_hash em (rede_id, cpf_hash).
  - Faz backfill de cpf_hash via HMAC-SHA256 (gerar_hash_cpf) e expurga cpf em claro.
  - Marca beneficiarios.cpf como DEPRECATED via COMMENT ON COLUMN.
  - Normaliza valores de pcd e adiciona CHECK constraint ck_beneficiarios_pcd.

Revision ID: 8c9d0e1f2a3b
Revises: 7b8c9d0e1f2a
Create Date: 2026-11-18 08:35:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

from app.core.security import gerar_hash_cpf

revision: str = "8c9d0e1f2a3b"
down_revision: Union[str, Sequence[str], None] = "7b8c9d0e1f2a"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE beneficiarios
                ADD COLUMN IF NOT EXISTS cpf_hash VARCHAR(64),
                ADD COLUMN IF NOT EXISTS base_legal_tratamento VARCHAR(64),
                ADD COLUMN IF NOT EXISTS finalidade_tratamento TEXT,
                ADD COLUMN IF NOT EXISTS data_consentimento DATE,
                ADD COLUMN IF NOT EXISTS data_expurgo_prevista DATE;
            """
        )
    )

    conn.execute(
        text(
            """
            CREATE INDEX IF NOT EXISTS idx_beneficiarios_cpf_hash
                ON beneficiarios (rede_id, cpf_hash);
            """
        )
    )

    rows = conn.execute(
        text(
            """
            SELECT id, cpf
            FROM beneficiarios
            WHERE cpf IS NOT NULL AND btrim(cpf) <> ''
            """
        )
    ).fetchall()

    for row in rows:
        h = gerar_hash_cpf(row.cpf)
        conn.execute(
            text(
                """
                UPDATE beneficiarios
                SET cpf_hash = COALESCE(cpf_hash, :h),
                    cpf = NULL
                WHERE id = :id
                """
            ),
            {"h": h or None, "id": row.id},
        )

    conn.execute(
        text(
            """
            COMMENT ON COLUMN beneficiarios.cpf IS
                'DEPRECATED (Onda 1.A.3 / SEG-001): CPF em claro expurgado por conformidade LGPD; utilizar cpf_hash.';
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE beneficiarios
            SET pcd = lower(btrim(pcd))
            WHERE pcd IS NOT NULL;
            """
        )
    )
    conn.execute(
        text(
            """
            UPDATE beneficiarios
            SET pcd = 'nao_declarado'
            WHERE pcd IS NOT NULL
              AND pcd NOT IN (
                  'nao_declarado',
                  'nao_possui',
                  'fisica',
                  'visual',
                  'auditiva',
                  'intelectual',
                  'multipla'
              );
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE beneficiarios DROP CONSTRAINT IF EXISTS ck_beneficiarios_pcd;
            ALTER TABLE beneficiarios ADD CONSTRAINT ck_beneficiarios_pcd
                CHECK (
                    pcd IS NULL OR pcd IN (
                        'nao_declarado',
                        'nao_possui',
                        'fisica',
                        'visual',
                        'auditiva',
                        'intelectual',
                        'multipla'
                    )
                );
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE beneficiarios DROP CONSTRAINT IF EXISTS ck_beneficiarios_pcd;
            """
        )
    )
    conn.execute(
        text(
            """
            DROP INDEX IF EXISTS idx_beneficiarios_cpf_hash;
            """
        )
    )
    conn.execute(
        text(
            """
            COMMENT ON COLUMN beneficiarios.cpf IS NULL;
            """
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE beneficiarios
                DROP COLUMN IF EXISTS data_expurgo_prevista,
                DROP COLUMN IF EXISTS data_consentimento,
                DROP COLUMN IF EXISTS finalidade_tratamento,
                DROP COLUMN IF EXISTS base_legal_tratamento,
                DROP COLUMN IF EXISTS cpf_hash;
            """
        )
    )
