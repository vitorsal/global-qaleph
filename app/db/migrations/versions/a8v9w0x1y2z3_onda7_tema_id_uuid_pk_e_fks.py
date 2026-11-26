"""onda7_tema_id_uuid_pk_e_fks

Migra `tema` de chave primária composta `(nome, rede_id)` para chave técnica
`id UUID PRIMARY KEY`, mantendo `UNIQUE (rede_id, nome)` (`uq_tema_rede_nome`),
e converte todas as referências de tema (`tema_id` em 40 tabelas + adição de
`tema_id UUID` em `plano_acao` e `tema_ppg`) para `UUID REFERENCES tema(id)`.

Recria as 5 views SQL dependentes (`bolsas`, `view_membros_usuarios`,
`vw_cobertura_beneficiarios_ies`, `vw_cota_producao_intelectual`,
`vw_analitico_temas_estrategicos`).

Revision ID: a8v9w0x1y2z3
Revises: z7u8v9w0x1y2
Create Date: 2026-11-26 08:15:00.000000
"""

from collections.abc import Sequence

from alembic import op


revision: str = "a8v9w0x1y2z3"
down_revision: str | Sequence[str] | None = "z7u8v9w0x1y2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_TEMA_NULLABLE_TABLES: tuple[str, ...] = (
    "acoes_comunicacao",
    "acolhimento_iah",
    "acordos_cooperacao",
    "bancas_internacionais",
    "beneficiarios",
    "bolsas_mobilidade",
    "compartilhamento_infraestrutura",
    "comunicacao_ppgs",
    "contrapartidas",
    "cotutelas_dupla_titulacao",
    "despesas",
    "devolucoes",
    "diagnostico_mobilidade",
    "dimensao_indicador",
    "disciplinas_ioc",
    "documentos",
    "editais_internos",
    "eventos_iah",
    "faps",
    "iniciativas_ioc",
    "marcos_governanca",
    "membros_comite",
    "membros_rede",
    "missoes_trabalho",
    "orcamento",
    "pedidos",
    "presencas_estrangeiros",
    "producoes_impacto_sociedade",
    "projetos_cooperacao_academica",
    "propriedade_intelectual",
    "redes_internacionais",
    "relatorios_prestacao_contas",
    "repasses",
    "reunioes",
    "riscos",
    "termos",
    "visibilidade_internacional",
)

_TEMA_NOT_NULL_TABLES: tuple[str, ...] = (
    "parceiros_nao_academicos",
    "producoes_intelectuais",
    "projeto",
)

_ALL_TEMA_ID_TABLES: tuple[str, ...] = _TEMA_NULLABLE_TABLES + _TEMA_NOT_NULL_TABLES

_DROP_VIEWS_SQL = """
DROP VIEW IF EXISTS bolsas CASCADE;
DROP VIEW IF EXISTS view_membros_usuarios CASCADE;
DROP VIEW IF EXISTS vw_cobertura_beneficiarios_ies CASCADE;
DROP VIEW IF EXISTS vw_cota_producao_intelectual CASCADE;
DROP VIEW IF EXISTS vw_analitico_temas_estrategicos CASCADE;
"""

