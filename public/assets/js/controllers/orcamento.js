
(() => {
    'use strict';

    const { carregar, esc, carregando, fmtMoeda } = window.CGT;

    const COLECOES = ['orcamento', 'pedidos', 'projetos', 'diagnostico'];

    const estado = { dados: {}, exercicio: '', fonte: '', rubrica: '', sessao: null,
                     iesCache: null, iesChave: null, filtroTocado: false,
                     contrapartidas: [], faps: [],
                     abaAtiva: 0, pedBusca: '', pedStatus: '', filtroAberto: false };

    function num(v) { return Number(v) || 0; }

    function ehDaCapes(x) {
        const f = String((x && x.fonte) || 'capes');
        return f === 'capes';
    }

    function passaFiltros(x) {
        if (estado.fonte === 'capes' && !ehDaCapes(x)) return false;
        if (estado.fonte === 'outras' && ehDaCapes(x)) return false;
        if (estado.rubrica) {
            const r = String((x && (x.rubrica || x.natureza_despesa)) || '');
            if (r !== estado.rubrica) return false;
        }
        return true;
    }

    function linhasDoExercicio() {
        const todas = (estado.dados.orcamento || []).filter(passaFiltros);
        if (!estado.exercicio) return todas;
        return todas.filter(l => String(l.exercicio || '') === estado.exercicio);
    }

    function saldoDosPedidos() {
        const hoje = new Date().toISOString().slice(0, 10);
        const ex = estado.exercicio;
        const acc = { reservado: 0, executado: 0, sem_prestar: 0 };
        (estado.dados.pedidos || []).forEach(p => {
            if (!p || !PEDIDO_VALE.has(p.status)) return;
            if (!passaFiltros(p)) return;
            const per = periodoDeUso(p);
            if (ex && !noExercicio(p, per, ex)) return;
            const v = num(p.valor);
            const faixa = faixaDoPedido(p, per, hoje);
            if (faixa === 'aprovado') acc.reservado += v;
            else if (faixa === 'sem_prestar') { acc.executado += v; acc.sem_prestar += v; }
            else acc.executado += v;
        });
        return acc;
    }

    function diasEntre(a, b) {
        const u = (t) => Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10));
        return Math.round((u(b) - u(a)) / 86400000);
    }

    function pctTexto(parte, todo) {
        if (!(todo > 0)) return '';
        const p = (parte / todo) * 100;
        if (p > 0 && p < 0.01) return 'menos de 0,01%';
        return p.toLocaleString('pt-BR',
            { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
    }

    function pctPar(parte, todo) {
        if (!(todo > 0)) return ['', ''];
        const p = (parte / todo) * 100;

        if (p > 0 && p < 0.01) return ['menos de 0,01%', 'mais de 99,99%'];
        if (p < 100 && p > 99.99) return ['mais de 99,99%', 'menos de 0,01%'];
        const n = Math.round(p * 100) / 100;
        const fmt = (v) => v.toLocaleString('pt-BR',
            { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
        return [fmt(n), fmt(100 - n)];
    }

    function rubricasDoOrcamento() {
        return [...new Set((estado.dados.orcamento || [])
            .map(l => l.rubrica || l.natureza_despesa).filter(Boolean).map(String))].sort();
    }

    function anosDoOrcamento() {
        return [...new Set((estado.dados.orcamento || [])
            .map(l => l.exercicio).filter(Boolean).map(String))].sort();
    }

    function porIes() {

        const chave = [estado.exercicio, estado.fonte, estado.rubrica].join('|');
        if (estado.iesCache && estado.iesChave === chave) return estado.iesCache;
        estado.iesChave = chave;
        estado.iesCache = agregarPorIes();
        return estado.iesCache;
    }

    function quemDeve() {
        const devem = porIes().filter(a => a.sem_prestar > 0);
        return { casas: devem.length, vencidas: devem.filter(a => a.vencido > 0).length };
    }

    function renderAviso(linhas, aprovado) {
        const aviso = document.getElementById('orc-aviso');
        if (!aviso) return;
        const solicitado = linhas.reduce((s2, l) => s2 + num(l.solicitado), 0);
        if (solicitado > 0 && aprovado > 0 && aprovado < solicitado) {
            const corte = Math.round(((solicitado - aprovado) / solicitado) * 100);
            aviso.innerHTML = '<i class="fi fi-rr-triangle-warning" aria-hidden="true"></i> '
                + 'Aprovado ' + corte + '% abaixo do solicitado neste recorte. '
                + 'Redução de orçamento obriga readequação do Plano de Ação.';
            aviso.hidden = false;
        } else {
            aviso.hidden = true;
        }
    }

    function linhaRazao(o) {
        const cls = ['orc-rz-linha']
            .concat(o.forte ? ['orc-rz-forte'] : [])
            .concat(o.nivel === 1 ? ['orc-rz-filho'] : [])
            .concat(o.nivel === 2 ? ['orc-rz-filho', 'orc-rz-neto'] : [])
            .concat(o.neg ? ['orc-rz-neg'] : [])
            .concat(o.href ? ['orc-rz-alerta'] : []);
        const tag = o.href ? 'a' : 'div';
        return '<' + tag + ' class="' + cls.join(' ') + '"'
            + (o.href ? ' href="' + esc(o.href) + '"' : '') + '>'
            + '<span class="orc-rz-rot">'
            + (o.icone ? '<i class="fi ' + o.icone + ' orc-rz-ic" aria-hidden="true"></i>' : '')
            + esc(o.rotulo)
            + (o.href ? '<i class="fi fi-rr-angle-small-right orc-rz-ir" aria-hidden="true"></i>' : '')
            + '</span>'
            + '<span class="orc-rz-pct">' + esc(o.pct || '') + '</span>'
            + '<span class="orc-rz-val">' + esc(o.valor) + '</span>'
            + '</' + tag + '>';
    }

    function renderKpis() {
        const el = (id) => document.getElementById(id);
        const raiz = el('orc-razao');
        if (!raiz) return;

        const linhas = linhasDoExercicio();
        const aprovado = linhas.reduce((s2, l) => s2 + num(l.aprovado), 0);
        const doPedido = saldoDosPedidos();
        const executadoLancado = linhas.reduce((s2, l) => s2 + num(l.executado), 0);
        const executado = Math.max(doPedido.executado, executadoLancado);
        const reservado = doPedido.reservado;
        const comprometido = reservado + executado;
        const disponivel = aprovado - comprometido;
        const semPrestar = doPedido.sem_prestar;
        const estouro = aprovado > 0 && disponivel < 0;
        const ex = estado.exercicio;

        const corpo = el('orc-rz-linhas'), prazo = el('orc-rz-prazo');
        const sr = el('orc-rz-sr'), vazio = el('orc-rz-vazio');
        const topo = el('orc-rz-topo');

        el('orc-rz-recorte').textContent = ex ? 'exercício ' + ex : 'todos os exercícios';
        corpo.innerHTML = ''; if (prazo) prazo.textContent = ''; vazio.innerHTML = ''; sr.textContent = '';
        renderAviso(linhas, aprovado);

        if (!linhas.length && !comprometido) {
            el('orc-rz-teto').textContent = '—';
            const cru = window.CGT.motivoDe('orcamento') ? 'orcamento'
                      : (window.CGT.motivoDe('pedidos') ? 'pedidos' : null);
            if (cru) {
                window.CGT.vazio(vazio, cru,
                    'quanto do teto aprovado a rede já comprometeu');
            } else {
                vazio.innerHTML = '<p class="cgt-sem-registro">'
                    + '<i class="fi fi-rr-folder-open" aria-hidden="true"></i><span>'
                    + (ex ? 'Nenhuma linha orçamentária registrada no exercício ' + esc(ex) + '.'
                          : 'Nenhuma linha orçamentária registrada.')
                    + '</span></p>';
            }
            return;
        }

        const temTeto = aprovado > 0;
        el('orc-rz-teto').textContent = temTeto ? fmtMoeda(aprovado) : '—';

        if (topo) topo.hidden = true;

        const recorte = el('orc-rz-recorte');
        if (recorte) {
            const daCapes = linhas.filter(ehDaCapes)
                .reduce((s2, l) => s2 + num(l.aprovado), 0);
            const deFora = aprovado - daCapes;
            const baseRec = ex ? 'exercício ' + ex : 'todos os exercícios';
            recorte.textContent = (temTeto && daCapes > 0 && deFora > 0)
                ? baseRec + ' · ' + fmtMoeda(daCapes) + ' CAPES-Global e '
                  + fmtMoeda(deFora) + ' de outras origens'
                : baseRec;
        }

        const par = temTeto ? pctPar(comprometido, aprovado) : ['0,00%', '100,00%'];
        const prazotxt = estouro
            ? 'O comprometido ultrapassa o teto em ' + fmtMoeda(-disponivel)
              + '. O teto é anual e o remanejamento entre exercícios é vedado.'
            : textoDoPrazo(temTeto);

        const recorteLbl = ex
            ? 'Exercício ' + ex + (estado.fonte !== 'outras' ? ' (CAPES-Global)' : ' (outras origens)')
            : 'Todos os exercícios';

        let comprSub = 'Reservado: ' + fmtMoeda(reservado)
            + ' &middot; Executado: ' + fmtMoeda(executado);
        if (semPrestar > 0) {
            const q = quemDeve();
            comprSub += ' &middot; <a class="orc-rz-alerta" href="#orc-ifes">'
                + '<i class="fi fi-rr-exclamation orc-rz-ic" aria-hidden="true"></i>'
                + esc(fmtMoeda(semPrestar)) + ' a prestar ('
                + q.casas + (q.casas > 1 ? ' inst.' : ' inst.')
                + ')</a>';
        }

        const rzl = '<div class="orc-rzl">'

            + '<div class="orc-rzl-row">'
            +   '<span class="orc-rzl-rot">Orçamento Global Concedido</span>'
            +   '<span class="orc-rzl-mid">' + esc(recorteLbl) + '</span>'
            +   '<b class="orc-rzl-val">' + esc(temTeto ? fmtMoeda(aprovado) : '—') + '</b>'
            + '</div>'

            + '<div class="orc-rzl-row' + (estouro ? ' orc-rzl-row-neg' : '') + '">'
            +   '<span class="orc-rzl-rot">Comprometido Total</span>'
            +   '<span class="orc-rzl-mid">'
            +     esc(estouro ? pctTexto(comprometido, aprovado) : par[0])
            +     '<span class="orc-rzl-detalhe">' + comprSub + '</span>'
            +   '</span>'
            +   '<b class="orc-rzl-val' + (estouro ? ' orc-rzl-val-neg' : '') + '">'
            +     esc(fmtMoeda(comprometido))
            +   '</b>'
            + '</div>'

            + '<div class="orc-rzl-row orc-rzl-row-destaque">'
            +   '<span class="orc-rzl-rot">'
            +     esc(estouro ? 'Acima do Teto' : 'Saldo Disponível')
            +     (!estouro ? ' <span class="orc-rzl-tag-verde">Disponível</span>' : '')
            +   '</span>'
            +   '<span class="orc-rzl-mid">'
            +     esc(estouro ? pctTexto(-disponivel, aprovado) + ' do teto' : par[1])
            +   '</span>'
            +   '<b class="orc-rzl-val' + (estouro ? ' orc-rzl-val-neg' : ' orc-rzl-val-verde') + '">'
            +     esc(fmtMoeda(Math.abs(disponivel)))
            +   '</b>'
            + '</div>'

            + '<div class="orc-rzl-row orc-rzl-row-prazo">'
            +   '<span class="orc-rzl-rot">Vigência Orçamentária</span>'
            +   '<span class="orc-rzl-mid">' + esc(prazotxt || '—') + '</span>'
            +   '<span class="orc-rzl-nota">Recurso anual não cumulativo</span>'
            + '</div>'
            + '</div>';

        corpo.innerHTML = rzl;
        if (prazo) prazo.textContent = '';

        renderKpisExtras(aprovado, comprometido, linhas);
        renderVisualizacoesMan93();

        sr.textContent = 'Orçamento global concedido '
            + (temTeto ? fmtMoeda(aprovado) : 'não lançado') + ', '
            + recorteLbl + '. '
            + 'Comprometido ' + fmtMoeda(comprometido) + ' (' + par[0] + '). '
            + 'Saldo disponível ' + fmtMoeda(Math.abs(disponivel)) + ' (' + par[1] + '). '
            + (prazotxt || '');
    }

    function textoDoPrazo(temTeto) {
        const ex = estado.exercicio;
        if (!temTeto) {
            return 'Sem valor aprovado neste recorte — o comprometido acima saiu '
                 + 'de pedidos, e não de linha orçamentária.';
        }
        if (!ex) return '';
        const hoje = hojeISO();
        if (hoje < ex + '-01-01') return 'O exercício ' + ex + ' ainda não começou.';
        if (hoje > ex + '-12-31') {
            return 'O exercício ' + ex + ' está encerrado — o saldo acima não migrou.';
        }
        const d = diasEntre(hoje, ex + '-12-31');
        return d + (d === 1 ? ' dia' : ' dias') + ' até 31/12/' + ex
             + '. O teto é anual e não passa para ' + (Number(ex) + 1) + '.';
    }

    function renderKpisExtras(aprovado, comprometido, linhas) {
        const res = estado.resumoFinanceiro || {};
        const tetoRef = num(estado.exercicio ? res.teto_anual_rede : res.teto_total_rede) || num(res.teto_anual_rede) || aprovado;
        const pctTeto = tetoRef > 0
            ? (typeof res.percentual_teto_utilizado === 'number' && !estado.exercicio
                ? res.percentual_teto_utilizado
                : Math.round((comprometido / tetoRef) * 1000) / 10)
            : 0;

        const elTeto = document.getElementById('orc-teto-utilizado');
        if (elTeto) {
            elTeto.querySelector('.orc-kpi-val').textContent = tetoRef > 0 ? (pctTeto.toFixed(1).replace('.', ',') + '%') : '—';
            elTeto.querySelector('.orc-kpi-sub').textContent = tetoRef > 0
                ? (fmtMoeda(comprometido) + ' de ' + fmtMoeda(tetoRef))
                : 'Teto da rede não parametrizado';
        }

        const tetoCapes = num(res.teto_anual_rede) || num(res.teto_total_rede) || 0;
        const reducao = tetoCapes > 0 ? Math.max(0, tetoCapes - aprovado) : 0;
        const elRed = document.getElementById('orc-reducao-capes');
        if (elRed) {
            elRed.querySelector('.orc-kpi-val').textContent = tetoCapes > 0 ? fmtMoeda(reducao) : '—';
            elRed.querySelector('.orc-kpi-sub').textContent = tetoCapes > 0
                ? (reducao > 0 ? 'Diferença entre teto e concedido' : 'Sem redução frente ao teto')
                : 'Aguardando parâmetro de teto';
        }

        const devolvidoPedidos = (estado.dados.pedidos || [])
            .filter(p => String(p.status || '').toLowerCase() === 'devolvido' || num(p.valor_devolvido || p.devolvido) > 0)
            .reduce((s2, p) => s2 + num(p.valor_devolvido || p.devolvido || p.valor || p.valor_total), 0);
        const devolvidoLinhas = (linhas || []).reduce((s2, l) => s2 + num(l.devolvido || l.valor_devolvido), 0);
        const totalDevolvido = typeof res.total_devolvido === 'number' && !estado.exercicio
            ? Math.max(res.total_devolvido, devolvidoPedidos, devolvidoLinhas)
            : Math.max(devolvidoPedidos, devolvidoLinhas);

        const elDev = document.getElementById('orc-devolvido');
        if (elDev) {
            elDev.querySelector('.orc-kpi-val').textContent = fmtMoeda(totalDevolvido);
            elDev.querySelector('.orc-kpi-sub').textContent = totalDevolvido > 0
                ? 'Valores restituídos / não executados'
                : 'Nenhuma devolução registrada';
        }
    }

    function renderVisualizacoesMan93() {
        const linhas = (estado.dados.orcamento || []).filter(passaFiltros);

        // 1. Rede: Ano x Tipo de Despesa
        const hostRede = document.getElementById('orc-chart-rede');
        if (hostRede) {
            const mapaAnoRub = new Map();
            linhas.forEach(l => {
                const ano = String(l.exercicio || 'Sem ano');
                const rub = nomeRubrica(l.rubrica || l.natureza_despesa || 'outras');
                if (!mapaAnoRub.has(ano)) mapaAnoRub.set(ano, new Map());
                const m = mapaAnoRub.get(ano);
                m.set(rub, (m.get(rub) || 0) + num(l.aprovado));
            });
            const anos = [...mapaAnoRub.keys()].sort();
            if (!anos.length) {
                hostRede.innerHTML = '<div class="ioc-loading-box">Nenhum lançamento orçamentário para exibir por ano × despesa.</div>';
            } else {
                const maxAno = Math.max(1, ...anos.map(a => {
                    let s2 = 0;
                    mapaAnoRub.get(a).forEach(v => { s2 += v; });
                    return s2;
                }));
                hostRede.innerHTML = '<div class="ioc-bars-list">' + anos.map(a => {
                    const rubs = [...mapaAnoRub.get(a).entries()].sort((x, y) => y[1] - x[1]);
                    const tot = rubs.reduce((acc, [, v]) => acc + v, 0);
                    const pct = Math.max(tot > 0 ? 6 : 0, Math.round((tot / maxAno) * 100));
                    const det = rubs.map(([r, v]) => r + ': ' + fmtMoeda(v)).join(' · ');
                    return '<div class="ioc-bar-row" title="' + esc(a + ' — ' + det) + '">'
                        + '<div class="ioc-bar-ies"><span>' + esc(a) + '</span></div>'
                        + '<div class="ioc-bar-track"><div class="ioc-bar-fill" style="width:' + pct + '%;"></div></div>'
                        + '<div class="ioc-bar-metrics"><strong>' + esc(fmtMoeda(tot)) + '</strong></div>'
                        + '</div>';
                }).join('') + '</div>';
            }
        }

        // 2. Comitê Gestor: IES x Ano
        const hostComite = document.getElementById('orc-chart-comite-gestor');
        if (hostComite) {
            const mapaIes = new Map();
            const anosSet = new Set();
            linhas.forEach(l => {
                const ies = String(l.ies || l.instituicao_id || 'Rede').trim();
                const ano = String(l.exercicio || '—');
                anosSet.add(ano);
                if (!mapaIes.has(ies)) mapaIes.set(ies, { total: 0, porAno: {} });
                const reg = mapaIes.get(ies);
                const val = num(l.aprovado);
                reg.total += val;
                reg.porAno[ano] = (reg.porAno[ano] || 0) + val;
            });
            const anos = [...anosSet].sort();
            const listaIes = [...mapaIes.entries()].sort((a, b) => b[1].total - a[1].total);
            if (!listaIes.length) {
                hostComite.innerHTML = '<div class="ioc-loading-box">Nenhum dado por IES × exercício disponível.</div>';
            } else {
                hostComite.innerHTML = '<div class="tb-wrap"><table class="tb-tabela">'
                    + '<thead><tr><th>IES</th>' + anos.map(a => '<th class="tb-num">' + esc(a) + '</th>').join('') + '<th class="tb-num">Total</th></tr></thead>'
                    + '<tbody>' + listaIes.map(([ies, d]) =>
                        '<tr><td><strong>' + esc(ies) + '</strong></td>'
                        + anos.map(a => '<td class="tb-num">' + esc(d.porAno[a] ? fmtMoeda(d.porAno[a]) : '—') + '</td>').join('')
                        + '<td class="tb-num"><strong>' + esc(fmtMoeda(d.total)) + '</strong></td></tr>'
                    ).join('') + '</tbody></table></div>';
            }
        }

        // 3. Temas / Projetos: Tema x Ano
        const hostTemas = document.getElementById('orc-chart-temas-projetos');
        if (hostTemas) {
            const mapaTema = new Map();
            const anosSet = new Set();
            linhas.filter(l => l.escopo === 'tema' || l.tema || l.tema_id).forEach(l => {
                const tema = String(l.tema || l.nome || l.tema_id || 'Tema').trim();
                const ano = String(l.exercicio || '—');
                anosSet.add(ano);
                if (!mapaTema.has(tema)) mapaTema.set(tema, { total: 0, porAno: {} });
                const reg = mapaTema.get(tema);
                const val = num(l.aprovado);
                reg.total += val;
                reg.porAno[ano] = (reg.porAno[ano] || 0) + val;
            });
            const anos = [...anosSet].sort();
            const listaTemas = [...mapaTema.entries()].sort((a, b) => b[1].total - a[1].total);
            if (!listaTemas.length) {
                hostTemas.innerHTML = '<div class="ioc-loading-box">Nenhum orçamento alocado por tema/projeto ainda.</div>';
            } else {
                hostTemas.innerHTML = '<div class="tb-wrap"><table class="tb-tabela">'
                    + '<thead><tr><th>Tema / Projeto</th>' + anos.map(a => '<th class="tb-num">' + esc(a) + '</th>').join('') + '<th class="tb-num">Total</th></tr></thead>'
                    + '<tbody>' + listaTemas.map(([tema, d]) =>
                        '<tr><td><strong>' + esc(tema) + '</strong></td>'
                        + anos.map(a => '<td class="tb-num">' + esc(d.porAno[a] ? fmtMoeda(d.porAno[a]) : '—') + '</td>').join('')
                        + '<td class="tb-num"><strong>' + esc(fmtMoeda(d.total)) + '</strong></td></tr>'
                    ).join('') + '</tbody></table></div>';
            }
        }
    }

    function renderPorRubrica() {
        const host = document.getElementById('orc-rubricas');
        if (!host) return;
        const linhas = linhasDoExercicio();
        if (!linhas.length) {

            const ex = estado.exercicio;
            const cab = '<div class="tb-cab"><div class="tb-cab-tit">'
                + '<h3>Execução por rubrica</h3></div></div>';

            if (window.CGT.motivoDe('orcamento')) {
                host.innerHTML = cab + '<div class="orc-vazio"></div>';
                window.CGT.vazio(host.querySelector('.orc-vazio'), 'orcamento',
                    'uma linha por rubrica, com aprovado e executado');
                return;
            }

            host.innerHTML = cab
                + '<p class="cgt-sem-registro"><i class="fi fi-rr-folder-open" aria-hidden="true"></i>'
                + '<span>' + (ex
                    ? 'Nenhuma linha orçamentária registrada no exercício ' + esc(ex) + '.'
                    : 'Nenhuma linha orçamentária registrada.')
                + '</span></p>';
            return;
        }

        if (!linhas.some(l => l.rubrica || l.natureza_despesa)) {
            host.innerHTML = '<div class="tb-cab"><div class="tb-cab-tit">'
                + '<h3>Execução por rubrica</h3></div></div>'
                + '<p class="cgt-sem-registro"><i class="fi fi-rr-file" aria-hidden="true"></i>'
                + '<span>As linhas lançadas ainda não têm rubrica. Ela é o '
                + 'detalhamento de quem executa — o teto acima já conta o '
                + 'dinheiro inteiro.</span></p>';
            return;
        }

        const porRubrica = new Map();
        linhas.forEach(l => {
            const r = l.rubrica || l.natureza_despesa || 'sem rubrica';
            if (!porRubrica.has(r)) porRubrica.set(r, { aprovado: 0, executado: 0 });
            const a = porRubrica.get(r);
            a.aprovado += num(l.aprovado);
            a.executado += num(l.executado);
        });

        const reservadoPorRub = new Map();
        const hojeRub = hojeISO();
        const exRub = estado.exercicio;
        (estado.dados.pedidos || []).forEach(p => {
            if (!PEDIDO_VALE.has(p.status)) return;
            if (!passaFiltros(p)) return;
            const per = periodoDeUso(p);
            if (exRub && !noExercicio(p, per, exRub)) return;
            if (faixaDoPedido(p, per, hojeRub) !== 'aprovado') return;
            const r = p.rubrica || p.natureza_despesa || 'sem rubrica';
            reservadoPorRub.set(r, (reservadoPorRub.get(r) || 0) + num(p.valor));
        });

        const itens = [...porRubrica.entries()].map(([r, a]) => {
            const res = reservadoPorRub.get(r) || 0;
            const exec = a.executado;
            const total = a.aprovado || (exec + res) || 1;
            const pctExec = Math.min(100, (exec / total) * 100);
            const pctRes  = Math.min(100 - pctExec, (res / total) * 100);
            const pctDisp = Math.max(0, 100 - pctExec - pctRes);
            const ariaLbl = esc(nomeRubrica(r))
                + ': executado ' + esc(fmtMoeda(exec))
                + ', reservado ' + esc(fmtMoeda(res))
                + ', disponível ' + esc(fmtMoeda(Math.max(0, a.aprovado - exec - res)));

            return '<div class="orc-rubrica">'
                 + '<div class="orc-rubrica-nome">' + esc(nomeRubrica(r)) + '</div>'
                 + '<div class="orc-rb-barra" role="img" aria-label="' + ariaLbl + '">'
                 + (pctExec > 0 ? '<span class="orc-rb-seg orc-rb-exec" style="width:' + pctExec.toFixed(2) + '%" title="Executado — ' + esc(fmtMoeda(exec)) + '"></span>' : '')
                 + (pctRes > 0  ? '<span class="orc-rb-seg orc-rb-res"  style="width:' + pctRes.toFixed(2)  + '%" title="Reservado — ' + esc(fmtMoeda(res))  + '"></span>' : '')
                 + (pctDisp > 0 ? '<span class="orc-rb-seg orc-rb-disp" style="width:' + pctDisp.toFixed(2) + '%"></span>' : '')
                 + '</div>'
                 + '<div class="orc-rubrica-val">' + esc(fmtMoeda(exec))
                   + ' <span>de ' + esc(fmtMoeda(a.aprovado)) + '</span></div>'
                 + '</div>';
        }).join('');

        host.innerHTML = '<div class="tb-cab"><div class="tb-cab-tit">'
            + '<h3>Execução por rubrica</h3></div></div>'
            + '<div class="orc-rubricas">' + itens + '</div>';
    }

    const PEDIDO_VALE = new Set([
        'aprovado', 'prest_pendente', 'prest_em_analise', 'prest_pendencia', 'prest_aprovada',
    ]);

    const FAIXAS = [
        { k: 'aprovado',    rot: 'Pedido e aprovado' },
        { k: 'executado',   rot: 'Executado' },
        { k: 'prestado',    rot: 'Prestado contas' },
        { k: 'sem_prestar', rot: 'Sem prestar contas' },
    ];

    function hojeISO() {
        const d = new Date();
        return d.getFullYear() + '-'
            + String(d.getMonth() + 1).padStart(2, '0') + '-'
            + String(d.getDate()).padStart(2, '0');
    }

    function somarMeses(iso, meses) {
        const p = iso.split('-').map(Number);
        const inteiros = Math.floor(meses);
        const dt = new Date(Date.UTC(p[0], (p[1] - 1) + inteiros, 1));

        const ultimo = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
        dt.setUTCDate(Math.min(p[2], ultimo));

        if (meses - inteiros >= 0.5) dt.setUTCDate(dt.getUTCDate() + 15);
        return dt.toISOString().slice(0, 10);
    }

    function periodoDeUso(p) {
        if (p.data_ida && p.data_volta) {
            return { inicio: p.data_ida, fim: p.data_volta, exato: true };
        }
        if (p.data_inicio && Number(p.meses) > 0) {
            return {
                inicio: p.data_inicio,
                fim: somarMeses(p.data_inicio, Number(p.meses)),
                exato: true,
            };
        }
        const ano = String(p.ano || p.exercicio || '').slice(0, 4);
        if (/^\d{4}$/.test(ano)) {
            return { inicio: ano + '-01-01', fim: ano + '-12-31', exato: false };
        }
        return { inicio: null, fim: null, exato: false };
    }

    function faixaDoPedido(p, per, hoje) {
        if (p.status === 'prest_aprovada') return 'prestado';

        if (p.status === 'prest_em_analise') return 'executado';

        if (!per.inicio) return p.status === 'aprovado' ? 'aprovado' : 'sem_prestar';
        if (hoje < per.inicio) return 'aprovado';
        if (per.fim && hoje > per.fim) return 'sem_prestar';
        return 'executado';
    }

    function noExercicio(p, per, ex) {
        const ano = String(p.ano || '').slice(0, 4);
        if (ano) return ano === ex;
        return per.inicio ? per.inicio.slice(0, 4) === ex : false;
    }

    function zeros() {
        return { orcamento: 0, aprovado: 0, executado: 0, prestado: 0,
                 sem_prestar: 0, vencido: 0, aproximado: 0 };
    }

    const soma = a => FAIXAS.reduce((s, f) => s + a[f.k], 0);

    const base = a => (a.orcamento > 0 ? a.orcamento : soma(a));

    const REDE_ENVELOPE = 'Rede — envelope institucional';
    const ehDaRede = (x) => !!x && x.nivel === 'comite_gestor';
    const RUBRICA_NOME = {
        missoes_trabalho: 'Missões de Trabalho',
        acoes_institucionais: 'Ações Institucionais',
        manutencao_projetos: 'Manutenção de Projetos',
        bolsas: 'Bolsas',
    };
    const nomeRubrica = (r) => RUBRICA_NOME[String(r || '')]
        || String(r || '').replace(/_/g, ' ') || 'Sem rubrica';

    function agregarPorIes() {
        const hoje = hojeISO();
        const ex = estado.exercicio;

        const projetos = {};
        (estado.dados.projetos || []).forEach(pr => { projetos[pr.id] = pr; });

        const mapa = new Map();
        const pegaIes = (ies) => {
            if (!mapa.has(ies)) {
                mapa.set(ies, Object.assign(zeros(), { ies, papel: '', temas: new Map() }));
            }
            return mapa.get(ies);
        };
        const pegaTema = (a, tema) => {
            if (!a.temas.has(tema)) a.temas.set(tema, Object.assign(zeros(), { tema }));
            return a.temas.get(tema);
        };

        (estado.dados.orcamento || []).forEach(l => {
            if (ex && String(l.exercicio || '') !== ex) return;

            const daRede = ehDaRede(l);
            const ies = daRede ? REDE_ENVELOPE : (l.ies || (l.escopo === 'ies' ? l.nome : ''));
            if (!ies) return;
            const a = pegaIes(ies);
            a.orcamento += num(l.aprovado);
            if (daRede) a.papel = 'rede';
            else if (l.papel && !a.papel) a.papel = l.papel;

            const tema = daRede ? nomeRubrica(l.rubrica)
                                : (l.tema || (l.escopo === 'tema' ? l.nome : ''));
            if (tema) pegaTema(a, tema).orcamento += num(l.aprovado);
        });

        (estado.dados.pedidos || []).forEach(p => {
            if (!PEDIDO_VALE.has(p.status)) return;
            if (!passaFiltros(p)) return;
            const pr = p.projeto_id ? projetos[p.projeto_id] : null;
            const daRede = ehDaRede(p);
            const ies = daRede ? REDE_ENVELOPE : (p.ies || (pr && pr.ies) || '');
            if (!ies) return;
            const per = periodoDeUso(p);
            if (ex && !noExercicio(p, per, ex)) return;

            const faixa = faixaDoPedido(p, per, hoje);
            const v = num(p.valor);
            const vencido = faixa === 'sem_prestar' && p.prazo_prestacao
                            && hoje > p.prazo_prestacao;
            const tema = daRede ? nomeRubrica(p.rubrica)
                                : (p.tema || (pr && pr.tema) || 'Sem tema');

            [pegaIes(ies), pegaTema(pegaIes(ies), tema)].forEach(alvo => {
                alvo[faixa] += v;
                if (!per.exato) alvo.aproximado += v;
                if (vencido) alvo.vencido += v;
            });
        });

        return [...mapa.values()]
            .sort((x, y) => base(y) - base(x) || x.ies.localeCompare(y.ies));
    }

    function descreve(a) {
        const partes = FAIXAS.filter(f => a[f.k] > 0).map(f => f.rot + ' ' + fmtMoeda(a[f.k]));
        const livre = base(a) - soma(a);
        if (livre > 0) partes.push('não comprometido ' + fmtMoeda(livre));
        return partes.length ? partes.join(', ') : 'sem valor';
    }

    function barraHTML(a, quem) {
        const b = base(a);
        const rot = esc(quem + ': ' + descreve(a));
        if (b <= 0) return '<div class="oi-barra" role="img" aria-label="' + rot + '"></div>';
        const segs = FAIXAS.map(f => {
            const pct = (a[f.k] / b) * 100;
            if (pct <= 0) return '';
            return '<span class="oi-s oi-s-' + f.k + '" style="width:' + pct.toFixed(2) + '%"'
                 + ' title="' + esc(f.rot + ' — ' + fmtMoeda(a[f.k])) + '"></span>';
        }).join('');
        return '<div class="oi-barra" role="img" aria-label="' + rot + '">' + segs + '</div>';
    }

    function numerosHTML(a) {
        const livre = base(a) - soma(a);
        const itens = FAIXAS.filter(f => a[f.k] > 0).map(f =>
            '<span class="oi-num"><span class="oi-pt oi-pt-' + f.k + '"></span>'
            + esc(f.rot) + ' <b>' + esc(fmtMoeda(a[f.k])) + '</b></span>');
        if (livre > 0) {
            itens.push('<span class="oi-num"><span class="oi-pt oi-pt-livre"></span>'
                + 'Não comprometido <b>' + esc(fmtMoeda(livre)) + '</b></span>');
        }
        return '<div class="oi-nums">'
            + (itens.join('') || '<span class="oi-num oi-nada">Nada orçado nem pedido</span>')
            + '</div>';
    }

    function etiqueta(a) {
        if (a.vencido > 0) {
            return '<span class="tb-badge tb-danger"><i class="fi fi-rr-exclamation" aria-hidden="true"></i> '
                 + esc(fmtMoeda(a.vencido)) + ' vencidos</span>';
        }
        if (a.sem_prestar > 0) {
            return '<span class="tb-badge tb-alerta">' + esc(fmtMoeda(a.sem_prestar))
                 + ' a prestar</span>';
        }
        if (a.executado + a.prestado > 0) return '<span class="tb-badge tb-ok">Em dia</span>';
        if (a.aprovado > 0) return '<span class="tb-badge tb-neutro">Sem execução</span>';
        return '<span class="tb-badge tb-neutro">Nada aprovado</span>';
    }

    function iesHTML(a) {
        const temas = [...a.temas.values()]
            .filter(t => base(t) > 0)
            .sort((x, y) => base(y) - base(x) || x.tema.localeCompare(y.tema));

        const corpo = temas.length
            ? temas.map(t => '<div class="oi-tema">'
                + '<div class="oi-tema-cab">'
                  + '<span class="oi-tema-nome">' + esc(t.tema) + '</span>'
                  + (t.vencido > 0 ? '<span class="tb-badge tb-danger">vencido</span>' : '')
                  + '<span class="oi-tema-val">' + esc(fmtMoeda(base(t))) + '</span>'
                + '</div>'
                + barraHTML(t, a.ies + ', ' + t.tema)
              + '</div>').join('')
            : '<p class="oi-nota">Nenhum pedido aprovado nesta IFES.</p>';

        return '<details class="oi-ifes">'
            + '<summary>'
              + '<div class="oi-cab">'
                + '<i class="fi fi-rr-angle-small-right oi-seta" aria-hidden="true"></i>'
                + '<span class="oi-nome">' + esc(a.ies) + '</span>'
                + (a.papel ? '<span class="oi-papel">' + esc(a.papel) + '</span>' : '')
                + etiqueta(a)
                + '<span class="oi-total">' + (a.orcamento > 0
                    ? '<b>' + esc(fmtMoeda(a.orcamento)) + '</b> de orçamento'
                    : '<span class="oi-sem-orc">sem linha orçamentária</span>') + '</span>'
              + '</div>'
              + barraHTML(a, a.ies)
              + numerosHTML(a)
            + '</summary>'
            + '<div class="oi-temas">' + corpo
              + (a.aproximado > 0
                  ? '<p class="oi-nota"><i class="fi fi-rr-info" aria-hidden="true"></i> '
                    + esc(fmtMoeda(a.aproximado)) + ' em pedidos sem data de uso — o '
                    + 'exercício inteiro contou como período, e a virada cai em 31/12.</p>'
                  : '')
            + '</div>'
            + '</details>';
    }

    function renderPorIes() {
        const host = document.getElementById('orc-ifes');
        if (!host) return;

        const linhas = porIes();
        const ex = estado.exercicio;

        const temRede = linhas.some(a => a.ies === REDE_ENVELOPE);
        const cab = '<div class="tb-cab"><div class="tb-cab-tit">'
            + '<h3>Execução por Instituição (IFES/IES)' + (temRede ? ' e pela rede' : '') + '</h3>'
            + (linhas.length ? '<span class="tb-contagem">' + linhas.length + '</span>' : '')
            + '</div></div>';

        if (!linhas.length) {

            const cru = window.CGT.motivoDe('orcamento') ? 'orcamento'
                      : (window.CGT.motivoDe('pedidos') ? 'pedidos' : null);
            if (cru) {
                host.innerHTML = cab + '<div class="orc-vazio"></div>';
                window.CGT.vazio(host.querySelector('.orc-vazio'), cru,
                    'uma linha por instituição, com orçamento ou pedido aprovado');
                return;
            }
            host.innerHTML = cab
                + '<p class="cgt-sem-registro"><i class="fi fi-rr-file" aria-hidden="true"></i>'
                + '<span>' + (ex
                    ? 'Nenhuma IFES com orçamento ou pedido em ' + esc(ex)
                    : 'Nenhuma IFES com orçamento ou pedido')
                + ' — a linha de cada instituição aparece aqui quando houver '
                + 'orçamento com IES ou pedido aprovado.</span></p>';
            return;
        }

        host.innerHTML = cab
            + '<div class="oi-lista">' + linhas.map(iesHTML).join('') + '</div>';
    }

    function contarFiltrosAtivos() {
        return [estado.exercicio, estado.fonte, estado.rubrica].filter(Boolean).length;
    }

    function atualizarBotaoFiltros() {
        const btn = document.getElementById('orc-filtros-toggle');
        const painel = document.getElementById('orc-filtros-bar');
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

    function injetarAbas() {
        if (document.getElementById('orc-tab-btn-0')) return;
        const navLeft = document.querySelector('.navbar-left');
        if (!navLeft) return;

        const nav = document.createElement('nav');
        nav.className = 'orc-topbar-tabs';
        nav.id = 'orc-tabs-nav';
        nav.setAttribute('role', 'tablist');
        nav.innerHTML =
            '<button type="button" class="orc-topbar-tab active" id="orc-tab-btn-0"'
            + ' role="tab" aria-selected="true" data-tab="0">Rubricas</button>'
            + '<button type="button" class="orc-topbar-tab" id="orc-tab-btn-1"'
            + ' role="tab" aria-selected="false" data-tab="1">'
            + 'Pedidos <span class="orc-topbar-tab-badge" id="orc-tab-count-pedidos">0</span>'
            + '</button>'
            + '<button type="button" class="orc-topbar-tab" id="orc-tab-btn-2"'
            + ' role="tab" aria-selected="false" data-tab="2">'
            + 'Contrapartidas &amp; FAPs <span class="orc-topbar-tab-badge" id="orc-tab-count-contrapartidas">0</span>'
            + '</button>';
        navLeft.appendChild(nav);
    }

    function injetarBotaoToggle() {
        if (document.getElementById('orc-filtros-toggle')) return;
        const topbarAcoes = document.querySelector('.cgt-topbar-acoes');
        if (!topbarAcoes) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'orc-filtros-toggle';
        btn.className = 'cg-filtros-toggle-btn';
        btn.setAttribute('aria-controls', 'orc-filtros-bar');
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

    function renderFiltro() {
        const sel = document.getElementById('filtro-exercicio');
        if (!sel) return;
        const anos = anosDoOrcamento();

        if (!estado.exercicio && !estado.filtroTocado) {
            const atual = hojeISO().slice(0, 4);
            if (anos.indexOf(atual) >= 0) estado.exercicio = atual;
        }
        sel.innerHTML = '<option value="">Todos os exercícios</option>'
            + anos.map(a => '<option value="' + esc(a) + '">' + esc(a) + '</option>').join('');
        sel.value = estado.exercicio;
        sel.disabled = !anos.length;

        const selR = document.getElementById('filtro-rubrica');
        if (selR) {
            const rubs = rubricasDoOrcamento();
            selR.innerHTML = '<option value="">Todas as rubricas</option>'
                + rubs.map(r => '<option value="' + esc(r) + '">'
                    + esc(nomeRubrica(r)) + '</option>').join('');
            selR.value = estado.rubrica;
            selR.disabled = !rubs.length;
        }
    }

    function renderBlocos() {
        const host = document.getElementById('orc-blocos');
        if (host) host.innerHTML = '';
    }

    function podeAprovar() {
        const s = estado.sessao;
        if (!s) return true;
        return s.plataforma || s.papel === 'comite_administrativo' || s.papel === 'comite_gestor';
    }

    const LABEL_RUBRICA_DISPLAY = {
        missoes: 'Missões de Trabalho',
        missoes_trabalho: 'Missões de Trabalho',
        bolsas: 'Bolsas',
        bolsa: 'Bolsas',
        custeio: 'Manutenção de Projetos',
        manutencao_projetos: 'Manutenção de Projetos',
        manutencao: 'Manutenção de Projetos',
        acoes_institucionais: 'Ações Institucionais',
        passagens: 'Passagens',
        diarias: 'Diárias',
        outras: 'Outras',
    };
    function badgeRubrica(raw) {
        const key = String(raw || '').toLowerCase().replace(/[\s-]+/g, '_');
        const label = LABEL_RUBRICA_DISPLAY[key] || nomeRubrica(raw) || (raw ? esc(raw) : 'Outras');
        return '<span class="tb-badge tb-neutro orc-badge-rubrica">' + esc(label) + '</span>';
    }

    function renderCentralPedidos() {
        const hostAguardando = document.getElementById('orc-ped-aguardando-conteudo');
        const hostHistorico = document.getElementById('orc-ped-historico-conteudo');
        const countAba = document.getElementById('orc-tab-count-pedidos');
        const countAguardando = document.getElementById('orc-ped-aguardando-count');
        if (!hostAguardando || !hostHistorico) return;

        const todos = estado.dados.pedidos || [];
        if (countAba) countAba.textContent = todos.length;

        const aguardando = todos.filter(p => {
            const st = String(p.status || 'enviado').toLowerCase();
            return st === 'enviado' || st === 'em_analise' || st === 'aguardando_aprovacao';
        });

        if (countAguardando) countAguardando.textContent = aguardando.length + (aguardando.length === 1 ? ' pendente' : ' pendentes');

        if (!aguardando.length) {
            hostAguardando.innerHTML = '<div class="orc-ped-vazio">'
                + '<i class="fi fi-rr-check-circle" style="font-size: 18px;" aria-hidden="true"></i>'
                + '<span><strong>Nenhum pedido aguardando aprovação.</strong> Todas as solicitações submetidas foram analisadas.</span>'
                + '</div>';
        } else {
            const pode = podeAprovar();
            const linhasAg = aguardando.map(p => {
                const valorFmt = fmtMoeda(num(p.valor || p.valor_total));
                const itemTxt = p.item || p.objeto || 'Solicitação de Recurso';
                const solicitante = p.solicitante_nome || p.solicitante || '—';
                const ies = p.ies || 'Rede';
                const codigo = p.codigo || ('#' + p.id);
                const acoes = pode
                    ? '<div style="display: flex; gap: 6px; justify-content: flex-end;">'
                      + '<button type="button" class="btn-aprovar-ped" data-aprovar="' + esc(p.id) + '" title="Aprovar e liberar recursos"><i class="fi fi-rr-check"></i> Aprovar</button>'
                      + '<button type="button" class="btn-rejeitar-ped" data-rejeitar="' + esc(p.id) + '" title="Rejeitar ou devolver"><i class="fi fi-rr-cross"></i> Rejeitar</button>'
                      + '<button type="button" class="btn-detalhes-ped" data-detalhe="' + esc(p.id) + '" title="Ver detalhes"><i class="fi fi-rr-eye"></i></button>'
                      + '</div>'
                    : '<div style="display: flex; gap: 6px; justify-content: flex-end;">'
                      + '<span class="tb-badge tb-alerta">Em análise</span>'
                      + '<button type="button" class="btn-detalhes-ped" data-detalhe="' + esc(p.id) + '" title="Ver detalhes"><i class="fi fi-rr-eye"></i></button>'
                      + '</div>';

                return '<tr>'
                    + '<td><strong style="color: #1d4ed8;">' + esc(codigo) + '</strong></td>'
                    + '<td><div><strong>' + esc(solicitante) + '</strong><br><span style="font-size: 11.5px; color: #64748b;">' + esc(ies) + (p.projeto_nome ? ' · ' + esc(p.projeto_nome) : '') + '</span></div></td>'
                    + '<td><div>' + esc(itemTxt) + '<br>' + badgeRubrica(p.rubrica) + '</div></td>'
                    + '<td style="font-weight: 700; white-space: nowrap; color: #059669;">' + esc(valorFmt) + '</td>'
                    + '<td style="font-size: 12px; color: #475569; max-width: 250px;">' + esc(p.justificativa || p.destino || '—') + '</td>'
                    + '<td style="text-align: right;">' + acoes + '</td>'
                    + '</tr>';
            }).join('');

            hostAguardando.innerHTML = '<div class="tb-wrap"><table class="tb-tabela" style="width: 100%; border-collapse: collapse;">'
                + '<thead><tr><th>Código</th><th>Solicitante / IFES</th><th>Item & Rubrica</th><th>Valor</th><th>Justificativa</th><th style="text-align: right;">Ações de Gestão</th></tr></thead>'
                + '<tbody>' + linhasAg + '</tbody></table></div>';
        }

        let processados = todos.filter(p => {
            const st = String(p.status || 'enviado').toLowerCase();
            return st !== 'enviado' && st !== 'em_analise' && st !== 'aguardando_aprovacao';
        });

        if (estado.pedStatus) {
            processados = processados.filter(p => String(p.status || '').toLowerCase() === estado.pedStatus.toLowerCase());
        }
        if (estado.pedBusca) {
            const b = estado.pedBusca.toLowerCase();
            processados = processados.filter(p =>
                (p.id && p.id.toLowerCase().includes(b)) ||
                (p.codigo && p.codigo.toLowerCase().includes(b)) ||
                (p.solicitante && p.solicitante.toLowerCase().includes(b)) ||
                (p.solicitante_nome && p.solicitante_nome.toLowerCase().includes(b)) ||
                (p.item && p.item.toLowerCase().includes(b)) ||
                (p.ies && p.ies.toLowerCase().includes(b))
            );
        }

        if (!processados.length) {
            hostHistorico.innerHTML = '<div class="orc-ped-vazio" style="background: #f8fafc; border-color: #e2e8f0; color: #64748b;">'
                + '<i class="fi fi-rr-info" aria-hidden="true"></i>'
                + '<span>Nenhum pedido processado encontrado com os filtros selecionados.</span>'
                + '</div>';
        } else {
            const badgeDeStatus = (st) => {
                const s = String(st || '').toLowerCase();
                if (s === 'aprovado') return '<span class="tb-badge tb-ok"><i class="fi fi-rr-check"></i> Aprovado</span>';
                if (s === 'em_execucao') return '<span class="tb-badge tb-ok"><i class="fi fi-rr-play"></i> Em execução</span>';
                if (s === 'prestacao_pendente') return '<span class="tb-badge tb-alerta"><i class="fi fi-rr-clock"></i> Prestação pendente</span>';
                if (s === 'concluido') return '<span class="tb-badge tb-neutro"><i class="fi fi-rr-check-circle"></i> Concluído</span>';
                if (s === 'rejeitado' || s === 'recusado' || s === 'devolvido') return '<span class="tb-badge tb-danger"><i class="fi fi-rr-cross"></i> ' + esc(s === 'devolvido' ? 'Devolvido' : 'Rejeitado') + '</span>';
                return '<span class="tb-badge tb-neutro">' + esc(st || 'Processado') + '</span>';
            };

            const linhasHist = processados.map(p => {
                const valorFmt = fmtMoeda(num(p.valor || p.valor_total));
                const devolvidoVal = num(p.valor_devolvido || p.devolvido || (String(p.status || '').toLowerCase() === 'devolvido' ? (p.valor || p.valor_total) : 0));
                const devolvidoFmt = devolvidoVal > 0 ? fmtMoeda(devolvidoVal) : '—';
                const itemTxt = p.item || p.objeto || 'Solicitação de Recurso';
                const solicitante = p.solicitante_nome || p.solicitante || '—';
                const ies = p.ies || 'Rede';
                const codigo = p.codigo || ('#' + p.id);
                const dataCriacao = p.criadoEm ? p.criadoEm.slice(0, 10).split('-').reverse().join('/') : (p.data_inicio || '—');

                return '<tr>'
                    + '<td><strong style="color: #334155;">' + esc(codigo) + '</strong></td>'
                    + '<td>' + esc(dataCriacao) + '</td>'
                    + '<td><div><strong>' + esc(solicitante) + '</strong><br><span style="font-size: 11.5px; color: #64748b;">' + esc(ies) + '</span></div></td>'
                    + '<td><div>' + esc(itemTxt) + '<br>' + badgeRubrica(p.rubrica) + '</div></td>'
                    + '<td style="font-weight: 700; white-space: nowrap;">' + esc(valorFmt) + '</td>'
                    + '<td style="white-space: nowrap; color: ' + (devolvidoVal > 0 ? '#dc2626' : '#64748b') + '; font-weight: ' + (devolvidoVal > 0 ? '600' : '400') + ';">' + esc(devolvidoFmt) + '</td>'
                    + '<td>' + badgeDeStatus(p.status) + '</td>'
                    + '<td style="text-align: right;">'
                      + '<button type="button" class="btn-detalhes-ped" data-detalhe="' + esc(p.id) + '" title="Ver dossiê do pedido"><i class="fi fi-rr-eye"></i> Detalhes</button>'
                    + '</td>'
                    + '</tr>';
            }).join('');

            hostHistorico.innerHTML = '<div class="tb-wrap"><table class="tb-tabela" style="width: 100%; border-collapse: collapse;">'
                + '<thead><tr><th>Código</th><th>Data</th><th>Solicitante / IFES</th><th>Item & Rubrica</th><th>Valor</th><th>Devolvido</th><th>Status</th><th style="text-align: right;">Dossiê</th></tr></thead>'
                + '<tbody>' + linhasHist + '</tbody></table></div>';
        }
    }

    async function aprovarPedido(id) {
        if (!confirm('Deseja realmente aprovar este pedido de gasto/cota?')) return;
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || (window.CGT && window.CGT.REDE) || 'gaia';
        const token = localStorage.getItem('cgt_token');
        const p = (estado.dados.pedidos || []).find(x => x.id === id);
        if (!p) return;

        const historico = Array.isArray(p.historico) ? p.historico.slice() : [];
        const nomeAutor = (estado.sessao && (estado.sessao.nome || estado.sessao.email)) || 'Comitê Administrativo';
        historico.push({
            acao: 'pedido_aprovado',
            por: (estado.sessao && estado.sessao.uid) || 'admin',
            por_nome: nomeAutor,
            em: new Date().toISOString()
        });

        const patch = {
            status: 'aprovado',
            historico: historico,
            atualizado_em: new Date().toISOString().slice(0, 10)
        };

        try {
            const res = await fetch(`/api/${encodeURIComponent(rede)}/pedidos/${encodeURIComponent(id)}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                },
                body: JSON.stringify(patch)
            });
            if (!res.ok) {
                const errJson = await res.json().catch(() => ({}));
                throw new Error(errJson.detail || 'Falha ao aprovar pedido.');
            }
            await recarregar();
        } catch (e) {
            alert('Erro ao aprovar pedido: ' + (e.message || e));
        }
    }

    async function rejeitarPedido(id) {
        const motivo = prompt('Informe o motivo / justificativa da rejeição ou devolução:');
        if (motivo === null) return;
        if (!motivo.trim()) {
            alert('É obrigatório informar uma justificativa para a rejeição.');
            return;
        }
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || (window.CGT && window.CGT.REDE) || 'gaia';
        const token = localStorage.getItem('cgt_token');
        const p = (estado.dados.pedidos || []).find(x => x.id === id);
        if (!p) return;

        const historico = Array.isArray(p.historico) ? p.historico.slice() : [];
        const nomeAutor = (estado.sessao && (estado.sessao.nome || estado.sessao.email)) || 'Comitê Administrativo';
        historico.push({
            acao: 'pedido_rejeitado',
            por: (estado.sessao && estado.sessao.uid) || 'admin',
            por_nome: nomeAutor,
            motivo: motivo.trim(),
            em: new Date().toISOString()
        });

        const patch = {
            status: 'rejeitado',
            motivo_rejeicao: motivo.trim(),
            historico: historico,
            atualizado_em: new Date().toISOString().slice(0, 10)
        };

        try {
            const res = await fetch(`/api/${encodeURIComponent(rede)}/pedidos/${encodeURIComponent(id)}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                },
                body: JSON.stringify(patch)
            });
            if (!res.ok) {
                const errJson = await res.json().catch(() => ({}));
                throw new Error(errJson.detail || 'Falha ao rejeitar pedido.');
            }
            await recarregar();
        } catch (e) {
            alert('Erro ao rejeitar pedido: ' + (e.message || e));
        }
    }

    function abrirPainelPedido(id) {
        const p = (estado.dados.pedidos || []).find(x => x.id === id);
        if (!p) return;

        const painel = document.getElementById('cp-painel');
        const overlay = document.getElementById('cp-overlay');
        const header = document.getElementById('painel-header');
        const body = document.getElementById('painel-body');
        if (!painel || !overlay) return;

        const valorFmt = fmtMoeda(num(p.valor || p.valor_total));
        const codigo = p.codigo || ('#' + p.id);
        const rubricaLabel = badgeRubrica(p.rubrica);

        if (header) {
            header.innerHTML =
                '<div class="cp-painel-header-top">'
                + '<div class="cp-painel-header-left">'
                +   '<h2 class="cp-painel-titulo">Pedido ' + esc(codigo) + '</h2>'
                +   '<p class="cp-painel-subtitulo">' + esc(p.ies || 'Rede')
                +     (p.item ? ' · ' + esc(p.item) : '') + '</p>'
                + '</div>'
                + '<button type="button" id="btn-fechar-painel" class="cp-painel-close" aria-label="Fechar painel">'
                +   '<i class="fi fi-rr-cross" aria-hidden="true"></i>'
                + '</button>'
                + '</div>';
        }

        if (body) {
            const statusBadge = (() => {
                const s = String(p.status || '').toLowerCase();
                if (s === 'aprovado' || s === 'em_execucao') return '<span class="tb-badge tb-ok">' + esc(p.status) + '</span>';
                if (s === 'rejeitado' || s === 'recusado' || s === 'devolvido') return '<span class="tb-badge tb-danger">' + esc(p.status) + '</span>';
                if (s === 'prestacao_pendente' || s === 'enviado') return '<span class="tb-badge tb-alerta">' + esc(p.status) + '</span>';
                return '<span class="tb-badge tb-neutro">' + esc(p.status || 'enviado') + '</span>';
            })();

            body.innerHTML =
                '<div style="padding: 20px 24px; display: flex; flex-direction: column; gap: 16px;">'

                + '<div style="background: #f0fdf4; border-radius: 10px; padding: 14px 18px; border: 1px solid #bbf7d0; display: flex; align-items: baseline; gap: 10px;">'
                +   '<span style="font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: #15803d; font-weight: 700;">Valor Solicitado</span>'
                +   '<b style="font-size: 24px; font-weight: 800; color: #15803d; font-variant-numeric: tabular-nums; margin-left: auto;">' + esc(valorFmt) + '</b>'
                + '</div>'

                + '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px 20px;">'
                +   '<div><span style="font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: #64748b; font-weight: 600;">Solicitante</span>'
                +     '<p style="margin: 3px 0 0; font-size: 13.5px; font-weight: 600;">' + esc(p.solicitante_nome || p.solicitante || '—') + '</p></div>'
                +   '<div><span style="font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: #64748b; font-weight: 600;">IFES / Rede</span>'
                +     '<p style="margin: 3px 0 0; font-size: 13.5px;">' + esc(p.ies || 'Rede') + '</p></div>'
                +   '<div><span style="font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: #64748b; font-weight: 600;">Rubrica</span>'
                +     '<p style="margin: 3px 0 0;">' + rubricaLabel + '</p></div>'
                +   '<div><span style="font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: #64748b; font-weight: 600;">Status</span>'
                +     '<p style="margin: 3px 0 0;">' + statusBadge + '</p></div>'
                +   (p.projeto_nome || p.projeto_id
                        ? '<div style="grid-column: 1 / -1;"><span style="font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: #64748b; font-weight: 600;">Projeto / Tema</span>'
                          + '<p style="margin: 3px 0 0; font-size: 13.5px;">' + esc(p.projeto_nome || p.projeto_id) + '</p></div>'
                        : '')
                + '</div>'

                + (p.justificativa
                    ? '<div><span style="font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: #64748b; font-weight: 600;">Justificativa</span>'
                      + '<p style="margin: 6px 0 0; font-size: 13px; color: #334155; background: #f8fafc; padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 7px; line-height: 1.6;">'
                      + esc(p.justificativa) + '</p></div>'
                    : '')

                + (p.motivo_rejeicao
                    ? '<div style="background: #fee2e2; border: 1px solid #fca5a5; border-radius: 8px; padding: 12px 14px;">'
                      + '<span style="font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: #b91c1c; font-weight: 700;">Motivo da Rejeição</span>'
                      + '<p style="margin: 4px 0 0; font-size: 13px; color: #991b1b;">' + esc(p.motivo_rejeicao) + '</p></div>'
                    : '')
                + '</div>';
        }

        overlay.classList.add('open');
        painel.classList.add('open');

        const btnFechar = document.getElementById('btn-fechar-painel');
        if (btnFechar) btnFechar.addEventListener('click', fecharPainelPedido);
    }

    function fecharPainelPedido() {
        const painel = document.getElementById('cp-painel');
        const overlay = document.getElementById('cp-overlay');
        if (painel) painel.classList.remove('open');
        if (overlay) overlay.classList.remove('open');
    }

    function aplicarEstadoVazioOrc() {
        const semDados = !(estado.dados.orcamento || []).length && !(estado.dados.pedidos || []).length;
        ['orc-razao', 'orc-aviso', 'orc-ifes', 'orc-rubricas'].forEach(id => {
            const n = document.getElementById(id);
            if (!n) return;
            if (semDados) { n.dataset.orcOculto = '1'; n.style.display = 'none'; }
            else if (n.dataset.orcOculto) { delete n.dataset.orcOculto; n.style.display = ''; }
        });
        const pane = document.getElementById('orc-tab-pane-0');
        let banner = document.getElementById('orc-vazio');
        if (!semDados) { if (banner) banner.remove(); return; }
        if (banner || !pane) return;
        const baseRede = (window.CGT_ROTAS && window.CGT_ROTAS.base) ? window.CGT_ROTAS.base() : '/';
        banner = document.createElement('div');
        banner.id = 'orc-vazio';
        banner.className = 'cgt-vazio';
        banner.innerHTML = '<i class="fi fi-rr-wallet" aria-hidden="true"></i>'
            + '<strong>Ainda não há orçamento nem solicitações lançadas.</strong>'
            + '<span>Cadastre os envelopes orçamentários em <b>Estrutura da Rede</b> e registre a primeira solicitação de custeio.</span>'
            + '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:10px;">'
            + '<button type="button" class="tb-btn tb-btn-primario" id="orc-vazio-btn-pedido"><i class="fi fi-rr-plus" aria-hidden="true"></i> Solicitação de Custeio</button>'
            + '<a class="tb-btn" href="' + baseRede + 'estrutura/">Abrir Estrutura da Rede</a>'
            + '</div>';
        pane.insertBefore(banner, pane.firstChild);
        banner.querySelector('#orc-vazio-btn-pedido').addEventListener('click', () => {
            const b = document.getElementById('btn-novo-pedido');
            if (b) b.click();
        });
    }

    async function recarregar() {
        atualizarBotaoFiltros();
        carregando(document.getElementById('orc-ifes'), 'Carregando…');
        carregando(document.getElementById('orc-rubricas'), 'Carregando…');
        estado.sessao = await window.CGT.sessao();

        const rede = (estado.sessao && estado.sessao.rede) || (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
        const token = localStorage.getItem('cgt_token');
        const headers = token ? { Authorization: 'Bearer ' + token } : {};
        const fetchJson = (url) => fetch(url, { headers }).then(r => (r.ok ? r.json() : [])).catch(() => []);

        const qs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
            ? window.CGT_FILTROS_GLOBAIS.queryString()
            : '';

        const [res, contrapartidas, faps, resumoFinanceiro, resumoContrapartidas] = await Promise.all([
            Promise.all(COLECOES.map(c => carregar(c).catch(() => []))),
            rede ? fetchJson(`/api/orcamento/${encodeURIComponent(rede)}/contrapartidas${qs}`) : Promise.resolve([]),
            rede ? fetchJson(`/api/orcamento/${encodeURIComponent(rede)}/faps${qs}`) : Promise.resolve([]),
            rede ? fetchJson(`/api/orcamento/${encodeURIComponent(rede)}/resumo${qs}`) : Promise.resolve(null),
            rede ? fetchJson(`/api/orcamento/${encodeURIComponent(rede)}/contrapartidas/resumo-gaia${qs}`) : Promise.resolve(null),
        ]);
        COLECOES.forEach((c, i) => { estado.dados[c] = res[i] || []; });
        estado.contrapartidas = Array.isArray(contrapartidas) ? contrapartidas : [];
        estado.faps = Array.isArray(faps) ? faps : [];
        estado.resumoFinanceiro = resumoFinanceiro || null;
        estado.resumoContrapartidasGaia = resumoContrapartidas || null;
        const badgeCf = document.getElementById('orc-tab-count-contrapartidas');
        if (badgeCf) badgeCf.textContent = String(estado.contrapartidas.length + estado.faps.length);
        if (estado.abaAtiva === 2) renderContrapartidasEFaps();
        estado.dados.orcamento = (estado.dados.orcamento || []).filter(l => l.ativa !== false);
        estado.iesCache = null;

        renderFiltro();
        renderKpis();
        renderPorIes();
        renderPorRubrica();
        renderBlocos();
        renderCentralPedidos();
        aplicarEstadoVazioOrc();
    }

    async function iniciar() {

        injetarAbas();

        const tab0 = document.getElementById('orc-tab-btn-0');
        const tab1 = document.getElementById('orc-tab-btn-1');
        const tab2 = document.getElementById('orc-tab-btn-2');
        const pane0 = document.getElementById('orc-tab-pane-0');
        const pane1 = document.getElementById('orc-tab-pane-1');
        const pane2 = document.getElementById('orc-tab-pane-2');

        function alternarAba(idx) {
            estado.abaAtiva = idx;
            [tab0, tab1, tab2].forEach((t, i) => {
                if (!t) return;
                t.classList.toggle('active', idx === i);
                t.setAttribute('aria-selected', idx === i ? 'true' : 'false');
            });
            if (pane0) pane0.style.display = idx === 0 ? '' : 'none';
            if (pane1) pane1.style.display = idx === 1 ? '' : 'none';
            if (pane2) pane2.style.display = idx === 2 ? '' : 'none';
            if (idx === 1) renderCentralPedidos();
            if (idx === 2) renderContrapartidasEFaps();
        }

        if (tab0) tab0.addEventListener('click', () => alternarAba(0));
        if (tab1) tab1.addEventListener('click', () => alternarAba(1));
        if (tab2) tab2.addEventListener('click', () => alternarAba(2));

        const visTabs = document.getElementById('orc-vis-tabs');
        if (visTabs) {
            const paineisVis = {
                rede: document.getElementById('orc-chart-rede'),
                comite: document.getElementById('orc-chart-comite-gestor'),
                temas: document.getElementById('orc-chart-temas-projetos'),
            };
            visTabs.querySelectorAll('[data-orc-vis]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const alvo = btn.getAttribute('data-orc-vis');
                    visTabs.querySelectorAll('[data-orc-vis]').forEach(b => {
                        const ativo = b === btn;
                        b.classList.toggle('active', ativo);
                        b.setAttribute('aria-selected', ativo ? 'true' : 'false');
                    });
                    Object.entries(paineisVis).forEach(([k, elVis]) => {
                        if (elVis) elVis.hidden = (k !== alvo);
                    });
                });
            });
        }

        vincularModaisContrapartidaFap();

        const acoesTopbar = document.querySelector('.cgt-topbar-acoes');

        let btnNovo = document.getElementById('btn-novo-pedido');
        if (!btnNovo && acoesTopbar) {
            btnNovo = document.createElement('button');
            btnNovo.type      = 'button';
            btnNovo.className = 'tb-btn dm-btn-cadastrar-topbar orc-btn-primario';
            btnNovo.id        = 'btn-novo-pedido';
            btnNovo.title     = 'Cadastrar nova solicitação de custeio (missões ou manutenção)';
            btnNovo.innerHTML = '<i class="fi fi-rr-plus" aria-hidden="true"></i> Solicitação de Custeio';
            acoesTopbar.insertBefore(btnNovo, acoesTopbar.firstChild);
        }
        if (btnNovo) {
            btnNovo.addEventListener('click', () => {
                const rede = (estado.sessao && estado.sessao.rede) || 'capes';
                const retorno = encodeURIComponent(window.location.pathname + window.location.search + window.location.hash);
                window.location.href = `/redes/cadastro.html?rede=${encodeURIComponent(rede)}&colecao=pedidos&retorno=${retorno}`;
            });
        }

        let btnBolsa = document.getElementById('btn-nova-bolsa');
        if (!btnBolsa && acoesTopbar) {
            btnBolsa = document.createElement('button');
            btnBolsa.type      = 'button';
            btnBolsa.className = 'tb-btn dm-btn-cadastrar-topbar';
            btnBolsa.id        = 'btn-nova-bolsa';
            btnBolsa.title     = 'Indicar bolsista (Brasil ou Exterior)';
            btnBolsa.innerHTML = '<i class="fi fi-rr-graduation-cap" aria-hidden="true"></i> Indicação de Bolsa';
            acoesTopbar.insertBefore(btnBolsa, acoesTopbar.firstChild);
        }
        if (btnBolsa) {
            btnBolsa.addEventListener('click', () => {
                const rede = (estado.sessao && estado.sessao.rede) || 'capes';
                const retorno = encodeURIComponent(window.location.pathname + window.location.search + window.location.hash);
                window.location.href = `/redes/cadastro.html?rede=${encodeURIComponent(rede)}&colecao=bolsas&retorno=${retorno}`;
            });
        }

        const inputBusca = document.getElementById('orc-ped-busca');
        if (inputBusca) {
            inputBusca.addEventListener('input', e => {
                estado.pedBusca = e.target.value;
                renderCentralPedidos();
            });
        }
        const selectStatus = document.getElementById('orc-ped-filtro-status');
        if (selectStatus) {
            selectStatus.addEventListener('change', e => {
                estado.pedStatus = e.target.value;
                renderCentralPedidos();
            });
        }

        if (pane1) {
            pane1.addEventListener('click', e => {
                const btnApr = e.target.closest('[data-aprovar]');
                if (btnApr) {
                    aprovarPedido(btnApr.dataset.aprovar);
                    return;
                }
                const btnRej = e.target.closest('[data-rejeitar]');
                if (btnRej) {
                    rejeitarPedido(btnRej.dataset.rejeitar);
                    return;
                }
                const btnDet = e.target.closest('[data-detalhe]');
                if (btnDet) {
                    abrirPainelPedido(btnDet.dataset.detalhe);
                    return;
                }
            });
        }

        const overlay = document.getElementById('cp-overlay');
        if (overlay) overlay.addEventListener('click', fecharPainelPedido);

        const sel = document.getElementById('filtro-exercicio');
        if (sel) {
            sel.addEventListener('change', e => {
                estado.exercicio = e.target.value;
                estado.filtroTocado = true;
                estado.iesCache = null;
                atualizarBotaoFiltros();
                renderKpis();
                renderPorIes();
                renderPorRubrica();
            });
        }

        ['filtro-fonte', 'filtro-rubrica'].forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('change', e => {
                if (id === 'filtro-fonte') estado.fonte = e.target.value;
                else estado.rubrica = e.target.value;
                estado.iesCache = null;
                atualizarBotaoFiltros();
                renderKpis();
                renderPorIes();
                renderPorRubrica();
            });
        });

        injetarBotaoToggle();
        await recarregar();
    }

    function obterIesRede() {
        const vistas = new Set();
        const lista = [];
        (estado.dados.diagnostico || []).forEach(i => {
            const sigla = i.sigla || i.ies || i.id;
            if (sigla && !vistas.has(sigla)) {
                vistas.add(sigla);
                lista.push(sigla);
            }
        });
        return lista.sort();
    }

    function fmtMoedaLocal(v) {
        return 'R$ ' + (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function renderContrapartidasEFaps() {
        const cList = estado.contrapartidas || [];
        const fList = estado.faps || [];

        const cCount = document.getElementById('orc-contrapartidas-count');
        if (cCount) cCount.textContent = cList.length + (cList.length === 1 ? ' registro' : ' registros');

        const cResumo = document.getElementById('orc-contrapartidas-resumo');
        if (cResumo) {
            const totalC = cList.reduce((acc, x) => acc + (Number(x.valor_estimado) || 0), 0);
            const porIes = {};
            cList.forEach(x => { porIes[x.ies] = (porIes[x.ies] || 0) + (Number(x.valor_estimado) || 0); });
            const badgesIes = Object.entries(porIes)
                .map(([ies, val]) => `<span class="tb-badge tb-neutro">${esc(ies)}: ${fmtMoedaLocal(val)}</span>`)
                .join(' ');
            cResumo.innerHTML = `<div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;"><strong>Total Contrapartidas: ${fmtMoedaLocal(totalC)}</strong> ${badgesIes}</div>`;
        }

        const cHost = document.getElementById('orc-contrapartidas-conteudo');
        if (cHost) {
            if (!cList.length) {
                cHost.innerHTML = '<p class="cf-implant-vazio">Nenhuma contrapartida institucional registrada ainda.</p>';
            } else {
                cHost.innerHTML = '<div style="overflow-x:auto;"><table class="cf-orc-resumo-tabela" style="width:100%; border-collapse:collapse;">'
                    + '<thead><tr><th>IES</th><th>Tipo</th><th>Descrição</th><th>Exercício</th><th style="text-align:right;">Valor Estimado</th><th>Status</th><th>Comprovação</th><th style="text-align:right;">Ações</th></tr></thead>'
                    + '<tbody>'
                    + cList.map(c => '<tr>'
                        + '<td><span class="tb-badge tb-neutro">' + esc(c.ies) + '</span></td>'
                        + '<td>' + esc(c.codigo_contrapartida || c.tipo || '') + '</td>'
                        + '<td>' + esc(c.descricao) + '</td>'
                        + '<td>' + esc(String(c.exercicio)) + '</td>'
                        + '<td style="text-align:right;">' + fmtMoedaLocal(c.valor_estimado) + '</td>'
                        + '<td><span class="tb-badge tb-neutro">' + esc(c.status) + '</span></td>'
                        + '<td>' + (c.arquivo_id ? '<a href="/api/files/' + encodeURIComponent(c.arquivo_id) + '" target="_blank" rel="noopener">Anexo</a>' : esc(c.comprovacao || '—')) + '</td>'
                        + '<td style="text-align:right;"><button type="button" class="tb-btn tb-btn-secundario" data-del-contrapartida="' + esc(String(c.id)) + '">Remover</button></td>'
                        + '</tr>').join('')
                    + '</tbody></table></div>';
            }
        }

        const fCount = document.getElementById('orc-faps-count');
        if (fCount) fCount.textContent = fList.length + (fList.length === 1 ? ' registro' : ' registros');

        const fResumo = document.getElementById('orc-faps-resumo');
        if (fResumo) {
            const est = fList.reduce((a, x) => a + (Number(x.valor_estimado) || 0), 0);
            const rep = fList.reduce((a, x) => a + (Number(x.valor_repassado) || 0), 0);
            const exe = fList.reduce((a, x) => a + (Number(x.valor_executado) || 0), 0);
            fResumo.innerHTML = `<div style="display:flex; flex-wrap:wrap; gap:16px;"><span><strong>Estimado:</strong> ${fmtMoedaLocal(est)}</span><span><strong>Repassado:</strong> ${fmtMoedaLocal(rep)}</span><span><strong>Executado:</strong> ${fmtMoedaLocal(exe)}</span></div>`;
        }

        const fHost = document.getElementById('orc-faps-conteudo');
        if (fHost) {
            if (!fList.length) {
                fHost.innerHTML = '<p class="cf-implant-vazio">Nenhum aporte de FAP registrado ainda.</p>';
            } else {
                fHost.innerHTML = '<div style="overflow-x:auto;"><table class="cf-orc-resumo-tabela" style="width:100%; border-collapse:collapse;">'
                    + '<thead><tr><th>FAP</th><th>IES Beneficiária</th><th>Itens Fomentados</th><th>Exercício</th><th style="text-align:right;">Estimado</th><th style="text-align:right;">Repassado</th><th style="text-align:right;">Executado</th><th>Status</th><th style="text-align:right;">Ações</th></tr></thead>'
                    + '<tbody>'
                    + fList.map(f => '<tr>'
                        + '<td><strong>' + esc(f.fap) + '</strong></td>'
                        + '<td><span class="tb-badge tb-neutro">' + esc(f.ies_beneficiaria) + '</span></td>'
                        + '<td>' + esc(Array.isArray(f.itens_fomentados) ? f.itens_fomentados.join(', ') : (f.itens_fomentados || '—')) + '</td>'
                        + '<td>' + esc(String(f.exercicio)) + '</td>'
                        + '<td style="text-align:right;">' + fmtMoedaLocal(f.valor_estimado) + '</td>'
                        + '<td style="text-align:right;">' + fmtMoedaLocal(f.valor_repassado) + '</td>'
                        + '<td style="text-align:right;">' + fmtMoedaLocal(f.valor_executado) + '</td>'
                        + '<td><span class="tb-badge tb-neutro">' + esc(f.status) + '</span></td>'
                        + '<td style="text-align:right;"><button type="button" class="tb-btn tb-btn-secundario" data-del-fap="' + esc(String(f.id)) + '">Remover</button></td>'
                        + '</tr>').join('')
                    + '</tbody></table></div>';
            }
        }
    }

    function vincularModaisContrapartidaFap() {
        const abrirModal = (id) => {
            const dlg = document.getElementById(id);
            if (!dlg) return;
            const iesList = obterIesRede();
            const opts = ['<option value="">Selecione a IES…</option>']
                .concat(iesList.map(s => `<option value="${esc(s)}">${esc(s)}</option>`))
                .join('');
            dlg.querySelectorAll('select[name="ies"], select[name="ies_beneficiaria"]').forEach(sel => {
                sel.innerHTML = opts;
            });
            if (typeof dlg.showModal === 'function') {
                try { if (!dlg.open) dlg.showModal(); } catch (_) { dlg.setAttribute('open', ''); }
            } else {
                dlg.setAttribute('open', '');
            }
        };
        const fecharModal = (id) => {
            const dlg = document.getElementById(id);
            if (!dlg) return;
            if (typeof dlg.close === 'function') dlg.close();
            else dlg.removeAttribute('open');
        };

        const btnC = document.getElementById('btn-nova-contrapartida');
        if (btnC) btnC.addEventListener('click', () => abrirModal('modal-contrapartida'));
        const btnPre = document.getElementById('btn-precarregar-contrapartidas');
        if (btnPre) {
            btnPre.addEventListener('click', async () => {
                const rede = (estado.sessao && estado.sessao.rede) || (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
                const token = localStorage.getItem('cgt_token');
                const headers = token ? { Authorization: 'Bearer ' + token } : {};
                const ex = estado.exercicio || new Date().getFullYear();
                btnPre.disabled = true;
                try {
                    const res = await fetch(`/api/orcamento/${encodeURIComponent(rede)}/contrapartidas/pre-carregar?exercicio=${encodeURIComponent(ex)}`, {
                        method: 'POST',
                        headers,
                    });
                    if (!res.ok) throw new Error('Falha ao pré-carregar contrapartidas.');
                    await carregar();
                } finally {
                    btnPre.disabled = false;
                }
            });
        }
        const btnF = document.getElementById('btn-nova-fap');
        if (btnF) btnF.addEventListener('click', () => abrirModal('modal-fap'));

        document.querySelectorAll('[data-modal-fechar]').forEach(btn => {
            btn.addEventListener('click', () => fecharModal(btn.getAttribute('data-modal-fechar')));
        });

        const formC = document.getElementById('form-contrapartida');
        if (formC) {
            formC.addEventListener('submit', async (ev) => {
                ev.preventDefault();
                const rede = (estado.sessao && estado.sessao.rede) || (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
                const token = localStorage.getItem('cgt_token');
                const headers = token ? { Authorization: 'Bearer ' + token } : {};
                const st = document.getElementById('contrapartida-status');

                let arquivoId = null;
                const fileEl = formC.elements.arquivo;
                if (fileEl && fileEl.files && fileEl.files.length > 0) {
                    const fd = new FormData();
                    fd.append('file', fileEl.files[0]);
                    fd.append('rede', rede);
                    fd.append('categoria', 'contrapartidas');
                    const upRes = await fetch('/api/upload', { method: 'POST', headers, body: fd });
                    if (!upRes.ok) {
                        if (st) { st.style.display = 'block'; st.textContent = 'Falha ao enviar arquivo comprobatório.'; }
                        return;
                    }
                    const upData = await upRes.json();
                    arquivoId = upData.id || null;
                }

                const payload = {
                    ies: formC.elements.ies.value,
                    codigo_contrapartida: formC.elements.tipo.value,
                    descricao: formC.elements.descricao.value.trim(),
                    valor_estimado: parseFloat(formC.elements.valor_estimado.value || '0'),
                    exercicio: parseInt(formC.elements.exercicio.value, 10),
                    responsavel: formC.elements.responsavel.value.trim() || null,
                    status: formC.elements.status.value,
                    comprovacao: formC.elements.comprovacao.value.trim() || null,
                    arquivo_id: arquivoId,
                };
                const res = await fetch(`/api/orcamento/${encodeURIComponent(rede)}/contrapartidas`, {
                    method: 'POST',
                    headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
                    body: JSON.stringify(payload),
                });
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    if (st) { st.style.display = 'block'; st.textContent = err.detail || 'Erro ao salvar contrapartida.'; }
                    return;
                }
                formC.reset();
                fecharModal('modal-contrapartida');
                await recarregar();
            });
        }

        const formF = document.getElementById('form-fap');
        if (formF) {
            formF.addEventListener('submit', async (ev) => {
                ev.preventDefault();
                const rede = (estado.sessao && estado.sessao.rede) || (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
                const token = localStorage.getItem('cgt_token');
                const headers = token ? { Authorization: 'Bearer ' + token } : {};
                const st = document.getElementById('fap-status');

                const itensStr = String(formF.elements.itens_fomentados.value || '');
                const payload = {
                    fap: formF.elements.fap.value.trim(),
                    ies_beneficiaria: formF.elements.ies_beneficiaria.value,
                    itens_fomentados: itensStr ? itensStr.split(',').map(s => s.trim()).filter(Boolean) : [],
                    valor_estimado: parseFloat(formF.elements.valor_estimado.value || '0'),
                    valor_repassado: parseFloat(formF.elements.valor_repassado.value || '0'),
                    valor_executado: parseFloat(formF.elements.valor_executado.value || '0'),
                    exercicio: parseInt(formF.elements.exercicio.value, 10),
                    status: formF.elements.status.value,
                };
                const res = await fetch(`/api/orcamento/${encodeURIComponent(rede)}/faps`, {
                    method: 'POST',
                    headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
                    body: JSON.stringify(payload),
                });
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    if (st) { st.style.display = 'block'; st.textContent = err.detail || 'Erro ao salvar aporte FAP.'; }
                    return;
                }
                formF.reset();
                fecharModal('modal-fap');
                await recarregar();
            });
        }

        const pane2 = document.getElementById('orc-tab-pane-2');
        if (pane2) {
            pane2.addEventListener('click', async (ev) => {
                const btnDelC = ev.target.closest('[data-del-contrapartida]');
                const btnDelF = ev.target.closest('[data-del-fap]');
                const id = (btnDelC && btnDelC.dataset.delContrapartida) || (btnDelF && btnDelF.dataset.delFap);
                if (!id || !window.confirm('Remover este registro?')) return;
                const rede = (estado.sessao && estado.sessao.rede) || (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
                const token = localStorage.getItem('cgt_token');
                const headers = token ? { Authorization: 'Bearer ' + token } : {};
                const rota = btnDelC ? 'contrapartidas' : 'faps';
                const res = await fetch(`/api/orcamento/${encodeURIComponent(rede)}/${rota}/${encodeURIComponent(id)}`, {
                    method: 'DELETE',
                    headers,
                });
                if (res.ok) await recarregar();
            });
        }
    }

    if (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.aoMudar === 'function') {
        window.CGT_FILTROS_GLOBAIS.aoMudar(function () { recarregar(); });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
