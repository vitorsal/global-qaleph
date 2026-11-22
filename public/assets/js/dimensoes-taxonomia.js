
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
              // ..._arquivo_id: o nome que a API conhece (sem o "_id" o PDF era descartado).
              'unidade_ri_arquivo_id', 'centro_linguistico_arquivo_id', 'recursos_arquivo_id',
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
                tipo: 'select',
                opcoes: [2025, 2026, 2027, 2028, 2029].map(a => ({ valor: String(a), label: String(a) })),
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
                // Mesmos estados que o painel de Governança lê (governanca-dashboard.js).
                opcoes: [
                  { valor: 'sim', label: 'Sim' },
                  { valor: 'em_inclusao', label: 'Em inclusão' },
                  { valor: 'nao', label: 'Não' },
                ],
              },
              centro_linguistico: {
                tipo: 'select',
                label: 'Centro de capacitação linguística',
                span: 3,
                colSpan: 6,
                opcoes: [
                  { valor: 'sim', label: 'Próprio' },
                  { valor: 'parceria_externa', label: 'Parceria externa' },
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
              unidade_ri_arquivo_id: {
                secao: 'Documentação comprobatória e perfil de PPGs',
                tipo: 'arquivo',
                label: 'PDF do organograma ou ato de criação da unidade',
                span: 2,
                colSpan: 4,
                dicaArquivo: 'PDF, até 10 MB',
              },
              centro_linguistico_arquivo_id: {
                tipo: 'arquivo',
                label: 'PDF do ato de criação / termo do centro linguístico',
                span: 2,
                colSpan: 4,
                dicaArquivo: 'PDF, até 10 MB',
              },
              recursos_arquivo_id: {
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
            { campo: 'organograma_deliberativo', label: 'Organograma deliberativo e atribuições' },
            { campo: 'politica_distribuicao_recursos', label: 'Distribuição equitativa de recursos' },
            { campo: 'contrapartidas_institucionais', label: 'Contrapartidas institucionais' },
            { campo: 'diretrizes_inclusao_assimetrias', label: 'Inclusão e redução de assimetrias' },
            { campo: 'plano_comunicacao_difusao', label: 'Comunicação e difusão científica' },
            { campo: 'gestao_riscos_mitigacao', label: 'Gestão de riscos, controle e mitigação' },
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
            { campo: 'titulo', label: 'Publicação' },
            { campo: 'tipo', label: 'Tipo', tipo: 'badge', rotulos: { SITE_INSTITUCIONAL: 'Site institucional', REDE_SOCIAL: 'Rede social', IMPRENSA: 'Imprensa', EVENTO: 'Evento', OUTRO: 'Outro' } },
            { campo: 'canal', label: 'Canal' },
            { campo: 'ies', label: 'IES' },
            { campo: 'idioma', label: 'Idioma', tipo: 'badge', rotulos: { PORTUGUES: 'Português', INGLES: 'Inglês', ESPANHOL: 'Espanhol', OUTRO: 'Outro' } },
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
            { campo: 'instrumento', label: 'Instrumento', tipo: 'badge', rotulos: {
              MOU: 'Memorando',
              ACORDO_CONVENIO: 'Acordo / convênio',
              COTUTELA_DUPLA: 'Cotutela / dupla',
              PROJETO_FINANCIADO: 'Projeto financiado',
              COLABORACAO: 'Colaboração',
              PROSPECCAO: 'Em prospecção',
            } },
            { campo: 'finalidade', label: 'Finalidade', tipo: 'badge', rotulos: {
              COTUTELA_DUPLA_TITULACAO: 'Cotutela / dupla',
              MOBILIDADE: 'Mobilidade',
              PESQUISA_CONJUNTA: 'Pesquisa conjunta',
              REDES_CONSORCIOS: 'Redes e consórcios',
              OUTRO: 'Outro',
            } },
            { campo: 'periodo', label: 'Período' },
          ],
          cadastro: {
            titulo: 'acordo / convênio',
            exclusivo: true,
            // Definição completa aqui (o catálogo de cadastro-campos.js não tem mais
            // convenios). Visibilidade e exigências condicionais: convenios-a4.js.
            campos: [
              'instituicao_id',
              'nome_parceiro',
              'pais',
              'is_parceiro_nao_academico',
              'instrumento',
              'finalidade',
              'nivel_abrangencia',
              'ppg_id',
              'tipo_titulacao',
              'qtd_alunos_beneficiados',
              'status',
              'data_inicio',
              'ano',
              'data_fim',
              'descricao',
              'tema_id',
              'arquivo_id'
            ],
            obrigatorios: ['instituicao_id', 'nome_parceiro', 'pais', 'instrumento', 'finalidade', 'status'],
            ajustes: {
              instituicao_id: { tipo: 'select', label: 'Instituição da rede', placeholder: 'Selecione a instituição…', lista: 'ies' },
              nome_parceiro: { tipo: 'texto', label: 'Parceiro', placeholder: 'Ex: Universidad de Buenos Aires' },
              pais: { tipo: 'select', label: 'País do parceiro', placeholder: 'Selecione o país…', lista: 'paises' },
              is_parceiro_nao_academico: { tipo: 'checkbox', label: 'Parceiro não acadêmico (empresa, governo, ONG)' },
              instrumento: {
                tipo: 'select',
                label: 'Tipo de vínculo',
                placeholder: 'Selecione…',
                opcoes: [
                  { valor: 'ACORDO_CONVENIO', label: 'Acordo / convênio formal' },
                  { valor: 'MOU', label: 'Memorando de entendimento' },
                  { valor: 'COTUTELA_DUPLA', label: 'Cotutela / dupla titulação' },
                  { valor: 'PROJETO_FINANCIADO', label: 'Projeto com financiamento' },
                  { valor: 'COLABORACAO', label: 'Colaboração sem acordo formal' },
                  { valor: 'PROSPECCAO', label: 'Em prospecção' },
                ],
              },
              finalidade: {
                tipo: 'select',
                label: 'Finalidade',
                placeholder: 'Selecione…',
                opcoes: [
                  { valor: 'PESQUISA_CONJUNTA', label: 'Pesquisa conjunta' },
                  { valor: 'MOBILIDADE', label: 'Mobilidade' },
                  { valor: 'REDES_CONSORCIOS', label: 'Redes e consórcios' },
                  { valor: 'COTUTELA_DUPLA_TITULACAO', label: 'Cotutela / dupla titulação' },
                  { valor: 'OUTRO', label: 'Outro' },
                ],
              },
              nivel_abrangencia: {
                tipo: 'select',
                label: 'Abrangência',
                opcoes: [
                  { valor: 'institucional', label: 'Institucional' },
                  { valor: 'ppg', label: 'Um PPG' },
                  { valor: 'rede_tematica', label: 'Rede ou tema' },
                ],
              },
              ppg_id: { tipo: 'select', label: 'Programa', placeholder: 'Selecione o programa…', opcoes: [] },
              tipo_titulacao: {
                tipo: 'select',
                label: 'Modalidade',
                opcoes: [
                  { valor: 'COTUTELA', label: 'Cotutela' },
                  { valor: 'DUPLA_TITULACAO', label: 'Dupla titulação' },
                ],
              },
              qtd_alunos_beneficiados: { tipo: 'numero', label: 'Discentes', min: 0, step: 1 },
              status: {
                tipo: 'select',
                label: 'Situação',
                opcoes: [
                  { valor: 'ativo', label: 'Ativo' },
                  { valor: 'em_negociacao', label: 'Em negociação' },
                  { valor: 'encerrado', label: 'Encerrado' },
                ],
              },
              data_inicio: { tipo: 'data', label: 'Início' },
              ano: { tipo: 'numero', label: 'Início', min: 1950, max: 2100, step: 1, placeholder: 'Ano' },
              data_fim: { tipo: 'data', label: 'Fim' },
              descricao: { tipo: 'area', label: 'Objeto', rows: 3, largo: true, placeholder: 'O que a parceria prevê, em duas ou três linhas.' },
              tema_id: { tipo: 'select', label: 'Tema', placeholder: 'Todos os temas', opcoes: [] },
              arquivo_id: { tipo: 'arquivo', label: 'Instrumento assinado', accept: 'application/pdf' },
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
            // Definição completa aqui (cadastro-campos.js não tem mais bancas).
            // Layout, IES pelo programa e leitura do país: bancas-a4.js.
            campos: [
              'ppg_id', 'nivel', 'titulo_trabalho', 'discente_nome',
              'membro_estrangeiro_nome', 'tipo_participacao',
              'ies_estrangeira', 'pais_estrangeiro',
              'data_defesa', 'formato',
              'tema_id', 'arquivo_id',
            ],
            obrigatorios: [
              'ppg_id', 'nivel', 'titulo_trabalho', 'discente_nome',
              'membro_estrangeiro_nome', 'tipo_participacao',
              'ies_estrangeira', 'pais_estrangeiro',
              'data_defesa', 'formato',
            ],
            ajustes: {
              ppg_id: { tipo: 'select', opcoes: [], label: 'Programa', placeholder: 'Selecione o programa…' },
              nivel: {
                tipo: 'select', label: 'Nível',
                opcoes: [
                  { valor: 'Mestrado', label: 'Mestrado' },
                  { valor: 'Doutorado', label: 'Doutorado' },
                ],
              },
              titulo_trabalho: { tipo: 'texto', label: 'Título do trabalho', largo: true, placeholder: 'Título completo da dissertação ou tese' },
              discente_nome: { tipo: 'texto', label: 'Discente', placeholder: 'Nome completo' },
              membro_estrangeiro_nome: { tipo: 'texto', label: 'Membro estrangeiro', placeholder: 'Nome completo' },
              tipo_participacao: {
                tipo: 'select', label: 'Participação',
                opcoes: [
                  { valor: 'examinador_externo', label: 'Examinador externo' },
                  { valor: 'coorientador_estrangeiro', label: 'Coorientador' },
                  { valor: 'presidente_convidado', label: 'Presidente convidado' },
                ],
              },
              ies_estrangeira: { tipo: 'texto', label: 'Instituição do membro', placeholder: 'Ex: Université de Lyon' },
              pais_estrangeiro: { tipo: 'select', lista: 'paises', opcoes: [], label: 'País', placeholder: 'Selecione o país…' },
              data_defesa: { tipo: 'data', label: 'Data da defesa' },
              formato: {
                tipo: 'select', label: 'Formato',
                opcoes: [
                  { valor: 'Presencial', label: 'Presencial' },
                  { valor: 'Remota / Videoconferência', label: 'Remota' },
                  { valor: 'Híbrida', label: 'Híbrida' },
                ],
              },
              tema_id: { tipo: 'select', opcoes: [], label: 'Tema', placeholder: 'Todos os temas' },
              arquivo_id: { tipo: 'arquivo', label: 'Ata da defesa', accept: 'application/pdf' },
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
            // Definição completa aqui (cadastro-campos.js não tem mais projetos_cooperacao).
            // Layout em famílias, símbolo de moeda e derivação de ano: projetos-a4.js.
            campos: [
              'instituicao_id',
              'ppg_id',
              'nome_projeto',
              'ies_estrangeira_parceira',
              'pais_parceiro',
              'fomento',
              'valor_captado',
              'moeda',
              'status',
              'data_inicio',
              'data_assinatura',
              'data_fim',
              'descricao',
              'tema_id',
              'arquivo_id',
            ],
            obrigatorios: [
              'instituicao_id',
              'nome_projeto',
              'ies_estrangeira_parceira',
              'pais_parceiro',
              'fomento',
              'status',
              'data_inicio',
            ],
            ajustes: {
              instituicao_id: { tipo: 'select', opcoes: [], lista: 'ies', label: 'Instituição da rede', placeholder: 'Selecione a instituição…' },
              ppg_id: { tipo: 'select', opcoes: [], label: 'Programa', placeholder: 'Todos / institucional (opcional)' },
              nome_projeto: { tipo: 'texto', label: 'Nome do projeto', placeholder: 'Ex.: Rede de Pesquisa em Transição Energética' },
              ies_estrangeira_parceira: { tipo: 'texto', label: 'Instituição estrangeira parceira', placeholder: 'Ex.: Universidad de Chile' },
              pais_parceiro: { tipo: 'select', lista: 'paises', opcoes: [], label: 'País', placeholder: 'Selecione o país…' },
              fomento: {
                tipo: 'select',
                label: 'Origem do fomento',
                opcoes: FOMENTO_ORIGEM,
              },
              valor_captado: { tipo: 'moeda', label: 'Valor captado', placeholder: '0,00' },
              moeda: {
                tipo: 'select',
                label: 'Moeda',
                padrao: 'BRL',
                opcoes: [
                  { valor: 'BRL', label: 'BRL — Real (R$)' },
                  { valor: 'USD', label: 'USD — Dólar americano (US$)' },
                  { valor: 'EUR', label: 'EUR — Euro (€)' },
                  { valor: 'GBP', label: 'GBP — Libra esterlina (£)' },
                  { valor: 'CAD', label: 'CAD — Dólar canadense (CA$)' },
                  { valor: 'AUD', label: 'AUD — Dólar australiano (AU$)' },
                  { valor: 'CNY', label: 'CNY — Yuan chinês (CN¥)' },
                  { valor: 'JPY', label: 'JPY — Iene japonês (¥)' },
                ],
              },
              status: {
                tipo: 'select',
                label: 'Situação',
                opcoes: [
                  { valor: 'em_negociacao', label: 'Em negociação' },
                  { valor: 'ativo', label: 'Ativo' },
                  { valor: 'concluido', label: 'Concluído' },
                  { valor: 'suspenso', label: 'Suspenso' },
                ],
              },
              data_inicio: { tipo: 'data', label: 'Data de início' },
              data_assinatura: { tipo: 'data', label: 'Data de assinatura' },
              data_fim: { tipo: 'data', label: 'Data de término' },
              descricao: { tipo: 'area', label: 'Descrição do projeto', rows: 3, largo: true, placeholder: 'Objetivos, atividades previstas e resultados esperados.' },
              tema_id: { tipo: 'select', opcoes: [], label: 'Tema', placeholder: 'Todos os temas' },
              arquivo_id: { tipo: 'arquivo', label: 'Termo do projeto (PDF)', accept: 'application/pdf' },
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
            // Definição completa aqui (cadastro-campos.js não tem mais redes_internacionais).
            // Layout em famílias, segmentados e derivação de ano: redes-a4.js.
            campos: [
              'nome_rede',
              'sigla',
              'instituicao_id',
              'ppg_id',
              'papel_ies',
              'pais_sede',
              'qtd_paises',
              'status',
              'ano_ingresso',
              'tema_id',
              'evidencia_arquivo_id',
            ],
            obrigatorios: [
              'instituicao_id',
              'nome_rede',
              'papel_ies',
              'pais_sede',
              'ano_ingresso',
              'status',
            ],
            ajustes: {
              nome_rede: { tipo: 'texto', label: 'Nome da rede ou consórcio', placeholder: 'Ex.: Associação de Universidades Grupo Montevidéu' },
              sigla: { tipo: 'texto', label: 'Sigla', placeholder: 'Ex.: AUGM' },
              instituicao_id: { tipo: 'select', opcoes: [], lista: 'ies', label: 'Instituição da rede', placeholder: 'Selecione a instituição…' },
              ppg_id: { tipo: 'select', opcoes: [], label: 'Programa', placeholder: 'Todos / institucional (opcional)' },
              papel_ies: {
                tipo: 'select',
                label: 'Papel da instituição',
                opcoes: [
                  { valor: 'coordenadora', label: 'Coordenadora' },
                  { valor: 'membro_pleno', label: 'Membro pleno' },
                  { valor: 'membro_associado', label: 'Membro associado' },
                  { valor: 'observadora', label: 'Observadora' },
                ],
              },
              pais_sede: { tipo: 'select', lista: 'paises', opcoes: [], label: 'País-sede', placeholder: 'Selecione o país…' },
              qtd_paises: { tipo: 'numero', min: 1, step: 1, label: 'Países participantes', placeholder: 'Ex.: 6' },
              status: {
                tipo: 'select',
                label: 'Situação',
                opcoes: [
                  { valor: 'ativa', label: 'Ativa' },
                  { valor: 'inativa', label: 'Inativa' },
                ],
              },
              ano_ingresso: { tipo: 'numero', min: 1950, max: 2035, step: 1, label: 'Ano de ingresso', placeholder: 'Ex.: 2026' },
              tema_id: { tipo: 'select', opcoes: [], label: 'Tema', placeholder: 'Todos os temas' },
              evidencia_arquivo_id: { tipo: 'arquivo', label: 'Comprovante de adesão (PDF)', accept: 'application/pdf' },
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
            // Definição completa aqui (cadastro-campos.js não tem mais visibilidade_internacional).
            // Layout em famílias, segmentado e derivação de ano: visibilidade-a4.js.
            campos: [
              'tipo_registro',
              'titulo',
              'entidade_organizadora',
              'instituicao_id',
              'ppg_id',
              'categoria_participante',
              'papel_participacao',
              'pais',
              'cidade',
              'data_evento',
              'publico_estimado',
              'descricao',
              'tema_id',
              'evidencia_arquivo_id',
            ],
            obrigatorios: ['instituicao_id', 'tipo_registro', 'titulo', 'pais', 'data_evento'],
            ajustes: {
              tipo_registro: {
                tipo: 'select',
                label: 'Tipo de registro',
                opcoes: [
                  { valor: 'evento_exterior', label: 'Evento no exterior' },
                  { valor: 'premio_internacional', label: 'Prêmio internacional' },
                  { valor: 'catedra_internacional', label: 'Cátedra internacional' },
                  { valor: 'comite_editorial', label: 'Comitê editorial' },
                  { valor: 'outro', label: 'Outro marco' },
                ],
              },
              titulo: { tipo: 'texto', label: 'Título do evento ou marco', placeholder: 'Ex.: Congresso Internacional de Educação Superior' },
              entidade_organizadora: { tipo: 'texto', label: 'Entidade organizadora ou concedente', placeholder: 'Ex.: UNESCO / Universidade de Coimbra' },
              instituicao_id: { tipo: 'select', opcoes: [], lista: 'ies', label: 'Instituição da rede', placeholder: 'Selecione a instituição…' },
              ppg_id: { tipo: 'select', opcoes: [], label: 'Programa', placeholder: 'Todos / institucional (opcional)' },
              categoria_participante: {
                tipo: 'select',
                label: 'Categoria do participante',
                placeholder: 'Não informada',
                opcoes: [
                  { valor: 'docente', label: 'Docente' },
                  { valor: 'pos_graduando', label: 'Pós-graduando' },
                  { valor: 'pesquisador', label: 'Pesquisador' },
                  { valor: 'gestor', label: 'Gestor' },
                  { valor: 'tecnico', label: 'Técnico' },
                ],
              },
              papel_participacao: {
                tipo: 'select',
                label: 'Papel na participação',
                placeholder: 'Não informado',
                opcoes: [
                  { valor: 'palestrante', label: 'Palestrante' },
                  { valor: 'conferencista', label: 'Conferencista' },
                  { valor: 'organizador', label: 'Organizador' },
                  { valor: 'moderador', label: 'Moderador' },
                  { valor: 'debatedor', label: 'Debatedor' },
                  { valor: 'expositor', label: 'Expositor' },
                  { valor: 'autor', label: 'Autor' },
                  { valor: 'outro', label: 'Outro' },
                ],
              },
              pais: { tipo: 'select', lista: 'paises', opcoes: [], label: 'País', placeholder: 'Selecione o país…' },
              cidade: { tipo: 'texto', label: 'Cidade', placeholder: 'Ex.: Coimbra' },
              data_evento: { tipo: 'data', label: 'Data' },
              publico_estimado: { tipo: 'numero', min: 0, step: 1, label: 'Público estimado', placeholder: '0' },
              descricao: { tipo: 'area', label: 'Descrição', rows: 3, largo: true, placeholder: 'Contexto, relevância e resultados alcançados.' },
              tema_id: { tipo: 'select', opcoes: [], label: 'Tema', placeholder: 'Todos os temas' },
              evidencia_arquivo_id: { tipo: 'arquivo', label: 'Comprovante ou programação (PDF)', accept: 'application/pdf' },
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
            titulo: 'Página do Programa de Pós-Graduação em Língua Estrangeira',
            exclusivo: true,
            // Definição completa aqui (cadastro-campos.js não tem mais comunicacao_ppgs).
            // Layout em famílias, segmentados e derivação de ano: comunicacao-ppgs-a4.js.
            campos: [
              'ies',
              'ppg',
              'nota',
              'situacao_pagina',
              'idiomas',
              'link',
              'traducao_verificada_em',
              'observacoes',
              'tema_id',
            ],
            obrigatorios: [
              'ies',
              'ppg',
              'nota',
              'situacao_pagina',
              'idiomas',
              'link',
              'traducao_verificada_em',
            ],
            ajustes: {
              ies: { tipo: 'select', opcoes: [], lista: 'ies', label: 'Instituição da rede', placeholder: 'Selecione a instituição…' },
              ppg: { tipo: 'select', opcoes: [], label: 'Programa (PPG)', placeholder: 'Selecione o programa…' },
              nota: {
                tipo: 'select',
                label: 'Nota CAPES',
                opcoes: [
                  { valor: '3', label: '3' },
                  { valor: '4', label: '4' },
                  { valor: '5', label: '5' },
                  { valor: '6', label: '6' },
                  { valor: '7', label: '7' },
                ],
              },
              situacao_pagina: {
                tipo: 'select',
                label: 'Situação da página',
                opcoes: [
                  { valor: 'ativa', label: 'Publicada e ativa' },
                  { valor: 'desatualizada', label: 'Em atualização' },
                  { valor: 'em_construcao', label: 'Em tradução' },
                  { valor: 'inativa', label: 'Inativa' },
                ],
              },
              idiomas: {
                tipo: 'checklist',
                label: 'Idiomas disponíveis',
                itens: ['Inglês', 'Espanhol', 'Francês', 'Outro(s)'],
              },
              link: { tipo: 'url', label: 'Link da página traduzida', placeholder: 'https://…' },
              traducao_verificada_em: { tipo: 'data', label: 'Data da verificação', maxHoje: true },
              observacoes: { tipo: 'area', label: 'Conteúdos disponíveis e observações', rows: 3, maxlength: 500, largo: true, placeholder: 'Linhas de pesquisa, corpo docente, editais para estrangeiros, regulamentos…' },
              tema_id: { tipo: 'select', opcoes: [], label: 'Tema', placeholder: 'Todos os temas' },
            },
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
            // Definição completa aqui (cadastro-campos.js não tem mais a variante disciplina).
            // Layout em famílias, semestre segmentado e idioma "Outro": disciplina-a4.js.
            campos: ['nome', 'instituicao_id', 'ppg_id', 'idioma', 'ano_letivo', 'semestre', 'matriculados', 'tema_id', 'arquivo_id'],
            obrigatorios: ['instituicao_id', 'ppg_id', 'nome', 'idioma', 'ano_letivo', 'semestre', 'matriculados'],
            ajustes: {
              nome: { tipo: 'texto', label: 'Nome da disciplina', placeholder: 'Nome completo da disciplina' },
              instituicao_id: { tipo: 'select', label: 'Instituição da rede', opcoes: [], lista: 'ies', placeholder: 'Selecione a instituição…' },
              ppg_id: { tipo: 'select', label: 'Programa (PPG)', opcoes: [], placeholder: 'Selecione o programa…' },
              idioma: {
                tipo: 'select',
                label: 'Idioma',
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
              ano_letivo: { tipo: 'numero', label: 'Ano letivo', min: 2000, max: 2100, step: 1, placeholder: 'Ex.: 2026' },
              semestre: {
                tipo: 'select',
                label: 'Semestre',
                opcoes: [
                  { valor: '1', label: '1º semestre' },
                  { valor: '2', label: '2º semestre' },
                ],
              },
              matriculados: { tipo: 'numero', label: 'Discentes matriculados', min: 0, step: 1, placeholder: 'Ex.: 15' },
              tema_id: { tipo: 'select', label: 'Tema', opcoes: [], placeholder: 'Todos os temas' },
              arquivo_id: { tipo: 'arquivo', label: 'Ementa ou plano de ensino (PDF)', accept: 'application/pdf' },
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
                     'publico_estimado', 'publico_internacional', 'is_seminario_anual_rede', 'descricao', 'tema_id', 'arquivo_id'],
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
              is_seminario_anual_rede: { tipo: 'checkbox', label: 'Este é o seminário anual da Rede (Edital, item 7.3)', colSpan: 12 },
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
            // Continente e BRICS são derivados do país no backend (BRICS em coluna própria,
            // o país conta no continente e também em BRICS).
            campos: ['instituicao_id', 'tipo_fluxo', 'pais', 'formato', 'modalidade', 'categoria_beneficiario', 'agencia_fomento', 'com_acordo', 'qtd_bolsas', 'ano_referencia', 'tema_id'],
            obrigatorios: ['instituicao_id', 'tipo_fluxo', 'pais', 'formato', 'modalidade', 'qtd_bolsas'],
            ajustes: {
              instituicao_id: {
                tipo: 'select',
                label: 'Instituição (IES)',
                opcoes: [],
                span: 2,
                colSpan: 4,
                dica: 'Sigla da IES participante da Rede',
              },
              pais: {
                tipo: 'texto',
                lista: 'paises',
                label: 'País',
                span: 2,
                colSpan: 4,
                placeholder: 'Destino (saída) ou origem (entrada)',
                dica: 'Continente e BRICS são preenchidos automaticamente a partir do país',
              },
              formato: {
                tipo: 'select',
                label: 'Formato',
                span: 2,
                colSpan: 4,
                opcoes: [
                  { valor: 'presencial', label: 'Presencial' },
                  { valor: 'virtual', label: 'Virtual' },
                  { valor: 'hibrido', label: 'Híbrido' },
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
                tipo: 'numero',
                label: 'Ano de Referência',
                span: 1,
                colSpan: 3,
                min: 2017,
                max: 2024,
                placeholder: 'Ex.: 2022',
                dica: 'Ano da linha de base (2017 a 2024)',
              },
            },
          },
          colunas: [
            { campo: 'instituicao_id', label: 'IES', tipo: 'badge' },
            { campo: 'tipo_fluxo', label: 'Fluxo', tipo: 'badge' },
            { campo: 'modalidade', label: 'Modalidade' },
            { campo: 'pais', label: 'País' },
            { campo: 'continente_label', label: 'Continente / Região' },
            { campo: 'is_brics', label: 'BRICS', tipo: 'sim_nao' },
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
              'categoria', 'tipo_manual', 'subtipo', 'ano',
              'titulo', 'veiculo', 'issn_isbn',
              'is_veiculo_internacional', 'pais_veiculo',
              'doi', 'coautores_estrangeiros', 'paises_coautores',
              'possui_credito_capes', 'is_destaque_impacto'
            ],
            // Critério D6: veículo internacional OU coautoria estrangeira —
            // coautores só são exigidos quando o veículo não é internacional.
            obrigatorios: ['instituicao_id', 'tema_id', 'fase_projeto', 'categoria', 'tipo_manual', 'titulo', 'ano', 'veiculo', 'is_veiculo_internacional', 'possui_credito_capes'],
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
              tipo_manual: {
                tipo: 'select',
                label: 'Tipo oficial (Manual 6.2.5)',
                colSpan: 4,
                opcoes: [
                  { valor: 'BIBLIOGRAFICA', label: 'Bibliográfica' },
                  { valor: 'TECNICA', label: 'Técnica / tecnológica' },
                  { valor: 'ARTISTICO_CULTURAL', label: 'Artístico-cultural' },
                  { valor: 'TRABALHO_DE_CONCLUSAO', label: 'Trabalho de conclusão' },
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
              is_veiculo_internacional: {
                tipo: 'booleano',
                label: 'Publicado em veículo internacional?',
                colSpan: 6,
                dica: 'Periódico/editora sediado fora do Brasil. Preenchido automaticamente pelo ISSN (OpenAlex) quando disponível',
              },
              pais_veiculo: {
                tipo: 'texto',
                label: 'País do veículo',
                colSpan: 6,
                placeholder: 'Código ISO de 2 letras (ex.: GB, US, DE)',
                visivelQuando: { campo: 'is_veiculo_internacional', valor: 'sim' },
              },
              paises_coautores: {
                tipo: 'lista',
                label: 'Países dos coautores',
                colSpan: 12,
                largo: true,
                placeholder: 'Códigos ISO de 2 letras separados por vírgula (ex.: PT, US, FR)',
                dica: 'Inclua apenas países de instituições estrangeiras; o Brasil não conta como coautoria internacional',
              },
              coautores_estrangeiros: {
                tipo: 'area',
                label: 'Coautores internacionais',
                obrigatorioQuando: { campo: 'is_veiculo_internacional', valores: ['nao', ''] },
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
                label: 'Destaque de impacto na sociedade (até 3 por IES)',
                colSpan: 6,
                dica: 'Limite de 3 produções em destaque por IES (Anexo II 2.4.2) — 18 na rede',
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
            { campo: 'tipo_entidade', label: 'Tipo', tipo: 'badge', rotulos: {
                EMPRESA: 'Empresa', GOVERNO: 'Governo', TERCEIRO_SETOR: 'Terceiro setor',
                SOCIEDADE_CIVIL: 'Sociedade civil', POLO_INOVACAO: 'Polo de inovação',
                INSTITUICAO_CULTURAL: 'Instituição cultural',
              } },
            { campo: 'instituicao_id', label: 'IES' },
            { campo: 'tema_id', label: 'Tema' },
            { campo: 'pais', label: 'País' },
            { campo: 'eixos_atuacao', label: 'Eixos', vazio: 'não informado', rotulos: {
                ensino: 'Ensino', pesquisa: 'Pesquisa', extensao: 'Extensão', inovacao: 'Inovação',
                lideranca: 'Liderança', empreendedorismo: 'Empreendedorismo', economia_criativa: 'Economia criativa',
                sustentabilidade_economica: 'Sustentabilidade econômica', consciencia_social_ambiental: 'Consciência social e ambiental',
              } },
            { campo: 'justificativa', label: 'Justificativa / Objeto' },
          ],

          cadastro: {
            titulo: 'Parceria / Acordo Intersetorial',
            exclusivo: true,
            semResto: true,
            campos: [
              'instituicao_id', 'tema_id', 'nome_entidade',
              'tipo_entidade', 'pais', 'is_internacional',
              'eixos_atuacao',
              'status', 'instrumento_formalizacao', 'data_inicio', 'data_fim',
              'justificativa', 'arquivo_id'
            ],
            obrigatorios: ['instituicao_id', 'tema_id', 'nome_entidade', 'tipo_entidade', 'eixos_atuacao', 'justificativa'],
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
                  { valor: 'INSTITUICAO_CULTURAL', label: 'Instituições Culturais' },
                ],
                enumLabels: {
                  EMPRESA: 'Empresas & Setor Produtivo',
                  GOVERNO: 'Governo & Órgãos Públicos',
                  TERCEIRO_SETOR: 'Terceiro Setor & Fundações',
                  SOCIEDADE_CIVIL: 'Sociedade Civil Organizada',
                  POLO_INOVACAO: 'Polos de Inovação & Parques Científicos',
                  INSTITUICAO_CULTURAL: 'Instituições Culturais',
                },
                span: 2,
                colSpan: 4,
              },
              pais: {
                label: 'País da Entidade',
                colSpan: 4,
                dica: 'Entidade sediada fora do Brasil é marcada como internacional automaticamente',
              },
              is_internacional: {
                tipo: 'booleano',
                semVazio: true,
                label: 'Parceria internacional?',
                colSpan: 4,
                dica: 'Marque "Sim" para organismos internacionais atuando no Brasil (ex.: UNESCO, ACNUR)',
              },
              eixos_atuacao: {
                tipo: 'checklist',
                label: 'Eixos de atuação (Anexo III · Dim. 7)',
                largo: true,
                colSpan: 12,
                dica: 'Selecione um ou mais focos da parceria',
                opcoes: [
                  { valor: 'ensino', label: 'Ensino' },
                  { valor: 'pesquisa', label: 'Pesquisa' },
                  { valor: 'extensao', label: 'Extensão' },
                  { valor: 'inovacao', label: 'Inovação' },
                  { valor: 'lideranca', label: 'Liderança' },
                  { valor: 'empreendedorismo', label: 'Empreendedorismo' },
                  { valor: 'economia_criativa', label: 'Economia criativa' },
                  { valor: 'sustentabilidade_economica', label: 'Sustentabilidade econômica' },
                  { valor: 'consciencia_social_ambiental', label: 'Consciência social e ambiental' },
                ],
              },
              status: {
                tipo: 'select',
                label: 'Status da Parceria',
                colSpan: 4,
                opcoes: [
                  { valor: 'em_prospeccao', label: 'Em prospecção' },
                  { valor: 'ativa', label: 'Ativa' },
                  { valor: 'encerrada', label: 'Encerrada' },
                ],
              },
              instrumento_formalizacao: {
                label: 'Instrumento de Formalização',
                colSpan: 4,
                placeholder: 'Ex.: ACT, Convênio, Protocolo de Intenções',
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
            { campo: 'tipo_producao', label: 'Tipo', tipo: 'badge', rotulos: {
                patente: 'Patente', tecnica: 'Tecnologia social / técnica', artigo: 'Artigo aplicado',
                software: 'Software', relatorio_tecnico: 'Relatório técnico',
                politica_publica: 'Política pública', outro: 'Outro',
                INTEGRACAO_SOCIEDADE_CIVIL: 'Integração com a sociedade civil',
              } },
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
              'parceiro_id', 'nome_parceiro', 'autores',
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
