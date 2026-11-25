// repasse (coleção: repasses)
(function (C) {
  C['repasses'] = {
    "titulo": "repasse",
    "variantes": {
      "": [
        {
          "nome": "numero_auxpe",
          "label": "Numero auxpe",
          "frente": true,
          "dica": "Numero de identificacao do Auxilio (AUXPE)."
        },
        {
          "nome": "numero_processo",
          "label": "Numero processo",
          "frente": true,
          "dica": "Numero do processo SEI no formato 99999.999999/9999-99."
        },
        {
          "nome": "situacao",
          "label": "Situacao",
          "tipo": "select",
          "opcoes": [
            "em_preenchimento",
            "em_analise",
            "em_diligencia",
            "inadimplente",
            "aprovado",
            "aprovado_com_ressalva",
            "concluido",
            "cobranca_administrativa",
            "em_cadastramento",
            "em_execucao",
            "rco_em_analise",
            "arquivado"
          ],
          "frente": true,
          "dica": "Estagio do processo no SIPREC/SIMEC: 'em_preenchimento' | 'em_analise' | 'em_diligencia' | 'inadimplente' | 'aprovado…"
        },
        {
          "nome": "tipo_instrumento",
          "label": "Tipo instrumento",
          "tipo": "select",
          "opcoes": [
            "auxpe",
            "ted_simec",
            "convenio_transfere_gov",
            "descentralizacao_orcamentaria",
            "ted",
            "convenio",
            "outro"
          ],
          "frente": true,
          "dica": "'auxpe' | 'ted_simec' | 'convenio_transfere_gov' | 'descentralizacao_orcamentaria' | 'ted' | 'convenio' | 'outro'."
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da IES destinatária do repasse."
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "frente": true
        },
        {
          "nome": "valor_repassado",
          "label": "Valor Repassado (R$)",
          "tipo": "moeda",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "ano",
          "label": "Exercício / Ano",
          "tipo": "numero",
          "min": 2026,
          "max": 2029,
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "arquivo_id",
          "label": "Termo / Extrato AUXPE (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
