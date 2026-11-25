// contrapartida institucional (coleção: contrapartidas)
(function (C) {
  C['contrapartidas'] = {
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
          "max": 2030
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
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
