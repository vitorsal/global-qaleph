"""onda6_66_integridade_referencial_eixos

Onda 2 (M6): UNIQUE (rede_id, ies) em diagnostico_ies; catálogo ppg_rede;
FKs das 93 colunas (NOT VALID); padronização de tema_id; arquivos.rede_id;
unicidade global de coordenador em projeto; CHECKs de ORCID/Lattes/auditoria
e UNIQUE (google_id) em usuarios.

Revision ID: 36a2d1b2c3e4
Revises: 35f1c0a1b2d3
Create Date: 2026-11-20 19:50:00.000000
"""

from collections.abc import Sequence

from alembic import op

revision: str = "36a2d1b2c3e4"
down_revision: str | Sequence[str] | None = "35f1c0a1b2d3"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_FK03_IES_COLS: list[tuple[str, str]] = [
    ("eventos_iah", "instituicao_id"),
    ("presencas_estrangeiros", "instituicao_id"),
    ("projetos_cooperacao_academica", "instituicao_id"),
    ("acordos_cooperacao", "instituicao_id"),
    ("cotutelas_dupla_titulacao", "instituicao_id"),
    ("bancas_internacionais", "instituicao_id"),
    ("redes_internacionais", "instituicao_id"),
    ("visibilidade_internacional", "instituicao_id"),
    ("disciplinas_ioc", "instituicao_id"),
    ("iniciativas_ioc", "instituicao_id"),
    ("membros_comite", "instituicao_id"),
    ("acoes_comunicacao", "instituicao_id"),
    ("compartilhamento_infraestrutura", "ies_cedente_id"),
    ("compartilhamento_infraestrutura", "ies_beneficiaria_id"),
    ("parceiros_nao_academicos", "instituicao_id"),
    ("producoes_impacto_sociedade", "instituicao_id"),
    ("diagnostico_mobilidade", "instituicao_id"),
    ("bolsas_mobilidade", "instituicao_id"),
    ("missoes_trabalho", "instituicao_id"),
    ("riscos", "instituicao_id"),
    ("despesas", "instituicao_id"),
    ("acolhimento_iah", "instituicao_id"),
    ("orcamento", "instituicao_id"),
    ("producoes_intelectuais", "instituicao_id"),
]

_FK04_TEMA_TABLES: list[str] = [
    "eventos_iah",
    "presencas_estrangeiros",
    "projetos_cooperacao_academica",
    "acordos_cooperacao",
    "cotutelas_dupla_titulacao",
    "bancas_internacionais",
    "redes_internacionais",
    "visibilidade_internacional",
    "disciplinas_ioc",
    "iniciativas_ioc",
    "membros_comite",
    "marcos_governanca",
    "acoes_comunicacao",
    "compartilhamento_infraestrutura",
    "parceiros_nao_academicos",
    "producoes_impacto_sociedade",
    "dimensao_indicador",
    "diagnostico_mobilidade",
    "bolsas_mobilidade",
    "missoes_trabalho",
    "riscos",
    "reunioes",
    "termos",
    "despesas",
    "repasses",
    "comunicacao_ppgs",
    "acolhimento_iah",
    "propriedade_intelectual",
    "documentos",
    "editais_internos",
    "beneficiarios",
    "orcamento",
    "contrapartidas",
    "faps",
    "devolucoes",
    "producoes_intelectuais",
    "projeto",
    "relatorios_prestacao_contas",
]

_FK05_PPG_TABLES: list[str] = [
    "presencas_estrangeiros",
    "projetos_cooperacao_academica",
    "acordos_cooperacao",
    "cotutelas_dupla_titulacao",
    "bancas_internacionais",
    "redes_internacionais",
    "visibilidade_internacional",
    "disciplinas_ioc",
    "iniciativas_ioc",
    "membros_comite",
    "bolsas_mobilidade",
    "producoes_intelectuais",
]

_FK07_PROJETO_COLS: list[tuple[str, str]] = [
    ("bolsas_mobilidade", "projeto_id"),
    ("missoes_trabalho", "projeto_id"),
    ("propriedade_intelectual", "projeto_id"),
    ("bolsas_cotas", "projeto_id"),
    ("bolsas_cotas", "alocacao_projeto_id"),
]


