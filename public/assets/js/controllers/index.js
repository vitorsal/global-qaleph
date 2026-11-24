
window.CGT_GATE_MANUAL = true;

// Quem chega à entrada vindo de dentro do sistema (ou com ?trocar) quer trocar
// de conta/rede: encerra a sessão local antes do gate validar o token, senão o
// gate redireciona de volta ao painel e a tela de login nunca aparece.
(function () {
    try {
        const params = new URLSearchParams(window.location.search);
        let interno = false;
        if (document.referrer) {
            const ref = new URL(document.referrer);
            interno = ref.origin === window.location.origin
                && !/^\/redes\/?$/.test(ref.pathname) && ref.pathname !== '/';
        }
        if (params.has('trocar') || interno) {
            localStorage.removeItem('cgt_token');
            localStorage.removeItem('cgt_sessao_ativa');
            localStorage.removeItem('cgt_usuario');
            localStorage.removeItem('cgt_sessao');
            window.__CGT_DESLOGANDO = fetch('/api/auth/logout', {
                method: 'POST',
                credentials: 'same-origin',
            }).catch(() => {});
            if (params.has('trocar')) {
                params.delete('trocar');
                const q = params.toString();
                history.replaceState(null, '', window.location.pathname + (q ? '?' + q : ''));
            }
        }
    } catch (_) {}
})();

