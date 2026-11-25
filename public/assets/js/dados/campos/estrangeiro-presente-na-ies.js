// Estrangeiro Presente na IES (coleção: presencas_internacionais)
(function (C) {
  C['presencas_internacionais'] = {
    "titulo": "Estrangeiro Presente na IES",
    "variantes": {
      "": [
        {
          "nome": "instituicao_id",
          "label": "IES da Rede",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Selecione a IES…",
          "dica": "Sigla da IES onde a pessoa estrangeira está atuando"
        },
        {
          "nome": "ppg_id",
          "label": "Programa de Pós-Graduação (PPG)",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": false,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Selecione o PPG (opcional)…",
          "dica": "PPG da Rede vinculado à atuação do estrangeiro (tabela tema_ppg)"
        },
        {
          "nome": "identificador",
          "label": "Identificador na IES",
          "tipo": "texto",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Matrícula, SIAPE ou passaporte",
          "dica": "Permite distinguir pessoas únicas sem expor dados sensíveis"
        },
        {
          "nome": "nome",
          "label": "Nome completo",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Nome completo do estrangeiro"
        },
        {
          "nome": "categoria",
          "label": "Categoria",
          "tipo": "select",
          "opcoes": [
            {
              "valor": "docente",
              "label": "Docente"
            },
            {
              "valor": "pesquisador",
              "label": "Pesquisador"
            },
            {
              "valor": "pos_graduando",
              "label": "Pós-Graduando"
            },
            {
              "valor": "tecnico",
              "label": "Técnico"
            }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "pais_origem",
          "label": "País de origem",
          "tipo": "select",
          "lista": "paises",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4,
          "placeholder": "Selecione o país…"
        },
        {
          "nome": "tipo_vinculo",
          "label": "Tipo de vínculo",
          "tipo": "select",
          "opcoes": [
            {
              "valor": "contratado",
              "label": "Contratado no Quadro"
            },
            {
              "valor": "pos_doc",
              "label": "Pós-Doutorado"
            },
            {
              "valor": "matriculado",
              "label": "Matriculado Regular"
            },
            {
              "valor": "cooperacao_sem_bolsa",
              "label": "Cooperação sem Bolsa"
            },
            {
              "valor": "visitante_convidado",
              "label": "Visitante Convidado"
            },
            {
              "valor": "mobilidade_formal",
              "label": "Mobilidade Formal (Dimensão 5)"
            },
            {
              "valor": "outro",
              "label": "Outro"
            }
          ],
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "is_mobilidade_formal",
          "label": "É mobilidade formal (Dimensão 5)?",
          "tipo": "booleano",
          "frente": true,
          "colSpan": 4,
          "dica": "Se Sim, será excluído da contagem da Internacionalização em Casa (Dimensão 4)"
        },
        {
          "nome": "data_inicio",
          "label": "Data de início",
          "tipo": "data",
          "obrigatorio": true,
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "data_fim",
          "label": "Data de término",
          "tipo": "data",
          "obrigatorio": false,
          "frente": true,
          "colSpan": 4,
          "dica": "Em branco se ainda estiver em andamento"
        },
        {
          "nome": "observacao",
          "label": "Observação",
          "tipo": "area",
          "largo": true,
          "colSpan": 12,
          "frente": true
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
          "label": "Comprovante / Termo (PDF)",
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
