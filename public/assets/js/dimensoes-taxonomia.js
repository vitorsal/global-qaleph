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
          // O FORMULARIO DO 6.2.1, POR IES E POR ANO.
          //
          // O Anexo III so' DEFINE a dimensao 1 — nao traz indicador nenhum. O
          // que a CAPES efetivamente coleta esta' na secao 6.2.1 do Manual do
          // Sistema Global (paginas 21 a 23): tres perguntas de escolha unica,
          // um quadro de PPGs por nota e uma lista de recursos e infraestrutura
          // com oito tipos. Os sete campos de texto do bloco de baixo NAO sao
          // isso: vem da proposta da Rede, no Anexo II, e respondem a outro
          // documento.
          //
          // POR IES, porque o formulario da CAPES tem coluna "IES Participante"
          // e a pergunta e' sobre a estrutura de cada instituicao. Uma resposta
          // unica da Rede diria que todas as associadas tem a mesma unidade de
          // relacoes internacionais.
          //
          // POR ANO, porque a pergunta e' "tem hoje?" e a resposta muda. Sem o
          // ano, cadastrar de novo em 2027 sobrescreveria 2026 e a serie que
          // mostra a IES saindo de "em processo de inclusao" para "sim" se
          // perderia — que e' justamente o que a dimensao 1 quer medir.
          //
          // `campoData: 'ano'` liga na mesma regra de todo o resto: ate' 2025
          // conta no diagnostico, de 2026 em diante no acompanhamento.
          colecao: 'governanca_ies',
          titulo: 'Plano estrategico e infraestrutura, por IES',
          campoData: 'ano',
          colunas: [
            { campo: 'ies', label: 'IES' },
            { campo: 'ano', label: 'Ano' },
            { campo: 'pei_publicado', label: 'PEI no PDI', tipo: 'badge' },
            { campo: 'unidade_ri', label: 'Unidade de RI', tipo: 'badge' },
            { campo: 'centro_linguistico', label: 'Centro linguistico', tipo: 'badge' },
            { campo: 'recursos', label: 'Recursos' },
          ],
          cadastro: {
            titulo: 'governanca da IES no ano',
            campos: ['ies', 'ano', 'pei_publicado', 'unidade_ri',
                     'centro_linguistico', 'recursos'],
            obrigatorios: ['ies', 'ano', 'pei_publicado', 'unidade_ri',
                           'centro_linguistico'],
            // Comprovante, contagem e ressalva atras da dobra: sao dez campos,
            // e nenhum deles e' a resposta — sao a prova dela.
            gaveta: ['pei_arquivo', 'unidade_ri_arquivo',
                     'centro_linguistico_arquivo', 'recursos_descricao',
                     'recursos_arquivo', 'sem_recursos',
                     'ppgs_nota_5', 'ppgs_nota_6', 'ppgs_nota_7',
                     'observacoes'],
            ajustes: {
              ies: {
                tipo: 'select',
                label: 'IES da Rede', span: 3,
                dica: 'Instituição participante da Rede',
              },
              ano: {
                tipo: 'numero', label: 'Ano de referencia', span: 3,
                dica: 'ate 2025 entra no diagnostico; de 2026 em diante, no acompanhamento',
              },
              // As tres perguntas, com as alternativas do formulario da CAPES.
              // Duas delas NAO sao sim/nao: tem um estado do meio, e e' o
              // estado do meio que separa quem esta' se estruturando de quem
              // nao fez nada. Reduzi-las a uma caixa de ticar apagaria isso.
              pei_publicado: {
                tipo: 'select', label: 'Possui PEI publicado e integrado ao PDI?', span: 6,
                opcoes: [
                  { valor: 'sim', label: 'Sim' },
                  { valor: 'nao', label: 'Nao' },
                ],
              },
              unidade_ri: {
                tipo: 'select', span: 6,
                label: 'Possui unidade de relacoes internacionais no organograma da IES?',
                opcoes: [
                  { valor: 'sim', label: 'Sim' },
                  { valor: 'em_inclusao', label: 'Em processo de inclusao no organograma' },
                  { valor: 'nao', label: 'Nao possuo unidade de RI' },
                ],
              },
              centro_linguistico: {
                tipo: 'select', label: 'Possui centro de capacitacao linguistica?', span: 6,
                opcoes: [
                  { valor: 'sim', label: 'Sim' },
                  { valor: 'parceria_externa',
                    label: 'Possuo parcerias com instituicoes fora da IES' },
                  { valor: 'nao', label: 'Nao' },
                ],
              },
              // Os oito tipos de estrutura do 6.2.1, na ordem do manual.
              recursos: {
                tipo: 'checklist', label: 'Recursos e infraestrutura', span: 6,
                dica: 'marque o que a instituicao tem neste ano',
                itens: [
                  { valor: 'centro_apoio', label: 'Centro de apoio a estrangeiros' },
                  { valor: 'coil', label: 'Collaborative Online International Learning (COIL)' },
                  { valor: 'plataformas', label: 'Plataformas e ferramentas para intercambio' },
                  { valor: 'repositorios', label: 'Repositorios e acesso a base de dados internacionais' },
                  { valor: 'prog_mobilidade', label: 'Programas de mobilidade internacional ofertados pela IES/IP' },
                  { valor: 'delegacoes', label: 'Programas de apoio a delegacoes internacionais' },
                  { valor: 'imersao', label: 'Atividades de imersao cultural' },
                  { valor: 'boas_vindas', label: 'Materiais de boas-vindas e instrucionais para estrangeiros' },
                ],
              },
              // PDF onde ha' documento de verdade. Nas oito linhas do checklist
              // nao ha': "atividades de imersao cultural" nao tem um PDF
              // canonico, e um campo de arquivo por linha seriam oito seletores
              // de arquivo numa tela so'.
              pei_arquivo: {
                tipo: 'arquivo', label: 'PDF do PEI', span: 3,
                dicaArquivo: 'o plano publicado. PDF, ate 10 MB.',
              },
              unidade_ri_arquivo: {
                tipo: 'arquivo', label: 'PDF do organograma', span: 3,
                dicaArquivo: 'organograma ou ato de criacao da unidade. PDF, ate 10 MB.',
              },
              centro_linguistico_arquivo: {
                tipo: 'arquivo', label: 'PDF do centro linguistico', span: 3,
                dicaArquivo: 'ato de criacao, ou o termo da parceria externa. PDF, ate 10 MB.',
              },
              recursos_arquivo: {
                tipo: 'arquivo', label: 'PDF dos recursos', span: 3,
                dicaArquivo: 'regulamento ou material que comprove. PDF, ate 10 MB.',
              },
              recursos_descricao: {
                tipo: 'area', label: 'Descricao dos recursos', span: 6,
                dica: 'o formulario da CAPES pede uma descricao por tipo marcado',
              },
              // Nao e' o mesmo que deixar tudo desmarcado. O formulario da
              // CAPES tem essa caixa em separado, e a diferenca importa: uma
              // e' "declaramos que nao ha'", a outra e' "ninguem respondeu".
              sem_recursos: {
                tipo: 'booleano', span: 6,
                label: 'A instituicao nao possui recursos e infraestrutura para internacionalizacao',
              },
              ppgs_nota_5: { tipo: 'numero', label: 'PPGs nota 5', span: 2 },
              ppgs_nota_6: { tipo: 'numero', label: 'PPGs nota 6', span: 2 },
              ppgs_nota_7: { tipo: 'numero', label: 'PPGs nota 7', span: 2 },
              observacoes: { tipo: 'area', label: 'Observacoes', span: 6 },
            },
          },
        },
        {
          colecao: 'governanca', titulo: 'Plano de governança',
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
          colecao: 'plano_acao_pei', titulo: 'Plano Estratégico de Internacionalização, por IES',
          colunas: [
            { campo: 'ies', label: 'IES' },
            { campo: 'papel', label: 'Papel' },
            { campo: 'status', label: 'Status', tipo: 'badge' },
            { campo: 'data_envio', label: 'Envio', tipo: 'data' },
          ],
        },
        {
          colecao: 'comunicacao',
          titulo: 'Comunicação e divulgação',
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
              ies: { label: 'IES responsável', span: 2 },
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
        {
          colecao: 'riscos', titulo: 'Riscos',
          colunas: [
            { campo: 'titulo', label: 'Risco' },
            { campo: 'probabilidade', label: 'Probab.', tipo: 'badge' },
            { campo: 'impacto', label: 'Impacto', tipo: 'badge' },
            { campo: 'responsavel', label: 'Responsável' },
            { campo: 'status', label: 'Status', tipo: 'badge' },
          ],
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
            campos: [
              'instituicao_id', 'nome_parceiro', 'pais',
              'regiao_geografica', 'tipo_parceria',
              'tema_id',
              'inicio', 'fim',
              'descricao'
            ],
            gaveta: [
              'numero_processo'
            ],
            obrigatorios: ['instituicao_id', 'nome_parceiro', 'pais', 'regiao_geografica', 'tipo_parceria'],
            ajustes: {
              instituicao_id: { tipo: 'select', label: 'IES da Rede', dica: 'Sigla da IES participante (ex: UFG, USP)', span: 2 },
              nome_parceiro: { label: 'Nome do parceiro internacional', dica: 'Instituição conveniada', span: 3 },
              pais: CAMPO_PAIS,
              regiao_geografica: {
                tipo: 'select',
                label: 'Região geográfica',
                opcoes: ['AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA', 'BRICS'],
                span: 2,
                dica: 'Região do parceiro'
              },
              tipo_parceria: {
                tipo: 'select',
                label: 'Tipo de parceria',
                opcoes: ['ACADEMICA_CIENTIFICA', 'MULTISSETORIAL_INOVACAO'],
                span: 2,
                dica: 'Acadêmica/Científica ou Multissetorial/Inovação'
              },
              tema_id: {
                label: 'Tema Estratégico (opcional)',
                span: 3,
                dica: 'Vínculo opcional para acompanhamento na fase de execução'
              },
              inicio: CAMPO_INICIO,
              fim: CAMPO_FIM,
              descricao: {
                tipo: 'area',
                label: 'Objeto / Descrição resumida',
                largo: true,
                dica: 'Descrição do instrumento de cooperação'
              },
              numero_processo: {
                label: 'Número do processo',
                span: 3,
                dica: 'SEI ou equivalente, quando houver'
              },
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
          colunas: [
            { campo: 'nome', label: 'Disciplina' },
            { campo: 'ppg', label: 'PPG' },
            { campo: 'ies', label: 'IES' },
            { campo: 'idioma', label: 'Idioma' },
            { campo: 'carga_horaria', label: 'CH', tipo: 'numero' },
            { campo: 'discentes_matriculados', label: 'Discentes', tipo: 'numero' },
          ],
        },
        {
          colecao: 'curriculo_internacional', titulo: 'Cursos',
          filtro: { campo: 'registro', valor: 'curso' },
          colunas: [
            { campo: 'nome', label: 'Curso' },
            { campo: 'tipo', label: 'Tipo', tipo: 'badge' },
            { campo: 'idioma', label: 'Idioma' },
            { campo: 'ies', label: 'IES' },
            { campo: 'vagas', label: 'Vagas', tipo: 'numero' },
            { campo: 'inscritos', label: 'Inscritos', tipo: 'numero' },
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
          colecao: 'curriculo_internacional', titulo: 'Eventos no campus',
          campoData: 'data_inicio',
          filtro: { campo: 'registro', valor: 'evento' },
          // O Anexo II lista, para esta dimensao: "seminarios, congressos,
          // conferencias, REUNIOES DAS REDES, aulas magnas, coloquios,
          // acolhimento de estrangeiros e promocao de atividades
          // internacionais no campus".
          //
          // O catalogo trazia seis dos sete tipos e nao a reuniao da rede —
          // que caia em "outro", onde a informacao se perde. O catalogo e'
          // GERADO da planilha de schema e nao se edita a mao; o valor entra
          // por `ajustes`, que aqui corrige um campo sem redesenhar os
          // dezessete daquele formulario.
          //
          // A reuniao da Rede vem depois de conferencia e antes de aula magna,
          // na ordem do proprio edital.
          cadastro: {
            ajustes: {
              tipo: {
                opcoes: [
                  { valor: 'seminario', label: 'Seminário' },
                  { valor: 'congresso', label: 'Congresso' },
                  { valor: 'conferencia', label: 'Conferência' },
                  { valor: 'reuniao_rede', label: 'Reunião da Rede' },
                  { valor: 'aula_magna', label: 'Aula magna' },
                  { valor: 'coloquio', label: 'Colóquio' },
                  { valor: 'workshop', label: 'Workshop' },
                  { valor: 'outro', label: 'Outro' },
                ],
              },
            },
          },
          colunas: [
            { campo: 'titulo', label: 'Evento' },
            { campo: 'tipo', label: 'Tipo', tipo: 'badge' },
            { campo: 'ies', label: 'IES' },
            { campo: 'data_inicio', label: 'Início', tipo: 'data' },
            { campo: 'publico_estimado', label: 'Público', tipo: 'numero' },
            { campo: 'publico_internacional', label: 'Internacional', tipo: 'numero' },
            { campo: 'transmissao_online', label: 'Online', tipo: 'sim_nao' },
          ],
        },
        {
          colecao: 'curriculo_internacional',
          titulo: 'Acolhimento de estrangeiros',
          campoData: 'data_inicio',
          filtro: { campo: 'registro', valor: 'acolhimento' },
          // A variante que faltava, e o proprio catalogo ja' dizia. A dica do
          // campo `registro` em `cadastro-campos.js` esta' escrita assim:
          //
          //   "Falta o tipo de registro 'acolhimento' (acoes de acolhimento de
          //    estrangeiros no campus: recepcao, moradia, apoio linguistico…)"
          //
          // O Anexo II lista o acolhimento na mesma frase dos seminarios, e
          // ele nao e' evento: um programa de moradia nao tem data de um dia
          // nem publico estimado, tem periodo e gente atendida.
          //
          // A colecao e' a mesma dos eventos, discriminada por `registro` —
          // como `ies`, `disciplina` e `curso` ja' sao. `fixos` carimba o
          // valor do filtro, entao o registro nasce marcado.
          colunas: [
            { campo: 'titulo', label: 'Ação' },
            { campo: 'tipo', label: 'Tipo', tipo: 'badge' },
            { campo: 'ies', label: 'IES' },
            { campo: 'data_inicio', label: 'Início', tipo: 'data' },
            { campo: 'atendidos', label: 'Atendidos', tipo: 'numero' },
          ],
          cadastro: {
            titulo: 'ação de acolhimento',
            campos: ['titulo', 'tipo', 'ies',
                     'data_inicio', 'data_fim',
                     'atendidos', 'paises_representados',
                     'descricao'],
            obrigatorios: ['titulo', 'tipo', 'ies', 'data_inicio'],
            ajustes: {
              titulo: { label: 'Ação', span: 4, dica: '' },
              tipo: {
                tipo: 'select', label: 'Tipo', span: 2,
                // Os quatro que quem usa nomeou, mais a saida para o que nao
                // couber nos quatro.
                opcoes: [
                  { valor: 'recepcao', label: 'Recepção' },
                  { valor: 'moradia', label: 'Moradia' },
                  { valor: 'apoio_linguistico', label: 'Apoio linguístico' },
                  { valor: 'alimentacao', label: 'Alimentação' },
                  { valor: 'outro', label: 'Outro' },
                ],
              },
              ies: { tipo: 'select', label: 'IES da Rede', span: 2, dica: 'Instituição participante da Rede' },
              data_inicio: { tipo: 'data', label: 'Data de início', span: 2, dica: '' },
              data_fim: {
                tipo: 'data', label: 'Data de fim', span: 2,
                dica: 'em branco, se for contínua',
              },
              // Nao e' `publico_internacional`, que e' plateia de evento.
              // Somar as duas num relatorio misturaria quem assistiu a uma
              // conferencia com quem foi alojado — e o edital pergunta coisas
              // diferentes sobre cada uma.
              atendidos: {
                tipo: 'numero', label: 'Estrangeiros atendidos', span: 3,
                dica: 'quantas pessoas a ação alcançou',
              },
              paises_representados: {
                tipo: 'lista', label: 'Países de origem', span: 3,
                dica: 'separe por vírgula',
              },
              descricao: {
                tipo: 'area', label: 'Descrição', largo: true,
                dica: 'o que a ação oferece, em uma ou duas frases',
              },
            },
          },
        },
        {
          colecao: 'presencas_internacionais',
          titulo: 'Estrangeiros presentes na IES',
          campoData: 'inicio',
          // Anexo III 6.2.9, e indicador 2.3.2.g: "presenca de docentes
          // internacionais, pesquisadores e tecnicos estrangeiros na IES/IP,
          // EXCETO mobilidade internacional".
          //
          // UM REGISTRO POR PESSOA, e nao contagem por ano. A conta que o
          // edital pede e' de pessoa DISTINTA: quem esteve de 2026 a 2028 conta
          // uma vez, e nao tres. Contagem anual somaria a mesma pessoa a cada
          // ano, e nao ha como desfazer isso depois — por isso o registro e' da
          // presenca, com periodo, e a contagem sai dele.
          //
          // `identificador` e' o que sustenta "distinta": a mesma pessoa que sai
          // e volta gera dois registros, e so' ele os une. Sem nome e sem
          // documento — o edital pede quantidade, e guardar nome seria coletar
          // o que ninguem pediu.
          //
          // O QUE NAO ENTRA AQUI: quem veio por mobilidade. Isso ja' esta' em
          // `mobilidade` com `sentido: 'in'` (dimensao 5), e o edital separa os
          // dois justamente para nao somar. As opcoes de `natureza_vinculo` sao
          // as que NAO sao mobilidade — quem nao achar a sua provavelmente esta'
          // diante de um caso da dimensao 5.
          colunas: [
            { campo: 'identificador', label: 'Identificador' },
            { campo: 'categoria', label: 'Categoria', tipo: 'badge' },
            { campo: 'pais', label: 'Origem' },
            { campo: 'ies', label: 'IES' },
            { campo: 'inicio', label: 'Desde', tipo: 'data' },
          ],
          cadastro: {
            titulo: 'presença',
            campos: ['identificador', 'categoria', 'pais',
                     'ies', 'natureza_vinculo',
                     'inicio', 'fim',
                     'observacao'],
            obrigatorios: ['identificador', 'categoria', 'pais', 'ies',
                           'natureza_vinculo', 'inicio'],
            ajustes: {
              identificador: {
                label: 'Identificador na IES', span: 2,
                dica: 'matrícula ou SIAPE — não é documento, e é o que permite '
                    + 'contar a mesma pessoa uma vez só',
              },
              categoria: {
                tipo: 'select', label: 'Categoria', span: 2,
                // As quatro do edital, na ordem dele.
                opcoes: [
                  { valor: 'docente', label: 'Docente' },
                  { valor: 'pesquisador', label: 'Pesquisador' },
                  { valor: 'pos_graduando', label: 'Pós-graduando' },
                  { valor: 'tecnico', label: 'Técnico' },
                ],
              },
              pais: { label: 'País de origem', lista: 'paises', dica: '', span: 2 },
              ies: { tipo: 'select', label: 'IES da Rede', span: 2, dica: 'Instituição participante da Rede' },
              natureza_vinculo: {
                tipo: 'select', label: 'Natureza do vínculo', span: 4,
                dica: 'quem veio por mobilidade NÃO entra aqui — está na '
                    + 'dimensão 5',
                opcoes: [
                  { valor: 'contratado', label: 'Contratado no quadro' },
                  { valor: 'pos_doc', label: 'Pós-doutorado' },
                  { valor: 'matriculado', label: 'Matriculado regular' },
                  { valor: 'cooperacao_sem_bolsa', label: 'Cooperação sem bolsa' },
                  { valor: 'outro', label: 'Outro' },
                ],
              },
              inicio: { tipo: 'data', label: 'Presente desde', dica: '', span: 3 },
              fim: {
                tipo: 'data', label: 'Até', span: 3,
                dica: 'em branco, se ainda está',
              },
              observacao: { tipo: 'area', label: 'Observação', largo: true, dica: '' },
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
          titulo: 'Diagnóstico de Mobilidade (Linha de Base 2017–2024)',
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
                  { valor: 'AMERICA_SUL', label: 'América do Sul' },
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
            { campo: 'instituicao_id', label: 'IES' },
            { campo: 'continente', label: 'Continente', tipo: 'badge' },
            { campo: 'tipo_fluxo', label: 'Fluxo', tipo: 'badge' },
            { campo: 'modalidade', label: 'Modalidade' },
            { campo: 'qtd_bolsas', label: 'Qtd Bolsas', tipo: 'numero' },
            { campo: 'ano_referencia', label: 'Ano', tipo: 'ano' },
          ],
        },
        {
          // EXECUÇÃO DE MOBILIDADE (2026+ - MODELO HÍBRIDO)
          // 1. Fluxo Automático: puxa e agrega bolsas implementadas vindas do Módulo de Pedidos.
          // 2. Fluxo Manual / Exceção: permite cadastro manual com dados nominais mínimos e travas de vigência CAPES.
          colecao: 'bolsas',
          titulo: 'Execução de Mobilidade (2026+ — Modelo Híbrido)',
          campoData: 'data_inicio',
          vazioDica: 'Acompanhamento integrado de bolsas (Módulo de Pedidos + Lançamento Manual Externo)',
          cadastro: {
            campos: ['origem_registro', 'beneficiario_nome', 'instituicao_id', 'modalidade', 'duracao_meses', 'tipo_fluxo', 'pais_destino', 'data_inicio', 'status'],
            obrigatorios: ['origem_registro', 'beneficiario_nome', 'instituicao_id', 'modalidade', 'tipo_fluxo'],
            ajustes: {
              origem_registro: {
                tipo: 'select', label: 'Origem do Registro', span: 2,
                opcoes: [
                  { valor: 'MANUAL_EXTERNO', label: 'Manual Externo (implementada fora do sistema)' },
                  { valor: 'SISTEMA_PEDIDOS', label: 'Sistema de Pedidos (automático)' },
                ],
              },
              beneficiario_nome: {
                label: 'Nome do Beneficiário', span: 2,
                dica: 'Nome completo do bolsista (obrigatório na execução nominal)',
              },
              instituicao_id: { tipo: 'select', label: 'IES de Origem/Vínculo', span: 2, dica: 'Instituição participante da Rede' },
              modalidade: {
                tipo: 'select', label: 'Modalidade', span: 2,
                opcoes: [
                  { valor: 'DOUTORADO_SANDUICHE', label: 'Doutorado Sanduíche (4 a 9 meses)' },
                  { valor: 'PROFESSOR_VISITANTE_OUT', label: 'Professor Visitante OUT (2 a 10 meses)' },
                  { valor: 'CAPACITACAO_CURTA', label: 'Capacitação Curta (15 dias a 3 meses)' },
                  { valor: 'PROFESSOR_VISITANTE_IN', label: 'Professor Visitante no Brasil (até 12 meses)' },
                  { valor: 'JOVEM_TALENTO', label: 'Jovem Talento (mínimo 6 meses)' },
                  { valor: 'POS_DOC_IN', label: 'Pós-Doutorado IN (mínimo 6 meses)' },
                ],
              },
              duracao_meses: {
                tipo: 'numero', label: 'Duração (Meses)', span: 2,
                dica: 'Doutorado: 4-9 | Visitante: 2-10 | Capacitação: 0,5-3 | Visitante IN: até 12 | Pós-Doc: mín 6',
              },
              tipo_fluxo: {
                tipo: 'select', label: 'Sentido do Fluxo', span: 2,
                opcoes: [
                  { valor: 'OUT', label: 'OUT — Saída (exterior)' },
                  { valor: 'IN', label: 'IN — Entrada (Brasil)' },
                ],
              },
              pais_destino: { label: 'País de Destino / Origem', span: 3 },
              data_inicio: { tipo: 'data', label: 'Início', span: 3 },
              status: {
                tipo: 'select', label: 'Situação', span: 2,
                opcoes: [
                  { valor: 'planejada', label: 'Planejada' },
                  { valor: 'em_andamento', label: 'Em andamento' },
                  { valor: 'concluida', label: 'Concluída' },
                ],
              },
            },
          },
          colunas: [
            { campo: 'beneficiario_nome', label: 'Beneficiário' },
            { campo: 'modalidade', label: 'Modalidade' },
            { campo: 'origem_registro', label: 'Origem', tipo: 'badge' },
            { campo: 'duracao_meses', label: 'Meses', tipo: 'numero' },
            { campo: 'instituicao_id', label: 'IES' },
            { campo: 'tipo_fluxo', label: 'Fluxo', tipo: 'badge' },
            { campo: 'pais_destino', label: 'País' },
            { campo: 'data_inicio', label: 'Início', tipo: 'data' },
            { campo: 'status', label: 'Situação', tipo: 'badge' },
          ],
        },
        {
          // O item 16.1 exige que a seleção de bolsista saia de edital com
          // ampla divulgação, critérios publicados e recurso com resposta.
          // Sem esta lista a concessão não é rastreável até a seleção.
          colecao: 'editais_internos', titulo: 'Seleções internas de bolsista',
          vazioDica: 'um edital interno por processo seletivo',
          colunas: [
            { campo: 'numero', label: 'Edital' },
            { campo: 'titulo', label: 'Título' },
            { campo: 'ies_emissora', label: 'IES' },
            { campo: 'modalidades', label: 'Modalidades' },
            { campo: 'vagas', label: 'Vagas', tipo: 'numero' },
            { campo: 'data_publicacao', label: 'Publicação', tipo: 'data' },
            { campo: 'data_resultado', label: 'Resultado', tipo: 'data' },
            { campo: 'link', label: 'Edital', tipo: 'link' },
          ],
        },
        {
          // Os tetos (10 dias por evento, 30 dias/ano pessoal, 6 meses de
          // campo, 180 dias no exterior do coordenador) só são conferíveis
          // com o histórico guardado.
          colecao: 'afastamentos', titulo: 'Afastamentos',
          vazioDica: 'um afastamento por pessoa, com o período dele',
          colunas: [
            { campo: 'vinculo_tipo', label: 'Vínculo', tipo: 'badge' },
            { campo: 'motivo', label: 'Motivo', tipo: 'badge' },
            { campo: 'destino', label: 'Destino' },
            { campo: 'data_inicio', label: 'Início', tipo: 'data' },
            { campo: 'data_fim', label: 'Fim', tipo: 'data' },
            { campo: 'autorizacao_capes', label: 'Autorização', tipo: 'badge' },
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
          colecao: 'setor_nao_academico', titulo: 'Parcerias e ações',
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
            campos: [
              'instituicao_id', 'tema_id', 'nome_entidade',
              'tipo_entidade', 'justificativa',
              'data_inicio', 'data_fim'
            ],
            obrigatorios: ['instituicao_id', 'tema_id', 'nome_entidade', 'tipo_entidade', 'justificativa'],
            ajustes: {
              instituicao_id: { tipo: 'select', label: 'IES da Rede', dica: 'Sigla da IES participante (ex: UFG, USP)', span: 2 },
              tema_id: { label: 'Tema Estratégico', dica: 'Tema ao qual a parceria se vincula', span: 2 },
              nome_entidade: { label: 'Nome da Entidade', dica: 'Empresa, governo, terceiro setor ou polo', span: 2 },
              tipo_entidade: {
                tipo: 'select',
                label: 'Classificação da Entidade',
                opcoes: ['EMPRESA', 'GOVERNO', 'TERCEIRO_SETOR', 'SOCIEDADE_CIVIL', 'POLO_INOVACAO'],
                span: 3,
              },
              justificativa: {
                tipo: 'area',
                label: 'Justificativa Estratégica',
                largo: true,
                dica: 'Relevância e alinhamento com a internacionalização e metas da Rede (sem anexo de contratos)',
              },
              data_inicio: { tipo: 'data', label: 'Data de início', span: 3 },
              data_fim: { tipo: 'data', label: 'Data de fim', span: 3 },
            },
          },
        },
        {
          colecao: 'producoes_impacto_sociedade',
          titulo: 'Produções de impacto na sociedade (Acompanhamento e Gestão)',
          campoData: 'ano',
          colunas: [
            { campo: 'titulo', label: 'Título' },
            { campo: 'instituicao_id', label: 'IES' },
            { campo: 'tipo_producao', label: 'Tipo', tipo: 'badge' },
            { campo: 'nome_parceiro', label: 'Parceiro' },
            { campo: 'impacto_gerado', label: 'Impacto Gerado' },
          ],
          cadastro: {
            titulo: 'produção de impacto na sociedade',
            campos: [
              'instituicao_id', 'titulo', 'tipo_producao',
              'tema_id', 'nome_parceiro', 'ano',
              'impacto_gerado', 'autores'
            ],
            obrigatorios: ['instituicao_id', 'titulo', 'tipo_producao', 'impacto_gerado'],
            ajustes: {
              instituicao_id: { tipo: 'select', label: 'IES Participante', dica: 'Sigla da IES participante (registros ilimitados)', span: 2 },
              titulo: { label: 'Título da Produção', span: 4 },
              tipo_producao: {
                tipo: 'select',
                label: 'Tipo',
                opcoes: ['patente', 'tecnica', 'artigo', 'software', 'relatorio_tecnico', 'politica_publica', 'outro'],
                span: 2,
              },
              tema_id: { label: 'Tema Estratégico', span: 2 },
              nome_parceiro: { label: 'Entidade Parceira', span: 2 },
              ano: { tipo: 'numero', label: 'Ano', span: 2 },
              impacto_gerado: {
                tipo: 'area',
                label: 'Impacto Gerado na Sociedade/Economia',
                largo: true,
                dica: 'Resultados econômicos, sociais ou tecnológicos alcançados ou esperados',
              },
              autores: { label: 'Autores / Inventores', span: 4 },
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