(function () {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

    const BASE = (function () {
        if (!window.CGT_ROTAS || !window.CGT_ROTAS.rede) return null;
        const r = window.CGT_ROTAS.rede();
        return r ? '/' + r + '/' : null;
    })();

    const CONTATO = 'global@qaleph.com';
    const COMERCIAL = 'contato@qaleph.com';

    let autenticou = false;
    let pediuEntrar = false;
    let sessaoRestaurada = null;
    let focoAnterior = null;

    const RECUSADO = (function () {
        try {
            const cru = sessionStorage.getItem('cgt-endereco-recusado');
            if (!cru) return null;
            sessionStorage.removeItem('cgt-endereco-recusado');
            const d = JSON.parse(cru);
            return d && d.slug ? d : null;
        } catch (_) {
            return null;
        }
    })();

    const EMBUTIDA = (function () {
        try { return window.self !== window.top; } catch (_) { return true; }
    })();

    const DESTINO = window.location.origin + (BASE ? BASE + 'painel/' : '/');

    function esc(s) {
        return window.CGT_GATE && window.CGT_GATE.esc ? window.CGT_GATE.esc(s) : String(s || '');
    }

    function comercial() {
        return tr('Se a sua rede ainda não tem contrato, fale com <a href="mailto:%{email}">%{email}</a>.', { email: COMERCIAL });
    }

    function motivoDoDesvio() {
        if (!RECUSADO) return '';
        return RECUSADO.motivo === 'inexistente'
            ? tr('O endereço <code>/%{slug}</code> não corresponde a nenhuma rede cadastrada, então trouxemos você para a entrada.', { slug: esc(RECUSADO.slug) })
            : tr('Você não tem cadastro na rede <strong>%{slug}</strong>, então trouxemos você para a entrada.', { slug: esc(RECUSADO.slug) });
    }

    function sairDoQuadro() {
        try {
            window.top.location.href = DESTINO;
        } catch (_) {
            window.open(DESTINO, '_blank', 'noopener');
        }
    }

    function entrou() {
        if (!BASE) return;
        if (EMBUTIDA) {
            try { window.top.location.replace(DESTINO); return; } catch (_) {  }
        }
        window.location.replace(BASE + 'painel/');
    }

    function loginIndisponivel(heroEl) {
        let p = document.getElementById('lp-falha');
        if (!p) {
            p = document.createElement('p');
            p.id = 'lp-falha';
            p.className = 'lp-falha';
            if (heroEl) heroEl.appendChild(p);
        }
        p.textContent = tr('O login não carregou. Recarregue a página — se continuar assim, avise %{email}.', { email: CONTATO });
    }

    function abrirLoginAdmin() {
        const modal = document.getElementById('login-admin-modal');
        if (!modal) return;
        modal.classList.remove('is-hidden');
        modal.style.display = 'flex';
        const usuarioInput = document.getElementById('admin-usuario');
        if (usuarioInput) {
            usuarioInput.focus();
            if (usuarioInput.value) {
                const senhaInput = document.getElementById('admin-senha');
                if (senhaInput) senhaInput.focus();
            }
        }
    }

    function fecharLoginAdmin() {
        const modal = document.getElementById('login-admin-modal');
        if (!modal) return;
        modal.classList.add('is-hidden');
        modal.style.display = '';
        const erroEl = document.getElementById('login-admin-erro');
        if (erroEl) {
            erroEl.classList.add('is-hidden');
            erroEl.style.display = '';
        }
        const btn = document.getElementById('lp-entrar');
        if (btn) btn.focus();
    }

    function fecharLogin() {
        fecharLoginAdmin();
        const caixa = document.getElementById('cgt-gate');
        if (!caixa || !caixa.querySelector('#cgt-gate-form')) return;
        caixa.remove();
        document.body.classList.remove('cgt-gate-aberto');
        const btn = document.getElementById('lp-entrar');
        if (btn) btn.focus();
    }

    function fecharPopupDesvio() {
        const m = document.getElementById('lp-modal');
        if (!m) return;
        m.remove();
        document.removeEventListener('keydown', escFechaPopup);
        if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
    }

    function escFechaPopup(ev) {
        if (ev.key === 'Escape') fecharPopupDesvio();
    }

    function abrirPopupDesvio() {
        if (!RECUSADO || autenticou || document.getElementById('lp-modal')) return;

        const titulo = RECUSADO.motivo === 'inexistente'
            ? tr('Endereço não encontrado')
            : tr('Você não tem acesso a essa rede');

        const div = document.createElement('div');
        div.id = 'lp-modal';
        div.className = 'lp-modal';
        div.setAttribute('role', 'dialog');
        div.setAttribute('aria-modal', 'true');
        div.setAttribute('aria-labelledby', 'lp-modal-tit');
        div.innerHTML =
            '<div class="lp-modal-caixa">'
            + '<button type="button" class="lp-modal-x" id="lp-modal-x" aria-label="' + esc(tr('Fechar')) + '">&times;</button>'
            + '<h2 id="lp-modal-tit">' + titulo + '</h2>'
            + '<p>' + motivoDoDesvio() + '</p>'
            + '<p>' + tr('Entre com a sua conta: o sistema encontra a sua rede pelo seu cadastro e leva você direto para ela.') + '</p>'
            + '<div class="lp-modal-acoes">'
            + '<button type="button" class="lp-modal-btn lp-modal-btn-principal" id="lp-modal-entrar">' + tr('Entrar') + '</button>'
            + '<button type="button" class="lp-modal-btn" id="lp-modal-fechar">' + tr('Fechar') + '</button>'
            + '</div>'
            + '</div>';
        document.body.appendChild(div);

        focoAnterior = document.activeElement;

        document.getElementById('lp-modal-entrar').addEventListener('click', function () {
            fecharPopupDesvio();
            pediuEntrar = true;
            if (window.CGT_GATE && window.CGT_GATE.entrar) window.CGT_GATE.entrar();
        });
        document.getElementById('lp-modal-fechar').addEventListener('click', fecharPopupDesvio);
        document.getElementById('lp-modal-x').addEventListener('click', fecharPopupDesvio);
        div.addEventListener('click', function (ev) {
            if (ev.target === div) fecharPopupDesvio();
        });
        document.addEventListener('keydown', escFechaPopup);

        const entrar = document.getElementById('lp-modal-entrar');
        if (entrar) entrar.focus();
    }

    function ligarSair() {
        const b = document.getElementById('cgt-gate-sair');
        if (b) b.addEventListener('click', () => window.CGT_GATE && window.CGT_GATE.sair && window.CGT_GATE.sair());
    }

    function semCadastro(quem) {
        const desvio = motivoDoDesvio();
        window.CGT_GATE.aviso(
            tr('Ainda sem cadastro'),
            (desvio ? desvio + '<br><br>' : '')
            + tr('A conta <strong>%{email}</strong> entrou, mas não está cadastrada em nenhuma rede.', { email: esc(quem.email) })
            + '<br><br>' + tr('Solicite ao <strong>Comitê Administrativo da sua universidade</strong> que faça o seu cadastro — é ele quem cadastra os membros da rede.')
            + '<br><br>' + comercial(),
            window.CGT_GATE.botaoSair()
        );
        ligarSair();
    }

    function naoDeuParaSaber(quem, r) {
        const desvio = motivoDoDesvio();
        window.CGT_GATE.aviso(
            tr('Não foi possível identificar a sua rede'),
            (desvio ? desvio + '<br><br>' : '')
            + tr('A conta <strong>%{email}</strong> entrou, mas a consulta às suas redes não respondeu — então <strong>não dá para afirmar</strong> que você não tem cadastro.', { email: esc(quem.email) })
            + '<br><br>' + tr('Se souber o endereço da sua rede, abra direto: <code>/<i>nome</i>/</code>.')
            + '<br><br>' + tr('Se não souber, peça ao Comitê Administrativo da sua rede.') + ' '
            + comercial()
            + '<br><br><span class="lp-detalhe">' + esc(r.erro || '') + '</span>',
            window.CGT_GATE.botaoSair()
        );
        ligarSair();
    }

    function escolher(redes) {
        const desvio = motivoDoDesvio();
        window.CGT_GATE.pintar(
            '<i class="fi fi-rr-users-alt cgt-gate-icone" aria-hidden="true"></i>'
            + '<h2>' + tr('Escolha a rede') + '</h2>'
            + (desvio ? '<p class="lp-desvio">' + desvio + '</p>' : '')
            + '<div class="lp-redes">'
            + redes.map(function (r) {
                const slug = r.slug || r.id;
                return '<a class="cgt-gate-btn" href="/' + esc(slug) + '/painel/">'
                    + esc(r.nome)
                    + (r.papel ? '<span class="lp-papel">' + esc(r.papel) + '</span>' : '')
                    + '</a>';
            }).join('')
            + '</div>'
            + window.CGT_GATE.botaoSair()
        );
        ligarSair();
    }

    function init() {
        const hero = document.getElementById('hero');
        if (!hero) return;

        const s = document.createElement('script');
        s.src = '/assets/js/controllers/hero-widget.js';
        s.onload = function () {
            if (window.CapesHeroGlobo && window.CapesHeroGlobo.mount) {
                window.CapesHeroGlobo.mount(hero, {
                    logos: false,
                    assinatura: 'Qaleph Tecnologia &middot; <a href="mailto:global@qaleph.com" class="link-inherit">global@qaleph.com</a>',
                    hideNavbarSelector: null,
                    acao: { rotulo: tr('Entrar'), id: 'lp-entrar' }
                });
            }

            const slotIdioma = document.getElementById('lp-idioma-hero');
            if (slotIdioma && 'IntersectionObserver' in window) {
                new IntersectionObserver(function (entradas) {
                    slotIdioma.classList.toggle('lp-idioma-oculto', !entradas[0].isIntersecting);
                }, { threshold: 0.15 }).observe(hero);
            }

            const btn = document.getElementById('lp-entrar');
            if (btn) {
                btn.addEventListener('click', function () {
                    if (EMBUTIDA) { sairDoQuadro(); return; }
                    pediuEntrar = true;
                    if (window.CGT_GATE && window.CGT_GATE.sessao) {
                        seguirParaRede(window.CGT_GATE.sessao);
                        return;
                    }
                    abrirLoginAdmin();
                });
            }

            abrirPopupDesvio();
        };
        document.body.appendChild(s);

        const fecharBtn = document.getElementById('login-admin-fechar');
        if (fecharBtn) fecharBtn.addEventListener('click', fecharLoginAdmin);

        const cancelarBtn = document.getElementById('btn-cancelar-login');
        if (cancelarBtn) cancelarBtn.addEventListener('click', fecharLoginAdmin);

        const loginModal = document.getElementById('login-admin-modal');
        if (loginModal) {
            loginModal.addEventListener('click', function (ev) {
                if (ev.target === loginModal) fecharLoginAdmin();
            });
        }

        const formLogin = document.getElementById('form-login-admin');
        if (formLogin) {
            formLogin.addEventListener('submit', async function (e) {
                e.preventDefault();
                const usuarioInput = document.getElementById('admin-usuario');
                const senhaInput = document.getElementById('admin-senha');
                const erroEl = document.getElementById('login-admin-erro');
                const submitBtn = document.getElementById('btn-submit-login');

                const usuario = (usuarioInput ? usuarioInput.value : '').trim();
                const senha = senhaInput ? senhaInput.value : '';

                if (erroEl) {
                    erroEl.classList.add('is-hidden');
                    erroEl.style.display = '';
                }
                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.textContent = tr('Entrando…');
                }

                try {
                    let csrfToken = '';
                    try {
                        const rCsrf = await fetch('/api/auth/csrf-token', { credentials: 'same-origin' });
                        if (rCsrf.ok) {
                            const dCsrf = await rCsrf.json();
                            csrfToken = (dCsrf && dCsrf.csrf_token) || '';
                            const csrfInput = document.getElementById('admin-csrf-token');
                            if (csrfInput) csrfInput.value = csrfToken;
                        }
                    } catch (_) {}

                    const headers = { 'Content-Type': 'application/json' };
                    if (csrfToken) headers['X-CSRF-Token'] = csrfToken;

                    const res = await fetch('/api/auth/login-admin', {
                        method: 'POST',
                        credentials: 'same-origin',
                        headers,
                        body: JSON.stringify({ usuario, senha, rede: 'demo' })
                    });

                    const data = await res.json();
                    if (!res.ok) {
                        throw new Error(data.detail || tr('Usuário ou senha inválidos.'));
                    }

                    localStorage.removeItem('cgt_token');
                    localStorage.setItem('cgt_sessao_ativa', '1');
                    localStorage.setItem('cgt_usuario', JSON.stringify(data.usuario));
                    if (data.sessao) {
                        localStorage.setItem('cgt_sessao', JSON.stringify(data.sessao));
                    }

                    try {
                        const resRedes = await fetch('/api/auth/minhas-redes', {
                            credentials: 'same-origin'
                        });
                        const dRedes = await resRedes.json();
                        const lista = (dRedes && dRedes.redes) || [];
                        if (lista.length === 1) {
                            const slug = lista[0].slug || lista[0].id;
                            window.location.href = '/' + slug + '/painel/';
                            return;
                        } else if (lista.length > 1) {
                            fecharLogin();
                            escolher(lista.map(x => ({ ...x, slug: x.slug || x.id })));
                            return;
                        }
                    } catch (_) {}

                    const destino = (data.sessao && data.sessao.rede) || '';
                    window.location.href = '/' + destino + '/painel/';
                } catch (err) {
                    if (erroEl) {
                        erroEl.textContent = err.message || tr('Erro ao realizar login.');
                        erroEl.classList.remove('is-hidden');
                        erroEl.style.display = 'block';
                    }
                } finally {
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.textContent = tr('Entrar');
                    }
                }
            });
        }

        document.addEventListener('cgt-sessao', entrou);
        if (window.CGT_GATE && window.CGT_GATE.sessao) entrou();

        document.addEventListener('keydown', function (ev) {
            if (ev.key === 'Escape') fecharLogin();
        });

        document.addEventListener('click', function (ev) {
            if (ev.target && ev.target.id === 'cgt-gate') fecharLogin();
        });

        // Sessão restaurada ao abrir a entrada: fica na entrada. Só segue para a
        // rede (ou para a escolha) depois que a pessoa clica em "Entrar".
        document.addEventListener('cgt-autenticado', function (ev) {
            autenticou = true;
            fecharPopupDesvio();
            if (!pediuEntrar) { sessaoRestaurada = (ev && ev.detail) || {}; return; }
            seguirParaRede(sessaoRestaurada = (ev && ev.detail) || {});
        });

        async function seguirParaRede(quem) {
            if (window.CGT_GATE && window.CGT_GATE.carregando) {
                window.CGT_GATE.carregando(tr('Procurando as suas redes…'));
            }

            if (!window.CGT_CALL || !window.CGT_CALL.minhasRedes) {
                naoDeuParaSaber(quem, { erro: tr('Módulo callables indisponível') });
                return;
            }

            const r = await window.CGT_CALL.minhasRedes();
            if (!r || !r.ok) { naoDeuParaSaber(quem, r || {}); return; }

            const redes = Array.isArray(r.dados) ? r.dados : ((r.dados && r.dados.redes) || []);
            if (redes.length === 1) {
                const soh = redes[0].slug || redes[0].id;
                const prefixo = (window.CGT_ROTAS && window.CGT_ROTAS.fixa && window.CGT_ROTAS.fixa() && soh === window.CGT_ROTAS.rede()) ? '/' : '/' + soh + '/';
                window.location.replace(prefixo + 'painel/');
                return;
            }
            if (redes.length > 1) { escolher(redes); return; }
            semCadastro(quem);
        }
        window.__cgtSeguirParaRede = seguirParaRede;
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
