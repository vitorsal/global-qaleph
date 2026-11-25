// marco de governança (coleção: marcos_governanca)
(function (C) {
  C['marcos_governanca'] = {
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
          "readonly": true,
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
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
