
(function () {
    'use strict';

    const D3_CDN       = 'https://cdn.jsdelivr.net/npm/d3@7/dist/d3.min.js';
    const TOPOJSON_CDN = 'https://cdn.jsdelivr.net/npm/topojson-client@3/dist/topojson-client.min.js';
    const PAISES_URL   = '/assets/dados/paises.json';
    const PRAZO_MS     = 8000;

    const CORES_IES = [
        '#1e293b',
        '#334155',
        '#475569',
        '#64748b',
        '#94a3b8',
        '#0f172a',
        '#7c8ea6',
        '#b8c4d0',
    ];

    const CORES_INSTRUMENTOS = [
        '#1e293b',
        '#334155',
        '#475569',
        '#64748b',
        '#94a3b8',
        '#cbd5e1',
        '#0f172a',
    ];

    const CONTINENTES = [
        { chave: 'america_latina_caribe', nome: 'América Latina/Caribe', cor: '#475569' },
        { chave: 'america_norte',         nome: 'América do Norte',      cor: '#334155' },
        { chave: 'europa',                nome: 'Europa',                cor: '#1e293b' },
        { chave: 'africa',                nome: 'África',                cor: '#64748b' },
        { chave: 'asia',                  nome: 'Ásia',                  cor: '#0f172a' },
        { chave: 'oceania',               nome: 'Oceania',               cor: '#94a3b8' },
    ];

    const BLOCOS_ECONOMICOS = [
        {
            chave: 'uniao_europeia',
            nome: 'União Europeia',
            cor: '#1e293b',
            paises: new Set(['AUT','BEL','BGR','HRV','CYP','CZE','DNK','EST','FIN','FRA','DEU','GRC','HUN','IRL','ITA','LVA','LTU','LUX','MLT','NLD','POL','PRT','ROU','SVK','SVN','ESP','SWE'])
        },
        {
            chave: 'brics',
            nome: 'BRICS',
            cor: '#475569',
            paises: new Set(['BRA','RUS','IND','CHN','ZAF','SAU','EGY','ARE','ETH','IRN','IDN'])
        },
        {
            chave: 'mercosul',
            nome: 'Mercosul',
            cor: '#334155',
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
        projetos_cooperacao: [],
        redes_internacionais: [],
        bancas_internacionais: [],
        visibilidade_internacional: [],
        diagnostico: [],
        coresPorIes: {},
        atualizarTabela: null,
        modoMapa: 'paises',
        iesOcultasEvol: new Set(),
        filtros: {
            ies: '',
            ano: '',
            status: '',
            tema: '',
            temaLabel: '',
            regiao: '',
            regiaoLabel: '',
            pais: '',
            paisLabel: '',
            tipo: '',
            tipoLabel: '',
        },
        filtroAberto: false,
    };
    window.CGT_ESTADO_DASH = estadoDash;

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

    // Tipo de vínculo (campo `instrumento` do acordo). Ordem = do mais ao menos formal;
    // a cor segue a mesma escala (mais escuro = mais formal).
    const INSTRUMENTOS = {
        ACORDO_CONVENIO:    { chave: 'ACORDO_CONVENIO',    label: 'Acordo / convênio formal',      cor: '#1e293b' },
        COTUTELA_DUPLA:     { chave: 'COTUTELA_DUPLA',     label: 'Cotutela / dupla titulação',    cor: '#334155' },
        MOU:                { chave: 'MOU',                label: 'Memorando de entendimento',     cor: '#475569' },
        PROJETO_FINANCIADO: { chave: 'PROJETO_FINANCIADO', label: 'Projeto com financiamento',     cor: '#64748b' },
        COLABORACAO:        { chave: 'COLABORACAO',        label: 'Colaboração sem acordo formal', cor: '#94a3b8' },
        PROSPECCAO:         { chave: 'PROSPECCAO',         label: 'Em prospecção',                 cor: '#cbd5e1' },
    };
    const INSTRUMENTO_NAO_INFORMADO = { chave: 'nao_informado', label: 'Não informado', cor: '#e2e8f0' };
    const ORDEM_INSTRUMENTOS = Object.keys(INSTRUMENTOS).concat('nao_informado');

    function classificarInstrumento(doc) {
        const k = String(doc.instrumento || '').trim().toUpperCase();
        return INSTRUMENTOS[k] || INSTRUMENTO_NAO_INFORMADO;
    }

    function periodoDe(c, ano) {
        const ini = extrairAno(c.inicio || c.data_inicio);
        const fim = extrairAno(c.fim || c.data_fim);
        if (ini && fim) return ini === fim ? ini : ini + '–' + fim;
        if (fim) return 'até ' + fim;
        if (ini || ano) return 'desde ' + (ini || ano);
        return '—';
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
        // Sem fallback para criado_em: a data de cadastro não é o início da parceria.
        const ano = extrairAno(c.inicio || c.data_inicio || c.ano);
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
            _tipoCor: inst.cor,
            _temaChave: temaChave,
            _temaLabel: temaBruto,
            tipo: esc(inst.label),
            periodo: periodoDe(c, ano),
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
        (docs || []).forEach(d => {
            const s = String(d.instituicao_id || d.ies || '').trim();
            if (s && s !== 'Não informada') set.add(s);
        });

        const lista = Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));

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

    function popularSelectsGlobais() {
        const selIes = document.getElementById('coop-filtro-ies');
        const selAno = document.getElementById('coop-filtro-ano');
        const selStatus = document.getElementById('coop-filtro-status');
        const selTema = document.getElementById('coop-filtro-tema');

        if (selIes) {
            const atual = estadoDash.filtros.ies;
            selIes.innerHTML = '<option value="">Todas as IES</option>'
                + estadoDash.iesRede.map(sigla => {
                    return '<option value="' + esc(sigla) + '"' + (atual === sigla ? ' selected' : '') + '>'
                        + esc(sigla)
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
            selAno.innerHTML = '<option value="">Todos</option>'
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
            selTema.innerHTML = '<option value="">Todos os temas</option>'
                + estadoDash.temasRede.map(t => {
                    const qtd = contagemPorTema[t.chave] || 0;
                    return '<option value="' + esc(t.chave) + '" data-tema-nome="' + esc(t.nome) + '"' + (atual === t.chave ? ' selected' : '') + '>'
                        + esc(t.nome) + (qtd ? ' (' + qtd + ')' : '')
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

        const wrap = document.getElementById('coop-filtros-ativos-wrap');
        if (wrap) {
            wrap.style.display = chips.length > 0 ? 'flex' : 'none';
        }
    }

    function contarFiltrosAtivos() {
        return [estadoDash.filtros.ies, estadoDash.filtros.ano, estadoDash.filtros.status, estadoDash.filtros.tema]
            .filter(Boolean).length;
    }

    function atualizarBotaoFiltros() {
        const btn = document.getElementById('coop-filtros-toggle');
        const painel = document.getElementById('coop-barra-filtros');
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
            btn.setAttribute('aria-expanded', estadoDash.filtroAberto ? 'true' : 'false');
        }
        if (painel) {
            painel.classList.toggle('cg-filtros-aberta', estadoDash.filtroAberto);
            painel.setAttribute('aria-hidden', estadoDash.filtroAberto ? 'false' : 'true');
        }
    }

    function injetarBotaoToggle() {
        if (document.getElementById('coop-filtros-toggle')) return;
        const topbarAcoes = document.querySelector('.cgt-topbar-acoes');
        if (!topbarAcoes) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'coop-filtros-toggle';
        btn.className = 'cg-filtros-toggle-btn';
        btn.setAttribute('aria-controls', 'coop-barra-filtros');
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
            estadoDash.filtroAberto = !estadoDash.filtroAberto;
            atualizarBotaoFiltros();
        });
        topbarAcoes.prepend(btn);
    }

    function ligarControlesGlobais() {
        if (controlesLigados) return;
        controlesLigados = true;

        injetarBotaoToggle();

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
                if (estadoDash.iesOcultasEvol) estadoDash.iesOcultasEvol.clear();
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

        document.querySelectorAll('[data-modo-mapa]').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('[data-modo-mapa]').forEach(b => b.classList.remove('ativo'));
                btn.classList.add('ativo');
                const novoModo = btn.getAttribute('data-modo-mapa') || 'paises';
                if (estadoDash.modoMapa !== novoModo) {
                    estadoDash.modoMapa = novoModo;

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

        if (estadoDash.modoMapa === 'paises') {
            barra.style.display = 'none';
            if (legenda) legenda.style.display = 'flex';
            return;
        }

        if (legenda) legenda.style.display = 'none';
        barra.style.display = 'flex';

        const ehBlocos = estadoDash.modoMapa === 'blocos';
        const listaItens = ehBlocos ? BLOCOS_ECONOMICOS : CONTINENTES;
        const labelBarra = ehBlocos ? 'Blocos Econômicos:' : 'Continentes:';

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
            import('/assets/js/convenios-mapa.js?v=99059626'), 'convenios-mapa.js');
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

    function renderGraficoEvolucao() {
        const container = document.getElementById('coop-chart-evolucao');
        if (!container) return;

        estadoDash.iesOcultasEvol = estadoDash.iesOcultasEvol || new Set();

        const docsBase = filtrarDocs({ ano: true });
        const iesLista = estadoDash.iesRede;
        const anoFiltro = estadoDash.filtros.ano;

        const anosSet = new Set();
        estadoDash.todosDocs.forEach(d => { if (d._ano) anosSet.add(d._ano); });
        const anos = Array.from(anosSet).sort((a, b) => Number(a) - Number(b));

        // Cobertura: quantos acordos do recorte têm ano de início (os demais não entram nas barras).
        const docsCobertura = filtrarDocs({ ano: true });
        const comAno = docsCobertura.filter(d => d._ano).length;
        const semAnoProposta = docsCobertura.filter(d => !d._ano && d.origem === 'PROPOSTA_2026').length;
        const notaCobertura = docsCobertura.length
            ? '<p class="coop-evol-nota">' + comAno + ' de ' + docsCobertura.length
                + (docsCobertura.length === 1 ? ' acordo tem' : ' acordos têm') + ' ano de início informado'
                + (semAnoProposta
                    ? ' · ' + semAnoProposta + (semAnoProposta === 1 ? ' parceria' : ' parcerias')
                      + ' da proposta (mar/2026) sem ano não aparece' + (semAnoProposta === 1 ? '' : 'm') + ' nas barras'
                    : '')
                + '</p>'
            : '';

        if (!anos.length) {
            container.innerHTML = '<div class="coop-chart-vazio">Sem dados de evolução anual disponíveis.</div>' + notaCobertura;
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

        const totalVisivelAno = {};
        anos.forEach(a => {
            totalVisivelAno[a] = iesLista
                .filter(s => !estadoDash.iesOcultasEvol.has(s))
                .reduce((acc, s) => acc + (porAno[a][s] || 0), 0);
        });

        const maxTotalAno = Math.max(1, ...anos.map(a => totalVisivelAno[a]));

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
            const totalAno = totalVisivelAno[ano];
            const opacidadeAno = (!anoFiltro || String(anoFiltro) === String(ano)) ? 1 : 0.35;

            iesLista.forEach(sigla => {
                if (estadoDash.iesOcultasEvol.has(sigla)) return;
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
            svgInterno += `<text class="coop-evol-ano-lbl" data-ano="${esc(ano)}" x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="11.5" font-weight="${selecionado ? '700' : '600'}" fill="${selecionado ? '#334155' : corTexto}" style="cursor:pointer;">${esc(ano)}</text>`;
        });

        if (pontosLinha.length > 1) {
            const dPath = pontosLinha.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.cx.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
            svgInterno += `<path d="${dPath}" fill="none" stroke="${isDark ? '#94A3B8' : '#1e293b'}" stroke-width="2" stroke-dasharray="4,2" opacity="0.65"/>`;
        }
        pontosLinha.forEach(p => {
            svgInterno += `<circle class="coop-evol-pt" data-ano="${esc(p.ano)}" cx="${p.cx.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="${isDark ? '#94A3B8' : '#1e293b'}" stroke="#fff" stroke-width="1.5" style="cursor:pointer;"><title>${esc(p.ano)}: ${p.totalAno} acordo(s) na rede</title></circle>`;
        });

        const qtdVisiveis = iesLista.filter(s => !estadoDash.iesOcultasEvol.has(s)).length;

        const legendaIesHtml = iesLista.map(sigla => {
            const cor = estadoDash.coresPorIes[sigla] || '#2563EB';
            const qtd = totalPorIes[sigla] || 0;
            const isOculta = estadoDash.iesOcultasEvol.has(sigla);
            const isUnicaVisivel = !isOculta && qtdVisiveis === 1;
            const titulo = isOculta
                ? `Clique para exibir a fatia de ${esc(sigla)} nas barras`
                : `Clique para ocultar a fatia de ${esc(sigla)} nas barras (ou clique duplo para isolar)`;

            const classes = ['coop-ies-pill'];
            if (isOculta) classes.push('inativo');
            else if (isUnicaVisivel) classes.push('ativo');

            return '<button type="button" class="' + classes.join(' ') + '" data-ies-pill="' + esc(sigla) + '" title="' + titulo + '" aria-pressed="' + (!isOculta) + '">'
                + '<span class="coop-ies-dot" style="background:' + (isOculta ? '#94A3B8' : cor) + ';"></span>'
                + '<span class="coop-ies-nome">' + esc(sigla) + '</span>'
                + '<span class="coop-ies-qtd">' + qtd + '</span>'
                + '</button>';
        }).join('');

        container.innerHTML = ''
            + '<div style="width:100%;overflow:hidden;">'
              + `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;" role="img" aria-label="Gráfico de evolução temporal de acordos por ano e por IES">${svgInterno}</svg>`
            + '</div>'
            + '<div class="coop-ies-legenda" role="group" aria-label="Comparativo das 6 IES da Rede — Clique para ocultar/exibir nas barras">'
              + legendaIesHtml
            + '</div>'
            + notaCobertura;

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
            btn.addEventListener('click', (ev) => {
                const sigla = btn.getAttribute('data-ies-pill');
                if (!sigla) return;

                if (ev.altKey || ev.shiftKey) {
                    const jaIsolada = estadoDash.iesOcultasEvol.size === (iesLista.length - 1) && !estadoDash.iesOcultasEvol.has(sigla);
                    if (jaIsolada) {
                        estadoDash.iesOcultasEvol.clear();
                    } else {
                        estadoDash.iesOcultasEvol.clear();
                        iesLista.forEach(s => {
                            if (s !== sigla) estadoDash.iesOcultasEvol.add(s);
                        });
                    }
                    renderGraficoEvolucao();
                    return;
                }

                if (estadoDash.iesOcultasEvol.has(sigla)) {
                    estadoDash.iesOcultasEvol.delete(sigla);
                } else {
                    const visiveis = iesLista.filter(s => !estadoDash.iesOcultasEvol.has(s));
                    if (visiveis.length <= 1 && visiveis.includes(sigla)) {

                        estadoDash.iesOcultasEvol.clear();
                    } else {
                        estadoDash.iesOcultasEvol.add(sigla);
                    }
                }
                renderGraficoEvolucao();
            });

            btn.addEventListener('dblclick', (ev) => {
                ev.preventDefault();
                const sigla = btn.getAttribute('data-ies-pill');
                if (!sigla) return;
                const jaIsolada = estadoDash.iesOcultasEvol.size === (iesLista.length - 1) && !estadoDash.iesOcultasEvol.has(sigla);
                if (jaIsolada) {
                    estadoDash.iesOcultasEvol.clear();
                } else {
                    estadoDash.iesOcultasEvol.clear();
                    iesLista.forEach(s => {
                        if (s !== sigla) estadoDash.iesOcultasEvol.add(s);
                    });
                }
                renderGraficoEvolucao();
            });
        });
    }

    function renderGraficoInstrumentos() {
        const container = document.getElementById('coop-chart-instrumentos');
        if (!container) return;

        const docs = filtrarDocs({ tipo: true });
        if (!docs.length) {
            container.innerHTML = '<div class="coop-chart-vazio">Nenhum acordo para exibir na distribuição por tipo de parceria.</div>';
            return;
        }

        const mapaTipos = {};
        docs.forEach(d => {
            const ch = d._tipoChave || INSTRUMENTO_NAO_INFORMADO.chave;
            if (!mapaTipos[ch]) {
                mapaTipos[ch] = {
                    chave: ch,
                    label: d._tipoLabel || INSTRUMENTO_NAO_INFORMADO.label,
                    cor: d._tipoCor || INSTRUMENTO_NAO_INFORMADO.cor,
                    qtd: 0
                };
            }
            mapaTipos[ch].qtd++;
        });

        const itens = Object.values(mapaTipos)
            .sort((a, b) => ORDEM_INSTRUMENTOS.indexOf(a.chave) - ORDEM_INSTRUMENTOS.indexOf(b.chave));
        const total = docs.length;
        const tipoAtivo = estadoDash.filtros.tipo;

        const cx = 80;
        const cy = 80;
        const R = 56;
        const C = 2 * Math.PI * R;
        let offsetAcum = 0;

        const fatiasSvg = itens.map((it, idx) => {
            const cor = it.cor || CORES_INSTRUMENTOS[idx % CORES_INSTRUMENTOS.length];
            it.cor = cor;
            const frac = it.qtd / total;
            const comp = frac * C;
            const gap = (itens.length > 1 && total > 1) ? 2 : 0;
            const dashArray = `${Math.max(0, comp - gap).toFixed(2)} ${C.toFixed(2)}`;
            const dashOffset = (-offsetAcum).toFixed(2);
            offsetAcum += comp;
            const ativo = tipoAtivo === it.chave;
            const opacidade = (!tipoAtivo || ativo) ? 1 : 0.28;
            const strokeWidth = ativo ? 20 : 16;

            return `<circle class="coop-donut-fatia${ativo ? ' ativo' : ''}" data-tipo-chave="${esc(it.chave)}" data-tipo-label="${esc(it.label)}" cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${cor}" stroke-width="${strokeWidth}" stroke-dasharray="${dashArray}" stroke-dashoffset="${dashOffset}" opacity="${opacidade}">`
                + `<title>${esc(it.label)}: ${it.qtd} (${Math.round(frac * 100)}%)</title></circle>`;
        }).join('');

        const itemSelecionado = tipoAtivo ? itens.find(x => x.chave === tipoAtivo) : null;
        const numCentro = itemSelecionado ? itemSelecionado.qtd : total;
        const txtCentro = itemSelecionado ? itemSelecionado.label : (total === 1 ? 'Acordo' : 'Acordos');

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
            + '<div class="coop-donut-svg-wrap">'
              + `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160" role="img" aria-label="Gráfico de rosca por tipo de parceria">`
                + `<g transform="rotate(-90 ${cx} ${cy})">`
                  + fatiasSvg
                + '</g>'
              + '</svg>'
              + '<div class="coop-donut-centro">'
                + '<span class="coop-donut-centro-num">' + numCentro + '</span>'
                + '<span class="coop-donut-centro-lbl">' + esc(txtCentro.length > 18 ? txtCentro.slice(0, 16) + '…' : txtCentro) + '</span>'
              + '</div>'
            + '</div>'
            + '<div class="coop-donut-lista">'
              + listaHtml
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

            (estadoDash.diagnostico || []).forEach(d => {
                const sigla = String(d.sigla || d.id || '').trim();
                const dados = d.dados || d;
                const cd = dados && dados.cotutela_dupla_titulacao;
                if (!sigla || !porIes[sigla]) return;

                const cot = Number((dados && dados.cotutela_beneficiados) || (cd && cd.cotutelas) || 0) || 0;
                const dup = Number((dados && dados.dupla_titulacao_beneficiados) || (cd && cd.dupla_titulacao) || 0) || 0;
                const cotPpgs = Number((dados && dados.cotutela_ppgs) || 0) || 0;
                const dupPpgs = Number((dados && dados.dupla_titulacao_ppgs) || 0) || 0;

                porIes[sigla].discentesCotutela += cot;
                porIes[sigla].discentesDupla += dup;
                porIes[sigla].ppgsCotutela += cotPpgs;
                porIes[sigla].ppgsDupla += dupPpgs;
            });
        }

        Object.values(porIes).forEach(item => {
            item.discentesTotal = item.discentesCotutela + item.discentesDupla;

            item.ppgsTotal = Math.max(item.ppgsCotutela, item.ppgsDupla);
            item.programasTotal = item.ppgsCotutela + item.ppgsDupla;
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
        const totalPpgs = itensParaResumo.reduce((acc, i) => acc + i.ppgsTotal, 0);
        const totalProgramas = itensParaResumo.reduce((acc, i) => acc + (i.programasTotal || 0), 0);

        const maxDiscentesIes = Math.max(1, ...listaCompleta.map(i => i.discentesTotal));

        const resumoHtml = ''
            + '<div class="coop-cotutelas-resumo">'
              + '<div class="coop-cotutela-metrica">'
                + '<div class="coop-cotutela-metrica-val">' + totalDiscentes + '</div>'
                + '<div class="coop-cotutela-metrica-lbl">Discentes Beneficiados</div>'
              + '</div>'
              + '<div class="coop-cotutela-metrica">'
                + '<div class="coop-cotutela-metrica-val">' + totalPpgs + '</div>'
                + '<div class="coop-cotutela-metrica-lbl">PPGs Envolvidos</div>'
              + '</div>'
              + '<div class="coop-cotutela-metrica">'
                + '<div class="coop-cotutela-metrica-val">' + totalProgramas + '</div>'
                + '<div class="coop-cotutela-metrica-lbl">Total de Programas</div>'
              + '</div>'
            + '</div>';

        const linhasHtml = listaCompleta.map(item => {
            const ativo = iesFiltro === item.sigla;
            const wCot = item.discentesTotal > 0
                ? Math.round((item.discentesCotutela / maxDiscentesIes) * 100)
                : 0;
            const wDup = item.discentesTotal > 0
                ? Math.round((item.discentesDupla / maxDiscentesIes) * 100)
                : 0;

            const tooltipBarra = item.discentesTotal > 0
                ? `${item.sigla}: ${item.discentesTotal} discentes (${item.discentesCotutela} em Cotutela · ${item.ppgsCotutela} PPGs | ${item.discentesDupla} em Dupla Titulação · ${item.ppgsDupla} PPGs)`
                : `${item.sigla}: Sem discentes cadastrados em programas conjuntos`;

            const metricaSintetica = item.discentesTotal > 0
                ? `<strong>${item.discentesTotal} disc.</strong> · ${item.ppgsTotal} PPG${item.ppgsTotal === 1 ? '' : 's'}`
                : `<span style="opacity:0.45;">0 disc. · 0 PPGs</span>`;

            return '<div class="coop-cotutela-row' + (ativo ? ' ativo' : '') + '" data-cotutela-ies="' + esc(item.sigla) + '" role="button" tabindex="0" title="Clique para filtrar por ' + esc(item.sigla) + '">'
                + '<div class="coop-cotutela-ies">'
                  + '<span>' + esc(item.sigla) + '</span>'
                + '</div>'
                + '<div class="coop-cotutela-trilha" title="' + esc(tooltipBarra) + '">'
                  + (wCot > 0 ? '<div class="coop-cotutela-seg-cot" style="width:' + Math.max(4, wCot) + '%;" title="Cotutela: ' + item.discentesCotutela + ' discente' + (item.discentesCotutela === 1 ? '' : 's') + ' (' + item.ppgsCotutela + ' PPG' + (item.ppgsCotutela === 1 ? '' : 's') + ')"></div>' : '')
                  + (wDup > 0 ? '<div class="coop-cotutela-seg-dup" style="width:' + Math.max(4, wDup) + '%;" title="Dupla Titulação: ' + item.discentesDupla + ' discente' + (item.discentesDupla === 1 ? '' : 's') + ' (' + item.ppgsDupla + ' PPG' + (item.ppgsDupla === 1 ? '' : 's') + ')"></div>' : '')
                + '</div>'
                + '<div class="coop-cotutela-metrica-sintetica">'
                  + metricaSintetica
                + '</div>'
                + '</div>';
        }).join('');

        const legendaHtml = ''
            + '<div class="coop-cotutelas-legenda">'
              + '<div class="coop-cotutelas-leg-itens">'
                + '<span class="coop-cotutelas-leg-item"><span class="coop-cotutelas-leg-sw" style="background:#334155;"></span>Cotutela</span>'
                + '<span class="coop-cotutelas-leg-item"><span class="coop-cotutelas-leg-sw" style="background:#94a3b8;"></span>Dupla Titulação</span>'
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

    // ── Redesenho nov/2026: topo, países, IES × formalização, sem registro ──
    const GRUPOS_FORMALIZACAO = [
        { chave: 'formal', label: 'formais', tipos: ['ACORDO_CONVENIO', 'COTUTELA_DUPLA', 'MOU'], cls: 'is-formal' },
        { chave: 'projeto', label: 'projetos financiados', tipos: ['PROJETO_FINANCIADO'], cls: 'is-projeto' },
        { chave: 'colab', label: 'colaborações sem acordo', tipos: ['COLABORACAO', 'nao_informado'], cls: 'is-colab' },
        { chave: 'prosp', label: 'em prospecção', tipos: ['PROSPECCAO'], cls: 'is-prosp' },
    ];
    function grupoFormalizacao(doc) {
        return GRUPOS_FORMALIZACAO.find(g => g.tipos.includes(doc._tipoChave)) || GRUPOS_FORMALIZACAO[2];
    }
    function contarGrupos(docs) {
        const c = { formal: 0, projeto: 0, colab: 0, prosp: 0 };
        docs.forEach(d => { c[grupoFormalizacao(d).chave] += 1; });
        return c;
    }
    function fmtN(n) { return Number(n || 0).toLocaleString('pt-BR'); }
    function pctTxt(n, t) { return t ? Math.round(n / t * 100) + '%' : '0%'; }

    function barraGruposHTML(c, total, largura) {
        return '<div class="coop2-barra" style="width:' + (largura || 100) + '%" aria-hidden="true">'
            + GRUPOS_FORMALIZACAO.map(g => c[g.chave] ? '<span class="coop2-seg ' + g.cls + '" style="flex:' + c[g.chave] + '" title="' + esc(c[g.chave] + ' ' + g.label) + '"></span>' : '').join('')
            + '</div>';
    }

    function irPara(id) {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function renderTopo() {
        const host = document.getElementById('coop-resumo');
        const sit = document.getElementById('coop-situacao');
        if (!host) return;
        const docs = filtrarDocs({});
        const todos = estadoDash.todosDocs;
        const total = docs.length;
        const paises = new Set(docs.map(d => d._chavePais).filter(Boolean)).size;
        const ies = new Set(docs.map(d => d.instituicao_id).filter(x => x && x !== 'Não informada')).size;
        const brics = docs.filter(d => d._brics);
        const c = contarGrupos(docs);
        const porTipo = {};
        docs.forEach(d => { porTipo[d._tipoChave] = (porTipo[d._tipoChave] || 0) + 1; });
        const formaisDet = [['ACORDO_CONVENIO', 'acordo ou convênio'], ['COTUTELA_DUPLA', 'cotutela ou dupla titulação'], ['MOU', 'memorando de entendimento']]
            .filter(([k]) => porTipo[k]).map(([k, l]) => l + ' (' + porTipo[k] + ')');

        host.innerHTML = total ? ''
            + '<div class="coop2-total">'
              + '<span class="d6-nota-lbl">Parcerias</span>'
              + '<strong class="coop2-total-n">' + fmtN(total) + '</strong>'
              + '<span class="d6-nota-base">' + fmtN(paises) + ' países · ' + fmtN(ies) + ' IES' + (brics.length ? ' · ' + brics.length + ' com BRICS' : '') + '</span>'
            + '</div>'
            + '<div class="coop2-form">'
              + '<span class="d6-nota-lbl">Grau de formalização</span>'
              + barraGruposHTML(c, total)
              + '<ul class="coop2-leg">' + GRUPOS_FORMALIZACAO.map(g => '<li><span class="coop2-sw ' + g.cls + '"></span><strong>' + fmtN(c[g.chave]) + '</strong> ' + esc(g.label) + '</li>').join('') + '</ul>'
              + (formaisDet.length ? '<p class="coop2-nota">Formais = ' + esc(formaisDet.join(', ')) + '.</p>' : '')
            + '</div>'
            : '<div class="sna-vazio"><strong>Nenhuma parceria no recorte</strong><span>Ajuste ou limpe os filtros.</span></div>';

        if (!sit) return;
        // Situação: sempre sobre a base inteira, sem filtros.
        const T = todos.length;
        const cT = contarGrupos(todos);
        const semArq = todos.filter(d => !d.arquivo_id && !d.arquivo).length;
        const semAno = todos.filter(d => !d._ano).length;
        const cotut = cotutelasDosAcordos(todos);
        const cotIncomp = cotut.filter(d => !d.ppg_id || !Number(d.qtd_alunos_beneficiados)).length;
        const vazias = [
            ['bancas_internacionais', 'bancas'], ['projetos_cooperacao', 'projetos'],
            ['redes_internacionais', 'redes'], ['visibilidade_internacional', 'eventos'],
        ].filter(([k]) => !(estadoDash[k] || []).length).map(([, l]) => l);
        const iesCom = new Set(todos.map(d => d.instituicao_id));
        const iesSem = estadoDash.iesRede.filter(i => !iesCom.has(i));
        const b = t => '<strong>' + esc(t) + '</strong>';
        const L = [];
        if (cT.colab) L.push({ st: 'pend', html: b(fmtN(cT.colab) + ' de ' + fmtN(T)) + ' parcerias (' + pctTxt(cT.colab, T) + ') sem acordo formal', acao: 'colab', rot: 'Ver' });
        if (semArq) L.push({ st: 'pend', html: semArq === T ? 'Nenhuma parceria com documento anexado' : b(fmtN(semArq)) + ' parcerias sem documento anexado', acao: 'tabela', rot: 'Anexar' });
        if (semAno) L.push({ st: 'pend', html: b(fmtN(semAno)) + ' sem ano de início', acao: 'tabela', rot: 'Completar' });
        if (cotIncomp) L.push({ st: 'pend', html: b(cotIncomp + (cotIncomp === 1 ? ' cotutela' : ' cotutelas')) + ' sem PPG ou discentes', acao: 'cotutelas', rot: 'Completar' });
        if (vazias.length) L.push({ st: 'info', html: vazias.join(', ').replace(/, ([^,]*)$/, ' e $1').replace(/^./, m => m.toUpperCase()) + ' ainda sem registro', acao: 'sem', rot: '' });
        L.push(iesSem.length
            ? { st: 'pend', html: b(iesSem.join(', ')) + ' sem parcerias' }
            : { st: 'ok', html: b(iesCom.size + ' de ' + (estadoDash.iesRede.length || iesCom.size)) + ' IES com parcerias' });
        const bricsT = todos.filter(d => d._brics);
        if (bricsT.length) {
            const pp = {};
            bricsT.forEach(d => { pp[d._nomePais] = (pp[d._nomePais] || 0) + 1; });
            L.push({ st: 'ok', html: b(bricsT.length) + ' parcerias com BRICS (' + esc(Object.entries(pp).sort((x, y) => y[1] - x[1]).map(([p, n]) => p + ' ' + n).join(', ')) + ')' });
        }
        const nPend = L.filter(l => l.st === 'pend').length;
        const dot = { pend: 'aviso', ok: 'ok', info: 'neutro' };
        sit.innerHTML = '<div class="sna-pend-head"><h3 class="sna-pend-tit">Situação da rede</h3>'
            + '<span class="sna-pend-cont">' + (nPend ? nPend + (nPend === 1 ? ' pendência' : ' pendências') : 'Sem pendências') + '</span></div>'
            + '<ul class="sna-pend-lista">' + L.map(l => '<li class="sna-pend-item is-' + l.st + '">'
                + '<span class="gv-dot gv-dot--' + dot[l.st] + '" aria-hidden="true"></span>'
                + '<span class="sr-only">' + ({ pend: 'Pendente: ', ok: 'Concluído: ', info: 'Informação: ' })[l.st] + '</span>'
                + '<span class="sna-pend-txt">' + l.html + '</span>'
                + (l.rot ? '<button type="button" class="sna-pend-acao" data-coop-acao="' + l.acao + '">' + esc(l.rot) + '</button>' : '')
                + '</li>').join('') + '</ul>';
        sit.querySelectorAll('[data-coop-acao]').forEach(btn => btn.addEventListener('click', () => {
            const a = btn.getAttribute('data-coop-acao');
            if (a === 'colab') {
                estadoDash.filtros.tipo = 'COLABORACAO';
                estadoDash.filtros.tipoLabel = INSTRUMENTOS.COLABORACAO.label;
                atualizarDashboardCompleto();
                irPara('coop-secao-tabelas');
            } else if (a === 'cotutelas') irPara('coop-secao-cotutelas');
            else if (a === 'sem') irPara('coop-sem-registro');
            else irPara('coop-secao-tabelas');
        }));
    }

    function renderPaises() {
        const host = document.getElementById('coop-chart-paises');
        const sub = document.getElementById('coop-paises-sub');
        if (!host) return;
        const docs = filtrarDocs({ pais: true });
        const mapa = new Map();
        docs.forEach(d => {
            const k = d._chavePais;
            if (!mapa.has(k)) mapa.set(k, { chave: k, nome: d._nomePais, n: 0 });
            mapa.get(k).n += 1;
        });
        const lista = Array.from(mapa.values()).sort((a, b) => b.n - a.n || a.nome.localeCompare(b.nome, 'pt-BR'));
        if (sub) sub.textContent = lista.length ? 'de ' + lista.length : '';
        if (!lista.length) { host.innerHTML = '<div class="coop-chart-vazio">Nenhuma parceria no recorte.</div>'; return; }
        const top = lista.slice(0, 10);
        const max = top[0].n;
        const cont = {};
        docs.forEach(d => { const c = CONTINENTES.find(x => x.chave === d._regiao); const nm = c ? c.nome : 'Outros'; cont[nm] = (cont[nm] || 0) + 1; });
        host.innerHTML = '<ul class="coop2-paises">' + top.map(p => '<li>'
                + '<button type="button" class="coop2-pais' + (estadoDash.filtros.pais === p.chave ? ' is-sel' : '') + '" data-pais="' + esc(p.chave) + '" data-pais-nome="' + esc(p.nome) + '" aria-pressed="' + (estadoDash.filtros.pais === p.chave) + '">'
                + '<span class="coop2-pais-n">' + esc(p.nome) + '</span>'
                + '<span class="coop2-trilho"><span style="width:' + (p.n / max * 100).toFixed(1) + '%"></span></span>'
                + '<strong>' + p.n + '</strong></button></li>').join('') + '</ul>'
            + '<p class="coop2-rodape">' + esc(Object.entries(cont).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + n).join(' · ')) + '</p>';
        host.querySelectorAll('[data-pais]').forEach(btn => btn.addEventListener('click', () => {
            const k = btn.getAttribute('data-pais');
            if (estadoDash.filtros.pais === k) { estadoDash.filtros.pais = ''; estadoDash.filtros.paisLabel = ''; }
            else { estadoDash.filtros.pais = k; estadoDash.filtros.paisLabel = btn.getAttribute('data-pais-nome'); }
            atualizarDashboardCompleto();
        }));
    }

    function renderIesFormalizacao() {
        const container = document.getElementById('coop-chart-instrumentos');
        if (!container) return;
        const docs = filtrarDocs({ ies: true });
        if (!docs.length) { container.innerHTML = '<div class="coop-chart-vazio">Nenhuma parceria no recorte.</div>'; return; }
        const porIes = {};
        docs.forEach(d => { (porIes[d.instituicao_id] = porIes[d.instituicao_id] || []).push(d); });
        estadoDash.iesRede.forEach(i => { porIes[i] = porIes[i] || []; });
        const linhas = Object.entries(porIes).map(([ies, l]) => ({ ies, c: contarGrupos(l), t: l.length }))
            .sort((a, b) => b.t - a.t || a.ies.localeCompare(b.ies, 'pt-BR'));
        const max = Math.max(1, ...linhas.map(l => l.t));
        const tot = contarGrupos(docs);
        const cel = (n) => '<td class="tb-num' + (n ? '' : ' coop2-zero') + '">' + fmtN(n) + '</td>';
        const semFormal = linhas.filter(l => l.t && !l.c.formal).map(l => l.ies);
        const quaseSem = linhas.filter(l => l.t >= 5 && l.c.formal && l.c.colab / l.t >= .9).map(l => l.ies + ' (' + l.c.colab + ' de ' + l.t + ' sem acordo)');
        container.innerHTML = '<div class="coop2-tab-wrap"><table class="coop2-tab">'
            + '<thead><tr><th scope="col">IES</th><th scope="col" class="coop2-c-bar">Composição</th>'
            + '<th scope="col" class="tb-num">Formais</th><th scope="col" class="tb-num">Projetos</th><th scope="col" class="tb-num">Colaborações</th><th scope="col" class="tb-num">Prospecção</th><th scope="col" class="tb-num">Total</th></tr></thead><tbody>'
            + linhas.map(l => '<tr class="' + (estadoDash.filtros.ies === l.ies ? 'is-sel' : '') + '">'
                + '<th scope="row"><button type="button" class="coop2-link-ies" data-ies="' + esc(l.ies) + '" aria-pressed="' + (estadoDash.filtros.ies === l.ies) + '">' + esc(l.ies) + '</button></th>'
                + '<td>' + (l.t ? barraGruposHTML(l.c, l.t, l.t / max * 100) : '<span class="coop2-zero">sem parcerias</span>') + '</td>'
                + cel(l.c.formal) + cel(l.c.projeto) + cel(l.c.colab) + cel(l.c.prosp)
                + '<td class="tb-num"><strong>' + fmtN(l.t) + '</strong></td></tr>').join('')
            + '<tr class="coop2-total-linha"><th scope="row">Rede</th><td></td>' + cel(tot.formal) + cel(tot.projeto) + cel(tot.colab) + cel(tot.prosp) + '<td class="tb-num"><strong>' + fmtN(docs.length) + '</strong></td></tr>'
            + '</tbody></table></div>'
            + '<div class="coop2-leg-linha"><ul class="coop2-leg">' + GRUPOS_FORMALIZACAO.map(g => '<li><span class="coop2-sw ' + g.cls + '"></span>' + esc(g.label.charAt(0).toUpperCase() + g.label.slice(1)) + '</li>').join('') + '</ul><span>Clique na IES para filtrar</span></div>'
            + ((semFormal.length || quaseSem.length)
                ? '<p class="coop2-rodape">' + esc([quaseSem.length ? quaseSem.join('; ') : '', semFormal.length ? semFormal.join(', ') + (semFormal.length === 1 ? ' não tem' : ' não têm') + ' nenhuma parceria formal' : ''].filter(Boolean).join('. ')) + '.</p>' : '');
        container.querySelectorAll('[data-ies]').forEach(btn => btn.addEventListener('click', () => {
            const s = btn.getAttribute('data-ies');
            estadoDash.filtros.ies = estadoDash.filtros.ies === s ? '' : s;
            popularSelectsGlobais();
            atualizarDashboardCompleto();
        }));
    }

    function cotutelasDosAcordos(docs) {
        return (docs || []).filter(d => d._tipoChave === 'COTUTELA_DUPLA' || chaveTexto(d.finalidade || '').includes('cotutela'));
    }

    function renderCotutelasDosAcordos() {
        const container = document.getElementById('coop-chart-cotutelas');
        if (!container) return false;
        if ((estadoDash.cotutelas || []).length) return false;
        const lista = cotutelasDosAcordos(filtrarDocs({ tipo: true }));
        if (!lista.length) {
            container.innerHTML = '<div class="coop-chart-vazio">Nenhuma parceria de cotutela ou dupla titulação no recorte.</div>';
            return true;
        }
        const tipoTit = (d) => {
            const t = chaveTexto(d.tipo_titulacao || '');
            return t.includes('dupla') ? 'Dupla titulação' : (t.includes('cotutela') ? 'Cotutela' : '');
        };
        const na = '<span class="coop2-zero">não informado</span>';
        container.innerHTML = '<p class="coop2-nota">Lidos das parcerias com instrumento “cotutela / dupla titulação”.</p>'
            + '<div class="coop2-tab-wrap"><table class="coop2-tab"><thead><tr><th scope="col">Parceiro</th><th scope="col">País</th><th scope="col">IES</th><th scope="col">Tipo</th><th scope="col">PPG</th><th scope="col" class="tb-num">Discentes</th><th scope="col"><span class="sr-only">Ação</span></th></tr></thead><tbody>'
            + lista.map(d => '<tr><th scope="row">' + esc(d.nome_parceiro || '—') + '</th><td>' + esc(d._nomePais) + '</td><td>' + esc(d.instituicao_id) + '</td>'
                + '<td>' + (tipoTit(d) ? esc(tipoTit(d)) : na) + '</td><td>' + (d.ppg_id ? esc(d.ppg_id) : na) + '</td>'
                + '<td class="tb-num">' + (Number(d.qtd_alunos_beneficiados) ? fmtN(d.qtd_alunos_beneficiados) : '<span class="coop2-zero">—</span>') + '</td>'
                + '<td class="tb-num"><button type="button" class="coop2-link" data-cot-id="' + esc(d.id) + '">' + ((d.ppg_id && Number(d.qtd_alunos_beneficiados)) ? 'Editar' : 'Completar') + '</button></td></tr>').join('')
            + '</tbody></table></div>';
        container.querySelectorAll('[data-cot-id]').forEach(btn => btn.addEventListener('click', () => {
            if (typeof window.CGT_COOP_ABRIR_REGISTRO === 'function') window.CGT_COOP_ABRIR_REGISTRO(btn.getAttribute('data-cot-id'));
        }));
        return true;
    }

    function renderSemRegistro() {
        const sec = document.getElementById('coop-sem-registro');
        const itens = [
            { k: 'bancas_internacionais', aba: 1, n: 'Bancas internacionais', d: 'Defesas com membro estrangeiro, presencial ou remoto.' },
            { k: 'projetos_cooperacao', aba: 2, n: 'Projetos de cooperação', d: '' },
            { k: 'redes_internacionais', aba: 3, n: 'Redes e consórcios', d: '' },
            { k: 'visibilidade_internacional', aba: 4, n: 'Eventos e visibilidade', d: 'Eventos, prêmios e cargos em sociedades internacionais.' },
        ];
        const todos = estadoDash.todosDocs;
        const nProj = todos.filter(d => d._tipoChave === 'PROJETO_FINANCIADO').length;
        const nRede = todos.filter(d => chaveTexto(d.finalidade || '').includes('rede')).length;
        itens[1].d = nProj ? nProj + (nProj === 1 ? ' parceria é' : ' parcerias são') + ' “projeto financiado” e podem virar projetos.' : 'Projetos conjuntos com financiamento.';
        itens[2].d = nRede ? nRede + (nRede === 1 ? ' parceria tem' : ' parcerias têm') + ' finalidade “redes e consórcios”.' : 'Redes e consórcios internacionais.';
        const vazios = itens.filter(i => !(estadoDash[i.k] || []).length);
        const secPR = document.getElementById('coop-secao-projetos-redes');
        const secBV = document.getElementById('coop-secao-bancas-visibilidade');
        if (secPR) secPR.hidden = !(estadoDash.projetos_cooperacao.length || estadoDash.redes_internacionais.length);
        if (secBV) secBV.hidden = !(estadoDash.bancas_internacionais.length || estadoDash.visibilidade_internacional.length);
        const linha3 = document.querySelector('.coop-grid-linha3');
        if (linha3) linha3.hidden = Boolean(secPR && secPR.hidden && secBV && secBV.hidden);
        if (!sec) return;
        sec.hidden = !vazios.length;
        if (!vazios.length) return;
        sec.innerHTML = '<div class="gv-head"><div><h2 class="gv-tit" id="coop-sr-tit">Ainda sem registro</h2>'
            + '<p class="gv-sub">Itens da dimensão que a rede ainda não lançou.</p></div></div>'
            + '<ul class="coop2-vazios" style="grid-template-columns:repeat(' + vazios.length + ',minmax(0,1fr))">' + vazios.map(v => '<li>'
                + '<span class="coop2-vazio-n"><span class="gv-dot gv-dot--neutro" aria-hidden="true"></span>' + esc(v.n) + '</span>'
                + '<span class="coop2-vazio-d">' + esc(v.d) + '</span>'
                + '<button type="button" class="coop2-link" data-cad-aba="' + v.aba + '">Cadastrar</button></li>').join('') + '</ul>';
        sec.querySelectorAll('[data-cad-aba]').forEach(btn => btn.addEventListener('click', () => {
            if (typeof window.CGT_COOP_ABRIR_CADASTRO === 'function') window.CGT_COOP_ABRIR_CADASTRO(Number(btn.getAttribute('data-cad-aba')));
        }));
    }

    function ajustarEvolucao() {
        const sec = document.getElementById('coop-secao-evolucao');
        if (!sec) return;
        const T = estadoDash.todosDocs.length;
        const comAno = estadoDash.todosDocs.filter(d => d._ano).length;
        sec.hidden = !(T && comAno / T >= 0.5);
    }

    function atualizarTabelaDetalhada() {
        if (typeof estadoDash.atualizarTabela !== 'function') return;
        const docsFiltrados = filtrarDocs({});
        estadoDash.atualizarTabela(docsFiltrados, estadoDash.todosDocs.length);
    }

    async function atualizarDashboardCompleto() {
        atualizarBotaoFiltros();
        renderizarChipsAtivos();
        renderTopo();
        renderPaises();
        ajustarEvolucao();
        renderGraficoEvolucao();
        renderIesFormalizacao();
        if (!renderCotutelasDosAcordos()) renderPainelCotutelas();
        renderPainelProjetosRedes();
        renderPainelBancasVisibilidade();
        renderSemRegistro();
        atualizarTabelaDetalhada();
        await renderMapaCooperacao();
    }

    function filtrarPorEixosGlobais(lista) {
        const f = estadoDash.filtros || {};
        return (Array.isArray(lista) ? lista : []).filter(item => {
            if (!item) return false;
            if (f.ies) {
                const iesItem = String(item.instituicao_id || item.ies || '').trim().toUpperCase();
                if (iesItem && iesItem !== String(f.ies).trim().toUpperCase()) return false;
            }
            if (f.tema) {
                const temaItem = String(item.tema_id || item.tema || '').trim();
                if (temaItem !== String(f.tema).trim()) return false;
            }
            if (f.ano) {
                const anoItem = String(item.ano || item.ano_ingresso || '').trim();
                if (anoItem && anoItem !== String(f.ano).trim()) return false;
            }
            return true;
        });
    }

    function renderPainelProjetosRedes() {
        const container = document.getElementById('coop-chart-projetos-redes');
        if (!container) return;
        const projetos = filtrarPorEixosGlobais(estadoDash.projetos_cooperacao);
        const redes = filtrarPorEixosGlobais(estadoDash.redes_internacionais);
        if (!projetos.length && !redes.length) {
            container.innerHTML = '<div class="coop-chart-vazio">Nenhum projeto de cooperação ou rede internacional cadastrado para os filtros selecionados.</div>';
            return;
        }
        const porFomento = { nacional: 0, internacional: 0, ambos: 0 };
        projetos.forEach(p => {
            const k = String(p.fomento || '').toLowerCase();
            if (k in porFomento) porFomento[k] += 1;
        });
        const redesAtivas = redes.filter(r => String(r.status || 'ativa').toLowerCase() === 'ativa').length;
        const redesBrics = redes.filter(r => Boolean(r.is_brics)).length;
        const maxVal = Math.max(projetos.length, redes.length, 1);

        const barra = (label, valor, cor) => {
            const pct = Math.round((valor / maxVal) * 100);
            return '<div class="coop-cotutela-linha">'
                + '<div class="coop-cotutela-cab"><span class="coop-cotutela-ies">' + esc(label) + '</span>'
                + '<span class="coop-cotutela-total">' + esc(valor) + '</span></div>'
                + '<div class="coop-cotutela-barra"><span style="width:' + pct + '%;background:' + cor + ';display:block;height:100%;border-radius:4px;"></span></div>'
                + '</div>';
        };

        container.innerHTML = '<div class="coop-cotutelas-wrap">'
            + '<div class="coop-cotutelas-resumo">'
            +   '<span><strong>' + esc(projetos.length) + '</strong> projetos</span>'
            +   '<span><strong>' + esc(redes.length) + '</strong> redes (' + esc(redesAtivas) + ' ativas, ' + esc(redesBrics) + ' BRICS)</span>'
            + '</div>'
            + '<div class="coop-cotutelas-lista">'
            +   barra('Projetos — Fomento Nacional', porFomento.nacional, '#334155')
            +   barra('Projetos — Fomento Internacional', porFomento.internacional, '#0f766e')
            +   barra('Projetos — Fomento Misto (Ambos)', porFomento.ambos, '#2563eb')
            +   barra('Redes & Consórcios Internacionais', redes.length, '#64748b')
            + '</div></div>';
    }

    function renderPainelBancasVisibilidade() {
        const container = document.getElementById('coop-chart-bancas-visibilidade');
        if (!container) return;
        const bancas = filtrarPorEixosGlobais(estadoDash.bancas_internacionais);
        const vis = filtrarPorEixosGlobais(estadoDash.visibilidade_internacional);
        if (!bancas.length && !vis.length) {
            container.innerHTML = '<div class="coop-chart-vazio">Nenhuma banca internacional ou marco de visibilidade cadastrado para os filtros selecionados.</div>';
            return;
        }
        const doutorado = bancas.filter(b => String(b.nivel || '').toLowerCase() === 'doutorado').length;
        const mestrado = bancas.filter(b => String(b.nivel || '').toLowerCase() === 'mestrado').length;
        const eventosExt = vis.filter(v => v.tipo_registro === 'evento_exterior').length;
        const marcos = vis.length - eventosExt;
        const maxVal = Math.max(bancas.length, vis.length, 1);

        const barra = (label, valor, cor) => {
            const pct = Math.round((valor / maxVal) * 100);
            return '<div class="coop-cotutela-linha">'
                + '<div class="coop-cotutela-cab"><span class="coop-cotutela-ies">' + esc(label) + '</span>'
                + '<span class="coop-cotutela-total">' + esc(valor) + '</span></div>'
                + '<div class="coop-cotutela-barra"><span style="width:' + pct + '%;background:' + cor + ';display:block;height:100%;border-radius:4px;"></span></div>'
                + '</div>';
        };

        container.innerHTML = '<div class="coop-cotutelas-wrap">'
            + '<div class="coop-cotutelas-resumo">'
            +   '<span><strong>' + esc(bancas.length) + '</strong> bancas (' + esc(doutorado) + ' Dout., ' + esc(mestrado) + ' Mest.)</span>'
            +   '<span><strong>' + esc(eventosExt) + '</strong> eventos no exterior · <strong>' + esc(marcos) + '</strong> marcos</span>'
            + '</div>'
            + '<div class="coop-cotutelas-lista">'
            +   barra('Bancas de Doutorado com Estrangeiro', doutorado, '#1e293b')
            +   barra('Bancas de Mestrado com Estrangeiro', mestrado, '#475569')
            +   barra('Eventos Organizados no Exterior', eventosExt, '#0f766e')
            +   barra('Prêmios, Cátedras & Comitês Editoriais', marcos, '#7c3aed')
            + '</div></div>';
    }

    async function iniciarOuAtualizarDashboard(convenios, opcoes) {
        const opts = opcoes || {};
        if (typeof opts.atualizarTabela === 'function') {
            estadoDash.atualizarTabela = opts.atualizarTabela;
        }
        estadoDash.diagnostico = Array.isArray(opts.diagnostico) ? opts.diagnostico : [];
        estadoDash.cotutelas = Array.isArray(opts.cotutelas) ? opts.cotutelas : [];
        estadoDash.projetos_cooperacao = Array.isArray(opts.projetos_cooperacao) ? opts.projetos_cooperacao : [];
        estadoDash.redes_internacionais = Array.isArray(opts.redes_internacionais) ? opts.redes_internacionais : [];
        estadoDash.bancas_internacionais = Array.isArray(opts.bancas_internacionais) ? opts.bancas_internacionais : [];
        estadoDash.visibilidade_internacional = Array.isArray(opts.visibilidade_internacional) ? opts.visibilidade_internacional : [];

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
