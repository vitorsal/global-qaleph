/* ============================================================
 * producao-cientifica.js — Produção científica (CAPES Global · teste)
 *
 * Porte de /assets/js/producao-cientifica-mock.js. A logica de render, as
 * classes CSS e o comportamento dos filtros sao os mesmos; o que mudou:
 *   - o bloco MOCK_PUBS (dados ficticios) saiu; as publicacoes vem da colecao
 *     Firestore `cgt_producao_cientifica`, um documento por publicacao;
 *   - a dimensao "rede" saiu (sistema de rede unica), junto com as pills
 *     RIUDS/GAIA/UNICLIMA, `filtros.rede`, onRedeClick e pubsDaRede();
 *   - o gate por perfil (aplicarPerfil / __PRODUCAO_APLICAR_PERFIL /
 *     TEMA_NUM_PARA_CHAVE) saiu: a pagina de teste e publica e nao tem sessao
 *     para consultar;
 *   - o <select> de projeto nao tem mais opcoes fixas: e montado a partir dos
 *     documentos carregados (nome de projeto e dado, nao apresentacao);
 *   - esc()/cor() agora vem de CGT (db.js) e sao aplicados a todo valor vindo
 *     do banco, que e nao confiavel;
 *   - Validar / Contestar / Classificar continuam existindo, mas sao locais a
 *     sessao: nao ha escrita no Firestore nesta pagina publica. O rodape do
 *     card diz isso quando a alteracao foi feita aqui.
 *
 * Schema de cgt_producao_cientifica/{id}:
 *   titulo, tipo ('artigo'|'capitulo'|'anais'|'livro'|'tecnica'),
 *   status ('validado'|'pendente'|'contestado'),
 *   tema (nome do tema estrategico, texto livre — casa com cgt_plano_acao.nome),
 *   projeto_id, projeto_nome,
 *   autores [{ nome, ies, beneficiario }],
 *   periodico, volume, doi, data ('AAAA-MM'), fonte,
 *   cita_capes ('cita'|'nao_cita'|'indefinida'),
 *   coautoria ('internacional'|'nacional'|'individual'),
 *   ods (number[] 1..17),
 *   validado_por, validado_em (ISO), contestado_por, contestado_motivo
 * ============================================================ */
