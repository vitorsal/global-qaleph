/* ==========================================================================
   index.js — Porta de entrada e roteamento inicial de redes (Global.Qaleph)
   ========================================================================== */

window.CGT_GATE_MANUAL = true;

(function () {
    'use strict';

    // Obtém a rede atual a partir da rota; null indica acesso pela raiz (/redes/)
    const BASE = (function () {
        if (!window.CGT_ROTAS || !window.CGT_ROTAS.rede) return null;
        const r = window.CGT_ROTAS.rede();
        return r ? '/' + r + '/' : null;
    })();

    const CONTATO = 'global@qaleph.com';
    const COMERCIAL = 'contato@qaleph.com';

    let autenticou = false;
    let focoAnterior = null;

    /** Informações de desvio caso o usuário venha de URL inválida ou sem permissão */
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

    /** A página está dentro de um iframe de outro site institucional */
    const EMBUTIDA = (function () {
        try { return window.self !== window.top; } catch (_) { return true; }
    })();

    /** URL de destino pós-autenticação */
    const DESTINO = window.location.origin + (BASE ? BASE + 'painel/' : '/');

    function esc(s) {
        return window.CGT_GATE && window.CGT_GATE.esc ? window.CGT_GATE.esc(s) : String(s || '');
    }

    function comercial() {
        return 'Se a sua rede ainda não tem contrato, fale com '
            + '<a href="mailto:' + COMERCIAL + '">' + COMERCIAL + '</a>.';
    }

    function motivoDoDesvio() {
        if (!RECUSADO) return '';
        return RECUSADO.motivo === 'inexistente'
            ? 'O endereço <code>/' + esc(RECUSADO.slug) + '</code> não corresponde a nenhuma rede cadastrada, então trouxemos você para a entrada.'
            : 'Você não tem cadastro na rede <strong>' + esc(RECUSADO.slug) + '</strong>, então trouxemos você para a entrada.';
    }

    function sairDoQuadro() {
        try {
            window.top.location.href = DESTINO;
        } catch (_) {
            window.open(DESTINO, '_blank', 'noopener');
        }
    }

    // Redireciona para o painel da rede após autenticação confirmada
    function entrou() {
        if (!BASE) return;
        if (EMBUTIDA) {
            try { window.top.location.replace(DESTINO); return; } catch (_) { /* segue no quadro */ }
        }
        window.location.replace(BASE + 'painel/');
    }

    // Feedback visual caso o gate falhe ao carregar
    function loginIndisponivel(heroEl) {
        let p = document.getElementById('lp-falha');
        if (!p) {
            p = document.createElement('p');
            p.id = 'lp-falha';
            p.className = 'lp-falha';
            if (heroEl) heroEl.appendChild(p);
        }
        p.textContent = 'O login não carregou. Recarregue a página — se continuar assim, avise ' + CONTATO + '.';
    }

    function abrirLoginAdmin() {
        const modal = document.getElementById('login-admin-modal');
        if (!modal) return;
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
        modal.style.display = 'none';
        const erroEl = document.getElementById('login-admin-erro');
        if (erroEl) erroEl.style.display = 'none';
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
            ? 'Endereço não encontrado'
            : 'Você não tem acesso a essa rede';

        const div = document.createElement('div');
        div.id = 'lp-modal';
        div.className = 'lp-modal';
        div.setAttribute('role', 'dialog');
        div.setAttribute('aria-modal', 'true');
        div.setAttribute('aria-labelledby', 'lp-modal-tit');
        div.innerHTML =
            '<div class="lp-modal-caixa">'
            + '<button type="button" class="lp-modal-x" id="lp-modal-x" aria-label="Fechar">&times;</button>'
            + '<h2 id="lp-modal-tit">' + titulo + '</h2>'
            + '<p>' + motivoDoDesvio() + '</p>'
            + '<p>Entre com a sua conta: o sistema encontra a sua rede pelo seu cadastro e leva você direto para ela.</p>'
            + '<div class="lp-modal-acoes">'
            + '<button type="button" class="lp-modal-btn lp-modal-btn-principal" id="lp-modal-entrar">Entrar</button>'
            + '<button type="button" class="lp-modal-btn" id="lp-modal-fechar">Fechar</button>'
            + '</div>'
            + '</div>';
        document.body.appendChild(div);

        focoAnterior = document.activeElement;

        document.getElementById('lp-modal-entrar').addEventListener('click', function () {
            fecharPopupDesvio();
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

    // Exibe orientação para usuário sem vínculo a redes cadastradas
    function semCadastro(quem) {
        const desvio = motivoDoDesvio();
        window.CGT_GATE.aviso(
            'Ainda sem cadastro',
            (desvio ? desvio + '<br><br>' : '')
            + 'A conta <strong>' + esc(quem.email) + '</strong> entrou, mas não está cadastrada em nenhuma rede.'
            + '<br><br>Solicite ao <strong>Comitê Administrativo da sua universidade</strong> que faça o seu cadastro — é ele quem cadastra os membros da rede.'
            + '<br><br>' + comercial(),
            window.CGT_GATE.botaoSair()
        );
        ligarSair();
    }

    // Tratamento de falha na consulta de redes do usuário
    function naoDeuParaSaber(quem, r) {
        const desvio = motivoDoDesvio();
        window.CGT_GATE.aviso(
            'Não foi possível identificar a sua rede',
            (desvio ? desvio + '<br><br>' : '')
            + 'A conta <strong>' + esc(quem.email) + '</strong> entrou, mas a consulta às suas redes não respondeu — então <strong>não dá para afirmar</strong> que você não tem cadastro.'
            + '<br><br>Se souber o endereço da sua rede, abra direto: <code>/<i>nome</i>/</code>.'
            + '<br><br>Se não souber, peça ao Comitê Administrativo da sua rede. '
            + comercial()
            + '<br><br><span class="lp-detalhe">' + esc(r.erro || '') + '</span>',
            window.CGT_GATE.botaoSair()
        );
        ligarSair();
    }

    // Seleção quando o usuário participa de múltiplas redes
    function escolher(redes) {
        const desvio = motivoDoDesvio();
        window.CGT_GATE.pintar(
            '<i class="fi fi-rr-users-alt cgt-gate-icone" aria-hidden="true"></i>'
            + '<h2>Escolha a rede</h2>'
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

    // Inicialização do hero e dos eventos
    function init() {
        const hero = document.getElementById('hero');
        if (!hero) return;

        const s = document.createElement('script');
        s.src = '/assets/js/controllers/hero-widget.js';
        s.onload = function () {
            if (window.CapesHeroGlobo && window.CapesHeroGlobo.mount) {
                window.CapesHeroGlobo.mount(hero, {
                    logos: false,
                    assinatura: 'Qaleph Tecnologia &middot; <a href="mailto:global@qaleph.com" style="color:inherit;">global@qaleph.com</a>',
                    hideNavbarSelector: null,
                    acao: { rotulo: 'Entrar', id: 'lp-entrar' }
                });
            }

            // Oculta o seletor de idioma quando o hero sai da viewport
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
                    abrirLoginAdmin();
                });
            }

            abrirPopupDesvio();
        };
        document.body.appendChild(s);

        // Controles do modal de login administrativo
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

                if (erroEl) erroEl.style.display = 'none';
                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.textContent = 'Entrando…';
                }

                try {
                    const res = await fetch('/api/auth/login-admin', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ usuario, senha, rede: 'demo' })
                    });

                    const data = await res.json();
                    if (!res.ok) {
                        throw new Error(data.detail || 'Usuário ou senha inválidos.');
                    }

                    // Salva a sessão no localStorage
                    localStorage.setItem('cgt_token', data.token);
                    localStorage.setItem('cgt_usuario', JSON.stringify(data.usuario));
                    if (data.sessao) {
                        localStorage.setItem('cgt_sessao', JSON.stringify(data.sessao));
                    }

                    // Redireciona de acordo com as redes disponíveis
                    try {
                        const resRedes = await fetch('/api/auth/minhas-redes', {
                            headers: { 'Authorization': `Bearer ${data.token}` }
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

                    const destino = (data.sessao && data.sessao.rede) || 'gaia';
                    window.location.href = '/' + destino + '/painel/';
                } catch (err) {
                    if (erroEl) {
                        erroEl.textContent = err.message || 'Erro ao realizar login.';
                        erroEl.style.display = 'block';
                    }
                } finally {
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.textContent = 'Entrar';
                    }
                }
            });
        }

        // Listeners de sessão e fechamento de modal
        document.addEventListener('cgt-sessao', entrou);
        if (window.CGT_GATE && window.CGT_GATE.sessao) entrou();

        document.addEventListener('keydown', function (ev) {
            if (ev.key === 'Escape') fecharLogin();
        });

        document.addEventListener('click', function (ev) {
            if (ev.target && ev.target.id === 'cgt-gate') fecharLogin();
        });

        // Evento disparado após login autenticado com sucesso
        document.addEventListener('cgt-autenticado', async function (ev) {
            autenticou = true;
            fecharPopupDesvio();

            const quem = (ev && ev.detail) || {};
            if (window.CGT_GATE && window.CGT_GATE.carregando) {
                window.CGT_GATE.carregando('Procurando as suas redes…');
            }

            if (!window.CGT_CALL || !window.CGT_CALL.minhasRedes) {
                naoDeuParaSaber(quem, { erro: 'Módulo callables indisponível' });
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
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
