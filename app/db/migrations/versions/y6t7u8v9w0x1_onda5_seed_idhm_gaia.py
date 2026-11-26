"""onda5_seed_idhm_gaia

Onda 5.8 (Anexo II 3.1.2): garante de forma idempotente o seed de
`catalogo_idhm_municipio` para os municípios das 6 IES da Rede GAIA
(UFG/Goiânia, IF Goiano/Goiânia e Rio Verde, UFRRJ/Seropédica,
UNIFESP/São Paulo, UNISC/Santa Cruz do Sul e URCA/Crato), além dos
municípios de referência de baixo IDH-M já previstos na migração
`c2d3e4f5a6b7`.

Revision ID: y6t7u8v9w0x1
Revises: x5s6t7u8v9w0
Create Date: 2026-11-25 21:00:00.000000
"""

from collections.abc import Sequence

from alembic import op
from sqlalchemy import text


revision: str = "y6t7u8v9w0x1"
down_revision: str | Sequence[str] | None = "x5s6t7u8v9w0"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


_MUNICIPIOS_IDHM_GAIA = [
    ("5208707", "Goiânia", "GO", 0.7990, 2010),
    ("5218805", "Rio Verde", "GO", 0.7540, 2010),
    ("3305554", "Seropédica", "RJ", 0.7130, 2010),
    ("3550308", "São Paulo", "SP", 0.8050, 2010),
    ("4316807", "Santa Cruz do Sul", "RS", 0.7730, 2010),
    ("2304202", "Crato", "CE", 0.7130, 2010),
    ("5205307", "Cavalcante", "GO", 0.5840, 2010),
    ("1504505", "Melgaço", "PA", 0.4180, 2010),
]


def upgrade() -> None:
    conn = op.get_bind()
    stmt = text(
        """
        INSERT INTO catalogo_idhm_municipio (codigo_ibge, municipio, uf, idhm, ano_referencia)
        VALUES (:codigo_ibge, :municipio, :uf, :idhm, :ano_referencia)
        ON CONFLICT (codigo_ibge) DO UPDATE
        SET municipio = EXCLUDED.municipio,
            uf = EXCLUDED.uf,
            idhm = EXCLUDED.idhm,
            ano_referencia = EXCLUDED.ano_referencia
        """
    )
    for codigo_ibge, municipio, uf, idhm, ano_ref in _MUNICIPIOS_IDHM_GAIA:
        conn.execute(
            stmt,
            {
                "codigo_ibge": codigo_ibge,
                "municipio": municipio,
                "uf": uf,
                "idhm": idhm,
                "ano_referencia": ano_ref,
            },
        )


def downgrade() -> None:
    # Mantém os registros idempotentes sem destruir catálogo compartilhado.
    pass
