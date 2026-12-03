# -*- coding: utf-8 -*-
"""
test_onda2_integridade_banco.py — Verificação da Onda 2 do plano de execução da
auditoria de conformidade CAPES × Rede GAIA.

A Onda 2 estabelece três invariantes de banco que, uma vez quebrados, só
reaparecem em produção. Os testes abaixo os fixam:

  - **2.3 / 2.4** nenhuma `CheckConstraint` declarada no ORM fica fora do
    PostgreSQL. Era a origem das 28 regras `ORM_ONLY` (`CK-01…CK-28`): o
    SQLAlchemy só materializa `CheckConstraint` em `create_all`, que este
    projeto não usa.
  - **2.1 / 2.2** as FKs de IES, projeto, beneficiário, pedido e renovação de
    bolsa existem no banco (`FK-01`, `FK-03`).
  - **2.11** nada permanece `NOT VALID` depois da janela de validação.

Também cobrem a conversão de tipo de 2.2/2.5, o seed de 2.7, as estruturas de
2.8 e o trigger de 2.9.
"""

from sqlalchemy import CheckConstraint, text

import app.models  # noqa: F401  — registra todos os modelos no metadata
from app.core.database import engine
from app.models.base import Base


def _conn():
    return engine.connect()


# ── 2.3 e 2.4 — paridade ORM × banco das CheckConstraints ────────────────────


def test_nenhuma_check_do_orm_falta_no_banco():
    declaradas = {
        c.name: t.name
        for t in Base.metadata.tables.values()
        for c in t.constraints
        if isinstance(c, CheckConstraint) and c.name
    }
    assert declaradas, "metadata sem CheckConstraint — modelos não foram carregados"

    with _conn() as conn:
        existentes = {
            r[0]
            for r in conn.execute(text("SELECT conname FROM pg_constraint WHERE contype = 'c'"))
        }

    ausentes = sorted(f"{tbl}.{nome}" for nome, tbl in declaradas.items() if nome not in existentes)
    assert not ausentes, f"CheckConstraints do ORM ausentes do banco: {ausentes}"


# ── 2.1 e 2.2 — integridade referencial ──────────────────────────────────────

# FK-01: as 25 colunas de sigla de IES (Edital 14.5 e 27.3).
_FK01 = [
    ("acolhimento_iah", "ies"),
    ("beneficiarios", "ies"),
    ("bolsas_cotas", "ies"),
    ("comunicacao_ppgs", "ies"),
    ("contrapartidas", "ies"),
    ("despesas", "ies"),
    ("devolucoes", "ies"),
    ("dimensao_baseline_item", "ies"),
    ("dimensao_indicador", "ies"),
    ("documentos", "ies"),
    ("editais_internos", "ies_emissora"),
    ("faps", "ies_beneficiaria"),
    ("governanca_ies", "ies"),
    ("marcos_governanca", "ies"),
    ("orcamento", "ies"),
    ("plano_acao", "ies"),
    ("plano_acao_pei", "ies"),
    ("propriedade_intelectual", "ies"),
    ("relatorios_prestacao_contas", "ies"),
    ("repasses", "ies"),
    ("reunioes", "ies"),
    ("reuniao_participantes", "instituicao_id"),
    ("solicitacoes_comite_gestor", "ies"),
    ("tema_ppg", "ies"),
    ("termos", "ies"),
]

# FK-03: projeto, beneficiário, pedido e a autorreferência de renovação.
_FK03 = [
    ("membros_rede", "projeto_id"),
    ("pedidos", "projeto_id"),
    ("repasses", "projeto_id"),
    ("termos", "projeto_id"),
    ("despesas", "beneficiario_id"),
    ("pedidos", "beneficiario_id"),
    ("despesas", "pedido_id"),
    ("bolsas_mobilidade", "bolsa_origem_id"),
]


def _fks_da_coluna(conn, tabela: str, coluna: str) -> list[str]:
    return [
        r[0]
        for r in conn.execute(
            text(
                """
                SELECT c.conname
                FROM pg_constraint c
                JOIN pg_attribute a
                  ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
                WHERE c.contype = 'f'
                  AND c.conrelid = CAST(:tabela AS regclass)
                  AND a.attname = :coluna
                """
            ),
            {"tabela": tabela, "coluna": coluna},
        )
    ]


def test_fk01_sigla_de_ies_tem_fk_composta():
    with _conn() as conn:
        faltam = [f"{t}.{c}" for t, c in _FK01 if not _fks_da_coluna(conn, t, c)]
    assert not faltam, f"FK-01 ausente em: {faltam}"


def test_fk03_projeto_beneficiario_pedido_tem_fk():
    with _conn() as conn:
        faltam = [f"{t}.{c}" for t, c in _FK03 if not _fks_da_coluna(conn, t, c)]
    assert not faltam, f"FK-03 ausente em: {faltam}"


