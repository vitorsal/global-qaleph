// cota de bolsa (coleção: bolsas_cotas)
(function (C) {
  C['bolsas_cotas'] = {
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
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
