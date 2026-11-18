"""onda1_1b4_gc004_projeto_tema_elegibilidade

Onda 1 - Passo 1.B.4 (GC-004):
Adiciona campos de elegibilidade, declarações e vigência do coordenador em
projeto e tema, higieniza valores/duplicidades, e aplica CHECK constraints
e índice único uq_projeto_coordenador_rede.

Revision ID: d3e4f5a6b7c8
Revises: c2d3e4f5a6b7
Create Date: 2026-11-18 09:20:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "d3e4f5a6b7c8"
down_revision: Union[str, Sequence[str], None] = "c2d3e4f5a6b7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE projeto
                ADD COLUMN IF NOT EXISTS coordenador_cpf VARCHAR(14),
                ADD COLUMN IF NOT EXISTS coordenador_beneficiario_id UUID REFERENCES beneficiarios(id) ON DELETE SET NULL,
                ADD COLUMN IF NOT EXISTS data_titulacao_doutorado DATE,
                ADD COLUMN IF NOT EXISTS regime_vinculo VARCHAR(32),
                ADD COLUMN IF NOT EXISTS ppg_vinculado VARCHAR(64),
                ADD COLUMN IF NOT EXISTS declaracao_nacionalidade BOOLEAN DEFAULT false,
                ADD COLUMN IF NOT EXISTS declaracao_militar BOOLEAN DEFAULT false,
                ADD COLUMN IF NOT EXISTS declaracao_eleitoral BOOLEAN DEFAULT false,
                ADD COLUMN IF NOT EXISTS declaracao_sem_impedimento_saida BOOLEAN DEFAULT false,
                ADD COLUMN IF NOT EXISTS declaracao_sem_restricao_cadin BOOLEAN DEFAULT false,
                ADD COLUMN IF NOT EXISTS declaracao_adimplente_capes BOOLEAN DEFAULT false,
                ADD COLUMN IF NOT EXISTS vigencia_inicio DATE,
                ADD COLUMN IF NOT EXISTS vigencia_fim DATE,
                ADD COLUMN IF NOT EXISTS numero_auxpe VARCHAR(64),
                ADD COLUMN IF NOT EXISTS arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL;
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE projeto
            SET coordenador_cpf = NULL
            WHERE coordenador_cpf IS NOT NULL AND btrim(coordenador_cpf) = '';
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE projeto
            SET regime_vinculo = 'efetivo_permanente'
            WHERE regime_vinculo IS NOT NULL AND regime_vinculo <> 'efetivo_permanente';
            """
        )
    )

    conn.execute(
        text(
            """
            WITH duplicates AS (
                SELECT
                    ctid,
                    ROW_NUMBER() OVER (
                        PARTITION BY rede_id, coordenador_cpf
                        ORDER BY ctid ASC
                    ) AS rn
                FROM projeto
                WHERE coordenador_cpf IS NOT NULL
            )
            UPDATE projeto p
            SET coordenador_cpf = NULL
            FROM duplicates d
            WHERE p.ctid = d.ctid
              AND d.rn > 1;
            """
        )
    )

    conn.execute(
        text("ALTER TABLE projeto DROP CONSTRAINT IF EXISTS ck_projeto_regime_vinculo;")
    )
    conn.execute(
        text(
            """
            ALTER TABLE projeto ADD CONSTRAINT ck_projeto_regime_vinculo
                CHECK (regime_vinculo IS NULL OR regime_vinculo = 'efetivo_permanente');
            """
        )
    )

    conn.execute(
        text(
            """
            CREATE UNIQUE INDEX IF NOT EXISTS uq_projeto_coordenador_rede
                ON projeto(rede_id, coordenador_cpf);
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE tema
                ADD COLUMN IF NOT EXISTS coordenador_cpf VARCHAR(14),
                ADD COLUMN IF NOT EXISTS coordenador_regime_vinculo VARCHAR(32),
                ADD COLUMN IF NOT EXISTS coordenador_ppg VARCHAR(64),
                ADD COLUMN IF NOT EXISTS coordenador_aposentado BOOLEAN NOT NULL DEFAULT false;
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE tema
            SET coordenador_aposentado = false
            WHERE coordenador_aposentado IS NULL OR coordenador_aposentado = true;
            """
        )
    )

    conn.execute(
        text("ALTER TABLE tema DROP CONSTRAINT IF EXISTS ck_tema_coordenador_aposentado;")
    )
    conn.execute(
        text(
            """
            ALTER TABLE tema ADD CONSTRAINT ck_tema_coordenador_aposentado
                CHECK (coordenador_aposentado = false);
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text("ALTER TABLE tema DROP CONSTRAINT IF EXISTS ck_tema_coordenador_aposentado;")
    )
    conn.execute(
        text(
            """
            ALTER TABLE tema
                DROP COLUMN IF EXISTS coordenador_aposentado,
                DROP COLUMN IF EXISTS coordenador_ppg,
                DROP COLUMN IF EXISTS coordenador_regime_vinculo,
                DROP COLUMN IF EXISTS coordenador_cpf;
            """
        )
    )

    conn.execute(text("DROP INDEX IF EXISTS uq_projeto_coordenador_rede;"))
    conn.execute(
        text("ALTER TABLE projeto DROP CONSTRAINT IF EXISTS ck_projeto_regime_vinculo;")
    )
    conn.execute(
        text(
            """
            ALTER TABLE projeto
                DROP COLUMN IF EXISTS arquivo_id,
                DROP COLUMN IF EXISTS numero_auxpe,
                DROP COLUMN IF EXISTS vigencia_fim,
                DROP COLUMN IF EXISTS vigencia_inicio,
                DROP COLUMN IF EXISTS declaracao_adimplente_capes,
                DROP COLUMN IF EXISTS declaracao_sem_restricao_cadin,
                DROP COLUMN IF EXISTS declaracao_sem_impedimento_saida,
                DROP COLUMN IF EXISTS declaracao_eleitoral,
                DROP COLUMN IF EXISTS declaracao_militar,
                DROP COLUMN IF EXISTS declaracao_nacionalidade,
                DROP COLUMN IF EXISTS ppg_vinculado,
                DROP COLUMN IF EXISTS regime_vinculo,
                DROP COLUMN IF EXISTS data_titulacao_doutorado,
                DROP COLUMN IF EXISTS coordenador_beneficiario_id,
                DROP COLUMN IF EXISTS coordenador_cpf;
            """
        )
    )
