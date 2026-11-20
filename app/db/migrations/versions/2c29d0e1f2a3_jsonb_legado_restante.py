"""jsonb_legado_restante

Leva para tabelas relacionais tudo o que ainda vivia em `colecoes_documentos`:

  Tabelas novas
    - solicitacoes_comite_gestor  (formulário público de indicação ao CG)
    - chamados                    (suporte; a rota /api/__global__/chamados não existia)
    - cambio_cotacoes             (coletor PTAX)
    - coletor_execucoes           (estado de cada coletor e resumo do ciclo diário)
    - execucoes_tarefas           (trava "já processado hoje" dos crons)
    - receitas_scraping           (como raspar cada domínio de IES)
    - fila_receitas_dominio       (domínios esperando receita)
    - fila_receita_ppg            (PPGs com URL nova a processar)
    - config_coleta_ies           (domínio institucional de cada IES)
    - comparativo_producao_bases  (Scopus × OpenAlex por IES)

  Colunas novas em tabelas existentes
    - beneficiarios, acoes_comunicacao, acordos_cooperacao,
      parceiros_nao_academicos, comunicacao_ppgs  (enriquecimento dos coletores)
    - despesas            (campos do lançamento + chave; repasse_id passa a ser opcional
                           para a despesa gerada na aprovação de pedido)
    - diagnostico_swot    (autoria + histórico)
    - relatorios_prestacao_contas, dimensao_indicador  (chave legível + metadados)

Não migra dados: a decisão foi descartar o conteúdo legado.

Revision ID: 2c29d0e1f2a3
Revises: 2b18c9d0e1f2
Create Date: 2026-11-20 15:00:00.000000
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "2c29d0e1f2a3"
down_revision: Union[str, Sequence[str], None] = "2b18c9d0e1f2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

JSONB = postgresql.JSONB
UUID = postgresql.UUID
TXT_ARR = postgresql.ARRAY(sa.Text())


def _uuid_pk():
    return sa.Column(
        "id", UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")
    )


def _ts(nome):
    return sa.Column(nome, sa.DateTime(timezone=True), server_default=sa.text("now()"))


COLUNAS = {
    "beneficiarios": [
        ("orcid_valido", sa.Boolean()),
        ("orcid_nome", sa.String(255)),
        ("orcid_afiliacao_atual", sa.String(512)),
        ("orcid_divergencias", TXT_ARR),
        ("data_titulacao_doutorado", sa.String(10)),
        ("has_pendencia_orcid", sa.Boolean()),
        ("has_pendencia_lattes", sa.Boolean()),
    ],
    "acoes_comunicacao": [
        ("link_ok", sa.Boolean()),
        ("link_status", sa.Integer()),
        ("link_verificado_em", sa.DateTime(timezone=True)),
    ],
    "acordos_cooperacao": [
        ("ror_id", sa.String(64)),
        ("ror_nome", sa.String(512)),
        ("ror_pais", sa.String(128)),
        ("ror_score", sa.Numeric(6, 3)),
    ],
    "parceiros_nao_academicos": [
        ("ror_id", sa.String(64)),
        ("ror_nome", sa.String(512)),
        ("ror_pais", sa.String(128)),
        ("ror_score", sa.Numeric(6, 3)),
    ],
    "comunicacao_ppgs": [
        ("codigo_sucupira", sa.String(32)),
        ("area", sa.String(255)),
        ("nota_ciclo", sa.String(16)),
        ("uf", sa.String(2)),
        ("municipio", sa.String(255)),
        ("link_original", sa.String(1024)),
        ("link_original_ok", sa.Boolean()),
        ("link_original_candidatos", JSONB()),
        ("dominio", sa.String(255)),
        ("traduzido", sa.Boolean()),
        ("traducao_confianca", sa.String(32)),
    ],
    "despesas": [
        ("chave", sa.String(160)),
        ("status", sa.String(32)),
        ("descricao", sa.Text()),
        ("fonte", sa.String(32)),
        ("natureza_despesa", sa.String(32)),
        ("beneficiario_id", sa.String(128)),
        ("cancelada", sa.Boolean()),
        ("dados_extras", JSONB()),
    ],
    "diagnostico_swot": [
        ("criado_por", sa.String(255)),
        ("atualizado_por", sa.String(255)),
        ("historico", JSONB()),
    ],
    "relatorios_prestacao_contas": [
        ("chave", sa.String(64)),
    ],
    "dimensao_indicador": [
        ("chave", sa.String(128)),
        ("formula", sa.Text()),
        ("limitacao", sa.Text()),
        ("calculado_em", sa.DateTime(timezone=True)),
        ("valor_mudou_em", sa.DateTime(timezone=True)),
    ],
}

INDICES_CHAVE = [
    ("uq_despesas_rede_chave", "despesas"),
    ("uq_relatorios_rede_chave", "relatorios_prestacao_contas"),
    ("uq_dimensao_indicador_rede_chave", "dimensao_indicador"),
]


def upgrade() -> None:
    op.create_table(
        "solicitacoes_comite_gestor",
        _uuid_pk(),
        sa.Column("rede_id", sa.String(64), nullable=False, index=True),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("nome", sa.String(255), nullable=False),
        sa.Column("ies", sa.String(64)),
        sa.Column("cargo", sa.String(255)),
        sa.Column("papel", sa.String(32), nullable=False, server_default="comite_gestor"),
        sa.Column("documento", sa.String(255)),
        sa.Column("status", sa.String(32), nullable=False, server_default="pendente"),
        _ts("criado_em"),
    )

    op.create_table(
        "chamados",
        _uuid_pk(),
        sa.Column("rede_id", sa.String(64), nullable=False, server_default="__global__"),
        sa.Column("tipo", sa.String(32)),
        sa.Column("texto", sa.Text()),
        sa.Column("situacao", sa.String(32), nullable=False, server_default="aberto"),
        sa.Column("uid", sa.String(255)),
        sa.Column("email", sa.String(255)),
        sa.Column("nome", sa.String(255)),
        sa.Column("rede", sa.String(64)),
        sa.Column("assunto", sa.String(512)),
        sa.Column("resposta", sa.Text()),
        sa.Column("resolvido_em", sa.DateTime(timezone=True)),
        sa.Column("resolvido_por", sa.String(255)),
        sa.Column("avisado_em", sa.DateTime(timezone=True)),
        sa.Column("dados_extras", JSONB()),
        _ts("criado_em"),
        _ts("atualizado_em"),
    )
    op.create_index("ix_chamados_situacao", "chamados", ["situacao"])

    op.create_table(
        "cambio_cotacoes",
        sa.Column("data", sa.Date(), primary_key=True),
        sa.Column("moeda", sa.String(8), primary_key=True),
        sa.Column("compra", sa.Numeric(14, 6)),
        sa.Column("venda", sa.Numeric(14, 6)),
        sa.Column("fonte", sa.String(32)),
        _ts("coletado_em"),
    )

    op.create_table(
        "coletor_execucoes",
        sa.Column("rede_id", sa.String(64), primary_key=True),
        sa.Column("nome", sa.String(64), primary_key=True),
        sa.Column("descricao", sa.Text()),
        sa.Column("ultima_execucao", sa.DateTime(timezone=True)),
        sa.Column("duracao_s", sa.Numeric(10, 1)),
        sa.Column("lidos", sa.Integer()),
        sa.Column("escritos", sa.Integer()),
        sa.Column("erros", sa.Integer()),
        sa.Column("total", sa.Integer()),
        sa.Column("avisos", TXT_ARR),
        sa.Column("ok", sa.Boolean()),
    )

    op.create_table(
        "execucoes_tarefas",
        sa.Column("tarefa", sa.String(64), primary_key=True),
        sa.Column("dia", sa.Date(), primary_key=True),
        _ts("criado_em"),
    )

    op.create_table(
        "receitas_scraping",
        sa.Column("dominio", sa.String(255), primary_key=True),
        sa.Column("estrategia", sa.String(16), nullable=False, server_default="manual"),
        sa.Column("padroes_ppg", TXT_ARR),
        sa.Column("catalogo_url", sa.String(1024)),
        sa.Column("catalogo_regex_link", sa.Text()),
        sa.Column("deteccao", sa.String(16)),
        sa.Column("rotas_idioma", TXT_ARR),
        sa.Column("seletor_link_idioma", sa.Text()),
        sa.Column("observacao", sa.Text()),
        sa.Column("validada_em", sa.DateTime(timezone=True)),
        sa.Column("ppgs_atendidos", sa.Integer(), server_default="0"),
        sa.Column("ativa", sa.Boolean(), nullable=False, server_default=sa.text("false")),
    )

    op.create_table(
        "fila_receitas_dominio",
        sa.Column("dominio", sa.String(255), primary_key=True),
        sa.Column("rede_id", sa.String(64)),
        sa.Column("ppgs_aguardando", sa.Integer()),
        sa.Column("detectado_em", sa.DateTime(timezone=True)),
        sa.Column("status", sa.String(32), nullable=False, server_default="pendente"),
    )

    op.create_table(
        "fila_receita_ppg",
        sa.Column("id", sa.String(512), primary_key=True),
        sa.Column("rede_id", sa.String(64), nullable=False),
        sa.Column("ppg_id", sa.String(255)),
        sa.Column("ies", sa.String(64)),
        sa.Column("url", sa.String(1024)),
        sa.Column("dominio", sa.String(255)),
        sa.Column("processado", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        _ts("criado_em"),
    )

    op.create_table(
        "config_coleta_ies",
        sa.Column("rede_id", sa.String(64), primary_key=True),
        sa.Column("ies", sa.String(64), primary_key=True),
        sa.Column("dominio", sa.String(255), nullable=False),
    )

    op.create_table(
        "comparativo_producao_bases",
        sa.Column("rede_id", sa.String(64), primary_key=True),
        sa.Column("ies", sa.String(64), primary_key=True),
        sa.Column("nome", sa.String(255)),
        sa.Column("papel", sa.String(32)),
        sa.Column("openalex_id", sa.String(64)),
        sa.Column("ror", sa.String(64)),
        sa.Column("scopus_total", sa.Integer()),
        sa.Column("scopus_coautoria_int", sa.Integer()),
        sa.Column("scopus_pct_coautoria", sa.Numeric(6, 1)),
        sa.Column("scopus_nota_d6", sa.Integer()),
        sa.Column("openalex_total", sa.Integer()),
        sa.Column("openalex_coautoria_int", sa.Integer()),
        sa.Column("openalex_pct_coautoria", sa.Numeric(6, 1)),
        sa.Column("openalex_nota_d6", sa.Integer()),
        sa.Column("openalex_por_ano", JSONB()),
        sa.Column("periodo", sa.String(32)),
        _ts("atualizado_em"),
    )

    for tabela, colunas in COLUNAS.items():
        for nome, tipo in colunas:
            op.add_column(tabela, sa.Column(nome, tipo, nullable=True))

    op.alter_column("despesas", "repasse_id", nullable=True)
    op.execute("UPDATE despesas SET cancelada = false WHERE cancelada IS NULL")

    for indice, tabela in INDICES_CHAVE:
        op.create_index(
            indice,
            tabela,
            ["rede_id", "chave"],
            unique=True,
            postgresql_where=sa.text("chave IS NOT NULL"),
        )


def downgrade() -> None:
    for indice, tabela in INDICES_CHAVE:
        op.drop_index(indice, table_name=tabela)
    op.execute("DELETE FROM despesas WHERE repasse_id IS NULL")
    op.alter_column("despesas", "repasse_id", nullable=False)
    for tabela, colunas in COLUNAS.items():
        for nome, _ in reversed(colunas):
            op.drop_column(tabela, nome)
    for tabela in (
        "comparativo_producao_bases",
        "config_coleta_ies",
        "fila_receita_ppg",
        "fila_receitas_dominio",
        "receitas_scraping",
        "execucoes_tarefas",
        "coletor_execucoes",
        "cambio_cotacoes",
        "chamados",
        "solicitacoes_comite_gestor",
    ):
        op.drop_table(tabela)
