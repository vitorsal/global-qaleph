/* ============================================================
 * comunicacao.js — Comunicação e divulgação (CAPES Global · teste)
 *
 * Porte de /assets/js/comunicacao-mock.js. A logica de render e a mesma;
 * o que mudou:
 *   - os blocos PUBLICACOES e PPGS_PAGINAS (dados ficticios) sairam; os
 *     registros vem de duas colecoes Firestore, um documento por registro:
 *       cgt_comunicacao       -> publicacoes / acoes de divulgacao
 *       cgt_comunicacao_ppgs  -> paginas de PPG em lingua estrangeira
 *   - a dimensao "rede" saiu (sistema de rede unica), junto com as pills,
 *     o filtro `rede`, o handler onRedeClick e o mapa IES_POR_REDE — a
 *     lista de IES agora e derivada dos proprios documentos;
 *   - esc() agora vem de CGT (db.js), que centraliza o que cada mock
 *     redefinia por conta propria;
 *   - hrefs vindos do banco passam por urlSegura() e sufixos de classe CSS
 *     por classeDe(): o dado e nao confiavel.
 *
 * O modal "Nova publicacao" foi mantido com o mesmo comportamento do
 * prototipo: a publicacao entra na lista em memoria e some ao recarregar.
 * Nao ha caminho de escrita no Firestore nesta pagina publica — por isso o
 * subtitulo do modal diz isso em voz alta.
 *
 * Schema de cgt_comunicacao/{id}:
 *   titulo, tipo, idioma, canal, canal_nome, ies, data (YYYY-MM-DD),
 *   link, resumo, autor, destaque (boolean)
 *
 * Schema de cgt_comunicacao_ppgs/{id}:
 *   ppg, ies, nota (number), traduzido (boolean), idiomas (string[]), link
 * ============================================================ */
