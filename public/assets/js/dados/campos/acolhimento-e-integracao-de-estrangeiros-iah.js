// Acolhimento e Integração de Estrangeiros (IaH) (coleção: acolhimento_iah)
(function (C) {
  C['acolhimento_iah'] = {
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
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
