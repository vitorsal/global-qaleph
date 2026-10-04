/* ============================================================
 * acessibilidade.js — VLibras, barra de recursos e atalhos, em toda tela.
 *
 * O sistema atende uma universidade federal, e até aqui não tinha nada:
 * nenhum VLibras, nenhum alto contraste, nenhum link de pular para o
 * conteúdo. Isso não é só lacuna de produto — a LBI (Lei 13.146/2015,
 * art. 63) e o Decreto 5.296/2004 (art. 47) obrigam, e o e-MAG 3.1 é o
 * modelo que uma auditoria federal usa para conferir.
 *
 * O QUE ESTE ARQUIVO É, E O QUE NÃO É.
 *
 * Ele entrega a camada que se vê: tradução para Libras, alto contraste,
 * tamanho de fonte, destaque de link, leitura em voz alta e os atalhos do
 * e-MAG. Nada disso atende pessoa cega — quem não enxerga usa leitor de
 * tela próprio (NVDA, JAWS, VoiceOver), e o que serve a ela é rótulo em
 * campo, alt em imagem e HTML semântico, que moram no resto do código e
 * não aqui. A leitura em voz deste arquivo serve a baixa visão, dislexia e
 * baixa escolaridade, que são público diferente e igualmente real.
 *
 * POR QUE ARQUIVO PRÓPRIO, E NÃO DENTRO DO nav.js.
 *
 * O nav.js monta a moldura em dezessete telas. São vinte e duas, e as
 * cinco que faltam incluem a porta pública, a política de privacidade e os
 * termos — justamente as que uma auditoria alcança sem login. Acessibilidade
 * que só existe depois do login não é acessibilidade.
 *
 * ONDE O BOTÃO FICA, E POR QUÊ À ESQUERDA.
 *
 * O rodapé já está lotado: a faixa de cookies é `position: fixed` de
 * largura inteira em `bottom: 16px`, e o botão de suporte disputa o mesmo
 * canto direito. O VLibras ancora à direita por padrão. Sobrou a esquerda,
 * e é onde este botão mora. O recuo acima da faixa de cookies reusa a mesma
 * medida que o suporte.js já faz — dois cálculos diferentes para o mesmo
 * rodapé divergiriam no primeiro ajuste.
 * ============================================================ */
