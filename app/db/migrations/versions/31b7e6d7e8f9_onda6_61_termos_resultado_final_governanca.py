"""onda6_61_termos_resultado_final_governanca

Onda 2 (M1): Resultado Final, homologação de IES, Termos de Outorga/Adesão,
prestação de contas de gestor substituído, presidência única de comitê e
campos complementares de elegibilidade do Anexo X em projeto/tema.

Revision ID: 31b7e6d7e8f9
Revises: 30a6d5c6d7e8
Create Date: 2026-11-20 19:15:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "31b7e6d7e8f9"
down_revision: str | Sequence[str] | None = "30a6d5c6d7e8"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # 1. painel_config (DOC-01, DOC-03)
    op.execute(
        """
        ALTER TABLE painel_config
            ADD COLUMN IF NOT EXISTS resultado_final_colocacao INTEGER,
            ADD COLUMN IF NOT EXISTS resultado_final_data DATE,
            ADD COLUMN IF NOT EXISTS resultado_final_sei VARCHAR(32),
            ADD COLUMN IF NOT EXISTS resultado_final_arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL;
        """
    )
    op.execute(
        """
        ALTER TABLE painel_config
            DROP CONSTRAINT IF EXISTS ck_painel_config_vigencia;
        ALTER TABLE painel_config
            ADD CONSTRAINT ck_painel_config_vigencia
            CHECK (periodo_inicio IS NULL OR periodo_fim IS NULL OR periodo_fim > periodo_inicio) NOT VALID;
        """
    )

    # 2. diagnostico_ies (DOC-02)
    op.execute(
        """
        ALTER TABLE diagnostico_ies
            ADD COLUMN IF NOT EXISTS homologada_resultado_final BOOLEAN NOT NULL DEFAULT FALSE,
            ADD COLUMN IF NOT EXISTS data_homologacao DATE;
        """
    )

    # 3. termos (DOC-04, DOC-05, DOC-06, DOC-08, DOC-27)
    op.execute(
        """
        ALTER TABLE termos
            ADD COLUMN IF NOT EXISTS nome_dirigente VARCHAR(160),
            ADD COLUMN IF NOT EXISTS data_assinatura_dirigente DATE,
            ADD COLUMN IF NOT EXISTS nome_pro_reitor VARCHAR(160),
            ADD COLUMN IF NOT EXISTS data_assinatura_pro_reitor DATE,
            ADD COLUMN IF NOT EXISTS data_envio_pela_capes DATE,
            ADD COLUMN IF NOT EXISTS projeto_id VARCHAR(128),
            ADD COLUMN IF NOT EXISTS beneficiario_id UUID REFERENCES beneficiarios(id) ON DELETE SET NULL,
            ADD COLUMN IF NOT EXISTS bolsa_id UUID REFERENCES bolsas_mobilidade(id) ON DELETE SET NULL,
            ADD COLUMN IF NOT EXISTS ies_parte VARCHAR(64);
        """
    )
    op.execute(
        """
        ALTER TABLE termos DROP CONSTRAINT IF EXISTS ck_termos_tipo;
        ALTER TABLE termos ADD CONSTRAINT ck_termos_tipo CHECK (
            tipo IS NULL OR tipo IN (
                'adesao_coordenadora',
                'adesao_associada',
                'outorga_projeto',
                'outorga_bolsista_exterior',
                'outorga_bolsista_brasil',
                'outorga_comite_gestor',
                'instrumento_repasse_institucional'
            )
        ) NOT VALID;

        ALTER TABLE termos DROP CONSTRAINT IF EXISTS ck_termos_coerencia;
        ALTER TABLE termos ADD CONSTRAINT ck_termos_coerencia CHECK (
            tipo IS NULL OR parte_tipo IS NULL
            OR (tipo LIKE 'adesao%' AND parte_tipo = 'ies')
            OR (tipo = 'outorga_projeto' AND parte_tipo = 'projeto')
            OR (tipo LIKE 'outorga_bolsista%' AND parte_tipo = 'beneficiario')
            OR (tipo IN ('outorga_comite_gestor', 'instrumento_repasse_institucional') AND parte_tipo IN ('ies', 'comite', 'rede'))
        ) NOT VALID;

        ALTER TABLE termos DROP CONSTRAINT IF EXISTS ck_termos_adesao_dupla_assinatura;
        ALTER TABLE termos ADD CONSTRAINT ck_termos_adesao_dupla_assinatura CHECK (
            tipo NOT LIKE 'adesao%'
            OR status NOT IN ('assinado', 'enviado', 'vigente')
            OR (assinatura_dirigente_maximo AND assinatura_pro_reitor)
        ) NOT VALID;
        """
    )
    op.execute(
        """
        CREATE UNIQUE INDEX IF NOT EXISTS uq_termos_adesao_ies_parte
            ON termos (rede_id, tipo, ies_parte)
            WHERE tipo LIKE 'adesao%' AND ies_parte IS NOT NULL;
        CREATE UNIQUE INDEX IF NOT EXISTS uq_termos_outorga_bolsa
            ON termos (tipo, bolsa_id)
            WHERE tipo LIKE 'outorga_bolsista%' AND bolsa_id IS NOT NULL;
        """
    )

    # 4. prestacao_contas_gestor (DOC-17)
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS prestacao_contas_gestor (
            id UUID PRIMARY KEY,
            rede_id VARCHAR(64) NOT NULL,
            membro_comite_id UUID REFERENCES membros_comite(id) ON DELETE CASCADE,
            periodo_inicio DATE,
            periodo_fim DATE,
            data_envio DATE,
            arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
            observacoes TEXT,
            criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS ix_prestacao_contas_gestor_rede_id
            ON prestacao_contas_gestor (rede_id);
        """
    )

    # 5. membros_comite: presidência única ativa por comitê (DOC-13)
    op.execute(
        """
        CREATE UNIQUE INDEX IF NOT EXISTS uq_membros_comite_presidente
            ON membros_comite (comite_id)
            WHERE papel_comite = 'PRESIDENTE' AND status = 'ativo';
        """
    )

    # 6. projeto (DOC-19) e tema (DOC-25, DOC-26)
    op.execute(
        """
        ALTER TABLE projeto
            ADD COLUMN IF NOT EXISTS declaracao_saude BOOLEAN NOT NULL DEFAULT FALSE;
        """
    )
    op.execute(
        """
        ALTER TABLE tema
            ADD COLUMN IF NOT EXISTS indicado_por_reuniao_id UUID REFERENCES reunioes(id) ON DELETE SET NULL,
            ADD COLUMN IF NOT EXISTS coordenador_data_titulacao DATE,
            ADD COLUMN IF NOT EXISTS coordenador_declaracao_cadin BOOLEAN DEFAULT FALSE,
            ADD COLUMN IF NOT EXISTS coordenador_adimplente_capes BOOLEAN DEFAULT FALSE,
            ADD COLUMN IF NOT EXISTS numero_auxpe VARCHAR(64);
        """
    )


