"""onda2_25_dominios_financeiros

Onda 2.5 — **P-01…P-08** (Altas): campos financeiros e normativos que a API
aceitava como texto livre passam a ter domínio no banco, e a data de titulação
de doutorado deixa de ser texto.

  - `orcamento.tipo_recurso_auxpe` — classifica o recurso AUXPE (missões ×
    ações institucionais × manutenção); domínio conforme
    `OrcamentoCreate.tipo_recurso_auxpe` e a derivação em `_definir_tipo_recurso`
  - `repasses.situacao` — os 12 estágios do processo no SIPREC/SIMEC
  - `despesas.natureza_despesa` — custeio × capital (Edital 13.5-I)
  - `beneficiarios.data_titulacao_doutorado` — `VARCHAR(10)` -> `DATE`
    (Anexo I def. 31/33: Júnior ≤ 10 anos e Sênior > 10 anos de titulação
    só são apuráveis com aritmética de data)

**Dois subitens do plano ficaram de fora, por dependerem de norma ausente da
pasta** (Onda 6.1/6.3), e estão registrados no relatório da execução:

  - `devolucoes.motivo` — a taxonomia pedida é a do art. 65 I-IV da Portaria
    8/2018, cujos incisos não estão na base auditável; inventar os quatro
    valores gravaria conteúdo normativo errado num CHECK.
  - `bolsa_anexos.tipo_documento` — hoje recebe rótulos livres do formulário
    (`mobilidade_service` grava `item["label"]` truncado em 64 caracteres), de
    modo que fechar o domínio exige antes a lista da Portaria 289/2018 arts. 67
    e 96 e o mapeamento rótulo -> código; não é só uma constraint.

`beneficiarios.situacao_prestacao_contas`, também listado em 2.5, já entrou na
Onda 1.3 (`l3f4a5b6c7d8`).

Valores não convertíveis de `data_titulacao_doutorado` vão para
`migracao_referencias_invalidas` antes de serem anulados, preservando o dado.
Anos isolados ("2015"), como os gravados pelo coletor ORCID, são interpretados
como 1º de janeiro daquele ano.

Revision ID: p7k8l9m0n1o2
Revises: o6j7k8l9m0n1
Create Date: 2026-11-25 11:40:00.000000
"""

from collections.abc import Sequence

from alembic import op


revision: str = "p7k8l9m0n1o2"
down_revision: str | Sequence[str] | None = "o6j7k8l9m0n1"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


_DOMINIOS: tuple[tuple[str, str, str, str], ...] = (
    (
        "orcamento",
        "tipo_recurso_auxpe",
        "ck_orcamento_tipo_recurso_auxpe",
        "'custeio_auxpe', 'bolsas', 'ted_convenio'",
    ),
    (
        "repasses",
        "situacao",
        "ck_repasses_situacao",
        "'em_preenchimento', 'em_analise', 'em_diligencia', 'inadimplente', 'aprovado', "
        "'aprovado_com_ressalva', 'concluido', 'cobranca_administrativa', "
        "'em_cadastramento', 'em_execucao', 'rco_em_analise', 'arquivado'",
    ),
    (
        "despesas",
        "natureza_despesa",
        "ck_despesas_natureza",
        "'custeio', 'capital', 'missoes', 'bolsas'",
    ),
)


def upgrade() -> None:
    for tabela, coluna, nome, valores in _DOMINIOS:
        op.execute(
            f"""
            UPDATE {tabela} SET {coluna} = NULLIF(lower(btrim({coluna})), '')
            WHERE {coluna} IS DISTINCT FROM NULLIF(lower(btrim({coluna})), '');

            ALTER TABLE {tabela} DROP CONSTRAINT IF EXISTS {nome};
            ALTER TABLE {tabela} ADD CONSTRAINT {nome}
                CHECK ({coluna} IS NULL OR {coluna} IN ({valores})) NOT VALID;
            """
        )

    # `beneficiarios.data_titulacao_doutorado`: VARCHAR(10) -> DATE.
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS migracao_referencias_invalidas (
            id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tabela      VARCHAR(64)  NOT NULL,
            coluna      VARCHAR(64)  NOT NULL,
            registro_id VARCHAR(128),
            valor_original TEXT      NOT NULL,
            migracao    VARCHAR(32)  NOT NULL,
            migrado_em  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
        );

        -- Ano isolado (ex.: "2015", gravado pelo coletor ORCID) vira 1º de janeiro.
        UPDATE beneficiarios
        SET data_titulacao_doutorado = data_titulacao_doutorado || '-01-01'
        WHERE data_titulacao_doutorado ~ '^[0-9]{4}$';

        INSERT INTO migracao_referencias_invalidas
            (tabela, coluna, registro_id, valor_original, migracao)
        SELECT 'beneficiarios', 'data_titulacao_doutorado', b.id::text,
               b.data_titulacao_doutorado, 'p7k8l9m0n1o2'
        FROM beneficiarios b
        WHERE b.data_titulacao_doutorado IS NOT NULL
          AND btrim(b.data_titulacao_doutorado) <> ''
          AND btrim(b.data_titulacao_doutorado) !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$';

        UPDATE beneficiarios
        SET data_titulacao_doutorado = NULL
        WHERE data_titulacao_doutorado IS NOT NULL
          AND (btrim(data_titulacao_doutorado) = ''
               OR btrim(data_titulacao_doutorado) !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$');

        ALTER TABLE beneficiarios
            ALTER COLUMN data_titulacao_doutorado TYPE DATE
            USING btrim(data_titulacao_doutorado)::date;
        """
    )


def downgrade() -> None:
    op.execute(
        """
        ALTER TABLE beneficiarios
            ALTER COLUMN data_titulacao_doutorado TYPE VARCHAR(10)
            USING to_char(data_titulacao_doutorado, 'YYYY-MM-DD');
        """
    )
    for tabela, _coluna, nome, _valores in _DOMINIOS:
        op.execute(f"ALTER TABLE {tabela} DROP CONSTRAINT IF EXISTS {nome};")
