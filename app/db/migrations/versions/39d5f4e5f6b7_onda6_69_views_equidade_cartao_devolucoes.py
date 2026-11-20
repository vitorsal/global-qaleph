"""onda6_69_views_equidade_cartao_devolucoes

Onda 2 (M9): Views analíticas e de controle normativo (vw_uso_cartao_dia_mes,
vw_equidade_ppg_ies, vw_cumprimento_metas_ies), ampliação de
vw_cobertura_beneficiarios_ies e sincronização automática de orcamento.devolvido
a partir de devolucoes.

Revision ID: 39d5f4e5f6b7
Revises: 38c4f3d4e5a6
Create Date: 2026-11-20 20:05:00.000000
"""

from collections.abc import Sequence

from alembic import op

revision: str = "39d5f4e5f6b7"
down_revision: str | Sequence[str] | None = "38c4f3d4e5a6"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # 1. FIN-05: View de limites agregados do cartão BB Pesquisa / CAPES
    op.execute(
        """
        CREATE OR REPLACE VIEW vw_uso_cartao_dia_mes AS
        WITH base AS (
            SELECT
                d.rede_id,
                d.repasse_id,
                d.data_despesa,
                DATE_TRUNC('month', d.data_despesa)::date AS mes_referencia,
                COUNT(*) FILTER (
                    WHERE d.meio_pagamento_auxpe IN ('SAQUE_TAA_BB', 'SAQUE_VISA_PLUS_EXTERIOR')
                ) AS qtd_saques_dia,
                COALESCE(SUM(d.valor) FILTER (
                    WHERE d.meio_pagamento_auxpe IN ('SAQUE_TAA_BB', 'SAQUE_VISA_PLUS_EXTERIOR')
                ), 0)::numeric(15, 2) AS valor_saques_dia,
                COALESCE(SUM(d.valor) FILTER (
                    WHERE d.meio_pagamento_auxpe IN ('BOLETO_GRU_TAA', 'BOLETO_GRU_CAIXA')
                ), 0)::numeric(15, 2) AS valor_boletos_dia,
                COALESCE(SUM(d.valor) FILTER (
                    WHERE d.meio_pagamento_auxpe = 'TED_TAA_BB'
                ), 0)::numeric(15, 2) AS valor_ted_dia
            FROM despesas d
            WHERE d.repasse_id IS NOT NULL
              AND d.data_despesa IS NOT NULL
              AND COALESCE(d.tipo_despesa, 'custeio') <> 'devolucao'
            GROUP BY d.rede_id, d.repasse_id, d.data_despesa
        )
        SELECT
            b.rede_id,
            b.repasse_id,
            b.data_despesa,
            b.mes_referencia,
            b.qtd_saques_dia,
            b.valor_saques_dia,
            b.valor_boletos_dia,
            b.valor_ted_dia,
            SUM(b.valor_saques_dia) OVER (
                PARTITION BY b.rede_id, b.repasse_id, b.mes_referencia
            )::numeric(15, 2) AS valor_saques_mes,
            SUM(b.valor_boletos_dia) OVER (
                PARTITION BY b.rede_id, b.repasse_id, b.mes_referencia
            )::numeric(15, 2) AS valor_boletos_mes,
            (b.qtd_saques_dia > 5) AS excede_limite_saques_dia,
            (SUM(b.valor_saques_dia) OVER (
                PARTITION BY b.rede_id, b.repasse_id, b.mes_referencia
            ) > 40000) AS excede_limite_saques_mes,
            (b.valor_boletos_dia > 20000) AS excede_limite_boletos_dia,
            (SUM(b.valor_boletos_dia) OVER (
                PARTITION BY b.rede_id, b.repasse_id, b.mes_referencia
            ) > 120000) AS excede_limite_boletos_mes,
            (b.valor_ted_dia > 20000) AS excede_limite_ted_dia
        FROM base b;
        """
    )

    # 2. MET-13: View de equidade ponderada por PPGs por IES
    op.execute(
        """
        CREATE OR REPLACE VIEW vw_equidade_ppg_ies AS
        SELECT
            d.rede_id,
            d.ies,
            d.papel,
            COALESCE(ppg.qtd_ppgs, 0) AS qtd_ppgs,
            COALESCE(orc.aprovado, 0)::numeric(15, 2) AS orcamento_aprovado,
            COALESCE(orc.executado, 0)::numeric(15, 2) AS orcamento_executado,
            CASE
                WHEN COALESCE(ppg.qtd_ppgs, 0) > 0
                THEN ROUND((COALESCE(orc.aprovado, 0) / ppg.qtd_ppgs)::numeric, 2)
                ELSE 0::numeric(15, 2)
            END AS aprovado_por_ppg,
            CASE
                WHEN COALESCE(ppg.qtd_ppgs, 0) > 0
                THEN ROUND((COALESCE(orc.executado, 0) / ppg.qtd_ppgs)::numeric, 2)
                ELSE 0::numeric(15, 2)
            END AS executado_por_ppg
        FROM diagnostico_ies d
        LEFT JOIN (
            SELECT rede_id, ies, COUNT(*) AS qtd_ppgs
            FROM ppg_rede
            GROUP BY rede_id, ies
        ) ppg ON ppg.rede_id = d.rede_id AND ppg.ies = d.ies
        LEFT JOIN (
            SELECT
                rede_id,
                instituicao_id,
                SUM(COALESCE(aprovado, 0)) AS aprovado,
                SUM(COALESCE(executado, 0)) AS executado
            FROM orcamento
            WHERE instituicao_id IS NOT NULL
            GROUP BY rede_id, instituicao_id
        ) orc ON orc.rede_id = d.rede_id AND orc.instituicao_id = d.ies;
        """
    )

    # 3. M9: View de cumprimento de metas por IES (regra >= 80%)
    op.execute(
        """
        CREATE OR REPLACE VIEW vw_cumprimento_metas_ies AS
        SELECT
            di.rede_id,
            COALESCE(di.ies, 'REDE'::character varying) AS ies,
            COUNT(*) AS total_indicadores,
            COUNT(*) FILTER (WHERE di.meta IS NOT NULL AND di.meta > 0) AS indicadores_com_meta,
            COUNT(*) FILTER (
                WHERE di.meta IS NOT NULL AND di.meta > 0
                  AND (COALESCE(di.valor, 0) / di.meta * 100.0) >= 80.0
            ) AS indicadores_atingidos_80,
            ROUND(
                COALESCE(
                    AVG(
                        CASE
                            WHEN di.meta IS NOT NULL AND di.meta > 0
                            THEN LEAST((COALESCE(di.valor, 0) / di.meta) * 100.0, 100.0)
                            ELSE NULL
                        END
                    ),
                    0
                )::numeric,
                2
            ) AS percentual_cumprimento,
            COALESCE(
                AVG(
                    CASE
                        WHEN di.meta IS NOT NULL AND di.meta > 0
                        THEN LEAST((COALESCE(di.valor, 0) / di.meta) * 100.0, 100.0)
                        ELSE NULL
                    END
                ),
                0
            ) >= 80.0 AS atende_regra_80
        FROM dimensao_indicador di
        GROUP BY di.rede_id, COALESCE(di.ies, 'REDE'::character varying);
        """
    )

    # 4. MET-14: Ampliar vw_cobertura_beneficiarios_ies (mantendo colunas originais na mesma ordem)
    op.execute(
        """
        CREATE OR REPLACE VIEW vw_cobertura_beneficiarios_ies AS
        SELECT
            sub.rede_id,
            sub.instituicao_id,
            sub.tema_id,
            COUNT(*) FILTER (WHERE sub.origem = 'bolsa') AS bolsas,
            COUNT(*) FILTER (WHERE sub.origem = 'missao') AS missoes,
            COUNT(DISTINCT sub.beneficiario_chave) FILTER (WHERE sub.beneficiario_chave IS NOT NULL) AS beneficiarios_distintos,
            COUNT(*) FILTER (WHERE sub.origem = 'bolsa' AND sub.tipo_fluxo = 'IN') AS bolsas_in,
            COUNT(*) FILTER (WHERE sub.origem = 'bolsa' AND sub.tipo_fluxo = 'OUT') AS bolsas_out,
            COUNT(*) FILTER (WHERE sub.origem = 'missao' AND sub.tipo_fluxo = 'IN') AS missoes_in,
            COUNT(*) FILTER (WHERE sub.origem = 'missao' AND sub.tipo_fluxo = 'OUT') AS missoes_out,
            COUNT(*) AS total_acoes
        FROM (
            SELECT
                rede_id,
                instituicao_id,
                tema_id,
                'bolsa'::text AS origem,
                tipo_fluxo,
                COALESCE(beneficiario_id::text, NULLIF(btrim(beneficiario_nome), '')) AS beneficiario_chave
            FROM bolsas_mobilidade
            UNION ALL
            SELECT
                rede_id,
                instituicao_id,
                tema_id,
                'missao'::text AS origem,
                tipo_fluxo,
                COALESCE(membro_comite_id::text, NULLIF(btrim(membro_nome), '')) AS beneficiario_chave
            FROM missoes_trabalho
            WHERE instituicao_id IS NOT NULL
        ) sub
        GROUP BY sub.rede_id, sub.instituicao_id, sub.tema_id;
        """
    )

    # 5. MET-15: Sincronização de orcamento.devolvido a partir de devolucoes
    op.execute(
        """
        CREATE OR REPLACE FUNCTION fn_devolucoes_sync_orcamento()
        RETURNS TRIGGER AS $$
        DECLARE
            v_orc_id UUID;
        BEGIN
            IF TG_OP IN ('UPDATE', 'DELETE') AND OLD.orcamento_id IS NOT NULL THEN
                UPDATE orcamento
                SET devolvido = COALESCE((
                    SELECT SUM(valor) FROM devolucoes WHERE orcamento_id = OLD.orcamento_id
                ), 0)
                WHERE id = OLD.orcamento_id;
            END IF;

            IF TG_OP IN ('INSERT', 'UPDATE') AND NEW.orcamento_id IS NOT NULL THEN
                v_orc_id := NEW.orcamento_id;
                UPDATE orcamento
                SET devolvido = COALESCE((
                    SELECT SUM(valor) FROM devolucoes WHERE orcamento_id = v_orc_id
                ), 0)
                WHERE id = v_orc_id;
            END IF;

            RETURN COALESCE(NEW, OLD);
        END;
        $$ LANGUAGE plpgsql;

        DROP TRIGGER IF EXISTS trg_devolucoes_sync_orcamento ON devolucoes;
        CREATE TRIGGER trg_devolucoes_sync_orcamento
            AFTER INSERT OR UPDATE OR DELETE ON devolucoes
            FOR EACH ROW
            EXECUTE FUNCTION fn_devolucoes_sync_orcamento();

        UPDATE orcamento o
        SET devolvido = COALESCE((
            SELECT SUM(d.valor) FROM devolucoes d WHERE d.orcamento_id = o.id
        ), 0)
        WHERE EXISTS (SELECT 1 FROM devolucoes d WHERE d.orcamento_id = o.id);
        """
    )


