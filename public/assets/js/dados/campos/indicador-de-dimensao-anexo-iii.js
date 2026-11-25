// Indicador de Dimensão (Anexo III) (coleção: dimensoes)
(function (C) {
  C['dimensoes'] = {
    "titulo": "Indicador de Dimensão (Anexo III)",
    "variantes": {
      "": [
        {
          "nome": "dim",
          "label": "Dimensão CAPES (1 a 7)",
          "tipo": "select",
          "opcoes": [
            {
              "valor": 1,
              "label": "D1 — Governança e Gestão"
            },
            {
              "valor": 2,
              "label": "D2 — Cooperação Acadêmica"
            },
            {
              "valor": 3,
              "label": "D3 — Currículo e Formação"
            },
            {
              "valor": 4,
              "label": "D4 — Internacionalização em Casa"
            },
            {
              "valor": 5,
              "label": "D5 — Mobilidade Internacional"
            },
            {
              "valor": 6,
              "label": "D6 — Produção Intelectual"
            },
            {
              "valor": 7,
              "label": "D7 — Impacto na Sociedade"
            }
          ],
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "nome",
          "label": "Nome do Indicador",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "tipo",
          "label": "Tipo do Indicador",
          "tipo": "select",
          "opcoes": [
            "quantitativo",
            "qualitativo",
            "binario"
          ],
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "valor",
          "label": "Valor Apurado Atual",
          "tipo": "numero",
          "frente": true
        },
        {
          "nome": "meta",
          "label": "Meta Numérica",
          "tipo": "numero",
          "obrigatorioQuando": {
            "campo": "tipo",
            "valor": "quantitativo"
          },
          "frente": true,
          "dica": "Obrigatória para indicadores quantitativos (MET-003)."
        },
        {
          "nome": "unidade",
          "label": "Unidade de Medida",
          "tipo": "texto",
          "frente": true,
          "dica": "Ex.: '%', 'unidades', 'R$'."
        },
        {
          "nome": "label",
          "label": "Rótulo Curto",
          "tipo": "texto"
        },
        {
          "nome": "situacao_atual_qualitativa",
          "label": "Situação Atual (Qualitativa)",
          "tipo": "area",
          "largo": true
        },
        {
          "nome": "meta_intermediaria_texto",
          "label": "Meta Intermediária (Ano 2)",
          "tipo": "area",
          "largo": true
        },
        {
          "nome": "meta_final_texto",
          "label": "Meta Final (Ano 5)",
          "tipo": "area",
          "largo": true
        },
        {
          "nome": "ies",
          "label": "IES (opcional — vazio para rede)",
          "tipo": "select",
          "opcoes": [],
          "frente": true
        },
        {
          "nome": "ppg",
          "label": "Código do PPG (quando aplicável)",
          "tipo": "texto"
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": []
        },
        {
          "nome": "plano_acao_id",
          "label": "Plano de Ação (UUID)",
          "tipo": "texto"
        },
        {
          "nome": "periodo_referencia",
          "label": "Período de Referência",
          "tipo": "texto",
          "frente": true
        },
        {
          "nome": "marco_ano_avaliacao",
          "label": "Marco de Avaliação CAPES",
          "tipo": "select",
          "opcoes": [
            {
              "valor": "ano_1",
              "label": "Ano 1"
            },
            {
              "valor": "ano_2_intermediario",
              "label": "Ano 2 — Avaliação Intermediária"
            },
            {
              "valor": "ano_3",
              "label": "Ano 3"
            },
            {
              "valor": "ano_5_final",
              "label": "Ano 5 — Avaliação Final"
            }
          ]
        },
        {
          "nome": "fase_projeto",
          "label": "Fase do Projeto",
          "tipo": "select",
          "enum": "FaseProjetoEnum",
          "opcoes": [
            "DIAGNOSTICO_2017_2024",
            "EXECUCAO_VIGENCIA"
          ]
        },
        {
          "nome": "data_inicio",
          "label": "Data de Início",
          "tipo": "data"
        },
        {
          "nome": "proxima",
          "label": "Próxima Data de Apuração",
          "tipo": "data"
        },
        {
          "nome": "fonte_auto",
          "label": "Coletor Automático de Origem",
          "tipo": "texto"
        },
        {
          "nome": "observacao",
          "label": "Observações",
          "tipo": "area",
          "largo": true
        },
        {
          "nome": "arquivo_id",
          "label": "Comprovação Documental (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf"
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
