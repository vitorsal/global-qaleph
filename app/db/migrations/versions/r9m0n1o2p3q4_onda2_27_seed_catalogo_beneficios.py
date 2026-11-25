"""onda2_27_seed_catalogo_beneficios

Onda 2.7 — **F-10, F-11, F-12**: complementa `catalogo_valor_beneficio`, que a
Onda 3.3 (ID F-13) passará a ler para calcular o total de concessão de bolsa.

**F-10 — `auxilio_instalacao` do exterior, por modalidade.** A Seção 7.2 da
auditoria lista a tabela inteira da Portaria 1/2020 Anexo III Tab. 1 (Cátedra
5.000; PV Sênior 2.300; PV Júnior e Pós-Doutorado 2.100; demais 1.300), mas
`ck_bolsas_modalidade_fluxo` só admite **quatro** modalidades de exterior neste
programa — `PROFESSOR_VISITANTE_SENIOR`, `PROFESSOR_VISITANTE_JUNIOR`,
`DOUTORADO_SANDUICHE_EXTERIOR` e `CAPACITACAO_CURTA_DURACAO`. As outras
(Cátedra, Doutorado Pleno, Mestrado, Graduação…) são do catálogo geral da CAPES
e não são concedíveis aqui, então semeá-las só criaria linhas inalcançáveis.

Os três valores semeados são exatamente os que a conferência cruzada da
auditoria com o Anexo VI confirma (PV Sênior 8.900 − 2 × 2.670 = 2.300 + 1.260;
PV Júnior 8.300 − 2 × 2.470 = 2.100 + 1.260; Doutorado Sanduíche
9.240 − 4 × 1.670 = 1.300 + 1.260) — aritmética feita em **USD**, a moeda das
linhas de `auxilio_deslocamento` usadas na conferência (1.260 = USD/AMERICA_NORTE).

**Fica pendente de norma, e está registrado no relatório da execução:** as
outras 9 moedas do `auxilio_instalacao` (EUR, GBP, CAD, AUD, JPY, SEK, DKK,
NOK, CHF) e os três `adicional_dependente_{deslocamento,instalacao,seguro}` de
**F-11**. A Portaria 1/2020 Anexos II–IV não está na base auditável desta
pasta, e nem a Seção 7.2 nem a 7.3 transcrevem esses valores. Como as linhas
alimentam diretamente o cálculo do total de concessão, um número inventado
viraria glosa na prestação de contas; são seed de uma migration posterior, após
a Onda 6.1.

**F-12 — Portaria 33/2023.** Linhas de vigência das mensalidades no Brasil
entram **inativas** (`ativo = FALSE`), como o plano determina, com a portaria
rotulada `(A CONFIRMAR)`: os valores vêm da leitura *implícita* do Anexo VII
feita pela Seção 7.3 ("≈14.400/8.400/5.600/3.500"), não da norma, que está na
lista de documentos a obter da Onda 6.1. Inativas, nenhum cálculo as consulta;
ficam prontas para ativação quando a portaria for incorporada.

Revision ID: r9m0n1o2p3q4
Revises: q8l9m0n1o2p3
Create Date: 2026-11-25 12:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op


revision: str = "r9m0n1o2p3q4"
down_revision: str | Sequence[str] | None = "q8l9m0n1o2p3"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


_PORTARIA_1_2020 = "Portaria CAPES nº 1/2020"
_PORTARIA_33_2023 = "Portaria CAPES nº 33/2023 (A CONFIRMAR)"

# (modalidade, beneficio, moeda, regiao, condicao_familiar, valor, portaria, vigencia, ativo)
_SEED: tuple[tuple[str | None, str, str, str | None, str | None, float, str, str, bool], ...] = (
    # F-10 — auxílio instalação no exterior, por modalidade (Anexo III Tab. 1).
    (
        "PROFESSOR_VISITANTE_SENIOR",
        "auxilio_instalacao",
        "USD",
        None,
        None,
        2300.00,
        _PORTARIA_1_2020,
        "2020-01-01",
        True,
    ),
    (
        "PROFESSOR_VISITANTE_JUNIOR",
        "auxilio_instalacao",
        "USD",
        None,
        None,
        2100.00,
        _PORTARIA_1_2020,
        "2020-01-01",
        True,
    ),
    (
        "DOUTORADO_SANDUICHE_EXTERIOR",
        "auxilio_instalacao",
        "USD",
        None,
        None,
        1300.00,
        _PORTARIA_1_2020,
        "2020-01-01",
        True,
    ),
    (
        "CAPACITACAO_CURTA_DURACAO",
        "auxilio_instalacao",
        "USD",
        None,
        None,
        1300.00,
        _PORTARIA_1_2020,
        "2020-01-01",
        True,
    ),
    # F-12 — mensalidades no Brasil, vigência da Portaria 33/2023: INATIVAS.
    (
        "PROFESSOR_VISITANTE_BRASIL",
        "mensalidade",
        "BRL",
        "BRASIL",
        None,
        14400.00,
        _PORTARIA_33_2023,
        "2023-01-01",
        False,
    ),
    (
        "JOVEM_TALENTO_BRASIL",
        "mensalidade",
        "BRL",
        "BRASIL",
        None,
        8400.00,
        _PORTARIA_33_2023,
        "2023-01-01",
        False,
    ),
    (
        "POS_DOUTORADO_BRASIL",
        "mensalidade",
        "BRL",
        "BRASIL",
        None,
        5600.00,
        _PORTARIA_33_2023,
        "2023-01-01",
        False,
    ),
    (
        "DOUTORADO_SANDUICHE_BRASIL",
        "mensalidade",
        "BRL",
        "BRASIL",
        None,
        3500.00,
        _PORTARIA_33_2023,
        "2023-01-01",
        False,
    ),
)


def upgrade() -> None:
    conn = op.get_bind()
    for mod, ben, moeda, reg, cond, val, port, vig, ativo in _SEED:
        conn.execute(
            sa.text(
                """
                INSERT INTO catalogo_valor_beneficio
                    (modalidade, beneficio, moeda, regiao, condicao_familiar,
                     valor, portaria, vigencia_inicio, ativo)
                VALUES (:mod, :ben, :moeda, :reg, :cond, :val, :port, :vig, :ativo)
                ON CONFLICT DO NOTHING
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


def downgrade() -> None:
    conn = op.get_bind()
    for mod, ben, moeda, reg, cond, _val, port, vig, _ativo in _SEED:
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
            {
                "mod": mod,
                "ben": ben,
                "moeda": moeda,
                "reg": reg,
                "cond": cond,
                "port": port,
                "vig": vig,
            },
        )
