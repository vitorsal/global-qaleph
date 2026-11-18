"""onda1_1b6_gc013_plano_governanca_colunas

Onda 1 - Passo 1.B.6 (GC-013):
Adiciona colunas de governança, responsabilidades dos comitês/coordenadores,
compartilhamento e controle/monitoramento à tabela plano_governanca.

Revision ID: f5a6b7c8d9e0
Revises: e4f5a6b7c8d9
Create Date: 2026-11-18 09:05:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "f5a6b7c8d9e0"
down_revision: Union[str, Sequence[str], None] = "e4f5a6b7c8d9"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE plano_governanca
                ADD COLUMN IF NOT EXISTS compartilhamento_conhecimento_sociedade TEXT,
                ADD COLUMN IF NOT EXISTS compartilhamento_praticas_gestao TEXT,
                ADD COLUMN IF NOT EXISTS justificativa_composicao_rede TEXT,
                ADD COLUMN IF NOT EXISTS responsabilidades_comite_gestor TEXT,
                ADD COLUMN IF NOT EXISTS responsabilidades_comite_administrativo TEXT,
                ADD COLUMN IF NOT EXISTS responsabilidades_coordenadores_tema TEXT,
                ADD COLUMN IF NOT EXISTS controle_monitoramento TEXT;
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE plano_governanca
                DROP COLUMN IF EXISTS controle_monitoramento,
                DROP COLUMN IF EXISTS responsabilidades_coordenadores_tema,
                DROP COLUMN IF EXISTS responsabilidades_comite_administrativo,
                DROP COLUMN IF EXISTS responsabilidades_comite_gestor,
                DROP COLUMN IF EXISTS justificativa_composicao_rede,
                DROP COLUMN IF EXISTS compartilhamento_praticas_gestao,
                DROP COLUMN IF EXISTS compartilhamento_conhecimento_sociedade;
            """
        )
    )
