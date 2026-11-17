
(function () {
  'use strict';

  window.CGT_CAMPOS = {
  "orcamento": {
    "titulo": "Linha Orçamentária",
    "variantes": {
      "": [
        {
          "nome": "nivel",
          "label": "Nível de Alocação (Exclusivo)",
          "tipo": "select",
          "obrigatorio": true,
          "opcoes": [
            { "valor": "comite_gestor", "label": "Comitê Gestor / IES (TED / Convênio)" },
            { "valor": "tema", "label": "Tema Estratégico (AUXPE)" },
            { "valor": "projeto", "label": "Projeto de Cooperação (AUXPE)" }
          ],
          "frente": true,
          "dica": "Exige exatamente um vínculo exclusivo: IES (Comitê Gestor) OU Tema OU Projeto."
        },
        {
          "nome": "instituicao_id",
          "label": "IES (Comitê Gestor)",
          "tipo": "select",
          "opcoes": [],
          "visivelQuando": { "campo": "nivel", "valor": "comite_gestor" },
          "obrigatorioQuando": { "campo": "nivel", "valor": "comite_gestor" },
          "frente": true,
          "dica": "Sigla da IES vinculada ao Comitê Gestor."
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "visivelQuando": { "campo": "nivel", "valor": "tema" },
          "obrigatorioQuando": { "campo": "nivel", "valor": "tema" },
          "frente": true,
          "dica": "Tema estratégico vinculado à linha orçamentária."
        },
        {
          "nome": "projeto_id",
          "label": "Projeto de Cooperação (ID)",
          "tipo": "texto",
          "visivelQuando": { "campo": "nivel", "valor": "projeto" },
          "obrigatorioQuando": { "campo": "nivel", "valor": "projeto" },
          "frente": true,
          "dica": "ID do projeto de cooperação internacional."
        },
        {
          "nome": "exercicio",
          "label": "Exercício Financeiro (Ano)",
          "tipo": "numero",
          "min": 2020,
          "max": 2040,
          "obrigatorio": true,
          "frente": true,
          "dica": "Ano do exercício financeiro da linha orçamentária."
        },
        {
          "nome": "rubrica",
          "label": "Rubrica (Edital 13/2025)",
          "tipo": "select",
          "obrigatorio": true,
          "opcoes": [
            "missoes_trabalho",
            "manutencao_projetos",
            "bolsas"
          ],
          "frente": true,
          "dica": "Rubrica oficial do Edital 13/2025: 'missoes_trabalho' | 'manutencao_projetos' | 'bolsas'"
        },
        {
          "nome": "instrumento_repasse",
          "label": "Instrumento de Repasse",
          "tipo": "select",
          "opcoes": [
            { "valor": "ted", "label": "TED (Comitê Gestor / IES)" },
            { "valor": "convenio", "label": "Convênio (Comitê Gestor / IES)" },
            { "valor": "auxpe", "label": "AUXPE (Tema / Projeto)" },
            { "valor": "outro", "label": "Outro" }
          ],
          "frente": true,
          "dica": "Comitê Gestor usa TED/Convênio; Tema e Projeto usam AUXPE."
        },
        {
          "nome": "fonte",
          "label": "Fonte de Recurso",
          "tipo": "select",
          "opcoes": [
            "capes",
            "fap",
            "contrapartida_ies",
            "internacional",
            "outra"
          ],
          "frente": true
        },
        {
          "nome": "fonte_nome",
          "label": "Nome da Fonte (se aplicável)",
          "tipo": "texto",
          "dica": "Ex.: FAPEG, FAPESP, CNPq."
        },
        {
          "nome": "natureza_despesa",
          "label": "Natureza da Despesa",
          "tipo": "select",
          "opcoes": [
            "custeio",
            "capital",
            "missoes",
            "bolsas"
          ],
          "frente": true
        },
        {
          "nome": "tipo_recurso_auxpe",
          "label": "Tipo de Recurso AUXPE/TED",
          "tipo": "select",
          "opcoes": [
            "custeio_auxpe",
            "bolsas",
            "ted_convenio"
          ],
          "frente": true,
          "dica": "Classificação conforme Manual AUXPE."
        },
        {
          "nome": "solicitado",
          "label": "Solicitado (R$)",
          "tipo": "moeda",
          "frente": true
        },
        {
          "nome": "aprovado",
          "label": "Aprovado (R$)",
          "tipo": "moeda",
          "frente": true
        },
        {
          "nome": "valor_empenhado",
          "label": "Empenhado (R$)",
          "tipo": "moeda",
          "frente": true
        },
        {
          "nome": "executado",
          "label": "Executado (R$)",
          "tipo": "moeda",
          "frente": true
        },
        {
          "nome": "coordenador",
          "label": "Coordenador Responsável",
          "tipo": "texto"
        },
        {
          "nome": "papel",
          "label": "Papel da IES",
          "tipo": "select",
          "opcoes": [
            "Coordenadora",
            "Associada"
          ]
        },
        {
          "nome": "vedacao_verificada",
          "label": "Vedação Verificada (Edital 13/2025)",
          "tipo": "booleano",
          "frente": true,
          "dica": "Confirma ausência de itens vedados pelo Edital 13/2025 e Manual AUXPE."
        },
        {
          "nome": "arquivo_id",
          "label": "Documento Comprobatório (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true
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
    "titulo": "Plano Estratégico de Internacionalização (PEI / PDI)",
    "variantes": {
      "": [
        {
          "nome": "ies",
          "label": "IES da rede",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "dica": "Instituição de Ensino Superior da rede"
        },
        {
          "nome": "status",
          "label": "Status de aprovação",
          "tipo": "select",
          "opcoes": [
            { "valor": "Publicado e integrado ao PDI", "label": "Publicado e integrado ao PDI" },
            { "valor": "Publicado (aguardando integração ao PDI)", "label": "Publicado (aguardando integração ao PDI)" },
            { "valor": "Em elaboração", "label": "Em elaboração" },
            { "valor": "Não possui", "label": "Não possui" }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "dica": "Estágio formal de publicação e integração do plano ao PDI conforme Edital CAPES-Global.Edu."
        },
        {
          "nome": "ato_normativo",
          "label": "Ato normativo / Resolução de aprovação",
          "tipo": "texto",
          "placeholder": "Ex: Resolução CONSUNI nº 14/2025 ou Portaria Reitoria nº 203",
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "obrigatorioQuando": {
            "campo": "status",
            "valores": ["Publicado e integrado ao PDI", "Publicado (aguardando integração ao PDI)"]
          },
          "dica": "Número e ano da resolução, portaria ou ato normativo que formalizou a aprovação (obrigatório quando publicado)."
        },
        {
          "nome": "data_envio",
          "label": "Data de aprovação / publicação",
          "tipo": "data",
          "frente": true,
          "colSpan": 6,
          "obrigatorioQuando": {
            "campo": "status",
            "valores": ["Publicado e integrado ao PDI", "Publicado (aguardando integração ao PDI)"]
          },
          "dica": "Data de aprovação ou publicação oficial do plano (DD/MM/AAAA)."
        },
        {
          "nome": "ano_inicio",
          "label": "Ano de início da vigência",
          "tipo": "select",
          "opcoes": [
            { "valor": "2020", "label": "2020" },
            { "valor": "2021", "label": "2021" },
            { "valor": "2022", "label": "2022" },
            { "valor": "2023", "label": "2023" },
            { "valor": "2024", "label": "2024" },
            { "valor": "2025", "label": "2025" },
            { "valor": "2026", "label": "2026" },
            { "valor": "2027", "label": "2027" },
            { "valor": "2028", "label": "2028" },
            { "valor": "2029", "label": "2029" },
            { "valor": "2030", "label": "2030" }
          ],
          "frente": true,
          "colSpan": 3,
          "obrigatorioQuando": {
            "campo": "status",
            "valores": ["Publicado e integrado ao PDI", "Publicado (aguardando integração ao PDI)"]
          }
        },
        {
          "nome": "ano_fim",
          "label": "Ano de término da vigência",
          "tipo": "select",
          "opcoes": [
            { "valor": "2022", "label": "2022" },
            { "valor": "2023", "label": "2023" },
            { "valor": "2024", "label": "2024" },
            { "valor": "2025", "label": "2025" },
            { "valor": "2026", "label": "2026" },
            { "valor": "2027", "label": "2027" },
            { "valor": "2028", "label": "2028" },
            { "valor": "2029", "label": "2029" },
            { "valor": "2030", "label": "2030" },
            { "valor": "2031", "label": "2031" },
            { "valor": "2032", "label": "2032" },
            { "valor": "2033", "label": "2033" },
            { "valor": "2034", "label": "2034" },
            { "valor": "2035", "label": "2035" }
          ],
          "frente": true,
          "colSpan": 3,
          "obrigatorioQuando": {
            "campo": "status",
            "valores": ["Publicado e integrado ao PDI", "Publicado (aguardando integração ao PDI)"]
          }
        },
        {
          "nome": "arquivo",
          "label": "Arquivo do PEI / PDI (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "dicaArquivo": "PDF, até 10 MB",
          "frente": true,
          "colSpan": 6,
          "dica": "Arquivo PDF do PEI / PDI"
        },
        {
          "nome": "link_publico",
          "label": "Link público / Repositório institucional",
          "tipo": "url",
          "placeholder": "https://...",
          "frente": true,
          "colSpan": 6
        },
        {
          "nome": "eixos",
          "label": "Eixos contemplados no plano",
          "tipo": "checklist",
          "itens": [
            { "valor": "mobilidade", "label": "Mobilidade acadêmica" },
            { "valor": "redes_pesquisa", "label": "Redes de pesquisa e cooperação" },
            { "valor": "dupla_titulacao", "label": "Dupla titulação / Cotutela" },
            { "valor": "casa_idiomas", "label": "Internacionalização em casa e idiomas" },
            { "valor": "visitantes", "label": "Pesquisadores visitantes" },
            { "valor": "producao_conjunta", "label": "Produção científica conjunta" }
          ],
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "obrigatorioQuando": {
            "campo": "status",
            "valores": ["Publicado e integrado ao PDI", "Publicado (aguardando integração ao PDI)"]
          },
          "dica": "Selecione as prioridades e eixos estratégicos contemplados no plano submetido à CAPES."
        },
        {
          "nome": "metas_resumo",
          "label": "Principais metas e indicadores de internacionalização",
          "tipo": "area",
          "placeholder": "Resumo das principais metas pactuadas no plano...",
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "maxlength": 1000,
          "rows": 5
        }
      ]
    }
  },
  "governanca_ies": {
    "titulo": "Infraestrutura Institucional da IES",
    "variantes": {
      "": [
        {
          "nome": "ies",
          "label": "IES da rede",
          "secao": "Identificação",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "span": 3,
          "colSpan": 6,
          "dica": "Instituição participante da rede"
        },
        {
          "nome": "ano",
          "label": "Ano de referência",
          "tipo": "numero",
          "min": 2000,
          "step": 1,
          "obrigatorio": true,
          "frente": true,
          "span": 3,
          "colSpan": 6,
          "dica": "Até 2025 entra no diagnóstico; de 2026 em diante, no acompanhamento."
        },
        {
          "nome": "unidade_ri",
          "label": "Unidade de RI no organograma da IES",
          "secao": "Estrutura organizacional e recursos",
          "tipo": "select",
          "opcoes": [
            { "valor": "sim", "label": "Sim" },
            { "valor": "nao", "label": "Não" }
          ],
          "obrigatorio": true,
          "frente": true,
          "span": 3,
          "colSpan": 6
        },
        {
          "nome": "centro_linguistico",
          "label": "Centro de capacitação linguística",
          "tipo": "select",
          "opcoes": [
            { "valor": "sim", "label": "Sim" },
            { "valor": "nao", "label": "Não" }
          ],
          "obrigatorio": true,
          "frente": true,
          "span": 3,
          "colSpan": 6
        },
        {
          "nome": "sem_recursos",
          "label": "A instituição não possui recursos e infraestrutura disponíveis para internacionalização",
          "tipo": "checkbox",
          "frente": true,
          "largo": true,
          "span": 6,
          "colSpan": 12
        },
        {
          "nome": "recursos",
          "label": "Recursos e infraestrutura disponíveis",
          "tipo": "checklist",
          "itens": [
            { "valor": "escritorio_ri", "label": "Escritório de Internacionalização" },
            { "valor": "laboratorio_linguas", "label": "Laboratório de línguas" },
            { "valor": "centro_apoio", "label": "Centro de apoio a estrangeiros" },
            { "valor": "coil", "label": "Collaborative Online International Learning (COIL)" },
            { "valor": "plataformas", "label": "Plataformas e ferramentas para intercâmbio" },
            { "valor": "repositorios", "label": "Repositórios e acesso a base de dados internacionais" },
            { "valor": "prog_mobilidade", "label": "Programas de mobilidade internacional ofertados pela IES/IP" },
            { "valor": "delegacoes", "label": "Programas de apoio a delegações internacionais" },
            { "valor": "imersao", "label": "Atividades de imersão cultural" },
            { "valor": "boas_vindas", "label": "Materiais de boas-vindas e instrucionais para estrangeiros" }
          ],
          "frente": true,
          "largo": true,
          "span": 6,
          "colSpan": 12,
          "dica": "Marque os recursos e infraestruturas disponíveis na instituição neste ano."
        },
        {
          "nome": "unidade_ri_arquivo_id",
          "label": "PDF do organograma ou ato de criação da unidade",
          "secao": "Documentação comprobatória e perfil de PPGs",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "dicaArquivo": "PDF, até 10 MB",
          "frente": true,
          "span": 2,
          "colSpan": 4
        },
        {
          "nome": "centro_linguistico_arquivo_id",
          "label": "PDF do ato de criação / termo do centro linguístico",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "dicaArquivo": "PDF, até 10 MB",
          "frente": true,
          "span": 2,
          "colSpan": 4
        },
        {
          "nome": "recursos_arquivo_id",
          "label": "PDF comprobatório dos recursos / regulamento",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "dicaArquivo": "PDF, até 10 MB",
          "frente": true,
          "span": 2,
          "colSpan": 4
        },
        {
          "nome": "recursos_descricao",
          "label": "Descrição dos recursos e infraestrutura",
          "tipo": "area",
          "frente": true,
          "largo": true,
          "span": 6,
          "colSpan": 12,
          "dica": "Descreva os recursos e infraestruturas marcados."
        },
        {
          "nome": "ppgs_nota_5",
          "label": "Quantidade de PPGs nota 5",
          "tipo": "numero",
          "min": 0,
          "step": 1,
          "placeholder": "0",
          "frente": true,
          "span": 2,
          "colSpan": 4
        },
        {
          "nome": "ppgs_nota_6",
          "label": "Quantidade de PPGs nota 6",
          "tipo": "numero",
          "min": 0,
          "step": 1,
          "placeholder": "0",
          "frente": true,
          "span": 2,
          "colSpan": 4
        },
        {
          "nome": "ppgs_nota_7",
          "label": "Quantidade de PPGs nota 7",
          "tipo": "numero",
          "min": 0,
          "step": 1,
          "placeholder": "0",
          "frente": true,
          "span": 2,
          "colSpan": 4
        },
        {
          "nome": "observacoes",
          "label": "Observações",
          "tipo": "area",
          "frente": true,
          "largo": true,
          "span": 6,
          "colSpan": 12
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
            "OCEANIA"
          ],
          "frente": true,
          "dica": "Continente do parceiro (derivado automaticamente do país)"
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
          "tipo": "select",
          "opcoes": [],
          "lista": "temas",
          "placeholder": "Selecione o tema estratégico…",
          "frente": true,
          "dica": "Vínculo opcional para acompanhamento na fase de execução"
        },
        {
          "nome": "is_brics",
          "label": "País BRICS?",
          "tipo": "booleano",
          "frente": true,
          "dica": "Cooperação Sul-Sul / BRICS (Anexo III)"
        },
        {
          "nome": "ppg_id",
          "label": "PPG Vinculado (Opcional)",
          "tipo": "select",
          "opcoes": [],
          "lista": "ppgs",
          "frente": true,
          "dica": "Quando o acordo é vinculado a um PPG específico"
        },
        {
          "nome": "nivel_abrangencia",
          "label": "Nível de Abrangência",
          "tipo": "select",
          "opcoes": [
            "institucional",
            "ppg",
            "rede"
          ],
          "frente": true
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
        },
        {
          "nome": "arquivo_id",
          "label": "Documento Comprobatório (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6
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
          "label": "Programa de Pós-Graduação (PPG)",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "placeholder": "Selecione o PPG…",
          "dica": "PPG cadastrado na Estrutura da Rede (tabela tema_ppg)"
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
          "tipo": "texto",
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
          "tipo": "select",
          "opcoes": [],
          "lista": "ies",
          "placeholder": "Selecione a IES…",
          "frente": true,
          "dica": "Sigla da IES promotora"
        },
        {
          "nome": "descricao",
          "label": "Descrição",
          "tipo": "area",
          "largo": true,
          "dica": "Detalhes adicionais sobre o programa conjunto"
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Selecione o tema estratégico…"
        },
        {
          "nome": "arquivo_id",
          "label": "Documento Comprobatório (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6
        }
      ]
    }
  },
  "bancas_internacionais": {
    "titulo": "Banca com Participação Internacional",
    "variantes": {
      "": [
        {
          "nome": "instituicao_id",
          "label": "IES da Rede",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Selecione a IES…"
        },
        {
          "nome": "ppg_id",
          "label": "Programa de Pós-Graduação (PPG)",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Selecione o PPG…",
          "dica": "PPG cadastrado na Estrutura da Rede (tabela tema_ppg)"
        },
        {
          "nome": "nivel",
          "label": "Nível",
          "tipo": "select",
          "opcoes": [
            { "valor": "Mestrado", "label": "Mestrado" },
            { "valor": "Doutorado", "label": "Doutorado" }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "titulo_trabalho",
          "label": "Título do Trabalho",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "placeholder": "Título completo da dissertação ou tese"
        },
        {
          "nome": "discente_nome",
          "label": "Nome do Discente",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Nome completo do(a) discente"
        },
        {
          "nome": "membro_estrangeiro_nome",
          "label": "Membro Estrangeiro da Banca",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Nome do(a) avaliador(a) estrangeiro(a)"
        },
        {
          "nome": "ies_estrangeira",
          "label": "IES Estrangeira",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Instituição de vínculo do membro estrangeiro"
        },
        {
          "nome": "pais_estrangeiro",
          "label": "País da IES Estrangeira",
          "tipo": "select",
          "lista": "paises",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Selecione o país…"
        },
        {
          "nome": "data_defesa",
          "label": "Data da Defesa",
          "tipo": "data",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "ano",
          "label": "Ano",
          "tipo": "numero",
          "min": 2017,
          "max": 2040,
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "tipo_participacao",
          "label": "Tipo de Participação",
          "tipo": "select",
          "opcoes": [
            "examinador_externo",
            "coorientador",
            "presidente_banca",
            "membro_suplente"
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "formato",
          "label": "Formato",
          "tipo": "select",
          "opcoes": [
            { "valor": "Presencial", "label": "Presencial" },
            { "valor": "Remota / Videoconferência", "label": "Remota / Videoconferência" },
            { "valor": "Híbrida", "label": "Híbrida" }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Selecione o tema estratégico…"
        },
        {
          "nome": "arquivo_id",
          "label": "Ata / Comprovante da Defesa (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6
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
  "producoes_impacto_sociedade": {
    "titulo": "produção de impacto na sociedade",
    "variantes": {
      "": [
        {
          "nome": "instituicao_id",
          "label": "IES Participante",
          "tipo": "select",
          "opcoes": [],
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
          "tipo": "select",
          "opcoes": [],
          "frente": true
        },
        {
          "nome": "parceiro_id",
          "label": "Parceiro Não Acadêmico (Cadastrado)",
          "tipo": "select",
          "opcoes": [],
          "lista": "parceiros_nao_academicos",
          "frente": true,
          "dica": "Vincular a parceiro cadastrado na Dimensão 7."
        },
        {
          "nome": "nome_parceiro",
          "label": "Entidade Parceira Não Acadêmica (Texto Livre)",
          "frente": true
        },
        {
          "nome": "ano",
          "label": "Ano",
          "tipo": "numero",
          "frente": true
        },
        {
          "nome": "arquivo_id",
          "label": "Comprovante / Evidência (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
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
    "titulo": "Acordo / Parceria Internacional",
    "variantes": {
      "": [
        {
          "nome": "instituicao_id",
          "label": "IES da Rede",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Selecione a IES…",
          "dica": "Sigla da IES participante da Rede vinculada à parceria"
        },
        {
          "nome": "nome_parceiro",
          "label": "Instituição Parceira",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Ex.: Universidad de Buenos Aires",
          "dica": "Nome da instituição estrangeira ou parceira"
        },
        {
          "nome": "pais",
          "label": "País",
          "tipo": "select",
          "lista": "paises",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Selecione o país…",
          "dica": "País da instituição parceira (região geográfica e BRICS são derivados automaticamente)"
        },
        {
          "nome": "finalidade",
          "label": "Finalidade / Natureza do Acordo",
          "tipo": "select",
          "opcoes": [
            { "valor": "COTUTELA_DUPLA_TITULACAO", "label": "Cotutela / Dupla Titulação" },
            { "valor": "MOBILIDADE", "label": "Mobilidade" },
            { "valor": "PESQUISA_CONJUNTA", "label": "Pesquisa Conjunta" },
            { "valor": "REDES_CONSORCIOS", "label": "Redes e Consórcios" },
            { "valor": "OUTRO", "label": "Outro" }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Selecione a finalidade…",
          "dica": "Taxonomia detalhada da finalidade/natureza do acordo de cooperação"
        },
        {
          "nome": "ppg_id",
          "label": "Programa de Pós-Graduação (PPG)",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 4,
          "visivelQuando": { "campo": "finalidade", "valor": "COTUTELA_DUPLA_TITULACAO" },
          "obrigatorioQuando": { "campo": "finalidade", "valor": "COTUTELA_DUPLA_TITULACAO" },
          "placeholder": "Selecione o PPG vinculado…",
          "dica": "PPG participante da cotutela ou dupla titulação"
        },
        {
          "nome": "tipo_titulacao",
          "label": "Tipo de Titulação",
          "tipo": "select",
          "opcoes": [
            { "valor": "COTUTELA", "label": "Cotutela" },
            { "valor": "DUPLA_TITULACAO", "label": "Dupla Titulação" }
          ],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 4,
          "visivelQuando": { "campo": "finalidade", "valor": "COTUTELA_DUPLA_TITULACAO" },
          "obrigatorioQuando": { "campo": "finalidade", "valor": "COTUTELA_DUPLA_TITULACAO" },
          "placeholder": "Selecione o tipo…"
        },
        {
          "nome": "qtd_alunos_beneficiados",
          "label": "Qtd. Alunos Beneficiados",
          "tipo": "numero",
          "min": 0,
          "step": 1,
          "obrigatorio": false,
          "frente": true,
          "colSpan": 4,
          "visivelQuando": { "campo": "finalidade", "valor": "COTUTELA_DUPLA_TITULACAO" },
          "obrigatorioQuando": { "campo": "finalidade", "valor": "COTUTELA_DUPLA_TITULACAO" },
          "placeholder": "0"
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Selecione o tema estratégico (opcional)…"
        },
        {
          "nome": "data_inicio",
          "label": "Data de início",
          "tipo": "data",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "dica": "Data de início ou assinatura"
        },
        {
          "nome": "data_fim",
          "label": "Data de fim",
          "tipo": "data",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 4,
          "dica": "Data de término da vigência"
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            { "valor": "ativo", "label": "Ativo" },
            { "valor": "em_negociacao", "label": "Em negociação" },
            { "valor": "encerrado", "label": "Encerrado" }
          ],
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "descricao",
          "label": "Objeto / Descrição resumida",
          "tipo": "area",
          "largo": true,
          "colSpan": 12,
          "frente": true,
          "placeholder": "Objeto resumido da parceria ou acordo de cooperação"
        },
        {
          "nome": "arquivo_id",
          "label": "Extrato / Instrumento Assinado (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6
        }
      ]
    }
  },
  "diagnostico_mobilidade": {
    "titulo": "Linha de Base de Mobilidade (2017–2024)",
    "variantes": {
      "": [
        {
          "nome": "instituicao_id",
          "label": "Instituição (IES)",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "dica": "Sigla da IES participante da Rede"
        },
        {
          "nome": "continente",
          "label": "Continente",
          "tipo": "select",
          "opcoes": [
            { "valor": "AMERICA_NORTE", "label": "América do Norte" },
            { "valor": "AMERICA_LATINA_CARIBE", "label": "América Latina e Caribe" },
            { "valor": "EUROPA", "label": "Europa" },
            { "valor": "ASIA", "label": "Ásia" },
            { "valor": "AFRICA", "label": "África" },
            { "valor": "OCEANIA", "label": "Oceania" }
          ],
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "dica": "Continente ou região geográfica"
        },
        {
          "nome": "tipo_fluxo",
          "label": "Sentido do Fluxo",
          "tipo": "select",
          "opcoes": [
            { "valor": "IN", "label": "IN — Entrada (estrangeiro no Brasil)" },
            { "valor": "OUT", "label": "OUT — Saída (brasileiro ao exterior)" }
          ],
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "dica": "'IN' (entrada no Brasil) | 'OUT' (saída ao exterior)"
        },
        {
          "nome": "modalidade",
          "label": "Modalidade",
          "obrigatorio": true,
          "frente": true,
          "span": 3,
          "colSpan": 6,
          "placeholder": "Ex.: Doutorado Sanduíche, Professor Visitante, Capacitação Curta",
          "dica": "ex.: Doutorado Sanduíche, Professor Visitante, Capacitação Curta"
        },
        {
          "nome": "qtd_bolsas",
          "label": "Quantidade de Bolsas",
          "tipo": "numero",
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 3,
          "dica": "Total de bolsas no período 2017-2024 (contagem agregada)"
        },
        {
          "nome": "ano_referencia",
          "label": "Ano de Referência",
          "tipo": "texto",
          "frente": true,
          "span": 1,
          "colSpan": 3,
          "placeholder": "Ex.: 2017–2024 ou 2024",
          "dica": "Ano ou período da linha de base (ex: 2017–2024 ou 2024)"
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Selecione o tema estratégico…"
        }
      ]
    }
  },
  "mobilidade": {
    "titulo": "movimentação",
    "variantes": {
      "": [
        {
          "nome": "tipo_fluxo",
          "label": "Sentido do Fluxo",
          "tipo": "select",
          "opcoes": [
            { "valor": "OUT", "label": "OUT (Saída — Brasil ao exterior)" },
            { "valor": "IN", "label": "IN (Entrada — Estrangeiro ao Brasil)" }
          ],
          "frente": true,
          "dica": "'OUT' (brasileiro ao exterior) | 'IN' (estrangeiro ao Brasil)"
        },
        {
          "nome": "categoria_beneficiario",
          "label": "Categoria do Beneficiário",
          "tipo": "select",
          "opcoes": [
            "pos_graduando",
            "docente",
            "pesquisador",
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
          "nome": "continente",
          "label": "Continente",
          "tipo": "select",
          "opcoes": [
            "AFRICA",
            "AMERICA_NORTE",
            "AMERICA_LATINA_CARIBE",
            "ASIA",
            "EUROPA",
            "OCEANIA"
          ],
          "frente": true
        },
        {
          "nome": "is_brics",
          "label": "País BRICS?",
          "tipo": "booleano",
          "frente": true,
          "dica": "Classificação transversal para países integrantes do BRICS"
        },
        {
          "nome": "pais",
          "label": "Pais",
          "tipo": "texto",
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
          "dica": "Se o deslocamento ocorreu ao amparo de acordo formal (acompanhado de acordo_id)."
        },
        {
          "nome": "acordo_id",
          "label": "Acordo de Cooperação Vinculado",
          "tipo": "texto",
          "dica": "UUID do acordo formal em acordos_cooperacao (quando com_acordo = sim)"
        },
        {
          "nome": "arquivo_id",
          "label": "Documento Comprobatório (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true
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
          "nome": "instituicao_id",
          "label": "IES da Rede",
          "secao": "Identificação da Disciplina",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "placeholder": "Selecione a IES…"
        },
        {
          "nome": "ppg_id",
          "label": "Programa de Pós-Graduação (PPG)",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "span": 4,
          "colSpan": 8,
          "placeholder": "Selecione o PPG…"
        },
        {
          "nome": "nome",
          "label": "Nome da disciplina",
          "obrigatorio": true,
          "frente": true,
          "span": 6,
          "colSpan": 12,
          "largo": true,
          "placeholder": "Nome completo da disciplina"
        },
        {
          "nome": "idioma",
          "label": "Idioma",
          "secao": "Oferta e Matrícula",
          "tipo": "select",
          "obrigatorio": true,
          "opcoes": [
            { "valor": "Inglês", "label": "Inglês" },
            { "valor": "Espanhol", "label": "Espanhol" },
            { "valor": "Francês", "label": "Francês" },
            { "valor": "Alemão", "label": "Alemão" },
            { "valor": "Italiano", "label": "Italiano" },
            { "valor": "Português (PLE)", "label": "Português (PLE)" },
            { "valor": "Libras", "label": "Libras" },
            { "valor": "Outro", "label": "Outro idioma" }
          ],
          "frente": true,
          "span": 3,
          "colSpan": 3
        },
        {
          "nome": "ano_letivo",
          "label": "Ano letivo",
          "tipo": "numero",
          "min": 2000,
          "max": 2100,
          "obrigatorio": true,
          "frente": true,
          "span": 3,
          "colSpan": 3,
          "placeholder": "Ex.: 2026"
        },
        {
          "nome": "semestre",
          "label": "Semestre",
          "tipo": "select",
          "numerico": true,
          "obrigatorio": true,
          "opcoes": [
            { "valor": "1", "label": "1º Semestre" },
            { "valor": "2", "label": "2º Semestre" }
          ],
          "frente": true,
          "span": 3,
          "colSpan": 3
        },
        {
          "nome": "matriculados",
          "label": "Discentes matriculados",
          "tipo": "numero",
          "min": 0,
          "obrigatorio": true,
          "frente": true,
          "span": 3,
          "colSpan": 3,
          "placeholder": "Ex.: 15"
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Selecione o tema estratégico…"
        },
        {
          "nome": "arquivo_id",
          "label": "Ementa / Plano de Ensino (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6
        }
      ],
      "curso": [
        {
          "nome": "instituicao_id",
          "label": "IES da Rede",
          "secao": "Identificação da Iniciativa / Curso",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Selecione a IES…"
        },
        {
          "nome": "nome",
          "label": "Nome da iniciativa / curso",
          "obrigatorio": true,
          "frente": true,
          "span": 4,
          "colSpan": 8,
          "placeholder": "Nome completo da iniciativa ou curso"
        },
        {
          "nome": "tipo",
          "label": "Tipo",
          "tipo": "select",
          "obrigatorio": true,
          "opcoes": [
            { "valor": "PLE_PLA_ESTRANGEIROS", "label": "Português como Língua Estrangeira / Adicional (PLE/PLA)" },
            { "valor": "LINGUA_ESTRANGEIRA", "label": "Curso de Língua Estrangeira" },
            { "valor": "REFORMA_MATRIZ_CURRICULAR", "label": "Reforma de Matriz Curricular / Ementas Bilíngues" },
            { "valor": "COIL_MODULO_INTERNACIONAL", "label": "Módulo Internacional / COIL" },
            { "valor": "INTERCULTURALIDADE", "label": "Capacitação em Interculturalidade" },
            { "valor": "GESTAO_RI", "label": "Capacitação em Gestão de RI" }
          ],
          "frente": true,
          "colSpan": 6
        },
        {
          "nome": "data_inicio",
          "label": "Data de início",
          "tipo": "data",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "dica": "Data de início da iniciativa ou curso"
        },
        {
          "nome": "ano",
          "label": "Ano de Referência",
          "tipo": "numero",
          "min": 2000,
          "max": 2100,
          "frente": true,
          "colSpan": 2,
          "placeholder": "Ex.: 2026"
        },
        {
          "nome": "docentes",
          "label": "Docentes participantes",
          "secao": "Público Alcançado",
          "tipo": "numero",
          "min": 0,
          "frente": true,
          "colSpan": 4,
          "placeholder": "0"
        },
        {
          "nome": "discentes",
          "label": "Discentes participantes",
          "tipo": "numero",
          "min": 0,
          "frente": true,
          "colSpan": 4,
          "placeholder": "0"
        },
        {
          "nome": "tecnicos",
          "label": "Técnicos participantes",
          "tipo": "numero",
          "min": 0,
          "frente": true,
          "colSpan": 4,
          "placeholder": "0"
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Selecione o tema estratégico…"
        },
        {
          "nome": "arquivo_id",
          "label": "Certificado / Programa (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6
        }
      ],
      "evento": [
        {
          "nome": "instituicao_id",
          "label": "IES da Rede",
          "secao": "Identificação do Evento",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "placeholder": "Selecione a IES…"
        },
        {
          "nome": "titulo",
          "label": "Título do evento / atividade",
          "obrigatorio": true,
          "frente": true,
          "span": 4,
          "colSpan": 8,
          "placeholder": "Nome ou título do evento"
        },
        {
          "nome": "tipo_evento",
          "label": "Tipo de Evento",
          "tipo": "select",
          "opcoes": [
            { "valor": "seminario", "label": "Seminário" },
            { "valor": "congresso", "label": "Congresso" },
            { "valor": "conferencia", "label": "Conferência" },
            { "valor": "reuniao_rede", "label": "Reunião da Rede" },
            { "valor": "aula_magna", "label": "Aula Magna" },
            { "valor": "coloquio", "label": "Colóquio" }
          ],
          "obrigatorio": true,
          "frente": true,
          "span": 3,
          "colSpan": 6
        },
        {
          "nome": "data_realizacao",
          "label": "Data de realização",
          "tipo": "data",
          "obrigatorio": true,
          "frente": true,
          "span": 3,
          "colSpan": 6
        },
        {
          "nome": "publico_estimado",
          "label": "Público Total Estimado",
          "secao": "Público e Descrição",
          "tipo": "numero",
          "min": 0,
          "frente": true,
          "span": 3,
          "colSpan": 6,
          "placeholder": "0"
        },
        {
          "nome": "publico_internacional",
          "label": "Público Internacional",
          "tipo": "numero",
          "min": 0,
          "frente": true,
          "span": 3,
          "colSpan": 6,
          "placeholder": "0"
        },
        {
          "nome": "descricao",
          "label": "Descrição das atividades no campus",
          "tipo": "area",
          "largo": true,
          "obrigatorio": true,
          "span": 6,
          "colSpan": 12,
          "frente": true,
          "placeholder": "Descreva as atividades acadêmicas internacionais realizadas no campus (mínimo 5 caracteres)"
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Selecione o tema estratégico…"
        },
        {
          "nome": "arquivo_id",
          "label": "Programação / Lista de Presença (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6
        }
      ]
    }
  },
  "presencas_internacionais": {
    "titulo": "Estrangeiro Presente na IES",
    "variantes": {
      "": [
        {
          "nome": "instituicao_id",
          "label": "IES da Rede",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Selecione a IES…",
          "dica": "Sigla da IES onde a pessoa estrangeira está atuando"
        },
        {
          "nome": "ppg_id",
          "label": "Programa de Pós-Graduação (PPG)",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Selecione o PPG (opcional)…",
          "dica": "PPG da Rede vinculado à atuação do estrangeiro (tabela tema_ppg)"
        },
        {
          "nome": "identificador",
          "label": "Identificador na IES",
          "tipo": "texto",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Matrícula, SIAPE ou passaporte",
          "dica": "Permite distinguir pessoas únicas sem expor dados sensíveis"
        },
        {
          "nome": "nome",
          "label": "Nome completo",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Nome completo do estrangeiro"
        },
        {
          "nome": "categoria",
          "label": "Categoria",
          "tipo": "select",
          "opcoes": [
            { "valor": "docente", "label": "Docente" },
            { "valor": "pesquisador", "label": "Pesquisador" },
            { "valor": "pos_graduando", "label": "Pós-Graduando" },
            { "valor": "tecnico", "label": "Técnico" }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "pais_origem",
          "label": "País de origem",
          "tipo": "select",
          "lista": "paises",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Selecione o país…"
        },
        {
          "nome": "tipo_vinculo",
          "label": "Tipo de vínculo",
          "tipo": "select",
          "opcoes": [
            { "valor": "contratado", "label": "Contratado no Quadro" },
            { "valor": "pos_doc", "label": "Pós-Doutorado" },
            { "valor": "matriculado", "label": "Matriculado Regular" },
            { "valor": "cooperacao_sem_bolsa", "label": "Cooperação sem Bolsa" },
            { "valor": "visitante_convidado", "label": "Visitante Convidado" },
            { "valor": "mobilidade_formal", "label": "Mobilidade Formal (Dimensão 5)" },
            { "valor": "outro", "label": "Outro" }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "is_mobilidade_formal",
          "label": "É mobilidade formal (Dimensão 5)?",
          "tipo": "booleano",
          "frente": true,
          "colSpan": 4,
          "dica": "Se Sim, será excluído da contagem da Internacionalização em Casa (Dimensão 4)"
        },
        {
          "nome": "data_inicio",
          "label": "Data de início",
          "tipo": "data",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "data_fim",
          "label": "Data de término",
          "tipo": "data",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 4,
          "dica": "Em branco se ainda estiver em andamento"
        },
        {
          "nome": "observacao",
          "label": "Observação",
          "tipo": "area",
          "largo": true,
          "colSpan": 12,
          "frente": true
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Selecione o tema estratégico…"
        }
      ]
    }
  },
  "setor_nao_academico": {
    "titulo": "Parceria / Acordo Intersetorial",
    "variantes": {
      "": [
        {
          "nome": "instituicao_id",
          "label": "IES da Rede",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "dica": "Sigla da IES envolvida"
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [
            { "valor": "Biodiversidade e Sustentabilidade", "label": "Biodiversidade e Sustentabilidade" },
            { "valor": "Saúde Única", "label": "Saúde Única" },
            { "valor": "Equidade, Diversidade e Redução das Desigualdades", "label": "Equidade, Diversidade e Inclusão" },
            { "valor": "Ciência e Inovação para o Desenvolvimento Sustentável", "label": "Ciência e Inovação para o Desenvolvimento Sustentável" }
          ],
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "dica": "Tema estratégico da Rede"
        },
        {
          "nome": "nome_entidade",
          "label": "Nome da Entidade",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "placeholder": "Ex.: Embrapa, Secretarias de Estado, Cooperativas...",
          "dica": "Empresa, governo, terceiro setor ou polo"
        },
        {
          "nome": "tipo_entidade",
          "label": "Classificação da Entidade",
          "tipo": "select",
          "opcoes": [
            { "valor": "EMPRESA", "label": "Empresas & Setor Produtivo" },
            { "valor": "GOVERNO", "label": "Governo & Órgãos Públicos" },
            { "valor": "SOCIEDADE_CIVIL", "label": "Sociedade Civil Organizada" },
            { "valor": "POLO_INOVACAO", "label": "Polos de Inovação & Parques Científicos" },
            { "valor": "TERCEIRO_SETOR", "label": "Terceiro Setor & Fundações" }
          ],
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4
        },
        {
          "nome": "pais",
          "label": "País da Entidade",
          "tipo": "select",
          "lista": "paises",
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "dica": "País de origem (para distinguir parcerias locais e internacionais)"
        },
        {
          "nome": "data_inicio",
          "label": "Data de Início",
          "tipo": "data",
          "frente": true,
          "span": 2,
          "colSpan": 4
        },
        {
          "nome": "data_fim",
          "label": "Data de Fim",
          "tipo": "data",
          "frente": true,
          "span": 2,
          "colSpan": 4
        },
        {
          "nome": "justificativa",
          "label": "Justificativa / Objeto",
          "tipo": "area",
          "obrigatorio": true,
          "frente": true,
          "largo": true,
          "span": 6,
          "colSpan": 12,
          "dica": "Relevância e alinhamento com a internacionalização e metas da Rede (sem anexo de contratos)"
        }
      ]
    }
  },
  "producao_cientifica": {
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
            { "valor": "EXECUCAO_VIGENCIA", "label": "Execução da Vigência" },
            { "valor": "DIAGNOSTICO_2017_2024", "label": "Diagnóstico (2017–2024)" }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "categoria",
          "label": "Categoria",
          "tipo": "select",
          "opcoes": [
            { "valor": "CIENTIFICA", "label": "Científica" },
            { "valor": "TECNOLOGICA", "label": "Tecnológica" },
            { "valor": "IMPACTO_SOCIEDADE", "label": "Impacto na Sociedade" },
            { "valor": "DIVULGACAO", "label": "Divulgação Científica" }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "subtipo",
          "label": "Subtipo / Tipo de produção",
          "tipo": "select",
          "opcoes": [
            { "valor": "artigo", "label": "Artigo em periódico indexado" },
            { "valor": "capitulo", "label": "Capítulo de livro" },
            { "valor": "livro", "label": "Livro publicado" },
            { "valor": "anais", "label": "Trabalho completo em anais de evento" },
            { "valor": "patente", "label": "Patente / Registro de PI" },
            { "valor": "software", "label": "Software / Produto tecnológico" },
            { "valor": "outro", "label": "Outro" }
          ],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Selecione o subtipo…"
        },
        {
          "nome": "ano",
          "label": "Ano de publicação",
          "tipo": "numero",
          "min": 2017,
          "max": 2031,
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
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
          "nome": "possui_credito_capes",
          "label": "Possui crédito obrigatório CAPES (Código 001)?",
          "tipo": "booleano",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "dica": "Menção: 'O presente trabalho foi realizado com apoio da CAPES - Código 001'"
        },
        {
          "nome": "is_destaque_impacto",
          "label": "Destaque de impacto na sociedade (até 3 por IES/tema)",
          "tipo": "booleano",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6,
          "dica": "Limite máximo de 3 produções em destaque por IES e tema"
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
    "titulo": "Bolsa de Mobilidade",
    "variantes": {
      "": [
        {
          "nome": "instituicao_id",
          "label": "IES de Vínculo",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "dica": "Sigla da IES da Rede à qual a bolsa está vinculada."
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "dica": "Tema estratégico da concessão."
        },
        {
          "nome": "projeto_id",
          "label": "Projeto (opcional)",
          "tipo": "texto",
          "dica": "ID do projeto de cooperação vinculado (opcional)."
        },
        {
          "nome": "beneficiario_nome",
          "label": "Nome do Beneficiário",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "dica": "Nome completo do bolsista (obrigatório na execução)."
        },
        {
          "nome": "beneficiario_id",
          "label": "ID / CPF do Beneficiário",
          "tipo": "texto",
          "dica": "Identificador em beneficiarios (opcional)."
        },
        {
          "nome": "tipo_fluxo",
          "label": "Sentido do Fluxo",
          "tipo": "select",
          "obrigatorio": true,
          "valorPadrao": "OUT",
          "opcoes": [
            { "valor": "OUT", "label": "OUT (Saída — Brasil ao exterior)" },
            { "valor": "IN", "label": "IN (Entrada — Estrangeiro ao Brasil)" }
          ],
          "frente": true
        },
        {
          "nome": "categoria_beneficiario",
          "label": "Categoria do Beneficiário",
          "tipo": "select",
          "obrigatorio": true,
          "opcoes": [
            { "valor": "pos_graduando", "label": "Pós-graduando (Mestrado/Doutorado)" },
            { "valor": "docente", "label": "Docente" },
            { "valor": "pesquisador", "label": "Pesquisador" },
            { "valor": "tecnico", "label": "Técnico Administrativo" }
          ],
          "frente": true
        },
        {
          "nome": "modalidade",
          "label": "Modalidade da Bolsa",
          "tipo": "select",
          "obrigatorio": true,
          "opcoes": [
            "DOUTORADO_SANDUICHE",
            "PROFESSOR_VISITANTE_JUNIOR",
            "PROFESSOR_VISITANTE_SENIOR",
            "CAPACITACAO_CURTA",
            "PROFESSOR_VISITANTE_BRASIL",
            "JOVEM_TALENTO",
            "POS_DOC_EXTERIOR",
            "DOUTORADO_SANDUICHE_BRASIL"
          ],
          "frente": true,
          "dica": "Modalidade oficial do Programa CAPES-Global (Edital 13/2025)."
        },
        {
          "nome": "com_acordo",
          "label": "Vinculada a Acordo Formal?",
          "tipo": "booleano",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "acordo_id",
          "label": "Acordo de Cooperação Vinculado",
          "tipo": "texto",
          "visivelQuando": { "campo": "com_acordo", "valor": "true" },
          "dica": "UUID do acordo formal em acordos_cooperacao."
        },
        {
          "nome": "pais_origem",
          "label": "País de Origem",
          "tipo": "texto",
          "frente": true,
          "dica": "Obrigatório para fluxos IN (ex.: Alemanha, Portugal)."
        },
        {
          "nome": "pais_destino",
          "label": "País de Destino",
          "tipo": "texto",
          "frente": true,
          "dica": "Obrigatório para fluxos OUT (ex.: Estados Unidos, Reino Unido)."
        },
        {
          "nome": "continente",
          "label": "Continente",
          "tipo": "select",
          "obrigatorio": true,
          "opcoes": [
            "AFRICA",
            "AMERICA_NORTE",
            "AMERICA_LATINA_CARIBE",
            "ASIA",
            "EUROPA",
            "OCEANIA"
          ],
          "frente": true
        },
        {
          "nome": "is_brics",
          "label": "País BRICS?",
          "tipo": "booleano",
          "frente": true
        },
        {
          "nome": "fonte_recurso",
          "label": "Fonte de Recurso",
          "tipo": "select",
          "obrigatorio": true,
          "opcoes": [
            "CAPES_GLOBAL",
            "FAP",
            "CONTRAPARTIDA_IES",
            "OUTRA_AGENCIA"
          ],
          "frente": true
        },
        {
          "nome": "ano",
          "label": "Ano de Referência",
          "tipo": "numero",
          "min": 2020,
          "max": 2040,
          "obrigatorio": true,
          "frente": true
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
          "nome": "duracao_meses",
          "label": "Duração (meses)",
          "tipo": "numero",
          "min": 0.5,
          "frente": true
        },
        {
          "nome": "valor_mensal",
          "label": "Valor Mensal (R$ / Moeda)",
          "tipo": "moeda"
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            "planejada",
            "implementada",
            "em_curso",
            "concluida",
            "cancelada",
            "desistencia"
          ],
          "frente": true
        },
        {
          "nome": "origem_registro",
          "label": "Origem do Registro",
          "tipo": "select",
          "opcoes": [
            "MANUAL_EXTERNO",
            "SISTEMA_PEDIDOS"
          ],
          "dica": "'MANUAL_EXTERNO' (lançamento manual) | 'SISTEMA_PEDIDOS' (gerada via pedidos)"
        },
        {
          "nome": "arquivo_id",
          "label": "Documento Comprobatório (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true,
          "dica": "Carta de aceite, Termo de Outorga ou Comprovante de chegada."
        }
      ]
    }
  },
  "missoes_trabalho": {
    "titulo": "Missão de Trabalho Internacional",
    "variantes": {
      "": [
        {
          "nome": "titulo",
          "label": "Título da Missão",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "dica": "Objeto ou título resumido da missão internacional."
        },
        {
          "nome": "membro_nome",
          "label": "Nome do Participante",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "dica": "Nome completo do docente, pesquisador ou gestor participante."
        },
        {
          "nome": "categoria_membro",
          "label": "Categoria do Participante",
          "tipo": "select",
          "opcoes": [
            "docente",
            "pesquisador",
            "tecnico",
            "gestor_comite"
          ],
          "frente": true
        },
        {
          "nome": "tipo_missao",
          "label": "Tipo de Missão",
          "tipo": "select",
          "opcoes": [
            "prospecao_parceria",
            "pesquisa_campo",
            "reuniao_rede",
            "evento_cientifico"
          ],
          "frente": true
        },
        {
          "nome": "nivel",
          "label": "Nível de Alocação (Exclusivo)",
          "tipo": "select",
          "obrigatorio": true,
          "opcoes": [
            { "valor": "comite_gestor", "label": "Comitê Gestor / IES" },
            { "valor": "tema", "label": "Tema Estratégico" },
            { "valor": "projeto", "label": "Projeto de Cooperação" }
          ],
          "frente": true,
          "dica": "Exige exatamente um vínculo exclusivo: IES (Comitê Gestor) OU Tema OU Projeto."
        },
        {
          "nome": "instituicao_id",
          "label": "IES (Comitê Gestor)",
          "tipo": "select",
          "opcoes": [],
          "visivelQuando": { "campo": "nivel", "valor": "comite_gestor" },
          "obrigatorioQuando": { "campo": "nivel", "valor": "comite_gestor" },
          "frente": true
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "visivelQuando": { "campo": "nivel", "valor": "tema" },
          "obrigatorioQuando": { "campo": "nivel", "valor": "tema" },
          "frente": true
        },
        {
          "nome": "projeto_id",
          "label": "Projeto de Cooperação (ID)",
          "tipo": "texto",
          "visivelQuando": { "campo": "nivel", "valor": "projeto" },
          "obrigatorioQuando": { "campo": "nivel", "valor": "projeto" },
          "frente": true
        },
        {
          "nome": "pais_destino",
          "label": "País de Destino",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "duracao_dias",
          "label": "Duração (dias — 7 a 20)",
          "tipo": "numero",
          "min": 7,
          "max": 20,
          "obrigatorio": true,
          "frente": true,
          "dica": "Regra normativa CAPES (Portaria 132/2016 e Anexo V): estritamente entre 7 e 20 dias."
        },
        {
          "nome": "ano",
          "label": "Ano de Referência",
          "tipo": "numero",
          "min": 2020,
          "max": 2040,
          "obrigatorio": true,
          "frente": true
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
          "nome": "auxilio_deslocamento",
          "label": "Auxílio Deslocamento?",
          "tipo": "booleano"
        },
        {
          "nome": "seguro_viagem",
          "label": "Seguro Viagem?",
          "tipo": "booleano"
        },
        {
          "nome": "valor_passagens",
          "label": "Valor Passagens (R$)",
          "tipo": "moeda"
        },
        {
          "nome": "valor_diarias",
          "label": "Valor Diárias (R$)",
          "tipo": "moeda"
        },
        {
          "nome": "valor_seguro",
          "label": "Valor Seguro Viagem (R$)",
          "tipo": "moeda"
        },
        {
          "nome": "valor_total",
          "label": "Valor Total (R$)",
          "tipo": "moeda",
          "frente": true
        },
        {
          "nome": "com_acordo",
          "label": "Vinculada a Acordo Formal?",
          "tipo": "booleano"
        },
        {
          "nome": "acordo_id",
          "label": "Acordo Vinculado (UUID)",
          "tipo": "texto",
          "visivelQuando": { "campo": "com_acordo", "valor": "true" }
        },
        {
          "nome": "descricao",
          "label": "Objetivos e Atividades da Missão",
          "tipo": "area",
          "largo": true
        },
        {
          "nome": "origem_registro",
          "label": "Origem do Registro",
          "tipo": "select",
          "opcoes": [
            "MANUAL_EXTERNO",
            "SISTEMA_PEDIDOS"
          ]
        },
        {
          "nome": "arquivo_id",
          "label": "Relatório / Comprovantes da Missão (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true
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
          "tipo": "texto",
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
          "tipo": "area",
          "largo": true,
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
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Selecione o tema estratégico…"
        }
      ]
    }
  },
  "comunicacao": {
    "titulo": "Ação de Comunicação e Divulgação",
    "variantes": {
      "": [
        {
          "nome": "titulo_acao",
          "label": "Título da publicação / ação",
          "secao": "DADOS GERAIS",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "placeholder": "Ex: Lançamento do edital de mobilidade internacional da Rede GAIA"
        },
        {
          "nome": "tipo_midia",
          "label": "Tipo de mídia / publicação",
          "tipo": "select",
          "opcoes": [
            { "valor": "SITE_INSTITUCIONAL", "label": "Site Institucional / Portal / Newsletter" },
            { "valor": "REDE_SOCIAL", "label": "Rede Social" },
            { "valor": "IMPRENSA", "label": "Imprensa / Matéria" },
            { "valor": "EVENTO", "label": "Evento / Lançamento" },
            { "valor": "OUTRO", "label": "Outro" }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "canal",
          "label": "Canal de divulgação",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Ex: Portal UFG, Instagram, Boletim...",
          "dica": "mídia de veiculação"
        },
        {
          "nome": "ies",
          "label": "IES responsável",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "dica": "sigla da IES responsável"
        },
        {
          "nome": "data_publicacao",
          "label": "Data de veiculação",
          "tipo": "data",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "ano",
          "label": "Ano",
          "tipo": "numero",
          "min": 2020,
          "max": 2040,
          "frente": true,
          "colSpan": 2
        },
        {
          "nome": "idioma",
          "label": "Idioma",
          "tipo": "select",
          "opcoes": [
            { "valor": "PORTUGUES", "label": "Português" },
            { "valor": "INGLES", "label": "Inglês" },
            { "valor": "ESPANHOL", "label": "Espanhol" },
            { "valor": "OUTRO", "label": "Outro" }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6
        },
        {
          "nome": "url_comprovacao",
          "label": "Link da publicação / comprovação",
          "secao": "PUBLICAÇÃO E COMPROVAÇÃO",
          "tipo": "url",
          "obrigatorio": false,
          "placeholder": "https://...",
          "frente": true,
          "colSpan": 8,
          "dica": "URL acessível (https://...)"
        },
        {
          "nome": "cita_capes",
          "label": "Menção explícita à CAPES",
          "tipo": "booleano",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 4,
          "dica": "Exigência de crédito explícito ao financiamento do Programa CAPES-Global.Edu nas peças de divulgação."
        },
        {
          "nome": "arquivo_id",
          "label": "Comprovante / PDF da Publicação",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true,
          "colSpan": 6
        },
        {
          "nome": "autor",
          "label": "Autor / Responsável",
          "secao": "MAIS DETALHES",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Nome do autor, jornalista ou setor responsável"
        },
        {
          "nome": "destaque",
          "label": "Destaque no portal institucional",
          "tipo": "booleano",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6
        },
        {
          "nome": "resumo",
          "label": "Resumo / descrição da divulgação",
          "tipo": "area",
          "obrigatorio": false,
          "rows": 4,
          "frente": true,
          "largo": true,
          "colSpan": 12
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Selecione o tema estratégico…"
        }
      ]
    }
  },
  "comunicacao_ppgs": {
    "titulo": "Página do Programa de Pós-Graduação em Língua Estrangeira",
    "variantes": {
      "": [
        {
          "nome": "ies",
          "label": "IES da Rede",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Selecione a IES…",
          "dica": "Selecione a Instituição de Ensino Superior participante da Rede à qual o Programa de Pós-Graduação está vinculado."
        },
        {
          "nome": "ppg",
          "label": "Programa de Pós-Graduação (PPG)",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Selecione o PPG…",
          "dica": "Selecione o Programa de Pós-Graduação cadastrado na Estrutura da Rede (tabela tema_ppg)."
        },
        {
          "nome": "nota",
          "label": "Nota CAPES",
          "tipo": "select",
          "opcoes": [
            { "valor": "3", "label": "3" },
            { "valor": "4", "label": "4" },
            { "valor": "5", "label": "5" },
            { "valor": "6", "label": "6" },
            { "valor": "7", "label": "7" }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 2,
          "placeholder": "Selecione...",
          "dica": "Nota vigente do PPG na Avaliação Quadrienal da CAPES (elegíveis apenas programas com nota entre 3 e 7; cursos nota 'A' não são elegíveis)."
        },
        {
          "nome": "idiomas",
          "label": "Idiomas Disponíveis",
          "tipo": "checklist",
          "itens": [
            "Inglês",
            "Espanhol",
            "Francês",
            "Outro(s)"
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "dica": "Selecione os idiomas estrangeiros em que a página do PPG está publicada e acessível."
        },
        {
          "nome": "link",
          "label": "Link da Página Traduzida",
          "tipo": "url",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 5,
          "placeholder": "https://...",
          "dica": "Insira a URL direta e pública da versão em língua estrangeira do site/hotsite do PPG (contendo linhas de pesquisa, corpo docente e informações para candidatos estrangeiros)."
        },
        {
          "nome": "traducao_verificada_em",
          "label": "Data da Verificação",
          "tipo": "data",
          "obrigatorio": true,
          "maxHoje": true,
          "frente": true,
          "colSpan": 3,
          "dica": "Data em que a equipe institucional verificou o funcionamento do link e a atualização do conteúdo em língua estrangeira."
        },
        {
          "nome": "situacao_pagina",
          "label": "Situação da Página",
          "tipo": "select",
          "opcoes": [
            "Publicada e Ativa",
            "Em Atualização de Conteúdo",
            "Em Processo de Tradução"
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Selecione...",
          "dica": "Indique o estágio atual de publicação da página multilíngue do programa."
        },
        {
          "nome": "observacoes",
          "label": "Conteúdos Disponibilizados / Observações",
          "tipo": "area",
          "obrigatorio": false,
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "rows": 2,
          "maxlength": 500,
          "placeholder": "Ex.: Apresentação do PPG, linhas de pesquisa, corpo docente (Lattes/ORCID), processo seletivo para estrangeiros e ementas traduzidas.",
          "dica": "Detalhe resumidamente as seções e documentos traduzidos disponíveis na página (ex.: regulamentos, editais, ementas) para fins de avaliação do Anexo III."
        }
      ]
    }
  },
  "riscos": {
    "titulo": "Risco Institucional",
    "variantes": {
      "": [
        {
          "nome": "titulo",
          "label": "Descrição do risco",
          "secao": "IDENTIFICAÇÃO DO RISCO",
          "obrigatorio": true,
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "placeholder": "Ex: Atraso na liberação de vistos ou restrições orçamentárias para missões",
          "dica": "Descrição do risco institucional mapeado"
        },
        {
          "nome": "categoria",
          "label": "Categoria",
          "tipo": "select",
          "opcoes": [
            "Operacional e Sistêmico",
            "Contextual e Ambiental",
            "Orçamentário e Financeiro",
            "Logístico e Migratório",
            "Acadêmico e Institucional"
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "instituicao_id",
          "label": "IES Responsável",
          "tipo": "select",
          "opcoes": [],
          "lista": "ies",
          "frente": true,
          "colSpan": 4,
          "placeholder": "Selecione a IES…"
        },
        {
          "nome": "ano_referencia",
          "label": "Ano de Referência",
          "tipo": "numero",
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "prazo_mitigacao",
          "label": "Prazo para Mitigação",
          "tipo": "data",
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "probabilidade",
          "label": "Probabilidade",
          "tipo": "select",
          "opcoes": [
            { "valor": "baixa", "label": "Baixa" },
            { "valor": "media", "label": "Média" },
            { "valor": "alta", "label": "Alta" }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "impacto",
          "label": "Impacto",
          "tipo": "select",
          "opcoes": [
            { "valor": "baixo", "label": "Baixo" },
            { "valor": "medio", "label": "Médio" },
            { "valor": "alto", "label": "Alto" }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "responsavel",
          "label": "Instância / Responsável",
          "secao": "MITIGAÇÃO E CONTROLE",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Ex: Comitê Gestor, Comitê Administrativo ou Coordenação de Tema",
          "dica": "Órgão ou instância responsável pelo monitoramento"
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            { "valor": "identificado", "label": "Identificado" },
            { "valor": "em_monitoramento", "label": "Em monitoramento" },
            { "valor": "mitigado", "label": "Mitigado" },
            { "valor": "ocorrido_contingencia", "label": "Ocorrido / Em contingência" }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6
        },
        {
          "nome": "mitigacao",
          "label": "Ação / Estratégia de mitigação",
          "tipo": "area",
          "obrigatorio": true,
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "rows": 4,
          "placeholder": "Descreva as medidas preventivas, de contingência ou realocação previstas...",
          "dica": "Ação ou estratégia de mitigação adotada"
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Selecione o tema estratégico…"
        }
      ]
    }
  },
  "afastamentos": {
    "titulo": "Afastamento / Concessão",
    "variantes": {
      "": [
        {
          "nome": "beneficiario",
          "label": "Nome do Beneficiário",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "dica": "Nome completo do pesquisador, docente ou discente"
        },
        {
          "nome": "ies",
          "label": "IES de Vínculo",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "dica": "Instituição da Rede à qual está vinculado"
        },
        {
          "nome": "vinculo_tipo",
          "label": "Vínculo Funcional / Acadêmico",
          "tipo": "select",
          "opcoes": [
            { "valor": "Docente Permanente", "label": "Docente Permanente" },
            { "valor": "Pesquisador", "label": "Pesquisador" },
            { "valor": "Discente de Doutorado", "label": "Discente de Doutorado" },
            { "valor": "Discente de Mestrado", "label": "Discente de Mestrado" },
            { "valor": "Técnico Administrativo", "label": "Técnico Administrativo" }
          ],
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "dica": "Categoria do beneficiário na IES"
        },
        {
          "nome": "modalidade",
          "label": "Modalidade da Concessão",
          "tipo": "select",
          "opcoes": [
            { "valor": "Doutorado Sanduíche no Exterior", "label": "Doutorado Sanduíche no Exterior (OUT)" },
            { "valor": "Professor Visitante no Exterior (PVE)", "label": "Professor Visitante no Exterior - PVE (OUT)" },
            { "valor": "Capacitação / Curta Duração", "label": "Capacitação / Curta Duração (OUT)" },
            { "valor": "Doutorado Pleno no Exterior", "label": "Doutorado Pleno no Exterior (OUT)" },
            { "valor": "Pós-Doutorado no Exterior", "label": "Pós-Doutorado no Exterior (OUT)" },
            { "valor": "Professor Visitante no Brasil (PVB)", "label": "Professor Visitante no Brasil - PVB (IN)" },
            { "valor": "Doutorado Sanduíche no Brasil", "label": "Doutorado Sanduíche no Brasil (IN)" },
            { "valor": "Pós-Doutorado no Brasil", "label": "Pós-Doutorado no Brasil (IN)" },
            { "valor": "Jovem Talento no Brasil", "label": "Jovem Talento no Brasil (IN)" },
            { "valor": "Cátedra / Pesquisador Visitante", "label": "Cátedra / Pesquisador Visitante (IN)" }
          ],
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "dica": "Modalidade de bolsa e mobilidade IN/OUT do Edital CAPES"
        },
        {
          "nome": "destino",
          "label": "Destino / País",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "dica": "Instituição parceira e país de destino ou acolhimento"
        },
        {
          "nome": "autorizacao_capes",
          "label": "Termo de Outorga / Portaria CAPES",
          "tipo": "texto",
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "dica": "Número do ato formal, portaria ou termo de concessão"
        },
        {
          "nome": "data_inicio",
          "label": "Data de Início",
          "tipo": "data",
          "obrigatorio": true,
          "frente": true,
          "span": 3,
          "colSpan": 6
        },
        {
          "nome": "data_fim",
          "label": "Data de Fim",
          "tipo": "data",
          "frente": true,
          "span": 3,
          "colSpan": 6
        },
        {
          "nome": "motivo",
          "label": "Finalidade / Missão Detalhada",
          "tipo": "texto",
          "frente": true,
          "span": 4,
          "colSpan": 8,
          "dica": "Objeto de pesquisa, missão de trabalho ou estudos"
        },
        {
          "nome": "data_solicitacao",
          "label": "Data da Solicitação Formal",
          "tipo": "data",
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "dica": "Data do pedido institucional"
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
    "titulo": "Chamada Interna de Mobilidade",
    "variantes": {
      "": [
        {
          "nome": "numero",
          "label": "Número do Edital",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Ex.: Edital 01/2026-GAIA/UFG",
          "dica": "ex.: Edital 01/2026-GAIA/UFG"
        },
        {
          "nome": "titulo",
          "label": "Título da Chamada",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "dica": "Denominação da chamada ou seleção"
        },
        {
          "nome": "ies_emissora",
          "label": "IES Emissora",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "dica": "Instituição da Rede responsável"
        },
        {
          "nome": "tipo_fluxo",
          "label": "Sentido do Fluxo",
          "tipo": "select",
          "opcoes": [
            { "valor": "OUT", "label": "Saída (OUT)" },
            { "valor": "IN", "label": "Entrada (IN)" }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "dica": "Sentido da mobilidade fomentada"
        },
        {
          "nome": "publico_alvo",
          "label": "Modalidade (CAPES-Global)",
          "tipo": "select",
          "opcoes": [
            { "valor": "Doutorado Sanduíche", "label": "Doutorado Sanduíche" },
            { "valor": "Professor Visitante Júnior", "label": "Professor Visitante Júnior" },
            { "valor": "Professor Visitante Sênior", "label": "Professor Visitante Sênior" },
            { "valor": "Capacitação de Curta Duração", "label": "Capacitação de Curta Duração" },
            { "valor": "Professor Visitante no Brasil", "label": "Professor Visitante no Brasil" },
            { "valor": "Jovem Talento com Experiência no Exterior", "label": "Jovem Talento com Experiência no Exterior" },
            { "valor": "Pós-Doutorado com Experiência no Exterior", "label": "Pós-Doutorado com Experiência no Exterior" },
            { "valor": "Doutorado Sanduíche no Brasil", "label": "Doutorado Sanduíche no Brasil" }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "dica": "Modalidade do Programa CAPES-Global contemplada"
        },
        {
          "nome": "vagas",
          "label": "Cotas / Vagas",
          "tipo": "numero",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "dica": "Número de bolsas ofertadas"
        },
        {
          "nome": "data_publicacao",
          "label": "Publicação",
          "tipo": "data",
          "frente": true,
          "colSpan": 6
        },
        {
          "nome": "data_resultado",
          "label": "Resultado",
          "tipo": "data",
          "frente": true,
          "colSpan": 6
        },
        {
          "nome": "link",
          "label": "Link do Edital",
          "tipo": "url",
          "placeholder": "https://...",
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "dica": "URL do edital ou portal institucional"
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
    "titulo": "Relatório / Prestação de Contas",
    "variantes": {
      "": [
        {
          "nome": "tipo_relatorio",
          "label": "Tipo de Relatório",
          "tipo": "select",
          "obrigatorio": true,
          "opcoes": [
            { "valor": "RELATORIO_ANUAL_MONITORAMENTO", "label": "Relatório Anual de Monitoramento (1º e 3º ano)" },
            { "valor": "AVALIACAO_INTERMEDIARIA", "label": "Relatório de Avaliação Intermediária (2º ano / Regra 80%)" },
            { "valor": "AVALIACAO_FINAL", "label": "Relatório de Avaliação Final (5º ano / Regra 80%)" },
            { "valor": "PRESTACAO_CONTAS_FINANCEIRA", "label": "Prestação de Contas Financeira (RCO / AUXPE / TED)" },
            { "valor": "INDICADORES_EVOLUCAO", "label": "Relatório de Indicadores de Evolução (Anexo III)" }
          ],
          "frente": true,
          "dica": "Tipo oficial de relatório previsto no Edital CAPES nº 13/2025."
        },
        {
          "nome": "titulo",
          "label": "Título",
          "tipo": "texto",
          "frente": true,
          "dica": "Título descritivo da peça ou entrega (opcional)."
        },
        {
          "nome": "ies",
          "label": "IES Responsável",
          "tipo": "select",
          "opcoes": [],
          "frente": true,
          "dica": "Sigla da IES responsável pela entrega (ou geral da Rede)."
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "frente": true,
          "dica": "Tema estratégico vinculado ao relatório (opcional)."
        },
        {
          "nome": "ano_referencia",
          "label": "Ano de Referência",
          "tipo": "numero",
          "min": 2020,
          "max": 2040,
          "frente": true,
          "dica": "Exercício coberto pelo relatório."
        },
        {
          "nome": "prazo_limite",
          "label": "Prazo Limite",
          "tipo": "data",
          "frente": true,
          "dica": "'AAAA-MM-DD' — data-limite oficial na CAPES."
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "obrigatorio": true,
          "opcoes": [
            { "valor": "PENDENTE", "label": "Pendente" },
            { "valor": "EM_PREENCHIMENTO", "label": "Em Preenchimento" },
            { "valor": "CONCLUIDO", "label": "Concluído" },
            { "valor": "ENVIADO", "label": "Enviado à CAPES" },
            { "valor": "APROVADO", "label": "Aprovado pela CAPES" }
          ],
          "frente": true
        },
        {
          "nome": "data_envio",
          "label": "Data de Envio",
          "tipo": "data"
        },
        {
          "nome": "protocolo_sei",
          "label": "Protocolo SEI",
          "tipo": "texto",
          "dica": "Número do protocolo SEI/CAPES."
        },
        {
          "nome": "arquivo_id",
          "label": "Arquivo do Relatório (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true,
          "dica": "PDF oficial do relatório ou prestação de contas."
        },
        {
          "nome": "justificativa_nao_execucao",
          "label": "Justificativa de Não Execução (< 80% Metas)",
          "tipo": "area",
          "largo": true,
          "dica": "Texto fundamentado, exigido quando a rede não atinge 80% das metas do Plano de Ação no período avaliado."
        },
        {
          "nome": "parecer_capes",
          "label": "Parecer da CAPES",
          "tipo": "area",
          "largo": true,
          "dica": "Retorno ou diligência oficial da CAPES."
        },
        {
          "nome": "pendencias",
          "label": "Pendências",
          "tipo": "texto",
          "dica": "Itens pendentes para saneamento."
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
        },
        {
          "nome": "valor",
          "label": "Valor (R$)",
          "tipo": "moeda",
          "frente": true,
          "dica": "Valor total da despesa realizada"
        },
        {
          "nome": "exercicio",
          "label": "Exercício (Ano)",
          "tipo": "numero",
          "frente": true,
          "dica": "Ano do exercício financeiro da despesa"
        },
        {
          "nome": "rubrica",
          "label": "Rubrica",
          "tipo": "select",
          "opcoes": [
            "missoes_trabalho",
            "manutencao_projetos",
            "bolsas"
          ],
          "frente": true,
          "dica": "Rubrica oficial do Edital 13/2025"
        },
        {
          "nome": "meio_pagamento_auxpe",
          "label": "Meio de Pagamento AUXPE",
          "tipo": "select",
          "opcoes": [
            "CARTAO_PESQUISADOR",
            "TRANSFERENCIA_BANCARIA",
            "CAMBIO_INTERNACIONAL"
          ],
          "frente": true,
          "dica": "Meio de pagamento conforme Manual AUXPE"
        },
        {
          "nome": "vedacao_verificada",
          "label": "Vedação Verificada (Edital 13/2025)",
          "tipo": "booleano",
          "frente": true,
          "dica": "Confirma ausência de despesas vedadas pelo Edital 13/2025"
        },
        {
          "nome": "arquivo_id",
          "label": "Nota Fiscal / Comprovante (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true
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
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "frente": true
        },
        {
          "nome": "valor_repassado",
          "label": "Valor Repassado (R$)",
          "tipo": "moeda",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "ano",
          "label": "Exercício / Ano",
          "tipo": "numero",
          "min": 2020,
          "max": 2040,
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "arquivo_id",
          "label": "Termo / Extrato AUXPE (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true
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
          "label": "Tipo de Contrapartida",
          "tipo": "select",
          "opcoes": [
            { "valor": "temas_internacionais_letivas", "label": "Atividades letivas sobre temas internacionais (Compromisso I)" },
            { "valor": "paginas_ppg_outros_idiomas", "label": "Páginas dos PPGs em outros idiomas (Compromisso II)" },
            { "valor": "treinamento_capacitacao", "label": "Treinamento e capacitação da equipe (Compromisso III)" },
            { "valor": "acolhimento_visitantes", "label": "Acolhimento a visitantes estrangeiros (Compromisso IV)" },
            { "valor": "compartilhamento_capacitacao_linguistica", "label": "Compartilhamento de capacitação linguística (Compromisso V)" }
          ],
          "obrigatorio": true,
          "frente": true,
          "dica": "Compromisso institucional da Rede ou categoria complementar de contrapartida"
        },
        {
          "nome": "codigo_contrapartida",
          "label": "Código da Contrapartida",
          "tipo": "select",
          "opcoes": [
            { "valor": "I_ATIVIDADES_LETIVAS_INT", "label": "I — Atividades Letivas Internacionais" },
            { "valor": "II_PAGINAS_PPG_IDIOMAS", "label": "II — Páginas dos PPGs em Outros Idiomas" },
            { "valor": "III_TREINAMENTO_CAPACITACAO", "label": "III — Treinamento e Capacitação" },
            { "valor": "IV_ACOLHIMENTO_VISITANTES", "label": "IV — Acolhimento a Visitantes Estrangeiros" },
            { "valor": "V_COMPARTILHAMENTO_IDIOMAS", "label": "V — Compartilhamento de Capacitação Linguística" }
          ],
          "frente": true
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico (Opcional)",
          "tipo": "select",
          "opcoes": [],
          "lista": "temas",
          "frente": true,
          "placeholder": "Selecione o tema estratégico…"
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
          "nome": "arquivo_id",
          "label": "Comprovante da Contrapartida (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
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
          "label": "IES Beneficiária",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "dica": "Sigla da IES da Rede beneficiada pelo aporte da FAP"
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
          "nome": "tema_id",
          "label": "Tema Estratégico (Opcional)",
          "tipo": "select",
          "opcoes": [],
          "frente": true
        },
        {
          "nome": "arquivo_id",
          "label": "Carta de Anuência / Termo FAP (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true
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
    "titulo": "Plano de Governança da Rede",
    "variantes": {
      "": [
        {
          "nome": "organograma_deliberativo",
          "label": "Organograma Deliberativo e Atribuições",
          "secao": "INSTÂNCIAS DE GOVERNANÇA E ATRIBUIÇÕES",
          "tipo": "area",
          "colSpan": 12,
          "largo": true,
          "frente": true,
          "obrigatorio": true,
          "rows": 6,
          "dica": "Consolida as responsabilidades do Comitê Gestor, Comitê Administrativo, Coordenadores de Temas Estratégicos e justificativa da composição da Rede."
        },
        {
          "nome": "politica_distribuicao_recursos",
          "label": "Política de Distribuição Equitativa de Recursos",
          "tipo": "area",
          "colSpan": 12,
          "largo": true,
          "frente": true,
          "obrigatorio": true,
          "rows": 5,
          "dica": "Regras e critérios transparentes de rateio de recursos e bolsas entre as 6 IES e os 4 Temas Estratégicos."
        },
        {
          "nome": "diretrizes_inclusao_assimetrias",
          "label": "Diretrizes de Inclusão e Redução de Assimetrias",
          "secao": "ESTRATÉGIAS TRANSVERSAIS, RISCOS E CONTRAPARTIDAS (Edital 13/2025)",
          "tipo": "area",
          "colSpan": 12,
          "largo": true,
          "frente": true,
          "obrigatorio": true,
          "rows": 5,
          "dica": "Ações afirmativas, inclusão, compartilhamento e estratégias de superação de assimetrias regionais."
        },
        {
          "nome": "plano_comunicacao_difusao",
          "label": "Plano de Comunicação e Difusão Científica",
          "tipo": "area",
          "colSpan": 12,
          "largo": true,
          "frente": true,
          "obrigatorio": true,
          "rows": 5,
          "dica": "Estratégias de divulgação científica e comunicação institucional em português e língua estrangeira."
        },
        {
          "nome": "gestao_riscos_mitigacao",
          "label": "Gestão de Riscos, Controle e Mitigação",
          "tipo": "area",
          "colSpan": 12,
          "largo": true,
          "frente": true,
          "obrigatorio": true,
          "rows": 5,
          "dica": "Mecanismos de controle, monitoramento de metas e planos de contingência/mitigação de riscos."
        },
        {
          "nome": "contrapartidas_institucionais",
          "label": "Contrapartidas Institucionais da Rede",
          "tipo": "area",
          "colSpan": 12,
          "largo": true,
          "frente": true,
          "obrigatorio": true,
          "rows": 4,
          "dica": "Compromissos institucionais e aportes das IES consorciadas (Compromissos I a V do Edital)."
        },
        {
          "nome": "ano_vigencia",
          "label": "Ano de Vigência",
          "tipo": "numero",
          "min": 2020,
          "max": 2040,
          "frente": true,
          "obrigatorio": true,
          "dica": "Ano de referência de vigência do Plano de Governança (ex.: 2025)."
        },
        {
          "nome": "arquivo_id",
          "label": "Plano de Governança Assinado (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true,
          "obrigatorio": true,
          "dica": "Documento oficial assinado do Plano de Governança da Rede."
        }
      ]
    }
  },
  "projetos": {
    "titulo": "Projeto da Rede",
    "variantes": {
      "": [
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "dica": "Tema Estratégico ao qual o projeto está vinculado."
        },
        {
          "nome": "titulo",
          "label": "Título do Projeto",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "dica": "Nome oficial do projeto estratégico da Rede."
        },
        {
          "nome": "ies_executora",
          "label": "IES Executora Principal",
          "tipo": "select",
          "opcoes": [],
          "frente": true,
          "dica": "Sigla da IES responsável pela execução principal."
        },
        {
          "nome": "coordenador",
          "label": "Coordenador do Projeto",
          "tipo": "texto",
          "frente": true
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            "ativo",
            "concluido",
            "suspenso"
          ],
          "frente": true
        },
        {
          "nome": "descricao",
          "label": "Descrição e Objetivos",
          "tipo": "area",
          "largo": true
        }
      ]
    }
  },
  "planos": {
    "titulo": "Ação do Plano de Ação",
    "variantes": {
      "": [
        {
          "nome": "tema",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 12,
          "secao": "Seção 1 — Dados da Ação",
          "placeholder": "Selecione o tema…"
        },
        {
          "nome": "titulo",
          "label": "Título da Ação",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "placeholder": "Título objetivo da ação do plano"
        },
        {
          "nome": "ies",
          "label": "IES Responsável",
          "tipo": "select",
          "opcoes": [],
          "frente": true,
          "colSpan": 5,
          "placeholder": "Selecione a IES…",
          "dica": "Quem executa a ação — coordenadora e associadas cadastram no mesmo tema"
        },
        {
          "nome": "tipo",
          "label": "Tipo de Ação",
          "tipo": "select",
          "frente": true,
          "colSpan": 4,
          "placeholder": "Selecione o tipo…",
          "opcoes": [
            { "valor": "pesquisa", "label": "Pesquisa" },
            { "valor": "projeto_pesquisa", "label": "Projeto de pesquisa" },
            { "valor": "ensino", "label": "Ensino" },
            { "valor": "extensao", "label": "Extensão" },
            { "valor": "missao_tecnica", "label": "Missão técnica" },
            { "valor": "workshop", "label": "Workshop" },
            { "valor": "processo_seletivo", "label": "Processo seletivo" },
            { "valor": "publicacao", "label": "Publicação" },
            { "valor": "edital_interno", "label": "Edital interno" },
            { "valor": "outro", "label": "Outro" }
          ]
        },
        {
          "nome": "reduz_assimetrias",
          "label": "Redução de Assimetrias Regionais",
          "tipo": "booleano",
          "semVazio": true,
          "frente": true,
          "colSpan": 3
        },
        {
          "nome": "data_inicio",
          "label": "Início",
          "tipo": "data",
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "data_fim",
          "label": "Término Previsto",
          "tipo": "data",
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "prazo",
          "label": "Prazo",
          "tipo": "data",
          "somenteEdicao": true,
          "frente": true,
          "colSpan": 4,
          "dica": "Data-limite — é dela que sai o atraso"
        },
        {
          "nome": "status",
          "label": "Situação",
          "tipo": "select",
          "somenteEdicao": true,
          "frente": true,
          "colSpan": 4,
          "opcoes": [
            { "valor": "planejado", "label": "Planejado" },
            { "valor": "em_planejamento", "label": "Em planejamento" },
            { "valor": "em_andamento", "label": "Em andamento" },
            { "valor": "em_execucao", "label": "Em execução" },
            { "valor": "concluido", "label": "Concluído" },
            { "valor": "cancelado", "label": "Cancelado" }
          ]
        },
        {
          "nome": "responsavel",
          "label": "Responsável",
          "tipo": "texto",
          "somenteEdicao": true,
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "orcamento",
          "label": "Orçamento Previsto (Agregado)",
          "tipo": "moeda",
          "somenteEdicao": true,
          "somenteLeitura": true,
          "frente": true,
          "colSpan": 2,
          "dica": "Calculado automaticamente a partir das dotações em Orçamento"
        },
        {
          "nome": "progresso",
          "label": "Progresso (%)",
          "tipo": "numero",
          "min": 0,
          "max": 100,
          "somenteEdicao": true,
          "frente": true,
          "colSpan": 2
        },
        {
          "nome": "descricao",
          "label": "Descrição da Ação",
          "tipo": "area",
          "rows": 3,
          "frente": true,
          "largo": true,
          "colSpan": 12
        },
        {
          "nome": "justificativa_nao_execucao",
          "label": "Justificativa de Não Execução",
          "tipo": "area",
          "rows": 3,
          "somenteEdicao": true,
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "dica": "Obrigatória quando a ação for cancelada ou estiver com progresso inferior a 100% em execução"
        },
        {
          "nome": "ods",
          "label": "ODS Vinculados",
          "tipo": "checklist",
          "numerico": true,
          "listaVertical": true,
          "filtroPlaceholder": "Filtrar ODS...",
          "itens": [],
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "secao": "Seção 2 — Alinhamento Estratégico",
          "secaoHr": true
        },
        {
          "nome": "politicas",
          "label": "Políticas Nacionais (Anexo IV)",
          "tipo": "checklist",
          "listaVertical": true,
          "filtroPlaceholder": "Filtrar política nacional...",
          "itens": [],
          "frente": true,
          "largo": true,
          "colSpan": 12
        },
        {
          "nome": "indicadores",
          "label": "Indicadores & Metas",
          "tipo": "linhas",
          "layoutCartao": true,
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "secao": "Seção 3 — Indicadores & Metas",
          "secaoHr": true,
          "rotuloMais": "Adicionar Indicador",
          "dica": "É aqui que a regra dos 80% se mede — no quantitativo use números, no qualitativo escreva a meta",
          "colunas": [
            { "nome": "nome", "label": "Indicador", "peso": 1, "identifica": true, "linha1": true, "placeholder": "Descreva o indicador institucional..." },
            {
              "nome": "natureza",
              "label": "Natureza",
              "tipo": "select",
              "peso": 1.5,
              "pesoEdicao": 1.4,
              "minWidth": "138px",
              "padrao": "quantitativo",
              "opcoes": [
                { "valor": "quantitativo", "label": "Quantitativo" },
                { "valor": "qualitativo", "label": "Qualitativo" }
              ]
            },
            { "nome": "unidade", "label": "Unidade", "peso": 0.9, "pesoEdicao": 0.8, "minWidth": "72px" },
            { "nome": "situacao_atual", "label": "Situação Atual", "peso": 1, "pesoEdicao": 0.95, "minWidth": "88px" },
            { "nome": "meta_2_ano", "label": "Meta 2º Ano", "tipo": "numero", "peso": 1, "pesoEdicao": 0.95, "minWidth": "88px" },
            { "nome": "valor_atingido_2_ano", "label": "Atingido 2º Ano", "tipo": "numero", "peso": 1, "pesoEdicao": 0.95, "minWidth": "88px", "somenteEdicao": true },
            { "nome": "meta_5_ano", "label": "Meta 5º Ano", "tipo": "numero", "peso": 1, "pesoEdicao": 0.95, "minWidth": "88px" },
            { "nome": "valor_atingido_5_ano", "label": "Atingido 5º Ano", "tipo": "numero", "peso": 1, "pesoEdicao": 0.95, "minWidth": "88px", "somenteEdicao": true },
            { "nome": "valor", "label": "Valor Apurado", "tipo": "numero", "peso": 0.95, "pesoEdicao": 0.95, "minWidth": "88px", "somenteEdicao": true }
          ]
        },
        {
          "nome": "meta_2_ano",
          "label": "Meta Quantitativa (2º Ano)",
          "tipo": "numero",
          "frente": true,
          "colSpan": 3,
          "dica": "Base para o gatilho eliminatório >= 80% no 2º ano"
        },
        {
          "nome": "valor_atingido_2_ano",
          "label": "Valor Atingido (2º Ano)",
          "tipo": "numero",
          "somenteEdicao": true,
          "frente": true,
          "colSpan": 3
        },
        {
          "nome": "meta_5_ano",
          "label": "Meta Quantitativa (5º Ano)",
          "tipo": "numero",
          "frente": true,
          "colSpan": 3,
          "dica": "Base para a avaliação final >= 80% no 5º ano"
        },
        {
          "nome": "valor_atingido_5_ano",
          "label": "Valor Atingido (5º Ano)",
          "tipo": "numero",
          "somenteEdicao": true,
          "frente": true,
          "colSpan": 3
        },
        {
          "nome": "arquivo_id",
          "label": "Evidência / Documento Comprobatório (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true,
          "colSpan": 12
        }
      ]
    }
  },
  "compartilhamento_infraestrutura": {
    "titulo": "compartilhamento de infraestrutura entre IES",
    "variantes": {
      "": [
        { "nome": "ies_cedente_id", "label": "IES Cedente", "tipo": "select", "lista": "ies", "frente": true, "obrigatorio": true },
        { "nome": "ies_beneficiaria_id", "label": "IES Beneficiária", "tipo": "select", "lista": "ies", "frente": true, "obrigatorio": true },
        { "nome": "tema_id", "label": "Tema Estratégico", "tipo": "select", "lista": "temas", "frente": true },
        {
          "nome": "tipo_infraestrutura",
          "label": "Tipo de Infraestrutura",
          "tipo": "select",
          "frente": true,
          "obrigatorio": true,
          "opcoes": [
            { "valor": "laboratorio_pesquisa", "label": "Laboratório de Pesquisa" },
            { "valor": "escritorio_ri", "label": "Escritório de Relações Internacionais (RI)" },
            { "valor": "centro_idiomas", "label": "Centro de Idiomas" },
            { "valor": "plataforma_coil", "label": "Plataforma COIL / Ambiente Virtual" },
            { "valor": "repositorio_dados", "label": "Repositório de Dados / Biblioteca" },
            { "valor": "acolhimento_estrangeiros", "label": "Estrutura de Acolhimento" }
          ]
        },
        { "nome": "qtd_beneficiarios", "label": "Qtd. Beneficiários", "tipo": "numero", "frente": true },
        { "nome": "ano", "label": "Ano de Referência", "tipo": "numero", "frente": true },
        { "nome": "descricao_uso", "label": "Descrição do Uso Compartilhado", "tipo": "area", "frente": true },
        { "nome": "evidencia_arquivo_id", "label": "Documento / Evidência (PDF)", "tipo": "arquivo", "frente": true }
      ]
    }
  },
  "projetos_cooperacao": {
    "titulo": "projeto de cooperação internacional",
    "variantes": {
      "": [
        { "nome": "instituicao_id", "label": "IES Executora", "tipo": "select", "lista": "ies", "frente": true, "obrigatorio": true },
        { "nome": "ppg_id", "label": "PPG Vinculado", "tipo": "select", "lista": "ppgs", "frente": true },
        { "nome": "tema_id", "label": "Tema Estratégico", "tipo": "select", "lista": "temas", "frente": true },
        { "nome": "nome_projeto", "label": "Nome do Projeto", "frente": true, "obrigatorio": true },
        {
          "nome": "fomento",
          "label": "Origem do Fomento",
          "tipo": "select",
          "frente": true,
          "obrigatorio": true,
          "opcoes": [
            { "valor": "nacional", "label": "Nacional" },
            { "valor": "internacional", "label": "Internacional" },
            { "valor": "ambos", "label": "Nacional e Internacional" }
          ]
        },
        { "nome": "ies_estrangeira_parceira", "label": "IES Estrangeira Parceira", "frente": true, "obrigatorio": true },
        { "nome": "pais_parceiro", "label": "País Parceiro", "tipo": "select", "lista": "paises", "frente": true },
        { "nome": "data_inicio", "label": "Data de Início", "tipo": "data", "frente": true },
        { "nome": "data_assinatura", "label": "Data de Assinatura", "tipo": "data", "frente": true },
        { "nome": "data_fim", "label": "Data de Fim", "tipo": "data", "frente": true },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "frente": true,
          "opcoes": [
            { "valor": "em_negociacao", "label": "Em negociação" },
            { "valor": "ativo", "label": "Ativo" },
            { "valor": "concluido", "label": "Concluído" },
            { "valor": "suspenso", "label": "Suspenso" }
          ]
        },
        { "nome": "valor_captado", "label": "Valor Captado", "tipo": "moeda", "frente": true },
        { "nome": "moeda", "label": "Moeda", "frente": true, "padrao": "BRL" },
        { "nome": "ano", "label": "Ano de Referência", "tipo": "numero", "frente": true },
        { "nome": "descricao", "label": "Descrição", "tipo": "area", "frente": true },
        { "nome": "arquivo_id", "label": "Termo do Projeto (PDF)", "tipo": "arquivo", "frente": true }
      ]
    }
  },
  "redes_internacionais": {
    "titulo": "rede ou consórcio internacional",
    "variantes": {
      "": [
        { "nome": "instituicao_id", "label": "IES Participante", "tipo": "select", "lista": "ies", "frente": true, "obrigatorio": true },
        { "nome": "ppg_id", "label": "PPG Vinculado", "tipo": "select", "lista": "ppgs", "frente": true },
        { "nome": "tema_id", "label": "Tema Estratégico", "tipo": "select", "lista": "temas", "frente": true },
        { "nome": "nome_rede", "label": "Nome da Rede / Consórcio", "tipo": "texto", "frente": true, "obrigatorio": true },
        { "nome": "sigla", "label": "Sigla", "tipo": "texto", "frente": true },
        { "nome": "pais_sede", "label": "País Sede", "tipo": "select", "lista": "paises", "frente": true },
        {
          "nome": "papel_ies",
          "label": "Papel da IES",
          "tipo": "select",
          "frente": true,
          "obrigatorio": true,
          "opcoes": [
            { "valor": "coordenadora", "label": "Coordenadora" },
            { "valor": "membro_pleno", "label": "Membro Pleno" },
            { "valor": "membro_associado", "label": "Membro Associado" },
            { "valor": "observadora", "label": "Observadora" }
          ]
        },
        { "nome": "qtd_paises", "label": "Qtd. Países Integrantes", "tipo": "numero", "frente": true },
        { "nome": "ano_ingresso", "label": "Ano de Ingresso", "tipo": "numero", "frente": true },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "frente": true,
          "opcoes": [
            { "valor": "ativa", "label": "Ativa" },
            { "valor": "inativa", "label": "Inativa" }
          ]
        },
        { "nome": "evidencia_arquivo_id", "label": "Comprovante de Adesão (PDF)", "tipo": "arquivo", "frente": true }
      ]
    }
  },
  "visibilidade_internacional": {
    "titulo": "evento no exterior ou marco de visibilidade internacional",
    "variantes": {
      "": [
        { "nome": "instituicao_id", "label": "IES Participante", "tipo": "select", "lista": "ies", "frente": true, "obrigatorio": true },
        { "nome": "ppg_id", "label": "PPG Vinculado", "tipo": "select", "lista": "ppgs", "frente": true },
        { "nome": "tema_id", "label": "Tema Estratégico", "tipo": "select", "lista": "temas", "frente": true },
        {
          "nome": "tipo_registro",
          "label": "Tipo de Registro",
          "tipo": "select",
          "frente": true,
          "obrigatorio": true,
          "opcoes": [
            { "valor": "evento_exterior", "label": "Evento Internacional no Exterior" },
            { "valor": "premio_internacional", "label": "Prêmio / Distinção Internacional" },
            { "valor": "catedra_internacional", "label": "Cátedra Internacional" },
            { "valor": "comite_editorial", "label": "Comitê Editorial Internacional" },
            { "valor": "outro", "label": "Outro Marco de Visibilidade" }
          ]
        },
        { "nome": "titulo", "label": "Título do Evento / Marco", "tipo": "texto", "frente": true, "obrigatorio": true },
        { "nome": "entidade_organizadora", "label": "Entidade Organizadora / Concedente", "tipo": "texto", "frente": true },
        { "nome": "pais", "label": "País", "tipo": "select", "lista": "paises", "frente": true },
        { "nome": "cidade", "label": "Cidade", "tipo": "texto", "frente": true },
        { "nome": "data_evento", "label": "Data", "tipo": "data", "frente": true },
        { "nome": "ano", "label": "Ano de Referência", "tipo": "numero", "frente": true },
        { "nome": "papel_participacao", "label": "Papel / Participação", "frente": true },
        { "nome": "publico_estimado", "label": "Público Estimado", "tipo": "numero", "frente": true },
        { "nome": "descricao", "label": "Descrição", "tipo": "area", "frente": true },
        { "nome": "evidencia_arquivo_id", "label": "Comprovante / Programação (PDF)", "tipo": "arquivo", "frente": true }
      ]
    }
  },
  "acolhimento_iah": {
    "titulo": "Acolhimento e Integração de Estrangeiros (IaH)",
    "variantes": {
      "": [
        {
          "nome": "instituicao_id",
          "label": "IES da Rede",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico (Opcional)",
          "tipo": "select",
          "opcoes": [],
          "frente": true
        },
        {
          "nome": "tipo",
          "label": "Tipo de Acolhimento",
          "tipo": "select",
          "obrigatorio": true,
          "opcoes": [
            "guia_boas_vindas",
            "suporte_visto_documentacao",
            "buddy_program_apadrinhamento",
            "alojamento_moradia",
            "curso_acolhimento_cultural",
            "atendimento_bilingue"
          ],
          "frente": true
        },
        {
          "nome": "titulo",
          "label": "Título da Ação / Programa",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "publico_alvo",
          "label": "Público-Alvo",
          "tipo": "select",
          "opcoes": [
            "discentes_estrangeiros",
            "docentes_pesquisadores_visitantes",
            "ambos"
          ],
          "frente": true
        },
        {
          "nome": "qtd_atendidos",
          "label": "Quantidade de Atendidos",
          "tipo": "numero",
          "min": 0,
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "data_inicio",
          "label": "Data de Início",
          "tipo": "data",
          "obrigatorio": true,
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
          "label": "Descrição",
          "tipo": "area",
          "largo": true
        },
        {
          "nome": "arquivo_id",
          "label": "Comprovante / Guia / Relatório (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true
        }
      ]
    }
  },
  "marcos_governanca": {
    "titulo": "marco de governança",
    "variantes": {
      "": [
        {
          "nome": "tipo_marco",
          "label": "Tipo de Marco Obrigatório",
          "tipo": "select",
          "obrigatorio": true,
          "frente": true,
          "opcoes": [
            { "valor": "ATA_INICIAL_60_DIAS", "label": "Ata Inicial (60 dias)" },
            { "valor": "RELATORIO_ANO_1", "label": "Relatório Anual (Ano 1)" },
            { "valor": "AVALIACAO_INTERMEDIARIA_ANO_2", "label": "Avaliação Intermediária (Ano 2)" },
            { "valor": "RELATORIO_ANO_3", "label": "Relatório Anual (Ano 3)" },
            { "valor": "AVALIACAO_FINAL_ANO_5", "label": "Avaliação Final (Ano 5)" },
            { "valor": "INDICADORES_EVOLUCAO", "label": "Indicadores de Evolução" }
          ]
        },
        { "nome": "data_limite_capes", "label": "Prazo Limite CAPES", "tipo": "data", "obrigatorio": true, "frente": true },
        { "nome": "data_entrega_efetiva", "label": "Data da Entrega Efetiva", "tipo": "data", "frente": true },
        {
          "nome": "status_entrega",
          "label": "Status da Entrega",
          "tipo": "select",
          "frente": true,
          "opcoes": [
            { "valor": "PENDENTE", "label": "Pendente" },
            { "valor": "ENTREGUE", "label": "Entregue" },
            { "valor": "APROVADA_CAPES", "label": "Aprovada pela CAPES" },
            { "valor": "REJEITADA", "label": "Rejeitada / Diligência" }
          ]
        },
        { "nome": "percentual_cumprimento_metas", "label": "Cumprimento de Metas (%)", "tipo": "numero", "min": 0, "max": 100, "frente": true },
        { "nome": "observacoes", "label": "Observações / Parecer", "tipo": "area", "largo": true, "frente": true },
        { "nome": "arquivo_comprobatorio_id", "label": "Documento Comprobatório / Ata (PDF)", "tipo": "arquivo", "accept": "application/pdf", "frente": true }
      ]
    }
  }
};

  const ALIASES_SSOT = {
    convenios: 'acordos_cooperacao',
    producoes_destaque: 'producao_cientifica',
    afastamentos: 'bolsas',
  };

  window.CGT_CAMPOS_DE = function (colecao, variante) {
    const chave = ALIASES_SSOT[colecao] || colecao;
    const info = window.CGT_CAMPOS[chave];
    if (!info) return null;
    const comuns = info.variantes[''] || [];
    const especificos = variante ? (info.variantes[variante] || []) : [];
    const todos = comuns.concat(especificos);
    return todos.length ? { titulo: info.titulo, campos: todos } : null;
  };
})();
