/**
 * nav.js — Topbar institucional + sidebar do sistema CAPES Global (teste).
 *
 * Porte de /assets/js/capes-global-nav.js com tres diferencas deliberadas:
 *
 *  1. Rede unica. O original carrega um seletor RIUDS/GAIA/UNICLIMA no topbar
 *     (injectPainelRedes / moveRedeFrom) e gateia por perfil. Aqui o sistema e
 *     so CAPES Global, entao o slot de redes e todo o mecanismo sairam.
 *  2. Sem autenticacao. O original injeta um avatar e carrega
 *     navbar-avatar.js + capes-global-perfil.js, ambos dependentes de login.
 *     Esta pagina e publica; no lugar do avatar fica o alternador de tema.
 *  3. Rotas sob /redes/ em vez de /privado/projetos/capes-global/.
 *
 * O CSS e o mesmo do original (/assets/css/capes-global.css) — nada duplicado.
 */
(function () {
  'use strict';

  // Base da navegacao. Cada rede tem o proprio endereco:
  //
  //     global.qaleph.com/{rede}/painel
  //     global.qaleph.com/{rede}/riscos
  //
  // Os arquivos moram em /redes/{modulo}/ e o Hosting reescreve /{rede}/ para
  // la. A sidebar tem de manter a rede ao navegar, senao o usuario sai da rede
  // dele no primeiro clique.
  //
  // Fora de uma rede, cai em /redes/ — util no servidor local, onde nao ha
  // rewrite. Nesse caso as telas abrem vazias, e o db.js diz por que.
  //
  // Quem resolve e' o rotas.js, que carrega antes: a expressao vivia em tres
  // copias (aqui, no gate.js e no db.js) e sem prefixo ela passou a depender de
  // uma lista de reservadas — tres copias de uma lista divergem.
  const BASE = window.CGT_ROTAS.base();

  // Slug da rede corrente, ou '' fora de uma.
  const REDE = window.CGT_ROTAS.rede() || '';

  // Tradução da moldura. O recuo devolve o argumento — o português — para o
  // caso de o i18n.js não ter carregado: uma barra lateral sem rótulo nenhum
  // seria pior do que uma barra em português numa tela em inglês.
  const t = window.CGT_T || function (s) { return s; };

  // key -> titulo exibido no topbar. O `titleId` do original existia para que
  // os controladores achassem o <h1> por getElementById; mantido pelo mesmo
  // motivo, com os mesmos ids, para nao divergir dos scripts portados.
  const PAGINAS = {
    'painel':                     { titleId: 'pn-titulo', title: 'Painel de Acompanhamento' },
    'dimensoes/governanca':       { titleId: 'dm-titulo', title: 'Governança e compromisso institucional' },
    'dimensoes/cooperacao':       { titleId: 'dm-titulo', title: 'Cooperação e visibilidade internacional' },
    'dimensoes/curriculo':        { titleId: 'dm-titulo', title: 'Internacionalização do currículo' },
    'dimensoes/casa':             { titleId: 'dm-titulo', title: 'Internacionalização em casa' },
    'dimensoes/mobilidade':       { titleId: 'dm-titulo', title: 'Mobilidade acadêmica internacional' },
    'dimensoes/producao':         { titleId: 'dm-titulo', title: 'Produção intelectual internacionalizada' },
    'dimensoes/setor-nao-academico': { titleId: 'dm-titulo', title: 'Ações com setor não acadêmico' },
    'dimensao/governanca':        { titleId: 'dm-titulo', title: 'Governança e compromisso institucional' },
    'dimensao/cooperacao':        { titleId: 'dm-titulo', title: 'Cooperação e visibilidade internacional' },
    'dimensao/curriculo':         { titleId: 'dm-titulo', title: 'Internacionalização do currículo' },
    'dimensao/casa':              { titleId: 'dm-titulo', title: 'Internacionalização em casa' },
    'dimensao/mobilidade':        { titleId: 'dm-titulo', title: 'Mobilidade acadêmica internacional' },
    'dimensao/producao':          { titleId: 'dm-titulo', title: 'Produção intelectual internacionalizada' },
    'dimensao/setor-nao-academico': { titleId: 'dm-titulo', title: 'Ações com setor não acadêmico' },
    'plano-acao':                 { titleId: 'pa-titulo', title: 'Plano de Ação' },
    'orcamento':                  { titleId: 'or-titulo', title: 'Orçamento e execução' },
    'capes-pedidos':              { titleId: 'cp-titulo', title: 'Pedidos' },
    'relatorios':                 { titleId: 'rl-titulo', title: 'Relatórios' },
    // "Instrumentos" e' a palavra do jurista para papel assinado, e nao
    // dizia a ninguem que esta e' a tela que vigia o prazo do 25.3 — o
    // unico que pode suspender a liberacao dos recursos.
    'instrumentos':               { titleId: 'in-titulo', title: 'Termos e comprovação' },
    'configuracoes':              { titleId: 'cf-titulo', title: 'Configurações' },

    // Segundo nível: alcançados a partir da dimensão, não pela sidebar. As
    // telas continuam existindo — o que mudou foi por onde se chega nelas.
    'dimensoes':               { titleId: 'dm-titulo', title: 'Dimensões de avaliação' },
    'diagnostico':             { titleId: 'dg-titulo', title: 'Diagnóstico' },
    'convenios':               { titleId: 'cv-titulo', title: 'Convênios internacionais' },
    'mobilidade':              { titleId: 'mb-titulo', title: 'Mobilidade acadêmica' },
    'curriculo-internacional': { titleId: 'ci-titulo', title: 'Currículo Internacional' },
    'producao-cientifica':     { titleId: 'pc-titulo', title: 'Produção científica' },
    'comunicacao':             { titleId: 'cm-titulo', title: 'Comunicação' },
    'riscos':                  { titleId: 'rk-titulo', title: 'Gestão de riscos' },
    'beneficiarios':           { titleId: 'bn-titulo', title: 'Beneficiários' },
    // O modulo 'usuarios' foi removido. A tela lia `redes/{rede}/usuarios`,
    // colecao em que NADA no sistema escreve — pessoa mora em
    // `redes/{rede}/membros` desde a migracao. Era uma tela estruturalmente
    // vazia, e o checklist do painel dependia dela para acender "Comite Gestor
    // registrado", que por isso nunca ficava verde em rede nenhuma.
    // Quem gere pessoas e' Configuracoes -> Membros, pela callable
    // cadastrarMembro, que valida hierarquia e escreve o historico.
  };

  // A sidebar segue o Anexo III: as sete dimensões são o critério pelo qual a
  // CAPES avalia a Rede, então são elas que organizam a navegação. O que o
  // Anexo III nao mede — plano, dinheiro, instrumentos — nao cabe nelas e vai
  // em blocos proprios; dissolver o Plano de Acao nas dimensoes perderia o
  // objeto, porque um tema tem acoes em varias dimensoes ao mesmo tempo.
  //
  // `tom` e o token semantico de cor da categoria, ja existente em
  // style-global.css (--color-warning / --color-info / --color-positive), e
  // `icone` vem do mesmo conjunto Flaticon (fi-rr-*) usado no resto do portal.
  // Nenhum dos dois e novo: sao os mesmos tokens e a mesma fonte de icones.
  //
  // Nao ha grupo de inicio: o Painel e' o proprio cabecalho da barra
  // (`.cg-nav-brand`), que leva a `{BASE}painel/`. Enquanto o cabecalho se
  // chamava "CAPES-Global" o item repetido fazia sentido; agora seriam duas
  // linhas seguidas com o mesmo nome e o mesmo destino. Nenhum destino se
  // perdeu — o cabecalho ja' era esse link, inclusive no estado recolhido,
  // onde ele mostra o mesmo icone de painel.
  // `papeis` limita quem ve o item — e o que um coordenador NAO ve aqui ele
  // tambem nao le no banco: a regra apara por `tema` ou `projeto_id`, e o que
  // e' da Rede ou de uma IES nao casa com nenhum dos dois. Item de menu que
  // abre tela vazia ensina a ignorar o menu.
  //
  // Das sete dimensoes do Anexo III, tres tem indicador que um projeto produz:
  // cooperacao (o convenio que o sustenta), mobilidade (quem viaja por ele) e
  // producao intelectual (o que publica). As outras quatro se medem por
  // instituicao ou pela rede — governanca, curriculo, internacionalizacao em
  // casa e setor nao academico nao tem numero de projeto para mostrar.
  const SO_REDE = ['comite_administrativo', 'comite_gestor', 'coord_tema'];

  // Nem o Coord. de Tema. Sao as telas em que ele nao produz nada e quase nada
  // le — e o criterio e' o mesmo que ja' aparou a barra do Coord. de Projeto:
  // o que o escopo PRODUZ.
  //
  // Governanca (Dimensao 1) e' a unica das sete sem um so' registro do tema:
  // `governanca` e' a narrativa da Rede, `plano_acao_pei` e' de cada IES e
  // `riscos` sao da Rede — nenhuma das tres carrega `tema`, e revisar risco e'
  // passo do Comite Gestor. As outras seis medem alguma coisa que o tema faz.
  //
  // Instrumentos e' prestacao de contas da REDE: o termo de outorga, as atas
  // do Comite Gestor, os documentos comprobatorios. Todos de escrita
  // administrativa — a regra ja' o impede de produzir qualquer um.
  const QUEM_PRESTA_CONTAS = ['comite_administrativo', 'comite_gestor'];

  /**
   * Quem PEDE — e que por isso tambem tem o que baixar em Relatorios.
   *
   * Mesma lista de `podeFazerPedido()` em `capes-pedidos.js`, e tem de
   * continuar sendo: um papel que ganha o botao de pedir la' e nao entra aqui
   * fica com pedidos feitos e nenhuma tela de onde tirar o comprovante deles.
   *
   * E' o que estava acontecendo com o Coord. de Tema e o de Projeto. Relatorios
   * so' tinha as pecas que a Rede entrega a CAPES — que eles nao produzem e nao
   * leem —, entao a tela ficava fora da barra deles, e junto com ela ficava de
   * fora a UNICA saida do pedido para fora do sistema. O pedido existia so'
   * dentro do painel lateral de Pedidos, que fecha com a aba: nao havia como
   * anexar um pedido a uma prestacao de contas na instituicao, nem arquivar,
   * nem responder a uma auditoria depois de o vinculo com a rede acabar.
   *
   * A tela agora tem duas metades e cada papel ve' a sua — ver `MODO` em
   * `relatorios.js`. O Comite Gestor esta' nas duas listas porque faz as duas
   * coisas: presta contas da Rede e executa as rubricas institucionais.
   */
  const QUEM_PEDE = ['comite_gestor', 'coord_tema', 'coord_projeto'];

  const QUEM_BAIXA_RELATORIO =
    QUEM_PRESTA_CONTAS.concat(QUEM_PEDE.filter(p => QUEM_PRESTA_CONTAS.indexOf(p) < 0));

  const GRUPOS = [
    { id: 'avaliacao', titulo: 'Avaliação · Anexo III',
      icone: 'fi-rr-chart-histogram', tom: 'warning', itens: [
      { key: 'dimensoes/governanca',           icon: 'fi-rr-bank',        label: 'Governança',
        papeis: QUEM_PRESTA_CONTAS },
      { key: 'dimensoes/cooperacao',           icon: 'fi-rr-globe',       label: 'Cooperação' },
      { key: 'dimensoes/curriculo',            icon: 'fi-rr-book-alt',    label: 'Currículo internacional',
        papeis: SO_REDE },
      { key: 'dimensoes/casa',                 icon: 'fi-rr-home',        label: 'Internacionalização em casa',
        papeis: SO_REDE },
      { key: 'dimensoes/mobilidade',           icon: 'fi-rr-plane',       label: 'Mobilidade' },
      { key: 'dimensoes/producao',             icon: 'fi-rr-document',    label: 'Produção intelectual' },
      { key: 'dimensoes/setor-nao-academico',  icon: 'fi-rr-handshake',   label: 'Setor não acadêmico',
        papeis: SO_REDE },
    ] },
    { id: 'execucao', titulo: 'Execução',
      icone: 'fi-rr-pulse', tom: 'info', itens: [
      { key: 'plano-acao',    icon: 'fi-rr-checkbox',       label: 'Plano de Ação',
        papeis: SO_REDE },
      { key: 'orcamento',     icon: 'fi-rr-money-check-edit', label: 'Orçamento',
        papeis: SO_REDE },
      { key: 'capes-pedidos', icon: 'fi-rr-receipt',        label: 'Pedidos' },
      // Comunicação ganhou porta.
      //
      // A tela existe desde sempre e nunca esteve na barra: a única entrada
      // era o bloco "Divulgação" dentro da dimensão 2, e tirar o bloco de lá
      // a deixaria alcançável só digitando a URL. É a mesma armadilha que
      // Diagnóstico e Dimensões já tinham, e que os links "Abrir …" no
      // cabeçalho daquelas seções resolveram.
      //
      // E o lugar é Execução, não Avaliação: divulgar o que a Rede faz é
      // atividade dela, não medida do Anexo III — que não tem seção para
      // comunicação (a 6.2.10, "outras iniciativas", é texto livre).
      { key: 'comunicacao',   icon: 'fi-rr-share',          label: 'Comunicação',
        papeis: SO_REDE },
    ] },
    // Prestação de contas é de quem presta — e presta contas quem entrega peça
    // à CAPES e também quem gasta.
    //
    // Instrumentos continua só do administrativo: o termo de outorga, as atas
    // do Comitê Gestor e os documentos comprobatórios são de escrita
    // administrativa, coordenador de tema ou de projeto não produz nenhum
    // deles, e a regra já o impede. Um item de menu que não leva a trabalho
    // nenhum ensina a ignorar o menu.
    //
    // Relatórios saiu dessa conta porque deixou de ser só as oito peças da
    // Rede: quem pede baixa ali o dossiê dos próprios pedidos, em PDF, XLSX e
    // CSV. É trabalho dele, e antes não tinha tela nenhuma — ver `QUEM_PEDE`.
    { id: 'contas', titulo: 'Prestação de contas',
      icone: 'fi-rr-clipboard-list', tom: 'positive', itens: [
      { key: 'relatorios',   icon: 'fi-rr-file-invoice', label: 'Relatórios',
        papeis: QUEM_BAIXA_RELATORIO },
      { key: 'instrumentos', icon: 'fi-rr-stamp',        label: 'Termos e comprovação',
        papeis: QUEM_PRESTA_CONTAS },
    ] },
    // `papeis` limita quem ve o item. Configuracoes guarda dado pessoal e o
    // cadastro de membros — quem coordena um tema ou um projeto nao tem o que
    // fazer ali, e um item que so' leva a "acesso restrito" e' ruido.
    //
    // So' o Comite Administrativo. O Comite Gestor esteve aqui por ser a
    // governanca da rede, mas quem administra o cadastro e o dado nominal e' a
    // instancia administrativa — e e' ela, so' ela, que a callable aceita.
    { id: 'ajustes', titulo: null, separar: true, itens: [
      { key: 'configuracoes', icon: 'fi-rr-settings', label: 'Configurações',
        papeis: ['comite_administrativo'] },
    ] },
  ];

  const path = window.location.pathname;
  const currentKey = Object.keys(PAGINAS)
    .filter(k => path.indexOf(BASE + k) === 0)
    .sort((a, b) => b.length - a.length)[0];

  function topbarHTML(cfg) {
    return '' +
      '<header class="top-navbar" role="banner">' +
        '<div class="navbar-left">' +
          // Sem as logos institucionais. Eram gov.br, CAPES, UFG, PRPG e SRI —
          // as tres ultimas de UMA universidade, e cada rede e' de outra. Marca
          // de terceiro no cabecalho do cliente e' erro de fato, nao enfeite; e
          // as duas federais dariam a entender endosso do que a rede escreve
          // ali dentro. No lugar vai o que o cabecalho deveria dizer desde o
          // inicio: em que rede a pessoa esta.
          (REDE
            ? '<span class="cgt-rede-id" id="cgt-rede-id">' +
                '<span class="cgt-rede-sigla">' + REDE + '</span>' +
              '</span>'
            : '') +
          escopoHTML() +
          (cfg
            ? (REDE ? '<span class="nav-sep"></span>' : '') +
              '<h1 class="cg-topbar-title" id="' + cfg.titleId + '">' + t(cfg.title) + '</h1>'
            : '') +
        '</div>' +
        '<div class="cgt-topbar-acoes">' +
          // Antes do sino: a ordem da direita para a esquerda e' conta, avisos,
          // idioma — do mais pessoal ao mais geral. E o idioma fica encostado no
          // titulo da pagina, que e' justamente o texto que ele muda.
          '<div class="cgt-idioma" data-qg-idioma="menu"></div>' +
          sinoHTML() +
          avatarHTML() +
        '</div>' +
      '</header>';
  }

  /**
   * O escopo dos dados, ao lado da sigla da rede.
   *
   * So' quem coordena tem esta escolha, e ela abre em "somente a minha IES" —
   * quem decide e' `CGT.podeEscolherEscopo`, aqui so' se desenha. Fica na
   * ESQUERDA, colado na identidade da rede, porque diz de que recorte sao os
   * numeros da tela; a direita e' conta, avisos e idioma, que sao de quem
   * olha, nao do que se olha.
   *
   * Nasce escondido, como o sino e o avatar: antes de o gate resolver o
   * vinculo nao se sabe se ha' escolha a oferecer, e um seletor que aparece e
   * some depois pior que um que chega um instante atrasado.
   */
  function escopoHTML() {
    if (!REDE) return '';
    return '' +
      '<div class="cgt-escopo" id="cgt-escopo" hidden>' +
        '<i class="fi fi-rr-eye" aria-hidden="true"></i>' +
        '<select class="cgt-escopo-sel" id="cgt-escopo-sel"' +
          ' aria-label="' + t('Escopo dos dados') + '"></select>' +
      '</div>';
  }

  /**
   * O sino.
   *
   * O servidor ja' gravava aviso in-app desde sempre — e ninguem nunca viu um.
   * Iam para `usuarios/{uid}/notificacoes`, fora da rede, e nao ha' regra para
   * `usuarios`: o Firestore negava a leitura para todo mundo, inclusive para o
   * dono. Escrita paga, sem leitor e sem tela. Agora o dado mora em
   * `redes/{rede}/membros/{uid}/notificacoes`, so' o dono le', e isto aqui e' a
   * tela que faltava.
   *
   * Nasce escondido, como o avatar: antes de o gate resolver o vinculo nao ha'
   * de quem buscar aviso, e um sino vazio no canto so' ocupa lugar.
   */
  function sinoHTML() {
    return '' +
      '<div class="cgt-sino-wrap" id="cgt-sino-wrap" hidden>' +
        '<button type="button" class="cgt-sino" id="cgt-sino"' +
          ' aria-haspopup="true" aria-expanded="false" aria-label="Avisos">' +
          '<i class="fi fi-rr-bell" aria-hidden="true"></i>' +
          '<span class="cgt-sino-contador" id="cgt-sino-contador" hidden></span>' +
        '</button>' +
        '<div class="cgt-sino-painel" id="cgt-sino-painel" hidden role="dialog"' +
          ' aria-label="Avisos">' +
          '<div class="cgt-sino-topo">Avisos</div>' +
          '<div class="cgt-sino-lista" id="cgt-sino-lista"></div>' +
        '</div>' +
      '</div>';
  }

  /**
   * Avatar da conta. Reusa `.navbar-avatar*` de style-global.css — o mesmo
   * componente do portal admin — em vez de clonar circulo e menu.
   *
   * Nasce escondido: ate' o gate resolver o vinculo nao ha' nome, nem foto,
   * nem para onde o menu levaria, e um circulo vazio no canto so' ocupa lugar.
   */
  function avatarHTML() {
    return '' +
      '<div class="navbar-avatar-wrap cgt-avatar-wrap" id="cgt-avatar-wrap" hidden>' +
        '<button type="button" class="navbar-avatar" id="cgt-avatar"' +
          ' aria-haspopup="true" aria-expanded="false" aria-label="Menu da conta">' +
          '<span class="cgt-avatar-iniciais" id="cgt-avatar-iniciais"></span>' +
        '</button>' +
        '<div class="navbar-avatar-menu" id="cgt-avatar-menu">' +
          '<div class="navbar-avatar-menu-info">' +
            '<div class="nome" id="cgt-avatar-nome"></div>' +
            '<div class="email" id="cgt-avatar-email"></div>' +
          '</div>' +
          '<button type="button" class="navbar-avatar-menu-item" id="cgt-avatar-sair">' +
            '<i class="fi fi-rr-sign-out-alt" aria-hidden="true"></i> Sair' +
          '</button>' +
        '</div>' +
      '</div>';
  }

  // Mesma preferencia de UI em localStorage que ja guarda a sidebar recolhida.
  // Guarda so' o que esta FECHADO: assim um grupo novo nasce aberto, que e o
  // estado inicial pedido.
  const STORAGE_KEY_GRUPOS = 'cg-nav-grupos-fechados';

  function lerFechados() {
    try {
      const bruto = JSON.parse(localStorage.getItem(STORAGE_KEY_GRUPOS) || '[]');
      return new Set(Array.isArray(bruto) ? bruto : []);
    } catch (_) {
      return new Set();
    }
  }

  const fechados = lerFechados();

  function gravarFechados() {
    try {
      localStorage.setItem(STORAGE_KEY_GRUPOS, JSON.stringify([...fechados]));
    } catch (_) { /* modo privado: a sessao segue sem persistir */ }
  }

  const sidebarHTML =
    '<aside class="cg-nav" aria-label="' + t('Navegação CAPES Global') + '">' +
      '<div class="cg-nav-head">' +
        '<a href="' + BASE + 'painel/" class="cg-nav-brand' + (currentKey === 'painel' ? ' active' : '') + '"' +
          (currentKey === 'painel' ? ' aria-current="page"' : '') + ' aria-label="' + t('Ir para o painel') + '">' +
          '<i class="fi fi-rr-dashboard" aria-hidden="true"></i>' +
          '<span>' + t('Painel') + '</span>' +
        '</a>' +
        '<button type="button" class="cg-nav-toggle" id="cg-nav-toggle" aria-label="' + t('Recolher ou expandir a barra lateral') + '" title="' + t('Recolher / expandir') + '">' +
          '<i class="fi fi-rr-angle-double-small-left" aria-hidden="true"></i>' +
        '</button>' +
      '</div>' +
      '<nav class="cg-nav-list">' +
        GRUPOS.map(g => {
          const links = g.itens.map(i =>
            '<a href="' + BASE + i.key + '/" class="cg-nav-link' + (i.key === currentKey ? ' active' : '') + '"' +
            ' data-nav-key="' + i.key + '"' +
            ' title="' + t(i.label) + '"' +
            (i.key === currentKey ? ' aria-current="page"' : '') + '>' +
              '<i class="fi ' + i.icon + '" aria-hidden="true"></i>' +
              '<span>' + t(i.label) + '</span>' +
            '</a>'
          ).join('');

          // Grupo sem titulo (Painel, Configuracoes) fica solto, sem cabecalho
          // nem faixa — o enunciado pede o Painel em destaque no topo e as
          // Configuracoes isoladas no fim.
          if (!g.titulo) {
            return (g.separar ? '<hr class="cg-nav-sep">' : '') + links;
          }

          const aberto = !fechados.has(g.id);
          const idSub = 'cg-sub-' + g.id;
          return '<hr class="cg-nav-sep">' +
            '<div class="cg-nav-grupo-bloco cg-tom-' + g.tom + (aberto ? ' aberto' : '') + '"' +
              ' data-grupo="' + g.id + '">' +
              '<button type="button" class="cg-nav-grupo" aria-expanded="' + aberto + '"' +
                ' aria-controls="' + idSub + '">' +
                '<i class="fi ' + g.icone + '" aria-hidden="true"></i>' +
                '<span>' + t(g.titulo) + '</span>' +
                '<i class="fi fi-rr-angle-down cg-nav-chevron" aria-hidden="true"></i>' +
              '</button>' +
              '<div class="cg-nav-sublista" id="' + idSub + '">' + links + '</div>' +
            '</div>';
        }).join('') +
      '</nav>' +
      // Claro/escuro sai do topbar e vem para ca'. Nao e' acao da pagina, e'
      // preferencia de quem usa: fica no pe' da barra, longe da navegacao e
      // fora do <nav>, que e' para ir a lugares.
      '<div class="cg-nav-rodape">' +
        '<hr class="cg-nav-sep">' +
        '<button type="button" class="cg-nav-link cg-nav-tema" id="cgt-tema">' +
          '<i class="fi fi-rr-moon" aria-hidden="true"></i>' +
          '<span>Modo escuro</span>' +
        '</button>' +
        // Quem fez e administra o sistema, em toda tela. E' o mesmo par que
        // assina o rodape de todo e-mail (functions/src/lib/mailer.ts): quem
        // precisa de suporte acha o endereco sem procurar, e acha o MESMO,
        // tenha chegado pela tela ou por uma notificacao. A sidebar e' o unico
        // elemento presente em todos os modulos — por isso mora aqui, e nao
        // repetido em vinte `index.html` que sairiam de sincronia.
        '<div class="cg-nav-assinatura">' +
          '<span>Qaleph Tecnologia</span>' +
          '<a href="mailto:global@qaleph.com">global@qaleph.com</a>' +
        '</div>' +
      '</div>' +
    '</aside>';

  const STORAGE_KEY = 'cg-sidebar-collapsed';

  function wireToggle() {
    const btn = document.getElementById('cg-nav-toggle');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const colapsada = document.body.classList.toggle('cg-sidebar-collapsed');
      try { localStorage.setItem(STORAGE_KEY, colapsada ? '1' : '0'); } catch (_) {}
      btn.setAttribute('aria-expanded', colapsada ? 'false' : 'true');
    });
    btn.setAttribute('aria-expanded',
      document.body.classList.contains('cg-sidebar-collapsed') ? 'false' : 'true');
  }

  function wireGrupos() {
    document.querySelectorAll('.cg-nav-grupo').forEach(btn => {
      btn.addEventListener('click', () => {
        const bloco = btn.closest('.cg-nav-grupo-bloco');
        if (!bloco) return;
        const aberto = bloco.classList.toggle('aberto');
        btn.setAttribute('aria-expanded', aberto ? 'true' : 'false');
        if (aberto) fechados.delete(bloco.dataset.grupo);
        else fechados.add(bloco.dataset.grupo);
        gravarFechados();
      });
    });
  }

  /**
   * Esconde os itens que o papel de quem entrou nao alcanca.
   *
   * Roda DEPOIS de montar: a sidebar aparece na hora, e o vinculo chega
   * assincrono. Esconder um item tarde e' melhor que atrasar a navegacao
   * inteira esperando o portao — e quem nao tem o papel tambem e' barrado
   * pela regra, entao isto e' arrumacao, nao seguranca.
   */
  /**
   * A barra só sabe o que esconder depois que o vínculo chega — e ele chega
   * por dois caminhos, porque a ordem não é garantida.
   *
   * `nav.js` e `gate.js` são ambos `defer`, e nessa fase o `readyState` já é
   * 'interactive': `insert()` roda na hora, ANTES de o gate existir. O
   * `if (!window.CGT_GATE) return` desistia calado, e a filtragem por papel
   * valia ou não conforme a corrida entre os dois — foi assim que Plano de
   * Ação e Orçamento continuaram na barra de quem não os enxerga.
   *
   * O evento `cgt-sessao` cobre o caso de o gate chegar depois; a promessa
   * cobre o caso de ele já ter resolvido antes de chegarmos aqui.
   */
  function filtrarPorPapel() {
    let aplicado = false;
    const aplicar = (sessao) => {
      if (aplicado || !sessao) return;
      aplicado = true;
      aplicarPapel(sessao);
    };
    document.addEventListener('cgt-sessao', ev => aplicar(ev.detail));
    if (window.CGT_GATE) {
      if (window.CGT_GATE.sessao) aplicar(window.CGT_GATE.sessao);
      else if (window.CGT_GATE.pronta) {
        window.CGT_GATE.pronta.then(aplicar).catch(() => { /* sem sessao */ });
      }
    }
  }

  function aplicarPapel(sessao) {
    const meu = sessao.plataforma ? 'plataforma' : sessao.papel;
    GRUPOS.forEach(g => g.itens.forEach(i => {
      if (!i.papeis || sessao.plataforma || i.papeis.indexOf(meu) >= 0) return;
      document.querySelectorAll('.cg-nav-link[data-nav-key="' + i.key + '"]')
        .forEach(el => el.remove());
    }));
    if (!sessao.plataforma && meu === 'coord_projeto') casaDoCoordProjeto();
    montarEscopo(sessao);
    // Grupo que ficou sem nenhum item: o cabecalho da secao e a faixa de cor
    // continuavam ali, anunciando uma categoria vazia. Roda por ultimo,
    // depois de todas as remocoes.
    document.querySelectorAll('.cg-nav-grupo-bloco').forEach(bloco => {
      if (!bloco.querySelector('.cg-nav-link')) bloco.remove();
    });
  }

  /**
   * Liga o seletor de escopo, para quem tem a escolha.
   *
   * Trocar o escopo RECARREGA a página. Cada módulo lê o que precisa uma vez,
   * na montagem, e guarda o resultado em `estado`; não há um caminho comum de
   * "recarregue tudo" que valha para os vinte, e inventá-lo aqui seria pedir a
   * cada tela que soubesse desfazer o que já pintou — inclusive painel lateral
   * aberto e formulário pela metade. Recarregar é honesto: o endereço não
   * muda, a tela volta inteira no escopo novo, e nenhuma tela precisa saber
   * que este seletor existe.
   */
  function montarEscopo(sessao) {
    const host = document.getElementById('cgt-escopo');
    const sel = document.getElementById('cgt-escopo-sel');
    if (!host || !sel) return;
    // `db.js` é `defer` e carrega DEPOIS deste arquivo, mas isto só roda
    // quando o vínculo chega — uma ida ao servidor mais tarde, com ele já de
    // pé. Se um dia a ordem mudar, o seletor sumiria calado para quem
    // coordena, que é o mesmo modo de falhar que a filtragem por papel já
    // teve. Some, mas avisa por quê.
    if (!window.CGT || !window.CGT.podeEscolherEscopo) {
      console.warn('[CGT] escopo: db.js ainda não carregou — seletor não montado.');
      return;
    }
    if (!window.CGT.podeEscolherEscopo(sessao)) return;

    const sigla = String(sessao.ies_origem || '').toUpperCase();
    // "Somente UFG" e "Toda a rede" — o rótulo diz o recorte, não a permissão.
    // A sigla por extenso na primeira opção existe porque "Minha IES" obriga a
    // lembrar de qual é: quem coordena também opera as outras no dia a dia.
    //
    // `t()` devolve texto cru e a sigla vem do banco: as duas passam por
    // `esc()` antes de entrar no `innerHTML`, como no resto do arquivo.
    sel.innerHTML =
      '<option value="ies">' + esc(t('Somente %{sigla}', { sigla: sigla })) + '</option>' +
      '<option value="rede">' + esc(t('Toda a rede')) + '</option>';
    sel.value = window.CGT.escopoLeitura();
    // O que o seletor NÃO muda, dito onde a pergunta nasce. Sem isto, quem
    // estreita e vê o painel igual conclui que o seletor não funcionou.
    host.title = t('Recorte dos dados nesta tela. O contexto comum da rede — '
      + 'painel, plano de ação, temas e projetos — aparece inteiro nos dois.');

    sel.addEventListener('change', () => {
      window.CGT.definirEscopoLeitura(sel.value);
      window.location.reload();
    });
    host.hidden = false;
  }

  /**
   * Para o Coord. de Projeto a casa é Pedidos, não o Painel.
   *
   * O painel soma a rede inteira — IES participantes, temas, orçamento total —
   * e ele não lê nada disso: a regra apara por `projeto_id`. Entrar num painel
   * de zeros e travessões não diz "você não tem acesso", diz "o sistema está
   * vazio". Pedidos é a tela onde ele de fato trabalha.
   */
  function casaDoCoordProjeto() {
    const brand = document.querySelector('.cg-nav-brand');
    if (brand) {
      brand.setAttribute('href', BASE + 'capes-pedidos/');
      brand.setAttribute('aria-label', 'Ir para os pedidos');
      const rotulo = brand.querySelector('span');
      const icone = brand.querySelector('i');
      if (rotulo) rotulo.textContent = 'Pedidos';
      if (icone) icone.className = 'fi fi-rr-receipt';
      brand.classList.toggle('active', currentKey === 'capes-pedidos');
    }
    // O item de Pedidos na lista seria um segundo link para o mesmo lugar —
    // e, na tela de pedidos, um segundo item marcado como ativo.
    document.querySelectorAll('.cg-nav-link[data-nav-key="capes-pedidos"]')
      .forEach(el => el.remove());
    // Quem chegou pelo painel — o endereço da rede leva a ele — é levado para
    // a própria casa. `replace` para o botão voltar não devolver ao painel.
    if (currentKey === 'painel') window.location.replace(BASE + 'capes-pedidos/');
  }

  /**
   * Troca o slug da URL pelo nome real da rede, quando o banco responde.
   *
   * Comeca pelo slug para o cabecalho nunca nascer vazio: a leitura e'
   * assincrona, e pode nem chegar. `redes/{rede}` e' de leitura publica, entao
   * isto funciona antes do login — que e' quando a pessoa mais precisa saber
   * em que rede caiu.
   */
  function identificarRede() {
    const host = document.getElementById('cgt-rede-id');
    if (!host || !window.CGT || !window.CGT.configRede) return;
    window.CGT.configRede().then(rede => {
      if (!rede) return;
      const sigla = rede.sigla || REDE;
      const nome = rede.nome && rede.nome !== sigla ? rede.nome : '';
      host.innerHTML = '<span class="cgt-rede-sigla">' + esc(sigla) + '</span>' +
        (nome ? '<span class="cgt-rede-nome">' + esc(nome) + '</span>' : '');
      // O titulo da aba vinha com o sufixo "· teste" da marcacao; passa a ser a rede.
      if (/ · teste$/.test(document.title)) document.title = document.title.replace(/ · teste$/, ' · ' + (nome || sigla));
    }).catch(() => { /* fica o slug da URL */ });
  }

  /** Nome e sigla vem do banco: escapar antes de entrar no cabecalho. */
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  /**
   * O botao nao diz em que tema se esta: diz para onde ele leva. No claro
   * mostra a lua e "Modo escuro"; no escuro, o sol e "Modo claro". Rodar isto
   * na montagem tambem acerta quem chega ja' no escuro, que o theme.js aplica
   * ainda no <head>.
   */
  function atualizarTema() {
    const btn = document.getElementById('cgt-tema');
    if (!btn) return;
    const escuro = document.documentElement.classList.contains('darkmode');
    const icone = btn.querySelector('i');
    const rotulo = btn.querySelector('span');
    if (icone) icone.className = 'fi ' + (escuro ? 'fi-rr-sun' : 'fi-rr-moon');
    if (rotulo) rotulo.textContent = escuro ? 'Modo claro' : 'Modo escuro';
    btn.title = escuro ? 'Mudar para o tema claro' : 'Mudar para o tema escuro';
    btn.setAttribute('aria-label', btn.title);
  }

  function wireTema() {
    const btn = document.getElementById('cgt-tema');
    if (!btn) return;
    atualizarTema();
    btn.addEventListener('click', () => {
      if (typeof window.toggleTheme === 'function') window.toggleTheme();
      else document.documentElement.classList.toggle('darkmode');
      atualizarTema();
    });
  }

  /* ---------- Avatar da conta ---------- */

  function iniciaisDe(nome) {
    if (!nome) return '?';
    const partes = String(nome).split(/[\s._@-]+/).filter(Boolean);
    return partes.slice(0, 2).map(s => (s[0] || '').toUpperCase()).join('') || '?';
  }

  function pintarAvatar(sessao) {
    const wrap = document.getElementById('cgt-avatar-wrap');
    if (!wrap || !sessao) return;

    const nome = sessao.nome || sessao.email || '';
    const btn = document.getElementById('cgt-avatar');
    const iniciais = document.getElementById('cgt-avatar-iniciais');
    const elNome = document.getElementById('cgt-avatar-nome');
    const elEmail = document.getElementById('cgt-avatar-email');

    if (iniciais) iniciais.textContent = iniciaisDe(nome);
    if (btn) btn.title = nome;
    if (elNome) elNome.textContent = nome;
    if (elEmail) elEmail.textContent = sessao.email || '';

    // A foto entra POR CIMA das iniciais, que continuam no lugar por baixo.
    // URL de foto do Google devolve 403 de vez em quando; quando isso acontece
    // a imagem se remove e o que sobra e' o circulo com as iniciais, e nao um
    // quadrado quebrado no cabecalho.
    if (sessao.foto && btn && !btn.querySelector('img')) {
      const img = document.createElement('img');
      img.className = 'cgt-avatar-img';
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', () => img.remove());
      img.src = sessao.foto;
      btn.appendChild(img);
    }

    wrap.hidden = false;
  }

  function wireAvatar() {
    const btn = document.getElementById('cgt-avatar');
    const menu = document.getElementById('cgt-avatar-menu');
    if (!btn || !menu) return;

    function fechar() {
      menu.classList.remove('show');
      btn.setAttribute('aria-expanded', 'false');
    }

    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const aberto = menu.classList.toggle('show');
      btn.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    });
    document.addEventListener('click', (ev) => {
      if (menu.classList.contains('show') && !ev.target.closest('.cgt-avatar-wrap')) fechar();
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && menu.classList.contains('show')) { fechar(); btn.focus(); }
    });

    const sair = document.getElementById('cgt-avatar-sair');
    if (sair) {
      sair.addEventListener('click', () => {
        if (window.CGT_GATE && typeof window.CGT_GATE.sair === 'function') window.CGT_GATE.sair();
      });
    }

    // A barra e montada por script `defer`, e o gate resolve o vinculo depois,
    // por rede. Os dois caminhos existem porque a ordem nao e garantida: se a
    // sessao ainda nao chegou, o evento avisa; se ja chegou, o evento nao vem
    // mais e o valor guardado responde.
    document.addEventListener('cgt-sessao', ev => pintarAvatar(ev.detail));
    if (window.CGT_GATE) {
      if (window.CGT_GATE.sessao) pintarAvatar(window.CGT_GATE.sessao);
      else if (window.CGT_GATE.pronta) {
        window.CGT_GATE.pronta.then(s => pintarAvatar(s)).catch(() => { /* sem sessao: fica escondido */ });
      }
    }
  }

  /* ── Sino: dado e comportamento ──────────────────────────────────────── */

  // Sem `where('lida','==',false)` de proposito: combinar a igualdade com o
  // orderBy exigiria indice composto em CADA rede nova, e a caixa de um membro
  // tem dezenas de avisos, nao milhares. Traz os ultimos e conta os nao lidos
  // em memoria — um indice a menos para criar em cada cliente.
  const SINO_LIMITE = 20;

  let sinoAvisos = [];
  let sinoAberto = false;

  async function carregarAvisos(uid) {
    try {
      const token = localStorage.getItem('cgt_token');
      const res = await fetch(
        `/api/membros/${encodeURIComponent(REDE)}/notificacoes?uid=${encodeURIComponent(uid || '')}&limite=${SINO_LIMITE}`,
        {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        }
      );
      if (!res.ok) return [];
      const dados = await res.json();
      return Array.isArray(dados) ? dados : [];
    } catch (e) {
      console.warn('[sino] falha ao buscar avisos da API:', e);
      return [];
    }
  }

  async function marcarLido(uid, id) {
    try {
      const token = localStorage.getItem('cgt_token');
      await fetch(
        `/api/membros/${encodeURIComponent(REDE)}/notificacoes/${encodeURIComponent(id)}/lida?uid=${encodeURIComponent(uid || '')}`,
        {
          method: 'PUT',
          headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        }
      );
    } catch (e) {
      console.warn('[sino] falha ao marcar aviso como lido:', e);
    }
  }

  function quandoTexto(ts) {
    if (!ts) return '';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    if (isNaN(d)) return '';
    const min = Math.floor((Date.now() - d.getTime()) / 60000);
    if (min < 1) return 'agora';
    if (min < 60) return 'há ' + min + ' min';
    if (min < 1440) return 'há ' + Math.floor(min / 60) + ' h';
    if (min < 10080) return 'há ' + Math.floor(min / 1440) + ' d';
    return d.toLocaleDateString('pt-br');
  }

  function pintarSino() {
    const naoLidos = sinoAvisos.filter(a => !a.lida).length;
    const cont = document.getElementById('cgt-sino-contador');
    if (cont) {
      cont.textContent = naoLidos > 9 ? '9+' : String(naoLidos);
      cont.hidden = naoLidos === 0;
    }
    const lista = document.getElementById('cgt-sino-lista');
    if (!lista) return;

    if (!sinoAvisos.length) {
      // Caixa vazia e' o estado normal de quem esta em dia — nao um erro.
      lista.innerHTML = '<p class="cgt-sino-vazio">Nenhum aviso por aqui.</p>';
      return;
    }

    lista.innerHTML = sinoAvisos.map(a =>
      '<a class="cgt-sino-item' + (a.lida ? '' : ' nao-lido') + '"' +
        ' href="' + esc(a.link || '#') + '" data-id="' + esc(a.id) + '">' +
        '<span class="cgt-sino-titulo">' + esc(a.titulo || 'Aviso') + '</span>' +
        '<span class="cgt-sino-msg">' + esc(a.mensagem || '') + '</span>' +
        '<span class="cgt-sino-quando">' + esc(quandoTexto(a.created_at)) + '</span>' +
      '</a>').join('');
  }

  function wireSino(sessao) {
    if (!sessao || !sessao.uid || !REDE) return;
    const wrap = document.getElementById('cgt-sino-wrap');
    const btn = document.getElementById('cgt-sino');
    const painel = document.getElementById('cgt-sino-painel');
    if (!wrap || !btn || !painel) return;

    wrap.hidden = false;

    function fechar() {
      sinoAberto = false;
      painel.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
    }

    btn.addEventListener('click', async (ev) => {
      ev.stopPropagation();
      sinoAberto = !sinoAberto;
      painel.hidden = !sinoAberto;
      btn.setAttribute('aria-expanded', sinoAberto ? 'true' : 'false');
      if (!sinoAberto) return;
      // Recarrega ao abrir: quem deixa a aba aberta o dia inteiro veria a lista
      // do login. Nao ha' listener em tempo real de proposito — seria uma
      // conexao aberta por aba em toda tela do sistema, para um dado que muda
      // algumas vezes por dia.
      try {
        sinoAvisos = await carregarAvisos(sessao.uid);
      } catch (e) {
        console.warn('[sino] nao foi possivel carregar os avisos', e);
        const lista = document.getElementById('cgt-sino-lista');
        if (lista) {
          lista.innerHTML = '<p class="cgt-sino-vazio">Não foi possível carregar '
            + 'os avisos agora.</p>';
        }
        return;
      }
      pintarSino();
    });

    // Marca como lido ao clicar, mas NAO segura a navegacao esperando a
    // gravacao: o aviso existe para levar a pessoa a algum lugar. Se a escrita
    // falhar, o pior que acontece e' o item continuar em negrito.
    painel.addEventListener('click', (ev) => {
      const item = ev.target.closest('.cgt-sino-item');
      if (!item) return;
      const id = item.getAttribute('data-id');
      const aviso = sinoAvisos.find(a => a.id === id);
      if (aviso && !aviso.lida) {
        aviso.lida = true;
        item.classList.remove('nao-lido');
        marcarLido(sessao.uid, id).catch(e =>
          console.warn('[sino] nao foi possivel marcar como lido', e));
        pintarSino();
      }
    });

    document.addEventListener('click', (ev) => {
      if (sinoAberto && !wrap.contains(ev.target)) fechar();
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && sinoAberto) { fechar(); btn.focus(); }
    });

    // Primeira carga em segundo plano, so' para o contador. Falha aqui e'
    // silenciosa: o sino sem numero e' melhor do que um erro no cabecalho de
    // toda tela por causa de um aviso.
    carregarAvisos(sessao.uid)
      .then(a => { sinoAvisos = a; pintarSino(); })
      .catch(e => console.warn('[sino] carga inicial falhou', e));
  }

  function insert() {
    document.body.classList.add('has-cg-sidebar');
    try {
      if (localStorage.getItem(STORAGE_KEY) === '1') {
        document.body.classList.add('cg-sidebar-collapsed');
      }
    } catch (_) {}
    // Sidebar primeiro, topbar depois: insertAdjacentHTML('afterbegin')
    // empilha, entao o ultimo inserido fica no topo.
    document.body.insertAdjacentHTML('afterbegin', sidebarHTML);
    document.body.insertAdjacentHTML('afterbegin', topbarHTML(PAGINAS[currentKey]));
    wireToggle();
    wireGrupos();
    wireTema();
    wireAvatar();
    filtrarPorPapel();
    identificarRede();

    // O seletor de idioma nasce aqui, e nao na varredura do i18n.js: aquela
    // roda no DOMContentLoaded, e nesse instante a barra lateral ainda nao
    // existe — ela e' injetada por este `insert()`. Mesma razao pela qual o
    // sino e' ligado depois, e nao na carga.
    if (window.CGT_I18N) window.CGT_I18N.montarNosSlots();

    // O sino precisa do uid, que so' existe depois do gate. Mesmo par de
    // caminhos do avatar: a promessa cobre quem ja' tinha sessao, o evento
    // cobre quem chega depois.
    if (window.CGT_GATE && window.CGT_GATE.sessao) wireSino(window.CGT_GATE.sessao);
    else document.addEventListener('cgt-sessao', ev => wireSino(ev.detail), { once: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', insert);
  } else {
    insert();
  }
})();
