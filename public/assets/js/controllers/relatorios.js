window.CGT_RELATORIOS = [
  {
    "id": "relatorio_anual",
    "titulo": "Relatório Anual de Monitoramento",
    "nivel": "rede",
    "quando": "ao término do 1º e do 3º ano de financiamento",
    "base": "Edital 13/2025, item 27.3-I",
    "herda": null,
    "efeito": "",
    "secoes": [
      {
        "secao": "1. Identificação",
        "colecao": "redes",
        "campos": [
          "nome",
          "sigla",
          "ies_coordenadora",
          "vigencia"
        ],
        "porque": "capa e qualificação da rede",
        "herdada_de": null
      },
      {
        "secao": "1. Identificação",
        "colecao": "painel",
        "campos": [
          "periodo_inicio",
          "periodo_fim",
          "atualizado_em",
          "rede_nome",
          "tecnico_capes"
        ],
        "porque": "período coberto e data de corte",
        "herdada_de": null
      },
      {
        "secao": "1. Identificação",
        "colecao": "termos",
        "campos": [
          "tipo",
          "data_assinatura",
          "vigencia_inicio",
          "vigencia_fim",
          "numero_processo"
        ],
        "porque": "marco zero dos prazos",
        "herdada_de": null
      },
      {
        "secao": "1. Identificação",
        "colecao": "diagnostico",
        "campos": [
          "sigla",
          "papel",
          "nome_completo",
          "cnpj",
          "municipio",
          "uf"
        ],
        "porque": "composição da rede",
        "herdada_de": null
      },
      {
        "secao": "2. Governança",
        "colecao": "governanca",
        "campos": [
          "justificativa_composicao_rede",
          "responsabilidades_comite_gestor",
          "responsabilidades_comite_administrativo",
          "estrategias",
          "controle_monitoramento"
        ],
        "porque": "como a rede se organiza",
        "herdada_de": null
      },
      {
        "secao": "2. Governança",
        "colecao": "membros",
        "campos": [
          "nome",
          "cargo",
          "ies",
          "papeis",
          "titularidade",
          "mandato",
          "data_indicacao"
        ],
        "porque": "composição das instâncias",
        "herdada_de": null
      },
      {
        "secao": "2. Governança",
        "colecao": "reunioes",
        "campos": [
          "instancia",
          "data",
          "primeira_reuniao",
          "pauta",
          "deliberacoes",
          "arquivo_ata"
        ],
        "porque": "prova de funcionamento do Comitê",
        "herdada_de": null
      },
      {
        "secao": "3. Plano de Ação",
        "colecao": "temas",
        "campos": [
          "numero",
          "nome",
          "objetivos",
          "justificativa",
          "coordenador",
          "ods",
          "politicas",
          "ies_participantes",
          "grandes_areas"
        ],
        "porque": "os temas estratégicos",
        "herdada_de": null
      },
      {
        "secao": "3. Plano de Ação",
        "colecao": "planos",
        "campos": [
          "tema",
          "numero",
          "titulo",
          "descricao",
          "ies",
          "data_inicio",
          "data_fim",
          "prazo",
          "status",
          "progresso",
          "reduz_assimetrias",
          "justificativa_nao_execucao",
          "indicadores[].nome",
          "indicadores[].natureza",
          "indicadores[].unidade",
          "indicadores[].situacao_atual",
          "indicadores[].meta_intermediaria",
          "indicadores[].meta_final",
          "indicadores[].valor"
        ],
        "porque": "execução ação a ação, e a regra dos 80%",
        "herdada_de": null
      },
      {
        "secao": "3. Plano de Ação",
        "colecao": "plano_acao_pei",
        "campos": [
          "ies",
          "status",
          "data_envio"
        ],
        "porque": "PEI de cada IES",
        "herdada_de": null
      },
      {
        "secao": "4. Indicadores (Anexo III)",
        "colecao": "dimensoes",
        "campos": [
          "dim",
          "nome",
          "valor",
          "meta",
          "periodo_referencia",
          "ies",
          "ppg",
          "fonte_auto",
          "atualizado_em"
        ],
        "porque": "as 7 dimensões, medidas no período",
        "herdada_de": null
      },
      {
        "secao": "4. Indicadores (Anexo III)",
        "colecao": "dimensoes_baseline",
        "campos": [
          "ies",
          "vals"
        ],
        "porque": "linha de base para medir evolução",
        "herdada_de": null
      },
      {
        "secao": "4. Indicadores (Anexo III)",
        "colecao": "diagnostico",
        "campos": [
          "base",
          "atual"
        ],
        "porque": "evolução por IES",
        "herdada_de": null
      },
      {
        "secao": "5. Cooperação",
        "colecao": "convenios",
        "campos": [
          "titulo",
          "instituicao",
          "pais",
          "regiao",
          "tipo",
          "status",
          "inicio",
          "fim",
          "ies",
          "tema",
          "resultados",
          "beneficiados_cotutela",
          "beneficiados_dupla_titulacao"
        ],
        "porque": "acordos e o que produziram",
        "herdada_de": null
      },
      {
        "secao": "5. Cooperação",
        "colecao": "curriculo_internacional",
        "campos": [
          "registro",
          "nome",
          "idioma",
          "ies",
          "periodo",
          "discentes_matriculados",
          "publico_internacional",
          "paises_representados"
        ],
        "porque": "Dimensões 3 e 4",
        "herdada_de": null
      },
      {
        "secao": "5. Cooperação",
        "colecao": "setor_nao_academico",
        "campos": [
          "nome_organizacao",
          "tipo_parceiro",
          "pais",
          "ies",
          "tema",
          "foco",
          "resultado",
          "destaque_impacto"
        ],
        "porque": "Dimensão 7",
        "herdada_de": null
      },
      {
        "secao": "6. Mobilidade e bolsas",
        "colecao": "mobilidade",
        "campos": [
          "sentido",
          "ambito",
          "modalidade",
          "vinculo",
          "pais",
          "regiao",
          "ies",
          "data_inicio",
          "data_fim",
          "dias",
          "formato",
          "finalidade",
          "custo",
          "fonte_recurso"
        ],
        "porque": "Dimensão 5 e item 14.5 (todas as IES contempladas)",
        "herdada_de": null
      },
      {
        "secao": "6. Mobilidade e bolsas",
        "colecao": "bolsas",
        "campos": [
          "tipo",
          "destino",
          "nivel_formacao",
          "data_inicio",
          "data_fim",
          "situacao",
          "unidade_alocacao",
          "ies_anfitria",
          "instituicao_destino",
          "pais_destino",
          "exercicio",
          "valor_mensal",
          "moeda"
        ],
        "porque": "concessões do período",
        "herdada_de": null
      },
      {
        "secao": "6. Mobilidade e bolsas",
        "colecao": "bolsas_cotas",
        "campos": [
          "ano",
          "modalidade",
          "quantidade",
          "valor_total",
          "valor_original_aprovado",
          "alocacao_instancia"
        ],
        "porque": "concedido contra aprovado",
        "herdada_de": null
      },
      {
        "secao": "6. Mobilidade e bolsas",
        "colecao": "beneficiarios",
        "campos": [
          "genero",
          "pcd",
          "faixa_socioeconomica",
          "raca_cor",
          "ies",
          "ppg",
          "vinculo"
        ],
        "porque": "inclusão e redução de assimetrias",
        "herdada_de": null
      },
      {
        "secao": "6. Mobilidade e bolsas",
        "colecao": "editais_internos",
        "campos": [
          "numero",
          "titulo",
          "ies_emissora",
          "criterios_merito",
          "criterios_inelegibilidade",
          "canais_divulgacao",
          "data_publicacao",
          "recursos"
        ],
        "porque": "prova da seleção por edital (item 16.1)",
        "herdada_de": null
      },
      {
        "secao": "7. Produção",
        "colecao": "producao_cientifica",
        "campos": [
          "titulo",
          "tipo",
          "subtipo",
          "veiculo_internacional",
          "coautoria",
          "acesso_aberto",
          "doi",
          "data",
          "tema",
          "ies",
          "cita_capes",
          "ods"
        ],
        "porque": "Dimensão 6",
        "herdada_de": null
      },
      {
        "secao": "7. Produção",
        "colecao": "propriedade_intelectual",
        "campos": [
          "tipo",
          "titulo",
          "numero_deposito",
          "data_deposito",
          "titulares",
          "data_comunicacao_capes",
          "licenciamento"
        ],
        "porque": "as duas comunicações obrigatórias",
        "herdada_de": null
      },
      {
        "secao": "8. Orçamento",
        "colecao": "orcamento",
        "campos": [
          "exercicio",
          "nivel",
          "rubrica",
          "natureza_despesa",
          "escopo",
          "nome",
          "ies_tema",
          "solicitado",
          "aprovado",
          "valor_empenhado",
          "executado",
          "fonte"
        ],
        "porque": "execução por ano e rubrica",
        "herdada_de": null
      },
      {
        "secao": "8. Orçamento",
        "colecao": "despesas",
        "campos": [
          "tipo_despesa",
          "subtipo_despesa",
          "data_despesa",
          "favorecido",
          "numero_comprovante",
          "analise"
        ],
        "porque": "o gasto lançado",
        "herdada_de": null
      },
      {
        "secao": "8. Orçamento",
        "colecao": "contrapartidas",
        "campos": [
          "ies",
          "tipo",
          "descricao",
          "valor_estimado",
          "exercicio",
          "comprovacao"
        ],
        "porque": "item 12.1.12",
        "herdada_de": null
      },
      {
        "secao": "8. Orçamento",
        "colecao": "faps",
        "campos": [
          "fap",
          "uf",
          "ies_beneficiaria",
          "itens_fomentados",
          "valor_repassado",
          "valor_executado"
        ],
        "porque": "outras fontes (item 3168 do edital)",
        "herdada_de": null
      },
      {
        "secao": "9. Riscos e comunicação",
        "colecao": "riscos",
        "campos": [
          "titulo",
          "probabilidade",
          "impacto",
          "mitigacao",
          "responsavel",
          "status",
          "revisado_em"
        ],
        "porque": "gestão de riscos",
        "herdada_de": null
      },
      {
        "secao": "9. Riscos e comunicação",
        "colecao": "comunicacao",
        "campos": [
          "titulo",
          "tipo",
          "canal",
          "data",
          "link",
          "cita_capes"
        ],
        "porque": "item 17.4 — referência ao financiamento",
        "herdada_de": null
      },
      {
        "secao": "9. Riscos e comunicação",
        "colecao": "comunicacao_ppgs",
        "campos": [
          "ppg",
          "ies",
          "traduzido",
          "idiomas",
          "link"
        ],
        "porque": "páginas dos PPGs em outros idiomas",
        "herdada_de": null
      },
      {
        "secao": "Anexos",
        "colecao": "documentos",
        "campos": [
          "escopo",
          "tipo",
          "etapa",
          "prazo",
          "data_envio",
          "status",
          "arquivo"
        ],
        "porque": "lista dos comprobatórios do período",
        "herdada_de": null
      },
      {
        "secao": "Anexos",
        "colecao": "relatorios",
        "campos": [
          "tipo",
          "ano_referencia",
          "prazo",
          "data_envio",
          "protocolo_sei",
          "status",
          "parecer_capes"
        ],
        "porque": "a própria trilha de entregas",
        "herdada_de": null
      }
    ]
  },
  {
    "id": "avaliacao_intermediaria",
    "titulo": "Avaliação Intermediária",
    "nivel": "rede",
    "quando": "ao final do 2º ano",
    "base": "Edital 13/2025, item 27.3-II",
    "herda": "relatorio_anual",
    "efeito": "decide a continuidade do financiamento (27.6)",
    "secoes": [
      {
        "secao": "1. Identificação",
        "colecao": "redes",
        "campos": [
          "nome",
          "sigla",
          "ies_coordenadora",
          "vigencia"
        ],
        "porque": "capa e qualificação da rede",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "1. Identificação",
        "colecao": "painel",
        "campos": [
          "periodo_inicio",
          "periodo_fim",
          "atualizado_em",
          "rede_nome",
          "tecnico_capes"
        ],
        "porque": "período coberto e data de corte",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "1. Identificação",
        "colecao": "termos",
        "campos": [
          "tipo",
          "data_assinatura",
          "vigencia_inicio",
          "vigencia_fim",
          "numero_processo"
        ],
        "porque": "marco zero dos prazos",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "1. Identificação",
        "colecao": "diagnostico",
        "campos": [
          "sigla",
          "papel",
          "nome_completo",
          "cnpj",
          "municipio",
          "uf"
        ],
        "porque": "composição da rede",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "2. Governança",
        "colecao": "governanca",
        "campos": [
          "justificativa_composicao_rede",
          "responsabilidades_comite_gestor",
          "responsabilidades_comite_administrativo",
          "estrategias",
          "controle_monitoramento"
        ],
        "porque": "como a rede se organiza",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "2. Governança",
        "colecao": "membros",
        "campos": [
          "nome",
          "cargo",
          "ies",
          "papeis",
          "titularidade",
          "mandato",
          "data_indicacao"
        ],
        "porque": "composição das instâncias",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "2. Governança",
        "colecao": "reunioes",
        "campos": [
          "instancia",
          "data",
          "primeira_reuniao",
          "pauta",
          "deliberacoes",
          "arquivo_ata"
        ],
        "porque": "prova de funcionamento do Comitê",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "3. Plano de Ação",
        "colecao": "temas",
        "campos": [
          "numero",
          "nome",
          "objetivos",
          "justificativa",
          "coordenador",
          "ods",
          "politicas",
          "ies_participantes",
          "grandes_areas"
        ],
        "porque": "os temas estratégicos",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "3. Plano de Ação",
        "colecao": "planos",
        "campos": [
          "tema",
          "numero",
          "titulo",
          "descricao",
          "ies",
          "data_inicio",
          "data_fim",
          "prazo",
          "status",
          "progresso",
          "reduz_assimetrias",
          "justificativa_nao_execucao",
          "indicadores[].nome",
          "indicadores[].natureza",
          "indicadores[].unidade",
          "indicadores[].situacao_atual",
          "indicadores[].meta_intermediaria",
          "indicadores[].meta_final",
          "indicadores[].valor"
        ],
        "porque": "execução ação a ação, e a regra dos 80%",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "3. Plano de Ação",
        "colecao": "plano_acao_pei",
        "campos": [
          "ies",
          "status",
          "data_envio"
        ],
        "porque": "PEI de cada IES",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "4. Indicadores (Anexo III)",
        "colecao": "dimensoes",
        "campos": [
          "dim",
          "nome",
          "valor",
          "meta",
          "periodo_referencia",
          "ies",
          "ppg",
          "fonte_auto",
          "atualizado_em"
        ],
        "porque": "as 7 dimensões, medidas no período",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "4. Indicadores (Anexo III)",
        "colecao": "dimensoes_baseline",
        "campos": [
          "ies",
          "vals"
        ],
        "porque": "linha de base para medir evolução",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "4. Indicadores (Anexo III)",
        "colecao": "diagnostico",
        "campos": [
          "base",
          "atual"
        ],
        "porque": "evolução por IES",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "5. Cooperação",
        "colecao": "convenios",
        "campos": [
          "titulo",
          "instituicao",
          "pais",
          "regiao",
          "tipo",
          "status",
          "inicio",
          "fim",
          "ies",
          "tema",
          "resultados",
          "beneficiados_cotutela",
          "beneficiados_dupla_titulacao"
        ],
        "porque": "acordos e o que produziram",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "5. Cooperação",
        "colecao": "curriculo_internacional",
        "campos": [
          "registro",
          "nome",
          "idioma",
          "ies",
          "periodo",
          "discentes_matriculados",
          "publico_internacional",
          "paises_representados"
        ],
        "porque": "Dimensões 3 e 4",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "5. Cooperação",
        "colecao": "setor_nao_academico",
        "campos": [
          "nome_organizacao",
          "tipo_parceiro",
          "pais",
          "ies",
          "tema",
          "foco",
          "resultado",
          "destaque_impacto"
        ],
        "porque": "Dimensão 7",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "6. Mobilidade e bolsas",
        "colecao": "mobilidade",
        "campos": [
          "sentido",
          "ambito",
          "modalidade",
          "vinculo",
          "pais",
          "regiao",
          "ies",
          "data_inicio",
          "data_fim",
          "dias",
          "formato",
          "finalidade",
          "custo",
          "fonte_recurso"
        ],
        "porque": "Dimensão 5 e item 14.5 (todas as IES contempladas)",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "6. Mobilidade e bolsas",
        "colecao": "bolsas",
        "campos": [
          "tipo",
          "destino",
          "nivel_formacao",
          "data_inicio",
          "data_fim",
          "situacao",
          "unidade_alocacao",
          "ies_anfitria",
          "instituicao_destino",
          "pais_destino",
          "exercicio",
          "valor_mensal",
          "moeda"
        ],
        "porque": "concessões do período",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "6. Mobilidade e bolsas",
        "colecao": "bolsas_cotas",
        "campos": [
          "ano",
          "modalidade",
          "quantidade",
          "valor_total",
          "valor_original_aprovado",
          "alocacao_instancia"
        ],
        "porque": "concedido contra aprovado",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "6. Mobilidade e bolsas",
        "colecao": "beneficiarios",
        "campos": [
          "genero",
          "pcd",
          "faixa_socioeconomica",
          "raca_cor",
          "ies",
          "ppg",
          "vinculo"
        ],
        "porque": "inclusão e redução de assimetrias",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "6. Mobilidade e bolsas",
        "colecao": "editais_internos",
        "campos": [
          "numero",
          "titulo",
          "ies_emissora",
          "criterios_merito",
          "criterios_inelegibilidade",
          "canais_divulgacao",
          "data_publicacao",
          "recursos"
        ],
        "porque": "prova da seleção por edital (item 16.1)",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "7. Produção",
        "colecao": "producao_cientifica",
        "campos": [
          "titulo",
          "tipo",
          "subtipo",
          "veiculo_internacional",
          "coautoria",
          "acesso_aberto",
          "doi",
          "data",
          "tema",
          "ies",
          "cita_capes",
          "ods"
        ],
        "porque": "Dimensão 6",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "7. Produção",
        "colecao": "propriedade_intelectual",
        "campos": [
          "tipo",
          "titulo",
          "numero_deposito",
          "data_deposito",
          "titulares",
          "data_comunicacao_capes",
          "licenciamento"
        ],
        "porque": "as duas comunicações obrigatórias",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "8. Orçamento",
        "colecao": "orcamento",
        "campos": [
          "exercicio",
          "nivel",
          "rubrica",
          "natureza_despesa",
          "escopo",
          "nome",
          "ies_tema",
          "solicitado",
          "aprovado",
          "valor_empenhado",
          "executado",
          "fonte"
        ],
        "porque": "execução por ano e rubrica",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "8. Orçamento",
        "colecao": "despesas",
        "campos": [
          "tipo_despesa",
          "subtipo_despesa",
          "data_despesa",
          "favorecido",
          "numero_comprovante",
          "analise"
        ],
        "porque": "o gasto lançado",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "8. Orçamento",
        "colecao": "contrapartidas",
        "campos": [
          "ies",
          "tipo",
          "descricao",
          "valor_estimado",
          "exercicio",
          "comprovacao"
        ],
        "porque": "item 12.1.12",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "8. Orçamento",
        "colecao": "faps",
        "campos": [
          "fap",
          "uf",
          "ies_beneficiaria",
          "itens_fomentados",
          "valor_repassado",
          "valor_executado"
        ],
        "porque": "outras fontes (item 3168 do edital)",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "9. Riscos e comunicação",
        "colecao": "riscos",
        "campos": [
          "titulo",
          "probabilidade",
          "impacto",
          "mitigacao",
          "responsavel",
          "status",
          "revisado_em"
        ],
        "porque": "gestão de riscos",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "9. Riscos e comunicação",
        "colecao": "comunicacao",
        "campos": [
          "titulo",
          "tipo",
          "canal",
          "data",
          "link",
          "cita_capes"
        ],
        "porque": "item 17.4 — referência ao financiamento",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "9. Riscos e comunicação",
        "colecao": "comunicacao_ppgs",
        "campos": [
          "ppg",
          "ies",
          "traduzido",
          "idiomas",
          "link"
        ],
        "porque": "páginas dos PPGs em outros idiomas",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "Anexos",
        "colecao": "documentos",
        "campos": [
          "escopo",
          "tipo",
          "etapa",
          "prazo",
          "data_envio",
          "status",
          "arquivo"
        ],
        "porque": "lista dos comprobatórios do período",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "Anexos",
        "colecao": "relatorios",
        "campos": [
          "tipo",
          "ano_referencia",
          "prazo",
          "data_envio",
          "protocolo_sei",
          "status",
          "parecer_capes"
        ],
        "porque": "a própria trilha de entregas",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "0. Veredito",
        "colecao": "planos",
        "campos": [
          "indicadores[].meta_intermediaria",
          "indicadores[].valor",
          "indicadores[].natureza",
          "justificativa_nao_execucao"
        ],
        "porque": "metas dos dois primeiros anos",
        "herdada_de": null
      },
      {
        "secao": "0. Veredito",
        "colecao": "relatorios",
        "campos": [
          "percentual_metas_cumpridas",
          "justificativa_nao_execucao"
        ],
        "porque": "o número que a CAPES vai ler primeiro",
        "herdada_de": null
      },
      {
        "secao": "0. Veredito",
        "colecao": "dimensoes",
        "campos": [
          "valor",
          "meta",
          "periodo_referencia"
        ],
        "porque": "evolução medida contra a linha de base",
        "herdada_de": null
      }
    ]
  },
  {
    "id": "avaliacao_final",
    "titulo": "Avaliação Final",
    "nivel": "rede",
    "quando": "90 dias após o fim da vigência dos projetos",
    "base": "Edital 13/2025, item 27.3-III",
    "herda": "avaliacao_intermediaria",
    "efeito": "",
    "secoes": [
      {
        "secao": "1. Identificação",
        "colecao": "redes",
        "campos": [
          "nome",
          "sigla",
          "ies_coordenadora",
          "vigencia"
        ],
        "porque": "capa e qualificação da rede",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "1. Identificação",
        "colecao": "painel",
        "campos": [
          "periodo_inicio",
          "periodo_fim",
          "atualizado_em",
          "rede_nome",
          "tecnico_capes"
        ],
        "porque": "período coberto e data de corte",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "1. Identificação",
        "colecao": "termos",
        "campos": [
          "tipo",
          "data_assinatura",
          "vigencia_inicio",
          "vigencia_fim",
          "numero_processo"
        ],
        "porque": "marco zero dos prazos",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "1. Identificação",
        "colecao": "diagnostico",
        "campos": [
          "sigla",
          "papel",
          "nome_completo",
          "cnpj",
          "municipio",
          "uf"
        ],
        "porque": "composição da rede",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "2. Governança",
        "colecao": "governanca",
        "campos": [
          "justificativa_composicao_rede",
          "responsabilidades_comite_gestor",
          "responsabilidades_comite_administrativo",
          "estrategias",
          "controle_monitoramento"
        ],
        "porque": "como a rede se organiza",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "2. Governança",
        "colecao": "membros",
        "campos": [
          "nome",
          "cargo",
          "ies",
          "papeis",
          "titularidade",
          "mandato",
          "data_indicacao"
        ],
        "porque": "composição das instâncias",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "2. Governança",
        "colecao": "reunioes",
        "campos": [
          "instancia",
          "data",
          "primeira_reuniao",
          "pauta",
          "deliberacoes",
          "arquivo_ata"
        ],
        "porque": "prova de funcionamento do Comitê",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "3. Plano de Ação",
        "colecao": "temas",
        "campos": [
          "numero",
          "nome",
          "objetivos",
          "justificativa",
          "coordenador",
          "ods",
          "politicas",
          "ies_participantes",
          "grandes_areas"
        ],
        "porque": "os temas estratégicos",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "3. Plano de Ação",
        "colecao": "planos",
        "campos": [
          "tema",
          "numero",
          "titulo",
          "descricao",
          "ies",
          "data_inicio",
          "data_fim",
          "prazo",
          "status",
          "progresso",
          "reduz_assimetrias",
          "justificativa_nao_execucao",
          "indicadores[].nome",
          "indicadores[].natureza",
          "indicadores[].unidade",
          "indicadores[].situacao_atual",
          "indicadores[].meta_intermediaria",
          "indicadores[].meta_final",
          "indicadores[].valor"
        ],
        "porque": "execução ação a ação, e a regra dos 80%",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "3. Plano de Ação",
        "colecao": "plano_acao_pei",
        "campos": [
          "ies",
          "status",
          "data_envio"
        ],
        "porque": "PEI de cada IES",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "4. Indicadores (Anexo III)",
        "colecao": "dimensoes",
        "campos": [
          "dim",
          "nome",
          "valor",
          "meta",
          "periodo_referencia",
          "ies",
          "ppg",
          "fonte_auto",
          "atualizado_em"
        ],
        "porque": "as 7 dimensões, medidas no período",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "4. Indicadores (Anexo III)",
        "colecao": "dimensoes_baseline",
        "campos": [
          "ies",
          "vals"
        ],
        "porque": "linha de base para medir evolução",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "4. Indicadores (Anexo III)",
        "colecao": "diagnostico",
        "campos": [
          "base",
          "atual"
        ],
        "porque": "evolução por IES",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "5. Cooperação",
        "colecao": "convenios",
        "campos": [
          "titulo",
          "instituicao",
          "pais",
          "regiao",
          "tipo",
          "status",
          "inicio",
          "fim",
          "ies",
          "tema",
          "resultados",
          "beneficiados_cotutela",
          "beneficiados_dupla_titulacao"
        ],
        "porque": "acordos e o que produziram",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "5. Cooperação",
        "colecao": "curriculo_internacional",
        "campos": [
          "registro",
          "nome",
          "idioma",
          "ies",
          "periodo",
          "discentes_matriculados",
          "publico_internacional",
          "paises_representados"
        ],
        "porque": "Dimensões 3 e 4",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "5. Cooperação",
        "colecao": "setor_nao_academico",
        "campos": [
          "nome_organizacao",
          "tipo_parceiro",
          "pais",
          "ies",
          "tema",
          "foco",
          "resultado",
          "destaque_impacto"
        ],
        "porque": "Dimensão 7",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "6. Mobilidade e bolsas",
        "colecao": "mobilidade",
        "campos": [
          "sentido",
          "ambito",
          "modalidade",
          "vinculo",
          "pais",
          "regiao",
          "ies",
          "data_inicio",
          "data_fim",
          "dias",
          "formato",
          "finalidade",
          "custo",
          "fonte_recurso"
        ],
        "porque": "Dimensão 5 e item 14.5 (todas as IES contempladas)",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "6. Mobilidade e bolsas",
        "colecao": "bolsas",
        "campos": [
          "tipo",
          "destino",
          "nivel_formacao",
          "data_inicio",
          "data_fim",
          "situacao",
          "unidade_alocacao",
          "ies_anfitria",
          "instituicao_destino",
          "pais_destino",
          "exercicio",
          "valor_mensal",
          "moeda"
        ],
        "porque": "concessões do período",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "6. Mobilidade e bolsas",
        "colecao": "bolsas_cotas",
        "campos": [
          "ano",
          "modalidade",
          "quantidade",
          "valor_total",
          "valor_original_aprovado",
          "alocacao_instancia"
        ],
        "porque": "concedido contra aprovado",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "6. Mobilidade e bolsas",
        "colecao": "beneficiarios",
        "campos": [
          "genero",
          "pcd",
          "faixa_socioeconomica",
          "raca_cor",
          "ies",
          "ppg",
          "vinculo"
        ],
        "porque": "inclusão e redução de assimetrias",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "6. Mobilidade e bolsas",
        "colecao": "editais_internos",
        "campos": [
          "numero",
          "titulo",
          "ies_emissora",
          "criterios_merito",
          "criterios_inelegibilidade",
          "canais_divulgacao",
          "data_publicacao",
          "recursos"
        ],
        "porque": "prova da seleção por edital (item 16.1)",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "7. Produção",
        "colecao": "producao_cientifica",
        "campos": [
          "titulo",
          "tipo",
          "subtipo",
          "veiculo_internacional",
          "coautoria",
          "acesso_aberto",
          "doi",
          "data",
          "tema",
          "ies",
          "cita_capes",
          "ods"
        ],
        "porque": "Dimensão 6",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "7. Produção",
        "colecao": "propriedade_intelectual",
        "campos": [
          "tipo",
          "titulo",
          "numero_deposito",
          "data_deposito",
          "titulares",
          "data_comunicacao_capes",
          "licenciamento"
        ],
        "porque": "as duas comunicações obrigatórias",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "8. Orçamento",
        "colecao": "orcamento",
        "campos": [
          "exercicio",
          "nivel",
          "rubrica",
          "natureza_despesa",
          "escopo",
          "nome",
          "ies_tema",
          "solicitado",
          "aprovado",
          "valor_empenhado",
          "executado",
          "fonte"
        ],
        "porque": "execução por ano e rubrica",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "8. Orçamento",
        "colecao": "despesas",
        "campos": [
          "tipo_despesa",
          "subtipo_despesa",
          "data_despesa",
          "favorecido",
          "numero_comprovante",
          "analise"
        ],
        "porque": "o gasto lançado",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "8. Orçamento",
        "colecao": "contrapartidas",
        "campos": [
          "ies",
          "tipo",
          "descricao",
          "valor_estimado",
          "exercicio",
          "comprovacao"
        ],
        "porque": "item 12.1.12",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "8. Orçamento",
        "colecao": "faps",
        "campos": [
          "fap",
          "uf",
          "ies_beneficiaria",
          "itens_fomentados",
          "valor_repassado",
          "valor_executado"
        ],
        "porque": "outras fontes (item 3168 do edital)",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "9. Riscos e comunicação",
        "colecao": "riscos",
        "campos": [
          "titulo",
          "probabilidade",
          "impacto",
          "mitigacao",
          "responsavel",
          "status",
          "revisado_em"
        ],
        "porque": "gestão de riscos",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "9. Riscos e comunicação",
        "colecao": "comunicacao",
        "campos": [
          "titulo",
          "tipo",
          "canal",
          "data",
          "link",
          "cita_capes"
        ],
        "porque": "item 17.4 — referência ao financiamento",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "9. Riscos e comunicação",
        "colecao": "comunicacao_ppgs",
        "campos": [
          "ppg",
          "ies",
          "traduzido",
          "idiomas",
          "link"
        ],
        "porque": "páginas dos PPGs em outros idiomas",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "Anexos",
        "colecao": "documentos",
        "campos": [
          "escopo",
          "tipo",
          "etapa",
          "prazo",
          "data_envio",
          "status",
          "arquivo"
        ],
        "porque": "lista dos comprobatórios do período",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "Anexos",
        "colecao": "relatorios",
        "campos": [
          "tipo",
          "ano_referencia",
          "prazo",
          "data_envio",
          "protocolo_sei",
          "status",
          "parecer_capes"
        ],
        "porque": "a própria trilha de entregas",
        "herdada_de": "relatorio_anual"
      },
      {
        "secao": "0. Veredito",
        "colecao": "planos",
        "campos": [
          "indicadores[].meta_intermediaria",
          "indicadores[].valor",
          "indicadores[].natureza",
          "justificativa_nao_execucao"
        ],
        "porque": "metas dos dois primeiros anos",
        "herdada_de": "avaliacao_intermediaria"
      },
      {
        "secao": "0. Veredito",
        "colecao": "relatorios",
        "campos": [
          "percentual_metas_cumpridas",
          "justificativa_nao_execucao"
        ],
        "porque": "o número que a CAPES vai ler primeiro",
        "herdada_de": "avaliacao_intermediaria"
      },
      {
        "secao": "0. Veredito",
        "colecao": "dimensoes",
        "campos": [
          "valor",
          "meta",
          "periodo_referencia"
        ],
        "porque": "evolução medida contra a linha de base",
        "herdada_de": "avaliacao_intermediaria"
      },
      {
        "secao": "10. Resultados",
        "colecao": "producao_cientifica",
        "campos": [
          "impactos_obtidos_esperados",
          "resultados_obtidos_esperados",
          "destaque_impacto_sociedade"
        ],
        "porque": "o que a produção gerou",
        "herdada_de": null
      },
      {
        "secao": "10. Resultados",
        "colecao": "convenios",
        "campos": [
          "resultados"
        ],
        "porque": "o que cada acordo entregou",
        "herdada_de": null
      },
      {
        "secao": "10. Resultados",
        "colecao": "setor_nao_academico",
        "campos": [
          "resultado",
          "destaque_impacto",
          "evidencia"
        ],
        "porque": "Dimensão 7 ao fim",
        "herdada_de": null
      },
      {
        "secao": "10. Resultados",
        "colecao": "propriedade_intelectual",
        "campos": [
          "vantagens_auferidas",
          "licenciamento"
        ],
        "porque": "retorno da proteção intelectual",
        "herdada_de": null
      },
      {
        "secao": "11. Encerramento",
        "colecao": "bolsas",
        "campos": [
          "encerramento",
          "entregaveis_previstos",
          "intersticio",
          "data_retorno_brasil"
        ],
        "porque": "fechamento de cada concessão",
        "herdada_de": null
      },
      {
        "secao": "11. Encerramento",
        "colecao": "termos",
        "campos": [
          "status",
          "vigencia_fim",
          "data_envio_capes"
        ],
        "porque": "instrumentos encerrados",
        "herdada_de": null
      }
    ]
  },
  {
    "id": "indicadores_evolucao",
    "titulo": "Formulário de indicadores de evolução",
    "nivel": "rede",
    "quando": "desde a implementação, continuamente",
    "base": "Edital 13/2025, item 27.4 e Anexo III",
    "herda": null,
    "efeito": "",
    "secoes": [
      {
        "secao": "Medição",
        "colecao": "dimensoes",
        "campos": [
          "dim",
          "nome",
          "valor",
          "meta",
          "label",
          "ies",
          "ppg",
          "periodo_referencia",
          "atualizado_em",
          "fonte_auto"
        ],
        "porque": "um indicador por documento, dentro de uma das 7 dimensões",
        "herdada_de": null
      },
      {
        "secao": "Medição",
        "colecao": "dimensoes_baseline",
        "campos": [
          "ies",
          "vals"
        ],
        "porque": "linha de base contra a qual se mede evolução",
        "herdada_de": null
      },
      {
        "secao": "Dim. 1 — Governança",
        "colecao": "diagnostico",
        "campos": [
          "governanca_institucional",
          "infraestrutura",
          "pdi"
        ],
        "porque": "normativos, equipe e estrutura de RI",
        "herdada_de": null
      },
      {
        "secao": "Dim. 1 — Governança",
        "colecao": "plano_acao_pei",
        "campos": [
          "ies",
          "status",
          "data_envio"
        ],
        "porque": "PEI institucionalizado",
        "herdada_de": null
      },
      {
        "secao": "Dim. 1 — Governança",
        "colecao": "riscos",
        "campos": [
          "titulo",
          "categoria",
          "probabilidade",
          "impacto",
          "status"
        ],
        "porque": "gestão preventiva de riscos",
        "herdada_de": null
      },
      {
        "secao": "Dim. 1 — Governança",
        "colecao": "comunicacao",
        "campos": [
          "titulo",
          "idioma",
          "cita_capes",
          "canal"
        ],
        "porque": "comunicação e divulgação multilíngue",
        "herdada_de": null
      },
      {
        "secao": "Dim. 2 — Cooperação",
        "colecao": "convenios",
        "campos": [
          "titulo",
          "instituicao",
          "pais",
          "tipo",
          "status",
          "presenca_permanente",
          "resultados"
        ],
        "porque": "acordos formalizados",
        "herdada_de": null
      },
      {
        "secao": "Dim. 2 — Cooperação",
        "colecao": "projetos",
        "campos": [
          "contraparte",
          "fomento",
          "ppgs"
        ],
        "porque": "projetos conjuntos",
        "herdada_de": null
      },
      {
        "secao": "Dim. 3 — Currículo (IoC)",
        "colecao": "curriculo_internacional",
        "campos": [
          "registro",
          "nome",
          "idioma",
          "carga_horaria",
          "discentes_matriculados",
          "ementa_resumo",
          "modalidade"
        ],
        "porque": "disciplinas e cursos em língua estrangeira",
        "herdada_de": null
      },
      {
        "secao": "Dim. 3 — Currículo (IoC)",
        "colecao": "diagnostico",
        "campos": [
          "curriculo_lingua_estrangeira",
          "periodos_apurados"
        ],
        "porque": "média declarada dos 4 períodos",
        "herdada_de": null
      },
      {
        "secao": "Dim. 4 — Internac. em casa",
        "colecao": "curriculo_internacional",
        "campos": [
          "titulo",
          "tipo",
          "data_inicio",
          "publico_estimado",
          "publico_internacional",
          "paises_representados",
          "transmissao_online"
        ],
        "porque": "eventos no campus",
        "herdada_de": null
      },
      {
        "secao": "Dim. 4 — Internac. em casa",
        "colecao": "diagnostico",
        "campos": [
          "presenca_internacional"
        ],
        "porque": "estrangeiros na IES, exceto mobilidade",
        "herdada_de": null
      },
      {
        "secao": "Dim. 5 — Mobilidade",
        "colecao": "mobilidade",
        "campos": [
          "sentido",
          "ambito",
          "formato",
          "modalidade",
          "vinculo",
          "pais",
          "regiao",
          "ies",
          "ano"
        ],
        "porque": "circulação de pessoas, presencial e virtual",
        "herdada_de": null
      },
      {
        "secao": "Dim. 5 — Mobilidade",
        "colecao": "bolsas",
        "campos": [
          "tipo",
          "destino",
          "nivel_formacao",
          "pais_destino",
          "situacao"
        ],
        "porque": "mobilidade financiada pelo programa",
        "herdada_de": null
      },
      {
        "secao": "Dim. 6 — Produção",
        "colecao": "producao_cientifica",
        "campos": [
          "tipo_manual",
          "subtipo",
          "is_veiculo_internacional",
          "paises_coautores",
          "possui_credito_capes",
          "registrado_lattes_inpi",
          "doi",
          "data"
        ],
        "porque": "produção internacionalizada e conformidade CAPES",
        "herdada_de": null
      },
      {
        "secao": "Dim. 6 — Produção",
        "colecao": "propriedade_intelectual",
        "campos": [
          "tipo",
          "data_deposito",
          "pais",
          "titulares"
        ],
        "porque": "produção técnica protegida",
        "herdada_de": null
      },
      {
        "secao": "Dim. 7 — Setor não acadêmico",
        "colecao": "setor_nao_academico",
        "campos": [
          "nome_organizacao",
          "tipo_parceiro",
          "pais",
          "foco",
          "situacao"
        ],
        "porque": "colaboração fora da academia",
        "herdada_de": null
      },
      {
        "secao": "Dim. 7 — Setor não acadêmico",
        "colecao": "diagnostico",
        "campos": [
          "integracao_sociedade_civil"
        ],
        "porque": "entidades da sociedade civil",
        "herdada_de": null
      }
    ]
  },
  {
    "id": "relatorio_tecnico_parcial",
    "titulo": "Relatório parcial de atividades do projeto",
    "nivel": "projeto",
    "quando": "data-limite fixada na documentação de concessão",
    "base": "Portaria 08/2018, art. 59; Anexo X, Cláusula Quarta, XXII",
    "herda": null,
    "efeito": "subsidia a decisão de renovação (art. 60)",
    "secoes": [
      {
        "secao": "Identificação",
        "colecao": "projetos",
        "campos": [
          "nome",
          "descricao",
          "tema",
          "ies",
          "ppgs",
          "data_inicio",
          "data_fim",
          "coordenador_id",
          "auxilio",
          "contraparte"
        ],
        "porque": "qualificação do projeto",
        "herdada_de": null
      },
      {
        "secao": "Equipe",
        "colecao": "projetos",
        "campos": [
          "beneficiarios"
        ],
        "porque": "quem participa",
        "herdada_de": null
      },
      {
        "secao": "Equipe",
        "colecao": "beneficiarios",
        "campos": [
          "nome",
          "vinculo",
          "ies",
          "ppg",
          "lattes_id",
          "orcid_id"
        ],
        "porque": "currículo da equipe",
        "herdada_de": null
      },
      {
        "secao": "Execução",
        "colecao": "mobilidade",
        "campos": [
          "projeto_id",
          "modalidade",
          "pais",
          "dias",
          "custo"
        ],
        "porque": "missões do projeto",
        "herdada_de": null
      },
      {
        "secao": "Execução",
        "colecao": "bolsas",
        "campos": [
          "projeto_id",
          "tipo",
          "situacao",
          "data_inicio",
          "data_fim",
          "entregaveis_previstos"
        ],
        "porque": "bolsas do projeto",
        "herdada_de": null
      },
      {
        "secao": "Execução",
        "colecao": "afastamentos",
        "campos": [
          "vinculo_tipo",
          "vinculo_id",
          "motivo",
          "data_inicio",
          "data_fim"
        ],
        "porque": "tetos de afastamento",
        "herdada_de": null
      },
      {
        "secao": "Execução",
        "colecao": "projetos",
        "campos": [
          "afastamentos_coordenador"
        ],
        "porque": "teto de 180 dias do coordenador",
        "herdada_de": null
      },
      {
        "secao": "Resultados",
        "colecao": "producao_cientifica",
        "campos": [
          "projeto_id",
          "titulo",
          "tipo",
          "doi",
          "coautoria",
          "resultados_obtidos_esperados"
        ],
        "porque": "produção do projeto",
        "herdada_de": null
      },
      {
        "secao": "Resultados",
        "colecao": "propriedade_intelectual",
        "campos": [
          "projeto_id",
          "tipo",
          "numero_deposito"
        ],
        "porque": "proteção gerada",
        "herdada_de": null
      },
      {
        "secao": "Financeiro",
        "colecao": "despesas",
        "campos": [
          "tipo_despesa",
          "data_despesa",
          "favorecido",
          "analise"
        ],
        "porque": "o gasto do projeto",
        "herdada_de": null
      },
      {
        "secao": "Próxima etapa",
        "colecao": "projetos",
        "campos": [
          "relatorios",
          "prestacao_contas"
        ],
        "porque": "justificativa e planejamento",
        "herdada_de": null
      }
    ]
  },
  {
    "id": "relatorio_tecnico_final",
    "titulo": "Relatório final de atividades do projeto",
    "nivel": "projeto",
    "quando": "até 30 dias após o encerramento da vigência",
    "base": "Portaria 08/2018, art. 61",
    "herda": "relatorio_tecnico_parcial",
    "efeito": "",
    "secoes": [
      {
        "secao": "Identificação",
        "colecao": "projetos",
        "campos": [
          "nome",
          "descricao",
          "tema",
          "ies",
          "ppgs",
          "data_inicio",
          "data_fim",
          "coordenador_id",
          "auxilio",
          "contraparte"
        ],
        "porque": "qualificação do projeto",
        "herdada_de": "relatorio_tecnico_parcial"
      },
      {
        "secao": "Equipe",
        "colecao": "projetos",
        "campos": [
          "beneficiarios"
        ],
        "porque": "quem participa",
        "herdada_de": "relatorio_tecnico_parcial"
      },
      {
        "secao": "Equipe",
        "colecao": "beneficiarios",
        "campos": [
          "nome",
          "vinculo",
          "ies",
          "ppg",
          "lattes_id",
          "orcid_id"
        ],
        "porque": "currículo da equipe",
        "herdada_de": "relatorio_tecnico_parcial"
      },
      {
        "secao": "Execução",
        "colecao": "mobilidade",
        "campos": [
          "projeto_id",
          "modalidade",
          "pais",
          "dias",
          "custo"
        ],
        "porque": "missões do projeto",
        "herdada_de": "relatorio_tecnico_parcial"
      },
      {
        "secao": "Execução",
        "colecao": "bolsas",
        "campos": [
          "projeto_id",
          "tipo",
          "situacao",
          "data_inicio",
          "data_fim",
          "entregaveis_previstos"
        ],
        "porque": "bolsas do projeto",
        "herdada_de": "relatorio_tecnico_parcial"
      },
      {
        "secao": "Execução",
        "colecao": "afastamentos",
        "campos": [
          "vinculo_tipo",
          "vinculo_id",
          "motivo",
          "data_inicio",
          "data_fim"
        ],
        "porque": "tetos de afastamento",
        "herdada_de": "relatorio_tecnico_parcial"
      },
      {
        "secao": "Execução",
        "colecao": "projetos",
        "campos": [
          "afastamentos_coordenador"
        ],
        "porque": "teto de 180 dias do coordenador",
        "herdada_de": "relatorio_tecnico_parcial"
      },
      {
        "secao": "Resultados",
        "colecao": "producao_cientifica",
        "campos": [
          "projeto_id",
          "titulo",
          "tipo",
          "doi",
          "coautoria",
          "resultados_obtidos_esperados"
        ],
        "porque": "produção do projeto",
        "herdada_de": "relatorio_tecnico_parcial"
      },
      {
        "secao": "Resultados",
        "colecao": "propriedade_intelectual",
        "campos": [
          "projeto_id",
          "tipo",
          "numero_deposito"
        ],
        "porque": "proteção gerada",
        "herdada_de": "relatorio_tecnico_parcial"
      },
      {
        "secao": "Financeiro",
        "colecao": "despesas",
        "campos": [
          "tipo_despesa",
          "data_despesa",
          "favorecido",
          "analise"
        ],
        "porque": "o gasto do projeto",
        "herdada_de": "relatorio_tecnico_parcial"
      },
      {
        "secao": "Encerramento",
        "colecao": "projetos",
        "campos": [
          "evento_coordenacao",
          "status",
          "data_fim"
        ],
        "porque": "substituição de coordenação, se houve",
        "herdada_de": null
      },
      {
        "secao": "Encerramento",
        "colecao": "bolsas",
        "campos": [
          "encerramento",
          "data_retorno_brasil",
          "entregaveis_previstos"
        ],
        "porque": "fechamento das concessões do projeto",
        "herdada_de": null
      },
      {
        "secao": "Encerramento",
        "colecao": "projetos",
        "campos": [
          "relatorios",
          "prestacao_contas"
        ],
        "porque": "trilha das entregas do projeto",
        "herdada_de": null
      }
    ]
  },
  {
    "id": "prestacao_contas_anual",
    "titulo": "Prestação de contas anual",
    "nivel": "instrumento de repasse",
    "quando": "até 60 dias após o fim de cada ano de vigência do auxílio",
    "base": "Portaria 08/2018, art. 70; Portaria 59/2013; Edital 28",
    "herda": null,
    "efeito": "",
    "secoes": [
      {
        "secao": "Instrumento",
        "colecao": "repasses",
        "campos": [
          "tipo_instrumento",
          "numero_processo",
          "numero_auxpe",
          "vigencia",
          "situacao",
          "cronograma_desembolso",
          "parcelas"
        ],
        "porque": "qualificação do processo",
        "herdada_de": null
      },
      {
        "secao": "Instrumento",
        "colecao": "diagnostico",
        "campos": [
          "natureza_juridica",
          "instrumento_repasse"
        ],
        "porque": "qual regra se aplica",
        "herdada_de": null
      },
      {
        "secao": "Recursos",
        "colecao": "orcamento",
        "campos": [
          "exercicio",
          "rubrica",
          "natureza_despesa",
          "aprovado",
          "valor_empenhado",
          "executado",
          "fonte"
        ],
        "porque": "o que foi previsto",
        "herdada_de": null
      },
      {
        "secao": "Despesas",
        "colecao": "despesas",
        "campos": [
          "data_despesa",
          "tipo_despesa",
          "subtipo_despesa",
          "favorecido",
          "numero_comprovante",
          "comprovante_despesa",
          "comprovante_viagem",
          "forma_pagamento",
          "pesquisa_preco",
          "declaracao_ausencia_parentesco"
        ],
        "porque": "lançamento a lançamento",
        "herdada_de": null
      },
      {
        "secao": "Despesas",
        "colecao": "pedidos",
        "campos": [
          "rubrica",
          "natureza_despesa",
          "valor",
          "ies",
          "tema",
          "prestacao",
          "prazo_prestacao"
        ],
        "porque": "origem interna do lançamento — o pedido que virou despesa",
        "herdada_de": null
      },
      {
        "secao": "Bolsas",
        "colecao": "bolsas",
        "campos": [
          "exercicio",
          "valor_mensal",
          "moeda",
          "beneficios",
          "situacao"
        ],
        "porque": "o pago a bolsista",
        "herdada_de": null
      },
      {
        "secao": "Devoluções",
        "colecao": "despesas",
        "campos": [
          "devolucao_gru"
        ],
        "porque": "saldo devolvido",
        "herdada_de": null
      },
      {
        "secao": "Devoluções",
        "colecao": "repasses",
        "campos": [
          "rendimentos_aplicacao"
        ],
        "porque": "rendimento de aplicação (TED)",
        "herdada_de": null
      },
      {
        "secao": "Cartão",
        "colecao": "repasses",
        "campos": [
          "cartao_pesquisa"
        ],
        "porque": "Cartão BB Pesquisa, quando AUXPE",
        "herdada_de": null
      },
      {
        "secao": "Diligências",
        "colecao": "repasses",
        "campos": [
          "diligencias",
          "prorrogacao",
          "prazo_prestacao_contas",
          "declaracao_veracidade"
        ],
        "porque": "trilha com a CAPES",
        "herdada_de": null
      },
      {
        "secao": "Anexos",
        "colecao": "documentos",
        "campos": [
          "escopo",
          "tipo",
          "prazo",
          "data_envio",
          "status",
          "arquivo"
        ],
        "porque": "comprobatórios",
        "herdada_de": null
      }
    ]
  },
  {
    "id": "prestacao_contas_final",
    "titulo": "Prestação de contas final",
    "nivel": "instrumento de repasse",
    "quando": "ao encerramento do instrumento",
    "base": "Edital 28; Portaria 59/2013",
    "herda": "prestacao_contas_anual",
    "efeito": "",
    "secoes": [
      {
        "secao": "Instrumento",
        "colecao": "repasses",
        "campos": [
          "tipo_instrumento",
          "numero_processo",
          "numero_auxpe",
          "vigencia",
          "situacao",
          "cronograma_desembolso",
          "parcelas"
        ],
        "porque": "qualificação do processo",
        "herdada_de": "prestacao_contas_anual"
      },
      {
        "secao": "Instrumento",
        "colecao": "diagnostico",
        "campos": [
          "natureza_juridica",
          "instrumento_repasse"
        ],
        "porque": "qual regra se aplica",
        "herdada_de": "prestacao_contas_anual"
      },
      {
        "secao": "Recursos",
        "colecao": "orcamento",
        "campos": [
          "exercicio",
          "rubrica",
          "natureza_despesa",
          "aprovado",
          "valor_empenhado",
          "executado",
          "fonte"
        ],
        "porque": "o que foi previsto",
        "herdada_de": "prestacao_contas_anual"
      },
      {
        "secao": "Despesas",
        "colecao": "despesas",
        "campos": [
          "data_despesa",
          "tipo_despesa",
          "subtipo_despesa",
          "favorecido",
          "numero_comprovante",
          "comprovante_despesa",
          "comprovante_viagem",
          "forma_pagamento",
          "pesquisa_preco",
          "declaracao_ausencia_parentesco"
        ],
        "porque": "lançamento a lançamento",
        "herdada_de": "prestacao_contas_anual"
      },
      {
        "secao": "Despesas",
        "colecao": "pedidos",
        "campos": [
          "rubrica",
          "natureza_despesa",
          "valor",
          "ies",
          "tema",
          "prestacao",
          "prazo_prestacao"
        ],
        "porque": "origem interna do lançamento — o pedido que virou despesa",
        "herdada_de": "prestacao_contas_anual"
      },
      {
        "secao": "Bolsas",
        "colecao": "bolsas",
        "campos": [
          "exercicio",
          "valor_mensal",
          "moeda",
          "beneficios",
          "situacao"
        ],
        "porque": "o pago a bolsista",
        "herdada_de": "prestacao_contas_anual"
      },
      {
        "secao": "Devoluções",
        "colecao": "despesas",
        "campos": [
          "devolucao_gru"
        ],
        "porque": "saldo devolvido",
        "herdada_de": "prestacao_contas_anual"
      },
      {
        "secao": "Devoluções",
        "colecao": "repasses",
        "campos": [
          "rendimentos_aplicacao"
        ],
        "porque": "rendimento de aplicação (TED)",
        "herdada_de": "prestacao_contas_anual"
      },
      {
        "secao": "Cartão",
        "colecao": "repasses",
        "campos": [
          "cartao_pesquisa"
        ],
        "porque": "Cartão BB Pesquisa, quando AUXPE",
        "herdada_de": "prestacao_contas_anual"
      },
      {
        "secao": "Diligências",
        "colecao": "repasses",
        "campos": [
          "diligencias",
          "prorrogacao",
          "prazo_prestacao_contas",
          "declaracao_veracidade"
        ],
        "porque": "trilha com a CAPES",
        "herdada_de": "prestacao_contas_anual"
      },
      {
        "secao": "Anexos",
        "colecao": "documentos",
        "campos": [
          "escopo",
          "tipo",
          "prazo",
          "data_envio",
          "status",
          "arquivo"
        ],
        "porque": "comprobatórios",
        "herdada_de": "prestacao_contas_anual"
      },
      {
        "secao": "Encerramento",
        "colecao": "repasses",
        "campos": [
          "cartao_pesquisa",
          "situacao",
          "vigencia"
        ],
        "porque": "cartão encerrado e comprovante",
        "herdada_de": null
      },
      {
        "secao": "Encerramento",
        "colecao": "despesas",
        "campos": [
          "devolucao_gru"
        ],
        "porque": "saldo devolvido aos cofres públicos",
        "herdada_de": null
      },
      {
        "secao": "Encerramento",
        "colecao": "termos",
        "campos": [
          "status",
          "data_envio_capes"
        ],
        "porque": "instrumento encerrado",
        "herdada_de": null
      }
    ]
  }
];

