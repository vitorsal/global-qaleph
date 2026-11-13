
(function () {
  'use strict';

  window.CGT_CAMPOS = {
  "orcamento": {
    "titulo": "linha orçamentária",
    "variantes": {
      "": [
        {
          "nome": "escopo",
          "label": "Escopo",
          "frente": true,
          "dica": "'tema' ou 'ies' — decide em qual tabela a linha aparece"
        },
        {
          "nome": "nome",
          "label": "Nome",
          "frente": true,
          "dica": "nome do tema (escopo='tema') ou sigla da IES (escopo='ies')"
        },
        {
          "nome": "coordenador",
          "label": "Coordenador",
          "frente": true,
          "dica": "só escopo='tema'"
        },
        {
          "nome": "papel",
          "label": "Papel",
          "frente": true,
          "dica": "só escopo='ies': 'Coordenadora' ou 'Associada'"
        },
        {
          "nome": "aprovado",
          "label": "Aprovado",
          "tipo": "moeda",
          "frente": true,
          "dica": "reais, sem centavos separados"
        },
        {
          "nome": "executado",
          "label": "Executado",
          "tipo": "moeda",
          "frente": true,
          "dica": "reais;"
        },
        {
          "nome": "ordem",
          "label": "Ordem",
          "tipo": "numero",
          "frente": true,
          "dica": "opcional"
        },
        {
          "nome": "exercicio",
          "label": "Exercicio",
          "tipo": "numero",
          "frente": true,
          "dica": "Ano do exercicio financeiro da linha orcamentaria."
        },
        {
          "nome": "fonte",
          "label": "Fonte",
          "tipo": "select",
          "opcoes": [
            "capes",
            "fap",
            "contrapartida_ies",
            "internacional",
            "outra"
          ],
          "frente": true,
          "dica": "Origem do recurso da linha: 'capes' | 'fap' | 'contrapartida_ies' | 'internacional' | 'outra'."
        },
        {
          "nome": "ies_tema",
          "label": "Ies tema",
          "dica": "Segunda chave de classificacao da linha orcamentaria: hoje 'escopo' obriga a escolher tema OU ies, nunca os dois, ent…"
        },
        {
          "nome": "instrumento_repasse",
          "label": "Instrumento repasse",
          "tipo": "select",
          "opcoes": [
            "descentralizacao_orcamentaria",
            "transferencia_voluntaria",
            "auxpe",
            "outro"
          ],
          "dica": "'descentralizacao_orcamentaria' | 'transferencia_voluntaria' | 'auxpe' | 'outro', mais numero_instrumento e vinculo (…"
        },
        {
          "nome": "natureza_despesa",
          "label": "Natureza despesa",
          "tipo": "select",
          "opcoes": [
            "custeio",
            "capital",
            "missoes",
            "bolsas"
          ],
          "frente": true,
          "dica": "Natureza da despesa: custeio (manutencao de projeto) | capital (material permanente) | missoes | bolsas."
        },
        {
          "nome": "nivel",
          "label": "Nivel",
          "tipo": "select",
          "opcoes": [
            "comite_gestor",
            "tema",
            "projeto"
          ],
          "frente": true,
          "dica": "comite_gestor | tema | projeto (com projeto_id quando aplicavel), somado a rubrica: missoes | acoes_institucionais |…"
        },
        {
          "nome": "projeto_id",
          "label": "Projeto id",
          "frente": true,
          "dica": "Id de projetos quando a linha orcamentaria e alocada a um Projeto de Pesquisa em Cooperacao Internacional."
        },
        {
          "nome": "rubrica",
          "label": "Rubrica",
          "tipo": "select",
          "opcoes": [
            "missoes_trabalho",
            "acoes_institucionais",
            "manutencao_projetos",
            "bolsas"
          ],
          "frente": true,
          "dica": "Rubrica de custeio/bolsa da linha orcamentaria: 'missoes_trabalho' | 'acoes_institucionais' | 'manutencao_projetos' |…"
        },
        {
          "nome": "solicitado",
          "label": "Solicitado",
          "tipo": "moeda",
          "frente": true,
          "dica": "Valor solicitado a CAPES, distinto de 'aprovado'."
        },
        {
          "nome": "valor_empenhado",
          "label": "Valor empenhado",
          "tipo": "moeda",
          "frente": true,
          "dica": "Valor efetivamente empenhado no exercicio (com data_empenho)."
        },
        {
          "nome": "tema",
          "label": "Tema",
          "frente": true,
          "dica": "Tema estratégico da linha — casa com temas.nome."
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da IES dona da linha."
        }
      ]
    }
  },
  "temas": {
    "titulo": "tema estratégico",
    "variantes": {
      "": [
        {
          "nome": "numero",
          "label": "Numero",
          "tipo": "numero",
          "frente": true,
          "dica": "número do tema; ordena os cards"
        },
        {
          "nome": "nome",
          "label": "Nome",
          "frente": true,
          "dica": "nome do tema — é a chave por onde orçamento, plano de ação, projeto e produção se ligam a ele, e não muda depois de criado"
        },
        {
          "nome": "coordenador",
          "label": "Coordenador",
          "frente": true,
          "dica": "vazio marca o tema como pendente"
        },
        {
          "nome": "ods",
          "label": "Ods",
          "tipo": "lista",
          "numerico": true,
          "frente": true,
          "dica": "ODS vinculados, 1..17"
        },
        {
          "nome": "politicas",
          "label": "Politicas",
          "tipo": "lista",
          "frente": true,
          "dica": "siglas do Anexo IV (PNEDH, PNDR, …)"
        },
        {
          "nome": "ies_participantes",
          "label": "IES participantes",
          "tipo": "lista",
          "dica": "siglas das IES que atuam neste tema — é o que demonstra a composição obrigatória (coordenadora e ao menos uma associada)"
        },
        {
          "nome": "grandes_areas",
          "label": "Grandes areas",
          "tipo": "lista",
          "dica": "Grandes Areas do Conhecimento da CAPES a que o tema estrategico adere."
        },
        {
          "nome": "justificativa",
          "label": "Justificativa",
          "tipo": "area",
          "largo": true,
          "dica": "Justificativa da escolha do tema considerando a composicao da Rede."
        },
        {
          "nome": "objetivos",
          "label": "Objetivos",
          "tipo": "area",
          "largo": true,
          "dica": "Objetivo do Tema Estrategico — o resultado proposto para o tema."
        }
      ]
    }
  },
  "plano_acao_pei": {
    "titulo": "PEI de IES",
    "variantes": {
      "": [
        {
          "nome": "ies",
          "label": "IES da Rede",
          "frente": true,
          "dica": "Instituição de Ensino Superior da Rede"
        },
        {
          "nome": "status",
          "label": "Status de Aprovação",
          "tipo": "select",
          "opcoes": [
            "aprovado_consuni",
            "aprovado_proreitoria",
            "em_tramitacao",
            "em_elaboracao"
          ],
          "frente": true
        },
        {
          "nome": "ato_normativo",
          "label": "Ato Normativo / Resolução de Aprovação",
          "frente": true
        },
        {
          "nome": "data_envio",
          "label": "Data de Aprovação / Publicação",
          "frente": true,
          "dica": "ISO"
        },
        {
          "nome": "ano_inicio",
          "label": "Ano de Início da Vigência",
          "frente": true
        },
        {
          "nome": "ano_fim",
          "label": "Ano de Término da Vigência",
          "frente": true
        },
        {
          "nome": "arquivo",
          "label": "Arquivo do PEI / PDI (PDF)",
          "tipo": "arquivo",
          "frente": true,
          "dica": "PDF do PEI"
        },
        {
          "nome": "link_publico",
          "label": "Link Público / Repositório Institucional",
          "frente": true
        },
        {
          "nome": "eixos",
          "label": "Eixos Contemplados no Plano",
          "tipo": "checklist",
          "frente": true
        },
        {
          "nome": "metas_resumo",
          "label": "Principais Metas e Indicadores de Internacionalização",
          "tipo": "area",
          "frente": true
        }
      ]
    }
  },
  "dimensoes": {
    "titulo": "indicador",
    "variantes": {
      "": [
        {
          "nome": "meta",
          "label": "Meta",
          "tipo": "numero",
          "frente": true,
          "dica": "denominador do % da dimensão;"
        },
        {
          "nome": "label",
          "label": "Label",
          "frente": true,
          "dica": "rótulo curto"
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "IES a que se refere, quando aplicável"
        },
        {
          "nome": "ppg",
          "label": "Ppg",
          "frente": true,
          "dica": "PPG, quando aplicável"
        },
        {
          "nome": "data_inicio",
          "label": "Data inicio",
          "frente": true,
          "dica": "ISO"
        },
        {
          "nome": "ordem",
          "label": "Ordem",
          "tipo": "numero",
          "frente": true,
          "dica": "opcional"
        }
      ]
    }
  },
  "dimensoes_baseline": {
    "titulo": "linha de base",
    "variantes": {
      "": [
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla"
        },
        {
          "nome": "label",
          "label": "Label",
          "frente": true,
          "dica": "rótulo no seletor"
        },
        {
          "nome": "vals",
          "label": "Vals",
          "tipo": "lista",
          "numerico": true,
          "frente": true,
          "dica": "7 valores, um por dimensão (0-100)"
        },
        {
          "nome": "ordem",
          "label": "Ordem",
          "tipo": "numero",
          "frente": true,
          "dica": "ordem no seletor"
        }
      ]
    }
  },
  "diagnostico": {
    "titulo": "IES no diagnóstico",
    "variantes": {
      "": [
        {
          "nome": "sigla",
          "label": "Sigla",
          "frente": true,
          "dica": "sigla da IES"
        },
        {
          "nome": "papel",
          "label": "Papel",
          "tipo": "select",
          "opcoes": [
            "coordenadora",
            "associada"
          ],
          "frente": true
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            "enviado",
            "pendente"
          ],
          "frente": true
        },
        {
          "nome": "data_envio",
          "label": "Data envio",
          "frente": true,
          "dica": "ISO"
        },
        {
          "nome": "ordem",
          "label": "Ordem",
          "tipo": "numero",
          "frente": true,
          "dica": "opcional"
        },
        {
          "nome": "outras_iniciativas",
          "label": "Outras iniciativas",
          "dica": "Descricao livre de outras iniciativas de internacionalizacao da IES que nao se enquadram nas demais secoes do diagnos…"
        },
        {
          "nome": "periodos_apurados",
          "label": "Periodos apurados",
          "tipo": "lista",
          "dica": "Os quatro periodos letivos usados na apuracao dos indicadores de internacionalizacao do curriculo/multilinguismo, com…"
        },
        {
          "nome": "ppgs[].outros_programas_institucionais",
          "label": "Ppgs[].outros programas institucionais",
          "tipo": "lista",
          "dica": "Outros programas em formato institucional de que o PPG seja beneficiario."
        },
        {
          "nome": "ppgs[].programas_institucionais",
          "label": "Ppgs[].programas institucionais",
          "tipo": "lista",
          "dica": "Outros programas da CAPES em formato institucional de que o PPG participa (ex.: PDSE, MOVE LA AMERICA)."
        },
        {
          "nome": "ppgs_temas",
          "label": "Ppgs temas",
          "tipo": "lista",
          "dica": "Temas estrategicos da rede em que cada PPG tem expertise (subcampo do objeto ppgs[], junto com os grupos de pesquisa…"
        }
      ]
    }
  },
  "diagnostico_swot": {
    "titulo": "SWOT",
    "variantes": {
      "": [
        {
          "nome": "forcas",
          "label": "Forcas",
          "tipo": "area",
          "largo": true,
          "dica": "texto do SWOT consolidado"
        },
        {
          "nome": "fraquezas",
          "label": "Fraquezas",
          "tipo": "area",
          "largo": true,
          "dica": "texto do SWOT consolidado"
        },
        {
          "nome": "oportunidades",
          "label": "Oportunidades",
          "tipo": "area",
          "largo": true,
          "dica": "texto do SWOT consolidado"
        },
        {
          "nome": "ameacas",
          "label": "Ameacas",
          "tipo": "area",
          "largo": true,
          "dica": "texto do SWOT consolidado"
        }
      ]
    }
  },
  "acordos_cooperacao": {
    "titulo": "acordo de cooperação internacional",
    "variantes": {
      "": [
        {
          "nome": "instituicao_id",
          "label": "IES da Rede",
          "frente": true,
          "dica": "Sigla da IES participante (ex: UFG, USP)"
        },
        {
          "nome": "nome_parceiro",
          "label": "Nome do Parceiro Internacional",
          "frente": true,
          "dica": "Instituição estrangeira conveniada"
        },
        {
          "nome": "pais",
          "label": "País",
          "frente": true,
          "dica": "País do parceiro"
        },
        {
          "nome": "regiao_geografica",
          "label": "Região Geográfica",
          "tipo": "select",
          "opcoes": [
            "AFRICA",
            "AMERICA_NORTE",
            "AMERICA_LATINA_CARIBE",
            "ASIA",
            "EUROPA",
            "OCEANIA",
            "BRICS"
          ],
          "frente": true,
          "dica": "Região do parceiro no Edital CAPES"
        },
        {
          "nome": "tipo_parceria",
          "label": "Tipo de Parceria",
          "tipo": "select",
          "opcoes": [
            "ACADEMICA_CIENTIFICA",
            "MULTISSETORIAL_INOVACAO"
          ],
          "frente": true,
          "dica": "Acadêmica/Científica ou Multissetorial/Inovação"
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico (Opcional)",
          "frente": true,
          "dica": "Vínculo opcional para acompanhamento na fase de execução"
        },
        {
          "nome": "data_inicio",
          "label": "Data de Início",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "data_fim",
          "label": "Data de Fim",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "descricao",
          "label": "Descrição / Objeto",
          "tipo": "area",
          "largo": true,
          "dica": "Descrição resumida da parceria (registro cadastral, sem anexo de PDF)"
        }
      ]
    }
  },
  "cotutelas_dupla_titulacao": {
    "titulo": "cotutela e dupla titulação",
    "variantes": {
      "": [
        {
          "nome": "ppg_id",
          "label": "Código do PPG",
          "frente": true,
          "dica": "Código ou identificador do PPG participante"
        },
        {
          "nome": "tipo_titulacao",
          "label": "Tipo de Titulação",
          "tipo": "select",
          "opcoes": [
            "COTUTELA",
            "DUPLA_TITULACAO"
          ],
          "frente": true,
          "dica": "'COTUTELA' ou 'DUPLA_TITULACAO'"
        },
        {
          "nome": "ies_estrangeira",
          "label": "IES Estrangeira Parceira",
          "frente": true,
          "dica": "Nome da universidade estrangeira"
        },
        {
          "nome": "qtd_alunos_beneficiados",
          "label": "Qtd. Alunos Beneficiados",
          "tipo": "numero",
          "frente": true,
          "dica": "Total de discentes beneficiados pelo programa conjunto"
        },
        {
          "nome": "ano_referencia",
          "label": "Ano de Referência",
          "tipo": "numero",
          "frente": true,
          "dica": "Ano (2017 a 2024 para linha de base, ou >= 2026 para execução)"
        },
        {
          "nome": "instituicao_id",
          "label": "IES da Rede",
          "frente": true,
          "dica": "Sigla da IES promotora"
        },
        {
          "nome": "descricao",
          "label": "Descrição",
          "tipo": "area",
          "largo": true,
          "dica": "Detalhes adicionais sobre o programa conjunto"
        }
      ]
    }
  },
  "producoes_destaque": {
    "titulo": "produção intelectual em destaque",
    "variantes": {
      "": [
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "frente": true,
          "dica": "Tema Estratégico (obrigatório — limite de até 3 produções por tema)"
        },
        {
          "nome": "titulo",
          "label": "Título da Produção",
          "frente": true,
          "dica": "Título da produção intelectual indicada"
        },
        {
          "nome": "tipo_producao",
          "label": "Tipo de Produção",
          "tipo": "select",
          "opcoes": [
            "artigo",
            "livro",
            "capitulo",
            "patente",
            "tecnica",
            "outro"
          ],
          "frente": true
        },
        {
          "nome": "is_impacto_nao_academico",
          "label": "Impacto Não-Acadêmico / Multissetorial",
          "tipo": "booleano",
          "frente": true,
          "dica": "Marcar se a produção possui impacto econômico, social ou tecnológico direto"
        },
        {
          "nome": "instituicao_id",
          "label": "IES Indicante",
          "frente": true,
          "dica": "Sigla da IES que indicou a produção"
        },
        {
          "nome": "ano",
          "label": "Ano",
          "tipo": "numero",
          "frente": true
        },
        {
          "nome": "doi",
          "label": "DOI / Link",
          "frente": true
        },
        {
          "nome": "veiculo",
          "label": "Periódico / Editora / Veículo",
          "frente": true
        },
        {
          "nome": "autores",
          "label": "Autores",
          "tipo": "area",
          "largo": true
        },
        {
          "nome": "detalhes_impacto",
          "label": "Detalhes do Impacto",
          "tipo": "area",
          "largo": true,
          "dica": "Descrição dos resultados e impactos obtidos ou esperados"
        }
      ]
    }
  },
  "parceiros_nao_academicos": {
    "titulo": "parceiro não acadêmico",
    "variantes": {
      "": [
        {
          "nome": "instituicao_id",
          "label": "IES da Rede",
          "frente": true,
          "dica": "Sigla da IES participante (ex: UFG, USP)"
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "frente": true,
          "dica": "Tema Estratégico vinculado"
        },
        {
          "nome": "nome_entidade",
          "label": "Nome da Entidade",
          "frente": true,
          "dica": "Nome da empresa, órgão governamental ou entidade civil"
        },
        {
          "nome": "tipo_entidade",
          "label": "Tipo de Entidade",
          "tipo": "select",
          "opcoes": [
            "EMPRESA",
            "GOVERNO",
            "TERCEIRO_SETOR",
            "SOCIEDADE_CIVIL",
            "POLO_INOVACAO"
          ],
          "frente": true,
          "dica": "EMPRESA | GOVERNO | TERCEIRO_SETOR | SOCIEDADE_CIVIL | POLO_INOVACAO"
        },
        {
          "nome": "justificativa",
          "label": "Justificativa Estratégica",
          "tipo": "area",
          "largo": true,
          "dica": "Justificativa de alinhamento com a internacionalização e metas da Rede (sem anexo de contratos)"
        },
        {
          "nome": "data_inicio",
          "label": "Data de Início",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "data_fim",
          "label": "Data de Fim",
          "tipo": "data",
          "frente": true
        }
      ]
    }
  },
  "producoes_impacto_sociedade": {
    "titulo": "produção de impacto na sociedade",
    "variantes": {
      "": [
        {
          "nome": "instituicao_id",
          "label": "IES Participante",
          "frente": true,
          "dica": "Sigla da IES participante (registros ilimitados)"
        },
        {
          "nome": "titulo",
          "label": "Título da Produção",
          "frente": true
        },
        {
          "nome": "tipo_producao",
          "label": "Tipo de Produção",
          "tipo": "select",
          "opcoes": [
            "patente",
            "tecnica",
            "artigo",
            "software",
            "relatorio_tecnico",
            "politica_publica",
            "outro"
          ],
          "frente": true
        },
        {
          "nome": "impacto_gerado",
          "label": "Impacto Gerado",
          "tipo": "area",
          "largo": true,
          "dica": "Descrição do impacto socioeconômico ou tecnológico obtido ou esperado"
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "frente": true
        },
        {
          "nome": "nome_parceiro",
          "label": "Entidade Parceira Não Acadêmica",
          "frente": true
        },
        {
          "nome": "ano",
          "label": "Ano",
          "tipo": "numero",
          "frente": true
        },
        {
          "nome": "autores",
          "label": "Autores / Inventores",
          "tipo": "area",
          "largo": true
        },
        {
          "nome": "detalhes",
          "label": "Detalhes / Registros de PI",
          "tipo": "area",
          "largo": true
        }
      ]
    }
  },
  "convenios": {
    "titulo": "convênio",
    "variantes": {
      "": [
        {
          "nome": "titulo",
          "label": "Titulo",
          "frente": true,
          "dica": "título do convênio"
        },
        {
          "nome": "instituicao",
          "label": "Instituicao",
          "frente": true,
          "dica": "instituição parceira"
        },
        {
          "nome": "pais",
          "label": "Pais",
          "frente": true,
          "dica": "país"
        },
        {
          "nome": "regiao",
          "label": "Regiao",
          "tipo": "select",
          "opcoes": [
            "africa",
            "america_norte",
            "america_latina_caribe",
            "asia",
            "europa",
            "oceania"
          ],
          "frente": true
        },
        {
          "nome": "brics",
          "label": "Brics",
          "tipo": "booleano",
          "frente": true,
          "dica": "conta também na linha BRICS da tabela"
        },
        {
          "nome": "tipo",
          "label": "Tipo",
          "tipo": "select",
          "opcoes": [
            "cotutela",
            "mobilidade_docente",
            "mobilidade_discente",
            "acordo_cooperacao",
            "convenio_estagio",
            "projeto_conjunto",
            "outro"
          ],
          "frente": true,
          "dica": "'cotutela' | 'mobilidade_docente' | 'mobilidade_discente' | 'acordo_cooperacao' | 'convenio_estagio' | 'projeto_conju…"
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            "em_negociacao",
            "ativo",
            "encerrado",
            "suspenso"
          ],
          "frente": true
        },
        {
          "nome": "inicio",
          "label": "Inicio",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "beneficiarios",
          "label": "Beneficiarios",
          "tipo": "numero",
          "dica": "somado por região"
        },
        {
          "nome": "beneficiados_cotutela",
          "label": "Beneficiados cotutela",
          "tipo": "numero",
          "frente": true,
          "dica": "só quando tipo='cotutela'"
        },
        {
          "nome": "presenca_permanente",
          "label": "Presenca permanente",
          "tipo": "booleano",
          "frente": true,
          "dica": "há presença permanente na instituição parceira"
        },
        {
          "nome": "presenca_permanente_qtd",
          "label": "Presenca permanente qtd",
          "tipo": "numero",
          "frente": true,
          "dica": "quantas pessoas, quando presenca_permanente"
        },
        {
          "nome": "origem",
          "label": "Origem",
          "tipo": "select",
          "opcoes": [
            "manual",
            "pedido"
          ],
          "frente": true
        },
        {
          "nome": "ordem",
          "label": "Ordem",
          "tipo": "numero",
          "obrigatorio": true,
          "frente": true,
          "dica": "obrigatório — sem ele o documento some da lista"
        },
        {
          "nome": "beneficiados_dupla_titulacao",
          "label": "Beneficiados dupla titulacao",
          "tipo": "numero",
          "dica": "Numero de beneficiados por acordo de dupla titulacao, e correspondente inclusao de 'dupla_titulacao' no enum de 'tipo'."
        },
        {
          "nome": "fim",
          "label": "Fim",
          "tipo": "data",
          "frente": true,
          "dica": "Data de termino da vigencia ('AAAA-MM-DD')."
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "Sigla da IES brasileira detentora da parceria."
        },
        {
          "nome": "justificativa",
          "label": "Justificativa",
          "tipo": "area",
          "largo": true,
          "dica": "Justificativa da inclusao da instituicao como parceira estrategica da Rede naquele tema."
        },
        {
          "nome": "ppg",
          "label": "Ppg",
          "frente": true,
          "dica": "PPG da IES da rede que detem o acordo."
        },
        {
          "nome": "ppgs",
          "label": "Ppgs",
          "tipo": "lista",
          "frente": true,
          "dica": "PPGs vinculados ao acordo."
        },
        {
          "nome": "tema",
          "label": "Tema",
          "frente": true,
          "dica": "Tema estrategico ao qual o parceiro esta vinculado (casa com temas.nome)."
        }
      ]
    }
  },
  "diagnostico_mobilidade": {
    "titulo": "linha de base de mobilidade (2017-2024)",
    "variantes": {
      "": [
        {
          "nome": "instituicao_id",
          "label": "Instituição (IES)",
          "frente": true,
          "dica": "Sigla da IES participante da Rede"
        },
        {
          "nome": "continente",
          "label": "Continente",
          "tipo": "select",
          "opcoes": [
            "AMERICA_NORTE",
            "AMERICA_SUL",
            "EUROPA",
            "ASIA",
            "AFRICA",
            "OCEANIA"
          ],
          "frente": true,
          "dica": "AMERICA_NORTE | AMERICA_SUL | EUROPA | ASIA | AFRICA | OCEANIA"
        },
        {
          "nome": "tipo_fluxo",
          "label": "Sentido do Fluxo",
          "tipo": "select",
          "opcoes": [
            "IN",
            "OUT"
          ],
          "frente": true,
          "dica": "'IN' (entrada no Brasil) | 'OUT' (saída ao exterior)"
        },
        {
          "nome": "modalidade",
          "label": "Modalidade",
          "frente": true,
          "dica": "ex.: Doutorado Sanduíche, Professor Visitante, Capacitação Curta"
        },
        {
          "nome": "qtd_bolsas",
          "label": "Quantidade de Bolsas",
          "tipo": "numero",
          "frente": true,
          "dica": "total de bolsas agregadas (estritamente sem dados nominais)"
        },
        {
          "nome": "ano_referencia",
          "label": "Ano de Referência",
          "tipo": "numero",
          "frente": true,
          "dica": "ano entre 2017 e 2024"
        }
      ]
    }
  },
  "mobilidade": {
    "titulo": "movimentação",
    "variantes": {
      "": [
        {
          "nome": "sentido",
          "label": "Sentido",
          "frente": true,
          "dica": "'out' (brasileiro ao exterior) | 'in' (estrangeiro ao Brasil)"
        },
        {
          "nome": "vinculo",
          "label": "Vinculo",
          "tipo": "select",
          "opcoes": [
            "discente",
            "docente",
            "tecnico"
          ],
          "frente": true
        },
        {
          "nome": "modalidade",
          "label": "Modalidade",
          "tipo": "select",
          "opcoes": [
            "doutorado_sanduiche",
            "prof_visitante_senior",
            "prof_visitante_junior",
            "pos_doutorado",
            "jovem_talento",
            "missao",
            "capacitacao"
          ],
          "frente": true,
          "dica": "'doutorado_sanduiche' | 'prof_visitante_senior' | 'prof_visitante_junior' | 'pos_doutorado' | 'jovem_talento' | 'miss…"
        },
        {
          "nome": "regiao",
          "label": "Regiao",
          "tipo": "select",
          "opcoes": [
            "europa",
            "america_latina",
            "brics",
            "africa",
            "asia",
            "america_norte",
            "oceania"
          ],
          "frente": true
        },
        {
          "nome": "pais",
          "label": "Pais",
          "frente": true,
          "dica": "destino (OUT) ou origem (IN)"
        },
        {
          "nome": "ano",
          "label": "Ano",
          "tipo": "numero",
          "frente": true,
          "dica": "ano de referência"
        },
        {
          "nome": "nivel_alocacao",
          "label": "Nivel alocacao",
          "tipo": "select",
          "opcoes": [
            "comite_gestor",
            "tema",
            "projeto"
          ],
          "dica": "Nivel a que a missao esta vinculada: 'comite_gestor' | 'tema' | 'projeto', com 'tema' e 'projeto_id' quando couber."
        },
        {
          "nome": "beneficiario_id",
          "label": "Beneficiario id",
          "dica": "Id de beneficiarios da pessoa que se deslocou."
        },
        {
          "nome": "com_acordo",
          "label": "Com acordo",
          "tipo": "booleano",
          "dica": "Se o deslocamento ocorreu ao amparo de acordo formal (idealmente acompanhado de convenio_id apontando para convenios)."
        },
        {
          "nome": "data_fim",
          "label": "Data fim",
          "tipo": "data",
          "frente": true,
          "dica": "Data de termino do deslocamento."
        },
        {
          "nome": "data_inicio",
          "label": "Data inicio",
          "tipo": "data",
          "frente": true,
          "dica": "'AAAA-MM-DD' (com data_fim correspondente)."
        },
        {
          "nome": "dias",
          "label": "Dias",
          "tipo": "numero",
          "frente": true,
          "dica": "Numero de dias da missao de trabalho, entre 7 e 20."
        },
        {
          "nome": "finalidade",
          "label": "Finalidade",
          "tipo": "select",
          "opcoes": [
            "celebracao_parceria",
            "visita_tecnica",
            "visita_projeto",
            "apresentacao_resultados"
          ],
          "dica": "Finalidade da missao de trabalho ('celebracao_parceria' | 'visita_tecnica' | 'visita_projeto' | 'apresentacao_resulta…"
        },
        {
          "nome": "fonte_recurso",
          "label": "Fonte recurso",
          "tipo": "select",
          "opcoes": [
            "capes",
            "fap",
            "contrapartida",
            "outro"
          ],
          "dica": "Origem do recurso da missao: 'capes' | 'fap' | 'contrapartida' | 'outro'."
        },
        {
          "nome": "formato",
          "label": "Formato",
          "tipo": "select",
          "opcoes": [
            "presencial",
            "virtual"
          ],
          "dica": "'presencial' | 'virtual'."
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "Sigla da IES/IP a que o integrante da missao esta vinculado."
        },
        {
          "nome": "mantenedora",
          "label": "Mantenedora",
          "tipo": "area",
          "largo": true,
          "dica": "Quem custeou a mobilidade (instituicao mantenedora / agencia)."
        },
        {
          "nome": "projeto_id",
          "label": "Projeto id",
          "frente": true,
          "dica": "Id de projetos a que a missao/mobilidade se vincula."
        },
        {
          "nome": "recebe_diaria_outra_fonte",
          "label": "Recebe diaria outra fonte",
          "tipo": "booleano",
          "dica": "Declaracao de que o beneficiario nao percebe diarias da legislacao federal/estadual/municipal nem tem hospedagem, ali…"
        },
        {
          "nome": "tipo_beneficio",
          "label": "Tipo beneficio",
          "tipo": "area",
          "largo": true,
          "dica": "Tipo de beneficio concedido nas 'outras modalidades' de mobilidade, que sao cadastradas fora das listas fechadas de B…"
        },
        {
          "nome": "tipo_missao",
          "label": "Tipo missao",
          "tipo": "select",
          "opcoes": [
            "trabalho_internacional",
            "apresentacao_resultados",
            "comite_gestor"
          ],
          "dica": "trabalho_internacional | apresentacao_resultados | comite_gestor."
        },
        {
          "nome": "tema",
          "label": "Tema",
          "frente": true,
          "dica": "Tema estratégico da missão — casa com temas.nome."
        }
      ]
    }
  },
  "curriculo_internacional": {
    "titulo": "registro",
    "variantes": {
      "ies": [
        {
          "nome": "sigla",
          "label": "Sigla",
          "frente": true,
          "dica": "sigla da IES"
        },
        {
          "nome": "ppgs",
          "label": "Ppgs",
          "tipo": "lista",
          "frente": true,
          "dica": "PPGs da IES considerados nas Dimensões 3 e 4"
        }
      ],
      "disciplina": [
        {
          "nome": "nome",
          "label": "Nome da disciplina",
          "secao": "Identificação da Disciplina",
          "obrigatorio": true,
          "frente": true,
          "span": 6,
          "placeholder": "Nome completo da disciplina"
        },
        {
          "nome": "ppg",
          "label": "Programa de Pós-Graduação (PPG)",
          "obrigatorio": true,
          "frente": true,
          "span": 4,
          "placeholder": "Ex.: PPG em Engenharia Elétrica"
        },
        {
          "nome": "ies",
          "label": "IES",
          "frente": true,
          "span": 2,
          "placeholder": "Ex.: UFG"
        },
        {
          "nome": "docente_responsavel",
          "label": "Docente responsável",
          "secao": "Docência e Modalidade",
          "frente": true,
          "span": 4,
          "placeholder": "Nome do professor"
        },
        {
          "nome": "modalidade",
          "label": "Modalidade",
          "tipo": "select",
          "placeholder": "Selecione a modalidade...",
          "opcoes": [
            { "valor": "presencial", "label": "Presencial" },
            { "valor": "hibrida", "label": "Híbrida" },
            { "valor": "remota", "label": "Remota / EAD" }
          ],
          "frente": true,
          "span": 2
        },
        {
          "nome": "idioma",
          "label": "Idioma",
          "secao": "Oferta e Matrícula",
          "tipo": "select",
          "opcoes": [
            { "valor": "ingles", "label": "Inglês" },
            { "valor": "espanhol", "label": "Espanhol" },
            { "valor": "frances", "label": "Francês" },
            { "valor": "alemao", "label": "Alemão" },
            { "valor": "italiano", "label": "Italiano" },
            { "valor": "portugues", "label": "Português (PLE)" },
            { "valor": "libras", "label": "Libras" },
            { "valor": "outro", "label": "Outro idioma" }
          ],
          "frente": true,
          "span": 3
        },
        {
          "nome": "periodo",
          "label": "Período letivo",
          "frente": true,
          "span": 3,
          "placeholder": "Ex.: 2026/1",
          "dica": "Ano e semestre (ex.: 2026/1)"
        },
        {
          "nome": "carga_horaria",
          "label": "Carga horária (horas)",
          "tipo": "numero",
          "frente": true,
          "span": 3,
          "placeholder": "Ex.: 60"
        },
        {
          "nome": "discentes_matriculados",
          "label": "Discentes matriculados",
          "tipo": "numero",
          "frente": true,
          "span": 3,
          "placeholder": "Ex.: 15"
        },
        {
          "nome": "ementa_resumo",
          "label": "Resumo da ementa",
          "secao": "Ementa e Conteúdo Programático",
          "tipo": "area",
          "largo": true,
          "span": 6,
          "frente": true,
          "placeholder": "Síntese dos tópicos abordados na disciplina"
        }
      ],
      "curso": [
        {
          "nome": "nome",
          "label": "Nome do curso",
          "secao": "Identificação do Curso",
          "obrigatorio": true,
          "frente": true,
          "span": 6,
          "placeholder": "Nome completo do curso"
        },
        {
          "nome": "tipo",
          "label": "Tipo",
          "tipo": "select",
          "dica": "Tipologias da CAPES:\nIdioma Estrangeiro/IsF: Capacitação em línguas estrangeiras.\nPLE: Português para Estrangeiros (acolhimento).\nPreparatório: Suporte para PDSE / Cotutela.\nIntercultural/COIL: Aprendizagem colaborativa internacional.",
          "opcoes": [
            { "valor": "idioma_estrangeiro", "label": "Idioma Estrangeiro / IsF" },
            { "valor": "portugues_estrangeiros", "label": "Português para Estrangeiros (PLE)" },
            { "valor": "preparatorio", "label": "Preparatório (PDSE / Cotutela)" },
            { "valor": "intercultural", "label": "Interculturalidade & COIL" }
          ],
          "frente": true,
          "span": 3
        },
        {
          "nome": "idioma",
          "label": "Idioma",
          "tipo": "select",
          "opcoes": [
            { "valor": "ingles", "label": "Inglês" },
            { "valor": "espanhol", "label": "Espanhol" },
            { "valor": "frances", "label": "Francês" },
            { "valor": "alemao", "label": "Alemão" },
            { "valor": "italiano", "label": "Italiano" },
            { "valor": "portugues", "label": "Português (PLE)" },
            { "valor": "libras", "label": "Libras" },
            { "valor": "outro", "label": "Outro idioma" }
          ],
          "frente": true,
          "span": 3
        },
        {
          "nome": "ies",
          "label": "IES",
          "frente": true,
          "span": 2,
          "placeholder": "Ex.: UFG"
        },
        {
          "nome": "parceiro",
          "label": "Instituição parceira",
          "frente": true,
          "span": 4,
          "placeholder": "Nome da parceira estrangeira (se houver)"
        },
        {
          "nome": "publico_alvo",
          "label": "Público-alvo",
          "secao": "Oferta e Participação",
          "tipo": "lista",
          "frente": true,
          "span": 3,
          "placeholder": "Ex.: Discentes, Docentes"
        },
        {
          "nome": "periodo",
          "label": "Período letivo",
          "frente": true,
          "span": 3,
          "placeholder": "Ex.: 2026/1",
          "dica": "Ano e semestre (ex.: 2026/1)"
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "placeholder": "Selecione o status...",
          "opcoes": [
            { "valor": "em_andamento", "label": "Em andamento" },
            { "valor": "concluido", "label": "Concluído" },
            { "valor": "planejado", "label": "Planejado" }
          ],
          "frente": true,
          "span": 2
        },
        {
          "nome": "vagas",
          "label": "Vagas",
          "tipo": "numero",
          "frente": true,
          "span": 2
        },
        {
          "nome": "inscritos",
          "label": "Inscritos",
          "tipo": "numero",
          "frente": true,
          "span": 2
        },
        {
          "nome": "carga_horaria",
          "label": "Carga horária (horas)",
          "secao": "Características e Certificação",
          "tipo": "numero",
          "frente": true,
          "span": 2
        },
        {
          "nome": "certificacao",
          "label": "Emite certificado",
          "tipo": "booleano",
          "frente": true,
          "span": 2
        },
        {
          "nome": "compartilhado_rede",
          "label": "Compartilhado na rede",
          "tipo": "booleano",
          "frente": true,
          "span": 2
        },
        {
          "nome": "descricao",
          "label": "Descrição",
          "secao": "Ementa e Conteúdo",
          "tipo": "area",
          "largo": true,
          "span": 6,
          "frente": true,
          "placeholder": "Descrição livre dos objetivos e conteúdos do curso"
        }
      ],
      "evento": [
        {
          "nome": "titulo",
          "label": "Título do evento",
          "secao": "Identificação do Evento",
          "obrigatorio": true,
          "frente": true,
          "span": 6,
          "placeholder": "Nome ou título do evento"
        },
        {
          "nome": "tipo",
          "label": "Tipo",
          "tipo": "select",
          "opcoes": [
            "seminario",
            "congresso",
            "conferencia",
            "aula_magna",
            "coloquio",
            "workshop",
            "outro"
          ],
          "frente": true,
          "span": 4
        },
        {
          "nome": "ies",
          "label": "IES anfitriã",
          "frente": true,
          "span": 2,
          "placeholder": "Ex.: UFG"
        },
        {
          "nome": "data_inicio",
          "label": "Data de início",
          "secao": "Período e Formato",
          "tipo": "data",
          "frente": true,
          "span": 3
        },
        {
          "nome": "data_fim",
          "label": "Data de término",
          "tipo": "data",
          "frente": true,
          "span": 3
        },
        {
          "nome": "idiomas",
          "label": "Idiomas",
          "tipo": "lista",
          "frente": true,
          "span": 3,
          "placeholder": "Ex.: Português, Inglês"
        },
        {
          "nome": "transmissao_online",
          "label": "Transmissão online",
          "tipo": "booleano",
          "frente": true,
          "span": 3
        },
        {
          "nome": "publico_estimado",
          "label": "Público estimado",
          "secao": "Público e Parceiros",
          "tipo": "numero",
          "frente": true,
          "span": 3
        },
        {
          "nome": "publico_internacional",
          "label": "Público internacional",
          "tipo": "numero",
          "frente": true,
          "span": 3
        },
        {
          "nome": "paises_representados",
          "label": "Países representados",
          "tipo": "lista",
          "frente": true,
          "span": 3,
          "placeholder": "Ex.: Brasil, Portugal, França"
        },
        {
          "nome": "parceiros",
          "label": "Instituições parceiras",
          "tipo": "lista",
          "frente": true,
          "span": 3,
          "placeholder": "Ex.: UFG, USP, Univ. de Coimbra"
        },
        {
          "nome": "local",
          "label": "Local de realização",
          "secao": "Informações Complementares",
          "frente": true,
          "span": 3,
          "placeholder": "Ex.: Auditório Central"
        },
        {
          "nome": "tema_vinculado",
          "label": "Tema estratégico",
          "frente": true,
          "span": 3,
          "placeholder": "Tema da rede vinculado"
        },
        {
          "nome": "descricao",
          "label": "Descrição",
          "tipo": "area",
          "largo": true,
          "span": 6,
          "frente": true,
          "placeholder": "Informações adicionais do evento"
        },
        {
          "nome": "seminario_anual_rede",
          "label": "Seminario anual rede",
          "tipo": "booleano",
          "dica": "Marca, no registro 'evento', que aquele evento cumpre a obrigacao do seminario anual da Rede (com o ano de referencia)."
        },
        {
          "nome": "tema",
          "label": "Tema",
          "frente": true,
          "dica": "Tema estratégico do registro — casa com temas.nome."
        }
      ]
    }
  },
  "setor_nao_academico": {
    "titulo": "parceria",
    "variantes": {
      "": [
        {
          "nome": "nome_organizacao",
          "label": "Nome organizacao",
          "frente": true,
          "dica": "nome do parceiro"
        },
        {
          "nome": "tipo_parceiro",
          "label": "Tipo parceiro",
          "tipo": "select",
          "opcoes": [
            "empresa",
            "governo",
            "orgao_publico",
            "sociedade_civil",
            "polo_desenvolvimento",
            "instituicao_cultural",
            "organismo_internacional"
          ],
          "frente": true,
          "dica": "empresa | governo | orgao_publico | sociedade_civil | polo_desenvolvimento | instituicao_cultural | organismo_interna…"
        },
        {
          "nome": "pais",
          "label": "Pais",
          "frente": true,
          "dica": "país — pode ser Brasil"
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da IES envolvida"
        },
        {
          "nome": "tema",
          "label": "Tema",
          "frente": true,
          "dica": "casa com temas.nome"
        },
        {
          "nome": "justificativa",
          "label": "Justificativa",
          "tipo": "area",
          "largo": true,
          "dica": "por que a parceria existe"
        },
        {
          "nome": "foco",
          "label": "Foco",
          "tipo": "select",
          "opcoes": [
            "ensino",
            "pesquisa",
            "extensao",
            "inovacao",
            "empreendedorismo",
            "economia_criativa",
            "sustentabilidade"
          ],
          "frente": true
        },
        {
          "nome": "resultado",
          "label": "Resultado",
          "dica": "o que a parceria produziu"
        },
        {
          "nome": "destaque_impacto",
          "label": "Destaque impacto",
          "tipo": "booleano",
          "dica": "marca os casos de impacto a relatar"
        },
        {
          "nome": "evidencia",
          "label": "Evidencia",
          "dica": "comprovação"
        },
        {
          "nome": "situacao",
          "label": "Situacao",
          "tipo": "select",
          "opcoes": [
            "prospeccao",
            "ativa",
            "encerrada"
          ],
          "frente": true
        }
      ]
    }
  },
  "producao_cientifica": {
    "titulo": "produção",
    "variantes": {
      "": [
        {
          "nome": "titulo",
          "label": "Título da Produção",
          "frente": true,
          "dica": "Título do artigo, livro, capítulo ou produção intelectual"
        },
        {
          "nome": "tipo",
          "label": "Tipo",
          "tipo": "select",
          "opcoes": [
            "artigo",
            "capitulo",
            "anais",
            "livro",
            "tecnica"
          ],
          "frente": true
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            "validado",
            "pendente",
            "contestado"
          ],
          "frente": true
        },
        {
          "nome": "tema",
          "label": "Tema",
          "frente": true,
          "dica": "nome do tema — casa com temas.nome;"
        },
        {
          "nome": "projeto_id",
          "label": "Projeto id",
          "frente": true,
          "dica": "projeto vinculado"
        },
        {
          "nome": "projeto_nome",
          "label": "Projeto nome",
          "frente": true,
          "dica": "projeto vinculado"
        },
        {
          "nome": "fonte",
          "label": "Veículo / Periódico / Fonte",
          "frente": true,
          "dica": "Nome da revista, periódico, editora ou veículo de publicação"
        },
        {
          "nome": "cita_capes",
          "label": "Cita capes",
          "tipo": "select",
          "opcoes": [
            "cita",
            "nao_cita",
            "indefinida"
          ],
          "frente": true,
          "dica": "'cita' | 'nao_cita' | 'indefinida' — Portaria 206/2018"
        },
        {
          "nome": "ods",
          "label": "Ods",
          "tipo": "lista",
          "numerico": true,
          "frente": true,
          "dica": "1..17"
        },
        {
          "nome": "acesso_aberto",
          "label": "Acesso aberto",
          "tipo": "booleano",
          "frente": true,
          "dica": "Indica se o artigo foi publicado em revista de acesso aberto, que a norma estabelece como forma preferencial para a p…"
        },
        {
          "nome": "categoria_indicacao",
          "label": "Categoria indicacao",
          "tipo": "select",
          "opcoes": [
            "significativa",
            "impacto_sociedade"
          ],
          "dica": "significativa | impacto_sociedade, com o parceiro do setor nao academico quando for impacto_sociedade."
        },
        {
          "nome": "descricao",
          "label": "Descricao",
          "tipo": "area",
          "largo": true,
          "dica": "Descricao da producao intelectual."
        },
        {
          "nome": "destaque_impacto_sociedade",
          "label": "Destaque impacto sociedade",
          "tipo": "booleano",
          "dica": "Marca a producao como uma das ate 3 producoes por IES de destaque de impacto na sociedade envolvendo parceria com set…"
        },
        {
          "nome": "ies",
          "label": "IES",
          "tipo": "select",
          "frente": true,
          "placeholder": "Selecione a IES…",
          "dica": "IES da rede a que a producao e atribuida (a que a cadastrou)."
        },
        {
          "nome": "ies_indicante",
          "label": "Ies indicante",
          "tipo": "area",
          "largo": true,
          "dica": "Sigla da IES que indicou a producao (distinta das IES dos autores)."
        },
        {
          "nome": "impactos_obtidos_esperados",
          "label": "Impactos obtidos esperados",
          "dica": "Impactos obtidos ou esperados da producao."
        },
        {
          "nome": "indicada_merito",
          "label": "Indicada merito",
          "tipo": "booleano",
          "dica": "Marca a publicacao como uma das producoes de destaque indicadas pela Rede (ate 3 por tema, teto por porte da Rede, ma…"
        },
        {
          "nome": "numero_processo_capes",
          "label": "Numero processo capes",
          "dica": "Numero do processo Capes que a citacao de agradecimento tem de mencionar quando a producao decorre de PROJETO (redaca…"
        },
        {
          "nome": "resultados_obtidos_esperados",
          "label": "Resultados obtidos esperados",
          "dica": "Resultados obtidos ou esperados da producao."
        },
        {
          "nome": "author_ids",
          "label": "Author ids",
          "dica": "Coluna Author(s) ID — ids Scopus separados por ;"
        },
        {
          "nome": "molecular_sequence_numbers",
          "label": "Molecular sequence numbers",
          "dica": "Sequências moleculares citadas"
        },
        {
          "nome": "chemicals_cas",
          "label": "Chemicals cas",
          "dica": "Substâncias e números CAS"
        },
        {
          "nome": "tradenames",
          "label": "Tradenames",
          "dica": "Nomes comerciais citados"
        },
        {
          "nome": "manufacturers",
          "label": "Manufacturers",
          "dica": "Fabricantes citados"
        },
        {
          "nome": "references",
          "label": "References",
          "frente": true,
          "dica": "Lista de referências"
        },
        {
          "nome": "sponsors",
          "label": "Sponsors",
          "dica": "Patrocinadores do evento"
        },
        {
          "nome": "conference_code",
          "label": "Conference code",
          "dica": "Código do evento"
        },
        {
          "nome": "coden",
          "label": "Coden",
          "dica": "CODEN"
        },
        {
          "nome": "eid",
          "label": "Eid",
          "dica": "Identificador Scopus — chave natural, usado como id do documento na importação"
        }
      ]
    }
  },
  "beneficiarios": {
    "titulo": "beneficiário",
    "variantes": {
      "": [
        {
          "nome": "nome",
          "label": "Nome",
          "frente": true,
          "dica": "nome completo"
        },
        {
          "nome": "vinculo",
          "label": "Vinculo",
          "tipo": "select",
          "opcoes": [
            "docente",
            "discente",
            "tecnico",
            "externo"
          ],
          "frente": true,
          "dica": "'docente' | 'discente' | 'tecnico' | 'externo' — relação com a IES"
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da instituição"
        },
        {
          "nome": "ppg",
          "label": "Ppg",
          "frente": true,
          "dica": "programa de pós-graduação a que pertence"
        },
        {
          "nome": "genero",
          "label": "Genero",
          "tipo": "select",
          "opcoes": [
            "masculino",
            "feminino",
            "outro",
            "nao_informado"
          ],
          "frente": true
        },
        {
          "nome": "pcd",
          "label": "Pcd",
          "tipo": "select",
          "opcoes": [
            "fisica",
            "visual",
            "auditiva",
            "intelectual",
            "multipla"
          ],
          "frente": true
        },
        {
          "nome": "faixa_socioeconomica",
          "label": "Faixa socioeconomica",
          "tipo": "select",
          "opcoes": [
            "A",
            "B",
            "C",
            "D-E"
          ]
        },
        {
          "nome": "ordem",
          "label": "Ordem",
          "tipo": "numero",
          "frente": true,
          "dica": "opcional"
        },
        {
          "nome": "aposentado",
          "label": "Aposentado",
          "tipo": "booleano",
          "dica": "{ aposentado (bool), integra_corpo_docente_ppg (bool), afastamento_formal_arquivo, afastamento_inicio, afastamento_fi…"
        },
        {
          "nome": "cpf",
          "label": "Cpf",
          "tipo": "area",
          "largo": true,
          "dica": "CPF do outorgado (ou documento de identificacao estrangeiro, quando nao houver CPF)."
        },
        {
          "nome": "data_nascimento",
          "label": "Data nascimento",
          "tipo": "data",
          "dica": "Data de nascimento ('AAAA-MM-DD')."
        },
        {
          "nome": "email",
          "label": "Email",
          "tipo": "area",
          "largo": true,
          "frente": true,
          "dica": "E-mail do beneficiario, que a norma trata como domicilio eletronico para intimacao e notificacao administrativa."
        },
        {
          "nome": "endereco_brasil",
          "label": "Endereco brasil",
          "dica": "Enderecos residencial e profissional no Brasil: {logradouro, numero, complemento, cidade, uf, cep, tipo: residencial|…"
        },
        {
          "nome": "instituicao_exterior",
          "label": "Instituicao exterior",
          "tipo": "area",
          "largo": true,
          "dica": "Instituicao estrangeira de vinculo do beneficiario (e pais)."
        },
        {
          "nome": "nacionalidade",
          "label": "Nacionalidade",
          "tipo": "area",
          "largo": true,
          "dica": "Nacionalidade do outorgado, campo do cabecalho de todos os termos de outorga."
        },
        {
          "nome": "orcid_id",
          "label": "Orcid id",
          "frente": true,
          "dica": "Identificador ORCiD (e lattes_id/URL) como STRING, nao boolean."
        },
        {
          "nome": "pais_residencia",
          "label": "Pais residencia",
          "tipo": "area",
          "largo": true,
          "dica": "Pais de residencia e instituicao de vinculo no exterior do beneficiario."
        },
        {
          "nome": "passaporte",
          "label": "Passaporte",
          "tipo": "area",
          "largo": true,
          "dica": "Numero do passaporte, exigido no termo quando o outorgado e estrangeiro."
        },
        {
          "nome": "raca_cor",
          "label": "Raca cor",
          "tipo": "area",
          "largo": true,
          "dica": "Origem etnica / raca-cor autodeclarada."
        },
        {
          "nome": "regime_vinculo",
          "label": "Regime vinculo",
          "tipo": "select",
          "opcoes": [
            "efetivo_permanente",
            "substituto",
            "visitante",
            "voluntario",
            "temporario",
            "aposentado"
          ],
          "dica": "Regime do vinculo empregaticio com a IES: 'efetivo_permanente'|'substituto'|'visitante'|'voluntario'|'temporario'|'ap…"
        },
        {
          "nome": "lattes_id",
          "label": "Lattes id",
          "frente": true,
          "dica": "Chave de integração."
        },
        {
          "nome": "codigo_sucupira_ppg",
          "label": "Codigo sucupira ppg",
          "dica": "Chave de integração."
        },
        {
          "nome": "cadastro_completo",
          "label": "Cadastro completo",
          "tipo": "booleano",
          "frente": true,
          "dica": "false enquanto o titular não revisou a ficha."
        },
        {
          "nome": "origem",
          "label": "Origem",
          "frente": true,
          "dica": "'pedido' quando a ficha nasceu de um pedido — hoje a única porta de entrada."
        },
        {
          "nome": "criado_por_pedido",
          "label": "Criado por pedido",
          "dica": "id do pedido que criou a ficha."
        }
      ]
    }
  },
  "bolsas": {
    "titulo": "bolsa",
    "variantes": {
      "": [
        {
          "nome": "origem_registro",
          "label": "Origem do Registro",
          "tipo": "select",
          "opcoes": [
            "MANUAL_EXTERNO",
            "SISTEMA_PEDIDOS"
          ],
          "frente": true,
          "dica": "'MANUAL_EXTERNO' (implementada fora do sistema) | 'SISTEMA_PEDIDOS' (automática via pedidos)"
        },
        {
          "nome": "beneficiario_nome",
          "label": "Nome do Beneficiário",
          "frente": true,
          "dica": "Nome completo do bolsista (obrigatório na execução)"
        },
        {
          "nome": "beneficiario_id",
          "label": "Beneficiario id",
          "dica": "id de beneficiarios — quem recebe"
        },
        {
          "nome": "tipo",
          "label": "Tipo",
          "frente": true,
          "dica": "modalidade (ex.: Doutorado Sanduíche, Pós-doc, Iniciação Científica)"
        },
        {
          "nome": "data_inicio",
          "label": "Data inicio",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "data_fim",
          "label": "Data fim",
          "tipo": "data",
          "frente": true,
          "dica": "'AAAA-MM-DD' — vazio enquanto vigente sem prazo definido"
        },
        {
          "nome": "agencia",
          "label": "Agencia",
          "dica": "opcional — CAPES, CNPq, FAPEG…"
        },
        {
          "nome": "ambito",
          "label": "Ambito",
          "tipo": "select",
          "opcoes": [
            "comite_gestor",
            "tema",
            "projeto"
          ],
          "dica": "'comite_gestor' | 'tema' | 'projeto', mais tema (nome) ou projeto_id conforme o caso."
        },
        {
          "nome": "data_chegada_destino",
          "label": "Data chegada destino",
          "tipo": "data",
          "dica": "Data efetiva de chegada ao pais de destino ('AAAA-MM-DD'), mais data_partida."
        },
        {
          "nome": "data_prevista_defesa",
          "label": "Data prevista defesa",
          "tipo": "data",
          "dica": "Data prevista para a defesa da tese/dissertacao no Brasil."
        },
        {
          "nome": "data_primeira_matricula",
          "label": "Data primeira matricula",
          "tipo": "data",
          "dica": "Data da primeira matricula do bolsista no curso (mestrado/doutorado/graduacao) no Brasil ou no exterior."
        },
        {
          "nome": "data_retorno_brasil",
          "label": "Data retorno brasil",
          "tipo": "data",
          "dica": "Data de chegada de volta ao Brasil (bolsa exterior) ou ao pais de origem (estrangeiro no Brasil)."
        },
        {
          "nome": "destino",
          "label": "Destino",
          "tipo": "select",
          "opcoes": [
            "exterior",
            "brasil"
          ],
          "frente": true,
          "dica": "Indica se a concessao segue a tabela do Anexo VI (bolsa no exterior) ou a do Anexo VII (bolsa no Brasil, para residen…"
        },
        {
          "nome": "edital_interno_id",
          "label": "Edital interno id",
          "dica": "Id do processo seletivo interno que originou a concessao."
        },
        {
          "nome": "exercicio",
          "label": "Exercicio",
          "tipo": "numero",
          "frente": true,
          "dica": "Exercicio financeiro (ano) ao qual a bolsa/mensalidade esta alocada."
        },
        {
          "nome": "idioma_atividades",
          "label": "Idioma atividades",
          "dica": "Lingua estrangeira em que o bolsista vai atuar no destino - e o campo preenchido no corpo das tres declaracoes de flu…"
        },
        {
          "nome": "ies_anfitria",
          "label": "Ies anfitria",
          "tipo": "area",
          "largo": true,
          "frente": true,
          "dica": "Sigla da IES/IP da Rede que recebe ou indica o bolsista."
        },
        {
          "nome": "instituicao_destino",
          "label": "Instituicao destino",
          "tipo": "area",
          "largo": true,
          "dica": "{nome, pais, cidade_campus, alto_custo}."
        },
        {
          "nome": "interacoes_previas_coorientador",
          "label": "Interacoes previas coorientador",
          "tipo": "lista",
          "dica": "Lista das interacoes previas que o coorientador no exterior precisa declarar: 'reunioes_trabalho_pesquisa', 'entrevis…"
        },
        {
          "nome": "moeda",
          "label": "Moeda",
          "tipo": "area",
          "largo": true,
          "dica": "Moeda de pagamento dos beneficios, determinada pelo pais de destino (USD, EUR, GBP, CAD, AUD, JPY, SEK, DKK, NOK, CHF…"
        },
        {
          "nome": "pais_destino",
          "label": "Pais destino",
          "tipo": "area",
          "largo": true,
          "frente": true,
          "dica": "Pais (e cidade) de destino da bolsa no exterior, ou pais de residencia de origem no caso das bolsas destino Brasil."
        },
        {
          "nome": "projeto_id",
          "label": "Projeto id",
          "frente": true,
          "dica": "Id de projetos ao qual a concessao esta vinculada."
        },
        {
          "nome": "situacao",
          "label": "Situacao",
          "tipo": "select",
          "opcoes": [
            "implementada",
            "suspensa",
            "cancelada",
            "desistencia",
            "retorno_antecipado",
            "encerrada",
            "prestacao_pendente"
          ],
          "frente": true,
          "dica": "Estado juridico da concessao: implementada | suspensa | cancelada | desistencia | retorno_antecipado | encerrada | pr…"
        },
        {
          "nome": "tema",
          "label": "Tema",
          "frente": true,
          "dica": "Tema estratégico da concessão — casa com temas.nome."
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da IES da Rede a que a concessão pertence."
        }
      ]
    }
  },
  "propriedade_intelectual": {
    "titulo": "ativo de PI",
    "variantes": {
      "": [
        {
          "nome": "tipo",
          "label": "Tipo",
          "tipo": "select",
          "opcoes": [
            "patente_invencao",
            "modelo_utilidade",
            "desenho_industrial",
            "programa_computador",
            "cultivar",
            "topografia",
            "marca"
          ],
          "frente": true
        },
        {
          "nome": "titulo",
          "label": "Titulo",
          "frente": true,
          "dica": "título do ativo"
        },
        {
          "nome": "numero_deposito",
          "label": "Numero deposito",
          "frente": true,
          "dica": "número do depósito"
        },
        {
          "nome": "data_deposito",
          "label": "Data deposito",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "orgao",
          "label": "Orgao",
          "frente": true,
          "dica": "INPI, EPO, USPTO…"
        },
        {
          "nome": "pais",
          "label": "Pais",
          "frente": true,
          "dica": "país do depósito"
        },
        {
          "nome": "projeto_id",
          "label": "Projeto id",
          "frente": true,
          "dica": "id de projetos"
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            "depositado",
            "concedido",
            "licenciado",
            "comercializado"
          ],
          "frente": true
        },
        {
          "nome": "vantagens_auferidas",
          "label": "Vantagens auferidas",
          "dica": "retorno obtido"
        },
        {
          "nome": "data_comunicacao_capes",
          "label": "Data comunicacao capes",
          "tipo": "data",
          "dica": "'AAAA-MM-DD' — comunicação do depósito"
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da IES titular na Rede."
        }
      ]
    }
  },
  "comunicacao": {
    "titulo": "divulgação",
    "variantes": {
      "": [
        {
          "nome": "tipo",
          "label": "Tipo",
          "tipo": "select",
          "opcoes": [
            "noticia",
            "post_social",
            "video",
            "podcast",
            "materia",
            "newsletter",
            "infografico",
            "outro"
          ],
          "frente": true
        },
        {
          "nome": "idioma",
          "label": "Idioma",
          "tipo": "select",
          "opcoes": [
            "portugues",
            "ingles",
            "espanhol",
            "frances",
            "alemao",
            "bilingue"
          ],
          "frente": true
        },
        {
          "nome": "canal",
          "label": "Canal",
          "frente": true,
          "dica": "mídia de veiculação"
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla;"
        },
        {
          "nome": "link",
          "label": "Link",
          "frente": true,
          "dica": "URL (só http(s))"
        },
        {
          "nome": "autor",
          "label": "Autor",
          "frente": true,
          "dica": "livre"
        },
        {
          "nome": "destaque",
          "label": "Destaque",
          "tipo": "booleano",
          "frente": true,
          "dica": "destaca no feed"
        },
        {
          "nome": "cita_capes",
          "label": "Cita capes",
          "tipo": "booleano",
          "frente": true,
          "dica": "Se a peca de divulgacao faz referencia ao financiamento concedido pela CAPES."
        }
      ]
    }
  },
  "comunicacao_ppgs": {
    "titulo": "página de PPG",
    "variantes": {
      "": [
        {
          "nome": "ppg",
          "label": "Nome do PPG",
          "obrigatorio": true,
          "frente": true,
          "span": 3,
          "placeholder": "Ex.: PPG em Engenharia Elétrica"
        },
        {
          "nome": "ies",
          "label": "IES",
          "tipo": "select",
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "placeholder": "Selecione a IES…"
        },
        {
          "nome": "nota",
          "label": "Nota do PPG",
          "tipo": "numero",
          "obrigatorio": true,
          "frente": true,
          "span": 1,
          "placeholder": "3 a 7",
          "dica": "Nota CAPES (3, 4, 5, 6 ou 7)"
        },
        {
          "nome": "idiomas",
          "label": "Idioma",
          "tipo": "lista",
          "frente": true,
          "span": 3,
          "placeholder": "Ex.: Inglês, Espanhol",
          "dica": "Idiomas em que a página está disponível"
        },
        {
          "nome": "link",
          "label": "Link da página traduzida",
          "tipo": "url",
          "frente": true,
          "span": 4,
          "placeholder": "https://..."
        },
        {
          "nome": "traducao_verificada_em",
          "label": "Data da verificação",
          "tipo": "data",
          "frente": true,
          "span": 2
        }
      ]
    }
  },
  "riscos": {
    "titulo": "risco",
    "variantes": {
      "": [
        {
          "nome": "titulo",
          "label": "Titulo",
          "frente": true,
          "dica": "título"
        },
        {
          "nome": "descricao",
          "label": "Descricao",
          "tipo": "area",
          "largo": true,
          "dica": "descrição"
        },
        {
          "nome": "probabilidade",
          "label": "Probabilidade",
          "tipo": "select",
          "opcoes": [
            "alta",
            "media",
            "baixa"
          ],
          "frente": true
        },
        {
          "nome": "impacto",
          "label": "Impacto",
          "tipo": "select",
          "opcoes": [
            "alto",
            "medio",
            "baixo"
          ],
          "frente": true
        },
        {
          "nome": "mitigacao",
          "label": "Mitigacao",
          "tipo": "area",
          "largo": true,
          "dica": "ação de mitigação"
        },
        {
          "nome": "responsavel",
          "label": "Responsavel",
          "frente": true,
          "dica": "responsável"
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            "aberto",
            "mitigado",
            "fechado"
          ],
          "frente": true
        },
        {
          "nome": "ordem",
          "label": "Ordem",
          "tipo": "numero",
          "frente": true,
          "dica": "opcional"
        },
        {
          "nome": "data_identificacao",
          "label": "Data identificacao",
          "tipo": "data",
          "dica": "Data de identificacao do risco e data_revisao/proxima_revisao."
        }
      ]
    }
  },
  "afastamentos": {
    "titulo": "afastamento",
    "variantes": {
      "": [
        {
          "nome": "vinculo_tipo",
          "label": "Vinculo tipo",
          "tipo": "select",
          "opcoes": [
            "bolsa",
            "beneficiario",
            "projeto"
          ],
          "frente": true
        },
        {
          "nome": "vinculo_id",
          "label": "Vinculo id",
          "dica": "id do registro"
        },
        {
          "nome": "motivo",
          "label": "Motivo",
          "tipo": "select",
          "opcoes": [
            "evento_academico",
            "pessoal",
            "pesquisa_campo",
            "escrita_tese_brasil",
            "viagem_plano_estudos",
            "viagem_nao_relacionada"
          ],
          "frente": true
        },
        {
          "nome": "destino",
          "label": "Destino",
          "frente": true,
          "dica": "cidade/país"
        },
        {
          "nome": "data_inicio",
          "label": "Data inicio",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "data_fim",
          "label": "Data fim",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "data_solicitacao",
          "label": "Data solicitacao",
          "tipo": "data",
          "dica": "'AAAA-MM-DD' — 30 dias de antecedência"
        },
        {
          "nome": "autorizacao_capes",
          "label": "Autorizacao capes",
          "tipo": "select",
          "opcoes": [
            "nao_requerida",
            "solicitada",
            "autorizada",
            "negada"
          ],
          "frente": true
        },
        {
          "nome": "projeto_id",
          "label": "Projeto id",
          "frente": true,
          "dica": "Id de projetos a que o afastamento se vincula."
        },
        {
          "nome": "tema",
          "label": "Tema",
          "frente": true,
          "dica": "Tema estratégico — casa com temas.nome."
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da IES de vínculo de quem se afastou."
        }
      ]
    }
  },
  "bolsas_cotas": {
    "titulo": "cota de bolsa",
    "variantes": {
      "": [
        {
          "nome": "ano",
          "label": "Ano",
          "tipo": "numero",
          "frente": true,
          "dica": "exercício financeiro (ano), o mesmo de orcamento.exercicio"
        },
        {
          "nome": "modalidade",
          "label": "Modalidade",
          "frente": true,
          "dica": "modalidade da bolsa"
        },
        {
          "nome": "destino",
          "label": "Destino",
          "tipo": "select",
          "opcoes": [
            "exterior",
            "brasil"
          ],
          "frente": true,
          "dica": "exterior (Anexo VI) | brasil (Anexo VII)"
        },
        {
          "nome": "duracao_meses",
          "label": "Duracao meses",
          "tipo": "numero",
          "dica": "vigência prevista"
        },
        {
          "nome": "quantidade",
          "label": "Quantidade",
          "tipo": "numero",
          "frente": true,
          "dica": "número de bolsas da cota"
        },
        {
          "nome": "valor_unitario",
          "label": "Valor unitario",
          "tipo": "moeda",
          "frente": true,
          "dica": "valor por bolsa"
        },
        {
          "nome": "valor_total",
          "label": "Valor total",
          "tipo": "moeda",
          "frente": true,
          "dica": "valor da cota"
        },
        {
          "nome": "valor_original_aprovado",
          "label": "Valor original aprovado",
          "tipo": "moeda",
          "dica": "valor congelado na aprovação — base do teto de 30% de remanejamento"
        },
        {
          "nome": "alocacao_instancia",
          "label": "Alocacao instancia",
          "tipo": "select",
          "opcoes": [
            "comite_gestor",
            "tema",
            "projeto"
          ],
          "frente": true
        },
        {
          "nome": "alocacao_tema",
          "label": "Alocacao tema",
          "dica": "casa com temas.nome"
        },
        {
          "nome": "alocacao_projeto_id",
          "label": "Alocacao projeto id",
          "dica": "id de projetos"
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla"
        },
        {
          "nome": "tema",
          "label": "Tema",
          "frente": true,
          "dica": "Tema estratégico da cota — casa com temas.nome."
        },
        {
          "nome": "projeto_id",
          "label": "Projeto id",
          "frente": true,
          "dica": "Id de projetos da cota."
        }
      ]
    }
  },
  "editais_internos": {
    "titulo": "edital interno",
    "variantes": {
      "": [
        {
          "nome": "numero",
          "label": "Numero",
          "frente": true,
          "dica": "número do edital interno"
        },
        {
          "nome": "titulo",
          "label": "Titulo",
          "frente": true,
          "dica": "título"
        },
        {
          "nome": "ies_emissora",
          "label": "Ies emissora",
          "frente": true,
          "dica": "sigla"
        },
        {
          "nome": "nivel_alocacao",
          "label": "Nivel alocacao",
          "tipo": "select",
          "opcoes": [
            "comite_gestor",
            "tema",
            "projeto"
          ]
        },
        {
          "nome": "tema",
          "label": "Tema",
          "frente": true,
          "dica": "casa com temas.nome"
        },
        {
          "nome": "projeto_id",
          "label": "Projeto id",
          "frente": true,
          "dica": "id de projetos"
        },
        {
          "nome": "modalidades",
          "label": "Modalidades",
          "tipo": "lista",
          "frente": true,
          "dica": "modalidades de bolsa ofertadas"
        },
        {
          "nome": "vagas",
          "label": "Vagas",
          "tipo": "numero",
          "frente": true,
          "dica": "total de vagas"
        },
        {
          "nome": "criterios_merito",
          "label": "Criterios merito",
          "dica": "critérios de seleção publicados"
        },
        {
          "nome": "criterios_inelegibilidade",
          "label": "Criterios inelegibilidade",
          "dica": "quem não pode concorrer"
        },
        {
          "nome": "canais_divulgacao",
          "label": "Canais divulgacao",
          "tipo": "lista",
          "dica": "onde foi divulgado — prova a ampla divulgação"
        },
        {
          "nome": "data_publicacao",
          "label": "Data publicacao",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "link",
          "label": "Link",
          "frente": true,
          "dica": "URL do edital publicado"
        },
        {
          "nome": "arquivo_edital",
          "label": "Arquivo edital",
          "tipo": "arquivo",
          "dica": "PDF do edital"
        },
        {
          "nome": "data_resultado",
          "label": "Data resultado",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "prazo_recurso",
          "label": "Prazo recurso",
          "tipo": "data"
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da IES dona do processo seletivo."
        }
      ]
    }
  },
  "documentos": {
    "titulo": "documento",
    "variantes": {
      "": [
        {
          "nome": "escopo",
          "label": "Escopo",
          "tipo": "select",
          "opcoes": [
            "ies",
            "bolsa",
            "projeto",
            "rede"
          ],
          "frente": true
        },
        {
          "nome": "vinculo_id",
          "label": "Vinculo id",
          "frente": true,
          "dica": "id do registro a que o documento pertence"
        },
        {
          "nome": "tipo",
          "label": "Tipo",
          "tipo": "select",
          "opcoes": [
            "oficio_autoridade_maxima",
            "plano_estrategico_internacionalizacao",
            "formulario_ingles",
            "carta_apoio_fap",
            "comprovante_chegada",
            "apolice_seguro",
            "comprovante_matricula",
            "comprovante_retorno",
            "relatorio_final",
            "certidao_movimentos_migratorios",
            "diploma",
            "parecer_orientador",
            "outro"
          ],
          "frente": true,
          "dica": "oficio_autoridade_maxima | plano_estrategico_internacionalizacao | formulario_ingles | carta_apoio_fap | comprovante_…"
        },
        {
          "nome": "etapa",
          "label": "Etapa",
          "tipo": "select",
          "opcoes": [
            "inscricao",
            "implementacao",
            "chegada",
            "retorno",
            "intersticio",
            "renovacao"
          ],
          "frente": true
        },
        {
          "nome": "obrigatorio_para",
          "label": "Obrigatorio para",
          "tipo": "select",
          "opcoes": [
            "coordenadora",
            "associada",
            "todas"
          ],
          "frente": true
        },
        {
          "nome": "prazo",
          "label": "Prazo",
          "tipo": "data",
          "frente": true,
          "dica": "'AAAA-MM-DD' — data-limite de envio"
        },
        {
          "nome": "data_envio",
          "label": "Data envio",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            "pendente",
            "enviado",
            "aceito",
            "recusado"
          ],
          "frente": true
        },
        {
          "nome": "arquivo",
          "label": "Arquivo",
          "tipo": "arquivo",
          "frente": true,
          "dica": "PDF comprobatório"
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da IES a que o documento comprobatório pertence."
        }
      ]
    }
  },
  "relatorios": {
    "titulo": "relatório",
    "variantes": {
      "": [
        {
          "nome": "tipo",
          "label": "Tipo",
          "tipo": "select",
          "opcoes": [
            "relatorio_anual",
            "avaliacao_intermediaria",
            "avaliacao_final",
            "relatorio_tecnico_parcial",
            "relatorio_tecnico_final",
            "prestacao_contas_anual",
            "prestacao_contas_final",
            "solicitacao_avulsa"
          ],
          "frente": true,
          "dica": "relatorio_anual | avaliacao_intermediaria | avaliacao_final | relatorio_tecnico_parcial | relatorio_tecnico_final | p…"
        },
        {
          "nome": "escopo",
          "label": "Escopo",
          "tipo": "select",
          "opcoes": [
            "rede",
            "ies",
            "tema",
            "projeto",
            "bolsa"
          ],
          "frente": true
        },
        {
          "nome": "vinculo_id",
          "label": "Vinculo id",
          "frente": true,
          "dica": "id do registro a que a entrega se refere"
        },
        {
          "nome": "ano_referencia",
          "label": "Ano referencia",
          "tipo": "numero",
          "frente": true,
          "dica": "exercício coberto"
        },
        {
          "nome": "prazo",
          "label": "Prazo",
          "tipo": "data",
          "frente": true,
          "dica": "'AAAA-MM-DD' — data-limite."
        },
        {
          "nome": "data_envio",
          "label": "Data envio",
          "tipo": "data"
        },
        {
          "nome": "protocolo_sei",
          "label": "Protocolo sei",
          "dica": "número do protocolo"
        },
        {
          "nome": "arquivo",
          "label": "Arquivo",
          "tipo": "arquivo",
          "dica": "PDF do relatório"
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            "pendente",
            "enviado",
            "em_analise",
            "aprovado",
            "com_pendencia"
          ],
          "frente": true
        },
        {
          "nome": "justificativa_nao_execucao",
          "label": "Justificativa nao execucao",
          "tipo": "area",
          "largo": true,
          "dica": "Texto fundamentado, exigido quando a rede não atinge 80% das metas do Plano de Ação no período avaliado."
        },
        {
          "nome": "parecer_capes",
          "label": "Parecer capes",
          "tipo": "area",
          "largo": true,
          "dica": "retorno da CAPES"
        },
        {
          "nome": "pendencias",
          "label": "Pendencias",
          "dica": "o que ficou pendente"
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da IES responsável pela entrega."
        }
      ]
    }
  },
  "termos": {
    "titulo": "termo",
    "variantes": {
      "": [
        {
          "nome": "tipo",
          "label": "Tipo",
          "tipo": "select",
          "opcoes": [
            "adesao_coordenadora",
            "adesao_associada",
            "outorga_projeto",
            "outorga_bolsista_exterior",
            "outorga_bolsista_brasil",
            "outorga_rede"
          ],
          "frente": true,
          "dica": "adesao_coordenadora (Anexo VIII) | adesao_associada (IX) | outorga_projeto (X) | outorga_bolsista_exterior (XI) | out…"
        },
        {
          "nome": "numero_processo",
          "label": "Numero processo",
          "frente": true,
          "dica": "número do processo SEI"
        },
        {
          "nome": "parte_tipo",
          "label": "Parte tipo",
          "tipo": "select",
          "opcoes": [
            "ies",
            "beneficiario",
            "projeto"
          ],
          "frente": true,
          "dica": "ies | beneficiario | projeto — a quem o termo se refere"
        },
        {
          "nome": "parte_id",
          "label": "Parte id",
          "frente": true,
          "dica": "sigla da IES, id de beneficiarios ou de projetos"
        },
        {
          "nome": "data_assinatura",
          "label": "Data assinatura",
          "tipo": "data",
          "frente": true,
          "dica": "'AAAA-MM-DD' — marco dos prazos"
        },
        {
          "nome": "local_assinatura",
          "label": "Local assinatura",
          "dica": "cidade"
        },
        {
          "nome": "vigencia_inicio",
          "label": "Vigencia inicio",
          "tipo": "data"
        },
        {
          "nome": "vigencia_fim",
          "label": "Vigencia fim",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "data_envio_capes",
          "label": "Data envio capes",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "arquivo_assinado",
          "label": "Arquivo assinado",
          "tipo": "arquivo",
          "frente": true,
          "dica": "PDF assinado"
        },
        {
          "nome": "codigo_validacao_capes",
          "label": "Codigo validacao capes",
          "dica": "código de validação do documento"
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            "pendente",
            "assinado",
            "enviado",
            "vigente",
            "encerrado"
          ],
          "frente": true
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da IES signatária."
        }
      ]
    }
  },
  "despesas": {
    "titulo": "despesa",
    "variantes": {
      "": [
        {
          "nome": "data_despesa",
          "label": "Data despesa",
          "tipo": "data",
          "frente": true,
          "dica": "'AAAA-MM-DD' - data do gasto conforme o comprovante."
        },
        {
          "nome": "declaracao_ausencia_parentesco",
          "label": "Declaracao ausencia parentesco",
          "tipo": "booleano",
          "dica": "Registro de que o favorecido nao e conjuge, companheiro ou parente ate o terceiro grau do coordenador, nem empresa em…"
        },
        {
          "nome": "forma_pagamento",
          "label": "Forma pagamento",
          "tipo": "select",
          "opcoes": [
            "compra_credito",
            "saque",
            "boleto_gru",
            "ted"
          ],
          "frente": true,
          "dica": "'compra_credito' | 'saque' | 'boleto_gru' | 'ted'."
        },
        {
          "nome": "numero_comprovante",
          "label": "Numero comprovante",
          "frente": true,
          "dica": "Numero do cupom fiscal, nota fiscal ou recibo que lastreia o gasto."
        },
        {
          "nome": "subtipo_despesa",
          "label": "Subtipo despesa",
          "tipo": "area",
          "largo": true,
          "frente": true,
          "dica": "Subtipo dentro do tipo (ex.: 'Diarias', 'Passagem', 'Servicos de Terceiros PJ', 'Material de Consumo')."
        },
        {
          "nome": "tipo_despesa",
          "label": "Tipo despesa",
          "tipo": "select",
          "opcoes": [
            "custeio",
            "capital",
            "devolucao"
          ],
          "frente": true,
          "dica": "'custeio' | 'capital' | 'devolucao'."
        },
        {
          "nome": "projeto_id",
          "label": "Projeto id",
          "frente": true,
          "dica": "Id de projetos a que o lançamento pertence."
        },
        {
          "nome": "tema",
          "label": "Tema",
          "frente": true,
          "dica": "Tema estratégico do lançamento — casa com temas.nome."
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da IES que lançou a despesa."
        },
        {
          "nome": "pedido_id",
          "label": "Pedido id",
          "dica": "pedido que autorizou o gasto."
        }
      ]
    }
  },
  "repasses": {
    "titulo": "repasse",
    "variantes": {
      "": [
        {
          "nome": "numero_auxpe",
          "label": "Numero auxpe",
          "frente": true,
          "dica": "Numero de identificacao do Auxilio (AUXPE)."
        },
        {
          "nome": "numero_processo",
          "label": "Numero processo",
          "frente": true,
          "dica": "Numero do processo SEI no formato 99999.999999/9999-99."
        },
        {
          "nome": "situacao",
          "label": "Situacao",
          "tipo": "select",
          "opcoes": [
            "em_preenchimento",
            "em_analise",
            "em_diligencia",
            "inadimplente",
            "aprovado",
            "aprovado_com_ressalva",
            "concluido",
            "cobranca_administrativa",
            "em_cadastramento",
            "em_execucao",
            "rco_em_analise",
            "arquivado"
          ],
          "frente": true,
          "dica": "Estagio do processo no SIPREC/SIMEC: 'em_preenchimento' | 'em_analise' | 'em_diligencia' | 'inadimplente' | 'aprovado…"
        },
        {
          "nome": "tipo_instrumento",
          "label": "Tipo instrumento",
          "tipo": "select",
          "opcoes": [
            "auxpe",
            "ted",
            "convenio"
          ],
          "frente": true,
          "dica": "'auxpe' | 'ted' | 'convenio'."
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da IES destinatária do repasse."
        }
      ]
    }
  },
  "contrapartidas": {
    "titulo": "contrapartida",
    "variantes": {
      "": [
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla"
        },
        {
          "nome": "tipo",
          "label": "Tipo",
          "tipo": "select",
          "opcoes": [
            "temas_internacionais_letivas",
            "paginas_ppg_outros_idiomas",
            "treinamento_capacitacao",
            "acolhimento_visitantes",
            "compartilhamento_capacitacao_linguistica",
            "financeira",
            "infraestrutura",
            "pessoal",
            "manutencao"
          ],
          "frente": true,
          "dica": "temas_internacionais_letivas | paginas_ppg_outros_idiomas | treinamento_capacitacao | acolhimento_visitantes | compar…"
        },
        {
          "nome": "descricao",
          "label": "Descricao",
          "tipo": "area",
          "largo": true,
          "frente": true,
          "dica": "o que foi oferecido"
        },
        {
          "nome": "valor_estimado",
          "label": "Valor estimado",
          "tipo": "moeda",
          "frente": true,
          "dica": "em reais, quando mensurável"
        },
        {
          "nome": "exercicio",
          "label": "Exercicio",
          "tipo": "numero",
          "frente": true,
          "dica": "ano de referência"
        },
        {
          "nome": "responsavel",
          "label": "Responsavel",
          "dica": "quem responde pela entrega"
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            "ofertada",
            "em_execucao",
            "cumprida",
            "nao_cumprida"
          ],
          "frente": true
        },
        {
          "nome": "comprovacao",
          "label": "Comprovacao",
          "dica": "como foi comprovada"
        },
        {
          "nome": "arquivo",
          "label": "Arquivo",
          "tipo": "arquivo",
          "dica": "PDF do comprovante"
        }
      ]
    }
  },
  "faps": {
    "titulo": "adesão de FAP",
    "variantes": {
      "": [
        {
          "nome": "fap",
          "label": "Fap",
          "frente": true,
          "dica": "sigla da fundação (FAPEG, FAPESP…)"
        },
        {
          "nome": "ies_beneficiaria",
          "label": "Ies beneficiaria",
          "frente": true,
          "dica": "sigla"
        },
        {
          "nome": "itens_fomentados",
          "label": "Itens fomentados",
          "tipo": "lista",
          "frente": true,
          "dica": "o que a FAP custeia — decide se missão nacional é elegível"
        },
        {
          "nome": "valor_estimado",
          "label": "Valor estimado",
          "tipo": "moeda",
          "frente": true,
          "dica": "em reais"
        },
        {
          "nome": "valor_repassado",
          "label": "Valor repassado",
          "tipo": "moeda",
          "frente": true,
          "dica": "em reais"
        },
        {
          "nome": "valor_executado",
          "label": "Valor executado",
          "tipo": "moeda",
          "frente": true,
          "dica": "em reais"
        },
        {
          "nome": "exercicio",
          "label": "Exercicio",
          "tipo": "numero",
          "frente": true,
          "dica": "ano"
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            "negociacao",
            "vigente",
            "encerrado"
          ],
          "frente": true
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da IES da Rede a que a adesão pertence."
        }
      ]
    }
  },
  "reunioes": {
    "titulo": "reunião",
    "variantes": {
      "": [
        {
          "nome": "instancia",
          "label": "Instancia",
          "tipo": "select",
          "opcoes": [
            "comite_gestor",
            "comite_administrativo",
            "coordenacao_tema"
          ],
          "frente": true
        },
        {
          "nome": "data",
          "label": "Data",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "primeira_reuniao",
          "label": "Primeira reuniao",
          "tipo": "booleano",
          "frente": true,
          "dica": "marca a ata que comprova o início das atividades"
        },
        {
          "nome": "pauta",
          "label": "Pauta",
          "tipo": "area",
          "largo": true,
          "frente": true,
          "dica": "pauta da reunião"
        },
        {
          "nome": "participantes",
          "label": "Participantes",
          "tipo": "lista",
          "dica": "e-mails de usuarios"
        },
        {
          "nome": "deliberacoes",
          "label": "Deliberacoes",
          "tipo": "area",
          "largo": true,
          "frente": true,
          "dica": "o que foi decidido"
        },
        {
          "nome": "arquivo_ata",
          "label": "Arquivo ata",
          "tipo": "arquivo",
          "frente": true,
          "dica": "PDF da ata"
        },
        {
          "nome": "data_envio_capes",
          "label": "Data envio capes",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da IES quando a reunião é de instância local."
        }
      ]
    }
  },
  "governanca": {
    "titulo": "plano de governança",
    "variantes": {
      "": [
        {
          "nome": "controle_monitoramento",
          "label": "Controle monitoramento",
          "tipo": "area",
          "largo": true,
          "frente": true,
          "dica": "Mecanismos de controle e monitoramento da Rede, incluindo as estrategias de avaliacao conforme os indicadores do Plan…"
        },
        {
          "nome": "distribuicao_equitativa_comite_gestor",
          "label": "Distribuicao equitativa comite gestor",
          "tipo": "area",
          "largo": true,
          "dica": "Justificativa de como se dara a distribuicao equitativa de recursos entre as instituicoes da Rede no ambito do Comite…"
        },
        {
          "nome": "gestao_riscos_estrategia",
          "label": "Gestao riscos estrategia",
          "tipo": "area",
          "largo": true,
          "frente": true,
          "dica": "Descricao da estrategia de gestao de riscos da Rede (como identificar, avaliar e mitigar)."
        },
        {
          "nome": "estrategias_comunicacao_divulgacao",
          "label": "Estrategias para comunicacao e divulgacao",
          "tipo": "area",
          "largo": true,
          "frente": true,
          "dica": "Estrategia geral de comunicacao e divulgacao da Rede (narrativa). As acoes individuais sao cadastradas em Acao de Comunicacao."
        },
        {
          "nome": "justificativa_composicao_rede",
          "label": "Justificativa composicao rede",
          "tipo": "area",
          "largo": true,
          "frente": true,
          "dica": "Texto da Justificativa da Composicao da Rede, exigido na aba Dados da Rede."
        },
        {
          "nome": "responsabilidades_comite_administrativo",
          "label": "Responsabilidades comite administrativo",
          "tipo": "area",
          "largo": true,
          "frente": true,
          "dica": "Definicao das responsabilidades do Comite Administrativo (operacionalizacao de editais, gerenciamento das bolsas etc.)."
        },
        {
          "nome": "distribuicao_equitativa",
          "label": "Distribuicao equitativa",
          "tipo": "area",
          "largo": true,
          "frente": true,
          "dica": "Texto sobre a distribuição equitativa de recursos entre IES e temas."
        },
        {
          "nome": "responsabilidades_comite_gestor",
          "label": "Responsabilidades comite gestor",
          "tipo": "area",
          "largo": true,
          "frente": true,
          "dica": "Definicao das responsabilidades do Comite Gestor da Rede."
        },
        {
          "nome": "estrategias",
          "label": "Estrategias",
          "tipo": "area",
          "largo": true,
          "frente": true,
          "dica": "Estrategias integradas da Rede."
        }
      ]
    }
  }
};

  window.CGT_CAMPOS_DE = function (colecao, variante) {
    const info = window.CGT_CAMPOS[colecao];
    if (!info) return null;
    const comuns = info.variantes[''] || [];
    const especificos = variante ? (info.variantes[variante] || []) : [];
    const todos = comuns.concat(especificos);
    return todos.length ? { titulo: info.titulo, campos: todos } : null;
  };
})();
