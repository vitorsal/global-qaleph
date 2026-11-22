/**
 * filtros-globais.js — Motor compartilhado de filtros cruzados (IES, Tema Estratégico, Ano/Período).
 *
 * Comportamento unificado:
 * - Nas telas que já possuem barra retrátil no cabeçalho (`.cg-filtros-retravel` / `#sna-filtros-bar`),
 *   incorpora os filtros globais (IES, Tema, Ano) diretamente nessa barra fininha colada ao header,
 *   conectando-se ao botão "Filtros" existente no topbar (`.cg-filtros-toggle-btn`).
 * - Nas telas sem barra própria (Painel Geral, Relatórios), injeta o botão "Filtros" no topbar
 *   (`.cgt-topbar-acoes`) e monta a barra retrátil fininha colada ao header (recolhida por padrão).
 */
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
        return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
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
        if (document.getElementById('cg-filtros-globais-css')) return;
        const st = document.createElement('style');
        st.id = 'cg-filtros-globais-css';
        st.textContent = [
            '/* Barra retrátil fininha colada ao header */',
            '.cg-filtros-retravel:not(.cg-filtros-aberta):not(.sna-filtros-aberta) {',
            '  min-height: 0 !important; max-height: 0 !important; overflow: hidden !important; opacity: 0 !important;',
            '  padding-top: 0 !important; padding-bottom: 0 !important; margin-top: 0 !important; margin-bottom: 0 !important;',
            '  border-bottom: none !important; pointer-events: none !important;',
            '  transition: max-height 0.25s ease, opacity 0.2s ease, padding 0.25s ease, margin 0.25s ease;',
            '}',
            '.cg-filtros-toggle-btn {',
            '  height: 32px; padding: 0 12px; display: inline-flex; align-items: center; gap: 6px;',
            '  font-size: var(--fs-sm); font-weight: 600; font-family: inherit; border-radius: 6px;',
            '  border: 1px solid #cbd5e1; background: #ffffff; color: #334155; cursor: pointer;',
            '  white-space: nowrap; flex-shrink: 0;',
            '}',
            '.cg-filtros-toggle-btn:hover { background: #f8fafc; border-color: #94a3b8; }',
            '.cg-filtros-toggle-btn.cg-toggle-ativo { background: #0f172a; border-color: #0f172a; color: #ffffff; }',
            '.cg-filtros-toggle-icon { width: 14px; height: 14px; flex-shrink: 0; }',
            '.cg-filtros-badge {',
            '  display: inline-flex; align-items: center; justify-content: center;',
            '  min-width: 17px; height: 17px; padding: 0 5px; border-radius: 999px;',
            '  background: #3b82f6; color: #fff; font-size: var(--fs-xs); font-weight: 700;',
            '}',
            '.cg-fg-slim {',
            '  display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-start !important; gap: 8px;',
            '  width: 100% !important; max-width: 100% !important; box-sizing: border-box !important;',
            '  margin-left: 0 !important; margin-right: 0 !important;',
            '  padding-left: 16px !important; padding-right: 16px !important;',
            '  background: var(--cor-superficie, #ffffff);',
            '  border-radius: 0 !important;',
            '  border-left: none !important; border-right: none !important; border-top: none !important;',
            '  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);',
            '}',
            '.cg-fg-slim.cg-filtros-retravel.cg-filtros-aberta,',
            '.cg-fg-slim.sna-filtros-aberta {',
            '  display: flex !important;',
            '  position: relative !important; top: auto !important; z-index: 20;',
            '  height: auto !important;',
            '  min-height: 44px !important;',
            '  max-height: 160px !important;',
            '  overflow: visible !important;',
            '  padding-top: 7px !important;',
            '  padding-bottom: 7px !important;',
            '  padding-left: 24px !important; padding-right: 24px !important;',
            '  margin-top: 0 !important;',
            '  margin-bottom: 0 !important;',
            '  border-bottom: 1px solid var(--cor-borda, #e2e8f0) !important;',
            '  opacity: 1 !important;',
            '  pointer-events: auto !important;',
            '}',
            '.cg-fg-slim .cv-filtros-row,',
            '.cg-fg-slim .coop-filtros-controles,',
            '.cg-fg-slim .pa-filtros,',
            '.cg-fg-slim .tl-filtros {',
            '  display: flex !important; flex-wrap: wrap !important; align-items: center !important; justify-content: flex-start !important;',
            '  gap: 8px !important; width: 100% !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important;',
            '}',
            '.cg-fg-slim .cv-filtro-grupo,',
            '.cg-fg-slim .coop-filtro-grupo,',
            '.cg-fg-slim .pa-filtro-grupo,',
            '.cg-fg-slim .pa-filtro-item {',
            '  display: inline-flex !important; flex-direction: row !important; align-items: center !important;',
            '  gap: 6px !important; margin: 0 !important; flex: 0 1 auto !important;',
            '}',
            '.cg-fg-slim .cv-filtro-grupo > label,',
            '.cg-fg-slim .coop-filtro-grupo > label,',
            '.cg-fg-slim .pa-filtro-grupo > label,',
            '.cg-fg-slim .pa-filtro-item > label,',
            '.cg-fg-slim .d6-filtro-label {',
            '  display: none !important;',
            '}',
            '.cg-fg-slim select,',
            '.cg-fg-slim .cg-fg-select {',
            '  height: 30px !important; min-height: 30px !important; max-width: 210px;',
            '  padding: 0 24px 0 10px !important; border-radius: 6px !important;',
            '  border: 1px solid var(--cor-borda, #cbd5e1) !important;',
            '  background: var(--cor-fundo, #f8fafc) !important; color: var(--cor-texto, #0f172a) !important;',
            '  font-size: var(--fs-sm) !important; font-family: inherit; cursor: pointer;',
            '}',
            '.cg-fg-slim .cv-filtros-acoes,',
            '.cg-fg-slim .coop-filtros-ativos-wrap {',
            '  margin-left: auto !important; display: inline-flex !important; align-items: center !important; gap: 6px !important;',
            '}',
            '.cg-fg-slim .cg-fg-btn,',
            '.cg-fg-slim .cv-btn-limpar,',
            '.cg-fg-slim .coop-btn-limpar,',
            '.cg-fg-slim .pa-btn-limpar {',
            '  height: 30px !important; padding: 0 10px !important; border-radius: 6px !important;',
            '  font-size: var(--fs-sm) !important; font-weight: 600 !important; white-space: nowrap !important;',
            '  border: 1px solid var(--cor-borda, #cbd5e1) !important; background: transparent !important;',
            '  color: var(--cor-texto, #334155) !important; cursor: pointer;',
            '  display: inline-flex; align-items: center; gap: 5px;',
            '}',
            '.cg-fg-slim .cg-fg-btn:hover:not(:disabled) { background: var(--cor-fundo, #f1f5f9) !important; }',
            '@media print { .cg-fg-slim { display: none !important; } }',
        ].join('\n');
        document.head.appendChild(st);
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
        if (iesSet.size === 0 && rede === 'gaia') {
            ['UFG', 'IF Goiano', 'URCA', 'UFRRJ', 'UNIFESP', 'UNISC'].forEach(function (s) { iesSet.add(s); });
        }
        ESTADO.iesLista = Array.from(iesSet);

        const temas = [];
        if (resTemas && resTemas.ok) {
            const tData = await resTemas.json().catch(() => []);
            if (Array.isArray(tData)) {
                tData.forEach(function (t) {
                    const nome = t && (t.nome || t.titulo);
                    if (nome && String(nome).trim()) temas.push(String(nome).trim());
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
                return '<option value="' + esc(t) + '">' + esc(t) + '</option>';
            }).join('');
            selTema.value = atual;
        }
    }

    function atualizarUI() {
        const count = [ESTADO.ies, ESTADO.tema_id, ESTADO.ano].filter(Boolean).length;

        const barPropria = document.getElementById('cg-filtros-globais-bar');
        const btnProprio = document.getElementById('cg-filtros-toggle');
        if (barPropria) {
            barPropria.classList.toggle('cg-filtros-aberta', ESTADO.aberto);
            barPropria.setAttribute('aria-hidden', ESTADO.aberto ? 'false' : 'true');
        }
        if (btnProprio) {
            const badge = btnProprio.querySelector('.cg-filtros-badge');
            if (badge) {
                if (count > 0) {
                    badge.textContent = String(count);
                    badge.removeAttribute('hidden');
                } else {
                    badge.textContent = '';
                    badge.setAttribute('hidden', '');
                }
            }
            btnProprio.classList.toggle('cg-toggle-ativo', count > 0);
            btnProprio.setAttribute('aria-expanded', ESTADO.aberto ? 'true' : 'false');
        }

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

    function injetarBotaoTopbar() {
        if (document.getElementById('cg-filtros-toggle')) return;
        const topbarAcoes = document.querySelector('.cgt-topbar-acoes');
        if (!topbarAcoes) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'cg-filtros-toggle';
        btn.className = 'cg-filtros-toggle-btn';
        btn.setAttribute('aria-controls', 'cg-filtros-globais-bar');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('title', tr('Mostrar ou ocultar filtros'));
        btn.innerHTML =
            '<svg class="cg-filtros-toggle-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor"'
            + ' stroke-width="1.75" stroke-linecap="round" aria-hidden="true">'
            + '<path d="M2 4h12"/><path d="M5 8h6"/><path d="M7 12h2"/>'
            + '</svg>'
            + '<span>' + esc(tr('Filtros')) + '</span>'
            + '<span class="cg-filtros-badge" hidden role="status" aria-atomic="true"></span>';

        btn.addEventListener('click', function () {
            ESTADO.aberto = !ESTADO.aberto;
            atualizarUI();
        });

        topbarAcoes.prepend(btn);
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
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', autoIniciar);
    } else {
        autoIniciar();
    }
})();