(function () {
    'use strict';

    var CHAVE = 'qg-acessibilidade';

    /* ---------- Preferências ----------
     * Guardadas em chave própria, e não na `daf-theme` do theme.js: alto
     * contraste e modo escuro são estados diferentes. Quem usa alto
     * contraste por necessidade não quer perdê-lo ao trocar o tema, e quem
     * troca o tema não quer ganhar alto contraste sem pedir.
     */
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
            /* modo privado, cota cheia: a preferência se perde, a página não */
        }
    }

    var prefs = lerPrefs();

    /* ---------- Aplicação, antes do paint ----------
     * Roda na hora em que o arquivo é lido, e não no DOMContentLoaded: o
     * `documentElement` já existe durante o parse, e aplicar depois faria a
     * página piscar sem contraste antes de ganhá-lo. É o mesmo motivo pelo
     * qual o theme.js aplica a classe `darkmode` no topo do arquivo.
     */
    function aplicar() {
        var raiz = document.documentElement;
        raiz.classList.toggle('qg-alto-contraste', !!prefs.contraste);
        raiz.classList.toggle('qg-links-destacados', !!prefs.links);
        // `zoom` e não `font-size`: o sistema dimensiona em px, então mexer
        // na raiz não escalaria quase nada. `zoom` aumenta a página inteira,
        // que é o que quem tem baixa visão pede quando aperta A+.
        raiz.style.zoom = prefs.zoom ? String(prefs.zoom) : '';
    }

    aplicar();

    /* ---------- Estilos ----------
     * Injetados por JS, e não num .css: as duas páginas jurídicas não
     * carregam o style-global.css, e um segundo <link> em vinte e duas
     * páginas é mais lugar para esquecer do que uma string aqui.
     *
     * A classe `.sr-only` NÃO está aqui de propósito — ela mora nos dois
     * CSS de <head>, porque um `<h1 class="sr-only">` definido só por JS
     * aparece na tela até o script rodar.
     */
    var CSS = [
        /* --- Link de pular, o primeiro foco da página --- */
        '.qg-pular{position:absolute;left:8px;top:-100px;z-index:100000;',
        'background:#000;color:#fff;padding:12px 18px;border-radius:0 0 6px 6px;',
        'font:600 14px/1.2 system-ui,sans-serif;text-decoration:none;',
        'transition:top .15s ease}',
        '.qg-pular:focus{top:0;outline:3px solid #ff0;outline-offset:2px}',

        /* --- Botão e painel --- */
        '.qg-raiz{--qg-piso:0px;position:fixed;left:16px;bottom:calc(16px + var(--qg-piso));',
        'z-index:9998;font:400 14px/1.5 system-ui,sans-serif;',
        'transition:left .2s ease}',
        /* Nas telas com barra lateral, o botao passa a ser ancorado NELA.
         *
         * Em `left: 16px` ele caia' exatamente sobre a assinatura no pe' da
         * barra — 16..64 contra 12..202 — e escondia o comeco de "Qaleph
         * Tecnologia" e do endereco de suporte. Nao havia como resolver dentro
         * da barra: o texto vai ate' 202 e ela acaba em 220, dezoito pixels
         * para um botao de quarenta e oito.
         *
         * A conta usa a MESMA variavel que da' largura a barra, entao o botao
         * segue os tres estados sozinho: 220+16 aberta, 64+16 recolhida, e
         * 0+16 abaixo de 900px, onde a barra vira faixa horizontal no topo e o
         * canto inferior esquerdo volta a ser dele. Um numero cravado aqui
         * erraria em dois desses tres. */
        'body.has-cg-sidebar .qg-raiz{left:calc(var(--cg-sidebar-width, 0px) + 16px)}',
        '.qg-botao{width:48px;height:48px;border-radius:50%;border:2px solid #fff;',
        'background:#1a4d8f;color:#fff;cursor:pointer;display:flex;align-items:center;',
        'justify-content:center;box-shadow:0 2px 10px rgba(0,0,0,.3);font-size:22px;',
        'line-height:1;padding:0}',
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

        /* --- Alto contraste ---
         * Seletor amplo com !important porque dois terços das cores do tema
         * escuro deste projeto são literais (#hex) dentro de ~460 regras
         * `html.darkmode`, e não tokens. Redefinir as variáveis de :root
         * não alcançaria nada disso, e reescrever as 460 é inviável.
         * É bruto de propósito; as exceções abaixo é que o tornam usável.
         */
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
        // Exceções: imagem, gráfico e o avatar do VLibras perdem o sentido
        // pintados de preto. O globo do hero é <canvas> e entra aqui.
        'html.qg-alto-contraste img,html.qg-alto-contraste canvas,',
        'html.qg-alto-contraste svg,html.qg-alto-contraste video,',
        'html.qg-alto-contraste [vw],html.qg-alto-contraste [vw] *{',
        'background-color:transparent !important;filter:none !important}',
        // O próprio painel precisa continuar legível.
        'html.qg-alto-contraste .qg-painel,html.qg-alto-contraste .qg-painel *{',
        'background-color:#000 !important;color:#fff !important}',

        /* --- Destaque de links --- */
        'html.qg-links-destacados a{text-decoration:underline !important;',
        'font-weight:700 !important;outline:1px dotted currentColor;outline-offset:2px}'
    ].join('');

    function injetarCSS() {
        if (document.getElementById('qg-acessibilidade-css')) return;
        var st = document.createElement('style');
        st.id = 'qg-acessibilidade-css';
        st.textContent = CSS;
        (document.head || document.documentElement).appendChild(st);
    }

    injetarCSS();

    /* ---------- Leitura em voz alta ----------
     * `speechSynthesis` é nativo do navegador: sem plugin, sem custo e sem
     * terceiro. O `Permissions-Policy: microphone=()` do firebase.json não
     * atrapalha — síntese é saída de áudio, não captura.
     */
    function temVoz() {
        return typeof window.speechSynthesis !== 'undefined'
            && typeof window.SpeechSynthesisUtterance !== 'undefined';
    }

    function textoParaLer() {
        // Preferir a seleção: quem marcou um trecho quer aquele trecho.
        var sel = window.getSelection && String(window.getSelection());
        if (sel && sel.trim().length > 1) return sel.trim();
        var alvo = document.getElementById('conteudo') || document.body;
        return (alvo.innerText || alvo.textContent || '').trim();
    }

    function falar() {
        if (!temVoz()) return;
        var s = window.speechSynthesis;
        if (s.speaking && !s.paused) { s.pause(); return; }
        if (s.paused) { s.resume(); return; }
        var texto = textoParaLer();
        if (!texto) return;
        var fala = new window.SpeechSynthesisUtterance(texto);
        fala.lang = 'pt-BR';
        fala.rate = 1;
        var vozes = s.getVoices() || [];
        for (var i = 0; i < vozes.length; i++) {
            if (/pt[-_]?BR/i.test(vozes[i].lang)) { fala.voice = vozes[i]; break; }
        }
        s.cancel();
        s.speak(fala);
    }

    function pararFala() {
        if (temVoz()) window.speechSynthesis.cancel();
    }

    // A leitura não deve sobreviver à saída da página.
    window.addEventListener('beforeunload', pararFala);

    /* ---------- VLibras ----------
     * Widget oficial do gov.br (projeto do LAViD/UFPB). Gratuito e é o que
     * uma auditoria federal espera encontrar. Carrega sozinho no canto
     * direito, que é o lado deixado livre de propósito por este arquivo.
     *
     * Falha em silêncio: se vlibras.gov.br sair do ar ou mudar o contrato do
     * script, a página continua inteira e sem erro estourado na cara de quem
     * está usando o sistema.
     */
    function montarVLibras() {
        if (document.querySelector('[vw]')) return;
        // Dentro de um quadro de outro site (a porta de entrada embutida no
        // site Weby da rede, que já tem o VLibras do gov.br), um segundo
        // avatar no mesmo canto seria dois botões iguais empilhados. O site
        // de fora responde por ele; o resto da barra (contraste, texto, voz)
        // continua, porque age só sobre esta página.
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

    /* ---------- Painel ---------- */
    function montar() {
        if (document.getElementById('qg-raiz')) return;
        if (!document.body) return;

        /* O link de pular precisa ser o PRIMEIRO foco tabulável da página,
         * então entra no começo do body. */
        if (!document.getElementById('qg-pular')) {
            var pular = document.createElement('a');
            pular.id = 'qg-pular';
            pular.className = 'qg-pular';
            pular.href = '#conteudo';
            pular.accessKey = '1';
            pular.textContent = 'Pular para o conteúdo';
            // Só mudar o hash não basta em vários leitores de tela: o alvo
            // precisa ser focável para o foco realmente ir parar nele.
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
            + '<h2 id="qg-titulo">Acessibilidade</h2>'

            + '<div class="qg-grupo"><span class="qg-rot" id="qg-r-contraste">Contraste</span>'
            + '<div class="qg-linha" role="group" aria-labelledby="qg-r-contraste">'
            + '<button type="button" class="qg-acao" id="qg-contraste"'
            + ' aria-pressed="false">Alto contraste</button></div></div>'

            + '<div class="qg-grupo"><span class="qg-rot" id="qg-r-fonte">Tamanho do texto</span>'
            + '<div class="qg-linha" role="group" aria-labelledby="qg-r-fonte">'
            + '<button type="button" class="qg-acao" id="qg-menor" aria-label="Diminuir o texto">A-</button>'
            + '<button type="button" class="qg-acao" id="qg-normal" aria-label="Tamanho normal">A</button>'
            + '<button type="button" class="qg-acao" id="qg-maior" aria-label="Aumentar o texto">A+</button>'
            + '</div></div>'

            + '<div class="qg-grupo"><span class="qg-rot" id="qg-r-links">Links</span>'
            + '<div class="qg-linha" role="group" aria-labelledby="qg-r-links">'
            + '<button type="button" class="qg-acao" id="qg-links"'
            + ' aria-pressed="false">Destacar links</button></div></div>'

            + '<div class="qg-grupo" id="qg-grupo-voz">'
            + '<span class="qg-rot" id="qg-r-voz">Leitura em voz alta</span>'
            + '<div class="qg-linha" role="group" aria-labelledby="qg-r-voz">'
            + '<button type="button" class="qg-acao" id="qg-ler">Ouvir</button>'
            + '<button type="button" class="qg-acao" id="qg-parar">Parar</button>'
            + '</div></div>'

            + '<button type="button" class="qg-fechar" id="qg-fechar">Fechar</button>'
            + '</div>'
            + '<button type="button" class="qg-botao" id="qg-botao"'
            + ' aria-expanded="false" aria-controls="qg-painel"'
            + ' title="Recursos de acessibilidade"'
            + ' aria-label="Recursos de acessibilidade">'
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

        // Esc fecha: é o que se espera de qualquer painel, e sem isso quem
        // navega por teclado escolhe entre tabular o painel inteiro ou pegar
        // o mouse.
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

        function zoom(valor) {
            // Teto em 1.6: acima disso as tabelas do sistema quebram em
            // coluna ilegível, e recurso de acessibilidade que inutiliza a
            // tela não ajudou ninguém.
            prefs.zoom = Math.min(1.6, Math.max(1, valor));
            if (prefs.zoom === 1) delete prefs.zoom;
            gravarPrefs(prefs); aplicar();
        }

        raiz.querySelector('#qg-maior').addEventListener('click', function () {
            zoom((prefs.zoom || 1) + 0.15);
        });
        raiz.querySelector('#qg-menor').addEventListener('click', function () {
            zoom((prefs.zoom || 1) - 0.15);
        });
        raiz.querySelector('#qg-normal').addEventListener('click', function () {
            zoom(1);
        });

        // Navegador sem síntese de voz: o grupo sai, em vez de ficar ali
        // como botão que não faz nada.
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

    /**
     * Atalhos de teclado do e-MAG: 1 conteúdo, 2 menu, 3 busca, 4 rodapé.
     *
     * Atribuídos por JS, e não escritos no HTML, por dois motivos. O menu de
     * dezessete telas nasce do nav.js DEPOIS destas páginas serem escritas,
     * então não há onde pôr o atributo à mão. E marcar só o que existe evita
     * anunciar na página de acessibilidade um atalho que em metade das telas
     * não levaria a lugar nenhum.
     *
     * O alvo ganha `tabindex="-1"` porque landmark não é focável por natureza:
     * sem isso o accesskey rola a página mas deixa o foco do teclado para
     * trás, e o Tab seguinte recomeça do início.
     */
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

    /**
     * O botão sobe enquanto o aviso de armazenamento estiver na tela.
     *
     * Mesma situação que o suporte.js já resolve do outro lado do rodapé: a
     * faixa é `position: fixed` em `bottom: 16px` e ocupa a largura toda em
     * tela estreita. A medida é a altura dela mais uma folga.
     */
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
