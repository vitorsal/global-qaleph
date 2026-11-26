
(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);
    const { carregar, esc, carregando, fmtMoeda } = window.CGT;

    const COLECOES = ['orcamento', 'pedidos', 'projetos', 'diagnostico', 'repasses'];

    const estado = { dados: {}, exercicio: '', fonte: '', rubrica: '', sessao: null,
                     filtroTocado: false,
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

    function rubricasDoOrcamento() {
        return [...new Set((estado.dados.orcamento || [])
            .map(l => l.rubrica || l.natureza_despesa).filter(Boolean).map(String))].sort();
    }

    function anosDoOrcamento() {
        return [...new Set((estado.dados.orcamento || [])
            .map(l => l.exercicio).filter(Boolean).map(String))].sort();
    }

    function renderAviso(linhas, aprovado) {
        const aviso = document.getElementById('orc-aviso');
        if (!aviso) return;
        const solicitado = linhas.reduce((s2, l) => s2 + num(l.solicitado), 0);
        if (solicitado > 0 && aprovado > 0 && aprovado < solicitado) {
            const corte = Math.round(((solicitado - aprovado) / solicitado) * 100);
            aviso.innerHTML = '<i class="fi fi-rr-triangle-warning" aria-hidden="true"></i> '
                + esc(tr('Aprovado %{corte}% abaixo do solicitado neste recorte. Redução de orçamento obriga readequação do Plano de Ação.', { corte }));
            aviso.hidden = false;
        } else {
            aviso.hidden = true;
        }
    }

    // A tela mostra "Onde está o dinheiro" + "Visão plurianual"; aqui só o aviso
    // de corte (aprovado < solicitado) e a visão plurianual.
    function renderVisao() {
        const linhas = linhasDoExercicio();
        renderAviso(linhas, linhas.reduce((s2, l) => s2 + num(l.aprovado), 0));
        renderDuplicidades();
        renderFluxo();
        renderVisualizacoesMan93();
    }

    // Mesma linha (exercício, escopo, tema/IES, rubrica, fonte) com o mesmo valor
    // lançada mais de uma vez — em geral um "salvar" que criou registro novo.
    function duplicidades() {
        const grupos = new Map();
        (estado.dados.orcamento || []).forEach(l => {
            const k = chavesDaLinha(l);
            const ehTema = String(l.escopo || l.nivel || '') === 'tema' || (!!k.tema && !k.ies);
            const chave = [l.exercicio, ehTema ? 'tema' : 'ies', ehTema ? k.tema : k.ies,
                           l.rubrica || l.natureza_despesa || '', l.fonte || 'capes', num(l.aprovado).toFixed(2)].join('|');
            if (!grupos.has(chave)) grupos.set(chave, []);
            grupos.get(chave).push(l);
        });
        return [...grupos.values()].filter(g => g.length > 1 && num(g[0].aprovado) > 0).map(g => {
            const k = chavesDaLinha(g[0]);
            return {
                linhas: g,
                exercicio: g[0].exercicio,
                quem: k.tema || k.ies || tr('Rede'),
                rubrica: rotuloRubrica(g[0].rubrica || g[0].natureza_despesa),
                valor: num(g[0].aprovado),
                excesso: num(g[0].aprovado) * (g.length - 1),
                onde: g.map(l => chavesDaLinha(l).ies || tr('sem IES')),
            };
        });
    }

    function renderDuplicidades() {
        const host = document.getElementById('orc-dup');
        if (!host) return;
        const ds = duplicidades();
        if (!ds.length) { host.hidden = true; host.innerHTML = ''; return; }
        const excesso = ds.reduce((s2, d) => s2 + d.excesso, 0);
        const anos = [...new Set(ds.map(d => d.exercicio))].sort().join(', ');
        const itens = ds.map(d => tr('%{quem} · %{rubrica} · %{ex} aparece %{n} vezes (%{onde}), %{valor} cada', {
            quem: d.quem,
            rubrica: d.rubrica,
            ex: String(d.exercicio),
            n: d.linhas.length,
            onde: d.onde.join(', '),
            valor: fmtMoeda(d.valor),
        }));
        const base = (window.CGT_ROTAS && window.CGT_ROTAS.base) ? window.CGT_ROTAS.base() : '../';
        host.hidden = false;
        host.innerHTML = '<span class="gv-dot gv-dot--aviso" aria-hidden="true"></span>'
            + '<div class="orc2-faixa-txt">'
              + '<h2 class="gv-tit">'
              + esc(ds.length === 1
                  ? tr('Lançamento em duplicidade no rateio de %{anos}', { anos })
                  : tr('%{n} lançamentos em duplicidade no rateio de %{anos}', { n: ds.length, anos }))
              + '</h2>'
              + '<p class="gv-sub">' + esc(tr('%{itens}. São %{excesso} a mais no total do projeto.', {
                  itens: itens.join('; '),
                  excesso: fmtMoeda(excesso),
              })) + '</p>'
            + '</div>'
            + '<a class="gv-btn" href="' + esc(base) + 'estrutura/?aba=2">' + esc(tr('Revisar lançamentos')) + '</a>';
    }

    function anoDoRepasse(r) {
        return String(r.ano || String(r.data_repasse || r.vigencia_inicio || '').slice(0, 4) || '');
    }

    function renderFluxo() {
        const host = document.getElementById('orc-fluxo');
        if (!host) return;
        const ex = estado.exercicio;
        const anos = anosDoOrcamento();
        const orcado = linhasDoExercicio().reduce((s2, l) => s2 + num(l.aprovado), 0);
        const projeto = (estado.dados.orcamento || []).filter(passaFiltros).reduce((s2, l) => s2 + num(l.aprovado), 0);
        const tot = agregarOndeEsta('rubrica').reduce((t, a) => {
            t.reservado += a.reservado; t.executado += a.executado; return t;
        }, { reservado: 0, executado: 0 });
        const reps = (estado.dados.repasses || []).filter(r => !ex || anoDoRepasse(r) === ex);
        const repassado = reps.reduce((s2, r) => s2 + num(r.valor_repassado || r.valor_liquido || r.valor_bruto), 0);
        const TIPO_INSTR = { ted: 'TED', auxpe: 'AUXPE', convenio: tr('convênio') };
        const detRep = reps.length === 1
            ? tr('1 %{tipo}%{ies}%{proc}', {
                tipo: TIPO_INSTR[reps[0].tipo_instrumento] || tr('repasse'),
                ies: reps[0].ies ? tr(' à %{ies}', { ies: reps[0].ies }) : '',
                proc: reps[0].numero_processo ? ' · ' + reps[0].numero_processo : '',
            })
            : (reps.length ? tr('%{n} repasses', { n: reps.length }) : tr('nenhum repasse registrado'));
        const curta = v => v >= 1e6
            ? tr('R$ %{v} mi', { v: (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) })
            : fmtMoeda(v);
        const pct = (v, de) => de > 0 ? Math.round(v / de * 100) : 0;
        const passos = [
            { rot: tr('Orçado'), val: curta(orcado),
              det: ex && projeto ? tr('%{pct}% dos %{total} do projeto', { pct: pct(orcado, projeto), total: curta(projeto) }) : tr('todos os exercícios') },
            { rot: tr('Repassado'), val: curta(repassado), det: detRep },
            { rot: tr('Reservado'), val: curta(tot.reservado), det: tot.reservado ? tr('em pedidos aprovados') : tr('nenhum pedido aprovado') },
            { rot: tr('Executado'), val: curta(tot.executado), det: tot.executado ? tr('%{pct}% do orçado', { pct: pct(tot.executado, orcado) }) : tr('nenhuma despesa lançada') },
        ];
        const pExe = orcado ? Math.min(100, tot.executado / orcado * 100) : 0;
        const pRes = orcado ? Math.min(100 - pExe, tot.reservado / orcado * 100) : 0;
        host.innerHTML = '<div class="gv-head">'
              + '<div><h2 class="gv-tit">' + esc(tr('Do aprovado ao executado')) + '</h2>'
              + '<p class="gv-sub">' + esc(ex ? tr('Exercício %{ex}', { ex }) : tr('Todos os exercícios'))
              + esc(estado.fonte === 'capes' ? tr(' · só CAPES') : (estado.fonte === 'outras' ? tr(' · outras fontes') : '')) + '</p></div>'
              + '<div class="orc2-seg" role="group" aria-label="' + esc(tr('Exercício')) + '">'
                + anos.concat(['']).map(a => '<button type="button" data-orc-ex="' + esc(a) + '" aria-pressed="' + (a === ex) + '"'
                  + (a === ex ? ' class="on"' : '') + '>' + esc(a || tr('Todos')) + '</button>').join('')
              + '</div>'
            + '</div>'
            + '<ol class="orc2-fluxo">' + passos.map(p => '<li><span class="orc2-lbl">' + esc(p.rot) + '</span>'
              + '<span class="orc2-val">' + esc(p.val) + '</span><span class="orc2-det">' + esc(p.det) + '</span></li>').join('') + '</ol>'
            + '<div class="orc2-uso" role="img" aria-label="' + esc(tr('Uso do orçado: %{exe}% executado, %{res}% reservado', { exe: Math.round(pExe), res: Math.round(pRes) })) + '">'
              + '<span class="orc2-uso-exe" data-style-w="' + pExe.toFixed(2) + '%"></span>'
              + '<span class="orc2-uso-res" data-style-w="' + pRes.toFixed(2) + '%"></span>'
            + '</div>'
            + '<div class="orc2-legenda" aria-hidden="true"><span><span class="orc2-uso-exe"></span>' + esc(tr('Executado')) + '</span>'
            + '<span><span class="orc2-uso-res"></span>' + esc(tr('Reservado')) + '</span><span><span class="orc2-uso-livre"></span>' + esc(tr('Livre')) + '</span></div>';
        if (!host.dataset.ok) {
            host.dataset.ok = '1';
            host.addEventListener('click', ev => {
                const b = ev.target.closest('[data-orc-ex]');
                if (!b) return;
                estado.exercicio = b.getAttribute('data-orc-ex');
                estado.filtroTocado = true;
                const sel = document.getElementById('filtro-exercicio');
                if (sel) sel.value = estado.exercicio;
                atualizarBotaoFiltros();
                renderVisao();
                renderPorIes();
            });
        }
    }

    function renderVisualizacoesMan93() {
        const linhas = (estado.dados.orcamento || []).filter(passaFiltros);

        // 1. Rede: Ano × Rubrica (todos os exercícios — é a visão plurianual).
        const hostRede = document.getElementById('orc-chart-rede');
        if (hostRede) {
            const mapaAnoRub = new Map();
            const rubsSet = new Set();
            linhas.forEach(l => {
                const ano = String(l.exercicio || tr('Sem ano'));
                const rub = rotuloRubrica(l.rubrica || l.natureza_despesa || 'outras');
                rubsSet.add(rub);
                if (!mapaAnoRub.has(ano)) mapaAnoRub.set(ano, new Map());
                const m = mapaAnoRub.get(ano);
                m.set(rub, (m.get(rub) || 0) + num(l.aprovado));
            });
            const anos = [...mapaAnoRub.keys()].sort();
            const rubs = [...rubsSet].sort((a, b) => a.localeCompare(b, 'pt-BR'));
            if (!anos.length) {
                hostRede.innerHTML = '<div class="ioc-loading-box">' + esc(tr('Nenhum lançamento orçamentário para exibir por ano × rubrica.')) + '</div>';
            } else {
                const totRub = {};
                let totGeral = 0;
                const linhasHTML = anos.map(a => {
                    let totAno = 0;
                    const cels = rubs.map(r => {
                        const v = mapaAnoRub.get(a).get(r) || 0;
                        totAno += v; totRub[r] = (totRub[r] || 0) + v;
                        return '<td class="tb-num">' + esc(v ? fmtMoeda(v) : '—') + '</td>';
                    }).join('');
                    totGeral += totAno;
                    const comp = totAno > 0 ? rubs.map((r, ri) => {
                        const v = mapaAnoRub.get(a).get(r) || 0;
                        return v ? '<span class="orc2-comp-' + (ri % 4) + '" data-style-w="' + (v / totAno * 100).toFixed(2) + '%" title="' + esc(r + ': ' + Math.round(v / totAno * 100) + '%') + '"></span>' : '';
                    }).join('') : '';
                    const aria = rubs.map(r => r + ' ' + Math.round((mapaAnoRub.get(a).get(r) || 0) / (totAno || 1) * 100) + '%').join(', ');
                    return '<tr' + (a === estado.exercicio ? ' class="orc-plu-atual"' : '') + '><td><strong>' + esc(a) + '</strong></td>'
                        + cels + '<td class="tb-num"><strong>' + esc(fmtMoeda(totAno)) + '</strong></td>'
                        + '<td><span class="orc2-comp" role="img" aria-label="' + esc(a + ': ' + aria) + '">' + comp + '</span></td></tr>';
                }).join('');
                hostRede.innerHTML = '<div class="tb-wrap"><table class="tb-tabela">'
                    + '<thead><tr><th>' + esc(tr('Ano')) + '</th>' + rubs.map(r => '<th class="tb-num">' + esc(r) + '</th>').join('')
                    + '<th class="tb-num">' + esc(tr('Total')) + '</th><th class="orc2-comp-col">' + esc(tr('Composição')) + '</th></tr></thead>'
                    + '<tbody>' + linhasHTML + '</tbody>'
                    + '<tfoot><tr><td>' + esc(tr('Total')) + '</td>' + rubs.map(r => '<td class="tb-num">' + esc(fmtMoeda(totRub[r] || 0)) + '</td>').join('')
                    + '<td class="tb-num">' + esc(fmtMoeda(totGeral)) + '</td><td></td></tr></tfoot>'
                    + '</table></div>'
                    + '<div class="orc2-legenda" aria-hidden="true">' + rubs.map((r, ri) =>
                        '<span><span class="orc2-comp-' + (ri % 4) + '"></span>' + esc(r) + '</span>').join('') + '</div>';
            }
        }

        // 2. Comitê Gestor: IES x Ano
        const hostComite = document.getElementById('orc-chart-comite-gestor');
        if (hostComite) {
            const mapaIes = new Map();
            const anosSet = new Set();
            linhas.forEach(l => {
                const ies = String(l.ies || l.instituicao_id || tr('Rede')).trim();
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
                hostComite.innerHTML = '<div class="ioc-loading-box">' + esc(tr('Nenhum dado por IES × exercício disponível.')) + '</div>';
            } else {
                hostComite.innerHTML = '<div class="tb-wrap"><table class="tb-tabela">'
                    + '<thead><tr><th>' + esc(tr('IES')) + '</th>' + anos.map(a => '<th class="tb-num">' + esc(a) + '</th>').join('') + '<th class="tb-num">' + esc(tr('Total')) + '</th></tr></thead>'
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
                const tema = String(l.tema || l.nome || l.tema_id || tr('Tema')).trim();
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
                hostTemas.innerHTML = '<div class="ioc-loading-box">' + esc(tr('Nenhum orçamento alocado por tema/projeto ainda.')) + '</div>';
            } else {
                hostTemas.innerHTML = '<div class="tb-wrap"><table class="tb-tabela">'
                    + '<thead><tr><th>' + esc(tr('Tema / Projeto')) + '</th>' + anos.map(a => '<th class="tb-num">' + esc(a) + '</th>').join('') + '<th class="tb-num">' + esc(tr('Total')) + '</th></tr></thead>'
                    + '<tbody>' + listaTemas.map(([tema, d]) =>
                        '<tr><td><strong>' + esc(tema) + '</strong></td>'
                        + anos.map(a => '<td class="tb-num">' + esc(d.porAno[a] ? fmtMoeda(d.porAno[a]) : '—') + '</td>').join('')
                        + '<td class="tb-num"><strong>' + esc(fmtMoeda(d.total)) + '</strong></td></tr>'
                    ).join('') + '</tbody></table></div>';
            }
        }
    }

    const PEDIDO_VALE = new Set([
        'aprovado', 'prest_pendente', 'prest_em_analise', 'prest_pendencia', 'prest_aprovada',
    ]);

    const FAIXAS = [
        { k: 'aprovado',    rot: tr('Pedido e aprovado') },
        { k: 'executado',   rot: tr('Executado') },
        { k: 'prestado',    rot: tr('Prestado contas') },
        { k: 'sem_prestar', rot: tr('Sem prestar contas') },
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

    const ehDaRede = (x) => !!x && x.nivel === 'comite_gestor';
    const RUBRICA_NOME = {
        missoes_trabalho: tr('Missões de Trabalho'),
        acoes_institucionais: tr('Ações Institucionais'),
        manutencao_projetos: tr('Manutenção de Projetos'),
        bolsas: tr('Bolsas'),
        bolsas_mobilidade: tr('Bolsas de Mobilidade'),
    };
    const nomeRubrica = (r) => RUBRICA_NOME[String(r || '')]
        || String(r || '').replace(/_/g, ' ') || tr('Sem rubrica');

    // Cada vista reparte o MESMO total (o do cartão-resumo):
    //   • Por IES   — Comitê Gestor (sem tema nem IES) + cada IES (inclusive a
    //                 parte de tema que ela executa) + temas sem IES definida;
    //   • Por tema  — cada tema + "Sem tema" (Comitê Gestor e instituições);
    //   • Por rubrica.
    const CG_ROTULO = tr('Comitê Gestor');
    const TEMA_SEM_IES = tr('Temas sem IES definida');
    const SEM_TEMA = tr('Sem tema');
    const SEM_IES = new Set(['', 'comite_gestor', 'geral', 'rede']);

    function chavesDaLinha(l) {
        const iesCru = String(l.ies || l.instituicao_id || '').trim();
        const ies = SEM_IES.has(iesCru.toLowerCase()) ? '' : iesCru;
        const nivel = String(l.nivel || '');
        let tema = String(l.tema || '').trim();
        if (!tema && (nivel === 'tema' || nivel === 'projeto')) tema = String(l.tema_id || tr('Tema sem nome'));
        return { ies, tema };
    }

    function grupoDe(vista, ies, tema, ehCg) {
        if (vista === 'tema') return tema ? { tipo: 'tema', nome: tema } : { tipo: 'resto', nome: SEM_TEMA };
        if (ies) return { tipo: 'ies', nome: ies };
        if (tema && !ehCg) return { tipo: 'resto', nome: TEMA_SEM_IES };
        return { tipo: 'cg', nome: CG_ROTULO };
    }

    function rotuloRubrica(r) {
        const key = String(r || '').toLowerCase().replace(/[\s-]+/g, '_');
        return LABEL_RUBRICA_DISPLAY[key] || nomeRubrica(r);
    }

    function agregarOndeEsta(vista) {
        const ex = estado.exercicio;
        const hoje = hojeISO();
        const mapa = new Map();
        const pega = (tipo, nome) => {
            const k = tipo + '|' + nome;
            if (!mapa.has(k)) {
                mapa.set(k, { tipo, nome, orcado: 0, execLancado: 0, execPedido: 0,
                              reservado: 0, semPrestar: 0, vencido: 0 });
            }
            return mapa.get(k);
        };

        linhasDoExercicio().forEach(l => {
            let a;
            if (vista === 'rubrica') {
                a = pega('rubrica', rotuloRubrica(l.rubrica || l.natureza_despesa || 'sem rubrica'));
            } else {
                const k = chavesDaLinha(l);
                const g = grupoDe(vista, k.ies, k.tema, false);
                a = (vista === 'ies' && g.nome === TEMA_SEM_IES) ? pega('tema_rede', k.tema) : pega(g.tipo, g.nome);
            }
            a.orcado += num(l.aprovado);
            a.execLancado += num(l.executado);
        });
        if (vista === 'ies') pega('cg', CG_ROTULO);

        const projetos = {};
        (estado.dados.projetos || []).forEach(pr => { projetos[pr.id] = pr; });
        (estado.dados.pedidos || []).forEach(p => {
            if (!p || !PEDIDO_VALE.has(p.status)) return;
            if (!passaFiltros(p)) return;
            const per = periodoDeUso(p);
            if (ex && !noExercicio(p, per, ex)) return;
            let a;
            if (vista === 'rubrica') {
                a = pega('rubrica', rotuloRubrica(p.rubrica || p.natureza_despesa || 'sem rubrica'));
            } else {
                const pr = p.projeto_id ? projetos[p.projeto_id] : null;
                const tema = String(p.tema || (pr && pr.tema) || '').trim();
                const iesCru = String(p.ies || (pr && pr.ies) || '').trim();
                const ies = SEM_IES.has(iesCru.toLowerCase()) ? '' : iesCru;
                const g = grupoDe(vista, ies, ehDaRede(p) ? '' : tema, ehDaRede(p));
                a = (vista === 'ies' && g.nome === TEMA_SEM_IES) ? pega('tema_rede', tema) : pega(g.tipo, g.nome);
            }
            const v = num(p.valor);
            const faixa = faixaDoPedido(p, per, hoje);
            if (faixa === 'aprovado') a.reservado += v;
            else a.execPedido += v;
            if (faixa === 'sem_prestar') {
                a.semPrestar += v;
                if (p.prazo_prestacao && hoje > p.prazo_prestacao) a.vencido += v;
            }
        });

        const ordemTipo = { cg: 0, ies: 1, tema: 1, rubrica: 1, tema_rede: 2, resto: 2 };
        return [...mapa.values()].map(a => {
            const executado = Math.max(a.execLancado, a.execPedido);
            return Object.assign(a, { executado, livre: a.orcado - executado - a.reservado });
        }).sort((x, y) => (ordemTipo[x.tipo] - ordemTipo[y.tipo])
            || (y.orcado - x.orcado) || x.nome.localeCompare(y.nome));
    }

    const VISTAS_ONDE = [
        { k: 'ies', rot: tr('Por IES'), col: tr('Instituição') },
        { k: 'tema', rot: tr('Por tema'), col: tr('Tema') },
        { k: 'rubrica', rot: tr('Por rubrica'), col: tr('Rubrica') },
    ];
    const NOTA_GRUPO = {
        [CG_ROTULO]: tr('sem tema nem IES'),
        [TEMA_SEM_IES]: tr('orçamento de tema ainda sem instituição executora'),
        [SEM_TEMA]: tr('Comitê Gestor e instituições'),
    };

    function renderPorIes() {
        const host = document.getElementById('orc-ifes');
        if (!host) return;
        const vista = VISTAS_ONDE.some(v => v.k === estado.ondeVista) ? estado.ondeVista : 'ies';
        const vistaInfo = VISTAS_ONDE.find(v => v.k === vista);
        const ex = estado.exercicio;

        const cab = '<div class="tb-cab"><div class="tb-cab-tit">'
            + '<h3>' + esc(tr('Onde está o dinheiro')) + '</h3>'
            + '<span class="tb-contagem">' + esc(ex ? tr('exercício %{ex}', { ex }) : tr('todos os exercícios')) + '</span>'
            + '</div><div class="tb-cab-acoes">'
              + '<div class="ioc-metrica-switch" role="tablist" aria-label="' + esc(tr('Agrupar por')) + '">'
                + VISTAS_ONDE.map(v => '<button type="button" class="ioc-switch-btn' + (vista === v.k ? ' active' : '') + '" role="tab"'
                  + ' aria-selected="' + (vista === v.k) + '" data-orc-onde="' + v.k + '">' + esc(v.rot) + '</button>').join('')
              + '</div>'
            + '</div></div>';

        if (!host.dataset.ondeOk) {
            host.dataset.ondeOk = '1';
            host.addEventListener('click', ev => {
                const b = ev.target.closest('[data-orc-onde]');
                if (!b) return;
                estado.ondeVista = b.getAttribute('data-orc-onde');
                renderPorIes();
            });
        }

        const linhas = agregarOndeEsta(vista);
        const comValor = linhas.filter(a => a.orcado || a.reservado || a.executado);
        if (!comValor.length) {
            host.innerHTML = cab + '<p class="cgt-sem-registro"><i class="fi fi-rr-folder-open" aria-hidden="true"></i><span>'
                + esc(ex ? tr('Nenhuma linha orçamentária ou pedido aprovado em %{ex}.', { ex })
                         : tr('Nenhuma linha orçamentária ou pedido aprovado.'))
                + '</span></p>';
            return;
        }

        const tot = linhas.reduce((t, a) => {
            t.orcado += a.orcado; t.reservado += a.reservado; t.executado += a.executado; t.livre += a.livre;
            return t;
        }, { orcado: 0, reservado: 0, executado: 0, livre: 0 });
        const moeda = v => (v ? esc(fmtMoeda(v)) : '<span class="orc-oe-zero">—</span>');
        const uso = a => {
            const usado = a.executado + a.reservado;
            if (!(a.orcado > 0)) return usado > 0 ? '<span class="orc-oe-sem">' + esc(tr('sem orçamento')) + '</span>' : '';
            if (!usado) return '<span class="orc-oe-sem">' + esc(tr('sem execução')) + '</span>';
            const p = (usado / a.orcado) * 100;
            const larg = Math.min(100, p);
            const cls = p > 100 ? ' orc-oe-uso-estouro' : '';
            return '<div class="orc-oe-uso' + cls + '"><span class="orc-oe-uso-barra" aria-hidden="true"><span data-style-w="'
                + larg.toFixed(2) + '%"></span></span><span class="orc-oe-uso-num">'
                + p.toLocaleString('pt-BR', { maximumFractionDigits: p > 0 && p < 1 ? 1 : 0 }) + '%</span></div>';
        };

        const linhaOnde = a => {
            const vazio = !(a.orcado || a.reservado || a.executado);
            const selo = a.vencido > 0
                ? ' <span class="tb-badge tb-danger">' + esc(tr('%{v} vencidos', { v: fmtMoeda(a.vencido) })) + '</span>'
                : (a.semPrestar > 0 ? ' <span class="tb-badge tb-alerta">' + esc(tr('%{v} a prestar', { v: fmtMoeda(a.semPrestar) })) + '</span>' : '');
            return '<tr class="' + (vazio ? 'orc-oe-vazia' : '') + '">'
                + '<td><span class="orc-oe-nome">' + esc(a.nome) + '</span>'
                  + (NOTA_GRUPO[a.nome] && (a.tipo === 'cg' || a.tipo === 'resto')
                      ? '<span class="orc-oe-tipo">' + esc(NOTA_GRUPO[a.nome]) + '</span>' : '')
                  + selo
                  + (vazio ? '<span class="orc-oe-sem">' + esc(tr(' · nenhum valor lançado')) + '</span>' : '')
                + '</td>'
                + '<td class="tb-num">' + moeda(a.orcado) + '</td>'
                + '<td class="tb-num">' + moeda(a.reservado) + '</td>'
                + '<td class="tb-num">' + moeda(a.executado) + '</td>'
                + '<td class="tb-num' + (a.livre < 0 ? ' orc-oe-neg' : '') + '">' + (a.livre ? esc(fmtMoeda(a.livre)) : '<span class="orc-oe-zero">—</span>') + '</td>'
                + '<td class="orc-oe-col-uso">' + uso(a) + '</td>'
              + '</tr>';
        };
        const grupoTr = rot => '<tr class="orc2-grupo"><td colspan="6">' + esc(rot) + '</td></tr>';
        let corpo;
        let notaCg = '';
        if (vista === 'ies') {
            const cg = linhas.filter(a => a.tipo === 'cg');
            const ies = linhas.filter(a => a.tipo === 'ies');
            const temasRede = linhas.filter(a => a.tipo === 'tema_rede');
            const cgVazio = cg.every(a => !(a.orcado || a.reservado || a.executado));
            if (cgVazio && cg.length) notaCg = ex ? tr('Comitê Gestor: nenhum valor lançado em %{ex}.', { ex }) : tr('Comitê Gestor: nenhum valor lançado.');
            corpo = (cgVazio ? '' : grupoTr(tr('Comitê Gestor · sem tema nem IES')) + cg.map(linhaOnde).join(''))
                + (ies.length ? grupoTr(tr('Instituições')) + ies.map(linhaOnde).join('') : '')
                + (temasRede.length ? grupoTr(tr('Temas · orçamento executado pela rede, sem IES atribuída')) + temasRede.map(linhaOnde).join('') : '');
        } else {
            corpo = linhas.map(linhaOnde).join('');
        }

        host.innerHTML = cab
            + '<div class="tb-wrap"><table class="tb-tabela orc-oe-tabela">'
              + '<thead><tr>'
                + '<th>' + esc(vistaInfo.col) + '</th>'
                + '<th class="tb-num">' + esc(tr('Orçado')) + '</th>'
                + '<th class="tb-num">' + esc(tr('Reservado')) + '</th>'
                + '<th class="tb-num">' + esc(tr('Executado')) + '</th>'
                + '<th class="tb-num">' + esc(tr('Livre')) + '</th>'
                + '<th class="orc-oe-col-uso">' + esc(tr('Uso')) + '</th>'
              + '</tr></thead>'
              + '<tbody>' + corpo + '</tbody>'
              + '<tfoot><tr>'
                + '<td>' + esc(tr('Total')) + '</td>'
                + '<td class="tb-num">' + esc(fmtMoeda(tot.orcado)) + '</td>'
                + '<td class="tb-num">' + esc(fmtMoeda(tot.reservado)) + '</td>'
                + '<td class="tb-num">' + esc(fmtMoeda(tot.executado)) + '</td>'
                + '<td class="tb-num' + (tot.livre < 0 ? ' orc-oe-neg' : '') + '">' + esc(fmtMoeda(tot.livre)) + '</td>'
                + '<td class="orc-oe-col-uso">' + uso(tot) + '</td>'
              + '</tr></tfoot>'
            + '</table></div>'
            + (notaCg ? '<p class="orc2-nota">' + esc(notaCg) + '</p>' : '');
    }

    function renderUsoCartao() {
        const host = document.getElementById('orc-uso-cartao');
        if (!host) return;
        const uc = estado.usoCartao;
        if (!uc || (!uc.total_registros && !(estado.dados.despesas || []).length)) {
            host.hidden = true;
            host.innerHTML = '';
            return;
        }
        host.hidden = false;
        const limSaqMes = uc.excede_limite_saques_mes;
        const limBolMes = uc.excede_limite_boletos_mes;
        const limSaqDia = uc.excede_limite_saques_dia;
        const maxSaqDia = Number(uc.max_saques_dia || 0);
        const temAlerta = limSaqMes || limBolMes || limSaqDia;
        const itens = Array.isArray(uc.itens) ? uc.itens.slice(0, 8) : [];

        host.innerHTML = '<div class="tb-cab"><div class="tb-cab-tit">'
            + '<h3>' + esc(tr('Uso do Cartão BB Pesquisa/CAPES (Limites Manual AUXPE)')) + '</h3>'
            + '<span class="tb-contagem">' + esc(tr('%{n} registro(s) diário(s)', { n: uc.total_registros || 0 })) + '</span>'
            + '</div><span class="tb-badge ' + (temAlerta ? 'tb-danger' : 'tb-ok') + '">'
            + esc(temAlerta ? tr('Limite excedido') : tr('Dentro dos limites')) + '</span></div>'
            + '<div class="gv-pills mb-2">'
              + '<span class="gv-pill"><span class="gv-dot ' + (limSaqDia ? 'gv-dot--critico' : 'gv-dot--ok') + '"></span>'
                + esc(tr('Saques/dia (máx. 5):')) + ' <strong>' + maxSaqDia + ' / 5</strong>'
                + (limSaqDia ? ' · ' + esc(tr('excede_limite_saques_dia')) : '') + '</span>'
              + '<span class="gv-pill"><span class="gv-dot ' + (limSaqMes ? 'gv-dot--critico' : 'gv-dot--ok') + '"></span>'
                + esc(tr('Saques no mês (teto R$ 40.000):')) + ' <strong>' + esc(fmtMoeda(uc.maior_valor_saques_mes || 0)) + '</strong>'
                + (limSaqMes ? ' · ' + esc(tr('excede_limite_saques_mes')) : '') + '</span>'
              + '<span class="gv-pill"><span class="gv-dot ' + (limBolMes ? 'gv-dot--critico' : 'gv-dot--ok') + '"></span>'
                + esc(tr('Boletos/GRU no mês (teto R$ 120.000):')) + ' <strong>' + esc(fmtMoeda(uc.maior_valor_boletos_mes || 0)) + '</strong>'
                + (limBolMes ? ' · ' + esc(tr('excede_limite_boletos_mes')) : '') + '</span>'
            + '</div>'
            + (itens.length
                ? '<div class="tb-wrap"><table class="tb-tabela"><thead><tr>'
                    + '<th>' + esc(tr('Data')) + '</th>'
                    + '<th class="tb-num">' + esc(tr('Saques/dia')) + '</th>'
                    + '<th class="tb-num">' + esc(tr('Saques dia (R$)')) + '</th>'
                    + '<th class="tb-num">' + esc(tr('Saques mês (R$)')) + '</th>'
                    + '<th class="tb-num">' + esc(tr('Boletos mês (R$)')) + '</th>'
                    + '<th>' + esc(tr('Alertas')) + '</th>'
                  + '</tr></thead><tbody>'
                  + itens.map(it => {
                      const flags = [];
                      if (it.excede_limite_saques_dia) flags.push('> 5 saques/dia');
                      if (it.excede_limite_saques_mes) flags.push('Saques > R$ 40 mil/mês');
                      if (it.excede_limite_boletos_mes) flags.push('Boletos > R$ 120 mil/mês');
                      if (it.excede_limite_ted_dia) flags.push('TED > R$ 20 mil/dia');
                      return '<tr>'
                          + '<td>' + esc(String(it.data_despesa || '').slice(0, 10)) + '</td>'
                          + '<td class="tb-num">' + esc(String(it.qtd_saques_dia || 0)) + ' / 5</td>'
                          + '<td class="tb-num">' + esc(fmtMoeda(it.valor_saques_dia || 0)) + '</td>'
                          + '<td class="tb-num">' + esc(fmtMoeda(it.valor_saques_mes || 0)) + '</td>'
                          + '<td class="tb-num">' + esc(fmtMoeda(it.valor_boletos_mes || 0)) + '</td>'
                          + '<td>' + (flags.length ? '<span class="tb-badge tb-danger">' + esc(flags.join(' · ')) + '</span>' : '<span class="tb-badge tb-ok">' + esc(tr('Regular')) + '</span>') + '</td>'
                        + '</tr>';
                  }).join('')
                  + '</tbody></table></div>'
                : '');
    }

    function renderEquidadeEExecucaoIes() {
        const host = document.getElementById('orc-equidade-ies');
        if (!host) return;
        const eq = Array.isArray(estado.equidadePpg) ? estado.equidadePpg : [];
        const exIes = Array.isArray(estado.execucaoIes) ? estado.execucaoIes : [];
        if (!eq.length && !exIes.length) {
            host.hidden = true;
            host.innerHTML = '';
            return;
        }
        const mapaExec = new Map();
        exIes.forEach(r => { if (r && r.ies) mapaExec.set(String(r.ies).toUpperCase(), r); });
        const linhas = (eq.length ? eq : exIes).map(item => {
            const sigla = String(item.ies || '');
            const ex = mapaExec.get(sigla.toUpperCase()) || {};
            const papel = item.papel || ex.papel || 'associada';
            const qtdPpgs = item.qtd_ppgs != null ? item.qtd_ppgs : (item.total_ppgs || 0);
            const aprovado = item.orcamento_aprovado != null ? item.orcamento_aprovado : (ex.orcamento_aprovado || 0);
            const executado = item.orcamento_executado != null ? item.orcamento_executado : (ex.orcamento_executado || 0);
            const aprovPpg = item.aprovado_por_ppg != null ? item.aprovado_por_ppg : 0;
            const execPpg = item.executado_por_ppg != null ? item.executado_por_ppg : 0;
            return {
                ies: sigla,
                papel,
                qtd_ppgs: Number(qtdPpgs || 0),
                aprovado: Number(aprovado || 0),
                executado: Number(executado || 0),
                aprovado_por_ppg: Number(aprovPpg || 0),
                executado_por_ppg: Number(execPpg || 0),
                cp_total: Number(ex.total_contrapartidas || 0),
                cp_ok: Number(ex.contrapartidas_cumpridas || 0),
                fap_est: Number(ex.total_fap_estimado || 0),
                fap_exec: Number(ex.total_fap_executado || 0),
            };
        });
        host.hidden = false;
        host.innerHTML = '<div class="tb-cab"><div class="tb-cab-tit">'
            + '<h3>' + esc(tr('Equidade ponderada por PPG e execução analítica por IES')) + '</h3>'
            + '<span class="tb-contagem">' + esc(tr('Edital 12.1.11 / Anexo II 3.2.1 · %{n} IES', { n: linhas.length })) + '</span>'
            + '</div></div>'
            + '<div class="tb-wrap"><table class="tb-tabela"><thead><tr>'
              + '<th>' + esc(tr('IES')) + '</th>'
              + '<th>' + esc(tr('Papel')) + '</th>'
              + '<th class="tb-num">' + esc(tr('PPGs')) + '</th>'
              + '<th class="tb-num">' + esc(tr('Aprovado / PPG')) + '</th>'
              + '<th class="tb-num">' + esc(tr('Executado / PPG')) + '</th>'
              + '<th class="tb-num">' + esc(tr('Aprovado total')) + '</th>'
              + '<th class="tb-num">' + esc(tr('Executado total')) + '</th>'
              + '<th class="tb-num">' + esc(tr('Contrapartidas')) + '</th>'
              + '<th class="tb-num">' + esc(tr('FAPs (Exec./Est.)')) + '</th>'
            + '</tr></thead><tbody>'
            + linhas.map(l => '<tr>'
                + '<td><strong>' + esc(l.ies) + '</strong></td>'
                + '<td><span class="tb-badge ' + (String(l.papel).toLowerCase() === 'coordenadora' ? 'tb-ok' : 'tb-neutro') + '">' + esc(l.papel) + '</span></td>'
                + '<td class="tb-num">' + esc(String(l.qtd_ppgs)) + '</td>'
                + '<td class="tb-num">' + esc(fmtMoeda(l.aprovado_por_ppg)) + '</td>'
                + '<td class="tb-num">' + esc(fmtMoeda(l.executado_por_ppg)) + '</td>'
                + '<td class="tb-num">' + esc(fmtMoeda(l.aprovado)) + '</td>'
                + '<td class="tb-num">' + esc(fmtMoeda(l.executado)) + '</td>'
                + '<td class="tb-num">' + esc(l.cp_ok + ' / ' + l.cp_total) + '</td>'
                + '<td class="tb-num">' + esc(fmtMoeda(l.fap_exec)) + ' / ' + esc(fmtMoeda(l.fap_est)) + '</td>'
              + '</tr>').join('')
            + '</tbody></table></div>';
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
                    badge.setAttribute('aria-label', count === 1 ? tr('1 filtro ativo') : tr('%{n} filtros ativos', { n: count }));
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

        if (!navLeft.querySelector('.cf-tabs-sep')) {
            const sep = document.createElement('span');
            sep.className = 'nav-sep cf-tabs-sep';
            sep.setAttribute('aria-hidden', 'true');
            navLeft.appendChild(sep);
        }

        const nav = document.createElement('nav');
        nav.className = 'ioc-tabs-nav cf-topbar-tabs';
        nav.id = 'orc-tabs-nav';
        nav.setAttribute('role', 'tablist');
        nav.innerHTML =
            '<button type="button" class="ioc-tab-btn active" id="orc-tab-btn-0"'
            + ' role="tab" aria-selected="true" data-tab="0">' + esc(tr('Rubricas')) + '</button>'
            + '<button type="button" class="ioc-tab-btn" id="orc-tab-btn-1"'
            + ' role="tab" aria-selected="false" data-tab="1">'
            + esc(tr('Pedidos')) + ' <span class="ioc-tab-count" id="orc-tab-count-pedidos">0</span>'
            + '</button>'
            + '<button type="button" class="ioc-tab-btn" id="orc-tab-btn-2"'
            + ' role="tab" aria-selected="false" data-tab="2">'
            + esc(tr('Contrapartidas & FAPs')) + ' <span class="ioc-tab-count" id="orc-tab-count-contrapartidas">0</span>'
            + '</button>';
        navLeft.appendChild(nav);
    }

    function injetarBotaoToggle() {
        window.CGT_FILTROS_GLOBAIS?.criarBotaoToggle({
            id: 'orc-filtros-toggle',
            controls: 'orc-filtros-bar',
            onClick: () => { estado.filtroAberto = !estado.filtroAberto; atualizarBotaoFiltros(); },
        });
    }

    function renderFiltro() {
        const sel = document.getElementById('filtro-exercicio');
        if (!sel) return;
        const anos = anosDoOrcamento();

        if (!estado.exercicio && !estado.filtroTocado) {
            const atual = hojeISO().slice(0, 4);
            if (anos.indexOf(atual) >= 0) estado.exercicio = atual;
        }
        sel.innerHTML = '<option value="">' + esc(tr('Todos os exercícios')) + '</option>'
            + anos.map(a => '<option value="' + esc(a) + '">' + esc(a) + '</option>').join('');
        sel.value = estado.exercicio;
        sel.disabled = !anos.length;

        const selR = document.getElementById('filtro-rubrica');
        if (selR) {
            const rubs = rubricasDoOrcamento();
            selR.innerHTML = '<option value="">' + esc(tr('Todas as rubricas')) + '</option>'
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
        missoes: tr('Missões de Trabalho'),
        missoes_trabalho: tr('Missões de Trabalho'),
        bolsas: tr('Bolsas'),
        bolsa: tr('Bolsas'),
        bolsas_mobilidade: tr('Bolsas de Mobilidade'),
        custeio: tr('Manutenção de Projetos'),
        manutencao_projetos: tr('Manutenção de Projetos'),
        manutencao: tr('Manutenção de Projetos'),
        acoes_institucionais: tr('Ações Institucionais'),
        passagens: tr('Passagens'),
        diarias: tr('Diárias'),
        outras: tr('Outras'),
    };
    function badgeRubrica(raw) {
        const key = String(raw || '').toLowerCase().replace(/[\s-]+/g, '_');
        const label = LABEL_RUBRICA_DISPLAY[key] || nomeRubrica(raw) || (raw ? esc(raw) : tr('Outras'));
        return '<span class="tb-badge tb-neutro orc-badge-rubrica">' + esc(label) + '</span>';
    }

    function podeVerBeneficiarios() {
        const s = estado.sessao;
        return Boolean(s && (s.plataforma || s.papel === 'comite_administrativo' || s.papel === 'comite_gestor'));
    }

    function urlBeneficiarios() {
        const baseRede = (window.CGT_ROTAS && typeof window.CGT_ROTAS.base === 'function')
            ? window.CGT_ROTAS.base()
            : '../';
        return baseRede + 'beneficiarios/';
    }

    function sincronizarLinkBeneficiarios(secHist) {
        if (!secHist) return;
        const cab = secHist.querySelector('.tb-cab');
        if (!cab) return;
        const existente = document.getElementById('orc-link-beneficiarios');
        if (!podeVerBeneficiarios()) {
            if (existente && existente.parentElement && existente.parentElement.classList.contains('tb-cab-acoes')) {
                existente.parentElement.remove();
            } else if (existente) {
                existente.remove();
            }
            return;
        }
        let acoes = cab.querySelector('.tb-cab-acoes');
        if (!acoes) {
            acoes = document.createElement('div');
            acoes.className = 'tb-cab-acoes';
            cab.appendChild(acoes);
        }
        let link = existente;
        if (!link) {
            link = document.createElement('a');
            link.id = 'orc-link-beneficiarios';
            link.className = 'tb-btn';
            acoes.appendChild(link);
        }
        link.href = urlBeneficiarios();
        link.title = tr('Beneficiários');
        link.innerHTML = '<i class="fi fi-rr-users" aria-hidden="true"></i> ' + esc(tr('Beneficiários'));
    }

    function renderCentralPedidos() {
        const hostAguardando = document.getElementById('orc-ped-aguardando-conteudo');
        const hostHistorico = document.getElementById('orc-ped-historico-conteudo');
        const countAba = document.getElementById('orc-tab-count-pedidos');
        const countAguardando = document.getElementById('orc-ped-aguardando-count');
        const secAg = document.getElementById('orc-ped-aguardando-secao');
        const secHist = document.getElementById('orc-ped-historico-secao');
        const roteiroPed = document.getElementById('orc-ped-roteiro');
        if (!hostAguardando || !hostHistorico) return;

        sincronizarLinkBeneficiarios(secHist);

        const todos = estado.dados.pedidos || [];
        if (countAba) countAba.textContent = todos.length;

        if (!todos.length) {
            if (secAg) secAg.hidden = true;
            if (secHist) secHist.hidden = true;
            if (roteiroPed) {
                const podeBenef = podeVerBeneficiarios();
                roteiroPed.hidden = false;
                roteiroPed.innerHTML = '<div class="gv-onb">'
                    + '<h3 class="gv-onb-tit" id="orc-ped-rot-tit">' + esc(tr('Ainda não há pedidos cadastrados')) + '</h3>'
                    + '<p class="gv-onb-txt">' + esc(tr('As solicitações de custeio e indicações de bolsa passam por aprovação e acompanham a execução de cada rubrica.')) + '</p>'
                    + '<ol class="gv-etapas">'
                      + '<li class="gv-etapa">'
                        + '<span class="gv-etapa-num" aria-hidden="true">1</span>'
                        + '<div class="gv-etapa-txt"><strong>' + esc(tr('Solicitações de custeio')) + '</strong>'
                          + '<span>' + esc(tr('Registre pedidos de missões de trabalho, manutenção de projetos e demais despesas vinculadas às rubricas.')) + '</span></div>'
                        + '<button type="button" class="gv-btn gv-btn--primario" data-orc-ped-rot="pedido">' + esc(tr('Solicitação de custeio')) + '</button>'
                      + '</li>'
                      + '<li class="gv-etapa">'
                        + '<span class="gv-etapa-num" aria-hidden="true">2</span>'
                        + '<div class="gv-etapa-txt"><strong>' + esc(tr('Indicação de bolsas')) + '</strong>'
                          + '<span>' + esc(tr('Indique bolsistas no Brasil ou no exterior vinculados à rubrica de bolsas de mobilidade.')) + '</span></div>'
                        + (podeBenef
                          ? '<a class="gv-btn" id="orc-link-beneficiarios-rot" href="' + esc(urlBeneficiarios()) + '" title="' + esc(tr('Beneficiários')) + '"><i class="fi fi-rr-users" aria-hidden="true"></i> ' + esc(tr('Beneficiários')) + '</a>'
                          : '')
                        + '<button type="button" class="gv-btn" data-orc-ped-rot="bolsa">' + esc(tr('Indicar bolsista')) + '</button>'
                      + '</li>'
                    + '</ol></div>';
                roteiroPed.querySelectorAll('[data-orc-ped-rot]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const alvo = btn.getAttribute('data-orc-ped-rot') === 'bolsa' ? 'btn-nova-bolsa' : 'btn-novo-pedido';
                        const b = document.getElementById(alvo);
                        if (b) b.click();
                    });
                });
            }
            return;
        }

        if (roteiroPed) { roteiroPed.hidden = true; roteiroPed.innerHTML = ''; }
        if (secHist) secHist.hidden = false;

        const aguardando = todos.filter(p => {
            const st = String(p.status || 'enviado').toLowerCase();
            return st === 'enviado' || st === 'em_analise' || st === 'aguardando_aprovacao';
        });

        if (secAg) secAg.hidden = !aguardando.length;
        if (countAguardando) countAguardando.textContent = aguardando.length === 1 ? tr('1 pendente') : tr('%{n} pendentes', { n: aguardando.length });

        if (!aguardando.length) {
            hostAguardando.innerHTML = '<p class="cf-implant-vazio">' + esc(tr('Nenhum pedido aguardando aprovação.')) + '</p>';
        } else {
            const pode = podeAprovar();
            const linhasAg = aguardando.map(p => {
                const valorFmt = fmtMoeda(num(p.valor || p.valor_total));
                const itemTxt = p.item || p.objeto || tr('Solicitação de Recurso');
                const solicitante = p.solicitante_nome || p.solicitante || '—';
                const ies = p.ies || tr('Rede');
                const codigo = p.codigo || ('#' + p.id);
                const acoes = pode
                    ? '<div class="orc-ped-acoes">'
                      + '<button type="button" class="tb-btn tb-btn-secundario" data-detalhe="' + esc(p.id) + '" title="' + esc(tr('Ver detalhes')) + '">' + esc(tr('Detalhes')) + '</button>'
                      + '<button type="button" class="tb-btn tb-btn-secundario" data-rejeitar="' + esc(p.id) + '" title="' + esc(tr('Rejeitar ou devolver')) + '">' + esc(tr('Rejeitar')) + '</button>'
                      + '<button type="button" class="tb-btn tb-btn-cadastro" data-aprovar="' + esc(p.id) + '" title="' + esc(tr('Aprovar e liberar recursos')) + '">' + esc(tr('Aprovar')) + '</button>'
                      + '</div>'
                    : '<div class="orc-ped-acoes">'
                      + '<span class="tb-badge tb-alerta">' + esc(tr('Em análise')) + '</span>'
                      + '<button type="button" class="tb-btn tb-btn-secundario" data-detalhe="' + esc(p.id) + '" title="' + esc(tr('Ver detalhes')) + '">' + esc(tr('Detalhes')) + '</button>'
                      + '</div>';

                return '<tr>'
                    + '<td class="orc-ped-cod">' + esc(codigo) + '</td>'
                    + '<td><strong>' + esc(solicitante) + '</strong><span class="orc-ped-sub">' + esc(ies) + (p.projeto_nome ? ' · ' + esc(p.projeto_nome) : '') + '</span></td>'
                    + '<td>' + esc(itemTxt) + '<span class="orc-ped-sub">' + esc(rotuloRubrica(p.rubrica || 'outras')) + '</span></td>'
                    + '<td class="tb-num">' + esc(valorFmt) + '</td>'
                    + '<td><span class="orc-cp-desc">' + esc(p.justificativa || p.destino || '—') + '</span></td>'
                    + '<td class="tb-col-acao">' + acoes + '</td>'
                    + '</tr>';
            }).join('');

            hostAguardando.innerHTML = '<div class="tb-wrap"><table class="tb-tabela orc-ped-tabela">'
                + '<thead><tr><th>' + esc(tr('Código')) + '</th><th>' + esc(tr('Solicitante')) + '</th><th>' + esc(tr('Item')) + '</th><th class="tb-num">' + esc(tr('Valor')) + '</th><th>' + esc(tr('Justificativa')) + '</th><th class="tb-col-acao" aria-label="' + esc(tr('Ações')) + '"></th></tr></thead>'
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

        const countHist = document.getElementById('orc-ped-historico-count');
        if (countHist) countHist.textContent = processados.length === 1 ? tr('1 pedido') : tr('%{n} pedidos', { n: processados.length });

        if (!processados.length) {
            hostHistorico.innerHTML = '<p class="cf-implant-vazio">'
                + esc((estado.pedBusca || estado.pedStatus)
                    ? tr('Nenhum pedido encontrado para os filtros selecionados.')
                    : tr('Nenhum pedido processado ainda.'))
                + '</p>';
        } else {
            const badgeDeStatus = (st) => {
                const s = String(st || '').toLowerCase();
                if (s === 'aprovado') return '<span class="tb-badge tb-ok">' + esc(tr('Aprovado')) + '</span>';
                if (s === 'em_execucao') return '<span class="tb-badge tb-ok">' + esc(tr('Em execução')) + '</span>';
                if (s === 'prestacao_pendente') return '<span class="tb-badge tb-alerta">' + esc(tr('Prestação pendente')) + '</span>';
                if (s === 'concluido') return '<span class="tb-badge tb-neutro">' + esc(tr('Concluído')) + '</span>';
                if (s === 'rejeitado' || s === 'recusado' || s === 'devolvido') return '<span class="tb-badge tb-danger">' + esc(s === 'devolvido' ? tr('Devolvido') : tr('Rejeitado')) + '</span>';
                return '<span class="tb-badge tb-neutro">' + esc(st || tr('Processado')) + '</span>';
            };

            const linhasHist = processados.map(p => {
                const valorFmt = fmtMoeda(num(p.valor || p.valor_total));
                const devolvidoVal = num(p.valor_devolvido || p.devolvido || (String(p.status || '').toLowerCase() === 'devolvido' ? (p.valor || p.valor_total) : 0));
                const devolvidoFmt = devolvidoVal > 0 ? fmtMoeda(devolvidoVal) : '—';
                const itemTxt = p.item || p.objeto || tr('Solicitação de Recurso');
                const solicitante = p.solicitante_nome || p.solicitante || '—';
                const ies = p.ies || tr('Rede');
                const codigo = p.codigo || ('#' + p.id);
                const dataCriacao = p.criadoEm ? p.criadoEm.slice(0, 10).split('-').reverse().join('/') : (p.data_inicio || '—');

                return '<tr>'
                    + '<td class="orc-ped-cod">' + esc(codigo) + '</td>'
                    + '<td>' + esc(dataCriacao) + '</td>'
                    + '<td><strong>' + esc(solicitante) + '</strong><span class="orc-ped-sub">' + esc(ies) + '</span></td>'
                    + '<td>' + esc(itemTxt) + '<span class="orc-ped-sub">' + esc(rotuloRubrica(p.rubrica || 'outras')) + '</span></td>'
                    + '<td class="tb-num">' + esc(valorFmt) + '</td>'
                    + '<td class="tb-num' + (devolvidoVal > 0 ? ' orc-oe-neg' : '') + '">' + (devolvidoVal > 0 ? esc(devolvidoFmt) : '<span class="orc-oe-zero">—</span>') + '</td>'
                    + '<td>' + badgeDeStatus(p.status) + '</td>'
                    + '<td class="tb-col-acao">'
                      + '<button type="button" class="tb-btn tb-btn-secundario" data-detalhe="' + esc(p.id) + '" title="' + esc(tr('Ver dossiê do pedido')) + '">' + esc(tr('Detalhes')) + '</button>'
                    + '</td>'
                    + '</tr>';
            }).join('');

            hostHistorico.innerHTML = '<div class="tb-wrap"><table class="tb-tabela orc-ped-tabela">'
                + '<thead><tr><th>' + esc(tr('Código')) + '</th><th>' + esc(tr('Data')) + '</th><th>' + esc(tr('Solicitante')) + '</th><th>' + esc(tr('Item')) + '</th><th class="tb-num">' + esc(tr('Valor')) + '</th><th class="tb-num">' + esc(tr('Devolvido')) + '</th><th>' + esc(tr('Status')) + '</th><th class="tb-col-acao" aria-label="' + esc(tr('Ações')) + '"></th></tr></thead>'
                + '<tbody>' + linhasHist + '</tbody></table></div>';
        }
    }

    async function aprovarPedido(id) {
        if (!confirm(tr('Deseja realmente aprovar este pedido de gasto/cota?'))) return;
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || (window.CGT && window.CGT.REDE) || '';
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
                throw new Error(errJson.detail || tr('Falha ao aprovar pedido.'));
            }
            await recarregar();
        } catch (e) {
            alert(tr('Erro ao aprovar pedido: %{msg}', { msg: e.message || e }));
        }
    }

    async function rejeitarPedido(id) {
        const motivo = prompt(tr('Informe o motivo / justificativa da rejeição ou devolução:'));
        if (motivo === null) return;
        if (!motivo.trim()) {
            alert(tr('É obrigatório informar uma justificativa para a rejeição.'));
            return;
        }
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || (window.CGT && window.CGT.REDE) || '';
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
                throw new Error(errJson.detail || tr('Falha ao rejeitar pedido.'));
            }
            await recarregar();
        } catch (e) {
            alert(tr('Erro ao rejeitar pedido: %{msg}', { msg: e.message || e }));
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
                +   '<h2 class="cp-painel-titulo">' + esc(tr('Pedido %{codigo}', { codigo })) + '</h2>'
                +   '<p class="cp-painel-subtitulo">' + esc(p.ies || tr('Rede'))
                +     (p.item ? ' · ' + esc(p.item) : '') + '</p>'
                + '</div>'
                + '<button type="button" id="btn-fechar-painel" class="cp-painel-close" aria-label="' + esc(tr('Fechar painel')) + '">'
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
                '<div class="orc-det-corpo">'

                + '<div class="orc-det-topo">'
                +   '<span class="orc-det-rotulo">' + esc(tr('Valor solicitado')) + '</span>'
                +   '<b class="orc-det-valor-total">' + esc(valorFmt) + '</b>'
                + '</div>'

                + '<div class="orc-det-grade">'
                +   '<div><span class="orc-det-rotulo">' + esc(tr('Solicitante')) + '</span>'
                +     '<p class="orc-det-val orc-det-val--strong">' + esc(p.solicitante_nome || p.solicitante || '—') + '</p></div>'
                +   '<div><span class="orc-det-rotulo">' + esc(tr('IFES / Rede')) + '</span>'
                +     '<p class="orc-det-val">' + esc(p.ies || tr('Rede')) + '</p></div>'
                +   '<div><span class="orc-det-rotulo">' + esc(tr('Rubrica')) + '</span>'
                +     '<p class="orc-det-val">' + rubricaLabel + '</p></div>'
                +   '<div><span class="orc-det-rotulo">' + esc(tr('Status')) + '</span>'
                +     '<p class="orc-det-val">' + statusBadge + '</p></div>'
                +   (p.projeto_nome || p.projeto_id
                        ? '<div class="col-span-full"><span class="orc-det-rotulo">' + esc(tr('Projeto / Tema')) + '</span>'
                          + '<p class="orc-det-val">' + esc(p.projeto_nome || p.projeto_id) + '</p></div>'
                        : '')
                + '</div>'

                + (p.justificativa
                    ? '<div><span class="orc-det-rotulo">' + esc(tr('Justificativa')) + '</span>'
                      + '<p class="orc-det-justificativa">'
                      + esc(p.justificativa) + '</p></div>'
                    : '')

                + (p.motivo_rejeicao
                    ? '<div class="orc-det-rejeicao">'
                      + '<span class="orc-det-rejeicao-tit">' + esc(tr('Motivo da Rejeição')) + '</span>'
                      + '<p class="orc-det-rejeicao-txt">' + esc(p.motivo_rejeicao) + '</p></div>'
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
        const temOrc = (estado.dados.orcamento || []).length > 0;
        const temPed = (estado.dados.pedidos || []).length > 0;
        const semDados = !temOrc && !temPed;

        const antigo = document.getElementById('orc-vazio');
        if (antigo) antigo.remove();

        ['orc-aviso', 'orc-dup', 'orc-fluxo', 'orc-ifes', 'orc-uso-cartao', 'orc-equidade-ies', 'orc-vis-secao', 'orc-blocos'].forEach(id => {
            const n = document.getElementById(id);
            if (!n) return;
            if (semDados) {
                n.dataset.orcOculto = '1';
                n.hidden = true;
            } else if (n.dataset.orcOculto) {
                delete n.dataset.orcOculto;
                if (id !== 'orc-aviso' && id !== 'orc-dup') n.hidden = false;
            }
        });

        const roteiro = document.getElementById('orc-roteiro');
        if (!roteiro) return;
        if (!semDados) {
            roteiro.hidden = true;
            roteiro.innerHTML = '';
            return;
        }

        const baseRede = (window.CGT_ROTAS && window.CGT_ROTAS.base) ? window.CGT_ROTAS.base() : '/';
        const checkSvg = '<svg class="gv-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
        const etapas = [
            {
                feita: temOrc,
                titulo: tr('Envelopes orçamentários e rateio'),
                detalhe: tr('Cadastre os valores aprovados por fonte, exercício e rubrica em Estrutura da Rede, com rateio por IES ou tema.'),
                acao: (prim) => '<a class="gv-btn' + (prim ? ' gv-btn--primario' : '') + '" href="' + esc(baseRede + 'estrutura/?aba=2') + '">'
                    + esc(temOrc ? tr('Revisar orçamento') : tr('Cadastrar orçamento')) + '</a>',
            },
            {
                feita: temPed,
                titulo: tr('Solicitações de custeio'),
                detalhe: tr('Registre pedidos de missões de trabalho, manutenção de projetos e demais despesas vinculadas às rubricas.'),
                acao: (prim) => '<button type="button" class="gv-btn' + (prim ? ' gv-btn--primario' : '') + '" data-orc-rot="pedido">'
                    + esc(tr('Solicitação de custeio')) + '</button>',
            },
            {
                feita: false,
                titulo: tr('Indicação de bolsas'),
                detalhe: tr('Indique bolsistas no Brasil ou no exterior vinculados à rubrica de bolsas de mobilidade.'),
                acao: (prim) => '<button type="button" class="gv-btn' + (prim ? ' gv-btn--primario' : '') + '" data-orc-rot="bolsa">'
                    + esc(tr('Indicar bolsista')) + '</button>',
            },
        ];
        const feitas = etapas.filter(e => e.feita).length;
        const proxima = etapas.findIndex(e => !e.feita);

        roteiro.hidden = false;
        roteiro.innerHTML = '<div class="gv-onb">'
            + '<h3 class="gv-onb-tit" id="orc-rot-tit">' + esc(tr('Ainda não há orçamento nem solicitações lançadas')) + '</h3>'
            + '<p class="gv-onb-txt">' + esc(tr('Configure os envelopes orçamentários aprovados pela CAPES para acompanhar o rateio por IES, as reservas em pedidos e a execução financeira.')) + '</p>'
            + '<div class="gv-onb-prog grid-3-eq" role="img" aria-label="' + esc(tr('%{feitas} de 3 etapas concluídas', { feitas })) + '">'
            + etapas.map(e => '<span class="' + (e.feita ? 'on' : '') + '"></span>').join('')
            + '</div>'
            + '<ol class="gv-etapas">'
            + etapas.map((e, i) => '<li class="gv-etapa">'
                + (e.feita
                    ? '<span class="gv-etapa-num gv-etapa-num--ok" role="img" aria-label="' + esc(tr('Concluída')) + '">' + checkSvg + '</span>'
                    : '<span class="gv-etapa-num" aria-hidden="true">' + (i + 1) + '</span>')
                + '<div class="gv-etapa-txt"><strong>' + esc(e.titulo) + '</strong><span>' + esc(e.detalhe) + '</span></div>'
                + e.acao(i === proxima)
                + '</li>').join('')
            + '</ol></div>';
        roteiro.querySelectorAll('[data-orc-rot]').forEach(btn => {
            btn.addEventListener('click', () => {
                const alvo = btn.getAttribute('data-orc-rot') === 'bolsa' ? 'btn-nova-bolsa' : 'btn-novo-pedido';
                const b = document.getElementById(alvo);
                if (b) b.click();
            });
        });
    }

    async function recarregar() {
        atualizarBotaoFiltros();
        carregando(document.getElementById('orc-ifes'), tr('Carregando…'));
        estado.sessao = await window.CGT.sessao();

        const rede = (estado.sessao && estado.sessao.rede) || (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
        const token = localStorage.getItem('cgt_token');
        const headers = token ? { Authorization: 'Bearer ' + token } : {};
        const fetchJson = (url) => fetch(url, { headers }).then(r => (r.ok ? r.json() : [])).catch(() => []);

        const qs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
            ? window.CGT_FILTROS_GLOBAIS.queryString()
            : '';

        const [res, contrapartidas, faps, resumoFinanceiro, resumoContrapartidas, usoCartao, equidadePpg, execucaoIes] = await Promise.all([
            Promise.all(COLECOES.map(c => carregar(c).catch(() => []))),
            rede ? fetchJson(`/api/orcamento/${encodeURIComponent(rede)}/contrapartidas${qs}`) : Promise.resolve([]),
            rede ? fetchJson(`/api/orcamento/${encodeURIComponent(rede)}/faps${qs}`) : Promise.resolve([]),
            rede ? fetchJson(`/api/orcamento/${encodeURIComponent(rede)}/resumo${qs}`) : Promise.resolve(null),
            rede ? fetchJson(`/api/orcamento/${encodeURIComponent(rede)}/contrapartidas/resumo-gaia${qs}`) : Promise.resolve(null),
            rede ? fetchJson(`/api/orcamento/${encodeURIComponent(rede)}/uso-cartao`) : Promise.resolve(null),
            rede ? fetchJson(`/api/indicadores/${encodeURIComponent(rede)}/equidade-ppg`) : Promise.resolve([]),
            rede ? fetchJson(`/api/orcamento/${encodeURIComponent(rede)}/execucao-financeira-ies${qs}`) : Promise.resolve([]),
        ]);
        COLECOES.forEach((c, i) => { estado.dados[c] = res[i] || []; });
        estado.contrapartidas = Array.isArray(contrapartidas) ? contrapartidas : [];
        estado.faps = Array.isArray(faps) ? faps : [];
        estado.resumoFinanceiro = resumoFinanceiro || null;
        estado.resumoContrapartidasGaia = resumoContrapartidas || null;
        estado.usoCartao = (usoCartao && typeof usoCartao === 'object' && !Array.isArray(usoCartao)) ? usoCartao : null;
        estado.equidadePpg = Array.isArray(equidadePpg) ? equidadePpg : [];
        estado.execucaoIes = Array.isArray(execucaoIes) ? execucaoIes : [];
        const badgeCf = document.getElementById('orc-tab-count-contrapartidas');
        if (badgeCf) badgeCf.textContent = String(estado.contrapartidas.length + estado.faps.length);
        if (estado.abaAtiva === 2) renderContrapartidasEFaps();
        estado.dados.orcamento = (estado.dados.orcamento || []).filter(l => l.ativa !== false);

        renderFiltro();
        renderVisao();
        renderPorIes();
        renderUsoCartao();
        renderEquidadeEExecucaoIes();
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

        const HASH_ABAS = ['rubricas', 'pedidos', 'contrapartidas'];
        function alternarAba(idx) {
            estado.abaAtiva = idx;
            try {
                const novoHash = idx ? '#' + HASH_ABAS[idx] : '';
                if (window.location.hash !== novoHash) {
                    history.replaceState(null, '', window.location.pathname + window.location.search + novoHash);
                }
            } catch (_) {}
            [tab0, tab1, tab2].forEach((t, i) => {
                if (!t) return;
                t.classList.toggle('active', idx === i);
                t.setAttribute('aria-selected', idx === i ? 'true' : 'false');
            });
            if (pane0) pane0.classList.toggle('is-hidden', idx !== 0);
            if (pane1) pane1.classList.toggle('is-hidden', idx !== 1);
            if (pane2) pane2.classList.toggle('is-hidden', idx !== 2);
            if (idx === 1) renderCentralPedidos();
            if (idx === 2) renderContrapartidasEFaps();
        }

        if (tab0) tab0.addEventListener('click', () => alternarAba(0));
        if (tab1) tab1.addEventListener('click', () => alternarAba(1));
        if (tab2) tab2.addEventListener('click', () => alternarAba(2));
        const abaDoHash = HASH_ABAS.indexOf(String(window.location.hash || '').replace('#', ''));
        if (abaDoHash > 0) alternarAba(abaDoHash);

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
            btnNovo.title     = tr('Cadastrar nova solicitação de custeio (missões ou manutenção)');
            btnNovo.innerHTML = '<i class="fi fi-rr-plus" aria-hidden="true"></i> ' + esc(tr('Solicitação de Custeio'));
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
            btnBolsa.title     = tr('Indicar bolsista (Brasil ou Exterior)');
            btnBolsa.innerHTML = '<i class="fi fi-rr-graduation-cap" aria-hidden="true"></i> ' + esc(tr('Indicação de Bolsa'));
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
                        atualizarBotaoFiltros();
                renderVisao();
                renderPorIes();
            });
        }

        ['filtro-fonte', 'filtro-rubrica'].forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('change', e => {
                if (id === 'filtro-fonte') estado.fonte = e.target.value;
                else estado.rubrica = e.target.value;
                        atualizarBotaoFiltros();
                renderVisao();
                renderPorIes();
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

    const COMPROMISSOS = [
        { cod: 'I_ATIVIDADES_LETIVAS_INT', num: 'I', rot: tr('Atividades letivas internacionais') },
        { cod: 'II_PAGINAS_PPG_IDIOMAS', num: 'II', rot: tr('Páginas dos PPGs em outros idiomas') },
        { cod: 'III_TREINAMENTO_CAPACITACAO', num: 'III', rot: tr('Treinamento e capacitação') },
        { cod: 'IV_ACOLHIMENTO_VISITANTES', num: 'IV', rot: tr('Acolhimento a visitantes') },
        { cod: 'V_COMPARTILHAMENTO_IDIOMAS', num: 'V', rot: tr('Compartilhamento linguístico') },
        { cod: 'VI_MANUTENCAO_INSTITUCIONAL', num: 'VI', rot: tr('Manutenção institucional') },
        { cod: 'VII_ASSINATURAS_ANUIDADES', num: 'VII', rot: tr('Assinaturas e anuidades') },
        { cod: 'VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS', num: 'VIII', rot: tr('Locação de equipamentos') },
    ];
    const ALIAS_COMPROMISSO = {
        II_PAGINAS_PPG_LE: 'II_PAGINAS_PPG_IDIOMAS',
        III_CAPACITACAO_EQUIPE: 'III_TREINAMENTO_CAPACITACAO',
    };
    const OBRIGATORIAS = COMPROMISSOS.slice(0, 5).map(c => c.cod);
    const codCompromisso = (c) => {
        const cru = String((c && (c.codigo_contrapartida || c.tipo)) || '').trim().toUpperCase();
        return ALIAS_COMPROMISSO[cru] || cru;
    };
    const compromissoDe = (cod) => COMPROMISSOS.find(x => x.cod === cod);
    const STATUS_CP = {
        ofertada: { rot: tr('Ofertada'), cls: 'tb-neutro' },
        em_execucao: { rot: tr('Em execução'), cls: 'tb-alerta' },
        cumprida: { rot: tr('Cumprida'), cls: 'tb-ok' },
        nao_cumprida: { rot: tr('Não cumprida'), cls: 'tb-danger' },
    };
    const STATUS_FAP = {
        negociacao: { rot: tr('Em negociação'), cls: 'tb-alerta' },
        vigente: { rot: tr('Vigente'), cls: 'tb-ok' },
        encerrado: { rot: tr('Encerrado'), cls: 'tb-neutro' },
    };
    const badgeStatus = (mapa, st) => {
        const m = mapa[String(st || '')] || { rot: String(st || '—').replace(/_/g, ' '), cls: 'tb-neutro' };
        return '<span class="tb-badge ' + m.cls + '">' + esc(m.rot) + '</span>';
    };
    const CP_POR_PAGINA = 10;

    function menuAcoesHTML(attrEditar, attrRemover, rotulo) {
        return '<div class="tb-dropdown-wrap">'
            + '<button type="button" class="tb-dropdown-btn" data-cp-menu aria-haspopup="true" aria-expanded="false" title="' + esc(tr('Opções')) + '" aria-label="' + esc(rotulo) + '">'
              + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
            + '</button>'
            + '<div class="tb-dropdown-menu" role="menu" hidden>'
              + '<button type="button" class="tb-dropdown-item" role="menuitem" ' + attrEditar + '>'
                + '<i class="fi fi-rr-pencil" aria-hidden="true"></i> ' + esc(tr('Editar')) + '</button>'
              + '<button type="button" class="tb-dropdown-item tb-dropdown-item-danger" role="menuitem" ' + attrRemover + '>'
                + '<i class="fi fi-rr-trash" aria-hidden="true"></i> ' + esc(tr('Remover')) + '</button>'
            + '</div>'
          + '</div>';
    }

    // Contrapartida é cadastrada/editada no formulário A4 (redes/cadastro.html).
    function abrirContrapartidaA4(id) {
        const rede = (estado.sessao && estado.sessao.rede) || (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
        const retorno = window.location.pathname + window.location.search + '#contrapartidas';
        const params = new URLSearchParams({ rede: rede, colecao: 'contrapartidas', retorno: retorno });
        if (id) params.set('id', String(id));
        window.location.href = '/redes/cadastro.html?' + params.toString();
    }

    function fecharMenusCp() {
        document.querySelectorAll('#orc-tab-pane-2 .tb-dropdown-menu:not([hidden])').forEach(m => {
            m.hidden = true;
            const t = m.parentElement && m.parentElement.querySelector('[data-cp-menu]');
            if (t) t.setAttribute('aria-expanded', 'false');
        });
    }

    function renderContrapartidasEFaps() {
        const cList = estado.contrapartidas || [];
        const fList = estado.faps || [];
        if (!estado.cpFiltro) estado.cpFiltro = { ies: '', cod: '', status: '', pagina: 1 };
        const filtro = estado.cpFiltro;
        const secCp = document.getElementById('orc-contrapartidas-secao');
        const secFap = document.getElementById('orc-faps-secao');
        const roteiroCp = document.getElementById('orc-cp-roteiro');

        // Cobertura das obrigatórias (5 por IES) no exercício corrente da lista.
        const iesRede = obterIesRede();
        const exCob = Number(estado.exercicio) || Math.max(0, ...cList.map(c => Number(c.exercicio) || 0)) || new Date().getFullYear();
        const temPar = new Set(cList.filter(c => Number(c.exercicio) === exCob).map(c => c.ies + '|' + codCompromisso(c)));
        const faltando = [];
        iesRede.forEach(ies => OBRIGATORIAS.forEach(cod => {
            if (!temPar.has(ies + '|' + cod)) faltando.push({ ies, cod });
        }));

        if (!cList.length && !fList.length) {
            if (secCp) secCp.hidden = true;
            if (secFap) secFap.hidden = true;
            if (roteiroCp) {
                roteiroCp.hidden = false;
                roteiroCp.innerHTML = '<div class="gv-onb">'
                    + '<h3 class="gv-onb-tit" id="orc-cp-rot-tit">' + esc(tr('Ainda não há contrapartidas nem aportes de FAP registrados')) + '</h3>'
                    + '<p class="gv-onb-txt">' + esc(tr('Acompanhe os compromissos institucionais das IES previstos no edital e os aportes das Fundações de Amparo à Pesquisa.')) + '</p>'
                    + '<ol class="gv-etapas">'
                      + '<li class="gv-etapa">'
                        + '<span class="gv-etapa-num" aria-hidden="true">1</span>'
                        + '<div class="gv-etapa-txt"><strong>' + esc(tr('Contrapartidas institucionais das IES')) + '</strong>'
                          + '<span>' + esc(tr('Registre os compromissos obrigatórios e adicionais de cada IES no exercício, com comprovação e valor estimado.')) + '</span></div>'
                        + (faltando.length > 0
                            ? '<button type="button" class="gv-btn" data-orc-cp-rot="pre">' + esc(tr('Pré-carregar faltantes (%{n})', { n: faltando.length })) + '</button>'
                            : '')
                        + '<button type="button" class="gv-btn gv-btn--primario" data-orc-cp-rot="cp">' + esc(tr('Registrar contrapartida')) + '</button>'
                      + '</li>'
                      + '<li class="gv-etapa">'
                        + '<span class="gv-etapa-num" aria-hidden="true">2</span>'
                        + '<div class="gv-etapa-txt"><strong>' + esc(tr('Aportes das FAPs')) + '</strong>'
                          + '<span>' + esc(tr('Registre os aportes das Fundações de Amparo à Pesquisa vinculadas às IES, com valores estimados, repassados e executados.')) + '</span></div>'
                        + '<button type="button" class="gv-btn" data-orc-cp-rot="fap">' + esc(tr('Registrar aporte FAP')) + '</button>'
                      + '</li>'
                    + '</ol></div>';
                roteiroCp.querySelectorAll('[data-orc-cp-rot]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const a = btn.getAttribute('data-orc-cp-rot');
                        if (a === 'cp') abrirContrapartidaA4(null);
                        else if (a === 'pre') document.getElementById('btn-precarregar-contrapartidas')?.click();
                        else if (a === 'fap') document.getElementById('btn-nova-fap')?.click();
                    });
                });
            }
            return;
        }

        if (roteiroCp) { roteiroCp.hidden = true; roteiroCp.innerHTML = ''; }
        if (secCp) secCp.hidden = false;
        if (secFap) secFap.hidden = false;

        const cCount = document.getElementById('orc-contrapartidas-count');
        if (cCount) cCount.textContent = cList.length === 1 ? tr('1 registro') : tr('%{n} registros', { n: cList.length });
        const meta = iesRede.length * OBRIGATORIAS.length;
        const btnPre = document.getElementById('btn-precarregar-contrapartidas');
        if (btnPre) {
            btnPre.hidden = !(faltando.length > 0);
            btnPre.textContent = faltando.length === 1 ? tr('Pré-carregar 1 faltante') : tr('Pré-carregar %{n} faltantes', { n: faltando.length });
        }

        const cResumo = document.getElementById('orc-contrapartidas-resumo');
        if (cResumo) {
            const porStatus = {};
            cList.forEach(c => { porStatus[c.status] = (porStatus[c.status] || 0) + 1; });
            const totalC = cList.reduce((acc, x) => acc + (Number(x.valor_estimado) || 0), 0);
            const partes = Object.keys(STATUS_CP).filter(k => porStatus[k])
                .map(k => '<span>' + badgeStatus(STATUS_CP, k) + ' ' + porStatus[k] + '</span>');
            const faltaTxt = meta && faltando.length
                ? '<span class="orc-cp-falta"><i class="fi fi-rr-exclamation" aria-hidden="true"></i> '
                  + esc(tr('Faltam %{n} das %{meta} obrigatórias de %{ex}: %{lista}', {
                      n: faltando.length,
                      meta,
                      ex: exCob,
                      lista: faltando.slice(0, 6).map(f => f.ies + ' ' + (compromissoDe(f.cod) || {}).num).join(', ')
                          + (faltando.length > 6 ? '…' : ''),
                  })) + '</span>'
                : (meta ? '<span class="orc-cp-ok"><i class="fi fi-rr-check-circle" aria-hidden="true"></i> '
                          + esc(tr('%{meta} de %{meta} obrigatórias registradas em %{ex}', { meta, ex: exCob })) + '</span>' : '');
            const sit = (ies, cod) => {
                const c = cList.find(x => x.ies === ies && codCompromisso(x) === cod && Number(x.exercicio) === exCob);
                if (!c) return { cls: 'aviso', rot: tr('não registrada'), id: '' };
                if (c.status === 'cumprida' || c.arquivo_id) return { cls: 'ok', rot: tr('comprovada'), id: c.id };
                if (c.status === 'nao_cumprida') return { cls: 'critico', rot: tr('não cumprida'), id: c.id };
                return { cls: 'neutro', rot: tr('%{st}, sem comprovação', { st: (STATUS_CP[c.status] || { rot: tr('Ofertada') }).rot.toLowerCase() }), id: c.id };
            };
            const comprovadas = iesRede.reduce((n, ies) => n + OBRIGATORIAS.filter(cod => sit(ies, cod).cls === 'ok').length, 0);
            const matriz = iesRede.length ? '<div class="orc2-matriz-wrap"><table class="orc2-matriz">'
                + '<caption class="gv-sr">' + esc(tr('Compromissos obrigatórios por IES em %{ex}', { ex: exCob })) + '</caption>'
                + '<thead><tr><th scope="col">' + esc(tr('IES')) + '</th>' + OBRIGATORIAS.map(cod => {
                    const c = compromissoDe(cod);
                    return '<th scope="col" title="' + esc(c.rot) + '">' + esc(c.num) + '<span>' + esc(c.rot) + '</span></th>';
                }).join('') + '</tr></thead><tbody>'
                + iesRede.map(ies => '<tr><th scope="row">' + esc(ies) + '</th>' + OBRIGATORIAS.map(cod => {
                    const st = sit(ies, cod);
                    const c = compromissoDe(cod);
                    return '<td><button type="button" class="orc2-cel" data-cp-cel="' + esc(String(st.id)) + '"'
                        + ' aria-label="' + esc(ies + ', ' + c.num + ' ' + c.rot + ': ' + st.rot) + '" title="' + esc(st.rot) + '">'
                        + '<span class="gv-dot gv-dot--' + st.cls + '"></span></button></td>';
                }).join('') + '</tr>').join('')
                + '</tbody></table></div>'
                + '<div class="orc2-legenda orc2-legenda--esq" aria-hidden="true">'
                  + '<span><span class="gv-dot gv-dot--ok"></span>' + esc(tr('Comprovada')) + '</span>'
                  + '<span><span class="gv-dot gv-dot--neutro"></span>' + esc(tr('Ofertada, sem comprovação')) + '</span>'
                  + '<span><span class="gv-dot gv-dot--aviso"></span>' + esc(tr('Não registrada')) + '</span>'
                + '</div>' : '';
            const cSub = document.getElementById('orc-contrapartidas-count');
            if (cSub) {
                const registradas = meta - faltando.length;
                const compTxt = comprovadas
                    ? (comprovadas === 1 ? tr('1 comprovado') : tr('%{n} comprovados', { n: comprovadas }))
                    : tr('nenhum comprovado ainda');
                cSub.textContent = tr('%{reg} de %{meta} compromissos ofertados em %{ex} · %{comp}', {
                    reg: registradas, meta, ex: exCob, comp: compTxt,
                });
            }
            if (!cResumo.dataset.celOk) {
                cResumo.dataset.celOk = '1';
                cResumo.addEventListener('click', ev => {
                    const b = ev.target.closest('[data-cp-cel]');
                    if (b) abrirContrapartidaA4(b.getAttribute('data-cp-cel') || null);
                });
            }
            cResumo.innerHTML = (matriz || ('<div class="orc-cp-resumo">' + partes.join('') + faltaTxt + '</div>'))
                + (totalC > 0 ? '<p class="orc2-nota">' + tr('Valor estimado das contrapartidas: <b>%{v}</b>', { v: esc(fmtMoedaLocal(totalC)) }) + '</p>' : '');
        }

        const cHost = document.getElementById('orc-contrapartidas-conteudo');
        if (cHost) {
            if (!cList.length) {
                cHost.innerHTML = '<p class="cf-implant-vazio">' + esc(tr('Nenhuma contrapartida institucional registrada ainda.')) + '</p>';
            } else {
                const unicos = (fn) => Array.from(new Set(cList.map(fn).filter(Boolean)));
                const iesOpts = unicos(c => c.ies).sort();
                const codOpts = unicos(codCompromisso).sort((a, b) =>
                    COMPROMISSOS.findIndex(x => x.cod === a) - COMPROMISSOS.findIndex(x => x.cod === b));
                const stOpts = unicos(c => c.status);
                if (filtro.ies && !iesOpts.includes(filtro.ies)) filtro.ies = '';
                if (filtro.cod && !codOpts.includes(filtro.cod)) filtro.cod = '';
                if (filtro.status && !stOpts.includes(filtro.status)) filtro.status = '';
                const opt = (v, rot, atual) => '<option value="' + esc(v) + '"' + (v === atual ? ' selected' : '') + '>' + esc(rot) + '</option>';
                const mostraValor = cList.some(c => Number(c.valor_estimado) > 0);
                const mostraEx = new Set(cList.map(c => String(c.exercicio))).size > 1;
                const ncol = 5 + (mostraValor ? 1 : 0) + (mostraEx ? 1 : 0);

                const linhaHTML = (c) => {
                    const cod = codCompromisso(c);
                    const comp = compromissoDe(cod);
                    const id = esc(String(c.id));
                    const compr = c.arquivo_id
                        ? '<a class="tb-link" href="/api/files/' + encodeURIComponent(c.arquivo_id) + '" target="_blank" rel="noopener"><i class="fi fi-rr-clip" aria-hidden="true"></i> ' + esc(tr('Anexo')) + '</a>'
                        : (c.comprovacao ? '<span class="orc-cp-compr" title="' + esc(c.comprovacao) + '">' + esc(c.comprovacao) + '</span>' : '<span class="orc-oe-zero">—</span>');
                    return '<tr>'
                        + '<td class="orc-cp-col-comp">'
                          + (comp ? '<span class="orc-cp-num">' + esc(comp.num) + '</span>' + '<span class="orc-cp-comp-rot">' + esc(comp.rot) + '</span>'
                                  : '<span class="orc-cp-comp-rot">' + esc(cod || '—') + '</span>')
                        + '</td>'
                        + '<td><span class="tb-badge tb-neutro">' + esc(c.ies) + '</span></td>'
                        + '<td><span class="orc-cp-desc" title="' + esc(c.descricao || '') + '">' + esc(c.descricao || '—') + '</span></td>'
                        + (mostraEx ? '<td>' + esc(String(c.exercicio || '—')) + '</td>' : '')
                        + (mostraValor ? '<td class="tb-num">' + fmtMoedaLocal(c.valor_estimado) + '</td>' : '')
                        + '<td>' + badgeStatus(STATUS_CP, c.status) + '</td>'
                        + '<td class="orc-cp-col-compr">' + compr + '</td>'
                        + '<td class="tb-col-acao">' + menuAcoesHTML('data-edit-contrapartida="' + id + '"', 'data-del-contrapartida="' + id + '"', tr('Ações da contrapartida')) + '</td>'
                      + '</tr>';
                };

                const filtrados = cList.filter(c =>
                    (!filtro.ies || c.ies === filtro.ies)
                    && (!filtro.cod || codCompromisso(c) === filtro.cod)
                    && (!filtro.status || c.status === filtro.status))
                    .slice().sort((a, b) =>
                        (COMPROMISSOS.findIndex(x => x.cod === codCompromisso(a)) - COMPROMISSOS.findIndex(x => x.cod === codCompromisso(b)))
                        || String(a.ies).localeCompare(String(b.ies)));
                const total = filtrados.length;
                const totalPag = Math.max(1, Math.ceil(total / CP_POR_PAGINA));
                if (!(filtro.pagina >= 1)) filtro.pagina = 1;
                if (filtro.pagina > totalPag) filtro.pagina = totalPag;
                const ini = (filtro.pagina - 1) * CP_POR_PAGINA;
                const pagina = filtrados.slice(ini, ini + CP_POR_PAGINA);

                cHost.innerHTML = '<div class="tb-barra-linha">'
                    + '<select class="tb-filtro-select" data-cp-filtro="ies" aria-label="' + esc(tr('Filtrar por IES')) + '">'
                      + opt('', tr('Todas as IES'), filtro.ies) + iesOpts.map(v => opt(v, v, filtro.ies)).join('') + '</select>'
                    + '<select class="tb-filtro-select" data-cp-filtro="cod" aria-label="' + esc(tr('Filtrar por compromisso')) + '">'
                      + opt('', tr('Todos os compromissos'), filtro.cod)
                      + codOpts.map(v => { const k = compromissoDe(v); return opt(v, k ? k.num + ' · ' + k.rot : v, filtro.cod); }).join('') + '</select>'
                    + '<select class="tb-filtro-select" data-cp-filtro="status" aria-label="' + esc(tr('Filtrar por status')) + '">'
                      + opt('', tr('Todos os status'), filtro.status)
                      + stOpts.map(v => opt(v, (STATUS_CP[v] || { rot: v }).rot, filtro.status)).join('') + '</select>'
                  + '</div>'
                  + '<div class="tb-wrap mt-2"><table class="tb-tabela orc-cp-tabela">'
                    + '<thead><tr>'
                      + '<th>' + esc(tr('Compromisso')) + '</th><th>' + esc(tr('IES')) + '</th><th>' + esc(tr('Descrição')) + '</th>'
                      + (mostraEx ? '<th>' + esc(tr('Exercício')) + '</th>' : '')
                      + (mostraValor ? '<th class="tb-num">' + esc(tr('Valor estimado')) + '</th>' : '')
                      + '<th>' + esc(tr('Status')) + '</th><th>' + esc(tr('Comprovação')) + '</th><th class="tb-col-acao" aria-label="' + esc(tr('Ações')) + '"></th>'
                    + '</tr></thead>'
                    + '<tbody>' + (pagina.length ? pagina.map(linhaHTML).join('')
                        : '<tr><td colspan="' + (ncol + 1) + '" class="tb-nada tb-nada--pad">' + esc(tr('Nenhuma contrapartida para os filtros selecionados.')) + '</td></tr>')
                    + '</tbody></table></div>'
                  + (total > CP_POR_PAGINA
                      ? '<div class="tb-paginacao" role="navigation" aria-label="' + esc(tr('Paginação das contrapartidas')) + '">'
                        + '<div class="tb-pag-resumo">' + tr('Mostrando <strong>%{ini}–%{fim}</strong> de <strong>%{total}</strong>', { ini: ini + 1, fim: Math.min(ini + CP_POR_PAGINA, total), total }) + '</div>'
                        + '<div class="tb-pag-botoes">'
                          + '<button type="button" class="tb-btn tb-btn-pag" data-cp-pag="-1"' + (filtro.pagina <= 1 ? ' disabled' : '') + ' aria-label="' + esc(tr('Página anterior')) + '"><i class="fi fi-rr-arrow-left" aria-hidden="true"></i> ' + esc(tr('Anterior')) + '</button>'
                          + '<span class="tb-pag-info">' + tr('Página <strong>%{pag}</strong> de <strong>%{total}</strong>', { pag: filtro.pagina, total: totalPag }) + '</span>'
                          + '<button type="button" class="tb-btn tb-btn-pag" data-cp-pag="1"' + (filtro.pagina >= totalPag ? ' disabled' : '') + ' aria-label="' + esc(tr('Próxima página')) + '">' + esc(tr('Próxima')) + ' <i class="fi fi-rr-arrow-right" aria-hidden="true"></i></button>'
                        + '</div></div>'
                      : '');
            }
        }

        const fCount = document.getElementById('orc-faps-count');
        if (fCount) fCount.textContent = fList.length === 1 ? tr('1 registro') : tr('%{n} registros', { n: fList.length });

        const fResumo = document.getElementById('orc-faps-resumo');
        if (fResumo) {
            const est = fList.reduce((a, x) => a + (Number(x.valor_estimado) || 0), 0);
            const rep = fList.reduce((a, x) => a + (Number(x.valor_repassado) || 0), 0);
            const exe = fList.reduce((a, x) => a + (Number(x.valor_executado) || 0), 0);
            fResumo.innerHTML = fList.length
                ? '<div class="orc-cp-resumo"><span>' + esc(tr('Estimado')) + ' <b>' + fmtMoedaLocal(est) + '</b></span><span>' + esc(tr('Repassado')) + ' <b>' + fmtMoedaLocal(rep) + '</b></span><span>' + esc(tr('Executado')) + ' <b>' + fmtMoedaLocal(exe) + '</b></span></div>'
                : '';
        }

        const fHost = document.getElementById('orc-faps-conteudo');
        if (fHost) {
            if (!fList.length) {
                fHost.innerHTML = '<p class="cf-implant-vazio">' + esc(tr('Nenhum aporte de FAP registrado ainda.')) + '</p>';
            } else {
                fHost.innerHTML = '<div class="tb-wrap"><table class="tb-tabela">'
                    + '<thead><tr><th>' + esc(tr('FAP')) + '</th><th>' + esc(tr('IES beneficiária')) + '</th><th>' + esc(tr('Itens fomentados')) + '</th><th>' + esc(tr('Exercício')) + '</th><th class="tb-num">' + esc(tr('Estimado')) + '</th><th class="tb-num">' + esc(tr('Repassado')) + '</th><th class="tb-num">' + esc(tr('Executado')) + '</th><th>' + esc(tr('Status')) + '</th><th class="tb-col-acao" aria-label="' + esc(tr('Ações')) + '"></th></tr></thead>'
                    + '<tbody>'
                    + fList.map(f => '<tr>'
                        + '<td><strong>' + esc(f.fap) + '</strong></td>'
                        + '<td><span class="tb-badge tb-neutro">' + esc(f.ies_beneficiaria) + '</span></td>'
                        + '<td>' + esc(Array.isArray(f.itens_fomentados) ? f.itens_fomentados.join(', ') : (f.itens_fomentados || '—')) + '</td>'
                        + '<td>' + esc(String(f.exercicio)) + '</td>'
                        + '<td class="tb-num">' + fmtMoedaLocal(f.valor_estimado) + '</td>'
                        + '<td class="tb-num">' + fmtMoedaLocal(f.valor_repassado) + '</td>'
                        + '<td class="tb-num">' + fmtMoedaLocal(f.valor_executado) + '</td>'
                        + '<td>' + badgeStatus(STATUS_FAP, f.status) + '</td>'
                        + '<td class="tb-col-acao">' + menuAcoesHTML('data-edit-fap="' + esc(String(f.id)) + '"', 'data-del-fap="' + esc(String(f.id)) + '"', tr('Ações do aporte')) + '</td>'
                        + '</tr>').join('')
                    + '</tbody></table></div>';
            }
        }
    }

    function vincularModaisContrapartidaFap() {
        const TITULOS = {
            'modal-fap': [tr('Registrar Aporte de FAP'), tr('Editar Aporte de FAP')],
        };
        // item = registro a editar (ou null para cadastro novo).
        const abrirModal = (id, item) => {
            const dlg = document.getElementById(id);
            if (!dlg) return;
            const form = dlg.querySelector('form');
            if (form) form.reset();
            const st = dlg.querySelector('[id$="-status"]');
            if (st) { st.classList.add('is-hidden'); st.textContent = ''; }
            const iesList = obterIesRede();
            const opts = ['<option value="">' + esc(tr('Selecione a IES…')) + '</option>']
                .concat(iesList.map(s => `<option value="${esc(s)}">${esc(s)}</option>`))
                .join('');
            dlg.querySelectorAll('select[name="ies"], select[name="ies_beneficiaria"]').forEach(sel => {
                sel.innerHTML = opts;
            });
            const tit = dlg.querySelector('h3');
            if (tit && TITULOS[id]) tit.textContent = TITULOS[id][item ? 1 : 0];
            if (form) {
                const el = form.elements;
                const setSel = (sel, v) => {
                    if (!sel) return;
                    const val = String(v == null ? '' : v);
                    if (val && !Array.from(sel.options).some(o => o.value === val)) sel.add(new Option(val, val));
                    sel.value = val;
                };
                if (el.registro_id) el.registro_id.value = item ? String(item.id) : '';
                if (item && id === 'modal-fap') {
                    el.fap.value = item.fap || '';
                    setSel(el.ies_beneficiaria, item.ies_beneficiaria);
                    el.itens_fomentados.value = Array.isArray(item.itens_fomentados) ? item.itens_fomentados.join(', ') : (item.itens_fomentados || '');
                    el.valor_estimado.value = Number(item.valor_estimado) || 0;
                    el.valor_repassado.value = Number(item.valor_repassado) || 0;
                    el.valor_executado.value = Number(item.valor_executado) || 0;
                    el.exercicio.value = item.exercicio || '';
                    setSel(el.status, item.status || 'vigente');
                }
            }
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
        if (btnC) btnC.addEventListener('click', () => abrirContrapartidaA4(null));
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
                    if (!res.ok) throw new Error(tr('Falha ao pré-carregar contrapartidas.'));
                    await recarregar();
                } catch (err) {
                    window.alert(err.message || tr('Falha ao pré-carregar contrapartidas.'));
                } finally {
                    btnPre.disabled = false;
                }
            });
        }
        const btnF = document.getElementById('btn-nova-fap');
        if (btnF) btnF.addEventListener('click', () => abrirModal('modal-fap', null));

        document.querySelectorAll('[data-modal-fechar]').forEach(btn => {
            btn.addEventListener('click', () => fecharModal(btn.getAttribute('data-modal-fechar')));
        });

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
                const editIdF = formF.elements.registro_id ? formF.elements.registro_id.value : '';
                const res = await fetch(`/api/orcamento/${encodeURIComponent(rede)}/faps` + (editIdF ? '/' + encodeURIComponent(editIdF) : ''), {
                    method: editIdF ? 'PUT' : 'POST',
                    headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
                    body: JSON.stringify(payload),
                });
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    if (st) { st.classList.remove('is-hidden'); st.textContent = err.detail || tr('Erro ao salvar aporte FAP.'); }
                    return;
                }
                formF.reset();
                fecharModal('modal-fap');
                await recarregar();
            });
        }

        const pane2 = document.getElementById('orc-tab-pane-2');
        if (pane2) {
            pane2.addEventListener('change', (ev) => {
                const sel = ev.target.closest('[data-cp-filtro]');
                if (!sel) return;
                estado.cpFiltro[sel.getAttribute('data-cp-filtro')] = sel.value;
                estado.cpFiltro.pagina = 1;
                renderContrapartidasEFaps();
            });
            document.addEventListener('click', (ev) => {
                if (!ev.target.closest('#orc-tab-pane-2 .tb-dropdown-wrap')) fecharMenusCp();
            });
            window.addEventListener('scroll', fecharMenusCp, true);
            document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') fecharMenusCp(); });

            pane2.addEventListener('click', async (ev) => {
                const trigger = ev.target.closest('[data-cp-menu]');
                if (trigger) {
                    const menu = trigger.parentElement.querySelector('.tb-dropdown-menu');
                    const abrindo = menu && menu.hidden;
                    fecharMenusCp();
                    if (abrindo) {
                        menu.hidden = false;
                        trigger.setAttribute('aria-expanded', 'true');
                        const r = trigger.getBoundingClientRect();
                        menu.style.position = 'fixed';
                        menu.style.left = 'auto';
                        menu.style.right = (window.innerWidth - r.right) + 'px';
                        if (window.innerHeight - r.bottom < 100 && r.top > 100) {
                            menu.style.top = 'auto';
                            menu.style.bottom = (window.innerHeight - r.top + 4) + 'px';
                        } else {
                            menu.style.bottom = 'auto';
                            menu.style.top = (r.bottom + 4) + 'px';
                        }
                    }
                    return;
                }
                const pag = ev.target.closest('[data-cp-pag]');
                if (pag && !pag.disabled) {
                    estado.cpFiltro.pagina += Number(pag.getAttribute('data-cp-pag')) || 0;
                    renderContrapartidasEFaps();
                    return;
                }
                const edC = ev.target.closest('[data-edit-contrapartida]');
                const edF = ev.target.closest('[data-edit-fap]');
                if (edC || edF) {
                    fecharMenusCp();
                    const lista = edC ? estado.contrapartidas : estado.faps;
                    const alvo = edC ? edC.dataset.editContrapartida : edF.dataset.editFap;
                    const item = (lista || []).find(x => String(x.id) === String(alvo));
                    if (item && edC) abrirContrapartidaA4(item.id);
                    else if (item) abrirModal('modal-fap', item);
                    return;
                }
                const btnDelC = ev.target.closest('[data-del-contrapartida]');
                const btnDelF = ev.target.closest('[data-del-fap]');
                const id = (btnDelC && btnDelC.dataset.delContrapartida) || (btnDelF && btnDelF.dataset.delFap);
                if (!id) return;
                fecharMenusCp();
                if (!window.confirm(tr('Remover este registro?'))) return;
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
