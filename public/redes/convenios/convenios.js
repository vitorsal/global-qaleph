/* ============================================================
 * convenios.js — Convênios internacionais (CAPES Global · teste)
 *
 * Porte de /assets/js/convenios-mock.js. O HTML, as classes e a logica de
 * render sao os mesmos; o que mudou:
 *   - os blocos KPIS, REGIOES e CONVENIOS (dados ficticios) sairam. Os
 *     convenios vem da colecao Firestore `cgt_convenios`, um documento por
 *     convenio;
 *   - KPIs e a tabela "Distribuição por região" nao sao mais dado: viraram
 *     agregacao calculada em cima da lista. No mock os dois estavam
 *     digitados a mao e nem batiam com a lista (KPIS.paises = 9 para 14
 *     paises distintos);
 *   - a dimensao "rede" saiu (sistema de rede unica), junto com o
 *     `cv-rede-host` e o `setRedesAcessiveis(['gaia'])` do init;
 *   - o gate por perfil saiu: a pagina de teste e publica, entao o botao
 *     "Novo convênio" e o <dialog> de cadastro (UI de escrita, que so
 *     aparecia para perfil autorizado) nao foram portados;
 *   - esc() agora vem de CGT (db.js), que centraliza o que cada mock
 *     redefinia por conta propria. `cor()` e `fmtMoeda()` nao se aplicam
 *     aqui: nenhuma cor e nenhum valor monetario vem do banco. A data usa
 *     um formato mes/ano proprio do card, como no original;
 *   - o mapa-mundi, que o mock nao desenhava, e o modulo
 *     /assets/js/convenios-mapa.js — o mesmo da tela original. A diferenca
 *     e a juncao: la o documento ja tinha `pais_iso3`, aqui a colecao so
 *     guarda `pais` (nome em portugues) e o ISO3 sai de paises.json.
 *
 * Schema de cgt_convenios/{id}:
 *   titulo, instituicao, pais,
 *   regiao ('africa'|'america_norte'|'america_latina_caribe'|'asia'|
 *           'europa'|'oceania'),
 *   brics (bool — pais do BRICS; conta tambem na linha BRICS da tabela),
 *   tipo ('cotutela'|'mobilidade_docente'|'mobilidade_discente'|
 *         'acordo_cooperacao'|'convenio_estagio'|'projeto_conjunto'|'outro'),
 *   status ('em_negociacao'|'ativo'|'encerrado'|'suspenso'),
 *   inicio (ISO 'AAAA-MM-DD'), beneficiarios (number),
 *   beneficiados_cotutela (number), presenca_permanente (bool),
 *   presenca_permanente_qtd (number), origem ('manual'|'pedido'),
 *   ordem (number — obrigatorio: a leitura usa orderBy('ordem') e o Firestore
 *          omite do resultado os documentos que nao tem o campo)
 * ============================================================ */
