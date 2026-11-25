// reunião (coleção: reunioes)
(function (C) {
  C['reunioes'] = {
    "titulo": "reunião",
    "variantes": {
      "": [
        {
          "nome": "instancia",
          "label": "Instancia",
          "tipo": "select",
          "opcoes": [
            "comite_gestor",
            "comite_administrativo",
            "coordenacao_tema"
          ],
          "frente": true
        },
        {
          "nome": "data",
          "label": "Data",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "primeira_reuniao",
          "label": "Primeira reuniao",
          "tipo": "booleano",
          "frente": true,
          "dica": "marca a ata que comprova o início das atividades"
        },
        {
          "nome": "pauta",
          "label": "Pauta",
          "tipo": "area",
          "largo": true,
          "frente": true,
          "dica": "pauta da reunião"
        },
        {
          "nome": "participantes",
          "label": "Participantes",
          "tipo": "lista",
          "dica": "e-mails de usuarios"
        },
        {
          "nome": "deliberacoes",
          "label": "Deliberacoes",
          "tipo": "area",
          "largo": true,
          "frente": true,
          "dica": "o que foi decidido"
        },
        {
          "nome": "arquivo_id",
          "label": "Ata da Reunião (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true,
          "dica": "PDF da ata"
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
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "frente": true
        },
        {
          "nome": "ano",
          "label": "Ano de Referência",
          "tipo": "numero",
          "min": 2017,
          "max": 2035,
          "frente": true
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da IES quando a reunião é de instância local."
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
