"""onda2_24_checks_orm_restantes

Onda 2.4 — as 22 `CheckConstraint` restantes declaradas no ORM e ausentes do
PostgreSQL (**CK-01…CK-28** fora as 6 Altas já criadas em `n5i6j7k8l9m0`).

Severidades conforme a Seção 6.3.1 da auditoria: Médias (`CK-04`, `CK-06`,
`CK-12`, `CK-13`, `CK-14`, `CK-17`, `CK-24`, `CK-25`, `CK-26`) e Baixas
(`CK-01`, `CK-02`, `CK-03`, `CK-05`, `CK-07`, `CK-08`, `CK-10`, `CK-11`,
`CK-16`, `CK-18`, `CK-19`, `CK-21`, `CK-27`).

As expressões são as do ORM, verbatim, obtidas por introspecção do
`Base.metadata` e conferidas contra `pg_constraint` — assim banco e modelo
passam a dizer a mesma coisa.

Ressalva registrada: a Seção 6.3.1 descreve **CK-17** como "público
internacional ≤ total", mas o ORM declara apenas `publico_internacional >= 0`.
Esta migration materializa o que o ORM declara; estreitar a regra para a
leitura normativa mudaria o modelo e cabe à Onda 3, junto do validador
`validar_publico_evento`.

Todas `NOT VALID`; validação na janela da Onda 2.11.

Revision ID: o6j7k8l9m0n1
Revises: n5i6j7k8l9m0
Create Date: 2026-11-25 11:30:00.000000
"""

from collections.abc import Sequence

from alembic import op


revision: str = "o6j7k8l9m0n1"
down_revision: str | Sequence[str] | None = "n5i6j7k8l9m0"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


_CHECKS_RESTANTES: tuple[tuple[str, str, str], ...] = (
    # CK-01 / CK-02 — Edital 12.1.16 (português + língua estrangeira; mídias diversas)
    (
        "acoes_comunicacao",
        "ck_acoes_comunicacao_idioma",
        "idioma IN ('PORTUGUES', 'INGLES', 'ESPANHOL', 'OUTRO')",
    ),
    (
        "acoes_comunicacao",
        "ck_acoes_comunicacao_tipo_midia",
        "tipo_midia IN ('SITE_INSTITUCIONAL', 'REDE_SOCIAL', 'IMPRENSA', 'EVENTO', 'OUTRO')",
    ),
    # CK-03 — Anexo II 2.3.2-b
    (
        "acordos_cooperacao",
        "ck_acordos_cooperacao_tipo",
        "tipo_parceria IN ('ACADEMICA_CIENTIFICA', 'MULTISSETORIAL_INOVACAO')",
    ),
    # CK-04 / CK-05 — Edital 13.3 × 13.4 (IN/OUT) e rastreabilidade do registro
    ("bolsas_mobilidade", "ck_bolsas_mobilidade_tipo_fluxo", "tipo_fluxo IN ('IN', 'OUT')"),
    (
        "bolsas_mobilidade",
        "ck_bolsas_origem_registro",
        "origem_registro IN ('SISTEMA_PEDIDOS', 'MANUAL_EXTERNO')",
    ),
    # CK-06 — Edital 10 / Anexo I def. 3 e 4 (só GESTOR e ADMINISTRATIVO)
    ("comites", "ck_comites_tipo", "tipo_comite IN ('GESTOR', 'ADMINISTRATIVO')"),
    # CK-07 / CK-08 — Anexo II 2.3.2-d
    ("cotutelas_dupla_titulacao", "ck_cotutelas_qtd_beneficiados", "qtd_alunos_beneficiados >= 0"),
    (
        "cotutelas_dupla_titulacao",
        "ck_cotutelas_tipo",
        "tipo_titulacao IN ('COTUTELA', 'DUPLA_TITULACAO')",
    ),
    # CK-10 / CK-11 — Anexo II 2.3.2-c
    ("diagnostico_mobilidade", "ck_diagnostico_mobilidade_qtd_bolsas", "qtd_bolsas >= 0"),
    (
        "diagnostico_mobilidade",
        "ck_diagnostico_mobilidade_tipo_fluxo",
        "tipo_fluxo IN ('IN', 'OUT')",
    ),
    # CK-12 / CK-13 — série histórica do baseline e Anexo III (Dimensões 1–7)
    (
        "dimensao_baseline_item",
        "ck_dim_baseline_item_ano",
        "ano_referencia IS NULL OR ano_referencia BETWEEN 2017 AND 2024",
    ),
    ("dimensao_baseline_item", "ck_dim_baseline_item_dimensao", "dimensao BETWEEN 1 AND 7"),
    # CK-14 — Manual Sistema 6.2.7
    ("disciplinas_ioc", "ck_disciplinas_ioc_matriculados", "matriculados >= 0"),
    # CK-16 / CK-17 / CK-18 — Dimensão 4 (Anexo III)
    ("eventos_iah", "ck_eventos_iah_publico_estimado", "publico_estimado >= 0"),
    ("eventos_iah", "ck_eventos_iah_publico_internacional", "publico_internacional >= 0"),
    (
        "eventos_iah",
        "ck_eventos_iah_tipo_evento",
        "tipo_evento IN ('seminario', 'congresso', 'conferencia', 'reuniao_rede', "
        "'aula_magna', 'coloquio')",
    ),
    # CK-19 — Dimensão 3
    (
        "iniciativas_ioc",
        "ck_iniciativas_ioc_participantes_positivos",
        "docentes >= 0 AND discentes >= 0 AND tecnicos >= 0",
    ),
    # CK-21 — rastreabilidade do registro da missão
    (
        "missoes_trabalho",
        "ck_missoes_origem_registro",
        "origem_registro IN ('SISTEMA_PEDIDOS', 'MANUAL_EXTERNO')",
    ),
    # CK-24 — Anexo II 2.3.2-g
    (
        "presencas_estrangeiros",
        "ck_presencas_estrangeiros_categoria",
        "categoria IN ('docente', 'pesquisador', 'tecnico', 'pos_graduando')",
    ),
    # CK-25 / CK-26 — Anexo II 2.4 e separação diagnóstico × execução
    (
        "producoes_intelectuais",
        "ck_producoes_intelectuais_categoria",
        "categoria IN ('CIENTIFICA', 'TECNOLOGICA', 'IMPACTO_SOCIEDADE', 'DIVULGACAO')",
    ),
    (
        "producoes_intelectuais",
        "ck_producoes_intelectuais_fase",
        "fase_projeto IN ('DIAGNOSTICO_2017_2024', 'EXECUCAO_VIGENCIA')",
    ),
    # CK-27 — Anexo II 2.3.2-e
    (
        "projetos_cooperacao_academica",
        "ck_projetos_cooperacao_fomento",
        "fomento IN ('nacional', 'internacional', 'ambos')",
    ),
)


def upgrade() -> None:
    for tabela, nome, expressao in _CHECKS_RESTANTES:
        op.execute(
            f"""
            ALTER TABLE {tabela} DROP CONSTRAINT IF EXISTS {nome};
            ALTER TABLE {tabela} ADD CONSTRAINT {nome} CHECK ({expressao}) NOT VALID;
            """
        )


def downgrade() -> None:
    for tabela, nome, _ in _CHECKS_RESTANTES:
        op.execute(f"ALTER TABLE {tabela} DROP CONSTRAINT IF EXISTS {nome};")
