/**
 * dimensoes-taxonomia.js — As 7 dimensões do Anexo III e o que cada uma mostra.
 *
 * Taxonomia, não dado: as sete dimensões vêm do Edital 13/2025 e não mudam por
 * rede. É o mesmo critério pelo qual as constantes do Anexo IV e as tabelas de
 * diária ficaram no código — pertencem ao programa, não ao cliente.
 *
 * Cada dimensão declara:
 *   num, slug, nome, resumo   identidade e o texto do Anexo III, condensado
 *   diagIdx                   posição em `diagnostico.base[]` / `atual[]`,
 *                             que são number[7], um valor por dimensão
 *   diagCampos                campos de `diagnostico` que são desta dimensão,
 *                             cada um com o nome pelo qual a tela o chama —
 *                             a chave sozinha (`governanca_institucional`) na
 *                             tela parece variável não substituída, e nenhum
 *                             deles está no catálogo de cadastro: são objetos,
 *                             que o catálogo exclui de propósito
 *   blocos                    coleções de domínio, com as colunas a exibir
 *
 * `filtro` num bloco existe por causa de `curriculo_internacional`, que é
 * polimórfica: disciplina e curso são Dimensão 3, evento é Dimensão 4.
 *
 * `detalhe` aponta o módulo antigo, que continua existindo como segundo nível
 * — a dimensão dá a leitura, o módulo dá a operação.
 */
