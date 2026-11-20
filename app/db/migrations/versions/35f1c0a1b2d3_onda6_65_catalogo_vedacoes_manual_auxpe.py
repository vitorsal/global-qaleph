"""onda6_65_catalogo_vedacoes_manual_auxpe

Onda 2 (M5 / FIN-02): Reseed de catalogo_vedacao com os 19 incisos literais
do Manual AUXPE 3.2.4 (MAN_I..MAN_XIX) + NEPOTISMO + REMARCACAO_BAGAGEM +
TAXA_GERENCIAMENTO; códigos VED_* antigos marcados com ativo=false.

Revision ID: 35f1c0a1b2d3
Revises: 34e0b9a0b1c2
Create Date: 2026-11-20 19:40:00.000000
"""

from collections.abc import Sequence

from alembic import op

revision: str = "35f1c0a1b2d3"
down_revision: str | Sequence[str] | None = "34e0b9a0b1c2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        """
        ALTER TABLE despesa_vedacao_checklist
            ALTER COLUMN vedacao_codigo TYPE VARCHAR(32);

        ALTER TABLE catalogo_vedacao
            ALTER COLUMN codigo TYPE VARCHAR(32),
            ADD COLUMN IF NOT EXISTS ativo BOOLEAN NOT NULL DEFAULT TRUE;

        UPDATE catalogo_vedacao
        SET ativo = FALSE
        WHERE codigo LIKE 'VED_%';

        INSERT INTO catalogo_vedacao (codigo, descricao, base_normativa, contrapartida_obrigatoria, ativo)
        VALUES
            ('MAN_I', 'Despesas de capital, incluindo aquisição de bens permanentes', 'Manual AUXPE 3.2.4, I', FALSE, TRUE),
            ('MAN_II', 'Realização de obras, reformas ou intervenções em infraestrutura', 'Manual AUXPE 3.2.4, II', FALSE, TRUE),
            ('MAN_III', 'Pagamento de pró-labore, gratificações ou remunerações a indivíduos com vínculo profissional ativo com a IES/IP contemplada', 'Manual AUXPE 3.2.4, III', FALSE, TRUE),
            ('MAN_IV', 'Pagamento de consultoria, gratificação ou remuneração para apresentação de palestras, conferências, simpósios, workshops', 'Manual AUXPE 3.2.4, IV', FALSE, TRUE),
            ('MAN_V', 'Pagamento de taxas administrativas, acadêmicas ou institucionais, tais como tuition and fees e bench fees a instituições parceiras estrangeiras', 'Manual AUXPE 3.2.4, V', FALSE, TRUE),
            ('MAN_VI', 'Pagamento de taxas de inscrição em eventos', 'Manual AUXPE 3.2.4, VI', FALSE, TRUE),
            ('MAN_VII', 'Contratação ou complementação salarial de pessoal técnico e administrativo de rotina', 'Manual AUXPE 3.2.4, VII', FALSE, TRUE),
            ('MAN_VIII', 'Despesas de manutenção institucional, incluindo gastos rotineiros de funcionamento, como material de expediente, água, energia elétrica, telefonia, internet e similares, caracterizadas como contrapartida obrigatória', 'Manual AUXPE 3.2.4, VIII', TRUE, TRUE),
            ('MAN_IX', 'Despesas com capacitação linguística, incluindo cursos de idiomas e atividades correlatas', 'Manual AUXPE 3.2.4, IX', FALSE, TRUE),
            ('MAN_X', 'Despesas com itens de apoio a eventos de caráter não técnico, tais como crachás, pastas, certificados, ornamentação, coquetéis, jantares e similares', 'Manual AUXPE 3.2.4, X', FALSE, TRUE),
            ('MAN_XI', 'Solenidades, coquetéis, churrascos, festividades, serviços de buffet para eventos comemorativos, como confraternização de dirigentes, que não mantenham relação direta com as finalidades da Capes', 'Manual AUXPE 3.2.4, XI', FALSE, TRUE),
            ('MAN_XII', 'Assinaturas e anuidades, incluindo aquisição de periódicos e pagamento de taxas de filiação a associações, entidades ou organizações, devendo tais despesas ser consideradas como contrapartida institucional', 'Manual AUXPE 3.2.4, XII', TRUE, TRUE),
            ('MAN_XIII', 'Locação de máquinas e equipamentos de uso rotineiro, tais como computadores, impressoras e outros itens de natureza administrativa, que deverão ser considerados como contrapartida institucional', 'Manual AUXPE 3.2.4, XIII', TRUE, TRUE),
            ('MAN_XIV', 'Serviços de tradução e revisão de natureza contínua ou institucional, não vinculados a demandas específicas da Rede, produtos ou entregas diretamente relacionadas ao Programa', 'Manual AUXPE 3.2.4, XIV', FALSE, TRUE),
            ('MAN_XV', 'Serviços de apoio técnico que caracterizem substituição de atividades permanentes da instituição ou que configurem vínculo continuado', 'Manual AUXPE 3.2.4, XV', FALSE, TRUE),
            ('MAN_XVI', 'Serviços de comunicação e divulgação de caráter promocional ou institucional genérico, não diretamente vinculados às ações da Rede, bem como despesas com brindes, ornamentação e itens similares', 'Manual AUXPE 3.2.4, XVI', FALSE, TRUE),
            ('MAN_XVII', 'Financiamento de atividades sociais ou turísticas', 'Manual AUXPE 3.2.4, XVII', FALSE, TRUE),
            ('MAN_XVIII', 'Pagamento de qualquer modalidade de bolsa', 'Manual AUXPE 3.2.4, XVIII', FALSE, TRUE),
            ('MAN_XIX', 'Taxas bancárias, multas, juros ou correção monetária, inclusive referente a pagamentos ou recolhimentos efetuados fora dos prazos estabelecidos', 'Manual AUXPE 3.2.4, XIX', FALSE, TRUE),
            ('NEPOTISMO', 'Contratar serviços de cônjuge, companheiro ou parente até o terceiro grau, ou adquirir produtos de empresas nas quais estes sejam societários', 'Manual AUXPE 3.2.4 (Atenção)', FALSE, TRUE),
            ('REMARCACAO_BAGAGEM', 'Pagamentos relativos à remarcação de passagem ou excesso de bagagem', 'Manual AUXPE 3.2 (Atenção)', FALSE, TRUE),
            ('TAXA_GERENCIAMENTO', 'Pagamentos de taxas de gerenciamento ou administração de recursos ou apoio administrativo genérico com recursos da CAPES', 'Manual AUXPE 3.2 (Atenção)', FALSE, TRUE)
        ON CONFLICT (codigo) DO UPDATE SET
            descricao = EXCLUDED.descricao,
            base_normativa = EXCLUDED.base_normativa,
            contrapartida_obrigatoria = EXCLUDED.contrapartida_obrigatoria,
            ativo = TRUE;
        """
    )


def downgrade() -> None:
    op.execute(
        """
        DELETE FROM catalogo_vedacao
        WHERE codigo IN (
            'MAN_I', 'MAN_II', 'MAN_III', 'MAN_IV', 'MAN_V', 'MAN_VI', 'MAN_VII',
            'MAN_VIII', 'MAN_IX', 'MAN_X', 'MAN_XI', 'MAN_XII', 'MAN_XIII', 'MAN_XIV',
            'MAN_XV', 'MAN_XVI', 'MAN_XVII', 'MAN_XVIII', 'MAN_XIX',
            'NEPOTISMO', 'REMARCACAO_BAGAGEM', 'TAXA_GERENCIAMENTO'
        );

        UPDATE catalogo_vedacao
        SET ativo = TRUE
        WHERE codigo LIKE 'VED_%';

        ALTER TABLE catalogo_vedacao
            DROP COLUMN IF EXISTS ativo,
            ALTER COLUMN codigo TYPE VARCHAR(16);

        ALTER TABLE despesa_vedacao_checklist
            ALTER COLUMN vedacao_codigo TYPE VARCHAR(16);
        """
    )
