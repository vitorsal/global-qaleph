"""onda1_1c3_fin005_catalogo_vedacao_parentesco

Onda 1 - Passo 1.C.3 (FIN-005):
Cria catalogo_vedacao (19 itens do Manual AUXPE 3.2.4 / Edital 13.5),
despesa_vedacao_checklist e reforça declaracao_ausencia_parentesco em
despesas, bolsas_mobilidade e missoes_trabalho (atualizando views bolsas e missoes).

Revision ID: e0f1a2b3c4d5
Revises: d9e0f1a2b3c4
Create Date: 2026-11-18 10:32:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "e0f1a2b3c4d5"
down_revision: Union[str, Sequence[str], None] = "d9e0f1a2b3c4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            CREATE TABLE IF NOT EXISTS catalogo_vedacao (
                codigo VARCHAR(16) PRIMARY KEY,
                descricao TEXT NOT NULL,
                base_normativa VARCHAR(128) NOT NULL,
                contrapartida_obrigatoria BOOLEAN NOT NULL DEFAULT false
            );
            """
        )
    )

    conn.execute(
        text(
            """
            INSERT INTO catalogo_vedacao (
                codigo,
                descricao,
                base_normativa,
                contrapartida_obrigatoria
            ) VALUES
                ('VED_01', 'Pagamento de salários, vencimentos, complementação salarial ou remuneração de pessoal com vínculo empregatício ou estatutário', 'Manual AUXPE 3.2.4 / Edital 13.5', false),
                ('VED_02', 'Pagamento de pró-labore, gratificações, horas extras ou remuneração a servidores públicos ou coordenadores da rede', 'Manual AUXPE 3.2.4 / Edital 13.5', false),
                ('VED_03', 'Contratação ou pagamento de despesas a parentes até 3º grau, cônjuges ou companheiros de beneficiários ou dirigentes', 'Manual AUXPE 3.2.4 / Edital 13.5', false),
                ('VED_04', 'Pagamento de taxas administrativas, gerenciais, operacionais, overhead ou comissão a fundações ou instituições', 'Manual AUXPE 3.2.4 / Edital 13.5', false),
                ('VED_05', 'Despesas de capital, aquisição de material permanente ou equipamentos', 'Manual AUXPE 3.2.4 / Edital 13.5', false),
                ('VED_06', 'Realização de obras, construções, reformas ou benfeitorias em imóveis', 'Manual AUXPE 3.2.4 / Edital 13.5', false),
                ('VED_07', 'Aquisição de imóveis, terrenos ou veículos automotores', 'Manual AUXPE 3.2.4 / Edital 13.5', false),
                ('VED_08', 'Despesas com manutenção rotineira de equipamentos, instalações prediais ou serviços contínuos institucionais', 'Manual AUXPE 3.2.4 / Edital 13.5', true),
                ('VED_09', 'Pagamento de tributos, multas, juros, encargos moratórios ou tarifas bancárias', 'Manual AUXPE 3.2.4 / Edital 13.5', false),
                ('VED_10', 'Despesas com publicidade, propaganda, promoção institucional não vinculada às entregas ou brindes', 'Manual AUXPE 3.2.4 / Edital 13.5', false),
                ('VED_11', 'Aquisição de bebidas alcoólicas, tabaco ou despesas de confraternização fora das hipóteses normativas', 'Manual AUXPE 3.2.4 / Edital 13.5', false),
                ('VED_12', 'Pagamento de serviços rotineiros de água, energia elétrica, telefone, internet ou condomínio institucional', 'Manual AUXPE 3.2.4 / Edital 13.5', true),
                ('VED_13', 'Aquisição de material de consumo rotineiro de escritório, limpeza ou copa institucional', 'Manual AUXPE 3.2.4 / Edital 13.5', true),
                ('VED_14', 'Transferência de recursos a terceiros sem amparo normativo ou subcontratação integral do objeto', 'Manual AUXPE 3.2.4 / Edital 13.5', false),
                ('VED_15', 'Realização de despesas fora do período de vigência do instrumento ou antes da liberação dos recursos', 'Manual AUXPE 3.2.4 / Edital 13.5', false),
                ('VED_16', 'Aquisição de passagens aéreas em classe executiva, primeira classe ou tarifas não econômicas sem amparo normativo', 'Manual AUXPE 3.2.4 / Edital 13.5', false),
                ('VED_17', 'Pagamento em duplicidade de diárias, passagens ou auxílio-moradia para o mesmo período e beneficiário', 'Manual AUXPE 3.2.4 / Edital 13.5', false),
                ('VED_18', 'Contratação de serviços ou aquisição de bens sem comprovação fiscal idônea ou sem cotação exigida', 'Manual AUXPE 3.2.4 / Edital 13.5', false),
                ('VED_19', 'Realização de despesas em desacordo com o plano de trabalho aprovado ou sem vinculação aos objetivos da rede', 'Manual AUXPE 3.2.4 / Edital 13.5', false)
            ON CONFLICT (codigo) DO NOTHING;
            """
        )
    )

    conn.execute(
        text(
            """
            CREATE TABLE IF NOT EXISTS despesa_vedacao_checklist (
                despesa_id UUID REFERENCES despesas(id) ON DELETE CASCADE,
                vedacao_codigo VARCHAR(16) REFERENCES catalogo_vedacao(codigo),
                verificado BOOLEAN NOT NULL,
                verificado_por VARCHAR(255),
                verificado_em TIMESTAMPTZ DEFAULT now(),
                PRIMARY KEY (despesa_id, vedacao_codigo)
            );
            """
        )
    )

    conn.execute(
        text(
            """
            UPDATE despesas
            SET declaracao_ausencia_parentesco = false
            WHERE declaracao_ausencia_parentesco IS NULL;
            """
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE despesas
                ALTER COLUMN declaracao_ausencia_parentesco SET DEFAULT false,
                ALTER COLUMN declaracao_ausencia_parentesco SET NOT NULL;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE bolsas_mobilidade
                ADD COLUMN IF NOT EXISTS declaracao_ausencia_parentesco BOOLEAN NOT NULL DEFAULT false;
            """
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE missoes_trabalho
                ADD COLUMN IF NOT EXISTS declaracao_ausencia_parentesco BOOLEAN NOT NULL DEFAULT false;
            """
        )
    )

    conn.execute(
        text(
            """
            CREATE OR REPLACE VIEW bolsas AS SELECT * FROM bolsas_mobilidade;
            CREATE OR REPLACE VIEW missoes AS SELECT * FROM missoes_trabalho;
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            DROP VIEW IF EXISTS missoes;
            DROP VIEW IF EXISTS bolsas;
            """
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE missoes_trabalho
                DROP COLUMN IF EXISTS declaracao_ausencia_parentesco;
            """
        )
    )
    conn.execute(
        text(
            """
            ALTER TABLE bolsas_mobilidade
                DROP COLUMN IF EXISTS declaracao_ausencia_parentesco;
            """
        )
    )
    conn.execute(
        text(
            """
            CREATE OR REPLACE VIEW bolsas AS SELECT * FROM bolsas_mobilidade;
            CREATE OR REPLACE VIEW missoes AS SELECT * FROM missoes_trabalho;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE despesas
                ALTER COLUMN declaracao_ausencia_parentesco DROP NOT NULL;
            """
        )
    )
    conn.execute(
        text(
            """
            DROP TABLE IF EXISTS despesa_vedacao_checklist;
            DROP TABLE IF EXISTS catalogo_vedacao;
            """
        )
    )
