"""identificadores_externos_e_catalogo_contrapartidas

Remove dados de configuração hardcoded no código Python e move para o banco:
1. diagnostico_ies: openalex_id, ror_id — identificadores externos da IES
   (antes hardcoded em producao_comparativo_bases.py e openalex_sync.py,
   com valores divergentes entre os dois arquivos).
2. catalogo_contrapartida_obrigatoria: catálogo configurável, por rede, das
   contrapartidas obrigatórias do edital (antes hardcoded em
   orcamento_service.py como CONTRAPARTIDAS_OBRIGATORIAS_GAIA).

Revision ID: j1e2f3a4b5c6
Revises: 8a62b3c4d5e6
Create Date: 2026-11-22 00:00:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "j1e2f3a4b5c6"
down_revision: Union[str, Sequence[str], None] = "8a62b3c4d5e6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


# Valores corretos tomados de producao_comparativo_bases.py (o cadastro mais
# completo, com nome e papel) — openalex_sync.py tinha IDs divergentes para
# UFG/UNIFESP e IF Goiano/UNISC/URCA, um bug de duplicação de configuração.
_IES_IDENTIFICADORES = {
    "UNIFESP": ("I88273585", "https://ror.org/02k5swt12"),
    "UFG": ("I68106152", "https://ror.org/0039d5757"),
    "UFRRJ": ("I161460629", "https://ror.org/00xwgyp12"),
    "URCA": ("I4210162876", "https://ror.org/05y26ar20"),
    "IF Goiano": ("I3020668385", "https://ror.org/0036c6m19"),
    "IFGOIANO": ("I3020668385", "https://ror.org/0036c6m19"),
    "UNISC": ("I207417044", "https://ror.org/04zayvt43"),
}

_CONTRAPARTIDAS_GAIA = [
    (
        "I_ATIVIDADES_LETIVAS_INT",
        "temas_internacionais_letivas",
        "Atividades letivas sobre temas internacionais (Compromisso I)",
        1,
    ),
    (
        "II_PAGINAS_PPG_IDIOMAS",
        "paginas_ppg_outros_idiomas",
        "Páginas dos PPGs em outros idiomas - inglês/espanhol (Compromisso II)",
        2,
    ),
    (
        "III_TREINAMENTO_CAPACITACAO",
        "treinamento_capacitacao",
        "Treinamento e capacitação da equipe técnica e docente (Compromisso III)",
        3,
    ),
    (
        "IV_ACOLHIMENTO_VISITANTES",
        "acolhimento_visitantes",
        "Acolhimento institucional a visitantes estrangeiros (Compromisso IV)",
        4,
    ),
    (
        "V_COMPARTILHAMENTO_IDIOMAS",
        "compartilhamento_capacitacao_linguistica",
        "Compartilhamento de capacitação linguística na Rede (Compromisso V)",
        5,
    ),
]


def upgrade() -> None:
    # 1. Identificadores externos por IES (OpenAlex / ROR)
    op.execute("ALTER TABLE diagnostico_ies ADD COLUMN IF NOT EXISTS openalex_id VARCHAR(32);")
    op.execute("ALTER TABLE diagnostico_ies ADD COLUMN IF NOT EXISTS ror_id VARCHAR(255);")

    conn = op.get_bind()
    for ies, (openalex_id, ror_id) in _IES_IDENTIFICADORES.items():
        conn.execute(
            text(
                "UPDATE diagnostico_ies SET openalex_id = :openalex_id, ror_id = :ror_id "
                "WHERE ies = :ies AND openalex_id IS NULL"
            ),
            {"openalex_id": openalex_id, "ror_id": ror_id, "ies": ies},
        )

    # 2. Catálogo de contrapartidas obrigatórias, configurável por rede
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS catalogo_contrapartida_obrigatoria (
            rede_id VARCHAR(64) NOT NULL REFERENCES painel_config(rede_id) ON DELETE CASCADE,
            codigo VARCHAR(64) NOT NULL,
            tipo VARCHAR(128) NOT NULL,
            descricao TEXT NOT NULL,
            ordem INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY (rede_id, codigo)
        );
        """
    )

    existe_gaia = conn.execute(
        text("SELECT 1 FROM painel_config WHERE rede_id = 'gaia'")
    ).first()

    if existe_gaia:
        for codigo, tipo, descricao, ordem in _CONTRAPARTIDAS_GAIA:
            conn.execute(
                text(
                    "INSERT INTO catalogo_contrapartida_obrigatoria "
                    "(rede_id, codigo, tipo, descricao, ordem) "
                    "VALUES ('gaia', :codigo, :tipo, :descricao, :ordem) "
                    "ON CONFLICT (rede_id, codigo) DO NOTHING"
                ),
                {"codigo": codigo, "tipo": tipo, "descricao": descricao, "ordem": ordem},
            )


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS catalogo_contrapartida_obrigatoria;")
    op.execute("ALTER TABLE diagnostico_ies DROP COLUMN IF EXISTS ror_id;")
    op.execute("ALTER TABLE diagnostico_ies DROP COLUMN IF EXISTS openalex_id;")
