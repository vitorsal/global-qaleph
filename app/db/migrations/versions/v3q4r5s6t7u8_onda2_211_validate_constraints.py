"""onda2_211_validate_constraints

Onda 2.11 — janela de `VALIDATE CONSTRAINT`.

Toda constraint das Ondas 1 e 2 entrou `NOT VALID`, pela premissa da Seção 9
(zero quebra com dados já cadastrados): `NOT VALID` faz o PostgreSQL cobrar a
regra de toda escrita nova sem varrer o histórico. Esta migration fecha o
ciclo, validando-as contra os dados existentes.

O plano pede a validação **após relatório de linhas violadoras**; o relatório é
`scripts/relatorio_constraints_nao_validadas.py`, que conta, por constraint,
quantas linhas impediriam a validação. Na execução desta onda o relatório
apontou **89 constraints `NOT VALID` e nenhuma linha violadora**.

O laço é o mesmo de `3a06f5e6a7c8`: tenta validar uma por uma e, diante de
violação, mantém a constraint `NOT VALID` com um `NOTICE` em vez de abortar a
migration. Assim a janela é idempotente e segura num banco com histórico
diferente do de desenvolvimento — nada é descartado, a regra simplesmente
continua valendo só para escritas novas até o saneamento dos dados.

`VALIDATE CONSTRAINT` toma `SHARE UPDATE EXCLUSIVE` na tabela: não bloqueia
leitura nem escrita, mas varre a tabela inteira. Daí a janela separada.

Revision ID: v3q4r5s6t7u8
Revises: t1o2p3q4r5s6
Create Date: 2026-11-25 12:30:00.000000
"""

from collections.abc import Sequence

from alembic import op


revision: str = "v3q4r5s6t7u8"
down_revision: str | Sequence[str] | None = "t1o2p3q4r5s6"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        """
        DO $$
        DECLARE
            rec RECORD;
            validadas INTEGER := 0;
            pendentes INTEGER := 0;
        BEGIN
            FOR rec IN
                SELECT conrelid::regclass::text AS tbl, conname
                FROM pg_constraint
                WHERE NOT convalidated
                  AND connamespace = 'public'::regnamespace
                ORDER BY contype, conrelid::regclass::text, conname
            LOOP
                BEGIN
                    EXECUTE format('ALTER TABLE %s VALIDATE CONSTRAINT %I', rec.tbl, rec.conname);
                    validadas := validadas + 1;
                EXCEPTION
                    WHEN check_violation OR foreign_key_violation THEN
                        pendentes := pendentes + 1;
                        RAISE NOTICE
                            'Onda 2.11: constraint % em % mantida NOT VALID (dados legados pendentes): %',
                            rec.conname, rec.tbl, SQLERRM;
                END;
            END LOOP;

            RAISE NOTICE 'Onda 2.11: % constraint(s) validada(s), % mantida(s) NOT VALID.',
                validadas, pendentes;
        END;
        $$;
        """
    )


def downgrade() -> None:
    # `VALIDATE CONSTRAINT` não tem inverso: desvalidar exigiria recriar cada
    # constraint. O downgrade de cada migration da cadeia já as remove, e
    # reverter apenas a validação não tem significado operacional.
    pass
