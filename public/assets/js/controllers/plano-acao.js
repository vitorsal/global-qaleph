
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
            id: texto(d.id),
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
            tema: texto(d.tema),
            ies: texto(d.ies),
            numero: numero(d.numero),
            titulo: texto(d.titulo),
            descricao: texto(d.descricao),
            tipo: texto(d.tipo),
            responsavel: texto(d.responsavel),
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

    function planosDoTema(t) {
        return estado.planos.filter(p => p.tema === t.nome && !p.ehDocumento);
    }

    function documentoDoTema(t) {
        return estado.planos.find(p => p.tema === t.nome && p.ehDocumento) || null;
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
        const vals = estado.planos.filter(p => p.tema === t.nome).map(p => p.orcamento || 0);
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
        const pct = q ? Math.min(100, at / q * 100) : 0;
        return '<span class="pa2-metas"><span class="pa2-barra" role="img" aria-label="' + esc(tr('%{at} de %{q} metas do 2º ano atingidas', { at, q })) + '">'
            + '<span style="width:' + pct.toFixed(1) + '%"></span></span>'
            + '<span class="pa2-metas-n">' + (q ? esc(tr('%{at} de %{q}', { at, q })) : '—') + '</span></span>';
    }

    function ordemPlano(a, b) {
        const na = a.numero === null ? Infinity : a.numero;
        const nb = b.numero === null ? Infinity : b.numero;
        if (na !== nb) return na - nb;
        return a.titulo.localeCompare(b.titulo, 'pt-BR');
    }

    function rotulo(mapa, chave) {
        return Object.prototype.hasOwnProperty.call(mapa, chave) ? mapa[chave] : null;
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

    function orcamentoTexto(v) {
        return v === null ? null : fmtMoeda(v);
    }

    function linhaUnica(tbody, colunas, preencher) {
        tbody.innerHTML = '';
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = colunas;
        preencher(td);
        tr.appendChild(td);
        tbody.appendChild(tr);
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

    function metasDaRede() {
        const linhas = [];
        let semMeta = 0;

        estado.temas.forEach((t) => {
            planosDoTema(t).forEach((pl) => pl.indicadores.forEach((i) => {
                if (i.natureza === 'qualitativo') return;
                if (i.meta > 0) {
                    linhas.push({
                        temaId: t.id, temaNum: t.numero, temaNome: t.nome,
                        acao: pl.titulo,
                        nome: i.nome, valor: i.valor, meta: i.meta, unidade: i.unidade,
                        razao: i.valor / i.meta,
                        falta: Math.max(0, i.meta - i.valor),
                    });
                } else {
                    semMeta++;
                }
            }));
        });
        return { linhas: linhas, semMeta: semMeta };
    }

    function linhaMeta(m) {
        const pct = Math.max(0, Math.min(100, Math.round(m.razao * 100)));
        const un = m.unidade ? ' ' + m.unidade : '';
        const tema = m.temaNum === null ? '—' : m.temaNum;
        const falta = m.falta === 1 ? tr('falta 1') : tr('faltam %{n}', { n: m.falta });
        const acaoParte = m.acao ? tr('. Ação: %{acao}', { acao: m.acao }) : '';
        const ariaTxt = tr('%{nome}: %{falta}%{un} para a meta de %{meta}%{un}%{acao}. Abrir o tema %{tema}, %{temaNome}', {
            nome: m.nome, falta, un, meta: m.meta, acao: acaoParte, tema, temaNome: m.temaNome,
        });
        return '<button type="button" class="pa-meta-linha" data-ir="' + esc(m.temaId) + '"'
            + ' title="' + esc(m.nome) + '"'
            + ' aria-label="' + esc(ariaTxt) + '">'
            + '<span class="pa-meta-tema">' + esc(tr('Tema %{n}', { n: tema })) + '</span>'
            + '<span class="pa-meta-nome">' + esc(m.nome)
            + (m.acao ? ' <span class="pa-meta-acao">' + esc(m.acao) + '</span>' : '')
            + '</span>'
            + '<span class="pa-meta-num">' + m.valor + ' / ' + m.meta + esc(un) + '</span>'
            + '<span class="pa-meta-bar" aria-hidden="true">'
            +   '<span class="pa-meta-fill" style="width:' + pct + '%"></span></span>'
            + '<span class="pa-meta-falta">' + esc(falta) + '</span>'
            + '</button>';
    }

    function irParaTema(id) {
        let card = null;
        document.querySelectorAll('.pa-tema').forEach(c => {
            if (c.dataset.tema === id) card = c;
        });
        if (!card) return;
        alternarTema(card, true);
        const alvo = card.querySelector('.pa-tema-toggle');
        if (alvo) alvo.focus({ preventScroll: true });
        if (card.scrollIntoView) card.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }

    function renderKPIs() {
        const host = document.getElementById('pa-metas');
        if (!host) return;
        if (!estado.carregado || !estado.temas.length) { host.hidden = true; return; }
        const acoes = estado.planos.filter(p => !p.ehDocumento);
        const inds = acoes.reduce((l, p) => l.concat(indicadoresDe(p)), []);
        if (!inds.length) { host.hidden = true; return; }
        const quali = inds.filter(i => i.qualitativo).length;
        const m = metasDe(acoes);
        const pct = m.q ? m.at / m.q * 100 : 0;
        const naBase = inds.filter(i => !i.qualitativo && (window.CGT.numMeta(i.atual) || 0) === 0).length;
        const quantTot = inds.length - quali;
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
                  + '<span class="pa2-regua-fill" style="width:' + pct.toFixed(1) + '%"></span>'
                  + '<span class="pa2-regua-80"></span>'
                + '</div>'
                + '<div class="pa2-regua-rot"><span>0%</span><span class="pa2-regua-80-rot">' + esc(tr('80% · exigência da Avaliação Intermediária (Edital 13/2025, 27.6)')) + '</span></div>'
                + (naBase > quantTot / 2
                    ? '<p class="pa2-aviso"><span class="gv-dot gv-dot--aviso" aria-hidden="true"></span>'
                      + esc(tr('%{naBase} dos %{quantTot} indicadores quantitativos ainda estão em 0, a situação da linha de base. Sem atualizar a situação atual, a Avaliação Intermediária não tem como medir o avanço.', { naBase, quantTot })) + '</p>'
                    : '')
              + '</div>'
            + '</div>'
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
        if (document.getElementById('pa-filtros-toggle')) return;
        const topbarAcoes = document.querySelector('.cgt-topbar-acoes');
        if (!topbarAcoes) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'pa-filtros-toggle';
        btn.className = 'cg-filtros-toggle-btn';
        btn.setAttribute('aria-controls', 'pa-filtros-bar');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('title', tr('Mostrar ou ocultar filtros'));
        btn.innerHTML =
            '<svg class="cg-filtros-toggle-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor"'
            + ' stroke-width="1.75" stroke-linecap="round" aria-hidden="true">'
            + '<path d="M2 4h12"/><path d="M5 8h6"/><path d="M7 12h2"/>'
            + '</svg>'
            + '<span>' + esc(tr('Filtros')) + '</span>'
            + '<span class="cg-filtros-badge" hidden role="status" aria-atomic="true"></span>';
        btn.addEventListener('click', () => {
            estado.filtroAberto = !estado.filtroAberto;
            atualizarBotaoFiltros();
        });
        topbarAcoes.prepend(btn);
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

    function chipOds(n) {
        const o = ODS.find(x => x.num === n);
        return `<span class="pa-chip pa-chip--ods">${esc(o ? tr('ODS %{n} · %{nome}', { n, nome: o.nome }) : tr('ODS %{n}', { n }))}</span>`;
    }
    function chipPolitica(sigla) {
        return `<span class="pa-chip pa-chip--politica">${esc(sigla)}</span>`;
    }
    function chipOdsMini(n) {
        return `<span class="pa-chip pa-chip--ods">${esc(tr('ODS %{n}', { n }))}</span>`;
    }

    function renderIndicador(i) {
        const unid = i.unidade ? ' ' + esc(i.unidade) : '';

        if (i.natureza === 'qualitativo') {
            const meio = i.meta_intermediaria
                ? `<span class="pa-indic-meio">${tr('Meta 2º ano: <strong>%{v}</strong>', { v: esc(i.meta_intermediaria) })}</span>`
                : '';
            return `
                <div class="pa-indic-row">
                    <i class="fi fi-rr-check-circle pa-indic-status-icon pa-indic-status-icon--qual" aria-hidden="true"></i>
                    <span class="pa-indic-nome">${esc(i.nome)}</span>
                    <span class="pa-indic-natureza pa-indic-natureza--qual">${esc(tr('Qualitativo'))}</span>
                    <span class="pa-indic-valores">${esc(i.situacao_atual || '—')} <span class="pa-indic-seta" aria-hidden="true">→</span> ${esc(tr('Meta:'))} <strong>${esc(i.meta_final || '—')}</strong></span>
                    ${meio}
                </div>`;
        }

        const meio = i.meta_intermediaria
            ? `<span class="pa-indic-meio">${tr('Meta 2º ano: <strong>%{v}</strong>', { v: esc(i.meta_intermediaria) })}</span>`
            : '';
        return `
            <div class="pa-indic-row">
                <i class="fi fi-rr-bullseye-arrow pa-indic-status-icon" aria-hidden="true"></i>
                <span class="pa-indic-nome">${esc(i.nome)}</span>
                <span class="pa-indic-natureza">${esc(tr('Quantitativo'))}</span>
                <span class="pa-indic-valores"><strong class="pa-indic-val-atual">${i.valor}${unid}</strong> <span class="pa-indic-seta" aria-hidden="true">→</span> ${esc(tr('Meta:'))} <strong>${i.meta}${unid}</strong></span>
                ${meio}
            </div>`;
    }

    function projetosDoTemaCount(t) {
        const custom = (estado.projetos || []).filter(p => p.tema === t.nome);
        return custom.length;
    }

    function renderPlano(p) {
        const inds = indicadoresDe(p);
        const m = metasDe([p]);
        const per = [mesAno(p.data_inicio), mesAno(p.data_fim)].filter(Boolean).join(' – ');
        return '<tr>'
            + '<td class="pa2-mut">' + (p.numero === null ? '' : esc(p.numero)) + '</td>'
            + '<th scope="row"><button type="button" class="pa2-link" data-ficha-plano="' + esc(p.id) + '">' + esc(p.titulo) + '</button></th>'
            + '<td>' + esc(p.ies || '—') + '</td>'
            + '<td class="pa2-per">' + esc(per || '—') + '</td>'
            + '<td class="pa2-num">' + inds.length + '</td>'
            + '<td>' + barraMetas(m.at, m.q) + '</td>'
            + '<td><button type="button" class="pa2-abrir" data-ficha-plano="' + esc(p.id) + '" aria-label="' + esc(tr('Abrir a ação %{titulo}', { titulo: p.titulo })) + '">' + esc(tr('Abrir')) + ' <span aria-hidden="true">↗</span></button></td>'
            + '</tr>';
    }

    function renderTema(t) {
        const todas = planosDoTema(t).sort(ordemPlano);
        const planos = todas.filter(aplicaFiltros);
        const progresso = progressoTema(t) || 0;
        const expandido = estado.expandidos.has(t.id);
        const corpoId = 'pa-corpo-' + String(t.id).replace(/[^A-Za-z0-9_-]/g, '-');
        const progClass = progresso > 50 ? 'verde' : progresso >= 1 ? 'ambar' : '';

        const coordTxt = t.coordenador ? esc(tr('Coordenação: %{coord}', { coord: t.coordenador })) : esc(tr('Coordenação não designada'));
        const iesDoTema = [...new Set(todas.map(p => p.ies).filter(Boolean))];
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

        const polColHtml = t.politicas.length ? `
            <div class="pa-align-col">
                <span class="pa-align-col-label">${esc(tr('Políticas Nacionais (Anexo IV) (%{n}):', { n: t.politicas.length }))}</span>
                <ul class="pa-align-list">
                    ${t.politicas.map(s => `<li class="pa-align-list-item">– ${esc(s)}</li>`).join('')}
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

        const doc = documentoDoTema(t);
        const planosHtml = (planos.length
            ? '<div class="pa2-tabela-wrap"><table class="pa2-tabela"><thead><tr>'
              + '<th scope="col" class="pa2-c-n">' + esc(tr('Nº')) + '</th><th scope="col">' + esc(tr('Ação')) + '</th><th scope="col" class="pa2-c-ies">' + esc(tr('IES')) + '</th>'
              + '<th scope="col" class="pa2-c-per">' + esc(tr('Período')) + '</th><th scope="col" class="pa2-c-ind">' + esc(tr('Indicadores')) + '</th>'
              + '<th scope="col" class="pa2-c-metas">' + esc(tr('Metas do 2º ano')) + '</th><th scope="col" class="pa2-c-abrir"><span class="gv-sr">' + esc(tr('Abrir')) + '</span></th>'
              + '</tr></thead><tbody>' + planos.map(renderPlano).join('') + '</tbody></table></div>'
            : `<div class="pa-vazio" style="padding:14px">${esc(todas.length ? tr('Nenhuma ação corresponde aos filtros selecionados.') : tr('Nenhuma ação cadastrada neste tema.'))}</div>`)
            + (doc ? '<p class="pa2-doc"><button type="button" class="gv-btn" data-detalhe-plano="' + esc(doc.id) + '">' + esc(tr('Documento do plano do tema')) + '</button></p>' : '');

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
                            <span class="pa-tema-tag">${esc(tr('Tema %{n}', { n: t.numero === null ? '—' : t.numero }))}</span>
                            <span class="pa-tema-titulo">${esc(t.nome)}</span>
                        </div>
                        <div class="pa-tema-coord-row">
                            <span class="pa-tema-coord">${coordTxt}</span>
                        </div>
                    </button>

                    <span class="pa2-col pa2-col-acoes"><span class="pa2-col-k">${esc(tr('Ações'))}</span>${todas.length}</span>
                    <span class="pa2-col pa2-col-ies"><span class="pa2-col-k">${esc(tr('IES'))}</span>${esc(iesDoTema.join(', ') || '—')}</span>
                    <span class="pa2-col pa2-col-orc"><span class="pa2-col-k">${esc(tr('Orçamento'))}</span>${esc(curtaMoeda(orcamentoDoTema(t)))}</span>
                    <span class="pa2-col pa2-col-metas"><span class="pa2-col-k">${esc(tr('Metas do 2º ano'))}</span>${barraMetas(metasTema.at, metasTema.q)}</span>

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
                    <div class="pa-tema-tab-painel pa-tab-painel--projetos" id="tab-projetos-${esc(t.id)}" role="tabpanel" style="display:none">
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
            const email = String(estado.sessao.email || '').trim().toLowerCase();
            const nome = String(estado.sessao.nome || '').trim().toLowerCase();
            return Boolean(
                (email && resp.indexOf(email) >= 0)
                || (nome && resp.indexOf(nome) >= 0)
                || (estado.sessao.simulacao_ativa && !resp)
            );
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

        return `<div class="pa-projetos-lista pa-lista-grupo">${todosProjetos.length ? listaHtml : `<div class="pa-vazio" style="padding:14px">${esc(tr('Nenhum projeto cadastrado neste tema.'))}</div>`}</div>`;
    }

    function montarFormsDeTema() {
        if (!window.CGT_FORM) return;
        document.querySelectorAll('.pa-tema-editar').forEach(host => {
            const t = estado.temas.find(x => x.id === host.dataset.temaId);
            if (!t) return;
            window.CGT_FORM.render(host, {
                colecao: 'temas',
                id: t.id,
                titulo: tr('Editar este tema'),
                valores: {
                    coordenador: t.coordenador, objetivos: t.objetivos,
                    justificativa: t.justificativa,
                    ies_participantes: t.ies_participantes,
                    ods: t.ods, politicas: t.politicas,
                },
                campos: [
                    { nome: 'coordenador', label: tr('Coordenador'), colSpan: 4 },
                    { nome: 'ies_participantes', label: tr('IES participantes'), tipo: 'checklist', listaVertical: true, filtroPlaceholder: tr('Filtrar IES...'), itens: [], colSpan: 12, largo: true },
                    { nome: 'objetivos', label: tr('Objetivo do tema'), tipo: 'area', rows: 3, largo: true, colSpan: 12 },
                    { nome: 'justificativa', label: tr('Justificativa'), tipo: 'area', rows: 3, largo: true, colSpan: 12 },
                    { nome: 'ods', label: tr('ODS Vinculados'), tipo: 'checklist', numerico: true, listaVertical: true, filtroPlaceholder: tr('Filtrar ODS...'), largo: true, colSpan: 12,
                      itens: ODS.map(o => ({ valor: String(o.num), label: tr('ODS %{n} — %{nome}', { n: o.num, nome: o.nome }) })) },
                    { nome: 'politicas', label: tr('Políticas Nacionais (Anexo IV)'), tipo: 'checklist', listaVertical: true, filtroPlaceholder: tr('Filtrar política nacional...'),
                      largo: true, colSpan: 12,
                      itens: POLITICAS.map(pp => ({ valor: pp.sigla, label: pp.nome ? pp.nome + ' (' + pp.sigla + ')' : pp.sigla })) },
                ],
                aoSalvar: init,
            });
        });
    }

    function camposDeTema() {
        return [
            { nome: 'nome', label: tr('Nome do tema'), obrigatorio: true, colSpan: 8, secao: tr('Seção 1 — Dados do Tema') },
            { nome: 'coordenador', label: tr('Coordenador'), colSpan: 4 },
            { nome: 'ies_participantes', label: tr('IES participantes'), tipo: 'checklist', listaVertical: true, filtroPlaceholder: tr('Filtrar IES...'), itens: [], colSpan: 12, largo: true },
            { nome: 'objetivos', label: tr('Objetivo do tema'), tipo: 'area', rows: 3, largo: true, colSpan: 12 },
            { nome: 'justificativa', label: tr('Justificativa'), tipo: 'area', rows: 3, largo: true, colSpan: 12 },
            { nome: 'ods', label: tr('ODS Vinculados'), tipo: 'checklist', numerico: true, listaVertical: true, filtroPlaceholder: tr('Filtrar ODS...'), largo: true, colSpan: 12,
              secao: tr('Seção 2 — Alinhamento Estratégico'), secaoHr: true,
              itens: ODS.map(o => ({ valor: String(o.num), label: tr('ODS %{n} — %{nome}', { n: o.num, nome: o.nome }) })) },
            { nome: 'politicas', label: tr('Políticas Nacionais (Anexo IV)'), tipo: 'checklist', listaVertical: true, filtroPlaceholder: tr('Filtrar política nacional...'),
              largo: true, colSpan: 12,
              itens: POLITICAS.map(pp => ({ valor: pp.sigla, label: pp.nome ? pp.nome + ' (' + pp.sigla + ')' : pp.sigla })) },
        ];
    }

    const INDICADOR_COLUNAS_BASE = [
        { nome: 'nome',               label: tr('Indicador'),      peso: 1,    identifica: true, linha1: true, placeholder: tr('Descreva o indicador institucional...') },
        { nome: 'natureza',           label: tr('Natureza'),       tipo: 'select', peso: 1.5, pesoEdicao: 1.4, minWidth: '138px',
          padrao: 'quantitativo',
          opcoes: [
            { valor: 'quantitativo', label: tr('Quantitativo') },
            { valor: 'qualitativo',  label: tr('Qualitativo')  },
          ] },
        { nome: 'unidade',            label: tr('Unidade'),        peso: 0.9,  pesoEdicao: 0.8,  minWidth: '72px' },
        { nome: 'situacao_atual',     label: tr('Situação Atual'), peso: 1,    pesoEdicao: 0.95, minWidth: '88px' },
        { nome: 'meta_intermediaria', label: tr('Meta 2º Ano'),    peso: 1,    pesoEdicao: 0.95, minWidth: '88px' },
        { nome: 'meta_final',         label: tr('Meta 5º Ano'),    peso: 1,    pesoEdicao: 0.95, minWidth: '88px' },
    ];

    function camposDePlano() {
        return [
            { nome: 'titulo', label: tr('Título da Ação'), obrigatorio: true, largo: true, colSpan: 12 },
            { nome: 'ies', label: tr('IES Responsável'), tipo: 'select', colSpan: 5, placeholder: tr('Selecione a IES…'),
              dica: tr('Quem executa a ação — coordenadora e associadas cadastram no mesmo tema') },
            { nome: 'tipo', label: tr('Tipo de Ação'), tipo: 'select', colSpan: 4,
              opcoes: Object.keys(TIPO_LABEL).map(k => ({ valor: k, label: TIPO_LABEL[k] })) },
            { nome: 'reduz_assimetrias', label: tr('Redução de Assimetrias Regionais'),
              tipo: 'booleano', semVazio: true, colSpan: 3 },
            { nome: 'data_inicio', label: tr('Início'), tipo: 'data', colSpan: 4 },
            { nome: 'data_fim', label: tr('Término Previsto'), tipo: 'data', colSpan: 4 },
            { nome: 'prazo', label: tr('Prazo'), tipo: 'data', colSpan: 4,
              dica: tr('Data-limite — é dela que sai o atraso') },
            { nome: 'status', label: tr('Situação'), tipo: 'select', colSpan: 4,
              opcoes: Object.keys(STATUS_LABEL).map(k => ({ valor: k, label: STATUS_LABEL[k] })) },
            { nome: 'responsavel', label: tr('Responsável'), colSpan: 4 },
            { nome: 'orcamento', label: tr('Orçamento Previsto'), tipo: 'moeda', colSpan: 2 },
            { nome: 'progresso', label: tr('Progresso (%)'), tipo: 'numero', min: 0, max: 100, colSpan: 2 },
            { nome: 'descricao', label: tr('Descrição da Ação'), tipo: 'area', rows: 3, largo: true, colSpan: 12 },
            { nome: 'justificativa_nao_execucao', label: tr('Justificativa de Não Execução'),
              tipo: 'area', rows: 3, largo: true, colSpan: 12,
              dica: tr('Obrigatória quando a ação for cancelada ou estiver com progresso inferior a 100% em execução') },
            { nome: 'ods', label: tr('ODS Vinculados'), tipo: 'checklist', numerico: true, largo: true, colSpan: 12,
              listaVertical: true, filtroPlaceholder: tr('Filtrar ODS...'),
              itens: ODS.map(o => ({ valor: String(o.num), label: tr('ODS %{n} — %{nome}', { n: o.num, nome: o.nome }) })) },
            { nome: 'politicas', label: tr('Políticas Nacionais (Anexo IV)'), tipo: 'checklist',
              largo: true, colSpan: 12, listaVertical: true, filtroPlaceholder: tr('Filtrar política nacional...'),
              itens: POLITICAS.map(pp => ({ valor: pp.sigla, label: pp.nome ? pp.nome + ' (' + pp.sigla + ')' : pp.sigla })) },
            { nome: 'indicadores', label: tr('Indicadores & Metas'), tipo: 'linhas', layoutCartao: true, largo: true, colSpan: 12,
              rotuloMais: tr('Adicionar Indicador'),
              dica: tr('É aqui que a regra dos 80% se mede — no quantitativo use números, no qualitativo escreva a meta'),
              colunas: INDICADOR_COLUNAS_BASE.concat([
                { nome: 'valor', label: tr('Valor Apurado'), tipo: 'numero', peso: 0.95, pesoEdicao: 0.95, minWidth: '88px' },
              ]) },
        ];
    }

    function camposDePlanoNovo() {
        return [
            { nome: 'titulo', label: tr('Título da Ação'), obrigatorio: true, largo: true, colSpan: 12 },
            { nome: 'ies', label: tr('IES Responsável'), tipo: 'select', colSpan: 5, placeholder: tr('Selecione a IES…'),
              dica: tr('Quem executa — coordenadora e associadas cadastram no mesmo tema') },
            { nome: 'tipo', label: tr('Tipo de Ação'), tipo: 'select', colSpan: 4,
              opcoes: Object.keys(TIPO_LABEL).map(k => ({ valor: k, label: TIPO_LABEL[k] })) },
            { nome: 'reduz_assimetrias', label: tr('Redução de Assimetrias Regionais'), tipo: 'booleano', semVazio: true, colSpan: 3 },
            { nome: 'data_inicio', label: tr('Início'), tipo: 'data', colSpan: 6 },
            { nome: 'data_fim', label: tr('Término Previsto'), tipo: 'data', colSpan: 6 },
            { nome: 'descricao', label: tr('Descrição da Ação'), tipo: 'area', rows: 3, largo: true, colSpan: 12 },
            { nome: 'ods', label: tr('ODS Vinculados'), tipo: 'checklist', numerico: true, largo: true, colSpan: 12,
              listaVertical: true, filtroPlaceholder: tr('Filtrar ODS...'),
              itens: ODS.map(o => ({ valor: String(o.num), label: tr('ODS %{n} — %{nome}', { n: o.num, nome: o.nome }) })) },
            { nome: 'politicas', label: tr('Políticas Nacionais (Anexo IV)'), tipo: 'checklist',
              largo: true, colSpan: 12, listaVertical: true, filtroPlaceholder: tr('Filtrar política nacional...'),
              itens: POLITICAS.map(pp => ({ valor: pp.sigla, label: pp.nome ? pp.nome + ' (' + pp.sigla + ')' : pp.sigla })) },
            { nome: 'indicadores', label: tr('Indicadores & Metas'), tipo: 'linhas', layoutCartao: true, largo: true, colSpan: 12,
              rotuloMais: tr('Adicionar Indicador'),
              dica: tr('É aqui que a regra dos 80% se mede — no quantitativo use números, no qualitativo escreva a meta'),
              colunas: INDICADOR_COLUNAS_BASE },
        ];
    }

    function montarFormsDePlano() {
        if (!window.CGT_FORM) return;
        document.querySelectorAll('.pa-plano-form').forEach(host => {
            const tema = host.dataset.tema;
            const id = host.dataset.planoId || null;
            const pl = id ? estado.planos.find(x => x.id === id) : null;
            if (id && !pl) return;
            window.CGT_FORM.render(host, Object.assign({
                colecao: 'planos',
                titulo: pl ? tr('Editar esta ação') : tr('Nova ação neste tema'),

                fixos: { tema },
                campos: camposDePlano(),
                aoSalvar: init,
            }, pl ? { id: pl.id, valores: pl } : {}));
        });
    }

    function montarFormsDeProjeto() {
        if (!window.CGT_FORM) return;
        document.querySelectorAll('.pa-projeto-form').forEach(host => {
            const tema = host.dataset.tema;

            const acoes = estado.planos
                .filter(pl => pl.tema === tema).sort(ordemPlano)
                .map(pl => ({ valor: pl.id,
                              label: (pl.numero === null ? '' : pl.numero + '. ') + pl.titulo }));
            window.CGT_FORM.render(host, {
                colecao: 'projetos',
                titulo: tr('Novo projeto neste tema'),

                fixos: { tema },
                campos: [
                    { nome: 'nome', label: tr('Nome do projeto'), obrigatorio: true, largo: true },
                ].concat(acoes.length ? [
                    { nome: 'plano_id', label: tr('Ação do plano de ação'), tipo: 'select',
                      opcoes: acoes, largo: true,
                      dica: tr('qual ação deste tema o projeto executa') },
                ] : []).concat([
                    { nome: 'ies', label: tr('IES executora'), tipo: 'select', placeholder: tr('Selecione a IES…') },
                    { nome: 'status', label: tr('Situação'), tipo: 'select',
                      opcoes: [
                        { valor: 'planejado', label: tr('Planejado') },
                        { valor: 'em_andamento', label: tr('Em andamento') },
                        { valor: 'concluido', label: tr('Concluído') },
                      ] },
                    { nome: 'data_inicio', label: tr('Início'), tipo: 'data' },
                    { nome: 'data_fim', label: tr('Término previsto'), tipo: 'data' },
                    { nome: 'ppgs', label: tr('PPGs vinculados'), tipo: 'lista',
                      dica: tr('separe por vírgula') },
                    { nome: 'descricao', label: tr('Descrição'), tipo: 'area', largo: true },
                ]),
                aoSalvar: init,
            });
        });
    }

    function _limparAbasHeader() {
        const hd = document.querySelector('#pa-modal-form .pa-modal-header');
        if (!hd) return;
        hd.querySelectorAll('.pa-mf-tabbar--header').forEach(el => el.remove());
        hd.classList.remove('pa-modal-header--tabs');
    }

    function _abasParaHeader(host) {
        const hd = document.querySelector('#pa-modal-form .pa-modal-header');
        const bar = host.querySelector('.pa-mf-tabbar');
        if (!hd || !bar) return;
        bar.classList.add('pa-mf-tabbar--header');
        hd.classList.add('pa-modal-header--tabs');
        const fechar = hd.querySelector('.pa-modal-fechar');
        hd.insertBefore(bar, fechar);
    }

    let _excluirIniciado = false;
    function setupExcluir() {
        if (_excluirIniciado) return;
        _excluirIniciado = true;
        const ov = document.getElementById('pa-modal-excluir');
        if (!ov) return;
        const fechar = () => { ov.hidden = true; };
        document.getElementById('pa-excluir-cancelar')?.addEventListener('click', fechar);
        ov.addEventListener('click', e => { if (e.target === ov) fechar(); });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && !ov.hidden) { e.stopPropagation(); fechar(); }
        }, true);
        document.getElementById('pa-excluir-confirmar')?.addEventListener('click', async ev => {
            const btn = ev.currentTarget;
            const id = ov.dataset.planoId;
            if (!id) return;
            btn.disabled = true;
            try {
                await window.CGT_FORM.excluir('planos', id);
                // remove já do estado local e redesenha (lista, contagem e progresso)
                estado.planos = estado.planos.filter(x => x.id !== id);
                fechar();
                fecharModalForm();
                const det = document.getElementById('modal-detalhe');
                if (det) det.hidden = true;
                document.body.style.overflow = '';
                renderAll();
                window.CGT_FORM.toast(tr('Ação excluída.'));
                init();
            } catch (e) {
                window.CGT_FORM.toast(e.usuario || tr('Não foi possível excluir a ação. Tente novamente.'), 'erro');
            } finally {
                btn.disabled = false;
            }
        });
    }

    function confirmarExclusaoPlano(planoId) {
        const p = estado.planos.find(x => x.id === planoId);
        if (!p) return;
        setupExcluir();
        const ov = document.getElementById('pa-modal-excluir');
        if (!ov) return;
        ov.dataset.planoId = planoId;
        const nInd = (p.indicadores || []).length;
        const tituloPlano = esc((p.numero === null ? '' : p.numero + '. ') + p.titulo);
        document.getElementById('pa-excluir-msg').innerHTML =
            '<p>'
            + (nInd
                ? tr('Você está prestes a excluir a ação <strong>%{titulo}</strong> e seus <strong>%{n}</strong> indicador(es) &amp; meta(s) associados.', { titulo: tituloPlano, n: nInd })
                : tr('Você está prestes a excluir a ação <strong>%{titulo}</strong> e seus indicadores &amp; metas associados.', { titulo: tituloPlano }))
            + '</p><p class="pa-excluir-aviso">' + esc(tr('Esta operação não pode ser desfeita.')) + '</p>';
        ov.hidden = false;
        document.getElementById('pa-excluir-cancelar')?.focus();
    }

    function fecharModalForm() {
        const overlay = document.getElementById('pa-modal-form');
        if (overlay) overlay.hidden = true;
        document.body.style.overflow = '';
        _limparAbasHeader();
        const btnExc = document.getElementById('pa-modal-form-excluir');
        if (btnExc) btnExc.hidden = true;
        const btnSalvar = document.getElementById('pa-modal-form-salvar');
        if (btnSalvar) btnSalvar.innerHTML = '<i class="fi fi-rr-disk" aria-hidden="true"></i> ' + esc(tr('Salvar'));
    }

    let modalFormIniciado = false;
    function setupModalForm() {
        if (modalFormIniciado) return;
        modalFormIniciado = true;
        const overlay = document.getElementById('pa-modal-form');
        if (!overlay) return;

        document.getElementById('pa-modal-form-fechar')
            ?.addEventListener('click', fecharModalForm);
        document.getElementById('pa-modal-form-cancelar')
            ?.addEventListener('click', fecharModalForm);
        document.getElementById('pa-modal-form-salvar')
            ?.addEventListener('click', () => {
                const form = document.querySelector('#pa-modal-form-body form');
                if (form) form.requestSubmit();
            });
        overlay.addEventListener('click', e => {
            if (e.target === overlay) fecharModalForm();
        });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && !overlay.hidden) fecharModalForm();
        });
    }

    function abrirModalForm(titulo, config) {
        if (!window.CGT_FORM) return;
        setupModalForm();
        const overlay = document.getElementById('pa-modal-form');
        const tituloEl = document.getElementById('pa-modal-form-titulo');
        const body = document.getElementById('pa-modal-form-body');
        if (!overlay || !body) return;

        if (tituloEl) tituloEl.textContent = titulo;
        body.innerHTML = '';
        const host = document.createElement('div');
        body.appendChild(host);

        window.CGT_FORM.render(host, Object.assign({}, config, {
            aoSalvar: () => { fecharModalForm(); init(); },
        }));

        const details = host.querySelector('.fc-bloco');
        if (details) details.open = true;

        host.querySelectorAll('.fc-chips').forEach(chips => {
            const btns = chips.querySelectorAll('.fc-chip');
            if (btns.length < 8) return;
            const wrap = document.createElement('div');
            wrap.className = 'pa-chips-search-wrap';
            wrap.innerHTML = '<input type="text" class="pa-chips-search" placeholder="' + esc(tr('Buscar…')) + '" aria-label="' + esc(tr('Filtrar opções')) + '">';
            chips.parentNode.insertBefore(wrap, chips);
            wrap.querySelector('input').addEventListener('input', e => {
                const q = e.target.value.toLowerCase().trim();
                btns.forEach(b => {
                    b.style.display = (!q || b.textContent.toLowerCase().includes(q)) ? '' : 'none';
                });
            });
        });

        overlay.hidden = false;
        document.body.style.overflow = 'hidden';
        const primeiro = host.querySelector('input:not([type=hidden]), select, textarea');
        if (primeiro) setTimeout(() => primeiro.focus({ preventScroll: true }), 50);
    }

    const PA_CAMPO_ABA = {
        tema: 0, titulo: 0, ies: 0, tipo: 0,
        data_inicio: 0, data_fim: 0, prazo: 0,
        reduz_assimetrias: 0, descricao: 0, justificativa_nao_execucao: 0,
        numero: 0, responsavel: 0, status: 0, orcamento: 0, progresso: 0,
        ods: 1, politicas: 1,
        indicadores: 2,
    };

    const PA_ABAS_PLANO = [
        { label: tr('Dados da Ação'),           icon: 'fi-rr-document'      },
        { label: tr('Alinhamento Estratégico'),  icon: 'fi-rr-globe'         },
        { label: tr('Indicadores & Metas'),      icon: 'fi-rr-bullseye-arrow'},
    ];

    function abrirModalFormPlano(titulo, config) {
        if (!window.CGT_FORM) return;
        setupModalForm();
        const overlay = document.getElementById('pa-modal-form');
        const tituloEl = document.getElementById('pa-modal-form-titulo');
        const body = document.getElementById('pa-modal-form-body');
        if (!overlay || !body) return;

        if (tituloEl) tituloEl.textContent = titulo;
        body.innerHTML = '';
        const host = document.createElement('div');
        host.className = 'pa-mf-host';
        body.appendChild(host);

        window.CGT_FORM.render(host, Object.assign({}, config, {
            aoSalvar: () => { fecharModalForm(); init(); },
        }));

        const details = host.querySelector('.fc-bloco');
        if (details) details.open = true;

        host.querySelectorAll('.fc-chips').forEach(chips => {
            const btns = chips.querySelectorAll('.fc-chip');
            if (btns.length < 8) return;
            const wrap = document.createElement('div');
            wrap.className = 'pa-chips-search-wrap';
            wrap.innerHTML = '<input type="text" class="pa-chips-search" placeholder="' + esc(tr('Buscar…')) + '" aria-label="' + esc(tr('Filtrar opções')) + '">';
            chips.parentNode.insertBefore(wrap, chips);
            wrap.querySelector('input').addEventListener('input', e => {
                const q = e.target.value.toLowerCase().trim();
                btns.forEach(b => {
                    b.style.display = (!q || b.textContent.toLowerCase().includes(q)) ? '' : 'none';
                });
            });
        });

        _aplicarAbas(host, PA_ABAS_PLANO, PA_CAMPO_ABA);

        const btnExc = document.getElementById('pa-modal-form-excluir');
        if (btnExc) {
            const pl = config.id ? estado.planos.find(x => x.id === config.id) : null;
            btnExc.hidden = !(pl && podeEditarPlano(pl));
            btnExc.onclick = () => confirmarExclusaoPlano(config.id);
        }

        overlay.hidden = false;
        document.body.style.overflow = 'hidden';
        const primeiro = host.querySelector('input:not([type=hidden]), select, textarea');
        if (primeiro) setTimeout(() => primeiro.focus({ preventScroll: true }), 50);
    }

    function _aplicarAbas(root, abasConfig, mapaNomeAba) {
        const form = root.querySelector('form');
        if (!form) return;

        const container = form.querySelector('.fc-bloco') || form;

        const tabBar = document.createElement('div');
        tabBar.className = 'pa-mf-tabbar';
        tabBar.setAttribute('role', 'tablist');

        const paineis = abasConfig.map((aba, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'pa-mf-tab' + (i === 0 ? ' pa-mf-tab--active' : '');
            btn.dataset.tab = String(i);
            btn.setAttribute('role', 'tab');
            btn.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
            btn.innerHTML = (aba.icon ? '<i class="fi ' + esc(aba.icon) + '" aria-hidden="true"></i> ' : '') + esc(aba.label);
            tabBar.appendChild(btn);

            const painel = document.createElement('div');
            painel.className = 'pa-mf-painel' + (i === 0 ? '' : ' pa-mf-painel--hidden');
            painel.dataset.painel = String(i);
            painel.setAttribute('role', 'tabpanel');
            painel.setAttribute('aria-hidden', i === 0 ? 'false' : 'true');
            return painel;
        });

        // O CGT_FORM agrupa os campos em um ou mais .fc-grade: separamos campo a campo
        // e damos a cada painel o seu próprio grid.
        const grades = Array.from(container.children).filter(c => c.classList.contains('fc-grade'));
        const classeGrade = grades.length ? grades[0].className : 'fc-grade';
        const children = [];
        Array.from(container.children).forEach(c => {
            if (c.classList.contains('fc-grade')) children.push.apply(children, Array.from(c.children));
            else children.push(c);
        });
        const pGrades = paineis.map(p => {
            const g = document.createElement('div');
            g.className = classeGrade;
            p.appendChild(g);
            return g;
        });
        let movidos = 0;

        children.forEach(el => {
            if (el.tagName === 'SUMMARY') return;

            const ctrl = el.querySelector(
                'input[name]:not([type="hidden"]), select[name], textarea[name]'
            );
            const hiddenCtrl = el.querySelector('input[type="hidden"][name]');
            const nome = (el.dataset && el.dataset.campo)
                || ((ctrl || hiddenCtrl) && (ctrl || hiddenCtrl).name);

            if (nome && mapaNomeAba[nome] !== undefined) {
                pGrades[mapaNomeAba[nome]].appendChild(el);
                movidos++;
                return;
            }

            if (el.querySelector('.fc-chips')) {
                const lbl = el.querySelector('label, .fc-label');
                const txt = (lbl ? lbl.textContent : '').toLowerCase();
                if (/\bods\b|\bsdg\b/i.test(txt) || /objetivo.*desenv|sustainable.*dev/i.test(txt)) {
                    pGrades[1].appendChild(el); movidos++; return;
                }
                if (/polít|politic|polic|anexo|annex/i.test(txt)) {
                    pGrades[1].appendChild(el); movidos++; return;
                }
            }

            if (el.querySelector('.fc-linhas, [data-linhas], .fc-linhas-wrap')) {
                pGrades[2].appendChild(el); movidos++; return;
            }
        });

        if (movidos === 0) {
            paineis.forEach(p => p.remove());
            return;
        }
        grades.forEach(g => { if (!g.children.length) g.remove(); });
        children.forEach(el => {
            if (el.tagName !== 'SUMMARY' && !paineis.some(p => p.contains(el)) && el.parentNode &&
                el.parentNode.classList && el.parentNode.classList.contains('fc-grade')) {
                pGrades[0].appendChild(el);
            }
        });

        const firstContent = Array.from(container.children).find(c => c.tagName !== 'SUMMARY');
        if (firstContent) {
            container.insertBefore(tabBar, firstContent);
        } else {
            container.appendChild(tabBar);
        }
        // painéis logo após a barra de abas (sobras do form, como a linha de ações, ficam depois)
        let ancora = tabBar;
        paineis.forEach(p => { ancora.after(p); ancora = p; });

        paineis[0].querySelectorAll('textarea[name="justificativa_nao_execucao"]').forEach(ta => {
            if (!ta.value) {
                ta.disabled = true;
                ta.placeholder = tr('Preencher apenas ao monitorar (quando a meta não for cumprida)');
                ta.closest('label, div')?.classList.add('pa-mf-campo-desabilitado');
            }
        });

        tabBar.addEventListener('click', e => {
            const btn = e.target.closest('.pa-mf-tab');
            if (!btn) return;
            const idx = parseInt(btn.dataset.tab, 10);
            tabBar.querySelectorAll('.pa-mf-tab').forEach((b, j) => {
                b.classList.toggle('pa-mf-tab--active', j === idx);
                b.setAttribute('aria-selected', j === idx ? 'true' : 'false');
            });
            paineis.forEach((p, j) => {
                p.classList.toggle('pa-mf-painel--hidden', j !== idx);
                p.setAttribute('aria-hidden', j !== idx ? 'true' : 'false');
            });
        });
    }

    const PA_CAMPO_ABA_PROJETO = {
        nome: 0, plano_id: 0, ies: 0,
        data_inicio: 0, data_fim: 0, descricao: 0,
        ppgs: 1, metas: 1,
    };

    const PA_ABAS_PROJETO = [
        { label: tr('Dados do Projeto'),           icon: 'fi-rr-flask'          },
        { label: tr('PPGs & Metas Quantitativas'),  icon: 'fi-rr-graduation-cap' },
    ];

    const METAS_QUANT_PADRAO = [
        { nome: tr('Bolsas SWE / Doutorado Sanduíche'), unidade: tr('bolsas'),   meta_2ano: 0, meta_5ano: 0 },
        { nome: tr('Publicações Internacionais'),        unidade: tr('artigos'),  meta_2ano: 0, meta_5ano: 0 },
        { nome: tr('Missões Técnicas'),                  unidade: tr('missões'),  meta_2ano: 0, meta_5ano: 0 },
        { nome: tr('Patentes'),                          unidade: tr('patentes'), meta_2ano: 0, meta_5ano: 0 },
    ];

    function camposDeProjetoNovo(acoes) {
        return [
            { nome: 'nome', label: tr('Nome do projeto'), obrigatorio: true, largo: true },
        ].concat(acoes.length ? [{
            nome: 'plano_id', label: tr('Ação Vinculada'), tipo: 'select',
            opcoes: acoes, largo: true,
            dica: tr('qual ação este projeto executa'),
        }] : []).concat([
            { nome: 'ies', label: tr('IES Executora'), tipo: 'select', placeholder: tr('Selecione a IES…') },
            { nome: 'data_inicio', label: tr('Início'), tipo: 'data' },
            { nome: 'data_fim', label: tr('Término Previsto'), tipo: 'data' },
            { nome: 'descricao', label: tr('Descrição'), tipo: 'area', largo: true },
            { nome: 'ppgs', label: tr('PPGs Vinculados'), tipo: 'lista',
              dica: tr('programas de pós-graduação participantes') },
            { nome: 'metas', label: tr('Metas Quantitativas'), tipo: 'linhas', largo: true,
              rotuloMais: tr('Adicionar Meta'),
              colunas: [
                { nome: 'nome',      label: tr('Indicador'),   peso: 2,   identifica: true },
                { nome: 'unidade',   label: tr('Unidade'),     peso: 0.8 },
                { nome: 'meta_2ano', label: tr('Meta 2º Ano'), tipo: 'numero', peso: 1 },
                { nome: 'meta_5ano', label: tr('Meta 5º Ano'), tipo: 'numero', peso: 1 },
              ] },
        ]);
    }

    function abrirModalFormProjeto(titulo, config) {
        if (!window.CGT_FORM) return;
        setupModalForm();
        const overlay = document.getElementById('pa-modal-form');
        const tituloEl = document.getElementById('pa-modal-form-titulo');
        const body = document.getElementById('pa-modal-form-body');
        const btnSalvar = document.getElementById('pa-modal-form-salvar');
        if (!overlay || !body) return;

        if (tituloEl) tituloEl.textContent = titulo;
        body.innerHTML = '';
        const host = document.createElement('div');
        host.className = 'pa-mf-host';
        body.appendChild(host);

        if (btnSalvar) {
            btnSalvar.innerHTML = '<i class="fi fi-rr-disk" aria-hidden="true"></i> ' + esc(tr('Salvar Projeto'));
        }

        const temaAtual = config.fixos && config.fixos.tema;

        const configFinal = Object.assign({}, config);
        if (!configFinal.valores || !configFinal.valores.metas) {
            configFinal.valores = Object.assign({}, configFinal.valores, {
                metas: METAS_QUANT_PADRAO,
            });
        }

        window.CGT_FORM.render(host, Object.assign({}, configFinal, {
            aoSalvar: () => { fecharModalForm(); init(); },
        }));

        const details = host.querySelector('.fc-bloco');
        if (details) details.open = true;

        _aplicarAbas(host, PA_ABAS_PROJETO, PA_CAMPO_ABA_PROJETO);

        const painel1 = host.querySelector('.pa-mf-painel[data-painel="1"]');
        if (painel1) _injetarPpgCombobox(painel1, temaAtual);

        overlay.hidden = false;
        document.body.style.overflow = 'hidden';
        const primeiro = host.querySelector('input:not([type=hidden]), select, textarea');
        if (primeiro) setTimeout(() => primeiro.focus({ preventScroll: true }), 50);
    }

    function _injetarPpgCombobox(painel, temaNome) {
        const ctrl = painel.querySelector('textarea[name="ppgs"], input[name="ppgs"]');
        if (!ctrl) return;
        const sugestoes = [];
        const temaRef = temaNome ? estado.temas.find(x => x.nome === temaNome) : null;
        (temaRef ? [temaRef] : estado.temas).forEach(t => {
            if (Array.isArray(t.ies_participantes)) {
                t.ies_participantes.forEach(ies => {
                    if (!sugestoes.includes(ies)) sugestoes.push(ies);
                });
            }
        });
        _injetarTagCombobox(ctrl, sugestoes, tr('PPGs vinculados'), tr('Buscar ou digitar PPG…'));
    }

    function _injetarTagCombobox(ctrl, sugestoes, ariaLabel, placeholder) {
        const fieldWrap = ctrl.closest('.fc-campo, .fc-campo-wrap') || ctrl.parentNode;
        const existentes = ctrl.value
            ? ctrl.value.split(',').map(s => s.trim()).filter(Boolean)
            : [];

        ctrl.style.display = 'none';

        const dlId = 'pa-tcb-dl-' + Date.now();
        const tagBox = document.createElement('div');
        tagBox.className = 'pa-ppg-tagbox';
        tagBox.setAttribute('role', 'group');
        tagBox.setAttribute('aria-label', ariaLabel);
        tagBox.innerHTML =
            '<div class="pa-ppg-tags" role="list">'
            + existentes.map(v =>
                '<span class="pa-ppg-tag" role="listitem">'
                + esc(v)
                + '<button type="button" class="pa-ppg-tag-rm" aria-label="' + esc(tr('Remover %{v}', { v })) + '">×</button>'
                + '</span>'
            ).join('')
            + '<input type="text" class="pa-ppg-input" placeholder="' + esc(placeholder) + '" autocomplete="off" list="' + dlId + '">'
            + '</div>'
            + '<datalist id="' + dlId + '">'
            + sugestoes.map(s => '<option value="' + esc(s) + '">').join('')
            + '</datalist>';

        fieldWrap.appendChild(tagBox);

        function sync() {
            const vals = Array.from(tagBox.querySelectorAll('.pa-ppg-tag'))
                .map(tag => tag.childNodes[0].textContent.trim());
            ctrl.value = vals.join(', ');
        }

        function addTag(val) {
            val = val.trim().replace(/,$/, '');
            if (!val) return;
            const existing = Array.from(tagBox.querySelectorAll('.pa-ppg-tag'))
                .map(tag => tag.childNodes[0].textContent.trim());
            if (existing.includes(val)) return;
            const tag = document.createElement('span');
            tag.className = 'pa-ppg-tag';
            tag.setAttribute('role', 'listitem');
            tag.textContent = val;
            const rm = document.createElement('button');
            rm.type = 'button';
            rm.className = 'pa-ppg-tag-rm';
            rm.setAttribute('aria-label', tr('Remover %{v}', { v: val }));
            rm.textContent = '×';
            tag.appendChild(rm);
            const inp = tagBox.querySelector('.pa-ppg-input');
            tagBox.querySelector('.pa-ppg-tags').insertBefore(tag, inp);
            sync();
        }

        tagBox.addEventListener('click', e => {
            const rm = e.target.closest('.pa-ppg-tag-rm');
            if (rm) { rm.closest('.pa-ppg-tag').remove(); sync(); return; }
            tagBox.querySelector('.pa-ppg-input')?.focus();
        });

        const inp = tagBox.querySelector('.pa-ppg-input');
        if (inp) {
            inp.addEventListener('keydown', e => {
                if ((e.key === 'Enter' || e.key === ',') && inp.value.trim()) {
                    e.preventDefault();
                    addTag(inp.value);
                    inp.value = '';
                } else if (e.key === 'Backspace' && !inp.value) {
                    const tags = tagBox.querySelectorAll('.pa-ppg-tag');
                    if (tags.length) { tags[tags.length - 1].remove(); sync(); }
                }
            });
            inp.addEventListener('change', () => {
                if (inp.value.trim()) { addTag(inp.value); inp.value = ''; }
            });
        }
    }

    const PA_CAMPO_ABA_TEMA = {
        nome: 0, coordenador: 0, ies_participantes: 0,
        objetivos: 0, justificativa: 0,
        ods: 1, politicas: 1,
    };

    const PA_ABAS_TEMA = [
        { label: tr('Dados do Tema') },
        { label: tr('Alinhamento Estratégico') },
    ];

    /* Lista de checkboxes que espelha um campo do CGT_FORM (o controle original
       fica oculto e continua sendo a fonte lida no salvamento). */
    function _listaCheckbox(opts) {
        const wrap = document.createElement('div');
        wrap.className = 'pa-ck-col';
        const filtro = opts.filtro
            ? '<input type="search" class="pa-ck-filtro" placeholder="' + esc(tr('Filtrar…')) + '" aria-label="' + esc(tr('Filtrar %{titulo}', { titulo: opts.titulo })) + '">'
            : '';
        wrap.innerHTML =
            '<div class="pa-ck-titulo">' + esc(opts.titulo) + ' (<span data-ck-qtd>0</span>)</div>'
            + filtro
            + '<div class="pa-ck-lista" role="group" aria-label="' + esc(opts.titulo) + '">'
            + opts.itens.map(it =>
                '<label class="pa-ck-item" title="' + esc(it.titulo || it.label) + '">'
                + '<input type="checkbox" value="' + esc(it.valor) + '"'
                + (opts.marcados.has(String(it.valor)) ? ' checked' : '') + '>'
                + '<span>' + esc(it.label) + '</span></label>').join('')
            + '</div>';
        const qtd = wrap.querySelector('[data-ck-qtd]');
        const caixas = Array.from(wrap.querySelectorAll('input[type=checkbox]'));
        const sync = () => {
            const vals = caixas.filter(c => c.checked).map(c => c.value);
            qtd.textContent = vals.length;
            opts.aoMudar(vals);
        };
        wrap.addEventListener('change', e => { if (e.target.type === 'checkbox') sync(); });
        const f = wrap.querySelector('.pa-ck-filtro');
        if (f) f.addEventListener('input', () => {
            const q = f.value.toLowerCase().trim();
            wrap.querySelectorAll('.pa-ck-item').forEach(l => {
                l.hidden = !!q && !l.textContent.toLowerCase().includes(q);
            });
        });
        qtd.textContent = caixas.filter(c => c.checked).length;
        return wrap;
    }

    function _aplicarChecklistsTema(host) {
        const p0 = host.querySelector('.pa-mf-painel[data-painel="0"]');
        const p1 = host.querySelector('.pa-mf-painel[data-painel="1"]');

        // Nome: só leitura (planos e projetos referenciam o tema pelo nome)
        const nome = host.querySelector('input[name="nome"]');
        if (nome) {
            nome.readOnly = true;
            nome.title = tr('Para renomear, use Configurações › Estrutura da Rede');
        }

        // IES: apenas as já cadastradas na rede
        const iesCtrl = p0 && p0.querySelector('input[name="ies_participantes"], textarea[name="ies_participantes"]');
        if (iesCtrl) {
            const campo = iesCtrl.closest('.fc-campo, label') || iesCtrl.parentNode;
            const rede = estado.iesRede || [];
            const marcados = new Set(iesCtrl.value.split(',').map(x => x.trim()).filter(Boolean));
            campo.style.display = 'none';
            let bloco;
            if (!rede.length) {
                bloco = document.createElement('div');
                bloco.className = 'pa-ck-col pa-ck-col--ies';
                bloco.innerHTML = '<div class="pa-ck-titulo">' + esc(tr('IES participantes')) + '</div>'
                    + '<p class="pa-ck-aviso">' + esc(tr('Cadastre primeiro as IES da rede')) + '</p>';
            } else {
                // preserva IES já gravadas que saíram do cadastro, para não perdê-las em silêncio
                const itens = rede.slice();
                marcados.forEach(m => { if (!itens.some(i => i.valor === m)) itens.push({ valor: m, label: m }); });
                bloco = _listaCheckbox({
                    titulo: tr('IES participantes'), itens, marcados,
                    aoMudar: v => { iesCtrl.value = v.join(', '); },
                });
                bloco.classList.add('pa-ck-col--ies');
            }
            campo.parentNode.insertBefore(bloco, campo.nextSibling);
        }

        // ODS + Políticas: duas colunas na aba 2
        if (!p1) return;
        const grid = document.createElement('div');
        grid.className = 'pa-ck-grid';
        [
            { campo: 'ods', titulo: tr('ODS vinculados'), filtro: false,
              itens: ODS.map(o => ({ valor: String(o.num),
                  label: tr('ODS %{n} – %{nome}', { n: o.num, nome: String(o.nome).replace(/^ODS\s*\d+\s*[–—-]\s*/i, '') }),
                  titulo: tr('ODS %{n} – %{nome}', { n: o.num, nome: o.nome }) })) },
            { campo: 'politicas', titulo: tr('Políticas nacionais (Anexo IV)'), filtro: true,
              itens: POLITICAS.map(pp => ({ valor: pp.sigla,
                  label: pp.nome && pp.nome !== pp.sigla ? pp.sigla + ' – ' + pp.nome : pp.sigla,
                  titulo: pp.nome || pp.sigla })) },
        ].forEach(def => {
            const chips = p1.querySelector('.fc-chips[data-campo="' + def.campo + '"]');
            if (!chips) return;
            const botoes = Array.from(chips.querySelectorAll('.fc-chip'));
            const marcados = new Set(botoes.filter(b => b.getAttribute('aria-pressed') === 'true')
                .map(b => b.dataset.valor));
            const campo = chips.closest('.fc-campo, label') || chips.parentNode;
            campo.style.display = 'none';
            grid.appendChild(_listaCheckbox({
                titulo: def.titulo, itens: def.itens, marcados, filtro: def.filtro,
                aoMudar: vals => {
                    const set = new Set(vals);
                    botoes.forEach(b => b.setAttribute('aria-pressed', set.has(b.dataset.valor) ? 'true' : 'false'));
                },
            }));
        });
        p1.appendChild(grid);
    }

    function abrirModalFormTema(titulo, config) {
        if (!window.CGT_FORM) return;
        setupModalForm();
        const overlay = document.getElementById('pa-modal-form');
        const tituloEl = document.getElementById('pa-modal-form-titulo');
        const body = document.getElementById('pa-modal-form-body');
        const btnSalvar = document.getElementById('pa-modal-form-salvar');
        if (!overlay || !body) return;

        if (tituloEl) tituloEl.textContent = titulo;
        body.innerHTML = '';
        const host = document.createElement('div');
        host.className = 'pa-mf-host';
        body.appendChild(host);

        _limparAbasHeader();
        host.classList.add('pa-mf-host--tema');
        if (btnSalvar) btnSalvar.textContent = tr('Salvar Tema');

        window.CGT_FORM.render(host, Object.assign({}, config, {
            aoSalvar: () => { fecharModalForm(); init(); },
        }));

        const details = host.querySelector('.fc-bloco');
        if (details) details.open = true;

        _aplicarAbas(host, PA_ABAS_TEMA, PA_CAMPO_ABA_TEMA);
        _abasParaHeader(host);
        _aplicarChecklistsTema(host);

        overlay.hidden = false;
        document.body.style.overflow = 'hidden';
        const primeiro = host.querySelector('input:not([type=hidden]), select, textarea');
        if (primeiro) setTimeout(() => primeiro.focus({ preventScroll: true }), 50);
    }

    function chipPoliticasComOverflow(arr, max) {
        if (!arr.length) return '<span style="font-size:var(--fs-xs);color:var(--color-text-secondary,#64748b)">' + esc(tr('Nenhuma política vinculada')) + '</span>';
        if (arr.length <= max) return arr.map(chipPolitica).join('');
        const resto = arr.length - max;
        const textoResto = arr.slice(max).join(', ');
        return arr.slice(0, max).map(chipPolitica).join('')
            + `<span class="pa-chip pa-chip--overflow" title="${esc(textoResto)}">+${resto}</span>`;
    }

    function chipOdsComOverflow(arr, max) {
        if (!arr.length) return '<span style="font-size:var(--fs-xs);color:var(--color-text-secondary,#64748b)">' + esc(tr('Nenhuma ODS vinculada')) + '</span>';
        if (arr.length <= max) return arr.map(chipOds).join('');
        const resto = arr.length - max;
        const textoResto = arr.slice(max).map(n => tr('ODS %{n}', { n })).join(', ');
        return arr.slice(0, max).map(chipOds).join('')
            + `<span class="pa-chip pa-chip--overflow" title="${esc(textoResto)}">+${resto}</span>`;
    }

    function abrirDetalhePlano(planoId) {
        const p = estado.planos.find(x => x.id === planoId);
        if (!p) return;
        const rede = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
            || (window.CGT && window.CGT.REDE) || '';
        const params = new URLSearchParams();
        if (rede) params.set('rede', rede);
        params.set('colecao', 'planos');
        params.set('id', String(p.id));
        if (p.tema) params.set('tema', p.tema);
        params.set('modo', 'visualizar');
        params.set('retorno', window.location.pathname + window.location.search + window.location.hash);
        window.location.href = '/redes/cadastro.html?' + params.toString();
    }

    function _detBodyProjeto(proj) {
        const metaRow = `
            <div class="pa-det-meta">
                ${proj.ies ? `<span class="pa-det-chip"><strong>${esc(proj.ies)}</strong></span>` : ''}
                ${proj.coordenador ? `<span class="pa-det-chip">${esc(tr('Coord.: %{c}', { c: proj.coordenador }))}</span>` : ''}
                ${proj.vigencia ? `<span class="pa-det-chip">${esc(proj.vigencia)}</span>` : ''}
                ${proj.status ? `<span class="pa-det-chip">${esc(proj.status)}</span>` : ''}
            </div>`;

        const descHtml = `
            <div class="pa-det-section">
                <h4 class="pa-det-section-title">${esc(tr('Descrição'))}</h4>
                ${proj.descricao ? `<p class="pa-det-desc">${esc(proj.descricao)}</p>` : `<p class="pa-det-vazio">${esc(tr('Nenhuma descrição cadastrada.'))}</p>`}
            </div>`;

        const ppgHtml = proj.ppg ? `
            <div class="pa-det-section">
                <h4 class="pa-det-section-title">${esc(tr('PPGs Vinculados'))}</h4>
                <p class="pa-det-desc">${esc(proj.ppg)}</p>
            </div>` : '';

        const metasHtml = (proj.metas || []).length ? `
            <div class="pa-det-section">
                <h4 class="pa-det-section-title">${esc(tr('Metas Quantitativas (%{n})', { n: (proj.metas || []).length }))}</h4>
                <div class="pa-indic-table">
                    ${(proj.metas || []).map(m => `
                        <div class="pa-indic-row">
                            <span class="pa-indic-nome">${esc(m.nome)}</span>
                            <span class="pa-indic-natureza">${esc(tr('Quantitativo'))}</span>
                            <span class="pa-indic-valores">
                                <strong class="pa-indic-val-atual">${m.valor || 0}${m.unidade ? ' ' + esc(m.unidade) : ''}</strong>
                                <span class="pa-indic-seta">→</span>
                                ${esc(tr('Meta:'))} <strong>${m.meta || 0}${m.unidade ? ' ' + esc(m.unidade) : ''}</strong>
                            </span>
                        </div>`).join('')}
                </div>
            </div>` : `
            <div class="pa-det-section">
                <h4 class="pa-det-section-title">${esc(tr('Metas Quantitativas'))}</h4>
                <p class="pa-det-vazio">${esc(tr('Nenhuma meta cadastrada.'))}</p>
            </div>`;

        return `
            ${metaRow}
            <div class="pa-det-body-grid">
                <div class="pa-det-col-left">${descHtml}${ppgHtml}</div>
                <div class="pa-det-col-right">${metasHtml}</div>
            </div>`;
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
                        wrapNaoExec.style.display = 'block';
                        elNaoExec.textContent = naoExec;
                    } else {
                        wrapNaoExec.style.display = 'none';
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
                + '<a class="tb-btn tb-btn-primario" href="' + baseRede + 'estrutura/" style="margin-top:10px;">'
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
            host.innerHTML = '<div class="pa-vazio" style="padding:28px 16px;text-align:center;">' + esc(tr('Nenhum tema estratégico corresponde aos filtros selecionados.')) + '</div>';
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
                        p.style.display = 'block';
                        p.classList.add('active');
                    } else {
                        p.style.display = 'none';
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
            btn.addEventListener('click', () => abrirPainelDaAcao(btn));
        });

        host.querySelectorAll('[data-detalhe-plano]').forEach(btn => {
            btn.addEventListener('click', () => abrirDetalhePlano(btn.dataset.detalhePlano));
        });

        host.querySelectorAll('[data-ficha-plano]').forEach(btn => {
            btn.addEventListener('click', () => window.PA_FICHA.abrir(btn.dataset.fichaPlano));
        });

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
            paramsProj.set('tema', t.nome);
            paramsProj.set('retorno', window.location.pathname + window.location.search + window.location.hash);
            window.location.href = '/redes/cadastro.html?' + paramsProj.toString();
        } else if (acao === 'editar') {
            const redeTema = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
                || (window.CGT && window.CGT.REDE) || '';
            const paramsTema = new URLSearchParams();
            if (redeTema) paramsTema.set('rede', redeTema);
            paramsTema.set('colecao', 'temas');
            paramsTema.set('id', String(t.id));
            paramsTema.set('retorno', window.location.pathname + window.location.search + window.location.hash);
            window.location.href = '/redes/cadastro.html?' + paramsTema.toString();
        }
    }

    // ── Ficha da ação: tela cheia, folha A4 ───────────────────────────────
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
            + '<div class="gv-onb-prog" style="grid-template-columns:repeat(3,minmax(0,1fr))" role="img" aria-label="' + esc(tr('%{feitas} de 3 etapas concluídas', { feitas })) + '">'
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
        return podeGravarNoTema('temas', 'nome', t.nome);
    }

    async function init() {
        setupModalForm();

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

        const [temas, planos, projetos] = await Promise.all([
            carregar('temas'),
            carregar('planos'),
            carregar('projetos'),
        ]);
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
