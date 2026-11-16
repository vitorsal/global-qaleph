"""onda4_views_analiticas_dashboards

Onda 4 da Auditoria Técnica:
- Views SQL analíticas consolidadas por Dimensão (D1-D7), por IES e por Tema Estratégico
- Medição de redução de assimetrias regionais frente à linha de base (2017-2024)

Revision ID: f7a8b9c0d1e2
Revises: e6f7a8b9c0d1
Create Date: 2026-11-16 15:55:00.000000
"""

from typing import Sequence, Union

from alembic import op

revision: str = "f7a8b9c0d1e2"
down_revision: Union[str, Sequence[str], None] = "e6f7a8b9c0d1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. View analítica consolidada por IES e Dimensão (D1-D7) + Baseline
    op.execute("""
        CREATE OR REPLACE VIEW vw_analitico_dimensoes_ies AS
        SELECT
            di.rede_id,
            COALESCE(di.ies, 'REDE') AS ies,
            di.dim,
            COUNT(*) AS total_indicadores,
            COUNT(*) FILTER (WHERE di.meta IS NOT NULL AND di.meta > 0) AS indicadores_com_meta,
            COUNT(*) FILTER (
                WHERE di.meta IS NOT NULL AND di.meta > 0
                AND (COALESCE(di.valor, 0) / di.meta) * 100.0 < 80.0
            ) AS indicadores_abaixo_80,
            ROUND(
                AVG(
                    CASE
                        WHEN di.meta IS NOT NULL AND di.meta > 0
                        THEN LEAST((COALESCE(di.valor, 0) / di.meta) * 100.0, 100.0)
                        ELSE NULL
                    END
                )::numeric,
                2
            ) AS percentual_medio_atingimento,
            MAX(db.vals[di.dim]) AS baseline_2017_2024
        FROM dimensao_indicador di
        LEFT JOIN dimensao_baseline db
            ON db.rede_id = di.rede_id AND db.ies = di.ies
        GROUP BY di.rede_id, COALESCE(di.ies, 'REDE'), di.dim;
    """)

    # 2. View analítica consolidada por Tema Estratégico
    op.execute("""
        CREATE OR REPLACE VIEW vw_analitico_temas_estrategicos AS
        SELECT
            t.rede_id,
            t.nome AS tema_nome,
            t.numero,
            COALESCE(pa.total_acoes, 0) AS total_acoes,
            COALESCE(pa.progresso_medio, 0) AS progresso_medio_acoes,
            COALESCE(orc.aprovado, 0) AS orcamento_aprovado,
            COALESCE(orc.executado, 0) AS orcamento_executado,
            COALESCE(prod.total_producoes, 0) AS total_producoes,
            COALESCE(prod.total_destaques, 0) AS total_destaques,
            COALESCE(bol.total_bolsas, 0) AS total_bolsas_mobilidade,
            COALESCE(ac.total_acordos, 0) AS total_acordos_cooperacao,
            COALESCE(imp.total_entregas_impacto, 0) AS total_entregas_impacto
        FROM tema t
        LEFT JOIN (
            SELECT
                rede_id,
                tema_nome,
                COUNT(*) AS total_acoes,
                ROUND(AVG(COALESCE(progresso, 0))::numeric, 2) AS progresso_medio
            FROM plano_acao
            GROUP BY rede_id, tema_nome
        ) pa ON pa.rede_id = t.rede_id AND pa.tema_nome = t.nome
        LEFT JOIN (
            SELECT
                rede_id,
                COALESCE(tema_id, tema) AS tema_ref,
                SUM(COALESCE(aprovado, 0)) AS aprovado,
                SUM(COALESCE(executado, 0)) AS executado
            FROM orcamento
            WHERE COALESCE(tema_id, tema) IS NOT NULL
            GROUP BY rede_id, COALESCE(tema_id, tema)
        ) orc ON orc.rede_id = t.rede_id AND orc.tema_ref = t.nome
        LEFT JOIN (
            SELECT
                rede_id,
                tema_id,
                COUNT(*) AS total_producoes,
                COUNT(*) FILTER (WHERE is_destaque_impacto IS TRUE) AS total_destaques
            FROM producoes_intelectuais
            WHERE tema_id IS NOT NULL
            GROUP BY rede_id, tema_id
        ) prod ON prod.rede_id = t.rede_id AND prod.tema_id = t.nome
        LEFT JOIN (
            SELECT
                rede_id,
                tema_id,
                COUNT(*) AS total_bolsas
            FROM bolsas_mobilidade
            WHERE tema_id IS NOT NULL
            GROUP BY rede_id, tema_id
        ) bol ON bol.rede_id = t.rede_id AND bol.tema_id = t.nome
        LEFT JOIN (
            SELECT
                rede_id,
                tema_id,
                COUNT(*) AS total_acordos
            FROM acordos_cooperacao
            WHERE tema_id IS NOT NULL
            GROUP BY rede_id, tema_id
        ) ac ON ac.rede_id = t.rede_id AND ac.tema_id = t.nome
        LEFT JOIN (
            SELECT
                rede_id,
                tema_id,
                COUNT(*) AS total_entregas_impacto
            FROM producoes_impacto_sociedade
            WHERE tema_id IS NOT NULL
            GROUP BY rede_id, tema_id
        ) imp ON imp.rede_id = t.rede_id AND imp.tema_id = t.nome;
    """)

    # 3. View analítica de execução financeira e contrapartidas por IES
    op.execute("""
        CREATE OR REPLACE VIEW vw_analitico_execucao_financeira_ies AS
        SELECT
            d.rede_id,
            d.ies,
            d.papel,
            CASE
                WHEN d.uf IN ('GO','MT','MS','DF') THEN 'Centro-Oeste'
                WHEN d.uf IN ('CE','BA','PE','MA','PB','RN','AL','SE','PI') THEN 'Nordeste'
                WHEN d.uf IN ('SP','RJ','MG','ES') THEN 'Sudeste'
                WHEN d.uf IN ('RS','SC','PR') THEN 'Sul'
                WHEN d.uf IN ('AM','PA','AC','RO','RR','AP','TO') THEN 'Norte'
                ELSE NULL
            END AS regiao,
            d.uf,
            COALESCE(orc.aprovado, 0) AS orcamento_aprovado,
            COALESCE(orc.empenhado, 0) AS orcamento_empenhado,
            COALESCE(orc.executado, 0) AS orcamento_executado,
            COALESCE(cp.total_contrapartidas, 0) AS total_contrapartidas,
            COALESCE(cp.contrapartidas_cumpridas, 0) AS contrapartidas_cumpridas,
            COALESCE(f.total_fap_estimado, 0) AS total_fap_estimado,
            COALESCE(f.total_fap_executado, 0) AS total_fap_executado
        FROM diagnostico_ies d
        LEFT JOIN (
            SELECT
                rede_id,
                COALESCE(ies, instituicao_id) AS ies_ref,
                SUM(COALESCE(aprovado, 0)) AS aprovado,
                SUM(COALESCE(valor_empenhado, 0)) AS empenhado,
                SUM(COALESCE(executado, 0)) AS executado
            FROM orcamento
            WHERE COALESCE(ies, instituicao_id) IS NOT NULL
            GROUP BY rede_id, COALESCE(ies, instituicao_id)
        ) orc ON orc.rede_id = d.rede_id AND orc.ies_ref = d.ies
        LEFT JOIN (
            SELECT
                rede_id,
                ies,
                COUNT(*) AS total_contrapartidas,
                COUNT(*) FILTER (WHERE status = 'cumprida') AS contrapartidas_cumpridas
            FROM contrapartidas
            GROUP BY rede_id, ies
        ) cp ON cp.rede_id = d.rede_id AND cp.ies = d.ies
        LEFT JOIN (
            SELECT
                rede_id,
                ies_beneficiaria,
                SUM(COALESCE(valor_estimado, 0)) AS total_fap_estimado,
                SUM(COALESCE(valor_executado, 0)) AS total_fap_executado
            FROM faps
            GROUP BY rede_id, ies_beneficiaria
        ) f ON f.rede_id = d.rede_id AND f.ies_beneficiaria = d.ies;
    """)

    # 4. View analítica de assimetrias regionais por IES (Baseline vs Execução Atual)
    op.execute("""
        CREATE OR REPLACE VIEW vw_analitico_assimetrias_regionais AS
        SELECT
            d.rede_id,
            d.ies,
            d.papel,
            CASE
                WHEN d.uf IN ('GO','MT','MS','DF') THEN 'Centro-Oeste'
                WHEN d.uf IN ('CE','BA','PE','MA','PB','RN','AL','SE','PI') THEN 'Nordeste'
                WHEN d.uf IN ('SP','RJ','MG','ES') THEN 'Sudeste'
                WHEN d.uf IN ('RS','SC','PR') THEN 'Sul'
                WHEN d.uf IN ('AM','PA','AC','RO','RR','AP','TO') THEN 'Norte'
                ELSE NULL
            END AS regiao,
            d.uf,
            COALESCE(bl.media_baseline, 0) AS media_baseline_2017_2024,
            COALESCE(prod.total_producoes, 0) AS total_producoes,
            COALESCE(bol.total_bolsas, 0) AS total_bolsas_mobilidade,
            COALESCE(ac.total_acordos, 0) AS total_acordos,
            COALESCE(ind.media_atingimento, 0) AS media_atingimento_metas,
            ROUND(
                (COALESCE(ind.media_atingimento, 0) - COALESCE(bl.media_baseline, 0))::numeric,
                2
            ) AS delta_evolucao_baseline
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
        ) bl ON bl.rede_id = d.rede_id AND bl.ies = d.ies
        LEFT JOIN (
            SELECT rede_id, instituicao_id, COUNT(*) AS total_producoes
            FROM producoes_intelectuais
            GROUP BY rede_id, instituicao_id
        ) prod ON prod.rede_id = d.rede_id AND prod.instituicao_id = d.ies
        LEFT JOIN (
            SELECT rede_id, instituicao_id, COUNT(*) AS total_bolsas
            FROM bolsas_mobilidade
            GROUP BY rede_id, instituicao_id
        ) bol ON bol.rede_id = d.rede_id AND bol.instituicao_id = d.ies
        LEFT JOIN (
            SELECT rede_id, instituicao_id, COUNT(*) AS total_acordos
            FROM acordos_cooperacao
            GROUP BY rede_id, instituicao_id
        ) ac ON ac.rede_id = d.rede_id AND ac.instituicao_id = d.ies
        LEFT JOIN (
            SELECT
                rede_id,
                ies,
                ROUND(
                    AVG(
                        CASE
                            WHEN meta IS NOT NULL AND meta > 0
                            THEN LEAST((COALESCE(valor, 0) / meta) * 100.0, 100.0)
                            ELSE NULL
                        END
                    )::numeric,
                    2
                ) AS media_atingimento
            FROM dimensao_indicador
            WHERE ies IS NOT NULL
            GROUP BY rede_id, ies
        ) ind ON ind.rede_id = d.rede_id AND ind.ies = d.ies;
    """)


def downgrade() -> None:
    op.execute("DROP VIEW IF EXISTS vw_analitico_assimetrias_regionais;")
    op.execute("DROP VIEW IF EXISTS vw_analitico_execucao_financeira_ies;")
    op.execute("DROP VIEW IF EXISTS vw_analitico_temas_estrategicos;")
    op.execute("DROP VIEW IF EXISTS vw_analitico_dimensoes_ies;")
