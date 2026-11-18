"""onda1_1e9_complementos_catalogos

Onda 1 - Passo 1.E.9:
Complementos e catálogos da Onda 1:
- termos: assinaturas dirigente máximo e pró-reitor + ck_termos_tipo e ck_termos_coerencia
- eventos_iah: is_seminario_anual_rede
- visibilidade_internacional: categoria_participante + ck_visibilidade_cat_part
- acolhimento_iah: qtd_atendidos_internacional + ck_acolhimento_qtd_int
- diagnostico_ies: ck_diagnostico_natureza
- diagnostico_bloco_status, catalogo_politica_publica (seed Anexo IV) e
  catalogo_grande_area_capes (seed 9 Grandes Áreas CAPES)
- tema: ck_tema_ods

Revision ID: 13f0b1c2d3e4
Revises: 02e9a0b1c2d3
Create Date: 2026-11-18 14:20:00.000000
"""

from typing import Sequence, Union

from alembic import op
from sqlalchemy import text

revision: str = "13f0b1c2d3e4"
down_revision: Union[str, Sequence[str], None] = "02e9a0b1c2d3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_POLITICAS_ANEXO_IV = [
    ("PP_01", "Programa de Aceleração do Crescimento (Novo PAC)"),
    ("PP_02", "Plano Nacional de Educação (PNE)"),
    ("PP_03", "Política Nacional de Ciência, Tecnologia e Inovação (ENCTI)"),
    ("PP_04", "Nova Indústria Brasil (NIB)"),
    ("PP_05", "Plano de Transformação Ecológica"),
    ("PP_06", "Política Nacional sobre Mudança do Clima (PNMC)"),
    ("PP_07", "Plano de Prevenção e Controle do Desmatamento (PPCDAm/PPCerrado)"),
    ("PP_08", "Política Nacional de Transição Energética"),
    ("PP_09", "Política Nacional de Recursos Hídricos"),
    ("PP_10", "Política Nacional de Biodiversidade"),
    ("PP_11", "Sistema Único de Saúde (SUS) / Complexo Econômico-Industrial da Saúde"),
    ("PP_12", "Política Nacional de Segurança Alimentar e Nutricional (PNSAN)"),
    ("PP_13", "Plano Safra / Agricultura Familiar e Agroecologia"),
    ("PP_14", "Política Nacional de Desenvolvimento Urbano"),
    ("PP_15", "Política Nacional de Mobilidade Urbana"),
    ("PP_16", "Marco Legal do Saneamento Básico"),
    ("PP_17", "Política Nacional de Resíduos Sólidos (PNRS)"),
    ("PP_18", "Política Nacional de Defesa Civil e Gestão de Riscos de Desastres"),
    ("PP_19", "Estratégia Brasileira de Inteligência Artificial (EBIA)"),
    ("PP_20", "Estratégia Nacional de Segurança Cibernética"),
    ("PP_21", "Política Nacional de Educação Digital"),
    ("PP_22", "Política Nacional de Formação de Professores"),
    ("PP_23", "Política Nacional de Cultura"),
    ("PP_24", "Política Nacional de Direitos Humanos"),
    ("PP_25", "Política Nacional de Igualdade Racial"),
    ("PP_26", "Política Nacional para as Mulheres"),
    ("PP_27", "Política Nacional dos Povos Indígenas"),
    ("PP_28", "Política Nacional para a Pessoa com Deficiência"),
    ("PP_29", "Política Nacional de Assistência Social (SUAS)"),
    ("PP_30", "Política Nacional de Segurança Pública e Defesa Social (SUSP)"),
    ("PP_31", "Política Nacional de Defesa / Base Industrial de Defesa"),
    ("PP_32", "Programa Espacial Brasileiro"),
    ("PP_33", "Programa Nuclear Brasileiro"),
    ("PP_34", "Economia do Mar / Amazônia Azul"),
    ("PP_35", "Bioeconomia e Desenvolvimento Sustentável da Amazônia"),
    ("PP_36", "Desenvolvimento Regional (PNDR) / Semiarido"),
    ("PP_37", "Programa Nacional de Pós-Graduação (PNPG)"),
    ("PP_38", "Internacionalização da Educação Superior Brasileira"),
    ("PP_39", "Cooperação Sul-Sul e Integração Latino-Americana"),
    ("PP_40", "Cooperação Científica BRICS e Blocos Estratégicos"),
]

