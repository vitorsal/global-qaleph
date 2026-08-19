/* ============================================================
 * orcamento.js — Orçamento e execução (CAPES Global · teste)
 *
 * O que a sidebar antiga não tinha: a camada financeira inteira. `pedidos` é
 * o pedido interno, não a execução — quanto foi aprovado, empenhado e gasto
 * por rubrica e por exercício vive aqui.
 *
 * O teto do programa é ANUAL e o remanejamento entre exercícios é vedado, por
 * isso o corte primário é o exercício, não o total: um número consolidado de
 * quatro anos esconde exatamente o que a CAPES cobra.
 * ============================================================ */
(() => {
    'use strict';

    const { carregar, esc, carregando, fmtMoeda } = window.CGT;

    // `pedidos` e `projetos` não têm tabela nesta tela: entram para alimentar o
    // funil por IFES. O tema do pedido sai do projeto quando ele não o carrega,
    // e é esse caminho que permite cruzar IFES × tema.
    const COLECOES = ['orcamento', 'despesas', 'bolsas_cotas', 'repasses',
                      'contrapartidas', 'faps', 'pedidos', 'projetos'];

    const estado = { dados: {}, exercicio: '', sessao: null };

    /* ---------- KPIs ---------- */

    function num(v) { return Number(v) || 0; }

    function linhasDoExercicio() {
        const todas = estado.dados.orcamento || [];
        if (!estado.exercicio) return todas;
        return todas.filter(l => String(l.exercicio || '') === estado.exercicio);
    }

    /**
     * O que o pedido aprovado faz com o saldo.
     *
     * Aprovado deixa de ser promessa: a partir do "sim" aquele dinheiro tem
     * dono, e some do que a rede pode comprometer com outra coisa. So' que ele
     * ainda NAO foi gasto — e a diferenca entre as duas coisas e' o que a CAPES
     * le no percentual de execucao.
     *
     * Por isso tres faixas, e nao duas:
     *
     *   reservado   aprovado, uso ainda nao terminou. Dinheiro com dono.
     *   executado   o uso passou ou a prestacao anda. Dinheiro que saiu.
     *   sem prestar o uso terminou e a prestacao nao veio. E' executado
     *               tambem — mas com pendencia, e vale ver separado.
     *
     * A classificacao e' a MESMA de `faixaDoPedido`, que o funil por IFES ja'
     * usava: duas contas do mesmo dinheiro com regras diferentes fariam a
     * tela discordar de si mesma na mesma pagina.
     */
    function saldoDosPedidos() {
        const hoje = new Date().toISOString().slice(0, 10);
        const ex = estado.exercicio;
        const acc = { reservado: 0, executado: 0, sem_prestar: 0 };
        (estado.dados.pedidos || []).forEach(p => {
            if (!p || !PEDIDO_VALE.has(p.status)) return;
            const per = periodoDeUso(p);
            if (ex && !noExercicio(p, per, ex)) return;
            const v = num(p.valor);
            const faixa = faixaDoPedido(p, per, hoje);
            if (faixa === 'aprovado') acc.reservado += v;
            else if (faixa === 'sem_prestar') { acc.executado += v; acc.sem_prestar += v; }
            else acc.executado += v;   // 'executado' e 'prestado'
        });
        return acc;
    }

    function renderKpis() {
        const linhas = linhasDoExercicio();
        const aprovado = linhas.reduce((s, l) => s + num(l.aprovado), 0);

        // O executado sai do PEDIDO, e nao da coluna `executado` da linha de
        // orcamento. Sao duas fontes para o mesmo numero, e a que anda sozinha
        // e' esta: a coluna e' lancada a mao, o pedido se move quando alguem
        // aprova. Onde a linha tiver lancamento proprio maior, ele vence — e'
        // gasto que nao passou por pedido (repasse, taxa) e existe mesmo.
        const doPedido = saldoDosPedidos();
        const executadoLancado = linhas.reduce((s, l) => s + num(l.executado), 0);
        const executado = Math.max(doPedido.executado, executadoLancado);
        const reservado = doPedido.reservado;
        const disponivel = aprovado - reservado - executado;

        const put = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
        const temBase = linhas.length || reservado || executado;
        put('kpi-aprovado', linhas.length ? fmtMoeda(aprovado) : '—');
        put('kpi-reservado', temBase ? fmtMoeda(reservado) : '—');
        put('kpi-executado', temBase ? fmtMoeda(executado) : '—');
        put('kpi-disponivel', linhas.length ? fmtMoeda(disponivel) : '—');
        put('kpi-sem-prestar', temBase ? fmtMoeda(doPedido.sem_prestar) : '—');

        // Estourou o que foi aprovado: reservado e executado juntos passaram do
        // que a CAPES liberou. E' o unico numero desta faixa que pede acao.
        const kpiDisp = document.getElementById('kpi-disponivel');
        if (kpiDisp) kpiDisp.classList.toggle('orc-negativo', linhas.length > 0 && disponivel < 0);

        const aviso = document.getElementById('orc-aviso');
        if (!aviso) return;
        const solicitado = linhas.reduce((s, l) => s + num(l.solicitado), 0);
        if (linhas.length && disponivel < 0) {
            aviso.innerHTML = '<i class="fi fi-rr-triangle-warning" aria-hidden="true"></i> Reservado e '
                + 'executado somam ' + esc(fmtMoeda(reservado + executado)) + ', acima dos '
                + esc(fmtMoeda(aprovado)) + ' aprovados neste recorte. '
                + 'O teto é anual e o remanejamento entre exercícios é vedado.';
            aviso.hidden = false;
        } else if (solicitado > 0 && aprovado > 0 && aprovado < solicitado) {
            // O corte que a CAPES pode aplicar (até 30% do solicitado) obriga
            // readequação do plano — vale dizer quando ele existe.
            const corte = Math.round(((solicitado - aprovado) / solicitado) * 100);
            aviso.innerHTML = '<i class="fi fi-rr-triangle-warning" aria-hidden="true"></i> Aprovado '
                + corte + '% abaixo do solicitado neste recorte. '
                + 'Redução de orçamento obriga readequação do Plano de Ação.';
            aviso.hidden = false;
        } else {
            aviso.hidden = true;
        }
    }

    /* ---------- Execução por rubrica ---------- */

    function renderPorRubrica() {
        const host = document.getElementById('orc-rubricas');
        if (!host) return;
        const linhas = linhasDoExercicio();
        if (!linhas.length) {
            // O título fica; some só o corpo. Apagar o bloco inteiro deixava
            // um cartão de borda vazia no meio da tela — que não se lê como
            // "não há execução neste exercício", se lê como coisa quebrada. E
            // com exercício escolhido, dizer QUAL exercício está vazio é a
            // metade útil da informação.
            const ex = estado.exercicio;
            const cab = '<div class="tb-cab"><div class="tb-cab-tit">'
                + '<h3>Execução por rubrica</h3></div></div>';
            // Leitura que não aconteceu não é orçamento zerado — e num módulo
            // de dinheiro a diferença entre as duas é a diferença entre "a
            // rede não lançou nada" e "não consegui ler". `CGT.vazio()` sabe
            // qual foi, e o cartão à mão nunca perguntou.
            if (window.CGT.motivoDe('orcamento')) {
                host.innerHTML = cab + '<div class="orc-vazio"></div>';
                window.CGT.vazio(host.querySelector('.orc-vazio'), 'orcamento',
                    'uma linha por rubrica, com aprovado e executado');
                return;
            }
            // Vazio de verdade — e vazio de exercício é o curso normal de uma
            // rede que ainda não lançou aquele ano. A linha discreta é a forma
            // que o sistema reserva para o normal; o cartão tracejado foi
            // desenhado para parar quem lê, e parar por isto é alarme falso.
            host.innerHTML = cab
                + '<p class="cgt-sem-registro"><i class="fi fi-rr-file" aria-hidden="true"></i>'
                + '<span>' + (ex
                    ? 'Nenhuma linha no exercício ' + esc(ex) + '.'
                    : 'Nenhuma linha orçamentária.')
                // Mesmo acerto de `CGT.vazio()`: o travessão pendurava um
                // sintagma nominal sem verbo, e o leitor tinha de adivinhar a
                // ligação. Aqui a frase é escrita à mão porque nomeia o
                // exercício, que a rotina compartilhada não conhece.
                + ' Aqui entra uma linha por rubrica, com aprovado e '
                + 'executado.</span></p>';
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

        const itens = [...porRubrica.entries()].map(([r, a]) => {
            const p = a.aprovado > 0 ? Math.min(100, Math.round((a.executado / a.aprovado) * 100)) : 0;
            return '<div class="orc-rubrica">'
                 + '<div class="orc-rubrica-nome">' + esc(window.CGT_TABELA.rotulo(r)) + '</div>'
                 + '<div class="dm-barra dm-barra-larga"><span class="dm-barra-fill dm-'
                   + (p >= 80 ? 'ok' : p >= 40 ? 'alerta' : 'danger')
                   + '" style="width:' + p + '%"></span></div>'
                 + '<div class="orc-rubrica-val">' + esc(fmtMoeda(a.executado))
                   + ' <span>de ' + esc(fmtMoeda(a.aprovado)) + '</span></div>'
                 + '</div>';
        }).join('');

        host.innerHTML = '<div class="tb-cab"><div class="tb-cab-tit">'
            + '<h3>Execução por rubrica</h3></div></div>'
            + '<div class="orc-rubricas">' + itens + '</div>';
    }

    /* ---------- Execução por IFES ─────────────────────────────────────────
     *
     * O funil de cada instituição: quanto do orçamento dela virou pedido
     * aprovado, quanto já está em uso, quanto foi prestado e quanto passou do
     * período sem prestação.
     *
     * As quatro faixas são estados do MESMO dinheiro ao longo do tempo, e não
     * quatro medidas independentes — por isso uma barra empilhada que soma o
     * orçamento, e não quatro números lado a lado. O que sobra à direita é o
     * não comprometido, resposta que a tela não dava.
     * --------------------------------------------------------------------- */

    /** Antes de aprovado o pedido não conta: enviado e devolvido não são dinheiro. */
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

    /** 'AAAA-MM-DD' mais n meses. Em UTC, para o fuso não empurrar um dia. */
    function somarMeses(iso, meses) {
        const p = iso.split('-').map(Number);
        const inteiros = Math.floor(meses);
        const dt = new Date(Date.UTC(p[0], (p[1] - 1) + inteiros, 1));
        // 31 de janeiro mais um mês não existe: o `Date` estoura 31/02 para
        // 03/03 e a bolsa ganharia dias que o mês não tem. Prende no último dia
        // do mês de destino, que é como se conta mensalidade.
        const ultimo = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
        dt.setUTCDate(Math.min(p[2], ultimo));
        // Meia mensalidade existe: a capacitação de curta duração tem linha de
        // 0,5 mês para estadas de até 15 dias.
        if (meses - inteiros >= 0.5) dt.setUTCDate(dt.getUTCDate() + 15);
        return dt.toISOString().slice(0, 10);
    }

    /**
     * Quando o dinheiro do pedido pode ser usado.
     *
     * Só 20 dos 84 itens do catálogo coletam data: 11 de missão, diária e
     * passagem (ida → volta) e 7 de bolsa (início + meses). Para os outros 64 o
     * que existe é o ano de execução, e aí o período é o exercício inteiro — o
     * que joga a virada para 31 de dezembro. `exato` distingue os dois, para a
     * tela não apresentar aproximação como se fosse medida.
     */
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

    /**
     * Em que faixa o valor do pedido está hoje. As três regras vivem aqui:
     * não entra antes de aprovado; fica em "pedido e aprovado" enquanto o
     * período não chega; cai em "sem prestar contas" depois que ele passou.
     *
     * Datas são comparadas como texto 'AAAA-MM-DD', que ordena sozinho — com
     * `Date` o fuso trocaria o dia da virada.
     */
    function faixaDoPedido(p, per, hoje) {
        if (p.status === 'prest_aprovada') return 'prestado';
        // Entregou e está em análise: o dinheiro foi usado e a prestação anda.
        if (p.status === 'prest_em_analise') return 'executado';
        // Sem período conhecido não se pode afirmar que ele chegou. Fica
        // reservado, em vez de acusar de não prestar contas um recurso que
        // talvez nem pudesse ter sido gasto ainda.
        if (!per.inicio) return p.status === 'aprovado' ? 'aprovado' : 'sem_prestar';
        if (hoje < per.inicio) return 'aprovado';
        if (per.fim && hoje > per.fim) return 'sem_prestar';
        return 'executado';
    }

    /** O filtro de exercício alcança o pedido pelo ano dele. */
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
    /** Sem linha orçamentária a barra se mede pelo que foi pedido — senão uma
        IFES com pedido e sem orçamento apareceria vazia, que se lê como "não
        gastou nada". */
    const base = a => (a.orcamento > 0 ? a.orcamento : soma(a));

    /**
     * Junta orçamento e pedidos por IFES, e por tema dentro de cada uma.
     *
     * O tema do pedido vem dele quando está preenchido; quando não, sai do
     * projeto (`projeto_id` → `projetos.tema`), que é o caminho que sempre
     * existe: todo pedido nasce de um projeto, e todo projeto está num tema.
     */
    /**
     * O gasto da REDE nao e' de IFES nenhuma.
     *
     * As acoes institucionais e as missoes do Comite Gestor saem do envelope da
     * rede. Como o pedido carrega a `ies` de quem o abriu — e nao a dona do
     * dinheiro —, sem este desvio o custeio institucional inteiro era lancado
     * contra a instituicao de origem do membro do CG que clicou: ela aparecia
     * com dinheiro comprometido que nao e' dela, num bloco chamado "Sem tema",
     * com o "nao comprometido" dela encolhido e, passada a virada do ano, com o
     * selo de "a prestar contas".
     *
     * E nao era so' tela: `fluxoDoPedido` copia a mesma `ies` para a despesa
     * que nasce da aprovacao.
     *
     * A chave que separa os dois mundos e' `nivel`, que a colecao `orcamento`
     * sempre teve e que o pedido passou a gravar. Pedido antigo nao o tem, e
     * cai no caminho de antes — que continua certo para ele, porque ate' agora
     * so' coordenador abria pedido.
     */
    const REDE_ENVELOPE = 'Rede — envelope institucional';
    const ehDaRede = (x) => !!x && x.nivel === 'comite_gestor';
    const RUBRICA_NOME = {
        missoes_trabalho: 'Missões de trabalho',
        acoes_institucionais: 'Ações institucionais',
        manutencao_projetos: 'Manutenção de projetos',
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

        // Orçamento: o teto de cada IFES, e o de cada tema dentro dela.
        (estado.dados.orcamento || []).forEach(l => {
            if (ex && String(l.exercicio || '') !== ex) return;
            // Linha de nivel `comite_gestor` e' teto da REDE: ela nao tem por que
            // trazer `ies`, e ate' agora o `if (!ies) return` abaixo a jogava
            // fora — o teto institucional nao aparecia em lugar nenhum desta
            // tela, enquanto o gasto dele aparecia na IFES errada. Os dois erros
            // somavam na mesma direcao.
            const daRede = ehDaRede(l);
            const ies = daRede ? REDE_ENVELOPE : (l.ies || (l.escopo === 'ies' ? l.nome : ''));
            if (!ies) return;
            const a = pegaIes(ies);
            a.orcamento += num(l.aprovado);
            if (daRede) a.papel = 'rede';
            else if (l.papel && !a.papel) a.papel = l.papel;
            // Dentro do envelope da rede o recorte util e' a RUBRICA — nao ha'
            // tema. E' o que separa as acoes institucionais das missoes do
            // proprio comite, que sao os dois potes que ele executa.
            const tema = daRede ? nomeRubrica(l.rubrica)
                                : (l.tema || (l.escopo === 'tema' ? l.nome : ''));
            if (tema) pegaTema(a, tema).orcamento += num(l.aprovado);
        });

        // Pedidos: o dinheiro andando pelas faixas.
        (estado.dados.pedidos || []).forEach(p => {
            if (!PEDIDO_VALE.has(p.status)) return;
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

    /* ---------- Desenho ---------- */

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

    /** Estado da IFES em uma etiqueta — o vencido é o único que alarma. */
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

        const linhas = agregarPorIes();
        const ex = estado.exercicio;
        const vencidas = linhas.filter(a => a.vencido > 0).length;

        // O titulo conta o que a lista TEM. Com o envelope da rede dentro, uma
        // secao chamada so' "por IFES" traria uma linha que nao e' IFES — e o
        // leitor a somaria as instituicoes sem perceber.
        const temRede = linhas.some(a => a.ies === REDE_ENVELOPE);
        const cab = '<div class="tb-cab"><div class="tb-cab-tit">'
            + '<h3>Execução por IFES' + (temRede ? ' e pela rede' : '') + '</h3>'
            + (linhas.length ? '<span class="tb-contagem">' + linhas.length + '</span>' : '')
            + (vencidas ? '<span class="tb-badge tb-danger">' + vencidas
                + ' com prestação vencida</span>' : '')
            + '</div></div>';

        if (!linhas.length) {
            // Mesma regra do bloco de rubricas: o título fica, some só o corpo
            // — e, como lá, primeiro se pergunta se houve leitura. Este bloco
            // cruza DUAS coleções, então basta uma delas não ter sido lida
            // para a lista sair curta sem que isso signifique ausência.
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

        const legenda = '<div class="oi-legenda">'
            + FAIXAS.map(f => '<span class="oi-lg"><span class="oi-pt oi-pt-' + f.k + '"></span>'
                + esc(f.rot) + '</span>').join('')
            + '<span class="oi-lg"><span class="oi-pt oi-pt-livre"></span>Não comprometido</span>'
            + '</div>';

        host.innerHTML = cab + legenda
            + '<div class="oi-lista">' + linhas.map(iesHTML).join('') + '</div>';
    }

    /* ---------- Filtro de exercício ---------- */

    function renderFiltro() {
        const sel = document.getElementById('filtro-exercicio');
        if (!sel) return;
        const anos = [...new Set((estado.dados.orcamento || [])
            .map(l => l.exercicio).filter(Boolean).map(String))].sort();
        sel.innerHTML = '<option value="">Todos os exercícios</option>'
            + anos.map(a => '<option value="' + esc(a) + '">' + esc(a) + '</option>').join('');
        sel.value = estado.exercicio;
        sel.disabled = !anos.length;
    }

    /* ---------- Tabelas ---------- */

    const BLOCOS = [
        {
            colecao: 'orcamento', titulo: 'Linhas orçamentárias',
            vazioDica: 'uma linha por rubrica e exercício',
            colunas: [
                { campo: 'exercicio', label: 'Exercício', tipo: 'numero' },
                { campo: 'nivel', label: 'Nível', tipo: 'badge' },
                { campo: 'rubrica', label: 'Rubrica', tipo: 'badge' },
                { campo: 'escopo', label: 'Escopo', tipo: 'badge' },
                { campo: 'nome', label: 'Tema / IES' },
                { campo: 'solicitado', label: 'Solicitado', tipo: 'numero' },
                { campo: 'aprovado', label: 'Aprovado', tipo: 'numero' },
                { campo: 'valor_empenhado', label: 'Empenhado', tipo: 'numero' },
                { campo: 'executado', label: 'Executado', tipo: 'numero' },
                { campo: 'fonte', label: 'Fonte', tipo: 'badge' },
            ],
        },
        {
            colecao: 'despesas', titulo: 'Despesas lançadas',
            // Todo gasto nasce de um pedido. A despesa e' o que sobra dele
            // depois de aprovado e executado, e chega pela prestacao de contas
            // — nao por digitacao direta. Um lancamento avulso aqui seria
            // dinheiro gasto sem pedido que o autorizasse, e a conferencia
            // deixaria de fechar contra a fila de pedidos.
            semCadastro: true,
            // O QUE é um registro primeiro; de onde ele vem depois. Estava só a
            // proveniência, e a frase saía sem sujeito.
            vazioDica: 'uma despesa por comprovante — ela chega pela prestação de '
                     + 'contas de um pedido aprovado, e não se lança à mão',
            colunas: [
                { campo: 'data_despesa', label: 'Data', tipo: 'data' },
                { campo: 'tipo_despesa', label: 'Tipo', tipo: 'badge' },
                { campo: 'subtipo_despesa', label: 'Subtipo' },
                { campo: 'favorecido', label: 'Favorecido' },
                { campo: 'numero_comprovante', label: 'Comprovante' },
                { campo: 'forma_pagamento', label: 'Pagamento', tipo: 'badge' },
                { campo: 'analise', label: 'Análise' },
            ],
        },
        {
            colecao: 'bolsas_cotas', titulo: 'Cotas de bolsa planejadas',
            vazioDica: 'uma cota por modalidade e exercício',
            colunas: [
                { campo: 'ano', label: 'Ano', tipo: 'numero' },
                { campo: 'modalidade', label: 'Modalidade' },
                { campo: 'destino', label: 'Destino', tipo: 'badge' },
                { campo: 'quantidade', label: 'Qtd.', tipo: 'numero' },
                { campo: 'valor_unitario', label: 'Unitário', tipo: 'numero' },
                { campo: 'valor_total', label: 'Total', tipo: 'numero' },
                { campo: 'alocacao_instancia', label: 'Alocação', tipo: 'badge' },
                { campo: 'ies', label: 'IES' },
            ],
        },
        {
            colecao: 'repasses', titulo: 'Instrumentos de repasse',
            vazioDica: 'um instrumento de repasse: TED, AUXPE ou convênio',
            colunas: [
                { campo: 'tipo_instrumento', label: 'Instrumento', tipo: 'badge' },
                { campo: 'numero_processo', label: 'Processo' },
                { campo: 'numero_auxpe', label: 'AUXPE' },
                { campo: 'vigencia', label: 'Vigência' },
                { campo: 'situacao', label: 'Situação', tipo: 'badge' },
                { campo: 'prazo_prestacao_contas', label: 'Prazo p/ contas', tipo: 'data' },
            ],
        },
        {
            colecao: 'contrapartidas', titulo: 'Contrapartidas das IES',
            vazioDica: 'uma contrapartida da IES (item 12.1.12 do edital)',
            colunas: [
                { campo: 'ies', label: 'IES' },
                { campo: 'tipo', label: 'Tipo', tipo: 'badge' },
                { campo: 'descricao', label: 'Descrição' },
                { campo: 'valor_estimado', label: 'Valor estimado', tipo: 'numero' },
                { campo: 'exercicio', label: 'Exercício', tipo: 'numero' },
                { campo: 'status', label: 'Status', tipo: 'badge' },
            ],
        },
        {
            colecao: 'faps', titulo: 'Fundações de Amparo à Pesquisa',
            vazioDica: 'uma adesão de FAP, uma por fundação',
            colunas: [
                { campo: 'fap', label: 'FAP' },
                { campo: 'uf', label: 'UF' },
                { campo: 'ies_beneficiaria', label: 'IES' },
                { campo: 'itens_fomentados', label: 'Itens fomentados' },
                { campo: 'valor_repassado', label: 'Repassado', tipo: 'numero' },
                { campo: 'valor_executado', label: 'Executado', tipo: 'numero' },
                { campo: 'status', label: 'Status', tipo: 'badge' },
            ],
        },
    ];

    function renderBlocos() {
        const host = document.getElementById('orc-blocos');
        if (!host) return;
        host.innerHTML = '';
        BLOCOS.forEach((b, i) => {
            const sec = document.createElement('section');
            sec.className = 'dm-bloco';
            sec.id = 'orc-bloco-' + i;
            host.appendChild(sec);
            window.CGT_TABELA.render(sec, Object.assign({}, b, {
                docs: estado.dados[b.colecao] || [],
                sessao: estado.sessao,
                aoSalvar: recarregar,
            }));
        });
    }

    /* ---------- Início ---------- */

    /**
     * Le o banco e redesenha. Chamada de novo depois de cada cadastro.
     *
     * Separada de `iniciar` por causa do seletor de exercicio: ele e' um
     * elemento fixo do HTML que `renderFiltro` so' repovoa, entao ligar o
     * `change` aqui acrescentaria um listener por cadastro, e trocar o
     * exercicio passaria a redesenhar a tela varias vezes seguidas.
     */
    async function recarregar() {
        // Os dois cartões avisam que estão carregando: um cartão de borda vazia
        // no meio da tela não se lê como "espere", se lê como coisa quebrada.
        carregando(document.getElementById('orc-ifes'), 'Carregando…');
        carregando(document.getElementById('orc-rubricas'), 'Carregando…');
        estado.sessao = await window.CGT.sessao();

        const res = await Promise.all(COLECOES.map(c => carregar(c).catch(() => [])));
        COLECOES.forEach((c, i) => { estado.dados[c] = res[i] || []; });

        renderFiltro();
        renderKpis();
        renderPorIes();
        renderPorRubrica();
        renderBlocos();
    }

    async function iniciar() {
        const sel = document.getElementById('filtro-exercicio');
        if (sel) {
            sel.addEventListener('change', e => {
                estado.exercicio = e.target.value;
                renderKpis();
                renderPorIes();
                renderPorRubrica();
            });
        }
        await recarregar();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