def _add_fk_not_valid(table: str, constraint: str, sql_def: str) -> None:
    op.execute(
        f"""
        ALTER TABLE {table} DROP CONSTRAINT IF EXISTS {constraint};
        ALTER TABLE {table} ADD CONSTRAINT {constraint} {sql_def} NOT VALID;
        """
    )


def upgrade() -> None:
    # 1. FK-01: redes / painel_config / auditoria / diagnostico_ies
    _add_fk_not_valid(
        "painel_config",
        "fk_painel_config_rede",
        "FOREIGN KEY (rede_id) REFERENCES redes(id) ON DELETE RESTRICT",
    )
    _add_fk_not_valid(
        "diagnostico_ies",
        "fk_diagnostico_ies_rede",
        "FOREIGN KEY (rede_id) REFERENCES painel_config(rede_id) ON DELETE CASCADE",
    )
    _add_fk_not_valid(
        "auditoria_mutacao",
        "fk_auditoria_mutacao_rede",
        "FOREIGN KEY (rede_id) REFERENCES painel_config(rede_id) ON DELETE RESTRICT",
    )
    _add_fk_not_valid(
        "auditoria_acesso_dados",
        "fk_auditoria_acesso_dados_rede",
        "FOREIGN KEY (rede_id) REFERENCES painel_config(rede_id) ON DELETE RESTRICT",
    )

    # 2. FK-02: auditoria polimórfica (CHECK UUID + índices)
    op.execute(
        """
        ALTER TABLE auditoria_mutacao DROP CONSTRAINT IF EXISTS ck_auditoria_mutacao_registro_uuid;
        ALTER TABLE auditoria_mutacao ADD CONSTRAINT ck_auditoria_mutacao_registro_uuid CHECK (
            registro_id IS NULL OR registro_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        ) NOT VALID;
        CREATE INDEX IF NOT EXISTS ix_auditoria_mutacao_tabela_registro
            ON auditoria_mutacao (tabela, registro_id);

        ALTER TABLE auditoria_acesso_dados DROP CONSTRAINT IF EXISTS ck_auditoria_acesso_registro_uuid;
        ALTER TABLE auditoria_acesso_dados ADD CONSTRAINT ck_auditoria_acesso_registro_uuid CHECK (
            registro_id IS NULL OR registro_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        ) NOT VALID;
        CREATE INDEX IF NOT EXISTS ix_auditoria_acesso_tabela_registro
            ON auditoria_acesso_dados (tabela, registro_id);
        """
    )

    # 3. FK-03: UNIQUE (rede_id, ies) em diagnostico_ies + membros_comite.rede_id + 24 FKs compostas
    op.execute(
        """
        CREATE UNIQUE INDEX IF NOT EXISTS uq_diagnostico_ies_rede_ies
            ON diagnostico_ies (rede_id, ies);

        ALTER TABLE membros_comite
            ADD COLUMN IF NOT EXISTS rede_id VARCHAR;
        UPDATE membros_comite mc
        SET rede_id = c.rede_id
        FROM comites c
        WHERE mc.comite_id = c.id AND mc.rede_id IS NULL;
        """
    )
    for tbl, col in _FK03_IES_COLS:
        _add_fk_not_valid(
            tbl,
            f"fk_{tbl}_{col}_ies",
            f"FOREIGN KEY (rede_id, {col}) REFERENCES diagnostico_ies(rede_id, ies) ON UPDATE CASCADE",
        )

    # 4. FK-04 e FRM-11: UNIQUE (rede_id, nome) em tema + 38 FKs compostas (rede_id, tema_id)
    op.execute(
        """
        CREATE UNIQUE INDEX IF NOT EXISTS uq_tema_rede_nome
            ON tema (rede_id, nome);
        """
    )
    for tbl in _FK04_TEMA_TABLES:
        _add_fk_not_valid(
            tbl,
            f"fk_{tbl}_tema_id",
            "FOREIGN KEY (rede_id, tema_id) REFERENCES tema(rede_id, nome) ON UPDATE CASCADE",
        )

    # 5. FK-05 e DOC-21: catálogo ppg_rede + 12 FKs compostas + projeto.ppg_vinculado
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS ppg_rede (
            rede_id VARCHAR NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            codigo_ppg VARCHAR NOT NULL,
            ies VARCHAR,
            nome_ppg VARCHAR,
            nota_capes VARCHAR(16),
            criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            PRIMARY KEY (rede_id, codigo_ppg)
        );
        INSERT INTO ppg_rede (rede_id, codigo_ppg, ies, nome_ppg, nota_capes)
        SELECT DISTINCT ON (rede_id, codigo_ppg)
            rede_id,
            codigo_ppg,
            ies,
            nome_ppg,
            nota
        FROM tema_ppg
        WHERE codigo_ppg IS NOT NULL AND btrim(codigo_ppg) <> ''
        ON CONFLICT (rede_id, codigo_ppg) DO NOTHING;
        """
    )
    for tbl in _FK05_PPG_TABLES:
        _add_fk_not_valid(
            tbl,
            f"fk_{tbl}_ppg_id",
            "FOREIGN KEY (rede_id, ppg_id) REFERENCES ppg_rede(rede_id, codigo_ppg) ON UPDATE CASCADE",
        )
    _add_fk_not_valid(
        "projeto",
        "fk_projeto_ppg_vinculado",
        "FOREIGN KEY (rede_id, ppg_vinculado) REFERENCES ppg_rede(rede_id, codigo_ppg) ON UPDATE CASCADE",
    )

    # 6. FK-06: bolsas_mobilidade.beneficiario_id -> UUID FK beneficiarios(id)
    op.execute(
        """
        ALTER TABLE bolsas_mobilidade
            ALTER COLUMN beneficiario_id TYPE UUID
            USING CASE
                WHEN beneficiario_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                THEN beneficiario_id::uuid
                ELSE NULL
            END;
        """
    )
    _add_fk_not_valid(
        "bolsas_mobilidade",
        "fk_bolsas_mobilidade_beneficiario",
        "FOREIGN KEY (beneficiario_id) REFERENCES beneficiarios(id) ON DELETE SET NULL",
    )

    # 7. FK-07: projeto_id / alocacao_projeto_id -> projeto(id)
    for tbl, col in _FK07_PROJETO_COLS:
        _add_fk_not_valid(
            tbl,
            f"fk_{tbl}_{col}",
            f"FOREIGN KEY ({col}) REFERENCES projeto(id) ON DELETE SET NULL",
        )

    # 8. FK-11 e FK-12: CHECKs regex ORCID e Lattes em beneficiarios
    op.execute(
        """
        ALTER TABLE beneficiarios DROP CONSTRAINT IF EXISTS ck_beneficiarios_orcid_regex;
        ALTER TABLE beneficiarios ADD CONSTRAINT ck_beneficiarios_orcid_regex CHECK (
            orcid_id IS NULL OR btrim(orcid_id) = '' OR orcid_id ~ '^\\d{4}-\\d{4}-\\d{4}-\\d{3}[\\dX]$'
        ) NOT VALID;

        ALTER TABLE beneficiarios DROP CONSTRAINT IF EXISTS ck_beneficiarios_lattes_regex;
        ALTER TABLE beneficiarios ADD CONSTRAINT ck_beneficiarios_lattes_regex CHECK (
            lattes_id IS NULL OR btrim(lattes_id) = '' OR lattes_id ~ '^\\d{16}$'
        ) NOT VALID;
        """
    )

    # 9. FK-13: tema.coordenador_id -> UUID FK membros_comite(id)
    op.execute(
        """
        ALTER TABLE tema
            ALTER COLUMN coordenador_id TYPE UUID
            USING CASE
                WHEN coordenador_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                THEN coordenador_id::uuid
                ELSE NULL
            END;
        """
    )
    _add_fk_not_valid(
        "tema",
        "fk_tema_coordenador",
        "FOREIGN KEY (coordenador_id) REFERENCES membros_comite(id) ON DELETE SET NULL",
    )

    # 10. FK-14: usuarios.google_id UNIQUE parcial
    op.execute(
        """
        CREATE UNIQUE INDEX IF NOT EXISTS uq_usuarios_google_id
            ON usuarios (google_id)
            WHERE google_id IS NOT NULL AND btrim(google_id) <> '';
        """
    )

    # 11. arquivos.rede_id (TEN-20)
    op.execute(
        """
        ALTER TABLE arquivos
            ADD COLUMN IF NOT EXISTS rede_id VARCHAR REFERENCES painel_config(rede_id) ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS ix_arquivos_rede_id
            ON arquivos (rede_id);
        """
    )

    # 12. DOC-22: unicidade global de coordenador em projeto ativo
    op.execute(
        """
        ALTER TABLE projeto
            ADD COLUMN IF NOT EXISTS coordenador_cpf_hash VARCHAR(64);
        CREATE UNIQUE INDEX IF NOT EXISTS uq_projeto_coordenador_global
            ON projeto (coordenador_cpf_hash)
            WHERE coordenador_cpf_hash IS NOT NULL AND status = 'ativo';
        """
    )


def downgrade() -> None:
    op.execute(
        """
        DROP INDEX IF EXISTS uq_projeto_coordenador_global;
        ALTER TABLE projeto DROP COLUMN IF EXISTS coordenador_cpf_hash;
        DROP INDEX IF EXISTS ix_arquivos_rede_id;
        ALTER TABLE arquivos DROP COLUMN IF EXISTS rede_id;
        DROP INDEX IF EXISTS uq_usuarios_google_id;
        ALTER TABLE tema DROP CONSTRAINT IF EXISTS fk_tema_coordenador;
        ALTER TABLE tema ALTER COLUMN coordenador_id TYPE VARCHAR USING coordenador_id::text;
        ALTER TABLE beneficiarios DROP CONSTRAINT IF EXISTS ck_beneficiarios_lattes_regex;
        ALTER TABLE beneficiarios DROP CONSTRAINT IF EXISTS ck_beneficiarios_orcid_regex;
        """
    )
    for tbl, col in _FK07_PROJETO_COLS:
        op.execute(f"ALTER TABLE {tbl} DROP CONSTRAINT IF EXISTS fk_{tbl}_{col};")

    op.execute(
        """
        ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS fk_bolsas_mobilidade_beneficiario;
        ALTER TABLE bolsas_mobilidade ALTER COLUMN beneficiario_id TYPE VARCHAR USING beneficiario_id::text;
        """
    )
    op.execute("ALTER TABLE projeto DROP CONSTRAINT IF EXISTS fk_projeto_ppg_vinculado;")
    for tbl in _FK05_PPG_TABLES:
        op.execute(f"ALTER TABLE {tbl} DROP CONSTRAINT IF EXISTS fk_{tbl}_ppg_id;")
    op.execute("DROP TABLE IF EXISTS ppg_rede;")

    for tbl in _FK04_TEMA_TABLES:
        op.execute(f"ALTER TABLE {tbl} DROP CONSTRAINT IF EXISTS fk_{tbl}_tema_id;")
    op.execute("DROP INDEX IF EXISTS uq_tema_rede_nome;")

    for tbl, col in _FK03_IES_COLS:
        op.execute(f"ALTER TABLE {tbl} DROP CONSTRAINT IF EXISTS fk_{tbl}_{col}_ies;")
    op.execute("ALTER TABLE membros_comite DROP COLUMN IF EXISTS rede_id;")
    op.execute("DROP INDEX IF EXISTS uq_diagnostico_ies_rede_ies;")

    op.execute(
        """
        DROP INDEX IF EXISTS ix_auditoria_acesso_tabela_registro;
        ALTER TABLE auditoria_acesso_dados DROP CONSTRAINT IF EXISTS ck_auditoria_acesso_registro_uuid;
        DROP INDEX IF EXISTS ix_auditoria_mutacao_tabela_registro;
        ALTER TABLE auditoria_mutacao DROP CONSTRAINT IF EXISTS ck_auditoria_mutacao_registro_uuid;
        ALTER TABLE auditoria_acesso_dados DROP CONSTRAINT IF EXISTS fk_auditoria_acesso_dados_rede;
        ALTER TABLE auditoria_mutacao DROP CONSTRAINT IF EXISTS fk_auditoria_mutacao_rede;
        ALTER TABLE diagnostico_ies DROP CONSTRAINT IF EXISTS fk_diagnostico_ies_rede;
        ALTER TABLE painel_config DROP CONSTRAINT IF EXISTS fk_painel_config_rede;
        """
    )
