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
          "nome": "citacao_capes_texto",
          "label": "Número do processo / Texto da citação CAPES",
          "tipo": "area",
          "rows": 2,
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "visivelQuando": {
            "campo": "cita_capes",
            "valores": [true, "true", "sim", "1"]
          },
          "placeholder": "Ex: Processo nº 23038.000000/2025-00 — texto padrão Anexo VIII, Cláusula 2.3, X"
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
          "nome": "link_situacao",
          "label": "Status do Link",
          "tipo": "select",
          "frente": true,
          "colSpan": 6,
          "opcoes": [
            { "valor": "ativo", "label": "Ativo" },
            { "valor": "fora_do_ar", "label": "Fora do Ar" },
            { "valor": "nao_verificado", "label": "Não verificado" }
          ],
          "visivelQuando": {
            "campo": "url_comprovacao",
            "naoVazio": true
          },
          "dica": "Marcação manual prevalece por 7 dias sobre a verificação automática (Seção 5.3)."
        },
        {
          "nome": "link_verificado_em",
          "label": "Última verificação do link",
          "tipo": "texto",
          "readonly": true,
          "colSpan": 6,
          "visivelQuando": {
            "campo": "url_comprovacao",
            "naoVazio": true
          }
        },
        {
          "nome": "link_status",
          "label": "Código HTTP da última verificação",
          "tipo": "numero",
          "readonly": true,
          "colSpan": 4,
          "visivelQuando": {
            "campo": "url_comprovacao",
            "naoVazio": true
          }
        },
        {
          "nome": "link_falhas_consecutivas",
          "label": "Falhas consecutivas",
          "tipo": "numero",
          "readonly": true,
          "colSpan": 4,
          "visivelQuando": {
            "campo": "url_comprovacao",
            "naoVazio": true
          }
        },
        {
          "nome": "link_origem_status",
          "label": "Origem do status",
          "tipo": "texto",
          "readonly": true,
          "colSpan": 4,
          "visivelQuando": {
            "campo": "url_comprovacao",
            "naoVazio": true
          }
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
