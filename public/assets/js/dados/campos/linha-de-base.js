// linha de base normalizada (coleção: dimensao_baseline_item)
(function (C) {
  C['dimensao_baseline_item'] = {
    "titulo": "item de linha de base (2017–2024)",
    "variantes": {
      "": [
        {
          "nome": "ies",
          "label": "IES da Rede",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "dica": "Sigla oficial da IES participante"
        },
        {
          "nome": "dimensao",
          "label": "Dimensão (1 a 7)",
          "tipo": "select",
          "obrigatorio": true,
          "frente": true,
          "opcoes": [
            {
              "valor": "1",
              "label": "1 — Governança e Infraestrutura"
            },
            {
              "valor": "2",
              "label": "2 — Cooperação Acadêmica"
            },
            {
              "valor": "3",
              "label": "3 — Currículo Internacional"
            },
            {
              "valor": "4",
              "label": "4 — Casa / Integração"
            },
            {
              "valor": "5",
              "label": "5 — Mobilidade IN/OUT"
            },
            {
              "valor": "6",
              "label": "6 — Produção Intelectual"
            },
            {
              "valor": "7",
              "label": "7 — Impacto na Sociedade"
            }
          ]
        },
        {
          "nome": "subdimensao_codigo",
          "label": "Código da Subdimensão",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "dica": "Identificador da subdimensão/indicador do diagnóstico 2017–2024 (Anexo II 2.3)."
        },
        {
          "nome": "ano_referencia",
          "label": "Ano de Referência (2017–2024)",
          "tipo": "numero",
          "min": 2017,
          "max": 2024,
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "valor",
          "label": "Valor Apurado",
          "tipo": "numero",
          "step": 0.01,
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "unidade",
          "label": "Unidade",
          "tipo": "texto",
          "placeholder": "Ex.: %, qtd, índice"
        },
        {
          "nome": "fonte",
          "label": "Fonte de Apuração",
          "tipo": "select",
          "opcoes": [
            "manual",
            "sucupira",
            "plataforma_sucupira",
            "ies",
            "outro"
          ],
          "frente": true
        },
        {
          "nome": "arquivo_id",
          "label": "Documento Comprobatório (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf"
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
