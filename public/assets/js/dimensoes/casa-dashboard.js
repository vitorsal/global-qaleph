(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

    const ROTULO_ABA = [tr('Eventos'), tr('Estrangeiros'), tr('Acolhimento')];

    // Recursos de governanca_ies que dizem respeito ao acolhimento. O banco tem
    // registros com o código do formulário e com o rótulo por extenso.
    const ESTRUTURA = [
        { id: 'centro_apoio', rotulo: tr('Apoio ao estrangeiro'), textos: ['centro de apoio a estrangeiros', 'centro de acolhimento de estrangeiros'] },
        { id: 'boas_vindas', rotulo: tr('Boas-vindas'), textos: ['materiais de boas-vindas e instrucionais para estrangeiros'] },
        { id: 'imersao', rotulo: tr('Imersão cultural'), textos: ['atividades de imersao cultural'] },
        { id: 'delegacoes', rotulo: tr('Delegações'), textos: ['programas de apoio a delegacoes internacionais'] },
    ];

    const EIXOS = [
        { id: 'ALJ', rotulo: tr('Moradia'), desc: tr('Alojamento / moradia') },
        { id: 'AUX', rotulo: tr('Auxílio'), desc: tr('Apoio financeiro / material') },
        { id: 'PSI', rotulo: tr('Psicossocial'), desc: tr('Apoio psicossocial') },
        { id: 'PLE', rotulo: tr('Português'), desc: tr('Português para estrangeiros') },
        { id: 'VAM', rotulo: tr('Migração'), desc: tr('Visitas e adaptação migratória / regularização') },
    ];

    const CATEGORIAS = [
        ['docente', tr('Docentes')],
        ['pesquisador', tr('Pesquis.')],
        ['pos_graduando', tr('Pós-grad.')],
        ['tecnico', tr('Técnicos')],
    ];

    const REGIAO = {
        africa: tr('África'), america_norte: tr('América do Norte'), america_latina_caribe: tr('América Latina'),
        asia: tr('Ásia'), europa: tr('Europa'), oceania: tr('Oceania'),
    };

    const estado = {
        eventos: [],
        acolhimentos: [],
        presencas: [],
        governancaIES: [],
        diagnostico: [],
        regiaoPorPais: null,
        bricsPorPais: null,
        regiaoOrigem: '',
        atualizarBlocos: null,
        filtros: { ies: '', ano: '' },
        filtroAberto: false,
        abaAtiva: 0,
        inicializado: false,
    };


    const esc = (v) => window.CGT.esc(v);
    function dd(item) { return (item && (item.dados || item)) || {}; }
    function chave(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
    function semAcento(v) {
        return String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
    }
    function num(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }
    function fmtInt(n) { return num(n).toLocaleString('pt-BR'); }
    function anoDe(v) { const m = String(v || '').match(/^(\d{4})/); return m ? Number(m[1]) : null; }
    function verdadeiro(v) { return v === true || ['sim', 'true', '1'].indexOf(semAcento(v)) >= 0; }

    function pill(texto, nivel) {
        return '<span class="gv-pill"><span class="gv-dot gv-dot--' + (nivel || 'neutro') + '" aria-hidden="true"></span>' + esc(texto) + '</span>';
    }
    function botao(texto, acao, primario) {
        return '<button type="button" class="gv-btn' + (primario ? ' gv-btn--primario' : '') + '" data-cs-acao="' + esc(acao) + '">' + esc(texto) + '</button>';
    }
    function cabecalho(id, titulo, sub, direita) {
        return '<header class="gv-head"><div><h3 class="gv-tit" id="' + id + '">' + esc(titulo) + '</h3>'
            + (sub ? '<p class="gv-sub">' + sub + '</p>' : '') + '</div>' + (direita || '') + '</header>';
    }
    function mostrar(id, html) {
        const el = document.getElementById(id);
        if (!el) return;
        if (html == null) { el.hidden = true; el.innerHTML = ''; return; }
        el.hidden = false;
        el.innerHTML = html;
    }
    function marca(v, nome) {
        return '<span class="gv-m gv-m--' + (v ? 'on' : 'off') + '" role="img" aria-label="' + esc(tr('%{nome}: %{situacao}', { nome, situacao: v ? tr('possui') : tr('não possui') })) + '"></span>';
    }

    async function carregarRegioes() {
        if (estado.regiaoPorPais) return;
        estado.regiaoPorPais = {};
        try {
            const j = await fetch('/assets/dados/paises.json').then(r => r.json());
            estado.bricsPorPais = {};
            (j.paises || []).forEach(p => { estado.regiaoPorPais[semAcento(p.nome)] = p.regiao; estado.bricsPorPais[semAcento(p.nome)] = !!p.brics; });
        } catch (e) {
            console.warn('[casa] países sem região', e);
        }
    }


    function iesDaRede() {
        const lista = [];
        const vistos = new Set();
        const add = (s) => { const t = String(s || '').trim(); const k = chave(t); if (t && !vistos.has(k)) { vistos.add(k); lista.push(t); } };
        estado.diagnostico.forEach(item => { const d = dd(item); add(d.sigla || d.ies || item.id); });
        estado.governancaIES.forEach(item => add(dd(item).ies));
        return lista;
    }

    function estruturaPorIES() {
        // Registro mais recente de cada IES.
        const porIES = {};
        estado.governancaIES.forEach(item => {
            const d = dd(item);
            const k = chave(d.ies);
            if (!k) return;
            if (!porIES[k] || num(d.ano) > num(porIES[k].ano)) porIES[k] = d;
        });
        const out = {};
        Object.keys(porIES).forEach(k => {
            const textos = (Array.isArray(porIES[k].recursos) ? porIES[k].recursos : []).map(semAcento);
            out[k] = ESTRUTURA.map(e => textos.some(t => t === e.id || e.textos.indexOf(t) >= 0));
        });
        return out;
    }

    function extrairRecorte() {
        const f = estado.filtros;
        const fIES = chave(f.ies);
        const passaIES = (s) => !fIES || chave(s) === fIES;
        const todasIES = iesDaRede();

        const eventosTodos = estado.eventos.map(item => {
            const d = dd(item);
            return {
                ies: d.instituicao_id || d.ies || '', titulo: d.titulo || '',
                ano: num(d.ano) || anoDe(d.data_realizacao || d.data_inicio),
                publico: num(d.publico_estimado), internacional: num(d.publico_internacional),
                seminario: verdadeiro(d.is_seminario_anual_rede),
                _o: item,
            };
        }).filter(e => passaIES(e.ies));
        const anosEv = Array.from(new Set(eventosTodos.map(e => e.ano).filter(Boolean))).sort((a, b) => b - a);
        const anoRef = f.ano ? Number(f.ano) : (anosEv[0] || new Date().getFullYear());
        const eventos = eventosTodos.filter(e => e.ano === anoRef);

        const hoje = new Date().toISOString().slice(0, 10);
        const presencasTodas = estado.presencas.map(item => {
            const d = dd(item);
            return {
                ies: d.instituicao_id || d.ies || '', categoria: semAcento(d.categoria),
                pais: d.pais_origem || d.pais || '',
                inicio: String(d.data_inicio || d.inicio || '').slice(0, 10), fim: String(d.data_fim || d.fim || '').slice(0, 10),
                formal: verdadeiro(d.is_mobilidade_formal) || d.tipo_vinculo === 'mobilidade_formal',
                _o: item,
            };
        }).filter(p => passaIES(p.ies));
        // Mobilidade formal conta na Dimensão 5, não aqui.
        const presentes = presencasTodas.filter(p => {
            if (p.formal) return false;
            if (f.ano) {
                const a = Number(f.ano);
                return (!p.inicio || anoDe(p.inicio) <= a) && (!p.fim || anoDe(p.fim) >= a);
            }
            return (!p.inicio || p.inicio <= hoje) && (!p.fim || p.fim >= hoje);
        });

        const acolhimentosTodos = estado.acolhimentos.map(item => {
            const d = dd(item);
            const extras = d.dados_extras || {};
            return {
                ies: d.ies || d.instituicao_id || '', eixo: String(d.tipo || '').toUpperCase(),
                ano: num(d.ano) || anoDe(d.data_inicio),
                atendidos: num(d.qtd_atendidos != null ? d.qtd_atendidos : (d.atendidos != null ? d.atendidos : extras.atendidos)),
                _o: item,
            };
        }).filter(a => passaIES(a.ies));
        const acolhimentos = acolhimentosTodos.filter(a => !f.ano || a.ano === Number(f.ano));

        return {
            todasIES, iesLista: todasIES.filter(passaIES), anoRef, anosEv,
            eventosTodos, eventos, presencasTodas, presentes, acolhimentosTodos, acolhimentos,
            estrutura: estruturaPorIES(),
        };
    }

    function baseVazia() {
        return !estado.eventos.length && !estado.presencas.length && !estado.acolhimentos.length;
    }


    function renderRoteiro() {
        const etapas = [
            [tr('Eventos no campus'), tr('Seminários, congressos, aulas magnas e colóquios realizados nas IES, com público total e estrangeiro.'), tr('Cadastrar evento'), 0],
            [tr('Estrangeiros presentes'), tr('Docentes, pesquisadores, pós-graduandos e técnicos estrangeiros nas IES, com país e vínculo.'), tr('Cadastrar estrangeiro'), 1],
            [tr('Ações de acolhimento'), tr('Moradia, auxílio, apoio psicossocial, português e regularização migratória, com número de atendidos.'), tr('Cadastrar ação'), 2],
        ];
        mostrar('cs-roteiro', '<div class="gv-onb">'
            + '<h3 class="gv-onb-tit" id="cs-rot-tit">' + esc(tr('Ainda não há registros de internacionalização em casa')) + '</h3>'
            + '<p class="gv-onb-txt">' + esc(tr('Esta dimensão mostra o que acontece no campus: eventos, estrangeiros presentes e o acolhimento oferecido a eles.')) + '</p>'
            + '<ol class="gv-etapas">' + etapas.map((e, i) => '<li class="gv-etapa">'
                + '<span class="gv-etapa-num" aria-hidden="true">' + (i + 1) + '</span>'
                + '<div class="gv-etapa-txt"><strong>' + esc(e[0]) + '</strong><span>' + esc(e[1]) + '</span></div>'
                + botao(e[2], 'cad:' + e[3], i === 0) + '</li>').join('')
            + '</ol></div>');
    }


    function renderEventos(r) {
        const total = r.eventos.reduce((n, e) => n + e.publico, 0);
        const intl = r.eventos.reduce((n, e) => n + e.internacional, 0);
        const seminario = r.eventosTodos.find(e => e.ano === r.anoRef && e.seminario);
        const aviso = seminario
            ? '<div class="cs-aviso">' + pill(tr('Realizado'), 'ok') + '<span>' + esc(tr('Seminário anual da rede de %{ano}: %{titulo}', { ano: r.anoRef, titulo: seminario.titulo + (seminario.ies ? ' (' + seminario.ies + ')' : '') })) + '</span></div>'
            : '<div class="cs-aviso">' + pill(tr('Pendente'), 'aviso') + '<span>' + esc(tr('Seminário anual da rede de %{ano} ainda não registrado (Edital, item 7.3)', { ano: r.anoRef })) + '</span></div>';

        const linhas = r.iesLista.map(s => {
            const k = chave(s);
            const da = r.eventos.filter(e => chave(e.ies) === k);
            const pub = da.reduce((t, e) => t + e.publico, 0);
            const intl = da.reduce((t, e) => t + e.internacional, 0);
            const local = Math.max(0, pub - intl);
            return { s, n: da.length, pub, intl, local };
        }).filter(l => l.n > 0 || l.pub > 0).sort((a, b) => b.intl - a.intl || b.pub - a.pub || b.n - a.n);
        const maxPub = Math.max(1, ...linhas.map(l => l.pub));

        const pEv = r.eventos.length === 1
            ? tr('1 evento em %{ano}', { ano: r.anoRef })
            : tr('%{n} eventos em %{ano}', { n: fmtInt(r.eventos.length), ano: r.anoRef });
        const pPart = r.eventos.length
            ? tr('%{total} participantes, %{intl} estrangeiros%{pct}', { total: fmtInt(total), intl: fmtInt(intl), pct: total ? ' (' + Math.round(intl / total * 100) + '%)' : '' })
            : '';
        const sub = pPart ? pEv + ' · ' + pPart : pEv;
        const html = cabecalho('cs-ev-tit', tr('Eventos no campus e alcance internacional'), esc(sub), botao(tr('Ver eventos'), 'aba:0'))
            + aviso
            + (r.eventos.length
                ? '<div class="cs-subhead"><h4 class="cr-lbl">' + esc(tr('Público por IES')) + '</h4><div class="cr-legenda" aria-hidden="true"><span><i class="cr-sw"></i>' + esc(tr('Público internacional')) + '</span><span><i class="cr-sw cr-sw--base"></i>' + esc(tr('Público local')) + '</span></div></div>'
                + '<div class="cr-linhas">' + linhas.map(l => {
                    const wIntl = (l.intl / maxPub * 100).toFixed(1) + '%';
                    const wLoc = (l.local / maxPub * 100).toFixed(1) + '%';
                    const rotEv = l.n === 1 ? tr('1 ev.') : tr('%{n} ev.', { n: fmtInt(l.n) });
                    const aria = tr('%{ies}: %{n} eventos, %{pub} participantes (%{intl} internacionais, %{loc} locais)', { ies: l.s, n: l.n, pub: l.pub, intl: l.intl, loc: l.local });
                    return '<div class="cr-linha cs-linha-ev"><span class="cr-ies">' + esc(l.s) + '</span>'
                        + '<div class="cr-stack cr-stack--linha" role="img" aria-label="' + esc(aria) + '" title="' + esc(aria) + '">'
                        + '<span class="v" data-style-w="' + wIntl + '"></span>'
                        + '<span class="p" data-style-w="' + wLoc + '"></span></div>'
                        + '<span class="cr-n"><strong>' + esc(rotEv) + '</strong> <span class="cr-mudo">· ' + fmtInt(l.pub) + ' (' + fmtInt(l.intl) + ')</span></span></div>';
                }).join('') + '</div>'
                : '<p class="gv-vazio">' + esc(tr('Nenhum evento registrado em %{ano}.', { ano: r.anoRef })) + '</p>');
        mostrar('cs-eventos', html);
    }


    function regiaoDe(x) { return (estado.regiaoPorPais || {})[semAcento(x.pais)] || 'outros'; }

    function presentesNaRegiao(r) {
        return estado.regiaoOrigem ? r.presentes.filter(x => regiaoDe(x) === estado.regiaoOrigem) : r.presentes;
    }

    function renderEstrangeiros(r) {
        const p = presentesNaRegiao(r);
        const quando = estado.filtros.ano ? tr('em %{ano}', { ano: estado.filtros.ano }) : tr('agora');
        const paisesCont = {};
        p.forEach(x => { if (x.pais) paisesCont[x.pais] = (paisesCont[x.pais] || 0) + 1; });
        const paises = Object.entries(paisesCont).sort((a, b) => b[1] - a[1]);
        const pPres = p.length === 1
            ? tr('1 presente %{quando}', { quando })
            : tr('%{n} presentes %{quando}', { n: fmtInt(p.length), quando });
        const pPaises = paises.length
            ? (paises.length === 1 ? tr('1 país') : tr('%{n} países', { n: fmtInt(paises.length) }))
            : '';
        const sub = pPaises ? pPres + ' · ' + pPaises : pPres;

        if (!p.length) {
            mostrar('cs-estrangeiros', cabecalho('cs-es-tit', tr('Estrangeiros ativos por IES e perfil'), esc(sub), botao(tr('Ver pessoas'), 'aba:1'))
                + '<p class="gv-vazio">' + esc(tr('Nenhum estrangeiro presente %{quando}. Mobilidade formal é contada na Dimensão 5.', { quando })) + '</p>');
            return;
        }

        const linhas = r.iesLista.map(s => {
            const k = chave(s);
            const da = p.filter(x => chave(x.ies) === k);
            const cats = CATEGORIAS.map(([id]) => da.filter(x => x.categoria === id).length);
            return { s, cats, total: da.length };
        }).filter(l => l.total > 0).sort((a, b) => b.total - a.total);
        const maxTot = Math.max(1, ...linhas.map(l => l.total));
        const classesCat = ['cs-cat-docente', 'cs-cat-pesq', 'cs-cat-pos', 'cs-cat-tec'];
        const swCat = ['', 'cr-sw--pesq', 'cr-sw--pos', 'cr-sw--tec-cs'];
        const totaisCat = CATEGORIAS.map(([, rot], i) => ({
            rot,
            sw: swCat[i],
            n: linhas.reduce((acc, l) => acc + (l.cats[i] || 0), 0),
        }));
        const legenda = '<div class="cr-legenda" aria-hidden="true">'
            + totaisCat.map(c => '<span><i class="cr-sw' + (c.sw ? ' ' + c.sw : '') + '"></i>' + esc(c.rot) + ' (' + fmtInt(c.n) + ')</span>').join('')
            + '</div>';
        const barras = '<div class="cr-linhas">' + linhas.map(l => {
            const aria = l.s + ': ' + CATEGORIAS.map(([, rot], i) => l.cats[i] + ' ' + rot.toLowerCase()).join(', ') + ' (total ' + l.total + ')';
            return '<div class="cr-linha cs-linha-es"><span class="cr-ies">' + esc(l.s) + '</span>'
                + '<div class="cr-stack cr-stack--linha" role="img" aria-label="' + esc(aria) + '" title="' + esc(aria) + '">'
                + l.cats.map((n, i) => '<span class="' + classesCat[i] + '" data-style-w="' + (n / maxTot * 100).toFixed(1) + '%"></span>').join('')
                + '</div>'
                + '<span class="cr-n"><strong>' + fmtInt(l.total) + '</strong></span></div>';
        }).join('') + '</div>';

        mostrar('cs-estrangeiros', cabecalho('cs-es-tit', tr('Estrangeiros ativos por IES e perfil'), esc(sub), botao(tr('Ver pessoas'), 'aba:1')) + legenda + barras);
    }


    // Card 3 — Origem geográfica: Top países em barras, pills de região e destaque BRICS.
    function renderOrigem(r) {
        const todos = r.presentes;
        if (!todos.length) { mostrar('cs-origem', null); return; }
        const contReg = {};
        todos.forEach(x => { const rg = regiaoDe(x); contReg[rg] = (contReg[rg] || 0) + 1; });
        const nomeReg = (k) => REGIAO[k] || tr('Outros');
        const ordemReg = Object.keys(REGIAO).concat(['outros']);
        const pills = '<div class="gv-chips" role="group" aria-label="' + esc(tr('Filtrar por região')) + '">'
            + '<button type="button" class="gv-chip' + (estado.regiaoOrigem ? '' : ' on') + '" aria-pressed="' + (!estado.regiaoOrigem) + '" data-cs-regiao="">' + esc(tr('Todas')) + '</button>'
            + ordemReg.filter(k => contReg[k]).map(k => '<button type="button" class="gv-chip' + (estado.regiaoOrigem === k ? ' on' : '') + '" aria-pressed="' + (estado.regiaoOrigem === k) + '" data-cs-regiao="' + esc(k) + '">'
                + esc(nomeReg(k)) + ' · ' + contReg[k] + '</button>').join('')
            + '</div>';

        const p = presentesNaRegiao(r);
        const cont = {};
        p.forEach(x => { if (x.pais) cont[x.pais] = (cont[x.pais] || 0) + 1; });
        const paises = Object.entries(cont).sort((a, b) => b[1] - a[1]);
        const maxP = Math.max(1, ...paises.map(x => x[1]));
        const TOP = 8;
        const brics = (nome) => !!(estado.bricsPorPais || {})[semAcento(nome)];
        const barras = paises.slice(0, TOP).map(([nome, q]) => '<div class="cr-linha cr-linha--larga' + (brics(nome) ? ' cs-brics' : '') + '"><span>'
            + esc(nome) + (brics(nome) ? ' <span class="cs-tag-brics" title="' + esc(tr('País membro do BRICS')) + '">BRICS</span>' : '')
            + ' <small class="mudo">' + esc(nomeReg(regiaoDe({ pais: nome }))) + '</small></span>'
            + '<div class="gv-barra" role="img" aria-label="' + esc(nome + ': ' + q) + '"><span data-style-w="' + (q / maxP * 100) + '%"></span></div>'
            + '<span class="cr-n">' + q + '</span></div>').join('');
        const totalBrics = p.filter(x => brics(x.pais)).length;
        const sub = tr('%{n} países de origem', { n: fmtInt(Object.keys(contReg).length ? new Set(todos.map(x => x.pais).filter(Boolean)).size : 0) })
            + (totalBrics ? ' · ' + tr('%{n} de países BRICS', { n: fmtInt(totalBrics) }) : '');
        mostrar('cs-origem', cabecalho('cs-or-tit', tr('Origem geográfica dos estrangeiros'), esc(sub), botao(tr('Ver pessoas'), 'aba:1'))
            + pills
            + '<div class="cs-origem"><div class="cr-linhas">' + (barras || '<p class="gv-vazio">' + esc(tr('Nenhum estrangeiro nesta região.')) + '</p>') + '</div>'
            + (paises.length > TOP ? '<p class="cr-nota-rodape">' + esc(paises.length - TOP === 1 ? tr('E mais 1 país.') : tr('E mais %{n} países.', { n: fmtInt(paises.length - TOP) })) + '</p>' : '')
            + '</div>');
    }


    // Card 4 — Prontidão e ações de acolhimento: heatmap IES × 5 eixos + barra lateral de atendidos.
    // Estados da célula: Ação ativa · Apenas estrutura (Dimensão 1) · Ausente.
    const ESTRUTURA_DO_EIXO = { ALJ: null, AUX: 0, PSI: null, PLE: null, VAM: 3 };

    function renderAcolhimento(r) {
        const est = r.estrutura;
        const atendidos = r.acolhimentos.reduce((n, a) => n + a.atendidos, 0);
        const pAtend = atendidos === 1 ? tr('1 estrangeiro atendido') : tr('%{n} estrangeiros atendidos', { n: fmtInt(atendidos) });
        const sub = estado.filtros.ano ? pAtend + ' · ' + estado.filtros.ano : pAtend;

        const linhas = r.iesLista.map(s => {
            const k = chave(s);
            const acoes = r.acolhimentos.filter(a => chave(a.ies) === k);
            const e = est[k] || null;
            const celulas = EIXOS.map(eixo => {
                const ativa = acoes.some(a => a.eixo === eixo.id);
                const idxEstr = ESTRUTURA_DO_EIXO[eixo.id];
                // Estrutura geral de apoio ao estrangeiro (Dimensão 1) vale como prontidão mínima no eixo.
                const estrutura = !!(e && (e[0] || (idxEstr != null && e[idxEstr])));
                const estado_ = ativa ? 'ativa' : (estrutura ? 'estrutura' : 'ausente');
                const detalhe = e ? ESTRUTURA.filter((x, i) => e[i]).map(x => x.rotulo).join(', ') : '';
                return { estado: estado_, detalhe, acoes: acoes.filter(a => a.eixo === eixo.id).length };
            });
            return { s, celulas, atend: acoes.reduce((n, a) => n + a.atendidos, 0) };
        }).sort((a, b) => b.atend - a.atend || a.s.localeCompare(b.s, 'pt-BR'));

        const maxAt = Math.max(1, ...linhas.map(l => l.atend));
        const rotuloEstado = { ativa: tr('Ação ativa'), estrutura: tr('Apenas estrutura (Dimensão 1)'), ausente: tr('Ausente') };
        const legenda = '<div class="gv-legenda" aria-hidden="true">'
            + ['ativa', 'estrutura', 'ausente'].map(k => '<span><span class="cs-hm cs-hm--' + k + '"></span>' + esc(rotuloEstado[k]) + '</span>').join('')
            + '</div>';
        const cab = '<thead><tr><th scope="col" class="l">' + esc(tr('IES')) + '</th>'
            + EIXOS.map(e => '<th scope="col" title="' + esc(e.desc) + '">' + esc(e.rotulo) + '<br><span class="cs-sigla">' + e.id + '</span></th>').join('')
            + '<th scope="col" class="n">' + esc(tr('Estrangeiros atendidos')) + '</th></tr></thead>';
        const corpo = '<tbody>' + linhas.map(l => '<tr><th scope="row">' + esc(l.s) + '</th>'
            + l.celulas.map((c, i) => '<td class="c"><span class="cs-hm cs-hm--' + c.estado + '" role="img" tabindex="0" title="'
                + esc(EIXOS[i].rotulo + ': ' + rotuloEstado[c.estado] + (c.acoes ? ' (' + c.acoes + ')' : '') + (c.detalhe && c.estado !== 'ausente' ? ' — ' + c.detalhe : ''))
                + '" aria-label="' + esc(EIXOS[i].rotulo + ': ' + rotuloEstado[c.estado]) + '"></span></td>').join('')
            + '<td class="n"><div class="cs-lateral"><span class="cs-lateral-barra" data-style-w="' + (l.atend / maxAt * 100) + '%"></span><b>' + (l.atend ? fmtInt(l.atend) : '—') + '</b></div></td>'
            + '</tr>').join('') + '</tbody>';

        mostrar('cs-acolhimento', '<header class="gv-head"><div><h3 class="gv-tit" id="cs-ac-tit">' + esc(tr('Prontidão e ações de acolhimento')) + '</h3>'
            + '<p class="gv-sub">' + esc(sub) + '</p></div>' + legenda + '</header>'
            + '<div class="gv-tabela-scroll"><table class="gv-infra cs-acolh">' + cab + corpo + '</table></div>'
            + '<p class="cr-nota-rodape">' + esc(tr('Passe o mouse (ou foque) em uma célula para ver a estrutura da IES; a tabela completa está na aba Acolhimento.')) + '</p>');
    }

    function aoClicarRegiao(ev) {
        const b = ev.target.closest('[data-cs-regiao]');
        if (!b) return;
        estado.regiaoOrigem = b.getAttribute('data-cs-regiao') || '';
        atualizarTudo();
    }

    function renderAbas(r) {
        const nav = document.getElementById('casa-tabs-nav');
        const fAno = estado.filtros.ano ? Number(estado.filtros.ano) : null;
        const docs = [
            r.eventosTodos.filter(e => !fAno || e.ano === fAno).map(e => e._o),
            r.presencasTodas.map(p => p._o),
            r.acolhimentos.map(a => a._o),
        ];
        if (nav) {
            nav.innerHTML = ROTULO_ABA.map((rot, i) => {
                const ativo = i === estado.abaAtiva;
                return '<button type="button" class="ioc-tab-btn' + (ativo ? ' active' : '') + '" role="tab" data-tab="' + i + '" id="casa-tab-btn-' + i + '"'
                    + ' aria-selected="' + ativo + '" tabindex="' + (ativo ? 0 : -1) + '" aria-controls="bloco-' + i + '">'
                    + esc(rot) + ' <span class="ioc-tab-count">' + docs[i].length + '</span></button>';
            }).join('');
        }
        if (typeof estado.atualizarBlocos === 'function') {
            estado.atualizarBlocos([
                { docs: docs[0], totalOriginal: estado.eventos.length },
                { docs: docs[1], totalOriginal: estado.presencas.length },
                { docs: docs[2], totalOriginal: estado.acolhimentos.length },
            ]);
        }
    }

    function ativarAba(idx, focar) {
        estado.abaAtiva = Number(idx) || 0;
        window.CGT.ativarAba({
            nav: '#casa-tabs-nav',
            paineis: '#dm-blocos > .dm-bloco',
            indice: estado.abaAtiva,
            classeAtiva: 'ioc-bloco-ativo',
            tabPrefix: 'casa-tab-btn-',
            focar,
        });
    }

    function abrirAba(idx) {
        ativarAba(idx);
        const sec = document.getElementById('casa-secao-tabelas');
        if (sec && !sec.hidden) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function cadastrar(idx) {
        abrirAba(idx);
        if (typeof window.CGT_CASA_CADASTRAR === 'function') window.CGT_CASA_CADASTRAR(Number(idx));
    }


    function popularFiltros(r) {
        const f = estado.filtros;
        const selIes = document.getElementById('casa-filtro-ies');
        if (selIes) {
            selIes.innerHTML = '<option value="">' + esc(tr('Todas as IES (%{n})', { n: r.todasIES.length })) + '</option>'
                + r.todasIES.map(s => '<option value="' + esc(s) + '">' + esc(s) + '</option>').join('');
            selIes.value = f.ies;
        }
        const selAno = document.getElementById('casa-filtro-ano');
        if (selAno) {
            const anos = new Set(r.anosEv);
            estado.acolhimentos.forEach(a => { const d = dd(a); const x = num(d.ano) || anoDe(d.data_inicio); if (x) anos.add(x); });
            estado.presencas.forEach(p => { const x = anoDe(dd(p).data_inicio); if (x) anos.add(x); });
            selAno.innerHTML = '<option value="">' + esc(tr('Ano mais recente / presentes hoje')) + '</option>'
                + Array.from(anos).sort((a, b) => b - a).map(a => '<option value="' + a + '">' + a + '</option>').join('');
            selAno.value = f.ano;
        }
    }

    function contarFiltros() { return Object.values(estado.filtros).filter(Boolean).length; }

    function atualizarBotaoFiltros() {
        window.CGT_FILTROS_GLOBAIS?.atualizarBotaoToggle('casa-filtros-toggle', {
            barra: 'casa-filtros-bar',
            aberto: estado.filtroAberto,
            ativos: contarFiltros(),
        });
    }

    function injetarBotaoFiltros() {
        window.CGT_FILTROS_GLOBAIS?.criarBotaoToggle({
            id: 'casa-filtros-toggle',
            controls: 'casa-filtros-bar',
            title: false,
            onClick: () => { estado.filtroAberto = !estado.filtroAberto; atualizarBotaoFiltros(); },
        });
    }

    function renderChips() {
        const host = document.getElementById('casa-chips-ativos');
        const limpar = document.getElementById('casa-btn-limpar');
        const f = estado.filtros;
        const chips = [];
        if (f.ies) chips.push(['ies', tr('IES: %{valor}', { valor: f.ies })]);
        if (f.ano) chips.push(['ano', tr('Ano: %{valor}', { valor: f.ano })]);
        if (host) {
            host.innerHTML = chips.map(([t, rot]) => '<span class="cv-chip">' + esc(rot)
                + '<button type="button" class="cv-chip-x" data-cs-acao="limpar:' + t + '" aria-label="' + esc(tr('Remover filtro %{filtro}', { filtro: rot })) + '">&times;</button></span>').join('');
        }
        if (limpar) limpar.classList.toggle('is-hidden', !chips.length);
    }


    function aoClicar(ev) {
        const alvo = ev.target.closest('[data-cs-acao]');
        if (!alvo) return;
        const [tipo, arg] = alvo.getAttribute('data-cs-acao').split(':');
        if (tipo === 'cad') cadastrar(arg);
        else if (tipo === 'aba') abrirAba(arg);
        else if (tipo === 'limpar') { estado.filtros[arg] = ''; atualizarTudo(); }
    }

    function ligarEventos() {
        if (estado.inicializado) return;
        estado.inicializado = true;
        injetarBotaoFiltros();
        const main = document.getElementById('conteudo');
        if (main) {
            main.addEventListener('click', aoClicar);
            main.addEventListener('click', aoClicarRegiao);
        }
        [['casa-filtro-ies', 'ies'], ['casa-filtro-ano', 'ano']].forEach(([id, campo]) => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('change', () => { estado.filtros[campo] = el.value; atualizarTudo(); });
        });
        const limpar = document.getElementById('casa-btn-limpar');
        if (limpar) limpar.addEventListener('click', () => { estado.filtros = { ies: '', ano: '' }; atualizarTudo(); });
        const nav = document.getElementById('casa-tabs-nav');
        if (nav) {
            nav.addEventListener('click', (ev) => { const b = ev.target.closest('.ioc-tab-btn'); if (b) ativarAba(b.getAttribute('data-tab')); });
            nav.addEventListener('keydown', (ev) => {
                const n = ROTULO_ABA.length;
                let alvo = null;
                if (ev.key === 'ArrowRight') alvo = (estado.abaAtiva + 1) % n;
                else if (ev.key === 'ArrowLeft') alvo = (estado.abaAtiva - 1 + n) % n;
                else if (ev.key === 'Home') alvo = 0;
                else if (ev.key === 'End') alvo = n - 1;
                if (alvo != null) { ev.preventDefault(); ativarAba(alvo, true); }
            });
        }
    }

    function atualizarTudo() {
        const r = extrairRecorte();
        popularFiltros(r);
        renderChips();
        atualizarBotaoFiltros();
        const vazia = baseVazia();
        const secTab = document.getElementById('casa-secao-tabelas');
        if (vazia) {
            renderRoteiro();
            ['cs-eventos', 'cs-estrangeiros', 'cs-origem', 'cs-acolhimento'].forEach(id => mostrar(id, null));
            if (secTab) secTab.hidden = true;
        } else {
            mostrar('cs-roteiro', null);
            renderEventos(r);
            renderEstrangeiros(r);
            renderOrigem(r);
            renderAcolhimento(r);
            if (secTab) secTab.hidden = false;
        }
        renderAbas(r);
        ativarAba(estado.abaAtiva);
    }

    window.CGT_ATUALIZAR_CASA = function (dados, opcoes) {
        const d = dados || {};
        const _fgQs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
            ? window.CGT_FILTROS_GLOBAIS.queryString()
            : '';
        if (_fgQs && window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.obter === 'function') {
            const fg = window.CGT_FILTROS_GLOBAIS.obter();
            if (fg.ies && !estado.filtros.ies) estado.filtros.ies = fg.ies;
            if (fg.ano && !estado.filtros.ano) estado.filtros.ano = fg.ano;
        }
        const curr = Array.isArray(d.curriculo_internacional) ? d.curriculo_internacional : [];
        estado.eventos = curr.filter(x => dd(x).registro === 'evento');
        estado.acolhimentos = curr.filter(x => dd(x).registro === 'acolhimento');
        estado.presencas = Array.isArray(d.presencas_internacionais) ? d.presencas_internacionais : [];
        estado.governancaIES = Array.isArray(d.governanca_ies) ? d.governanca_ies : [];
        estado.diagnostico = Array.isArray(d.diagnostico) ? d.diagnostico : [];
        if (opcoes && typeof opcoes.atualizarBlocos === 'function') estado.atualizarBlocos = opcoes.atualizarBlocos;
        ligarEventos();
        atualizarTudo();
        if (!estado.regiaoPorPais) carregarRegioes().then(() => { if (estado.presencas.length) atualizarTudo(); });
    };
})();
