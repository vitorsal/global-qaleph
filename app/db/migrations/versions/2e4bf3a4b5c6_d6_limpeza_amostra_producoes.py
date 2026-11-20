"""d6_limpeza_amostra_producoes

Saneamento da amostra da Dimensão 6 (producoes_intelectuais) importada do PDF da proposta:

1. Exclui os registros que não são produções: rótulos do formulário de destaque
   ("Tema", "Descrição", "Resultados Obtidos ou Esperados", "Impactos Obtidos ou
   Esperados", "Fomentadora(s)") gravados como se fossem títulos, sem ano/DOI/veículo.
2. Remove o texto fixo "Colaboração internacional (PDF seção 3.2.e)" de
   `coautores_estrangeiros` — não é evidência de coautoria estrangeira.
3. Recria `ck_producoes_criterio_d6` aceitando também país estrangeiro em
   `paises_coautores` como evidência, e como NOT VALID: vale para toda inserção e
   atualização a partir de agora, mas não reprova os registros legados que ficaram
   sem evidência (eles aparecem como pendência na página da D6).

O downgrade restaura apenas a constraint original; os dados excluídos estão no backup
`backups/producoes_intelectuais_2026-11-20_antes_limpeza_d6.sql` (fora do git).

Revision ID: 2e4bf3a4b5c6
Revises: 2d3ae1f2a3b4
Create Date: 2026-11-20 18:00:00.000000
"""

from typing import Sequence, Union

from alembic import op

revision: str = "2e4bf3a4b5c6"
down_revision: Union[str, Sequence[str], None] = "2d3ae1f2a3b4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

ROTULOS_INVALIDOS = (
    "'Tema', 'Descrição', 'Resultados Obtidos ou Esperados', "
    "'Impactos Obtidos ou Esperados', 'Fomentadora(s)'"
)
TEXTO_FIXO_COAUTORIA = "Colaboração internacional (PDF seção 3.2.e)"

CRITERIO_NOVO = (
    "tipo_manual IS NULL "
    "OR is_veiculo_internacional = true "
    "OR NULLIF(TRIM(coautores_estrangeiros), '') IS NOT NULL "
    "OR (paises_coautores IS NOT NULL AND NOT (paises_coautores <@ ARRAY['BR']::varchar[]))"
)
CRITERIO_ORIGINAL = (
    "tipo_manual IS NULL OR is_veiculo_internacional = true OR coautores_estrangeiros IS NOT NULL"
)


def upgrade() -> None:
    op.execute(
        f"""
        DELETE FROM producoes_intelectuais
        WHERE TRIM(titulo) IN ({ROTULOS_INVALIDOS})
          AND ano IS NULL AND doi IS NULL AND veiculo IS NULL
        """
    )
    op.execute("ALTER TABLE producoes_intelectuais DROP CONSTRAINT IF EXISTS ck_producoes_criterio_d6")
    op.execute(
        f"""
        UPDATE producoes_intelectuais
        SET coautores_estrangeiros = NULL
        WHERE TRIM(coautores_estrangeiros) = '{TEXTO_FIXO_COAUTORIA}'
        """
    )
    op.execute(
        "ALTER TABLE producoes_intelectuais "
        f"ADD CONSTRAINT ck_producoes_criterio_d6 CHECK ({CRITERIO_NOVO}) NOT VALID"
    )


def downgrade() -> None:
    op.execute("ALTER TABLE producoes_intelectuais DROP CONSTRAINT IF EXISTS ck_producoes_criterio_d6")
    op.execute(
        "ALTER TABLE producoes_intelectuais "
        f"ADD CONSTRAINT ck_producoes_criterio_d6 CHECK ({CRITERIO_ORIGINAL}) NOT VALID"
    )
