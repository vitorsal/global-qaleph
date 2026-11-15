"""continentes_puros_brics_ortogonal

Revision ID: a1b2c3d4e5f6
Revises: c0ffee0001ab
Create Date: 2026-11-15

Padroniza continentes para exatamente 6 opções e trata BRICS como flag transversal:
- diagnostico_mobilidade: AMERICA_SUL -> AMERICA_LATINA_CARIBE; CHECK com os 6 continentes.
- acordos_cooperacao: nova coluna is_brics; registros com regiao_geografica='BRICS'
  são remapeados para o continente real do país; CHECK com os 6 continentes.
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "a1b2c3d4e5f6"
down_revision: Union[str, Sequence[str], None] = "c0ffee0001ab"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_SEIS = "('AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA')"
_ANTIGOS_MOB = "('AMERICA_NORTE', 'AMERICA_SUL', 'EUROPA', 'ASIA', 'AFRICA', 'OCEANIA')"
_ANTIGOS_COOP = "('AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA', 'BRICS')"
_FALLBACK_CONTINENTE = "ASIA"  # país desconhecido de um registro antigo 'BRICS'


def _dropar_checks(tabela: str, coluna: str) -> None:
    """Remove qualquer CHECK (nomeado ou inline) que referencie a coluna."""
    op.execute(
        f"""
        DO $$
        DECLARE r record;
        BEGIN
            FOR r IN
                SELECT conname FROM pg_constraint
                WHERE conrelid = '{tabela}'::regclass AND contype = 'c'
                  AND pg_get_constraintdef(oid) ILIKE '%{coluna}%'
            LOOP
                EXECUTE format('ALTER TABLE {tabela} DROP CONSTRAINT %I', r.conname);
            END LOOP;
        END $$;
        """
    )


def upgrade() -> None:
    from app.core.geografia import derivar_continente_por_pais, is_pais_brics

    bind = op.get_bind()

    # ── diagnostico_mobilidade ──────────────────────────────────────────────
    _dropar_checks("diagnostico_mobilidade", "continente")
    op.execute(
        "UPDATE diagnostico_mobilidade SET continente = 'AMERICA_LATINA_CARIBE' "
        "WHERE continente = 'AMERICA_SUL'"
    )
    op.execute(
        "ALTER TABLE diagnostico_mobilidade ADD CONSTRAINT ck_diagnostico_mobilidade_continente "
        f"CHECK (continente IN {_SEIS})"
    )

    # ── acordos_cooperacao ──────────────────────────────────────────────────
    _dropar_checks("acordos_cooperacao", "regiao_geografica")
    op.execute(
        "ALTER TABLE acordos_cooperacao "
        "ADD COLUMN IF NOT EXISTS is_brics BOOLEAN NOT NULL DEFAULT FALSE"
    )

    rows = bind.execute(sa.text("SELECT id, pais, regiao_geografica FROM acordos_cooperacao")).fetchall()
    for id_, pais, regiao in rows:
        brics = regiao == "BRICS" or is_pais_brics(pais)
        novo = regiao
        if regiao == "BRICS" or regiao not in (
            "AFRICA", "AMERICA_NORTE", "AMERICA_LATINA_CARIBE", "ASIA", "EUROPA", "OCEANIA"
        ):
            novo = derivar_continente_por_pais(pais) or _FALLBACK_CONTINENTE
        bind.execute(
            sa.text(
                "UPDATE acordos_cooperacao SET regiao_geografica = :r, is_brics = :b WHERE id = :id"
            ),
            {"r": novo, "b": bool(brics), "id": id_},
        )

    op.execute(
        "ALTER TABLE acordos_cooperacao ADD CONSTRAINT ck_acordos_cooperacao_regiao "
        f"CHECK (regiao_geografica IN {_SEIS})"
    )


def downgrade() -> None:
    _dropar_checks("acordos_cooperacao", "regiao_geografica")
    op.execute(
        "UPDATE acordos_cooperacao SET regiao_geografica = 'BRICS' WHERE is_brics = TRUE"
    )
    op.execute(
        "ALTER TABLE acordos_cooperacao ADD CONSTRAINT ck_acordos_cooperacao_regiao "
        f"CHECK (regiao_geografica IN {_ANTIGOS_COOP})"
    )
    op.execute("ALTER TABLE acordos_cooperacao DROP COLUMN IF EXISTS is_brics")

    _dropar_checks("diagnostico_mobilidade", "continente")
    op.execute(
        "UPDATE diagnostico_mobilidade SET continente = 'AMERICA_SUL' "
        "WHERE continente = 'AMERICA_LATINA_CARIBE'"
    )
    op.execute(
        "ALTER TABLE diagnostico_mobilidade ADD CONSTRAINT ck_diagnostico_mobilidade_continente "
        f"CHECK (continente IN {_ANTIGOS_MOB})"
    )
