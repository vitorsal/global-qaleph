// registro (coleção: curriculo_internacional)
(function (C) {
  C['curriculo_internacional'] = {
    "titulo": "registro",
    "variantes": {
      "curso": [
        {
          "nome": "instituicao_id",
          "label": "IES da Rede",
          "secao": "Identificação da Iniciativa / Curso",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Selecione a IES…"
        },
        {
          "nome": "ppg_id",
          "label": "Programa (PPG)",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Toda a IES (opcional)"
        },
        {
          "nome": "nome",
          "label": "Nome da iniciativa / curso",
          "obrigatorio": true,
          "frente": true,
          "span": 4,
          "colSpan": 8,
          "placeholder": "Nome completo da iniciativa ou curso"
        },
        {
          "nome": "tipo",
          "label": "Tipo",
          "tipo": "select",
          "obrigatorio": true,
          "opcoes": [
            {
              "valor": "PLE_PLA_ESTRANGEIROS",
              "label": "Português como Língua Estrangeira / Adicional (PLE/PLA)"
            },
            {
              "valor": "LINGUA_ESTRANGEIRA",
              "label": "Curso de Língua Estrangeira"
            },
            {
              "valor": "REFORMA_MATRIZ_CURRICULAR",
              "label": "Reforma de Matriz Curricular / Ementas Bilíngues"
            },
            {
              "valor": "COIL_MODULO_INTERNACIONAL",
              "label": "Módulo Internacional / COIL"
            },
            {
              "valor": "INTERCULTURALIDADE",
              "label": "Capacitação em Interculturalidade"
            },
            {
              "valor": "GESTAO_RI",
              "label": "Capacitação em Gestão de RI"
            }
          ],
          "frente": true,
          "colSpan": 6
        },
        {
          "nome": "data_inicio",
          "label": "Data de início",
          "tipo": "data",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "dica": "Data de início da iniciativa ou curso"
        },
        {
          "nome": "ano",
          "label": "Ano de Referência",
          "tipo": "numero",
          "min": 2000,
          "max": 2100,
          "frente": true,
          "colSpan": 2,
          "placeholder": "Ex.: 2026"
        },
        {
          "nome": "docentes",
          "label": "Docentes participantes",
          "secao": "Público Alcançado",
          "tipo": "numero",
          "min": 0,
          "frente": true,
          "colSpan": 4,
          "placeholder": "0"
        },
        {
          "nome": "discentes",
          "label": "Discentes participantes",
          "tipo": "numero",
          "min": 0,
          "frente": true,
          "colSpan": 4,
          "placeholder": "0"
        },
        {
          "nome": "tecnicos",
          "label": "Técnicos participantes",
          "tipo": "numero",
          "min": 0,
          "frente": true,
          "colSpan": 4,
          "placeholder": "0"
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
          "label": "Certificado / Programa (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6
        }
      ],
      "evento": [
        {
          "nome": "instituicao_id",
          "label": "IES da Rede",
          "secao": "Identificação do Evento",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "placeholder": "Selecione a IES…"
        },
        {
          "nome": "titulo",
          "label": "Título do evento / atividade",
          "obrigatorio": true,
          "frente": true,
          "span": 4,
          "colSpan": 8,
          "placeholder": "Nome ou título do evento"
        },
        {
          "nome": "tipo_evento",
          "label": "Tipo de Evento",
          "tipo": "select",
          "opcoes": [
            {
              "valor": "seminario",
              "label": "Seminário"
            },
            {
              "valor": "congresso",
              "label": "Congresso"
            },
            {
              "valor": "conferencia",
              "label": "Conferência"
            },
            {
              "valor": "reuniao_rede",
              "label": "Reunião da Rede"
            },
            {
              "valor": "aula_magna",
              "label": "Aula Magna"
            },
            {
              "valor": "coloquio",
              "label": "Colóquio"
            }
          ],
          "obrigatorio": true,
          "frente": true,
          "span": 3,
          "colSpan": 6
        },
        {
          "nome": "is_seminario_anual_rede",
          "label": "Seminário anual de intercâmbio da Rede (item 7.3)?",
          "tipo": "booleano",
          "frente": true,
          "colSpan": 6,
          "dica": "Marque se este evento é o seminário anual obrigatório de intercâmbio de melhores práticas da Rede."
        },
        {
          "nome": "data_realizacao",
          "label": "Data de realização",
          "tipo": "data",
          "obrigatorio": true,
          "frente": true,
          "span": 3,
          "colSpan": 6
        },
        {
          "nome": "publico_estimado",
          "label": "Público Total Estimado",
          "secao": "Público e Descrição",
          "tipo": "numero",
          "min": 0,
          "frente": true,
          "span": 3,
          "colSpan": 6,
          "placeholder": "0"
        },
        {
          "nome": "publico_internacional",
          "label": "Público Internacional",
          "tipo": "numero",
          "min": 0,
          "frente": true,
          "span": 3,
          "colSpan": 6,
          "placeholder": "0"
        },
        {
          "nome": "descricao",
          "label": "Descrição das atividades no campus",
          "tipo": "area",
          "largo": true,
          "obrigatorio": true,
          "span": 6,
          "colSpan": 12,
          "frente": true,
          "placeholder": "Descreva as atividades acadêmicas internacionais realizadas no campus (mínimo 5 caracteres)"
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
          "label": "Programação / Lista de Presença (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
