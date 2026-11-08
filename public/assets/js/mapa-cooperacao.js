/**
 * mapa-cooperacao.js — Dashboard Gerencial da Dimensão 2 (Cooperação e Visibilidade Internacional)
 *
 * Estrutura do Dashboard Gerencial (sem cards de KPI no topo):
 * 1. Barra de Filtros Globais (Topo): IES (6 universidades da rede ou 'Todas'), Período (Ano),
 *    Status (Vigente/Encerrado) e Tema Estratégico da Proposta.
 * 2. Primeira Linha (60% / 40%):
 *    - Esquerda (60%): Mapa de Cooperação Internacional interativo (D3.js, alternando entre Países e
 *      Regiões/Blocos Econômicos: América Latina/Caribe, BRICS, Europa, África, Ásia, América do Norte e Oceania).
 *    - Direita (40%): Evolução Temporal de Acordos por Ano (comparando o crescimento das 6 IES da rede).
 * 3. Segunda Linha (Análise Complementar + Programas Conjuntos):
 *    - Distribuição por Tipo de Instrumento (Gráfico de Rosca/Pizza).
 *    - Top Países Parceiros (Gráfico de Barras Horizontais).
 *    - Programas Conjuntos — Dupla Titulação e Cotutela (Discentes beneficiados e PPGs envolvidos por IES).
 * 4. Seção Inferior (Detalhamento): Tabela de Acordos e Convênios no rodapé respondendo dinamicamente aos filtros.
 */