(() => {
    'use strict';

    const { carregar, esc, vazio, carregando, motivoDe } = window.CGT;

    /* ---------- Rotulos (presentacional, nao e dado) ---------- */
    const REGIAO_LABEL = {
        africa:                 'África',
        america_norte:          'América do Norte',
        america_latina_caribe:  'América Latina e Caribe',
        asia:                   'Ásia',
        europa:                 'Europa',
        oceania:                'Oceania',
        brics:                  'BRICS',
    };

    const TIPO_LABEL = {
        cotutela:            'Cotutela',
        mobilidade_docente:  'Mobilidade docente',
        mobilidade_discente: 'Mobilidade discente',
        acordo_cooperacao:   'Acordo de cooperação',
        convenio_estagio:    'Convênio de estágio',
        projeto_conjunto:    'Projeto conjunto',
        outro:               'Outro',
    };

    const STATUS_LABEL = {
        em_negociacao: 'Em negociação',
        ativo:         'Ativo',
        encerrado:     'Encerrado',
        suspenso:      'Suspenso',
    };

    /** Regioes geograficas + a linha BRICS, que e transversal. As sete da
     *  tabela e do KPI "Regiões cobertas — de 7 (com BRICS)". */
    const REGIOES_GEO = [
        'africa', 'america_norte', 'america_latina_caribe',
        'asia', 'europa', 'oceania',
    ];
    const LINHAS_REGIAO = REGIOES_GEO.concat('brics');

    /* ---------- Estado ---------- */
    const estado = {
        convenios: [],
        carregado: false,
        filtros: { regiao: '', tipo: '', status: '' },
    };

    /* ---------- Helpers ---------- */

    /** Numero vindo do banco: nunca NaN, nunca undefined, nunca string. */
    function num(v) {
        const n = Number(v);
        return Number.isFinite(n) ? n : 0;
    }

    /**
     * Card mostra "desde MM/AAAA".
     *
     * Lido da string, e não por `new Date(iso)` — que era o que estava aqui e
     * mostrava o mês ERRADO em todo convênio iniciado no dia 1º. `inicio` é
     * `'AAAA-MM-DD'` (SCHEMA), e dia puro não tem fuso: `new Date('2026-03-01')`
     * é meia-noite UTC, que no Brasil é 21h de 28/02 — e o card dizia "desde
     * 02/2026" para um acordo que começou em março. Mesma armadilha que o
     * `fmtData` do `db.js` já documenta, e a mesma saída: não passar por `Date`.
     */
    function fmtMesAno(iso) {
        if (!iso) return '—';
        const m = /^(\d{4})-(\d{2})/.exec(String(iso).trim());
        return m ? m[2] + '/' + m[1] : String(iso);
    }

    /** Tolerante a base antiga que gravava regiao: 'brics' em vez do flag. */
    function ehBrics(c) {
        return c.brics === true || c.regiao === 'brics';
    }

    function daRegiao(c, regiao) {
        return regiao === 'brics' ? ehBrics(c) : c.regiao === regiao;
    }

    function rotuloRegiao(r) {
        return REGIAO_LABEL[r] || r || '—';
    }

    /* ---------- Agregacao por regiao (derivada, nao vem do banco) ---------- */
    function agregaRegiao(regiao) {
        const docs = estado.convenios.filter(c => daRegiao(c, regiao));
        const paises = new Set();
        const porTipo = new Map();
        let beneficiarios = 0;
        let cotutela = 0;

        docs.forEach(c => {
            const p = String(c.pais == null ? '' : c.pais).trim();
            if (p) paises.add(p.toLowerCase());
            beneficiarios += num(c.beneficiarios);
            cotutela += num(c.beneficiados_cotutela);
            const t = c.tipo || 'outro';
            porTipo.set(t, (porTipo.get(t) || 0) + 1);
        });

        // "Tipos predominantes": os dois mais frequentes da regiao.
        const tipos = Array.from(porTipo.entries())
            .sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), 'pt-BR'))
            .slice(0, 2)
            .map(([t]) => TIPO_LABEL[t] || t);

        return { regiao, convenios: docs.length, paises: paises.size, tipos, beneficiarios, cotutela };
    }

    /** Linhas da tabela, das regioes mais cobertas para as vazias. */
    function linhasRegiao() {
        return LINHAS_REGIAO.map(agregaRegiao).sort((a, b) =>
            b.convenios - a.convenios ||
            b.paises - a.paises ||
            rotuloRegiao(a.regiao).localeCompare(rotuloRegiao(b.regiao), 'pt-BR')
        );
    }

    /* ---------- Render KPIs ---------- */
    function renderKpis(linhas) {
        const todos = estado.convenios;
        const total = todos.length;

        const ativos = todos.filter(c => c.status === 'ativo').length;

        const paises = new Set();
        todos.forEach(c => {
            const p = String(c.pais == null ? '' : c.pais).trim();
            if (p) paises.add(p.toLowerCase());
        });

        const regioes = linhas.filter(l => l.convenios > 0).length;
        const auto = todos.filter(c => c.origem === 'pedido').length;

        const totCotutela = todos
            .filter(c => c.status === 'ativo')
            .reduce((s, c) => s + num(c.beneficiados_cotutela), 0);
        const totPresenca = todos
            .filter(c => c.presenca_permanente)
            .reduce((s, c) => s + num(c.presenca_permanente_qtd), 0);

        const setKpi = (id, v) => {
            const el = document.getElementById(id);
            if (el) el.textContent = v;
        };

        // Sem nenhum documento, todo KPI fica em "—" em vez de zerar a tela.
        setKpi('kpi-ativos',   total ? ativos      : '—');
        setKpi('kpi-paises',   total ? paises.size : '—');
        setKpi('kpi-regioes',  total ? regioes     : '—');
        setKpi('kpi-auto',     total ? auto        : '—');
        setKpi('kpi-cotutela', totCotutela || '—');
        setKpi('kpi-presenca', totPresenca || '—');
    }

    /* ---------- Render tabela por regiao ---------- */
    function linhaUnica(body, montar) {
        body.innerHTML = '';
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 6;
        montar(td);
        tr.appendChild(td);
        body.appendChild(tr);
    }

    function renderTabela(linhas) {
        const body = document.getElementById('cv-tabela-body');
        if (!body) return;

        if (!estado.carregado) {
            linhaUnica(body, td => carregando(td, 'Carregando convênios…'));
            return;
        }

        if (!estado.convenios.length) {
            linhaUnica(body, td => vazio(
                td, 'convenios',
                'um convênio por parceiro, com o país e o objeto'
            ));
            return;
        }

        body.innerHTML = linhas.map(r => {
            const vazia = r.convenios === 0;
            const cell = v => (vazia ? '—' : v);
            const tipos = r.tipos.length
                ? `<div class="cv-tabela-tipos">${r.tipos.map(t => `<span class="cv-chip-tipo">${esc(t)}</span>`).join('')}</div>`
                : '—';
            return `
                <tr class="${vazia ? 'cv-vazia' : ''}" data-regiao="${esc(r.regiao)}">
                    <td>${esc(rotuloRegiao(r.regiao))}</td>
                    <td>${cell(r.convenios)}</td>
                    <td>${cell(r.paises)}</td>
                    <td>${vazia ? '—' : tipos}</td>
                    <td>${cell(r.beneficiarios)}</td>
                    <td>${r.cotutela > 0 ? r.cotutela : '—'}</td>
                </tr>
            `;
        }).join('');

        body.querySelectorAll('tr[data-regiao]').forEach(tr => {
            tr.addEventListener('click', () => {
                const reg = tr.dataset.regiao;
                const sel = document.getElementById('filtro-regiao');
                if (sel && sel.value !== reg) {
                    sel.value = reg;
                    estado.filtros.regiao = reg;
                    renderLista();
                    body.querySelectorAll('tr').forEach(t => t.classList.remove('cv-ativa'));
                    tr.classList.add('cv-ativa');
                }
            });
        });
    }

    /* ---------- Mapa D3 ----------
     * O desenho inteiro e do modulo /assets/js/convenios-mapa.js, o mesmo da
     * tela original. Aqui so se faz a ligacao: dependencias, catalogo de
     * paises e a juncao convenio -> ISO3 que o modulo espera. */

    // As mesmas versoes que as outras telas do portal ja carregam.
    const D3_CDN       = 'https://cdn.jsdelivr.net/npm/d3@7';
    const TOPOJSON_CDN = 'https://cdn.jsdelivr.net/npm/topojson-client@3';
    const PAISES_URL   = '/assets/dados/paises.json';
    const PRAZO_MS     = 8000;

    // Entregue ao modulo por referencia no momento da criacao: e sempre
    // preenchido, nunca trocado, para que o mapa enxergue o catalogo mesmo
    // que ele chegue depois da primeira pintura.
    const paisesByIso  = {};
    const paisesByNome = {};

    let mapaApi = null;
    let mapaEmMontagem = null;
    let catalogoOk = false;

    function loadScript(src) {
        return new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = src;
            s.async = false;
            s.onload  = () => resolve();
            s.onerror = () => reject(new Error('Falha ao carregar ' + src));
            document.head.appendChild(s);
        });
    }

    /** d3 e topojson entram por <script> injetado, e nao no <head>: o mapa
     *  mora num bloco recolhido, e prender a tela inteira a um CDN por um
     *  desenho que talvez ninguem abra sai mais caro que o desenho. */
    function ensureDependencias() {
        return Promise.all([
            window.d3       ? null : loadScript(D3_CDN),
            window.topojson ? null : loadScript(TOPOJSON_CDN),
        ]);
    }

    /** CDN que nao responde nao dispara `onerror`: sem prazo, a espera nunca
     *  termina e o bloco fica em "Carregando…" para sempre. Prazo estourado e
     *  falha como outra qualquer — o aviso diz que o mapa nao veio. */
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

    /** Nome de pais comparavel: sem acento, sem caixa, sem espaco sobrando. */
    function chavePais(v) {
        return String(v == null ? '' : v)
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
    }

    async function carregarPaises() {
        if (catalogoOk) return;
        const resp = await fetch(PAISES_URL, { cache: 'no-cache' });
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        const json = await resp.json();
        const lista = (json && Array.isArray(json.paises)) ? json.paises : [];
        lista.forEach(p => {
            if (!p || !p.iso3) return;
            paisesByIso[p.iso3] = p;
            paisesByNome[chavePais(p.nome)] = p;
        });
        catalogoOk = Object.keys(paisesByIso).length > 0;
    }

    /** O modulo pinta por `pais_iso3`; a colecao portada guarda o nome do pais
     *  em portugues (`pais`, ver SCHEMA.md). A ponte e o proprio catalogo —
     *  nome normalizado -> iso3 —, e nao uma segunda tabela para manter a mao.
     *  Quem nao casa fica sem iso3: o modulo ignora, o pais segue cinza e a
     *  tela nao quebra. Copia rasa para nao sujar `estado.convenios`, que os
     *  cards leem pelo nome. */
    function comIso3(c) {
        const bruto = String(c.pais == null ? '' : c.pais).trim();
        const achado = paisesByNome[chavePais(bruto)]
            // Documento que ja tenha gravado a sigla ISO3 casa de graca.
            || paisesByIso[bruto.toUpperCase()];
        // `tipo` sai daqui escapado porque o tooltip do modulo o escreve com
        // innerHTML (`tooltipHtml` -> `showTip`), sem passar por esc(). Tudo o
        // mais nesta tela escapa o que vem do banco antes de virar DOM; o que
        // o mapa desenha e' DOM tambem, so' que montado la'. Como a copia e'
        // so' do mapa, o card continua lendo o valor cru de estado.convenios.
        const copia = Object.assign({}, c, { tipo: esc(c.tipo) });
        if (achado) copia.pais_iso3 = achado.iso3;
        return copia;
    }

    /** ISO3 que o desenho de fato tem. O modulo deixa o pais ligado a cada
     *  <path> (d3 guarda o dado em `__data__`), entao da' para saber o que o
     *  atlas cobre sem repetir aqui a tabela M49 dele — que rotaria em
     *  silencio. O world-110m nao traz contorno para 29 dos 196 paises do
     *  catalogo (Singapura, Malta, Cabo Verde, Bahrein, Maurico...): esses
     *  casam o ISO3, nao aparecem no mapa e, sem esta conferencia, sumiriam
     *  sem que ninguem ficasse sabendo — o mesmo buraco que o aviso de
     *  catalogo existe para tapar, um passo adiante. */
    function isosDesenhados(host) {
        const set = new Set();
        host.querySelectorAll('path.cv-mapa-pais').forEach(p => {
            const d = p.__data__;
            if (d && d._iso) set.add(d._iso);
        });
        return set;
    }

    // O modulo monta o <svg> com host.innerHTML = '', e o #cv-mapa-vazio mora
    // dentro do host: o primeiro desenho o arranca do DOM. A referencia e
    // tomada antes disso (em criarMapaApi) e o elemento volta ao host quando
    // ha o que dizer — por cima do mapa, nunca no lugar dele.
    let vazioEl = null;

    function elVazio() {
        if (!vazioEl) vazioEl = document.getElementById('cv-mapa-vazio');
        return vazioEl;
    }

    /** Linha do #cv-mapa-vazio — texto puro, nunca HTML.
     *  `sobreDesenho` diz que o mapa esta desenhado atras: ai o aviso e
     *  legenda (desce para o rodape e devolve o mouse ao mapa), nao cortina.
     *  Sem desenho, volta a ser o bloco central que o CSS define. */
    function avisoMapa(texto, sobreDesenho) {
        const el = elVazio();
        if (!el) return;
        const host = document.getElementById('cv-mapa-host');
        // Reanexado depois do <svg>: fica absoluto sobre o mapa, que continua
        // visivel e clicavel atras.
        if (host && el.parentNode !== host) host.appendChild(el);
        el.textContent = texto || '';
        el.style.display      = texto ? 'flex' : 'none';
        el.style.alignItems   = sobreDesenho ? 'flex-end' : '';
        el.style.paddingBottom = sobreDesenho ? '10px' : '';
        el.style.pointerEvents = sobreDesenho ? 'none' : '';
    }

    // O db.js distingue quatro vazios diferentes, e "sem dados" nao e o mesmo
    // que "a leitura falhou" nem que "nao e seu". Sobre o mapa a distincao
    // cabe em uma linha — e o mapa continua desenhado atras dela.
    const AVISO_MOTIVO = {
        sem_rede:   'Endereço sem rede — nenhum convênio para mapear.',
        sem_escopo: 'Convênios restritos ao seu papel — o mapa não os mostra.',
        negado:     'Sem permissão para ler os convênios.',
        falhou:     'Não foi possível carregar os convênios.',
    };

    function avisoDados(paraMapa, host) {
        if (!paraMapa.length) {
            const motivo = AVISO_MOTIVO[motivoDe('convenios')];
            avisoMapa(motivo || (estado.carregado
                ? 'Nenhum convênio cadastrado ainda.'
                : 'Carregando convênios…'), true);
            return;
        }

        // Duas maneiras de ficar de fora: o nome nao casou com o catalogo (sem
        // iso3) ou o atlas nao tem contorno para aquele pais. Set vazio e'
        // "nao deu para saber" — ai so' o catalogo decide, e nada e' acusado
        // por engano.
        const desenhados = isosDesenhados(host);
        const fora = paraMapa.filter(c => !c.pais_iso3
            || (desenhados.size && !desenhados.has(c.pais_iso3)));
        if (!fora.length) { avisoMapa('', false); return; }

        if (!catalogoOk) {
            avisoMapa('Catálogo de países indisponível — mapa sem destaque por país.', true);
            return;
        }
        // A contagem fica na tela e os nomes no console: quem mantem o dado
        // precisa saber *qual* pais ficou de fora, mas a legenda e uma linha so.
        console.warn('[convenios] país fora do mapa:',
            Array.from(new Set(fora.map(c => c.pais))));
        const n = fora.length;
        const soCatalogo = fora.every(c => !c.pais_iso3);
        avisoMapa(`${n} convênio${n === 1 ? '' : 's'} ` + (soCatalogo
            ? 'sem país reconhecido no catálogo — fora do mapa.'
            : 'fora do mapa — país sem contorno no mapa-múndi.'), true);
    }

    async function criarMapaApi() {
        await comPrazo(ensureDependencias(), 'd3/topojson');
        // O catalogo enriquece (nome no tooltip, juncao por nome), mas nao e
        // condicao do desenho: sem ele o mapa nasce todo cinza, que ainda diz
        // mais que bloco nenhum.
        try { await comPrazo(carregarPaises(), PAISES_URL); }
        catch (err) { console.warn('[convenios] paises.json:', err); }

        // Mesmo prazo do CDN, e pela mesma razao: busca que pendura nao
        // rejeita sozinha, e este await e' o ultimo antes do desenho — sem
        // prazo aqui, o bloco ficaria em "Carregando topologia…" para sempre.
        const mod = await comPrazo(
            import('/assets/js/convenios-mapa.js'), 'convenios-mapa.js');
        return mod.criarMapa({
            host:        document.getElementById('cv-mapa-host'),
            vazioEl:     elVazio(),
            legendaEl:   document.getElementById('cv-mapa-legenda'),
            btnVoltar:   document.getElementById('cv-mapa-voltar'),
            paisAtualEl: document.getElementById('cv-mapa-pais-atual'),
            paisesByIso,
            // Clicar num pais so navega no mapa: o filtro desta tela e por
            // regiao, e nao ha filtro por pais para sincronizar.
            onPaisClick: () => {},
        });
    }

    async function ensureMapa() {
        if (mapaApi) return mapaApi;
        if (!mapaEmMontagem) mapaEmMontagem = criarMapaApi();
        try {
            mapaApi = await mapaEmMontagem;
        } catch (err) {
            // CDN fora agora pode ter voltado no proximo render.
            mapaEmMontagem = null;
            throw err;
        }
        return mapaApi;
    }

    function docsParaMapa() {
        const docs = Array.isArray(estado.convenios) ? estado.convenios : [];
        return docs.map(comIso3);
    }

    async function desenharMapa() {
        const host = document.getElementById('cv-mapa-host');
        if (!host) return;

        try {
            const api = await ensureMapa();
            // A lista e lida depois da espera pelo CDN, e nao antes: os
            // convenios podem ter chegado nesse meio-tempo.
            await api.render(docsParaMapa());
        } catch (err) {
            console.error('[convenios] mapa:', err);
        }

        // O modulo engole a falha da topologia e devolve o host sem <svg>.
        // Desenho ausente e o unico caso em que o aviso toma o lugar do mapa —
        // com dado ou sem dado, o desenho fica e o aviso vira legenda.
        if (!host.querySelector('svg')) {
            avisoMapa('Mapa-múndi indisponível agora — os convênios estão listados por região abaixo.', false);
            return;
        }
        avisoDados(docsParaMapa(), host);
    }

    // renderAll roda duas vezes (antes e depois da leitura) e o modulo desenha
    // sempre no mesmo host: dois render() em voo se atropelam, e quem
    // terminasse por ultimo podia ser o do estado vazio. Por isso a fila.
    let filaMapa = Promise.resolve();
    function montarMapa() {
        filaMapa = filaMapa
            .then(desenharMapa)
            .catch(err => { console.error('[convenios] mapa:', err); });
        return filaMapa;
    }

    /* ---------- Render lista de cards ---------- */
    function aplica(c) {
        const f = estado.filtros;
        if (f.regiao) {
            if (f.regiao === 'brics') { if (!ehBrics(c)) return false; }
            else if (c.regiao !== f.regiao) return false;
        }
        if (f.tipo   && c.tipo   !== f.tipo)   return false;
        if (f.status && c.status !== f.status) return false;
        return true;
    }

    function renderLista() {
        const host = document.getElementById('cv-lista');
        if (!host) return;

        if (!estado.carregado) {
            carregando(host, 'Carregando convênios…');
            return;
        }

        if (!estado.convenios.length) {
            vazio(host, 'convenios',
                'um convênio por parceiro, com o país e o objeto');
            return;
        }

        const lista = estado.convenios.filter(aplica);
        if (!lista.length) {
            host.innerHTML = '<div class="cv-vazio">Nenhum convênio corresponde aos filtros.</div>';
            return;
        }

        host.innerHTML = lista.map(c => {
            const regiaoTxt = ehBrics(c) && c.regiao !== 'brics'
                ? `${rotuloRegiao(c.regiao)} · BRICS`
                : rotuloRegiao(c.regiao);
            const benef = num(c.beneficiarios);
            const cotut = num(c.beneficiados_cotutela);
            const presQtd = num(c.presenca_permanente_qtd);
            const viaPedido = c.origem === 'pedido';
            return `
                <article class="cv-card" data-id="${esc(c.id)}">
                    <span class="cv-card-tipo">${esc(TIPO_LABEL[c.tipo] || c.tipo)}</span>
                    <div class="cv-card-meio">
                        <h3 class="cv-card-titulo">${esc(c.titulo)}</h3>
                        <div class="cv-card-meta">
                            ${esc(c.instituicao)}
                            <span class="sep">·</span>${esc(c.pais)}
                            <span class="sep">·</span>${esc(regiaoTxt)}
                            <span class="sep">·</span>desde ${esc(fmtMesAno(c.inicio))}
                        </div>
                        <div class="cv-card-extras">
                            ${viaPedido
                                ? '<span class="cv-chip-origem-auto">criado via pedido</span>'
                                : '<span class="cv-chip-origem-manual">cadastro direto</span>'}
                            ${benef ? `<span class="cv-chip-projeto">${benef} beneficiário${benef === 1 ? '' : 's'}</span>` : ''}
                            ${cotut > 0 ? `<span class="cv-badge cv-badge-cotutela" title="Cotutela: ${cotut} beneficiado${cotut === 1 ? '' : 's'} (Crit. 2.3.d)"><i class="fi fi-rr-users" style="font-size:10px;" aria-hidden="true"></i> ${cotut} em cotutela</span>` : ''}
                            ${c.presenca_permanente ? `<span class="cv-badge cv-badge-presenca" title="Estrangeiro com vínculo permanente na IES (Crit. 2.3.g)"><i class="fi fi-rr-user-check" style="font-size:10px;" aria-hidden="true"></i> Vínculo permanente${presQtd ? ` (${presQtd})` : ''}</span>` : ''}
                        </div>
                    </div>
                    <div class="cv-card-fim">
                        <span class="cv-status cv-status-${esc(c.status)}">${esc(STATUS_LABEL[c.status] || c.status)}</span>
                    </div>
                </article>
            `;
        }).join('');
    }

    /* ---------- Render geral ---------- */
    function renderAll() {
        const linhas = linhasRegiao();
        renderKpis(linhas);
        renderTabela(linhas);
        renderLista();
        montarMapa();
    }

    /* ---------- Filtros ---------- */
    function bindFiltros() {
        [['filtro-regiao', 'regiao'], ['filtro-tipo', 'tipo'], ['filtro-status', 'status']].forEach(([id, key]) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('change', () => {
                estado.filtros[key] = el.value;
                renderLista();
            });
        });
    }

    /* ---------- Init ---------- */
    async function init() {
        bindFiltros();
        renderAll();

        estado.convenios = await carregar('convenios', { ordenarPor: 'ordem' });
        estado.carregado = true;
        renderAll();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
