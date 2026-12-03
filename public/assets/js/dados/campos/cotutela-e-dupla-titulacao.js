// cotutela e dupla titulação (coleção: cotutelas_dupla_titulacao)
(function (C) {
  C['cotutelas_dupla_titulacao'] = {
    "titulo": "cotutela e dupla titulação",
    "oculto": true,
    "variantes": {
      "": [
        {
          "nome": "ppg_id",
          "label": "Programa de Pós-Graduação (PPG)",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "placeholder": "Selecione o PPG…",
          "dica": "PPG cadastrado na Estrutura da Rede (tabela tema_ppg)"
        },
        {
          "nome": "tipo_titulacao",
          "label": "Tipo de Titulação",
          "tipo": "select",
          "opcoes": [
            "COTUTELA",
            "DUPLA_TITULACAO"
          ],
          "frente": true,
          "dica": "'COTUTELA' ou 'DUPLA_TITULACAO'",
          "enum": "TipoTitulacaoEnum"
        },
        {
          "nome": "ies_estrangeira",
          "label": "IES Estrangeira Parceira",
          "tipo": "texto",
          "frente": true,
          "dica": "Nome da universidade estrangeira"
        },
        {
          "nome": "qtd_alunos_beneficiados",
          "label": "Qtd. Alunos Beneficiados",
          "tipo": "numero",
          "frente": true,
          "dica": "Total de discentes beneficiados pelo programa conjunto"
        },
        {
          "nome": "ano_referencia",
          "label": "Ano de Referência",
          "tipo": "numero",
          "frente": true,
          "dica": "Ano (2017 a 2024 para linha de base, ou >= 2026 para execução)"
        },
        {
          "nome": "instituicao_id",
          "label": "IES da Rede",
          "tipo": "select",
          "opcoes": [],
          "lista": "ies",
          "placeholder": "Selecione a IES…",
          "frente": true,
          "dica": "Sigla da IES promotora"
        },
        {
          "nome": "descricao",
          "label": "Descrição",
          "tipo": "area",
          "largo": true,
          "dica": "Detalhes adicionais sobre o programa conjunto"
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
          "obrigatorio": false,
          "frente": true,
          "colSpan": 6
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
