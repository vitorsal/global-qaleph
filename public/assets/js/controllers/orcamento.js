
(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);
    const { carregar, esc, carregando, fmtMoeda } = window.CGT;

    // Carrega os scripts pesados de modais/formulários (160 KB gz) após a pintura inicial (tarefa 75).
    let _promModais = null;
    function carregarScriptsModais() {
        if (_promModais) return _promModais;
        const urls = [
            '/assets/js/dados/cadastro-campos.js?v=f8bf2758',
            '/assets/js/ui/form-cadastro.js?v=f8bf2758',
            '/assets/js/pedidos/pedido-itens.js?v=f8bf2758',
            '/assets/js/pedidos/pedido-novo.js?v=f8bf2758',
            '/assets/js/pedidos/bolsa-novo.js?v=f8bf2758',
        ];
        _promModais = urls.reduce((p, src) => p.then(() => new Promise((res) => {
            if (document.querySelector('script[src="' + src + '"]')) { res(); return; }
            const s = document.createElement('script');
            s.src = src;
            s.onload = res;
            s.onerror = res;
            document.head.appendChild(s);
        })), Promise.resolve());
        return _promModais;
    }

    const COLECOES = ['orcamento', 'pedidos', 'projetos', 'diagnostico', 'repasses', 'temas'];

    const estado = { dados: {}, exercicio: '', fonte: '', rubrica: '', ppg: '', sessao: null,
                     filtroTocado: false,
                     contrapartidas: [], faps: [], coberturaContrapartidas: null,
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
            .map(l => l.rubrica || l.natureza_despesa).filter(Boolean).map(String))].sort((a, b) => a.localeCompare(b));
    }

    function anosDoOrcamento() {
        return [...new Set((estado.dados.orcamento || [])
            .map(l => l.exercicio).filter(Boolean).map(String))].sort((a, b) => Number(a) - Number(b) || a.localeCompare(b));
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

    function renderEquidade() {
        const host = document.getElementById('orc-equidade');
        if (!host) return;
        const idx = estado.resumoFinanceiro && estado.resumoFinanceiro.indice_equidade_ies;
        if (idx == null || Number(idx) >= 75) {
            host.hidden = true;
            host.innerHTML = '';
            return;
        }
        const pct = Number(idx).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
        host.innerHTML = '<i class="fi fi-rr-triangle-warning" aria-hidden="true"></i> '
            + esc(tr('Alerta de distribuição equitativa entre IES (índice %{pct}%): há concentração de recursos em relação ao porte (nº de PPGs) das instituições. Não há teto por IES, mas recomenda-se revisar o equilíbrio do rateio.', { pct }));
        host.hidden = false;
    }

    // A tela mostra "Onde está o dinheiro" + "Visão plurianual"; aqui só o aviso
    // de corte (aprovado < solicitado), equidade e a visão plurianual.
    function renderVisao() {
        const linhas = linhasDoExercicio();
        renderAviso(linhas, linhas.reduce((s2, l) => s2 + num(l.aprovado), 0));
        renderEquidade();
        renderDuplicidades();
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
        const anos = [...new Set(ds.map(d => d.exercicio))].sort((a, b) => Number(a) - Number(b) || String(a).localeCompare(String(b))).join(', ');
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
            const anos = [...mapaAnoRub.keys()].sort((a, b) => Number(a) - Number(b) || String(a).localeCompare(String(b)));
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
            const anos = [...anosSet].sort((a, b) => Number(a) - Number(b) || String(a).localeCompare(String(b)));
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
                const tema = String(l.tema || l.tema_nome || l.nome || l.tema_id || tr('Tema')).trim();
                const ano = String(l.exercicio || '—');
                anosSet.add(ano);
                if (!mapaTema.has(tema)) mapaTema.set(tema, { total: 0, porAno: {} });
                const reg = mapaTema.get(tema);
                const val = num(l.aprovado);
                reg.total += val;
                reg.porAno[ano] = (reg.porAno[ano] || 0) + val;
            });
            const anos = [...anosSet].sort((a, b) => Number(a) - Number(b) || String(a).localeCompare(String(b)));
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
    const TEMA_SEM_IES = tr('Temas e Projetos sem IES atribuída');
    const SEM_TEMA = tr('Sem tema');
    const SEM_PPG = tr('Sem PPG atribuído');
    const SEM_IES = new Set(['', 'comite_gestor', 'geral', 'rede']);

    const ESTADOS_RESERVADO = [
        { k: 'aprovado', rot: tr('Aprovado / Em Vigência') },
        { k: 'prest_pendente', rot: tr('Pendente de Prestação') },
        { k: 'prest_em_analise', rot: tr('Prestação em Análise') },
        { k: 'prest_pendencia', rot: tr('Em Diligência') },
    ];
    const BOLSA_MAPA_ESTADO = {
        indicada: 'aprovado',
        aprovada: 'aprovado',
        em_vigencia: 'aprovado',
        ativa: 'aprovado',
        prest_pendente: 'prest_pendente',
        prest_em_analise: 'prest_em_analise',
        prest_pendencia: 'prest_pendencia',
    };

    function chavesDaLinha(l) {
        const iesCru = String(l.ies || l.instituicao_id || '').trim();
        const ies = SEM_IES.has(iesCru.toLowerCase()) ? '' : iesCru;
        const nivel = String(l.nivel || '');
        let tema = String(l.tema || l.tema_nome || '').trim();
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
                mapa.set(k, {
                    tipo, nome, orcado: 0, execLancado: 0, devolvido: 0,
                    reservado: 0, semPrestar: 0, vencido: 0,
                    reservadoPorEstado: { aprovado: 0, prest_pendente: 0, prest_em_analise: 0, prest_pendencia: 0 },
                });
            }
            return mapa.get(k);
        };

        if (vista !== 'ppg') {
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
                // 4.1 C.3: Reservado e Devolvido (saldo não executado) vêm da linha, a mesma
                // fonte do backend — a aprovação do pedido reserva em `valor_empenhado`.
                a.reservado += num(l.valor_empenhado);
                a.devolvido += num(l.devolvido);
            });
            if (vista === 'ies') pega('cg', CG_ROTULO);
        }

        const projetos = {};
        (estado.dados.projetos || []).forEach(pr => { projetos[pr.id] = pr; });
        (estado.dados.pedidos || []).forEach(p => {
            if (!p || !PEDIDO_VALE.has(p.status)) return;
            if (!passaFiltros(p)) return;
            if (vista === 'ppg' && estado.ppg && (p.ppg || '') !== estado.ppg) return;
            const per = periodoDeUso(p);
            if (ex && !noExercicio(p, per, ex)) return;
            let a;
            if (vista === 'ppg') {
                const ppgNome = String(p.ppg || p.ppg_nome || '').trim() || SEM_PPG;
                a = pega(ppgNome === SEM_PPG ? 'resto' : 'ppg', ppgNome);
            } else if (vista === 'rubrica') {
                a = pega('rubrica', rotuloRubrica(p.rubrica || p.natureza_despesa || 'sem rubrica'));
            } else {
                const pr = p.projeto_id ? projetos[p.projeto_id] : null;
                const tema = String(p.tema || (pr && pr.tema) || '').trim();
                const iesCru = String(p.ies || (pr && pr.ies) || '').trim();
                const ies = SEM_IES.has(iesCru.toLowerCase()) ? '' : iesCru;
                const g = grupoDe(vista, ies, ehDaRede(p) ? '' : tema, ehDaRede(p));
                a = (vista === 'ies' && g.nome === TEMA_SEM_IES) ? pega('tema_rede', tema) : pega(g.tipo, g.nome);
            }
            const v = num(p.valor || p.valor_total);
            if (vista === 'ppg') {
                if (p.status === 'prest_aprovada') {
                    a.execLancado += num(p.valor_executado != null ? p.valor_executado : v);
                } else {
                    a.reservado += v;
                }
            }
            if (a.reservadoPorEstado[p.status] !== undefined) {
                a.reservadoPorEstado[p.status] += v;
            }
            const faixa = faixaDoPedido(p, per, hoje);
            if (faixa === 'sem_prestar') {
                a.semPrestar += v;
                if (p.prazo_prestacao && hoje > p.prazo_prestacao) a.vencido += v;
            }
        });

        if (vista === 'ppg' && (!estado.rubrica || estado.rubrica === 'bolsas' || estado.rubrica === 'bolsas_mobilidade')
            && (!estado.fonte || estado.fonte === 'capes')) {
            (estado.dados.bolsas || []).forEach(b => {
                if (!b) return;
                const st = String(b.status || '');
                const estRes = BOLSA_MAPA_ESTADO[st];
                const ehConcluida = st === 'prest_aprovada' || st === 'concluida';
                if (!estRes && !ehConcluida) return;
                if (ex && String(b.ano || '') !== ex) return;
                const ppgB = String(b.ppg || b.ppg_nome || b.ppg_id || '').trim();
                if (estado.ppg && ppgB !== estado.ppg) return;
                const ppgNome = ppgB || SEM_PPG;
                const a = pega(ppgNome === SEM_PPG ? 'resto' : 'ppg', ppgNome);
                const valB = num(b.valor_total || (num(b.valor_mensalidade) * (num(b.duracao_meses) || 1)));
                if (ehConcluida) {
                    a.execLancado += num(b.valor_executado != null ? b.valor_executado : valB);
                } else {
                    a.reservado += valB;
                    if (a.reservadoPorEstado[estRes] !== undefined) a.reservadoPorEstado[estRes] += valB;
                }
            });
        }

        const ordemTipo = { cg: 0, ies: 1, tema: 1, ppg: 1, rubrica: 1, tema_rede: 2, resto: 2 };
        return [...mapa.values()].map(a => {
            const executado = a.execLancado;
            return Object.assign(a, { executado, livre: a.orcado - executado - a.reservado - a.devolvido });
        }).sort((x, y) => (ordemTipo[x.tipo] - ordemTipo[y.tipo])
            || (y.orcado - x.orcado) || (y.reservado - x.reservado) || x.nome.localeCompare(y.nome));
    }

    const VISTAS_ONDE = [
        { k: 'ies', rot: tr('Por IES'), col: tr('Instituição') },
        { k: 'tema', rot: tr('Por tema'), col: tr('Tema') },
        { k: 'ppg', rot: tr('Por PPG'), col: tr('PPG') },
        { k: 'rubrica', rot: tr('Por rubrica'), col: tr('Rubrica') },
    ];
    const NOTA_GRUPO = {
        [CG_ROTULO]: tr('reserva central da Rede (sem IES atribuída)'),
        [TEMA_SEM_IES]: tr('linhas de Tema/Projeto sem IES beneficiária informada'),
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
              + (podeAprovar()
                  ? '<div class="tb-dropdown-wrap">'
                    + '<button type="button" class="tb-dropdown-btn" data-tb-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="' + esc(tr('Opções')) + '" aria-label="' + esc(tr('Opções')) + '">'
                      + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
                    + '</button>'
                    + '<div class="tb-dropdown-menu" role="menu" hidden>'
                      + '<button type="button" class="tb-dropdown-item" role="menuitem" data-cota-abrir>'
                        + '<i class="fi fi-rr-graduation-cap" aria-hidden="true"></i> ' + esc(tr('Cadastrar cota de bolsa'))
                      + '</button>'
                      + '<button type="button" class="tb-dropdown-item" role="menuitem" data-rep-abrir>'
                        + '<i class="fi fi-rr-bank" aria-hidden="true"></i> ' + esc(tr('Informar repasse'))
                      + '</button>'
                    + '</div>'
                  + '</div>'
                  : '')
            + '</div></div>';

        if (!host.dataset.ondeOk) {
            host.dataset.ondeOk = '1';
            host.addEventListener('click', ev => {
                const btnCota = ev.target.closest('[data-cota-abrir]');
                if (btnCota) {
                    if (window.CGT && window.CGT.fecharDropdowns) window.CGT.fecharDropdowns(host);
                    const rede = (estado.sessao && estado.sessao.rede) || (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE || 'capes';
                    const retorno = encodeURIComponent(window.location.pathname + window.location.search + window.location.hash);
                    window.location.href = `/redes/cadastro.html?rede=${encodeURIComponent(rede)}&colecao=bolsas_cotas&retorno=${retorno}`;
                    return;
                }
                const btnRep = ev.target.closest('[data-rep-abrir]');
                if (btnRep) {
                    if (window.CGT && window.CGT.fecharDropdowns) window.CGT.fecharDropdowns(host);
                    if (typeof window.__cgtAbrirModalRepasse === 'function') window.__cgtAbrirModalRepasse(null);
                    return;
                }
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

        const ehPpg = vista === 'ppg';
        const tipReservado = tr('Permanece em Reservado da aprovação até a aprovação da prestação de contas (Aprovado/Em Vigência, Pendente de Prestação, Em Análise e Em Diligência). A baixa ocorre apenas em Concluído/Aprovado ou Interrompido/Cancelado.');

        const celulaReservado = a => {
            const valHtml = moeda(a.reservado);
            if (!(a.reservado > 0) || !a.reservadoPorEstado) return valHtml;
            const itens = ESTADOS_RESERVADO
                .map(st => ({ rot: st.rot, v: num(a.reservadoPorEstado[st.k]) }))
                .filter(x => x.v > 0);
            if (!itens.length) return valHtml;
            const resumoTip = itens.map(x => x.rot + ': ' + fmtMoeda(x.v)).join(' · ');
            return '<details class="orc-res-detalhe" title="' + esc(resumoTip) + '">'
                + '<summary aria-label="' + esc(tr('Decomposição de Reservado por estado')) + '">' + valHtml + '</summary>'
                + '<ul class="orc-res-lista">'
                  + itens.map(x => '<li><span>' + esc(x.rot) + '</span><b>' + esc(fmtMoeda(x.v)) + '</b></li>').join('')
                + '</ul>'
              + '</details>';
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
                + '<td class="tb-num">' + (ehPpg ? '<span class="orc-oe-zero">—</span>' : moeda(a.orcado)) + '</td>'
                + '<td class="tb-num">' + celulaReservado(a) + '</td>'
                + '<td class="tb-num">' + moeda(a.executado) + '</td>'
                + '<td class="tb-num' + (!ehPpg && a.livre < 0 ? ' orc-oe-neg' : '') + '">'
                  + (ehPpg ? '<span class="orc-oe-zero">—</span>'
                           : (a.livre ? esc(fmtMoeda(a.livre)) : '<span class="orc-oe-zero">—</span>'))
                + '</td>'
                + (ehPpg ? '' : '<td class="orc-oe-col-uso">' + uso(a) + '</td>')
              + '</tr>';
        };
        const grupoTr = rot => '<tr class="orc2-grupo"><td colspan="' + (ehPpg ? 5 : 6) + '">' + esc(rot) + '</td></tr>';
        let corpo;
        let notaCg = '';
        if (vista === 'ies') {
            const cg = linhas.filter(a => a.tipo === 'cg');
            const ies = linhas.filter(a => a.tipo === 'ies');
            const temasRede = linhas.filter(a => a.tipo === 'tema_rede');
            const cgVazio = cg.every(a => !(a.orcado || a.reservado || a.executado));
            if (cgVazio && cg.length) notaCg = ex ? tr('Comitê Gestor: nenhum valor lançado em %{ex}.', { ex }) : tr('Comitê Gestor: nenhum valor lançado.');
            corpo = (cgVazio ? '' : grupoTr(tr('Comitê Gestor · reserva central da Rede (sem IES atribuída)')) + cg.map(linhaOnde).join(''))
                + (ies.length ? grupoTr(tr('Instituições')) + ies.map(linhaOnde).join('') : '')
                + (temasRede.length ? grupoTr(tr('Temas e Projetos · sem IES atribuída')) + temasRede.map(linhaOnde).join('') : '');
        } else {
            corpo = linhas.map(linhaOnde).join('');
        }

        host.innerHTML = cab
            + '<div class="tb-wrap"><table class="tb-tabela orc-oe-tabela">'
              + '<thead><tr>'
                + '<th>' + esc(vistaInfo.col) + '</th>'
                + '<th class="tb-num">' + esc(tr('Orçado')) + '</th>'
                + '<th class="tb-num"><span class="orc-th-tip" title="' + esc(tipReservado) + '" aria-label="' + esc(tr('Reservado') + ': ' + tipReservado) + '">'
                  + esc(tr('Reservado')) + ' <i class="fi fi-rr-info" aria-hidden="true"></i></span></th>'
                + '<th class="tb-num">' + esc(tr('Executado')) + '</th>'
                + '<th class="tb-num">' + esc(tr('Livre')) + '</th>'
                + (ehPpg ? '' : '<th class="orc-oe-col-uso">' + esc(tr('Uso')) + '</th>')
              + '</tr></thead>'
              + '<tbody>' + corpo + '</tbody>'
              + '<tfoot><tr>'
                + '<td>' + esc(tr('Total')) + '</td>'
                + '<td class="tb-num">' + (ehPpg ? '<span class="orc-oe-zero">—</span>' : esc(fmtMoeda(tot.orcado))) + '</td>'
                + '<td class="tb-num">' + esc(fmtMoeda(tot.reservado)) + '</td>'
                + '<td class="tb-num">' + esc(fmtMoeda(tot.executado)) + '</td>'
                + '<td class="tb-num' + (!ehPpg && tot.livre < 0 ? ' orc-oe-neg' : '') + '">'
                  + (ehPpg ? '<span class="orc-oe-zero">—</span>' : esc(fmtMoeda(tot.livre))) + '</td>'
                + (ehPpg ? '' : '<td class="orc-oe-col-uso">' + uso(tot) + '</td>')
              + '</tr></tfoot>'
            + '</table></div>'
            + (notaCg ? '<p class="orc2-nota">' + esc(notaCg) + '</p>' : '');
    }

    function contarFiltrosAtivos() {
        return [estado.exercicio, estado.fonte, estado.rubrica, estado.ppg].filter(Boolean).length;
    }

    function atualizarBotaoFiltros() {
        window.CGT_FILTROS_GLOBAIS?.atualizarBotaoToggle('orc-filtros-toggle', {
            barra: 'orc-filtros-bar',
            aberto: estado.filtroAberto,
            ativos: contarFiltrosAtivos(),
        });
    }

    function injetarAbas() {
        if (document.getElementById('orc-tab-btn-0')) return;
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
            + '</button>'
            + '<button type="button" class="ioc-tab-btn" id="orc-tab-btn-3"'
            + ' role="tab" aria-selected="false" data-tab="3">'
            + esc(tr('Repasses & Execução')) + ' <span class="ioc-tab-count" id="orc-tab-count-repasses">0</span>'
            + '</button>';
        window.CGT.integrarAbasTopbar(nav);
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

        const selPpg = document.getElementById('filtro-ppg');
        if (selPpg) {
            const ppgsSet = new Set();
            (estado.dados.pedidos || []).forEach(p => { if (p && p.ppg) ppgsSet.add(p.ppg); });
            (estado.dados.bolsas || []).forEach(b => {
                const pb = b && (b.ppg || b.ppg_nome || b.ppg_id);
                if (pb) ppgsSet.add(pb);
            });
            const ppgs = Array.from(ppgsSet).sort((a, b) => String(a).localeCompare(String(b)));
            selPpg.innerHTML = '<option value="">' + esc(tr('Todos os PPGs')) + '</option>'
                + ppgs.map(p => '<option value="' + esc(p) + '">' + esc(p) + '</option>').join('');
            selPpg.value = estado.ppg;
            selPpg.disabled = !ppgs.length;
        }
    }

    function renderBlocos() {
        const host = document.getElementById('orc-blocos');
        if (host) host.innerHTML = '';
    }

    function podeAprovar() {
        const s = estado.sessao;
        if (!s) return true;
        return s.plataforma || s.papel === 'comite_administrativo' || s.papel === 'comite_gestor' || s.papel === 'coord_tema';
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

        const pedidosNorm = (estado.dados.pedidos || []).map(p => Object.assign({}, p, { tipoRegistro: 'pedido' }));
        const bolsasNorm = (estado.dados.bolsas || [])
            .filter(b => b && String(b.status || '').toLowerCase() !== 'rascunho')
            .map(b => {
                const dur = b.duracao_dias != null ? (b.duracao_dias + ' dias') : (b.duracao_meses != null ? (b.duracao_meses + ' meses') : '');
                const pais = b.tipo_fluxo === 'IN' ? b.pais_origem : b.pais_destino;
                return {
                    id: b.id,
                    tipoRegistro: 'bolsa',
                    bolsaOriginal: b,
                    codigo: b.codigo || ('BOL-' + String(b.id || '').slice(0, 8).toUpperCase()),
                    solicitante_nome: b.beneficiario_nome || '—',
                    solicitante: b.beneficiario_nome || '—',
                    ies: b.instituicao_id || b.ies_anfitria || tr('Rede'),
                    projeto_nome: b.projeto_id || '',
                    item: b.modalidade || tr('Indicação de Bolsa'),
                    rubrica: 'bolsas',
                    valor: Number(b.valor_total_brl || b.valor || 0),
                    justificativa: [b.justificativa_indicacao, pais, dur].filter(Boolean).join(' · ') || '—',
                    status: b.status || 'planejada',
                    ppg: b.ppg_id || '',
                    criadoEm: b.criado_em || b.data_inicio || '',
                };
            });
        const todos = pedidosNorm.concat(bolsasNorm).filter(p => !estado.ppg || p.ppg === estado.ppg);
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
            if (p.tipoRegistro === 'bolsa') {
                return st === 'planejada' || st === 'em_analise' || st === 'aguardando_beneficiario';
            }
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
            if (p.tipoRegistro === 'bolsa') {
                return st !== 'planejada' && st !== 'em_analise' && st !== 'aguardando_beneficiario';
            }
            return st !== 'enviado' && st !== 'em_analise' && st !== 'aguardando_aprovacao';
        });

        if (estado.pedStatus) {
            const alvo = estado.pedStatus.toLowerCase();
            processados = processados.filter(p => {
                const s = String(p.status || '').toLowerCase();
                if (alvo === 'prest_pendente') return s === 'prest_pendente' || s === 'prestacao_pendente';
                if (alvo === 'prest_aprovada') return s === 'prest_aprovada' || s === 'concluido' || s === 'concluida' || s === 'finalizada';
                if (alvo === 'rejeitado') return s === 'rejeitado' || s === 'recusado' || s === 'devolvido' || s === 'cancelada' || s === 'desistencia';
                return s === alvo;
            });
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
                if (s === 'aprovado' || s === 'concedida') return '<span class="tb-badge tb-ok">' + esc(s === 'concedida' ? tr('Concedida') : tr('Aprovado')) + '</span>';
                if (s === 'em_execucao' || s === 'implementada' || s === 'em_andamento' || s === 'em_curso') return '<span class="tb-badge tb-ok">' + esc(tr('Em execução')) + '</span>';
                if (s === 'prest_pendente' || s === 'prestacao_pendente') return '<span class="tb-badge tb-alerta">' + esc(tr('Prestação pendente')) + '</span>';
                if (s === 'prest_em_analise') return '<span class="tb-badge tb-alerta">' + esc(tr('Prestação em análise')) + '</span>';
                if (s === 'prest_pendencia') return '<span class="tb-badge tb-alerta">' + esc(tr('Em diligência')) + '</span>';
                if (s === 'prest_aprovada' || s === 'concluido' || s === 'concluida' || s === 'finalizada') return '<span class="tb-badge tb-ok">' + esc(s === 'prest_aprovada' ? tr('Prestação aprovada') : tr('Concluído')) + '</span>';
                if (s === 'prest_inadimplente') return '<span class="tb-badge tb-danger">' + esc(tr('Inadimplente')) + '</span>';
                if (s === 'rejeitado' || s === 'recusado' || s === 'devolvido' || s === 'cancelada' || s === 'desistencia') return '<span class="tb-badge tb-danger">' + esc(s === 'devolvido' ? tr('Devolvido') : tr('Rejeitado')) + '</span>';
                return '<span class="tb-badge tb-neutro">' + esc(st || tr('Processado')) + '</span>';
            };
            const podeAnalisePrest = podeAprovar();
            const STATUS_PREST_ANALISAVEIS = new Set(['prest_em_analise', 'prest_pendencia', 'prest_pendente']);

            const linhasHist = processados.map(p => {
                const valorFmt = fmtMoeda(num(p.valor || p.valor_total));
                const devolvidoVal = num(p.valor_devolvido || p.devolvido || (String(p.status || '').toLowerCase() === 'devolvido' ? (p.valor || p.valor_total) : 0));
                const devolvidoFmt = devolvidoVal > 0 ? fmtMoeda(devolvidoVal) : '—';
                const itemTxt = p.item || p.objeto || tr('Solicitação de Recurso');
                const solicitante = p.solicitante_nome || p.solicitante || '—';
                const ies = p.ies || tr('Rede');
                const codigo = p.codigo || ('#' + p.id);
                const dataCriacao = p.criadoEm ? p.criadoEm.slice(0, 10).split('-').reverse().join('/') : (p.data_inicio || '—');

                const stLower = String(p.status || '').toLowerCase();
                const podeAnalisarEste = podeAnalisePrest && p.tipoRegistro !== 'bolsa' && STATUS_PREST_ANALISAVEIS.has(stLower);
                return '<tr>'
                    + '<td class="orc-ped-cod">' + esc(codigo) + '</td>'
                    + '<td>' + esc(dataCriacao) + '</td>'
                    + '<td><strong>' + esc(solicitante) + '</strong><span class="orc-ped-sub">' + esc(ies) + '</span></td>'
                    + '<td>' + esc(itemTxt) + '<span class="orc-ped-sub">' + esc(rotuloRubrica(p.rubrica || 'outras')) + '</span></td>'
                    + '<td class="tb-num">' + esc(valorFmt) + '</td>'
                    + '<td class="tb-num' + (devolvidoVal > 0 ? ' orc-oe-neg' : '') + '">' + (devolvidoVal > 0 ? esc(devolvidoFmt) : '<span class="orc-oe-zero">—</span>') + '</td>'
                    + '<td>' + badgeDeStatus(p.status) + '</td>'
                    + '<td class="tb-col-acao"><div class="orc-ped-acoes">'
                      + (podeAnalisarEste
                          ? '<button type="button" class="tb-btn tb-btn-cadastro" data-analisar-prestacao="' + esc(p.id) + '" title="' + esc(tr('Analisar prestação de contas')) + '">' + esc(tr('Analisar prestação')) + '</button>'
                          : '')
                      + '<button type="button" class="tb-btn tb-btn-secundario" data-detalhe="' + esc(p.id) + '" title="' + esc(tr('Ver dossiê do pedido')) + '">' + esc(tr('Detalhes')) + '</button>'
                    + '</div></td>'
                    + '</tr>';
            }).join('');

            hostHistorico.innerHTML = '<div class="tb-wrap"><table class="tb-tabela orc-ped-tabela">'
                + '<thead><tr><th>' + esc(tr('Código')) + '</th><th>' + esc(tr('Data')) + '</th><th>' + esc(tr('Solicitante')) + '</th><th>' + esc(tr('Item')) + '</th><th class="tb-num">' + esc(tr('Valor')) + '</th><th class="tb-num">' + esc(tr('Devolvido')) + '</th><th>' + esc(tr('Status')) + '</th><th class="tb-col-acao" aria-label="' + esc(tr('Ações')) + '"></th></tr></thead>'
                + '<tbody>' + linhasHist + '</tbody></table></div>';
        }
    }

    async function aprovarPedido(id) {
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || (window.CGT && window.CGT.REDE) || '';
        const token = localStorage.getItem('cgt_token');
        const p = (estado.dados.pedidos || []).find(x => String(x.id) === String(id));
        const b = !p ? (estado.dados.bolsas || []).find(x => String(x.id) === String(id)) : null;
        if (!p && !b) return;

        if (b) {
            if (!confirm(tr('Deseja realmente conceder/aprovar esta indicação de bolsa?'))) return;
            try {
                const res = await fetch(`/api/mobilidade/${encodeURIComponent(rede)}/bolsas/${encodeURIComponent(id)}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                    },
                    body: JSON.stringify({ status: 'concedida' })
                });
                if (!res.ok) {
                    const errJson = await res.json().catch(() => ({}));
                    throw new Error(errJson.detail || tr('Falha ao aprovar indicação de bolsa.'));
                }
                await recarregar();
            } catch (e) {
                alert(tr('Erro ao aprovar bolsa: %{msg}', { msg: e.message || e }));
            }
            return;
        }

        if (!confirm(tr('Deseja realmente aprovar este pedido de gasto/cota?'))) return;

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
        const p = (estado.dados.pedidos || []).find(x => String(x.id) === String(id));
        const b = !p ? (estado.dados.bolsas || []).find(x => String(x.id) === String(id)) : null;
        if (!p && !b) return;

        if (b) {
            try {
                const res = await fetch(`/api/mobilidade/${encodeURIComponent(rede)}/bolsas/${encodeURIComponent(id)}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                    },
                    body: JSON.stringify({ status: 'rejeitado', observacoes: motivo.trim() })
                });
                if (!res.ok) {
                    const errJson = await res.json().catch(() => ({}));
                    throw new Error(errJson.detail || tr('Falha ao rejeitar indicação de bolsa.'));
                }
                await recarregar();
            } catch (e) {
                alert(tr('Erro ao rejeitar bolsa: %{msg}', { msg: e.message || e }));
            }
            return;
        }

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

    let ultimoFocoPainel = null;
    let painelEscHandler = null;

    function abrirPainelPedido(id) {
        const rawP = (estado.dados.pedidos || []).find(x => String(x.id) === String(id));
        const rawB = !rawP ? (estado.dados.bolsas || []).find(x => String(x.id) === String(id)) : null;
        if (!rawP && !rawB) return;
        const p = rawP || {
            id: rawB.id,
            codigo: rawB.codigo || ('BOL-' + String(rawB.id || '').slice(0, 8).toUpperCase()),
            ies: rawB.instituicao_id || rawB.ies_anfitria || tr('Rede'),
            item: rawB.modalidade || tr('Indicação de Bolsa'),
            rubrica: 'bolsas',
            valor: Number(rawB.valor_total_brl || rawB.valor || 0),
            solicitante_nome: rawB.beneficiario_nome || '—',
            status: rawB.status || 'planejada',
            projeto_nome: rawB.projeto_id || '',
            justificativa: rawB.justificativa_indicacao || '',
            motivo_rejeicao: rawB.observacoes || '',
        };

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
                +   '<h2 id="cp-painel-titulo" class="cp-painel-titulo">' + esc(tr('Pedido %{codigo}', { codigo })) + '</h2>'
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
                if (s === 'aprovado' || s === 'em_execucao' || s === 'prest_aprovada' || s === 'concedida') return '<span class="tb-badge tb-ok">' + esc(p.status) + '</span>';
                if (s === 'rejeitado' || s === 'recusado' || s === 'devolvido' || s === 'prest_inadimplente') return '<span class="tb-badge tb-danger">' + esc(p.status) + '</span>';
                if (s === 'prest_pendente' || s === 'prest_em_analise' || s === 'prest_pendencia' || s === 'prestacao_pendente' || s === 'enviado') return '<span class="tb-badge tb-alerta">' + esc(p.status) + '</span>';
                return '<span class="tb-badge tb-neutro">' + esc(p.status || 'enviado') + '</span>';
            })();
            const prest = p.prestacao && typeof p.prestacao === 'object' ? p.prestacao : null;
            const stLower = String(p.status || '').toLowerCase();
            const podeAnalisar = podeAprovar() && !rawB && ['prest_em_analise', 'prest_pendencia', 'prest_pendente'].includes(stLower);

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

                + (prest
                    ? '<div class="orc-det-grade">'
                      + (prest.tipo_prestacao ? '<div><span class="orc-det-rotulo">' + esc(tr('Tipo de prestação')) + '</span><p class="orc-det-val">' + esc(prest.tipo_prestacao) + '</p></div>' : '')
                      + (prest.protocolo_sei ? '<div><span class="orc-det-rotulo">' + esc(tr('Protocolo SEI')) + '</span><p class="orc-det-val">' + esc(prest.protocolo_sei) + '</p></div>' : '')
                      + (prest.valor_executado != null ? '<div><span class="orc-det-rotulo">' + esc(tr('Valor executado')) + '</span><p class="orc-det-val">' + esc(fmtMoeda(num(prest.valor_executado))) + '</p></div>' : '')
                      + (prest.diferenca_a_restituir != null ? '<div><span class="orc-det-rotulo">' + esc(tr('Diferença a restituir')) + '</span><p class="orc-det-val">' + esc(fmtMoeda(num(prest.diferenca_a_restituir))) + '</p></div>' : '')
                      + (prest.relatorio_tecnico ? '<div class="col-span-full"><span class="orc-det-rotulo">' + esc(tr('Relatório técnico')) + '</span><p class="orc-det-justificativa">' + esc(prest.relatorio_tecnico) + '</p></div>' : '')
                      + (prest.parecer ? '<div class="col-span-full"><span class="orc-det-rotulo">' + esc(tr('Parecer')) + '</span><p class="orc-det-justificativa">' + esc(prest.parecer) + '</p></div>' : '')
                      + '</div>'
                    : '')

                + (podeAnalisar
                    ? '<div class="mt-2"><button type="button" class="tb-btn tb-btn-cadastro" id="btn-painel-analisar-prestacao">' + esc(tr('Analisar prestação de contas')) + '</button></div>'
                    : '')

                + (p.motivo_rejeicao
                    ? '<div class="orc-det-rejeicao">'
                      + '<span class="orc-det-rejeicao-tit">' + esc(tr('Motivo da Rejeição')) + '</span>'
                      + '<p class="orc-det-rejeicao-txt">' + esc(p.motivo_rejeicao) + '</p></div>'
                    : '')
                + '</div>';
        }

        if (document.activeElement && !painel.contains(document.activeElement)) {
            ultimoFocoPainel = document.activeElement;
        }
        painel.setAttribute('aria-hidden', 'false');
        overlay.classList.add('open');
        painel.classList.add('open');

        if (painelEscHandler) {
            document.removeEventListener('keydown', painelEscHandler);
        }
        painelEscHandler = (ev) => {
            if (ev.key === 'Escape') fecharPainelPedido();
        };
        document.addEventListener('keydown', painelEscHandler);

        const btnAnalise = document.getElementById('btn-painel-analisar-prestacao');
        if (btnAnalise) {
            btnAnalise.addEventListener('click', () => {
                fecharPainelPedido();
                if (typeof window.__cgtAbrirModalParecerPrestacao === 'function') {
                    window.__cgtAbrirModalParecerPrestacao(p);
                }
            });
        }
        const btnFechar = document.getElementById('btn-fechar-painel');
        if (btnFechar) {
            btnFechar.addEventListener('click', fecharPainelPedido);
        }
        const alvoFoco = btnFechar || painel;
        alvoFoco.focus();
        if (document.activeElement !== alvoFoco) {
            requestAnimationFrame(() => alvoFoco.focus());
        }
    }

    function fecharPainelPedido() {
        const painel = document.getElementById('cp-painel');
        const overlay = document.getElementById('cp-overlay');
        if (painel) {
            painel.classList.remove('open');
            painel.setAttribute('aria-hidden', 'true');
        }
        if (overlay) overlay.classList.remove('open');
        if (painelEscHandler) {
            document.removeEventListener('keydown', painelEscHandler);
            painelEscHandler = null;
        }
        if (ultimoFocoPainel && ultimoFocoPainel.isConnected && typeof ultimoFocoPainel.focus === 'function') {
            ultimoFocoPainel.focus();
        }
        ultimoFocoPainel = null;
    }

    function aplicarEstadoVazioOrc() {
        const temOrc = (estado.dados.orcamento || []).length > 0;
        const temPed = (estado.dados.pedidos || []).length > 0;
        const temRep = (estado.dados.repasses || []).length > 0;
        const semDados = !temOrc && !temPed && !temRep;

        const antigo = document.getElementById('orc-vazio');
        if (antigo) antigo.remove();

        ['orc-aviso', 'orc-dup', 'orc-ifes', 'orc-vis-secao', 'orc-blocos'].forEach(id => {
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

        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
        const token = localStorage.getItem('cgt_token');
        const headers = token ? { Authorization: 'Bearer ' + token } : {};
        const fetchJson = (url) => fetch(url, { headers }).then(r => (r.ok ? r.json() : [])).catch(() => []);

        const qs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
            ? window.CGT_FILTROS_GLOBAIS.queryString()
            : '';

        // Fase 1: apenas os dados necessários para renderizar a aba inicial (reduz LCP).
        const [sessao, res, resumoFinanceiro, bolsas] = await Promise.all([
            window.CGT.sessao(),
            Promise.all(COLECOES.map(c => carregar(c).catch(() => []))),
            rede ? fetchJson(`/api/orcamento/${encodeURIComponent(rede)}/resumo${qs}`) : Promise.resolve(null),
            rede ? fetchJson(`/api/mobilidade/${encodeURIComponent(rede)}/bolsas`) : Promise.resolve([]),
        ]);
        estado.sessao = sessao;
        COLECOES.forEach((c, i) => { estado.dados[c] = res[i] || []; });
        estado.dados.bolsas = Array.isArray(bolsas) ? bolsas : [];
        estado.resumoFinanceiro = resumoFinanceiro || null;
        estado.dados.orcamento = (estado.dados.orcamento || []).filter(l => l.ativa !== false);

        renderFiltro();
        renderVisao();
        renderPorIes();
        renderBlocos();
        aplicarEstadoVazioOrc();
        document.dispatchEvent(new CustomEvent('cgt-pagina-pronta'));
        carregarScriptsModais();

        // Fase 2: dados das abas secundárias e enriquecimento de PPG em segundo plano.
        const [contrapartidas, faps, resumoContrapartidas, coberturaContrapartidas, repasses, usoCartao, despesas, beneficiarios, devolucoes] = await Promise.all([
            rede ? fetchJson(`/api/orcamento/${encodeURIComponent(rede)}/contrapartidas${qs}`) : Promise.resolve([]),
            rede ? fetchJson(`/api/orcamento/${encodeURIComponent(rede)}/faps${qs}`) : Promise.resolve([]),
            rede ? fetchJson(`/api/orcamento/${encodeURIComponent(rede)}/contrapartidas/resumo-gaia${qs}`) : Promise.resolve(null),
            rede ? fetchJson(`/api/orcamento/${encodeURIComponent(rede)}/contrapartidas/cobertura`) : Promise.resolve(null),
            rede ? fetchJson(`/api/orcamento/${encodeURIComponent(rede)}/repasses${qs}`) : Promise.resolve([]),
            rede ? fetchJson(`/api/orcamento/${encodeURIComponent(rede)}/uso-cartao${qs}`) : Promise.resolve(null),
            rede ? fetchJson(`/api/orcamento/${encodeURIComponent(rede)}/despesas${qs}`) : Promise.resolve([]),
            carregar('beneficiarios').catch(() => []),
            rede ? fetchJson(`/api/orcamento/${encodeURIComponent(rede)}/devolucoes${qs}`) : Promise.resolve([]),
        ]);
        estado.contrapartidas = Array.isArray(contrapartidas) ? contrapartidas : [];
        estado.faps = Array.isArray(faps) ? faps : [];
        estado.resumoContrapartidasGaia = resumoContrapartidas || null;
        estado.coberturaContrapartidas = coberturaContrapartidas || null;
        estado.repasses = Array.isArray(repasses) ? repasses : [];
        estado.usoCartao = usoCartao || null;
        estado.despesas = Array.isArray(despesas) ? despesas : [];
        estado.devolucoes = Array.isArray(devolucoes) ? devolucoes : [];

        // Enriquece os pedidos com o PPG do beneficiário indicado (3.8.9) — não há PPG nativo em pedidos/despesas.
        const ppgPorId = {}, ppgPorEmail = {};
        (Array.isArray(beneficiarios) ? beneficiarios : []).forEach(b => {
            if (b.ppg && b.id) ppgPorId[String(b.id)] = b.ppg;
            if (b.ppg && b.email) ppgPorEmail[String(b.email).toLowerCase()] = b.ppg;
        });
        (estado.dados.pedidos || []).forEach(p => {
            p.ppg = p.ppg || ppgPorId[String(p.beneficiario_id || '')]
                || ppgPorEmail[String(p.beneficiario_email || '').toLowerCase()] || '';
        });
        const badgeCf = document.getElementById('orc-tab-count-contrapartidas');
        if (badgeCf) badgeCf.textContent = String(estado.contrapartidas.length + estado.faps.length);
        const badgeRx = document.getElementById('orc-tab-count-repasses');
        if (badgeRx) badgeRx.textContent = String(estado.repasses.length + estado.despesas.length + (estado.devolucoes || []).length);
        renderCentralPedidos();
        if (estado.abaAtiva === 2) renderContrapartidasEFaps();
        if (estado.abaAtiva === 3) renderRepassesExecucao();
    }

    async function iniciar() {

        injetarAbas();

        const tab0 = document.getElementById('orc-tab-btn-0');
        const tab1 = document.getElementById('orc-tab-btn-1');
        const tab2 = document.getElementById('orc-tab-btn-2');
        const tab3 = document.getElementById('orc-tab-btn-3');
        const pane0 = document.getElementById('orc-tab-pane-0');
        const pane1 = document.getElementById('orc-tab-pane-1');
        const pane2 = document.getElementById('orc-tab-pane-2');
        const pane3 = document.getElementById('orc-tab-pane-3');

        const HASH_ABAS = ['rubricas', 'pedidos', 'contrapartidas', 'repasses-execucao'];
        function alternarAba(idx) {
            estado.abaAtiva = idx;
            try {
                const novoHash = idx ? '#' + HASH_ABAS[idx] : '';
                if (window.location.hash !== novoHash) {
                    history.replaceState(null, '', window.location.pathname + window.location.search + novoHash);
                }
            } catch (_) {}
            window.CGT.ativarAba({
                nav: '#orc-tabs-nav',
                paineis: [pane0, pane1, pane2, pane3],
                indice: idx,
                classeOculta: 'is-hidden',
                rovingTabindex: false,
            });
            if (idx === 1) renderCentralPedidos();
            if (idx === 2) renderContrapartidasEFaps();
            if (idx === 3) renderRepassesExecucao();
        }

        if (tab0) tab0.addEventListener('click', () => alternarAba(0));
        if (tab1) tab1.addEventListener('click', () => alternarAba(1));
        if (tab2) tab2.addEventListener('click', () => alternarAba(2));
        if (tab3) tab3.addEventListener('click', () => alternarAba(3));

        const btnNovoRepasseAba = document.getElementById('btn-novo-repasse-aba');
        if (btnNovoRepasseAba) {
            btnNovoRepasseAba.addEventListener('click', () => {
                if (typeof window.__cgtAbrirModalRepasse === 'function') window.__cgtAbrirModalRepasse(null);
            });
        }
        document.getElementById('btn-nova-despesa-aba')?.addEventListener('click', () => {
            const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || (window.CGT && window.CGT.REDE) || '';
            const retorno = encodeURIComponent(window.location.pathname + '#repasses-execucao');
            window.location.href = `/redes/cadastro.html?rede=${encodeURIComponent(rede)}&colecao=despesas&retorno=${retorno}`;
        });
        ['orc-rx-filtro-ano', 'orc-rx-filtro-ies', 'orc-rx-filtro-inst'].forEach(id => {
            document.getElementById(id)?.addEventListener('change', renderRepassesExecucao);
        });
        document.getElementById('orc-rx-busca')?.addEventListener('input', renderRepassesExecucao);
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
                    window.CGT.ativarAba({
                        nav: visTabs,
                        btnSel: '[data-orc-vis]',
                        attr: 'data-orc-vis',
                        indice: alvo,
                        compararTexto: true,
                        rovingTabindex: false,
                    });
                    Object.entries(paineisVis).forEach(([k, elVis]) => {
                        if (elVis) elVis.hidden = (k !== alvo);
                    });
                });
            });
        }

        vincularModaisContrapartidaFap();

        const acoesTopbar = document.querySelector('.cgt-topbar-acoes');

        let btnDespesa = document.getElementById('btn-nova-despesa');
        if (!btnDespesa && acoesTopbar) {
            btnDespesa = document.createElement('button');
            btnDespesa.type      = 'button';
            btnDespesa.className = 'tb-btn dm-btn-cadastrar-topbar';
            btnDespesa.id        = 'btn-nova-despesa';
            btnDespesa.title     = tr('Registrar nova despesa executada');
            btnDespesa.innerHTML = '<i class="fi fi-rr-receipt" aria-hidden="true"></i> ' + esc(tr('Registrar Despesa'));
            acoesTopbar.insertBefore(btnDespesa, acoesTopbar.firstChild);
        }
        if (btnDespesa) {
            btnDespesa.addEventListener('click', () => {
                const rede = (estado.sessao && estado.sessao.rede) || 'capes';
                const retorno = encodeURIComponent(window.location.pathname + window.location.search + window.location.hash);
                window.location.href = `/redes/cadastro.html?rede=${encodeURIComponent(rede)}&colecao=despesas&retorno=${retorno}`;
            });
        }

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
                const btnAnalise = e.target.closest('[data-analisar-prestacao]');
                if (btnAnalise) {
                    const p = (estado.dados.pedidos || []).find(x => String(x.id) === String(btnAnalise.dataset.analisarPrestacao));
                    if (p && typeof window.__cgtAbrirModalParecerPrestacao === 'function') {
                        window.__cgtAbrirModalParecerPrestacao(p);
                    }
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

        const selPpg = document.getElementById('filtro-ppg');
        if (selPpg) {
            selPpg.addEventListener('change', e => {
                estado.ppg = e.target.value;
                atualizarBotaoFiltros();
                renderPorIes();
                renderCentralPedidos();
            });
        }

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
        return lista.sort((a, b) => String(a).localeCompare(String(b)));
    }

    const fmtMoedaLocal = window.CGT.fmtMoeda;

    const COMPROMISSOS = [
        { cod: 'I_ATIVIDADES_LETIVAS_INT', num: 'I', rot: tr('Atividades letivas internacionais'), grupo: 'proposta' },
        { cod: 'II_PAGINAS_PPG_IDIOMAS', num: 'II', rot: tr('Páginas dos PPGs em outros idiomas'), grupo: 'proposta' },
        { cod: 'III_TREINAMENTO_CAPACITACAO', num: 'III', rot: tr('Treinamento e capacitação'), grupo: 'proposta' },
        { cod: 'IV_ACOLHIMENTO_VISITANTES', num: 'IV', rot: tr('Acolhimento a visitantes'), grupo: 'proposta' },
        { cod: 'V_COMPARTILHAMENTO_IDIOMAS', num: 'V', rot: tr('Compartilhamento linguístico'), grupo: 'proposta' },
        { cod: 'VI_MANUTENCAO_INSTITUCIONAL', num: 'VI', rot: tr('Manutenção institucional'), grupo: 'edital' },
        { cod: 'VII_ASSINATURAS_ANUIDADES', num: 'VII', rot: tr('Assinaturas e anuidades'), grupo: 'edital' },
        { cod: 'VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS', num: 'VIII', rot: tr('Locação de equipamentos'), grupo: 'edital' },
    ];
    const ALIAS_COMPROMISSO = {
        II_PAGINAS_PPG_LE: 'II_PAGINAS_PPG_IDIOMAS',
        III_CAPACITACAO_EQUIPE: 'III_TREINAMENTO_CAPACITACAO',
    };
    const COMPROMISSOS_PROPOSTA = COMPROMISSOS.filter(c => c.grupo === 'proposta').map(c => c.cod);
    const CONTRAPARTIDAS_EDITAL = COMPROMISSOS.filter(c => c.grupo === 'edital').map(c => c.cod);
    const TODOS_ITENS_CP = COMPROMISSOS.map(c => c.cod);
    const ehObrigatoriaEdital = (cod) => CONTRAPARTIDAS_EDITAL.includes(cod);
    const rotuloGrupoCp = (cod) => ehObrigatoriaEdital(cod)
        ? tr('Contrapartida obrigatória do Edital')
        : tr('Compromisso da proposta');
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
            + '<button type="button" class="tb-dropdown-btn" data-tb-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="' + esc(tr('Opções')) + '" aria-label="' + esc(rotulo) + '">'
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

    function renderRepassesExecucao() {
        const repassesBrutos = estado.repasses || [];
        const cartao = estado.usoCartao || null;
        const despesasBrutas = estado.despesas || [];
        const devolucoesBrutas = estado.devolucoes || [];
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || (window.CGT && window.CGT.REDE) || '';
        const retorno = encodeURIComponent(window.location.pathname + '#repasses-execucao');

        const selAno = document.getElementById('orc-rx-filtro-ano');
        const selIes = document.getElementById('orc-rx-filtro-ies');
        const selInst = document.getElementById('orc-rx-filtro-inst');
        const inpBusca = document.getElementById('orc-rx-busca');

        const anosSet = new Set();
        const iesSet = new Set();
        [...repassesBrutos, ...despesasBrutas, ...devolucoesBrutas].forEach(x => {
            const a = x && (x.ano || x.exercicio);
            if (a) anosSet.add(String(a));
            if (x && x.ies) iesSet.add(String(x.ies).trim().toUpperCase());
        });
        if (selAno) {
            const vAno = selAno.value;
            selAno.innerHTML = '<option value="">' + esc(tr('Todos os exercícios')) + '</option>'
                + [...anosSet].sort((a, b) => Number(a) - Number(b) || a.localeCompare(b)).map(a => '<option value="' + esc(a) + '">' + esc(a) + '</option>').join('');
            if (vAno && anosSet.has(vAno)) selAno.value = vAno;
        }
        if (selIes) {
            const vIes = selIes.value;
            selIes.innerHTML = '<option value="">' + esc(tr('Todas as instituições')) + '</option>'
                + [...iesSet].sort((a, b) => a.localeCompare(b)).map(i => '<option value="' + esc(i) + '">' + esc(i) + '</option>').join('');
            if (vIes && iesSet.has(vIes)) selIes.value = vIes;
        }

        const fAno = selAno ? selAno.value : '';
        const fIes = selIes ? selIes.value : '';
        const fInst = selInst ? selInst.value : '';
        const fBusca = inpBusca ? String(inpBusca.value || '').trim().toLowerCase() : '';

        const passaComum = (x, camposTexto) => {
            const anoX = String(x.ano || x.exercicio || '');
            const iesX = String(x.ies || '').trim().toUpperCase();
            if (fAno && anoX !== fAno) return false;
            if (fIes && iesX !== fIes) return false;
            if (fBusca) {
                const hay = camposTexto.map(v => String(v || '').toLowerCase()).join(' ');
                if (!hay.includes(fBusca)) return false;
            }
            return true;
        };

        const repasses = repassesBrutos.filter(r => {
            if (fInst && String(r.tipo_instrumento || '').toLowerCase() !== fInst.toLowerCase()) return false;
            return passaComum(r, [r.numero_auxpe, r.numero_processo, r.tipo_instrumento, r.ies, r.situacao]);
        });
        const despesas = despesasBrutas.filter(d =>
            passaComum(d, [d.descricao, d.tipo_despesa, d.meio_pagamento, d.favorecido, d.numero_documento, d.ies])
        );
        const devolucoes = devolucoesBrutas.filter(g =>
            passaComum(g, [g.numero_gru, g.motivo, g.natureza, g.ies])
        );

        const totalRepassado = repasses.reduce((s, r) => s + num(r.valor_repassado || r.valor_total), 0);
        const totalExecutado = despesas
            .filter(d => String(d.tipo_despesa || '').toLowerCase() !== 'devolucao')
            .reduce((s, d) => s + num(d.valor), 0);
        const totalDevolvido = devolucoes.reduce((s, g) => s + num(g.valor), 0)
            + despesas.filter(d => String(d.tipo_despesa || '').toLowerCase() === 'devolucao').reduce((s, d) => s + num(d.valor), 0);
        const saldoConta = totalRepassado - totalExecutado - totalDevolvido;

        const contKpis = document.getElementById('orc-repasses-kpis');
        if (contKpis) {
            contKpis.innerHTML = ''
                + '<div class="orc-rx-kpi"><span class="orc-rx-kpi-lbl">' + esc(tr('Repassado')) + '</span>'
                    + '<strong class="orc-rx-kpi-val">' + esc(fmtMoeda(totalRepassado)) + '</strong>'
                    + '<span class="orc-rx-kpi-sub">' + esc(tr('%{n} repasses no recorte', { n: repasses.length })) + '</span></div>'
                + '<div class="orc-rx-kpi"><span class="orc-rx-kpi-lbl">' + esc(tr('Executado')) + '</span>'
                    + '<strong class="orc-rx-kpi-val">' + esc(fmtMoeda(totalExecutado)) + '</strong>'
                    + '<span class="orc-rx-kpi-sub">' + esc(tr('%{n} despesas lançadas', { n: despesas.length })) + '</span></div>'
                + '<div class="orc-rx-kpi"><span class="orc-rx-kpi-lbl">' + esc(tr('Saldo em Conta/Cartão')) + '</span>'
                    + '<strong class="orc-rx-kpi-val' + (saldoConta < 0 ? ' orc-oe-neg' : '') + '">' + esc(fmtMoeda(saldoConta)) + '</strong>'
                    + '<span class="orc-rx-kpi-sub">' + esc(tr('Repassado − Executado − Devolvido')) + '</span></div>'
                + '<div class="orc-rx-kpi"><span class="orc-rx-kpi-lbl">' + esc(tr('Devolvido via GRU')) + '</span>'
                    + '<strong class="orc-rx-kpi-val">' + esc(fmtMoeda(totalDevolvido)) + '</strong>'
                    + '<span class="orc-rx-kpi-sub">' + esc(tr('%{n} devoluções registradas', { n: devolucoes.length })) + '</span></div>';
        }

        const fmtDataBr = v => (v ? String(v).slice(0, 10).split('-').reverse().join('/') : '—');

        const contRep = document.getElementById('orc-repasses-conteudo');
        if (contRep) {
            contRep.innerHTML = !repasses.length
                ? '<p class="tb-vazio">' + esc(tr('Nenhum repasse encontrado para os filtros selecionados.')) + '</p>'
                : '<div class="tb-wrap"><table class="tb-tabela"><thead><tr>'
                    + '<th>' + esc(tr('Instrumento')) + '</th>'
                    + '<th>' + esc(tr('Nº AUXPE / Processo SEI')) + '</th>'
                    + '<th>' + esc(tr('IES / Exercício')) + '</th>'
                    + '<th>' + esc(tr('Data')) + '</th>'
                    + '<th class="tb-num">' + esc(tr('Valor repassado')) + '</th>'
                    + '<th>' + esc(tr('Situação')) + '</th>'
                    + '<th class="tb-col-acao" aria-label="' + esc(tr('Ações')) + '"></th>'
                    + '</tr></thead><tbody>'
                    + repasses.map(r => {
                        const editUrl = `/redes/cadastro.html?rede=${encodeURIComponent(rede)}&colecao=repasses&id=${encodeURIComponent(r.id)}&retorno=${retorno}`;
                        const proc = [r.numero_auxpe, r.numero_processo].filter(Boolean).join(' · ') || '—';
                        return '<tr>'
                            + '<td><strong>' + esc(String(r.tipo_instrumento || '—').toUpperCase()) + '</strong></td>'
                            + '<td>' + esc(proc) + '</td>'
                            + '<td>' + esc(r.ies || tr('Rede')) + (r.ano ? ' · ' + esc(r.ano) : '') + '</td>'
                            + '<td>' + esc(fmtDataBr(r.data_repasse)) + '</td>'
                            + '<td class="tb-num">' + esc(fmtMoeda(r.valor_repassado || r.valor_total || 0)) + '</td>'
                            + '<td><span class="tb-badge tb-neutro">' + esc(r.situacao || tr('registrado')) + '</span></td>'
                            + '<td class="tb-col-acao"><a class="tb-btn tb-btn-secundario" href="' + esc(editUrl) + '">' + esc(tr('Editar')) + '</a></td>'
                            + '</tr>';
                    }).join('')
                    + '</tbody></table></div>';
        }
        const contCount = document.getElementById('orc-repasses-count');
        if (contCount) contCount.textContent = tr('%{n} registros', { n: repasses.length });

        const contCartao = document.getElementById('orc-cartao-conteudo');
        if (contCartao) {
            const limSaqDia = num((cartao && cartao.limite_saques_dia) || 5);
            const maxSaqDia = num(cartao && cartao.max_saques_dia);
            const limSaqMes = num((cartao && cartao.limite_saques_mes) || 40000);
            const valSaqMes = num(cartao && cartao.maior_valor_saques_mes);
            const limBolMes = num((cartao && cartao.limite_boletos_mes) || 120000);
            const valBolMes = num(cartao && cartao.maior_valor_boletos_mes);
            const pct = (v, lim) => (lim > 0 ? Math.min(100, Math.round((v / lim) * 100)) : 0);

            const hojeIso = new Date().toISOString().slice(0, 10);
            const habs = repassesBrutos
                .map(r => ({ ies: r.ies || tr('Rede'), ate: r.habilitacao_exterior_ate }))
                .filter(h => h.ate);
            const habHtml = !habs.length
                ? '<span class="tb-badge tb-neutro">' + esc(tr('Não informada')) + '</span>'
                : habs.map(h => {
                    const ativa = String(h.ate).slice(0, 10) >= hojeIso;
                    return '<span class="tb-badge ' + (ativa ? 'tb-ok' : 'tb-danger') + '">'
                        + esc(h.ies) + ': ' + esc(ativa ? tr('Habilitado até %{data}', { data: fmtDataBr(h.ate) }) : tr('Vencido em %{data}', { data: fmtDataBr(h.ate) }))
                        + '</span>';
                }).join(' ');

            const medidor = (titulo, valorFmt, tetoFmt, pctVal, estouro) =>
                '<div class="orc-cartao-medidor' + (estouro ? ' orc-oe-uso-estouro' : '') + '">'
                    + '<div class="orc-cartao-medidor-cab"><span class="tb-lbl">' + esc(titulo) + '</span><strong>' + esc(valorFmt) + ' / ' + esc(tetoFmt) + '</strong></div>'
                    + '<div class="orc-oe-uso-barra"><span style="width:' + pctVal + '%"></span></div>'
                + '</div>';

            contCartao.innerHTML = '<div class="orc-cartao-grade">'
                + medidor(tr('Saques/dia (pico)'), String(maxSaqDia), tr('%{n} saques/dia', { n: limSaqDia }), pct(maxSaqDia, limSaqDia), Boolean(cartao && cartao.excede_limite_saques_dia))
                + medidor(tr('Saques/mês (maior)'), fmtMoeda(valSaqMes), fmtMoeda(limSaqMes), pct(valSaqMes, limSaqMes), Boolean(cartao && cartao.excede_limite_saques_mes))
                + medidor(tr('Boletos/mês (maior)'), fmtMoeda(valBolMes), fmtMoeda(limBolMes), pct(valBolMes, limBolMes), Boolean(cartao && cartao.excede_limite_boletos_mes))
                + '<div class="orc-cartao-medidor">'
                    + '<div class="orc-cartao-medidor-cab"><span class="tb-lbl">' + esc(tr('Habilitação para uso no exterior')) + '</span></div>'
                    + '<div>' + habHtml + '</div>'
                + '</div>'
                + '</div>'
                + (cartao && (cartao.excede_limite_boletos_mes || cartao.excede_limite_saques_mes || cartao.excede_limite_boletos_dia || cartao.excede_limite_saques_dia || cartao.excede_limite_ted_dia)
                    ? '<p class="tb-alerta">' + esc(tr('Algum limite do Cartão BB foi excedido no período — verifique os lançamentos.')) + '</p>'
                    : '');
        }

        const contDesp = document.getElementById('orc-despesas-conteudo');
        if (contDesp) {
            contDesp.innerHTML = !despesas.length
                ? '<p class="tb-vazio">' + esc(tr('Nenhuma despesa registrada no recorte.')) + '</p>'
                : '<div class="tb-wrap"><table class="tb-tabela"><thead><tr>'
                    + '<th>' + esc(tr('Data')) + '</th>'
                    + '<th>' + esc(tr('Tipo')) + '</th>'
                    + '<th>' + esc(tr('Descrição / Favorecido')) + '</th>'
                    + '<th>' + esc(tr('Meio de pagamento')) + '</th>'
                    + '<th>' + esc(tr('IES / Exercício')) + '</th>'
                    + '<th class="tb-num">' + esc(tr('Valor')) + '</th>'
                    + '<th class="tb-col-acao" aria-label="' + esc(tr('Ações')) + '"></th>'
                    + '</tr></thead><tbody>'
                    + despesas.map(d => {
                        const editUrl = `/redes/cadastro.html?rede=${encodeURIComponent(rede)}&colecao=despesas&id=${encodeURIComponent(d.id)}&retorno=${retorno}`;
                        return '<tr>'
                            + '<td>' + esc(fmtDataBr(d.data_despesa || d.data)) + '</td>'
                            + '<td>' + esc(d.tipo_despesa === 'devolucao' ? tr('Devolução (GRU)') : (d.tipo_despesa || '—')) + '</td>'
                            + '<td>' + esc(d.descricao || d.favorecido || '—') + '</td>'
                            + '<td>' + esc(d.meio_pagamento || '—') + '</td>'
                            + '<td>' + esc(d.ies || tr('Rede')) + (d.exercicio ? ' · ' + esc(d.exercicio) : '') + '</td>'
                            + '<td class="tb-num">' + esc(fmtMoeda(d.valor || 0)) + '</td>'
                            + '<td class="tb-col-acao"><a class="tb-btn tb-btn-secundario" href="' + esc(editUrl) + '">' + esc(tr('Editar')) + '</a></td>'
                            + '</tr>';
                    }).join('')
                    + '</tbody></table></div>';
        }
        const contDespCount = document.getElementById('orc-despesas-count');
        if (contDespCount) contDespCount.textContent = tr('%{n} registros', { n: despesas.length });

        const contDev = document.getElementById('orc-devolucoes-conteudo');
        if (contDev) {
            contDev.innerHTML = !devolucoes.length
                ? '<p class="tb-vazio">' + esc(tr('Nenhuma devolução via GRU registrada no recorte.')) + '</p>'
                : '<div class="tb-wrap"><table class="tb-tabela"><thead><tr>'
                    + '<th>' + esc(tr('Data')) + '</th>'
                    + '<th>' + esc(tr('Nº GRU')) + '</th>'
                    + '<th>' + esc(tr('Natureza')) + '</th>'
                    + '<th>' + esc(tr('Motivo')) + '</th>'
                    + '<th>' + esc(tr('IES / Exercício')) + '</th>'
                    + '<th class="tb-num">' + esc(tr('Valor')) + '</th>'
                    + '<th class="tb-col-acao" aria-label="' + esc(tr('Ações')) + '"></th>'
                    + '</tr></thead><tbody>'
                    + devolucoes.map(g => '<tr>'
                        + '<td>' + esc(fmtDataBr(g.data_devolucao)) + '</td>'
                        + '<td><strong>' + esc(g.numero_gru || '—') + '</strong></td>'
                        + '<td>' + esc(g.natureza === 'valor_ja_executado' ? tr('Valor já executado') : tr('Saldo não executado')) + '</td>'
                        + '<td>' + esc(g.motivo || '—') + '</td>'
                        + '<td>' + esc(g.ies || tr('Rede')) + (g.exercicio ? ' · ' + esc(g.exercicio) : '') + '</td>'
                        + '<td class="tb-num">' + esc(fmtMoeda(g.valor || 0)) + '</td>'
                        + '<td class="tb-col-acao"><button type="button" class="tb-btn tb-btn-secundario" data-editar-devolucao="' + esc(g.id) + '">' + esc(tr('Editar')) + '</button></td>'
                        + '</tr>').join('')
                    + '</tbody></table></div>';
            contDev.querySelectorAll('[data-editar-devolucao]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const g = (estado.devolucoes || []).find(x => String(x.id) === String(btn.dataset.editarDevolucao));
                    if (g && typeof window.__cgtAbrirModalDevolucao === 'function') window.__cgtAbrirModalDevolucao(g);
                });
            });
        }
        const contDevCount = document.getElementById('orc-devolucoes-count');
        if (contDevCount) contDevCount.textContent = tr('%{n} registros', { n: devolucoes.length });
    }

    function renderContrapartidasEFaps() {
        const cList = estado.contrapartidas || [];
        const fList = estado.faps || [];
        if (!estado.cpFiltro) estado.cpFiltro = { ies: '', cod: '', status: '', pagina: 1 };
        const filtro = estado.cpFiltro;
        const secCp = document.getElementById('orc-contrapartidas-secao');
        const secFap = document.getElementById('orc-faps-secao');
        const roteiroCp = document.getElementById('orc-cp-roteiro');

        // Cobertura: compromissos da proposta (I–V) e contrapartidas obrigatórias do Edital (VI–VIII) por IES no exercício.
        const cob = estado.coberturaContrapartidas || null;
        const iesRede = (cob && Array.isArray(cob.ies_rede) && cob.ies_rede.length)
            ? cob.ies_rede
            : obterIesRede();
        const exCob = Number(estado.exercicio) || Math.max(0, ...cList.map(c => Number(c.exercicio) || 0)) || new Date().getFullYear();
        const temPar = new Set(cList.filter(c => Number(c.exercicio) === exCob).map(c => c.ies + '|' + codCompromisso(c)));
        const faltando = [];
        iesRede.forEach(ies => TODOS_ITENS_CP.forEach(cod => {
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
        const meta = iesRede.length * TODOS_ITENS_CP.length;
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
                  + esc(tr('Faltam %{n} de %{meta} itens (I–VIII) em %{ex}: %{lista}', {
                      n: faltando.length,
                      meta,
                      ex: exCob,
                      lista: faltando.slice(0, 6).map(f => f.ies + ' ' + (compromissoDe(f.cod) || {}).num).join(', ')
                          + (faltando.length > 6 ? '…' : ''),
                  })) + '</span>'
                : (meta ? '<span class="orc-cp-ok"><i class="fi fi-rr-check-circle" aria-hidden="true"></i> '
                          + esc(tr('%{meta} de %{meta} itens (I–VIII) registrados em %{ex}', { meta, ex: exCob })) + '</span>' : '');
            const sit = (ies, cod) => {
                const c = cList.find(x => x.ies === ies && codCompromisso(x) === cod && Number(x.exercicio) === exCob);
                if (!c) return { cls: 'aviso', rot: tr('não registrada'), id: '' };
                if (c.status === 'cumprida' || c.arquivo_id) return { cls: 'ok', rot: tr('comprovada'), id: c.id };
                if (c.status === 'nao_cumprida') return { cls: 'critico', rot: tr('não cumprida'), id: c.id };
                return { cls: 'neutro', rot: tr('%{st}, sem comprovação', { st: (STATUS_CP[c.status] || { rot: tr('Ofertada') }).rot.toLowerCase() }), id: c.id };
            };
            const comprovadas = iesRede.reduce((n, ies) => n + TODOS_ITENS_CP.filter(cod => sit(ies, cod).cls === 'ok').length, 0);
            const matriz = iesRede.length ? '<div class="orc2-matriz-wrap"><table class="orc2-matriz">'
                + '<caption class="gv-sr">' + esc(tr('Compromissos da proposta (I–V) e contrapartidas obrigatórias do Edital (VI–VIII) por IES em %{ex}', { ex: exCob })) + '</caption>'
                + '<thead>'
                  + '<tr class="orc2-matriz-grupos">'
                    + '<th rowspan="2" scope="col">' + esc(tr('IES')) + '</th>'
                    + '<th colspan="' + COMPROMISSOS_PROPOSTA.length + '" scope="colgroup" class="orc2-matriz-grupo orc2-matriz-grupo--proposta">' + esc(tr('Compromisso da proposta (I–V)')) + '</th>'
                    + '<th colspan="' + CONTRAPARTIDAS_EDITAL.length + '" scope="colgroup" class="orc2-matriz-grupo orc2-matriz-grupo--edital" title="' + esc(tr('Edital 13.5 / Manual AUXPE')) + '">' + esc(tr('Contrapartida obrigatória do Edital (VI–VIII)')) + '</th>'
                  + '</tr>'
                  + '<tr>' + TODOS_ITENS_CP.map(cod => {
                    const c = compromissoDe(cod);
                    const clsEd = ehObrigatoriaEdital(cod) ? ' class="orc2-matriz-col--edital"' : '';
                    return '<th scope="col"' + clsEd + ' title="' + esc(rotuloGrupoCp(cod) + ' · ' + c.rot) + '">' + esc(c.num) + '<span>' + esc(c.rot) + '</span></th>';
                }).join('') + '</tr>'
                + '</thead><tbody>'
                + iesRede.map(ies => '<tr><th scope="row">' + esc(ies) + '</th>' + TODOS_ITENS_CP.map(cod => {
                    const st = sit(ies, cod);
                    const c = compromissoDe(cod);
                    const grp = rotuloGrupoCp(cod);
                    return '<td' + (ehObrigatoriaEdital(cod) ? ' class="orc2-matriz-col--edital"' : '') + '>'
                        + '<button type="button" class="orc2-cel" data-cp-cel="' + esc(String(st.id)) + '"'
                        + ' aria-label="' + esc(ies + ', ' + grp + ' ' + c.num + ' (' + c.rot + '): ' + st.rot) + '" title="' + esc(grp + ' · ' + st.rot) + '">'
                        + '<span class="gv-dot gv-dot--' + st.cls + '"></span></button></td>';
                }).join('') + '</tr>').join('')
                + '</tbody></table></div>'
                + '<div class="orc2-legenda orc2-legenda--esq" aria-hidden="true">'
                  + '<span><span class="gv-dot gv-dot--ok"></span>' + esc(tr('Comprovada')) + '</span>'
                  + '<span><span class="gv-dot gv-dot--neutro"></span>' + esc(tr('Ofertada, sem comprovação')) + '</span>'
                  + '<span><span class="gv-dot gv-dot--aviso"></span>' + esc(tr('Não registrada')) + '</span>'
                + '</div>' : '';

            const cobAlertas = [];
            if (cob) {
                const editalFaltantes = Array.isArray(cob.obrigatorias_nao_declaradas) ? cob.obrigatorias_nao_declaradas : [];
                const iesSem = Array.isArray(cob.ies_sem_contrapartida) ? cob.ies_sem_contrapartida : [];
                const naoCumpridas = Array.isArray(cob.nao_cumpridas) ? cob.nao_cumpridas : [];
                if (editalFaltantes.length) {
                    const nums = editalFaltantes.map(cod => {
                        const c = compromissoDe(cod);
                        return c ? c.num + ' (' + c.rot + ')' : cod;
                    }).join(', ');
                    cobAlertas.push('<span class="orc-cp-falta"><i class="fi fi-rr-exclamation" aria-hidden="true"></i> '
                        + esc(tr('Edital 13.5 / Manual AUXPE — Contrapartidas obrigatórias do Edital sem declaração na rede: %{itens}', { itens: nums })) + '</span>');
                }
                if (iesSem.length) {
                    cobAlertas.push('<span class="orc-cp-falta"><i class="fi fi-rr-exclamation" aria-hidden="true"></i> '
                        + esc(tr('IES sem contrapartida registrada: %{lista}', { lista: iesSem.join(', ') })) + '</span>');
                }
                if (naoCumpridas.length) {
                    cobAlertas.push('<span class="orc-cp-falta"><i class="fi fi-rr-exclamation" aria-hidden="true"></i> '
                        + esc(tr('%{n} contrapartida(s) marcada(s) como não cumprida(s)', { n: naoCumpridas.length })) + '</span>');
                }
                if (cob.atende_regra) {
                    cobAlertas.push('<span class="orc-cp-ok"><i class="fi fi-rr-check-circle" aria-hidden="true"></i> '
                        + esc(tr('Cobertura obrigatória do Edital (VI–VIII) e por IES atendida')) + '</span>');
                }
            }
            const cobHTML = cobAlertas.length ? '<div class="orc-cp-cobertura">' + cobAlertas.join('') + '</div>' : '';

            const cSub = document.getElementById('orc-contrapartidas-count');
            if (cSub) {
                const registradas = meta - faltando.length;
                const compTxt = comprovadas
                    ? (comprovadas === 1 ? tr('1 comprovado') : tr('%{n} comprovados', { n: comprovadas }))
                    : tr('nenhum comprovado ainda');
                cSub.textContent = tr('%{reg} de %{meta} itens (I–VIII) registrados em %{ex} · %{comp}', {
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
                + cobHTML
                + (totalC > 0 ? '<p class="orc2-nota">' + tr('Valor estimado das contrapartidas: <b>%{v}</b>', { v: esc(fmtMoedaLocal(totalC)) }) + '</p>' : '');
        }

        const cHost = document.getElementById('orc-contrapartidas-conteudo');
        const cSecao = document.getElementById('orc-contrapartidas-secao');
        const cCabAcoes = cSecao && cSecao.querySelector('.tb-cab-acoes');
        const garantirFiltrosCp = (html) => {
            if (!cCabAcoes) return;
            let box = document.getElementById('orc-cp-filtros');
            if (!html) {
                if (box) box.remove();
                return;
            }
            if (!box) {
                box = document.createElement('div');
                box.id = 'orc-cp-filtros';
                box.className = 'tb-barra-linha tb-barra-linha--inline';
                cCabAcoes.insertBefore(box, cCabAcoes.firstChild);
            }
            box.innerHTML = html;
        };
        if (cHost) {
            if (!cList.length) {
                garantirFiltrosCp('');
                cHost.innerHTML = '<p class="cf-implant-vazio">' + esc(tr('Nenhuma contrapartida institucional registrada ainda.')) + '</p>';
            } else {
                const unicos = (fn) => Array.from(new Set(cList.map(fn).filter(Boolean)));
                const iesOpts = unicos(c => c.ies).sort((a, b) => String(a).localeCompare(String(b)));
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
                    const badgeTipo = comp
                        ? (ehObrigatoriaEdital(cod)
                            ? '<span class="tb-badge tb-alerta orc-cp-tipo-badge" title="' + esc(tr('Edital 13.5 / Manual AUXPE')) + '">' + esc(tr('Contrapartida obrigatória do Edital')) + '</span>'
                            : '<span class="tb-badge tb-neutro orc-cp-tipo-badge">' + esc(tr('Compromisso da proposta')) + '</span>')
                        : '';
                    return '<tr>'
                        + '<td class="orc-cp-col-comp">'
                          + '<div class="orc-cp-comp-linha">'
                            + (comp ? '<span class="orc-cp-num">' + esc(comp.num) + '</span>' + '<span class="orc-cp-comp-rot">' + esc(comp.rot) + '</span>'
                                    : '<span class="orc-cp-comp-rot">' + esc(cod || '—') + '</span>')
                          + '</div>'
                          + badgeTipo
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

                garantirFiltrosCp(
                    '<select class="tb-filtro-select" data-cp-filtro="ies" aria-label="' + esc(tr('Filtrar por IES')) + '">'
                      + opt('', tr('Todas as IES'), filtro.ies) + iesOpts.map(v => opt(v, v, filtro.ies)).join('') + '</select>'
                    + '<select class="tb-filtro-select" data-cp-filtro="cod" aria-label="' + esc(tr('Filtrar por compromisso ou contrapartida')) + '">'
                      + opt('', tr('Compromisso / Contrapartida'), filtro.cod)
                      + codOpts.map(v => { const k = compromissoDe(v); return opt(v, k ? k.num + ' · ' + k.rot : v, filtro.cod); }).join('') + '</select>'
                    + '<select class="tb-filtro-select" data-cp-filtro="status" aria-label="' + esc(tr('Filtrar por status')) + '">'
                      + opt('', tr('Todos os status'), filtro.status)
                      + stOpts.map(v => opt(v, (STATUS_CP[v] || { rot: v }).rot, filtro.status)).join('') + '</select>'
                );
                cHost.innerHTML = '<div class="tb-wrap mt-2"><table class="tb-tabela orc-cp-tabela">'
                    + '<thead><tr>'
                      + '<th>' + esc(tr('Compromisso / Contrapartida')) + '</th><th>' + esc(tr('IES')) + '</th><th>' + esc(tr('Descrição')) + '</th>'
                      + (mostraEx ? '<th>' + esc(tr('Exercício')) + '</th>' : '')
                      + (mostraValor ? '<th class="tb-num">' + esc(tr('Valor estimado')) + '</th>' : '')
                      + '<th>' + esc(tr('Status')) + '</th><th>' + esc(tr('Comprovação')) + '</th><th class="tb-col-acao" aria-label="' + esc(tr('Ações')) + '"></th>'
                    + '</tr></thead>'
                    + '<tbody>' + (pagina.length ? pagina.map(linhaHTML).join('')
                        : '<tr><td colspan="' + (ncol + 1) + '" class="tb-nada tb-nada--pad">' + esc(tr('Nenhuma contrapartida para os filtros selecionados.')) + '</td></tr>')
                    + '</tbody></table></div>'
                  + window.CGT.paginacaoHTML({
                        pagina: filtro.pagina,
                        porPagina: CP_POR_PAGINA,
                        total,
                        attr: 'data-cp-pag',
                        labelNav: tr('Paginação das contrapartidas'),
                    });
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
            'modal-repasse': [tr('Informar repasse'), tr('Editar repasse')],
            'modal-devolucao': [tr('Registrar Devolução via GRU'), tr('Editar Devolução via GRU')],
        };
        const limparStatusModal = (st) => {
            if (!st) return;
            st.textContent = '';
            if (st.classList.contains('mb-status')) st.classList.remove('mb-erro');
            else st.classList.add('is-hidden');
        };
        const mostrarErroModal = (st, msg) => {
            if (!st) return;
            st.textContent = msg;
            if (st.classList.contains('mb-status')) st.classList.add('mb-erro');
            else st.classList.remove('is-hidden');
        };
        // item = registro a editar (ou null para cadastro novo).
        const abrirModal = (id, item) => {
            const dlg = document.getElementById(id);
            if (!dlg) return;
            const form = dlg.querySelector('form');
            if (form) form.reset();
            limparStatusModal(dlg.querySelector('[id$="-status"]'));
            const iesList = obterIesRede();
            const vazioIes = id === 'modal-repasse' ? tr('Todas / Comitê Gestor') : tr('Selecione a IES…');
            const opts = ['<option value="">' + esc(vazioIes) + '</option>']
                .concat(iesList.map(s => `<option value="${esc(s)}">${esc(s)}</option>`))
                .join('');
            dlg.querySelectorAll('select[name="ies"], select[name="ies_beneficiaria"]').forEach(sel => {
                sel.innerHTML = opts;
            });
            const selTema = dlg.querySelector('select[name="tema_id"]');
            if (selTema) {
                const temasOrd = (estado.dados.temas || []).slice().sort((a, b) => String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR'));
                selTema.innerHTML = '<option value="">' + esc(tr('Sem tema específico')) + '</option>'
                    + temasOrd.map(t => `<option value="${esc(String(t.id))}">${esc(t.nome || String(t.id))}</option>`).join('');
            }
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
                if (id === 'modal-repasse') {
                    if (item) {
                        if (el.valor_repassado) el.valor_repassado.value = Number(item.valor_repassado || item.valor_liquido || item.valor_bruto || item.valor_total || 0) || '';
                        if (el.data_repasse) el.data_repasse.value = item.data_repasse ? String(item.data_repasse).slice(0, 10) : '';
                        setSel(el.tipo_instrumento, item.tipo_instrumento || 'ted');
                        setSel(el.ies, item.ies || '');
                        setSel(el.tema_id, item.tema_id || '');
                        if (el.numero_instrumento) el.numero_instrumento.value = item.numero_auxpe || item.numero_processo || '';
                    } else {
                        if (el.data_repasse) el.data_repasse.value = hojeISO();
                        setSel(el.tipo_instrumento, 'ted');
                    }
                }
            }
            window.CGT.abrirDialog(dlg);
        };
        window.__cgtAbrirModalRepasse = (item) => abrirModal('modal-repasse', item || null);
        const fecharModal = (id) => {
            window.CGT.fecharDialog(document.getElementById(id));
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
        document.querySelectorAll('#modal-repasse, #modal-fap, #modal-parecer-prestacao, #modal-devolucao').forEach(dlg => {
            window.CGT.ligarFechamentoDialog(dlg, () => fecharModal(dlg.id));
        });

        const btnDev = document.getElementById('btn-nova-devolucao');
        if (btnDev) btnDev.addEventListener('click', () => window.__cgtAbrirModalDevolucao && window.__cgtAbrirModalDevolucao(null));

        window.__cgtAbrirModalParecerPrestacao = (p) => {
            const dlg = document.getElementById('modal-parecer-prestacao');
            const form = document.getElementById('form-parecer-prestacao');
            if (!dlg || !form || !p) return;
            form.reset();
            limparStatusModal(document.getElementById('parecer-prestacao-status'));
            const prest = p.prestacao && typeof p.prestacao === 'object' ? p.prestacao : {};
            const el = form.elements;
            el.pedido_id.value = String(p.id);
            el.situacao.value = 'aprovada';
            el.valor_executado.value = prest.valor_executado != null ? String(Number(prest.valor_executado)) : String(Number(p.valor || p.valor_total || 0));
            el.prazo_resposta.value = '';
            el.parecer.value = '';

            const lblPrazo = document.getElementById('campo-parecer-prazo');
            if (lblPrazo) lblPrazo.hidden = true;
            if (el.prazo_resposta) el.prazo_resposta.required = false;

            const selGru = el.gru_devolucao_id;
            if (selGru) {
                const grus = (estado.devolucoes || []).filter(g => g && g.natureza === 'saldo_nao_executado' && (!p.orcamento_id || !g.orcamento_id || g.orcamento_id === p.orcamento_id));
                selGru.innerHTML = '<option value="">' + esc(tr('Sem devolução GRU vinculada')) + '</option>'
                    + grus.map(g => '<option value="' + esc(String(g.id)) + '">' + esc((g.numero_gru || 'GRU') + ' · ' + fmtMoeda(num(g.valor))) + '</option>').join('');
                if (prest.gru_devolucao_id) selGru.value = String(prest.gru_devolucao_id);
            }

            const resumo = document.getElementById('parecer-prestacao-resumo');
            if (resumo) {
                const valRes = p.valor_reservado != null ? num(p.valor_reservado) : num(p.valor || p.valor_total);
                resumo.innerHTML =
                    '<div><span class="orc-det-rotulo">' + esc(tr('Pedido')) + '</span><p class="orc-det-val orc-det-val--strong">' + esc(p.codigo || p.id) + '</p></div>'
                    + '<div><span class="orc-det-rotulo">' + esc(tr('Valor reservado')) + '</span><p class="orc-det-val">' + esc(fmtMoeda(valRes)) + '</p></div>'
                    + (prest.tipo_prestacao ? '<div><span class="orc-det-rotulo">' + esc(tr('Tipo de prestação')) + '</span><p class="orc-det-val">' + esc(prest.tipo_prestacao) + '</p></div>' : '')
                    + (prest.protocolo_sei ? '<div><span class="orc-det-rotulo">' + esc(tr('Protocolo SEI')) + '</span><p class="orc-det-val">' + esc(prest.protocolo_sei) + '</p></div>' : '')
                    + (prest.relatorio_tecnico ? '<div class="col-span-full"><span class="orc-det-rotulo">' + esc(tr('Relatório técnico')) + '</span><p class="orc-det-justificativa">' + esc(prest.relatorio_tecnico) + '</p></div>' : '');
            }
            window.CGT.abrirDialog(dlg);
        };

        const formPar = document.getElementById('form-parecer-prestacao');
        if (formPar) {
            const stPar = document.getElementById('parecer-prestacao-status');
            formPar.addEventListener('input', () => limparStatusModal(stPar));
            formPar.addEventListener('change', () => {
                limparStatusModal(stPar);
                const sit = formPar.elements.situacao.value;
                const lblPrazo = document.getElementById('campo-parecer-prazo');
                if (lblPrazo) lblPrazo.hidden = sit !== 'em_diligencia';
                if (formPar.elements.prazo_resposta) formPar.elements.prazo_resposta.required = sit === 'em_diligencia';
            });
            formPar.addEventListener('submit', async (ev) => {
                ev.preventDefault();
                const rede = (estado.sessao && estado.sessao.rede) || (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
                const token = localStorage.getItem('cgt_token');
                const headers = token ? { Authorization: 'Bearer ' + token } : {};
                const el = formPar.elements;
                const sit = el.situacao.value;
                const parecer = (el.parecer.value || '').trim();
                const prazo = el.prazo_resposta ? el.prazo_resposta.value : '';
                const valExecRaw = el.valor_executado ? el.valor_executado.value : '';
                const gruId = el.gru_devolucao_id ? el.gru_devolucao_id.value : '';

                if (sit !== 'aprovada' && !parecer) {
                    mostrarErroModal(stPar, tr('O parecer técnico é obrigatório em diligência, ressalva ou rejeição.'));
                    return;
                }
                if (sit === 'em_diligencia' && !prazo) {
                    mostrarErroModal(stPar, tr('Informe o prazo de resposta da diligência.'));
                    return;
                }
                const payload = {
                    situacao: sit,
                    parecer: parecer || null,
                    prazo_resposta: sit === 'em_diligencia' && prazo ? prazo : null,
                    valor_executado: valExecRaw !== '' ? parseFloat(valExecRaw) : null,
                    gru_devolucao_id: gruId || null,
                };
                const res = await fetch(`/api/orcamento/${encodeURIComponent(rede)}/pedidos/${encodeURIComponent(el.pedido_id.value)}/parecer-prestacao`, {
                    method: 'POST',
                    headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
                    body: JSON.stringify(payload),
                });
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    mostrarErroModal(stPar, typeof err.detail === 'string' ? err.detail : tr('Erro ao registrar parecer.'));
                    return;
                }
                fecharModal('modal-parecer-prestacao');
                await recarregar();
            });
        }

        window.__cgtAbrirModalDevolucao = (item) => {
            const dlg = document.getElementById('modal-devolucao');
            const form = document.getElementById('form-devolucao');
            if (!dlg || !form) return;
            form.reset();
            limparStatusModal(document.getElementById('devolucao-status'));
            const tit = dlg.querySelector('h3');
            if (tit && TITULOS['modal-devolucao']) tit.textContent = TITULOS['modal-devolucao'][item ? 1 : 0];
            const el = form.elements;
            if (el.orcamento_id) {
                const linhas = estado.dados && Array.isArray(estado.dados.orcamento) ? estado.dados.orcamento : [];
                el.orcamento_id.innerHTML = '<option value="">' + esc(tr('Selecione a linha orçamentária…')) + '</option>'
                    + linhas.map(l => '<option value="' + esc(String(l.id)) + '">' + esc((l.ies || tr('Rede')) + ' · ' + rotuloRubrica(l.rubrica) + (l.exercicio ? ' (' + l.exercicio + ')' : '')) + '</option>').join('');
            }
            if (el.repasse_id) {
                const reps = estado.repasses || [];
                el.repasse_id.innerHTML = '<option value="">' + esc(tr('Selecione o repasse…')) + '</option>'
                    + reps.map(r => '<option value="' + esc(String(r.id)) + '">' + esc((r.numero_auxpe || r.numero_processo || r.tipo_instrumento || 'Repasse') + ' · ' + fmtMoeda(num(r.valor_repassado || r.valor_liquido))) + '</option>').join('');
            }
            if (item) {
                el.registro_id.value = String(item.id);
                el.comprovante_arquivo_id.value = item.comprovante_arquivo_id ? String(item.comprovante_arquivo_id) : '';
                el.numero_gru.value = item.numero_gru || '';
                el.valor.value = Number(item.valor) || '';
                el.data_devolucao.value = item.data_devolucao ? String(item.data_devolucao).slice(0, 10) : '';
                el.natureza.value = item.natureza || 'saldo_nao_executado';
                el.orcamento_id.value = item.orcamento_id || '';
                el.repasse_id.value = item.repasse_id || '';
                el.motivo.value = item.motivo || '';
            } else {
                el.registro_id.value = '';
                el.comprovante_arquivo_id.value = '';
                el.data_devolucao.value = hojeISO();
            }
            window.CGT.abrirDialog(dlg);
        };

        const formDev = document.getElementById('form-devolucao');
        if (formDev) {
            const stDev = document.getElementById('devolucao-status');
            formDev.addEventListener('input', () => limparStatusModal(stDev));
            formDev.addEventListener('change', () => limparStatusModal(stDev));
            formDev.addEventListener('submit', async (ev) => {
                ev.preventDefault();
                const rede = (estado.sessao && estado.sessao.rede) || (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
                const token = localStorage.getItem('cgt_token');
                const headers = token ? { Authorization: 'Bearer ' + token } : {};
                const el = formDev.elements;
                const editId = el.registro_id.value;
                const orcId = el.orcamento_id.value || null;
                const repId = el.repasse_id.value || null;
                const numeroGru = (el.numero_gru.value || '').trim();
                const valor = parseFloat(el.valor.value || '0');
                const dataDev = el.data_devolucao.value;
                const natureza = el.natureza.value;
                const motivo = (el.motivo.value || '').trim();

                if (!orcId && !repId) {
                    mostrarErroModal(stDev, tr('Informe a linha orçamentária e/ou o repasse vinculado.'));
                    return;
                }
                if (!numeroGru || !(valor > 0) || !dataDev || !motivo) {
                    mostrarErroModal(stDev, tr('Preencha todos os campos obrigatórios da GRU.'));
                    return;
                }
                let arqId = el.comprovante_arquivo_id.value || '';
                const fileInp = el.comprovante_arquivo;
                if (fileInp && fileInp.files && fileInp.files.length) {
                    const fd = new FormData();
                    fd.append('file', fileInp.files[0]);
                    fd.append('rede', rede || 'default');
                    fd.append('categoria', 'devolucao_gru');
                    const upRes = await fetch('/api/upload', { method: 'POST', headers, body: fd });
                    if (!upRes.ok) {
                        const upErr = await upRes.json().catch(() => ({}));
                        mostrarErroModal(stDev, upErr.detail || tr('Falha ao enviar o comprovante PDF da GRU.'));
                        return;
                    }
                    const upData = await upRes.json();
                    arqId = upData.id;
                }
                if (!arqId) {
                    mostrarErroModal(stDev, tr('Anexe o comprovante da GRU em PDF.'));
                    return;
                }

                const payload = {
                    orcamento_id: orcId,
                    repasse_id: repId,
                    numero_gru: numeroGru,
                    valor: valor,
                    data_devolucao: dataDev,
                    natureza: natureza,
                    motivo: motivo,
                    comprovante_arquivo_id: arqId,
                };
                const url = `/api/orcamento/${encodeURIComponent(rede)}/devolucoes` + (editId ? '/' + encodeURIComponent(editId) : '');
                const res = await fetch(url, {
                    method: editId ? 'PUT' : 'POST',
                    headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
                    body: JSON.stringify(payload),
                });
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    mostrarErroModal(stDev, typeof err.detail === 'string' ? err.detail : tr('Erro ao salvar devolução via GRU.'));
                    return;
                }
                formDev.reset();
                fecharModal('modal-devolucao');
                await recarregar();
            });
        }

        const formRep = document.getElementById('form-repasse');
        if (formRep) {
            const stRep = document.getElementById('repasse-status');
            formRep.addEventListener('input', () => limparStatusModal(stRep));
            formRep.addEventListener('change', () => limparStatusModal(stRep));
            formRep.addEventListener('submit', async (ev) => {
                ev.preventDefault();
                const rede = (estado.sessao && estado.sessao.rede) || (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
                const token = localStorage.getItem('cgt_token');
                const headers = token ? { Authorization: 'Bearer ' + token } : {};

                const valor = parseFloat(formRep.elements.valor_repassado.value || '0');
                const dataRep = formRep.elements.data_repasse.value;
                const instr = formRep.elements.tipo_instrumento.value;
                if (!(valor > 0)) {
                    mostrarErroModal(stRep, tr('Informe um valor de repasse maior que zero.'));
                    return;
                }
                if (!dataRep) {
                    mostrarErroModal(stRep, tr('Informe a data do repasse.'));
                    return;
                }

                const payload = {
                    valor_repassado: valor,
                    data_repasse: dataRep,
                    tipo_instrumento: instr,
                    ies: (formRep.elements.ies && formRep.elements.ies.value) || null,
                    tema_id: (formRep.elements.tema_id && formRep.elements.tema_id.value) || null,
                    situacao: 'em_execucao',
                };
                const anoNum = parseInt(String(dataRep).slice(0, 4), 10);
                if (anoNum >= 2026 && anoNum <= 2029) payload.ano = anoNum;
                const numInst = formRep.elements.numero_instrumento ? formRep.elements.numero_instrumento.value.trim() : '';
                if (numInst) {
                    if (instr === 'auxpe') {
                        payload.numero_auxpe = numInst;
                        payload.numero_processo = null;
                    } else {
                        payload.numero_processo = numInst;
                        payload.numero_auxpe = null;
                    }
                } else {
                    payload.numero_auxpe = null;
                    payload.numero_processo = null;
                }

                const editIdR = formRep.elements.registro_id ? formRep.elements.registro_id.value : '';
                const res = await fetch(`/api/${encodeURIComponent(rede)}/repasses` + (editIdR ? '/' + encodeURIComponent(editIdR) : ''), {
                    method: editIdR ? 'PUT' : 'POST',
                    headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
                    body: JSON.stringify(payload),
                });
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    mostrarErroModal(stRep, typeof err.detail === 'string' ? err.detail : tr('Erro ao salvar repasse.'));
                    return;
                }
                formRep.reset();
                fecharModal('modal-repasse');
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

            pane2.addEventListener('click', async (ev) => {
                const pag = ev.target.closest('[data-cp-pag]');
                if (pag && !pag.disabled) {
                    estado.cpFiltro.pagina += pag.getAttribute('data-cp-pag') === 'prox' ? 1 : -1;
                    renderContrapartidasEFaps();
                    return;
                }
                const edC = ev.target.closest('[data-edit-contrapartida]');
                const edF = ev.target.closest('[data-edit-fap]');
                if (edC || edF) {
                    if (window.CGT && window.CGT.fecharDropdowns) window.CGT.fecharDropdowns(pane2);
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
                if (window.CGT && window.CGT.fecharDropdowns) window.CGT.fecharDropdowns(pane2);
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
