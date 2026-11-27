# -*- coding: utf-8 -*-
"""Unificar `painel_config` em `redes` e remover o JSONB `redes.config`."""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op


revision: str = "g4b5c6d7e8f9"
down_revision: str | Sequence[str] | None = "f3a4b5c6d7e8"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # 1. Novas colunas tipadas em `redes` (ex-config JSONB + ex-painel_config)
    op.execute(
        """
        ALTER TABLE redes
            ADD COLUMN IF NOT EXISTS sigla VARCHAR(64),
            ADD COLUMN IF NOT EXISTS descricao TEXT,
            ADD COLUMN IF NOT EXISTS ies_coordenadora VARCHAR(128),
            ADD COLUMN IF NOT EXISTS plano VARCHAR(64) DEFAULT 'completo',
            ADD COLUMN IF NOT EXISTS modulos TEXT[],
            ADD COLUMN IF NOT EXISTS contrato_inicio DATE,
            ADD COLUMN IF NOT EXISTS contrato_fim DATE,
            ADD COLUMN IF NOT EXISTS periodo_inicio DATE,
            ADD COLUMN IF NOT EXISTS periodo_fim DATE,
            ADD COLUMN IF NOT EXISTS data_assinatura_termo_outorga DATE,
            ADD COLUMN IF NOT EXISTS data_ata_primeira_reuniao DATE,
            ADD COLUMN IF NOT EXISTS numero_processo_capes VARCHAR(32),
            ADD COLUMN IF NOT EXISTS resultado_final_colocacao INTEGER,
            ADD COLUMN IF NOT EXISTS resultado_final_data DATE,
            ADD COLUMN IF NOT EXISTS resultado_final_sei VARCHAR(32),
            ADD COLUMN IF NOT EXISTS resultado_final_arquivo_id UUID,
            ADD COLUMN IF NOT EXISTS tecnico_capes_nome VARCHAR(255),
            ADD COLUMN IF NOT EXISTS tecnico_capes_email VARCHAR(255),
            ADD COLUMN IF NOT EXISTS nota_merito NUMERIC(5, 2),
            ADD COLUMN IF NOT EXISTS parecer_merito_arquivo_id UUID;
        """
    )

    # 2. Migrar dados do JSONB `redes.config` (se a coluna existir)
    op.execute(
        """
        DO $$
        BEGIN
            IF EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_schema = 'public' AND table_name = 'redes' AND column_name = 'config'
            ) THEN
                UPDATE redes
                SET
                    sigla = COALESCE(sigla, NULLIF(config->>'sigla', '')),
                    descricao = COALESCE(descricao, NULLIF(config->>'descricao', '')),
                    ies_coordenadora = COALESCE(ies_coordenadora, NULLIF(config->>'ies_coordenadora', '')),
                    plano = COALESCE(NULLIF(config->>'plano', ''), plano, 'completo'),
                    modulos = COALESCE(
                        modulos,
                        CASE
                            WHEN jsonb_typeof(config->'modulos') = 'array' THEN
                                ARRAY(SELECT jsonb_array_elements_text(config->'modulos'))
                            ELSE NULL
                        END
                    ),
                    contrato_inicio = COALESCE(
                        contrato_inicio,
                        CASE
                            WHEN (config->'contrato'->>'inicio') ~ '^\\d{4}-\\d{2}-\\d{2}'
                                THEN LEFT(config->'contrato'->>'inicio', 10)::date
                            WHEN (config->'contrato'->>'inicio') ~ '^\\d{4}-\\d{2}$'
                                THEN ((config->'contrato'->>'inicio') || '-01')::date
                            ELSE NULL
                        END
                    ),
                    contrato_fim = COALESCE(
                        contrato_fim,
                        CASE
                            WHEN COALESCE(config->>'contrato_fim', config->'contrato'->>'fim') ~ '^\\d{4}-\\d{2}-\\d{2}'
                                THEN LEFT(COALESCE(config->>'contrato_fim', config->'contrato'->>'fim'), 10)::date
                            WHEN COALESCE(config->>'contrato_fim', config->'contrato'->>'fim') ~ '^\\d{4}-\\d{2}$'
                                THEN (COALESCE(config->>'contrato_fim', config->'contrato'->>'fim') || '-01')::date
                            ELSE NULL
                        END
                    ),
                    periodo_inicio = COALESCE(
                        periodo_inicio,
                        CASE
                            WHEN (config->'vigencia'->>'inicio') ~ '^\\d{4}-\\d{2}-\\d{2}'
                                THEN LEFT(config->'vigencia'->>'inicio', 10)::date
                            WHEN (config->'vigencia'->>'inicio') ~ '^\\d{4}-\\d{2}$'
                                THEN ((config->'vigencia'->>'inicio') || '-01')::date
                            ELSE NULL
                        END
                    ),
                    periodo_fim = COALESCE(
                        periodo_fim,
                        CASE
                            WHEN (config->'vigencia'->>'fim') ~ '^\\d{4}-\\d{2}-\\d{2}'
                                THEN LEFT(config->'vigencia'->>'fim', 10)::date
                            WHEN (config->'vigencia'->>'fim') ~ '^\\d{4}-\\d{2}$'
                                THEN ((config->'vigencia'->>'fim') || '-01')::date
                            ELSE NULL
                        END
                    )
                WHERE config IS NOT NULL;
            END IF;
        END $$;
        """
    )

    # 3. Migrar dados de `painel_config` para `redes` (se existir)
    bind = op.get_bind()
    insp = sa.inspect(bind)
    if insp.has_table("painel_config"):
        op.execute(
            """
            INSERT INTO redes (
                id, nome, ativa,
                periodo_inicio, periodo_fim,
                data_assinatura_termo_outorga, data_ata_primeira_reuniao,
                numero_processo_capes, resultado_final_colocacao,
                resultado_final_data, resultado_final_sei,
                resultado_final_arquivo_id, tecnico_capes_nome,
                tecnico_capes_email, nota_merito, parecer_merito_arquivo_id
            )
            SELECT
                pc.rede_id,
                COALESCE(NULLIF(pc.rede_nome, ''), pc.rede_id),
                TRUE,
                pc.periodo_inicio, pc.periodo_fim,
                pc.data_assinatura_termo_outorga, pc.data_ata_primeira_reuniao,
                pc.numero_processo_capes, pc.resultado_final_colocacao,
                pc.resultado_final_data, pc.resultado_final_sei,
                pc.resultado_final_arquivo_id, pc.tecnico_capes_nome,
                pc.tecnico_capes_email, pc.nota_merito, pc.parecer_merito_arquivo_id
            FROM painel_config pc
            ON CONFLICT (id) DO UPDATE SET
                nome = COALESCE(NULLIF(redes.nome, ''), EXCLUDED.nome),
                periodo_inicio = COALESCE(EXCLUDED.periodo_inicio, redes.periodo_inicio),
                periodo_fim = COALESCE(EXCLUDED.periodo_fim, redes.periodo_fim),
                data_assinatura_termo_outorga = COALESCE(
                    EXCLUDED.data_assinatura_termo_outorga, redes.data_assinatura_termo_outorga
                ),
                data_ata_primeira_reuniao = COALESCE(
                    EXCLUDED.data_ata_primeira_reuniao, redes.data_ata_primeira_reuniao
                ),
                numero_processo_capes = COALESCE(
                    EXCLUDED.numero_processo_capes, redes.numero_processo_capes
                ),
                resultado_final_colocacao = COALESCE(
                    EXCLUDED.resultado_final_colocacao, redes.resultado_final_colocacao
                ),
                resultado_final_data = COALESCE(
                    EXCLUDED.resultado_final_data, redes.resultado_final_data
                ),
                resultado_final_sei = COALESCE(
                    EXCLUDED.resultado_final_sei, redes.resultado_final_sei
                ),
                resultado_final_arquivo_id = COALESCE(
                    EXCLUDED.resultado_final_arquivo_id, redes.resultado_final_arquivo_id
                ),
                tecnico_capes_nome = COALESCE(
                    EXCLUDED.tecnico_capes_nome, redes.tecnico_capes_nome
                ),
                tecnico_capes_email = COALESCE(
                    EXCLUDED.tecnico_capes_email, redes.tecnico_capes_email
                ),
                nota_merito = COALESCE(EXCLUDED.nota_merito, redes.nota_merito),
                parecer_merito_arquivo_id = COALESCE(
                    EXCLUDED.parecer_merito_arquivo_id, redes.parecer_merito_arquivo_id
                );
            """
        )

    # 4. Check constraints e FKs de arquivos em `redes`
    op.execute(
        """
        ALTER TABLE redes DROP CONSTRAINT IF EXISTS ck_redes_nota_merito;
        ALTER TABLE redes ADD CONSTRAINT ck_redes_nota_merito
            CHECK (nota_merito IS NULL OR (nota_merito >= 0 AND nota_merito <= 100));

        ALTER TABLE redes DROP CONSTRAINT IF EXISTS ck_redes_vigencia;
        ALTER TABLE redes ADD CONSTRAINT ck_redes_vigencia
            CHECK (periodo_inicio IS NULL OR periodo_fim IS NULL OR periodo_fim > periodo_inicio);

        ALTER TABLE redes DROP CONSTRAINT IF EXISTS fk_redes_resultado_final_arquivo;
        ALTER TABLE redes ADD CONSTRAINT fk_redes_resultado_final_arquivo
            FOREIGN KEY (resultado_final_arquivo_id) REFERENCES arquivos(id) ON DELETE SET NULL;

        ALTER TABLE redes DROP CONSTRAINT IF EXISTS fk_redes_parecer_merito;
        ALTER TABLE redes ADD CONSTRAINT fk_redes_parecer_merito
            FOREIGN KEY (parecer_merito_arquivo_id) REFERENCES arquivos(id) ON DELETE SET NULL;
        """
    )

    # 5. Redirecionar TODAS as Foreign Keys que apontavam para painel_config(rede_id) -> redes(id)
    op.execute(
        """
        DO $$
        DECLARE
            r RECORD;
            del_sql TEXT;
            upd_sql TEXT;
        BEGIN
            IF to_regclass('public.painel_config') IS NULL THEN
                RETURN;
            END IF;

            FOR r IN
                SELECT
                    con.conname,
                    cls.relname AS tbl_name,
                    con.confdeltype,
                    con.confupdtype
                FROM pg_constraint con
                JOIN pg_class cls ON cls.oid = con.conrelid
                JOIN pg_namespace nsp ON nsp.oid = cls.relnamespace
                WHERE con.contype = 'f'
                  AND nsp.nspname = 'public'
                  AND con.confrelid = 'painel_config'::regclass
                  AND cls.relname <> 'painel_config'
            LOOP
                del_sql := CASE r.confdeltype
                    WHEN 'c' THEN ' ON DELETE CASCADE'
                    WHEN 'n' THEN ' ON DELETE SET NULL'
                    WHEN 'r' THEN ' ON DELETE RESTRICT'
                    WHEN 'd' THEN ' ON DELETE SET DEFAULT'
                    ELSE ''
                END;
                upd_sql := CASE r.confupdtype
                    WHEN 'c' THEN ' ON UPDATE CASCADE'
                    WHEN 'n' THEN ' ON UPDATE SET NULL'
                    WHEN 'r' THEN ' ON UPDATE RESTRICT'
                    WHEN 'd' THEN ' ON UPDATE SET DEFAULT'
                    ELSE ''
                END;

                EXECUTE format('ALTER TABLE %I DROP CONSTRAINT %I', r.tbl_name, r.conname);
                EXECUTE format(
                    'ALTER TABLE %I ADD CONSTRAINT %I FOREIGN KEY (rede_id) REFERENCES redes(id)%s%s',
                    r.tbl_name, r.conname, upd_sql, del_sql
                );
            END LOOP;
        END $$;
        """
    )

    # 6. Atualizar função de trigger que lia `painel_config`
    op.execute(
        """
        CREATE OR REPLACE FUNCTION public.fn_bolsas_duracao_acumulada_e_vigencia()
        RETURNS trigger
        LANGUAGE plpgsql
        AS $function$
        DECLARE
            v_acumulada NUMERIC(5, 1);
            v_periodo_fim DATE;
        BEGIN
            IF NEW.bolsa_origem_id IS NOT NULL THEN
                WITH RECURSIVE cadeia AS (
                    SELECT id, bolsa_origem_id, COALESCE(duracao_meses, 0)::NUMERIC AS meses, ARRAY[id] AS path
                    FROM bolsas_mobilidade
                    WHERE id = NEW.bolsa_origem_id
                    UNION ALL
                    SELECT b.id, b.bolsa_origem_id, COALESCE(b.duracao_meses, 0)::NUMERIC, c.path || b.id
                    FROM bolsas_mobilidade b
                    JOIN cadeia c ON b.id = c.bolsa_origem_id
                    WHERE NOT (b.id = ANY(c.path))
                )
                SELECT COALESCE(SUM(meses), 0) INTO v_acumulada FROM cadeia;
                NEW.duracao_acumulada_meses := ROUND(v_acumulada + COALESCE(NEW.duracao_meses, 0), 1);
            ELSIF NEW.duracao_meses IS NOT NULL THEN
                NEW.duracao_acumulada_meses := ROUND(NEW.duracao_meses::NUMERIC, 1);
            END IF;

            IF NEW.data_fim IS NOT NULL THEN
                SELECT periodo_fim INTO v_periodo_fim
                FROM redes
                WHERE id = NEW.rede_id
                LIMIT 1;

                IF v_periodo_fim IS NOT NULL AND NEW.data_fim > v_periodo_fim THEN
                    RAISE EXCEPTION 'Data final da bolsa (%) ultrapassa a vigência da Rede (%)',
                        NEW.data_fim, v_periodo_fim
                        USING ERRCODE = '23514';
                END IF;
            END IF;

            RETURN NEW;
        END;
        $function$;
        """
    )

    # 7. Atualizar view_membros_usuarios para ler colunas tipadas em vez de redes.config
    op.execute(
        """
        CREATE OR REPLACE VIEW public.view_membros_usuarios AS
        SELECT u.id AS usuario_id,
            u.email,
            u.nome,
            u.foto,
            u.plataforma,
            m.rede_id,
            r.nome AS rede_nome,
            m.papel,
            m.ativo,
            m.ies_origem,
            m.tema_id,
            m.projeto_id,
            r.ies_coordenadora::text AS ies_coordenadora,
            to_char(r.contrato_fim, 'YYYY-MM-DD') AS contrato_fim
        FROM usuarios u
        LEFT JOIN membros_rede m ON m.email::text = lower(u.email::text)
        LEFT JOIN redes r ON r.id::text = m.rede_id::text;
        """
    )

    # 8. Remover `painel_config` e `redes.config` JSONB
    op.execute(
        """
        DROP TABLE IF EXISTS painel_config;
        ALTER TABLE redes DROP COLUMN IF EXISTS config;
        """
    )


