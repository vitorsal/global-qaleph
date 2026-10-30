/**
 * mapa-cooperacao.js — Integração do Mapa-múndi D3 de Convênios na Dimensão 2 (Cooperação)
 *
 * Exibe o mapa-múndi interativo de parceiros e convênios internacionais diretamente
 * na tela da Dimensão 2 (Cooperação Institucional), unificando visualização analítica
 * e CRUD operacional na mesma página.
 */
(function () {
    'use strict';

    const D3_CDN       = 'https://cdn.jsdelivr.net/npm/d3@7/dist/d3.min.js';
    const TOPOJSON_CDN = 'https://cdn.jsdelivr.net/npm/topojson-client@3/dist/topojson-client.min.js';
    const PAISES_URL   = '/assets/dados/paises.json';
    const PRAZO_MS     = 8000;

    const paisesByIso  = {};
    const paisesByNome = {};

    let mapaApi = null;
    let mapaEmMontagem = null;
    let catalogoOk = false;

    function loadScript(src) {
        return new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = src;
            s.async = false;
            s.onload = () => resolve();
            s.onerror = () => reject(new Error('Falha ao carregar ' + src));
            document.head.appendChild(s);
        });
    }

    function ensureDependencias() {
        return Promise.all([
            window.d3 ? null : loadScript(D3_CDN),
            window.topojson ? null : loadScript(TOPOJSON_CDN),
        ]);
    }

    function comPrazo(promessa, oQue) {
        return new Promise((resolve, reject) => {
            const t = setTimeout(
                () => reject(new Error('Tempo esgotado: ' + oQue)), PRAZO_MS);
            promessa.then(
                v => { clearTimeout(t); resolve(v); },
                e => { clearTimeout(t); reject(e); },
            );
        });
    }

    function chavePais(v) {
        return String(v == null ? '' : v)
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
    }

    async function carregarPaises() {
        if (catalogoOk) return;
        try {
            const resp = await fetch(PAISES_URL, { cache: 'no-cache' });
            if (!resp.ok) throw new Error('HTTP ' + resp.status);
            const json = await resp.json();
            const lista = (json && Array.isArray(json.paises)) ? json.paises : [];
            lista.forEach(p => {
                if (!p || !p.iso3) return;
                paisesByIso[p.iso3] = p;
                paisesByNome[chavePais(p.nome)] = p;
            });
            catalogoOk = Object.keys(paisesByIso).length > 0;
        } catch (e) {
            console.warn('[mapa-cooperacao] aviso ao carregar paises.json:', e);
        }
    }

    function elVazio() {
        return document.getElementById('cv-mapa-vazio');
    }

    function avisoMapa(texto, sobreDesenho) {
        const el = elVazio();
        if (!el) return;
        const host = document.getElementById('cv-mapa-host');
        if (host && el.parentNode !== host) host.appendChild(el);
        el.textContent = texto || '';
        el.style.display       = texto ? 'flex' : 'none';
        el.style.alignItems    = sobreDesenho ? 'flex-end' : '';
        el.style.paddingBottom = sobreDesenho ? '10px' : '';
        el.style.pointerEvents = sobreDesenho ? 'none' : '';
    }

    function comIso3(c) {
        const bruto = String(c.pais == null ? '' : c.pais).trim();
        const achado = paisesByNome[chavePais(bruto)] || paisesByIso[bruto.toUpperCase()];
        const copia = Object.assign({}, c, {
            tipo: (window.CGT && window.CGT.esc) ? window.CGT.esc(c.tipo) : c.tipo
        });
        if (achado) copia.pais_iso3 = achado.iso3;
        return copia;
    }

    async function criarMapaApi() {
        await comPrazo(ensureDependencias(), 'd3/topojson');
        await comPrazo(carregarPaises(), PAISES_URL);

        const mod = await comPrazo(
            import('/assets/js/convenios-mapa.js'), 'convenios-mapa.js');
        return mod.criarMapa({
            host:        document.getElementById('cv-mapa-host'),
            vazioEl:     elVazio(),
            legendaEl:   document.getElementById('cv-mapa-legenda'),
            btnVoltar:   document.getElementById('cv-mapa-voltar'),
            paisAtualEl: document.getElementById('cv-mapa-pais-atual'),
            paisesByIso,
            onPaisClick: () => {},
        });
    }

    async function ensureMapa() {
        if (mapaApi) return mapaApi;
        if (!mapaEmMontagem) mapaEmMontagem = criarMapaApi();
        try {
            mapaApi = await mapaEmMontagem;
        } catch (err) {
            mapaEmMontagem = null;
            throw err;
        }
        return mapaApi;
    }

    async function atualizarMapa(convenios) {
        const host = document.getElementById('cv-mapa-host');
        if (!host) return;

        const docs = Array.isArray(convenios) ? convenios : [];
        if (!docs.length) {
            avisoMapa('Nenhum convênio cadastrado para mapeamento ainda.', false);
            return;
        }

        try {
            const api = await ensureMapa();
            const docsComIso = docs.map(comIso3);
            await api.render(docsComIso);
            const legenda = document.getElementById('cv-mapa-legenda');
            if (legenda) legenda.style.display = 'flex';
            avisoMapa('', false);
        } catch (err) {
            console.error('[mapa-cooperacao] erro ao desenhar mapa:', err);
            avisoMapa('Mapa-múndi indisponível no momento.', false);
        }
    }

    window.CGT_ATUALIZAR_MAPA = atualizarMapa;
})();

