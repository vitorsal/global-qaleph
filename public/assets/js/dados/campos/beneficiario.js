// beneficiário (coleção: beneficiarios)
(function (C) {
  C['beneficiarios'] = {
    "titulo": "beneficiário",
    "variantes": {
      "": [
        {
          "nome": "nome",
          "label": "Nome",
          "frente": true,
          "dica": "nome completo"
        },
        {
          "nome": "vinculo",
          "label": "Vinculo",
          "tipo": "select",
          "opcoes": [
            "docente",
            "discente",
            "tecnico",
            "externo"
          ],
          "frente": true,
          "dica": "'docente' | 'discente' | 'tecnico' | 'externo' — relação com a IES"
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da instituição"
        },
        {
          "nome": "ppg",
          "label": "Ppg",
          "frente": true,
          "dica": "programa de pós-graduação a que pertence"
        },
        {
          "nome": "genero",
          "label": "Genero",
          "tipo": "select",
          "opcoes": [
            "masculino",
            "feminino",
            "outro",
            "nao_informado"
          ],
          "frente": true
        },
        {
          "nome": "pcd",
          "label": "Pcd",
          "tipo": "select",
          "opcoes": [
            "nao_declarado",
            "nao_possui",
            "fisica",
            "visual",
            "auditiva",
            "intelectual",
            "multipla"
          ],
          "frente": true
        },
        {
          "nome": "faixa_socioeconomica",
          "label": "Faixa socioeconomica",
          "tipo": "select",
          "opcoes": [
            "A",
            "B",
            "C",
            "D-E"
          ]
        },
        {
          "nome": "ordem",
          "label": "Ordem",
          "tipo": "numero",
          "frente": true,
          "dica": "opcional"
        },
        {
          "nome": "aposentado",
          "label": "Aposentado",
          "tipo": "booleano",
          "dica": "{ aposentado (bool), integra_corpo_docente_ppg (bool), afastamento_formal_arquivo, afastamento_inicio, afastamento_fi…"
        },
        {
          "nome": "cpf",
          "label": "Cpf",
          "tipo": "texto",
          "mascara": "cpf",
          "validacao": "cpf",
          "placeholder": "000.000.000-00",
          "dica": "CPF do outorgado (ou documento de identificacao estrangeiro, quando nao houver CPF)."
        },
        {
          "nome": "data_nascimento",
          "label": "Data nascimento",
          "tipo": "data",
          "dica": "Data de nascimento ('AAAA-MM-DD')."
        },
        {
          "nome": "email",
          "label": "Email",
          "tipo": "texto",
          "validacao": "email",
          "placeholder": "nome@instituicao.br",
          "frente": true,
          "dica": "E-mail do beneficiario, que a norma trata como domicilio eletronico para intimacao e notificacao administrativa."
        },
        {
          "nome": "endereco_brasil",
          "label": "Endereco brasil",
          "dica": "Enderecos residencial e profissional no Brasil: {logradouro, numero, complemento, cidade, uf, cep, tipo: residencial|…"
        },
        {
          "nome": "instituicao_exterior",
          "label": "Instituicao exterior",
          "tipo": "texto",
          "dica": "Instituicao estrangeira de vinculo do beneficiario (e pais)."
        },
        {
          "nome": "nacionalidade",
          "label": "Nacionalidade",
          "tipo": "texto",
          "dica": "Nacionalidade do outorgado, campo do cabecalho de todos os termos de outorga."
        },
        {
          "nome": "orcid_id",
          "label": "Orcid id",
          "frente": true,
          "dica": "Identificador ORCiD (e lattes_id/URL) como STRING, nao boolean."
        },
        {
          "nome": "pais_residencia",
          "label": "Pais residencia",
          "tipo": "texto",
          "dica": "Pais de residencia e instituicao de vinculo no exterior do beneficiario."
        },
        {
          "nome": "passaporte",
          "label": "Passaporte",
          "tipo": "texto",
          "dica": "Numero do passaporte, exigido no termo quando o outorgado e estrangeiro."
        },
        {
          "nome": "raca_cor",
          "label": "Raca cor",
          "tipo": "select",
          "opcoes": [
            "branca",
            "preta",
            "parda",
            "amarela",
            "indigena",
            "nao_declarado"
          ],
          "dica": "Origem etnica / raca-cor autodeclarada."
        },
        {
          "nome": "regime_vinculo",
          "label": "Regime vinculo",
          "tipo": "select",
          "opcoes": [
            "efetivo_permanente",
            "substituto",
            "visitante",
            "voluntario",
            "temporario",
            "aposentado"
          ],
          "dica": "Regime do vinculo empregaticio com a IES: 'efetivo_permanente'|'substituto'|'visitante'|'voluntario'|'temporario'|'ap…"
        },
        {
          "nome": "lattes_id",
          "label": "Lattes id",
          "frente": true,
          "dica": "Chave de integração."
        },
        {
          "nome": "codigo_sucupira_ppg",
          "label": "Codigo sucupira ppg",
          "dica": "Chave de integração."
        },
        {
          "nome": "data_titulacao_doutorado",
          "label": "Data de Titulação do Doutorado",
          "tipo": "data"
        },
        {
          "nome": "endereco_profissional",
          "label": "Endereço Profissional",
          "tipo": "texto"
        },
        {
          "nome": "telefone",
          "label": "Telefone de Contato",
          "tipo": "texto"
        },
        {
          "nome": "procurador_nome",
          "label": "Nome do Procurador (se aplicável)",
          "tipo": "texto"
        },
        {
          "nome": "procurador_documento",
          "label": "CPF / Documento do Procurador",
          "tipo": "texto"
        },
        {
          "nome": "procuracao_arquivo_id",
          "label": "Procuração (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf"
        },
        {
          "nome": "cadastro_completo",
          "label": "Cadastro completo",
          "tipo": "booleano",
          "frente": true,
          "dica": "false enquanto o titular não revisou a ficha."
        },
        {
          "nome": "origem",
          "label": "Origem",
          "frente": true,
          "dica": "'pedido' quando a ficha nasceu de um pedido — hoje a única porta de entrada."
        },
        {
          "nome": "criado_por_pedido",
          "label": "Criado por pedido",
          "dica": "id do pedido que criou a ficha."
        },
        {
          "nome": "base_legal_tratamento",
          "label": "Base Legal de Tratamento (LGPD Art. 7º)",
          "tipo": "select",
          "opcoes": [
            "execucao_politica_publica",
            "cumprimento_obrigacao_legal",
            "consentimento",
            "execucao_contrato"
          ],
          "frente": true
        },
        {
          "nome": "finalidade_tratamento",
          "label": "Finalidade do Tratamento (LGPD)",
          "tipo": "area"
        },
        {
          "nome": "data_consentimento",
          "label": "Data do Consentimento (LGPD)",
          "tipo": "data"
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "lista": "temas"
        },
        {
          "nome": "ano",
          "label": "Ano de Referência",
          "tipo": "numero",
          "min": 2026,
          "max": 2030
        },
        {
          "nome": "arquivo_id",
          "label": "Termo / Comprovante (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf"
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
