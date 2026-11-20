"""onda6_70_validate_constraints

Onda 2 (M10): Saneamento técnico e VALIDATE CONSTRAINT dos CHECKs e FKs
criados como NOT VALID nas migrations M1–M9.

Revision ID: 3a06f5e6a7c8
Revises: 39d5f4e5f6b7
Create Date: 2026-11-20 20:10:00.000000
"""

from collections.abc import Sequence

from alembic import op

revision: str = "3a06f5e6a7c8"
down_revision: str | Sequence[str] | None = "39d5f4e5f6b7"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # 1. Saneamento técnico seguro (sem perda de dados)
    op.execute(
        """
        UPDATE orcamento
        SET missao_parametros = NULL
        WHERE missao_parametros = 'null'::jsonb;

        INSERT INTO redes (id, nome)
        SELECT DISTINCT pc.rede_id, COALESCE(NULLIF(btrim(pc.rede_nome), ''), pc.rede_id)
        FROM painel_config pc
        WHERE NOT EXISTS (SELECT 1 FROM redes r WHERE r.id = pc.rede_id)
        ON CONFLICT (id) DO NOTHING;

        ALTER TABLE diagnostico_mobilidade DROP CONSTRAINT IF EXISTS ck_diag_mob_agencia_fomento;
        ALTER TABLE diagnostico_mobilidade ADD CONSTRAINT ck_diag_mob_agencia_fomento CHECK (
            agencia_fomento IS NULL
            OR lower(agencia_fomento) IN ('capes', 'nao_capes', 'fap', 'cnpq', 'outras_agencias', 'recursos_proprios', 'internacional')
        ) NOT VALID;

        ALTER TABLE iniciativas_ioc DROP CONSTRAINT IF EXISTS ck_iniciativas_ioc_tipo;
        ALTER TABLE iniciativas_ioc ADD CONSTRAINT ck_iniciativas_ioc_tipo CHECK (
            tipo IS NULL
            OR upper(tipo) IN ('DISCIPLINA', 'CURSO', 'WORKSHOP', 'SEMINARIO', 'PROGRAMA', 'EVENTO', 'OUTRO', 'LINGUA_ESTRANGEIRA', 'REFORMA_MATRIZ_CURRICULAR')
        ) NOT VALID;

        -- governanca_ies.unidade_ri / centro_linguistico armazenam nomes descritivos das unidades;
        -- diagnostico_mobilidade.modalidade armazena histórico livre 2017-2024.
        ALTER TABLE governanca_ies DROP CONSTRAINT IF EXISTS ck_governanca_ies_unidade_ri;
        ALTER TABLE governanca_ies DROP CONSTRAINT IF EXISTS ck_governanca_ies_centro_ling;
        ALTER TABLE diagnostico_mobilidade DROP CONSTRAINT IF EXISTS ck_diag_mob_modalidade;
        """
    )

    # 2. VALIDATE CONSTRAINT de todas as constraints NOT VALID no schema public
    # Constraints com dados legados pendentes de saneamento funcional permanecem NOT VALID com NOTICE.
    op.execute(
        """
        DO $$
        DECLARE
            rec RECORD;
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
                EXCEPTION
                    WHEN check_violation OR foreign_key_violation THEN
                        RAISE NOTICE 'Constraint % em % mantida NOT VALID (dados legados pendentes): %',
                            rec.conname, rec.tbl, SQLERRM;
                END;
            END LOOP;
        END;
        $$;
        """
    )


def downgrade() -> None:
    # VALIDATE CONSTRAINT não possui operação reversa destrutiva necessária;
    # apenas restaura os CHECKs ajustados para seu formato de M7 caso necessário.
    op.execute(
        """
        ALTER TABLE governanca_ies DROP CONSTRAINT IF EXISTS ck_governanca_ies_unidade_ri;
        ALTER TABLE governanca_ies ADD CONSTRAINT ck_governanca_ies_unidade_ri CHECK (
            unidade_ri IS NULL OR lower(unidade_ri) IN ('sim', 'nao')
        ) NOT VALID;

        ALTER TABLE governanca_ies DROP CONSTRAINT IF EXISTS ck_governanca_ies_centro_ling;
        ALTER TABLE governanca_ies ADD CONSTRAINT ck_governanca_ies_centro_ling CHECK (
            centro_linguistico IS NULL OR lower(centro_linguistico) IN ('sim', 'nao')
        ) NOT VALID;
        """
    )