def test_colunas_de_referencia_uuid_foram_convertidas():
    """2.2/2.5: VARCHAR apontando para PK UUID não aceita FK no PostgreSQL."""
    esperado = {
        ("despesas", "beneficiario_id"): "uuid",
        ("pedidos", "beneficiario_id"): "uuid",
        ("despesas", "pedido_id"): "uuid",
        ("beneficiarios", "data_titulacao_doutorado"): "date",
    }
    with _conn() as conn:
        for (tabela, coluna), tipo in esperado.items():
            obtido = conn.execute(
                text(
                    "SELECT data_type FROM information_schema.columns "
                    "WHERE table_name = :t AND column_name = :c"
                ),
                {"t": tabela, "c": coluna},
            ).scalar()
            assert obtido == tipo, f"{tabela}.{coluna}: esperado {tipo}, obtido {obtido}"


# ── 2.11 — janela de validação ───────────────────────────────────────────────


def test_nenhuma_constraint_permanece_not_valid():
    with _conn() as conn:
        pendentes = [
            f"{r[0]}.{r[1]}"
            for r in conn.execute(
                text(
                    "SELECT conrelid::regclass::text, conname FROM pg_constraint "
                    "WHERE NOT convalidated AND connamespace = 'public'::regnamespace "
                    "ORDER BY 1, 2"
                )
            )
        ]
    assert not pendentes, f"constraints ainda NOT VALID após a Onda 2.11: {pendentes}"


# ── 2.6 — colunas e prazos derivados ─────────────────────────────────────────


def test_colunas_de_execucao_existem_e_sao_geradas():
    geradas = {
        "prazo_pc_chegada",  # F-17: prestação de contas de chegada (30 d)
        "prazo_pc_retorno",  # F-17: prestação de contas de retorno (60 d)
    }
    simples = {
        # F-15: fim do interstício deixou de ser gerada (60 meses fixos); é gravada por
        # `duracao_canonica` conforme a duração real da bolsa.
        ("bolsas_mobilidade", "intersticio_prazo_limite"),
        ("marcos_governanca", "ano_referencia"),  # M-05 / S-13
        ("redes", "nota_merito"),  # D-01
        ("redes", "parecer_merito_arquivo_id"),  # D-01
        ("despesas", "fonte_taxa"),  # F-09
    }
    with _conn() as conn:
        for coluna in geradas:
            linha = conn.execute(
                text(
                    "SELECT is_generated FROM information_schema.columns "
                    "WHERE table_name = 'bolsas_mobilidade' AND column_name = :c"
                ),
                {"c": coluna},
            ).scalar()
            assert linha == "ALWAYS", f"bolsas_mobilidade.{coluna} não é coluna gerada: {linha}"

        for tabela, coluna in simples:
            assert conn.execute(
                text(
                    "SELECT 1 FROM information_schema.columns "
                    "WHERE table_name = :t AND column_name = :c"
                ),
                {"t": tabela, "c": coluna},
            ).scalar(), f"{tabela}.{coluna} não existe"


# ── 2.7 — seed do catálogo de benefícios ─────────────────────────────────────


def test_seed_auxilio_instalacao_exterior_por_modalidade():
    """F-10: valores conferidos contra o Anexo VI pela própria auditoria."""
    esperado = {
        "PROFESSOR_VISITANTE_SENIOR": 2300,
        "PROFESSOR_VISITANTE_JUNIOR": 2100,
        "DOUTORADO_SANDUICHE_EXTERIOR": 1300,
        "CAPACITACAO_CURTA_DURACAO": 1300,
    }
    with _conn() as conn:
        linhas = dict(
            conn.execute(
                text(
                    "SELECT modalidade, valor FROM catalogo_valor_beneficio "
                    "WHERE beneficio = 'auxilio_instalacao' AND moeda = 'USD' AND ativo"
                )
            ).all()
        )
    for modalidade, valor in esperado.items():
        assert modalidade in linhas, f"auxilio_instalacao ausente para {modalidade}"
        assert float(linhas[modalidade]) == float(valor)


