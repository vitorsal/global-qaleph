
(function () {
    'use strict';

    var CHAVE = 'qg-acessibilidade';

    function lerPrefs() {
        try {
            return JSON.parse(localStorage.getItem(CHAVE)) || {};
        } catch (e) {
            return {};
        }
    }

    function gravarPrefs(p) {
        try {
            localStorage.setItem(CHAVE, JSON.stringify(p));
        } catch (e) {

        }
    }

    var prefs = lerPrefs();

    var ESCALA_MIN = 87.5;
    var ESCALA_MAX = 150;
    var ESCALA_PASSO = 12.5;

    function normalizarEscala(valor) {
        var n = Number(valor);
        if (!isFinite(n) || n <= 0) return 100;
        var clamped = Math.min(ESCALA_MAX, Math.max(ESCALA_MIN, n));
        return Math.round(clamped * 10) / 10;
    }

    function aplicar() {
        var raiz = document.documentElement;
        raiz.classList.toggle('qg-alto-contraste', !!prefs.contraste);
        raiz.classList.toggle('qg-links-destacados', !!prefs.links);

        raiz.style.zoom = '';
        var escala = prefs.escala ? normalizarEscala(prefs.escala) : 100;
        raiz.style.fontSize = escala !== 100 ? (escala + '%') : '';
    }

    aplicar();

    var CSS = [

        '.qg-pular{position:absolute;left:8px;top:-100px;z-index:100000;',
        'background:#000;color:#fff;padding:12px 18px;border-radius:0 0 6px 6px;',
        'font-family:var(--font-main);font-weight:600;font-size:14px;line-height:1.2;text-decoration:none;',
        'transition:top .15s ease}',
        '.qg-pular:focus{top:0;outline:3px solid #ff0;outline-offset:2px}',

        '.qg-raiz{--qg-piso:0px;position:fixed;left:16px;bottom:calc(16px + var(--qg-piso));',
        'z-index:9998;font-family:var(--font-main);font-weight:400;font-size:14px;line-height:1.5;',
        'transition:left .2s ease}',

        'body.has-cg-sidebar .qg-raiz{left:calc(var(--cg-sidebar-width, 0px) + 16px)}',
        '.qg-botao{width:48px;height:48px;border-radius:50%;border:2px solid #fff;',
        'background:#1a4d8f;color:#fff;cursor:pointer;display:flex;align-items:center;',
        'justify-content:center;box-shadow:0 2px 10px rgba(0,0,0,.3);font-size:22px;',
        'font-family:inherit;line-height:1;padding:0}',
        '.qg-botao:hover{background:#143d73}',
        '.qg-botao:focus-visible{outline:3px solid #ff0;outline-offset:3px}',
        '.qg-painel{position:absolute;left:0;bottom:60px;width:250px;background:#fff;',
        'color:#1a1a1a;border:2px solid #1a4d8f;border-radius:8px;padding:14px;',
        'box-shadow:0 4px 20px rgba(0,0,0,.25)}',
        '.qg-painel[hidden]{display:none}',
        '.qg-painel h2{font-size:15px;margin:0 0 10px;color:#1a4d8f}',
        '.qg-grupo{margin-bottom:12px}',
        '.qg-grupo:last-child{margin-bottom:0}',
        '.qg-rot{display:block;font-size:12px;font-weight:600;margin-bottom:5px;color:#444}',
        '.qg-linha{display:flex;gap:6px;flex-wrap:wrap}',
        '.qg-acao{flex:1;min-width:52px;padding:7px 6px;border:1px solid #1a4d8f;',
        'border-radius:5px;background:#fff;color:#1a4d8f;cursor:pointer;font-size:13px;',
        'font-weight:600;font-family:inherit}',
        '.qg-acao:hover{background:#e8f0fa}',
        '.qg-acao:focus-visible{outline:3px solid #1a4d8f;outline-offset:2px}',
        '.qg-acao[aria-pressed="true"]{background:#1a4d8f;color:#fff}',
        '.qg-fechar{width:100%;margin-top:10px;padding:7px;border:none;background:#eee;',
        'border-radius:5px;cursor:pointer;font-size:13px;font-family:inherit;color:#333}',

        'html.qg-alto-contraste,html.qg-alto-contraste *{',
        'background-image:none !important;background-color:#000 !important;',
        'color:#fff !important;border-color:#fff !important;',
        'text-shadow:none !important;box-shadow:none !important}',
        'html.qg-alto-contraste a,html.qg-alto-contraste a *{color:#ff0 !important;',
        'text-decoration:underline !important}',
        'html.qg-alto-contraste button,html.qg-alto-contraste [role="button"]{',
        'border:2px solid #fff !important}',
        'html.qg-alto-contraste :focus-visible{outline:3px solid #ff0 !important;',
        'outline-offset:2px !important}',

        'html.qg-alto-contraste img,html.qg-alto-contraste canvas,',
        'html.qg-alto-contraste svg,html.qg-alto-contraste video,',
        'html.qg-alto-contraste [vw],html.qg-alto-contraste [vw] *{',
        'background-color:transparent !important;filter:none !important}',

        'html.qg-alto-contraste .qg-painel,html.qg-alto-contraste .qg-painel *{',
        'background-color:#000 !important;color:#fff !important}',

        'html.qg-links-destacados a{text-decoration:underline !important;',
        'font-weight:700 !important;outline:1px dotted currentColor;outline-offset:2px}',
        '@media print{.qg-raiz,.qg-pular,div[vw],div[vw] *,[vw],[vw-access-button],[vw-plugin-wrapper]{display:none !important;visibility:hidden !important;}}'
    ].join('');

    function injetarCSS() {
        if (document.getElementById('qg-acessibilidade-css')) return;
        var st = document.createElement('style');
        st.id = 'qg-acessibilidade-css';
        st.textContent = CSS;
        (document.head || document.documentElement).appendChild(st);
    }

    injetarCSS();

    function temVoz() {
        return typeof window.speechSynthesis !== 'undefined'
            && typeof window.SpeechSynthesisUtterance !== 'undefined';
    }

    function textoParaLer() {

        var sel = window.getSelection && String(window.getSelection());
        if (sel && sel.trim().length > 1) return sel.trim();
        var alvo = document.getElementById('conteudo') || document.body;
        return (alvo.innerText || alvo.textContent || '').trim();
    }

    function t(s, p) {
        return window.CGT_T ? window.CGT_T(s, p) : s;
    }

    function falar() {
        if (!temVoz()) return;
        var s = window.speechSynthesis;
        if (s.speaking && !s.paused) { s.pause(); return; }
        if (s.paused) { s.resume(); return; }
        var texto = textoParaLer();
        if (!texto) return;
        var fala = new window.SpeechSynthesisUtterance(texto);
        var idiomaAtivo = (window.CGT_I18N && window.CGT_I18N.idioma()) || 'pt-BR';
        var mapaFala = { en: 'en-US', es: 'es-ES', fr: 'fr-FR', zh: 'zh-CN' };
        var mapaReVoz = { en: /^en/i, es: /^es/i, fr: /^fr/i, zh: /^zh/i };
        fala.lang = mapaFala[idiomaAtivo] || 'pt-BR';
        fala.rate = 1;
        var reVoz = mapaReVoz[idiomaAtivo] || /pt[-_]?BR/i;
        var vozes = s.getVoices() || [];
        for (var i = 0; i < vozes.length; i++) {
            if (reVoz.test(vozes[i].lang)) { fala.voice = vozes[i]; break; }
        }
        s.cancel();
        s.speak(fala);
    }

    function pararFala() {
        if (temVoz()) window.speechSynthesis.cancel();
    }

    window.addEventListener('beforeunload', pararFala);

    function montarVLibras() {
        if (document.querySelector('[vw]')) return;

        var embutida = false;
        try { embutida = window.self !== window.top; } catch (e) { embutida = true; }
        if (embutida) return;

        var caixa = document.createElement('div');
        caixa.setAttribute('vw', '');
        caixa.className = 'enabled';
        caixa.innerHTML = ''
            + '<div vw-access-button class="active"></div>'
            + '<div vw-plugin-wrapper><div class="vw-plugin-top-wrapper"></div></div>';
        document.body.appendChild(caixa);

        var s = document.createElement('script');
        s.src = 'https://vlibras.gov.br/app/vlibras-plugin.js';
        s.async = true;
        s.onload = function () {
            try {
                new window.VLibras.Widget('https://vlibras.gov.br/app');
            } catch (e) {
                caixa.remove();
            }
        };
        s.onerror = function () { caixa.remove(); };
        document.body.appendChild(s);
    }

    function montar() {
        if (document.getElementById('qg-raiz')) return;
        if (!document.body) return;

        if (!document.getElementById('qg-pular')) {
            var pular = document.createElement('a');
            pular.id = 'qg-pular';
            pular.className = 'qg-pular';
            pular.href = '#conteudo';
            pular.accessKey = '1';
            pular.textContent = t('Pular para o conteúdo');

            pular.addEventListener('click', function () {
                var alvo = document.getElementById('conteudo');
                if (!alvo) return;
                alvo.setAttribute('tabindex', '-1');
                alvo.focus();
            });
            document.body.insertBefore(pular, document.body.firstChild);
        }

        var raiz = document.createElement('div');
        raiz.id = 'qg-raiz';
        raiz.className = 'qg-raiz';
        raiz.innerHTML = ''
            + '<div class="qg-painel" id="qg-painel" role="dialog"'
            + ' aria-labelledby="qg-titulo" hidden>'
            + '<h2 id="qg-titulo">' + t('Acessibilidade') + '</h2>'

            + '<div class="qg-grupo"><span class="qg-rot" id="qg-r-contraste">' + t('Contraste') + '</span>'
            + '<div class="qg-linha" role="group" aria-labelledby="qg-r-contraste">'
            + '<button type="button" class="qg-acao" id="qg-contraste"'
            + ' aria-pressed="false">' + t('Alto contraste') + '</button></div></div>'

            + '<div class="qg-grupo"><span class="qg-rot" id="qg-r-fonte">' + t('Tamanho do texto') + '</span>'
            + '<div class="qg-linha" role="group" aria-labelledby="qg-r-fonte">'
            + '<button type="button" class="qg-acao" id="qg-menor" aria-label="' + t('Diminuir o texto') + '">A-</button>'
            + '<button type="button" class="qg-acao" id="qg-normal" aria-label="' + t('Tamanho normal') + '">A</button>'
            + '<button type="button" class="qg-acao" id="qg-maior" aria-label="' + t('Aumentar o texto') + '">A+</button>'
            + '</div></div>'

            + '<div class="qg-grupo"><span class="qg-rot" id="qg-r-links">' + t('Links') + '</span>'
            + '<div class="qg-linha" role="group" aria-labelledby="qg-r-links">'
            + '<button type="button" class="qg-acao" id="qg-links"'
            + ' aria-pressed="false">' + t('Destacar links') + '</button></div></div>'

            + '<div class="qg-grupo" id="qg-grupo-voz">'
            + '<span class="qg-rot" id="qg-r-voz">' + t('Leitura em voz alta') + '</span>'
            + '<div class="qg-linha" role="group" aria-labelledby="qg-r-voz">'
            + '<button type="button" class="qg-acao" id="qg-ler">' + t('Ouvir') + '</button>'
            + '<button type="button" class="qg-acao" id="qg-parar">' + t('Parar') + '</button>'
            + '</div></div>'

            + '<button type="button" class="qg-fechar" id="qg-fechar">' + t('Fechar') + '</button>'
            + '</div>'
            + '<button type="button" class="qg-botao" id="qg-botao"'
            + ' aria-expanded="false" aria-controls="qg-painel"'
            + ' title="' + t('Recursos de acessibilidade') + '"'
            + ' aria-label="' + t('Recursos de acessibilidade') + '">'
            + '<span aria-hidden="true">&#9855;</span></button>';
        document.body.appendChild(raiz);

        var botao = raiz.querySelector('#qg-botao');
        var painel = raiz.querySelector('#qg-painel');

        function abrir(sim) {
            painel.hidden = !sim;
            botao.setAttribute('aria-expanded', sim ? 'true' : 'false');
            if (sim) painel.querySelector('#qg-contraste').focus();
            else botao.focus();
        }

        botao.addEventListener('click', function () { abrir(painel.hidden); });
        raiz.querySelector('#qg-fechar').addEventListener('click', function () { abrir(false); });

        raiz.addEventListener('keydown', function (ev) {
            if (ev.key === 'Escape' && !painel.hidden) { ev.stopPropagation(); abrir(false); }
        });

        function marcar(el, ligado) {
            el.setAttribute('aria-pressed', ligado ? 'true' : 'false');
        }

        var bContraste = raiz.querySelector('#qg-contraste');
        var bLinks = raiz.querySelector('#qg-links');
        marcar(bContraste, prefs.contraste);
        marcar(bLinks, prefs.links);

        bContraste.addEventListener('click', function () {
            prefs.contraste = !prefs.contraste;
            marcar(bContraste, prefs.contraste);
            gravarPrefs(prefs); aplicar();
        });

        bLinks.addEventListener('click', function () {
            prefs.links = !prefs.links;
            marcar(bLinks, prefs.links);
            gravarPrefs(prefs); aplicar();
        });

        function ajustarEscala(valor) {
            var prox = normalizarEscala(valor);
            if (prox === 100) {
                delete prefs.escala;
            } else {
                prefs.escala = prox;
            }
            delete prefs.zoom;
            gravarPrefs(prefs);
            aplicar();
        }

        raiz.querySelector('#qg-maior').addEventListener('click', function () {
            ajustarEscala((prefs.escala || 100) + ESCALA_PASSO);
        });
        raiz.querySelector('#qg-menor').addEventListener('click', function () {
            ajustarEscala((prefs.escala || 100) - ESCALA_PASSO);
        });
        raiz.querySelector('#qg-normal').addEventListener('click', function () {
            ajustarEscala(100);
        });

        if (!temVoz()) {
            raiz.querySelector('#qg-grupo-voz').remove();
        } else {
            raiz.querySelector('#qg-ler').addEventListener('click', falar);
            raiz.querySelector('#qg-parar').addEventListener('click', pararFala);
        }

        acompanharAviso(raiz);
        atalhos();
        montarVLibras();
    }

    function atalhos() {
        var pares = [
            ['2', document.querySelector('nav')],
            ['3', document.querySelector('input[type="search"], #cgt-busca, [role="search"] input')],
            ['4', document.querySelector('footer')]
        ];
        for (var i = 0; i < pares.length; i++) {
            var tecla = pares[i][0], el = pares[i][1];
            if (!el || el.hasAttribute('accesskey')) continue;
            el.setAttribute('accesskey', tecla);
            if (!el.hasAttribute('tabindex') && !/^(A|INPUT|BUTTON|SELECT|TEXTAREA)$/.test(el.tagName)) {
                el.setAttribute('tabindex', '-1');
            }
        }
    }

    function acompanharAviso(raiz) {
        var aviso = document.getElementById('cgt-aviso-cookies');
        if (!aviso || !window.MutationObserver) return;
        var medir = function () {
            raiz.style.setProperty('--qg-piso', (aviso.offsetHeight + 12) + 'px');
        };
        medir();
        window.addEventListener('resize', medir);
        var obs = new MutationObserver(function () {
            if (document.body.contains(aviso)) return;
            raiz.style.setProperty('--qg-piso', '0px');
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
