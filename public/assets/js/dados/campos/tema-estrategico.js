// tema estratégico (coleção: temas)
(function (C) {
  C['temas'] = {
    "titulo": "tema estratégico",
    "variantes": {
      "": [
        {
          "nome": "numero",
          "label": "Numero",
          "tipo": "numero",
          "frente": true,
          "dica": "número do tema; ordena os cards"
        },
        {
          "nome": "nome",
          "label": "Nome",
          "frente": true,
          "dica": "nome do tema — é a chave por onde orçamento, plano de ação, projeto e produção se ligam a ele, e não muda depois de criado"
        },
        {
          "nome": "coordenador",
          "label": "Coordenador",
          "frente": true,
          "dica": "vazio marca o tema como pendente"
        },
        {
          "nome": "coordenador_cpf",
          "label": "CPF do Coordenador",
          "tipo": "texto",
          "mascara": "cpf",
          "validacao": "cpf",
          "obrigatorio": true,
          "frente": true,
          "dica": "CPF do coordenador do tema (obrigatório pelo Anexo X)."
        },
        {
          "nome": "coordenador_regime_vinculo",
          "label": "Regime de Vínculo do Coordenador (Manual 7.1.1)",
          "tipo": "select",
          "enum": "RegimeVinculoTemaEnum",
          "enumLabels": {
            "efetivo_permanente": "Efetivo permanente (Manual 7.1.1)"
          },
          "opcoes": [
            "efetivo_permanente"
          ],
          "frente": true,
          "dica": "Coordenador de tema deve possuir vínculo efetivo permanente com a IES (Manual 7.1.1)."
        },
        {
          "nome": "coordenador_ppg",
          "label": "PPG de Vínculo do Coordenador",
          "tipo": "texto",
          "frente": true
        },
        {
          "nome": "indicado_por_reuniao_id",
          "label": "Indicação pelo Comitê Gestor (ID da Reunião)",
          "tipo": "texto",
          "dica": "UUID da reunião do CG que indicou o coordenador de tema (Anexo I def. 5)."
        },
        {
          "nome": "coordenador_data_titulacao",
          "label": "Data de Titulação do Doutorado (Coordenador)",
          "tipo": "data"
        },
        {
          "nome": "coordenador_declaracao_cadin",
          "label": "Declaração de Ausência de Restrição no CADIN (Anexo X)",
          "tipo": "booleano"
        },
        {
          "nome": "coordenador_adimplente_capes",
          "label": "Declaração de Adimplência CAPES (Anexo X)",
          "tipo": "booleano"
        },
        {
          "nome": "numero_auxpe",
          "label": "Número do AUXPE do Tema",
          "tipo": "texto"
        },
        {
          "nome": "ano_referencia",
          "label": "Ano de Referência",
          "tipo": "numero",
          "min": 2026,
          "max": 2030
        },
        {
          "nome": "ods",
          "label": "Ods",
          "tipo": "checklist",
          "numerico": true,
          "listaVertical": true,
          "filtroPlaceholder": "Filtrar ODS...",
          "itens": [],
          "frente": true,
          "largo": true,
          "dica": "ODS vinculados, 1..17"
        },
        {
          "nome": "politicas",
          "label": "Politicas",
          "tipo": "checklist",
          "listaVertical": true,
          "filtroPlaceholder": "Filtrar política nacional...",
          "itens": [],
          "frente": true,
          "largo": true,
          "dica": "Políticas públicas do Anexo IV (catálogo oficial)"
        },
        {
          "nome": "ies_participantes",
          "label": "IES participantes",
          "tipo": "lista",
          "dica": "siglas das IES que atuam neste tema — é o que demonstra a composição obrigatória (coordenadora e ao menos uma associada)"
        },
        {
          "nome": "grandes_areas",
          "label": "Grandes areas",
          "tipo": "lista",
          "dica": "Grandes Areas do Conhecimento da CAPES a que o tema estrategico adere."
        },
        {
          "nome": "justificativa",
          "label": "Justificativa",
          "tipo": "area",
          "largo": true,
          "dica": "Justificativa da escolha do tema considerando a composicao da Rede."
        },
        {
          "nome": "objetivos",
          "label": "Objetivos",
          "tipo": "area",
          "largo": true,
          "dica": "Objetivo do Tema Estrategico — o resultado proposto para o tema."
        },
        {
          "nome": "arquivo_id",
          "label": "Documento Comprobatório (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
