/* ============================================================
 * beneficiarios.js — Beneficiários (CAPES Global · teste)
 *
 * Porte de /assets/js/beneficiarios-mock.js. A logica de render e a mesma;
 * o que mudou:
 *   - o bloco BENEFICIARIOS (dados ficticios) e a lista fixa de IES sairam:
 *     os registros vem da colecao Firestore `cgt_beneficiarios`, um documento
 *     por pessoa, e as opcoes do filtro de IES sao derivadas do que voltou;
 *   - o objeto KPIS ({ total: 42, ... }) saiu: numero fixo que nao batia com a
 *     lista. Todos os KPIs agora sao contados sobre os documentos carregados;
 *   - a dimensao "rede" saiu (sistema de rede unica), junto com o
 *     CapesNav.setRedesAcessiveis(['gaia']);
 *   - o gate por perfil saiu (aplicarPerfil / PROJETOS_POR_TEMA /
 *     __BENEFICIARIOS_APLICAR_PERFIL / __CAPES_PERFIL): a pagina de teste e
 *     publica e nao tem sessao para consultar. Com ele saiu tambem o badge
 *     #bn-papel-ativo, que so o perfil preenchia;
 *   - o botao "Novo beneficiário", o <dialog> do modal e a coluna "Ações"
 *     sairam: dependiam do perfil e de modal-beneficiario.js (que a pagina
 *     original nem carregava). A tabela ficou com 8 colunas, so leitura;
 *   - esc() agora vem de CGT (db.js), que centraliza o que cada mock
 *     redefinia por conta propria.
 *
 * Schema de cgt_beneficiarios/{id}:
 *   nome, vinculo ('docente'|'discente'|'tecnico'|'externo'), ies (sigla),
 *   projeto (string|null), orcid (bool), lattes (bool),
 *   bolsa (string|null — modalidade), bolsa_status ('ativa'|'expirada'|'sem'),
 *   genero ('masculino'|'feminino'|'outro'|'nao_informado'),
 *   pcd (null|'fisica'|'visual'|'auditiva'|'intelectual'|'multipla'),
 *   faixa_socioeconomica ('A'|'B'|'C'|'D-E'),
 *   licenca_maternidade (null | { inicio: 'AAAA-MM-DD', fim: 'AAAA-MM-DD' })
 * ============================================================ */
