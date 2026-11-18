"""onda1_1e4_dim007_setor_nao_academico

Onda 1 - Passo 1.E.4 (DIM-007):
Adiciona eixos_atuacao em parceiros_nao_academicos e amplia ck_parceiros_tipo
com INSTITUICAO_CULTURAL, atualizando a view setor_nao_academico.
Faz backfill de titulo em producoes_impacto_sociedade, define NOT NULL e
marca colunas legadas como DEPRECATED via COMMENT ON COLUMN.

Revision ID: cea5b6d7e8f9
Revises: bdf4a5c6d7e8
Create Date: 2026-11-18 13:58:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "cea5b6d7e8f9"
down_revision: Union[str, Sequence[str], None] = "bdf4a5c6d7e8"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE parceiros_nao_academicos
                ADD COLUMN IF NOT EXISTS eixos_atuacao VARCHAR[] NOT NULL DEFAULT '{}';

            ALTER TABLE parceiros_nao_academicos
                DROP CONSTRAINT IF EXISTS parceiros_nao_academicos_tipo_entidade_check;
            ALTER TABLE parceiros_nao_academicos
                DROP CONSTRAINT IF EXISTS ck_parceiros_nao_academicos_tipo;
            ALTER TABLE parceiros_nao_academicos
                DROP CONSTRAINT IF EXISTS ck_parceiros_tipo;
            ALTER TABLE parceiros_nao_academicos
                ADD CONSTRAINT ck_parceiros_tipo
                CHECK (
                    tipo_entidade IN (
                        'EMPRESA', 'GOVERNO', 'TERCEIRO_SETOR',
                        'SOCIEDADE_CIVIL', 'POLO_INOVACAO', 'INSTITUICAO_CULTURAL'
                    )
                );
            """
        )
    )

    conn.execute(text("CREATE OR REPLACE VIEW setor_nao_academico AS SELECT * FROM parceiros_nao_academicos;"))

    conn.execute(
        text(
            """
            UPDATE producoes_impacto_sociedade
            SET titulo = COALESCE(
                NULLIF(btrim(titulo), ''),
                NULLIF(btrim(titulo_producao), ''),
                'Produção de Impacto'
            )
            WHERE titulo IS NULL OR btrim(titulo) = '';

            ALTER TABLE producoes_impacto_sociedade
                ALTER COLUMN titulo SET NOT NULL;

            COMMENT ON COLUMN producoes_impacto_sociedade.titulo_producao IS
                'DEPRECATED (Onda 1.E.4 / DIM-007): unificado em campos canônicos. Remoção prevista na Onda 5 (5.3).';
            COMMENT ON COLUMN producoes_impacto_sociedade.parceiro_envolvido IS
                'DEPRECATED (Onda 1.E.4 / DIM-007): unificado em campos canônicos. Remoção prevista na Onda 5 (5.3).';
            COMMENT ON COLUMN producoes_impacto_sociedade.descricao_impacto IS
                'DEPRECATED (Onda 1.E.4 / DIM-007): unificado em campos canônicos. Remoção prevista na Onda 5 (5.3).';
            COMMENT ON COLUMN producoes_impacto_sociedade.detalhes IS
                'DEPRECATED (Onda 1.E.4 / DIM-007): unificado em campos canônicos. Remoção prevista na Onda 5 (5.3).';
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(text("DROP VIEW IF EXISTS setor_nao_academico;"))

    conn.execute(
        text(
            """
            ALTER TABLE parceiros_nao_academicos
                DROP CONSTRAINT IF EXISTS ck_parceiros_tipo;
            ALTER TABLE parceiros_nao_academicos
                ADD CONSTRAINT ck_parceiros_nao_academicos_tipo
                CHECK (
                    tipo_entidade IN (
                        'EMPRESA', 'GOVERNO', 'TERCEIRO_SETOR',
                        'SOCIEDADE_CIVIL', 'POLO_INOVACAO'
                    )
                );
            ALTER TABLE parceiros_nao_academicos
                DROP COLUMN IF EXISTS eixos_atuacao;
            """
        )
    )

    conn.execute(text("CREATE OR REPLACE VIEW setor_nao_academico AS SELECT * FROM parceiros_nao_academicos;"))

    conn.execute(
        text(
            """
            ALTER TABLE producoes_impacto_sociedade
                ALTER COLUMN titulo DROP NOT NULL;

            COMMENT ON COLUMN producoes_impacto_sociedade.titulo_producao IS NULL;
            COMMENT ON COLUMN producoes_impacto_sociedade.parceiro_envolvido IS NULL;
            COMMENT ON COLUMN producoes_impacto_sociedade.descricao_impacto IS NULL;
            COMMENT ON COLUMN producoes_impacto_sociedade.detalhes IS NULL;
            """
        )
    )
