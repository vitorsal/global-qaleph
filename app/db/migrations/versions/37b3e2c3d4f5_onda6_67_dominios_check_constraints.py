"""onda6_67_dominios_check_constraints

Onda 2 (M7): Trigger papel_comite x tipo_comite (DOC-11), CHECKs de consistência
e valores financeiros (FIN-35, CK-05, CK-06, CK-08, CK-11) e CHECKs de domínio
(NOT VALID) das colunas [FRONTEND] e [SEM_PROTEÇÃO] (DOM-01..DOM-58).

Revision ID: 37b3e2c3d4f5
Revises: 36a2d1b2c3e4
Create Date: 2026-11-20 19:55:00.000000
"""

from collections.abc import Sequence

from alembic import op

revision: str = "37b3e2c3d4f5"
down_revision: str | Sequence[str] | None = "36a2d1b2c3e4"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_DOMAIN_CHECKS: list[tuple[str, str, str]] = [
    ("presencas_estrangeiros", "ck_presencas_tipo_vinculo", "tipo_vinculo IS NULL OR tipo_vinculo IN ('contratado', 'pos_doc', 'matriculado', 'cooperacao_sem_bolsa', 'visitante_convidado', 'mobilidade_formal', 'outro')"),
    ("acordos_cooperacao", "ck_acordos_nivel_abrangencia", "nivel_abrangencia IS NULL OR lower(nivel_abrangencia) IN ('institucional', 'ppg', 'rede_tematica')"),
    ("bancas_internacionais", "ck_bancas_tipo_participacao", "tipo_participacao IS NULL OR tipo_participacao IN ('examinador_externo', 'coorientador_estrangeiro', 'presidente_convidado', 'membro_externo', 'outro')"),
    ("redes_internacionais", "ck_redes_int_papel_ies", "papel_ies IS NULL OR papel_ies IN ('coordenadora', 'membro', 'parceira', 'participante', 'observadora')"),
    ("visibilidade_internacional", "ck_visibilidade_papel_participacao", "papel_participacao IS NULL OR papel_participacao IN ('palestrante', 'conferencista', 'organizador', 'moderador', 'debatedor', 'expositor', 'autor', 'outro')"),
    ("iniciativas_ioc", "ck_iniciativas_ioc_tipo", "tipo IS NULL OR tipo IN ('disciplina', 'curso', 'workshop', 'seminario', 'programa', 'evento', 'outro')"),
    ("plano_acao_pei", "ck_plano_acao_pei_papel", "papel IS NULL OR lower(papel) IN ('coordenadora', 'associada')"),
    ("plano_acao_pei", "ck_plano_acao_pei_anos", "(ano_inicio IS NULL OR ano_inicio BETWEEN 2017 AND 2030) AND (ano_fim IS NULL OR ano_fim BETWEEN 2017 AND 2035)"),
    ("governanca_ies", "ck_governanca_ies_unidade_ri", "unidade_ri IS NULL OR lower(unidade_ri) IN ('sim', 'nao')"),
    ("governanca_ies", "ck_governanca_ies_centro_ling", "centro_linguistico IS NULL OR lower(centro_linguistico) IN ('sim', 'nao')"),
    ("dimensao_indicador", "ck_dimensao_indicador_situacao_qual", "situacao_atual_qualitativa IS NULL OR situacao_atual_qualitativa IN ('nao_iniciado', 'em_andamento', 'parcialmente_atingido', 'atingido', 'superado')"),
    ("dimensao_baseline_item", "ck_dim_baseline_item_fonte", "fonte IS NULL OR fonte IN ('manual', 'sucupira', 'plataforma_sucupira', 'ies', 'dimensao_baseline_legado', 'outro')"),
    ("diagnostico_mobilidade", "ck_diag_mob_agencia_fomento", "agencia_fomento IS NULL OR agencia_fomento IN ('capes', 'fap', 'cnpq', 'outras_agencias', 'recursos_proprios', 'internacional')"),
    ("diagnostico_mobilidade", "ck_diag_mob_modalidade", "modalidade IS NULL OR modalidade IN ('DOUTORADO_SANDUICHE_EXTERIOR', 'PROFESSOR_VISITANTE_SENIOR', 'PROFESSOR_VISITANTE_JUNIOR', 'CAPACITACAO_CURTA_DURACAO', 'PROFESSOR_VISITANTE_BRASIL', 'JOVEM_TALENTO_BRASIL', 'POS_DOUTORADO_BRASIL', 'DOUTORADO_SANDUICHE_BRASIL', 'DOUTORADO_SANDUICHE', 'PROFESSOR_VISITANTE_OUT', 'CAPACITACAO_CURTA', 'PROFESSOR_VISITANTE_IN', 'JOVEM_TALENTO', 'POS_DOC_IN', 'pos_graduacao', 'docente', 'pesquisador', 'outro')"),
    ("bolsas_mobilidade", "ck_bolsas_fonte_recurso", "fonte_recurso IS NULL OR fonte_recurso IN ('capes', 'fap', 'contrapartida_ies', 'internacional', 'outra')"),
    ("bolsas_mobilidade", "ck_bolsas_continente", "continente IS NULL OR continente IN ('AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA')"),
    ("missoes_trabalho", "ck_missoes_tipo_missao", "tipo_missao IS NULL OR tipo_missao IN ('prospeccao', 'articulacao', 'acompanhamento', 'pesquisa', 'ensino', 'evento', 'outro')"),
    ("riscos", "ck_riscos_probabilidade", "probabilidade IS NULL OR probabilidade IN ('baixa', 'media', 'alta')"),
    ("riscos", "ck_riscos_impacto", "impacto IS NULL OR impacto IN ('baixo', 'medio', 'alto')"),
    ("reunioes", "ck_reunioes_instancia", "instancia IS NULL OR instancia IN ('comite_gestor', 'comite_administrativo', 'coordenacao_tema', 'assembleia_rede', 'outro')"),
    ("termos", "ck_termos_parte_tipo", "parte_tipo IS NULL OR parte_tipo IN ('ies', 'projeto', 'beneficiario', 'comite_gestor')"),
    ("despesas", "ck_despesas_favorecido_tipo_doc", "favorecido_tipo_documento IS NULL OR favorecido_tipo_documento IN ('CPF', 'CNPJ', 'PASSAPORTE', 'ESTRANGEIRO')"),
    ("despesas", "ck_despesas_subtipo", "subtipo_despesa IS NULL OR subtipo_despesa IN ('diaria', 'passagem', 'hospedagem', 'alimentacao', 'servico_pf', 'servico_pj', 'material_consumo', 'evento', 'seguro', 'outro')"),
    ("repasses", "ck_repasses_situacao", "situacao IS NULL OR situacao IN ('em_preenchimento', 'previsto', 'empenhado', 'liquidado', 'pago', 'repassado', 'em_execucao', 'prestacao_contas', 'aprovado', 'cancelado', 'devolvido', 'arquivado')"),
    ("comunicacao_ppgs", "ck_comunicacao_ppgs_nota", "nota IS NULL OR nota IN ('A', '3', '4', '5', '6', '7')"),
    ("comunicacao_ppgs", "ck_comunicacao_ppgs_situacao", "situacao_pagina IS NULL OR situacao_pagina IN ('ativa', 'inativa', 'em_construcao', 'desatualizada', 'pendente')"),
    ("acolhimento_iah", "ck_acolhimento_tipo", "tipo IS NULL OR tipo IN ('recepcao', 'moradia', 'documentacao', 'curso_portugues', 'tutoria', 'integracao', 'outro')"),
    ("acolhimento_iah", "ck_acolhimento_publico", "publico_alvo IS NULL OR publico_alvo IN ('estudante', 'pesquisador', 'docente', 'visitante', 'todos', 'outro')"),
    ("propriedade_intelectual", "ck_pi_fonte_custeio", "fonte_custeio IS NULL OR fonte_custeio IN ('capes', 'fap', 'contrapartida_ies', 'internacional', 'outra')"),
    ("documentos", "ck_documentos_escopo", "escopo IS NULL OR escopo IN ('rede', 'ies', 'projeto', 'bolsa', 'tema')"),
    ("documentos", "ck_documentos_tipo", "tipo IS NULL OR tipo IN ('oficio_autoridade_maxima', 'plano_estrategico_internacionalizacao', 'formulario_ingles', 'carta_apoio_fap', 'comprovante_chegada', 'apolice_seguro', 'comprovante_matricula', 'comprovante_retorno', 'relatorio_final', 'certidao_movimentos_migratorios', 'diploma', 'parecer_orientador', 'outro')"),
    ("documentos", "ck_documentos_etapa", "etapa IS NULL OR etapa IN ('inscricao', 'implementacao', 'chegada', 'execucao', 'retorno', 'prestacao_contas', 'encerramento')"),
    ("editais_internos", "ck_editais_tipo_fluxo", "tipo_fluxo IS NULL OR tipo_fluxo IN ('IN', 'OUT', 'AMBOS')"),
    ("bolsas_cotas", "ck_bolsas_cotas_alocacao_instancia", "alocacao_instancia IS NULL OR alocacao_instancia IN ('comite_gestor', 'tema', 'projeto')"),
    ("beneficiarios", "ck_beneficiarios_genero", "genero IS NULL OR genero IN ('feminino', 'masculino', 'nao_binario', 'outro', 'nao_informado')"),
    ("beneficiarios", "ck_beneficiarios_base_legal", "base_legal_tratamento IS NULL OR base_legal_tratamento IN ('execucao_politica_publica', 'cumprimento_obrigacao_legal', 'consentimento', 'execucao_contrato')"),
    ("beneficiarios", "ck_beneficiarios_regime_vinculo", "regime_vinculo IS NULL OR regime_vinculo IN ('efetivo_permanente', 'substituto', 'visitante', 'voluntario', 'temporario', 'aposentado', 'discente', 'pos_doc', 'sem_vinculo')"),
    ("beneficiarios", "ck_beneficiarios_origem", "origem IS NULL OR origem IN ('manual', 'pedido', 'importacao', 'orcamento', 'coletor')"),
    ("orcamento", "ck_orcamento_fonte", "fonte IS NULL OR fonte IN ('capes', 'fap', 'contrapartida_ies', 'internacional', 'outra')"),
    ("orcamento", "ck_orcamento_papel", "papel IS NULL OR lower(papel) IN ('coordenadora', 'associada', 'rede')"),
    ("diagnostico_ies", "ck_diagnostico_ies_papel", "papel IS NULL OR lower(papel) IN ('coordenadora', 'associada')"),
    ("diagnostico_ies", "ck_diagnostico_ies_uf_sede", "uf_sede IS NULL OR uf_sede ~ '^[A-Z]{2}$'"),
    ("tema", "ck_tema_coordenador_regime", "coordenador_regime_vinculo IS NULL OR coordenador_regime_vinculo IN ('efetivo_permanente', 'substituto', 'visitante', 'voluntario', 'temporario', 'aposentado')"),
    ("tema_ppg", "ck_tema_ppg_modalidade", "modalidade IS NULL OR upper(modalidade) IN ('ACADEMICO', 'PROFISSIONAL', 'MESTRADO', 'DOUTORADO', 'AMBOS')"),
]


