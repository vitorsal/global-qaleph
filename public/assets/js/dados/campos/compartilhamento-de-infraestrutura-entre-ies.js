// compartilhamento de infraestrutura entre IES (coleção: compartilhamento_infraestrutura)
(function (C) {
  C['compartilhamento_infraestrutura'] = {
    "titulo": "compartilhamento de infraestrutura entre IES",
    "variantes": {
      "": [
        {
          "nome": "ies_cedente_id",
          "label": "IES Cedente",
          "tipo": "select",
          "lista": "ies",
          "frente": true,
          "obrigatorio": true
        },
        {
          "nome": "ies_beneficiaria_id",
          "label": "IES Beneficiária",
          "tipo": "select",
          "lista": "ies",
          "frente": true,
          "obrigatorio": true
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "lista": "temas",
          "frente": true
        },
        {
          "nome": "tipo_infraestrutura",
          "label": "Tipo de Infraestrutura",
          "tipo": "select",
          "frente": true,
          "obrigatorio": true,
          "opcoes": [
            {
              "valor": "laboratorio_pesquisa",
              "label": "Laboratório de Pesquisa"
            },
            {
              "valor": "escritorio_ri",
              "label": "Escritório de Relações Internacionais (RI)"
            },
            {
              "valor": "centro_idiomas",
              "label": "Centro de Idiomas"
            },
            {
              "valor": "plataforma_coil",
              "label": "Plataforma COIL / Ambiente Virtual"
            },
            {
              "valor": "repositorio_dados",
              "label": "Repositório de Dados / Biblioteca"
            },
            {
              "valor": "acolhimento_estrangeiros",
              "label": "Estrutura de Acolhimento"
            }
          ]
        },
        {
          "nome": "qtd_beneficiarios",
          "label": "Qtd. Beneficiários",
          "tipo": "numero",
          "frente": true
        },
        {
          "nome": "ano",
          "label": "Ano de Referência",
          "tipo": "numero",
          "frente": true
        },
        {
          "nome": "descricao_uso",
          "label": "Descrição do Uso Compartilhado",
          "tipo": "area",
          "frente": true
        },
        {
          "nome": "evidencia_arquivo_id",
          "label": "Documento / Evidência (PDF)",
          "tipo": "arquivo",
          "frente": true
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
