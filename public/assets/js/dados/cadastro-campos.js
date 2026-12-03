// Gerado automaticamente por scripts/gerar_cadastro_campos.py a partir de dados/campos/*.js.
(function () {
  'use strict';

  window.CGT_CAMPOS = {
    "comunicacao": {
      "titulo": "Ação de Comunicação e Divulgação",
      "variantes": {
        "": [
          {
            "nome": "titulo_acao",
            "label": "Título",
            "tipo": "texto",
            "obrigatorio": true,
            "frente": true,
            "largo": true,
            "colSpan": 12,
            "placeholder": "Ex: Lançamento do edital de mobilidade internacional da Rede GAIA"
          },
          {
            "nome": "tipo_midia",
            "label": "Tipo",
            "tipo": "select",
            "opcoes": [
              {
                "valor": "SITE_INSTITUCIONAL",
                "label": "Site institucional"
              },
              {
                "valor": "REDE_SOCIAL",
                "label": "Rede social"
              },
              {
                "valor": "IMPRENSA",
                "label": "Imprensa"
              },
              {
                "valor": "EVENTO",
                "label": "Evento"
              },
              {
                "valor": "OUTRO",
                "label": "Outro"
              }
            ],
            "obrigatorio": true,
            "frente": true,
            "colSpan": 6
          },
          {
            "nome": "canal",
            "label": "Canal",
            "obrigatorio": true,
            "frente": true,
            "colSpan": 6,
            "placeholder": "Ex: Portal UFG, Instagram, boletim"
          },
          {
            "nome": "instituicao_id",
            "label": "Instituição",
            "tipo": "select",
            "opcoes": [],
            "lista": "ies",
            "frente": true,
            "colSpan": 6,
            "placeholder": "Toda a rede"
          },
          {
            "nome": "data_publicacao",
            "label": "Data de publicação",
            "tipo": "data",
            "obrigatorio": true,
            "frente": true,
            "colSpan": 6
          },
          {
            "nome": "tema_id",
            "label": "Tema",
            "tipo": "select",
            "opcoes": [],
            "obrigatorio": false,
            "frente": true,
            "colSpan": 6,
            "placeholder": "Todos os temas"
          },
          {
            "nome": "idioma",
            "label": "Idioma",
            "tipo": "select",
            "opcoes": [
              {
                "valor": "PORTUGUES",
                "label": "Português"
              },
              {
                "valor": "INGLES",
                "label": "Inglês"
              },
              {
                "valor": "ESPANHOL",
                "label": "Espanhol"
              },
              {
                "valor": "OUTRO",
                "label": "Outro"
              }
            ],
            "obrigatorio": true,
            "frente": true,
            "colSpan": 6
          },
          {
            "nome": "cita_capes",
            "label": "Cita a CAPES",
            "tipo": "booleano",
            "obrigatorio": true,
            "frente": true,
            "colSpan": 6
          },
          {
            "nome": "citacao_capes_texto",
            "label": "Número do processo / Texto da citação CAPES",
            "tipo": "area",
            "rows": 2,
            "frente": true,
            "largo": true,
            "colSpan": 12,
            "visivelQuando": {
              "campo": "cita_capes",
              "valores": [
                true,
                "true",
                "sim",
                "1"
              ]
            },
            "placeholder": "Ex: Processo nº 23038.000000/2025-00 — texto padrão Anexo VIII, Cláusula 2.3, X"
          },
          {
            "nome": "url_comprovacao",
            "label": "Link da publicação",
            "tipo": "url",
            "frente": true,
            "largo": true,
            "colSpan": 12,
            "placeholder": "https://..."
          },
          {
            "nome": "link_situacao",
            "label": "Status do Link",
            "tipo": "select",
            "frente": true,
            "colSpan": 6,
            "opcoes": [
              {
                "valor": "ativo",
                "label": "Ativo"
              },
              {
                "valor": "fora_do_ar",
                "label": "Fora do Ar"
              },
              {
                "valor": "nao_verificado",
                "label": "Não verificado"
              }
            ],
            "visivelQuando": {
              "campo": "url_comprovacao",
              "naoVazio": true
            },
            "dica": "Marcação manual prevalece por 7 dias sobre a verificação automática (Seção 5.3)."
          },
          {
            "nome": "link_verificado_em",
            "label": "Última verificação do link",
            "tipo": "texto",
            "readonly": true,
            "colSpan": 6,
            "visivelQuando": {
              "campo": "url_comprovacao",
              "naoVazio": true
            }
          },
          {
            "nome": "link_status",
            "label": "Código HTTP da última verificação",
            "tipo": "numero",
            "readonly": true,
            "colSpan": 4,
            "visivelQuando": {
              "campo": "url_comprovacao",
              "naoVazio": true
            }
          },
          {
            "nome": "link_falhas_consecutivas",
            "label": "Falhas consecutivas",
            "tipo": "numero",
            "readonly": true,
            "colSpan": 4,
            "visivelQuando": {
              "campo": "url_comprovacao",
              "naoVazio": true
            }
          },
          {
            "nome": "link_origem_status",
            "label": "Origem do status",
            "tipo": "texto",
            "readonly": true,
            "colSpan": 4,
            "visivelQuando": {
              "campo": "url_comprovacao",
              "naoVazio": true
            }
          },
          {
            "nome": "arquivo_id",
            "label": "PDF da publicação",
            "tipo": "arquivo",
            "accept": "application/pdf",
            "frente": true,
            "colSpan": 12
          },
          {
            "nome": "autor",
            "label": "Autor ou setor",
            "frente": true,
            "largo": true,
            "colSpan": 12,
            "placeholder": "Ex: Ascom UFG"
          },
          {
            "nome": "resumo",
            "label": "Resumo",
            "tipo": "area",
            "frente": true,
            "largo": true,
            "colSpan": 12,
            "rows": 3,
            "placeholder": "Do que trata a publicação, em duas ou três linhas."
          },
          {
            "nome": "destaque",
            "label": "Destacar no portal da rede",
            "tipo": "checkbox",
            "frente": true,
            "colSpan": 12
          }
        ]
      }
    },
    "planos": {
      "titulo": "Ação do Plano de Ação",
      "variantes": {
        "": [
          {
            "nome": "tema_nome",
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
              {
                "valor": "pesquisa",
                "label": "Pesquisa"
              },
              {
                "valor": "projeto_pesquisa",
                "label": "Projeto de pesquisa"
              },
              {
                "valor": "ensino",
                "label": "Ensino"
              },
              {
                "valor": "extensao",
                "label": "Extensão"
              },
              {
                "valor": "missao_tecnica",
                "label": "Missão técnica"
              },
              {
                "valor": "workshop",
                "label": "Workshop"
              },
              {
                "valor": "processo_seletivo",
                "label": "Processo seletivo"
              },
              {
                "valor": "publicacao",
                "label": "Publicação"
              },
              {
                "valor": "edital_interno",
                "label": "Edital interno"
              },
              {
                "valor": "outro",
                "label": "Outro"
              }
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
              {
                "valor": "planejado",
                "label": "Planejado"
              },
              {
                "valor": "em_planejamento",
                "label": "Em planejamento"
              },
              {
                "valor": "em_andamento",
                "label": "Em andamento"
              },
              {
                "valor": "em_execucao",
                "label": "Em execução"
              },
              {
                "valor": "concluido",
                "label": "Concluído"
              },
              {
                "valor": "cancelado",
                "label": "Cancelado"
              }
            ]
          },
          {
            "nome": "responsavel",
            "label": "Responsável pela Ação",
            "tipo": "texto",
            "frente": true,
            "colSpan": 6,
            "placeholder": "Nome completo ou selecione um membro da rede…",
            "dica": "Opcional — pesquise por membro da rede ou informe o nome"
          },
          {
            "nome": "responsavel_email",
            "label": "E-mail do Responsável (Avisos)",
            "tipo": "texto",
            "frente": true,
            "colSpan": 6,
            "placeholder": "email@instituicao.br",
            "dica": "Opcional — se informado, o responsável passa a receber avisos por e-mail e notificações de prazos"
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
            "dica": "É aqui que a regra dos 80% se mede — no quantitativo use números, no qualitativo escreva a meta. A situação atual também pode ser atualizada pela ficha da ação.",
            "colunas": [
              {
                "nome": "nome",
                "label": "Indicador",
                "peso": 1,
                "identifica": true,
                "linha1": true,
                "placeholder": "Descreva o indicador institucional..."
              },
              {
                "nome": "natureza",
                "label": "Natureza",
                "tipo": "select",
                "peso": 1.5,
                "pesoEdicao": 1.4,
                "minWidth": "138px",
                "padrao": "quantitativo",
                "opcoes": [
                  {
                    "valor": "quantitativo",
                    "label": "Quantitativo"
                  },
                  {
                    "valor": "qualitativo",
                    "label": "Qualitativo"
                  }
                ]
              },
              {
                "nome": "unidade",
                "label": "Unidade",
                "peso": 0.9,
                "pesoEdicao": 0.8,
                "minWidth": "72px"
              },
              {
                "nome": "situacao_atual",
                "label": "Situação Atual",
                "peso": 1,
                "pesoEdicao": 0.95,
                "minWidth": "88px"
              },
              {
                "nome": "meta_2_ano",
                "label": "Meta 2º Ano",
                "peso": 1,
                "pesoEdicao": 0.95,
                "minWidth": "88px"
              },
              {
                "nome": "meta_5_ano",
                "label": "Meta Final",
                "peso": 1,
                "pesoEdicao": 0.95,
                "minWidth": "88px"
              }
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
            "nome": "marco_ano_avaliacao",
            "label": "Marco de Avaliação",
            "tipo": "select",
            "opcoes": [
              {
                "valor": "ano_1",
                "label": "Ano 1"
              },
              {
                "valor": "ano_2_intermediario",
                "label": "Ano 2 — Avaliação Intermediária"
              },
              {
                "valor": "ano_3",
                "label": "Ano 3"
              },
              {
                "valor": "ano_5_final",
                "label": "Ano 5 — Avaliação Final"
              }
            ],
            "frente": true,
            "colSpan": 4
          },
          {
            "nome": "meta_1_ano",
            "label": "Meta Quantitativa (1º Ano)",
            "tipo": "numero",
            "min": 0,
            "colSpan": 2
          },
          {
            "nome": "valor_atingido_1_ano",
            "label": "Valor Atingido (1º Ano)",
            "tipo": "numero",
            "min": 0,
            "somenteEdicao": true,
            "colSpan": 2
          },
          {
            "nome": "meta_3_ano",
            "label": "Meta Quantitativa (3º Ano)",
            "tipo": "numero",
            "min": 0,
            "colSpan": 2
          },
          {
            "nome": "valor_atingido_3_ano",
            "label": "Valor Atingido (3º Ano)",
            "tipo": "numero",
            "min": 0,
            "somenteEdicao": true,
            "colSpan": 2
          },
          {
            "nome": "parceiro",
            "label": "Instituição Estrangeira Parceira",
            "tipo": "texto",
            "colSpan": 6
          },
          {
            "nome": "ies_participantes",
            "label": "IES Participantes na Ação",
            "tipo": "checklist",
            "listaVertical": true,
            "filtroPlaceholder": "Filtrar IES...",
            "itens": [],
            "colSpan": 12
          },
          {
            "nome": "justificativa",
            "label": "Justificativa Estratégica",
            "tipo": "area",
            "largo": true,
            "colSpan": 12
          },
          {
            "nome": "objetivos",
            "label": "Objetivos e Metas Estratégicas",
            "tipo": "area",
            "largo": true,
            "colSpan": 12
          },
          {
            "nome": "acoes_inclusao",
            "label": "Ações Afirmativas, Redução de Assimetrias e Inclusão",
            "tipo": "area",
            "largo": true,
            "colSpan": 12
          },
          {
            "nome": "estrategias_comunicacao_externa",
            "label": "Estratégias de Comunicação Externa",
            "tipo": "area",
            "largo": true,
            "colSpan": 12
          },
          {
            "nome": "mecanismos_transferencia_conhecimento",
            "label": "Mecanismos de Transferência de Conhecimento",
            "tipo": "area",
            "largo": true,
            "colSpan": 12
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
            "label": "Eixo de Acolhimento",
            "tipo": "select",
            "obrigatorio": true,
            "opcoes": [
              {
                "valor": "ALJ",
                "label": "Moradia (ALJ)"
              },
              {
                "valor": "AUX",
                "label": "Auxílio (AUX)"
              },
              {
                "valor": "PSI",
                "label": "Psicossocial (PSI)"
              },
              {
                "valor": "PLE",
                "label": "Português (PLE)"
              },
              {
                "valor": "VAM",
                "label": "Migração (VAM)"
              }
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
            "nome": "qtd_atendidos_internacional",
            "label": "Qtd. Atendidos Internacionais",
            "tipo": "numero",
            "min": 0,
            "frente": true,
            "dica": "Parcela de estrangeiros atendidos (deve ser menor ou igual ao total de atendidos)."
          },
          {
            "nome": "ano",
            "label": "Ano de Referência",
            "tipo": "numero",
            "min": 2017,
            "max": 2035,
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
            "label": "Itens fomentados (Item 15.1)",
            "tipo": "checklist",
            "opcoes": [
              "MOBILIDADE_NACIONAL",
              "SEMINARIOS_INTERNOS_REDE",
              "BOLSAS_APOIO_ADMINISTRATIVO",
              "OUTROS"
            ],
            "enum": "ItemFomentoFapEnum",
            "frente": true,
            "largo": true,
            "dica": "Itens elegíveis fomentados pela FAP (decide elegibilidade de missão nacional)."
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
            "min": 2026,
            "max": 2031,
            "obrigatorio": true,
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
            "nome": "numero_act",
            "label": "Número do Acordo de Cooperação Técnica (ACT)",
            "tipo": "texto",
            "frente": true,
            "dica": "Número oficial do ACT firmado com a FAP."
          },
          {
            "nome": "data_assinatura_act",
            "label": "Data de Assinatura do ACT",
            "tipo": "data",
            "frente": true
          },
          {
            "nome": "vigencia_act_inicio",
            "label": "Início da Vigência do ACT",
            "tipo": "data",
            "frente": true
          },
          {
            "nome": "vigencia_act_fim",
            "label": "Fim da Vigência do ACT",
            "tipo": "data",
            "frente": true
          },
          {
            "nome": "arquivo_act_id",
            "label": "Termo do ACT Assinado (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf",
            "frente": true
          },
          {
            "nome": "arquivo_plano_trabalho_id",
            "label": "Plano de Trabalho da FAP (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf",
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
          },
          {
            "nome": "ano",
            "label": "Ano de Referência",
            "tipo": "numero",
            "min": 2017,
            "max": 2035,
            "frente": true,
            "colSpan": 3
          },
          {
            "nome": "valor_custo_deposito",
            "label": "Custo de Depósito (R$)",
            "tipo": "numero",
            "min": 0,
            "step": 0.01,
            "dica": "Item 29.3 I — custos de registro/depósito de PI."
          },
          {
            "nome": "valor_custo_manutencao",
            "label": "Custo de Manutenção (R$)",
            "tipo": "numero",
            "min": 0,
            "step": 0.01,
            "dica": "Item 29.3 I — custos de manutenção de PI."
          },
          {
            "nome": "fonte_custeio",
            "label": "Fonte de Custeio",
            "tipo": "texto",
            "dica": "Fonte de recurso que custeou o depósito/manutenção."
          },
          {
            "nome": "percentual_participacao_criadores",
            "label": "Participação dos Criadores (%)",
            "tipo": "numero",
            "min": 0,
            "max": 100,
            "step": 0.01,
            "dica": "Item 29.3 II — percentual de ganhos econômicos compartilhado com pesquisadores criadores."
          },
          {
            "nome": "norma_interna_referencia",
            "label": "Norma Interna de Referência",
            "tipo": "texto",
            "dica": "Resolução ou política de inovação da IES aplicável."
          },
          {
            "nome": "valor_ganho_economico",
            "label": "Ganho Econômico (R$)",
            "tipo": "numero",
            "min": 0,
            "step": 0.01
          },
          {
            "nome": "registrado_lattes",
            "label": "Registrado no Lattes?",
            "tipo": "booleano",
            "frente": true,
            "dica": "Item 29.3 IV/V — publicação obrigatória na Plataforma Lattes."
          },
          {
            "nome": "data_comunicacao_licenciamento",
            "label": "Data de Comunicação do Licenciamento",
            "tipo": "data",
            "dica": "Item 29.3 V — comunicação à CAPES em caso de licenciamento/comercialização."
          },
          {
            "nome": "possui_credito_capes",
            "label": "Possui Crédito / Apoio CAPES?",
            "tipo": "booleano",
            "frente": true,
            "dica": "Item 29.3 VI — referência obrigatória ao apoio da CAPES na divulgação da PI."
          },
          {
            "nome": "arquivo_id",
            "label": "Comprovante de Depósito / Registro (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf",
            "frente": true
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
              "nao_declarado",
              "nao_possui",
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
            "tipo": "texto",
            "mascara": "cpf",
            "validacao": "cpf",
            "placeholder": "000.000.000-00",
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
            "tipo": "texto",
            "validacao": "email",
            "placeholder": "nome@instituicao.br",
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
            "tipo": "texto",
            "dica": "Instituicao estrangeira de vinculo do beneficiario (e pais)."
          },
          {
            "nome": "nacionalidade",
            "label": "Nacionalidade",
            "tipo": "texto",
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
            "tipo": "texto",
            "dica": "Pais de residencia e instituicao de vinculo no exterior do beneficiario."
          },
          {
            "nome": "passaporte",
            "label": "Passaporte",
            "tipo": "texto",
            "dica": "Numero do passaporte, exigido no termo quando o outorgado e estrangeiro."
          },
          {
            "nome": "raca_cor",
            "label": "Raca cor",
            "tipo": "select",
            "opcoes": [
              "branca",
              "preta",
              "parda",
              "amarela",
              "indigena",
              "nao_declarado"
            ],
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
            "nome": "data_titulacao_doutorado",
            "label": "Data de Titulação do Doutorado",
            "tipo": "data"
          },
          {
            "nome": "endereco_profissional",
            "label": "Endereço Profissional",
            "tipo": "texto"
          },
          {
            "nome": "telefone",
            "label": "Telefone de Contato",
            "tipo": "texto"
          },
          {
            "nome": "procurador_nome",
            "label": "Nome do Procurador (se aplicável)",
            "tipo": "texto"
          },
          {
            "nome": "procurador_documento",
            "label": "CPF / Documento do Procurador",
            "tipo": "texto"
          },
          {
            "nome": "procuracao_arquivo_id",
            "label": "Procuração (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf"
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
          },
          {
            "nome": "data_consentimento",
            "label": "Data do Consentimento (LGPD)",
            "tipo": "data"
          },
          {
            "nome": "tema_id",
            "label": "Tema Estratégico",
            "tipo": "select",
            "opcoes": [],
            "lista": "temas"
          },
          {
            "nome": "ano",
            "label": "Ano de Referência",
            "tipo": "numero",
            "min": 2026,
            "max": 2030
          },
          {
            "nome": "arquivo_id",
            "label": "Termo / Comprovante (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf"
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
              {
                "valor": "OUT",
                "label": "OUT (Saída — Brasil ao exterior)"
              },
              {
                "valor": "IN",
                "label": "IN (Entrada — Estrangeiro ao Brasil)"
              }
            ],
            "frente": true
          },
          {
            "nome": "categoria_beneficiario",
            "label": "Categoria do Beneficiário",
            "tipo": "select",
            "obrigatorio": true,
            "opcoes": [
              "pos_graduando",
              "docente",
              "pesquisador",
              "gestor",
              "tecnico"
            ],
            "frente": true,
            "enum": "CategoriaBeneficiarioEnum"
          },
          {
            "nome": "modalidade",
            "label": "Modalidade da Bolsa",
            "tipo": "select",
            "obrigatorio": true,
            "opcoes": [
              "DOUTORADO_SANDUICHE_EXTERIOR",
              "PROFESSOR_VISITANTE_SENIOR",
              "PROFESSOR_VISITANTE_JUNIOR",
              "CAPACITACAO_CURTA_DURACAO",
              "PROFESSOR_VISITANTE_BRASIL",
              "JOVEM_TALENTO_BRASIL",
              "POS_DOUTORADO_BRASIL",
              "DOUTORADO_SANDUICHE_BRASIL"
            ],
            "frente": true,
            "dica": "Modalidade oficial do Programa CAPES-Global (Edital 13/2025).",
            "enum": "ModalidadeBolsaEnum"
          },
          {
            "nome": "formato",
            "label": "Formato da Mobilidade",
            "tipo": "select",
            "opcoes": [
              "presencial",
              "virtual",
              "hibrido"
            ],
            "enum": "FormatoMobilidadeEnum",
            "valorPadrao": "presencial",
            "frente": true,
            "dica": "Formato de realização: presencial, virtual ou híbrido (Anexo III Dimensão 5)."
          },
          {
            "nome": "edital_interno_id",
            "label": "Edital Interno Vinculado (UUID)",
            "tipo": "texto",
            "dica": "UUID do edital interno de seleção da rede."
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
            "visivelQuando": {
              "campo": "com_acordo",
              "valor": "true"
            },
            "dica": "UUID do acordo formal em acordos_cooperacao."
          },
          {
            "nome": "pais_origem",
            "label": "País de Origem",
            "tipo": "texto",
            "lista": "paises",
            "visivelQuando": {
              "campo": "tipo_fluxo",
              "valor": "IN"
            },
            "obrigatorioQuando": {
              "campo": "tipo_fluxo",
              "valor": "IN"
            },
            "frente": true,
            "dica": "Obrigatório para fluxos IN (ex.: Alemanha, Portugal)."
          },
          {
            "nome": "pais_destino",
            "label": "País de Destino",
            "tipo": "texto",
            "lista": "paises",
            "visivelQuando": {
              "campo": "tipo_fluxo",
              "valor": "OUT"
            },
            "obrigatorioQuando": {
              "campo": "tipo_fluxo",
              "valor": "OUT"
            },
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
            "frente": true,
            "readonly": true,
            "enum": "RegiaoGeograficaEnum"
          },
          {
            "nome": "is_brics",
            "label": "País BRICS?",
            "tipo": "booleano",
            "readonly": true,
            "frente": true
          },
          {
            "nome": "fonte_recurso",
            "label": "Fonte de Recurso",
            "tipo": "select",
            "obrigatorio": true,
            "opcoes": [
              "capes",
              "fap",
              "contrapartida_ies",
              "internacional",
              "outra"
            ],
            "frente": true,
            "enum": "FonteRecursoEnum"
          },
          {
            "nome": "ano",
            "label": "Ano de Referência",
            "tipo": "numero",
            "min": 2026,
            "max": 2031,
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
            "max": 12,
            "step": 0.5,
            "visivelQuando": {
              "campo": "modalidade",
              "valores": [
                "DOUTORADO_SANDUICHE_EXTERIOR",
                "PROFESSOR_VISITANTE_SENIOR",
                "PROFESSOR_VISITANTE_JUNIOR",
                "PROFESSOR_VISITANTE_BRASIL",
                "JOVEM_TALENTO_BRASIL",
                "POS_DOUTORADO_BRASIL",
                "DOUTORADO_SANDUICHE_BRASIL"
              ]
            },
            "obrigatorioQuando": {
              "campo": "modalidade",
              "valores": [
                "DOUTORADO_SANDUICHE_EXTERIOR",
                "PROFESSOR_VISITANTE_SENIOR",
                "PROFESSOR_VISITANTE_JUNIOR",
                "PROFESSOR_VISITANTE_BRASIL",
                "JOVEM_TALENTO_BRASIL",
                "POS_DOUTORADO_BRASIL",
                "DOUTORADO_SANDUICHE_BRASIL"
              ]
            },
            "limitesPorModalidade": {
              "DOUTORADO_SANDUICHE_EXTERIOR": {
                "min": 4,
                "max": 9
              },
              "PROFESSOR_VISITANTE_SENIOR": {
                "min": 2,
                "max": 10
              },
              "PROFESSOR_VISITANTE_JUNIOR": {
                "min": 2,
                "max": 10
              },
              "PROFESSOR_VISITANTE_BRASIL": {
                "min": 0.5,
                "max": 12
              },
              "JOVEM_TALENTO_BRASIL": {
                "min": 6,
                "max": 12
              },
              "POS_DOUTORADO_BRASIL": {
                "min": 6,
                "max": 12
              },
              "DOUTORADO_SANDUICHE_BRASIL": {
                "min": 6,
                "max": 10
              }
            },
            "frente": true,
            "dica": "Faixas normativas (itens 13.3 e 13.4): Sanduíche Ext. 4–9m; Prof. Visit. Ext. 2–10m; Prof. Visit. BR 0.5–12m; Jovem Talento/Pós-Doc 6–12m; Sanduíche BR 6–10m."
          },
          {
            "nome": "duracao_dias",
            "label": "Duração (dias — Capacitação Curta)",
            "tipo": "numero",
            "min": 15,
            "max": 90,
            "visivelQuando": {
              "campo": "modalidade",
              "valor": "CAPACITACAO_CURTA_DURACAO"
            },
            "obrigatorioQuando": {
              "campo": "modalidade",
              "valor": "CAPACITACAO_CURTA_DURACAO"
            },
            "frente": true,
            "dica": "Obrigatório para Capacitação de Curta Duração: estritamente entre 15 e 90 dias."
          },
          {
            "nome": "qtd_periodos_fracionamento",
            "label": "Qtd. Períodos de Fracionamento (1 a 3)",
            "tipo": "numero",
            "min": 1,
            "max": 3,
            "valorPadrao": 1,
            "visivelQuando": {
              "campo": "modalidade",
              "valor": "PROFESSOR_VISITANTE_BRASIL"
            },
            "dica": "Permitido apenas para Professor Visitante no Brasil (até 3 períodos)."
          },
          {
            "nome": "periodos",
            "label": "Períodos do PVB Fracionado",
            "tipo": "lista",
            "visivelQuando": {
              "campo": "modalidade",
              "valor": "PROFESSOR_VISITANTE_BRASIL"
            },
            "colunas": [
              {
                "nome": "inicio",
                "label": "Início",
                "tipo": "data"
              },
              {
                "nome": "fim",
                "label": "Fim",
                "tipo": "data"
              }
            ],
            "dica": "Soma dos períodos deve ser <= 12 meses em 1 ano (Edital 13.4-I)."
          },
          {
            "nome": "qtd_dependentes",
            "label": "Quantidade de Dependentes (Portaria 1/2020 Art. 5º)",
            "tipo": "numero",
            "min": 0,
            "max": 2,
            "valorPadrao": 0
          },
          {
            "nome": "duracao_acumulada_meses",
            "label": "Duração Acumulada (meses — máx. 36)",
            "tipo": "numero",
            "min": 0,
            "max": 36,
            "step": 0.5,
            "dica": "Soma das durações em caso de renovação (limite normativo: 36 meses)."
          },
          {
            "nome": "valor_mensalidade",
            "label": "Valor da Mensalidade (Anexos VI/VII)",
            "tipo": "moeda"
          },
          {
            "nome": "valor_auxilio_deslocamento",
            "label": "Auxílio Deslocamento (Anexos VI/VII)",
            "tipo": "moeda"
          },
          {
            "nome": "valor_auxilio_instalacao",
            "label": "Auxílio Instalação (Anexos VI/VII)",
            "tipo": "moeda"
          },
          {
            "nome": "valor_seguro_saude",
            "label": "Seguro-Saúde (Anexos VI/VII)",
            "tipo": "moeda"
          },
          {
            "nome": "is_cidade_alto_custo",
            "label": "Cidade de Alto Custo?",
            "tipo": "booleano"
          },
          {
            "nome": "valor_adicional_localidade",
            "label": "Adicional de Localidade (Anexos VI/VII)",
            "tipo": "moeda"
          },
          {
            "nome": "moeda",
            "label": "Moeda da Concessão",
            "tipo": "texto",
            "valorPadrao": "BRL",
            "placeholder": "Ex.: BRL, USD, EUR, GBP"
          },
          {
            "nome": "taxa_conversao",
            "label": "Taxa de Conversão (para BRL)",
            "tipo": "numero",
            "min": 0.0001,
            "step": 0.0001,
            "dica": "Obrigatória quando a moeda for diferente de BRL."
          },
          {
            "nome": "valor_total_concessao",
            "label": "Valor Total da Concessão (R$)",
            "tipo": "moeda",
            "readonly": true,
            "dica": "Calculado automaticamente a partir dos benefícios dos Anexos VI/VII."
          },
          {
            "nome": "data_retorno_previsto",
            "label": "Data Prevista de Retorno (Término + 60 dias)",
            "tipo": "data",
            "readonly": true,
            "visivelQuando": {
              "campo": "tipo_fluxo",
              "valor": "OUT"
            }
          },
          {
            "nome": "situacao_retorno",
            "label": "Situação do Retorno ao Brasil",
            "tipo": "select",
            "opcoes": [
              "no_prazo",
              "vencido",
              "regularizado"
            ],
            "readonly": true,
            "visivelQuando": {
              "campo": "tipo_fluxo",
              "valor": "OUT"
            }
          },
          {
            "nome": "data_embarque",
            "label": "Data de Embarque / Chegada",
            "tipo": "data",
            "dica": "Embarque mais de 30 dias antes do início (OUT) ou chegada mais de 60 dias antes (IN), sem autorização da CAPES, perde os auxílios deslocamento e instalação (Anexos XI e XII)."
          },
          {
            "nome": "autorizacao_embarque_antecipado",
            "label": "Embarque antecipado autorizado pela CAPES?",
            "tipo": "booleano"
          },
          {
            "nome": "autorizacao_embarque_arquivo_id",
            "label": "Autorização da CAPES para embarque antecipado (PDF)",
            "tipo": "arquivo",
            "visivelQuando": {
              "campo": "autorizacao_embarque_antecipado",
              "valor": "true"
            }
          },
          {
            "nome": "data_retorno_brasil",
            "label": "Data de Retorno ao Brasil",
            "tipo": "data",
            "visivelQuando": {
              "campo": "tipo_fluxo",
              "valor": "OUT"
            },
            "dica": "Comprovação de retorno em até 60 dias após término da bolsa (fluxo OUT)."
          },
          {
            "nome": "atualizacao_cadastral_em",
            "label": "Atualização Cadastral Pós-Retorno (10 dias)",
            "tipo": "data",
            "visivelQuando": {
              "campo": "tipo_fluxo",
              "valor": "OUT"
            },
            "dica": "Prazo de 10 dias após o retorno ao Brasil para comunicar alteração de endereço, telefone e e-mail à CAPES (Anexo XI, Cláusula 6ª, XXV)."
          },
          {
            "nome": "intersticio_inicio",
            "label": "Início do Interstício",
            "tipo": "data",
            "readonly": true,
            "visivelQuando": {
              "campo": "tipo_fluxo",
              "valor": "OUT"
            }
          },
          {
            "nome": "intersticio_fim",
            "label": "Fim do Interstício",
            "tipo": "data",
            "readonly": true,
            "visivelQuando": {
              "campo": "tipo_fluxo",
              "valor": "OUT"
            }
          },
          {
            "nome": "status",
            "label": "Status",
            "tipo": "select",
            "opcoes": [
              "rascunho",
              "aguardando_beneficiario",
              "planejada",
              "em_analise",
              "devolvido",
              "rejeitado",
              "concedida",
              "implementada",
              "em_andamento",
              "suspensa_licenca_parental",
              "concluida",
              "cancelada",
              "desistencia",
              "em_intersticio",
              "finalizada"
            ],
            "frente": true,
            "enum": "StatusBolsaEnum"
          },
          {
            "nome": "data_suspensao",
            "label": "Data da Suspensão (Licença Parental)",
            "tipo": "data",
            "visivelQuando": {
              "campo": "status",
              "valor": "suspensa_licenca_parental"
            },
            "obrigatorioQuando": {
              "campo": "status",
              "valor": "suspensa_licenca_parental"
            }
          },
          {
            "nome": "data_retomada",
            "label": "Data Prevista de Retomada",
            "tipo": "data",
            "visivelQuando": {
              "campo": "status",
              "valor": "suspensa_licenca_parental"
            }
          },
          {
            "nome": "motivo_suspensao",
            "label": "Motivo da Suspensão (Lei 15.124/2025)",
            "tipo": "texto",
            "visivelQuando": {
              "campo": "status",
              "valor": "suspensa_licenca_parental"
            }
          },
          {
            "nome": "declaracao_ausencia_parentesco",
            "label": "Declaração de Ausência de Parentesco (Decreto 7.203/2010)",
            "tipo": "booleano",
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "declaracao_nao_acumulacao",
            "label": "Declaração de Não Acumulação de Bolsa",
            "tipo": "booleano",
            "obrigatorio": true,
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
              {
                "valor": "OUT",
                "label": "Saída (OUT)"
              },
              {
                "valor": "IN",
                "label": "Entrada (IN)"
              }
            ],
            "obrigatorio": true,
            "frente": true,
            "colSpan": 4,
            "dica": "Sentido da mobilidade fomentada"
          },
          {
            "nome": "publico_alvo",
            "label": "Modalidades contempladas (CAPES-Global)",
            "tipo": "checklist",
            "opcoes": [
              {
                "valor": "Doutorado Sanduíche",
                "label": "Doutorado Sanduíche"
              },
              {
                "valor": "Professor Visitante Júnior",
                "label": "Professor Visitante Júnior"
              },
              {
                "valor": "Professor Visitante Sênior",
                "label": "Professor Visitante Sênior"
              },
              {
                "valor": "Capacitação de Curta Duração",
                "label": "Capacitação de Curta Duração"
              },
              {
                "valor": "Professor Visitante no Brasil",
                "label": "Professor Visitante no Brasil"
              },
              {
                "valor": "Jovem Talento com Experiência no Exterior",
                "label": "Jovem Talento com Experiência no Exterior"
              },
              {
                "valor": "Pós-Doutorado com Experiência no Exterior",
                "label": "Pós-Doutorado com Experiência no Exterior"
              },
              {
                "valor": "Doutorado Sanduíche no Brasil",
                "label": "Doutorado Sanduíche no Brasil"
              }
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
          },
          {
            "nome": "criterios_merito",
            "label": "Critérios de Mérito",
            "tipo": "area",
            "obrigatorio": true,
            "largo": true,
            "frente": true,
            "colSpan": 12,
            "dica": "Critérios objetivos de avaliação de mérito acadêmico/científico (GC-003)."
          },
          {
            "nome": "criterios_inelegibilidade",
            "label": "Critérios de Inelegibilidade",
            "tipo": "area",
            "obrigatorio": true,
            "largo": true,
            "frente": true,
            "colSpan": 12,
            "dica": "Critérios objetivos de inelegibilidade previstos no Edital 13/2025."
          },
          {
            "nome": "prazo_recurso_dias",
            "label": "Prazo para Recurso (dias)",
            "tipo": "numero",
            "min": 0,
            "colSpan": 4
          },
          {
            "nome": "data_limite_recurso",
            "label": "Data Limite para Recurso",
            "tipo": "data",
            "colSpan": 4
          },
          {
            "nome": "qtd_recursos_interpostos",
            "label": "Qtd. de Recursos Interpostos",
            "tipo": "numero",
            "min": 0,
            "valorPadrao": 0,
            "colSpan": 4
          },
          {
            "nome": "data_resposta_recursos",
            "label": "Data de Resposta aos Recursos",
            "tipo": "data",
            "colSpan": 6
          },
          {
            "nome": "arquivo_decisao_recursos_id",
            "label": "Decisão dos Recursos (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf",
            "colSpan": 6
          },
          {
            "nome": "meios_divulgacao",
            "label": "Meios de Divulgação",
            "tipo": "lista",
            "colSpan": 12,
            "dica": "Separe por vírgula (ex.: Portal da IES, Diário Oficial, redes sociais)."
          },
          {
            "nome": "comissao_avaliacao",
            "label": "Comissão de Avaliação",
            "tipo": "linhas",
            "largo": true,
            "colSpan": 12,
            "rotuloMais": "Acrescentar avaliador",
            "dica": "Quem avalia a seleção. Pró-Reitor que coordena projeto concorrente não pode avaliar (Edital, item 17.6), nem quem coordena projeto com candidato nesta chamada.",
            "colunas": [
              {
                "nome": "nome",
                "label": "Nome",
                "tipo": "texto"
              },
              {
                "nome": "email",
                "label": "E-mail",
                "tipo": "texto"
              }
            ]
          },
          {
            "nome": "declaracao_lei_15124",
            "label": "Declaração de Conformidade — Lei nº 15.124/2025 (Vedação à Discriminação Parental)",
            "tipo": "booleano",
            "obrigatorio": true,
            "frente": true,
            "colSpan": 12,
            "dica": "Confirma ausência de discriminação por gestação, parto, nascimento, adoção ou guarda judicial."
          }
        ]
      }
    },
    "compartilhamento_infraestrutura": {
      "titulo": "compartilhamento de infraestrutura entre IES",
      "variantes": {
        "": [
          {
            "nome": "ies_cedente_id",
            "label": "IES Cedente",
            "tipo": "select",
            "lista": "ies",
            "frente": true,
            "obrigatorio": true
          },
          {
            "nome": "ies_beneficiaria_id",
            "label": "IES Beneficiária",
            "tipo": "select",
            "lista": "ies",
            "frente": true,
            "obrigatorio": true
          },
          {
            "nome": "tema_id",
            "label": "Tema Estratégico",
            "tipo": "select",
            "lista": "temas",
            "frente": true
          },
          {
            "nome": "tipo_infraestrutura",
            "label": "Tipo de Infraestrutura",
            "tipo": "select",
            "frente": true,
            "obrigatorio": true,
            "opcoes": [
              {
                "valor": "laboratorio_pesquisa",
                "label": "Laboratório de Pesquisa"
              },
              {
                "valor": "escritorio_ri",
                "label": "Escritório de Relações Internacionais (RI)"
              },
              {
                "valor": "centro_idiomas",
                "label": "Centro de Idiomas"
              },
              {
                "valor": "plataforma_coil",
                "label": "Plataforma COIL / Ambiente Virtual"
              },
              {
                "valor": "repositorio_dados",
                "label": "Repositório de Dados / Biblioteca"
              },
              {
                "valor": "acolhimento_estrangeiros",
                "label": "Estrutura de Acolhimento"
              }
            ]
          },
          {
            "nome": "qtd_beneficiarios",
            "label": "Qtd. Beneficiários",
            "tipo": "numero",
            "frente": true
          },
          {
            "nome": "ano",
            "label": "Ano de Referência",
            "tipo": "numero",
            "frente": true
          },
          {
            "nome": "descricao_uso",
            "label": "Descrição do Uso Compartilhado",
            "tipo": "area",
            "frente": true
          },
          {
            "nome": "evidencia_arquivo_id",
            "label": "Documento / Evidência (PDF)",
            "tipo": "arquivo",
            "frente": true
          }
        ]
      }
    },
    "contrapartidas": {
      "titulo": "contrapartida institucional",
      "variantes": {
        "": [
          {
            "nome": "ies",
            "label": "IES participante",
            "tipo": "select",
            "obrigatorio": true,
            "frente": true,
            "colSpan": 6,
            "placeholder": "Selecione a IES…"
          },
          {
            "nome": "codigo_contrapartida",
            "label": "Compromisso",
            "tipo": "select",
            "obrigatorio": true,
            "frente": true,
            "colSpan": 6,
            "placeholder": "Selecione o compromisso…",
            "enum": "CodigoContrapartidaEnum",
            "dica": "Compromissos I–V do Edital e contrapartidas VI–VIII do Manual AUXPE.",
            "opcoes": [
              {
                "valor": "I_ATIVIDADES_LETIVAS_INT",
                "label": "I — Atividades letivas sobre temas internacionais"
              },
              {
                "valor": "II_PAGINAS_PPG_IDIOMAS",
                "label": "II — Páginas dos PPGs em outros idiomas"
              },
              {
                "valor": "III_TREINAMENTO_CAPACITACAO",
                "label": "III — Treinamento e capacitação da equipe"
              },
              {
                "valor": "IV_ACOLHIMENTO_VISITANTES",
                "label": "IV — Acolhimento a visitantes estrangeiros"
              },
              {
                "valor": "V_COMPARTILHAMENTO_IDIOMAS",
                "label": "V — Compartilhamento de capacitação linguística"
              },
              {
                "valor": "VI_MANUTENCAO_INSTITUCIONAL",
                "label": "VI — Manutenção institucional"
              },
              {
                "valor": "VII_ASSINATURAS_ANUIDADES",
                "label": "VII — Assinaturas e anuidades"
              },
              {
                "valor": "VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS",
                "label": "VIII — Locação de equipamentos rotineiros"
              }
            ]
          },
          {
            "nome": "descricao",
            "label": "Descrição",
            "tipo": "area",
            "obrigatorio": true,
            "largo": true,
            "frente": true,
            "colSpan": 12,
            "dica": "O que a IES oferece ou executou para cumprir o compromisso."
          },
          {
            "nome": "exercicio",
            "label": "Exercício",
            "tipo": "numero",
            "obrigatorio": true,
            "frente": true,
            "colSpan": 4,
            "min": 2026,
            "max": 2031
          },
          {
            "nome": "valor_estimado",
            "label": "Valor estimado",
            "tipo": "moeda",
            "frente": true,
            "colSpan": 4,
            "dica": "Em reais, quando mensurável."
          },
          {
            "nome": "status",
            "label": "Status",
            "tipo": "select",
            "obrigatorio": true,
            "frente": true,
            "colSpan": 4,
            "opcoes": [
              {
                "valor": "ofertada",
                "label": "Ofertada"
              },
              {
                "valor": "em_execucao",
                "label": "Em execução"
              },
              {
                "valor": "cumprida",
                "label": "Cumprida"
              },
              {
                "valor": "nao_cumprida",
                "label": "Não cumprida"
              }
            ]
          },
          {
            "nome": "tema_id",
            "label": "Tema estratégico",
            "tipo": "select",
            "opcoes": [],
            "lista": "temas",
            "frente": true,
            "colSpan": 6,
            "placeholder": "Opcional — selecione o tema…"
          },
          {
            "nome": "responsavel",
            "label": "Responsável",
            "frente": true,
            "colSpan": 6,
            "dica": "Pessoa ou setor que responde pela entrega."
          },
          {
            "nome": "comprovacao",
            "label": "Comprovação",
            "frente": true,
            "colSpan": 12,
            "largo": true,
            "dica": "Portaria, processo SEI ou outra referência que comprove a contrapartida."
          },
          {
            "nome": "arquivo_id",
            "label": "Comprovante (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf",
            "frente": true,
            "colSpan": 12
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
            "min": 2026,
            "max": 2031,
            "obrigatorio": true,
            "frente": true,
            "dica": "exercício financeiro (ano), o mesmo de orcamento.exercicio"
          },
          {
            "nome": "modalidade",
            "label": "Modalidade",
            "tipo": "select",
            "obrigatorio": true,
            "enum": "ModalidadeBolsaEnum",
            "opcoes": [
              {
                "valor": "DOUTORADO_SANDUICHE_EXTERIOR",
                "label": "Doutorado Sanduíche no Exterior"
              },
              {
                "valor": "PROFESSOR_VISITANTE_JUNIOR",
                "label": "Professor Visitante Júnior (Exterior)"
              },
              {
                "valor": "PROFESSOR_VISITANTE_SENIOR",
                "label": "Professor Visitante Sênior (Exterior)"
              },
              {
                "valor": "CAPACITACAO_CURTA_DURACAO",
                "label": "Capacitação de Curta Duração (Exterior)"
              },
              {
                "valor": "POS_DOUTORADO_BRASIL",
                "label": "Pós-Doutorado no Brasil"
              },
              {
                "valor": "DOUTORADO_SANDUICHE_BRASIL",
                "label": "Doutorado Sanduíche no Brasil"
              },
              {
                "valor": "PROFESSOR_VISITANTE_BRASIL",
                "label": "Professor Visitante no Brasil"
              },
              {
                "valor": "JOVEM_TALENTO_BRASIL",
                "label": "Jovem Talento no Brasil"
              }
            ],
            "frente": true,
            "dica": "modalidade oficial da bolsa"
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
            "label": "Duração (meses)",
            "tipo": "numero",
            "step": 0.5,
            "visivelQuando": {
              "campo": "modalidade",
              "valores": [
                "DOUTORADO_SANDUICHE_EXTERIOR",
                "PROFESSOR_VISITANTE_SENIOR",
                "PROFESSOR_VISITANTE_JUNIOR",
                "PROFESSOR_VISITANTE_BRASIL",
                "JOVEM_TALENTO_BRASIL",
                "POS_DOUTORADO_BRASIL",
                "DOUTORADO_SANDUICHE_BRASIL"
              ]
            },
            "obrigatorioQuando": {
              "campo": "modalidade",
              "valores": [
                "DOUTORADO_SANDUICHE_EXTERIOR",
                "PROFESSOR_VISITANTE_SENIOR",
                "PROFESSOR_VISITANTE_JUNIOR",
                "PROFESSOR_VISITANTE_BRASIL",
                "JOVEM_TALENTO_BRASIL",
                "POS_DOUTORADO_BRASIL",
                "DOUTORADO_SANDUICHE_BRASIL"
              ]
            },
            "limitesPorModalidade": {
              "DOUTORADO_SANDUICHE_EXTERIOR": {
                "min": 4,
                "max": 9
              },
              "PROFESSOR_VISITANTE_SENIOR": {
                "min": 2,
                "max": 10
              },
              "PROFESSOR_VISITANTE_JUNIOR": {
                "min": 2,
                "max": 10
              },
              "PROFESSOR_VISITANTE_BRASIL": {
                "min": 0.5,
                "max": 12
              },
              "JOVEM_TALENTO_BRASIL": {
                "min": 6,
                "max": 12
              },
              "POS_DOUTORADO_BRASIL": {
                "min": 6,
                "max": 12
              },
              "DOUTORADO_SANDUICHE_BRASIL": {
                "min": 6,
                "max": 10
              }
            },
            "frente": true,
            "dica": "Vigência prevista em meses (passo 0,5)."
          },
          {
            "nome": "duracao_dias",
            "label": "Duração (dias)",
            "tipo": "numero",
            "min": 15,
            "max": 90,
            "step": 1,
            "visivelQuando": {
              "campo": "modalidade",
              "valor": "CAPACITACAO_CURTA_DURACAO"
            },
            "obrigatorioQuando": {
              "campo": "modalidade",
              "valor": "CAPACITACAO_CURTA_DURACAO"
            },
            "frente": true,
            "dica": "Obrigatório para Capacitação de Curta Duração: 15 a 90 dias corridos."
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
            "label": "Instância de Alocação",
            "tipo": "select",
            "obrigatorio": true,
            "opcoes": [
              {
                "valor": "comite_gestor",
                "label": "Comitê Gestor"
              },
              {
                "valor": "tema",
                "label": "Tema Estratégico"
              },
              {
                "valor": "projeto",
                "label": "Projeto de Cooperação"
              }
            ],
            "frente": true
          },
          {
            "nome": "ies",
            "label": "IES (Opcional)",
            "tipo": "select",
            "opcoes": [],
            "visivelQuando": {
              "campo": "alocacao_instancia",
              "valor": "comite_gestor"
            },
            "frente": true,
            "dica": "Sigla da IES (opcional para cota do Comitê Gestor)."
          },
          {
            "nome": "tema",
            "label": "Tema Estratégico",
            "tipo": "select",
            "opcoes": [],
            "visivelQuando": {
              "campo": "alocacao_instancia",
              "valores": [
                "tema",
                "projeto"
              ]
            },
            "obrigatorioQuando": {
              "campo": "alocacao_instancia",
              "valores": [
                "tema",
                "projeto"
              ]
            },
            "frente": true,
            "dica": "Tema estratégico da cota — casa com temas.nome."
          },
          {
            "nome": "projeto_id",
            "label": "Projeto de Cooperação (ID)",
            "tipo": "texto",
            "visivelQuando": {
              "campo": "alocacao_instancia",
              "valor": "projeto"
            },
            "obrigatorioQuando": {
              "campo": "alocacao_instancia",
              "valor": "projeto"
            },
            "frente": true,
            "dica": "ID do projeto de cooperação da cota."
          }
        ]
      }
    },
    "cotutelas_dupla_titulacao": {
      "titulo": "cotutela e dupla titulação",
      "oculto": true,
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
            "dica": "'COTUTELA' ou 'DUPLA_TITULACAO'",
            "enum": "TipoTitulacaoEnum"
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
    "despesas": {
      "titulo": "despesa",
      "variantes": {
        "": [
          {
            "nome": "repasse_id",
            "label": "Repasse / Termo Vinculado",
            "tipo": "select",
            "opcoes": [],
            "placeholder": "Selecione o repasse…",
            "obrigatorio": true,
            "frente": true,
            "dica": "Repasse AUXPE/TED/Convênio que lastreia a despesa (FIN-007)."
          },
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
            "obrigatorio": true,
            "frente": true,
            "dica": "Registro de que o favorecido nao e conjuge, companheiro ou parente ate o terceiro grau do coordenador (Decreto 7.203/2010)."
          },
          {
            "nome": "meio_pagamento_auxpe",
            "label": "Meio de Pagamento (Cartão BB / AUXPE)",
            "tipo": "select",
            "obrigatorio": true,
            "enum": "MeioPagamentoAuxpeEnum",
            "enumLabels": {
              "CARTAO_CREDITO": "Cartão BB Pesquisa/CAPES — Função Crédito",
              "SAQUE_TAA_BB": "Saque em TAA BB (limite R$ 1.000,00)",
              "SAQUE_VISA_PLUS_EXTERIOR": "Saque em Rede Visa Plus no Exterior (TAA exterior)",
              "BOLETO_GRU_TAA": "Boleto / GRU em TAA BB (limite R$ 20.000,00)",
              "BOLETO_GRU_CAIXA": "Boleto / GRU no Caixa BB",
              "TED_TAA_BB": "TED em TAA BB (limite R$ 20.000,00)"
            },
            "opcoes": [
              {
                "valor": "CARTAO_CREDITO",
                "label": "Cartão BB Pesquisa/CAPES — Função Crédito"
              },
              {
                "valor": "SAQUE_TAA_BB",
                "label": "Saque em TAA BB (limite R$ 1.000,00)"
              },
              {
                "valor": "SAQUE_VISA_PLUS_EXTERIOR",
                "label": "Saque em Rede Visa Plus no Exterior (TAA exterior)"
              },
              {
                "valor": "BOLETO_GRU_TAA",
                "label": "Boleto / GRU em TAA BB (limite R$ 20.000,00)"
              },
              {
                "valor": "BOLETO_GRU_CAIXA",
                "label": "Boleto / GRU no Caixa BB"
              },
              {
                "valor": "TED_TAA_BB",
                "label": "TED em TAA BB (limite R$ 20.000,00)"
              }
            ],
            "frente": true,
            "dica": "Meio de pagamento oficial do Cartão BB Pesquisa/CAPES (função débito vedada)."
          },
          {
            "nome": "parcelas",
            "label": "Número de parcelas",
            "tipo": "numero",
            "min": 1,
            "max": 1,
            "dica": "Compras parceladas são vedadas no Cartão BB Pesquisa/CAPES: só crédito à vista, 1 parcela (Manual AUXPE, p. 13–15; 4.1 C.5)."
          },
          {
            "nome": "numero_comprovante",
            "label": "Numero comprovante",
            "obrigatorio": true,
            "frente": true,
            "dica": "Numero do cupom fiscal, nota fiscal ou recibo que lastreia o gasto."
          },
          {
            "nome": "favorecido_nome",
            "label": "Nome / Razão Social do Favorecido",
            "tipo": "texto",
            "obrigatorio": true,
            "frente": true,
            "dica": "Nome completo (PF) ou razão social (PJ) do favorecido."
          },
          {
            "nome": "favorecido_tipo_documento",
            "label": "Tipo de Documento do Favorecido",
            "tipo": "select",
            "opcoes": [
              "CPF",
              "CNPJ"
            ],
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "favorecido_documento",
            "label": "CPF / CNPJ do Favorecido",
            "tipo": "texto",
            "obrigatorio": true,
            "frente": true,
            "dica": "CPF ou CNPJ do favorecido (vedada transferência para o mesmo titular da conta)."
          },
          {
            "nome": "tipo_despesa",
            "label": "Tipo despesa",
            "tipo": "select",
            "opcoes": [
              "custeio",
              "devolucao"
            ],
            "obrigatorio": true,
            "frente": true,
            "dica": "'custeio' | 'devolucao' (despesa de capital vedada pelo Edital 13/2025 item 13.5 I)."
          },
          {
            "nome": "rubrica",
            "label": "Rubrica",
            "tipo": "select",
            "opcoes": [
              "missoes_trabalho",
              "manutencao_projetos",
              "acoes_institucionais"
            ],
            "frente": true,
            "dica": "Rubrica oficial de custeio: missões de trabalho, manutenção de projetos ou ações institucionais."
          },
          {
            "nome": "subrubrica_codigo",
            "label": "Subrubrica Oficial (Manual AUXPE)",
            "tipo": "select",
            "obrigatorio": true,
            "endpoint": "/api/orcamento/catalogo-subrubricas",
            "opcoes": [
              "PJ_LOCACAO_MAQUINAS",
              "PJ_TRADUCAO_REVISAO",
              "PJ_APOIO_TECNICO",
              "PJ_COMUNICACAO_DIVULGACAO",
              "PJ_INTERPRETACAO_SIMULTANEA",
              "PF_TRADUCAO_REVISAO",
              "PF_TECNICO_PONTUAL",
              "MC_GRAFICOS_TECNICOS",
              "EV_PJ_PASSAGENS_PALESTRANTE",
              "EV_PJ_HOSPEDAGEM_PALESTRANTE",
              "EV_PJ_ANAIS",
              "EV_PJ_MATERIAL_DIVULGACAO",
              "EV_PJ_ESTRUTURA",
              "EV_PJ_EQUIPAMENTOS",
              "EV_PJ_TI",
              "EV_PJ_REGISTRO",
              "EV_PJ_TRADUCAO_LIBRAS",
              "EV_PJ_ADMIN_LOGISTICA",
              "EV_PJ_COFFEE_BREAK",
              "EV_PJ_BRINQUEDOTECA",
              "EV_PF_TRADUCAO_LIBRAS",
              "EV_PF_ADMIN_LOGISTICA",
              "MIS_PASSAGENS",
              "MIS_DIARIAS_INTERNACIONAIS",
              "MIS_DIARIAS_NACIONAIS_ESTRANGEIRO",
              "MIS_SEGURO_SAUDE"
            ],
            "frente": true,
            "dica": "Selecione uma das 26 subrubricas oficiais do Manual AUXPE (FIN-004)."
          },
          {
            "nome": "justificativa_necessidade",
            "label": "Justificativa da Necessidade",
            "tipo": "area",
            "largo": true,
            "obrigatorioQuando": {
              "campo": "subrubrica_codigo",
              "valores": [
                "PJ_LOCACAO_MAQUINAS",
                "EV_PJ_EQUIPAMENTOS",
                "EV_PJ_COFFEE_BREAK",
                "EV_PJ_BRINQUEDOTECA"
              ]
            },
            "frente": true,
            "dica": "Obrigatória para locação de máquinas, equipamentos de eventos, coffee break e brinquedoteca."
          },
          {
            "nome": "projeto_id",
            "label": "Projeto id",
            "frente": true,
            "dica": "Id de projetos a que o lançamento pertence."
          },
          {
            "nome": "valor",
            "label": "Valor (R$)",
            "tipo": "moeda",
            "obrigatorio": true,
            "frente": true,
            "dica": "Valor total da despesa realizada"
          },
          {
            "nome": "exercicio",
            "label": "Exercício (Ano)",
            "tipo": "numero",
            "min": 2026,
            "max": 2031,
            "frente": true,
            "dica": "Ano do exercício financeiro da despesa"
          },
          {
            "nome": "vedacao_verificada",
            "label": "Declaração única de ciência das vedações (Manual AUXPE 3.2.4 / Edital 13.5)",
            "tipo": "booleano",
            "obrigatorio": true,
            "largo": true,
            "frente": true,
            "dica": "Declaro ciência das vedações do Manual AUXPE 3.2.4 e do Edital nº 13/2025 (item 13.5), confirmando que esta despesa não incide em nenhuma hipótese vedada."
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
    "documentos": {
      "titulo": "documento",
      "variantes": {
        "": [
          {
            "nome": "escopo",
            "label": "Escopo",
            "tipo": "select",
            "opcoes": [
              {
                "valor": "rede",
                "label": "Rede"
              },
              {
                "valor": "ies",
                "label": "IES"
              },
              {
                "valor": "tema",
                "label": "Tema Estratégico"
              },
              {
                "valor": "projeto",
                "label": "Projeto"
              },
              {
                "valor": "bolsa",
                "label": "Bolsa / Missão"
              }
            ],
            "obrigatorio": true,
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
              {
                "valor": "inscricao",
                "label": "Inscrição"
              },
              {
                "valor": "implementacao",
                "label": "Implementação"
              },
              {
                "valor": "execucao",
                "label": "Execução"
              },
              {
                "valor": "chegada",
                "label": "Chegada"
              },
              {
                "valor": "retorno",
                "label": "Retorno"
              },
              {
                "valor": "intersticio",
                "label": "Interstício"
              },
              {
                "valor": "renovacao",
                "label": "Renovação"
              },
              {
                "valor": "prestacao_contas",
                "label": "Prestação de contas"
              }
            ],
            "obrigatorio": true,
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
            "nome": "protocolo_sei",
            "label": "Protocolo SEI",
            "tipo": "texto",
            "max": 64,
            "frente": true,
            "placeholder": "Ex: 23038.000000/2026-00"
          },
          {
            "nome": "status",
            "label": "Status",
            "tipo": "select",
            "opcoes": [
              {
                "valor": "pendente",
                "label": "Pendente"
              },
              {
                "valor": "enviado",
                "label": "Enviado"
              },
              {
                "valor": "validado",
                "label": "Validado"
              },
              {
                "valor": "rejeitado",
                "label": "Rejeitado"
              },
              {
                "valor": "vencido",
                "label": "Vencido"
              }
            ],
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "arquivo",
            "label": "Arquivo (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf",
            "frente": true,
            "obrigatorioQuando": {
              "campo": "status",
              "valores": [
                "enviado"
              ]
            },
            "dica": "PDF comprobatório (obrigatório quando status for Enviado)"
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
              {
                "valor": "docente",
                "label": "Docente"
              },
              {
                "valor": "pesquisador",
                "label": "Pesquisador"
              },
              {
                "valor": "pos_graduando",
                "label": "Pós-Graduando"
              },
              {
                "valor": "tecnico",
                "label": "Técnico"
              }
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
              {
                "valor": "contratado",
                "label": "Contratado no Quadro"
              },
              {
                "valor": "pos_doc",
                "label": "Pós-Doutorado"
              },
              {
                "valor": "matriculado",
                "label": "Matriculado Regular"
              },
              {
                "valor": "cooperacao_sem_bolsa",
                "label": "Cooperação sem Bolsa"
              },
              {
                "valor": "visitante_convidado",
                "label": "Visitante Convidado"
              },
              {
                "valor": "outro",
                "label": "Outro"
              }
            ],
            "obrigatorio": true,
            "frente": true,
            "colSpan": 4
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
          },
          {
            "nome": "arquivo_id",
            "label": "Comprovante / Termo (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf",
            "obrigatorio": false,
            "frente": true,
            "colSpan": 6
          }
        ]
      }
    },
    "diagnostico": {
      "titulo": "IES no diagnóstico",
      "variantes": {
        "": [
          {
            "nome": "ies",
            "label": "Sigla da IES",
            "tipo": "select",
            "obrigatorio": true,
            "frente": true,
            "dica": "Sigla oficial da IES participante da rede (chave do diagnóstico institucional)."
          },
          {
            "nome": "nome_completo",
            "label": "Nome Completo da IES",
            "tipo": "texto",
            "frente": true
          },
          {
            "nome": "cnpj",
            "label": "CNPJ",
            "tipo": "texto",
            "mascara": "cnpj",
            "placeholder": "00.000.000/0000-00",
            "frente": true
          },
          {
            "nome": "natureza_juridica",
            "label": "Natureza Jurídica (Edital 1.2)",
            "tipo": "select",
            "opcoes": [
              "PUBLICA_FEDERAL",
              "PUBLICA_ESTADUAL",
              "PUBLICA_MUNICIPAL",
              "PRIVADA_SEM_FINS_LUCRATIVOS",
              "IP_PUBLICA",
              "IP_PRIVADA_SEM_FINS_LUCRATIVOS"
            ],
            "frente": true
          },
          {
            "nome": "uf_sede",
            "label": "UF da Sede",
            "tipo": "select",
            "opcoes": [
              "AC",
              "AL",
              "AP",
              "AM",
              "BA",
              "CE",
              "DF",
              "ES",
              "GO",
              "MA",
              "MT",
              "MS",
              "MG",
              "PA",
              "PB",
              "PR",
              "PE",
              "PI",
              "RJ",
              "RN",
              "RS",
              "RO",
              "RR",
              "SC",
              "SP",
              "SE",
              "TO"
            ],
            "frente": true
          },
          {
            "nome": "municipio_sede",
            "label": "Município da Sede",
            "tipo": "texto",
            "frente": true
          },
          {
            "nome": "regiao",
            "label": "Região Geográfica (Brasil)",
            "tipo": "select",
            "enum": "RegiaoBrasilEnum",
            "opcoes": [
              "NORTE",
              "NORDESTE",
              "CENTRO_OESTE",
              "SUDESTE",
              "SUL"
            ],
            "readonly": true,
            "frente": true,
            "dica": "Derivada automaticamente da UF da sede."
          },
          {
            "nome": "endereco_sede",
            "label": "Endereço da Sede",
            "tipo": "texto"
          },
          {
            "nome": "dirigente_maximo",
            "label": "Dirigente Máximo",
            "tipo": "texto",
            "dica": "Nome e cargo do dirigente máximo da IES."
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
              "rascunho",
              "enviado",
              "validado"
            ],
            "oculto": true
          },
          {
            "nome": "data_envio",
            "label": "Data envio",
            "oculto": true,
            "dica": "ISO"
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
    "dimensoes": {
      "titulo": "Indicador de Dimensão (Anexo III)",
      "variantes": {
        "": [
          {
            "nome": "dim",
            "label": "Dimensão CAPES (1 a 7)",
            "tipo": "select",
            "opcoes": [
              {
                "valor": 1,
                "label": "D1 — Governança e Gestão"
              },
              {
                "valor": 2,
                "label": "D2 — Cooperação Acadêmica"
              },
              {
                "valor": 3,
                "label": "D3 — Currículo e Formação"
              },
              {
                "valor": 4,
                "label": "D4 — Internacionalização em Casa"
              },
              {
                "valor": 5,
                "label": "D5 — Mobilidade Internacional"
              },
              {
                "valor": 6,
                "label": "D6 — Produção Intelectual"
              },
              {
                "valor": 7,
                "label": "D7 — Impacto na Sociedade"
              }
            ],
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "nome",
            "label": "Nome do Indicador",
            "tipo": "texto",
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "tipo",
            "label": "Tipo do Indicador",
            "tipo": "select",
            "opcoes": [
              "quantitativo",
              "qualitativo",
              "binario"
            ],
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "valor",
            "label": "Valor Apurado Atual",
            "tipo": "numero",
            "frente": true
          },
          {
            "nome": "meta",
            "label": "Meta Numérica",
            "tipo": "numero",
            "obrigatorioQuando": {
              "campo": "tipo",
              "valor": "quantitativo"
            },
            "frente": true,
            "dica": "Obrigatória para indicadores quantitativos (MET-003)."
          },
          {
            "nome": "unidade",
            "label": "Unidade de Medida",
            "tipo": "texto",
            "frente": true,
            "dica": "Ex.: '%', 'unidades', 'R$'."
          },
          {
            "nome": "label",
            "label": "Rótulo Curto",
            "tipo": "texto"
          },
          {
            "nome": "situacao_atual_qualitativa",
            "label": "Situação Atual (Qualitativa)",
            "tipo": "area",
            "largo": true
          },
          {
            "nome": "meta_intermediaria_texto",
            "label": "Meta Intermediária (Ano 2)",
            "tipo": "area",
            "largo": true
          },
          {
            "nome": "meta_final_texto",
            "label": "Meta Final (Ano 5)",
            "tipo": "area",
            "largo": true
          },
          {
            "nome": "ies",
            "label": "IES (opcional — vazio para rede)",
            "tipo": "select",
            "opcoes": [],
            "frente": true
          },
          {
            "nome": "ppg",
            "label": "Código do PPG (quando aplicável)",
            "tipo": "texto"
          },
          {
            "nome": "tema_id",
            "label": "Tema Estratégico",
            "tipo": "select",
            "opcoes": []
          },
          {
            "nome": "plano_acao_id",
            "label": "Plano de Ação (UUID)",
            "tipo": "texto"
          },
          {
            "nome": "periodo_referencia",
            "label": "Período de Referência",
            "tipo": "texto",
            "frente": true
          },
          {
            "nome": "marco_ano_avaliacao",
            "label": "Marco de Avaliação CAPES",
            "tipo": "select",
            "opcoes": [
              {
                "valor": "ano_1",
                "label": "Ano 1"
              },
              {
                "valor": "ano_2_intermediario",
                "label": "Ano 2 — Avaliação Intermediária"
              },
              {
                "valor": "ano_3",
                "label": "Ano 3"
              },
              {
                "valor": "ano_5_final",
                "label": "Ano 5 — Avaliação Final"
              }
            ]
          },
          {
            "nome": "fase_projeto",
            "label": "Fase do Projeto",
            "tipo": "select",
            "enum": "FaseProjetoEnum",
            "opcoes": [
              "DIAGNOSTICO_2017_2024",
              "EXECUCAO_VIGENCIA"
            ]
          },
          {
            "nome": "data_inicio",
            "label": "Data de Início",
            "tipo": "data"
          },
          {
            "nome": "proxima",
            "label": "Próxima Data de Apuração",
            "tipo": "data"
          },
          {
            "nome": "fonte_auto",
            "label": "Coletor Automático de Origem",
            "tipo": "texto"
          },
          {
            "nome": "observacao",
            "label": "Observações",
            "tipo": "area",
            "largo": true
          },
          {
            "nome": "arquivo_id",
            "label": "Comprovação Documental (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf"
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
            "min": 2025,
            "max": 2031,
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
              {
                "valor": "sim",
                "label": "Sim"
              },
              {
                "valor": "em_inclusao",
                "label": "Em inclusão"
              },
              {
                "valor": "nao",
                "label": "Não"
              }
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
              {
                "valor": "sim",
                "label": "Próprio"
              },
              {
                "valor": "parceria_externa",
                "label": "Parceria externa"
              },
              {
                "valor": "nao",
                "label": "Não"
              }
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
              {
                "valor": "escritorio_ri",
                "label": "Escritório de Internacionalização"
              },
              {
                "valor": "laboratorio_linguas",
                "label": "Laboratório de línguas"
              },
              {
                "valor": "centro_apoio",
                "label": "Centro de apoio a estrangeiros"
              },
              {
                "valor": "coil",
                "label": "Collaborative Online International Learning (COIL)"
              },
              {
                "valor": "plataformas",
                "label": "Plataformas e ferramentas para intercâmbio"
              },
              {
                "valor": "repositorios",
                "label": "Repositórios e acesso a base de dados internacionais"
              },
              {
                "valor": "prog_mobilidade",
                "label": "Programas de mobilidade internacional ofertados pela IES/IP"
              },
              {
                "valor": "delegacoes",
                "label": "Programas de apoio a delegações internacionais"
              },
              {
                "valor": "imersao",
                "label": "Atividades de imersão cultural"
              },
              {
                "valor": "boas_vindas",
                "label": "Materiais de boas-vindas e instrucionais para estrangeiros"
              }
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
            "nome": "ppgs_nota_3",
            "label": "Quantidade de PPGs nota 3",
            "tipo": "numero",
            "min": 0,
            "step": 1,
            "placeholder": "0",
            "frente": true,
            "span": 2,
            "colSpan": 4
          },
          {
            "nome": "ppgs_nota_4",
            "label": "Quantidade de PPGs nota 4",
            "tipo": "numero",
            "min": 0,
            "step": 1,
            "placeholder": "0",
            "frente": true,
            "span": 2,
            "colSpan": 4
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
              "AFRICA",
              "AMERICA_NORTE",
              "AMERICA_LATINA_CARIBE",
              "ASIA",
              "EUROPA",
              "OCEANIA"
            ],
            "obrigatorio": true,
            "frente": true,
            "span": 2,
            "colSpan": 4,
            "dica": "Continente ou região geográfica",
            "enum": "RegiaoGeograficaEnum"
          },
          {
            "nome": "tipo_fluxo",
            "label": "Sentido do Fluxo",
            "tipo": "select",
            "opcoes": [
              {
                "valor": "IN",
                "label": "IN — Entrada (estrangeiro no Brasil)"
              },
              {
                "valor": "OUT",
                "label": "OUT — Saída (brasileiro ao exterior)"
              }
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
            "min": 0,
            "obrigatorio": true,
            "frente": true,
            "span": 2,
            "colSpan": 3,
            "dica": "Total de bolsas no período 2017-2024 (contagem agregada)"
          },
          {
            "nome": "ano_referencia",
            "label": "Ano de Referência",
            "tipo": "numero",
            "min": 2017,
            "max": 2024,
            "frente": true,
            "span": 1,
            "colSpan": 3,
            "placeholder": "Ex.: 2024",
            "dica": "Ano letivo de referência da linha de base (2017 a 2024)"
          },
          {
            "nome": "categoria_beneficiario",
            "label": "Categoria do Beneficiário",
            "tipo": "select",
            "opcoes": [
              "pos_graduando",
              "docente",
              "pesquisador",
              "gestor",
              "tecnico"
            ],
            "enum": "CategoriaBeneficiarioEnum",
            "frente": true,
            "colSpan": 4,
            "dica": "Categoria do beneficiário na mobilidade (inclui gestor)."
          },
          {
            "nome": "formato",
            "label": "Formato da Mobilidade",
            "tipo": "select",
            "opcoes": [
              "presencial",
              "virtual",
              "hibrido"
            ],
            "enum": "FormatoMobilidadeEnum",
            "valorPadrao": "presencial",
            "frente": true,
            "colSpan": 4,
            "dica": "Formato de realização: presencial, virtual ou híbrido (Anexo III Dimensão 5)."
          },
          {
            "nome": "com_acordo",
            "label": "Vinculada a Acordo Formal?",
            "tipo": "booleano",
            "frente": true,
            "colSpan": 4,
            "dica": "Indica se a mobilidade está vinculada a acordo de cooperação vigente."
          },
          {
            "nome": "agencia_fomento",
            "label": "Agência de Fomento",
            "tipo": "select",
            "opcoes": [
              "capes",
              "fap",
              "outras_agencias",
              "recursos_proprios"
            ],
            "colSpan": 4,
            "dica": "Agência financiadora principal da mobilidade."
          },
          {
            "nome": "mantenedora",
            "label": "Mantenedora da IES",
            "tipo": "texto",
            "colSpan": 4,
            "dica": "Entidade mantenedora da instituição, quando aplicável."
          },
          {
            "nome": "is_brics",
            "label": "País BRICS?",
            "tipo": "booleano",
            "readonly": true,
            "frente": true,
            "colSpan": 4,
            "dica": "Classificação transversal BRICS (derivada automaticamente no servidor)."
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
            "colSpan": 6,
            "dica": "Relatório institucional ou comprovante da linha de base."
          }
        ]
      }
    },
    "dimensao_baseline_item": {
      "titulo": "item de linha de base (2017–2024)",
      "variantes": {
        "": [
          {
            "nome": "ies",
            "label": "IES da Rede",
            "tipo": "select",
            "opcoes": [],
            "obrigatorio": true,
            "frente": true,
            "dica": "Sigla oficial da IES participante"
          },
          {
            "nome": "dimensao",
            "label": "Dimensão (1 a 7)",
            "tipo": "select",
            "obrigatorio": true,
            "frente": true,
            "opcoes": [
              {
                "valor": "1",
                "label": "1 — Governança e Infraestrutura"
              },
              {
                "valor": "2",
                "label": "2 — Cooperação Acadêmica"
              },
              {
                "valor": "3",
                "label": "3 — Currículo Internacional"
              },
              {
                "valor": "4",
                "label": "4 — Casa / Integração"
              },
              {
                "valor": "5",
                "label": "5 — Mobilidade IN/OUT"
              },
              {
                "valor": "6",
                "label": "6 — Produção Intelectual"
              },
              {
                "valor": "7",
                "label": "7 — Impacto na Sociedade"
              }
            ]
          },
          {
            "nome": "subdimensao_codigo",
            "label": "Código da Subdimensão",
            "tipo": "texto",
            "obrigatorio": true,
            "frente": true,
            "dica": "Identificador da subdimensão/indicador do diagnóstico 2017–2024 (Anexo II 2.3)."
          },
          {
            "nome": "ano_referencia",
            "label": "Ano de Referência (2017–2024)",
            "tipo": "numero",
            "min": 2017,
            "max": 2024,
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "valor",
            "label": "Valor Apurado",
            "tipo": "numero",
            "step": 0.01,
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "unidade",
            "label": "Unidade",
            "tipo": "texto",
            "placeholder": "Ex.: %, qtd, índice"
          },
          {
            "nome": "fonte",
            "label": "Fonte de Apuração",
            "tipo": "select",
            "opcoes": [
              "manual",
              "sucupira",
              "plataforma_sucupira",
              "ies",
              "outro"
            ],
            "frente": true
          },
          {
            "nome": "arquivo_id",
            "label": "Documento Comprobatório (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf"
          }
        ]
      }
    },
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
              {
                "valor": "comite_gestor",
                "label": "Comitê Gestor / IES"
              },
              {
                "valor": "tema",
                "label": "Tema Estratégico"
              },
              {
                "valor": "projeto",
                "label": "Projeto de Cooperação"
              }
            ],
            "frente": true,
            "dica": "Exige exatamente um vínculo exclusivo: IES (Comitê Gestor) OU Tema OU Projeto."
          },
          {
            "nome": "instituicao_id",
            "label": "IES (Comitê Gestor)",
            "tipo": "select",
            "opcoes": [],
            "visivelQuando": {
              "campo": "nivel",
              "valor": "comite_gestor"
            },
            "obrigatorioQuando": {
              "campo": "nivel",
              "valor": "comite_gestor"
            },
            "frente": true,
            "dica": "Sigla da IES vinculada ao Comitê Gestor."
          },
          {
            "nome": "tema_id",
            "label": "Tema Estratégico",
            "tipo": "select",
            "opcoes": [],
            "visivelQuando": {
              "campo": "nivel",
              "valor": "tema"
            },
            "obrigatorioQuando": {
              "campo": "nivel",
              "valor": "tema"
            },
            "frente": true,
            "dica": "Tema estratégico vinculado à linha orçamentária."
          },
          {
            "nome": "projeto_id",
            "label": "Projeto de Cooperação (ID)",
            "tipo": "texto",
            "visivelQuando": {
              "campo": "nivel",
              "valor": "projeto"
            },
            "obrigatorioQuando": {
              "campo": "nivel",
              "valor": "projeto"
            },
            "frente": true,
            "dica": "ID do projeto de cooperação internacional."
          },
          {
            "nome": "ies",
            "label": "IES Vinculada (Opcional)",
            "tipo": "select",
            "opcoes": [],
            "visivelQuando": {
              "campo": "nivel",
              "valores": [
                "tema",
                "projeto"
              ]
            },
            "frente": true,
            "dica": "Sigla da IES associada ao tema ou projeto (atributo de rastreio e conciliação, sem teto por IES)."
          },
          {
            "nome": "exercicio",
            "label": "Exercício Financeiro (Ano)",
            "tipo": "numero",
            "min": 2026,
            "max": 2031,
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
              "acoes_institucionais",
              "bolsas"
            ],
            "frente": true,
            "dica": "Rubrica oficial do Edital 13/2025: 'missoes_trabalho' | 'manutencao_projetos' | 'acoes_institucionais' | 'bolsas'"
          },
          {
            "nome": "instrumento_repasse",
            "label": "Instrumento de Repasse",
            "tipo": "select",
            "opcoes": [
              "descentralizacao_orcamentaria",
              "transferencia_voluntaria",
              "auxpe",
              "ted_simec",
              "convenio_transfere_gov",
              "outro"
            ],
            "frente": true,
            "dica": "Descentralização Orçamentária, Transferência Voluntária, AUXPE (inclusive Comitê Gestor), TED SIMEC, Convênio Transfere.gov ou Outro.",
            "enum": "InstrumentoRepasseEnum"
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
            "frente": true,
            "enum": "FonteRecursoEnum"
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
              "missoes",
              "bolsas"
            ],
            "frente": true,
            "dica": "Apenas custeio, missões ou bolsas (capital é vedado pelo item 13.5 I)."
          },
          {
            "nome": "tipo_recurso_auxpe",
            "label": "Tipo de Recurso AUXPE / TED",
            "tipo": "select",
            "opcoes": [
              {
                "valor": "custeio_auxpe",
                "label": "Custeio AUXPE"
              },
              {
                "valor": "bolsas",
                "label": "Bolsas"
              },
              {
                "valor": "ted_convenio",
                "label": "TED / Convênio"
              }
            ],
            "frente": true,
            "dica": "Enquadramento financeiro CAPES para controle por rubrica e instrumento."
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
            "label": "Reservado (R$)",
            "tipo": "moeda",
            "readonly": true,
            "dica": "Soma das reservas dos pedidos aprovados nesta linha (4.1 C.3). Mantido pelo fluxo de aprovação, não se edita aqui.",
            "frente": true
          },
          {
            "nome": "executado",
            "label": "Executado (R$)",
            "tipo": "moeda",
            "readonly": true,
            "dica": "Consolidado automaticamente pela prestação de contas aprovada e despesas lançadas.",
            "frente": true
          },
          {
            "nome": "devolvido",
            "label": "Devolvido à CAPES (R$)",
            "tipo": "moeda",
            "readonly": true,
            "frente": true,
            "dica": "Valor devolvido / recolhido via GRU ao erário (saldo não utilizado ou glosado)."
          },
          {
            "nome": "coordenador",
            "label": "Coordenador Responsável",
            "tipo": "texto"
          },
          {
            "nome": "vedacao_verificada",
            "label": "Vedação Verificada (Edital 13/2025)",
            "tipo": "booleano",
            "frente": true,
            "dica": "Confirma ausência de itens vedados pelo Edital 13/2025 e Manual AUXPE."
          },
          {
            "nome": "permitir_remanejamento",
            "label": "Permitir Remanejamento Orçamentário?",
            "tipo": "booleano",
            "visivelQuando": {
              "campo": "rubrica",
              "valor": "manutencao_projetos"
            },
            "dica": "Exige autorização prévia da CAPES (FIN-010)."
          },
          {
            "nome": "autorizacao_previa_capes_numero",
            "label": "Nº da Autorização Prévia da CAPES",
            "tipo": "texto",
            "visivelQuando": {
              "campo": "permitir_remanejamento",
              "valor": "true",
              "e": {
                "campo": "rubrica",
                "valor": "manutencao_projetos"
              }
            },
            "obrigatorioQuando": {
              "campo": "permitir_remanejamento",
              "valor": "true",
              "e": {
                "campo": "rubrica",
                "valor": "manutencao_projetos"
              }
            },
            "dica": "Número do documento de autorização prévia emitida pela CAPES."
          },
          {
            "nome": "autorizacao_previa_capes_data",
            "label": "Data da Autorização Prévia da CAPES",
            "tipo": "data",
            "visivelQuando": {
              "campo": "permitir_remanejamento",
              "valor": "true",
              "e": {
                "campo": "rubrica",
                "valor": "manutencao_projetos"
              }
            }
          },
          {
            "nome": "arquivo_autorizacao_id",
            "label": "Ofício de Autorização Prévia da CAPES (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf",
            "visivelQuando": {
              "campo": "permitir_remanejamento",
              "valor": "true",
              "e": {
                "campo": "rubrica",
                "valor": "manutencao_projetos"
              }
            }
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
              "ATA_INICIAL_60_DIAS",
              "RELATORIO_ANO_1",
              "AVALIACAO_INTERMEDIARIA_ANO_2",
              "RELATORIO_ANO_3",
              "AVALIACAO_FINAL_ANO_5",
              "PRESTACAO_CONTAS_ANUAL",
              "PRESTACAO_CONTAS_FINAL",
              "RELATORIO_FINAL_PROJETO_30_DIAS",
              "RELATORIO_PARCIAL_PROJETO",
              "DESISTENCIA_30_DIAS",
              "INDICADORES_EVOLUCAO"
            ],
            "enum": "TipoMarcoEnum"
          },
          {
            "nome": "data_limite_capes",
            "label": "Prazo Limite CAPES",
            "tipo": "data",
            "readonly": true,
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "data_entrega_efetiva",
            "label": "Data da Entrega Efetiva",
            "tipo": "data",
            "frente": true
          },
          {
            "nome": "protocolo_sei",
            "label": "Protocolo SEI / Registro de Envio à CAPES",
            "tipo": "texto",
            "max": 64,
            "frente": true,
            "placeholder": "Ex: 23038.000000/2026-00"
          },
          {
            "nome": "status_entrega",
            "label": "Status da Entrega",
            "tipo": "select",
            "frente": true,
            "opcoes": [
              "PENDENTE",
              "ENTREGUE",
              "APROVADA_CAPES",
              "REJEITADA"
            ],
            "enum": "StatusEntregaEnum"
          },
          {
            "nome": "percentual_cumprimento_metas",
            "label": "Cumprimento de Metas (%)",
            "tipo": "numero",
            "min": 0,
            "max": 100,
            "frente": true
          },
          {
            "nome": "justificativa_nao_execucao",
            "label": "Justificativa de Não Execução (< 80% Metas)",
            "tipo": "area",
            "largo": true,
            "frente": true,
            "dica": "Obrigatória quando o cumprimento de metas for inferior a 80% ou houver atraso."
          },
          {
            "nome": "ies",
            "label": "IES vinculada",
            "tipo": "select",
            "opcoes": [],
            "lista": "ies",
            "frente": true
          },
          {
            "nome": "tema_id",
            "label": "Tema Estratégico",
            "tipo": "select",
            "opcoes": [],
            "lista": "temas",
            "frente": true
          },
          {
            "nome": "ano_referencia",
            "label": "Ano de referência",
            "tipo": "numero",
            "min": 2026,
            "max": 2031,
            "step": 1,
            "frente": true
          },
          {
            "nome": "projeto_id",
            "label": "Projeto vinculado",
            "tipo": "texto",
            "frente": true
          },
          {
            "nome": "reuniao_id",
            "label": "Reunião do CG vinculada",
            "tipo": "texto",
            "frente": true
          },
          {
            "nome": "liberacao_recursos_suspensa",
            "label": "Liberação de recursos suspensa?",
            "tipo": "booleano",
            "frente": true
          },
          {
            "nome": "observacoes",
            "label": "Observações / Parecer",
            "tipo": "area",
            "largo": true,
            "frente": true
          },
          {
            "nome": "arquivo_comprobatorio_id",
            "label": "Documento Comprobatório / Ata (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf",
            "frente": true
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
            "enum": "CategoriaMembroMissaoEnum",
            "opcoes": [
              "docente",
              "pesquisador",
              "tecnico",
              "gestor"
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
            "label": "Nível de Alocação",
            "tipo": "select",
            "obrigatorio": true,
            "opcoes": [
              {
                "valor": "comite_gestor",
                "label": "Comitê Gestor / IES"
              },
              {
                "valor": "tema",
                "label": "Tema Estratégico"
              },
              {
                "valor": "projeto",
                "label": "Projeto de Cooperação"
              }
            ],
            "frente": true,
            "dica": "Espelha a linha orçamentária do Form 9.1 (Comitê Gestor, Tema Estratégico ou Projeto de Cooperação)."
          },
          {
            "nome": "instituicao_id",
            "label": "IES de Vínculo",
            "tipo": "select",
            "opcoes": [],
            "obrigatorioQuando": {
              "campo": "nivel",
              "valor": "comite_gestor"
            },
            "frente": true,
            "dica": "Disponível em qualquer nível de alocação; obrigatória no nível Comitê Gestor ou em missões derivadas do Form 9.3."
          },
          {
            "nome": "tema_id",
            "label": "Tema Estratégico",
            "tipo": "select",
            "opcoes": [],
            "visivelQuando": {
              "campo": "nivel",
              "valor": "tema"
            },
            "obrigatorioQuando": {
              "campo": "nivel",
              "valor": "tema"
            },
            "frente": true
          },
          {
            "nome": "projeto_id",
            "label": "Projeto de Cooperação (ID)",
            "tipo": "texto",
            "visivelQuando": {
              "campo": "nivel",
              "valor": "projeto"
            },
            "obrigatorioQuando": {
              "campo": "nivel",
              "valor": "projeto"
            },
            "frente": true
          },
          {
            "nome": "ambito",
            "label": "Âmbito da Missão",
            "tipo": "select",
            "obrigatorio": true,
            "valorPadrao": "internacional",
            "opcoes": [
              {
                "valor": "internacional",
                "label": "Internacional"
              },
              {
                "valor": "nacional",
                "label": "Nacional"
              }
            ],
            "frente": true,
            "dica": "Nacional exige UF e Município, dispensa país/sentido e não admite recurso CAPES (Edital 13.1.1/13.1.2)."
          },
          {
            "nome": "uf",
            "label": "UF",
            "tipo": "texto",
            "maxLength": 2,
            "visivelQuando": {
              "campo": "ambito",
              "valor": "nacional"
            },
            "obrigatorioQuando": {
              "campo": "ambito",
              "valor": "nacional"
            },
            "frente": true
          },
          {
            "nome": "municipio",
            "label": "Município",
            "tipo": "texto",
            "visivelQuando": {
              "campo": "ambito",
              "valor": "nacional"
            },
            "obrigatorioQuando": {
              "campo": "ambito",
              "valor": "nacional"
            },
            "frente": true
          },
          {
            "nome": "tipo_fluxo",
            "label": "Sentido da Missão",
            "tipo": "select",
            "valorPadrao": "OUT",
            "opcoes": [
              {
                "valor": "OUT",
                "label": "OUT — Saída (Brasil ao exterior)"
              },
              {
                "valor": "IN",
                "label": "IN — Entrada (estrangeiro no Brasil)"
              }
            ],
            "visivelQuando": {
              "campo": "ambito",
              "valor": "internacional"
            },
            "obrigatorioQuando": {
              "campo": "ambito",
              "valor": "internacional"
            },
            "frente": true,
            "dica": "Missões OUT (brasileiro ao exterior) ou IN (pesquisador estrangeiro no Brasil)."
          },
          {
            "nome": "pais_destino",
            "label": "País de Destino",
            "tipo": "texto",
            "visivelQuando": {
              "campo": "tipo_fluxo",
              "valor": "OUT",
              "e": {
                "campo": "ambito",
                "valor": "internacional"
              }
            },
            "obrigatorioQuando": {
              "campo": "tipo_fluxo",
              "valor": "OUT",
              "e": {
                "campo": "ambito",
                "valor": "internacional"
              }
            },
            "frente": true
          },
          {
            "nome": "pais_origem",
            "label": "País de Origem",
            "tipo": "texto",
            "visivelQuando": {
              "campo": "tipo_fluxo",
              "valor": "IN",
              "e": {
                "campo": "ambito",
                "valor": "internacional"
              }
            },
            "obrigatorioQuando": {
              "campo": "tipo_fluxo",
              "valor": "IN",
              "e": {
                "campo": "ambito",
                "valor": "internacional"
              }
            },
            "frente": true,
            "dica": "Obrigatório para missões de entrada (IN — pesquisador estrangeiro no Brasil)."
          },
          {
            "nome": "grupo_pais_portaria_132",
            "label": "Grupo do País (Portaria 132/2016)",
            "tipo": "select",
            "opcoes": [
              "A",
              "B",
              "C",
              "D"
            ],
            "enum": "GrupoPaisPortaria132Enum",
            "readonly": true,
            "frente": true,
            "dica": "Derivado automaticamente do país pela tabela do Anexo I da Portaria 132/2016."
          },
          {
            "nome": "duracao_dias",
            "label": "Duração (dias — 7 a 20 se internacional)",
            "tipo": "numero",
            "min": 1,
            "obrigatorio": true,
            "frente": true,
            "dica": "Missão internacional: estritamente entre 7 e 20 dias (Portaria 132/2016 e Anexo V). Nacional: a partir de 1 dia."
          },
          {
            "nome": "fonte_recurso",
            "label": "Fonte de Recurso",
            "tipo": "select",
            "opcoes": [
              "capes",
              "fap",
              "contrapartida_ies",
              "internacional",
              "outra"
            ],
            "enum": "FonteRecursoEnum",
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "valor_diaria_unitario",
            "label": "Valor Unitário da Diária",
            "tipo": "moeda",
            "frente": true,
            "dica": "Teto conforme Grupo A/B/C/D da Portaria 132/2016."
          },
          {
            "nome": "qtd_diarias",
            "label": "Quantidade de Diárias",
            "tipo": "numero",
            "min": 0,
            "step": 0.5,
            "frente": true
          },
          {
            "nome": "diarias_equivalentes_auxpe",
            "label": "Diárias Equivalentes AUXPE",
            "tipo": "numero",
            "step": 0.5,
            "readonly": true,
            "frente": true,
            "dica": "Calculado automaticamente (meia diária na ida e na volta = duração - 1)."
          },
          {
            "nome": "recebe_diaria_outra_fonte",
            "label": "Recebe Diária de Outra Fonte?",
            "tipo": "booleano",
            "frente": true,
            "dica": "Vedado acumular diárias de outra fonte (Portaria 132/2016 Art. 1º §1º e §2º)."
          },
          {
            "nome": "membro_comite_id",
            "label": "Membro do Comitê Gestor / Administrativo (UUID)",
            "tipo": "texto",
            "dica": "Obrigatório na missão custeada pelo Comitê Gestor: só membros ativos do Comitê Gestor ou do Comitê Administrativo (4.1 C.2). Sem ele, o nome do participante precisa ser o de um membro ativo."
          },
          {
            "nome": "declaracao_ausencia_parentesco",
            "label": "Declaração de Ausência de Parentesco (Decreto 7.203/2010)",
            "tipo": "booleano",
            "obrigatorio": true,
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
            "nome": "classe_tarifaria",
            "label": "Classe / Tarifa da Passagem",
            "tipo": "select",
            "opcoes": [
              {
                "valor": "economica_promocional",
                "label": "Econômica — tarifa promocional"
              }
            ],
            "dica": "Passagens só em classe econômica com tarifa promocional (4.1 C.2 / Manual AUXPE)."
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
            "visivelQuando": {
              "campo": "com_acordo",
              "valor": "true"
            }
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
          },
          {
            "nome": "afastamento_arquivo_id",
            "label": "Portaria / Ato de Afastamento com Ônus CAPES (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf",
            "frente": true,
            "obrigatorioQuando": {
              "campo": "fonte_recurso",
              "valor": "capes"
            },
            "dica": "Obrigatório para missões custeadas pela CAPES (Portaria 8/2018 art. 16 §1º)."
          },
          {
            "nome": "seguro_cortesia",
            "label": "Seguro Viagem Cortesia? (vedado — deve ser Não)",
            "tipo": "booleano",
            "semVazio": true,
            "dica": "Declara que não foi contratado seguro-cortesia vedado (ck_missoes_sem_seguro_cortesia)."
          },
          {
            "nome": "moeda_diaria",
            "label": "Moeda da Diária",
            "tipo": "select",
            "opcoes": [
              "USD",
              "EUR",
              "GBP",
              "CHF",
              "CAD",
              "AUD",
              "JPY",
              "BRL"
            ]
          },
          {
            "nome": "taxa_conversao_bc",
            "label": "Taxa de Conversão (PTAX / Banco Central / BB)",
            "tipo": "numero",
            "step": 0.0001,
            "min": 0,
            "dica": "Consultada automaticamente via API PTAX do Banco Central conforme a moeda da diária (com fallback manual)."
          },
          {
            "nome": "continente",
            "label": "Continente",
            "tipo": "select",
            "enum": "RegiaoGeograficaEnum",
            "opcoes": [
              "AFRICA",
              "AMERICA_NORTE",
              "AMERICA_LATINA_CARIBE",
              "ASIA",
              "EUROPA",
              "OCEANIA"
            ],
            "dica": "Derivado automaticamente do país quando omitido."
          },
          {
            "nome": "formato",
            "label": "Formato da Missão",
            "tipo": "select",
            "enum": "FormatoMobilidadeEnum",
            "opcoes": [
              "presencial",
              "virtual",
              "hibrido"
            ],
            "frente": true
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
            "opcoes": [],
            "lista": "temas",
            "placeholder": "Selecione o tema estratégico…",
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
              "EMPRESA",
              "GOVERNO",
              "TERCEIRO_SETOR",
              "SOCIEDADE_CIVIL",
              "POLO_INOVACAO",
              "POLO_DESENVOLVIMENTO",
              "INSTITUICAO_CULTURAL"
            ],
            "obrigatorio": true,
            "frente": true,
            "span": 2,
            "colSpan": 4,
            "enum": "TipoEntidadeNaoAcademicaEnum",
            "enumLabels": {
              "EMPRESA": "Empresas e setor produtivo",
              "GOVERNO": "Governo e órgãos públicos",
              "SOCIEDADE_CIVIL": "Sociedade civil organizada",
              "POLO_INOVACAO": "Polos de inovação e parques científicos",
              "POLO_DESENVOLVIMENTO": "Polos de desenvolvimento",
              "TERCEIRO_SETOR": "Terceiro setor e fundações",
              "INSTITUICAO_CULTURAL": "Instituições culturais"
            }
          },
          {
            "nome": "eixos_atuacao",
            "label": "Eixos de Atuação (9 Focos da D7)",
            "tipo": "checklist",
            "opcoes": [
              "ensino",
              "pesquisa",
              "extensao",
              "inovacao",
              "lideranca",
              "empreendedorismo",
              "economia_criativa",
              "sustentabilidade_economica",
              "consciencia_social_ambiental"
            ],
            "enum": "EixoAtuacaoD7Enum",
            "enumLabels": {
              "ensino": "Ensino",
              "pesquisa": "Pesquisa",
              "extensao": "Extensão",
              "inovacao": "Inovação",
              "lideranca": "Liderança",
              "empreendedorismo": "Empreendedorismo",
              "economia_criativa": "Economia criativa",
              "sustentabilidade_economica": "Sustentabilidade econômica",
              "consciencia_social_ambiental": "Consciência social e ambiental"
            },
            "obrigatorio": true,
            "frente": true,
            "largo": true,
            "colSpan": 12
          },
          {
            "nome": "is_internacional",
            "label": "Parceria Internacional?",
            "tipo": "booleano",
            "frente": true,
            "colSpan": 4
          },
          {
            "nome": "instrumento_formalizacao",
            "label": "Instrumento de Formalização",
            "tipo": "texto",
            "colSpan": 4,
            "placeholder": "Ex.: ACT, Convênio, Protocolo de Intenções"
          },
          {
            "nome": "status",
            "label": "Status da Parceria",
            "tipo": "select",
            "opcoes": [
              "em_prospeccao",
              "ativa",
              "encerrada"
            ],
            "frente": true,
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
          },
          {
            "nome": "arquivo_id",
            "label": "Instrumento / Comprovante (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf",
            "colSpan": 12
          }
        ]
      }
    },
    "plano_governanca_rede": {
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
            "nome": "justificativa_composicao_rede",
            "label": "Justificativa da Composição da Rede",
            "tipo": "area",
            "colSpan": 12,
            "largo": true,
            "rows": 4,
            "dica": "Fundamentação da complementaridade científica e regional entre as IES da Rede."
          },
          {
            "nome": "responsabilidades_comite_gestor",
            "label": "Responsabilidades do Comitê Gestor",
            "tipo": "area",
            "colSpan": 12,
            "largo": true,
            "rows": 4
          },
          {
            "nome": "responsabilidades_comite_administrativo",
            "label": "Responsabilidades do Comitê Administrativo",
            "tipo": "area",
            "colSpan": 12,
            "largo": true,
            "rows": 4
          },
          {
            "nome": "responsabilidades_coordenadores_tema",
            "label": "Responsabilidades dos Coordenadores de Temas",
            "tipo": "area",
            "colSpan": 12,
            "largo": true,
            "rows": 4
          },
          {
            "nome": "controle_monitoramento",
            "label": "Controle e Monitoramento de Metas",
            "tipo": "area",
            "colSpan": 12,
            "largo": true,
            "rows": 4
          },
          {
            "nome": "compartilhamento_conhecimento_sociedade",
            "label": "Compartilhamento de Conhecimento com a Sociedade",
            "tipo": "area",
            "colSpan": 12,
            "largo": true,
            "rows": 4
          },
          {
            "nome": "compartilhamento_praticas_gestao",
            "label": "Compartilhamento de Práticas de Gestão entre IES",
            "tipo": "area",
            "colSpan": 12,
            "largo": true,
            "rows": 4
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
              {
                "valor": "Publicado e integrado ao PDI",
                "label": "Publicado e integrado ao PDI"
              },
              {
                "valor": "Publicado (aguardando integração ao PDI)",
                "label": "Publicado (aguardando integração ao PDI)"
              },
              {
                "valor": "Em elaboração",
                "label": "Em elaboração"
              },
              {
                "valor": "Não possui",
                "label": "Não possui"
              }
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
              "valores": [
                "Publicado e integrado ao PDI",
                "Publicado (aguardando integração ao PDI)"
              ]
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
              "valores": [
                "Publicado e integrado ao PDI",
                "Publicado (aguardando integração ao PDI)"
              ]
            },
            "dica": "Data de aprovação ou publicação oficial do plano (DD/MM/AAAA)."
          },
          {
            "nome": "ano_inicio",
            "label": "Ano de início da vigência",
            "tipo": "select",
            "opcoes": [
              {
                "valor": "2020",
                "label": "2020"
              },
              {
                "valor": "2021",
                "label": "2021"
              },
              {
                "valor": "2022",
                "label": "2022"
              },
              {
                "valor": "2023",
                "label": "2023"
              },
              {
                "valor": "2024",
                "label": "2024"
              },
              {
                "valor": "2025",
                "label": "2025"
              },
              {
                "valor": "2026",
                "label": "2026"
              },
              {
                "valor": "2027",
                "label": "2027"
              },
              {
                "valor": "2028",
                "label": "2028"
              },
              {
                "valor": "2029",
                "label": "2029"
              },
              {
                "valor": "2030",
                "label": "2030"
              }
            ],
            "frente": true,
            "colSpan": 3,
            "obrigatorioQuando": {
              "campo": "status",
              "valores": [
                "Publicado e integrado ao PDI",
                "Publicado (aguardando integração ao PDI)"
              ]
            }
          },
          {
            "nome": "ano_fim",
            "label": "Ano de término da vigência",
            "tipo": "select",
            "opcoes": [
              {
                "valor": "2022",
                "label": "2022"
              },
              {
                "valor": "2023",
                "label": "2023"
              },
              {
                "valor": "2024",
                "label": "2024"
              },
              {
                "valor": "2025",
                "label": "2025"
              },
              {
                "valor": "2026",
                "label": "2026"
              },
              {
                "valor": "2027",
                "label": "2027"
              },
              {
                "valor": "2028",
                "label": "2028"
              },
              {
                "valor": "2029",
                "label": "2029"
              },
              {
                "valor": "2030",
                "label": "2030"
              },
              {
                "valor": "2031",
                "label": "2031"
              },
              {
                "valor": "2032",
                "label": "2032"
              },
              {
                "valor": "2033",
                "label": "2033"
              },
              {
                "valor": "2034",
                "label": "2034"
              },
              {
                "valor": "2035",
                "label": "2035"
              }
            ],
            "frente": true,
            "colSpan": 3,
            "obrigatorioQuando": {
              "campo": "status",
              "valores": [
                "Publicado e integrado ao PDI",
                "Publicado (aguardando integração ao PDI)"
              ]
            }
          },
          {
            "nome": "arquivo_id",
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
              {
                "valor": "mobilidade",
                "label": "Mobilidade acadêmica"
              },
              {
                "valor": "redes_pesquisa",
                "label": "Redes de pesquisa e cooperação"
              },
              {
                "valor": "dupla_titulacao",
                "label": "Dupla titulação / Cotutela"
              },
              {
                "valor": "casa_idiomas",
                "label": "Internacionalização em casa e idiomas"
              },
              {
                "valor": "visitantes",
                "label": "Pesquisadores visitantes"
              },
              {
                "valor": "producao_conjunta",
                "label": "Produção científica conjunta"
              }
            ],
            "frente": true,
            "largo": true,
            "colSpan": 12,
            "obrigatorioQuando": {
              "campo": "status",
              "valores": [
                "Publicado e integrado ao PDI",
                "Publicado (aguardando integração ao PDI)"
              ]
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
          },
          {
            "nome": "ano_referencia",
            "label": "Ano de Referência",
            "tipo": "numero",
            "min": 2020,
            "max": 2035,
            "colSpan": 4
          },
          {
            "nome": "pdi_inicio",
            "label": "PDI — Ano de Início",
            "tipo": "numero",
            "min": 2015,
            "max": 2035,
            "colSpan": 4
          },
          {
            "nome": "pdi_fim",
            "label": "PDI — Ano de Término",
            "tipo": "numero",
            "min": 2015,
            "max": 2040,
            "colSpan": 4
          },
          {
            "nome": "pdi_link",
            "label": "Link do PDI Institucional",
            "tipo": "url",
            "colSpan": 12,
            "placeholder": "https://..."
          },
          {
            "nome": "anuencia_responsavel_nome",
            "label": "Anuência Institucional — Nome do Responsável",
            "tipo": "texto",
            "secao": "ANUÊNCIA DA REITORIA / PRÓ-REITORIA",
            "colSpan": 6
          },
          {
            "nome": "anuencia_cargo",
            "label": "Cargo do Responsável pela Anuência",
            "tipo": "texto",
            "colSpan": 6
          },
          {
            "nome": "anuencia_data",
            "label": "Data da Anuência",
            "tipo": "data",
            "colSpan": 6
          },
          {
            "nome": "anuencia_arquivo_id",
            "label": "Termo de Anuência Assinado (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf",
            "colSpan": 6
          }
        ]
      }
    },
    "tema_ppg": {
      "titulo": "PPG Vinculado ao Tema (tema_ppg)",
      "variantes": {
        "": [
          {
            "nome": "tema_nome",
            "label": "Tema Estratégico",
            "tipo": "texto",
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "ies",
            "label": "IES do PPG",
            "tipo": "select",
            "opcoes": [],
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "codigo_ppg",
            "label": "Código CAPES do PPG",
            "tipo": "texto",
            "obrigatorio": true,
            "frente": true,
            "dica": "Código oficial do PPG na Plataforma Sucupira."
          },
          {
            "nome": "nome_ppg",
            "label": "Nome Oficial do PPG",
            "tipo": "texto",
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "nota",
            "label": "Nota CAPES",
            "tipo": "select",
            "opcoes": [
              {
                "valor": "A",
                "label": "A",
                "oculto": true
              },
              "3",
              "4",
              "5",
              "6",
              "7"
            ],
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "is_ies_coordenadora",
            "label": "PPG da IES Coordenadora?",
            "tipo": "booleano",
            "frente": true
          },
          {
            "nome": "area_avaliacao",
            "label": "Área de Avaliação CAPES",
            "tipo": "texto"
          },
          {
            "nome": "modalidade",
            "label": "Modalidade do PPG",
            "tipo": "select",
            "opcoes": [
              "MESTRADO",
              "DOUTORADO",
              "AMBOS"
            ]
          },
          {
            "nome": "situacao_ppg",
            "label": "Situação do PPG na CAPES",
            "tipo": "select",
            "enum": "SituacaoPpgEnum",
            "opcoes": [
              "em_funcionamento",
              "em_desativacao",
              "desativado"
            ],
            "frente": true
          },
          {
            "nome": "natureza_ppg",
            "label": "Natureza do PPG",
            "tipo": "select",
            "enum": "NaturezaPpgEnum",
            "opcoes": [
              "ACADEMICO",
              "PROFISSIONAL"
            ],
            "frente": true
          },
          {
            "nome": "is_ppg_em_rede",
            "label": "PPG em Rede?",
            "tipo": "booleano"
          },
          {
            "nome": "ies_representante_sucupira",
            "label": "IES Representante na Sucupira",
            "tipo": "texto",
            "visivelQuando": {
              "campo": "is_ppg_em_rede",
              "valor": true
            },
            "obrigatorioQuando": {
              "campo": "is_ppg_em_rede",
              "valor": true
            }
          },
          {
            "nome": "quadrienio_referencia",
            "label": "Quadriênio de Referência",
            "tipo": "texto"
          },
          {
            "nome": "elegivel_fomento",
            "label": "Elegível ao Fomento CAPES?",
            "tipo": "booleano",
            "oculto": true
          },
          {
            "nome": "declaracao_sem_sombreamento",
            "label": "Declaração de Ausência de Sombreamento",
            "tipo": "booleano"
          },
          {
            "nome": "municipio_ppg",
            "label": "Município do PPG",
            "tipo": "texto"
          },
          {
            "nome": "uf_ppg",
            "label": "UF do PPG",
            "tipo": "texto"
          },
          {
            "nome": "idhm_municipio",
            "label": "IDH-M do Município",
            "tipo": "numero",
            "min": 0,
            "max": 1
          },
          {
            "nome": "idhm_ate_0699",
            "label": "IDH-M até 0,699?",
            "tipo": "booleano",
            "readonly": true
          },
          {
            "nome": "arquivo_id",
            "label": "Comprovante Sucupira / Declaração (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf"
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
              {
                "valor": "patente",
                "label": "Patente / propriedade intelectual"
              },
              {
                "valor": "tecnica",
                "label": "Tecnologia social / técnica"
              },
              {
                "valor": "artigo",
                "label": "Artigo aplicado"
              },
              {
                "valor": "software",
                "label": "Software / solução digital"
              },
              {
                "valor": "relatorio_tecnico",
                "label": "Relatório técnico"
              },
              {
                "valor": "politica_publica",
                "label": "Política pública / norma técnica"
              },
              {
                "valor": "outro",
                "label": "Outro"
              }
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
              {
                "valor": "ativo",
                "label": "Ativo"
              },
              {
                "valor": "concluido",
                "label": "Concluído"
              },
              {
                "valor": "suspenso",
                "label": "Suspenso"
              }
            ],
            "frente": true
          },
          {
            "nome": "descricao",
            "label": "Descrição e Objetivos",
            "tipo": "area",
            "largo": true
          },
          {
            "nome": "coordenador_cpf",
            "label": "CPF do Coordenador (Anexo X)",
            "tipo": "texto",
            "mascara": "cpf",
            "validacao": "cpf",
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "coordenador_beneficiario_id",
            "label": "ID do Coordenador em Beneficiários (UUID)",
            "tipo": "texto"
          },
          {
            "nome": "data_titulacao_doutorado",
            "label": "Data de Titulação do Doutorado",
            "tipo": "data",
            "frente": true
          },
          {
            "nome": "regime_vinculo",
            "label": "Regime de Vínculo (Anexo X)",
            "tipo": "select",
            "opcoes": [
              {
                "valor": "efetivo_permanente",
                "label": "Efetivo permanente (quadro próprio)"
              }
            ],
            "frente": true
          },
          {
            "nome": "ppg_vinculado",
            "label": "PPG Vinculado",
            "tipo": "texto",
            "frente": true
          },
          {
            "nome": "declaracao_nacionalidade",
            "label": "Declaração de Nacionalidade / Situação Regular no Brasil (Anexo X)",
            "tipo": "checkbox",
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "declaracao_militar",
            "label": "Declaração de Quitação Militar (Anexo X)",
            "tipo": "checkbox",
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "declaracao_eleitoral",
            "label": "Declaração de Quitação Eleitoral (Anexo X)",
            "tipo": "checkbox",
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "declaracao_sem_impedimento_saida",
            "label": "Declaração de Ausência de Impedimento de Saída do País (Anexo X)",
            "tipo": "checkbox",
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "declaracao_sem_restricao_cadin",
            "label": "Declaração de Ausência de Restrição no CADIN (Anexo X)",
            "tipo": "checkbox",
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "declaracao_adimplente_capes",
            "label": "Declaração de Adimplência junto à CAPES (Anexo X)",
            "tipo": "checkbox",
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "declaracao_saude",
            "label": "Declaração de Saúde Física e Mental (Anexo X Cl. 3ª-V)",
            "tipo": "checkbox",
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "vigencia_inicio",
            "label": "Início da Vigência",
            "tipo": "data",
            "frente": true
          },
          {
            "nome": "vigencia_fim",
            "label": "Fim da Vigência",
            "tipo": "data",
            "frente": true
          },
          {
            "nome": "numero_auxpe",
            "label": "Número do AUXPE",
            "tipo": "texto",
            "frente": true
          },
          {
            "nome": "arquivo_id",
            "label": "Termo / Projeto de Cooperação (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf",
            "frente": true
          }
        ]
      }
    },
    "curriculo_internacional": {
      "titulo": "registro",
      "variantes": {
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
            "nome": "ppg_id",
            "label": "Programa (PPG)",
            "tipo": "select",
            "opcoes": [],
            "obrigatorio": false,
            "frente": true,
            "colSpan": 4,
            "placeholder": "Toda a IES (opcional)"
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
              {
                "valor": "PLE_PLA_ESTRANGEIROS",
                "label": "Português como Língua Estrangeira / Adicional (PLE/PLA)"
              },
              {
                "valor": "LINGUA_ESTRANGEIRA",
                "label": "Curso de Língua Estrangeira"
              },
              {
                "valor": "REFORMA_MATRIZ_CURRICULAR",
                "label": "Reforma de Matriz Curricular / Ementas Bilíngues"
              },
              {
                "valor": "COIL_MODULO_INTERNACIONAL",
                "label": "Módulo Internacional / COIL"
              },
              {
                "valor": "INTERCULTURALIDADE",
                "label": "Capacitação em Interculturalidade"
              },
              {
                "valor": "GESTAO_RI",
                "label": "Capacitação em Gestão de RI"
              }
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
              {
                "valor": "seminario",
                "label": "Seminário"
              },
              {
                "valor": "congresso",
                "label": "Congresso"
              },
              {
                "valor": "conferencia",
                "label": "Conferência"
              },
              {
                "valor": "reuniao_rede",
                "label": "Reunião da Rede"
              },
              {
                "valor": "aula_magna",
                "label": "Aula Magna"
              },
              {
                "valor": "coloquio",
                "label": "Colóquio"
              }
            ],
            "obrigatorio": true,
            "frente": true,
            "span": 3,
            "colSpan": 6
          },
          {
            "nome": "is_seminario_anual_rede",
            "label": "Seminário anual de intercâmbio da Rede (item 7.3)?",
            "tipo": "booleano",
            "frente": true,
            "colSpan": 6,
            "dica": "Marque se este evento é o seminário anual obrigatório de intercâmbio de melhores práticas da Rede."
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
    "relatorios": {
      "titulo": "Relatório / Prestação de Contas",
      "variantes": {
        "": [
          {
            "nome": "tipo_relatorio",
            "label": "Tipo de Relatório",
            "tipo": "select",
            "obrigatorio": true,
            "enum": "TipoRelatorioPrestacaoEnum",
            "opcoes": [
              "PRESTACAO_CONTAS_ANUAL",
              "PRESTACAO_CONTAS_FINAL",
              "PRESTACAO_CONTAS_FINANCEIRA",
              "RELATORIO_ANUAL_MONITORAMENTO",
              "AVALIACAO_INTERMEDIARIA",
              "AVALIACAO_FINAL",
              "INDICADORES_EVOLUCAO"
            ],
            "frente": true,
            "dica": "Tipo oficial de relatório previsto no Edital CAPES nº 13/2025 (separando Prestação de Contas Anual e Final)."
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
              "PENDENTE",
              "EM_PREENCHIMENTO",
              "CONCLUIDO",
              "ENVIADO",
              "APROVADO"
            ],
            "frente": true,
            "enum": "StatusRelatorioEnum"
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
            "nome": "percentual_metas_cumpridas",
            "label": "Cumprimento de Metas (%)",
            "tipo": "numero",
            "min": 0,
            "max": 100,
            "step": 0.1,
            "frente": true,
            "dica": "Percentual de cumprimento das metas do Plano de Ação no período (0 a 100%). Abaixo de 80% exige justificativa fundamentada."
          },
          {
            "nome": "justificativa_nao_execucao",
            "label": "Justificativa de Não Execução (< 80% Metas)",
            "tipo": "area",
            "largo": true,
            "frente": true,
            "obrigatorioQuando": {
              "campo": "percentual_metas_cumpridas",
              "menorQue": 80
            },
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
              "ted_simec",
              "convenio_transfere_gov",
              "descentralizacao_orcamentaria",
              "ted",
              "convenio",
              "outro"
            ],
            "frente": true,
            "dica": "'auxpe' | 'ted_simec' | 'convenio_transfere_gov' | 'descentralizacao_orcamentaria' | 'ted' | 'convenio' | 'outro'."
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
            "min": 2026,
            "max": 2031,
            "obrigatorio": true,
            "frente": true
          },
          {
            "nome": "projeto_id",
            "label": "Projeto Vinculado (opcional)",
            "tipo": "texto",
            "dica": "ID do projeto vinculado ao instrumento de repasse."
          },
          {
            "nome": "fonte",
            "label": "Fonte de Recurso",
            "tipo": "select",
            "enum": "FonteRecursoEnum",
            "opcoes": [
              "capes",
              "fap",
              "contrapartida_ies",
              "internacional",
              "outra"
            ]
          },
          {
            "nome": "data_repasse",
            "label": "Data do Repasse (Crédito em Conta)",
            "tipo": "data",
            "frente": true,
            "dica": "Data efetiva da liberação/crédito do repasse (Manual AUXPE 2 e 4)."
          },
          {
            "nome": "valor_bruto",
            "label": "Valor Bruto (R$)",
            "tipo": "moeda",
            "frente": true
          },
          {
            "nome": "valor_liquido",
            "label": "Valor Líquido (R$)",
            "tipo": "moeda",
            "frente": true
          },
          {
            "nome": "numero_ordem_bancaria",
            "label": "Número da Ordem Bancária",
            "tipo": "texto",
            "frente": true
          },
          {
            "nome": "vigencia_inicio",
            "label": "Início da Vigência",
            "tipo": "data",
            "frente": true
          },
          {
            "nome": "vigencia_fim",
            "label": "Fim da Vigência",
            "tipo": "data",
            "frente": true
          },
          {
            "nome": "prazo_prestacao_contas",
            "label": "Prazo de Prestação de Contas",
            "tipo": "data",
            "frente": true
          },
          {
            "nome": "habilitacao_exterior_ate",
            "label": "Habilitação para Uso no Exterior até",
            "tipo": "data",
            "dica": "Data-limite de habilitação do Cartão BB Pesquisa/CAPES no exterior (Manual AUXPE Seção 4-a)."
          },
          {
            "nome": "cronograma_desembolso",
            "label": "Cronograma de Desembolso por Exercício",
            "tipo": "linhas",
            "largo": true,
            "rotuloMais": "Acrescentar parcela do cronograma",
            "colunas": [
              {
                "nome": "exercicio",
                "label": "Exercício",
                "tipo": "numero"
              },
              {
                "nome": "valor_previsto",
                "label": "Valor Previsto (R$)",
                "tipo": "moeda"
              },
              {
                "nome": "observacao",
                "label": "Observação",
                "tipo": "texto"
              }
            ]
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
    "reunioes": {
      "titulo": "reunião / checkpoint",
      "variantes": {
        "": [
          {
            "nome": "tipo_reuniao",
            "label": "Tipo de Reunião / Checkpoint",
            "tipo": "select",
            "opcoes": [
              "ordinaria",
              "extraordinaria",
              "checkpoint_semestral",
              "checkpoint_trimestral_tema",
              "comite_internacionalizacao"
            ],
            "frente": true,
            "colSpan": 6,
            "dica": "identifica reuniões regulares e checkpoints de acompanhamento"
          },
          {
            "nome": "periodo_referencia",
            "label": "Período de Referência",
            "tipo": "texto",
            "placeholder": "Ex.: 2026-S1 ou 2026-T2",
            "frente": true,
            "colSpan": 3,
            "dica": "ciclo semestral (2026-S1) ou trimestral (2026-T1..T4)"
          },
          {
            "nome": "instancia",
            "label": "Instância",
            "tipo": "select",
            "opcoes": [
              "comite_gestor",
              "comite_administrativo",
              "coordenacao_tema",
              "assembleia_rede",
              "outro"
            ],
            "frente": true,
            "colSpan": 3
          },
          {
            "nome": "data",
            "label": "Data da Reunião",
            "tipo": "data",
            "frente": true,
            "colSpan": 3
          },
          {
            "nome": "tema_id",
            "label": "Tema Estratégico",
            "tipo": "select",
            "opcoes": [],
            "frente": true,
            "colSpan": 6,
            "dica": "obrigatório em checkpoints trimestrais de Tema"
          },
          {
            "nome": "ano",
            "label": "Ano de Referência",
            "tipo": "numero",
            "min": 2017,
            "max": 2035,
            "frente": true,
            "colSpan": 3
          },
          {
            "nome": "ies",
            "label": "IES",
            "frente": true,
            "colSpan": 4,
            "dica": "sigla da IES quando a reunião é de instância local."
          },
          {
            "nome": "primeira_reuniao",
            "label": "Primeira reunião",
            "tipo": "booleano",
            "frente": true,
            "colSpan": 4,
            "dica": "marca a ata inicial do Comitê Gestor (Edital 25.3)"
          },
          {
            "nome": "data_envio_capes",
            "label": "Data de envio à CAPES",
            "tipo": "data",
            "frente": true,
            "colSpan": 4
          },
          {
            "nome": "pauta",
            "label": "Pauta",
            "tipo": "area",
            "largo": true,
            "frente": true,
            "colSpan": 12,
            "dica": "pauta da reunião ou checkpoint"
          },
          {
            "nome": "participantes",
            "label": "Participantes",
            "tipo": "lista",
            "colSpan": 12,
            "dica": "e-mails de participantes"
          },
          {
            "nome": "deliberacoes",
            "label": "Deliberações e Encaminhamentos",
            "tipo": "area",
            "largo": true,
            "frente": true,
            "colSpan": 12,
            "dica": "decisões, bloqueios resolvidos e encaminhamentos"
          },
          {
            "nome": "url_gravacao",
            "label": "Link da Gravação / Reunião",
            "tipo": "url",
            "placeholder": "https://...",
            "frente": true,
            "colSpan": 12,
            "dica": "link da gravação em vídeo ou sala virtual"
          },
          {
            "nome": "arquivo_id",
            "label": "Ata da Reunião (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf",
            "frente": true,
            "colSpan": 6,
            "dica": "PDF da ata assinada"
          },
          {
            "nome": "anexos",
            "label": "Comprovantes Complementares (lista de presença, slides, painel)",
            "tipo": "arquivo",
            "multiplo": true,
            "accept": ".pdf,.ppt,.pptx,.odp,.doc,.docx,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.webp,application/pdf,image/*",
            "dicaArquivo": "PDF, apresentações, planilhas ou imagens (até 10 MB por arquivo)",
            "frente": true,
            "colSpan": 6,
            "dica": "selecione um ou mais arquivos de comprovação do checkpoint"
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
            "colSpan": 6
          },
          {
            "nome": "probabilidade",
            "label": "Probabilidade",
            "tipo": "select",
            "opcoes": [
              {
                "valor": "baixa",
                "label": "Baixa"
              },
              {
                "valor": "media",
                "label": "Média"
              },
              {
                "valor": "alta",
                "label": "Alta"
              }
            ],
            "obrigatorio": true,
            "frente": true,
            "colSpan": 6
          },
          {
            "nome": "impacto",
            "label": "Impacto",
            "tipo": "select",
            "opcoes": [
              {
                "valor": "baixo",
                "label": "Baixo"
              },
              {
                "valor": "medio",
                "label": "Médio"
              },
              {
                "valor": "alto",
                "label": "Alto"
              }
            ],
            "obrigatorio": true,
            "frente": true,
            "colSpan": 6
          },
          {
            "nome": "instituicao_id",
            "label": "IES",
            "tipo": "select",
            "opcoes": [],
            "lista": "ies",
            "frente": true,
            "colSpan": 4,
            "placeholder": "Toda a rede"
          },
          {
            "nome": "tema_id",
            "label": "Tema",
            "tipo": "select",
            "opcoes": [],
            "obrigatorio": false,
            "frente": true,
            "colSpan": 4,
            "placeholder": "Todos os temas"
          },
          {
            "nome": "ano_referencia",
            "label": "Ano",
            "tipo": "numero",
            "min": 2000,
            "step": 1,
            "frente": true,
            "colSpan": 4
          },
          {
            "nome": "status",
            "label": "Situação",
            "tipo": "select",
            "opcoes": [
              {
                "valor": "identificado",
                "label": "Identificado"
              },
              {
                "valor": "em_monitoramento",
                "label": "Em monitoramento"
              },
              {
                "valor": "mitigado",
                "label": "Mitigado"
              },
              {
                "valor": "ocorrido_contingencia",
                "label": "Ocorrido"
              }
            ],
            "obrigatorio": true,
            "frente": true,
            "colSpan": 12
          },
          {
            "nome": "responsavel",
            "label": "Instância responsável",
            "tipo": "select",
            "opcoes": [
              {
                "valor": "comite_gestor",
                "label": "Comitê gestor"
              },
              {
                "valor": "comite_administrativo",
                "label": "Comitê administrativo"
              },
              {
                "valor": "coordenacao_tema",
                "label": "Coordenação de tema"
              },
              {
                "valor": "outra",
                "label": "Outra"
              }
            ],
            "obrigatorio": true,
            "frente": true,
            "colSpan": 12
          },
          {
            "nome": "mitigacao",
            "label": "Ação de mitigação",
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
            "nome": "prazo_mitigacao",
            "label": "Prazo da mitigação",
            "tipo": "data",
            "frente": true,
            "colSpan": 6
          },
          {
            "nome": "evidencia_arquivo_id",
            "label": "Evidência",
            "tipo": "arquivo",
            "accept": "application/pdf",
            "frente": true,
            "colSpan": 6,
            "dica": "PDF comprobatório"
          }
        ]
      }
    },
    "diagnostico_swot": {
      "titulo": "SWOT (apoio interno)",
      "variantes": {
        "": [
          {
            "nome": "ano_referencia",
            "label": "Ano de Referência",
            "tipo": "numero",
            "min": 2025,
            "max": 2035,
            "frente": true,
            "dica": "Exercício de atualização da análise SWOT da Rede."
          },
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
            "nome": "coordenador_cpf",
            "label": "CPF do Coordenador",
            "tipo": "texto",
            "mascara": "cpf",
            "validacao": "cpf",
            "obrigatorio": true,
            "frente": true,
            "dica": "CPF do coordenador do tema (obrigatório pelo Anexo X)."
          },
          {
            "nome": "coordenador_regime_vinculo",
            "label": "Regime de Vínculo do Coordenador (Manual 7.1.1)",
            "tipo": "select",
            "enum": "RegimeVinculoTemaEnum",
            "enumLabels": {
              "efetivo_permanente": "Efetivo permanente (Manual 7.1.1)"
            },
            "opcoes": [
              "efetivo_permanente"
            ],
            "frente": true,
            "dica": "Coordenador de tema deve possuir vínculo efetivo permanente com a IES (Manual 7.1.1)."
          },
          {
            "nome": "coordenador_ppg",
            "label": "PPG de Vínculo do Coordenador",
            "tipo": "texto",
            "frente": true
          },
          {
            "nome": "indicado_por_reuniao_id",
            "label": "Indicação pelo Comitê Gestor (ID da Reunião)",
            "tipo": "texto",
            "dica": "UUID da reunião do CG que indicou o coordenador de tema (Anexo I def. 5)."
          },
          {
            "nome": "coordenador_data_titulacao",
            "label": "Data de Titulação do Doutorado (Coordenador)",
            "tipo": "data"
          },
          {
            "nome": "coordenador_declaracao_cadin",
            "label": "Declaração de Ausência de Restrição no CADIN (Anexo X)",
            "tipo": "booleano"
          },
          {
            "nome": "coordenador_adimplente_capes",
            "label": "Declaração de Adimplência CAPES (Anexo X)",
            "tipo": "booleano"
          },
          {
            "nome": "numero_auxpe",
            "label": "Número do AUXPE do Tema",
            "tipo": "texto"
          },
          {
            "nome": "ano_referencia",
            "label": "Ano de Referência",
            "tipo": "numero",
            "min": 2026,
            "max": 2030
          },
          {
            "nome": "ods",
            "label": "Ods",
            "tipo": "checklist",
            "numerico": true,
            "listaVertical": true,
            "filtroPlaceholder": "Filtrar ODS...",
            "itens": [],
            "frente": true,
            "largo": true,
            "dica": "ODS vinculados, 1..17"
          },
          {
            "nome": "politicas",
            "label": "Politicas",
            "tipo": "checklist",
            "listaVertical": true,
            "filtroPlaceholder": "Filtrar política nacional...",
            "itens": [],
            "frente": true,
            "largo": true,
            "dica": "Políticas públicas do Anexo IV (catálogo oficial)"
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
              "outorga_comite_gestor",
              "instrumento_repasse_institucional",
              "outorga_projeto",
              "outorga_bolsista_exterior",
              "outorga_bolsista_brasil"
            ],
            "frente": true,
            "dica": "adesao_coordenadora (VIII) | adesao_associada (IX) | outorga_comite_gestor | instrumento_repasse_institucional | outorga_projeto (X) | outorga_bolsista_exterior (XI) | outorga_bolsista_brasil (XII)"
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
            "enum": "ParteTipoTermoEnum",
            "opcoes": [
              "ies",
              "beneficiario",
              "projeto",
              "comite",
              "rede"
            ],
            "frente": true,
            "dica": "ies | beneficiario | projeto | comite | rede — a quem o termo se refere"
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
            "nome": "data_envio_pela_capes",
            "label": "Data de Envio pela CAPES (Marco 30d Desistência)",
            "tipo": "data",
            "frente": true
          },
          {
            "nome": "arquivo_id",
            "label": "Termo Assinado (PDF)",
            "tipo": "arquivo",
            "accept": "application/pdf",
            "frente": true,
            "dica": "PDF assinado (até 5 MB — Edital 20.2)"
          },
          {
            "nome": "assinatura_dirigente_maximo",
            "label": "Assinatura do Dirigente Máximo?",
            "tipo": "booleano",
            "frente": true,
            "obrigatorioQuando": {
              "campo": "tipo",
              "valores": [
                "adesao_coordenadora",
                "adesao_associada"
              ]
            },
            "dica": "Obrigatória nos Termos de Adesão (Anexos VIII e IX)."
          },
          {
            "nome": "assinatura_pro_reitor",
            "label": "Assinatura do Pró-Reitor?",
            "tipo": "booleano",
            "frente": true,
            "obrigatorioQuando": {
              "campo": "tipo",
              "valores": [
                "adesao_coordenadora",
                "adesao_associada"
              ]
            },
            "dica": "Obrigatória nos Termos de Adesão (Anexos VIII e IX)."
          },
          {
            "nome": "nome_dirigente",
            "label": "Nome do Dirigente Máximo Signatário",
            "tipo": "texto",
            "visivelQuando": {
              "campo": "tipo",
              "valores": [
                "adesao_coordenadora",
                "adesao_associada"
              ]
            }
          },
          {
            "nome": "data_assinatura_dirigente",
            "label": "Data da Assinatura (Dirigente Máximo)",
            "tipo": "data",
            "visivelQuando": {
              "campo": "tipo",
              "valores": [
                "adesao_coordenadora",
                "adesao_associada"
              ]
            }
          },
          {
            "nome": "nome_pro_reitor",
            "label": "Nome do Pró-Reitor Signatário",
            "tipo": "texto",
            "visivelQuando": {
              "campo": "tipo",
              "valores": [
                "adesao_coordenadora",
                "adesao_associada"
              ]
            }
          },
          {
            "nome": "data_assinatura_pro_reitor",
            "label": "Data da Assinatura (Pró-Reitor)",
            "tipo": "data",
            "visivelQuando": {
              "campo": "tipo",
              "valores": [
                "adesao_coordenadora",
                "adesao_associada"
              ]
            }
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
    }
  };

  const ALIASES_SSOT = {
    governanca: 'plano_governanca_rede',
    dimensoes_baseline: 'dimensao_baseline_item',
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
