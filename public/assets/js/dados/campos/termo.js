// termo (coleção: termos)
(function (C) {
  C['termos'] = {
    "titulo": "termo",
    "variantes": {
      "": [
        {
          "nome": "tipo",
          "label": "Tipo",
          "tipo": "select",
          "opcoes": [
            "adesao_coordenadora",
            "adesao_associada",
            "outorga_comite_gestor",
            "instrumento_repasse_institucional",
            "outorga_projeto",
            "outorga_bolsista_exterior",
            "outorga_bolsista_brasil"
          ],
          "frente": true,
          "dica": "adesao_coordenadora (VIII) | adesao_associada (IX) | outorga_comite_gestor | instrumento_repasse_institucional | outorga_projeto (X) | outorga_bolsista_exterior (XI) | outorga_bolsista_brasil (XII)"
        },
        {
          "nome": "numero_processo",
          "label": "Numero processo",
          "frente": true,
          "dica": "número do processo SEI"
        },
        {
          "nome": "parte_tipo",
          "label": "Parte tipo",
          "tipo": "select",
          "enum": "ParteTipoTermoEnum",
          "opcoes": [
            "ies",
            "beneficiario",
            "projeto",
            "comite",
            "rede"
          ],
          "frente": true,
          "dica": "ies | beneficiario | projeto | comite | rede — a quem o termo se refere"
        },
        {
          "nome": "parte_id",
          "label": "Parte id",
          "frente": true,
          "dica": "sigla da IES, id de beneficiarios ou de projetos"
        },
        {
          "nome": "data_assinatura",
          "label": "Data assinatura",
          "tipo": "data",
          "frente": true,
          "dica": "'AAAA-MM-DD' — marco dos prazos"
        },
        {
          "nome": "local_assinatura",
          "label": "Local assinatura",
          "dica": "cidade"
        },
        {
          "nome": "vigencia_inicio",
          "label": "Vigencia inicio",
          "tipo": "data"
        },
        {
          "nome": "vigencia_fim",
          "label": "Vigencia fim",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "data_envio_capes",
          "label": "Data envio capes",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "data_envio_pela_capes",
          "label": "Data de Envio pela CAPES (Marco 30d Desistência)",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "arquivo_id",
          "label": "Termo Assinado (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true,
          "dica": "PDF assinado (até 5 MB — Edital 20.2)"
        },
        {
          "nome": "assinatura_dirigente_maximo",
          "label": "Assinatura do Dirigente Máximo?",
          "tipo": "booleano",
          "frente": true,
          "obrigatorioQuando": {
            "campo": "tipo",
            "valores": [
              "adesao_coordenadora",
              "adesao_associada"
            ]
          },
          "dica": "Obrigatória nos Termos de Adesão (Anexos VIII e IX)."
        },
        {
          "nome": "assinatura_pro_reitor",
          "label": "Assinatura do Pró-Reitor?",
          "tipo": "booleano",
          "frente": true,
          "obrigatorioQuando": {
            "campo": "tipo",
            "valores": [
              "adesao_coordenadora",
              "adesao_associada"
            ]
          },
          "dica": "Obrigatória nos Termos de Adesão (Anexos VIII e IX)."
        },
        {
          "nome": "nome_dirigente",
          "label": "Nome do Dirigente Máximo Signatário",
          "tipo": "texto",
          "visivelQuando": {
            "campo": "tipo",
            "valores": [
              "adesao_coordenadora",
              "adesao_associada"
            ]
          }
        },
        {
          "nome": "data_assinatura_dirigente",
          "label": "Data da Assinatura (Dirigente Máximo)",
          "tipo": "data",
          "visivelQuando": {
            "campo": "tipo",
            "valores": [
              "adesao_coordenadora",
              "adesao_associada"
            ]
          }
        },
        {
          "nome": "nome_pro_reitor",
          "label": "Nome do Pró-Reitor Signatário",
          "tipo": "texto",
          "visivelQuando": {
            "campo": "tipo",
            "valores": [
              "adesao_coordenadora",
              "adesao_associada"
            ]
          }
        },
        {
          "nome": "data_assinatura_pro_reitor",
          "label": "Data da Assinatura (Pró-Reitor)",
          "tipo": "data",
          "visivelQuando": {
            "campo": "tipo",
            "valores": [
              "adesao_coordenadora",
              "adesao_associada"
            ]
          }
        },
        {
          "nome": "codigo_validacao_capes",
          "label": "Codigo validacao capes",
          "dica": "código de validação do documento"
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            "pendente",
            "assinado",
            "enviado",
            "vigente",
            "encerrado"
          ],
          "frente": true
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da IES signatária."
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
