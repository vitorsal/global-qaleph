/* ============================================================
 * curriculo-dashboard.js — Dashboard de Análise Curricular (IoC)
 * Dimensão 3 · Edital CAPES-Global.edu (Anexo III, Seção 6.2.7 / 3.2.X.g)
 *
 * Integra:
 *  - Filtros Globais (IES, PPG, Idioma)
 *  - Linha 1 (50%/50%): Barras de Média 4 anos de Disciplinas em L.E. por IES
 *                       + Rosca de Distribuição de Idiomas de Ensino
 *  - Linha 2 (50%/50%): Painel de Capacitação Linguística e Diversificação
 *                       + Cobertura das Páginas dos 46 PPGs em Língua Estrangeira
 *  - Seção Inferior: Tabela Unificada com 3 Abas (Páginas dos PPGs,
 *                    Disciplinas em L.E., Cursos e Iniciativas de Multilinguismo)
 * ============================================================ */
(() => {
    'use strict';

    const IES_ORDEM = ['UFG', 'UNIFESP', 'UFRRJ', 'UNISC', 'IF Goiano', 'URCA'];

    const IES_CORES = {
        'UFG':       '#1B6B3A',
        'UNIFESP':   '#2563EB',
        'UFRRJ':     '#D97706',
        'UNISC':     '#7C3AED',
        'IF Goiano': '#0891B2',
        'URCA':      '#DC2626',
    };

    const IDIOMA_CORES = {
        'Inglês':                    '#2563EB',
        'Espanhol':                  '#D97706',
        'Francês':                   '#7C3AED',
        'Português p/ Estrangeiros': '#1B6B3A',
        'Alemão':                    '#DC2626',
        'Italiano':                  '#0891B2',
    };

    const TIPO_CURSO_LABEL = {
        'idioma_estrangeiro':     'Idioma Estrangeiro / IsF',
        'portugues_estrangeiros': 'Português p/ Estrangeiros (PLE)',
        'intercultural':          'Intercultural / COIL',
        'preparatorio':           'Preparatório PDSE / Cotutela',
    };

    /* Linha de base oficial extraída do PDF da Proposta Rede GAIA (Seção 3.2.X.g) */
    const BASELINE_OFERTA_4ANOS = {
        'UFRRJ':     { media_disciplinas_4anos: 11.3, media_discentes_4anos: 19.1, periodos: '2021.1 - 2024.2' },
        'UNIFESP':   { media_disciplinas_4anos: 10.0, media_discentes_4anos: 98.0, periodos: '2021.1 - 2024.2' },
        'UFG':       { media_disciplinas_4anos: 4.5,  media_discentes_4anos: 28.0, periodos: '2021.1 - 2024.2' },
        'IF Goiano': { media_disciplinas_4anos: 2.0,  media_discentes_4anos: 20.0, periodos: '2021.1 - 2024.2' },
        'UNISC':     { media_disciplinas_4anos: 1.0,  media_discentes_4anos: 6.0,  periodos: '2021.1 - 2024.2' },
        'URCA':      { media_disciplinas_4anos: 0.0,  media_discentes_4anos: 0.0,  periodos: '2021.1 - 2024.2' },
    };

    const estado = {
        ppgs: [],
        disciplinas: [],
        cursos: [],
        todosCurriculo: [],
        diagnostico: [],
        atualizarBlocos: null,
        filtros: {
            ies: '',
            ppg: '',
            idioma: '',
        },
        metricaOferta: 'media_disc', // 'media_disc' | 'media_disc_alunos' | 'ofertas_catalogo'
        abaAtiva: 0,
        inicializado: false,
    };

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function fmtDec(n, casas = 1) {
        const v = Number(n) || 0;
        return v.toLocaleString('pt-BR', {
            minimumFractionDigits: casas,
            maximumFractionDigits: casas,
        });
    }

    function fmtInt(n) {
        return (Number(n) || 0).toLocaleString('pt-BR');
    }

    function normalizarIdioma(raw) {
        const s = String(raw || '').trim();
        if (!s) return '';
        const low = s.toLowerCase();
        if (low.includes('ingl')) return 'Inglês';
        if (low.includes('espan')) return 'Espanhol';
        if (low.includes('franc')) return 'Francês';
        if (low.includes('portugu')) return 'Português p/ Estrangeiros';
        if (low.includes('alem')) return 'Alemão';
        if (low.includes('ital')) return 'Italiano';
        return s;
    }

    function extrairIdiomasDoc(doc) {
        if (!doc) return [];
        const lista = [];
        if (Array.isArray(doc.idiomas)) {
            doc.idiomas.forEach(i => {
                const n = normalizarIdioma(i);
                if (n && !lista.includes(n)) lista.push(n);
            });
        } else if (typeof doc.idiomas === 'string' && doc.idiomas.trim()) {
            doc.idiomas.split(/[,;/]+/).forEach(i => {
                const n = normalizarIdioma(i);
                if (n && !lista.includes(n)) lista.push(n);
            });
        }
        if (doc.idioma) {
            const n = normalizarIdioma(doc.idioma);
            if (n && !lista.includes(n)) lista.push(n);
        }
        return lista;
    }

    function classeBadgeIdioma(idioma) {
        const n = normalizarIdioma(idioma).toLowerCase();
        if (n.includes('ingl')) return 'ci-idioma-ingles';
        if (n.includes('espan')) return 'ci-idioma-espanhol';
        if (n.includes('franc')) return 'ci-idioma-frances';
        if (n.includes('portugu')) return 'ci-idioma-portugues';
        if (n.includes('alem')) return 'ci-idioma-alemao';
        if (n.includes('ital')) return 'ci-idioma-italiano';
        return '';
    }

    function obterBaselineIes(sigla) {
        const padrao = BASELINE_OFERTA_4ANOS[sigla] || { media_disciplinas_4anos: 0, media_discentes_4anos: 0, periodos: '2021.1 - 2024.2' };
        const docDiag = (estado.diagnostico || []).find(d => (d.sigla || d.id) === sigla);
        const cle = (docDiag && docDiag.curriculo_lingua_estrangeira) || {};
        const mediaDisc = typeof cle.media_disciplinas_4anos === 'number'
            ? cle.media_disciplinas_4anos
            : padrao.media_disciplinas_4anos;
        const mediaAlunos = typeof cle.media_discentes_4anos === 'number'
            ? cle.media_discentes_4anos
            : padrao.media_discentes_4anos;
        return {
            media_disciplinas_4anos: mediaDisc,
            media_discentes_4anos: mediaAlunos,
            periodos: (docDiag && docDiag.periodos_apurados) || padrao.periodos,
        };
    }

    /* ---------- Filtragem ---------- */

    function docPassaFiltros(doc, opcoes = {}) {
        const f = estado.filtros;
        const iesDoc = String(doc.ies || doc.instituicao_id || '').trim();
        const ppgDoc = String(doc.ppg || '').trim();
        const idiomasDoc = extrairIdiomasDoc(doc);

        if (!opcoes.ignorarIes && f.ies && iesDoc !== f.ies) return false;
        if (!opcoes.ignorarPpg && f.ppg && ppgDoc.toLowerCase() !== f.ppg.toLowerCase()) return false;
        if (!opcoes.ignorarIdioma && f.idioma && !idiomasDoc.includes(f.idioma)) return false;
        return true;
    }

    /* ---------- População dos Selects e Chips de Filtro ---------- */

    function popularFiltrosSelects() {
        const selIes = document.getElementById('ioc-filtro-ies');
        const selPpg = document.getElementById('ioc-filtro-ppg');
        const selIdioma = document.getElementById('ioc-filtro-idioma');

        if (selIes) {
            const valorAtual = estado.filtros.ies;
            selIes.innerHTML = '<option value="">Todas as IES (' + IES_ORDEM.length + ')</option>'
                + IES_ORDEM.map(sigla => {
                    const qtdPpgs = estado.ppgs.filter(p => p.ies === sigla).length;
                    return '<option value="' + esc(sigla) + '"' + (sigla === valorAtual ? ' selected' : '') + '>'
                        + esc(sigla) + ' (' + qtdPpgs + ' PPGs)</option>';
                }).join('');
        }

        if (selPpg) {
            const iesFiltro = estado.filtros.ies;
            const ppgsBase = iesFiltro
                ? estado.ppgs.filter(p => p.ies === iesFiltro)
                : estado.ppgs;

            const mapaPpg = new Map();
            ppgsBase.forEach(p => {
                const nome = String(p.ppg || '').trim();
                if (!nome) return;
                if (!mapaPpg.has(nome)) {
                    mapaPpg.set(nome, { nome, ies: p.ies, nota: p.nota });
                }
            });

            // Se o PPG selecionado não pertence à IES recém-filtrada, limpa o PPG
            if (estado.filtros.ppg && !Array.from(mapaPpg.keys()).some(k => k.toLowerCase() === estado.filtros.ppg.toLowerCase())) {
                estado.filtros.ppg = '';
            }

            const listaOrdenada = Array.from(mapaPpg.values()).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
            selPpg.innerHTML = '<option value="">Todos os PPGs (' + listaOrdenada.length + ')</option>'
                + listaOrdenada.map(item => {
                    const sel = item.nome.toLowerCase() === estado.filtros.ppg.toLowerCase() ? ' selected' : '';
                    const sufixoIes = !iesFiltro && item.ies ? ' · ' + item.ies : '';
                    return '<option value="' + esc(item.nome) + '"' + sel + '>'
                        + esc(item.nome + sufixoIes) + '</option>';
                }).join('');
        }

        if (selIdioma) {
            const idiomasSet = new Set(['Inglês', 'Espanhol', 'Francês', 'Português p/ Estrangeiros']);
            estado.ppgs.forEach(d => extrairIdiomasDoc(d).forEach(i => idiomasSet.add(i)));
            estado.disciplinas.forEach(d => extrairIdiomasDoc(d).forEach(i => idiomasSet.add(i)));
            estado.cursos.forEach(d => extrairIdiomasDoc(d).forEach(i => idiomasSet.add(i)));

            const listaIdiomas = Array.from(idiomasSet);
            const valorAtual = estado.filtros.idioma;
            selIdioma.innerHTML = '<option value="">Todos os idiomas (' + listaIdiomas.length + ')</option>'
                + listaIdiomas.map(id => (
                    '<option value="' + esc(id) + '"' + (id === valorAtual ? ' selected' : '') + '>' + esc(id) + '</option>'
                )).join('');
        }
    }

    function renderChipsFiltros() {
        const hostChips = document.getElementById('ioc-chips-ativos');
        const btnLimpar = document.getElementById('ioc-btn-limpar');
        const pillResumo = document.getElementById('ioc-resumo-filtro');
        if (!hostChips) return;

        const chips = [];
        if (estado.filtros.ies) {
            chips.push({ chave: 'ies', label: 'IES: ' + estado.filtros.ies });
        }
        if (estado.filtros.ppg) {
            chips.push({ chave: 'ppg', label: 'PPG: ' + estado.filtros.ppg });
        }
        if (estado.filtros.idioma) {
            chips.push({ chave: 'idioma', label: 'Idioma: ' + estado.filtros.idioma });
        }

        hostChips.innerHTML = chips.map(c => (
            '<span class="cv-chip-filtro">'
            + esc(c.label)
            + '<button type="button" data-remover-filtro="' + esc(c.chave) + '" aria-label="Remover filtro ' + esc(c.label) + '">&times;</button>'
            + '</span>'
        )).join('');

        hostChips.querySelectorAll('[data-remover-filtro]').forEach(btn => {
            btn.addEventListener('click', () => {
                const k = btn.getAttribute('data-remover-filtro');
                if (k && Object.prototype.hasOwnProperty.call(estado.filtros, k)) {
                    estado.filtros[k] = '';
                    popularFiltrosSelects();
                    atualizarTudo();
                }
            });
        });

        if (btnLimpar) {
            btnLimpar.style.display = chips.length ? 'inline-flex' : 'none';
        }

        if (pillResumo) {
            const ppgsFiltrados = estado.ppgs.filter(d => docPassaFiltros(d)).length;
            const discFiltradas = estado.disciplinas.filter(d => docPassaFiltros(d)).length;
            const cursosFiltrados = estado.cursos.filter(d => docPassaFiltros(d)).length;
            pillResumo.textContent = ppgsFiltrados + ' PPGs · ' + discFiltradas + ' disciplinas · ' + cursosFiltrados + ' cursos';
        }
    }

    /* ---------- 1ª Linha Esquerda: Gráfico de Barras — Oferta em L.E. por IES ---------- */

    function renderOfertaPorIes() {
        const host = document.getElementById('ioc-chart-oferta-ies');
        const hostLegenda = document.getElementById('ioc-legenda-ies');
        if (!host) return;

        const iesVisiveis = estado.filtros.ies ? [estado.filtros.ies] : IES_ORDEM;
        const temFiltroCatalogo = !!(estado.filtros.ppg || estado.filtros.idioma);

        // Calcula métricas para cada IES
        const linhasIes = IES_ORDEM.map(sigla => {
            const base = obterBaselineIes(sigla);
            const discCat = estado.disciplinas.filter(d => d.ies === sigla && docPassaFiltros(d, { ignorarIes: true }));
            const alunosCat = discCat.reduce((acc, d) => acc + (Number(d.discentes_matriculados) || 0), 0);
            return {
                sigla,
                cor: IES_CORES[sigla] || '#1B6B3A',
                mediaDisc: base.media_disciplinas_4anos,
                mediaAlunos: base.media_discentes_4anos,
                qtdCatalogo: discCat.length,
                alunosCatalogo: alunosCat,
            };
        });

        const somaMediaDisc = linhasIes
            .filter(r => iesVisiveis.includes(r.sigla))
            .reduce((a, r) => a + r.mediaDisc, 0);
        const somaMediaAlunos = linhasIes
            .filter(r => iesVisiveis.includes(r.sigla))
            .reduce((a, r) => a + r.mediaAlunos, 0);
        const discFiltradas = estado.disciplinas.filter(d => docPassaFiltros(d));
        const somaAlunosCat = discFiltradas.reduce((a, d) => a + (Number(d.discentes_matriculados) || 0), 0);

        // Ordena do maior para o menor conforme a métrica ativa
        const metrica = temFiltroCatalogo && estado.metricaOferta === 'media_disc'
            ? estado.metricaOferta
            : estado.metricaOferta;

        const linhasOrdenadas = linhasIes.slice().sort((a, b) => {
            if (metrica === 'media_disc_alunos') return b.mediaAlunos - a.mediaAlunos;
            if (metrica === 'ofertas_catalogo') return b.qtdCatalogo - a.qtdCatalogo || b.alunosCatalogo - a.alunosCatalogo;
            return b.mediaDisc - a.mediaDisc;
        });

        const maxVal = Math.max(
            1,
            ...linhasOrdenadas.map(r => {
                if (metrica === 'media_disc_alunos') return r.mediaAlunos;
                if (metrica === 'ofertas_catalogo') return r.qtdCatalogo;
                return r.mediaDisc;
            })
        );

        const barrasHtml = linhasOrdenadas.map(r => {
            let valPrincipal = r.mediaDisc;
            let txtPrincipal = fmtDec(r.mediaDisc, 1) + ' disc./ano';
            let txtSecundario = fmtDec(r.mediaAlunos, 1) + ' discentes/ano';

            if (metrica === 'media_disc_alunos') {
                valPrincipal = r.mediaAlunos;
                txtPrincipal = fmtDec(r.mediaAlunos, 1) + ' alunos/ano';
                txtSecundario = 'Média: ' + fmtDec(r.mediaDisc, 1) + ' disc./ano';
            } else if (metrica === 'ofertas_catalogo') {
                valPrincipal = r.qtdCatalogo;
                txtPrincipal = r.qtdCatalogo + (r.qtdCatalogo === 1 ? ' disciplina' : ' disciplinas');
                txtSecundario = r.alunosCatalogo + ' discentes matric.';
            }

            const pct = Math.max(valPrincipal > 0 ? 6 : 2, Math.round((valPrincipal / maxVal) * 100));
            const isAtiva = estado.filtros.ies === r.sigla;
            const opacidade = estado.filtros.ies && !isAtiva ? '0.42' : '1';

            return '<div class="ioc-bar-row' + (isAtiva ? ' is-active' : '') + '" data-ies-bar="' + esc(r.sigla) + '" style="opacity:' + opacidade + ';" title="Clique para filtrar por ' + esc(r.sigla) + '">'
                + '<div class="ioc-bar-ies">'
                  + '<span class="ioc-bar-dot" style="background:' + r.cor + ';"></span>'
                  + '<span>' + esc(r.sigla) + '</span>'
                + '</div>'
                + '<div class="ioc-bar-track">'
                  + '<div class="ioc-bar-fill" style="width:' + pct + '%;background:' + r.cor + ';"></div>'
                + '</div>'
                + '<div class="ioc-bar-metrics">'
                  + '<strong>' + txtPrincipal + '</strong>'
                  + '<span>' + txtSecundario + '</span>'
                + '</div>'
                + '</div>';
        }).join('');

        host.innerHTML = '<div class="ioc-bars-list">' + barrasHtml + '</div>';

        host.querySelectorAll('[data-ies-bar]').forEach(row => {
            row.addEventListener('click', () => {
                const sigla = row.getAttribute('data-ies-bar');
                estado.filtros.ies = estado.filtros.ies === sigla ? '' : sigla;
                popularFiltrosSelects();
                atualizarTudo();
            });
        });

        if (hostLegenda) {
            hostLegenda.innerHTML = IES_ORDEM.map(sigla => {
                const cor = IES_CORES[sigla] || '#1B6B3A';
                const ativo = estado.filtros.ies === sigla;
                const base = obterBaselineIes(sigla);
                return '<button type="button" class="cv-ies-pill' + (ativo ? ' active' : '') + '" data-ies-pill="' + esc(sigla) + '"'
                    + ' style="--ies-color:' + cor + ';" title="Filtrar por ' + esc(sigla) + '">'
                    + '<span class="cv-ies-dot" style="background:' + cor + ';"></span>'
                    + '<span>' + esc(sigla) + '</span>'
                    + '<span class="cv-ies-cnt">' + fmtDec(base.media_disciplinas_4anos, 1) + '</span>'
                    + '</button>';
            }).join('');

            hostLegenda.querySelectorAll('[data-ies-pill]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const sigla = btn.getAttribute('data-ies-pill');
                    estado.filtros.ies = estado.filtros.ies === sigla ? '' : sigla;
                    popularFiltrosSelects();
                    atualizarTudo();
                });
            });
        }
    }

    /* ---------- 1ª Linha Direita: Gráfico de Rosca — Distribuição de Idiomas ---------- */

    function renderDistribuicaoIdiomas() {
        const host = document.getElementById('ioc-chart-idiomas');
        const badge = document.getElementById('ioc-badge-idiomas');
        if (!host) return;

        // Filtra apenas por IES e PPG para mostrar a distribuição de idiomas do recorte;
        // destaca a fatia se houver filtro de idioma ativo.
        const discRecorte = estado.disciplinas.filter(d => docPassaFiltros(d, { ignorarIdioma: true }));
        const cursosRecorte = estado.cursos.filter(d => docPassaFiltros(d, { ignorarIdioma: true }));
        const ppgsRecorte = estado.ppgs.filter(d => docPassaFiltros(d, { ignorarIdioma: true }));

        const mapa = new Map();
        function acumular(idioma, tipo, discentes) {
            if (!idioma) return;
            if (!mapa.has(idioma)) {
                mapa.set(idioma, {
                    idioma,
                    cor: IDIOMA_CORES[idioma] || '#64748B',
                    disciplinas: 0,
                    cursos: 0,
                    ppgs: 0,
                    discentes: 0,
                });
            }
            const item = mapa.get(idioma);
            if (tipo === 'disciplina') item.disciplinas += 1;
            if (tipo === 'curso') item.cursos += 1;
            if (tipo === 'ppg') item.ppgs += 1;
            item.discentes += (Number(discentes) || 0);
        }

        discRecorte.forEach(d => {
            extrairIdiomasDoc(d).forEach(id => acumular(id, 'disciplina', d.discentes_matriculados));
        });
        cursosRecorte.forEach(c => {
            extrairIdiomasDoc(c).forEach(id => acumular(id, 'curso', c.discentes_matriculados || c.inscritos));
        });
        ppgsRecorte.forEach(p => {
            extrairIdiomasDoc(p).forEach(id => acumular(id, 'ppg', 0));
        });

        const itens = Array.from(mapa.values())
            .map(it => {
                // Peso principal: ofertas formativas (disciplinas + cursos); se zero, usa páginas de PPGs
                const ofertasEnsino = it.disciplinas + it.cursos;
                return Object.assign(it, {
                    ofertasEnsino,
                    pesoGrafico: ofertasEnsino > 0 ? ofertasEnsino : it.ppgs,
                });
            })
            .filter(it => it.pesoGrafico > 0)
            .sort((a, b) => b.pesoGrafico - a.pesoGrafico || b.discentes - a.discentes);

        const somaOfertasEnsino = itens.reduce((acc, it) => acc + it.ofertasEnsino, 0);
        const usandoPpgsFallback = somaOfertasEnsino === 0;
        const somaTotal = itens.reduce((acc, it) => acc + (usandoPpgsFallback ? it.ppgs : it.ofertasEnsino), 0);

        if (badge) {
            badge.textContent = itens.length + (itens.length === 1 ? ' idioma ofertado' : ' idiomas ofertados');
        }

        if (!itens.length || somaTotal === 0) {
            host.innerHTML = '<div class="ci-vazio">Nenhuma oferta encontrada para os filtros selecionados.</div>';
            return;
        }

        // Constrói fatias do SVG Donut (r=68, circunferência = 2 * PI * 68 ≈ 427.2566)
        const raio = 68;
        const circ = 2 * Math.PI * raio;
        let offsetAcumulado = 0;

        const fatiasSvg = itens.map(it => {
            const val = usandoPpgsFallback ? it.ppgs : it.ofertasEnsino;
            const fracao = val / somaTotal;
            const comp = fracao * circ;
            const dashArray = `${Math.max(0, comp - 2)} ${circ}`;
            const dashOffset = -offsetAcumulado;
            offsetAcumulado += comp;

            const isAtivo = estado.filtros.idioma === it.idioma;
            const opacidade = estado.filtros.idioma && !isAtivo ? '0.35' : '1';

            return `<circle class="ioc-donut-slice" cx="100" cy="100" r="${raio}" fill="none"`
                + ` stroke="${it.cor}" stroke-width="${isAtivo ? 28 : 24}"`
                + ` stroke-dasharray="${dashArray}" stroke-dashoffset="${dashOffset}"`
                + ` style="opacity:${opacidade};" data-idioma-slice="${esc(it.idioma)}">`
                + `<title>${esc(it.idioma)}: ${val} ofertas (${Math.round(fracao * 100)}%)</title>`
                + `</circle>`;
        }).join('');

        const itemDestaque = estado.filtros.idioma
            ? (itens.find(i => i.idioma === estado.filtros.idioma) || itens[0])
            : null;

        const centroValor = itemDestaque
            ? Math.round(((usandoPpgsFallback ? itemDestaque.ppgs : itemDestaque.ofertasEnsino) / somaTotal) * 100) + '%'
            : somaTotal;
        const centroLabel = itemDestaque
            ? itemDestaque.idioma
            : (usandoPpgsFallback ? 'Páginas PPG' : 'Ofertas Ensino');

        const legendaHtml = itens.map(it => {
            const val = usandoPpgsFallback ? it.ppgs : it.ofertasEnsino;
            const pct = Math.round((val / somaTotal) * 100);
            const isAtivo = estado.filtros.idioma === it.idioma;

            return '<div class="ioc-idioma-item' + (isAtivo ? ' is-active' : '') + '" data-idioma-item="' + esc(it.idioma) + '" title="Clique para filtrar pelo idioma ' + esc(it.idioma) + '">'
                + '<div class="ioc-idioma-left">'
                  + '<span class="ioc-idioma-swatch" style="background:' + it.cor + ';"></span>'
                  + '<div>'
                    + '<div class="ioc-idioma-name">' + esc(it.idioma) + '</div>'
                    + '<div class="ioc-idioma-det">'
                      + it.disciplinas + ' disc. · ' + it.cursos + ' cursos · ' + it.ppgs + ' PPGs'
                    + '</div>'
                  + '</div>'
                + '</div>'
                + '<div class="ioc-idioma-right">'
                  + '<span class="ioc-idioma-pct">' + pct + '%</span>'
                  + '<span class="ioc-idioma-cnt">' + fmtInt(it.discentes) + ' discentes</span>'
                + '</div>'
                + '</div>';
        }).join('');

        host.innerHTML = ''
            + '<div class="ioc-donut-layout">'
              + '<div class="ioc-donut-svg-wrap">'
                + '<svg viewBox="0 0 200 200" role="img" aria-label="Gráfico de rosca de distribuição de idiomas">'
                  + '<circle cx="100" cy="100" r="' + raio + '" fill="none" stroke="var(--color-border-light,#e2e8f0)" stroke-width="24"></circle>'
                  + '<g transform="rotate(-90 100 100)">' + fatiasSvg + '</g>'
                  + '<text x="100" y="96" text-anchor="middle" style="font-size:24px;font-weight:800;fill:var(--color-text,#0f172a);">' + esc(String(centroValor)) + '</text>'
                  + '<text x="100" y="116" text-anchor="middle" style="font-size:10.5px;font-weight:600;fill:var(--color-text-muted,#64748b);">' + esc(centroLabel.slice(0, 18)) + '</text>'
                + '</svg>'
              + '</div>'
              + '<div class="ioc-idioma-list">' + legendaHtml + '</div>'
            + '</div>';

        host.querySelectorAll('[data-idioma-slice], [data-idioma-item]').forEach(el => {
            el.addEventListener('click', () => {
                const id = el.getAttribute('data-idioma-slice') || el.getAttribute('data-idioma-item');
                estado.filtros.idioma = estado.filtros.idioma === id ? '' : id;
                popularFiltrosSelects();
                atualizarTudo();
            });
        });
    }

    /* ---------- 2ª Linha Esquerda: Painel de Capacitação Linguística e Diversificação ---------- */

    function renderPainelCapacitacao() {
        const host = document.getElementById('ioc-chart-capacitacao');
        const badge = document.getElementById('ioc-badge-capacitacao');
        if (!host) return;

        const cursosFiltrados = estado.cursos.filter(d => docPassaFiltros(d));
        const discFiltradas = estado.disciplinas.filter(d => docPassaFiltros(d));

        // Totalizadores das iniciativas de capacitação e diversificação
        const totalIniciativas = cursosFiltrados.length;
        const discentesCursos = cursosFiltrados.reduce((a, c) => a + (Number(c.discentes_matriculados || c.inscritos) || 0), 0);
        const docentesCursos = cursosFiltrados.reduce((a, c) => a + (Number(c.docentes_envolvidos) || 0), 0);
        const tecnicosCursos = cursosFiltrados.reduce((a, c) => a + (Number(c.tecnicos_envolvidos) || 0), 0);

        const discentesDisc = discFiltradas.reduce((a, d) => a + (Number(d.discentes_matriculados) || 0), 0);
        const docentesDisc = discFiltradas.reduce((a, d) => a + (Number(d.docentes_envolvidos) || 0), 0);

        if (badge) {
            badge.textContent = totalIniciativas + (totalIniciativas === 1 ? ' iniciativa ativa' : ' iniciativas ativas');
        }

        // Contagem por eixo/modalidade de capacitação
        const porTipo = {};
        cursosFiltrados.forEach(c => {
            const t = c.tipo || 'idioma_estrangeiro';
            porTipo[t] = (porTipo[t] || 0) + 1;
        });

        const chipsTiposHtml = Object.keys(TIPO_CURSO_LABEL).map(tipoKey => {
            const qtd = porTipo[tipoKey] || 0;
            if (!qtd) return '';
            return '<span class="ioc-cap-tipo-chip">'
                + '<strong>' + qtd + '</strong> ' + esc(TIPO_CURSO_LABEL[tipoKey])
                + '</span>';
        }).join('');

        const listaHtml = cursosFiltrados.length
            ? cursosFiltrados.map(c => {
                const corIes = IES_CORES[c.ies] || '#1B6B3A';
                const discentes = Number(c.discentes_matriculados || c.inscritos) || 0;
                const docentes = Number(c.docentes_envolvidos) || 0;
                const tecnicos = Number(c.tecnicos_envolvidos) || 0;
                const idiomaNorm = normalizarIdioma(c.idioma);
                const badgeCls = classeBadgeIdioma(idiomaNorm);

                return '<div class="ioc-cap-row">'
                    + '<div class="ioc-cap-row-main">'
                      + '<div class="ioc-cap-row-title">' + esc(c.nome) + '</div>'
                      + '<div class="ioc-cap-row-meta">'
                        + '<span style="font-weight:700;color:' + corIes + ';">' + esc(c.ies) + '</span>'
                        + (c.ppg ? '<span>· PPG: ' + esc(c.ppg) + '</span>' : '')
                        + (idiomaNorm ? '<span class="ci-idioma-badge ' + badgeCls + '">' + esc(idiomaNorm) + '</span>' : '')
                        + '<span class="ci-cap-tipo-badge ci-cap-tipo-' + esc(c.tipo || 'idioma_estrangeiro') + '">'
                          + esc(TIPO_CURSO_LABEL[c.tipo] || c.tipo || 'Capacitação')
                        + '</span>'
                      + '</div>'
                    + '</div>'
                    + '<div class="ioc-cap-row-stats">'
                      + '<div class="ioc-cap-stat-pill" title="Pós-graduandos envolvidos">'
                        + '<strong>' + fmtInt(discentes) + '</strong>'
                        + '<span>Discentes</span>'
                      + '</div>'
                      + '<div class="ioc-cap-stat-pill" title="Docentes envolvidos">'
                        + '<strong>' + fmtInt(docentes) + '</strong>'
                        + '<span>Docentes</span>'
                      + '</div>'
                      + (tecnicos > 0
                          ? '<div class="ioc-cap-stat-pill" title="Técnicos administrativos envolvidos">'
                              + '<strong>' + fmtInt(tecnicos) + '</strong>'
                              + '<span>Técnicos</span>'
                            + '</div>'
                          : '')
                    + '</div>'
                    + '</div>';
            }).join('')
            : '<div class="ci-vazio">Nenhuma iniciativa de capacitação para os filtros aplicados.</div>';

        host.innerHTML = ''
            + '<div class="ioc-cap-kpis">'
              + '<div class="ioc-cap-kpi-box">'
                + '<div class="lbl">Iniciativas Ativas</div>'
                + '<div class="val">' + fmtInt(totalIniciativas) + '</div>'
                + '<div class="sub">Cursos, PLE, IsF e COIL</div>'
              + '</div>'
              + '<div class="ioc-cap-kpi-box">'
                + '<div class="lbl">Discentes Envolvidos</div>'
                + '<div class="val">' + fmtInt(discentesCursos) + '</div>'
                + '<div class="sub">+' + fmtInt(discentesDisc) + ' em disciplinas L.E.</div>'
              + '</div>'
              + '<div class="ioc-cap-kpi-box">'
                + '<div class="lbl">Docentes Envolvidos</div>'
                + '<div class="val">' + fmtInt(docentesCursos) + '</div>'
                + '<div class="sub">+' + fmtInt(docentesDisc) + ' ministrando em L.E.</div>'
              + '</div>'
              + '<div class="ioc-cap-kpi-box">'
                + '<div class="lbl">Técnicos (SRI/IsF)</div>'
                + '<div class="val">' + fmtInt(tecnicosCursos) + '</div>'
                + '<div class="sub">Suporte administrativo e RI</div>'
              + '</div>'
            + '</div>'
            + (chipsTiposHtml ? '<div class="ioc-cap-tipos-bar">' + chipsTiposHtml + '</div>' : '')
            + '<div class="ioc-cap-feed">' + listaHtml + '</div>';
    }

    /* ---------- 2ª Linha Direita: Card de Cobertura das Páginas dos PPGs ---------- */

    function renderCoberturaPpgs() {
        const host = document.getElementById('ioc-chart-cobertura-ppgs');
        const badge = document.getElementById('ioc-badge-cobertura-ppgs');
        if (!host) return;

        // Universo de referência (filtrado por IES e PPG, mas sem idioma para calcular a cobertura percentual)
        const universoPpgs = estado.ppgs.filter(d => docPassaFiltros(d, { ignorarIdioma: true }));
        const ppgsVerificados = estado.ppgs.filter(d => {
            if (!docPassaFiltros(d)) return false;
            const idiomas = extrairIdiomasDoc(d);
            return Boolean(d.link) && idiomas.length > 0;
        });

        const totalUniverso = universoPpgs.length || 1;
        const qtdVerificados = ppgsVerificados.length;
        const pct = Math.round((qtdVerificados / totalUniverso) * 100);

        if (badge) {
            badge.textContent = qtdVerificados + ' de ' + universoPpgs.length + ' PPGs (' + pct + '%)';
        }

        // Cobertura por idioma dentro do universo
        const contIdiomaPpg = { 'Inglês': 0, 'Espanhol': 0, 'Francês': 0 };
        universoPpgs.forEach(p => {
            extrairIdiomasDoc(p).forEach(id => {
                contIdiomaPpg[id] = (contIdiomaPpg[id] || 0) + 1;
            });
        });

        const pillsIdiomasHtml = Object.entries(contIdiomaPpg)
            .filter(([, qtd]) => qtd > 0)
            .map(([id, qtd]) => {
                const cls = classeBadgeIdioma(id);
                const pctId = Math.round((qtd / totalUniverso) * 100);
                return '<span class="ci-idioma-badge ' + cls + '" style="font-size:11px;padding:3px 10px;">'
                    + esc(id) + ': <strong>' + qtd + ' PPGs</strong> (' + pctId + '%)'
                    + '</span>';
            }).join('');

        // Anel SVG de progresso
        const r = 34;
        const circ = 2 * Math.PI * r;
        const dash = (pct / 100) * circ;

        // Cobertura detalhada pelas 6 IES
        const cardsIesHtml = IES_ORDEM.map(sigla => {
            const todosIes = estado.ppgs.filter(p => p.ies === sigla);
            const filtradosIes = ppgsVerificados.filter(p => p.ies === sigla);
            const totIes = todosIes.length || 1;
            const qtdIes = estado.filtros.ies && estado.filtros.ies !== sigla
                ? todosIes.filter(p => !estado.filtros.idioma || extrairIdiomasDoc(p).includes(estado.filtros.idioma)).length
                : filtradosIes.length;
            const pctIes = Math.round((qtdIes / totIes) * 100);
            const cor = IES_CORES[sigla] || '#1B6B3A';
            const ativo = estado.filtros.ies === sigla;

            return '<div class="ioc-cob-ies-card' + (ativo ? ' is-active' : '') + '" data-cob-ies="' + esc(sigla) + '" title="Clique para filtrar os PPGs da ' + esc(sigla) + '">'
                + '<div class="ioc-cob-ies-top">'
                  + '<strong><span class="ioc-bar-dot" style="background:' + cor + ';"></span>' + esc(sigla) + '</strong>'
                  + '<span>' + qtdIes + '/' + todosIes.length + ' PPGs (' + pctIes + '%)</span>'
                + '</div>'
                + '<div class="ioc-cob-bar-bg">'
                  + '<div class="ioc-cob-bar-fill" style="width:' + pctIes + '%;background:' + cor + ';"></div>'
                + '</div>'
                + '</div>';
        }).join('');

        host.innerHTML = ''
            + '<div class="ioc-cob-hero">'
              + '<div class="ioc-cob-ring-wrap">'
                + '<svg viewBox="0 0 84 84" aria-hidden="true">'
                  + '<circle cx="42" cy="42" r="' + r + '" fill="none" stroke="var(--color-border-light,#e2e8f0)" stroke-width="8"></circle>'
                  + '<circle cx="42" cy="42" r="' + r + '" fill="none" stroke="var(--color-primary,#1B6B3A)" stroke-width="8"'
                    + ' stroke-linecap="round" stroke-dasharray="' + dash + ' ' + circ + '" transform="rotate(-90 42 42)"></circle>'
                  + '<text x="42" y="46" text-anchor="middle" style="font-size:15px;font-weight:800;fill:var(--color-text,#0f172a);">' + pct + '%</text>'
                + '</svg>'
              + '</div>'
              + '<div class="ioc-cob-hero-info">'
                + '<h3 class="ioc-cob-hero-title">' + qtdVerificados + ' de ' + universoPpgs.length + ' PPGs com páginas verificadas em L.E.</h3>'
                + '<p class="ioc-cob-hero-desc">'
                  + 'Meta do Edital CAPES-Global.edu atingida com transparência ativa, links institucionais e verificação registrada.'
                + '</p>'
                + '<div class="ioc-cob-lang-pills">' + pillsIdiomasHtml + '</div>'
              + '</div>'
            + '</div>'
            + '<div class="ioc-cob-ies-grid">' + cardsIesHtml + '</div>';

        host.querySelectorAll('[data-cob-ies]').forEach(card => {
            card.addEventListener('click', () => {
                const sigla = card.getAttribute('data-cob-ies');
                estado.filtros.ies = estado.filtros.ies === sigla ? '' : sigla;
                popularFiltrosSelects();
                atualizarTudo();
            });
        });
    }

    /* ---------- Seção Inferior: Tabela Unificada com 3 Abas ---------- */

    function aplicarAbaAtivaDom() {
        const idx = estado.abaAtiva;
        const botoes = document.querySelectorAll('#ioc-tabs-nav .ioc-tab-btn');
        botoes.forEach(btn => {
            const tabIdx = Number(btn.getAttribute('data-tab'));
            const ativo = tabIdx === idx;
            btn.classList.toggle('active', ativo);
            btn.setAttribute('aria-selected', ativo ? 'true' : 'false');
        });

        const blocos = document.querySelectorAll('#dm-blocos .dm-bloco');
        blocos.forEach((bloco, i) => {
            bloco.classList.toggle('ioc-bloco-ativo', i === idx);
        });
    }

    function renderTabelasUnificadas() {
        const ppgsFiltrados = estado.ppgs.filter(d => docPassaFiltros(d));
        const discFiltradas = estado.disciplinas.filter(d => docPassaFiltros(d));
        const cursosFiltrados = estado.cursos.filter(d => docPassaFiltros(d));

        const c0 = document.getElementById('ioc-tab-count-0');
        const c1 = document.getElementById('ioc-tab-count-1');
        const c2 = document.getElementById('ioc-tab-count-2');
        if (c0) c0.textContent = String(ppgsFiltrados.length);
        if (c1) c1.textContent = String(discFiltradas.length);
        if (c2) c2.textContent = String(cursosFiltrados.length);

        if (typeof estado.atualizarBlocos === 'function') {
            estado.atualizarBlocos([
                { docs: ppgsFiltrados, totalOriginal: estado.ppgs.length },
                { docs: discFiltradas, totalOriginal: estado.disciplinas.length },
                { docs: cursosFiltrados, totalOriginal: estado.cursos.length },
            ]);
        }

        aplicarAbaAtivaDom();
    }

    /* ---------- Orquestração ---------- */

    function atualizarTudo() {
        renderChipsFiltros();
        renderOfertaPorIes();
        renderDistribuicaoIdiomas();
        renderPainelCapacitacao();
        renderCoberturaPpgs();
        renderTabelasUnificadas();
    }

    function vincularEventosDom() {
        if (estado.inicializado) return;
        estado.inicializado = true;

        const selIes = document.getElementById('ioc-filtro-ies');
        const selPpg = document.getElementById('ioc-filtro-ppg');
        const selIdioma = document.getElementById('ioc-filtro-idioma');
        const btnLimpar = document.getElementById('ioc-btn-limpar');

        if (selIes) {
            selIes.addEventListener('change', () => {
                estado.filtros.ies = selIes.value || '';
                popularFiltrosSelects();
                atualizarTudo();
            });
        }
        if (selPpg) {
            selPpg.addEventListener('change', () => {
                estado.filtros.ppg = selPpg.value || '';
                atualizarTudo();
            });
        }
        if (selIdioma) {
            selIdioma.addEventListener('change', () => {
                estado.filtros.idioma = selIdioma.value || '';
                atualizarTudo();
            });
        }
        if (btnLimpar) {
            btnLimpar.addEventListener('click', () => {
                estado.filtros.ies = '';
                estado.filtros.ppg = '';
                estado.filtros.idioma = '';
                popularFiltrosSelects();
                atualizarTudo();
            });
        }

        // Alternador de métrica do gráfico de barras (Linha 1 Esquerda)
        const switchBtns = document.querySelectorAll('#ioc-oferta-metrica-toggle .ioc-switch-btn');
        switchBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                switchBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                estado.metricaOferta = btn.getAttribute('data-metrica') || 'media_disc';
                renderOfertaPorIes();
            });
        });

        // Abas da Tabela Unificada (Seção Inferior)
        const tabBtns = document.querySelectorAll('#ioc-tabs-nav .ioc-tab-btn');
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                estado.abaAtiva = Number(btn.getAttribute('data-tab')) || 0;
                aplicarAbaAtivaDom();
            });
        });
    }

    window.CGT_ATUALIZAR_CURRICULO = function (dados, opcoes) {
        const d = dados || {};
        estado.ppgs = Array.isArray(d.comunicacao_ppgs) ? d.comunicacao_ppgs : [];
        estado.todosCurriculo = Array.isArray(d.curriculo_internacional) ? d.curriculo_internacional : [];
        estado.diagnostico = Array.isArray(d.diagnostico) ? d.diagnostico : [];
        estado.atualizarBlocos = opcoes && typeof opcoes.atualizarBlocos === 'function'
            ? opcoes.atualizarBlocos
            : null;

        const tipoReg = typeof window.CGT_TIPO_REGISTRO === 'function'
            ? window.CGT_TIPO_REGISTRO
            : (x => String((x && x.registro) || '').toLowerCase());

        estado.disciplinas = estado.todosCurriculo.filter(x => tipoReg(x) === 'disciplina');
        estado.cursos = estado.todosCurriculo.filter(x => tipoReg(x) === 'curso');

        vincularEventosDom();
        popularFiltrosSelects();
        atualizarTudo();
    };
})();
