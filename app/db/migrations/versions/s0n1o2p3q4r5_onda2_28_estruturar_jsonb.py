"""onda2_28_estruturar_jsonb

Onda 2.8 — **J-01, J-05 e Seção 3.4**: tira do JSONB livre o que carrega dado
normativo e apaga o que já foi substituído por estrutura relacional.

1. **J-01 (Alta)** — `repasse_parcelas` existe fisicamente desde
   `32c8f7e8f9a0` e nunca teve modelo ORM. Recebe as colunas que faltavam para
   acomodar as duas listas JSONB de `repasses` e os dados de
   `repasses.cronograma_desembolso` e `repasses.parcelas` são copiados para
   lá. As duas colunas JSONB **não** são removidas: `orcamento_service` ainda
   lê e grava nelas, e reapontar o serviço é da Onda 3. O plano pede "migrar"
   para elas e "migrar e remover" só para os 11 legados.

   As duas listas convivem numa só tabela, como o plano determina, e a coluna
   `tipo` as distingue: `cronograma` é previsão por exercício (Edital 12.1.19 e
   26.1) e `parcela` é a parcela numerada efetivamente liberada.

2. **Seção 3.4 item 13** — `diagnostico_ies.outras_redes` é o único dos 14
   JSONB indocumentados sem substituto relacional (item 5 do Edital:
   participação em outras redes). Ganha a tabela `ies_outra_rede`.

3. **Os 11 JSONB legados** são removidos: 9 de `diagnostico_ies`
   (`anuencia_proposta`, `apoio_fap`, `contrapartidas`,
   `cotutela_dupla_titulacao`, `curriculo_lingua_estrangeira`,
   `dirigente_maximo`, `integracao_sociedade_civil`, `outras_redes`, `pdi`),
   `pedidos.prestacao` e `painel_config.tecnico_capes`.

   Antes de qualquer `DROP COLUMN`, todo conteúdo não-nulo é arquivado em
   `migracao_jsonb_legado`, com tabela, coluna e registro de origem: a
   premissa da Seção 9 é zero perda, e "superseded por tabela relacional" é
   uma afirmação que precisa poder ser conferida depois do drop.
   `painel_config.tecnico_capes` também é retro-preenchido em
   `tecnico_capes_nome` / `tecnico_capes_email` quando estas estiverem vazias.

Revision ID: s0n1o2p3q4r5
Revises: r9m0n1o2p3q4
Create Date: 2026-11-25 12:10:00.000000
"""

from collections.abc import Sequence

from alembic import op


revision: str = "s0n1o2p3q4r5"
down_revision: str | Sequence[str] | None = "r9m0n1o2p3q4"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


# Os 11 JSONB legados: (tabela, coluna).
_JSONB_LEGADOS: tuple[tuple[str, str], ...] = (
    ("diagnostico_ies", "anuencia_proposta"),
    ("diagnostico_ies", "apoio_fap"),
    ("diagnostico_ies", "contrapartidas"),
    ("diagnostico_ies", "cotutela_dupla_titulacao"),
    ("diagnostico_ies", "curriculo_lingua_estrangeira"),
    ("diagnostico_ies", "dirigente_maximo"),
    ("diagnostico_ies", "integracao_sociedade_civil"),
    ("diagnostico_ies", "outras_redes"),
    ("diagnostico_ies", "pdi"),
    ("pedidos", "prestacao"),
    ("painel_config", "tecnico_capes"),
)

# Expressão que identifica a linha de origem no arquivo. `diagnostico_ies` tem
# chave composta `(rede_id, ies)` e nenhuma coluna `id`; `painel_config` é
# chaveada por `rede_id`; `pedidos` por `id`.
_CHAVE_ORIGEM = {
    "diagnostico_ies": "t.rede_id || '/' || t.ies",
    "painel_config": "t.rede_id",
}
_CHAVE_PADRAO = "t.id::text"


