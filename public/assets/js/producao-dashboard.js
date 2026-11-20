(function () {
    'use strict';

    // Cards de distribuição da D6 (países e tipos de produção). A nota, a situação
    // da rede, a evolução anual e as tabelas ficam no bloco D6 de controllers/dimensao.js,
    // que também posiciona este conteúdo (#prd-row-distribuicao) na página e avisa
    // o recorte de IES pelo evento "cgt:d6-recorte".

    const SUBTIPO_ROTULOS = {
        artigo: 'Artigos',
        livro: 'Livros',
        capitulo: 'Capítulos de livro',
        anais: 'Trabalhos em anais',
        tese: 'Teses',
        dissertacao: 'Dissertações',
        patente: 'Patentes',
        software: 'Softwares',
        produto_tecnologico: 'Produtos tecnológicos',
        relatorio_tecnico: 'Relatórios técnicos',
        outro: 'Outros',
        '': 'Tipo não informado',
    };
    const MAX_PAISES = 8;

    const estado = {
        rede: 'gaia',
        producoes: [],
        modoPaises: 'coaut',
        iesFiltro: null, // null = rede inteira; array de siglas quando há recorte
    };

    function esc(v) {
        if (v == null) return '';
        return String(v)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function fmtInt(n) {
        return (Number(n) || 0).toLocaleString('pt-BR');
    }

    let nomesRegiao = null;
    function nomePais(cod) {
        const c = String(cod || '').trim();
        if (!/^[A-Za-z]{2}$/.test(c)) return c || 'Não informado';
        try {
            nomesRegiao = nomesRegiao || new Intl.DisplayNames(['pt-BR'], { type: 'region' });
            return nomesRegiao.of(c.toUpperCase()) || c;
        } catch (e) {
            return c;
        }
    }

    function normalizarDoc(item) {
        const d = (item && item.dados) ? item.dados : (item || {});
        const paises = Array.isArray(d.paises_coautores)
            ? d.paises_coautores
            : (typeof d.paises_coautores === 'string' && d.paises_coautores.trim()
                ? d.paises_coautores.split(/[,;]+/)
                : []);
        return {
            instituicao_id: d.instituicao_id || d.ies || '',
            subtipo: String(d.subtipo || '').toLowerCase().trim(),
            is_veiculo_internacional: d.is_veiculo_internacional === true,
            pais_veiculo: String(d.pais_veiculo || '').trim().toUpperCase(),
            paises_estrangeiros: Array.from(new Set(paises.map(s => String(s).trim().toUpperCase())
                .filter(p => p && p !== 'BR' && p !== 'BRASIL'))),
        };
    }

    function recorte() {
        if (!estado.iesFiltro) return estado.producoes;
        return estado.producoes.filter(p => estado.iesFiltro.includes(p.instituicao_id));
    }

    function barrasHTML(linhas, total) {
        const max = Math.max(1, ...linhas.map(l => l.qtd));
        return '<ul class="sna-barras" role="list">' + linhas.map(l => {
            const largura = l.qtd > 0 ? Math.max(2, (l.qtd / max) * 100) : 0;
            const pct = total ? Math.round((l.qtd / total) * 100) + '%' : '';
            return '<li class="sna-barra is-estatica" title="' + esc(l.label + ': ' + fmtInt(l.qtd) + (pct ? ' (' + pct + ')' : '')) + '">'
                + '<span class="sna-barra-nome">' + esc(l.label) + '</span>'
                + '<span class="sna-barra-trilho" aria-hidden="true"><span class="sna-barra-fill" style="width:' + largura.toFixed(1) + '%"></span></span>'
                + '<span class="sna-barra-val">' + fmtInt(l.qtd) + (pct ? '<small>' + pct + '</small>' : '') + '</span>'
                + '</li>';
        }).join('') + '</ul>';
    }

    function renderPaises() {
        const host = document.getElementById('prd-chart-coautoria-paises');
        const badge = document.getElementById('prd-badge-paises');
        if (!host) return;

        const modo = estado.modoPaises;
        document.querySelectorAll('[data-prd-paises]').forEach(btn => {
            const ativo = btn.getAttribute('data-prd-paises') === modo;
            btn.classList.toggle('active', ativo);
            btn.setAttribute('aria-selected', ativo ? 'true' : 'false');
        });

        const docs = recorte();
        const cont = new Map();
        let base = 0;
        docs.forEach(p => {
            const lista = modo === 'veic'
                ? (p.is_veiculo_internacional && p.pais_veiculo ? [p.pais_veiculo] : [])
                : p.paises_estrangeiros;
            if (lista.length) base += 1;
            lista.forEach(c => cont.set(c, (cont.get(c) || 0) + 1));
        });

        const linhas = Array.from(cont.entries())
            .map(([c, n]) => ({ label: nomePais(c), qtd: n }))
            .sort((a, b) => b.qtd - a.qtd || a.label.localeCompare(b.label, 'pt-BR'));

        if (badge) badge.textContent = fmtInt(linhas.length) + (linhas.length === 1 ? ' país' : ' países');

        if (!linhas.length) {
            host.innerHTML = '<div class="sna-vazio"><strong>Nenhum país estrangeiro registrado</strong>'
                + '<span>' + (modo === 'veic' ? 'Sem produções em veículo internacional no recorte.' : 'Sem coautoria internacional com país informado no recorte.') + '</span></div>';
            return;
        }

        const visiveis = linhas.slice(0, MAX_PAISES);
        const resto = linhas.slice(MAX_PAISES);
        host.innerHTML = barrasHTML(visiveis, 0)
            + '<p class="sna-mais">'
            + (resto.length ? '+ ' + resto.length + (resto.length === 1 ? ' outro país · ' : ' outros países · ') : '')
            + fmtInt(base) + ' de ' + fmtInt(docs.length) + ' produções '
            + (modo === 'veic' ? 'em veículo estrangeiro' : 'com coautor estrangeiro identificado por país')
            + (modo === 'coaut' ? ' · uma produção pode ter vários países' : '')
            + '</p>';
    }

    function renderTipos() {
        const host = document.getElementById('prd-chart-tipos');
        const badge = document.getElementById('prd-badge-tipos');
        if (!host) return;

        const docs = recorte();
        const cont = new Map();
        docs.forEach(p => {
            const k = Object.prototype.hasOwnProperty.call(SUBTIPO_ROTULOS, p.subtipo) ? p.subtipo : 'outro';
            cont.set(k, (cont.get(k) || 0) + 1);
        });
        const linhas = Array.from(cont.entries())
            .map(([k, n]) => ({ label: SUBTIPO_ROTULOS[k], qtd: n, semTipo: k === '' }))
            .sort((a, b) => (a.semTipo - b.semTipo) || (b.qtd - a.qtd));

        if (badge) badge.textContent = fmtInt(linhas.filter(l => !l.semTipo).length) + ' tipos';

        if (!docs.length) {
            host.innerHTML = '<div class="sna-vazio"><strong>Nenhuma produção no recorte</strong></div>';
            return;
        }
        host.innerHTML = barrasHTML(linhas, docs.length);
    }

    function renderTudo() {
        renderPaises();
        renderTipos();
    }

    function ligarEventos() {
        document.querySelectorAll('[data-prd-paises]').forEach(btn => {
            if (btn._ligado) return;
            btn._ligado = true;
            btn.addEventListener('click', () => {
                estado.modoPaises = btn.getAttribute('data-prd-paises') === 'veic' ? 'veic' : 'coaut';
                renderPaises();
            });
        });
    }

    document.addEventListener('cgt:d6-recorte', (ev) => {
        const d = (ev && ev.detail) || {};
        if (d.ies && d.ies !== 'REDE') estado.iesFiltro = [d.ies];
        else if (Array.isArray(d.iesTema) && d.iesTema.length) estado.iesFiltro = d.iesTema.slice();
        else estado.iesFiltro = null;
        renderTudo();
    });

    async function carregarLista(rede) {
        const token = localStorage.getItem('cgt_token');
        const headers = token ? { Authorization: 'Bearer ' + token } : {};
        const qs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
            ? window.CGT_FILTROS_GLOBAIS.queryString()
            : '';
        // O controller não carrega `producao_cientifica` nesta dimensão.
        const resp = await fetch('/api/producoes/' + encodeURIComponent(rede || 'gaia') + qs, { headers, credentials: 'include' });
        if (!resp.ok) return;
        const lista = await resp.json().catch(() => []);
        if (Array.isArray(lista)) estado.producoes = lista.map(normalizarDoc);
        renderTudo();
    }

    window.CGT_ATUALIZAR_PRODUCAO = function (dados) {
        const d = dados || {};
        estado.rede = d.rede || (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || (window.CGT && window.CGT.REDE) || 'gaia';
        estado.producoes = (Array.isArray(d.producao_cientifica) ? d.producao_cientifica : []).map(normalizarDoc);
        ligarEventos();
        renderTudo();
        if (!estado.producoes.length) {
            carregarLista(estado.rede).catch(err => {
                console.warn('[CGT] Erro ao carregar produções da D6:', err);
            });
        }
    };
})();
