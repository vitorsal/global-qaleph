"""tema_ppg: validação Quadrienal 2021–2024 (PPG nota A) + comprovante PDF

Revision ID: f0a1b2c3d4e5
Revises: e9f0a1b2c3d4
"""

from alembic import op

revision = "f0a1b2c3d4e5"
down_revision = "e9f0a1b2c3d4"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        ALTER TABLE tema_ppg
            ADD COLUMN IF NOT EXISTS status_validacao_quadrienal VARCHAR(16) NOT NULL DEFAULT 'pendente',
            ADD COLUMN IF NOT EXISTS comprovante_quadrienal_id UUID
                REFERENCES arquivos(id) ON DELETE SET NULL;
        ALTER TABLE tema_ppg DROP CONSTRAINT IF EXISTS ck_tema_ppg_elegivel_nota_a;
        ALTER TABLE tema_ppg DROP CONSTRAINT IF EXISTS ck_tema_ppg_status_quadrienal;
        ALTER TABLE tema_ppg ADD CONSTRAINT ck_tema_ppg_status_quadrienal
            CHECK (status_validacao_quadrienal IN ('pendente','validado','reprovado'));
        ALTER TABLE tema_ppg ADD CONSTRAINT ck_tema_ppg_elegivel_nota_a
            CHECK (nota <> 'A' OR elegivel_fomento = false
                   OR (status_validacao_quadrienal = 'validado'
                       AND comprovante_quadrienal_id IS NOT NULL));
        """
    )


def downgrade() -> None:
    op.execute(
        """
        ALTER TABLE tema_ppg DROP CONSTRAINT IF EXISTS ck_tema_ppg_elegivel_nota_a;
        ALTER TABLE tema_ppg DROP CONSTRAINT IF EXISTS ck_tema_ppg_status_quadrienal;
        UPDATE tema_ppg SET elegivel_fomento = false WHERE nota = 'A';
        ALTER TABLE tema_ppg ADD CONSTRAINT ck_tema_ppg_elegivel_nota_a
            CHECK (nota <> 'A' OR elegivel_fomento = false);
        ALTER TABLE tema_ppg
            DROP COLUMN IF EXISTS comprovante_quadrienal_id,
            DROP COLUMN IF EXISTS status_validacao_quadrienal;
        """
    )
