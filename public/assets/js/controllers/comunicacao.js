
(() => {
    'use strict';

    const { carregar, esc, vazio, carregando, fmtData } = window.CGT;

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

    const estado = {
        publicacoes: [],
        ppgs: [],

        ies: [],
        carregado: false,
        filtros: { tipo: '', idioma: '', ies: '', canal: '' },
    };

    function formatarData(iso) {
        if (!iso) return '—';
        const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso));
        if (!m) return fmtData(iso);
        const mes = MESES_ABR[parseInt(m[2], 10) - 1];
        if (!mes) return fmtData(iso);
        return `${parseInt(m[3], 10)} ${mes} ${m[1]}`;
    }

    function urlSegura(v) {
        if (typeof v !== 'string') return '';
        const s = v.trim();
        return /^https?:\/\
    }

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

    function siglasIes(...listas) {
        const set = new Set();
        listas.forEach(lista => lista.forEach(d => {
            if (d && d.ies) set.add(String(d.ies));
        }));
        return [...set].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    }

    function linhaRazao(o) {
        return '<div class="cm-rz-linha' + (o.alerta ? ' cm-rz-alerta' : '') + '">'
            + '<span class="cm-rz-rot">'
            + (o.alerta ? '<i class="fi fi-rr-exclamation cm-rz-ic" aria-hidden="true"></i>' : '')
            + esc(o.rotulo) + '</span>'
            + '<span class="cm-rz-qual">' + esc(o.qualificador || '') + '</span>'
            + '<span class="cm-rz-val">' + esc(o.valor) + '</span>'
            + '</div>';
    }

    function iesSemPublicacao() {
        const daRede = (estado.ies || [])
            .map(d => String((d && d.sigla) || '').trim())
            .filter(Boolean);
        if (!daRede.length) return [];
        const publicaram = new Set(siglasIes(estado.publicacoes));
        return daRede.filter(sigla => !publicaram.has(sigla))
            .sort((a, b) => a.localeCompare(b, 'pt-BR'));
    }

    function emLista(nomes) {
        if (nomes.length < 2) return nomes[0] || '';
        return nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1];
    }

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

    function renderProgresso(trad, total) {
        const host = document.getElementById('cm-ppg-progresso');
        if (!host) return;
        if (!total) {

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

    function renderAll() {
        renderFiltroIes();
        renderKpis();
        renderFeed();
        renderPpgs();
    }

    function preencherIesModal() {
        const sel = document.getElementById('np-ies');
        if (!sel) return;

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

            modal.addEventListener('click', e => { if (e.target === modal) fecharModal(); });
        }

        const form = document.getElementById('cm-form-nova');
        if (form) form.addEventListener('submit', onSubmit);
    }

    async function init() {
        bind();
        renderAll();

        const [pubs, ppgs, ies] = await Promise.all([
            carregar('comunicacao'),
            carregar('comunicacao_ppgs'),

            carregar('diagnostico').catch(() => []),
        ]);

        estado.publicacoes = pubs;
        estado.ies = ies || [];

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
