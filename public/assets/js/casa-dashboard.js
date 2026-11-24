/*
 * casa-dashboard.js — Painel da Dimensão 4 (Internacionalização em casa).
 *
 * Ordem da página: eventos no campus (com o seminário anual da Rede, Edital 7.3)
 * e estrangeiros na rede → acolhimento (estrutura de governanca_ies × ações por
 * eixo) → registros. Com a base vazia, um roteiro de primeiros passos substitui
 * os cards de síntese; a estrutura de acolhimento continua visível.
 *
 * Recebe os dados de controllers/dimensao.js via window.CGT_ATUALIZAR_CASA.
 * Usa as classes gv-* de governanca-dashboard.css, cr-* de curriculo-painel.css
 * e cs-* de casa-painel.css.
 */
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
        atualizarBlocos: null,
        filtros: { ies: '', ano: '' },
        filtroAberto: false,
        abaAtiva: 0,
        inicializado: false,
    };

    // ── Utilidades ──────────────────────────────────────────────────────────

    function esc(v) {
        return String(v == null ? '' : v)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function dd(item) { return (item && (item.dados || item)) || {}; }
    function chave(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
    function semAcento(v) {
        return String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
    }
    function num(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }
    function fmtInt(n) { return num(n).toLocaleString('pt-BR'); }
    function plural(n, um, varios) { return fmtInt(n) + ' ' + (n === 1 ? um : varios); }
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
            (j.paises || []).forEach(p => { estado.regiaoPorPais[semAcento(p.nome)] = p.regiao; });
        } catch (e) {
            console.warn('[casa] países sem região', e);
        }
    }

    // ── Recorte ─────────────────────────────────────────────────────────────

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

    // ── Roteiro da base vazia ───────────────────────────────────────────────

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

    // ── Eventos ─────────────────────────────────────────────────────────────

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
            return { s, n: da.length, intl: da.reduce((t, e) => t + e.internacional, 0) };
        }).sort((a, b) => b.n - a.n || b.intl - a.intl);
        const maxN = Math.max(1, ...linhas.map(l => l.n));
        const maxI = Math.max(1, ...linhas.map(l => l.intl));

        const pEv = r.eventos.length === 1
            ? tr('1 evento em %{ano}', { ano: r.anoRef })
            : tr('%{n} eventos em %{ano}', { n: fmtInt(r.eventos.length), ano: r.anoRef });
        const pPart = r.eventos.length
            ? tr('%{total} participantes, %{intl} estrangeiros%{pct}', { total: fmtInt(total), intl: fmtInt(intl), pct: total ? ' (' + Math.round(intl / total * 100) + '%)' : '' })
            : '';
        const sub = pPart ? pEv + ' · ' + pPart : pEv;
        const html = cabecalho('cs-ev-tit', tr('Eventos no campus'), esc(sub), botao(tr('Ver eventos'), 'aba:0'))
            + aviso
            + (r.eventos.length
                ? '<div class="cs-subhead"><h4 class="cr-lbl">' + esc(tr('Por IES')) + '</h4><div class="cr-legenda" aria-hidden="true"><span><i class="cr-sw"></i>' + esc(tr('Eventos')) + '</span><span><i class="cr-sw cr-sw--base"></i>' + esc(tr('Público estrangeiro')) + '</span></div></div>'
                + '<div class="cr-linhas">' + linhas.map(l => '<div class="cr-linha cs-linha-ev"><span class="cr-ies">' + esc(l.s) + '</span>'
                    + '<div class="cr-dupla" role="img" aria-label="' + esc(tr('%{ies}: %{n} eventos, %{intl} estrangeiros no público', { ies: l.s, n: l.n, intl: l.intl })) + '">'
                    + '<div class="gv-barra cr-fina"><span data-style-w="' + (l.n / maxN * 100) + '%"></span></div>'
                    + '<div class="gv-barra cr-fina"><span class="cr-base" data-style-w="' + (l.intl / maxI * 100) + '%"></span></div></div>'
                    + '<span class="cr-n"><strong>' + l.n + '</strong> <span class="cr-mudo">· ' + esc(tr('%{n} estr.', { n: fmtInt(l.intl) })) + '</span></span></div>').join('') + '</div>'
                : '<p class="gv-vazio">' + esc(tr('Nenhum evento registrado em %{ano}.', { ano: r.anoRef })) + '</p>');
        mostrar('cs-eventos', html);
    }

    // ── Estrangeiros ────────────────────────────────────────────────────────

    function renderEstrangeiros(r) {
        const p = r.presentes;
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
            mostrar('cs-estrangeiros', cabecalho('cs-es-tit', tr('Estrangeiros na rede'), esc(sub), botao(tr('Ver pessoas'), 'aba:1'))
                + '<p class="gv-vazio">' + esc(tr('Nenhum estrangeiro presente %{quando}. Mobilidade formal é contada na Dimensão 5.', { quando })) + '</p>');
            return;
        }

        const linhas = r.iesLista.map(s => {
            const k = chave(s);
            const da = p.filter(x => chave(x.ies) === k);
            const cats = CATEGORIAS.map(([id]) => da.filter(x => x.categoria === id).length);
            return { s, cats, total: da.length };
        }).sort((a, b) => b.total - a.total);
        const tabela = '<div class="gv-tabela-scroll"><table class="cr-tabela cs-tabela-es"><thead><tr><th scope="col" class="l">' + esc(tr('IES')) + '</th>'
            + CATEGORIAS.map(([, rot]) => '<th scope="col">' + esc(rot) + '</th>').join('') + '<th scope="col">' + esc(tr('Total')) + '</th></tr></thead><tbody>'
            + linhas.map(l => '<tr><th scope="row" class="l">' + esc(l.s) + '</th>'
                + l.cats.map(n => '<td class="' + (n ? '' : 'cs-zero') + '">' + n + '</td>').join('')
                + '<td><strong>' + l.total + '</strong></td></tr>').join('')
            + '</tbody></table></div>';

        const maxP = Math.max(1, ...paises.map(x => x[1]));
        const reg = {};
        p.forEach(x => {
            const rg = (estado.regiaoPorPais || {})[semAcento(x.pais)];
            const nome = REGIAO[rg] || tr('Outros');
            reg[nome] = (reg[nome] || 0) + 1;
        });
        const resumoReg = Object.entries(reg).sort((a, b) => b[1] - a[1]).map(([n, q]) => n + ' ' + q).join(' · ');

        const origem = '<div class="cs-origem"><h4 class="cr-lbl">' + esc(tr('Países de origem')) + '</h4><div class="cr-linhas">'
            + paises.slice(0, 6).map(([nome, q]) => '<div class="cr-linha cr-linha--larga"><span>' + esc(nome) + '</span>'
                + '<div class="gv-barra" role="img" aria-label="' + esc(nome + ': ' + q) + '"><span data-style-w="' + (q / maxP * 100) + '%"></span></div>'
                + '<span class="cr-n">' + q + '</span></div>').join('')
            + '</div>'
            + (paises.length > 6 ? '<p class="cr-nota-rodape">' + esc(paises.length - 6 === 1 ? tr('E mais 1 país.') : tr('E mais %{n} países.', { n: fmtInt(paises.length - 6) })) + '</p>' : '')
            + (resumoReg ? '<p class="cr-nota-rodape">' + esc(resumoReg) + '</p>' : '')
            + '</div>';

        mostrar('cs-estrangeiros', cabecalho('cs-es-tit', tr('Estrangeiros na rede'), esc(sub), botao(tr('Ver pessoas'), 'aba:1')) + tabela + origem);
    }

    // ── Acolhimento ─────────────────────────────────────────────────────────

    function renderAcolhimento(r, vazia) {
        const est = r.estrutura;
        const atendidos = r.acolhimentos.reduce((n, a) => n + a.atendidos, 0);
        const comApoio = r.iesLista.filter(s => est[chave(s)] && est[chave(s)][0]).length;
        const pAtend = atendidos === 1 ? tr('1 estrangeiro atendido') : tr('%{n} estrangeiros atendidos', { n: fmtInt(atendidos) });
        const sub = vazia
            ? tr('%{comApoio} de %{total} IES com centro de apoio a estrangeiros · nenhuma ação de acolhimento registrada', { comApoio, total: r.iesLista.length })
            : (estado.filtros.ano
                ? tr('Estrutura de cada IES e ações registradas por eixo · %{atend} em %{ano}', { atend: pAtend, ano: estado.filtros.ano })
                : tr('Estrutura de cada IES e ações registradas por eixo · %{atend}', { atend: pAtend }));

        const linhas = r.iesLista.map(s => {
            const k = chave(s);
            const acoes = r.acolhimentos.filter(a => chave(a.ies) === k);
            return {
                s,
                estr: est[k] || null,
                eixos: EIXOS.map(e => acoes.some(a => a.eixo === e.id)),
                atend: acoes.reduce((n, a) => n + a.atendidos, 0),
                temAcao: acoes.length > 0,
            };
        }).sort((a, b) => b.atend - a.atend || (b.estr ? b.estr.filter(Boolean).length : 0) - (a.estr ? a.estr.filter(Boolean).length : 0));

        const legenda = '<div class="gv-legenda" aria-hidden="true"><span><span class="gv-m gv-m--on"></span>' + esc(tr('Possui')) + '</span><span><span class="gv-m gv-m--off"></span>' + esc(tr('Não possui')) + '</span></div>';
        const cabecalhoTabela = '<thead><tr class="gv-grupo"><td></td><th scope="colgroup" colspan="' + ESTRUTURA.length + '">' + esc(tr('Estrutura da IES')) + '</th>'
            + (vazia ? '' : '<td></td><th scope="colgroup" colspan="' + EIXOS.length + '">' + esc(tr('Ações registradas por eixo')) + '</th><td></td>')
            + '</tr><tr><th scope="col" class="l">' + esc(tr('IES')) + '</th>'
            + ESTRUTURA.map(e => '<th scope="col">' + esc(e.rotulo) + '</th>').join('')
            + (vazia ? '' : '<td class="gv-sep"></td>' + EIXOS.map(e => '<th scope="col" title="' + esc(e.desc) + '">' + esc(e.rotulo) + '<br><span class="cs-sigla">' + e.id + '</span></th>').join('')
                + '<th scope="col" class="n">' + esc(tr('Atendidos')) + '</th>')
            + '</tr></thead>';
        const corpo = '<tbody>' + linhas.map(l => '<tr><th scope="row">' + esc(l.s) + '</th>'
            + (l.estr ? ESTRUTURA.map((e, i) => '<td class="c">' + marca(l.estr[i], e.rotulo) + '</td>').join('')
                : '<td class="c mudo" colspan="' + ESTRUTURA.length + '">' + esc(tr('Infraestrutura não cadastrada')) + '</td>')
            + (vazia ? '' : '<td class="gv-sep"></td>' + EIXOS.map((e, i) => '<td class="c">' + marca(l.eixos[i], e.rotulo) + '</td>').join('')
                + '<td class="n' + (l.temAcao ? '' : ' mudo') + '">' + (l.temAcao ? fmtInt(l.atend) : '—') + '</td>')
            + '</tr>').join('') + '</tbody>';

        const html = '<header class="gv-head"><div><h3 class="gv-tit" id="cs-ac-tit">' + esc(vazia ? tr('Estrutura de acolhimento das IES') : tr('Acolhimento')) + '</h3>'
            + '<p class="gv-sub">' + esc(sub) + '</p></div>' + legenda + '</header>'
            + '<div class="gv-tabela-scroll"><table class="gv-infra cs-acolh' + (vazia ? ' cs-acolh--estrutura' : '') + '">' + cabecalhoTabela + corpo + '</table></div>'
            + '<p class="cr-nota-rodape">' + esc(tr('A estrutura vem do cadastro de infraestrutura de cada IES (Governança).')) + ' '
            + esc(vazia ? tr('As ações por eixo aparecem aqui quando forem registradas.') : tr('As ações vêm dos registros de acolhimento.')) + '</p>';
        mostrar('cs-acolhimento', html);
    }

    // ── Registros (abas) ────────────────────────────────────────────────────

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
        document.querySelectorAll('#casa-tabs-nav .ioc-tab-btn').forEach(btn => {
            const ativo = Number(btn.getAttribute('data-tab')) === estado.abaAtiva;
            btn.classList.toggle('active', ativo);
            btn.setAttribute('aria-selected', ativo ? 'true' : 'false');
            btn.tabIndex = ativo ? 0 : -1;
            if (ativo && focar) btn.focus();
        });
        document.querySelectorAll('#dm-blocos > .dm-bloco').forEach((sec, i) => {
            sec.classList.toggle('ioc-bloco-ativo', i === estado.abaAtiva);
            sec.setAttribute('role', 'tabpanel');
            sec.setAttribute('aria-labelledby', 'casa-tab-btn-' + i);
        });
    }

    function abrirAba(idx) {
        ativarAba(idx);
        const sec = document.getElementById('casa-secao-tabelas');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function cadastrar(idx) {
        abrirAba(idx);
        if (typeof window.CGT_CASA_CADASTRAR === 'function') window.CGT_CASA_CADASTRAR(Number(idx));
    }

    // ── Filtros ─────────────────────────────────────────────────────────────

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
        const btn = document.getElementById('casa-filtros-toggle');
        const painel = document.getElementById('casa-filtros-bar');
        const n = contarFiltros();
        if (btn) {
            const badge = btn.querySelector('.cg-filtros-badge');
            if (badge) {
                if (n) { badge.textContent = n; badge.removeAttribute('hidden'); badge.setAttribute('aria-label', n === 1 ? tr('1 filtro ativo') : tr('%{n} filtros ativos', { n })); }
                else { badge.textContent = ''; badge.setAttribute('hidden', ''); }
            }
            btn.classList.toggle('cg-toggle-ativo', n > 0);
            btn.setAttribute('aria-expanded', estado.filtroAberto ? 'true' : 'false');
        }
        if (painel) {
            painel.classList.toggle('cg-filtros-aberta', estado.filtroAberto);
            painel.setAttribute('aria-hidden', estado.filtroAberto ? 'false' : 'true');
        }
    }

    function injetarBotaoFiltros() {
        if (document.getElementById('casa-filtros-toggle')) return;
        const acoes = document.querySelector('.cgt-topbar-acoes');
        if (!acoes) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'casa-filtros-toggle';
        btn.className = 'cg-filtros-toggle-btn';
        btn.setAttribute('aria-controls', 'casa-filtros-bar');
        btn.setAttribute('aria-expanded', 'false');
        btn.innerHTML = '<svg class="cg-filtros-toggle-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true">'
            + '<path d="M2 4h12"/><path d="M5 8h6"/><path d="M7 12h2"/></svg>'
            + '<span>' + esc(tr('Filtros')) + '</span><span class="cg-filtros-badge" hidden role="status" aria-atomic="true"></span>';
        btn.addEventListener('click', () => { estado.filtroAberto = !estado.filtroAberto; atualizarBotaoFiltros(); });
        acoes.prepend(btn);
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

    // ── Eventos e orquestração ──────────────────────────────────────────────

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
        if (main) main.addEventListener('click', aoClicar);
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
        if (vazia) {
            renderRoteiro();
            ['cs-eventos', 'cs-estrangeiros'].forEach(id => mostrar(id, null));
        } else {
            mostrar('cs-roteiro', null);
            renderEventos(r);
            renderEstrangeiros(r);
        }
        renderAcolhimento(r, vazia);
        renderAbas(r);
        ativarAba(estado.abaAtiva);
    }

    window.CGT_ATUALIZAR_CASA = function (dados, opcoes) {
        const d = dados || {};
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
