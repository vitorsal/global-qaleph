"""onda1_1e2_dim002_dim003_seg004_producoes

Onda 1 - Passo 1.E.2 (DIM-002 / DIM-003 / SEG-004):
Adapta producoes_intelectuais com tipo_manual, is_veiculo_internacional,
pais_veiculo, texto_credito_capes e idioma_credito, além de CHECK constraints
de classificação, subtipo e critério D6. Migra registros de producoes_destaque
para producoes_intelectuais e cria/atualiza as views producao_cientifica e
vw_cota_producao_intelectual.

Revision ID: acf3a4b5c6d7
Revises: 9be2f3a4b5c6
Create Date: 2026-11-18 13:56:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "acf3a4b5c6d7"
down_revision: Union[str, Sequence[str], None] = "9be2f3a4b5c6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE producoes_intelectuais
                ADD COLUMN IF NOT EXISTS tipo_manual VARCHAR(32),
                ADD COLUMN IF NOT EXISTS is_veiculo_internacional BOOLEAN NOT NULL DEFAULT false,
                ADD COLUMN IF NOT EXISTS pais_veiculo VARCHAR(128),
                ADD COLUMN IF NOT EXISTS texto_credito_capes TEXT,
                ADD COLUMN IF NOT EXISTS idioma_credito VARCHAR(16);
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE producoes_intelectuais
                DROP CONSTRAINT IF EXISTS ck_producoes_tipo_manual;
            ALTER TABLE producoes_intelectuais
                ADD CONSTRAINT ck_producoes_tipo_manual
                CHECK (
                    tipo_manual IS NULL
                    OR tipo_manual IN (
                        'ARTISTICO_CULTURAL', 'BIBLIOGRAFICA', 'TECNICA', 'TRABALHO_DE_CONCLUSAO'
                    )
                );

            ALTER TABLE producoes_intelectuais
                DROP CONSTRAINT IF EXISTS ck_producoes_subtipo;
            ALTER TABLE producoes_intelectuais
                ADD CONSTRAINT ck_producoes_subtipo
                CHECK (
                    subtipo IS NULL
                    OR subtipo IN (
                        'artigo', 'capitulo', 'livro', 'anais', 'patente', 'software',
                        'produto_tecnologico', 'relatorio_tecnico', 'curadoria', 'exposicao',
                        'obra_artistica', 'apresentacao_artistica', 'dissertacao', 'tese', 'outro'
                    )
                );

            ALTER TABLE producoes_intelectuais
                DROP CONSTRAINT IF EXISTS ck_producoes_criterio_d6;
            ALTER TABLE producoes_intelectuais
                ADD CONSTRAINT ck_producoes_criterio_d6
                CHECK (
                    tipo_manual IS NULL
                    OR is_veiculo_internacional = true
                    OR coautores_estrangeiros IS NOT NULL
                );
            """
        )
    )

    conn.execute(
        text(
            """
            INSERT INTO producoes_intelectuais (
                id,
                rede_id,
                instituicao_id,
                tema_id,
                fase_projeto,
                categoria,
                subtipo,
                titulo,
                is_destaque_impacto,
                descricao,
                impactos_obtidos_esperados,
                ano,
                doi,
                veiculo,
                coautores_estrangeiros,
                criado_em,
                atualizado_em
            )
            SELECT
                pd.id,
                pd.rede_id,
                COALESCE(NULLIF(btrim(pd.instituicao_id), ''), 'REDE'),
                pd.tema_id,
                'DIAGNOSTICO_2017_2024',
                CASE
                    WHEN pd.is_impacto_nao_academico THEN 'IMPACTO_SOCIEDADE'
                    ELSE 'CIENTIFICA'
                END,
                CASE
                    WHEN lower(btrim(pd.tipo_producao)) IN (
                        'artigo', 'capitulo', 'livro', 'anais', 'patente', 'software',
                        'produto_tecnologico', 'relatorio_tecnico', 'curadoria', 'exposicao',
                        'obra_artistica', 'apresentacao_artistica', 'dissertacao', 'tese', 'outro'
                    ) THEN lower(btrim(pd.tipo_producao))
                    ELSE 'outro'
                END,
                pd.titulo,
                true,
                pd.detalhes_impacto,
                pd.detalhes_impacto,
                pd.ano,
                pd.doi,
                pd.veiculo,
                pd.autores,
                pd.criado_em,
                pd.atualizado_em
            FROM producoes_destaque pd
            WHERE NOT EXISTS (
                SELECT 1
                FROM producoes_intelectuais pi
                WHERE pi.id = pd.id
            );
            """
        )
    )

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
            WHERE fase_projeto = 'DIAGNOSTICO_2017_2024'
            GROUP BY 1, 2, 3;
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(text("DROP VIEW IF EXISTS vw_cota_producao_intelectual;"))
    conn.execute(text("DROP VIEW IF EXISTS producao_cientifica;"))

    conn.execute(
        text(
            """
            ALTER TABLE producoes_intelectuais
                DROP CONSTRAINT IF EXISTS ck_producoes_criterio_d6,
                DROP CONSTRAINT IF EXISTS ck_producoes_subtipo,
                DROP CONSTRAINT IF EXISTS ck_producoes_tipo_manual,
                DROP COLUMN IF EXISTS idioma_credito,
                DROP COLUMN IF EXISTS texto_credito_capes,
                DROP COLUMN IF EXISTS pais_veiculo,
                DROP COLUMN IF EXISTS is_veiculo_internacional,
                DROP COLUMN IF EXISTS tipo_manual;
            """
        )
    )

    conn.execute(text("CREATE OR REPLACE VIEW producao_cientifica AS SELECT * FROM producoes_intelectuais;"))
