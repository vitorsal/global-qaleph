// Risco Institucional (coleção: riscos)
(function (C) {
  C['riscos'] = {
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
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
