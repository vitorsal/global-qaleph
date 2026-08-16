/* ============================================================
 * mobilidade.js — Mobilidade acadêmica (CAPES Global · teste)
 *
 * Porte de /assets/js/mobilidade-mock.js. A tela e a mesma (KPIs, gráfico
 * horizontal por região, tabela por região, tabelas OUT/IN por modalidade);
 * o que mudou:
 *   - os blocos REGIOES_POR_REDE / MODALIDADES_OUT_POR_REDE /
 *     MODALIDADES_IN_POR_REDE (dados fictícios ja agregados) sairam. Agora a
 *     colecao `cgt_mobilidade` guarda um documento por movimentação e TODA
 *     agregacao (por regiao, por modalidade, por vinculo, contagem de paises,
 *     balanco) e calculada aqui no render;
 *   - a dimensao "rede" saiu (sistema de rede unica), junto com as pills e o
 *     handler onRedeClick;
 *   - o gate por perfil (aplicarPerfil / __MOBILIDADE_APLICAR_PERFIL e as
 *     tabelas TEMA_FRAC_*) saiu: a pagina de teste e publica e nao tem sessao
 *     para consultar;
 *   - o filtro de periodo, que no mock era ignorado, passa a funcionar: as
 *     opcoes de ano vem dos proprios documentos;
 *   - esc() agora vem de CGT (db.js), que centraliza o que cada mock
 *     redefinia por conta propria.
 *
 * Schema de cgt_mobilidade/{id} — uma movimentação por documento:
 *   sentido    'out' (brasileiro ao exterior) | 'in' (estrangeiro ao Brasil)
 *   vinculo    'discente' | 'docente' | 'tecnico'
 *   modalidade 'doutorado_sanduiche' | 'prof_visitante_senior' |
 *              'prof_visitante_junior' | 'pos_doutorado' | 'jovem_talento' |
 *              'missao' | 'capacitacao'
 *   regiao     'europa' | 'america_latina' | 'brics' | 'africa' | 'asia' |
 *              'america_norte' | 'oceania'
 *   pais       string — nome do pais de destino (OUT) ou de origem (IN)
 *   ano        number — ano de referencia da movimentação
 * ============================================================ */
