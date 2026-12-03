"""cpf_coordenador_somente_hash

5.5: CPF só em hash. Projeto e Tema guardam `coordenador_cpf_hash` (HMAC-SHA256) e
`coordenador_cpf_final` (2 últimos dígitos, para a máscara `***.***.***-NN`); saem as
colunas `projeto.coordenador_cpf`, `tema.coordenador_cpf` e `beneficiarios.cpf`.

As colunas antigas guardavam um prefixo de 14 caracteres do HMAC (desde a Onda 1), que
não se converte no hash completo: valores existentes se perdem e o CPF precisa ser
informado de novo. A unicidade por coordenador passa a ser sobre o hash.

Revision ID: w5d6e7f8a9b0
Revises: v4c5d6e7f8a9
Create Date: 2026-12-03
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op


revision: str = "w5d6e7f8a9b0"
down_revision: str | Sequence[str] | None = "v4c5d6e7f8a9"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("projeto", sa.Column("coordenador_cpf_final", sa.String(2), nullable=True))
    op.add_column("tema", sa.Column("coordenador_cpf_hash", sa.String(64), nullable=True))
    op.add_column("tema", sa.Column("coordenador_cpf_final", sa.String(2), nullable=True))
    op.execute("DROP INDEX IF EXISTS uq_projeto_coordenador_rede")
    op.drop_column("projeto", "coordenador_cpf")
    op.drop_column("tema", "coordenador_cpf")
    op.drop_column("beneficiarios", "cpf")
    op.create_index(
        "uq_projeto_coordenador_rede",
        "projeto",
        ["rede_id", "coordenador_cpf_hash"],
        unique=True,
    )


def downgrade() -> None:
    op.drop_index("uq_projeto_coordenador_rede", table_name="projeto")
    op.add_column("beneficiarios", sa.Column("cpf", sa.String(), nullable=True))
    op.add_column("tema", sa.Column("coordenador_cpf", sa.String(14), nullable=True))
    op.add_column("projeto", sa.Column("coordenador_cpf", sa.String(14), nullable=True))
    op.drop_column("tema", "coordenador_cpf_final")
    op.drop_column("tema", "coordenador_cpf_hash")
    op.drop_column("projeto", "coordenador_cpf_final")
    op.create_index(
        "uq_projeto_coordenador_rede", "projeto", ["rede_id", "coordenador_cpf"], unique=True
    )
