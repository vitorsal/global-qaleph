// cota de bolsa (coleção: bolsas_cotas)
(function (C) {
  C['bolsas_cotas'] = {
    "titulo": "cota de bolsa",
    "variantes": {
      "": [
        {
          "nome": "ano",
          "label": "Ano",
          "tipo": "numero",
          "min": 2026,
          "max": 2031,
          "obrigatorio": true,
          "frente": true,
          "dica": "exercício financeiro (ano), o mesmo de orcamento.exercicio"
        },
        {
          "nome": "modalidade",
          "label": "Modalidade",
          "tipo": "select",
          "obrigatorio": true,
          "enum": "ModalidadeBolsaEnum",
          "opcoes": [
            {
              "valor": "DOUTORADO_SANDUICHE_EXTERIOR",
              "label": "Doutorado Sanduíche no Exterior"
            },
            {
              "valor": "PROFESSOR_VISITANTE_JUNIOR",
              "label": "Professor Visitante Júnior (Exterior)"
            },
            {
              "valor": "PROFESSOR_VISITANTE_SENIOR",
              "label": "Professor Visitante Sênior (Exterior)"
            },
            {
              "valor": "CAPACITACAO_CURTA_DURACAO",
              "label": "Capacitação de Curta Duração (Exterior)"
            },
            {
              "valor": "POS_DOUTORADO_BRASIL",
              "label": "Pós-Doutorado no Brasil"
            },
            {
              "valor": "DOUTORADO_SANDUICHE_BRASIL",
              "label": "Doutorado Sanduíche no Brasil"
            },
            {
              "valor": "PROFESSOR_VISITANTE_BRASIL",
              "label": "Professor Visitante no Brasil"
            },
            {
              "valor": "JOVEM_TALENTO_BRASIL",
              "label": "Jovem Talento no Brasil"
            }
          ],
          "frente": true,
          "dica": "modalidade oficial da bolsa"
        },
        {
          "nome": "destino",
          "label": "Destino",
          "tipo": "select",
          "opcoes": [
            "exterior",
            "brasil"
          ],
          "frente": true,
          "dica": "exterior (Anexo VI) | brasil (Anexo VII)"
        },
        {
          "nome": "duracao_meses",
          "label": "Duração (meses)",
          "tipo": "numero",
          "step": 0.5,
          "visivelQuando": {
            "campo": "modalidade",
            "valores": [
              "DOUTORADO_SANDUICHE_EXTERIOR",
              "PROFESSOR_VISITANTE_SENIOR",
              "PROFESSOR_VISITANTE_JUNIOR",
              "PROFESSOR_VISITANTE_BRASIL",
              "JOVEM_TALENTO_BRASIL",
              "POS_DOUTORADO_BRASIL",
              "DOUTORADO_SANDUICHE_BRASIL"
            ]
          },
          "obrigatorioQuando": {
            "campo": "modalidade",
            "valores": [
              "DOUTORADO_SANDUICHE_EXTERIOR",
              "PROFESSOR_VISITANTE_SENIOR",
              "PROFESSOR_VISITANTE_JUNIOR",
              "PROFESSOR_VISITANTE_BRASIL",
              "JOVEM_TALENTO_BRASIL",
              "POS_DOUTORADO_BRASIL",
              "DOUTORADO_SANDUICHE_BRASIL"
            ]
          },
          "limitesPorModalidade": {
            "DOUTORADO_SANDUICHE_EXTERIOR": {
              "min": 4,
              "max": 9
            },
            "PROFESSOR_VISITANTE_SENIOR": {
              "min": 2,
              "max": 10
            },
            "PROFESSOR_VISITANTE_JUNIOR": {
              "min": 2,
              "max": 10
            },
            "PROFESSOR_VISITANTE_BRASIL": {
              "min": 0.5,
              "max": 12
            },
            "JOVEM_TALENTO_BRASIL": {
              "min": 6,
              "max": 12
            },
            "POS_DOUTORADO_BRASIL": {
              "min": 6,
              "max": 12
            },
            "DOUTORADO_SANDUICHE_BRASIL": {
              "min": 6,
              "max": 10
            }
          },
          "frente": true,
          "dica": "Vigência prevista em meses (passo 0,5)."
        },
        {
          "nome": "duracao_dias",
          "label": "Duração (dias)",
          "tipo": "numero",
          "min": 15,
          "max": 90,
          "step": 1,
          "visivelQuando": {
            "campo": "modalidade",
            "valor": "CAPACITACAO_CURTA_DURACAO"
          },
          "obrigatorioQuando": {
            "campo": "modalidade",
            "valor": "CAPACITACAO_CURTA_DURACAO"
          },
          "frente": true,
          "dica": "Obrigatório para Capacitação de Curta Duração: 15 a 90 dias corridos."
        },
        {
          "nome": "quantidade",
          "label": "Quantidade",
          "tipo": "numero",
          "frente": true,
          "dica": "número de bolsas da cota"
        },
        {
          "nome": "valor_unitario",
          "label": "Valor unitario",
          "tipo": "moeda",
          "frente": true,
          "dica": "valor por bolsa"
        },
        {
          "nome": "valor_total",
          "label": "Valor total",
          "tipo": "moeda",
          "frente": true,
          "dica": "valor da cota"
        },
        {
          "nome": "valor_original_aprovado",
          "label": "Valor original aprovado",
          "tipo": "moeda",
          "dica": "valor congelado na aprovação — base do teto de 30% de remanejamento"
        },
        {
          "nome": "alocacao_instancia",
          "label": "Instância de Alocação",
          "tipo": "select",
          "obrigatorio": true,
          "opcoes": [
            {
              "valor": "comite_gestor",
              "label": "Comitê Gestor"
            },
            {
              "valor": "tema",
              "label": "Tema Estratégico"
            },
            {
              "valor": "projeto",
              "label": "Projeto de Cooperação"
            }
          ],
          "frente": true
        },
        {
          "nome": "ies",
          "label": "IES (Opcional)",
          "tipo": "select",
          "opcoes": [],
          "visivelQuando": {
            "campo": "alocacao_instancia",
            "valor": "comite_gestor"
          },
          "frente": true,
          "dica": "Sigla da IES (opcional para cota do Comitê Gestor)."
        },
        {
          "nome": "tema",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "visivelQuando": {
            "campo": "alocacao_instancia",
            "valores": [
              "tema",
              "projeto"
            ]
          },
          "obrigatorioQuando": {
            "campo": "alocacao_instancia",
            "valores": [
              "tema",
              "projeto"
            ]
          },
          "frente": true,
          "dica": "Tema estratégico da cota — casa com temas.nome."
        },
        {
          "nome": "projeto_id",
          "label": "Projeto de Cooperação (ID)",
          "tipo": "texto",
          "visivelQuando": {
            "campo": "alocacao_instancia",
            "valor": "projeto"
          },
          "obrigatorioQuando": {
            "campo": "alocacao_instancia",
            "valor": "projeto"
          },
          "frente": true,
          "dica": "ID do projeto de cooperação da cota."
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
