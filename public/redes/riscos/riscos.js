/* ============================================================
 * riscos.js — Gestão de riscos (CAPES Global · teste)
 *
 * Porte de /assets/js/riscos-mock.js. A logica de render e a mesma;
 * o que mudou:
 *   - o bloco RISCOS_POR_REDE (dados ficticios) saiu; os riscos vem da
 *     colecao Firestore `cgt_riscos`, um documento por risco;
 *   - a dimensao "rede" saiu (sistema de rede unica), junto com as pills
 *     e o handler onRedeClick;
 *   - o gate por perfil (aplicarPerfil / __RISCOS_APLICAR_PERFIL) saiu:
 *     a pagina de teste e publica e nao tem sessao para consultar;
 *   - esc() agora vem de CGT (db.js), que centraliza o que cada mock
 *     redefinia por conta propria.
 *
 * Schema de cgt_riscos/{id}:
 *   titulo, descricao, probabilidade ('alta'|'media'|'baixa'),
 *   impacto ('alto'|'medio'|'baixo'), mitigacao, responsavel,
 *   status ('aberto'|'mitigado'|'fechado'), ordem (number, opcional)
 * ============================================================ */
(() => {
    'use strict';

    const { carregar, esc, vazio } = window.CGT;

    /* ---------- Rotulos e cores (presentacional, nao e dado) ---------- */
    const PROB_LABEL   = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };
    const IMP_LABEL    = { alto: 'Alto', medio: 'Médio', baixo: 'Baixo' };
    const STATUS_LABEL = { aberto: 'Aberto', mitigado: 'Mitigado', fechado: 'Fechado' };
    const NIVEL_CORES  = { alta: '#c0392b', media: '#d97706', baixa: '#2E7D32' };

    /* ---------- Estado ---------- */
    const estado = {
        riscos: [],
        carregado: false,
        filtros: { prob: '', impacto: '', status: '' },
    };

    /* ---------- Helpers ---------- */
    function aplicaFiltros(r) {
        const f = estado.filtros;
        if (f.prob    && r.probabilidade !== f.prob)    return false;
        if (f.impacto && r.impacto       !== f.impacto) return false;
        if (f.status  && r.status        !== f.status)  return false;
        return true;
    }

    /** Classe de badge do impacto reaproveita a escala de probabilidade. */
    function classeImpacto(imp) {
        return imp === 'alto' ? 'alta' : imp === 'medio' ? 'media' : 'baixa';
    }

    /* ---------- KPIs ---------- */
    function renderKpis() {
        const todos = estado.riscos;
        const total     = todos.length;
        const abertos   = todos.filter(r => r.status === 'aberto').length;
        const alto      = todos.filter(r => r.impacto === 'alto').length;
        const mitigados = todos.filter(r => r.status === 'mitigado').length;
        const taxa = total ? Math.round((mitigados / total) * 100) + '%' : '—';

        document.getElementById('kpi-abertos').textContent   = total ? abertos   : '—';
        document.getElementById('kpi-alto').textContent      = total ? alto      : '—';
        document.getElementById('kpi-mitigados').textContent = total ? mitigados : '—';
        document.getElementById('kpi-taxa').textContent      = taxa;
    }

    /* ---------- Barra de distribuicao ---------- */
    function renderDistrib() {
        const host = document.getElementById('rk-distrib');
        if (!host) return;
        const todos = estado.riscos;
        if (!todos.length) {
            // A barra some, o rótulo não. Sem esta linha, a tela de uma rede
            // que nunca registrou risco fica igual à de uma rede que registrou
            // e teve a leitura negada — e "zero risco registrado" é coisa que
            // o Comitê Gestor precisa ler, não deduzir de um espaço em branco.
            host.style.display = '';
            host.innerHTML = `
                <div class="rk-distrib-head">
                    <span>Distribuição por probabilidade</span>
                    <strong>nenhum risco registrado</strong>
                </div>
            `;
            return;
        }
        host.style.display = '';

        const cnt = { alta: 0, media: 0, baixa: 0 };
        todos.forEach(r => { cnt[r.probabilidade] = (cnt[r.probabilidade] || 0) + 1; });

        const segs = ['alta', 'media', 'baixa'].map(k => {
            const n = cnt[k] || 0;
            if (!n) return '';
            return `<span class="rk-bar-seg" style="flex:${n};background:${NIVEL_CORES[k]}" title="${esc(PROB_LABEL[k])}: ${n}"></span>`;
        }).join('');

        const leg = ['alta', 'media', 'baixa'].map(k =>
            `<span><i class="rk-leg-dot" style="background:${NIVEL_CORES[k]}"></i>${esc(PROB_LABEL[k])} <strong>${cnt[k] || 0}</strong></span>`
        ).join('');

        host.innerHTML = `
            <div class="rk-distrib-head">
                <span>Distribuição por probabilidade</span>
                <strong>${todos.length} riscos registrados</strong>
            </div>
            <div class="rk-bar">${segs}</div>
            <div class="rk-legenda">${leg}</div>
        `;
    }

    /* ---------- Tabela ---------- */
    function renderTabela() {
        const body = document.getElementById('rk-tabela-body');
        if (!body) return;

        if (!estado.carregado) {
            body.innerHTML = '<tr><td colspan="6" class="rk-vazio">Carregando riscos…</td></tr>';
            return;
        }

        if (!estado.riscos.length) {
            // Estado vazio do CGT: diz qual colecao popular, em vez do texto
            // "neste protótipo" do original.
            const td = document.createElement('td');
            td.colSpan = 6;
            vazio(td, 'riscos', 'um documento por risco (titulo, probabilidade, impacto, status)');
            body.innerHTML = '';
            const tr = document.createElement('tr');
            tr.appendChild(td);
            body.appendChild(tr);
            return;
        }

        const lista = estado.riscos.filter(aplicaFiltros);
        if (!lista.length) {
            body.innerHTML = '<tr><td colspan="6" class="rk-vazio">Nenhum risco corresponde aos filtros selecionados.</td></tr>';
            return;
        }

        body.innerHTML = lista.map(r => `
            <tr data-id="${esc(r.id)}">
                <td>
                    <div class="rk-nome">${esc(r.titulo)}</div>
                    <div class="rk-desc">${esc(r.descricao)}</div>
                </td>
                <td><span class="rk-badge rk-badge-${esc(r.probabilidade)}">${esc(PROB_LABEL[r.probabilidade] || r.probabilidade)}</span></td>
                <td><span class="rk-badge rk-badge-${esc(classeImpacto(r.impacto))}">${esc(IMP_LABEL[r.impacto] || r.impacto)}</span></td>
                <td>${esc(r.mitigacao)}</td>
                <td><span class="rk-resp">${esc(r.responsavel)}</span></td>
                <td><span class="rk-badge rk-badge-${esc(r.status)}">${esc(STATUS_LABEL[r.status] || r.status)}</span></td>
            </tr>
        `).join('');
    }

    /* ---------- Rodape ---------- */
    function renderRodape() {
        const host = document.getElementById('rk-rodape');
        if (!host) return;
        const total = estado.riscos.length;
        if (!total) { host.textContent = ''; return; }
        host.textContent = `${total} risco${total === 1 ? '' : 's'} registrado${total === 1 ? '' : 's'}`;
    }

    /* ---------- Render geral ---------- */
    function renderAll() {
        renderKpis();
        renderDistrib();
        renderTabela();
        renderRodape();
    }

    /* ---------- Handlers ---------- */
    function bindFiltros() {
        [['filtro-prob', 'prob'], ['filtro-impacto', 'impacto'], ['filtro-status', 'status']].forEach(([id, key]) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('change', () => {
                estado.filtros[key] = el.value;
                renderTabela();
            });
        });
    }

    /* ---------- Init ---------- */
    async function init() {
        bindFiltros();
        renderAll();

        estado.riscos = await carregar('riscos', { ordenarPor: 'ordem' });
        estado.carregado = true;
        renderAll();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
