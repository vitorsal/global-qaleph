"""onda1_1d4_bol004_missoes_in_out_auxpe

Onda 1 - Passo 1.D.4 (BOL-004):
Adapta missoes_trabalho para fluxos IN/OUT, diárias Portaria 132 / AUXPE,
vedação de dupla diária e vínculo com membros_comite, atualizando a view missoes.

Revision ID: 8ad1e2f3a4b5
Revises: 79c0d1e2f3a4
Create Date: 2026-11-18 13:48:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "8ad1e2f3a4b5"
down_revision: Union[str, Sequence[str], None] = "79c0d1e2f3a4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE missoes_trabalho
                ALTER COLUMN pais_destino DROP NOT NULL;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE missoes_trabalho
                ADD COLUMN IF NOT EXISTS tipo_fluxo VARCHAR(3) NOT NULL DEFAULT 'OUT',
                ADD COLUMN IF NOT EXISTS pais_origem VARCHAR(128),
                ADD COLUMN IF NOT EXISTS grupo_pais_portaria_132 VARCHAR(1),
                ADD COLUMN IF NOT EXISTS valor_diaria_unitario NUMERIC(10, 2),
                ADD COLUMN IF NOT EXISTS moeda_diaria VARCHAR(8),
                ADD COLUMN IF NOT EXISTS qtd_diarias NUMERIC(5, 1),
                ADD COLUMN IF NOT EXISTS diarias_equivalentes_auxpe NUMERIC(5, 1),
                ADD COLUMN IF NOT EXISTS fonte_recurso VARCHAR(32),
                ADD COLUMN IF NOT EXISTS recebe_diaria_outra_fonte BOOLEAN NOT NULL DEFAULT false,
                ADD COLUMN IF NOT EXISTS membro_comite_id UUID REFERENCES membros_comite(id) ON DELETE SET NULL;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE missoes_trabalho
                DROP CONSTRAINT IF EXISTS ck_missoes_tipo_fluxo;
            ALTER TABLE missoes_trabalho
                ADD CONSTRAINT ck_missoes_tipo_fluxo
                CHECK (tipo_fluxo IN ('IN', 'OUT'));

            ALTER TABLE missoes_trabalho
                DROP CONSTRAINT IF EXISTS ck_missoes_grupo_portaria_132;
            ALTER TABLE missoes_trabalho
                ADD CONSTRAINT ck_missoes_grupo_portaria_132
                CHECK (grupo_pais_portaria_132 IS NULL OR grupo_pais_portaria_132 IN ('A', 'B', 'C', 'D'));

            ALTER TABLE missoes_trabalho
                DROP CONSTRAINT IF EXISTS ck_missoes_fonte_recurso;
            ALTER TABLE missoes_trabalho
                ADD CONSTRAINT ck_missoes_fonte_recurso
                CHECK (
                    fonte_recurso IS NULL
                    OR fonte_recurso IN ('capes', 'fap', 'contrapartida_ies', 'internacional', 'outra')
                );

            ALTER TABLE missoes_trabalho
                DROP CONSTRAINT IF EXISTS ck_missoes_fluxo_pais;
            ALTER TABLE missoes_trabalho
                ADD CONSTRAINT ck_missoes_fluxo_pais
                CHECK (
                    (tipo_fluxo = 'OUT' AND pais_destino IS NOT NULL AND lower(btrim(pais_destino)) <> 'brasil')
                    OR (tipo_fluxo = 'IN' AND pais_origem IS NOT NULL)
                );

            ALTER TABLE missoes_trabalho
                DROP CONSTRAINT IF EXISTS ck_missoes_sem_diaria_outra_fonte;
            ALTER TABLE missoes_trabalho
                ADD CONSTRAINT ck_missoes_sem_diaria_outra_fonte
                CHECK (recebe_diaria_outra_fonte = false);
            """
        )
    )

    conn.execute(text("CREATE OR REPLACE VIEW missoes AS SELECT * FROM missoes_trabalho;"))


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(text("DROP VIEW IF EXISTS missoes;"))

    conn.execute(
        text(
            """
            ALTER TABLE missoes_trabalho
                DROP CONSTRAINT IF EXISTS ck_missoes_sem_diaria_outra_fonte,
                DROP CONSTRAINT IF EXISTS ck_missoes_fluxo_pais,
                DROP CONSTRAINT IF EXISTS ck_missoes_fonte_recurso,
                DROP CONSTRAINT IF EXISTS ck_missoes_grupo_portaria_132,
                DROP CONSTRAINT IF EXISTS ck_missoes_tipo_fluxo;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE missoes_trabalho
                DROP COLUMN IF EXISTS membro_comite_id,
                DROP COLUMN IF EXISTS recebe_diaria_outra_fonte,
                DROP COLUMN IF EXISTS fonte_recurso,
                DROP COLUMN IF EXISTS diarias_equivalentes_auxpe,
                DROP COLUMN IF EXISTS qtd_diarias,
                DROP COLUMN IF EXISTS moeda_diaria,
                DROP COLUMN IF EXISTS valor_diaria_unitario,
                DROP COLUMN IF EXISTS grupo_pais_portaria_132,
                DROP COLUMN IF EXISTS pais_origem,
                DROP COLUMN IF EXISTS tipo_fluxo;
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE missoes_trabalho
            SET pais_destino = 'Exterior'
            WHERE pais_destino IS NULL;

            ALTER TABLE missoes_trabalho
                ALTER COLUMN pais_destino SET NOT NULL;
            """
        )
    )

    conn.execute(text("CREATE OR REPLACE VIEW missoes AS SELECT * FROM missoes_trabalho;"))
