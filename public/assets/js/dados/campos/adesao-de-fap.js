// adesão de FAP (coleção: faps)
(function (C) {
  C['faps'] = {
    "titulo": "adesão de FAP",
    "variantes": {
      "": [
        {
          "nome": "fap",
          "label": "Fap",
          "frente": true,
          "dica": "sigla da fundação (FAPEG, FAPESP…)"
        },
        {
          "nome": "ies_beneficiaria",
          "label": "IES Beneficiária",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "dica": "Sigla da IES da Rede beneficiada pelo aporte da FAP"
        },
        {
          "nome": "itens_fomentados",
          "label": "Itens fomentados (Item 15.1)",
          "tipo": "checklist",
          "opcoes": [
            "MOBILIDADE_NACIONAL",
            "SEMINARIOS_INTERNOS_REDE",
            "BOLSAS_APOIO_ADMINISTRATIVO",
            "OUTROS"
          ],
          "enum": "ItemFomentoFapEnum",
          "frente": true,
          "largo": true,
          "dica": "Itens elegíveis fomentados pela FAP (decide elegibilidade de missão nacional)."
        },
        {
          "nome": "valor_estimado",
          "label": "Valor estimado",
          "tipo": "moeda",
          "frente": true,
          "dica": "em reais"
        },
        {
          "nome": "valor_repassado",
          "label": "Valor repassado",
          "tipo": "moeda",
          "frente": true,
          "dica": "em reais"
        },
        {
          "nome": "valor_executado",
          "label": "Valor executado",
          "tipo": "moeda",
          "frente": true,
          "dica": "em reais"
        },
        {
          "nome": "exercicio",
          "label": "Exercicio",
          "tipo": "numero",
          "min": 2026,
          "max": 2030,
          "obrigatorio": true,
          "frente": true,
          "dica": "ano"
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            "negociacao",
            "vigente",
            "encerrado"
          ],
          "frente": true
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico (Opcional)",
          "tipo": "select",
          "opcoes": [],
          "frente": true
        },
        {
          "nome": "numero_act",
          "label": "Número do Acordo de Cooperação Técnica (ACT)",
          "tipo": "texto",
          "frente": true,
          "dica": "Número oficial do ACT firmado com a FAP."
        },
        {
          "nome": "data_assinatura_act",
          "label": "Data de Assinatura do ACT",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "vigencia_act_inicio",
          "label": "Início da Vigência do ACT",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "vigencia_act_fim",
          "label": "Fim da Vigência do ACT",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "arquivo_act_id",
          "label": "Termo do ACT Assinado (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true
        },
        {
          "nome": "arquivo_plano_trabalho_id",
          "label": "Plano de Trabalho da FAP (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true
        },
        {
          "nome": "arquivo_id",
          "label": "Carta de Anuência / Termo FAP (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
