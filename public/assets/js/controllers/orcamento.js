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
    // Quatro coleções saíram da tela, e saem também da LEITURA: `despesas`,
    // `bolsas_cotas`, `repasses` e `contrapartidas` eram carregadas a cada
    // abertura para alimentar tabelas que não existem mais. Ler o que não se
    // mostra é cobrança de banco por nada.
    //
    // `faps` saiu junto, e por decisão de produto: a adesão de fundação deixou
    // de ser um cadastro à parte e virou uma LINHA de orçamento com
    // `fonte: 'fap'` — mesmo lugar, mesmo teto, mesma conta. Dinheiro em duas
    // tabelas paralelas é dinheiro que ninguém soma.
    const COLECOES = ['orcamento', 'pedidos', 'projetos'];

    const estado = { dados: {}, exercicio: '', fonte: '', rubrica: '', sessao: null,
                     iesCache: null, iesChave: null, filtroTocado: false,
                     abaAtiva: 0, pedBusca: '', pedStatus: '', filtroAberto: false };

    /* ---------- KPIs ---------- */

    function num(v) { return Number(v) || 0; }

    /**
     * De qual dinheiro este registro é — o do edital, ou de fora dele.
     *
     * A rede não vive só do repasse da CAPES: agência estadual, edital próprio
     * da IES e fundação entram no mesmo orçamento e obedecem a regras
     * diferentes. Somados num número só, o teto que o Comitê consulta ao
     * aprovar pedido passa a incluir dinheiro que aquele pedido não pode gastar.
     *
     * Linha SEM `fonte` conta como CAPES, e isso não é chute: o campo só passou
     * a ser pedido agora, e tudo que a rede lançou até aqui é o repasse do
     * edital. O contrário — tratar o não declarado como "outra" — tiraria da
     * conta da CAPES o orçamento inteiro que já existe.
     *
     * PEDIDO não tem `fonte`, e também é CAPES: a fila de pedidos É o fluxo do
     * edital. Recurso de outra agência não passa por ela.
     */
    function ehDaCapes(x) {
        const f = String((x && x.fonte) || 'capes');
        return f === 'capes';
    }

    /** O registro sobrevive aos filtros de origem e de rubrica? */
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
            if (!passaFiltros(p)) return;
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

    /** Dias inteiros entre duas datas 'AAAA-MM-DD'. UTC, como `somarMeses`. */
    function diasEntre(a, b) {
        const u = (t) => Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10));
        return Math.round((u(b) - u(a)) / 86400000);
    }

    /**
     * Percentual em pt-BR, com duas casas.
     *
     * Uma casa transformaria 0,155% em "0,2%" — 29% acima do verdadeiro, e numa
     * tela cujo assunto é a pequenez do que foi comprometido esse é justamente
     * o número que não pode ser arredondado para cima.
     */
    function pctTexto(parte, todo) {
        if (!(todo > 0)) return '';
        const p = (parte / todo) * 100;
        if (p > 0 && p < 0.01) return 'menos de 0,01%';
        return p.toLocaleString('pt-BR',
            { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
    }

    /**
     * As duas proporções que particionam o teto, garantidas a somar 100%.
     *
     * Arredondadas em separado, 0,155% e 99,845% viram "0,16%" e "99,85%" — e
     * quem conferir a soma acha 100,01%, justamente na peça cujo argumento é
     * que os números fecham. A segunda sai do complemento da PRIMEIRA JÁ
     * ARREDONDADA, e não de uma divisão própria.
     */
    function pctPar(parte, todo) {
        if (!(todo > 0)) return ['', ''];
        const p = (parte / todo) * 100;
        // Abaixo de um centésimo o arredondamento diria "0,00%", que se lê como
        // zero — e zero é falso: alguém comprometeu dinheiro. O complemento
        // acompanha, senão a soma volta a furar.
        if (p > 0 && p < 0.01) return ['menos de 0,01%', 'mais de 99,99%'];
        if (p < 100 && p > 99.99) return ['mais de 99,99%', 'menos de 0,01%'];
        const n = Math.round(p * 100) / 100;
        const fmt = (v) => v.toLocaleString('pt-BR',
            { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
        return [fmt(n), fmt(100 - n)];
    }

    /** As rubricas que a rede realmente lancou — nao a lista teorica do edital. */
    function rubricasDoOrcamento() {
        return [...new Set((estado.dados.orcamento || [])
            .map(l => l.rubrica || l.natureza_despesa).filter(Boolean).map(String))].sort();
    }

    function anosDoOrcamento() {
        return [...new Set((estado.dados.orcamento || [])
            .map(l => l.exercicio).filter(Boolean).map(String))].sort();
    }

    /**
     * `agregarPorIes()` passou a ter dois clientes: a manchete, que conta quem
     * deve prestação, e a seção de baixo. Duas varreduras por render seriam a
     * mesma conta feita duas vezes — e o risco de as duas discordarem no dia em
     * que alguém mexer numa delas.
     */
    function porIes() {
        // A chave do cache tem de conter TODO filtro que muda a agregacao.
        // Com so' o exercicio, trocar a origem ou a rubrica devolvia o resultado
        // do filtro anterior — numero errado, sem erro na tela.
        const chave = [estado.exercicio, estado.fonte, estado.rubrica].join('|');
        if (estado.iesCache && estado.iesChave === chave) return estado.iesCache;
        estado.iesChave = chave;
        estado.iesCache = agregarPorIes();
        return estado.iesCache;
    }

    /**
     * Quem deve prestação, e quantos já estouraram o prazo. `vencido` é um
     * subconjunto de `sem_prestar` — hoje eles calham de coincidir.
     */
    function quemDeve() {
        const devem = porIes().filter(a => a.sem_prestar > 0);
        return { casas: devem.length, vencidas: devem.filter(a => a.vencido > 0).length };
    }

    /**
     * O aviso que sobra: o corte da CAPES sobre o solicitado.
     *
     * O ramo de ESTOURO saiu daqui. A manchete passou a dizê-lo, com os mesmos
     * dois números, e manter a tarja logo abaixo repetindo-os era o defeito de
     * repetição reaparecendo noutro lugar. Este ramo fica: é fato diferente, a
     * manchete não o cobre, e é a única linha da tela que manda o comitê
     * executar um ato específico.
     */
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

    /**
     * Uma linha da razão.
     *
     * Três colunas fixas — rótulo, proporção, valor — porque é a coluna do
     * valor, alinhada à direita e com algarismo de largura fixa, que faz o
     * trabalho: ela põe R$ 20.000.000,00 e R$ 2.400,00 na mesma régua, e a
     * ordem de grandeza vira comprimento de linha.
     */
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

    /**
     * A razão do exercício.
     *
     * Eram cinco cartões iguais, e o desenho afirmava cinco medidas irmãs. Não
     * são: o aprovado é o TODO, reservado + executado + disponível o particiona,
     * e o que falta prestar é uma fatia de DENTRO do executado —
     * `saldoDosPedidos` soma o mesmo valor nos dois, de propósito.
     *
     * A correção anterior disse isso por escrito, em 21px, e trocou um defeito
     * por outro: virou texto para LER numa tela cujo resto se bate o olho. Aqui
     * quem carrega a contenção é o RECUO — o que falta prestar nasce dois
     * níveis abaixo, sob o executado, ligado pelo fio. Ninguém soma um filho
     * com o pai, e era essa soma (15.600 + 28.600 = 44.200, que não é dinheiro
     * nenhum) que as cinco caixas convidavam a fazer.
     */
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

        // (A) Nada lançado não é nada lido. Mesma bifurcação de
        //     `renderPorRubrica`: nenhuma tela afirma ausência sem ter lido.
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

        // Sem teto não há proporção: devolver "0%" afirmaria uma medida que não
        // existe, e "Infinity%" nem isso.
        const temTeto = aprovado > 0;
        el('orc-rz-teto').textContent = temTeto ? fmtMoeda(aprovado) : '—';

        // Esconde o cabeçalho antigo (título "Teto aprovado" + número grande)
        // e substitui pelo Row List Layout gerado abaixo.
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

        // Sub-info de comprometido: reservado + executado ± sem prestar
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

        // Row List com 4 linhas e divisores finos
        const rzl = '<div class="orc-rzl">'
            // Linha 1: Orçamento Concedido
            + '<div class="orc-rzl-row">'
            +   '<span class="orc-rzl-rot">Orçamento Global Concedido</span>'
            +   '<span class="orc-rzl-mid">' + esc(recorteLbl) + '</span>'
            +   '<b class="orc-rzl-val">' + esc(temTeto ? fmtMoeda(aprovado) : '—') + '</b>'
            + '</div>'
            // Linha 2: Comprometido Total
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
            // Linha 3: Saldo Disponível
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
            // Linha 4: Vigência Orçamentária
            + '<div class="orc-rzl-row orc-rzl-row-prazo">'
            +   '<span class="orc-rzl-rot">Vigência Orçamentária</span>'
            +   '<span class="orc-rzl-mid">' + esc(prazotxt || '—') + '</span>'
            +   '<span class="orc-rzl-nota">Recurso anual não cumulativo</span>'
            + '</div>'
            + '</div>';

        corpo.innerHTML = rzl;
        if (prazo) prazo.textContent = '';

        sr.textContent = 'Orçamento global concedido '
            + (temTeto ? fmtMoeda(aprovado) : 'não lançado') + ', '
            + recorteLbl + '. '
            + 'Comprometido ' + fmtMoeda(comprometido) + ' (' + par[0] + '). '
            + 'Saldo disponível ' + fmtMoeda(Math.abs(disponivel)) + ' (' + par[1] + '). '
            + (prazotxt || '');
    }

    /**
     * Quantos dias faltam antes de o teto expirar sem migrar.
     *
     * Sozinho, "R$ 19.969.000,00 disponível" é boa notícia. Com o prazo ao lado
     * é um relógio: o teto é anual, e o que não for comprometido até 31/12 não
     * passa para o exercício seguinte.
     */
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
                + '<p class="cgt-sem-registro"><i class="fi fi-rr-folder-open" aria-hidden="true"></i>'
                + '<span>' + (ex
                    ? 'Nenhuma linha orçamentária registrada no exercício ' + esc(ex) + '.'
                    : 'Nenhuma linha orçamentária registrada.')
                + '</span></p>';
            return;
        }
        // NENHUMA linha tem rubrica: o bloco não tem o que dizer.
        //
        // Ele desenhava uma barra única chamada "Sem rubrica", em R$ 0,00 de
        // R$ 20.100.000,00 — que se lê como "a rede não executou nada", quando
        // o que houve é que ninguém detalhou a rubrica ainda. A linha nasce em
        // Configurações com valor e origem; rubrica é detalhamento de quem
        // executa, e vem depois.
        //
        // Uma rubrica de verdade ao lado de uma "sem rubrica" continua
        // aparecendo — ali o balde informa, porque há com o que comparar.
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

        // Reservado por rubrica: pedidos aprovados ainda não executados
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

        const linhas = porIes();
        const ex = estado.exercicio;

        // O titulo conta o que a lista TEM. Com o envelope da rede dentro, uma
        // secao chamada so' "por IFES" traria uma linha que nao e' IFES — e o
        // leitor a somaria as instituicoes sem perceber.
        const temRede = linhas.some(a => a.ies === REDE_ENVELOPE);
        const cab = '<div class="tb-cab"><div class="tb-cab-tit">'
            + '<h3>Execução por Instituição (IFES/IES)' + (temRede ? ' e pela rede' : '') + '</h3>'
            + (linhas.length ? '<span class="tb-contagem">' + linhas.length + '</span>' : '')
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

        // A legenda de cores saiu: eram DUAS dizendo a mesma coisa.
        //
        // Debaixo de cada barra, `numerosHTML` ja' imprime o mesmo quadradinho
        // colorido, com o nome da faixa E o valor dela — e so' das faixas que
        // aquela IFES tem. A legenda de cima repetia os nomes sem valor, e ainda
        // listava faixas que nao ocorrem ali: na captura que motivou isto, ela
        // anunciava cinco cores para uma barra que usa tres.
        //
        // Legenda existe para nomear cor que o dado nao nomeia. Aqui o dado
        // nomeia — inclusive o "Nao comprometido" da parte vazia, que entra na
        // linha de baixo quando existe.
        host.innerHTML = cab
            + '<div class="oi-lista">' + linhas.map(iesHTML).join('') + '</div>';
    }

    /* ---------- Filtro de exercício ---------- */

    /* ---------- Toggle da Barra de Filtros ---------- */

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

    /**
     * Injeta as abas de navegação (Rubricas / Pedidos) no .navbar-left do topbar,
     * logo após o título da página. Roda uma só vez: a segunda chamada é no-op.
     */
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
        // A tela abria em "todos os exercícios", que é o estado em que ela tem
        // MENOS a dizer: o teto é anual, o número consolidado mistura exercícios
        // que não se comunicam, e a linha de prazo — a única que marca hora —
        // não pode aparecer. Abrir no exercício corrente é abrir no recorte que
        // a CAPES cobra. Escolher "todos" à mão continua valendo: `filtroTocado`
        // impede que o próximo `recarregar()` desfaça a escolha.
        if (!estado.exercicio && !estado.filtroTocado) {
            const atual = hojeISO().slice(0, 4);
            if (anos.indexOf(atual) >= 0) estado.exercicio = atual;
        }
        sel.innerHTML = '<option value="">Todos os exercícios</option>'
            + anos.map(a => '<option value="' + esc(a) + '">' + esc(a) + '</option>').join('');
        sel.value = estado.exercicio;
        sel.disabled = !anos.length;

        // A rubrica sai do que a rede LANCOU, e nao da lista teorica do edital:
        // oferecer rubrica sem linha nenhuma e' oferecer um filtro que so' sabe
        // esvaziar a tela.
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

    /* ---------- Tabelas ---------- */

    /**
     * A tabela de linhas orcamentarias saiu da tela.
     *
     * Ela era o unico bloco que restava aqui, e mostrava sobretudo travessoes:
     * a linha nasce em Configuracoes com valor e origem, e exercicio, nivel,
     * rubrica e escopo so' aparecem se alguem os detalhar depois. Uma tabela de
     * nove colunas em que sete sao "—" nao informa — ela faz parecer cadastro
     * pela metade o que e' cadastro completo para a etapa em que a rede esta'.
     *
     * O que a tela passa a dizer sobre esse dinheiro sao os numeros de cima e as
     * duas execucoes, que e' o que se veio ver. Cadastrar continua em
     * Configuracoes, que e' onde a implantacao mora.
     */
    function renderBlocos() {
        const host = document.getElementById('orc-blocos');
        if (host) host.innerHTML = '';
    }

    /* ---------- Central de Pedidos & Validações (Aba 2) ---------- */

    function podeAprovar() {
        const s = estado.sessao;
        if (!s) return true; // sem login no ambiente local = permitido para gestão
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

        // 1. Bloco Aguardando Aprovação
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

        // 2. Bloco Histórico de Pedidos Processados
        let processados = todos.filter(p => {
            const st = String(p.status || 'enviado').toLowerCase();
            return st !== 'enviado' && st !== 'em_analise' && st !== 'aguardando_aprovacao';
        });

        // Aplicar filtros de busca e status do histórico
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
                    + '<td>' + badgeDeStatus(p.status) + '</td>'
                    + '<td style="text-align: right;">'
                      + '<button type="button" class="btn-detalhes-ped" data-detalhe="' + esc(p.id) + '" title="Ver dossiê do pedido"><i class="fi fi-rr-eye"></i> Detalhes</button>'
                    + '</td>'
                    + '</tr>';
            }).join('');

            hostHistorico.innerHTML = '<div class="tb-wrap"><table class="tb-tabela" style="width: 100%; border-collapse: collapse;">'
                + '<thead><tr><th>Código</th><th>Data</th><th>Solicitante / IFES</th><th>Item & Rubrica</th><th>Valor</th><th>Status</th><th style="text-align: right;">Dossiê</th></tr></thead>'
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

        if (header) {
            header.innerHTML = '<div style="display: flex; justify-content: space-between; align-items: center; width: 100%;">'
                + '<div><h3 style="margin: 0; font-size: 16px;">Pedido ' + esc(codigo) + '</h3>'
                + '<p style="margin: 2px 0 0; font-size: 12px; color: #64748b;">' + esc(p.ies || 'Rede') + ' · ' + esc(p.item || '') + '</p></div>'
                + '<button type="button" id="btn-fechar-painel" style="background: none; border: none; font-size: 18px; cursor: pointer; color: #64748b;"><i class="fi fi-rr-cross"></i></button>'
                + '</div>';
        }

        if (body) {
            body.innerHTML = '<div style="padding: 16px; display: flex; flex-direction: column; gap: 14px;">'
                + '<div style="background: #f8fafc; border-radius: 8px; padding: 12px; border: 1px solid #e2e8f0;">'
                + '<span style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 600;">Valor Solicitado</span>'
                + '<h2 style="margin: 4px 0 0; color: #059669; font-size: 22px;">' + esc(valorFmt) + '</h2>'
                + '</div>'
                + '<div><strong>Solicitante:</strong> ' + esc(p.solicitante_nome || p.solicitante || '—') + '</div>'
                + '<div><strong>Projeto / Tema:</strong> ' + esc(p.projeto_nome || p.projeto_id || '—') + '</div>'
                + '<div><strong>Rubrica:</strong> ' + esc(p.rubrica || 'outras') + '</div>'
                + '<div><strong>Justificativa:</strong> <p style="margin: 4px 0 0; font-size: 13px; color: #475569; background: #fff; padding: 8px; border: 1px solid #e2e8f0; border-radius: 6px;">' + esc(p.justificativa || 'Sem justificativa informada.') + '</p></div>'
                + (p.motivo_rejeicao ? '<div style="color: #b91c1c; background: #fee2e2; padding: 8px; border-radius: 6px; font-size: 12.5px;"><strong>Motivo da Rejeição:</strong> ' + esc(p.motivo_rejeicao) + '</div>' : '')
                + '</div>';
        }

        overlay.style.display = 'block';
        painel.style.display = 'block';

        const btnFechar = document.getElementById('btn-fechar-painel');
        if (btnFechar) btnFechar.addEventListener('click', fecharPainelPedido);
    }

    function fecharPainelPedido() {
        const painel = document.getElementById('cp-painel');
        const overlay = document.getElementById('cp-overlay');
        if (painel) painel.style.display = 'none';
        if (overlay) overlay.style.display = 'none';
    }

    /* ---------- Início ---------- */

    /**
     * Le o banco e redesenha. Chamada de novo depois de cada cadastro.
     */
    async function recarregar() {
        atualizarBotaoFiltros();
        carregando(document.getElementById('orc-ifes'), 'Carregando…');
        carregando(document.getElementById('orc-rubricas'), 'Carregando…');
        estado.sessao = await window.CGT.sessao();

        const res = await Promise.all(COLECOES.map(c => carregar(c).catch(() => [])));
        COLECOES.forEach((c, i) => { estado.dados[c] = res[i] || []; });
        estado.dados.orcamento = (estado.dados.orcamento || []).filter(l => l.ativa !== false);
        estado.iesCache = null;

        renderFiltro();
        renderKpis();
        renderPorIes();
        renderPorRubrica();
        renderBlocos();
        renderCentralPedidos();
    }

    async function iniciar() {
        // Injeta abas no topbar e botões em .cgt-topbar-acoes
        injetarAbas();

        // Abas da página (IDs criados por injetarAbas acima)
        const tab0 = document.getElementById('orc-tab-btn-0');
        const tab1 = document.getElementById('orc-tab-btn-1');
        const pane0 = document.getElementById('orc-tab-pane-0');
        const pane1 = document.getElementById('orc-tab-pane-1');

        function alternarAba(idx) {
            estado.abaAtiva = idx;
            if (tab0) {
                tab0.classList.toggle('active', idx === 0);
                tab0.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
            }
            if (tab1) {
                tab1.classList.toggle('active', idx === 1);
                tab1.setAttribute('aria-selected', idx === 1 ? 'true' : 'false');
            }
            if (pane0) pane0.style.display = idx === 0 ? '' : 'none';
            if (pane1) pane1.style.display = idx === 1 ? '' : 'none';
            if (idx === 1) renderCentralPedidos();
        }

        if (tab0) tab0.addEventListener('click', () => alternarAba(0));
        if (tab1) tab1.addEventListener('click', () => alternarAba(1));

        // Botões de ação no topo / cabeçalho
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
                if (window.CGT_PEDIDO && typeof window.CGT_PEDIDO.abrir === 'function') {
                    window.CGT_PEDIDO.abrir({
                        sessao: estado.sessao,
                        aoSalvar: async () => { await recarregar(); alternarAba(1); }
                    });
                } else {
                    alert('Carregando formulário de pedido... Tente novamente em alguns segundos.');
                }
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
                if (window.CGT_BOLSA && typeof window.CGT_BOLSA.abrir === 'function') {
                    window.CGT_BOLSA.abrir({
                        sessao: estado.sessao,
                        aoSalvar: async () => { await recarregar(); alternarAba(1); }
                    });
                } else {
                    alert('Carregando formulário de bolsa... Tente novamente em alguns segundos.');
                }
            });
        }

        // Filtros de busca e status na Central de Pedidos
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

        // Ações delegadas no painel da Aba 2 (Aprovar, Rejeitar, Detalhes)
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

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
