"""onda5_51_arq001_drop_arquivos_duplicados

Onda 5 - Passo 5.1 (ARQ-001):
Realiza backfill final idempotente e remove as colunas de arquivo duplicadas
e o metadado redundante marcados como DEPRECATED na Onda 1.A.2:
  - documentos.arquivo -> arquivo_id
  - reunioes.arquivo_ata -> arquivo_id
  - termos.arquivo_assinado -> arquivo_id
  - plano_acao_pei.arquivo -> arquivo_id
  - plano_acao_pei.tamanho (redundante com arquivos.tamanho_bytes)
  - contrapartidas.arquivo_url -> arquivo_id
  - marcos_governanca.arquivo_comprobatorio_url -> arquivo_comprobatorio_id

Revision ID: 24a1b2c3d4e5
Revises: 13f0b1c2d3e4
Create Date: 2026-11-18 15:45:00.000000
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy import text

revision: str = "24a1b2c3d4e5"
down_revision: Union[str, Sequence[str], None] = "13f0b1c2d3e4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_UUID_EXTRACT_REGEX = (
    r"([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})"
)

_PARES_BACKFILL: list[tuple[str, str, str]] = [
    ("documentos", "arquivo", "arquivo_id"),
    ("reunioes", "arquivo_ata", "arquivo_id"),
    ("termos", "arquivo_assinado", "arquivo_id"),
    ("plano_acao_pei", "arquivo", "arquivo_id"),
    ("contrapartidas", "arquivo_url", "arquivo_id"),
    ("marcos_governanca", "arquivo_comprobatorio_url", "arquivo_comprobatorio_id"),
]

_COLUNAS_REMOVER: list[tuple[str, str, int | None, str]] = [
    (
        "documentos",
        "arquivo",
        None,
        "DEPRECATED (Onda 1.A.2 / ARQ-001): migrado para arquivo_id. Remoção prevista na Onda 5 (5.1).",
    ),
    (
        "reunioes",
        "arquivo_ata",
        None,
        "DEPRECATED (Onda 1.A.2 / ARQ-001): migrado para arquivo_id. Remoção prevista na Onda 5 (5.1).",
    ),
    (
        "termos",
        "arquivo_assinado",
        None,
        "DEPRECATED (Onda 1.A.2 / ARQ-001): migrado para arquivo_id. Remoção prevista na Onda 5 (5.1).",
    ),
    (
        "plano_acao_pei",
        "arquivo",
        None,
        "DEPRECATED (Onda 1.A.2 / ARQ-001): migrado para arquivo_id. Remoção prevista na Onda 5 (5.1).",
    ),
    (
        "plano_acao_pei",
        "tamanho",
        None,
        "DEPRECATED (Onda 1.A.2 / ARQ-001): metadado redundante com arquivos.tamanho_bytes. Remoção prevista na Onda 5 (5.1).",
    ),
    (
        "contrapartidas",
        "arquivo_url",
        500,
        "DEPRECATED (Onda 1.A.2 / ARQ-001): migrado para arquivo_id. Remoção prevista na Onda 5 (5.1).",
    ),
    (
        "marcos_governanca",
        "arquivo_comprobatorio_url",
        None,
        "DEPRECATED (Onda 1.A.2 / ARQ-001): migrado para arquivo_comprobatorio_id. Remoção prevista na Onda 5 (5.1).",
    ),
]


def _coluna_existe(conn, tabela: str, coluna: str) -> bool:
    """Verifica na information_schema se a coluna existe no schema public."""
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

    for tabela, col_legada, col_fk in _PARES_BACKFILL:
        if not (_coluna_existe(conn, tabela, col_legada) and _coluna_existe(conn, tabela, col_fk)):
            continue

        conn.execute(
            text(
                f"""
                UPDATE {tabela} AS t
                SET {col_fk} = a.id
                FROM arquivos a
                WHERE t.{col_fk} IS NULL
                  AND t.{col_legada} IS NOT NULL
                  AND btrim(t.{col_legada}) <> ''
                  AND (
                    lower(substring(t.{col_legada} FROM :extract_re)) = a.id::text
                    OR (
                      a.caminho_relativo IS NOT NULL
                      AND a.caminho_relativo <> ''
                      AND (
                        btrim(t.{col_legada}) = a.caminho_relativo
                        OR btrim(t.{col_legada}) LIKE '%' || a.caminho_relativo
                      )
                    )
                  )
                """
            ),
            {"extract_re": _UUID_EXTRACT_REGEX},
        )

    for tabela, coluna, _, _ in _COLUNAS_REMOVER:
        if _coluna_existe(conn, tabela, coluna):
            op.drop_column(tabela, coluna)


def downgrade() -> None:
    conn = op.get_bind()

    for tabela, coluna, tamanho_str, comentario in _COLUNAS_REMOVER:
        if not _coluna_existe(conn, tabela, coluna):
            tipo = sa.String(tamanho_str) if tamanho_str else sa.String()
            op.add_column(
                tabela,
                sa.Column(coluna, tipo, nullable=True, comment=comentario),
            )
