"""jsonb_legado_membros_notificacoes_pedidos

Cria as tabelas relacionais que substituem as coleções JSONB legadas de
`colecoes_documentos`: `membros_rede` (vínculo de acesso), `notificacoes`
(in-app) e `pedidos`. Recria `view_membros_usuarios` sobre `membros_rede`.

Não migra dados: a decisão foi descartar o conteúdo legado.

Revision ID: 2a07b8c9d0e1
Revises: 29f6a7b8c9d0
Create Date: 2026-11-20 12:00:00.000000
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "2a07b8c9d0e1"
down_revision: Union[str, Sequence[str], None] = "29f6a7b8c9d0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

PAPEIS = (
    "comite_administrativo",
    "comite_gestor",
    "coord_tema",
    "coord_projeto",
    "representante_ppg",
    "tecnico",
    "leitor",
)

VIEW_NOVA = """
CREATE VIEW view_membros_usuarios AS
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
       r.config ->> 'ies_coordenadora' AS ies_coordenadora,
       r.config ->> 'contrato_fim' AS contrato_fim
FROM usuarios u
LEFT JOIN membros_rede m ON m.email = LOWER(u.email)
LEFT JOIN redes r ON r.id = m.rede_id
"""

VIEW_ANTIGA = """
CREATE VIEW view_membros_usuarios AS
SELECT u.id AS usuario_id,
       u.email,
       u.nome,
       u.foto,
       u.plataforma,
       c.rede_id,
       r.nome AS rede_nome,
       c.dados ->> 'papel' AS papel,
       COALESCE((c.dados ->> 'ativo')::boolean, true) AS ativo,
       c.dados ->> 'ies_origem' AS ies_origem,
       c.dados ->> 'tema_id' AS tema_id,
       c.dados ->> 'projeto_id' AS projeto_id,
       r.config ->> 'ies_coordenadora' AS ies_coordenadora,
       r.config ->> 'contrato_fim' AS contrato_fim
FROM usuarios u
LEFT JOIN colecoes_documentos c
       ON c.colecao = 'membros' AND LOWER(c.dados ->> 'email') = LOWER(u.email)
