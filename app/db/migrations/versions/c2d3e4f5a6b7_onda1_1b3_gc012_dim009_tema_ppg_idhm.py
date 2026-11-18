"""onda1_1b3_gc012_dim009_tema_ppg_idhm

Onda 1 - Passo 1.B.3 (GC-012 / DIM-009):
Cria tabela catalogo_idhm_municipio com seed inicial, converte tema_ppg.nota
para VARCHAR(2), adiciona campos de elegibilidade/situação/IDHM em tema_ppg
(incluindo coluna gerada idhm_ate_0699), deduplica (rede_id, codigo_ppg, tema_nome)
e aplica constraints e índice único.

Revision ID: c2d3e4f5a6b7
Revises: b1c2d3e4f5a6
Create Date: 2026-11-18 09:20:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "c2d3e4f5a6b7"
down_revision: Union[str, Sequence[str], None] = "b1c2d3e4f5a6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            CREATE TABLE IF NOT EXISTS catalogo_idhm_municipio (
                codigo_ibge VARCHAR(7) PRIMARY KEY,
                municipio VARCHAR(255) NOT NULL,
                uf VARCHAR(2) NOT NULL,
                idhm NUMERIC(5,4) NOT NULL,
                ano_referencia INTEGER
            );
            """
        )
    )

    conn.execute(
        text(
            """
            INSERT INTO catalogo_idhm_municipio (codigo_ibge, municipio, uf, idhm, ano_referencia)
            VALUES
                ('5208707', 'Goiânia', 'GO', 0.7990, 2010),
                ('5218805', 'Rio Verde', 'GO', 0.7540, 2010),
                ('3305554', 'Seropédica', 'RJ', 0.7130, 2010),
                ('3550308', 'São Paulo', 'SP', 0.8050, 2010),
                ('4316807', 'Santa Cruz do Sul', 'RS', 0.7730, 2010),
                ('2304202', 'Crato', 'CE', 0.7130, 2010),
                ('5205307', 'Cavalcante', 'GO', 0.5840, 2010),
                ('1504505', 'Melgaço', 'PA', 0.4180, 2010)
            ON CONFLICT (codigo_ibge) DO NOTHING;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE tema_ppg
                ALTER COLUMN nota TYPE VARCHAR(2) USING UPPER(BTRIM(nota::text));
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE tema_ppg
            SET nota = '3'
            WHERE nota IS NULL OR nota NOT IN ('A', '3', '4', '5', '6', '7');
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE tema_ppg
                ADD COLUMN IF NOT EXISTS situacao_ppg VARCHAR(24) NOT NULL DEFAULT 'em_funcionamento',
                ADD COLUMN IF NOT EXISTS natureza_ppg VARCHAR(16),
                ADD COLUMN IF NOT EXISTS is_ppg_em_rede BOOLEAN NOT NULL DEFAULT false,
                ADD COLUMN IF NOT EXISTS ies_representante_sucupira VARCHAR(64),
                ADD COLUMN IF NOT EXISTS quadrienio_referencia VARCHAR(16),
                ADD COLUMN IF NOT EXISTS elegivel_fomento BOOLEAN NOT NULL DEFAULT true,
                ADD COLUMN IF NOT EXISTS arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
                ADD COLUMN IF NOT EXISTS declaracao_sem_sombreamento BOOLEAN NOT NULL DEFAULT false,
                ADD COLUMN IF NOT EXISTS municipio_ppg VARCHAR(255),
                ADD COLUMN IF NOT EXISTS uf_ppg VARCHAR(2),
                ADD COLUMN IF NOT EXISTS idhm_municipio NUMERIC(5,4),
                ADD COLUMN IF NOT EXISTS idhm_ate_0699 BOOLEAN GENERATED ALWAYS AS (idhm_municipio <= 0.699) STORED;
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE tema_ppg
            SET elegivel_fomento = false
            WHERE nota = 'A';
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE tema_ppg
            SET situacao_ppg = 'em_funcionamento'
            WHERE situacao_ppg IS NULL OR situacao_ppg <> 'em_funcionamento';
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
                        PARTITION BY rede_id, codigo_ppg, tema_nome
                        ORDER BY ctid DESC
                    ) AS rn
                FROM tema_ppg
            )
            DELETE FROM tema_ppg t
            USING duplicates d
            WHERE t.ctid = d.ctid
              AND d.rn > 1;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE tema_ppg DROP CONSTRAINT IF EXISTS ck_tema_ppg_nota;
            ALTER TABLE tema_ppg ADD CONSTRAINT ck_tema_ppg_nota
                CHECK (nota IN ('A', '3', '4', '5', '6', '7'));

            ALTER TABLE tema_ppg DROP CONSTRAINT IF EXISTS ck_tema_ppg_situacao;
            ALTER TABLE tema_ppg ADD CONSTRAINT ck_tema_ppg_situacao
                CHECK (situacao_ppg IN ('em_funcionamento', 'em_desativacao', 'desativado'));

            ALTER TABLE tema_ppg DROP CONSTRAINT IF EXISTS ck_tema_ppg_em_funcionamento;
            ALTER TABLE tema_ppg ADD CONSTRAINT ck_tema_ppg_em_funcionamento
                CHECK (situacao_ppg = 'em_funcionamento');

            ALTER TABLE tema_ppg DROP CONSTRAINT IF EXISTS ck_tema_ppg_natureza;
            ALTER TABLE tema_ppg ADD CONSTRAINT ck_tema_ppg_natureza
                CHECK (natureza_ppg IS NULL OR natureza_ppg IN ('ACADEMICO', 'PROFISSIONAL'));

            ALTER TABLE tema_ppg DROP CONSTRAINT IF EXISTS ck_tema_ppg_elegivel_nota_a;
            ALTER TABLE tema_ppg ADD CONSTRAINT ck_tema_ppg_elegivel_nota_a
                CHECK (nota <> 'A' OR elegivel_fomento = false);
            """
        )
    )

    conn.execute(
        text(
            """
            CREATE UNIQUE INDEX IF NOT EXISTS uq_tema_ppg_codigo_rede
                ON tema_ppg(rede_id, codigo_ppg, tema_nome);
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(text("DROP INDEX IF EXISTS uq_tema_ppg_codigo_rede;"))
    conn.execute(
        text(
            """
            ALTER TABLE tema_ppg
                DROP CONSTRAINT IF EXISTS ck_tema_ppg_elegivel_nota_a,
                DROP CONSTRAINT IF EXISTS ck_tema_ppg_natureza,
                DROP CONSTRAINT IF EXISTS ck_tema_ppg_em_funcionamento,
                DROP CONSTRAINT IF EXISTS ck_tema_ppg_situacao,
                DROP CONSTRAINT IF EXISTS ck_tema_ppg_nota;
            """
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE tema_ppg
                DROP COLUMN IF EXISTS idhm_ate_0699,
                DROP COLUMN IF EXISTS idhm_municipio,
                DROP COLUMN IF EXISTS uf_ppg,
                DROP COLUMN IF EXISTS municipio_ppg,
                DROP COLUMN IF EXISTS declaracao_sem_sombreamento,
                DROP COLUMN IF EXISTS arquivo_id,
                DROP COLUMN IF EXISTS elegivel_fomento,
                DROP COLUMN IF EXISTS quadrienio_referencia,
                DROP COLUMN IF EXISTS ies_representante_sucupira,
                DROP COLUMN IF EXISTS is_ppg_em_rede,
                DROP COLUMN IF EXISTS natureza_ppg,
                DROP COLUMN IF EXISTS situacao_ppg;
            """
        )
    )
    conn.execute(
        text(
            """
            UPDATE tema_ppg
            SET nota = '3'
            WHERE nota !~ '^[0-9]+$';
            """
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE tema_ppg
                ALTER COLUMN nota TYPE INTEGER USING nota::integer;
            """
        )
    )
    conn.execute(text("DROP TABLE IF EXISTS catalogo_idhm_municipio;"))