(() => {
    'use strict';

    const { carregar, esc, cor, vazio, carregando, fmtData } = window.CGT;

    /** Colunas da tabela — usado nos colspan das linhas de estado. */
    const COLUNAS = 8;

    /* ---------- Rotulos e cores (presentacional, nao e dado) ---------- */
    const VINCULO_LABEL = {
        docente:  { label: 'Docente',  cls: 'bn-chip--vinculo-docente'  },
        discente: { label: 'Discente', cls: 'bn-chip--vinculo-discente' },
        tecnico:  { label: 'Técnico',  cls: 'bn-chip--vinculo-tecnico'  },
        externo:  { label: 'Externo',  cls: 'bn-chip--vinculo-externo'  },
    };

    const GENERO_BADGE = {
        feminino:  { simb: 'Fem.',  title: 'Feminino'  },
        masculino: { simb: 'Masc.', title: 'Masculino' },
        outro:     { simb: 'Outro', title: 'Outro'     },
    };

    const PCD_LABEL = {
        fisica:      'Física',
        visual:      'Visual',
        auditiva:    'Auditiva',
        intelectual: 'Intelectual',
        multipla:    'Múltipla',
    };

    const AVATAR_PALETA = ['#378ADD', '#534AB7', '#1D9E75', '#D85A30', '#8A4B0A', '#A63333', '#0F6E56', '#AD5400'];

    /* ---------- Estado ---------- */
    const estado = {
        itens: [],
        carregado: false,
        filtros: { busca: '', vinculo: '', ies: '', bolsa: '', pendencia: '', genero: '', pcd: '' },
    };

    /* ---------- Helpers ---------- */

    /** Todo campo vindo do banco pode faltar ou nao ser string. */
    function txt(v) {
        return (v === null || v === undefined) ? '' : String(v);
    }

    function setTexto(id, valor) {
        const el = document.getElementById(id);
        if (el) el.textContent = valor;
    }

    function iniciais(nome) {
        const partes = txt(nome).trim().split(/\s+/).filter(Boolean);
        if (!partes.length) return '?';
        return partes.map(p => p[0]).slice(0, 2).join('').toUpperCase();
    }

    function corAvatar(nome) {
        let h = 0;
        for (const c of txt(nome)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
        return AVATAR_PALETA[h % AVATAR_PALETA.length];
    }

    /** Normaliza o status da bolsa: qualquer coisa fora da escala vira 'sem'. */
    function statusBolsa(b) {
        const s = txt(b.bolsa_status).toLowerCase();
        return (s === 'ativa' || s === 'expirada') ? s : 'sem';
    }

    /** Documento sem genero conta como 'nao_informado' (e filtra por ele). */
    function generoDe(b) {
        return txt(b.genero).toLowerCase() || 'nao_informado';
    }

    function faixaDe(b) {
        return txt(b.faixa_socioeconomica).toUpperCase();
    }

    function licencaAtiva(lic) {
        if (!lic || typeof lic !== 'object' || !lic.inicio || !lic.fim) return false;
        const inicio = new Date(lic.inicio);
        const fim = new Date(lic.fim);
        if (isNaN(inicio) || isNaN(fim)) return false;
        const hoje = new Date();
        return inicio <= hoje && hoje <= fim;
    }

    /* ---------- KPIs ---------- */
    function renderKpis() {
        const base = estado.itens;
        const total = base.length;

        const pendencias = base.filter(b => !b.orcid || !b.lattes).length;
        const bolsistas  = base.filter(b => statusBolsa(b) === 'ativa').length;
        const iesQtd     = new Set(base.map(b => txt(b.ies).trim()).filter(Boolean)).size;

        setTexto('kpi-total',      total ? total      : '—');
        setTexto('kpi-pendencias', total ? pendencias : '—');
        setTexto('kpi-bolsistas',  total ? bolsistas  : '—');
        setTexto('kpi-ies',        total ? iesQtd     : '—');

        const pendWrap = document.getElementById('kpi-pend-wrap');
        if (pendWrap) pendWrap.classList.toggle('bn-kpi--alerta', total > 0 && pendencias > 0);

        // KPI de diversidade
        const fem  = base.filter(b => generoDe(b) === 'feminino').length;
        const pcdN = base.filter(b => !!b.pcd).length;
        const de   = base.filter(b => faixaDe(b) === 'D-E').length;
        const inclusivos = base.filter(b => {
            const g = generoDe(b);
            return (g !== 'masculino' && g !== 'nao_informado') || !!b.pcd || faixaDe(b) === 'D-E';
        }).length;
        const pct = total ? Math.round((inclusivos / total) * 100) : 0;

        setTexto('kpi-diversidade', total ? pct + '%' : '—');
        setTexto('kpi-diversidade-sub',
            total ? `${fem} Fem. · ${pcdN} PcD · ${de} D-E` : 'Feminino + PcD + D-E');
    }

    /* ---------- Filtros ---------- */

    /**
     * As IES do <select> vem dos documentos carregados — no mock era uma
     * constante com as siglas ficticias.
     */
    function popularSelectIes() {
        const sel = document.getElementById('filtro-ies');
        if (!sel) return;

        const lista = Array.from(new Set(estado.itens.map(b => txt(b.ies).trim()).filter(Boolean)))
            .sort((a, b) => a.localeCompare(b, 'pt-BR'));

        // Preserva so a primeira opcao ("Todas as IES"), que vem do HTML.
        while (sel.options.length > 1) sel.remove(1);

        lista.forEach(nome => {
            const opt = document.createElement('option');
            opt.value = nome;
            opt.textContent = nome;   // textContent: nao passa por innerHTML
            sel.appendChild(opt);
        });

        if (estado.filtros.ies && lista.indexOf(estado.filtros.ies) === -1) {
            estado.filtros.ies = '';
        }
        sel.value = estado.filtros.ies;
    }

    function bindFiltros() {
        const busca = document.getElementById('bn-busca');
        if (busca) {
            busca.addEventListener('input', () => {
                estado.filtros.busca = busca.value.toLowerCase();
                renderTabela();
            });
        }

        [
            ['filtro-vinculo',   'vinculo'],
            ['filtro-ies',       'ies'],
            ['filtro-bolsa',     'bolsa'],
            ['filtro-pendencia', 'pendencia'],
            ['filtro-genero',    'genero'],
            ['filtro-pcd',       'pcd'],
        ].forEach(([id, key]) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('change', () => {
                estado.filtros[key] = el.value;
                renderTabela();
            });
        });
    }

    function aplica(b) {
        const f = estado.filtros;
        if (f.busca && !txt(b.nome).toLowerCase().includes(f.busca)) return false;
        if (f.vinculo && txt(b.vinculo) !== f.vinculo) return false;
        if (f.ies && txt(b.ies).trim() !== f.ies) return false;
        if (f.bolsa && statusBolsa(b) !== f.bolsa) return false;
        if (f.pendencia === 'orcid'  && b.orcid)  return false;
        if (f.pendencia === 'lattes' && b.lattes) return false;
        if (f.pendencia === 'ambos'  && (b.orcid || b.lattes)) return false;
        if (f.genero && generoDe(b) !== f.genero) return false;
        if (f.pcd === 'sim' && !b.pcd) return false;
        if (f.pcd === 'nao' && b.pcd)  return false;
        return true;
    }

    /* ---------- Render tabela ---------- */
    function renderDiversidade(b) {
        const out = [];

        const g = GENERO_BADGE[generoDe(b)];
        if (g) out.push(`<span class="bn-badge bn-badge-genero" title="${esc(g.title)}">${g.simb}</span>`);

        if (b.pcd) {
            out.push(`<span class="bn-badge bn-badge-pcd" title="PcD: ${esc(PCD_LABEL[b.pcd] || b.pcd)}">PcD</span>`);
        }

        const lic = b.licenca_maternidade;
        if (licencaAtiva(lic)) {
            out.push(`<span class="bn-badge bn-badge-licenca" title="Em licença-maternidade até ${esc(fmtData(lic.fim))}">Em licença</span>`);
        }

        return out.join('');
    }

    function renderLinha(b) {
        const v = VINCULO_LABEL[txt(b.vinculo)] || VINCULO_LABEL.externo;
        const pend = !b.orcid || !b.lattes;

        const projeto = txt(b.projeto).trim()
            ? `<div class="bn-projetos-cell"><span class="bn-chip" title="${esc(b.projeto)}">${esc(b.projeto)}</span></div>`
            : '<span class="bn-bolsa-status sem">—</span>';

        const bolsa = txt(b.bolsa).trim()
            ? `<span class="bn-bolsa-status ${esc(statusBolsa(b))}">${esc(b.bolsa)}</span>`
            : '<span class="bn-bolsa-status sem">—</span>';

        return `
            <tr data-id="${esc(b.id)}" class="${pend ? 'bn-pendente' : ''}">
                <td>
                    <div class="bn-nome-cell">
                        <span class="bn-avatar" style="background:${cor(corAvatar(b.nome), AVATAR_PALETA[0])}">${esc(iniciais(b.nome))}</span>
                        <span>${esc(b.nome)}</span>
                    </div>
                </td>
                <td><span class="bn-chip ${v.cls}">${v.label}</span></td>
                <td>${esc(b.ies)}</td>
                <td>${projeto}</td>
                <td>${b.orcid  ? '<i class="fi fi-rr-check bn-check-icon ok" aria-hidden="true"></i>' : '<i class="fi fi-rr-cross bn-check-icon miss" aria-hidden="true"></i>'}</td>
                <td>${b.lattes ? '<i class="fi fi-rr-check bn-check-icon ok" aria-hidden="true"></i>' : '<i class="fi fi-rr-cross bn-check-icon miss" aria-hidden="true"></i>'}</td>
                <td>${bolsa}</td>
                <td><div class="bn-diversidade-cell">${renderDiversidade(b)}</div></td>
            </tr>
        `;
    }

    /** Uma linha unica ocupando a tabela inteira, montada por um callback. */
    function linhaEstado(body, preencher) {
        const td = document.createElement('td');
        td.colSpan = COLUNAS;
        preencher(td);
        const tr = document.createElement('tr');
        tr.appendChild(td);
        body.innerHTML = '';
        body.appendChild(tr);
    }

    function renderTabela() {
        const body = document.getElementById('bn-tabela-body');
        if (!body) return;

        if (!estado.carregado) {
            linhaEstado(body, td => carregando(td, 'Carregando beneficiários…'));
            return;
        }

        if (!estado.itens.length) {
            // Estado vazio do CGT: diz qual colecao popular, em vez do texto
            // "nenhum beneficiário" do original.
            linhaEstado(body, td => vazio(td, 'beneficiarios',
                'uma pessoa com bolsa, com o vínculo e a IES dela'));
            return;
        }

        const lista = estado.itens.filter(aplica);
        if (!lista.length) {
            body.innerHTML = `<tr><td colspan="${COLUNAS}" class="bn-vazio">Nenhum beneficiário corresponde aos filtros.</td></tr>`;
            return;
        }

        body.innerHTML = lista.map(renderLinha).join('');
    }

    /* ---------- Render geral ---------- */
    function renderAll() {
        renderKpis();
        renderTabela();
    }

    /* ---------- Init ---------- */
    async function init() {
        bindFiltros();
        renderAll();

        const itens = await carregar('beneficiarios');
        // Ordenacao no cliente: orderBy('nome') no Firestore descartaria
        // documentos sem o campo.
        itens.sort((a, b) => txt(a.nome).localeCompare(txt(b.nome), 'pt-BR'));

        estado.itens = itens;
        estado.carregado = true;

        popularSelectIes();
        renderAll();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