def downgrade() -> None:
    op.execute(
        """
        DROP TRIGGER IF EXISTS trg_devolucoes_sync_orcamento ON devolucoes;
        DROP FUNCTION IF EXISTS fn_devolucoes_sync_orcamento();
        """
    )
    op.execute(
        """
        DROP VIEW IF EXISTS vw_cobertura_beneficiarios_ies;
        CREATE VIEW vw_cobertura_beneficiarios_ies AS
        SELECT
            rede_id,
            instituicao_id,
            tema_id,
            COUNT(*) FILTER (WHERE origem = 'bolsa'::text) AS bolsas,
            COUNT(*) FILTER (WHERE origem = 'missao'::text) AS missoes
        FROM (
            SELECT rede_id, instituicao_id, tema_id, 'bolsa'::text AS origem
            FROM bolsas_mobilidade
            UNION ALL
            SELECT rede_id, instituicao_id, tema_id, 'missao'::text AS origem
            FROM missoes_trabalho
            WHERE instituicao_id IS NOT NULL
        ) sub
        GROUP BY rede_id, instituicao_id, tema_id;

        DROP VIEW IF EXISTS vw_cumprimento_metas_ies;
        DROP VIEW IF EXISTS vw_equidade_ppg_ies;
        DROP VIEW IF EXISTS vw_uso_cartao_dia_mes;
        """
    )
