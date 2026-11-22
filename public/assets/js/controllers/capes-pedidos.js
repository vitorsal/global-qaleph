
(() => {
    'use strict';

    const { carregar, esc, vazio, carregando, fmtMoeda, fmtData, REDE } = window.CGT;

    const KEY = 'pedidos';

    let PODE_APROVAR = false;

    let PODE_ACOMPANHAR = false;

    const PAPEIS_QUE_APROVAM = ['comite_administrativo', 'comite_gestor'];

    const PAPEIS_QUE_ACOMPANHAM = ['comite_administrativo', 'comite_gestor'];

    const DIAS_DEMORA = 15;

    function autorDaAcao() {
        const s = estado.sessao || {};
        return {
            uid: s.uid || null,
            nome: s.nome || s.email || s.uid || 'sem identificacao',
        };
    }

    function quemAgiu(item) {
        const nome = String((item && (item.por_nome || item.por)) || '').trim();
        if (!nome || nome === 'teste') return '';
        return nome;
    }

    const SC = {

        rascunho:         { tb: 'tb-neutro', t: 'Rascunho — não enviado', css: '' },
        enviado:          { tb: 'tb-neutro', t: 'Aguardando aprovação',  css: '' },

        em_analise:       { tb: 'tb-neutro', t: 'Aguardando aprovação',  css: '' },
        aprovado:         { tb: 'tb-ok',     t: 'Aprovado',              css: 'cp-status-badge--green' },
        devolvido:        { tb: 'tb-danger', t: 'Devolvido',             css: 'cp-status-badge--red' },
        rejeitado:        { tb: 'tb-danger', t: 'Rejeitado',             css: 'cp-status-badge--red' },
        prest_pendente:   { tb: 'tb-alerta', t: 'Prestação pendente',    css: 'cp-status-badge--yellow' },
        prest_em_analise: { tb: 'tb-alerta', t: 'Prestação em análise',  css: '' },
        prest_pendencia:  { tb: 'tb-danger', t: 'Doc rejeitado',         css: 'cp-status-badge--red' },
        prest_aprovada:   { tb: 'tb-ok',     t: 'Concluído',             css: 'cp-status-badge--green' },
    };

    const DOT = {
        rascunho: 'gray',
        enviado: 'blue', em_analise: 'blue',
        aprovado: 'green',
        devolvido: 'red', rejeitado: 'red',
        prest_pendente: 'yellow', prest_em_analise: 'yellow', prest_pendencia: 'yellow',
        prest_aprovada: 'gray',
    };

    const PILL_STATUSES = {
        aguardando: ['enviado', 'em_analise'],
        aprovado:   ['aprovado'],
        prest:      ['prest_pendente', 'prest_em_analise', 'prest_pendencia'],
        concluido:  ['prest_aprovada'],
    };

    const ACAO_LABEL = {
        pedido_enviado:        'Pedido enviado',

        pedido_reenviado:      'Pedido corrigido e reenviado',
        rascunho_criado:       'Rascunho criado',
        rascunho_salvo:        'Rascunho salvo',

        enviado:               'Pedido enviado',
        formulario_preenchido: 'Formulário preenchido',
        pedido_aprovado:       'Pedido aprovado',
        pedido_devolvido:      'Pedido devolvido',
        pedido_rejeitado:      'Pedido rejeitado',
        doc_pedido_aprovado:   'Documento do pedido aprovado',
        doc_pedido_avaliacao_desfeita: 'Avaliação de documento desfeita',
        doc_pedido_rejeitado:  'Documento do pedido rejeitado',
        doc_aprovado:          'Documento de prestação aprovado',
        doc_rejeitado:         'Documento de prestação rejeitado',
    };

    const MOEDA_PAIS = {
        'alemanha': 'EUR', 'angola': 'USD', 'argentina': 'USD', 'australia': 'AUD',
        'austria': 'EUR', 'belgica': 'EUR', 'canada': 'CAD', 'chile': 'USD',
        'china': 'USD', 'coreia do sul': 'USD', 'cuba': 'USD', 'dinamarca': 'DKK',
        'espanha': 'EUR', 'estados unidos': 'USD', 'finlandia': 'EUR', 'franca': 'EUR',
        'grecia': 'EUR', 'holanda': 'EUR', 'paises baixos': 'EUR', 'hong kong': 'USD',
        'irlanda': 'EUR', 'israel': 'USD', 'italia': 'EUR', 'japao': 'JPY',
        'luxemburgo': 'EUR', 'mexico': 'USD', 'noruega': 'NOK', 'nova zelandia': 'USD',
        'portugal': 'EUR', 'reino unido': 'GBP', 'russia': 'USD', 'singapura': 'USD',
        'suecia': 'SEK', 'suica': 'CHF', 'timor-leste': 'USD', 'uruguai': 'USD',
        'venezuela': 'USD',
    };
    const VAL_ADICIONAL = { USD: 400, EUR: 400, GBP: 400, CAD: 452, AUD: 507, JPY: 45812, SEK: 3610, DKK: 3000, NOK: 3250, CHF: 500 };
    const GRUPOS_DIARIA = [{ g: 'A', v: 180 }, { g: 'B', v: 260 }, { g: 'C', v: 310 }, { g: 'D', v: 370 }];
    const COTACAO_USD_PADRAO = 5.20;

    const DOC_ICON = '<i class="fi fi-rr-document cp-doc-row-icon" aria-hidden="true"></i>';

    const estado = {
        pedidos: [],
        carregado: false,
        status: '',
        busca: '',
        sessao: null,
        papelResolvido: false,
        rede: null,
        projetos: [],
        orcamento: [],
    };

    const PEDIDO_COMPROMETE = new Set([
        'aprovado', 'prest_pendente', 'prest_em_analise', 'prest_pendencia', 'prest_aprovada',
    ]);

    function rotuloRubrica(r) {
        return (window.CGT_PEDIDO_RUBRICAS || {})[txt(r)] || txt(r).replace(/_/g, ' ');
    }

    function rotuloCampo(n) {
        return txt(n).replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase());
    }

    function dataBR(v) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(txt(v).trim());
        return m ? m[3] + '/' + m[2] + '/' + m[1] : txt(v);
    }

    function meuRascunho(p) {
        const s = estado.sessao;
        return !!p && p.status === 'rascunho' && !!s && !!s.uid && p.criadoPor === s.uid;
    }

    function meuEEditavel(p) {
        const s = estado.sessao;
        if (!p || !s || !s.uid || p.criadoPor !== s.uid) return false;
        return p.status === 'rascunho' || p.status === 'devolvido';
    }

    function rotuloReabrir(p) {
        return p && p.status === 'devolvido' ? 'Corrigir' : 'Continuar';
    }

    function minhaPrestacao(p) {
        const s = estado.sessao;
        if (!p || !s || !s.uid || p.criadoPor !== s.uid) return false;
        return ['aprovado', 'prest_pendente', 'prest_pendencia'].indexOf(p.status) >= 0;
    }

    function soVisiveis(itens) {
        return (itens || []).filter(p => p && (p.status !== 'rascunho' || meuRascunho(p)));
    }

    function diasDeViagem(p) {
        const ida = txt(p && p.data_ida), volta = txt(p && p.data_volta);
        if (!ida || !volta) return 0;
        const d = Math.round((Date.parse(volta) - Date.parse(ida)) / 86400000) + 1;
        return d > 0 ? d : 0;
    }

    function nomeDoProjeto() {
        const id = estado.sessao && estado.sessao.projeto_id;
        if (!id) return '';
        const p = (estado.projetos || []).find(x => x.id === id);
        return (p && p.nome) || '';
    }

    const arr = (v) => (Array.isArray(v) ? v : []);
    const txt = (v) => (v === null || v === undefined ? '' : String(v));
    const norm = (s) => txt(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

    function ms(v) {
        if (!v) return 0;
        if (typeof v.toDate === 'function') { const d = v.toDate(); return isNaN(d) ? 0 : d.getTime(); }
        if (typeof v === 'object' && typeof v.seconds === 'number') return v.seconds * 1000;
        const d = new Date(v);
        return isNaN(d) ? 0 : d.getTime();
    }

    function dataCurta(v) {
        const t = ms(v);
        if (t) return new Date(t).toLocaleDateString('pt-BR');
        return v ? fmtData(v) : '—';
    }

    function codigo(p) {
        const id = (p && p.id) || '';
        return /^RASC-/.test(id) ? '' : id;
    }

    function dataHora(v) {
        const t = ms(v);
        if (!t) return '—';
        return new Date(t).toLocaleString('pt-BR', {
            timeZone: 'America/Sao_Paulo',
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit',
        });
    }

    function getIniciais(nome) {
        const partes = txt(nome).split(' ').filter(Boolean);
        if (!partes.length) return '?';
        return partes.map(p => p[0]).slice(0, 2).join('').toUpperCase();
    }

    function getCv(p, ...nomes) {
        const cv = arr(p && p.campos_valores);
        for (const n of nomes) {
            const alvo = n.toLowerCase();
            const f = cv.find(c => c && txt(c.nome).toLowerCase().includes(alvo));
            if (f && f.valor) return f.valor;
        }
        return '';
    }

    function isCampoMonetario(nome) {
        return /valor|diaria|passag|seguro|mensal|adicional|auxilio|instalac|total|bolsa/.test(norm(nome));
    }

    function classificarCampo(nome, valor) {
        const n = norm(nome);
        if (/valor|passag|seguro|mensal|adicional|auxilio|instalac|total|bolsa/.test(n)) return 'valores';
        if (/pais|cidade|instituic|destino|saida|retorno|periodo|data|local|evento/.test(n)) return 'viagem';
        if (/diaria/.test(n)) return (typeof valor === 'number' && valor > 100) ? 'valores' : 'viagem';
        return 'identificacao';
    }

    function somarValores(p) {
        let total = 0;
        arr(p && p.campos_valores).forEach(c => {
            if (!c) return;
            if (typeof c.valor === 'number' && c.valor > 0 &&
                /valor|diaria|passag|seguro|mensal|adicional|auxilio|instalac|total/.test(norm(c.nome))) {
                total += c.valor;
            }
        });
        return total || Number(p && p.valor) || 0;
    }

    function explicavel(e) {
        return !!e && (e.code === 'permission-denied' || e.code === 'sem-rede');
    }

    function limpar(obj) {
        if (Array.isArray(obj)) return obj.map(limpar);
        if (obj && typeof obj === 'object' && !(obj instanceof Date)) {
            const out = {};
            for (const [k, v] of Object.entries(obj)) if (v !== undefined) out[k] = limpar(v);
            return out;
        }
        return obj;
    }

    async function gravar(id, patch) {
        if (!REDE) {
            const err = new Error('Sem rede na URL: abra por /{nome}/capes-pedidos para revisar pedidos.');
            err.code = 'sem-rede';
            throw err;
        }
        const token = localStorage.getItem('cgt_token');
        try {
            const res = await fetch(`/api/${encodeURIComponent(REDE)}/pedidos/${encodeURIComponent(id)}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                },
                body: JSON.stringify(Object.assign({}, limpar(patch), { atualizadoEm: new Date().toISOString() }))
            });
            if (!res.ok) {
                const errJson = await res.json().catch(() => ({}));
                const err = new Error(errJson.detail || 'Falha ao atualizar pedido.');
                if (res.status === 403 || res.status === 401) err.code = 'permission-denied';
                throw err;
            }
        } catch (e) {
            if (e && e.code === 'permission-denied') {
                const err = new Error('Escrita bloqueada: revisar pedidos exige login de admin. A tela de teste é somente leitura.');
                err.code = 'permission-denied';
                throw err;
            }
            throw e;
        }
    }

    function renderKpis() {
        const host = document.getElementById('cp-kpis');
        if (!host) return;

        if (!estado.papelResolvido || !PODE_ACOMPANHAR) {
            host.innerHTML = '';
            return;
        }

        const base = estado.pedidos;
        const traco = !estado.carregado || !base.length;
        const soma = (lst) => lst.reduce((acc, p) => acc + somarValores(p), 0);

        const aguardando = base.filter(p => PILL_STATUSES.aguardando.includes(p.status));
        const devolvidos = base.filter(p => p.status === 'devolvido');
        const aPrestar   = base.filter(p => PILL_STATUSES.prest.includes(p.status));

        const cartoes = [];

        cartoes.push({
            rot: 'Aguardando o Comitê',
            val: traco ? '—' : fmtMoeda(soma(aguardando)),
            sub: traco ? '—' : contagemComIdade(aguardando, 'aguardando'),
        });

        if (devolvidos.length) {
            cartoes.push({
                rot: 'Devolvidos, esperando correção',
                val: String(devolvidos.length),
                sub: fmtMoeda(soma(devolvidos)) + ' · ' + idadeDoMaisAntigo(devolvidos),
            });
        }

        if (aPrestar.length) {
            const venc = aVencer(aPrestar, 15);
            cartoes.push({
                rot: 'A prestar contas',
                val: String(aPrestar.length),
                sub: venc.vencidos
                    ? venc.vencidos + ' vencid' + (venc.vencidos !== 1 ? 'os' : 'o')
                      + badge('atrasado')
                    : (venc.proximos
                        ? venc.proximos + ' vence' + (venc.proximos !== 1 ? 'm' : '') + ' em 15 dias'
                        : fmtMoeda(soma(aPrestar))),
            });
        }

        host.innerHTML = cartoes.map(c => '<div class="tl-kpi cp-kpi">'
            + '<div class="label">' + esc(c.rot) + '</div>'
            + '<div class="val">' + esc(c.val) + '</div>'

            + '<div class="sub">' + c.sub + '</div>'
            + '</div>').join('');
    }

    function diasDesde(v) {
        const t = ms(v);
        if (!t) return null;
        return Math.floor((Date.now() - t) / 86400000);
    }

    function diasDoMaisAntigo(lista) {
        const tempos = lista.map(p => ms(p.criadoEm)).filter(t => t > 0);
        if (!tempos.length) return null;
        return Math.floor((Date.now() - Math.min.apply(null, tempos)) / 86400000);
    }

    function idadeDoMaisAntigo(lista) {
        const d = diasDoMaisAntigo(lista);
        if (d === null) return '';
        return 'o mais antigo há ' + d + ' dia' + (d !== 1 ? 's' : '');
    }

    function contagemComIdade(lista, tom) {
        const n = lista.length;
        const txt = n + ' pedido' + (n !== 1 ? 's' : '');
        const d = diasDoMaisAntigo(lista);
        if (d === null) return txt;
        return txt + ' · o mais antigo aberto há ' + d + ' dia' + (d !== 1 ? 's' : '')
            + (tom === 'aguardando' && d >= DIAS_DEMORA ? badge('demora') : '');
    }

    function badge(texto) {
        return ' <span class="tb-badge tb-alerta">' + esc(texto) + '</span>';
    }

    function aVencer(lista, dias) {
        const hoje = new Date().toISOString().slice(0, 10);
        const limite = new Date(Date.now() + dias * 86400000).toISOString().slice(0, 10);
        let vencidos = 0, proximos = 0;
        lista.forEach(p => {
            const pz = p.prazo_prestacao;

            if (typeof pz !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(pz)) return;
            if (pz < hoje) vencidos++;
            else if (pz <= limite) proximos++;
        });
        return { vencidos, proximos };
    }

    function rotuloStatus(st) {
        const sc = SC[st];
        return sc ? sc.t : '';
    }

    function montarFiltroStatus() {
        const sel = document.getElementById('filtro-status');
        if (!sel || sel.dataset.pronto) return;
        sel.dataset.pronto = '1';
        const vistos = new Set();
        const opcoes = [];
        Object.keys(SC).forEach(st => {
            const rot = SC[st].t;
            if (vistos.has(rot)) return;
            vistos.add(rot);
            opcoes.push('<option value="' + esc(st) + '">' + esc(rot) + '</option>');
        });
        sel.insertAdjacentHTML('beforeend', opcoes.join(''));
    }

    function aplicaFiltros(p) {

        if (estado.status && rotuloStatus(p.status) !== rotuloStatus(estado.status)) return false;

        if (estado.busca) {
            const alvo = [codigo(p), p.ies, p.beneficiario, p.rubrica, p.clientName,
                          p.descricao, p.tema]
                .map(txt).join(' ').toLowerCase();
            const porCodigo = comoCodigo(estado.busca);
            if (!alvo.includes(estado.busca)
                && !(porCodigo && alvo.includes(porCodigo))) return false;
        }
        return true;
    }

    function comoCodigo(q) {
        const m = /^p?0*(\d{1,8})$/i.exec(String(q || '').trim());
        return m ? 'p' + m[1].padStart(8, '0') : '';
    }

    function ordenar(lista) {
        const filaDeDecisao = PODE_ACOMPANHAR
            && PILL_STATUSES.aguardando.indexOf(estado.status) >= 0;

        if (filaDeDecisao) {
            return lista.slice().sort((a, b) => {
                const ta = ms(a.criadoEm), tb = ms(b.criadoEm);
                if (!ta) return 1;
                if (!tb) return -1;
                return ta - tb;
            });
        }
        return lista.slice().sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
    }

    function renderLista() {
        const host = document.getElementById('cp-lista');
        const sumBar = document.getElementById('cp-sum-bar');
        if (!host) return;

        if (!estado.carregado) {
            carregando(host, 'Carregando pedidos…');
            if (sumBar) sumBar.textContent = '';
            return;
        }

        if (!estado.pedidos.length) {
            vazio(host, KEY, 'um pedido de gasto, com a rubrica e o valor solicitado');
            if (sumBar) sumBar.textContent = '';
            return;
        }

        const lista = ordenar(estado.pedidos.filter(aplicaFiltros));
        if (!lista.length) {
            host.innerHTML = '<div class="cp-empty"><i class="fi fi-rr-inbox" aria-hidden="true"></i><p>Nenhum pedido encontrado.</p></div>';
            if (sumBar) sumBar.textContent = '0 pedidos encontrados';
            return;
        }

        if (sumBar) sumBar.textContent = textoDaContagem(lista);

        host.innerHTML = lista.map(p => {
            const sc = SC[p.status] || SC.enviado;
            const iesLabel = getCv(p, 'ppg', 'ies') || p.ies || '—';
            const iesNome  = getCv(p, 'universidade', 'ies') || p.ies || '';
            const ppgNome  = getCv(p, 'programa', 'ppg') || '';

            const emFila = PODE_ACOMPANHAR
                && PILL_STATUSES.aguardando.indexOf(p.status) >= 0;
            const dias = emFila ? diasDesde(p.criadoEm) : null;
            const meta = [dataCurta(p.criadoEm), p.clientName, iesNome, ppgNome]
                .filter(Boolean).map(m => esc(m)).join(' · ')
                + (dias === null ? '' : ' · <span class="cp-idade' + (dias >= DIAS_DEMORA ? ' cp-idade-demora' : '')
                    + '">há ' + dias + ' dia' + (dias !== 1 ? 's' : '') + '</span>');
            return `
                <div class="cp-pedido" data-id="${esc(p.id)}" role="button" tabindex="0">
                    <div class="cp-pedido-dot cp-pedido-dot--${esc(DOT[p.status] || 'gray')}"></div>
                    <div class="cp-pedido-info">
                        <div class="cp-pedido-titulo">${codigo(p)
                            ? `<span class="cp-codigo">${esc(codigo(p))}</span> `
                            : ''}${esc(iesLabel)} · ${esc(p.rubrica || '')}</div>
                        <div class="cp-pedido-meta">${meta}</div>
                    </div>
                    <div class="cp-pedido-right">
                        <span class="cp-pedido-valor">${esc(fmtMoeda(somarValores(p)))}</span>
                        <span class="tb-badge ${sc.tb}">${esc(sc.t)}</span>
                        ${meuEEditavel(p) ? `<button type="button" class="cp-continuar"
                            data-continuar="${esc(p.id)}">${esc(rotuloReabrir(p))}</button>` : ''}
                        ${minhaPrestacao(p) ? `<button type="button" class="cp-continuar"
                            data-prestar="${esc(p.id)}">Prestar contas</button>` : ''}
                    </div>
                </div>`;
        }).join('');
    }

    function textoDaContagem(lista) {
        const n = lista.length;
        const s = n !== 1 ? 's' : '';
        if (!listaEhMeuEscopo() || estado.busca || estado.status) {
            return n + ' pedido' + s + ' encontrado' + s;
        }
        const soma = (status) => estado.pedidos
            .filter(p => status.includes(p.status))
            .reduce((acc, p) => acc + somarValores(p), 0);
        const liberado = PILL_STATUSES.aprovado
            .concat(PILL_STATUSES.prest, PILL_STATUSES.concluido);
        return n + ' pedido' + s
            + ' · ' + fmtMoeda(soma(PILL_STATUSES.aguardando)) + ' em aberto'
            + ' · ' + fmtMoeda(soma(liberado)) + ' aprovado';
    }

    const MIN_PARA_FILTRAR = 8;

    function ajustarFiltro() {
        const row = document.querySelector('.tl-header-row');
        if (!row) return;
        row.hidden = !(estado.carregado && estado.pedidos.length > MIN_PARA_FILTRAR);
    }

    function render() {
        renderKpis();
        ajustarFiltro();
        renderLista();
    }

    function renderDocRow({ idx, nome, url, status, justificativaRejeicao, showActions,
                           actionClass, avaliadoPor }) {
        const key = status || 'pendente';

        const porQuem = avaliadoPor ? ' por ' + esc(avaliadoPor) : '';
        const badge = key === 'aprovado'  ? '<span class="tb-badge tb-ok">Aprovado' + porQuem + '</span>'
                    : key === 'rejeitado' ? '<span class="tb-badge tb-danger">Rejeitado' + porQuem + '</span>'
                    : '<span class="tb-badge tb-alerta">Pendente</span>';

        const rawUrl = String(url || '').trim();
        const resolvedUrl = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawUrl)
            ? '/api/files/' + rawUrl
            : rawUrl;
        const linkOk = /^(https?:\/\/|\/api\/files\/|\/uploads\/)/i.test(resolvedUrl);
        const link = linkOk
            ? `<a class="cp-doc-row-link" href="${esc(resolvedUrl)}" target="_blank" rel="noopener">Visualizar</a>`
            : '<span class="cp-doc-row-link cp-doc-row-link--disabled">Não enviado</span>';
        const motivo = (key === 'rejeitado' && justificativaRejeicao)
            ? `<div class="cp-doc-row-motivo"><strong>Motivo:</strong> ${esc(justificativaRejeicao)}</div>` : '';

        const acoes = !showActions ? ''
            : (key === 'pendente' ? `
            <button class="cp-doc-btn cp-doc-btn--aprovar ${actionClass || ''}" data-idx="${idx}" title="Aprovar"><i class="fi fi-rr-check" aria-hidden="true"></i></button>
            <button class="cp-doc-btn cp-doc-btn--rejeitar ${actionClass || ''}" data-idx="${idx}" title="Rejeitar"><i class="fi fi-rr-cross" aria-hidden="true"></i></button>
        ` : `
            <button class="cp-doc-btn cp-doc-btn--desfazer ${actionClass || ''}" data-idx="${idx}"
                data-desfazer="1" title="Desfazer esta avaliação e voltar a pendente">
                <i class="fi fi-rr-undo" aria-hidden="true"></i></button>
        `);
        return `
            <div class="cp-doc-row cp-doc-row--${esc(key)}" data-idx="${idx}">
                <div class="cp-doc-row-left">
                    ${DOC_ICON}
                    <div class="cp-doc-row-body">
                        <span class="cp-doc-row-nome">${esc(nome)}</span>
                        ${motivo}
                    </div>
                </div>
                <div class="cp-doc-row-right">
                    ${link}
                    ${badge}
                    ${acoes}
                </div>
            </div>`;
    }

    function renderDocList({ titulo, itens, variante, open, rejectAreaId, aprovarTodosBtnId }) {
        const total = itens.length;
        const pendentes = itens.filter(it => (it.status || 'pendente') === 'pendente').length;
        const contador = `${total} arquivo${total !== 1 ? 's' : ''}` +
            (pendentes > 0 ? ` · ${pendentes} pendente${pendentes !== 1 ? 's' : ''}` : '');
        const btnTodos = aprovarTodosBtnId && pendentes > 0
            ? `<button class="cp-doc-list-aprovar-todos" id="${aprovarTodosBtnId}">Aprovar todos</button>` : '';
        const areaRejeicao = rejectAreaId ? `
            <div class="cp-doc-list-reject-area" id="${rejectAreaId}" hidden>
                <textarea id="${rejectAreaId}-motivo" aria-label="Justificativa da rejeição do documento" placeholder="Justificativa da rejeição do documento..."></textarea>
                <button class="cp-doc-list-reject-btn" id="${rejectAreaId}-confirmar">Confirmar rejeição</button>
            </div>` : '';
        return `
            <details class="cp-doc-list cp-doc-list--${variante}"${open ? ' open' : ''}>
                <summary class="cp-doc-list-summary">
                    <i class="fi fi-rr-angle-small-down cp-doc-list-chevron" aria-hidden="true"></i>
                    <span class="cp-doc-list-titulo">${esc(titulo)}</span>
                    <span class="cp-doc-list-counter">${contador}</span>
                    ${btnTodos}
                </summary>
                <div class="cp-doc-list-body">${itens.map(renderDocRow).join('')}</div>
                ${areaRejeicao}
            </details>`;
    }

    function pendenciaDeDocumentos(p) {
        const anexos = arr(p && p.attachments);
        if (!anexos.length) return null;
        let pendentes = 0, recusados = 0;
        anexos.forEach(a => {

            const st = norm((a && a.status) || 'pendente');
            if (st === 'aprovado') return;
            if (st === 'rejeitado' || st === 'recusado' || st === 'devolvido') recusados++;
            else pendentes++;
        });
        if (!pendentes && !recusados) return null;
        const plural = (n, s1, s2) => n + ' ' + (n === 1 ? s1 : s2);
        const partes = [];
        if (pendentes) partes.push(plural(pendentes, 'documento por conferir', 'documentos por conferir'));
        if (recusados) partes.push(plural(recusados, 'documento recusado', 'documentos recusados'));
        const resumo = partes.join(' e ');
        return {
            pendentes, recusados, resumo,
            motivo: 'Este pedido tem ' + resumo + '. Ele não pode ser aprovado enquanto '
                + 'houver pendência na documentação'
                + (recusados ? ' — e o documento recusado só sai com arquivo novo, '
                             + 'que só entra devolvendo o pedido.' : '.'),
        };
    }

    function travaDeAprovacao(p) {
        if (!p || p.status !== 'enviado' || !PODE_APROVAR) return null;
        return pendenciaDeDocumentos(p);
    }

    function timelineDotClass(acao) {
        const a = txt(acao);
        if (!a) return '';
        if (/pedido_enviado|pedido_reenviado|formulario_preenchido/.test(a)) return 'cp-tl-dot--blue';
        if (/pedido_aprovado|doc_aprovado|doc_pedido_aprovado/.test(a)) return 'cp-tl-dot--green';
        if (/pedido_rejeitado|doc_rejeitado|doc_pedido_rejeitado/.test(a)) return 'cp-tl-dot--red';
        return '';
    }

    function saldoDaRubrica(p) {
        const ex = txt(p.ano);
        const rub = norm(p.rubrica);
        if (!rub) return null;

        const nivel = txt(p.nivel);
        const mesmoNivel = (x) => !nivel || !txt(x && x.nivel) || txt(x.nivel) === nivel;

        const linhas = arr(estado.orcamento).filter(l => l
            && norm(l.rubrica || l.natureza_despesa) === rub
            && (!ex || String(l.exercicio || '') === ex)
            && mesmoNivel(l));
        if (!linhas.length) return null;

        const aprovado = linhas.reduce((s, l) => s + (Number(l.aprovado) || 0), 0);

        const comprometido = arr(estado.pedidos)
            .filter(q => q && q.id !== p.id && PEDIDO_COMPROMETE.has(q.status)
                && norm(q.rubrica) === rub && txt(q.ano) === ex && mesmoNivel(q))
            .reduce((s, q) => s + (Number(q.valor) || 0), 0);
        const este = Number(p.valor) || 0;
        return { aprovado, comprometido, este, sobra: aprovado - comprometido - este };
    }

    function saldoHTML(p) {
        const s = saldoDaRubrica(p);
        const rot = rotuloRubrica(p.rubrica);
        let html = '<div class="cp-dl-separator"></div><div class="cp-dl-section">'
            + '<div class="cp-dl-section-label">Cabe no orçamento?</div>';
        if (!s) {
            html += '<p class="cp-saldo-sem">Não há linha de orçamento cadastrada para '
                + '<strong>' + esc(rot) + '</strong> no exercício <strong>' + esc(txt(p.ano))
                + '</strong>. Sem ela o sistema não tem contra o que medir este pedido — '
                + 'não quer dizer que não haja verba.</p>';
            return html + '</div>';
        }
        const linha = (r, v, cls) => '<div class="cp-dl-row"><div class="cp-dl-label">' + esc(r)
            + '</div><div class="cp-dl-value cp-dl-value--money' + (cls ? ' ' + cls : '')
            + '">' + esc(fmtMoeda(v)) + '</div></div>';
        html += linha('Aprovado na rubrica · ' + txt(p.ano), s.aprovado)
             +  linha('Já comprometido', -s.comprometido)
             +  linha('Este pedido', -s.este)
             +  linha('Sobra depois deste', s.sobra, s.sobra < 0 ? 'cp-saldo-estouro' : 'cp-saldo-ok');
        if (s.sobra < 0) {
            html += '<div class="cp-regra-alerta"><i class="fi fi-rr-triangle-warning" aria-hidden="true"></i>'
                + '<span>Aprovar este pedido estoura a rubrica em <strong>'
                + esc(fmtMoeda(-s.sobra)) + '</strong>. O teto é anual e o remanejamento '
                + 'entre exercícios é vedado.</span></div>';
        }
        return html + '</div>';
    }

    function historicoHTML(p) {
        const email = txt(p.beneficiario_email).toLowerCase();
        const nome = norm(p.beneficiario);
        if (!email && !nome) return '';

        const mesma = arr(estado.pedidos).filter(q => q && q.id !== p.id
            && PEDIDO_COMPROMETE.has(q.status)
            && (email ? txt(q.beneficiario_email).toLowerCase() === email
                      : norm(q.beneficiario) === nome));
        const noAno = mesma.filter(q => txt(q.ano) === txt(p.ano));
        const diasTotais = mesma.reduce((s, q) => s + diasDeViagem(q), 0);
        const diasEste = diasDeViagem(p);

        const plural = (n, s1, s2) => n + ' ' + (n === 1 ? s1 : s2);
        let html = '<div class="cp-dl-separator"></div><div class="cp-dl-section">'
            + '<div class="cp-dl-section-label">Histórico de '
            + esc(txt(p.beneficiario) || txt(p.beneficiario_email)) + '</div>';

        html += '<div class="cp-dl-row"><div class="cp-dl-label">Aprovados em '
            + esc(txt(p.ano)) + '</div><div class="cp-dl-value">'
            + esc(plural(noAno.length, 'pedido', 'pedidos')) + '</div></div>';
        html += '<div class="cp-dl-row"><div class="cp-dl-label">Dias fora, somados</div>'
            + '<div class="cp-dl-value">' + esc(plural(diasTotais, 'dia', 'dias'))
            + (diasEste ? ' · <span class="cp-hist-este">+' + diasEste
                          + ' neste pedido = ' + (diasTotais + diasEste) + '</span>' : '')
            + '</div></div>';

        html += '<p class="cp-hist-ressalva"><i class="fi fi-rr-info" aria-hidden="true"></i>'
            + '<span>Esta soma conta <strong>apenas o que passou por este sistema</strong>. '
            + 'Missão aprovada fora dele, ou antes de a Rede começar a usá-lo, não aparece '
            + 'aqui — confirme com a instituição antes de usar este número para aplicar '
            + 'limite do edital.</span></p>';
        return html + '</div>';
    }

    function regraHTML(p) {
        const rubrica = txt(p.rubrica);

        const it = window.CGT_PEDIDO_CATALOGO.achar(rubrica, p);
        const vedados = (window.CGT_PEDIDO_VEDADOS || {})[rubrica] || [];
        if (!it && !vedados.length) return '';

        let html = '<div class="cp-dl-separator"></div><div class="cp-dl-section">'
            + '<div class="cp-dl-section-label">A norma deste item</div>';

        if (it) {
            const p_ = (rot, v) => v
                ? '<div class="cp-regra-p"><strong>' + rot + '</strong> ' + esc(v) + '</div>' : '';
            html += p_('Quem pode receber:', it.quem)
                 +  p_('O que paga:', it.paga)
                 +  p_('Valor:', it.valor)
                 +  p_('Prazo:', it.prazo);
            if (it.alerta) {
                html += '<div class="cp-regra-alerta"><i class="fi fi-rr-triangle-warning" aria-hidden="true"></i>'
                     + '<span>' + esc(it.alerta) + '</span></div>';
            }

            const exigidos = arr(it.docs);
            if (exigidos.length) {
                const anexados = arr(p.attachments).map(a => norm((a && (a.label || a.name)) || ''));
                html += '<div class="cp-regra-docs"><strong>Documentos que o edital exige:</strong><ul>'
                    + exigidos.map(d => {
                        const veio = anexados.some(a => a.includes(norm(d).slice(0, 24)));
                        return '<li class="' + (veio ? 'cp-regra-doc-ok' : 'cp-regra-doc-falta') + '">'
                            + '<i class="fi fi-rr-' + (veio ? 'check' : 'cross-small') + '" aria-hidden="true"></i>'
                            + '<span>' + esc(d) + '</span></li>';
                    }).join('')
                    + '</ul><span class="cp-regra-nota">A conferência é pelo rótulo do anexo — '
                    + 'confirme abrindo cada documento.</span></div>';
            }
        }

        if (vedados.length) {
            html += '<details class="cp-vedados"><summary>'
                + '<i class="fi fi-rr-ban" aria-hidden="true"></i> O que esta rubrica <strong>não paga</strong>'
                + '<span class="cp-vedados-n">' + vedados.length + '</span></summary><ul>'
                + vedados.map(v => '<li><strong>' + esc(v.item) + '</strong>'
                    + (v.porque ? '<span>' + esc(v.porque) + '</span>' : '') + '</li>').join('')
                + '</ul></details>';
        }

        return html + '</div>';
    }

    function parcelasDaConta(p) {
        const m = p && p.memoria_calculo;
        if (!m || typeof m !== 'object') return [];
        return arr(m.linhas).filter(l => l && (l.rotulo || l.valor));
    }

    function memoriaHTML(p, nu) {
        const m = p && p.memoria_calculo;
        if (!m || typeof m !== 'object') return '';
        const linhas = parcelasDaConta(p);
        if (!linhas.length) return '';

        const dinheiro = (v) => fmtMoeda(Number(v) || 0);
        let html = (nu ? '' : '<div class="cp-dl-separator"></div><div class="cp-dl-section">'
            + '<div class="cp-dl-section-label">Memória de cálculo</div>')
            + '<table class="cp-mem"><tbody>'
            + linhas.map(l => '<tr><th>' + esc(txt(l.rotulo)) + '</th>'
                + '<td>' + esc(txt(l.detalhe)) + '</td>'
                + '<td class="cp-mem-num">' + esc(dinheiro(l.valor)) + '</td></tr>').join('');

        const pessoas = Number(p.participantes) || 1;
        if (pessoas > 1 && m.por_pessoa) {
            html += '<tr class="cp-mem-sub"><th>Por pessoa</th><td></td>'
                + '<td class="cp-mem-num">' + esc(dinheiro(m.por_pessoa)) + '</td></tr>'
                + '<tr class="cp-mem-tot"><th>' + pessoas + ' pessoas</th><td></td>'
                + '<td class="cp-mem-num">' + esc(dinheiro(m.total)) + '</td></tr>';
        } else if (m.total) {
            html += '<tr class="cp-mem-tot"><th>Total da conta</th><td></td>'
                + '<td class="cp-mem-num">' + esc(dinheiro(m.total)) + '</td></tr>';
        }
        html += '</tbody></table>';

        const cambio = Number(m.cambio) || Number(p.cambio) || 0;
        if (cambio) {
            const taxa = cambio.toLocaleString('pt-BR',
                { minimumFractionDigits: 4, maximumFractionDigits: 4 });
            const fonte = txt(m.cambio_fonte || p.cambio_fonte);
            const dia = txt(m.cambio_data || p.cambio_data);
            html += '<p class="cp-mem-nota">Convertido a <strong>R$ ' + esc(taxa) + '</strong> por dólar — '
                + (fonte === 'ptax'
                    ? 'cotação de fechamento do Banco Central'
                      + (dia ? ' em ' + esc(dia.split('-').reverse().join('/')) : '') + '.'
                    : fonte === 'edital'
                      ? '<strong>premissa do edital</strong>, não a taxa do dia: a consulta ao '
                        + 'Banco Central não respondeu quando o pedido foi montado.'
                      : 'origem não registrada — pedido montado antes de o sistema gravar a procedência.')
                + '</p>';
        }
        return html + (nu ? '' : '</div>');
    }

    function colunaEsquerda(p, valorTotal) {
        let html = '';
        const cv = arr(p.campos_valores).filter(c =>
            c && c.valor !== undefined && c.valor !== null && c.valor !== '' && c.valor !== 0 && c.nome !== 'Rubrica'

            && typeof c.valor !== 'object');

        const fmtVal = (c) => {
            const v = c.valor;
            if (typeof v === 'number') {

                if (isCampoMonetario(c.nome) && classificarCampo(c.nome, v) === 'valores') {
                    return 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2 });
                }
                return v.toLocaleString('pt-BR', { minimumFractionDigits: v % 1 !== 0 ? 2 : 0 });
            }

            return dataBR(v);
        };
        const linha = (label, valor, money) =>
            `<div class="cp-dl-row"><div class="cp-dl-label">${esc(label)}</div>` +
            `<div class="cp-dl-value${money ? ' cp-dl-value--money' : ''}">${esc(valor)}</div></div>`;

        if (cv.length) {
            const grupos = { identificacao: [], viagem: [], valores: [] };
            cv.forEach(c => grupos[classificarCampo(c.nome, c.valor)].push(c));

            if (grupos.identificacao.length) {
                html += '<div class="cp-dl-section"><div class="cp-dl-section-label">Identificação</div>';
                const campos = grupos.identificacao;
                const acha = (kw) => campos.find(c => norm(c.nome).includes(kw));
                const beneficiario = acha('benefici');
                const cargo        = acha('cargo') || acha('vinculo');
                const objetivo     = acha('objetivo');
                const ano          = acha('ano');
                const universidade = acha('universidade') || acha('ies');
                const programa     = acha('programa') || acha('ppg');
                const feitos = new Set();
                campos.forEach(c => {
                    if (feitos.has(c.nome)) return;
                    if (c === universidade && programa && !feitos.has(programa.nome)) {
                        html += linha('Programa de Pós-Graduação', fmtVal(c) + ' · ' + fmtVal(programa), false);
                        feitos.add(c.nome); feitos.add(programa.nome); return;
                    }
                    if (c === programa && universidade && feitos.has(universidade.nome)) return;
                    if (c === beneficiario && cargo && !feitos.has(cargo.nome)) {
                        html += linha('Beneficiário', fmtVal(c) + ' · ' + fmtVal(cargo), false);
                        feitos.add(c.nome); feitos.add(cargo.nome); return;
                    }
                    if (c === cargo && beneficiario && feitos.has(beneficiario.nome)) return;
                    if (c === objetivo && ano && !feitos.has(ano.nome)) {
                        html += linha('Objetivo', fmtVal(c) + ' · Ano ' + fmtVal(ano), false);
                        feitos.add(c.nome); feitos.add(ano.nome); return;
                    }
                    if (c === ano && objetivo && feitos.has(objetivo.nome)) return;
                    html += linha(rotuloCampo(c.nome), fmtVal(c), false);
                    feitos.add(c.nome);
                });
                html += '</div>';
            }

            if (grupos.viagem.length) {
                html += '<div class="cp-dl-separator"></div>';
                html += '<div class="cp-dl-section"><div class="cp-dl-section-label">Viagem / Evento</div>';
                const campos = grupos.viagem;
                const acha = (kw) => campos.find(c => norm(c.nome).includes(kw));
                const pais = acha('pais'), cidade = acha('cidade');

                const saida = acha('data_ida') || acha('saida');
                const retorno = acha('data_volta') || acha('retorno');
                const diarias = acha('diaria');
                const feitos = new Set();
                if (pais && cidade) {
                    html += linha('Destino', fmtVal(cidade) + ', ' + fmtVal(pais), false);
                    feitos.add(pais.nome); feitos.add(cidade.nome);
                }
                if (saida && retorno) {
                    let v = fmtVal(saida) + ' — ' + fmtVal(retorno);

                    const d = diasDeViagem({ data_ida: saida.valor, data_volta: retorno.valor });
                    if (d) v += ' · ' + d + (d === 1 ? ' dia' : ' dias');
                    if (diarias) { v += ' (' + fmtVal(diarias) + ' diárias)'; feitos.add(diarias.nome); }
                    html += linha('Período', v, false);
                    feitos.add(saida.nome); feitos.add(retorno.nome);
                }
                campos.forEach(c => {
                    if (feitos.has(c.nome)) return;
                    html += linha(rotuloCampo(c.nome), fmtVal(c), false);
                    feitos.add(c.nome);
                });
                html += '</div>';
            }

            if (grupos.valores.length) {
                html += '<div class="cp-dl-separator"></div>';
                html += '<div class="cp-dl-section"><div class="cp-dl-section-label">Valores</div>';

                const valorDe = (kw) => { const c = cv.find(x => norm(x.nome).includes(kw)); return c ? c.valor : null; };
                const pais      = valorDe('pais');
                const cidade    = valorDe('cidade');
                const nDiarias  = Number(valorDe('diaria')) || 0;
                const paisNorm  = pais ? norm(pais) : '';
                const cotacoes  = (p.cotacoes && typeof p.cotacoes === 'object') ? p.cotacoes : {};
                const cotUSD    = Number(cotacoes.USD) || COTACAO_USD_PADRAO;
                const moedaPais = paisNorm ? (MOEDA_PAIS[paisNorm] || 'USD') : null;

                let grupoPais = null;
                if (paisNorm && paisNorm !== 'brasil' && nDiarias > 0) {
                    const campoDiaria = cv.find(x => /valor.*diaria|diaria.*valor/.test(norm(x.nome)));
                    if (campoDiaria && typeof campoDiaria.valor === 'number' && campoDiaria.valor > 0) {
                        for (const gr of GRUPOS_DIARIA) {
                            const esperado = nDiarias * gr.v * cotUSD;
                            if (Math.abs(esperado - campoDiaria.valor) / campoDiaria.valor < 0.05) {
                                grupoPais = { g: gr.g, v: gr.v, cot: cotUSD }; break;
                            }
                        }
                        if (!grupoPais) {
                            for (const gr of GRUPOS_DIARIA) {
                                const cot = campoDiaria.valor / (nDiarias * gr.v);
                                if (cot >= 3 && cot <= 10) { grupoPais = { g: gr.g, v: gr.v, cot }; break; }
                            }
                        }
                    }
                }

                grupos.valores.forEach(c => {
                    const n = norm(c.nome);
                    let info = '';
                    if (/valor.*diaria|diaria.*valor/.test(n) && typeof c.valor === 'number' && c.valor > 0) {
                        if (grupoPais && nDiarias) {
                            const totalUSD = nDiarias * grupoPais.v;
                            info = `Grupo ${esc(grupoPais.g)} · USD ${grupoPais.v}/dia × ${nDiarias} = USD ` +
                                   `${totalUSD.toLocaleString('pt-BR')} × R$ ${grupoPais.cot.toFixed(2)}`;
                        } else if (paisNorm === 'brasil' && nDiarias) {
                            info = `Nacional · R$ 320/dia × ${nDiarias} diárias`;
                        } else if (nDiarias && paisNorm) {
                            info = `${nDiarias} diárias · ${esc(pais)}`;
                        }
                    } else if (/adicional.*local|auxilio.*local|instalac/.test(n) &&
                               typeof c.valor === 'number' && c.valor > 0 && moedaPais) {
                        const valOrig = VAL_ADICIONAL[moedaPais] || 400;
                        const cotMoeda = c.valor / valOrig;
                        info = (cidade ? `${esc(cidade)} · ` : '') +
                               `${moedaPais} ${valOrig.toLocaleString('pt-BR')}/mês × R$ ${cotMoeda.toFixed(2)}`;
                    } else if (/seguro/.test(n) && typeof c.valor === 'number' && c.valor > 0 && nDiarias) {
                        info = `Estimativa para ${nDiarias} dia${nDiarias !== 1 ? 's' : ''} no exterior`;
                    }

                    if (info) {
                        html += `<div class="cp-dl-row"><div class="cp-dl-label">${esc(rotuloCampo(c.nome))}</div>` +
                                `<div class="cp-dl-value cp-dl-value--money">${esc(fmtVal(c))}` +
                                `<div style="font-size:var(--fs-xs);color:var(--color-text-mid);font-weight:400;margin-top:2px;">${info}</div>` +
                                `</div></div>`;
                    } else {
                        html += linha(rotuloCampo(c.nome), fmtVal(c), true);
                    }
                });

                if (valorTotal > 0) {

                    const parcelas = parcelasDaConta(p);
                    if (parcelas.length > 1) {
                        html += `<details class="cp-total-det" id="cp-total-det">
                            <summary class="cp-dl-total">
                                <span class="cp-dl-total-label">
                                    <span class="cp-total-mais" aria-hidden="true"></span>Total
                                </span>
                                <span class="cp-dl-total-val">${esc(fmtMoeda(valorTotal))}</span>
                            </summary>
                            <div class="cp-total-corpo">${memoriaHTML(p, true)}</div>
                        </details>`;
                    } else {
                        html += `<div class="cp-dl-total">
                            <span class="cp-dl-total-label">Total</span>
                            <span class="cp-dl-total-val">${esc(fmtMoeda(valorTotal))}</span>
                        </div>`;
                    }
                }
                html += '</div>';
            }
        }

        if (parcelasDaConta(p).length <= 1 || !cv.length) html += memoriaHTML(p);
        html += regraHTML(p);

        if (PODE_ACOMPANHAR) {
            html += saldoHTML(p);
            html += historicoHTML(p);
        }

        html += '<div class="cp-dl-separator"></div>';
        html += `<div class="cp-solicitante">
                <div class="cp-solicitante-avatar">${esc(getIniciais(p.clientName))}</div>
                <div>
                    <div class="cp-solicitante-nome">${esc(p.clientName || '—')}</div>
                    <div class="cp-solicitante-email">${esc(p.clientContact || '—')}</div>
                </div>
            </div>`;

        if (p.observacoes) {
            html += '<div class="cp-dl-separator"></div>';
            html += `<div class="cp-dl-section">
                <div class="cp-dl-section-label">Observações</div>
                <div style="font-size:var(--fs-body);color:var(--color-text);white-space:pre-wrap;padding:4px 0;">${esc(p.observacoes)}</div>
            </div>`;
        }

        return html;
    }

    function colunaDireita(p) {
        let html = '';

        const trava = travaDeAprovacao(p);
        if (trava) {
            html += '<div class="cp-regra-alerta" id="cp-trava-aprovar">'
                + '<i class="fi fi-rr-triangle-warning" aria-hidden="true"></i>'
                + '<span><strong>Documentação em aberto:</strong> ' + esc(trava.resumo)
                + '. O pedido não pode ser aprovado enquanto houver pendência — decida '
                + 'cada documento abaixo, ou devolva o pedido para o autor corrigir.</span></div>';
        }

        const anexos = arr(p.attachments);
        const prestDocs = arr(p.prestacao && p.prestacao.documentos);
        const temPrest = prestDocs.length > 0 &&
            ['prest_em_analise', 'prest_pendencia', 'prest_pendente', 'prest_aprovada'].includes(p.status);

        if (anexos.length) {

            const revisar = (p.status === 'enviado' || p.status === 'em_analise') && PODE_APROVAR;
            const itens = anexos.map((a, i) => {
                const isStr = typeof a === 'string';
                const idArq = isStr ? a : (a && (a.id || a.arquivo_id || a.arquivo));
                const urlArq = (a && a.url) || (idArq ? '/api/files/' + idArq : '');
                return {
                    idx: i,
                    nome: isStr ? ('Anexo ' + (i + 1)) : ((a && (a.label || a.name)) || ('Anexo ' + (i + 1))),
                    url: urlArq,
                    status: (a && a.status) || 'pendente',
                    justificativaRejeicao: a && a.justificativaRejeicao,
                    showActions: revisar,
                    actionClass: 'cp-att-action',
                };
            });
            const variante = p.status === 'devolvido' ? 'rejeitado'
                : (p.status === 'aprovado' || (typeof p.status === 'string' && p.status.startsWith('prest_'))) ? 'aprovado'
                : 'pendente';
            html += renderDocList({
                titulo: 'Documentos do pedido',
                itens,
                variante,
                open: p.status === 'enviado' || p.status === 'devolvido',
                rejectAreaId: revisar ? 'att-reject' : null,
                aprovarTodosBtnId: revisar ? 'aprovar-todos-att' : null,
            });
        }

        if (temPrest) {
            const revisar = p.status === 'prest_em_analise' && PODE_APROVAR;
            const itens = prestDocs.map((d, i) => {
                const isStr = typeof d === 'string';
                const idArq = isStr ? d : (d && (d.id || d.arquivo_id || d.arquivo));
                const urlArq = (d && d.url) || (idArq ? '/api/files/' + idArq : '');
                return {
                    idx: i,
                    nome: isStr ? ('Documento ' + (i + 1)) : ((d && d.nome) || ('Documento ' + (i + 1))),
                    url: urlArq,
                    status: d && d.status,
                    justificativaRejeicao: d && d.justificativaRejeicao,
                    showActions: revisar && !!urlArq,
                    avaliadoPor: d && d.avaliado_nome,
                    actionClass: 'cp-prest-action',
                };
            });
            html += renderDocList({
                titulo: 'Documentos da prestação de contas',
                itens,
                variante: p.status === 'prest_aprovada' ? 'aprovado' : 'prestacao',
                open: p.status !== 'prest_aprovada',
                rejectAreaId: revisar ? 'prest-reject' : null,
            });
        }

        if (!anexos.length && !temPrest) {
            html += '<div class="cp-doc-list-empty">Nenhum documento anexado a este pedido.</div>';
        }

        if (p.status === 'enviado' && PODE_APROVAR) {
            html += '<textarea class="cp-motivo-input" id="motivo-rejeicao" aria-label="Motivo da devolução do pedido" placeholder="Descreva o motivo da devolução..." style="margin-top:12px;"></textarea>';
            html += '<button id="confirmar-rejeicao-pedido" class="cp-doc-list-reject-btn" style="display:none;margin-top:6px;">Confirmar devolução</button>';
        }

        const motivo = p.motivoDevolucao || p.motivoRejeicao;
        if ((p.status === 'devolvido' || p.status === 'rejeitado') && motivo) {
            html += `<h4>${p.status === 'devolvido' ? 'Motivo da devolução' : 'Motivo da rejeição'}</h4>
                <div class="cp-dado" style="background:#fdecea;border-radius:var(--radius-sm);padding:10px 14px;">
                    <div class="cp-dado-valor" style="color:#c62828;">${esc(motivo)}</div>
                </div>`;
        }

        const historico = arr(p.historico);
        if (historico.length) {
            const rotuloDoc = (raw, acao) => {
                if (!raw) return '';
                if (/^doc_pedido_/.test(txt(acao))) {
                    const hit = arr(p.attachments).find(a => a && (a.name === raw || a.label === raw));
                    if (hit) return hit.label || hit.name;
                }
                if (/^doc_(aprovado|rejeitado)$/.test(txt(acao))) {
                    const hit = arr(p.prestacao && p.prestacao.documentos).find(d => d && d.nome === raw);
                    if (hit) return hit.nome;
                }
                return raw;
            };

            const linhas = historico.slice().reverse();
            html += '<h4>Histórico</h4><div class="cp-timeline-v2">';
            linhas.forEach((h, i) => {
                const item = h || {};

                const quem = quemAgiu(item);
                const acao = ACAO_LABEL[item.acao] || txt(item.acao).replace(/_/g, ' ');
                const doc = rotuloDoc(item.doc, item.acao);
                const just = item.justificativa || item.motivo;
                html += `<div class="cp-tl-item">
                    <div class="cp-tl-dot-col">
                        <div class="cp-tl-dot ${timelineDotClass(item.acao)}"></div>
                        ${i === linhas.length - 1 ? '' : '<div class="cp-tl-line"></div>'}
                    </div>
                    <div class="cp-tl-content">
                        <div class="cp-tl-action">${esc(acao)}${doc ? ` · <span class="cp-tl-doc">${esc(doc)}</span>` : ''}</div>
                        <div class="cp-tl-date">${esc(dataHora(item.em))}${quem ? ' · ' + esc(quem) : ''}</div>
                        ${just ? `<div class="cp-tl-motivo"><strong>Motivo:</strong> ${esc(just)}</div>` : ''}
                    </div>
                </div>`;
            });
            html += '</div>';
        }

        return html;
    }

    function fecharPainel() {
        const overlay = document.getElementById('cp-overlay');
        const painel = document.getElementById('cp-painel');
        if (overlay) overlay.classList.remove('open');
        if (painel) painel.classList.remove('open');
    }

    function abrirPainel(id) {
        const p = estado.pedidos.find(x => x.id === id);
        if (!p) return;
        const overlay = document.getElementById('cp-overlay');
        const painel = document.getElementById('cp-painel');
        const header = document.getElementById('painel-header');
        const body = document.getElementById('painel-body');
        if (!overlay || !painel || !header || !body) return;

        const sc = SC[p.status] || SC.enviado;
        const valorTotal = somarValores(p);

        const titulo = getCv(p, 'universidade', 'ies') || p.ies || 'Pedido';

        const trava = travaDeAprovacao(p);

        header.innerHTML = `
            <div class="cp-painel-header-top">
                <div class="cp-painel-header-left">
                    <h3 class="cp-painel-titulo">${esc(titulo)}</h3>
                    <span class="cp-painel-subtitulo">${[codigo(p), p.rubrica || '', dataCurta(p.criadoEm)]
                        .filter(Boolean).map(x => esc(x)).join(' · ')}</span>
                </div>
                <div class="cp-painel-header-right">
                    <span class="tb-badge ${sc.tb}">${esc(sc.t)}</span>
                    ${parcelasDaConta(p).length > 1 ? `
                    <button type="button" class="cp-valor-total cp-valor-detalhar"
                            id="cp-detalhar" aria-expanded="false"
                            aria-controls="cp-total-det"
                            title="Ver diárias, passagem, seguro e demais parcelas">
                        <span class="cp-total-mais" aria-hidden="true"></span>
                        <span class="cp-valor-total-label">Total </span>${esc(fmtMoeda(valorTotal))}
                    </button>` : `
                    <span class="cp-valor-total">
                        <span class="cp-valor-total-label">Total </span>${esc(fmtMoeda(valorTotal))}
                    </span>`}
                    ${p.status === 'enviado' && PODE_APROVAR ? `
                        <button type="button" class="mb-btn cp-btn-devolver" id="btn-rejeitar">
                            <i class="fi fi-rr-arrow-left" aria-hidden="true"></i> Devolver</button>
                        <button type="button" class="mb-btn mb-btn-primario" id="btn-aprovar"
                            ${trava ? 'disabled aria-describedby="cp-trava-aprovar" title="'
                                + esc(trava.motivo) + '"' : ''}>
                            <i class="fi fi-rr-check" aria-hidden="true"></i> Aprovar</button>
                    ` : ''}
                    ${meuEEditavel(p) ? `
                        <button type="button" class="mb-btn mb-btn-primario" id="btn-corrigir">
                            <i class="fi fi-rr-edit" aria-hidden="true"></i> ${esc(rotuloReabrir(p))}</button>
                    ` : ''}
                    ${minhaPrestacao(p) ? `
                        <button type="button" class="mb-btn mb-btn-primario" id="btn-prestar">
                            <i class="fi fi-rr-receipt" aria-hidden="true"></i> Prestar contas</button>
                    ` : ''}
                    <button class="cp-painel-close" id="painel-close" aria-label="Fechar o painel"><i class="fi fi-rr-cross" aria-hidden="true"></i></button>
                </div>
            </div>`;

        body.innerHTML =
            `<div class="cp-painel-col-left">${colunaEsquerda(p, valorTotal)}</div>` +
            `<div class="cp-painel-col-right">${colunaDireita(p)}</div>`;

        ligarAcoesPainel(p);

        overlay.classList.add('open');
        painel.classList.add('open');
    }

    function ligarAcoesPainel(p) {
        const close = document.getElementById('painel-close');
        if (close) close.addEventListener('click', fecharPainel);

        const corrigir = document.getElementById('btn-corrigir');
        if (corrigir) corrigir.addEventListener('click', () => reabrirParaAutor(p.id));

        const detalhar = document.getElementById('cp-detalhar');
        if (detalhar) detalhar.addEventListener('click', () => {
            const det = document.getElementById('cp-total-det');
            if (!det) return;
            det.open = true;
            detalhar.setAttribute('aria-expanded', 'true');
            if (det.scrollIntoView) det.scrollIntoView({ block: 'center', behavior: 'smooth' });
            const foco = det.querySelector('summary');
            if (foco) foco.focus({ preventScroll: true });
        });

        const prestar = document.getElementById('btn-prestar');
        if (prestar) prestar.addEventListener('click', () => prestarContas(p.id));

        if (p.status === 'enviado' && PODE_APROVAR) {
            const btnAprovar = document.getElementById('btn-aprovar');
            if (btnAprovar) btnAprovar.addEventListener('click', () => aprovar(p.id));

            const btnRejeitar = document.getElementById('btn-rejeitar');
            if (btnRejeitar) btnRejeitar.addEventListener('click', () => {
                const motivo = document.getElementById('motivo-rejeicao');
                const confirmar = document.getElementById('confirmar-rejeicao-pedido');
                if (motivo) { motivo.style.display = 'block'; motivo.focus(); }
                if (confirmar) confirmar.style.display = 'inline-block';
            });

            const confirmar = document.getElementById('confirmar-rejeicao-pedido');
            if (confirmar) confirmar.addEventListener('click', () => {
                const motivo = document.getElementById('motivo-rejeicao');
                const texto = motivo && motivo.value.trim();
                if (!texto) { if (motivo) motivo.focus(); return; }
                devolver(p.id, texto);
            });
        }

        const btnTodos = document.getElementById('aprovar-todos-att');
        if (btnTodos) btnTodos.addEventListener('click', () => aprovarTodosAnexos(p.id, btnTodos));

        ligarRevisaoDocs({
            seletorLista: '.cp-doc-list:not(.cp-doc-list--prestacao)',
            areaId: 'att-reject',
            avaliar: (idx, status, just) => avaliarAnexo(p.id, idx, status, just),
        });
        ligarRevisaoDocs({
            seletorLista: '.cp-doc-list--prestacao',
            areaId: 'prest-reject',
            avaliar: (idx, status, just) => avaliarDocPrestacao(p.id, idx, status, just),
        });
    }

    function ligarRevisaoDocs({ seletorLista, areaId, avaliar }) {
        let rejeitando = null;

        document.querySelectorAll(`${seletorLista} .cp-doc-btn--aprovar`).forEach(btn => {
            btn.addEventListener('click', () => {
                if (rejeitando !== null) return;
                btn.classList.add('cp-doc-btn--aprovado');
                avaliar(parseInt(btn.dataset.idx, 10), 'aprovado');
            });
        });

        document.querySelectorAll(`${seletorLista} .cp-doc-btn--desfazer`).forEach(btn => {
            btn.addEventListener('click', () => {
                if (rejeitando !== null) return;
                btn.disabled = true;
                avaliar(parseInt(btn.dataset.idx, 10), 'pendente');
            });
        });

        document.querySelectorAll(`${seletorLista} .cp-doc-btn--rejeitar`).forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.dataset.idx, 10);
                const area = document.getElementById(areaId);
                const motivo = document.getElementById(areaId + '-motivo');
                if (rejeitando === idx && btn.classList.contains('cp-doc-btn--rejeitado')) {
                    btn.classList.remove('cp-doc-btn--rejeitado');
                    rejeitando = null;
                    if (area) area.setAttribute('hidden', '');
                    if (motivo) motivo.value = '';
                } else if (rejeitando === null) {
                    btn.classList.add('cp-doc-btn--rejeitado');
                    rejeitando = idx;
                    if (area) area.removeAttribute('hidden');
                    if (motivo) motivo.focus();
                }
            });
        });

        const confirmar = document.getElementById(areaId + '-confirmar');
        if (confirmar) confirmar.addEventListener('click', () => {
            const input = document.getElementById(areaId + '-motivo');
            const texto = input && input.value.trim();
            if (!texto) { if (input) input.focus(); return; }
            if (rejeitando === null) return;
            avaliar(rejeitando, 'rejeitado', texto);
        });
    }

    async function avaliarAnexo(pedidoId, idx, status, justificativa) {
        const p = estado.pedidos.find(x => x.id === pedidoId);
        if (!p) return;
        const anexos = arr(p.attachments).map(a => Object.assign({}, a));
        if (!anexos[idx]) return;
        const antes = anexos[idx].status || 'pendente';
        anexos[idx].status = status;
        if (justificativa) anexos[idx].justificativaRejeicao = justificativa;

        if (status === 'pendente') delete anexos[idx].justificativaRejeicao;

        const historico = arr(p.historico).slice();

        const entrada = {
            acao: status === 'pendente' ? 'doc_pedido_avaliacao_desfeita' : `doc_pedido_${status}`,
            doc: anexos[idx].label || anexos[idx].name || '',
            por: autorDaAcao().uid,
            por_nome: autorDaAcao().nome,
            em: new Date().toISOString(),
        };
        if (status === 'pendente') entrada.detalhe = `estava ${antes}`;
        if (justificativa) entrada.justificativa = justificativa;
        historico.push(entrada);

        try {
            await gravar(pedidoId, { attachments: anexos, historico });
            p.attachments = anexos;
            p.historico = historico;
            mostrarStatus(status === 'pendente'
                ? 'Avaliacao desfeita — o documento voltou a pendente'
                : `Documento ${status === 'aprovado' ? 'aprovado' : 'rejeitado'}`);
            abrirPainel(pedidoId);
        } catch (e) {
            console.error(e);
            mostrarStatus(explicavel(e) ? e.message : 'Erro ao avaliar documento.', true);
        }
    }

    async function aprovarTodosAnexos(pedidoId, btn) {
        const p = estado.pedidos.find(x => x.id === pedidoId);
        if (!p) return;
        btn.disabled = true;
        btn.textContent = 'Aprovando...';
        const anexos = arr(p.attachments).map(a => Object.assign({}, a));
        const historico = arr(p.historico).slice();
        let mudou = false;
        anexos.forEach((a, i) => {
            if ((a.status || 'pendente') === 'pendente') {
                anexos[i].status = 'aprovado';
                historico.push({
                    acao: 'doc_pedido_aprovado',
                    doc: a.label || a.name || '',
                    por: autorDaAcao().uid,
                    por_nome: autorDaAcao().nome,
                    em: new Date().toISOString(),
                });
                mudou = true;
            }
        });
        if (!mudou) { btn.disabled = false; btn.textContent = 'Aprovar todos'; return; }

        try {
            await gravar(pedidoId, { attachments: anexos, historico });
            p.attachments = anexos;
            p.historico = historico;
            mostrarStatus('Todos os documentos aprovados!');
            abrirPainel(pedidoId);
            render();
        } catch (e) {
            console.error(e);
            mostrarStatus(explicavel(e) ? e.message : 'Erro ao aprovar documentos.', true);
            btn.disabled = false;
            btn.textContent = 'Aprovar todos';
        }
    }

    async function avaliarDocPrestacao(pedidoId, idx, status, justificativa) {
        const p = estado.pedidos.find(x => x.id === pedidoId);
        if (!p) return;
        const docs = arr(p.prestacao && p.prestacao.documentos).map(d => Object.assign({}, d));
        if (!docs[idx]) return;
        const quem = autorDaAcao();
        docs[idx].status = status;
        if (justificativa) docs[idx].justificativaRejeicao = justificativa;

        if (status === 'pendente') {
            delete docs[idx].avaliado_por;
            delete docs[idx].avaliado_em;
        } else {
            docs[idx].avaliado_por = quem.uid;
            docs[idx].avaliado_nome = quem.nome;
            docs[idx].avaliado_em = new Date().toISOString();
        }

        const todosAprovados = docs.every(d => d.status === 'aprovado' && !!d.avaliado_por);
        const temRejeitado = docs.some(d => d.status === 'rejeitado');
        let novoStatus, novoPrest;
        if (todosAprovados)      { novoStatus = 'prest_aprovada';  novoPrest = 'aprovado'; }
        else if (temRejeitado)   { novoStatus = 'prest_pendencia'; novoPrest = 'pendente_correcao'; }
        else                     { novoStatus = 'prest_em_analise'; novoPrest = 'em_analise'; }

        const historico = arr(p.historico).slice();
        const a = quem;
        const entrada = { acao: `doc_${status}`, doc: docs[idx].nome || '',
                          por: a.uid, por_nome: a.nome, em: new Date().toISOString() };
        if (justificativa) entrada.justificativa = justificativa;
        historico.push(entrada);

        try {
            await gravar(pedidoId, {
                status: novoStatus,
                'prestacao.status': novoPrest,
                'prestacao.documentos': docs,
                historico,
            });
            p.status = novoStatus;
            if (!p.prestacao || typeof p.prestacao !== 'object') p.prestacao = {};
            p.prestacao.status = novoPrest;
            p.prestacao.documentos = docs;
            p.historico = historico;
            mostrarStatus(`Documento ${status === 'aprovado' ? 'aprovado' : 'rejeitado'}`);
            abrirPainel(pedidoId);
            render();
        } catch (e) {
            console.error(e);
            mostrarStatus(explicavel(e) ? e.message : 'Erro ao avaliar documento.', true);
        }
    }

    async function aprovar(id) {
        const p = estado.pedidos.find(x => x.id === id);
        if (!p) return;

        const trava = pendenciaDeDocumentos(p);
        if (trava) {
            mostrarStatus(trava.motivo, true);

            abrirPainel(id);
            return;
        }
        const btn = document.getElementById('btn-aprovar');
        if (btn) { btn.disabled = true; btn.textContent = 'Aprovando...'; }
        const historico = arr(p.historico).slice();
        const aA = autorDaAcao();
        historico.push({ acao: 'pedido_aprovado', por: aA.uid, por_nome: aA.nome,
                         em: new Date().toISOString() });
        try {
            await gravar(id, { status: 'aprovado', aprovadoPor: aA.uid,
                               aprovadoPor_nome: aA.nome, historico });
            p.status = 'aprovado';
            p.historico = historico;
            mostrarStatus('Pedido aprovado com sucesso!');
            fecharPainel();
            render();
        } catch (e) {
            console.error(e);
            mostrarStatus(explicavel(e) ? e.message : 'Erro ao aprovar.', true);
            if (btn) { btn.disabled = false; btn.innerHTML = '✓ Aprovar'; }
        }
    }

    async function devolver(id, motivo) {
        const p = estado.pedidos.find(x => x.id === id);
        if (!p) return;
        const btn = document.getElementById('btn-rejeitar');
        if (btn) { btn.disabled = true; btn.textContent = 'Devolvendo...'; }
        const historico = arr(p.historico).slice();
        const aD = autorDaAcao();
        historico.push({ acao: 'pedido_devolvido', por: aD.uid, por_nome: aD.nome,
                         motivo, em: new Date().toISOString() });
        try {
            await gravar(id, { status: 'devolvido', motivoDevolucao: motivo, historico });
            p.status = 'devolvido';
            p.motivoDevolucao = motivo;
            p.historico = historico;
            mostrarStatus('Pedido devolvido ao solicitante.');
            fecharPainel();
            render();
        } catch (e) {
            console.error(e);
            mostrarStatus(explicavel(e) ? e.message : 'Erro ao devolver.', true);
            if (btn) { btn.disabled = false; btn.innerHTML = '↩ Devolver'; }
        }
    }

    function mostrarStatus(msg, erro) {
        const el = document.getElementById('cp-status');
        if (!el) return;
        el.textContent = msg;
        el.className = 'cp-status ' + (erro ? 'erro' : 'ok');
        setTimeout(() => { el.className = 'cp-status'; }, 4000);
    }

    function bindFiltroStatus() {
        const sel = document.getElementById('filtro-status');
        if (!sel) return;
        sel.addEventListener('change', () => {
            estado.status = sel.value;
            renderLista();
        });
    }

    function bindBusca() {
        const input = document.getElementById('filtro-busca');
        if (!input) return;
        input.addEventListener('input', () => {
            estado.busca = input.value.toLowerCase().trim();
            renderLista();
        });
    }

    function abrirPedidoEmPagina(opcoes) {
        const opts = opcoes || {};
        const params = new URLSearchParams({
            rede: estado.rede || 'capes',
            colecao: 'pedidos',
            retorno: window.location.pathname + window.location.search + window.location.hash,
        });
        if (opts.id) params.set('id', opts.id);
        if (opts.modo) params.set('modo', opts.modo);
        const projetoNome = nomeDoProjeto();
        if (projetoNome) params.set('projeto_nome', projetoNome);
        window.location.href = `/redes/cadastro.html?${params.toString()}`;
    }

    function prestarContas(id) {
        const p = estado.pedidos.find(x => x && x.id === id);
        if (!p || !minhaPrestacao(p)) return;
        fecharPainel();
        abrirPedidoEmPagina({ id: p.id, modo: 'prestacao' });
    }

    function reabrirParaAutor(id) {
        const p = estado.pedidos.find(x => x && x.id === id);
        if (!p || !meuEEditavel(p)) return;
        fecharPainel();
        abrirPedidoEmPagina({ id: p.id });
    }

    function bindPainel() {
        const lista = document.getElementById('cp-lista');
        if (lista) {
            lista.addEventListener('click', e => {

                const cont = e.target.closest('[data-continuar]');
                if (cont) {
                    e.stopPropagation();
                    reabrirParaAutor(cont.dataset.continuar);
                    return;
                }
                const prest = e.target.closest('[data-prestar]');
                if (prest) {
                    e.stopPropagation();
                    prestarContas(prest.dataset.prestar);
                    return;
                }
                const card = e.target.closest('.cp-pedido');
                if (card && card.dataset.id) abrirPainel(card.dataset.id);
            });
            lista.addEventListener('keydown', e => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                const card = e.target.closest('.cp-pedido');
                if (card && card.dataset.id) { e.preventDefault(); abrirPainel(card.dataset.id); }
            });
        }
        const overlay = document.getElementById('cp-overlay');
        if (overlay) overlay.addEventListener('click', fecharPainel);
        document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharPainel(); });
    }

    async function init() {
        montarFiltroStatus();
        bindFiltroStatus();
        bindBusca();
        bindPainel();
        render();

        estado.sessao = window.CGT_GATE
            ? await window.CGT_GATE.pronta.catch(() => null)
            : null;
        const s = estado.sessao;
        PODE_APROVAR = !s || s.plataforma || PAPEIS_QUE_APROVAM.indexOf(s.papel) >= 0;

        PODE_ACOMPANHAR = PODE_APROVAR
            || (!!s && PAPEIS_QUE_ACOMPANHAM.indexOf(s.papel) >= 0);

        estado.papelResolvido = true;
        render();

        estado.rede = await window.CGT.configRede().catch(() => null);

        estado.projetos = await carregar('projetos').catch(() => []);

        if (PODE_ACOMPANHAR) {
            estado.orcamento = await carregar('orcamento').catch(() => []);
        }
        avisoDeAcompanhamento();
        cabecalhoDoCoordenador();

        const itens = await carregar(KEY);
        itens.sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
        estado.pedidos = soVisiveis(itens);
        estado.carregado = true;
        render();
        abrirPedidoDoEndereco();
    }

    function abrirPedidoDoEndereco() {
        let alvo = '';
        try {
            alvo = new URLSearchParams(window.location.search).get('pedido') || '';
        } catch (_) { return; }
        if (!alvo) return;
        if (estado.pedidos.some(p => p && p.id === alvo)) {
            abrirPainel(alvo);
            return;
        }
        const st = document.getElementById('cp-status');
        if (st) {
            st.textContent = 'O pedido ' + alvo + ' não está entre os que você acompanha.';
            st.className = 'cgt-aviso';
        }
    }

    function avisoDeAcompanhamento() {

        if (PODE_APROVAR || listaEhMeuEscopo()) return;
        const main = document.querySelector('.cp-main') || document.body;
        if (document.getElementById('cp-aviso-papel')) return;
        const el = document.createElement('div');
        el.id = 'cp-aviso-papel';
        el.className = 'cgt-aviso';

        el.innerHTML = '<i class="fi fi-rr-info" aria-hidden="true"></i> <span>Você acompanha aqui os pedidos '
            + 'da rede inteira, e abre os do envelope institucional. '
            + 'Aprovar e devolver é do Comitê Administrativo ou Comitê Gestor.</span>';
        main.insertBefore(el, main.firstChild);
    }

    function podeFazerPedido() {
        const s = estado.sessao;
        return !!s && !s.plataforma
            && (s.papel === 'representante_programa' || s.papel === 'coord_tema'
                || s.papel === 'comite_gestor' || s.papel === 'comite_administrativo'
                || s.papel === 'beneficiario');
    }

    function listaEhMeuEscopo() {
        const s = estado.sessao;
        return !!s && !s.plataforma
            && (s.papel === 'representante_programa' || s.papel === 'coord_tema'
                || s.papel === 'beneficiario');
    }

    function cabecalhoDoCoordenador() {
        if (!podeFazerPedido()) return;
        if (document.getElementById('cp-pedir')) return;

        const titulo = listaEhMeuEscopo() ? document.querySelector('.cg-topbar-title') : null;
        if (titulo) {
            titulo.textContent = 'Meus pedidos';

            const escopo = nomeDoProjeto() || estado.sessao.tema_id || '';
            if (escopo && !document.getElementById('cp-escopo')) {
                const marca = document.createElement('span');
                marca.id = 'cp-escopo';
                marca.className = 'cp-escopo';
                marca.textContent = escopo;

                if (estado.sessao.projeto_id) marca.title = estado.sessao.projeto_id;
                titulo.insertAdjacentElement('afterend', marca);
            }
        }

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'cp-pedir';
        btn.className = 'cp-btn-pedir';

        btn.setAttribute('aria-label', 'Fazer pedido');
        btn.innerHTML = '<i class="fi fi-rr-plus-small" aria-hidden="true"></i>'
            + '<span class="cp-btn-pedir-txt">Fazer pedido</span>';

        const acoes = document.querySelector('.cgt-topbar-acoes');
        if (acoes) acoes.insertBefore(btn, acoes.firstChild);
        else (document.querySelector('.tl-header-row') || document.body).appendChild(btn);

        btn.addEventListener('click', () => {
            abrirPedidoEmPagina();
        });
    }

    async function recarregar() {
        const itens = await carregar(KEY);
        itens.sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
        estado.pedidos = soVisiveis(itens);
        render();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
