"""onda1_1a2_arq001_arquivos_duplicados_deprecated

Onda 1 - Passo 1.A.2 (ARQ-001):
Realiza backfill das colunas FK de arquivos a partir das colunas legadas
duplicadas e marca como DEPRECATED (remoção prevista na Onda 5 / 5.1) as colunas:
  - documentos.arquivo -> arquivo_id
  - reunioes.arquivo_ata -> arquivo_id
  - termos.arquivo_assinado -> arquivo_id
  - plano_acao_pei.arquivo -> arquivo_id
  - plano_acao_pei.tamanho (metadado redundante com arquivos.tamanho_bytes)
  - contrapartidas.arquivo_url -> arquivo_id
  - marcos_governanca.arquivo_comprobatorio_url -> arquivo_comprobatorio_id

Revision ID: 7b8c9d0e1f2a
Revises: 6a7b8c9d0e1f
Create Date: 2026-11-18 08:35:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "7b8c9d0e1f2a"
down_revision: Union[str, Sequence[str], None] = "6a7b8c9d0e1f"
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

_COMENTARIOS_DEPRECATED: list[tuple[str, str, str]] = [
    *(
        (
            tabela,
            col_legada,
            f"DEPRECATED (Onda 1.A.2 / ARQ-001): migrado para {col_fk}. Remoção prevista na Onda 5 (5.1).",
        )
        for tabela, col_legada, col_fk in _PARES_BACKFILL
    ),
    (
        "plano_acao_pei",
        "tamanho",
        "DEPRECATED (Onda 1.A.2 / ARQ-001): metadado redundante com arquivos.tamanho_bytes. Remoção prevista na Onda 5 (5.1).",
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

    for tabela, coluna, comentario in _COMENTARIOS_DEPRECATED:
        if _coluna_existe(conn, tabela, coluna):
            op.execute(f"COMMENT ON COLUMN {tabela}.{coluna} IS '{comentario}';")


def downgrade() -> None:
    conn = op.get_bind()

    for tabela, coluna, _ in _COMENTARIOS_DEPRECATED:
        if _coluna_existe(conn, tabela, coluna):
            op.execute(f"COMMENT ON COLUMN {tabela}.{coluna} IS NULL;")
