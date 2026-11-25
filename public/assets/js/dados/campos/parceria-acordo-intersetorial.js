// Parceria / Acordo Intersetorial (coleção: setor_nao_academico)
(function (C) {
  C['setor_nao_academico'] = {
    "titulo": "Parceria / Acordo Intersetorial",
    "variantes": {
      "": [
        {
          "nome": "instituicao_id",
          "label": "IES da Rede",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "dica": "Sigla da IES envolvida"
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "lista": "temas",
          "placeholder": "Selecione o tema estratégico…",
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "dica": "Tema estratégico da Rede"
        },
        {
          "nome": "nome_entidade",
          "label": "Nome da Entidade",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "placeholder": "Ex.: Embrapa, Secretarias de Estado, Cooperativas...",
          "dica": "Empresa, governo, terceiro setor ou polo"
        },
        {
          "nome": "tipo_entidade",
          "label": "Classificação da Entidade",
          "tipo": "select",
          "opcoes": [
            "EMPRESA",
            "GOVERNO",
            "TERCEIRO_SETOR",
            "SOCIEDADE_CIVIL",
            "POLO_INOVACAO",
            "POLO_DESENVOLVIMENTO",
            "INSTITUICAO_CULTURAL"
          ],
          "obrigatorio": true,
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "enum": "TipoEntidadeNaoAcademicaEnum",
          "enumLabels": {
            "EMPRESA": "Empresas e setor produtivo",
            "GOVERNO": "Governo e órgãos públicos",
            "SOCIEDADE_CIVIL": "Sociedade civil organizada",
            "POLO_INOVACAO": "Polos de inovação e parques científicos",
            "POLO_DESENVOLVIMENTO": "Polos de desenvolvimento",
            "TERCEIRO_SETOR": "Terceiro setor e fundações",
            "INSTITUICAO_CULTURAL": "Instituições culturais"
          }
        },
        {
          "nome": "eixos_atuacao",
          "label": "Eixos de Atuação (9 Focos da D7)",
          "tipo": "checklist",
          "opcoes": [
            "ensino",
            "pesquisa",
            "extensao",
            "inovacao",
            "lideranca",
            "empreendedorismo",
            "economia_criativa",
            "sustentabilidade_economica",
            "consciencia_social_ambiental"
          ],
          "enum": "EixoAtuacaoD7Enum",
          "enumLabels": {
            "ensino": "Ensino",
            "pesquisa": "Pesquisa",
            "extensao": "Extensão",
            "inovacao": "Inovação",
            "lideranca": "Liderança",
            "empreendedorismo": "Empreendedorismo",
            "economia_criativa": "Economia criativa",
            "sustentabilidade_economica": "Sustentabilidade econômica",
            "consciencia_social_ambiental": "Consciência social e ambiental"
          },
          "obrigatorio": true,
          "frente": true,
          "largo": true,
          "colSpan": 12
        },
        {
          "nome": "is_internacional",
          "label": "Parceria Internacional?",
          "tipo": "booleano",
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "instrumento_formalizacao",
          "label": "Instrumento de Formalização",
          "tipo": "texto",
          "colSpan": 4,
          "placeholder": "Ex.: ACT, Convênio, Protocolo de Intenções"
        },
        {
          "nome": "status",
          "label": "Status da Parceria",
          "tipo": "select",
          "opcoes": [
            "em_prospeccao",
            "ativa",
            "encerrada"
          ],
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "pais",
          "label": "País da Entidade",
          "tipo": "select",
          "lista": "paises",
          "frente": true,
          "span": 2,
          "colSpan": 4,
          "dica": "País de origem (para distinguir parcerias locais e internacionais)"
        },
        {
          "nome": "data_inicio",
          "label": "Data de Início",
          "tipo": "data",
          "frente": true,
          "span": 2,
          "colSpan": 4
        },
        {
          "nome": "data_fim",
          "label": "Data de Fim",
          "tipo": "data",
          "frente": true,
          "span": 2,
          "colSpan": 4
        },
        {
          "nome": "justificativa",
          "label": "Justificativa / Objeto",
          "tipo": "area",
          "obrigatorio": true,
          "frente": true,
          "largo": true,
          "span": 6,
          "colSpan": 12,
          "dica": "Relevância e alinhamento com a internacionalização e metas da Rede (sem anexo de contratos)"
        },
        {
          "nome": "arquivo_id",
          "label": "Instrumento / Comprovante (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "colSpan": 12
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
