
(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);
    const { carregar, esc, cor, vazio, carregando, fmtMoeda, fmtData } = window.CGT;

    let ODS = [];
    let POLITICAS = [];

    const TIPO_LABEL = {
        pesquisa:          tr('Pesquisa'),
        projeto_pesquisa:  tr('Projeto de pesquisa'),
        ensino:            tr('Ensino'),
        extensao:          tr('Extensão'),
        missao_tecnica:    tr('Missão técnica'),
        workshop:          tr('Workshop'),
        processo_seletivo: tr('Processo seletivo'),
        publicacao:        tr('Publicação'),
        edital_interno:    tr('Edital interno'),
        outro:             tr('Outro'),
    };

    const STATUS_LABEL = {
        planejado:       tr('Planejado'),
        em_planejamento: tr('Planejado'),
        em_andamento:    tr('Em andamento'),
        em_execucao:     tr('Em andamento'),
        concluido:       tr('Concluído'),
        cancelado:       tr('Cancelado'),
    };

    const estado = {
        temas: [],
        planos: [],
        projetos: [],
        sessao: null,
        carregado: false,
        filtros: { tema: '', ods: '', politica: '', tipo: '', status: '' },
        expandidos: new Set(),
        filtroAberto: false,
    };

    function numero(v) {
        if (v === null || v === undefined || v === '') return null;
        const n = Number(v);
        return Number.isFinite(n) ? n : null;
    }

    function lista(v) {
        return Array.isArray(v) ? v : [];
    }

    function texto(v) {
        return typeof v === 'string' ? v : (v === null || v === undefined ? '' : String(v));
    }

    function listaOds(v) {
        return lista(v).map(numero).filter(n => n !== null);
    }

    function listaPoliticas(v) {
        return lista(v).map(texto).filter(Boolean);
    }

    function normalizarTema(d) {
        return {
            id: texto(d.id || d.nome),
            numero: numero(d.numero),
            nome: texto(d.nome),
            coordenador: texto(d.coordenador),
            ods: listaOds(d.ods),
            politicas: listaPoliticas(d.politicas),

            objetivos: texto(d.objetivos),
            justificativa: texto(d.justificativa),
            ies_participantes: lista(d.ies_participantes).map(texto).filter(Boolean),
            grandes_areas: lista(d.grandes_areas).map(texto).filter(Boolean),
        };
    }

    function numeroBR(v) {
        if (v === null || v === undefined || v === '') return null;
        if (typeof v === 'number') return Number.isFinite(v) ? v : null;
        const bruto = String(v).trim();
        if (/[.,]/.test(bruto) && bruto.charAt(0) !== '-'
            && window.CGT && window.CGT.moedaParaNumero) {
            const m = window.CGT.moedaParaNumero(bruto);
            if (m !== null) return m;
        }
        return numero(bruto);
    }

    function normalizarIndicador(i) {
        const metaFinal = texto(i && i.meta_final);
        return {
            nome: texto(i && i.nome),
            natureza: texto(i && i.natureza) === 'qualitativo' ? 'qualitativo' : 'quantitativo',
            unidade: texto(i && i.unidade),
            situacao_atual: texto(i && i.situacao_atual),
            meta_intermediaria: texto(i && i.meta_intermediaria),
            meta_final: metaFinal,
            valor: numeroBR(i && i.valor) || 0,
            meta: numeroBR(metaFinal) || 0,
        };
    }

    function normalizarPlano(d) {
        return {
            id: texto(d.id),
            tema_id: texto(d.tema_id),
            tema: texto(d.tema_nome || d.tema),
            ies: texto(d.ies),
            numero: numero(d.numero),
            titulo: texto(d.titulo),
            descricao: texto(d.descricao),
            tipo: texto(d.tipo),
            responsavel: texto(d.responsavel),
            responsavel_email: texto(d.responsavel_email),
            parceiro: texto(d.parceiro),
            status: texto(d.status),
            data_inicio: texto(d.data_inicio),
            data_fim: texto(d.data_fim),
            prazo: texto(d.prazo),
            orcamento: numero(d.orcamento),
            ods: listaOds(d.ods),
            politicas: listaPoliticas(d.politicas),
            reduz_assimetrias: d.reduz_assimetrias === true,
            justificativa_nao_execucao: texto(d.justificativa_nao_execucao),
            indicadores: lista(d.indicadores).map(normalizarIndicador),
            bruto: d,
            ehDocumento: texto(d.tipo) === 'plano_estrategico',

            progresso: Math.max(0, Math.min(100, numero(d.progresso) || 0)),
        };
    }

    function mesmoTemaPlano(p, t) {
        if (p.tema_id && t.id && p.tema_id === t.id) return true;
        return p.tema === t.nome;
    }

    function planosDoTema(t) {
        return estado.planos.filter(p => mesmoTemaPlano(p, t) && !p.ehDocumento);
    }

    // Indicadores da ação no formato único usado pela tela e pela ficha.
    function indicadoresDe(pl) {
        return window.CGT.indicadoresDaAcao(pl.bruto || {});
    }

    function metaAtingida(i, final) {
        return window.CGT.metaCumprida(i, final);
    }

    function metasDe(planos) {
        const m = window.CGT.metasDoPlano(planos.map(p => p.bruto || {}), 'ano_2');
        return { q: m.metas_estipuladas, at: m.metas_cumpridas };
    }

    function orcamentoDoTema(t) {
        const vals = estado.planos.filter(p => mesmoTemaPlano(p, t)).map(p => p.orcamento || 0);
        return vals.length ? Math.max.apply(null, vals) : 0;
    }

    function mesAno(iso) {
        const m = /^(\d{4})-(\d{2})/.exec(String(iso || ''));
        return m ? m[2] + '/' + m[1] : '';
    }

    function curtaMoeda(v) {
        if (!v) return '—';
        return v >= 1e6 ? tr('R$ %{v} mi', { v: (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) }) : fmtMoeda(v);
    }

    function barraMetas(at, q) {
        if (!q) return '<span class="pa2-metas pa2-metas--vazio">—</span>';
        const pct = Math.min(100, at / q * 100);
        return '<span class="pa2-metas"><span class="pa2-barra" role="img" aria-label="' + esc(tr('%{at} de %{q} metas do 2º ano atingidas', { at, q })) + '">'
            + '<span data-style-w="' + pct.toFixed(1) + '%"></span></span>'
            + '<span class="pa2-metas-n">' + esc(tr('%{at} de %{q}', { at, q })) + '</span></span>';
    }

    function ordemPlano(a, b) {
        const na = a.numero === null ? Infinity : a.numero;
        const nb = b.numero === null ? Infinity : b.numero;
        if (na !== nb) return na - nb;
        return a.titulo.localeCompare(b.titulo, 'pt-BR');
    }

    function semPlano(t) {
        return planosDoTema(t).length === 0;
    }

    function ordemTema(a, b) {
        const na = a.numero === null ? Infinity : a.numero;
        const nb = b.numero === null ? Infinity : b.numero;
        if (na !== nb) return na - nb;
        return a.nome.localeCompare(b.nome, 'pt-BR');
    }

    function progressoTema(t) {
        const planos = planosDoTema(t);
        if (!planos.length) return null;
        const soma = planos.reduce((s, p) => s + p.progresso, 0);
        return Math.round(soma / planos.length);
    }

    function renderFaltas() {
        const host = document.getElementById('pa-faltas');
        if (!host) return;
        host.innerHTML = '';

        const temas = estado.temas;
        if (!temas.length) return;

        const sem = temas.filter(semPlano);
        if (!sem.length) return;

        const frase = sem.length === 1
            ? tr('1 dos %{total} temas ainda não tem plano de ação', { total: temas.length })
            : tr('%{n} dos %{total} temas ainda não têm plano de ação', { n: sem.length, total: temas.length });

        host.innerHTML = '<p class="pa-falta">'
            + '<i class="fi fi-rr-exclamation" aria-hidden="true"></i>'
            + '<span>' + esc(frase) + '</span>'
            + '</p>';
    }

    const METAS_VISIVEIS = 5;
    let metasTodas = false;

    function renderKPIs() {
        const host = document.getElementById('pa-metas');
        if (!host) return;
        if (!estado.carregado || !estado.temas.length) { host.hidden = true; return; }
        const acoes = estado.planos.filter(p => !p.ehDocumento);
        const inds = acoes.reduce((l, p) => l.concat(indicadoresDe(p)), []);
        if (!inds.length) { host.hidden = true; return; }
        const quali = inds.filter(i => i.qualitativo).length;
        const mb = estado.metasBackend;
        const m = (mb && typeof mb.metas_estipuladas === 'number')
            ? { q: mb.metas_estipuladas, at: mb.metas_cumpridas }
            : metasDe(acoes);
        const pct = m.q ? m.at / m.q * 100 : 0;
        const naBase = inds.filter(i => !i.qualitativo && (window.CGT.numMeta(i.atual) || 0) === 0).length;
        const quantTot = inds.length - quali;
        const porTema = (mb && Array.isArray(mb.por_tema)) ? mb.por_tema : [];
        const alertaAno2 = (mb && mb.alerta_preventivo_ano_2) ? mb.alerta_preventivo_ano_2 : '';
        host.hidden = false;
        host.innerHTML = '<div class="gv-head">'
              + '<div><h2 class="gv-tit">' + esc(tr('Metas do Plano de Ação')) + '</h2>'
              + '<p class="gv-sub">' + esc(tr('%{temas} temas · %{acoes} ações · %{inds} indicadores (%{quant} quantitativos, %{quali} qualitativos)', {
                  temas: estado.temas.length, acoes: acoes.length, inds: inds.length, quant: quantTot, quali,
              })) + '</p></div>'
            + '</div>'
            + '<div class="pa2-metas-rede">'
              + '<div><span class="pa2-lbl">' + esc(tr('Metas do 2º ano atingidas')) + '</span>'
              + '<div class="pa2-grande">' + tr('%{at} <span>de %{q}</span>', { at: m.at, q: m.q }) + '</div></div>'
              + '<div>'
                + '<div class="pa2-regua" role="img" aria-label="' + esc(tr('%{pct}% das metas do 2º ano atingidas; a Avaliação Intermediária exige 80%', { pct: Math.round(pct) })) + '">'
                  + '<span class="pa2-regua-fill" data-style-w="' + pct.toFixed(1) + '%"></span>'
                  + '<span class="pa2-regua-80"></span>'
                + '</div>'
                + '<div class="pa2-regua-rot"><span>0%</span><span class="pa2-regua-80-rot">' + esc(tr('80% · exigência da Avaliação Intermediária (Edital 13/2025, 27.6)')) + '</span></div>'
                + (alertaAno2
                    ? '<p class="pa2-aviso"><span class="gv-dot gv-dot--aviso" aria-hidden="true"></span>'
                      + esc(alertaAno2) + '</p>'
                    : '')
                + (naBase > quantTot / 2
                    ? '<p class="pa2-aviso"><span class="gv-dot gv-dot--aviso" aria-hidden="true"></span>'
                      + esc(tr('%{naBase} dos %{quantTot} indicadores quantitativos ainda estão em 0, a situação da linha de base. Sem atualizar a situação atual, a Avaliação Intermediária não tem como medir o avanço.', { naBase, quantTot })) + '</p>'
                    : '')
              + '</div>'
            + '</div>'
            + (porTema.length
                ? '<div class="gv-pills mt-2">'
                    + porTema.map(pt => '<span class="gv-pill"><span class="gv-dot ' + (pt.atende_80_porcento ? 'gv-dot--ok' : 'gv-dot--aviso') + '" aria-hidden="true"></span>'
                      + '<span>' + esc(pt.tema_nome) + ': <strong>' + Math.round(Number(pt.percentual || 0)) + '%</strong> (' + esc(String(pt.metas_cumpridas || 0)) + '/' + esc(String(pt.metas_estipuladas || 0)) + ')</span></span>').join('')
                  + '</div>'
                : '')
            + '<p class="pa2-nota">' + esc(tr('Entram os indicadores quantitativos com meta do 2º ano maior que zero e os qualitativos com meta escrita. O quantitativo conta como cumprido quando a situação atual alcança a meta; o qualitativo, quando for marcado como cumprido. Para atualizar, abra a ação.')) + '</p>';
    }

    function renderMetas() {
        renderKPIs();
    }

    function contarFiltrosAtivos() {
        return [estado.filtros.tema, estado.filtros.ods, estado.filtros.politica,
                estado.filtros.tipo, estado.filtros.status].filter(Boolean).length;
    }

    function atualizarBotaoFiltros() {
        const btn = document.getElementById('pa-filtros-toggle');
        const painel = document.getElementById('pa-filtros-bar');
        const count = contarFiltrosAtivos();
        if (btn) {
            const badge = btn.querySelector('.cg-filtros-badge');
            if (badge) {
                if (count > 0) {
                    badge.textContent = count;
                    badge.removeAttribute('hidden');
                    badge.setAttribute('aria-label', count === 1 ? tr('1 filtro ativo') : tr('%{n} filtros ativos', { n: count }));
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

    function injetarBotaoToggle() {
        window.CGT_FILTROS_GLOBAIS?.criarBotaoToggle({
            id: 'pa-filtros-toggle',
            controls: 'pa-filtros-bar',
            onClick: () => { estado.filtroAberto = !estado.filtroAberto; atualizarBotaoFiltros(); },
        });
    }

    let filtrosProntos = false;

    function popularFiltros() {
        const selOds = document.getElementById('filtro-ods');
        if (selOds && !selOds.dataset.pronto) {
            selOds.dataset.pronto = '1';
            ODS.forEach(o => {
                const opt = document.createElement('option');
                opt.value = String(o.num);
                opt.textContent = tr('ODS %{num} · %{nome}', { num: o.num, nome: o.nome });
                selOds.appendChild(opt);
            });
        }

        const selPol = document.getElementById('filtro-politica');
        if (selPol && !selPol.dataset.pronto) {
            selPol.dataset.pronto = '1';
            POLITICAS.forEach(p => {
                const opt = document.createElement('option');
                opt.value = p.sigla;
                opt.textContent = `${p.sigla} · ${p.nome}`;
                selPol.appendChild(opt);
            });
        }

        const selTema = document.getElementById('filtro-tema');
        if (selTema && estado.temas.length && !selTema.dataset.temasCarregados) {
            selTema.dataset.temasCarregados = '1';
            const valAnt = selTema.value;
            selTema.innerHTML = `<option value="">${esc(tr('Todos os %{n} Temas', { n: estado.temas.length }))}</option>` +
                estado.temas.map(t => `<option value="${esc(t.id)}" ${valAnt === String(t.id) ? 'selected' : ''}>${esc(tr('Tema %{num}: %{nome}', { num: t.numero === null ? '—' : t.numero, nome: t.nome }))}</option>`).join('');
        }

        if (filtrosProntos) return;
        filtrosProntos = true;
        injetarBotaoToggle();

        [['filtro-tema', 'tema'], ['filtro-ods', 'ods'], ['filtro-politica', 'politica'],
         ['filtro-tipo', 'tipo'], ['filtro-status', 'status']].forEach(([id, chave]) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('change', () => {
                estado.filtros[chave] = el.value;
                if (chave === 'tema' && el.value) {
                    const temaObj = estado.temas.find(t => String(t.id) === String(el.value) || String(t.numero) === String(el.value));
                    if (temaObj) {
                        estado.expandidos.add(temaObj.id);
                    }
                }
                renderTemas();
            });
        });
    }

    function aplicaFiltros(plano) {
        const f = estado.filtros;
        if (f.ods      && !plano.ods.includes(Number(f.ods)))  return false;
        if (f.politica && !plano.politicas.includes(f.politica)) return false;
        if (f.tipo     && plano.tipo   !== f.tipo)   return false;
        if (f.status) {
            const st = String(plano.status || '').toLowerCase().trim();
            const fs = String(f.status).toLowerCase().trim();
            if (fs === 'planejado' || fs === 'em_planejamento') {
                if (st !== 'planejado' && st !== 'em_planejamento') return false;
            } else if (fs === 'em_andamento' || fs === 'em_execucao') {
                if (st !== 'em_andamento' && st !== 'em_execucao') return false;
            } else if (st !== fs) {
                return false;
            }
        }
        return true;
    }

    function projetosDoTemaCount(t) {
        const custom = (estado.projetos || []).filter(p => p.tema === t.nome);
        return custom.length;
    }

    function renderPlano(p) {
        const inds = indicadoresDe(p);
        const m = metasDe([p]);
        const per = [mesAno(p.data_inicio), mesAno(p.data_fim)].filter(Boolean).join(' – ');
        const podeEditar = podeEditarPlano(p);
        const podeExcluir = podeExcluirPlano(p);
        const idEsc = esc(p.id);
        return '<tr>'
            + '<td class="pa2-mut">' + (p.numero === null ? '' : esc(p.numero)) + '</td>'
            + '<th scope="row"><button type="button" class="pa2-link" data-ficha-plano="' + idEsc + '">' + esc(p.titulo) + '</button></th>'
            + '<td>' + esc(p.ies || '—') + '</td>'
            + '<td class="pa2-per">' + esc(per || '—') + '</td>'
            + '<td class="pa2-num">' + inds.length + '</td>'
            + '<td>' + barraMetas(m.at, m.q) + '</td>'
            + '<td class="tb-col-acao">'
              + '<div class="tb-dropdown-wrap">'
                + '<button type="button" class="tb-dropdown-btn" data-tb-dropdown-trigger aria-haspopup="true" aria-expanded="false" title="' + esc(tr('Opções')) + '" aria-label="' + esc(tr('Ações para este registro')) + '">'
                  + '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="8" cy="13" r="1.6"/></svg>'
                + '</button>'
                + '<div class="tb-dropdown-menu" role="menu" hidden>'
                  + '<button type="button" class="tb-dropdown-item" role="menuitem" data-ficha-plano="' + idEsc + '">'
                    + '<i class="fi fi-rr-eye" aria-hidden="true"></i> ' + esc(tr('Visualizar detalhes'))
                  + '</button>'
                  + (podeEditar
                      ? '<button type="button" class="tb-dropdown-item" role="menuitem" data-acao-plano="' + idEsc + '">'
                        + '<i class="fi fi-rr-pencil" aria-hidden="true"></i> ' + esc(tr('Editar'))
                        + '</button>'
                      : '')
                  + (podeExcluir
                      ? '<button type="button" class="tb-dropdown-item tb-dropdown-item-danger" role="menuitem" data-excluir-plano="' + idEsc + '">'
                        + '<i class="fi fi-rr-trash" aria-hidden="true"></i> ' + esc(tr('Excluir'))
                        + '</button>'
                      : '')
                + '</div>'
              + '</div>'
            + '</td>'
            + '</tr>';
    }

    function renderTema(t) {
        const todas = planosDoTema(t).sort(ordemPlano);
        const planos = todas.filter(aplicaFiltros);
        const progresso = progressoTema(t) || 0;
        const expandido = estado.expandidos.has(t.id);
        const corpoId = 'pa-corpo-' + String(t.id).replace(/[^A-Za-z0-9_-]/g, '-');
        const progClass = progresso > 50 ? 'verde' : progresso >= 1 ? 'ambar' : '';

        const coordTxt = t.coordenador
            ? esc(tr('Coordenação: %{coord}', { coord: t.coordenador }))
            : esc(tr('Coordenação não designada'));
        const coordClasse = t.coordenador ? 'pa-tema-coord' : 'pa-tema-coord pa-tema-coord--vazio';
        const iesDoTema = [...new Set(todas.map(p => p.ies).filter(Boolean))];
        const iesTxt = iesDoTema.join(', ');
        const orcTema = orcamentoDoTema(t);
        const metasTema = metasDe(todas);
        const acoesTxt = todas.length === 1 ? tr('1 ação vinculada') : tr('%{n} ações vinculadas', { n: todas.length });
        const qProjetos = projetosDoTemaCount(t);

        const _odsMap = Object.fromEntries(ODS.map(o => [o.num, o.nome]));
        const odsColHtml = t.ods.length ? `
            <div class="pa-align-col">
                <span class="pa-align-col-label">${esc(tr('ODS Vinculados (%{n}):', { n: t.ods.length }))}</span>
                <ul class="pa-align-list">
                    ${t.ods.map(n => {
                        const nome = _odsMap[n] ? _odsMap[n] : '';
                        return `<li class="pa-align-list-item">${esc(nome ? tr('ODS %{n} – %{nome}', { n: String(n), nome }) : tr('ODS %{n}', { n: String(n) }))}</li>`;
                    }).join('')}
                </ul>
            </div>` : '';

        const _polMap = Object.fromEntries(POLITICAS.map(p => [p.sigla, p.nome]));
        const polColHtml = t.politicas.length ? `
            <div class="pa-align-col">
                <span class="pa-align-col-label">${esc(tr('Políticas Nacionais (%{n})', { n: t.politicas.length }))}</span>
                <ul class="pa-align-list">
                    ${t.politicas.map(s => {
                        const nome = _polMap[s] ? _polMap[s] : '';
                        return `<li class="pa-align-list-item">${esc(nome ? `${s} – ${nome}` : `– ${s}`)}</li>`;
                    }).join('')}
                </ul>
            </div>` : '';

        const objHtml = t.objetivos ? `
            <div class="pa2-objetivo">
                <span class="pa2-lbl">${esc(tr('Objetivo'))}</span>
                <p class="pa2-obj-txt">${esc(t.objetivos)}</p>
                ${t.objetivos.length > 320 ? `<button type="button" class="pa2-ler" data-ler-tudo>${esc(tr('ler tudo'))}</button>` : ''}
            </div>` : '';

        const metaPanelHtml = (t.ods.length || t.politicas.length || t.objetivos) ? `
            ${objHtml}
            ${(t.ods.length || t.politicas.length) ? `<div class="pa-align-grid pa2-align">
                ${odsColHtml}
                ${polColHtml}
            </div>` : ''}` : '';

        const planosHtml = (planos.length
            ? '<div class="pa2-tabela-wrap"><table class="pa2-tabela"><thead><tr>'
              + '<th scope="col" class="pa2-c-n">' + esc(tr('Nº')) + '</th><th scope="col">' + esc(tr('Ação')) + '</th><th scope="col" class="pa2-c-ies">' + esc(tr('IES')) + '</th>'
              + '<th scope="col" class="pa2-c-per">' + esc(tr('Período')) + '</th><th scope="col" class="pa2-c-ind">' + esc(tr('Indicadores')) + '</th>'
              + '<th scope="col" class="pa2-c-metas">' + esc(tr('Metas do 2º ano')) + '</th><th scope="col" class="pa2-c-abrir"><span class="gv-sr">' + esc(tr('Ações')) + '</span></th>'
              + '</tr></thead><tbody>' + planos.map(renderPlano).join('') + '</tbody></table></div>'
            : `<div class="pa-vazio pa-vazio--pad">${esc(todas.length ? tr('Nenhuma ação corresponde aos filtros selecionados.') : tr('Nenhuma ação cadastrada neste tema.'))}</div>`);

        const iesBadgesHtml = (t.ies_participantes || []).map(sigla =>
            `<span class="pa-ies-badge ${sigla === 'UFG' ? 'pa-ies-badge--coord' : ''}">${esc(sigla)}${sigla === 'UFG' ? ' ' + esc(tr('(Coord.)')) : ''}</span>`
        ).join('');

        return `
            <div class="pa-tema${expandido ? ' expandido' : ''}" data-tema="${esc(t.id)}">
                <div class="pa-tema-head">
                    <button type="button" class="pa-tema-toggle" data-role="toggle"
                            aria-expanded="${expandido ? 'true' : 'false'}"
                            aria-controls="${corpoId}">
                        <div class="pa-tema-titulo-row">
                            <span class="pa-tema-titulo">${esc(t.nome)}</span>
                        </div>
                        <div class="pa-tema-coord-row">
                            <span class="${coordClasse}">${coordTxt}</span>
                        </div>
                    </button>

                    <span class="pa2-col pa2-col-acoes${todas.length ? '' : ' pa2-col--vazio'}"><span class="pa2-col-k">${esc(tr('Ações'))}</span><span class="pa2-col-v">${todas.length}</span></span>
                    <span class="pa2-col${iesTxt ? '' : ' pa2-col--vazio'}"><span class="pa2-col-k">${esc(tr('IES'))}</span><span class="pa2-col-v">${esc(iesTxt || '—')}</span></span>
                    <span class="pa2-col pa2-col-orc${orcTema ? '' : ' pa2-col--vazio'}"><span class="pa2-col-k">${esc(tr('Orçamento'))}</span><span class="pa2-col-v">${esc(curtaMoeda(orcTema))}</span></span>
                    <span class="pa2-col${metasTema.q ? '' : ' pa2-col--vazio'}"><span class="pa2-col-k">${esc(tr('Metas do 2º ano'))}</span>${barraMetas(metasTema.at, metasTema.q)}</span>

                    ${acoesDoTemaHTML(t)}

                    <button type="button" class="pa-tema-caret" data-role="toggle"
                            aria-expanded="${expandido ? 'true' : 'false'}"
                            aria-controls="${corpoId}"
                            aria-label="${esc(expandido ? tr('Recolher o tema %{nome}', { nome: t.nome }) : tr('Abrir o tema %{nome}', { nome: t.nome }))}">
                        <i class="fi fi-rr-angle-down" aria-hidden="true"></i>
                    </button>
                </div>

                <div class="pa-tema-corpo" id="${corpoId}">
                    <!-- Header de Metadados e Alinhamento: ODS azuis, Políticas beges e IES com wrap -->
                    ${metaPanelHtml}

                    <!-- Sub-Navegação por Abas Internas do Tema -->
                    <div class="pa-tema-subnav">
                        <div class="pa-tema-tabs" role="tablist">
                            <button type="button" class="pa-tema-tab pa-tema-tab--active"
                                    role="tab" aria-selected="true"
                                    data-tema-id="${esc(t.id)}" data-target="tab-acoes-${esc(t.id)}">
                                ${esc(tr('Ações'))} <span class="pa-tab-count">· ${planos.length}</span>
                            </button>
                            <button type="button" class="pa-tema-tab"
                                    role="tab" aria-selected="false"
                                    data-tema-id="${esc(t.id)}" data-target="tab-projetos-${esc(t.id)}">
                                ${esc(tr('Projetos de pesquisa'))} <span class="pa-tab-count">· ${qProjetos}</span>
                            </button>
                        </div>
                    </div>

                    <!-- Conteúdo da Aba 1: Ações da Rede (Cards Compactos) -->
                    <div class="pa-tema-tab-painel pa-tab-painel--acoes active" id="tab-acoes-${esc(t.id)}" role="tabpanel">
                        <div class="pa-planos">${planosHtml}</div>
                    </div>

                    <!-- Conteúdo da Aba 2: Projetos de Pesquisa & Metas dos PPGs -->
                    <div class="pa-tema-tab-painel pa-tab-painel--projetos is-hidden" id="tab-projetos-${esc(t.id)}" role="tabpanel">
                        ${projetosDoTemaHTML(t)}
                    </div>

                </div>
            </div>
        `;
    }

    function acoesDoTemaHTML(t) {
        if (!podeEditarTema(t)) return '';
        return '<div class="pa-tema-acoes">'
            + '<button type="button" class="pa-tema-acao-menu" data-acao="editar"'
            + ' title="' + esc(tr('Editar tema')) + '" aria-label="' + esc(tr('Editar o tema %{nome}', { nome: t.nome })) + '">'
            + '<i class="fi fi-rr-pencil" aria-hidden="true"></i>'
            + '</button>'
            + '</div>';
    }

    function abrirModalFormGlobal(tipo) {
        const campoTema = {
            nome: 'tema',
            label: tr('Tema Estratégico'),
            tipo: 'select',
            obrigatorio: true,
            placeholder: tr('Selecione o tema…'),
            opcoes: estado.temas.map(t => ({
                valor: t.nome,
                label: tr('Tema %{num}: %{nome}', { num: t.numero === null ? '—' : t.numero, nome: t.nome }),
            })),
        };
        if (tipo === 'plano') {
            const redeAcao = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
                || (window.CGT && window.CGT.REDE) || '';
            const paramsAcao = new URLSearchParams();
            if (redeAcao) paramsAcao.set('rede', redeAcao);
            paramsAcao.set('colecao', 'planos');
            paramsAcao.set('retorno', window.location.pathname + window.location.search + window.location.hash);
            window.location.href = '/redes/cadastro.html?' + paramsAcao.toString();
        } else if (tipo === 'projeto') {
            const redeProj = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
                || (window.CGT && window.CGT.REDE) || '';
            const paramsProj = new URLSearchParams();
            if (redeProj) paramsProj.set('rede', redeProj);
            paramsProj.set('colecao', 'projetos');
            paramsProj.set('retorno', window.location.pathname + window.location.search + window.location.hash);
            window.location.href = '/redes/cadastro.html?' + paramsProj.toString();
        }
    }

    let _paTopbarInjected = false;

    function renderHeaderAcoes() {
        if (_paTopbarInjected || !estado.carregado || !estado.temas.length) return;

        const podePlano   = estado.temas.some(t => podeCadastrarPlano(t));
        const podeProjeto = estado.temas.some(t => podeCadastrarProjeto(t));
        if (!podePlano && !podeProjeto) return;

        _paTopbarInjected = true;

        const acoes = document.querySelector('.cgt-topbar-acoes');
        if (!acoes) return;

        const wrap = document.createElement('details');
        wrap.className = 'dm-cad-menu';
        wrap.id = 'pa-topbar-cad-menu';
        wrap.innerHTML =
            '<summary class="dm-btn-cadastrar-topbar dm-cad-menu-btn" title="' + esc(tr('Cadastrar')) + '">'
            + '<i class="fi fi-rr-plus" aria-hidden="true"></i>'
            + '<span>' + esc(tr('Cadastrar')) + '</span>'
            + '<i class="fi fi-rr-angle-small-down tb-export-seta" aria-hidden="true"></i>'
            + '</summary>'
            + '<div class="dm-cad-menu-lista" role="menu">'
            + (podePlano
                ? '<button type="button" class="dm-cad-menu-item" id="pa-topbar-nova-acao" role="menuitem">'
                  + '<i class="fi fi-rr-bookmark" aria-hidden="true"></i> ' + esc(tr('Nova Ação'))
                  + '</button>'
                : '')
            + (podeProjeto
                ? '<button type="button" class="dm-cad-menu-item" id="pa-topbar-novo-projeto" role="menuitem">'
                  + '<i class="fi fi-rr-flask" aria-hidden="true"></i> ' + esc(tr('Novo Projeto de Pesquisa'))
                  + '</button>'
                : '')
            + '</div>';

        acoes.insertBefore(wrap, acoes.firstChild);

        wrap.querySelector('#pa-topbar-nova-acao')?.addEventListener('click', e => {
            e.stopPropagation();
            wrap.removeAttribute('open');
            abrirModalFormGlobal('plano');
        });
        wrap.querySelector('#pa-topbar-novo-projeto')?.addEventListener('click', e => {
            e.stopPropagation();
            wrap.removeAttribute('open');
            abrirModalFormGlobal('projeto');
        });

        document.addEventListener('click', e => {
            if (wrap.open && !wrap.contains(e.target)) wrap.removeAttribute('open');
        });
    }

    function podeGravarNoTema(colecao, chave, nomeDoTema) {
        if (!estado.sessao) return true;
        if (!window.CGT || !window.CGT.escopoDeEscrita) return false;
        const escopo = window.CGT.escopoDeEscrita(colecao, estado.sessao);
        if (!escopo) return false;

        return escopo[chave] === undefined || escopo[chave] === nomeDoTema;
    }

    function podeCadastrarProjeto(t) {
        return podeGravarNoTema('projetos', 'tema', t.nome);
    }

    function podeCadastrarPlano(t) {
        if (estado.sessao && estado.sessao.papel === 'responsavel_plano_acao' && !estado.sessao.plataforma) {
            return false;
        }
        return podeGravarNoTema('planos', 'tema', t.nome);
    }

    function podeEditarPlano(pl) {
        if (estado.sessao && estado.sessao.papel === 'responsavel_plano_acao' && !estado.sessao.plataforma) {
            const resp = String((pl && pl.responsavel) || '').trim().toLowerCase();
            const respEmail = String((pl && (pl.responsavel_email || (pl.bruto && pl.bruto.responsavel_email))) || '').trim().toLowerCase();
            const email = String(estado.sessao.email || '').trim().toLowerCase();
            const nome = String(estado.sessao.nome || '').trim().toLowerCase();
            return Boolean(
                (email && respEmail && email === respEmail)
                || (email && resp.indexOf(email) >= 0)
                || (nome && resp.indexOf(nome) >= 0)
                || (estado.sessao.simulacao_ativa && !resp && !respEmail)
            );
        }
        return podeGravarNoTema('planos', 'tema', pl.tema);
    }

    function podeExcluirPlano(pl) {
        if (estado.sessao && estado.sessao.papel === 'responsavel_plano_acao' && !estado.sessao.plataforma) {
            return false;
        }
        return podeGravarNoTema('planos', 'tema', pl.tema);
    }

    const _projCache = {};

    function projetosDoTemaHTML(t) {
        const custom = (estado.projetos || []).filter(p => p.tema === t.nome);
        const todosProjetos = custom;

        const listaHtml = todosProjetos.map((proj, idx) => {
            const key = 'proj-' + (t.numero || 0) + '-' + idx;
            _projCache[key] = proj;
            const nome = esc(proj.nome || proj.titulo || tr('Projeto de Pesquisa'));
            return `
                <button type="button" class="pa-lista-row" data-detalhe-projeto="${key}">
                    <span class="pa-lista-titulo">${nome}</span>
                    <i class="fi fi-rr-angle-right pa-lista-seta" aria-hidden="true"></i>
                </button>`;
        }).join('');

        return `<div class="pa-projetos-lista pa-lista-grupo">${todosProjetos.length ? listaHtml : `<div class="pa-vazio pa-vazio--pad">${esc(tr('Nenhum projeto cadastrado neste tema.'))}</div>`}</div>`;
    }

    function abrirDetalheProjeto(key) {
        const proj = _projCache[key];
        if (!proj || !proj.id) return;
        const rede = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
            || (window.CGT && window.CGT.REDE) || '';
        const params = new URLSearchParams();
        if (rede) params.set('rede', rede);
        params.set('colecao', 'projetos');
        params.set('id', String(proj.id));
        if (proj.tema) params.set('tema', proj.tema);
        params.set('modo', 'visualizar');
        params.set('retorno', window.location.pathname + window.location.search + window.location.hash);
        window.location.href = '/redes/cadastro.html?' + params.toString();
    }

    let modalJustIniciado = false;
    function configurarModalJustificativa() {
        const modal = document.getElementById('modal-justificativa');
        if (!modal) return;

        const elTipo = document.getElementById('modal-just-tipo');
        const elTitulo = document.getElementById('modal-just-titulo');
        const elMeta = document.getElementById('modal-just-meta');
        const elTexto = document.getElementById('modal-just-texto');
        const wrapNaoExec = document.getElementById('modal-just-nao-exec-wrap');
        const elNaoExec = document.getElementById('modal-just-nao-exec');

        function fecharModal() {
            modal.hidden = true;
            document.body.style.overflow = '';
        }

        if (!modalJustIniciado) {
            modalJustIniciado = true;
            document.getElementById('modal-just-fechar')?.addEventListener('click', fecharModal);
            document.getElementById('modal-just-btn-ok')?.addEventListener('click', fecharModal);
            modal.addEventListener('click', (e) => {
                if (e.target === modal) fecharModal();
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && !modal.hidden) fecharModal();
            });
        }

        document.querySelectorAll('[data-acao-modal="justificativa"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (elTipo) elTipo.textContent = btn.dataset.tipo || tr('PESQUISA');
                if (elTitulo) elTitulo.textContent = btn.dataset.titulo || tr('Justificativa da Ação');
                if (elMeta) {
                    elMeta.innerHTML = tr('IES Responsável: <strong>%{ies}</strong> · Responsável: <strong>%{resp}</strong> · Parceiro: <strong>%{parc}</strong>', {
                        ies: esc(btn.dataset.ies || 'UFG'),
                        resp: esc(btn.dataset.responsavel || '—'),
                        parc: esc(btn.dataset.parceiro || '—'),
                    });
                }
                if (elTexto) elTexto.textContent = btn.dataset.justificativa || '';
                if (wrapNaoExec && elNaoExec) {
                    const naoExec = btn.dataset.naoExecucao;
                    if (naoExec) {
                        wrapNaoExec.classList.remove('is-hidden');
                        elNaoExec.textContent = naoExec;
                    } else {
                        wrapNaoExec.classList.add('is-hidden');
                    }
                }
                modal.hidden = false;
                document.body.style.overflow = 'hidden';
                document.getElementById('modal-just-btn-ok')?.focus();
            });
        });
    }

    function renderTemas() {
        atualizarBotaoFiltros();
        const host = document.getElementById('pa-temas-host');
        if (!host) return;

        if (!estado.carregado) {
            carregando(host, tr('Carregando temas…'));
            return;
        }

        if (!estado.temas.length) {
            const baseRede = (window.CGT_ROTAS && window.CGT_ROTAS.base) ? window.CGT_ROTAS.base() : '/';
            host.innerHTML = '<div class="cgt-vazio">'
                + '<i class="fi fi-rr-flag" aria-hidden="true"></i>'
                + '<strong>' + esc(tr('Nenhum tema estratégico cadastrado.')) + '</strong>'
                + '<span>' + tr('O Plano de Ação é organizado por Temas Estratégicos. Cadastre os temas da rede em <b>Estrutura da Rede</b> para começar a lançar ações.') + '</span>'
                + '<a class="tb-btn tb-btn-primario mt-10" href="' + baseRede + 'estrutura/">'
                + '<i class="fi fi-rr-plus" aria-hidden="true"></i> ' + esc(tr('Cadastrar Temas na Estrutura da Rede')) + '</a>'
                + '</div>';
            return;
        }

        let temasParaRender = estado.temas;
        if (estado.filtros.tema) {
            temasParaRender = estado.temas.filter(t =>
                String(t.id) === String(estado.filtros.tema) ||
                String(t.numero) === String(estado.filtros.tema) ||
                t.nome.toLowerCase().includes(estado.filtros.tema.toLowerCase())
            );
        }

        if (!temasParaRender.length) {
            host.innerHTML = '<div class="pa-vazio pa-vazio--centro">' + esc(tr('Nenhum tema estratégico corresponde aos filtros selecionados.')) + '</div>';
            return;
        }

        host.innerHTML = temasParaRender.map(renderTema).join('');

        host.querySelectorAll('.pa-tema-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                e.stopPropagation();
                const card = tab.closest('.pa-tema');
                if (!card) return;
                const targetId = tab.dataset.target;
                card.querySelectorAll('.pa-tema-tab').forEach(t => {
                    const atv = t === tab;
                    t.classList.toggle('pa-tema-tab--active', atv);
                    t.setAttribute('aria-selected', atv ? 'true' : 'false');
                });
                card.querySelectorAll('.pa-tema-tab-painel').forEach(p => {
                    if (p.id === targetId) {
                        p.classList.remove('is-hidden');
                        p.classList.add('active');
                    } else {
                        p.classList.add('is-hidden');
                        p.classList.remove('active');
                    }
                });
            });
        });

        configurarModalJustificativa();

        host.querySelectorAll('[data-role="toggle"]').forEach(head => {
            head.addEventListener('click', () => alternarTema(head.closest('.pa-tema')));
        });

        host.querySelectorAll('[data-acao]').forEach(btn => {
            btn.addEventListener('click', () => abrirPainelDoTema(btn));
        });

        host.querySelectorAll('[data-acao-plano]').forEach(btn => {
            btn.addEventListener('click', () => {
                fecharMenusAcoes();
                abrirPainelDaAcao(btn);
            });
        });

        host.querySelectorAll('[data-excluir-plano]').forEach(btn => {
            btn.addEventListener('click', () => {
                fecharMenusAcoes();
                abrirModalExcluir(btn.dataset.excluirPlano);
            });
        });

        host.querySelectorAll('[data-ficha-plano]').forEach(btn => {
            btn.addEventListener('click', () => {
                fecharMenusAcoes();
                window.PA_FICHA.abrir(btn.dataset.fichaPlano);
            });
        });

        configurarMenusAcoes(host);
        configurarModalExcluir();

        host.querySelectorAll('[data-ler-tudo]').forEach(btn => {
            btn.addEventListener('click', () => {
                const box = btn.closest('.pa2-objetivo');
                const aberto = box.classList.toggle('pa2-objetivo--aberto');
                btn.textContent = aberto ? tr('mostrar menos') : tr('ler tudo');
            });
        });

        host.querySelectorAll('[data-detalhe-projeto]').forEach(btn => {
            btn.addEventListener('click', () => abrirDetalheProjeto(btn.dataset.detalheProjeto));
        });
    }

    let _paMenusGlobaisOk = false;
    function fecharMenusAcoes() {
        const host = document.getElementById('pa-temas-host');
        if (!host) return;
        host.querySelectorAll('.tb-dropdown-menu:not([hidden])').forEach(m => {
            m.hidden = true;
            const trBtn = m.closest('.tb-dropdown-wrap') && m.closest('.tb-dropdown-wrap').querySelector('[data-tb-dropdown-trigger]');
            if (trBtn) trBtn.setAttribute('aria-expanded', 'false');
        });
    }

    function configurarMenusAcoes(host) {
        host.querySelectorAll('[data-tb-dropdown-trigger]').forEach(btn => {
            btn.addEventListener('click', ev => {
                ev.stopPropagation();
                const wrap = btn.closest('.tb-dropdown-wrap');
                const menu = wrap && wrap.querySelector('.tb-dropdown-menu');
                if (!menu) return;
                const abrindo = menu.hidden;
                fecharMenusAcoes();
                if (abrindo) {
                    menu.hidden = false;
                    btn.setAttribute('aria-expanded', 'true');
                    const rect = btn.getBoundingClientRect();
                    const menuH = 130;
                    const sobraBaixo = window.innerHeight - rect.bottom;
                    menu.style.position = 'fixed';
                    if (sobraBaixo < menuH && rect.top > menuH) {
                        menu.style.top = 'auto';
                        menu.style.bottom = (window.innerHeight - rect.top + 4) + 'px';
                    } else {
                        menu.style.bottom = 'auto';
                        menu.style.top = (rect.bottom + 4) + 'px';
                    }
                    menu.style.right = (window.innerWidth - rect.right) + 'px';
                    menu.style.left = 'auto';
                    menu.style.zIndex = '9999';
                }
            });
        });

        if (_paMenusGlobaisOk) return;
        _paMenusGlobaisOk = true;
        document.addEventListener('click', ev => {
            if (!ev.target.closest('#pa-temas-host .tb-dropdown-wrap')) fecharMenusAcoes();
        });
        window.addEventListener('scroll', fecharMenusAcoes, true);
        document.addEventListener('keydown', ev => {
            if (ev.key === 'Escape') fecharMenusAcoes();
        });
    }

    let _modalExcluirOk = false;
    let _planoExcluirId = null;

    function fecharModalExcluir() {
        const modal = document.getElementById('pa-modal-excluir');
        if (!modal) return;
        modal.hidden = true;
        document.body.style.overflow = '';
        _planoExcluirId = null;
    }

    function configurarModalExcluir() {
        if (_modalExcluirOk) return;
        const modal = document.getElementById('pa-modal-excluir');
        if (!modal) return;
        _modalExcluirOk = true;

        const btnCancelar = document.getElementById('pa-excluir-cancelar');
        const btnConfirmar = document.getElementById('pa-excluir-confirmar');

        btnCancelar?.addEventListener('click', fecharModalExcluir);
        modal.addEventListener('click', ev => {
            if (ev.target === modal) fecharModalExcluir();
        });
        document.addEventListener('keydown', ev => {
            if (ev.key === 'Escape' && !modal.hidden) fecharModalExcluir();
        });

        btnConfirmar?.addEventListener('click', async () => {
            if (!_planoExcluirId) return;
            const idAlvo = _planoExcluirId;
            btnConfirmar.disabled = true;
            try {
                const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede && window.CGT_ROTAS.rede())
                    || (window.CGT && window.CGT.REDE) || '';
                const token = localStorage.getItem('cgt_token');
                const res = await fetch('/api/planejamento/' + encodeURIComponent(rede) + '/planos/' + encodeURIComponent(idAlvo), {
                    method: 'DELETE',
                    headers: token ? { Authorization: 'Bearer ' + token } : {},
                });
                if (!res.ok) {
                    const j = await res.json().catch(() => ({}));
                    throw new Error(typeof j.detail === 'string' ? j.detail : tr('Não foi possível excluir a ação. Tente novamente.'));
                }
                estado.planos = estado.planos.filter(x => x.id !== idAlvo);
                fecharModalExcluir();
                if (window.CGT_FORM && window.CGT_FORM.toast) window.CGT_FORM.toast(tr('Ação excluída.'));
                renderAll();
            } catch (err) {
                const msgErro = (err && err.message) || tr('Não foi possível excluir a ação. Tente novamente.');
                if (window.CGT_FORM && window.CGT_FORM.toast) {
                    window.CGT_FORM.toast(msgErro, 'erro');
                } else {
                    window.alert(msgErro);
                }
            } finally {
                btnConfirmar.disabled = false;
            }
        });
    }

    function abrirModalExcluir(planoId) {
        const pl = estado.planos.find(x => x.id === planoId);
        const modal = document.getElementById('pa-modal-excluir');
        const msg = document.getElementById('pa-excluir-msg');
        if (!pl || !modal || !msg) return;
        if (!podeExcluirPlano(pl)) return;
        _planoExcluirId = pl.id;
        const nInd = indicadoresDe(pl).length;
        const resumo = nInd > 0
            ? tr('Você está prestes a excluir a ação <strong>%{titulo}</strong> e seus <strong>%{n}</strong> indicador(es) &amp; meta(s) associados.', { titulo: esc(pl.titulo), n: nInd })
            : tr('Você está prestes a excluir a ação <strong>%{titulo}</strong> e seus indicadores &amp; metas associados.', { titulo: esc(pl.titulo) });
        msg.innerHTML = '<p>' + resumo + '</p>'
            + '<p class="pa-excluir-aviso">' + esc(tr('Esta operação não pode ser desfeita.')) + '</p>';
        modal.hidden = false;
        document.body.style.overflow = 'hidden';
        document.getElementById('pa-excluir-cancelar')?.focus();
    }

    function abrirPainelDaAcao(btn) {
        const planoId = btn.dataset.acaoPlano;
        const pl = estado.planos.find(x => x.id === planoId);
        if (!pl) return;
        const redeAcaoEd = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
            || (window.CGT && window.CGT.REDE) || '';
        const paramsAcaoEd = new URLSearchParams();
        if (redeAcaoEd) paramsAcaoEd.set('rede', redeAcaoEd);
        paramsAcaoEd.set('colecao', 'planos');
        paramsAcaoEd.set('id', String(pl.id));
        if (pl.tema) paramsAcaoEd.set('tema', pl.tema);
        paramsAcaoEd.set('retorno', window.location.pathname + window.location.search + window.location.hash);
        window.location.href = '/redes/cadastro.html?' + paramsAcaoEd.toString();
    }

    function alternarTema(card, forcarAberto) {
        if (!card) return false;
        const id = card.dataset.tema;
        const aberto = forcarAberto === true
            ? true
            : !card.classList.contains('expandido');
        if (aberto) estado.expandidos.add(id); else estado.expandidos.delete(id);
        card.classList.toggle('expandido', aberto);
        card.querySelectorAll('[data-role="toggle"]').forEach(b => {
            b.setAttribute('aria-expanded', aberto ? 'true' : 'false');
        });
        const caret = card.querySelector('.pa-tema-caret');
        if (caret) {
            const nome = (card.querySelector('.pa-tema-titulo') || {}).textContent || tr('tema');
            caret.setAttribute('aria-label',
                aberto ? tr('Recolher o tema %{nome}', { nome }) : tr('Abrir o tema %{nome}', { nome }));
        }
        return aberto;
    }

    function abrirPainelDoTema(btn) {
        const card = btn.closest('.pa-tema');
        if (!card) return;

        alternarTema(card, true);

        const acao = btn.dataset.acao;
        const temaId = card.dataset.tema;
        const t = estado.temas.find(x => String(x.id) === String(temaId));
        if (!t) return;

        if (acao === 'plano') {
            const tabAcoes = card.querySelector('.pa-tema-tab[data-target^="tab-acoes-"]');
            if (tabAcoes) tabAcoes.click();
            const redeAcao = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
                || (window.CGT && window.CGT.REDE) || '';
            const paramsAcao = new URLSearchParams();
            if (redeAcao) paramsAcao.set('rede', redeAcao);
            paramsAcao.set('colecao', 'planos');
            paramsAcao.set('tema_id', String(t.id || ''));
            paramsAcao.set('tema', t.nome);
            paramsAcao.set('retorno', window.location.pathname + window.location.search + window.location.hash);
            window.location.href = '/redes/cadastro.html?' + paramsAcao.toString();
        } else if (acao === 'projeto') {
            const tabProj = card.querySelector('.pa-tema-tab[data-target^="tab-projetos-"]');
            if (tabProj) tabProj.click();
            const redeProj = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
                || (window.CGT && window.CGT.REDE) || '';
            const paramsProj = new URLSearchParams();
            if (redeProj) paramsProj.set('rede', redeProj);
            paramsProj.set('colecao', 'projetos');
            paramsProj.set('tema_id', String(t.id || ''));
            paramsProj.set('tema', t.nome);
            paramsProj.set('retorno', window.location.pathname + window.location.search + window.location.hash);
            window.location.href = '/redes/cadastro.html?' + paramsProj.toString();
        } else if (acao === 'editar') {
            const redeTema = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
                || (window.CGT && window.CGT.REDE) || '';
            const paramsTema = new URLSearchParams();
            if (redeTema) paramsTema.set('rede', redeTema);
            paramsTema.set('colecao', 'temas');
            paramsTema.set('id', String(t.id || t.nome));
            paramsTema.set('retorno', window.location.pathname + window.location.search + window.location.hash);
            window.location.href = '/redes/cadastro.html?' + paramsTema.toString();
        }
    }

    window.PA_FICHA = (function () {
        let atual = null;
        let sujo = false;

        function overlay() {
            let el = document.getElementById('pa-ficha');
            if (el) return el;
            el = document.createElement('div');
            el.id = 'pa-ficha';
            el.className = 'pa2-ficha';
            el.hidden = true;
            el.setAttribute('role', 'dialog');
            el.setAttribute('aria-modal', 'true');
            el.setAttribute('aria-labelledby', 'pa-ficha-tit');
            el.innerHTML = '<div class="pa2-ficha-barra">'
                + '<button type="button" class="gv-btn" data-f="fechar">✕ ' + esc(tr('Fechar')) + '</button>'
                + '<span class="pa2-ficha-onde" id="pa-ficha-onde"></span>'
                + '<span class="pa2-ficha-esp"></span>'
                + '<button type="button" class="gv-btn" data-f="ant" aria-label="' + esc(tr('Ação anterior')) + '">‹ ' + esc(tr('Anterior')) + '</button>'
                + '<button type="button" class="gv-btn" data-f="prox" aria-label="' + esc(tr('Próxima ação')) + '">' + esc(tr('Próxima')) + ' ›</button>'
                + '<span class="pa2-ficha-sep" aria-hidden="true"></span>'
                + '<button type="button" class="gv-btn" data-f="imprimir">' + esc(tr('Imprimir / PDF')) + '</button>'
                + '<button type="button" class="gv-btn" data-f="editar">' + esc(tr('Editar ação')) + '</button>'
                + '<button type="button" class="gv-btn gv-btn--primario" data-f="salvar" disabled>' + esc(tr('Salvar situação atual')) + '</button>'
                + '</div>'
                + '<div class="pa2-ficha-palco"><article class="pa2-folha" id="pa-ficha-folha"></article></div>';
            document.body.appendChild(el);
            el.addEventListener('click', ev => {
                const b = ev.target.closest('[data-f]');
                if (!b) return;
                const f = b.dataset.f;
                if (f === 'fechar') fechar();
                else if (f === 'ant') mover(-1);
                else if (f === 'prox') mover(1);
                else if (f === 'imprimir') imprimir();
                else if (f === 'salvar') salvar();
                else if (f === 'editar') {
                    const pl = estado.planos.find(x => x.id === atual);
                    if (pl) abrirPainelDaAcao({ dataset: { acaoPlano: pl.id } });
                }
            });
            el.addEventListener('input', ev => {
                if (!ev.target.matches('[data-ind]')) return;
                sujo = true;
                el.querySelector('[data-f="salvar"]').disabled = false;
            });
            document.addEventListener('keydown', ev => {
                if (ev.key === 'Escape' && !el.hidden) fechar();
            });
            return el;
        }

        function irmas(pl) {
            return planosDoTema({ nome: pl.tema }).filter(aplicaFiltros).sort(ordemPlano);
        }

        function confirmaDescartar() {
            return !sujo || window.confirm(tr('Há alterações na situação atual que não foram salvas. Descartar?'));
        }

        function render() {
            const pl = estado.planos.find(x => x.id === atual);
            const el = overlay();
            if (!pl) return;
            const tema = estado.temas.find(t => t.nome === pl.tema) || { nome: pl.tema, numero: null, coordenador: '' };
            const lista = irmas(pl);
            const pos = lista.findIndex(x => x.id === pl.id);
            const inds = indicadoresDe(pl);
            const m = metasDe([pl]);
            const per = [mesAno(pl.data_inicio), mesAno(pl.data_fim)].filter(Boolean).join(' – ');
            const sit = STATUS_LABEL[pl.status] || (pl.status ? pl.status.replace(/_/g, ' ') : '—');
            const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede && window.CGT_ROTAS.rede()) || '';
            document.getElementById('pa-ficha-onde').innerHTML = esc(tr('Tema %{n} · %{nome}', { n: tema.numero === null ? '—' : tema.numero, nome: tema.nome }))
                + ' <span aria-hidden="true">/</span> <strong>' + esc(tr('Ação %{pos} de %{total}', { pos: pos + 1, total: lista.length })) + '</strong>';
            el.querySelector('[data-f="ant"]').disabled = pos <= 0;
            el.querySelector('[data-f="prox"]').disabled = pos < 0 || pos >= lista.length - 1;
            el.querySelector('[data-f="editar"]').hidden = !podeEditarPlano(pl);
            el.querySelector('[data-f="salvar"]').hidden = !podeEditarPlano(pl);
            el.querySelector('[data-f="salvar"]').disabled = true;
            sujo = false;

            const linhas = inds.map((i, k) => {
                const at = metaAtingida(i, false);
                return '<tr>'
                    + '<th scope="row">' + esc(i.nome || '—') + '</th>'
                    + '<td class="pa2-mut">' + esc(i.qualitativo ? tr('Qualitativo') : tr('Quantitativo')) + '</td>'
                    + '<td class="pa2-num"><input class="pa2-campo" data-ind="' + k + '" value="' + esc(i.atual == null ? '' : String(i.atual)) + '"'
                    + (i.qualitativo ? '' : ' inputmode="decimal"')
                    + ' aria-label="' + esc(tr('Situação atual: %{nome}', { nome: i.nome || '' })) + '"' + (podeEditarPlano(pl) ? '' : ' readonly') + '></td>'
                    + '<td class="pa2-num">' + (at === true ? '<span class="gv-dot gv-dot--ok" title="' + esc(tr('meta atingida')) + '"></span> ' : '') + esc(i.meta2 == null ? '—' : String(i.meta2)) + '</td>'
                    + '<td class="pa2-num">' + esc(i.metaFinal == null ? '—' : String(i.metaFinal)) + '</td>'
                    + '</tr>';
            }).join('');

            document.getElementById('pa-ficha-folha').innerHTML = ''
                + '<header class="pa2-folha-cab">'
                  + '<div class="pa2-folha-topo"><span class="pa2-lbl">'
                  + esc(pl.numero !== null
                      ? tr('Plano de Ação · Tema %{t} · Ação %{a}', { t: tema.numero === null ? '—' : tema.numero, a: pl.numero })
                      : tr('Plano de Ação · Tema %{t}', { t: tema.numero === null ? '—' : tema.numero }))
                  + '</span>'
                  + '<span class="pa2-mut">' + esc(tr('Rede %{rede} · Edital CAPES 13/2025', { rede: rede.toUpperCase() })) + '</span></div>'
                  + '<h1 id="pa-ficha-tit">' + esc(pl.titulo) + '</h1>'
                  + '<p class="pa2-mut">' + esc(tema.nome) + (tema.coordenador ? ' · ' + esc(tr('Coordenação do tema: %{c}', { c: tema.coordenador })) : '') + '</p>'
                + '</header>'
                + '<dl class="pa2-folha-dados">'
                  + '<div><dt class="pa2-lbl">' + esc(tr('IES')) + '</dt><dd><strong>' + esc(pl.ies || '—') + '</strong></dd></div>'
                  + '<div><dt class="pa2-lbl">' + esc(tr('Período')) + '</dt><dd>' + esc(per || '—') + '</dd></div>'
                  + '<div><dt class="pa2-lbl">' + esc(tr('Situação')) + '</dt><dd>' + esc(sit) + '</dd></div>'
                  + '<div><dt class="pa2-lbl">' + esc(tr('Responsável')) + '</dt><dd>' + esc(pl.responsavel_email ? (pl.responsavel ? `${pl.responsavel} (${pl.responsavel_email})` : pl.responsavel_email) : (pl.responsavel || '—')) + '</dd></div>'
                  + '<div><dt class="pa2-lbl">' + esc(tr('Reduz assimetrias')) + '</dt><dd>' + esc(pl.reduz_assimetrias ? tr('Sim') : tr('Não')) + '</dd></div>'
                + '</dl>'
                + '<section><h2 class="pa2-lbl">' + esc(tr('Descrição')) + '</h2>'
                  + (pl.descricao ? '<p class="pa2-folha-desc">' + esc(pl.descricao) + '</p>' : '<p class="pa2-mut">' + esc(tr('Sem descrição cadastrada.')) + '</p>')
                + '</section>'
                + (pl.justificativa_nao_execucao
                    ? '<section><h2 class="pa2-lbl">' + esc(tr('Justificativa de não execução')) + '</h2><p class="pa2-folha-desc">' + esc(pl.justificativa_nao_execucao) + '</p></section>'
                    : '')
                + '<section>'
                  + '<div class="pa2-folha-ind-cab"><h2 class="pa2-lbl">' + esc(tr('Indicadores e metas · %{n}', { n: inds.length })) + '</h2>'
                  + (m.q ? '<span class="pa2-mut">' + tr('Metas do 2º ano atingidas: <strong>%{at} de %{q}</strong>', { at: m.at, q: m.q }) + '</span>' : '') + '</div>'
                  + (inds.length
                      ? '<table class="pa2-folha-tab"><thead><tr><th scope="col">' + esc(tr('Indicador')) + '</th><th scope="col">' + esc(tr('Tipo')) + '</th>'
                        + '<th scope="col" class="pa2-num">' + esc(tr('Situação atual')) + '</th><th scope="col" class="pa2-num">' + esc(tr('Meta 2º ano')) + '</th>'
                        + '<th scope="col" class="pa2-num">' + esc(tr('Meta final')) + '</th></tr></thead><tbody>' + linhas + '</tbody></table>'
                        + '<p class="pa2-mut pa2-folha-nota">' + esc(tr('Só a situação atual se edita nesta ficha. Indicador e metas mudam em "Editar ação".')) + '</p>'
                      : '<p class="pa2-mut">' + esc(tr('Nenhum indicador cadastrado.')) + '</p>')
                + '</section>'
                + '<p class="pa2-erro" id="pa-ficha-erro" role="alert" hidden></p>';
            el.querySelector('.pa2-ficha-palco').scrollTop = 0;
        }

        function abrir(id) {
            atual = id;
            const el = overlay();
            render();
            el.hidden = false;
            document.body.style.overflow = 'hidden';
            el.querySelector('[data-f="fechar"]').focus();
        }

        function fechar() {
            if (!confirmaDescartar()) return;
            const el = overlay();
            el.hidden = true;
            document.body.style.overflow = '';
            const volta = document.querySelector('[data-ficha-plano="' + CSS.escape(atual || '') + '"]');
            atual = null;
            sujo = false;
            if (volta) volta.focus();
        }

        function mover(d) {
            if (!confirmaDescartar()) return;
            const pl = estado.planos.find(x => x.id === atual);
            if (!pl) return;
            const lista = irmas(pl);
            const pos = lista.findIndex(x => x.id === pl.id);
            const alvo = lista[pos + d];
            if (alvo) { atual = alvo.id; render(); }
        }

        function imprimir() {
            document.body.classList.add('pa2-imprimindo');
            window.print();
            setTimeout(() => document.body.classList.remove('pa2-imprimindo'), 300);
        }

        async function salvar() {
            const pl = estado.planos.find(x => x.id === atual);
            const el = overlay();
            if (!pl) return;
            const valores = {};
            el.querySelectorAll('[data-ind]').forEach(inp => { valores[inp.dataset.ind] = inp.value.trim(); });
            const imp = Array.isArray(pl.bruto.indicadores_metas) ? pl.bruto.indicadores_metas : [];
            const form = Array.isArray(pl.bruto.indicadores) ? pl.bruto.indicadores : [];
            const novoImp = imp.map((i, k) => Object.assign({}, i, { situacao_atual: valores[k] !== undefined ? valores[k] : i.situacao_atual }));
            const novoForm = form.map((i, k) => {
                const v = valores[imp.length + k];
                if (v === undefined) return i;
                const quali = String(i.natureza || '').toLowerCase() === 'qualitativo';
                const n = window.CGT.numMeta(v);
                return Object.assign({}, i, quali ? { situacao_atual: v } : { situacao_atual: v, valor: n === null ? i.valor : n });
            });
            const corpo = {};
            if (imp.length) corpo.indicadores_metas = novoImp;
            if (form.length) corpo.indicadores = novoForm;
            const btn = el.querySelector('[data-f="salvar"]');
            const erro = document.getElementById('pa-ficha-erro');
            btn.disabled = true;
            try {
                const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede && window.CGT_ROTAS.rede()) || window.CGT.REDE;
                const token = localStorage.getItem('cgt_token');
                const res = await fetch('/api/planejamento/' + encodeURIComponent(rede) + '/planos/' + encodeURIComponent(pl.id), {
                    method: 'PUT',
                    headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}),
                    body: JSON.stringify(corpo),
                });
                if (!res.ok) {
                    const j = await res.json().catch(() => ({}));
                    throw new Error(typeof j.detail === 'string' ? j.detail : tr('Não foi possível salvar.'));
                }
                Object.assign(pl.bruto, corpo);
                sujo = false;
                if (window.CGT_FORM && window.CGT_FORM.toast) window.CGT_FORM.toast(tr('Situação atual salva.'));
                render();
                renderMetas();
                renderTemas();
            } catch (e) {
                erro.textContent = e.message || tr('Não foi possível salvar.');
                erro.hidden = false;
                btn.disabled = false;
            }
        }

        return { abrir, fechar };
    })();

    function renderRoteiroPA() {
        const sec = document.getElementById('pa-roteiro');
        if (!sec) return;
        const baseRede = (window.CGT_ROTAS && window.CGT_ROTAS.base) ? window.CGT_ROTAS.base() : '/';
        const temTemas = estado.temas.length > 0;
        const checkSvg = '<svg class="gv-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
        const etapas = [
            {
                feita: temTemas,
                titulo: tr('Temas estratégicos da rede'),
                detalhe: temTemas
                    ? (estado.temas.length === 1
                        ? tr('1 tema estratégico cadastrado na Estrutura da Rede.')
                        : tr('%{n} temas estratégicos cadastrados na Estrutura da Rede.', { n: estado.temas.length }))
                    : tr('Defina os temas prioritários da proposta em Estrutura da Rede para vincular ações, metas e projetos.'),
                acao: (prim) => '<a class="gv-btn' + (prim ? ' gv-btn--primario' : '') + '" href="' + esc(baseRede + 'estrutura/') + '">'
                    + esc(temTemas ? tr('Revisar temas') : tr('Cadastrar temas')) + '</a>',
            },
            {
                feita: estado.planos.length > 0,
                titulo: tr('Ações e metas do Plano de Ação'),
                detalhe: tr('Cadastre ações vinculadas aos temas, com IES executoras, prazos, orçamento e indicadores/metas do 2º ano.'),
                acao: (prim) => '<button type="button" class="gv-btn' + (prim ? ' gv-btn--primario' : '') + '" data-pa-roteiro="plano"'
                    + (temTemas ? '' : ' disabled title="' + esc(tr('Cadastre ao menos um tema em Estrutura da Rede primeiro.')) + '"') + '>'
                    + esc(tr('Cadastrar ação')) + '</button>',
            },
            {
                feita: estado.projetos.length > 0,
                titulo: tr('Projetos de pesquisa'),
                detalhe: tr('Vincule os projetos de pesquisa da rede aos temas estratégicos e programas de pós-graduação.'),
                acao: (prim) => '<button type="button" class="gv-btn' + (prim ? ' gv-btn--primario' : '') + '" data-pa-roteiro="projeto"'
                    + (temTemas ? '' : ' disabled title="' + esc(tr('Cadastre ao menos um tema em Estrutura da Rede primeiro.')) + '"') + '>'
                    + esc(tr('Cadastrar projeto')) + '</button>',
            },
        ];
        const feitas = etapas.filter(e => e.feita).length;
        const proxima = etapas.findIndex(e => !e.feita);
        const tit = temTemas
            ? tr('Ainda não há ações lançadas no Plano de Ação')
            : tr('Falta estruturar o Plano de Ação da rede');

        sec.hidden = false;
        sec.innerHTML = '<div class="gv-onb">'
            + '<h3 class="gv-onb-tit" id="pa-rot-tit">' + esc(tit) + '</h3>'
            + '<p class="gv-onb-txt">' + esc(tr('O Plano de Ação organiza os temas estratégicos da rede em ações com responsáveis, orçamento e indicadores de meta do 2º ano.')) + '</p>'
            + '<div class="gv-onb-prog grid-3-eq" role="img" aria-label="' + esc(tr('%{feitas} de 3 etapas concluídas', { feitas })) + '">'
            + etapas.map(e => '<span class="' + (e.feita ? 'on' : '') + '"></span>').join('')
            + '</div>'
            + '<ol class="gv-etapas">'
            + etapas.map((e, i) => '<li class="gv-etapa">'
                + (e.feita
                    ? '<span class="gv-etapa-num gv-etapa-num--ok" role="img" aria-label="' + esc(tr('Concluída')) + '">' + checkSvg + '</span>'
                    : '<span class="gv-etapa-num" aria-hidden="true">' + (i + 1) + '</span>')
                + '<div class="gv-etapa-txt"><strong>' + esc(e.titulo) + '</strong><span>' + esc(e.detalhe) + '</span></div>'
                + e.acao(i === proxima)
                + '</li>').join('')
            + '</ol></div>';
        sec.querySelectorAll('[data-pa-roteiro]').forEach(btn => {
            btn.addEventListener('click', () => abrirModalFormGlobal(btn.getAttribute('data-pa-roteiro')));
        });
    }

    function renderAll() {
        const vazia = estado.carregado && !estado.planos.length && !estado.projetos.length;
        const barraFiltros = document.getElementById('pa-filtros-bar');
        const faltas = document.getElementById('pa-faltas');
        const metas = document.getElementById('pa-metas');
        const host = document.getElementById('pa-temas-host');
        const roteiro = document.getElementById('pa-roteiro');

        if (barraFiltros) barraFiltros.style.display = vazia ? 'none' : '';
        if (vazia) {
            if (faltas) { faltas.hidden = true; faltas.innerHTML = ''; }
            if (metas) metas.hidden = true;
            if (host) { host.hidden = true; host.innerHTML = ''; }
            renderRoteiroPA();
            renderHeaderAcoes();
            return;
        }

        if (roteiro) { roteiro.hidden = true; roteiro.innerHTML = ''; }
        if (faltas) faltas.hidden = false;
        if (host) host.hidden = false;
        renderFaltas();
        renderMetas();
        renderTemas();
        renderHeaderAcoes();
    }

    function podeEditarTema(t) {
        return podeGravarNoTema('temas', 'id', t.id) || podeGravarNoTema('temas', 'nome', t.nome);
    }

    async function init() {
        if (window.CGT_LISTAS) {
            const [_ods, _pol] = await Promise.all([
                window.CGT_LISTAS.ods(),
                window.CGT_LISTAS.politicas(),
            ]);
            ODS = _ods;
            POLITICAS = _pol;
        }

        popularFiltros();
        renderAll();

        estado.sessao = window.CGT_GATE
            ? await window.CGT_GATE.pronta.catch(() => null)
            : null;

        const fgQs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
            ? window.CGT_FILTROS_GLOBAIS.queryString()
            : '';
        if (fgQs && window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.obter === 'function') {
            const fg = window.CGT_FILTROS_GLOBAIS.obter();
            if (fg && fg.tema_id && !estado.filtros.tema) estado.filtros.tema = fg.tema_id;
        }

        const redeId = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE || '';
        const token = localStorage.getItem('cgt_token');
        const hdrs = token ? { Authorization: 'Bearer ' + token } : {};
        const temaSel = estado.filtros.tema ? ('?tema_id=' + encodeURIComponent(estado.filtros.tema)) : fgQs;
        const [temas, planos, projetos, metasResp] = await Promise.all([
            carregar('temas'),
            carregar('planos'),
            carregar('projetos'),
            redeId
                ? fetch('/api/indicadores/' + encodeURIComponent(redeId) + '/cumprimento-metas/ano_2_intermediario' + (temaSel || ''), { headers: hdrs })
                    .then(r => (r.ok ? r.json() : null))
                    .catch(() => null)
                : Promise.resolve(null),
        ]);
        estado.metasBackend = metasResp;
        estado.projetos = projetos;
        try {
            const ies = await carregar('diagnostico');
            const vistas = new Set();
            estado.iesRede = [];
            (ies || []).forEach(i => {
                const sg = texto(i.sigla || i.id);
                if (!sg || vistas.has(sg)) return;
                vistas.add(sg);
                estado.iesRede.push({ valor: sg, label: sg, titulo: texto(i.nome_completo) || sg });
            });
            estado.iesRede.sort((a, b) => a.valor.localeCompare(b.valor, 'pt-BR'));
        } catch (e) { estado.iesRede = []; }

        estado.temas = temas.map(normalizarTema).sort(ordemTema);
        // sem número salvo, numera pela ordem da lista (TEMA 1, 2, 3…)
        estado.temas.forEach((t, i) => { if (t.numero === null) t.numero = i + 1; });

        estado.planos = planos.map(normalizarPlano);
        estado.carregado = true;

        popularFiltros();
        renderAll();
    }

    if (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.aoMudar === 'function') {
        window.CGT_FILTROS_GLOBAIS.aoMudar(function () { init(); });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
