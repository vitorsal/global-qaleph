"""drop_colecoes_documentos

Remove o armazenamento JSONB genérico `colecoes_documentos`. Todas as coleções
que viviam nele foram levadas para tabelas relacionais (revisões 2a07b8c9d0e1,
2b18c9d0e1f2 e 2c29d0e1f2a3) e o código não lê nem grava mais nele.

O downgrade recria a tabela vazia (o conteúdo foi descartado por decisão).

Revision ID: 2d3ae1f2a3b4
Revises: 2c29d0e1f2a3
Create Date: 2026-11-20 16:00:00.000000
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "2d3ae1f2a3b4"
down_revision: Union[str, Sequence[str], None] = "2c29d0e1f2a3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("DROP TABLE IF EXISTS colecoes_documentos")


def downgrade() -> None:
    op.create_table(
        "colecoes_documentos",
        sa.Column(
            "rede_id",
            sa.String(64),
            sa.ForeignKey("redes.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("colecao", sa.String(64), primary_key=True),
        sa.Column("doc_id", sa.String(128), primary_key=True),
        sa.Column(
            "dados", postgresql.JSONB(), nullable=False, server_default=sa.text("'{}'::jsonb")
        ),
        sa.Column("criado_em", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.Column(
            "atualizado_em", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP")
        ),
    )
    op.create_index("idx_colecoes_lookup", "colecoes_documentos", ["rede_id", "colecao"])
    op.create_index(
        "idx_colecoes_dados_gin", "colecoes_documentos", ["dados"], postgresql_using="gin"
    )