_RECREATE_VIEWS_SQL = """
CREATE OR REPLACE VIEW bolsas AS
SELECT id,
    rede_id,
    instituicao_id,
    beneficiario_id,
    beneficiario_nome,
    modalidade,
    duracao_meses,
    duracao_dias,
    tipo_fluxo,
    pais_destino,
    data_inicio,
    data_fim,
    status,
    valor_mensal,
    tema_id,
    projeto_id,
    origem_registro,
    criado_em,
    atualizado_em,
    ano,
    arquivo_id,
    categoria_beneficiario,
    pais_origem,
    continente,
    is_brics,
    com_acordo,
    acordo_id,
    ppg_id,
    fonte_recurso,
    criado_por,
    atualizado_por,
    edital_interno_id,
    declaracao_ausencia_parentesco,
    valor_mensalidade,
    valor_auxilio_deslocamento,
    valor_auxilio_instalacao,
    valor_seguro_saude,
    valor_adicional_localidade,
    is_cidade_alto_custo,
    moeda,
    taxa_conversao,
    valor_total_concessao,
    qtd_periodos_fracionamento,
    duracao_acumulada_meses,
    bolsa_origem_id,
    data_retorno_brasil,
    intersticio_inicio,
    intersticio_fim,
    declaracao_nao_acumulacao,
    data_suspensao,
    data_retomada,
    motivo_suspensao,
    formato,
    finalidade_capacitacao,
    qtd_dependentes,
    valor_adicional_dependente_mensal,
    valor_adicional_dependente_deslocamento,
    valor_adicional_dependente_instalacao,
    valor_adicional_dependente_seguro,
    data_retorno_previsto,
    situacao_retorno,
    intersticio_adiado_ate,
    janela,
    situacao_selecao
FROM bolsas_mobilidade;

CREATE OR REPLACE VIEW view_membros_usuarios AS
SELECT u.id AS usuario_id,
    u.email,
    u.nome,
    u.foto,
    u.plataforma,
    m.rede_id,
    r.nome AS rede_nome,
    m.papel,
    m.ativo,
    m.ies_origem,
    m.tema_id,
    m.projeto_id,
    r.config ->> 'ies_coordenadora'::text AS ies_coordenadora,
    r.config ->> 'contrato_fim'::text AS contrato_fim
FROM usuarios u
LEFT JOIN membros_rede m ON m.email::text = lower(u.email::text)
LEFT JOIN redes r ON r.id::text = m.rede_id::text;

CREATE OR REPLACE VIEW vw_cobertura_beneficiarios_ies AS
SELECT rede_id,
    instituicao_id,
    tema_id,
    count(*) FILTER (WHERE origem = 'bolsa'::text) AS bolsas,
    count(*) FILTER (WHERE origem = 'missao'::text) AS missoes,
    count(DISTINCT beneficiario_chave) FILTER (WHERE beneficiario_chave IS NOT NULL) AS beneficiarios_distintos,
    count(*) FILTER (WHERE origem = 'bolsa'::text AND tipo_fluxo::text = 'IN'::text) AS bolsas_in,
    count(*) FILTER (WHERE origem = 'bolsa'::text AND tipo_fluxo::text = 'OUT'::text) AS bolsas_out,
    count(*) FILTER (WHERE origem = 'missao'::text AND tipo_fluxo::text = 'IN'::text) AS missoes_in,
    count(*) FILTER (WHERE origem = 'missao'::text AND tipo_fluxo::text = 'OUT'::text) AS missoes_out,
    count(*) AS total_acoes
FROM (
    SELECT bolsas_mobilidade.rede_id,
        bolsas_mobilidade.instituicao_id,
        bolsas_mobilidade.tema_id,
        'bolsa'::text AS origem,
        bolsas_mobilidade.tipo_fluxo,
        COALESCE(bolsas_mobilidade.beneficiario_id::text, NULLIF(btrim(bolsas_mobilidade.beneficiario_nome::text), ''::text)) AS beneficiario_chave
    FROM bolsas_mobilidade
    UNION ALL
    SELECT missoes_trabalho.rede_id,
        missoes_trabalho.instituicao_id,
        missoes_trabalho.tema_id,
        'missao'::text AS origem,
        missoes_trabalho.tipo_fluxo,
        COALESCE(missoes_trabalho.membro_comite_id::text, NULLIF(btrim(missoes_trabalho.membro_nome::text), ''::text)) AS beneficiario_chave
    FROM missoes_trabalho
    WHERE missoes_trabalho.instituicao_id IS NOT NULL
) sub
GROUP BY rede_id, instituicao_id, tema_id;

CREATE OR REPLACE VIEW vw_cota_producao_intelectual AS
SELECT rede_id,
    tema_id,
    instituicao_id,
    count(*) FILTER (WHERE NOT is_destaque_impacto) AS qtd_amostra,
    count(*) FILTER (WHERE is_destaque_impacto) AS qtd_destaques
FROM producoes_intelectuais
WHERE fase_projeto::text = 'DIAGNOSTICO_2017_2024'::text
GROUP BY rede_id, tema_id, instituicao_id;

CREATE OR REPLACE VIEW vw_analitico_temas_estrategicos AS
SELECT t.rede_id,
    t.id AS tema_id,
    t.nome AS tema_nome,
    t.numero,
    COALESCE(pa.total_acoes, 0::bigint) AS total_acoes,
    COALESCE(pa.progresso_medio, 0::numeric) AS progresso_medio_acoes,
    COALESCE(orc.aprovado, 0::numeric) AS orcamento_aprovado,
    COALESCE(orc.executado, 0::numeric) AS orcamento_executado,
    COALESCE(prod.total_producoes, 0::bigint) AS total_producoes,
    COALESCE(prod.total_destaques, 0::bigint) AS total_destaques,
    COALESCE(bol.total_bolsas, 0::bigint) AS total_bolsas_mobilidade,
    COALESCE(ac.total_acordos, 0::bigint) AS total_acordos_cooperacao,
    COALESCE(imp.total_entregas_impacto, 0::bigint) AS total_entregas_impacto
FROM tema t
LEFT JOIN (
    SELECT rede_id,
        tema_id,
        count(*) AS total_acoes,
        round(avg(COALESCE(progresso, 0)), 2) AS progresso_medio
    FROM plano_acao
    GROUP BY rede_id, tema_id
) pa ON pa.tema_id = t.id
LEFT JOIN (
    SELECT rede_id,
        tema_id,
        sum(COALESCE(aprovado, 0::numeric)) AS aprovado,
        sum(COALESCE(executado, 0::numeric)) AS executado
    FROM orcamento
    WHERE tema_id IS NOT NULL
    GROUP BY rede_id, tema_id
) orc ON orc.tema_id = t.id
LEFT JOIN (
    SELECT rede_id,
        tema_id,
        count(*) AS total_producoes,
        count(*) FILTER (WHERE is_destaque_impacto IS TRUE) AS total_destaques
    FROM producoes_intelectuais
    WHERE tema_id IS NOT NULL
    GROUP BY rede_id, tema_id
) prod ON prod.tema_id = t.id
LEFT JOIN (
    SELECT rede_id,
        tema_id,
        count(*) AS total_bolsas
    FROM bolsas_mobilidade
    WHERE tema_id IS NOT NULL
    GROUP BY rede_id, tema_id
) bol ON bol.tema_id = t.id
LEFT JOIN (
    SELECT rede_id,
        tema_id,
        count(*) AS total_acordos
    FROM acordos_cooperacao
    WHERE tema_id IS NOT NULL
    GROUP BY rede_id, tema_id
) ac ON ac.tema_id = t.id
LEFT JOIN (
    SELECT rede_id,
        tema_id,
        count(*) AS total_entregas_impacto
    FROM producoes_impacto_sociedade
    WHERE tema_id IS NOT NULL
    GROUP BY rede_id, tema_id
) imp ON imp.tema_id = t.id;
"""


