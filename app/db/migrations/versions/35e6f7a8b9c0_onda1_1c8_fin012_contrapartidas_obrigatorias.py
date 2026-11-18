"""onda1_1c8_fin012_contrapartidas_obrigatorias

Onda 1 - Passo 1.C.8 (FIN-012):
Padroniza contrapartidas obrigatórias:
  - Adiciona coluna obrigatoria BOOLEAN NOT NULL DEFAULT false
  - Faz backfill de codigo_contrapartida a partir de tipo quando NULL e normaliza status
  - Marca contrapartidas.tipo como DEPRECATED via COMMENT ON COLUMN
  - Adiciona CHECK constraints ck_contrapartidas_codigo e ck_contrapartidas_status

Revision ID: 35e6f7a8b9c0
Revises: 24d5e6f7a8b9
Create Date: 2026-11-18 13:33:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "35e6f7a8b9c0"
down_revision: Union[str, Sequence[str], None] = "24d5e6f7a8b9"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_CODIGOS_VALIDOS = (
    "'I_ATIVIDADES_LETIVAS_INT', "
    "'II_PAGINAS_PPG_IDIOMAS', "
    "'III_TREINAMENTO_CAPACITACAO', "
    "'IV_ACOLHIMENTO_VISITANTES', "
    "'V_COMPARTILHAMENTO_IDIOMAS', "
    "'VI_MANUTENCAO_INSTITUCIONAL', "
    "'VII_ASSINATURAS_ANUIDADES', "
    "'VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS'"
)


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE contrapartidas
                ADD COLUMN IF NOT EXISTS obrigatoria BOOLEAN NOT NULL DEFAULT false;
            """
        )
    )

    conn.execute(
        text(
            f"""
            UPDATE contrapartidas
            SET codigo_contrapartida = upper(btrim(tipo))
            WHERE codigo_contrapartida IS NULL
              AND tipo IS NOT NULL
              AND upper(btrim(tipo)) IN ({_CODIGOS_VALIDOS});

            UPDATE contrapartidas
            SET codigo_contrapartida = upper(btrim(codigo_contrapartida))
            WHERE codigo_contrapartida IS NOT NULL;

            UPDATE contrapartidas
            SET codigo_contrapartida = NULL
            WHERE codigo_contrapartida IS NOT NULL
              AND codigo_contrapartida NOT IN ({_CODIGOS_VALIDOS});

            UPDATE contrapartidas
            SET status = lower(btrim(status))
            WHERE status IS NOT NULL;

            UPDATE contrapartidas
            SET status = 'ofertada'
            WHERE status IS NULL
               OR status NOT IN ('ofertada', 'em_execucao', 'cumprida', 'nao_cumprida');
            """
        )
    )

    conn.execute(
        text(
            """
            COMMENT ON COLUMN contrapartidas.tipo IS
                'DEPRECATED (Onda 1.C.8 / FIN-012): unificado em codigo_contrapartida. Remoção prevista na Onda 5 (5.3).';
            """
        )
    )

    conn.execute(
        text(
            f"""
            ALTER TABLE contrapartidas DROP CONSTRAINT IF EXISTS ck_contrapartidas_codigo;
            ALTER TABLE contrapartidas ADD CONSTRAINT ck_contrapartidas_codigo
                CHECK (
                    codigo_contrapartida IS NULL
                    OR codigo_contrapartida IN ({_CODIGOS_VALIDOS})
                );

            ALTER TABLE contrapartidas DROP CONSTRAINT IF EXISTS ck_contrapartidas_status;
            ALTER TABLE contrapartidas ADD CONSTRAINT ck_contrapartidas_status
                CHECK (status IN ('ofertada', 'em_execucao', 'cumprida', 'nao_cumprida'));
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE contrapartidas DROP CONSTRAINT IF EXISTS ck_contrapartidas_status;
            ALTER TABLE contrapartidas DROP CONSTRAINT IF EXISTS ck_contrapartidas_codigo;

            COMMENT ON COLUMN contrapartidas.tipo IS NULL;

            ALTER TABLE contrapartidas
                DROP COLUMN IF EXISTS obrigatoria;
            """
        )
    )
