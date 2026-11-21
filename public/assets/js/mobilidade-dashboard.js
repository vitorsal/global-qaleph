
(() => {
    'use strict';

    const IES_ORDEM = [];

    function sincronizarIesDaRede(diagnostico) {
        IES_ORDEM.length = 0;
        (diagnostico || []).forEach(item => {
            const dd = (item && item.dados) || item || {};
            const sigla = String(dd.sigla || (item && item.id) || dd.ies || '').trim();
            if (sigla && !IES_ORDEM.includes(sigla)) IES_ORDEM.push(sigla);
        });
    }

    function canonicaIES(v) {
        const t = String(v || '').trim();
        const k = t.toUpperCase();
        return IES_ORDEM.find(x => x.toUpperCase() === k) || t;
    }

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
        metricaFluxo: 'bolsas',
        abaGeo: 'cont',
        abaAtiva: -1,
        inicializado: false,
        filtroAberto: false,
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

    function normalizarMobilidade(d) {
        const cRaw = String(d.continente || '').trim().toUpperCase();
        const contInfo = CONTINENTES_MAP[cRaw] || { label: d.continente || 'Outro', cor: '#64748b' };
        const qtd_bolsas = Number(d.qtd_bolsas || 0);
        // A linha de base registra a agência por linha (`agencia_fomento` = CAPES / NAO_CAPES);
        // as quantidades separadas só existem quando vierem explícitas.
        const agencia = String(d.agencia_fomento || '').trim().toUpperCase();
        const qtd_bolsas_capes = d.qtd_bolsas_capes != null
            ? Number(d.qtd_bolsas_capes || 0)
            : (agencia === 'CAPES' ? qtd_bolsas : 0);
        const qtd_bolsas_nao_capes = d.qtd_bolsas_nao_capes != null
            ? Number(d.qtd_bolsas_nao_capes || 0)
            : qtd_bolsas - qtd_bolsas_capes;

        return Object.assign({}, d, {
            instituicao_id: canonicaIES(d.instituicao_id || d.ies || ''),
            continente_cod: cRaw,
            continente_label: contInfo.label,
            tipo_fluxo: d.tipo_fluxo === 'IN' ? 'IN' : 'OUT',
            modalidade: d.modalidade || 'Outra',
            modalidade_grupo: grupoModalidade(d.modalidade, d.tipo_fluxo === 'IN' ? 'IN' : 'OUT'),
            pais: String(d.pais || '').trim(),
            is_brics: d.is_brics === true,
            formato: String(d.formato || '').trim().toLowerCase(),
            ano_informado: Boolean(d.ano_referencia),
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
            tipo_fluxo: ed.tipo_fluxo || 'OUT',
            publico_alvo: ed.publico_alvo || ed.modalidades || 'Doutorado Sanduíche',
            status_label: statusMap[ed.status] || ed.status || 'Ativo',
        });
    }

    function normalizarAfastamento(af) {
        const dias = Number(af.dias_autorizados || 0);
        return Object.assign({}, af, {
            modalidade: af.modalidade || af.motivo || 'Doutorado Sanduíche',
            dias_autorizados: dias,
        });
    }

    function obterDadosFiltrados() {
        const todasMob = (estado.diagnostico_mobilidade || []).map(normalizarMobilidade);
        const todosEditais = (estado.editais_internos || []).map(normalizarEdital);
        const todosAfastamentos = (estado.afastamentos || []).map(normalizarAfastamento);

        const mobFiltradas = todasMob.filter(m => {
            if (estado.filtroIES && m.instituicao_id !== estado.filtroIES) return false;
            if (estado.filtroFluxo && m.tipo_fluxo !== estado.filtroFluxo) return false;
            if (estado.filtroContinente && m.continente_cod !== estado.filtroContinente) return false;
            if (estado.filtroModalidade && m.modalidade_grupo !== estado.filtroModalidade) return false;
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

    function popularSelects() {
        const selIES = document.getElementById('mob-filtro-ies');
        if (selIES) {
            selIES.innerHTML = '<option value="">Todas as IES (' + IES_ORDEM.length + ')</option>'
                + IES_ORDEM.map(sg => '<option value="' + esc(sg) + '">' + esc(sg) + '</option>').join('');
            if (estado.filtroIES && !IES_ORDEM.includes(estado.filtroIES)) estado.filtroIES = '';
            selIES.value = estado.filtroIES;
        }
        const selFl = document.getElementById('mob-filtro-fluxo');
        if (selFl) selFl.value = estado.filtroFluxo;
        const selCont = document.getElementById('mob-filtro-continente');
        if (selCont) selCont.value = estado.filtroContinente;
        const selMod = document.getElementById('mob-filtro-modalidade');
        if (selMod) {
            const todas = (estado.diagnostico_mobilidade || []).map(normalizarMobilidade);
            const grupos = (fl) => Array.from(new Set(todas.filter(d => d.tipo_fluxo === fl).map(d => d.modalidade_grupo)))
                .sort((a, b) => a.localeCompare(b, 'pt-BR'));
            const opt = (g) => '<option value="' + esc(g) + '">' + esc(g) + '</option>';
            selMod.innerHTML = '<option value="">Todas as Modalidades</option>'
                + '<optgroup label="Saída (OUT)">' + grupos('OUT').map(opt).join('') + '</optgroup>'
                + '<optgroup label="Entrada (IN)">' + grupos('IN').map(opt).join('') + '</optgroup>';
            selMod.value = estado.filtroModalidade;
        }
    }

    function ativarAba(idx, forcarAbertura = false) {
        const numIdx = typeof idx === 'number' ? idx : -1;
        estado.abaAtiva = numIdx;
        const nav = document.getElementById('mob-tabs-nav');
        if (nav) {
            nav.querySelectorAll('.ioc-tab-btn').forEach(btn => {
                const tabIdx = Number(btn.getAttribute('data-tab'));
                const ativo = (numIdx >= 0 && tabIdx === numIdx);
                btn.classList.toggle('active', ativo);
                btn.setAttribute('aria-selected', ativo ? 'true' : 'false');
            });
        }
        const titWrap = document.getElementById('mob-tabs-tit-wrap');
        if (titWrap) {
            titWrap.setAttribute('aria-expanded', numIdx >= 0 ? 'true' : 'false');
        }
        const secaoTabelas = document.getElementById('mob-secao-tabelas');
        if (secaoTabelas) {
            secaoTabelas.classList.toggle('mob-tabelas-recolhidas', numIdx < 0);
        }
        const hostBlocos = document.getElementById('dm-blocos');
        if (hostBlocos) {
            hostBlocos.classList.toggle('mob-blocos-recolhidos', numIdx < 0);
            hostBlocos.querySelectorAll('.dm-bloco').forEach((sec, i) => {
                const ativo = (numIdx >= 0 && i === numIdx);
                sec.classList.toggle('ioc-bloco-ativo', ativo);
                if (ativo && forcarAbertura) {
                    sec.classList.remove('tb-bloco-colapsado');
                    const tit = sec.querySelector('[data-tb-colapsar]');
                    if (tit) {
                        tit.setAttribute('aria-expanded', 'true');
                        tit.setAttribute('title', 'Clique para recolher a tabela');
                    }
                }
            });
        }
    }

    function contarFiltrosAtivos() {
        return [estado.filtroIES, estado.filtroFluxo, estado.filtroContinente, estado.filtroModalidade]
            .filter(Boolean).length;
    }

    function atualizarBotaoFiltros() {
        const btn = document.getElementById('mob-filtros-toggle');
        const painel = document.getElementById('mob-filtros-bar');
        const count = contarFiltrosAtivos();
        if (btn) {
            const badge = btn.querySelector('.cg-filtros-badge');
            if (badge) {
                if (count > 0) {
                    badge.textContent = count;
                    badge.removeAttribute('hidden');
                    badge.setAttribute('aria-label', count + (count === 1 ? ' filtro ativo' : ' filtros ativos'));
                } else {
                    badge.textContent = '';
                    badge.setAttribute('hidden', '');
                }
            }
            btn.classList.toggle('cg-toggle-ativo', count > 0);
            btn.setAttribute('aria-expanded', estado.filtroAberto ? 'true' : 'false');
        }
        if (painel) {
            painel.classList.toggle('cg-filtros-aberta', estado.filtroAberto);
            painel.setAttribute('aria-hidden', estado.filtroAberto ? 'false' : 'true');
        }
    }

    function injetarBotaoToggle() {
        if (document.getElementById('mob-filtros-toggle')) return;
        const topbarAcoes = document.querySelector('.cgt-topbar-acoes');
        if (!topbarAcoes) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'mob-filtros-toggle';
        btn.className = 'cg-filtros-toggle-btn';
        btn.setAttribute('aria-controls', 'mob-filtros-bar');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('title', 'Mostrar ou ocultar filtros');
        btn.innerHTML =
            '<svg class="cg-filtros-toggle-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor"'
            + ' stroke-width="1.75" stroke-linecap="round" aria-hidden="true">'
            + '<path d="M2 4h12"/><path d="M5 8h6"/><path d="M7 12h2"/>'
            + '</svg>'
            + '<span>Filtros</span>'
            + '<span class="cg-filtros-badge" hidden role="status" aria-atomic="true"></span>';
        btn.addEventListener('click', () => {
            estado.filtroAberto = !estado.filtroAberto;
            atualizarBotaoFiltros();
        });
        topbarAcoes.prepend(btn);
    }

    function ligarEventosUI() {
        if (estado.inicializado) return;
        estado.inicializado = true;

        injetarBotaoToggle();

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
                    const tabIdx = Number(btn.getAttribute('data-tab') || 0);

                    if (estado.abaAtiva === tabIdx) {
                        ativarAba(-1);
                    } else {
                        ativarAba(tabIdx, true);
                    }
                });
            });
        }

        const titWrap = document.getElementById('mob-tabs-tit-wrap');
        if (titWrap) {
            const toggleAccordion = () => {
                if (estado.abaAtiva >= 0) {
                    ativarAba(-1);
                } else {
                    ativarAba(0, true);
                }
            };
            titWrap.addEventListener('click', toggleAccordion);
            titWrap.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleAccordion();
                }
            });
        }

        const buscaFixo = document.getElementById('mob-tb-busca');
        if (buscaFixo && !buscaFixo._ligado) {
            buscaFixo._ligado = true;
            buscaFixo.addEventListener('input', ev => {
                const termo = ev.target.value;
                const blocos = document.querySelectorAll('#dm-blocos .dm-bloco');
                blocos.forEach(bloco => {
                    const inputInterno = bloco.querySelector('.tb-busca');
                    if (inputInterno) {
                        inputInterno.value = termo;
                        inputInterno.dispatchEvent(new Event('input', { bubbles: true }));
                    }
                });
            });
            buscaFixo.addEventListener('keydown', ev => {
                if (ev.key === 'Escape') {
                    buscaFixo.value = '';
                    buscaFixo.dispatchEvent(new Event('input', { bubbles: true }));
                }
            });
        }

        const menuExport = document.getElementById('mob-export-menu');
        if (menuExport && !menuExport._ligado) {
            menuExport._ligado = true;
            menuExport.querySelectorAll('[data-mob-exp]').forEach(btn => {
                btn.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    menuExport.removeAttribute('open');
                    const formato = btn.getAttribute('data-mob-exp');
                    const tabIdx = (typeof estado.abaAtiva === 'number' && estado.abaAtiva >= 0) ? estado.abaAtiva : 0;
                    const blocos = document.querySelectorAll('#dm-blocos .dm-bloco');
                    const blocoAlvo = blocos[tabIdx] || blocos[0];
                    if (blocoAlvo) {
                        const btnExp = blocoAlvo.querySelector(`[data-exp="${formato}"]`);
                        if (btnExp) {
                            btnExp.click();
                        }
                    }
                });
            });
        }

        const menuCad = document.getElementById('mob-cad-menu');
        if (menuCad && !menuCad._ligado) {
            menuCad._ligado = true;
            menuCad.querySelectorAll('.dm-cad-menu-item').forEach(btn => {
                btn.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    menuCad.removeAttribute('open');
                    const tabIdx = Number(btn.getAttribute('data-cad-tab') || 0);
                    ativarAba(tabIdx, true);
                    setTimeout(() => {
                        if (typeof window.CGT_MOBILIDADE_ABRIR_CADASTRO === 'function') {
                            window.CGT_MOBILIDADE_ABRIR_CADASTRO(tabIdx);
                            return;
                        }
                        const blocoAlvo = document.getElementById('bloco-' + tabIdx);
                        if (blocoAlvo) {
                            const btnCad = blocoAlvo.querySelector('.tb-btn-cadastrar, [data-cadastro]');
                            if (btnCad) {
                                btnCad.click();
                            }
                        }
                    }, 60);
                });
            });
        }

        if (!document._mobMenusLigados) {
            document._mobMenusLigados = true;
            document.addEventListener('click', (e) => {
                const exp = document.getElementById('mob-export-menu');
                if (exp && exp.open && !exp.contains(e.target)) {
                    exp.removeAttribute('open');
                }
                const cad = document.getElementById('mob-cad-menu');
                if (cad && cad.open && !cad.contains(e.target)) {
                    cad.removeAttribute('open');
                }
            });
        }
    }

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
            const escopoIES = estado.filtroIES ? estado.filtroIES : (IES_ORDEM.length + ' IES');
            pillResumo.textContent = escopoIES
                + ' · ' + fmtInt(totalBolsasFiltradas) + ' Bolsas'
                + ' · ' + recorte.editaisFiltrados.length + ' Editais'
                + ' · ' + recorte.afastamentosFiltrados.length + ' Afastamentos';
        }
    }

    function renderGraficoFluxoIES(recorte) {
        const host = document.getElementById('mob-chart-fluxo-ies');
        const badge = document.getElementById('mob-badge-fluxo-ies');
        const legHost = document.getElementById('mob-legenda-ies');
        if (!host) return;

        const metrica = estado.metricaFluxo;
        const siglas = IES_ORDEM.slice();
        recorte.mobFiltradas.forEach(d => {
            if (d.instituicao_id && !siglas.includes(d.instituicao_id)) siglas.push(d.instituicao_id);
        });
        const linhas = siglas.map(sigla => {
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

        if (badge) {
            badge.innerHTML = 'Total: <strong>' + fmtInt(somaTotal) + ' bolsas</strong>';
        }

        const maxSqrt = Math.max(1, ...linhas.map(l => Math.sqrt(l.total)));

        host.innerHTML = ''
            + '<div class="ioc-bars-list casa-bars-list mob-ies-bars-list">'
              + linhas.map(l => {
                  const larguraTotalPct = l.total > 0
                      ? Math.max(14, Math.min(100, (Math.sqrt(l.total) / maxSqrt) * 100))
                      : 0;
                  const propOut = l.total > 0 ? (l.valOut / l.total) * larguraTotalPct : 0;
                  const propIn = l.total > 0 ? (l.valIn / l.total) * larguraTotalPct : 0;

                  const isSel = estado.filtroIES === l.sigla;
                  const isDimmed = estado.filtroIES && !isSel;

                  return '<div class="ioc-bar-row casa-bar-row' + (isSel ? ' selected' : '') + (isDimmed ? ' dimmed' : '') + '"'
                      + ' data-mob-ies="' + esc(l.sigla) + '"'
                      + ' title="' + esc(l.sigla) + ': ' + fmtInt(l.valOut) + ' OUT, ' + fmtInt(l.valIn) + ' IN">'
                      + '<div class="ioc-bar-label">'
                        + '<strong class="ioc-ies-sigla">' + esc(l.sigla) + '</strong>'
                      + '</div>'
                      + '<div class="ioc-bar-track casa-bar-track-stacked mob-bar-track-fluxo">'
                        + (l.valOut > 0
                            ? '<div class="mob-bar-seg mob-bar-seg-out" style="width:' + propOut.toFixed(1) + '%;" title="Saída (OUT): ' + fmtInt(l.valOut) + '">'
                              + (propOut >= 11 ? '<span class="casa-bar-seg-val">' + fmtInt(l.valOut) + '</span>' : '')
                              + '</div>'
                            : '')
                        + (l.valIn > 0
                            ? '<div class="mob-bar-seg mob-bar-seg-in" style="width:' + propIn.toFixed(1) + '%;" title="Entrada (IN): ' + fmtInt(l.valIn) + '">'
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
            + '</div>'
            + '<div class="mob-regioes-legenda-footer">'
              + '<span class="mob-reg-leg-item"><span class="mob-reg-dot mob-reg-dot-out"></span> Saída (OUT)</span>'
              + '<span class="mob-reg-leg-divider">|</span>'
              + '<span class="mob-reg-leg-item"><span class="mob-reg-dot mob-reg-dot-in"></span> Entrada (IN)</span>'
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
            legHost.innerHTML = '';
            legHost.style.display = 'none';
        }
    }

    // ── Modalidades: agrupa as variações de texto livre da linha de base ────
    // Professor Visitante não distingue Júnior/Sênior (o dado de origem não traz).
    const GRUPOS_MODALIDADE = [
        ['OUT', /doutorado sandu/i, 'Doutorado Sanduíche'],
        ['OUT', /professor visitante/i, 'Professor Visitante'],
        ['OUT', /capacita/i, 'Capacitação'],
        ['OUT', /gradua[çc][ãa]o sandu/i, 'Graduação Sanduíche'],
        ['OUT', /mestrado sandu/i, 'Mestrado Sanduíche'],
        ['OUT', /doutorado pleno/i, 'Doutorado Pleno'],
        ['OUT', /^mestrado/i, 'Mestrado / Mestrado Profissional'],
        ['IN', /doutorado sandu/i, 'Doutorado Sanduíche no Brasil'],
        ['IN', /^professor visitante/i, 'Professor Visitante no Brasil'],
        ['IN', /p[óo]s-?doutorado/i, 'Pós-Doutorado no Brasil'],
        ['IN', /mestrado sandu/i, 'Mestrado Sanduíche no Brasil'],
        ['IN', /gradua[çc][ãa]o sandu/i, 'Graduação Sanduíche no Brasil'],
        ['IN', /mestrado.*doutorado|doutorado.*mestrado/i, 'Mestrado e Doutorado Pleno'],
        ['IN', /doutorado pleno/i, 'Doutorado Pleno no Brasil'],
        ['IN', /^mestrado/i, 'Mestrado no Brasil'],
        ['IN', /interc[âa]mbios? (de|entre) p[óo]s/i, 'Intercâmbio de pós-graduandos'],
        ['IN', /visitas? de curta|curta dura[çc][ãa]o/i, 'Visitas de curta duração'],
        ['IN', /capacita/i, 'Capacitação no Brasil'],
    ];

    function grupoModalidade(nome, fluxo) {
        const n = String(nome || '').trim();
        const g = GRUPOS_MODALIDADE.find(([f, re]) => f === fluxo && re.test(n));
        return g ? g[2] : (n || 'Não informada');
    }

    const MAX_MODALIDADES = 8;

    function barrasMobHTML(linhas, total, attr, selecionado) {
        const max = Math.max(1, ...linhas.map(l => l.qtd));
        return '<ul class="sna-barras" role="list">' + linhas.map(l => {
            const sel = selecionado && selecionado === l.cod;
            const dim = selecionado && !sel;
            const largura = l.qtd > 0 ? Math.max(2, (l.qtd / max) * 100) : 0;
            const pct = total ? Math.round((l.qtd / total) * 100) + '%' : '';
            const acao = attr ? ' data-' + attr + '="' + esc(l.cod) + '" role="button" tabindex="0" aria-pressed="' + (sel ? 'true' : 'false') + '"' : '';
            return '<li class="sna-barra' + (attr ? '' : ' is-estatica') + (sel ? ' is-sel' : '') + (dim ? ' is-dim' : '') + '"' + acao
                + ' title="' + esc(l.label + ': ' + fmtInt(l.qtd) + ' bolsas' + (pct ? ' (' + pct + ')' : '')) + '">'
                + '<span class="sna-barra-nome">' + esc(l.label) + '</span>'
                + '<span class="sna-barra-trilho" aria-hidden="true"><span class="sna-barra-fill" style="width:' + largura.toFixed(1) + '%"></span></span>'
                + '<span class="sna-barra-val">' + fmtInt(l.qtd) + (pct ? '<small>' + pct + '</small>' : '') + '</span>'
                + '</li>';
        }).join('') + '</ul>';
    }

    function renderGraficoModalidades(recorte) {
        const host = document.getElementById('mob-chart-modalidades');
        const badge = document.getElementById('mob-badge-modalidades');
        if (!host) return;

        const colunas = ['OUT', 'IN'].map(fluxo => {
            const docs = recorte.mobFiltradas.filter(d => d.tipo_fluxo === fluxo);
            const total = docs.reduce((s, d) => s + d.qtd_bolsas, 0);
            const mapa = new Map();
            docs.forEach(d => mapa.set(d.modalidade_grupo, (mapa.get(d.modalidade_grupo) || 0) + d.qtd_bolsas));
            const linhas = Array.from(mapa.entries())
                .map(([k, n]) => ({ cod: k, label: k, qtd: n }))
                .sort((a, b) => b.qtd - a.qtd);
            return { fluxo, total, linhas };
        });

        const nGrupos = colunas.reduce((s, c) => s + c.linhas.length, 0);
        if (badge) badge.textContent = nGrupos + (nGrupos === 1 ? ' modalidade' : ' modalidades');

        if (!nGrupos) {
            host.innerHTML = '<div class="sna-vazio"><strong>Nenhuma bolsa no recorte</strong><span>Ajuste ou limpe os filtros.</span></div>';
            return;
        }

        host.innerHTML = '<div class="mob-mod-colunas">' + colunas.filter(c => c.linhas.length).map(c => {
            const visiveis = c.linhas.slice(0, MAX_MODALIDADES);
            const resto = c.linhas.slice(MAX_MODALIDADES);
            const restoQtd = resto.reduce((s, l) => s + l.qtd, 0);
            return '<div class="mob-mod-col">'
                + '<h4 class="sna-subtit">' + (c.fluxo === 'OUT' ? 'Saída · brasileiros no exterior' : 'Entrada · estrangeiros no Brasil')
                + ' <span class="mob-mod-total">' + fmtInt(c.total) + '</span></h4>'
                + barrasMobHTML(visiveis, c.total, 'mod', estado.filtroModalidade)
                + (resto.length ? '<p class="sna-mais">+ ' + resto.length + (resto.length === 1 ? ' outra modalidade' : ' outras modalidades') + ' (' + fmtInt(restoQtd) + ' bolsas): '
                    + esc(resto.map(l => l.label + ' ' + fmtInt(l.qtd)).join(' · ')) + '</p>' : '')
                + '</div>';
        }).join('') + '</div>'
            + '<p class="sna-mais">Professor Visitante: a linha de base não distingue Júnior e Sênior.</p>';

        host.querySelectorAll('[data-mod]').forEach(el => {
            const fn = () => {
                const cod = el.getAttribute('data-mod');
                estado.filtroModalidade = estado.filtroModalidade === cod ? '' : cod;
                popularSelects();
                atualizarDashboard();
            };
            el.addEventListener('click', fn);
            el.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fn(); } });
        });
    }

    // ── Topo: fluxo de saída × entrada ──────────────────────────────────────
    function renderResumoFluxo(recorte) {
        const host = document.getElementById('mob-resumo-fluxo');
        if (!host) return;
        const docs = recorte.mobFiltradas;
        const total = docs.reduce((s, d) => s + d.qtd_bolsas, 0);
        const out = docs.filter(d => d.tipo_fluxo === 'OUT').reduce((s, d) => s + d.qtd_bolsas, 0);
        const inn = total - out;
        const capes = docs.reduce((s, d) => s + d.qtd_bolsas_capes, 0);
        const nIes = new Set(docs.filter(d => d.qtd_bolsas > 0).map(d => d.instituicao_id)).size;
        const pct = (v) => total ? Math.round((v / total) * 100) + '%' : '0%';

        if (!total) {
            host.innerHTML = '<div class="sna-vazio"><strong>Nenhuma bolsa no recorte</strong><span>Ajuste ou limpe os filtros.</span></div>';
            return;
        }
        const seg = (cod, n, classe, rot) => n
            ? '<button type="button" class="mob-fluxo-seg ' + classe + (estado.filtroFluxo === cod ? ' is-sel' : '') + (estado.filtroFluxo && estado.filtroFluxo !== cod ? ' is-dim' : '') + '"'
              + ' style="flex-grow:' + n + ';" data-fluxo-seg="' + cod + '" title="' + esc(rot + ': ' + fmtInt(n) + ' bolsas (' + pct(n) + ') · clique para filtrar') + '"></button>'
            : '';

        host.innerHTML = ''
            + '<div class="d6-nota-esq mob-resumo-esq">'
              + '<span class="d6-nota-lbl">Bolsas de mobilidade</span>'
              + '<div class="d6-nota-val"><strong>' + fmtInt(total) + '</strong></div>'
              + '<span class="d6-nota-base">' + fmtInt(docs.length) + ' registros · ' + nIes + ' IES</span>'
            + '</div>'
            + '<div class="mob-resumo-dir">'
              + '<div class="mob-fluxo-barra">'
                + seg('OUT', out, 'mob-bar-seg-out', 'Saída') + seg('IN', inn, 'mob-bar-seg-in', 'Entrada')
              + '</div>'
              + '<div class="mob-fluxo-leg">'
                + '<span style="flex-grow:' + Math.max(out, 1) + ';"><i class="mob-reg-dot mob-reg-dot-out"></i>Saída <strong>' + fmtInt(out) + '</strong> <small>' + pct(out) + '</small><br><em>brasileiros no exterior</em></span>'
                + '<span style="flex-grow:' + Math.max(inn, 1) + ';"><i class="mob-reg-dot mob-reg-dot-in"></i>Entrada <strong>' + fmtInt(inn) + '</strong> <small>' + pct(inn) + '</small><br><em>estrangeiros no Brasil</em></span>'
              + '</div>'
              + '<div class="mob-fin">'
                + '<span class="mob-fin-lbl">Financiamento</span>'
                + '<span>CAPES <strong>' + fmtInt(capes) + '</strong> <small>' + pct(capes) + '</small></span>'
                + '<span>Outras agências <strong>' + fmtInt(total - capes) + '</strong> <small>' + pct(total - capes) + '</small></span>'
              + '</div>'
            + '</div>';

        host.querySelectorAll('[data-fluxo-seg]').forEach(btn => {
            btn.addEventListener('click', () => {
                const cod = btn.getAttribute('data-fluxo-seg');
                estado.filtroFluxo = estado.filtroFluxo === cod ? '' : cod;
                popularSelects();
                atualizarDashboard();
            });
        });
    }

    // ── Topo: situação da rede (base inteira, sem filtros) ──────────────────
    function irParaTabelasMob(aba) {
        if (typeof ativarAba === 'function') ativarAba(aba, true);
        const sec = document.getElementById('mob-secao-tabelas');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function renderSituacaoMob(recorte) {
        const host = document.getElementById('mob-situacao');
        if (!host) return;
        const todas = recorte.todasMob;
        const n = todas.length;
        const sem = (fn) => todas.filter(fn).length;
        const b = (t) => '<strong>' + esc(t) + '</strong>';
        const linhas = [];

        const temExec = (estado.bolsas_cotas || []).length || (estado.editais_internos || []).length
            || (estado.bolsas || []).length || (estado.afastamentos || []).length;
        if (!temExec) {
            linhas.push({ estado: 'pend', html: 'Execução 2026+ sem cotas, seleções ou bolsistas cadastrados', acao: 'exec', rotulo: 'Cadastrar' });
        }
        const campos = [
            [d => !d.pais, 'sem país (BRICS não identificável)'],
            [d => !d.formato, 'sem formato informado'],
            [d => !d.ano_informado, 'sem ano de referência'],
            [d => !d.categoria_beneficiario, 'sem categoria do beneficiário'],
            [d => d.com_acordo == null, 'sem indicação de acordo'],
        ];
        campos.forEach(([fn, txt]) => {
            const q = sem(fn);
            if (q) linhas.push({ estado: 'pend', html: b(fmtInt(q) + ' de ' + fmtInt(n)) + ' registros ' + txt, acao: 'diag', rotulo: 'Ver' });
        });
        const iesCom = new Set(todas.filter(d => d.qtd_bolsas > 0).map(d => d.instituicao_id));
        const semMob = IES_ORDEM.filter(i => !iesCom.has(i));
        linhas.push(semMob.length
            ? { estado: 'pend', html: b(semMob.join(', ')) + ' sem mobilidade registrada' }
            : { estado: 'ok', html: b(iesCom.size + '/' + (IES_ORDEM.length || iesCom.size)) + ' IES com mobilidade' });
        const temOut = todas.some(d => d.tipo_fluxo === 'OUT' && d.qtd_bolsas > 0);
        const temIn = todas.some(d => d.tipo_fluxo === 'IN' && d.qtd_bolsas > 0);
        if (temOut && temIn) linhas.push({ estado: 'ok', html: 'Fluxos de saída e de entrada registrados' });

        const nPend = linhas.filter(l => l.estado === 'pend').length;
        host.innerHTML = ''
            + '<div class="sna-pend-head">'
              + '<h3 class="sna-pend-tit">Situação da rede</h3>'
              + '<span class="sna-pend-cont' + (nPend ? ' is-pend' : ' is-ok') + '">' + (nPend ? nPend + (nPend === 1 ? ' pendência' : ' pendências') : 'Sem pendências') + '</span>'
            + '</div>'
            + '<ul class="sna-pend-lista">'
            + linhas.map(l => '<li class="sna-pend-item is-' + l.estado + '">'
                + '<i class="fi ' + (l.estado === 'ok' ? 'fi-rr-check-circle' : 'fi-rr-exclamation') + '" aria-hidden="true"></i>'
                + '<span class="sr-only">' + (l.estado === 'ok' ? 'Concluído: ' : 'Pendente: ') + '</span>'
                + '<span class="sna-pend-txt">' + l.html + '</span>'
                + (l.acao ? '<button type="button" class="sna-pend-acao" data-mob-acao="' + l.acao + '">' + esc(l.rotulo) + '</button>' : '')
                + '</li>').join('')
            + '</ul>';

        host.querySelectorAll('[data-mob-acao]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn.getAttribute('data-mob-acao') === 'exec') {
                    const sec = document.getElementById('mob-secao-execucao');
                    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
                } else {
                    irParaTabelasMob(0);
                }
            });
        });
    }

    // ── BRICS (ortogonal ao continente) ─────────────────────────────────────
    // Abas do card geográfico: Continentes | BRICS (BRICS é ortogonal ao continente).
    function aplicarAbaGeo() {
        const cont = document.getElementById('mob-chart-regioes');
        const brics = document.getElementById('mob-chart-brics');
        if (cont) cont.hidden = estado.abaGeo !== 'cont';
        if (brics) brics.hidden = estado.abaGeo !== 'brics';
        document.querySelectorAll('[data-geo-aba]').forEach(btn => {
            const ativo = btn.getAttribute('data-geo-aba') === estado.abaGeo;
            btn.classList.toggle('active', ativo);
            btn.setAttribute('aria-selected', ativo ? 'true' : 'false');
            if (!btn._ligado) {
                btn._ligado = true;
                btn.addEventListener('click', () => {
                    estado.abaGeo = btn.getAttribute('data-geo-aba') === 'brics' ? 'brics' : 'cont';
                    atualizarDashboard();
                });
            }
        });
    }

    function renderBrics(recorte) {
        const host = document.getElementById('mob-chart-brics');
        const badge = estado.abaGeo === 'brics' ? document.getElementById('mob-badge-regioes') : null;
        if (!host) return;
        const docs = recorte.mobFiltradas;
        const comPais = docs.filter(d => d.pais);
        const total = docs.reduce((s, d) => s + d.qtd_bolsas, 0);
        const brics = docs.filter(d => d.is_brics);
        const totBrics = brics.reduce((s, d) => s + d.qtd_bolsas, 0);
        if (badge) badge.innerHTML = 'BRICS: <strong>' + fmtInt(totBrics) + ' bolsas</strong>';

        if (!comPais.length) {
            host.innerHTML = '<div class="sna-vazio"><strong>País não informado</strong>'
                + '<span>Nenhum dos ' + fmtInt(docs.length) + ' registros tem país. Informe o país na linha de base para identificar Rússia, Índia, China, África do Sul e os demais membros do BRICS. Essas bolsas continuam contadas no continente de cada país.</span></div>';
            return;
        }
        const mapa = new Map();
        brics.forEach(d => mapa.set(d.pais, (mapa.get(d.pais) || 0) + d.qtd_bolsas));
        const linhas = Array.from(mapa.entries()).map(([p, q]) => ({ cod: p, label: p, qtd: q })).sort((a, b) => b.qtd - a.qtd);
        host.innerHTML = (linhas.length
            ? barrasMobHTML(linhas, totBrics, null, '')
            : '<div class="sna-vazio"><strong>Nenhuma bolsa com país BRICS no recorte</strong></div>')
            + '<p class="sna-mais">' + fmtInt(totBrics) + ' de ' + fmtInt(total) + ' bolsas (' + (total ? Math.round(totBrics / total * 100) : 0) + '%) com país BRICS'
            + (comPais.length < docs.length ? ' · ' + fmtInt(docs.length - comPais.length) + ' registros ainda sem país' : '') + '</p>';
    }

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

        if (badge && estado.abaGeo === 'cont') {
            badge.innerHTML = 'Circulação Global: <strong>' + fmtInt(somaGeral) + ' bolsas</strong>';
        }

        host.innerHTML = ''
            + '<div class="ioc-bars-list casa-bars-list mob-regioes-bars-list">'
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
                        + '<strong class="ioc-ies-sigla" style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(l.label) + '</strong>'
                      + '</div>'
                      + '<div class="ioc-bar-track casa-bar-track-stacked mob-bar-track-fluxo">'
                        + (l.outTotal > 0
                            ? '<div class="mob-bar-seg mob-bar-seg-out" style="width:' + propOut.toFixed(1) + '%;" title="OUT: ' + fmtInt(l.outTotal) + '">'
                              + (propOut >= 12 ? '<span class="casa-bar-seg-val">' + fmtInt(l.outTotal) + '</span>' : '')
                              + '</div>'
                            : '')
                        + (l.inTotal > 0
                            ? '<div class="mob-bar-seg mob-bar-seg-in" style="width:' + propIn.toFixed(1) + '%;" title="IN: ' + fmtInt(l.inTotal) + '">'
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
            + '</div>'
            + '<div class="mob-regioes-legenda-footer">'
              + '<span class="mob-reg-leg-item"><span class="mob-reg-dot mob-reg-dot-out"></span> Saída (OUT)</span>'
              + '<span class="mob-reg-leg-divider">|</span>'
              + '<span class="mob-reg-leg-item"><span class="mob-reg-dot mob-reg-dot-in"></span> Entrada (IN)</span>'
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

    function temExecucao() {
        return Boolean((estado.bolsas_cotas || []).length || (estado.editais_internos || []).length
            || (estado.bolsas || []).length || (estado.afastamentos || []).length);
    }

    function renderCardExecucao(recorte) {
        const host = document.getElementById('mob-chart-execucao');
        const badge = document.getElementById('mob-badge-execucao');
        const retornoWrap = document.getElementById('mob-retorno-wrap');
        if (!host) return;

        if (retornoWrap) retornoWrap.hidden = !temExecucao();
        if (!temExecucao()) {
            if (badge) badge.textContent = 'Nada cadastrado';
            host.innerHTML = ''
                + '<div class="mob-exec-vazio">'
                  + '<div><strong>A execução ainda não começou a ser registrada.</strong>'
                  + '<span>Cadastre as seleções internas (editais e cotas) e os afastamentos dos bolsistas. '
                  + 'Os prazos de retorno ao Brasil (60 dias) e o interstício passam a ser acompanhados aqui.</span></div>'
                  + '<div class="mob-exec-vazio-acoes">'
                    + '<button type="button" class="tb-btn" data-mob-cad="1"><i class="fi fi-rr-plus" aria-hidden="true"></i> Seleção interna</button>'
                    + '<button type="button" class="tb-btn" data-mob-cad="2"><i class="fi fi-rr-plus" aria-hidden="true"></i> Afastamento</button>'
                  + '</div>'
                + '</div>';
            host.querySelectorAll('[data-mob-cad]').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (typeof window.CGT_MOBILIDADE_ABRIR_CADASTRO === 'function') {
                        window.CGT_MOBILIDADE_ABRIR_CADASTRO(Number(btn.getAttribute('data-mob-cad')));
                    }
                });
            });
            return;
        }

        const totalVagasEditais = recorte.editaisFiltrados.reduce((s, ed) => s + (ed.vagas || 0), 0);
        const totalInscritos = recorte.editaisFiltrados.reduce((s, ed) => s + (ed.inscritos || 0), 0);
        const bolsasEmAndamento = recorte.afastamentosFiltrados.length;

        const metaAnualMobilidade = (estado.bolsas_cotas || [])
            .filter(c => !estado.filtroIES || String(c.ies || '') === estado.filtroIES)
            .reduce((sum, c) => sum + (Number(c.quantidade) || 0), 0);
        const cotasEmProcesso = totalVagasEditais;
        const progressoCotasPct = metaAnualMobilidade > 0
            ? Math.min(100, Math.round((cotasEmProcesso / metaAnualMobilidade) * 100))
            : 0;
        const metaTxt = metaAnualMobilidade > 0 ? String(metaAnualMobilidade) : '—';
        const metaDescr = metaAnualMobilidade > 0
            ? 'Percentual de cotas disponibilizadas perante as ' + metaAnualMobilidade + ' cotas de bolsa planejadas pela Rede.'
            : 'Nenhuma cota de bolsa planejada cadastrada para a Rede.';

        const orcBolsas2026 = (estado.orcamento || [])
            .filter(o => o.rubrica === 'bolsas' && String(o.exercicio) === '2026')
            .reduce((s, o) => s + Number(o.aprovado || 0), 0);

        if (badge) {
            badge.textContent = cotasEmProcesso + ' de ' + metaTxt + ' cotas ativadas';
        }

        const badgeMetaClasse = progressoCotasPct >= 100
            ? 'tb-ok'
            : (progressoCotasPct > 0 ? 'tb-alerta' : 'tb-neutro');

        const valorOrcamentoFormatado = orcBolsas2026 > 0
            ? 'R$ ' + (orcBolsas2026 / 1000000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' mi'
            : 'R$ 0';

        host.innerHTML = ''
            + '<div class="mob-exec-kpi-grid">'

              + '<div class="mob-exec-kpi-card" tabindex="0">'
                + '<div class="mob-exec-kpi-top">'
                  + '<span class="mob-exec-kpi-label">COTAS EM SELEÇÃO</span>'
                  + '<span class="tb-badge ' + badgeMetaClasse + ' mob-tooltip-trigger"'
                    + ' data-tooltip="' + esc(metaDescr) + '"'
                    + ' title="' + esc(metaDescr) + '">'
                    + progressoCotasPct + '% da meta'
                  + '</span>'
                + '</div>'
                + '<div class="mob-exec-kpi-score">'
                  + '<strong class="mob-exec-kpi-num">' + cotasEmProcesso + ' / ' + metaTxt + '</strong>'
                  + '<span class="mob-exec-kpi-target">bolsas ativadas</span>'
                + '</div>'
                + '<div class="mob-exec-kpi-bar-track" title="' + progressoCotasPct + '% da meta anual ativada">'
                  + '<div class="mob-exec-kpi-bar-fill" style="width:' + Math.max(progressoCotasPct, 0) + '%;"></div>'
                + '</div>'
                + '<div class="mob-exec-kpi-meta">'
                  + '<span>' + progressoCotasPct + '% da meta contratual</span>'
                + '</div>'
              + '</div>'

              + '<div class="mob-exec-kpi-card" tabindex="0">'
                + '<div class="mob-exec-kpi-top">'
                  + '<span class="mob-exec-kpi-label">DEMANDA SELETIVA</span>'
                  + '<span class="tb-badge tb-neutro mob-tooltip-trigger"'
                    + ' data-tooltip="Total de editais internos publicados pela Rede com inscrições abertas ou homologadas."'
                    + ' title="Total de editais internos publicados pela Rede com inscrições abertas ou homologadas.">'
                    + recorte.editaisFiltrados.length + ' editais ativos'
                  + '</span>'
                + '</div>'
                + '<div class="mob-exec-kpi-score">'
                  + '<strong class="mob-exec-kpi-num">' + fmtInt(totalInscritos) + '</strong>'
                  + '<span class="mob-exec-kpi-target">candidatos inscritos</span>'
                + '</div>'
                + '<div class="mob-exec-kpi-densidade">'
                  + 'Relação: <strong>' + fmtDec(totalVagasEditais > 0 ? totalInscritos / totalVagasEditais : 0, 1) + ' cand./cota</strong>'
                + '</div>'
                + '<div class="mob-exec-kpi-meta">'
                  + '<span>' + recorte.editaisFiltrados.length + ' editais ativos</span>'
                + '</div>'
              + '</div>'

              + '<div class="mob-exec-kpi-card" tabindex="0">'
                + '<div class="mob-exec-kpi-top">'
                  + '<span class="mob-exec-kpi-label">RUBRICA BOLSAS CAPES</span>'
                  + '<span class="tb-badge tb-ok mob-tooltip-trigger"'
                    + ' data-tooltip="Dotação orçamentária aprovada para pagamento de bolsas de mobilidade no Exercício 2026."'
                    + ' title="Dotação orçamentária aprovada para pagamento de bolsas de mobilidade no Exercício 2026.">'
                    + 'Exercício 2026'
                  + '</span>'
                + '</div>'
                + '<div class="mob-exec-kpi-score">'
                  + '<strong class="mob-exec-kpi-num mob-exec-kpi-money">' + valorOrcamentoFormatado + '</strong>'
                + '</div>'
                + '<div class="mob-exec-kpi-meta mob-exec-kpi-meta-sub">'
                  + '<i class="fi fi-rr-wallet" aria-hidden="true"></i>'
                  + '<span>Orçamento Aprovado (Ano 1)</span>'
                + '</div>'
              + '</div>'
            + '</div>';
    }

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

    // Formato só aparece quando há informação real; enquanto não houver, é
    // pendência na Situação da rede (o "presencial" antigo era default do banco).
    function renderGraficoFormato(recorte) {
        const sec = document.getElementById('mob-secao-formato');
        const host = document.getElementById('mob-chart-formato');
        const badge = document.getElementById('mob-badge-formato');
        if (!host || !sec) return;

        const docs = recorte.mobFiltradas;
        const informados = docs.filter(d => ['presencial', 'virtual', 'hibrido'].includes(d.formato));
        sec.hidden = !(estado.diagnostico_mobilidade || []).some(d => d.formato);
        if (sec.hidden) return;

        const soma = (f) => informados.filter(d => d.formato === f).reduce((s, d) => s + d.qtd_bolsas, 0);
        const linhas = [
            { cod: 'presencial', label: 'Presencial', qtd: soma('presencial') },
            { cod: 'virtual', label: 'Virtual', qtd: soma('virtual') },
            { cod: 'hibrido', label: 'Híbrido', qtd: soma('hibrido') },
        ];
        const totInf = linhas.reduce((s, l) => s + l.qtd, 0);
        const semInf = docs.filter(d => !d.formato).reduce((s, d) => s + d.qtd_bolsas, 0);
        if (badge) badge.textContent = fmtInt(totInf) + ' bolsas';
        host.innerHTML = barrasMobHTML(linhas, totInf, null, '')
            + (semInf ? '<p class="sna-mais">' + fmtInt(semInf) + ' bolsas sem formato informado</p>' : '');
    }

    function renderCardRetornoIntersticio(recorte) {
        const host = document.getElementById('mob-retorno-body');
        const badge = document.getElementById('mob-badge-retorno');
        if (!host) return;

        const bolsas = (estado.bolsas || []).concat(recorte.afastamentosFiltrados || []);
        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);

        const retorno60 = [];
        const emIntersticio = [];

        bolsas.forEach(item => {
            const d = item.dados || item;
            const nome = d.bolsista_nome || d.beneficiario || d.nome || d.ies || 'Bolsista';
            const st = String(d.status || '').toLowerCase();
            const dtFimStr = d.data_retorno_brasil || d.data_fim || d.termino || '';
            if (dtFimStr) {
                const dtFim = new Date(String(dtFimStr).slice(0, 10) + 'T00:00:00');
                if (!Number.isNaN(dtFim.getTime())) {
                    const diffDias = Math.round((dtFim - hoje) / 86400000);
                    if (diffDias >= -60 && diffDias <= 60 && st !== 'concluida' && st !== 'cancelada') {
                        const vencido = String(d.situacao_retorno || '').toLowerCase() === 'vencido' || diffDias < 0;
                        retorno60.push({ nome, ies: d.ies || '', dias: diffDias, data: String(dtFimStr).slice(0, 10), vencido });
                    }
                }
            }
            if (st === 'em_intersticio' || d.intersticio_ativo === true || d.intersticio_fim) {
                const fimInt = d.intersticio_fim ? String(d.intersticio_fim).slice(0, 10) : 'Em curso';
                emIntersticio.push({ nome, ies: d.ies || '', fim: fimInt });
            }
        });

        const totalMon = retorno60.length + emIntersticio.length;
        if (badge) badge.textContent = totalMon + (totalMon === 1 ? ' monitorado' : ' monitorados');

        if (!totalMon) {
            host.innerHTML = '<div class="ioc-loading-box">Nenhum bolsista com retorno nos próximos 60 dias ou interstício em curso.</div>';
            return;
        }

        host.innerHTML = ''
            + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;">'
              + '<div style="padding:10px 12px;border:1px solid var(--color-border,#e2e8f0);border-radius:8px;">'
                + '<strong style="font-size:12.5px;">Retorno em até 60 dias (' + retorno60.length + ')</strong>'
                + (retorno60.length
                    ? '<ul style="margin:6px 0 0 16px;font-size:12px;">'
                      + retorno60.slice(0, 5).map(r => '<li>' + esc(r.nome) + (r.ies ? ' (' + esc(r.ies) + ')' : '') + ' — ' + esc(r.data) + (r.vencido ? ' <span class="tb-badge tb-danger">retorno vencido</span>' : '') + '</li>').join('')
                      + '</ul>'
                    : '<p style="margin:6px 0 0;font-size:12px;color:#64748b;">Sem retornos pendentes na janela.</p>')
              + '</div>'
              + '<div style="padding:10px 12px;border:1px solid var(--color-border,#e2e8f0);border-radius:8px;">'
                + '<strong style="font-size:12.5px;">Interstício em curso (' + emIntersticio.length + ')</strong>'
                + (emIntersticio.length
                    ? '<ul style="margin:6px 0 0 16px;font-size:12px;">'
                      + emIntersticio.slice(0, 5).map(r => '<li>' + esc(r.nome) + (r.ies ? ' (' + esc(r.ies) + ')' : '') + ' — até ' + esc(r.fim) + '</li>').join('')
                      + '</ul>'
                    : '<p style="margin:6px 0 0;font-size:12px;color:#64748b;">Nenhum interstício ativo.</p>')
              + '</div>'
            + '</div>';
    }

    function atualizarDashboard() {
        atualizarBotaoFiltros();
        const recorte = obterDadosFiltrados();
        renderBarraFiltrosStatus(recorte);
        renderResumoFluxo(recorte);
        renderSituacaoMob(recorte);
        renderGraficoFluxoIES(recorte);
        renderGraficoRegioes(recorte);
        renderBrics(recorte);
        aplicarAbaGeo();
        renderGraficoModalidades(recorte);
        renderGraficoFormato(recorte);
        renderCardExecucao(recorte);
        if (temExecucao()) renderCardRetornoIntersticio(recorte);
        atualizarTabelasAbas(recorte);
    }

    window.CGT_MOB_ABA_ATIVA = function () {
        return (typeof estado.abaAtiva === 'number' && estado.abaAtiva >= 0) ? estado.abaAtiva : 0;
    };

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
        estado.bolsas_cotas = Array.isArray(dados && dados.bolsas_cotas)
            ? dados.bolsas_cotas : [];
        sincronizarIesDaRede(estado.diagnostico);

        if (opcoes && typeof opcoes.atualizarBlocos === 'function') {
            estado.atualizarBlocos = opcoes.atualizarBlocos;
        }

        popularSelects();
        ligarEventosUI();
        atualizarDashboard();
    };
})();
