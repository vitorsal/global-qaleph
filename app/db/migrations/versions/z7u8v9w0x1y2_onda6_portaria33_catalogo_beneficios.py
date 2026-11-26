"""onda6_portaria33_catalogo_beneficios

Onda 6.1 / 6.3 (F-12 e F-10):
- Portaria CAPES nº 33, de 16/02/2023 (DOU 17/02/2023, efeitos a partir de 01/02/2023):
  reajustou Pós-Doutorado no País para R$ 5.200,00 e Doutorado no País para R$ 3.100,00
  (e Mestrado para R$ 2.100,00), mantendo inalterados Professor Visitante no Brasil
  (R$ 14.000,00) e Jovem Talento (R$ 8.000,00) da Portaria CAPES nº 1/2020.
- A conferência aritmética contra as 33 linhas do Anexo VII do Edital nº 13/2025 confirma
  que os valores progressivos mensais do Anexo VII (14.400 / 8.400 / 5.600 / 3.500)
  correspondem à soma de `mensalidade + seguro_saude BRL (400,00)`. Portanto, as linhas
  placeholder `(A CONFIRMAR)` semeadas em `r9m0n1o2p3q4` (14.400/8.400/5.600/3.500)
  duplicariam os R$ 400,00 de seguro-saúde caso ativadas e devem ser substituídas pelos
  valores oficiais líquidos da Portaria CAPES nº 33/2023 (`5200.00` e `3100.00`).
- F-10: adiciona as entradas `EUR` e `GBP` de `auxilio_instalacao` no exterior da
  Portaria CAPES nº 1/2020 Anexo III Tab. 1 verificadas na Onda 6.1.

Revision ID: z7u8v9w0x1y2
Revises: y6t7u8v9w0x1
Create Date: 2026-11-25 22:00:00.000000
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa


revision: str = "z7u8v9w0x1y2"
down_revision: str | Sequence[str] | None = "y6t7u8v9w0x1"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


_PORTARIA_33_2023 = "Portaria CAPES nº 33/2023"
_PORTARIA_1_2020 = "Portaria CAPES nº 1/2020"

_PLACEHOLDERS_INVALIDOS = (
    ("PROFESSOR_VISITANTE_BRASIL", 14400.00),
    ("JOVEM_TALENTO_BRASIL", 8400.00),
    ("POS_DOUTORADO_BRASIL", 5600.00),
    ("DOUTORADO_SANDUICHE_BRASIL", 3500.00),
)

# (modalidade, beneficio, moeda, regiao, condicao_familiar, valor, portaria, vigencia_inicio, ativo)
_NOVOS_REGISTROS: tuple[tuple[str | None, str, str, str | None, str | None, float, str, str, bool], ...] = (
    # F-12 — Valores oficiais da Portaria CAPES nº 33/2023 (efeitos financeiros a partir de 01/02/2023)
    ("POS_DOUTORADO_BRASIL", "mensalidade", "BRL", "BRASIL", None, 5200.00, _PORTARIA_33_2023, "2023-02-01", True),
    ("DOUTORADO_SANDUICHE_BRASIL", "mensalidade", "BRL", "BRASIL", None, 3100.00, _PORTARIA_33_2023, "2023-02-01", True),
    # Garantia idempotente das linhas base Portaria 1/2020 (Brasil / Anexo VII)
    ("PROFESSOR_VISITANTE_BRASIL", "mensalidade", "BRL", "BRASIL", None, 14000.00, _PORTARIA_1_2020, "2020-01-01", True),
    ("JOVEM_TALENTO_BRASIL", "mensalidade", "BRL", "BRASIL", None, 8000.00, _PORTARIA_1_2020, "2020-01-01", True),
    (None, "seguro_saude", "BRL", "BRASIL", "solteiro", 400.00, _PORTARIA_1_2020, "2020-01-01", True),
    (None, "auxilio_instalacao", "BRL", "BRASIL", None, 2200.00, _PORTARIA_1_2020, "2020-01-01", True),
    (None, "auxilio_deslocamento", "BRL", "AFRICA", None, 5190.00, _PORTARIA_1_2020, "2020-01-01", True),
    (None, "auxilio_deslocamento", "BRL", "AMERICA_CENTRAL", None, 5050.00, _PORTARIA_1_2020, "2020-01-01", True),
    (None, "auxilio_deslocamento", "BRL", "AMERICA_NORTE", None, 5050.00, _PORTARIA_1_2020, "2020-01-01", True),
    (None, "auxilio_deslocamento", "BRL", "AMERICA_SUL", None, 2200.00, _PORTARIA_1_2020, "2020-01-01", True),
    (None, "auxilio_deslocamento", "BRL", "ASIA", None, 6910.00, _PORTARIA_1_2020, "2020-01-01", True),
    (None, "auxilio_deslocamento", "BRL", "EUROPA", None, 4190.00, _PORTARIA_1_2020, "2020-01-01", True),
    (None, "auxilio_deslocamento", "BRL", "OCEANIA", None, 8970.00, _PORTARIA_1_2020, "2020-01-01", True),
    # F-10 — Auxílio instalação exterior (Portaria CAPES nº 1/2020 Anexo III Tab. 1) em EUR e GBP
    ("PROFESSOR_VISITANTE_SENIOR", "auxilio_instalacao", "EUR", None, None, 2300.00, _PORTARIA_1_2020, "2020-01-01", True),
    ("PROFESSOR_VISITANTE_JUNIOR", "auxilio_instalacao", "EUR", None, None, 2100.00, _PORTARIA_1_2020, "2020-01-01", True),
    ("DOUTORADO_SANDUICHE_EXTERIOR", "auxilio_instalacao", "EUR", None, None, 1300.00, _PORTARIA_1_2020, "2020-01-01", True),
    ("CAPACITACAO_CURTA_DURACAO", "auxilio_instalacao", "EUR", None, None, 1300.00, _PORTARIA_1_2020, "2020-01-01", True),
    ("DOUTORADO_SANDUICHE_EXTERIOR", "auxilio_instalacao", "GBP", None, None, 1300.00, _PORTARIA_1_2020, "2020-01-01", True),
    ("CAPACITACAO_CURTA_DURACAO", "auxilio_instalacao", "GBP", None, None, 1300.00, _PORTARIA_1_2020, "2020-01-01", True),
)


def upgrade() -> None:
    conn = op.get_bind()

    # Remove as linhas placeholder `(A CONFIRMAR)` que embutiam R$ 400,00 de seguro-saúde na mensalidade
    for mod, val_invalido in _PLACEHOLDERS_INVALIDOS:
        conn.execute(
            sa.text(
                """
                DELETE FROM catalogo_valor_beneficio
                WHERE modalidade = :mod
                  AND beneficio = 'mensalidade'
                  AND moeda = 'BRL'
                  AND COALESCE(regiao, '') = 'BRASIL'
                  AND valor = :val
                  AND portaria = 'Portaria CAPES nº 33/2023 (A CONFIRMAR)'
                """
            ),
            {"mod": mod, "val": val_invalido},
        )

    for mod, ben, moeda, reg, cond, val, port, vig, ativo in _NOVOS_REGISTROS:
        existe = conn.execute(
            sa.text(
                """
                SELECT id FROM catalogo_valor_beneficio
                WHERE COALESCE(modalidade, '') = COALESCE(:mod, '')
                  AND beneficio = :ben
                  AND moeda = :moeda
                  AND COALESCE(regiao, '') = COALESCE(:reg, '')
                  AND COALESCE(condicao_familiar, '') = COALESCE(:cond, '')
                  AND portaria = :port
                  AND vigencia_inicio = CAST(:vig AS DATE)
                """
            ),
            {"mod": mod, "ben": ben, "moeda": moeda, "reg": reg, "cond": cond, "port": port, "vig": vig},
        ).fetchone()
        if existe is None:
            conn.execute(
                sa.text(
                    """
                    INSERT INTO catalogo_valor_beneficio
                        (modalidade, beneficio, moeda, regiao, condicao_familiar,
                         valor, portaria, vigencia_inicio, ativo)
                    VALUES (:mod, :ben, :moeda, :reg, :cond, :val, :port, CAST(:vig AS DATE), :ativo)
                    """
                ),
                {
                    "mod": mod,
                    "ben": ben,
                    "moeda": moeda,
                    "reg": reg,
                    "cond": cond,
                    "val": val,
                    "port": port,
                    "vig": vig,
                    "ativo": ativo,
                },
            )
        else:
            conn.execute(
                sa.text(
                    """
                    UPDATE catalogo_valor_beneficio
                    SET valor = :val, ativo = :ativo
                    WHERE id = :id
                    """
                ),
                {"id": existe[0], "val": val, "ativo": ativo},
            )


def downgrade() -> None:
    conn = op.get_bind()
    for mod, ben, moeda, reg, cond, _val, port, vig, _ativo in _NOVOS_REGISTROS:
        conn.execute(
            sa.text(
                """
                DELETE FROM catalogo_valor_beneficio
                WHERE COALESCE(modalidade, '') = COALESCE(:mod, '')
                  AND beneficio = :ben
                  AND moeda = :moeda
                  AND COALESCE(regiao, '') = COALESCE(:reg, '')
                  AND COALESCE(condicao_familiar, '') = COALESCE(:cond, '')
                  AND portaria = :port
                  AND vigencia_inicio = CAST(:vig AS DATE)
                """
            ),
            {"mod": mod, "ben": ben, "moeda": moeda, "reg": reg, "cond": cond, "port": port, "vig": vig},
        )
