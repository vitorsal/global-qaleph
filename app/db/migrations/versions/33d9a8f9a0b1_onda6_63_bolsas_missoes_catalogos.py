"""onda6_63_bolsas_missoes_catalogos

Onda 2 (M3): Catálogos normativos de benefícios (Portaria 1/2020 e 315/2024),
país->moeda e cidades de alto custo; novos campos, tabelas e CHECKs (NOT VALID)
em bolsas_mobilidade, bolsa_periodos, missoes_trabalho, bolsas_cotas e beneficiarios.

Revision ID: 33d9a8f9a0b1
Revises: 32c8f7e8f9a0
Create Date: 2026-11-20 19:30:00.000000
"""

from collections.abc import Sequence
import json
from pathlib import Path
import unicodedata

from alembic import op
import sqlalchemy as sa

revision: str = "33d9a8f9a0b1"
down_revision: str | Sequence[str] | None = "32c8f7e8f9a0"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _norm(texto: str) -> str:
    nfkd = unicodedata.normalize("NFKD", texto or "")
    sem_acento = "".join(c for c in nfkd if not unicodedata.combining(c))
    return " ".join(sem_acento.lower().split())


# Seed Portaria CAPES nº 1/2020 (vigência 2020-01-01) + Portaria CAPES nº 315/2024 (2024-02-01)
_BENEFICIOS_SEED: list[tuple[str | None, str, str, str | None, str | None, float, str, str]] = [
    # Mensalidades Exterior - Professor Visitante Sênior
    ("PROFESSOR_VISITANTE_SENIOR", "mensalidade", "USD", None, None, 2300.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("PROFESSOR_VISITANTE_SENIOR", "mensalidade", "EUR", None, None, 2300.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("PROFESSOR_VISITANTE_SENIOR", "mensalidade", "GBP", None, None, 1900.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("PROFESSOR_VISITANTE_SENIOR", "mensalidade", "CAD", None, None, 3060.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("PROFESSOR_VISITANTE_SENIOR", "mensalidade", "AUD", None, None, 3420.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("PROFESSOR_VISITANTE_SENIOR", "mensalidade", "JPY", None, None, 311300.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("PROFESSOR_VISITANTE_SENIOR", "mensalidade", "SEK", None, None, 20780.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("PROFESSOR_VISITANTE_SENIOR", "mensalidade", "DKK", None, None, 17160.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("PROFESSOR_VISITANTE_SENIOR", "mensalidade", "NOK", None, None, 18670.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("PROFESSOR_VISITANTE_SENIOR", "mensalidade", "CHF", None, None, 2810.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    # Mensalidades Exterior - Professor Visitante Júnior
    ("PROFESSOR_VISITANTE_JUNIOR", "mensalidade", "USD", None, None, 2100.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("PROFESSOR_VISITANTE_JUNIOR", "mensalidade", "EUR", None, None, 2100.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("PROFESSOR_VISITANTE_JUNIOR", "mensalidade", "GBP", None, None, 1700.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("PROFESSOR_VISITANTE_JUNIOR", "mensalidade", "CAD", None, None, 2660.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("PROFESSOR_VISITANTE_JUNIOR", "mensalidade", "AUD", None, None, 3000.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("PROFESSOR_VISITANTE_JUNIOR", "mensalidade", "JPY", None, None, 270700.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("PROFESSOR_VISITANTE_JUNIOR", "mensalidade", "SEK", None, None, 18980.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("PROFESSOR_VISITANTE_JUNIOR", "mensalidade", "DKK", None, None, 15670.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("PROFESSOR_VISITANTE_JUNIOR", "mensalidade", "NOK", None, None, 17050.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("PROFESSOR_VISITANTE_JUNIOR", "mensalidade", "CHF", None, None, 2570.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    # Mensalidades Exterior - Doutorado Sanduíche e Capacitação
    ("DOUTORADO_SANDUICHE_EXTERIOR", "mensalidade", "USD", None, None, 1300.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("DOUTORADO_SANDUICHE_EXTERIOR", "mensalidade", "EUR", None, None, 1300.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("DOUTORADO_SANDUICHE_EXTERIOR", "mensalidade", "GBP", None, None, 1300.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("DOUTORADO_SANDUICHE_EXTERIOR", "mensalidade", "CAD", None, None, 1470.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("DOUTORADO_SANDUICHE_EXTERIOR", "mensalidade", "AUD", None, None, 1650.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("DOUTORADO_SANDUICHE_EXTERIOR", "mensalidade", "JPY", None, None, 148890.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("DOUTORADO_SANDUICHE_EXTERIOR", "mensalidade", "SEK", None, None, 11750.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("DOUTORADO_SANDUICHE_EXTERIOR", "mensalidade", "DKK", None, None, 9700.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("DOUTORADO_SANDUICHE_EXTERIOR", "mensalidade", "NOK", None, None, 10550.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("DOUTORADO_SANDUICHE_EXTERIOR", "mensalidade", "CHF", None, None, 1590.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("CAPACITACAO_CURTA_DURACAO", "mensalidade", "USD", None, None, 1300.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("CAPACITACAO_CURTA_DURACAO", "mensalidade", "EUR", None, None, 1300.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("CAPACITACAO_CURTA_DURACAO", "mensalidade", "GBP", None, None, 1300.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("CAPACITACAO_CURTA_DURACAO", "mensalidade", "CAD", None, None, 1470.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("CAPACITACAO_CURTA_DURACAO", "mensalidade", "AUD", None, None, 1650.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("CAPACITACAO_CURTA_DURACAO", "mensalidade", "JPY", None, None, 148890.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("CAPACITACAO_CURTA_DURACAO", "mensalidade", "SEK", None, None, 11750.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("CAPACITACAO_CURTA_DURACAO", "mensalidade", "DKK", None, None, 9700.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("CAPACITACAO_CURTA_DURACAO", "mensalidade", "NOK", None, None, 10550.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("CAPACITACAO_CURTA_DURACAO", "mensalidade", "CHF", None, None, 1590.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    # Mensalidades Brasil (Portaria 1/2020 Anexo I Tabela 2)
    ("PROFESSOR_VISITANTE_BRASIL", "mensalidade", "BRL", "BRASIL", None, 14000.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("JOVEM_TALENTO_BRASIL", "mensalidade", "BRL", "BRASIL", None, 8000.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("POS_DOUTORADO_BRASIL", "mensalidade", "BRL", "BRASIL", None, 4100.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    ("DOUTORADO_SANDUICHE_BRASIL", "mensalidade", "BRL", "BRASIL", None, 2200.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    # Auxílio Deslocamento Exterior (Anexo II Tabela 1)
    (None, "auxilio_deslocamento", "USD", "AFRICA", None, 1300.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "USD", "AMERICA_CENTRAL", None, 1260.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "USD", "AMERICA_NORTE", None, 1260.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "CAD", "AMERICA_NORTE", None, 1680.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "USD", "AMERICA_SUL", None, 550.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "USD", "ASIA", None, 1730.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "JPY", "ASIA", None, 184380.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "USD", "EUROPA", None, 1050.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "EUR", "EUROPA", None, 950.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "GBP", "EUROPA", None, 850.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "SEK", "EUROPA", None, 10320.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "DKK", "EUROPA", None, 7120.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "NOK", "EUROPA", None, 9550.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "CHF", "EUROPA", None, 1050.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "USD", "OCEANIA", None, 2240.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "AUD", "OCEANIA", None, 3320.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    # Auxílio Deslocamento Brasil (Anexo II Tabela 2)
    (None, "auxilio_deslocamento", "BRL", "AFRICA", None, 5190.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "BRL", "AMERICA_CENTRAL", None, 5050.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "BRL", "AMERICA_NORTE", None, 5050.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "BRL", "AMERICA_SUL", None, 2200.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "BRL", "ASIA", None, 6910.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "BRL", "EUROPA", None, 4190.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "auxilio_deslocamento", "BRL", "OCEANIA", None, 8970.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    # Auxílio Instalação Brasil (Anexo III Tabela 2)
    (None, "auxilio_instalacao", "BRL", "BRASIL", None, 2200.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    # Seguro Saúde Exterior (Anexo IV Tabela 1 - Solteiro)
    (None, "seguro_saude", "USD", None, "solteiro", 90.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "seguro_saude", "EUR", None, "solteiro", 90.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "seguro_saude", "GBP", None, "solteiro", 90.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "seguro_saude", "CAD", None, "solteiro", 100.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "seguro_saude", "AUD", None, "solteiro", 110.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "seguro_saude", "JPY", None, "solteiro", 9480.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "seguro_saude", "SEK", None, "solteiro", 810.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "seguro_saude", "DKK", None, "solteiro", 670.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "seguro_saude", "NOK", None, "solteiro", 730.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "seguro_saude", "CHF", None, "solteiro", 110.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    # Seguro Saúde Brasil (Anexo IV Tabela 2)
    (None, "seguro_saude", "BRL", "BRASIL", "solteiro", 400.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    # Adicional Localidade (Portaria CAPES nº 315/2024 Anexo I)
    (None, "adicional_localidade", "USD", None, None, 400.00, "Portaria CAPES nº 315/2024", "2024-02-01"),
    (None, "adicional_localidade", "EUR", None, None, 400.00, "Portaria CAPES nº 315/2024", "2024-02-01"),
    (None, "adicional_localidade", "GBP", None, None, 400.00, "Portaria CAPES nº 315/2024", "2024-02-01"),
    (None, "adicional_localidade", "CAD", None, None, 452.00, "Portaria CAPES nº 315/2024", "2024-02-01"),
    (None, "adicional_localidade", "AUD", None, None, 507.00, "Portaria CAPES nº 315/2024", "2024-02-01"),
    (None, "adicional_localidade", "JPY", None, None, 45812.00, "Portaria CAPES nº 315/2024", "2024-02-01"),
    (None, "adicional_localidade", "SEK", None, None, 3610.00, "Portaria CAPES nº 315/2024", "2024-02-01"),
    (None, "adicional_localidade", "DKK", None, None, 3000.00, "Portaria CAPES nº 315/2024", "2024-02-01"),
    (None, "adicional_localidade", "NOK", None, None, 3250.00, "Portaria CAPES nº 315/2024", "2024-02-01"),
    (None, "adicional_localidade", "CHF", None, None, 500.00, "Portaria CAPES nº 315/2024", "2024-02-01"),
    # Adicional Dependente - Mensalidade e Instalação (Anexo V e Anexo III Tabela 3)
    (None, "adicional_dependente_mensalidade", "USD", None, "1_dependente", 200.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "adicional_dependente_mensalidade", "USD", None, "2_dependentes", 400.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "adicional_dependente_mensalidade", "EUR", None, "1_dependente", 200.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "adicional_dependente_mensalidade", "EUR", None, "2_dependentes", 400.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "adicional_dependente_mensalidade", "GBP", None, "1_dependente", 200.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
    (None, "adicional_dependente_mensalidade", "GBP", None, "2_dependentes", 400.00, "Portaria CAPES nº 1/2020", "2020-01-01"),
]

_PAIS_MOEDA_SEED: list[tuple[str, str, str]] = [
    ("Brasil", "BRL", "AMERICA_LATINA_CARIBE"),
    ("Estados Unidos", "USD", "AMERICA_NORTE"),
    ("Canadá", "CAD", "AMERICA_NORTE"),
    ("Reino Unido", "GBP", "EUROPA"),
    ("Austrália", "AUD", "OCEANIA"),
    ("Japão", "JPY", "ASIA"),
    ("Suécia", "SEK", "EUROPA"),
    ("Dinamarca", "DKK", "EUROPA"),
    ("Noruega", "NOK", "EUROPA"),
    ("Suíça", "CHF", "EUROPA"),
    ("Alemanha", "EUR", "EUROPA"),
    ("Áustria", "EUR", "EUROPA"),
    ("Bélgica", "EUR", "EUROPA"),
    ("Espanha", "EUR", "EUROPA"),
    ("Finlândia", "EUR", "EUROPA"),
    ("França", "EUR", "EUROPA"),
    ("Grécia", "EUR", "EUROPA"),
    ("Holanda", "EUR", "EUROPA"),
    ("Países Baixos", "EUR", "EUROPA"),
    ("Irlanda", "EUR", "EUROPA"),
    ("Israel", "EUR", "ASIA"),
    ("Itália", "EUR", "EUROPA"),
    ("Luxemburgo", "EUR", "EUROPA"),
    ("Polônia", "EUR", "EUROPA"),
    ("Portugal", "EUR", "EUROPA"),
    ("República Tcheca", "EUR", "EUROPA"),
    ("China", "USD", "ASIA"),
    ("Índia", "USD", "ASIA"),
    ("Rússia", "USD", "EUROPA"),
    ("África do Sul", "USD", "AFRICA"),
    ("Chile", "USD", "AMERICA_LATINA_CARIBE"),
    ("Colômbia", "USD", "AMERICA_LATINA_CARIBE"),
    ("México", "USD", "AMERICA_LATINA_CARIBE"),
    ("Argentina", "USD", "AMERICA_LATINA_CARIBE"),
    ("Coreia do Sul", "USD", "ASIA"),
]


def upgrade() -> None:
    # 1. Catálogos normativos (FIN-21, FIN-22, FIN-23)
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS catalogo_valor_beneficio (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            modalidade VARCHAR(64),
            beneficio VARCHAR(64) NOT NULL,
            moeda VARCHAR(8) NOT NULL,
            regiao VARCHAR(64),
            condicao_familiar VARCHAR(32),
            valor NUMERIC(14, 2) NOT NULL CHECK (valor >= 0),
            portaria VARCHAR(64) NOT NULL,
            vigencia_inicio DATE NOT NULL,
            ativo BOOLEAN NOT NULL DEFAULT TRUE,
            criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE UNIQUE INDEX IF NOT EXISTS uq_catalogo_valor_beneficio_chave
            ON catalogo_valor_beneficio (
                COALESCE(modalidade, ''),
                beneficio,
                moeda,
                COALESCE(regiao, ''),
                COALESCE(condicao_familiar, ''),
                portaria,
                vigencia_inicio
            );

        CREATE TABLE IF NOT EXISTS catalogo_pais_moeda (
            pais VARCHAR(128) PRIMARY KEY,
            moeda VARCHAR(8) NOT NULL,
            regiao VARCHAR(64),
            portaria VARCHAR(64) NOT NULL DEFAULT 'Portaria CAPES nº 1/2020'
        );

        CREATE TABLE IF NOT EXISTS catalogo_cidade_alto_custo (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            cidade VARCHAR(128) NOT NULL,
            pais VARCHAR(128) NOT NULL,
            cidade_normalizada VARCHAR(128) NOT NULL,
            pais_normalizado VARCHAR(128) NOT NULL,
            portaria VARCHAR(64) NOT NULL DEFAULT 'Portaria CAPES nº 315/2024',
            ativo BOOLEAN NOT NULL DEFAULT TRUE,
            criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE UNIQUE INDEX IF NOT EXISTS uq_catalogo_cidade_alto_custo_norm
            ON catalogo_cidade_alto_custo (cidade_normalizada, pais_normalizado);
        """
    )

    conn = op.get_bind()
    for mod, ben, moeda, reg, cond, val, port, vig in _BENEFICIOS_SEED:
        conn.execute(
            sa.text(
                """
                INSERT INTO catalogo_valor_beneficio
                    (modalidade, beneficio, moeda, regiao, condicao_familiar, valor, portaria, vigencia_inicio)
                VALUES (:mod, :ben, :moeda, :reg, :cond, :val, :port, :vig)
                ON CONFLICT DO NOTHING
                """
            ),
            {"mod": mod, "ben": ben, "moeda": moeda, "reg": reg, "cond": cond, "val": val, "port": port, "vig": vig},
        )

    for pais, moeda, regiao in _PAIS_MOEDA_SEED:
        conn.execute(
            sa.text(
                """
                INSERT INTO catalogo_pais_moeda (pais, moeda, regiao)
                VALUES (:pais, :moeda, :regiao)
                ON CONFLICT (pais) DO NOTHING
                """
            ),
            {"pais": pais, "moeda": moeda, "regiao": regiao},
        )

    seed_path = Path(__file__).resolve().parents[2] / "seeds" / "catalogo_cidade_alto_custo_315_2024.json"
    if seed_path.exists():
        cidades = json.loads(seed_path.read_text(encoding="utf-8"))
        for item in cidades:
            cidade = item["cidade"]
            pais = item["pais"]
            conn.execute(
                sa.text(
                    """
                    INSERT INTO catalogo_cidade_alto_custo
                        (cidade, pais, cidade_normalizada, pais_normalizado)
                    VALUES (:cidade, :pais, :cn, :pn)
                    ON CONFLICT (cidade_normalizada, pais_normalizado) DO NOTHING
                    """
                ),
                {"cidade": cidade, "pais": pais, "cn": _norm(cidade), "pn": _norm(pais)},
            )

    # 2. bolsas_mobilidade (FIN-19, FIN-20, FIN-22, FIN-24, FIN-27, FIN-29, FRM-02, CK-03)
    op.execute(
        """
        ALTER TABLE bolsas_mobilidade
            ADD COLUMN IF NOT EXISTS finalidade_capacitacao VARCHAR(64),
            ADD COLUMN IF NOT EXISTS qtd_dependentes INTEGER NOT NULL DEFAULT 0,
            ADD COLUMN IF NOT EXISTS valor_adicional_dependente_mensal NUMERIC(14, 2),
            ADD COLUMN IF NOT EXISTS valor_adicional_dependente_deslocamento NUMERIC(14, 2),
            ADD COLUMN IF NOT EXISTS valor_adicional_dependente_instalacao NUMERIC(14, 2),
            ADD COLUMN IF NOT EXISTS valor_adicional_dependente_seguro NUMERIC(14, 2),
            ADD COLUMN IF NOT EXISTS data_retorno_previsto DATE GENERATED ALWAYS AS (data_fim + 60) STORED,
            ADD COLUMN IF NOT EXISTS situacao_retorno VARCHAR(32),
            ADD COLUMN IF NOT EXISTS intersticio_adiado_ate DATE;

        ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_status;
        ALTER TABLE bolsas_mobilidade ADD CONSTRAINT ck_bolsas_status CHECK (
            status IS NULL OR status IN (
                'rascunho', 'planejada', 'concedida', 'implementada',
                'em_andamento', 'em_curso', 'suspensa_licenca_parental',
                'concluida', 'cancelada', 'desistencia', 'em_intersticio', 'finalizada'
            )
        ) NOT VALID;

        ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_finalidade_capacitacao;
        ALTER TABLE bolsas_mobilidade ADD CONSTRAINT ck_bolsas_finalidade_capacitacao CHECK (
            finalidade_capacitacao IS NULL OR lower(btrim(finalidade_capacitacao)) <> 'linguistica'
        ) NOT VALID;

        ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_duracao_obrigatoria;
        ALTER TABLE bolsas_mobilidade ADD CONSTRAINT ck_bolsas_duracao_obrigatoria CHECK (
            status IS NULL
            OR status IN ('planejada', 'rascunho')
            OR (
                CASE
                    WHEN modalidade IN ('CAPACITACAO_CURTA_DURACAO', 'CAPACITACAO_CURTA')
                        THEN duracao_dias IS NOT NULL
                    ELSE duracao_meses IS NOT NULL
                END
            )
        ) NOT VALID;

        ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_qtd_dependentes;
        ALTER TABLE bolsas_mobilidade ADD CONSTRAINT ck_bolsas_qtd_dependentes CHECK (
            qtd_dependentes BETWEEN 0 AND 2
        ) NOT VALID;

        ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_situacao_retorno;
        ALTER TABLE bolsas_mobilidade ADD CONSTRAINT ck_bolsas_situacao_retorno CHECK (
            situacao_retorno IS NULL OR situacao_retorno IN ('no_prazo', 'vencido', 'regularizado')
        ) NOT VALID;

        ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_valores_nao_negativos;
        ALTER TABLE bolsas_mobilidade ADD CONSTRAINT ck_bolsas_valores_nao_negativos CHECK (
            (valor_mensal IS NULL OR valor_mensal >= 0)
            AND (valor_mensalidade IS NULL OR valor_mensalidade >= 0)
            AND (valor_auxilio_deslocamento IS NULL OR valor_auxilio_deslocamento >= 0)
            AND (valor_auxilio_instalacao IS NULL OR valor_auxilio_instalacao >= 0)
            AND (valor_seguro_saude IS NULL OR valor_seguro_saude >= 0)
            AND (valor_adicional_localidade IS NULL OR valor_adicional_localidade >= 0)
            AND (valor_total_concessao IS NULL OR valor_total_concessao >= 0)
            AND (valor_adicional_dependente_mensal IS NULL OR valor_adicional_dependente_mensal >= 0)
            AND (valor_adicional_dependente_deslocamento IS NULL OR valor_adicional_dependente_deslocamento >= 0)
            AND (valor_adicional_dependente_instalacao IS NULL OR valor_adicional_dependente_instalacao >= 0)
            AND (valor_adicional_dependente_seguro IS NULL OR valor_adicional_dependente_seguro >= 0)
            AND (taxa_conversao IS NULL OR taxa_conversao > 0)
        ) NOT VALID;
        """
    )

    # Trigger de duração acumulada e vigência da Rede (FIN-27)
    op.execute(
        """
        CREATE OR REPLACE FUNCTION fn_bolsas_duracao_acumulada_e_vigencia()
        RETURNS TRIGGER AS $$
        DECLARE
            v_acumulada NUMERIC(5, 1);
            v_periodo_fim DATE;
        BEGIN
            IF NEW.bolsa_origem_id IS NOT NULL THEN
                WITH RECURSIVE cadeia AS (
                    SELECT id, bolsa_origem_id, COALESCE(duracao_meses, 0)::NUMERIC AS meses, ARRAY[id] AS path
                    FROM bolsas_mobilidade
                    WHERE id = NEW.bolsa_origem_id
                    UNION ALL
                    SELECT b.id, b.bolsa_origem_id, COALESCE(b.duracao_meses, 0)::NUMERIC, c.path || b.id
                    FROM bolsas_mobilidade b
                    JOIN cadeia c ON b.id = c.bolsa_origem_id
                    WHERE NOT (b.id = ANY(c.path))
                )
                SELECT COALESCE(SUM(meses), 0) INTO v_acumulada FROM cadeia;
                NEW.duracao_acumulada_meses := ROUND(v_acumulada + COALESCE(NEW.duracao_meses, 0), 1);
            ELSIF NEW.duracao_meses IS NOT NULL THEN
                NEW.duracao_acumulada_meses := ROUND(NEW.duracao_meses::NUMERIC, 1);
            END IF;

            IF NEW.data_fim IS NOT NULL THEN
                SELECT periodo_fim INTO v_periodo_fim
                FROM painel_config
                WHERE rede_id = NEW.rede_id
                LIMIT 1;

                IF v_periodo_fim IS NOT NULL AND NEW.data_fim > v_periodo_fim THEN
                    RAISE EXCEPTION 'Data final da bolsa (%) ultrapassa a vigência da Rede (%)',
                        NEW.data_fim, v_periodo_fim
                        USING ERRCODE = '23514';
                END IF;
            END IF;

            RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;

        DROP TRIGGER IF EXISTS trg_bolsas_duracao_acumulada_e_vigencia ON bolsas_mobilidade;
        CREATE TRIGGER trg_bolsas_duracao_acumulada_e_vigencia
            BEFORE INSERT OR UPDATE ON bolsas_mobilidade
            FOR EACH ROW
            EXECUTE FUNCTION fn_bolsas_duracao_acumulada_e_vigencia();
        """
    )

    # 3. bolsa_periodos (FIN-26)
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS bolsa_periodos (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            bolsa_id UUID NOT NULL REFERENCES bolsas_mobilidade(id) ON DELETE CASCADE,
            ordem INTEGER NOT NULL DEFAULT 1,
            inicio DATE NOT NULL,
            fim DATE NOT NULL,
            criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            CONSTRAINT ck_bolsa_periodos_datas CHECK (fim >= inicio)
        );
        CREATE INDEX IF NOT EXISTS ix_bolsa_periodos_bolsa_id
            ON bolsa_periodos (bolsa_id);
        """
    )

    # 4. missoes_trabalho (FIN-16, FIN-17, DIM-05, CK-04)
    op.execute(
        """
        ALTER TABLE missoes_trabalho
            ADD COLUMN IF NOT EXISTS taxa_conversao_bc NUMERIC(12, 6),
            ADD COLUMN IF NOT EXISTS data_pagamento_diaria DATE,
            ADD COLUMN IF NOT EXISTS afastamento_arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
            ADD COLUMN IF NOT EXISTS seguro_cortesia BOOLEAN NOT NULL DEFAULT FALSE,
            ADD COLUMN IF NOT EXISTS continente VARCHAR(32),
            ADD COLUMN IF NOT EXISTS is_brics BOOLEAN NOT NULL DEFAULT FALSE,
            ADD COLUMN IF NOT EXISTS formato VARCHAR(16) NOT NULL DEFAULT 'presencial';

        ALTER TABLE missoes_trabalho DROP CONSTRAINT IF EXISTS ck_missoes_fluxo_in_grupo_b;
        ALTER TABLE missoes_trabalho ADD CONSTRAINT ck_missoes_fluxo_in_grupo_b CHECK (
            tipo_fluxo <> 'IN'
            OR grupo_pais_portaria_132 IS NULL
            OR grupo_pais_portaria_132 = 'B'
        ) NOT VALID;

        ALTER TABLE missoes_trabalho DROP CONSTRAINT IF EXISTS ck_missoes_sem_seguro_cortesia;
        ALTER TABLE missoes_trabalho ADD CONSTRAINT ck_missoes_sem_seguro_cortesia CHECK (
            seguro_cortesia = FALSE
        ) NOT VALID;

        ALTER TABLE missoes_trabalho DROP CONSTRAINT IF EXISTS ck_missoes_continente;
        ALTER TABLE missoes_trabalho ADD CONSTRAINT ck_missoes_continente CHECK (
            continente IS NULL OR continente IN (
                'AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA'
            )
        ) NOT VALID;

        ALTER TABLE missoes_trabalho DROP CONSTRAINT IF EXISTS ck_missoes_formato;
        ALTER TABLE missoes_trabalho ADD CONSTRAINT ck_missoes_formato CHECK (
            formato IN ('presencial', 'virtual', 'hibrido')
        ) NOT VALID;

        ALTER TABLE missoes_trabalho DROP CONSTRAINT IF EXISTS ck_missoes_categoria_membro;
        ALTER TABLE missoes_trabalho ADD CONSTRAINT ck_missoes_categoria_membro CHECK (
            categoria_membro IS NULL OR categoria_membro IN (
                'pos_graduando', 'docente', 'pesquisador', 'gestor', 'tecnico'
            )
        ) NOT VALID;

        ALTER TABLE missoes_trabalho DROP CONSTRAINT IF EXISTS ck_missoes_valores_nao_negativos;
        ALTER TABLE missoes_trabalho ADD CONSTRAINT ck_missoes_valores_nao_negativos CHECK (
            (valor_total IS NULL OR valor_total >= 0)
            AND (valor_passagens IS NULL OR valor_passagens >= 0)
            AND (valor_diarias IS NULL OR valor_diarias >= 0)
            AND (valor_seguro IS NULL OR valor_seguro >= 0)
            AND (valor_diaria_unitario IS NULL OR valor_diaria_unitario >= 0)
            AND (qtd_diarias IS NULL OR qtd_diarias >= 0)
            AND (diarias_equivalentes_auxpe IS NULL OR diarias_equivalentes_auxpe >= 0)
            AND (taxa_conversao_bc IS NULL OR taxa_conversao_bc > 0)
        ) NOT VALID;

        ALTER TABLE missoes_trabalho DROP CONSTRAINT IF EXISTS ck_missoes_diarias_equivalentes_auxpe;
        ALTER TABLE missoes_trabalho ADD CONSTRAINT ck_missoes_diarias_equivalentes_auxpe CHECK (
            diarias_equivalentes_auxpe IS NULL OR diarias_equivalentes_auxpe <= duracao_dias - 1
        ) NOT VALID;
        """
    )

    # 5. bolsas_cotas (FIN-31, CK-07)
    op.execute(
        """
        ALTER TABLE bolsas_cotas DROP CONSTRAINT IF EXISTS ck_bolsas_cotas_modalidade;
        ALTER TABLE bolsas_cotas ADD CONSTRAINT ck_bolsas_cotas_modalidade CHECK (
            modalidade IS NULL OR modalidade IN (
                'DOUTORADO_SANDUICHE_EXTERIOR', 'PROFESSOR_VISITANTE_SENIOR',
                'PROFESSOR_VISITANTE_JUNIOR', 'CAPACITACAO_CURTA_DURACAO',
                'PROFESSOR_VISITANTE_BRASIL', 'JOVEM_TALENTO_BRASIL',
                'POS_DOUTORADO_BRASIL', 'DOUTORADO_SANDUICHE_BRASIL',
                'DOUTORADO_SANDUICHE', 'PROFESSOR_VISITANTE_OUT', 'CAPACITACAO_CURTA',
                'PROFESSOR_VISITANTE_IN', 'JOVEM_TALENTO', 'POS_DOC_IN'
            )
        ) NOT VALID;

        ALTER TABLE bolsas_cotas DROP CONSTRAINT IF EXISTS ck_bolsas_cotas_valor_total_consistente;
        ALTER TABLE bolsas_cotas ADD CONSTRAINT ck_bolsas_cotas_valor_total_consistente CHECK (
            valor_total IS NULL
            OR quantidade IS NULL
            OR valor_unitario IS NULL
            OR valor_total = ROUND(quantidade * valor_unitario, 2)
        ) NOT VALID;

        ALTER TABLE bolsas_cotas DROP CONSTRAINT IF EXISTS ck_bolsas_cotas_valores_nao_negativos;
        ALTER TABLE bolsas_cotas ADD CONSTRAINT ck_bolsas_cotas_valores_nao_negativos CHECK (
            (duracao_meses IS NULL OR duracao_meses >= 0)
            AND (quantidade IS NULL OR quantidade >= 0)
            AND (valor_unitario IS NULL OR valor_unitario >= 0)
            AND (valor_total IS NULL OR valor_total >= 0)
            AND (valor_original_aprovado IS NULL OR valor_original_aprovado >= 0)
        ) NOT VALID;
        """
    )

    # 6. beneficiarios (FRM-10)
    op.execute(
        """
        ALTER TABLE beneficiarios
            ADD COLUMN IF NOT EXISTS procurador_nome VARCHAR(255),
            ADD COLUMN IF NOT EXISTS procurador_documento VARCHAR(64),
            ADD COLUMN IF NOT EXISTS procuracao_arquivo_id UUID REFERENCES arquivos(id) ON DELETE SET NULL,
            ADD COLUMN IF NOT EXISTS endereco_profissional TEXT,
            ADD COLUMN IF NOT EXISTS telefone VARCHAR(32),
            ADD COLUMN IF NOT EXISTS data_titulacao_doutorado VARCHAR(10);
        """
    )


def downgrade() -> None:
    op.execute(
        """
        ALTER TABLE beneficiarios
            DROP COLUMN IF EXISTS telefone,
            DROP COLUMN IF EXISTS endereco_profissional,
            DROP COLUMN IF EXISTS procuracao_arquivo_id,
            DROP COLUMN IF EXISTS procurador_documento,
            DROP COLUMN IF EXISTS procurador_nome;
        """
    )
    op.execute(
        """
        ALTER TABLE bolsas_cotas DROP CONSTRAINT IF EXISTS ck_bolsas_cotas_valores_nao_negativos;
        ALTER TABLE bolsas_cotas DROP CONSTRAINT IF EXISTS ck_bolsas_cotas_valor_total_consistente;
        ALTER TABLE bolsas_cotas DROP CONSTRAINT IF EXISTS ck_bolsas_cotas_modalidade;
        """
    )
    op.execute(
        """
        ALTER TABLE missoes_trabalho DROP CONSTRAINT IF EXISTS ck_missoes_diarias_equivalentes_auxpe;
        ALTER TABLE missoes_trabalho DROP CONSTRAINT IF EXISTS ck_missoes_valores_nao_negativos;
        ALTER TABLE missoes_trabalho DROP CONSTRAINT IF EXISTS ck_missoes_categoria_membro;
        ALTER TABLE missoes_trabalho DROP CONSTRAINT IF EXISTS ck_missoes_formato;
        ALTER TABLE missoes_trabalho DROP CONSTRAINT IF EXISTS ck_missoes_continente;
        ALTER TABLE missoes_trabalho DROP CONSTRAINT IF EXISTS ck_missoes_sem_seguro_cortesia;
        ALTER TABLE missoes_trabalho DROP CONSTRAINT IF EXISTS ck_missoes_fluxo_in_grupo_b;
        ALTER TABLE missoes_trabalho
            DROP COLUMN IF EXISTS formato,
            DROP COLUMN IF EXISTS is_brics,
            DROP COLUMN IF EXISTS continente,
            DROP COLUMN IF EXISTS seguro_cortesia,
            DROP COLUMN IF EXISTS afastamento_arquivo_id,
            DROP COLUMN IF EXISTS data_pagamento_diaria,
            DROP COLUMN IF EXISTS taxa_conversao_bc;
        """
    )
    op.execute("DROP TABLE IF EXISTS bolsa_periodos;")
    op.execute(
        """
        DROP TRIGGER IF EXISTS trg_bolsas_duracao_acumulada_e_vigencia ON bolsas_mobilidade;
        DROP FUNCTION IF EXISTS fn_bolsas_duracao_acumulada_e_vigencia();
        ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_valores_nao_negativos;
        ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_situacao_retorno;
        ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_qtd_dependentes;
        ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_duracao_obrigatoria;
        ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_finalidade_capacitacao;
        ALTER TABLE bolsas_mobilidade DROP CONSTRAINT IF EXISTS ck_bolsas_status;
        ALTER TABLE bolsas_mobilidade ADD CONSTRAINT ck_bolsas_status CHECK (
            status IS NULL OR status IN (
                'planejada', 'concedida', 'implementada', 'em_andamento', 'em_curso',
                'suspensa_licenca_parental', 'concluida', 'cancelada',
                'desistencia', 'em_intersticio', 'finalizada'
            )
        ) NOT VALID;
        ALTER TABLE bolsas_mobilidade
            DROP COLUMN IF EXISTS intersticio_adiado_ate,
            DROP COLUMN IF EXISTS situacao_retorno,
            DROP COLUMN IF EXISTS data_retorno_previsto,
            DROP COLUMN IF EXISTS valor_adicional_dependente_seguro,
            DROP COLUMN IF EXISTS valor_adicional_dependente_instalacao,
            DROP COLUMN IF EXISTS valor_adicional_dependente_deslocamento,
            DROP COLUMN IF EXISTS valor_adicional_dependente_mensal,
            DROP COLUMN IF EXISTS qtd_dependentes,
            DROP COLUMN IF EXISTS finalidade_capacitacao;
        """
    )
    op.execute("DROP TABLE IF EXISTS catalogo_cidade_alto_custo;")
    op.execute("DROP TABLE IF EXISTS catalogo_pais_moeda;")
    op.execute("DROP TABLE IF EXISTS catalogo_valor_beneficio;")
