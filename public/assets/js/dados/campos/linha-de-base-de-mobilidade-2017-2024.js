// Linha de Base de Mobilidade (2017–2024) (coleção: diagnostico_mobilidade)
(function (C) {
  C['diagnostico_mobilidade'] = {
    "titulo": "Linha de Base de Mobilidade (2017–2024)",
    "variantes": {
      "": [
        {
          "nome": "instituicao_id",
          "label": "Instituição (IES)",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "dica": "Sigla da IES participante da Rede"
        },
        {
          "nome": "continente",
          "label": "Continente",
          "tipo": "select",
          "opcoes": [
            "AFRICA",
            "AMERICA_NORTE",
            "AMERICA_LATINA_CARIBE",
            "ASIA",
            "EUROPA",
            "OCEANIA"
          ],
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "dica": "Continente ou região geográfica",
          "enum": "RegiaoGeograficaEnum"
        },
        {
          "nome": "tipo_fluxo",
          "label": "Sentido do Fluxo",
          "tipo": "select",
          "opcoes": [
            {
              "valor": "IN",
              "label": "IN — Entrada (estrangeiro no Brasil)"
            },
            {
              "valor": "OUT",
              "label": "OUT — Saída (brasileiro ao exterior)"
            }
          ],
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "dica": "'IN' (entrada no Brasil) | 'OUT' (saída ao exterior)"
        },
        {
          "nome": "modalidade",
          "label": "Modalidade",
          "obrigatorio": true,
          "frente": true,
          "span": 3,
          "colSpan": 6,
          "placeholder": "Ex.: Doutorado Sanduíche, Professor Visitante, Capacitação Curta",
          "dica": "ex.: Doutorado Sanduíche, Professor Visitante, Capacitação Curta"
        },
        {
          "nome": "qtd_bolsas",
          "label": "Quantidade de Bolsas",
          "tipo": "numero",
          "min": 0,
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 3,
          "dica": "Total de bolsas no período 2017-2024 (contagem agregada)"
        },
        {
          "nome": "ano_referencia",
          "label": "Ano de Referência",
          "tipo": "numero",
          "min": 2017,
          "max": 2024,
          "frente": true,
          "span": 1,
          "colSpan": 3,
          "placeholder": "Ex.: 2024",
          "dica": "Ano letivo de referência da linha de base (2017 a 2024)"
        },
        {
          "nome": "categoria_beneficiario",
          "label": "Categoria do Beneficiário",
          "tipo": "select",
          "opcoes": [
            "pos_graduando",
            "docente",
            "pesquisador",
            "gestor",
            "tecnico"
          ],
          "enum": "CategoriaBeneficiarioEnum",
          "frente": true,
          "colSpan": 4,
          "dica": "Categoria do beneficiário na mobilidade (inclui gestor)."
        },
        {
          "nome": "formato",
          "label": "Formato da Mobilidade",
          "tipo": "select",
          "opcoes": [
            "presencial",
            "virtual",
            "hibrido"
          ],
          "enum": "FormatoMobilidadeEnum",
          "valorPadrao": "presencial",
          "frente": true,
          "colSpan": 4,
          "dica": "Formato de realização: presencial, virtual ou híbrido (Anexo III Dimensão 5)."
        },
        {
          "nome": "com_acordo",
          "label": "Vinculada a Acordo Formal?",
          "tipo": "booleano",
          "frente": true,
          "colSpan": 4,
          "dica": "Indica se a mobilidade está vinculada a acordo de cooperação vigente."
        },
        {
          "nome": "agencia_fomento",
          "label": "Agência de Fomento",
          "tipo": "select",
          "opcoes": [
            "capes",
            "fap",
            "outras_agencias",
            "recursos_proprios"
          ],
          "colSpan": 4,
          "dica": "Agência financiadora principal da mobilidade."
        },
        {
          "nome": "mantenedora",
          "label": "Mantenedora da IES",
          "tipo": "texto",
          "colSpan": 4,
          "dica": "Entidade mantenedora da instituição, quando aplicável."
        },
        {
          "nome": "is_brics",
          "label": "País BRICS?",
          "tipo": "booleano",
          "readonly": true,
          "frente": true,
          "colSpan": 4,
          "dica": "Classificação transversal BRICS (derivada automaticamente no servidor)."
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6,
          "placeholder": "Selecione o tema estratégico…"
        },
        {
          "nome": "arquivo_id",
          "label": "Documento Comprobatório (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "colSpan": 6,
          "dica": "Relatório institucional ou comprovante da linha de base."
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
