(function () {
    'use strict';

    const CATEGORIA_ROTULOS = {
        CIENTIFICA: 'Científica',
        TECNOLOGICA: 'Tecnológica',
        IMPACTO_SOCIEDADE: 'Impacto na Sociedade',
        DIVULGACAO: 'Divulgação',
    };

    const CATEGORIA_CORES = {
        CIENTIFICA: '#1b6b3a',
        TECNOLOGICA: '#2563eb',
        IMPACTO_SOCIEDADE: '#d97706',
        DIVULGACAO: '#7c3aed',
    };

    const estado = {
        rede: 'gaia',
        producoes: [],
        temas: [],
        evolucao: null,
        estatisticas: null,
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

    function normalizarDoc(item) {
        const d = (item && item.dados) ? item.dados : (item || {});
        return {
            id: item.id || d.id || '',
            titulo: d.titulo || '',
            categoria: String(d.categoria || 'CIENTIFICA').toUpperCase(),
            tipo_manual: d.tipo_manual || '',
            fase_projeto: String(d.fase_projeto || 'EXECUCAO_VIGENCIA').toUpperCase(),
            instituicao_id: d.instituicao_id || d.ies || '',
            tema_id: d.tema_id || '',
            possui_credito_capes: d.possui_credito_capes === true,
            registrado_lattes_inpi: d.registrado_lattes_inpi === true,
            is_destaque_impacto: d.is_destaque_impacto === true,
            is_veiculo_internacional: d.is_veiculo_internacional === true,
            pais_veiculo: d.pais_veiculo || '',
            paises_coautores: Array.isArray(d.paises_coautores)
                ? d.paises_coautores
                : (typeof d.paises_coautores === 'string' && d.paises_coautores.trim()
                    ? d.paises_coautores.split(/[,;]+/).map(s => s.trim()).filter(Boolean)
                    : []),
        };
    }

    function renderKPIs() {
        const docs = estado.producoes;
        const est = estado.estatisticas || {};

        const total = typeof est.total_producoes === 'number' ? est.total_producoes : docs.length;
        const destaques = typeof est.total_destaque_impacto === 'number'
            ? est.total_destaque_impacto
            : docs.filter(d => d.is_destaque_impacto).length;
        // Cota de referência do Anexo II: até 3 produções de destaque por tema estratégico
        const numTemas = Math.max(1, estado.temas.length || 4);
        const cotaTotal = numTemas * 3;
        const cotaRestante = Math.max(0, cotaTotal - destaques);

        const execDocs = docs.filter(d => d.fase_projeto === 'EXECUCAO_VIGENCIA');
        const totalExec = typeof est.total_execucao === 'number' ? est.total_execucao : execDocs.length;
        const execComCredito = typeof est.execucao_com_credito_capes === 'number'
            ? est.execucao_com_credito_capes
            : execDocs.filter(d => d.possui_credito_capes).length;
        const pctCredito = typeof est.percentual_credito_capes_execucao === 'number'
            ? Math.round(est.percentual_credito_capes_execucao)
            : (totalExec > 0 ? Math.round((execComCredito / totalExec) * 100) : 0);

        const totalLattes = typeof est.total_registrado_lattes_inpi === 'number'
            ? est.total_registrado_lattes_inpi
            : docs.filter(d => d.registrado_lattes_inpi).length;
        const pctLattes = total > 0 ? Math.round((totalLattes / total) * 100) : 0;

        const elTotal = document.getElementById('prd-kpi-total');
        if (elTotal) {
            elTotal.querySelector('.prd-kpi-val').textContent = fmtInt(total);
            elTotal.querySelector('.prd-kpi-sub').textContent = fmtInt(destaques) + ' em destaque de impacto';
        }

        const elCota = document.getElementById('prd-kpi-cota-restante');
        if (elCota) {
            elCota.querySelector('.prd-kpi-val').textContent = fmtInt(cotaRestante) + ' / ' + fmtInt(cotaTotal);
            elCota.querySelector('.prd-kpi-sub').textContent = fmtInt(destaques) + ' destaques utilizados (' + numTemas + ' temas)';
        }

        const elCred = document.getElementById('prd-kpi-credito-001');
        if (elCred) {
            elCred.querySelector('.prd-kpi-val').textContent = pctCredito + '%';
            elCred.querySelector('.prd-kpi-sub').textContent = fmtInt(execComCredito) + ' de ' + fmtInt(totalExec) + ' na execução';
        }

        const elLattes = document.getElementById('prd-kpi-lattes');
        if (elLattes) {
            elLattes.querySelector('.prd-kpi-val').textContent = fmtInt(totalLattes);
            elLattes.querySelector('.prd-kpi-sub').textContent = pctLattes + '% com registro Lattes / INPI';
        }
    }

    function renderChartEvolucaoAnual() {
        const host = document.getElementById('prd-chart-evolucao-anual');
        const badge = document.getElementById('prd-badge-evolucao');
        if (!host) return;

        const ev = estado.evolucao;
        const serie = (ev && Array.isArray(ev.rede_geral)) ? ev.rede_geral : [];

        if (badge) {
            badge.textContent = serie.length + (serie.length === 1 ? ' ano' : ' anos');
        }

        if (!serie.length) {
            host.innerHTML = '<div class="ioc-loading-box">Série histórica anual ainda não disponível para esta rede.</div>';
            return;
        }

        const maxTotal = Math.max(1, ...serie.map(s => Number(s.total) || 0));
        const dark = document.documentElement.classList.contains('darkmode');
        const gridStroke = dark ? 'rgba(255,255,255,0.08)' : '#e2e8f0';
        const labelFill = dark ? '#94a3b8' : '#64748b';
        const valFill = dark ? '#f1f5f9' : '#0f172a';

        const w = Math.max(360, serie.length * 46 + 40);
        const h = 188;
        const padL = 24, padR = 16, padT = 20, padB = 30;
        const plotW = w - padL - padR;
        const plotH = h - padT - padB;
        const step = plotW / serie.length;
        const barW = Math.min(24, Math.max(10, step * 0.52));

        let svg = '<svg class="prd-svg-chart" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Evolução anual da produção intelectual">';
        [0.25, 0.5, 0.75, 1].forEach(f => {
            const y = padT + plotH * (1 - f);
            svg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + gridStroke + '" stroke-dasharray="3 3" />';
        });

        serie.forEach((it, idx) => {
            const tot = Number(it.total) || 0;
            const coaut = Number(it.coautoria_int) || 0;
            const barH = Math.max(tot > 0 ? 4 : 0, (tot / maxTotal) * plotH);
            const coautH = tot > 0 ? Math.min(barH, (coaut / maxTotal) * plotH) : 0;
            const x = padL + idx * step + (step - barW) / 2;
            const y = padT + plotH - barH;
            const yCoaut = padT + plotH - coautH;

            svg += '<g>';
            svg += '<title>' + esc(it.ano) + ': ' + fmtInt(tot) + ' produções (' + fmtInt(coaut) + ' em coautoria int.)</title>';
            svg += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + barH.toFixed(1) + '" rx="3" fill="#94a3b8" fill-opacity="0.45" />';
            if (coautH > 0) {
                svg += '<rect x="' + x.toFixed(1) + '" y="' + yCoaut.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + coautH.toFixed(1) + '" rx="3" fill="#1b6b3a" />';
            }
            if (tot > 0) {
                svg += '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (y - 4).toFixed(1) + '" text-anchor="middle" font-size="9.5" font-weight="600" fill="' + valFill + '">' + tot + '</text>';
            }
            svg += '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-size="10" fill="' + labelFill + '">' + esc(it.ano) + '</text>';
            svg += '</g>';
        });
        svg += '</svg>';

        const somaTotal = serie.reduce((a, s) => a + (Number(s.total) || 0), 0);
        const somaCoaut = serie.reduce((a, s) => a + (Number(s.coautoria_int) || 0), 0);

        host.innerHTML = '<div class="prd-chart-svg-wrap">' + svg + '</div>'
            + '<div class="gov-infra-foot-neutral"><span class="gov-infra-foot-text">'
            + 'Total na série: ' + fmtInt(somaTotal) + ' produções · ' + fmtInt(somaCoaut) + ' em coautoria internacional (verde).'
            + '</span></div>';
    }

    function renderChartPorCategoria() {
        const host = document.getElementById('prd-chart-por-categoria');
        const badge = document.getElementById('prd-badge-categoria');
        if (!host) return;

        const mapa = {};
        if (estado.estatisticas && estado.estatisticas.por_categoria) {
            Object.entries(estado.estatisticas.por_categoria).forEach(([k, v]) => {
                mapa[String(k).toUpperCase()] = Number(v) || 0;
            });
        } else {
            estado.producoes.forEach(d => {
                mapa[d.categoria] = (mapa[d.categoria] || 0) + 1;
            });
        }

        const itens = Object.entries(mapa)
            .filter(([, v]) => v > 0)
            .sort((a, b) => b[1] - a[1]);

        if (badge) {
            badge.textContent = itens.length + (itens.length === 1 ? ' categoria' : ' categorias');
        }

        if (!itens.length) {
            host.innerHTML = '<div class="ioc-loading-box">Nenhuma produção categorizada ainda.</div>';
            return;
        }

        const total = Math.max(1, itens.reduce((a, [, v]) => a + v, 0));
        const maxVal = Math.max(1, ...itens.map(([, v]) => v));

        const html = itens.map(([cat, qtd]) => {
            const rotulo = CATEGORIA_ROTULOS[cat] || cat;
            const cor = CATEGORIA_CORES[cat] || '#64748b';
            const pctLarg = Math.max(6, Math.round((qtd / maxVal) * 100));
            const pctTotal = Math.round((qtd / total) * 100);
            return '<div class="ioc-bar-row" title="' + esc(rotulo) + ': ' + fmtInt(qtd) + ' (' + pctTotal + '%)">'
                + '<div class="ioc-bar-ies"><span>' + esc(rotulo) + '</span></div>'
                + '<div class="ioc-bar-track">'
                  + '<div class="ioc-bar-fill" style="width:' + pctLarg + '%; background:' + cor + ';"></div>'
                + '</div>'
                + '<div class="ioc-bar-metrics"><strong>' + fmtInt(qtd) + ' (' + pctTotal + '%)</strong></div>'
                + '</div>';
        }).join('');

        host.innerHTML = '<div class="ioc-bars-list">' + html + '</div>';
    }

    function renderChartCoautoriaPaises() {
        const host = document.getElementById('prd-chart-coautoria-paises');
        const badge = document.getElementById('prd-badge-paises');
        if (!host) return;

        const mapa = {};
        estado.producoes.forEach(d => {
            const paises = d.paises_coautores.length
                ? d.paises_coautores
                : (d.pais_veiculo ? [d.pais_veiculo] : []);
            paises.forEach(p => {
                const nome = String(p || '').trim();
                if (!nome) return;
                mapa[nome] = (mapa[nome] || 0) + 1;
            });
        });

        const itens = Object.entries(mapa).sort((a, b) => b[1] - a[1]);
        if (badge) {
            badge.textContent = itens.length + (itens.length === 1 ? ' país' : ' países');
        }

        if (!itens.length) {
            host.innerHTML = '<div class="ioc-loading-box">Nenhum país de coautoria ou veículo registrado ainda.</div>';
            return;
        }

        const top = itens.slice(0, 8);
        const maxVal = Math.max(1, ...top.map(([, v]) => v));

        const html = top.map(([pais, qtd]) => {
            const pctLarg = Math.max(6, Math.round((qtd / maxVal) * 100));
            return '<div class="ioc-bar-row" title="' + esc(pais) + ': ' + fmtInt(qtd) + ' produções">'
                + '<div class="ioc-bar-ies"><span>' + esc(pais) + '</span></div>'
                + '<div class="ioc-bar-track">'
                  + '<div class="ioc-bar-fill" style="width:' + pctLarg + '%; background:#2563eb;"></div>'
                + '</div>'
                + '<div class="ioc-bar-metrics"><strong>' + fmtInt(qtd) + '</strong></div>'
                + '</div>';
        }).join('');

        host.innerHTML = '<div class="ioc-bars-list">' + html + '</div>'
            + (itens.length > 8
                ? '<div class="gov-infra-foot-neutral"><span class="gov-infra-foot-text">Exibindo os 8 principais países de ' + itens.length + ' identificados.</span></div>'
                : '');
    }

    function renderChartCreditoCapes() {
        const host = document.getElementById('prd-chart-credito-capes');
        const badge = document.getElementById('prd-badge-credito');
        if (!host) return;

        const docs = estado.producoes;
        const execDocs = docs.filter(d => d.fase_projeto === 'EXECUCAO_VIGENCIA');
        const diagDocs = docs.filter(d => d.fase_projeto !== 'EXECUCAO_VIGENCIA');

        const execCom = execDocs.filter(d => d.possui_credito_capes).length;
        const execSem = Math.max(0, execDocs.length - execCom);
        const diagCom = diagDocs.filter(d => d.possui_credito_capes).length;

        const pctExec = execDocs.length > 0 ? Math.round((execCom / execDocs.length) * 100) : 0;
        if (badge) {
            badge.textContent = pctExec + '% na execução';
        }

        if (!docs.length) {
            host.innerHTML = '<div class="ioc-loading-box">Nenhuma produção cadastrada para verificar crédito CAPES.</div>';
            return;
        }

        const linhas = [
            { rotulo: 'Execução — Com crédito CAPES', qtd: execCom, cor: '#1b6b3a' },
            { rotulo: 'Execução — Sem crédito CAPES', qtd: execSem, cor: '#dc2626' },
            { rotulo: 'Diagnóstico (2017–2024) — Com crédito', qtd: diagCom, cor: '#64748b' },
        ];
        const maxVal = Math.max(1, ...linhas.map(l => l.qtd));

        const html = linhas.map(l => {
            const pctLarg = l.qtd > 0 ? Math.max(6, Math.round((l.qtd / maxVal) * 100)) : 0;
            return '<div class="ioc-bar-row" title="' + esc(l.rotulo) + ': ' + fmtInt(l.qtd) + '">'
                + '<div class="ioc-bar-ies"><span>' + esc(l.rotulo) + '</span></div>'
                + '<div class="ioc-bar-track">'
                  + '<div class="ioc-bar-fill" style="width:' + pctLarg + '%; background:' + l.cor + ';"></div>'
                + '</div>'
                + '<div class="ioc-bar-metrics"><strong>' + fmtInt(l.qtd) + '</strong></div>'
                + '</div>';
        }).join('');

        host.innerHTML = '<div class="ioc-bars-list">' + html + '</div>'
            + '<div class="gov-infra-foot-neutral"><span class="gov-infra-foot-text">'
            + 'Menção obrigatória à CAPES na fase de execução: ' + fmtInt(execCom) + ' de ' + fmtInt(execDocs.length) + ' produções.'
            + '</span></div>';
    }

    function renderTudo() {
        renderKPIs();
        renderChartEvolucaoAnual();
        renderChartPorCategoria();
        renderChartCoautoriaPaises();
        renderChartCreditoCapes();
    }

    async function carregarRemotos(rede) {
        const token = localStorage.getItem('cgt_token');
        const headers = token ? { Authorization: 'Bearer ' + token } : {};
        const qs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
            ? window.CGT_FILTROS_GLOBAIS.queryString()
            : '';
        const rEnc = encodeURIComponent(rede || 'gaia');

        // O controller não carrega `producao_cientifica` nesta dimensão; sem a
        // lista, os gráficos de Crédito CAPES e Coautoria por País ficavam
        // "sem produções" mesmo com registros na rede.
        const precisaLista = !estado.producoes.length;
        const [respEv, respEst, respLista] = await Promise.allSettled([
            fetch('/api/producoes/' + rEnc + '/evolucao-anual' + qs, { headers, credentials: 'include' }),
            fetch('/api/producoes/' + rEnc + '/estatisticas' + qs, { headers, credentials: 'include' }),
            precisaLista
                ? fetch('/api/producoes/' + rEnc + qs, { headers, credentials: 'include' })
                : Promise.resolve(null),
        ]);

        if (respEv.status === 'fulfilled' && respEv.value.ok) {
            estado.evolucao = await respEv.value.json();
        }
        if (respEst.status === 'fulfilled' && respEst.value.ok) {
            estado.estatisticas = await respEst.value.json();
        }
        if (respLista.status === 'fulfilled' && respLista.value && respLista.value.ok) {
            const lista = await respLista.value.json().catch(() => []);
            if (Array.isArray(lista)) estado.producoes = lista.map(normalizarDoc);
        }
        renderTudo();
    }

    window.CGT_ATUALIZAR_PRODUCAO = function (dados) {
        const d = dados || {};
        estado.rede = d.rede || (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || (window.CGT && window.CGT.REDE) || 'gaia';
        estado.producoes = (Array.isArray(d.producao_cientifica) ? d.producao_cientifica : []).map(normalizarDoc);
        estado.temas = Array.isArray(d.temas) ? d.temas : [];

        renderTudo();
        carregarRemotos(estado.rede).catch(err => {
            console.warn('[CGT] Erro ao carregar métricas remotas de produção:', err);
        });
    };
})();
