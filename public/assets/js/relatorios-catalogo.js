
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
