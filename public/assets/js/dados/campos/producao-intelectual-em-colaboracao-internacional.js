// Produção Intelectual em Colaboração Internacional (coleção: producao_cientifica)
(function (C) {
  C['producao_cientifica'] = {
    "titulo": "Produção Intelectual em Colaboração Internacional",
    "variantes": {
      "": [
        {
          "nome": "instituicao_id",
          "label": "IES de vínculo",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Selecione a IES da rede…",
          "dica": "Instituição participante da Rede GAIA"
        },
        {
          "nome": "tema_id",
          "label": "Tema estratégico da rede",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Selecione o tema estratégico…",
          "dica": "Tema prioritário associado à produção"
        },
        {
          "nome": "fase_projeto",
          "label": "Fase do Projeto",
          "tipo": "select",
          "opcoes": [
            "DIAGNOSTICO_2017_2024",
            "EXECUCAO_VIGENCIA"
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "enum": "FaseProjetoEnum",
          "enumLabels": {
            "EXECUCAO_VIGENCIA": "Execução da vigência",
            "DIAGNOSTICO_2017_2024": "Diagnóstico (2017–2024)"
          }
        },
        {
          "nome": "tipo_manual",
          "label": "Tipo Oficial (Manual 6.2.5)",
          "tipo": "select",
          "opcoes": [
            "ARTISTICO_CULTURAL",
            "BIBLIOGRAFICA",
            "TECNICA",
            "TRABALHO_DE_CONCLUSAO"
          ],
          "enum": "TipoProducaoManualEnum",
          "enumLabels": {
            "BIBLIOGRAFICA": "Bibliográfica",
            "TECNICA": "Técnica / tecnológica",
            "ARTISTICO_CULTURAL": "Artístico-cultural",
            "TRABALHO_DE_CONCLUSAO": "Trabalho de conclusão"
          },
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "dica": "Classificação oficial do Manual 6.2.5 (TRABALHO_DE_CONCLUSAO é complementar)."
        },
        {
          "nome": "categoria",
          "label": "Categoria Analítica",
          "tipo": "select",
          "opcoes": [
            "CIENTIFICA",
            "TECNOLOGICA",
            "IMPACTO_SOCIEDADE",
            "DIVULGACAO"
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "enum": "CategoriaProducaoEnum",
          "enumLabels": {
            "CIENTIFICA": "Científica",
            "TECNOLOGICA": "Tecnológica",
            "IMPACTO_SOCIEDADE": "Impacto na sociedade",
            "DIVULGACAO": "Divulgação"
          }
        },
        {
          "nome": "subtipo",
          "label": "Subtipo / Tipo de produção",
          "tipo": "select",
          "opcoes": [
            "artigo",
            "capitulo",
            "livro",
            "anais",
            "patente",
            "software",
            "produto_tecnologico",
            "relatorio_tecnico",
            "curadoria",
            "exposicao",
            "obra_artistica",
            "apresentacao_artistica",
            "dissertacao",
            "tese",
            "outro"
          ],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Selecione o subtipo…",
          "dica": "Subtipos 'dissertacao' e 'tese' são complementares (política interna).",
          "enum": "SubtipoProducaoEnum",
          "enumLabels": {
            "artigo": "Artigo em periódico indexado",
            "capitulo": "Capítulo de livro",
            "livro": "Livro publicado",
            "anais": "Trabalho completo em anais de evento",
            "patente": "Patente / Registro de PI",
            "software": "Software / Produto de computador",
            "produto_tecnologico": "Produto tecnológico",
            "relatorio_tecnico": "Relatório técnico",
            "curadoria": "Curadoria",
            "exposicao": "Exposição",
            "obra_artistica": "Obra artística",
            "apresentacao_artistica": "Apresentação artística",
            "dissertacao": "Dissertação",
            "tese": "Tese",
            "outro": "Outro"
          }
        },
        {
          "nome": "ppg_id",
          "label": "Programa de Pós-Graduação (PPG)",
          "tipo": "select",
          "opcoes": [],
          "colSpan": 6,
          "placeholder": "Selecione o PPG (opcional)…"
        },
        {
          "nome": "ano",
          "label": "Ano de publicação",
          "tipo": "numero",
          "min": 2017,
          "max": 2031,
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Ex.: 2026"
        },
        {
          "nome": "titulo",
          "label": "Título da produção",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 12,
          "largo": true,
          "placeholder": "Título completo da obra, artigo, patente ou produto tecnológico"
        },
        {
          "nome": "descricao",
          "label": "Descrição / Resumo da Produção (Manual 6.2.5)",
          "tipo": "area",
          "rows": 3,
          "obrigatorio": true,
          "frente": true,
          "largo": true,
          "colSpan": 12
        },
        {
          "nome": "resultados_obtidos_esperados",
          "label": "Resultados Obtidos ou Esperados (Manual 6.2.5)",
          "tipo": "area",
          "rows": 3,
          "obrigatorio": true,
          "frente": true,
          "largo": true,
          "colSpan": 12
        },
        {
          "nome": "impactos_obtidos_esperados",
          "label": "Impactos Obtidos ou Esperados (Manual 6.2.5)",
          "tipo": "area",
          "rows": 3,
          "obrigatorio": true,
          "frente": true,
          "largo": true,
          "colSpan": 12
        },
        {
          "nome": "agencias_fomentadoras",
          "label": "Agências Fomentadoras (Manual 6.2.5)",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Ex.: CAPES, CNPq, FAP"
        },
        {
          "nome": "registrado_lattes_inpi",
          "label": "Registrado no Lattes ou INPI?",
          "tipo": "booleano",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6
        },
        {
          "nome": "is_veiculo_internacional",
          "label": "Publicado em Veículo Internacional?",
          "tipo": "booleano",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6
        },
        {
          "nome": "pais_veiculo",
          "label": "País do Veículo Internacional",
          "tipo": "texto",
          "visivelQuando": {
            "campo": "is_veiculo_internacional",
            "valor": "true"
          },
          "colSpan": 6
        },
        {
          "nome": "veiculo",
          "label": "Veículo / Periódico / Órgão de registro",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Nome do periódico, editora, evento ou órgão (ex.: INPI)"
        },
        {
          "nome": "issn_isbn",
          "label": "ISSN / ISBN / Nº de registro",
          "tipo": "texto",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Ex.: 0000-0000 ou nº do depósito"
        },
        {
          "nome": "doi",
          "label": "DOI / URL",
          "tipo": "texto",
          "obrigatorio": false,
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "placeholder": "https://doi.org/10.... ou link de acesso/repositório"
        },
        {
          "nome": "coautores_estrangeiros",
          "label": "Coautores internacionais",
          "tipo": "area",
          "rows": 3,
          "linhas": 3,
          "obrigatorio": true,
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "placeholder": "Informe os nomes completos dos pesquisadores estrangeiros, instituições e países de vínculo",
          "dica": "Coautores de instituições estrangeiras com afiliação e país"
        },
        {
          "nome": "paises_coautores",
          "label": "Países dos Coautores",
          "tipo": "lista",
          "colSpan": 12,
          "placeholder": "Separe por vírgula (ex.: Alemanha, Reino Unido)"
        },
        {
          "nome": "possui_credito_capes",
          "label": "Possui crédito obrigatório CAPES (Código 001)?",
          "tipo": "booleano",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "dica": "Menção: 'O presente trabalho foi realizado com apoio da CAPES - Código 001'"
        },
        {
          "nome": "texto_credito_capes",
          "label": "Texto do Crédito CAPES (Código 001)",
          "tipo": "area",
          "rows": 2,
          "largo": true,
          "visivelQuando": {
            "campo": "possui_credito_capes",
            "valor": "true"
          },
          "obrigatorioQuando": {
            "campo": "possui_credito_capes",
            "valor": "true"
          },
          "colSpan": 12,
          "dica": "Transcreva a menção exata ao financiamento CAPES (Código 001)."
        },
        {
          "nome": "is_destaque_impacto",
          "label": "Destaque de impacto na sociedade (até 3 por IES/tema)",
          "tipo": "booleano",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6,
          "dica": "Limite máximo de 3 produções em destaque por IES e tema"
        },
        {
          "nome": "arquivo_id",
          "label": "Comprovante em PDF",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "obrigatorio": false,
          "colSpan": 12
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