def upgrade() -> None:
    op.execute(_DROP_VIEWS_SQL)

    # 1. Remove todas as FKs antigas baseadas em (rede_id, nome)
    for tbl in _ALL_TEMA_ID_TABLES:
        op.execute(f"ALTER TABLE {tbl} DROP CONSTRAINT IF EXISTS fk_{tbl}_tema_id;")

    # 2. Adiciona `id UUID PRIMARY KEY` em `tema` e preserva unicidade por (rede_id, nome)
    op.execute(
        """
        ALTER TABLE tema ADD COLUMN IF NOT EXISTS id UUID;
        UPDATE tema SET id = gen_random_uuid() WHERE id IS NULL;
        ALTER TABLE tema ALTER COLUMN id SET NOT NULL;
        ALTER TABLE tema ALTER COLUMN id SET DEFAULT gen_random_uuid();
        ALTER TABLE tema DROP CONSTRAINT IF EXISTS tema_pkey;
        ALTER TABLE tema ADD CONSTRAINT tema_pkey PRIMARY KEY (id);
        CREATE UNIQUE INDEX IF NOT EXISTS uq_tema_rede_nome ON tema (rede_id, nome);
        """
    )

    # 3. `plano_acao` e `tema_ppg`: passam a vincular via `tema_id UUID REFERENCES tema(id) ON DELETE CASCADE`
    op.execute(
        """
        ALTER TABLE plano_acao ADD COLUMN IF NOT EXISTS tema_id UUID;
        UPDATE plano_acao p
        SET tema_id = t.id
        FROM tema t
        WHERE p.tema_id IS NULL
          AND t.rede_id = p.rede_id
          AND LOWER(BTRIM(t.nome)) = LOWER(BTRIM(p.tema_nome));
        ALTER TABLE plano_acao ALTER COLUMN tema_nome DROP NOT NULL;
        ALTER TABLE plano_acao ALTER COLUMN tema_id SET NOT NULL;
        ALTER TABLE plano_acao DROP CONSTRAINT IF EXISTS fk_plano_acao_tema_id;
        ALTER TABLE plano_acao
            ADD CONSTRAINT fk_plano_acao_tema_id
            FOREIGN KEY (tema_id) REFERENCES tema(id) ON DELETE CASCADE;

        DROP INDEX IF EXISTS uq_tema_ppg_codigo_rede;
        ALTER TABLE tema_ppg ADD COLUMN IF NOT EXISTS tema_id UUID;
        UPDATE tema_ppg p
        SET tema_id = t.id
        FROM tema t
        WHERE p.tema_id IS NULL
          AND t.rede_id = p.rede_id
          AND LOWER(BTRIM(t.nome)) = LOWER(BTRIM(p.tema_nome));
        ALTER TABLE tema_ppg ALTER COLUMN tema_nome DROP NOT NULL;
        ALTER TABLE tema_ppg ALTER COLUMN tema_id SET NOT NULL;
        ALTER TABLE tema_ppg DROP CONSTRAINT IF EXISTS fk_tema_ppg_tema_id;
        ALTER TABLE tema_ppg
            ADD CONSTRAINT fk_tema_ppg_tema_id
            FOREIGN KEY (tema_id) REFERENCES tema(id) ON DELETE CASCADE;
        CREATE UNIQUE INDEX IF NOT EXISTS uq_tema_ppg_codigo_rede
            ON tema_ppg (rede_id, codigo_ppg, tema_id);
        """
    )

    # 4. Converte `tema_id` das 40 tabelas de VARCHAR -> UUID + FK para `tema(id)`
    for tbl in _ALL_TEMA_ID_TABLES:
        on_delete = "RESTRICT" if tbl in _TEMA_NOT_NULL_TABLES else "SET NULL"
        op.execute(
            f"""
            UPDATE {tbl} x
            SET tema_id = t.id::text
            FROM tema t
            WHERE x.tema_id IS NOT NULL
              AND t.rede_id = x.rede_id
              AND LOWER(BTRIM(t.nome)) = LOWER(BTRIM(x.tema_id));

            ALTER TABLE {tbl}
                ALTER COLUMN tema_id TYPE UUID
                USING CASE
                    WHEN tema_id ~* '^[0-9a-f]{{8}}-[0-9a-f]{{4}}-[0-9a-f]{{4}}-[0-9a-f]{{4}}-[0-9a-f]{{12}}$'
                    THEN tema_id::uuid
                    ELSE NULL
                END;

            ALTER TABLE {tbl}
                ADD CONSTRAINT fk_{tbl}_tema_id
                FOREIGN KEY (tema_id) REFERENCES tema(id) ON DELETE {on_delete};
            """
        )

    op.execute(_RECREATE_VIEWS_SQL)


