/*
 * curriculo-dashboard.js — Painel da Dimensão 3 (Internacionalização do currículo).
 *
 * Ordem da página: páginas dos PPGs em língua estrangeira (universo = PPGs da
 * rede em tema_ppg) → disciplinas em L.E. por IES (linha de base × ano) e
 * idiomas → capacitação linguística e diversificação curricular → registros.
 * Com a base vazia, um roteiro de primeiros passos substitui os cards de síntese.
 *
 * Recebe os dados de controllers/dimensao.js via window.CGT_ATUALIZAR_CURRICULO.
 * Usa as classes gv-* de governanca-dashboard.css e cr-* de curriculo-painel.css.
 */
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
    function fmtDec(n) { return (Math.round(n * 10) / 10).toLocaleString('pt-BR', { maximumFractionDigits: 1 }); }
    function fmtInt(n) { return num(n).toLocaleString('pt-BR'); }
    function plural(n, um, varios) { return fmtInt(n) + ' ' + (n === 1 ? um : varios); }
    function anoDe(v) { const m = String(v || '').match(/^(\d{4})/); return m ? Number(m[1]) : null; }
    function fmtData(iso) { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }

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

    // ── Recorte ─────────────────────────────────────────────────────────────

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

    // ── Roteiro da base vazia ───────────────────────────────────────────────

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

    // ── Páginas dos PPGs ────────────────────────────────────────────────────

    function linhaPpg(p) {
        return '<li><span class="cr-nota" aria-label="' + esc(tr('Nota %{nota}', { nota: p.nota || tr('não informada') })) + '">' + esc(p.nota || '–') + '</span>'
            + '<span class="cr-ppg-nome">' + esc(p.nome) + '</span><span class="cr-ppg-ies">' + esc(p.ies) + '</span></li>';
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
            return { s, v, t: da.length };
        }).filter(x => x.t > 0).sort((a, b) => (b.v / b.t) - (a.v / a.t) || b.t - a.t);

        const notaN = (p) => { const n = Number(p.nota); return Number.isFinite(n) ? n : 0; };
        const semPagina = u.filter(p => p.status === 'sem').sort((a, b) => notaN(b) - notaN(a) || a.nome.localeCompare(b.nome, 'pt-BR'));
        const visiveis = estado.listaPpgsAberta ? semPagina : semPagina.slice(0, PPGS_LISTA_INICIAL);

        const titulo = r.temListaPpgs ? tr('Páginas dos PPGs em língua estrangeira') : tr('Páginas dos PPGs em língua estrangeira (cadastradas)');
        const sub = esc(tr('%{ver} de %{total} PPGs com página verificada · %{pct}%', { ver, total: u.length, pct: Math.round(ver / u.length * 100) }));
        const html = cabecalho('cr-pag-tit', titulo, sub, botao(tr('Cadastrar página'), 'cad:0'))
            + '<div class="cr-stack" role="img" aria-label="' + esc(tr('%{ver} verificadas, %{and} em andamento, %{sem} sem página', { ver, and, sem })) + '">'
            + '<span class="v" data-style-w="' + pct(ver) + '"></span><span class="p" data-style-w="' + pct(and) + '"></span></div>'
            + '<div class="gv-pills">'
            + pill(ver === 1 ? tr('1 verificada') : tr('%{n} verificadas', { n: fmtInt(ver) }), 'ok')
            + pill(tr('%{n} em andamento', { n: and }), 'aviso')
            + pill(tr('%{n} sem página', { n: sem }), 'neutro') + '</div>'
            + '<div class="cr-cols">'
            + '<div><h4 class="cr-lbl">' + esc(tr('Por IES')) + '</h4><div class="cr-linhas">'
            + porIES.map(x => '<div class="cr-linha"><span class="cr-ies">' + esc(x.s) + '</span>'
                + '<div class="gv-barra" role="img" aria-label="' + esc(tr('%{ies}: %{v} de %{t}', { ies: x.s, v: x.v, t: x.t })) + '"><span data-style-w="' + (x.v / x.t * 100) + '%"></span></div>'
                + '<span class="cr-n">' + x.v + '/' + x.t + '</span></div>').join('')
            + '</div></div>'
            + '<div><h4 class="cr-lbl">' + esc(tr('Sem página, por nota CAPES')) + '</h4>'
            + (semPagina.length
                ? '<ul class="cr-ppg-lista">' + visiveis.map(linhaPpg).join('') + '</ul>'
                + (semPagina.length > PPGS_LISTA_INICIAL ? '<div class="gv-mais">' + botao(estado.listaPpgsAberta ? tr('Mostrar menos') : tr('Ver todos (%{n})', { n: semPagina.length }), 'lista-ppgs') + '</div>' : '')
                : '<p class="gv-vazio">' + esc(tr('Todos os PPGs têm página cadastrada.')) + '</p>')
            + '</div></div>';
        mostrar('cr-paginas', html);
    }

    // ── Disciplinas por IES ─────────────────────────────────────────────────

    function renderDisciplinas(r) {
        const linhas = r.iesLista.map(s => {
            const k = chave(s);
            const base = Object.prototype.hasOwnProperty.call(r.baseline, k) ? r.baseline[k] : null;
            const atual = r.disciplinas.filter(d => chave(d.ies) === k).length;
            return { s, base, atual };
        }).sort((a, b) => b.atual - a.atual || (b.base || 0) - (a.base || 0));
        const max = Math.max(1, ...linhas.map(l => Math.max(l.atual, l.base || 0)));
        const temBase = linhas.some(l => l.base != null);
        if (!estado.disciplinas.length && !temBase) {
            mostrar('cr-disciplinas', null);
            return;
        }
        const matric = r.disciplinas.reduce((n, d) => n + d.matriculados, 0);

        const legenda = '<div class="cr-legenda" aria-hidden="true">'
            + (temBase ? '<span><i class="cr-sw cr-sw--base"></i>' + esc(tr('Linha de base')) + '</span>' : '')
            + '<span><i class="cr-sw"></i>' + r.anoRef + '</span></div>';
        const pDisc = r.disciplinas.length === 1
            ? tr('1 disciplina em %{ano}', { ano: r.anoRef })
            : tr('%{n} disciplinas em %{ano}', { n: fmtInt(r.disciplinas.length), ano: r.anoRef });
        const pMat = matric === 1 ? tr('1 discente matriculado') : tr('%{n} discentes matriculados', { n: fmtInt(matric) });
        const html = cabecalho('cr-disc-tit', tr('Disciplinas em língua estrangeira'),
            esc(pDisc + ' · ' + pMat), legenda)
            + '<div class="cr-linhas">' + linhas.map(l => '<div class="cr-linha cr-linha--dupla"><span class="cr-ies">' + esc(l.s) + '</span>'
                + '<div class="cr-dupla" role="img" aria-label="' + esc(l.base != null
                    ? tr('%{ies}: linha de base %{base} por ano, %{atual} em %{ano}', { ies: l.s, base: fmtDec(l.base), atual: l.atual, ano: r.anoRef })
                    : tr('%{ies}: %{atual} em %{ano}', { ies: l.s, atual: l.atual, ano: r.anoRef })) + '">'
                + (temBase ? '<div class="gv-barra cr-fina"><span class="cr-base" data-style-w="' + ((l.base || 0) / max * 100) + '%"></span></div>' : '')
                + '<div class="gv-barra cr-fina"><span data-style-w="' + (l.atual / max * 100) + '%"></span></div></div>'
                + '<span class="cr-n">' + (temBase ? '<span class="cr-mudo">' + (l.base != null ? fmtDec(l.base) : '–') + ' → </span>' : '') + '<strong>' + l.atual + '</strong></span></div>').join('')
            + '</div>'
            + (temBase
                ? '<p class="cr-nota-rodape">' + esc(tr('Linha de base: média anual dos 4 períodos apurados no diagnóstico.')) + '</p>'
                : '<p class="cr-nota-rodape">' + esc(tr('Sem linha de base: o diagnóstico das IES ainda não tem a média de disciplinas em língua estrangeira.')) + '</p>');
        mostrar('cr-disciplinas', html);
    }

    // ── Idiomas ─────────────────────────────────────────────────────────────

    function renderIdiomas(r) {
        if (!estado.disciplinas.length) {
            mostrar('cr-idiomas', null);
            return;
        }
        const cont = {};
        r.disciplinas.forEach(d => { if (d.idioma) cont[d.idioma] = (cont[d.idioma] || 0) + 1; });
        const itens = Object.entries(cont).sort((a, b) => b[1] - a[1]);
        const total = r.disciplinas.length;
        const max = Math.max(1, ...itens.map(i => i[1]));
        const pagIdiomas = {};
        r.universo.filter(p => p.status === 'verificada').forEach(p => p.idiomas.forEach(i => { pagIdiomas[i] = (pagIdiomas[i] || 0) + 1; }));
        const rodapePag = Object.entries(pagIdiomas).sort((a, b) => b[1] - a[1])
            .map(([i, n]) => tr('%{n} em %{idioma}', { n, idioma: tr(i).toLowerCase() })).join(', ');

        const corpo = itens.length
            ? '<div class="cr-linhas">' + itens.map(([nome, n]) => '<div class="cr-linha cr-linha--larga"><span>' + esc(tr(nome)) + '</span>'
                + '<div class="gv-barra" role="img" aria-label="' + esc(tr(nome) + ': ' + n) + '"><span data-style-w="' + (n / max * 100) + '%"></span></div>'
                + '<span class="cr-n">' + n + ' <span class="cr-mudo">· ' + Math.round(n / total * 100) + '%</span></span></div>').join('') + '</div>'
            : '<p class="gv-vazio">' + esc(tr('Nenhuma disciplina em %{ano}.', { ano: r.anoRef })) + '</p>';
        mostrar('cr-idiomas', cabecalho('cr-id-tit', tr('Idiomas de ensino'), esc(tr('Disciplinas cadastradas em %{ano}', { ano: r.anoRef }))) + corpo
            + (rodapePag ? '<p class="cr-nota-rodape">' + esc(tr('Páginas de PPG verificadas: %{resumo}.', { resumo: rodapePag })) + '</p>' : ''));
    }

    // ── Capacitação e diversificação ────────────────────────────────────────

    function renderCapacitacao(r) {
        if (!estado.cursos.length) {
            mostrar('cr-capacitacao', null);
            return;
        }
        if (!r.cursos.length) {
            mostrar('cr-capacitacao', cabecalho('cr-cap-tit', tr('Capacitação linguística e diversificação curricular'), esc(tr('Nenhuma iniciativa registrada')), botao(tr('Cadastrar iniciativa'), 'cad:2'))
                + '<p class="gv-vazio">' + esc(tr('Registre cursos de idiomas, PLE, COIL e outras iniciativas formativas.')) + '</p>');
            return;
        }
        const grupos = {};
        r.cursos.forEach(c => {
            const k = TIPO_INICIATIVA[c.tipo] ? c.tipo : 'outros';
            const g = grupos[k] || (grupos[k] = { n: 0, docentes: 0, discentes: 0, tecnicos: 0 });
            g.n += 1; g.docentes += c.docentes; g.discentes += c.discentes; g.tecnicos += c.tecnicos;
        });
        const ordem = Object.keys(TIPO_INICIATIVA).concat(['outros']).filter(k => grupos[k]);
        const tot = ordem.reduce((t, k) => ({ n: t.n + grupos[k].n, docentes: t.docentes + grupos[k].docentes, discentes: t.discentes + grupos[k].discentes, tecnicos: t.tecnicos + grupos[k].tecnicos }), { n: 0, docentes: 0, discentes: 0, tecnicos: 0 });
        const nIES = new Set(r.cursos.map(c => chave(c.ies)).filter(Boolean)).size;
        const celulas = (g) => '<td>' + fmtInt(g.n) + '</td><td>' + fmtInt(g.docentes) + '</td><td>' + fmtInt(g.discentes) + '</td><td>' + fmtInt(g.tecnicos) + '</td>';
        const pInic = tot.n === 1 ? tr('1 iniciativa') : tr('%{n} iniciativas', { n: fmtInt(tot.n) });
        const pIes = nIES === 1 ? tr('1 IES') : tr('%{n} IES', { n: fmtInt(nIES) });
        const subCap = estado.filtros.ano
            ? tr('%{inic} em %{ano} em %{ies}', { inic: pInic, ano: estado.filtros.ano, ies: pIes })
            : tr('%{inic} em %{ies}', { inic: pInic, ies: pIes });
        const html = cabecalho('cr-cap-tit', tr('Capacitação linguística e diversificação curricular'),
            esc(subCap), botao(tr('Ver iniciativas'), 'aba:2'))
            + '<div class="gv-tabela-scroll"><table class="cr-tabela"><thead><tr>'
            + '<th scope="col" class="l">' + esc(tr('Tipo')) + '</th><th scope="col">' + esc(tr('Iniciativas')) + '</th><th scope="col">' + esc(tr('Docentes')) + '</th><th scope="col">' + esc(tr('Discentes')) + '</th><th scope="col">' + esc(tr('Técnicos')) + '</th>'
            + '</tr></thead><tbody>'
            + ordem.map(k => {
                const info = TIPO_INICIATIVA[k] || { rotulo: tr('Outros tipos'), desc: tr('Registros com tipo antigo ou não informado') };
                return '<tr><th scope="row" class="l">' + esc(info.rotulo) + '<span>' + esc(info.desc) + '</span></th>' + celulas(grupos[k]) + '</tr>';
            }).join('')
            + (ordem.length > 1 ? '<tr class="cr-total"><th scope="row" class="l">' + esc(tr('Total')) + '</th>' + celulas(tot) + '</tr>' : '')
            + '</tbody></table></div>';
        mostrar('cr-capacitacao', html);
    }

    // ── Registros (abas) ────────────────────────────────────────────────────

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
        document.querySelectorAll('#ioc-tabs-nav .ioc-tab-btn').forEach(btn => {
            const ativo = Number(btn.getAttribute('data-tab')) === estado.abaAtiva;
            btn.classList.toggle('active', ativo);
            btn.setAttribute('aria-selected', ativo ? 'true' : 'false');
            btn.tabIndex = ativo ? 0 : -1;
            if (ativo && focar) btn.focus();
        });
        document.querySelectorAll('#dm-blocos > .dm-bloco').forEach((sec, i) => {
            sec.classList.toggle('ioc-bloco-ativo', i === estado.abaAtiva);
            sec.setAttribute('role', 'tabpanel');
            sec.setAttribute('aria-labelledby', 'ioc-tab-btn-' + i);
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

    // ── Filtros ─────────────────────────────────────────────────────────────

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
                + Array.from(idiomas).sort().map(i => '<option value="' + esc(i) + '">' + esc(tr(i)) + '</option>').join('');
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
        const btn = document.getElementById('cr-filtros-toggle');
        const painel = document.getElementById('cr-filtros-bar');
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
        if (document.getElementById('cr-filtros-toggle')) return;
        const acoes = document.querySelector('.cgt-topbar-acoes');
        if (!acoes) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'cr-filtros-toggle';
        btn.className = 'cg-filtros-toggle-btn';
        btn.setAttribute('aria-controls', 'cr-filtros-bar');
        btn.setAttribute('aria-expanded', 'false');
        btn.innerHTML = '<svg class="cg-filtros-toggle-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true">'
            + '<path d="M2 4h12"/><path d="M5 8h6"/><path d="M7 12h2"/></svg>'
            + '<span>' + esc(tr('Filtros')) + '</span><span class="cg-filtros-badge" hidden role="status" aria-atomic="true"></span>';
        btn.addEventListener('click', () => { estado.filtroAberto = !estado.filtroAberto; atualizarBotaoFiltros(); });
        acoes.prepend(btn);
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

    // ── Eventos e orquestração ──────────────────────────────────────────────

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
        const tipoReg = typeof window.CGT_TIPO_REGISTRO === 'function'
            ? window.CGT_TIPO_REGISTRO
            : (x => String((x && x.registro) || '').toLowerCase());
        const curr = Array.isArray(d.curriculo_internacional) ? d.curriculo_internacional : [];
        estado.paginas = Array.isArray(d.comunicacao_ppgs) ? d.comunicacao_ppgs : [];
        estado.disciplinas = curr.filter(x => tipoReg(x) === 'disciplina');
        estado.cursos = curr.filter(x => tipoReg(x) === 'curso');
        estado.ppgsRede = (Array.isArray(d.tema_ppg) ? d.tema_ppg : []).map(dd);
        estado.diagnostico = Array.isArray(d.diagnostico) ? d.diagnostico : [];
        if (opcoes && typeof opcoes.atualizarBlocos === 'function') estado.atualizarBlocos = opcoes.atualizarBlocos;
        ligarEventos();
        atualizarTudo();
    };
})();
