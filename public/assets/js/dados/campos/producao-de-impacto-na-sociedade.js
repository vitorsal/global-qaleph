// produção de impacto na sociedade (coleção: producoes_impacto_sociedade)
(function (C) {
  C['producoes_impacto_sociedade'] = {
    "titulo": "produção de impacto na sociedade",
    "variantes": {
      "": [
        {
          "nome": "instituicao_id",
          "label": "IES Participante",
          "tipo": "select",
          "opcoes": [],
          "frente": true,
          "dica": "Sigla da IES participante (registros ilimitados)"
        },
        {
          "nome": "titulo",
          "label": "Título da Produção",
          "frente": true
        },
        {
          "nome": "tipo_producao",
          "label": "Tipo de Produção",
          "tipo": "select",
          "opcoes": [
            {
              "valor": "patente",
              "label": "Patente / propriedade intelectual"
            },
            {
              "valor": "tecnica",
              "label": "Tecnologia social / técnica"
            },
            {
              "valor": "artigo",
              "label": "Artigo aplicado"
            },
            {
              "valor": "software",
              "label": "Software / solução digital"
            },
            {
              "valor": "relatorio_tecnico",
              "label": "Relatório técnico"
            },
            {
              "valor": "politica_publica",
              "label": "Política pública / norma técnica"
            },
            {
              "valor": "outro",
              "label": "Outro"
            }
          ],
          "frente": true
        },
        {
          "nome": "impacto_gerado",
          "label": "Impacto Gerado",
          "tipo": "area",
          "largo": true,
          "dica": "Descrição do impacto socioeconômico ou tecnológico obtido ou esperado"
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "frente": true
        },
        {
          "nome": "parceiro_id",
          "label": "Parceiro Não Acadêmico (Cadastrado)",
          "tipo": "select",
          "opcoes": [],
          "lista": "parceiros_nao_academicos",
          "frente": true,
          "dica": "Vincular a parceiro cadastrado na Dimensão 7."
        },
        {
          "nome": "nome_parceiro",
          "label": "Entidade Parceira Não Acadêmica (Texto Livre)",
          "frente": true
        },
        {
          "nome": "ano",
          "label": "Ano",
          "tipo": "numero",
          "frente": true
        },
        {
          "nome": "arquivo_id",
          "label": "Comprovante / Evidência (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true
        },
        {
          "nome": "autores",
          "label": "Autores / Inventores",
          "tipo": "area",
          "largo": true
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
