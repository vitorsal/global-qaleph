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
    label: 'Instituições',
    largo: true,
    rotuloA: 'Instituição',
    rotuloB: 'País',
    rotuloMais: 'Acrescentar instituição',
    campoA: 'instituicao',
    campoB: 'pais',
    dica: 'uma linha por instituição, com o país de cada uma',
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

  // Os quatro que quem usa nomeou vem na frente; os que o catalogo ja' trazia
  // seguem depois, porque tirar opcao de um enum apaga da tela o que ja' foi
  // gravado com ela.
  const OBJETO_CONVENIO = [
    { valor: 'pesquisa', label: 'Pesquisa' },
    { valor: 'cotutela', label: 'Cotutela de tese de doutorado' },
    { valor: 'mobilidade_docente', label: 'Mobilidade docente' },
    { valor: 'mobilidade_discente', label: 'Mobilidade discente' },
    { valor: 'acordo_cooperacao', label: 'Acordo de cooperação' },
    { valor: 'convenio_estagio', label: 'Convênio de estágio' },
    { valor: 'projeto_conjunto', label: 'Projeto conjunto' },
    { valor: 'outro', label: 'Outro' },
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
                label: 'IES', span: 3,
                dica: 'a resposta e de cada instituicao, e nao da Rede',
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
            { campo: 'alinhamento_pdi', label: 'Alinhado ao PDI', tipo: 'sim_nao' },
          ],
        },
        {
          colecao: 'riscos', titulo: 'Riscos',
          detalhe: 'riscos',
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
          colecao: 'convenios', titulo: 'Convênios internacionais',
          detalhe: 'convenios',
          // A data da assinatura classifica: convenio de 2019 e' diagnostico,
          // de 2026 e' acompanhamento. Ver `porPeriodo` em `tabela.js`.
          campoData: 'inicio',
          // O parceiro abre a linha, e nao o titulo. `titulo` deixou de ser
          // cobrado, entao a coluna que identificava cada convenio nasceria
          // vazia em todo registro novo — e quem le' a tabela procura pelo nome
          // de com quem se fez o acordo, que e' o que quem usa chamou de "nome
          // do parceiro".
          colunas: [
            { campo: 'instituicao', label: 'Parceiro' },
            { campo: 'pais', label: 'País' },
            { campo: 'tipo', label: 'Objeto', tipo: 'badge' },
            { campo: 'inicio', label: 'Início', tipo: 'data' },
            { campo: 'fim', label: 'Fim', tipo: 'data' },
          ],
          // Situacao saiu da tabela junto com a cobranca dela. `status` (e
          // `situacao`, na dimensao 7) nao esta' entre as informacoes basicas, e
          // coluna que nao e' perguntada nasce vazia em todo registro novo —
          // foi por isso que `titulo` deixou de abrir a linha. As datas dizem o
          // que a situacao diria na maior parte dos casos, e quem precisar dela
          // a preenche em "Outros campos".
          cadastro: {
            campos: ['instituicao', 'pais', 'inicio', 'fim', 'tipo', 'instituicoes'],
            // O fim fica fora da cobranca: convenio em negociacao ou de
            // vigencia indeterminada nao tem data de termino, e exigi-la
            // ensinaria a inventar uma. As instituicoes tambem — o parceiro
            // principal ja' foi nomeado acima, e a lista so' faz falta quando
            // ha' mais de um.
            obrigatorios: ['instituicao', 'pais', 'inicio', 'tipo'],
            ajustes: {
              instituicao: { label: 'Nome do parceiro', dica: '', span: 4 },
              pais: CAMPO_PAIS,
              inicio: CAMPO_INICIO,
              fim: CAMPO_FIM,
              tipo: { label: 'Objeto', opcoes: OBJETO_CONVENIO, dica: '', span: 2 },
              instituicoes: CAMPO_INSTITUICOES,
            },
          },
        },
        {
          colecao: 'cotutelas', titulo: 'Cotutela e dupla titulação',
          campoData: 'inicio',
          // 6.2.3. O edital conta PROGRAMAS — "numero de programas de pos-
          // graduacao stricto sensu que possuem pelo menos UM acordo de
          // cotutela" — e, ao lado, o numero de beneficiados. Dois acordos do
          // mesmo PPG contam um programa.
          //
          // Por isso `ppg` e' obrigatorio, e nao "recomendado" como no
          // convenio: sem ele a contagem que o edital pede nao e' apuravel, so'
          // declarada. E' a lacuna que o proprio SCHEMA.md ja' registrava.
          colunas: [
            { campo: 'instituicao', label: 'Parceira' },
            { campo: 'pais', label: 'País' },
            { campo: 'modalidade', label: 'Modalidade', tipo: 'badge' },
            { campo: 'ppg', label: 'PPG' },
            { campo: 'beneficiados', label: 'Beneficiados', tipo: 'numero' },
            { campo: 'inicio', label: 'Início', tipo: 'data' },
          ],
          cadastro: {
            titulo: 'cotutela',
            campos: ['instituicao', 'pais', 'modalidade',
                     'ppg', 'beneficiados',
                     'inicio', 'fim',
                     'numero_processo', 'arquivo'],
            obrigatorios: ['instituicao', 'pais', 'modalidade', 'ppg', 'inicio'],
            ajustes: {
              instituicao: { label: 'Instituição parceira', span: 2 },
              pais: CAMPO_PAIS,
              modalidade: {
                tipo: 'select', label: 'Modalidade', opcoes: OBJETO_COTUTELA, span: 2,
              },
              ppg: {
                label: 'PPG', span: 3,
                dica: 'o programa que detém o acordo — é ele que o edital conta',
              },
              // Nao obrigatorio: no ano em que o acordo e' assinado costuma
              // nao haver beneficiado ainda, e exigir o numero faria alguem
              // escrever zero como se fosse resposta.
              beneficiados: { tipo: 'numero', label: 'Nº de beneficiados', span: 3 },
              inicio: { tipo: 'data', label: 'Data de início', dica: '', span: 3 },
              fim: { tipo: 'data', label: 'Data de fim', dica: '', span: 3 },
              numero_processo: {
                label: 'Número do processo', span: 3,
                dica: 'SEI ou equivalente, quando houver',
              },
              arquivo: {
                tipo: 'arquivo', label: 'PDF do acordo assinado', span: 3,
                accept: 'application/pdf',
                dicaArquivo: 'PDF, até 10 MB. Não se substitui depois de enviado.',
              },
            },
          },
        },
        {
          colecao: 'projetos_cooperacao',
          titulo: 'Projetos de cooperação internacional',
          campoData: 'inicio',
          // 6.2.4, e NAO a colecao `projetos`.
          //
          // `projetos` e' o projeto da Rede dentro de um tema, com coordenador,
          // beneficiarios e orcamento do programa. Este aqui e' outro bicho: e'
          // o projeto de pesquisa ou de extensao cadastrado no sistema
          // ACADEMICO da instituicao, "que inclua pelo menos um membro
          // vinculado a uma IES estrangeira", com fomento nacional e/ou
          // internacional. Sao centenas, e a maioria nao tem relacao com tema
          // nenhum da Rede.
          //
          // O nome da colecao e' comprido de proposito. `projetos_internacionais`
          // ficaria a um caractere de distancia de `projetos` numa lista, e a
          // confusao entre os dois e' exatamente o que se quer evitar — o
          // SCHEMA.md chegou a documentar campos de 6.2.4 dentro de `projetos`
          // por causa dela.
          colunas: [
            { campo: 'titulo', label: 'Projeto' },
            { campo: 'ies', label: 'IES' },
            { campo: 'ppg', label: 'PPG' },
            { campo: 'inicio', label: 'Início', tipo: 'data' },
            { campo: 'fim', label: 'Fim', tipo: 'data' },
          ],
          cadastro: {
            titulo: 'projeto de cooperação',
            campos: ['titulo', 'ies', 'ppg',
                     'instituicoes',
                     'inicio', 'fim',
                     'fomento_origem', 'fomento_financiador',
                     'descricao',
                     'numero_academico'],
            obrigatorios: ['titulo', 'ies', 'ppg', 'instituicoes',
                           'inicio', 'fomento_origem', 'descricao'],
            ajustes: {
              titulo: { label: 'Título do projeto', largo: true },
              ies: { label: 'IES executora', span: 3 },
              ppg: { label: 'PPG', span: 3 },
              // A exigencia do edital e' "pelo menos UM membro vinculado a uma
              // IES estrangeira", e o projeto costuma ter mais de uma. A mesma
              // lista de pares do convenio multilateral — e' dela que sai o
              // pais de cada parceira, e do pais sai a regiao.
              instituicoes: {
                tipo: 'pares', label: 'Instituições no exterior', largo: true,
                rotuloA: 'Instituição', rotuloB: 'País',
                rotuloMais: 'Acrescentar instituição',
                campoA: 'instituicao', campoB: 'pais',
                dica: 'ao menos uma — é o que qualifica o projeto como de '
                    + 'cooperação internacional',
              },
              inicio: { tipo: 'data', label: 'Data de início', dica: '', span: 3 },
              fim: { tipo: 'data', label: 'Data de fim', dica: '', span: 3 },
              fomento_origem: {
                tipo: 'select', label: 'Origem do fomento',
                opcoes: FOMENTO_ORIGEM, span: 3,
              },
              fomento_financiador: {
                label: 'Financiador', span: 3,
                dica: 'CAPES, CNPq, Horizon Europe, DAAD…',
              },
              descricao: {
                tipo: 'area', label: 'Descrição', largo: true,
                dica: 'o que o projeto investiga — o edital pede a descrição',
              },
              numero_academico: {
                label: 'Nº no sistema acadêmico', largo: true,
                dica: 'SIGAA, SIPAC ou equivalente — para reencontrar o '
                    + 'registro na origem',
              },
            },
          },
        },
        // Saíram daqui `projetos` (o da Rede, dentro de um tema) e `comunicacao`
        // (Divulgação). A dimensão 2 passa a ser exatamente o que o Anexo III
        // conta nela — 6.2.2, 6.2.3 e 6.2.4 —, e nada mais.
        //
        // Nenhuma das duas era item do Anexo III para esta dimensão: `projetos`
        // é peça de EXECUÇÃO da Rede, e o projeto que 6.2.4 conta é outro (está
        // em `projetos_cooperacao`, logo acima); divulgação não aparece no texto
        // do Anexo II para a 2, que fala de acordos, projetos, redes, bancas e
        // eventos.
        //
        // Os dados continuam inteiros e alcançáveis nas telas próprias — Plano
        // de Ação e Comunicação. O que elas perdem é o lugar na estrutura do
        // Anexo III: o aviso semanal deixa de cobrá-las e a seção de pendências
        // do painel deixa de contá-las, porque as duas varrem por dimensão.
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
          colecao: 'comunicacao_ppgs', titulo: 'Páginas dos PPGs em outros idiomas',
          colunas: [
            { campo: 'ppg', label: 'PPG' },
            { campo: 'ies', label: 'IES' },
            { campo: 'traduzido', label: 'Traduzido', tipo: 'sim_nao' },
            { campo: 'idiomas', label: 'Idiomas' },
          ],
        },
        {
          colecao: 'curriculo_internacional', titulo: 'Disciplinas em língua estrangeira',
          detalhe: 'curriculo-internacional',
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
          detalhe: 'curriculo-internacional',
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
              ies: { label: 'IES', span: 2, dica: '' },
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
              ies: { label: 'IES', span: 2, dica: 'onde a pessoa está' },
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
            + 'instituições — de entrada e de saída, presencial e virtual.',
      diagIdx: 4,
      diagCampos: [],
      blocos: [
        {
          colecao: 'mobilidade', titulo: 'Movimentações',
          // `ano` e nao `data_inicio`: a mobilidade e' contada por ano no
          // indicador 2.3.2.c, e o ano e' o campo que todo registro tem.
          campoData: 'ano',
          // A REGIAO NAO SE DIGITA MAIS.
          //
          // Era um `select` de sete ao lado do pais, e nada conferia se os dois
          // combinavam. Uma mobilidade para a China lancada como `asia` tirava
          // um da contagem do BRICS e punha um a mais na da Asia — e o Anexo
          // III 6.2.8 repete "exceto paises do BRICS" em cada continente
          // justamente porque essa e' a confusao que ele quer evitar.
          //
          // Sai de `paises-regiao.json`, com a regra do Mexico (America Latina
          // e Caribe, e nao America do Norte) escrita na propria tabela. O
          // campo continua no documento e na gaveta: quem precisar corrigir um
          // caso de fronteira ainda consegue.
          derivar: 'regiaoDoPais',
          cadastro: {
            campos: ['sentido', 'vinculo', 'modalidade',
                     'pais', 'ano',
                     'com_acordo', 'fonte_recurso',
                     'data_inicio', 'data_fim'],
            obrigatorios: ['sentido', 'vinculo', 'modalidade', 'pais', 'ano'],
            ajustes: {
              sentido: {
                tipo: 'select', label: 'Sentido', span: 2,
                opcoes: [
                  { valor: 'out', label: 'Saída — brasileiro ao exterior' },
                  { valor: 'in', label: 'Entrada — estrangeiro ao Brasil' },
                ],
              },
              // As QUATRO categorias do edital. O enum do catalogo tinha tres
              // — faltava `pesquisador`, e o Anexo II ainda acrescenta
              // `gestores`. Um pesquisador visitante virava "docente", e a
              // contagem por categoria que a CAPES pede saia errada na origem.
              vinculo: {
                tipo: 'select', label: 'Vínculo', span: 2,
                opcoes: [
                  { valor: 'discente', label: 'Pós-graduando' },
                  { valor: 'docente', label: 'Docente' },
                  { valor: 'pesquisador', label: 'Pesquisador' },
                  { valor: 'tecnico', label: 'Técnico' },
                  { valor: 'gestor', label: 'Gestor' },
                ],
              },
              modalidade: { label: 'Modalidade', span: 2, dica: '' },
              pais: {
                label: 'País', lista: 'paises', span: 3,
                dica: 'destino, na saída; origem, na entrada — a região sai daqui',
              },
              ano: { tipo: 'numero', label: 'Ano de referência', span: 3, dica: '' },
              com_acordo: {
                tipo: 'booleano', label: 'Ao amparo de acordo formal', span: 3,
                dica: 'o edital conta as duas — com e sem acordo',
              },
              // O FILTRO DO 6.2.8, dito onde se preenche.
              //
              // "Informe apenas as bolsas internacionais que a instituicao foi
              // mantenedora (bolsas nao Capes)". O campo existia e nada na tela
              // dizia para que ele serve — quem preenche nao tinha como saber
              // que a bolsa CAPES do proprio programa NAO entra naquela conta.
              fonte_recurso: {
                tipo: 'select', label: 'Fonte do recurso', span: 3,
                dica: 'a contagem do Anexo III (6.2.8) conta só as bolsas em '
                    + 'que a própria instituição foi mantenedora — bolsa CAPES '
                    + 'fica de fora dela',
                opcoes: [
                  { valor: 'capes', label: 'CAPES' },
                  { valor: 'fap', label: 'FAP' },
                  { valor: 'contrapartida', label: 'Contrapartida da IES' },
                  { valor: 'outro', label: 'Outra' },
                ],
              },
              data_inicio: { tipo: 'data', label: 'Data de início', span: 3, dica: '' },
              data_fim: { tipo: 'data', label: 'Data de fim', span: 3, dica: '' },
            },
          },
          detalhe: 'mobilidade',
          colunas: [
            { campo: 'sentido', label: 'Sentido', tipo: 'badge' },
            { campo: 'modalidade', label: 'Modalidade' },
            { campo: 'vinculo', label: 'Vínculo', tipo: 'badge' },
            { campo: 'pais', label: 'País' },
            { campo: 'ies', label: 'IES' },
            { campo: 'ano', label: 'Ano', tipo: 'numero' },
            { campo: 'dias', label: 'Dias', tipo: 'numero' },
          ],
        },
        {
          // Sem `beneficiario_nome`: a bolsa aparece pela concessão, não pela
          // pessoa. Quem precisa do nominal vai em Configurações, com papel.
          colecao: 'bolsas', titulo: 'Bolsas concedidas',
          colunas: [
            { campo: 'tipo', label: 'Modalidade' },
            { campo: 'destino', label: 'Destino', tipo: 'badge' },
            { campo: 'pais_destino', label: 'País' },
            { campo: 'ies_anfitria', label: 'IES' },
            { campo: 'data_inicio', label: 'Início', tipo: 'data' },
            { campo: 'data_fim', label: 'Fim', tipo: 'data' },
            { campo: 'situacao', label: 'Situação', tipo: 'badge' },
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
          detalhe: 'producao-cientifica',
          colunas: [
            { campo: 'titulo', label: 'Título' },
            { campo: 'tipo', label: 'Tipo', tipo: 'badge' },
            { campo: 'periodico', label: 'Veículo' },
            { campo: 'data', label: 'Data', tipo: 'data' },
            { campo: 'coautoria', label: 'Coautoria int.', tipo: 'sim_nao' },
            { campo: 'acesso_aberto', label: 'Acesso aberto', tipo: 'sim_nao' },
          ],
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
          campoData: 'inicio',
          colunas: [
            { campo: 'nome_organizacao', label: 'Parceiro' },
            { campo: 'tipo_parceiro', label: 'Tipo', tipo: 'badge' },
            { campo: 'pais', label: 'País' },
            { campo: 'inicio', label: 'Início', tipo: 'data' },
            { campo: 'fim', label: 'Fim', tipo: 'data' },
            { campo: 'resultado', label: 'Resultado' },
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
            campos: ['nome_organizacao', 'pais', 'tipo_parceiro',
                     'inicio', 'fim',
                     'numero_processo', 'arquivo',
                     'foco',
                     'objeto', 'resultado'],
            obrigatorios: ['nome_organizacao', 'pais', 'tipo_parceiro',
                           'inicio', 'foco'],
            ajustes: {
              nome_organizacao: { label: 'Nome do parceiro', dica: '', span: 2 },
              pais: { label: 'País', lista: 'paises', dica: '', span: 2 },
              tipo_parceiro: { label: 'Tipo de parceiro', dica: '', span: 2 },
              inicio: { tipo: 'data', label: 'Data de início', dica: '', span: 3 },
              fim: { tipo: 'data', label: 'Data de fim', dica: '', span: 3 },
              // O instrumento, quando ha' um. Nenhum dos dois e'
              // obrigatorio: "iniciativa estrategica" nao exige acordo
              // assinado, e exigir o PDF faria a parceria com a prefeitura
              // que comecou por oficio nao caber na tela.
              //
              // Os dois juntos na mesma linha porque sao a mesma coisa — o
              // processo e o papel dele.
              numero_processo: {
                label: 'Número do processo', span: 3,
                dica: 'SEI ou equivalente, quando houver',
              },
              arquivo: {
                tipo: 'arquivo', label: 'PDF do acordo assinado', span: 3,
                accept: 'application/pdf',
                dicaArquivo: 'PDF, até 10 MB. Não se substitui depois de '
                           + 'enviado — acordo novo entra como registro novo.',
              },
              foco: { label: 'Foco', dica: '', span: 2 },
              // Escrito, e nao escolhido. `foco` ja' classifica em sete
              // gavetas; o objeto e' o que a parceria FAZ, e isso nao cabe num
              // enum — "formar 12 professores da rede municipal em avaliacao
              // de impacto" nao e' nenhuma das sete opcoes, e e' a frase que o
              // avaliador le'.
              objeto: {
                tipo: 'area', label: 'Objeto', largo: true,
                dica: 'o que a parceria faz, em uma ou duas frases',
              },
              // Opcional enquanto a parceria corre; obrigatorio depois da data
              // de fim. Ver `obrigatorioApos` em `form-cadastro.js`.
              resultado: {
                tipo: 'area', label: 'Resultado', largo: true,
                obrigatorioApos: 'fim',
                dica: 'o que a colaboração produziu — obrigatório depois da '
                    + 'data de fim',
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
