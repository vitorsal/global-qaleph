"""onda0_arq004_indices_eixos

Onda 0 - Passo 0.4 (ARQ-004, ARQ-021):
Cria índices compostos `(rede_id, instituicao_id)`, `(rede_id, ies)`,
`(rede_id, tema_id)`, `(rede_id, ano)` e `(rede_id, exercicio)` nas tabelas
que possuem esses eixos de filtragem e agregação.

Revision ID: 3d4e5f6a7b8c
Revises: 2c3d4e5f6a7b
Create Date: 2026-11-17 16:58:00.000000
"""

from typing import Sequence, Union

from alembic import op

revision: str = "3d4e5f6a7b8c"
down_revision: Union[str, Sequence[str], None] = "2c3d4e5f6a7b"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_TABELAS_EIXOS: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("acolhimento_iah", ("instituicao_id", "ies", "tema_id", "ano")),
    ("acoes_comunicacao", ("instituicao_id", "tema_id", "ano")),
    ("acordos_cooperacao", ("instituicao_id", "tema_id")),
    ("bancas_internacionais", ("instituicao_id", "tema_id", "ano")),
    ("beneficiarios", ("ies",)),
    ("bolsas_cotas", ("ies", "ano")),
    ("bolsas_mobilidade", ("instituicao_id", "tema_id", "ano")),
    ("compartilhamento_infraestrutura", ("tema_id", "ano")),
    ("comunicacao_ppgs", ("ies", "tema_id", "ano")),
    ("contrapartidas", ("ies", "tema_id", "exercicio")),
    ("cotutelas_dupla_titulacao", ("instituicao_id", "tema_id")),
    ("despesas", ("instituicao_id", "ies", "tema_id", "exercicio")),
    ("diagnostico_ies", ("ies",)),
    ("diagnostico_mobilidade", ("instituicao_id", "tema_id")),
    ("disciplinas_ioc", ("instituicao_id", "tema_id")),
    ("documentos", ("ies", "tema_id", "ano")),
    ("editais_internos", ("tema_id", "ano")),
    ("eventos_iah", ("instituicao_id", "tema_id", "ano")),
    ("faps", ("tema_id", "exercicio")),
    ("governanca_ies", ("ies", "ano")),
    ("iniciativas_ioc", ("instituicao_id", "tema_id", "ano")),
    ("marcos_governanca", ("ies", "tema_id")),
    ("missoes_trabalho", ("instituicao_id", "tema_id", "ano")),
    ("orcamento", ("instituicao_id", "ies", "tema_id", "exercicio")),
    ("parceiros_nao_academicos", ("instituicao_id", "tema_id", "ano")),
    ("plano_acao", ("ies",)),
    ("plano_acao_pei", ("ies",)),
    ("presencas_estrangeiros", ("instituicao_id", "tema_id", "ano")),
    ("producoes_destaque", ("instituicao_id", "tema_id", "ano")),
    ("producoes_impacto_sociedade", ("instituicao_id", "tema_id", "ano")),
    ("producoes_intelectuais", ("instituicao_id", "tema_id", "ano")),
    ("projeto", ("tema_id",)),
    ("projetos_cooperacao_academica", ("instituicao_id", "tema_id", "ano")),
    ("propriedade_intelectual", ("ies", "tema_id", "ano")),
    ("redes_internacionais", ("instituicao_id", "tema_id", "ano")),
    ("relatorios_prestacao_contas", ("ies", "tema_id")),
    ("repasses", ("ies", "tema_id", "ano")),
    ("reunioes", ("ies", "tema_id", "ano")),
    ("riscos", ("instituicao_id", "tema_id")),
    ("tema_ppg", ("ies",)),
    ("termos", ("ies", "tema_id", "ano")),
    ("visibilidade_internacional", ("instituicao_id", "tema_id", "ano")),
)


def upgrade() -> None:
    for tabela, eixos in _TABELAS_EIXOS:
        for eixo in eixos:
            idx = f"idx_axis_{tabela}_{eixo}"
            op.execute(
                f"""
                DO $$
                BEGIN
                    IF EXISTS (
                        SELECT 1
                        FROM information_schema.columns
                        WHERE table_schema = 'public'
                          AND table_name = '{tabela}'
                          AND column_name = '{eixo}'
                    ) THEN
                        EXECUTE 'CREATE INDEX IF NOT EXISTS {idx} ON {tabela} (rede_id, {eixo})';
                    END IF;
                END
                $$;
                """
            )


def downgrade() -> None:
    for tabela, eixos in reversed(_TABELAS_EIXOS):
        for eixo in reversed(eixos):
            idx = f"idx_axis_{tabela}_{eixo}"
            op.execute(f"DROP INDEX IF EXISTS {idx};")