LEFT JOIN redes r ON r.id = c.rede_id
"""


def _uuid_pk() -> sa.Column:
    return sa.Column(
        "id",
        postgresql.UUID(as_uuid=True),
        primary_key=True,
        server_default=sa.text("gen_random_uuid()"),
    )


def upgrade() -> None:
    op.create_table(
        "membros_rede",
        _uuid_pk(),
        sa.Column("rede_id", sa.String(64), nullable=False),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("nome", sa.String(255)),
        sa.Column("papel", sa.String(32), nullable=False),
        sa.Column("funcao_rede", sa.String(64)),
        sa.Column("cargo", sa.String(255)),
        sa.Column("ies_origem", sa.String(64)),
        sa.Column("tema_id", sa.String(255)),
        sa.Column("projeto_id", sa.String(255)),
        sa.Column("ppg", sa.String(255)),
        sa.Column("lattes", sa.String(512)),
        sa.Column("orcid", sa.String(64)),
        sa.Column("cpf_hash", sa.String(128)),
        sa.Column("cpf_ultimos2", sa.String(2)),
        sa.Column("documento", postgresql.JSONB()),
        sa.Column("documento_prazo", sa.Date()),
        sa.Column("data_inicio", sa.Date()),
        sa.Column("data_fim", sa.Date()),
        sa.Column("motivo_saida", sa.Text()),
        sa.Column("ativo", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("status", sa.String(32)),
        sa.Column("cadastrado_por", sa.String(255)),
        sa.Column("cadastrado_em", sa.DateTime(timezone=True)),
        sa.Column("desativado_por", sa.String(255)),
        sa.Column("suspenso_por", sa.String(32)),
        sa.Column("suspenso_em", sa.DateTime(timezone=True)),
        sa.Column(
            "historico", postgresql.JSONB(), nullable=False, server_default=sa.text("'[]'::jsonb")
        ),
        sa.Column("criado_em", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("atualizado_em", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.CheckConstraint(
            "papel IN (" + ", ".join(f"'{p}'" for p in PAPEIS) + ")",
            name="ck_membros_rede_papel",
        ),
        sa.CheckConstraint("email = LOWER(email)", name="ck_membros_rede_email_minusculo"),
    )
    op.create_index("ix_membros_rede_rede_id", "membros_rede", ["rede_id"])
    op.create_index("ix_membros_rede_email", "membros_rede", ["email"])
    op.create_index(
        "uq_membros_rede_rede_email", "membros_rede", ["rede_id", "email"], unique=True
    )

    op.create_table(
        "notificacoes",
        _uuid_pk(),
        sa.Column("rede_id", sa.String(64), nullable=False),
        sa.Column("destinatario", sa.String(255), nullable=False),
        sa.Column("tipo", sa.String(64)),
        sa.Column("titulo", sa.String(512)),
        sa.Column("mensagem", sa.Text()),
        sa.Column("link", sa.String(1024)),
        sa.Column("meta", postgresql.JSONB()),
        sa.Column("lida", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("lida_em", sa.DateTime(timezone=True)),
        sa.Column(
            "criado_em", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")
        ),
    )
    op.create_index(
        "ix_notificacoes_rede_destinatario",
        "notificacoes",
        ["rede_id", "destinatario", "criado_em"],
    )

    op.create_table(
        "pedidos",
        _uuid_pk(),
        sa.Column("rede_id", sa.String(64), nullable=False),
        sa.Column("status", sa.String(32), nullable=False, server_default="rascunho"),
        sa.Column("ies", sa.String(64)),
        sa.Column("tema", sa.String(255)),
        sa.Column("tema_id", sa.String(255)),
        sa.Column("projeto_id", sa.String(255)),
        sa.Column("rubrica", sa.String(64)),
        sa.Column("item", sa.String(255)),
        sa.Column("item_id", sa.String(128)),
        sa.Column("descricao", sa.Text()),
        sa.Column("ano", sa.Integer()),
        sa.Column("valor", sa.Numeric(14, 2)),
        sa.Column("valor_aprovado", sa.Numeric(14, 2)),
        sa.Column("meses", sa.Integer()),
        sa.Column("data_inicio", sa.Date()),
        sa.Column("data_ida", sa.Date()),
        sa.Column("data_volta", sa.Date()),
        sa.Column("prazo_prestacao", sa.Date()),
        sa.Column("destino_pais", sa.String(128)),
        sa.Column("nivel", sa.String(64)),
        sa.Column("beneficiario", sa.String(255)),
        sa.Column("beneficiario_email", sa.String(255)),
        sa.Column("beneficiario_vinculo", sa.String(64)),
        sa.Column("beneficiario_id", sa.String(128)),
        sa.Column("solicitante_uid", sa.String(255)),
        sa.Column("solicitante_nome", sa.String(255)),
        sa.Column("solicitante_email", sa.String(255)),
        sa.Column("prestacao", postgresql.JSONB()),
        sa.Column("historico", postgresql.JSONB()),
        sa.Column("dados_extras", postgresql.JSONB()),
        sa.Column("criado_em", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("atualizado_em", sa.DateTime(timezone=True), server_default=sa.text("now()")),
    )
    op.create_index("ix_pedidos_rede_id", "pedidos", ["rede_id"])
    op.create_index("ix_pedidos_rede_status", "pedidos", ["rede_id", "status"])

    op.execute("DROP VIEW IF EXISTS view_membros_usuarios")
    op.execute(VIEW_NOVA)


def downgrade() -> None:
    op.execute("DROP VIEW IF EXISTS view_membros_usuarios")
    op.execute(VIEW_ANTIGA)
    op.drop_table("pedidos")
    op.drop_table("notificacoes")
    op.drop_table("membros_rede")
