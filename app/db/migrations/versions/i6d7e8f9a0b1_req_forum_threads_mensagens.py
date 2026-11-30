"""req_forum_threads_mensagens

Cria as tabelas req_threads e req_mensagens para o módulo de fórum de revisão
inline de Requisitos do Sistema (/requisitos/).

Revision ID: i6d7e8f9a0b1
Revises: h5c6d7e8f9a0
Create Date: 2026-11-30
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "i6d7e8f9a0b1"
down_revision: str | Sequence[str] | None = "h5c6d7e8f9a0"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "req_threads",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column("page_slug", sa.String(255), nullable=False),
        sa.Column("section_anchor", sa.String(255), nullable=True),
        sa.Column("quote_exact", sa.Text, nullable=True),
        sa.Column("quote_prefix", sa.String(64), nullable=True),
        sa.Column("quote_suffix", sa.String(64), nullable=True),
        sa.Column("doc_version", sa.String(32), nullable=False, server_default="v1.0"),
        sa.Column("status", sa.String(32), nullable=False, server_default="aberta"),
        sa.Column("autor_email", sa.String(255), nullable=False),
        sa.Column(
            "criado_em",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column(
            "atualizado_em",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column("resolvido_por", sa.String(255), nullable=True),
        sa.Column("resolvido_em", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "status IN ('aberta','em_analise','incorporada','recusada')",
            name="ck_req_threads_status",
        ),
    )
    op.create_index("ix_req_threads_slug_status", "req_threads", ["page_slug", "status"])

    op.create_table(
        "req_mensagens",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column(
            "thread_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("req_threads.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column("autor_email", sa.String(255), nullable=False),
        sa.Column("autor_nome", sa.String(255), nullable=True),
        sa.Column("autor_perfil", sa.String(64), nullable=True),
        sa.Column("autor_ies", sa.String(64), nullable=True),
        sa.Column("corpo", sa.Text, nullable=False),
        sa.Column(
            "criado_em",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column("editado_em", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index(
        "ix_req_mensagens_thread_criado", "req_mensagens", ["thread_id", "criado_em"]
    )


def downgrade() -> None:
    op.drop_index("ix_req_mensagens_thread_criado", table_name="req_mensagens")
    op.drop_table("req_mensagens")
    op.drop_index("ix_req_threads_slug_status", table_name="req_threads")
    op.drop_table("req_threads")
