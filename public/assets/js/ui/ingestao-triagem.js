/* ingestao-triagem.js — Painel de triagem e aprovação de dados coletados em `ingestao_institucional`. */
(function () {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

    const DIMENSOES_SUPORTADAS = new Set([
        'producao',
        'cooperacao',
        'mobilidade',
        'setor-nao-academico',
    ]);

    const CATEGORIA_ROTULO = {
        producao: tr('Artigos e obras (OpenAlex)'),
        producao_bibliografica: tr('Produção bibliográfica (CAPES)'),
        producao_tecnica: tr('Produção técnica (CAPES)'),
        teses: tr('Teses e dissertações (CAPES)'),
        projetos_scba: tr('Projetos SCBA (CAPES)'),
        financiadores: tr('Financiadores e fomento (CAPES)'),
        bolsas_dri: tr('Bolsas DRI (CAPES)'),
    };

    const STATUS_ABAS = [
        ['pendentes', tr('Pendentes')],
        ['auto_rede', tr('Da rede (auto)')],
        ['geral_ies', tr('Demais da IES')],
        ['promovido', tr('Aprovados')],
        ['descartado', tr('Descartados')],
    ];

    const PAPEIS_ESCRITA = new Set([
        'plataforma',
        'comite_administrativo',
        'comite_gestor',
        'coord_tema',
        'representante_programa',
    ]);

    function esc(v) {
        return String(v == null ? '' : v)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function podeAprovar() {
        const s = (window.CGT_GATE && window.CGT_GATE.sessao) || null;
        if (!s) return false;
        if (s.plataforma) return true;
        return PAPEIS_ESCRITA.has(String(s.papel || '').trim());
    }

    async function apiJson(url, opts) {
        const res = await fetch(url, Object.assign({ credentials: 'same-origin' }, opts || {}));
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            throw new Error(data.detail || tr('Erro ao comunicar com o servidor.'));
        }
        return data;
    }

    function criarEstado(cfg) {
        return {
            rede: cfg.rede,
            dimensao: cfg.dimensao,
            onPromovido: typeof cfg.onPromovido === 'function' ? cfg.onPromovido : null,
            aberto: false,
            abriuAutomatico: false,
            carregando: false,
            processando: false,
            status: 'pendentes',
            categoria: '',
            ies: '',
            busca: '',
            pagina: 1,
            limite: 20,
            temaId: '',
            creditoCapes: false,
            selecionados: new Set(),
            temas: [],
            lista: null,
            aviso: null,
        };
    }

    function criarHost() {
        let host = document.getElementById('cgt-triagem-ingestao');
        if (host) return host;
        const main = document.getElementById('conteudo');
        if (!main) return null;
        host = document.createElement('section');
        host.id = 'cgt-triagem-ingestao';
        host.className = 'tl-secao tl-card cgt-triagem-card';
        host.setAttribute('aria-label', tr('Dados coletados aguardando aprovação'));
        host.hidden = true;

        const vazio = document.getElementById('dm-vazio-dimensao');
        const diag = document.getElementById('dm-diagnostico');
        const roteiro = document.getElementById('coop-roteiro') || document.getElementById('d6-roteiro');
        if (vazio && vazio.parentNode === main) vazio.insertAdjacentElement('afterend', host);
        else if (roteiro && roteiro.parentNode === main) roteiro.insertAdjacentElement('beforebegin', host);
        else if (diag && diag.parentNode === main) diag.insertAdjacentElement('afterend', host);
        else main.insertBefore(host, main.firstChild);
        return host;
    }

    function formatarFeedback(res, acao) {
        if (acao === 'descartar') {
            return {
                tipo: 'ok',
                texto: tr('%{n} registro(s) descartado(s).', { n: res.descartados || 0 }),
            };
        }
        const partes = [];
        if (res.promovidos) {
            partes.push(tr('%{n} aprovado(s) e gravado(s) no banco', { n: res.promovidos }));
        }
        if (res.duplicados) {
            partes.push(tr('%{n} já existente(s)', { n: res.duplicados }));
        }
        if (res.erros) {
            partes.push(tr('%{n} com pendência', { n: res.erros }));
        }
        if (!partes.length) {
            partes.push(tr('Nenhum novo registro precisou ser gravado'));
        }
        const extra = res.detalhes_erro && res.detalhes_erro.length
            ? ' (' + res.detalhes_erro[0] + ')'
            : '';
        return {
            tipo: res.erros && !res.promovidos ? 'erro' : 'ok',
            texto: partes.join(' · ') + '.' + extra,
        };
    }

    function render(host, st) {
        const data = st.lista;
        if (!data) return;
        const c = data.contagens || {};
        const pendentes = Number(c.pendentes || 0);
        const totalGeral = pendentes + Number(c.promovido || 0) + Number(c.descartado || 0);
        if (totalGeral === 0) {
            host.hidden = true;
            host.innerHTML = '';
            return;
        }
        host.hidden = false;

        if (!st.abriuAutomatico) {
            st.abriuAutomatico = true;
            const main = document.getElementById('conteudo');
            st.aberto = !!(main && main.classList.contains('dm-sem-dados') && pendentes > 0);
        }

        const escrita = podeAprovar();
        const itens = data.itens || [];
        const todosMarcados = itens.length > 0 && itens.every(i => st.selecionados.has(i.id));
        const exigeTema = st.dimensao === 'producao' || st.dimensao === 'setor-nao-academico';

        const resumoBadges =
            '<span class="cgt-triagem-pill cgt-triagem-pill--pend">' +
                esc(tr('%{n} pendente(s)', { n: pendentes.toLocaleString('pt-BR') })) +
            '</span>' +
            (c.auto_rede
                ? '<span class="cgt-triagem-pill cgt-triagem-pill--rede">' +
                    esc(tr('%{n} dos PPGs da rede', { n: Number(c.auto_rede).toLocaleString('pt-BR') })) +
                  '</span>'
                : '') +
            (c.promovido
                ? '<span class="cgt-triagem-pill cgt-triagem-pill--ok">' +
                    esc(tr('%{n} aprovado(s)', { n: Number(c.promovido).toLocaleString('pt-BR') })) +
                  '</span>'
                : '');

        let corpoHTML = '';
        if (st.aberto) {
            const abasHTML = STATUS_ABAS.map(([chave, label]) => {
                const qtd = Number(c[chave] || 0);
                const ativo = st.status === chave;
                return '<button type="button" class="cgt-triagem-aba' + (ativo ? ' is-ativa' : '') +
                    '" data-tr-status="' + esc(chave) + '">' +
                    esc(label) + ' <span class="cgt-triagem-aba-n">' + qtd.toLocaleString('pt-BR') + '</span></button>';
            }).join('');

            const optsIes = '<option value="">' + esc(tr('Todas as IES')) + '</option>' +
                (data.ies_disponiveis || []).map(i =>
                    '<option value="' + esc(i) + '"' + (st.ies === i ? ' selected' : '') + '>' + esc(i) + '</option>'
                ).join('');

            const optsCat = '<option value="">' + esc(tr('Todas as fontes')) + '</option>' +
                (data.categorias || []).map(cat =>
                    '<option value="' + esc(cat) + '"' + (st.categoria === cat ? ' selected' : '') + '>' +
                        esc(CATEGORIA_ROTULO[cat] || cat) + '</option>'
                ).join('');

            const optsTemas = '<option value="">' + esc(tr('Usar tema do PPG (ou selecione um tema)')) + '</option>' +
                (st.temas || []).map(tm =>
                    '<option value="' + esc(tm.id) + '"' + (st.temaId === tm.id ? ' selected' : '') + '>' + esc(tm.nome) + '</option>'
                ).join('');

            const barraLote = escrita
                ? '<div class="cgt-triagem-acoes-topo">' +
                    (exigeTema
                        ? '<label class="cgt-triagem-tema-wrap">' +
                            '<span>' + esc(tr('Tema ao aprovar:')) + '</span>' +
                            '<select id="cgt-tr-tema" class="cgt-triagem-select">' + optsTemas + '</select>' +
                          '</label>'
                        : '') +
                    (c.auto_rede > 0
                        ? '<button type="button" class="tb-btn cgt-triagem-btn-lote" id="cgt-tr-btn-lote-rede"' +
                            (st.processando ? ' disabled' : '') + '>' +
                            '<i class="fi fi-rr-check-double" aria-hidden="true"></i> ' +
                            esc(tr('Aprovar todos da rede (%{n})', { n: Math.min(Number(c.auto_rede), 500).toLocaleString('pt-BR') })) +
                          '</button>'
                        : '') +
                  '</div>'
                : '';

            const barraSel = (escrita && st.selecionados.size > 0)
                ? '<div class="cgt-triagem-barra-sel">' +
                    '<span>' + esc(tr('%{n} selecionado(s)', { n: st.selecionados.size })) + '</span>' +
                    '<div class="cgt-triagem-barra-sel-btns">' +
                        '<button type="button" class="tb-btn cgt-triagem-btn-aprovar" id="cgt-tr-aprovar-sel"' +
                            (st.processando ? ' disabled' : '') + '>' +
                            '<i class="fi fi-rr-check" aria-hidden="true"></i> ' + esc(tr('Aprovar selecionados')) +
                        '</button>' +
                        '<button type="button" class="tb-btn tb-btn-discreto" id="cgt-tr-descartar-sel"' +
                            (st.processando ? ' disabled' : '') + '>' +
                            esc(tr('Descartar selecionados')) +
                        '</button>' +
                    '</div>' +
                  '</div>'
                : '';

            const linhasHTML = st.carregando
                ? '<tr><td colspan="5"><div class="cgt-carregando">' + esc(tr('Carregando registros coletados…')) + '</div></td></tr>'
                : (!itens.length
                    ? '<tr><td colspan="5"><div class="cgt-triagem-vazio">' + esc(tr('Nenhum registro encontrado neste filtro.')) + '</div></td></tr>'
                    : itens.map(item => {
                        const podeOperar = escrita && item.status_triagem !== 'promovido';
                        const badge = item.status_triagem === 'auto_rede'
                            ? '<span class="cgt-triagem-badge cgt-triagem-badge--rede">' + esc(tr('PPG da rede')) + '</span>'
                            : item.status_triagem === 'promovido'
                                ? '<span class="cgt-triagem-badge cgt-triagem-badge--ok">' + esc(tr('No banco')) + '</span>'
                                : item.status_triagem === 'descartado'
                                    ? '<span class="cgt-triagem-badge cgt-triagem-badge--desc">' + esc(tr('Descartado')) + '</span>'
                                    : '<span class="cgt-triagem-badge">' + esc(tr('Geral da IES')) + '</span>';

                        const linkDoi = item.doi
                            ? ' <a class="cgt-triagem-doi" href="https://doi.org/' + esc(item.doi.replace(/^https?:\/\/doi\.org\//i, '')) +
                              '" target="_blank" rel="noopener">DOI ↗</a>'
                            : '';

                        return '<tr>' +
                            '<td class="cgt-triagem-col-chk">' +
                                (podeOperar
                                    ? '<input type="checkbox" class="cgt-tr-chk" data-tr-id="' + esc(item.id) + '"' +
                                        (st.selecionados.has(item.id) ? ' checked' : '') +
                                        ' aria-label="' + esc(item.titulo) + '">'
                                    : '') +
                            '</td>' +
                            '<td>' +
                                '<div class="cgt-triagem-tit">' + esc(item.titulo) + linkDoi + '</div>' +
                                (item.subtitulo ? '<div class="cgt-triagem-sub">' + esc(item.subtitulo) + '</div>' : '') +
                                '<div class="cgt-triagem-meta">' +
                                    '<span>' + esc(CATEGORIA_ROTULO[item.categoria] || item.categoria) + '</span>' +
                                    (item.codigo_ppg ? '<span>PPG ' + esc(item.codigo_ppg) + '</span>' : '') +
                                '</div>' +
                            '</td>' +
                            '<td>' + esc(item.ies) + (item.ano_referencia ? '<br><small>' + esc(item.ano_referencia) + '</small>' : '') + '</td>' +
                            '<td>' + badge + '</td>' +
                            '<td class="cgt-triagem-col-acao">' +
                                (podeOperar
                                    ? '<button type="button" class="cgt-triagem-acao-ok" data-tr-aprovar="' + esc(item.id) + '"' +
                                        (st.processando ? ' disabled' : '') + ' title="' + esc(tr('Aprovar e gravar no banco')) + '">' +
                                        '<i class="fi fi-rr-check" aria-hidden="true"></i> ' + esc(tr('Aprovar')) +
                                      '</button>' +
                                      (item.status_triagem !== 'descartado'
                                        ? '<button type="button" class="cgt-triagem-acao-no" data-tr-descartar="' + esc(item.id) + '"' +
                                            (st.processando ? ' disabled' : '') + ' title="' + esc(tr('Descartar')) + '" aria-label="' + esc(tr('Descartar')) + '">' +
                                            '<i class="fi fi-rr-cross-small" aria-hidden="true"></i>' +
                                          '</button>'
                                        : '')
                                    : '—') +
                            '</td>' +
                        '</tr>';
                    }).join(''));

            const paginacaoHTML =
                '<div class="cgt-triagem-pag">' +
                    '<span>' + esc(tr('Página %{p} de %{t} (%{n} itens)', {
                        p: data.pagina,
                        t: data.total_paginas,
                        n: Number(data.total || 0).toLocaleString('pt-BR'),
                    })) + '</span>' +
                    '<div class="cgt-triagem-pag-btns">' +
                        '<button type="button" class="tb-btn tb-btn-discreto" id="cgt-tr-prev"' + (data.pagina <= 1 ? ' disabled' : '') + '>' + esc(tr('Anterior')) + '</button>' +
                        '<button type="button" class="tb-btn tb-btn-discreto" id="cgt-tr-next"' + (data.pagina >= data.total_paginas ? ' disabled' : '') + '>' + esc(tr('Próxima')) + '</button>' +
                    '</div>' +
                '</div>';

            corpoHTML =
                '<div class="cgt-triagem-corpo">' +
                    (st.aviso
                        ? '<div class="cgt-recado ' + (st.aviso.tipo === 'erro' ? 'cgt-recado-erro' : 'cgt-recado-ok') + '">' +
                            esc(st.aviso.texto) +
                          '</div>'
                        : '') +
                    barraLote +
                    '<div class="cgt-triagem-abas" role="tablist">' + abasHTML + '</div>' +
                    '<div class="cgt-triagem-filtros">' +
                        '<select id="cgt-tr-ies" class="cgt-triagem-select" aria-label="' + esc(tr('Filtrar por IES')) + '">' + optsIes + '</select>' +
                        '<select id="cgt-tr-cat" class="cgt-triagem-select" aria-label="' + esc(tr('Filtrar por fonte')) + '">' + optsCat + '</select>' +
                        '<input type="search" id="cgt-tr-busca" class="cgt-triagem-busca" value="' + esc(st.busca) + '" placeholder="' + esc(tr('Buscar título ou PPG…')) + '">' +
                    '</div>' +
                    barraSel +
                    '<div class="cgt-triagem-tabela-wrap">' +
                        '<table class="cgt-triagem-tabela">' +
                            '<thead><tr>' +
                                '<th class="cgt-triagem-col-chk">' +
                                    (escrita ? '<input type="checkbox" id="cgt-tr-chk-todos"' + (todosMarcados ? ' checked' : '') + ' aria-label="' + esc(tr('Selecionar todos da página')) + '">' : '') +
                                '</th>' +
                                '<th>' + esc(tr('Registro coletado')) + '</th>' +
                                '<th>' + esc(tr('IES / Ano')) + '</th>' +
                                '<th>' + esc(tr('Vínculo')) + '</th>' +
                                '<th class="cgt-triagem-col-acao">' + esc(tr('Ação')) + '</th>' +
                            '</tr></thead>' +
                            '<tbody>' + linhasHTML + '</tbody>' +
                        '</table>' +
                    '</div>' +
                    paginacaoHTML +
                '</div>';
        }

        host.innerHTML =
            '<div class="cgt-triagem-head">' +
                '<div class="cgt-triagem-head-info">' +
                    '<div class="cgt-triagem-head-tit">' +
                        '<i class="fi fi-rr-database" aria-hidden="true"></i>' +
                        '<h3>' + esc(tr('Dados coletados aguardando aprovação')) + '</h3>' +
                    '</div>' +
                    '<div class="cgt-triagem-pills">' + resumoBadges + '</div>' +
                '</div>' +
                '<button type="button" class="tb-btn ' + (st.aberto ? 'tb-btn-discreto' : 'dm-btn-cadastrar-topbar') + '" id="cgt-tr-toggle" aria-expanded="' + (st.aberto ? 'true' : 'false') + '">' +
                    esc(st.aberto ? tr('Ocultar fila') : tr('Revisar e aprovar')) +
                '</button>' +
            '</div>' +
            corpoHTML;

        ligarEventos(host, st);
    }

    async function carregarLista(host, st) {
        st.carregando = true;
        if (st.lista) render(host, st);
        try {
            const p = new URLSearchParams({
                dimensao: st.dimensao,
                status_triagem: st.status,
                pagina: String(st.pagina),
                limite: String(st.limite),
            });
            if (st.ies) p.set('ies', st.ies);
            if (st.categoria) p.set('categoria', st.categoria);
            if (st.busca.trim()) p.set('q', st.busca.trim());

            const [lista, resumo] = await Promise.all([
                apiJson('/api/ingestao/' + encodeURIComponent(st.rede) + '/itens?' + p.toString()),
                st.temas.length
                    ? Promise.resolve(null)
                    : apiJson('/api/ingestao/' + encodeURIComponent(st.rede) + '/resumo').catch(() => null),
            ]);
            st.lista = lista;
            if (resumo && Array.isArray(resumo.temas)) {
                st.temas = resumo.temas;
                if (!st.temaId && st.temas.length === 1) st.temaId = st.temas[0].id;
            }
        } catch (e) {
            st.aviso = { tipo: 'erro', texto: e.message || tr('Falha ao carregar dados coletados.') };
        } finally {
            st.carregando = false;
            render(host, st);
        }
    }

    async function executarAcao(host, st, endpoint, payload, tipo) {
        if (st.processando) return;
        st.processando = true;
        st.aviso = null;
        render(host, st);
        try {
            const res = await apiJson(
                '/api/ingestao/' + encodeURIComponent(st.rede) + '/' + endpoint,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload),
                }
            );
            st.selecionados.clear();
            st.aviso = formatarFeedback(res, tipo);
            await carregarLista(host, st);
            if (tipo === 'aprovar' && res.promovidos > 0 && st.onPromovido) {
                await st.onPromovido();
            }
        } catch (e) {
            st.aviso = { tipo: 'erro', texto: e.message || tr('Não foi possível concluir a operação.') };
            render(host, st);
        } finally {
            st.processando = false;
            render(host, st);
        }
    }

    function ligarEventos(host, st) {
        const toggle = host.querySelector('#cgt-tr-toggle');
        if (toggle) {
            toggle.addEventListener('click', () => {
                st.aberto = !st.aberto;
                render(host, st);
            });
        }
        host.querySelectorAll('[data-tr-status]').forEach(btn => {
            btn.addEventListener('click', () => {
                st.status = btn.getAttribute('data-tr-status') || 'pendentes';
                st.pagina = 1;
                st.selecionados.clear();
                carregarLista(host, st);
            });
        });

        const selTema = host.querySelector('#cgt-tr-tema');
        if (selTema) {
            selTema.addEventListener('change', () => { st.temaId = selTema.value; });
        }
        const selIes = host.querySelector('#cgt-tr-ies');
        if (selIes) {
            selIes.addEventListener('change', () => {
                st.ies = selIes.value;
                st.pagina = 1;
                carregarLista(host, st);
            });
        }
        const selCat = host.querySelector('#cgt-tr-cat');
        if (selCat) {
            selCat.addEventListener('change', () => {
                st.categoria = selCat.value;
                st.pagina = 1;
                carregarLista(host, st);
            });
        }
        const inpBusca = host.querySelector('#cgt-tr-busca');
        if (inpBusca) {
            let tId = null;
            inpBusca.addEventListener('input', () => {
                st.busca = inpBusca.value;
                st.pagina = 1;
                clearTimeout(tId);
                tId = setTimeout(() => carregarLista(host, st), 320);
            });
        }

        const chkTodos = host.querySelector('#cgt-tr-chk-todos');
        if (chkTodos) {
            chkTodos.addEventListener('change', () => {
                const itens = (st.lista && st.lista.itens) || [];
                itens.forEach(i => {
                    if (i.status_triagem === 'promovido') return;
                    if (chkTodos.checked) st.selecionados.add(i.id);
                    else st.selecionados.delete(i.id);
                });
                render(host, st);
            });
        }
        host.querySelectorAll('.cgt-tr-chk').forEach(chk => {
            chk.addEventListener('change', () => {
                const id = chk.getAttribute('data-tr-id');
                if (!id) return;
                if (chk.checked) st.selecionados.add(id);
                else st.selecionados.delete(id);
                render(host, st);
            });
        });

        const btnLote = host.querySelector('#cgt-tr-btn-lote-rede');
        if (btnLote) {
            btnLote.addEventListener('click', () => executarAcao(host, st, 'aprovar-lote', {
                dimensao: st.dimensao,
                apenas_auto_rede: true,
                ies: st.ies || null,
                categoria: st.categoria || null,
                tema_id: st.temaId || null,
                limite: 500,
            }, 'aprovar'));
        }
        const btnAprSel = host.querySelector('#cgt-tr-aprovar-sel');
        if (btnAprSel) {
            btnAprSel.addEventListener('click', () => executarAcao(host, st, 'aprovar', {
                ids: Array.from(st.selecionados),
                dimensao: st.dimensao,
                tema_id: st.temaId || null,
            }, 'aprovar'));
        }
        const btnDescSel = host.querySelector('#cgt-tr-descartar-sel');
        if (btnDescSel) {
            btnDescSel.addEventListener('click', () => executarAcao(host, st, 'descartar', {
                ids: Array.from(st.selecionados),
            }, 'descartar'));
        }

        host.querySelectorAll('[data-tr-aprovar]').forEach(b => {
            b.addEventListener('click', () => executarAcao(host, st, 'aprovar', {
                ids: [b.getAttribute('data-tr-aprovar')],
                dimensao: st.dimensao,
                tema_id: st.temaId || null,
            }, 'aprovar'));
        });
        host.querySelectorAll('[data-tr-descartar]').forEach(b => {
            b.addEventListener('click', () => executarAcao(host, st, 'descartar', {
                ids: [b.getAttribute('data-tr-descartar')],
            }, 'descartar'));
        });

        const prev = host.querySelector('#cgt-tr-prev');
        if (prev) prev.addEventListener('click', () => { if (st.pagina > 1) { st.pagina--; carregarLista(host, st); } });
        const next = host.querySelector('#cgt-tr-next');
        if (next) next.addEventListener('click', () => {
            if (st.lista && st.pagina < st.lista.total_paginas) { st.pagina++; carregarLista(host, st); }
        });
    }

    const instancias = new Map();

    async function montar(cfg) {
        if (!cfg || !cfg.rede || !DIMENSOES_SUPORTADAS.has(cfg.dimensao)) return;
        const host = criarHost();
        if (!host) return;
        const chave = cfg.rede + ':' + cfg.dimensao;
        let st = instancias.get(chave);
        if (!st) {
            st = criarEstado(cfg);
            instancias.set(chave, st);
        } else {
            st.onPromovido = typeof cfg.onPromovido === 'function' ? cfg.onPromovido : st.onPromovido;
        }
        const fg = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.obter === 'function')
            ? window.CGT_FILTROS_GLOBAIS.obter()
            : {};
        if (fg && fg.ies && !st.ies) st.ies = fg.ies;
        if (fg && fg.tema_id && !st.temaId) st.temaId = fg.tema_id;
        await carregarLista(host, st);
    }

    window.CGT_TRIAGEM_INGESTAO = { montar };
})();
