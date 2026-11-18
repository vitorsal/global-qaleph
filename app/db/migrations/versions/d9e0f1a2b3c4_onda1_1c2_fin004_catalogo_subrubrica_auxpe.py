"""onda1_1c2_fin004_catalogo_subrubrica_auxpe

Onda 1 - Passo 1.C.2 (FIN-004):
Cria a tabela catalogo_subrubrica_auxpe com os 26 itens do Manual AUXPE e
adiciona subrubrica_codigo e justificativa_necessidade na tabela despesas.

Revision ID: d9e0f1a2b3c4
Revises: c8d9e0f1a2b3
Create Date: 2026-11-18 10:31:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "d9e0f1a2b3c4"
down_revision: Union[str, Sequence[str], None] = "c8d9e0f1a2b3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            CREATE TABLE IF NOT EXISTS catalogo_subrubrica_auxpe (
                codigo VARCHAR(64) PRIMARY KEY,
                categoria VARCHAR(32) NOT NULL,
                descricao TEXT NOT NULL,
                exige_justificativa BOOLEAN NOT NULL DEFAULT false,
                base_normativa VARCHAR(64) NOT NULL,
                ativo BOOLEAN NOT NULL DEFAULT true
            );
            """
        )
    )

    conn.execute(
        text(
            """
            INSERT INTO catalogo_subrubrica_auxpe (
                codigo,
                categoria,
                descricao,
                exige_justificativa,
                base_normativa
            ) VALUES
                ('PJ_LOCACAO_MAQUINAS', 'PJ', 'Locação de máquinas e equipamentos não rotineiros', true, 'Manual AUXPE 3.2.1.1'),
                ('PJ_TRADUCAO_REVISAO', 'PJ', 'Tradução e revisão de textos vinculados a entregas da Rede', true, 'Manual AUXPE 3.2.1.2'),
                ('PJ_APOIO_TECNICO', 'PJ', 'Apoio técnico especializado (plataformas, sistemas, dados, relatórios)', true, 'Manual AUXPE 3.2.1.3'),
                ('PJ_COMUNICACAO_DIVULGACAO', 'PJ', 'Comunicação e divulgação vinculada à Rede', false, 'Manual AUXPE 3.2.1.4'),
                ('PJ_INTERPRETACAO_SIMULTANEA', 'PJ', 'Interpretação e tradução simultânea ou consecutiva', false, 'Manual AUXPE 3.2.1.5'),
                ('PF_TRADUCAO_REVISAO', 'PF', 'Tradução e revisão textual eventual (sem vínculo)', true, 'Manual AUXPE 3.2.2.1'),
                ('PF_TECNICO_PONTUAL', 'PF', 'Serviços técnicos especializados pontuais', true, 'Manual AUXPE 3.2.2.2'),
                ('MC_GRAFICOS_TECNICOS', 'MATERIAL_CONSUMO', 'Materiais gráficos e técnicos (impressões, manuais, guias)', false, 'Manual AUXPE 3.2.3.1'),
                ('EV_PJ_PASSAGENS_PALESTRANTE', 'EVENTO_PJ', 'Passagens aéreas/terrestres para palestrantes', false, 'Manual AUXPE 3.2.4 I a'),
                ('EV_PJ_HOSPEDAGEM_PALESTRANTE', 'EVENTO_PJ', 'Hospedagem, locomoção e alimentação de palestrantes (PJ)', false, 'Manual AUXPE 3.2.4 I b'),
                ('EV_PJ_ANAIS', 'EVENTO_PJ', 'Revisão e publicação de anais do evento', false, 'Manual AUXPE 3.2.4 I c'),
                ('EV_PJ_MATERIAL_DIVULGACAO', 'EVENTO_PJ', 'Material de divulgação do evento', false, 'Manual AUXPE 3.2.4 I d'),
                ('EV_PJ_ESTRUTURA', 'EVENTO_PJ', 'Locação e montagem de estrutura do evento', false, 'Manual AUXPE 3.2.4 I e'),
                ('EV_PJ_EQUIPAMENTOS', 'EVENTO_PJ', 'Locação de equipamentos específicos do evento', false, 'Manual AUXPE 3.2.4 I f'),
                ('EV_PJ_TI', 'EVENTO_PJ', 'Serviços de TI para realização do evento', false, 'Manual AUXPE 3.2.4 I g'),
                ('EV_PJ_REGISTRO', 'EVENTO_PJ', 'Registro audiovisual (filmagem/fotografia) do evento', false, 'Manual AUXPE 3.2.4 I h'),
                ('EV_PJ_TRADUCAO_LIBRAS', 'EVENTO_PJ', 'Tradução simultânea e Libras (PJ) no evento', false, 'Manual AUXPE 3.2.4 I i'),
                ('EV_PJ_ADMIN_LOGISTICA', 'EVENTO_PJ', 'Serviços administrativos de organização e logística do evento (PJ)', false, 'Manual AUXPE 3.2.4 I j'),
                ('EV_PJ_COFFEE_BREAK', 'EVENTO_PJ', 'Coffee break em intervalos curtos do evento', false, 'Manual AUXPE 3.2.4 I k'),
                ('EV_PJ_BRINQUEDOTECA', 'EVENTO_PJ', 'Brinquedoteca para crianças até 12 anos incompletos no evento', false, 'Manual AUXPE 3.2.4 I l'),
                ('EV_PF_TRADUCAO_LIBRAS', 'EVENTO_PF', 'Tradução simultânea e Libras (PF) paga ao tradutor', false, 'Manual AUXPE 3.2.4 II a'),
                ('EV_PF_ADMIN_LOGISTICA', 'EVENTO_PF', 'Serviços administrativos de organização e logística do evento (PF)', false, 'Manual AUXPE 3.2.4 II b'),
                ('MIS_PASSAGENS', 'MISSAO', 'Passagens aéreas internacionais (classe econômica/promocional)', false, 'Manual AUXPE 3.1 I'),
                ('MIS_DIARIAS_INTERNACIONAIS', 'MISSAO', 'Diárias internacionais (7 a 20 dias, Grupos A/B/C/D)', false, 'Manual AUXPE 3.1 II'),
                ('MIS_DIARIAS_NACIONAIS_ESTRANGEIRO', 'MISSAO', 'Diárias nacionais para estrangeiros no Brasil (Grupo B)', false, 'Manual AUXPE 3.1 III'),
                ('MIS_SEGURO_SAUDE', 'MISSAO', 'Seguro-viagem / seguro-saúde internacional', false, 'Manual AUXPE 3.1 IV')
            ON CONFLICT (codigo) DO NOTHING;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE despesas
                ADD COLUMN IF NOT EXISTS subrubrica_codigo VARCHAR(64) REFERENCES catalogo_subrubrica_auxpe(codigo),
                ADD COLUMN IF NOT EXISTS justificativa_necessidade TEXT;
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE despesas
                DROP COLUMN IF EXISTS justificativa_necessidade,
                DROP COLUMN IF EXISTS subrubrica_codigo;
            """
        )
    )

    conn.execute(
        text(
            """
            DROP TABLE IF EXISTS catalogo_subrubrica_auxpe;
            """
        )
    )
