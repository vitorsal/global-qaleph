"""onda1_seguranca_tenant_lgpd

Onda 1 (Seção 9 da auditoria de conformidade CAPES — Rede GAIA):

  - 1.2 / **FK-02** (parcial, multi-tenant): FK `rede_id -> painel_config(rede_id)`
    `NOT VALID` nas 7 tabelas de escopo de rede que a radiografia apontou sem
    integridade referencial de tenant. Deliberadamente **não** aplicada em
    `auditoria_mutacao` / `auditoria_acesso_dados` (a trilha deve sobreviver ao
    expurgo da rede; essas duas já têm FK `ON DELETE RESTRICT` desde
    `36a2d1b2c3e4`) nem em `chamados` / `fila_*` (escopo `__global__`).

  - 1.3 (parte de **P-04**): CheckConstraints de domínio nos dados pessoais
    sensíveis de `beneficiarios` — `genero`, `raca_cor` (Edital 12.1.13),
    `situacao_migratoria` (Anexo XII) e `situacao_prestacao_contas`
    (Edital 28.3; Portaria 289/2018 art. 22). Espelham os domínios de
    `app/schemas/membros.py` e de `app/models/onda0_entidades.py`.

Premissa da Onda 1: zero quebra de compatibilidade com dados já cadastrados —
toda constraint entra como `NOT VALID` (padrão de `36a2d1b2c3e4`, `2e4bf3a4b5c6`
e `3a06f5e6a7c8`), validada em janela separada (Onda 2.11) após relatório de
linhas violadoras.

Revision ID: l3f4a5b6c7d8
Revises: k2f3a4b5c6d7
Create Date: 2026-11-25 10:00:00.000000
"""

from collections.abc import Sequence

from alembic import op


revision: str = "l3f4a5b6c7d8"
down_revision: str | Sequence[str] | None = "k2f3a4b5c6d7"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


# FK-02: tabelas de escopo de rede cujo `rede_id` não referenciava o tenant.
_FK02_TENANT_TABLES: tuple[str, ...] = (
    "membros_rede",
    "membros_comite",
    "notificacoes",
    "pedidos",
    "orcamento_envelopes",
    "plano_trabalho_anual",
    "solicitacoes_comite_gestor",
)

# 1.3 / P-04: domínios dos dados pessoais sensíveis de `beneficiarios`.
_CHECKS_LGPD_BENEFICIARIOS: tuple[tuple[str, str], ...] = (
    (
        "ck_beneficiarios_genero",
        "genero IS NULL OR genero IN "
        "('feminino', 'masculino', 'nao_binario', 'outro', 'nao_informado')",
    ),
    (
        "ck_beneficiarios_raca_cor",
        "raca_cor IS NULL OR raca_cor IN "
        "('branca', 'preta', 'parda', 'amarela', 'indigena', 'nao_declarado')",
    ),
    (
        "ck_beneficiarios_situacao_migratoria",
        "situacao_migratoria IS NULL OR situacao_migratoria IN ("
        "'brasileiro_nato_naturalizado', 'residencia_permanente_brasil', "
        "'visto_temporario_compativel', 'residente_exterior_sem_visto', 'nao_aplicavel')",
    ),
    (
        "ck_beneficiarios_situacao_prestacao_contas",
        "situacao_prestacao_contas IS NULL OR situacao_prestacao_contas IN "
        "('adimplente', 'pendente', 'inadimplente')",
    ),
)


def upgrade() -> None:
    # ── 1.2 / FK-02 ──────────────────────────────────────────────────────────
    # `painel_config` é o catálogo de tenants referenciado pelo restante do
    # esquema (padrão de `beneficiarios`, `termos`, `orcamento`). Antes da FK,
    # garante que todo `rede_id` já gravado tenha linha correspondente, para que
    # a constraint `NOT VALID` possa ser validada na Onda 2.11 sem descarte.
    for tabela in _FK02_TENANT_TABLES:
        op.execute(
            f"""
            INSERT INTO painel_config (rede_id, rede_nome)
            SELECT DISTINCT t.rede_id, t.rede_id
            FROM {tabela} t
            WHERE t.rede_id IS NOT NULL
              AND btrim(t.rede_id) <> ''
              AND NOT EXISTS (
                  SELECT 1 FROM painel_config pc WHERE pc.rede_id = t.rede_id
              )
            ON CONFLICT (rede_id) DO NOTHING;

            ALTER TABLE {tabela} DROP CONSTRAINT IF EXISTS fk_{tabela}_rede_id;
            ALTER TABLE {tabela} ADD CONSTRAINT fk_{tabela}_rede_id
                FOREIGN KEY (rede_id) REFERENCES painel_config(rede_id)
                ON UPDATE CASCADE ON DELETE CASCADE NOT VALID;
            """
        )

    # ── 1.3 / P-04 (LGPD) ────────────────────────────────────────────────────
    # Normaliza caixa e espaços antes do domínio: valores já gravados em
    # maiúsculas ou com espaço sobrando passam a caber na constraint, sem
    # descarte de dado pessoal declarado.
    op.execute(
        """
        UPDATE beneficiarios
        SET genero = NULLIF(lower(btrim(genero)), ''),
            raca_cor = NULLIF(lower(btrim(raca_cor)), ''),
            situacao_migratoria = NULLIF(lower(btrim(situacao_migratoria)), ''),
            situacao_prestacao_contas = NULLIF(lower(btrim(situacao_prestacao_contas)), '')
        WHERE genero IS NOT NULL
           OR raca_cor IS NOT NULL
           OR situacao_migratoria IS NOT NULL
           OR situacao_prestacao_contas IS NOT NULL;
        """
    )
    for nome, expressao in _CHECKS_LGPD_BENEFICIARIOS:
        op.execute(
            f"""
            ALTER TABLE beneficiarios DROP CONSTRAINT IF EXISTS {nome};
            ALTER TABLE beneficiarios ADD CONSTRAINT {nome}
                CHECK ({expressao}) NOT VALID;
            """
        )


def downgrade() -> None:
    for nome, _ in _CHECKS_LGPD_BENEFICIARIOS:
        op.execute(f"ALTER TABLE beneficiarios DROP CONSTRAINT IF EXISTS {nome};")
    for tabela in _FK02_TENANT_TABLES:
        op.execute(f"ALTER TABLE {tabela} DROP CONSTRAINT IF EXISTS fk_{tabela}_rede_id;")
