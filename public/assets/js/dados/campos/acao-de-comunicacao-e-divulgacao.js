// Ação de Comunicação e Divulgação (coleção: comunicacao)
(function (C) {
  C['comunicacao'] = {
    "titulo": "Ação de Comunicação e Divulgação",
    "variantes": {
      "": [
        {
          "nome": "titulo_acao",
          "label": "Título",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "placeholder": "Ex: Lançamento do edital de mobilidade internacional da Rede GAIA"
        },
        {
          "nome": "tipo_midia",
          "label": "Tipo",
          "tipo": "select",
          "opcoes": [
            {
              "valor": "SITE_INSTITUCIONAL",
              "label": "Site institucional"
            },
            {
              "valor": "REDE_SOCIAL",
              "label": "Rede social"
            },
            {
              "valor": "IMPRENSA",
              "label": "Imprensa"
            },
            {
              "valor": "EVENTO",
              "label": "Evento"
            },
            {
              "valor": "OUTRO",
              "label": "Outro"
            }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6
        },
        {
          "nome": "canal",
          "label": "Canal",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Ex: Portal UFG, Instagram, boletim"
        },
        {
          "nome": "instituicao_id",
          "label": "Instituição",
          "tipo": "select",
          "opcoes": [],
          "lista": "ies",
          "frente": true,
          "colSpan": 6,
          "placeholder": "Toda a rede"
        },
        {
          "nome": "data_publicacao",
          "label": "Data de publicação",
          "tipo": "data",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6
        },
        {
          "nome": "tema_id",
          "label": "Tema",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Todos os temas"
        },
        {
          "nome": "idioma",
          "label": "Idioma",
          "tipo": "select",
          "opcoes": [
            {
              "valor": "PORTUGUES",
              "label": "Português"
            },
            {
              "valor": "INGLES",
              "label": "Inglês"
            },
            {
              "valor": "ESPANHOL",
              "label": "Espanhol"
            },
            {
              "valor": "OUTRO",
              "label": "Outro"
            }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6
        },
        {
          "nome": "cita_capes",
          "label": "Cita a CAPES",
          "tipo": "booleano",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6
        },
        {
          "nome": "url_comprovacao",
          "label": "Link da publicação",
          "tipo": "url",
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "placeholder": "https://..."
        },
        {
          "nome": "arquivo_id",
          "label": "PDF da publicação",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true,
          "colSpan": 12
        },
        {
          "nome": "autor",
          "label": "Autor ou setor",
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "placeholder": "Ex: Ascom UFG"
        },
        {
          "nome": "resumo",
          "label": "Resumo",
          "tipo": "area",
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "rows": 3,
          "placeholder": "Do que trata a publicação, em duas ou três linhas."
        },
        {
          "nome": "destaque",
          "label": "Destacar no portal da rede",
          "tipo": "checkbox",
          "frente": true,
          "colSpan": 12
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