(() => {
    'use strict';

    const { carregar, esc, vazio, carregando } = window.CGT;

    /* ---------- Rotulos e cores (presentacional, nao e dado) ---------- */

    // As 7 regioes do edital, na ordem em que aparecem no grafico e na tabela.
    const REGIOES = [
        { key: 'europa',          label: 'Europa' },
        { key: 'america_latina',  label: 'Am. Latina e Caribe' },
        { key: 'brics',           label: 'BRICS' },
        { key: 'africa',          label: 'África' },
        { key: 'asia',            label: 'Ásia' },
        { key: 'america_norte',   label: 'Am. do Norte' },
        { key: 'oceania',         label: 'Oceania' },
    ];

    // Ordem canonica das modalidades — a mesma do <select> de filtro.
    const MODALIDADES = [
        'doutorado_sanduiche', 'prof_visitante_senior', 'prof_visitante_junior',
        'pos_doutorado', 'jovem_talento', 'missao', 'capacitacao',
    ];
    const MOD_LABEL = {
        doutorado_sanduiche:   'Doutorado sanduíche',
        prof_visitante_senior: 'Prof. visitante sênior',
        prof_visitante_junior: 'Prof. visitante júnior',
        pos_doutorado:         'Pós-doutorado',
        jovem_talento:         'Jovem talento',
        missao:                'Missão de trabalho',
        capacitacao:           'Capacitação',
    };
    // Na entrada a mesma modalidade tem outro nome de vitrine.
    const MOD_LABEL_IN = {
        doutorado_sanduiche:   'Dout. sanduíche no Brasil',
        prof_visitante_senior: 'Prof. visitante no Brasil',
        pos_doutorado:         'Pós-doc no Brasil',
    };

    const COR_OUT = '#378ADD';
    const COR_IN  = '#2E7D32';

    const SEM_CHAVE = '__sem__';

    /* ---------- Estado ---------- */
    const estado = {
        itens: [],
        carregado: false,
        modalidade: '',
        vinculo: '',
        periodo: '',
    };

    let chartInstance = null;

    /* ---------- Helpers ---------- */
    function isDark() {
        if (document.documentElement.classList.contains('darkmode')) return true;
        return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }

    function texto(v) {
        return v === null || v === undefined ? '' : String(v).trim();
    }

    function rotuloModalidade(key, sentido) {
        if (key === SEM_CHAVE) return 'Sem modalidade';
        if (sentido === 'in' && MOD_LABEL_IN[key]) return MOD_LABEL_IN[key];
        return MOD_LABEL[key] || key;
    }

    /**
     * Movimentações que passam nos filtros. So entram documentos com sentido
     * reconhecido — assim KPIs, tabela por regiao e tabelas por modalidade
     * somam sempre o mesmo universo.
     */
    function validos() {
        return estado.itens.filter(m => {
            const s = texto(m.sentido).toLowerCase();
            if (s !== 'in' && s !== 'out') return false;
            if (estado.modalidade && texto(m.modalidade) !== estado.modalidade) return false;
            if (estado.vinculo    && texto(m.vinculo)    !== estado.vinculo)    return false;
            if (estado.periodo    && String(m.ano)       !== estado.periodo)    return false;
            return true;
        });
    }

    function ehIn(m) { return texto(m.sentido).toLowerCase() === 'in'; }

    /* ---------- Agregacoes ---------- */

    /** Uma linha por regiao do edital (sempre as 7), mais as regioes
     *  desconhecidas que porventura aparecam nos documentos. */
    function agregaRegioes(lista) {
        const mapa = new Map();
        REGIOES.forEach(r => mapa.set(r.key, { key: r.key, label: r.label, out: 0, in: 0 }));

        lista.forEach(m => {
            const k = texto(m.regiao) || SEM_CHAVE;
            if (!mapa.has(k)) {
                mapa.set(k, { key: k, label: k === SEM_CHAVE ? 'Sem região' : texto(m.regiao), out: 0, in: 0 });
            }
            const linha = mapa.get(k);
            if (ehIn(m)) linha.in += 1; else linha.out += 1;
        });

        return Array.from(mapa.values());
    }

    /** Uma linha por modalidade presente no sentido pedido, na ordem canonica.
     *  `total` e a contagem de movimentações da linha — nao a soma das tres
     *  colunas — para que um vinculo desconhecido nao suma do total. */
    function agregaModalidades(lista, sentido) {
        const mapa = new Map();

        lista.forEach(m => {
            if ((sentido === 'in') !== ehIn(m)) return;
            const k = texto(m.modalidade) || SEM_CHAVE;
            if (!mapa.has(k)) mapa.set(k, { key: k, discente: 0, docente: 0, tecnico: 0, total: 0 });
            const linha = mapa.get(k);
            const v = texto(m.vinculo).toLowerCase();
            if (v === 'discente') linha.discente += 1;
            else if (v === 'docente') linha.docente += 1;
            else if (v === 'tecnico') linha.tecnico += 1;
            linha.total += 1;
        });

        const pos = k => {
            const i = MODALIDADES.indexOf(k);
            return i === -1 ? MODALIDADES.length : i;
        };
        return Array.from(mapa.values()).sort((a, b) => {
            const d = pos(a.key) - pos(b.key);
            return d !== 0 ? d : a.key.localeCompare(b.key);
        });
    }

    function contaPaises(lista) {
        const set = new Set();
        lista.forEach(m => { const p = texto(m.pais); if (p) set.add(p); });
        return set.size;
    }

    /* ---------- KPIs ---------- */
    function renderKpis(lista) {
        const inn   = lista.filter(ehIn).length;
        const out   = lista.length - inn;
        const total = lista.length;
        const bal   = inn - out;
        const temDados = total > 0;

        document.getElementById('kpi-total').textContent  = temDados ? total : '—';
        document.getElementById('kpi-out').textContent    = temDados ? out   : '—';
        document.getElementById('kpi-in').textContent     = temDados ? inn   : '—';
        document.getElementById('kpi-paises').textContent = temDados ? contaPaises(lista) : '—';

        const kBal = document.getElementById('kpi-balanco');
        const kSub = document.getElementById('kpi-balanco-sub');
        if (!kBal || !kSub) return;

        if (!temDados) {
            kBal.textContent = '—';
            kBal.className = 'val';
            kSub.textContent = '—';
            return;
        }
        kBal.textContent = (bal > 0 ? '+' : '') + bal;
        kBal.className = 'val ' + (bal > 0 ? 'mb-in-color' : bal < 0 ? 'mb-out-color' : '');
        kSub.textContent = bal > 0 ? 'superávit de entrada'
                         : bal < 0 ? 'déficit de entrada'
                         : 'equilíbrio';
    }

    /* ---------- Gráfico ---------- */
    function renderChart(regs) {
        const canvas = document.getElementById('mb-chart');
        if (!canvas || typeof Chart === 'undefined') return;

        if (chartInstance) { chartInstance.destroy(); chartInstance = null; }
        if (!regs.length) return;

        const dark = isDark();
        const gridColor = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
        const tickColor = dark ? '#ccc' : '#666';

        chartInstance = new Chart(canvas.getContext('2d'), {
            type: 'bar',
            data: {
                labels: regs.map(r => r.label),
                datasets: [
                    { label: 'Saída (OUT)',  data: regs.map(r => r.out), backgroundColor: COR_OUT, borderRadius: 3, barPercentage: 0.8, categoryPercentage: 0.7 },
                    { label: 'Entrada (IN)', data: regs.map(r => r.in),  backgroundColor: COR_IN,  borderRadius: 3, barPercentage: 0.8, categoryPercentage: 0.7 },
                ],
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: { enabled: true },
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        ticks: { color: tickColor, precision: 0 },
                        grid: { color: gridColor, drawBorder: false },
                    },
                    y: {
                        ticks: { color: tickColor },
                        grid: { display: false },
                    },
                },
            },
        });
    }

    /* ---------- Tabela por região ---------- */
    function balCell(n) {
        if (n > 0) return `<span class="mb-bal-pos">+${n}</span>`;
        if (n < 0) return `<span class="mb-bal-neg">${n}</span>`;
        return '<span class="mb-bal-zero">0</span>';
    }

    function numCell(n, cls) {
        if (!n) return '<span class="mb-empty">0</span>';
        return `<span class="mb-badge ${cls}">${n}</span>`;
    }

    function renderTabelaRegiao(regs) {
        const body = document.getElementById('mb-tabela-regiao-body');
        if (!body) return;
        if (!regs.length) { body.innerHTML = ''; return; }

        let totOut = 0, totIn = 0;
        const linhas = regs.map(r => {
            totOut += r.out;
            totIn  += r.in;
            const total = r.out + r.in;
            return `
                <tr>
                    <td class="mb-regiao">${esc(r.label)}</td>
                    <td>${numCell(r.out, 'mb-badge-out')}</td>
                    <td>${numCell(r.in,  'mb-badge-in')}</td>
                    <td>${total || '<span class="mb-empty">0</span>'}</td>
                    <td>${balCell(r.in - r.out)}</td>
                </tr>
            `;
        }).join('');

        body.innerHTML = linhas + `
            <tr class="mb-total-row">
                <td>Total</td>
                <td>${totOut}</td>
                <td>${totIn}</td>
                <td>${totOut + totIn}</td>
                <td>${balCell(totIn - totOut)}</td>
            </tr>
        `;
    }

    /* ---------- Tabelas de modalidade ---------- */
    function cellOrDash(n) {
        if (!n) return '<span class="mb-empty">—</span>';
        return String(n);
    }

    function renderTabelaModalidade(targetBodyId, linhasAgregadas, sentido) {
        const body = document.getElementById(targetBodyId);
        if (!body) return;

        if (!linhasAgregadas.length) {
            body.innerHTML = '<tr><td colspan="5" class="mb-empty" style="text-align:center;padding:16px;">Nenhuma modalidade</td></tr>';
            return;
        }

        let tDisc = 0, tDoc = 0, tTec = 0, tTotal = 0;
        const linhas = linhasAgregadas.map(m => {
            tDisc  += m.discente;
            tDoc   += m.docente;
            tTec   += m.tecnico;
            tTotal += m.total;
            return `
                <tr>
                    <td>${esc(rotuloModalidade(m.key, sentido))}</td>
                    <td>${cellOrDash(m.discente)}</td>
                    <td>${cellOrDash(m.docente)}</td>
                    <td>${cellOrDash(m.tecnico)}</td>
                    <td>${cellOrDash(m.total)}</td>
                </tr>
            `;
        }).join('');

        body.innerHTML = linhas + `
            <tr class="mb-total-row">
                <td>Total</td>
                <td>${cellOrDash(tDisc)}</td>
                <td>${cellOrDash(tDoc)}</td>
                <td>${cellOrDash(tTec)}</td>
                <td>${cellOrDash(tTotal)}</td>
            </tr>
        `;
    }

    /* ---------- Estados carregando / sem dados ---------- */

    /** Esconde (ou revela) o corpo da pagina. O host #mb-vazio, que no
     *  original trazia a frase "nenhuma movimentação para esta rede", agora
     *  recebe o carregando/vazio padronizados do CGT. */
    function mostrarConteudo(visivel) {
        const grid    = document.querySelector('.mb-grid');
        const regiao  = document.getElementById('mb-regiao-grid');
        const filtros = document.querySelector('.mb-filtros');
        document.querySelectorAll('.mb-tabela-card').forEach(c => { c.hidden = !visivel; });
        const chart = document.getElementById('mb-chart-card');
        if (chart)   chart.hidden   = !visivel;
        if (regiao)  regiao.hidden  = !visivel;
        if (grid)    grid.hidden    = !visivel;
        if (filtros) filtros.hidden = !visivel;

        const host = document.getElementById('mb-vazio');
        if (host) host.hidden = visivel;
    }

    function renderCarregando() {
        mostrarConteudo(false);
        carregando(document.getElementById('mb-vazio'), 'Carregando movimentações…');
        renderKpis([]);
    }

    function renderVazio() {
        mostrarConteudo(false);
        vazio(
            document.getElementById('mb-vazio'),
            'mobilidade',
            'um documento por movimentação (sentido, vínculo, modalidade, região, país, ano)'
        );
        renderKpis([]);
        if (chartInstance) { chartInstance.destroy(); chartInstance = null; }
    }

    /* ---------- Render geral ---------- */
    function renderAll() {
        if (!estado.carregado) { renderCarregando(); return; }
        if (!estado.itens.length) { renderVazio(); return; }

        mostrarConteudo(true);

        const lista = validos();
        const regs  = agregaRegioes(lista);

        renderKpis(lista);
        renderChart(regs);
        renderTabelaRegiao(regs);
        renderTabelaModalidade('mb-tabela-out-body', agregaModalidades(lista, 'out'), 'out');
        renderTabelaModalidade('mb-tabela-in-body',  agregaModalidades(lista, 'in'),  'in');
    }

    /* ---------- Handlers ---------- */
    function bindFiltros() {
        const campos = [
            ['filtro-modalidade', 'modalidade'],
            ['filtro-vinculo',    'vinculo'],
            ['filtro-periodo',    'periodo'],
        ];
        campos.forEach(([id, chave]) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('change', () => {
                estado[chave] = el.value;
                renderAll();
            });
        });
    }

    /** Anos do filtro de periodo: vem dos documentos, nao de uma lista fixa. */
    function popularAnos() {
        const sel = document.getElementById('filtro-periodo');
        if (!sel) return;
        const anos = Array.from(new Set(
            estado.itens
                .map(m => Number(m.ano))
                .filter(a => Number.isFinite(a) && a > 0)
                .map(a => String(Math.trunc(a)))
        )).sort();
        anos.forEach(a => {
            const opt = document.createElement('option');
            opt.value = a;
            opt.textContent = a;
            sel.appendChild(opt);
        });
    }

    /* Observa troca de tema para recriar o grafico com cores adequadas */
    function observarTema() {
        const obs = new MutationObserver(() => {
            if (estado.carregado && estado.itens.length) renderChart(agregaRegioes(validos()));
        });
        obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    }

    /* ---------- Init ---------- */
    async function init() {
        bindFiltros();
        observarTema();
        renderAll();

        estado.itens = await carregar('mobilidade');
        estado.carregado = true;
        popularAnos();
        renderAll();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
