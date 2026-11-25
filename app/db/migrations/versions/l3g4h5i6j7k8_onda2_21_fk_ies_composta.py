"""onda2_21_fk_ies_composta

Onda 2.1 — **FK-01** (Alta): as 25 colunas `ies`/`ies_*` que ainda referenciam
uma IES por texto livre passam a ter FK composta
`(rede_id, <col>) -> diagnostico_ies(rede_id, ies) ON UPDATE CASCADE`,
no mesmo padrão de `_FK03_IES_COLS` em `36a2d1b2c3e4`.

Justificativa normativa: a desagregação por IES é exigência do Edital 14.5 e
27.3 (cobertura de beneficiários e cumprimento de metas por instituição). Com a
sigla solta, uma grafia divergente desagrega errado e a prestação de contas por
IES deixa de fechar.

`reuniao_participantes` não tinha `rede_id` (é filha de `reunioes`); a coluna é
criada e retro-preenchida a partir da reunião, como `36a2d1b2c3e4` fez com
`membros_comite`.

Todas as FKs entram `NOT VALID` (premissa da Seção 9: zero quebra com dados já
cadastrados); a validação ocorre na janela da Onda 2.11.

Revision ID: l3g4h5i6j7k8
Revises: l3f4a5b6c7d8
Create Date: 2026-11-25 11:00:00.000000
"""

from collections.abc import Sequence

from alembic import op


revision: str = "l3g4h5i6j7k8"
down_revision: str | Sequence[str] | None = "l3f4a5b6c7d8"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


# FK-01: (tabela, coluna com a sigla da IES).
_FK01_IES_COLS: tuple[tuple[str, str], ...] = (
    ("acolhimento_iah", "ies"),
    ("beneficiarios", "ies"),
    ("bolsas_cotas", "ies"),
    ("comunicacao_ppgs", "ies"),
    ("contrapartidas", "ies"),
    ("despesas", "ies"),
    ("devolucoes", "ies"),
    ("dimensao_baseline_item", "ies"),
    ("dimensao_indicador", "ies"),
    ("documentos", "ies"),
    ("editais_internos", "ies_emissora"),
    ("faps", "ies_beneficiaria"),
    ("governanca_ies", "ies"),
    ("marcos_governanca", "ies"),
    ("orcamento", "ies"),
    ("plano_acao", "ies"),
    ("plano_acao_pei", "ies"),
    ("propriedade_intelectual", "ies"),
    ("relatorios_prestacao_contas", "ies"),
    ("repasses", "ies"),
    ("reunioes", "ies"),
    ("reuniao_participantes", "instituicao_id"),
    ("solicitacoes_comite_gestor", "ies"),
    ("tema_ppg", "ies"),
    ("termos", "ies"),
)


def upgrade() -> None:
    # `reuniao_participantes` herda a rede da reunião a que pertence.
    op.execute(
        """
        ALTER TABLE reuniao_participantes ADD COLUMN IF NOT EXISTS rede_id VARCHAR(64);
        UPDATE reuniao_participantes rp
        SET rede_id = r.rede_id
        FROM reunioes r
        WHERE rp.reuniao_id = r.id AND rp.rede_id IS NULL;
        CREATE INDEX IF NOT EXISTS ix_reuniao_participantes_rede_id
            ON reuniao_participantes (rede_id);

        ALTER TABLE reuniao_participantes DROP CONSTRAINT IF EXISTS fk_reuniao_participantes_rede_id;
        ALTER TABLE reuniao_participantes ADD CONSTRAINT fk_reuniao_participantes_rede_id
            FOREIGN KEY (rede_id) REFERENCES painel_config(rede_id)
            ON UPDATE CASCADE ON DELETE CASCADE NOT VALID;
        """
    )

    # Normaliza espaços em branco na sigla antes da FK: " UFG" e "UFG" são a
    # mesma instituição, mas só o segundo casa com `diagnostico_ies.ies`.
    for tabela, coluna in _FK01_IES_COLS:
        op.execute(
            f"""
            UPDATE {tabela} SET {coluna} = NULLIF(btrim({coluna}), '')
            WHERE {coluna} IS DISTINCT FROM NULLIF(btrim({coluna}), '');

            ALTER TABLE {tabela} DROP CONSTRAINT IF EXISTS fk_{tabela}_{coluna}_ies;
            ALTER TABLE {tabela} ADD CONSTRAINT fk_{tabela}_{coluna}_ies
                FOREIGN KEY (rede_id, {coluna})
                REFERENCES diagnostico_ies(rede_id, ies)
                ON UPDATE CASCADE NOT VALID;
            """
        )


def downgrade() -> None:
    for tabela, coluna in _FK01_IES_COLS:
        op.execute(f"ALTER TABLE {tabela} DROP CONSTRAINT IF EXISTS fk_{tabela}_{coluna}_ies;")
    op.execute(
        """
        ALTER TABLE reuniao_participantes DROP CONSTRAINT IF EXISTS fk_reuniao_participantes_rede_id;
        DROP INDEX IF EXISTS ix_reuniao_participantes_rede_id;
        ALTER TABLE reuniao_participantes DROP COLUMN IF EXISTS rede_id;
        """
    )
