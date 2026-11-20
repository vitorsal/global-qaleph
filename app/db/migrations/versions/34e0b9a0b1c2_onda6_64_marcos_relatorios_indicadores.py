"""onda6_64_marcos_relatorios_indicadores

Onda 2 (M4): Ampliação de marcos_governanca + projeto_id, solicitacoes_capes,
evento_impeditivo em projeto, documentos.bolsa_id + trigger de prazos,
bolsa_anexos, colunas dedicadas em relatorios_prestacao_contas,
plano_acao_pei.ano_referencia, CHECK de crédito CAPES na execução,
dimensao_indicador.ano_referencia, migração de dimensao_baseline para
dimensao_baseline_item e POLO_DESENVOLVIMENTO em parceiros_nao_academicos.

Revision ID: 34e0b9a0b1c2
Revises: 33d9a8f9a0b1
Create Date: 2026-11-20 19:35:00.000000
"""

from collections.abc import Sequence

from alembic import op

revision: str = "34e0b9a0b1c2"
down_revision: str | Sequence[str] | None = "33d9a8f9a0b1"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # 1. marcos_governanca (MET-03, MET-04, MET-05, MET-06)
    op.execute(
        """
        ALTER TABLE marcos_governanca
            ADD COLUMN IF NOT EXISTS projeto_id VARCHAR REFERENCES projeto(id) ON DELETE SET NULL;

        ALTER TABLE marcos_governanca DROP CONSTRAINT IF EXISTS ck_marcos_governanca_tipo;
        ALTER TABLE marcos_governanca ADD CONSTRAINT ck_marcos_governanca_tipo CHECK (
            tipo_marco IN (
                'ATA_INICIAL_60_DIAS',
                'RELATORIO_ANO_1',
                'AVALIACAO_INTERMEDIARIA_ANO_2',
                'RELATORIO_ANO_3',
                'AVALIACAO_FINAL_ANO_5',
                'INDICADORES_EVOLUCAO',
                'PRESTACAO_CONTAS_ANUAL',
                'PRESTACAO_CONTAS_FINAL',
                'RELATORIO_FINAL_PROJETO_30_DIAS',
                'RELATORIO_PARCIAL_PROJETO',
                'DESISTENCIA_30_DIAS'
            )
        ) NOT VALID;
        """
    )

    # 2. solicitacoes_capes (MET-07, MET-09)
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS solicitacoes_capes (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id VARCHAR NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            projeto_id VARCHAR REFERENCES projeto(id) ON DELETE SET NULL,
            bolsa_id UUID REFERENCES bolsas_mobilidade(id) ON DELETE SET NULL,
            tipo VARCHAR(64) NOT NULL DEFAULT 'informacoes_adicionais',
            descricao TEXT,
            data_solicitacao DATE NOT NULL,
            prazo DATE NOT NULL,
            data_resposta DATE,
            status VARCHAR(32) NOT NULL DEFAULT 'pendente',
            arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
            criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS ix_solicitacoes_capes_rede_id
            ON solicitacoes_capes (rede_id);
        """
    )

    # 3. projeto: evento impeditivo (MET-08)
    op.execute(
        """
        ALTER TABLE projeto
            ADD COLUMN IF NOT EXISTS evento_impeditivo_data DATE,
            ADD COLUMN IF NOT EXISTS evento_impeditivo_tipo VARCHAR(64),
            ADD COLUMN IF NOT EXISTS data_comunicacao_capes DATE;
        """
    )

    # 4. documentos.bolsa_id + trigger de prazo por etapa (MET-10)
    op.execute(
        """
        ALTER TABLE documentos
            ADD COLUMN IF NOT EXISTS bolsa_id UUID REFERENCES bolsas_mobilidade(id) ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS ix_documentos_bolsa_id
            ON documentos (bolsa_id);

        CREATE OR REPLACE FUNCTION fn_documentos_prazo_por_etapa()
        RETURNS TRIGGER AS $$
        DECLARE
            v_inicio DATE;
            v_fim DATE;
        BEGIN
            IF NEW.bolsa_id IS NOT NULL AND NEW.prazo IS NULL THEN
                SELECT data_inicio, data_fim INTO v_inicio, v_fim
                FROM bolsas_mobilidade
                WHERE id = NEW.bolsa_id;

                IF NEW.tipo = 'apolice_seguro' AND v_inicio IS NOT NULL THEN
                    NEW.prazo := v_inicio + 30;
                ELSIF (NEW.tipo = 'comprovante_chegada' OR NEW.etapa = 'chegada') AND v_inicio IS NOT NULL THEN
                    NEW.prazo := v_inicio + 30;
                ELSIF (NEW.tipo = 'comprovante_retorno' OR NEW.etapa = 'retorno') AND v_fim IS NOT NULL THEN
                    NEW.prazo := v_fim + 60;
                END IF;
            END IF;
            RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;

        DROP TRIGGER IF EXISTS trg_documentos_prazo_por_etapa ON documentos;
        CREATE TRIGGER trg_documentos_prazo_por_etapa
            BEFORE INSERT OR UPDATE ON documentos
            FOR EACH ROW
            EXECUTE FUNCTION fn_documentos_prazo_por_etapa();
        """
    )

    # 5. bolsa_anexos (DSC-14, DSC-15)
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS bolsa_anexos (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            bolsa_id UUID REFERENCES bolsas_mobilidade(id) ON DELETE CASCADE,
            missao_id UUID REFERENCES missoes_trabalho(id) ON DELETE CASCADE,
            tipo_documento VARCHAR(64) NOT NULL,
            arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
            observacao TEXT,
            criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            CONSTRAINT ck_bolsa_anexos_vinculo CHECK (
                bolsa_id IS NOT NULL OR missao_id IS NOT NULL
            )
        );
        CREATE INDEX IF NOT EXISTS ix_bolsa_anexos_bolsa_id
            ON bolsa_anexos (bolsa_id);
        CREATE INDEX IF NOT EXISTS ix_bolsa_anexos_missao_id
            ON bolsa_anexos (missao_id);
        """
    )

    # 6. relatorios_prestacao_contas: colunas dedicadas (DSC-16)
    op.execute(
        """
        ALTER TABLE relatorios_prestacao_contas
            ADD COLUMN IF NOT EXISTS data_envio DATE,
            ADD COLUMN IF NOT EXISTS protocolo_sei VARCHAR(64),
            ADD COLUMN IF NOT EXISTS percentual_metas_cumpridas NUMERIC(5, 2),
            ADD COLUMN IF NOT EXISTS justificativa_nao_execucao TEXT,
            ADD COLUMN IF NOT EXISTS parecer_capes TEXT,
            ADD COLUMN IF NOT EXISTS pendencias JSONB DEFAULT '[]'::jsonb;
        """
    )

    # 7. plano_acao_pei.ano_referencia (DIM-04)
    op.execute(
        """
        ALTER TABLE plano_acao_pei
            ADD COLUMN IF NOT EXISTS ano_referencia INTEGER;
        CREATE UNIQUE INDEX IF NOT EXISTS uq_plano_acao_pei_rede_ies_ano
            ON plano_acao_pei (rede_id, ies, ano_referencia)
            WHERE ano_referencia IS NOT NULL;
        """
    )

    # 8. producoes_intelectuais: crédito CAPES obrigatório na execução (DIM-09)
    op.execute(
        """
        ALTER TABLE producoes_intelectuais
            ADD COLUMN IF NOT EXISTS texto_credito_capes TEXT;

        ALTER TABLE producoes_intelectuais DROP CONSTRAINT IF EXISTS ck_producoes_credito_capes_execucao;
        ALTER TABLE producoes_intelectuais ADD CONSTRAINT ck_producoes_credito_capes_execucao CHECK (
            fase_projeto <> 'EXECUCAO_VIGENCIA' OR possui_credito_capes = TRUE
        ) NOT VALID;
        """
    )

    # 9. dimensao_indicador.ano_referencia (DIM-11)
    op.execute(
        """
        ALTER TABLE dimensao_indicador
            ADD COLUMN IF NOT EXISTS ano_referencia INTEGER;

        ALTER TABLE dimensao_indicador DROP CONSTRAINT IF EXISTS ck_dimensao_indicador_ano_ref;
        ALTER TABLE dimensao_indicador ADD CONSTRAINT ck_dimensao_indicador_ano_ref CHECK (
            ano_referencia IS NULL OR ano_referencia BETWEEN 2017 AND 2031
        ) NOT VALID;
        """
    )

    # 10. Migração de dimensao_baseline para dimensao_baseline_item (DIM-12)
    op.execute(
        """
        INSERT INTO dimensao_baseline_item (rede_id, ies, dimensao, subdimensao_codigo, ano_referencia, valor, fonte)
        SELECT
            db.rede_id,
            db.ies,
            d.dim,
            'BASELINE_LEGADO',
            2024,
            db.vals[d.dim],
            'dimensao_baseline_legado'
        FROM dimensao_baseline db
        CROSS JOIN generate_series(1, 7) AS d(dim)
        WHERE db.vals IS NOT NULL AND db.vals[d.dim] IS NOT NULL
        ON CONFLICT (rede_id, ies, dimensao, subdimensao_codigo, ano_referencia) DO NOTHING;

        DROP VIEW IF EXISTS vw_analitico_dimensoes_ies;
        DROP VIEW IF EXISTS vw_analitico_assimetrias_regionais;
        DROP TABLE IF EXISTS dimensao_baseline;

        CREATE VIEW vw_analitico_dimensoes_ies AS
        SELECT
            di.rede_id,
            COALESCE(di.ies, 'REDE'::character varying) AS ies,
            di.dim,
            COUNT(*) AS total_indicadores,
            COUNT(*) FILTER (WHERE di.meta IS NOT NULL AND di.meta > 0::numeric) AS indicadores_com_meta,
            COUNT(*) FILTER (
                WHERE di.meta IS NOT NULL AND di.meta > 0::numeric
                  AND (COALESCE(di.valor, 0::numeric) / di.meta * 100.0) < 80.0
            ) AS indicadores_abaixo_80,
            ROUND(
                AVG(
                    CASE
                        WHEN di.meta IS NOT NULL AND di.meta > 0::numeric
                        THEN LEAST(COALESCE(di.valor, 0::numeric) / di.meta * 100.0, 100.0)
                        ELSE NULL::numeric
                    END
                ),
                2
            ) AS percentual_medio_atingimento,
            MAX(dbi.valor)::integer AS baseline_2017_2024
        FROM dimensao_indicador di
        LEFT JOIN dimensao_baseline_item dbi
            ON dbi.rede_id::text = di.rede_id::text
           AND dbi.ies::text = di.ies::text
           AND dbi.dimensao = di.dim
           AND dbi.subdimensao_codigo = 'BASELINE_LEGADO'
        GROUP BY di.rede_id, COALESCE(di.ies, 'REDE'::character varying), di.dim;

        CREATE VIEW vw_analitico_assimetrias_regionais AS
        SELECT
            d.rede_id,
            d.ies,
            d.papel,
            CASE
                WHEN d.uf::text = ANY (ARRAY['GO','MT','MS','DF']::text[]) THEN 'Centro-Oeste'::text
                WHEN d.uf::text = ANY (ARRAY['CE','BA','PE','MA','PB','RN','AL','SE','PI']::text[]) THEN 'Nordeste'::text
                WHEN d.uf::text = ANY (ARRAY['SP','RJ','MG','ES']::text[]) THEN 'Sudeste'::text
                WHEN d.uf::text = ANY (ARRAY['RS','SC','PR']::text[]) THEN 'Sul'::text
                WHEN d.uf::text = ANY (ARRAY['AM','PA','AC','RO','RR','AP','TO']::text[]) THEN 'Norte'::text
                ELSE NULL::text
            END AS regiao,
            d.uf,
            COALESCE(bl.media_baseline, 0::numeric) AS media_baseline_2017_2024,
            COALESCE(prod.total_producoes, 0::bigint) AS total_producoes,
            COALESCE(bol.total_bolsas, 0::bigint) AS total_bolsas_mobilidade,
            COALESCE(ac.total_acordos, 0::bigint) AS total_acordos,
            COALESCE(ind.media_atingimento, 0::numeric) AS media_atingimento_metas,
            ROUND(COALESCE(ind.media_atingimento, 0::numeric) - COALESCE(bl.media_baseline, 0::numeric), 2) AS delta_evolucao_baseline
        FROM diagnostico_ies d
        LEFT JOIN (
            SELECT
                rede_id,
                ies,
                ROUND((SUM(COALESCE(valor, 0)) / 7.0)::numeric, 2) AS media_baseline
            FROM dimensao_baseline_item
            WHERE subdimensao_codigo = 'BASELINE_LEGADO'
            GROUP BY rede_id, ies
        ) bl ON bl.rede_id::text = d.rede_id::text AND bl.ies::text = d.ies::text
        LEFT JOIN (
            SELECT rede_id, instituicao_id, COUNT(*) AS total_producoes
            FROM producoes_intelectuais
            GROUP BY rede_id, instituicao_id
        ) prod ON prod.rede_id::text = d.rede_id::text AND prod.instituicao_id::text = d.ies::text
        LEFT JOIN (
            SELECT rede_id, instituicao_id, COUNT(*) AS total_bolsas
            FROM bolsas_mobilidade
            GROUP BY rede_id, instituicao_id
        ) bol ON bol.rede_id::text = d.rede_id::text AND bol.instituicao_id::text = d.ies::text
        LEFT JOIN (
            SELECT rede_id, instituicao_id, COUNT(*) AS total_acordos
            FROM acordos_cooperacao
            GROUP BY rede_id, instituicao_id
        ) ac ON ac.rede_id::text = d.rede_id::text AND ac.instituicao_id::text = d.ies::text
        LEFT JOIN (
            SELECT
                rede_id,
                ies,
                ROUND(
                    AVG(
                        CASE
                            WHEN meta IS NOT NULL AND meta > 0::numeric
                            THEN LEAST(COALESCE(valor, 0::numeric) / meta * 100.0, 100.0)
                            ELSE NULL::numeric
                        END
                    ),
                    2
                ) AS media_atingimento
            FROM dimensao_indicador
            WHERE ies IS NOT NULL
            GROUP BY rede_id, ies
        ) ind ON ind.rede_id::text = d.rede_id::text AND ind.ies::text = d.ies::text;
        """
    )

    # 11. parceiros_nao_academicos: POLO_DESENVOLVIMENTO (DIM-13)
    op.execute(
        """
        ALTER TABLE parceiros_nao_academicos DROP CONSTRAINT IF EXISTS ck_parceiros_tipo;
        ALTER TABLE parceiros_nao_academicos ADD CONSTRAINT ck_parceiros_tipo CHECK (
            tipo_entidade IN (
                'EMPRESA',
                'GOVERNO',
                'TERCEIRO_SETOR',
                'SOCIEDADE_CIVIL',
                'POLO_INOVACAO',
                'POLO_DESENVOLVIMENTO',
                'INSTITUICAO_CULTURAL'
            )
        ) NOT VALID;
        """
    )


