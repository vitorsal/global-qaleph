/* ============================================================
 * mobilidade-dashboard.js — Dashboard de Gestão de Fluxos e
 * Cotas de Mobilidade (IN/OUT) · Dimensão 5 (Mobilidade Acadêmica)
 * Edital CAPES-Global.edu
 * ============================================================ */
(() => {
    'use strict';

    const IES_ORDEM = ['UNIFESP', 'UFG', 'UFRRJ', 'UNISC', 'IF Goiano', 'URCA'];

    const IES_CORES = {
        'UFG':       { cor: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0', papel: 'Coordenadora' },
        'UNIFESP':   { cor: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', papel: 'Associada' },
        'UFRRJ':     { cor: '#0d9488', bg: '#f0fdfa', border: '#99f6e4', papel: 'Associada' },
        'UNISC':     { cor: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe', papel: 'Associada' },
        'IF Goiano': { cor: '#d97706', bg: '#fffbeb', border: '#fde68a', papel: 'Associada' },
        'URCA':      { cor: '#e11d48', bg: '#fff1f2', border: '#fecdd3', papel: 'Associada' },
    };

    const CONTINENTES_MAP = {
        'EUROPA':                { label: 'Europa',                  cor: '#2563eb', icone: 'fi-rr-earth-europa' },
        'AMERICA_LATINA_CARIBE': { label: 'América Latina e Caribe', cor: '#16a34a', icone: 'fi-rr-earth-americas' },
        'AMERICA_NORTE':         { label: 'América do Norte',        cor: '#7c3aed', icone: 'fi-rr-flag' },
        'AFRICA':                { label: 'África',                  cor: '#d97706', icone: 'fi-rr-earth-africa' },
        'OCEANIA':               { label: 'Oceania',                 cor: '#0891b2', icone: 'fi-rr-globe' },
        'ASIA':                  { label: 'Ásia',                    cor: '#e11d48', icone: 'fi-rr-globe' },
    };

    const MODALIDADE_CORES = {
        'Doutorado Sanduíche':             '#16a34a',
        'Capacitação':                     '#2563eb',
        'Professor Visitante':             '#7c3aed',
        'Professor Visitante no Exterior': '#0d9488',
        'Graduação Sanduíche':             '#d97706',
        'Mestrado no Brasil':              '#0891b2',
        'Doutorado Pleno no Brasil':       '#4f46e5',
        'Graduação Sanduíche no Brasil':   '#e11d48',
        'Doutorado Pleno':                 '#059669',
        'Mestrado/ Mestrado Profissional': '#9333ea',
        'Mestrado Sanduíche':              '#ea580c',
        'Pós-Doutorado no Brasil':         '#0284c7',
        'Cátedra':                         '#b91c1c',
        'Doutorado Sanduíche no Brasil':   '#10b981',
        'Assistente de Ensino':            '#64748b',
        'Outras Modalidades':              '#94a3b8',
    };

    const estado = {
        diagnostico_mobilidade: [],
        editais_internos: [],
        afastamentos: [],
        bolsas: [],
        orcamento: [],
        diagnostico: [],
        atualizarBlocos: null,
        filtroIES: '',
        filtroFluxo: '',
        filtroContinente: '',
        filtroModalidade: '',
        metricaFluxo: 'bolsas', // 'bolsas' | 'capes' | 'outras'
        abaAtiva: 0,
        inicializado: false,
    };

    function esc(s) {
        if (window.CGT && typeof window.CGT.esc === 'function') return window.CGT.esc(String(s ?? ''));
        return String(s ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function fmtInt(n) {
        const v = Number(n);
        if (!isFinite(v)) return '0';
        return Math.round(v).toLocaleString('pt-BR');
    }

    function fmtDec(n, casas = 1) {
        const v = Number(n);
        if (!isFinite(v)) return '0,0';
        return v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
    }

    /* ---------- Normalização ---------- */

    function normalizarMobilidade(d) {
        const cRaw = String(d.continente || '').trim().toUpperCase();
        const contInfo = CONTINENTES_MAP[cRaw] || { label: d.continente || 'Outro', cor: '#64748b' };
        const qtd_bolsas = Number(d.qtd_bolsas || 0);
        const qtd_bolsas_capes = Number(d.qtd_bolsas_capes || 0);
        const qtd_bolsas_nao_capes = Number(d.qtd_bolsas_nao_capes || (qtd_bolsas - qtd_bolsas_capes));

        return Object.assign({}, d, {
            instituicao_id: d.instituicao_id || 'UFG',
            continente_cod: cRaw,
            continente_label: contInfo.label,
            tipo_fluxo: d.tipo_fluxo === 'IN' ? 'IN' : 'OUT',
            modalidade: d.modalidade || 'Outra',
            qtd_bolsas,
            qtd_bolsas_capes,
            qtd_bolsas_nao_capes,
            ano_referencia: d.ano_referencia || '2017–2024',
        });
    }

    function normalizarEdital(ed) {
        const vagas = Number(ed.vagas || 0);
        const inscritos = Number(ed.inscritos || 0);
        const statusMap = {
            aberto: 'Inscrições Abertas',
            em_andamento: 'Em Avaliação',
            concluido: 'Resultado Publicado',
        };
        return Object.assign({}, ed, {
            vagas,
            inscritos,
            status_label: statusMap[ed.status] || ed.status || 'Ativo',
        });
    }

    function normalizarAfastamento(af) {
        const dias = Number(af.dias_autorizados || 0);
        return Object.assign({}, af, {
            dias_autorizados: dias,
        });
    }

    /* ---------- Filtragem ---------- */

    function obterDadosFiltrados() {
        const todasMob = (estado.diagnostico_mobilidade || []).map(normalizarMobilidade);
        const todosEditais = (estado.editais_internos || []).map(normalizarEdital);
        const todosAfastamentos = (estado.afastamentos || []).map(normalizarAfastamento);

        const mobFiltradas = todasMob.filter(m => {
            if (estado.filtroIES && m.instituicao_id !== estado.filtroIES) return false;
            if (estado.filtroFluxo && m.tipo_fluxo !== estado.filtroFluxo) return false;
            if (estado.filtroContinente && m.continente_cod !== estado.filtroContinente) return false;
            if (estado.filtroModalidade && !m.modalidade.toLowerCase().includes(estado.filtroModalidade.toLowerCase())) return false;
            return true;
        });

        const editaisFiltrados = todosEditais.filter(ed => {
            if (estado.filtroIES && ed.ies_emissora !== estado.filtroIES) return false;
            if (estado.filtroModalidade && !String(ed.modalidades || '').toLowerCase().includes(estado.filtroModalidade.toLowerCase())) return false;
            return true;
        });

        const afastamentosFiltrados = todosAfastamentos.filter(af => {
            if (estado.filtroIES && af.ies !== estado.filtroIES) return false;
            if (estado.filtroModalidade && !String(af.motivo || '').toLowerCase().includes(estado.filtroModalidade.toLowerCase())) return false;
            return true;
        });

        return {
            todasMob,
            todosEditais,
            todosAfastamentos,
            mobFiltradas,
            editaisFiltrados,
            afastamentosFiltrados,
        };
    }

    /* ---------- Inicialização de UI ---------- */

    function popularSelects() {
        const selIES = document.getElementById('mob-filtro-ies');
        if (selIES) selIES.value = estado.filtroIES;
        const selFl = document.getElementById('mob-filtro-fluxo');
        if (selFl) selFl.value = estado.filtroFluxo;
        const selCont = document.getElementById('mob-filtro-continente');
        if (selCont) selCont.value = estado.filtroContinente;
        const selMod = document.getElementById('mob-filtro-modalidade');
        if (selMod) selMod.value = estado.filtroModalidade;
    }

    function ativarAba(idx) {
        const numIdx = Number(idx) || 0;
        estado.abaAtiva = numIdx;
        const nav = document.getElementById('mob-tabs-nav');
        if (nav) {
            nav.querySelectorAll('.ioc-tab-btn').forEach(btn => {
                const ativo = Number(btn.getAttribute('data-tab')) === numIdx;
                btn.classList.toggle('active', ativo);
                btn.setAttribute('aria-selected', ativo ? 'true' : 'false');
            });
        }
        const hostBlocos = document.getElementById('dm-blocos');
        if (hostBlocos) {
            hostBlocos.querySelectorAll('.dm-bloco').forEach((sec, i) => {
                sec.classList.toggle('ioc-bloco-ativo', i === numIdx);
            });
        }
    }

    function ligarEventosUI() {
        if (estado.inicializado) return;
        estado.inicializado = true;

        const selIES = document.getElementById('mob-filtro-ies');
        const selFl = document.getElementById('mob-filtro-fluxo');
        const selCont = document.getElementById('mob-filtro-continente');
        const selMod = document.getElementById('mob-filtro-modalidade');
        const btnLimpar = document.getElementById('mob-btn-limpar');

        if (selIES) {
            selIES.addEventListener('change', () => {
                estado.filtroIES = selIES.value;
                atualizarDashboard();
            });
        }

        if (selFl) {
            selFl.addEventListener('change', () => {
                estado.filtroFluxo = selFl.value;
                atualizarDashboard();
            });
        }

        if (selCont) {
            selCont.addEventListener('change', () => {
                estado.filtroContinente = selCont.value;
                atualizarDashboard();
            });
        }

        if (selMod) {
            selMod.addEventListener('change', () => {
                estado.filtroModalidade = selMod.value;
                atualizarDashboard();
            });
        }

        if (btnLimpar) {
            btnLimpar.addEventListener('click', () => {
                estado.filtroIES = '';
                estado.filtroFluxo = '';
                estado.filtroContinente = '';
                estado.filtroModalidade = '';
                if (selIES) selIES.value = '';
                if (selFl) selFl.value = '';
                if (selCont) selCont.value = '';
                if (selMod) selMod.value = '';
                atualizarDashboard();
            });
        }

        const toggleFluxo = document.getElementById('mob-fluxo-metrica-toggle');
        if (toggleFluxo) {
            toggleFluxo.querySelectorAll('.ioc-switch-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    estado.metricaFluxo = btn.getAttribute('data-metrica') || 'bolsas';
                    toggleFluxo.querySelectorAll('.ioc-switch-btn').forEach(b => b.classList.toggle('active', b === btn));
                    const recorte = obterDadosFiltrados();
                    renderGraficoFluxoIES(recorte);
                });
            });
        }

        const navTabs = document.getElementById('mob-tabs-nav');
        if (navTabs) {
            navTabs.querySelectorAll('.ioc-tab-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    ativarAba(Number(btn.getAttribute('data-tab') || 0));
                });
            });
        }
    }

    /* ---------- Barra de Filtros: Status e Chips ---------- */

    function renderBarraFiltrosStatus(recorte) {
        const chipsHost = document.getElementById('mob-chips-ativos');
        const btnLimpar = document.getElementById('mob-btn-limpar');
        const pillResumo = document.getElementById('mob-resumo-filtro');

        const chips = [];
        if (estado.filtroIES) {
            chips.push({ tipo: 'ies', label: 'IES: ' + estado.filtroIES });
        }
        if (estado.filtroFluxo) {
            chips.push({ tipo: 'fluxo', label: 'Fluxo: ' + (estado.filtroFluxo === 'IN' ? 'Entrada (IN)' : 'Saída (OUT)') });
        }
        if (estado.filtroContinente) {
            const contInfo = CONTINENTES_MAP[estado.filtroContinente];
            chips.push({ tipo: 'continente', label: 'Região: ' + (contInfo ? contInfo.label : estado.filtroContinente) });
        }
        if (estado.filtroModalidade) {
            chips.push({ tipo: 'modalidade', label: 'Mod: ' + estado.filtroModalidade });
        }

        if (chipsHost) {
            chipsHost.innerHTML = chips.map(c =>
                '<span class="cv-chip-ativo">'
                + esc(c.label)
                + '<button type="button" data-remover-mob-chip="' + esc(c.tipo) + '" aria-label="Remover filtro">×</button>'
                + '</span>'
            ).join('');

            chipsHost.querySelectorAll('[data-remover-mob-chip]').forEach(b => {
                b.addEventListener('click', () => {
                    const t = b.getAttribute('data-remover-mob-chip');
                    if (t === 'ies') {
                        estado.filtroIES = '';
                        const s = document.getElementById('mob-filtro-ies');
                        if (s) s.value = '';
                    } else if (t === 'fluxo') {
                        estado.filtroFluxo = '';
                        const s = document.getElementById('mob-filtro-fluxo');
                        if (s) s.value = '';
                    } else if (t === 'continente') {
                        estado.filtroContinente = '';
                        const s = document.getElementById('mob-filtro-continente');
                        if (s) s.value = '';
                    } else if (t === 'modalidade') {
                        estado.filtroModalidade = '';
                        const s = document.getElementById('mob-filtro-modalidade');
                        if (s) s.value = '';
                    }
                    atualizarDashboard();
                });
            });
        }

        if (btnLimpar) {
            btnLimpar.style.display = chips.length ? '' : 'none';
        }

        if (pillResumo) {
            const totalBolsasFiltradas = recorte.mobFiltradas.reduce((s, d) => s + d.qtd_bolsas, 0);
            const escopoIES = estado.filtroIES ? estado.filtroIES : '6 IES';
            pillResumo.textContent = escopoIES
                + ' · ' + fmtInt(totalBolsasFiltradas) + ' Bolsas'
                + ' · ' + recorte.editaisFiltrados.length + ' Editais'
                + ' · ' + recorte.afastamentosFiltrados.length + ' Afastamentos';
        }
    }

    /* ---------- 1ª Linha (Esquerda): Gráfico de Barras — Mobilidade OUT vs IN por IES ---------- */

    function renderGraficoFluxoIES(recorte) {
        const host = document.getElementById('mob-chart-fluxo-ies');
        const legHost = document.getElementById('mob-legenda-ies');
        if (!host) return;

        const metrica = estado.metricaFluxo; // 'bolsas' | 'capes' | 'outras'
        const linhas = IES_ORDEM.map(sigla => {
            const docsIES = recorte.mobFiltradas.filter(d => d.instituicao_id === sigla);
            const outDocs = docsIES.filter(d => d.tipo_fluxo === 'OUT');
            const inDocs = docsIES.filter(d => d.tipo_fluxo === 'IN');

            let valOut = 0;
            let valIn = 0;
            if (metrica === 'capes') {
                valOut = outDocs.reduce((s, d) => s + d.qtd_bolsas_capes, 0);
                valIn = inDocs.reduce((s, d) => s + d.qtd_bolsas_capes, 0);
            } else if (metrica === 'outras') {
                valOut = outDocs.reduce((s, d) => s + d.qtd_bolsas_nao_capes, 0);
                valIn = inDocs.reduce((s, d) => s + d.qtd_bolsas_nao_capes, 0);
            } else {
                valOut = outDocs.reduce((s, d) => s + d.qtd_bolsas, 0);
                valIn = inDocs.reduce((s, d) => s + d.qtd_bolsas, 0);
            }

            return {
                sigla,
                valOut,
                valIn,
                total: valOut + valIn,
                capesTotal: docsIES.reduce((s, d) => s + d.qtd_bolsas_capes, 0),
            };
        });

        const somaOut = linhas.reduce((s, l) => s + l.valOut, 0);
        const somaIn = linhas.reduce((s, l) => s + l.valIn, 0);
        const somaTotal = somaOut + somaIn;

        // Escala proporcional com base na raiz quadrada suave para que IES de pequeno porte sejam visíveis
        const maxSqrt = Math.max(1, ...linhas.map(l => Math.sqrt(l.total)));

        host.innerHTML = ''
            + '<div class="casa-ev-legend-top">'
              + '<div class="casa-ev-leg-items">'
                + '<span class="casa-ev-leg-item"><span class="casa-ev-dot" style="background:#2563eb;"></span> Saída (OUT): <strong>' + fmtInt(somaOut) + '</strong></span>'
                + '<span class="casa-ev-leg-item"><span class="casa-ev-dot" style="background:#16a34a;"></span> Entrada (IN): <strong>' + fmtInt(somaIn) + '</strong></span>'
              + '</div>'
              + '<span class="casa-ev-total-pill">Total: <strong>' + fmtInt(somaTotal) + ' bolsas</strong></span>'
            + '</div>'
            + '<div class="ioc-bars-list casa-bars-list">'
              + linhas.map(l => {
                  const larguraTotalPct = l.total > 0
                      ? Math.max(14, Math.min(100, (Math.sqrt(l.total) / maxSqrt) * 100))
                      : 0;
                  const propOut = l.total > 0 ? (l.valOut / l.total) * larguraTotalPct : 0;
                  const propIn = l.total > 0 ? (l.valIn / l.total) * larguraTotalPct : 0;

                  const isSel = estado.filtroIES === l.sigla;
                  const isDimmed = estado.filtroIES && !isSel;
                  const corIES = (IES_CORES[l.sigla] && IES_CORES[l.sigla].cor) || '#2563eb';

                  return '<div class="ioc-bar-row casa-bar-row' + (isSel ? ' selected' : '') + (isDimmed ? ' dimmed' : '') + '"'
                      + ' data-mob-ies="' + esc(l.sigla) + '"'
                      + ' title="' + esc(l.sigla) + ': ' + fmtInt(l.valOut) + ' OUT, ' + fmtInt(l.valIn) + ' IN">'
                      + '<div class="ioc-bar-label">'
                        + '<span class="ioc-ies-dot" style="background:' + corIES + ';"></span>'
                        + '<strong class="ioc-ies-sigla">' + esc(l.sigla) + '</strong>'
                      + '</div>'
                      + '<div class="ioc-bar-track casa-bar-track-stacked">'
                        + (l.valOut > 0
                            ? '<div class="casa-bar-seg casa-bar-seg-doc" style="width:' + propOut.toFixed(1) + '%;" title="Saída (OUT): ' + fmtInt(l.valOut) + '">'
                              + (propOut >= 11 ? '<span class="casa-bar-seg-val">' + fmtInt(l.valOut) + '</span>' : '')
                              + '</div>'
                            : '')
                        + (l.valIn > 0
                            ? '<div class="casa-bar-seg casa-bar-seg-pres" style="width:' + propIn.toFixed(1) + '%;" title="Entrada (IN): ' + fmtInt(l.valIn) + '">'
                              + (propIn >= 11 ? '<span class="casa-bar-seg-val">' + fmtInt(l.valIn) + '</span>' : '')
                              + '</div>'
                            : '')
                      + '</div>'
                      + '<div class="ioc-bar-value">'
                        + '<strong>' + fmtInt(l.total) + '</strong>'
                        + '<small>' + fmtInt(l.valOut) + ' OUT · ' + fmtInt(l.valIn) + ' IN</small>'
                      + '</div>'
                    + '</div>';
              }).join('')
            + '</div>';

        host.querySelectorAll('[data-mob-ies]').forEach(row => {
            row.addEventListener('click', () => {
                const sigla = row.getAttribute('data-mob-ies');
                estado.filtroIES = (estado.filtroIES === sigla) ? '' : sigla;
                const sel = document.getElementById('mob-filtro-ies');
                if (sel) sel.value = estado.filtroIES;
                atualizarDashboard();
            });
        });

        if (legHost) {
            legHost.innerHTML = IES_ORDEM.map(sigla => {
                const c = IES_CORES[sigla] || { cor: '#2563eb' };
                const ativo = estado.filtroIES === sigla;
                return '<button type="button" class="cv-ies-pill' + (ativo ? ' active' : '') + '" data-leg-mob-ies="' + esc(sigla) + '">'
                    + '<span class="cv-ies-dot" style="background:' + c.cor + ';"></span>'
                    + '<span>' + esc(sigla) + '</span>'
                    + '</button>';
            }).join('');

            legHost.querySelectorAll('[data-leg-mob-ies]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const sigla = btn.getAttribute('data-leg-mob-ies');
                    estado.filtroIES = (estado.filtroIES === sigla) ? '' : sigla;
                    const sel = document.getElementById('mob-filtro-ies');
                    if (sel) sel.value = estado.filtroIES;
                    atualizarDashboard();
                });
            });
        }
    }

    /* ---------- 1ª Linha (Direita): Gráfico de Rosca — Distribuição por Modalidade de Bolsa ---------- */

    function renderGraficoModalidades(recorte) {
        const host = document.getElementById('mob-chart-modalidades');
        const badge = document.getElementById('mob-badge-modalidades');
        if (!host) return;

        const mapMod = new Map();
        recorte.mobFiltradas.forEach(d => {
            const m = d.modalidade || 'Outra';
            mapMod.set(m, (mapMod.get(m) || 0) + d.qtd_bolsas);
        });

        const fatiasTodas = [...mapMod.entries()]
            .map(([nome, total]) => ({ nome, total }))
            .sort((a, b) => b.total - a.total);

        const somaTotal = fatiasTodas.reduce((s, f) => s + f.total, 0);

        if (badge) {
            badge.textContent = fatiasTodas.length + ' modalidades';
        }

        if (!fatiasTodas.length || somaTotal === 0) {
            host.innerHTML = '<div class="ioc-empty-box">Nenhum registro de mobilidade para os filtros selecionados.</div>';
            return;
        }

        // Agrupa além das top 5 em "Outras" para legibilidade ótima da rosca
        const top5 = fatiasTodas.slice(0, 5);
        const resto = fatiasTodas.slice(5);
        const fatiasAgrupadas = [...top5];
        if (resto.length) {
            fatiasAgrupadas.push({
                nome: 'Outras Modalidades (' + resto.length + ')',
                total: resto.reduce((s, r) => s + r.total, 0),
            });
        }

        const r = 60;
        const c = 2 * Math.PI * r;
        let offsetAcum = 0;

        const circlesHTML = fatiasAgrupadas.map(f => {
            const frac = f.total / somaTotal;
            const comp = frac * c;
            const dash = comp.toFixed(2) + ' ' + (c - comp).toFixed(2);
            const offset = (-offsetAcum).toFixed(2);
            offsetAcum += comp;

            const cor = MODALIDADE_CORES[f.nome] || MODALIDADE_CORES[f.nome.split(' (')[0]] || '#64748b';
            const isSel = estado.filtroModalidade && f.nome.toLowerCase().includes(estado.filtroModalidade.toLowerCase());
            const op = (estado.filtroModalidade && !isSel) ? '0.3' : '1';

            return '<circle class="ioc-donut-slice" cx="80" cy="80" r="' + r + '"'
                + ' fill="transparent"'
                + ' stroke="' + cor + '"'
                + ' stroke-width="' + (isSel ? '25' : '21') + '"'
                + ' stroke-dasharray="' + dash + '"'
                + ' stroke-dashoffset="' + offset + '"'
                + ' style="opacity:' + op + ';cursor:pointer;transition:all 0.2s ease;"'
                + ' data-mod-slice="' + esc(f.nome) + '">'
                + '<title>' + esc(f.nome) + ': ' + fmtInt(f.total) + ' bolsas (' + fmtDec(frac * 100, 1) + '%)</title>'
                + '</circle>';
        }).join('');

        const centroTitulo = estado.filtroModalidade ? 'Filtrado' : 'Bolsas';
        const centroValor = estado.filtroModalidade
            ? fmtInt(recorte.mobFiltradas.reduce((s, d) => s + d.qtd_bolsas, 0))
            : fmtInt(somaTotal);

        const legendaHTML = fatiasAgrupadas.map(f => {
            const pct = (f.total / somaTotal) * 100;
            const cor = MODALIDADE_CORES[f.nome] || MODALIDADE_CORES[f.nome.split(' (')[0]] || '#64748b';
            const ativo = estado.filtroModalidade && f.nome.toLowerCase().includes(estado.filtroModalidade.toLowerCase());

            return '<div class="ioc-donut-leg-item casa-origem-leg-item' + (ativo ? ' active' : '') + '" data-mod-leg="' + esc(f.nome) + '" style="cursor:pointer;">'
                + '<div class="ioc-donut-leg-top">'
                  + '<span class="ioc-donut-swatch" style="background:' + cor + ';"></span>'
                  + '<strong class="ioc-donut-lang" style="font-size:12px;">' + esc(f.nome) + '</strong>'
                  + '<span class="ioc-donut-pct">' + fmtDec(pct, 1) + '%</span>'
                  + '<span class="ioc-donut-val">' + fmtInt(f.total) + '</span>'
                + '</div>'
              + '</div>';
        }).join('');

        host.innerHTML = ''
            + '<div class="ioc-donut-layout casa-origem-layout">'
              + '<div class="ioc-donut-svg-wrap">'
                + '<svg viewBox="0 0 160 160" class="ioc-donut-svg" role="img" aria-label="Distribuição por Modalidade de Bolsa">'
                  + '<circle cx="80" cy="80" r="' + r + '" fill="transparent" stroke="var(--color-border, #e2e8f0)" stroke-width="21"></circle>'
                  + '<g transform="rotate(-90 80 80)">' + circlesHTML + '</g>'
                + '</svg>'
                + '<div class="ioc-donut-center">'
                  + '<strong>' + esc(centroValor) + '</strong>'
                  + '<span>' + esc(centroTitulo) + '</span>'
                + '</div>'
              + '</div>'
              + '<div class="ioc-donut-legend casa-origem-legend">' + legendaHTML + '</div>'
            + '</div>';

        host.querySelectorAll('[data-mod-slice], [data-mod-leg]').forEach(el => {
            el.addEventListener('click', () => {
                const rawMod = el.getAttribute('data-mod-slice') || el.getAttribute('data-mod-leg') || '';
                const cleanMod = rawMod.split(' (')[0];
                estado.filtroModalidade = (estado.filtroModalidade === cleanMod) ? '' : cleanMod;
                const sel = document.getElementById('mob-filtro-modalidade');
                if (sel) sel.value = estado.filtroModalidade;
                atualizarDashboard();
            });
        });
    }

    /* ---------- 2ª Linha (Esquerda): Gráfico de Barras Horizontais — Distribuição Geográfica por Continente/Bloco ---------- */

    function renderGraficoRegioes(recorte) {
        const host = document.getElementById('mob-chart-regioes');
        const badge = document.getElementById('mob-badge-regioes');
        if (!host) return;

        const contOrdem = ['EUROPA', 'AMERICA_LATINA_CARIBE', 'AMERICA_NORTE', 'AFRICA', 'OCEANIA', 'ASIA'];
        const linhas = contOrdem.map(cCod => {
            const contInfo = CONTINENTES_MAP[cCod] || { label: cCod, cor: '#64748b' };
            const docsCont = recorte.mobFiltradas.filter(d => d.continente_cod === cCod);
            const outTotal = docsCont.filter(d => d.tipo_fluxo === 'OUT').reduce((s, d) => s + d.qtd_bolsas, 0);
            const inTotal = docsCont.filter(d => d.tipo_fluxo === 'IN').reduce((s, d) => s + d.qtd_bolsas, 0);
            const total = outTotal + inTotal;

            return {
                cod: cCod,
                label: contInfo.label,
                cor: contInfo.cor,
                outTotal,
                inTotal,
                total,
            };
        });

        const maxTotal = Math.max(1, ...linhas.map(l => l.total));
        const somaGeral = linhas.reduce((s, l) => s + l.total, 0);

        if (badge) {
            badge.textContent = linhas.filter(l => l.total > 0).length + ' regiões ativas';
        }

        host.innerHTML = ''
            + '<div class="casa-ev-legend-top">'
              + '<div class="casa-ev-leg-items">'
                + '<span class="casa-ev-leg-item"><span class="casa-ev-dot" style="background:#2563eb;"></span> Saída OUT</span>'
                + '<span class="casa-ev-leg-item"><span class="casa-ev-dot" style="background:#16a34a;"></span> Entrada IN</span>'
              + '</div>'
              + '<span class="casa-ev-total-pill">Circulação Global: <strong>' + fmtInt(somaGeral) + ' bolsas</strong></span>'
            + '</div>'
            + '<div class="ioc-bars-list casa-bars-list">'
              + linhas.map(l => {
                  const pctLargura = l.total > 0 ? Math.max(8, (l.total / maxTotal) * 100) : 0;
                  const propOut = l.total > 0 ? (l.outTotal / l.total) * pctLargura : 0;
                  const propIn = l.total > 0 ? (l.inTotal / l.total) * pctLargura : 0;
                  const isSel = estado.filtroContinente === l.cod;
                  const isDimmed = estado.filtroContinente && !isSel;

                  return '<div class="ioc-bar-row casa-bar-row' + (isSel ? ' selected' : '') + (isDimmed ? ' dimmed' : '') + '"'
                      + ' data-cont-bar="' + esc(l.cod) + '"'
                      + ' style="grid-template-columns: 140px 1fr 90px;"'
                      + ' title="' + esc(l.label) + ': ' + fmtInt(l.outTotal) + ' OUT, ' + fmtInt(l.inTotal) + ' IN">'
                      + '<div class="ioc-bar-label">'
                        + '<span class="ioc-ies-dot" style="background:' + l.cor + ';"></span>'
                        + '<strong class="ioc-ies-sigla" style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(l.label) + '</strong>'
                      + '</div>'
                      + '<div class="ioc-bar-track casa-bar-track-stacked">'
                        + (l.outTotal > 0
                            ? '<div class="casa-bar-seg casa-bar-seg-doc" style="width:' + propOut.toFixed(1) + '%;" title="OUT: ' + fmtInt(l.outTotal) + '">'
                              + (propOut >= 12 ? '<span class="casa-bar-seg-val">' + fmtInt(l.outTotal) + '</span>' : '')
                              + '</div>'
                            : '')
                        + (l.inTotal > 0
                            ? '<div class="casa-bar-seg casa-bar-seg-pres" style="width:' + propIn.toFixed(1) + '%;" title="IN: ' + fmtInt(l.inTotal) + '">'
                              + (propIn >= 12 ? '<span class="casa-bar-seg-val">' + fmtInt(l.inTotal) + '</span>' : '')
                              + '</div>'
                            : '')
                      + '</div>'
                      + '<div class="ioc-bar-value">'
                        + '<strong>' + fmtInt(l.total) + '</strong>'
                        + '<small>' + fmtDec(somaGeral > 0 ? (l.total / somaGeral) * 100 : 0, 1) + '%</small>'
                      + '</div>'
                    + '</div>';
              }).join('')
            + '</div>';

        host.querySelectorAll('[data-cont-bar]').forEach(row => {
            row.addEventListener('click', () => {
                const cod = row.getAttribute('data-cont-bar');
                estado.filtroContinente = (estado.filtroContinente === cod) ? '' : cod;
                const sel = document.getElementById('mob-filtro-continente');
                if (sel) sel.value = estado.filtroContinente;
                atualizarDashboard();
            });
        });
    }

    /* ---------- 2ª Linha (Direita): Card sintético de Acompanhamento da Execução (2026+) ---------- */

    function renderCardExecucao(recorte) {
        const host = document.getElementById('mob-chart-execucao');
        const badge = document.getElementById('mob-badge-execucao');
        if (!host) return;

        const totalVagasEditais = recorte.editaisFiltrados.reduce((s, ed) => s + (ed.vagas || 0), 0);
        const totalInscritos = recorte.editaisFiltrados.reduce((s, ed) => s + (ed.inscritos || 0), 0);
        const bolsasEmAndamento = recorte.afastamentosFiltrados.length;

        // Meta anual contratual de mobilidades da dimensão 5
        const metaAnualMobilidade = 50;
        const cotasEmProcesso = totalVagasEditais;
        const progressoCotasPct = Math.min(100, Math.round((cotasEmProcesso / metaAnualMobilidade) * 100));

        // Orçamento estimado executado da rubrica bolsas
        const orcBolsas2026 = (estado.orcamento || [])
            .filter(o => o.rubrica === 'bolsas' && String(o.exercicio) === '2026')
            .reduce((s, o) => s + Number(o.aprovado || 0), 0);

        if (badge) {
            badge.textContent = cotasEmProcesso + ' de ' + metaAnualMobilidade + ' cotas ativadas';
        }

        host.innerHTML = ''
            + '<div class="d6-sintese-stack">'
              // 1. Destaque de Cotas e Editais em Andamento
              + '<div class="d6-sintese-hero">'
                + '<div class="d6-sintese-hero-left">'
                  + '<span class="d6-sintese-lbl">Cotas em Seleção / Alocadas (2026)</span>'
                  + '<div class="d6-sintese-score">'
                    + '<strong>' + cotasEmProcesso + '</strong>'
                    + '<span>/ ' + metaAnualMobilidade + ' bolsas anuais</span>'
                  + '</div>'
                + '</div>'
                + '<div class="d6-sintese-hero-right">'
                  + '<span class="tb-badge tb-ok">' + progressoCotasPct + '% da Meta Contratual</span>'
                  + '<small>' + recorte.editaisFiltrados.length + ' editais seletivos abertos</small>'
                + '</div>'
              + '</div>'

              // 2. Progresso de Alocação de Cotas
              + '<div class="d6-sintese-progresso-box">'
                + '<div class="d6-sintese-prog-head">'
                  + '<div>'
                    + '<span class="d6-sintese-lbl">Demanda Seletiva da Rede</span>'
                    + '<div class="d6-sintese-coaut-val">'
                      + '<strong>' + fmtInt(totalInscritos) + ' candidatos</strong>'
                      + '<span>(' + fmtDec(totalVagasEditais > 0 ? totalInscritos / totalVagasEditais : 0, 1) + ' cand./cota)</span>'
                    + '</div>'
                  + '</div>'
                  + '<span class="d6-meta-tag">' + bolsasEmAndamento + ' afastamentos ativos</span>'
                + '</div>'
                + '<div class="d6-ocde-bar-track" title="' + progressoCotasPct + '% das cotas de mobilidade ativadas">'
                  + '<div class="d6-ocde-bar-fill is-prog" style="width:' + progressoCotasPct + '%;"></div>'
                + '</div>'
                + '<div class="d6-sintese-prog-foot">'
                  + '<span>Concessões e afastamentos implementados:</span>'
                  + '<strong>' + bolsasEmAndamento + ' beneficiários em trânsito</strong>'
                + '</div>'
              + '</div>'

              // 3. Orçamento Aprovado em Bolsas CAPES (Exercício 2026)
              + '<div class="d6-sintese-veic-row">'
                + '<span><i class="fi fi-rr-wallet" aria-hidden="true"></i> Rubrica Bolsas CAPES (Ano 1 · 2026)</span>'
                + '<strong>R$ ' + (orcBolsas2026 > 0 ? (orcBolsas2026 / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' mil' : '4,84 milhões') + '</strong>'
              + '</div>'
            + '</div>';
    }

    /* ---------- 4ª Seção: Abas e Sincronização com CGT_TABELA ---------- */

    function atualizarTabelasAbas(recorte) {
        const c0 = document.getElementById('mob-tab-count-0');
        const c1 = document.getElementById('mob-tab-count-1');
        const c2 = document.getElementById('mob-tab-count-2');

        if (c0) c0.textContent = String(recorte.mobFiltradas.length);
        if (c1) c1.textContent = String(recorte.editaisFiltrados.length);
        if (c2) c2.textContent = String(recorte.afastamentosFiltrados.length);

        if (typeof estado.atualizarBlocos === 'function') {
            estado.atualizarBlocos([
                {
                    docs: recorte.mobFiltradas,
                    totalOriginal: recorte.todasMob.length,
                },
                {
                    docs: recorte.editaisFiltrados,
                    totalOriginal: recorte.todosEditais.length,
                },
                {
                    docs: recorte.afastamentosFiltrados,
                    totalOriginal: recorte.todosAfastamentos.length,
                },
            ]);
        }

        ativarAba(estado.abaAtiva);
    }

    function atualizarDashboard() {
        const recorte = obterDadosFiltrados();
        renderBarraFiltrosStatus(recorte);
        renderGraficoFluxoIES(recorte);
        renderGraficoModalidades(recorte);
        renderGraficoRegioes(recorte);
        renderCardExecucao(recorte);
        atualizarTabelasAbas(recorte);
    }

    /* ---------- API Pública chamada por dimensao.js ---------- */

    window.CGT_ATUALIZAR_MOBILIDADE = function (dados, opcoes) {
        estado.diagnostico_mobilidade = Array.isArray(dados && dados.diagnostico_mobilidade)
            ? dados.diagnostico_mobilidade : [];
        estado.editais_internos = Array.isArray(dados && dados.editais_internos)
            ? dados.editais_internos : [];
        estado.afastamentos = Array.isArray(dados && dados.afastamentos)
            ? dados.afastamentos : [];
        estado.bolsas = Array.isArray(dados && dados.bolsas)
            ? dados.bolsas : [];
        estado.orcamento = Array.isArray(dados && dados.orcamento)
            ? dados.orcamento : [];
        estado.diagnostico = Array.isArray(dados && dados.diagnostico)
            ? dados.diagnostico : [];

        if (opcoes && typeof opcoes.atualizarBlocos === 'function') {
            estado.atualizarBlocos = opcoes.atualizarBlocos;
        }

        popularSelects();
        ligarEventosUI();
        atualizarDashboard();
    };
})();
