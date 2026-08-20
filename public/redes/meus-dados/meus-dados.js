/* ============================================================
 * meus-dados.js — a área do beneficiário.
 *
 * O bolsista existe no sistema como REGISTRO, não como usuário: ele não tem
 * vínculo em `membros`, não aparece em `usuarios` e não coordena nada. A única
 * identidade que carrega é o e-mail em que foi cadastrado — pelo coordenador,
 * ao fazer o pedido que o cita.
 *
 * Por isso o portão daqui é outro. `gate.js` procura vínculo em `membros` e
 * recusa quem não tem; aqui a entrada é o link mágico no e-mail, e o que
 * autoriza é a própria regra do Firestore, comparando o e-mail do token com o
 * do documento. Nenhuma lista de permissão no cliente: se ele lê, é dele.
 *
 * O que ele faz:
 *   - completa a própria ficha. Os campos sensíveis — raça/cor, deficiência,
 *     situação socioeconômica — passam a ser declarados por quem é titular
 *     deles, e não por um terceiro que os digitou de ouvido;
 *   - acompanha os pedidos que o citam. Só acompanha: pedir é do coordenador,
 *     e aprovar é do Comitê Administrativo.
 * ============================================================ */
(() => {
    'use strict';

    const { esc, REDE, fmtMoeda, fmtData } = window.CGT;
    const CHAVE_EMAIL = 'cgt-email-link';

    const estado = { email: null, ficha: null, pedidos: [], sdk: null };

    const conteudo = () => document.getElementById('md-conteudo');

    function pintar(html) { conteudo().innerHTML = html; }

    /* ---------- SDK ---------- */

    async function sdk() {
        if (estado.sdk) return estado.sdk;
        const [{ auth, db }, fbAuth, fbStore] = await Promise.all([
            import('/assets/js/firebase-config.js'),
            import('https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js'),
            import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js'),
        ]);
        estado.sdk = { auth, db, fbAuth, fbStore };
        return estado.sdk;
    }

    /* ---------- Entrada ---------- */

    /**
     * A entrada explica a sessão que ACABOU, quando foi o relógio que a
     * fechou — mesma decisão do `gate.js`, e pelo mesmo motivo: sem a linha,
     * quem volta de uma hora parada encontra o pedido de e-mail de novo e
     * conclui que o link de acesso não valeu.
     *
     * Neutro, não vermelho: `md-erro` é do que deu errado (link vencido, link
     * já usado), e expirar por inatividade é o sistema cumprindo o combinado.
     */
    function telaDeEntrada(erro) {
        const ocioso = window.CGT_INATIVIDADE ? window.CGT_INATIVIDADE.recado() : '';
        pintar(''
            + '<div class="md-entrada">'
              + '<i class="fi fi-rr-user cgt-gate-icone" aria-hidden="true"></i>'
              + '<h2>Seus dados nesta rede</h2>'
              + '<p>Informe o e-mail em que você foi cadastrado. Enviamos um link '
                + 'de acesso — não há senha para lembrar.</p>'
              + (ocioso ? '<div class="cgt-gate-recado">' + esc(ocioso) + '</div>' : '')
              + (erro ? '<p class="md-erro" role="alert">' + esc(erro) + '</p>' : '')
              + '<form class="cgt-gate-form" id="md-form">'
                + '<input type="email" id="md-email" required autocomplete="email"'
                  + ' placeholder="seu@email.br" aria-label="Seu e-mail">'
                + '<button type="submit" class="cgt-gate-btn cgt-gate-btn-primario">'
                  + 'Receber o link</button>'
              + '</form>'
              + '<p class="cgt-gate-nota">Se o e-mail não estiver cadastrado, o '
                + 'link chega e não abre nada — quem cadastra é quem faz o pedido.</p>'
            + '</div>');

        document.getElementById('md-form').addEventListener('submit', async (ev) => {
            ev.preventDefault();
            const email = document.getElementById('md-email').value.trim().toLowerCase();
            if (!email) return;
            try {
                const ctx = await sdk();
                await ctx.fbAuth.sendSignInLinkToEmail(ctx.auth, email, {
                    url: window.location.href, handleCodeInApp: true,
                });
                try { localStorage.setItem(CHAVE_EMAIL, email); } catch (_) {}
                pintar(''
                    + '<div class="md-entrada">'
                      + '<i class="fi fi-rr-envelope cgt-gate-icone" aria-hidden="true"></i>'
                      + '<h2>Link enviado</h2>'
                      + '<p>Enviamos um link de acesso para <strong>' + esc(email)
                        + '</strong>. Abra a mensagem <strong>neste mesmo '
                        + 'dispositivo</strong> e clique no link.</p>'
                      + '<p class="cgt-gate-nota">Não chegou? Confira a caixa de spam.</p>'
                    + '</div>');
            } catch (e) {
                telaDeEntrada('Não foi possível enviar: '
                    + ((e && (e.code || e.message)) || e));
            }
        });
    }

    /** Volta do link mágico, se for o caso. Devolve o e-mail ou null. */
    async function concluirLink(ctx) {
        const { isSignInWithEmailLink, signInWithEmailLink } = ctx.fbAuth;
        if (!isSignInWithEmailLink(ctx.auth, window.location.href)) return null;
        let email = null;
        try { email = localStorage.getItem(CHAVE_EMAIL); } catch (_) {}
        // Abriu noutro dispositivo: o e-mail não está guardado aqui, e pedi-lo
        // de volta é o que o Firebase espera — sem ele o link não se completa.
        if (!email) email = window.prompt('Confirme o e-mail que recebeu o link:');
        if (!email) return null;
        await signInWithEmailLink(ctx.auth, email.trim().toLowerCase(),
            window.location.href);
        try { localStorage.removeItem(CHAVE_EMAIL); } catch (_) {}
        return email.trim().toLowerCase();
    }

    /* ---------- Carga ---------- */

    /**
     * A ficha da pessoa, procurada pelo e-mail.
     *
     * A consulta leva `where('email','==',...)` porque a regra não filtra: sem
     * o filtro compatível ela negaria a leitura inteira em vez de devolver só
     * o documento dele.
     */
    async function carregarFicha(ctx, email) {
        const { collection, query, where, getDocs } = ctx.fbStore;
        const q = query(collection(ctx.db, 'redes', REDE, 'beneficiarios'),
            where('email', '==', email));
        const snap = await getDocs(q);
        if (snap.empty) return null;
        const d = snap.docs[0];
        return Object.assign({ id: d.id }, d.data());
    }

    async function carregarPedidos(ctx, email) {
        const { collection, query, where, getDocs } = ctx.fbStore;
        try {
            const q = query(collection(ctx.db, 'redes', REDE, 'pedidos'),
                where('beneficiario_email', '==', email));
            const snap = await getDocs(q);
            return snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
        } catch (e) {
            console.warn('[CGT] pedidos não carregados:', e && e.code ? e.code : e);
            return [];
        }
    }

    /* ---------- Render ---------- */

    const ROTULO_STATUS = {
        rascunho: 'Rascunho', enviado: 'Enviado', em_analise: 'Em análise',
        devolvido: 'Devolvido para correção', aprovado: 'Aprovado',
        rejeitado: 'Rejeitado', prest_pendente: 'Prestação de contas pendente',
        prest_em_analise: 'Prestação em análise',
        prest_pendencia: 'Prestação com pendência',
        prest_aprovada: 'Concluído',
    };

    function pedidosHTML() {
        if (!estado.pedidos.length) {
            return '<div class="cgt-vazio"><i class="fi fi-rr-receipt" aria-hidden="true"></i>'
                 + '<strong>Nenhum pedido em seu nome ainda.</strong>'
                 + '<span>Quem faz o pedido é quem coordena o seu tema ou projeto.</span>'
                 + '</div>';
        }
        const linhas = estado.pedidos.map(p => ''
            + '<tr>'
              + '<td>' + esc(p.descricao || p.id) + '</td>'
              + '<td class="tb-num">' + esc(fmtMoeda(p.valor)) + '</td>'
              + '<td>' + esc(p.ano || '—') + '</td>'
              + '<td><span class="tb-badge tb-' + esc(String(p.status || '')
                  .replace(/[^a-z_]/g, '')) + '">'
                + esc(ROTULO_STATUS[p.status] || p.status || '—') + '</span></td>'
            + '</tr>').join('');
        return '<div class="tb-wrap"><table class="tb-tabela">'
             + '<thead><tr><th>Pedido</th><th class="tb-num">Valor</th>'
               + '<th>Ano</th><th>Situação</th></tr></thead>'
             + '<tbody>' + linhas + '</tbody></table></div>'
             + '<p class="md-nota">Você acompanha aqui. Pedir é de quem coordena '
               + 'o seu tema ou projeto; aprovar é do Comitê Administrativo.</p>';
    }

    /**
     * Os campos que o próprio titular declara.
     *
     * Nome, e-mail, IES e vínculo NÃO entram: vieram do pedido, e são o que
     * liga a ficha a quem a criou. O resto é dele — e os sensíveis (raça/cor,
     * deficiência, situação socioeconômica) são justamente os que a LGPD
     * prefere ver declarados pelo titular, e não digitados de ouvido por um
     * terceiro.
     */
    const NAO_EDITAVEIS = new Set([
        'nome', 'email', 'ies', 'vinculo', 'ordem', 'cadastro_completo',
        'origem', 'criado_em', 'criado_por_pedido', 'tema', 'projeto_id',
    ]);

    function renderFicha() {
        const f = estado.ficha;
        const host = document.getElementById('md-ficha-form');
        if (!host || !window.CGT_FORM || !window.CGT_CAMPOS_DE) return;
        const catalogo = window.CGT_CAMPOS_DE('beneficiarios');
        if (!catalogo) return;

        window.CGT_FORM.render(host, {
            colecao: 'beneficiarios',
            id: f.id,
            titulo: f.cadastro_completo ? 'Revisar meus dados' : 'Completar meus dados',
            ajuda: 'Só você vê e edita esta ficha. Os campos de diversidade são '
                 + 'opcionais e existem porque o programa mede inclusão — '
                 + 'preencha só o que quiser declarar.',
            aberto: !f.cadastro_completo,
            campos: catalogo.campos.filter(c => !NAO_EDITAVEIS.has(c.nome)),
            valores: f,
            fixos: { cadastro_completo: true },
            aoSalvar: iniciar,
        });
    }

    function render() {
        const f = estado.ficha;
        pintar(''
            + '<section class="tl-secao tl-card">'
              + '<div class="tb-cab"><div class="tb-cab-tit">'
                + '<h3>' + esc(f.nome || 'Sua ficha') + '</h3>'
                + '<span class="tb-contagem">' + esc(f.email) + '</span>'
              + '</div></div>'
              + (f.cadastro_completo
                  ? ''
                  : '<div class="cgt-aviso"><i class="fi fi-rr-info" aria-hidden="true"></i> <span>'
                    + 'Sua ficha está incompleta. O que falta é usado nos '
                    + 'relatórios que a Rede presta à CAPES.</span></div>')
              + '<dl class="md-ficha">'
                + ['ies', 'vinculo', 'ppg'].map(k => f[k]
                    ? '<div><dt>' + esc(window.CGT_TABELA
                        ? window.CGT_TABELA.rotulo(k) : k) + '</dt>'
                      + '<dd>' + esc(f[k]) + '</dd></div>'
                    : '').join('')
              + '</dl>'
              + '<div id="md-ficha-form"></div>'
            + '</section>'
            + '<section class="tl-secao tl-card">'
              + '<div class="tb-cab"><div class="tb-cab-tit">'
                + '<h3>Pedidos em meu nome</h3>'
                + '<span class="tb-contagem">' + estado.pedidos.length + '</span>'
              + '</div></div>'
              + pedidosHTML()
            + '</section>');
        renderFicha();
    }

    /* ---------- Início ---------- */

    async function iniciar() {
        if (!REDE) {
            pintar('<div class="cgt-vazio"><i class="fi fi-rr-interrogation" aria-hidden="true"></i>'
                 + '<strong>Endereço sem rede.</strong>'
                 + '<span>Use o link que você recebeu por e-mail.</span></div>');
            return;
        }
        const el = document.getElementById('md-rede');
        if (el) el.textContent = REDE;

        let ctx;
        try { ctx = await sdk(); } catch (_) {
            pintar('<div class="cgt-vazio"><i class="fi fi-rr-cross-circle" aria-hidden="true"></i>'
                 + '<strong>Não foi possível carregar o sistema.</strong></div>');
            return;
        }

        try { await concluirLink(ctx); } catch (e) {
            telaDeEntrada('O link não pôde ser usado: '
                + ((e && (e.code || e.message)) || e));
            return;
        }

        const user = ctx.auth.currentUser
            || await new Promise(r => ctx.fbAuth.onAuthStateChanged(ctx.auth, r));
        if (!user || !user.email) { telaDeEntrada(); return; }

        estado.email = user.email.toLowerCase();
        const ficha = await carregarFicha(ctx, estado.email).catch(() => null);

        if (!ficha) {
            // Entrou, mas não há ficha com este e-mail. Não é erro do sistema
            // nem culpa dela: ninguém a cadastrou ainda, e quem cadastra é quem
            // faz o pedido. Dizer isso evita o chamado de "meus dados sumiram".
            pintar('<div class="cgt-vazio"><i class="fi fi-rr-user" aria-hidden="true"></i>'
                 + '<strong>Nenhum cadastro com ' + esc(estado.email) + '.</strong>'
                 + '<span>Sua ficha é criada quando quem coordena o seu tema ou '
                 + 'projeto faz um pedido em seu nome. Se já foi feito, confirme '
                 + 'com essa pessoa qual e-mail foi informado.</span></div>');
            return;
        }

        estado.ficha = ficha;
        estado.pedidos = await carregarPedidos(ctx, estado.email);
        render();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
