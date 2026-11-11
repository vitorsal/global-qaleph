/* ============================================================
 * casa-dashboard.js — Dashboard Gerencial de Acolhimento e
 * Integração no Campus · Dimensão 4 (Internacionalização em Casa)
 * Edital CAPES-Global.edu
 * ============================================================ */
(() => {
    'use strict';

    const IES_ORDEM = ['UFG', 'UNIFESP', 'UFRRJ', 'UNISC', 'IF Goiano', 'URCA'];

    const IES_CORES = {
        'UFG':       { cor: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0', Papel: 'Coordenadora' },
        'UNIFESP':   { cor: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', Papel: 'Associada' },
        'UFRRJ':     { cor: '#0d9488', bg: '#f0fdfa', border: '#99f6e4', Papel: 'Associada' },
        'UNISC':     { cor: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe', Papel: 'Associada' },
        'IF Goiano': { cor: '#d97706', bg: '#fffbeb', border: '#fde68a', Papel: 'Associada' },
        'URCA':      { cor: '#e11d48', bg: '#fff1f2', border: '#fecdd3', Papel: 'Associada' },
    };

    const CONTINENTE_CORES = {
        'América Latina e Caribe': { cor: '#0f172a', bg: '#f8fafc', icone: 'fi-rr-earth-americas' },
        'Europa':                  { cor: '#334155', bg: '#f8fafc', icone: 'fi-rr-earth-europa' },
        'África':                  { cor: '#64748b', bg: '#f8fafc', icone: 'fi-rr-earth-africa' },
        'América do Norte':        { cor: '#94a3b8', bg: '#f8fafc', icone: 'fi-rr-flag' },
        'Oceania':                 { cor: '#cbd5e1', bg: '#f8fafc', icone: 'fi-rr-globe' },
        'Ásia':                    { cor: '#475569', bg: '#f8fafc', icone: 'fi-rr-globe' },
    };

    const PAIS_PARA_CONTINENTE = {
        'Argentina': 'América Latina e Caribe',
        'Colômbia': 'América Latina e Caribe',
        'Chile': 'América Latina e Caribe',
        'Peru': 'América Latina e Caribe',
        'Uruguai': 'América Latina e Caribe',
        'Honduras': 'América Latina e Caribe',
        'México': 'América Latina e Caribe',
        'Venezuela': 'América Latina e Caribe',
        'Cuba': 'América Latina e Caribe',
        'Bolívia': 'América Latina e Caribe',
        'Paraguai': 'América Latina e Caribe',
        'Equador': 'América Latina e Caribe',
        'França': 'Europa',
        'Alemanha': 'Europa',
        'Portugal': 'Europa',
        'Espanha': 'Europa',
        'Reino Unido': 'Europa',
        'Itália': 'Europa',
        'Países Baixos': 'Europa',
        'Bélgica': 'Europa',
        'Suíça': 'Europa',
        'Suécia': 'Europa',
        'Noruega': 'Europa',
        'Estados Unidos': 'América do Norte',
        'Canadá': 'América do Norte',
        'Moçambique': 'África',
        'Angola': 'África',
        'Guiné-Bissau': 'África',
        'Cabo Verde': 'África',
        'África do Sul': 'África',
        'Austrália': 'Oceania',
        'Nova Zelândia': 'Oceania',
        'China': 'Ásia',
        'Japão': 'Ásia',
        'Índia': 'Ásia',
    };

    // Baseline oficial extraído das Seções 3.2.X.i, 3.2.X.a e 4.2.b da proposta da Rede GAIA
    const FALLBACK_DIAG_CASA = {
        'UFG': {
            docentes: 297, pos_graduandos: 236, tecnicos: 6, total: 539,
            infra_acolhimento: {
                score: 6, total_eixos: 6, status: 'Consolidado (6/6)',
                unidade_ri: 'SRI/UFG (Status de Pró-Reitoria)',
                centro_idiomas_ple: 'Centro de Línguas (CL/FL) — Português p/ Acolhimento',
                nucleo_acolhimento: 'Cátedra Sérgio Vieira de Mello (ACNUR) & Bridge to Gaia',
                apoio_delegacoes: 'Setor de Recepção a Comitivas e Delegações (SRI)',
                imersao_cultural: 'Convívio Cultural, Amigo Cultural Gaia & Territórios',
                material_bilingue: 'Guia Trilíngue para Estudantes Internacionais (PT/EN/ES)',
                eixos: { unidade_ri: true, ple_idiomas: true, centro_acolhimento: true, apoio_delegacoes: true, imersao_cultural: true, guia_bilingue: true },
            },
        },
        'UNIFESP': {
            docentes: 39, pos_graduandos: 20, tecnicos: 5, total: 64,
            infra_acolhimento: {
                score: 6, total_eixos: 6, status: 'Consolidado (6/6)',
                unidade_ri: 'Secretaria de Relações Internacionais (SRI/UNIFESP)',
                centro_idiomas_ple: 'Extensão em Português como Língua Estrangeira (ProEC)',
                nucleo_acolhimento: 'Programa de Apoio a Estrangeiros + Praepa (Moradia/Saúde)',
                apoio_delegacoes: 'Recepção Institucional de Comitivas nos 7 Campi',
                imersao_cultural: 'Seminários Interculturais e Semanas Acadêmicas IaH',
                material_bilingue: 'Cartilha Didática Bilíngue de Acolhimento (SRI)',
                eixos: { unidade_ri: true, ple_idiomas: true, centro_acolhimento: true, apoio_delegacoes: true, imersao_cultural: true, guia_bilingue: true },
            },
        },
        'UFRRJ': {
            docentes: 10, pos_graduandos: 33, tecnicos: 0, total: 43,
            infra_acolhimento: {
                score: 6, total_eixos: 6, status: 'Consolidado (6/6)',
                unidade_ri: 'Coordenadoria de Relações Internacionais (CORIN)',
                centro_idiomas_ple: 'CELING & Rede IsF — Português como Língua Adicional',
                nucleo_acolhimento: 'NAVE (Núcleo de Acolhimento) + NAI + Alojamento e RU',
                apoio_delegacoes: 'Suporte Logístico a Delegações e Visitantes (CORIN)',
                imersao_cultural: 'Oficinas Culturais Ruralinas e Entrelaces Linguísticos',
                material_bilingue: 'Guia para Estudantes Estrangeiros e Kit de Boas-Vindas',
                eixos: { unidade_ri: true, ple_idiomas: true, centro_acolhimento: true, apoio_delegacoes: true, imersao_cultural: true, guia_bilingue: true },
            },
        },
        'UNISC': {
            docentes: 6, pos_graduandos: 13, tecnicos: 0, total: 19,
            infra_acolhimento: {
                score: 6, total_eixos: 6, status: 'Consolidado (6/6)',
                unidade_ri: 'Assessoria para Assuntos Internacionais (AI UNISC)',
                centro_idiomas_ple: 'UNISC Idiomas — PLE e Posto Aplicador CELPE-BRAS',
                nucleo_acolhimento: 'Centro de Apoio (Plantão Psicológico 24h e Polícia Federal)',
                apoio_delegacoes: 'Suporte a Delegações, Missões e Eventos no Campus',
                imersao_cultural: 'Programa Amigo Internacional (Buddy System)',
                material_bilingue: 'Guia Cultural e Acadêmico Bilíngue + Fact Sheet',
                eixos: { unidade_ri: true, ple_idiomas: true, centro_acolhimento: true, apoio_delegacoes: true, imersao_cultural: true, guia_bilingue: true },
            },
        },
        'IF Goiano': {
            docentes: 5, pos_graduandos: 2, tecnicos: 0, total: 7,
            infra_acolhimento: {
                score: 5, total_eixos: 6, status: 'Estruturado (5/6)',
                unidade_ri: 'Coordenação Geral de Relações Internacionais (CGRI)',
                centro_idiomas_ple: 'CERFOR — Oferta de PLE (Campus Ceres e Rede)',
                nucleo_acolhimento: 'Comissões nos Campi + Editais de Auxílio Permanência',
                apoio_delegacoes: 'Recepção de Missões Técnicas (Ecosafe / O\'Higgins)',
                imersao_cultural: 'Mostras Culturais e Integração nos Campi Agrícolas',
                material_bilingue: 'Boletim Internacional (Guia Trilíngue em expansão)',
                eixos: { unidade_ri: true, ple_idiomas: true, centro_acolhimento: true, apoio_delegacoes: true, imersao_cultural: true, guia_bilingue: false },
            },
        },
        'URCA': {
            docentes: 3, pos_graduandos: 0, tecnicos: 0, total: 3,
            infra_acolhimento: {
                score: 5, total_eixos: 6, status: 'Estruturado (5/6)',
                unidade_ri: 'Assessoria de Mobilidade e Internacionalização (AMI)',
                centro_idiomas_ple: 'NUCLIN / IsF — Português e Escrita Científica',
                nucleo_acolhimento: 'Política PROEX/PROAE — Semana de Acolhida',
                apoio_delegacoes: 'Recepção Científica no Geopark Araripe UNESCO',
                imersao_cultural: 'Vivências Socioculturais na Região do Cariri',
                material_bilingue: 'Sinalização Geopark (Guia Acadêmico em elaboração)',
                eixos: { unidade_ri: true, ple_idiomas: true, centro_acolhimento: true, apoio_delegacoes: true, imersao_cultural: true, guia_bilingue: false },
            },
        },
    };

    const EIXOS_META = [
        { chave: 'unidade_ri',         curto: 'Unidade RI',       icone: 'fi-rr-building',           campoDetalhe: 'unidade_ri' },
        { chave: 'ple_idiomas',        curto: 'Idiomas / PLE',    icone: 'fi-rr-comment-alt',        campoDetalhe: 'centro_idiomas_ple' },
        { chave: 'centro_acolhimento', curto: 'Acolhimento',      icone: 'fi-rr-hand-holding-heart', campoDetalhe: 'nucleo_acolhimento' },
        { chave: 'apoio_delegacoes',   curto: 'Delegações',       icone: 'fi-rr-users-alt',          campoDetalhe: 'apoio_delegacoes' },
        { chave: 'imersao_cultural',   curto: 'Buddy / Cultura',  icone: 'fi-rr-smile-beam',         campoDetalhe: 'imersao_cultural' },
        { chave: 'guia_bilingue',      curto: 'Guia Bilíngue',    icone: 'fi-rr-book-alt',           campoDetalhe: 'material_bilingue' },
    ];

    const estado = {
        curriculo_internacional: [],
        presencas_internacionais: [],
        diagnostico: [],
        governanca_ies: [],
        atualizarBlocos: null,
        filtroIES: '',
        filtroCategoria: '',
        filtroPeriodo: '',
        filtroContinente: '',
        metricaEventos: 'eventos', // 'eventos' | 'publico_total' | 'publico_int'
        recortePresenca: 'todos',  // 'todos' | 'docentes' | 'pos_graduandos'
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

    /* ---------- Normalização de Registros ---------- */

    function ehEventoVirtual(ev) {
        const mod = String(ev.modalidade || '').toLowerCase();
        if (mod === 'virtual' || mod === 'online' || mod === 'coil') return true;
        if (mod === 'presencial') return false;
        // Se for híbrido ou não informado, olha transmissao_online / título COIL
        if (String(ev.titulo || '').toUpperCase().includes('COIL') || String(ev.titulo || '').toUpperCase().includes('VIRTUAL')) {
            return true;
        }
        return Boolean(ev.transmissao_online) && mod !== 'hibrido';
    }

    function normalizarEvento(ev) {
        const virtual = ehEventoVirtual(ev);
        const modRaw = String(ev.modalidade || '').toLowerCase();
        const modalidade_label = modRaw === 'hibrido'
            ? 'Híbrido / Online'
            : (virtual ? 'Virtual / COIL' : 'Presencial no Campus');
        const publico_estimado = Number(ev.publico_estimado || ev.publico_total || 0);
        const publico_internacional = Number(ev.publico_internacional || 0);
        const ano = Number(ev.ano || String(ev.data_inicio || '').slice(0, 4) || 2024);
        const periodo = ev.periodo || (ano >= 2025 ? 'vigencia' : 'base');
        return Object.assign({}, ev, {
            _virtual: virtual,
            modalidade_label: ev.modalidade_label || modalidade_label,
            publico_estimado,
            publico_total: publico_estimado,
            publico_internacional,
            ano,
            periodo,
        });
    }

    function normalizarPresenca(pr) {
        const cat = String(pr.categoria || 'pesquisador').toLowerCase();
        const catMap = {
            docente: 'Docente Visitante',
            pesquisador: 'Pesquisador',
            pos_graduando: 'Pós-Graduando',
            tecnico: 'Técnico',
        };
        const pais = pr.pais || 'Não informado';
        const continente = pr.continente || PAIS_PARA_CONTINENTE[pais] || 'Outros';
        const ano = Number(pr.ano || String(pr.inicio || '').slice(0, 4) || 2024);
        const periodo = pr.periodo || (ano >= 2025 ? 'vigencia' : 'base');
        const qtd_representada = Number(pr.qtd_representada || 1);
        return Object.assign({}, pr, {
            nome: pr.nome || pr.descricao || pr.identificador || 'Pesquisador / Visitante Internacional',
            categoria_label: pr.categoria_label || catMap[cat] || cat,
            continente,
            ano,
            periodo,
            qtd_representada,
        });
    }

    function normalizarAcolhimento(ac) {
        const tipoMap = {
            recepcao: 'Recepção e Orientação',
            moradia: 'Moradia e Assistência',
            apoio_linguistico: 'Apoio Linguístico (PLE)',
            integracao_cultural: 'Integração Cultural',
            alimentacao: 'Alimentação / RU',
            outro: 'Apoio Psicossocial / Guia',
        };
        const atendidos = Number(ac.atendidos || ac.estrangeiros_atendidos || 0);
        const ano = Number(ac.ano || String(ac.data_inicio || '').slice(0, 4) || 2024);
        const periodo = ac.periodo || (ano >= 2025 ? 'vigencia' : 'base');
        return Object.assign({}, ac, {
            tipo_label: ac.tipo_label || tipoMap[ac.tipo] || ac.modalidade || 'Recepção e Acolhimento',
            atendidos,
            estrangeiros_atendidos: atendidos,
            periodicidade: ac.periodicidade || 'Contínua',
            equipe_responsavel: ac.equipe_responsavel || ('Unidade de RI / ' + (ac.ies || 'IES')),
            data_inicio: ac.data_inicio || (ano + '-03-01'),
            ano,
            periodo,
        });
    }

    function obterDiagCasaPorIES(sigla) {
        const docDiag = (estado.diagnostico || []).find(d => (d.sigla || d.id) === sigla);
        const fb = FALLBACK_DIAG_CASA[sigla] || {
            docentes: 0, pos_graduandos: 0, tecnicos: 0, total: 0,
            infra_acolhimento: { score: 5, total_eixos: 6, status: 'Estruturado', eixos: {} },
        };
        const pi = (docDiag && docDiag.presenca_internacional) || {};
        const inf = (docDiag && docDiag.infra_acolhimento) || fb.infra_acolhimento || {};

        const docentes = isFinite(Number(pi.docentes)) ? Number(pi.docentes) : fb.docentes;
        const pos_graduandos = isFinite(Number(pi.pos_graduandos)) ? Number(pi.pos_graduandos) : fb.pos_graduandos;
        const tecnicos = isFinite(Number(pi.tecnicos)) ? Number(pi.tecnicos) : fb.tecnicos;
        const total = isFinite(Number(pi.total)) ? Number(pi.total) : (docentes + pos_graduandos + tecnicos);

        return {
            sigla,
            docentes,
            pos_graduandos,
            tecnicos,
            total,
            infra: Object.assign({}, fb.infra_acolhimento, inf, {
                eixos: Object.assign({}, (fb.infra_acolhimento && fb.infra_acolhimento.eixos) || {}, inf.eixos || {}),
            }),
        };
    }

    /* ---------- Filtragem ---------- */

    function passaFiltroPeriodo(item) {
        if (!estado.filtroPeriodo) return true;
        if (estado.filtroPeriodo === 'base') return item.periodo === 'base' || Number(item.ano) <= 2024;
        if (estado.filtroPeriodo === 'vigencia') return item.periodo === 'vigencia' || Number(item.ano) >= 2025;
        return String(item.ano) === String(estado.filtroPeriodo);
    }

    function obterDadosFiltrados() {
        const todosCurr = estado.curriculo_internacional || [];
        const todosEventos = todosCurr
            .filter(r => r.registro === 'evento')
            .map(normalizarEvento);
        const todosAcolhimentos = todosCurr
            .filter(r => r.registro === 'acolhimento')
            .map(normalizarAcolhimento);
        const todasPresencas = (estado.presencas_internacionais || [])
            .map(normalizarPresenca);

        const cat = estado.filtroCategoria;

        const eventosFiltrados = todosEventos.filter(ev => {
            if (estado.filtroIES && ev.ies !== estado.filtroIES) return false;
            if (!passaFiltroPeriodo(ev)) return false;
            if (cat === 'evento_presencial' && ev._virtual) return false;
            if (cat === 'evento_virtual' && !ev._virtual) return false;
            return true;
        });

        const presencasFiltradas = todasPresencas.filter(pr => {
            if (estado.filtroIES && pr.ies !== estado.filtroIES) return false;
            if (!passaFiltroPeriodo(pr)) return false;
            if (estado.filtroContinente && pr.continente !== estado.filtroContinente) return false;
            if (cat === 'visitante_docente' && pr.categoria !== 'docente' && pr.categoria !== 'pesquisador') return false;
            if (cat === 'visitante_pg' && pr.categoria !== 'pos_graduando') return false;
            return true;
        });

        const acolhimentosFiltrados = todosAcolhimentos.filter(ac => {
            if (estado.filtroIES && ac.ies !== estado.filtroIES) return false;
            if (!passaFiltroPeriodo(ac)) return false;
            return true;
        });

        return {
            todosEventos,
            todosAcolhimentos,
            todasPresencas,
            eventosFiltrados,
            presencasFiltradas,
            acolhimentosFiltrados,
        };
    }

    /* ---------- Inicialização de Controles e Abas ---------- */

    function popularSelects() {
        const selIES = document.getElementById('casa-filtro-ies');
        if (!selIES) return;
        const valAtual = selIES.value || estado.filtroIES;
        selIES.innerHTML = '<option value="">Todas as IES</option>'
            + IES_ORDEM.map(sigla => {
                const info = IES_CORES[sigla] || {};
                return '<option value="' + esc(sigla) + '">' + esc(sigla) + ' — ' + esc(info.Papel || 'Associada') + '</option>';
            }).join('');
        selIES.value = valAtual;
    }

    function ativarAba(idx, forcarAbertura = false) {
        const numIdx = typeof idx === 'number' ? idx : -1;
        estado.abaAtiva = numIdx;
        const nav = document.getElementById('casa-tabs-nav');
        if (nav) {
            nav.querySelectorAll('.ioc-tab-btn').forEach(btn => {
                const tabIdx = Number(btn.getAttribute('data-tab'));
                const ativo = (numIdx >= 0 && tabIdx === numIdx);
                btn.classList.toggle('active', ativo);
                btn.setAttribute('aria-selected', ativo ? 'true' : 'false');
            });
        }
        const secaoTabelas = document.getElementById('casa-secao-tabelas');
        if (secaoTabelas) {
            secaoTabelas.classList.toggle('casa-tabelas-recolhidas', numIdx < 0);
        }
        const hostBlocos = document.getElementById('dm-blocos');
        if (hostBlocos) {
            hostBlocos.classList.toggle('casa-blocos-recolhidos', numIdx < 0);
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

    /* ---------- Contagem e Toggle da Barra de Filtros ---------- */

    function contarFiltrosAtivos() {
        return [estado.filtroIES, estado.filtroCategoria, estado.filtroPeriodo, estado.filtroContinente]
            .filter(Boolean).length;
    }

    function atualizarBotaoFiltros() {
        const btn = document.getElementById('casa-filtros-toggle');
        const painel = document.getElementById('casa-filtros-bar');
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
        if (document.getElementById('casa-filtros-toggle')) return;
        const topbarAcoes = document.querySelector('.cgt-topbar-acoes');
        if (!topbarAcoes) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'casa-filtros-toggle';
        btn.className = 'cg-filtros-toggle-btn';
        btn.setAttribute('aria-controls', 'casa-filtros-bar');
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

        const selIES = document.getElementById('casa-filtro-ies');
        const selCat = document.getElementById('casa-filtro-categoria');
        const selPer = document.getElementById('casa-filtro-periodo');
        const btnLimpar = document.getElementById('casa-btn-limpar');

        if (selIES) {
            selIES.addEventListener('change', () => {
                estado.filtroIES = selIES.value;
                atualizarDashboard();
            });
        }

        if (selCat) {
            selCat.addEventListener('change', () => {
                estado.filtroCategoria = selCat.value;
                if (selCat.value.startsWith('evento')) ativarAba(0);
                else if (selCat.value.startsWith('visitante')) ativarAba(1);
                else if (selCat.value === 'acolhimento') ativarAba(2);
                atualizarDashboard();
            });
        }

        if (selPer) {
            selPer.addEventListener('change', () => {
                estado.filtroPeriodo = selPer.value;
                atualizarDashboard();
            });
        }

        if (btnLimpar) {
            btnLimpar.addEventListener('click', () => {
                estado.filtroIES = '';
                estado.filtroCategoria = '';
                estado.filtroPeriodo = '';
                estado.filtroContinente = '';
                if (selIES) selIES.value = '';
                if (selCat) selCat.value = '';
                if (selPer) selPer.value = '';
                atualizarDashboard();
            });
        }

        const toggleEv = document.getElementById('casa-eventos-metrica-toggle');
        if (toggleEv) {
            toggleEv.querySelectorAll('.ioc-switch-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    estado.metricaEventos = btn.getAttribute('data-metrica') || 'eventos';
                    toggleEv.querySelectorAll('.ioc-switch-btn').forEach(b => b.classList.toggle('active', b === btn));
                    const recorte = obterDadosFiltrados();
                    renderGraficoEventosIES(recorte);
                });
            });
        }

        const togglePres = document.getElementById('casa-presenca-metrica-toggle');
        if (togglePres) {
            togglePres.querySelectorAll('.ioc-switch-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    estado.recortePresenca = btn.getAttribute('data-recorte') || 'todos';
                    togglePres.querySelectorAll('.ioc-switch-btn').forEach(b => b.classList.toggle('active', b === btn));
                    const recorte = obterDadosFiltrados();
                    renderGraficoPresencaIES(recorte);
                });
            });
        }

        const navTabs = document.getElementById('casa-tabs-nav');
        if (navTabs) {
            navTabs.querySelectorAll('.ioc-tab-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const tabIdx = Number(btn.getAttribute('data-tab') || 0);
                    // Alterna recolhimento (accordion): se clicou na aba aberta, fecha; caso contrário, abre
                    if (estado.abaAtiva === tabIdx) {
                        ativarAba(-1);
                    } else {
                        ativarAba(tabIdx, true);
                    }
                });
            });
        }

        const titWrap = document.querySelector('#casa-secao-tabelas .ioc-tabs-title-wrap');
        if (titWrap) {
            titWrap.style.cursor = 'pointer';
            titWrap.setAttribute('title', 'Clique para recolher ou expandir as tabelas de detalhamento');
            titWrap.addEventListener('click', () => {
                if (estado.abaAtiva >= 0) {
                    ativarAba(-1);
                } else {
                    ativarAba(0, true);
                }
            });
        }

        // 1. Campo de busca fixo no cabeçalho da seção
        const buscaFixo = document.getElementById('casa-tb-busca');
        if (buscaFixo && !buscaFixo._ligado) {
            buscaFixo._ligado = true;
            buscaFixo.addEventListener('input', ev => {
                const termo = ev.target.value;
                if (termo && termo.trim() && estado.abaAtiva < 0) {
                    ativarAba(0, true);
                }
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

        // 2. Exportar da aba ativa pelo cabeçalho fixo
        const menuExport = document.getElementById('casa-export-menu');
        if (menuExport && !menuExport._ligado) {
            menuExport._ligado = true;
            menuExport.querySelectorAll('[data-casa-exp]').forEach(btn => {
                btn.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    menuExport.removeAttribute('open');
                    const formato = btn.getAttribute('data-casa-exp');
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

        // 3. Cadastrar pelo cabeçalho fixo
        const menuCad = document.getElementById('casa-cad-menu');
        if (menuCad && !menuCad._ligado) {
            menuCad._ligado = true;
            menuCad.querySelectorAll('.dm-cad-menu-item').forEach(btn => {
                btn.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    menuCad.removeAttribute('open');
                    const tabIdx = Number(btn.getAttribute('data-cad-tab') || 0);
                    ativarAba(tabIdx, true);
                    setTimeout(() => {
                        const blocos = document.querySelectorAll('#dm-blocos .dm-bloco');
                        const blocoAlvo = blocos[tabIdx] || blocos[0];
                        if (blocoAlvo) {
                            const btnCad = blocoAlvo.querySelector('.tb-btn-cadastrar, [data-cadastro]');
                            if (btnCad) {
                                btnCad.click();
                                return;
                            }
                        }
                        if (typeof window.CGT_CASA_ABRIR_CADASTRO === 'function') {
                            window.CGT_CASA_ABRIR_CADASTRO(tabIdx);
                        }
                    }, 80);
                });
            });
        }

        // Fecha menus popup ao clicar fora
        if (!document._casaMenusLigados) {
            document._casaMenusLigados = true;
            document.addEventListener('click', (e) => {
                const exp = document.getElementById('casa-export-menu');
                if (exp && exp.open && !exp.contains(e.target)) {
                    exp.removeAttribute('open');
                }
                const cad = document.getElementById('casa-cad-menu');
                if (cad && cad.open && !cad.contains(e.target)) {
                    cad.removeAttribute('open');
                }
            });
        }
    }

    /* ---------- Barra de Filtros: Chips e Resumo ---------- */

    function renderBarraFiltrosStatus(recorte) {
        const chipsHost = document.getElementById('casa-chips-ativos');
        const btnLimpar = document.getElementById('casa-btn-limpar');
        const pillResumo = document.getElementById('casa-resumo-filtro');

        const chips = [];
        if (estado.filtroIES) {
            chips.push({ tipo: 'ies', label: 'IES: ' + estado.filtroIES });
        }
        if (estado.filtroCategoria) {
            const mapCat = {
                evento: 'Eventos',
                visitante: 'Visitantes / Estrangeiros',
                acolhimento: 'Acolhimento',
                evento_presencial: 'Eventos Presenciais',
                evento_virtual: 'Eventos Virtuais / COIL',
                visitante_docente: 'Docentes / Pesquisadores',
                visitante_pg: 'Pós-Graduandos',
            };
            chips.push({ tipo: 'cat', label: mapCat[estado.filtroCategoria] || estado.filtroCategoria });
        }
        if (estado.filtroPeriodo) {
            const mapPer = {
                base: 'Linha de Base (2017–2024)',
                vigencia: 'Vigência (2025–2026)',
            };
            chips.push({ tipo: 'per', label: mapPer[estado.filtroPeriodo] || ('Ano ' + estado.filtroPeriodo) });
        }
        if (estado.filtroContinente) {
            chips.push({ tipo: 'cont', label: 'Origem: ' + estado.filtroContinente });
        }

        if (chipsHost) {
            chipsHost.innerHTML = chips.map(c =>
                '<span class="cv-chip-ativo">'
                + esc(c.label)
                + '<button type="button" data-remover-chip="' + esc(c.tipo) + '" aria-label="Remover filtro">×</button>'
                + '</span>'
            ).join('');
            chipsHost.querySelectorAll('[data-remover-chip]').forEach(b => {
                b.addEventListener('click', () => {
                    const t = b.getAttribute('data-remover-chip');
                    if (t === 'ies') {
                        estado.filtroIES = '';
                        const s = document.getElementById('casa-filtro-ies');
                        if (s) s.value = '';
                    } else if (t === 'cat') {
                        estado.filtroCategoria = '';
                        const s = document.getElementById('casa-filtro-categoria');
                        if (s) s.value = '';
                    } else if (t === 'per') {
                        estado.filtroPeriodo = '';
                        const s = document.getElementById('casa-filtro-periodo');
                        if (s) s.value = '';
                    } else if (t === 'cont') {
                        estado.filtroContinente = '';
                    }
                    atualizarDashboard();
                });
            });
        }

        if (btnLimpar) {
            btnLimpar.style.display = chips.length ? '' : 'none';
        }

        if (pillResumo) {
            const totalEfetivo = recorte.presencasFiltradas.reduce((acc, p) => acc + (p.qtd_representada || 1), 0);
            const iesTxt = estado.filtroIES ? estado.filtroIES : '6 IES';
            pillResumo.textContent = iesTxt
                + ' · ' + recorte.eventosFiltrados.length + ' Eventos'
                + ' · ' + fmtInt(totalEfetivo) + ' Estrangeiros'
                + ' · ' + recorte.acolhimentosFiltrados.length + ' Ações';
        }
    }

    /* ---------- 1ª Linha (Esquerda): Gráfico de Barras — Eventos por IES (Presenciais vs Virtuais/COIL) ---------- */

    function renderGraficoEventosIES(recorte) {
        const host = document.getElementById('casa-chart-eventos-ies');
        const legHost = document.getElementById('casa-legenda-ies');
        if (!host) return;

        const metrica = estado.metricaEventos;
        const linhas = IES_ORDEM.map(sigla => {
            const evs = recorte.eventosFiltrados.filter(e => e.ies === sigla);
            const pres = evs.filter(e => !e._virtual);
            const virt = evs.filter(e => e._virtual);

            let valPres = 0;
            let valVirt = 0;
            if (metrica === 'publico_total') {
                valPres = pres.reduce((s, e) => s + (e.publico_estimado || 0), 0);
                valVirt = virt.reduce((s, e) => s + (e.publico_estimado || 0), 0);
            } else if (metrica === 'publico_int') {
                valPres = pres.reduce((s, e) => s + (e.publico_internacional || 0), 0);
                valVirt = virt.reduce((s, e) => s + (e.publico_internacional || 0), 0);
            } else {
                valPres = pres.length;
                valVirt = virt.length;
            }

            return {
                sigla,
                valPres,
                valVirt,
                total: valPres + valVirt,
                qtdEventos: evs.length,
                publicoTotal: evs.reduce((s, e) => s + (e.publico_estimado || 0), 0),
                publicoInt: evs.reduce((s, e) => s + (e.publico_internacional || 0), 0),
            };
        });

        const maxVal = Math.max(1, ...linhas.map(l => l.total));
        const somaPres = linhas.reduce((s, l) => s + l.valPres, 0);
        const somaVirt = linhas.reduce((s, l) => s + l.valVirt, 0);
        const somaTotal = somaPres + somaVirt;

        const sufixoUnid = metrica === 'eventos'
            ? 'eventos'
            : (metrica === 'publico_int' ? 'part. int.' : 'participantes');

        host.innerHTML = ''
            + '<div class="casa-ev-legend-top">'
              + '<span class="casa-ev-total-pill">Total Rede: <strong>' + fmtInt(somaTotal) + ' ' + esc(sufixoUnid) + '</strong></span>'
            + '</div>'
            + '<div class="ioc-bars-list casa-bars-list">'
              + linhas.map(l => {
                  let valPrincipal = l.total;
                  let txtPrincipal = fmtInt(l.total);
                  let txtSecundario = fmtInt(l.publicoInt) + ' int.';

                  if (metrica === 'publico_total') {
                      valPrincipal = l.publicoTotal;
                      txtPrincipal = fmtInt(l.publicoTotal);
                      txtSecundario = l.qtdEventos + (l.qtdEventos === 1 ? ' evento' : ' eventos');
                  } else if (metrica === 'publico_int') {
                      valPrincipal = l.publicoInt;
                      txtPrincipal = fmtInt(l.publicoInt);
                      txtSecundario = l.qtdEventos + (l.qtdEventos === 1 ? ' evento' : ' eventos');
                  } else {
                      valPrincipal = l.qtdEventos;
                      txtPrincipal = fmtInt(l.qtdEventos);
                      txtSecundario = fmtInt(l.publicoTotal) + ' part.';
                  }

                  const pct = Math.max(valPrincipal > 0 ? 5 : 0, Math.min(100, Math.round((valPrincipal / maxVal) * 100)));
                  const isSel = estado.filtroIES === l.sigla;
                  const isDimmed = estado.filtroIES && !isSel;
                  const tooltipRow = `${l.sigla}: ${txtPrincipal} (${txtSecundario}) · Clique para filtrar`;

                  return '<div class="ioc-bar-row casa-bar-row' + (isSel ? ' selected' : '') + (isDimmed ? ' dimmed' : '') + '"'
                      + ' data-ies-click="' + esc(l.sigla) + '"'
                      + ' title="' + esc(tooltipRow) + '">'
                      + '<div class="ioc-bar-label">'
                        + '<strong class="ioc-ies-sigla">' + esc(l.sigla) + '</strong>'
                      + '</div>'
                      + '<div class="ioc-bar-track">'
                        + '<div class="ioc-bar-fill casa-bar-fill" style="width:' + pct + '%;"></div>'
                      + '</div>'
                      + '<div class="ioc-bar-value">'
                        + '<strong>' + txtPrincipal + '</strong>'
                        + '<small>' + txtSecundario + '</small>'
                      + '</div>'
                    + '</div>';
              }).join('')
            + '</div>';

        host.querySelectorAll('[data-ies-click]').forEach(row => {
            row.addEventListener('click', () => {
                const sigla = row.getAttribute('data-ies-click');
                estado.filtroIES = (estado.filtroIES === sigla) ? '' : sigla;
                const sel = document.getElementById('casa-filtro-ies');
                if (sel) sel.value = estado.filtroIES;
                atualizarDashboard();
            });
        });

        if (legHost) {
            legHost.innerHTML = '';
        }
    }

    /* ---------- 1ª Linha (Direita): Tabela Compacta — Presença de Estrangeiros nas IES ---------- */

    function renderGraficoPresencaIES(recorte) {
        const host = document.getElementById('casa-chart-presenca-ies');
        const badge = document.getElementById('casa-badge-presenca');
        if (!host) return;

        const temFiltroDinamico = Boolean(estado.filtroPeriodo || estado.filtroContinente || estado.filtroCategoria.startsWith('visitante_'));

        const linhas = IES_ORDEM.map(sigla => {
            const diag = obterDiagCasaPorIES(sigla);
            let docentes = diag.docentes;
            let posGrad = diag.pos_graduandos;
            let tecnicos = diag.tecnicos;

            if (temFiltroDinamico) {
                const prs = recorte.presencasFiltradas.filter(p => p.ies === sigla);
                docentes = prs
                    .filter(p => p.categoria === 'docente' || p.categoria === 'pesquisador')
                    .reduce((s, p) => s + (p.qtd_representada || 1), 0);
                posGrad = prs
                    .filter(p => p.categoria === 'pos_graduando')
                    .reduce((s, p) => s + (p.qtd_representada || 1), 0);
                tecnicos = prs
                    .filter(p => p.categoria === 'tecnico')
                    .reduce((s, p) => s + (p.qtd_representada || 1), 0);
            }

            const total = docentes + posGrad + tecnicos;
            const registrosAtivos = recorte.presencasFiltradas.filter(p => p.ies === sigla).length;

            return {
                sigla,
                docentes,
                posGrad,
                tecnicos,
                total,
                registrosAtivos,
            };
        });

        const somaDoc = linhas.reduce((s, l) => s + l.docentes, 0);
        const somaPG = linhas.reduce((s, l) => s + l.posGrad, 0);
        const somaTec = linhas.reduce((s, l) => s + l.tecnicos, 0);
        const somaGeral = somaDoc + somaPG + somaTec;

        if (badge) {
            badge.textContent = fmtInt(somaGeral) + ' estrangeiros';
        }

        const maxTotal = Math.max(1, ...linhas.map(l => l.total));

        const tbodyHTML = linhas.map(l => {
            const isSel = estado.filtroIES === l.sigla;
            const isDimmed = estado.filtroIES && !isSel;
            const pct = l.total > 0 ? Math.max(3, Math.round((l.total / maxTotal) * 100)) : 0;
            const pctRede = somaGeral > 0 ? ((l.total / somaGeral) * 100).toFixed(1) : '0';
            const tooltipRow = `${l.sigla}: ${fmtInt(l.total)} estrangeiros (${pctRede}% da Rede) · Clique para filtrar`;

            return '<tr class="casa-tb-row' + (isSel ? ' is-selected' : '') + (isDimmed ? ' is-dimmed' : '') + '"'
                + ' data-pres-ies="' + esc(l.sigla) + '"'
                + ' title="' + esc(tooltipRow) + '">'
                + '<td class="casa-tb-col-ies">'
                  + '<strong class="casa-tb-ies-sigla">' + esc(l.sigla) + '</strong>'
                + '</td>'
                + '<td class="casa-tb-col-num">' + fmtInt(l.docentes) + '</td>'
                + '<td class="casa-tb-col-num">' + fmtInt(l.posGrad) + '</td>'
                + '<td class="casa-tb-col-num">' + fmtInt(l.tecnicos) + '</td>'
                + '<td class="casa-tb-col-total">'
                  + '<div class="casa-sparkline-cell">'
                    + '<strong class="casa-sparkline-val">' + fmtInt(l.total) + '</strong>'
                    + '<div class="casa-sparkline-track" title="' + pctRede + '% do total da Rede GAIA">'
                      + '<div class="casa-sparkline-bar" style="width:' + pct + '%;"></div>'
                    + '</div>'
                  + '</div>'
                + '</td>'
              + '</tr>';
        }).join('');

        const tfootHTML = ''
            + '<tr class="casa-tb-tfoot-row">'
              + '<td class="casa-tb-col-ies"><strong>Total Rede</strong></td>'
              + '<td class="casa-tb-col-num"><strong>' + fmtInt(somaDoc) + '</strong></td>'
              + '<td class="casa-tb-col-num"><strong>' + fmtInt(somaPG) + '</strong></td>'
              + '<td class="casa-tb-col-num"><strong>' + fmtInt(somaTec) + '</strong></td>'
              + '<td class="casa-tb-col-total">'
                + '<div class="casa-sparkline-cell">'
                  + '<strong class="casa-sparkline-val">' + fmtInt(somaGeral) + '</strong>'
                  + '<div class="casa-sparkline-track" title="100% da Rede GAIA">'
                    + '<div class="casa-sparkline-bar casa-sparkline-bar-full" style="width:100%;"></div>'
                  + '</div>'
                + '</div>'
              + '</td>'
            + '</tr>';

        host.innerHTML = ''
            + '<div class="casa-pres-table-wrap">'
              + '<table class="casa-pres-table">'
                + '<thead>'
                  + '<tr>'
                    + '<th class="casa-tb-col-ies">IES</th>'
                    + '<th class="casa-tb-col-num">Docentes/Pesq.</th>'
                    + '<th class="casa-tb-col-num">Pós-Grad.</th>'
                    + '<th class="casa-tb-col-num">Técnicos</th>'
                    + '<th class="casa-tb-col-total">Total</th>'
                  + '</tr>'
                + '</thead>'
                + '<tbody>' + tbodyHTML + '</tbody>'
                + '<tfoot>' + tfootHTML + '</tfoot>'
              + '</table>'
            + '</div>';

        host.querySelectorAll('[data-pres-ies]').forEach(row => {
            row.addEventListener('click', () => {
                const sigla = row.getAttribute('data-pres-ies');
                estado.filtroIES = (estado.filtroIES === sigla) ? '' : sigla;
                const sel = document.getElementById('casa-filtro-ies');
                if (sel) sel.value = estado.filtroIES;
                atualizarDashboard();
            });
        });
    }

    const CAPACIDADE_VAGAS_IES = {
        'UFG': 1000,
        'UNIFESP': 200,
        'UNISC': 150,
        'UFRRJ': 150,
        'IF Goiano': 50,
        'URCA': 50,
    };

    const SERVICOS_ACOLHIMENTO_LISTA = [
        { sigla: 'ALJ', nome: 'Alojamento' },
        { sigla: 'AUX', nome: 'Auxílio Permanência' },
        { sigla: 'PSI', nome: 'Apoio Psicológico' },
        { sigla: 'PLE', nome: 'Português p/ Estrangeiros' },
        { sigla: 'VAM', nome: 'Vistos e Migração' },
    ];

    /* ---------- 2ª Linha (Esquerda): Painel de Capacidade de Acolhimento Institucional ---------- */

    function renderPainelCapacidadeAcolhimento(recorte) {
        const host = document.getElementById('casa-chart-acolhimento');
        const badge = document.getElementById('casa-badge-acolhimento');
        if (!host) return;

        const iesVisiveis = estado.filtroIES ? [estado.filtroIES] : IES_ORDEM;
        const totalAtendidos = recorte.acolhimentosFiltrados.reduce((s, a) => s + (a.atendidos || 0), 0);
        const totalAcoes = recorte.acolhimentosFiltrados.length;

        if (badge) {
            badge.textContent = totalAcoes + ' programas · ' + fmtInt(totalAtendidos) + ' atendidos';
        }

        const linhasHTML = iesVisiveis.map(sigla => {
            const diag = obterDiagCasaPorIES(sigla);
            const inf = diag.infra || {};
            const eixos = inf.eixos || {};
            const acoesIES = recorte.acolhimentosFiltrados.filter(a => a.ies === sigla);
            const atendidosIES = acoesIES.reduce((s, a) => s + (a.atendidos || 0), 0);
            const vagasInformadas = acoesIES.reduce((s, a) => s + Number(a.vagas || a.vagas_previstas || 0), 0);
            const vagasIES = vagasInformadas > 0 ? vagasInformadas : (CAPACIDADE_VAGAS_IES[sigla] || Math.max(atendidosIES, 50));
            const corIES = (IES_CORES[sigla] && IES_CORES[sigla].cor) || '#16a34a';
            const score = inf.score || Object.values(eixos).filter(Boolean).length || 6;
            const totalEixos = inf.total_eixos || 6;

            const linhasEixos = EIXOS_META.map(em => {
                const ativo = Boolean(eixos[em.chave]);
                const detalhe = inf[em.campoDetalhe] || em.curto;
                return (ativo ? '✓ ' : '○ ') + em.curto + (detalhe && detalhe !== em.curto ? ': ' + detalhe : '');
            }).join('\n');
            const tooltipScore = `${sigla} — Capacidade de Acolhimento (${score}/${totalEixos} eixos atendidos):\n\n${linhasEixos}`;

            const pillsHTML = SERVICOS_ACOLHIMENTO_LISTA.map(srv =>
                '<span class="casa-servico-pill" title="' + esc(srv.sigla + ': ' + srv.nome) + '">' + esc(srv.sigla) + '</span>'
            ).join('');

            return '<div class="casa-acolh-card' + (estado.filtroIES === sigla ? ' is-selected' : '') + '" data-acolh-ies="' + esc(sigla) + '">'
                + '<div class="casa-acolh-top">'
                  + '<div class="casa-acolh-ies">'
                    + '<strong class="casa-acolh-sigla">' + esc(sigla) + '</strong>'
                    + '<div class="casa-acolh-pills" aria-label="Serviços oferecidos">' + pillsHTML + '</div>'
                  + '</div>'
                  + '<div class="casa-acolh-metrics">'
                    + '<span class="casa-acolh-atendidos" title="Capacidade: ' + fmtInt(atendidosIES) + ' atendidos de ' + fmtInt(vagasIES) + ' vagas previstas">'
                      + '<strong>' + fmtInt(atendidosIES) + ' / ' + fmtInt(vagasIES) + '</strong> vagas'
                    + '</span>'
                    + '<span class="casa-acolh-score ' + (score === totalEixos ? 'score-full' : 'score-high') + '"'
                      + ' title="' + esc(tooltipScore) + '"'
                      + ' aria-label="' + esc(tooltipScore) + '">'
                      + score + '/' + totalEixos + ' eixos'
                    + '</span>'
                  + '</div>'
                + '</div>'
              + '</div>';
        }).join('');

        const legendaHTML = '<div class="casa-acolh-footer-legenda" role="note" aria-label="Legenda dos serviços de acolhimento">'
            + '<span class="casa-acolh-leg-item"><strong>ALJ:</strong> Alojamento</span>'
            + '<span class="casa-acolh-leg-sep">|</span>'
            + '<span class="casa-acolh-leg-item"><strong>AUX:</strong> Auxílio Permanência</span>'
            + '<span class="casa-acolh-leg-sep">|</span>'
            + '<span class="casa-acolh-leg-item"><strong>PSI:</strong> Apoio Psicológico</span>'
            + '<span class="casa-acolh-leg-sep">|</span>'
            + '<span class="casa-acolh-leg-item"><strong>PLE:</strong> Português p/ Estrangeiros</span>'
            + '<span class="casa-acolh-leg-sep">|</span>'
            + '<span class="casa-acolh-leg-item"><strong>VAM:</strong> Vistos e Migração</span>'
          + '</div>';

        host.innerHTML = ''
            + '<div class="casa-acolh-header-kpis">'
              + '<div class="casa-acolh-kpi casa-acolh-kpi-full">'
                + '<i class="fi fi-rr-shield-check" aria-hidden="true"></i>'
                + '<div><strong>100% das IES</strong><span>Com Escritório de RI e Oferta de PLE/Idiomas</span></div>'
              + '</div>'
            + '</div>'
            + '<div class="casa-acolh-list">' + linhasHTML + '</div>'
            + legendaHTML;

        host.querySelectorAll('[data-acolh-ies]').forEach(card => {
            card.addEventListener('click', () => {
                const sigla = card.getAttribute('data-acolh-ies');
                estado.filtroIES = (estado.filtroIES === sigla) ? '' : sigla;
                const sel = document.getElementById('casa-filtro-ies');
                if (sel) sel.value = estado.filtroIES;
                atualizarDashboard();
            });
        });
    }

    /* ---------- 2ª Linha (Direita): Origem por Continente/País ---------- */

    function renderGraficoOrigem(recorte) {
        const host = document.getElementById('casa-chart-origem');
        const badge = document.getElementById('casa-badge-origem');
        if (!host) return;

        // Usa a lista filtrada por IES/Período/Categoria para montar a lista de continentes
        const basePresencas = (estado.presencas_internacionais || []).map(normalizarPresenca).filter(pr => {
            if (estado.filtroIES && pr.ies !== estado.filtroIES) return false;
            if (!passaFiltroPeriodo(pr)) return false;
            if (estado.filtroCategoria === 'visitante_docente' && pr.categoria !== 'docente' && pr.categoria !== 'pesquisador') return false;
            if (estado.filtroCategoria === 'visitante_pg' && pr.categoria !== 'pos_graduando') return false;
            return true;
        });

        const mapaCont = new Map();
        const todosPaisesSet = new Set();

        basePresencas.forEach(pr => {
            const cont = pr.continente || 'América Latina e Caribe';
            const qtd = Number(pr.qtd_representada || 1);
            if (!mapaCont.has(cont)) {
                mapaCont.set(cont, { continente: cont, total: 0, registros: 0, paises: new Map() });
            }
            const item = mapaCont.get(cont);
            item.total += qtd;
            item.registros += 1;
            if (pr.pais) {
                todosPaisesSet.add(pr.pais);
                item.paises.set(pr.pais, (item.paises.get(pr.pais) || 0) + qtd);
            }
        });

        const fatias = [...mapaCont.values()].sort((a, b) => b.total - a.total);
        const somaTotal = fatias.reduce((s, f) => s + f.total, 0);

        if (badge) {
            badge.textContent = todosPaisesSet.size + ' países · ' + fatias.length + ' regiões';
        }

        if (!fatias.length || somaTotal === 0) {
            host.innerHTML = '<div class="ioc-empty-box">Nenhum registro de presença internacional para os filtros selecionados.</div>';
            return;
        }

        const legendaHTML = fatias.map(f => {
            const pct = (f.total / somaTotal) * 100;
            const metaCor = CONTINENTE_CORES[f.continente] || { cor: '#64748b', bg: '#f8fafc' };
            const topPaises = [...f.paises.entries()]
                .sort((a, b) => b[1] - a[1])
                .map(([p, q]) => p + ' (' + q + ')')
                .join(', ');
            const ativo = estado.filtroContinente === f.continente;
            const pctFmt = fmtDec(pct, 1);
            const totalFmt = fmtInt(f.total);
            const rotuloVisitantes = f.total === 1 ? 'visitante' : 'visitantes';

            return '<div class="casa-origem-card casa-origem-leg-item' + (ativo ? ' is-selected active' : '') + '"'
                + ' data-cont-leg="' + esc(f.continente) + '"'
                + ' role="listitem"'
                + ' tabindex="0"'
                + ' title="' + esc(f.continente) + ': ' + totalFmt + ' ' + rotuloVisitantes + ' (' + pctFmt + '%) — Clique para filtrar">'
                + '<div class="casa-origem-top">'
                  + '<div class="casa-origem-info">'
                    + '<span class="casa-origem-swatch" style="background:' + metaCor.cor + ';"></span>'
                    + '<strong class="casa-origem-nome">' + esc(f.continente) + '</strong>'
                  + '</div>'
                  + '<div class="casa-origem-metrics">'
                    + '<span class="casa-origem-pct">' + pctFmt + '%</span>'
                    + '<span class="casa-origem-val"><strong>' + totalFmt + '</strong> <small>' + rotuloVisitantes + '</small></span>'
                  + '</div>'
                + '</div>'
                + (topPaises ? '<div class="casa-origem-paises" title="Principais países: ' + esc(topPaises) + '">' + esc(topPaises) + '</div>' : '')
                + '<div class="casa-origem-bar-track" aria-hidden="true">'
                  + '<div class="casa-origem-bar-fill" style="width:' + Math.min(100, Math.max(1.5, pct)).toFixed(1) + '%; background:' + metaCor.cor + ';"></div>'
                + '</div>'
              + '</div>';
        }).join('');

        host.innerHTML = '<div class="casa-origem-list" role="list">' + legendaHTML + '</div>';

        host.querySelectorAll('[data-cont-leg]').forEach(el => {
            const handleToggle = () => {
                const cont = el.getAttribute('data-cont-leg');
                estado.filtroContinente = (estado.filtroContinente === cont) ? '' : cont;
                atualizarDashboard();
            };
            el.addEventListener('click', handleToggle);
            el.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleToggle();
                }
            });
        });
    }

    /* ---------- 4ª Seção: Tabela Unificada em Abas ---------- */

    function atualizarTabelasAbas(recorte) {
        const c0 = document.getElementById('casa-tab-count-0');
        const c1 = document.getElementById('casa-tab-count-1');
        const c2 = document.getElementById('casa-tab-count-2');

        if (c0) c0.textContent = String(recorte.eventosFiltrados.length);
        if (c1) c1.textContent = String(recorte.presencasFiltradas.length);
        if (c2) c2.textContent = String(recorte.acolhimentosFiltrados.length);

        if (typeof estado.atualizarBlocos === 'function') {
            estado.atualizarBlocos([
                {
                    docs: recorte.eventosFiltrados,
                    totalOriginal: recorte.todosEventos.length,
                },
                {
                    docs: recorte.presencasFiltradas,
                    totalOriginal: recorte.todasPresencas.length,
                },
                {
                    docs: recorte.acolhimentosFiltrados,
                    totalOriginal: recorte.todosAcolhimentos.length,
                },
            ]);
        }

        ativarAba(estado.abaAtiva);
    }

    function atualizarDashboard() {
        atualizarBotaoFiltros();
        const recorte = obterDadosFiltrados();
        renderBarraFiltrosStatus(recorte);
        renderGraficoEventosIES(recorte);
        renderGraficoPresencaIES(recorte);
        renderPainelCapacidadeAcolhimento(recorte);
        renderGraficoOrigem(recorte);
        atualizarTabelasAbas(recorte);
    }

    /* ---------- API Pública chamada por dimensao.js ---------- */

    window.CGT_CASA_ABA_ATIVA = function () {
        return (typeof estado.abaAtiva === 'number' && estado.abaAtiva >= 0) ? estado.abaAtiva : 0;
    };

    window.CGT_ATUALIZAR_CASA = function (dados, opcoes) {
        estado.curriculo_internacional = Array.isArray(dados && dados.curriculo_internacional)
            ? dados.curriculo_internacional : [];
        estado.presencas_internacionais = Array.isArray(dados && dados.presencas_internacionais)
            ? dados.presencas_internacionais : [];
        estado.diagnostico = Array.isArray(dados && dados.diagnostico)
            ? dados.diagnostico : [];
        estado.governanca_ies = Array.isArray(dados && dados.governanca_ies)
            ? dados.governanca_ies : [];
        if (opcoes && typeof opcoes.atualizarBlocos === 'function') {
            estado.atualizarBlocos = opcoes.atualizarBlocos;
        }

        popularSelects();
        ligarEventosUI();
        atualizarDashboard();
    };
})();
