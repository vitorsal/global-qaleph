
(function () {
    'use strict';

    const t = window.CGT_T || function (s) { return s; };

    const esc = (s) => window.CGT.esc(s);

    const LIMITE = 2000;

    const TIPOS = [
        { valor: 'erro', label: t('Erro'), icone: 'fi-rr-triangle-warning' },
        { valor: 'sugestao', label: t('Sugestão'), icone: 'fi-rr-star' },
        { valor: 'duvida', label: t('Dúvida'), icone: 'fi-rr-interrogation' },
    ];

    const estado = { sessao: null, aberto: false, enviando: false };

    async function quemSou() {
        if (window.CGT_GATE && window.CGT_GATE.pronta) {
            const s = await window.CGT_GATE.pronta.catch(() => null);
            if (s && s.uid) return s;
        }
        try {
            const u = JSON.parse(localStorage.getItem('cgt_usuario') || 'null');
            if (!u || !u.id) return null;
            return { uid: u.id, email: u.email, nome: u.nome || u.email };
        } catch (_) {
            return null;
        }
    }

    async function acompanharConta(mostrar) {
        const s = await quemSou();
        estado.sessao = s;
        mostrar(!!s);

        if (window.CGT_GATE && window.CGT_GATE.pronta) {
            document.addEventListener('cgt-sessao', ev => {
                estado.sessao = ev.detail;
                mostrar(!!ev.detail);
            });
            return;
        }
    }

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

    function painelHTML() {
        return ''
            + '<div class="sp-cab">'
              + '<h2 id="sp-titulo">' + esc(t('Encontrou algum problema ou tem uma dúvida?')) + '</h2>'
              + '<button type="button" class="sp-fechar" data-fechar'
                + ' aria-label="' + esc(t('Fechar o suporte')) + '">'
                + '<i class="fi fi-rr-cross-small" aria-hidden="true"></i></button>'
            + '</div>'
            + '<form class="sp-form" novalidate>'
              + '<textarea id="sp-texto" name="texto" rows="5"'
                + ' maxlength="' + LIMITE + '" required'
                + ' aria-labelledby="sp-titulo"'
                + ' placeholder="' + esc(t('Descreva o que aconteceu ou sua dúvida (ex.: em '
                + 'Estrutura da Rede, o botão Cadastrar IES abre vazio)...')) + '"></textarea>'
              + '<p class="sp-contexto">' + esc(t('A tela atual, seu nome e seu papel na rede '
                + 'são enviados automaticamente.')) + '</p>'
              + '<div class="sp-acoes">'
                + '<span class="sp-status" role="status" aria-live="polite"></span>'
                + '<button type="submit" class="sp-enviar">' + esc(t('Enviar')) + '</button>'
              + '</div>'
            + '</form>';
    }

    function reciboHTML(id) {
        const email = String((estado.sessao || {}).email || '').trim();
        return ''
            + '<div class="sp-cab sp-cab--so-fechar">'
              + '<button type="button" class="sp-fechar" data-fechar'
                + ' aria-label="' + esc(t('Fechar o suporte')) + '">'
                + '<i class="fi fi-rr-cross-small" aria-hidden="true"></i></button>'
            + '</div>'
            + '<div class="sp-recibo">'
              + '<div class="sp-recibo-icone" aria-hidden="true">'
                + '<i class="fi fi-rr-check"></i>'
              + '</div>'
              + '<h2 id="sp-titulo" class="sp-recibo-titulo">' + esc(t('Chamado enviado')) + '</h2>'
              + '<p class="sp-recibo-subt">' + esc(t('O chamado está na fila da plataforma.')) + '</p>'
              + '<p class="sp-volta">' + (email
                  ? t('Quando ele for atendido, o aviso chega em')
                    + ' <strong class="sp-email">' + esc(email) + '</strong>'
                  : esc(t('Guarde o protocolo: é por ele que se pergunta em que pé '
                    + 'está o chamado.'))) + '</p>'
              + '<div class="sp-protocolo-card">'
                + '<span class="sp-protocolo-rot">' + esc(t('Protocolo')) + '</span>'
                + '<div class="sp-protocolo-linha">'
                  + '<code class="sp-protocolo-cod" title="' + esc(id) + '">' + esc(id) + '</code>'
                  + '<button type="button" class="sp-copiar" data-copiar="' + esc(id) + '"'
                    + ' aria-label="' + esc(t('Copiar protocolo')) + '">'
                    + '<i class="fi fi-rr-copy" aria-hidden="true"></i>'
                    + '<span>' + esc(t('Copiar')) + '</span>'
                  + '</button>'
                + '</div>'
              + '</div>'
              + '<div class="sp-recibo-acoes">'
                + '<button type="button" class="sp-outro" data-outro>' + esc(t('Abrir outro')) + '</button>'
                + '<button type="button" class="sp-enviar sp-recibo-fechar" data-fechar>' + esc(t('Fechar')) + '</button>'
              + '</div>'
            + '</div>';
    }

    async function gravar(dados) {
        const token = localStorage.getItem('cgt_token');
        const res = await fetch('/api/__global__/chamados', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { 'Authorization': `Bearer ${token}` } : {})
            },
            body: JSON.stringify(dados)
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.detail || t('Falha ao registrar chamado.'));
        }
        const data = await res.json();
        return data.id;
    }

    function montar() {
        if (document.getElementById('sp-raiz')) return;
        // Com a sidebar presente, o gatilho mora no rodapé dela; sem ela
        // (ex.: área do beneficiário) cai no botão flutuante.
        const noRodape = document.getElementById('cgt-suporte');

        const raiz = document.createElement('div');
        raiz.id = 'sp-raiz';
        raiz.className = 'sp-raiz';
        raiz.innerHTML = ''
            + '<div class="sp-painel" id="sp-painel" role="dialog"'
              + ' aria-labelledby="sp-titulo" hidden></div>'
            + (noRodape ? '' : '<button type="button" class="sp-botao" id="sp-botao" hidden'
              + ' aria-expanded="false" aria-controls="sp-painel">'
              + '<i class="fi fi-rr-comment" aria-hidden="true"></i>'
              + '<span>' + esc(t('Suporte')) + '</span></button>');
        document.body.appendChild(raiz);

        const botao = noRodape || raiz.querySelector('#sp-botao');
        const painel = raiz.querySelector('#sp-painel');
        if (noRodape) raiz.classList.add('sp-ancorado');

        function posicionar() {
            if (!noRodape) return;
            const r = botao.getBoundingClientRect();
            painel.style.left = Math.max(8, r.right + 8) + 'px';
            painel.style.bottom = Math.max(8, window.innerHeight - r.bottom) + 'px';
        }
        window.addEventListener('resize', () => { if (estado.aberto) posicionar(); });

        function abrir(sim) {
            estado.aberto = sim;
            painel.hidden = !sim;
            botao.setAttribute('aria-expanded', sim ? 'true' : 'false');
            if (!sim) { botao.focus(); return; }

            if (!painel.firstChild) painel.innerHTML = painelHTML();
            posicionar();
            const campo = painel.querySelector('#sp-texto');
            if (campo) campo.focus();
        }

        botao.addEventListener('click', () => abrir(!estado.aberto));

        document.addEventListener('keydown', (ev) => {
            if (ev.key !== 'Escape' || !estado.aberto) return;
            abrir(false);
        });

        painel.addEventListener('click', (ev) => {
            if (ev.target.closest('[data-fechar]')) { abrir(false); return; }
            const btnCopiar = ev.target.closest('[data-copiar]');
            if (btnCopiar) {
                const valor = btnCopiar.getAttribute('data-copiar') || '';
                const finalizarCopia = () => {
                    const rot = btnCopiar.querySelector('span');
                    const ic = btnCopiar.querySelector('i');
                    if (rot) rot.textContent = t('Copiado');
                    if (ic) ic.className = 'fi fi-rr-check';
                    btnCopiar.classList.add('is-copiado');
                    setTimeout(() => {
                        if (rot) rot.textContent = t('Copiar');
                        if (ic) ic.className = 'fi fi-rr-copy';
                        btnCopiar.classList.remove('is-copiado');
                    }, 2000);
                };
                if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                    navigator.clipboard.writeText(valor).then(finalizarCopia).catch(() => {});
                } else {
                    const ta = document.createElement('textarea');
                    ta.value = valor;
                    ta.style.position = 'fixed';
                    ta.style.opacity = '0';
                    document.body.appendChild(ta);
                    ta.select();
                    try { document.execCommand('copy'); finalizarCopia(); } catch (_) {}
                    document.body.removeChild(ta);
                }
                return;
            }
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
                status.textContent = t('Escreva o que houve antes de enviar.');
                status.className = 'sp-status sp-erro';
                form.texto.focus();
                return;
            }
            if (!estado.sessao) {
                status.textContent = t('A sua sessão expirou. Recarregue a página.');
                status.className = 'sp-status sp-erro';
                return;
            }

            estado.enviando = true;
            const enviar = form.querySelector('button[type="submit"]');
            if (enviar) enviar.disabled = true;
            status.textContent = t('Enviando…');
            status.className = 'sp-status';

            try {
                const s = estado.sessao;
                const id = await gravar(Object.assign({
                    tipo: (form.tipo && form.tipo.value) || 'suporte',
                    texto: texto.slice(0, LIMITE),

                    situacao: 'aberto',
                    uid: s.uid,
                    email: s.email || '',
                    nome: s.nome || '',
                }, contexto()));
                painel.innerHTML = reciboHTML(id);
                const btnFecharRecibo = painel.querySelector('.sp-recibo-fechar');
                if (btnFecharRecibo) btnFecharRecibo.focus();
            } catch (e) {
                const codigo = (e && e.code) || '';
                console.warn('[suporte] falha ao enviar:', codigo || e);
                status.textContent = /permission-denied/.test(codigo)
                    ? t('A sua sessão não permite abrir chamado. Recarregue a página.')
                    : t('Não foi possível enviar. Tente de novo — se continuar, '
                      + 'avise pelo canal de sempre.');
                status.className = 'sp-status sp-erro';
            } finally {
                estado.enviando = false;
                const bt = painel.querySelector('button[type="submit"]');
                if (bt) bt.disabled = false;
            }
        });

        acompanharAviso(raiz);
        acompanharConta((tem) => {
            if (botao === noRodape) {
                // Botão da sidebar: alterna só a visibilidade, sem mudar o layout (tarefa 64).
                botao.hidden = false;
                botao.classList.toggle('cg-suporte-pendente', !tem);
                if (tem) { botao.removeAttribute('aria-hidden'); botao.removeAttribute('tabindex'); }
                else { botao.setAttribute('aria-hidden', 'true'); botao.setAttribute('tabindex', '-1'); }
            } else {
                botao.hidden = !tem;
            }
        });
    }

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
