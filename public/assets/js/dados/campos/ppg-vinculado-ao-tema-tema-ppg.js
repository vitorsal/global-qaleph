// PPG Vinculado ao Tema (tema_ppg) (coleção: tema_ppg)
(function (C) {
  C['tema_ppg'] = {
    "titulo": "PPG Vinculado ao Tema (tema_ppg)",
    "variantes": {
      "": [
        {
          "nome": "tema_nome",
          "label": "Tema Estratégico",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "ies",
          "label": "IES do PPG",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "codigo_ppg",
          "label": "Código CAPES do PPG",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "dica": "Código oficial do PPG na Plataforma Sucupira."
        },
        {
          "nome": "nome_ppg",
          "label": "Nome Oficial do PPG",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "nota",
          "label": "Nota CAPES",
          "tipo": "select",
          "opcoes": [
            {
              "valor": "A",
              "label": "A",
              "oculto": true
            },
            "3",
            "4",
            "5",
            "6",
            "7"
          ],
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "is_ies_coordenadora",
          "label": "PPG da IES Coordenadora?",
          "tipo": "booleano",
          "frente": true
        },
        {
          "nome": "area_avaliacao",
          "label": "Área de Avaliação CAPES",
          "tipo": "texto"
        },
        {
          "nome": "modalidade",
          "label": "Modalidade do PPG",
          "tipo": "select",
          "opcoes": [
            "MESTRADO",
            "DOUTORADO",
            "AMBOS"
          ]
        },
        {
          "nome": "situacao_ppg",
          "label": "Situação do PPG na CAPES",
          "tipo": "select",
          "enum": "SituacaoPpgEnum",
          "opcoes": [
            "em_funcionamento",
            "em_desativacao",
            "desativado"
          ],
          "frente": true
        },
        {
          "nome": "natureza_ppg",
          "label": "Natureza do PPG",
          "tipo": "select",
          "enum": "NaturezaPpgEnum",
          "opcoes": [
            "ACADEMICO",
            "PROFISSIONAL"
          ],
          "frente": true
        },
        {
          "nome": "is_ppg_em_rede",
          "label": "PPG em Rede?",
          "tipo": "booleano"
        },
        {
          "nome": "ies_representante_sucupira",
          "label": "IES Representante na Sucupira",
          "tipo": "texto",
          "visivelQuando": {
            "campo": "is_ppg_em_rede",
            "valor": true
          },
          "obrigatorioQuando": {
            "campo": "is_ppg_em_rede",
            "valor": true
          }
        },
        {
          "nome": "quadrienio_referencia",
          "label": "Quadriênio de Referência",
          "tipo": "texto"
        },
        {
          "nome": "elegivel_fomento",
          "label": "Elegível ao Fomento CAPES?",
          "tipo": "booleano",
          "oculto": true
        },
        {
          "nome": "declaracao_sem_sombreamento",
          "label": "Declaração de Ausência de Sombreamento",
          "tipo": "booleano"
        },
        {
          "nome": "municipio_ppg",
          "label": "Município do PPG",
          "tipo": "texto"
        },
        {
          "nome": "uf_ppg",
          "label": "UF do PPG",
          "tipo": "texto"
        },
        {
          "nome": "idhm_municipio",
          "label": "IDH-M do Município",
          "tipo": "numero",
          "min": 0,
          "max": 1
        },
        {
          "nome": "idhm_ate_0699",
          "label": "IDH-M até 0,699?",
          "tipo": "booleano",
          "readonly": true
        },
        {
          "nome": "arquivo_id",
          "label": "Comprovante Sucupira / Declaração (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf"
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
