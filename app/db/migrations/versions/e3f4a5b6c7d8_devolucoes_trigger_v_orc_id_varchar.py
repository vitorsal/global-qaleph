"""devolucoes_trigger_v_orc_id_varchar

Corrige o tipo da variável `v_orc_id` (de `UUID` para `VARCHAR`) na função
`fn_devolucoes_sync_orcamento` para compatibilidade com `orcamento.id` canônico
(`character varying(128)`), evitando erro em runtime ao gravar devoluções.

Revision ID: e3f4a5b6c7d8
Revises: d2e3f4a5b6c7
Create Date: 2026-12-03
"""

from collections.abc import Sequence

from alembic import op


revision: str = "e3f4a5b6c7d8"
down_revision: str | Sequence[str] | None = "d2e3f4a5b6c7"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _funcao(tipo_v_orc_id: str) -> str:
    return f"""
        CREATE OR REPLACE FUNCTION fn_devolucoes_sync_orcamento()
        RETURNS TRIGGER AS $$
        DECLARE
            v_orc_id {tipo_v_orc_id};
        BEGIN
            IF TG_OP IN ('UPDATE', 'DELETE') AND OLD.orcamento_id IS NOT NULL THEN
                UPDATE orcamento
                SET devolvido = COALESCE((
                    SELECT SUM(valor) FROM devolucoes
                    WHERE orcamento_id = OLD.orcamento_id AND natureza = 'saldo_nao_executado'
                ), 0)
                WHERE id = OLD.orcamento_id;
            END IF;

            IF TG_OP IN ('INSERT', 'UPDATE') AND NEW.orcamento_id IS NOT NULL THEN
                v_orc_id := NEW.orcamento_id;
                UPDATE orcamento
                SET devolvido = COALESCE((
                    SELECT SUM(valor) FROM devolucoes
                    WHERE orcamento_id = v_orc_id AND natureza = 'saldo_nao_executado'
                ), 0)
                WHERE id = v_orc_id;
            END IF;

            RETURN COALESCE(NEW, OLD);
        END;
        $$ LANGUAGE plpgsql;
    """


def upgrade() -> None:
    op.execute(_funcao("VARCHAR"))


def downgrade() -> None:
    op.execute(_funcao("UUID"))
