"""onda2_23_checks_orm_altas

Onda 2.3 — **CK-09, CK-15, CK-20, CK-22, CK-23, CK-28** (Altas): 6 regras
declaradas como `CheckConstraint` no ORM e **ausentes do PostgreSQL**.

SQLAlchemy só materializa `CheckConstraint` em DDL de `create_all`; como o
esquema é gerido por Alembic, essas regras nunca chegaram ao banco e valiam
apenas quando havia validador Pydantic equivalente — e duas (`CK-09`, `CK-15`)
não tinham nenhum.

  - `ck_devolucoes_valor_positivo` — Portaria 8/2018 arts. 65-66 (devolução ao erário)
  - `ck_disciplinas_ioc_semestre` — semestre inválido corrompe a média de 4
    períodos letivos (FAQ III 26)
  - `ck_marcos_governanca_status` — Edital 27.3 (controle de entrega dos marcos)
  - `ck_missoes_trabalho_duracao_dias` — Edital 13.2 (missão de 7 a 20 dias)
  - `ck_missoes_trabalho_nivel_exclusivo` — Edital 13.6 (alocação exclusiva a
    Comitê Gestor, Tema **ou** Projeto)
  - `ck_relatorios_status` — Edital 27.3 / Portaria 8/2018 art. 70

Expressões copiadas literalmente das declarações do ORM, para que banco e
modelo não divirjam. Todas `NOT VALID`; validação na janela da Onda 2.11.

Revision ID: n5i6j7k8l9m0
Revises: m4h5i6j7k8l9
Create Date: 2026-11-25 11:20:00.000000
"""

from collections.abc import Sequence

from alembic import op


revision: str = "n5i6j7k8l9m0"
down_revision: str | Sequence[str] | None = "m4h5i6j7k8l9"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


_CHECKS_ALTAS: tuple[tuple[str, str, str], ...] = (
    ("devolucoes", "ck_devolucoes_valor_positivo", "valor > 0"),
    ("disciplinas_ioc", "ck_disciplinas_ioc_semestre", "semestre IN (1, 2)"),
    (
        "marcos_governanca",
        "ck_marcos_governanca_status",
        "status_entrega IN ('PENDENTE', 'ENTREGUE', 'APROVADA_CAPES', 'REJEITADA')",
    ),
    (
        "missoes_trabalho",
        "ck_missoes_trabalho_duracao_dias",
        "duracao_dias >= 7 AND duracao_dias <= 20",
    ),
    (
        "missoes_trabalho",
        "ck_missoes_trabalho_nivel_exclusivo",
        "(CASE WHEN instituicao_id IS NOT NULL THEN 1 ELSE 0 END + "
        "CASE WHEN tema_id IS NOT NULL THEN 1 ELSE 0 END + "
        "CASE WHEN projeto_id IS NOT NULL THEN 1 ELSE 0 END) = 1",
    ),
    (
        "relatorios_prestacao_contas",
        "ck_relatorios_status",
        "status IN ('PENDENTE', 'EM_PREENCHIMENTO', 'CONCLUIDO', 'ENVIADO', 'APROVADO')",
    ),
)


def upgrade() -> None:
    for tabela, nome, expressao in _CHECKS_ALTAS:
        op.execute(
            f"""
            ALTER TABLE {tabela} DROP CONSTRAINT IF EXISTS {nome};
            ALTER TABLE {tabela} ADD CONSTRAINT {nome} CHECK ({expressao}) NOT VALID;
            """
        )


def downgrade() -> None:
    for tabela, nome, _ in _CHECKS_ALTAS:
        op.execute(f"ALTER TABLE {tabela} DROP CONSTRAINT IF EXISTS {nome};")