(() => {
    'use strict';

    const { carregar, esc, cor, vazio, carregando, fmtMoeda, fmtData } = window.CGT;

    const COLECAO = 'producao_cientifica';

    /* ---------- Dicionarios (presentacional, nao e dado) ---------- */

    const TIPOS = {
        artigo:   'Artigo',
        capitulo: 'Capítulo',
        anais:    'Anais',
        livro:    'Livro',
        tecnica:  'Técnica',
    };

    const STATUS_LABEL = {
        validado:   'Validado',
        pendente:   'Pendente',
        contestado: 'Contestado',
    };

    // Os temas NAO sao constante: sao os temas estrategicos desta rede, ou
    // seja, dado. Vem dos proprios documentos (campo `tema`), do mesmo jeito
    // que o filtro de projeto.

    const MESES = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

    // Cores dos marcadores da sidebar. Todas sao constantes deste arquivo —
    // nenhuma cor vem do banco. As hex ainda passam por cor(); os tokens
    // var(--...) sao literais do CSS e seguem crus (cor() rejeitaria a sintaxe).
    const CORES = {
        artigo:        '#1565C0',
        capitulo:      '#3C3489',
        anais:         '#0F6E56',
        livro:         '#712B13',
        tecnica:       '#888888',
        positivo:      'var(--color-positive)',
        negativo:      'var(--color-negative)',
        atencao:       'var(--color-warning)',
        neutro:        'var(--color-text-muted)',
        internacional: '#0F6E56',
    };

    /* ---------- Estado ---------- */

    const estado = {
        pubs: [],
        carregado: false,
        filtros: {
            tema:       '',
            projeto:    '',
            tipo:       '',
            citacao:    '',
            coautoria:  '',
            status:     '',
            semCitacao: false,
        },
    };

    /* ---------- Helpers ---------- */

    /** Token de CSS passa direto; qualquer outra coisa e validada por cor(). */
    function corSegura(c) {
        if (typeof c === 'string' && /^var\(--[a-z0-9-]+\)$/i.test(c)) return c;
        return cor(c, '#999');
    }

    /** Fragmento de classe CSS derivado de valor do banco: so [a-z0-9-]. */
    function chaveClasse(v) {
        const s = String(v == null ? '' : v).toLowerCase().replace(/[^a-z0-9-]/g, '');
        return s || 'indefinido';
    }

    /**
     * 'AAAA-MM' → 'Mar/2026'. Aceita 'AAAA-MM-DD' e tambem 'AAAA' sozinho —
     * o export do Scopus so traz o ano (coluna `Year`), sem mes.
     */
    function formatarMesAno(iso) {
        const s = String(iso == null ? '' : iso).trim();
        const m = /^(\d{4})(?:-(\d{2}))?/.exec(s);
        if (!m) return '—';
        if (!m[2]) return m[1];
        const mes = MESES[parseInt(m[2], 10) - 1];
        return mes ? `${mes}/${m[1]}` : m[1];
    }

    /** Lista separada por ';' (padrao do Scopus) → array limpo. */
    function listaPontoVirgula(v) {
        if (Array.isArray(v)) return v.map(x => String(x).trim()).filter(Boolean);
        if (typeof v !== 'string') return [];
        return v.split(';').map(x => x.trim()).filter(Boolean);
    }

    function num(v) {
        const n = Number(v);
        return Number.isFinite(n) ? n : null;
    }

    function txt(v) {
        return v === null || v === undefined ? '' : String(v);
    }

    function hojeISO() {
        return new Date().toISOString().slice(0, 10);
    }

    /**
     * Documento do Firestore → publicacao com todos os campos no tipo esperado.
     * O banco pode estar vazio, incompleto ou com campo de tipo errado; o render
     * assume que passou por aqui e nunca testa `undefined` de novo.
     */
    function normalizar(doc) {
        const d = doc || {};
        const data = d.data && typeof d.data.toDate === 'function'
            ? d.data.toDate().toISOString().slice(0, 7)
            : (typeof d.data === 'string' ? d.data : '');

        return {
            id:            String(d.id || ''),
            titulo:        d.titulo || '',
            tipo:          d.tipo || '',
            status:        STATUS_LABEL[d.status] ? d.status : 'pendente',
            tema:          d.tema || '',
            projeto_id:    d.projeto_id || '',
            projeto_nome:  d.projeto_nome || '',
            autores:       Array.isArray(d.autores)
                               ? d.autores.filter(a => a && typeof a === 'object')
                               : [],
            periodico:     d.periodico || '',
            volume:        d.volume || '',
            doi:           d.doi || '',
            data:          data,
            fonte:         d.fonte || '',
            cita_capes:    d.cita_capes || 'indefinida',
            coautoria:     d.coautoria || '',
            ods:           Array.isArray(d.ods)
                               ? d.ods.map(n => parseInt(n, 10))
                                      .filter(n => n >= 1 && n <= 17)
                                      .sort((a, b) => a - b)
                               : [],
            validado_por:      d.validado_por || '',
            validado_em:       d.validado_em || '',
            contestado_por:    d.contestado_por || '',
            contestado_motivo: d.contestado_motivo || '',

            // ── Metadados bibliograficos (export do Scopus) ──────────────
            // Todas as 45 colunas de um CSV do Scopus sao aceitas. As que tem
            // equivalente canonico acima (Title→titulo, DOI→doi, Source
            // title→periodico, Year→data, Document Type→tipo, Source→fonte)
            // nao se repetem aqui; o resto entra com o nome da coluna em
            // snake_case. Documento que nao veio do Scopus simplesmente nao
            // tem esses campos, e a UI omite cada bloco ausente.
            authors_raw:               txt(d.authors_raw),
            author_full_names:         txt(d.author_full_names),
            author_ids:                txt(d.author_ids),
            issue:                     txt(d.issue),
            art_no:                    txt(d.art_no),
            page_start:                txt(d.page_start),
            page_end:                  txt(d.page_end),
            cited_by:                  num(d.cited_by),
            link:                      txt(d.link),
            affiliations:              txt(d.affiliations),
            authors_with_affiliations: txt(d.authors_with_affiliations),
            abstract:                  txt(d.abstract),
            author_keywords:           listaPontoVirgula(d.author_keywords),
            index_keywords:            listaPontoVirgula(d.index_keywords),
            molecular_sequence_numbers: txt(d.molecular_sequence_numbers),
            chemicals_cas:             txt(d.chemicals_cas),
            tradenames:                txt(d.tradenames),
            manufacturers:             txt(d.manufacturers),
            funding_details:           txt(d.funding_details),
            funding_texts:             txt(d.funding_texts),
            references:                txt(d.references),
            correspondence_address:    txt(d.correspondence_address),
            editors:                   txt(d.editors),
            publisher:                 txt(d.publisher),
            sponsors:                  txt(d.sponsors),
            conference_name:           txt(d.conference_name),
            conference_date:           txt(d.conference_date),
            conference_location:       txt(d.conference_location),
            conference_code:           txt(d.conference_code),
            issn:                      txt(d.issn),
            isbn:                      txt(d.isbn),
            coden:                     txt(d.coden),
            pubmed_id:                 txt(d.pubmed_id),
            language:                  txt(d.language),
            abbreviated_source_title:  txt(d.abbreviated_source_title),
            document_type:             txt(d.document_type),
            publication_stage:         txt(d.publication_stage),
            open_access:               txt(d.open_access),
            eid:                       txt(d.eid),

            _local: false,   // alterado nesta sessao (nao gravado)
        };
    }

    /** Chave usada tanto no <option> quanto no filtro de projeto. */
    function chaveProjeto(p) {
        return p.projeto_id || p.projeto_nome || '';
    }

    function pubsFiltradas() {
        const f = estado.filtros;
        return estado.pubs.filter(p => {
            if (f.tema       && p.tema          !== f.tema)      return false;
            if (f.projeto    && chaveProjeto(p) !== f.projeto)   return false;
            if (f.tipo       && p.tipo          !== f.tipo)      return false;
            if (f.citacao    && p.cita_capes    !== f.citacao)   return false;
            if (f.coautoria  && p.coautoria     !== f.coautoria) return false;
            if (f.status     && p.status        !== f.status)    return false;
            if (f.semCitacao && p.cita_capes    !== 'nao_cita')  return false;
            return true;
        });
    }

    function setTexto(id, valor) {
        const el = document.getElementById(id);
        if (el) el.textContent = valor;
    }

    /* ---------- Render: KPIs ---------- */

    function renderKpis() {
        const arr      = estado.pubs;
        const total    = arr.length;
        const valid    = arr.filter(p => p.status     === 'validado').length;
        const intl     = arr.filter(p => p.coautoria  === 'internacional').length;
        const citam    = arr.filter(p => p.cita_capes === 'cita').length;
        const naoCitam = arr.filter(p => p.cita_capes === 'nao_cita').length;
        // total 0 tambem cobre o estado "ainda carregando": nada de 0% na tela.
        const pct      = total ? Math.round((valid * 100) / total) : 0;

        setTexto('kpi-detectadas',    total ? total    : '—');
        setTexto('kpi-validadas',     total ? valid    : '—');
        setTexto('kpi-validadas-sub', total ? `${pct}% do total` : '—');
        setTexto('kpi-coautoria',     total ? intl     : '—');
        setTexto('kpi-citam',         total ? citam    : '—');
        setTexto('kpi-nao-citam-sub', total ? `${naoCitam} sem citação` : '—');
    }

    /* ---------- Render: feed ---------- */

    function textoValidacao(p) {
        if (p._local) return 'Validado nesta sessão — alteração local, não gravada';
        const partes = [];
        if (p.validado_por) partes.push(`por ${p.validado_por}`);
        if (p.validado_em)  partes.push(`em ${fmtData(p.validado_em)}`);
        return partes.length ? `Validado ${partes.join(' ')}` : 'Validado';
    }

    function textoContestacao(p) {
        const motivo = p.contestado_motivo || '—';
        if (p._local) return `Contestado nesta sessão — motivo: ${motivo} (não gravado)`;
        const quem = p.contestado_por ? ` por ${p.contestado_por}` : '';
        return `Contestado${quem} — motivo: ${motivo}`;
    }

    function renderFoot(p) {
        const citaChip = p.cita_capes === 'cita'     ? '<span class="pc-cita pc-cita--cita">Cita CAPES</span>'
                       : p.cita_capes === 'nao_cita' ? '<span class="pc-cita pc-cita--nao-cita">Não cita CAPES</span>'
                       :                               '<span class="pc-cita pc-cita--indefinida">Citação indefinida</span>';

        let acoes = '';
        if (p.status === 'validado') {
            acoes = `<div class="pc-meta-acao">${esc(textoValidacao(p))}</div>`;
        } else if (p.status === 'contestado') {
            acoes = `<div class="pc-meta-acao contestado">${esc(textoContestacao(p))}</div>`;
        } else {
            // O `17` era literal aqui. Agora vem do tamanho da lista: se a ONU
            // acrescentar um objetivo, muda o JSON e esta tela acompanha. O
            // fallback preserva o comportamento antigo se a lista nao chegou.
            const quantos = LISTA_ODS.length || 17;
            const checks = Array.from({ length: quantos }, (_, i) => {
                const n = LISTA_ODS.length ? LISTA_ODS[i].num : i + 1;
                const checked = p.ods.indexOf(n) !== -1 ? 'checked' : '';
                const nome = NOME_ODS[n] ? ' · ' + esc(NOME_ODS[n]) : '';
                return `<label><input type="checkbox" data-ods="${n}" ${checked}> ODS ${n}${nome}</label>`;
            }).join('');
            acoes = `
                <div class="pc-pub-acoes">
                    <button type="button" class="pc-btn-validar"  data-acao="validar"      data-id="${esc(p.id)}">Validar</button>
                    <button type="button" class="pc-btn-outline"  data-acao="contestar"    data-id="${esc(p.id)}">Contestar</button>
                    <span class="pc-classificar-pop">
                        <button type="button" class="pc-btn-outline" data-acao="classificar" data-id="${esc(p.id)}">Classificar</button>
                        <div class="pc-classificar-lista">${checks}</div>
                    </span>
                </div>
            `;
        }

        return `<div class="pc-pub-foot">${citaChip}${acoes}</div>`;
    }

    function renderTags(p) {
        return [
            // O nome completo vai no `title` e nao no texto: o chip mora num
            // cartao estreito, e dezessete nomes por extenso o quebrariam. O
            // `title` da a quem passa o mouse e a quem usa leitor de tela.
            ...p.ods.map(n => NOME_ODS[n]
                ? `<span class="pc-tag pc-tag--ods" title="${esc(NOME_ODS[n])}">ODS ${n}</span>`
                : `<span class="pc-tag pc-tag--ods">ODS ${n}</span>`),
            p.tema ? `<span class="pc-tag pc-tag--tema">${esc(p.tema)}</span>` : '',
        ].join('');
    }

    /** URL do banco: so http(s) vira href, o resto sai como texto. */
    function urlSegura(u) {
        return /^https?:\/\//i.test(String(u || '')) ? String(u) : '';
    }

    /**
     * Bloco recolhivel com os metadados do Scopus. Cada pedaco so aparece se
     * o documento tiver o campo — publicacao cadastrada a mao nao mostra nada
     * disso e o <details> inteiro some.
     */
    function renderScopus(p) {
        const linhas = [];
        const add = (rot, val) => { if (val) linhas.push([rot, val]); };

        // Referencia completa
        const pag = [p.page_start, p.page_end].filter(Boolean).join('–');
        add('Fascículo', p.issue);
        add('Artigo nº', p.art_no);
        add('Páginas', pag);
        add('Publisher', p.publisher);
        add('ISSN', p.issn);
        add('ISBN', p.isbn);
        add('CODEN', p.coden);
        add('PubMed', p.pubmed_id);
        add('Idioma', p.language);
        add('Tipo (origem)', p.document_type);
        add('Estágio', p.publication_stage);
        add('Acesso aberto', p.open_access);
        add('EID', p.eid);

        // Evento (so em conference paper)
        add('Evento', p.conference_name);
        add('Data do evento', p.conference_date);
        add('Local', p.conference_location);
        add('Código do evento', p.conference_code);

        // Autoria e vínculo
        add('Autores (Scopus)', p.author_full_names);
        add('Afiliações', p.affiliations);
        add('Correspondência', p.correspondence_address);
        add('Editores', p.editors);

        // Fomento — é o que sustenta a classificação de citação à CAPES
        add('Fomento', p.funding_details);
        add('Texto de fomento', p.funding_texts);
        add('Patrocinadores', p.sponsors);

        // Indexação química/biológica (raro, mas o Scopus exporta)
        add('Sequências moleculares', p.molecular_sequence_numbers);
        add('Químicos/CAS', p.chemicals_cas);
        add('Nomes comerciais', p.tradenames);
        add('Fabricantes', p.manufacturers);

        const kwAut = p.author_keywords.length
            ? `<div class="pc-kw"><span class="pc-kw-rot">Palavras-chave do autor</span>${
                p.author_keywords.map(k => `<span class="pc-kw-item">${esc(k)}</span>`).join('')}</div>` : '';
        const kwIdx = p.index_keywords.length
            ? `<div class="pc-kw"><span class="pc-kw-rot">Termos de indexação</span>${
                p.index_keywords.map(k => `<span class="pc-kw-item">${esc(k)}</span>`).join('')}</div>` : '';

        const resumo = p.abstract
            ? `<div class="pc-abstract"><span class="pc-kw-rot">Resumo</span><p>${esc(p.abstract)}</p></div>` : '';

        const refs = p.references
            ? `<div class="pc-refs"><span class="pc-kw-rot">Referências</span><p>${esc(p.references)}</p></div>` : '';

        if (!linhas.length && !kwAut && !kwIdx && !resumo && !refs) return '';

        const tabela = linhas.length
            ? `<dl class="pc-meta">${linhas.map(([r, v]) =>
                `<dt>${esc(r)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : '';

        return `
            <details class="pc-scopus">
                <summary>Metadados completos</summary>
                <div class="pc-scopus-body">
                    ${resumo}${kwAut}${kwIdx}${tabela}${refs}
                </div>
            </details>`;
    }

    function renderPub(p) {
        const semCit     = p.cita_capes === 'nao_cita' ? ' sem-citacao' : '';
        const tipoLabel  = String(TIPOS[p.tipo] || p.tipo || 'Publicação').toUpperCase();
        const statusText = String(STATUS_LABEL[p.status] || p.status).toUpperCase();
        const intlChip   = p.coautoria === 'internacional'
            ? '<span class="pc-chip pc-chip--coaut-intl">Coautoria intl.</span>' : '';

        const autoresHtml = p.autores.map(a =>
            a.beneficiario
                ? `<span class="beneficiario">${esc(a.nome)}</span>`
                : esc(a.nome)
        ).join(', ') || 'Autoria não informada';

        // Linha do periodico: so entram os pedacos que existem no documento.
        // O volume ganha fasciculo e paginas quando o Scopus os trouxe.
        const vol = [
            p.volume,
            p.issue ? `(${p.issue})` : '',
            [p.page_start, p.page_end].filter(Boolean).join('–'),
        ].filter(Boolean).join(' ');

        const ref = [
            p.periodico,
            vol,
            p.doi   ? `DOI: ${p.doi}`     : '',
            p.fonte ? `Fonte: ${p.fonte}` : '',
        ].filter(Boolean).map(esc).join(' · ');

        // Chips extras vindos do Scopus
        const href = urlSegura(p.link);
        const chipLink = href
            ? `<a class="pc-chip pc-chip--link" href="${esc(href)}" target="_blank" rel="noopener">Ver no Scopus</a>` : '';
        const chipCit = Number.isFinite(p.cited_by)
            ? `<span class="pc-chip pc-chip--cit" title="Citações registradas na base">${p.cited_by} cit.</span>` : '';
        const chipOA = /open access/i.test(p.open_access)
            ? '<span class="pc-chip pc-chip--oa">Acesso aberto</span>' : '';

        return `
            <article class="pc-pub${semCit}" data-id="${esc(p.id)}">
                <div class="pc-pub-topo">
                    <div class="pc-pub-chips">
                        <span class="pc-chip pc-chip--${esc(chaveClasse(p.tipo))}">${esc(tipoLabel)}</span>
                        <span class="pc-chip pc-chip--${esc(chaveClasse(p.status))}">${esc(statusText)}</span>
                        ${intlChip}${chipOA}${chipCit}${chipLink}
                    </div>
                    <div class="pc-pub-data">${esc(formatarMesAno(p.data))}</div>
                </div>
                <h2 class="pc-pub-titulo">${esc(p.titulo || 'Sem título')}</h2>
                <div class="pc-pub-autores">${autoresHtml}</div>
                <div class="pc-pub-periodico">${ref || '—'}</div>
                <div class="pc-pub-tags">${renderTags(p)}</div>
                ${renderScopus(p)}
                ${renderFoot(p)}
            </article>
        `;
    }

    function renderFeed() {
        const feed = document.getElementById('pc-feed');
        if (!feed) return;

        if (!estado.carregado) {
            carregando(feed, 'Carregando publicações…');
            return;
        }

        if (!estado.pubs.length) {
            vazio(feed, COLECAO,
                'um artigo por publicação, com o periódico e a coautoria internacional');
            return;
        }

        const lista = pubsFiltradas();
        feed.innerHTML = lista.length
            ? lista.map(renderPub).join('')
            : '<div class="pc-vazio">Nenhuma publicação corresponde aos filtros atuais.</div>';
    }

    /* ---------- Render: sidebar ---------- */

    function contar(arr, key) {
        return arr.reduce((acc, p) => {
            const k = p[key];
            if (k === '' || k == null) return acc;
            acc[k] = (acc[k] || 0) + 1;
            return acc;
        }, {});
    }

    function isActive(group, value) {
        if (group === 'tipo')      return estado.filtros.tipo      === value;
        if (group === 'citacao')   return estado.filtros.citacao   === value;
        if (group === 'coautoria') return estado.filtros.coautoria === value;
        if (group === 'status')    return estado.filtros.status    === value;
        return false;
    }

    function row(label, count, group, value, dotColor, opts) {
        const o = opts || {};
        const active = isActive(group, value) ? ' active' : '';
        const staticClass = o.static ? ' static' : '';
        const dot = dotColor
            ? `<span class="dot" style="background:${corSegura(dotColor)}"></span>`
            : '';
        return `<div class="pc-sb-row${active}${staticClass}" data-group="${esc(group)}" data-value="${esc(value)}">
            <span class="label">${dot}${esc(label)}</span>
            <span class="count">${count || 0}</span>
        </div>`;
    }

    function renderSidebar() {
        const alvos = document.querySelectorAll('.pc-sb-rows');
        if (!alvos.length) return;
        const host = document.getElementById('pc-sidebar');
        const corpo = document.querySelector('.pc-corpo');

        // Sem dado nao ha o que resumir: a coluna inteira sai (e o grid volta a
        // uma coluna), em vez de cinco blocos zerados ao lado do estado vazio.
        if (!estado.carregado || !estado.pubs.length) {
            alvos.forEach(el => { el.innerHTML = ''; });
            if (host) host.style.display = 'none';
            if (corpo) corpo.style.gridTemplateColumns = '1fr';
            return;
        }
        if (host) host.style.display = '';
        if (corpo) corpo.style.gridTemplateColumns = '';

        const arr = estado.pubs;
        const cT  = contar(arr, 'tipo');
        const cC  = contar(arr, 'cita_capes');
        const cO  = contar(arr, 'coautoria');
        const cS  = contar(arr, 'status');
        const cF  = contar(arr, 'fonte');

        const blocos = {
            tipo: [
                row('Artigo',   cT.artigo,   'tipo', 'artigo',   CORES.artigo),
                row('Capítulo', cT.capitulo, 'tipo', 'capitulo', CORES.capitulo),
                row('Anais',    cT.anais,    'tipo', 'anais',    CORES.anais),
                row('Livro',    cT.livro,    'tipo', 'livro',    CORES.livro),
                row('Técnica',  cT.tecnica,  'tipo', 'tecnica',  CORES.tecnica),
            ].join(''),
            citacao: [
                row('Cita',       cC.cita,       'citacao', 'cita',       CORES.positivo),
                row('Não cita',   cC.nao_cita,   'citacao', 'nao_cita',   CORES.negativo),
                row('Indefinida', cC.indefinida, 'citacao', 'indefinida', CORES.neutro),
            ].join(''),
            coautoria: [
                row('Internacional', cO.internacional, 'coautoria', 'internacional', CORES.internacional),
                row('Nacional',      cO.nacional,      'coautoria', 'nacional',      CORES.neutro),
                row('Individual',    cO.individual,    'coautoria', 'individual',    CORES.neutro),
            ].join(''),
            status: [
                row('Validadas',   cS.validado,   'status', 'validado',   CORES.positivo),
                row('Pendentes',   cS.pendente,   'status', 'pendente',   CORES.atencao),
                row('Contestadas', cS.contestado, 'status', 'contestado', CORES.negativo),
            ].join(''),
            // Fonte e texto livre do documento: sem paleta fixa e sem clique.
            fonte: Object.keys(cF)
                .sort((a, b) => cF[b] - cF[a])
                .map(f => row(f, cF[f], 'fonte', f, null, { static: true }))
                .join('') || '<div class="pc-sb-row static"><span class="label">—</span></div>',
        };

        alvos.forEach(el => {
            el.innerHTML = blocos[el.dataset.group] || '';
        });
    }

    /* ---------- Filtro de tema (montado a partir do dado) ---------- */

    function popularFiltroTema() {
        const sel = document.getElementById('f-tema');
        if (!sel) return;

        const temas = Array.from(new Set(
            estado.pubs.map(p => p.tema).filter(t => typeof t === 'string' && t.trim())
        )).sort((a, b) => a.localeCompare(b, 'pt-BR'));

        const anterior = estado.filtros.tema;
        sel.innerHTML = '<option value="">Todos os temas</option>' +
            temas.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join('');

        sel.disabled = temas.length === 0;

        // Se o tema selecionado sumiu num recarregamento, volta para "todos".
        if (temas.includes(anterior)) {
            sel.value = anterior;
        } else {
            estado.filtros.tema = '';
            sel.value = '';
        }
    }

    /* ---------- Filtro de projeto (montado a partir do dado) ---------- */

    function popularFiltroProjeto() {
        const sel = document.getElementById('f-projeto');
        if (!sel) return;

        const projetos = new Map();   // chave → rotulo
        estado.pubs.forEach(p => {
            const k = chaveProjeto(p);
            if (k && !projetos.has(k)) projetos.set(k, p.projeto_nome || k);
        });

        const anterior = estado.filtros.projeto;
        const opcoes = Array.from(projetos.entries())
            .sort((a, b) => String(a[1]).localeCompare(String(b[1]), 'pt-BR'));

        sel.innerHTML = '<option value="">Todos os projetos</option>' +
            opcoes.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('');

        sel.disabled = opcoes.length === 0;

        if (projetos.has(anterior)) {
            sel.value = anterior;
        } else {
            estado.filtros.projeto = '';
            sel.value = '';
        }
    }

    /* ---------- Render geral ---------- */

    function renderAll() {
        renderKpis();
        renderFeed();
        renderSidebar();
    }

    /* ---------- Handlers ---------- */

    function onFiltroSelect(key, value) {
        estado.filtros[key] = value;
        renderAll();
    }

    function onChipSemCitacao() {
        const chip = document.getElementById('chip-sem-citacao');
        estado.filtros.semCitacao = !estado.filtros.semCitacao;
        if (chip) {
            chip.classList.toggle('active', estado.filtros.semCitacao);
            chip.setAttribute('aria-pressed', estado.filtros.semCitacao ? 'true' : 'false');
        }
        renderAll();
    }

    /* Validar / contestar / classificar sao locais a sessao: esta pagina e
       publica e nao escreve no Firestore. Ao recarregar, volta o que esta no
       banco. O rodape do card avisa (`_local`). */

    function onValidar(pub) {
        pub.status      = 'validado';
        pub.validado_em = hojeISO();
        pub._local      = true;
        renderAll();
    }

    function onContestarAbrir(pub, btn) {
        const card = btn.closest('.pc-pub');
        if (!card || card.querySelector('.pc-contestar-wrap')) return;

        const wrap = document.createElement('div');
        wrap.className = 'pc-contestar-wrap';
        wrap.innerHTML = `
            <input type="text" placeholder="Motivo da contestação…" aria-label="Motivo">
            <button type="button" class="pc-btn-confirmar">Confirmar</button>
            <button type="button" class="pc-btn-outline" data-cancelar>Cancelar</button>
        `;

        const foot = card.querySelector('.pc-pub-foot');
        if (!foot) return;
        foot.insertAdjacentElement('afterend', wrap);

        const input = wrap.querySelector('input');
        input.focus();

        const confirmar = () => {
            const motivo = input.value.trim();
            if (!motivo) { input.focus(); return; }
            pub.status            = 'contestado';
            pub.contestado_motivo = motivo;   // texto do usuario: escapado no render
            pub._local            = true;
            renderAll();
        };

        wrap.querySelector('.pc-btn-confirmar').addEventListener('click', confirmar);
        wrap.querySelector('[data-cancelar]').addEventListener('click', () => wrap.remove());
        input.addEventListener('keydown', e => {
            if (e.key === 'Enter')  { e.preventDefault(); confirmar(); }
            if (e.key === 'Escape') { wrap.remove(); }
        });
    }

    function onClassificar(btn) {
        // O popover e localizado pelo DOM, nao por seletor com o id do documento
        // (id vem do banco e nao e seguro dentro de um seletor CSS).
        const pop = btn.parentElement && btn.parentElement.querySelector('.pc-classificar-lista');
        document.querySelectorAll('.pc-classificar-lista.aberto').forEach(l => {
            if (l !== pop) l.classList.remove('aberto');
        });
        if (pop) pop.classList.toggle('aberto');
    }

    function onOdsChange(cb) {
        const card = cb.closest('.pc-pub');
        if (!card) return;
        const pub = estado.pubs.find(p => p.id === card.dataset.id);
        if (!pub) return;

        const n = parseInt(cb.dataset.ods, 10);
        if (!(n >= 1 && n <= 17)) return;

        if (cb.checked) {
            if (pub.ods.indexOf(n) === -1) pub.ods.push(n);
            pub.ods.sort((a, b) => a - b);
        } else {
            pub.ods = pub.ods.filter(x => x !== n);
        }

        const tagsEl = card.querySelector('.pc-pub-tags');
        if (tagsEl) tagsEl.innerHTML = renderTags(pub);
    }

    function onSidebarClick(e) {
        const linha = e.target.closest('.pc-sb-row');
        if (!linha || linha.classList.contains('static')) return;
        const g = linha.dataset.group;
        const v = linha.dataset.value;
        if (!(g in estado.filtros)) return;

        const select = document.getElementById(`f-${g}`);
        const novo = estado.filtros[g] === v ? '' : v;
        estado.filtros[g] = novo;
        if (select) select.value = novo;
        renderAll();
    }

    /* ---------- Binding ---------- */

    function bind() {
        const selectKeys = {
            'f-tema': 'tema', 'f-projeto': 'projeto', 'f-tipo': 'tipo',
            'f-citacao': 'citacao', 'f-coautoria': 'coautoria', 'f-status': 'status',
        };
        Object.keys(selectKeys).forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('change', () => onFiltroSelect(selectKeys[id], el.value));
        });

        const chip = document.getElementById('chip-sem-citacao');
        if (chip) chip.addEventListener('click', onChipSemCitacao);

        const feed = document.getElementById('pc-feed');
        if (feed) {
            feed.addEventListener('click', e => {
                const btn = e.target.closest('[data-acao]');
                if (!btn) return;
                const pub = estado.pubs.find(p => p.id === btn.dataset.id);
                if (!pub) return;

                if      (btn.dataset.acao === 'validar')     onValidar(pub);
                else if (btn.dataset.acao === 'contestar')   onContestarAbrir(pub, btn);
                else if (btn.dataset.acao === 'classificar') onClassificar(btn);
            });
            feed.addEventListener('change', e => {
                const cb = e.target.closest('input[type="checkbox"][data-ods]');
                if (cb) onOdsChange(cb);
            });
        }

        document.addEventListener('click', e => {
            if (e.target.closest('.pc-classificar-pop')) return;
            document.querySelectorAll('.pc-classificar-lista.aberto')
                .forEach(l => l.classList.remove('aberto'));
        });

        const sidebar = document.getElementById('pc-sidebar');
        if (sidebar) sidebar.addEventListener('click', onSidebarClick);
    }

    /* ---------- Init ---------- */

    /* Numero -> nome da ODS. Vem de `/assets/dados/ods.json` pelo CGT_LISTAS.
     * Esta tela mostrava so "ODS 7", inclusive na lista de dezessete caixas de
     * selecao: um numero sem nome nao diz nada a quem nao decorou a Agenda
     * 2030, e para leitor de tela e uma sequencia de dezessete rotulos sem
     * significado. O Plano de Acao ja mostrava o nome; era a mesma lista. */
    let NOME_ODS = {};
    let LISTA_ODS = [];

    async function init() {
        bind();
        renderAll();   // estado de carregando

        // Antes do primeiro render com dados: os rotulos das caixas dependem
        // dela. Falha de rede devolve {} e a tela cai no numero puro, que e
        // como ela ja era — degrada, nao quebra.
        if (window.CGT_LISTAS) {
            LISTA_ODS = await window.CGT_LISTAS.ods();
            NOME_ODS = await window.CGT_LISTAS.odsPorNumero();
        }

        const docs = await carregar(COLECAO);
        estado.pubs = docs
            .map(normalizar)
            // Mais recentes primeiro. 'AAAA-MM' ordena bem como string; documento
            // sem data cai no fim, nao no topo.
            .sort((a, b) =>
                String(b.data).localeCompare(String(a.data)) ||
                String(a.titulo).localeCompare(String(b.titulo), 'pt-BR'));
        estado.carregado = true;

        popularFiltroTema();
        popularFiltroProjeto();
        renderAll();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