(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);
    const esc = (s) => window.CGT.esc(s);
    const fmtMoeda = (v) => window.CGT.fmtMoeda(v);

    const arr = (v) => (Array.isArray(v) ? v : []);
    const txt = (v) => (v === null || v === undefined ? '' : String(v));
    const norm = (s) => txt(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

    function ms(v) {
        if (!v) return 0;
        if (typeof v.toDate === 'function') { const d = v.toDate(); return isNaN(d) ? 0 : d.getTime(); }
        if (typeof v === 'object' && typeof v.seconds === 'number') return v.seconds * 1000;
        const d = new Date(v);
        return isNaN(d) ? 0 : d.getTime();
    }

    function dataHora(v) {
        const t = ms(v);
        if (!t) return '—';
        return new Date(t).toLocaleString('pt-BR', {
            timeZone: 'America/Sao_Paulo',
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit',
        });
    }

    function dataCurta(v) {
        const t = ms(v);
        return t ? new Date(t).toLocaleDateString('pt-BR') : '—';
    }

    function dataIso(v) {
        const t = ms(v);
        if (!t) return '';
        const d = new Date(t);
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')
             + '-' + String(d.getDate()).padStart(2, '0');
    }

    function dataBR(v) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(txt(v).trim());
        return m ? m[3] + '/' + m[2] + '/' + m[1] : txt(v);
    }

    function codigo(p) {
        const id = (p && p.id) || '';
        return /^RASC-/.test(id) ? tr('(sem número — rascunho)') : id;
    }

    function mapaSituacao() {
        return {
            rascunho:         tr('Rascunho — não enviado'),
            enviado:          tr('Enviado — aguardando análise'),
            em_analise:       tr('Em análise pelo Comitê Administrativo'),
            aprovado:         tr('Aprovado'),
            devolvido:        tr('Devolvido para correção'),
            rejeitado:        tr('Rejeitado'),
            prest_pendente:   tr('Aprovado — prestação de contas pendente'),
            prest_em_analise: tr('Prestação de contas em análise'),
            prest_pendencia:  tr('Prestação de contas com pendência'),
            prest_aprovada:   tr('Prestação de contas aprovada'),
        };
    }

    function situacao(p) {
        const k = txt(p && p.status);
        return mapaSituacao()[k] || k || '—';
    }

    function rotuloRubrica(r) {
        return (window.CGT_PEDIDO_RUBRICAS || {})[txt(r)] || txt(r).replace(/_/g, ' ');
    }

    function rotuloCampo(n) {
        return txt(n).replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase());
    }

    function mapaNivel() {
        return {
            comite_gestor: tr('Comitê Gestor (institucional)'),
            tema: tr('Tema estratégico'),
            projeto: tr('Projeto'),
        };
    }

    function mapaSitDoc() {
        return {
            pendente:  tr('aguardando decisão'),
            aprovado:  tr('aprovado'),
            rejeitado: tr('recusado'),
        };
    }

    function isCampoMonetario(nome) {
        return /valor|diaria|passag|seguro|mensal|adicional|auxilio|instalac|total|bolsa/.test(norm(nome));
    }

    function totalDoPedido(p) {
        let total = 0;
        arr(p && p.campos_valores).forEach(c => {
            if (!c) return;
            if (typeof c.valor === 'number' && c.valor > 0 &&
                /valor|diaria|passag|seguro|mensal|adicional|auxilio|instalac|total/.test(norm(c.nome))) {
                total += c.valor;
            }
        });
        return total || Number(p && p.valor) || 0;
    }

    function nomeProjeto(p, ctx) {
        const id = txt(p && p.projeto_id);
        if (!id) return '';
        const hit = arr(ctx && ctx.projetos).find(x => x && x.id === id);
        const nome = hit && (hit.titulo || hit.nome);
        return nome ? txt(nome) : id;
    }

    function secao(titulo, corpo) {
        if (!corpo) return '';
        return '<section class="pd-secao"><h2>' + esc(titulo) + '</h2>' + corpo + '</section>';
    }

    function pares(lista) {
        const linhas = lista.filter(l => l && l[1] !== '' && l[1] !== null && l[1] !== undefined);
        if (!linhas.length) return '';
        return '<table class="pd-pares"><tbody>'
            + linhas.map(l => '<tr><th>' + esc(l[0]) + '</th><td>' + esc(l[1]) + '</td></tr>').join('')
            + '</tbody></table>';
    }

    function tabela(cabs, linhas, classe) {
        if (!linhas.length) return '';
        return '<table class="pd-tabela' + (classe ? ' ' + classe : '') + '">'
            + '<thead><tr>' + cabs.map(c => '<th>' + esc(c) + '</th>').join('') + '</tr></thead>'
            + '<tbody>' + linhas.map(l => '<tr>'
                + l.map(c => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('')
            + '</tbody></table>';
    }

    function cabecalho(p, ctx) {
        const rede = (ctx && ctx.rede) || {};
        const onde = [txt(p.ies), txt(rede.nome) || (window.CGT.REDE || '')]
            .filter(Boolean).join(' · ');
        return '<header class="pd-cab">'
            + '<div class="pd-cab-linha">'
              + '<span class="pd-codigo">' + esc(codigo(p)) + '</span>'
              + '<span class="pd-situacao">' + esc(situacao(p)) + '</span>'
            + '</div>'
            + '<h1>' + esc(txt(p.item) || rotuloRubrica(p.rubrica) || tr('Pedido de gasto')) + '</h1>'
            + '<p class="pd-cab-sub">' + esc(onde) + ' · ' + esc(fmtMoeda(totalDoPedido(p))) + '</p>'
            + '<p class="pd-cab-meta">' + esc(tr('Aberto em %{data}', { data: dataHora(p.criadoEm) }))
              + (p.ano ? ' · ' + esc(tr('exercício %{ano}', { ano: txt(p.ano) })) : '')
              + ' · ' + esc(tr('rubrica %{rubrica}', { rubrica: rotuloRubrica(p.rubrica) })) + '</p>'
            + '</header>';
    }

    function identificacao(p, ctx) {
        const niveis = mapaNivel();
        return secao(tr('Identificação'), pares([
            [tr('Solicitante'), txt(p.clientName)],
            [tr('E-mail do solicitante'), txt(p.clientContact)],
            [tr('Beneficiário'), txt(p.beneficiario)],
            [tr('E-mail do beneficiário'), txt(p.beneficiario_email)],
            [tr('Vínculo do beneficiário'), rotuloCampo(p.beneficiario_vinculo)],
            [tr('Instituição'), txt(p.ies)],
            [tr('Tema estratégico'), txt(p.tema)],
            [tr('Projeto'), nomeProjeto(p, ctx)],
            [tr('Envelope orçamentário'), niveis[txt(p.nivel)] || rotuloCampo(p.nivel)],
        ]));
    }

    function oQueFoiPedido(p) {
        const corpo = pares([
            [tr('Rubrica'), rotuloRubrica(p.rubrica)],
            [tr('Item do edital'), txt(p.item)],
            [tr('Exercício'), txt(p.ano)],
            [tr('Natureza da despesa'), rotuloCampo(p.natureza_despesa)],
            [tr('Valor total'), fmtMoeda(totalDoPedido(p))],
        ]) + (p.descricao
            ? '<div class="pd-prosa"><h3>' + esc(tr('Descrição')) + '</h3><p>' + esc(txt(p.descricao)) + '</p></div>' : '')
          + (p.observacoes
            ? '<div class="pd-prosa"><h3>' + esc(tr('Observações')) + '</h3><p>' + esc(txt(p.observacoes)) + '</p></div>' : '');
        return secao(tr('O que foi pedido'), corpo);
    }

    function destino(p) {
        return secao(tr('Destino e período'), pares([
            [tr('País'), txt(p.destino_pais)],
            [tr('Cidade'), txt(p.destino_cidade)],
            [tr('UF'), txt(p.destino_uf)],
            [tr('Ida'), dataBR(p.data_ida)],
            [tr('Volta'), dataBR(p.data_volta)],
            [tr('Início'), dataBR(p.data_inicio)],
            [tr('Duração (meses)'), p.meses ? txt(p.meses) : ''],
            [tr('Participantes'), p.participantes ? txt(p.participantes) : ''],
        ]));
    }

    function formulario(p) {
        const linhas = arr(p.campos_valores)
            .filter(c => c && typeof c.valor !== 'object' && txt(c.nome) !== 'rubrica')
            .map(c => {
                const v = c.valor;
                let saida;
                if (typeof v === 'number') {
                    saida = isCampoMonetario(c.nome) && v > 0
                        ? fmtMoeda(v)
                        : v.toLocaleString('pt-BR', { minimumFractionDigits: v % 1 !== 0 ? 2 : 0 });
                } else if (typeof v === 'boolean') {
                    saida = v ? tr('sim') : tr('não');
                } else {
                    saida = dataBR(v);
                }
                return [rotuloCampo(c.nome), saida];
            })
            .filter(l => l[1] !== '');
        return secao(tr('Formulário preenchido'), tabela([tr('Campo'), tr('Valor')], linhas, 'pd-tabela-campos'));
    }

    function memoria(p) {
        const m = p && p.memoria_calculo;
        if (!m || typeof m !== 'object') return '';
        const linhas = arr(m.linhas).filter(l => l && (l.rotulo || l.valor));
        if (!linhas.length) return '';

        const corpo = linhas.map(l => [txt(l.rotulo), txt(l.detalhe), fmtMoeda(l.valor)]);
        const pessoas = Number(p.participantes) || 1;
        if (pessoas > 1 && m.por_pessoa) {
            corpo.push([tr('Por pessoa'), '', fmtMoeda(m.por_pessoa)]);
            corpo.push([tr('%{n} pessoas', { n: pessoas }), '', fmtMoeda(m.total)]);
        } else if (m.total) {
            corpo.push([tr('Total da conta'), '', fmtMoeda(m.total)]);
        }

        let html = tabela([tr('Parcela'), tr('Detalhe'), tr('Valor')], corpo, 'pd-tabela-num');

        const cambio = Number(m.cambio) || Number(p.cambio) || 0;
        if (cambio) {
            const taxa = cambio.toLocaleString('pt-BR',
                { minimumFractionDigits: 4, maximumFractionDigits: 4 });
            const fonte = txt(m.cambio_fonte || p.cambio_fonte);
            const dia = txt(m.cambio_data || p.cambio_data);
            const origemTxt = fonte === 'ptax'
                ? (dia
                    ? tr('cotação de fechamento do Banco Central em %{data}.', { data: esc(dataBR(dia)) })
                    : tr('cotação de fechamento do Banco Central.'))
                : (fonte === 'edital'
                    ? tr('premissa do edital, e não a taxa do dia.')
                    : tr('origem não registrada — pedido montado antes de o sistema gravar a procedência.'));
            html += '<p class="pd-nota">' + tr('Convertido a <strong>R$ %{taxa}</strong> por dólar — %{origem}', { taxa: esc(taxa), origem: origemTxt }) + '</p>';
        }
        return secao(tr('Memória de cálculo'), html);
    }

    function norma(p) {
        const cat = window.CGT_PEDIDO_CATALOGO;
        if (!cat) return '';
        const it = cat.achar(txt(p.rubrica), p);
        if (!it) return '';

        const linha = (rot, v) => v
            ? '<div class="pd-prosa"><h3>' + esc(rot) + '</h3><p>' + esc(v) + '</p></div>' : '';
        let html = linha(tr('Quem pode receber'), it.quem)
                 + linha(tr('O que paga'), it.paga)
                 + linha(tr('Valor'), it.valor)
                 + linha(tr('Prazo'), it.prazo)
                 + linha(tr('Atenção'), it.alerta);

        const exigidos = arr(it.docs);
        if (exigidos.length) {
            const anexados = arr(p.attachments).map(a => norm((a && (a.label || a.name)) || ''));
            html += '<h3 class="pd-h3">' + esc(tr('Documentos que o edital exige')) + '</h3><ul class="pd-lista">'
                + exigidos.map(d => {
                    const veio = anexados.some(a => a.includes(norm(d).slice(0, 24)));
                    return '<li>' + esc(veio ? tr('[anexado]') : tr('[não localizado]')) + ' ' + esc(d) + '</li>';
                }).join('')
                + '</ul><p class="pd-nota">' + esc(tr('A conferência é pelo rótulo do anexo, não pelo conteúdo do arquivo.')) + '</p>';
        }
        if (!html) return '';
        return secao(tr('A norma deste item'), html
            + '<p class="pd-nota">' + esc(tr('Texto do catálogo do edital na data desta emissão. Uma retificação posterior ao pedido muda o que se lê aqui, e não o que valia quando ele foi feito.')) + '</p>');
    }

    function obrigacoes(p) {
        const lista = arr(p.obrigacoes).map(txt).filter(Boolean);
        if (!lista.length) return '';
        return secao(tr('Obrigações do beneficiário'),
            '<ul class="pd-lista">' + lista.map(o => '<li>' + esc(o) + '</li>').join('') + '</ul>'
            + '<p class="pd-nota">' + esc(tr('Copiadas do item do edital no momento do envio: é esta redação, e não a de hoje, que vale para este pedido.')) + '</p>');
    }

    function docs(titulo, lista, campoNome) {
        const itens = arr(lista).filter(Boolean);
        if (!itens.length) return '';
        const sitDocs = mapaSitDoc();
        return secao(titulo, '<table class="pd-tabela"><thead><tr>'
            + '<th>' + esc(tr('Documento')) + '</th><th>' + esc(tr('Arquivo enviado')) + '</th><th>' + esc(tr('Situação')) + '</th><th>' + esc(tr('Motivo da recusa')) + '</th>'
            + '</tr></thead><tbody>'
            + itens.map(d => {
                const isStr = typeof d === 'string';
                const idArq = isStr ? d : (d.id || d.arquivo_id || d.arquivo);
                const urlArq = (!isStr && d.url) || (idArq ? '/api/files/' + idArq : '');
                const nome = isStr ? idArq : txt(d[campoNome] || d.label || d.name || idArq);
                const sit = (!isStr && (sitDocs[txt(d.status)] || txt(d.status))) || tr('sem decisão registrada');
                const quem = isStr ? '' : txt(d.avaliado_nome);
                const rot = urlArq
                    ? '<a href="' + esc(urlArq) + '">' + esc(nome) + '</a>'
                    : esc(nome);
                return '<tr><td>' + rot + '</td><td>' + esc(isStr ? idArq : txt(d.nome_original || idArq)) + '</td>'
                     + '<td>' + esc(sit + (quem ? ' ' + tr('(por %{nome})', { nome: quem }) : '')) + '</td>'
                     + '<td>' + esc(isStr ? '' : txt(d.justificativaRejeicao)) + '</td></tr>';
            }).join('')
            + '</tbody></table>');
    }

    function prestacao(p) {
        const pr = (p && p.prestacao) || {};
        const sitDocs = mapaSitDoc();
        const resumo = pares([
            [tr('Prazo de entrega'), dataBR(p.prazo_prestacao)],
            [tr('Entregue em'), pr.enviado_em ? dataHora(pr.enviado_em) : ''],
            [tr('Situação da entrega'), sitDocs[txt(pr.status)] || rotuloCampo(pr.status)],
        ]);
        return (resumo ? secao(tr('Prestação de contas'), resumo) : '')
            + docs(tr('Documentos da prestação de contas'), pr.documentos, 'nome');
    }

    function decisao(p) {
        const motivo = txt(p.motivoDevolucao || p.motivoRejeicao);
        return secao(tr('Decisão'), pares([
            [tr('Aprovado por'), txt(p.aprovadoPor_nome)],
            [tr('Última gravação'), p.atualizadoEm ? dataHora(p.atualizadoEm) : ''],
            [txt(p.status) === 'rejeitado' ? tr('Motivo da rejeição') : tr('Motivo da devolução'), motivo],
        ]));
    }

    function mapaAcao() {
        return {
            pedido_enviado: tr('Pedido enviado'),
            pedido_reenviado: tr('Pedido corrigido e reenviado'),
            enviado: tr('Pedido enviado'),
            rascunho_criado: tr('Rascunho criado'),
            rascunho_salvo: tr('Rascunho salvo'),
            formulario_preenchido: tr('Formulário preenchido'),
            pedido_aprovado: tr('Pedido aprovado'),
            pedido_devolvido: tr('Pedido devolvido'),
            pedido_rejeitado: tr('Pedido rejeitado'),
            prestacao_enviada: tr('Prestação de contas enviada'),
            doc_pedido_aprovado: tr('Documento do pedido aprovado'),
            doc_pedido_rejeitado: tr('Documento do pedido rejeitado'),
            doc_pedido_avaliacao_desfeita: tr('Avaliação de documento desfeita'),
            doc_aprovado: tr('Documento de prestação aprovado'),
            doc_rejeitado: tr('Documento de prestação recusado'),
        };
    }

    function quemAgiu(h) {
        const nome = txt(h && (h.por_nome || h.por)).trim();

        return !nome || nome === 'teste' ? '' : nome;
    }

    function historico(p) {
        const acoes = mapaAcao();
        const linhas = arr(p.historico).filter(Boolean).map(h => [
            dataHora(h.em),
            acoes[txt(h.acao)] || rotuloCampo(h.acao),
            quemAgiu(h),
            txt(h.documento || h.motivo || h.observacao),
        ]);
        return secao(tr('Histórico'), tabela([tr('Quando'), tr('O que aconteceu'), tr('Quem'), tr('Detalhe')], linhas));
    }

    function html(p, ctx) {
        if (!p) return '';
        return '<article class="pd-doc">'
            + cabecalho(p, ctx)
            + identificacao(p, ctx)
            + oQueFoiPedido(p)
            + destino(p)
            + memoria(p)
            + formulario(p)
            + norma(p)
            + obrigacoes(p)
            + docs(tr('Documentos do pedido'), p.attachments, 'label')
            + decisao(p)
            + prestacao(p)
            + historico(p)
            + '<footer class="pd-rodape">' + esc(codigo(p))
              + ' · ' + esc(tr('emitido pelo sistema da rede em %{data}. Reproduz o que está gravado no sistema; não substitui a submissão pelo Sistema Global da CAPES.', { data: dataHora(new Date()) }))
              + '</footer>'
            + '</article>';
    }

    function capa(lista, ctx) {
        const itens = arr(lista);
        const rede = (ctx && ctx.rede) || {};
        const pessoa = (ctx && ctx.pessoa) || {};
        const total = itens.reduce((s, p) => s + totalDoPedido(p), 0);
        const datas = itens.map(p => ms(p && p.criadoEm)).filter(Boolean).sort((a, b) => a - b);
        const periodo = datas.length
            ? tr('%{inicio} a %{fim}', {
                inicio: new Date(datas[0]).toLocaleDateString('pt-BR'),
                fim: new Date(datas[datas.length - 1]).toLocaleDateString('pt-BR'),
              })
            : '—';

        const porSituacao = new Map();
        itens.forEach(p => {
            const k = situacao(p);
            porSituacao.set(k, (porSituacao.get(k) || 0) + 1);
        });

        return '<article class="pd-doc pd-capa">'
            + '<header class="pd-cab">'
              + '<div class="pd-cab-linha"><span class="pd-codigo">' + esc(tr('Relatório de pedidos')) + '</span></div>'
              + '<h1>' + esc(txt(pessoa.nome) || tr('Meus pedidos')) + '</h1>'
              + '<p class="pd-cab-sub">' + esc(txt(rede.nome) || tr('rede %{nome}', { nome: window.CGT.REDE || '—' })) + '</p>'
              + '<p class="pd-cab-meta">' + esc(tr('Emitido em %{data}', { data: dataHora(new Date()) })) + '</p>'
            + '</header>'
            + secao(tr('O que este documento reúne'), pares([
                [tr('Solicitante'), txt(pessoa.nome)],
                [tr('E-mail'), txt(pessoa.email)],
                [tr('Pedidos'), String(itens.length)],
                [tr('Período de abertura'), periodo],
                [tr('Soma dos valores pedidos'), fmtMoeda(total)],
            ]) + '<p class="pd-nota">' + esc(tr('Os pedidos vêm na ordem em que foram abertos, do mais antigo para o mais recente. A soma é do que foi PEDIDO, e não do que foi pago: pedido devolvido, rejeitado ou ainda em análise entra nela do mesmo jeito.')) + '</p>')
            + secao(tr('Por situação'), tabela([tr('Situação'), tr('Pedidos')],
                [...porSituacao.entries()].map(par => [par[0], String(par[1])])))
            + secao(tr('Sumário'), tabela(['#', tr('Código'), tr('Aberto em'), tr('Item'), tr('Valor'), tr('Situação')],
                itens.map((p, i) => [String(i + 1), codigo(p), dataCurta(p.criadoEm),
                                     txt(p.item) || rotuloRubrica(p.rubrica),
                                     fmtMoeda(totalDoPedido(p)), situacao(p)])))
            + '</article>';
    }

    function colunasExport() {
        const niveis = mapaNivel();
        return [
            [tr('Código'),                  (p) => codigo(p)],
            [tr('Aberto em'),               (p) => dataIso(p.criadoEm)],
            [tr('Situação'),                (p) => situacao(p)],
            [tr('Rubrica'),                 (p) => rotuloRubrica(p.rubrica)],
            [tr('Item'),                    (p) => txt(p.item)],
            [tr('Exercício'),               (p) => txt(p.ano)],
            [tr('Valor pedido'),            (p) => totalDoPedido(p)],
            [tr('Instituição'),             (p) => txt(p.ies)],
            [tr('Tema'),                    (p) => txt(p.tema)],
            [tr('Projeto'),                 (p, ctx) => nomeProjeto(p, ctx)],
            [tr('Envelope'),                (p) => niveis[txt(p.nivel)] || txt(p.nivel)],
            [tr('Natureza da despesa'),     (p) => txt(p.natureza_despesa)],
            [tr('Beneficiário'),            (p) => txt(p.beneficiario)],
            [tr('E-mail do beneficiário'),  (p) => txt(p.beneficiario_email)],
            [tr('Vínculo'),                 (p) => txt(p.beneficiario_vinculo)],
            [tr('País'),                    (p) => txt(p.destino_pais)],
            [tr('Cidade'),                  (p) => txt(p.destino_cidade)],
            [tr('UF'),                      (p) => txt(p.destino_uf)],
            [tr('Ida'),                     (p) => txt(p.data_ida)],
            [tr('Volta'),                   (p) => txt(p.data_volta)],
            [tr('Início da bolsa'),         (p) => txt(p.data_inicio)],
            [tr('Meses'),                   (p) => (p.meses === undefined ? '' : p.meses)],
            [tr('Participantes'),           (p) => (p.participantes === undefined ? '' : p.participantes)],
            [tr('Câmbio'),                  (p) => (p.cambio === undefined ? '' : p.cambio)],
            [tr('Fonte do câmbio'),         (p) => txt(p.cambio_fonte)],
            [tr('Descrição'),               (p) => txt(p.descricao)],
            [tr('Observações'),             (p) => txt(p.observacoes)],
            [tr('Motivo da devolução'),     (p) => txt(p.motivoDevolucao || p.motivoRejeicao)],
            [tr('Aprovado por'),            (p) => txt(p.aprovadoPor_nome)],
            [tr('Prazo da prestação'),      (p) => txt(p.prazo_prestacao)],
            [tr('Documentos anexados'),     (p) => arr(p.attachments).length],
            [tr('Documentos da prestação'), (p) => arr(p.prestacao && p.prestacao.documentos).length],
        ];
    }

    function linhasCsv(lista, ctx) {
        const cols = colunasExport();
        const linhas = [cols.map(c => c[0])];
        arr(lista).forEach(p => linhas.push(cols.map(c => c[1](p, ctx))));
        return linhas;
    }

    function abasXlsx(lista, ctx) {
        const itens = arr(lista);
        const abas = [{ nome: tr('Pedidos'), linhas: linhasCsv(itens, ctx) }];
        const sitDocs = mapaSitDoc();
        const acoes = mapaAcao();

        const conta = [[tr('Código'), tr('Parcela'), tr('Detalhe'), tr('Valor')]];
        const campos = [[tr('Código'), tr('Campo'), tr('Valor')]];
        const anexos = [[tr('Código'), tr('Documento'), tr('Arquivo enviado'), tr('Situação'), tr('Motivo da recusa'), tr('Endereço')]];
        const prest = [[tr('Código'), tr('Documento'), tr('Arquivo enviado'), tr('Situação'), tr('Avaliado por'), tr('Endereço')]];
        const trilha = [[tr('Código'), tr('Quando'), tr('O que aconteceu'), tr('Quem'), tr('Detalhe')]];

        itens.forEach(p => {
            const cod = codigo(p);
            const m = p.memoria_calculo;
            if (m && typeof m === 'object') {
                arr(m.linhas).filter(l => l && (l.rotulo || l.valor))
                    .forEach(l => conta.push([cod, txt(l.rotulo), txt(l.detalhe), Number(l.valor) || 0]));
                if (m.total) conta.push([cod, tr('Total da conta'), '', Number(m.total) || 0]);
            }
            arr(p.campos_valores).filter(c => c && typeof c.valor !== 'object')
                .forEach(c => campos.push([cod, rotuloCampo(c.nome),
                    typeof c.valor === 'number' ? c.valor : txt(c.valor)]));
            arr(p.attachments).filter(Boolean).forEach(a => anexos.push([
                cod, txt(a.label || a.name), txt(a.nome_original),
                sitDocs[txt(a.status)] || txt(a.status) || tr('sem decisão registrada'),
                txt(a.justificativaRejeicao), txt(a.url),
            ]));
            arr(p.prestacao && p.prestacao.documentos).filter(Boolean).forEach(d => prest.push([
                cod, txt(d.nome || d.name), txt(d.nome_original),
                sitDocs[txt(d.status)] || txt(d.status) || tr('sem decisão registrada'),
                txt(d.avaliado_nome), txt(d.url),
            ]));
            arr(p.historico).filter(Boolean).forEach(h => trilha.push([
                cod, dataHora(h.em), acoes[txt(h.acao)] || rotuloCampo(h.acao),
                quemAgiu(h), txt(h.documento || h.motivo || h.observacao),
            ]));
        });

        [[tr('Memória de cálculo'), conta], [tr('Formulário'), campos], [tr('Documentos'), anexos],
         [tr('Prestação de contas'), prest], [tr('Histórico'), trilha]]
            .forEach(par => { if (par[1].length > 1) abas.push({ nome: par[0], linhas: par[1] }); });
        return abas;
    }

    function ordenar(lista) {
        return arr(lista).slice().sort((a, b) => {
            const ta = ms(a && a.criadoEm);
            const tb = ms(b && b.criadoEm);
            if (!ta && !tb) return 0;
            if (!ta) return 1;
            if (!tb) return -1;
            return ta - tb;
        });
    }

    function nomeArquivo(p, ext) {
        const base = txt(p && p.id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        return 'pedido-' + (base || 'sem-codigo') + '.' + ext;
    }

    window.CGT_PEDIDO_DOSSIE = {
        html, capa, linhasCsv, abasXlsx, ordenar, nomeArquivo,

        codigo, situacao, totalDoPedido, rotuloRubrica, dataCurta, ms,
    };
})();

(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);
    const { carregar, carregarDoc, configRede, esc, carregando } = window.CGT;
    // A ata da 1ª reunião do Comitê Gestor não está no catálogo de peças, mas é a
    // primeira entrega à CAPES (Edital 13/2025, item 25.3) e abre o calendário.
    const PECA_ATA = {
        id: 'ata_inicial',
        titulo: tr('Ata da reunião inicial do Comitê Gestor'),
        nivel: 'rede',
        quando: tr('60 dias após a assinatura do Termo de Outorga'),
        base: tr('Edital 13/2025, item 25.3'),
        herda: null,
        efeito: tr('sem a ata, a liberação dos recursos pode ser suspensa'),
        secoes: [{ secao: tr('Ata'), colecao: 'reunioes',
                   campos: ['data', 'pauta', 'data_envio_capes', 'arquivo_id'],
                   porque: tr('comprova o início das atividades'), herdada_de: null }],
    };
    const CATALOGO = [PECA_ATA].concat(window.CGT_RELATORIOS || []);

    // Prazos vêm dos marcos gravados no backend (fonte única com Painel e Governança).
    const MARCO_DA_PECA = {
        'ata_inicial|': 'ATA_INICIAL_60_DIAS',
        'relatorio_anual|ano 1': 'RELATORIO_ANO_1',
        'relatorio_anual|ano 3': 'RELATORIO_ANO_3',
        'avaliacao_intermediaria|ano 2': 'AVALIACAO_INTERMEDIARIA_ANO_2',
        'avaliacao_final|': 'AVALIACAO_FINAL_ANO_5',
    };

    // Código do tipo na API de relatórios (POST /api/relatorios/{rede}).
    const TIPO_API = {
        relatorio_anual: 'RELATORIO_ANUAL_MONITORAMENTO',
        avaliacao_intermediaria: 'AVALIACAO_INTERMEDIARIA',
        avaliacao_final: 'AVALIACAO_FINAL',
        indicadores_evolucao: 'INDICADORES_EVOLUCAO',
        prestacao_contas_anual: 'PRESTACAO_CONTAS_ANUAL',
        prestacao_contas_final: 'PRESTACAO_CONTAS_FINAL',
    };

    const STATUS_ENTREGUE = ['enviado', 'aprovado', 'em_analise', 'entregue', 'aprovada_capes'];

    const ROTULO_MODULO = {
        '../dimensoes/governanca/': tr('Governança'), '../dimensoes/cooperacao/': tr('Cooperação'),
        '../dimensoes/curriculo/': tr('Currículo'), '../dimensoes/mobilidade/': tr('Mobilidade'),
        '../dimensoes/producao/': tr('Produção'), '../dimensoes/setor-nao-academico/': tr('Setor não acadêmico'),
        '../plano-acao/': tr('Plano de Ação'), '../painel/': tr('Painel'), '../orcamento/': tr('Orçamento'),
        '../instrumentos/': tr('Instrumentos'), '../estrutura/': tr('Estrutura'),
        '../estrutura/?aba=3': tr('Estrutura'),
    };

    const DOC_UNICO = { painel: 'config', diagnostico_swot: 'rede' };

    const MODULO = {

        governanca: '../dimensoes/governanca/',
        plano_acao_pei: '../dimensoes/governanca/',
        riscos: '../dimensoes/governanca/',
        diagnostico: '../dimensoes/governanca/',
        convenios: '../dimensoes/cooperacao/',
        comunicacao: '../dimensoes/governanca/',
        comunicacao_ppgs: '../dimensoes/curriculo/',
        projetos: '../dimensoes/cooperacao/',
        curriculo_internacional: '../dimensoes/curriculo/',
        mobilidade: '../dimensoes/mobilidade/',
        bolsas: '../dimensoes/mobilidade/',
        producao_cientifica: '../dimensoes/producao/',
        propriedade_intelectual: '../dimensoes/producao/',
        setor_nao_academico: '../dimensoes/setor-nao-academico/',
        dimensoes: '../dimensoes/governanca/',
        dimensoes_baseline: '../dimensoes/governanca/',

        temas: '../plano-acao/',
        planos: '../plano-acao/',
        // painel (config): sem tela de edição hoje
        orcamento: '../orcamento/',
        despesas: '../orcamento/',
        bolsas_cotas: '../orcamento/',
        repasses: '../orcamento/',
        contrapartidas: '../orcamento/',
        faps: '../orcamento/',
        pedidos: '../orcamento/',

        termos: '../estrutura/?aba=3',
        documentos: '../instrumentos/',
        reunioes: '../estrutura/?aba=3',

        membros: '../estrutura/',
        beneficiarios: '../estrutura/',
        redes: '../estrutura/',
    };

    const NIVEL_LABEL = {
        'rede': tr('Rede'),
        'projeto': tr('Projeto'),
        'instrumento de repasse': tr('Repasse'),
    };

    const QUEM_PRESTA_CONTAS = ['comite_administrativo', 'comite_gestor'];
    const QUEM_PEDE = ['comite_gestor', 'comite_administrativo', 'coord_tema', 'representante_programa', 'beneficiario'];

    function prestaContas(s) {
        return !s || s.plataforma || QUEM_PRESTA_CONTAS.indexOf(s.papel) >= 0;
    }

    function ehSolicitante(s) {
        return !!s && !s.plataforma && QUEM_PEDE.indexOf(s.papel) >= 0;
    }

    const estado = {
        dados: {},
        rede: null,
        vigencia: null,
        linhas: [],
        expandida: null,
        pecaEmPrevia: null,
        metas: null,
        envioAlvo: null,
        filtros: { nivel: '', situacao: '' },
        carregado: false,
        sessao: null,
        pedidos: [],
        projetos: [],
        pedidosCarregados: false,
    };

    function paraData(v, fim) {
        if (!v) return null;
        if (v && typeof v.toDate === 'function') return v.toDate();
        const s = String(v).trim();
        const m = s.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
        if (!m) return null;

        const d = m[3]
            ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))
            : (fim ? new Date(Date.UTC(+m[1], +m[2], 0))
                   : new Date(Date.UTC(+m[1], +m[2] - 1, 1)));
        return isNaN(d) ? null : d;
    }

    function somaDias(d, n) {
        const x = new Date(d.getTime());
        x.setUTCDate(x.getUTCDate() + n);
        return x;
    }

    function somaAnos(d, n) {
        const x = new Date(d.getTime());
        x.setUTCFullYear(x.getUTCFullYear() + n);
        return x;
    }

    function iso(d) {
        return d ? d.toISOString().slice(0, 10) : '';
    }

    function fmtDataBR(d) {
        return d ? window.CGT.fmtData(iso(d)) : '—';
    }

    function diasAte(d) {
        if (!d) return null;
        return Math.round((d.getTime() - Date.now()) / 86400000);
    }

    function resolverVigencia() {
        const termos = estado.dados.termos || [];
        // Só a outorga da rede / adesão da coordenadora (Anexo VIII) define a vigência;
        // termos de associadas (Anexo IX) nunca entram. Em empate, vale o mais antigo.
        const maisAntigo = lista => lista.slice().sort(
            (a, b) => (paraData(a.data_assinatura) || Infinity) - (paraData(b.data_assinatura) || Infinity))[0];
        const outorga = maisAntigo(termos.filter(t => t.tipo === 'outorga_comite_gestor' || t.tipo === 'outorga_rede'));
        if (outorga) {
            const ini = paraData(outorga.vigencia_inicio) || paraData(outorga.data_assinatura);
            const fim = paraData(outorga.vigencia_fim, true);
            if (ini) return { inicio: ini, fim: fim, origem: 'termos.data_assinatura' };
        }
        const rede = estado.rede;
        if (rede && rede.vigencia && paraData(rede.vigencia.inicio)) {
            return {
                inicio: paraData(rede.vigencia.inicio),
                fim: paraData(rede.vigencia.fim, true),
                origem: 'redes.vigencia',
            };
        }
        const painel = (estado.dados.painel || [])[0];
        if (painel && paraData(painel.periodo_inicio)) {
            return {
                inicio: paraData(painel.periodo_inicio),
                fim: paraData(painel.periodo_fim, true),
                origem: 'painel.periodo_inicio',
            };
        }
        return null;
    }

    function fimDoAno(n) {
        const v = estado.vigencia;
        return v && v.inicio ? somaDias(somaAnos(v.inicio, n), -1) : null;
    }

    function semPrazo(motivo) {
        return { prazo: null, motivo: motivo };
    }

    function marcoDe(pecaId, rotulo) {
        const tipo = MARCO_DA_PECA[pecaId + '|' + (rotulo || '')] || MARCO_DA_PECA[pecaId + '|'];
        if (!tipo) return null;
        return (estado.dados.marcos_governanca || []).find(m =>
            String(m.tipo_marco || '').toUpperCase() === tipo) || null;
    }

    function periodosDaPeca(peca) {
        return periodosCalculados(peca).map(per => {
            const m = marcoDe(peca.id, peca.id === 'avaliacao_final' || peca.id === 'ata_inicial' ? '' : per.rotulo);
            if (!m) return per;
            const prazo = paraData(m.data_limite_capes);
            if (!prazo) return per;
            return Object.assign({}, per, {
                prazo,
                ano: per.ano || prazo.getUTCFullYear(),
                motivo: null,
                marco: m,
            });
        });
    }

    const ROTULO_PERIODO = {
        'ano 1': tr('ano 1'),
        'ano 2': tr('ano 2'),
        'ano 3': tr('ano 3'),
        'fim da vigência': tr('fim da vigência'),
        'contínuo': tr('contínuo'),
        'por projeto': tr('por projeto'),
        'por instrumento': tr('por instrumento'),
    };

    function rotuloPeriodo(r) {
        if (!r) return '';
        if (ROTULO_PERIODO[r]) return ROTULO_PERIODO[r];
        const m = /^(.*) · ano (\d+)$/.exec(r);
        if (m) return tr('%{nome} · ano %{n}', { nome: m[1], n: m[2] });
        return r;
    }

    function periodosCalculados(peca) {
        const v = estado.vigencia;
        const semVigencia = tr('sem vigência da rede — preencha `termos` (outorga da rede) ou `redes.vigencia`');

        switch (peca.id) {
            case 'ata_inicial': {
                const p = prazoDoInicio();
                return [{ rotulo: '', ano: null,
                          prazo: p.limite || null,
                          motivo: p.limite ? null : tr('sem Termo de Outorga registrado') }];
            }

            case 'relatorio_anual':
                if (!v) return [Object.assign({ rotulo: 'ano 1', ano: null }, semPrazo(semVigencia)),
                                Object.assign({ rotulo: 'ano 3', ano: null }, semPrazo(semVigencia))];
                return [1, 3].map(n => ({
                    rotulo: `ano ${n}`,
                    ano: fimDoAno(n) ? fimDoAno(n).getUTCFullYear() : null,
                    prazo: fimDoAno(n),
                    motivo: null,
                }));

            case 'avaliacao_intermediaria':
                if (!v) return [Object.assign({ rotulo: 'ano 2', ano: null }, semPrazo(semVigencia))];
                return [{
                    rotulo: 'ano 2',
                    ano: fimDoAno(2) ? fimDoAno(2).getUTCFullYear() : null,
                    prazo: fimDoAno(2),
                    motivo: null,
                }];

            case 'avaliacao_final':
                if (!v || !v.fim) {
                    return [Object.assign({ rotulo: 'fim da vigência', ano: null },
                        semPrazo(v ? tr('sem `vigencia_fim` no termo da rede') : semVigencia))];
                }
                return [{
                    rotulo: 'fim da vigência',
                    ano: v.fim.getUTCFullYear(),
                    prazo: somaDias(v.fim, 90),
                    motivo: null,
                }];

            case 'indicadores_evolucao':

                return [{ rotulo: 'contínuo', ano: null, prazo: null,
                          motivo: tr('entrega contínua — sem data-limite') }];

            case 'relatorio_tecnico_parcial':
            case 'relatorio_tecnico_final': {
                const projetos = estado.dados.projetos || [];
                if (!projetos.length) {
                    return [Object.assign({ rotulo: 'por projeto', ano: null, vazio: true },
                        semPrazo(tr('nenhum projeto cadastrado em `projetos`')))];
                }
                return projetos.map(p => {
                    const fim = paraData(p.data_fim, true);
                    const ehFinal = peca.id === 'relatorio_tecnico_final';
                    return {
                        rotulo: p.nome || p.id,
                        ano: fim ? fim.getUTCFullYear() : null,
                        escopo: 'projeto',
                        vinculo_id: p.id,
                        prazo: ehFinal && fim ? somaDias(fim, 30) : null,
                        motivo: ehFinal
                            ? (fim ? null : tr('sem `projetos.data_fim`'))
                            : tr('data-limite fixada na documentação de concessão'),
                    };
                });
            }

            case 'prestacao_contas_anual': {
                const repasses = estado.dados.repasses || [];
                if (!repasses.length) {
                    return [Object.assign({ rotulo: 'por instrumento', ano: null, vazio: true },
                        semPrazo(tr('nenhum instrumento em `repasses`')))];
                }
                const linhas = [];
                repasses.forEach(r => {
                    const ini = paraData(r.vigencia && r.vigencia.inicio);
                    const fim = paraData(r.vigencia && r.vigencia.fim, true);
                    const nome = r.numero_auxpe || r.numero_processo || r.id;
                    if (!ini || !fim) {
                        linhas.push(Object.assign(
                            { rotulo: nome, ano: null, escopo: 'repasse', vinculo_id: r.id },
                            semPrazo(tr('sem `repasses.vigencia`'))));
                        return;
                    }

                    for (let n = 1; somaAnos(ini, n - 1) < fim && n <= 10; n++) {
                        const fimAno = somaDias(somaAnos(ini, n), -1);
                        linhas.push({
                            rotulo: `${nome} · ano ${n}`,
                            ano: fimAno.getUTCFullYear(),
                            escopo: 'repasse',
                            vinculo_id: r.id,
                            prazo: somaDias(fimAno, 60),
                            motivo: null,
                        });
                    }
                });
                return linhas;
            }

            case 'prestacao_contas_final': {
                const repasses = estado.dados.repasses || [];
                if (!repasses.length) {
                    return [Object.assign({ rotulo: 'por instrumento', ano: null, vazio: true },
                        semPrazo(tr('nenhum instrumento em `repasses`')))];
                }
                return repasses.map(r => {
                    const fim = paraData(r.vigencia && r.vigencia.fim, true);
                    return {
                        rotulo: r.numero_auxpe || r.numero_processo || r.id,
                        ano: fim ? fim.getUTCFullYear() : null,
                        escopo: 'repasse',
                        vinculo_id: r.id,
                        prazo: fim ? somaDias(fim, 60) : null,
                        motivo: fim ? null : tr('sem `repasses.vigencia.fim`'),
                    };
                });
            }

            default:
                return [{ rotulo: '—', ano: null, prazo: null, motivo: null }];
        }
    }

    function temConteudo(v) {
        if (v === null || v === undefined || v === '') return false;
        if (Array.isArray(v)) return v.length > 0;
        if (typeof v === 'object') {
            if (typeof v.toDate === 'function') return true;
            return Object.keys(v).length > 0;
        }
        return true;
    }

    function preenchido(doc, caminho) {
        const partes = String(caminho).split('.');

        function desce(valor, i) {
            if (i >= partes.length) return temConteudo(valor);
            if (valor === null || valor === undefined) return false;
            let chave = partes[i];
            const lista = chave.endsWith('[]');
            if (lista) chave = chave.slice(0, -2);
            const proximo = valor[chave];
            if (lista) {
                if (!Array.isArray(proximo) || !proximo.length) return false;
                if (i === partes.length - 1) return proximo.some(temConteudo);
                return proximo.some(item => desce(item, i + 1));
            }
            return desce(proximo, i + 1);
        }

        return desce(doc, 0);
    }

    const memoCampo = new Map();
    function campoAtendido(colecao, campo) {
        const chave = colecao + '.' + campo;
        if (memoCampo.has(chave)) return memoCampo.get(chave);
        const docs = estado.dados[colecao] || [];
        const r = docs.some(d => preenchido(d, campo));
        memoCampo.set(chave, r);
        return r;
    }

    function avaliarPeca(peca) {
        const vistos = new Set();
        const porColecao = new Map();
        const porSecao = new Map();
        let exigidos = 0;
        let atendidos = 0;

        peca.secoes.forEach(sec => {
            sec.campos.forEach(campo => {
                const chave = sec.colecao + '.' + campo;
                if (vistos.has(chave)) return;
                vistos.add(chave);
                exigidos++;
                const ok = campoAtendido(sec.colecao, campo);
                if (ok) atendidos++;
                if (!porSecao.has(sec.secao)) porSecao.set(sec.secao, { total: 0, ok: 0, falta: new Map() });
                const ps = porSecao.get(sec.secao);
                ps.total++;
                if (ok) ps.ok++;
                else ps.falta.set(sec.colecao, (ps.falta.get(sec.colecao) || 0) + 1);
                if (!porColecao.has(sec.colecao)) {
                    porColecao.set(sec.colecao, { total: 0, ok: 0, faltando: [] });
                }
                const c = porColecao.get(sec.colecao);
                c.total++;
                if (ok) c.ok++;
                else c.faltando.push(campo);
            });
        });

        return {
            exigidos,
            atendidos,
            pct: exigidos ? Math.round((atendidos / exigidos) * 100) : 0,
            porColecao,
            porSecao,
        };
    }

    function ataInicialEnviada() {
        return (estado.dados.reunioes || []).find(r => r && r.primeira_reuniao && (r.data_envio_capes || r.arquivo_id)) || null;
    }

    function entregue(linha) {
        const st = s => STATUS_ENTREGUE.indexOf(String(s || '').toLowerCase()) >= 0;
        if (linha.peca.id === 'ata_inicial' && ataInicialEnviada()) return true;
        if (linha.entrega && st(linha.entrega.status)) return true;
        return !!(linha.marco && st(linha.marco.status_entrega));
    }

    function situacaoDe(linha) {
        const dias = diasAte(linha.prazo);
        if (entregue(linha)) return { chave: 'entregue', label: tr('Entregue'), classe: 'ok' };
        if (linha.peca.id === 'indicadores_evolucao') {
            return { chave: 'sem_prazo', label: tr('Em preenchimento'), classe: 'neutro' };
        }
        if (dias === null) {
            return { chave: 'sem_prazo', label: linha.peca.nivel === 'rede' ? tr('Sem data') : tr('Sem prazo'), classe: 'neutro' };
        }
        if (dias < 0) return { chave: 'vencida', label: tr('Vencido há %{d}', { d: dias2(-dias) }), classe: 'aviso' };
        if (dias <= 60) return { chave: 'proxima', label: dias === 0 ? tr('Vence hoje') : tr('Vence em %{d}', { d: dias2(dias) }), classe: 'aviso' };
        return { chave: 'futura', label: tr('No prazo'), classe: 'neutro' };
    }

    function dias2(n) { return n === 1 ? tr('1 dia') : tr('%{n} dias', { n }); }

    function entregaDa(peca, per) {
        const tipoApi = TIPO_API[peca.id];
        const multiplos = peca.id === 'relatorio_anual' || peca.id === 'prestacao_contas_anual';
        const candidatas = (estado.dados.relatorios || []).filter(e => {
            const t = String(e.tipo || e.tipo_relatorio || '');
            if (t !== peca.id && (!tipoApi || t.toUpperCase() !== tipoApi)) return false;
            if (per.vinculo_id && e.vinculo_id && e.vinculo_id !== per.vinculo_id) return false;
            if (per.ano != null && e.ano_referencia != null) return Number(e.ano_referencia) === per.ano;
            return !multiplos;
        });
        // a entrega registrada (enviada) vence o rascunho pendente
        return candidatas.find(e => STATUS_ENTREGUE.indexOf(String(e.status || '').toLowerCase()) >= 0)
            || candidatas[0] || null;
    }

    function montarLinhas() {
        const linhas = [];

        CATALOGO.forEach(peca => {
            const aval = avaliarPeca(peca);
            periodosDaPeca(peca).forEach(per => {

                const entrega = entregaDa(peca, per);
                const linha = Object.assign({}, per, { peca, aval, entrega });
                linha.situacao = situacaoDe(linha);
                linhas.push(linha);
            });
        });

        linhas.sort((a, b) => {
            const pa = a.prazo ? a.prazo.getTime() : Infinity;
            const pb = b.prazo ? b.prazo.getTime() : Infinity;
            return pa - pb;
        });
        linhas.forEach((l, i) => { l._i = i; });
        estado.linhas = linhas;
    }

    function passaFiltro(l) {
        const f = estado.filtros;
        if (f.nivel && l.peca.nivel !== f.nivel) return false;
        if (f.situacao && l.situacao.chave !== f.situacao) return false;
        return true;
    }

    const DIAS_PARA_INICIAR = 60;

    function prazoDoInicio() {
        const termo = (estado.dados.termos || [])
            .filter(t => (t.tipo === 'outorga_comite_gestor' || t.tipo === 'outorga_rede') && paraData(t.data_assinatura))
            .sort((a, b) => paraData(a.data_assinatura) - paraData(b.data_assinatura))[0];

        if (!termo) return { estado: 'sem_termo' };

        const assinatura = paraData(termo.data_assinatura);
        const limite = new Date(assinatura.getTime() + DIAS_PARA_INICIAR * 86400000);

        const ata = (estado.dados.reunioes || []).find(r =>
            r && (r.primeira_reuniao || !r.instancia || r.instancia === 'comite_gestor'));
        const envio = ata ? paraData(ata.data_envio_capes || ata.data) : null;

        if (envio) return { estado: 'comprovado', assinatura, limite, envio, dentro: envio <= limite };
        if (ata)   return { estado: 'ata_sem_envio', assinatura, limite, dias: diasAte(limite) };
        return { estado: 'sem_ata', assinatura, limite, dias: diasAte(limite) };
    }

    const DOCS_ORDEM_MODAL = ['escopo', 'vinculo_id', 'tipo', 'etapa', 'obrigatorio_para', 'prazo', 'data_envio', 'status', 'ies', 'arquivo'];

    function abrirModalDocumento(doc, cadastro) {
        const overlay = document.getElementById('rl-modal-docs');
        const corpo = document.getElementById('rl-modal-docs-corpo');
        const tit = document.getElementById('rl-modal-docs-titulo');
        if (!overlay || !corpo) return;

        tit.textContent = doc ? tr('Editar Documento Comprobatório') : tr('Cadastrar Documento Comprobatório');
        corpo.innerHTML = '';

        const campos = cadastro.campos ? [...cadastro.campos].sort((a, b) => {
            const ia = DOCS_ORDEM_MODAL.indexOf(a.nome);
            const ib = DOCS_ORDEM_MODAL.indexOf(b.nome);
            if (ia === -1 && ib === -1) return 0;
            if (ia === -1) return 1;
            if (ib === -1) return -1;
            return ia - ib;
        }) : [];

        window.CGT_FORM.render(corpo, {
            colecao: cadastro.colecao || 'documentos',
            id: doc ? doc.id : undefined,
            valores: doc || undefined,
            titulo: doc ? tr('Editar documento') : tr('Salvar Documento'),
            campos,
            principais: cadastro.principais,
            fixos: cadastro.fixos,
            aberto: true,
            aoSalvar: async () => {
                fecharModalDocumento();
                await carregarTudo();
                render();
            },
            aoCancelar: () => fecharModalDocumento(),
        });

        const btnSalvar = corpo.querySelector('.mb-btn-primario[type="submit"]');
        if (btnSalvar) btnSalvar.textContent = doc ? tr('Salvar alterações') : tr('Salvar Documento');

        overlay.classList.add('active');
        overlay.removeAttribute('hidden');
        document.body.style.overflow = 'hidden';

        const primeiro = corpo.querySelector('input, select, textarea');
        if (primeiro) setTimeout(() => primeiro.focus({ preventScroll: true }), 60);
    }

    function fecharModalDocumento() {
        const overlay = document.getElementById('rl-modal-docs');
        if (!overlay) return;
        overlay.classList.remove('active');
        document.body.style.overflow = '';

        setTimeout(() => {
            const corpo = document.getElementById('rl-modal-docs-corpo');
            if (corpo) corpo.innerHTML = '';
        }, 220);
    }

    function renderDocumentosComprobatorios() {
        const host = document.getElementById('rl-documentos-conteudo');
        if (!host) return;

        const docs = estado.dados.documentos || [];

        const elContador = document.getElementById('rl-docs-contador');
        if (elContador) {
            elContador.textContent = docs.length === 1 ? tr('1 registro') : tr('%{n} registros', { n: docs.length });
        }

        if (window.CGT_TABELA && typeof window.CGT_TABELA.render === 'function') {
            window.CGT_TABELA.render(host, {
                colecao: 'documentos',
                titulo: tr('Documentos comprobatórios'),
                vazioDica: tr('um comprovante por entrega, com o prazo dela'),
                abrirModal: abrirModalDocumento,
                colunas: [
                    { campo: 'tipo', label: tr('Tipo'), tipo: 'badge' },
                    { campo: 'escopo', label: tr('Escopo'), tipo: 'badge' },
                    { campo: 'etapa', label: tr('Etapa'), tipo: 'badge' },
                    { campo: 'obrigatorio_para', label: tr('Obrigatório para') },
                    { campo: 'prazo', label: tr('Prazo'), tipo: 'data' },
                    { campo: 'data_envio', label: tr('Envio'), tipo: 'data' },
                    { campo: 'status', label: tr('Status'), tipo: 'badge' },
                    { campo: 'arquivo', label: tr('Arquivo'), tipo: 'link' },
                ],
                docs,
                sessao: estado.sessao,
                aoSalvar: async () => {
                    await carregarTudo();
                    render();
                },
            });

            const btnGerado = host.querySelector('[data-cadastro]');
            const slot = document.getElementById('rl-docs-btn-slot');
            if (slot && btnGerado) {

                if (!slot.querySelector('.rl-btn-cad-docs')) {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'rl-btn-cad-docs';
                    btn.setAttribute('aria-haspopup', 'dialog');
                    btn.innerHTML = '<i class="fi fi-rr-plus" aria-hidden="true"></i> ' + esc(tr('Cadastrar'));
                    btn.addEventListener('click', () => btnGerado.click());
                    slot.appendChild(btn);
                }
            }
        } else {
            const docs = estado.dados.documentos || [];
            if (!docs.length) {
                host.innerHTML = '<p class="cgt-sem-registro cgt-sem-registro--pad">'
                    + '<i class="fi fi-rr-folder" aria-hidden="true"></i> ' + esc(tr('Nenhum documento comprobatório anexado ainda.')) + '</p>';
                return;
            }
            const rotuloDe = (v) => (window.CGT_TABELA && window.CGT_TABELA.rotulo ? window.CGT_TABELA.rotulo(v) : (v || '—'));
            const linhas = docs.map(d => {
                const link = d.arquivo ? '<a class="tb-btn tb-btn-link" href="/uploads/' + esc(d.arquivo) + '" target="_blank" rel="noopener"><i class="fi fi-rr-file-pdf" aria-hidden="true"></i> ' + esc(tr('Ver')) + '</a>' : '—';
                return '<tr>'
                    + '<td><strong>' + esc(rotuloDe(d.tipo)) + '</strong></td>'
                    + '<td>' + esc(rotuloDe(d.escopo || '—')) + '</td>'
                    + '<td>' + esc(rotuloDe(d.etapa || '—')) + '</td>'
                    + '<td>' + esc(d.obrigatorio_para || '—') + '</td>'
                    + '<td>' + (d.prazo ? esc(fmtDataBR(paraData(d.prazo))) : '—') + '</td>'
                    + '<td>' + (d.data_envio ? esc(fmtDataBR(paraData(d.data_envio))) : '—') + '</td>'
                    + '<td><span class="tb-badge tb-ok">' + esc(rotuloDe(d.status || 'entregue')) + '</span></td>'
                    + '<td>' + link + '</td>'
                    + '</tr>';
            }).join('');
            host.innerHTML = '<div class="tb-wrap"><table class="tb-tabela border-collapse-full">'
                + '<thead><tr><th>' + esc(tr('Tipo')) + '</th><th>' + esc(tr('Escopo')) + '</th><th>' + esc(tr('Etapa')) + '</th><th>' + esc(tr('Obrigatório para')) + '</th><th>' + esc(tr('Prazo')) + '</th><th>' + esc(tr('Envio')) + '</th><th>' + esc(tr('Status')) + '</th><th>' + esc(tr('Arquivo')) + '</th></tr></thead>'
                + '<tbody>' + linhas + '</tbody></table></div>';
        }
    }

    function dot(classe) {
        const c = classe === 'ok' ? 'ok' : (classe === 'aviso' ? 'aviso' : 'neutro');
        return '<span class="gv-dot gv-dot--' + c + '" aria-hidden="true"></span>';
    }

    function urlArquivo(id) {
        if (!id) return '';
        const s = String(id);
        return /^(https?:)?\//.test(s) ? s : '/api/files/' + encodeURIComponent(s);
    }

    function envioDe(l) {
        const e = l.entrega && STATUS_ENTREGUE.indexOf(String(l.entrega.status || '').toLowerCase()) >= 0 ? l.entrega : null;
        const m = l.marco && STATUS_ENTREGUE.indexOf(String(l.marco.status_entrega || '').toLowerCase()) >= 0 ? l.marco : null;
        if (l.peca.id === 'ata_inicial' && !e) {
            const r = ataInicialEnviada();
            return r ? { data: paraData(r.data_envio_capes || r.data), protocolo: null, arquivo: r.arquivo_id || null } : null;
        }
        if (!e && !m) return null;
        const data = paraData((e && (e.data_envio || e.data_envio_capes)) || (m && m.data_entrega_efetiva));
        const arquivo = (e && e.arquivo_id) || (m && m.arquivo_comprobatorio_id) || null;
        return { data, protocolo: e && e.protocolo_sei, arquivo };
    }

    function podeRegistrar(l) {
        return !!TIPO_API[l.peca.id] && l.situacao.chave !== 'entregue';
    }

    function nomeLinha(l) {
        if (l.peca.id === 'ata_inicial') return tr('60 dias após a outorga');
        const partes = [];
        if (l.rotulo) partes.push(rotuloPeriodo(l.rotulo));
        if (l.ano && l.peca.nivel === 'rede' && l.peca.id === 'relatorio_anual') partes.push(l.ano);
        if (l.peca.id === 'avaliacao_intermediaria') partes.push(tr('decide a continuidade (27.6)'));
        if (l.peca.id === 'avaliacao_final' && !l.prazo) partes.push(tr('90 dias após o fim da vigência'));
        if (l.peca.id === 'indicadores_evolucao') return tr('Anexo III · contínuo');
        return partes.join(' · ');
    }

    function rotuloCurto(l) {
        const t = {
            ata_inicial: tr('Ata inicial do Comitê'),
            relatorio_anual: tr('Relatório anual · %{p}', { p: rotuloPeriodo(l.rotulo || '') }),
            avaliacao_intermediaria: tr('Avaliação intermediária'),
            avaliacao_final: tr('Avaliação final'),
        }[l.peca.id];
        return t || l.peca.titulo;
    }

    // 1. Calendário ──────────────────────────────────────────────────────
    function renderCalendario() {
        const host = document.getElementById('rl-calendario');
        if (!host) return;
        const v = estado.vigencia;
        const ids = ['ata_inicial', 'relatorio_anual', 'avaliacao_intermediaria', 'avaliacao_final'];
        const pontos = estado.linhas.filter(l => ids.indexOf(l.peca.id) >= 0);
        if (!v || !v.inicio) {
            host.innerHTML = '<div class="gv-head"><div><h2 class="gv-tit" id="rl-cal-tit">' + esc(tr('Calendário de entregas à CAPES')) + '</h2>'
                + '<p class="gv-sub">' + esc(tr('Os prazos contam da assinatura do Termo de Outorga, que ainda não foi registrado.')) + '</p></div>'
                + '<a class="gv-btn" href="../estrutura/?aba=3">' + esc(tr('Cadastrar Termo de Outorga')) + '</a></div>';
            return;
        }
        const ini = v.inicio.getTime();
        const datas = pontos.filter(l => l.prazo).map(l => l.prazo.getTime());
        const fim = Math.max.apply(null, datas.concat([Date.now()])) + 120 * 86400000;
        const sem = pontos.some(l => !l.prazo);
        const escala = sem ? 88 : 96;
        const pos = t => Math.max(0, Math.min(escala, (t - ini) / (fim - ini) * escala));
        const ordenados = pontos.slice().sort((a, b) =>
            (a.prazo ? a.prazo.getTime() : Infinity) - (b.prazo ? b.prazo.getTime() : Infinity));
        let ultimo = -100;
        const hojePos = pos(Date.now());
        const marcos = ordenados.map((l, i) => {
            const p = l.prazo ? pos(l.prazo.getTime()) : 97;
            const prox = ordenados[i + 1];
            const pProx = prox ? (prox.prazo ? pos(prox.prazo.getTime()) : 97) : 999;
            const acima = ((pProx - p) < 13 || p < 8) && (p - ultimo) >= 13 && Math.abs(p - hojePos) >= 12;
            if (!acima) ultimo = p;
            const ent = l.situacao.chave === 'entregue';
            const env = envioDe(l);
            const classe = ent ? 'ok' : (l.situacao.chave === 'vencida' ? 'aviso' : 'neutro');
            const quando = ent
                ? (env && env.data ? tr('Entregue %{data}', { data: fmtDataBR(env.data) }) : tr('Entregue'))
                : (!l.prazo ? tr('90 dias após o fim da vigência')
                    : (l.situacao.chave === 'vencida' ? tr('Venceu %{data}', { data: fmtDataBR(l.prazo) }) : fmtDataBR(l.prazo)));
            return '<li class="rl2-cal-marco' + (acima ? ' rl2-cal-marco--acima' : '') + '" data-style-left="' + p.toFixed(2) + '%">'
                + '<span class="rl2-cal-ponto rl2-cal-ponto--' + classe + '" aria-hidden="true"></span>'
                + '<span class="rl2-cal-txt"><strong>' + esc(rotuloCurto(l)) + '</strong>'
                + '<span class="rl2-cal-quando' + (classe === 'aviso' ? ' rl2-aviso' : '') + '">' + esc(quando) + '</span></span>'
                + '</li>';
        }).join('');
        const hoje = pos(Date.now());
        host.innerHTML = ''
            + '<div class="gv-head">'
              + '<div><h2 class="gv-tit" id="rl-cal-tit">' + esc(tr('Calendário de entregas à CAPES')) + '</h2>'
              + '<p class="gv-sub">' + esc(tr('Contado a partir do Termo de Outorga, assinado em %{data} · Edital 13/2025, item 27.3', { data: fmtDataBR(v.inicio) })) + '</p></div>'
              + '<div class="rl2-legenda" aria-hidden="true"><span>' + dot('ok') + esc(tr('Entregue')) + '</span><span>' + dot('aviso') + esc(tr('Vencido')) + '</span><span>' + dot('neutro') + esc(tr('A vencer')) + '</span></div>'
            + '</div>'
            + '<div class="rl2-cal">'
              + '<div class="rl2-cal-trilho" data-style-right="' + (100 - escala) + '%"></div>'
              + '<div class="rl2-cal-feito" data-style-w="' + hoje.toFixed(2) + '%"></div>'
              + (sem ? '<div class="rl2-cal-aberto" data-style-left="' + escala + '%"></div>' : '')
              + '<div class="rl2-cal-hoje" data-style-left="' + hoje.toFixed(2) + '%"><span>' + esc(tr('Hoje · %{data}', { data: fmtDataBR(new Date()) })) + '</span></div>'
              + '<div class="rl2-cal-inicio">' + esc(tr('Início')) + '<br><strong>' + esc(fmtDataBR(v.inicio).slice(3)) + '</strong></div>'
              + '<ol class="rl2-cal-lista">' + marcos + '</ol>'
            + '</div>'
            + '<p class="rl2-nota">' + tr('Além das datas: o <strong>Formulário de indicadores de evolução</strong> (Anexo III) é contínuo, sem data-limite.') + '</p>';
    }

    // 2. A peça que pede atenção agora ───────────────────────────────────
    function linhaEmFoco() {
        const abertas = estado.linhas.filter(l => l.peca.nivel === 'rede' && l.peca.id !== 'ata_inicial'
            && l.situacao.chave !== 'entregue' && l.prazo);
        return abertas.find(l => l.situacao.chave === 'vencida')
            || abertas.find(l => l.situacao.chave === 'proxima')
            || null;
    }

    function ondePreencher(sec) {
        let pior = null;
        sec.falta.forEach((n, colecao) => { if (MODULO[colecao] && (!pior || n > pior.n)) pior = { colecao, n }; });
        if (!pior) return null;
        const href = MODULO[pior.colecao];
        return { href, rotulo: ROTULO_MODULO[href] || tituloDaColecao(pior.colecao) };
    }

    function secoesHTML(l) {
        const linhas = [];
        l.aval.porSecao.forEach((sec, nome) => {
            const pct = sec.total ? Math.round(sec.ok / sec.total * 100) : 0;
            const onde = sec.ok < sec.total ? ondePreencher(sec) : null;
            linhas.push('<li class="rl2-sec' + (sec.ok ? '' : ' rl2-sec--vazia') + '">'
                + '<span class="rl2-sec-nome">' + esc(nome) + '</span>'
                + '<span class="gv-barra" role="img" aria-label="' + esc(tr('%{ok} de %{total} campos', { ok: sec.ok, total: sec.total })) + '"><span data-style-w="' + pct + '%"></span></span>'
                + '<span class="rl2-sec-n">' + sec.ok + '/' + sec.total + '</span>'
                + (onde ? '<a class="rl2-sec-link" href="' + esc(onde.href) + '">' + esc(onde.rotulo) + ' <span aria-hidden="true">→</span></a>'
                        : '<span class="rl2-sec-link rl2-mut">' + (sec.ok === sec.total ? esc(tr('completo')) : '') + '</span>')
                + '</li>');
        });
        return '<ol class="rl2-secoes">' + linhas.join('') + '</ol>';
    }

    function renderAgora() {
        const host = document.getElementById('rl-agora');
        if (!host) return;
        const l = linhaEmFoco();
        if (!l) { host.hidden = true; host.innerHTML = ''; return; }
        host.hidden = false;
        const d = diasAte(l.prazo);
        const venc = d < 0;
        const titulo = l.peca.titulo + (l.rotulo && l.peca.id === 'relatorio_anual' ? ' · ' + rotuloPeriodo(l.rotulo) : '');
        const linhaSit = venc
            ? tr('Vencido há %{d} · prazo era %{data}', { d: dias2(-d), data: fmtDataBR(l.prazo) })
            : (d === 0 ? tr('Vence hoje') : tr('Vence em %{d} · %{data}', { d: dias2(d), data: fmtDataBR(l.prazo) }));
        host.innerHTML = ''
            + '<div class="gv-head">'
              + '<div>'
                + '<p class="rl2-sit">' + dot('aviso') + esc(linhaSit) + '</p>'
                + '<h2 class="gv-tit rl2-tit-grande" id="rl-ag-tit">' + esc(titulo) + '</h2>'
                + '<p class="gv-sub">' + esc(l.peca.base) + (l.peca.efeito ? ' · ' + esc(l.peca.efeito) : '') + '</p>'
              + '</div>'
              + '<div class="rl2-acoes">'
                + '<button type="button" class="gv-btn" data-previa="' + l._i + '">' + esc(tr('Prévia do relatório')) + '</button>'
                + '<button type="button" class="gv-btn" data-baixar="xlsx" data-i="' + l._i + '">' + esc(tr('Baixar dados (.xlsx)')) + '</button>'
                + (podeRegistrar(l) ? '<button type="button" class="gv-btn gv-btn--primario" data-registrar="' + l._i + '">' + esc(tr('Registrar envio à CAPES')) + '</button>' : '')
              + '</div>'
            + '</div>'
            + '<div class="rl2-agora">'
              + '<div class="rl2-pront">'
                + '<span class="rl2-lbl">' + esc(tr('Prontidão dos dados')) + '</span>'
                + '<span class="rl2-pront-n">' + l.aval.pct + '%</span>'
                + '<span class="gv-barra"><span data-style-w="' + l.aval.pct + '%"></span></span>'
                + '<p class="rl2-nota">' + esc(tr('%{ok} de %{total} campos que o relatório pede já estão na base. A prontidão não impede o envio: as seções vazias podem seguir com justificativa.', {
                    ok: l.aval.atendidos, total: l.aval.exigidos,
                })) + '</p>'
              + '</div>'
              + '<div>'
                + '<div class="rl2-sec-cab"><span class="rl2-lbl">' + esc(tr('Por seção do relatório')) + '</span><span class="rl2-mut">' + esc(tr('campos preenchidos')) + '</span></div>'
                + secoesHTML(l)
              + '</div>'
            + '</div>';
    }

    // 3. Exigência de metas da Avaliação Intermediária ───────────────────
    function renderMetas() {
        const host = document.getElementById('rl-metas');
        if (!host) return;
        const aval = estado.linhas.find(l => l.peca.id === 'avaliacao_intermediaria');
        if (!aval || aval.situacao.chave === 'entregue') { host.hidden = true; return; }
        // As metas vivem nos indicadores de cada ação (indicadores_metas/indicadores);
        // a conta é a mesma da tela do Plano de Ação.
        const mBackend = estado.metas;
        const m = (mBackend && typeof mBackend.metas_estipuladas === 'number')
            ? mBackend
            : (window.CGT.metasDoPlano ? window.CGT.metasDoPlano(estado.dados.planos || [], 'ano_2') : mBackend);
        const acoes = (estado.dados.planos || []).filter(p => p.tipo !== 'plano_estrategico').length;
        let classe = 'aviso';
        let texto;
        if (!m || !Number(m.metas_estipuladas)) {
            texto = acoes
                ? tr('Nenhuma das %{n} ações do Plano de Ação tem meta numérica cadastrada, então ainda não há o que medir.', { n: acoes })
                : tr('O Plano de Ação ainda não tem ações com meta numérica.');
        } else {
            const pct = Math.round(Number(m.percentual_global) || 0);
            classe = pct >= 80 ? 'ok' : 'aviso';
            texto = tr('%{c} de %{t} metas do 2º ano cumpridas até agora (%{pct}%).', {
                c: m.metas_cumpridas, t: m.metas_estipuladas, pct,
            }) + (pct >= 80 ? '' : tr(' Abaixo de 80%, o envio exige justificativa.'));
        }
        const porTema = (mBackend && Array.isArray(mBackend.por_tema)) ? mBackend.por_tema : [];
        const alertaAno2 = (mBackend && mBackend.alerta_preventivo_ano_2) ? mBackend.alerta_preventivo_ano_2 : '';
        const temasHtml = porTema.length
            ? '<div class="gv-pills mt-2">'
                + porTema.map(pt => '<span class="gv-pill"><span class="gv-dot ' + (pt.atende_80_porcento ? 'gv-dot--ok' : 'gv-dot--aviso') + '" aria-hidden="true"></span>'
                  + '<span>' + esc(pt.tema_nome) + ': <strong>' + Math.round(Number(pt.percentual || 0)) + '%</strong> (' + esc(String(pt.metas_cumpridas || 0)) + '/' + esc(String(pt.metas_estipuladas || 0)) + ')</span></span>').join('')
              + '</div>'
            : '';
        host.hidden = false;
        host.innerHTML = dot(classe)
            + '<div class="rl2-faixa-txt"><h2 class="gv-tit" id="rl-mt-tit">' + esc(tr('A Avaliação Intermediária exige 80% das metas cumpridas')) + '</h2>'
            + '<p class="gv-sub">' + esc(texto) + ' ' + esc(tr('Edital 13/2025, item 27.6.')) + '</p>'
            + (alertaAno2 ? '<p class="gv-sub">' + esc(alertaAno2) + '</p>' : '')
            + temasHtml + '</div>'
            + '<a class="gv-btn" href="../plano-acao/">' + esc(!m || !Number(m.metas_estipuladas) ? tr('Cadastrar metas no Plano de Ação') : (classe === 'ok' ? tr('Ver metas') : tr('Atualizar situação no Plano de Ação'))) + '</a>';
    }

    // 4. Tabela ───────────────────────────────────────────────────────────
    function chaveDaLinha(l) {
        return l.peca.id + '|' + l.rotulo;
    }

    function linhaHTML(l) {
        const i = l._i;
        const k = esc(chaveDaLinha(l));
        const aberta = estado.expandida === chaveDaLinha(l);
        const env = envioDe(l);
        const semNada = l.vazio || (!l.prazo && l.motivo && l.peca.nivel !== 'rede');
        let envio;
        if (env) {
            envio = esc(env.data ? tr('Enviado %{data}', { data: fmtDataBR(env.data) }) : tr('Enviado'))
                + (env.protocolo ? '<span class="rl2-mut">' + esc(tr(' · SEI %{p}', { p: env.protocolo })) + '</span>' : '')
                + (env.arquivo ? ' · <a href="' + esc(urlArquivo(env.arquivo)) + '" target="_blank" rel="noopener">PDF</a>' : '');
        } else if (l.situacao.chave === 'vencida') {
            envio = '<span class="rl2-mut">' + esc(tr('Não registrado')) + '</span>';
        } else {
            envio = '<span class="rl2-mut">—</span>';
        }
        const prazo = l.peca.id === 'indicadores_evolucao' ? esc(tr('Contínuo'))
            : (l.prazo ? fmtDataBR(l.prazo) : '<span class="rl2-mut">—</span>');
        const pront = l.peca.id === 'ata_inicial' && l.situacao.chave === 'entregue'
            ? '<span class="rl2-mut">—</span>'
            : '<div class="rl2-pront-cel"><span class="gv-barra"><span data-style-w="' + l.aval.pct + '%"></span></span><span>' + l.aval.pct + '%</span></div>';
        const ondeSem = semNada ? acaoFaltante(l) : '';

        const menu = '<div class="tb-dropdown-wrap">'
            + '<button type="button" class="tb-dropdown-btn" data-tb-dropdown-trigger aria-haspopup="true" aria-expanded="false" aria-label="' + esc(tr('Ações de %{titulo}', { titulo: l.peca.titulo })) + '">'
              + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
            + '</button>'
            + '<div class="tb-dropdown-menu" role="menu" hidden>'
              + (podeRegistrar(l) ? '<button type="button" class="tb-dropdown-item" data-registrar="' + i + '" role="menuitem"><i class="fi fi-rr-paper-plane" aria-hidden="true"></i> ' + esc(tr('Registrar envio à CAPES')) + '</button>' : '')
              + '<button type="button" class="tb-dropdown-item" data-previa="' + i + '" role="menuitem"><i class="fi fi-rr-eye" aria-hidden="true"></i> ' + esc(tr('Prévia')) + '</button>'
              + '<button type="button" class="tb-dropdown-item" data-baixar="pdf" data-i="' + i + '" role="menuitem"><i class="fi fi-rr-file-pdf" aria-hidden="true"></i> ' + esc(tr('Baixar PDF')) + '</button>'
              + '<button type="button" class="tb-dropdown-item" data-baixar="xlsx" data-i="' + i + '" role="menuitem"><i class="fi fi-rr-file-spreadsheet" aria-hidden="true"></i> ' + esc(tr('Baixar dados (.xlsx)')) + '</button>'
              + '<button type="button" class="tb-dropdown-item" data-baixar="csv" data-i="' + i + '" role="menuitem"><i class="fi fi-rr-file-csv" aria-hidden="true"></i> ' + esc(tr('Checklist de campos (.csv)')) + '</button>'
            + '</div>'
          + '</div>';

        return '<tr class="rl2-linha' + (aberta ? ' rl2-aberta' : '') + '">'
            + '<th scope="row">'
              + '<button type="button" class="rl2-expandir" data-chave="' + k + '" aria-expanded="' + aberta + '">'
                + '<span class="rl2-seta" aria-hidden="true">' + (aberta ? '▾' : '▸') + '</span>'
                + '<span><strong>' + esc(l.peca.titulo) + '</strong>'
                + (nomeLinha(l) ? '<span class="rl2-det">' + esc(nomeLinha(l)) + '</span>' : '') + '</span>'
              + '</button>'
            + '</th>'
            + '<td>' + prazo + '</td>'
            + '<td><span class="rl2-st">' + dot(l.situacao.classe) + esc(l.situacao.label) + '</span></td>'
            + (semNada
                ? '<td colspan="2" class="rl2-falta">' + ondeSem + '</td>'
                : '<td>' + pront + '</td><td class="rl2-envio">' + envio + '</td>')
            + '<td class="rl2-c-acoes">' + menu + '</td>'
          + '</tr>'
          + (aberta ? '<tr class="rl2-detalhe"><td colspan="6">' + detalheHTML(l) + '</td></tr>' : '');
    }

    function acaoFaltante(l) {
        if (l.peca.id.indexOf('relatorio_tecnico') === 0) {
            return tr('Nenhum projeto cadastrado. <a href="../dimensoes/cooperacao/">Cadastrar projeto</a>');
        }
        if (l.peca.id.indexOf('prestacao_contas') === 0) {
            return l.vazio ? tr('Nenhum instrumento de repasse cadastrado. <a href="../orcamento/">Cadastrar repasse</a>')
                : tr('Falta a vigência do instrumento para calcular o prazo. <a href="../orcamento/">Completar repasse</a>');
        }
        return esc(l.motivo || '');
    }

    function detalheHTML(l) {
        return '<div class="rl2-det-cab"><strong>' + esc(l.peca.titulo) + '</strong> · ' + esc(l.peca.base)
            + '<span class="rl2-mut"> · ' + esc(l.peca.quando) + '</span></div>'
            + (l.motivo ? '<p class="rl2-nota">' + esc(l.motivo) + '</p>' : '')
            + secoesHTML(l);
    }

    function render() {
        const corpo = document.getElementById('rl-tabela-body');
        if (!corpo) return;

        if (!estado.carregado) {
            corpo.innerHTML = '<tr><td colspan="6" class="rl-vazio">' + esc(tr('Carregando…')) + '</td></tr>';
            return;
        }
        renderCalendario();
        renderAgora();
        renderMetas();

        const visiveis = estado.linhas.filter(passaFiltro);
        const grupo = (rot, ls) => ls.length
            ? '<tr class="rl2-grupo"><td colspan="6">' + esc(rot) + '</td></tr>' + ls.map(linhaHTML).join('')
            : '';
        const rede = visiveis.filter(l => l.peca.nivel === 'rede');
        const proj = visiveis.filter(l => l.peca.nivel !== 'rede');
        corpo.innerHTML = visiveis.length
            ? grupo(tr('Rede · Edital 13/2025'), rede) + grupo(tr('Projetos e instrumentos de repasse · Portaria 08/2018 e Portaria CAPES nº 37/2026'), proj)
            : '<tr><td colspan="6" class="rl-vazio">' + esc(tr('Nenhuma peça com essa situação.')) + '</td></tr>';

        const sub = document.getElementById('rl-pc-sub');
        if (sub) {
            const n = k => estado.linhas.filter(l => l.situacao.chave === k).length;
            const partes = [estado.linhas.length === 1 ? tr('1 peça') : tr('%{n} peças', { n: estado.linhas.length })];
            if (n('entregue')) partes.push(n('entregue') === 1 ? tr('1 entregue') : tr('%{n} entregues', { n: n('entregue') }));
            if (n('vencida')) partes.push(n('vencida') === 1 ? tr('1 vencida') : tr('%{n} vencidas', { n: n('vencida') }));
            sub.textContent = partes.join(' · ');
        }
        renderDocumentosComprobatorios();
    }

    // Registrar envio ─────────────────────────────────────────────────────
    function sincronizarTrava80Envio(form) {
        if (!form || !form.elements.justificativa_nao_execucao) return;
        const raw = String((form.elements.percentual_metas_cumpridas && form.elements.percentual_metas_cumpridas.value) || '').trim();
        const num = raw === '' ? null : Number(raw.replace(',', '.'));
        const exige = num !== null && !Number.isNaN(num) && num < 80;
        form.elements.justificativa_nao_execucao.required = exige;
    }

    function abrirEnvio(l) {
        const dlg = document.getElementById('rl-modal-envio');
        if (!dlg || !l) return;
        estado.envioAlvo = l;
        const f = document.getElementById('rl-form-envio');
        f.reset();
        f.elements.data_envio.value = iso(new Date());
        if (f.elements.percentual_metas_cumpridas) {
            const pct = (l.enviado && l.enviado.percentual_metas_cumpridas != null)
                ? l.enviado.percentual_metas_cumpridas
                : (typeof l.pct === 'number' ? l.pct : '');
            f.elements.percentual_metas_cumpridas.value = pct !== '' ? String(pct) : '';
            if (!f.elements.percentual_metas_cumpridas._travaLigada) {
                f.elements.percentual_metas_cumpridas._travaLigada = true;
                f.elements.percentual_metas_cumpridas.addEventListener('input', () => sincronizarTrava80Envio(f));
            }
        }
        if (f.elements.justificativa_nao_execucao && l.enviado && l.enviado.justificativa_nao_execucao) {
            f.elements.justificativa_nao_execucao.value = l.enviado.justificativa_nao_execucao;
        }
        if (f.elements.protocolo_sei && l.enviado && l.enviado.protocolo_sei) {
            f.elements.protocolo_sei.value = l.enviado.protocolo_sei;
        }
        sincronizarTrava80Envio(f);
        document.getElementById('rl-envio-sub').textContent = l.peca.titulo
            + (l.rotulo && l.peca.id === 'relatorio_anual' ? ' · ' + rotuloPeriodo(l.rotulo) : '')
            + (l.prazo ? tr(' · prazo %{data}', { data: fmtDataBR(l.prazo) }) : '');
        document.getElementById('rl-envio-erro').hidden = true;
        window.CGT.abrirDialog(dlg);
        f.elements.data_envio.focus();
    }

    function fecharEnvio() {
        window.CGT.fecharDialog(document.getElementById('rl-modal-envio'));
        estado.envioAlvo = null;
    }

    async function salvarEnvio(ev) {
        ev.preventDefault();
        const l = estado.envioAlvo;
        const f = ev.target;
        const erro = document.getElementById('rl-envio-erro');
        const btn = document.getElementById('rl-envio-salvar');
        if (!l) return;
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
        const token = localStorage.getItem('cgt_token');
        const auth = token ? { Authorization: 'Bearer ' + token } : {};
        btn.disabled = true;
        erro.hidden = true;
        try {
            const protocolo = String((f.elements.protocolo_sei && f.elements.protocolo_sei.value) || '').trim();
            if (!protocolo) throw new Error(tr('Informe o número do protocolo SEI.'));
            const pctRaw = String((f.elements.percentual_metas_cumpridas && f.elements.percentual_metas_cumpridas.value) || '').trim();
            const pctVal = pctRaw === '' ? null : Number(pctRaw.replace(',', '.'));
            if (pctVal !== null && (Number.isNaN(pctVal) || pctVal < 0 || pctVal > 100)) {
                throw new Error(tr('Percentual de metas deve estar entre 0 e 100.'));
            }
            const justificativa = String((f.elements.justificativa_nao_execucao && f.elements.justificativa_nao_execucao.value) || '').trim();
            if (pctVal !== null && pctVal < 80 && !justificativa) {
                throw new Error(tr('Cumprimento abaixo de 80% exige justificativa fundamentada de não execução.'));
            }

            let arquivoId = (l.enviado && l.enviado.arquivo_id) || null;
            const file = f.elements.arquivo.files && f.elements.arquivo.files[0];
            if (file) {
                if (file.type !== 'application/pdf') throw new Error(tr('O arquivo precisa ser um PDF.'));
                const fd = new FormData();
                fd.append('file', file); fd.append('rede', rede); fd.append('categoria', 'relatorios');
                const up = await fetch('/api/upload', { method: 'POST', headers: auth, body: fd });
                if (!up.ok) throw new Error((await up.json().catch(() => ({}))).detail || tr('Falha ao enviar o PDF.'));
                arquivoId = (await up.json()).id;
            }
            if (!arquivoId) throw new Error(tr('Anexe o PDF comprobatório do relatório enviado.'));

            const dataEnvio = f.elements.data_envio.value;
            let relId = l.enviado && l.enviado.id ? String(l.enviado.id) : null;
            if (!relId) {
                const corpoBase = {
                    tipo_relatorio: TIPO_API[l.peca.id],
                    ano_referencia: l.ano || (l.prazo ? l.prazo.getUTCFullYear() : null),
                    titulo: l.peca.titulo + (l.rotulo ? ' (' + l.rotulo + ')' : ''),
                    prazo_limite: l.prazo ? iso(l.prazo) : null,
                    status: 'PENDENTE',
                };
                const resCria = await fetch('/api/relatorios/' + encodeURIComponent(rede), {
                    method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, auth), body: JSON.stringify(corpoBase),
                });
                if (!resCria.ok) {
                    const j = await resCria.json().catch(() => ({}));
                    throw new Error(typeof j.detail === 'string' ? j.detail : tr('Não foi possível criar o registro do relatório.'));
                }
                const criado = await resCria.json();
                relId = String(criado.id);
            }

            const payloadEnvio = {
                rede: rede,
                relatorio_id: relId,
                protocolo_sei: protocolo,
                arquivo_id: arquivoId,
                data_envio: dataEnvio,
                percentual_metas_cumpridas: pctVal,
                justificativa_nao_execucao: justificativa || null,
            };
            const res = await fetch('/api/relatorios/' + encodeURIComponent(rede) + '/' + encodeURIComponent(relId) + '/enviar', {
                method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, auth), body: JSON.stringify(payloadEnvio),
            });
            if (!res.ok) {
                const j = await res.json().catch(() => ({}));
                throw new Error(typeof j.detail === 'string' ? j.detail : tr('Não foi possível registrar o envio.'));
            }
            // O backend marca o marco como entregue com a data de hoje; corrige para a data informada.
            if (l.marco && l.marco.id) {
                await fetch('/api/governanca/' + encodeURIComponent(rede) + '/marcos/' + encodeURIComponent(l.marco.id), {
                    method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, auth),
                    body: JSON.stringify(Object.assign({ data_entrega_efetiva: dataEnvio, status_entrega: 'ENTREGUE' },
                        arquivoId ? { arquivo_comprobatorio_id: arquivoId } : {})),
                }).catch(() => null);
            }
            fecharEnvio();
            await carregarTudo();
            montarLinhas();
            render();
        } catch (e) {
            erro.textContent = e.message || tr('Não foi possível registrar o envio.');
            erro.hidden = false;
        } finally {
            btn.disabled = false;
        }
    }

    function nomeArquivo(l, ext) {
        const base = (l.peca.id + '-' + l.rotulo)
            .toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
            .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        return base + (l.ano ? '-' + l.ano : '') + '.' + ext;
    }

    function baixarChecklist(l) {
        const linhas = [[tr('peça'), tr('seção'), tr('coleção'), tr('campo'), tr('preenchido'), tr('para quê')]];
        const vistos = new Set();
        l.peca.secoes.forEach(s => s.campos.forEach(c => {
            const k = s.colecao + '.' + c;
            if (vistos.has(k)) return;
            vistos.add(k);
            linhas.push([l.peca.id, s.secao, s.colecao, c,
                         campoAtendido(s.colecao, c) ? tr('sim') : tr('NÃO'), s.porque]);
        }));
        window.CGT_XLSX.baixarCsv(nomeArquivo(l, 'csv'), linhas);
    }

    function baixarDados(l) {
        const abas = [];
        const resumo = [[tr('peça'), l.peca.titulo], [tr('período'), rotuloPeriodo(l.rotulo)],
                        [tr('prazo'), l.prazo ? iso(l.prazo) : (l.motivo || '—')],
                        [tr('base legal'), l.peca.base],
                        [tr('completude'), tr('%{at} de %{ex}', { at: l.aval.atendidos, ex: l.aval.exigidos })],
                        [], [tr('coleção'), tr('documentos'), tr('campos preenchidos')]];
        l.aval.porColecao.forEach((c, colecao) => {
            resumo.push([colecao, (estado.dados[colecao] || []).length, c.ok + '/' + c.total]);
        });
        abas.push({ nome: tr('Resumo'), linhas: resumo });

        const porColecao = new Map();
        l.peca.secoes.forEach(s => {
            if (!porColecao.has(s.colecao)) porColecao.set(s.colecao, new Set());
            s.campos.forEach(c => porColecao.get(s.colecao).add(c));
        });

        porColecao.forEach((campos, colecao) => {
            const cols = [...campos];
            const docs = estado.dados[colecao] || [];
            const linhas = [['id'].concat(cols)];
            docs.forEach(d => {
                linhas.push([d.id].concat(cols.map(c => valorPlano(d, c))));
            });
            if (!docs.length) linhas.push([tr('(coleção vazia)')]);
            abas.push({ nome: colecao, linhas });
        });

        window.CGT_XLSX.baixar(nomeArquivo(l, 'xlsx'), abas);
    }

    const TITULO_COLECAO = {
        afastamentos: tr('Afastamentos'),
        beneficiarios: tr('Beneficiários'),
        bolsas: tr('Bolsas'),
        bolsas_cotas: tr('Cotas de bolsa'),
        comunicacao: tr('Comunicação'),
        comunicacao_ppgs: tr('Páginas dos PPGs'),
        contrapartidas: tr('Contrapartidas'),
        convenios: tr('Convênios'),
        curriculo_internacional: tr('Currículo internacional'),
        despesas: tr('Despesas'),
        diagnostico: tr('Diagnóstico das IES'),
        dimensoes: tr('Indicadores das dimensões'),
        dimensoes_baseline: tr('Linha de base das dimensões'),
        documentos: tr('Documentos comprobatórios'),
        editais_internos: tr('Editais internos'),
        faps: tr('Adesões de FAP'),
        governanca: tr('Governança da rede'),
        membros: tr('Membros da rede'),
        mobilidade: tr('Mobilidade acadêmica'),
        orcamento: tr('Orçamento'),
        painel: tr('Configuração do painel'),
        pedidos: tr('Pedidos de gasto'),
        temas: tr('Temas estratégicos'),
        planos: tr('Plano de ação'),
        plano_acao_pei: tr('PEI por IES'),
        producao_cientifica: tr('Produção científica'),
        projetos: tr('Projetos'),
        propriedade_intelectual: tr('Propriedade intelectual'),
        redes: tr('Identificação da rede'),
        relatorios: tr('Relatórios à CAPES'),
        repasses: tr('Repasses'),
        reunioes: tr('Reuniões de governança'),
        riscos: tr('Riscos'),
        setor_nao_academico: tr('Setor não acadêmico'),
        termos: tr('Termos e instrumentos'),
    };

    const SIGLAS = {
        ies: 'IES', ppg: 'PPG', ppgs: 'PPGs', pei: 'PEI', pdi: 'PDI',
        cnpj: 'CNPJ', idh: 'IDH', orcid: 'ORCID', doi: 'DOI', uf: 'UF',
        capes: 'CAPES', fap: 'FAP', faps: 'FAPs', ted: 'TED', ri: 'RI',
        auxpe: 'AUXPE', swot: 'SWOT', url: 'URL', id: 'ID',
    };

    function tituloDaColecao(colecao) {
        return TITULO_COLECAO[colecao] || rotuloDeCampo(colecao);
    }

    function rotuloDeCampo(campo) {
        const ultima = String(campo).split('.').pop().replace(/\[\]$/, '');
        const partes = ultima.split('_').filter(Boolean);
        return partes.map((p, i) => {
            if (SIGLAS[p]) return SIGLAS[p];
            return i === 0 ? p.charAt(0).toUpperCase() + p.slice(1) : p;
        }).join(' ');
    }

    function valorPlano(doc, caminho) {
        const partes = String(caminho).split('.');
        let atual = doc;
        for (let i = 0; i < partes.length; i++) {
            if (atual === null || atual === undefined) return '';
            let chave = partes[i];
            const lista = chave.endsWith('[]');
            if (lista) chave = chave.slice(0, -2);
            atual = atual[chave];
            if (lista) {
                if (!Array.isArray(atual)) return '';
                const resto = partes.slice(i + 1).join('.');
                return atual.map(x => resto ? valorPlano(x, resto) : achatar(x))
                            .filter(s => s !== '').join(' | ');
            }
        }
        return achatar(atual);
    }

    function achatar(v) {
        if (v === null || v === undefined) return '';
        if (typeof v === 'number' || typeof v === 'boolean') return v;
        if (typeof v === 'string') return v;
        if (v && typeof v.toDate === 'function') return iso(v.toDate());
        if (Array.isArray(v)) return v.map(achatar).join(' | ');
        if (typeof v === 'object') {
            return Object.keys(v).map(k => k + ': ' + achatar(v[k])).join('; ');
        }
        return String(v);
    }

    function gerarHTMLComprovante(l) {
        const secoes = [];
        let atual = null;
        l.peca.secoes.forEach(s => {
            if (!atual || atual.nome !== s.secao) {
                atual = { nome: s.secao, blocos: [] };
                secoes.push(atual);
            }
            atual.blocos.push(s);
        });

        const cabecalho = ''
            + '<header class="rl-imp-cab">'
              + '<span class="rl-imp-badge">' + esc(tr('Comprovante de Prévia Institucional · CAPES Global')) + '</span>'
              + '<h1>' + esc(l.peca.titulo) + '</h1>'
              + '<p class="rl-imp-sub">' + esc(estado.rede && estado.rede.nome ? estado.rede.nome : tr('Rede %{r}', { r: window.CGT.REDE || '—' }))
                + ' · ' + esc(rotuloPeriodo(l.rotulo)) + (l.ano ? ' · ' + l.ano : '') + '</p>'
              + '<p class="rl-imp-meta">' + esc(l.peca.base)
                + ' · ' + esc(tr('Prazo: %{p}', { p: l.prazo ? fmtDataBR(l.prazo) : '—' }))
                + ' · ' + esc(tr('Completude de Dados: %{pct}%', { pct: l.aval.pct }))
                + ' · ' + esc(tr('Emitido em %{d}', { d: fmtDataBR(new Date(new Date().toISOString().slice(0,10))) })) + '</p>'
            + '</header>';

        const corpo = secoes.map(sec => {
            const blocos = sec.blocos.map(b => {
                const docs = estado.dados[b.colecao] || [];
                const tituloBloco = '<h3>' + esc(tituloDaColecao(b.colecao)) + '</h3>';
                if (!docs.length) {
                    return '<div class="rl-imp-bloco">' + tituloBloco
                         + '<p class="rl-imp-vazio">' + esc(tr('Sem dados cadastrados. %{porque}', { porque: b.porque })) + '</p></div>';
                }
                const cols = b.campos;
                const cabs = cols.map(c => '<th>' + esc(rotuloDeCampo(c)) + '</th>').join('');
                const linhas = docs.map(d => '<tr>'
                    + cols.map(c => '<td>' + esc(String(valorPlano(d, c))) + '</td>').join('')
                    + '</tr>').join('');
                return '<div class="rl-imp-bloco">' + tituloBloco
                     + '<p class="rl-imp-porque">' + esc(b.porque) + '</p>'
                     + '<table class="rl-imp-tabela"><thead><tr>' + cabs + '</tr></thead>'
                     + '<tbody>' + linhas + '</tbody></table></div>';
            }).join('');
            return '<section class="rl-imp-secao"><h2>' + esc(sec.nome) + '</h2>' + blocos + '</section>';
        }).join('');

        return cabecalho + corpo
            + '<footer class="rl-imp-rodape">'
            + tr('Gerado pelo sistema da rede — não substitui a submissão pelo Sistema Global da CAPES.<br>Sistema desenvolvido e administrado pela Qaleph Tecnologia — global@qaleph.com')
            + '</footer>';
    }

    function abrirPreviaComprovante(l) {
        const modal = document.getElementById('rl-modal-previa');
        const corpo = document.getElementById('rl-modal-previa-corpo');
        const tit = document.getElementById('rl-modal-previa-titulo');
        if (!modal || !corpo) return;

        estado.pecaEmPrevia = l;
        if (tit) tit.textContent = tr('Prévia: %{titulo}%{rotulo}', {
            titulo: l.peca.titulo,
            rotulo: l.rotulo ? ' (' + rotuloPeriodo(l.rotulo) + ')' : '',
        });
        corpo.innerHTML = gerarHTMLComprovante(l);
        modal.classList.add('active');
    }

    function fecharPreviaComprovante() {
        const modal = document.getElementById('rl-modal-previa');
        if (modal) modal.classList.remove('active');
        estado.pecaEmPrevia = null;
    }

    function imprimirPeca(l) {
        const host = document.getElementById('rl-impressao');
        if (!host) return;

        host.innerHTML = gerarHTMLComprovante(l);
        document.body.classList.add('rl-imprimindo');
        window.print();
        setTimeout(() => document.body.classList.remove('rl-imprimindo'), 500);
    }

    function baixarSituacaoGeral() {
        const linhas = [[tr('peça'), tr('nível'), tr('período'), tr('ano'), tr('prazo'), tr('situação'),
                         tr('campos exigidos'), tr('preenchidos'), tr('completude %'), tr('base legal')]];
        estado.linhas.forEach(l => {
            linhas.push([l.peca.id, l.peca.nivel, rotuloPeriodo(l.rotulo), l.ano || '',
                         l.prazo ? iso(l.prazo) : (l.motivo || ''), l.situacao.label,
                         l.aval.exigidos, l.aval.atendidos, l.aval.pct, l.peca.base]);
        });
        window.CGT_XLSX.baixarCsv('relatorios-situacao.csv', linhas);
    }

    function baixarChecklistGeral() {
        const linhas = [[tr('peça'), tr('seção'), tr('herdada de'), tr('coleção'), tr('campo'), tr('preenchido'), tr('para quê')]];
        CATALOGO.forEach(p => {
            const vistos = new Set();
            p.secoes.forEach(s => s.campos.forEach(c => {
                const k = s.colecao + '.' + c;
                if (vistos.has(k)) return;
                vistos.add(k);
                linhas.push([p.id, s.secao, s.herdada_de || '', s.colecao, c,
                             campoAtendido(s.colecao, c) ? tr('sim') : tr('NÃO'), s.porque]);
            }));
        });
        window.CGT_XLSX.baixarCsv('relatorios-checklist.csv', linhas);
    }

    function baixarBaseCompleta() {
        const abas = [{
            nome: tr('Situação'),
            linhas: [[tr('peça'), tr('período'), tr('prazo'), tr('completude')]].concat(
                estado.linhas.map(l => [l.peca.id, rotuloPeriodo(l.rotulo),
                    l.prazo ? iso(l.prazo) : '', l.aval.pct + '%'])),
        }];
        Object.keys(estado.dados).sort().forEach(colecao => {
            const docs = estado.dados[colecao];
            if (!docs || !docs.length) return;
            const cols = [...new Set(docs.flatMap(d => Object.keys(d)))].filter(c => c !== 'id');
            abas.push({
                nome: colecao,
                linhas: [['id'].concat(cols)].concat(
                    docs.map(d => [d.id].concat(cols.map(c => achatar(d[c]))))),
            });
        });
        window.CGT_XLSX.baixar('capes-global-base.xlsx', abas);
    }

    const PEDIDO_VALE = new Set([
        'aprovado', 'prest_pendente', 'prest_em_analise', 'prest_pendencia', 'prest_aprovada',
    ]);

    const PEDIDO_NA_FILA = new Set(['enviado', 'em_analise']);

    const TOM_SITUACAO = {
        enviado: 'rl-neutro', em_analise: 'rl-neutro',
        aprovado: 'rl-ok', prest_aprovada: 'rl-ok',
        devolvido: 'rl-danger', rejeitado: 'rl-danger',
        prest_pendente: 'rl-alerta', prest_em_analise: 'rl-alerta',
        prest_pendencia: 'rl-alerta',
    };

    function dossie() {
        return window.CGT_PEDIDO_DOSSIE || null;
    }

    function contexto() {
        const s = estado.sessao || {};
        return {
            rede: estado.rede,
            projetos: estado.projetos,
            pessoa: { nome: s.nome || '', email: s.email || '' },
        };
    }

    function meusPedidos(lista) {
        const uid = (estado.sessao && estado.sessao.uid) || '';
        if (!uid) return [];
        return (Array.isArray(lista) ? lista : [])
            .filter(p => p && p.criadoPor === uid && p.status !== 'rascunho');
    }

    function renderPedidos() {
        const corpo = document.getElementById('rp-tabela-body');
        if (!corpo) return;
        const D = dossie();

        habilitarBotoesPedidos(!!D && estado.pedidosCarregados && estado.pedidos.length > 0);
        renderKpisPedidos();

        if (!D) {
            corpo.innerHTML = '<tr><td colspan="6" class="rl-vazio">'
                + esc(tr('O gerador de documentos não carregou. Recarregue a página.')) + '</td></tr>';
            return;
        }
        if (!estado.pedidosCarregados) {
            corpo.innerHTML = '<tr><td colspan="6" class="rl-vazio">' + esc(tr('Carregando seus pedidos…')) + '</td></tr>';
            return;
        }
        if (!estado.pedidos.length) {
            corpo.innerHTML = '<tr><td colspan="6" class="rl-vazio">'
                + esc(tr('Você ainda não enviou nenhum pedido. Quando enviar, ele aparece aqui com a documentação completa, pronta para baixar.')) + '</td></tr>';
            return;
        }

        corpo.innerHTML = estado.pedidos.map((p, i) => {
            const tom = TOM_SITUACAO[String(p.status)] || 'rl-neutro';
            return '<tr class="rl-linha">'
                + '<td class="rp-ordem">' + (i + 1) + '</td>'
                + '<td><div class="rl-td-peca"><div>'
                    + '<strong>' + esc(String(p.item || D.rotuloRubrica(p.rubrica) || tr('Pedido'))) + '</strong>'
                    + '<span class="rl-periodo">' + esc(D.codigo(p))
                    + (p.beneficiario ? ' · ' + esc(String(p.beneficiario)) : '')
                    + '</span>'
                + '</div></div></td>'
                + '<td>' + esc(D.dataCurta(p.criadoEm)) + '</td>'
                + '<td class="rp-valor">' + esc(window.CGT.fmtMoeda(D.totalDoPedido(p))) + '</td>'
                + '<td><span class="rl-badge ' + tom + '">' + esc(D.situacao(p)) + '</span></td>'
                + '<td class="rl-td-acoes">'
                    + '<button class="rl-btn" type="button" data-pedido="' + i + '" '
                    + 'title="' + esc(tr('Baixar a documentação completa deste pedido')) + '">'
                    + '<i class="fi fi-rr-print" aria-hidden="true"></i> PDF</button>'
                + '</td>'
                + '</tr>';
        }).join('');

        const rodape = document.getElementById('rp-rodape');
        if (rodape) {
            rodape.innerHTML = esc(tr('%{n} pedido(s), do mais antigo para o mais recente. Rascunho não entra: pedido só existe depois de enviado.', { n: estado.pedidos.length }));
        }
    }

    function renderKpisPedidos() {
        const D = dossie();
        const lista = estado.pedidos;
        const por = (id, v) => {
            const el = document.getElementById(id);
            if (el) el.textContent = v;
        };
        if (!D || !lista.length) {

            const nada = estado.pedidosCarregados ? '0' : '—';
            por('rp-kpi-n', nada);
            por('rp-kpi-valor', estado.pedidosCarregados ? window.CGT.fmtMoeda(0) : '—');
            por('rp-kpi-aprovados', nada);
            por('rp-kpi-fila', nada);
            por('rp-kpi-periodo', '—');
            return;
        }
        por('rp-kpi-n', String(lista.length));
        por('rp-kpi-valor', window.CGT.fmtMoeda(
            lista.reduce((s, p) => s + D.totalDoPedido(p), 0)));
        por('rp-kpi-aprovados', String(lista.filter(p => PEDIDO_VALE.has(String(p.status))).length));
        por('rp-kpi-fila', String(lista.filter(p => PEDIDO_NA_FILA.has(String(p.status))).length));

        por('rp-kpi-periodo', D.dataCurta(lista[0].criadoEm) + ' – '
            + D.dataCurta(lista[lista.length - 1].criadoEm));
    }

    function habilitarBotoesPedidos(ligado) {
        ['rp-btn-pdf-todos', 'rp-btn-xlsx', 'rp-btn-csv'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.disabled = !ligado;
        });
    }

    let tituloDaAba = null;
    function devolverTitulo() {
        if (tituloDaAba === null) return;
        document.title = tituloDaAba;
        tituloDaAba = null;
    }

    function imprimirPedidos(lista) {
        const host = document.getElementById('rl-impressao');
        const D = dossie();
        if (!host || !D || !lista.length) return;

        const ctx = contexto();

        host.innerHTML = lista.length > 1
            ? D.capa(lista, ctx) + lista.map(p => D.html(p, ctx)).join('')
            : D.html(lista[0], ctx);

        if (tituloDaAba === null) tituloDaAba = document.title;
        const nome = lista.length > 1 ? nomePedidos('pdf') : D.nomeArquivo(lista[0], 'pdf');
        document.title = nome.replace(/\.pdf$/, '');
        if (window.addEventListener) {
            window.addEventListener('afterprint', devolverTitulo, { once: true });
        }

        setTimeout(devolverTitulo, 3000);

        document.body.classList.add('rl-imprimindo');
        window.print();

        setTimeout(() => document.body.classList.remove('rl-imprimindo'), 500);
    }

    function nomePedidos(ext) {
        const rede = (window.CGT.REDE || 'rede').toLowerCase().replace(/[^a-z0-9]+/g, '-');
        return 'meus-pedidos-' + rede + '-' + iso(new Date()) + '.' + ext;
    }

    function baixarPedidosXlsx() {
        const D = dossie();
        if (!D || !estado.pedidos.length) return;
        window.CGT_XLSX.baixar(nomePedidos('xlsx'), D.abasXlsx(estado.pedidos, contexto()));
    }

    function baixarPedidosCsv() {
        const D = dossie();
        if (!D || !estado.pedidos.length) return;
        window.CGT_XLSX.baixarCsv(nomePedidos('csv'), D.linhasCsv(estado.pedidos, contexto()));
    }

    function ligarEventosPedidos() {
        const corpo = document.getElementById('rp-tabela-body');
        if (corpo) {
            corpo.addEventListener('click', ev => {
                const btn = ev.target.closest('[data-pedido]');
                if (!btn) return;
                const p = estado.pedidos[Number(btn.dataset.pedido)];
                if (p) imprimirPedidos([p]);
            });
        }
        const liga = (id, fn) => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('click', () => {
                const menu = el.closest('details.tb-export-menu');
                if (menu) menu.open = false;
                fn();
            });
        };
        liga('rp-btn-pdf-todos', () => imprimirPedidos(estado.pedidos));
        liga('rp-btn-xlsx', baixarPedidosXlsx);
        liga('rp-btn-csv', baixarPedidosCsv);
    }

    async function carregarPedidos() {
        const D = dossie();

        const [rede, projetos, pedidos] = await Promise.all([
            redeUmaVez(),
            carregar('projetos').catch(() => []),
            carregar('pedidos').catch(() => []),
        ]);
        estado.rede = estado.rede || rede;
        estado.projetos = projetos || [];
        const meus = meusPedidos(pedidos);
        estado.pedidos = D ? D.ordenar(meus) : meus;
        estado.pedidosCarregados = true;
    }

    function ligarEventos() {
        const fecharMenus = () => {
            if (window.CGT && typeof window.CGT.fecharDropdowns === 'function') window.CGT.fecharDropdowns();
        };
        const corpo = document.getElementById('rl-pecas');
        if (corpo) {
            corpo.addEventListener('click', ev => {
                const btnReg = ev.target.closest('[data-registrar]');
                if (btnReg) {
                    fecharMenus();
                    abrirEnvio(estado.linhas[Number(btnReg.dataset.registrar)]);
                    return;
                }

                const btnPrevia = ev.target.closest('[data-previa]');
                if (btnPrevia) {
                    fecharMenus();
                    const l = estado.linhas[Number(btnPrevia.dataset.previa)];
                    if (l) abrirPreviaComprovante(l);
                    return;
                }

                const btn = ev.target.closest('[data-baixar]');
                if (btn) {
                    fecharMenus();
                    const l = estado.linhas[Number(btn.dataset.i)];
                    if (!l) return;
                    if (btn.dataset.baixar === 'csv') baixarChecklist(l);
                    else if (btn.dataset.baixar === 'xlsx') baixarDados(l);
                    else imprimirPeca(l);
                    return;
                }

                const exp = ev.target.closest('button[data-chave]');
                if (exp) {
                    const chave = exp.dataset.chave;
                    estado.expandida = estado.expandida === chave ? null : chave;
                    render();
                }
            });
        }

        const dlgEnvio = document.getElementById('rl-modal-envio');
        const formEnvio = document.getElementById('rl-form-envio');
        if (formEnvio) formEnvio.addEventListener('submit', salvarEnvio);
        if (dlgEnvio) {
            window.CGT.ligarFechamentoDialog(dlgEnvio, fecharEnvio);
            dlgEnvio.addEventListener('click', e => {
                if (e.target.closest('[data-fechar-envio]')) fecharEnvio();
            });
            dlgEnvio.addEventListener('close', () => { estado.envioAlvo = null; });
        }

        const btnFecharDocs = document.getElementById('rl-modal-docs-btn-fechar');
        const modalDocs = document.getElementById('rl-modal-docs');
        if (btnFecharDocs) btnFecharDocs.addEventListener('click', fecharModalDocumento);
        if (modalDocs) {
            modalDocs.addEventListener('click', e => {
                if (e.target === modalDocs) fecharModalDocumento();
            });
        }
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && modalDocs && modalDocs.classList.contains('active')) {
                fecharModalDocumento();
            }
        });

        const btnFecharPrevia = document.getElementById('rl-modal-btn-fechar');
        const btnFecharPreviaRodape = document.getElementById('rl-modal-btn-fechar-rodape');
        const btnImprimirPrevia = document.getElementById('rl-modal-btn-imprimir');
        const modalPrevia = document.getElementById('rl-modal-previa');

        if (btnFecharPrevia) btnFecharPrevia.addEventListener('click', fecharPreviaComprovante);
        if (btnFecharPreviaRodape) btnFecharPreviaRodape.addEventListener('click', fecharPreviaComprovante);
        if (modalPrevia) {
            modalPrevia.addEventListener('click', e => {
                if (e.target === modalPrevia) fecharPreviaComprovante();
            });
        }
        if (btnImprimirPrevia) {
            btnImprimirPrevia.addEventListener('click', () => {
                if (estado.pecaEmPrevia) imprimirPeca(estado.pecaEmPrevia);
            });
        }

        const fn = document.getElementById('filtro-nivel');
        if (fn) fn.addEventListener('change', e => { estado.filtros.nivel = e.target.value; render(); });
        const fs = document.getElementById('filtro-situacao');
        if (fs) fs.addEventListener('change', e => { estado.filtros.situacao = e.target.value; render(); });

        atualizarExportacoesTopbar();
    }

    function atualizarExportacoesTopbar() {
        let wrapExport = document.getElementById('rl-topbar-export');
        const podeExportarContas = !!(estado.sessao && prestaContas(estado.sessao));
        if (!podeExportarContas) {
            if (wrapExport) wrapExport.remove();
            return;
        }
        if (!wrapExport) {
            const acoesTopbar = document.querySelector('.cgt-topbar-acoes');
            if (acoesTopbar) {
                wrapExport = document.createElement('div');
                wrapExport.id = 'rl-topbar-export';
                wrapExport.className = 'rl-topbar-export';
                wrapExport.innerHTML = ''
                    + '<details class="tb-export-menu dm-cad-menu">'
                        + '<summary class="tb-btn dm-btn-cadastrar-topbar dm-cad-menu-btn" title="' + esc(tr('Exportações Gerais')) + '">'
                            + '<i class="fi fi-rr-download" aria-hidden="true"></i> ' + esc(tr('Exportações Gerais')) + ' <i class="fi fi-rr-angle-small-down tb-export-seta icon-xs icon-ml-xs" aria-hidden="true"></i>'
                        + '</summary>'
                        + '<div class="tb-export-lista dm-cad-menu-lista" role="menu">'
                            + '<button class="tb-export-item dm-cad-menu-item" id="btn-base" type="button" role="menuitem">'
                                + '<i class="fi fi-rr-file-spreadsheet" aria-hidden="true"></i> ' + esc(tr('Excel — Base completa (.xlsx)'))
                            + '</button>'
                            + '<button class="tb-export-item dm-cad-menu-item" id="btn-situacao" type="button" role="menuitem">'
                                + '<i class="fi fi-rr-file-csv" aria-hidden="true"></i> ' + esc(tr('CSV — Situação das peças (.csv)'))
                            + '</button>'
                            + '<button class="tb-export-item dm-cad-menu-item" id="btn-checklist" type="button" role="menuitem">'
                                + '<i class="fi fi-rr-list-check" aria-hidden="true"></i> ' + esc(tr('CSV — Checklist geral (.csv)'))
                            + '</button>'
                        + '</div>'
                    + '</details>';
                acoesTopbar.insertBefore(wrapExport, acoesTopbar.firstChild);
            }
        }

        const liga = (id, fn2) => {
            const el = document.getElementById(id);
            if (el && !el._exportLigado) {
                el._exportLigado = true;
                el.addEventListener('click', () => {
                    const menu = el.closest('details.tb-export-menu');
                    if (menu) menu.open = false;
                    fn2();
                });
            }
        };
        liga('btn-situacao', baixarSituacaoGeral);
        liga('btn-checklist', baixarChecklistGeral);
        liga('btn-base', baixarBaseCompleta);
    }

    let redePronta = null;
    function redeUmaVez() {
        if (!redePronta) redePronta = configRede().catch(() => null);
        return redePronta;
    }

    function colecoesNecessarias() {
        const s = new Set(['relatorios', 'termos', 'documentos', 'reunioes', 'projetos', 'repasses', 'painel', 'marcos_governanca']);
        CATALOGO.forEach(p => p.secoes.forEach(sec => s.add(sec.colecao)));
        s.delete('redes');
        return [...s];
    }

    async function carregarTudo() {
        const nomes = colecoesNecessarias();
        const el = document.getElementById('rl-tabela-body');
        if (el) carregando(el, tr('Lendo %{n} coleções…', { n: nomes.length }));

        const [rede, ...resultados] = await Promise.all([
            redeUmaVez(),
            ...nomes.map(n => (
                DOC_UNICO[n]
                    ? carregarDoc(n, DOC_UNICO[n]).then(d => (d ? [d] : []))
                    : carregar(n)
            ).catch(() => [])),
        ]);

        memoCampo.clear();
        estado.rede = rede;
        nomes.forEach((n, i) => { estado.dados[n] = resultados[i] || []; });

        // membros: o catálogo pede `ies` e `papeis`; a base grava `ies_origem` e `papel`/`funcao_rede`.
        estado.dados.membros = (estado.dados.membros || []).map(m => Object.assign({}, m, {
            ies: m.ies || m.ies_origem || null,
            papeis: (Array.isArray(m.papeis) && m.papeis.length) ? m.papeis
                : [m.papel, m.funcao_rede].filter((x, i, a) => x && a.indexOf(x) === i),
        }));
        // repasses: a vigência vem em campos soltos (`vigencia_inicio`/`vigencia_fim`).
        estado.dados.repasses = (estado.dados.repasses || []).map(r => (r.vigencia && r.vigencia.inicio) ? r
            : Object.assign({}, r, { vigencia: (r.vigencia_inicio || r.vigencia_fim)
                ? { inicio: r.vigencia_inicio, fim: r.vigencia_fim } : (r.vigencia || null) }));

        estado.vigencia = resolverVigencia();
        // a vigência da rede é conhecida pelo termo mesmo quando `redes.vigencia` está vazio
        let redeAval = rede;
        if (rede && estado.vigencia && !(rede.vigencia && rede.vigencia.inicio)) {
            redeAval = Object.assign({}, rede, { vigencia: {
                inicio: iso(estado.vigencia.inicio),
                fim: estado.vigencia.fim ? iso(estado.vigencia.fim) : undefined,
            } });
        }
        estado.dados.redes = redeAval ? [redeAval] : [];

        try {
            const redeId = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
            const token = localStorage.getItem('cgt_token');
            const qs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
                ? window.CGT_FILTROS_GLOBAIS.queryString()
                : '';
            const r = await fetch('/api/indicadores/' + encodeURIComponent(redeId) + '/cumprimento-metas/ano_2' + qs,
                { headers: token ? { Authorization: 'Bearer ' + token } : {} });
            estado.metas = r.ok ? await r.json() : null;
        } catch (_) { estado.metas = null; }
        estado.carregado = true;
    }

    function mostrar(id, sim) {
        const el = document.getElementById(id);
        if (el) el.hidden = !sim;
    }

    async function iniciarPecas() {
        render();
        try {
            await carregarTudo();
            montarLinhas();
        } catch (e) {
            console.warn('[relatorios] falha ao montar:', e);
            estado.carregado = true;
        }
        render();
    }

    async function iniciarPedidos() {
        renderPedidos();
        try {
            await carregarPedidos();
        } catch (e) {
            console.warn('[relatorios] falha ao carregar os pedidos:', e);
            estado.pedidosCarregados = true;
        }
        renderPedidos();
    }

    function semMetade() {
        const main = document.querySelector('.rl-main');
        if (!main) return;
        const el = document.createElement('div');
        el.className = 'cgt-aviso';
        el.innerHTML = '<i class="fi fi-rr-info" aria-hidden="true"></i> <span>'
            + esc(tr('Esta tela reúne as peças que a Rede entrega à CAPES e os pedidos de quem os faz. O seu vínculo não alcança nenhum dos dois — se isso não deveria ser assim, procure o Comitê Administrativo da rede.'))
            + '</span>';
        main.insertBefore(el, main.firstChild);
    }

    let iniciado = false;
    async function iniciar() {
        if (iniciado) return;
        iniciado = true;
        ligarEventos();
        ligarEventosPedidos();

        estado.sessao = window.CGT_GATE
            ? await window.CGT_GATE.pronta.catch(() => null)
            : null;
        atualizarExportacoesTopbar();
        const s = estado.sessao;
        const pecas = prestaContas(s);
        const pedidos = ehSolicitante(s);

        mostrar('rl-pecas', pecas);
        mostrar('rp-secao', pedidos);
        if (!pecas && !pedidos) {
            semMetade();
            return;
        }

        await Promise.all([
            pecas ? iniciarPecas() : null,
            pedidos ? iniciarPedidos() : null,
        ].filter(Boolean));
    }

    if (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.aoMudar === 'function') {
        window.CGT_FILTROS_GLOBAIS.aoMudar(function () {
            if (!iniciado) { iniciar(); return; }
            const s = estado.sessao;
            Promise.all([
                prestaContas(s) ? iniciarPecas() : null,
                ehSolicitante(s) ? iniciarPedidos() : null,
            ].filter(Boolean));
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