def downgrade() -> None:
    op.execute(_DROP_VIEWS_SQL)

    for tbl in _ALL_TEMA_ID_TABLES:
        op.execute(f"ALTER TABLE {tbl} DROP CONSTRAINT IF EXISTS fk_{tbl}_tema_id;")
        op.execute(
            f"""
            ALTER TABLE {tbl}
                ALTER COLUMN tema_id TYPE VARCHAR USING tema_id::text;
            UPDATE {tbl} x
            SET tema_id = t.nome
            FROM tema t
            WHERE x.tema_id = t.id::text;
            """
        )

    op.execute(
        """
        DROP INDEX IF EXISTS uq_tema_ppg_codigo_rede;
        ALTER TABLE tema_ppg DROP CONSTRAINT IF EXISTS fk_tema_ppg_tema_id;
        UPDATE tema_ppg p SET tema_nome = t.nome FROM tema t WHERE p.tema_id = t.id AND p.tema_nome IS NULL;
        ALTER TABLE tema_ppg DROP COLUMN IF EXISTS tema_id;
        CREATE UNIQUE INDEX IF NOT EXISTS uq_tema_ppg_codigo_rede
            ON tema_ppg (rede_id, codigo_ppg, tema_nome);

        ALTER TABLE plano_acao DROP CONSTRAINT IF EXISTS fk_plano_acao_tema_id;
        UPDATE plano_acao p SET tema_nome = t.nome FROM tema t WHERE p.tema_id = t.id AND p.tema_nome IS NULL;
        ALTER TABLE plano_acao DROP COLUMN IF EXISTS tema_id;

        ALTER TABLE tema DROP CONSTRAINT IF EXISTS tema_pkey;
        ALTER TABLE tema DROP COLUMN IF EXISTS id;
        ALTER TABLE tema ADD CONSTRAINT tema_pkey PRIMARY KEY (nome, rede_id);
        """
    )

    for tbl in _ALL_TEMA_ID_TABLES:
        if tbl in ("membros_rede", "pedidos"):
            continue
        op.execute(
            f"""
            ALTER TABLE {tbl}
                ADD CONSTRAINT fk_{tbl}_tema_id
                FOREIGN KEY (rede_id, tema_id) REFERENCES tema(rede_id, nome) ON UPDATE CASCADE;
            """
        )