def test_vigencia_portaria_33_2023_valores_oficiais_ativos():
    """F-12: a Onda 6.1 substituiu os placeholders inativos `(A CONFIRMAR)` (14.400/8.400/5.600/
    3.500, que duplicavam o seguro-saúde de R$ 400) pelos valores oficiais líquidos da Portaria
    CAPES nº 33/2023 (Pós-Doutorado R$ 5.200 e Doutorado R$ 3.100), já ativos."""
    with _conn() as conn:
        placeholders = conn.execute(
            text(
                "SELECT count(*) FROM catalogo_valor_beneficio "
                "WHERE portaria LIKE 'Portaria CAPES nº 33/2023 (A CONFIRMAR)%'"
            )
        ).scalar()
        oficiais = dict(
            conn.execute(
                text(
                    "SELECT modalidade, valor FROM catalogo_valor_beneficio "
                    "WHERE portaria = 'Portaria CAPES nº 33/2023' "
                    "AND beneficio = 'mensalidade' AND ativo"
                )
            ).all()
        )
    assert placeholders == 0, (
        "placeholders '(A CONFIRMAR)' da Portaria 33/2023 devem ter sido removidos"
    )
    assert float(oficiais["POS_DOUTORADO_BRASIL"]) == 5200.0
    assert float(oficiais["DOUTORADO_SANDUICHE_BRASIL"]) == 3100.0


# ── 2.8 — estruturação dos JSONB ─────────────────────────────────────────────


def test_jsonb_legados_foram_removidos():
    legados = [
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
        ("redes", "config"),
    ]
    with _conn() as conn:
        restantes = [
            f"{t}.{c}"
            for t, c in legados
            if conn.execute(
                text(
                    "SELECT 1 FROM information_schema.columns "
                    "WHERE table_name = :t AND column_name = :c"
                ),
                {"t": t, "c": c},
            ).scalar()
        ]
    assert not restantes, f"JSONB legados ainda presentes: {restantes}"


def test_estruturas_que_substituem_os_jsonb_existem():
    with _conn() as conn:
        for tabela in ("ies_outra_rede", "migracao_jsonb_legado", "migracao_referencias_invalidas"):
            assert conn.execute(
                text("SELECT 1 FROM information_schema.tables WHERE table_name = :t"),
                {"t": tabela},
            ).scalar(), f"tabela {tabela} não existe"

        # J-01: repasse_parcelas ganhou as colunas das duas listas JSONB.
        colunas = {
            r[0]
            for r in conn.execute(
                text(
                    "SELECT column_name FROM information_schema.columns "
                    "WHERE table_name = 'repasse_parcelas'"
                )
            )
        }
    assert {"tipo", "ordem", "data_prevista", "liberada", "quantidade_dias"} <= colunas


# ── 2.9 — sincronização de ppg_rede ──────────────────────────────────────────


def test_trigger_sincroniza_ppg_rede():
    """F-25: ppg_rede sustenta a equidade ponderada e 13 FKs compostas."""
    rede = "t_onda2_trigger"
    with engine.begin() as conn:
        conn.execute(
            text("INSERT INTO redes (id, nome) VALUES (:r, 'Teste Onda 2') ON CONFLICT DO NOTHING"),
            {"r": rede},
        )
        conn.execute(
            text(
                "INSERT INTO diagnostico_ies (rede_id, ies) VALUES (:r, 'XPTO') ON CONFLICT DO NOTHING"
            ),
            {"r": rede},
        )
    try:
        with engine.begin() as conn:
            tid = conn.execute(
                text(
                    "INSERT INTO tema (id, rede_id, nome) VALUES (gen_random_uuid(), :r, 'Tema') "
                    "ON CONFLICT (rede_id, nome) DO UPDATE SET nome = EXCLUDED.nome RETURNING id"
                ),
                {"r": rede},
            ).scalar()
            # O trigger também normaliza o espaço em branco do código.
            conn.execute(
                text(
                    "INSERT INTO tema_ppg (rede_id, tema_id, tema_nome, ies, codigo_ppg, nome_ppg, nota) "
                    "VALUES (:r, :tid, 'Tema', 'XPTO', '  99001  ', 'PPG Teste', '5')"
                ),
                {"r": rede, "tid": tid},
            )
        with _conn() as conn:
            linha = conn.execute(
                text("SELECT codigo_ppg, ies, nota_capes FROM ppg_rede WHERE rede_id = :r"),
                {"r": rede},
            ).one()
        assert linha == ("99001", "XPTO", "5")

        with engine.begin() as conn:
            conn.execute(text("UPDATE tema_ppg SET nota = '6' WHERE rede_id = :r"), {"r": rede})
        with _conn() as conn:
            assert (
                conn.execute(
                    text("SELECT nota_capes FROM ppg_rede WHERE rede_id = :r"), {"r": rede}
                ).scalar()
                == "6"
            )
    finally:
        with engine.begin() as conn:
            for tabela, col in (
                ("tema_ppg", "rede_id"),
                ("tema", "rede_id"),
                ("ppg_rede", "rede_id"),
                ("diagnostico_ies", "rede_id"),
            ):
                conn.execute(text(f"DELETE FROM {tabela} WHERE {col} = :r"), {"r": rede})
            conn.execute(text("DELETE FROM redes WHERE id = :r"), {"r": rede})
