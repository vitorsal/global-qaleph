(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

    const ROTULO_ABA = [tr('Páginas dos PPGs'), tr('Disciplinas'), tr('Cursos e iniciativas')];
    const TIPO_INICIATIVA = {
        PLE_PLA_ESTRANGEIROS: { rotulo: tr('Português (PLE / PLA)'), desc: tr('Acolhimento linguístico de estudantes e pesquisadores estrangeiros') },
        LINGUA_ESTRANGEIRA: { rotulo: tr('Língua estrangeira'), desc: tr('Cursos de idiomas e preparatórios de proficiência') },
        REFORMA_MATRIZ_CURRICULAR: { rotulo: tr('Matriz curricular'), desc: tr('Reforma de matrizes curriculares e ementas bilíngues') },
        COIL_MODULO_INTERNACIONAL: { rotulo: tr('Módulo internacional / COIL'), desc: tr('Aprendizagem colaborativa internacional online e módulos compartilhados') },
        INTERCULTURALIDADE: { rotulo: tr('Interculturalidade'), desc: tr('Capacitação intercultural para a comunidade acadêmica') },
        GESTAO_RI: { rotulo: tr('Gestão de RI'), desc: tr('Capacitação em gestão de relações internacionais') },
    };
    const ALIAS_TIPO_INICIATIVA = {
        capacitacao_linguistica: 'LINGUA_ESTRANGEIRA',
        diversificacao_curricular: 'REFORMA_MATRIZ_CURRICULAR',
    };
    function normalizarTipoIniciativa(raw) {
        const s = String(raw || '').trim();
        if (!s) return '';
        const up = s.toUpperCase();
        if (TIPO_INICIATIVA[up]) return up;
        return ALIAS_TIPO_INICIATIVA[s.toLowerCase()] || '';
    }
    const PPGS_LISTA_INICIAL = 6;

    const estado = {
        paginas: [],
        disciplinas: [],
        cursos: [],
        ppgsRede: [],
        diagnostico: [],
        atualizarBlocos: null,
        filtros: { ies: '', idioma: '', ano: '' },
        filtroAberto: false,
        abaAtiva: 0,
        listaPpgsAberta: false,
        inicializado: false,
        recorte: null,
    };


    const esc = (v) => window.CGT.esc(v);
    function dd(item) { return (item && (item.dados || item)) || {}; }
    function chave(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
    function semAcento(v) {
        return String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
    }
    function num(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }
    function fmtDec(n) { return (Math.round(n * 10) / 10).toLocaleString('pt-BR', { maximumFractionDigits: 1 }); }
    function fmtInt(n) { return num(n).toLocaleString('pt-BR'); }
    function anoDe(v) { const m = String(v || '').match(/^(\d{4})/); return m ? Number(m[1]) : null; }

    function normalizarIdioma(raw) {
        const s = semAcento(raw);
        if (!s) return '';
        if (s.includes('ingl') || s === 'en') return 'Inglês';
        if (s.includes('espan') || s === 'es') return 'Espanhol';
        if (s.includes('franc') || s === 'fr') return 'Francês';
        if (s.includes('portugu') || s.includes('ple')) return 'Português (PLE)';
        if (s.includes('alem')) return 'Alemão';
        if (s.includes('ital')) return 'Italiano';
        if (s.includes('libras')) return 'Libras';
        return 'Outro';
    }
    function idiomasDe(doc) {
        const bruto = Array.isArray(doc.idiomas) ? doc.idiomas
            : (typeof doc.idiomas === 'string' ? doc.idiomas.split(/[,;/]+/) : []);
        if (doc.idioma) bruto.push(doc.idioma);
        return Array.from(new Set(bruto.map(normalizarIdioma).filter(Boolean)));
    }

    function pill(texto, nivel) {
        return '<span class="gv-pill"><span class="gv-dot gv-dot--' + (nivel || 'neutro') + '" aria-hidden="true"></span>' + esc(texto) + '</span>';
    }
    function botao(texto, acao, primario) {
        return '<button type="button" class="gv-btn' + (primario ? ' gv-btn--primario' : '') + '" data-cr-acao="' + esc(acao) + '">' + esc(texto) + '</button>';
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


    function iesDaRede() {
        const lista = [];
        const vistos = new Set();
        const add = (s) => { const t = String(s || '').trim(); const k = chave(t); if (t && !vistos.has(k)) { vistos.add(k); lista.push(t); } };
        estado.diagnostico.forEach(item => { const d = dd(item); add(d.sigla || d.ies || item.id); });
        estado.ppgsRede.forEach(p => add(p.ies));
        return lista;
    }

    function statusPagina(pg) {
        if (!pg) return 'sem';
        const sit = semAcento(pg.situacao_pagina);
        const temLink = !!String(pg.link || pg.url_pagina || '').trim();
        if (sit === 'inativa') return 'sem';
        if (temLink && (sit === 'ativa' || sit.startsWith('publicada') || (!sit && (pg.traducao_verificada_em || pg.data_verificacao)))) return 'verificada';
        if (temLink || sit) return 'andamento';
        return 'sem';
    }

    function paginaCadastrada(item) {
        const d = dd(item);
        if (!d) return false;
        const sit = semAcento(d.situacao_pagina);
        const temLink = Boolean(String(d.link || d.url_pagina || '').trim());
        const temIdioma = idiomasDe(d).length > 0;
        const temSituacao = Boolean(sit && sit !== 'nao_possui' && sit !== 'sem_versao_estrangeira' && sit !== 'pendente');
        return d.traduzido === true || temLink || temIdioma || temSituacao;
    }

    function extrairRecorte() {
        const f = estado.filtros;
        const fIES = chave(f.ies);
        const fAno = f.ano ? Number(f.ano) : null;
        const passaIES = (s) => !fIES || chave(s) === fIES;

        const todasIES = iesDaRede();

        // PPGs da rede (tema_ppg pode repetir o PPG em mais de um tema).
        const ppgs = [];
        const vistos = new Set();
        estado.ppgsRede.forEach(p => {
            const k = p.codigo_ppg || chave(p.ies) + '|' + semAcento(p.nome_ppg);
            if (!vistos.has(k)) { vistos.add(k); ppgs.push(p); }
        });

        // Liga cada PPG à página cadastrada: pelo código Sucupira; senão, por IES + nome.
        const porCodigo = {};
        const porNome = {};
        estado.paginas.forEach(item => {
            const d = dd(item);
            if (d.codigo_sucupira) porCodigo[String(d.codigo_sucupira).trim()] = d;
            porNome[chave(d.ies) + '|' + semAcento(d.ppg)] = d;
        });
        const ppgsComStatus = ppgs.map(p => {
            const pg = porCodigo[p.codigo_ppg] || porNome[chave(p.ies) + '|' + semAcento(p.nome_ppg)];
            return { nome: p.nome_ppg || '', ies: p.ies || '', nota: String(p.nota || ''), status: statusPagina(pg), idiomas: pg ? idiomasDe(pg) : [] };
        }).filter(p => passaIES(p.ies) && (!f.idioma || p.status === 'sem' || p.idiomas.includes(f.idioma)));

        // Páginas cadastradas que não correspondem a PPG da lista (rede sem tema_ppg, nome divergente).
        const semVinculo = ppgs.length ? [] : estado.paginas.map(dd).filter(d => passaIES(d.ies)).map(d => ({
            nome: d.ppg || '', ies: d.ies || '', nota: String(d.nota || ''), status: statusPagina(d), idiomas: idiomasDe(d),
        }));
        const universo = ppgs.length ? ppgsComStatus : semVinculo;

        const disciplinasTodas = estado.disciplinas.map(item => {
            const d = dd(item);
            return {
                ies: d.ies || d.instituicao_id || '', idioma: normalizarIdioma(d.idioma),
                ano: num(d.ano_letivo) || null, matriculados: num(d.matriculados != null ? d.matriculados : d.discentes_matriculados),
                _o: item,
            };
        }).filter(d => passaIES(d.ies) && (!f.idioma || d.idioma === f.idioma));
        const anosDisc = Array.from(new Set(disciplinasTodas.map(d => d.ano).filter(Boolean))).sort((a, b) => b - a);
        const anoRef = fAno || anosDisc[0] || new Date().getFullYear();
        const disciplinas = disciplinasTodas.filter(d => d.ano === anoRef);

        const cursos = estado.cursos.map(item => {
            const d = dd(item);
            return {
                ies: d.ies || d.instituicao_id || '', tipo: normalizarTipoIniciativa(d.tipo),
                ano: num(d.ano) || anoDe(d.data_inicio),
                docentes: num(d.docentes != null ? d.docentes : d.docentes_envolvidos),
                discentes: num(d.discentes != null ? d.discentes : d.discentes_matriculados),
                tecnicos: num(d.tecnicos != null ? d.tecnicos : d.tecnicos_envolvidos),
                _o: item,
            };
        }).filter(c => passaIES(c.ies) && (!fAno || c.ano === fAno));

        const baseline = {};
        estado.diagnostico.forEach(item => {
            const d = dd(item);
            const cle = d.curriculo_lingua_estrangeira || {};
            if (typeof cle.media_disciplinas_4anos === 'number') baseline[chave(d.sigla || d.ies || item.id)] = cle.media_disciplinas_4anos;
        });

        return {
            todasIES, iesLista: todasIES.filter(passaIES), universo, temListaPpgs: ppgs.length > 0,
            disciplinasTodas, disciplinas, anoRef, anosDisc, cursos, baseline,
            paginasDocs: estado.paginas.filter(item => passaIES(dd(item).ies)),
        };
    }

    function baseVazia() {
        return !estado.paginas.length && !estado.disciplinas.length && !estado.cursos.length;
    }


    function renderRoteiro(r) {
        const nPpgs = r.universo.length;
        const etapas = [
            [tr('Páginas dos PPGs em língua estrangeira'),
                nPpgs ? tr('Para cada um dos %{n} PPGs da rede, informe o link da página em outro idioma.', { n: nPpgs }) : tr('Informe o link da página em outro idioma de cada PPG da rede.'),
                tr('Cadastrar páginas'), 0],
            [tr('Disciplinas em língua estrangeira'), tr('Disciplinas da pós ofertadas em outro idioma, com PPG, semestre e número de matriculados.'), tr('Cadastrar disciplina'), 1],
            [tr('Capacitação linguística e diversificação curricular'), tr('Cursos de idiomas, PLE, COIL e outras iniciativas, com docentes, discentes e técnicos envolvidos.'), tr('Cadastrar iniciativa'), 2],
        ];
        mostrar('cr-roteiro', '<div class="gv-onb">'
            + '<h3 class="gv-onb-tit" id="cr-rot-tit">' + esc(tr('Ainda não há registros de internacionalização do currículo')) + '</h3>'
            + '<p class="gv-onb-txt">' + esc(tr('O Anexo III avalia três coisas nesta dimensão.'))
            + (nPpgs ? ' ' + esc(tr('A lista dos %{n} PPGs da rede já está no sistema, então o primeiro passo é rápido.', { n: nPpgs })) : '') + '</p>'
            + '<ol class="gv-etapas">' + etapas.map((e, i) => '<li class="gv-etapa">'
                + '<span class="gv-etapa-num" aria-hidden="true">' + (i + 1) + '</span>'
                + '<div class="gv-etapa-txt"><strong>' + esc(e[0]) + '</strong><span>' + esc(e[1]) + '</span></div>'
                + botao(e[2], 'cad:' + e[3], i === 0) + '</li>').join('')
            + '</ol></div>');
    }


    function linhaPpg(p) {
        const n = Number(p.nota);
        const ehPrio = Number.isFinite(n) && n >= 5;
        return '<li' + (ehPrio ? ' class="cr-ppg-prioridade"' : '') + '>'
            + '<span class="cr-nota' + (ehPrio ? ' cr-nota--alta' : '') + '" aria-label="' + esc(tr('Nota %{nota}', { nota: p.nota || tr('não informada') })) + '">' + esc(p.nota || '–') + '</span>'
            + '<span class="cr-ppg-nome">' + esc(p.nome) + '</span>'
            + (ehPrio ? '<span class="cr-tag-prio">' + esc(tr('Nota 5–7')) + '</span>' : '')
            + '<span class="cr-ppg-ies">' + esc(p.ies) + '</span></li>';
    }

    function renderPaginas(r) {
        const u = r.universo;
        if (!u.length) {
            mostrar('cr-paginas', null);
            return;
        }
        const ver = u.filter(p => p.status === 'verificada').length;
        const and = u.filter(p => p.status === 'andamento').length;
        const sem = u.length - ver - and;
        const pct = (n) => (n / u.length * 100).toFixed(1) + '%';

        const porIES = r.iesLista.map(s => {
            const k = chave(s);
            const da = u.filter(p => chave(p.ies) === k);
            const v = da.filter(p => p.status === 'verificada').length;
            const a = da.filter(p => p.status === 'andamento').length;
            const sm = da.length - v - a;
            return { s, v, a, sm, t: da.length };
        }).filter(x => x.t > 0).sort((a, b) => (b.v / b.t) - (a.v / a.t) || b.t - a.t);

        const notaN = (p) => { const n = Number(p.nota); return Number.isFinite(n) ? n : 0; };
        const semPagina = u.filter(p => p.status === 'sem').sort((a, b) => notaN(b) - notaN(a) || a.nome.localeCompare(b.nome, 'pt-BR'));
        const visiveis = estado.listaPpgsAberta ? semPagina : semPagina.slice(0, PPGS_LISTA_INICIAL);

        const titulo = r.temListaPpgs ? tr('Cobertura de páginas dos PPGs') : tr('Cobertura de páginas dos PPGs (cadastradas)');
        const sub = esc(tr('%{ver} de %{total} PPGs com página verificada · %{pct}%', { ver, total: u.length, pct: Math.round(ver / u.length * 100) }));
        const html = cabecalho('cr-pag-tit', titulo, sub, botao(tr('Cadastrar página'), 'cad:0'))
            + '<div class="cr-stack" role="img" aria-label="' + esc(tr('%{ver} verificadas, %{and} em andamento, %{sem} sem página', { ver, and, sem })) + '">'
            + '<span class="v" data-style-w="' + pct(ver) + '"></span><span class="p" data-style-w="' + pct(and) + '"></span><span class="s" data-style-w="' + pct(sem) + '"></span></div>'
            + '<div class="gv-pills">'
            + pill(ver === 1 ? tr('1 verificada') : tr('%{n} verificadas', { n: fmtInt(ver) }), 'ok')
            + pill(tr('%{n} em andamento', { n: and }), 'aviso')
            + pill(tr('%{n} sem página', { n: sem }), 'neutro') + '</div>'
            + '<div class="cr-cols">'
            + '<div><h4 class="cr-lbl">' + esc(tr('Por IES (3 estados)')) + '</h4><div class="cr-linhas">'
            + porIES.map(x => {
                const pV = (x.v / x.t * 100).toFixed(1) + '%';
                const pA = (x.a / x.t * 100).toFixed(1) + '%';
                const pS = (x.sm / x.t * 100).toFixed(1) + '%';
                const aria = tr('%{ies}: %{v} verificadas, %{a} em andamento, %{s} sem página (total %{t})', { ies: x.s, v: x.v, a: x.a, s: x.sm, t: x.t });
                return '<div class="cr-linha"><span class="cr-ies">' + esc(x.s) + '</span>'
                    + '<div class="cr-stack cr-stack--linha" role="img" aria-label="' + esc(aria) + '" title="' + esc(aria) + '">'
                    + '<span class="v" data-style-w="' + pV + '"></span><span class="p" data-style-w="' + pA + '"></span><span class="s" data-style-w="' + pS + '"></span></div>'
                    + '<span class="cr-n">' + x.v + '/' + x.t + '</span></div>';
            }).join('')
            + '</div></div>'
            + '<div><h4 class="cr-lbl">' + esc(tr('Sem página, por nota CAPES')) + '</h4>'
            + (semPagina.length
                ? '<ul class="cr-ppg-lista">' + visiveis.map(linhaPpg).join('') + '</ul>'
                + (semPagina.length > PPGS_LISTA_INICIAL ? '<div class="gv-mais">' + botao(estado.listaPpgsAberta ? tr('Mostrar menos') : tr('Ver todos (%{n})', { n: semPagina.length }), 'lista-ppgs') + '</div>' : '')
                : '<p class="gv-vazio">' + esc(tr('Todos os PPGs têm página cadastrada.')) + '</p>')
            + '</div></div>';
        mostrar('cr-paginas', html);
    }


    function renderDisciplinas(r) {
        const linhas = r.iesLista.map(s => {
            const k = chave(s);
            const base = Object.prototype.hasOwnProperty.call(r.baseline, k) ? r.baseline[k] : null;
            const discsIes = r.disciplinas.filter(d => chave(d.ies) === k);
            const atual = discsIes.length;
            const matricIes = discsIes.reduce((acc, d) => acc + d.matriculados, 0);
            const delta = base != null ? (atual - base) : null;
            return { s, base, atual, matricIes, delta };
        }).sort((a, b) => {
            const da = a.delta != null ? a.delta : -Infinity;
            const db = b.delta != null ? b.delta : -Infinity;
            if (db !== da) return db - da;
            return b.atual - a.atual || (b.base || 0) - (a.base || 0);
        });
        const max = Math.max(1, ...linhas.map(l => Math.max(l.atual, l.base || 0)));
        const temBase = linhas.some(l => l.base != null);
        if (!estado.disciplinas.length && !temBase) {
            mostrar('cr-disciplinas', null);
            return;
        }
        const matric = r.disciplinas.reduce((n, d) => n + d.matriculados, 0);

        const legenda = '<div class="cr-legenda" aria-hidden="true">'
            + (temBase ? '<span><i class="cr-sw cr-sw--ponto cr-sw--ponto-base"></i>' + esc(tr('Linha de base')) + '</span>' : '')
            + '<span><i class="cr-sw cr-sw--ponto"></i>' + r.anoRef + '</span></div>';
        const pDisc = r.disciplinas.length === 1
            ? tr('1 disciplina em %{ano}', { ano: r.anoRef })
            : tr('%{n} disciplinas em %{ano}', { n: fmtInt(r.disciplinas.length), ano: r.anoRef });
        const pMat = matric === 1 ? tr('1 discente matriculado') : tr('%{n} discentes matriculados', { n: fmtInt(matric) });
        const html = cabecalho('cr-disc-tit', tr('Evolução de disciplinas vs. linha de base'),
            esc(pDisc + ' · ' + pMat), legenda)
            + '<div class="cr-linhas">' + linhas.map(l => {
                const posAtual = Math.min(96, Math.max(4, (l.atual / max * 92) + 4));
                const posBase = l.base != null ? Math.min(96, Math.max(4, (l.base / max * 92) + 4)) : null;
                const segLeft = posBase != null ? Math.min(posBase, posAtual) : 0;
                const segW = posBase != null ? Math.abs(posAtual - posBase) : 0;
                const clsVar = l.delta == null ? 'neu' : (l.delta > 0.05 ? 'pos' : (l.delta < -0.05 ? 'neg' : 'neu'));
                const setaTxt = l.delta == null
                    ? String(l.atual)
                    : (l.delta > 0.05 ? '↑ +' + fmtDec(l.delta) : (l.delta < -0.05 ? '↓ ' + fmtDec(l.delta) : '= 0'));
                const aria = l.base != null
                    ? tr('%{ies}: linha de base %{base}, %{atual} em %{ano} (variação %{delta}), %{m} matriculados', { ies: l.s, base: fmtDec(l.base), atual: l.atual, ano: r.anoRef, delta: setaTxt, m: l.matricIes })
                    : tr('%{ies}: %{atual} em %{ano}, %{m} matriculados', { ies: l.s, atual: l.atual, ano: r.anoRef, m: l.matricIes });
                return '<div class="cr-linha cr-linha--dupla"><span class="cr-ies">' + esc(l.s) + '</span>'
                    + '<div class="cr-dumb-wrap" role="img" aria-label="' + esc(aria) + '" title="' + esc(aria) + '">'
                    + '<div class="cr-dumb-trilho">'
                    + (posBase != null ? '<span class="cr-dumb-seg cr-dumb-seg--' + clsVar + '" data-style-left="' + segLeft.toFixed(1) + '%" data-style-w="' + segW.toFixed(1) + '%"></span>' : '')
                    + (posBase != null ? '<span class="cr-dumb-ponto cr-dumb-ponto--base" data-style-left="' + posBase.toFixed(1) + '%"></span>' : '')
                    + '<span class="cr-dumb-ponto cr-dumb-ponto--atual" data-style-left="' + posAtual.toFixed(1) + '%"></span>'
                    + '</div></div>'
                    + '<span class="cr-n"><span class="cr-delta--' + clsVar + '">' + esc(setaTxt) + '</span> <span class="cr-mudo">· ' + fmtInt(l.matricIes) + 'm</span></span></div>';
            }).join('')
            + '</div>'
            + (temBase
                ? '<p class="cr-nota-rodape">' + esc(tr('Linha de base: média anual dos 4 períodos apurados no diagnóstico. Ordenado por maior avanço.')) + '</p>'
                : '<p class="cr-nota-rodape">' + esc(tr('Sem linha de base: o diagnóstico das IES ainda não tem a média de disciplinas em língua estrangeira.')) + '</p>');
        mostrar('cr-disciplinas', html);
    }


    function renderIdiomas(r) {
        if (!estado.disciplinas.length && !estado.paginas.length) {
            mostrar('cr-idiomas', null);
            return;
        }
        const discCont = {};
        r.disciplinas.forEach(d => { if (d.idioma) discCont[d.idioma] = (discCont[d.idioma] || 0) + 1; });
        const pagCont = {};
        r.universo.filter(p => p.status === 'verificada').forEach(p => p.idiomas.forEach(i => { pagCont[i] = (pagCont[i] || 0) + 1; }));

        const todosIdiomas = Array.from(new Set(Object.keys(discCont).concat(Object.keys(pagCont))));
        const itens = todosIdiomas.map(nome => ({
            nome,
            disc: discCont[nome] || 0,
            pag: pagCont[nome] || 0,
        })).sort((a, b) => (b.disc + b.pag) - (a.disc + a.pag) || b.disc - a.disc);

        const totalDisc = r.disciplinas.length;
        const totalPag = Object.values(pagCont).reduce((s, v) => s + v, 0);
        const max = Math.max(1, ...itens.map(i => Math.max(i.disc, i.pag)));

        const legenda = '<div class="cr-legenda" aria-hidden="true">'
            + '<span><i class="cr-sw"></i>' + esc(tr('Disciplinas (%{n})', { n: fmtInt(totalDisc) })) + '</span>'
            + '<span><i class="cr-sw cr-sw--pag"></i>' + esc(tr('Páginas PPG ativas (%{n})', { n: fmtInt(totalPag) })) + '</span></div>';

        const corpo = itens.length
            ? '<div class="cr-linhas">' + itens.map(i => {
                const pctD = totalDisc ? Math.round(i.disc / totalDisc * 100) : 0;
                const aria = tr('%{idioma}: %{disc} disciplinas (%{pctD}%), %{pag} páginas de PPG ativas', { idioma: tr(i.nome), disc: i.disc, pctD, pag: i.pag });
                return '<div class="cr-linha cr-linha--larga"><span>' + esc(tr(i.nome)) + '</span>'
                    + '<div class="cr-dupla" role="img" aria-label="' + esc(aria) + '" title="' + esc(aria) + '">'
                    + '<div class="gv-barra cr-fina"><span data-style-w="' + (i.disc / max * 100).toFixed(1) + '%"></span></div>'
                    + '<div class="gv-barra cr-fina"><span class="cr-pag" data-style-w="' + (i.pag / max * 100).toFixed(1) + '%"></span></div>'
                    + '</div>'
                    + '<span class="cr-n"><strong>' + i.disc + '</strong> <span class="cr-mudo">/ ' + i.pag + '</span></span></div>';
            }).join('') + '</div>'
            : '<p class="gv-vazio">' + esc(tr('Nenhuma disciplina ou página ativa para o recorte.')) + '</p>';
        mostrar('cr-idiomas', cabecalho('cr-id-tit', tr('Diversidade linguística'), esc(tr('Disciplinas em %{ano} vs. Páginas PPG ativas', { ano: r.anoRef })), legenda) + corpo);
    }


    function renderCapacitacao(r) {
        if (!estado.cursos.length) {
            mostrar('cr-capacitacao', null);
            return;
        }
        if (!r.cursos.length) {
            mostrar('cr-capacitacao', cabecalho('cr-cap-tit', tr('Iniciativas formativas e público alcançado'), esc(tr('Nenhuma iniciativa registrada')), botao(tr('Cadastrar iniciativa'), 'cad:2'))
                + '<p class="gv-vazio">' + esc(tr('Registre cursos de idiomas, PLE, COIL e outras iniciativas formativas.')) + '</p>');
            return;
        }
        const grupos = {};
        r.cursos.forEach(c => {
            const k = TIPO_INICIATIVA[c.tipo] ? c.tipo : 'outros';
            const g = grupos[k] || (grupos[k] = { n: 0, docentes: 0, discentes: 0, tecnicos: 0, total: 0 });
            g.n += 1;
            g.docentes += c.docentes;
            g.discentes += c.discentes;
            g.tecnicos += c.tecnicos;
            g.total += c.docentes + c.discentes + c.tecnicos;
        });
        const ordem = Object.keys(TIPO_INICIATIVA).concat(['outros']).filter(k => grupos[k])
            .sort((a, b) => grupos[b].total - grupos[a].total || grupos[b].n - grupos[a].n);
        const tot = ordem.reduce((t, k) => ({
            n: t.n + grupos[k].n,
            docentes: t.docentes + grupos[k].docentes,
            discentes: t.discentes + grupos[k].discentes,
            tecnicos: t.tecnicos + grupos[k].tecnicos,
            total: t.total + grupos[k].total,
        }), { n: 0, docentes: 0, discentes: 0, tecnicos: 0, total: 0 });
        const maxTot = Math.max(1, ...ordem.map(k => grupos[k].total));
        const nIES = new Set(r.cursos.map(c => chave(c.ies)).filter(Boolean)).size;
        const pInic = tot.n === 1 ? tr('1 iniciativa') : tr('%{n} iniciativas', { n: fmtInt(tot.n) });
        const pIes = nIES === 1 ? tr('1 IES') : tr('%{n} IES', { n: fmtInt(nIES) });
        const subCap = estado.filtros.ano
            ? tr('%{inic} em %{ano} em %{ies} · %{part} participantes', { inic: pInic, ano: estado.filtros.ano, ies: pIes, part: fmtInt(tot.total) })
            : tr('%{inic} em %{ies} · %{part} participantes', { inic: pInic, ies: pIes, part: fmtInt(tot.total) });
        const legenda = '<div class="cr-legenda" aria-hidden="true">'
            + '<span><i class="cr-sw"></i>' + esc(tr('Discentes (%{n})', { n: fmtInt(tot.discentes) })) + '</span>'
            + '<span><i class="cr-sw cr-sw--doc"></i>' + esc(tr('Docentes (%{n})', { n: fmtInt(tot.docentes) })) + '</span>'
            + '<span><i class="cr-sw cr-sw--tec"></i>' + esc(tr('Técnicos (%{n})', { n: fmtInt(tot.tecnicos) })) + '</span></div>';

        const html = cabecalho('cr-cap-tit', tr('Iniciativas formativas e público alcançado'),
            esc(subCap), botao(tr('Ver iniciativas'), 'aba:2'))
            + legenda
            + '<div class="cr-linhas">'
            + ordem.map(k => {
                const info = TIPO_INICIATIVA[k] || { rotulo: tr('Outros tipos'), desc: tr('Registros com tipo antigo ou não informado') };
                const g = grupos[k];
                const wDisc = (g.discentes / maxTot * 100).toFixed(1) + '%';
                const wDoc = (g.docentes / maxTot * 100).toFixed(1) + '%';
                const wTec = (g.tecnicos / maxTot * 100).toFixed(1) + '%';
                const aria = tr('%{cat}: %{disc} discentes, %{doc} docentes, %{tec} técnicos (%{n} iniciativas)', {
                    cat: info.rotulo, disc: g.discentes, doc: g.docentes, tec: g.tecnicos, n: g.n,
                });
                return '<div class="cr-linha cr-linha--larga">'
                    + '<div class="cr-cat-txt" title="' + esc(info.desc) + '"><span class="cr-cat-nome">' + esc(info.rotulo) + '</span>'
                    + '<span class="cr-cat-sub">' + esc(g.n === 1 ? tr('1 iniciativa') : tr('%{n} iniciativas', { n: g.n })) + '</span></div>'
                    + '<div class="cr-stack cr-stack--linha" role="img" aria-label="' + esc(aria) + '" title="' + esc(aria) + '">'
                    + '<span class="disc" data-style-w="' + wDisc + '"></span>'
                    + '<span class="doc" data-style-w="' + wDoc + '"></span>'
                    + '<span class="tec" data-style-w="' + wTec + '"></span>'
                    + '</div>'
                    + '<span class="cr-n"><strong>' + fmtInt(g.total) + '</strong></span></div>';
            }).join('')
            + '</div>';
        mostrar('cr-capacitacao', html);
    }


    function renderAbas(r) {
        const nav = document.getElementById('ioc-tabs-nav');
        const docs = [
            r.paginasDocs,
            r.disciplinasTodas.filter(d => !estado.filtros.ano || d.ano === Number(estado.filtros.ano)).map(d => d._o),
            r.cursos.map(c => c._o),
        ];
        const temRegistros = docs.some(d => d.length > 0);
        const sec = document.getElementById('ioc-secao-tabelas');
        if (sec) sec.hidden = !temRegistros && contarFiltros() === 0;

        if (nav) {
            nav.innerHTML = ROTULO_ABA.map((rot, i) => {
                const ativo = i === estado.abaAtiva;
                return '<button type="button" class="ioc-tab-btn' + (ativo ? ' active' : '') + '" role="tab" data-tab="' + i + '" id="ioc-tab-btn-' + i + '"'
                    + ' aria-selected="' + ativo + '" tabindex="' + (ativo ? 0 : -1) + '" aria-controls="bloco-' + i + '">'
                    + esc(rot) + ' <span class="ioc-tab-count">' + docs[i].length + '</span></button>';
            }).join('');
        }
        if (typeof estado.atualizarBlocos === 'function') {
            estado.atualizarBlocos([
                { docs: docs[0], totalOriginal: estado.paginas.length },
                { docs: docs[1], totalOriginal: estado.disciplinas.length },
                { docs: docs[2], totalOriginal: estado.cursos.length },
            ]);
        }
    }

    function ativarAba(idx, focar) {
        estado.abaAtiva = Number(idx) || 0;
        window.CGT.ativarAba({
            nav: '#ioc-tabs-nav',
            paineis: '#dm-blocos > .dm-bloco',
            indice: estado.abaAtiva,
            classeAtiva: 'ioc-bloco-ativo',
            tabPrefix: 'ioc-tab-btn-',
            focar,
        });
    }

    function abrirAba(idx) {
        ativarAba(idx);
        const sec = document.getElementById('ioc-secao-tabelas');
        if (sec && !sec.hidden) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function cadastrar(idx) {
        abrirAba(idx);
        if (typeof window.CGT_CURRICULO_CADASTRAR === 'function') window.CGT_CURRICULO_CADASTRAR(Number(idx));
    }


    function popularFiltros(r) {
        const f = estado.filtros;
        const selIes = document.getElementById('cr-filtro-ies');
        if (selIes) {
            selIes.innerHTML = '<option value="">' + esc(tr('Todas as IES (%{n})', { n: r.todasIES.length })) + '</option>'
                + r.todasIES.map(s => '<option value="' + esc(s) + '">' + esc(s) + '</option>').join('');
            selIes.value = f.ies;
        }
        const selId = document.getElementById('cr-filtro-idioma');
        if (selId) {
            const idiomas = new Set();
            estado.disciplinas.forEach(d => { const i = normalizarIdioma(dd(d).idioma); if (i) idiomas.add(i); });
            estado.paginas.forEach(p => idiomasDe(dd(p)).forEach(i => idiomas.add(i)));
            selId.innerHTML = '<option value="">' + esc(tr('Todos os idiomas')) + '</option>'
                + Array.from(idiomas).sort((a, b) => String(a).localeCompare(String(b))).map(i => '<option value="' + esc(i) + '">' + esc(tr(i)) + '</option>').join('');
            selId.value = f.idioma;
        }
        const selAno = document.getElementById('cr-filtro-ano');
        if (selAno) {
            const anos = new Set();
            estado.disciplinas.forEach(d => { const a = num(dd(d).ano_letivo); if (a) anos.add(a); });
            estado.cursos.forEach(c => { const d = dd(c); const a = num(d.ano) || anoDe(d.data_inicio); if (a) anos.add(a); });
            selAno.innerHTML = '<option value="">' + esc(tr('Ano mais recente')) + '</option>'
                + Array.from(anos).sort((a, b) => b - a).map(a => '<option value="' + a + '">' + a + '</option>').join('');
            selAno.value = f.ano;
        }
    }

    function contarFiltros() { return Object.values(estado.filtros).filter(Boolean).length; }

    function atualizarBotaoFiltros() {
        window.CGT_FILTROS_GLOBAIS?.atualizarBotaoToggle('cr-filtros-toggle', {
            barra: 'cr-filtros-bar',
            aberto: estado.filtroAberto,
            ativos: contarFiltros(),
        });
    }

    function injetarBotaoFiltros() {
        window.CGT_FILTROS_GLOBAIS?.criarBotaoToggle({
            id: 'cr-filtros-toggle',
            controls: 'cr-filtros-bar',
            title: false,
            onClick: () => { estado.filtroAberto = !estado.filtroAberto; atualizarBotaoFiltros(); },
        });
    }

    function renderChips() {
        const host = document.getElementById('cr-chips-ativos');
        const limpar = document.getElementById('cr-btn-limpar');
        const f = estado.filtros;
        const chips = [];
        if (f.ies) chips.push(['ies', tr('IES: %{valor}', { valor: f.ies })]);
        if (f.idioma) chips.push(['idioma', tr('Idioma: %{valor}', { valor: tr(f.idioma) })]);
        if (f.ano) chips.push(['ano', tr('Ano: %{valor}', { valor: f.ano })]);
        if (host) {
            host.innerHTML = chips.map(([t, rot]) => '<span class="cv-chip">' + esc(rot)
                + '<button type="button" class="cv-chip-x" data-cr-acao="limpar:' + t + '" aria-label="' + esc(tr('Remover filtro %{filtro}', { filtro: rot })) + '">&times;</button></span>').join('');
        }
        if (limpar) limpar.classList.toggle('is-hidden', !chips.length);
    }


    function aoClicar(ev) {
        const alvo = ev.target.closest('[data-cr-acao]');
        if (!alvo) return;
        const [tipo, arg] = alvo.getAttribute('data-cr-acao').split(':');
        if (tipo === 'cad') cadastrar(arg);
        else if (tipo === 'aba') abrirAba(arg);
        else if (tipo === 'lista-ppgs') { estado.listaPpgsAberta = !estado.listaPpgsAberta; renderPaginas(estado.recorte); }
        else if (tipo === 'limpar') { estado.filtros[arg] = ''; atualizarTudo(); }
    }

    function ligarEventos() {
        if (estado.inicializado) return;
        estado.inicializado = true;
        injetarBotaoFiltros();
        const main = document.getElementById('conteudo');
        if (main) main.addEventListener('click', aoClicar);
        [['cr-filtro-ies', 'ies'], ['cr-filtro-idioma', 'idioma'], ['cr-filtro-ano', 'ano']].forEach(([id, campo]) => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('change', () => { estado.filtros[campo] = el.value; atualizarTudo(); });
        });
        const limpar = document.getElementById('cr-btn-limpar');
        if (limpar) limpar.addEventListener('click', () => { estado.filtros = { ies: '', idioma: '', ano: '' }; atualizarTudo(); });
        const nav = document.getElementById('ioc-tabs-nav');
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
        estado.recorte = r;
        popularFiltros(r);
        renderChips();
        atualizarBotaoFiltros();
        if (baseVazia()) {
            renderRoteiro(r);
            ['cr-paginas', 'cr-disciplinas', 'cr-idiomas', 'cr-capacitacao'].forEach(id => mostrar(id, null));
        } else {
            mostrar('cr-roteiro', null);
            renderPaginas(r);
            renderDisciplinas(r);
            renderIdiomas(r);
            renderCapacitacao(r);
        }
        renderAbas(r);
        ativarAba(estado.abaAtiva);
    }

    window.CGT_CURRICULO_ABA_ATIVA = function () { return estado.abaAtiva; };

    window.CGT_ATUALIZAR_CURRICULO = function (dados, opcoes) {
        const d = dados || {};
        const _fgQs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
            ? window.CGT_FILTROS_GLOBAIS.queryString()
            : '';
        if (_fgQs && window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.obter === 'function') {
            const fg = window.CGT_FILTROS_GLOBAIS.obter();
            if (fg.ies && !estado.filtros.ies) estado.filtros.ies = fg.ies;
            if (fg.ano && !estado.filtros.ano) estado.filtros.ano = fg.ano;
        }
        const tipoReg = typeof window.CGT_TIPO_REGISTRO === 'function'
            ? window.CGT_TIPO_REGISTRO
            : (x => String((x && x.registro) || '').toLowerCase());
        const curr = Array.isArray(d.curriculo_internacional) ? d.curriculo_internacional : [];
        estado.paginas = (Array.isArray(d.comunicacao_ppgs) ? d.comunicacao_ppgs : []).filter(paginaCadastrada);
        estado.disciplinas = curr.filter(x => tipoReg(x) === 'disciplina');
        estado.cursos = curr.filter(x => tipoReg(x) === 'curso');
        estado.ppgsRede = (Array.isArray(d.tema_ppg) ? d.tema_ppg : []).map(dd);
        estado.diagnostico = Array.isArray(d.diagnostico) ? d.diagnostico : [];
        if (opcoes && typeof opcoes.atualizarBlocos === 'function') estado.atualizarBlocos = opcoes.atualizarBlocos;
        ligarEventos();
        atualizarTudo();
    };
})();
