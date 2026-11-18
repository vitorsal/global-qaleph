
/**
 * Taxonomia oficial das 7 Dimensões (Anexo III — Edital CAPES 13/2025):
 * D1 (diagIdx 0): governanca — Governança e compromisso institucional
 * D2 (diagIdx 1): cooperacao — Cooperação e visibilidade internacional
 * D3 (diagIdx 2): curriculo — Internacionalização do currículo (IoC)
 * D4 (diagIdx 3): casa — Internacionalização em casa (IaH)
 * D5 (diagIdx 4): mobilidade — Mobilidade acadêmica internacional
 * D6 (diagIdx 5): producao — Produção intelectual internacionalizada
 * D7 (diagIdx 6): setor-nao-academico — Ações com setor não acadêmico
 */
(function () {
  'use strict';

  const CAMPO_INSTITUICOES = {
    tipo: 'pares',
    label: 'Instituições parceiras',
    span: 3,
    rotuloA: 'Instituição',
    rotuloB: 'País',
    rotuloMais: 'Acrescentar instituição',
    campoA: 'instituicao',
    campoB: 'pais',
    dica: '',
  };

  const CAMPO_PAIS = { label: 'País', lista: 'paises', dica: '', span: 2 };

  const OBJETO_COTUTELA = [
    { valor: 'cotutela', label: 'Cotutela de tese' },
    { valor: 'dupla_titulacao', label: 'Dupla titulação' },
  ];

  const FOMENTO_ORIGEM = [
    { valor: 'nacional', label: 'Nacional' },
    { valor: 'internacional', label: 'Internacional' },
    { valor: 'ambos', label: 'Nacional e internacional' },
  ];

  const CAMPO_INICIO = { tipo: 'data', label: 'Data de início', dica: '', span: 2 };
  const CAMPO_FIM = { tipo: 'data', label: 'Data de fim', dica: '', span: 2 };

  const OBJETO_CONVENIO = [
    { valor: 'cotutela',            label: 'Cotutela de tese de doutorado' },
    { valor: 'dupla_titulacao',     label: 'Dupla titulação' },
    { valor: 'projeto_cooperacao',  label: 'Projeto de cooperação internacional' },
    { valor: 'rede_pesquisa',       label: 'Rede de pesquisa internacional' },
    { valor: 'pesquisa',            label: 'Pesquisa conjunta' },
    { valor: 'mobilidade_docente',  label: 'Mobilidade docente' },
    { valor: 'mobilidade_discente', label: 'Mobilidade discente' },
    { valor: 'convenio_estagio',    label: 'Estágio internacional' },
    { valor: 'outro',               label: 'Outro' },
  ];

  window.CGT_DIMENSOES = [
    {
      num: 1,
      slug: 'governanca',
      nome: 'Governança e compromisso institucional',
      icone: 'fi-rr-bank',
      resumo: 'Apoio institucional para realizar e institucionalizar a internacionalização: '
            + 'planos estratégicos, regulamentos, e a alocação de estrutura e equipe para a '
            + 'unidade de relações internacionais.',
      diagIdx: 0,
      diagCampos: [
        { campo: 'governanca_institucional', label: 'Governança institucional' },
        { campo: 'infraestrutura',           label: 'Estrutura de relações internacionais' },
        { campo: 'pdi',                      label: 'Plano de Desenvolvimento Institucional' },
        { campo: 'termo_adesao',             label: 'Termo de Adesão' },
        { campo: 'natureza_juridica',        label: 'Natureza jurídica' },
        { campo: 'cnpj',                     label: 'CNPJ' },
        { campo: 'dirigente_maximo',         label: 'Dirigente máximo' },
        { campo: 'porte_ppgs',               label: 'PPGs recomendados pela CAPES' },
      ],
      blocos: [
        {
          colecao: 'plano_acao_pei',
          titulo: 'Planos Estratégicos (PEI / PDI)',
          singular: 'Plano Estratégico de Internacionalização (PEI / PDI)',
          colunas: [
            { campo: 'ies', label: 'IES' },
            { campo: 'papel', label: 'Papel', tipo: 'badge' },
            { campo: 'status', label: 'Status do PEI', tipo: 'badge' },
            { campo: 'data_envio', label: 'Envio / Vigência', tipo: 'data' },
            { campo: 'arquivo', label: 'Documento', tipo: 'link' },
          ],
          cadastro: {
            titulo: 'plano estratégico de internacionalização (PEI)',
            derivar: 'papelDaIes',
            exclusivo: true,
            campos: [
              'ies', 'status', 'ato_normativo',
              'data_envio', 'ano_inicio', 'ano_fim', 'arquivo', 'link_publico',
              'eixos', 'metas_resumo'
            ],
            obrigatorios: ['ies', 'status'],
            ajustes: {
              ies: {
                tipo: 'select',
                label: 'IES da rede',
                opcoes: [],
                span: 3,
                colSpan: 6,
                dica: 'Instituição de Ensino Superior da rede'
              },
              status: {
                tipo: 'select',
                label: 'Status de aprovação',
                opcoes: [
                  { valor: 'Publicado e integrado ao PDI', label: 'Publicado e integrado ao PDI' },
                  { valor: 'Publicado (aguardando integração ao PDI)', label: 'Publicado (aguardando integração ao PDI)' },
                  { valor: 'Em elaboração', label: 'Em elaboração' },
                  { valor: 'Não possui', label: 'Não possui' },
                ],
                span: 3,
                colSpan: 6,
                dica: 'Estágio formal de publicação e integração do plano ao PDI conforme Edital CAPES-Global.Edu.'
              },
              ato_normativo: {
                tipo: 'texto',
                label: 'Ato normativo / Resolução de aprovação',
                placeholder: 'Ex: Resolução CONSUNI nº 14/2025 ou Portaria Reitoria nº 203',
                span: 6,
                colSpan: 12,
                obrigatorioQuando: {
                  campo: 'status',
                  valores: ['Publicado e integrado ao PDI', 'Publicado (aguardando integração ao PDI)'],
                },
                dica: 'Número e ano da resolução, portaria ou ato normativo que formalizou a aprovação (obrigatório quando publicado).'
              },
              data_envio: {
                tipo: 'data',
                label: 'Data de aprovação / publicação',
                span: 3,
                colSpan: 6,
                obrigatorioQuando: {
                  campo: 'status',
                  valores: ['Publicado e integrado ao PDI', 'Publicado (aguardando integração ao PDI)'],
                },
                dica: 'Data de aprovação ou publicação oficial do plano (DD/MM/AAAA).'
              },
              ano_inicio: {
                tipo: 'select',
                label: 'Ano de início da vigência',
                opcoes: [2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030].map(function (a) { return { valor: String(a), label: String(a) }; }),
                span: 2,
                colSpan: 3,
                obrigatorioQuando: {
                  campo: 'status',
                  valores: ['Publicado e integrado ao PDI', 'Publicado (aguardando integração ao PDI)'],
                },
              },
              ano_fim: {
                tipo: 'select',
                label: 'Ano de término da vigência',
                opcoes: [2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035].map(function (a) { return { valor: String(a), label: String(a) }; }),
                span: 2,
                colSpan: 3,
                obrigatorioQuando: {
                  campo: 'status',
                  valores: ['Publicado e integrado ao PDI', 'Publicado (aguardando integração ao PDI)'],
                },
              },
              arquivo: {
                tipo: 'arquivo',
                label: 'Arquivo do PEI / PDI (PDF)',
                span: 3,
                colSpan: 6,
                accept: 'application/pdf',
                dicaArquivo: 'PDF, até 10 MB',
                dica: 'Arquivo PDF do PEI / PDI'
              },
              link_publico: {
                tipo: 'url',
                label: 'Link público / Repositório institucional',
                placeholder: 'https://...',
                span: 3,
                colSpan: 6,
              },
              eixos: {
                tipo: 'checklist',
                label: 'Eixos contemplados no plano',
                itens: [
                  { valor: 'mobilidade', label: 'Mobilidade acadêmica' },
                  { valor: 'redes_pesquisa', label: 'Redes de pesquisa e cooperação' },
                  { valor: 'dupla_titulacao', label: 'Dupla titulação / Cotutela' },
                  { valor: 'casa_idiomas', label: 'Internacionalização em casa e idiomas' },
                  { valor: 'visitantes', label: 'Pesquisadores visitantes' },
                  { valor: 'producao_conjunta', label: 'Produção científica conjunta' }
                ],
                span: 6,
                colSpan: 12,
                obrigatorioQuando: {
                  campo: 'status',
                  valores: ['Publicado e integrado ao PDI', 'Publicado (aguardando integração ao PDI)'],
                },
                dica: 'Selecione as prioridades e eixos estratégicos contemplados no plano submetido à CAPES.'
              },
              metas_resumo: {
                tipo: 'area',
                label: 'Principais metas e indicadores de internacionalização',
                placeholder: 'Resumo das principais metas pactuadas no plano...',
                span: 6,
                colSpan: 12,
                maxlength: 1000,
                rows: 5,
              }
            },
          },
        },
        {
          colecao: 'governanca_ies',
          titulo: 'Infraestrutura e Recursos por IES',
          singular: 'Infraestrutura Institucional da IES',
          campoData: 'ano',
          colunas: [
            { campo: 'ies', label: 'IES' },
            { campo: 'ano', label: 'Ano' },
            { campo: 'unidade_ri', label: 'Unidade de RI', tipo: 'badge' },
            { campo: 'centro_linguistico', label: 'Centro linguístico', tipo: 'badge' },
            { campo: 'recursos', label: 'Recursos' },
          ],
          cadastro: {
            titulo: 'governança da IES no ano',
            exclusivo: true,
            campos: [
              'ies', 'ano',
              'unidade_ri', 'centro_linguistico', 'sem_recursos', 'recursos',
              'unidade_ri_arquivo', 'centro_linguistico_arquivo', 'recursos_arquivo',
              'recursos_descricao',
              'ppgs_nota_5', 'ppgs_nota_6', 'ppgs_nota_7',
              'observacoes'
            ],
            obrigatorios: ['ies', 'ano', 'unidade_ri', 'centro_linguistico'],
            ajustes: {
              ies: {
                secao: 'Identificação',
                tipo: 'select',
                label: 'IES da rede',
                span: 3,
                colSpan: 6,
                opcoes: [],
                dica: 'Instituição participante da rede',
              },
              ano: {
                tipo: 'numero',
                min: 2000,
                step: 1,
                label: 'Ano de referência',
                span: 3,
                colSpan: 6,
                dica: 'Até 2025 entra no diagnóstico; de 2026 em diante, no acompanhamento.',
              },
              unidade_ri: {
                secao: 'Estrutura organizacional e recursos',
                tipo: 'select',
                span: 3,
                colSpan: 6,
                label: 'Unidade de RI no organograma da IES',
                opcoes: [
                  { valor: 'sim', label: 'Sim' },
                  { valor: 'nao', label: 'Não' },
                ],
              },
              centro_linguistico: {
                tipo: 'select',
                label: 'Centro de capacitação linguística',
                span: 3,
                colSpan: 6,
                opcoes: [
                  { valor: 'sim', label: 'Sim' },
                  { valor: 'nao', label: 'Não' },
                ],
              },
              sem_recursos: {
                tipo: 'checkbox',
                span: 6,
                colSpan: 12,
                largo: true,
                label: 'A instituição não possui recursos e infraestrutura disponíveis para internacionalização',
              },
              recursos: {
                tipo: 'checklist',
                label: 'Recursos e infraestrutura disponíveis',
                span: 6,
                colSpan: 12,
                largo: true,
                dica: 'Marque os recursos e infraestruturas disponíveis na instituição neste ano.',
                itens: [
                  { valor: 'escritorio_ri', label: 'Escritório de Internacionalização' },
                  { valor: 'laboratorio_linguas', label: 'Laboratório de línguas' },
                  { valor: 'centro_apoio', label: 'Centro de apoio a estrangeiros' },
                  { valor: 'coil', label: 'Collaborative Online International Learning (COIL)' },
                  { valor: 'plataformas', label: 'Plataformas e ferramentas para intercâmbio' },
                  { valor: 'repositorios', label: 'Repositórios e acesso a base de dados internacionais' },
                  { valor: 'prog_mobilidade', label: 'Programas de mobilidade internacional ofertados pela IES/IP' },
                  { valor: 'delegacoes', label: 'Programas de apoio a delegações internacionais' },
                  { valor: 'imersao', label: 'Atividades de imersão cultural' },
                  { valor: 'boas_vindas', label: 'Materiais de boas-vindas e instrucionais para estrangeiros' },
                ],
              },
              unidade_ri_arquivo: {
                secao: 'Documentação comprobatória e perfil de PPGs',
                tipo: 'arquivo',
                label: 'PDF do organograma ou ato de criação da unidade',
                span: 2,
                colSpan: 4,
                dicaArquivo: 'PDF, até 10 MB',
              },
              centro_linguistico_arquivo: {
                tipo: 'arquivo',
                label: 'PDF do ato de criação / termo do centro linguístico',
                span: 2,
                colSpan: 4,
                dicaArquivo: 'PDF, até 10 MB',
              },
              recursos_arquivo: {
                tipo: 'arquivo',
                label: 'PDF comprobatório dos recursos / regulamento',
                span: 2,
                colSpan: 4,
                dicaArquivo: 'PDF, até 10 MB',
              },
              recursos_descricao: {
                tipo: 'area',
                label: 'Descrição dos recursos e infraestrutura',
                span: 6,
                colSpan: 12,
                largo: true,
                dica: 'Descreva os recursos e infraestruturas marcados.',
              },
              ppgs_nota_5: { tipo: 'numero', min: 0, step: 1, placeholder: '0', label: 'Quantidade de PPGs nota 5', span: 2, colSpan: 4 },
              ppgs_nota_6: { tipo: 'numero', min: 0, step: 1, placeholder: '0', label: 'Quantidade de PPGs nota 6', span: 2, colSpan: 4 },
              ppgs_nota_7: { tipo: 'numero', min: 0, step: 1, placeholder: '0', label: 'Quantidade de PPGs nota 7', span: 2, colSpan: 4 },
              observacoes: { tipo: 'area', label: 'Observações', span: 6, colSpan: 12, largo: true },
            },
          },
        },
        {
          colecao: 'compartilhamento_infraestrutura',
          titulo: 'Compartilhamento de Infraestrutura entre IES (Edital 7.2.II)',
          singular: 'Compartilhamento de Infraestrutura',
          campoData: 'ano',
          colunas: [
            { campo: 'ies_cedente_id', label: 'IES Cedente' },
            { campo: 'ies_beneficiaria_id', label: 'IES Beneficiária' },
            { campo: 'tipo_infraestrutura', label: 'Tipo', tipo: 'badge' },
            { campo: 'qtd_beneficiarios', label: 'Beneficiários' },
            { campo: 'ano', label: 'Ano' },
          ],
          cadastro: {
            titulo: 'compartilhamento de infraestrutura entre IES',
            exclusivo: true,
            campos: [
              'ies_cedente_id', 'ies_beneficiaria_id', 'tipo_infraestrutura',
              'tema_id', 'qtd_beneficiarios', 'ano', 'descricao_uso', 'evidencia_arquivo_id',
            ],
            obrigatorios: ['ies_cedente_id', 'ies_beneficiaria_id', 'tipo_infraestrutura'],
            ajustes: {
              ies_cedente_id: { tipo: 'select', opcoes: [], label: 'IES Cedente', colSpan: 4 },
              ies_beneficiaria_id: { tipo: 'select', opcoes: [], label: 'IES Beneficiária', colSpan: 4 },
              tipo_infraestrutura: {
                tipo: 'select',
                label: 'Tipo de Infraestrutura',
                colSpan: 4,
                opcoes: [
                  { valor: 'laboratorio_pesquisa', label: 'Laboratório de Pesquisa' },
                  { valor: 'escritorio_ri', label: 'Escritório de Relações Internacionais (RI)' },
                  { valor: 'centro_idiomas', label: 'Centro de Idiomas' },
                  { valor: 'plataforma_coil', label: 'Plataforma COIL / Ambiente Virtual' },
                  { valor: 'repositorio_dados', label: 'Repositório de Dados / Biblioteca' },
                  { valor: 'acolhimento_estrangeiros', label: 'Estrutura de Acolhimento' },
                ],
              },
              qtd_beneficiarios: { tipo: 'numero', min: 0, label: 'Qtd. Beneficiários', colSpan: 4 },
              ano: { tipo: 'numero', label: 'Ano de Referência', colSpan: 4 },
              descricao_uso: { tipo: 'area', label: 'Descrição do Uso Compartilhado', colSpan: 12, largo: true },
              evidencia_arquivo_id: { tipo: 'arquivo', label: 'Evidência (PDF)', colSpan: 12 },
            },
          },
        },
        {
          colecao: 'governanca',
          titulo: 'Matriz de Governança & Comitês',
          singular: 'Plano de Governança da Rede',
          formato: 'texto',
          campos: [
            { campo: 'responsabilidades_comite_gestor', label: 'Responsabilidades do Comitê Gestor' },
            { campo: 'responsabilidades_comite_administrativo', label: 'Responsabilidades do Comitê Administrativo' },
            { campo: 'responsabilidades_coordenadores_tema', label: 'Responsabilidades dos Coordenadores de Temas Estratégicos' },
            { campo: 'estrategias', label: 'Estratégias de inclusão, redução de assimetrias, gestão e compartilhamento' },
            { campo: 'estrategias_comunicacao_divulgacao', label: 'Estratégias para comunicação e divulgação' },
            { campo: 'controle_monitoramento', label: 'Controle e monitoramento' },
            { campo: 'gestao_riscos_estrategia', label: 'Estratégia de gestão de riscos' },
            { campo: 'justificativa_composicao_rede', label: 'Justificativa da composição da Rede' },
            { campo: 'distribuicao_equitativa', label: 'Distribuição equitativa de recursos' },
          ],
          cadastro: {
            titulo: 'Plano de Governança da Rede',
          },
        },
        {
          colecao: 'riscos',
          titulo: 'Registro de Riscos e Estratégias de Mitigação',
          singular: 'Risco Institucional',
          colunas: [
            { campo: 'titulo', label: 'Risco Mapeado' },
            { campo: 'categoria', label: 'Categoria', tipo: 'badge' },
            { campo: 'probabilidade', label: 'Probabilidade', tipo: 'badge' },
            { campo: 'impacto', label: 'Impacto', tipo: 'badge' },
            { campo: 'responsavel', label: 'Responsável' },
            { campo: 'status', label: 'Status', tipo: 'badge' },
            { campo: 'mitigacao', label: 'Estratégia de Mitigação' },
          ],
          cadastro: {
            titulo: 'risco da governança da Rede',
          },
        },
        {
          colecao: 'comunicacao',
          titulo: 'Comunicação e Divulgação Multilíngue',
          singular: 'Ação de Comunicação e Divulgação',
          vazioDica: 'uma publicação ou ação de divulgação da Rede (notícia, matéria, post, podcast, etc.)',
          campoData: 'data',
          colunas: [
            { campo: 'data', label: 'Data', tipo: 'data' },
            { campo: 'titulo', label: 'Publicação / Ação' },
            { campo: 'tipo', label: 'Tipo', tipo: 'badge' },
            { campo: 'canal', label: 'Canal' },
            { campo: 'ies', label: 'IES' },
            { campo: 'idioma', label: 'Idioma', tipo: 'badge' },
            { campo: 'cita_capes', label: 'Cita CAPES', tipo: 'sim_nao' },
            { campo: 'link', label: 'Link', tipo: 'link' },
          ],
          cadastro: {
            titulo: 'ação de comunicação e divulgação',
          },
        },
        {
          colecao: 'marcos_governanca',
          titulo: 'Marcos de Governança & Entregas CAPES',
          singular: 'Marco de Governança',
          vazioDica: 'um marco obrigatório do Edital 13/2025 (ex.: Ata Inicial de 60 dias, Relatórios Anuais)',
          colunas: [
            { campo: 'tipo_marco', label: 'Marco', tipo: 'badge' },
            { campo: 'data_limite_capes', label: 'Prazo CAPES', tipo: 'data' },
            { campo: 'data_entrega_efetiva', label: 'Entrega Efetiva', tipo: 'data' },
            { campo: 'status_entrega', label: 'Status', tipo: 'badge' },
            { campo: 'percentual_cumprimento_metas', label: 'Metas (%)' },
          ],
          cadastro: {
            titulo: 'marco de governança',
          },
        },
      ],
    },

    {
      num: 2,
      slug: 'cooperacao',
      nome: 'Cooperação e visibilidade internacional',
      icone: 'fi-rr-globe',
      resumo: 'Parcerias entre instituições, projetos conjuntos, participação em redes de '
            + 'pesquisa e em bancas e eventos internacionais — e a visibilidade que a Rede '
            + 'constrói a partir disso.',
      diagIdx: 1,
      diagCampos: [
        { campo: 'cotutela_dupla_titulacao',          label: 'Cotutela e dupla titulação' },
        { campo: 'projetos_cooperacao_internacional', label: 'Projetos de cooperação internacional' },
        { campo: 'outras_redes',                      label: 'Participação em outras redes' },
      ],
      blocos: [
        {
          colecao: 'convenios',
          titulo: 'Acordos e convênios internacionais',
          campoData: 'data_inicio',
          sempreBusca: true,
          colapsavel: true,
          colapsadoPadrao: true,
          derivar: 'convenioCooperacao',
          colunas: [
            { campo: 'nome_parceiro', label: 'Parceiro' },
            { campo: 'pais', label: 'País' },
            { campo: 'descricao', label: 'Objeto' },
            { campo: 'instituicao_id', label: 'IES' },
            { campo: 'tipo_parceria', label: 'Tipo', tipo: 'badge' },
            { campo: 'finalidade', label: 'Finalidade', tipo: 'badge' },
            { campo: 'data_inicio', label: 'Início', tipo: 'data' },
            { campo: 'data_fim', label: 'Fim', tipo: 'data' },
            { campo: 'status', label: 'Status', tipo: 'badge' },
          ],
          cadastro: {
            titulo: 'acordo / convênio',
            exclusivo: true,
            campos: [
              'instituicao_id',
              'nome_parceiro',
              'pais',
              'nivel_abrangencia',
              'is_parceiro_nao_academico',
              'finalidade',
              'ppg_id',
              'tipo_titulacao',
              'qtd_alunos_beneficiados',
              'tema_id',
              'data_inicio',
              'data_fim',
              'status',
              'descricao',
              'arquivo_id'
            ],
            obrigatorios: ['instituicao_id', 'nome_parceiro', 'pais', 'finalidade', 'data_inicio'],
            ajustes: {
              instituicao_id: {
                tipo: 'select',
                label: 'IES da rede',
                placeholder: 'Selecione a IES…',
                span: 2,
                colSpan: 6,
                dica: 'Sigla da IES participante da rede'
              },
              nome_parceiro: {
                tipo: 'texto',
                label: 'Nome do parceiro internacional',
                placeholder: 'Ex: Universidad de Buenos Aires',
                span: 4,
                colSpan: 6,
                dica: 'Instituição conveniada internacional'
              },
              pais: {
                tipo: 'select',
                label: 'País',
                placeholder: 'Selecione o país…',
                lista: 'paises',
                span: 3,
                colSpan: 6,
                dica: 'País do parceiro (região geográfica e BRICS derivados automaticamente)'
              },
              nivel_abrangencia: {
                tipo: 'select',
                label: 'Nível de Abrangência',
                span: 3,
                colSpan: 6,
                opcoes: [
                  { valor: 'institucional', label: 'Institucional (Guarda-chuva da IES)' },
                  { valor: 'ppg', label: 'Específico de PPG' },
                  { valor: 'rede_tematica', label: 'Rede / Tema Estratégico' },
                ],
                dica: 'Alcance institucional do acordo'
              },
              is_parceiro_nao_academico: {
                tipo: 'checkbox',
                label: 'Parceiro não acadêmico (empresa, governo, ONG, etc.)',
                span: 3,
                colSpan: 6,
                dica: 'Marque se o parceiro não for uma universidade/ICT'
              },
              tipo_parceria: {
                tipo: 'select',
                label: 'Tipo de parceria',
                placeholder: 'Selecione o tipo de parceria…',
                opcoes: [
                  { valor: 'ACADEMICA_CIENTIFICA', label: 'Acadêmica / Científica' },
                  { valor: 'MULTISSETORIAL_INOVACAO', label: 'Multissetorial / Inovação' },
                ],
                span: 3,
                colSpan: 6,
                dica: 'Categoria oficial do instrumento de cooperação'
              },
              finalidade: {
                tipo: 'select',
                label: 'Finalidade / Natureza do Acordo',
                placeholder: 'Selecione a finalidade…',
                opcoes: [
                  { valor: 'COTUTELA_DUPLA_TITULACAO', label: 'Cotutela / Dupla Titulação' },
                  { valor: 'MOBILIDADE', label: 'Mobilidade' },
                  { valor: 'PESQUISA_CONJUNTA', label: 'Pesquisa Conjunta' },
                  { valor: 'REDES_CONSORCIOS', label: 'Redes e Consórcios' },
                  { valor: 'OUTRO', label: 'Outro' },
                ],
                span: 3,
                colSpan: 6,
                dica: 'Taxonomia detalhada preservada para a finalidade do acordo'
              },
              ppg_id: {
                tipo: 'select',
                label: 'Programa de Pós-Graduação (PPG)',
                placeholder: 'Selecione o PPG vinculado…',
                opcoes: [],
                visivelQuando: { campo: 'finalidade', valor: 'COTUTELA_DUPLA_TITULACAO' },
                obrigatorioQuando: { campo: 'finalidade', valor: 'COTUTELA_DUPLA_TITULACAO' },
                span: 2,
                colSpan: 4,
                dica: 'PPG participante da cotutela ou dupla titulação'
              },
              tipo_titulacao: {
                tipo: 'select',
                label: 'Tipo de Titulação',
                placeholder: 'Selecione o tipo…',
                opcoes: [
                  { valor: 'COTUTELA', label: 'Cotutela' },
                  { valor: 'DUPLA_TITULACAO', label: 'Dupla Titulação' },
                ],
                visivelQuando: { campo: 'finalidade', valor: 'COTUTELA_DUPLA_TITULACAO' },
                obrigatorioQuando: { campo: 'finalidade', valor: 'COTUTELA_DUPLA_TITULACAO' },
                span: 2,
                colSpan: 4,
                dica: 'Modalidade da titulação conjunta'
              },
              qtd_alunos_beneficiados: {
                tipo: 'numero',
                label: 'Qtd. Alunos Beneficiados',
                min: 0,
                step: 1,
                placeholder: '0',
                visivelQuando: { campo: 'finalidade', valor: 'COTUTELA_DUPLA_TITULACAO' },
                obrigatorioQuando: { campo: 'finalidade', valor: 'COTUTELA_DUPLA_TITULACAO' },
                span: 2,
                colSpan: 4,
                dica: 'Total de discentes beneficiados'
              },
              tema_id: {
                tipo: 'select',
                label: 'Tema estratégico',
                placeholder: 'Selecione o tema estratégico (opcional)…',
                span: 3,
                colSpan: 4,
                dica: 'Tema estratégico da rede associado'
              },
              data_inicio: {
                tipo: 'data',
                label: 'Data de início',
                span: 3,
                colSpan: 4,
                dica: 'Início da vigência'
              },
              data_fim: {
                tipo: 'data',
                label: 'Data de fim',
                span: 3,
                colSpan: 4,
                dica: 'Deixe em branco se a vigência for indeterminada'
              },
              status: {
                tipo: 'select',
                label: 'Status',
                opcoes: [
                  { valor: 'ativo', label: 'Ativo' },
                  { valor: 'em_negociacao', label: 'Em negociação' },
                  { valor: 'encerrado', label: 'Encerrado' },
                ],
                span: 3,
                colSpan: 4,
              },
              descricao: {
                tipo: 'area',
                label: 'Objeto / Descrição resumida',
                placeholder: 'Descreva resumidamente os objetivos e escopo do acordo de cooperação…',
                colSpan: 12,
                largo: true,
                dica: 'Descrição do objeto do instrumento'
              }
            }
          },
        },
        {
          colecao: 'bancas_internacionais',
          titulo: 'Bancas com Participação Internacional',
          singular: 'Banca Internacional',
          campoData: 'data_defesa',
          colapsavel: true,
          colapsadoPadrao: true,
          colunas: [
            { campo: 'ppg_id', label: 'PPG' },
            { campo: 'nivel', label: 'Nível', tipo: 'badge' },
            { campo: 'discente_nome', label: 'Discente' },
            { campo: 'membro_estrangeiro_nome', label: 'Membro Estrangeiro' },
            { campo: 'ies_estrangeira', label: 'IES Estrangeira' },
            { campo: 'pais_estrangeiro', label: 'País' },
            { campo: 'data_defesa', label: 'Data', tipo: 'data' },
            { campo: 'formato', label: 'Formato', tipo: 'badge' },
            { campo: 'tipo_participacao', label: 'Participação', tipo: 'badge' },
          ],
          cadastro: {
            titulo: 'Banca com Participação Internacional',
            exclusivo: true,
            campos: [
              'ppg_id', 'nivel', 'titulo_trabalho',
              'discente_nome', 'membro_estrangeiro_nome',
              'ies_estrangeira', 'pais_estrangeiro',
              'data_defesa', 'formato', 'tipo_participacao',
              'tema_id', 'arquivo_id',
            ],
            obrigatorios: [
              'ppg_id', 'nivel', 'titulo_trabalho',
              'discente_nome', 'membro_estrangeiro_nome',
              'ies_estrangeira', 'pais_estrangeiro',
              'data_defesa', 'formato',
            ],
            ajustes: {
              ppg_id: { tipo: 'select', opcoes: [], label: 'Programa de Pós-Graduação (PPG)', colSpan: 8, placeholder: 'Selecione o PPG…' },
              nivel: {
                tipo: 'select', label: 'Nível', colSpan: 4,
                opcoes: [
                  { valor: 'Mestrado', label: 'Mestrado' },
                  { valor: 'Doutorado', label: 'Doutorado' },
                ],
              },
              titulo_trabalho: { tipo: 'texto', label: 'Título do Trabalho', colSpan: 12, largo: true },
              discente_nome: { tipo: 'texto', label: 'Nome do Discente', colSpan: 6 },
              membro_estrangeiro_nome: { tipo: 'texto', label: 'Membro Estrangeiro da Banca', colSpan: 6 },
              ies_estrangeira: { tipo: 'texto', label: 'IES Estrangeira', colSpan: 6 },
              pais_estrangeiro: { tipo: 'select', lista: 'paises', opcoes: [], label: 'País da IES Estrangeira', colSpan: 6, placeholder: 'Selecione o país…' },
              data_defesa: { tipo: 'data', label: 'Data da Defesa', colSpan: 6 },
              formato: {
                tipo: 'select', label: 'Formato', colSpan: 6,
                opcoes: [
                  { valor: 'Presencial', label: 'Presencial' },
                  { valor: 'Remota / Videoconferência', label: 'Remota / Videoconferência' },
                  { valor: 'Híbrida', label: 'Híbrida' },
                ],
              },
              tipo_participacao: {
                tipo: 'select', label: 'Tipo de Participação', colSpan: 6,
                opcoes: [
                  { valor: 'examinador_externo', label: 'Examinador Externo' },
                  { valor: 'coorientador_estrangeiro', label: 'Coorientador Estrangeiro' },
                  { valor: 'presidente_convidado', label: 'Presidente Convidado' },
                ],
              },
            },
          },
        },
        {
          colecao: 'projetos_cooperacao',
          titulo: 'Projetos de Cooperação Internacional (Anexo III 6.2.4)',
          singular: 'Projeto de Cooperação Internacional',
          campoData: 'data_inicio',
          colunas: [
            { campo: 'instituicao_id', label: 'IES' },
            { campo: 'nome_projeto', label: 'Projeto' },
            { campo: 'fomento', label: 'Fomento', tipo: 'badge' },
            { campo: 'ies_estrangeira_parceira', label: 'IES Estrangeira' },
            { campo: 'pais_parceiro', label: 'País' },
            { campo: 'status', label: 'Status', tipo: 'badge' },
          ],
          cadastro: {
            titulo: 'Projeto de Cooperação Internacional',
            exclusivo: true,
            campos: [
              'instituicao_id', 'ppg_id', 'tema_id', 'nome_projeto', 'fomento',
              'ies_estrangeira_parceira', 'pais_parceiro', 'data_inicio',
              'data_assinatura', 'data_fim', 'status', 'valor_captado', 'moeda',
              'ano', 'descricao', 'arquivo_id',
            ],
            obrigatorios: ['instituicao_id', 'nome_projeto', 'fomento', 'ies_estrangeira_parceira'],
            ajustes: {
              instituicao_id: { tipo: 'select', opcoes: [], label: 'IES Executora', colSpan: 4 },
              ppg_id: { tipo: 'select', opcoes: [], label: 'PPG Vinculado', colSpan: 4 },
              fomento: {
                tipo: 'select',
                label: 'Origem do Fomento',
                colSpan: 4,
                opcoes: FOMENTO_ORIGEM,
              },
              nome_projeto: { tipo: 'texto', label: 'Nome do Projeto', colSpan: 12, largo: true },
              ies_estrangeira_parceira: { tipo: 'texto', label: 'IES Estrangeira Parceira', colSpan: 6 },
              pais_parceiro: { tipo: 'select', lista: 'paises', opcoes: [], label: 'País Parceiro', colSpan: 6 },
              data_inicio: { tipo: 'data', label: 'Data de Início', colSpan: 4 },
              data_assinatura: { tipo: 'data', label: 'Data de Assinatura', colSpan: 4 },
              data_fim: { tipo: 'data', label: 'Data de Fim', colSpan: 4 },
              status: {
                tipo: 'select',
                label: 'Status',
                colSpan: 4,
                opcoes: [
                  { valor: 'em_negociacao', label: 'Em negociação' },
                  { valor: 'ativo', label: 'Ativo' },
                  { valor: 'concluido', label: 'Concluído' },
                  { valor: 'suspenso', label: 'Suspenso' },
                ],
              },
              valor_captado: { tipo: 'moeda', label: 'Valor Captado', colSpan: 4 },
              moeda: { tipo: 'texto', label: 'Moeda', colSpan: 4, placeholder: 'BRL' },
              descricao: { tipo: 'area', label: 'Descrição', colSpan: 12, largo: true },
            },
          },
        },
        {
          colecao: 'redes_internacionais',
          titulo: 'Redes e Consórcios Internacionais',
          singular: 'Rede ou Consórcio Internacional',
          campoData: 'ano_ingresso',
          colunas: [
            { campo: 'instituicao_id', label: 'IES' },
            { campo: 'nome_rede', label: 'Rede / Consórcio' },
            { campo: 'sigla', label: 'Sigla' },
            { campo: 'pais_sede', label: 'País Sede' },
            { campo: 'papel_ies', label: 'Papel', tipo: 'badge' },
            { campo: 'status', label: 'Status', tipo: 'badge' },
          ],
          cadastro: {
            titulo: 'Rede ou Consórcio Internacional',
            exclusivo: true,
            campos: [
              'instituicao_id', 'ppg_id', 'tema_id', 'nome_rede', 'sigla',
              'pais_sede', 'papel_ies', 'qtd_paises', 'ano_ingresso',
              'status', 'evidencia_arquivo_id',
            ],
            obrigatorios: ['instituicao_id', 'nome_rede', 'papel_ies'],
            ajustes: {
              instituicao_id: { tipo: 'select', opcoes: [], label: 'IES Participante', colSpan: 4 },
              ppg_id: { tipo: 'select', opcoes: [], label: 'PPG Vinculado', colSpan: 4 },
              papel_ies: {
                tipo: 'select',
                label: 'Papel da IES',
                colSpan: 4,
                opcoes: [
                  { valor: 'coordenadora', label: 'Coordenadora' },
                  { valor: 'membro_pleno', label: 'Membro Pleno' },
                  { valor: 'membro_associado', label: 'Membro Associado' },
                  { valor: 'observadora', label: 'Observadora' },
                ],
              },
              nome_rede: { tipo: 'texto', label: 'Nome da Rede / Consórcio', colSpan: 8 },
              sigla: { tipo: 'texto', label: 'Sigla', colSpan: 4 },
              pais_sede: { tipo: 'select', lista: 'paises', opcoes: [], label: 'País Sede', colSpan: 4 },
              qtd_paises: { tipo: 'numero', min: 1, label: 'Qtd. Países', colSpan: 4 },
              ano_ingresso: { tipo: 'numero', label: 'Ano de Ingresso', colSpan: 4 },
              status: {
                tipo: 'select',
                label: 'Status',
                colSpan: 4,
                opcoes: [
                  { valor: 'ativa', label: 'Ativa' },
                  { valor: 'inativa', label: 'Inativa' },
                ],
              },
              evidencia_arquivo_id: { tipo: 'arquivo', label: 'Comprovante de Adesão (PDF)', colSpan: 8 },
            },
          },
        },
        {
          colecao: 'visibilidade_internacional',
          titulo: 'Eventos no Exterior e Visibilidade Internacional',
          singular: 'Evento no Exterior / Marco de Visibilidade',
          campoData: 'data_evento',
          colunas: [
            { campo: 'instituicao_id', label: 'IES' },
            { campo: 'tipo_registro', label: 'Tipo', tipo: 'badge' },
            { campo: 'titulo', label: 'Título' },
            { campo: 'pais', label: 'País' },
            { campo: 'ano', label: 'Ano' },
          ],
          cadastro: {
            titulo: 'Evento no Exterior / Marco de Visibilidade Internacional',
            exclusivo: true,
            campos: [
              'instituicao_id', 'ppg_id', 'tema_id', 'tipo_registro', 'titulo',
              'entidade_organizadora', 'pais', 'cidade', 'data_evento', 'ano',
              'papel_participacao', 'publico_estimado', 'descricao', 'evidencia_arquivo_id',
            ],
            obrigatorios: ['instituicao_id', 'tipo_registro', 'titulo'],
            ajustes: {
              instituicao_id: { tipo: 'select', opcoes: [], label: 'IES Participante', colSpan: 4 },
              ppg_id: { tipo: 'select', opcoes: [], label: 'PPG Vinculado', colSpan: 4 },
              tipo_registro: {
                tipo: 'select',
                label: 'Tipo de Registro',
                colSpan: 4,
                opcoes: [
                  { valor: 'evento_exterior', label: 'Evento Internacional no Exterior' },
                  { valor: 'premio_internacional', label: 'Prêmio / Distinção Internacional' },
                  { valor: 'catedra_internacional', label: 'Cátedra Internacional' },
                  { valor: 'comite_editorial', label: 'Comitê Editorial Internacional' },
                  { valor: 'outro', label: 'Outro Marco de Visibilidade' },
                ],
              },
              titulo: { tipo: 'texto', label: 'Título do Evento / Marco', colSpan: 8 },
              entidade_organizadora: { tipo: 'texto', label: 'Entidade Organizadora / Concedente', colSpan: 4 },
              pais: { tipo: 'select', lista: 'paises', opcoes: [], label: 'País', colSpan: 4 },
              cidade: { tipo: 'texto', label: 'Cidade', colSpan: 4 },
              data_evento: { tipo: 'data', label: 'Data', colSpan: 4 },
              papel_participacao: { tipo: 'texto', label: 'Papel / Participação', colSpan: 6 },
              publico_estimado: { tipo: 'numero', min: 0, label: 'Público Estimado', colSpan: 6 },
              descricao: { tipo: 'area', label: 'Descrição', colSpan: 12, largo: true },
              evidencia_arquivo_id: { tipo: 'arquivo', label: 'Comprovante / Programação (PDF)', colSpan: 12 },
            },
          },
        },
      ],
    },

    {
      num: 3,
      slug: 'curriculo',
      nome: 'Internacionalização do currículo (IoC)',
      icone: 'fi-rr-book-alt',
      resumo: 'A dimensão internacional e intercultural dentro do currículo da pós: '
            + 'disciplinas em língua estrangeira, cursos de português para estrangeiros e '
            + 'perspectivas globais nas matrizes curriculares.',
      diagIdx: 2,
      diagCampos: [
        { campo: 'curriculo_lingua_estrangeira', label: 'Disciplinas em língua estrangeira' },
        { campo: 'periodos_apurados',            label: 'Períodos letivos apurados' },
      ],
      blocos: [

        {
          colecao: 'comunicacao_ppgs',
          titulo: 'Páginas dos PPGs em língua estrangeira',
          singular: 'Página do Programa de Pós-Graduação em Língua Estrangeira',
          colunas: [
            { campo: 'ppg', label: 'PPG' },
            { campo: 'ies', label: 'IES' },
            { campo: 'nota', label: 'Nota', tipo: 'numero' },
            { campo: 'idiomas', label: 'Idioma' },
            { campo: 'link', label: 'Link', tipo: 'link' },
            { campo: 'traducao_verificada_em', label: 'Data da verificação', tipo: 'data' },
          ],
          cadastro: {
            titulo: 'página de PPG em língua estrangeira',
          },
        },
        {
          colecao: 'curriculo_internacional',
          titulo: 'Disciplinas em língua estrangeira',
          singular: 'Disciplina em Língua Estrangeira',
          filtro: { campo: 'registro', valor: 'disciplina' },
          cadastro: {
            titulo: 'Disciplina em Língua Estrangeira',
            exclusivo: true,
            campos: ['instituicao_id', 'ppg_id', 'nome', 'idioma', 'ano_letivo', 'semestre', 'matriculados', 'tema_id', 'arquivo_id'],
            obrigatorios: ['instituicao_id', 'ppg_id', 'nome', 'idioma', 'ano_letivo', 'semestre', 'matriculados'],
            ajustes: {
              instituicao_id: { tipo: 'select', label: 'IES da Rede', span: 2, colSpan: 4, opcoes: [], placeholder: 'Selecione a IES…' },
              ppg_id: { tipo: 'select', label: 'Programa de Pós-Graduação (PPG)', span: 4, colSpan: 8, opcoes: [], placeholder: 'Selecione o PPG…' },
              nome: { span: 6, colSpan: 12, largo: true },
              idioma: {
                tipo: 'select',
                label: 'Idioma',
                span: 3,
                colSpan: 3,
                opcoes: [
                  { valor: 'Inglês', label: 'Inglês' },
                  { valor: 'Espanhol', label: 'Espanhol' },
                  { valor: 'Francês', label: 'Francês' },
                  { valor: 'Alemão', label: 'Alemão' },
                  { valor: 'Italiano', label: 'Italiano' },
                  { valor: 'Português (PLE)', label: 'Português (PLE)' },
                  { valor: 'Libras', label: 'Libras' },
                  { valor: 'Outro', label: 'Outro idioma' },
                ],
              },
              ano_letivo: { tipo: 'numero', label: 'Ano letivo', min: 2000, max: 2100, span: 3, colSpan: 3, placeholder: 'Ex.: 2026' },
              semestre: {
                tipo: 'select',
                label: 'Semestre',
                numerico: true,
                span: 3,
                colSpan: 3,
                opcoes: [
                  { valor: '1', label: '1º Semestre' },
                  { valor: '2', label: '2º Semestre' },
                ],
              },
              matriculados: { tipo: 'numero', label: 'Discentes matriculados', min: 0, span: 3, colSpan: 3 },
            },
          },
          colunas: [
            { campo: 'nome', label: 'Disciplina' },
            { campo: 'ppg_id', label: 'PPG' },
            { campo: 'idioma', label: 'Idioma' },
            { campo: 'ano_letivo', label: 'Ano', tipo: 'numero' },
            { campo: 'semestre', label: 'Semestre', tipo: 'numero' },
            { campo: 'matriculados', label: 'Matriculados', tipo: 'numero' },
          ],
        },
        {
          colecao: 'curriculo_internacional',
          titulo: 'Cursos e Iniciativas de Multilinguismo',
          singular: 'Curso / Atividade Formativa',
          filtro: { campo: 'registro', valor: 'curso' },
          cadastro: {
            titulo: 'Curso / Atividade Formativa',
            exclusivo: true,
            campos: ['instituicao_id', 'nome', 'tipo', 'data_inicio', 'docentes', 'discentes', 'tecnicos', 'tema_id', 'arquivo_id'],
            obrigatorios: ['instituicao_id', 'nome', 'tipo', 'data_inicio'],
            ajustes: {
              instituicao_id: { tipo: 'select', label: 'IES da Rede', opcoes: [], colSpan: 4, placeholder: 'Selecione a IES…' },
              nome: { span: 4, colSpan: 8, label: 'Nome da iniciativa / curso' },
              tipo: {
                tipo: 'select',
                label: 'Tipo',
                colSpan: 6,
                obrigatorio: true,
                opcoes: [
                  { valor: 'diversificacao_curricular', label: 'Diversificação Curricular' },
                  { valor: 'capacitacao_linguistica', label: 'Capacitação Linguística / Idiomas' },
                ],
              },
              data_inicio: { tipo: 'data', label: 'Data de início', colSpan: 6, obrigatorio: true },
              docentes: { tipo: 'numero', label: 'Docentes participantes', min: 0, colSpan: 4 },
              discentes: { tipo: 'numero', label: 'Discentes participantes', min: 0, colSpan: 4 },
              tecnicos: { tipo: 'numero', label: 'Técnicos participantes', min: 0, colSpan: 4 },
            },
          },
          colunas: [
            { campo: 'nome', label: 'Curso / Iniciativa' },
            { campo: 'tipo', label: 'Tipo', tipo: 'badge' },
            { campo: 'instituicao_id', label: 'IES' },
            { campo: 'data_inicio', label: 'Início', tipo: 'data' },
            { campo: 'docentes', label: 'Docentes', tipo: 'numero' },
            { campo: 'discentes', label: 'Discentes', tipo: 'numero' },
            { campo: 'tecnicos', label: 'Técnicos', tipo: 'numero' },
          ],
        },
      ],
    },

    {
      num: 4,
      slug: 'casa',
      nome: 'Internacionalização em casa',
      icone: 'fi-rr-home',
      resumo: 'O que acontece no campus: seminários, congressos, aulas magnas, acolhimento '
            + 'de estrangeiros. Alcança quem não pode viajar — é o que torna a '
            + 'internacionalização inclusiva.',
      diagIdx: 3,
      diagCampos: [
        { campo: 'presenca_internacional',      label: 'Estrangeiros presentes na IES' },

      ],
      blocos: [
        {
          colecao: 'curriculo_internacional',
          titulo: 'Eventos no Campus & Atividades Virtuais',
          singular: 'Evento',
          campoData: 'data_realizacao',
          filtro: { campo: 'registro', valor: 'evento' },
          colapsavel: true,
          colapsadoPadrao: true,
          cadastro: {
            titulo: 'Evento',
            exclusivo: true,
            campos: ['instituicao_id', 'titulo', 'tipo_evento', 'data_realizacao',
                     'publico_estimado', 'publico_internacional', 'descricao', 'tema_id', 'arquivo_id'],
            obrigatorios: ['instituicao_id', 'titulo', 'tipo_evento', 'data_realizacao', 'descricao'],
            ajustes: {
              instituicao_id: { tipo: 'select', label: 'IES da Rede', span: 2, colSpan: 4, opcoes: [], placeholder: 'Selecione a IES…' },
              titulo: { label: 'Título do evento / atividade', span: 4, colSpan: 8 },
              tipo_evento: {
                tipo: 'select', label: 'Tipo de Evento', span: 3, colSpan: 6,
                opcoes: [
                  { valor: 'seminario', label: 'Seminário' },
                  { valor: 'congresso', label: 'Congresso' },
                  { valor: 'conferencia', label: 'Conferência' },
                  { valor: 'reuniao_rede', label: 'Reunião da Rede' },
                  { valor: 'aula_magna', label: 'Aula Magna' },
                  { valor: 'coloquio', label: 'Colóquio' },
                ],
              },
              data_realizacao: { tipo: 'data', label: 'Data de realização', span: 3, colSpan: 6 },
              publico_estimado: { tipo: 'numero', label: 'Público Total Estimado', min: 0, span: 3, colSpan: 6 },
              publico_internacional: { tipo: 'numero', label: 'Público Internacional', min: 0, span: 3, colSpan: 6 },
              descricao: { tipo: 'area', label: 'Descrição das atividades no campus', span: 6, colSpan: 12, largo: true },
            },
          },
          colunas: [
            { campo: 'instituicao_id', label: 'IES', tipo: 'badge' },
            { campo: 'titulo', label: 'Evento / Atividade' },
            { campo: 'tipo_evento', label: 'Tipo', tipo: 'badge' },
            { campo: 'data_realizacao', label: 'Data', tipo: 'data' },
            { campo: 'publico_estimado', label: 'Público Total', tipo: 'numero' },
            { campo: 'publico_internacional', label: 'Público Int.', tipo: 'numero' },
          ],
        },
        {
          colecao: 'presencas_internacionais',
          titulo: 'Estrangeiros Presentes nas IES',
          campoData: 'data_inicio',
          colapsavel: true,
          colapsadoPadrao: true,
          colunas: [
            { campo: 'instituicao_id', label: 'IES', tipo: 'badge' },
            { campo: 'nome', label: 'Nome' },
            { campo: 'categoria', label: 'Categoria', tipo: 'badge' },
            { campo: 'pais_origem', label: 'País de Origem' },
            { campo: 'tipo_vinculo', label: 'Vínculo', tipo: 'badge' },
            { campo: 'data_inicio', label: 'Desde', tipo: 'data' },
            { campo: 'data_fim', label: 'Até', tipo: 'data' },
          ],
          cadastro: {
            titulo: 'Estrangeiro Presente',
            exclusivo: true,
            campos: ['instituicao_id', 'identificador', 'nome', 'categoria', 'pais_origem',
                     'tipo_vinculo', 'is_mobilidade_formal', 'data_inicio', 'data_fim',
                     'observacao', 'tema_id'],
            obrigatorios: ['instituicao_id', 'nome', 'categoria', 'pais_origem',
                           'tipo_vinculo', 'data_inicio'],
            ajustes: {
              instituicao_id: { tipo: 'select', label: 'IES da Rede', colSpan: 4, opcoes: [], placeholder: 'Selecione a IES…' },
              identificador: {
                label: 'Identificador na IES', colSpan: 4,
                dica: 'Matrícula, SIAPE ou passaporte para distinguir pessoas únicas',
              },
              nome: { label: 'Nome completo', colSpan: 4 },
              categoria: {
                tipo: 'select', label: 'Categoria', colSpan: 4,
                opcoes: [
                  { valor: 'docente', label: 'Docente' },
                  { valor: 'pesquisador', label: 'Pesquisador' },
                  { valor: 'pos_graduando', label: 'Pós-Graduando' },
                  { valor: 'tecnico', label: 'Técnico' },
                ],
              },
              pais_origem: { tipo: 'select', label: 'País de origem', lista: 'paises', opcoes: [], colSpan: 4, placeholder: 'Selecione o país…' },
              tipo_vinculo: {
                tipo: 'select', label: 'Tipo de vínculo', colSpan: 4,
                dica: 'Quem veio por mobilidade formal não entra na contagem da Dimensão 4',
                opcoes: [
                  { valor: 'contratado', label: 'Contratado no Quadro' },
                  { valor: 'pos_doc', label: 'Pós-Doutorado' },
                  { valor: 'matriculado', label: 'Matriculado Regular' },
                  { valor: 'cooperacao_sem_bolsa', label: 'Cooperação sem Bolsa' },
                  { valor: 'visitante_convidado', label: 'Visitante Convidado' },
                  { valor: 'mobilidade_formal', label: 'Mobilidade Formal (Dimensão 5)' },
                  { valor: 'outro', label: 'Outro' },
                ],
              },
              is_mobilidade_formal: {
                tipo: 'booleano',
                label: 'É mobilidade formal (Dimensão 5)?',
                colSpan: 4,
              },
              data_inicio: { tipo: 'data', label: 'Data de início', colSpan: 4 },
              data_fim: { tipo: 'data', label: 'Data de término', colSpan: 4, dica: 'Em branco se em andamento' },
              observacao: { tipo: 'area', label: 'Observação', colSpan: 12, largo: true },
            },
          },
        },
        {
          colecao: 'curriculo_internacional',
          titulo: 'Programas e Ações de Acolhimento',
          singular: 'Ação de Acolhimento',
          campoData: 'data_inicio',
          filtro: { campo: 'registro', valor: 'acolhimento' },
          colapsavel: true,
          colapsadoPadrao: true,
          colunas: [
            { campo: 'ies', label: 'IES', tipo: 'badge' },
            { campo: 'titulo', label: 'Programa / Ação de Acolhimento' },
            { campo: 'tipo_label', label: 'Eixo', tipo: 'badge' },
            { campo: 'periodicidade', label: 'Periodicidade' },
            { campo: 'equipe_responsavel', label: 'Unidade Responsável' },
            { campo: 'atendidos', label: 'Atendidos', tipo: 'numero' },
            { campo: 'data_inicio', label: 'Início', tipo: 'data' },
          ],
          cadastro: {
            titulo: 'Ação de Acolhimento',
            exclusivo: true,
            campos: ['titulo', 'tipo', 'ies',
                     'data_inicio', 'data_fim',
                     'atendidos', 'periodicidade', 'equipe_responsavel',
                     'paises_representados', 'descricao', 'tema_id'],
            obrigatorios: ['titulo', 'tipo', 'ies', 'data_inicio'],
            ajustes: {
              tema_id: { tipo: 'select', label: 'Tema Estratégico', colSpan: 6, opcoes: [], placeholder: 'Selecione o tema estratégico…' },
              titulo: { label: 'Ação / Programa de Acolhimento', colSpan: 8, dica: '' },
              tipo: {
                tipo: 'select', label: 'Tipo / Eixo', colSpan: 4,
                opcoes: [
                  { valor: 'ALJ', label: 'ALJ — Alojamento / Moradia' },
                  { valor: 'AUX', label: 'AUX — Apoio financeiro / material' },
                  { valor: 'PSI', label: 'PSI — Apoio psicossocial' },
                  { valor: 'PLE', label: 'PLE — Português para estrangeiros' },
                  { valor: 'VAM', label: 'VAM — Visitas e adaptação migratória / regularização' },
                ],
              },
              ies: { tipo: 'select', label: 'IES da Rede', colSpan: 4, dica: 'Instituição participante da Rede' },
              data_inicio: { tipo: 'data', label: 'Data de início', colSpan: 4, dica: '' },
              data_fim: {
                tipo: 'data', label: 'Data de fim', colSpan: 4,
                dica: 'em branco, se for contínua',
              },
              atendidos: {
                tipo: 'numero', label: 'Estrangeiros atendidos', colSpan: 6,
                dica: 'quantas pessoas a ação alcançou',
              },
              periodicidade: {
                tipo: 'select', label: 'Periodicidade', colSpan: 6,
                opcoes: [
                  { valor: 'continua', label: 'Contínua' },
                  { valor: 'semestral', label: 'Semestral' },
                  { valor: 'anual', label: 'Anual' },
                  { valor: 'pontual', label: 'Pontual / Eventual' },
                  { valor: 'outro', label: 'Outro' },
                ],
              },
              equipe_responsavel: { label: 'Unidade Responsável', colSpan: 6, placeholder: 'Ex.: Secretaria de Relações Internacionais' },
              paises_representados: {
                tipo: 'lista', label: 'Países de origem', colSpan: 6,
                placeholder: 'Ex.: França, Alemanha, Portugal',
                dica: 'separe por vírgula',
              },
              descricao: {
                tipo: 'area', label: 'Descrição', colSpan: 12, largo: true,
                dica: 'o que a ação oferece, em uma ou duas frases',
              },
            },
          },
        },
      ],
    },

    {
      num: 5,
      slug: 'mobilidade',
      nome: 'Mobilidade acadêmica internacional',
      icone: 'fi-rr-plane',
      resumo: 'Circulação de pós-graduandos, docentes, pesquisadores e técnicos entre '
            + 'instituições — de entrada e de saída, presencial e virtual. '
            + 'A execução de bolsas é acompanhada via Módulo de Pedidos.',
      diagIdx: 4,
      diagCampos: [
        { campo: 'diagnostico_mobilidade', label: 'Linha de Base de Mobilidade Agregada (2017–2024)' },
      ],
      blocos: [
        {
          colecao: 'diagnostico_mobilidade',
          titulo: 'Diagnóstico da Linha de Base (2017–2024)',
          singular: 'Linha de Base de Mobilidade (2017–2024)',
          campoData: 'ano_referencia',
          vazioDica: 'Preenchimento manual estritamente agregado (sem dados nominais)',
          cadastro: {
            titulo: 'linha de base de mobilidade (2017–2024)',
            exclusivo: true,
            campos: ['instituicao_id', 'continente', 'tipo_fluxo', 'modalidade', 'categoria_beneficiario', 'agencia_fomento', 'com_acordo', 'qtd_bolsas', 'ano_referencia', 'tema_id'],
            obrigatorios: ['instituicao_id', 'continente', 'tipo_fluxo', 'modalidade', 'qtd_bolsas'],
            ajustes: {
              instituicao_id: {
                tipo: 'select',
                label: 'Instituição (IES)',
                opcoes: [],
                span: 2,
                colSpan: 4,
                dica: 'Sigla da IES participante da Rede',
              },
              continente: {
                tipo: 'select',
                label: 'Continente',
                span: 2,
                colSpan: 4,
                opcoes: [
                  { valor: 'AMERICA_NORTE', label: 'América do Norte' },
                  { valor: 'AMERICA_LATINA_CARIBE', label: 'América Latina e Caribe' },
                  { valor: 'EUROPA', label: 'Europa' },
                  { valor: 'ASIA', label: 'Ásia' },
                  { valor: 'AFRICA', label: 'África' },
                  { valor: 'OCEANIA', label: 'Oceania' },
                ],
              },
              tipo_fluxo: {
                tipo: 'select',
                label: 'Sentido do Fluxo',
                span: 2,
                colSpan: 4,
                opcoes: [
                  { valor: 'IN', label: 'IN — Entrada (estrangeiro no Brasil)' },
                  { valor: 'OUT', label: 'OUT — Saída (brasileiro ao exterior)' },
                ],
              },
              modalidade: {
                label: 'Modalidade',
                span: 3,
                colSpan: 6,
                placeholder: 'Ex.: Doutorado Sanduíche, Professor Visitante, Capacitação Curta',
                dica: 'ex.: Doutorado Sanduíche, Professor Visitante, Capacitação Curta',
              },
              qtd_bolsas: {
                tipo: 'numero',
                label: 'Quantidade de Bolsas',
                span: 2,
                colSpan: 3,
                dica: 'Total de bolsas no período 2017-2024 (contagem agregada)',
              },
              ano_referencia: {
                tipo: 'texto',
                label: 'Ano de Referência',
                span: 1,
                colSpan: 3,
                placeholder: 'Ex.: 2017–2024 ou 2024',
                dica: 'Ano ou período da linha de base (ex: 2017–2024 ou 2024)',
              },
            },
          },
          colunas: [
            { campo: 'instituicao_id', label: 'IES', tipo: 'badge' },
            { campo: 'tipo_fluxo', label: 'Fluxo', tipo: 'badge' },
            { campo: 'modalidade', label: 'Modalidade' },
            { campo: 'continente_label', label: 'Continente / Região' },
            { campo: 'qtd_bolsas', label: 'Bolsas Totais', tipo: 'numero' },
            { campo: 'qtd_bolsas_capes', label: 'Bolsas CAPES', tipo: 'numero' },
            { campo: 'qtd_bolsas_nao_capes', label: 'Outras Agências', tipo: 'numero' },
            { campo: 'ano_referencia', label: 'Período', tipo: 'ano' },
          ],
        },
        {

          colecao: 'editais_internos',
          titulo: 'Seleções Internas & Chamadas de Mobilidade',
          singular: 'Chamada Interna de Mobilidade',
          vazioDica: 'uma chamada interna por processo seletivo',
          cadastro: {
            titulo: 'Chamada Interna de Mobilidade',
            exclusivo: true,
            campos: [
              'numero', 'titulo', 'ies_emissora',
              'tipo_fluxo', 'publico_alvo', 'vagas',
              'data_publicacao', 'data_resultado',
              'link'
            ],
            obrigatorios: ['numero', 'titulo', 'ies_emissora', 'tipo_fluxo', 'publico_alvo', 'vagas'],
            ajustes: {
              numero: {
                label: 'Número do Edital',
                colSpan: 4,
                placeholder: 'Ex.: Edital 01/2026-GAIA/UFG',
                dica: 'ex.: Edital 01/2026-GAIA/UFG',
              },
              titulo: {
                label: 'Título da Chamada',
                colSpan: 4,
                dica: 'Denominação da chamada ou seleção',
              },
              ies_emissora: {
                tipo: 'select',
                label: 'IES Emissora',
                opcoes: [],
                colSpan: 4,
                dica: 'Instituição da Rede responsável',
              },
              tipo_fluxo: {
                tipo: 'select',
                label: 'Sentido do Fluxo',
                colSpan: 4,
                dica: 'Sentido da mobilidade fomentada',
                opcoes: [
                  { valor: 'OUT', label: 'Saída (OUT)' },
                  { valor: 'IN', label: 'Entrada (IN)' },
                ],
              },
              publico_alvo: {
                tipo: 'select',
                label: 'Modalidade (CAPES-Global)',
                colSpan: 4,
                dica: 'Modalidade do Programa CAPES-Global contemplada',
                opcoes: [
                  { valor: 'Doutorado Sanduíche', label: 'Doutorado Sanduíche' },
                  { valor: 'Professor Visitante Júnior', label: 'Professor Visitante Júnior' },
                  { valor: 'Professor Visitante Sênior', label: 'Professor Visitante Sênior' },
                  { valor: 'Capacitação de Curta Duração', label: 'Capacitação de Curta Duração' },
                  { valor: 'Professor Visitante no Brasil', label: 'Professor Visitante no Brasil' },
                  { valor: 'Jovem Talento com Experiência no Exterior', label: 'Jovem Talento com Experiência no Exterior' },
                  { valor: 'Pós-Doutorado com Experiência no Exterior', label: 'Pós-Doutorado com Experiência no Exterior' },
                  { valor: 'Doutorado Sanduíche no Brasil', label: 'Doutorado Sanduíche no Brasil' },
                ],
              },
              vagas: {
                tipo: 'numero',
                label: 'Cotas / Vagas',
                colSpan: 4,
                dica: 'Número de bolsas ofertadas',
              },
              data_publicacao: {
                tipo: 'data',
                label: 'Publicação',
                colSpan: 6,
              },
              data_resultado: {
                tipo: 'data',
                label: 'Resultado',
                colSpan: 6,
              },
              link: {
                tipo: 'url',
                label: 'Link do Edital',
                placeholder: 'https://...',
                colSpan: 12,
                largo: true,
                dica: 'URL do edital ou portal institucional',
              },
            },
          },
          colunas: [
            { campo: 'numero', label: 'Edital' },
            { campo: 'titulo', label: 'Título da Chamada' },
            { campo: 'ies_emissora', label: 'IES', tipo: 'badge' },
            { campo: 'tipo_fluxo', label: 'Fluxo', tipo: 'badge' },
            { campo: 'publico_alvo', label: 'Público / Nível' },
            { campo: 'modalidades', label: 'Modalidades' },
            { campo: 'vagas', label: 'Cotas / Vagas', tipo: 'numero' },
            { campo: 'inscritos', label: 'Candidaturas', tipo: 'numero' },
            { campo: 'status_label', label: 'Situação', tipo: 'badge' },
            { campo: 'data_publicacao', label: 'Publicação', tipo: 'data' },
            { campo: 'data_resultado', label: 'Resultado', tipo: 'data' },
            { campo: 'link', label: 'Edital', tipo: 'link' },
          ],
        },
        {

          colecao: 'afastamentos',
          titulo: 'Afastamentos e Concessões Ativas',
          singular: 'Afastamento / Concessão',
          vazioDica: 'um afastamento por pessoa, com o período dele',
          cadastro: {
            titulo: 'Afastamento / Concessão',
            exclusivo: true,
            campos: [
              'beneficiario', 'ies', 'categoria_beneficiario', 'tipo_fluxo',
              'modalidade', 'pais_origem', 'destino', 'com_acordo',
              'autorizacao_capes', 'data_inicio', 'data_fim',
              'tema_id', 'ano', 'arquivo_id',
              'motivo', 'data_solicitacao'
            ],
            obrigatorios: ['beneficiario', 'ies', 'categoria_beneficiario', 'tipo_fluxo', 'modalidade', 'destino', 'data_inicio'],
            ajustes: {
              beneficiario: {
                tipo: 'texto',
                label: 'Nome do Beneficiário',
                span: 2,
                colSpan: 4,
                dica: 'Nome completo do pesquisador, docente ou discente',
              },
              ies: {
                tipo: 'select',
                opcoes: [],
                label: 'IES de Vínculo',
                span: 2,
                colSpan: 4,
                dica: 'Instituição da Rede à qual está vinculado',
              },
              categoria_beneficiario: {
                tipo: 'select',
                label: 'Categoria do Beneficiário',
                span: 2,
                colSpan: 4,
                dica: 'Recorte oficial do Anexo III (Dimensão 5)',
                opcoes: [
                  { valor: 'pos_graduando', label: 'Pós-Graduando (Mestrado/Doutorado)' },
                  { valor: 'docente', label: 'Docente' },
                  { valor: 'pesquisador', label: 'Pesquisador' },
                  { valor: 'tecnico', label: 'Técnico Administrativo' },
                ],
              },
              tipo_fluxo: {
                tipo: 'select',
                label: 'Sentido do Fluxo',
                span: 2,
                colSpan: 4,
                opcoes: [
                  { valor: 'OUT', label: 'OUT — Saída (Exterior)' },
                  { valor: 'IN', label: 'IN — Entrada (Brasil)' },
                ],
              },
              pais_origem: {
                tipo: 'select',
                lista: 'paises',
                opcoes: [],
                label: 'País de Origem (Fluxos IN)',
                span: 2,
                colSpan: 4,
                dica: 'Obrigatório quando o fluxo for IN (estrangeiro no Brasil)',
              },
              com_acordo: {
                tipo: 'select',
                label: 'Mobilidade vinculada a Acordo?',
                span: 2,
                colSpan: 4,
                opcoes: [
                  { valor: 'true', label: 'Sim — Com acordo vigente' },
                  { valor: 'false', label: 'Não — Sem acordo prévio' },
                ],
              },
              modalidade: {
                tipo: 'select',
                label: 'Modalidade da Concessão',
                span: 2,
                colSpan: 4,
                dica: 'Modalidade de bolsa e mobilidade IN/OUT do Edital CAPES',
                opcoes: [
                  { valor: 'Doutorado Sanduíche no Exterior', label: 'Doutorado Sanduíche no Exterior (OUT)' },
                  { valor: 'Professor Visitante no Exterior (PVE)', label: 'Professor Visitante no Exterior - PVE (OUT)' },
                  { valor: 'Capacitação / Curta Duração', label: 'Capacitação / Curta Duração (OUT)' },
                  { valor: 'Doutorado Pleno no Exterior', label: 'Doutorado Pleno no Exterior (OUT)' },
                  { valor: 'Pós-Doutorado no Exterior', label: 'Pós-Doutorado no Exterior (OUT)' },
                  { valor: 'Professor Visitante no Brasil (PVB)', label: 'Professor Visitante no Brasil - PVB (IN)' },
                  { valor: 'Doutorado Sanduíche no Brasil', label: 'Doutorado Sanduíche no Brasil (IN)' },
                  { valor: 'Pós-Doutorado no Brasil', label: 'Pós-Doutorado no Brasil (IN)' },
                  { valor: 'Jovem Talento no Brasil', label: 'Jovem Talento no Brasil (IN)' },
                  { valor: 'Cátedra / Pesquisador Visitante', label: 'Cátedra / Pesquisador Visitante (IN)' },
                ],
              },
              destino: {
                tipo: 'texto',
                label: 'Destino / País',
                span: 2,
                colSpan: 4,
                dica: 'Instituição parceira e país de destino ou acolhimento',
              },
              autorizacao_capes: {
                tipo: 'texto',
                label: 'Termo de Outorga / Portaria CAPES',
                span: 2,
                colSpan: 4,
                dica: 'Número do ato formal, portaria ou termo de concessão',
              },
              data_inicio: {
                tipo: 'data',
                label: 'Data de Início',
                span: 3,
                colSpan: 6,
              },
              data_fim: {
                tipo: 'data',
                label: 'Data de Fim',
                span: 3,
                colSpan: 6,
              },
              motivo: {
                tipo: 'texto',
                label: 'Finalidade / Missão Detalhada',
                span: 4,
                colSpan: 8,
                dica: 'Objeto de pesquisa, missão de trabalho ou estudos',
              },
              data_solicitacao: {
                tipo: 'data',
                label: 'Data da Solicitação Formal',
                span: 2,
                colSpan: 4,
                dica: 'Data do pedido institucional',
              },
            },
          },
          colunas: [
            { campo: 'beneficiario', label: 'Beneficiário' },
            { campo: 'ies', label: 'IES', tipo: 'badge' },
            { campo: 'vinculo_tipo', label: 'Vínculo', tipo: 'badge' },
            { campo: 'modalidade', label: 'Modalidade da Concessão' },
            { campo: 'destino', label: 'Destino / País' },
            { campo: 'data_inicio', label: 'Início', tipo: 'data' },
            { campo: 'data_fim', label: 'Fim', tipo: 'data' },
            { campo: 'dias_autorizados', label: 'Dias', tipo: 'numero' },
            { campo: 'autorizacao_capes', label: 'Termo / Portaria CAPES' },
          ],
        },
      ],
    },

    {
      num: 6,
      slug: 'producao',
      nome: 'Produção intelectual internacionalizada',
      icone: 'fi-rr-document',
      resumo: 'Artigos, livros, capítulos, produção técnica e artístico-cultural em veículos '
            + 'internacionais ou em coautoria com pesquisadores estrangeiros.',
      diagIdx: 5,
      diagCampos: [],
      blocos: [
        {
          colecao: 'producao_cientifica',
          titulo: 'Produção',
          singular: 'Produção Intelectual em Colaboração Internacional',
          cadastroAjuda: 'Preencha os dados da publicação ou produção gerada no âmbito da cooperação internacional da Rede GAIA.',
          colunas: [
            { campo: 'titulo', label: 'Título' },
            { campo: 'categoria', label: 'Categoria', tipo: 'badge' },
            { campo: 'fase_projeto', label: 'Fase', tipo: 'badge' },
            { campo: 'instituicao_id', label: 'IES' },
            { campo: 'tema_id', label: 'Tema' },
            { campo: 'possui_credito_capes', label: 'Crédito CAPES', tipo: 'sim_nao' },
            { campo: 'is_destaque_impacto', label: 'Destaque', tipo: 'sim_nao' },
          ],
          cadastro: {
            titulo: 'Produção Intelectual em Colaboração Internacional',
            exclusivo: true,
            campos: [
              'instituicao_id', 'tema_id', 'fase_projeto',
              'categoria', 'subtipo', 'ano',
              'titulo', 'veiculo', 'issn_isbn',
              'doi', 'coautores_estrangeiros',
              'possui_credito_capes', 'is_destaque_impacto'
            ],
            obrigatorios: ['instituicao_id', 'tema_id', 'fase_projeto', 'categoria', 'titulo', 'ano', 'veiculo', 'coautores_estrangeiros', 'possui_credito_capes'],
            ajustes: {
              instituicao_id: {
                tipo: 'select',
                opcoes: [],
                label: 'IES de vínculo',
                colSpan: 4,
                placeholder: 'Selecione a IES da rede…',
                dica: 'Instituição participante da Rede GAIA',
              },
              tema_id: {
                tipo: 'select',
                opcoes: [],
                label: 'Tema estratégico da rede',
                colSpan: 4,
                placeholder: 'Selecione o tema estratégico…',
                dica: 'Tema prioritário associado à produção',
              },
              fase_projeto: {
                tipo: 'select',
                label: 'Fase do Projeto',
                colSpan: 4,
                opcoes: [
                  { valor: 'EXECUCAO_VIGENCIA', label: 'Execução da Vigência' },
                  { valor: 'DIAGNOSTICO_2017_2024', label: 'Diagnóstico (2017–2024)' },
                ],
              },
              categoria: {
                tipo: 'select',
                label: 'Categoria',
                colSpan: 4,
                opcoes: [
                  { valor: 'CIENTIFICA', label: 'Científica' },
                  { valor: 'TECNOLOGICA', label: 'Tecnológica' },
                  { valor: 'IMPACTO_SOCIEDADE', label: 'Impacto na Sociedade' },
                  { valor: 'DIVULGACAO', label: 'Divulgação Científica' },
                ],
              },
              subtipo: {
                tipo: 'select',
                label: 'Subtipo / Tipo de produção',
                colSpan: 4,
                placeholder: 'Selecione o subtipo…',
                opcoes: [
                  { valor: 'artigo', label: 'Artigo em periódico indexado' },
                  { valor: 'capitulo', label: 'Capítulo de livro' },
                  { valor: 'livro', label: 'Livro publicado' },
                  { valor: 'anais', label: 'Trabalho completo em anais de evento' },
                  { valor: 'patente', label: 'Patente / Registro de PI' },
                  { valor: 'software', label: 'Software / Produto tecnológico' },
                  { valor: 'outro', label: 'Outro' },
                ],
              },
              ano: {
                tipo: 'numero',
                label: 'Ano de publicação',
                colSpan: 4,
                min: 2017,
                max: 2031,
                placeholder: 'Ex.: 2026',
              },
              titulo: {
                tipo: 'texto',
                label: 'Título da produção',
                colSpan: 12,
                largo: true,
                placeholder: 'Título completo da obra, artigo, patente ou produto tecnológico',
              },
              veiculo: {
                tipo: 'texto',
                label: 'Veículo / Periódico / Órgão de registro',
                colSpan: 6,
                placeholder: 'Nome do periódico, editora, evento ou órgão (ex.: INPI)',
              },
              issn_isbn: {
                tipo: 'texto',
                label: 'ISSN / ISBN / Nº de registro',
                colSpan: 6,
                placeholder: 'Ex.: 0000-0000 ou nº do depósito',
              },
              doi: {
                tipo: 'texto',
                label: 'DOI / URL',
                colSpan: 12,
                largo: true,
                placeholder: 'https://doi.org/10.... ou link de acesso/repositório',
              },
              coautores_estrangeiros: {
                tipo: 'area',
                label: 'Coautores internacionais',
                rows: 3,
                linhas: 3,
                colSpan: 12,
                largo: true,
                placeholder: 'Informe os nomes completos dos pesquisadores estrangeiros, instituições e países de vínculo',
                dica: 'Coautores de instituições estrangeiras com afiliação e país',
              },
              possui_credito_capes: {
                tipo: 'booleano',
                label: 'Possui crédito obrigatório CAPES (Código 001)?',
                colSpan: 6,
                dica: 'Menção: \'O presente trabalho foi realizado com apoio da CAPES - Código 001\'',
              },
              is_destaque_impacto: {
                tipo: 'booleano',
                label: 'Destaque de impacto na sociedade (até 3 por IES/tema)',
                colSpan: 6,
                dica: 'Limite máximo de 3 produções em destaque por IES e tema',
              },
            },
          },
        },
        {
          colecao: 'propriedade_intelectual', titulo: 'Propriedade intelectual',
          colunas: [
            { campo: 'titulo', label: 'Ativo' },
            { campo: 'tipo', label: 'Tipo', tipo: 'badge' },
            { campo: 'numero_deposito', label: 'Depósito' },
            { campo: 'data_deposito', label: 'Data', tipo: 'data' },
            { campo: 'orgao', label: 'Órgão' },
            { campo: 'status', label: 'Status', tipo: 'badge' },
          ],
        },
      ],
    },

    {
      num: 7,
      slug: 'setor-nao-academico',
      nome: 'Ações com setor não acadêmico',
      icone: 'fi-rr-handshake',
      resumo: 'Colaboração com a sociedade civil organizada e com segmentos não acadêmicos '
            + '— ensino, pesquisa, extensão, inovação, empreendedorismo e sustentabilidade.',
      diagIdx: 6,
      diagCampos: [
        { campo: 'integracao_sociedade_civil', label: 'Integração com a sociedade civil' },
      ],
      blocos: [
        {
          colecao: 'setor_nao_academico',
          titulo: 'Parcerias e Acordos Ativos',
          singular: 'Parceria / Acordo Intersetorial',
          campoData: 'data_inicio',
          colunas: [
            { campo: 'nome_entidade', label: 'Parceiro' },
            { campo: 'tipo_entidade', label: 'Tipo', tipo: 'badge' },
            { campo: 'instituicao_id', label: 'IES' },
            { campo: 'tema_id', label: 'Tema' },
            { campo: 'data_inicio', label: 'Início', tipo: 'data' },
            { campo: 'data_fim', label: 'Fim', tipo: 'data' },
            { campo: 'justificativa', label: 'Justificativa / Objeto' },
          ],

          cadastro: {
            titulo: 'Parceria / Acordo Intersetorial',
            exclusivo: true,
            semResto: true,
            campos: [
              'instituicao_id', 'tema_id', 'nome_entidade',
              'tipo_entidade', 'data_inicio', 'data_fim',
              'justificativa'
            ],
            obrigatorios: ['instituicao_id', 'tema_id', 'nome_entidade', 'tipo_entidade', 'justificativa'],
            ajustes: {
              instituicao_id: {
                tipo: 'select',
                label: 'IES da Rede',
                opcoes: [],
                span: 2,
                colSpan: 4,
              },
              tema_id: {
                tipo: 'select',
                label: 'Tema Estratégico',
                opcoes: [
                  { valor: 'Biodiversidade e Sustentabilidade', label: 'Biodiversidade e Sustentabilidade' },
                  { valor: 'Saúde Única', label: 'Saúde Única' },
                  { valor: 'Equidade, Diversidade e Redução das Desigualdades', label: 'Equidade, Diversidade e Inclusão' },
                  { valor: 'Ciência e Inovação para o Desenvolvimento Sustentável', label: 'Ciência e Inovação para o Desenvolvimento Sustentável' },
                ],
                span: 2,
                colSpan: 4,
              },
              nome_entidade: {
                tipo: 'texto',
                label: 'Nome da Entidade',
                placeholder: 'Ex.: Embrapa, Secretarias de Estado, Cooperativas...',
                dica: 'Empresa, governo, terceiro setor ou polo',
                span: 2,
                colSpan: 4,
              },
              tipo_entidade: {
                tipo: 'select',
                label: 'Classificação da Entidade',
                opcoes: [
                  { valor: 'EMPRESA', label: 'Empresas & Setor Produtivo' },
                  { valor: 'GOVERNO', label: 'Governo & Órgãos Públicos' },
                  { valor: 'SOCIEDADE_CIVIL', label: 'Sociedade Civil Organizada' },
                  { valor: 'POLO_INOVACAO', label: 'Polos de Inovação & Parques Científicos' },
                  { valor: 'TERCEIRO_SETOR', label: 'Terceiro Setor & Fundações' },
                ],
                span: 2,
                colSpan: 4,
              },
              data_inicio: {
                tipo: 'data',
                label: 'Data de Início',
                span: 2,
                colSpan: 4,
              },
              data_fim: {
                tipo: 'data',
                label: 'Data de Fim',
                span: 2,
                colSpan: 4,
              },
              justificativa: {
                tipo: 'area',
                label: 'Justificativa / Objeto',
                largo: true,
                span: 6,
                colSpan: 12,
                dica: 'Relevância e alinhamento com a internacionalização e metas da Rede (sem anexo de contratos)',
              },
            },
          },
        },
        {
          colecao: 'producoes_impacto_sociedade',
          titulo: 'Produções e Tecnologias de Impacto Social',
          campoData: 'ano',
          colunas: [
            { campo: 'titulo', label: 'Título' },
            { campo: 'instituicao_id', label: 'IES' },
            { campo: 'tipo_producao', label: 'Tipo', tipo: 'badge' },
            { campo: 'nome_parceiro', label: 'Parceiro' },
            { campo: 'ano', label: 'Ano', tipo: 'ano' },
            { campo: 'impacto_gerado', label: 'Impacto Gerado' },
          ],
          cadastro: {
            titulo: 'produção de impacto na sociedade',
            exclusivo: true,
            semResto: true,
            campos: [
              'instituicao_id', 'tipo_producao', 'tema_id',
              'titulo', 'ano',
              'nome_parceiro', 'autores',
              'impacto_gerado'
            ],
            obrigatorios: ['instituicao_id', 'tipo_producao', 'tema_id', 'titulo', 'impacto_gerado'],
            ajustes: {
              instituicao_id: { tipo: 'select', label: 'IES Participante', opcoes: [], span: 2 },
              tipo_producao: {
                tipo: 'select',
                label: 'Tipo de Produção',
                opcoes: ['patente', 'tecnica', 'artigo', 'software', 'relatorio_tecnico', 'politica_publica', 'outro'],
                span: 2,
              },
              tema_id: {
                tipo: 'select',
                label: 'Tema Estratégico',
                opcoes: [
                  'Biodiversidade e Sustentabilidade',
                  'Saúde Única',
                  'Equidade, Diversidade e Redução das Desigualdades',
                  'Ciência e Inovação para o Desenvolvimento Sustentável'
                ],
                span: 2
              },
              titulo: { label: 'Título da Produção', span: 4 },
              ano: { tipo: 'numero', label: 'Ano', span: 2 },
              nome_parceiro: { label: 'Entidade Parceira', span: 3, largo: false },
              autores: { label: 'Autores / Inventores', span: 3, largo: false },
              impacto_gerado: {
                tipo: 'area',
                label: 'Impacto Gerado na Sociedade/Economia',
                largo: true,
                dica: 'Resultados econômicos, sociais ou tecnológicos alcançados ou esperados',
              },
            },
          },
        },
      ],
    },
  ];

  window.CGT_DIMENSAO_POR_SLUG = function (slug) {
    return window.CGT_DIMENSOES.find(d => d.slug === slug) || null;
  };

  window.CGT_TIPO_REGISTRO = function (d) {
    if (!d) return '';
    const r = String(d.registro == null ? '' : d.registro).trim().toLowerCase();
    if (r) return r;
    if (Array.isArray(d.ppgs)) return 'ies';
    if (d.ppg || d.discentes_matriculados !== undefined) return 'disciplina';
    if (d.publico_estimado !== undefined || d.data_inicio) return 'evento';
    if (d.vagas !== undefined || d.publico_alvo) return 'curso';
    return '';
  };

  window.CGT_BLOCO_CASA = function (d, filtro) {
    if (!filtro) return true;
    if (filtro.campo === 'registro') {
      return window.CGT_TIPO_REGISTRO(d) === filtro.valor;
    }
    return String((d && d[filtro.campo]) || '') === filtro.valor;
  };
})();
