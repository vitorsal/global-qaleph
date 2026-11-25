// documento (coleção: documentos)
(function (C) {
  C['documentos'] = {
    "titulo": "documento",
    "variantes": {
      "": [
        {
          "nome": "escopo",
          "label": "Escopo",
          "tipo": "select",
          "opcoes": [
            "ies",
            "bolsa",
            "projeto",
            "rede"
          ],
          "frente": true
        },
        {
          "nome": "vinculo_id",
          "label": "Vinculo id",
          "frente": true,
          "dica": "id do registro a que o documento pertence"
        },
        {
          "nome": "tipo",
          "label": "Tipo",
          "tipo": "select",
          "opcoes": [
            "oficio_autoridade_maxima",
            "plano_estrategico_internacionalizacao",
            "formulario_ingles",
            "carta_apoio_fap",
            "comprovante_chegada",
            "apolice_seguro",
            "comprovante_matricula",
            "comprovante_retorno",
            "relatorio_final",
            "certidao_movimentos_migratorios",
            "diploma",
            "parecer_orientador",
            "outro"
          ],
          "frente": true,
          "dica": "oficio_autoridade_maxima | plano_estrategico_internacionalizacao | formulario_ingles | carta_apoio_fap | comprovante_…"
        },
        {
          "nome": "etapa",
          "label": "Etapa",
          "tipo": "select",
          "opcoes": [
            "inscricao",
            "implementacao",
            "chegada",
            "retorno",
            "intersticio",
            "renovacao"
          ],
          "frente": true
        },
        {
          "nome": "obrigatorio_para",
          "label": "Obrigatorio para",
          "tipo": "select",
          "opcoes": [
            "coordenadora",
            "associada",
            "todas"
          ],
          "frente": true
        },
        {
          "nome": "prazo",
          "label": "Prazo",
          "tipo": "data",
          "frente": true,
          "dica": "'AAAA-MM-DD' — data-limite de envio"
        },
        {
          "nome": "data_envio",
          "label": "Data envio",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            "pendente",
            "enviado",
            "aceito",
            "recusado"
          ],
          "frente": true
        },
        {
          "nome": "arquivo",
          "label": "Arquivo",
          "tipo": "arquivo",
          "frente": true,
          "dica": "PDF comprobatório"
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da IES a que o documento comprobatório pertence."
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
