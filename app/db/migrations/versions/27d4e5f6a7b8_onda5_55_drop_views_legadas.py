"""onda5_55_drop_views_legadas

Onda 5 - Passo 5.5 (ARQ-002, ARQ-020):
Remove as 9 views SQL legadas de compatibilidade após confirmação de ausência
de consumidores SQL em app/:
  - planos_acao
  - instituicoes_rede
  - projetos_cooperacao
  - bolsas
  - missoes
  - parcerias
  - cotutelas
  - setor_nao_academico
  - producao_cientifica

Nota: A tabela colecoes_documentos NÃO é removida nesta migration porque
ainda possui consumidores ativos em app/core/security.py, app/services/*,
app/tasks/* e app/routers/colecoes_relacionais.py (a spec 5.5 condiciona
sua remoção a "após confirmar ausência de consumidores").

Revision ID: 27d4e5f6a7b8
Revises: 26c3d4e5f6a7
Create Date: 2026-11-18 16:12:00.000000
"""

from typing import Sequence, Union

from alembic import op

revision: str = "27d4e5f6a7b8"
down_revision: Union[str, Sequence[str], None] = "26c3d4e5f6a7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

VIEWS_LEGADAS: tuple[tuple[str, str], ...] = (
    ("planos_acao", "plano_acao"),
    ("instituicoes_rede", "diagnostico_ies"),
    ("projetos_cooperacao", "projetos_cooperacao_academica"),
    ("bolsas", "bolsas_mobilidade"),
    ("missoes", "missoes_trabalho"),
    ("parcerias", "acordos_cooperacao"),
    ("cotutelas", "cotutelas_dupla_titulacao"),
    ("setor_nao_academico", "parceiros_nao_academicos"),
    ("producao_cientifica", "producoes_intelectuais"),
)


def upgrade() -> None:
    for view_nome, _ in VIEWS_LEGADAS:
        op.execute(f"DROP VIEW IF EXISTS {view_nome} CASCADE;")


def downgrade() -> None:
    for view_nome, tabela_origem in VIEWS_LEGADAS:
        op.execute(f"CREATE OR REPLACE VIEW {view_nome} AS SELECT * FROM {tabela_origem};")
