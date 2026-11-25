// Plano Estratégico de Internacionalização (PEI / PDI) (coleção: plano_acao_pei)
(function (C) {
  C['plano_acao_pei'] = {
    "titulo": "Plano Estratégico de Internacionalização (PEI / PDI)",
    "variantes": {
      "": [
        {
          "nome": "ies",
          "label": "IES da rede",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "dica": "Instituição de Ensino Superior da rede"
        },
        {
          "nome": "status",
          "label": "Status de aprovação",
          "tipo": "select",
          "opcoes": [
            {
              "valor": "Publicado e integrado ao PDI",
              "label": "Publicado e integrado ao PDI"
            },
            {
              "valor": "Publicado (aguardando integração ao PDI)",
              "label": "Publicado (aguardando integração ao PDI)"
            },
            {
              "valor": "Em elaboração",
              "label": "Em elaboração",
              "oculto": true
            },
            {
              "valor": "Não possui",
              "label": "Não possui"
            }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 6,
          "dica": "Estágio formal de publicação e integração do plano ao PDI conforme Edital CAPES-Global.Edu."
        },
        {
          "nome": "ato_normativo",
          "label": "Ato normativo / Resolução de aprovação",
          "tipo": "texto",
          "placeholder": "Ex: Resolução CONSUNI nº 14/2025 ou Portaria Reitoria nº 203",
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "obrigatorioQuando": {
            "campo": "status",
            "valores": [
              "Publicado e integrado ao PDI",
              "Publicado (aguardando integração ao PDI)"
            ]
          },
          "dica": "Número e ano da resolução, portaria ou ato normativo que formalizou a aprovação (obrigatório quando publicado)."
        },
        {
          "nome": "data_envio",
          "label": "Data de aprovação / publicação",
          "tipo": "data",
          "frente": true,
          "colSpan": 6,
          "obrigatorioQuando": {
            "campo": "status",
            "valores": [
              "Publicado e integrado ao PDI",
              "Publicado (aguardando integração ao PDI)"
            ]
          },
          "dica": "Data de aprovação ou publicação oficial do plano (DD/MM/AAAA)."
        },
        {
          "nome": "ano_inicio",
          "label": "Ano de início da vigência",
          "tipo": "select",
          "opcoes": [
            {
              "valor": "2020",
              "label": "2020"
            },
            {
              "valor": "2021",
              "label": "2021"
            },
            {
              "valor": "2022",
              "label": "2022"
            },
            {
              "valor": "2023",
              "label": "2023"
            },
            {
              "valor": "2024",
              "label": "2024"
            },
            {
              "valor": "2025",
              "label": "2025"
            },
            {
              "valor": "2026",
              "label": "2026"
            },
            {
              "valor": "2027",
              "label": "2027"
            },
            {
              "valor": "2028",
              "label": "2028"
            },
            {
              "valor": "2029",
              "label": "2029"
            },
            {
              "valor": "2030",
              "label": "2030"
            }
          ],
          "frente": true,
          "colSpan": 3,
          "obrigatorioQuando": {
            "campo": "status",
            "valores": [
              "Publicado e integrado ao PDI",
              "Publicado (aguardando integração ao PDI)"
            ]
          }
        },
        {
          "nome": "ano_fim",
          "label": "Ano de término da vigência",
          "tipo": "select",
          "opcoes": [
            {
              "valor": "2022",
              "label": "2022"
            },
            {
              "valor": "2023",
              "label": "2023"
            },
            {
              "valor": "2024",
              "label": "2024"
            },
            {
              "valor": "2025",
              "label": "2025"
            },
            {
              "valor": "2026",
              "label": "2026"
            },
            {
              "valor": "2027",
              "label": "2027"
            },
            {
              "valor": "2028",
              "label": "2028"
            },
            {
              "valor": "2029",
              "label": "2029"
            },
            {
              "valor": "2030",
              "label": "2030"
            },
            {
              "valor": "2031",
              "label": "2031"
            },
            {
              "valor": "2032",
              "label": "2032"
            },
            {
              "valor": "2033",
              "label": "2033"
            },
            {
              "valor": "2034",
              "label": "2034"
            },
            {
              "valor": "2035",
              "label": "2035"
            }
          ],
          "frente": true,
          "colSpan": 3,
          "obrigatorioQuando": {
            "campo": "status",
            "valores": [
              "Publicado e integrado ao PDI",
              "Publicado (aguardando integração ao PDI)"
            ]
          }
        },
        {
          "nome": "arquivo_id",
          "label": "Arquivo do PEI / PDI (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "dicaArquivo": "PDF, até 10 MB",
          "frente": true,
          "colSpan": 6,
          "dica": "Arquivo PDF do PEI / PDI"
        },
        {
          "nome": "link_publico",
          "label": "Link público / Repositório institucional",
          "tipo": "url",
          "placeholder": "https://...",
          "frente": true,
          "colSpan": 6
        },
        {
          "nome": "eixos",
          "label": "Eixos contemplados no plano",
          "tipo": "checklist",
          "itens": [
            {
              "valor": "mobilidade",
              "label": "Mobilidade acadêmica"
            },
            {
              "valor": "redes_pesquisa",
              "label": "Redes de pesquisa e cooperação"
            },
            {
              "valor": "dupla_titulacao",
              "label": "Dupla titulação / Cotutela"
            },
            {
              "valor": "casa_idiomas",
              "label": "Internacionalização em casa e idiomas"
            },
            {
              "valor": "visitantes",
              "label": "Pesquisadores visitantes"
            },
            {
              "valor": "producao_conjunta",
              "label": "Produção científica conjunta"
            }
          ],
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "obrigatorioQuando": {
            "campo": "status",
            "valores": [
              "Publicado e integrado ao PDI",
              "Publicado (aguardando integração ao PDI)"
            ]
          },
          "dica": "Selecione as prioridades e eixos estratégicos contemplados no plano submetido à CAPES."
        },
        {
          "nome": "metas_resumo",
          "label": "Principais metas e indicadores de internacionalização",
          "tipo": "area",
          "placeholder": "Resumo das principais metas pactuadas no plano...",
          "frente": true,
          "largo": true,
          "colSpan": 12,
          "maxlength": 1000,
          "rows": 5
        },
        {
          "nome": "ano_referencia",
          "label": "Ano de Referência",
          "tipo": "numero",
          "min": 2020,
          "max": 2035,
          "colSpan": 4
        },
        {
          "nome": "pdi_inicio",
          "label": "PDI — Ano de Início",
          "tipo": "numero",
          "min": 2015,
          "max": 2035,
          "colSpan": 4
        },
        {
          "nome": "pdi_fim",
          "label": "PDI — Ano de Término",
          "tipo": "numero",
          "min": 2015,
          "max": 2040,
          "colSpan": 4
        },
        {
          "nome": "pdi_link",
          "label": "Link do PDI Institucional",
          "tipo": "url",
          "colSpan": 12,
          "placeholder": "https://..."
        },
        {
          "nome": "anuencia_responsavel_nome",
          "label": "Anuência Institucional — Nome do Responsável",
          "tipo": "texto",
          "secao": "ANUÊNCIA DA REITORIA / PRÓ-REITORIA",
          "colSpan": 6
        },
        {
          "nome": "anuencia_cargo",
          "label": "Cargo do Responsável pela Anuência",
          "tipo": "texto",
          "colSpan": 6
        },
        {
          "nome": "anuencia_data",
          "label": "Data da Anuência",
          "tipo": "data",
          "colSpan": 6
        },
        {
          "nome": "anuencia_arquivo_id",
          "label": "Termo de Anuência Assinado (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "colSpan": 6
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
