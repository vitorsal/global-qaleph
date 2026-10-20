/**
 * inatividade.js — a sessão que se fecha sozinha depois de uma hora parada.
 *
 * O Firebase Auth mantém a pessoa conectada por tempo indeterminado: a
 * credencial mora no IndexedDB do navegador e o token se renova sozinho a cada
 * hora, sem ninguém tocar em nada. Quem entrou uma vez continua entrado até
 * clicar em "Sair" — inclusive no computador do laboratório, na sala da
 * secretaria, na máquina emprestada. Este arquivo fecha isso.
 *
 * O QUE ISTO É, E O QUE NÃO É
 *
 * É um controle de ESTAÇÃO DE TRABALHO desacompanhada, e o risco que ele cobre
 * é o real: a tela que fica aberta em Pedidos, com nome, e-mail e valor de
 * bolsa de terceiros, enquanto quem abriu foi almoçar. Contra isso funciona.
 *
 * NÃO é fronteira de segurança, e não deve ser vendido como uma. Roda no
 * navegador, e `firestore.rules` não sabe o que é ociosidade — quem tiver o
 * aparelho na mão e o console aberto pode manter o token vivo. A regra decide
 * o que se lê; isto decide por quanto tempo a tela fica de pé.
 *
 * COMO A CONTA É FEITA
 *
 * Por relógio de parede, e não por temporizador acumulado. Um `setInterval`
 * que somasse os próprios tiques erraria justamente no caso que mais importa:
 * a máquina suspensa. Tampa fechada por três horas congela o temporizador, e a
 * sessão voltaria viva. Aqui só existe um carimbo de "visto por último" e uma
 * subtração contra `Date.now()`.
 *
 * O carimbo mora no `localStorage`, e não em memória, porque o sistema é
 * multipágina: cada módulo é um HTML próprio, e uma variável de módulo morre a
 * cada clique da barra lateral. Pelo mesmo caminho ele vale entre ABAS — quem
 * trabalha com Pedidos numa e Orçamento noutra está usando o sistema nas duas,
 * e a aba de trás não pode expirar sozinha.
 *
 * O carimbo é APAGADO quando não há sessão. É isso que separa dois casos que
 * de outro modo se confundiriam: o navegador fechado por três horas com a
 * sessão viva (o carimbo antigo continua lá, e a pessoa é desconectada ao
 * voltar — três horas sem uso são três horas sem uso), e a pessoa que acabou
 * de entrar (não havia sessão, logo não havia carimbo, e ela começa do zero em
 * vez de ser expulsa no primeiro segundo por causa do carimbo de quem usou a
 * máquina antes).
 *
 * ONDE ELE RODA
 *
 * Em toda página com sessão: as 18 telas da rede, a porta de entrada, a área
 * do beneficiário e o console da plataforma. Não depende do `gate.js` — fala
 * direto com o SDK do Firebase — porque as três últimas têm portão próprio, e
 * a mais privilegiada de todas é justamente o console.
 */
