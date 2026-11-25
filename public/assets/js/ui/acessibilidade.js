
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
        if (typeof window.requestIdleCallback === 'function') {
            window.requestIdleCallback(montarVLibras, { timeout: 2500 });
        } else {
            setTimeout(montarVLibras, 1500);
        }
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
