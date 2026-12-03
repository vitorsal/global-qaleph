// Missão de Trabalho Internacional (coleção: missoes_trabalho)
(function (C) {
  C['missoes_trabalho'] = {
    "titulo": "Missão de Trabalho Internacional",
    "variantes": {
      "": [
        {
          "nome": "titulo",
          "label": "Título da Missão",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "dica": "Objeto ou título resumido da missão internacional."
        },
        {
          "nome": "membro_nome",
          "label": "Nome do Participante",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "dica": "Nome completo do docente, pesquisador ou gestor participante."
        },
        {
          "nome": "categoria_membro",
          "label": "Categoria do Participante",
          "tipo": "select",
          "enum": "CategoriaMembroMissaoEnum",
          "opcoes": [
            "docente",
            "pesquisador",
            "tecnico",
            "gestor"
          ],
          "frente": true
        },
        {
          "nome": "tipo_missao",
          "label": "Tipo de Missão",
          "tipo": "select",
          "opcoes": [
            "prospecao_parceria",
            "pesquisa_campo",
            "reuniao_rede",
            "evento_cientifico"
          ],
          "frente": true
        },
        {
          "nome": "nivel",
          "label": "Nível de Alocação",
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
          "dica": "Espelha a linha orçamentária do Form 9.1 (Comitê Gestor, Tema Estratégico ou Projeto de Cooperação)."
        },
        {
          "nome": "instituicao_id",
          "label": "IES de Vínculo",
          "tipo": "select",
          "opcoes": [],
          "obrigatorioQuando": {
            "campo": "nivel",
            "valor": "comite_gestor"
          },
          "frente": true,
          "dica": "Disponível em qualquer nível de alocação; obrigatória no nível Comitê Gestor ou em missões derivadas do Form 9.3."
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
          "frente": true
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
          "frente": true
        },
        {
          "nome": "ambito",
          "label": "Âmbito da Missão",
          "tipo": "select",
          "obrigatorio": true,
          "valorPadrao": "internacional",
          "opcoes": [
            { "valor": "internacional", "label": "Internacional" },
            { "valor": "nacional", "label": "Nacional" }
          ],
          "frente": true,
          "dica": "Nacional exige UF e Município, dispensa país/sentido e não admite recurso CAPES (Edital 13.1.1/13.1.2)."
        },
        {
          "nome": "uf",
          "label": "UF",
          "tipo": "texto",
          "maxLength": 2,
          "visivelQuando": { "campo": "ambito", "valor": "nacional" },
          "obrigatorioQuando": { "campo": "ambito", "valor": "nacional" },
          "frente": true
        },
        {
          "nome": "municipio",
          "label": "Município",
          "tipo": "texto",
          "visivelQuando": { "campo": "ambito", "valor": "nacional" },
          "obrigatorioQuando": { "campo": "ambito", "valor": "nacional" },
          "frente": true
        },
        {
          "nome": "tipo_fluxo",
          "label": "Sentido da Missão",
          "tipo": "select",
          "valorPadrao": "OUT",
          "opcoes": [
            { "valor": "OUT", "label": "OUT — Saída (Brasil ao exterior)" },
            { "valor": "IN", "label": "IN — Entrada (estrangeiro no Brasil)" }
          ],
          "visivelQuando": { "campo": "ambito", "valor": "internacional" },
          "obrigatorioQuando": { "campo": "ambito", "valor": "internacional" },
          "frente": true,
          "dica": "Missões OUT (brasileiro ao exterior) ou IN (pesquisador estrangeiro no Brasil)."
        },
        {
          "nome": "pais_destino",
          "label": "País de Destino",
          "tipo": "texto",
          "visivelQuando": { "campo": "tipo_fluxo", "valor": "OUT", "e": { "campo": "ambito", "valor": "internacional" } },
          "obrigatorioQuando": { "campo": "tipo_fluxo", "valor": "OUT", "e": { "campo": "ambito", "valor": "internacional" } },
          "frente": true
        },
        {
          "nome": "pais_origem",
          "label": "País de Origem",
          "tipo": "texto",
          "visivelQuando": { "campo": "tipo_fluxo", "valor": "IN", "e": { "campo": "ambito", "valor": "internacional" } },
          "obrigatorioQuando": { "campo": "tipo_fluxo", "valor": "IN", "e": { "campo": "ambito", "valor": "internacional" } },
          "frente": true,
          "dica": "Obrigatório para missões de entrada (IN — pesquisador estrangeiro no Brasil)."
        },
        {
          "nome": "grupo_pais_portaria_132",
          "label": "Grupo do País (Portaria 132/2016)",
          "tipo": "select",
          "opcoes": [
            "A",
            "B",
            "C",
            "D"
          ],
          "enum": "GrupoPaisPortaria132Enum",
          "readonly": true,
          "frente": true,
          "dica": "Derivado automaticamente do país pela tabela do Anexo I da Portaria 132/2016."
        },
        {
          "nome": "duracao_dias",
          "label": "Duração (dias — 7 a 20 se internacional)",
          "tipo": "numero",
          "min": 1,
          "obrigatorio": true,
          "frente": true,
          "dica": "Missão internacional: estritamente entre 7 e 20 dias (Portaria 132/2016 e Anexo V). Nacional: a partir de 1 dia."
        },
        {
          "nome": "fonte_recurso",
          "label": "Fonte de Recurso",
          "tipo": "select",
          "opcoes": [
            "capes",
            "fap",
            "contrapartida_ies",
            "internacional",
            "outra"
          ],
          "enum": "FonteRecursoEnum",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "valor_diaria_unitario",
          "label": "Valor Unitário da Diária",
          "tipo": "moeda",
          "frente": true,
          "dica": "Teto conforme Grupo A/B/C/D da Portaria 132/2016."
        },
        {
          "nome": "qtd_diarias",
          "label": "Quantidade de Diárias",
          "tipo": "numero",
          "min": 0,
          "step": 0.5,
          "frente": true
        },
        {
          "nome": "diarias_equivalentes_auxpe",
          "label": "Diárias Equivalentes AUXPE",
          "tipo": "numero",
          "step": 0.5,
          "readonly": true,
          "frente": true,
          "dica": "Calculado automaticamente (meia diária na ida e na volta = duração - 1)."
        },
        {
          "nome": "recebe_diaria_outra_fonte",
          "label": "Recebe Diária de Outra Fonte?",
          "tipo": "booleano",
          "frente": true,
          "dica": "Vedado acumular diárias de outra fonte (Portaria 132/2016 Art. 1º §1º e §2º)."
        },
        {
          "nome": "membro_comite_id",
          "label": "Membro do Comitê Gestor / Administrativo (UUID)",
          "tipo": "texto",
          "dica": "Obrigatório na missão custeada pelo Comitê Gestor: só membros ativos do Comitê Gestor ou do Comitê Administrativo (4.1 C.2). Sem ele, o nome do participante precisa ser o de um membro ativo."
        },
        {
          "nome": "declaracao_ausencia_parentesco",
          "label": "Declaração de Ausência de Parentesco (Decreto 7.203/2010)",
          "tipo": "booleano",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "ano",
          "label": "Ano de Referência",
          "tipo": "numero",
          "min": 2020,
          "max": 2040,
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
          "nome": "auxilio_deslocamento",
          "label": "Auxílio Deslocamento?",
          "tipo": "booleano"
        },
        {
          "nome": "seguro_viagem",
          "label": "Seguro Viagem?",
          "tipo": "booleano"
        },
        {
          "nome": "valor_passagens",
          "label": "Valor Passagens (R$)",
          "tipo": "moeda"
        },
        {
          "nome": "classe_tarifaria",
          "label": "Classe / Tarifa da Passagem",
          "tipo": "select",
          "opcoes": [
            {
              "valor": "economica_promocional",
              "label": "Econômica — tarifa promocional"
            }
          ],
          "dica": "Passagens só em classe econômica com tarifa promocional (4.1 C.2 / Manual AUXPE)."
        },
        {
          "nome": "valor_diarias",
          "label": "Valor Diárias (R$)",
          "tipo": "moeda"
        },
        {
          "nome": "valor_seguro",
          "label": "Valor Seguro Viagem (R$)",
          "tipo": "moeda"
        },
        {
          "nome": "valor_total",
          "label": "Valor Total (R$)",
          "tipo": "moeda",
          "frente": true
        },
        {
          "nome": "com_acordo",
          "label": "Vinculada a Acordo Formal?",
          "tipo": "booleano"
        },
        {
          "nome": "acordo_id",
          "label": "Acordo Vinculado (UUID)",
          "tipo": "texto",
          "visivelQuando": {
            "campo": "com_acordo",
            "valor": "true"
          }
        },
        {
          "nome": "descricao",
          "label": "Objetivos e Atividades da Missão",
          "tipo": "area",
          "largo": true
        },
        {
          "nome": "origem_registro",
          "label": "Origem do Registro",
          "tipo": "select",
          "opcoes": [
            "MANUAL_EXTERNO",
            "SISTEMA_PEDIDOS"
          ]
        },
        {
          "nome": "arquivo_id",
          "label": "Relatório / Comprovantes da Missão (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true
        },
        {
          "nome": "afastamento_arquivo_id",
          "label": "Portaria / Ato de Afastamento com Ônus CAPES (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true,
          "obrigatorioQuando": {
            "campo": "fonte_recurso",
            "valor": "capes"
          },
          "dica": "Obrigatório para missões custeadas pela CAPES (Portaria 8/2018 art. 16 §1º)."
        },
        {
          "nome": "seguro_cortesia",
          "label": "Seguro Viagem Cortesia? (vedado — deve ser Não)",
          "tipo": "booleano",
          "semVazio": true,
          "dica": "Declara que não foi contratado seguro-cortesia vedado (ck_missoes_sem_seguro_cortesia)."
        },
        {
          "nome": "moeda_diaria",
          "label": "Moeda da Diária",
          "tipo": "select",
          "opcoes": [
            "USD",
            "EUR",
            "GBP",
            "CHF",
            "CAD",
            "AUD",
            "JPY",
            "BRL"
          ]
        },
        {
          "nome": "taxa_conversao_bc",
          "label": "Taxa de Conversão (PTAX / Banco Central / BB)",
          "tipo": "numero",
          "step": 0.0001,
          "min": 0,
          "dica": "Consultada automaticamente via API PTAX do Banco Central conforme a moeda da diária (com fallback manual)."
        },
        {
          "nome": "continente",
          "label": "Continente",
          "tipo": "select",
          "enum": "RegiaoGeograficaEnum",
          "opcoes": [
            "AFRICA",
            "AMERICA_NORTE",
            "AMERICA_LATINA_CARIBE",
            "ASIA",
            "EUROPA",
            "OCEANIA"
          ],
          "dica": "Derivado automaticamente do país quando omitido."
        },
        {
          "nome": "formato",
          "label": "Formato da Missão",
          "tipo": "select",
          "enum": "FormatoMobilidadeEnum",
          "opcoes": [
            "presencial",
            "virtual",
            "hibrido"
          ],
          "frente": true
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