(() => {
    'use strict';

    /**
     * Uma hora sem uso. É o número pedido, e fica sozinho aqui para ser
     * mudado num lugar só.
     *
     * `AVISO_MS` é o que se dá de antecedência, e não é cortesia: o formulário
     * de pedido é longo e só grava rascunho quando alguém manda gravar. Sair
     * de repente no meio dele apaga trabalho que não estava em lugar nenhum.
     * Dois minutos é o bastante para salvar ou para clicar em "continuar", e
     * curto o bastante para não virar mais uma caixa que se aprende a ignorar.
     */
    const LIMITE_MS = 60 * 60 * 1000;
    const AVISO_MS = 2 * 60 * 1000;

    /**
     * De quanto em quanto se confere, e de quanto em quanto se grava.
     *
     * São dois números diferentes de propósito. A conferência é barata (uma
     * leitura e uma subtração) e precisa ser miúda o bastante para o aviso
     * aparecer com os dois minutos inteiros. A gravação encosta no disco, e o
     * `pointermove` dispara às centenas por segundo — sem a folga dos vinte
     * segundos, mexer o mouse escreveria no `localStorage` o tempo todo.
     *
     * Vinte segundos de imprecisão num limite de uma hora é 0,5%.
     */
    const BATIDA_MS = 15 * 1000;
    const GRAVA_MS = 20 * 1000;

    /**
     * Por quanto tempo a tela de login ainda explica o que houve.
     *
     * Sem prazo, o recado ficaria colado na caixa de login para sempre — e
     * alguém que entrasse no dia seguinte leria "sua sessão foi encerrada por
     * inatividade" como se tivesse acabado de acontecer.
     */
    const RECADO_MS = 10 * 60 * 1000;

    const CHAVE_VISTO = 'cgt-visto-em';
    const CHAVE_FIM = 'cgt-sessao-expirada';

    /* ---------- Armazenamento ----------
     * Navegação privada com storage desligado não pode derrubar a página. Sem
     * `localStorage` não há vigília — e é o lado certo do erro: uma sessão que
     * dura demais é um problema; uma tela que quebra ao abrir são vinte. */
    function ler(chave) {
        try { return localStorage.getItem(chave); } catch (_) { return null; }
    }
    function gravar(chave, valor) {
        try { localStorage.setItem(chave, valor); } catch (_) { /* segue sem persistir */ }
    }
    function apagar(chave) {
        try { localStorage.removeItem(chave); } catch (_) { /* idem */ }
    }

    function visto() {
        return Number(ler(CHAVE_VISTO)) || 0;
    }

    /* ---------- Estado ---------- */
    let ctx = null;              // SDK do Firebase, quando carregar
    let temSessao = false;
    let ultimaGravacao = 0;
    let relogio = null;          // o tique de 1 s do aviso
    let encerrando = false;      // a saída acontece uma vez só

    /**
     * Carimba a hora, num lugar só.
     *
     * Os três caminhos que carimbam — entrar, achar o carimbo faltando, e o
     * uso registrado — passam por aqui, e é isso que mantém `ultimaGravacao`
     * de acordo com o disco. Escrito solto em cada um deles, a folga de vinte
     * segundos passava a contar do último uso REGISTRADO e não da última
     * escrita: quem entrava e mexia o mouse um segundo depois gravava duas
     * vezes seguidas, que é exatamente o que a folga existe para evitar.
     */
    function carimbar(t) {
        ultimaGravacao = t;
        gravar(CHAVE_VISTO, String(t));
    }

    /* ---------- Registro de uso ---------- */

    /**
     * O que conta como uso: entrada humana, de qualquer natureza.
     *
     * `pointermove` cobre mouse, dedo e caneta numa listagem só. `scroll` e
     * `wheel` entram porque ler uma tabela longa é usar o sistema sem clicar
     * em nada. `focus` e a volta da aba visível entram porque voltar para a
     * janela é um ato — mas ver a conferência abaixo: a volta primeiro
     * CONFERE se o prazo já venceu e só depois conta como uso, senão bastaria
     * voltar à aba depois de duas horas para ressuscitar a sessão.
     *
     * O que NÃO conta: o próprio sistema. Requisição respondida, aba que
     * termina de carregar, notificação que chega — nada disso é sinal de que
     * há alguém na frente da tela, que é a única pergunta aqui.
     */
    const EVENTOS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'];

    function registrar(agora) {
        if (!temSessao || encerrando) return;
        const t = agora || Date.now();
        // Com o aviso na tela, qualquer sinal vale na hora: esperar a folga de
        // vinte segundos deixaria a caixa aberta contando para trás depois de
        // a pessoa já ter voltado, o que ensina que ela não responde.
        //
        // A subtração vem ANTES da consulta ao DOM, e não é estilo: isto roda
        // a cada `pointermove`, e nos vinte segundos de folga — que é onde a
        // função passa quase toda a vida dela — o curto-circuito devolve sem
        // encostar na árvore.
        if (t - ultimaGravacao < GRAVA_MS && !avisoVisivel()) return;
        carimbar(t);
        esconderAviso();
    }

    /* ---------- O aviso ---------- */

    function avisoVisivel() {
        return !!document.getElementById('cgt-ocioso');
    }

    function mm_ss(ms) {
        const s = Math.max(0, Math.ceil(ms / 1000));
        return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    }

    function mostrarAviso(faltam) {
        let el = document.getElementById('cgt-ocioso');
        if (el) {
            const n = document.getElementById('cgt-ocioso-conta');
            if (n) n.textContent = mm_ss(faltam);
            return;
        }
        el = document.createElement('div');
        el.id = 'cgt-ocioso';
        el.setAttribute('role', 'alertdialog');
        el.setAttribute('aria-modal', 'true');
        el.setAttribute('aria-labelledby', 'cgt-ocioso-tit');
        el.setAttribute('aria-describedby', 'cgt-ocioso-txt');
        el.innerHTML = ''
            + '<div class="cgt-ocioso-caixa">'
              + '<i class="fi fi-rr-clock cgt-gate-icone" aria-hidden="true"></i>'
              + '<h2 id="cgt-ocioso-tit">Ainda está aí?</h2>'
              // O número conta para trás e fica FORA do que o leitor de tela
              // acompanha: uma região viva relendo "01:59, 01:58, 01:57" faria
              // a caixa falar sem parar. A frase abaixo dele já diz o que
              // importa, e é dita uma vez.
              + '<div class="cgt-ocioso-conta" id="cgt-ocioso-conta" aria-hidden="true">'
                + mm_ss(faltam) + '</div>'
              + '<p id="cgt-ocioso-txt">Sua sessão vai ser encerrada em instantes por falta de '
                + 'uso, e <strong>o que estiver preenchido e não salvo se perde</strong>. '
                + 'Continue para seguir de onde parou.</p>'
              + '<button type="button" class="cgt-gate-btn cgt-gate-btn-primario" '
                + 'id="cgt-ocioso-fico">Continuar conectado</button>'
              + '<button type="button" class="cgt-gate-btn" id="cgt-ocioso-saio">Sair agora</button>'
            + '</div>';
        document.body.appendChild(el);

        const fico = document.getElementById('cgt-ocioso-fico');
        if (fico) {
            fico.addEventListener('click', () => registrar());
            // O foco vai para o botão: sem isso, quem navega por teclado
            // recebe uma caixa modal e continua com o cursor na tela de trás.
            try { fico.focus(); } catch (_) { /* navegador antigo */ }
        }
        const saio = document.getElementById('cgt-ocioso-saio');
        if (saio) saio.addEventListener('click', () => encerrar('pedido'));

        // Um tique próprio, de um segundo, só enquanto a caixa existe: a
        // batida de quinze segundos faria o número saltar de quinze em quinze.
        if (!relogio) relogio = setInterval(conferir, 1000);
    }

    function esconderAviso() {
        const el = document.getElementById('cgt-ocioso');
        if (el) el.remove();
        if (relogio) { clearInterval(relogio); relogio = null; }
    }

    /* ---------- Encerramento ---------- */

    /**
     * Sai da sessão e sai da tela — nessa ordem, e as duas coisas.
     *
     * Só encerrar a sessão deixaria a página no ar com o que já estava pintado
     * nela: a lista de beneficiários, o pedido aberto, o nome e o valor. É
     * exatamente o que a hora parada devia ter tirado da vista, e é o que
     * qualquer um que passasse pela mesa continuaria lendo.
     *
     * Para onde se vai depende de quem cuida da porta desta página. Nas telas
     * da rede, o `gate.js` está lá e o destino é a porta da rede — o mesmo que
     * o botão "Sair" já faz. Na área do beneficiário e no console da
     * plataforma, que têm portão próprio, recarregar é o certo: cada um deles
     * tem a sua tela de deslogado, e mandá-los para a porta da rede levaria a
     * pessoa a um login que não é o dela.
     */
    async function encerrar(motivo) {
        if (encerrando) return;
        encerrando = true;
        esconderAviso();

        // A marca é o que a tela de login lê para explicar o que houve. O
        // carimbo de uso morre junto: sem sessão não há relógio correndo, e é
        // o que faz a próxima entrada começar do zero em vez de herdar a hora
        // parada de quem estava antes.
        if (motivo !== 'pedido') gravar(CHAVE_FIM, String(Date.now()));
        apagar(CHAVE_VISTO);

        try {
            if (ctx) await ctx.fbAuth.signOut(ctx.auth);
        } catch (e) {
            // Sair da sessão é o que se pretendia; sair da tela não é
            // negociável. Mesma decisão de `expulsar` em plataforma.js.
            console.warn('[CGT] falha ao encerrar a sessão:', e && e.code ? e.code : e);
        }

        const rede = window.CGT_ROTAS && window.CGT_ROTAS.rede();
        // `replace` e não `assign`: o histórico não deve guardar, como página
        // anterior, uma tela de onde se acabou de sair.
        if (rede && window.CGT_GATE) window.location.replace(window.CGT_ROTAS.base());
        else window.location.reload();
    }

    /* ---------- A vigília ---------- */

    function conferir() {
        if (!temSessao || encerrando) return;
        const marca = visto();
        // Sem carimbo não há de que subtrair, e "zero" seria 1970 — ou seja,
        // ociosidade infinita e saída imediata. Carimba e espera a próxima.
        if (!marca) { carimbar(Date.now()); return; }

        const parado = Date.now() - marca;
        if (parado >= LIMITE_MS) { encerrar('ocioso'); return; }
        if (parado >= LIMITE_MS - AVISO_MS) mostrarAviso(LIMITE_MS - parado);
        else esconderAviso();
    }

    /**
     * A volta à aba CONFERE antes de contar como uso.
     *
     * Na ordem inversa — registrar e depois conferir — bastaria voltar à aba
     * depois de duas horas para a sessão renascer, que é precisamente o caso
     * que este arquivo existe para fechar.
     */
    function aoVoltar() {
        if (document.visibilityState === 'hidden') return;
        conferir();
        registrar();
    }

    function ligarEscuta() {
        EVENTOS.forEach(nome => {
            // `passive`: nenhum destes é cancelado aqui, e sem a marca o
            // navegador espera o ouvinte antes de rolar a página.
            document.addEventListener(nome, () => registrar(), { passive: true, capture: true });
        });
        document.addEventListener('visibilitychange', aoVoltar);
        window.addEventListener('focus', aoVoltar);
        // Volta do cache de páginas do navegador (o "voltar" do celular): a
        // página reaparece inteira, sem recarregar e sem disparar nada mais.
        window.addEventListener('pageshow', () => conferir());

        // Outra aba deu sinal de vida: esta apaga o aviso na hora, em vez de
        // esperar a próxima batida com uma contagem regressiva na tela de quem
        // está trabalhando ao lado.
        window.addEventListener('storage', ev => {
            if (!ev || ev.key !== CHAVE_VISTO) return;
            conferir();
        });

        setInterval(conferir, BATIDA_MS);
    }

    /* ---------- Firebase ---------- */

    async function sdk() {
        const [{ auth }, fbAuth] = await Promise.all([
            import('/assets/js/firebase-config.js'),
            import('https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js'),
        ]);
        return { auth, fbAuth };
    }

    async function iniciar() {
        try {
            ctx = await sdk();
        } catch (e) {
            console.warn('[CGT] vigília de inatividade sem SDK:', e);
            return;
        }
        ligarEscuta();

        // `onAuthStateChanged` só dispara depois de o Firebase resolver a
        // persistência, e dispara com o estado de VERDADE — não há um `null`
        // de passagem antes do usuário. É o que permite apagar o carimbo no
        // ramo de baixo sem apagá-lo em toda carga de página.
        ctx.fbAuth.onAuthStateChanged(ctx.auth, (user) => {
            temSessao = !!user;
            if (user) {
                // Entrou: o recado da sessão anterior cumpriu o papel dele.
                apagar(CHAVE_FIM);
                if (!visto()) carimbar(Date.now());
                // Pode ter voltado de um navegador fechado há três horas com o
                // carimbo antigo ainda de pé. Confere antes da primeira batida.
                conferir();
            } else {
                esconderAviso();
                apagar(CHAVE_VISTO);
            }
        });
    }

    /**
     * O que a tela de login diz sobre a sessão que acabou.
     *
     * Devolve texto vazio quando não há o que dizer. Quem consome é o
     * `gate.js` (as 18 telas da rede e a porta de entrada) e o
     * `meus-dados.js`. Sem isso, a pessoa volta de um café e encontra a caixa
     * de login sem explicação nenhuma — e o que ela conclui não é "fiquei
     * parada tempo demais", é "o sistema me derrubou".
     */
    function recado() {
        const t = Number(ler(CHAVE_FIM)) || 0;
        if (!t || Date.now() - t > RECADO_MS) return '';
        return 'Sua sessão foi encerrada automaticamente depois de 1 hora sem uso. '
             + 'Entre de novo para continuar.';
    }

    window.CGT_INATIVIDADE = {
        LIMITE_MS, AVISO_MS,
        recado,
        /** Marca uso à mão, para quem tiver um sinal que os eventos não pegam. */
        registrar: () => registrar(),
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
