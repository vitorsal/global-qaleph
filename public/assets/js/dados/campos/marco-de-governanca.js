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
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
