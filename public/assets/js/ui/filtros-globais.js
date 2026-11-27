(function () {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

    const ESTADO = {
        ies: '',
        tema_id: '',
        ano: '',
        aberto: false,
        carregado: false,
        iesLista: [],
        temasLista: [],
    };

    const OUVINTES = new Set();

    const SELETORES_BARRA = [
        '.cg-filtros-retravel',
        '#coop-barra-filtros',
        '#gov-filtros-bar',
        '#ioc-filtros-bar',
        '#casa-filtros-bar',
        '#mob-filtros-bar',
        '#sna-filtros-bar',
        '#d6-filtros-bar',
        '#pa-filtros-bar',
        '#orc-filtros-bar',
    ];

    const IDS_IES = ['cg-filtro-ies', 'coop-filtro-ies', 'gov-filtro-ies', 'ioc-filtro-ies', 'casa-filtro-ies', 'mob-filtro-ies', 'sna-filtro-ies', 'd6-filtro-ies'];
    const IDS_TEMA = ['cg-filtro-tema', 'coop-filtro-tema', 'sna-filtro-tema', 'filtro-tema'];
    const IDS_ANO = ['cg-filtro-ano', 'coop-filtro-ano', 'gov-filtro-ano', 'filtro-exercicio', 'd6-filtro-ano'];

    function obterRede() {
        return (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede()) || '';
    }

    function headersAuth() {
        const token = localStorage.getItem('cgt_token');
        return token ? { 'Authorization': 'Bearer ' + token } : {};
    }

    function esc(v) {
        return window.CGT && typeof window.CGT.esc === 'function'
            ? window.CGT.esc(v)
            : (window.CGT_I18N ? window.CGT_I18N.esc(v) : String(v == null ? '' : v));
    }

    function obter() {
        return {
            ies: ESTADO.ies || '',
            tema_id: ESTADO.tema_id || '',
            ano: ESTADO.ano || '',
        };
    }

    function queryParams(extra) {
        const p = new URLSearchParams();
        if (ESTADO.ies) p.set('ies', ESTADO.ies);
        if (ESTADO.tema_id) p.set('tema_id', ESTADO.tema_id);
        if (ESTADO.ano) p.set('ano', ESTADO.ano);
        if (extra && typeof extra === 'object') {
            Object.keys(extra).forEach(function (k) {
                const v = extra[k];
                if (v !== undefined && v !== null && v !== '') {
                    p.set(k, String(v));
                }
            });
        }
        return p;
    }

    function queryString(extra) {
        const s = queryParams(extra).toString();
        return s ? '?' + s : '';
    }

    function aoMudar(fn) {
        if (typeof fn === 'function') {
            OUVINTES.add(fn);
        }
        return function () {
            OUVINTES.delete(fn);
        };
    }

    function notificar() {
        const atual = obter();
        OUVINTES.forEach(function (fn) {
            try {
                fn(atual);
            } catch (err) {
                console.warn('[CGT_FILTROS_GLOBAIS] erro em ouvinte:', err);
            }
        });
        window.dispatchEvent(new CustomEvent('cgt:filtros-globais', { detail: atual }));
        atualizarUI();
    }

    function encontrarBarraExistente() {
        for (let i = 0; i < SELETORES_BARRA.length; i++) {
            const el = document.querySelector(SELETORES_BARRA[i]);
            if (el && el.id !== 'cg-filtros-globais-bar') return el;
        }
        return null;
    }

    function encontrarPrimeiroPorIds(ids, raiz) {
        const scope = raiz || document;
        for (let i = 0; i < ids.length; i++) {
            const el = scope.querySelector('#' + ids[i]);
            if (el) return el;
        }
        return null;
    }

    function injetarEstilos() {
        // Estilos consolidados em public/assets/css/style-global.css
    }

    async function carregarOpcoes() {
        if (ESTADO.carregado) return;
        const rede = obterRede();
        if (!rede) return;
        const h = headersAuth();

        const [resRede, resTemas] = await Promise.all([
            fetch('/api/redes/' + encodeURIComponent(rede), { headers: h }).catch(() => null),
            fetch('/api/planejamento/' + encodeURIComponent(rede) + '/temas', { headers: h }).catch(() => null),
        ]);

        const iesSet = new Set();
        if (resRede && resRede.ok) {
            const rData = await resRede.json().catch(() => null);
            const lista = (rData && (rData.ies_participantes || rData.ies || rData.instituicoes)) || [];
            if (Array.isArray(lista)) {
                lista.forEach(function (item) {
                    const sigla = typeof item === 'string' ? item : (item && (item.sigla || item.ies || item.nome));
                    if (sigla && String(sigla).trim()) iesSet.add(String(sigla).trim());
                });
            }
        }
        ESTADO.iesLista = Array.from(iesSet);

        const temas = [];
        if (resTemas && resTemas.ok) {
            const tData = await resTemas.json().catch(() => []);
            if (Array.isArray(tData)) {
                tData.forEach(function (t) {
                    const nome = t && (t.nome || t.titulo);
                    const id = t && (t.id || nome);
                    if (nome && String(nome).trim()) {
                        temas.push({ id: String(id).trim(), nome: String(nome).trim() });
                    }
                });
            }
        }
        ESTADO.temasLista = temas;
        ESTADO.carregado = true;
        popularSelectsInjetados();
    }

    function popularSelectsInjetados() {
        const selIes = document.getElementById('cg-filtro-ies');
        const selTema = document.getElementById('cg-filtro-tema');

        if (selIes) {
            const atual = ESTADO.ies;
            selIes.innerHTML = '<option value="">' + esc(tr('Todas as IES')) + '</option>' + ESTADO.iesLista.map(function (s) {
                return '<option value="' + esc(s) + '">' + esc(s) + '</option>';
            }).join('');
            selIes.value = atual;
        }
        if (selTema) {
            const atual = ESTADO.tema_id;
            selTema.innerHTML = '<option value="">' + esc(tr('Todos os Temas')) + '</option>' + ESTADO.temasLista.map(function (t) {
                const id = typeof t === 'string' ? t : t.id;
                const nome = typeof t === 'string' ? t : t.nome;
                return '<option value="' + esc(id) + '">' + esc(nome) + '</option>';
            }).join('');
            const match = ESTADO.temasLista.find(function (t) {
                const id = typeof t === 'string' ? t : t.id;
                const nome = typeof t === 'string' ? t : t.nome;
                return id === atual || nome.toLowerCase() === String(atual || '').toLowerCase();
            });
            selTema.value = match ? (typeof match === 'string' ? match : match.id) : (atual || '');
        }
    }

    function atualizarBotaoToggle(btnIdOrEl, opts) {
        const o = opts || {};
        const btn = typeof btnIdOrEl === 'string' ? document.getElementById(btnIdOrEl) : btnIdOrEl;
        const bar = typeof o.barra === 'string' ? document.getElementById(o.barra) : o.barra;
        const n = Number(o.ativos) || 0;
        const aberto = !!o.aberto;
        const clsBadge = o.classeBadge || '.cg-filtros-badge';
        const clsAtivo = o.classeAtivo || 'cg-toggle-ativo';
        const clsAberta = o.classeAberta || 'cg-filtros-aberta';

        if (bar) {
            bar.classList.toggle(clsAberta, aberto);
            bar.setAttribute('aria-hidden', aberto ? 'false' : 'true');
        }
        if (btn) {
            const badge = btn.querySelector(clsBadge.startsWith('.') ? clsBadge : '.' + clsBadge);
            if (badge) {
                if (n > 0) {
                    badge.textContent = String(n);
                    badge.hidden = false;
                    badge.removeAttribute('hidden');
                    badge.setAttribute('aria-label', n === 1 ? tr('1 filtro ativo') : tr('%{n} filtros ativos', { n: n }));
                } else {
                    badge.textContent = '';
                    badge.hidden = true;
                    badge.setAttribute('hidden', '');
                    badge.removeAttribute('aria-label');
                }
            }
            btn.classList.toggle(clsAtivo, n > 0);
            btn.setAttribute('aria-expanded', aberto ? 'true' : 'false');
        }
    }

    function atualizarUI() {
        const count = [ESTADO.ies, ESTADO.tema_id, ESTADO.ano].filter(Boolean).length;

        atualizarBotaoToggle('cg-filtros-toggle', {
            barra: 'cg-filtros-globais-bar',
            aberto: ESTADO.aberto,
            ativos: count,
        });

        const limparBtn = document.getElementById('cg-filtro-limpar');
        if (limparBtn) {
            limparBtn.disabled = count === 0;
            limparBtn.style.opacity = count === 0 ? '0.55' : '1';
        }
    }

    function criarSelectCompacto(id, ariaLabel, opcoesHtml) {
        const sel = document.createElement('select');
        sel.id = id;
        sel.className = 'cg-fg-select';
        sel.setAttribute('aria-label', ariaLabel);
        sel.innerHTML = opcoesHtml;
        return sel;
    }

    function vincularSelect(sel, campo) {
        if (!sel || sel.dataset.cgFgBound === '1') return;
        sel.dataset.cgFgBound = '1';
        if (ESTADO[campo] && sel.value !== ESTADO[campo]) {
            const existe = Array.from(sel.options).some(function (o) { return o.value === ESTADO[campo]; });
            if (existe) sel.value = ESTADO[campo];
        }
        sel.addEventListener('change', function () {
            ESTADO[campo] = sel.value || '';
            notificar();
        });
    }

    function posicionarAntesDeMain(barra) {
        if (!barra) return;
        const main = document.querySelector('main#conteudo') || document.querySelector('main');
        if (main && main.parentNode) {
            if (barra.parentNode !== main.parentNode || barra.nextElementSibling !== main) {
                main.parentNode.insertBefore(barra, main);
            }
        }
    }

    function incorporarNaBarraExistente(barra) {
        if (!barra) return;
        barra.classList.add('cg-filtros-retravel', 'cg-fg-slim');
        posicionarAntesDeMain(barra);

        const linha = barra.querySelector('.cv-filtros-row, .coop-filtros-controles, .pa-filtros, .tl-filtros') || barra;
        const acoes = barra.querySelector('.cv-filtros-acoes, .coop-filtros-ativos-wrap');
        const anos = [2028, 2027, 2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017];

        // 1. IES
        let selIes = encontrarPrimeiroPorIds(IDS_IES, barra);
        if (!selIes) {
            selIes = criarSelectCompacto('cg-filtro-ies', tr('Filtrar por IES da Rede'), '<option value="">' + esc(tr('Todas as IES')) + '</option>');
            if (acoes) linha.insertBefore(selIes, acoes);
            else linha.appendChild(selIes);
        }
        vincularSelect(selIes, 'ies');

        // 2. Tema Estratégico
        let selTema = encontrarPrimeiroPorIds(IDS_TEMA, barra);
        if (!selTema) {
            selTema = criarSelectCompacto('cg-filtro-tema', tr('Filtrar por Tema Estratégico'), '<option value="">' + esc(tr('Todos os Temas')) + '</option>');
            if (acoes) linha.insertBefore(selTema, acoes);
            else linha.appendChild(selTema);
        }
        vincularSelect(selTema, 'tema_id');

        // 3. Ano / Período
        let selAno = encontrarPrimeiroPorIds(IDS_ANO, barra);
        if (!selAno) {
            const optsAno = '<option value="">' + esc(tr('Todos os anos')) + '</option>' + anos.map(function (a) {
                return '<option value="' + a + '">' + a + '</option>';
            }).join('');
            selAno = criarSelectCompacto('cg-filtro-ano', tr('Filtrar por Ano / Período'), optsAno);
            if (acoes) linha.insertBefore(selAno, acoes);
            else linha.appendChild(selAno);
        }
        vincularSelect(selAno, 'ano');

        // 4. Sincronizar botão Limpar existente
        const btnLimpar = barra.querySelector('.cv-btn-limpar, .coop-btn-limpar, .pa-btn-limpar, [id$="limpar"]');
        if (btnLimpar && btnLimpar.dataset.cgFgBound !== '1') {
            btnLimpar.dataset.cgFgBound = '1';
            btnLimpar.addEventListener('click', function () {
                ESTADO.ies = '';
                ESTADO.tema_id = '';
                ESTADO.ano = '';
                if (selIes) selIes.value = '';
                if (selTema) selTema.value = '';
                if (selAno) selAno.value = '';
                notificar();
            });
        }

        popularSelectsInjetados();
    }

    function criarBotaoToggle(opts) {
        const o = opts || {};
        if (!o.id || document.getElementById(o.id)) return null;
        const topbarAcoes = document.querySelector('.cgt-topbar-acoes');
        if (!topbarAcoes) return null;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = o.id;
        btn.className = o.classeBtn || 'cg-filtros-toggle-btn';
        if (o.controls) btn.setAttribute('aria-controls', o.controls);
        btn.setAttribute('aria-expanded', 'false');
        if (o.title !== false) btn.setAttribute('title', o.title || tr('Mostrar ou ocultar filtros'));
        btn.innerHTML =
            '<svg class="' + esc(o.classeIcone || 'cg-filtros-toggle-icon') + '" viewBox="0 0 16 16" fill="none" stroke="currentColor"'
            + ' stroke-width="1.75" stroke-linecap="round" aria-hidden="true">'
            + '<path d="M2 4h12"/><path d="M5 8h6"/><path d="M7 12h2"/>'
            + '</svg>'
            + '<span>' + esc(tr('Filtros')) + '</span>'
            + '<span class="' + esc(o.classeBadge || 'cg-filtros-badge') + '" hidden role="status" aria-atomic="true"></span>';

        if (typeof o.onClick === 'function') btn.addEventListener('click', o.onClick);
        topbarAcoes.prepend(btn);
        return btn;
    }

    function injetarBotaoTopbar() {
        criarBotaoToggle({
            id: 'cg-filtros-toggle',
            controls: 'cg-filtros-globais-bar',
            onClick: function () {
                ESTADO.aberto = !ESTADO.aberto;
                atualizarUI();
            },
        });
    }

    function montarBarraPropria(alvo) {
        if (document.getElementById('cg-filtros-globais-bar')) return;
        const anos = [2028, 2027, 2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017];

        const bar = document.createElement('section');
        bar.id = 'cg-filtros-globais-bar';
        bar.className = 'cg-filtros-retravel cg-fg-slim';
        bar.setAttribute('role', 'search');
        bar.setAttribute('aria-label', tr('Filtros Cruzados Globais da Rede'));
        bar.setAttribute('aria-hidden', 'true');
        bar.innerHTML = [
            '<div class="cv-filtros-row">',
            '  <select id="cg-filtro-ies" class="cg-fg-select" aria-label="' + esc(tr('Filtrar por IES da Rede')) + '"><option value="">' + esc(tr('Todas as IES')) + '</option></select>',
            '  <select id="cg-filtro-tema" class="cg-fg-select" aria-label="' + esc(tr('Filtrar por Tema Estratégico')) + '"><option value="">' + esc(tr('Todos os Temas')) + '</option></select>',
            '  <select id="cg-filtro-ano" class="cg-fg-select" aria-label="' + esc(tr('Filtrar por Ano ou Período')) + '">',
            '    <option value="">' + esc(tr('Todos os anos')) + '</option>',
            anos.map(function (a) { return '<option value="' + a + '">' + a + '</option>'; }).join(''),
            '  </select>',
            '  <div class="cv-filtros-acoes">',
            '    <button type="button" id="cg-filtro-limpar" class="cg-fg-btn" disabled>',
            '      <i class="fi fi-rr-refresh" aria-hidden="true"></i> ' + esc(tr('Limpar')),
            '    </button>',
            '  </div>',
            '</div>',
        ].join('');

        if (alvo.tagName === 'MAIN' && alvo.parentNode) {
            alvo.parentNode.insertBefore(bar, alvo);
        } else {
            alvo.insertBefore(bar, alvo.firstChild);
        }

        const selIes = document.getElementById('cg-filtro-ies');
        const selTema = document.getElementById('cg-filtro-tema');
        const selAno = document.getElementById('cg-filtro-ano');
        const btnLimpar = document.getElementById('cg-filtro-limpar');

        vincularSelect(selIes, 'ies');
        vincularSelect(selTema, 'tema_id');
        vincularSelect(selAno, 'ano');

        btnLimpar.addEventListener('click', function () {
            ESTADO.ies = '';
            ESTADO.tema_id = '';
            ESTADO.ano = '';
            selIes.value = '';
            selTema.value = '';
            selAno.value = '';
            notificar();
        });

        injetarBotaoTopbar();
        if (!document.getElementById('cg-filtros-toggle')) {
            setTimeout(injetarBotaoTopbar, 150);
        }
        popularSelectsInjetados();
        atualizarUI();
    }

    function sincronizar() {
        injetarEstilos();
        const barraExistente = encontrarBarraExistente();
        if (barraExistente) {
            const propria = document.getElementById('cg-filtros-globais-bar');
            if (propria) propria.remove();
            const toggleProprio = document.getElementById('cg-filtros-toggle');
            if (toggleProprio) toggleProprio.remove();
            incorporarNaBarraExistente(barraExistente);
        } else {
            const alvo = document.querySelector('main#conteudo')
                || document.querySelector('main')
                || document.getElementById('pn-body');
            if (alvo) montarBarraPropria(alvo);
        }
        if (window.CGT_GATE && window.CGT_GATE.pronta) {
            window.CGT_GATE.pronta.then(function (s) { if (s) carregarOpcoes(); });
        } else if (localStorage.getItem('cgt_sessao_ativa') === '1' || localStorage.getItem('cgt_token')) {
            carregarOpcoes();
        }
    }

    function autoIniciar() {
        sincronizar();
        // Caso o dashboard (ex.: D6 Produção) injete a barra retrátil após o carregamento assíncrono:
        if (!encontrarBarraExistente() && window.MutationObserver) {
            const obs = new MutationObserver(function () {
                const barra = encontrarBarraExistente();
                if (barra) {
                    sincronizar();
                    obs.disconnect();
                }
            });
            obs.observe(document.body, { childList: true, subtree: true });
            setTimeout(function () { obs.disconnect(); }, 5000);
        }
    }

    window.CGT_FILTROS_GLOBAIS = {
        obter: obter,
        queryParams: queryParams,
        queryString: queryString,
        aoMudar: aoMudar,
        sincronizar: sincronizar,
        carregarOpcoes: carregarOpcoes,
        criarBotaoToggle: criarBotaoToggle,
        atualizarBotaoToggle: atualizarBotaoToggle,
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', autoIniciar);
    } else {
        autoIniciar();
    }
})();
