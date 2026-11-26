// Ação do Plano de Ação (coleção: planos)
(function (C) {
  C['planos'] = {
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
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
