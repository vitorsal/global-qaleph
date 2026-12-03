// Bolsa de Mobilidade (coleção: bolsas)
(function (C) {
  C['bolsas'] = {
    "titulo": "Bolsa de Mobilidade",
    "variantes": {
      "": [
        {
          "nome": "instituicao_id",
          "label": "IES de Vínculo",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "dica": "Sigla da IES da Rede à qual a bolsa está vinculada."
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "dica": "Tema estratégico da concessão."
        },
        {
          "nome": "projeto_id",
          "label": "Projeto (opcional)",
          "tipo": "texto",
          "dica": "ID do projeto de cooperação vinculado (opcional)."
        },
        {
          "nome": "beneficiario_nome",
          "label": "Nome do Beneficiário",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "dica": "Nome completo do bolsista (obrigatório na execução)."
        },
        {
          "nome": "beneficiario_id",
          "label": "ID / CPF do Beneficiário",
          "tipo": "texto",
          "dica": "Identificador em beneficiarios (opcional)."
        },
        {
          "nome": "tipo_fluxo",
          "label": "Sentido do Fluxo",
          "tipo": "select",
          "obrigatorio": true,
          "valorPadrao": "OUT",
          "opcoes": [
            {
              "valor": "OUT",
              "label": "OUT (Saída — Brasil ao exterior)"
            },
            {
              "valor": "IN",
              "label": "IN (Entrada — Estrangeiro ao Brasil)"
            }
          ],
          "frente": true
        },
        {
          "nome": "categoria_beneficiario",
          "label": "Categoria do Beneficiário",
          "tipo": "select",
          "obrigatorio": true,
          "opcoes": [
            "pos_graduando",
            "docente",
            "pesquisador",
            "gestor",
            "tecnico"
          ],
          "frente": true,
          "enum": "CategoriaBeneficiarioEnum"
        },
        {
          "nome": "modalidade",
          "label": "Modalidade da Bolsa",
          "tipo": "select",
          "obrigatorio": true,
          "opcoes": [
            "DOUTORADO_SANDUICHE_EXTERIOR",
            "PROFESSOR_VISITANTE_SENIOR",
            "PROFESSOR_VISITANTE_JUNIOR",
            "CAPACITACAO_CURTA_DURACAO",
            "PROFESSOR_VISITANTE_BRASIL",
            "JOVEM_TALENTO_BRASIL",
            "POS_DOUTORADO_BRASIL",
            "DOUTORADO_SANDUICHE_BRASIL"
          ],
          "frente": true,
          "dica": "Modalidade oficial do Programa CAPES-Global (Edital 13/2025).",
          "enum": "ModalidadeBolsaEnum"
        },
        {
          "nome": "formato",
          "label": "Formato da Mobilidade",
          "tipo": "select",
          "opcoes": [
            "presencial",
            "virtual",
            "hibrido"
          ],
          "enum": "FormatoMobilidadeEnum",
          "valorPadrao": "presencial",
          "frente": true,
          "dica": "Formato de realização: presencial, virtual ou híbrido (Anexo III Dimensão 5)."
        },
        {
          "nome": "edital_interno_id",
          "label": "Edital Interno Vinculado (UUID)",
          "tipo": "texto",
          "dica": "UUID do edital interno de seleção da rede."
        },
        {
          "nome": "com_acordo",
          "label": "Vinculada a Acordo Formal?",
          "tipo": "booleano",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "acordo_id",
          "label": "Acordo de Cooperação Vinculado",
          "tipo": "texto",
          "visivelQuando": {
            "campo": "com_acordo",
            "valor": "true"
          },
          "dica": "UUID do acordo formal em acordos_cooperacao."
        },
        {
          "nome": "pais_origem",
          "label": "País de Origem",
          "tipo": "texto",
          "lista": "paises",
          "visivelQuando": {
            "campo": "tipo_fluxo",
            "valor": "IN"
          },
          "obrigatorioQuando": {
            "campo": "tipo_fluxo",
            "valor": "IN"
          },
          "frente": true,
          "dica": "Obrigatório para fluxos IN (ex.: Alemanha, Portugal)."
        },
        {
          "nome": "pais_destino",
          "label": "País de Destino",
          "tipo": "texto",
          "lista": "paises",
          "visivelQuando": {
            "campo": "tipo_fluxo",
            "valor": "OUT"
          },
          "obrigatorioQuando": {
            "campo": "tipo_fluxo",
            "valor": "OUT"
          },
          "frente": true,
          "dica": "Obrigatório para fluxos OUT (ex.: Estados Unidos, Reino Unido)."
        },
        {
          "nome": "continente",
          "label": "Continente",
          "tipo": "select",
          "obrigatorio": true,
          "opcoes": [
            "AFRICA",
            "AMERICA_NORTE",
            "AMERICA_LATINA_CARIBE",
            "ASIA",
            "EUROPA",
            "OCEANIA"
          ],
          "frente": true,
          "readonly": true,
          "enum": "RegiaoGeograficaEnum"
        },
        {
          "nome": "is_brics",
          "label": "País BRICS?",
          "tipo": "booleano",
          "readonly": true,
          "frente": true
        },
        {
          "nome": "fonte_recurso",
          "label": "Fonte de Recurso",
          "tipo": "select",
          "obrigatorio": true,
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
          "nome": "ano",
          "label": "Ano de Referência",
          "tipo": "numero",
          "min": 2026,
          "max": 2031,
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "data_inicio",
          "label": "Data de Início",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "data_fim",
          "label": "Data de Fim",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "duracao_meses",
          "label": "Duração (meses)",
          "tipo": "numero",
          "min": 0.5,
          "max": 12,
          "step": 0.5,
          "visivelQuando": {
            "campo": "modalidade",
            "valores": [
              "DOUTORADO_SANDUICHE_EXTERIOR",
              "PROFESSOR_VISITANTE_SENIOR",
              "PROFESSOR_VISITANTE_JUNIOR",
              "PROFESSOR_VISITANTE_BRASIL",
              "JOVEM_TALENTO_BRASIL",
              "POS_DOUTORADO_BRASIL",
              "DOUTORADO_SANDUICHE_BRASIL"
            ]
          },
          "obrigatorioQuando": {
            "campo": "modalidade",
            "valores": [
              "DOUTORADO_SANDUICHE_EXTERIOR",
              "PROFESSOR_VISITANTE_SENIOR",
              "PROFESSOR_VISITANTE_JUNIOR",
              "PROFESSOR_VISITANTE_BRASIL",
              "JOVEM_TALENTO_BRASIL",
              "POS_DOUTORADO_BRASIL",
              "DOUTORADO_SANDUICHE_BRASIL"
            ]
          },
          "limitesPorModalidade": {
            "DOUTORADO_SANDUICHE_EXTERIOR": {
              "min": 4,
              "max": 9
            },
            "PROFESSOR_VISITANTE_SENIOR": {
              "min": 2,
              "max": 10
            },
            "PROFESSOR_VISITANTE_JUNIOR": {
              "min": 2,
              "max": 10
            },
            "PROFESSOR_VISITANTE_BRASIL": {
              "min": 0.5,
              "max": 12
            },
            "JOVEM_TALENTO_BRASIL": {
              "min": 6,
              "max": 12
            },
            "POS_DOUTORADO_BRASIL": {
              "min": 6,
              "max": 12
            },
            "DOUTORADO_SANDUICHE_BRASIL": {
              "min": 6,
              "max": 10
            }
          },
          "frente": true,
          "dica": "Faixas normativas (itens 13.3 e 13.4): Sanduíche Ext. 4–9m; Prof. Visit. Ext. 2–10m; Prof. Visit. BR 0.5–12m; Jovem Talento/Pós-Doc 6–12m; Sanduíche BR 6–10m."
        },
        {
          "nome": "duracao_dias",
          "label": "Duração (dias — Capacitação Curta)",
          "tipo": "numero",
          "min": 15,
          "max": 90,
          "visivelQuando": {
            "campo": "modalidade",
            "valor": "CAPACITACAO_CURTA_DURACAO"
          },
          "obrigatorioQuando": {
            "campo": "modalidade",
            "valor": "CAPACITACAO_CURTA_DURACAO"
          },
          "frente": true,
          "dica": "Obrigatório para Capacitação de Curta Duração: estritamente entre 15 e 90 dias."
        },
        {
          "nome": "qtd_periodos_fracionamento",
          "label": "Qtd. Períodos de Fracionamento (1 a 3)",
          "tipo": "numero",
          "min": 1,
          "max": 3,
          "valorPadrao": 1,
          "visivelQuando": {
            "campo": "modalidade",
            "valor": "PROFESSOR_VISITANTE_BRASIL"
          },
          "dica": "Permitido apenas para Professor Visitante no Brasil (até 3 períodos)."
        },
        {
          "nome": "periodos",
          "label": "Períodos do PVB Fracionado",
          "tipo": "lista",
          "visivelQuando": {
            "campo": "modalidade",
            "valor": "PROFESSOR_VISITANTE_BRASIL"
          },
          "colunas": [
            {
              "nome": "inicio",
              "label": "Início",
              "tipo": "data"
            },
            {
              "nome": "fim",
              "label": "Fim",
              "tipo": "data"
            }
          ],
          "dica": "Soma dos períodos deve ser <= 12 meses em 1 ano (Edital 13.4-I)."
        },
        {
          "nome": "qtd_dependentes",
          "label": "Quantidade de Dependentes (Portaria 1/2020 Art. 5º)",
          "tipo": "numero",
          "min": 0,
          "max": 2,
          "valorPadrao": 0
        },
        {
          "nome": "duracao_acumulada_meses",
          "label": "Duração Acumulada (meses — máx. 36)",
          "tipo": "numero",
          "min": 0,
          "max": 36,
          "step": 0.5,
          "dica": "Soma das durações em caso de renovação (limite normativo: 36 meses)."
        },
        {
          "nome": "valor_mensalidade",
          "label": "Valor da Mensalidade (Anexos VI/VII)",
          "tipo": "moeda"
        },
        {
          "nome": "valor_auxilio_deslocamento",
          "label": "Auxílio Deslocamento (Anexos VI/VII)",
          "tipo": "moeda"
        },
        {
          "nome": "valor_auxilio_instalacao",
          "label": "Auxílio Instalação (Anexos VI/VII)",
          "tipo": "moeda"
        },
        {
          "nome": "valor_seguro_saude",
          "label": "Seguro-Saúde (Anexos VI/VII)",
          "tipo": "moeda"
        },
        {
          "nome": "is_cidade_alto_custo",
          "label": "Cidade de Alto Custo?",
          "tipo": "booleano"
        },
        {
          "nome": "valor_adicional_localidade",
          "label": "Adicional de Localidade (Anexos VI/VII)",
          "tipo": "moeda"
        },
        {
          "nome": "moeda",
          "label": "Moeda da Concessão",
          "tipo": "texto",
          "valorPadrao": "BRL",
          "placeholder": "Ex.: BRL, USD, EUR, GBP"
        },
        {
          "nome": "taxa_conversao",
          "label": "Taxa de Conversão (para BRL)",
          "tipo": "numero",
          "min": 0.0001,
          "step": 0.0001,
          "dica": "Obrigatória quando a moeda for diferente de BRL."
        },
        {
          "nome": "valor_total_concessao",
          "label": "Valor Total da Concessão (R$)",
          "tipo": "moeda",
          "readonly": true,
          "dica": "Calculado automaticamente a partir dos benefícios dos Anexos VI/VII."
        },
        {
          "nome": "data_retorno_previsto",
          "label": "Data Prevista de Retorno (Término + 60 dias)",
          "tipo": "data",
          "readonly": true,
          "visivelQuando": {
            "campo": "tipo_fluxo",
            "valor": "OUT"
          }
        },
        {
          "nome": "situacao_retorno",
          "label": "Situação do Retorno ao Brasil",
          "tipo": "select",
          "opcoes": [
            "no_prazo",
            "vencido",
            "regularizado"
          ],
          "readonly": true,
          "visivelQuando": {
            "campo": "tipo_fluxo",
            "valor": "OUT"
          }
        },
        {
          "nome": "data_embarque",
          "label": "Data de Embarque / Chegada",
          "tipo": "data",
          "dica": "Embarque mais de 30 dias antes do início (OUT) ou chegada mais de 60 dias antes (IN), sem autorização da CAPES, perde os auxílios deslocamento e instalação (Anexos XI e XII)."
        },
        {
          "nome": "autorizacao_embarque_antecipado",
          "label": "Embarque antecipado autorizado pela CAPES?",
          "tipo": "booleano"
        },
        {
          "nome": "autorizacao_embarque_arquivo_id",
          "label": "Autorização da CAPES para embarque antecipado (PDF)",
          "tipo": "arquivo",
          "visivelQuando": {
            "campo": "autorizacao_embarque_antecipado",
            "valor": "true"
          }
        },
        {
          "nome": "data_retorno_brasil",
          "label": "Data de Retorno ao Brasil",
          "tipo": "data",
          "visivelQuando": {
            "campo": "tipo_fluxo",
            "valor": "OUT"
          },
          "dica": "Comprovação de retorno em até 60 dias após término da bolsa (fluxo OUT)."
        },
        {
          "nome": "atualizacao_cadastral_em",
          "label": "Atualização Cadastral Pós-Retorno (10 dias)",
          "tipo": "data",
          "visivelQuando": {
            "campo": "tipo_fluxo",
            "valor": "OUT"
          },
          "dica": "Prazo de 10 dias após o retorno ao Brasil para comunicar alteração de endereço, telefone e e-mail à CAPES (Anexo XI, Cláusula 6ª, XXV)."
        },
        {
          "nome": "intersticio_inicio",
          "label": "Início do Interstício",
          "tipo": "data",
          "readonly": true,
          "visivelQuando": {
            "campo": "tipo_fluxo",
            "valor": "OUT"
          }
        },
        {
          "nome": "intersticio_fim",
          "label": "Fim do Interstício",
          "tipo": "data",
          "readonly": true,
          "visivelQuando": {
            "campo": "tipo_fluxo",
            "valor": "OUT"
          }
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            "rascunho",
            "aguardando_beneficiario",
            "planejada",
            "em_analise",
            "devolvido",
            "rejeitado",
            "concedida",
            "implementada",
            "em_andamento",
            "suspensa_licenca_parental",
            "concluida",
            "cancelada",
            "desistencia",
            "em_intersticio",
            "finalizada"
          ],
          "frente": true,
          "enum": "StatusBolsaEnum"
        },
        {
          "nome": "data_suspensao",
          "label": "Data da Suspensão (Licença Parental)",
          "tipo": "data",
          "visivelQuando": {
            "campo": "status",
            "valor": "suspensa_licenca_parental"
          },
          "obrigatorioQuando": {
            "campo": "status",
            "valor": "suspensa_licenca_parental"
          }
        },
        {
          "nome": "data_retomada",
          "label": "Data Prevista de Retomada",
          "tipo": "data",
          "visivelQuando": {
            "campo": "status",
            "valor": "suspensa_licenca_parental"
          }
        },
        {
          "nome": "motivo_suspensao",
          "label": "Motivo da Suspensão (Lei 15.124/2025)",
          "tipo": "texto",
          "visivelQuando": {
            "campo": "status",
            "valor": "suspensa_licenca_parental"
          }
        },
        {
          "nome": "declaracao_ausencia_parentesco",
          "label": "Declaração de Ausência de Parentesco (Decreto 7.203/2010)",
          "tipo": "booleano",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "declaracao_nao_acumulacao",
          "label": "Declaração de Não Acumulação de Bolsa",
          "tipo": "booleano",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "origem_registro",
          "label": "Origem do Registro",
          "tipo": "select",
          "opcoes": [
            "MANUAL_EXTERNO",
            "SISTEMA_PEDIDOS"
          ],
          "dica": "'MANUAL_EXTERNO' (lançamento manual) | 'SISTEMA_PEDIDOS' (gerada via pedidos)"
        },
        {
          "nome": "arquivo_id",
          "label": "Documento Comprobatório (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true,
          "dica": "Carta de aceite, Termo de Outorga ou Comprovante de chegada."
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
