// IES no diagnóstico (coleção: diagnostico)
(function (C) {
  C['diagnostico'] = {
    "titulo": "IES no diagnóstico",
    "variantes": {
      "": [
        {
          "nome": "ies",
          "label": "Sigla da IES",
          "tipo": "select",
          "obrigatorio": true,
          "frente": true,
          "dica": "Sigla oficial da IES participante da rede (chave do diagnóstico institucional)."
        },
        {
          "nome": "nome_completo",
          "label": "Nome Completo da IES",
          "tipo": "texto",
          "frente": true
        },
        {
          "nome": "cnpj",
          "label": "CNPJ",
          "tipo": "texto",
          "mascara": "cnpj",
          "placeholder": "00.000.000/0000-00",
          "frente": true
        },
        {
          "nome": "natureza_juridica",
          "label": "Natureza Jurídica (Edital 1.2)",
          "tipo": "select",
          "opcoes": [
            "PUBLICA_FEDERAL",
            "PUBLICA_ESTADUAL",
            "PUBLICA_MUNICIPAL",
            "PRIVADA_SEM_FINS_LUCRATIVOS",
            "IP_PUBLICA",
            "IP_PRIVADA_SEM_FINS_LUCRATIVOS"
          ],
          "frente": true
        },
        {
          "nome": "uf_sede",
          "label": "UF da Sede",
          "tipo": "select",
          "opcoes": [
            "AC",
            "AL",
            "AP",
            "AM",
            "BA",
            "CE",
            "DF",
            "ES",
            "GO",
            "MA",
            "MT",
            "MS",
            "MG",
            "PA",
            "PB",
            "PR",
            "PE",
            "PI",
            "RJ",
            "RN",
            "RS",
            "RO",
            "RR",
            "SC",
            "SP",
            "SE",
            "TO"
          ],
          "frente": true
        },
        {
          "nome": "municipio_sede",
          "label": "Município da Sede",
          "tipo": "texto",
          "frente": true
        },
        {
          "nome": "regiao",
          "label": "Região Geográfica (Brasil)",
          "tipo": "select",
          "enum": "RegiaoBrasilEnum",
          "opcoes": [
            "NORTE",
            "NORDESTE",
            "CENTRO_OESTE",
            "SUDESTE",
            "SUL"
          ],
          "readonly": true,
          "frente": true,
          "dica": "Derivada automaticamente da UF da sede."
        },
        {
          "nome": "endereco_sede",
          "label": "Endereço da Sede",
          "tipo": "texto"
        },
        {
          "nome": "dirigente_maximo",
          "label": "Dirigente Máximo",
          "tipo": "texto",
          "dica": "Nome e cargo do dirigente máximo da IES."
        },
        {
          "nome": "papel",
          "label": "Papel",
          "tipo": "select",
          "opcoes": [
            "coordenadora",
            "associada"
          ],
          "frente": true
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            "rascunho",
            "enviado",
            "validado"
          ],
          "oculto": true
        },
        {
          "nome": "data_envio",
          "label": "Data envio",
          "oculto": true,
          "dica": "ISO"
        },
        {
          "nome": "outras_iniciativas",
          "label": "Outras iniciativas",
          "dica": "Descricao livre de outras iniciativas de internacionalizacao da IES que nao se enquadram nas demais secoes do diagnos…"
        },
        {
          "nome": "periodos_apurados",
          "label": "Periodos apurados",
          "tipo": "lista",
          "dica": "Os quatro periodos letivos usados na apuracao dos indicadores de internacionalizacao do curriculo/multilinguismo, com…"
        },
        {
          "nome": "ppgs[].outros_programas_institucionais",
          "label": "Ppgs[].outros programas institucionais",
          "tipo": "lista",
          "dica": "Outros programas em formato institucional de que o PPG seja beneficiario."
        },
        {
          "nome": "ppgs[].programas_institucionais",
          "label": "Ppgs[].programas institucionais",
          "tipo": "lista",
          "dica": "Outros programas da CAPES em formato institucional de que o PPG participa (ex.: PDSE, MOVE LA AMERICA)."
        },
        {
          "nome": "ppgs_temas",
          "label": "Ppgs temas",
          "tipo": "lista",
          "dica": "Temas estrategicos da rede em que cada PPG tem expertise (subcampo do objeto ppgs[], junto com os grupos de pesquisa…"
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
