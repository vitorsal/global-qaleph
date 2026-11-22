
(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);
    const idiomaAtual = () => (window.CGT_I18N && window.CGT_I18N.idioma()) || 'pt-BR';

    const { carregar, esc, cor, vazio, carregando, fmtMoeda, fmtData } = window.CGT;

    const REDE = '_cg';

    const DIMENSOES = [
        { numero: 1, nome: 'Governança e compromisso institucional com a internacionalização', nome_curto: 'Governança',      cor: '#1565C0' },
        { numero: 2, nome: 'Cooperação e visibilidade internacional',                           nome_curto: 'Cooperação',      cor: '#0F6E56' },
        { numero: 3, nome: 'Internacionalização do currículo (IoC)',                            nome_curto: 'Currículo',       cor: '#3C3489' },
        { numero: 4, nome: 'Internacionalização em casa',                                       nome_curto: 'Em casa',         cor: '#8A4B0A' },
        { numero: 5, nome: 'Mobilidade acadêmica internacional',                                nome_curto: 'Mobilidade',      cor: '#AD5400' },
        { numero: 6, nome: 'Produção intelectual internacionalizada',                           nome_curto: 'Produção',        cor: '#166B4A' },
        { numero: 7, nome: 'Ações de internacionalização com setor não acadêmico',              nome_curto: 'Setor não acad.', cor: '#A63333' },
    ];

    const MESES = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];

    const estado = {
        indicadores: [],
        baselines: [],
        totalIES: 0,
        totalPPGs: 0,
        carregado: false,
        sessao: null,
        dimSelecionada: null,
        showBaseline: true,
        baselineIes: 'consolidado',
    };

    function num(v, fallback) {
        const n = Number(v);
        return Number.isFinite(n) ? n : (fallback === undefined ? 0 : fallback);
    }

    function texto(v) {
        return (v === null || v === undefined) ? '' : String(v);
    }

    function clampPct(n) {
        return Math.max(0, Math.min(100, Math.round(num(n))));
    }

    function dataISO(v) {
        if (!v) return '';
        if (typeof v === 'object') {
            const d = typeof v.toDate === 'function' ? v.toDate() : (v instanceof Date ? v : null);
            if (!d || isNaN(d)) return '';
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        }
        const s = String(v).trim();
        return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : '';
    }

    function normalizarIndicador(d) {
        const dim = Math.trunc(num(d.dim, 0));
        const bruto = d.valor;
        const temValor = bruto !== null && bruto !== undefined && bruto !== '' && Number.isFinite(Number(bruto));
        return {
            id: texto(d.id),
            dim,
            tipo: d.tipo === 'auto' ? 'auto' : 'manual',
            nome: texto(d.nome),
            valor: temValor ? Number(bruto) : null,
            meta: num(d.meta, 0),
            unidade: texto(d.unidade),
            fonte_auto: texto(d.fonte_auto),
            atualizado_por: texto(d.atualizado_por),
            atualizado_em: dataISO(d.atualizado_em),
            proxima: dataISO(d.proxima),
            observacao: texto(d.observacao),
            ordem: num(d.ordem, 0),
        };
    }

    function normalizarBaseline(d) {
        if (!Array.isArray(d.vals)) return null;
        return {
            id: texto(d.id),
            label: texto(d.label) || texto(d.ies) || texto(d.id),
            vals: Array.from({ length: 7 }, (_, i) => clampPct(d.vals[i])),
            ordem: num(d.ordem, 0),
        };
    }

    function hojeISO() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function formatISO(iso) {
        if (!iso) return '—';
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));
        if (!m) return fmtData(iso);
        const idx = parseInt(m[2], 10) - 1;
        if (idiomaAtual() !== 'pt-BR' && idx >= 0 && idx < 12) {
            try {
                const d = new Date(Number(m[1]), idx, Number(m[3]));
                const mesLoc = new Intl.DateTimeFormat(idiomaAtual(), { month: 'short' }).format(d).replace(/\.$/, '');
                return `${m[3]}/${mesLoc}/${m[1]}`;
            } catch (_) {}
        }
        const mes = MESES[idx];
        return mes ? `${m[3]}/${mes}/${m[1]}` : fmtData(iso);
    }

    function mesesEntre(isoA, isoB) {
        if (!isoA || !isoB) return null;
        const [a1, m1] = String(isoA).split('-').map(n => parseInt(n, 10));
        const [a2, m2] = String(isoB).split('-').map(n => parseInt(n, 10));
        if (![a1, m1, a2, m2].every(Number.isFinite)) return null;
        return (a2 - a1) * 12 + (m2 - m1);
    }

    function venceu(iso) {
        if (!iso) return true;
        return iso < hojeISO();
    }

    function isMoeda(unidade, ind) {
        const u = (unidade || (ind && ind.unidade) || '').trim().toLowerCase();
        if (u === 'r$' || u === 'brl' || u === 'reais') return true;
        if (ind && (ind.id === 'dim1-ind3' || ind.id === 'dim5-ind3')) return true;
        if (ind && ind.nome && /orçamento|investido/i.test(ind.nome)) return true;
        return false;
    }

    function formatValor(valor, unidade, ind) {
        if (valor === null || valor === undefined) return '—';
        if (isMoeda(unidade, ind)) return fmtMoeda(valor);
        if (unidade === 'sim/não' || unidade === 'sim/nao') return valor ? tr('Sim') : tr('Não');
        return valor.toLocaleString(idiomaAtual()) + (unidade ? ` ${tr(unidade)}` : '');
    }

    function formatMeta(meta, unidade, ind) {
        if (isMoeda(unidade, ind)) return fmtMoeda(meta);
        return num(meta).toLocaleString(idiomaAtual()) + (unidade && !unidade.startsWith('sim') ? ` ${tr(unidade)}` : '');
    }

    function indicadores() {
        return estado.indicadores;
    }

    function indDaDim(n) {
        return indicadores().filter(i => i.dim === n);
    }

    function dimDe(n) {
        const d = DIMENSOES[n - 1];
        if (d) return Object.assign({}, d, { nome: tr(d.nome), nome_curto: tr(d.nome_curto) });
        return { numero: n, nome: tr('Dimensão %{n}', { n }), nome_curto: `D${n}`, cor: '#999' };
    }

    function corDim(n) {
        return cor(dimDe(n).cor, '#999');
    }

    function faixaCor(pct) {
        if (pct >= 50) return cor('#2E7D32');
        if (pct >= 25) return cor('#d97706');
        return cor('#c0392b');
    }

    function calcD3D4(n) {
        if (!window.D3D4) return null;
        try {
            return n === 3
                ? window.D3D4.calcularD3(REDE, { totalPPGs: estado.totalPPGs })
                : window.D3D4.calcularD4(REDE, { totalIES: estado.totalIES });
        } catch (e) {
            console.warn('[dimensoes] falha no calculo D3/D4:', e);
            return null;
        }
    }

    function usaOperacional(n) {
        return (n === 3 || n === 4)
            && !!window.D3D4
            && typeof window.D3D4.temDadosCI === 'function'
            && window.D3D4.temDadosCI();
    }

    function scoreOperacional(n) {
        if (!usaOperacional(n)) return null;
        const r = calcD3D4(n);
        return r ? clampPct(r.score) : null;
    }

    function pctDim(n) {
        const op = scoreOperacional(n);
        if (op !== null) return op;

        const lista = indDaDim(n);
        if (!lista.length) return 0;

        const soma = lista.reduce((acc, i) => {
            const v = i.valor === null ? 0 : i.valor;
            const m = i.meta === 0 ? 1 : i.meta;
            return { v: acc.v + v, m: acc.m + m };
        }, { v: 0, m: 0 });

        if (!(soma.m > 0)) return 0;
        return clampPct(soma.v * 100 / soma.m);
    }

    function isPendente(i) {
        return i.tipo === 'manual' && (!i.atualizado_em || venceu(i.proxima));
    }

    function pendentes() {
        return indicadores().filter(isPendente).sort((a, b) => {
            if (!a.atualizado_em && b.atualizado_em) return -1;
            if (a.atualizado_em && !b.atualizado_em) return 1;
            return (a.proxima || '').localeCompare(b.proxima || '');
        });
    }

    function isDark() {
        if (document.documentElement.classList.contains('darkmode')) return true;
        return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }

    function consolidado() {
        const n = estado.baselines.length;
        if (!n) return null;
        const somas = [0, 0, 0, 0, 0, 0, 0];
        estado.baselines.forEach(b => b.vals.forEach((v, i) => { somas[i] += v; }));
        return somas.map(s => Math.round(s / n));
    }

    function getBaseline() {
        if (!estado.showBaseline) return null;
        const itens = estado.baselineItems || [];
        if (itens.length) {
            const filtrados = estado.baselineIes === 'consolidado'
                ? itens
                : itens.filter(it => String(it.ies || '').toUpperCase() === String(estado.baselineIes || '').toUpperCase());
            if (filtrados.length) {
                return [1, 2, 3, 4, 5, 6, 7].map(d => {
                    const sub = filtrados.filter(it => Number(it.dimensao) === d && it.valor !== null);
                    return sub.length
                        ? Math.round(sub.reduce((acc, it) => acc + Number(it.valor || 0), 0) / sub.length)
                        : 0;
                });
            }
        }
        if (!estado.baselines.length) return null;
        if (estado.baselineIes === 'consolidado') return consolidado();
        const b = estado.baselines.find(x => x.id === estado.baselineIes);
        return b ? b.vals : null;
    }

    function renderMeta() {
        const subt = document.getElementById('dm-subt');
        if (!subt) return;

        if (!estado.carregado) {
            subt.textContent = tr('Anexo III · 7 dimensões · carregando indicadores…');
            return;
        }

        const total = indicadores().length;
        const ultima = indicadores().reduce((max, i) => (
            i.atualizado_em && i.atualizado_em > max ? i.atualizado_em : max
        ), '');

        if (ultima) {
            subt.textContent = total === 1
                ? tr('Anexo III · 7 dimensões · %{n} indicador · última atualização: %{data}', { n: total, data: formatISO(ultima) })
                : tr('Anexo III · 7 dimensões · %{n} indicadores · última atualização: %{data}', { n: total, data: formatISO(ultima) });
        } else {
            subt.textContent = total === 1
                ? tr('Anexo III · 7 dimensões · %{n} indicador · sem atualizações ainda', { n: total })
                : tr('Anexo III · 7 dimensões · %{n} indicadores · sem atualizações ainda', { n: total });
        }
    }

    function renderRadar() {
        const svg = document.getElementById('dm-radar-svg');
        if (!svg) return;

        const cx = 130, cy = 130, R = 90;
        const valores = [1, 2, 3, 4, 5, 6].map(n => ({ dim: n, pct: pctDim(n) }));

        const eixos = valores.map((v, i) => {
            const ang = -Math.PI / 2 + i * (Math.PI * 2 / 6);
            return {
                dim: v.dim,
                pct: v.pct,
                x: cx + R * Math.cos(ang),
                y: cy + R * Math.sin(ang),
                px: cx + (R * v.pct / 100) * Math.cos(ang),
                py: cy + (R * v.pct / 100) * Math.sin(ang),
                ang,
            };
        });

        const dark = isDark();
        const ringColor = dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
        const fillColor = dark ? cor('#5DCAA5') : cor('#3B6D11');
        const fillOp    = dark ? 0.2 : 0.15;

        let html = '';

        [0.3, 0.6, 0.9].forEach(k => {
            const pts = [0, 1, 2, 3, 4, 5].map(i => {
                const ang = -Math.PI / 2 + i * (Math.PI * 2 / 6);
                return `${cx + R * k * Math.cos(ang)},${cy + R * k * Math.sin(ang)}`;
            }).join(' ');
            html += `<polygon points="${pts}" fill="none" stroke="${ringColor}" stroke-width="1" />`;
        });

        eixos.forEach(e => {
            html += `<line x1="${cx}" y1="${cy}" x2="${e.x}" y2="${e.y}" stroke="${ringColor}" stroke-width="1" />`;
        });

        const baseline = getBaseline();
        if (baseline) {
            const basePts = baseline.slice(0, 6).map((v, i) => {
                const ang = -Math.PI / 2 + i * (Math.PI * 2 / 6);
                return `${(cx + R * v / 100 * Math.cos(ang)).toFixed(1)},${(cy + R * v / 100 * Math.sin(ang)).toFixed(1)}`;
            }).join(' ');
            html += `<polygon points="${basePts}" fill="#999" fill-opacity="0.06" stroke="#999" stroke-width="1.5" stroke-dasharray="5,3" />`;
        }

        const polyPts = eixos.map(e => `${e.px.toFixed(1)},${e.py.toFixed(1)}`).join(' ');
        html += `<polygon class="dm-radar-poly" points="${polyPts}" fill="${fillColor}" fill-opacity="${fillOp}" stroke="${fillColor}" stroke-width="1.5" />`;

        eixos.forEach(e => {
            html += `<circle cx="${e.px.toFixed(1)}" cy="${e.py.toFixed(1)}" r="3" fill="${faixaCor(e.pct)}" />`;
        });

        if (baseline) {
            baseline.slice(0, 6).forEach((v, i) => {
                const ang = -Math.PI / 2 + i * (Math.PI * 2 / 6);
                const bx = cx + R * v / 100 * Math.cos(ang);
                const by = cy + R * v / 100 * Math.sin(ang);
                html += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="2" fill="#999" stroke="${dark ? '#1a1a1a' : '#fafafa'}" stroke-width="1" />`;
            });
        }

        eixos.forEach(e => {
            const lx = cx + (R + 14) * Math.cos(e.ang);
            const ly = cy + (R + 14) * Math.sin(e.ang);
            const anchor = Math.abs(Math.cos(e.ang)) < 0.2 ? 'middle'
                         : Math.cos(e.ang) > 0 ? 'start' : 'end';
            html += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="middle" class="dm-radar-lbl">`
                  + `<tspan x="${lx.toFixed(1)}" dy="-4">${esc(e.dim + '. ' + dimDe(e.dim).nome_curto)}</tspan>`
                  + `<tspan x="${lx.toFixed(1)}" dy="12" class="dm-radar-lbl-pct" fill="${faixaCor(e.pct)}">${e.pct}%</tspan>`
                  + `</text>`;
        });

        svg.innerHTML = html;

        const d7 = document.getElementById('dm-radar-d7');
        if (d7) {
            const pct7 = pctDim(7);
            const base7 = baseline && typeof baseline[6] === 'number' ? baseline[6] : null;
            d7.innerHTML =
                `<span class="dm-radar-d7-dot" style="background:${faixaCor(pct7)}"></span>`
              + `<span>7. ${esc(dimDe(7).nome_curto)}: <strong style="color:${faixaCor(pct7)}">${pct7}%</strong>`
              + (base7 !== null ? ` <small style="opacity:0.75;">${esc(tr('(base: %{pct}%)', { pct: base7 }))}</small>` : '')
              + `</span>`;
        }
    }

    function cardDim(n, baseline) {
        const dim = dimDe(n);
        const lista = indDaDim(n);
        const pct = pctDim(n);
        const op = usaOperacional(n);
        const preenchidos = lista.filter(i => i.valor !== null).length;
        const pend = lista.filter(isPendente).length;
        const c = faixaCor(pct);
        const ativo = estado.dimSelecionada === n ? ' active' : '';
        const atencao = n === 7 && pend > 0
            ? `<span class="dm-dim-atencao">${esc(tr('atenção prioritária'))}</span>` : '';

        const fonteBadge = op
            ? `<span class="dm-val-fonte dm-val-operacional" title="${esc(tr('Calculado automaticamente a partir do módulo Currículo Internacional'))}">${esc(tr('auto'))}</span>`
            : `<span class="dm-val-fonte dm-val-indicadores" title="${esc(tr('Calculado a partir dos indicadores da dimensão'))}">${esc(tr('ind.'))}</span>`;

        let resumo;
        if (op) {
            const cfg = n === 3 ? window.D3D4.INDICADORES_D3 : window.D3D4.INDICADORES_D4;
            resumo = esc(tr('%{n} ind. operacionais · curriculo-internacional/', { n: Object.keys(cfg || {}).length }));
        } else if (!estado.carregado) {
            resumo = esc(tr('carregando…'));
        } else if (!lista.length) {
            resumo = esc(tr('sem indicadores cadastrados'));
        } else {
            resumo = esc(tr('%{n} ind. · %{preenchidos} preenchidos', { n: lista.length, preenchidos }))
                   + (pend ? ` · <span class="dm-dim-pend">${esc(tr('%{n} pendentes', { n: pend }))}</span>` : '');
        }

        let deltaHtml = '';
        if (baseline) {
            const baseVal = clampPct(baseline[n - 1]);
            const delta = pct - baseVal;
            const cls = delta > 0 ? 'dm-dim-delta--pos' : delta < 0 ? 'dm-dim-delta--neg' : 'dm-dim-delta--zero';
            const sign = delta > 0 ? '+' : '';
            deltaHtml = `
                <div class="dm-dim-baseline">
                    <span class="dm-dim-baseline-dots">
                        <span class="dm-dim-baseline-dot"></span>
                        <span class="dm-dim-baseline-dot"></span>
                        <span class="dm-dim-baseline-dot"></span>
                    </span>
                    <span>${baseVal}%</span>
                    <span class="dm-dim-delta ${cls}">${sign}${delta}pp</span>
                </div>
            `;
        }

        return `
            <button type="button" class="dm-dim-card${ativo}"
                    data-dim="${n}" style="--dm-dim-color:${c}">
                <span class="dm-dim-badge" style="background:${c}">${n}</span>
                <div class="dm-dim-body">
                    <div class="dm-dim-nome">${esc(dim.nome)}</div>
                    <div class="dm-dim-bar"><span style="width:${pct}%;background:${c}"></span></div>
                    <div class="dm-dim-resumo">
                        ${resumo}
                        ${atencao}
                    </div>
                    ${deltaHtml}
                </div>
                <span class="dm-dim-pct">
                    <span style="color:${c}">${pct}%</span>
                    ${fonteBadge}
                </span>
            </button>
        `;
    }

    function renderGrid() {
        const grid = document.getElementById('dm-grid');
        if (!grid) return;
        const baseline = getBaseline();
        grid.innerHTML = [1, 2, 3, 4, 5, 6, 7].map(n => cardDim(n, baseline)).join('');
    }

    function chipTipo(i) {
        if (i.tipo === 'auto') return `<span class="dm-chip dm-chip--auto">${esc(tr('AUTO'))}</span>`;
        if (isPendente(i))     return `<span class="dm-chip dm-chip--pendente">${esc(tr('PENDENTE'))}</span>`;
        return `<span class="dm-chip dm-chip--manual">${esc(tr('MANUAL'))}</span>`;
    }

    function infoAux(i) {
        if (i.tipo === 'auto') {
            return `<div class="dm-ind-aux">${esc(tr('Calculado a partir de: %{fonte}', { fonte: i.fonte_auto || tr('dados do sistema') }))}</div>`;
        }
        if (!i.atualizado_em) {
            const txt = i.proxima
                ? tr('Nunca preenchido · venceu em %{data}', { data: formatISO(i.proxima) })
                : tr('Nunca preenchido');
            return `<div class="dm-ind-aux dm-ind-aux--danger">${esc(txt)}</div>`;
        }
        const quem = i.atualizado_por || tr('responsável não informado');
        const dataAt = formatISO(i.atualizado_em);
        if (venceu(i.proxima)) {
            const m = mesesEntre(i.proxima, hojeISO());
            let txt;
            if (m === null || m <= 0) {
                txt = tr('Atualizado por %{quem} em %{data} · atualização vencida', { quem, data: dataAt });
            } else if (m === 1) {
                txt = tr('Atualizado por %{quem} em %{data} · atualização vencida há 1 mês', { quem, data: dataAt });
            } else {
                txt = tr('Atualizado por %{quem} em %{data} · atualização vencida há %{m} meses', { quem, data: dataAt, m });
            }
            return `<div class="dm-ind-aux dm-ind-aux--danger">${esc(txt)}</div>`;
        }
        return `<div class="dm-ind-aux">${esc(tr('Atualizado por %{quem} em %{data} · próxima: %{proxima}', { quem, data: dataAt, proxima: formatISO(i.proxima) }))}</div>`;
    }

    function miniBar(i) {
        if (i.unidade === 'sim/não') return '';
        if (i.valor === null) return '';
        if (!(i.meta > 0)) return '';
        const pct = clampPct(i.valor / i.meta * 100);
        return `<div class="dm-ind-bar"><span style="width:${pct}%;background:${faixaCor(pct)}"></span></div>`;
    }

    function cardInd(i) {
        const cls = i.tipo === 'auto' ? 'dm-ind-auto'
                  : isPendente(i)     ? 'dm-ind-manual dm-ind-pendente'
                  :                     'dm-ind-manual';

        let botao = '';
        if (i.tipo === 'manual') {
            const pend = isPendente(i);
            const label = i.valor === null ? tr('Preencher') : tr('Editar');
            botao = `<button type="button" class="dm-ind-btn ${pend ? 'dm-ind-btn--danger' : 'dm-ind-btn--outline'}" data-acao="editar" data-id="${esc(i.id)}">${esc(label)}</button>`;
        }

        return `
            <article class="dm-ind ${cls}" data-id="${esc(i.id)}">
                <div class="dm-ind-head">
                    ${chipTipo(i)}
                    <div class="dm-ind-nome">${esc(i.nome || tr('(indicador sem nome)'))}</div>
                </div>
                ${infoAux(i)}
                ${miniBar(i)}
                <div class="dm-ind-valores">
                    <span class="dm-ind-atual">${esc(formatValor(i.valor, i.unidade, i))}</span>
                    <span class="dm-ind-meta">${esc(tr('meta: %{meta}', { meta: formatMeta(i.meta, i.unidade, i) }))}</span>
                </div>
                ${botao ? `<div class="dm-ind-acoes">${botao}</div>` : ''}
            </article>
        `;
    }

    function renderIndicadores() {
        const wrap = document.getElementById('dm-indicadores');
        if (!wrap) return;

        if (!estado.carregado) {
            carregando(wrap, tr('Carregando indicadores…'));
            return;
        }

        if (!indicadores().length) {
            vazio(wrap, 'dimensoes',
                tr('um indicador por dimensão, com o valor medido e a meta'));
            return;
        }

        if (estado.dimSelecionada === null) {
            wrap.innerHTML = `<div class="dm-vazio">${esc(tr('Selecione uma dimensão acima para ver seus indicadores.'))}</div>`;
            return;
        }

        if (usaOperacional(estado.dimSelecionada)) {
            wrap.innerHTML = renderIndicadoresOperacional(estado.dimSelecionada);
            return;
        }

        const n = estado.dimSelecionada;
        const lista = indDaDim(n);
        if (!lista.length) {
            wrap.innerHTML = `<div class="dm-vazio">${esc(tr('Nenhum indicador cadastrado para esta dimensão.'))}</div>`;
            return;
        }

        const countTxt = lista.length === 1
            ? tr('%{n} indicador', { n: lista.length })
            : tr('%{n} indicadores', { n: lista.length });

        wrap.innerHTML = `
            <div class="dm-indicadores-head">
                <h2>${esc(tr('Dimensão %{n} — %{nome}', { n, nome: dimDe(n).nome }))}</h2>
                <span class="dm-indicadores-count">${esc(countTxt)}</span>
            </div>
            <div class="dm-ind-lista">${lista.map(cardInd).join('')}</div>
        `;
    }

    function renderIndicadoresOperacional(n) {
        const cfg = (n === 3 ? window.D3D4.INDICADORES_D3 : window.D3D4.INDICADORES_D4) || {};
        const res = calcD3D4(n);
        if (!res) return `<div class="dm-vazio">${esc(tr('Não foi possível calcular esta dimensão.'))}</div>`;

        const chaves = Object.keys(cfg);
        const cards = chaves.map(key => {
            const c = cfg[key];
            const raw = res.indicadores[key];
            let valor;
            if (c.unidade === 'sim/não')   valor = raw ? tr('Sim') : tr('Não');
            else if (c.unidade === '%')    valor = num(raw) + '%';
            else                           valor = num(raw).toLocaleString(idiomaAtual());
            const unidade = (c.unidade === 'sim/não' || c.unidade === '%') ? '' : c.unidade;
            return `
                <div class="dm-op-card">
                    <div class="dm-op-icon"><i class="fi ${esc(c.icone)}" style="font-size:var(--fs-h3);" aria-hidden="true"></i></div>
                    <div class="dm-op-body">
                        <div class="dm-op-valor">${esc(valor)}${unidade ? ` <span class="dm-op-unidade">${esc(tr(unidade))}</span>` : ''}</div>
                        <div class="dm-op-titulo">${esc(tr(c.nome))}</div>
                        <div class="dm-op-desc">${esc(tr(c.descricao))}</div>
                    </div>
                </div>`;
        }).join('');

        return `
            <div class="dm-op-head">
                <h2>${esc(tr('Dimensão %{n} — %{nome}', { n, nome: dimDe(n).nome }))}</h2>
                <span class="dm-op-fonte" title="${esc(tr('Dados calculados automaticamente a partir do módulo Currículo Internacional'))}">
                    <i class="fi fi-rr-refresh" style="font-size:var(--fs-xs);" aria-hidden="true"></i> ${esc(tr('auto · curriculo-internacional/'))}
                </span>
            </div>
            <div class="dm-op-nota">
                ${tr('Score de <strong>%{score}%</strong> representa cobertura operacional: %{total} indicadores monitorados, quantos têm atividade registrada.', { score: clampPct(res.score), total: chaves.length })}
            </div>
            <div class="dm-op-grid">${cards}</div>
            <div class="dm-op-link">
                <a href="${window.CGT_ROTAS.base()}curriculo-internacional/">
                    ${esc(tr('Ver detalhes no módulo Currículo Internacional'))} <i class="fi fi-rr-arrow-right" style="font-size:var(--fs-xs);" aria-hidden="true"></i>
                </a>
            </div>
        `;
    }

    function linhaPendencia(i) {
        const m = mesesEntre(i.proxima, hojeISO());
        let aux;
        if (!i.atualizado_em) {
            aux = i.proxima
                ? tr('Nunca preenchido · venceu em %{data}', { data: formatISO(i.proxima) })
                : tr('Nunca preenchido');
        } else {
            const ult = formatISO(i.atualizado_em);
            if (m === null || m <= 0) aux = tr('Último: %{data} · vencido', { data: ult });
            else if (m === 1) aux = tr('Último: %{data} · vencido há 1 mês', { data: ult });
            else aux = tr('Último: %{data} · vencido há %{m} meses', { data: ult, m });
        }
        const botao = !i.atualizado_em ? tr('Preencher') : tr('Atualizar');
        const btnCls = !i.atualizado_em ? 'dm-ind-btn--danger' : 'dm-ind-btn--outline';
        return `
            <div class="dm-pend-row" data-id="${esc(i.id)}" data-dim="${i.dim}">
                <span class="dm-pend-badge" style="background:${corDim(i.dim)}">${i.dim}</span>
                <div class="dm-pend-info">
                    <div class="dm-pend-nome">${esc(i.nome || tr('(indicador sem nome)'))}</div>
                    <div class="dm-pend-aux">${esc(aux)}</div>
                </div>
                <span class="dm-chip dm-chip--manual">${esc(tr('MANUAL'))}</span>
                <button type="button" class="dm-ind-btn ${btnCls}" data-acao="ir-pend" data-id="${esc(i.id)}">${esc(botao)}</button>
            </div>
        `;
    }

    function renderPendencias() {
        const wrap = document.getElementById('dm-pendencias');
        const cnt = document.getElementById('dm-pend-count');
        if (!wrap) return;

        if (!estado.carregado) {
            if (cnt) cnt.textContent = '0';
            carregando(wrap, tr('Carregando pendências…'));
            return;
        }

        const lista = pendentes();
        if (cnt) cnt.textContent = String(lista.length);

        if (!indicadores().length) {
            wrap.innerHTML = `<div class="dm-vazio">${esc(tr('Nenhum indicador cadastrado ainda.'))}</div>`;
            return;
        }
        if (!lista.length) {
            wrap.innerHTML = `<div class="dm-pend-ok">${esc(tr('Todos os indicadores estão em dia.'))}</div>`;
            return;
        }
        wrap.innerHTML = lista.map(linhaPendencia).join('');
    }

    function popularSelectBaseline() {
        const sel = document.getElementById('dm-baseline-select');
        if (!sel || sel.dataset.populado === '1' || !estado.carregado) return;
        sel.dataset.populado = '1';
        while (sel.options.length > 1) sel.remove(1);
        estado.baselines.forEach(b => {
            const opt = document.createElement('option');
            opt.value = b.id;
            opt.textContent = b.label;
            sel.appendChild(opt);
        });
        sel.value = estado.baselineIes;
    }

    function renderBaselineUI() {
        const controles = document.getElementById('dm-baseline-controls');
        const legenda   = document.getElementById('dm-baseline-legenda');
        const evolEl    = document.getElementById('dm-baseline-evol');
        const iesDiv    = document.getElementById('dm-baseline-ies');

        popularSelectBaseline();

        const temBaselines = estado.baselines.length > 0;
        if (controles) controles.style.display = (estado.carregado && !temBaselines) ? 'none' : '';

        if (!legenda || !evolEl) return;

        const baseline = getBaseline();
        legenda.style.display = baseline ? '' : 'none';
        if (iesDiv) iesDiv.style.display = estado.showBaseline ? '' : 'none';
        if (!baseline) { evolEl.textContent = ''; return; }

        const atuais = [1, 2, 3, 4, 5, 6, 7].map(n => pctDim(n));
        const avgBase  = Math.round(baseline.reduce((a, b) => a + b, 0) / baseline.length);
        const avgAtual = Math.round(atuais.reduce((a, b) => a + b, 0) / atuais.length);
        const delta = avgAtual - avgBase;
        const c = delta > 0 ? 'var(--color-positive)' : delta < 0 ? 'var(--color-negative)' : 'var(--color-text-mid)';
        const sign = delta > 0 ? '+' : '';
        evolEl.innerHTML = `${esc(tr('Evolução desde o diagnóstico:'))} <strong style="color:${c}">${sign}${delta}pp</strong>`;
    }

    function renderAll() {
        renderMeta();
        renderRadar();
        renderGrid();
        renderIndicadores();
        renderPendencias();
        renderBaselineUI();
    }

    function elementoPorId(seletor, id) {
        return Array.prototype.find.call(
            document.querySelectorAll(seletor), el => el.dataset.id === id
        ) || null;
    }

    function abrirForm(indicador) {
        const card = elementoPorId('.dm-ind', indicador.id);
        if (!card) return;
        const jaAberto = card.querySelector('.dm-form');
        if (jaAberto) {
            const foco = jaAberto.querySelector('input, textarea, select');
            if (foco) foco.focus();
            return;
        }

        const valorAtual = indicador.valor === null ? '' : indicador.valor;
        const ehRs = isMoeda(indicador.unidade, indicador);
        const ehSN = indicador.unidade === 'sim/não';
        let inputHtml;
        if (ehSN) {
            inputHtml = `
                <select class="dm-form-input" data-campo="valor">
                    <option value="">${esc(tr('— selecione —'))}</option>
                    <option value="1" ${valorAtual === 1 ? 'selected' : ''}>${esc(tr('Sim'))}</option>
                    <option value="0" ${valorAtual === 0 ? 'selected' : ''}>${esc(tr('Não'))}</option>
                </select>`;
        } else {
            const step = ehRs ? '0.01' : '1';
            inputHtml = `<input type="number" class="dm-form-input" data-campo="valor" value="${esc(valorAtual)}" step="${step}" min="0" placeholder="${esc(ehRs ? tr('valor em R$') : tr('novo valor'))}">`;
        }

        const form = document.createElement('div');
        form.className = 'dm-form';
        form.innerHTML = `
            <label class="dm-form-label">
                ${indicador.unidade ? esc(tr('Valor (%{unidade})', { unidade: indicador.unidade })) : esc(tr('Valor'))}
                ${inputHtml}
            </label>
            <label class="dm-form-label">
                ${esc(tr('Observação (opcional)'))}
                <textarea class="dm-form-input" data-campo="obs" rows="2" placeholder="${esc(tr('Notas sobre a atualização…'))}">${esc(indicador.observacao)}</textarea>
            </label>
            <div class="dm-ind-aux">${esc(tr('Ambiente de teste: a alteração vale só nesta sessão e não é gravada no banco.'))}</div>
            <div class="dm-form-acoes">
                <button type="button" class="dm-ind-btn dm-ind-btn--save" data-acao="salvar" data-id="${esc(indicador.id)}">${esc(tr('Salvar'))}</button>
                <button type="button" class="dm-ind-btn dm-ind-btn--outline" data-acao="cancelar" data-id="${esc(indicador.id)}">${esc(tr('Cancelar'))}</button>
            </div>
        `;
        card.appendChild(form);
        const foco = form.querySelector('input, select');
        if (foco) foco.focus();
    }

    function salvarForm(indicador) {
        const card = elementoPorId('.dm-ind', indicador.id);
        if (!card) return;
        const form = card.querySelector('.dm-form');
        if (!form) return;
        const input = form.querySelector('[data-campo="valor"]');
        const obsEl = form.querySelector('[data-campo="obs"]');
        if (!input) return;
        const raw = input.value;
        if (raw === '' || raw === null || !Number.isFinite(Number(raw))) { input.focus(); return; }

        indicador.valor          = Number(raw);
        indicador.observacao     = obsEl ? obsEl.value.trim() : '';
        indicador.atualizado_por = tr('você (local)');
        indicador.atualizado_em  = hojeISO();
        const d = new Date();
        d.setMonth(d.getMonth() + 6);
        indicador.proxima = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

        renderAll();
    }

    function onGridClick(e) {
        const card = e.target.closest('.dm-dim-card');
        if (!card) return;
        const n = parseInt(card.dataset.dim, 10);
        estado.dimSelecionada = estado.dimSelecionada === n ? null : n;
        renderAll();
        const alvo = document.getElementById('dm-indicadores');
        if (estado.dimSelecionada && alvo) {
            alvo.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    function onIndicadoresClick(e) {
        const btn = e.target.closest('[data-acao]');
        if (!btn) return;
        const id = btn.dataset.id;
        const ind = indicadores().find(x => x.id === id);
        if (!ind) return;

        if      (btn.dataset.acao === 'editar')   abrirForm(ind);
        else if (btn.dataset.acao === 'salvar')   salvarForm(ind);
        else if (btn.dataset.acao === 'cancelar') {
            const form = btn.closest('.dm-form');
            if (form) form.remove();
        }
    }

    function onPendClick(e) {
        const btn = e.target.closest('[data-acao="ir-pend"]');
        if (!btn) return;
        const id = btn.dataset.id;
        const ind = indicadores().find(x => x.id === id);
        if (!ind) return;
        estado.dimSelecionada = ind.dim;
        renderAll();
        requestAnimationFrame(() => {
            const card = elementoPorId('.dm-ind', id);
            if (card) {
                card.scrollIntoView({ behavior: 'smooth', block: 'center' });
                abrirForm(ind);
            }
        });
    }

    function bind() {
        const grid = document.getElementById('dm-grid');
        if (grid) grid.addEventListener('click', onGridClick);

        const inds = document.getElementById('dm-indicadores');
        if (inds) inds.addEventListener('click', onIndicadoresClick);

        const pend = document.getElementById('dm-pendencias');
        if (pend) pend.addEventListener('click', onPendClick);

        const mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
        if (mq && mq.addEventListener) mq.addEventListener('change', renderRadar);
        new MutationObserver(renderRadar)
            .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

        const chkBaseline = document.getElementById('dm-show-baseline');
        if (chkBaseline) {
            chkBaseline.addEventListener('change', e => {
                estado.showBaseline = e.target.checked;
                renderAll();
            });
        }

        const selBaseline = document.getElementById('dm-baseline-select');
        if (selBaseline) {
            selBaseline.addEventListener('change', e => {
                estado.baselineIes = e.target.value;
                renderAll();
            });
        }
    }

    function tipoRegistro(d) {
        const r = texto(d.registro).trim().toLowerCase();
        if (r) return r;
        if (Array.isArray(d.ppgs)) return 'ies';
        if (d.ppg || d.discentes_matriculados !== undefined) return 'disciplina';
        if (d.publico_estimado !== undefined || d.data_inicio) return 'evento';
        if (d.vagas !== undefined || d.publico_alvo) return 'curso';
        return '';
    }

    function distintos(lista, campo) {
        const s = new Set();
        lista.forEach(d => { const v = texto(d[campo]).trim(); if (v) s.add(v); });
        return s.size;
    }

    function prepararCurriculo(docs) {
        const marca = d => Object.assign({}, d, { rede: REDE });

        const disciplinas = docs.filter(d => tipoRegistro(d) === 'disciplina').map(marca);
        const cursos      = docs.filter(d => tipoRegistro(d) === 'curso').map(marca);
        const eventos     = docs.filter(d => tipoRegistro(d) === 'evento').map(marca);
        const ies         = docs.filter(d => tipoRegistro(d) === 'ies');

        window.CI_DISCIPLINAS        = disciplinas;
        window.CI_CURSOS_CAPACITACAO = cursos;
        window.CI_EVENTOS_CAMPUS     = eventos;

        estado.totalIES = ies.length
            || distintos(disciplinas.concat(cursos, eventos), 'ies');
        estado.totalPPGs = ies.reduce((s, d) => s + (Array.isArray(d.ppgs) ? d.ppgs.length : 0), 0)
            || distintos(disciplinas, 'ppg');
    }

    function renderCadastro() {
        const host = document.getElementById('dm-cadastro');
        if (!host || !window.CGT_FORM || !window.CGT_CAMPOS_DE) return;

        const blocos = [
            { colecao: 'dimensoes', titulo: tr('Cadastrar indicador medido'),
              principais: ['dim', 'nome', 'valor', 'meta', 'ies', 'periodo_referencia'],
              ajuda: tr('Um indicador por documento, com a dimensão (1 a 7) e o período de referência. O painel compara valor contra meta.') },
            { colecao: 'dimensoes_baseline', titulo: tr('Cadastrar linha de base'),
              principais: ['ies', 'dim', 'valor'],
              ajuda: tr('O ponto de partida de cada IES, por dimensão. Sem ele não há como medir evolução — e evolução é o que a CAPES avalia.') },
        ];

        host.innerHTML = '';
        for (const b of blocos) {
            const escopo = window.CGT.escopoDeEscrita(b.colecao, estado.sessao);
            if (!escopo) continue;
            const catalogo = window.CGT_CAMPOS_DE(b.colecao);
            if (!catalogo) continue;
            const div = document.createElement('div');
            host.appendChild(div);
            window.CGT_FORM.render(div, {
                colecao: b.colecao,
                titulo: b.titulo,
                ajuda: b.ajuda,
                campos: catalogo.campos.filter(c => !(c.nome in escopo)),
                fixos: escopo,
                principais: b.principais,
                aoSalvar: init,
            });
        }
    }

    async function init() {
        bind();
        renderAll();

        const [inds, bases, curriculo] = await Promise.all([
            carregar('dimensoes',          { ordenarPor: 'ordem' }),
            carregar('dimensoes_baseline', { ordenarPor: 'ordem' }),
            carregar('curriculo_internacional'),
        ]);

        estado.indicadores = inds
            .map(normalizarIndicador)
            .filter(i => i.dim >= 1 && i.dim <= 7);

        estado.baselines = bases
            .map(normalizarBaseline)
            .filter(Boolean);

        prepararCurriculo(curriculo);

        estado.sessao = await window.CGT.sessao();
        const redeBl = (estado.sessao && estado.sessao.rede) || (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || (window.CGT && window.CGT.REDE) || 'gaia';
        const tokenBl = localStorage.getItem('cgt_token');
        const headersBl = tokenBl ? { Authorization: 'Bearer ' + tokenBl } : {};
        estado.baselineItems = await fetch('/api/indicadores/' + encodeURIComponent(redeBl) + '/baseline-items', {
            headers: headersBl,
            credentials: 'include',
        }).then(r => (r.ok ? r.json() : [])).catch(() => []);
        estado.carregado = true;
        renderAll();
        renderCadastro();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
