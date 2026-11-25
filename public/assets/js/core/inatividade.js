
(() => {
    'use strict';

    const LIMITE_MS = 60 * 60 * 1000;
    const AVISO_MS = 2 * 60 * 1000;

    const BATIDA_MS = 15 * 1000;
    const GRAVA_MS = 20 * 1000;

    const RECADO_MS = 10 * 60 * 1000;

    const CHAVE_VISTO = 'cgt-visto-em';
    const CHAVE_FIM = 'cgt-sessao-expirada';

    function ler(chave) {
        try { return localStorage.getItem(chave); } catch (_) { return null; }
    }
    function gravar(chave, valor) {
        try { localStorage.setItem(chave, valor); } catch (_) {  }
    }
    function apagar(chave) {
        try { localStorage.removeItem(chave); } catch (_) {  }
    }

    function visto() {
        return Number(ler(CHAVE_VISTO)) || 0;
    }

    let ctx = null;
    let temSessao = false;
    let ultimaGravacao = 0;
    let relogio = null;
    let encerrando = false;

    function carimbar(t) {
        ultimaGravacao = t;
        gravar(CHAVE_VISTO, String(t));
    }

    const EVENTOS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'];

    function registrar(agora) {
        if (!temSessao || encerrando) return;
        const t = agora || Date.now();

        if (t - ultimaGravacao < GRAVA_MS && !avisoVisivel()) return;
        carimbar(t);
        esconderAviso();
    }

    function avisoVisivel() {
        return !!document.getElementById('cgt-ocioso');
    }

    function mm_ss(ms) {
        const s = Math.max(0, Math.ceil(ms / 1000));
        return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    }

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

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
              + '<h2 id="cgt-ocioso-tit">' + tr('Ainda está aí?') + '</h2>'

              + '<div class="cgt-ocioso-conta" id="cgt-ocioso-conta" aria-hidden="true">'
                + mm_ss(faltam) + '</div>'
              + '<p id="cgt-ocioso-txt">' + tr('Sua sessão vai ser encerrada em instantes por falta de '
                + 'uso, e <strong>o que estiver preenchido e não salvo se perde</strong>. '
                + 'Continue para seguir de onde parou.') + '</p>'
              + '<button type="button" class="cgt-gate-btn cgt-gate-btn-primario" '
                + 'id="cgt-ocioso-fico">' + tr('Continuar conectado') + '</button>'
              + '<button type="button" class="cgt-gate-btn" id="cgt-ocioso-saio">' + tr('Sair agora') + '</button>'
            + '</div>';
        document.body.appendChild(el);

        const fico = document.getElementById('cgt-ocioso-fico');
        if (fico) {
            fico.addEventListener('click', () => registrar());

            try { fico.focus(); } catch (_) {  }
        }
        const saio = document.getElementById('cgt-ocioso-saio');
        if (saio) saio.addEventListener('click', () => encerrar('pedido'));

        if (!relogio) relogio = setInterval(conferir, 1000);
    }

    function esconderAviso() {
        const el = document.getElementById('cgt-ocioso');
        if (el) el.remove();
        if (relogio) { clearInterval(relogio); relogio = null; }
    }

    async function encerrar(motivo) {
        if (encerrando) return;
        encerrando = true;
        esconderAviso();

        if (motivo !== 'pedido') gravar(CHAVE_FIM, String(Date.now()));
        apagar(CHAVE_VISTO);

        try {
            if (window.CGT_GATE && window.CGT_GATE.sair) {
                window.CGT_GATE.sair();
            } else {
                localStorage.removeItem('cgt_token');
                localStorage.removeItem('cgt_sessao_ativa');
                localStorage.removeItem('cgt_usuario');
                await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
            }
        } catch (e) {
            console.warn('[CGT] falha ao encerrar a sessão:', e);
        }

        const rede = window.CGT_ROTAS && window.CGT_ROTAS.rede();

        if (rede && window.CGT_GATE) window.location.replace(window.CGT_ROTAS.base());
        else window.location.reload();
    }

    function conferir() {
        if (!temSessao || encerrando) return;
        const marca = visto();

        if (!marca) { carimbar(Date.now()); return; }

        const parado = Date.now() - marca;
        if (parado >= LIMITE_MS) { encerrar('ocioso'); return; }
        if (parado >= LIMITE_MS - AVISO_MS) mostrarAviso(LIMITE_MS - parado);
        else esconderAviso();
    }

    function aoVoltar() {
        if (document.visibilityState === 'hidden') return;
        conferir();
        registrar();
    }

    function ligarEscuta() {
        EVENTOS.forEach(nome => {

            document.addEventListener(nome, () => registrar(), { passive: true, capture: true });
        });
        document.addEventListener('visibilitychange', aoVoltar);
        window.addEventListener('focus', aoVoltar);

        window.addEventListener('pageshow', () => conferir());

        window.addEventListener('storage', ev => {
            if (!ev || ev.key !== CHAVE_VISTO) return;
            conferir();
        });

        setInterval(conferir, BATIDA_MS);
    }

    function atualizarEstadoSessao(ativa) {
        temSessao = ativa;
        if (ativa) {
            apagar(CHAVE_FIM);
            if (!visto()) carimbar(Date.now());
            conferir();
        } else {
            esconderAviso();
            apagar(CHAVE_VISTO);
        }
    }

    function iniciar() {
        ligarEscuta();

        const ativa = localStorage.getItem('cgt_sessao_ativa') === '1'
            || Boolean(window.CGT_GATE && window.CGT_GATE.sessao);
        atualizarEstadoSessao(ativa);

        document.addEventListener('cgt-sessao', ev => {
            atualizarEstadoSessao(!!ev.detail);
        });

        window.addEventListener('storage', ev => {
            if (ev.key === 'cgt_sessao_ativa') {
                atualizarEstadoSessao(ev.newValue === '1');
            }
        });
    }

    function recado() {
        const t = Number(ler(CHAVE_FIM)) || 0;
        if (!t || Date.now() - t > RECADO_MS) return '';
        return tr('Sua sessão foi encerrada automaticamente depois de 1 hora sem uso. '
             + 'Entre de novo para continuar.');
    }

    window.CGT_INATIVIDADE = {
        LIMITE_MS, AVISO_MS,
        recado,

        registrar: () => registrar(),
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