_GRANDES_AREAS_CAPES = [
    ("10000003", "Ciências Exatas e da Terra"),
    ("20000006", "Ciências Biológicas"),
    ("30000009", "Engenharias"),
    ("40000001", "Ciências da Saúde"),
    ("50000004", "Ciências Agrárias"),
    ("60000007", "Ciências Sociais Aplicadas"),
    ("70000000", "Ciências Humanas"),
    ("80000002", "Linguística, Letras e Artes"),
    ("90000005", "Multidisciplinar"),
]


def upgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE termos
                ADD COLUMN IF NOT EXISTS assinatura_dirigente_maximo BOOLEAN NOT NULL DEFAULT false,
                ADD COLUMN IF NOT EXISTS assinatura_pro_reitor BOOLEAN NOT NULL DEFAULT false;

            ALTER TABLE termos
                DROP CONSTRAINT IF EXISTS ck_termos_tipo,
                DROP CONSTRAINT IF EXISTS ck_termos_coerencia,
                DROP CONSTRAINT IF EXISTS ck_termos_assinaturas;

            ALTER TABLE termos
                ADD CONSTRAINT ck_termos_tipo
                CHECK (
                    tipo IS NULL
                    OR tipo IN (
                        'adesao_coordenadora',
                        'adesao_associada',
                        'outorga_projeto',
                        'outorga_bolsista_exterior',
                        'outorga_bolsista_brasil'
                    )
                );

            ALTER TABLE termos
                ADD CONSTRAINT ck_termos_coerencia
                CHECK (
                    tipo IS NULL
                    OR parte_tipo IS NULL
                    OR (tipo LIKE 'adesao%' AND parte_tipo = 'ies')
                    OR (tipo = 'outorga_projeto' AND parte_tipo = 'projeto')
                    OR (tipo LIKE 'outorga_bolsista%' AND parte_tipo = 'beneficiario')
                );
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE eventos_iah
                ADD COLUMN IF NOT EXISTS is_seminario_anual_rede BOOLEAN NOT NULL DEFAULT false;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE visibilidade_internacional
                ADD COLUMN IF NOT EXISTS categoria_participante VARCHAR(24);

            ALTER TABLE visibilidade_internacional
                DROP CONSTRAINT IF EXISTS ck_visibilidade_cat_part;

            ALTER TABLE visibilidade_internacional
                ADD CONSTRAINT ck_visibilidade_cat_part
                CHECK (
                    categoria_participante IS NULL
                    OR categoria_participante IN (
                        'pos_graduando', 'docente', 'pesquisador', 'gestor', 'tecnico'
                    )
                );
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE acolhimento_iah
                ADD COLUMN IF NOT EXISTS qtd_atendidos_internacional INTEGER NOT NULL DEFAULT 0;

            ALTER TABLE acolhimento_iah
                DROP CONSTRAINT IF EXISTS ck_acolhimento_qtd_int;

            ALTER TABLE acolhimento_iah
                ADD CONSTRAINT ck_acolhimento_qtd_int
                CHECK (
                    qtd_atendidos_internacional >= 0
                    AND (qtd_atendidos IS NULL OR qtd_atendidos_internacional <= qtd_atendidos)
                );
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE diagnostico_ies
                DROP CONSTRAINT IF EXISTS ck_diagnostico_natureza;

            ALTER TABLE diagnostico_ies
                ADD CONSTRAINT ck_diagnostico_natureza
                CHECK (
                    natureza_juridica IS NULL
                    OR natureza_juridica IN (
                        'PUBLICA_FEDERAL',
                        'PUBLICA_ESTADUAL',
                        'PUBLICA_MUNICIPAL',
                        'PRIVADA_SEM_FINS_LUCRATIVOS',
                        'IP_PUBLICA',
                        'IP_PRIVADA_SEM_FINS_LUCRATIVOS'
                    )
                );
            """
        )
    )

    conn.execute(
        text(
            """
            CREATE TABLE IF NOT EXISTS diagnostico_bloco_status (
                rede_id VARCHAR REFERENCES painel_config(rede_id) ON DELETE CASCADE,
                ies VARCHAR,
                bloco VARCHAR(48),
                nao_possui BOOLEAN NOT NULL DEFAULT false,
                concluido BOOLEAN NOT NULL DEFAULT false,
                atualizado_em TIMESTAMPTZ DEFAULT now(),
                PRIMARY KEY (rede_id, ies, bloco)
            );

            CREATE TABLE IF NOT EXISTS catalogo_politica_publica (
                codigo VARCHAR(16) PRIMARY KEY,
                nome VARCHAR(255) NOT NULL,
                ativo BOOLEAN NOT NULL DEFAULT true
            );

            CREATE TABLE IF NOT EXISTS catalogo_grande_area_capes (
                codigo VARCHAR(16) PRIMARY KEY,
                nome VARCHAR(128) NOT NULL
            );
            """
        )
    )

    for codigo, nome in _POLITICAS_ANEXO_IV:
        conn.execute(
            text(
                """
                INSERT INTO catalogo_politica_publica (codigo, nome, ativo)
                VALUES (:codigo, :nome, true)
                ON CONFLICT (codigo) DO NOTHING;
                """
            ),
            {"codigo": codigo, "nome": nome},
        )

    for codigo, nome in _GRANDES_AREAS_CAPES:
        conn.execute(
            text(
                """
                INSERT INTO catalogo_grande_area_capes (codigo, nome)
                VALUES (:codigo, :nome)
                ON CONFLICT (codigo) DO NOTHING;
                """
            ),
            {"codigo": codigo, "nome": nome},
        )

    conn.execute(
        text(
            """
            ALTER TABLE tema
                DROP CONSTRAINT IF EXISTS ck_tema_ods;

            ALTER TABLE tema
                ADD CONSTRAINT ck_tema_ods
                CHECK (ods IS NULL OR ods <@ ARRAY[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17]);
            """
        )
    )


def downgrade() -> None:
    conn = op.get_bind()

    conn.execute(
        text(
            """
            ALTER TABLE tema
                DROP CONSTRAINT IF EXISTS ck_tema_ods;
            """
        )
    )

    conn.execute(
        text(
            """
            DROP TABLE IF EXISTS catalogo_grande_area_capes, catalogo_politica_publica, diagnostico_bloco_status;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE diagnostico_ies
                DROP CONSTRAINT IF EXISTS ck_diagnostico_natureza;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE acolhimento_iah
                DROP CONSTRAINT IF EXISTS ck_acolhimento_qtd_int,
                DROP COLUMN IF EXISTS qtd_atendidos_internacional;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE visibilidade_internacional
                DROP CONSTRAINT IF EXISTS ck_visibilidade_cat_part,
                DROP COLUMN IF EXISTS categoria_participante;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE eventos_iah
                DROP COLUMN IF EXISTS is_seminario_anual_rede;
            """
        )
    )

    conn.execute(
        text(
            """
            ALTER TABLE termos
                DROP CONSTRAINT IF EXISTS ck_termos_coerencia,
                DROP CONSTRAINT IF EXISTS ck_termos_tipo,
                DROP COLUMN IF EXISTS assinatura_pro_reitor,
                DROP COLUMN IF EXISTS assinatura_dirigente_maximo;
            """
        )
    )
