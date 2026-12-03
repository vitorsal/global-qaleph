// Chamada Interna de Mobilidade (coleção: editais_internos)
(function (C) {
  C['editais_internos'] = {
    "titulo": "Chamada Interna de Mobilidade",
    "variantes": {
      "": [
        {
          "nome": "numero",
          "label": "Número do Edital",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Ex.: Edital 01/2026-GAIA/UFG",
          "dica": "ex.: Edital 01/2026-GAIA/UFG"
        },
        {
          "nome": "titulo",
          "label": "Título da Chamada",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "dica": "Denominação da chamada ou seleção"
        },
        {
          "nome": "ies_emissora",
          "label": "IES Emissora",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "dica": "Instituição da Rede responsável"
        },
        {
          "nome": "tipo_fluxo",
          "label": "Sentido do Fluxo",
          "tipo": "select",
          "opcoes": [
            {
              "valor": "OUT",
              "label": "Saída (OUT)"
            },
            {
              "valor": "IN",
              "label": "Entrada (IN)"
            }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "dica": "Sentido da mobilidade fomentada"
        },
        {
          "nome": "publico_alvo",
          "label": "Modalidades contempladas (CAPES-Global)",
          "tipo": "checklist",
          "opcoes": [
            {
              "valor": "Doutorado Sanduíche",
              "label": "Doutorado Sanduíche"
            },
            {
              "valor": "Professor Visitante Júnior",
              "label": "Professor Visitante Júnior"
            },
            {
              "valor": "Professor Visitante Sênior",
              "label": "Professor Visitante Sênior"
            },
            {
              "valor": "Capacitação de Curta Duração",
              "label": "Capacitação de Curta Duração"
            },
            {
              "valor": "Professor Visitante no Brasil",
              "label": "Professor Visitante no Brasil"
            },
            {
              "valor": "Jovem Talento com Experiência no Exterior",
              "label": "Jovem Talento com Experiência no Exterior"
            },
            {
              "valor": "Pós-Doutorado com Experiência no Exterior",
              "label": "Pós-Doutorado com Experiência no Exterior"
            },
            {
              "valor": "Doutorado Sanduíche no Brasil",
              "label": "Doutorado Sanduíche no Brasil"
            }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "dica": "Modalidade do Programa CAPES-Global contemplada"
        },
        {
          "nome": "vagas",
          "label": "Cotas / Vagas",
          "tipo": "numero",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "dica": "Número de bolsas ofertadas"
        },
        {
          "nome": "data_publicacao",
          "label": "Publicação",
          "tipo": "data",
          "frente": true,
          "colSpan": 6
        },
        {
          "nome": "data_resultado",
          "label": "Resultado",
          "tipo": "data",
          "frente": true,
          "colSpan": 6
        },
        {
          "nome": "link",
          "label": "Link do Edital",
          "tipo": "url",
          "placeholder": "https://...",
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "dica": "URL do edital ou portal institucional"
        },
        {
          "nome": "criterios_merito",
          "label": "Critérios de Mérito",
          "tipo": "area",
          "obrigatorio": true,
          "largo": true,
          "frente": true,
          "colSpan": 12,
          "dica": "Critérios objetivos de avaliação de mérito acadêmico/científico (GC-003)."
        },
        {
          "nome": "criterios_inelegibilidade",
          "label": "Critérios de Inelegibilidade",
          "tipo": "area",
          "obrigatorio": true,
          "largo": true,
          "frente": true,
          "colSpan": 12,
          "dica": "Critérios objetivos de inelegibilidade previstos no Edital 13/2025."
        },
        {
          "nome": "prazo_recurso_dias",
          "label": "Prazo para Recurso (dias)",
          "tipo": "numero",
          "min": 0,
          "colSpan": 4
        },
        {
          "nome": "data_limite_recurso",
          "label": "Data Limite para Recurso",
          "tipo": "data",
          "colSpan": 4
        },
        {
          "nome": "qtd_recursos_interpostos",
          "label": "Qtd. de Recursos Interpostos",
          "tipo": "numero",
          "min": 0,
          "valorPadrao": 0,
          "colSpan": 4
        },
        {
          "nome": "data_resposta_recursos",
          "label": "Data de Resposta aos Recursos",
          "tipo": "data",
          "colSpan": 6
        },
        {
          "nome": "arquivo_decisao_recursos_id",
          "label": "Decisão dos Recursos (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "colSpan": 6
        },
        {
          "nome": "meios_divulgacao",
          "label": "Meios de Divulgação",
          "tipo": "lista",
          "colSpan": 12,
          "dica": "Separe por vírgula (ex.: Portal da IES, Diário Oficial, redes sociais)."
        },
        {
          "nome": "comissao_avaliacao",
          "label": "Comissão de Avaliação",
          "tipo": "linhas",
          "largo": true,
          "colSpan": 12,
          "rotuloMais": "Acrescentar avaliador",
          "dica": "Quem avalia a seleção. Pró-Reitor que coordena projeto concorrente não pode avaliar (Edital, item 17.6), nem quem coordena projeto com candidato nesta chamada.",
          "colunas": [
            {
              "nome": "nome",
              "label": "Nome",
              "tipo": "texto"
            },
            {
              "nome": "email",
              "label": "E-mail",
              "tipo": "texto"
            }
          ]
        },
        {
          "nome": "declaracao_lei_15124",
          "label": "Declaração de Conformidade — Lei nº 15.124/2025 (Vedação à Discriminação Parental)",
          "tipo": "booleano",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 12,
          "dica": "Confirma ausência de discriminação por gestação, parto, nascimento, adoção ou guarda judicial."
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
