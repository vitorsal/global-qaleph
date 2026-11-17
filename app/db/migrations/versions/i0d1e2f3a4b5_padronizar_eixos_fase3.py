"""padronizar_eixos_fase3

Padroniza os 4 eixos de filtro (ies, tema_id, ano, arquivo_id) e campos
complementares de auditoria (Fase 3):
- reunioes, termos, documentos, editais_internos, repasses: tema_id, ano, arquivo_id
- parceiros_nao_academicos: pais, is_internacional, instrumento_formalizacao
- presencas_estrangeiros, iniciativas_ioc: ppg_id
- marcos_governanca: ies, tema_id, arquivo_comprobatorio_id
- acoes_comunicacao: canal, autor, destaque, resumo

Revision ID: i0d1e2f3a4b5
Revises: h9c0d1e2f3a4
Create Date: 2026-11-17 09:30:00.000000
"""

from typing import Sequence, Union

from alembic import op

revision: str = "i0d1e2f3a4b5"
down_revision: Union[str, Sequence[str], None] = "h9c0d1e2f3a4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Tabelas onda0_entidades: tema_id, ano, arquivo_id (UUID FK -> arquivos.id)
    for tabela in ("reunioes", "termos", "documentos", "editais_internos", "repasses"):
        op.execute(f"ALTER TABLE {tabela} ADD COLUMN IF NOT EXISTS tema_id VARCHAR;")
        op.execute(f"ALTER TABLE {tabela} ADD COLUMN IF NOT EXISTS ano INTEGER;")
        op.execute(
            f"ALTER TABLE {tabela} ADD COLUMN IF NOT EXISTS arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL;"
        )

    # 2. parceiros_nao_academicos: pais, is_internacional, instrumento_formalizacao
    op.execute(
        "ALTER TABLE parceiros_nao_academicos ADD COLUMN IF NOT EXISTS pais VARCHAR DEFAULT 'Brasil';"
    )
    op.execute(
        "ALTER TABLE parceiros_nao_academicos ADD COLUMN IF NOT EXISTS is_internacional BOOLEAN NOT NULL DEFAULT false;"
    )
    op.execute(
        "ALTER TABLE parceiros_nao_academicos ADD COLUMN IF NOT EXISTS instrumento_formalizacao VARCHAR;"
    )

    # 3. presencas_estrangeiros e iniciativas_ioc: ppg_id
    op.execute("ALTER TABLE presencas_estrangeiros ADD COLUMN IF NOT EXISTS ppg_id VARCHAR;")
    op.execute("ALTER TABLE iniciativas_ioc ADD COLUMN IF NOT EXISTS ppg_id VARCHAR;")

    # 4. marcos_governanca: ies, tema_id, arquivo_comprobatorio_id (UUID FK -> arquivos.id)
    op.execute("ALTER TABLE marcos_governanca ADD COLUMN IF NOT EXISTS ies VARCHAR;")
    op.execute("ALTER TABLE marcos_governanca ADD COLUMN IF NOT EXISTS tema_id VARCHAR;")
    op.execute(
        "ALTER TABLE marcos_governanca ADD COLUMN IF NOT EXISTS arquivo_comprobatorio_id UUID REFERENCES arquivos(id) ON DELETE SET NULL;"
    )

    # 5. acoes_comunicacao: canal, autor, destaque, resumo
    op.execute("ALTER TABLE acoes_comunicacao ADD COLUMN IF NOT EXISTS canal VARCHAR;")
    op.execute("ALTER TABLE acoes_comunicacao ADD COLUMN IF NOT EXISTS autor VARCHAR;")
    op.execute(
        "ALTER TABLE acoes_comunicacao ADD COLUMN IF NOT EXISTS destaque BOOLEAN NOT NULL DEFAULT false;"
    )
    op.execute("ALTER TABLE acoes_comunicacao ADD COLUMN IF NOT EXISTS resumo TEXT;")


def downgrade() -> None:
    for campo in ("resumo", "destaque", "autor", "canal"):
        op.execute(f"ALTER TABLE acoes_comunicacao DROP COLUMN IF EXISTS {campo};")

    for campo in ("arquivo_comprobatorio_id", "tema_id", "ies"):
        op.execute(f"ALTER TABLE marcos_governanca DROP COLUMN IF EXISTS {campo};")

    op.execute("ALTER TABLE iniciativas_ioc DROP COLUMN IF EXISTS ppg_id;")
    op.execute("ALTER TABLE presencas_estrangeiros DROP COLUMN IF EXISTS ppg_id;")

    for campo in ("instrumento_formalizacao", "is_internacional", "pais"):
        op.execute(f"ALTER TABLE parceiros_nao_academicos DROP COLUMN IF EXISTS {campo};")

    for tabela in ("repasses", "editais_internos", "documentos", "termos", "reunioes"):
        for campo in ("arquivo_id", "ano", "tema_id"):
            op.execute(f"ALTER TABLE {tabela} DROP COLUMN IF EXISTS {campo};")