def downgrade() -> None:
    op.execute(
        """
        ALTER TABLE tema
            DROP COLUMN IF EXISTS numero_auxpe,
            DROP COLUMN IF EXISTS coordenador_adimplente_capes,
            DROP COLUMN IF EXISTS coordenador_declaracao_cadin,
            DROP COLUMN IF EXISTS coordenador_data_titulacao,
            DROP COLUMN IF EXISTS indicado_por_reuniao_id;
        """
    )
    op.execute("ALTER TABLE projeto DROP COLUMN IF EXISTS declaracao_saude;")
    op.execute("DROP INDEX IF EXISTS uq_membros_comite_presidente;")
    op.execute("DROP TABLE IF EXISTS prestacao_contas_gestor;")
    op.execute(
        """
        DROP INDEX IF EXISTS uq_termos_outorga_bolsa;
        DROP INDEX IF EXISTS uq_termos_adesao_ies_parte;
        ALTER TABLE termos DROP CONSTRAINT IF EXISTS ck_termos_adesao_dupla_assinatura;
        ALTER TABLE termos DROP COLUMN IF EXISTS ies_parte,
            DROP COLUMN IF EXISTS bolsa_id,
            DROP COLUMN IF EXISTS beneficiario_id,
            DROP COLUMN IF EXISTS projeto_id,
            DROP COLUMN IF EXISTS data_envio_pela_capes,
            DROP COLUMN IF EXISTS data_assinatura_pro_reitor,
            DROP COLUMN IF EXISTS nome_pro_reitor,
            DROP COLUMN IF EXISTS data_assinatura_dirigente,
            DROP COLUMN IF EXISTS nome_dirigente;
        """
    )
    op.execute(
        """
        ALTER TABLE diagnostico_ies
            DROP COLUMN IF EXISTS data_homologacao,
            DROP COLUMN IF EXISTS homologada_resultado_final;
        """
    )
    op.execute(
        """
        ALTER TABLE painel_config DROP CONSTRAINT IF EXISTS ck_painel_config_vigencia;
        ALTER TABLE painel_config
            DROP COLUMN IF EXISTS resultado_final_arquivo_id,
            DROP COLUMN IF EXISTS resultado_final_sei,
            DROP COLUMN IF EXISTS resultado_final_data,
            DROP COLUMN IF EXISTS resultado_final_colocacao;
        """
    )
