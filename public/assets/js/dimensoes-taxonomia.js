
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
            { campo: 'pei_publicado', label: 'PEI no PDI', tipo: 'badge' },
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
          campoData: 'inicio',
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
            { campo: 'inicio', label: 'Início', tipo: 'data' },
            { campo: 'fim', label: 'Fim', tipo: 'data' },
            { campo: 'status_vigencia', label: 'Status', tipo: 'badge' },
          ],
          cadastro: {
            titulo: 'acordo / convênio',
            exclusivo: true,
            campos: [
              'instituicao_id',
              'nome_parceiro',
              'pais',
              'numero_processo',
              'tipo_parceria',
              'tema_id',
              'inicio',
              'fim',
              'beneficiados_cotutela',
              'ppgs_envolvidos',
              'beneficiarios_mobilidade',
              'descricao'
            ],
            obrigatorios: ['instituicao_id', 'nome_parceiro', 'pais', 'tipo_parceria', 'inicio'],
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
                dica: 'País do parceiro (região e BRICS inferidos automaticamente)'
              },
              numero_processo: {
                tipo: 'texto',
                label: 'Número do processo',
                placeholder: 'Ex: 23070.012345/2024-12',
                span: 3,
                colSpan: 6,
                dica: 'SEI ou processo interno, quando houver'
              },
              tipo_parceria: {
                tipo: 'select',
                label: 'Tipo de parceria',
                placeholder: 'Selecione o tipo de parceria…',
                opcoes: [
                  'Cotutela / Dupla Titulação',
                  'Mobilidade (Discente / Docente)',
                  'Pesquisa & Inovação',
                  'Redes, Grupos & Consórcios',
                  'Ensino & Desenvolvimento Curricular',
                  'Outros / Cooperação Institucional Ampla'
                ],
                span: 3,
                colSpan: 6,
                dica: 'Categoria do instrumento de cooperação'
              },
              tema_id: {
                tipo: 'select',
                label: 'Tema estratégico',
                placeholder: 'Selecione o tema estratégico…',
                span: 3,
                colSpan: 6,
                dica: 'Tema estratégico da rede associado'
              },
              inicio: {
                tipo: 'data',
                label: 'Data de início',
                span: 3,
                colSpan: 6,
                dica: 'Início da vigência'
              },
              fim: {
                tipo: 'data',
                label: 'Data de fim',
                span: 3,
                colSpan: 6,
                dica: 'Fim da vigência (status inferido automaticamente)'
              },
              beneficiados_cotutela: {
                tipo: 'numero',
                label: 'Nº de Beneficiários (Cotutela)',
                span: 3,
                visivelQuando: { campo: 'tipo_parceria', valor: 'Cotutela / Dupla Titulação' },
                dica: 'Discentes beneficiados'
              },
              ppgs_envolvidos: {
                tipo: 'texto',
                label: 'PPGs Envolvidos (separados por vírgula)',
                placeholder: 'Ex: Biologia, Química, Computação',
                span: 3,
                visivelQuando: { campo: 'tipo_parceria', valor: 'Cotutela / Dupla Titulação' },
                dica: 'Programas de Pós-Graduação participantes'
              },
              beneficiarios_mobilidade: {
                tipo: 'numero',
                label: 'Nº de Beneficiários (Mobilidade)',
                span: 6,
                visivelQuando: { campo: 'tipo_parceria', valor: 'Mobilidade (Discente / Docente)' },
                dica: 'Total de discentes e docentes em mobilidade'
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
            ajustes: {
              nome: { span: 6, colSpan: 12, largo: true },
              ppg: { span: 4, colSpan: 8 },
              ies: { span: 2, colSpan: 4 },
              docente_responsavel: { colSpan: 5 },
              vinculo_docente: { colSpan: 4 },
              idioma: {
                tipo: 'select',
                label: 'Idioma',
                span: 3,
                colSpan: 3,
                opcoes: [
                  { valor: 'ingles', label: 'Inglês' },
                  { valor: 'espanhol', label: 'Espanhol' },
                  { valor: 'frances', label: 'Francês' },
                  { valor: 'alemao', label: 'Alemão' },
                  { valor: 'italiano', label: 'Italiano' },
                  { valor: 'portugues', label: 'Português (PLE)' },
                  { valor: 'libras', label: 'Libras' },
                  { valor: 'outro', label: 'Outro idioma' },
                ],
              },
              modalidade: {
                tipo: 'select',
                label: 'Modalidade',
                colSpan: 3,
                placeholder: 'Selecione a modalidade...',
                opcoes: [
                  { valor: 'presencial', label: 'Presencial' },
                  { valor: 'hibrida', label: 'Híbrida' },
                  { valor: 'remota', label: 'Remota / EAD' },
                ],
              },
              periodo: { span: 3, colSpan: 3 },
              carga_horaria: { span: 3, colSpan: 3 },
              discentes_matriculados: { span: 3, colSpan: 3 },
              ementa_resumo: { span: 6, colSpan: 12, largo: true },
            },
          },
          colunas: [
            { campo: 'nome', label: 'Disciplina' },
            { campo: 'ppg', label: 'PPG' },
            { campo: 'ies', label: 'IES' },
            { campo: 'idioma', label: 'Idioma' },
            { campo: 'carga_horaria', label: 'CH', tipo: 'numero' },
            { campo: 'discentes_matriculados', label: 'Discentes', tipo: 'numero' },
            { campo: 'docentes_envolvidos', label: 'Docentes', tipo: 'numero' },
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
            ajustes: {
              nome: { span: 6, colSpan: 12, largo: true },
              idioma: {
                tipo: 'select',
                label: 'Idioma',
                colSpan: 4,
                opcoes: [
                  { valor: 'ingles', label: 'Inglês' },
                  { valor: 'espanhol', label: 'Espanhol' },
                  { valor: 'frances', label: 'Francês' },
                  { valor: 'alemao', label: 'Alemão' },
                  { valor: 'italiano', label: 'Italiano' },
                  { valor: 'portugues', label: 'Português (PLE)' },
                  { valor: 'libras', label: 'Libras' },
                  { valor: 'outro', label: 'Outro idioma' },
                ],
              },
              modalidade: {
                tipo: 'select',
                label: 'Modalidade',
                colSpan: 4,
                obrigatorio: true,
                placeholder: 'Selecione a modalidade...',
                opcoes: [
                  { valor: 'presencial', label: 'Presencial' },
                  { valor: 'remoto', label: 'Remoto' },
                  { valor: 'hibrido', label: 'Híbrido' },
                ],
              },
              tipo: {
                tipo: 'select',
                label: 'Tipo',
                colSpan: 4,
                obrigatorio: true,
                dica: 'Tipologias da CAPES:\nIdioma Estrangeiro/IsF: Capacitação em línguas estrangeiras.\nPLE: Português para Estrangeiros (acolhimento).\nPreparatório: Suporte para PDSE / Cotutela.\nIntercultural/COIL: Aprendizagem colaborativa internacional.',
                opcoes: [
                  { valor: 'idioma_estrangeiro', label: 'Idioma Estrangeiro / IsF' },
                  { valor: 'portugues_estrangeiros', label: 'Português para Estrangeiros (PLE)' },
                  { valor: 'preparatorio', label: 'Preparatório (PDSE / Cotutela)' },
                  { valor: 'intercultural', label: 'Interculturalidade & COIL' },
                ],
              },
              ies: { tipo: 'select', opcoes: [], colSpan: 4, placeholder: 'Selecione a IES...' },
              parceiro: { span: 4, colSpan: 8 },
              publico_alvo: {
                tipo: 'checklist',
                colSpan: 6,
                itens: [
                  'Discentes de Graduação',
                  'Discentes de Pós-Graduação',
                  'Docentes',
                  'Técnicos-Administrativos',
                  'Comunidade Externa',
                ],
              },
              periodo: { colSpan: 6, obrigatorio: true },
              status: {
                tipo: 'select',
                label: 'Status',
                colSpan: 4,
                obrigatorio: true,
                placeholder: 'Selecione o status...',
                opcoes: [
                  { valor: 'em_andamento', label: 'Em andamento' },
                  { valor: 'concluido', label: 'Concluído' },
                  { valor: 'planejado', label: 'Planejado' },
                ],
              },
              vagas: { span: 2, colSpan: 4 },
              inscritos: { span: 2, colSpan: 4 },
              carga_horaria: { span: 2, colSpan: 4 },
              certificacao: { span: 2, colSpan: 4 },
              compartilhado_rede: { span: 2, colSpan: 4 },
              descricao: { span: 6, colSpan: 12, largo: true },
            },
          },
          colunas: [
            { campo: 'nome', label: 'Curso / Iniciativa' },
            { campo: 'tipo', label: 'Tipo', tipo: 'badge' },
            { campo: 'idioma', label: 'Idioma' },
            { campo: 'ies', label: 'IES' },
            { campo: 'ppg', label: 'PPG' },
            { campo: 'discentes_matriculados', label: 'Discentes', tipo: 'numero' },
            { campo: 'docentes_envolvidos', label: 'Docentes', tipo: 'numero' },
            { campo: 'vagas', label: 'Vagas', tipo: 'numero' },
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
          campoData: 'data_inicio',
          filtro: { campo: 'registro', valor: 'evento' },
          colapsavel: true,
          colapsadoPadrao: true,
          cadastro: {
            titulo: 'Evento',
            exclusivo: true,
            campos: ['titulo', 'tipo', 'modalidade', 'ies', 'data_inicio', 'data_fim',
                     'publico_estimado', 'publico_internacional', 'idiomas',
                     'transmissao_online', 'parceiros', 'local', 'descricao',
                     'paises_representados', 'tema_vinculado', 'seminario_anual_rede'],
            obrigatorios: ['titulo', 'tipo', 'ies', 'data_inicio'],
            ajustes: {
              titulo: { label: 'Título do evento / atividade', span: 6, colSpan: 12, largo: true },
              tipo: {
                tipo: 'select', label: 'Tipo de Evento', span: 2, colSpan: 4,
                opcoes: [
                  { valor: 'seminario', label: 'Seminário' },
                  { valor: 'congresso', label: 'Congresso' },
                  { valor: 'conferencia', label: 'Conferência' },
                  { valor: 'reuniao_rede', label: 'Reunião da Rede' },
                  { valor: 'aula_magna', label: 'Aula Magna' },
                  { valor: 'coloquio', label: 'Colóquio' },
                  { valor: 'workshop', label: 'Workshop' },
                  { valor: 'simposio', label: 'Simpósio' },
                  { valor: 'oficina', label: 'Oficina / COIL' },
                  { valor: 'outro', label: 'Outro' },
                ],
              },
              modalidade: {
                tipo: 'select', label: 'Formato / Modalidade', span: 2, colSpan: 4,
                opcoes: [
                  { valor: 'presencial', label: 'Presencial no Campus' },
                  { valor: 'virtual', label: 'Virtual / COIL' },
                  { valor: 'hibrido', label: 'Híbrido' },
                ],
              },
              ies: { tipo: 'select', label: 'IES da Rede', span: 2, colSpan: 4 },
              data_inicio: { tipo: 'data', label: 'Data de início', span: 3, colSpan: 6 },
              data_fim: { tipo: 'data', label: 'Data de término', span: 3, colSpan: 6 },
              publico_estimado: { tipo: 'numero', label: 'Público Total', span: 3, colSpan: 6 },
              publico_internacional: { tipo: 'numero', label: 'Público Internacional', span: 3, colSpan: 6 },
              idiomas: { tipo: 'lista', label: 'Idiomas', span: 3, colSpan: 6, placeholder: 'Ex.: Português, Inglês' },
              transmissao_online: { tipo: 'booleano', label: 'Transmissão online', span: 3, colSpan: 6 },
              parceiros: { tipo: 'lista', label: 'Instituições parceiras', span: 3, colSpan: 6, placeholder: 'Ex.: AUGM, UFG' },
              local: { label: 'Local / Campus', span: 3, colSpan: 6, placeholder: 'Ex.: Campus Samambaia' },
              descricao: { tipo: 'area', label: 'Descrição / Informações adicionais', span: 6, colSpan: 12, largo: true },
              paises_representados: { tipo: 'lista', label: 'Países representados', span: 3, colSpan: 6, placeholder: 'Ex.: França, Alemanha, Portugal' },
              tema_vinculado: {
                tipo: 'select',
                label: 'Tema estratégico',
                colSpan: 6,
                placeholder: 'Selecione o tema estratégico...',
                opcoes: [],
              },
              seminario_anual_rede: { tipo: 'booleano', label: 'Seminário anual da Rede', span: 3, colSpan: 6 },
            },
          },
          colunas: [
            { campo: 'ies', label: 'IES', tipo: 'badge' },
            { campo: 'titulo', label: 'Evento / Atividade' },
            { campo: 'tipo', label: 'Tipo', tipo: 'badge' },
            { campo: 'modalidade_label', label: 'Formato', tipo: 'badge' },
            { campo: 'idiomas', label: 'Idiomas', tipo: 'lista' },
            { campo: 'data_inicio', label: 'Início', tipo: 'data' },
            { campo: 'publico_estimado', label: 'Público Total', tipo: 'numero' },
            { campo: 'publico_internacional', label: 'Público Int.', tipo: 'numero' },
          ],
        },
        {
          colecao: 'presencas_internacionais',
          titulo: 'Estrangeiros Presentes nas IES',
          campoData: 'inicio',
          colapsavel: true,
          colapsadoPadrao: true,
          colunas: [
            { campo: 'ies', label: 'IES', tipo: 'badge' },
            { campo: 'nome', label: 'Docente / Pesquisador / Coorte' },
            { campo: 'categoria_label', label: 'Categoria', tipo: 'badge' },
            { campo: 'pais', label: 'País de Origem' },
            { campo: 'continente', label: 'Continente' },
            { campo: 'instituicao_origem', label: 'Instituição de Origem' },
            { campo: 'ppg', label: 'PPG / Unidade' },
            { campo: 'qtd_representada', label: 'Efetivo', tipo: 'numero' },
            { campo: 'inicio', label: 'Desde', tipo: 'data' },
          ],
          cadastro: {
            titulo: 'Estrangeiro Presente',
            exclusivo: true,
            campos: ['identificador', 'nome', 'categoria', 'pais',
                     'ies', 'natureza_vinculo', 'ppg', 'instituicao_origem',
                     'qtd_representada', 'inicio', 'fim',
                     'observacao'],
            obrigatorios: ['identificador', 'categoria', 'pais', 'ies',
                           'natureza_vinculo', 'inicio'],
            ajustes: {
              identificador: {
                label: 'Identificador na IES', colSpan: 4,
                dica: 'matrícula ou SIAPE — não é documento, e é o que permite '
                    + 'contar a mesma pessoa uma vez só',
              },
              nome: {
                label: 'Nome / Coorte ou Atividade', colSpan: 8,
                dica: 'identificação acadêmica ou grupo vinculado',
              },
              categoria: {
                tipo: 'select', label: 'Categoria', colSpan: 4,
                opcoes: [
                  { valor: 'docente', label: 'Docente Visitante' },
                  { valor: 'pesquisador', label: 'Pesquisador' },
                  { valor: 'pos_graduando', label: 'Pós-Graduando' },
                  { valor: 'tecnico', label: 'Técnico Administrativo' },
                ],
              },
              pais: { label: 'País de origem', lista: 'paises', dica: '', colSpan: 4 },
              ies: { tipo: 'select', label: 'IES da Rede', colSpan: 4, dica: 'Instituição participante da Rede' },
              natureza_vinculo: {
                tipo: 'select', label: 'Natureza do vínculo', colSpan: 4,
                dica: 'quem veio por mobilidade NÃO entra aqui — está na '
                    + 'dimensão 5',
                opcoes: [
                  { valor: 'contratado', label: 'Contratado no Quadro' },
                  { valor: 'pos_doc', label: 'Pós-Doutorado' },
                  { valor: 'matriculado', label: 'Matriculado Regular' },
                  { valor: 'cooperacao_sem_bolsa', label: 'Cooperação sem Bolsa' },
                  { valor: 'bolsista', label: 'Bolsista (Agência de Fomento)' },
                  { valor: 'mobilidade', label: 'Mobilidade / Intercâmbio' },
                  { valor: 'outro', label: 'Outro' },
                ],
              },
              ppg: { label: 'PPG / Unidade', colSpan: 4, placeholder: 'Ex.: PPG em Química' },
              instituicao_origem: { label: 'Instituição de Origem', colSpan: 4, placeholder: 'Ex.: Université de Rouen' },
              qtd_representada: {
                tipo: 'numero',
                label: 'Quantidade de pessoas',
                colSpan: 4,
                min: 1,
                placeholder: '1',
                dica: 'Informe 1 para cadastro individual ou o total de integrantes se for um grupo/coorte',
              },
              inicio: { tipo: 'data', label: 'Presente desde', dica: '', colSpan: 4 },
              fim: {
                tipo: 'data', label: 'Até', colSpan: 4,
                dica: 'em branco, se ainda está',
              },
              observacao: { tipo: 'area', label: 'Observação', colSpan: 12, largo: true, dica: '' },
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
                     'paises_representados', 'descricao'],
            obrigatorios: ['titulo', 'tipo', 'ies', 'data_inicio'],
            ajustes: {
              titulo: { label: 'Ação / Programa de Acolhimento', colSpan: 8, dica: '' },
              tipo: {
                tipo: 'select', label: 'Tipo / Eixo', colSpan: 4,
                opcoes: [
                  { valor: 'recepcao', label: 'Recepção e Orientação' },
                  { valor: 'moradia', label: 'Moradia e Assistência' },
                  { valor: 'apoio_linguistico', label: 'Apoio Linguístico (PLE)' },
                  { valor: 'integracao_cultural', label: 'Integração Cultural' },
                  { valor: 'alimentacao', label: 'Alimentação / RU' },
                  { valor: 'apoio_psicossocial', label: 'Apoio Psicossocial / Guia' },
                  { valor: 'regularizacao_migratoria', label: 'Documentação / Regularização Migratória' },
                  { valor: 'outro', label: 'Outro' },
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
            campos: ['instituicao_id', 'continente', 'tipo_fluxo', 'modalidade', 'qtd_bolsas', 'ano_referencia'],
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
              'beneficiario', 'ies', 'vinculo_tipo',
              'modalidade', 'destino', 'autorizacao_capes',
              'data_inicio', 'data_fim',
              'motivo', 'data_solicitacao'
            ],
            obrigatorios: ['beneficiario', 'ies', 'vinculo_tipo', 'modalidade', 'destino', 'data_inicio'],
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
              vinculo_tipo: {
                tipo: 'select',
                label: 'Vínculo Funcional / Acadêmico',
                span: 2,
                colSpan: 4,
                dica: 'Categoria do beneficiário na IES',
                opcoes: [
                  { valor: 'Docente Permanente', label: 'Docente Permanente' },
                  { valor: 'Pesquisador', label: 'Pesquisador' },
                  { valor: 'Discente de Doutorado', label: 'Discente de Doutorado' },
                  { valor: 'Discente de Mestrado', label: 'Discente de Mestrado' },
                  { valor: 'Técnico Administrativo', label: 'Técnico Administrativo' },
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
            { campo: 'tipo', label: 'Tipo', tipo: 'badge' },
            { campo: 'veiculo', label: 'Veículo' },
            { campo: 'ies', label: 'IES' },
            { campo: 'status', label: 'Status', tipo: 'badge' },
            { campo: 'coautoria', label: 'Coautoria int.', tipo: 'sim_nao' },
            { campo: 'acesso_aberto', label: 'Acesso aberto', tipo: 'sim_nao' },
          ],
          cadastro: {
            titulo: 'Produção Intelectual em Colaboração Internacional',
            exclusivo: true,
            fixos: { coautoria_internacional: true },
            campos: [
              'ies', 'tema_rede',
              'tipo', 'titulo',
              'ano', 'veiculo', 'issn_isbn',
              'doi',
              'coautores_estrangeiros',
              'destaque_impacto_sociedade', 'fomentadoras'
            ],
            obrigatorios: ['ies', 'tipo', 'titulo', 'ano', 'veiculo', 'coautores_estrangeiros'],
            ajustes: {
              ies: {
                tipo: 'select',
                opcoes: [],
                label: 'IES de vínculo',
                colSpan: 6,
                placeholder: 'Selecione a IES da rede…',
                dica: 'Instituição participante da Rede GAIA',
              },
              tema_rede: {
                tipo: 'select',
                label: 'Tema estratégico da rede',
                colSpan: 6,
                placeholder: 'Selecione o tema (1 a 4)…',
                dica: 'Tema prioritário associado ao projeto',
                opcoes: [
                  { valor: '1', label: 'Tema 1: Biodiversidade e Sustentabilidade' },
                  { valor: '2', label: 'Tema 2: Saúde Única' },
                  { valor: '3', label: 'Tema 3: Equidade, Diversidade e Redução das Desigualdades' },
                  { valor: '4', label: 'Tema 4: Ciência e Inovação para o Desenvolvimento Sustentável' },
                ],
              },
              tipo: {
                tipo: 'select',
                label: 'Tipo de produção',
                colSpan: 4,
                placeholder: 'Selecione o tipo…',
                opcoes: [
                  'Artigo em periódico indexado',
                  'Capítulo de livro',
                  'Livro publicado',
                  'Trabalho completo em anais de evento',
                  'Patente / Registro de propriedade intelectual',
                  'Software / Produto tecnológico',
                  'Outro',
                ],
              },
              titulo: {
                tipo: 'texto',
                label: 'Título da produção',
                colSpan: 8,
                placeholder: 'Título completo da obra, artigo, patente ou produto tecnológico',
              },
              ano: {
                tipo: 'numero',
                label: 'Ano de publicação',
                colSpan: 2,
                min: 2017,
                max: 2031,
                placeholder: 'Ex.: 2024',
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
                colSpan: 4,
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
              destaque_impacto_sociedade: {
                tipo: 'select',
                label: 'Destaque de impacto na sociedade (setor não acadêmico)',
                colSpan: 4,
                placeholder: 'Selecione…',
                opcoes: ['Não', 'Sim'],
              },
              fomentadoras: {
                tipo: 'texto',
                label: 'Agências fomentadoras / Crédito CAPES',
                colSpan: 8,
                placeholder: 'Ex.: CAPES (Código 001), FAPEG, Horizon Europe',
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
