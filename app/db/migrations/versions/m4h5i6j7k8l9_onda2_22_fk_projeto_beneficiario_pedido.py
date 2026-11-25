"""onda2_22_fk_projeto_beneficiario_pedido

Onda 2.2 — **FK-03**: referências a projeto, beneficiário, pedido e a
autorreferência de renovação de bolsa deixam de ser texto solto.

  - `projeto_id` -> `projeto(id)` em `membros_rede`, `pedidos`, `repasses`, `termos`
  - `beneficiario_id` -> `beneficiarios(id)` em `despesas`, `pedidos`
  - `despesas.pedido_id` -> `pedidos(id)`
  - `bolsas_mobilidade.bolsa_origem_id` -> `bolsas_mobilidade(id)` (Alta: é a
    cadeia que sustenta o teto de 36 meses do Edital 13.4-II/III)

As FKs de `rede_id` (FK-02) já entraram na Onda 1.2 (`l3f4a5b6c7d8`).

**Divergência de tipo não prevista no plano.** `despesas.beneficiario_id`,
`pedidos.beneficiario_id` e `despesas.pedido_id` são `VARCHAR(128)` enquanto
`beneficiarios.id` e `pedidos.id` são `UUID`; o PostgreSQL não aceita FK entre
tipos não coercíveis, então a coluna precisa ser convertida. Para honrar a
premissa de zero perda, todo valor não-nulo que não tenha forma de UUID — que
já é um ponteiro quebrado, pois não poderia casar com a PK de destino — é
copiado para `migracao_referencias_invalidas` antes de ser anulado, com o
registro de origem, e fica disponível para conferência manual.

Todas as FKs entram `NOT VALID`; validação na janela da Onda 2.11.

Revision ID: m4h5i6j7k8l9
Revises: l3g4h5i6j7k8
Create Date: 2026-11-25 11:10:00.000000
"""

from collections.abc import Sequence

from alembic import op


revision: str = "m4h5i6j7k8l9"
down_revision: str | Sequence[str] | None = "l3g4h5i6j7k8"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


_RE_UUID = r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$"

# Colunas VARCHAR que apontam para uma PK UUID e precisam ser convertidas.
_CONVERSOES_UUID: tuple[tuple[str, str], ...] = (
    ("despesas", "beneficiario_id"),
    ("pedidos", "beneficiario_id"),
    ("despesas", "pedido_id"),
)

# FK-03: (tabela, coluna, tabela de destino, coluna de destino, ação ON DELETE).
_FK03: tuple[tuple[str, str, str, str, str], ...] = (
    ("membros_rede", "projeto_id", "projeto", "id", "SET NULL"),
    ("pedidos", "projeto_id", "projeto", "id", "SET NULL"),
    ("repasses", "projeto_id", "projeto", "id", "SET NULL"),
    ("termos", "projeto_id", "projeto", "id", "SET NULL"),
    ("despesas", "beneficiario_id", "beneficiarios", "id", "SET NULL"),
    ("pedidos", "beneficiario_id", "beneficiarios", "id", "SET NULL"),
    ("despesas", "pedido_id", "pedidos", "id", "SET NULL"),
    # `SET NULL` reproduz o que o ORM já declara em `BolsaMobilidade`
    # (`app/models/mobilidade.py`); esta migration apenas materializa no banco a
    # constraint que só existia em Python. A proteção da cadeia de renovação
    # contra o teto de 36 meses é do serviço `recalcular_duracao_acumulada`
    # (ID F-23, Onda 3.11), não do `ON DELETE`.
    ("bolsas_mobilidade", "bolsa_origem_id", "bolsas_mobilidade", "id", "SET NULL"),
)


def upgrade() -> None:
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS migracao_referencias_invalidas (
            id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tabela      VARCHAR(64)  NOT NULL,
            coluna      VARCHAR(64)  NOT NULL,
            registro_id VARCHAR(128),
            valor_original TEXT      NOT NULL,
            migracao    VARCHAR(32)  NOT NULL,
            migrado_em  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
        );
        COMMENT ON TABLE migracao_referencias_invalidas IS
            'Quarentena de valores de referência descartados por migrations de integridade '
            '(Onda 2). Preserva o dado original para conferência manual.';
        """
    )

    # 1. Converte para UUID as três colunas VARCHAR que apontam para PK UUID.
    for tabela, coluna in _CONVERSOES_UUID:
        op.execute(
            f"""
            INSERT INTO migracao_referencias_invalidas
                (tabela, coluna, registro_id, valor_original, migracao)
            SELECT '{tabela}', '{coluna}', t.id::text, t.{coluna}, '{revision}'
            FROM {tabela} t
            WHERE t.{coluna} IS NOT NULL
              AND btrim(t.{coluna}) <> ''
              AND btrim(t.{coluna}) !~* '{_RE_UUID}';

            UPDATE {tabela}
            SET {coluna} = NULL
            WHERE {coluna} IS NOT NULL
              AND (btrim({coluna}) = '' OR btrim({coluna}) !~* '{_RE_UUID}');

            ALTER TABLE {tabela}
                ALTER COLUMN {coluna} TYPE UUID USING btrim({coluna})::uuid;
            """
        )

    # 2. FKs propriamente ditas.
    for tabela, coluna, destino, col_destino, on_delete in _FK03:
        op.execute(
            f"""
            ALTER TABLE {tabela} DROP CONSTRAINT IF EXISTS fk_{tabela}_{coluna};
            ALTER TABLE {tabela} ADD CONSTRAINT fk_{tabela}_{coluna}
                FOREIGN KEY ({coluna}) REFERENCES {destino}({col_destino})
                ON UPDATE CASCADE ON DELETE {on_delete} NOT VALID;
            """
        )

    # 3. A cadeia de renovação não pode se fechar em ciclo de um elo.
    op.execute(
        """
        ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_origem_nao_autorreferente;
        ALTER TABLE bolsas_mobilidade ADD CONSTRAINT ck_bolsas_origem_nao_autorreferente
            CHECK (bolsa_origem_id IS NULL OR bolsa_origem_id <> id) NOT VALID;
        """
    )


def downgrade() -> None:
    op.execute(
        "ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_origem_nao_autorreferente;"
    )
    for tabela, coluna, _d, _c, _o in _FK03:
        op.execute(f"ALTER TABLE {tabela} DROP CONSTRAINT IF EXISTS fk_{tabela}_{coluna};")
    for tabela, coluna in _CONVERSOES_UUID:
        op.execute(
            f"ALTER TABLE {tabela} ALTER COLUMN {coluna} TYPE VARCHAR(128) USING {coluna}::text;"
        )
