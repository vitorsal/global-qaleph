"""devolucoes_natureza

Distingue devolução de saldo não executado de devolução de valor já executado (glosa)
e faz o gatilho de sincronização somar em `orcamento.devolvido` apenas a primeira
(4.1 C.3: evita abatimento em dobro do saldo).

Revision ID: j7e8f9a0b1c2
Revises: i6d7e8f9a0b1
Create Date: 2026-12-01
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "j7e8f9a0b1c2"
down_revision: str | Sequence[str] | None = "i6d7e8f9a0b1"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None



def _funcao(filtrar_natureza: bool) -> str:
    def soma(oid: str) -> str:
        base = f"SELECT SUM(valor) FROM devolucoes WHERE orcamento_id = {oid}"
        return base + (" AND natureza = 'saldo_nao_executado'" if filtrar_natureza else "")

    return f"""
        CREATE OR REPLACE FUNCTION fn_devolucoes_sync_orcamento()
        RETURNS TRIGGER AS $$
        DECLARE
            v_orc_id UUID;
        BEGIN
            IF TG_OP IN ('UPDATE', 'DELETE') AND OLD.orcamento_id IS NOT NULL THEN
                UPDATE orcamento
                SET devolvido = COALESCE(({soma("OLD.orcamento_id")}), 0)
                WHERE id = OLD.orcamento_id;
            END IF;

            IF TG_OP IN ('INSERT', 'UPDATE') AND NEW.orcamento_id IS NOT NULL THEN
                v_orc_id := NEW.orcamento_id;
                UPDATE orcamento
                SET devolvido = COALESCE(({soma("v_orc_id")}), 0)
                WHERE id = v_orc_id;
            END IF;

            RETURN COALESCE(NEW, OLD);
        END;
        $$ LANGUAGE plpgsql;
    """


def upgrade() -> None:
    op.add_column(
        "devolucoes",
        sa.Column(
            "natureza",
            sa.String(32),
            nullable=False,
            server_default=sa.text("'saldo_nao_executado'"),
        ),
    )
    op.create_check_constraint(
        "ck_devolucoes_natureza",
        "devolucoes",
        "natureza IN ('saldo_nao_executado', 'valor_ja_executado')",
    )
    op.execute(_funcao(True))
    op.execute(
        """
        UPDATE orcamento o
        SET devolvido = COALESCE((
            SELECT SUM(d.valor) FROM devolucoes d
            WHERE d.orcamento_id = o.id AND d.natureza = 'saldo_nao_executado'
        ), 0)
        WHERE EXISTS (SELECT 1 FROM devolucoes d WHERE d.orcamento_id = o.id);
        """
    )


def downgrade() -> None:
    op.execute(_funcao(False))
    op.drop_constraint("ck_devolucoes_natureza", "devolucoes", type_="check")
    op.drop_column("devolucoes", "natureza")
