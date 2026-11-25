// ativo de PI (coleção: propriedade_intelectual)
(function (C) {
  C['propriedade_intelectual'] = {
    "titulo": "ativo de PI",
    "variantes": {
      "": [
        {
          "nome": "tipo",
          "label": "Tipo",
          "tipo": "select",
          "opcoes": [
            "patente_invencao",
            "modelo_utilidade",
            "desenho_industrial",
            "programa_computador",
            "cultivar",
            "topografia",
            "marca"
          ],
          "frente": true
        },
        {
          "nome": "titulo",
          "label": "Titulo",
          "frente": true,
          "dica": "título do ativo"
        },
        {
          "nome": "numero_deposito",
          "label": "Numero deposito",
          "tipo": "texto",
          "frente": true,
          "dica": "número do depósito"
        },
        {
          "nome": "data_deposito",
          "label": "Data deposito",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "orgao",
          "label": "Orgao",
          "frente": true,
          "dica": "INPI, EPO, USPTO…"
        },
        {
          "nome": "pais",
          "label": "Pais",
          "frente": true,
          "dica": "país do depósito"
        },
        {
          "nome": "projeto_id",
          "label": "Projeto id",
          "frente": true,
          "dica": "id de projetos"
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            "depositado",
            "concedido",
            "licenciado",
            "comercializado"
          ],
          "frente": true
        },
        {
          "nome": "vantagens_auferidas",
          "label": "Vantagens auferidas",
          "tipo": "area",
          "largo": true,
          "dica": "retorno obtido"
        },
        {
          "nome": "data_comunicacao_capes",
          "label": "Data comunicacao capes",
          "tipo": "data",
          "dica": "'AAAA-MM-DD' — comunicação do depósito"
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da IES titular na Rede."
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
          "nome": "ano",
          "label": "Ano de Referência",
          "tipo": "numero",
          "min": 2017,
          "max": 2035,
          "frente": true,
          "colSpan": 3
        },
        {
          "nome": "valor_custo_deposito",
          "label": "Custo de Depósito (R$)",
          "tipo": "numero",
          "min": 0,
          "step": 0.01,
          "dica": "Item 29.3 I — custos de registro/depósito de PI."
        },
        {
          "nome": "valor_custo_manutencao",
          "label": "Custo de Manutenção (R$)",
          "tipo": "numero",
          "min": 0,
          "step": 0.01,
          "dica": "Item 29.3 I — custos de manutenção de PI."
        },
        {
          "nome": "fonte_custeio",
          "label": "Fonte de Custeio",
          "tipo": "texto",
          "dica": "Fonte de recurso que custeou o depósito/manutenção."
        },
        {
          "nome": "percentual_participacao_criadores",
          "label": "Participação dos Criadores (%)",
          "tipo": "numero",
          "min": 0,
          "max": 100,
          "step": 0.01,
          "dica": "Item 29.3 II — percentual de ganhos econômicos compartilhado com pesquisadores criadores."
        },
        {
          "nome": "norma_interna_referencia",
          "label": "Norma Interna de Referência",
          "tipo": "texto",
          "dica": "Resolução ou política de inovação da IES aplicável."
        },
        {
          "nome": "valor_ganho_economico",
          "label": "Ganho Econômico (R$)",
          "tipo": "numero",
          "min": 0,
          "step": 0.01
        },
        {
          "nome": "registrado_lattes",
          "label": "Registrado no Lattes?",
          "tipo": "booleano",
          "frente": true,
          "dica": "Item 29.3 IV/V — publicação obrigatória na Plataforma Lattes."
        },
        {
          "nome": "data_comunicacao_licenciamento",
          "label": "Data de Comunicação do Licenciamento",
          "tipo": "data",
          "dica": "Item 29.3 V — comunicação à CAPES em caso de licenciamento/comercialização."
        },
        {
          "nome": "possui_credito_capes",
          "label": "Possui Crédito / Apoio CAPES?",
          "tipo": "booleano",
          "frente": true,
          "dica": "Item 29.3 VI — referência obrigatória ao apoio da CAPES na divulgação da PI."
        },
        {
          "nome": "arquivo_id",
          "label": "Comprovante de Depósito / Registro (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
