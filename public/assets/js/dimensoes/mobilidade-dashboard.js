
(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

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

    const CONTINENTES_MAP = {
        'EUROPA':                { label: tr('Europa'),                  cor: '#2563eb', icone: 'fi-rr-earth-europa' },
        'AMERICA_LATINA_CARIBE': { label: tr('América Latina e Caribe'), cor: '#16a34a', icone: 'fi-rr-earth-americas' },
        'AMERICA_NORTE':         { label: tr('América do Norte'),        cor: '#7c3aed', icone: 'fi-rr-flag' },
        'AFRICA':                { label: tr('África'),                  cor: '#d97706', icone: 'fi-rr-earth-africa' },
        'OCEANIA':               { label: tr('Oceania'),                 cor: '#0891b2', icone: 'fi-rr-globe' },
        'ASIA':                  { label: tr('Ásia'),                    cor: '#e11d48', icone: 'fi-rr-globe' },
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
        missoes_trabalho: [],
        tema_ppg: [],
        orcamento: [],
        diagnostico: [],
        atualizarBlocos: null,
        filtroIES: '',
        filtroFluxo: '',
        filtroContinente: '',
        filtroModalidade: '',
        filtroRecorte: 'execucao',
        filtroPPG: '',
        metricaFluxo: 'bolsas',
        abaGeo: 'cont',
        abaAtiva: 0,
        completar: { categoria: true, formato: true, salvando: false, erro: '' },
        inicializado: false,
        filtroAberto: false,
    };

    const esc = (s) => window.CGT.esc(s);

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
        const contInfo = CONTINENTES_MAP[cRaw] || { label: d.continente || tr('Outro'), cor: '#64748b' };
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
            modalidade: d.modalidade || tr('Outra'),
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
        const hoje = new Date().toISOString().slice(0, 10);
        const dtPub = String(ed.data_publicacao || '').slice(0, 10);
        const dtRes = String(ed.data_resultado || '').slice(0, 10);
        const statusMap = {
            aberto: tr('Inscrições Abertas'),
            em_andamento: tr('Em Avaliação'),
            concluido: tr('Resultado Publicado'),
        };
        let statusCalc = '';
        if (ed.status) {
            statusCalc = statusMap[ed.status] || ed.status;
        } else if (dtRes && dtRes <= hoje) {
            statusCalc = tr('Resultado Publicado');
        } else if (dtPub && dtPub <= hoje) {
            statusCalc = tr('Publicado');
        } else if (dtPub && dtPub > hoje) {
            statusCalc = tr('Previsto');
        } else {
            statusCalc = tr('Ativo');
        }
        return Object.assign({}, ed, {
            vagas,
            inscritos,
            tipo_fluxo: ed.tipo_fluxo || 'OUT',
            publico_alvo: ed.publico_alvo || ed.modalidades || tr('Doutorado Sanduíche'),
            modalidades: ed.modalidades || ed.publico_alvo || '',
            status_label: statusCalc,
        });
    }

    function normalizarAfastamento(af) {
        const ies = af.instituicao_id || af.ies || '';
        const fluxo = String(af.tipo_fluxo || 'OUT').trim().toUpperCase();
        const paisExibicao = fluxo === 'IN'
            ? (af.pais_origem || af.pais_destino || '—')
            : (af.pais_destino || af.pais_origem || '—');
        const duracaoExibicao = af.duracao_dias
            ? (Number(af.duracao_dias) === 1 ? tr('1 dia') : tr('%{n} dias', { n: af.duracao_dias }))
            : (af.duracao_meses != null && af.duracao_meses !== ''
                ? (Number(af.duracao_meses) === 1 ? tr('1 mês') : tr('%{n} meses', { n: af.duracao_meses }))
                : '—');
        return Object.assign({}, af, {
            instituicao_id: ies,
            ies,
            beneficiario_nome: af.beneficiario_nome || af.beneficiario || '—',
            tipo_fluxo: fluxo,
            modalidade: af.modalidade || 'DOUTORADO_SANDUICHE_EXTERIOR',
            pais_exibicao: paisExibicao,
            duracao_exibicao: duracaoExibicao,
        });
    }

    function normalizarMissao(m) {
        const ies = canonicaIES(m.instituicao_id || m.ies || '');
        const fluxo = String(m.tipo_fluxo || (m.ambito === 'nacional' ? '' : 'OUT')).trim().toUpperCase();
        const fonte = String(m.fonte_recurso || 'capes').trim().toLowerCase();
        const paisExibicao = m.ambito === 'nacional'
            ? [m.municipio, m.uf].filter(Boolean).join('/') || 'Brasil'
            : (m.pais_destino || '—');
        const cRaw = String(m.continente || '').trim().toUpperCase();
        const contInfo = CONTINENTES_MAP[cRaw] || { label: m.continente || tr('Outro'), cor: '#64748b' };
        return Object.assign({}, m, {
            instituicao_id: ies,
            ies,
            tipo_fluxo: fluxo === 'IN' ? 'IN' : 'OUT',
            ambito: m.ambito || 'internacional',
            pais: m.pais_destino || '',
            pais_exibicao: paisExibicao,
            continente_cod: cRaw,
            continente_label: contInfo.label,
            modalidade: 'Missões de Trabalho',
            modalidade_grupo: 'Missões de Trabalho',
            fonte_recurso: fonte,
            qtd_bolsas: 1,
            qtd_bolsas_capes: fonte === 'capes' ? 1 : 0,
            qtd_bolsas_fap: fonte === 'fap' ? 1 : 0,
            qtd_bolsas_nao_capes: fonte !== 'capes' ? 1 : 0,
            formato: String(m.formato || 'presencial').trim().toLowerCase(),
            _ehMissao: true,
        });
    }

    function obterDadosFiltrados() {
        const todasMob = (estado.diagnostico_mobilidade || []).map(normalizarMobilidade);
        const todosEditais = (estado.editais_internos || []).map(normalizarEdital);
        const todosAfastamentos = (estado.afastamentos || []).map(normalizarAfastamento);
        const todasMissoes = (estado.missoes_trabalho || []).map(normalizarMissao);

        // Recorte temporal (3.8.5): a linha de base (2017–2024) é agregada e não tem PPG;
        // quando há filtro de PPG ou recorte "Execução", ela sai do cálculo.
        const semBase = estado.filtroRecorte === 'execucao' || !!estado.filtroPPG;
        const semExecucao = estado.filtroRecorte === 'linha_base';
        const mobFiltradas = todasMob.filter(m => {
            if (semBase) return false;
            if (estado.filtroIES && m.instituicao_id !== estado.filtroIES) return false;
            if (estado.filtroFluxo && m.tipo_fluxo !== estado.filtroFluxo) return false;
            if (estado.filtroContinente && m.continente_cod !== estado.filtroContinente) return false;
            if (estado.filtroModalidade && m.modalidade_grupo !== estado.filtroModalidade) return false;
            return true;
        });

        const editaisFiltrados = todosEditais.filter(ed => {
            if (semExecucao) return false;
            if (estado.filtroIES && ed.ies_emissora !== estado.filtroIES) return false;
            if (estado.filtroModalidade && !String(ed.modalidades || '').toLowerCase().includes(estado.filtroModalidade.toLowerCase())) return false;
            return true;
        });

        const normFiltro = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        const modFiltro = normFiltro(estado.filtroModalidade);
        const afastamentosFiltrados = todosAfastamentos.filter(af => {
            if (semExecucao) return false;
            if (estado.filtroPPG && String(af.ppg_id || '') !== estado.filtroPPG) return false;
            if (estado.filtroIES && af.instituicao_id !== estado.filtroIES) return false;
            if (estado.filtroFluxo && af.tipo_fluxo !== estado.filtroFluxo) return false;
            if (estado.filtroContinente && af.continente && af.continente !== estado.filtroContinente) return false;
            if (modFiltro && !normFiltro(af.modalidade).includes(modFiltro)) return false;
            return true;
        });

        const missoesFiltradas = todasMissoes.filter(m => {
            if (semExecucao) return false;
            if (estado.filtroPPG && String(m.ppg_id || '') !== estado.filtroPPG) return false;
            if (estado.filtroIES && m.instituicao_id !== estado.filtroIES) return false;
            if (estado.filtroFluxo && m.tipo_fluxo !== estado.filtroFluxo) return false;
            if (estado.filtroContinente && m.continente_cod && m.continente_cod !== estado.filtroContinente) return false;
            if (modFiltro && !normFiltro(m.modalidade).includes(modFiltro)) return false;
            return true;
        });

        const execucaoItens = afastamentosFiltrados.map(af => {
            const fonte = String(af.fonte_recurso || 'capes').trim().toLowerCase();
            const cRaw = String(af.continente || '').trim().toUpperCase();
            return Object.assign({}, af, {
                instituicao_id: canonicaIES(af.instituicao_id || af.ies || ''),
                pais: af.pais_exibicao !== '—' ? af.pais_exibicao : '',
                continente_cod: cRaw,
                modalidade_grupo: grupoModalidade(af.modalidade, af.tipo_fluxo),
                fonte_recurso: fonte,
                qtd_bolsas: 1,
                qtd_bolsas_capes: fonte === 'capes' ? 1 : 0,
                qtd_bolsas_fap: fonte === 'fap' ? 1 : 0,
                qtd_bolsas_nao_capes: fonte !== 'capes' ? 1 : 0,
                formato: String(af.formato || '').trim().toLowerCase(),
            });
        }).concat(missoesFiltradas);

        const analiseItens = semExecucao
            ? mobFiltradas
            : (semBase ? execucaoItens : execucaoItens.concat(mobFiltradas));

        return {
            todasMob,
            todosEditais,
            todosAfastamentos,
            todasMissoes,
            mobFiltradas,
            editaisFiltrados,
            afastamentosFiltrados,
            missoesFiltradas,
            execucaoItens,
            analiseItens,
        };
    }

    function popularSelects() {
        const selIES = document.getElementById('mob-filtro-ies');
        if (selIES) {
            selIES.innerHTML = '<option value="">' + esc(tr('Todas as IES (%{n})', { n: IES_ORDEM.length })) + '</option>'
                + IES_ORDEM.map(sg => '<option value="' + esc(sg) + '">' + esc(sg) + '</option>').join('');
            if (estado.filtroIES && !IES_ORDEM.includes(estado.filtroIES)) estado.filtroIES = '';
            selIES.value = estado.filtroIES;
        }
        const selFl = document.getElementById('mob-filtro-fluxo');
        if (selFl) selFl.value = estado.filtroFluxo;
        const selCont = document.getElementById('mob-filtro-continente');
        if (selCont) selCont.value = estado.filtroContinente;
        const selRec = document.getElementById('mob-filtro-recorte');
        if (selRec) selRec.value = estado.filtroRecorte;
        const selPpg = document.getElementById('mob-filtro-ppg');
        if (selPpg) {
            const ppgSet = new Map();
            (estado.tema_ppg || []).forEach(p => {
                const d = (p && p.dados) || p || {};
                const val = String(d.codigo_ppg || d.nome_ppg || '').trim();
                const rot = [d.nome_ppg, d.ies].filter(Boolean).join(' · ') || val;
                if (val && !ppgSet.has(val)) ppgSet.set(val, rot);
            });
            (estado.afastamentos || []).concat(estado.missoes_trabalho || []).forEach(a => {
                const v = String(a.ppg_id || '').trim();
                if (v && !ppgSet.has(v)) ppgSet.set(v, v);
            });
            const ppgs = Array.from(ppgSet.entries()).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'));
            if (estado.filtroPPG && !ppgSet.has(estado.filtroPPG)) estado.filtroPPG = '';
            selPpg.innerHTML = '<option value="">' + esc(tr('Todos os PPGs')) + '</option>'
                + ppgs.map(([v, rot]) => '<option value="' + esc(v) + '">' + esc(rot) + '</option>').join('');
            selPpg.value = estado.filtroPPG;
        }
        const selMod = document.getElementById('mob-filtro-modalidade');
        if (selMod) {
            const todas = (estado.diagnostico_mobilidade || []).map(normalizarMobilidade);
            const grupos = (fl) => Array.from(new Set(todas.filter(d => d.tipo_fluxo === fl).map(d => d.modalidade_grupo).concat(fl === 'OUT' ? ['Missões de Trabalho'] : [])))
                .sort((a, b) => a.localeCompare(b, 'pt-BR'));
            const opt = (g) => '<option value="' + esc(g) + '">' + esc(tr(g)) + '</option>';
            selMod.innerHTML = '<option value="">' + esc(tr('Todas as Modalidades')) + '</option>'
                + '<optgroup label="' + esc(tr('Saída (OUT)')) + '">' + grupos('OUT').map(opt).join('') + '</optgroup>'
                + '<optgroup label="' + esc(tr('Entrada (IN)')) + '">' + grupos('IN').map(opt).join('') + '</optgroup>';
            selMod.value = estado.filtroModalidade;
        }
    }

    function ativarAba(idx, forcarAbertura = false) {
        const numIdx = typeof idx === 'number' ? idx : -1;
        estado.abaAtiva = numIdx;
        window.CGT.ativarAba({
            nav: '#mob-tabs-nav',
            indice: numIdx,
            rovingTabindex: false,
        });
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
                        tit.setAttribute('title', tr('Clique para recolher a tabela'));
                    }
                }
            });
        }
    }

    function contarFiltrosAtivos() {
        return [estado.filtroIES, estado.filtroFluxo, estado.filtroContinente, estado.filtroModalidade, estado.filtroRecorte, estado.filtroPPG]
            .filter(Boolean).length;
    }

    function atualizarBotaoFiltros() {
        window.CGT_FILTROS_GLOBAIS?.atualizarBotaoToggle('mob-filtros-toggle', {
            barra: 'mob-filtros-bar',
            aberto: estado.filtroAberto,
            ativos: contarFiltrosAtivos(),
        });
    }

    function injetarBotaoToggle() {
        window.CGT_FILTROS_GLOBAIS?.criarBotaoToggle({
            id: 'mob-filtros-toggle',
            controls: 'mob-filtros-bar',
            onClick: () => { estado.filtroAberto = !estado.filtroAberto; atualizarBotaoFiltros(); },
        });
    }

    function sincronizarLinkBeneficiarios() {
        const host = document.querySelector('#mob-secao-execucao .mob2-exec-acoes');
        if (!host) return;
        const s = (window.CGT_GATE && window.CGT_GATE.sessao) || null;
        const podeVerBenef = Boolean(s && (s.plataforma || s.papel === 'comite_administrativo' || s.papel === 'comite_gestor'));
        let link = document.getElementById('mob-link-beneficiarios');
        if (!podeVerBenef) {
            if (link) link.remove();
            return;
        }
        const baseRede = (window.CGT_ROTAS && typeof window.CGT_ROTAS.base === 'function')
            ? window.CGT_ROTAS.base()
            : '../../';
        if (!link) {
            link = document.createElement('a');
            link.id = 'mob-link-beneficiarios';
            link.className = 'gv-btn';
            host.appendChild(link);
        }
        link.href = baseRede + 'beneficiarios/';
        link.title = tr('Beneficiários');
        link.innerHTML = '<i class="fi fi-rr-users" aria-hidden="true"></i> ' + esc(tr('Beneficiários'));
    }

    function ligarEventosUI() {
        if (estado.inicializado) return;
        estado.inicializado = true;

        injetarBotaoToggle();
        sincronizarLinkBeneficiarios();
        document.addEventListener('cgt-sessao', sincronizarLinkBeneficiarios);
        if (window.CGT_GATE && window.CGT_GATE.pronta) {
            window.CGT_GATE.pronta.then(sincronizarLinkBeneficiarios).catch(() => {});
        }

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

        const selRecorte = document.getElementById('mob-filtro-recorte');
        if (selRecorte) {
            selRecorte.addEventListener('change', () => {
                estado.filtroRecorte = selRecorte.value;
                atualizarDashboard();
            });
        }
        const selPpgEl = document.getElementById('mob-filtro-ppg');
        if (selPpgEl) {
            selPpgEl.addEventListener('change', () => {
                estado.filtroPPG = selPpgEl.value;
                atualizarDashboard();
            });
        }

        if (btnLimpar) {
            btnLimpar.addEventListener('click', () => {
                estado.filtroIES = '';
                estado.filtroFluxo = '';
                estado.filtroContinente = '';
                estado.filtroModalidade = '';
                estado.filtroRecorte = 'execucao';
                estado.filtroPPG = '';
                if (selRecorte) selRecorte.value = 'execucao';
                if (selPpgEl) selPpgEl.value = '';
                if (selIES) selIES.value = '';
                if (selFl) selFl.value = '';
                if (selCont) selCont.value = '';
                if (selMod) selMod.value = '';
                atualizarDashboard();
            });
        }

        const toggleRecorteCard = document.getElementById('mob-fluxo-recorte-toggle');
        if (toggleRecorteCard) {
            toggleRecorteCard.querySelectorAll('.ioc-switch-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    estado.filtroRecorte = btn.getAttribute('data-recorte-card') || '';
                    if (selRecorte) selRecorte.value = estado.filtroRecorte;
                    atualizarDashboard();
                });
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
            chips.push({ tipo: 'ies', label: tr('IES: %{valor}', { valor: estado.filtroIES }) });
        }
        if (estado.filtroFluxo) {
            chips.push({ tipo: 'fluxo', label: tr('Fluxo: %{valor}', { valor: estado.filtroFluxo === 'IN' ? tr('Entrada (IN)') : tr('Saída (OUT)') }) });
        }
        if (estado.filtroContinente) {
            const contInfo = CONTINENTES_MAP[estado.filtroContinente];
            chips.push({ tipo: 'continente', label: tr('Região: %{valor}', { valor: contInfo ? contInfo.label : estado.filtroContinente }) });
        }
        if (estado.filtroModalidade) {
            chips.push({ tipo: 'modalidade', label: tr('Mod: %{valor}', { valor: tr(estado.filtroModalidade) }) });
        }
        if (estado.filtroRecorte) {
            chips.push({ tipo: 'recorte', label: tr('Recorte: %{valor}', { valor: estado.filtroRecorte === 'execucao' ? tr('Execução (2026+)') : tr('Linha de Base (2017–2024)') }) });
        }
        if (estado.filtroPPG) {
            chips.push({ tipo: 'ppg', label: tr('PPG: %{valor}', { valor: estado.filtroPPG }) });
        }

        if (chipsHost) {
            chipsHost.innerHTML = chips.map(c =>
                '<span class="cv-chip-ativo">'
                + esc(c.label)
                + '<button type="button" data-remover-mob-chip="' + esc(c.tipo) + '" aria-label="' + esc(tr('Remover filtro')) + '">×</button>'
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
                    } else if (t === 'recorte') {
                        estado.filtroRecorte = '';
                        const s = document.getElementById('mob-filtro-recorte');
                        if (s) s.value = '';
                    } else if (t === 'ppg') {
                        estado.filtroPPG = '';
                        const s = document.getElementById('mob-filtro-ppg');
                        if (s) s.value = '';
                    }
                    atualizarDashboard();
                });
            });
        }

        if (btnLimpar) {
            btnLimpar.classList.toggle('is-hidden', !chips.length);
        }

        if (pillResumo) {
            const totalBolsasFiltradas = recorte.mobFiltradas.reduce((s, d) => s + d.qtd_bolsas, 0);
            const escopoIES = estado.filtroIES ? estado.filtroIES : tr('%{n} IES', { n: IES_ORDEM.length });
            pillResumo.textContent = tr('%{escopo} · %{bolsas} Bolsas · %{editais} Editais · %{afast} Afastamentos', {
                escopo: escopoIES,
                bolsas: fmtInt(totalBolsasFiltradas),
                editais: recorte.editaisFiltrados.length,
                afast: recorte.afastamentosFiltrados.length,
            });
        }
    }

    function renderGraficoFluxoIES(recorte) {
        const host = document.getElementById('mob-chart-fluxo-ies');
        const badge = document.getElementById('mob-badge-fluxo-ies');
        const legHost = document.getElementById('mob-legenda-ies');
        if (!host) return;

        const toggleRecorteCard = document.getElementById('mob-fluxo-recorte-toggle');
        if (toggleRecorteCard) {
            toggleRecorteCard.querySelectorAll('.ioc-switch-btn').forEach(b => {
                b.classList.toggle('active', (b.getAttribute('data-recorte-card') || '') === estado.filtroRecorte);
            });
        }

        const itens = recorte.analiseItens || recorte.mobFiltradas;
        const metrica = estado.metricaFluxo;
        const siglas = IES_ORDEM.slice();
        itens.forEach(d => {
            if (d.instituicao_id && !siglas.includes(d.instituicao_id)) siglas.push(d.instituicao_id);
        });
        const linhas = siglas.map(sigla => {
            const docsIES = itens.filter(d => d.instituicao_id === sigla);
            const outDocs = docsIES.filter(d => d.tipo_fluxo === 'OUT');
            const inDocs = docsIES.filter(d => d.tipo_fluxo === 'IN');

            let valOut = 0;
            let valIn = 0;
            if (metrica === 'capes') {
                valOut = outDocs.reduce((s, d) => s + (d.qtd_bolsas_capes || 0), 0);
                valIn = inDocs.reduce((s, d) => s + (d.qtd_bolsas_capes || 0), 0);
            } else if (metrica === 'fap') {
                valOut = outDocs.reduce((s, d) => s + (d.qtd_bolsas_fap || (String(d.fonte_recurso || '').toLowerCase() === 'fap' ? (d.qtd_bolsas || 1) : 0)), 0);
                valIn = inDocs.reduce((s, d) => s + (d.qtd_bolsas_fap || (String(d.fonte_recurso || '').toLowerCase() === 'fap' ? (d.qtd_bolsas || 1) : 0)), 0);
            } else if (metrica === 'outras') {
                valOut = outDocs.reduce((s, d) => s + (d.qtd_bolsas_nao_capes || 0), 0);
                valIn = inDocs.reduce((s, d) => s + (d.qtd_bolsas_nao_capes || 0), 0);
            } else {
                valOut = outDocs.reduce((s, d) => s + (d.qtd_bolsas || 0), 0);
                valIn = inDocs.reduce((s, d) => s + (d.qtd_bolsas || 0), 0);
            }

            const desequilibrio = (valOut > 0 && valIn === 0) || (valIn > 0 && valOut === 0)
                || (valOut > 0 && valIn > 0 && (valOut / valIn >= 3 || valIn / valOut >= 3));
            const razaoTxt = (valOut === 0 && valIn === 0)
                ? ''
                : (valIn === 0 ? valOut + ':0' : (valOut === 0 ? '0:' + valIn : fmtDec(valOut / valIn, 1) + ':1'));

            return {
                sigla,
                valOut,
                valIn,
                total: valOut + valIn,
                razaoTxt,
                desequilibrio,
                capesTotal: docsIES.reduce((s, d) => s + (d.qtd_bolsas_capes || 0), 0),
            };
        });

        const somaOut = linhas.reduce((s, l) => s + l.valOut, 0);
        const somaIn = linhas.reduce((s, l) => s + l.valIn, 0);
        const somaTotal = somaOut + somaIn;

        if (badge) {
            badge.innerHTML = tr('Total: <strong>%{n}</strong>', { n: fmtInt(somaTotal) });
        }

        linhas.sort((a, b) => b.total - a.total);
        // Barras divergentes (3.8.5): OUT cresce para a esquerda e IN para a direita do mesmo eixo,
        // na mesma escala — a assimetria entre as IES e entre os sentidos fica pré-atentiva.
        const maxLado = Math.max(1, ...linhas.map(l => Math.max(l.valOut, l.valIn)));

        host.innerHTML = ''
            + '<div class="mob-div-cab" aria-hidden="true"><span>' + esc(tr('Saída (OUT)')) + '</span><span></span><span>' + esc(tr('Entrada (IN)')) + '</span></div>'
            + '<div class="ioc-bars-list casa-bars-list mob-ies-bars-list mob-div-lista">'
              + linhas.map(l => {
                  const wOut = l.valOut > 0 ? Math.max(2, l.valOut / maxLado * 100) : 0;
                  const wIn = l.valIn > 0 ? Math.max(2, l.valIn / maxLado * 100) : 0;
                  const isSel = estado.filtroIES === l.sigla;
                  const isDimmed = estado.filtroIES && !isSel;
                  const razaoBadge = l.razaoTxt
                      ? '<span class="mob-ratio-badge' + (l.desequilibrio ? ' mob-ratio-badge--deseq' : '') + '" title="' + esc(l.desequilibrio ? tr('Desequilíbrio acentuado OUT:IN') : tr('Razão OUT:IN')) + '">' + esc(l.razaoTxt) + '</span>'
                      : '';
                  return '<div class="ioc-bar-row casa-bar-row mob-div-linha' + (isSel ? ' selected' : '') + (isDimmed ? ' dimmed' : '') + '"'
                      + ' data-mob-ies="' + esc(l.sigla) + '" role="button" tabindex="0" aria-pressed="' + (isSel ? 'true' : 'false') + '"'
                      + ' title="' + esc(tr('%{sigla}: %{out} OUT, %{inn} IN', { sigla: l.sigla, out: fmtInt(l.valOut), inn: fmtInt(l.valIn) })) + '">'
                      + '<strong class="ioc-ies-sigla">' + esc(l.sigla) + razaoBadge + '</strong>'
                      + '<div class="mob-div-lado mob-div-lado--out">'
                        + (l.valOut > 0 ? '<span class="mob-div-val">' + fmtInt(l.valOut) + '</span><div class="mob-bar-seg mob-bar-seg-out" data-style-w="' + wOut.toFixed(1) + '%"></div>' : '')
                      + '</div>'
                      + '<div class="mob-div-eixo" aria-hidden="true"></div>'
                      + '<div class="mob-div-lado mob-div-lado--in">'
                        + (l.valIn > 0 ? '<div class="mob-bar-seg mob-bar-seg-in" data-style-w="' + wIn.toFixed(1) + '%"></div><span class="mob-div-val">' + fmtInt(l.valIn) + '</span>' : '')
                      + '</div>'
                    + '</div>';
              }).join('')
            + '</div>'
            + '<div class="mob-regioes-legenda-footer">'
              + '<span class="mob-reg-leg-item"><span class="mob-reg-dot mob-reg-dot-out"></span> ' + esc(tr('Saída (OUT)')) + '</span>'
              + '<span class="mob-reg-leg-divider">|</span>'
              + '<span class="mob-reg-leg-item"><span class="mob-reg-dot mob-reg-dot-in"></span> ' + esc(tr('Entrada (IN)')) + '</span>'
            + '</div>';

        host.querySelectorAll('[data-mob-ies]').forEach(row => {
            row.addEventListener('keydown', (ev) => {
                if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); row.click(); }
            });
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
                + ' title="' + esc(tr('%{label}: %{n} bolsas%{pct}', { label: l.label, n: fmtInt(l.qtd), pct: pct ? ' (' + pct + ')' : '' })) + '">'
                + '<span class="sna-barra-nome">' + esc(l.label) + '</span>'
                + '<span class="sna-barra-trilho" aria-hidden="true"><span class="sna-barra-fill" data-style-w="' + largura.toFixed(1) + '%"></span></span>'
                + '<span class="sna-barra-val">' + fmtInt(l.qtd) + (pct ? '<small>' + pct + '</small>' : '') + '</span>'
                + '</li>';
        }).join('') + '</ul>';
    }

    function renderGraficoModalidades(recorte) {
        const host = document.getElementById('mob-chart-modalidades');
        const badge = document.getElementById('mob-badge-modalidades');
        if (!host) return;

        const itens = recorte.analiseItens || recorte.mobFiltradas;
        const colunas = ['OUT', 'IN'].map(fluxo => {
            const docs = itens.filter(d => d.tipo_fluxo === fluxo);
            const total = docs.reduce((s, d) => s + (d.qtd_bolsas || 0), 0);
            const mapa = new Map();
            docs.forEach(d => mapa.set(d.modalidade_grupo, (mapa.get(d.modalidade_grupo) || 0) + (d.qtd_bolsas || 0)));
            const linhas = Array.from(mapa.entries())
                .map(([k, n]) => ({ cod: k, label: tr(k), qtd: n }))
                .sort((a, b) => b.qtd - a.qtd);
            return { fluxo, total, linhas };
        });

        const nGrupos = colunas.reduce((s, c) => s + c.linhas.length, 0);
        if (badge) badge.textContent = nGrupos === 1 ? tr('1 modalidade') : tr('%{n} modalidades', { n: nGrupos });

        if (!nGrupos) {
            host.innerHTML = '<div class="sna-vazio"><strong>' + esc(tr('Nenhuma bolsa no recorte')) + '</strong><span>' + esc(tr('Ajuste ou limpe os filtros.')) + '</span></div>';
            return;
        }

        host.innerHTML = '<div class="mob-mod-colunas">' + colunas.filter(c => c.linhas.length).map(c => {
            const visiveis = c.linhas.slice(0, MAX_MODALIDADES);
            const resto = c.linhas.slice(MAX_MODALIDADES);
            const restoQtd = resto.reduce((s, l) => s + l.qtd, 0);
            const restoLabel = resto.length === 1
                ? tr('+ 1 outra modalidade (%{qtd} bolsas):', { qtd: fmtInt(restoQtd) })
                : tr('+ %{n} outras modalidades (%{qtd} bolsas):', { n: resto.length, qtd: fmtInt(restoQtd) });
            return '<div class="mob-mod-col">'
                + '<h4 class="sna-subtit">' + esc(c.fluxo === 'OUT' ? tr('Saída · brasileiros no exterior') : tr('Entrada · estrangeiros no Brasil'))
                + ' <span class="mob-mod-total">' + fmtInt(c.total) + '</span></h4>'
                + barrasMobHTML(visiveis, c.total, 'mod', estado.filtroModalidade)
                + (resto.length ? '<p class="sna-mais">' + esc(restoLabel) + ' '
                    + esc(resto.map(l => l.label + ' ' + fmtInt(l.qtd)).join(' · ')) + '</p>' : '')
                + '</div>';
        }).join('') + '</div>'
            + '<p class="sna-mais">' + esc(tr('Professor Visitante: a linha de base não distingue Júnior e Sênior.')) + '</p>';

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
            host.innerHTML = '<div class="sna-vazio"><strong>' + esc(tr('Nenhuma bolsa no recorte')) + '</strong><span>' + esc(tr('Ajuste ou limpe os filtros.')) + '</span></div>';
            return;
        }
        const seg = (cod, n, classe, rot) => n
            ? '<button type="button" class="mob-fluxo-seg ' + classe + (estado.filtroFluxo === cod ? ' is-sel' : '') + (estado.filtroFluxo && estado.filtroFluxo !== cod ? ' is-dim' : '') + '"'
              + ' data-style-grow="' + n + '" data-fluxo-seg="' + cod + '" title="' + esc(tr('%{fluxo}: %{n} bolsas (%{pct}) · clique para filtrar', { fluxo: rot, n: fmtInt(n), pct: pct(n) })) + '"></button>'
            : '';

        host.innerHTML = ''
            + '<div class="d6-nota-esq mob-resumo-esq">'
              + '<span class="d6-nota-lbl">' + esc(tr('Linha de base 2017–2024')) + '</span>'
              + '<div class="d6-nota-val"><strong>' + fmtInt(total) + '</strong></div>'
              + '<span class="d6-nota-base">' + esc(tr('bolsas · %{reg} registros · %{ies} IES', { reg: fmtInt(docs.length), ies: nIes })) + '</span>'
            + '</div>'
            + '<div class="mob-resumo-dir">'
              + '<div class="mob-fluxo-barra">'
                + seg('OUT', out, 'mob-bar-seg-out', tr('Saída')) + seg('IN', inn, 'mob-bar-seg-in', tr('Entrada'))
              + '</div>'
              + '<div class="mob-fluxo-leg">'
                + '<span data-style-grow="' + Math.max(out, 1) + '"><i class="mob-reg-dot mob-reg-dot-out"></i>' + esc(tr('Saída')) + ' <strong>' + fmtInt(out) + '</strong> <small>' + pct(out) + '</small><br><em>' + esc(tr('brasileiros no exterior')) + '</em></span>'
                + '<span data-style-grow="' + Math.max(inn, 1) + '"><i class="mob-reg-dot mob-reg-dot-in"></i>' + esc(tr('Entrada')) + ' <strong>' + fmtInt(inn) + '</strong> <small>' + pct(inn) + '</small><br><em>' + esc(tr('estrangeiros no Brasil')) + '</em></span>'
              + '</div>'
              + '<div class="mob-fin">'
                + '<span class="mob-fin-lbl">' + esc(tr('Financiamento')) + '</span>'
                + '<span>CAPES <strong>' + fmtInt(capes) + '</strong> <small>' + pct(capes) + '</small></span>'
                + '<span>' + esc(tr('Outras agências')) + ' <strong>' + fmtInt(total - capes) + '</strong> <small>' + pct(total - capes) + '</small></span>'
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

        const temExec = temExecucao();
        if (!temExec) {
            const orc = orcadoBolsas();
            const orcTxt = orc.valor ? tr(': %{valor} orçados em bolsas para %{ano},', { valor: b(fmtMi(orc.valor)), ano: orc.exercicio }) : ':';
            linhas.push({ estado: 'pend', html: tr('Execução não iniciada%{orc} nenhuma cota ou seleção cadastrada', { orc: orcTxt }), acao: 'exec', rotulo: tr('Cadastrar') });
        }
        const faltaCat = sem(d => !d.categoria_beneficiario);
        const faltaFmt = sem(d => !d.formato);
        if (faltaCat || faltaFmt) {
            const oq = (faltaCat && faltaFmt)
                ? tr('categoria do beneficiário e formato')
                : (faltaCat ? tr('categoria do beneficiário') : tr('formato'));
            linhas.push({ estado: 'pend', html: tr('Linha de base sem %{campos} (%{n} registros)', { campos: oq, n: b(fmtInt(Math.max(faltaCat, faltaFmt))) }), acao: 'completar', rotulo: tr('Completar') });
        }
        linhas.push({ estado: 'info', html: tr('País e BRICS: não se aplicam à linha de base agregada; serão medidos na execução') });
        const iesCom = new Set(todas.filter(d => d.qtd_bolsas > 0).map(d => d.instituicao_id));
        const semMob = IES_ORDEM.filter(i => !iesCom.has(i));
        linhas.push(semMob.length
            ? { estado: 'pend', html: tr('%{ies} sem mobilidade registrada', { ies: b(semMob.join(', ')) }) }
            : { estado: 'ok', html: tr('%{n} IES com mobilidade', { n: b(iesCom.size + '/' + (IES_ORDEM.length || iesCom.size)) }) });
        const temOut = todas.some(d => d.tipo_fluxo === 'OUT' && d.qtd_bolsas > 0);
        const temIn = todas.some(d => d.tipo_fluxo === 'IN' && d.qtd_bolsas > 0);
        if (temOut && temIn) linhas.push({ estado: 'ok', html: tr('Fluxos de saída e de entrada registrados') });

        const nPend = linhas.filter(l => l.estado === 'pend').length;
        host.innerHTML = ''
            + '<div class="sna-pend-head">'
              + '<h3 class="sna-pend-tit">' + esc(tr('Situação da rede')) + '</h3>'
              + '<span class="sna-pend-cont' + (nPend ? ' is-pend' : ' is-ok') + '">' + esc(nPend ? (nPend === 1 ? tr('1 pendência') : tr('%{n} pendências', { n: nPend })) : tr('Sem pendências')) + '</span>'
            + '</div>'
            + '<ul class="sna-pend-lista">'
            + linhas.map(l => '<li class="sna-pend-item is-' + l.estado + '">'
                + '<span class="gv-dot gv-dot--' + ({ ok: 'ok', pend: 'aviso', info: 'neutro' })[l.estado] + '" aria-hidden="true"></span>'
                + '<span class="sr-only">' + esc(({ ok: tr('Concluído: '), pend: tr('Pendente: '), info: tr('Informação: ') })[l.estado]) + '</span>'
                + '<span class="sna-pend-txt">' + l.html + '</span>'
                + (l.acao ? '<button type="button" class="sna-pend-acao" data-mob-acao="' + l.acao + '">' + esc(l.rotulo) + '</button>' : '')
                + '</li>').join('')
            + '</ul>';

        host.querySelectorAll('[data-mob-acao]').forEach(btn => {
            btn.addEventListener('click', () => {
                const acao = btn.getAttribute('data-mob-acao');
                if (acao === 'exec' || acao === 'completar') {
                    const sec = document.getElementById(acao === 'exec' ? 'mob-secao-execucao' : 'mob-completar');
                    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
                } else {
                    irParaTabelasMob(0);
                }
            });
        });
    }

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
        const docs = recorte.analiseItens || recorte.mobFiltradas;
        const comPais = docs.filter(d => d.pais);
        const total = docs.reduce((s, d) => s + (d.qtd_bolsas || 0), 0);
        const brics = docs.filter(d => d.is_brics);
        const totBrics = brics.reduce((s, d) => s + (d.qtd_bolsas || 0), 0);
        if (badge) badge.innerHTML = tr('BRICS: <strong>%{n}</strong>', { n: fmtInt(totBrics) });

        if (!comPais.length) {
            host.innerHTML = '<div class="sna-vazio"><strong>' + esc(tr('País não informado')) + '</strong>'
                + '<span>' + esc(tr('Nenhum dos %{n} registros tem país informado.', { n: fmtInt(docs.length) })) + '</span></div>';
            return;
        }
        const mapa = new Map();
        brics.forEach(d => mapa.set(d.pais, (mapa.get(d.pais) || 0) + (d.qtd_bolsas || 0)));
        const linhas = Array.from(mapa.entries()).map(([p, q]) => ({ cod: p, label: p, qtd: q })).sort((a, b) => b.qtd - a.qtd);
        host.innerHTML = (linhas.length
            ? barrasMobHTML(linhas, totBrics, null, '')
            : '<div class="sna-vazio"><strong>' + esc(tr('Nenhum registro com país BRICS no recorte')) + '</strong></div>')
            + '<p class="sna-mais">' + esc(tr('%{brics} de %{total} (%{pct}%) com país BRICS', { brics: fmtInt(totBrics), total: fmtInt(total), pct: total ? Math.round(totBrics / total * 100) : 0 }))
            + (comPais.length < docs.length ? ' · ' + esc(tr('%{n} registros ainda sem país', { n: fmtInt(docs.length - comPais.length) })) : '') + '</p>';
    }

    function renderGraficoRegioes(recorte) {
        const host = document.getElementById('mob-chart-regioes');
        const badge = document.getElementById('mob-badge-regioes');
        if (!host) return;

        const itens = recorte.analiseItens || recorte.mobFiltradas;
        const contOrdem = ['EUROPA', 'AMERICA_LATINA_CARIBE', 'AMERICA_NORTE', 'AFRICA', 'OCEANIA', 'ASIA'];
        const linhas = contOrdem.map(cCod => {
            const contInfo = CONTINENTES_MAP[cCod] || { label: cCod, cor: '#64748b' };
            const docsCont = itens.filter(d => d.continente_cod === cCod);
            const outTotal = docsCont.filter(d => d.tipo_fluxo === 'OUT').reduce((s, d) => s + (d.qtd_bolsas || 0), 0);
            const inTotal = docsCont.filter(d => d.tipo_fluxo === 'IN').reduce((s, d) => s + (d.qtd_bolsas || 0), 0);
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

        linhas.sort((a, b) => b.total - a.total);
        const maxLado = Math.max(1, ...linhas.map(l => Math.max(l.outTotal, l.inTotal)));
        const somaGeral = linhas.reduce((s, l) => s + l.total, 0);

        if (badge && estado.abaGeo === 'cont') {
            badge.innerHTML = tr('Circulação Global: <strong>%{n}</strong>', { n: fmtInt(somaGeral) });
        }

        host.innerHTML = ''
            + '<div class="mob-div-cab" aria-hidden="true"><span>' + esc(tr('Destino (OUT)')) + '</span><span></span><span>' + esc(tr('Origem (IN)')) + '</span></div>'
            + '<div class="ioc-bars-list casa-bars-list mob-ies-bars-list mob-div-lista">'
              + linhas.map(l => {
                  const wOut = l.outTotal > 0 ? Math.max(2, l.outTotal / maxLado * 100) : 0;
                  const wIn = l.inTotal > 0 ? Math.max(2, l.inTotal / maxLado * 100) : 0;
                  const isSel = estado.filtroContinente === l.cod;
                  const isDimmed = estado.filtroContinente && !isSel;

                  return '<div class="ioc-bar-row casa-bar-row mob-div-linha' + (isSel ? ' selected' : '') + (isDimmed ? ' dimmed' : '') + '"'
                      + ' data-cont-bar="' + esc(l.cod) + '" role="button" tabindex="0" aria-pressed="' + (isSel ? 'true' : 'false') + '"'
                      + ' title="' + esc(tr('%{label}: %{out} OUT, %{inn} IN', { label: l.label, out: fmtInt(l.outTotal), inn: fmtInt(l.inTotal) })) + '">'
                      + '<strong class="ioc-ies-sigla truncate-ellipsis">' + esc(l.label) + '</strong>'
                      + '<div class="mob-div-lado mob-div-lado--out">'
                        + (l.outTotal > 0 ? '<span class="mob-div-val">' + fmtInt(l.outTotal) + '</span><div class="mob-bar-seg mob-bar-seg-out" data-style-w="' + wOut.toFixed(1) + '%"></div>' : '')
                      + '</div>'
                      + '<div class="mob-div-eixo" aria-hidden="true"></div>'
                      + '<div class="mob-div-lado mob-div-lado--in">'
                        + (l.inTotal > 0 ? '<div class="mob-bar-seg mob-bar-seg-in" data-style-w="' + wIn.toFixed(1) + '%"></div><span class="mob-div-val">' + fmtInt(l.inTotal) + '</span>' : '')
                      + '</div>'
                    + '</div>';
              }).join('')
            + '</div>'
            + '<div class="mob-regioes-legenda-footer">'
              + '<span class="mob-reg-leg-item"><span class="mob-reg-dot mob-reg-dot-out"></span> ' + esc(tr('Saída (OUT)')) + '</span>'
              + '<span class="mob-reg-leg-divider">|</span>'
              + '<span class="mob-reg-leg-item"><span class="mob-reg-dot mob-reg-dot-in"></span> ' + esc(tr('Entrada (IN)')) + '</span>'
            + '</div>';

        host.querySelectorAll('[data-cont-bar]').forEach(row => {
            row.addEventListener('keydown', (ev) => {
                if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); row.click(); }
            });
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
            || (estado.bolsas || []).length || (estado.afastamentos || []).length
            || (estado.missoes_trabalho || []).length);
    }

    function fmtMi(v) {
        const n = Number(v) || 0;
        if (n >= 1e6) return tr('R$ %{valor} mi', { valor: (n / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) });
        return 'R$ ' + Math.round(n).toLocaleString('pt-BR');
    }
    function orcadoBolsas() {
        const linhas = (estado.orcamento || []).filter(o => /^bolsas(_mobilidade)?$/.test(String(o.rubrica || '')));
        const anos = Array.from(new Set(linhas.map(o => String(o.exercicio)))).sort((a, b) => Number(a) - Number(b) || a.localeCompare(b));
        const atual = String(new Date().getFullYear());
        const exercicio = anos.includes(atual) ? atual : (anos[0] || atual);
        const doAno = linhas.filter(o => String(o.exercicio) === exercicio
            && (!estado.filtroIES || o.escopo !== 'ies' || String(o.ies || o.instituicao_id || '') === estado.filtroIES));
        return { exercicio, valor: doAno.reduce((s, o) => s + Number(o.aprovado || 0), 0), n: doAno.length };
    }

    function renderCardExecucao(recorte) {
        const host = document.getElementById('mob-chart-execucao');
        const badge = document.getElementById('mob-badge-execucao');
        const retornoWrap = document.getElementById('mob-retorno-wrap');
        if (!host) return;
        if (retornoWrap) retornoWrap.hidden = !temExecucao();

        const orc = orcadoBolsas();
        const cotas = (estado.bolsas_cotas || [])
            .filter(c => !estado.filtroIES || String(c.ies || '') === estado.filtroIES)
            .reduce((s, c) => s + (Number(c.quantidade) || 0), 0);
        const editais = recorte.editaisFiltrados;
        const vagas = editais.reduce((s, ed) => s + (ed.vagas || 0), 0);
        const inscritos = editais.reduce((s, ed) => s + (ed.inscritos || 0), 0);
        const bolsistas = recorte.afastamentosFiltrados.length + (estado.bolsas || []).length;
        const nMissoes = (recorte.missoesFiltradas || []).length;
        const ativosTot = bolsistas + nMissoes;
        const pctConv = (a, b) => b > 0 ? Math.round((a / b) * 100) + '%' : '';

        const convCotas = pctConv(vagas, cotas);
        const convSel = pctConv(bolsistas, vagas || inscritos);

        const etapas = [
            { n: tr('Orçado %{ano}', { ano: orc.exercicio }), v: orc.valor ? fmtMi(orc.valor) : 'R$ 0', d: orc.n ? (orc.n === 1 ? tr('rubrica Bolsas de mobilidade · 1 linha') : tr('rubrica Bolsas de mobilidade · %{n} linhas', { n: orc.n })) : tr('sem rubrica de bolsas no orçamento'), st: orc.valor ? 'ok' : 'neutro' },
            { n: tr('Cotas'), v: fmtInt(cotas), d: tr('bolsas distribuídas por IES e modalidade'), st: cotas ? 'ok' : (orc.valor ? 'aviso' : 'neutro') },
            { n: tr('Seleções'), v: fmtInt(editais.length), d: (editais.length ? tr('%{vagas} vagas · %{inscritos} inscritos', { vagas: fmtInt(vagas), inscritos: fmtInt(inscritos) }) : tr('editais internos publicados')) + (convCotas ? ' · ' + tr('%{p} das cotas', { p: convCotas }) : ''), st: editais.length ? 'ok' : (cotas ? 'aviso' : 'neutro') },
            { n: tr('Bolsistas & Missões'), v: fmtInt(ativosTot), d: tr('%{b} bolsas · %{m} missões', { b: fmtInt(bolsistas), m: fmtInt(nMissoes) }) + (convSel ? ' · ' + tr('conv. %{p}', { p: convSel }) : ''), st: ativosTot ? 'ok' : (editais.length ? 'aviso' : 'neutro') },
            { n: tr('Retorno / Prestação'), v: ativosTot ? '<span id="mob-exec-retorno-n">—</span>' : '—', d: tr('janela 60d e interstício OUT'), st: 'neutro', html: true },
        ];
        document.querySelectorAll('[data-mob-cad-top]').forEach(btn => {
            if (btn._ligado) return;
            btn._ligado = true;
            btn.addEventListener('click', () => {
                if (typeof window.CGT_MOBILIDADE_ABRIR_CADASTRO === 'function') window.CGT_MOBILIDADE_ABRIR_CADASTRO(Number(btn.getAttribute('data-mob-cad-top')));
            });
        });
        document.querySelectorAll('[data-mob-solicitar-missao]').forEach(btn => {
            if (btn._ligado) return;
            btn._ligado = true;
            btn.addEventListener('click', () => {
                const rota = window.CGT_ROTAS && typeof window.CGT_ROTAS.rota === 'function'
                    ? window.CGT_ROTAS.rota('pedido')
                    : '/redes/pedido/';
                window.location.href = rota + '?rubrica=missoes_trabalho';
            });
        });
        if (badge) badge.textContent = temExecucao() ? tr('%{b} bolsas · %{m} missões', { b: fmtInt(bolsistas), m: fmtInt(nMissoes) }) : tr('Não iniciada');

        host.innerHTML = '<ol class="mob2-etapas">' + etapas.map(e => '<li class="mob2-etapa' + (e.st === 'neutro' ? ' is-vazia' : '') + '">'
                + '<span class="mob2-etapa-n"><span class="gv-dot gv-dot--' + e.st + '" aria-hidden="true"></span>' + esc(e.n) + '</span>'
                + '<strong class="mob2-etapa-v">' + (e.html ? e.v : esc(e.v)) + '</strong>'
                + '<span class="mob2-etapa-d">' + esc(e.d) + '</span>'
            + '</li>').join('') + '</ol>'
            + (!cotas && orc.valor
                ? '<p class="mob2-nota"><span class="gv-dot gv-dot--aviso" aria-hidden="true"></span> ' + tr('O orçamento de %{ano} já prevê <strong>%{valor}</strong> em bolsas de mobilidade, mas nenhuma cota foi distribuída.', { ano: esc(orc.exercicio), valor: esc(fmtMi(orc.valor)) }) + '</p>'
                : '');
    }

    // Categorias aceitas pelo cadastro: pos_graduando, docente, pesquisador, gestor, tecnico.
    function categoriaPelaModalidade(mod) {
        const m = String(mod || '').toLowerCase();
        if (/gradua[çc][ãa]o/.test(m)) return '';
        if (/p[óo]s-?doutorado|pesquisador/.test(m)) return 'pesquisador';
        if (/doutorado|mestrado|p[óo]s-gradua/.test(m)) return 'pos_graduando';
        if (/professor|c[áa]tedra/.test(m)) return 'docente';
        if (/t[ée]cnic/.test(m)) return 'tecnico';
        return '';
    }
    const ROT_CAT = { pos_graduando: tr('pós-graduando'), docente: tr('docente'), pesquisador: tr('pesquisador'), gestor: tr('gestor'), tecnico: tr('técnico') };

    function planoCompletar() {
        const todas = estado.diagnostico_mobilidade || [];
        const semCat = todas.filter(d => !d.categoria_beneficiario);
        const cat = semCat.map(d => ({ d, v: categoriaPelaModalidade(d.modalidade) })).filter(x => x.v);
        const manuais = {};
        semCat.filter(d => !categoriaPelaModalidade(d.modalidade)).forEach(d => { const k = d.modalidade || tr('sem modalidade'); manuais[k] = (manuais[k] || 0) + 1; });
        const fmt = todas.filter(d => !d.formato);
        return { total: todas.length, semCat: semCat.length, cat, manuais, fmt };
    }

    function renderCompletar() {
        const sec = document.getElementById('mob-completar');
        if (!sec) return;
        const P = planoCompletar();
        const C = estado.completar;
        if (!P.total || (!P.semCat && !P.fmt.length)) { sec.hidden = true; return; }
        sec.hidden = false;
        const usarCat = C.categoria && P.cat.length > 0;
        const usarFmt = C.formato && P.fmt.length > 0;
        const nAplicar = (usarCat ? 1 : 0) + (usarFmt ? 1 : 0);
        const porCat = {};
        P.cat.forEach(x => { porCat[x.v] = (porCat[x.v] || 0) + 1; });
        const manuaisTxt = Object.entries(P.manuais).sort((a, b) => b[1] - a[1])
            .map(([k, n]) => k + ' (' + n + ')').join(', ');
        const chk = (k, on, dis) => '<input type="checkbox" class="mob2-chk" data-comp="' + k + '"' + (on ? ' checked' : '') + (dis ? ' disabled' : '') + '>';

        sec.innerHTML = '<div class="gv-head">'
              + '<div><h2 class="gv-tit" id="mob-completar-tit">' + esc(tr('Completar a linha de base')) + '</h2>'
              + '<p class="gv-sub">' + esc(tr('Os %{n} registros são agregados (IES × continente × modalidade). Nem todo campo cabe nesse nível. Veja o que dá para preencher em lote.', { n: fmtInt(P.total) })) + '</p></div>'
              + '<button type="button" class="gv-btn gv-btn--primario" data-comp-aplicar' + (nAplicar && !C.salvando ? '' : ' disabled') + '>'
                + esc(C.salvando ? tr('Aplicando…') : (nAplicar === 1 ? tr('Aplicar 1 preenchimento') : tr('Aplicar %{n} preenchimentos', { n: nAplicar }))) + '</button>'
            + '</div>'
            + '<div class="mob2-tab-wrap"><table class="mob2-tab"><thead><tr><th scope="col" class="mob2-c-sel"><span class="sr-only">' + esc(tr('Aplicar')) + '</span></th><th scope="col">' + esc(tr('Campo')) + '</th><th scope="col">' + esc(tr('Proposta')) + '</th><th scope="col" class="tb-num">' + esc(tr('Registros')) + '</th></tr></thead><tbody>'
              + '<tr><td>' + chk('categoria', usarCat, !P.cat.length) + '</td><th scope="row">' + esc(tr('Categoria do beneficiário')) + '</th>'
                + '<td>' + (P.semCat
                    ? esc(tr('Deduzir da modalidade: %{resumo}.', { resumo: Object.entries(porCat).map(([k, n]) => ROT_CAT[k] + ' ' + n).join(' · ') }))
                      + (manuaisTxt ? ' <span class="mob2-mut">' + esc(tr('Ficam para indicar à mão: %{itens}.', { itens: manuaisTxt })) + '</span>' : '')
                    : esc(tr('Já preenchida.'))) + '</td>'
                + '<td class="tb-num">' + esc(tr('%{a} de %{b}', { a: fmtInt(P.cat.length), b: fmtInt(P.semCat) })) + '</td></tr>'
              + '<tr><td>' + chk('formato', usarFmt, !P.fmt.length) + '</td><th scope="row">' + esc(tr('Formato')) + '</th>'
                + '<td>' + (P.fmt.length ? tr('Marcar como <strong>presencial</strong>: as modalidades da linha de base são estadias no exterior ou no Brasil.') : esc(tr('Já preenchido.'))) + '</td>'
                + '<td class="tb-num">' + fmtInt(P.fmt.length) + '</td></tr>'
              + '<tr class="is-na"><td></td><th scope="row">' + esc(tr('Com acordo')) + '</th><td>' + esc(tr('Não dá para deduzir. Fica “não informado” e não conta como pendência.')) + '</td><td class="tb-num">—</td></tr>'
              + '<tr class="is-na"><td></td><th scope="row">' + esc(tr('País · BRICS · ano')) + '</th><td>' + esc(tr('Cada registro agrega um continente e o período 2017–2024. Não se aplica à linha de base.')) + '</td><td class="tb-num">—</td></tr>'
            + '</tbody></table></div>'
            + '<p class="mob2-erro" role="alert"' + (C.erro ? '' : ' hidden') + '>' + esc(C.erro) + '</p>';

        sec.querySelectorAll('[data-comp]').forEach(c => c.addEventListener('change', () => {
            estado.completar[c.getAttribute('data-comp')] = c.checked; renderCompletar();
        }));
        const btn = sec.querySelector('[data-comp-aplicar]');
        if (btn) btn.addEventListener('click', aplicarCompletar);
    }

    async function aplicarCompletar() {
        const P = planoCompletar();
        const C = estado.completar;
        const mapa = new Map();
        if (C.categoria) P.cat.forEach(x => mapa.set(x.d.id, Object.assign(mapa.get(x.d.id) || {}, { categoria_beneficiario: x.v })));
        if (C.formato) P.fmt.forEach(d => mapa.set(d.id, Object.assign(mapa.get(d.id) || {}, { formato: 'presencial' })));
        if (!mapa.size) return;
        if (!window.confirm(tr('Atualizar %{n} registros da linha de base?', { n: mapa.size }))) return;
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || location.pathname.split('/').filter(Boolean)[0];
        const token = localStorage.getItem('cgt_token');
        const headers = Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {});
        C.salvando = true; C.erro = ''; renderCompletar();
        let falhas = 0;
        const porId = new Map((estado.diagnostico_mobilidade || []).map(d => [d.id, d]));
        const ids = Array.from(mapa.keys());
        for (let i = 0; i < ids.length; i += 8) {
            await Promise.all(ids.slice(i, i + 8).map(async id => {
                try {
                    const r = await fetch('/api/mobilidade/' + encodeURIComponent(rede) + '/diagnostico/' + encodeURIComponent(id), { method: 'PUT', headers, body: JSON.stringify(mapa.get(id)) });
                    if (!r.ok) throw new Error(String(r.status));
                    Object.assign(porId.get(id) || {}, mapa.get(id));
                } catch (e) { falhas++; }
            }));
        }
        C.salvando = false;
        C.erro = falhas ? (falhas === 1 ? tr('1 registro não foi atualizado. Tente de novo.') : tr('%{n} registros não foram atualizados. Tente de novo.', { n: falhas })) : '';
        if (window.CGT_FORM && window.CGT_FORM.toast) window.CGT_FORM.toast(falhas ? tr('Parte dos registros não foi atualizada.') : tr('Linha de base atualizada.'), falhas ? 'erro' : undefined);
        atualizarDashboard();
    }

    function atualizarTabelasAbas(recorte) {
        const c0 = document.getElementById('mob-tab-count-0');
        const c1 = document.getElementById('mob-tab-count-1');
        const c2 = document.getElementById('mob-tab-count-2');
        const c3 = document.getElementById('mob-tab-count-3');

        if (c0) c0.textContent = String(recorte.afastamentosFiltrados.length);
        if (c1) c1.textContent = String((recorte.missoesFiltradas || []).length);
        if (c2) c2.textContent = String(recorte.editaisFiltrados.length);
        if (c3) c3.textContent = String(recorte.mobFiltradas.length);

        if (typeof estado.atualizarBlocos === 'function') {
            estado.atualizarBlocos([
                {
                    docs: recorte.afastamentosFiltrados,
                    totalOriginal: recorte.todosAfastamentos.length,
                },
                {
                    docs: recorte.missoesFiltradas || [],
                    totalOriginal: (recorte.todasMissoes || []).length,
                },
                {
                    docs: recorte.editaisFiltrados,
                    totalOriginal: recorte.todosEditais.length,
                },
                {
                    docs: recorte.mobFiltradas,
                    totalOriginal: recorte.todasMob.length,
                },
            ]);
        }

        ativarAba(estado.abaAtiva >= 0 ? estado.abaAtiva : 0, true);
    }

    // Formato só aparece quando há informação real; enquanto não houver, é
    // pendência na Situação da rede (o "presencial" antigo era default do banco).
    function renderGraficoFormato(recorte) {
        const sec = document.getElementById('mob-secao-formato');
        const host = document.getElementById('mob-chart-formato');
        const badge = document.getElementById('mob-badge-formato');
        if (!host || !sec) return;

        const docs = recorte.analiseItens || recorte.mobFiltradas;
        const informados = docs.filter(d => ['presencial', 'virtual', 'hibrido'].includes(d.formato));
        sec.hidden = !informados.length;
        if (sec.hidden) return;

        const soma = (f) => informados.filter(d => d.formato === f).reduce((s, d) => s + d.qtd_bolsas, 0);
        const linhas = [
            { cod: 'presencial', label: tr('Presencial'), qtd: soma('presencial') },
            { cod: 'virtual', label: tr('Virtual'), qtd: soma('virtual') },
            { cod: 'hibrido', label: tr('Híbrido'), qtd: soma('hibrido') },
        ];
        const totInf = linhas.reduce((s, l) => s + l.qtd, 0);
        const semInf = docs.filter(d => !d.formato).reduce((s, d) => s + d.qtd_bolsas, 0);
        if (badge) badge.textContent = tr('%{n} bolsas', { n: fmtInt(totInf) });
        host.innerHTML = barrasMobHTML(linhas, totInf, null, '')
            + (semInf ? '<p class="sna-mais">' + esc(tr('%{n} bolsas sem formato informado', { n: fmtInt(semInf) })) + '</p>' : '');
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
        const seguro30 = [];
        const semCad = [];
        const semPrest = [];
        const iesComMob = new Set();

        bolsas.forEach(item => {
            const d = item.dados || item;
            const ies = canonicaIES(d.instituicao_id || d.ies || '');
            if (ies) iesComMob.add(ies);
            const nome = d.bolsista_nome || d.beneficiario_nome || d.beneficiario || d.nome || ies || tr('Bolsista');
            const st = String(d.status || '').toLowerCase();
            const fluxo = String(d.tipo_fluxo || 'OUT').trim().toUpperCase();
            const dtIniStr = d.data_inicio || '';
            const dtFimStr = d.data_retorno_brasil || d.data_fim || d.termino || '';

            if (!d.apolice_seguro && !d.apolice_arquivo_id && st !== 'cancelada' && st !== 'rascunho') {
                const dtIni = dtIniStr ? new Date(String(dtIniStr).slice(0, 10) + 'T00:00:00') : null;
                const diasDesdeIni = dtIni && !Number.isNaN(dtIni.getTime()) ? Math.round((hoje - dtIni) / 86400000) : 0;
                if (!dtIni || diasDesdeIni <= 30) {
                    seguro30.push({ nome, ies });
                }
            }
            if (dtFimStr) {
                const dtFim = new Date(String(dtFimStr).slice(0, 10) + 'T00:00:00');
                if (!Number.isNaN(dtFim.getTime())) {
                    const diffDias = Math.round((dtFim - hoje) / 86400000);
                    if (diffDias >= -60 && diffDias <= 60 && st !== 'concluida' && st !== 'cancelada') {
                        const vencido = String(d.situacao_retorno || '').toLowerCase() === 'vencido' || diffDias < 0;
                        retorno60.push({ nome, ies, dias: diffDias, data: String(dtFimStr).slice(0, 10), vencido });
                    }
                }
            }
            // Interstício aplica-se exclusivamente a bolsas OUT (3.7.5 / 3.8.5)
            if (fluxo === 'OUT' && (st === 'em_intersticio' || d.intersticio_ativo === true || d.intersticio_fim)) {
                const fimInt = d.intersticio_fim ? String(d.intersticio_fim).slice(0, 10) : tr('Em curso');
                emIntersticio.push({ nome, ies, fim: fimInt });
            }
            if (d.cadastro_completo === false || st === 'aguardando_beneficiario') {
                semCad.push({ nome, ies });
            }
            if ((st === 'concluida' || st === 'em_intersticio') && d.prestacao_enviada === false) {
                semPrest.push({ nome, ies });
            }
        });
        (recorte.missoesFiltradas || []).forEach(m => { if (m.instituicao_id) iesComMob.add(m.instituicao_id); });
        const iesSemMob = IES_ORDEM.filter(s => !iesComMob.has(s));

        const totalMon = retorno60.length + emIntersticio.length + seguro30.length + semCad.length + semPrest.length;
        if (badge) badge.textContent = totalMon === 1 ? tr('1 alerta') : tr('%{n} alertas', { n: totalMon });
        const nRet = document.getElementById('mob-exec-retorno-n');
        if (nRet) nRet.textContent = fmtInt(retorno60.length + emIntersticio.length);

        if (!totalMon && !iesSemMob.length) {
            host.innerHTML = '<div class="ioc-loading-box">' + esc(tr('Nenhum alerta de seguro, retorno, interstício ou prestação no recorte.')) + '</div>';
            return;
        }

        host.innerHTML = ''
            + '<div class="grid-auto-fit">'
              + '<div class="mob-exec-box">'
                + '<strong class="text-sm">' + esc(tr('Retorno em até 60 dias (%{n})', { n: retorno60.length })) + '</strong>'
                + (retorno60.length
                    ? '<ul class="mob-exec-lista">'
                      + retorno60.slice(0, 5).map(r => '<li>' + esc(r.nome) + (r.ies ? ' (' + esc(r.ies) + ')' : '') + ' — ' + esc(r.data) + (r.vencido ? ' <span class="tb-badge tb-danger">' + esc(tr('retorno vencido')) + '</span>' : '') + '</li>').join('')
                      + '</ul>'
                    : '<p class="mob-exec-vazio-txt">' + esc(tr('Sem retornos pendentes na janela.')) + '</p>')
              + '</div>'
              + '<div class="mob-exec-box">'
                + '<strong class="text-sm">' + esc(tr('Interstício OUT (%{n}) · Seguro 30d (%{s})', { n: emIntersticio.length, s: seguro30.length })) + '</strong>'
                + (emIntersticio.length || seguro30.length
                    ? '<ul class="mob-exec-lista">'
                      + emIntersticio.slice(0, 3).map(r => '<li>' + tr('Interstício: %{item} — até %{data}', { item: esc(r.nome) + (r.ies ? ' (' + esc(r.ies) + ')' : ''), data: esc(r.fim) }) + '</li>').join('')
                      + seguro30.slice(0, 3).map(r => '<li>' + tr('Apólice pendente (30d): %{item}', { item: esc(r.nome) + (r.ies ? ' (' + esc(r.ies) + ')' : '') }) + '</li>').join('')
                      + '</ul>'
                    : '<p class="mob-exec-vazio-txt">' + esc(tr('Nenhum interstício ou apólice pendente.')) + '</p>')
              + '</div>'
              + '<div class="mob-exec-box">'
                + '<strong class="text-sm">' + esc(tr('Forms 9.9 / 9.10 e Cobertura IES')) + '</strong>'
                + '<ul class="mob-exec-lista">'
                  + '<li>' + esc(tr('Sem Form 9.9: %{n} · Sem Form 9.10: %{p}', { n: semCad.length, p: semPrest.length })) + '</li>'
                  + '<li>' + (iesSemMob.length ? esc(tr('IES sem mobilidade na execução: %{ies}', { ies: iesSemMob.join(', ') })) : esc(tr('Todas as IES com mobilidade registrada.'))) + '</li>'
                + '</ul>'
              + '</div>'
            + '</div>';
    }

    function baseVazia() {
        return !estado.diagnostico_mobilidade.length
            && !estado.editais_internos.length
            && !estado.afastamentos.length
            && !estado.bolsas.length
            && !(estado.missoes_trabalho || []).length
            && !(estado.bolsas_cotas || []).length;
    }

    function setHidden(el, ocultar) {
        if (el) el.hidden = !!ocultar;
    }

    function renderRoteiro() {
        const sec = document.getElementById('mob-roteiro');
        if (!sec) return;
        const etapas = [
            [tr('Linha de base (2017–2024)'), tr('Totais agregados de bolsas IN e OUT por IES, continente, modalidade e agência de fomento.'), tr('Cadastrar linha de base'), 0],
            [tr('Seleções internas e chamadas'), tr('Editais internos e chamadas de mobilidade publicados pelas IES da rede, com vagas e inscritos.'), tr('Cadastrar seleção'), 1],
            [tr('Afastamentos e concessões'), tr('Bolsistas e afastamentos em curso, com país de destino ou origem, formato e prazo de retorno.'), tr('Cadastrar afastamento'), 2],
        ];
        sec.hidden = false;
        sec.innerHTML = '<div class="gv-onb">'
            + '<h3 class="gv-onb-tit" id="mob-rot-tit">' + esc(tr('Ainda não há registros de mobilidade acadêmica internacional')) + '</h3>'
            + '<p class="gv-onb-txt">' + esc(tr('Esta dimensão reúne a linha de base histórica (2017–2024) e a execução das bolsas e afastamentos da rede a partir de 2026.')) + '</p>'
            + '<ol class="gv-etapas">' + etapas.map((e, i) => '<li class="gv-etapa">'
                + '<span class="gv-etapa-num" aria-hidden="true">' + (i + 1) + '</span>'
                + '<div class="gv-etapa-txt"><strong>' + esc(e[0]) + '</strong><span>' + esc(e[1]) + '</span></div>'
                + '<button type="button" class="gv-btn' + (i === 0 ? ' gv-btn--primario' : '') + '" data-mob-roteiro-aba="' + e[3] + '">' + esc(e[2]) + '</button></li>').join('')
            + '</ol></div>';
        sec.querySelectorAll('[data-mob-roteiro-aba]').forEach(btn => btn.addEventListener('click', () => {
            if (typeof window.CGT_MOBILIDADE_ABRIR_CADASTRO === 'function') {
                window.CGT_MOBILIDADE_ABRIR_CADASTRO(Number(btn.getAttribute('data-mob-roteiro-aba')));
            }
        }));
    }

    function atualizarDashboard() {
        atualizarBotaoFiltros();
        const recorte = obterDadosFiltrados();
        const roteiro = document.getElementById('mob-roteiro');
        const grade = document.querySelector('.mob-grade');
        const secExec = document.getElementById('mob-secao-execucao');
        const secFluxo = document.getElementById('mob-secao-fluxo-ies');
        const secReg = document.getElementById('mob-secao-regioes');
        const secMod = document.getElementById('mob-secao-modalidades');
        const secFmt = document.getElementById('mob-secao-formato');
        const secTab = document.getElementById('mob-secao-tabelas');

        if (baseVazia()) {
            renderRoteiro();
            [grade, secExec, secFmt, secTab].forEach(el => setHidden(el, true));
            atualizarTabelasAbas(recorte);
            return;
        }

        if (roteiro) { roteiro.hidden = true; roteiro.innerHTML = ''; }
        [grade, secExec, secFluxo, secReg, secMod, secTab].forEach(el => setHidden(el, false));

        renderBarraFiltrosStatus(recorte);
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
        const _fgQs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
            ? window.CGT_FILTROS_GLOBAIS.queryString()
            : '';
        if (_fgQs && window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.obter === 'function') {
            const fg = window.CGT_FILTROS_GLOBAIS.obter();
            if (fg.ies && !estado.filtroIES) estado.filtroIES = fg.ies;
        }
        estado.diagnostico_mobilidade = Array.isArray(dados && dados.diagnostico_mobilidade)
            ? dados.diagnostico_mobilidade : [];
        estado.editais_internos = Array.isArray(dados && dados.editais_internos)
            ? dados.editais_internos : [];
        estado.afastamentos = Array.isArray(dados && dados.afastamentos)
            ? dados.afastamentos : [];
        estado.bolsas = Array.isArray(dados && dados.bolsas)
            ? dados.bolsas : [];
        estado.missoes_trabalho = Array.isArray(dados && dados.missoes_trabalho)
            ? dados.missoes_trabalho : [];
        estado.tema_ppg = Array.isArray(dados && dados.tema_ppg)
            ? dados.tema_ppg : [];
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
