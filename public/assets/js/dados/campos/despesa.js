// despesa (coleção: despesas)
(function (C) {
  C['despesas'] = {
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
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
