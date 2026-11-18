"""onda5_53_drop_colunas_legadas

Onda 5 - Passo 5.3 (FIN-010, FIN-012, DIM-007, MET-001, ARQ-003):
Realiza backfill final idempotente e remove as colunas legadas:
  - orcamento.ano_exercicio, orcamento.escopo, orcamento.nome
  - contrapartidas.tipo
  - plano_acao.ano_meta
  - producoes_impacto_sociedade.{titulo_producao, parceiro_envolvido, descricao_impacto, detalhes}

Revision ID: 26c3d4e5f6a7
Revises: 25b2c3d4e5f6
Create Date: 2026-11-18 16:00:00.000000
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy import text

revision: str = "26c3d4e5f6a7"
down_revision: Union[str, Sequence[str], None] = "25b2c3d4e5f6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _coluna_existe(conn, tabela: str, coluna: str) -> bool:
    return (
        conn.execute(
            text(
                """
                SELECT 1
                FROM information_schema.columns
                WHERE table_schema = 'public'
                  AND table_name = :tabela
                  AND column_name = :coluna
                """
            ),
            {"tabela": tabela, "coluna": coluna},
        ).scalar()
        is not None
    )


def upgrade() -> None:
    conn = op.get_bind()

    if _coluna_existe(conn, "orcamento", "ano_exercicio") and _coluna_existe(
        conn, "orcamento", "exercicio"
    ):
        op.execute(
            """
            UPDATE orcamento
            SET exercicio = ano_exercicio
            WHERE exercicio IS NULL
              AND ano_exercicio IS NOT NULL
              AND ano_exercicio BETWEEN 2026 AND 2030
            """
        )

    if _coluna_existe(conn, "contrapartidas", "tipo") and _coluna_existe(
        conn, "contrapartidas", "codigo_contrapartida"
    ):
        op.execute(
            """
            UPDATE contrapartidas
            SET codigo_contrapartida = CASE lower(btrim(tipo))
                WHEN 'temas_internacionais_letivas' THEN 'I_ATIVIDADES_LETIVAS_INT'
                WHEN 'paginas_ppg_outros_idiomas' THEN 'II_PAGINAS_PPG_IDIOMAS'
                WHEN 'treinamento_capacitacao' THEN 'III_TREINAMENTO_CAPACITACAO'
                WHEN 'acolhimento_visitantes' THEN 'IV_ACOLHIMENTO_VISITANTES'
                WHEN 'compartilhamento_capacitacao_linguistica' THEN 'V_COMPARTILHAMENTO_IDIOMAS'
                ELSE codigo_contrapartida
            END
            WHERE codigo_contrapartida IS NULL AND tipo IS NOT NULL
            """
        )

    if _coluna_existe(conn, "producoes_impacto_sociedade", "titulo_producao"):
        op.execute(
            """
            UPDATE producoes_impacto_sociedade
            SET titulo = COALESCE(
                NULLIF(btrim(titulo), ''),
                NULLIF(btrim(titulo_producao), ''),
                'Produção de Impacto'
            )
            WHERE (titulo IS NULL OR btrim(titulo) = '')
              AND titulo_producao IS NOT NULL
            """
        )
    if _coluna_existe(conn, "producoes_impacto_sociedade", "parceiro_envolvido"):
        op.execute(
            """
            UPDATE producoes_impacto_sociedade
            SET nome_parceiro = parceiro_envolvido
            WHERE nome_parceiro IS NULL AND parceiro_envolvido IS NOT NULL
            """
        )
    if _coluna_existe(conn, "producoes_impacto_sociedade", "descricao_impacto"):
        op.execute(
            """
            UPDATE producoes_impacto_sociedade
            SET impacto_gerado = descricao_impacto
            WHERE impacto_gerado IS NULL AND descricao_impacto IS NOT NULL
            """
        )

    view_planos_acao_existe = (
        conn.execute(
            text(
                """
                SELECT 1
                FROM information_schema.views
                WHERE table_schema = 'public'
                  AND table_name = 'planos_acao'
                """
            )
        ).scalar()
        is not None
    )
    if view_planos_acao_existe:
        op.execute("DROP VIEW IF EXISTS planos_acao;")

    colunas_drop = [
        ("orcamento", "ano_exercicio"),
        ("orcamento", "escopo"),
        ("orcamento", "nome"),
        ("contrapartidas", "tipo"),
        ("plano_acao", "ano_meta"),
        ("producoes_impacto_sociedade", "titulo_producao"),
        ("producoes_impacto_sociedade", "parceiro_envolvido"),
        ("producoes_impacto_sociedade", "descricao_impacto"),
        ("producoes_impacto_sociedade", "detalhes"),
    ]
    for tabela, coluna in colunas_drop:
        if _coluna_existe(conn, tabela, coluna):
            op.drop_column(tabela, coluna)

    if view_planos_acao_existe:
        op.execute("CREATE VIEW planos_acao AS SELECT * FROM plano_acao;")


def downgrade() -> None:
    conn = op.get_bind()
    colunas_add = [
        ("orcamento", "ano_exercicio", sa.Integer()),
        ("orcamento", "escopo", sa.String()),
        ("orcamento", "nome", sa.String()),
        ("contrapartidas", "tipo", sa.String(64)),
        ("plano_acao", "ano_meta", sa.Integer()),
        ("producoes_impacto_sociedade", "titulo_producao", sa.String()),
        ("producoes_impacto_sociedade", "parceiro_envolvido", sa.String()),
        ("producoes_impacto_sociedade", "descricao_impacto", sa.Text()),
        ("producoes_impacto_sociedade", "detalhes", sa.Text()),
    ]
    for tabela, coluna, tipo in colunas_add:
        if not _coluna_existe(conn, tabela, coluna):
            op.add_column(tabela, sa.Column(coluna, tipo, nullable=True))