(function () {
    'use strict';

    const D3_CDN       = 'https://cdn.jsdelivr.net/npm/d3@7/dist/d3.min.js';
    const TOPOJSON_CDN = 'https://cdn.jsdelivr.net/npm/topojson-client@3/dist/topojson-client.min.js';
    const PAISES_URL   = '/assets/dados/paises.json';
    const PRAZO_MS     = 8000;

    const IES_PADRAO_REDE = ['UFG', 'UNIFESP', 'UFRRJ', 'URCA', 'IF Goiano', 'UNISC'];
    const CORES_IES = [
        '#2563EB', // Azul (UFG / 1ª IES)
        '#16A34A', // Verde (UNIFESP / 2ª IES)
        '#D97706', // Âmbar (UFRRJ / 3ª IES)
        '#7C3AED', // Roxo (URCA / 4ª IES)
        '#0891B2', // Ciano (IF Goiano / 5ª IES)
        '#DC2626', // Vermelho (UNISC / 6ª IES)
        '#4F46E5',
        '#0D9488',
    ];

    const CORES_INSTRUMENTOS = [
        '#2563EB', // Convênio
        '#16A34A', // Acordo de Cooperação
        '#D97706', // Memorando de Entendimento
        '#7C3AED', // Acadêmica / Científica
        '#0891B2', // Multissetorial / Inovação
        '#DB2777', // Cotutela / Dupla Titulação
        '#64748B', // Outros
    ];

    const CONTINENTES = [
        { chave: 'america_latina_caribe', nome: 'América Latina/Caribe', cor: '#0D9488' },
        { chave: 'america_norte',         nome: 'América do Norte',      cor: '#0284C7' },
        { chave: 'europa',                nome: 'Europa',                cor: '#2563EB' },
        { chave: 'africa',                nome: 'África',                cor: '#7C3AED' },
        { chave: 'asia',                  nome: 'Ásia',                  cor: '#DC2626' },
        { chave: 'oceania',               nome: 'Oceania',               cor: '#16A34A' },
    ];

    const BLOCOS_ECONOMICOS = [
        {
            chave: 'uniao_europeia',
            nome: 'União Europeia',
            cor: '#2563EB',
            paises: new Set(['AUT','BEL','BGR','HRV','CYP','CZE','DNK','EST','FIN','FRA','DEU','GRC','HUN','IRL','ITA','LVA','LTU','LUX','MLT','NLD','POL','PRT','ROU','SVK','SVN','ESP','SWE'])
        },
        {
            chave: 'brics',
            nome: 'BRICS',
            cor: '#D97706',
            paises: new Set(['BRA','RUS','IND','CHN','ZAF','SAU','EGY','ARE','ETH','IRN'])
        },
        {
            chave: 'mercosul',
            nome: 'Mercosul',
            cor: '#059669',
            paises: new Set(['BRA','ARG','PRY','URY','BOL','VEN'])
        },
    ];

    const paisesByIso  = {};
    const paisesByNome = {};

    let mapaApi = null;
    let mapaEmMontagem = null;
    let catalogoOk = false;
    let controlesLigados = false;

    const estadoDash = {
        todosDocs: [],
        iesRede: [],
        temasRede: [],
        cotutelas: [],
        diagnostico: [],
        coresPorIes: {},
        atualizarTabela: null,
        modoEvolucao: 'combo', // 'combo' | 'linhas'
        modoMapa: 'paises',    // 'paises' | 'regioes'
        filtros: {
            ies: '',
            ano: '',
            status: '',
            tema: '',        // chave normalizada do tema estratégico
            temaLabel: '',   // nome legível do tema estratégico
            regiao: '',      // chave de BLOCOS_REGIOES
            regiaoLabel: '', // nome legível do bloco/região
            pais: '',        // chave de país (ISO3 ou nome normalizado)
            paisLabel: '',   // nome legível do país selecionado
            tipo: '',        // chave normalizada do tipo de instrumento
            tipoLabel: '',   // rótulo legível do tipo selecionado
        },
    };

    function esc(s) {
        if (window.CGT && typeof window.CGT.esc === 'function') return window.CGT.esc(s);
        if (s === null || s === undefined) return '';
        return String(s).replace(/[&<>"']/g, c => (
            { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
        ));
    }

    function loadScript(src) {
        return new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = src;
            s.async = false;
            s.onload = () => resolve();
            s.onerror = () => reject(new Error('Falha ao carregar ' + src));
            document.head.appendChild(s);
        });
    }

    function ensureDependencias() {
        return Promise.all([
            window.d3 ? null : loadScript(D3_CDN),
            window.topojson ? null : loadScript(TOPOJSON_CDN),
        ]);
    }

    function comPrazo(promessa, oQue) {
        return new Promise((resolve, reject) => {
            const t = setTimeout(
                () => reject(new Error('Tempo esgotado: ' + oQue)), PRAZO_MS);
            promessa.then(
                v => { clearTimeout(t); resolve(v); },
                e => { clearTimeout(t); reject(e); },
            );
        });
    }

    function chaveTexto(v) {
        return String(v == null ? '' : v)
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
    }

    async function carregarPaises() {
        if (catalogoOk) return;
        try {
            const resp = await fetch(PAISES_URL, { cache: 'no-cache' });
            if (!resp.ok) throw new Error('HTTP ' + resp.status);
            const json = await resp.json();
            const lista = (json && Array.isArray(json.paises)) ? json.paises : [];
            lista.forEach(p => {
                if (!p || !p.iso3) return;
                paisesByIso[p.iso3] = p;
                paisesByNome[chaveTexto(p.nome)] = p;
                if (p.nome_en) paisesByNome[chaveTexto(p.nome_en)] = p;
            });
            catalogoOk = Object.keys(paisesByIso).length > 0;
        } catch (e) {
            console.warn('[mapa-cooperacao] aviso ao carregar paises.json:', e);
        }
    }

    function extrairAno(v) {
        if (!v) return null;
        if (typeof v === 'object' && typeof v.toDate === 'function') {
            const d = v.toDate();
            return d && isFinite(d.getTime()) ? String(d.getFullYear()) : null;
        }
        const m = /^(\d{4})/.exec(String(v).trim());
        if (!m) return null;
        const n = Number(m[1]);
        return (n >= 1980 && n <= 2100) ? String(n) : null;
    }

    function dataFimIso(v) {
        if (!v) return '';
        if (typeof v === 'object' && typeof v.toDate === 'function') {
            const d = v.toDate();
            return d && isFinite(d.getTime()) ? d.toISOString().slice(0, 10) : '';
        }
        const s = String(v).trim();
        let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
        if (m) return `${m[1]}-${m[2]}-${m[3]}`;
        m = /^(\d{4})-(\d{2})$/.exec(s);
        if (m) return `${m[1]}-${m[2]}-31`;
        m = /^(\d{4})$/.exec(s);
        if (m) return `${m[1]}-12-31`;
        m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
        if (m) return `${m[3]}-${m[2]}-${m[1]}`;
        return '';
    }

    function calcularStatusVigencia(doc) {
        if (!doc) return 'encerrado';
        if (doc.vigente === false) return 'encerrado';
        const st = chaveTexto(doc.status || '');
        if (['encerrado', 'vencido', 'cancelada', 'cancelado', 'suspenso', 'suspensa'].includes(st)) {
            return 'encerrado';
        }
        if (doc.vigente === true) return 'vigente';
        const fimBruto = doc.fim || doc.data_fim || '';
        const fimIso = dataFimIso(fimBruto);
        if (!fimIso) {
            return st === 'em_negociacao' ? 'encerrado' : 'vigente';
        }
        const hojeIso = new Date().toISOString().slice(0, 10);
        return fimIso >= hojeIso ? 'vigente' : 'encerrado';
    }

    function classificarInstrumento(doc) {
        const bruto = String(doc.tipo_parceria || doc.tipo || 'outro').trim();
        const k = chaveTexto(bruto);
        if (k.includes('convenio') || k === 'convênio') {
            return { chave: 'convenio', label: 'Convênio' };
        }
        if (k.includes('cooperacao') || k.includes('cooperação') || k === 'acordo_cooperacao') {
            return { chave: 'cooperacao', label: 'Acordo de Cooperação' };
        }
        if (k.includes('memorando') || k.includes('mou')) {
            return { chave: 'memorando', label: 'Memorando de Entendimento' };
        }
        if (k.includes('academica') || k.includes('cientifica')) {
            return { chave: 'academica_cientifica', label: 'Cooperação Acadêmica / Científica' };
        }
        if (k.includes('multissetorial') || k.includes('inovacao')) {
            return { chave: 'multissetorial_inovacao', label: 'Parceria Multissetorial / Inovação' };
        }
        if (k.includes('cotutela') || k.includes('dupla')) {
            return { chave: 'cotutela', label: 'Cotutela / Dupla Titulação' };
        }
        const limpo = bruto.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase());
        return { chave: k || 'outro', label: limpo || 'Outro Instrumento' };
    }

    function normalizarDoc(c) {
        const paisBruto = String(c.pais == null ? '' : c.pais).trim();
        const achado = paisesByNome[chaveTexto(paisBruto)] || paisesByIso[paisBruto.toUpperCase()];
        const iso3 = achado ? achado.iso3 : null;
        const nomePais = achado ? achado.nome : (paisBruto || 'Não informado');
        const chavePais = iso3 || chaveTexto(nomePais);
        const regiaoPais = achado ? (achado.regiao || '') : String(c.regiao || '').trim();
        const isBrics = achado ? !!achado.brics : !!c.brics;
        const ies = String(c.instituicao_id || c.ies || '').trim() || 'Não informada';
        const ano = extrairAno(c.inicio || c.data_inicio || c.ano || c.criado_em);
        const statusVig = calcularStatusVigencia(c);
        const inst = classificarInstrumento(c);
        const temaBruto = String(c.tema || c.tema_id || '').trim();
        const temaChave = chaveTexto(temaBruto);

        return Object.assign({}, c, {
            instituicao_id: ies,
            ies: ies,
            pais: nomePais,
            pais_iso3: iso3,
            _chavePais: chavePais,
            _nomePais: nomePais,
            _regiao: regiaoPais,
            _brics: isBrics,
            _ano: ano,
            status_vigencia: statusVig,
            _tipoChave: inst.chave,
            _tipoLabel: inst.label,
            _temaChave: temaChave,
            _temaLabel: temaBruto,
            tipo: esc(inst.label),
        });
    }

    function docPertenceAoGrupo(doc, chave) {
        if (!doc || !chave) return true;
        const cont = CONTINENTES.find(c => c.chave === chave);
        if (cont) return doc._regiao === chave;
        const bloco = BLOCOS_ECONOMICOS.find(b => b.chave === chave);
        if (bloco) {
            const iso = doc.pais_iso3 || (paisesByNome[chaveTexto(doc.pais)] && paisesByNome[chaveTexto(doc.pais)].iso3);
            return !!(iso && bloco.paises.has(iso));
        }
        return false;
    }

    function resolverIesDaRede(diagnostico, docs) {
        const set = new Set();
        (diagnostico || []).forEach(d => {
            const s = String((d && (d.sigla || d.ies || d.id)) || '').trim();
            if (s) set.add(s);
        });
        IES_PADRAO_REDE.forEach(s => set.add(s));
        (docs || []).forEach(d => {
            const s = String(d.instituicao_id || d.ies || '').trim();
            if (s && s !== 'Não informada') set.add(s);
        });

        const lista = Array.from(set).sort((a, b) => {
            const ia = IES_PADRAO_REDE.indexOf(a);
            const ib = IES_PADRAO_REDE.indexOf(b);
            if (ia >= 0 && ib >= 0) return ia - ib;
            if (ia >= 0) return -1;
            if (ib >= 0) return 1;
            return a.localeCompare(b, 'pt-BR');
        });

        const cores = {};
        lista.forEach((sigla, idx) => {
            cores[sigla] = CORES_IES[idx % CORES_IES.length];
        });
        estadoDash.iesRede = lista;
        estadoDash.coresPorIes = cores;
    }

    function resolverTemasDaRede(temasApi, docs) {
        const mapa = new Map();
        (temasApi || []).forEach(t => {
            const nome = String((t && (t.nome || t.titulo || t.id)) || '').trim();
            if (!nome) return;
            const ch = chaveTexto(nome);
            if (!mapa.has(ch)) mapa.set(ch, { chave: ch, nome: nome });
        });
        (docs || []).forEach(d => {
            if (!d._temaChave || !d._temaLabel) return;
            if (!mapa.has(d._temaChave)) {
                mapa.set(d._temaChave, { chave: d._temaChave, nome: d._temaLabel });
            }
        });
        estadoDash.temasRede = Array.from(mapa.values()).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    }

    /* ---------- Filtragem Cruzada ---------- */

    function filtrarDocs(opcoesIgnorar) {
        const ign = opcoesIgnorar || {};
        const f = estadoDash.filtros;
        return estadoDash.todosDocs.filter(d => {
            if (!ign.ies && f.ies && d.instituicao_id !== f.ies) return false;
            if (!ign.ano && f.ano && String(d._ano || '') !== String(f.ano)) return false;
            if (!ign.status && f.status && d.status_vigencia !== f.status) return false;
            if (!ign.tema && f.tema && d._temaChave !== f.tema) return false;
            if (!ign.regiao && f.regiao && !docPertenceAoGrupo(d, f.regiao)) return false;
            if (!ign.pais && f.pais && d._chavePais !== f.pais) return false;
            if (!ign.tipo && f.tipo && d._tipoChave !== f.tipo) return false;
            return true;
        });
    }

    /* ---------- Barra de Filtros Globais (Topo) ---------- */

    function popularSelectsGlobais() {
        const selIes = document.getElementById('coop-filtro-ies');
        const selAno = document.getElementById('coop-filtro-ano');
        const selStatus = document.getElementById('coop-filtro-status');
        const selTema = document.getElementById('coop-filtro-tema');

        if (selIes) {
            const contagemPorIes = {};
            estadoDash.todosDocs.forEach(d => {
                contagemPorIes[d.instituicao_id] = (contagemPorIes[d.instituicao_id] || 0) + 1;
            });
            const atual = estadoDash.filtros.ies;
            selIes.innerHTML = '<option value="">Todas as IES (' + estadoDash.iesRede.length + ')</option>'
                + estadoDash.iesRede.map(sigla => {
                    const qtd = contagemPorIes[sigla] || 0;
                    return '<option value="' + esc(sigla) + '"' + (atual === sigla ? ' selected' : '') + '>'
                        + esc(sigla) + ' (' + qtd + ' acordo' + (qtd === 1 ? '' : 's') + ')'
                        + '</option>';
                }).join('');
        }

        if (selAno) {
            const anosSet = new Set();
            estadoDash.todosDocs.forEach(d => {
                if (d._ano) anosSet.add(d._ano);
            });
            const anos = Array.from(anosSet).sort((a, b) => Number(b) - Number(a));
            const atual = estadoDash.filtros.ano;
            selAno.innerHTML = '<option value="">Todos os anos</option>'
                + anos.map(a => '<option value="' + esc(a) + '"' + (String(atual) === String(a) ? ' selected' : '') + '>'
                    + esc(a) + '</option>').join('');
        }

        if (selStatus) {
            selStatus.value = estadoDash.filtros.status || '';
        }

        if (selTema) {
            const contagemPorTema = {};
            estadoDash.todosDocs.forEach(d => {
                if (d._temaChave) {
                    contagemPorTema[d._temaChave] = (contagemPorTema[d._temaChave] || 0) + 1;
                }
            });
            const atual = estadoDash.filtros.tema;
            selTema.innerHTML = '<option value="">Todos os temas estratégicos (' + estadoDash.temasRede.length + ')</option>'
                + estadoDash.temasRede.map(t => {
                    const qtd = contagemPorTema[t.chave] || 0;
                    return '<option value="' + esc(t.chave) + '" data-tema-nome="' + esc(t.nome) + '"' + (atual === t.chave ? ' selected' : '') + '>'
                        + esc(t.nome) + ' (' + qtd + ')'
                        + '</option>';
                }).join('');
        }
    }

    function renderizarChipsAtivos() {
        const hostChips = document.getElementById('coop-chips-ativos');
        const btnLimpar = document.getElementById('coop-btn-limpar');
        if (!hostChips) return;

        const f = estadoDash.filtros;
        const chips = [];

        if (f.ies) {
            chips.push({ chave: 'ies', label: 'IES: ' + f.ies });
        }
        if (f.ano) {
            chips.push({ chave: 'ano', label: 'Ano: ' + f.ano });
        }
        if (f.status) {
            chips.push({ chave: 'status', label: 'Status: ' + (f.status === 'vigente' ? 'Vigente' : 'Encerrado') });
        }
        if (f.tema) {
            const nomeCurto = (f.temaLabel || f.tema).length > 34
                ? (f.temaLabel || f.tema).slice(0, 32) + '…'
                : (f.temaLabel || f.tema);
            chips.push({ chave: 'tema', label: 'Tema: ' + nomeCurto });
        }
        if (f.regiao) {
            const ehBloco = BLOCOS_ECONOMICOS.some(b => b.chave === f.regiao);
            chips.push({ chave: 'regiao', label: (ehBloco ? 'Bloco: ' : 'Continente: ') + (f.regiaoLabel || f.regiao) });
        }
        if (f.pais) {
            chips.push({ chave: 'pais', label: 'País: ' + (f.paisLabel || f.pais) });
        }
        if (f.tipo) {
            chips.push({ chave: 'tipo', label: 'Instrumento: ' + (f.tipoLabel || f.tipo) });
        }

        hostChips.innerHTML = chips.map(c =>
            '<button type="button" class="coop-chip-filtro" data-remover-filtro="' + esc(c.chave) + '" title="Remover filtro ' + esc(c.label) + '">'
            + '<span>' + esc(c.label) + '</span>'
            + '<span class="coop-chip-x" aria-hidden="true">&times;</span>'
            + '</button>'
        ).join('');

        if (btnLimpar) {
            btnLimpar.hidden = chips.length === 0;
        }
    }

    function ligarControlesGlobais() {
        if (controlesLigados) return;
        controlesLigados = true;

        const selIes = document.getElementById('coop-filtro-ies');
        const selAno = document.getElementById('coop-filtro-ano');
        const selStatus = document.getElementById('coop-filtro-status');
        const selTema = document.getElementById('coop-filtro-tema');
        const btnLimpar = document.getElementById('coop-btn-limpar');
        const hostChips = document.getElementById('coop-chips-ativos');

        if (selIes) {
            selIes.addEventListener('change', () => {
                estadoDash.filtros.ies = selIes.value || '';
                atualizarDashboardCompleto();
            });
        }
        if (selAno) {
            selAno.addEventListener('change', () => {
                estadoDash.filtros.ano = selAno.value || '';
                atualizarDashboardCompleto();
            });
        }
        if (selStatus) {
            selStatus.addEventListener('change', () => {
                estadoDash.filtros.status = selStatus.value || '';
                atualizarDashboardCompleto();
            });
        }
        if (selTema) {
            selTema.addEventListener('change', () => {
                const val = selTema.value || '';
                const opt = selTema.options[selTema.selectedIndex];
                const nome = opt ? (opt.getAttribute('data-tema-nome') || '') : '';
                estadoDash.filtros.tema = val;
                estadoDash.filtros.temaLabel = nome;
                atualizarDashboardCompleto();
            });
        }
        if (btnLimpar) {
            btnLimpar.addEventListener('click', () => {
                estadoDash.filtros.ies = '';
                estadoDash.filtros.ano = '';
                estadoDash.filtros.status = '';
                estadoDash.filtros.tema = '';
                estadoDash.filtros.temaLabel = '';
                estadoDash.filtros.regiao = '';
                estadoDash.filtros.regiaoLabel = '';
                estadoDash.filtros.pais = '';
                estadoDash.filtros.paisLabel = '';
                estadoDash.filtros.tipo = '';
                estadoDash.filtros.tipoLabel = '';
                if (mapaApi && typeof mapaApi.back === 'function') mapaApi.back();
                popularSelectsGlobais();
                atualizarDashboardCompleto();
            });
        }
        if (hostChips) {
            hostChips.addEventListener('click', (ev) => {
                const btn = ev.target.closest('[data-remover-filtro]');
                if (!btn) return;
                const ch = btn.getAttribute('data-remover-filtro');
                if (ch === 'pais') {
                    estadoDash.filtros.pais = '';
                    estadoDash.filtros.paisLabel = '';
                    if (mapaApi && typeof mapaApi.back === 'function') mapaApi.back();
                } else if (ch === 'regiao') {
                    estadoDash.filtros.regiao = '';
                    estadoDash.filtros.regiaoLabel = '';
                } else if (ch === 'tema') {
                    estadoDash.filtros.tema = '';
                    estadoDash.filtros.temaLabel = '';
                } else if (ch === 'tipo') {
                    estadoDash.filtros.tipo = '';
                    estadoDash.filtros.tipoLabel = '';
                } else if (ch in estadoDash.filtros) {
                    estadoDash.filtros[ch] = '';
                }
                popularSelectsGlobais();
                atualizarDashboardCompleto();
            });
        }

        document.querySelectorAll('[data-modo-evol]').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('[data-modo-evol]').forEach(b => b.classList.remove('ativo'));
                btn.classList.add('ativo');
                estadoDash.modoEvolucao = btn.getAttribute('data-modo-evol') || 'combo';
                renderGraficoEvolucao();
            });
        });

        document.querySelectorAll('[data-modo-mapa]').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('[data-modo-mapa]').forEach(b => b.classList.remove('ativo'));
                btn.classList.add('ativo');
                const novoModo = btn.getAttribute('data-modo-mapa') || 'paises';
                if (estadoDash.modoMapa !== novoModo) {
                    estadoDash.modoMapa = novoModo;
                    // Limpar seleção de continente/bloco ao trocar de aba
                    estadoDash.filtros.regiao = '';
                    estadoDash.filtros.regiaoLabel = '';
                    if (estadoDash.filtros.pais) {
                        estadoDash.filtros.pais = '';
                        estadoDash.filtros.paisLabel = '';
                        if (mapaApi && typeof mapaApi.back === 'function') mapaApi.back();
                    }
                    atualizarDashboardCompleto();
                }
            });
        });
    }

    /* ---------- 1. Mapa de Cooperação Internacional (60% Esquerda) ---------- */

    function elVazio() {
        return document.getElementById('cv-mapa-vazio');
    }

    function avisoMapa(texto, sobreDesenho) {
        const el = elVazio();
        if (!el) return;
        const host = document.getElementById('cv-mapa-host');
        if (host && el.parentNode !== host) host.appendChild(el);
        el.textContent = texto || '';
        el.style.display       = texto ? 'flex' : 'none';
        el.style.alignItems    = sobreDesenho ? 'flex-end' : '';
        el.style.paddingBottom = sobreDesenho ? '10px' : '';
        el.style.pointerEvents = sobreDesenho ? 'none' : '';
    }

    function alternarFiltroRegiao(chave) {
        const itemObj = CONTINENTES.find(c => c.chave === chave) || BLOCOS_ECONOMICOS.find(b => b.chave === chave);
        if (!itemObj) return;
        if (estadoDash.filtros.regiao === chave) {
            estadoDash.filtros.regiao = '';
            estadoDash.filtros.regiaoLabel = '';
        } else {
            estadoDash.filtros.regiao = chave;
            estadoDash.filtros.regiaoLabel = itemObj.nome;
            if (estadoDash.filtros.pais) {
                estadoDash.filtros.pais = '';
                estadoDash.filtros.paisLabel = '';
                if (mapaApi && typeof mapaApi.back === 'function') mapaApi.back();
            }
        }
        atualizarDashboardCompleto();
    }

    function renderBarraRegioesMapa() {
        const barra = document.getElementById('cv-mapa-regioes-barra');
        const legenda = document.getElementById('cv-mapa-legenda');
        if (!barra) return;

        // Aba Países: Exibe apenas a legenda de intensidades por cor
        if (estadoDash.modoMapa === 'paises') {
            barra.style.display = 'none';
            if (legenda) legenda.style.display = 'flex';
            return;
        }

        // Abas Continentes ou Blocos Econômicos: Exibe apenas a barra de pills correspondente
        if (legenda) legenda.style.display = 'none';
        barra.style.display = 'flex';

        const ehBlocos = estadoDash.modoMapa === 'blocos';
        const listaItens = ehBlocos ? BLOCOS_ECONOMICOS : CONTINENTES;
        const labelBarra = ehBlocos ? 'Blocos Econômicos:' : 'Continentes:';

        // Conta acordos por continente ou bloco considerando filtros globais exceto regiao e pais
        const docsContexto = filtrarDocs({ regiao: true, pais: true });
        const contagem = {};
        listaItens.forEach(b => { contagem[b.chave] = 0; });

        docsContexto.forEach(d => {
            listaItens.forEach(b => {
                if (docPertenceAoGrupo(d, b.chave)) {
                    contagem[b.chave]++;
                }
            });
        });

        const regiaoAtiva = estadoDash.filtros.regiao;

        const pillsHtml = listaItens.map(b => {
            const qtd = contagem[b.chave] || 0;
            const ativo = regiaoAtiva === b.chave;
            const vazio = qtd === 0 && !ativo;
            return '<button type="button" class="coop-regiao-pill'
                + (ativo ? ' ativo' : '')
                + (vazio ? ' vazio' : '')
                + '" data-regiao-chave="' + esc(b.chave) + '" title="Filtrar por ' + esc(b.nome) + ' (' + qtd + ' acordo' + (qtd === 1 ? '' : 's') + ')">'
                + '<span class="coop-regiao-dot" style="background:' + b.cor + ';"></span>'
                + '<span>' + esc(b.nome) + '</span>'
                + '<span class="coop-regiao-qtd">' + qtd + '</span>'
                + '</button>';
        }).join('');

        barra.innerHTML = '<span class="coop-regioes-label">' + labelBarra + '</span>' + pillsHtml;

        barra.querySelectorAll('[data-regiao-chave]').forEach(btn => {
            btn.addEventListener('click', () => {
                const ch = btn.getAttribute('data-regiao-chave');
                if (ch) alternarFiltroRegiao(ch);
            });
        });
    }

    async function criarMapaApi() {
        await comPrazo(ensureDependencias(), 'd3/topojson');
        await comPrazo(carregarPaises(), PAISES_URL);

        const mod = await comPrazo(
            import('/assets/js/convenios-mapa.js?v=4'), 'convenios-mapa.js');
        return mod.criarMapa({
            host:        document.getElementById('cv-mapa-host'),
            vazioEl:     elVazio(),
            legendaEl:   document.getElementById('cv-mapa-legenda'),
            btnVoltar:   document.getElementById('cv-mapa-voltar'),
            paisAtualEl: document.getElementById('cv-mapa-pais-atual'),
            paisesByIso,
            onPaisClick: (iso3) => {
                if (!iso3) {
                    if (!estadoDash.filtros.pais) return;
                    estadoDash.filtros.pais = '';
                    estadoDash.filtros.paisLabel = '';
                } else {
                    const meta = paisesByIso[iso3];
                    const temAcordos = estadoDash.todosDocs.some(d => d._chavePais === iso3);
                    if (!temAcordos && estadoDash.filtros.pais !== iso3) {
                        return;
                    }
                    estadoDash.filtros.pais = iso3;
                    estadoDash.filtros.paisLabel = (meta && meta.nome) ? meta.nome : iso3;
                }
                renderizarChipsAtivos();
                renderGraficoEvolucao();
                renderGraficoInstrumentos();
                renderPainelCotutelas();
                atualizarTabelaDetalhada();
            },
            onRegiaoClick: (chaveBloco) => {
                if (chaveBloco) alternarFiltroRegiao(chaveBloco);
            },
        });
    }

    async function ensureMapa() {
        if (mapaApi) return mapaApi;
        if (!mapaEmMontagem) mapaEmMontagem = criarMapaApi();
        try {
            mapaApi = await mapaEmMontagem;
        } catch (err) {
            mapaEmMontagem = null;
            throw err;
        }
        return mapaApi;
    }

    async function renderMapaCooperacao() {
        const host = document.getElementById('cv-mapa-host');
        if (!host) return;

        renderBarraRegioesMapa();

        const docsParaMapa = filtrarDocs({ pais: true });

        try {
            const api = await ensureMapa();
            if (typeof api.setModoVisao === 'function') {
                api.setModoVisao(estadoDash.modoMapa, estadoDash.filtros.regiao);
            }
            await api.render(docsParaMapa);
            const legenda = document.getElementById('cv-mapa-legenda');
            const barra = document.getElementById('cv-mapa-regioes-barra');
            if (estadoDash.modoMapa === 'paises') {
                if (legenda) legenda.style.display = 'flex';
                if (barra) barra.style.display = 'none';
            } else {
                if (legenda) legenda.style.display = 'none';
                if (barra) barra.style.display = 'flex';
            }

            if (!docsParaMapa.length) {
                avisoMapa('Nenhum acordo encontrado para os filtros atuais.', true);
            } else {
                avisoMapa('', false);
            }

            if (estadoDash.modoMapa === 'paises') {
                const isoAlvo = estadoDash.filtros.pais;
                const isoAtualMapa = typeof api.getPaisAtual === 'function' ? api.getPaisAtual() : null;
                if (isoAlvo && paisesByIso[isoAlvo] && isoAtualMapa !== isoAlvo) {
                    api.drillTo(isoAlvo);
                } else if (!isoAlvo && isoAtualMapa) {
                    api.back();
                }
            }
        } catch (err) {
            console.error('[mapa-cooperacao] erro ao desenhar mapa:', err);
            avisoMapa('Mapa-múndi indisponível no momento.', false);
        }
    }

    /* ---------- 2. Evolução Temporal de Acordos por Ano (40% Direita) ---------- */

    function renderGraficoEvolucao() {
        const container = document.getElementById('coop-chart-evolucao');
        if (!container) return;

        const docsBase = filtrarDocs({ ano: true });
        const iesLista = estadoDash.iesRede;
        const iesFiltro = estadoDash.filtros.ies;
        const anoFiltro = estadoDash.filtros.ano;

        const anosSet = new Set();
        estadoDash.todosDocs.forEach(d => { if (d._ano) anosSet.add(d._ano); });
        const anos = Array.from(anosSet).sort((a, b) => Number(a) - Number(b));

        if (!anos.length) {
            container.innerHTML = '<div class="coop-chart-vazio">Sem dados de evolução anual disponíveis.</div>';
            return;
        }

        const docsSemIesAno = filtrarDocs({ ies: true, ano: true });
        const porAno = {};
        const totalPorIes = {};
        iesLista.forEach(s => { totalPorIes[s] = 0; });

        anos.forEach(a => {
            porAno[a] = { _total: 0 };
            iesLista.forEach(s => { porAno[a][s] = 0; });
        });

        docsBase.forEach(d => {
            if (!d._ano || !porAno[d._ano]) return;
            const s = d.instituicao_id;
            if (porAno[d._ano][s] === undefined) porAno[d._ano][s] = 0;
            porAno[d._ano][s]++;
            porAno[d._ano]._total++;
        });

        docsSemIesAno.forEach(d => {
            const s = d.instituicao_id;
            if (!anoFiltro || String(d._ano) === String(anoFiltro)) {
                totalPorIes[s] = (totalPorIes[s] || 0) + 1;
            }
        });

        const maxTotalAno = Math.max(1, ...anos.map(a => porAno[a]._total));
        const maxIesAno = Math.max(1, ...anos.flatMap(a => iesLista.map(s => porAno[a][s] || 0)));

        const W = 440;
        const H = 205;
        const padL = 34;
        const padR = 16;
        const padT = 22;
        const padB = 30;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;

        const isDark = document.documentElement.classList.contains('darkmode');
        const corGrade = isDark ? '#334155' : '#E2E8F0';
        const corTexto = isDark ? '#94A3B8' : '#64748B';
        const corTextoForte = isDark ? '#F1F5F9' : '#0F172A';

        let svgInterno = '';

        if (estadoDash.modoEvolucao === 'combo') {
            const ticksY = Math.min(5, maxTotalAno);
            for (let i = 0; i <= ticksY; i++) {
                const val = Math.round((maxTotalAno / ticksY) * i);
                const y = padT + plotH - (val / maxTotalAno) * plotH;
                svgInterno += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${corGrade}" stroke-dasharray="${i === 0 ? 'none' : '3,3'}" stroke-width="1"/>`;
                svgInterno += `<text x="${padL - 6}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="${corTexto}">${val}</text>`;
            }

            const stepX = plotW / anos.length;
            const barW = Math.min(38, Math.max(16, stepX * 0.52));
            const pontosLinha = [];

            anos.forEach((ano, idx) => {
                const cx = padL + idx * stepX + stepX / 2;
                const x = cx - barW / 2;
                let yAcum = padT + plotH;
                const totalAno = porAno[ano]._total;
                const opacidadeAno = (!anoFiltro || String(anoFiltro) === String(ano)) ? 1 : 0.35;

                iesLista.forEach(sigla => {
                    const qtd = porAno[ano][sigla] || 0;
                    if (qtd <= 0) return;
                    const hSeg = (qtd / maxTotalAno) * plotH;
                    yAcum -= hSeg;
                    const cor = estadoDash.coresPorIes[sigla] || '#2563EB';
                    svgInterno += `<rect class="coop-evol-bar" data-ano="${esc(ano)}" data-ies="${esc(sigla)}" x="${x.toFixed(1)}" y="${yAcum.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(2, hSeg).toFixed(1)}" rx="2" fill="${cor}" opacity="${opacidadeAno}" style="cursor:pointer;"><title>${esc(ano)} · ${esc(sigla)}: ${qtd} acordo(s)</title></rect>`;
                });

                const yTopo = padT + plotH - (totalAno / maxTotalAno) * plotH;
                pontosLinha.push({ cx, y: yTopo, ano, totalAno });

                if (totalAno > 0) {
                    svgInterno += `<text x="${cx.toFixed(1)}" y="${(yTopo - 6).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="${corTextoForte}" opacity="${opacidadeAno}">${totalAno}</text>`;
                }

                const selecionado = String(anoFiltro) === String(ano);
                svgInterno += `<text class="coop-evol-ano-lbl" data-ano="${esc(ano)}" x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="11.5" font-weight="${selecionado ? '700' : '600'}" fill="${selecionado ? '#2563EB' : corTexto}" style="cursor:pointer;">${esc(ano)}</text>`;
            });

            if (pontosLinha.length > 1) {
                const dPath = pontosLinha.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.cx.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
                svgInterno += `<path d="${dPath}" fill="none" stroke="${isDark ? '#60A5FA' : '#0F172A'}" stroke-width="2" stroke-dasharray="4,2" opacity="0.65"/>`;
            }
            pontosLinha.forEach(p => {
                svgInterno += `<circle class="coop-evol-pt" data-ano="${esc(p.ano)}" cx="${p.cx.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="${isDark ? '#60A5FA' : '#0F172A'}" stroke="#fff" stroke-width="1.5" style="cursor:pointer;"><title>${esc(p.ano)}: ${p.totalAno} acordo(s) na rede</title></circle>`;
            });
        } else {
            const ticksY = Math.min(5, maxIesAno);
            for (let i = 0; i <= ticksY; i++) {
                const val = Math.round((maxIesAno / ticksY) * i);
                const y = padT + plotH - (val / maxIesAno) * plotH;
                svgInterno += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${corGrade}" stroke-dasharray="${i === 0 ? 'none' : '3,3'}" stroke-width="1"/>`;
                svgInterno += `<text x="${padL - 6}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="${corTexto}">${val}</text>`;
            }

            const stepX = anos.length > 1 ? plotW / (anos.length - 1) : plotW / 2;

            anos.forEach((ano, idx) => {
                const cx = anos.length > 1 ? (padL + idx * stepX) : (padL + plotW / 2);
                const selecionado = String(anoFiltro) === String(ano);
                svgInterno += `<text class="coop-evol-ano-lbl" data-ano="${esc(ano)}" x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="11.5" font-weight="${selecionado ? '700' : '600'}" fill="${selecionado ? '#2563EB' : corTexto}" style="cursor:pointer;">${esc(ano)}</text>`;
            });

            iesLista.forEach(sigla => {
                if (iesFiltro && iesFiltro !== sigla) return;
                const cor = estadoDash.coresPorIes[sigla] || '#2563EB';
                const pts = anos.map((ano, idx) => {
                    const cx = anos.length > 1 ? (padL + idx * stepX) : (padL + plotW / 2);
                    const v = porAno[ano][sigla] || 0;
                    const y = padT + plotH - (v / maxIesAno) * plotH;
                    return { cx, y, ano, v };
                });
                if (pts.length > 1) {
                    const dPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.cx.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
                    svgInterno += `<path d="${dPath}" fill="none" stroke="${cor}" stroke-width="2.4"/>`;
                }
                pts.forEach(p => {
                    svgInterno += `<circle data-ano="${esc(p.ano)}" data-ies="${esc(sigla)}" cx="${p.cx.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.v > 0 ? 4.5 : 3}" fill="${cor}" stroke="#fff" stroke-width="1.5" style="cursor:pointer;"><title>${esc(sigla)} (${esc(p.ano)}): ${p.v} acordo(s)</title></circle>`;
                });
            });
        }

        const legendaIesHtml = iesLista.map(sigla => {
            const cor = estadoDash.coresPorIes[sigla] || '#2563EB';
            const qtd = totalPorIes[sigla] || 0;
            const isAtivo = iesFiltro === sigla;
            const isInativo = iesFiltro && iesFiltro !== sigla;
            return '<button type="button" class="coop-ies-pill' + (isAtivo ? ' ativo' : '') + (isInativo ? ' inativo' : '') + '" data-ies-pill="' + esc(sigla) + '" title="Clique para filtrar por ' + esc(sigla) + '">'
                + '<span class="coop-ies-dot" style="background:' + cor + ';"></span>'
                + '<span>' + esc(sigla) + '</span>'
                + '<span class="coop-ies-qtd">' + qtd + '</span>'
                + '</button>';
        }).join('');

        container.innerHTML = ''
            + '<div style="width:100%;overflow:hidden;">'
              + `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;" role="img" aria-label="Gráfico de evolução temporal de acordos por ano e por IES">${svgInterno}</svg>`
            + '</div>'
            + '<div class="coop-ies-legenda" role="group" aria-label="Comparativo das 6 IES da Rede">'
              + legendaIesHtml
            + '</div>';

        container.querySelectorAll('[data-ano]').forEach(el => {
            el.addEventListener('click', () => {
                const anoClicado = el.getAttribute('data-ano');
                if (!anoClicado) return;
                estadoDash.filtros.ano = (String(estadoDash.filtros.ano) === String(anoClicado)) ? '' : String(anoClicado);
                popularSelectsGlobais();
                atualizarDashboardCompleto();
            });
        });

        container.querySelectorAll('[data-ies-pill]').forEach(btn => {
            btn.addEventListener('click', () => {
                const sigla = btn.getAttribute('data-ies-pill');
                if (!sigla) return;
                estadoDash.filtros.ies = (estadoDash.filtros.ies === sigla) ? '' : sigla;
                popularSelectsGlobais();
                atualizarDashboardCompleto();
            });
        });
    }

    /* ---------- 3. Gráfico de Rosca — Tipo de Instrumento ---------- */

    function renderGraficoInstrumentos() {
        const container = document.getElementById('coop-chart-instrumentos');
        if (!container) return;

        const docs = filtrarDocs({ tipo: true });
        if (!docs.length) {
            container.innerHTML = '<div class="coop-chart-vazio">Nenhum acordo para exibir na distribuição por tipo de instrumento.</div>';
            return;
        }

        const mapaTipos = {};
        docs.forEach(d => {
            const ch = d._tipoChave || 'outro';
            if (!mapaTipos[ch]) {
                mapaTipos[ch] = { chave: ch, label: d._tipoLabel || 'Outro', qtd: 0 };
            }
            mapaTipos[ch].qtd++;
        });

        const itens = Object.values(mapaTipos).sort((a, b) => b.qtd - a.qtd);
        const total = docs.length;
        const tipoAtivo = estadoDash.filtros.tipo;

        const R = 70;
        const C = 2 * Math.PI * R;
        let offsetAcum = 0;

        const fatiasSvg = itens.map((it, idx) => {
            const cor = CORES_INSTRUMENTOS[idx % CORES_INSTRUMENTOS.length];
            it.cor = cor;
            const frac = it.qtd / total;
            const comp = frac * C;
            const dashArray = `${Math.max(0, comp - (itens.length > 1 ? 2 : 0)).toFixed(2)} ${C.toFixed(2)}`;
            const dashOffset = (-offsetAcum).toFixed(2);
            offsetAcum += comp;
            const opacidade = (!tipoAtivo || tipoAtivo === it.chave) ? 1 : 0.32;

            return `<circle class="coop-donut-fatia" data-tipo-chave="${esc(it.chave)}" data-tipo-label="${esc(it.label)}" cx="95" cy="95" r="${R}" fill="transparent" stroke="${cor}" stroke-width="${tipoAtivo === it.chave ? 26 : 22}" stroke-dasharray="${dashArray}" stroke-dashoffset="${dashOffset}" transform="rotate(-90 95 95)" opacity="${opacidade}">`
                + `<title>${esc(it.label)}: ${it.qtd} (${Math.round(frac * 100)}%)</title></circle>`;
        }).join('');

        const itemSelecionado = tipoAtivo ? itens.find(x => x.chave === tipoAtivo) : null;
        const numCentro = itemSelecionado ? itemSelecionado.qtd : total;
        const txtCentro = itemSelecionado ? itemSelecionado.label : 'Acordos';

        const isDark = document.documentElement.classList.contains('darkmode');
        const corNum = isDark ? '#F1F5F9' : '#0F172A';
        const corSub = isDark ? '#94A3B8' : '#64748B';

        const listaHtml = itens.map(it => {
            const pct = ((it.qtd / total) * 100).toFixed(1).replace('.', ',') + '%';
            const ativo = tipoAtivo === it.chave;
            return '<div class="coop-donut-item' + (ativo ? ' ativo' : '') + '" data-tipo-chave="' + esc(it.chave) + '" data-tipo-label="' + esc(it.label) + '" role="button" tabindex="0">'
                + '<div class="coop-donut-item-esq">'
                  + '<span class="coop-donut-cor" style="background:' + it.cor + ';"></span>'
                  + '<span class="coop-donut-nome" title="' + esc(it.label) + '">' + esc(it.label) + '</span>'
                + '</div>'
                + '<div class="coop-donut-item-dir">'
                  + '<span class="coop-donut-val">' + it.qtd + '</span>'
                  + '<span class="coop-donut-pct">(' + pct + ')</span>'
                + '</div>'
                + '</div>';
        }).join('');

        container.innerHTML = ''
            + '<div class="coop-donut-layout">'
              + '<div class="coop-donut-svg-wrap">'
                + '<svg viewBox="0 0 190 190" role="img" aria-label="Gráfico de rosca por tipo de instrumento">'
                  + fatiasSvg
                  + `<text x="95" y="92" text-anchor="middle" font-size="26" font-weight="700" fill="${corNum}">${numCentro}</text>`
                  + `<text x="95" y="112" text-anchor="middle" font-size="11" font-weight="600" fill="${corSub}">${esc(txtCentro.length > 18 ? txtCentro.slice(0, 16) + '…' : txtCentro)}</text>`
                + '</svg>'
              + '</div>'
              + '<div class="coop-donut-lista">'
                + listaHtml
              + '</div>'
            + '</div>';

        container.querySelectorAll('[data-tipo-chave]').forEach(el => {
            el.addEventListener('click', () => {
                const ch = el.getAttribute('data-tipo-chave');
                const lbl = el.getAttribute('data-tipo-label');
                if (!ch) return;
                if (estadoDash.filtros.tipo === ch) {
                    estadoDash.filtros.tipo = '';
                    estadoDash.filtros.tipoLabel = '';
                } else {
                    estadoDash.filtros.tipo = ch;
                    estadoDash.filtros.tipoLabel = lbl || ch;
                }
                atualizarDashboardCompleto();
            });
        });
    }

    /* ---------- 4. Painel de Dupla Titulação e Cotutela (Segunda Linha — 50% Direita) ---------- */

    function consolidarCotutelasPorIes() {
        const iesLista = estadoDash.iesRede;
        const porIes = {};

        iesLista.forEach(sigla => {
            porIes[sigla] = {
                sigla: sigla,
                ppgsCotutela: 0,
                ppgsDupla: 0,
                ppgsTotal: 0,
                discentesCotutela: 0,
                discentesDupla: 0,
                discentesTotal: 0,
            };
        });

        const registros = Array.isArray(estadoDash.cotutelas) ? estadoDash.cotutelas : [];
        if (registros.length > 0) {
            registros.forEach(r => {
                const sigla = String(r.ies || r.instituicao_id || '').trim();
                if (!sigla) return;
                if (!porIes[sigla]) {
                    porIes[sigla] = {
                        sigla: sigla,
                        ppgsCotutela: 0,
                        ppgsDupla: 0,
                        ppgsTotal: 0,
                        discentesCotutela: 0,
                        discentesDupla: 0,
                        discentesTotal: 0,
                    };
                }
                const tipo = chaveTexto(r.tipo_titulacao || r.modalidade || '');
                const ppgs = Number(r.qtd_ppgs || 0) || 0;
                const al = Number(r.qtd_alunos_beneficiados || r.discentes || 0) || 0;
                if (tipo.includes('dupla')) {
                    porIes[sigla].ppgsDupla += ppgs;
                    porIes[sigla].discentesDupla += al;
                } else {
                    porIes[sigla].ppgsCotutela += ppgs;
                    porIes[sigla].discentesCotutela += al;
                }
            });
        } else {
            // Fallback via diagnóstico se a coleção cotutelas_dupla_titulacao estiver vazia
            (estadoDash.diagnostico || []).forEach(d => {
                const sigla = String(d.sigla || d.id || '').trim();
                const cd = d && d.cotutela_dupla_titulacao;
                if (!sigla || !cd || !porIes[sigla]) return;
                const cot = Number(cd.cotutelas || 0) || 0;
                const dup = Number(cd.dupla_titulacao || 0) || 0;
                porIes[sigla].discentesCotutela += cot;
                porIes[sigla].discentesDupla += dup;
            });
        }

        Object.values(porIes).forEach(item => {
            item.discentesTotal = item.discentesCotutela + item.discentesDupla;
            // Se a IES tem cotutela e dupla titulação nos mesmos PPGs ou distintos, exibe o maior ou soma das frentes
            item.ppgsTotal = Math.max(item.ppgsCotutela, item.ppgsDupla, item.ppgsCotutela + item.ppgsDupla);
        });

        return Object.values(porIes).sort((a, b) =>
            (b.discentesTotal - a.discentesTotal) ||
            (b.ppgsTotal - a.ppgsTotal) ||
            a.sigla.localeCompare(b.sigla, 'pt-BR')
        );
    }

    function renderPainelCotutelas() {
        const container = document.getElementById('coop-chart-cotutelas');
        if (!container) return;

        const listaCompleta = consolidarCotutelasPorIes();
        const iesFiltro = estadoDash.filtros.ies;

        const itensParaResumo = iesFiltro
            ? listaCompleta.filter(i => i.sigla === iesFiltro)
            : listaCompleta;

        const totalDiscentes = itensParaResumo.reduce((acc, i) => acc + i.discentesTotal, 0);
        const totalCotutela = itensParaResumo.reduce((acc, i) => acc + i.discentesCotutela, 0);
        const totalDupla = itensParaResumo.reduce((acc, i) => acc + i.discentesDupla, 0);
        const totalPpgs = itensParaResumo.reduce((acc, i) => acc + i.ppgsTotal, 0);

        const maxDiscentesIes = Math.max(1, ...listaCompleta.map(i => i.discentesTotal));

        const resumoHtml = ''
            + '<div class="coop-cotutelas-resumo">'
              + '<div class="coop-cotutela-metrica">'
                + '<div class="coop-cotutela-metrica-val" style="color:var(--uc-primary,#2E7D32);">' + totalDiscentes + '</div>'
                + '<div class="coop-cotutela-metrica-lbl">Discentes Beneficiados</div>'
              + '</div>'
              + '<div class="coop-cotutela-metrica">'
                + '<div class="coop-cotutela-metrica-val" style="color:#0284C7;">' + totalPpgs + '</div>'
                + '<div class="coop-cotutela-metrica-lbl">PPGs Envolvidos</div>'
              + '</div>'
              + '<div class="coop-cotutela-metrica">'
                + '<div class="coop-cotutela-metrica-val">' + totalCotutela + ' <span style="font-size:12px;font-weight:600;color:var(--color-text-mid,#64748b);">/ ' + totalDupla + '</span></div>'
                + '<div class="coop-cotutela-metrica-lbl">Cotutela / Dupla Tit.</div>'
              + '</div>'
            + '</div>';

        const linhasHtml = listaCompleta.map(item => {
            const ativo = iesFiltro === item.sigla;
            const corIes = estadoDash.coresPorIes[item.sigla] || '#2563EB';
            const wCot = item.discentesTotal > 0
                ? Math.round((item.discentesCotutela / maxDiscentesIes) * 100)
                : 0;
            const wDup = item.discentesTotal > 0
                ? Math.round((item.discentesDupla / maxDiscentesIes) * 100)
                : 0;

            const partesDetalhe = [];
            if (item.discentesCotutela > 0) {
                partesDetalhe.push('Cotutela: ' + item.discentesCotutela + ' disc. (' + item.ppgsCotutela + ' PPGs)');
            }
            if (item.discentesDupla > 0) {
                partesDetalhe.push('Dupla Tit.: ' + item.discentesDupla + ' disc. (' + item.ppgsDupla + ' PPGs)');
            }
            if (!partesDetalhe.length) {
                partesDetalhe.push('Sem registros na linha de base');
            }

            return '<div class="coop-cotutela-row' + (ativo ? ' ativo' : '') + '" data-cotutela-ies="' + esc(item.sigla) + '" role="button" tabindex="0" title="Clique para filtrar por ' + esc(item.sigla) + '">'
                + '<div class="coop-cotutela-ies">'
                  + '<span class="coop-ies-dot" style="background:' + corIes + ';"></span>'
                  + '<span>' + esc(item.sigla) + '</span>'
                + '</div>'
                + '<div class="coop-cotutela-barras">'
                  + '<div class="coop-cotutela-trilha">'
                    + (wCot > 0 ? '<div class="coop-cotutela-seg-cot" style="width:' + Math.max(6, wCot) + '%;" title="Cotutela: ' + item.discentesCotutela + ' discentes"></div>' : '')
                    + (wDup > 0 ? '<div class="coop-cotutela-seg-dup" style="width:' + Math.max(6, wDup) + '%;" title="Dupla Titulação: ' + item.discentesDupla + ' discentes"></div>' : '')
                  + '</div>'
                  + '<div class="coop-cotutela-detalhe">'
                    + '<span>' + esc(partesDetalhe.join(' · ')) + '</span>'
                  + '</div>'
                + '</div>'
                + '<div class="coop-cotutela-badges">'
                  + '<span class="coop-cotutela-discentes">' + item.discentesTotal + ' disc.</span>'
                  + '<span class="coop-cotutela-ppgs">' + item.ppgsTotal + ' PPG' + (item.ppgsTotal === 1 ? '' : 's') + '</span>'
                + '</div>'
                + '</div>';
        }).join('');

        const legendaHtml = ''
            + '<div class="coop-cotutelas-legenda">'
              + '<div class="coop-cotutelas-leg-itens">'
                + '<span class="coop-cotutelas-leg-item"><span class="coop-cotutelas-leg-sw" style="background:#0D9488;"></span>Cotutela</span>'
                + '<span class="coop-cotutelas-leg-item"><span class="coop-cotutelas-leg-sw" style="background:#7C3AED;"></span>Dupla Titulação</span>'
              + '</div>'
              + '<span>Clique na IES para filtrar</span>'
            + '</div>';

        container.innerHTML = '<div class="coop-cotutelas-wrap">'
            + resumoHtml
            + '<div class="coop-cotutelas-lista">' + linhasHtml + '</div>'
            + legendaHtml
            + '</div>';

        container.querySelectorAll('[data-cotutela-ies]').forEach(row => {
            row.addEventListener('click', () => {
                const sigla = row.getAttribute('data-cotutela-ies');
                if (!sigla) return;
                estadoDash.filtros.ies = (estadoDash.filtros.ies === sigla) ? '' : sigla;
                popularSelectsGlobais();
                atualizarDashboardCompleto();
            });
        });
    }

    /* ---------- 6. Seção Inferior — Tabela Detalhada ---------- */

    function atualizarTabelaDetalhada() {
        if (typeof estadoDash.atualizarTabela !== 'function') return;
        const docsFiltrados = filtrarDocs({});
        estadoDash.atualizarTabela(docsFiltrados, estadoDash.todosDocs.length);
    }

    async function atualizarDashboardCompleto() {
        renderizarChipsAtivos();
        renderGraficoEvolucao();
        renderGraficoInstrumentos();
        renderPainelCotutelas();
        atualizarTabelaDetalhada();
        await renderMapaCooperacao();
    }

    async function iniciarOuAtualizarDashboard(convenios, opcoes) {
        const opts = opcoes || {};
        if (typeof opts.atualizarTabela === 'function') {
            estadoDash.atualizarTabela = opts.atualizarTabela;
        }
        estadoDash.diagnostico = Array.isArray(opts.diagnostico) ? opts.diagnostico : [];
        estadoDash.cotutelas = Array.isArray(opts.cotutelas) ? opts.cotutelas : [];

        await carregarPaises();

        const brutos = Array.isArray(convenios) ? convenios : [];
        estadoDash.todosDocs = brutos.map(normalizarDoc);

        resolverIesDaRede(estadoDash.diagnostico, estadoDash.todosDocs);
        resolverTemasDaRede(opts.temas || [], estadoDash.todosDocs);
        ligarControlesGlobais();
        popularSelectsGlobais();
        await atualizarDashboardCompleto();
    }

    window.CGT_ATUALIZAR_MAPA = iniciarOuAtualizarDashboard;
})();