def upgrade() -> None:
    # 1. DOC-11: papel_comite x comites.tipo_comite
    op.execute(
        """
        CREATE OR REPLACE FUNCTION fn_membros_comite_papel_por_tipo()
        RETURNS TRIGGER AS $$
        DECLARE
            v_tipo VARCHAR;
        BEGIN
            SELECT tipo_comite INTO v_tipo
            FROM comites
            WHERE id = NEW.comite_id;

            IF v_tipo = 'GESTOR' AND NEW.papel_comite NOT IN ('PRESIDENTE', 'MEMBRO_PRO_REITORIA', 'MEMBRO_RI') THEN
                RAISE EXCEPTION 'Papel % não permitido em comitê GESTOR (DOC-11)', NEW.papel_comite
                    USING ERRCODE = '23514';
            END IF;
            RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;

        DROP TRIGGER IF EXISTS trg_membros_comite_papel_por_tipo ON membros_comite;
        CREATE TRIGGER trg_membros_comite_papel_por_tipo
            BEFORE INSERT OR UPDATE ON membros_comite
            FOR EACH ROW
            EXECUTE FUNCTION fn_membros_comite_papel_por_tipo();
        """
    )

    # 2. FIN-35, CK-05, CK-06, CK-08, CK-11: CHECKs financeiros restantes (NOT VALID)
    op.execute(
        """
        ALTER TABLE faps DROP CONSTRAINT IF EXISTS ck_faps_valores_nao_negativos;
        ALTER TABLE faps ADD CONSTRAINT ck_faps_valores_nao_negativos CHECK (
            (valor_estimado IS NULL OR valor_estimado >= 0)
            AND (valor_repassado IS NULL OR valor_repassado >= 0)
            AND (valor_executado IS NULL OR valor_executado >= 0)
        ) NOT VALID;

        ALTER TABLE faps DROP CONSTRAINT IF EXISTS ck_faps_consistencia_valores;
        ALTER TABLE faps ADD CONSTRAINT ck_faps_consistencia_valores CHECK (
            (valor_executado IS NULL OR valor_repassado IS NULL OR valor_executado <= valor_repassado)
            AND (valor_repassado IS NULL OR valor_estimado IS NULL OR valor_repassado <= valor_estimado)
        ) NOT VALID;

        ALTER TABLE contrapartidas DROP CONSTRAINT IF EXISTS ck_contrapartidas_valor_nao_negativo;
        ALTER TABLE contrapartidas ADD CONSTRAINT ck_contrapartidas_valor_nao_negativo CHECK (
            valor_estimado IS NULL OR valor_estimado >= 0
        ) NOT VALID;

        ALTER TABLE propriedade_intelectual DROP CONSTRAINT IF EXISTS ck_pi_valores_nao_negativos;
        ALTER TABLE propriedade_intelectual ADD CONSTRAINT ck_pi_valores_nao_negativos CHECK (
            (valor_custo_deposito IS NULL OR valor_custo_deposito >= 0)
            AND (valor_custo_manutencao IS NULL OR valor_custo_manutencao >= 0)
            AND (valor_ganho_economico IS NULL OR valor_ganho_economico >= 0)
        ) NOT VALID;

        ALTER TABLE propriedade_intelectual DROP CONSTRAINT IF EXISTS ck_pi_percentual_criadores;
        ALTER TABLE propriedade_intelectual ADD CONSTRAINT ck_pi_percentual_criadores CHECK (
            percentual_participacao_criadores IS NULL
            OR percentual_participacao_criadores BETWEEN 0 AND 100
        ) NOT VALID;

        ALTER TABLE projetos_cooperacao_academica DROP CONSTRAINT IF EXISTS ck_projetos_cooperacao_valor_nao_negativo;
        ALTER TABLE projetos_cooperacao_academica ADD CONSTRAINT ck_projetos_cooperacao_valor_nao_negativo CHECK (
            valor_captado IS NULL OR valor_captado >= 0
        ) NOT VALID;
        """
    )

    # 3. DOM-01..DOM-58: CHECKs de domínio (NOT VALID)
    for tbl, cname, expr in _DOMAIN_CHECKS:
        op.execute(
            f"""
            ALTER TABLE {tbl} DROP CONSTRAINT IF EXISTS {cname};
            ALTER TABLE {tbl} ADD CONSTRAINT {cname} CHECK ({expr}) NOT VALID;
            """
        )


def downgrade() -> None:
    for tbl, cname, _ in reversed(_DOMAIN_CHECKS):
        op.execute(f"ALTER TABLE {tbl} DROP CONSTRAINT IF EXISTS {cname};")

    op.execute(
        """
        ALTER TABLE projetos_cooperacao_academica DROP CONSTRAINT IF EXISTS ck_projetos_cooperacao_valor_nao_negativo;
        ALTER TABLE propriedade_intelectual DROP CONSTRAINT IF EXISTS ck_pi_percentual_criadores;
        ALTER TABLE propriedade_intelectual DROP CONSTRAINT IF EXISTS ck_pi_valores_nao_negativos;
        ALTER TABLE contrapartidas DROP CONSTRAINT IF EXISTS ck_contrapartidas_valor_nao_negativo;
        ALTER TABLE faps DROP CONSTRAINT IF EXISTS ck_faps_consistencia_valores;
        ALTER TABLE faps DROP CONSTRAINT IF EXISTS ck_faps_valores_nao_negativos;
        DROP TRIGGER IF EXISTS trg_membros_comite_papel_por_tipo ON membros_comite;
        DROP FUNCTION IF EXISTS fn_membros_comite_papel_por_tipo();
        """
    )