def upgrade() -> None:
    # ── 1. J-01: repasse_parcelas ────────────────────────────────────────────
    op.execute(
        """
        ALTER TABLE repasse_parcelas
            ADD COLUMN IF NOT EXISTS tipo VARCHAR(16) NOT NULL DEFAULT 'cronograma',
            ADD COLUMN IF NOT EXISTS ordem INTEGER,
            ADD COLUMN IF NOT EXISTS data_prevista DATE,
            ADD COLUMN IF NOT EXISTS liberada BOOLEAN NOT NULL DEFAULT FALSE,
            ADD COLUMN IF NOT EXISTS quantidade_dias INTEGER,
            ADD COLUMN IF NOT EXISTS extrato_bancario_arquivo_id UUID,
            ADD COLUMN IF NOT EXISTS relatorio_execucao_arquivo_id UUID;

        ALTER TABLE repasse_parcelas ALTER COLUMN id SET DEFAULT gen_random_uuid();

        ALTER TABLE repasse_parcelas DROP CONSTRAINT IF EXISTS ck_repasse_parcelas_tipo;
        ALTER TABLE repasse_parcelas ADD CONSTRAINT ck_repasse_parcelas_tipo
            CHECK (tipo IN ('cronograma', 'parcela'));

        ALTER TABLE repasse_parcelas DROP CONSTRAINT IF EXISTS fk_repasse_parcelas_extrato;
        ALTER TABLE repasse_parcelas ADD CONSTRAINT fk_repasse_parcelas_extrato
            FOREIGN KEY (extrato_bancario_arquivo_id) REFERENCES arquivos(id)
            ON DELETE SET NULL NOT VALID;
        ALTER TABLE repasse_parcelas DROP CONSTRAINT IF EXISTS fk_repasse_parcelas_relatorio;
        ALTER TABLE repasse_parcelas ADD CONSTRAINT fk_repasse_parcelas_relatorio
            FOREIGN KEY (relatorio_execucao_arquivo_id) REFERENCES arquivos(id)
            ON DELETE SET NULL NOT VALID;

        CREATE UNIQUE INDEX IF NOT EXISTS uq_repasse_parcelas_cronograma
            ON repasse_parcelas (repasse_id, exercicio) WHERE tipo = 'cronograma';
        CREATE UNIQUE INDEX IF NOT EXISTS uq_repasse_parcelas_ordem
            ON repasse_parcelas (repasse_id, ordem) WHERE tipo = 'parcela';

        COMMENT ON COLUMN repasse_parcelas.tipo IS
            'cronograma = previsão por exercício (repasses.cronograma_desembolso); '
            'parcela = parcela numerada (repasses.parcelas).';
        """
    )

    # Cronograma de desembolso -> linhas tipo 'cronograma'.
    op.execute(
        """
        INSERT INTO repasse_parcelas
            (repasse_id, tipo, exercicio, valor_previsto, quantidade_dias)
        SELECT r.id,
               'cronograma',
               (item->>'exercicio')::int,
               COALESCE(NULLIF(item->>'valor', '')::numeric, 0),
               NULLIF(item->>'quantidade_dias', '')::int
        FROM repasses r
        CROSS JOIN LATERAL jsonb_array_elements(r.cronograma_desembolso) AS item
        WHERE jsonb_typeof(r.cronograma_desembolso) = 'array'
          AND item->>'exercicio' ~ '^[0-9]+$'
        ON CONFLICT DO NOTHING;
        """
    )

    # Parcelas numeradas -> linhas tipo 'parcela'. `exercicio` é NOT NULL na
    # tabela física; na ausência do dado usa-se o ano do recebimento e, se nem
    # ele existir, o ano de início da vigência do repasse.
    op.execute(
        """
        INSERT INTO repasse_parcelas
            (repasse_id, tipo, exercicio, ordem, valor_previsto, valor_liberado,
             data_prevista, data_liberacao, liberada)
        SELECT r.id,
               'parcela',
               COALESCE(
                   EXTRACT(YEAR FROM NULLIF(item->>'data_recebimento', '')::date)::int,
                   EXTRACT(YEAR FROM r.vigencia_inicio)::int,
                   EXTRACT(YEAR FROM NOW())::int
               ),
               (item->>'numero')::int,
               COALESCE(NULLIF(item->>'valor', '')::numeric, 0),
               CASE WHEN (item->>'liberada')::boolean IS TRUE
                    THEN COALESCE(NULLIF(item->>'valor', '')::numeric, 0) ELSE 0 END,
               NULLIF(item->>'data_recebimento', '')::date,
               CASE WHEN (item->>'liberada')::boolean IS TRUE
                    THEN NULLIF(item->>'data_recebimento', '')::date END,
               COALESCE((item->>'liberada')::boolean, FALSE)
        FROM repasses r
        CROSS JOIN LATERAL jsonb_array_elements(r.parcelas) AS item
        WHERE jsonb_typeof(r.parcelas) = 'array'
          AND item->>'numero' ~ '^[0-9]+$'
        ON CONFLICT DO NOTHING;
        """
    )

    # ── 2. Seção 3.4 item 13: ies_outra_rede ─────────────────────────────────
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS ies_outra_rede (
            id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rede_id      VARCHAR(64) NOT NULL,
            ies          VARCHAR(64) NOT NULL,
            rede_externa VARCHAR(255) NOT NULL,
            papel        VARCHAR(64),
            tema         VARCHAR(255),
            ppg          VARCHAR(255),
            criado_em    TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS ix_ies_outra_rede_rede_ies
            ON ies_outra_rede (rede_id, ies);

        ALTER TABLE ies_outra_rede DROP CONSTRAINT IF EXISTS fk_ies_outra_rede_rede_id;
        ALTER TABLE ies_outra_rede ADD CONSTRAINT fk_ies_outra_rede_rede_id
            FOREIGN KEY (rede_id) REFERENCES painel_config(rede_id)
            ON UPDATE CASCADE ON DELETE CASCADE NOT VALID;
        ALTER TABLE ies_outra_rede DROP CONSTRAINT IF EXISTS fk_ies_outra_rede_ies;
        ALTER TABLE ies_outra_rede ADD CONSTRAINT fk_ies_outra_rede_ies
            FOREIGN KEY (rede_id, ies) REFERENCES diagnostico_ies(rede_id, ies)
            ON UPDATE CASCADE NOT VALID;

        COMMENT ON TABLE ies_outra_rede IS
            'Participação da IES em outras redes (item 5 do Edital). Substitui o JSONB '
            'diagnostico_ies.outras_redes (Seção 3.4 item 13 da auditoria).';
        """
    )

    # `outras_redes` pode ser objeto ou lista; os dois formatos são aceitos.
    op.execute(
        """
        INSERT INTO ies_outra_rede (rede_id, ies, rede_externa, papel, tema, ppg)
        SELECT d.rede_id,
               d.ies,
               COALESCE(
                   NULLIF(btrim(item->>'rede_externa'), ''),
                   NULLIF(btrim(item->>'rede'), ''),
                   NULLIF(btrim(item->>'nome'), '')
               ),
               NULLIF(btrim(item->>'papel'), ''),
               NULLIF(btrim(item->>'tema'), ''),
               COALESCE(NULLIF(btrim(item->>'ppg'), ''), NULLIF(btrim(item->>'programa'), ''))
        FROM diagnostico_ies d
        CROSS JOIN LATERAL jsonb_array_elements(
            CASE WHEN jsonb_typeof(d.outras_redes) = 'array' THEN d.outras_redes
                 WHEN jsonb_typeof(d.outras_redes) = 'object' THEN jsonb_build_array(d.outras_redes)
                 ELSE '[]'::jsonb END
        ) AS item
        WHERE d.ies IS NOT NULL
          AND COALESCE(
                  NULLIF(btrim(item->>'rede_externa'), ''),
                  NULLIF(btrim(item->>'rede'), ''),
                  NULLIF(btrim(item->>'nome'), '')
              ) IS NOT NULL;
        """
    )

    # ── 3. Arquivamento e remoção dos 11 JSONB legados ───────────────────────
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS migracao_jsonb_legado (
            id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            tabela      VARCHAR(64) NOT NULL,
            coluna      VARCHAR(64) NOT NULL,
            registro_id VARCHAR(128),
            conteudo    JSONB NOT NULL,
            migracao    VARCHAR(32) NOT NULL,
            migrado_em  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        COMMENT ON TABLE migracao_jsonb_legado IS
            'Arquivo do conteúdo dos JSONB legados removidos pela Onda 2.8. Mantido para '
            'que a substituição por tabelas relacionais possa ser conferida após o drop.';
        """
    )

    # `painel_config.tecnico_capes` -> colunas próprias, quando ainda vazias.
    op.execute(
        """
        UPDATE painel_config
        SET tecnico_capes_nome = COALESCE(
                NULLIF(btrim(tecnico_capes_nome), ''), NULLIF(btrim(tecnico_capes->>'nome'), '')
            ),
            tecnico_capes_email = COALESCE(
                NULLIF(btrim(tecnico_capes_email), ''), NULLIF(btrim(tecnico_capes->>'email'), '')
            )
        WHERE jsonb_typeof(tecnico_capes) = 'object';
        """
    )

    for tabela, coluna in _JSONB_LEGADOS:
        chave = _CHAVE_ORIGEM.get(tabela, _CHAVE_PADRAO)
        op.execute(
            f"""
            INSERT INTO migracao_jsonb_legado
                (tabela, coluna, registro_id, conteudo, migracao)
            SELECT '{tabela}', '{coluna}', {chave}, t.{coluna}, '{revision}'
            FROM {tabela} t
            WHERE t.{coluna} IS NOT NULL
              AND t.{coluna} <> 'null'::jsonb
              AND t.{coluna} <> '{{}}'::jsonb
              AND t.{coluna} <> '[]'::jsonb;

            ALTER TABLE {tabela} DROP COLUMN IF EXISTS {coluna};
            """
        )


