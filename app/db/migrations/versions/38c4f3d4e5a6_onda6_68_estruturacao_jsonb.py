"""onda6_68_estruturacao_jsonb

Onda 2 (M8): Tabela reuniao_participantes (JSN-01), estruturação de colunas e
CHECKs dos campos JSONB (JSN-02..JSN-17) e consolidação de membros_comite (DOC-28).

Revision ID: 38c4f3d4e5a6
Revises: 37b3e2c3d4f5
Create Date: 2026-11-20 20:00:00.000000
"""

from collections.abc import Sequence

from alembic import op

revision: str = "38c4f3d4e5a6"
down_revision: str | Sequence[str] | None = "37b3e2c3d4f5"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # 1. JSN-01: reuniao_participantes + backfill de reunioes.participantes
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS reuniao_participantes (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            reuniao_id UUID NOT NULL REFERENCES reunioes(id) ON DELETE CASCADE,
            membro_comite_id UUID REFERENCES membros_comite(id) ON DELETE SET NULL,
            nome VARCHAR(255) NOT NULL,
            instituicao_id VARCHAR(64),
            papel VARCHAR(64),
            presente BOOLEAN NOT NULL DEFAULT TRUE,
            criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS ix_reuniao_participantes_reuniao_id
            ON reuniao_participantes (reuniao_id);

        INSERT INTO reuniao_participantes (reuniao_id, nome, instituicao_id, papel, presente)
        SELECT
            r.id,
            COALESCE(NULLIF(btrim(p->>'nome'), ''), p#>>'{}', 'Participante'),
            NULLIF(btrim(p->>'instituicao_id'), ''),
            NULLIF(btrim(p->>'papel'), ''),
            COALESCE((p->>'presente')::boolean, TRUE)
        FROM reunioes r
        CROSS JOIN LATERAL jsonb_array_elements(
            CASE
                WHEN r.participantes IS NOT NULL AND jsonb_typeof(r.participantes) = 'array'
                THEN r.participantes
                ELSE '[]'::jsonb
            END
        ) AS p
        WHERE NOT EXISTS (
            SELECT 1 FROM reuniao_participantes rp WHERE rp.reuniao_id = r.id
        );
        """
    )

    # 2. JSN-02: acolhimento_iah (colunas estruturadas + CHECK object)
    op.execute(
        """
        ALTER TABLE acolhimento_iah
            ADD COLUMN IF NOT EXISTS idioma_atendimento VARCHAR(64),
            ADD COLUMN IF NOT EXISTS canal_atendimento VARCHAR(64);

        ALTER TABLE acolhimento_iah DROP CONSTRAINT IF EXISTS ck_acolhimento_dados_extras_obj;
        ALTER TABLE acolhimento_iah ADD CONSTRAINT ck_acolhimento_dados_extras_obj CHECK (
            dados_extras IS NULL OR jsonb_typeof(dados_extras) = 'object'
        ) NOT VALID;
        """
    )

    # 3. JSN-03, JSN-04, JSN-05: plano_acao_pei (colunas estruturadas + backfill + CHECKs)
    op.execute(
        """
        ALTER TABLE plano_acao_pei
            ADD COLUMN IF NOT EXISTS pdi_inicio INTEGER,
            ADD COLUMN IF NOT EXISTS pdi_fim INTEGER,
            ADD COLUMN IF NOT EXISTS pdi_link VARCHAR(512),
            ADD COLUMN IF NOT EXISTS anuencia_responsavel_nome VARCHAR(255),
            ADD COLUMN IF NOT EXISTS anuencia_cargo VARCHAR(128),
            ADD COLUMN IF NOT EXISTS anuencia_data DATE,
            ADD COLUMN IF NOT EXISTS anuencia_arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL;

        UPDATE plano_acao_pei
        SET
            pdi_inicio = COALESCE(pdi_inicio, NULLIF(pdi_referencia->>'inicio', '')::integer),
            pdi_fim = COALESCE(pdi_fim, NULLIF(pdi_referencia->>'fim', '')::integer),
            pdi_link = COALESCE(pdi_link, NULLIF(pdi_referencia->>'link', '')),
            anuencia_responsavel_nome = COALESCE(anuencia_responsavel_nome, NULLIF(anuencia->>'responsavel_nome', '')),
            anuencia_cargo = COALESCE(anuencia_cargo, NULLIF(anuencia->>'cargo', ''))
        WHERE pdi_referencia IS NOT NULL OR anuencia IS NOT NULL;

        ALTER TABLE plano_acao_pei DROP CONSTRAINT IF EXISTS ck_plano_pei_alinhamento_obj;
        ALTER TABLE plano_acao_pei ADD CONSTRAINT ck_plano_pei_alinhamento_obj CHECK (
            alinhamento_pdi IS NULL OR jsonb_typeof(alinhamento_pdi) = 'object'
        ) NOT VALID;

        ALTER TABLE plano_acao_pei DROP CONSTRAINT IF EXISTS ck_plano_pei_anuencia_obj;
        ALTER TABLE plano_acao_pei ADD CONSTRAINT ck_plano_pei_anuencia_obj CHECK (
            anuencia IS NULL OR jsonb_typeof(anuencia) = 'object'
        ) NOT VALID;

        ALTER TABLE plano_acao_pei DROP CONSTRAINT IF EXISTS ck_plano_pei_pdi_ref_obj;
        ALTER TABLE plano_acao_pei ADD CONSTRAINT ck_plano_pei_pdi_ref_obj CHECK (
            pdi_referencia IS NULL OR jsonb_typeof(pdi_referencia) = 'object'
        ) NOT VALID;
        """
    )

    # 4. JSN-06: orcamento.missao_parametros (CHECK object)
    op.execute(
        """
        ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS ck_orcamento_missao_parametros_obj;
        ALTER TABLE orcamento ADD CONSTRAINT ck_orcamento_missao_parametros_obj CHECK (
            missao_parametros IS NULL OR jsonb_typeof(missao_parametros) = 'object'
        ) NOT VALID;
        """
    )

    # 5. JSN-07: painel_config.tecnico_capes -> colunas dedicadas + backfill
    op.execute(
        """
        ALTER TABLE painel_config
            ADD COLUMN IF NOT EXISTS tecnico_capes_nome VARCHAR(255),
            ADD COLUMN IF NOT EXISTS tecnico_capes_email VARCHAR(255);

        UPDATE painel_config
        SET
            tecnico_capes_nome = COALESCE(tecnico_capes_nome, NULLIF(btrim(tecnico_capes->>'nome'), '')),
            tecnico_capes_email = COALESCE(tecnico_capes_email, NULLIF(btrim(tecnico_capes->>'email'), ''))
        WHERE tecnico_capes IS NOT NULL AND jsonb_typeof(tecnico_capes) = 'object';
        """
    )

    # 6. JSN-08..JSN-17: diagnostico_ies (dirigente_* + migração idempotente)
    op.execute(
        """
        ALTER TABLE diagnostico_ies
            ADD COLUMN IF NOT EXISTS dirigente_nome VARCHAR(255),
            ADD COLUMN IF NOT EXISTS dirigente_cargo VARCHAR(128),
            ADD COLUMN IF NOT EXISTS dirigente_inicio_mandato DATE;

        UPDATE diagnostico_ies
        SET
            dirigente_nome = COALESCE(dirigente_nome, NULLIF(btrim(dirigente_maximo->>'nome'), '')),
            dirigente_cargo = COALESCE(dirigente_cargo, NULLIF(btrim(dirigente_maximo->>'cargo'), ''))
        WHERE dirigente_maximo IS NOT NULL AND jsonb_typeof(dirigente_maximo) = 'object';
        """
    )

    # 7. DOC-28: consolidação de membros_comite.rede_id
    op.execute(
        """
        UPDATE membros_comite mc
        SET rede_id = c.rede_id
        FROM comites c
        WHERE mc.comite_id = c.id AND (mc.rede_id IS NULL OR btrim(mc.rede_id) = '');
        """
    )


def downgrade() -> None:
    op.execute(
        """
        ALTER TABLE diagnostico_ies
            DROP COLUMN IF EXISTS dirigente_inicio_mandato,
            DROP COLUMN IF EXISTS dirigente_cargo,
            DROP COLUMN IF EXISTS dirigente_nome;

        ALTER TABLE painel_config
            DROP COLUMN IF EXISTS tecnico_capes_email,
            DROP COLUMN IF EXISTS tecnico_capes_nome;

        ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS ck_orcamento_missao_parametros_obj;

        ALTER TABLE plano_acao_pei DROP CONSTRAINT IF EXISTS ck_plano_pei_pdi_ref_obj;
        ALTER TABLE plano_acao_pei DROP CONSTRAINT IF EXISTS ck_plano_pei_anuencia_obj;
        ALTER TABLE plano_acao_pei DROP CONSTRAINT IF EXISTS ck_plano_pei_alinhamento_obj;
        ALTER TABLE plano_acao_pei
            DROP COLUMN IF EXISTS anuencia_arquivo_id,
            DROP COLUMN IF EXISTS anuencia_data,
            DROP COLUMN IF EXISTS anuencia_cargo,
            DROP COLUMN IF EXISTS anuencia_responsavel_nome,
            DROP COLUMN IF EXISTS pdi_link,
            DROP COLUMN IF EXISTS pdi_fim,
            DROP COLUMN IF EXISTS pdi_inicio;

        ALTER TABLE acolhimento_iah DROP CONSTRAINT IF EXISTS ck_acolhimento_dados_extras_obj;
        ALTER TABLE acolhimento_iah
            DROP COLUMN IF EXISTS canal_atendimento,
            DROP COLUMN IF EXISTS idioma_atendimento;

        DROP TABLE IF EXISTS reuniao_participantes;
        """
    )
