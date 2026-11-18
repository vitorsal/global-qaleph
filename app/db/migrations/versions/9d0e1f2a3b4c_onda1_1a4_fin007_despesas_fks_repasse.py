"""onda1_1a4_fin007_despesas_fks_repasse

Onda 1 - Passo 1.A.4 (FIN-007):
Adiciona despesas.repasse_id (UUID NOT NULL FK -> repasses.id ON DELETE RESTRICT),
higieniza strings vazias e referências órfãs em orcamento_id e projeto_id,
faz backfill de repasse_id por (rede_id, ies) / rede_id (criando repasse de
backfill quando necessário) e aplica FKs e índice idx_despesas_repasse.

Revision ID: 9d0e1f2a3b4c
Revises: 8c9d0e1f2a3b
Create Date: 2026-11-18 08:35:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "9d0e1f2a3b4c"
down_revision: Union[str, Sequence[str], None] = "8c9d0e1f2a3b"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    # 1) Coluna repasse_id (inicialmente nullable para backfill)
    conn.execute(text("ALTER TABLE despesas ADD COLUMN IF NOT EXISTS repasse_id UUID;"))

    # 2) Higienizar strings vazias
    conn.execute(
        text(
            "UPDATE despesas SET orcamento_id = NULL "
            "WHERE orcamento_id IS NOT NULL AND btrim(orcamento_id) = '';"
        )
    )
    conn.execute(
        text(
            "UPDATE despesas SET projeto_id = NULL "
            "WHERE projeto_id IS NOT NULL AND btrim(projeto_id) = '';"
        )
    )

    # 3) Limpar referências órfãs
    conn.execute(
        text(
            "UPDATE despesas d SET projeto_id = NULL "
            "WHERE projeto_id IS NOT NULL "
            "AND NOT EXISTS (SELECT 1 FROM projeto p WHERE p.id = d.projeto_id);"
        )
    )
    conn.execute(
        text(
            "UPDATE despesas d SET orcamento_id = NULL "
            "WHERE orcamento_id IS NOT NULL "
            "AND NOT EXISTS (SELECT 1 FROM orcamento o WHERE o.id = d.orcamento_id);"
        )
    )

    # 4) Backfill de despesas.repasse_id quando NULL
    # 4a) Mesma (rede_id, ies)
    conn.execute(
        text(
            """
            UPDATE despesas d
            SET repasse_id = (
                SELECT r.id
                FROM repasses r
                WHERE r.rede_id = d.rede_id
                  AND r.ies IS NOT NULL
                  AND d.ies IS NOT NULL
                  AND r.ies = d.ies
                ORDER BY r.criado_em DESC NULLS LAST
                LIMIT 1
            )
            WHERE d.repasse_id IS NULL;
            """
        )
    )
    # 4b) Senão, primeiro repasse da mesma rede_id
    conn.execute(
        text(
            """
            UPDATE despesas d
            SET repasse_id = (
                SELECT r.id
                FROM repasses r
                WHERE r.rede_id = d.rede_id
                ORDER BY r.criado_em DESC NULLS LAST
                LIMIT 1
            )
            WHERE d.repasse_id IS NULL;
            """
        )
    )
    # 4c) Para redes sem nenhum registro em repasses, criar registro de backfill
    redes_sem_repasse = conn.execute(
        text("SELECT DISTINCT rede_id FROM despesas WHERE repasse_id IS NULL;")
    ).fetchall()
    for row in redes_sem_repasse:
        novo_repasse_id = conn.execute(
            text(
                """
                INSERT INTO repasses (id, rede_id, situacao, tipo_instrumento)
                VALUES (gen_random_uuid(), :rede_id, 'em_execucao', 'auxpe')
                RETURNING id
                """
            ),
            {"rede_id": row.rede_id},
        ).scalar()
        conn.execute(
            text(
                """
                UPDATE despesas
                SET repasse_id = :repasse_id
                WHERE rede_id = :rede_id AND repasse_id IS NULL
                """
            ),
            {"repasse_id": novo_repasse_id, "rede_id": row.rede_id},
        )

    # 5) Aplicar NOT NULL, FKs e índice
    conn.execute(text("ALTER TABLE despesas ALTER COLUMN repasse_id SET NOT NULL;"))
    conn.execute(text("ALTER TABLE despesas DROP CONSTRAINT IF EXISTS fk_despesas_repasse;"))
    conn.execute(
        text(
            "ALTER TABLE despesas ADD CONSTRAINT fk_despesas_repasse "
            "FOREIGN KEY (repasse_id) REFERENCES repasses(id) ON DELETE RESTRICT;"
        )
    )
    conn.execute(text("ALTER TABLE despesas ALTER COLUMN orcamento_id TYPE VARCHAR;"))
    conn.execute(text("ALTER TABLE despesas DROP CONSTRAINT IF EXISTS fk_despesas_orcamento;"))
    conn.execute(
        text(
            "ALTER TABLE despesas ADD CONSTRAINT fk_despesas_orcamento "
            "FOREIGN KEY (orcamento_id) REFERENCES orcamento(id) ON DELETE RESTRICT;"
        )
    )
    conn.execute(text("ALTER TABLE despesas DROP CONSTRAINT IF EXISTS fk_despesas_projeto;"))
    conn.execute(
        text(
            "ALTER TABLE despesas ADD CONSTRAINT fk_despesas_projeto "
            "FOREIGN KEY (projeto_id) REFERENCES projeto(id) ON DELETE SET NULL;"
        )
    )
    conn.execute(text("CREATE INDEX IF NOT EXISTS idx_despesas_repasse ON despesas(repasse_id);"))


def downgrade() -> None:
    conn = op.get_bind()
    conn.execute(text("DROP INDEX IF EXISTS idx_despesas_repasse;"))
    conn.execute(text("ALTER TABLE despesas DROP CONSTRAINT IF EXISTS fk_despesas_projeto;"))
    conn.execute(text("ALTER TABLE despesas DROP CONSTRAINT IF EXISTS fk_despesas_orcamento;"))
    conn.execute(text("ALTER TABLE despesas DROP CONSTRAINT IF EXISTS fk_despesas_repasse;"))
    conn.execute(text("ALTER TABLE despesas DROP COLUMN IF EXISTS repasse_id;"))