def downgrade() -> None:
    # As colunas voltam vazias e o conteúdo é restaurado de `migracao_jsonb_legado`.
    for tabela, coluna in _JSONB_LEGADOS:
        chave = _CHAVE_ORIGEM.get(tabela, _CHAVE_PADRAO)
        op.execute(
            f"""
            ALTER TABLE {tabela} ADD COLUMN IF NOT EXISTS {coluna} JSONB;
            UPDATE {tabela} t
            SET {coluna} = a.conteudo
            FROM migracao_jsonb_legado a
            WHERE a.tabela = '{tabela}' AND a.coluna = '{coluna}'
              AND a.migracao = '{revision}'
              AND a.registro_id = {chave};
            """
        )

    op.execute(
        """
        DROP TABLE IF EXISTS ies_outra_rede;

        DELETE FROM repasse_parcelas WHERE tipo IN ('cronograma', 'parcela');
        DROP INDEX IF EXISTS uq_repasse_parcelas_ordem;
        DROP INDEX IF EXISTS uq_repasse_parcelas_cronograma;
        ALTER TABLE repasse_parcelas DROP CONSTRAINT IF EXISTS fk_repasse_parcelas_relatorio;
        ALTER TABLE repasse_parcelas DROP CONSTRAINT IF EXISTS fk_repasse_parcelas_extrato;
        ALTER TABLE repasse_parcelas DROP CONSTRAINT IF EXISTS ck_repasse_parcelas_tipo;
        ALTER TABLE repasse_parcelas
            DROP COLUMN IF EXISTS relatorio_execucao_arquivo_id,
            DROP COLUMN IF EXISTS extrato_bancario_arquivo_id,
            DROP COLUMN IF EXISTS quantidade_dias,
            DROP COLUMN IF EXISTS liberada,
            DROP COLUMN IF EXISTS data_prevista,
            DROP COLUMN IF EXISTS ordem,
            DROP COLUMN IF EXISTS tipo;
        """
    )