def downgrade() -> None:
    op.execute(
        """
        ALTER TABLE parceiros_nao_academicos DROP CONSTRAINT IF EXISTS ck_parceiros_tipo;
        ALTER TABLE parceiros_nao_academicos ADD CONSTRAINT ck_parceiros_tipo CHECK (
            tipo_entidade IN (
                'EMPRESA', 'GOVERNO', 'TERCEIRO_SETOR', 'SOCIEDADE_CIVIL', 'POLO_INOVACAO', 'INSTITUICAO_CULTURAL'
            )
        ) NOT VALID;
        """
    )
    op.execute(
        """
        DROP VIEW IF EXISTS vw_analitico_dimensoes_ies;
        DROP VIEW IF EXISTS vw_analitico_assimetrias_regionais;

        CREATE TABLE IF NOT EXISTS dimensao_baseline (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id VARCHAR NOT NULL REFERENCES painel_config(rede_id),
            ies VARCHAR NOT NULL,
            label VARCHAR,
            vals INTEGER[],
            ordem INTEGER
        );
        CREATE INDEX IF NOT EXISTS idx_dimensao_baseline_rede ON dimensao_baseline (rede_id, ies);

        CREATE VIEW vw_analitico_dimensoes_ies AS
        SELECT
            di.rede_id,
            COALESCE(di.ies, 'REDE'::character varying) AS ies,
            di.dim,
            COUNT(*) AS total_indicadores,
            COUNT(*) FILTER (WHERE di.meta IS NOT NULL AND di.meta > 0::numeric) AS indicadores_com_meta,
            COUNT(*) FILTER (
                WHERE di.meta IS NOT NULL AND di.meta > 0::numeric
                  AND (COALESCE(di.valor, 0::numeric) / di.meta * 100.0) < 80.0
            ) AS indicadores_abaixo_80,
            ROUND(
                AVG(
                    CASE
                        WHEN di.meta IS NOT NULL AND di.meta > 0::numeric
                        THEN LEAST(COALESCE(di.valor, 0::numeric) / di.meta * 100.0, 100.0)
                        ELSE NULL::numeric
                    END
                ),
                2
            ) AS percentual_medio_atingimento,
            MAX(db.vals[di.dim]) AS baseline_2017_2024
        FROM dimensao_indicador di
        LEFT JOIN dimensao_baseline db ON db.rede_id::text = di.rede_id::text AND db.ies::text = di.ies::text
        GROUP BY di.rede_id, COALESCE(di.ies, 'REDE'::character varying), di.dim;

        CREATE VIEW vw_analitico_assimetrias_regionais AS
        SELECT
            d.rede_id,
            d.ies,
            d.papel,
            CASE
                WHEN d.uf::text = ANY (ARRAY['GO','MT','MS','DF']::text[]) THEN 'Centro-Oeste'::text
                WHEN d.uf::text = ANY (ARRAY['CE','BA','PE','MA','PB','RN','AL','SE','PI']::text[]) THEN 'Nordeste'::text
                WHEN d.uf::text = ANY (ARRAY['SP','RJ','MG','ES']::text[]) THEN 'Sudeste'::text
                WHEN d.uf::text = ANY (ARRAY['RS','SC','PR']::text[]) THEN 'Sul'::text
                WHEN d.uf::text = ANY (ARRAY['AM','PA','AC','RO','RR','AP','TO']::text[]) THEN 'Norte'::text
                ELSE NULL::text
            END AS regiao,
            d.uf,
            COALESCE(bl.media_baseline, 0::numeric) AS media_baseline_2017_2024,
            COALESCE(prod.total_producoes, 0::bigint) AS total_producoes,
            COALESCE(bol.total_bolsas, 0::bigint) AS total_bolsas_mobilidade,
            COALESCE(ac.total_acordos, 0::bigint) AS total_acordos,
            COALESCE(ind.media_atingimento, 0::numeric) AS media_atingimento_metas,
            ROUND(COALESCE(ind.media_atingimento, 0::numeric) - COALESCE(bl.media_baseline, 0::numeric), 2) AS delta_evolucao_baseline
        FROM diagnostico_ies d
        LEFT JOIN (
            SELECT
                rede_id,
                ies,
                ROUND(
                    ((COALESCE(vals[1], 0) + COALESCE(vals[2], 0) + COALESCE(vals[3], 0) +
                      COALESCE(vals[4], 0) + COALESCE(vals[5], 0) + COALESCE(vals[6], 0) +
                      COALESCE(vals[7], 0)) / 7.0)::numeric,
                    2
                ) AS media_baseline
            FROM dimensao_baseline
        ) bl ON bl.rede_id::text = d.rede_id::text AND bl.ies::text = d.ies::text
        LEFT JOIN (
            SELECT rede_id, instituicao_id, COUNT(*) AS total_producoes
            FROM producoes_intelectuais
            GROUP BY rede_id, instituicao_id
        ) prod ON prod.rede_id::text = d.rede_id::text AND prod.instituicao_id::text = d.ies::text
        LEFT JOIN (
            SELECT rede_id, instituicao_id, COUNT(*) AS total_bolsas
            FROM bolsas_mobilidade
            GROUP BY rede_id, instituicao_id
        ) bol ON bol.rede_id::text = d.rede_id::text AND bol.instituicao_id::text = d.ies::text
        LEFT JOIN (
            SELECT rede_id, instituicao_id, COUNT(*) AS total_acordos
            FROM acordos_cooperacao
            GROUP BY rede_id, instituicao_id
        ) ac ON ac.rede_id::text = d.rede_id::text AND ac.instituicao_id::text = d.ies::text
        LEFT JOIN (
            SELECT
                rede_id,
                ies,
                ROUND(
                    AVG(
                        CASE
                            WHEN meta IS NOT NULL AND meta > 0::numeric
                            THEN LEAST(COALESCE(valor, 0::numeric) / meta * 100.0, 100.0)
                            ELSE NULL::numeric
                        END
                    ),
                    2
                ) AS media_atingimento
            FROM dimensao_indicador
            WHERE ies IS NOT NULL
            GROUP BY rede_id, ies
        ) ind ON ind.rede_id::text = d.rede_id::text AND ind.ies::text = d.ies::text;
        """
    )
    op.execute(
        """
        ALTER TABLE dimensao_indicador DROP CONSTRAINT IF EXISTS ck_dimensao_indicador_ano_ref;
        ALTER TABLE dimensao_indicador DROP COLUMN IF EXISTS ano_referencia;
        """
    )
    op.execute(
        """
        ALTER TABLE producoes_intelectuais DROP CONSTRAINT IF EXISTS ck_producoes_credito_capes_execucao;
        ALTER TABLE producoes_intelectuais DROP COLUMN IF EXISTS texto_credito_capes;
        """
    )
    op.execute(
        """
        DROP INDEX IF EXISTS uq_plano_acao_pei_rede_ies_ano;
        ALTER TABLE plano_acao_pei DROP COLUMN IF EXISTS ano_referencia;
        """
    )
    op.execute(
        """
        ALTER TABLE relatorios_prestacao_contas
            DROP COLUMN IF EXISTS pendencias,
            DROP COLUMN IF EXISTS parecer_capes,
            DROP COLUMN IF EXISTS justificativa_nao_execucao,
            DROP COLUMN IF EXISTS percentual_metas_cumpridas,
            DROP COLUMN IF EXISTS protocolo_sei,
            DROP COLUMN IF EXISTS data_envio;
        """
    )
    op.execute("DROP TABLE IF EXISTS bolsa_anexos;")
    op.execute(
        """
        DROP TRIGGER IF EXISTS trg_documentos_prazo_por_etapa ON documentos;
        DROP FUNCTION IF EXISTS fn_documentos_prazo_por_etapa();
        DROP INDEX IF EXISTS ix_documentos_bolsa_id;
        ALTER TABLE documentos DROP COLUMN IF EXISTS bolsa_id;
        """
    )
    op.execute(
        """
        ALTER TABLE projeto
            DROP COLUMN IF EXISTS data_comunicacao_capes,
            DROP COLUMN IF EXISTS evento_impeditivo_tipo,
            DROP COLUMN IF EXISTS evento_impeditivo_data;
        """
    )
    op.execute("DROP TABLE IF EXISTS solicitacoes_capes;")
    op.execute(
        """
        ALTER TABLE marcos_governanca DROP CONSTRAINT IF EXISTS ck_marcos_governanca_tipo;
        ALTER TABLE marcos_governanca ADD CONSTRAINT ck_marcos_governanca_tipo CHECK (
            tipo_marco IN (
                'ATA_INICIAL_60_DIAS', 'RELATORIO_ANO_1', 'AVALIACAO_INTERMEDIARIA_ANO_2',
                'RELATORIO_ANO_3', 'AVALIACAO_FINAL_ANO_5', 'INDICADORES_EVOLUCAO'
            )
        ) NOT VALID;
        ALTER TABLE marcos_governanca DROP COLUMN IF EXISTS projeto_id;
        """
    )
