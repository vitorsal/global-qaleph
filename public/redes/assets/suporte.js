/* ============================================================
 * suporte.js — o botão de suporte, no canto de toda tela.
 *
 * Quem usa o sistema encontra defeito e tem ideia; até aqui não havia onde
 * dizer. O que existia era o caminho de fora — achar o e-mail de alguém, e
 * descrever de memória em que tela estava —, e por esse caminho a maior parte
 * do que se percebe nunca chega.
 *
 * O chamado vai para `/chamados`, coleção de TOPO, e não para dentro de
 * `redes/{rede}/`. Chamado não é dado do cliente: é sobre o produto. De topo,
 * a plataforma lê tudo com uma consulta só — dentro da rede seria
 * `collectionGroup`, com índice próprio e uma regra a mais para dizer o que
 * uma linha já diz aqui.
 *
 * A escrita vai DIRETO ao Firestore, sem callable. O que uma callable
 * protegeria — a identidade de quem escreve — a regra já prende:
 * `request.resource.data.uid == request.auth.uid`. Ninguém abre chamado em
 * nome de outro.
 *
 * O QUE VAI JUNTO, e por quê: a tela pede duas coisas (o tipo e o texto) e
 * grava dez. As outras oito — quem, papel, rede, IES, URL, navegador, tamanho
 * da janela, hora — são o que faz um chamado ser triável, e são exatamente as
 * que ninguém lembra de escrever. A pessoa é avisada de que elas vão; o painel
 * diz isso antes do botão de enviar, e não depois.
 * ============================================================ */
