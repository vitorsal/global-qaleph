(function () {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);
    const langAtual = () => (window.CGT_I18N && window.CGT_I18N.idioma()) || 'pt-BR';

    // Cards de distribuição da D6 (países e tipos de produção). A nota, a situação
    // da rede, a evolução anual e as tabelas ficam no bloco D6 de controllers/dimensao.js,
    // que também posiciona este conteúdo (#prd-row-distribuicao) na página e avisa
    // o recorte de IES pelo evento "cgt:d6-recorte".

    const SUBTIPO_ROTULOS = {
        artigo: tr('Artigos'),
        livro: tr('Livros'),
        capitulo: tr('Capítulos de livro'),
        anais: tr('Trabalhos em anais'),
        tese: tr('Teses'),
        dissertacao: tr('Dissertações'),
        patente: tr('Patentes'),
        software: tr('Softwares'),
        produto_tecnologico: tr('Produtos tecnológicos'),
        relatorio_tecnico: tr('Relatórios técnicos'),
        outro: tr('Outros'),
        '': tr('Tipo não informado'),
    };
    const MAX_PAISES = 8;

    const estado = {
        rede: '',
        producoes: [],
        cotasAnexoII: null,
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
        return (Number(n) || 0).toLocaleString(langAtual());
    }

    let nomesRegiao = null;
    function nomePais(cod) {
        const c = String(cod || '').trim();
        if (!/^[A-Za-z]{2}$/.test(c)) return c || tr('Não informado');
        try {
            nomesRegiao = nomesRegiao || new Intl.DisplayNames([langAtual()], { type: 'region' });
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
                + '<span class="sna-barra-trilho" aria-hidden="true"><span class="sna-barra-fill" data-style-w="' + largura.toFixed(1) + '%"></span></span>'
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
            .sort((a, b) => b.qtd - a.qtd || a.label.localeCompare(b.label, langAtual()));

        if (badge) {
            badge.textContent = linhas.length === 1
                ? tr('%{n} país', { n: fmtInt(linhas.length) })
                : tr('%{n} países', { n: fmtInt(linhas.length) });
        }

        if (!linhas.length) {
            host.innerHTML = '<div class="sna-vazio"><strong>' + tr('Nenhum país estrangeiro registrado') + '</strong>'
                + '<span>' + (modo === 'veic'
                    ? tr('Sem produções em veículo internacional no recorte.')
                    : tr('Sem coautoria internacional com país informado no recorte.')) + '</span></div>';
            return;
        }

        const visiveis = linhas.slice(0, MAX_PAISES);
        const resto = linhas.slice(MAX_PAISES);
        const partesMais = [];
        if (resto.length) {
            partesMais.push(resto.length === 1
                ? tr('+ %{n} outro país', { n: fmtInt(resto.length) })
                : tr('+ %{n} outros países', { n: fmtInt(resto.length) }));
        }
        partesMais.push(modo === 'veic'
            ? tr('%{base} de %{total} produções em veículo estrangeiro', { base: fmtInt(base), total: fmtInt(docs.length) })
            : tr('%{base} de %{total} produções com coautor estrangeiro identificado por país · uma produção pode ter vários países', { base: fmtInt(base), total: fmtInt(docs.length) }));

        host.innerHTML = barrasHTML(visiveis, 0)
            + '<p class="sna-mais">' + partesMais.join(' · ') + '</p>';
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

        const nTipos = linhas.filter(l => !l.semTipo).length;
        if (badge) {
            badge.textContent = nTipos === 1
                ? tr('%{n} tipo', { n: fmtInt(nTipos) })
                : tr('%{n} tipos', { n: fmtInt(nTipos) });
        }

        if (!docs.length) {
            host.innerHTML = '<div class="sna-vazio"><strong>' + tr('Nenhuma produção no recorte') + '</strong></div>';
            return;
        }
        host.innerHTML = barrasHTML(linhas, docs.length);
    }

    function renderCotasAnexoII() {
        const sec = document.getElementById('prd-secao-cotas');
        const host = document.getElementById('prd-chart-cotas');
        const badge = document.getElementById('prd-badge-cotas');
        if (!sec || !host) return;
        const c = estado.cotasAnexoII;
        if (!c || !Array.isArray(c.itens) || !c.itens.length) {
            sec.hidden = true;
            return;
        }
        sec.hidden = false;
        if (badge) {
            badge.textContent = tr('Amostra %{a}/%{ta} · Destaques %{d}/%{td}', {
                a: fmtInt(c.total_amostra || 0),
                ta: fmtInt(c.teto_amostra_global || 60),
                d: fmtInt(c.total_destaques || 0),
                td: fmtInt(c.teto_destaques_global || 12),
            });
        }
        const itens = estado.iesFiltro
            ? c.itens.filter(i => estado.iesFiltro.includes(i.instituicao_id))
            : c.itens;
        host.innerHTML = '<div class="tb-wrap"><table class="tb-tabela"><thead><tr>'
            + '<th>' + esc(tr('Tema')) + '</th>'
            + '<th>' + esc(tr('IES')) + '</th>'
            + '<th class="tb-num">' + esc(tr('Amostra (máx. 3)')) + '</th>'
            + '<th class="tb-num">' + esc(tr('Destaques')) + '</th>'
            + '</tr></thead><tbody>'
            + itens.slice(0, 12).map(it => '<tr>'
                + '<td>' + esc(it.tema_nome || it.tema_id || '—') + '</td>'
                + '<td>' + esc(it.instituicao_id || '—') + '</td>'
                + '<td class="tb-num">' + esc(String(it.qtd_amostra || 0)) + ' / 3'
                  + (it.excede_cota_tema_ies ? ' <span class="tb-badge tb-danger">' + esc(tr('Excede')) + '</span>' : '') + '</td>'
                + '<td class="tb-num">' + esc(String(it.qtd_destaques || 0)) + '</td>'
              + '</tr>').join('')
            + '</tbody></table></div>';
    }

    function renderTudo() {
        const row = document.getElementById('prd-row-distribuicao');
        if (row) row.hidden = !estado.producoes.length && !(estado.cotasAnexoII && estado.cotasAnexoII.itens && estado.cotasAnexoII.itens.length);
        renderCotasAnexoII();
        if (!estado.producoes.length) return;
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
        const [resp, respCotas] = await Promise.all([
            fetch('/api/producoes/' + encodeURIComponent(rede || '') + qs, { headers, credentials: 'include' }),
            fetch('/api/producoes/' + encodeURIComponent(rede || '') + '/cotas-anexo-ii' + qs, { headers, credentials: 'include' }).catch(() => null),
        ]);
        if (resp && resp.ok) {
            const lista = await resp.json().catch(() => []);
            if (Array.isArray(lista)) estado.producoes = lista.map(normalizarDoc);
        }
        if (respCotas && respCotas.ok) {
            estado.cotasAnexoII = await respCotas.json().catch(() => null);
        }
        renderTudo();
    }

    async function carregarCotas(rede) {
        if (!rede) return;
        const token = localStorage.getItem('cgt_token');
        const headers = token ? { Authorization: 'Bearer ' + token } : {};
        const qs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
            ? window.CGT_FILTROS_GLOBAIS.queryString()
            : '';
        const respCotas = await fetch('/api/producoes/' + encodeURIComponent(rede) + '/cotas-anexo-ii' + qs, { headers, credentials: 'include' }).catch(() => null);
        if (respCotas && respCotas.ok) {
            estado.cotasAnexoII = await respCotas.json().catch(() => null);
            renderTudo();
        }
    }

    if (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.aoMudar === 'function') {
        window.CGT_FILTROS_GLOBAIS.aoMudar(() => { if (estado.rede) carregarLista(estado.rede); });
    }

    window.CGT_ATUALIZAR_PRODUCAO = function (dados) {
        const d = dados || {};
        estado.rede = d.rede || (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || (window.CGT && window.CGT.REDE) || '';
        estado.producoes = (Array.isArray(d.producao_cientifica) ? d.producao_cientifica : []).map(normalizarDoc);
        ligarEventos();
        renderTudo();
        if (!estado.producoes.length) {
            carregarLista(estado.rede).catch(err => {
                console.warn('[CGT] Erro ao carregar produções da D6:', err);
            });
        } else if (!estado.cotasAnexoII) {
            carregarCotas(estado.rede).catch(() => {});
        }
    };
})();
