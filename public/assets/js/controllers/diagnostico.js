
(() => {
    'use strict';

    const { carregar, carregarDoc, esc, vazio, carregando, fmtData } = window.CGT;

    const SWOT_DOC = 'rede';

    const DIMS = [
        { n: 1, slug: 'governanca',          short: 'Governança',      full: 'Governança e compromisso institucional' },
        { n: 2, slug: 'cooperacao',          short: 'Cooperação',      full: 'Cooperação e visibilidade internacional' },
        { n: 3, slug: 'curriculo',           short: 'Currículo',       full: 'Internacionalização do currículo (IoC)' },
        { n: 4, slug: 'casa',                short: 'Em casa',         full: 'Internacionalização em casa' },
        { n: 5, slug: 'mobilidade',          short: 'Mobilidade',      full: 'Mobilidade acadêmica internacional' },
        { n: 6, slug: 'producao',            short: 'Produção',        full: 'Produção intelectual internacionalizada' },
        { n: 7, slug: 'setor-nao-academico', short: 'Setor não acad.', full: 'Ações com setor não acadêmico' },
    ];

    const IDH_LIMITE = 0.699;

    const PAPEL_LABEL = { coordenadora: 'Coordenadora', associada: 'Associada' };

    const IDIOMA_LABEL = {
        ingles: 'Inglês',
        espanhol: 'Espanhol',
        frances: 'Francês',
        alemao: 'Alemão',
        italiano: 'Italiano',
        mandarim: 'Mandarim',
        portugues_estrangeiros: 'Português p/ estrangeiros',
        libras: 'Libras',
    };
    const PUBLICO_LABEL = {
        discentes: 'Discentes',
        docentes: 'Docentes',
        tecnicos: 'Técnicos',
    };

    const estado = {
        ies: [],
        swot: null,
        carregado: false,
        iesSel: 'consolidado',
        sessao: null,
    };

    function el(id) {
        return document.getElementById(id);
    }

    function isDark() {
        if (document.documentElement.classList.contains('darkmode')) return true;
        return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }

    function num(v) {
        if (v === null || v === undefined) return null;
        if (typeof v === 'string') {
            const t = v.trim();
            if (!t) return null;

            const x = Number(/^-?\d+,\d+$/.test(t) ? t.replace(',', '.') : t);
            return Number.isFinite(x) ? x : null;
        }
        const x = Number(v);
        return Number.isFinite(x) ? x : null;
    }

    function rotulo(mapa, chave) {
        const k = String(chave == null ? '' : chave);
        return Object.prototype.hasOwnProperty.call(mapa, k) ? mapa[k] : '';
    }

    function texto(v) {
        if (Array.isArray(v)) {
            return v.map(x => String(x == null ? '' : x).trim()).filter(Boolean).join(' · ');
        }
        return String(v == null ? '' : v).trim();
    }

    function serie(v) {
        const arr = Array.isArray(v) ? v : [];
        return DIMS.map((_, i) => {
            const x = num(arr[i]);
            return x === null ? null : Math.max(0, Math.min(100, Math.round(x)));
        });
    }

    function temSerie(s) {
        return s.some(v => v !== null);
    }

    function mediaDe(valores) {
        const vs = valores.filter(v => v !== null && v !== undefined);
        if (!vs.length) return null;
        return Math.round(vs.reduce((a, b) => a + b, 0) / vs.length);
    }

    function emparelhadas(base, atual) {
        const b = [];
        const a = [];
        DIMS.forEach((_, i) => {
            if (base[i] === null || atual[i] === null) return;
            b.push(base[i]);
            a.push(atual[i]);
        });
        return { base: b, atual: a };
    }

    function fmtPct(v) {
        return v === null ? '—' : `${v}%`;
    }

    function fmtDelta(d) {
        if (d === null) return '—';
        return d > 0 ? `+${d}pp` : `${d}pp`;
    }

    function deltaClass(d) {
        if (d === null || d === 0) return 'dg-delta-zero';
        return d > 0 ? 'dg-delta-pos' : 'dg-delta-neg';
    }

    function fmtIdh(v) {
        return v === null ? '—'
            : v.toLocaleString('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
    }

    function urlSegura(v) {
        const s = String(v == null ? '' : v).trim();
        return /^(?:https?:\/\/|\/(?![/\\]))/i.test(s) ? s : '';
    }

    function siglaDe(r) {
        return String((r && (r.sigla || r.nome_completo || r.id)) || 'IES');
    }

    function papelDe(r) {
        return rotulo(PAPEL_LABEL, String((r && r.papel) || '').toLowerCase());
    }

    function serieBase(r) {
        return serie(r && r.base);
    }

    function serieAtual(r) {
        return serie(r && r.atual);
    }

    function enviada(r) {
        return String((r && r.status) || '') !== 'pendente' && temSerie(serieBase(r));
    }

    function ppgsDe(r) {
        const lista = Array.isArray(r && r.ppgs) ? r.ppgs : [];
        return lista.filter(p => p && typeof p === 'object');
    }

    function ppgsDaRede() {
        const out = [];
        estado.ies.forEach(r => ppgsDe(r).forEach(p => out.push({ ppg: p, ies: r })));
        return out;
    }

    function ehDestaque(p) {
        const idh = num(p && p.idh_m);
        return idh !== null && idh <= IDH_LIMITE;
    }

    function iesSelecionada() {
        if (estado.iesSel === 'consolidado') return null;
        return estado.ies.find(r => r.id === estado.iesSel) || null;
    }

    function consolidado() {
        const enviadas = estado.ies.filter(enviada);
        if (!enviadas.length) return null;
        const series = enviadas.map(r => ({ b: serieBase(r), a: serieAtual(r) }));
        return {
            base: DIMS.map((_, i) => mediaDe(series.map(s => s.b[i]))),
            atual: DIMS.map((_, i) => mediaDe(series.map(s => s.a[i]))),
            count: enviadas.length,
        };
    }

    function dadosSelecionados() {
        const r = iesSelecionada();
        if (!r) {
            const c = consolidado();
            return c ? { base: c.base, atual: c.atual, count: c.count } : null;
        }
        const base = serieBase(r);
        const atual = serieAtual(r);

        if (!temSerie(base) && !temSerie(atual)) return null;
        return { base, atual, ies: r };
    }

    function renderKpis() {
        const c = consolidado();
        const total = estado.ies.length;
        const par = c ? emparelhadas(c.base, c.atual) : null;
        const baseMed = par ? mediaDe(par.base) : null;
        const atualMed = par ? mediaDe(par.atual) : null;
        const evolucao = (baseMed === null || atualMed === null) ? null : atualMed - baseMed;
        const destaques = ppgsDaRede().filter(x => ehDestaque(x.ppg)).length;

        const kEnv = el('kpi-enviados');
        const kBase = el('kpi-baseline');
        const kAtual = el('kpi-atual');
        const kEvol = el('kpi-evolucao');
        const kIdh = el('kpi-idh');

        if (kEnv) kEnv.textContent = total ? `${c ? c.count : 0} / ${total}` : '—';
        if (kBase) kBase.textContent = fmtPct(baseMed);
        if (kAtual) kAtual.textContent = fmtPct(atualMed);
        if (kEvol) kEvol.textContent = fmtDelta(evolucao);
        if (kIdh) kIdh.textContent = total ? String(destaques) : '—';

        const redeId = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || (window.CGT && window.CGT.REDE);
        if (kIdh && redeId) {
            const token = localStorage.getItem('cgt_token');
            fetch('/api/diagnostico/' + encodeURIComponent(redeId) + '/resumo-idhm', {
                headers: token ? { Authorization: 'Bearer ' + token } : {},
                credentials: 'include',
            })
                .then(r => (r.ok ? r.json() : null))
                .then(res => {
                    if (res && typeof res.total_ppgs_idhm_ate_0699 === 'number') {
                        kIdh.textContent = String(res.total_ppgs_idhm_ate_0699);
                    }
                })
                .catch(() => {});
        }
    }

    function cardIes(r) {

        const par = emparelhadas(serieBase(r), serieAtual(r));
        const baseMed = par.base.length ? mediaDe(par.base) : mediaDe(serieBase(r));
        const atualMed = par.atual.length ? mediaDe(par.atual) : null;
        const delta = (par.base.length && baseMed !== null && atualMed !== null)
            ? atualMed - baseMed : null;
        const foiEnviado = enviada(r);
        const ppgs = ppgsDe(r);
        const idhCount = ppgs.filter(ehDestaque).length;

        const local = r.municipio
            ? `${esc(r.municipio)}${r.uf ? ', ' + esc(r.uf) : ''}`
            : '';
        const metaLinha = [
            esc(papelDe(r)),
            local,
            ppgs.length ? `${ppgs.length} PPG${ppgs.length > 1 ? 's' : ''}` : '',
        ].filter(Boolean).join(' · ');

        const badgeIdh = idhCount
            ? `<span class="dg-badge-idh" title="${idhCount} PPG${idhCount > 1 ? 's' : ''} em municípios com IDH-M ≤ 0,699">${idhCount} IDH ≤ 0,699</span>`
            : '';

        return `
            <div class="dg-ies-card${estado.iesSel === r.id ? ' selecionado' : ''}"
                 data-ies="${esc(r.id)}" role="button" tabindex="0">
                <div class="dg-ies-card-head">
                    <span class="dg-ies-nome">${esc(siglaDe(r))}</span>
                    ${foiEnviado
                        ? '<span class="dg-badge-enviado">Enviado</span>'
                        : '<span class="dg-badge-pendente">Pendente</span>'}
                </div>
                ${metaLinha ? `<div class="dg-ies-municipio-linha">${metaLinha}</div>` : ''}
                <div class="dg-ies-meta">${baseMed === null ? 'Sem diagnóstico' : `Diagnóstico: ${baseMed}%`}</div>
                <div class="dg-ies-delta ${deltaClass(delta)}">${fmtDelta(delta)}</div>
                ${badgeIdh ? `<div class="dg-ies-badge-linha">${badgeIdh}</div>` : ''}
            </div>
        `;
    }

    function renderCards() {
        const host = el('dg-ies-grid');
        if (!host) return;
        if (!estado.carregado) { carregando(host, 'Carregando IES…'); return; }

        if (!estado.ies.length) {

            if (window.CGT.motivoDe('diagnostico')) {
                window.CGT.vazio(host, 'diagnostico', 'uma instituição da Rede');
                return;
            }

            host.innerHTML = '<div class="cgt-vazio">'
                + '<i class="fi fi-rr-building" aria-hidden="true"></i>'
                + '<strong>Nenhuma IES na Rede.</strong>'
                + '<span>As instituições se cadastram em '
                + '<a href="../estrutura/">Estrutura da Rede</a> — uma por vez, com a sigla.</span>'
                + '</div>';
            return;
        }
        host.innerHTML = estado.ies.map(cardIes).join('');
    }

    function renderSelect() {
        const sel = el('dg-ies-select');
        if (!sel) return;
        const opts = ['<option value="consolidado">Toda a Rede</option>'];
        estado.ies.forEach(r => {
            const papel = papelDe(r);
            opts.push(`<option value="${esc(r.id)}">${esc(siglaDe(r))}${papel ? ' · ' + esc(papel) : ''}</option>`);
        });
        sel.innerHTML = opts.join('');

        if (!iesSelecionada()) estado.iesSel = 'consolidado';
        sel.value = estado.iesSel;
        sel.disabled = !estado.ies.length;
    }

    function renderStatus() {
        const host = el('dg-status');
        if (!host) return;
        host.classList.remove('dg-status-enviado', 'dg-status-pendente', 'dg-status-consolidado');
        if (!estado.carregado || !estado.ies.length) { host.textContent = ''; return; }

        const r = iesSelecionada();
        if (!r) {
            const c = consolidado();
            if (!c) {
                host.classList.add('dg-status-pendente');
                host.textContent = 'Nenhum diagnóstico enviado';
                return;
            }
            host.classList.add('dg-status-consolidado');
            host.textContent = `Média de ${c.count} de ${estado.ies.length} IES`;
            return;
        }
        if (enviada(r)) {
            host.classList.add('dg-status-enviado');
            host.textContent = r.data_envio ? `Enviado em ${fmtData(r.data_envio)}` : 'Enviado';
            return;
        }
        host.classList.add('dg-status-pendente');
        host.textContent = 'Diagnóstico pendente';
    }

    function renderRadar() {
        const svg = el('dg-radar-svg');
        if (!svg) return;

        const dark = isDark();
        const mutedColor = dark ? '#999' : '#888';
        const recado = txt => {
            svg.innerHTML = `<text x="130" y="130" text-anchor="middle" class="dg-radar-lbl" fill="${mutedColor}">${esc(txt)}</text>`;
        };

        if (!estado.carregado) { recado('Carregando…'); return; }

        const data = dadosSelecionados();
        if (!data) {
            recado(estado.ies.length ? 'Sem diagnóstico' : 'Sem IES cadastrada');
            return;
        }

        const radarDims = DIMS.slice(0, 6);
        const cx = 130, cy = 130, R = 85;
        const N = radarDims.length;
        const step = (Math.PI * 2) / N;

        const ringColor = dark ? '#555' : '#c8c8c6';
        const atualColor = dark ? '#5DCAA5' : '#2E7D32';
        const baselineColor = dark ? '#888' : '#999';
        const bgStroke = dark ? '#1a1a1a' : '#fafafa';

        const baseAud = (function () {
            const itens = estado.baselineItems || [];
            if (!itens.length) return data.base;
            const filtrados = (estado.iesSel && estado.iesSel !== 'consolidado')
                ? itens.filter(it => String(it.ies || '').toUpperCase() === String(estado.iesSel).toUpperCase())
                : itens;
            if (!filtrados.length) return data.base;
            return [1, 2, 3, 4, 5, 6, 7].map(d => {
                const sub = filtrados.filter(it => Number(it.dimensao) === d && it.valor !== null);
                if (!sub.length) return data.base[d - 1] || 0;
                return Math.round(sub.reduce((acc, it) => acc + Number(it.valor || 0), 0) / sub.length);
            });
        })();

        const eixos = radarDims.map((d, i) => {
            const ang = -Math.PI / 2 + i * step;
            const rb = R * (baseAud[i] || 0) / 100;
            const ra = R * (data.atual[i] || 0) / 100;
            return {
                ang,
                short: d.short,
                ex: cx + R * Math.cos(ang),
                ey: cy + R * Math.sin(ang),
                bx: cx + rb * Math.cos(ang),
                by: cy + rb * Math.sin(ang),
                ax: cx + ra * Math.cos(ang),
                ay: cy + ra * Math.sin(ang),
                lx: cx + (R + 22) * Math.cos(ang),
                ly: cy + (R + 22) * Math.sin(ang),
            };
        });

        let html = '';

        [25, 50, 75, 100].forEach(k => {
            const r = R * k / 100;
            const pts = Array.from({ length: N }, (_, i) => {
                const a = -Math.PI / 2 + i * step;
                return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
            }).join(' ');
            html += `<polygon points="${pts}" fill="none" stroke="${ringColor}" stroke-width="0.8" />`;
        });

        eixos.forEach(e => {
            html += `<line x1="${cx}" y1="${cy}" x2="${e.ex.toFixed(1)}" y2="${e.ey.toFixed(1)}" stroke="${ringColor}" stroke-width="0.8" />`;
        });

        const basePts = eixos.map(e => `${e.bx.toFixed(1)},${e.by.toFixed(1)}`).join(' ');
        html += `<polygon points="${basePts}" fill="${baselineColor}" fill-opacity="0.08" stroke="${baselineColor}" stroke-width="1.3" stroke-dasharray="3 3" stroke-opacity="0.85" />`;

        const atualPts = eixos.map(e => `${e.ax.toFixed(1)},${e.ay.toFixed(1)}`).join(' ');
        html += `<polygon points="${atualPts}" fill="${atualColor}" fill-opacity="${dark ? 0.15 : 0.12}" stroke="${atualColor}" stroke-width="1.5" stroke-opacity="0.75" />`;

        eixos.forEach(e => {
            html += `<circle cx="${e.bx.toFixed(1)}" cy="${e.by.toFixed(1)}" r="2.5" fill="${baselineColor}" stroke="${bgStroke}" stroke-width="1" />`;
        });
        eixos.forEach(e => {
            html += `<circle cx="${e.ax.toFixed(1)}" cy="${e.ay.toFixed(1)}" r="3" fill="${atualColor}" stroke="${bgStroke}" stroke-width="1" />`;
        });

        eixos.forEach(e => {
            const anchor = Math.abs(Math.cos(e.ang)) < 0.15 ? 'middle'
                : Math.cos(e.ang) > 0 ? 'start' : 'end';
            const dy = Math.sin(e.ang) < -0.3 ? 0 : Math.sin(e.ang) > 0.3 ? 10 : 4;
            html += `<text x="${e.lx.toFixed(1)}" y="${(e.ly + dy).toFixed(1)}" text-anchor="${anchor}" class="dg-radar-lbl">${esc(e.short)}</text>`;
        });

        svg.innerHTML = html;
    }

    function renderTabela() {
        const body = el('dg-tabela-body');
        if (!body) return;

        const linhaUnica = txt => {
            body.innerHTML = `<tr><td colspan="4" class="dg-vazio">${esc(txt)}</td></tr>`;
        };

        if (!estado.carregado) { linhaUnica('Carregando…'); return; }

        const data = dadosSelecionados();
        if (!data) {
            linhaUnica(!estado.ies.length
                ? 'Sem IES cadastrada: o diagnóstico é preenchido por instituição.'
                : iesSelecionada()
                    ? 'Diagnóstico ainda não enviado por esta IES.'
                    : 'Nenhuma IES enviou o diagnóstico.');
            return;
        }

        const linhas = DIMS.map((d, i) => {
            const b = data.base[i];
            const a = data.atual[i];
            const delta = (b === null || a === null) ? null : a - b;
            return `
                <tr>
                    <td>
                        <div class="dg-dim-nome">D${d.n} ${esc(d.short)}</div>
                        <div class="dg-dim-full">${esc(d.full)}</div>
                    </td>
                    <td>${fmtPct(b)}</td>
                    <td>${fmtPct(a)}</td>
                    <td class="dg-delta ${deltaClass(delta)}">${fmtDelta(delta)}</td>
                </tr>
            `;
        }).join('');

        const par = emparelhadas(data.base, data.atual);
        const baseMed = mediaDe(par.base);
        const atualMed = mediaDe(par.atual);
        const deltaMed = (baseMed === null || atualMed === null) ? null : atualMed - baseMed;

        body.innerHTML = linhas + `
            <tr class="dg-media-row">
                <td>Média</td>
                <td>${fmtPct(baseMed)}</td>
                <td>${fmtPct(atualMed)}</td>
                <td class="dg-delta ${deltaClass(deltaMed)}">${fmtDelta(deltaMed)}</td>
            </tr>
        `;
    }

    function ppgsVisiveis() {
        const r = iesSelecionada();
        const todos = ppgsDaRede();
        return r ? todos.filter(x => x.ies.id === r.id) : todos;
    }

    function renderPpgTabela() {
        const tbody = el('dg-ppg-tbody');
        const contador = el('dg-ppg-count');
        if (!tbody) return;

        const linhaUnica = txt => {
            tbody.innerHTML = `<tr><td colspan="5" class="dg-ppg-vazio">${esc(txt)}</td></tr>`;
        };

        if (!estado.carregado) {
            if (contador) contador.textContent = '— PPGs';
            linhaUnica('Carregando…');
            return;
        }

        const lista = ppgsVisiveis().slice().sort((x, y) => {
            const a = num(x.ppg.idh_m);
            const b = num(y.ppg.idh_m);
            if (a === null && b === null) return 0;
            if (a === null) return 1;
            if (b === null) return -1;
            return a - b;
        });
        const destaques = lista.filter(x => ehDestaque(x.ppg)).length;

        if (contador) {
            contador.textContent = lista.length
                ? `${lista.length} PPGs (${destaques} em IDH ≤ 0,699)`
                : '— PPGs';
        }

        if (!lista.length) {
            linhaUnica(!estado.ies.length
                ? 'Sem IES cadastrada: os PPGs são declarados no diagnóstico de cada instituição.'
                : 'Nenhum PPG declarado para a seleção atual.');
            return;
        }

        tbody.innerHTML = lista.map(({ ppg, ies }) => {
            const idh = num(ppg.idh_m);
            const destaque = idh !== null && idh <= IDH_LIMITE;
            const local = ppg.municipio
                ? `${esc(ppg.municipio)}${ppg.uf ? '/' + esc(ppg.uf) : ''}`
                : '—';
            return `
                <tr${destaque ? ' class="dg-ppg-row-destaque"' : ''}>
                    <td>
                        <div class="dg-ppg-nome">${esc(ppg.nome || 'PPG sem nome')}</div>
                        <div class="dg-ppg-area">${esc(ppg.area || '')}</div>
                    </td>
                    <td class="dg-ppg-nota-cell">${ppg.nota == null || ppg.nota === '' ? '—' : esc(ppg.nota)}</td>
                    <td class="dg-ppg-ies">${esc(siglaDe(ies))}</td>
                    <td>${local}</td>
                    <td>
                        <span class="${destaque ? 'dg-idh-valor dg-idh-destaque' : 'dg-idh-valor'}">${fmtIdh(idh)}</span>
                        ${destaque ? '<span class="dg-badge-idh-inline">prioridade</span>' : ''}
                    </td>
                </tr>
            `;
        }).join('');
    }

    const SWOT_CARDS = [
        { campo: 'forcas', cls: 'dg-swot-forca', icone: 'S', titulo: 'Pontos fortes' },
        { campo: 'fraquezas', cls: 'dg-swot-fraqueza', icone: 'W', titulo: 'Pontos fracos' },
        { campo: 'oportunidades', cls: 'dg-swot-oportunidade', icone: 'O', titulo: 'Oportunidades' },
        { campo: 'ameacas', cls: 'dg-swot-ameaca', icone: 'T', titulo: 'Ameaças' },
    ];

    function renderSwot() {
        const host = el('dg-swot-body');
        const badge = el('dg-swot-status');
        if (!host) return;

        if (!estado.carregado) {
            carregando(host, 'Carregando análise…');
            if (badge) badge.textContent = '—';
            return;
        }

        const doc = estado.swot || {};
        const preenchidos = SWOT_CARDS.filter(c => texto(doc[c.campo]));

        if (badge) {
            badge.classList.toggle('dg-swot-summary-badge-pendente',
                preenchidos.length < SWOT_CARDS.length);
            badge.textContent = !preenchidos.length ? 'Pendente'
                : preenchidos.length === SWOT_CARDS.length ? 'Preenchido'
                : `${preenchidos.length} de ${SWOT_CARDS.length}`;
        }

        if (!preenchidos.length) {
            host.innerHTML = '<p class="dg-swot-vazio">Análise SWOT ainda não preenchida. '
                + 'É um texto único de toda a Rede — forças, fraquezas, oportunidades e ameaças.</p>';
            return;
        }

        host.innerHTML = `
            <div class="dg-swot-grid">
                ${SWOT_CARDS.map(c => `
                    <div class="dg-swot-card ${c.cls}">
                        <div class="dg-swot-card-head">
                            <span class="dg-swot-icon">${c.icone}</span>
                            <span class="dg-swot-card-titulo">${c.titulo}</span>
                        </div>
                        <div class="dg-swot-card-body"><p>${esc(texto(doc[c.campo]) || '—')}</p></div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    function infraDe(r) {
        const i = r && r.infraestrutura;
        return (i && typeof i === 'object' && Object.keys(i).length) ? i : null;
    }

    function itemInfraDe(v) {
        if (v && typeof v === 'object') return v;
        return { existe: !!v, simples: true };
    }

    function calcInfra(infra) {
        let score = 0;
        const itens = [];

        const ri = itemInfraDe(infra.unidade_ri);
        if (ri.existe && ri.no_organograma) {
            score += 1;
            itens.push({ tipo: 'ok', txt: 'Unidade de RI no organograma' });
        } else if (ri.existe && ri.simples) {

            score += 0.5;
            itens.push({ tipo: 'parcial', txt: 'Unidade de RI declarada' });
        } else if (ri.existe) {
            score += 0.5;
            itens.push({ tipo: 'parcial', txt: 'Unidade de RI sem registro no organograma' });
        } else {
            itens.push({ tipo: 'falta', txt: 'Sem unidade de RI' });
        }

        const pei = itemInfraDe(infra.pei);
        if (pei.existe && pei.integrado_pdi) {
            score += 1;
            itens.push({ tipo: 'ok', txt: 'PEI integrado ao PDI' });
        } else if (pei.existe && pei.simples) {
            score += 0.5;
            itens.push({ tipo: 'parcial', txt: 'PEI declarado' });
        } else if (pei.existe) {
            score += 0.5;
            itens.push({ tipo: 'parcial', txt: 'PEI em elaboração' });
        } else {
            itens.push({ tipo: 'falta', txt: 'PEI não elaborado' });
        }

        const cap = itemInfraDe(infra.capacitacao_linguistica);
        const idiomas = Array.isArray(cap.idiomas_ofertados) ? cap.idiomas_ofertados : [];
        if (cap.existe && idiomas.length >= 2) {
            score += 1;
            itens.push({ tipo: 'ok', txt: `Centro de capacitação (${idiomas.length} idiomas)` });
        } else if (cap.existe && idiomas.length === 1) {
            score += 0.5;
            const nome = rotulo(IDIOMA_LABEL, idiomas[0]) || String(idiomas[0]);
            itens.push({ tipo: 'parcial', txt: `Capacitação limitada (apenas ${nome.toLowerCase()})` });
        } else if (cap.existe) {
            score += 0.5;
            itens.push({ tipo: 'parcial', txt: cap.simples
                ? 'Capacitação linguística declarada'
                : 'Capacitação sem idiomas definidos' });
        } else {
            itens.push({ tipo: 'falta', txt: 'Sem centro de capacitação linguística' });
        }

        if (cap.compartilhavel_rede) {
            score += 1;
            itens.push({ tipo: 'ok', txt: 'Compartilhável com a rede' });
        } else if (cap.simples) {

            itens.push({ tipo: 'falta', txt: 'Compartilhamento com a rede não declarado' });
        } else {
            itens.push({ tipo: 'falta', txt: 'Não compartilhável com a rede' });
        }

        const parc = itemInfraDe(infra.parcerias_consolidadas);
        const qtd = num(parc.quantidade);
        if (qtd !== null && qtd >= 5) {
            score += 1;
            itens.push({ tipo: 'ok', txt: `Parcerias consolidadas (${qtd})` });
        } else if (qtd !== null && qtd > 0) {
            itens.push({ tipo: 'falta', txt: `Poucas parcerias (${qtd})` });
        } else if (parc.existe) {
            score += 0.5;
            itens.push({ tipo: 'parcial', txt: 'Parcerias consolidadas declaradas, sem quantidade' });
        } else {
            itens.push({ tipo: 'falta', txt: 'Sem parcerias consolidadas' });
        }

        return { score, itens };
    }

    function scoreLevel(score) {
        if (score >= 4) return 'alto';
        if (score >= 2) return 'medio';
        return 'baixo';
    }

    function fmtScore(s) {
        if (s === null) return '—';
        const arredondado = Math.round(s * 10) / 10;
        return Number.isInteger(arredondado)
            ? String(arredondado)
            : arredondado.toFixed(1).replace('.', ',');
    }

    function iconeItem(tipo) {
        return tipo === 'ok' ? 'fi-rr-check-circle'
            : tipo === 'parcial' ? 'fi-rr-minus-circle'
            : 'fi-rr-circle-xmark';
    }

    function itemInfra(it) {
        return `
            <div class="dg-infra-item dg-infra-${it.tipo}">
                <i class="fi ${iconeItem(it.tipo)}" aria-hidden="true"></i>
                <span>${esc(it.txt)}</span>
            </div>
        `;
    }

    function cardInfra(r) {
        const infra = infraDe(r);
        const calc = infra ? calcInfra(infra) : null;
        const score = calc ? calc.score : null;
        const pct = score === null ? 0 : Math.max(0, Math.min(100, (score / 5) * 100));
        const papel = papelDe(r);
        const corpo = calc
            ? calc.itens.map(itemInfra).join('')
            : itemInfra({ tipo: 'falta', txt: 'Infraestrutura não registrada' });

        return `
            <div class="dg-infra-card" data-ies="${esc(r.id)}" role="button" tabindex="0">
                <div class="dg-infra-card-head">
                    <div class="dg-infra-card-sigla">${esc(siglaDe(r))}</div>
                    ${papel ? `<div class="dg-infra-card-papel">${esc(papel)}</div>` : ''}
                    <div class="dg-infra-card-score">
                        <span class="dg-infra-score-val">${fmtScore(score)}/5</span>
                        <span class="dg-infra-score-bar">
                            <span class="dg-infra-score-fill" data-level="${scoreLevel(score || 0)}" style="width:${pct}%"></span>
                        </span>
                    </div>
                </div>
                <div class="dg-infra-card-body">${corpo}</div>
            </div>
        `;
    }

    function campoInfra(label, valor, extraCls) {
        return `<div class="dg-infra-campo">
            ${label ? `<span class="dg-infra-label">${esc(label)}</span>` : ''}
            <span class="dg-infra-valor${extraCls ? ' ' + extraCls : ''}">${esc(valor)}</span>
        </div>`;
    }

    function blocoInfra(titulo, status, corpo) {
        return `
            <div class="dg-infra-bloco">
                <div class="dg-infra-bloco-head">
                    <h4>${esc(titulo)}</h4>
                    <span class="dg-infra-status dg-infra-status-${status.cls}">${esc(status.txt)}</span>
                </div>
                <div class="dg-infra-bloco-body">${corpo}</div>
            </div>
        `;
    }

    function detalheInfra(infra) {
        const ri = infra.unidade_ri || {};
        const pei = infra.pei || {};
        const cap = infra.capacitacao_linguistica || {};
        const parc = infra.parcerias_consolidadas || {};

        const riStatus = ri.existe && ri.no_organograma
            ? { cls: 'ok', txt: 'Presente no organograma' }
            : ri.existe
                ? { cls: 'parcial', txt: 'Sem registro no organograma' }
                : { cls: 'falta', txt: 'Ausente' };
        const riServidores = num(ri.equipe_servidores);
        const riEstagiarios = num(ri.equipe_estagiarios);
        const riEquipe = [
            riServidores === null ? '' : `${riServidores} servidor${riServidores === 1 ? '' : 'es'}`,
            riEstagiarios ? `${riEstagiarios} estagiário${riEstagiarios === 1 ? '' : 's'}` : '',
        ].filter(Boolean).join(' · ');
        const riLink = urlSegura(ri.link_organograma);
        const bloco1 = blocoInfra('Unidade de Relações Internacionais', riStatus, ri.existe
            ? (ri.nome ? campoInfra('Nome da unidade', ri.nome) : '')
              + (ri.subordinacao ? campoInfra('Subordinação', ri.subordinacao) : '')
              + (riEquipe ? campoInfra('Equipe', riEquipe) : '')
              + (riLink
                  ? `<div class="dg-infra-campo"><span class="dg-infra-label">Organograma</span>`
                    + `<a href="${esc(riLink)}" target="_blank" rel="noopener" class="dg-infra-link">`
                    + '<i class="fi fi-rr-link-alt" aria-hidden="true"></i> Ver organograma</a></div>'
                  : '')
            : campoInfra('', 'IES sem unidade de relações internacionais registrada.', 'dg-infra-desc'));

        const peiStatus = pei.existe && pei.integrado_pdi
            ? { cls: 'ok', txt: 'Integrado ao PDI' }
            : pei.existe
                ? { cls: 'parcial', txt: 'Em elaboração' }
                : { cls: 'falta', txt: 'Não elaborado' };
        const peiLink = urlSegura(pei.link);
        const bloco2 = blocoInfra('Plano Estratégico de Internacionalização', peiStatus, pei.existe
            ? (pei.ano_aprovacao ? campoInfra('Ano de aprovação', pei.ano_aprovacao) : '')
              + (pei.em_elaboracao
                  ? campoInfra('', 'PEI em processo de elaboração pela unidade de RI, ainda não integrado formalmente ao PDI.', 'dg-infra-desc')
                  : '')
              + (peiLink
                  ? `<div class="dg-infra-campo"><span class="dg-infra-label">Documento</span>`
                    + `<a href="${esc(peiLink)}" target="_blank" rel="noopener" class="dg-infra-link">`
                    + '<i class="fi fi-rr-document" aria-hidden="true"></i> Ver PEI</a></div>'
                  : '')
            : campoInfra('', 'IES ainda não elaborou um Plano Estratégico de Internacionalização.', 'dg-infra-desc'));

        const capStatus = cap.existe && cap.compartilhavel_rede
            ? { cls: 'ok', txt: 'Disponível · Compartilhável' }
            : cap.existe
                ? { cls: 'parcial', txt: 'Disponível · Não compartilhável' }
                : { cls: 'falta', txt: 'Indisponível' };
        const idiomas = Array.isArray(cap.idiomas_ofertados) ? cap.idiomas_ofertados : [];
        const idiomasHtml = idiomas.map(i => {
            const extra = i === 'portugues_estrangeiros' ? ' dg-infra-idioma-ple' : '';
            return `<span class="dg-infra-idioma-badge${extra}">${esc(rotulo(IDIOMA_LABEL, i) || i)}</span>`;
        }).join('');
        const publico = (Array.isArray(cap.publico) ? cap.publico : [])
            .map(p => rotulo(PUBLICO_LABEL, p) || p).join(', ');
        const bloco3 = blocoInfra('Capacitação Linguística', capStatus, cap.existe
            ? (cap.nome_centro ? campoInfra('Centro / unidade', cap.nome_centro) : '')
              + (idiomasHtml
                  ? `<div class="dg-infra-campo"><span class="dg-infra-label">Idiomas ofertados</span>`
                    + `<div class="dg-infra-idiomas">${idiomasHtml}</div></div>`
                  : '')
              + (publico ? campoInfra('Público-alvo', publico) : '')
              + (cap.descricao ? campoInfra('Descrição', cap.descricao, 'dg-infra-desc') : '')
            : campoInfra('', 'IES sem centro próprio de capacitação linguística.', 'dg-infra-desc'));

        const qtd = num(parc.quantidade) || 0;
        const continentes = num(parc.continentes);
        const resumo = [
            qtd ? `${qtd} parcerias` : '',
            continentes ? `${continentes} continentes` : '',
        ].filter(Boolean).join(' · ');
        const parcStatus = qtd >= 10 ? { cls: 'ok', txt: resumo }
            : qtd >= 5 ? { cls: 'parcial', txt: resumo }
            : { cls: 'falta', txt: resumo || 'Sem parcerias' };
        const bloco4 = blocoInfra('Parcerias Internacionais Consolidadas', parcStatus,
            campoInfra('', texto(parc.destaque)
                || 'Sem parcerias internacionais consolidadas registradas.', 'dg-infra-desc'));

        return `<div class="dg-infra-detalhe">${bloco1}${bloco2}${bloco3}${bloco4}</div>`;
    }

    function mediaScore(registradas) {
        if (!registradas.length) return null;
        return registradas.reduce((s, r) => s + calcInfra(infraDe(r)).score, 0) / registradas.length;
    }

    function renderInfra() {
        const body = el('dg-infra-body');
        const contador = el('dg-infra-count');
        if (!body) return;

        if (!estado.carregado) {
            if (contador) contador.textContent = '—';
            carregando(body, 'Carregando infraestrutura…');
            return;
        }

        if (!estado.ies.length) {
            if (contador) contador.textContent = '—';
            body.innerHTML = '<p class="dg-infra-vazio">Sem IES cadastrada: '
                + 'a unidade de RI, o PEI e a capacitação linguística são declarados '
                + 'no diagnóstico de cada instituição.</p>';
            return;
        }

        const r = iesSelecionada();
        if (!r) {
            const registradas = estado.ies.filter(infraDe);
            const media = mediaScore(registradas);
            if (contador) {
                contador.textContent = media === null
                    ? `Nenhuma das ${estado.ies.length} IES registrou`
                    : `Média: ${fmtScore(media)} / 5 · ${registradas.length} de ${estado.ies.length} IES`;
            }
            body.innerHTML = `<div class="dg-infra-grid">${estado.ies.map(cardInfra).join('')}</div>`;
            return;
        }

        const infra = infraDe(r);
        if (!infra) {
            if (contador) contador.textContent = '— / 5';
            body.innerHTML = `<p class="dg-infra-vazio">${esc(siglaDe(r))} ainda não registrou `
                + 'a infraestrutura de internacionalização (itens 9.1.VI e 9.1.VII).</p>';
            return;
        }
        if (contador) contador.textContent = `${fmtScore(calcInfra(infra).score)} / 5`;
        body.innerHTML = detalheInfra(infra);
    }

    function badgeDeltaMatriz(delta) {
        if (delta === null) return '<span class="dg-mat-badge dg-mat-badge-zero">—</span>';
        const cls = delta > 0 ? 'dg-mat-badge-pos' : delta < 0 ? 'dg-mat-badge-neg' : 'dg-mat-badge-zero';
        return `<span class="dg-mat-badge ${cls}">${fmtDelta(delta)}</span>`;
    }

    function celulaMatrizIes(b, a, iesId) {
        const selCls = estado.iesSel === iesId ? ' dg-mat-ies-sel' : '';
        if (b === null && a === null) {
            return `<td class="dg-mat-td-ies dg-mat-vazio${selCls}">—</td>`;
        }
        if (b !== null && a !== null) {
            const title = `Base: ${b}% → Atual: ${a}% (${fmtDelta(a - b)})`;
            if (b !== a) {
                return `<td class="dg-mat-td-ies${selCls}" title="${esc(title)}">`
                    + `<span class="dg-mat-base-mini">${b}% →</span> `
                    + `<strong class="dg-mat-atual-val">${a}%</strong>`
                    + `</td>`;
            }
            return `<td class="dg-mat-td-ies${selCls}" title="${esc(title)}">`
                + `<strong class="dg-mat-atual-val">${a}%</strong>`
                + `</td>`;
        }
        const val = a !== null ? a : b;
        return `<td class="dg-mat-td-ies${selCls}"><strong class="dg-mat-atual-val">${val}%</strong></td>`;
    }

    function renderMatriz() {
        const thead = el('dg-matriz-head');
        const tbody = el('dg-matriz-body');
        const tfoot = el('dg-matriz-foot');
        if (!thead || !tbody || !tfoot) return;

        const ies = estado.ies || [];
        const colSpanTotal = 4 + ies.length;

        thead.innerHTML = `
            <tr>
                <th>Dimensão</th>
                ${ies.map(r => {
                    const papel = papelDe(r);
                    const sel = estado.iesSel === r.id ? ' dg-mat-ies-sel' : '';
                    return `<th class="dg-mat-th-ies${sel}" data-ies="${esc(r.id)}" role="button" tabindex="0" title="Filtrar radar por ${esc(siglaDe(r))}">`
                        + `<span class="dg-mat-ies-sigla">${esc(siglaDe(r))}</span>`
                        + (papel ? `<span class="dg-mat-ies-papel">${esc(papel === 'Coordenadora' ? 'Coord.' : 'Assoc.')}</span>` : '')
                        + `</th>`;
                }).join('')}
                <th class="dg-mat-th-rede dg-mat-th-rede-ini">Base</th>
                <th class="dg-mat-th-rede">Atual</th>
                <th class="dg-mat-th-rede">Evolução Δ</th>
            </tr>
        `;

        if (!estado.carregado) {
            tbody.innerHTML = `<tr><td colspan="${colSpanTotal}" class="dg-vazio">Carregando…</td></tr>`;
            tfoot.innerHTML = '';
            return;
        }

        if (!ies.length) {
            tbody.innerHTML = `<tr><td colspan="${colSpanTotal}" class="dg-vazio">Sem instituições cadastradas no diagnóstico da Rede.</td></tr>`;
            tfoot.innerHTML = '';
            return;
        }

        const baseRota = (window.CGT_ROTAS && window.CGT_ROTAS.base) ? window.CGT_ROTAS.base() : '/redes/';
        const seriesPorIes = ies.map(r => ({
            id: r.id,
            b: serieBase(r),
            a: serieAtual(r),
        }));

        tbody.innerHTML = DIMS.map((d, i) => {
            const bMed = mediaDe(seriesPorIes.map(s => s.b[i]));
            const aMed = mediaDe(seriesPorIes.map(s => s.a[i]));
            const delta = (bMed === null || aMed === null) ? null : aMed - bMed;

            const celulasIes = seriesPorIes.map(s => celulaMatrizIes(s.b[i], s.a[i], s.id)).join('');

            return `
                <tr>
                    <td class="dg-mat-td-dim">
                        <a class="dg-mat-dim-link" href="${esc(baseRota)}dimensoes/${esc(d.slug)}/">
                            <div class="dg-dim-nome">D${d.n} · ${esc(d.short)}</div>
                            <div class="dg-dim-full">${esc(d.full)}</div>
                        </a>
                    </td>
                    ${celulasIes}
                    <td class="dg-mat-td-rede dg-mat-td-rede-ini">${fmtPct(bMed)}</td>
                    <td class="dg-mat-td-rede dg-mat-td-rede-atual"><strong>${fmtPct(aMed)}</strong></td>
                    <td class="dg-mat-td-rede">${badgeDeltaMatriz(delta)}</td>
                </tr>
            `;
        }).join('');

        const celulasMediaIes = seriesPorIes.map(s => {
            const parIes = emparelhadas(s.b, s.a);
            const bIes = parIes.base.length ? mediaDe(parIes.base) : mediaDe(s.b);
            const aIes = parIes.atual.length ? mediaDe(parIes.atual) : mediaDe(s.a);
            return celulaMatrizIes(bIes, aIes, s.id);
        }).join('');

        const c = consolidado();
        const parRede = c ? emparelhadas(c.base, c.atual) : null;
        const baseGeral = parRede && parRede.base.length ? mediaDe(parRede.base) : (c ? mediaDe(c.base) : null);
        const atualGeral = parRede && parRede.atual.length ? mediaDe(parRede.atual) : (c ? mediaDe(c.atual) : null);
        const deltaGeral = (baseGeral === null || atualGeral === null) ? null : atualGeral - baseGeral;

        tfoot.innerHTML = `
            <tr class="dg-matriz-media-row">
                <td class="dg-mat-td-dim">
                    <div class="dg-dim-nome">Média Geral</div>
                    <div class="dg-dim-full">Consolidado das 7 dimensões</div>
                </td>
                ${celulasMediaIes}
                <td class="dg-mat-td-rede dg-mat-td-rede-ini">${fmtPct(baseGeral)}</td>
                <td class="dg-mat-td-rede dg-mat-td-rede-atual"><strong>${fmtPct(atualGeral)}</strong></td>
                <td class="dg-mat-td-rede">${badgeDeltaMatriz(deltaGeral)}</td>
            </tr>
        `;
    }

    function renderConformidade() {
        const compBody = el('dg-comp-body');
        const compBadge = el('dg-comp-badge');
        if (compBody && estado.composicao) {
            const c = estado.composicao;
            if (compBadge) {
                compBadge.className = 'tb-badge ' + (c.atende_regra ? 'tb-ok' : 'tb-alerta');
                compBadge.textContent = c.atende_regra ? 'Conforme' : 'Pendências';
            }
            const regioesTxt = (c.regioes_distintas || []).length ? c.regioes_distintas.join(', ') : '—';
            const pends = (c.pendencias || []).length
                ? '<ul style="margin:6px 0 0 16px;font-size:var(--fs-sm);color:#b45309;">' + c.pendencias.map(p => '<li>' + esc(p) + '</li>').join('') + '</ul>'
                : '<p style="margin:6px 0 0;font-size:var(--fs-sm);color:#15803d;">Todos os requisitos de composição (4–6 IES, N/NE/CO e regiões mínimas) atendidos.</p>';
            compBody.innerHTML = ''
                + '<div style="font-size:var(--fs-body);display:flex;gap:14px;flex-wrap:wrap;">'
                  + '<span><strong>' + (c.qtd_ies || 0) + '</strong> IES (4–6)</span>'
                  + '<span><strong>' + (c.regioes_distintas || []).length + '</strong> regiões (' + esc(regioesTxt) + ')</span>'
                  + '<span>N/NE/CO: <strong>' + (c.possui_n_ne_co ? 'Sim' : 'Não') + '</strong></span>'
                + '</div>'
                + pends;
        }

        const ppgBody = el('dg-ppg-body');
        const ppgBadge = el('dg-ppg-badge');
        if (ppgBody && estado.notasPpg) {
            const n = estado.notasPpg;
            if (ppgBadge) {
                ppgBadge.className = 'tb-badge ' + (n.atende_regra ? 'tb-ok' : 'tb-alerta');
                ppgBadge.textContent = n.atende_regra ? 'Conforme' : 'Atenção';
            }
            const pends = (n.pendencias || []).length
                ? '<ul style="margin:6px 0 0 16px;font-size:var(--fs-sm);color:#b45309;">' + n.pendencias.map(p => '<li>' + esc(p) + '</li>').join('') + '</ul>'
                : '<p style="margin:6px 0 0;font-size:var(--fs-sm);color:#15803d;">Limites de associadas com PPG 6/7 e diversidade regional atendidos.</p>';
            ppgBody.innerHTML = ''
                + '<div style="font-size:var(--fs-body);display:flex;gap:14px;flex-wrap:wrap;">'
                  + '<span>Associadas 6/7: <strong>' + (n.associadas_com_6_ou_7 || 0) + ' / ' + (n.limite_permitido || 2) + '</strong></span>'
                  + '<span>Coord. PPG 3–5: <strong>' + (n.coordenadora_possui_ppg_3_4_5 ? 'Sim' : 'Não') + '</strong></span>'
                + '</div>'
                + pends;
        }

        const progBody = el('dg-prog-body');
        const progBadge = el('dg-prog-badge');
        if (progBody && estado.progressoBlocos) {
            const pr = estado.progressoBlocos;
            const pct = Math.round(Number(pr.percentual_conclusao) || 0);
            if (progBadge) {
                progBadge.className = 'tb-badge ' + (pct >= 100 ? 'tb-ok' : 'tb-neutro');
                progBadge.textContent = pct + '% (' + (pr.total_concluidos || 0) + '/' + (pr.total_blocos_esperados || 0) + ')';
            }
            const porIes = pr.por_ies || {};
            const iesKeys = Object.keys(porIes).sort();
            if (!iesKeys.length) {
                progBody.innerHTML = '<div class="ioc-loading-box">Nenhum bloco de diagnóstico registrado por IES ainda.</div>';
            } else {
                progBody.innerHTML = '<div class="ioc-bars-list">' + iesKeys.map(sigla => {
                    const itens = porIes[sigla] || [];
                    const concl = itens.filter(it => it.concluido || String(it.status || '').toLowerCase() === 'concluido').length;
                    const tot = Math.max(10, itens.length || 10);
                    const p = Math.round((concl / tot) * 100);
                    return '<div class="ioc-bar-row">'
                        + '<div class="ioc-bar-ies"><span>' + esc(sigla) + '</span></div>'
                        + '<div class="ioc-bar-track"><div class="ioc-bar-fill" style="width:' + Math.max(p > 0 ? 6 : 0, p) + '%;"></div></div>'
                        + '<div class="ioc-bar-metrics"><strong>' + concl + '/' + tot + ' (' + p + '%)</strong></div>'
                        + '</div>';
                }).join('') + '</div>';
            }
        }
    }

    function renderAll() {
        renderMatriz();
        renderKpis();
        renderConformidade();
        renderCards();
        renderSelect();
        renderStatus();
        renderRadar();
        renderTabela();
        renderPpgTabela();
        renderSwot();
        renderInfra();
    }

    function renderSelecao() {
        renderMatriz();
        renderCards();
        renderStatus();
        renderRadar();
        renderTabela();
        renderPpgTabela();
        renderInfra();
        const sel = el('dg-ies-select');
        if (sel) sel.value = estado.iesSel;
    }

    function ordenarIes(ies) {
        const lista = (Array.isArray(ies) ? ies : []).filter(r => r && typeof r === 'object');
        return lista.sort((a, b) => {

            const oa = num(a.ordem);
            const ob = num(b.ordem);
            if (oa !== ob) {
                if (oa === null) return 1;
                if (ob === null) return -1;
                return oa - ob;
            }
            return siglaDe(a).localeCompare(siglaDe(b), 'pt-BR');
        });
    }

    function selecionarIes(card) {
        const id = card && card.dataset ? card.dataset.ies : '';
        if (!id || id === estado.iesSel) return;
        estado.iesSel = id;
        renderSelecao();
    }

    function ligarCards(host, seletor) {
        if (!host) return;
        host.addEventListener('click', e => {
            const card = e.target.closest(seletor);
            if (card) selecionarIes(card);
        });
        host.addEventListener('keydown', e => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            const card = e.target.closest(seletor);
            if (card) { e.preventDefault(); selecionarIes(card); }
        });
    }

    function bind() {
        ligarCards(el('dg-matriz-head'), '.dg-mat-th-ies');
        ligarCards(el('dg-ies-grid'), '.dg-ies-card');
        ligarCards(el('dg-infra-body'), '.dg-infra-card');

        const sel = el('dg-ies-select');
        if (sel) {
            sel.addEventListener('change', e => {
                estado.iesSel = e.target.value;
                renderSelecao();
            });
        }

        const mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
        if (mq && mq.addEventListener) mq.addEventListener('change', renderRadar);
        new MutationObserver(renderRadar).observe(document.documentElement, {
            attributes: true, attributeFilter: ['class'],
        });
    }

    async function init() {
        bind();
        renderAll();

        const [ies, swot] = await Promise.all([
            carregar('diagnostico'),
            carregarDoc('diagnostico_swot', SWOT_DOC),
        ]);

        estado.ies = ordenarIes(ies);
        estado.swot = swot;
        estado.sessao = await window.CGT.sessao();

        const rede = (estado.sessao && estado.sessao.rede) || (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || (window.CGT && window.CGT.REDE) || 'gaia';
        const token = localStorage.getItem('cgt_token');
        const headers = token ? { Authorization: 'Bearer ' + token } : {};
        const fetchConf = (path) => fetch('/api/diagnostico/' + encodeURIComponent(rede) + path, { headers, credentials: 'include' })
            .then(r => (r.ok ? r.json() : null)).catch(() => null);
        const [comp, notas, prog, blItems] = await Promise.all([
            fetchConf('/validar-composicao'),
            fetchConf('/validar-notas-ppg'),
            fetchConf('/progresso'),
            fetch('/api/indicadores/' + encodeURIComponent(rede) + '/baseline-items', { headers, credentials: 'include' })
                .then(r => (r.ok ? r.json() : [])).catch(() => []),
        ]);
        estado.composicao = comp;
        estado.notasPpg = notas;
        estado.progressoBlocos = prog;
        estado.baselineItems = Array.isArray(blItems) ? blItems : [];

        estado.carregado = true;
        renderAll();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
