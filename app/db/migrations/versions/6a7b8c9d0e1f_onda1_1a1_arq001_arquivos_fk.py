"""onda1_1a1_arq001_arquivos_fk

Onda 1 - Passo 1.A.1 (ARQ-001):
Normaliza, emite relatório de referências órfãs e converte para UUID com
FOREIGN KEY REFERENCES arquivos(id) ON DELETE RESTRICT as colunas:
  - despesas.arquivo_id
  - riscos.evidencia_arquivo_id
  - acolhimento_iah.arquivo_id

Revision ID: 6a7b8c9d0e1f
Revises: 5f6a7b8c9d0e
Create Date: 2026-11-18 08:17:00.000000
"""

import logging
from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

logger = logging.getLogger("alembic.runtime.migration")

revision: str = "6a7b8c9d0e1f"
down_revision: Union[str, Sequence[str], None] = "5f6a7b8c9d0e"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_UUID_REGEX = r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$"
_UUID_EXTRACT_REGEX = r"([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})"

_ALVOS: list[tuple[str, str, str]] = [
    ("despesas", "arquivo_id", "fk_despesas_arquivo_id"),
    ("riscos", "evidencia_arquivo_id", "fk_riscos_evidencia_arquivo_id"),
    ("acolhimento_iah", "arquivo_id", "fk_acolhimento_iah_arquivo_id"),
]


def _normalizar_e_auditar_orfaos(conn) -> list[dict[str, str]]:
    """Normaliza valores textuais para UUID válido (quando extraível) e coleta órfãos."""
    orfaos: list[dict[str, str]] = []

    for tabela, coluna, _ in _ALVOS:
        data_type = conn.execute(
            text(
                """
                SELECT data_type
                FROM information_schema.columns
                WHERE table_schema = 'public'
                  AND table_name = :tabela
                  AND column_name = :coluna
                """
            ),
            {"tabela": tabela, "coluna": coluna},
        ).scalar()

        if data_type is None:
            continue

        if data_type != "uuid":
            # 1) Limpa espaços e strings vazias -> NULL
            conn.execute(
                text(
                    f"""
                    UPDATE {tabela}
                    SET {coluna} = NULL
                    WHERE {coluna} IS NOT NULL AND btrim({coluna}) = ''
                    """
                )
            )
            # 2) Extrai e padroniza UUID em minúsculas (inclusive de caminhos/URLs)
            conn.execute(
                text(
                    f"""
                    UPDATE {tabela}
                    SET {coluna} = lower(substring({coluna} FROM :extract_re))
                    WHERE {coluna} IS NOT NULL
                      AND substring({coluna} FROM :extract_re) IS NOT NULL
                    """
                ),
                {"extract_re": _UUID_EXTRACT_REGEX},
            )

        # 3) Relatório de referências órfãs (formato inválido ou inexistente em arquivos)
        rows = conn.execute(
            text(
                f"""
                SELECT t.id::text AS registro_id, t.{coluna}::text AS valor
                FROM {tabela} t
                WHERE t.{coluna} IS NOT NULL
                  AND (
                    lower(t.{coluna}::text) !~ :uuid_re
                    OR NOT EXISTS (
                        SELECT 1 FROM arquivos a WHERE a.id::text = lower(t.{coluna}::text)
                    )
                  )
                """
            ),
            {"uuid_re": _UUID_REGEX},
        ).fetchall()

        for row in rows:
            orfaos.append(
                {
                    "tabela": tabela,
                    "coluna": coluna,
                    "registro_id": row.registro_id,
                    "valor": row.valor,
                }
            )

    return orfaos


def upgrade() -> None:
    conn = op.get_bind()
    orfaos = _normalizar_e_auditar_orfaos(conn)

    if orfaos:
        linhas = "\n".join(
            f"  - {o['tabela']}.{o['coluna']} | registro_id={o['registro_id']} | valor={o['valor']!r}"
            for o in orfaos
        )
        mensagem = (
            "[1.A.1 / ARQ-001] Relatório de referências órfãs encontradas antes da conversão para FK:\n"
            f"{linhas}\n"
            f"Total de referências órfãs: {len(orfaos)}. Corrija ou remova as referências antes de aplicar a FK."
        )
        logger.error(mensagem)
        raise RuntimeError(mensagem)

    logger.info("[1.A.1 / ARQ-001] Relatório de referências órfãs: 0 ocorrências encontradas.")

    for tabela, coluna, fk_name in _ALVOS:
        data_type = conn.execute(
            text(
                """
                SELECT data_type
                FROM information_schema.columns
                WHERE table_schema = 'public'
                  AND table_name = :tabela
                  AND column_name = :coluna
                """
            ),
            {"tabela": tabela, "coluna": coluna},
        ).scalar()

        if data_type is None:
            continue

        if data_type != "uuid":
            op.execute(
                f"ALTER TABLE {tabela} ALTER COLUMN {coluna} TYPE UUID USING {coluna}::uuid;"
            )

        op.execute(f"ALTER TABLE {tabela} DROP CONSTRAINT IF EXISTS {fk_name};")
        op.execute(
            f"ALTER TABLE {tabela} ADD CONSTRAINT {fk_name} "
            f"FOREIGN KEY ({coluna}) REFERENCES arquivos(id) ON DELETE RESTRICT;"
        )


def downgrade() -> None:
    for tabela, coluna, fk_name in _ALVOS:
        op.execute(f"ALTER TABLE {tabela} DROP CONSTRAINT IF EXISTS {fk_name};")
        op.execute(
            f"ALTER TABLE {tabela} ALTER COLUMN {coluna} TYPE VARCHAR(128) USING {coluna}::text;"
        )
