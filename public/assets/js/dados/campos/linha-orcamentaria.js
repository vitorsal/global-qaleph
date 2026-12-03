// Linha Orçamentária (coleção: orcamento)
(function (C) {
  C['orcamento'] = {
    "titulo": "Linha Orçamentária",
    "variantes": {
      "": [
        {
          "nome": "nivel",
          "label": "Nível de Alocação (Exclusivo)",
          "tipo": "select",
          "obrigatorio": true,
          "opcoes": [
            {
              "valor": "comite_gestor",
              "label": "Comitê Gestor / IES"
            },
            {
              "valor": "tema",
              "label": "Tema Estratégico"
            },
            {
              "valor": "projeto",
              "label": "Projeto de Cooperação"
            }
          ],
          "frente": true,
          "dica": "Exige exatamente um vínculo exclusivo: IES (Comitê Gestor) OU Tema OU Projeto."
        },
        {
          "nome": "instituicao_id",
          "label": "IES (Comitê Gestor)",
          "tipo": "select",
          "opcoes": [],
          "visivelQuando": {
            "campo": "nivel",
            "valor": "comite_gestor"
          },
          "obrigatorioQuando": {
            "campo": "nivel",
            "valor": "comite_gestor"
          },
          "frente": true,
          "dica": "Sigla da IES vinculada ao Comitê Gestor."
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "visivelQuando": {
            "campo": "nivel",
            "valor": "tema"
          },
          "obrigatorioQuando": {
            "campo": "nivel",
            "valor": "tema"
          },
          "frente": true,
          "dica": "Tema estratégico vinculado à linha orçamentária."
        },
        {
          "nome": "projeto_id",
          "label": "Projeto de Cooperação (ID)",
          "tipo": "texto",
          "visivelQuando": {
            "campo": "nivel",
            "valor": "projeto"
          },
          "obrigatorioQuando": {
            "campo": "nivel",
            "valor": "projeto"
          },
          "frente": true,
          "dica": "ID do projeto de cooperação internacional."
        },
        {
          "nome": "ies",
          "label": "IES Vinculada (Opcional)",
          "tipo": "select",
          "opcoes": [],
          "visivelQuando": {
            "campo": "nivel",
            "valores": [
              "tema",
              "projeto"
            ]
          },
          "frente": true,
          "dica": "Sigla da IES associada ao tema ou projeto (atributo de rastreio e conciliação, sem teto por IES)."
        },
        {
          "nome": "exercicio",
          "label": "Exercício Financeiro (Ano)",
          "tipo": "numero",
          "min": 2026,
          "max": 2031,
          "obrigatorio": true,
          "frente": true,
          "dica": "Ano do exercício financeiro da linha orçamentária."
        },
        {
          "nome": "rubrica",
          "label": "Rubrica (Edital 13/2025)",
          "tipo": "select",
          "obrigatorio": true,
          "opcoes": [
            "missoes_trabalho",
            "manutencao_projetos",
            "acoes_institucionais",
            "bolsas"
          ],
          "frente": true,
          "dica": "Rubrica oficial do Edital 13/2025: 'missoes_trabalho' | 'manutencao_projetos' | 'acoes_institucionais' | 'bolsas'"
        },
        {
          "nome": "instrumento_repasse",
          "label": "Instrumento de Repasse",
          "tipo": "select",
          "opcoes": [
            "descentralizacao_orcamentaria",
            "transferencia_voluntaria",
            "auxpe",
            "ted_simec",
            "convenio_transfere_gov",
            "outro"
          ],
          "frente": true,
          "dica": "Descentralização Orçamentária, Transferência Voluntária, AUXPE (inclusive Comitê Gestor), TED SIMEC, Convênio Transfere.gov ou Outro.",
          "enum": "InstrumentoRepasseEnum"
        },
        {
          "nome": "fonte",
          "label": "Fonte de Recurso",
          "tipo": "select",
          "opcoes": [
            "capes",
            "fap",
            "contrapartida_ies",
            "internacional",
            "outra"
          ],
          "frente": true,
          "enum": "FonteRecursoEnum"
        },
        {
          "nome": "fonte_nome",
          "label": "Nome da Fonte (se aplicável)",
          "tipo": "texto",
          "dica": "Ex.: FAPEG, FAPESP, CNPq."
        },
        {
          "nome": "natureza_despesa",
          "label": "Natureza da Despesa",
          "tipo": "select",
          "opcoes": [
            "custeio",
            "missoes",
            "bolsas"
          ],
          "frente": true,
          "dica": "Apenas custeio, missões ou bolsas (capital é vedado pelo item 13.5 I)."
        },
        {
          "nome": "tipo_recurso_auxpe",
          "label": "Tipo de Recurso AUXPE / TED",
          "tipo": "select",
          "opcoes": [
            {
              "valor": "custeio_auxpe",
              "label": "Custeio AUXPE"
            },
            {
              "valor": "bolsas",
              "label": "Bolsas"
            },
            {
              "valor": "ted_convenio",
              "label": "TED / Convênio"
            }
          ],
          "frente": true,
          "dica": "Enquadramento financeiro CAPES para controle por rubrica e instrumento."
        },
        {
          "nome": "solicitado",
          "label": "Solicitado (R$)",
          "tipo": "moeda",
          "frente": true
        },
        {
          "nome": "aprovado",
          "label": "Aprovado (R$)",
          "tipo": "moeda",
          "frente": true
        },
        {
          "nome": "valor_empenhado",
          "label": "Reservado (R$)",
          "tipo": "moeda",
          "readonly": true,
          "dica": "Soma das reservas dos pedidos aprovados nesta linha (4.1 C.3). Mantido pelo fluxo de aprovação, não se edita aqui.",
          "frente": true
        },
        {
          "nome": "executado",
          "label": "Executado (R$)",
          "tipo": "moeda",
          "readonly": true,
          "dica": "Consolidado automaticamente pela prestação de contas aprovada e despesas lançadas.",
          "frente": true
        },
        {
          "nome": "devolvido",
          "label": "Devolvido à CAPES (R$)",
          "tipo": "moeda",
          "readonly": true,
          "frente": true,
          "dica": "Valor devolvido / recolhido via GRU ao erário (saldo não utilizado ou glosado)."
        },
        {
          "nome": "coordenador",
          "label": "Coordenador Responsável",
          "tipo": "texto"
        },
        {
          "nome": "vedacao_verificada",
          "label": "Vedação Verificada (Edital 13/2025)",
          "tipo": "booleano",
          "frente": true,
          "dica": "Confirma ausência de itens vedados pelo Edital 13/2025 e Manual AUXPE."
        },
        {
          "nome": "permitir_remanejamento",
          "label": "Permitir Remanejamento Orçamentário?",
          "tipo": "booleano",
          "visivelQuando": {
            "campo": "rubrica",
            "valor": "manutencao_projetos"
          },
          "dica": "Exige autorização prévia da CAPES (FIN-010)."
        },
        {
          "nome": "autorizacao_previa_capes_numero",
          "label": "Nº da Autorização Prévia da CAPES",
          "tipo": "texto",
          "visivelQuando": {
            "campo": "permitir_remanejamento",
            "valor": "true",
            "e": {
              "campo": "rubrica",
              "valor": "manutencao_projetos"
            }
          },
          "obrigatorioQuando": {
            "campo": "permitir_remanejamento",
            "valor": "true",
            "e": {
              "campo": "rubrica",
              "valor": "manutencao_projetos"
            }
          },
          "dica": "Número do documento de autorização prévia emitida pela CAPES."
        },
        {
          "nome": "autorizacao_previa_capes_data",
          "label": "Data da Autorização Prévia da CAPES",
          "tipo": "data",
          "visivelQuando": {
            "campo": "permitir_remanejamento",
            "valor": "true",
            "e": {
              "campo": "rubrica",
              "valor": "manutencao_projetos"
            }
          }
        },
        {
          "nome": "arquivo_autorizacao_id",
          "label": "Ofício de Autorização Prévia da CAPES (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "visivelQuando": {
            "campo": "permitir_remanejamento",
            "valor": "true",
            "e": {
              "campo": "rubrica",
              "valor": "manutencao_projetos"
            }
          }
        },
        {
          "nome": "arquivo_id",
          "label": "Documento Comprobatório (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
