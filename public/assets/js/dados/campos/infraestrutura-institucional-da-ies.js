// Infraestrutura Institucional da IES (coleção: governanca_ies)
(function (C) {
  C['governanca_ies'] = {
    "titulo": "Infraestrutura Institucional da IES",
    "variantes": {
      "": [
        {
          "nome": "ies",
          "label": "IES da rede",
          "secao": "Identificação",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "span": 3,
          "colSpan": 6,
          "dica": "Instituição participante da rede"
        },
        {
          "nome": "ano",
          "label": "Ano de referência",
          "tipo": "numero",
          "min": 2025,
          "max": 2031,
          "step": 1,
          "obrigatorio": true,
          "frente": true,
          "span": 3,
          "colSpan": 6,
          "dica": "Até 2025 entra no diagnóstico; de 2026 em diante, no acompanhamento."
        },
        {
          "nome": "unidade_ri",
          "label": "Unidade de RI no organograma da IES",
          "secao": "Estrutura organizacional e recursos",
          "tipo": "select",
          "opcoes": [
            {
              "valor": "sim",
              "label": "Sim"
            },
            {
              "valor": "em_inclusao",
              "label": "Em inclusão"
            },
            {
              "valor": "nao",
              "label": "Não"
            }
          ],
          "obrigatorio": true,
          "frente": true,
          "span": 3,
          "colSpan": 6
        },
        {
          "nome": "centro_linguistico",
          "label": "Centro de capacitação linguística",
          "tipo": "select",
          "opcoes": [
            {
              "valor": "sim",
              "label": "Próprio"
            },
            {
              "valor": "parceria_externa",
              "label": "Parceria externa"
            },
            {
              "valor": "nao",
              "label": "Não"
            }
          ],
          "obrigatorio": true,
          "frente": true,
          "span": 3,
          "colSpan": 6
        },
        {
          "nome": "sem_recursos",
          "label": "A instituição não possui recursos e infraestrutura disponíveis para internacionalização",
          "tipo": "checkbox",
          "frente": true,
          "largo": true,
          "span": 6,
          "colSpan": 12
        },
        {
          "nome": "recursos",
          "label": "Recursos e infraestrutura disponíveis",
          "tipo": "checklist",
          "itens": [
            {
              "valor": "escritorio_ri",
              "label": "Escritório de Internacionalização"
            },
            {
              "valor": "laboratorio_linguas",
              "label": "Laboratório de línguas"
            },
            {
              "valor": "centro_apoio",
              "label": "Centro de apoio a estrangeiros"
            },
            {
              "valor": "coil",
              "label": "Collaborative Online International Learning (COIL)"
            },
            {
              "valor": "plataformas",
              "label": "Plataformas e ferramentas para intercâmbio"
            },
            {
              "valor": "repositorios",
              "label": "Repositórios e acesso a base de dados internacionais"
            },
            {
              "valor": "prog_mobilidade",
              "label": "Programas de mobilidade internacional ofertados pela IES/IP"
            },
            {
              "valor": "delegacoes",
              "label": "Programas de apoio a delegações internacionais"
            },
            {
              "valor": "imersao",
              "label": "Atividades de imersão cultural"
            },
            {
              "valor": "boas_vindas",
              "label": "Materiais de boas-vindas e instrucionais para estrangeiros"
            }
          ],
          "frente": true,
          "largo": true,
          "span": 6,
          "colSpan": 12,
          "dica": "Marque os recursos e infraestruturas disponíveis na instituição neste ano."
        },
        {
          "nome": "unidade_ri_arquivo_id",
          "label": "PDF do organograma ou ato de criação da unidade",
          "secao": "Documentação comprobatória e perfil de PPGs",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "dicaArquivo": "PDF, até 10 MB",
          "frente": true,
          "span": 2,
          "colSpan": 4
        },
        {
          "nome": "centro_linguistico_arquivo_id",
          "label": "PDF do ato de criação / termo do centro linguístico",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "dicaArquivo": "PDF, até 10 MB",
          "frente": true,
          "span": 2,
          "colSpan": 4
        },
        {
          "nome": "recursos_arquivo_id",
          "label": "PDF comprobatório dos recursos / regulamento",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "dicaArquivo": "PDF, até 10 MB",
          "frente": true,
          "span": 2,
          "colSpan": 4
        },
        {
          "nome": "recursos_descricao",
          "label": "Descrição dos recursos e infraestrutura",
          "tipo": "area",
          "frente": true,
          "largo": true,
          "span": 6,
          "colSpan": 12,
          "dica": "Descreva os recursos e infraestruturas marcados."
        },
        {
          "nome": "ppgs_nota_3",
          "label": "Quantidade de PPGs nota 3",
          "tipo": "numero",
          "min": 0,
          "step": 1,
          "placeholder": "0",
          "frente": true,
          "span": 2,
          "colSpan": 4
        },
        {
          "nome": "ppgs_nota_4",
          "label": "Quantidade de PPGs nota 4",
          "tipo": "numero",
          "min": 0,
          "step": 1,
          "placeholder": "0",
          "frente": true,
          "span": 2,
          "colSpan": 4
        },
        {
          "nome": "ppgs_nota_5",
          "label": "Quantidade de PPGs nota 5",
          "tipo": "numero",
          "min": 0,
          "step": 1,
          "placeholder": "0",
          "frente": true,
          "span": 2,
          "colSpan": 4
        },
        {
          "nome": "ppgs_nota_6",
          "label": "Quantidade de PPGs nota 6",
          "tipo": "numero",
          "min": 0,
          "step": 1,
          "placeholder": "0",
          "frente": true,
          "span": 2,
          "colSpan": 4
        },
        {
          "nome": "ppgs_nota_7",
          "label": "Quantidade de PPGs nota 7",
          "tipo": "numero",
          "min": 0,
          "step": 1,
          "placeholder": "0",
          "frente": true,
          "span": 2,
          "colSpan": 4
        },
        {
          "nome": "observacoes",
          "label": "Observações",
          "tipo": "area",
          "frente": true,
          "largo": true,
          "span": 6,
          "colSpan": 12
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
