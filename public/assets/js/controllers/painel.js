
(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

    const { carregar, carregarDoc, esc, cor, vazio, carregando, fmtMoeda, fmtData } = window.CGT;

    const DIMENSOES = [
        { numero: 1, nome_curto: tr('Governança') },
        { numero: 2, nome_curto: tr('Cooperação') },
        { numero: 3, nome_curto: tr('Internacionalização do currículo') },
        { numero: 4, nome_curto: tr('Internacionalização em casa') },
        { numero: 5, nome_curto: tr('Mobilidade') },
        { numero: 6, nome_curto: tr('Produção intelectual') },
        { numero: 7, nome_curto: tr('Setor não acadêmico') },
    ];

    const REGIOES = [
        { key: 'europa',                label: tr('Europa') },
        { key: 'america_latina_caribe', label: tr('Am. Latina e Caribe') },
        { key: 'america_norte',         label: tr('Am. Norte') },
        { key: 'africa',                label: tr('África') },
        { key: 'asia',                  label: tr('Ásia') },
        { key: 'oceania',               label: tr('Oceania') },
        { key: 'brics',                 label: 'BRICS' },
    ];
    const REGIAO_OUTRA = { key: '__outra', label: tr('Outra / não classificada') };

    const TIPOS_PROD = [
        { key: 'artigo',   label: tr('Artigos'),   cor: '#378ADD' },
        { key: 'capitulo', label: tr('Capítulos'), cor: '#534AB7' },
        { key: 'anais',    label: tr('Anais'),     cor: '#1D9E75' },
        { key: 'livro',    label: tr('Livros'),    cor: '#D85A30' },
        { key: 'tecnica',  label: tr('Técnica'),   cor: '#888780' },
    ];

    const VINCULOS = {
        discente: { label: tr('Discente'), cls: 'pn-v-discente' },
        docente:  { label: tr('Docente'),  cls: 'pn-v-docente'  },
        tecnico:  { label: tr('Técnico'),  cls: 'pn-v-tecnico'  },
        externo:  { label: tr('Externo'),  cls: 'pn-v-externo'  },
    };

    const MESES = [
        tr('jan'), tr('fev'), tr('mar'), tr('abr'), tr('mai'), tr('jun'),
        tr('jul'), tr('ago'), tr('set'), tr('out'), tr('nov'), tr('dez'),
    ];

    const UF_REGIAO = (() => {
        const grupos = {
            Norte:        'AC AM AP PA RO RR TO',
            Nordeste:     'AL BA CE MA PB PE PI RN SE',
            'Centro-Oeste': 'DF GO MT MS',
            Sudeste:      'ES MG RJ SP',
            Sul:          'PR RS SC',
        };
        const m = {};
        Object.keys(grupos).forEach(r => grupos[r].split(' ').forEach(uf => { m[uf] = r; }));
        return m;
    })();

    const BENEF_PREVIA = 5;

    const estado = {
        carregado: false,
        config: null,
        orcamento: [],
        temas: [],
        planos: [],
        dims: [],
        convenios: [],
        pubs: [],
        benef: [],
        ies: [],
        riscos: [],

        termos: [],
        reunioes: [],

        dimDocs: {},

        tem: { mobilidade: false, comunicacao: false, comiteGestor: false },
    };

    function n0(v) {
        const x = Number(v);
        return Number.isFinite(x) ? x : 0;
    }

    function pct(a, b) {
        const d = n0(b);
        if (d <= 0) return 0;
        return Math.round((n0(a) * 100) / d);
    }

    function clampPct(v) {
        return Math.max(0, Math.min(100, Math.round(n0(v))));
    }

    function soma(lista, campo) {
        return lista.reduce((s, o) => s + n0(o && o[campo]), 0);
    }

    function faixaCor(p) {
        const dark = isDark();
        if (p >= 50) return dark ? '#f1f5f9' : '#1e293b';
        if (p >= 25) return dark ? '#cbd5e1' : '#475569';
        return dark ? '#94a3b8' : '#64748b';
    }

    function fmtCurto(v) {
        const x = n0(v);
        if (x >= 1000000) return tr('R$ %{valor}M', { valor: (x / 1000000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) });
        if (x >= 1000)    return tr('R$ %{valor} mil', { valor: (x / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) });
        return fmtMoeda(x);
    }

    function fmtMesAno(iso) {
        if (!iso) return null;
        const m = /^(\d{4})-(\d{2})/.exec(String(iso));
        if (!m) return String(iso);
        const mes = Number(m[2]);
        return (MESES[mes - 1] || m[2]) + '/' + m[1];
    }

    function isDark() {
        if (document.documentElement.classList.contains('darkmode')) return true;
        return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    }

    function el(id) {
        return document.getElementById(id);
    }

    function ordenarPor(lista, campo, alt) {
        return lista.slice().sort((a, b) => {
            const va = a && a[campo], vb = b && b[campo];
            const na = Number(va), nb = Number(vb);
            if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb;
            const sa = String((a && a[alt]) || ''), sb = String((b && b[alt]) || '');
            return sa.localeCompare(sb, 'pt-BR');
        });
    }

    function temaProgresso(t) {
        const planos = Array.isArray(t && t.planos) ? t.planos : [];
        if (!planos.length) return null;
        return clampPct(soma(planos, 'progresso') / planos.length);
    }

    function temaPendente(t) {
        return t.pendencia === true;
    }

    function orcDe(escopo) {
        return ordenarPor(estado.orcamento.filter(o => o && o.escopo === escopo), 'ordem', 'nome');
    }

    function orcBase() {
        const porTema = orcDe('tema');
        return porTema.length ? porTema : orcDe('ies');
    }

    function dimensoesComPct() {
        const acc = new Map();
        estado.dims.forEach(d => {
            if (!d) return;
            const num = Number(d.dim != null ? d.dim : d.numero);
            if (!Number.isFinite(num) || num < 1 || num > 7) return;
            const cur = acc.get(num) || { v: 0, m: 0, pct: null };
            if (d.pct != null && Number.isFinite(Number(d.pct))) cur.pct = clampPct(d.pct);
            if (d.meta != null) {
                cur.v += n0(d.valor);
                cur.m += n0(d.meta);
            }
            acc.set(num, cur);
        });

        const out = [];
        DIMENSOES.forEach(meta => {
            const a = acc.get(meta.numero);
            let p;
            if (a) {
                p = a.pct != null ? a.pct : clampPct(pct(a.v, a.m));
            } else {
                return;
            }
            out.push({ numero: meta.numero, nome_curto: meta.nome_curto, pct: p });
        });

        if (!out.length && Array.isArray(estado.ies) && estado.ies.length) {
            DIMENSOES.forEach((meta, idx) => {
                const vals = [];
                estado.ies.forEach(r => {
                    const arr = Array.isArray(r && r.atual) && r.atual.length > idx
                        ? r.atual
                        : (Array.isArray(r && r.base) ? r.base : []);
                    const v = Number(arr[idx]);
                    if (Number.isFinite(v)) vals.push(v);
                });
                const media = vals.length
                    ? clampPct(vals.reduce((a, b) => a + b, 0) / vals.length)
                    : null;
                if (media !== null) {
                    out.push({ numero: meta.numero, nome_curto: meta.nome_curto, pct: media });
                }
            });
        }

        return out;
    }

    function normalizarRegiao(raw) {
        if (!raw) return '';
        const s = String(raw).trim().toLowerCase().replace(/[\s-]+/g, '_');
        if (s === 'america_norte' || s === 'am_norte' || s === 'norte_america') return 'america_norte';
        if (s === 'america_latina_caribe' || s === 'america_latina' || s === 'america_sul' || s === 'am_latina') return 'america_latina_caribe';
        if (s === 'europa') return 'europa';
        if (s === 'africa') return 'africa';
        if (s === 'asia') return 'asia';
        if (s === 'oceania') return 'oceania';
        if (s === 'brics') return 'brics';
        return s;
    }

    const PAISES_BRICS = new Set([
        'brasil', 'brazil', 'bra',
        'russia', 'rússia', 'rus', 'federação russa', 'federacao russa',
        'india', 'índia', 'ind',
        'china', 'chn',
        'africa do sul', 'áfrica do sul', 'zaf', 'south africa',
        'egito', 'egypt', 'egy',
        'etiopia', 'etiópia', 'ethiopia', 'eth',
        'ira', 'irã', 'iran', 'irn',
        'emirados arabes unidos', 'emirados árabes unidos', 'are', 'united arab emirates', 'eau', 'uae',
        'arabia saudita', 'arábia saudita', 'sau', 'saudi arabia',
        'indonesia', 'indonésia', 'idn'
    ]);

    function isPaisBrics(pais, doc) {
        if (!pais && !doc) return false;
        if (doc && (doc.is_brics === true || doc.brics === true || doc.brics === 1 || doc._brics === true)) return true;
        const norm = String(pais || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
        return PAISES_BRICS.has(norm);
    }

    function conveniosPorRegiao() {
        const mapa = new Map();
        REGIOES.filter(r => r.key !== 'brics').forEach(r => {
            mapa.set(r.key, { key: r.key, label: r.label, convenios: 0, paises: new Set(), beneficiarios: 0 });
        });

        const bricsRow = { key: 'brics', label: 'BRICS', convenios: 0, paises: new Set(), beneficiarios: 0 };
        const paisesGerais = new Set();

        estado.convenios.forEach(c => {
            if (!c) return;
            const pais = String(c.pais || '').trim();
            const benef = n0(c.beneficiarios);

            if (pais) {
                paisesGerais.add(pais);
            }

            if (isPaisBrics(pais, c)) {
                bricsRow.convenios += 1;
                bricsRow.beneficiarios += benef;
                if (pais) bricsRow.paises.add(pais);
            }

            const regiaoBruta = c.regiao_geografica || c.regiao || c.regiao_geografica_parceiro || '';
            let key = normalizarRegiao(regiaoBruta);
            // BRICS não é continente: registros legados com 'brics' são reclassificados pelo país.
            if (key === 'brics' || !key) {
                const derivada = window.CGT_LISTAS && window.CGT_LISTAS.derivarContinentePorPais
                    ? window.CGT_LISTAS.derivarContinentePorPais(pais) : null;
                key = derivada ? normalizarRegiao(derivada) : '';
            }
            let alvo = mapa.get(key);
            if (!alvo) {
                alvo = mapa.get(REGIAO_OUTRA.key);
                if (!alvo) {
                    alvo = { key: REGIAO_OUTRA.key, label: REGIAO_OUTRA.label, convenios: 0, paises: new Set(), beneficiarios: 0 };
                    mapa.set(REGIAO_OUTRA.key, alvo);
                }
            }
            alvo.convenios += 1;
            alvo.beneficiarios += benef;
            if (pais) { alvo.paises.add(pais); }
        });

        const linhasGeograficas = Array.from(mapa.values())
            .filter(r => r.key !== REGIAO_OUTRA.key || r.convenios > 0)
            .map(r => ({ key: r.key, label: r.label, convenios: r.convenios, paises: r.paises.size, beneficiarios: r.beneficiarios }))
            .sort((a, b) => (b.convenios - a.convenios) || a.label.localeCompare(b.label, 'pt-BR'));

        const linhaBrics = {
            key: 'brics',
            label: 'BRICS',
            convenios: bricsRow.convenios,
            paises: bricsRow.paises.size,
            beneficiarios: bricsRow.beneficiarios,
            isSeparada: true
        };

        const totalRegioesGeograficas = linhasGeograficas.length;
        const cobertasGeograficas = linhasGeograficas.filter(r => r.convenios > 0).length;

        return {
            linhas: linhasGeograficas,
            linhaBrics,
            totais: {
                convenios: estado.convenios.length,
                paises: paisesGerais.size,
                beneficiarios: soma(estado.convenios, 'beneficiarios'),
                cobertas: cobertasGeograficas,
                regioes: totalRegioesGeograficas,
            },
        };
    }

    function resumoProducao() {
        if (estado.resumoPubs) return estado.resumoPubs;
        const pubs = estado.pubs;
        const tipos = {};
        TIPOS_PROD.forEach(t => { tipos[t.key] = 0; });
        pubs.forEach(p => {
            const k = String((p && p.tipo) || '');
            if (Object.prototype.hasOwnProperty.call(tipos, k)) tipos[k] += 1;
        });
        return {
            detectadas: pubs.length,
            validadas: pubs.filter(p => p && p.status === 'validado').length,
            coautoria_intl: pubs.filter(p => p && (p.coautoria === 'internacional' || p.coautoria === true || p.coautoria_internacional === true)).length,
            citam_capes: pubs.filter(p => p && (p.cita_capes === 'cita' || p.cita_capes === true)).length,
            sem_citacao: pubs.filter(p => p && (p.cita_capes === 'nao_cita' || p.cita_capes === false)).length,
            tipos,
        };
    }

    function totaisBeneficiarios() {
        const b = estado.benef;
        const porVinculo = v => b.filter(x => x && x.vinculo === v).length;
        return {
            total: b.length,
            docentes: porVinculo('docente'),
            discentes: porVinculo('discente'),
            tecnicos: porVinculo('tecnico'),
            externos: porVinculo('externo'),
            sem_orcid: b.filter(x => x && !x.orcid).length,
            sem_lattes: b.filter(x => x && !x.lattes).length,
        };
    }

    function todosPpgs() {
        const out = [];
        estado.ies.forEach(i => { if (Array.isArray(i && i.ppgs)) out.push.apply(out, i.ppgs); });
        return out;
    }

    function dataMaisRecente() {
        let max = '';
        const listas = [
            estado.dims, estado.temas, estado.planos, estado.orcamento,
            estado.convenios, estado.pubs, estado.benef, estado.ies,
            estado.riscos, estado.termos, estado.reunioes,
        ];
        listas.forEach(lista => {
            (lista || []).forEach(item => {
                const raw = item && (item.atualizado_em || item.criado_em);
                if (!raw) return;
                const d = String(raw).slice(0, 10);
                if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d > max) max = d;
            });
        });
        if (max) return max;
        const hoje = new Date();
        const yyyy = hoje.getFullYear();
        const mm = String(hoje.getMonth() + 1).padStart(2, '0');
        const dd = String(hoje.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
    }

    function renderHeader() {
        let wrap = el('pn-topbar-info');
        if (!wrap) {
            const acoes = document.querySelector('.cgt-topbar-acoes');
            if (acoes) {
                wrap = document.createElement('div');
                wrap.id = 'pn-topbar-info';
                wrap.className = 'pn-topbar-info';
                wrap.innerHTML = ''
                    + '<div class="pn-topbar-meta">'
                      + '<span id="pn-atualizado"></span>'
                    + '</div>'
                    + '<button type="button" class="pn-btn-pdf pn-btn-rot" id="pn-btn-rot" hidden'
                      + ' aria-haspopup="dialog" aria-controls="pn-roteiro">'
                      + '<i class="fi fi-rr-list-check" style="font-size:var(--fs-xs);" aria-hidden="true"></i>'
                      + ' <span id="pn-btn-rot-txt">' + tr('Implantação') + '</span>'
                    + '</button>'
                    + '<button type="button" class="pn-btn-pdf" id="pn-btn-pdf">'
                      + '<i class="fi fi-rr-download" style="font-size:var(--fs-xs);" aria-hidden="true"></i> ' + tr('Exportar PDF')
                    + '</button>'
                    + '<span class="nav-sep" style="height:22px;margin:0 4px;"></span>';
                acoes.insertBefore(wrap, acoes.firstChild);
                bindPdf();
                const rot = el('pn-btn-rot');
                if (rot) rot.addEventListener('click', () => window.CGT_SINO && window.CGT_SINO.abrirImplantacao());
            }
        }

        bindPdf();
        const perNodes = document.querySelectorAll('#pn-periodo, .pn-periodo-txt');
        const atuNodes = document.querySelectorAll('#pn-atualizado, .pn-atualizado-txt');
        const pdfPer = el('pn-pdf-periodo');
        const pdfAtu = el('pn-pdf-atualizado');
        const c = estado.config;

        const ini = fmtMesAno(c && c.periodo_inicio) || '';
        const fim = fmtMesAno(c && c.periodo_fim) || '';
        const textoPeriodo = ini && fim ? ini + ' — ' + fim : (ini || fim || tr('Vigência não informada'));

        const dataRef = (c && c.atualizado_em)
            || (estado.carregado ? dataMaisRecente() : null);
        const textoAtualizado = tr('Atualizado em %{data}', { data: dataRef ? fmtData(dataRef) : '2026' });

        perNodes.forEach(n => { n.textContent = textoPeriodo; });
        atuNodes.forEach(n => { n.textContent = textoAtualizado; });
        if (pdfPer) pdfPer.textContent = textoPeriodo;
        if (pdfAtu) pdfAtu.textContent = textoAtualizado;
    }

    function limparRadar() {
        const svg = el('pn-radar-svg');
        if (svg) svg.innerHTML = '';
        const footer = document.querySelector('.pn-radar-footer');
        if (footer) footer.style.display = 'none';
        const container = el('pn-radar-container');
        if (container) container.style.display = 'none';
    }

    function renderRadar() {
        const svg = el('pn-radar-svg');
        if (svg) svg.setAttribute('data-baseline-auditavel', (estado.baselineItems && estado.baselineItems.length) ? 'true' : 'false');
        const host = el('pn-radar-estado');
        if (!svg) return;

        if (!estado.carregado) {
            limparRadar();
            carregando(host, tr('Carregando dimensões…'));
            return;
        }

        const dims = dimensoesComPct();
        if (!dims.length) {
            limparRadar();
            vazio(host, 'dimensoes');
            return;
        }
        if (host) host.innerHTML = '';
        const container = el('pn-radar-container');
        if (container) container.style.display = '';

        const radarDims = dims;
        const cx = 200, cy = 195, R = 135;
        const N = radarDims.length;

        const dark = isDark();
        const ringColor   = cor(dark ? '#334155' : '#e2e8f0');
        const mutedColor  = cor(dark ? '#94a3b8' : '#64748b');
        const fillColor   = cor(dark ? '#94a3b8' : '#1e293b');
        const strokeColor = cor(dark ? '#cbd5e1' : '#334155');
        const bgStroke    = cor(dark ? '#0f172a' : '#ffffff');

        let html = '';
        let eixos = [];

        if (N > 0) {
            const step = (Math.PI * 2) / N;

            eixos = radarDims.map((d, i) => {
                const ang = -Math.PI / 2 + i * step;
                const r = R * d.pct / 100;
                return {
                    numero: d.numero, nome_curto: d.nome_curto, pct: d.pct, ang,
                    ex: cx + R * Math.cos(ang),
                    ey: cy + R * Math.sin(ang),
                    px: cx + r * Math.cos(ang),
                    py: cy + r * Math.sin(ang),
                    lx: cx + (R + 24) * Math.cos(ang),
                    ly: cy + (R + 24) * Math.sin(ang),
                };
            });

            [25, 50, 75, 100].forEach(k => {
                const r = R * k / 100;
                const pts = Array.from({ length: N }, (_, i) => {
                    const a = -Math.PI / 2 + i * step;
                    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
                }).join(' ');
                html += `<polygon points="${pts}" fill="none" stroke="${ringColor}" stroke-width="${k === 50 ? 1.2 : 0.8}" />`;
                if (k < 100) {
                    const lx = cx + r * Math.cos(-Math.PI / 2) + 4;
                    const ly = cy + r * Math.sin(-Math.PI / 2) - 3;
                    html += `<text x="${lx}" y="${ly}" class="pn-radar-scale-lbl" fill="${mutedColor}" text-anchor="start">${k}%</text>`;
                }
            });

            eixos.forEach(e => {
                html += `<line x1="${cx}" y1="${cy}" x2="${e.ex}" y2="${e.ey}" stroke="${ringColor}" stroke-width="0.8" />`;
            });

            const polyPts = eixos.map(e => `${e.px.toFixed(1)},${e.py.toFixed(1)}`).join(' ');
            html += `<polygon points="${polyPts}" fill="${fillColor}" fill-opacity="${dark ? 0.12 : 0.08}" stroke="${strokeColor}" stroke-width="2" stroke-opacity="0.85" stroke-linejoin="round" />`;

            eixos.forEach(e => {
                const anchor = Math.abs(Math.cos(e.ang)) < 0.15 ? 'middle'
                    : Math.cos(e.ang) > 0 ? 'start' : 'end';
                const dy = Math.sin(e.ang) < -0.3 ? -4 : Math.sin(e.ang) > 0.3 ? 14 : 3;
                const lblFill = dark ? (e.pct >= 50 ? '#f1f5f9' : '#cbd5e1') : (e.pct >= 50 ? '#0f172a' : '#475569');
                html += `<text x="${e.lx.toFixed(1)}" y="${(e.ly + dy).toFixed(1)}" text-anchor="${anchor}" class="pn-radar-lbl">${esc(e.nome_curto)}</text>`;
                html += `<text x="${e.lx.toFixed(1)}" y="${(e.ly + dy + 14).toFixed(1)}" text-anchor="${anchor}" class="pn-radar-lbl-pct" fill="${lblFill}">${e.pct}%</text>`;
            });

            eixos.forEach((e, i) => {
                const opac = e.pct >= 50 ? 1 : e.pct >= 25 ? 0.75 : 0.5;
                const sw = e.pct >= 50 ? 2 : 1.5;
                const ptFill = dark ? (e.pct >= 50 ? '#f1f5f9' : e.pct >= 25 ? '#cbd5e1' : '#94a3b8')
                                    : (e.pct >= 50 ? '#0f172a' : e.pct >= 25 ? '#334155' : '#64748b');
                html += `<g class="pn-radar-hit" data-idx="${i}">`;
                html += `<circle cx="${e.px.toFixed(1)}" cy="${e.py.toFixed(1)}" r="3.5" fill="${ptFill}" fill-opacity="${opac}" stroke="${bgStroke}" stroke-width="${sw}" />`;
                html += `<circle cx="${e.px.toFixed(1)}" cy="${e.py.toFixed(1)}" r="14" fill="transparent" />`;
                html += `</g>`;
            });
        }

        svg.innerHTML = html;

        const media = clampPct(dims.reduce((s, d) => s + d.pct, 0) / dims.length);
        const mediaEl = el('pn-radar-media');
        if (mediaEl) {
            mediaEl.innerHTML = tr('Média das dimensões: <strong>%{media}%</strong>', { media: media });
        }
        const footer = document.querySelector('.pn-radar-footer');
        if (footer) footer.style.display = '';

        const tooltip  = el('pn-radar-tooltip');
        const ttLabel  = el('pn-tt-label');
        const ttVal    = el('pn-tt-val');
        const ttFill   = el('pn-tt-fill');
        if (tooltip && container && ttLabel && ttVal && ttFill) {
            svg.querySelectorAll('.pn-radar-hit').forEach(g => {
                const e = eixos[+g.dataset.idx];
                if (!e) return;
                g.addEventListener('mouseenter', () => {
                    ttLabel.textContent = e.nome_curto;
                    ttVal.textContent = e.pct + '%';
                    ttVal.style.color = dark ? '#f1f5f9' : '#0f172a';
                    ttFill.style.width = e.pct + '%';
                    ttFill.style.background = dark ? '#cbd5e1' : '#1e293b';
                    const rect = container.getBoundingClientRect();
                    const svgEl = svg.getBoundingClientRect();
                    const scaleX = svgEl.width / 400;
                    const scaleY = svgEl.height / 390;
                    tooltip.style.left = ((e.px * scaleX) + (svgEl.left - rect.left)) + 'px';
                    tooltip.style.top  = ((e.py * scaleY) + (svgEl.top - rect.top)) + 'px';
                    tooltip.style.opacity = '1';
                });
                g.addEventListener('mouseleave', () => { tooltip.style.opacity = '0'; });
            });
        }
    }

    function cardTema(t) {
        const ods = Array.isArray(t.ods) ? t.ods : [];
        const odsChips = ods.slice(0, 2).map(n => NOME_ODS[n]
            ? `<span class="pn-ods" title="${esc(NOME_ODS[n])}">${tr('ODS %{n}', { n: esc(n) })}</span>`
            : `<span class="pn-ods">${tr('ODS %{n}', { n: esc(n) })}</span>`).join('');
        const odsExtra = ods.length > 2 ? `<span class="pn-ods pn-ods--more">+${ods.length - 2}</span>` : '';

        const progresso = temaProgresso(t);
        const pendencia = temaPendente(t);
        const nPlanos = Array.isArray(t.planos) ? t.planos.length : 0;

        const badge = pendencia
            ? '<span class="pn-tema-pend">' + tr('PEND.') + '</span>'
            : (progresso === null
                ? '<span class="pn-tema-pct pn-tema-pct--sem">—</span>'
                : `<span class="pn-tema-pct">${progresso}%</span>`);
        const numero = Number.isFinite(Number(t.numero)) ? String(Number(t.numero)).padStart(2, '0') : '—';

        const barraCor = progresso === null
            ? 'var(--color-border-light, #e2e8f0)'
            : (isDark() ? '#cbd5e1' : '#1e293b');

        return `
            <article class="pn-tema${pendencia ? ' pn-tema--pend' : ''}">
                <div class="pn-tema-head">
                    <span class="pn-tema-num">${tr('TEMA %{numero}', { numero: esc(numero) })}</span>
                    ${badge}
                </div>
                <div class="pn-tema-nome">${esc(t.nome)}</div>
                <div class="pn-tema-bar"><span style="width:${progresso || 0}%;background:${barraCor}"></span></div>
                <div class="pn-tema-rodape">
                    <div class="pn-tema-ods">${odsChips}${odsExtra}</div>
                    <span class="pn-tema-planos">${nPlanos === 1 ? tr('%{n} plano', { n: nPlanos }) : tr('%{n} planos', { n: nPlanos })}</span>
                </div>
            </article>
        `;
    }

    function renderTemas() {
        const wrap = el('pn-temas');
        if (!wrap) return;
        if (!estado.carregado) { carregando(wrap, tr('Carregando temas…')); return; }
        if (!estado.temas.length) {
            vazio(wrap, 'temas');
            return;
        }
        wrap.innerHTML = estado.temas.map(cardTema).join('');
    }

    function renderConvenios() {
        const wrap = el('pn-convenios');
        if (!wrap) return;
        if (!estado.carregado) { carregando(wrap, tr('Carregando convênios…')); return; }
        if (!estado.convenios.length) {
            vazio(wrap, 'convenios');
            return;
        }

        const { linhas, linhaBrics, totais } = conveniosPorRegiao();

        const formatLinha = (r, extraClass = '') => {
            const vazia = r.convenios === 0;
            const val = v => (vazia ? '—' : String(v));
            return `
                <tr class="pn-lin${vazia ? ' pn-lin-vazia' : ''}${extraClass}">
                    <td class="pn-lin-regiao">${esc(r.label)}</td>
                    <td class="pn-lin-num">${esc(val(r.convenios))}</td>
                    <td class="pn-lin-num">${esc(val(r.paises))}</td>
                    <td class="pn-lin-num">${esc(val(r.beneficiarios))}</td>
                </tr>
            `;
        };

        const htmlGeograficas = linhas.map(r => formatLinha(r)).join('');
        const htmlBrics = linhaBrics ? formatLinha(linhaBrics, ' pn-lin-brics') : '';

        wrap.innerHTML = `
            <table class="pn-tabela">
                <thead>
                    <tr>
                        <th>${tr('Região')}</th>
                        <th>${tr('Conv.')}</th>
                        <th>${tr('Países')}</th>
                        <th>${tr('Benef.')}</th>
                    </tr>
                </thead>
                <tbody>
                    ${htmlGeograficas}
                    <tr class="pn-lin-total">
                        <td>${tr('Total')}</td>
                        <td>${totais.convenios}</td>
                        <td>${totais.paises}</td>
                        <td>${totais.beneficiarios}</td>
                    </tr>
                    ${htmlBrics}
                </tbody>
            </table>
            <p class="pn-tabela-foot">${tr('%{cobertas} de %{regioes} regiões cobertas · contagem BRICS transversal (países contam também na sua região)', { cobertas: totais.cobertas, regioes: totais.regioes })}</p>
        `;
    }

    function fmtMilhar(n) {
        if (n === null || n === undefined || isNaN(n)) return '0';
        return Number(n).toLocaleString('pt-BR');
    }

    function renderProducao() {
        const wrap = el('pn-producao');
        if (!wrap) return;
        if (!estado.carregado) { carregando(wrap, tr('Carregando produção…')); return; }
        if (!estado.pubs.length) {
            vazio(wrap, 'producao_cientifica');
            return;
        }

        const p = resumoProducao();
        const pctVal = pct(p.validadas, p.detectadas);
        const pctCoa = pct(p.coautoria_intl, p.detectadas);
        const totalTipos = TIPOS_PROD.reduce((s, t) => s + p.tipos[t.key], 0);

        const segs = TIPOS_PROD.map(t => {
            const n = p.tipos[t.key];
            if (!n) return '';
            return `<span class="pn-bar-seg" style="flex:${n};background:${cor(t.cor)}" title="${esc(t.label)}: ${fmtMilhar(n)}"></span>`;
        }).join('');

        const leg = TIPOS_PROD.map(t =>
            `<span class="pn-leg-item"><i style="background:${cor(t.cor)}"></i>${esc(t.label)} <strong>${fmtMilhar(p.tipos[t.key])}</strong></span>`
        ).join('');

        wrap.innerHTML = `
            <div class="pn-prod-kpis">
                <div class="pn-mini">
                    <div class="pn-mini-label">${tr('Publicações detectadas')}</div>
                    <div class="pn-mini-val">${fmtMilhar(p.detectadas)}</div>
                </div>
                <div class="pn-mini">
                    <div class="pn-mini-label">${tr('Validadas')}</div>
                    <div class="pn-mini-val">${fmtMilhar(p.validadas)} <span class="pn-mini-sub">(${pctVal}%)</span></div>
                </div>
                <div class="pn-mini">
                    <div class="pn-mini-label">${tr('Coautoria internacional')}</div>
                    <div class="pn-mini-val">${fmtMilhar(p.coautoria_intl)} <span class="pn-mini-sub">(${pctCoa}%)</span></div>
                </div>
                <div class="pn-mini">
                    <div class="pn-mini-label">${tr('Citam a CAPES')}</div>
                    <div class="pn-mini-val">${fmtMilhar(p.citam_capes)} <span class="pn-mini-sub pn-mini-sub--danger">${tr('· %{n} sem', { n: fmtMilhar(p.sem_citacao) })}</span></div>
                </div>
            </div>
            <div class="pn-prod-barra">
                <div class="pn-prod-barra-head">
                    <span>${tr('Publicações por tipo')}</span>
                    <span class="pn-prod-barra-total">${tr('%{n} total', { n: fmtMilhar(totalTipos) })}</span>
                </div>
                <div class="pn-bar">${segs}</div>
                <div class="pn-leg">${leg}</div>
            </div>
        `;
    }

    const RUBRICA_INFO = {
        bolsas:              { nome: tr('Bolsas'),                 cor: '#1e293b', classe: 'pn-rub-bolsas' },
        missoes_trabalho:    { nome: tr('Missões de trabalho'),    cor: '#94a3b8', classe: 'pn-rub-missoes_trabalho' },
        manutencao_projetos: { nome: tr('Manutenção de projetos'), cor: '#475569', classe: 'pn-rub-manutencao_projetos' },
        acoes_institucionais:{ nome: tr('Ações institucionais'),   cor: '#64748b', classe: 'pn-rub-acoes_institucionais' },
    };

    function infoRubrica(r) {
        const k = String(r || '').trim();
        if (RUBRICA_INFO[k]) return RUBRICA_INFO[k];
        return {
            nome: k ? k.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase()) : tr('Outras'),
            cor: '#cbd5e1',
            classe: 'pn-rub-outros',
        };
    }

    function renderOrcamento() {
        const resumo = el('pn-orc-resumo');
        const grid   = el('pn-orc-grid');

        if (!estado.carregado) {
            carregando(resumo, tr('Carregando orçamento…'));
            if (grid) grid.style.display = 'none';
            return;
        }

        if (!estado.orcamento.length) {
            vazio(resumo, 'orcamento', 'uma linha por tema (escopo, nome, aprovado, executado)');
            if (grid) {
                grid.style.display = 'none';
                grid.innerHTML = '';
            }
            return;
        }
        if (grid) grid.style.display = '';

        const base = orcBase();
        const totalAprovado  = soma(base, 'aprovado');
        const totalExecutado = soma(base, 'executado');
        const totalSaldo     = totalAprovado - totalExecutado;
        const pctExec = pct(totalExecutado, totalAprovado);

        if (resumo) {
            resumo.innerHTML = `
                <div class="pn-orc-resumo-head">
                    <span>${tr('Orçamento aprovado')}</span>
                    <strong>${esc(fmtMoeda(totalAprovado))}</strong>
                </div>
                <div class="pn-orc-resumo-bar">
                    <div class="pn-orc-resumo-fill" style="width:${clampPct(pctExec)}%;"></div>
                </div>
                <div class="pn-orc-resumo-labels">
                    <span>${tr('Executado: <strong>%{valor}</strong> (%{pct}%)', { valor: esc(fmtMoeda(totalExecutado)), pct: pctExec })}</span>
                    <span>${tr('Disponível: <strong>%{valor}</strong>', { valor: esc(fmtMoeda(totalSaldo)) })}</span>
                </div>
            `;
        }

        if (!grid) return;

        const mapRub = new Map();
        base.forEach(o => {
            const r = String(o.rubrica || 'outros').trim();
            const cur = mapRub.get(r) || { key: r, aprovado: 0, executado: 0 };
            cur.aprovado  += n0(o.aprovado);
            cur.executado += n0(o.executado);
            mapRub.set(r, cur);
        });
        const rubricas = Array.from(mapRub.values()).sort((a, b) => b.aprovado - a.aprovado);

        const barraRubricas = rubricas.map(r => {
            const p = totalAprovado > 0 ? (r.aprovado / totalAprovado) * 100 : 0;
            const info = infoRubrica(r.key);
            if (p <= 0) return '';
            return `<span class="pn-orc-seg ${info.classe || ''}" style="width:${p.toFixed(2)}%;background:${info.cor}" title="${esc(info.nome)}: ${esc(fmtMoeda(r.aprovado))} (${Math.round(p)}%)"></span>`;
        }).join('');

        const listaRubricas = rubricas.map(r => {
            const p = pct(r.aprovado, totalAprovado);
            const info = infoRubrica(r.key);
            return `
                <div class="pn-orc-kv-row">
                    <span class="pn-orc-kv-lbl">
                        <i class="pn-orc-dot ${info.classe ? 'pn-orc-dot--' + info.classe.replace('pn-rub-', '') : ''}" style="background:${info.cor}"></i>
                        ${esc(info.nome)}
                    </span>
                    <span class="pn-orc-kv-val">
                        <strong>${esc(fmtCurto(r.aprovado))}</strong>
                        <small>${p}%</small>
                    </span>
                </div>
            `;
        }).join('');

        const mapAno = new Map();
        base.forEach(o => {
            const ano = Number(o.exercicio || o.ano);
            const k = Number.isFinite(ano) && ano > 0 ? String(ano) : tr('Sem ano');
            const cur = mapAno.get(k) || { ano: k, aprovado: 0, executado: 0 };
            cur.aprovado  += n0(o.aprovado);
            cur.executado += n0(o.executado);
            mapAno.set(k, cur);
        });
        const anos = Array.from(mapAno.values()).sort((a, b) => String(a.ano).localeCompare(String(b.ano)));
        const maiorAno = Math.max(1, ...anos.map(a => a.aprovado));

        const listaAnos = anos.map(a => {
            const larg = clampPct((a.aprovado / maiorAno) * 100);
            const pTotal = pct(a.aprovado, totalAprovado);
            return `
                <div class="pn-orc-ano-row">
                    <span class="pn-orc-ano-lbl">${esc(a.ano)}</span>
                    <div class="pn-orc-ano-bar-wrap">
                        <div class="pn-orc-ano-bar" style="width:${larg}%"></div>
                    </div>
                    <span class="pn-orc-ano-val">
                        <strong>${esc(fmtCurto(a.aprovado))}</strong>
                        <small>${pTotal}%</small>
                    </span>
                </div>
            `;
        }).join('');

        const coordPorTema = new Map();
        (estado.temas || []).forEach(t => {
            if (t && t.nome && t.coordenador) coordPorTema.set(String(t.nome).trim(), String(t.coordenador).trim());
        });

        const mapTema = new Map();
        orcDe('tema').forEach(o => {
            const nome = String(o.tema || o.nome || tr('Sem tema')).trim();
            const cur = mapTema.get(nome) || {
                nome,
                coordenador: o.coordenador || coordPorTema.get(nome) || '',
                aprovado: 0,
                executado: 0,
                porAno: new Map(),
                porRub: new Map(),
            };
            const ap = n0(o.aprovado);
            const ex = n0(o.executado);
            cur.aprovado  += ap;
            cur.executado += ex;
            if (!cur.coordenador && o.coordenador) cur.coordenador = o.coordenador;

            const ano = Number(o.exercicio || o.ano);
            if (Number.isFinite(ano) && ano > 0) {
                cur.porAno.set(ano, (cur.porAno.get(ano) || 0) + ap);
            }
            const r = String(o.rubrica || 'outros').trim();
            cur.porRub.set(r, (cur.porRub.get(r) || 0) + ap);
            mapTema.set(nome, cur);
        });

        const temasConsolidados = Array.from(mapTema.values()).sort((a, b) => b.aprovado - a.aprovado);

        const cardsTemas = temasConsolidados.map(t => {
            const partPct = pct(t.aprovado, totalAprovado);
            const execPct = pct(t.executado, t.aprovado);
            const saldo   = t.aprovado - t.executado;

            const fatiasRub = Array.from(t.porRub.entries())
                .sort((a, b) => b[1] - a[1])
                .map(([rKey, val]) => {
                    const p = t.aprovado > 0 ? (val / t.aprovado) * 100 : 0;
                    const info = infoRubrica(rKey);
                    return p > 0
                        ? `<span class="pn-orc-seg ${info.classe || ''}" style="width:${p.toFixed(2)}%;background:${info.cor}" title="${esc(info.nome)}: ${esc(fmtMoeda(val))}"></span>`
                        : '';
                }).join('');

            const chipsAnos = Array.from(t.porAno.entries())
                .sort((a, b) => a[0] - b[0])
                .map(([ano, val]) => `
                    <div class="pn-orc-det-chip">
                        <span class="pn-orc-det-k">${esc(String(ano))}</span>
                        <strong class="pn-orc-det-v">${esc(fmtMoeda(val))}</strong>
                    </div>
                `).join('');

            const chipsRub = Array.from(t.porRub.entries())
                .sort((a, b) => b[1] - a[1])
                .map(([rKey, val]) => {
                    const info = infoRubrica(rKey);
                    return `
                        <div class="pn-orc-det-chip">
                            <span class="pn-orc-det-k"><i class="pn-orc-dot ${info.classe ? 'pn-orc-dot--' + info.classe.replace('pn-rub-', '') : ''}" style="background:${info.cor}"></i>${esc(info.nome)}</span>
                            <strong class="pn-orc-det-v">${esc(fmtMoeda(val))}</strong>
                        </div>
                    `;
                }).join('');

            return `
                <details class="pn-orc-tema-card">
                    <summary class="pn-orc-tema-sum">
                        <div class="pn-orc-tema-esq">
                            <div class="pn-orc-tema-tit">${esc(t.nome)}</div>
                            <div class="pn-orc-tema-sub">
                                ${t.coordenador ? tr('Coord.: %{coord}', { coord: esc(t.coordenador) }) + ' · ' : ''}${tr('Executado: %{valor} (%{pct}%)', { valor: esc(fmtCurto(t.executado)), pct: execPct })}
                            </div>
                        </div>
                        <div class="pn-orc-tema-meio" title="${esc(tr('Composição por rubrica'))}">
                            <div class="pn-orc-stack-bar">${fatiasRub}</div>
                        </div>
                        <div class="pn-orc-tema-dir">
                            <strong class="pn-orc-tema-val">${esc(fmtMoeda(t.aprovado))}</strong>
                            <span class="pn-orc-tema-saldo">${tr('Saldo: %{valor}', { valor: esc(fmtCurto(saldo)) })}</span>
                        </div>
                        <i class="fi fi-rr-angle-small-down pn-orc-tema-chevron" aria-hidden="true"></i>
                    </summary>
                    <div class="pn-orc-tema-body">
                        <div class="pn-orc-det-grupo">
                            <div class="pn-orc-det-titulo">${tr('Teto por exercício (remanejamento entre anos vedado)')}</div>
                            <div class="pn-orc-det-grid">${chipsAnos}</div>
                        </div>
                        <div class="pn-orc-det-grupo">
                            <div class="pn-orc-det-titulo">${tr('Distribuição por rubrica no tema')}</div>
                            <div class="pn-orc-det-grid">${chipsRub}</div>
                        </div>
                    </div>
                </details>
            `;
        }).join('');

        grid.innerHTML = `
            <div class="pn-orc-dupla">
                <div class="pn-orc-painel-box">
                    <h3 class="pn-orc-subtitulo">${tr('Por rubrica de despesa')}</h3>
                    <div class="pn-orc-stack-bar pn-orc-stack-bar--lg">${barraRubricas}</div>
                    <div class="pn-orc-kv-list">${listaRubricas}</div>
                </div>
                <div class="pn-orc-painel-box">
                    <h3 class="pn-orc-subtitulo">${tr('Teto anual por exercício')}</h3>
                    <div class="pn-orc-ano-list">${listaAnos}</div>
                </div>
            </div>
        `;

        const temasHost = el('pn-orc-temas-host');
        if (temasConsolidados.length) {
            const htmlTemas = `
                <div class="pn-orc-temas-bloco">
                    <div class="pn-orc-temas-lista" style="display:flex;flex-direction:column;gap:12px;">${cardsTemas}</div>
                </div>
            `;
            if (temasHost) {
                temasHost.innerHTML = htmlTemas;
            } else {
                grid.insertAdjacentHTML('beforeend', htmlTemas);
            }
        }
    }

    function renderBeneficiarios() {
        const wrap = el('pn-beneficiarios');
        const titulo = el('pn-benef-titulo');
        if (!wrap) return;

        if (!estado.carregado) {
            if (titulo) titulo.textContent = tr('Beneficiários ativos');
            carregando(wrap, tr('Carregando beneficiários…'));
            return;
        }

        const t = totaisBeneficiarios();
        if (titulo) titulo.textContent = tr('Beneficiários ativos (%{n})', { n: t.total });

        if (!t.total) {
            vazio(wrap, 'beneficiarios');
            return;
        }

        const previa = ordenarPor(estado.benef, 'ordem', 'nome').slice(0, BENEF_PREVIA);
        const restante = t.total - previa.length;

        const linhas = previa.map(b => {
            const v = VINCULOS[b.vinculo] || VINCULOS.externo;
            const falta = !b.orcid || !b.lattes;
            const bolsa = b.bolsa
                ? `<span class="pn-chip pn-chip--bolsa">${esc(b.bolsa)}</span>`
                : `<span class="pn-tbl-none">—</span>`;
            return `
                <tr class="pn-b-row${falta ? ' pn-b-row--pend' : ''}">
                    <td class="pn-b-nome">${esc(b.nome)}</td>
                    <td><span class="pn-chip ${v.cls}">${esc(v.label)}</span></td>
                    <td>${esc(b.ies)}</td>
                    <td class="pn-b-proj" title="${esc(b.projeto)}">${esc(b.projeto || '—')}</td>
                    <td class="pn-b-flag">${b.orcid  ? '<span class="pn-ok"><i class="fi fi-rr-check" aria-hidden="true"></i></span>' : '<span class="pn-err"><i class="fi fi-rr-cross-small" aria-hidden="true"></i></span>'}</td>
                    <td class="pn-b-flag">${b.lattes ? '<span class="pn-ok"><i class="fi fi-rr-check" aria-hidden="true"></i></span>' : '<span class="pn-err"><i class="fi fi-rr-cross-small" aria-hidden="true"></i></span>'}</td>
                    <td>${bolsa}</td>
                </tr>
            `;
        }).join('');

        wrap.innerHTML = `
            <table class="pn-b-tabela">
                <thead>
                    <tr>
                        <th>${tr('Beneficiário')}</th>
                        <th>${tr('Vínculo')}</th>
                        <th>${tr('IES')}</th>
                        <th>${tr('Projeto')}</th>
                        <th>${tr('ORCID')}</th>
                        <th>${tr('Lattes')}</th>
                        <th>${tr('Bolsa')}</th>
                    </tr>
                </thead>
                <tbody>
                    ${linhas}
                    ${restante > 0 ? `<tr class="pn-b-mais">
                        <td colspan="7">
                            <a href="${window.CGT_ROTAS.base()}beneficiarios/">${restante === 1 ? tr('%{n} beneficiário (ver todos →)', { n: restante }) : tr('%{n} beneficiários (ver todos →)', { n: restante })}</a>
                        </td>
                    </tr>` : ''}
                </tbody>
            </table>
            <p class="pn-b-rodape">
                ${tr('Docentes:')} <strong>${t.docentes}</strong> ·
                ${tr('Discentes:')} <strong>${t.discentes}</strong> ·
                ${tr('Técnicos:')} <strong>${t.tecnicos}</strong> ·
                ${tr('Externos:')} <strong>${t.externos}</strong> ·
                <span class="pn-b-pend">${tr('Sem ORCID: %{n}', { n: t.sem_orcid })}</span> ·
                <span class="pn-b-pend">${tr('Sem Lattes: %{n}', { n: t.sem_lattes })}</span>
            </p>
        `;
    }

    function dimensoes() { return window.CGT_DIMENSOES || []; }

    const PEND_REUSA = {
        convenios: 'convenios',
        riscos: 'riscos',
        producao_cientifica: 'pubs',
    };

    const DIM_NA_ONDA_PRINCIPAL = ['mobilidade', 'curriculo_internacional', 'comunicacao'];

    function colecoesDasDimensoes() {
        const s = new Set();
        dimensoes().forEach(d => (d.blocos || []).forEach(b => s.add(b.colecao)));
        return [...s];
    }

    function docsDoBloco(b) {
        const todos = estado.dimDocs[b.colecao] || [];
        if (!b.filtro) return todos;
        return todos.filter(d => window.CGT_BLOCO_CASA(d, b.filtro));
    }

    const temTodos = (lista, fn) => lista.length > 0 && lista.every(fn);
    const temAlgum = (lista, fn) => lista.some(fn);

    const CHECKLIST = [
        {
            criterio: '1', nome: tr('Coerência e adequação'), peso: 30,
            itens: [
                { label: tr('Temas estratégicos cadastrados'),         descricao: tr('Ao menos 1 tema com ações vinculadas'),       modulo: 'plano-acao',
                  verificar: s => s.temas.length > 0 },
                { label: tr('Planos de ação com metas e indicadores'), descricao: tr('Planos cadastrados com responsável'),         modulo: 'plano-acao',
                  verificar: s => temAlgum(s.temas, t => Array.isArray(t.planos) && t.planos.length > 0) },
                { label: tr('ODS vinculados aos temas'),               descricao: tr('Cada tema tem ao menos 1 ODS associado'),     modulo: 'plano-acao',
                  verificar: s => temTodos(s.temas, t => Array.isArray(t.ods) && t.ods.length > 0) },
                { label: tr('Políticas públicas vinculadas'),          descricao: tr('Políticas do Anexo IV por tema'),             modulo: 'plano-acao',
                  verificar: s => temTodos(s.temas, t => Array.isArray(t.politicas) && t.politicas.length > 0) },
                { label: tr('IES de múltiplas regiões'),               descricao: tr('Rede com IES de ao menos 3 regiões do país'), modulo: 'diagnostico',
                  verificar: s => new Set(s.ies.map(i => UF_REGIAO[String(i.uf || '').toUpperCase()]).filter(Boolean)).size >= 3 },
            ],
        },
        {
            criterio: '2', nome: tr('Promoção da internacionalização'), peso: 35,
            itens: [
                { label: tr('PEI registrado por IES'),                 descricao: tr('Status do Plano Estratégico por IES'),              modulo: 'diagnostico',
                  verificar: s => temTodos(s.ies, i => !!(i.infraestrutura && i.infraestrutura.pei)) },
                { label: tr('Convênios internacionais cadastrados'),   descricao: tr('Ao menos 1 convênio ativo por região coberta'),     modulo: 'convenios',
                  verificar: s => temAlgum(s.convenios, c => c.status === 'ativo') },
                { label: tr('Mobilidade IN e OUT registrada'),         descricao: tr('Dados de entrada e saída'),                         modulo: 'mobilidade',
                  verificar: s => s.tem.mobilidade },

                { label: tr('Disciplinas em língua estrangeira'),      descricao: tr('Ao menos 1 disciplina em L.E. cadastrada'),         modulo: 'curriculo-internacional',
                  verificar: s => temAlgum(s.dimDocs.curriculo_internacional || [],
                                           c => window.CGT_TIPO_REGISTRO(c) === 'disciplina') },
                { label: tr('Capacitação linguística registrada'),     descricao: tr('Cursos de idiomas para a comunidade acadêmica'),    modulo: 'diagnostico',
                  verificar: s => temAlgum(s.ies, i => !!(i.infraestrutura && i.infraestrutura.capacitacao_linguistica)) },
                { label: tr('Produção científica detectada'),          descricao: tr('Publicações via ORCID/OpenAlex validadas'),         modulo: 'producao-cientifica',
                  verificar: s => temAlgum(s.pubs, p => p.status === 'validado') },
                { label: tr('Coautoria internacional registrada'),     descricao: tr('Ao menos 1 publicação com coautor estrangeiro'),    modulo: 'producao-cientifica',
                  verificar: s => temAlgum(s.pubs, p => p.coautoria === 'internacional') },
                { label: tr('Citação CAPES nas publicações'),          descricao: tr('Monitoramento conforme Portaria 206/2018'),         modulo: 'producao-cientifica',
                  verificar: s => temTodos(s.pubs, p => p.cita_capes && p.cita_capes !== 'indefinida') },
                { label: tr('Cotutela com beneficiados'),              descricao: tr('Convênios de cotutela com campo preenchido'),       modulo: 'convenios',
                  verificar: s => temAlgum(s.convenios, c => c.tipo === 'cotutela' && n0(c.beneficiados_cotutela) > 0) },
                { label: tr('Eventos internacionais no campus'),       descricao: tr('Ao menos 1 evento da D4 cadastrado'),               modulo: 'curriculo-internacional',
                  verificar: s => temAlgum(s.dimDocs.curriculo_internacional || [],
                                           c => window.CGT_TIPO_REGISTRO(c) === 'evento') },
                { label: tr('Comunicação e divulgação'),               descricao: tr('Publicações de divulgação da rede registradas'),    modulo: 'governanca',
                  verificar: s => s.tem.comunicacao },
                { label: tr('Páginas de PPG em língua estrangeira'),   descricao: tr('Status de tradução das páginas dos PPGs'),          modulo: 'curriculo-internacional',
                  verificar: s => s.tem.ppgs },
            ],
        },
        {
            criterio: '3', nome: tr('Inclusão e redução de assimetrias'), peso: 25,
            itens: [
                { label: tr('Diagnóstico baseline preenchido'),  descricao: tr('Todas as IES com diagnóstico das 7 dimensões'),   modulo: 'diagnostico',
                  verificar: s => temTodos(s.ies, i => Array.isArray(i.base) && i.base.length >= 7) },
                { label: tr('IDH-M dos municípios registrado'),  descricao: tr('PPGs com IDH-M do município preenchido'),         modulo: 'diagnostico',
                  verificar: s => temTodos(todosPpgs(), p => Number.isFinite(Number(p && p.idh_m))) },
                { label: tr('Orçamento distribuído por IES'),    descricao: tr('Distribuição equitativa com dados por IES'),      modulo: 'painel',
                  verificar: s => s.orcamento.some(o => o.escopo === 'ies') },
                { label: tr('Dados de diversidade nos benef.'),  descricao: tr('Campos de gênero, raça/etnia e PcD preenchidos'), modulo: 'beneficiarios',
                  verificar: s => temTodos(s.benef, b => !!b.genero && !!b.raca_etnia) },
                { label: tr('Análise SWOT da rede'),             descricao: tr('Pontos fortes, fracos, ameaças e oportunidades'), modulo: 'diagnostico',
                  verificar: s => temAlgum(s.ies, i => !!(i.swot || i.forcas)) },
            ],
        },
        {
            criterio: '4', nome: tr('Governança e monitoramento'), peso: 10,
            itens: [
                { label: tr('Comitê Gestor registrado'),        descricao: tr('Membros do CG cadastrados com papel e IES'),       modulo: 'estrutura',
                  verificar: s => s.tem.comiteGestor },
                { label: tr('Coordenadores de tema definidos'), descricao: tr('Cada tema tem um coordenador designado'),          modulo: 'plano-acao',
                  verificar: s => temTodos(s.temas, t => !!t.coordenador) },
                { label: tr('Riscos cadastrados'),              descricao: tr('Ao menos 1 risco registrado com mitigação'),       modulo: 'governanca',
                  verificar: s => temAlgum(s.riscos, r => !!r.mitigacao) },
                { label: tr('Infraestrutura de RI registrada'), descricao: tr('Unidade de RI e capacitação linguística por IES'), modulo: 'diagnostico',
                  verificar: s => temTodos(s.ies, i => !!(i.infraestrutura && i.infraestrutura.unidade_ri)) },
            ],
        },
    ];

    function renderChecklist() {
        const grid   = el('pn-check-grid');
        const resumo = el('pn-check-resumo');
        const barra  = el('pn-check-barra');
        if (!grid || !resumo || !barra) return;

        if (!estado.carregado) {
            resumo.textContent = tr('Verificando…');
            carregando(grid, tr('Verificando conformidade…'));
            barra.innerHTML = '';
            return;
        }

        let totalItens = 0;
        let totalOk = 0;

        grid.innerHTML = CHECKLIST.map(criterio => {
            const resultados = criterio.itens.map(item => {
                let ok;

                try { ok = !!item.verificar(estado); } catch (_) { ok = false; }
                return { item, ok };
            });
            const okCount = resultados.filter(r => r.ok).length;
            totalItens += resultados.length;
            totalOk    += okCount;

            const itensHtml = resultados.map(({ item, ok }) => `
                <div class="pn-check-item ${ok ? 'pn-check-ok' : 'pn-check-pendente'}">
                    <i class="fi ${ok ? 'fi-rr-check-circle' : 'fi-rr-circle'}" aria-hidden="true"></i>
                    <div class="pn-check-item-info">
                        <span class="pn-check-item-label">${esc(item.label)}</span>
                        <span class="pn-check-item-modulo">${esc(item.modulo)} · ${esc(item.descricao)}</span>
                    </div>
                </div>
            `).join('');

            return `
                <div class="pn-check-card">
                    <div class="pn-check-card-head">
                        <div class="pn-check-card-head-info">
                            <span class="pn-check-card-num">${tr('Critério %{n}', { n: esc(criterio.criterio) })}</span>
                            <span class="pn-check-card-nome">${esc(criterio.nome)}</span>
                        </div>
                        <div class="pn-check-card-score">
                            <span class="pn-check-frac">${okCount}/${resultados.length}</span>
                            <span class="pn-check-peso">${tr('%{peso} pts', { peso: criterio.peso })}</span>
                        </div>
                    </div>
                    <div class="pn-check-card-body">${itensHtml}</div>
                </div>
            `;
        }).join('');

        const pctTotal = pct(totalOk, totalItens);

        resumo.textContent = tr('%{ok} de %{total} itens preenchidos (%{pct}%)', { ok: totalOk, total: totalItens, pct: pctTotal });
        barra.innerHTML = `
            <div class="pn-check-barra-info">
                <span>${tr('<strong>%{ok}</strong> de <strong>%{total}</strong> itens preenchidos', { ok: totalOk, total: totalItens })}</span>
                <span class="pn-check-pct">${pctTotal}%</span>
            </div>
            <div class="pn-check-barra-track">
                <div class="pn-check-barra-fill" style="width:${clampPct(pctTotal)}%;"></div>
            </div>
        `;
    }

    function renderRoteiro() {
        const btn = el('pn-btn-rot');
        const btnTxt = el('pn-btn-rot-txt');
        const sn = window.CGT_SINO;
        if (!btn || !sn || !sn.pronto) return;
        const passos = sn.passos();
        const feitos = passos.filter(p => p.feito).length;
        if (!passos.length || feitos === passos.length) { btn.hidden = true; return; }
        btn.hidden = false;
        btn.title = tr('%{feitos} de %{total} passos de implantação concluídos', { feitos: feitos, total: passos.length });
        if (btnTxt) btnTxt.textContent = tr('Implantação %{feitos}/%{total}', { feitos: feitos, total: passos.length });
    }

    function secao(id, tem) {
        const n = el(id);
        if (n) n.hidden = !tem;
        return !!tem;
    }

    function calarVazias() {
        const temDim = dimensoesComPct().length > 0;
        const temTema = (estado.temas || []).length > 0;
        const temConv = (estado.convenios || []).length > 0;
        const temPub = (estado.pubs || []).length > 0;
        const temOrc = (estado.orcamento || []).length > 0;
        const temBenef = (estado.benef || []).length > 0;

        // O card de Maturidade fica sempre no layout: sem indicadores, o
        // renderRadar() já escreve o aviso de vazio em #pn-radar-estado.
        // Escondê-lo deixava só um card em branco com o título.
        secao('pn-radar-wrap', true);
        secao('pn-temas-wrap', temTema);
        secao('pn-area-1', temDim || temTema);

        secao('pn-conv-wrap', temConv);
        secao('pn-prod-wrap', temPub);
        secao('pn-area-2', temConv || temPub);

        secao('pn-orcamento-secao', temOrc);
        secao('pn-benef-secao', temBenef);

        secao('pn-checklist-secao', true);

        const redeVazia = !temDim && !temTema && !temConv && !temPub && !temOrc && !temBenef
            && !(estado.ies || []).length;
        const body = el('pn-body');
        if (body) {
            Array.prototype.forEach.call(
                body.querySelectorAll('.pn-grid-50-50, .pn-secao-tabs-executivas'),
                n => { n.style.display = redeVazia ? 'none' : ''; });
            let banner = el('pn-vazio-rede');
            if (redeVazia && !banner) {
                banner = document.createElement('div');
                banner.id = 'pn-vazio-rede';
                banner.className = 'cgt-vazio';
                banner.style.cssText = 'padding:40px 24px;text-align:center;';
                banner.innerHTML = '<i class="fi fi-rr-inbox" aria-hidden="true"></i>'
                    + '<strong>' + tr('Ainda não há dados lançados nesta rede.') + '</strong>'
                    + '<span>' + tr('Conclua os passos da implantação e cadastre os primeiros registros para ver o painel.') + '</span>'
                    + '<button type="button" class="tb-btn tb-btn-primario" id="pn-vazio-btn-impl" style="margin-top:10px;">'
                    + '<i class="fi fi-rr-list-check" aria-hidden="true"></i> ' + tr('Ver Passos de Implantação') + '</button>';
                body.insertBefore(banner, body.firstChild);
                banner.querySelector('#pn-vazio-btn-impl').addEventListener('click', () => {
                    if (window.CGT_SINO && typeof window.CGT_SINO.abrirImplantacao === 'function') {
                        window.CGT_SINO.abrirImplantacao();
                    }
                });
            } else if (!redeVazia && banner) {
                banner.remove();
            }
        }

        const tituloTemas = el('pn-temas-titulo');
        if (tituloTemas) {
            tituloTemas.textContent = temTema
                ? tr('Os %{n} Temas Estratégicos da Rede', { n: estado.temas.length })
                : tr('Temas Estratégicos & Plano de Ação');
        }
    }

    function configurarAbasExecutivas() {
        const botoes = document.querySelectorAll('.pn-tab-btn');
        const paineis = document.querySelectorAll('.pn-tab-pane');
        if (!botoes.length) return;

        botoes.forEach(btn => {
            if (btn.dataset.boundTab) return;
            btn.dataset.boundTab = '1';
            btn.addEventListener('click', () => {
                const target = btn.dataset.target;
                botoes.forEach(b => {
                    b.classList.remove('active');
                    b.setAttribute('aria-selected', 'false');
                });
                paineis.forEach(p => {
                    p.classList.remove('active');
                    p.hidden = true;
                });
                btn.classList.add('active');
                btn.setAttribute('aria-selected', 'true');
                const painelAlvo = document.getElementById(`tab-pane-${target}`);
                if (painelAlvo) {
                    painelAlvo.classList.add('active');
                    painelAlvo.hidden = false;
                }
            });
        });
    }

    function renderAll() {

        renderHeader();
        renderRoteiro();

        renderRadar();
        renderTemas();
        renderConvenios();
        renderProducao();
        renderOrcamento();
        renderChecklist();
        renderBeneficiarios();

        configurarAbasExecutivas();

        if (window.CGT_PAINEL_VISUAIS) window.CGT_PAINEL_VISUAIS.render(estado);

        if (estado.carregado) calarVazias();
    }

    function bindTema() {

        const mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
        if (mq && mq.addEventListener) mq.addEventListener('change', renderRadar);
        new MutationObserver(renderRadar).observe(document.documentElement, {
            attributes: true, attributeFilter: ['class'],
        });
    }

    function bindRoteiro() {
        document.addEventListener('cgt-sino-etapa', renderRoteiro);
        renderRoteiro();
    }

    function bindPdf() {
        const btn = el('pn-btn-pdf');
        if (!btn || btn.dataset.boundPdf) return;
        btn.dataset.boundPdf = '1';
        btn.addEventListener('click', async () => {
            btn.disabled = true;
            btn.innerHTML = '<i class="fi fi-rr-spinner" style="font-size:var(--fs-xs);animation:spin 1s linear infinite;" aria-hidden="true"></i> ' + tr('Gerando...');

            const body = document.body;
            let expandidos = [];
            try {
                if (!window.html2pdf) {
                    await new Promise((resolve, reject) => {
                        const s = document.createElement('script');
                        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
                        s.onload = resolve;
                        s.onerror = reject;
                        document.head.appendChild(s);
                    });
                }

                const alvo = document.querySelector('.pn-main');
                const hoje = new Date().toLocaleDateString('pt-BR');

                body.classList.add('pn-pdf-mode');
                expandidos = Array.from(alvo.querySelectorAll('details:not([open])'));
                expandidos.forEach(d => d.setAttribute('open', ''));

                await window.html2pdf().set({
                    margin:      [8, 8, 8, 8],
                    filename:    `painel-capes-global-${hoje.replace(/\//g, '-')}.pdf`,
                    image:       { type: 'jpeg', quality: 0.95 },
                    html2canvas: { scale: 2, useCORS: true, logging: false },
                    jsPDF:       { unit: 'mm', format: 'a4', orientation: 'landscape' },
                    pagebreak:   { mode: ['avoid-all', 'css', 'legacy'] },
                }).from(alvo).save();
            } catch (e) {
                console.error('Erro ao gerar PDF:', e);
                alert(tr('Erro ao gerar PDF. Tente novamente.'));
            } finally {

                body.classList.remove('pn-pdf-mode');
                expandidos.forEach(d => d.removeAttribute('open'));
                btn.disabled = false;
                btn.innerHTML = '<i class="fi fi-rr-download" style="font-size:var(--fs-xs);" aria-hidden="true"></i> ' + tr('Exportar PDF');
            }
        });
    }

    let NOME_ODS = {};

    async function init() {
        bindTema();
        bindPdf();
        bindRoteiro();
        renderAll();

        if (window.CGT_LISTAS) {
            NOME_ODS = await window.CGT_LISTAS.odsPorNumero();
        }

        const colecoesDim = colecoesDasDimensoes()
            .filter(c => !PEND_REUSA[c] && !DIM_NA_ONDA_PRINCIPAL.includes(c));
        const promDim = Promise.all(colecoesDim.map(
            c => carregar(c).catch(() => [])));

        const [
            config, orcamento, temas, planos, dims, convenios, pubs, benef, ies, riscos,
            termos, reunioes,
            mobilidade, curriculo, comunicacao, ppgs, membros, painelConsolidado,
        ] = await Promise.all([
            (async () => {
                const redeId = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE || 'gaia';
                const token = localStorage.getItem('cgt_token');
                try {
                    const r = await fetch('/api/configuracoes/' + encodeURIComponent(redeId), {
                        headers: token ? { Authorization: 'Bearer ' + token } : {},
                    });
                    if (r.ok) return await r.json();
                } catch (e) {
                    console.warn('[Painel] Falha ao carregar configurações da rede:', e);
                }
                return {};
            })(),
            carregar('orcamento'),
            carregar('temas'),

            carregar('planos'),
            carregar('dimensoes'),
            carregar('convenios'),
            (async () => {
                const redeId = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE || 'gaia';
                const qs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
                    ? window.CGT_FILTROS_GLOBAIS.queryString()
                    : '';
                try {
                    const r = await fetch('/api/producoes/' + encodeURIComponent(redeId) + '/resumo-painel' + qs, {
                        credentials: 'same-origin',
                    });
                    if (r.ok) return await r.json();
                } catch (e) {
                    console.warn('[Painel] Falha ao carregar resumo de produção:', e);
                }
                return null;
            })(),
            carregar('beneficiarios'),
            carregar('diagnostico'),
            carregar('riscos'),
            carregar('termos'),
            carregar('reunioes'),

            carregar('mobilidade'),
            carregar('curriculo_internacional'),
            carregar('comunicacao'),
            carregar('comunicacao_ppgs').catch(() => []),

            carregar('membros').catch(() => []),
            (async () => {
                const redeId = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE || 'gaia';
                const qs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
                    ? window.CGT_FILTROS_GLOBAIS.queryString()
                    : '';
                const token = localStorage.getItem('cgt_token');
                try {
                    const r = await fetch('/api/indicadores/' + encodeURIComponent(redeId) + '/painel-consolidado' + qs, {
                        headers: token ? { Authorization: 'Bearer ' + token } : {},
                    });
                    if (r.ok) return await r.json();
                } catch (e) {
                    console.warn('[Painel] Falha ao carregar painel consolidado (Onda 4):', e);
                }
                return null;
            })(),
        ]);

        estado.painelConsolidado = painelConsolidado;
        window.CGT_PAINEL_CONSOLIDADO = painelConsolidado;

        estado.config    = config;
        estado.orcamento = orcamento;
        estado.planos    = planos;

        const acoesPorTema = {};
        (planos || []).forEach(function (a) {
            const chave = a && a.tema;
            if (!chave) return;
            (acoesPorTema[chave] = acoesPorTema[chave] || []).push(a);
        });
        (temas || []).forEach(function (t) {
            if (t) t.planos = acoesPorTema[t.nome] || [];
        });
        estado.temas     = ordenarPor(temas, 'numero', 'nome');
        estado.dims      = dims;
        estado.convenios = convenios;
        if (pubs && pubs.detectadas !== undefined) {
            estado.resumoPubs = pubs;
            estado.pubs = pubs.detectadas > 0 ? [{ id: 'resumo', atualizado_em: '2026-11-04' }] : [];
        } else {
            estado.pubs = Array.isArray(pubs) ? pubs : [];
        }
        estado.benef     = benef;
        estado.ies       = ies;
        estado.riscos    = riscos;
        estado.termos    = termos;
        estado.reunioes  = reunioes;

        const listasDim = await promDim;
        colecoesDim.forEach((c, i) => { estado.dimDocs[c] = listasDim[i] || []; });

        Object.keys(PEND_REUSA).forEach(c => {
            estado.dimDocs[c] = estado[PEND_REUSA[c]] || [];
        });
        estado.dimDocs.mobilidade = mobilidade;
        estado.dimDocs.curriculo_internacional = curriculo;
        estado.dimDocs.comunicacao = comunicacao;

        estado.tem = {
            mobilidade:  mobilidade.length > 0,
            comunicacao: comunicacao.length > 0,
            ppgs:        (ppgs || []).length > 0,

            comiteGestor: membros.some(m => m.papel === 'comite_gestor' && m.ativo !== false),
        };
        estado.carregado = true;

        renderAll();

        const redeEq = (estado.sessao && estado.sessao.rede) || (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || (window.CGT && window.CGT.REDE) || 'gaia';
        const tokenEq = localStorage.getItem('cgt_token');
        const headersEq = tokenEq ? { Authorization: 'Bearer ' + tokenEq } : {};
        if (window.CGT_PAINEL_VISUAIS && typeof window.CGT_PAINEL_VISUAIS.obterBaselineAuditavel === 'function') {
            window.CGT_PAINEL_VISUAIS.obterBaselineAuditavel(redeEq)
                .then(bl => {
                    if (bl && bl.auditavel) {
                        estado.baselineItems = bl.itens || [];
                        renderRadar();
                    }
                })
                .catch(() => {});
        }

        Promise.all([
            fetch('/api/indicadores/' + encodeURIComponent(redeEq) + '/cobertura-item-14-5', { headers: headersEq, credentials: 'include' })
                .then(r => (r.ok ? r.json() : null)).catch(() => null),
            fetch('/api/indicadores/' + encodeURIComponent(redeEq) + '/equidade-ppg', { headers: headersEq, credentials: 'include' })
                .then(r => (r.ok ? r.json() : [])).catch(() => []),
        ])
            .then(([eq, eqPpg]) => {
                const body = el('pn-eq-body');
                const badge = el('pn-eq-badge');
                if (!body || !eq) return;
                if (badge) {
                    badge.textContent = eq.atende_item_14_5 ? tr('Atende Item 14.5') : tr('IES descobertas');
                }
                const semMissao = (eq.ies_sem_beneficiario_missao || []);
                const semBolsa = (eq.ies_sem_beneficiario_bolsa || []);
                const temasDesc = (eq.temas_com_ies_descoberta || []);
                const ppgHtml = Array.isArray(eqPpg) && eqPpg.length
                    ? '<div style="margin-top:8px;padding-top:8px;border-top:1px solid #e2e8f0;">'
                      + '<strong>' + tr('Equidade ponderada por PPG (MET-13):') + '</strong> '
                      + eqPpg.map(x => esc(x.ies) + ' (' + tr('%{n} PPGs: R$ %{valor}/PPG', { n: x.total_ppgs, valor: Number(x.alocado_por_ppg || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }) + ')').join(' · ')
                      + '</div>'
                    : '';
                if (eq.atende_item_14_5) {
                    body.innerHTML = '<p style="margin:0;color:#15803d;">' + tr('Todas as IES da rede possuem beneficiários contemplados em missões e bolsas.') + '</p>' + ppgHtml;
                } else {
                    body.innerHTML = ''
                        + '<div style="display:grid;gap:6px;">'
                          + '<div><strong>' + tr('Sem beneficiário em missões:') + '</strong> ' + (semMissao.length ? esc(semMissao.join(', ')) : tr('Nenhuma')) + '</div>'
                          + '<div><strong>' + tr('Sem beneficiário em bolsas:') + '</strong> ' + (semBolsa.length ? esc(semBolsa.join(', ')) : tr('Nenhuma')) + '</div>'
                          + (temasDesc.length
                              ? '<div><strong>' + tr('Temas com IES descoberta:') + '</strong> ' + temasDesc.map(t => esc((t.tema || t.tema_id || tr('Tema')) + ' (' + ((t.ies_descobertas || []).join(', ')) + ')')).join(' · ') + '</div>'
                              : '')
                        + '</div>'
                        + ppgHtml;
                }
            })
            .catch(() => {});
    }

    if (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.aoMudar === 'function') {
        window.CGT_FILTROS_GLOBAIS.aoMudar(function () { init(); });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