def downgrade() -> None:
    op.execute(
        """
        ALTER TABLE redes ADD COLUMN IF NOT EXISTS config JSONB DEFAULT '{}'::jsonb;
        UPDATE redes
        SET config = jsonb_strip_nulls(
            jsonb_build_object(
                'sigla', sigla,
                'descricao', descricao,
                'ies_coordenadora', ies_coordenadora,
                'plano', plano,
                'modulos', CASE WHEN modulos IS NOT NULL THEN to_jsonb(modulos) ELSE NULL END,
                'contrato_fim', to_char(contrato_fim, 'YYYY-MM-DD'),
                'vigencia', CASE
                    WHEN periodo_inicio IS NOT NULL OR periodo_fim IS NOT NULL THEN
                        jsonb_strip_nulls(
                            jsonb_build_object(
                                'inicio', to_char(periodo_inicio, 'YYYY-MM-DD'),
                                'fim', to_char(periodo_fim, 'YYYY-MM-DD')
                            )
                        )
                    ELSE NULL
                END
            )
        );

        CREATE TABLE IF NOT EXISTS painel_config (
            rede_id VARCHAR(64) PRIMARY KEY REFERENCES redes(id) ON DELETE RESTRICT,
            periodo_inicio DATE,
            periodo_fim DATE,
            atualizado_em DATE,
            rede_nome VARCHAR(255),
            data_assinatura_termo_outorga DATE,
            data_ata_primeira_reuniao DATE,
            numero_processo_capes VARCHAR(32),
            resultado_final_colocacao INTEGER,
            resultado_final_data DATE,
            resultado_final_sei VARCHAR(32),
            resultado_final_arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
            tecnico_capes_nome VARCHAR(255),
            tecnico_capes_email VARCHAR(255),
            nota_merito NUMERIC(5, 2),
            parecer_merito_arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL
        );

        INSERT INTO painel_config (
            rede_id, rede_nome, periodo_inicio, periodo_fim, atualizado_em,
            data_assinatura_termo_outorga, data_ata_primeira_reuniao,
            numero_processo_capes, resultado_final_colocacao,
            resultado_final_data, resultado_final_sei,
            resultado_final_arquivo_id, tecnico_capes_nome,
            tecnico_capes_email, nota_merito, parecer_merito_arquivo_id
        )
        SELECT
            id, nome, periodo_inicio, periodo_fim, atualizado_em::date,
            data_assinatura_termo_outorga, data_ata_primeira_reuniao,
            numero_processo_capes, resultado_final_colocacao,
            resultado_final_data, resultado_final_sei,
            resultado_final_arquivo_id, tecnico_capes_nome,
            tecnico_capes_email, nota_merito, parecer_merito_arquivo_id
        FROM redes
        ON CONFLICT (rede_id) DO NOTHING;

        CREATE OR REPLACE VIEW public.view_membros_usuarios AS
        SELECT u.id AS usuario_id,
            u.email,
            u.nome,
            u.foto,
            u.plataforma,
            m.rede_id,
            r.nome AS rede_nome,
            m.papel,
            m.ativo,
            m.ies_origem,
            m.tema_id,
            m.projeto_id,
            r.config ->> 'ies_coordenadora'::text AS ies_coordenadora,
            r.config ->> 'contrato_fim'::text AS contrato_fim
        FROM usuarios u
        LEFT JOIN membros_rede m ON m.email::text = lower(u.email::text)
        LEFT JOIN redes r ON r.id::text = m.rede_id::text;
        """
    )