(() => {
    'use strict';

    const { carregar, esc, vazio, carregando, fmtData } = window.CGT;

    /* ---------- Dicionarios (presentacional, nao e dado) ---------- */

    const TIPOS = {
        noticia:     'Notícia',
        post_social: 'Post social',
        video:       'Vídeo',
        podcast:     'Podcast',
        materia:     'Matéria',
        newsletter:  'Newsletter',
        infografico: 'Infográfico',
        outro:       'Outro',
    };

    const IDIOMA_LABEL = {
        portugues: 'PT',
        ingles:    'EN',
        espanhol:  'ES',
        frances:   'FR',
        alemao:    'DE',
        bilingue:  'PT/EN',
        outro:     '—',
    };

    const MESES_ABR = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

    /* ---------- Estado ---------- */

    const estado = {
        publicacoes: [],
        ppgs: [],
        // As IES participantes da Rede, de `diagnostico` — uma por documento.
        // Servem a uma coisa so: saber QUAIS ainda nao publicaram nada.
        ies: [],
        carregado: false,
        filtros: { tipo: '', idioma: '', ies: '', canal: '' },
    };

    /* ---------- Helpers ---------- */

    /** Data ISO -> "10 mai 2026". Cai no fmtData do CGT se o formato fugir. */
    function formatarData(iso) {
        if (!iso) return '—';
        const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso));
        if (!m) return fmtData(iso);
        const mes = MESES_ABR[parseInt(m[2], 10) - 1];
        if (!mes) return fmtData(iso);
        return `${parseInt(m[3], 10)} ${mes} ${m[1]}`;
    }

    /**
     * Href vindo do banco: so http(s). esc() impede quebrar o atributo, mas
     * nao neutraliza `javascript:` — por isso a validacao de esquema aqui.
     */
    function urlSegura(v) {
        if (typeof v !== 'string') return '';
        const s = v.trim();
        return /^https?:\/\//i.test(s) ? s : '';
    }

    /** Valor do banco que vira sufixo de classe CSS. */
    function classeDe(v) {
        return String(v == null ? '' : v).toLowerCase().replace(/[^a-z0-9_-]/g, '');
    }

    function txt(id, valor) {
        const el = document.getElementById(id);
        if (el) el.textContent = valor;
    }

    function ordenarPorData(lista) {
        return lista.slice().sort((a, b) =>
            String(b.data || '').localeCompare(String(a.data || ''))
        );
    }

    function pubsFiltradas() {
        const f = estado.filtros;
        return ordenarPorData(estado.publicacoes.filter(p => {
            if (f.tipo   && p.tipo   !== f.tipo)   return false;
            if (f.idioma && p.idioma !== f.idioma) return false;
            if (f.ies    && p.ies    !== f.ies)    return false;
            if (f.canal  && p.canal  !== f.canal)  return false;
            return true;
        }));
    }

    /** Siglas distintas presentes numa lista de documentos, em ordem alfabetica. */
    function siglasIes(...listas) {
        const set = new Set();
        listas.forEach(lista => lista.forEach(d => {
            if (d && d.ies) set.add(String(d.ies));
        }));
        return [...set].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    }

    /* ---------- Render: KPIs ---------- */

    /** Uma linha da razão: rótulo, qualificador e número. */
    function linhaRazao(o) {
        return '<div class="cm-rz-linha' + (o.alerta ? ' cm-rz-alerta' : '') + '">'
            + '<span class="cm-rz-rot">'
            + (o.alerta ? '<i class="fi fi-rr-exclamation cm-rz-ic" aria-hidden="true"></i>' : '')
            + esc(o.rotulo) + '</span>'
            + '<span class="cm-rz-qual">' + esc(o.qualificador || '') + '</span>'
            + '<span class="cm-rz-val">' + esc(o.valor) + '</span>'
            + '</div>';
    }

    /**
     * As IES da Rede que ainda não publicaram nada.
     *
     * NOMEADAS, e não contadas. O programa tem como objetivo declarado reduzir
     * a assimetria entre instituições, e "3 IES ativas" é boa notícia sem
     * endereço — quem lê não fica sabendo de quem cobrar. Com poucas IES por
     * rede os nomes cabem, e é o que transforma o número em tarefa.
     *
     * A lista das participantes vem de `diagnostico`, uma IES por documento —
     * e não do catálogo `ies`, que é global e público. O SCHEMA avisa: "não
     * confundir com o campo `ies` das coleções de rede".
     */
    function iesSemPublicacao() {
        const daRede = (estado.ies || [])
            .map(d => String((d && d.sigla) || '').trim())
            .filter(Boolean);
        if (!daRede.length) return [];
        const publicaram = new Set(siglasIes(estado.publicacoes));
        return daRede.filter(sigla => !publicaram.has(sigla))
            .sort((a, b) => a.localeCompare(b, 'pt-BR'));
    }

    /** "A, B e C" — a vírgula até o penúltimo, e "e" antes do último. */
    function emLista(nomes) {
        if (nomes.length < 2) return nomes[0] || '';
        return nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1];
    }

    /**
     * Duas linhas, e cada uma só existe quando tem o que dizer.
     *
     * Eram cinco cartões iguais, e quatro não diziam nada que a tela já não
     * dissesse. O mais teimoso era "PPGs traduzidos", repetido TRÊS VEZES na
     * mesma página — aqui, na contagem do bloco de PPGs e na barra de progresso
     * dele, que já escreve "X de Y — NN%".
     */
    function renderKpis() {
        const sec = document.getElementById('cm-razao');
        const host = document.getElementById('cm-razao-linhas');
        if (!sec || !host) return;

        const pubs = estado.publicacoes || [];
        const total = pubs.length;
        const emLe = pubs.filter(p => p.idioma && p.idioma !== 'portugues').length;
        const semPub = iesSemPublicacao();

        const rows = [];

        if (total) {
            rows.push(linhaRazao({
                rotulo: 'Em língua estrangeira',
                qualificador: 'de ' + total + (total === 1 ? ' publicação' : ' publicações'),
                valor: emLe + ' · ' + Math.round((emLe * 100) / total) + '%',
            }));
        }

        if (semPub.length) {
            rows.push(linhaRazao({
                rotulo: semPub.length === 1 ? 'IES sem publicação' : 'IES sem publicação',
                qualificador: emLista(semPub),
                valor: String(semPub.length), alerta: true,
            }));
        }

        host.innerHTML = rows.join('');
        sec.hidden = !rows.length;
    }

    /* ---------- Render: filtro de IES ---------- */

    /**
     * As opcoes saem das proprias publicacoes (no original vinham do mapa
     * IES_POR_REDE). Se a IES selecionada sumir do conjunto, o filtro zera.
     */
    function renderFiltroIes() {
        const sel = document.getElementById('filtro-ies');
        if (!sel) return;
        const siglas = siglasIes(estado.publicacoes);
        const atual = estado.filtros.ies;
        sel.innerHTML = ['<option value="">Todas as IES</option>']
            .concat(siglas.map(i => `<option value="${esc(i)}">${esc(i)}</option>`))
            .join('');
        if (siglas.includes(atual)) {
            sel.value = atual;
        } else {
            estado.filtros.ies = '';
            sel.value = '';
        }
    }

    /* ---------- Render: feed ---------- */

    function renderCard(p) {
        const badges = [];
        if (p.destaque) {
            badges.push('<span class="cm-badge-destaque"><i class="fi fi-rr-star" aria-hidden="true"></i> Destaque</span>');
        }
        badges.push(`<span class="cm-pub-tipo cm-pub-tipo-${classeDe(p.tipo)}">${esc(TIPOS[p.tipo] || p.tipo || '—')}</span>`);
        badges.push(`<span class="cm-pub-idioma cm-pub-idioma-${classeDe(p.idioma)}">${esc(IDIOMA_LABEL[p.idioma] || '—')}</span>`);

        const href = urlSegura(p.link);
        const tituloHtml = href
            ? `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(p.titulo)}</a>`
            : esc(p.titulo);

        const metaCanal = p.canal_nome
            ? `<span class="cm-pub-canal"><i class="fi fi-rr-link-alt" aria-hidden="true"></i> ${esc(p.canal_nome)}</span>`
            : '';
        const metaAutor = p.autor
            ? `<span class="cm-pub-autor"><i class="fi fi-rr-user" aria-hidden="true"></i> ${esc(p.autor)}</span>`
            : '';

        return `
            <article class="cm-pub-card${p.destaque ? ' cm-destaque' : ''}" data-id="${esc(p.id)}">
                <div class="cm-pub-card-top">
                    <div class="cm-pub-badges">${badges.join('')}</div>
                    <time class="cm-pub-data" datetime="${esc(p.data || '')}">${esc(formatarData(p.data))}</time>
                </div>
                <h3 class="cm-pub-titulo">${tituloHtml}</h3>
                <p class="cm-pub-resumo">${esc(p.resumo || '')}</p>
                <div class="cm-pub-meta">
                    <span class="cm-pub-ies"><i class="fi fi-rr-building" aria-hidden="true"></i> ${esc(p.ies || '—')}</span>
                    ${metaCanal}
                    ${metaAutor}
                </div>
            </article>
        `;
    }

    function renderFeed() {
        const feed = document.getElementById('cm-feed');
        if (!feed) return;

        if (!estado.carregado) {
            carregando(feed, 'Carregando publicações…');
            return;
        }
        if (!estado.publicacoes.length) {
            vazio(feed, 'comunicacao', 'uma peça divulgada, com o canal e o idioma');
            return;
        }

        const lista = pubsFiltradas();
        feed.innerHTML = lista.length
            ? lista.map(renderCard).join('')
            : '<div class="cm-vazio">Nenhuma publicação corresponde aos filtros atuais.</div>';
    }

    /* ---------- Render: PPGs ---------- */

    function renderProgresso(trad, total) {
        const host = document.getElementById('cm-ppg-progresso');
        if (!host) return;
        if (!total) {
            // Sem PPGs a barra nao diz nada; o estado vazio fica na tabela.
            host.innerHTML = '';
            host.style.display = 'none';
            return;
        }
        host.style.display = '';
        const pct = Math.round((trad * 100) / total);
        host.innerHTML = `
            <div class="cm-ppg-progresso-info">
                <span><strong>${trad}</strong> de <strong>${total}</strong> PPGs com página traduzida</span>
                <span class="cm-ppg-pct">${pct}%</span>
            </div>
            <div class="cm-ppg-progresso-track">
                <div class="cm-ppg-progresso-fill" style="width: ${pct}%"></div>
            </div>
        `;
    }

    /** Linha unica de colspan 6 usada nos estados carregando / vazio. */
    function linhaAviso(tbody, preencher) {
        const td = document.createElement('td');
        td.colSpan = 6;
        preencher(td);
        const tr = document.createElement('tr');
        tr.appendChild(td);
        tbody.innerHTML = '';
        tbody.appendChild(tr);
    }

    function renderTabelaPpgs() {
        const tbody = document.getElementById('cm-ppg-tbody');
        if (!tbody) return;

        if (!estado.carregado) {
            linhaAviso(tbody, td => carregando(td, 'Carregando PPGs…'));
            return;
        }
        if (!estado.ppgs.length) {
            linhaAviso(tbody, td => vazio(
                td, 'comunicacao_ppgs',
                'um PPG por página, com os idiomas em que ela existe'
            ));
            return;
        }

        tbody.innerHTML = estado.ppgs.map(p => {
            const status = p.traduzido
                ? '<span class="cm-status cm-status-sim"><i class="fi fi-rr-check" aria-hidden="true"></i> Sim</span>'
                : '<span class="cm-status cm-status-nao"><i class="fi fi-rr-cross-small" aria-hidden="true"></i> Não</span>';

            const idiomas = Array.isArray(p.idiomas) && p.idiomas.length
                ? `<div class="cm-ppg-idiomas">${p.idiomas
                    .map(i => `<span class="cm-pub-idioma cm-pub-idioma-${classeDe(i)}">${esc(IDIOMA_LABEL[i] || i)}</span>`)
                    .join('')}</div>`
                : '<span class="cm-ppg-idiomas-vazio">—</span>';

            const href = urlSegura(p.link);
            const linkCell = href
                ? `<a class="cm-ppg-link" href="${esc(href)}" target="_blank" rel="noopener"><i class="fi fi-rr-link-alt" aria-hidden="true"></i> abrir</a>`
                : '<span class="cm-ppg-sem">—</span>';

            return `
                <tr>
                    <td class="cm-ppg-nome">${esc(p.ppg)}</td>
                    <td>${esc(p.ies || '—')}</td>
                    <td class="cm-ppg-nota-num">${esc(p.nota === 0 || p.nota ? p.nota : '—')}</td>
                    <td>${status}</td>
                    <td>${idiomas}</td>
                    <td>${linkCell}</td>
                </tr>
            `;
        }).join('');
    }

    function renderPpgs() {
        const total = estado.ppgs.length;
        const trad  = estado.ppgs.filter(p => p.traduzido).length;
        txt('cm-ppg-count', total ? `${trad} / ${total}` : '—');
        renderProgresso(trad, total);
        renderTabelaPpgs();
    }

    /* ---------- Render geral ---------- */

    function renderAll() {
        renderFiltroIes();
        renderKpis();
        renderFeed();
        renderPpgs();
    }

    /* ---------- Modal: nova publicacao ---------- */

    function preencherIesModal() {
        const sel = document.getElementById('np-ies');
        if (!sel) return;
        // No modal valem todas as IES conhecidas — inclusive as que so
        // aparecem na tabela de PPGs e ainda nao publicaram nada.
        sel.innerHTML = ['<option value="">Selecione…</option>']
            .concat(siglasIes(estado.publicacoes, estado.ppgs)
                .map(i => `<option value="${esc(i)}">${esc(i)}</option>`))
            .join('');
    }

    function abrirModal() {
        const modal = document.getElementById('cm-modal');
        const form = document.getElementById('cm-form-nova');
        if (!modal || !form) return;
        form.reset();
        form.querySelectorAll('.erro').forEach(e => e.classList.remove('visible'));
        preencherIesModal();
        // data default = hoje
        const hoje = new Date();
        const diaBr = `${String(hoje.getDate()).padStart(2, '0')}/${String(hoje.getMonth() + 1).padStart(2, '0')}/${hoje.getFullYear()}`;
        document.getElementById('np-data').value = diaBr;
        if (window.CGT_MASCARA_DATA) window.CGT_MASCARA_DATA(modal);
        if (typeof modal.showModal === 'function') modal.showModal();
        else modal.setAttribute('open', '');
    }

    function fecharModal() {
        const modal = document.getElementById('cm-modal');
        if (!modal) return;
        if (typeof modal.close === 'function') modal.close();
        else modal.removeAttribute('open');
    }

    function validarForm() {
        let ok = true;
        [
            ['np-titulo', 'np-titulo-erro'],
            ['np-tipo',   'np-tipo-erro'],
            ['np-idioma', 'np-idioma-erro'],
            ['np-ies',    'np-ies-erro'],
            ['np-data',   'np-data-erro'],
        ].forEach(([id, erroId]) => {
            const el = document.getElementById(id);
            const erro = document.getElementById(erroId);
            if (!el || !erro) return;
            if (!el.value) { erro.classList.add('visible'); ok = false; }
            else { erro.classList.remove('visible'); }
        });
        return ok;
    }

    function valor(id) {
        const el = document.getElementById(id);
        return el ? String(el.value || '').trim() : '';
    }

    /**
     * Mesmo comportamento do prototipo: a publicacao entra so na lista em
     * memoria. Nao ha escrita no Firestore — a pagina de teste e de leitura.
     */
    function onSubmit(e) {
        e.preventDefault();
        if (!validarForm()) return;

        estado.publicacoes.unshift({
            id: `local-${Date.now()}`,
            ies: valor('np-ies'),
            titulo: valor('np-titulo'),
            tipo: valor('np-tipo'),
            idioma: valor('np-idioma'),
            canal: valor('np-canal') || 'outro',
            canal_nome: valor('np-canal-nome'),
            data: (window.CGT_FORM && window.CGT_FORM.brParaIso(valor('np-data'))) || valor('np-data'),
            link: valor('np-link'),
            resumo: valor('np-resumo'),
            autor: valor('np-autor'),
            destaque: !!document.getElementById('np-destaque').checked,
        });
        fecharModal();
        renderAll();
    }

    /* ---------- Binding ---------- */

    function bind() {
        const selects = {
            'filtro-tipo':   'tipo',
            'filtro-idioma': 'idioma',
            'filtro-ies':    'ies',
            'filtro-canal':  'canal',
        };
        Object.entries(selects).forEach(([id, key]) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('change', () => {
                estado.filtros[key] = el.value;
                renderFeed();
            });
        });

        const btnNova = document.getElementById('cm-btn-nova');
        if (btnNova) btnNova.addEventListener('click', abrirModal);

        const modal = document.getElementById('cm-modal');
        if (modal) {
            modal.querySelectorAll('[data-close="cm-modal"]').forEach(el => {
                el.addEventListener('click', fecharModal);
            });
            // Fechar ao clicar no backdrop
            modal.addEventListener('click', e => { if (e.target === modal) fecharModal(); });
        }

        const form = document.getElementById('cm-form-nova');
        if (form) form.addEventListener('submit', onSubmit);
    }

    /* ---------- Init ---------- */

    async function init() {
        bind();
        renderAll();

        const [pubs, ppgs, ies] = await Promise.all([
            carregar('comunicacao'),
            carregar('comunicacao_ppgs'),
            // As IES participantes, para saber QUAIS ainda não publicaram. Uma
            // leitura a mais, a mesma que o painel já faz — e sem ela a linha
            // de assimetria não teria como existir.
            carregar('diagnostico').catch(() => []),
        ]);

        estado.publicacoes = pubs;
        estado.ies = ies || [];
        // Sem campo de ordem: a tabela agrupa por IES e ordena o PPG dentro dela.
        estado.ppgs = ppgs.slice().sort((a, b) =>
            String(a.ies || '').localeCompare(String(b.ies || ''), 'pt-BR') ||
            String(a.ppg || '').localeCompare(String(b.ppg || ''), 'pt-BR')
        );
        estado.carregado = true;
        renderAll();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