(function () {
  'use strict';

  /**
   * O que uma parceria pede, e o que ela so' oferece.
   *
   * As duas telas de parceria — o convenio internacional (dimensao 2) e a acao
   * com o setor nao academico (dimensao 7) — pediam o catalogo inteiro: dezoito
   * campos a' vista num caso, sete no outro, com regiao, BRICS, presenca
   * permanente e quantidade de beneficiados cobrados de quem so' queria
   * registrar que existe um acordo com Coimbra.
   *
   * O que se pergunta agora e' o que quem cadastra tem na mao ao abrir a tela:
   * com quem, de onde, de quando a quando, e para que. O resto continua no
   * formulario, em "Outros campos", e sem asterisco.
   *
   * Regiao e BRICS saem da COBRANCA, e nao do modelo: os dois se derivam do
   * pais, e derivar e' o passo seguinte — por ora esperam na gaveta, em vez de
   * serem perguntados a quem ja' informou o pais na linha de cima.
   */

  // A instituicao com o pais dela, uma por linha. Nasceu de uma frase de quem
  // usa: "as vezes o convenio e' com umas 4 universidades, cada uma de um
  // pais". Um par instituicao/pais guarda a primeira e perde as outras tres.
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

  // As larguras montam as linhas: quem (4+2), quando e para que (2+2+2), e
  // com quem mais (a linha inteira). O nome do parceiro e' o campo que mais
  // recebe texto — 'Universidade de Santiago de Compostela' nao cabe em 1/3 de
  // painel —, e o pais, com a lista sugerindo, cabe em menos.
  const CAMPO_PAIS = { label: 'País', lista: 'paises', dica: '', span: 2 };

  // ── Dimensao 2, e o corte de 2025 ───────────────────────────────────
  //
  // O Anexo III conta, para 6.2.2, 6.2.3 e 6.2.4, o que foi firmado "nos
  // ultimos 8 anos (2017 a 2024)" — a Rede estendeu ate' 2025.
  //
  // NAO ha' formulario separado para esse passivo, e e' o ponto do desenho: a
  // DATA classifica. Cadastra-se a parceria com a data real dela, e um convenio
  // assinado em 2019 entra pela mesma tela e conta no diagnostico; um de 2026
  // conta no acompanhamento. `campoData`, em cada bloco, diz qual data decide;
  // `ANO_CORTE`, em `tabela.js`, diz onde e' a virada.
  //
  // O ganho nao e' de formulario: e' que as contagens do edital passam a ser
  // APURADAS em vez de declaradas — a diferenca entre um numero que se confere
  // e um que se acredita.
  //
  // TRES secoes, e nao uma com filtro. As contagens do edital sao de unidades
  // diferentes — acordos (6.2.2), PROGRAMAS e beneficiados (6.2.3), projetos
  // (6.2.4) —, e as relacoes entre elas sao n:n: uma parceria rende varias
  // cotutelas, um projeto se apoia em varias parcerias, uma parceria abriga
  // varios projetos. Nenhuma contagem sai da outra por conta, e por isso cada
  // uma tem o seu cadastro. Sem vinculo entre elas: o edital nunca pergunta
  // quantos projetos por acordo, e exigir o vinculo impediria de registrar a
  // cotutela cujo acordo guarda-chuva ninguem cadastrou.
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

  // Os objetos de acordo de cooperação internacional. A lista unifica cotutelas,
  // dupla titulação, projetos e redes sob o instrumento jurídico de convênio/acordo.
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
          colunas: [
            { campo: 'ies', label: 'IES' },
            { campo: 'papel', label: 'Papel', tipo: 'badge' },
            { campo: 'status', label: 'Status do PEI', tipo: 'badge' },
            { campo: 'data_envio', label: 'Envio / Vigência', tipo: 'data' },
            { campo: 'arquivo', label: 'Documento', tipo: 'link' },
          ],
          cadastro: {
            titulo: 'plano estratégico de internacionalização (PEI)',
            campos: ['ies', 'papel', 'status', 'data_envio', 'arquivo'],
            obrigatorios: ['ies', 'papel', 'status'],
            ajustes: {
              ies: { tipo: 'select', label: 'IES da Rede', opcoes: ['UFG', 'UNIFESP', 'UFRRJ', 'UNISC', 'IF Goiano', 'URCA'], span: 2 },
              papel: { tipo: 'select', label: 'Papel na Rede', opcoes: ['coordenadora', 'associada'], span: 2 },
              status: { tipo: 'select', label: 'Status de Aprovação', opcoes: ['aprovado', 'em_analise', 'em_atualizacao'], span: 2 },
              data_envio: { tipo: 'data', label: 'Data de Aprovação / Envio', span: 3 },
              arquivo: { tipo: 'arquivo', label: 'Arquivo do PEI (PDF)', span: 3 },
            },
          },
        },
        {
          colecao: 'governanca_ies',
          titulo: 'Infraestrutura e Recursos por IES',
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
            campos: ['ies', 'ano', 'pei_publicado', 'unidade_ri',
                     'centro_linguistico', 'recursos'],
            obrigatorios: ['ies', 'ano', 'pei_publicado', 'unidade_ri',
                           'centro_linguistico'],
            gaveta: ['pei_arquivo', 'unidade_ri_arquivo',
                     'centro_linguistico_arquivo', 'recursos_descricao',
                     'recursos_arquivo', 'sem_recursos',
                     'ppgs_nota_5', 'ppgs_nota_6', 'ppgs_nota_7',
                     'observacoes'],
            ajustes: {
              ies: {
                tipo: 'select',
                label: 'IES da Rede', span: 3,
                opcoes: ['UFG', 'UNIFESP', 'UFRRJ', 'UNISC', 'IF Goiano', 'URCA'],
                dica: 'Instituição participante da Rede',
              },
              ano: {
                tipo: 'numero', label: 'Ano de referência', span: 3,
                dica: 'até 2025 entra no diagnóstico; de 2026 em diante, no acompanhamento',
              },
              pei_publicado: {
                tipo: 'select', label: 'Possui PEI publicado e integrado ao PDI?', span: 6,
                opcoes: [
                  { valor: 'sim', label: 'Sim' },
                  { valor: 'nao', label: 'Não' },
                ],
              },
              unidade_ri: {
                tipo: 'select', span: 6,
                label: 'Possui unidade de relações internacionais no organograma da IES?',
                opcoes: [
                  { valor: 'sim', label: 'Sim' },
                  { valor: 'em_inclusao', label: 'Em processo de inclusão no organograma' },
                  { valor: 'nao', label: 'Não possuo unidade de RI' },
                ],
              },
              centro_linguistico: {
                tipo: 'select', label: 'Possui centro de capacitação linguística?', span: 6,
                opcoes: [
                  { valor: 'sim', label: 'Sim' },
                  { valor: 'parceria_externa',
                    label: 'Possuo parcerias com instituições fora da IES' },
                  { valor: 'nao', label: 'Não' },
                ],
              },
              recursos: {
                tipo: 'checklist', label: 'Recursos e infraestrutura', span: 6,
                dica: 'marque o que a instituição tem neste ano',
                itens: [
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
              pei_arquivo: {
                tipo: 'arquivo', label: 'PDF do PEI', span: 3,
                dicaArquivo: 'o plano publicado. PDF, até 10 MB.',
              },
              unidade_ri_arquivo: {
                tipo: 'arquivo', label: 'PDF do organograma', span: 3,
                dicaArquivo: 'organograma ou ato de criação da unidade. PDF, até 10 MB.',
              },
              centro_linguistico_arquivo: {
                tipo: 'arquivo', label: 'PDF do centro linguístico', span: 3,
                dicaArquivo: 'ato de criação, ou o termo da parceria externa. PDF, até 10 MB.',
              },
              recursos_arquivo: {
                tipo: 'arquivo', label: 'PDF dos recursos', span: 3,
                dicaArquivo: 'regulamento ou material que comprove. PDF, até 10 MB.',
              },
              recursos_descricao: {
                tipo: 'area', label: 'Descrição dos recursos', span: 6,
                dica: 'o formulário da CAPES pede uma descrição por tipo marcado',
              },
              sem_recursos: {
                tipo: 'booleano', span: 6,
                label: 'A instituição não possui recursos e infraestrutura para internacionalização',
              },
              ppgs_nota_5: { tipo: 'numero', label: 'PPGs nota 5', span: 2 },
              ppgs_nota_6: { tipo: 'numero', label: 'PPGs nota 6', span: 2 },
              ppgs_nota_7: { tipo: 'numero', label: 'PPGs nota 7', span: 2 },
              observacoes: { tipo: 'area', label: 'Observações', span: 6 },
            },
          },
        },
        {
          colecao: 'governanca',
          titulo: 'Matriz de Governança & Comitês',
          formato: 'texto',
          campos: [
            { campo: 'responsabilidades_comite_gestor', label: 'Responsabilidades do Comitê Gestor' },
            { campo: 'responsabilidades_comite_administrativo', label: 'Responsabilidades do Comitê Administrativo' },
            { campo: 'estrategias', label: 'Estratégias' },
            { campo: 'controle_monitoramento', label: 'Controle e monitoramento' },
            { campo: 'gestao_riscos_estrategia', label: 'Estratégia de gestão de riscos' },
            { campo: 'justificativa_composicao_rede', label: 'Justificativa da composição da Rede' },
            { campo: 'distribuicao_equitativa', label: 'Distribuição equitativa de recursos' },
          ],
        },
        {
          colecao: 'riscos',
          titulo: 'Registro de Riscos e Estratégias de Mitigação',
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
            campos: ['titulo', 'categoria', 'probabilidade', 'impacto', 'responsavel', 'status', 'mitigacao'],
            obrigatorios: ['titulo', 'categoria', 'probabilidade', 'impacto', 'responsavel', 'status'],
            ajustes: {
              titulo: { label: 'Descrição do Risco', span: 6 },
              categoria: { tipo: 'select', label: 'Categoria', opcoes: ['Operacional', 'Financeiro', 'Governança'], span: 2 },
              probabilidade: { tipo: 'select', label: 'Probabilidade', opcoes: ['baixa', 'media', 'alta'], span: 2 },
              impacto: { tipo: 'select', label: 'Impacto', opcoes: ['baixo', 'medio', 'alto'], span: 2 },
              responsavel: { label: 'Órgão / Responsável', span: 3 },
              status: { tipo: 'select', label: 'Status', opcoes: ['identificado', 'em_monitoramento', 'em_mitigacao', 'mitigado', 'monitorado'], span: 3 },
              mitigacao: { tipo: 'area', label: 'Ação / Estratégia de Mitigação', span: 6 },
            },
          },
        },
        {
          colecao: 'comunicacao',
          titulo: 'Comunicação e Divulgação Multilíngue',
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
            campos: ['titulo', 'tipo', 'canal', 'ies', 'data', 'idioma', 'link', 'cita_capes'],
            obrigatorios: ['titulo', 'tipo', 'data'],
            gaveta: ['autor', 'destaque', 'resumo'],
            ajustes: {
              titulo: { label: 'Título da publicação / ação', span: 6 },
              tipo: {
                tipo: 'select', label: 'Tipo de publicação', span: 2,
                opcoes: [
                  { valor: 'noticia', label: 'Notícia' },
                  { valor: 'materia', label: 'Matéria' },
                  { valor: 'post_social', label: 'Post em rede social' },
                  { valor: 'video', label: 'Vídeo' },
                  { valor: 'podcast', label: 'Podcast' },
                  { valor: 'newsletter', label: 'Boletim / Newsletter' },
                  { valor: 'infografico', label: 'Infográfico' },
                  { valor: 'outro', label: 'Outro' },
                ],
              },
              canal: { label: 'Canal (ex: Portal UFG, Instagram, etc.)', span: 2 },
              ies: { label: 'IES responsável', opcoes: ['UFG', 'UNIFESP', 'UFRRJ', 'UNISC', 'IF Goiano', 'URCA'], span: 2 },
              data: { tipo: 'data', label: 'Data de veiculação', span: 2 },
              idioma: {
                tipo: 'select', label: 'Idioma', span: 2,
                opcoes: [
                  { valor: 'portugues', label: 'Português' },
                  { valor: 'ingles', label: 'Inglês' },
                  { valor: 'espanhol', label: 'Espanhol' },
                  { valor: 'frances', label: 'Francês' },
                  { valor: 'bilingue', label: 'Bilíngue' },
                  { valor: 'outro', label: 'Outro' },
                ],
              },
              cita_capes: { tipo: 'booleano', label: 'Faz menção explícita ao financiamento da CAPES', span: 6 },
              link: { label: 'Link da publicação / comprovação', span: 6, dica: 'URL acessível (https://...)' },
              autor: { label: 'Autor / Responsável', span: 3 },
              destaque: { tipo: 'booleano', label: 'Destaque no portal institucional', span: 3 },
              resumo: { tipo: 'area', label: 'Resumo / descrição da divulgação', span: 6 },
            },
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
                label: 'IES da Rede',
                placeholder: 'Selecione a IES…',
                span: 2,
                dica: 'Sigla da IES participante da rede'
              },
              nome_parceiro: {
                tipo: 'texto',
                label: 'Nome do parceiro internacional',
                placeholder: 'Ex: Universidad de Buenos Aires',
                span: 4,
                dica: 'Instituição conveniada internacional'
              },
              pais: {
                tipo: 'select',
                label: 'País',
                placeholder: 'Selecione o país…',
                lista: 'paises',
                span: 3,
                dica: 'País do parceiro (região e BRICS inferidos automaticamente)'
              },
              numero_processo: {
                tipo: 'texto',
                label: 'Número do processo',
                placeholder: 'Ex: 23070.012345/2024-12',
                span: 3,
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
                dica: 'Categoria do instrumento de cooperação'
              },
              tema_id: {
                tipo: 'select',
                label: 'Tema Estratégico',
                placeholder: 'Selecione o tema estratégico…',
                span: 3,
                dica: 'Tema estratégico da rede associado'
              },
              inicio: {
                tipo: 'data',
                label: 'Data de início',
                span: 3,
                dica: 'Início da vigência'
              },
              fim: {
                tipo: 'data',
                label: 'Data de fim',
                span: 3,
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
        // Veio da dimensao 2, onde estava por causa da palavra "visibilidade"
        // no nome dela. A pagina do PPG em outro idioma e' MULTILINGUISMO, e o
        // Anexo III o poe em 6.2.7 — "Internacionalizacao do Curriculo e
        // promocao do multilinguismo" —, que e' esta dimensao. O texto do
        // Anexo II para a 2 fala de acordos, projetos, redes, bancas e
        // eventos; site nao aparece nele.
        {
          colecao: 'comunicacao_ppgs', titulo: 'Páginas dos PPGs em língua estrangeira',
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
            campos: ['ppg', 'ies', 'nota', 'idiomas', 'link', 'traducao_verificada_em'],
            obrigatorios: ['ppg', 'ies', 'nota'],
            ajustes: {
              ppg: { label: 'Nome do PPG', span: 3, placeholder: 'Ex.: PPG em Engenharia Elétrica' },
              ies: { tipo: 'select', label: 'IES da Rede', span: 2, dica: 'Instituição participante da Rede' },
              nota: { tipo: 'numero', label: 'Nota CAPES', span: 1, dica: 'Nota do PPG (3 a 7)', placeholder: '3 a 7' },
              idiomas: { tipo: 'lista', label: 'Idiomas', span: 3, placeholder: 'Ex.: Inglês, Espanhol' },
              link: { tipo: 'url', label: 'Link da página traduzida', span: 3, placeholder: 'https://…' },
              traducao_verificada_em: { tipo: 'data', label: 'Data da verificação', span: 2 },
            },
          },
        },
        {
          colecao: 'curriculo_internacional', titulo: 'Disciplinas em língua estrangeira',
          filtro: { campo: 'registro', valor: 'disciplina' },
          cadastro: {
            titulo: 'disciplina em língua estrangeira',
            ajustes: {
              idioma: {
                tipo: 'select',
                label: 'Idioma',
                opcoes: [
                  { valor: 'ingles', label: 'Inglês' },
                  { valor: 'espanhol', label: 'Espanhol' },
                  { valor: 'frances', label: 'Francês' },
                  { valor: 'alemao', label: 'Alemão' },
                  { valor: 'italiano', label: 'Italiano' },
                  { valor: 'portugues', label: 'Português (PLE)' },
                  { valor: 'outro', label: 'Outro idioma' },
                ],
              },
              modalidade: {
                tipo: 'select',
                label: 'Modalidade',
                placeholder: 'Selecione a modalidade...',
                opcoes: [
                  { valor: 'presencial', label: 'Presencial' },
                  { valor: 'hibrida', label: 'Híbrida' },
                  { valor: 'remota', label: 'Remota / EAD' },
                ],
              },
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
          colecao: 'curriculo_internacional', titulo: 'Cursos e Iniciativas de Multilinguismo',
          filtro: { campo: 'registro', valor: 'curso' },
          cadastro: {
            titulo: 'curso ou iniciativa de multilinguismo',
            ajustes: {
              idioma: {
                tipo: 'select',
                label: 'Idioma',
                opcoes: [
                  { valor: 'ingles', label: 'Inglês' },
                  { valor: 'espanhol', label: 'Espanhol' },
                  { valor: 'frances', label: 'Francês' },
                  { valor: 'alemao', label: 'Alemão' },
                  { valor: 'italiano', label: 'Italiano' },
                  { valor: 'portugues', label: 'Português (PLE)' },
                  { valor: 'outro', label: 'Outro idioma' },
                ],
              },
              modalidade: {
                tipo: 'select',
                label: 'Modalidade',
                placeholder: 'Selecione a modalidade...',
                opcoes: [
                  { valor: 'presencial', label: 'Presencial' },
                  { valor: 'hibrida', label: 'Híbrida' },
                  { valor: 'remota', label: 'Remota / EAD' },
                ],
              },
              tipo: {
                tipo: 'select',
                label: 'Tipo',
                dica: 'Tipologias da CAPES:\nIdioma Estrangeiro/IsF: Capacitação em línguas estrangeiras.\nPLE: Português para Estrangeiros (acolhimento).\nPreparatório: Suporte para PDSE / Cotutela.\nIntercultural/COIL: Aprendizagem colaborativa internacional.',
                opcoes: [
                  { valor: 'idioma_estrangeiro', label: 'Idioma Estrangeiro / IsF' },
                  { valor: 'portugues_estrangeiros', label: 'Português para Estrangeiros (PLE)' },
                  { valor: 'preparatorio', label: 'Preparatório (PDSE / Cotutela)' },
                  { valor: 'intercultural', label: 'Interculturalidade & COIL' },
                ],
              },
              status: {
                tipo: 'select',
                label: 'Status',
                placeholder: 'Selecione o status...',
                opcoes: [
                  { valor: 'em_andamento', label: 'Em andamento' },
                  { valor: 'concluido', label: 'Concluído' },
                  { valor: 'planejado', label: 'Planejado' },
                ],
              },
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
        // `integracao_sociedade_civil` saiu daqui. E' o item 6.2.6, que e' a
        // dimensao 7 — e ele continua declarado la'. Nesta tela era sobra: a
        // secao "Declaracoes desta dimensao" mostrava, na 4, uma declaracao
        // que a 4 nao avalia.
      ],
      blocos: [
        {
          colecao: 'curriculo_internacional',
          titulo: 'Eventos no Campus & Atividades Virtuais',
          campoData: 'data_inicio',
          filtro: { campo: 'registro', valor: 'evento' },
          colapsavel: true,
          colapsadoPadrao: true,
          cadastro: {
            titulo: 'evento',
            campos: ['titulo', 'tipo', 'modalidade', 'ies', 'data_inicio', 'data_fim',
                     'publico_estimado', 'publico_internacional', 'idiomas',
                     'transmissao_online', 'parceiros', 'local', 'descricao'],
            obrigatorios: ['titulo', 'tipo', 'ies', 'data_inicio'],
            ajustes: {
              titulo: { label: 'Título do evento / atividade', span: 6 },
              tipo: {
                tipo: 'select', label: 'Tipo de Evento', span: 3,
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
                tipo: 'select', label: 'Formato / Modalidade', span: 3,
                opcoes: [
                  { valor: 'presencial', label: 'Presencial no Campus' },
                  { valor: 'virtual', label: 'Virtual / COIL' },
                  { valor: 'hibrido', label: 'Híbrido' },
                ],
              },
              ies: { tipo: 'select', label: 'IES da Rede', span: 3 },
              data_inicio: { tipo: 'data', label: 'Data de início', span: 3 },
              data_fim: { tipo: 'data', label: 'Data de término', span: 3 },
              publico_estimado: { tipo: 'numero', label: 'Público Total', span: 3 },
              publico_internacional: { tipo: 'numero', label: 'Público Internacional', span: 3 },
              idiomas: { tipo: 'lista', label: 'Idiomas', span: 3, placeholder: 'Ex.: Português, Inglês' },
              transmissao_online: { tipo: 'booleano', label: 'Transmissão online', span: 3 },
              parceiros: { tipo: 'lista', label: 'Instituições parceiras', span: 3, placeholder: 'Ex.: AUGM, UFG' },
              local: { label: 'Local / Campus', span: 3, placeholder: 'Ex.: Campus Samambaia' },
              descricao: { tipo: 'area', label: 'Descrição / Informações adicionais', largo: true },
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
            titulo: 'estrangeiro presente',
            campos: ['identificador', 'nome', 'categoria', 'pais',
                     'ies', 'natureza_vinculo', 'ppg', 'instituicao_origem',
                     'qtd_representada', 'inicio', 'fim',
                     'observacao'],
            obrigatorios: ['identificador', 'categoria', 'pais', 'ies',
                           'natureza_vinculo', 'inicio'],
            ajustes: {
              identificador: {
                label: 'Identificador na IES', span: 2,
                dica: 'matrícula ou SIAPE — não é documento, e é o que permite '
                    + 'contar a mesma pessoa uma vez só',
              },
              nome: {
                label: 'Nome / Coorte ou Atividade', span: 4,
                dica: 'identificação acadêmica ou grupo vinculado',
              },
              categoria: {
                tipo: 'select', label: 'Categoria', span: 2,
                opcoes: [
                  { valor: 'docente', label: 'Docente Visitante' },
                  { valor: 'pesquisador', label: 'Pesquisador' },
                  { valor: 'pos_graduando', label: 'Pós-Graduando' },
                  { valor: 'tecnico', label: 'Técnico Administrativo' },
                ],
              },
              pais: { label: 'País de origem', lista: 'paises', dica: '', span: 2 },
              ies: { tipo: 'select', label: 'IES da Rede', span: 2, dica: 'Instituição participante da Rede' },
              natureza_vinculo: {
                tipo: 'select', label: 'Natureza do vínculo', span: 4,
                dica: 'quem veio por mobilidade NÃO entra aqui — está na '
                    + 'dimensão 5',
                opcoes: [
                  { valor: 'contratado', label: 'Contratado no Quadro' },
                  { valor: 'pos_doc', label: 'Pós-Doutorado' },
                  { valor: 'matriculado', label: 'Matriculado Regular' },
                  { valor: 'cooperacao_sem_bolsa', label: 'Cooperação sem Bolsa' },
                  { valor: 'outro', label: 'Outro' },
                ],
              },
              ppg: { label: 'PPG / Unidade', span: 3, placeholder: 'Ex.: PPG em Química' },
              instituicao_origem: { label: 'Instituição de Origem', span: 3, placeholder: 'Ex.: Université de Rouen' },
              qtd_representada: { tipo: 'numero', label: 'Efetivo representado', span: 2, placeholder: '1' },
              inicio: { tipo: 'data', label: 'Presente desde', dica: '', span: 2 },
              fim: {
                tipo: 'data', label: 'Até', span: 2,
                dica: 'em branco, se ainda está',
              },
              observacao: { tipo: 'area', label: 'Observação', largo: true, dica: '' },
            },
          },
        },
        {
          colecao: 'curriculo_internacional',
          titulo: 'Programas e Ações de Acolhimento',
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
            titulo: 'ação de acolhimento',
            campos: ['titulo', 'tipo', 'ies',
                     'data_inicio', 'data_fim',
                     'atendidos', 'periodicidade', 'equipe_responsavel',
                     'paises_representados', 'descricao'],
            obrigatorios: ['titulo', 'tipo', 'ies', 'data_inicio'],
            ajustes: {
              titulo: { label: 'Ação / Programa de Acolhimento', span: 4, dica: '' },
              tipo: {
                tipo: 'select', label: 'Tipo / Eixo', span: 2,
                opcoes: [
                  { valor: 'recepcao', label: 'Recepção e Orientação' },
                  { valor: 'moradia', label: 'Moradia e Assistência' },
                  { valor: 'apoio_linguistico', label: 'Apoio Linguístico (PLE)' },
                  { valor: 'integracao_cultural', label: 'Integração Cultural' },
                  { valor: 'alimentacao', label: 'Alimentação / RU' },
                  { valor: 'outro', label: 'Apoio Psicossocial / Guia' },
                ],
              },
              ies: { tipo: 'select', label: 'IES da Rede', span: 2, dica: 'Instituição participante da Rede' },
              data_inicio: { tipo: 'data', label: 'Data de início', span: 2, dica: '' },
              data_fim: {
                tipo: 'data', label: 'Data de fim', span: 2,
                dica: 'em branco, se for contínua',
              },
              atendidos: {
                tipo: 'numero', label: 'Estrangeiros atendidos', span: 2,
                dica: 'quantas pessoas a ação alcançou',
              },
              periodicidade: {
                tipo: 'select', label: 'Periodicidade', span: 2,
                opcoes: [
                  { valor: 'continua', label: 'Contínua' },
                  { valor: 'semestral', label: 'Semestral' },
                  { valor: 'anual', label: 'Anual' },
                  { valor: 'pontual', label: 'Pontual / Eventual' },
                  { valor: 'outro', label: 'Outro' },
                ],
              },
              equipe_responsavel: { label: 'Unidade Responsável', span: 4, placeholder: 'Ex.: Secretaria de Relações Internacionais' },
              paises_representados: {
                tipo: 'lista', label: 'Países de origem', span: 4,
                placeholder: 'Ex.: França, Alemanha, Portugal',
                dica: 'separe por vírgula',
              },
              descricao: {
                tipo: 'area', label: 'Descrição', largo: true,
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
          campoData: 'ano_referencia',
          vazioDica: 'Preenchimento manual estritamente agregado (sem dados nominais)',
          cadastro: {
            campos: ['instituicao_id', 'continente', 'tipo_fluxo', 'modalidade', 'qtd_bolsas', 'ano_referencia'],
            obrigatorios: ['instituicao_id', 'continente', 'tipo_fluxo', 'modalidade', 'qtd_bolsas'],
            ajustes: {
              instituicao_id: { tipo: 'select', label: 'Instituição (IES)', span: 2, dica: 'Sigla da IES participante da Rede' },
              continente: {
                tipo: 'select', label: 'Continente', span: 2,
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
                tipo: 'select', label: 'Sentido do Fluxo', span: 2,
                opcoes: [
                  { valor: 'IN', label: 'IN — Entrada (estrangeiro no Brasil)' },
                  { valor: 'OUT', label: 'OUT — Saída (brasileiro ao exterior)' },
                ],
              },
              modalidade: {
                label: 'Modalidade', span: 3,
                dica: 'ex.: Doutorado Sanduíche, Professor Visitante, Capacitação Curta',
              },
              qtd_bolsas: {
                tipo: 'numero', label: 'Quantidade de Bolsas', span: 2,
                dica: 'Total de bolsas no período 2017-2024 (contagem agregada)',
              },
              ano_referencia: {
                label: 'Ano de Referência', span: 1,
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
          // O item 16.1 exige que a seleção de bolsista saia de edital com
          // ampla divulgação, critérios publicados e recurso com resposta.
          // Sem esta lista a concessão não é rastreável até a seleção.
          colecao: 'editais_internos',
          titulo: 'Seleções Internas & Editais de Cotas',
          vazioDica: 'um edital interno por processo seletivo',
          cadastro: {
            titulo: 'edital interno de cotas',
            exclusivo: true,
            campos: [
              'numero', 'titulo', 'ies_emissora',
              'tipo_fluxo', 'publico_alvo', 'vagas',
              'modalidades', 'data_publicacao', 'data_resultado',
              'link'
            ],
            obrigatorios: ['numero', 'titulo', 'ies_emissora', 'tipo_fluxo', 'publico_alvo', 'vagas'],
            ajustes: {
              numero: { label: 'Número do Edital', span: 2, dica: 'ex.: Edital 01/2026-GAIA/UFG' },
              titulo: { label: 'Título da Chamada', span: 2, dica: 'Denominação da chamada ou seleção' },
              ies_emissora: { tipo: 'select', label: 'IES Emissora', span: 2, dica: 'Instituição da Rede responsável' },
              tipo_fluxo: {
                tipo: 'select',
                label: 'Sentido do Fluxo',
                span: 2,
                dica: 'Sentido da mobilidade fomentada',
                opcoes: [
                  { valor: 'OUT', label: 'Saída (OUT)' },
                  { valor: 'IN', label: 'Entrada (IN)' },
                ],
              },
              publico_alvo: {
                tipo: 'select',
                label: 'Público-Alvo / Nível',
                span: 2,
                dica: 'Nível acadêmico contemplado',
                opcoes: [
                  { valor: 'Doutorado Sanduíche', label: 'Doutorado Sanduíche' },
                  { valor: 'Prof. Visitante Sênior', label: 'Prof. Visitante Sênior' },
                  { valor: 'Prof. Visitante Júnior', label: 'Prof. Visitante Júnior' },
                  { valor: 'Capacitação', label: 'Capacitação' },
                  { valor: 'Pós-Doutorado', label: 'Pós-Doutorado' },
                ],
              },
              vagas: { tipo: 'numero', label: 'Cotas / Vagas', span: 2, dica: 'Número de bolsas ofertadas' },
              modalidades: { label: 'Modalidades Contempladas', span: 2, dica: 'ex.: Doutorado Sanduíche, Visitante' },
              data_publicacao: { tipo: 'data', label: 'Publicação', span: 2 },
              data_resultado: { tipo: 'data', label: 'Resultado', span: 2 },
              link: { label: 'Link do Edital', span: 6, dica: 'URL do edital ou portal institucional' },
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
          // Os tetos (10 dias por evento, 30 dias/ano pessoal, 6 meses de
          // campo, 180 dias no exterior do coordenador) só são conferíveis
          // com o histórico guardado.
          colecao: 'afastamentos',
          titulo: 'Afastamentos e Concessões Ativas',
          vazioDica: 'um afastamento por pessoa, com o período dele',
          cadastro: {
            titulo: 'afastamento / concessão',
            campos: [
              'beneficiario', 'ies', 'vinculo_tipo',
              'modalidade', 'destino', 'autorizacao_capes',
              'data_inicio', 'data_fim'
            ],
            gaveta: ['motivo', 'data_solicitacao'],
            obrigatorios: ['beneficiario', 'ies', 'vinculo_tipo', 'modalidade', 'destino', 'data_inicio'],
            ajustes: {
              beneficiario: { label: 'Nome do Beneficiário', span: 2, dica: 'Nome completo do pesquisador, docente ou discente' },
              ies: { tipo: 'select', label: 'IES de Vínculo', span: 2, dica: 'Instituição da Rede à qual está vinculado' },
              vinculo_tipo: {
                tipo: 'select',
                label: 'Vínculo Funcional / Acadêmico',
                span: 2,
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
              destino: { label: 'Destino / País', span: 2, dica: 'Instituição parceira e país de destino ou acolhimento' },
              autorizacao_capes: {
                label: 'Termo de Outorga / Portaria CAPES',
                span: 2,
                dica: 'Número do ato formal, portaria ou termo de concessão',
              },
              data_inicio: { tipo: 'data', label: 'Data de Início', span: 2 },
              data_fim: { tipo: 'data', label: 'Data de Fim', span: 2 },
              motivo: { label: 'Finalidade / Missão Detalhada', span: 4, dica: 'Objeto de pesquisa, missão de trabalho ou estudos' },
              data_solicitacao: { tipo: 'data', label: 'Data da Solicitação Formal', span: 2, dica: 'Data do pedido institucional' },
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
          colecao: 'producao_cientifica', titulo: 'Produção',
          colunas: [
            { campo: 'titulo', label: 'Título' },
            { campo: 'tipo', label: 'Tipo', tipo: 'badge' },
            { campo: 'fonte', label: 'Veículo' },
            { campo: 'ies', label: 'IES' },
            { campo: 'status', label: 'Status', tipo: 'badge' },
            { campo: 'coautoria', label: 'Coautoria int.', tipo: 'sim_nao' },
            { campo: 'acesso_aberto', label: 'Acesso aberto', tipo: 'sim_nao' },
          ],
          cadastro: {
            titulo: 'produção intelectual',
            campos: ['titulo', 'tipo', 'fonte', 'ies', 'ano', 'coautoria_internacional', 'acesso_aberto', 'doi'],
            obrigatorios: ['titulo', 'tipo', 'ies'],
            ajustes: {
              titulo: { label: 'Título da produção', span: 4, placeholder: 'Título do artigo, livro, capítulo ou produção técnica' },
              tipo: {
                tipo: 'select',
                label: 'Tipo',
                span: 2,
                opcoes: [
                  { valor: 'artigo', label: 'Artigo em periódico' },
                  { valor: 'livro', label: 'Livro' },
                  { valor: 'capitulo', label: 'Capítulo de livro' },
                  { valor: 'trabalho_evento', label: 'Trabalho em anais' },
                  { valor: 'tecnica', label: 'Produção técnica' },
                  { valor: 'outro', label: 'Outro' },
                ],
              },
              fonte: { label: 'Veículo / Periódico / Fonte', span: 4, placeholder: 'Nome do periódico ou evento' },
              ies: { tipo: 'select', label: 'IES da Rede', span: 2, dica: 'Instituição participante da Rede' },
              ano: { tipo: 'numero', label: 'Ano de publicação', span: 2, placeholder: 'Ex.: 2026' },
              coautoria_internacional: { tipo: 'booleano', label: 'Coautoria internacional', span: 2 },
              acesso_aberto: { tipo: 'booleano', label: 'Acesso aberto', span: 2 },
              doi: { label: 'DOI / Link', span: 4, placeholder: 'https://doi.org/…' },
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
          // ESTA tela nao e' a de convenios, e a primeira versao dela foi feita
          // como se fosse. O Anexo III, 6.2.6, pede outra coisa:
          //
          //   "Informe as INICIATIVAS ESTRATEGICAS que envolvam a
          //    internacionalizacao da Rede com setores nao academicos, setores
          //    economicos e sociais, governos, representacoes da sociedade
          //    civil organizada e polos de desenvolvimento DO BRASIL. Serao
          //    considerados os RESULTADOS dessas colaboracoes (...)"
          //
          // Tres consequencias, e as tres estavam erradas:
          //
          //   o parceiro pode ser brasileiro   nao e' uma tela de acordo com
          //         instituicao estrangeira. O que precisa ser internacional e'
          //         a ACAO, nao o parceiro.
          //
          //   nao e' so' convenio   "iniciativa estrategica" nao exige
          //         instrumento assinado. Por isso a lista de instituicoes saiu:
          //         ela e' a forma do convenio com quatro universidades, e nao
          //         a de uma parceria com uma prefeitura.
          //
          //   o resultado E' o que se avalia   estava na gaveta. Volta para a
          //         frente, e cobrado — depois que a parceria termina.
          //
          // `tipo_parceiro` volta junto: as opcoes dele (empresa, governo,
          // orgao publico, sociedade civil, polo de desenvolvimento,
          // instituicao cultural, organismo internacional) sao a lista do
          // edital quase palavra por palavra, e e' ela que diz em qual
          // categoria a parceria entra.
          cadastro: {
            titulo: 'parceiro não acadêmico',
            exclusivo: true,
            semResto: true,
            campos: [
              'instituicao_id', 'tema_id', 'nome_entidade',
              'tipo_entidade', 'data_inicio', 'data_fim',
              'justificativa'
            ],
            obrigatorios: ['instituicao_id', 'tema_id', 'nome_entidade', 'tipo_entidade', 'justificativa'],
            ajustes: {
              instituicao_id: { tipo: 'select', label: 'IES da Rede', opcoes: ['UFG', 'UNIFESP', 'UFRRJ', 'UNISC', 'IF Goiano', 'URCA'], span: 2 },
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
              nome_entidade: { label: 'Nome da Entidade', dica: 'Empresa, governo, terceiro setor ou polo', span: 2 },
              tipo_entidade: {
                tipo: 'select',
                label: 'Classificação da Entidade',
                opcoes: ['EMPRESA', 'GOVERNO', 'SOCIEDADE_CIVIL', 'POLO_INOVACAO', 'TERCEIRO_SETOR'],
                span: 2,
              },
              data_inicio: { tipo: 'data', label: 'Data de Início', span: 2 },
              data_fim: { tipo: 'data', label: 'Data de Fim', span: 2 },
              justificativa: {
                tipo: 'area',
                label: 'Justificativa / Objeto',
                largo: true,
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
              instituicao_id: { tipo: 'select', label: 'IES Participante', opcoes: ['UFG', 'UNIFESP', 'UFRRJ', 'UNISC', 'IF Goiano', 'URCA'], span: 2 },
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

  /** Dimensão pelo slug da URL, ou null. */
  window.CGT_DIMENSAO_POR_SLUG = function (slug) {
    return window.CGT_DIMENSOES.find(d => d.slug === slug) || null;
  };

  /**
   * Que variante é este documento de `curriculo_internacional`.
   *
   * `registro` manda; sem ele, o formato decide — assim um seed incompleto não
   * some da tela. A heurística já existia duas vezes, em `dimensoes.js` e em
   * `curriculo-internacional.js`, e agora que o Painel e a tela de dimensão
   * também perguntam "esta variante tem registro?" ela precisa morar onde o
   * `filtro` é DECLARADO. Três leitores respondendo diferente sobre o mesmo
   * documento é o defeito que o `filtro` existe para evitar.
   *
   * O documento gravado pelo formulário sempre traz `registro` — `fixos` o
   * carimba a partir do próprio `filtro` do bloco. Quem chega sem ele é seed e
   * importação, que é justamente o dado que ninguém conferiu.
   */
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

  /**
   * O documento cabe no filtro do bloco?
   *
   * Só `registro` passa pela inferência acima; qualquer outro campo é
   * comparado como está. Quem chama sem filtro recebe `true`.
   */
  window.CGT_BLOCO_CASA = function (d, filtro) {
    if (!filtro) return true;
    if (filtro.campo === 'registro') {
      return window.CGT_TIPO_REGISTRO(d) === filtro.valor;
    }
    return String((d && d[filtro.campo]) || '') === filtro.valor;
  };
})();