(function () {
    'use strict';

    // `esc` próprio: este arquivo é carregado em dezoito telas, e uma delas —
    // a área do beneficiário — não é do sistema de gestão. Depender do `CGT`
    // de outro arquivo faria o botão sumir em silêncio onde ele não estivesse.
    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    const LIMITE = 2000;

    // Três, e não uma caixa de assunto livre. A escolha é o que separa "o
    // sistema está quebrado" de "seria bom se" na hora de quem atende olhar a
    // fila — e são três porque a quarta opção sempre vira o balaio onde todo
    // mundo joga o que não quis classificar.
    const TIPOS = [
        { valor: 'erro', label: 'Erro', icone: 'fi-rr-triangle-warning' },
        { valor: 'sugestao', label: 'Sugestão', icone: 'fi-rr-star' },
        { valor: 'duvida', label: 'Dúvida', icone: 'fi-rr-interrogation' },
    ];

    const estado = { sessao: null, aberto: false, enviando: false };

    /* ---------- Quem está falando ---------- */

    /**
     * A identidade, pela via mais barata que a tela oferecer.
     *
     * Nas dezessete telas do sistema de gestão o `gate.js` já resolveu o
     * vínculo: aproveitá-lo evita uma segunda leitura e traz o PAPEL, que é o
     * que torna o chamado triável ("o Comitê Gestor não consegue X" é outro
     * problema que "o beneficiário não consegue X").
     *
     * A área do beneficiário não tem gate — aquele portão procura vínculo em
     * `membros` e recusaria justamente quem ela atende. Lá sobra a conta, que
     * é o suficiente: a regra só exige que o `uid` seja o de quem escreve.
     */
    async function quemSou() {
        if (window.CGT_GATE && window.CGT_GATE.pronta) {
            const s = await window.CGT_GATE.pronta.catch(() => null);
            if (s && s.uid) return s;
        }
        try {
            const { auth } = await import('/assets/js/firebase-config.js');
            const u = auth && auth.currentUser;
            if (!u) return null;
            return { uid: u.uid, email: u.email, nome: u.displayName || u.email };
        } catch (_) {
            return null;
        }
    }

    /**
     * O botão só aparece para quem tem conta.
     *
     * Sem sessão a regra recusaria a escrita, e um botão que abre um formulário
     * para dizer "não deu" no fim é pior que botão nenhum. Na área do
     * beneficiário a entrada é por link de e-mail e acontece com a página já
     * aberta — por isso é assinatura, e não uma pergunta só: o botão aparece
     * quando a conta chega.
     */
    async function acompanharConta(mostrar) {
        const s = await quemSou();
        estado.sessao = s;
        mostrar(!!s);
        // Onde há gate, ele já é a assinatura: quem perde a sessão perde a
        // tela inteira, e não só este botão. Onde não há — a área do
        // beneficiário —, a conta vai e vem com a página aberta, nos dois
        // sentidos: entra pelo link do e-mail e sai pelo fim da sessão.
        if (window.CGT_GATE && window.CGT_GATE.pronta) return;
        try {
            const [{ auth }, fbAuth] = await Promise.all([
                import('/assets/js/firebase-config.js'),
                import('https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js'),
            ]);
            fbAuth.onAuthStateChanged(auth, async (u) => {
                if (!u) { estado.sessao = null; mostrar(false); return; }
                estado.sessao = await quemSou();
                mostrar(!!estado.sessao);
            });
        } catch (_) {
            // Sem SDK não há o que assinar; o botão fica escondido, que é o
            // estado honesto para quem não conseguiria enviar.
        }
    }

    /* ---------- O que a tela sabe sem perguntar ---------- */

    /**
     * O contexto do chamado.
     *
     * `pathname` e não `href`: a URL completa carrega a query string, e nela
     * podem viajar identificadores que não têm por que ficar guardados num
     * chamado. O caminho já diz a tela, que é o que quem atende precisa.
     */
    function contexto() {
        const s = estado.sessao || {};
        const ctx = {
            url: window.location.pathname,
            user_agent: String(navigator.userAgent || '').slice(0, 300),
            viewport: window.innerWidth + '×' + window.innerHeight,
        };
        if (s.rede || (window.CGT && window.CGT.REDE)) {
            ctx.rede = s.rede || window.CGT.REDE;
        }
        if (s.papel) ctx.papel = s.papel;
        if (s.ies_origem) ctx.ies = s.ies_origem;
        return ctx;
    }

    /* ---------- Marcação ---------- */

    function painelHTML() {
        return ''
            + '<div class="sp-cab">'
              + '<h2 id="sp-titulo">Suporte</h2>'
              + '<button type="button" class="sp-fechar" data-fechar'
                + ' aria-label="Fechar o suporte">'
                + '<i class="fi fi-rr-cross-small" aria-hidden="true"></i></button>'
            + '</div>'
            + '<form class="sp-form" novalidate>'
              // Rádio de verdade, e não botão com `aria-pressed`: é escolha
              // única, e o grupo de rádio é o que a seta do teclado percorre e
              // o leitor de tela anuncia como "1 de 3".
              + '<fieldset class="sp-tipos">'
                + '<legend>O que é</legend>'
                + TIPOS.map((t, i) => ''
                    + '<input type="radio" name="tipo" id="sp-t-' + t.valor + '"'
                      + ' value="' + t.valor + '"' + (i === 0 ? ' checked' : '') + '>'
                    + '<label for="sp-t-' + t.valor + '">'
                      + '<i class="fi ' + t.icone + '" aria-hidden="true"></i>'
                      + esc(t.label) + '</label>').join('')
              + '</fieldset>'
              + '<label class="sp-campo" for="sp-texto">Conte o que houve'
                + '<textarea id="sp-texto" name="texto" rows="5"'
                  + ' maxlength="' + LIMITE + '" required'
                  + ' placeholder="Ex.: em Configurações, o botão Cadastrar IES '
                  + 'abre o formulário vazio."></textarea>'
              + '</label>'
              // Antes do botão, e não depois. Quem manda um chamado tem direito
              // de saber o que vai junto ANTES de mandar — dito no fim, isso
              // deixa de ser aviso e vira nota de rodapé.
              + '<p class="sp-contexto">Vão junto: a tela em que você está, o seu '
                + 'nome e o seu papel na rede. Não escreva senha nem dado de '
                + 'terceiros.</p>'
              + '<div class="sp-acoes">'
                + '<button type="submit" class="sp-enviar">'
                  + '<i class="fi fi-rr-paper-plane" aria-hidden="true"></i>Enviar</button>'
                + '<span class="sp-status" role="status" aria-live="polite"></span>'
              + '</div>'
            + '</form>';
    }

    function reciboHTML(id) {
        const email = String((estado.sessao || {}).email || '').trim();
        return ''
            + '<div class="sp-cab">'
              + '<h2 id="sp-titulo">Recebido</h2>'
              + '<button type="button" class="sp-fechar" data-fechar'
                + ' aria-label="Fechar o suporte">'
                + '<i class="fi fi-rr-cross-small" aria-hidden="true"></i></button>'
            + '</div>'
            + '<div class="sp-recibo">'
              + '<i class="fi fi-rr-check-circle" aria-hidden="true"></i>'
              // O número é o que a pessoa tem para se referir ao chamado depois.
              // Sem ele, "abri um chamado semana passada" não localiza nada.
              + '<p>O chamado está na fila da plataforma.</p>'
              // E dizer que a resposta VOLTA. Este era um caminho de mão única:
              // o chamado saía daqui e quem o escreveu nunca mais ouvia falar
              // dele, nem quando era atendido. Quem relata duas vezes no vazio
              // para de relatar — e aí o botão de suporte vira enfeite. O
              // aviso sai do gatilho `onChamadoResolvido`.
              + '<p class="sp-volta">' + (email
                  ? 'Quando ele for atendido, o aviso chega em <strong>'
                    + esc(email) + '</strong>.'
                  // Sem endereço não há volta possível, e prometer o aviso do
                  // mesmo jeito seria deixar a pessoa esperando um e-mail que
                  // ninguém tem para onde mandar.
                  : 'Guarde o protocolo: é por ele que se pergunta em que pé '
                    + 'está o chamado.') + '</p>'
              + '<p class="sp-protocolo">Protocolo <code>' + esc(id) + '</code></p>'
              + '<button type="button" class="sp-outro" data-outro>Abrir outro</button>'
            + '</div>';
    }

    /* ---------- Envio ---------- */

    async function gravar(dados) {
        const [{ db }, fs] = await Promise.all([
            import('/assets/js/firebase-config.js'),
            import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js'),
        ]);
        const ref = await fs.addDoc(fs.collection(db, 'chamados'),
            Object.assign({}, dados, { criado_em: fs.serverTimestamp() }));
        return ref.id;
    }

    /* ---------- Montagem ---------- */

    function montar() {
        if (document.getElementById('sp-raiz')) return;

        const raiz = document.createElement('div');
        raiz.id = 'sp-raiz';
        raiz.className = 'sp-raiz';
        raiz.innerHTML = ''
            + '<div class="sp-painel" id="sp-painel" role="dialog"'
              + ' aria-labelledby="sp-titulo" hidden></div>'
            + '<button type="button" class="sp-botao" id="sp-botao" hidden'
              + ' aria-expanded="false" aria-controls="sp-painel">'
              + '<i class="fi fi-rr-comment" aria-hidden="true"></i>'
              + '<span>Suporte</span></button>';
        document.body.appendChild(raiz);

        const botao = raiz.querySelector('#sp-botao');
        const painel = raiz.querySelector('#sp-painel');

        function abrir(sim) {
            estado.aberto = sim;
            painel.hidden = !sim;
            botao.setAttribute('aria-expanded', sim ? 'true' : 'false');
            if (!sim) { botao.focus(); return; }
            // Monta na primeira abertura, e não no carregamento: o painel é
            // uma tela inteira de marcação que a maioria das visitas nunca vê.
            if (!painel.firstChild) painel.innerHTML = painelHTML();
            const campo = painel.querySelector('#sp-texto');
            if (campo) campo.focus();
        }

        botao.addEventListener('click', () => abrir(!estado.aberto));

        // Esc fecha e o texto FICA: o painel só some de vista, e reabrir
        // devolve o que estava escrito. Fechar apagando seria punir quem
        // apertou a tecla errada no meio de um relato de dez linhas.
        document.addEventListener('keydown', (ev) => {
            if (ev.key !== 'Escape' || !estado.aberto) return;
            abrir(false);
        });

        // Clicar fora NÃO fecha, pela mesma razão: o painel tem um campo de
        // texto longo, e um clique errado na página levaria embora o relato.

        painel.addEventListener('click', (ev) => {
            if (ev.target.closest('[data-fechar]')) { abrir(false); return; }
            if (ev.target.closest('[data-outro]')) {
                painel.innerHTML = painelHTML();
                const campo = painel.querySelector('#sp-texto');
                if (campo) campo.focus();
            }
        });

        painel.addEventListener('submit', async (ev) => {
            ev.preventDefault();
            if (estado.enviando) return;
            const form = ev.target;
            const status = painel.querySelector('.sp-status');
            const texto = String(form.texto.value || '').trim();

            if (!texto) {
                status.textContent = 'Escreva o que houve antes de enviar.';
                status.className = 'sp-status sp-erro';
                form.texto.focus();
                return;
            }
            if (!estado.sessao) {
                status.textContent = 'A sua sessão expirou. Recarregue a página.';
                status.className = 'sp-status sp-erro';
                return;
            }

            estado.enviando = true;
            const enviar = form.querySelector('button[type="submit"]');
            if (enviar) enviar.disabled = true;
            status.textContent = 'Enviando…';
            status.className = 'sp-status';

            try {
                const s = estado.sessao;
                const id = await gravar(Object.assign({
                    tipo: form.tipo.value,
                    texto: texto.slice(0, LIMITE),
                    // Nasce aberto, sempre. A situação é de quem atende, e
                    // deixá-la vir da tela seria deixar o chamado nascer
                    // resolvido — a regra também não aceita outra coisa.
                    situacao: 'aberto',
                    uid: s.uid,
                    email: s.email || '',
                    nome: s.nome || '',
                }, contexto()));
                painel.innerHTML = reciboHTML(id);
                const outro = painel.querySelector('[data-outro]');
                if (outro) outro.focus();
            } catch (e) {
                const codigo = (e && e.code) || '';
                console.warn('[suporte] falha ao enviar:', codigo || e);
                status.textContent = /permission-denied/.test(codigo)
                    ? 'A sua sessão não permite abrir chamado. Recarregue a página.'
                    : 'Não foi possível enviar. Tente de novo — se continuar, '
                      + 'avise pelo canal de sempre.';
                status.className = 'sp-status sp-erro';
            } finally {
                estado.enviando = false;
                const bt = painel.querySelector('button[type="submit"]');
                if (bt) bt.disabled = false;
            }
        });

        acompanharAviso(raiz);
        acompanharConta((tem) => { botao.hidden = !tem; });
    }

    /**
     * O botão sobe enquanto o aviso de armazenamento estiver na tela.
     *
     * Os dois moram no mesmo rodapé: a faixa é `position: fixed` em
     * `bottom: 16px`, e em tela estreita ela ocupa a largura toda — o botão
     * ficaria debaixo dela na primeira visita de cada pessoa, que é justamente
     * a visita em que ela mais precisaria dele.
     *
     * A faixa se remove sozinha no clique de "Entendi", num instante que este
     * arquivo não controla; daí o observador, que desliga assim que ela sai.
     */
    function acompanharAviso(raiz) {
        const aviso = document.getElementById('cgt-aviso-cookies');
        if (!aviso || !window.MutationObserver) return;
        const medir = () => raiz.style.setProperty(
            '--sp-piso', (aviso.offsetHeight + 12) + 'px');
        medir();
        window.addEventListener('resize', medir);
        const obs = new MutationObserver(() => {
            if (document.body.contains(aviso)) return;
            raiz.style.setProperty('--sp-piso', '0px');
            window.removeEventListener('resize', medir);
            obs.disconnect();
        });
        obs.observe(document.body, { childList: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', montar);
    } else {
        montar();
    }
})();
