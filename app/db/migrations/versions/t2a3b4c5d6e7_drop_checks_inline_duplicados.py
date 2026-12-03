"""drop_checks_inline_duplicados

O schema inicial (`c0ffee0001ab`) declarou CHECKs inline, que o PostgreSQL nomeia
`<tabela>_<coluna>_check`. Migrations posteriores criaram CHECKs nomeados
(`ck_*`) para as mesmas colunas sem remover os inline, e os dois passaram a
valer juntos. Em dois casos o inline é mais restritivo e quebra a regra atual:

- `missoes_trabalho_duracao_dias_check` (7..20 dias) barrava missão nacional
  com menos de 7 dias, que `ck_missoes_trabalho_duracao_dias` aceita (4.1 C.2);
- `membros_comite_papel_comite_check` aceitava só 4 papéis, e
  `ck_membros_comite_papel` aceita também COORDENADOR_TEMA e os representantes.

Os demais são duplicatas exatas (ou mais fracas) de um `ck_*` existente.

Revision ID: t2a3b4c5d6e7
Revises: s1o2p3q4r5s6
Create Date: 2026-12-03
"""

from collections.abc import Sequence

from alembic import op


revision: str = "t2a3b4c5d6e7"
down_revision: str | Sequence[str] | None = "s1o2p3q4r5s6"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# (tabela, check inline, check nomeado que o cobre)
CHECKS_INLINE: list[tuple[str, str, str]] = [
    ("missoes_trabalho", "missoes_trabalho_duracao_dias_check", "ck_missoes_trabalho_duracao_dias"),
    ("membros_comite", "membros_comite_papel_comite_check", "ck_membros_comite_papel"),
    ("missoes_trabalho", "missoes_trabalho_origem_registro_check", "ck_missoes_origem_registro"),
    ("acoes_comunicacao", "acoes_comunicacao_idioma_check", "ck_acoes_comunicacao_idioma"),
    ("acoes_comunicacao", "acoes_comunicacao_tipo_midia_check", "ck_acoes_comunicacao_tipo_midia"),
    ("acordos_cooperacao", "acordos_cooperacao_tipo_parceria_check", "ck_acordos_cooperacao_tipo"),
    ("bolsas_mobilidade", "bolsas_mobilidade_origem_registro_check", "ck_bolsas_origem_registro"),
    ("bolsas_mobilidade", "bolsas_mobilidade_tipo_fluxo_check", "ck_bolsas_mobilidade_tipo_fluxo"),
    ("comites", "comites_tipo_comite_check", "ck_comites_tipo"),
    (
        "cotutelas_dupla_titulacao",
        "cotutelas_dupla_titulacao_qtd_alunos_beneficiados_check",
        "ck_cotutelas_qtd_beneficiados",
    ),
    (
        "cotutelas_dupla_titulacao",
        "cotutelas_dupla_titulacao_tipo_titulacao_check",
        "ck_cotutelas_tipo",
    ),
    ("devolucoes", "devolucoes_valor_check", "ck_devolucoes_valor_positivo"),
    (
        "diagnostico_mobilidade",
        "diagnostico_mobilidade_qtd_bolsas_check",
        "ck_diagnostico_mobilidade_qtd_bolsas",
    ),
    (
        "diagnostico_mobilidade",
        "diagnostico_mobilidade_tipo_fluxo_check",
        "ck_diagnostico_mobilidade_tipo_fluxo",
    ),
    (
        "dimensao_baseline_item",
        "dimensao_baseline_item_ano_referencia_check",
        "ck_dim_baseline_item_ano",
    ),
    ("dimensao_baseline_item", "dimensao_baseline_item_dimensao_check", "ck_dim_baseline_item_dimensao"),
    ("disciplinas_ioc", "disciplinas_ioc_matriculados_check", "ck_disciplinas_ioc_matriculados"),
    ("disciplinas_ioc", "disciplinas_ioc_semestre_check", "ck_disciplinas_ioc_semestre"),
    ("eventos_iah", "eventos_iah_publico_estimado_check", "ck_eventos_iah_publico_estimado"),
    ("eventos_iah", "eventos_iah_publico_internacional_check", "ck_eventos_iah_publico_internacional"),
    ("eventos_iah", "eventos_iah_tipo_evento_check", "ck_eventos_iah_tipo_evento"),
    ("iniciativas_ioc", "iniciativas_ioc_discentes_check", "ck_iniciativas_ioc_participantes_positivos"),
    ("iniciativas_ioc", "iniciativas_ioc_docentes_check", "ck_iniciativas_ioc_participantes_positivos"),
    ("iniciativas_ioc", "iniciativas_ioc_tecnicos_check", "ck_iniciativas_ioc_participantes_positivos"),
    ("marcos_governanca", "marcos_governanca_status_entrega_check", "ck_marcos_governanca_status"),
    (
        "presencas_estrangeiros",
        "presencas_estrangeiros_categoria_check",
        "ck_presencas_estrangeiros_categoria",
    ),
    (
        "producoes_intelectuais",
        "producoes_intelectuais_categoria_check",
        "ck_producoes_intelectuais_categoria",
    ),
    (
        "producoes_intelectuais",
        "producoes_intelectuais_fase_projeto_check",
        "ck_producoes_intelectuais_fase",
    ),
    (
        "projetos_cooperacao_academica",
        "projetos_cooperacao_academica_fomento_check",
        "ck_projetos_cooperacao_fomento",
    ),
    ("relatorios_prestacao_contas", "relatorios_prestacao_contas_status_check", "ck_relatorios_status"),
]


def upgrade() -> None:
    for tabela, inline, nomeado in CHECKS_INLINE:
        # Só remove o inline quando o nomeado que o substitui existe, para não deixar a
        # coluna sem validação num banco que não tenha passado pelas migrations dele.
        op.execute(
            f"""
            DO $$
            BEGIN
                IF EXISTS (
                    SELECT 1 FROM pg_constraint
                    WHERE conname = '{nomeado}' AND conrelid = '{tabela}'::regclass
                ) THEN
                    ALTER TABLE {tabela} DROP CONSTRAINT IF EXISTS {inline};
                END IF;
            END $$;
            """
        )


def downgrade() -> None:
    # Os CHECKs inline eram duplicatas (ou versões antigas e mais restritivas) dos `ck_*`,
    # que continuam no banco; recriá-los traria de volta os erros 500 corrigidos aqui.
    pass
