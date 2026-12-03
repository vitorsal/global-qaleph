// repasse (coleção: repasses)
(function (C) {
  C['repasses'] = {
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
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
