/**
 * gate.js — Quem está olhando, e com que vínculo.
 *
 * A área da rede era pública e anônima. Deixou de ser: as coleções em
 * `redes/{rede}/*` exigem vínculo (`membroDaRede`), e escopo por tema ou
 * projeto só existe se o sistema souber quem é a pessoa.
 *
 * Dois caminhos de entrada, os dois do próprio Firebase Auth:
 *
 *   Google        para quem tem conta Google
 *   link por e-mail   para quem não tem — que é boa parte dos membros das
 *                     IES associadas. Sem isso, metade da rede fica de fora.
 *
 * Ordem de carga nas páginas: gate.js ANTES de db.js. O `db.js` espera
 * `CGT_GATE.pronta` antes de consultar, e usa o vínculo para montar a
 * consulta com o filtro que a regra exige — regra do Firestore não filtra
 * consulta, ela autoriza ou nega, então quem tem escopo precisa pedir só o
 * que pode.
 *
 * Este arquivo não decide permissão: ele descobre o vínculo e mostra a
 * tela certa. Quem decide é `firestore.rules`.
 */
(function () {
  'use strict';

  const CHAVE_EMAIL = 'cgt-email-link';

  /**
   * Modo manual: a página diz quando pedir login.
   *
   * O padrão é o gate tomar a tela assim que percebe que não há sessão, e é o
   * certo para as telas do sistema — sem vínculo elas não têm o que mostrar.
   * A porta de entrada da rede tem: ela é a apresentação, e cobri-la com uma
   * caixa de login antes de a pessoa ver onde chegou inverte a ordem das
   * coisas. Ali a página monta o hero e chama `CGT_GATE.entrar()` no clique.
   *
   * O que o modo manual cala é só a tela de login e o "Verificando acesso…".
   * Sem vínculo, contrato vencido, vínculo desativado: esses continuam
   * aparecendo sozinhos — quem já entrou e mesmo assim não passa precisa saber
   * por que, e um botão "Entrar" que não leva a lugar nenhum não explica.
   */
  const MANUAL = !!window.CGT_GATE_MANUAL;

  /** Rede corrente — resolvida pelo rotas.js, que carrega antes deste. */
  const REDE = window.CGT_ROTAS.rede();

  function esc(s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  // ── Camada visual ────────────────────────────────────────────────────
  //
  // O overlay cobre a página inteira até haver vínculo. Não adianta deixar
  // a tela montar por trás: sem sessão toda leitura volta vazia, e o usuário
  // conclui que o sistema está quebrado em vez de perceber que falta entrar.

  function overlay() {
    let el = document.getElementById('cgt-gate');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cgt-gate';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', 'Entrar na rede');
      document.body.appendChild(el);
    }
    return el;
  }

  function fechar() {
    const el = document.getElementById('cgt-gate');
    if (el) el.remove();
    document.body.classList.remove('cgt-gate-aberto');
  }

  function pintar(html) {
    document.body.classList.add('cgt-gate-aberto');
    overlay().innerHTML = '<div class="cgt-gate-caixa">' + html + '</div>';
  }

  function carregando(texto) {
    pintar('<div class="cgt-gate-carregando">' + esc(texto) + '</div>');
  }

  function aviso(titulo, corpo, acao) {
    pintar(
      '<i class="fi fi-rr-lock cgt-gate-icone" aria-hidden="true"></i>' +
      '<h2>' + esc(titulo) + '</h2>' +
      '<p>' + corpo + '</p>' +
      (acao || '')
    );
  }

  /**
   * O logotipo da Microsoft desenhado à mão, em vez de mais um `fi-rr-user`.
   *
   * Duas razões. A marca é o que a pessoa procura na tela — ela não lê "Entrar
   * com Microsoft", ela varre a caixa atrás dos quatro quadrados —, e a família
   * de ícones do projeto não tem marcas. Quatro `<rect>` custam menos que uma
   * dependência nova e não dependem de o CDN de ícones responder.
   */
  const LOGO_MICROSOFT =
    '<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" focusable="false">' +
      '<rect x="0" y="0" width="7" height="7" fill="#F25022"/>' +
      '<rect x="9" y="0" width="7" height="7" fill="#7FBA00"/>' +
      '<rect x="0" y="9" width="7" height="7" fill="#00A4EF"/>' +
      '<rect x="9" y="9" width="7" height="7" fill="#FFB900"/>' +
    '</svg>';

  /**
   * A caixa diz o que fazer, e só.
   *
   * Saíram de dentro dela duas explicações — a de que o acesso é por vínculo e
   * a de como o link de e-mail funciona — e o título. Nenhuma das três muda o
   * que a pessoa faz aqui: as opções são as mesmas com ou sem elas, e "Entrar"
   * escrito acima de um botão "Entrar com Google" é a mesma palavra duas vezes
   * na mesma caixa. O que precisa mesmo ser dito, o gate diz na hora certa:
   * quem entra sem vínculo recebe o aviso que explica quem cadastra, e link
   * expirado é dito quando expira.
   *
   * O nome da caixa não se perdeu com o <h2>: quem lê a tela em voz ouve o
   * `aria-label` do diálogo, que é onde ele deve estar.
   */
  /**
   * A caixa de login explica a sessão que ACABOU, quando foi o relógio que a
   * fechou.
   *
   * Sem esta linha, quem volta de uma hora de reunião encontra a caixa de
   * login sem explicação nenhuma — e o que se conclui de uma tela dessas não é
   * "fiquei parada tempo demais", é "o sistema me derrubou" ou "perdi meu
   * acesso". Vira chamado.
   *
   * Vai em `cgt-gate-recado`, e não em `cgt-gate-erro`: expirar por
   * inatividade é o sistema funcionando como combinado, e uma tarja vermelha
   * diria que houve falha. O vermelho continua sendo do que deu errado —
   * Google recusado, link vencido —, e os dois podem aparecer juntos, na
   * ordem em que aconteceram.
   */
  function recadoDeInatividade() {
    const texto = window.CGT_INATIVIDADE ? window.CGT_INATIVIDADE.recado() : '';
    return texto ? '<div class="cgt-gate-recado">' + esc(texto) + '</div>' : '';
  }

  function telaLogin(erro) {
    pintar(
      '<i class="fi fi-rr-sign-in-alt cgt-gate-icone" aria-hidden="true"></i>' +
      recadoDeInatividade() +
      (erro ? '<div class="cgt-gate-erro">' + esc(erro) + '</div>' : '') +
      '<button type="button" class="cgt-gate-btn cgt-gate-btn-primario" id="cgt-gate-google">' +
        '<i class="fi fi-rr-user" aria-hidden="true"></i> Entrar com Google' +
      '</button>' +
      '<button type="button" class="cgt-gate-btn" id="cgt-gate-microsoft">' +
        LOGO_MICROSOFT + ' Entrar com Microsoft' +
      '</button>' +
      '<div class="cgt-gate-ou"><span>ou</span></div>' +
      '<form class="cgt-gate-form" id="cgt-gate-form">' +
        '<label for="cgt-gate-email">Receber um link por e-mail</label>' +
        '<input type="email" id="cgt-gate-email" name="email" required ' +
          'autocomplete="email" placeholder="seu.email@instituicao.br">' +
        '<button type="submit" class="cgt-gate-btn">Enviar link</button>' +
      '</form>'
    );
  }

  /**
   * Pinta a tela de login E liga os botões dela.
   *
   * As duas coisas juntas porque pintar sem ligar era um jeito silencioso de
   * quebrar: `telaLogin` era chamada em cinco lugares e só um deles ligava os
   * eventos, então a tela repintada depois de um erro — Google recusado, link
   * expirado — vinha com os botões mortos, e a pessoa concluía que o sistema
   * tinha travado bem no momento em que ele tentava se explicar.
   */
  function abrirLogin(ctx, erro) {
    telaLogin(erro);
    const g = document.getElementById('cgt-gate-google');
    if (g) g.addEventListener('click', () => entrarComGoogle(ctx));
    const m = document.getElementById('cgt-gate-microsoft');
    if (m) m.addEventListener('click', () => entrarComMicrosoft(ctx));
    const f = document.getElementById('cgt-gate-form');
    if (f) {
      f.addEventListener('submit', ev => {
        ev.preventDefault();
        const campo = document.getElementById('cgt-gate-email');
        if (campo && campo.value) enviarLink(ctx, campo.value.trim());
      });
    }
  }

  // ── Firebase ─────────────────────────────────────────────────────────

  async function sdk() {
    const [{ auth, db }, fbAuth, fbStore] = await Promise.all([
      import('/assets/js/firebase-config.js'),
      import('https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js'),
    ]);
    return { auth, db, fbAuth, fbStore };
  }

  /**
   * Entrar por um provedor de identidade. Google e Microsoft são o MESMO
   * caminho: o que muda entre eles é o objeto do provedor e o nome que aparece
   * se der errado. Por isso moram numa função só — este desenho já existia
   * para o Google sozinho, e duplicá-lo para a Microsoft seria criar dois
   * tratamentos de erro que envelhecem separados.
   *
   * `account-exists-with-different-credential` ganhou frase própria porque é
   * o tropeço que este projeto vai ver mais, agora que há dois botões: o
   * Firebase guarda UMA conta por e-mail, então quem se cadastrou pelo Google e
   * volta pela Microsoft com o mesmo endereço é recusado. Sem explicação, a
   * pessoa lê um código em inglês e conclui que perdeu o acesso — quando ela só
   * bateu na outra porta da própria casa.
   */
  async function entrarComProvedor(ctx, montar, nome) {
    const { signInWithPopup } = ctx.fbAuth;
    try {
      await signInWithPopup(ctx.auth, montar());
    } catch (e) {
      const cod = e && e.code ? e.code : e;
      // Fechar a janela do provedor é desistir, não é erro. O segundo código
      // aparece quando a pessoa clica de novo achando que o primeiro clique não
      // pegou: a janela anterior morre, e isso também não é erro dela.
      if (cod === 'auth/popup-closed-by-user' ||
          cod === 'auth/cancelled-popup-request') return;
      if (cod === 'auth/account-exists-with-different-credential') {
        abrirLogin(ctx, 'Este e-mail já entra por outro caminho. Tente o outro ' +
          'botão, ou peça o link por e-mail aqui embaixo.');
        return;
      }
      abrirLogin(ctx, 'Não foi possível entrar com ' + nome + ': ' + cod);
    }
  }

  function entrarComGoogle(ctx) {
    const { GoogleAuthProvider } = ctx.fbAuth;
    return entrarComProvedor(ctx, () => new GoogleAuthProvider(), 'Google');
  }

  /**
   * Microsoft cobre conta corporativa (Entra ID) e conta pessoal — Hotmail,
   * Outlook, Live — no MESMO botão, porque `microsoft.com` sem `tenant` fixo
   * cai no endpoint comum da Microsoft. É o que se quer aqui: as universidades
   * que este sistema vai atender não estão todas no mesmo diretório, e boa
   * parte de quem vai entrar não está em diretório nenhum. Fixar um `tenant`
   * fecharia a porta justamente para o Hotmail.
   *
   * `prompt: select_account` porque quem tem a conta da instituição e a conta
   * pessoal no mesmo navegador seria levado direto pela última usada, sem ver a
   * escolha acontecer — e a conta errada é exatamente a que já estava logada.
   */
  function entrarComMicrosoft(ctx) {
    const { OAuthProvider } = ctx.fbAuth;
    return entrarComProvedor(ctx, () => {
      const p = new OAuthProvider('microsoft.com');
      p.setCustomParameters({ prompt: 'select_account' });
      return p;
    }, 'Microsoft');
  }

  async function enviarLink(ctx, email) {
    const { sendSignInLinkToEmail } = ctx.fbAuth;
    // `url` volta para a MESMA página: o link tem de devolver a pessoa à rede
    // que ela tentou abrir, senão ela cai no lugar errado depois de entrar.
    const config = { url: window.location.href, handleCodeInApp: true };
    try {
      await sendSignInLinkToEmail(ctx.auth, email, config);
      try { localStorage.setItem(CHAVE_EMAIL, email); } catch (_) {}
      pintar(
        '<i class="fi fi-rr-envelope cgt-gate-icone" aria-hidden="true"></i>' +
        '<h2>Link enviado</h2>' +
        '<p>Enviamos um link de acesso para <strong>' + esc(email) + '</strong>. ' +
          'Abra a mensagem <strong>neste mesmo dispositivo</strong> e clique no link.</p>' +
        '<p class="cgt-gate-nota">Não chegou? Confira a caixa de spam, ou ' +
          '<a href="' + esc(window.location.href) + '">tente outro e-mail</a>.</p>'
      );
    } catch (e) {
      const causa = e && e.code === 'auth/operation-not-allowed'
        ? 'O login por link de e-mail não está habilitado no console do Firebase '
          + '(Authentication → Sign-in method → Email/Password → Email link).'
        : 'Falha ao enviar: ' + (e && e.code ? e.code : e);
      abrirLogin(ctx, causa);
    }
  }

  /** Volta do link: a URL corrente É a credencial. */
  async function concluirLink(ctx) {
    const { isSignInWithEmailLink, signInWithEmailLink } = ctx.fbAuth;
    if (!isSignInWithEmailLink(ctx.auth, window.location.href)) return false;

    let email = null;
    try { email = localStorage.getItem(CHAVE_EMAIL); } catch (_) {}
    // Abriu em outro dispositivo/navegador: o e-mail não está guardado aqui.
    if (!email) email = window.prompt('Confirme o e-mail que recebeu o link:');
    if (!email) { abrirLogin(ctx, 'Precisamos do e-mail para concluir a entrada.'); return true; }

    carregando('Entrando…');
    try {
      await signInWithEmailLink(ctx.auth, email, window.location.href);
      try { localStorage.removeItem(CHAVE_EMAIL); } catch (_) {}
      // Tira a credencial da barra de endereço — ela não deve ficar no
      // histórico nem ser copiada por engano num compartilhamento de link.
      const limpa = window.location.href.split('?')[0];
      window.history.replaceState({}, document.title, limpa);
    } catch (e) {
      abrirLogin(ctx, 'Link inválido ou expirado (' + (e && e.code ? e.code : e) + '). Peça outro.');
    }
    return true;
  }

  // ── Vínculo ──────────────────────────────────────────────────────────

  /**
   * A rede da URL existe de verdade?
   *
   * O rewrite do Hosting e coringa no primeiro segmento — em firebase.json ele
   * casa `/<qualquer>/painel` — e serve o painel para QUALQUER
   * slug. Sem esta checagem, `/gaia` — uma rede que nunca foi criada —
   *
   * (O padrao nao vai escrito aqui com o asterisco literal de proposito: a
   * sequencia que ele forma fecha ESTE comentario no meio, e o resto do texto
   * vira codigo. Foi o que aconteceu — o arquivo inteiro deixou de carregar, e
   * com ele o login de todas as telas, sem nada no lugar que denunciasse.)
   * abria o sistema, consultava `redes/gaia/*`, nao achava nada e mostrava
   * todas as telas vazias. Ficava indistinguivel de uma rede real recem-criada,
   * e o unico jeito de descobrir era estranhar a ausencia dela na Plataforma.
   *
   * Ler o documento da rede e publico (`allow read: if true` em
   * firestore.rules), entao da para responder antes de pedir login.
   *
   * Em erro devolve `true`: falha de conexao nao e prova de inexistencia, e
   * trancar quem tem rede legitima por causa de um erro passageiro e pior do
   * que deixar passar um endereco errado.
   */
  async function redeExiste(ctx) {
    try {
      const { doc, getDoc } = ctx.fbStore;
      const snap = await getDoc(doc(ctx.db, 'redes', REDE));
      return snap.exists();
    } catch (e) {
      console.warn('[CGT] não foi possível verificar a rede:', e && e.code ? e.code : e);
      return true;
    }
  }

  async function resolverVinculo(ctx, user) {
    const { doc, getDoc } = ctx.fbStore;
    const token = await user.getIdTokenResult().catch(() => null);
    const plataforma = !!(token && token.claims && token.claims.plataforma === true);

    let membro = null;
    let rede = null;
    if (REDE) {
      try {
        // As duas leituras juntas: o vinculo diz de que IES a pessoa e', e o
        // doc da rede diz qual IES coordena. E' a comparacao entre os dois que
        // decide se ela ve a rede inteira ou so' a propria instituicao.
        const [vinculo, docRede] = await Promise.all([
          getDoc(doc(ctx.db, 'redes', REDE, 'membros', user.uid)),
          getDoc(doc(ctx.db, 'redes', REDE)),
        ]);
        if (vinculo.exists()) membro = vinculo.data();
        if (docRede.exists()) rede = docRede.data();
      } catch (e) {
        console.warn('[CGT] falha ao ler o vínculo:', e && e.code ? e.code : e);
      }
    }
    const iesOrigem = (membro && membro.ies_origem) || null;
    const iesCoordenadora = (rede && rede.ies_coordenadora) || null;

    return {
      uid: user.uid,
      nome: (membro && membro.nome) || user.displayName || user.email,
      email: user.email,
      // Foto do provedor, para o avatar do cabeçalho. Quem entrou por link de
      // e-mail não tem nenhuma — e é boa parte dos membros das IES associadas.
      // Por isso o avatar precisa saber viver sem ela.
      foto: user.photoURL || null,
      plataforma,
      papel: membro ? membro.papel : (plataforma ? 'plataforma' : null),
      tema_id: membro ? (membro.tema_id || null) : null,
      projeto_id: membro ? (membro.projeto_id || null) : null,
      ies_origem: iesOrigem,
      ies_coordenadora: iesCoordenadora,
      contrato_fim: (rede && rede.contrato_fim) || null,
      // Quem responde pela rede inteira e' o Comite Administrativo da IES que
      // a coordena. O de uma associada responde pela propria instituicao — dar
      // a ele o conjunto entregaria o orcamento e a folha das concorrentes.
      coordenadora: !!(iesOrigem && iesCoordenadora && iesOrigem === iesCoordenadora),
      ativo: membro ? membro.ativo !== false : plataforma,
      rede: REDE,
    };
  }

  /**
   * Sair devolve à porta de entrada da rede, não à página onde se estava.
   *
   * Recarregar era o gesto óbvio quando toda tela sem sessão virava caixa de
   * login: a pessoa saía de Pedidos e continuava em `/capes-pedidos/`, com o
   * login por cima de uma tela que ela não pode mais ver. O endereço dizia que
   * ela ainda estava lá dentro, e não estava.
   *
   * `replace`, e não `assign`: o histórico não deve guardar, como página
   * anterior, uma tela de onde se acabou de sair — voltar levaria a ela e,
   * sem sessão, ao login de novo.
   */
  function sair(ctx) {
    const porta = REDE ? window.CGT_ROTAS.base() : null;
    ctx.fbAuth.signOut(ctx.auth).then(() => {
      if (porta) window.location.replace(porta);
      else window.location.reload();
    });
  }

  function botaoSair() {
    return '<button type="button" class="cgt-gate-btn" id="cgt-gate-sair">Sair e entrar com outra conta</button>';
  }

  // ── Orquestração ─────────────────────────────────────────────────────

  let resolverPronta;
  const pronta = new Promise(r => { resolverPronta = r; });

  // Clique em "Entrar" antes de o SDK carregar. O botão do hero existe desde
  // o primeiro quadro e o Firebase leva um segundo; sem isto, quem clica
  // depressa clica no vazio e conclui que o botão não funciona.
  let pedidoDeLogin = false;

  /**
   * Porta de entrada em `/`: há login a fazer, mas não há vínculo a resolver.
   *
   * Aqui era um `return` seco. Sem rede na URL o gate desistia — e junto com
   * ele desistia o botão "Entrar", porque `CGT_GATE.entrar` nunca chegava a ser
   * trocada pela função de verdade: o clique caía no vazio. Quem chegasse na
   * raiz do domínio só podia adivinhar o endereço da própria rede.
   *
   * O que este caminho NÃO faz é decidir para onde a pessoa vai. Isso depende
   * de quais redes ela integra, e `firestore.rules` não deixa o navegador
   * perguntar: `membros` só é legível dentro de uma rede já nomeada. Quem
   * responde é a callable `minhasRedes`. O gate diz apenas que autenticou, e a
   * página de entrada resolve o destino — a mesma divisão de sempre, o gate
   * descobre quem é, a tela decide o que mostrar.
   */
  /**
   * Devolve quem bateu num endereço que não abre para a porta de entrada.
   *
   * Endereço errado não é beco. Quem digita `/gaia` e recebe "Rede não
   * encontrada" fica sem próximo passo — e o próximo passo existe: em `/` o
   * sistema pergunta ao servidor de que redes a pessoa é e a leva para a certa,
   * ou oferece a escolha, ou explica que ainda não há cadastro. Essa decisão
   * depende de quem está entrando, não do que foi digitado.
   *
   * Vale para os dois casos em que o endereço não abre: a rede não existe, e a
   * rede existe mas a pessoa não é dela. No segundo, quem é de OUTRA rede era
   * mandado embora quando bastava ir para o lugar certo.
   *
   * A trava de repique é obrigatória. Existe um caminho que fecharia o ciclo:
   * `minhasRedes` também devolve rede vinda do modelo legado
   * (`usuarios/{uid}.authz_redes_ca_cg`), e o gate daqui resolve vínculo só por
   * `redes/{rede}/membros/{uid}`. Uma pessoa nessa situação seria mandada para
   * `/`, de lá de volta para a rede, e de novo para `/` — para sempre. Com a
   * marca na aba, o segundo encontro mostra o aviso em vez de redirecionar.
   *
   * Devolve `true` se redirecionou — quem chama deve parar o que estava
   * fazendo.
   */
  function mandarParaPortaDeEntrada(motivo) {
    const CHAVE_REPIQUE = 'cgt-ja-voltou-de';
    try {
      if (sessionStorage.getItem(CHAVE_REPIQUE) === REDE) return false;
      sessionStorage.setItem(CHAVE_REPIQUE, REDE);
      // A porta de entrada explica o que houve com o endereço digitado; sem
      // isso a pessoa é teleportada e não entende por que saiu de onde estava.
      sessionStorage.setItem('cgt-endereco-recusado', JSON.stringify({
        slug: REDE, motivo: motivo,
      }));
    } catch (_) {
      // Navegação privada sem storage: melhor redirecionar sem o recado do que
      // travar a pessoa numa tela sem saída. O risco de repique some junto,
      // porque sem storage o `getItem` acima nunca casa — mas o caso que
      // repicaria (vínculo só legado) é raro o bastante para não valer prender
      // todo mundo por causa dele.
    }
    window.location.replace('/');
    return true;
  }

  async function iniciarSemRede() {
    // Chegou na porta de entrada: a viagem terminou, a trava pode sair. Sem
    // isto, quem voltasse a digitar o mesmo endereço errado na MESMA aba veria
    // o beco em vez de ser trazido para cá de novo.
    try { sessionStorage.removeItem('cgt-ja-voltou-de'); } catch (_) {}

    let ctx;
    try {
      ctx = await sdk();
    } catch (e) {
      console.warn('[CGT] SDK indisponível:', e);
      resolverPronta(null);
      fechar();
      return;
    }

    // O link por e-mail volta para a MESMA página — e em `/` ela é esta.
    await concluirLink(ctx);

    window.CGT_GATE.entrar = () => abrirLogin(ctx);
    window.CGT_GATE.sair = () => sair(ctx);

    ctx.fbAuth.onAuthStateChanged(ctx.auth, (user) => {
      resolverPronta(null);
      if (!user) {
        if (!MANUAL || pedidoDeLogin) abrirLogin(ctx);
        return;
      }
      fechar();
      document.dispatchEvent(new CustomEvent('cgt-autenticado', {
        detail: { email: user.email, nome: user.displayName || user.email },
      }));
    });
  }

  async function iniciar() {
    if (!REDE) {
      await iniciarSemRede();
      return;
    }

    if (!MANUAL) carregando('Verificando acesso…');

    let ctx;
    try {
      ctx = await sdk();
    } catch (e) {
      console.warn('[CGT] SDK indisponível:', e);
      resolverPronta(null);
      fechar();
      return;
    }

    await concluirLink(ctx);

    // Antes de qualquer login: se a rede nao existe, nao ha o que autenticar.
    // Em vez do beco, a porta de entrada — la' o destino sai do cadastro de
    // quem esta' entrando, e nao do que foi digitado.
    if (!(await redeExiste(ctx))) {
      if (mandarParaPortaDeEntrada('inexistente')) return;
      // So' chega aqui se a pessoa ja' voltou de `/` uma vez nesta aba.
      aviso(
        'Rede não encontrada',
        'O endereço <code>/' + esc(REDE) + '</code> não corresponde a nenhuma '
        + 'rede cadastrada. Confira o endereço ou fale com quem administra a plataforma.'
      );
      resolverPronta(null);
      return;
    }

    // A página em modo manual precisa de um jeito de pedir a caixa de login,
    // e ele só existe depois do `ctx` — antes disso não há com o que entrar.
    window.CGT_GATE.entrar = () => abrirLogin(ctx);

    ctx.fbAuth.onAuthStateChanged(ctx.auth, async (user) => {
      if (!user) {
        if (!MANUAL || pedidoDeLogin) abrirLogin(ctx);
        resolverPronta(null);
        return;
      }

      if (!MANUAL || document.getElementById('cgt-gate')) carregando('Carregando seu vínculo…');
      const sessao = await resolverVinculo(ctx, user);

      if (!sessao.papel) {
        // A rede existe, a pessoa nao e' dela — mas pode ser de OUTRA. Quem
        // decide isso e' `minhasRedes`, na porta de entrada: quem tem uma rede
        // vai para ela, quem tem duas escolhe, e quem nao tem nenhuma recebe la'
        // o aviso certo, com o que fazer. Barrar aqui mandava embora gente que
        // so' tinha errado o endereco.
        if (mandarParaPortaDeEntrada('sem-vinculo')) return;

        aviso('Sem vínculo com esta rede',
          'A conta <strong>' + esc(sessao.email) + '</strong> entrou, mas não está '
          + 'cadastrada na rede <strong>' + esc(REDE) + '</strong>. '
          + 'Quem cadastra é o Comitê Administrativo da rede.',
          botaoSair());
        const b = document.getElementById('cgt-gate-sair');
        if (b) b.addEventListener('click', () => sair(ctx));
        resolverPronta(null);
        return;
      }

      // Contrato vencido: a regra ja nega tudo, e sem este aviso a pessoa
      // veria doze telas vazias sem entender o motivo — e abriria chamado
      // dizendo que o sistema perdeu os dados dela. Os dados estao inteiros;
      // o que parou foi o acesso.
      if (contratoVencido(sessao.contrato_fim)) {
        aviso('Acesso suspenso',
          'O contrato desta rede venceu e o acesso está suspenso. '
          + '<strong>Nada foi apagado</strong>: os dados da rede continuam '
          + 'inteiros e voltam exatamente como estavam assim que o contrato '
          + 'for renovado — sem restaurar nada e sem recadastrar ninguém.'
          // Contrato e' assunto comercial, nao suporte: quem responde por
          // renovacao nao e' a mesma fila que responde por uso do sistema.
          + '<br><br>Para renovar, fale com '
          + '<a href="mailto:contato@qaleph.com">contato@qaleph.com</a>.',
          botaoSair());
        const bs = document.getElementById('cgt-gate-sair');
        if (bs) bs.addEventListener('click', () => sair(ctx));
        resolverPronta(null);
        return;
      }

      if (!sessao.ativo) {
        aviso('Vínculo desativado',
          'O seu vínculo com a rede <strong>' + esc(REDE) + '</strong> está desativado. '
          + 'Se isso não deveria ter acontecido, procure o Comitê Administrativo.',
          botaoSair());
        const b = document.getElementById('cgt-gate-sair');
        if (b) b.addEventListener('click', () => sair(ctx));
        resolverPronta(null);
        return;
      }

      window.CGT_GATE.sessao = sessao;
      window.CGT_GATE.sair = () => sair(ctx);
      fechar();
      resolverPronta(sessao);
      document.dispatchEvent(new CustomEvent('cgt-sessao', { detail: sessao }));
    });
  }

  /**
   * O contrato venceu? A conta e' a mesma da regra: vale o dia inteiro do
   * vencimento, e a suspensao comeca um dia depois.
   */
  function contratoVencido(fim) {
    if (!fim) return false;               // sem data, nao expira
    const data = fim.toDate ? fim.toDate() : new Date(fim);
    if (isNaN(data)) return false;
    return Date.now() > data.getTime() + 86400000;
  }

  // `entrar` nasce como recado: quem clicar antes do SDK fica anotado, e o
  // `iniciar` troca esta função pela de verdade assim que tem com o que abrir.
  window.CGT_GATE = {
    pronta, sessao: null, sair: null, REDE,
    entrar: () => { pedidoDeLogin = true; },
    // A porta de entrada em `/` tem recados próprios — quem entrou mas não tem
    // cadastro, quem tem mais de uma rede. Eles saem na MESMA caixa do resto do
    // gate: uma segunda linguagem visual só para aquela página seria uma
    // terceira coisa a manter, e a pessoa que vê "Sem vínculo" em `/` e em
    // `/gaia/` deve ver a mesma tela.
    aviso, carregando, fechar, botaoSair, pintar, esc,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
