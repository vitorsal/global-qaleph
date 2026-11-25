// Relatório / Prestação de Contas (coleção: relatorios)
(function (C) {
  C['relatorios'] = {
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
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
