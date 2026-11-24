
(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);
    const idiomaAtual = () => (window.CGT_I18N && window.CGT_I18N.idioma()) || 'pt-BR';

    const { carregar, esc, carregando } = window.CGT;

    function slugDaUrl() {
        if (window.CGT_DIM_SLUG) return window.CGT_DIM_SLUG;
        const el = document.querySelector('[data-dim-slug]');
        if (el) return el.getAttribute('data-dim-slug');
        const m = window.location.pathname.match(/\/(?:dimensao|dimensoes)\/([a-z0-9-]+)/);
        if (m) return m[1];
        const q = new URLSearchParams(window.location.search).get('d');
        return q && /^[a-z0-9-]+$/.test(q) ? q : null;
    }

    const DIM = window.CGT_DIMENSAO_POR_SLUG(slugDaUrl() || '');

    const base = (window.CGT_ROTAS && window.CGT_ROTAS.base) ? window.CGT_ROTAS.base() : '/';
    const LINK_DIAGNOSTICO =
      '<a class="tb-btn tb-btn-link" href="' + base + 'diagnostico/">' + esc(tr('Abrir Diagnóstico')) + '</a>';

    const estado = { dados: {}, carregado: false, sessao: null };

    function renderCabecalho() {
        if (!DIM) return;
        const nomeDim = tr(DIM.nome);
        const titulo = document.getElementById('dm-titulo');
        if (titulo) titulo.textContent = nomeDim;
        document.title = tr('%{nome} · CAPES Global · teste', { nome: nomeDim });
    }

    function secaoVazia(host, cabecalho, colecao, oQue) {
        host.innerHTML = cabecalho + '<div class="dm-vazio"></div>';
        window.CGT.vazio(host.querySelector('.dm-vazio'), colecao, oQue);
    }

    function ocultarIndicadores() {
        const host = document.getElementById('dm-indicadores');
        if (!host) return;
        host.innerHTML = '';
        host.style.display = 'none';
    }

    function podeDarNota() {
        const s = estado.sessao;
        return !!s && (s.plataforma === true
            || s.papel === 'comite_administrativo'
            || s.papel === 'comite_gestor');
    }

    async function salvarNota(sigla, campo, valor) {
        const doc = (estado.dados.diagnostico || []).find(
            d => (d.sigla || d.id) === sigla);
        const vetor = Array.isArray(doc && doc[campo])
            ? doc[campo].slice() : new Array(7).fill(null);
        while (vetor.length < 7) vetor.push(null);
        vetor[DIM.diagIdx] = valor;

        const dados = {};
        dados[campo] = vetor;
        return window.CGT_CALL.salvarDiagnostico({
            rede: window.CGT.REDE, sigla: sigla, dados: dados,
        });
    }

    function temValor(v) {
        return v !== null && v !== undefined && v !== ''
            && !(Array.isArray(v) && !v.length)
            && !(typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
    }

    function semMedicaoNaDimensao() {
        const ies = estado.dados.diagnostico || [];
        const i = DIM.diagIdx;
        const semNota = ies.every(d => {
            const b = Array.isArray(d.base) ? Number(d.base[i]) : NaN;
            const a = Array.isArray(d.atual) ? Number(d.atual[i]) : NaN;
            return !isFinite(b) && !isFinite(a);
        });
        if (!semNota) return false;
        return (DIM.diagCampos || []).every(
            c => ies.every(d => !temValor(d[c.campo])));
    }

    function celulaNota(d, campo, valor, tem) {
        const rawSigla = String(d.sigla || d.id);
        const sigla = esc(rawSigla);
        if (!podeDarNota()) return tem ? String(valor) : '—';
        const label = campo === 'base'
            ? tr('Linha de base de %{sigla} nesta dimensão', { sigla: rawSigla })
            : tr('Valor atual de %{sigla} nesta dimensão', { sigla: rawSigla });
        return '<input type="number" class="dm-nota" min="0" max="100"'
            + ' data-sigla="' + sigla + '" data-campo="' + campo + '"'
            + ' value="' + (tem ? String(valor) : '') + '"'
            + ' aria-label="' + esc(label) + '">';
    }

    function resumoMediaDimensao(ies, i) {
        const valsBase = [];
        const valsAtual = [];
        ies.forEach(d => {
            const b = Array.isArray(d.base) ? Number(d.base[i]) : NaN;
            const a = Array.isArray(d.atual) ? Number(d.atual[i]) : NaN;
            if (isFinite(b)) valsBase.push(b);
            if (isFinite(a)) valsAtual.push(a);
        });
        const mediaBase = valsBase.length
            ? Math.round(valsBase.reduce((x, y) => x + y, 0) / valsBase.length)
            : null;
        const mediaAtual = valsAtual.length
            ? Math.round(valsAtual.reduce((x, y) => x + y, 0) / valsAtual.length)
            : null;
        const deltaMed = (mediaBase !== null && mediaAtual !== null)
            ? (mediaAtual - mediaBase)
            : null;
        return { mediaBase, mediaAtual, deltaMed };
    }

    function montarConteudoDiagnosticoModal() {
        const ies = estado.dados.diagnostico || [];
        const i = DIM.diagIdx;
        const semMedicao = semMedicaoNaDimensao();

        if (!ies.length) {
            return '<div class="dm-vazio-modal" style="padding:24px;text-align:center;color:var(--color-text-muted);">'
                + esc(tr('Nenhuma instituição cadastrada no diagnóstico da Rede.')) + '</div>';
        }

        const linhas = ies.map(d => {
            const baseVal = Array.isArray(d.base) ? Number(d.base[i]) : NaN;
            const atualVal = Array.isArray(d.atual) ? Number(d.atual[i]) : NaN;
            const temBase = isFinite(baseVal);
            const temAtual = isFinite(atualVal);
            const delta = temBase && temAtual ? atualVal - baseVal : null;
            const sinal = delta === null ? '' : delta > 0 ? 'dm-sobe' : delta < 0 ? 'dm-desce' : 'dm-igual';
            return '<tr data-row-sigla="' + esc(d.sigla || d.id) + '">'
                 + '<td><strong>' + esc(d.sigla || d.id) + '</strong>'
                   + (d.papel ? '<span class="dm-papel">' + esc(tr(d.papel)) + '</span>' : '') + '</td>'
                 + '<td class="tb-num">' + celulaNota(d, 'base', baseVal, temBase) + '</td>'
                 + '<td class="tb-num">' + celulaNota(d, 'atual', atualVal, temAtual) + '</td>'
                 + '<td class="tb-num dm-cel-delta ' + sinal + '">'
                   + (delta === null ? '—' : (delta > 0 ? '+' : '') + delta) + '</td>'
                 + '<td class="dm-cel-barra">' + (temAtual
                     ? '<div class="dm-barra dm-barra-larga"><span class="dm-barra-fill dm-'
                       + (atualVal >= 80 ? 'ok' : atualVal >= 40 ? 'alerta' : 'danger')
                       + '" style="width:' + Math.max(0, Math.min(100, atualVal)) + '%"></span></div>'
                     : '—') + '</td>'
                 + '</tr>';
        }).join('');

        const { mediaBase, mediaAtual, deltaMed } = resumoMediaDimensao(ies, i);
        const sinalMed = deltaMed === null ? '' : deltaMed > 0 ? 'dm-sobe' : deltaMed < 0 ? 'dm-desce' : 'dm-igual';
        const linhaMedia = '<tr class="dm-diag-media-row" style="font-weight:700;background:var(--color-bg-alt,#f8fafc);border-top:2px solid var(--color-border,#cbd5e1);">'
            + '<td>' + esc(tr('Média da Rede (%{n} IES)', { n: ies.length })) + '</td>'
            + '<td class="tb-num">' + (mediaBase !== null ? mediaBase + '%' : '—') + '</td>'
            + '<td class="tb-num">' + (mediaAtual !== null ? mediaAtual + '%' : '—') + '</td>'
            + '<td class="tb-num ' + sinalMed + '">' + (deltaMed === null ? '—' : (deltaMed > 0 ? '+' : '') + deltaMed + 'pp') + '</td>'
            + '<td>' + (mediaAtual !== null
                ? '<div class="dm-barra dm-barra-larga"><span class="dm-barra-fill dm-'
                  + (mediaAtual >= 80 ? 'ok' : mediaAtual >= 40 ? 'alerta' : 'danger')
                  + '" style="width:' + Math.max(0, Math.min(100, mediaAtual)) + '%"></span></div>'
                : '—') + '</td>'
            + '</tr>';

        const detalhes = DIM.diagCampos.length ? DIM.diagCampos.map(c => {
            const comValor = ies.filter(d => temValor(d[c.campo]));
            return '<li>' + esc(tr(c.label || c.campo)) + ' — '
                 + (comValor.length
                    ? esc(tr('%{com} de %{total} IES preencheram', { com: comValor.length, total: ies.length }))
                    : '<span class="dm-falta">' + esc(tr('nenhuma IES preencheu')) + '</span>') + '</li>';
        }).join('') : '';

        return (semMedicao && !podeDarNota()
            ? '<p class="cgt-sem-registro">'
              + '<i class="fi fi-rr-file" aria-hidden="true"></i><span>'
              + esc(tr('As %{n} instituições da Rede estão cadastradas, e nenhuma tem medição nesta dimensão ainda.', { n: ies.length }))
              + '</span></p>'
            : '<div class="tb-wrap"><table class="tb-tabela">'
              + '<thead><tr><th>IES</th><th class="tb-num">' + esc(tr('Base')) + '</th><th class="tb-num">' + esc(tr('Atual')) + '</th>'
              + '<th class="tb-num">Δ</th><th>' + esc(tr('Situação')) + '</th></tr></thead>'
              + '<tbody>' + linhas + '</tbody>'
              + '<tfoot>' + linhaMedia + '</tfoot>'
              + '</table></div>')
            + (detalhes
                ? '<div class="dm-diag-campos"><h4>' + esc(tr('Declarações desta dimensão')) + '</h4>'
                  + '<ul>' + detalhes + '</ul></div>'
                : '');
    }

    function abrirModalDiagnosticoDim() {
        let modal = document.getElementById('modal-diagnostico-dim');
        if (!modal) {
            modal = document.createElement('dialog');
            modal.id = 'modal-diagnostico-dim';
            modal.className = 'cf-modal dm-diag-modal';
            modal.style.cssText = 'max-width:760px; width:92vw; border-radius:12px; padding:0; border:1px solid var(--color-border,#cbd5e1); box-shadow:0 20px 45px rgba(0,0,0,0.25); background:var(--color-surface,#fff); color:var(--color-text,#0f172a);';
            document.body.appendChild(modal);
            ligarNotas(modal);
            modal.addEventListener('click', (ev) => {
                if (ev.target === modal) modal.close();
            });
        }

        const ies = estado.dados.diagnostico || [];
        modal.innerHTML = ''
            + '<div style="padding:18px 24px; border-bottom:1px solid var(--color-border,#e2e8f0); display:flex; justify-content:space-between; align-items:flex-start; gap:12px;">'
              + '<div>'
                + '<h3 style="margin:0; font-size:var(--fs-h2); font-weight:700; color:var(--color-text,#0f172a); display:flex; align-items:center; gap:8px;">'
                  + '<i class="fi fi-rr-chart-histogram" style="color:var(--uc-primary,#2E7D32);" aria-hidden="true"></i>'
                  + esc(tr('Diagnóstico — Dimensão %{num} · %{nome}', { num: DIM.num, nome: tr(DIM.nome) }))
                + '</h3>'
                + '<p style="margin:4px 0 0; font-size:var(--fs-sm); color:var(--color-text-mid,#64748b);">'
                  + esc(tr('%{n} IES da Rede', { n: ies.length }))
                  + (podeDarNota() ? ' · ' + esc(tr('Edite as notas (0 a 100) diretamente nos campos abaixo')) : '')
                + '</p>'
              + '</div>'
              + '<button type="button" class="dm-diag-modal-fechar" style="background:transparent; border:none; font-size:var(--fs-h2); cursor:pointer; color:var(--color-text-mid,#64748b); padding:4px 8px; border-radius:6px;" aria-label="' + esc(tr('Fechar')) + '">'
                + '<i class="fi fi-rr-cross" aria-hidden="true"></i>'
              + '</button>'
            + '</div>'
            + '<div id="dm-diag-modal-corpo" style="padding:20px 24px; max-height:72vh; overflow-y:auto;">'
              + montarConteudoDiagnosticoModal()
            + '</div>'
            + '<div style="padding:14px 24px; border-top:1px solid var(--color-border,#e2e8f0); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; background:var(--color-bg-alt,#f8fafc); border-radius:0 0 12px 12px;">'
              + '<div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">'
                + (DIM.slug === 'producao'
                    ? '<button type="button" class="tb-btn tb-btn-sec" id="dm-modal-btn-explicacao"><i class="fi fi-rr-calculator" aria-hidden="true"></i> ' + esc(tr('Como a nota é calculada?')) + '</button>'
                    : '')
                + LINK_DIAGNOSTICO
              + '</div>'
              + '<button type="button" class="tb-btn dm-diag-modal-fechar" style="padding:6px 18px;">' + esc(tr('Fechar')) + '</button>'
            + '</div>';

        modal.querySelectorAll('.dm-diag-modal-fechar').forEach(btn => {
            btn.addEventListener('click', () => modal.close());
        });
        const btnExpModal = modal.querySelector('#dm-modal-btn-explicacao');
        if (btnExpModal) {
            btnExpModal.addEventListener('click', abrirModalCalculo);
        }

        if (typeof modal.showModal === 'function') {
            if (!modal.open) modal.showModal();
        } else {
            modal.setAttribute('open', '');
        }
    }

    function renderDiagnostico() {
        const host = document.getElementById('dm-diagnostico');
        if (host) {
            host.innerHTML = '';
            host.style.display = 'none';
        }

        const acoesTopbar = document.querySelector('.cgt-topbar-acoes');
        if (!acoesTopbar) return;

        let wrap = document.getElementById('dm-topbar-diag');
        if (!wrap) {
            wrap = document.createElement('div');
            wrap.id = 'dm-topbar-diag';
            wrap.className = 'dm-topbar-diag';
            acoesTopbar.insertBefore(wrap, acoesTopbar.firstChild);
        }

        const btnCadSummary = '<summary class="tb-btn dm-btn-cadastrar-topbar dm-cad-menu-btn" title="' + esc(tr('Cadastrar')) + '">'
            + '<i class="fi fi-rr-plus" aria-hidden="true"></i> ' + esc(tr('Cadastrar')) + ' <i class="fi fi-rr-angle-small-down" style="font-size:var(--fs-xs);margin-left:2px;"></i>'
            + '</summary>';

        let botaoCadHTML = '';
        if (DIM.slug === 'cooperacao') {
            botaoCadHTML = '<details class="dm-cad-menu" id="dm-menu-topbar-cad-coop">'
                + btnCadSummary
                + '<div class="dm-cad-menu-lista" role="menu">'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="0" role="menuitem">'
                    + '<i class="fi fi-rr-handshake" aria-hidden="true"></i> ' + esc(tr('Acordo / Convênio'))
                  + '</button>'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="1" role="menuitem">'
                    + '<i class="fi fi-rr-graduation-cap" aria-hidden="true"></i> ' + esc(tr('Banca Internacional'))
                  + '</button>'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="2" role="menuitem">'
                    + '<i class="fi fi-rr-document-signed" aria-hidden="true"></i> ' + esc(tr('Projeto de Cooperação'))
                  + '</button>'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="3" role="menuitem">'
                    + '<i class="fi fi-rr-globe" aria-hidden="true"></i> ' + esc(tr('Rede / Consórcio'))
                  + '</button>'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="4" role="menuitem">'
                    + '<i class="fi fi-rr-calendar-star" aria-hidden="true"></i> ' + esc(tr('Evento / Visibilidade'))
                  + '</button>'
                + '</div>'
              + '</details>';
        } else if (DIM.slug === 'curriculo') {
            botaoCadHTML = '<details class="dm-cad-menu" id="dm-menu-topbar-cad-curriculo">'
                + btnCadSummary
                + '<div class="dm-cad-menu-lista" role="menu">'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="0" role="menuitem">'
                    + '<i class="fi fi-rr-globe" aria-hidden="true"></i> ' + esc(tr('Página de PPG em L.E.'))
                  + '</button>'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="1" role="menuitem">'
                    + '<i class="fi fi-rr-book-open-cover" aria-hidden="true"></i> ' + esc(tr('Disciplina em L.E.'))
                  + '</button>'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="2" role="menuitem">'
                    + '<i class="fi fi-rr-comment-alt" aria-hidden="true"></i> ' + esc(tr('Curso / Iniciativa Multilíngue'))
                  + '</button>'
                + '</div>'
              + '</details>';
        } else if (DIM.slug === 'casa') {
            botaoCadHTML = '<details class="dm-cad-menu" id="dm-menu-topbar-cad-casa">'
                + btnCadSummary
                + '<div class="dm-cad-menu-lista" role="menu">'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="0" role="menuitem">'
                    + '<i class="fi fi-rr-calendar-star" aria-hidden="true"></i> ' + esc(tr('Evento no Campus / Virtual'))
                  + '</button>'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="1" role="menuitem">'
                    + '<i class="fi fi-rr-user-graduate" aria-hidden="true"></i> ' + esc(tr('Estrangeiro Presente na IES'))
                  + '</button>'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="2" role="menuitem">'
                    + '<i class="fi fi-rr-hand-holding-heart" aria-hidden="true"></i> ' + esc(tr('Programa / Ação de Acolhimento'))
                  + '</button>'
                + '</div>'
              + '</details>';
        } else if (DIM.slug === 'mobilidade') {
            botaoCadHTML = '<details class="dm-cad-menu" id="dm-menu-topbar-cad-mob">'
                + btnCadSummary
                + '<div class="dm-cad-menu-lista" role="menu">'
                + '<button type="button" class="dm-cad-menu-item" data-cad-tab="0" role="menuitem">'
                    + '<i class="fi fi-rr-chart-histogram" aria-hidden="true"></i> ' + esc(tr('Linha de Base (Agregada)'))
                  + '</button>'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="1" role="menuitem">'
                    + '<i class="fi fi-rr-document-signed" aria-hidden="true"></i> ' + esc(tr('Chamada Interna de Mobilidade'))
                  + '</button>'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="2" role="menuitem">'
                    + '<i class="fi fi-rr-plane-departure" aria-hidden="true"></i> ' + esc(tr('Afastamento / Concessão'))
                  + '</button>'
                + '</div>'
              + '</details>';
        } else if (DIM.slug === 'setor-nao-academico') {
            botaoCadHTML = '<details class="dm-cad-menu" id="dm-menu-topbar-cad-sna">'
                + btnCadSummary
                + '<div class="dm-cad-menu-lista" role="menu">'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="0" role="menuitem">'
                    + '<i class="fi fi-rr-handshake" aria-hidden="true"></i> ' + esc(tr('Parceria Intersetorial Ativa'))
                  + '</button>'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="1" role="menuitem">'
                    + '<i class="fi fi-rr-lightbulb" aria-hidden="true"></i> ' + esc(tr('Produção / Tecnologia de Impacto Social'))
                  + '</button>'
                + '</div>'
              + '</details>';
        } else if (DIM.slug === 'governanca') {
            botaoCadHTML = '<details class="dm-cad-menu" id="dm-menu-topbar-cad-gov">'
                + btnCadSummary
                + '<div class="dm-cad-menu-lista" role="menu">'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="0" role="menuitem">'
                    + '<i class="fi fi-rr-document" aria-hidden="true"></i> ' + esc(tr('Plano Estratégico (PEI / PDI)'))
                  + '</button>'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="1" role="menuitem">'
                    + '<i class="fi fi-rr-building" aria-hidden="true"></i> ' + esc(tr('Infraestrutura da IES'))
                  + '</button>'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="3" role="menuitem">'
                    + '<i class="fi fi-rr-edit" aria-hidden="true"></i> ' + esc(tr('Plano de Governança da Rede'))
                  + '</button>'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="4" role="menuitem">'
                    + '<i class="fi fi-rr-shield-exclamation" aria-hidden="true"></i> ' + esc(tr('Risco Institucional'))
                  + '</button>'
                  + '<button type="button" class="dm-cad-menu-item" data-cad-tab="5" role="menuitem">'
                    + '<i class="fi fi-rr-bullhorn" aria-hidden="true"></i> ' + esc(tr('Ação de Comunicação'))
                  + '</button>'
                + '</div>'
              + '</details>';
        } else if (DIM.slug === 'producao') {
            botaoCadHTML = '<button type="button" class="tb-btn dm-btn-cadastrar-topbar" id="dm-btn-topbar-cad-producao" title="' + esc(tr('Cadastrar Produção Intelectual em Colaboração Internacional')) + '">'
                + '<i class="fi fi-rr-plus" aria-hidden="true"></i> ' + esc(tr('Cadastrar'))
                + '</button>';
        }

        wrap.innerHTML = ''
            + (DIM.slug === 'producao'
                ? '<button type="button" class="tb-btn tb-btn-sec" id="dm-btn-explicacao">'
                  + '<i class="fi fi-rr-calculator" aria-hidden="true"></i> ' + esc(tr('Como a nota é calculada?'))
                  + '</button>'
                : '')
            + '<button type="button" class="tb-btn dm-btn-abrir-diag" id="dm-btn-abrir-diag">'
              + '<i class="fi fi-rr-table-list" aria-hidden="true"></i> ' + esc(tr('Ver diagnóstico desta dimensão'))
            + '</button>'
            + botaoCadHTML
            + '<span class="nav-sep" style="height:22px;margin:0 4px;"></span>';

        const btnAbrir = wrap.querySelector('#dm-btn-abrir-diag');
        if (btnAbrir) {
            btnAbrir.addEventListener('click', abrirModalDiagnosticoDim);
        }

        const btnExp = wrap.querySelector('#dm-btn-explicacao');
        if (btnExp) {
            btnExp.addEventListener('click', abrirModalCalculo);
        }

        const btnCadCoop = wrap.querySelector('#dm-btn-topbar-cad-coop');
        if (btnCadCoop) {
            btnCadCoop.addEventListener('click', () => {
                abrirModalCadastroConvenio(null);
            });
        }

        const btnCadProd = wrap.querySelector('#dm-btn-topbar-cad-producao');
        if (btnCadProd) {
            btnCadProd.addEventListener('click', () => {
                abrirModalCadastroProducao(null);
            });
        }

        const menuCadMulti = wrap.querySelector('#dm-menu-topbar-cad-coop, #dm-menu-topbar-cad-curriculo, #dm-menu-topbar-cad-casa, #dm-menu-topbar-cad-mob, #dm-menu-topbar-cad-sna, #dm-menu-topbar-cad-gov');
        if (menuCadMulti) {
            menuCadMulti.querySelectorAll('.dm-cad-menu-item').forEach(item => {
                item.addEventListener('click', (e) => {
                    e.stopPropagation();
                    menuCadMulti.removeAttribute('open');
                    const tabIdx = item.getAttribute('data-cad-tab');
                    const tabBtn = document.getElementById('coop-aba-' + tabIdx)
                        || document.getElementById('ioc-tab-btn-' + tabIdx)
                        || document.getElementById('casa-tab-btn-' + tabIdx)
                        || document.getElementById('mob-tab-btn-' + tabIdx)
                        || document.getElementById('sna-tab-btn-' + tabIdx)
                        || document.getElementById('gov-tab-btn-' + tabIdx);
                    if (tabBtn) tabBtn.click();
                    setTimeout(() => {
                        if (DIM && DIM.slug === 'cooperacao') {
                            abrirModalCadastroConvenio(null, null, DIM.blocos && DIM.blocos[Number(tabIdx)]);
                            return;
                        }
                        if (DIM && DIM.slug === 'curriculo') {
                            abrirModalCadastroCurriculo(null, null, DIM.blocos && DIM.blocos[Number(tabIdx)], Number(tabIdx));
                            return;
                        }
                        if (DIM && DIM.slug === 'casa') {
                            abrirModalCadastroCasa(null, null, DIM.blocos && DIM.blocos[Number(tabIdx)], Number(tabIdx));
                            return;
                        }
                        if (DIM && DIM.slug === 'mobilidade') {
                            abrirModalCadastroMobilidade(null, null, DIM.blocos && DIM.blocos[Number(tabIdx)], Number(tabIdx));
                            return;
                        }
                        if (DIM && DIM.slug === 'setor-nao-academico') {
                            abrirModalCadastroSetorNaoAcademico(null, null, DIM.blocos && DIM.blocos[Number(tabIdx)], Number(tabIdx));
                            return;
                        }
                        if (DIM && DIM.slug === 'governanca') {
                            abrirModalCadastroGovernanca(null, null, DIM.blocos && DIM.blocos[Number(tabIdx)], Number(tabIdx));
                            return;
                        }
                        const blocoAlvo = document.getElementById('bloco-' + tabIdx);
                        if (blocoAlvo) {
                            const btnBloco = blocoAlvo.querySelector('[data-cadastro]');
                            if (btnBloco) {
                                const painel = blocoAlvo.querySelector('.tb-cadastro');
                                const estaAberto = btnBloco.getAttribute('aria-expanded') === 'true';
                                if (!estaAberto) {
                                    btnBloco.click();
                                } else if (painel && painel.scrollIntoView) {
                                    painel.scrollIntoView({ block: 'start', behavior: 'smooth' });
                                }
                            }
                        }
                    }, 80);
                });
            });
        }
    }

    function abrirModalCalculo() {
        let modal = document.getElementById('modal-calculo-d6');
        if (!modal) {
            modal = document.createElement('dialog');
            modal.id = 'modal-calculo-d6';
            modal.className = 'cf-modal d6-calc-modal';
            modal.setAttribute('aria-labelledby', 'd6-calc-titulo');
            document.body.appendChild(modal);
        }

        const fmtPtNum = (v) => Number(v).toLocaleString(idiomaAtual(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
        modal.innerHTML = ''
            + '<header class="d6-calc-header">'
              + '<div class="d6-calc-tit-wrap">'
                + '<h3 id="d6-calc-titulo">'
                  + '<i class="fi fi-rr-calculator" aria-hidden="true"></i> ' + esc(tr('Metodologia de Cálculo da Dimensão 6'))
                + '</h3>'
                + '<p>'
                  + esc(tr('Produção Intelectual e Tecnológica Internacionalizada · Edital CAPES 13/2025 (Anexo III)'))
                + '</p>'
              + '</div>'
              + '<button type="button" class="dm-modal-fechar cv-modal-fechar" aria-label="' + esc(tr('Fechar modal')) + '">'
                + '<i class="fi fi-rr-cross" aria-hidden="true"></i>'
              + '</button>'
            + '</header>'

            + '<div class="d6-calc-body">'

              + '<section class="d6-calc-formula-box" aria-label="' + esc(tr('Fórmula Matemática Oficial')) + '">'
                + '<div class="d6-calc-formula-tag">'
                  + '<i class="fi fi-rr-function" aria-hidden="true"></i> ' + esc(tr('Fórmula Matemática Oficial (D6)'))
                + '</div>'
                + '<div>'
                  + '<code class="d6-calc-formula-expr">'
                    + esc(tr('Nota D6 = min(100, (Taxa Veículo Int × 40) + ((Taxa Coautoria Int / 50%) × 60))'))
                  + '</code>'
                + '</div>'
                + '<div class="d6-calc-formula-sub">'
                  + esc(tr('A pontuação varia de 0 a 100 pontos, ponderada entre qualidade do veículo e cooperação internacional.'))
                + '</div>'
              + '</section>'

              + '<section class="d6-calc-secao">'
                + '<h4 class="d6-calc-sec-tit">' + esc(tr('Componentes da Nota')) + '</h4>'
                + '<div class="d6-calc-grid-2">'

                  + '<article class="d6-calc-card">'
                    + '<header class="d6-calc-card-head">'
                      + '<strong class="d6-calc-card-tit">' + esc(tr('Veículo Internacional')) + '</strong>'
                      + '<span class="d6-calc-badge-peso">' + esc(tr('Peso 40%')) + '</span>'
                    + '</header>'
                    + '<p class="d6-calc-card-desc">'
                      + tr('Proporção de artigos publicados em periódicos indexados na Scopus com <strong>ISSN internacional</strong> reconhecido.')
                    + '</p>'
                    + '<div class="d6-calc-card-calc">'
                      + esc(tr('(Artigos em Veículo Internacional / Total) × 40'))
                    + '</div>'
                  + '</article>'

                  + '<article class="d6-calc-card">'
                    + '<header class="d6-calc-card-head">'
                      + '<strong class="d6-calc-card-tit">' + esc(tr('Coautoria Internacional')) + '</strong>'
                      + '<span class="d6-calc-badge-peso">' + esc(tr('Peso 60%')) + '</span>'
                    + '</header>'
                    + '<p class="d6-calc-card-desc">'
                      + tr('Proporção de artigos com pesquisadores de instituições estrangeiras, normalizada pela <strong>Meta OCDE de 50,0%</strong>.')
                    + '</p>'
                    + '<div class="d6-calc-card-calc">'
                      + esc(tr('((Artigos Coautoria Int / Total) / 50%) × 60'))
                    + '</div>'
                  + '</article>'
                + '</div>'
              + '</section>'

              + '<section class="d6-calc-secao">'
                + '<h4 class="d6-calc-sec-tit">' + esc(tr('Períodos de Avaliação')) + '</h4>'
                + '<div class="d6-calc-periodos-grid">'
                  + '<article class="d6-calc-periodo-card">'
                    + '<div class="d6-calc-periodo-tit">'
                      + '<i class="fi fi-rr-time-past" aria-hidden="true"></i> ' + esc(tr('Linha de Base (2017–2024)'))
                    + '</div>'
                    + '<p class="d6-calc-periodo-desc">'
                      + tr('Diagnóstico histórico consolidado a partir do extrato de <strong>38.522 artigos Scopus</strong> da proposta da Rede GAIA.')
                    + '</p>'
                  + '</article>'
                  + '<article class="d6-calc-periodo-card">'
                    + '<div class="d6-calc-periodo-tit">'
                      + '<i class="fi fi-rr-play-alt" aria-hidden="true"></i> ' + esc(tr('Execução (2026+)'))
                    + '</div>'
                    + '<p class="d6-calc-periodo-desc">'
                      + esc(tr('Acompanhamento contínuo e dinâmico dos novos artigos gerados durante a vigência do projeto da Rede GAIA.'))
                    + '</p>'
                  + '</article>'
                + '</div>'
              + '</section>'

              + '<section class="d6-calc-secao">'
                + '<h4 class="d6-calc-sec-tit">' + esc(tr('Exemplos Práticos da Rede GAIA')) + '</h4>'
                + '<div class="d6-calc-tabela-wrap">'
                  + '<table class="d6-calc-tabela">'
                    + '<thead>'
                      + '<tr>'
                        + '<th>IES</th>'
                        + '<th class="num">' + esc(tr('Veículo Int (40 pts)')) + '</th>'
                        + '<th class="num">' + esc(tr('Coautoria (60 pts)')) + '</th>'
                        + '<th class="num">' + esc(tr('Nota Final D6')) + '</th>'
                      + '</tr>'
                    + '</thead>'
                    + '<tbody>'
                      + '<tr>'
                        + '<td><strong>URCA</strong></td>'
                        + '<td class="num">' + fmtPtNum(39.6) + ' pts <span style="font-size:var(--fs-xs);color:var(--color-text-muted);">(' + fmtPtNum(98.9) + '%)</span></td>'
                        + '<td class="num">' + fmtPtNum(63.9) + ' pts <span style="font-size:var(--fs-xs);color:var(--color-text-muted);">(' + fmtPtNum(53.3) + '%)</span></td>'
                        + '<td class="num">'
                          + '<span class="nota-badge">100</span>'
                          + '<span class="obs-teto">' + esc(tr('Teto (103,5 pts)')) + '</span>'
                        + '</td>'
                      + '</tr>'
                      + '<tr>'
                        + '<td><strong>UNIFESP</strong></td>'
                        + '<td class="num">' + fmtPtNum(38.2) + ' pts <span style="font-size:var(--fs-xs);color:var(--color-text-muted);">(' + fmtPtNum(95.6) + '%)</span></td>'
                        + '<td class="num">' + fmtPtNum(56.6) + ' pts <span style="font-size:var(--fs-xs);color:var(--color-text-muted);">(' + fmtPtNum(47.2) + '%)</span></td>'
                        + '<td class="num">'
                          + '<span class="nota-badge">95</span>'
                        + '</td>'
                      + '</tr>'
                      + '<tr>'
                        + '<td><strong>IF Goiano</strong></td>'
                        + '<td class="num">' + fmtPtNum(38.5) + ' pts <span style="font-size:var(--fs-xs);color:var(--color-text-muted);">(' + fmtPtNum(96.3) + '%)</span></td>'
                        + '<td class="num">' + fmtPtNum(41.2) + ' pts <span style="font-size:var(--fs-xs);color:var(--color-text-muted);">(' + fmtPtNum(34.3) + '%)</span></td>'
                        + '<td class="num">'
                          + '<span class="nota-badge">80</span>'
                        + '</td>'
                      + '</tr>'
                    + '</tbody>'
                  + '</table>'
                + '</div>'
              + '</section>'
            + '</div>'

            + '<footer class="d6-calc-footer">'
              + '<button type="button" class="tb-btn dm-modal-fechar" style="padding:7px 22px; font-size:var(--fs-body); font-weight:600;">' + esc(tr('Entendido')) + '</button>'
            + '</footer>';

        modal.querySelectorAll('.dm-modal-fechar').forEach(btn => {
            btn.addEventListener('click', () => modal.close());
        });

        if (!modal._eventoBackdrop) {
            modal._eventoBackdrop = true;
            modal.addEventListener('click', (ev) => {
                if (ev.target === modal) modal.close();
            });
        }

        modal.showModal();
    }

    function abrirModalCadastroConvenio(doc, cadCfg, blocoCfg) {
        const bloco = blocoCfg || (DIM && DIM.blocos && DIM.blocos[0]);
        const colecao = (bloco && bloco.colecao) || 'convenios';
        const rede = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
            || (window.CGT && window.CGT.REDE)
            || '';
        const retorno = window.location.pathname + window.location.search + window.location.hash;
        const params = new URLSearchParams();
        if (rede) params.set('rede', rede);
        params.set('colecao', colecao);
        if (doc && doc.id != null && doc.id !== '') {
            params.set('id', String(doc.id));
        }
        if (retorno) {
            params.set('retorno', retorno);
        }
        window.location.href = '/redes/cadastro.html?' + params.toString();
    }

    function abrirModalCadastroCurriculo(doc, cadCfg, blocoCfg, tabIdx) {
        let modal = document.getElementById('ioc-modal-cadastro');
        if (!modal) {
            modal = document.createElement('dialog');
            modal.id = 'ioc-modal-cadastro';
            modal.className = 'cv-modal ioc-modal';
            modal.setAttribute('aria-labelledby', 'ioc-modal-titulo');
            modal.innerHTML = ''
                + '<div class="cv-modal-caixa">'
                + '  <header class="cv-modal-header">'
                + '    <div class="cv-modal-header-tit">'
                + '      <i id="ioc-modal-icone" class="fi fi-rr-edit" aria-hidden="true"></i>'
                + '      <h3 id="ioc-modal-titulo">' + esc(tr('Cadastrar')) + '</h3>'
                + '    </div>'
                + '    <button type="button" class="cv-modal-fechar" id="ioc-modal-btn-fechar" aria-label="' + esc(tr('Fechar modal')) + '">'
                + '      <i class="fi fi-rr-cross" aria-hidden="true"></i>'
                + '    </button>'
                + '  </header>'
                + '  <div class="cv-modal-body" id="ioc-modal-corpo"></div>'
                + '</div>';
            document.body.appendChild(modal);
        }

        let bloco = blocoCfg;
        let idx = typeof tabIdx === 'number' ? tabIdx : -1;
        if (!bloco && DIM && Array.isArray(DIM.blocos)) {
            if (idx >= 0 && DIM.blocos[idx]) {
                bloco = DIM.blocos[idx];
            } else if (doc) {
                if (doc.registro === 'curso') {
                    bloco = DIM.blocos[2];
                    idx = 2;
                } else if (doc.registro === 'disciplina') {
                    bloco = DIM.blocos[1];
                    idx = 1;
                } else {
                    bloco = DIM.blocos[0];
                    idx = 0;
                }
            } else {
                const tabAtiva = typeof window.CGT_CURRICULO_ABA_ATIVA === 'function' ? window.CGT_CURRICULO_ABA_ATIVA() : 0;
                idx = tabAtiva;
                bloco = DIM.blocos[tabAtiva] || DIM.blocos[0];
            }
        }
        if (idx < 0 && bloco && DIM && Array.isArray(DIM.blocos)) {
            idx = DIM.blocos.indexOf(bloco);
        }

        if (idx === 0 || (bloco && bloco.colecao === 'comunicacao_ppgs')) {
            const rede = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
                || (window.CGT && window.CGT.REDE)
                || '';
            const retorno = window.location.pathname + window.location.search + window.location.hash;
            const params = new URLSearchParams();
            if (rede) params.set('rede', rede);
            params.set('colecao', 'comunicacao_ppgs');
            if (doc && doc.id != null && doc.id !== '') {
                params.set('id', String(doc.id));
            }
            if (retorno) {
                params.set('retorno', retorno);
            }
            window.location.href = '/redes/cadastro.html?' + params.toString();
            return;
        }

        if (idx === 1 || (bloco && bloco.filtro && bloco.filtro.valor === 'disciplina') || (doc && doc.registro === 'disciplina')) {
            const rede = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
                || (window.CGT && window.CGT.REDE)
                || '';
            const retorno = window.location.pathname + window.location.search + window.location.hash;
            const params = new URLSearchParams();
            if (rede) params.set('rede', rede);
            params.set('colecao', (bloco && bloco.colecao) || 'curriculo_internacional');
            params.set('variante', 'disciplina');
            if (doc && doc.id != null && doc.id !== '') {
                params.set('id', String(doc.id));
            }
            if (retorno) {
                params.set('retorno', retorno);
            }
            window.location.href = '/redes/cadastro.html?' + params.toString();
            return;
        }

        if (idx === 2 || (bloco && bloco.filtro && bloco.filtro.valor === 'curso') || (doc && doc.registro === 'curso')) {
            const rede = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
                || (window.CGT && window.CGT.REDE)
                || '';
            const retorno = window.location.pathname + window.location.search + window.location.hash;
            const params = new URLSearchParams();
            if (rede) params.set('rede', rede);
            params.set('colecao', (bloco && bloco.colecao) || 'curriculo_internacional');
            params.set('variante', 'curso');
            if (doc && doc.id != null && doc.id !== '') {
                params.set('id', String(doc.id));
            }
            if (retorno) {
                params.set('retorno', retorno);
            }
            window.location.href = '/redes/cadastro.html?' + params.toString();
            return;
        }

        const cadastro = cadCfg || (bloco && window.CGT_TABELA && window.CGT_TABELA.cadastroDoBloco && window.CGT_TABELA.cadastroDoBloco(bloco, estado.sessao));
        if (!cadastro) return;

        let nomeItem = tr('Item');
        let iconeCls = 'fi-rr-edit';
        if (idx === 0 || (bloco && bloco.colecao === 'comunicacao_ppgs')) {
            nomeItem = tr('Página Traduzida');
            iconeCls = 'fi-rr-globe';
        } else if (idx === 1 || (bloco && bloco.filtro && bloco.filtro.valor === 'disciplina')) {
            nomeItem = tr('Disciplina em L.E.');
            iconeCls = 'fi-rr-book-open-cover';
        } else if (idx === 2 || (bloco && bloco.filtro && bloco.filtro.valor === 'curso')) {
            nomeItem = tr('Curso/Iniciativa');
            iconeCls = 'fi-rr-comments';
        }

        const titulo = doc ? tr('Editar %{item}', { item: nomeItem }) : tr('Cadastrar %{item}', { item: nomeItem });

        const titElem = modal.querySelector('#ioc-modal-titulo');
        if (titElem) titElem.textContent = titulo;

        const iconeElem = modal.querySelector('#ioc-modal-icone');
        if (iconeElem) iconeElem.className = 'fi ' + iconeCls;

        const corpo = modal.querySelector('#ioc-modal-corpo');
        if (!corpo) return;
        corpo.innerHTML = '';

        const OPCOES_IDIOMA_FORMATADAS = [
            { valor: 'ingles', label: tr('Inglês') },
            { valor: 'espanhol', label: tr('Espanhol') },
            { valor: 'frances', label: tr('Francês') },
            { valor: 'alemao', label: tr('Alemão') },
            { valor: 'italiano', label: tr('Italiano') },
            { valor: 'portugues', label: tr('Português (PLE)') },
            { valor: 'libras', label: tr('Libras') },
            { valor: 'outro', label: tr('Outro idioma') },
        ];

        const OPCOES_STATUS_FORMATADAS = [
            { valor: 'em_andamento', label: tr('Em andamento') },
            { valor: 'concluido', label: tr('Concluído') },
            { valor: 'planejado', label: tr('Planejado') },
        ];

        const OPCOES_MODALIDADE_FORMATADAS = [
            { valor: 'presencial', label: tr('Presencial') },
            { valor: 'hibrida', label: tr('Híbrida') },
            { valor: 'remota', label: tr('Remota / EAD') },
        ];

        const camposModal = (cadastro.campos || []).map(c => {
            if (c.nome === 'idioma') {
                return Object.assign({}, c, {
                    label: tr('Idioma'),
                    tipo: 'select',
                    opcoes: OPCOES_IDIOMA_FORMATADAS,
                });
            }
            if (c.nome === 'modalidade') {
                return Object.assign({}, c, {
                    label: tr('Modalidade'),
                    tipo: 'select',
                    placeholder: tr('Selecione a modalidade...'),
                    opcoes: OPCOES_MODALIDADE_FORMATADAS,
                });
            }
            if (c.nome === 'status') {
                return Object.assign({}, c, {
                    label: tr('Status'),
                    tipo: 'select',
                    placeholder: tr('Selecione o status...'),
                    opcoes: OPCOES_STATUS_FORMATADAS,
                });
            }
            if (c.nome === 'periodo') {
                return Object.assign({}, c, {
                    placeholder: tr('Ex.: 2026/1'),
                    dica: tr('Ano e semestre (ex.: 2026/1)'),
                });
            }
            if (c.nome === 'tipo' && (idx === 2 || (bloco && bloco.filtro && bloco.filtro.valor === 'curso'))) {
                return Object.assign({}, c, {
                    label: tr('Tipo'),
                    tipo: 'select',
                    dica: tr('Tipologias da CAPES:\nIdioma Estrangeiro/IsF: Capacitação em línguas estrangeiras.\nPLE: Português para Estrangeiros (acolhimento).\nPreparatório: Suporte para PDSE / Cotutela.\nIntercultural/COIL: Aprendizagem colaborativa internacional.'),
                    opcoes: [
                        { valor: 'idioma_estrangeiro', label: tr('Idioma Estrangeiro / IsF') },
                        { valor: 'portugues_estrangeiros', label: tr('Português para Estrangeiros (PLE)') },
                        { valor: 'preparatorio', label: tr('Preparatório (PDSE / Cotutela)') },
                        { valor: 'intercultural', label: tr('Interculturalidade & COIL') },
                    ],
                });
            }
            return c;
        });

        window.CGT_FORM.render(corpo, {
            colecao: (bloco && bloco.colecao) || 'curriculo_internacional',
            id: doc ? doc.id : undefined,
            valores: doc ? Object.assign({}, doc) : undefined,
            titulo: titulo,
            campos: camposModal,
            principais: cadastro.principais,
            fixos: cadastro.fixos,
            exclusivo: true,
            derivar: bloco && bloco.derivar && window.CGT_TABELA && window.CGT_TABELA.DERIVACOES ? window.CGT_TABELA.DERIVACOES[bloco.derivar] : null,
            aberto: true,
            ajuda: bloco && bloco.cadastroAjuda,
            aoSalvar: () => {
                modal.close();
                corpo.innerHTML = '';
                iniciar();
            },
            aoCancelar: () => {
                modal.close();
                corpo.innerHTML = '';
            },
            gravar: bloco && bloco.gravar,
        });

        const btnFechar = modal.querySelector('#ioc-modal-btn-fechar');
        if (btnFechar && !btnFechar._ligado) {
            btnFechar._ligado = true;
            btnFechar.addEventListener('click', () => {
                modal.close();
                corpo.innerHTML = '';
            });
        }
        if (!modal._eventosLigados) {
            modal._eventosLigados = true;
            modal.addEventListener('click', (ev) => {
                if (ev.target === modal) {
                    modal.close();
                    corpo.innerHTML = '';
                }
            });
            modal.addEventListener('close', () => {
                corpo.innerHTML = '';
            });
        }

        modal.showModal();

        const primeiro = corpo.querySelector('input:not([type="hidden"]), select, textarea');
        if (primeiro) primeiro.focus({ preventScroll: true });
    }

    function abrirModalCadastroCasa(doc, cadCfg, blocoCfg, tabIdx) {
        let modal = document.getElementById('casa-modal-cadastro');
        if (!modal) {
            modal = document.createElement('dialog');
            modal.id = 'casa-modal-cadastro';
            modal.className = 'cv-modal casa-modal';
            modal.setAttribute('aria-labelledby', 'casa-modal-titulo');
            modal.innerHTML = ''
                + '<div class="cv-modal-caixa">'
                + '  <header class="cv-modal-header">'
                + '    <div class="cv-modal-header-tit">'
                + '      <i id="casa-modal-icone" class="fi fi-rr-edit" aria-hidden="true"></i>'
                + '      <h3 id="casa-modal-titulo">' + esc(tr('Cadastrar')) + '</h3>'
                + '    </div>'
                + '    <button type="button" class="cv-modal-fechar" id="casa-modal-btn-fechar" aria-label="' + esc(tr('Fechar modal')) + '">'
                + '      <i class="fi fi-rr-cross" aria-hidden="true"></i>'
                + '    </button>'
                + '  </header>'
                + '  <div class="cv-modal-body" id="casa-modal-corpo"></div>'
                + '</div>';
            document.body.appendChild(modal);
        }

        let bloco = blocoCfg;
        let idx = typeof tabIdx === 'number' ? tabIdx : -1;
        if (!bloco && DIM && Array.isArray(DIM.blocos)) {
            if (idx >= 0 && DIM.blocos[idx]) {
                bloco = DIM.blocos[idx];
            } else if (doc) {
                if (doc.registro === 'acolhimento' || (blocoCfg && blocoCfg.filtro && blocoCfg.filtro.valor === 'acolhimento')) {
                    bloco = DIM.blocos[2];
                    idx = 2;
                } else if (doc.identificador || doc.categoria || doc.natureza_vinculo || (blocoCfg && blocoCfg.colecao === 'presencas_internacionais')) {
                    bloco = DIM.blocos[1];
                    idx = 1;
                } else {
                    bloco = DIM.blocos[0];
                    idx = 0;
                }
            } else {
                const tabAtiva = typeof window.CGT_CASA_ABA_ATIVA === 'function' ? window.CGT_CASA_ABA_ATIVA() : 0;
                idx = tabAtiva;
                bloco = DIM.blocos[tabAtiva] || DIM.blocos[0];
            }
        }
        if (idx < 0 && bloco && DIM && Array.isArray(DIM.blocos)) {
            idx = DIM.blocos.indexOf(bloco);
        }

        if (idx === 0 || (bloco && bloco.filtro && bloco.filtro.valor === 'evento') || (doc && doc.registro === 'evento')) {
            const rede = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
                || (window.CGT && window.CGT.REDE)
                || '';
            const retorno = window.location.pathname + window.location.search + window.location.hash;
            const params = new URLSearchParams();
            if (rede) params.set('rede', rede);
            params.set('colecao', (bloco && bloco.colecao) || 'curriculo_internacional');
            params.set('variante', 'evento');
            if (doc && doc.id != null && doc.id !== '') {
                params.set('id', String(doc.id));
            }
            if (retorno) {
                params.set('retorno', retorno);
            }
            window.location.href = '/redes/cadastro.html?' + params.toString();
            return;
        }

        if (idx === 2 || (bloco && bloco.filtro && bloco.filtro.valor === 'acolhimento') || (doc && doc.registro === 'acolhimento')) {
            const rede = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
                || (window.CGT && window.CGT.REDE)
                || '';
            const retorno = window.location.pathname + window.location.search + window.location.hash;
            const params = new URLSearchParams();
            if (rede) params.set('rede', rede);
            params.set('colecao', (bloco && bloco.colecao) || 'curriculo_internacional');
            params.set('variante', 'acolhimento');
            if (doc && doc.id != null && doc.id !== '') {
                params.set('id', String(doc.id));
            }
            if (retorno) {
                params.set('retorno', retorno);
            }
            window.location.href = '/redes/cadastro.html?' + params.toString();
            return;
        }

        if (idx === 1 || (bloco && bloco.colecao === 'presencas_internacionais')) {
            const rede = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
                || (window.CGT && window.CGT.REDE)
                || '';
            const retorno = window.location.pathname + window.location.search + window.location.hash;
            const params = new URLSearchParams();
            if (rede) params.set('rede', rede);
            params.set('colecao', 'presencas_internacionais');
            if (doc && doc.id != null && doc.id !== '') {
                params.set('id', String(doc.id));
            }
            if (retorno) {
                params.set('retorno', retorno);
            }
            window.location.href = '/redes/cadastro.html?' + params.toString();
            return;
        }

        const cadastro = cadCfg || (bloco && window.CGT_TABELA && window.CGT_TABELA.cadastroDoBloco && window.CGT_TABELA.cadastroDoBloco(bloco, estado.sessao));
        if (!cadastro) return;

        let nomeItem = tr('Item');
        let iconeCls = 'fi-rr-edit';
        if (idx === 0 || (bloco && bloco.filtro && bloco.filtro.valor === 'evento')) {
            nomeItem = tr('Evento');
            iconeCls = 'fi-rr-calendar-star';
        } else if (idx === 1 || (bloco && bloco.colecao === 'presencas_internacionais')) {
            nomeItem = tr('Estrangeiro Presente');
            iconeCls = 'fi-rr-user-graduate';
        } else if (idx === 2 || (bloco && bloco.filtro && bloco.filtro.valor === 'acolhimento')) {
            nomeItem = tr('Ação de Acolhimento');
            iconeCls = 'fi-rr-hand-holding-heart';
        }

        const titulo = doc ? tr('Editar %{item}', { item: nomeItem }) : tr('Cadastrar %{item}', { item: nomeItem });

        const titElem = modal.querySelector('#casa-modal-titulo');
        if (titElem) titElem.textContent = titulo;

        const iconeElem = modal.querySelector('#casa-modal-icone');
        if (iconeElem) iconeElem.className = 'fi ' + iconeCls;

        const corpo = modal.querySelector('#casa-modal-corpo');
        if (!corpo) return;
        corpo.innerHTML = '';

        const OPCOES_TIPO_EVENTO = [
            { valor: 'seminario', label: tr('Seminário') },
            { valor: 'congresso', label: tr('Congresso') },
            { valor: 'conferencia', label: tr('Conferência') },
            { valor: 'reuniao_rede', label: tr('Reunião da Rede') },
            { valor: 'aula_magna', label: tr('Aula Magna') },
            { valor: 'coloquio', label: tr('Colóquio') },
        ];

        const OPCOES_MODALIDADE = [
            { valor: 'presencial', label: tr('Presencial no Campus') },
            { valor: 'virtual', label: tr('Virtual / COIL') },
            { valor: 'hibrido', label: tr('Híbrido') },
        ];

        const OPCOES_CATEGORIA_PRESENCA = [
            { valor: 'docente', label: tr('Docente') },
            { valor: 'pesquisador', label: tr('Pesquisador') },
            { valor: 'pos_graduando', label: tr('Pós-Graduando') },
            { valor: 'tecnico', label: tr('Técnico') },
        ];

        const OPCOES_VINCULO = [
            { valor: 'visitante', label: tr('Visitante') },
            { valor: 'regular', label: tr('Regular / Contratado') },
            { valor: 'pesquisador_convidado', label: tr('Pesquisador Convidado') },
            { valor: 'bolsista', label: tr('Bolsista de Pós-Doutorado') },
            { valor: 'outro', label: tr('Outro') },
        ];

        const OPCOES_TIPO_ACOLHIMENTO = [
            { valor: 'ALJ', label: tr('ALJ — Alojamento / Moradia') },
            { valor: 'AUX', label: tr('AUX — Apoio financeiro / material') },
            { valor: 'PSI', label: tr('PSI — Apoio psicossocial') },
            { valor: 'PLE', label: tr('PLE — Português para estrangeiros') },
            { valor: 'VAM', label: tr('VAM — Visitas e adaptação migratória / regularização') },
        ];

        const OPCOES_PERIODICIDADE = [
            { valor: 'continuo', label: tr('Fluxo Contínuo') },
            { valor: 'semestral', label: tr('Semestral') },
            { valor: 'anual', label: tr('Anual') },
            { valor: 'pontual', label: tr('Ação Pontual') },
        ];

        const camposOrig = (cadastro && cadastro.campos) || [];
        const camposModal = camposOrig.map(c => {
            if ((c.nome === 'tipo_evento' || c.nome === 'tipo') && idx === 0) {
                return Object.assign({}, c, {
                    label: tr('Tipo de Evento'),
                    tipo: 'select',
                    opcoes: OPCOES_TIPO_EVENTO,
                });
            }
            if (c.nome === 'modalidade') {
                return Object.assign({}, c, {
                    label: tr('Formato / Modalidade'),
                    tipo: 'select',
                    opcoes: OPCOES_MODALIDADE,
                });
            }
            if (c.nome === 'categoria' && idx === 1) {
                return Object.assign({}, c, {
                    label: tr('Categoria'),
                    tipo: 'select',
                    opcoes: OPCOES_CATEGORIA_PRESENCA,
                });
            }
            if (c.nome === 'natureza_vinculo') {
                return Object.assign({}, c, {
                    label: tr('Natureza do Vínculo'),
                    tipo: 'select',
                    opcoes: OPCOES_VINCULO,
                });
            }
            if (c.nome === 'tipo' && idx === 2) {
                return Object.assign({}, c, {
                    label: tr('Tipo / Eixo de Acolhimento'),
                    tipo: 'select',
                    opcoes: OPCOES_TIPO_ACOLHIMENTO,
                });
            }
            if (c.nome === 'periodicidade' && idx === 2) {
                return Object.assign({}, c, {
                    label: tr('Periodicidade'),
                    tipo: 'select',
                    opcoes: OPCOES_PERIODICIDADE,
                });
            }
            if (c.nome === 'paises_representados' || c.nome === 'pais_origem' || c.nome === 'paises') {
                return Object.assign({}, c, {
                    placeholder: tr('Ex.: França, Alemanha, Portugal'),
                });
            }
            return c;
        });

        const fixos = Object.assign({}, cadastro.fixos || {});
        if (idx === 0) fixos.registro = 'evento';
        else if (idx === 2) fixos.registro = 'acolhimento';

        const colecao = (bloco && bloco.colecao) || (idx === 1 ? 'presencas_internacionais' : 'curriculo_internacional');

        window.CGT_FORM.render(corpo, {
            colecao: colecao,
            id: doc ? doc.id : undefined,
            valores: doc ? Object.assign({}, doc) : undefined,
            titulo: titulo,
            campos: camposModal,
            principais: cadastro.principais,
            fixos: fixos,
            exclusivo: true,
            derivar: bloco && bloco.derivar && window.CGT_TABELA && window.CGT_TABELA.DERIVACOES ? window.CGT_TABELA.DERIVACOES[bloco.derivar] : null,
            aberto: true,
            ajuda: bloco && bloco.cadastroAjuda,
            aoSalvar: () => {
                modal.close();
                corpo.innerHTML = '';
                iniciar();
            },
            aoCancelar: () => {
                modal.close();
                corpo.innerHTML = '';
            },
            gravar: bloco && bloco.gravar,
        });

        const btnFechar = modal.querySelector('#casa-modal-btn-fechar');
        if (btnFechar && !btnFechar._ligado) {
            btnFechar._ligado = true;
            btnFechar.addEventListener('click', () => {
                modal.close();
                corpo.innerHTML = '';
            });
        }
        if (!modal._eventosLigados) {
            modal._eventosLigados = true;
            modal.addEventListener('click', (ev) => {
                if (ev.target === modal) {
                    modal.close();
                    corpo.innerHTML = '';
                }
            });
            modal.addEventListener('close', () => {
                corpo.innerHTML = '';
            });
        }

        modal.showModal();

        const primeiro = corpo.querySelector('input:not([type="hidden"]), select, textarea');
        if (primeiro) primeiro.focus({ preventScroll: true });
    }

    window.CGT_CASA_ABRIR_CADASTRO = function (tabIdx) {
        const idx = (typeof tabIdx === 'number') ? tabIdx : (window.CGT_CASA_ABA_ATIVA ? window.CGT_CASA_ABA_ATIVA() : 0);
        abrirModalCadastroCasa(null, null, DIM && DIM.blocos && DIM.blocos[idx], idx);
    };

    function abrirModalCadastroMobilidade(doc, cadCfg, blocoCfg, tabIdx) {
        let modal = document.getElementById('mob-modal-cadastro');
        if (!modal) {
            modal = document.createElement('dialog');
            modal.id = 'mob-modal-cadastro';
            modal.className = 'cv-modal mob-modal';
            modal.setAttribute('aria-labelledby', 'mob-modal-titulo');
            modal.innerHTML = ''
                + '<div class="cv-modal-caixa">'
                + '  <header class="cv-modal-header">'
                + '    <div class="cv-modal-header-tit">'
                + '      <i id="mob-modal-icone" class="fi fi-rr-edit" aria-hidden="true"></i>'
                + '      <h3 id="mob-modal-titulo">' + esc(tr('Cadastrar')) + '</h3>'
                + '    </div>'
                + '    <button type="button" class="cv-modal-fechar" id="mob-modal-btn-fechar" aria-label="' + esc(tr('Fechar modal')) + '">'
                + '      <i class="fi fi-rr-cross" aria-hidden="true"></i>'
                + '    </button>'
                + '  </header>'
                + '  <div class="cv-modal-body" id="mob-modal-corpo"></div>'
                + '</div>';
            document.body.appendChild(modal);
        }

        let bloco = blocoCfg;
        let idx = typeof tabIdx === 'number' ? tabIdx : -1;
        if (!bloco && DIM && Array.isArray(DIM.blocos)) {
            if (idx >= 0 && DIM.blocos[idx]) {
                bloco = DIM.blocos[idx];
            } else if (doc) {
                if (doc.beneficiario || doc.dias_autorizados != null || (blocoCfg && blocoCfg.colecao === 'afastamentos')) {
                    bloco = DIM.blocos[2];
                    idx = 2;
                } else if (doc.vagas != null || doc.numero || (blocoCfg && blocoCfg.colecao === 'editais_internos')) {
                    bloco = DIM.blocos[1];
                    idx = 1;
                } else {
                    bloco = DIM.blocos[0];
                    idx = 0;
                }
            } else {
                const tabAtiva = (typeof window.CGT_MOB_ABA_ATIVA === 'function') ? window.CGT_MOB_ABA_ATIVA() : 0;
                idx = tabAtiva >= 0 ? tabAtiva : 0;
                bloco = DIM.blocos[idx] || DIM.blocos[0];
            }
        }
        if (idx < 0 && bloco && DIM && Array.isArray(DIM.blocos)) {
            idx = DIM.blocos.indexOf(bloco);
        }

        if (idx === 0 || idx === 1 || idx === 2 || (bloco && (bloco.colecao === 'diagnostico_mobilidade' || bloco.colecao === 'editais_internos' || bloco.colecao === 'afastamentos'))) {
            const colecaoDest = (bloco && bloco.colecao) || (idx === 1 ? 'editais_internos' : (idx === 2 ? 'afastamentos' : 'diagnostico_mobilidade'));
            const rede = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
                || (window.CGT && window.CGT.REDE)
                || '';
            const retorno = window.location.pathname + window.location.search + window.location.hash;
            const params = new URLSearchParams();
            if (rede) params.set('rede', rede);
            params.set('colecao', colecaoDest);
            if (doc && doc.id != null && doc.id !== '') {
                params.set('id', String(doc.id));
            }
            if (retorno) {
                params.set('retorno', retorno);
            }
            window.location.href = '/redes/cadastro.html?' + params.toString();
            return;
        }

        const cadastro = cadCfg || (bloco && window.CGT_TABELA && window.CGT_TABELA.cadastroDoBloco && window.CGT_TABELA.cadastroDoBloco(bloco, estado.sessao));
        if (!cadastro) return;

        let nomeItem = tr('Registro de Mobilidade');
        let iconeCls = 'fi-rr-plane';
        if (idx === 0) {
            nomeItem = tr('Linha de Base de Mobilidade (2017–2024)');
            iconeCls = 'fi-rr-chart-histogram';
        } else if (idx === 1) {
            nomeItem = tr('Chamada Interna de Mobilidade');
            iconeCls = 'fi-rr-document-signed';
        } else if (idx === 2) {
            nomeItem = tr('Afastamento / Concessão');
            iconeCls = 'fi-rr-plane-departure';
        }

        const titulo = doc
            ? tr('Editar %{item}', { item: nomeItem })
            : (idx === 2 ? tr('Registrar %{item}', { item: nomeItem }) : tr('Cadastrar %{item}', { item: nomeItem }));

        const titElem = modal.querySelector('#mob-modal-titulo');
        if (titElem) titElem.textContent = titulo;

        const iconeElem = modal.querySelector('#mob-modal-icone');
        if (iconeElem) iconeElem.className = 'fi ' + iconeCls;

        const corpo = modal.querySelector('#mob-modal-corpo');
        if (!corpo) return;
        corpo.innerHTML = '';

        const fixos = Object.assign({}, cadastro.fixos || {});
        const colecao = (bloco && bloco.colecao) || (idx === 1 ? 'editais_internos' : (idx === 2 ? 'afastamentos' : 'diagnostico_mobilidade'));

        window.CGT_FORM.render(corpo, {
            colecao: colecao,
            id: doc ? doc.id : undefined,
            valores: doc ? Object.assign({}, doc) : undefined,
            titulo: titulo,
            campos: cadastro.campos,
            principais: cadastro.principais,
            fixos: fixos,
            exclusivo: cadastro.exclusivo,
            aberto: true,
            ajuda: bloco && bloco.cadastroAjuda,
            aoSalvar: () => {
                modal.close();
                corpo.innerHTML = '';
                iniciar();
            },
            aoCancelar: () => {
                modal.close();
                corpo.innerHTML = '';
            },
            gravar: bloco && bloco.gravar,
        });

        const btnFechar = modal.querySelector('#mob-modal-btn-fechar');
        if (btnFechar && !btnFechar._ligado) {
            btnFechar._ligado = true;
            btnFechar.addEventListener('click', () => {
                modal.close();
                corpo.innerHTML = '';
            });
        }
        if (!modal._eventosLigados) {
            modal._eventosLigados = true;
            modal.addEventListener('click', (ev) => {
                if (ev.target === modal) {
                    modal.close();
                    corpo.innerHTML = '';
                }
            });
            modal.addEventListener('close', () => {
                corpo.innerHTML = '';
            });
        }

        modal.showModal();

        const primeiro = corpo.querySelector('input:not([type="hidden"]), select, textarea');
        if (primeiro) primeiro.focus({ preventScroll: true });
    }

    window.CGT_COOP_ABRIR_CADASTRO = function (tabIdx) {
        const idx = Number(tabIdx) || 0;
        const btn = document.getElementById('coop-aba-' + idx);
        if (btn) btn.click();
        abrirModalCadastroConvenio(null, null, DIM && DIM.blocos && DIM.blocos[idx]);
    };
    window.CGT_COOP_ABRIR_REGISTRO = function (id) {
        const doc = (estado.dados.convenios || []).find(d => String(d.id) === String(id));
        if (doc) abrirModalCadastroConvenio(doc, null, DIM && DIM.blocos && DIM.blocos[0]);
    };

    window.CGT_MOBILIDADE_ABRIR_CADASTRO = function (tabIdx) {
        const idx = (typeof tabIdx === 'number') ? tabIdx : (window.CGT_MOB_ABA_ATIVA ? window.CGT_MOB_ABA_ATIVA() : 0);
        abrirModalCadastroMobilidade(null, null, DIM && DIM.blocos && DIM.blocos[idx], idx);
    };

    function abrirModalCadastroParceria(doc, cadCfg, blocoCfg) {
        const bloco = blocoCfg || (DIM && DIM.blocos && DIM.blocos[0]);
        const colecaoDest = (bloco && bloco.colecao) || 'setor_nao_academico';
        const rede = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
            || (window.CGT && window.CGT.REDE)
            || '';
        const retorno = window.location.pathname + window.location.search + window.location.hash;
        const params = new URLSearchParams();
        if (rede) params.set('rede', rede);
        params.set('colecao', colecaoDest);
        if (doc && doc.id != null && doc.id !== '') {
            params.set('id', String(doc.id));
        }
        if (retorno) {
            params.set('retorno', retorno);
        }
        window.location.href = '/redes/cadastro.html?' + params.toString();
    }

    function abrirModalCadastroProducaoImpacto(doc, cadCfg, blocoCfg) {
        const bloco = blocoCfg || (DIM && DIM.blocos && DIM.blocos[1]);
        const colecaoDest = (bloco && bloco.colecao) || 'producoes_impacto_sociedade';
        const rede = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
            || (window.CGT && window.CGT.REDE)
            || '';
        const retorno = window.location.pathname + window.location.search + window.location.hash;
        const params = new URLSearchParams();
        if (rede) params.set('rede', rede);
        params.set('colecao', colecaoDest);
        if (doc && doc.id != null && doc.id !== '') {
            params.set('id', String(doc.id));
        }
        if (retorno) {
            params.set('retorno', retorno);
        }
        window.location.href = '/redes/cadastro.html?' + params.toString();
    }

    function abrirModalCadastroSetorNaoAcademico(doc, cadCfg, blocoCfg, tabIdx) {
        let idx = typeof tabIdx === 'number' ? tabIdx : -1;
        if (idx < 0) {
            if (blocoCfg && (blocoCfg.colecao === 'producoes_impacto_sociedade' || (blocoCfg.titulo && blocoCfg.titulo.toLowerCase().includes('produç')))) {
                idx = 1;
            } else if (doc && (doc.tipo_producao || doc.impacto_gerado)) {
                idx = 1;
            } else {
                const nav = document.getElementById('sna-tabs-nav');
                const btnAtivo = nav ? nav.querySelector('.ioc-tab-btn.active') : null;
                idx = btnAtivo ? Number(btnAtivo.getAttribute('data-tab') || 0) : 0;
            }
        }
        if (idx === 1) {
            abrirModalCadastroProducaoImpacto(doc, cadCfg, blocoCfg || (DIM && DIM.blocos && DIM.blocos[1]));
        } else {
            abrirModalCadastroParceria(doc, cadCfg, blocoCfg || (DIM && DIM.blocos && DIM.blocos[0]));
        }
    }

    window.CGT_SETOR_NAO_ACADEMICO_ABRIR_CADASTRO = function (tabIdx) {
        const idx = (typeof tabIdx === 'number') ? tabIdx : 0;
        abrirModalCadastroSetorNaoAcademico(null, null, DIM && DIM.blocos && DIM.blocos[idx], idx);
    };

    var GOV_MODAL_TABS = {
        governanca_ies: [
            { label: 'Identificação',          campos: ['ies', 'ano'] },
            { label: 'Infraestrutura',         campos: ['unidade_ri', 'centro_linguistico', 'recursos'] },
            { label: 'Dados Complementares',   campos: 'gaveta' },
        ],
        riscos: [
            { label: 'Identificação do Risco', campos: ['titulo', 'categoria', 'probabilidade', 'impacto'] },
            { label: 'Mitigação e Controle',   campos: ['responsavel', 'status', 'mitigacao'] },
        ],
        comunicacao: [
            { label: 'Dados Gerais',           campos: ['titulo', 'tipo', 'canal', 'ies', 'data', 'idioma'] },
            { label: 'Publicação',             campos: ['link', 'cita_capes'] },
            { label: 'Mais Detalhes',          campos: 'gaveta' },
        ],
    };

    var GOV_MODAL_SECOES = {
        plano_acao_pei: [
            { campos: ['ies', 'status', 'ato_normativo'] },
            { campos: ['data_envio', 'ano_inicio', 'ano_fim', 'arquivo', 'link_publico'] },
            {
                titulo: 'Eixos Contemplados no Plano',
                icone: 'fi-rr-crosshairs',
                obrigatorio: true,
                dica: 'Selecione as prioridades e eixos estratégicos contemplados no plano submetido à CAPES.',
                campos: ['eixos', 'metas_resumo']
            },
        ],
    };

    function govModalAplicarSecoes(corpo, navEl, secoes) {
        navEl.style.display = 'none';
        var grade = corpo.querySelector('.fc-grade');
        if (!grade) return;
        secoes.forEach(function (sec) {
            var primeiro = null;
            sec.campos.forEach(function (c) {
                var lbl = grade.querySelector('label[data-campo="' + c + '"]');
                if (lbl && !primeiro) primeiro = lbl;
            });
            if (!primeiro) return;

            if (sec.divisor) {
                var hr = document.createElement('hr');
                hr.className = 'gov-modal-divisor';
                grade.insertBefore(hr, primeiro);
                return;
            }

            if (!sec.titulo) return;

            var h = document.createElement('h4');
            h.className = 'gov-modal-secao';
            var iconeHtml = sec.icone ? '<i class="' + sec.icone + '" aria-hidden="true"></i> ' : '';
            var reqHtml = sec.obrigatorio ? '<span class="mb-req" style="color:#dc2626;font-weight:700;margin-left:2px;">*</span>' : '';
            var dicaTrad = sec.dica ? tr(sec.dica) : '';
            var dicaHtml = dicaTrad
                ? ' <span class="fc-campo-ajuda" tabindex="0" role="button" aria-label="' + esc(dicaTrad) + '">'
                    + '<i class="fi fi-rr-interrogation" aria-hidden="true"></i>'
                    + '<span class="fc-tooltip" role="tooltip"><span class="fc-tooltip-item">' + esc(dicaTrad) + '</span></span>'
                  + '</span>'
                : '';
            h.innerHTML = iconeHtml + '<span>' + esc(tr(sec.titulo)) + '</span>' + reqHtml + dicaHtml;
            grade.insertBefore(h, primeiro);
        });
    }

    function govModalAplicarTabs(corpo, navEl, colecao) {
        if (GOV_MODAL_SECOES[colecao]) { govModalAplicarSecoes(corpo, navEl, GOV_MODAL_SECOES[colecao]); return; }
        var grupos = GOV_MODAL_TABS[colecao];
        if (!grupos || grupos.length <= 1) { navEl.style.display = 'none'; return; }
        navEl.style.display = '';

        var grade   = corpo.querySelector('.fc-grade');
        var fcMais  = corpo.querySelector('.fc-mais');
        if (!grade) return;

        var campoTab = {};
        grupos.forEach(function (g, i) {
            if (Array.isArray(g.campos)) g.campos.forEach(function (c) { campoTab[c] = i; });
        });

        grade.querySelectorAll('label[data-campo]').forEach(function (lbl) {
            var t = campoTab[lbl.getAttribute('data-campo')];
            if (t !== undefined) lbl.setAttribute('data-gov-tab', String(t));
        });

        var gavataIdx = grupos.findIndex(function (g) { return g.campos === 'gaveta'; });
        if (fcMais && gavataIdx >= 0) {
            fcMais.setAttribute('data-gov-tab', String(gavataIdx));
            fcMais.hidden = true;
        }

        grade.setAttribute('data-gov-active-tab', '0');

        navEl.innerHTML = '';
        grupos.forEach(function (g, i) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'gov-modal-tab-btn' + (i === 0 ? ' active' : '');
            btn.setAttribute('role', 'tab');
            btn.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
            btn.setAttribute('data-gov-tab', String(i));
            btn.textContent = tr(g.label);
            btn.addEventListener('click', function () {
                navEl.querySelectorAll('.gov-modal-tab-btn').forEach(function (b) {
                    var ativo = b.getAttribute('data-gov-tab') === String(i);
                    b.classList.toggle('active', ativo);
                    b.setAttribute('aria-selected', ativo ? 'true' : 'false');
                });
                grade.setAttribute('data-gov-active-tab', String(i));
                if (fcMais && gavataIdx >= 0) fcMais.hidden = (i !== gavataIdx);

                var corpoEl = navEl.closest('.gov-modal-layout');
                var scrollEl = corpoEl && corpoEl.querySelector('.gov-modal-corpo');
                if (scrollEl) scrollEl.scrollTop = 0;
            });
            navEl.appendChild(btn);
        });
    }

    function govModalLigarValidacaoPei(corpo, modal, doc) {
        var form = corpo.querySelector('form');
        var btnSalvar = modal.querySelector('#gov-modal-btn-salvar');
        if (!form || !btnSalvar) return;

        var grade = form.querySelector('.fc-grade');
        var navEl = modal.querySelector('#gov-modal-tabs-nav');
        var btnCancelar = modal.querySelector('#gov-modal-btn-cancelar');
        var salvarHtmlOrig = btnSalvar.getAttribute('data-html-orig');
        if (!salvarHtmlOrig) { salvarHtmlOrig = btnSalvar.innerHTML; btnSalvar.setAttribute('data-html-orig', salvarHtmlOrig); }
        var passo = 1, estado1 = false, estado2 = false;
        if (!grade || !navEl || !btnCancelar) return;

        // 1. Container para o badge de leitura do papel da IES
        var lblIes = form.querySelector('label[data-campo="ies"]');
        var containerPapel = document.createElement('div');
        containerPapel.id = 'fc-ies-papel-container';
        containerPapel.className = 'fc-ies-papel-wrap';
        containerPapel.style.display = 'none';
        containerPapel.innerHTML = ''
            + '<span class="tb-badge tb-info" id="fc-ies-papel-badge">'
            + '  <i class="fi fi-rr-shield-check" aria-hidden="true"></i>'
            + '  <span id="fc-ies-papel-texto"></span>'
            + '</span>'
            + '<span class="fc-ies-papel-dica">' + esc(tr('Papel institucional previamente cadastrado na Rede')) + '</span>';
        if (lblIes && lblIes.nextSibling) {
            lblIes.parentNode.insertBefore(containerPapel, lblIes.nextSibling);
        } else if (grade) {
            grade.appendChild(containerPapel);
        }

        // 2. Container para o erro inline de vigência
        var lblAnoFim = form.querySelector('label[data-campo="ano_fim"]');
        var erroVig = document.createElement('div');
        erroVig.id = 'fc-erro-vigencia';
        erroVig.className = 'fc-erro-inline';
        erroVig.style.display = 'none';
        erroVig.setAttribute('role', 'alert');
        erroVig.innerHTML = '<i class="fi fi-rr-exclamation" aria-hidden="true"></i> ' + esc(tr('O Ano de Término da Vigência deve ser maior ou igual ao Ano de Início.'));
        if (lblAnoFim && lblAnoFim.nextSibling) {
            lblAnoFim.parentNode.insertBefore(erroVig, lblAnoFim.nextSibling);
        } else if (grade) {
            grade.appendChild(erroVig);
        }

        function atualizarPapel(sigla) {
            var s = String(sigla || '').trim().toUpperCase();
            var txtEl = containerPapel.querySelector('#fc-ies-papel-texto');
            var badgeEl = containerPapel.querySelector('#fc-ies-papel-badge');
            if (!s || !txtEl || !badgeEl) {
                containerPapel.style.display = 'none';
                return;
            }
            if (doc && String(doc.ies || '').toUpperCase() === s && doc.papel) {
                renderizarPapel(doc.papel);
                return;
            }
            if (window.CGT_TABELA && window.CGT_TABELA.DERIVACOES && window.CGT_TABELA.DERIVACOES.papelDaIes) {
                window.CGT_TABELA.DERIVACOES.papelDaIes({ ies: s }).then(function (res) {
                    if (res && res.papel) renderizarPapel(res.papel);
                    else containerPapel.style.display = 'none';
                }).catch(function () { containerPapel.style.display = 'none'; });
            }

            function renderizarPapel(papel) {
                var ehCoord = String(papel).toLowerCase().indexOf('coord') >= 0;
                txtEl.textContent = ehCoord ? tr('IES Coordenadora da Rede') : tr('IES Associada à Rede');
                badgeEl.className = 'tb-badge ' + (ehCoord ? 'tb-ok' : 'tb-neutro');
                containerPapel.style.display = 'flex';
            }
        }

        function reavaliarTudo() {
            var iesVal = String(form.elements['ies'] ? form.elements['ies'].value : '').trim();
            var statusVal = String(form.elements['status'] ? form.elements['status'].value : '').trim();
            var ehAprovado = statusVal.indexOf('aprovado') === 0;

            // Condicional de obrigatoriedade do Ato Normativo e Arquivo
            var lblAto = form.querySelector('label[data-campo="ato_normativo"]');
            var inpAto = form.elements['ato_normativo'];
            if (lblAto) lblAto.classList.toggle('gov-oculto', !ehAprovado);
            if (lblAto && inpAto) {
                var rotAto = lblAto.querySelector('.fc-rot');
                var reqAto = rotAto ? rotAto.querySelector('.mb-req') : null;
                if (ehAprovado) {
                    inpAto.required = true;
                    if (!reqAto && rotAto) rotAto.insertAdjacentHTML('beforeend', '<span class="mb-req">*</span>');
                } else {
                    inpAto.required = false;
                    if (reqAto) reqAto.remove();
                }
            }

            var lblArq = form.querySelector('label[data-campo="arquivo"]');
            var inpArq = form.querySelector('input[name="arquivo"]');
            if (lblArq) {
                var rotArq = lblArq.querySelector('.fc-rot');
                var reqArq = rotArq ? rotArq.querySelector('.mb-req') : null;
                if (ehAprovado) {
                    if (!reqArq && rotArq) rotArq.insertAdjacentHTML('beforeend', '<span class="mb-req">*</span>');
                } else {
                    if (reqArq) reqArq.remove();
                }
            }

            // Validação da Vigência
            var selAnoIni = form.elements['ano_inicio'];
            var selAnoFim = form.elements['ano_fim'];
            var anoIni = Number(selAnoIni ? selAnoIni.value : 0);
            var anoFim = Number(selAnoFim ? selAnoFim.value : 0);
            var vigenciaValida = true;

            if (anoIni > 0 && anoFim > 0 && anoFim < anoIni) {
                vigenciaValida = false;
                erroVig.style.display = 'flex';
                if (selAnoFim) selAnoFim.setAttribute('aria-invalid', 'true');
            } else {
                erroVig.style.display = 'none';
                if (selAnoFim) selAnoFim.removeAttribute('aria-invalid');
            }

            // Data de publicação (DD/MM/AAAA)
            var dtVal = String(form.elements['data_envio'] ? form.elements['data_envio'].value : '').trim();
            var dataValida = dtVal.length === 10;

            // Ato normativo
            var atoVal = String(inpAto ? inpAto.value : '').trim();
            var atoValido = !ehAprovado || atoVal.length > 0;

            // Arquivo
            var temArquivo = (inpArq && inpArq.files && inpArq.files.length > 0) || !!(doc && doc.arquivo);
            var arquivoValido = !ehAprovado || temArquivo;

            // Eixos (pelo menos 1 selecionado)
            var chksEixos = form.querySelectorAll('.fc-check[data-campo="eixos"] input[type="checkbox"]:checked');
            var eixosValidos = chksEixos.length > 0;

            var valido1 = iesVal !== '' &&
                          statusVal !== '' &&
                          dataValida &&
                          anoIni > 0 &&
                          anoFim > 0 &&
                          vigenciaValida &&
                          atoValido &&
                          arquivoValido;
            var valido2 = eixosValidos;
            estado1 = valido1;
            estado2 = valido2;
            atualizarBotoes();
        }

        function atualizarBotoes() {
            var ok = passo === 1 ? estado1 : (estado1 && estado2);
            btnSalvar.disabled = !ok;
            if (ok) {
                btnSalvar.removeAttribute('title');
            } else {
                btnSalvar.setAttribute('title', passo === 1
                    ? tr('Preencha os campos obrigatórios (*) desta etapa para avançar.')
                    : tr('Selecione pelo menos um eixo para salvar.'));
            }
            if (navEl) {
                var b2 = navEl.querySelector('[data-gov-passo="2"]');
                if (b2) {
                    b2.setAttribute('aria-disabled', estado1 ? 'false' : 'true');
                    b2.title = estado1 ? '' : tr('Preencha os campos obrigatórios da Etapa 1 para avançar.');
                }
            }
        }

        function irParaPasso(n) {
            if (n === 2 && !estado1) return;
            passo = n;
            grade.setAttribute('data-gov-active-tab', String(n - 1));
            navEl.querySelectorAll('.gov-modal-tab-btn').forEach(function (b) {
                var ativo = b.getAttribute('data-gov-passo') === String(n);
                b.classList.toggle('active', ativo);
                b.setAttribute('aria-selected', ativo ? 'true' : 'false');
            });
            grade.querySelectorAll('h4.gov-modal-secao, .fc-ies-papel-wrap, .fc-erro-inline').forEach(function (el) {
                var ehPasso2 = el.classList.contains('gov-modal-secao');
                el.classList.toggle('gov-oculto', ehPasso2 ? n !== 2 : n !== 1);
            });
            if (n === 1) {
                btnSalvar.innerHTML = esc(tr('Próximo')) + ' <span aria-hidden="true">→</span>';
                btnCancelar.innerHTML = esc(tr('Cancelar'));
            } else {
                btnSalvar.innerHTML = salvarHtmlOrig;
                btnCancelar.innerHTML = '<span aria-hidden="true">←</span> ' + esc(tr('Voltar'));
            }
            var sc = corpo; if (sc) sc.scrollTop = 0;
            atualizarBotoes();
            var primeiroEl = grade.querySelector('label[data-gov-tab="' + (n - 1) + '"]:not(.gov-oculto) input:not([type="hidden"]), label[data-gov-tab="' + (n - 1) + '"]:not(.gov-oculto) select');
            if (primeiroEl && n === 2) { var chk = grade.querySelector('.fc-check-item input'); if (chk) chk.focus({ preventScroll: true }); }
        }

        // Stepper de 2 etapas
        var PASSO1 = ['ies', 'status', 'ato_normativo', 'data_envio', 'ano_inicio', 'ano_fim', 'arquivo', 'link_publico'];
        var PASSO2 = ['eixos', 'metas_resumo'];
        PASSO1.forEach(function (c) { var l = grade.querySelector('label[data-campo="' + c + '"]'); if (l) l.setAttribute('data-gov-tab', '0'); });
        PASSO2.forEach(function (c) { var l = grade.querySelector('label[data-campo="' + c + '"]'); if (l) l.setAttribute('data-gov-tab', '1'); });
        navEl.innerHTML = '';
        [['1', tr('1. Dados Institucionais e Documentação')], ['2', tr('2. Eixos Estratégicos e Metas')]].forEach(function (par) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'gov-modal-tab-btn' + (par[0] === '1' ? ' active' : '');
            btn.setAttribute('role', 'tab');
            btn.setAttribute('aria-selected', par[0] === '1' ? 'true' : 'false');
            btn.setAttribute('data-gov-passo', par[0]);
            btn.textContent = par[1];
            btn.addEventListener('click', function () { irParaPasso(Number(par[0])); });
            navEl.appendChild(btn);
        });
        navEl.style.display = '';
        modal._peiNext = function () { if (passo === 1) irParaPasso(2); };
        modal._peiBack = function () { irParaPasso(1); };
        modal._peiPasso = function () { return passo; };
        irParaPasso(1);

        var selIes = form.elements['ies'];
        if (selIes) {
            selIes.addEventListener('change', function () {
                atualizarPapel(selIes.value);
                reavaliarTudo();
            });
            setTimeout(function () { atualizarPapel(selIes.value); }, 120);
        }

        form.addEventListener('input', reavaliarTudo);
        form.addEventListener('change', reavaliarTudo);
        form.addEventListener('click', function (ev) {
            if (ev.target && ev.target.type === 'checkbox') setTimeout(reavaliarTudo, 0);
        });

        setTimeout(reavaliarTudo, 180);
    }

    function abrirModalCadastroGovernanca(doc, cadCfg, blocoCfg, tabIdx) {
        var idx = typeof tabIdx === 'number' ? tabIdx : -1;

        if (!blocoCfg && DIM && Array.isArray(DIM.blocos)) {
            if (idx >= 0 && DIM.blocos[idx]) {
                blocoCfg = DIM.blocos[idx];
            } else {
                var navTabs = document.getElementById('gov-tabs-nav');
                var btnAtivo = navTabs ? navTabs.querySelector('.ioc-tab-btn.active') : null;
                idx = btnAtivo ? Number(btnAtivo.getAttribute('data-tab') || 0) : 0;
                blocoCfg = DIM.blocos[idx] || DIM.blocos[0];
            }
        }
        if (idx < 0 && blocoCfg && DIM && Array.isArray(DIM.blocos)) {
            idx = DIM.blocos.indexOf(blocoCfg);
        }

        if ((blocoCfg && (blocoCfg.colecao === 'plano_acao_pei' || blocoCfg.colecao === 'governanca_ies' || blocoCfg.colecao === 'governanca' || blocoCfg.colecao === 'riscos' || blocoCfg.colecao === 'comunicacao')) || idx === 0 || idx === 1 || idx === 2 || idx === 3 || idx === 4) {
            var colecaoDest = (blocoCfg && blocoCfg.colecao) || (idx === 1 ? 'governanca_ies' : (idx === 2 ? 'governanca' : (idx === 3 ? 'riscos' : (idx === 4 ? 'comunicacao' : 'plano_acao_pei'))));
            if (colecaoDest === 'governanca' && !doc) {
                doc = (blocoCfg && blocoCfg.docs && blocoCfg.docs[0])
                    || (estado.dados && Array.isArray(estado.dados.governanca) && estado.dados.governanca[0])
                    || null;
            }
            var rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede && window.CGT_ROTAS.rede()) || window.CGT.REDE || '';
            var params = new URLSearchParams();
            if (rede) params.set('rede', rede);
            params.set('colecao', colecaoDest);
            if (doc && doc.id) params.set('id', String(doc.id));
            var retorno = window.location.pathname + window.location.search + window.location.hash;
            params.set('retorno', retorno);
            window.location.href = '/redes/cadastro.html?' + params.toString();
            return;
        }

        if (blocoCfg && blocoCfg.formato === 'texto' && !doc && blocoCfg.docs && blocoCfg.docs[0]) doc = blocoCfg.docs[0];

        var cadastro = cadCfg || (blocoCfg && window.CGT_TABELA && window.CGT_TABELA.cadastroDoBloco
            && window.CGT_TABELA.cadastroDoBloco(blocoCfg, estado.sessao));
        if (!cadastro) return;

        var META = [
            { nome: 'Plano Estratégico de Internacionalização (PEI / PDI)', icone: 'fi-rr-document'           },
            { nome: 'Infraestrutura Institucional da IES',                   icone: 'fi-rr-building'           },
            { nome: 'Plano de Governança da Rede',                           icone: 'fi-rr-edit'               },
            { nome: 'Risco Institucional',                                    icone: 'fi-rr-shield-exclamation' },
            { nome: 'Ação de Comunicação e Divulgação',                      icone: 'fi-rr-bullhorn'           },
        ];
        var meta   = META[idx] || META[0];
        var metaNome = tr(meta.nome);
        var titulo = doc ? tr('Editar %{item}', { item: metaNome }) : tr('Novo registro — %{item}', { item: metaNome });

        var modal = document.getElementById('gov-modal-cadastro');
        if (!modal) {
            modal = document.createElement('dialog');
            modal.id = 'gov-modal-cadastro';
            modal.className = 'gov-modal-tela-cheia';
            modal.setAttribute('aria-labelledby', 'gov-modal-titulo');
            modal.innerHTML = ''
                + '<div class="gov-modal-layout">'
                + '  <header class="gov-modal-header">'
                + '    <div class="gov-modal-header-tit">'
                + '      <i id="gov-modal-icone" class="fi fi-rr-edit" aria-hidden="true"></i>'
                + '      <div>'
                + '        <h2 id="gov-modal-titulo" class="gov-modal-titulo">' + esc(tr('Novo registro')) + '</h2>'
                + '        <p  id="gov-modal-subtit"  class="gov-modal-subtit"></p>'
                + '      </div>'
                + '    </div>'
                + '    <button type="button" class="gov-modal-fechar" id="gov-modal-btn-fechar" aria-label="' + esc(tr('Fechar modal')) + '">'
                + '      <i class="fi fi-rr-cross" aria-hidden="true"></i>'
                + '    </button>'
                + '  </header>'
                + '  <nav class="gov-modal-tabs-nav" id="gov-modal-tabs-nav" role="tablist" aria-label="' + esc(tr('Seções do formulário')) + '" style="display:none;"></nav>'
                + '  <div class="gov-modal-corpo" id="gov-modal-corpo" role="tabpanel"></div>'
                + '  <footer class="gov-modal-footer">'
                + '    <span class="gov-modal-obrig">' + esc(tr('* Campos obrigatórios')) + '</span>'
                + '    <div class="gov-modal-footer-acoes">'
                + '      <button type="button" class="gov-modal-btn-cancelar" id="gov-modal-btn-cancelar">' + esc(tr('Cancelar')) + '</button>'
                + '      <button type="button" class="gov-modal-btn-salvar"   id="gov-modal-btn-salvar">'
                + '        <i class="fi fi-rr-disk" aria-hidden="true"></i> ' + esc(tr('Salvar'))
                + '      </button>'
                + '    </div>'
                + '  </footer>'
                + '</div>';
            document.body.appendChild(modal);

            modal.querySelector('#gov-modal-btn-fechar').addEventListener('click', function () { modal.close(); });
            modal.addEventListener('click', function (ev) { if (ev.target === modal) modal.close(); });
            modal.addEventListener('close', function () {
                var c = modal.querySelector('#gov-modal-corpo');
                if (c) c.innerHTML = '';
                var n = modal.querySelector('#gov-modal-tabs-nav');
                if (n) { n.innerHTML = ''; n.style.display = 'none'; }
                modal.removeAttribute('data-colecao');
                modal.classList.remove('gov-modal--pei');
                modal._peiNext = modal._peiBack = modal._peiPasso = null;
                var bs = modal.querySelector('#gov-modal-btn-salvar'), bc = modal.querySelector('#gov-modal-btn-cancelar');
                if (bs && bs.getAttribute('data-html-orig')) { bs.innerHTML = bs.getAttribute('data-html-orig'); bs.disabled = false; bs.removeAttribute('title'); }
                if (bc) bc.innerHTML = esc(tr('Cancelar'));
            });
            modal.querySelector('#gov-modal-btn-salvar').addEventListener('click', function () {
                if (modal.classList.contains('gov-modal--pei') && modal._peiPasso && modal._peiPasso() === 1) { modal._peiNext(); return; }
                var btn = modal.querySelector('#gov-modal-corpo .mb-btn-primario[type="submit"]');
                if (btn) btn.click();
            });
            modal.querySelector('#gov-modal-btn-cancelar').addEventListener('click', function () {
                if (modal.classList.contains('gov-modal--pei') && modal._peiPasso && modal._peiPasso() === 2) { modal._peiBack(); return; }
                var btn = modal.querySelector('#gov-modal-corpo [data-fc-cancelar]');
                if (btn) btn.click(); else modal.close();
            });
        }

        var titEl = modal.querySelector('#gov-modal-titulo');
        if (titEl) titEl.textContent = doc ? tr('Editar %{item}', { item: metaNome }) : metaNome;
        var subtEl = modal.querySelector('#gov-modal-subtit');
        if (subtEl) { subtEl.textContent = ''; subtEl.style.display = 'none'; }
        var iconeEl = modal.querySelector('#gov-modal-icone');
        if (iconeEl) iconeEl.className = 'fi ' + meta.icone;

        var colecao = (blocoCfg && blocoCfg.colecao) || '';
        modal.setAttribute('data-colecao', colecao);
        modal.classList.toggle('gov-modal--pei', colecao === 'plano_acao_pei');

        var corpo = modal.querySelector('#gov-modal-corpo');
        corpo.innerHTML = '';

        window.CGT_FORM.render(corpo, {
            colecao:    (blocoCfg && blocoCfg.colecao) || 'plano_acao_pei',
            id:         doc ? doc.id : undefined,
            valores:    doc ? Object.assign({}, doc) : undefined,
            titulo:     titulo,
            campos:     cadastro.campos,
            principais: cadastro.principais,
            fixos:      cadastro.fixos,
            exclusivo:  true,
            derivar:    blocoCfg && blocoCfg.derivar && window.CGT_TABELA && window.CGT_TABELA.DERIVACOES
                            ? window.CGT_TABELA.DERIVACOES[blocoCfg.derivar] : null,
            aberto:     true,
            ajuda:      blocoCfg && blocoCfg.cadastroAjuda,
            aoSalvar: function () {
                var lerTxt = function (n) {
                    var el = corpo.querySelector('[name="' + n + '"]');
                    return el ? String(el.value || '').trim() : '';
                };
                var ehPlano = ((blocoCfg && blocoCfg.colecao) || '') === 'governanca';
                var txtRiscos = ehPlano ? lerTxt('gestao_riscos_mitigacao') : '';
                var txtComunic = ehPlano ? lerTxt('plano_comunicacao_difusao') : '';
                modal.close();
                Promise.resolve(iniciar()).then(function () {
                    var d = estado.dados || {};
                    if (txtRiscos && !(d.riscos || []).length) {
                        govAvisoEstrategia(tr('Isso registra sua estratégia geral de gestão de riscos. Para que ela conte no indicador do Anexo III, cadastre também os riscos individuais.'), tr('Cadastrar riscos →'), 4);
                    } else if (txtComunic && !(d.comunicacao || []).length) {
                        govAvisoEstrategia(tr('Isso registra sua estratégia geral de comunicação e divulgação. Para que ela conte no indicador do Anexo III, cadastre também as ações de comunicação.'), tr('Cadastrar ações →'), 5);
                    }
                });
            },
            aoCancelar: function () { modal.close(); },
            gravar:     blocoCfg && blocoCfg.gravar,
        });

        var colecao = (blocoCfg && blocoCfg.colecao) || '';
        var navEl   = modal.querySelector('#gov-modal-tabs-nav');
        govModalAplicarTabs(corpo, navEl, colecao);

        if (colecao === 'plano_acao_pei') {
            govModalLigarValidacaoPei(corpo, modal, doc);
        }

        modal.showModal();

        var primeiro = corpo.querySelector('input:not([type="hidden"]), select, textarea');
        if (primeiro) primeiro.focus({ preventScroll: true });
    }

    function govAvisoEstrategia(texto, rotuloBtn, tabIdx) {
        var antigo = document.getElementById('gov-aviso-estrategia-toast');
        if (antigo) antigo.remove();
        var el = document.createElement('div');
        el.id = 'gov-aviso-estrategia-toast';
        el.className = 'gov-aviso-estrategia gov-aviso-estrategia-toast';
        el.setAttribute('role', 'status');
        el.innerHTML = '<i class="fi fi-rr-info" aria-hidden="true"></i><p></p>'
            + '<button type="button" class="gov-aviso-estrategia-btn"></button>'
            + '<button type="button" class="gov-aviso-estrategia-fechar" aria-label="' + esc(tr('Fechar aviso')) + '">&times;</button>';
        el.querySelector('p').textContent = texto;
        var ir = el.querySelector('.gov-aviso-estrategia-btn');
        ir.textContent = rotuloBtn;
        ir.addEventListener('click', function () { el.remove(); window.CGT_GOVERNANCA_ABRIR_CADASTRO(tabIdx); });
        el.querySelector('.gov-aviso-estrategia-fechar').addEventListener('click', function () { el.remove(); });
        document.body.appendChild(el);
    }

    window.CGT_GOVERNANCA_ABRIR_CADASTRO = function (tabIdx) {
        const idx = (typeof tabIdx === 'number') ? tabIdx : 0;
        abrirModalCadastroGovernanca(null, null, DIM && DIM.blocos && DIM.blocos[idx], idx);
    };

    function abrirModalCadastroProducao(doc, cadCfg, blocoCfg) {
        const bloco = blocoCfg || (DIM && DIM.blocos && DIM.blocos.find(b => b.colecao === 'producao_cientifica')) || {
            colecao: 'producao_cientifica',
            titulo: tr('Produção')
        };
        const colecaoDest = bloco.colecao || 'producao_cientifica';
        const rede = (window.CGT_ROTAS && typeof window.CGT_ROTAS.rede === 'function' && window.CGT_ROTAS.rede())
            || (window.CGT && window.CGT.REDE)
            || '';
        const retorno = window.location.pathname + window.location.search + window.location.hash;
        const params = new URLSearchParams();
        if (rede) params.set('rede', rede);
        params.set('colecao', colecaoDest);
        if (doc && doc.id != null && doc.id !== '') {
            params.set('id', String(doc.id));
        }
        if (retorno) {
            params.set('retorno', retorno);
        }
        window.location.href = '/redes/cadastro.html?' + params.toString();
    }

    window.CGT_PRODUCAO_ABRIR_CADASTRO = function () {
        abrirModalCadastroProducao(null);
    };

    function abrirModalDetalhesConvenio(doc, blocoCfg) {
        if (!doc) return;
        let modal = document.getElementById('cv-modal-detalhes');
        if (!modal) {
            modal = document.createElement('dialog');
            modal.id = 'cv-modal-detalhes';
            modal.className = 'mb-modal cv-modal cv-modal-detalhes';
            modal.setAttribute('aria-labelledby', 'cv-modal-det-titulo');
            document.body.appendChild(modal);
        }

        const bloco = blocoCfg || (DIM && DIM.blocos && DIM.blocos[0]);
        const parceiro = doc.nome_parceiro || doc.instituicao || tr('Parceiro Internacional');
        const ies = doc.instituicao_id || doc.ies || '—';
        const pais = doc.pais || '—';
        const regiao = doc.regiao_geografica || doc.regiao || '—';
        const tipo = doc.tipo_parceria || doc.tipo || '—';
        const tema = doc.tema_id || doc.tema || '—';
        const desc = doc.descricao || doc.objeto || tr('Nenhum detalhe ou objeto cadastrado.');
        const processo = doc.numero_processo || '—';
        const status = doc.status_vigencia || doc.status || tr('Ativo');
        const inicio = doc.inicio ? window.CGT_TABELA.fmtData(doc.inicio) : '—';
        const fim = doc.fim ? window.CGT_TABELA.fmtData(doc.fim) : tr('Indeterminado');
        const cotutelaQtd = doc.beneficiados_cotutela != null ? doc.beneficiados_cotutela : (doc.beneficiarios_cotutela || null);
        const ppgs = doc.ppgs_envolvidos || null;
        const mobQtd = doc.beneficiarios_mobilidade != null ? doc.beneficiarios_mobilidade : (doc.beneficiarios || null);

        let camposCondicionaisHtml = '';
        if (cotutelaQtd != null || ppgs) {
            if (cotutelaQtd != null) {
                camposCondicionaisHtml += '<div class="cv-det-item">'
                    + '<span class="cv-det-rotulo">' + esc(tr('Beneficiários (Cotutela)')) + '</span>'
                    + '<span class="cv-det-valor">' + window.CGT.esc(cotutelaQtd) + '</span>'
                    + '</div>';
            }
            if (ppgs) {
                camposCondicionaisHtml += '<div class="cv-det-item">'
                    + '<span class="cv-det-rotulo">' + esc(tr('PPGs Envolvidos')) + '</span>'
                    + '<span class="cv-det-valor">' + window.CGT.esc(ppgs) + '</span>'
                    + '</div>';
            }
        }
        if (mobQtd != null) {
            camposCondicionaisHtml += '<div class="cv-det-item">'
                + '<span class="cv-det-rotulo">' + esc(tr('Beneficiários (Mobilidade)')) + '</span>'
                + '<span class="cv-det-valor">' + window.CGT.esc(mobQtd) + '</span>'
                + '</div>';
        }

        modal.innerHTML = ''
            + '<div class="cv-modal-caixa">'
            + '  <header class="cv-modal-header">'
            + '    <div class="cv-modal-header-tit">'
            + '      <i class="fi fi-rr-eye" aria-hidden="true"></i>'
            + '      <div>'
            + '        <h3 id="cv-modal-det-titulo">' + esc(tr('Detalhes do Convênio')) + '</h3>'
            + '        <span class="cv-modal-subt">' + window.CGT.esc(parceiro) + '</span>'
            + '      </div>'
            + '    </div>'
            + '    <button type="button" class="cv-modal-fechar" id="cv-modal-det-btn-fechar" aria-label="' + esc(tr('Fechar')) + '">'
            + '      <i class="fi fi-rr-cross" aria-hidden="true"></i>'
            + '    </button>'
            + '  </header>'
            + '  <div class="cv-modal-body cv-detalhes-body">'
            + '    <div class="cv-det-chips">'
            + '      <span class="tb-badge tb-ativo">' + window.CGT.esc(tr(status)) + '</span>'
            + '      <span class="tb-badge tb-neutro">' + window.CGT.esc(tr(tipo)) + '</span>'
            + '    </div>'
            + '    <div class="cv-det-grid">'
            + '      <div class="cv-det-item">'
            + '        <span class="cv-det-rotulo">' + esc(tr('Instituição Parceira')) + '</span>'
            + '        <span class="cv-det-valor cv-det-destaque">' + window.CGT.esc(parceiro) + '</span>'
            + '      </div>'
            + '      <div class="cv-det-item">'
            + '        <span class="cv-det-rotulo">' + esc(tr('País')) + '</span>'
            + '        <span class="cv-det-valor">' + window.CGT.esc(pais) + '</span>'
            + '      </div>'
            + '      <div class="cv-det-item">'
            + '        <span class="cv-det-rotulo">' + esc(tr('IES da Rede')) + '</span>'
            + '        <span class="cv-det-valor">' + window.CGT.esc(ies) + '</span>'
            + '      </div>'
            + '      <div class="cv-det-item">'
            + '        <span class="cv-det-rotulo">' + esc(tr('Região Geográfica')) + '</span>'
            + '        <span class="cv-det-valor">' + window.CGT.esc(tr(regiao)) + '</span>'
            + '      </div>'
            + '      <div class="cv-det-item">'
            + '        <span class="cv-det-rotulo">' + esc(tr('Vigência')) + '</span>'
            + '        <span class="cv-det-valor">' + esc(tr('%{inicio} a %{fim}', { inicio, fim })) + '</span>'
            + '      </div>'
            + '      <div class="cv-det-item">'
            + '        <span class="cv-det-rotulo">' + esc(tr('Processo')) + '</span>'
            + '        <span class="cv-det-valor">' + window.CGT.esc(processo) + '</span>'
            + '      </div>'
            + camposCondicionaisHtml
            + '      <div class="cv-det-item cv-det-item-full">'
            + '        <span class="cv-det-rotulo">' + esc(tr('Tema Estratégico')) + '</span>'
            + '        <span class="cv-det-valor">' + window.CGT.esc(tema) + '</span>'
            + '      </div>'
            + '      <div class="cv-det-item cv-det-item-full">'
            + '        <span class="cv-det-rotulo">' + esc(tr('Objeto / Descrição')) + '</span>'
            + '        <div class="cv-det-desc">' + window.CGT.esc(desc) + '</div>'
            + '      </div>'
            + '    </div>'
            + '  </div>'
            + '  <div class="cv-modal-foot">'
            + '    <button type="button" class="mb-btn mb-btn-danger" id="cv-det-btn-excluir">'
            + '      <i class="fi fi-rr-trash" aria-hidden="true"></i> ' + esc(tr('Excluir'))
            + '    </button>'
            + '    <div style="display:flex; gap:8px;">'
            + '      <button type="button" class="mb-btn mb-btn-secundario" id="cv-det-btn-fechar">' + esc(tr('Fechar')) + '</button>'
            + '      <button type="button" class="mb-btn mb-btn-primario" id="cv-det-btn-editar">'
            + '        <i class="fi fi-rr-pencil" aria-hidden="true"></i> ' + esc(tr('Editar'))
            + '      </button>'
            + '    </div>'
            + '  </div>'
            + '</div>';

        modal.querySelector('#cv-modal-det-btn-fechar').addEventListener('click', () => modal.close());
        modal.querySelector('#cv-det-btn-fechar').addEventListener('click', () => modal.close());
        modal.querySelector('#cv-det-btn-editar').addEventListener('click', () => {
            modal.close();
            abrirModalCadastroConvenio(doc, null, bloco);
        });
        modal.querySelector('#cv-det-btn-excluir').addEventListener('click', () => {
            modal.close();
            excluirConvenio(doc, bloco);
        });

        if (!modal._eventosLigados) {
            modal._eventosLigados = true;
            modal.addEventListener('click', (ev) => {
                if (ev.target === modal) modal.close();
            });
        }

        modal.showModal();
    }

    async function excluirConvenio(doc, blocoCfg) {
        if (!doc || !doc.id) return;
        const nome = doc.nome_parceiro || doc.instituicao || tr('este convênio');
        const confirmou = window.confirm(tr('Deseja realmente excluir o convênio com "%{nome}"?\nEsta ação é permanente e não poderá ser desfeita.', { nome }));
        if (!confirmou) return;

        try {
            const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || (window.CGT && window.CGT.REDE);
            const token = localStorage.getItem('cgt_token');
            const res = await fetch(`/api/cooperacao/${encodeURIComponent(rede)}/acordos/${encodeURIComponent(doc.id)}`, {
                method: 'DELETE',
                headers: token ? { 'Authorization': `Bearer ${token}` } : {},
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.detail || tr('Falha ao excluir convênio do servidor.'));
            }
            await iniciar();
        } catch (err) {
            console.error('Erro ao excluir convênio:', err);
            alert(tr('Não foi possível excluir o convênio: %{erro}', { erro: err.message || err }));
        }
    }

    function ligarNotas(host) {
        if (!podeDarNota()) return;
        host.addEventListener('change', async (ev) => {
            const campo = ev.target.closest('.dm-nota');
            if (!campo) return;

            const bruto = String(campo.value || '').trim();
            const n = bruto === '' ? null : Number(bruto);
            if (n !== null && (!isFinite(n) || n < 0 || n > 100)) {
                campo.classList.add('dm-nota-erro');
                campo.title = tr('A nota vai de 0 a 100.');
                return;
            }

            campo.classList.remove('dm-nota-erro');
            campo.disabled = true;
            const r = await salvarNota(campo.dataset.sigla, campo.dataset.campo, n);
            campo.disabled = false;

            if (!r || !r.ok) {
                campo.classList.add('dm-nota-erro');
                campo.title = (r && r.erro) || tr('Não foi possível salvar.');
                return;
            }
            campo.title = '';

            const doc = (estado.dados.diagnostico || []).find(
                d => (d.sigla || d.id) === campo.dataset.sigla);
            if (doc) {
                const v = Array.isArray(doc[campo.dataset.campo])
                    ? doc[campo.dataset.campo].slice() : new Array(7).fill(null);
                while (v.length < 7) v.push(null);
                v[DIM.diagIdx] = n;
                doc[campo.dataset.campo] = v;
            }
            renderDiagnostico();
            campo.classList.add('dm-nota-ok');
            setTimeout(() => campo.classList.remove('dm-nota-ok'), 1200);
        });
    }

    function tudoPorPreencher() {
        if (!window.CGT.veTudo(estado.sessao)) return false;
        const semIndicador = !(estado.dados.dimensoes || [])
            .some(d => Number(d.dim) === DIM.num);

        if (!semIndicador || !semMedicaoNaDimensao()) return false;

        return colecoes().every(n => !window.CGT.motivoDe(n));
    }

    function renderTudoPorPreencher() {
        const host = document.getElementById('dm-indicadores');
        if (!host) return;

        const n = (estado.dados.diagnostico || []).length;
        const contexto = n
            ? (n === 1
                ? tr('A IES da Rede está cadastrada; falta a nota desta dimensão.')
                : tr('As %{n} IES da Rede estão cadastradas; falta a nota desta dimensão.', { n }))
            : tr('Começa no Diagnóstico, onde cada IES da Rede entra.');

        host.innerHTML = ''
            + '<div class="cgt-vazio dm-comeco">'
              + '<i class="fi fi-rr-flag" aria-hidden="true"></i>'
              + '<strong>' + esc(tr('Esta dimensão ainda não foi medida.')) + '</strong>'
              + '<span>' + esc(contexto) + '</span>'
              + '<div class="dm-comeco-acoes">'

                + '<a class="tb-btn" href="../../diagnostico/">' + esc(tr('Abrir Diagnóstico')) + '</a>'
                + '<a class="tb-btn" href="../../dimensoes/">' + esc(tr('Abrir Dimensões')) + '</a>'
              + '</div>'
            + '</div>';
    }

    const TEMAS_FALLBACK_D6 = [];

    async function renderBlocoProducaoCientifica(host) {
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE || '';
        const temasLista = (Array.isArray(estado.dados.temas) && estado.dados.temas.length)
            ? estado.dados.temas.slice().sort((a, b) => Number(a.numero || 0) - Number(b.numero || 0))
            : TEMAS_FALLBACK_D6;

        const estadoD6 = {
            iesSelecionada: 'REDE',
            temaSelecionado: '',
            abaAtiva: 0,
            modoVisaoEvolucao: 'coaut',
            dadosEvolucao: null,
            dadosConsolidado: null,
            recarregarArtigos: null,
            filtroAberto: false,
            fila: { ies: '', semAno: false, todas: false, edits: new Map(), salvando: false, buscandoDoi: false },
        };

        host.innerHTML = ''

            + '<section class="tl-secao tl-card cv-filtros-bar ioc-filtros-bar d6-filtros-bar cg-filtros-retravel" id="d6-filtros-bar" aria-label="' + esc(tr('Filtros de Produção Intelectual')) + '" aria-hidden="true">'
              + '<div class="cv-filtros-row d6-filtros-row">'
                + '<div class="d6-filtro-ies-wrap">'
                  + '<label class="d6-filtro-label">' + esc(tr('Rede / Instituição (IES)')) + '</label>'
                  + '<div class="d6-ies-pills" id="d6-ies-pills">'
                    + '<button type="button" class="d6-ies-pill active" data-d6-ies="REDE">' + esc(tr('Toda a Rede GAIA')) + '</button>'
                  + '</div>'
                + '</div>'
                + '<div class="cv-filtro-grupo d6-filtro-tema-grupo">'
                  + '<label for="d6-filtro-tema">' + esc(tr('Tema Estratégico')) + '</label>'
                  + '<select id="d6-filtro-tema" class="cv-select">'
                    + '<option value="">' + esc(tr('Todos os Temas Estratégicos (%{n})', { n: temasLista.length })) + '</option>'
                    + temasLista.map(t =>
                        '<option value="' + esc(String(t.numero || t.id)) + '">' + esc(tr('Tema %{num} — %{nome}', { num: t.numero || '', nome: t.nome || '' })) + '</option>'
                    ).join('')
                  + '</select>'
                + '</div>'
                + '<div class="cv-filtros-acoes d6-filtros-acoes">'
                  + '<button type="button" class="tb-btn cv-btn-limpar" id="d6-btn-limpar" style="display:none;">'
                    + '<i class="fi fi-rr-refresh" aria-hidden="true"></i> ' + esc(tr('Limpar'))
                  + '</button>'
                + '</div>'
              + '</div>'
            + '</section>'

            + '<section class="sna-sintese d6-topo" id="d6-topo" aria-label="' + esc(tr('Nota D6 e situação da rede')) + '">'
              + '<div class="d6-nota" id="d6-nota">'
                + '<div class="tb-carregando" style="padding:24px;color:var(--color-text-muted);">'
                  + '<i class="fi fi-rr-spinner fi-spin" style="margin-right:8px;"></i>' + esc(tr('Calculando nota…')) + '</div>'
              + '</div>'
              + '<div class="sna-pendencias" id="d6-situacao"></div>'
            + '</section>'

            + '<section class="tl-secao tl-card gv-card d6-fila" id="d6-fila" aria-labelledby="d6-fila-tit" hidden></section>'

            + '<section class="tl-secao tl-card cv-chart-card coop-card d6-card-evolucao" id="d6-card-evolucao">'
              + '<div class="coop-card-head">'
                + '<div class="coop-card-tit">'
                  + '<h3>' + esc(tr('Evolução anual da produção internacionalizada')) + '</h3>'
                  + '<p class="sna-card-sub" id="d6-evolucao-sub"></p>'
                + '</div>'
                + '<div class="d6-visao-tabs" role="tablist" aria-label="' + esc(tr('Critério exibido no gráfico')) + '">'
                  + '<button type="button" class="d6-visao-tab-btn active" data-d6-visao="coaut" role="tab">' + esc(tr('Coautoria internacional')) + '</button>'
                  + '<button type="button" class="d6-visao-tab-btn" data-d6-visao="veic" role="tab">' + esc(tr('Veículo internacional')) + '</button>'
                + '</div>'
              + '</div>'
              + '<div class="d6-evo-ies" id="d6-evo-ies" role="group" aria-label="' + esc(tr('Filtrar a série por IES')) + '"></div>'
              + '<div class="cv-chart-body d6-evolucao-body" id="d6-evolucao-body">'
                + '<div class="tb-carregando" style="padding:32px;text-align:center;color:var(--color-text-muted);">'
                  + '<i class="fi fi-rr-spinner fi-spin" style="margin-right:8px;"></i>' + esc(tr('Carregando série histórica...')) + '</div>'
              + '</div>'
              + '<div class="d6-chart-footer" id="d6-chart-footer"></div>'
            + '</section>'

            + '<div id="d6-slot-distribuicao"></div>'

            + '<section class="tl-secao tl-card ioc-tabs-card coop-card d6-tabs-card" id="d6-secao-tabelas">'
              + '<div class="ioc-tabs-header">'
                + '<div class="coop-card-tit ioc-tabs-title-wrap">'
                  + '<h3>' + esc(tr('Indicadores por IES e base de produções')) + '</h3>'
                + '</div>'
                + '<div class="ioc-tabs-nav" id="d6-tabs-nav" role="tablist" aria-label="' + esc(tr('Abas de Produção Intelectual')) + '">'
                  + '<button type="button" class="ioc-tab-btn active" role="tab" aria-selected="true" data-d6-tab="0" id="d6-tab-btn-0">'
                    + '<i class="fi fi-rr-chart-Kanban" aria-hidden="true"></i>'
                    + '<span>' + esc(tr('Desempenho por IES')) + '</span>'
                    + '<span class="ioc-tab-count" id="d6-tab-count-0">' + esc(tr('%{n} IES', { n: 0 })) + '</span>'
                  + '</button>'
                  + '<button type="button" class="ioc-tab-btn" role="tab" aria-selected="false" data-d6-tab="1" id="d6-tab-btn-1">'
                    + '<span>' + esc(tr('Base de produções')) + '</span>'
                    + '<span class="ioc-tab-count" id="d6-tab-count-1">' + esc((38522).toLocaleString(idiomaAtual())) + '</span>'
                  + '</button>'
                + '</div>'
              + '</div>'
              + '<div class="d6-tab-pane active" id="d6-tab-pane-0"></div>'
              + '<div class="d6-tab-pane" id="d6-tab-pane-1" style="display:none;"></div>'
            + '</section>';

        // Os cards de distribuição (países e tipos) vivem no HTML da página e são
        // desenhados por producao-dashboard.js; aqui só os posicionamos entre a
        // evolução anual e as abas.
        const slotDistrib = host.querySelector('#d6-slot-distribuicao');
        const rowDistrib = document.getElementById('prd-row-distribuicao');
        if (slotDistrib && rowDistrib) slotDistrib.appendChild(rowDistrib);

        function obterTemaObjeto() {
            if (!estadoD6.temaSelecionado) return null;
            return temasLista.find(t => String(t.numero || t.id) === String(estadoD6.temaSelecionado)) || null;
        }

        function obterIESParticipantesAtivas() {
            const temaObj = obterTemaObjeto();
            if (temaObj && Array.isArray(temaObj.ies_participantes) && temaObj.ies_participantes.length) {
                return temaObj.ies_participantes;
            }
            return null;
        }

        // Mesma fórmula do backend (producoes_service.calcular_nota_d6): veículo até 40 pts,
        // coautoria normalizada pela meta OCDE (50%) até 60 pts.
        function calcNotaD6(total, coaut, veic) {
            if (!total || total <= 0) return { pctCoaut: 0, pctVeic: 0, ptsCoaut: 0, ptsVeic: 0, nota: 0 };
            const taxaV = veic / total;
            const taxaC = coaut / total;
            const ptsCoaut = Math.min(60, (taxaC / 0.50) * 60);
            const ptsVeic = taxaV * 40;
            return {
                pctCoaut: Math.round(taxaC * 1000) / 10,
                pctVeic: Math.round(taxaV * 1000) / 10,
                ptsCoaut: Math.round(ptsCoaut * 10) / 10,
                ptsVeic: Math.round(ptsVeic * 10) / 10,
                nota: Math.round(Math.min(100, ptsCoaut + ptsVeic)),
            };
        }

        function obterSerieEvolucaoRecorte() {
            const ev = estadoD6.dadosEvolucao;
            if (!ev || !Array.isArray(ev.anos) || !ev.anos.length) return [];

            if (estadoD6.iesSelecionada !== 'REDE') {
                return (ev.por_ies && ev.por_ies[estadoD6.iesSelecionada]) || [];
            }

            const iesDoTema = obterIESParticipantesAtivas();
            if (iesDoTema && ev.por_ies) {
                return ev.anos.map(ano => {
                    let tot = 0;
                    let coaut = 0;
                    let veic = 0;
                    iesDoTema.forEach(sigla => {
                        const serieIES = ev.por_ies[sigla] || [];
                        const p = serieIES.find(item => String(item.ano) === String(ano));
                        if (p) {
                            tot += Number(p.total || 0);
                            coaut += Number(p.coautoria_int || 0);
                            veic += Number(p.veiculo_int || 0);
                        }
                    });
                    const { pctCoaut, pctVeic, nota } = calcNotaD6(tot, coaut, veic);
                    return {
                        ano,
                        total: tot,
                        coautoria_int: coaut,
                        pct_coautoria: pctCoaut,
                        veiculo_int: veic,
                        pct_veiculo: pctVeic,
                        nota_d6: nota,
                    };
                });
            }

            return ev.rede_geral || [];
        }

        function obterConsolidadoRecorte() {
            const cons = estadoD6.dadosConsolidado;
            const vazio = { itens: [], escopo: tr('Rede'), totalGeral: 0, totalCoaut: 0, pctCoautGeral: 0, totalVeic: 0,
                pctVeicGeral: 0, ptsCoaut: 0, ptsVeic: 0, notaConsolidada: 0, semEvidencia: 0, semAno: 0, destaques: 0, nIes: 0 };
            if (!cons || !Array.isArray(cons.itens)) return vazio;

            const iesDoTema = obterIESParticipantesAtivas();
            const itensBase = iesDoTema
                ? cons.itens.filter(i => iesDoTema.includes(i.ies))
                : cons.itens.slice();

            const temaObj = obterTemaObjeto();
            let alvo = itensBase;
            let escopo = temaObj ? tr('Tema %{num}', { num: temaObj.numero || '' }) : tr('Rede GAIA');
            if (estadoD6.iesSelecionada !== 'REDE') {
                const itemIES = cons.itens.find(i => i.ies === estadoD6.iesSelecionada);
                if (itemIES) {
                    alvo = [itemIES];
                    escopo = itemIES.ies;
                }
            }

            const soma = (k) => alvo.reduce((s, i) => s + Number(i[k] || 0), 0);
            const totalGeral = soma('total');
            const totalCoaut = soma('coautoria_int');
            const totalVeic = soma('veiculo_int');
            const n = calcNotaD6(totalGeral, totalCoaut, totalVeic);

            return {
                itens: itensBase,
                escopo,
                totalGeral,
                totalCoaut,
                pctCoautGeral: n.pctCoaut,
                totalVeic,
                pctVeicGeral: n.pctVeic,
                ptsCoaut: n.ptsCoaut,
                ptsVeic: n.ptsVeic,
                notaConsolidada: n.nota,
                semEvidencia: soma('sem_evidencia'),
                semAno: soma('sem_ano'),
                destaques: soma('destaques'),
                nIes: alvo.filter(i => Number(i.total || 0) > 0).length,
            };
        }

        const fmtN = (v) => Number(v || 0).toLocaleString(idiomaAtual());
        const fmtDec = (v) => Number(v || 0).toLocaleString(idiomaAtual(), { maximumFractionDigits: 1 });
        const fmtPctD6 = (v) => Math.round(Number(v || 0)) + '%';

        function renderBarraTopo() {
            const pillsHost = host.querySelector('#d6-ies-pills');
            const btnLimpar = host.querySelector('#d6-btn-limpar');
            const iesDoTema = obterIESParticipantesAtivas();

            const iesOrdenadas = (estadoD6.dadosConsolidado && Array.isArray(estadoD6.dadosConsolidado.itens))
                ? estadoD6.dadosConsolidado.itens.map(i => i.ies)
                : [];

            if (pillsHost) {
                pillsHost.innerHTML = ''
                    + '<button type="button" class="d6-ies-pill' + (estadoD6.iesSelecionada === 'REDE' ? ' active' : '') + '" data-d6-ies="REDE">' + esc(tr('Toda a Rede GAIA')) + '</button>'
                    + iesOrdenadas.map(sigla => {
                        const ativo = estadoD6.iesSelecionada === sigla;
                        const foraDoTema = iesDoTema && !iesDoTema.includes(sigla);
                        return '<button type="button" class="d6-ies-pill'
                            + (ativo ? ' active' : '')
                            + (foraDoTema ? ' is-muted' : '')
                            + '" data-d6-ies="' + esc(sigla) + '"'
                            + (foraDoTema ? ' title="' + esc(tr('Não participa diretamente deste Tema Estratégico')) + '"' : '')
                            + '>' + esc(sigla) + '</button>';
                    }).join('');

                pillsHost.querySelectorAll('[data-d6-ies]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        estadoD6.iesSelecionada = btn.getAttribute('data-d6-ies') || 'REDE';
                        atualizarTudoD6(true);
                    });
                });
            }

            const temFiltro = estadoD6.iesSelecionada !== 'REDE' || Boolean(estadoD6.temaSelecionado);
            if (btnLimpar) btnLimpar.style.display = temFiltro ? '' : 'none';
        }

        // ── Topo: nota da dimensão em pontos (barra única 60 + 40) ──────────
        function textoCoautoria(r, sujeito) {
            const T = r.totalGeral;
            const C = r.totalCoaut;
            if (C * 2 >= T) {
                const folga = Math.floor(2 * C - T);
                if (folga === 0) {
                    return tr('Na meta OCDE (50%), sem folga: 1 produção nova sem coautoria já tira %{sujeito} da meta', { sujeito });
                }
                return folga === 1
                    ? tr('Na meta OCDE (50%), com folga de %{n} produção nova sem coautoria', { n: fmtN(folga) })
                    : tr('Na meta OCDE (50%), com folga de %{n} produções novas sem coautoria', { n: fmtN(folga) });
            }
            const faltam = Math.ceil(T - 2 * C);
            const pts = fmtDec(60 - r.ptsCoaut);
            return faltam === 1
                ? tr('Faltam %{n} produção com coautoria para a meta OCDE (50%): +%{pts} pts', { n: fmtN(faltam), pts })
                : tr('Faltam %{n} produções com coautoria para a meta OCDE (50%): +%{pts} pts', { n: fmtN(faltam), pts });
        }

        function textoVeiculo(r) {
            const T = r.totalGeral;
            if (r.totalVeic >= T) return tr('Todas as produções em veículo internacional');
            return tr('Cada produção a mais registrada em veículo internacional soma +%{pts} pt', { pts: fmtDec(40 / T) });
        }

        // Coluna com a mesma proporção (60/40) do trecho correspondente da barra.
        function colunaPtsHTML(nome, pts, peso, qtd, texto) {
            return '<div class="d6-pts-col" style="flex-grow:' + peso + ';">'
                + '<span class="d6-pts-nome">' + esc(nome) + '</span>'
                + '<span class="d6-pts-val">' + tr('<strong>%{pts}</strong> de %{peso} pts', { pts: esc(fmtDec(pts)), peso }) + '</span>'
                + '<span class="d6-pts-qtd">' + esc(qtd) + '</span>'
                + '<span class="d6-pts-txt">' + esc(texto) + '</span>'
              + '</div>';
        }

        function renderNotaD6() {
            const alvo = host.querySelector('#d6-nota');
            if (!alvo) return;
            const r = obterConsolidadoRecorte();
            if (!r.totalGeral) {
                alvo.innerHTML = '<p class="cgt-sem-registro">' + esc(tr('Sem produções no recorte selecionado.')) + '</p>';
                return;
            }
            const daRede = estadoD6.iesSelecionada === 'REDE';
            const sujeito = daRede ? tr('a rede') : tr('a %{escopo}', { escopo: r.escopo });
            const faltam = Math.max(0, 100 - r.notaConsolidada);
            const pctC = Math.min(100, (r.ptsCoaut / 60) * 100);
            const pctV = Math.min(100, (r.ptsVeic / 40) * 100);
            const dicaBarra = tr('Nota %{nota} de 100: coautoria internacional %{ptsC} de 60 pts e veículo internacional %{ptsV} de 40 pts', {
                nota: r.notaConsolidada,
                ptsC: fmtDec(r.ptsCoaut),
                ptsV: fmtDec(r.ptsVeic),
            });

            alvo.innerHTML = ''
                + '<div class="d6-nota-esq">'
                  + '<span class="d6-nota-lbl">' + esc(daRede ? tr('Nota da dimensão') : tr('Nota da %{escopo}', { escopo: r.escopo })) + '</span>'
                  + '<div class="d6-nota-val"><strong>' + r.notaConsolidada + '</strong><span>/100</span></div>'
                  + '<span class="d6-pts-faltam">' + esc(faltam ? tr('faltam %{n} pts', { n: faltam }) : tr('nota máxima')) + '</span>'
                  + '<span class="d6-nota-base">' + esc(daRede
                        ? tr('%{total} produções · %{ies} IES', { total: fmtN(r.totalGeral), ies: r.nIes })
                        : tr('%{total} produções', { total: fmtN(r.totalGeral) })) + '</span>'
                + '</div>'
                + '<div class="d6-pts">'
                  + '<div class="d6-pts-barra" role="img" aria-label="' + esc(dicaBarra) + '" title="' + esc(dicaBarra) + '">'
                    + '<span class="d6-pts-regiao" style="flex-grow:60;"><span class="d6-pts-fill" style="width:' + pctC.toFixed(1) + '%;"></span></span>'
                    + '<span class="d6-pts-regiao" style="flex-grow:40;"><span class="d6-pts-fill" style="width:' + pctV.toFixed(1) + '%;"></span></span>'
                  + '</div>'
                  + '<div class="d6-pts-colunas">'
                    + colunaPtsHTML(tr('Coautoria internacional'), r.ptsCoaut, 60,
                        tr('%{com} de %{total} produções (%{pct})', { com: fmtN(r.totalCoaut), total: fmtN(r.totalGeral), pct: fmtPctD6(r.pctCoautGeral) }),
                        textoCoautoria(r, sujeito))
                    + colunaPtsHTML(tr('Veículo internacional'), r.ptsVeic, 40,
                        tr('%{com} de %{total} produções (%{pct})', { com: fmtN(r.totalVeic), total: fmtN(r.totalGeral), pct: fmtPctD6(r.pctVeicGeral) }),
                        textoVeiculo(r))
                  + '</div>'
                + '</div>';
        }

        // ── Topo: situação da rede (não acompanha filtros) ──────────────────
        function irParaTabelaD6(idx) {
            const btn = host.querySelector('#d6-tab-btn-' + idx);
            if (btn) btn.click();
            const sec = host.querySelector('#d6-secao-tabelas');
            if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        function renderSituacaoD6() {
            const alvo = host.querySelector('#d6-situacao');
            const cons = estadoD6.dadosConsolidado;
            if (!alvo || !cons || !Array.isArray(cons.itens)) return;
            const itensIes = cons.itens;
            const juntar = (l) => l.length <= 1 ? l.join('') : l.slice(0, -1).join(', ') + tr(' e ') + l[l.length - 1];
            const b = (t) => '<strong>' + esc(t) + '</strong>';

            const linhas = [];
            if (cons.total_sem_evidencia) {
                linhas.push({ estado: 'pend', html: tr('%{n} sem veículo nem coautoria internacional', { n: b(fmtN(cons.total_sem_evidencia)) }), acao: 'fila', rotulo: tr('Revisar') });
            }
            if (cons.total_sem_ano) {
                linhas.push({ estado: 'pend', html: tr('%{n} sem ano de publicação', { n: b(fmtN(cons.total_sem_ano)) }), acao: 'ano', rotulo: tr('Completar') });
            }
            itensIes.filter(i => Number(i.destaques || 0) > Number(i.destaques_cota || 3)).forEach(i => {
                linhas.push({ estado: 'pend', html: tr('%{ies} com %{n} destaques (cota: %{cota})', { ies: b(i.ies), n: fmtN(i.destaques), cota: i.destaques_cota || 3 }), acao: 0, rotulo: tr('Ver') });
            });
            const semDestaque = itensIes.filter(i => Number(i.total || 0) > 0 && !Number(i.destaques || 0)).map(i => i.ies);
            const totDest = Math.min(Number(cons.total_destaques || 0), Number(cons.cota_destaques || 0));
            if (cons.cota_destaques && Number(cons.total_destaques || 0) < cons.cota_destaques) {
                const parcialDest = b(tr('%{a} de %{b}', { a: fmtN(cons.total_destaques), b: fmtN(cons.cota_destaques) }));
                linhas.push({
                    estado: 'pend',
                    html: semDestaque.length
                        ? tr('%{parcial} destaques de impacto (%{lista} sem nenhum)', { parcial: parcialDest, lista: esc(juntar(semDestaque)) })
                        : tr('%{parcial} destaques de impacto', { parcial: parcialDest }),
                    acao: 0,
                    rotulo: tr('Ver'),
                });
            } else if (cons.cota_destaques) {
                linhas.push({ estado: 'ok', html: tr('%{parcial} destaques de impacto', { parcial: b(fmtN(totDest) + '/' + fmtN(cons.cota_destaques)) }) });
            }
            const iesSemProd = itensIes.filter(i => !Number(i.total || 0)).map(i => i.ies);
            linhas.push(iesSemProd.length
                ? { estado: 'pend', html: tr('%{lista} sem produções registradas', { lista: b(juntar(iesSemProd)) }) }
                : { estado: 'ok', html: tr('%{n} IES com produções', { n: b(itensIes.length + '/' + itensIes.length) }) });
            linhas.push(Number(cons.pct_coautoria_geral || 0) >= 50
                ? { estado: 'ok', html: tr('Coautoria na meta OCDE (%{pct})', { pct: b(fmtPctD6(cons.pct_coautoria_geral)) }) }
                : { estado: 'pend', html: tr('Coautoria abaixo da meta OCDE (%{pct} de 50%)', { pct: b(fmtPctD6(cons.pct_coautoria_geral)) }) });
            if (!Number(cons.total_execucao || 0)) {
                linhas.push({ estado: 'info', html: esc(tr('Crédito CAPES (Código 001) será verificado nas produções da execução (2026+)')) });
            } else {
                const semCred = Number(cons.total_execucao) - Number(cons.execucao_com_credito || 0);
                linhas.push(semCred
                    ? { estado: 'pend', html: tr('%{parcial} produções da execução sem crédito CAPES', { parcial: b(tr('%{a} de %{b}', { a: fmtN(semCred), b: fmtN(cons.total_execucao) })) }) }
                    : { estado: 'ok', html: tr('Crédito CAPES em todas as %{n} produções da execução', { n: b(fmtN(cons.total_execucao)) }) });
            }

            const ordem = { pend: 0, info: 1, ok: 2 };
            linhas.sort((x, y) => ordem[x.estado] - ordem[y.estado]);
            const nPend = linhas.filter(l => l.estado === 'pend').length;
            const icone = { pend: 'fi-rr-exclamation', ok: 'fi-rr-check-circle', info: 'fi-rr-time-past' };
            const sr = { pend: tr('Pendente: '), ok: tr('Concluído: '), info: tr('Informação: ') };

            alvo.innerHTML = ''
                + '<div class="sna-pend-head">'
                  + '<h3 class="sna-pend-tit">' + esc(tr('Situação da rede')) + '</h3>'
                  + '<span class="sna-pend-cont' + (nPend ? ' is-pend' : ' is-ok') + '">'
                    + esc(nPend ? (nPend === 1 ? tr('%{n} pendência', { n: nPend }) : tr('%{n} pendências', { n: nPend })) : tr('Sem pendências')) + '</span>'
                + '</div>'
                + '<ul class="sna-pend-lista">'
                + linhas.map(l => '<li class="sna-pend-item is-' + l.estado + '">'
                    + '<span class="gv-dot gv-dot--' + ({ pend: 'aviso', ok: 'ok', info: 'neutro' })[l.estado] + '" aria-hidden="true"></span>'
                    + '<span class="sr-only">' + esc(sr[l.estado]) + '</span>'
                    + '<span class="sna-pend-txt">' + l.html + '</span>'
                    + (l.acao != null ? '<button type="button" class="sna-pend-acao" data-d6-ir="' + l.acao + '">' + esc(l.rotulo) + '</button>' : '')
                    + '</li>').join('')
                + '</ul>';

            alvo.querySelectorAll('[data-d6-ir]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const a = btn.getAttribute('data-d6-ir');
                    if (a === 'fila' || a === 'ano') {
                        estadoD6.fila.semAno = a === 'ano';
                        estadoD6.fila.ies = '';
                        renderFilaD6();
                        const sec = host.querySelector('#d6-fila');
                        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    } else {
                        irParaTabelaD6(Number(a));
                    }
                });
            });
        }

        // ── Evolução anual: colunas empilhadas (com × sem o critério) ───────
        function renderGraficoEvolucao() {
            const body = host.querySelector('#d6-evolucao-body');
            const sub = host.querySelector('#d6-evolucao-sub');
            const footerEl = host.querySelector('#d6-chart-footer');
            if (!body) return;

            const modo = estadoD6.modoVisaoEvolucao === 'veic' ? 'veic' : 'coaut';
            host.querySelectorAll('.d6-visao-tab-btn').forEach(btn => {
                const ativo = btn.getAttribute('data-d6-visao') === modo;
                btn.classList.toggle('active', ativo);
                btn.setAttribute('aria-selected', ativo ? 'true' : 'false');
            });

            const iesHost = host.querySelector('#d6-evo-ies');
            const itensCons = (estadoD6.dadosConsolidado && estadoD6.dadosConsolidado.itens) || [];
            if (iesHost) {
                const totRede = itensCons.reduce((s2, i) => s2 + Number(i.total || 0), 0);
                iesHost.innerHTML = '<span class="d6-evo-ies-lbl">IES</span><div class="d6-seg">'
                    + '<button type="button" data-evo-ies="REDE" aria-pressed="' + (estadoD6.iesSelecionada === 'REDE') + '"'
                    + (estadoD6.iesSelecionada === 'REDE' ? ' class="on"' : '') + '>' + esc(tr('Rede · %{n}', { n: fmtN(totRede) })) + '</button>'
                    + itensCons.slice().sort((a, b) => String(a.ies).localeCompare(String(b.ies))).map(i =>
                        '<button type="button" data-evo-ies="' + esc(i.ies) + '" aria-pressed="' + (estadoD6.iesSelecionada === i.ies) + '"'
                        + (estadoD6.iesSelecionada === i.ies ? ' class="on"' : '') + '>' + esc(i.ies) + ' · ' + fmtN(i.total) + '</button>').join('')
                    + '</div>';
                iesHost.querySelectorAll('[data-evo-ies]').forEach(btn => btn.addEventListener('click', () => {
                    const v = btn.getAttribute('data-evo-ies');
                    estadoD6.iesSelecionada = (v === estadoD6.iesSelecionada && v !== 'REDE') ? 'REDE' : v;
                    atualizarTudoD6(true);
                }));
            }

            const serie = obterSerieEvolucaoRecorte().filter(i => Number(i.total || 0) > 0);
            const r = obterConsolidadoRecorte();
            if (sub) sub.textContent = tr('%{escopo} · produções por ano de publicação', { escopo: r.escopo });

            if (!serie.length) {
                body.innerHTML = '<p class="cgt-sem-registro">' + esc(tr('Sem produções com ano informado para a seleção.')) + '</p>';
                if (footerEl) footerEl.innerHTML = '';
                return;
            }

            const rotulo = modo === 'veic' ? tr('Em veículo internacional') : tr('Com coautoria internacional');
            const max = Math.max(1, ...serie.map(i => Number(i.total || 0)));
            const colunas = serie.map(item => {
                const total = Number(item.total || 0);
                const com = Number(modo === 'veic' ? item.veiculo_int : item.coautoria_int) || 0;
                const sem = Math.max(0, total - com);
                const pct = total ? Math.round((com / total) * 100) : 0;
                const dica = modo === 'veic'
                    ? tr('%{ano}: %{total} produções · %{com} em veículo internacional (%{pct}%)', { ano: item.ano, total, com, pct })
                    : tr('%{ano}: %{total} produções · %{com} com coautoria internacional (%{pct}%)', { ano: item.ano, total, com, pct });
                return '<div class="d6-evo-col" title="' + esc(dica) + '" role="img" aria-label="' + esc(dica) + '">'
                    + '<span class="d6-evo-total">' + fmtN(total) + '</span>'
                    + '<div class="d6-evo-pilha" style="height:' + ((total / max) * 100).toFixed(1) + '%;">'
                      + (sem ? '<span class="d6-evo-seg is-sem" style="flex-grow:' + sem + ';"></span>' : '')
                      + (com ? '<span class="d6-evo-seg is-com" style="flex-grow:' + com + ';"></span>' : '')
                    + '</div>'
                    + '<span class="d6-evo-ano">' + esc(item.ano) + '</span>'
                    + '<span class="d6-evo-pct">' + pct + '%</span>'
                  + '</div>';
            }).join('');

            body.innerHTML = '<div class="d6-evo">' + colunas + '</div>';

            if (footerEl) {
                footerEl.innerHTML = ''
                    + '<div class="d6-chart-legenda-itens">'
                      + '<span class="d6-chart-leg-item"><span class="d6-evo-dot is-com"></span>' + esc(rotulo) + '</span>'
                      + '<span class="d6-chart-leg-item"><span class="d6-evo-dot is-sem"></span>' + esc(tr('Demais produções')) + '</span>'
                    + '</div>'
                    + (r.semAno ? '<span class="d6-evo-nota"><span class="gv-dot gv-dot--aviso" aria-hidden="true"></span> '
                        + esc(r.semAno === 1
                            ? tr('%{n} produção sem ano fica fora da série · ', { n: fmtN(r.semAno) })
                            : tr('%{n} produções sem ano ficam fora da série · ', { n: fmtN(r.semAno) }))
                        + '<button type="button" class="d6-link" data-evo-ano>' + esc(tr('completar o ano')) + '</button></span>' : '');
                const btnAno = footerEl.querySelector('[data-evo-ano]');
                if (btnAno) btnAno.addEventListener('click', () => {
                    estadoD6.fila.semAno = true;
                    estadoD6.fila.ies = estadoD6.iesSelecionada === 'REDE' ? '' : estadoD6.iesSelecionada;
                    renderFilaD6();
                    const sec = host.querySelector('#d6-fila');
                    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
                });
            }
        }

        // ── Aba "Desempenho por IES" ────────────────────────────────────────
        function barraIesHTML(qtd, pct, meta) {
            return '<div class="d6-ies-barra">'
                + '<span class="d6-ies-trilho" aria-hidden="true">'
                  + '<span class="d6-ies-fill" style="width:' + Math.min(100, Number(pct || 0)) + '%;"></span>'
                  + (meta != null ? '<span class="d6-comp-meta" style="left:' + meta + '%;"></span>' : '')
                + '</span>'
                + '<span class="d6-ies-val"><strong>' + fmtN(qtd) + '</strong> <small>' + fmtPctD6(pct) + '</small></span>'
              + '</div>';
        }

        function renderAbaDesempenhoIES() {
            const pane0 = host.querySelector('#d6-tab-pane-0');
            const tabCount0 = host.querySelector('#d6-tab-count-0');
            if (!pane0) return;

            const recorte = obterConsolidadoRecorte();
            const itens = (recorte.itens || []).slice().sort((a, b) => Number(b.nota_base || 0) - Number(a.nota_base || 0));
            if (tabCount0) tabCount0.textContent = itens.length;

            if (!itens.length) {
                pane0.innerHTML = '<p class="cgt-sem-registro">' + esc(tr('Nenhuma instituição encontrada para o filtro selecionado.')) + '</p>';
                return;
            }

            const linhasHtml = itens.map(item => {
                const isSel = estadoD6.iesSelecionada === item.ies;
                const cota = Number(item.destaques_cota || 3);
                const dest = Number(item.destaques || 0);
                const classeDest = dest > cota ? ' is-acima' : (dest === 0 ? ' is-zero' : '');
                const semEv = Number(item.sem_evidencia || 0);
                return '<tr class="d6-ies-row' + (isSel ? ' is-selected' : '') + '" data-row-ies="' + esc(item.ies) + '" tabindex="0" title="' + esc(tr('Clique para focar em %{ies}', { ies: item.ies })) + '">'
                    + '<td class="d6-ies-nome"><strong>' + esc(item.ies) + '</strong>'
                      + (item.papel ? ' <span class="d6-ies-papel">' + esc(tr(item.papel)) + '</span>' : '')
                      + '<div class="d6-ies-sub">' + esc(item.nome || '') + '</div></td>'
                    + '<td class="tb-num">' + fmtN(item.total) + '</td>'
                    + '<td>' + barraIesHTML(item.coautoria_int, item.pct_coautoria, 50) + '</td>'
                    + '<td>' + barraIesHTML(item.veiculo_int, item.pct_veiculo, null) + '</td>'
                    + '<td class="tb-num' + (semEv ? '' : ' d6-muted') + '">' + fmtN(semEv) + '</td>'
                    + '<td class="tb-num"><span class="d6-dest' + classeDest + '">' + dest + '/' + cota + '</span></td>'
                    + '<td class="tb-num d6-nota-cel" title="' + esc(tr('Coautoria %{ptsC} + veículo %{ptsV} pts', { ptsC: fmtDec(item.pts_coautoria), ptsV: fmtDec(item.pts_veiculo) })) + '">'
                      + '<strong>' + fmtN(item.nota_base) + '</strong></td>'
                  + '</tr>';
            }).join('');

            const cons = estadoD6.dadosConsolidado || {};
            const tot = calcNotaD6(
                itens.reduce((s, i) => s + Number(i.total || 0), 0),
                itens.reduce((s, i) => s + Number(i.coautoria_int || 0), 0),
                itens.reduce((s, i) => s + Number(i.veiculo_int || 0), 0));
            const somaK = (k) => itens.reduce((s, i) => s + Number(i[k] || 0), 0);

            pane0.innerHTML = ''
                + '<div class="tb-wrap"><table class="tb-tabela d6-ies-tabela">'
                  + '<thead><tr>'
                    + '<th style="text-align:left;">' + esc(tr('Instituição (IES)')) + '</th>'
                    + '<th class="tb-num">' + esc(tr('Produções')) + '</th>'
                    + '<th>' + tr('Coautoria internacional <small>(meta 50%)</small>') + '</th>'
                    + '<th>' + esc(tr('Veículo internacional')) + '</th>'
                    + '<th class="tb-num" title="' + esc(tr('Sem veículo nem coautoria internacional')) + '">' + esc(tr('Sem evidência')) + '</th>'
                    + '<th class="tb-num" title="' + esc(tr('Cota de 3 destaques de impacto por IES')) + '">' + esc(tr('Destaques')) + '</th>'
                    + '<th class="tb-num">' + esc(tr('Nota D6')) + '</th>'
                  + '</tr></thead>'
                  + '<tbody>' + linhasHtml + '</tbody>'
                  + '<tfoot><tr class="d6-ies-total">'
                    + '<td style="text-align:left;">' + esc(tr('Rede (%{n} IES)', { n: itens.length })) + '</td>'
                    + '<td class="tb-num">' + fmtN(somaK('total')) + '</td>'
                    + '<td>' + barraIesHTML(somaK('coautoria_int'), tot.pctCoaut, 50) + '</td>'
                    + '<td>' + barraIesHTML(somaK('veiculo_int'), tot.pctVeic, null) + '</td>'
                    + '<td class="tb-num">' + fmtN(somaK('sem_evidencia')) + '</td>'
                    + '<td class="tb-num">' + fmtN(somaK('destaques')) + '/' + fmtN(cons.cota_destaques || itens.length * 3) + '</td>'
                    + '<td class="tb-num d6-nota-cel"><strong>' + tot.nota + '</strong></td>'
                  + '</tr></tfoot>'
                + '</table></div>';

            pane0.querySelectorAll('[data-row-ies]').forEach(tr => {
                const focar = () => {
                    const sigla = tr.getAttribute('data-row-ies');
                    estadoD6.iesSelecionada = (estadoD6.iesSelecionada === sigla) ? 'REDE' : sigla;
                    atualizarTudoD6(true);
                };
                tr.addEventListener('click', focar);
                tr.addEventListener('keydown', ev => { if (ev.key === 'Enter') focar(); });
            });
        }

        function inicializarAbaArtigos() {
            const pane1 = host.querySelector('#d6-tab-pane-1');
            if (!pane1) return;

            let paginaAtual = 1;
            const limite = 15;
            let carregandoArtigos = false;

            pane1.innerHTML = ''
                + '<div class="dm-filtros-bar d6-artigos-bar">'
                  + '<div class="d6-art-field">'
                    + '<label for="dm-filtro-ies">' + esc(tr('Instituição (IES)')) + '</label>'
                    + '<select id="dm-filtro-ies" class="cv-select">'
                      + '<option value="">' + esc(tr('Todas as IES')) + '</option>'
                    + '</select>'
                  + '</div>'
                  + '<div class="d6-art-field">'
                    + '<label for="dm-filtro-ano">' + esc(tr('Ano')) + '</label>'
                    + '<select id="dm-filtro-ano" class="cv-select">'
                      + '<option value="">' + esc(tr('Todos (2017–2026+)')) + '</option>'
                      + '<option value="2026">2026</option>'
                      + '<option value="2025">2025</option>'
                      + '<option value="2024">2024</option>'
                      + '<option value="2023">2023</option>'
                      + '<option value="2022">2022</option>'
                      + '<option value="2021">2021</option>'
                      + '<option value="2020">2020</option>'
                      + '<option value="2019">2019</option>'
                      + '<option value="2018">2018</option>'
                      + '<option value="2017">2017</option>'
                    + '</select>'
                  + '</div>'
                  + '<div class="d6-art-field d6-art-field-grow">'
                    + '<label for="dm-filtro-busca">' + esc(tr('Buscar por título do artigo')) + '</label>'
                    + '<input type="text" id="dm-filtro-busca" class="cv-select d6-art-input" placeholder="' + esc(tr('Digite termos em inglês ou português...')) + '">'
                  + '</div>'
                  + '<label class="d6-art-check">'
                    + '<input type="checkbox" id="dm-filtro-coautoria" value="1">'
                    + '<span>' + esc(tr('Apenas coautoria int.')) + '</span>'
                  + '</label>'
                  + '<button type="button" class="d6-art-btn-filtrar" id="dm-btn-filtrar">'
                    + '<i class="fi fi-rr-search" aria-hidden="true"></i> ' + esc(tr('Filtrar'))
                  + '</button>'
                + '</div>'
                + '<div id="dm-artigos-resultado"></div>';

            const resultadoHost = pane1.querySelector('#dm-artigos-resultado');
            const selIES = pane1.querySelector('#dm-filtro-ies');
            const selAno = pane1.querySelector('#dm-filtro-ano');
            const inpBusca = pane1.querySelector('#dm-filtro-busca');
            const chkCoaut = pane1.querySelector('#dm-filtro-coautoria');

            async function carregarPagina(pag) {
                if (carregandoArtigos) return;
                carregandoArtigos = true;
                paginaAtual = pag;

                resultadoHost.innerHTML = '<div style="padding:28px;text-align:center;color:var(--color-text-muted);">'
                    + '<i class="fi fi-rr-spinner fi-spin" style="margin-right:8px;"></i>' + esc(tr('Carregando artigos Scopus...')) + '</div>';

                let iesParam = (selIES.value || '').trim();
                if (!iesParam) {
                    const iesDoTema = obterIESParticipantesAtivas();
                    if (iesDoTema && iesDoTema.length) {
                        iesParam = iesDoTema.join(',');
                    }
                }
                const ano = (selAno.value || '').trim();
                const busca = (inpBusca.value || '').trim();
                const coaut = chkCoaut.checked;

                const params = new URLSearchParams();
                params.set('pagina', String(paginaAtual));
                params.set('limite', String(limite));
                if (iesParam) params.set('ies', iesParam);
                if (ano) params.set('ano', ano);
                if (busca) params.set('busca', busca);
                if (coaut) params.set('coautoria_int', 'true');

                try {
                    const token = localStorage.getItem('cgt_token');
                    const resp = await fetch('/api/producoes/' + encodeURIComponent(rede) + '/artigos?' + params.toString(), {
                        headers: token ? { 'Authorization': 'Bearer ' + token } : {},
                    });
                    if (!resp.ok) {
                        resultadoHost.innerHTML = '<p class="cgt-sem-registro">' + esc(tr('Erro ao buscar artigos.')) + '</p>';
                        carregandoArtigos = false;
                        return;
                    }
                    const dados = await resp.json();
                    renderTabelaArtigos(resultadoHost, dados, carregarPagina);
                    const tabCount1 = host.querySelector('#d6-tab-count-1');
                    if (tabCount1) tabCount1.textContent = (dados.total || 0).toLocaleString(idiomaAtual());
                } catch (e) {
                    console.error('[CGT] Erro ao buscar artigos:', e);
                    resultadoHost.innerHTML = '<p class="cgt-sem-registro">' + esc(tr('Falha na conexão com o servidor.')) + '</p>';
                } finally {
                    carregandoArtigos = false;
                }
            }

            pane1.querySelector('#dm-btn-filtrar').addEventListener('click', () => carregarPagina(1));
            inpBusca.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') carregarPagina(1);
            });
            selIES.addEventListener('change', () => {
                estadoD6.iesSelecionada = selIES.value || 'REDE';
                atualizarTudoD6(false);
                carregarPagina(1);
            });
            selAno.addEventListener('change', () => carregarPagina(1));
            chkCoaut.addEventListener('change', () => carregarPagina(1));

            estadoD6.recarregarArtigos = () => {
                selIES.value = estadoD6.iesSelecionada === 'REDE' ? '' : estadoD6.iesSelecionada;
                carregarPagina(1);
            };

            carregarPagina(1);
        }

        // ── Fila de revisão: produções sem evidência de internacionalização ──
        const SUBTIPO_D6 = { artigo: 'Artigo', livro: 'Livro ou capítulo', anais: 'Trabalho em anais', tese: 'Tese', patente: 'Patente', outro: 'Outro' };
        const nomePaisD6 = (cod) => {
            try { return new Intl.DisplayNames([idiomaAtual()], { type: 'region' }).of(String(cod).toUpperCase()) || cod; } catch (e) { return cod; }
        };
        const temCoautD6 = (p) => Boolean(String(p.coautores_estrangeiros || '').trim())
            || (Array.isArray(p.paises_coautores) && p.paises_coautores.some(c => c && String(c).toUpperCase() !== 'BR'));

        function valorFila(p) {
            const e = estadoD6.fila.edits.get(String(p.id)) || {};
            return {
                ano: e.ano !== undefined ? e.ano : (p.ano || ''),
                veic: e.veic !== undefined ? e.veic : (p.is_veiculo_internacional === true ? true : (p.is_veiculo_internacional === false ? false : null)),
                paises: e.paises !== undefined ? e.paises : (Array.isArray(p.paises_coautores) ? p.paises_coautores.filter(c => c && String(c).toUpperCase() !== 'BR') : []),
                dest: e.dest !== undefined ? e.dest : p.is_destaque_impacto === true,
                origem: e.origem || '',
            };
        }

        function itensDaFila() {
            const todas = estado.dados.producao_cientifica || [];
            return todas.filter(p => estadoD6.fila.semAno ? !p.ano : (!p.is_veiculo_internacional && !temCoautD6(p)));
        }

        function alteracoesFila() {
            const out = [];
            const porId = new Map((estado.dados.producao_cientifica || []).map(p => [String(p.id), p]));
            estadoD6.fila.edits.forEach((e, id) => {
                const p = porId.get(id);
                if (!p) return;
                const corpo = {};
                if (e.ano !== undefined && String(e.ano || '') !== String(p.ano || '')) {
                    const n = parseInt(e.ano, 10);
                    if (n >= 1990 && n <= 2040) corpo.ano = n;
                }
                if (e.veic !== undefined && e.veic !== null && e.veic !== (p.is_veiculo_internacional === true)) corpo.is_veiculo_internacional = e.veic;
                if (e.paises !== undefined) {
                    const antes = (p.paises_coautores || []).filter(c => String(c).toUpperCase() !== 'BR').map(String).sort().join(',');
                    if (e.paises.slice().sort().join(',') !== antes) corpo.paises_coautores = e.paises.length ? ['BR'].concat(e.paises) : ['BR'];
                }
                if (e.dest !== undefined && e.dest !== (p.is_destaque_impacto === true)) corpo.is_destaque_impacto = e.dest;
                if (Object.keys(corpo).length) out.push({ p, corpo });
            });
            return out;
        }

        function previaNotaFila() {
            const cons = estadoD6.dadosConsolidado;
            if (!cons || !Array.isArray(cons.itens)) return null;
            let T = 0, C = 0, V = 0;
            cons.itens.forEach(i => { T += Number(i.total || 0); C += Number(i.coautoria_int || 0); V += Number(i.veiculo_int || 0); });
            const antes = calcNotaD6(T, C, V).nota;
            alteracoesFila().forEach(({ p, corpo }) => {
                const vAntes = p.is_veiculo_internacional === true;
                const cAntes = temCoautD6(p);
                const vDepois = corpo.is_veiculo_internacional !== undefined ? corpo.is_veiculo_internacional : vAntes;
                const cDepois = corpo.paises_coautores !== undefined ? corpo.paises_coautores.some(c => c !== 'BR') || Boolean(String(p.coautores_estrangeiros || '').trim()) : cAntes;
                V += (vDepois ? 1 : 0) - (vAntes ? 1 : 0);
                C += (cDepois ? 1 : 0) - (cAntes ? 1 : 0);
            });
            const n = calcNotaD6(T, C, V);
            return { antes, depois: Math.round((n.ptsCoaut + n.ptsVeic) * 10) / 10 };
        }

        function renderFilaD6() {
            const sec = host.querySelector('#d6-fila');
            if (!sec) return;
            const F = estadoD6.fila;
            if (!(estado.dados.producao_cientifica || []).length && !F.carregou) {
                F.carregou = true;
                window.CGT.carregar('producao_cientifica').then(l => {
                    if (Array.isArray(l) && l.length) { estado.dados.producao_cientifica = l; renderFilaD6(); }
                }).catch(() => {});
                return;
            }
            const base = itensDaFila();
            const todasSemEv = (estado.dados.producao_cientifica || []).filter(p => !p.is_veiculo_internacional && !temCoautD6(p));
            if (!base.length && !F.semAno && !F.edits.size) { sec.hidden = true; sec.innerHTML = ''; return; }
            sec.hidden = false;
            const porIes = {};
            base.forEach(p => { const k = p.ies || p.instituicao_id || '—'; porIes[k] = (porIes[k] || 0) + 1; });
            if (F.ies && !porIes[F.ies]) F.ies = '';
            const lista = base.filter(p => !F.ies || (p.ies || p.instituicao_id) === F.ies)
                .sort((a, b) => String(a.ies).localeCompare(String(b.ies)) || String(a.titulo).localeCompare(String(b.titulo)));
            const LIM = 10;
            const visiveis = F.todas ? lista : lista.slice(0, LIM);
            const mud = alteracoesFila();
            const prev = mud.length ? previaNotaFila() : null;
            const comDoi = lista.filter(p => p.doi).length;

            const linhas = visiveis.map(p => {
                const v = valorFila(p);
                const id = esc(String(p.id));
                const tipo = SUBTIPO_D6[p.subtipo] ? tr(SUBTIPO_D6[p.subtipo]) : (p.subtipo || '');
                return '<tr' + (estadoD6.fila.edits.has(String(p.id)) ? ' class="is-editada"' : '') + '>'
                    + '<th scope="row"><span class="d6-fila-ref" title="' + esc(p.titulo || '') + '">' + esc(p.titulo || '—') + '</span>'
                      + '<span class="d6-fila-meta">' + esc([p.ies, tipo].filter(Boolean).join(' · '))
                      + (p.doi ? ' · DOI ' + esc(p.doi) : '') + (v.origem ? ' · <em>' + esc(tr('sugestão do OpenAlex')) + '</em>' : '') + '</span></th>'
                    + '<td><input type="number" class="d6-fila-ano" min="1990" max="2040" inputmode="numeric" placeholder="' + esc(tr('ano')) + '" value="' + esc(String(v.ano || '')) + '" data-fila-ano="' + id + '" aria-label="' + esc(tr('Ano de publicação')) + '"></td>'
                    + '<td><span class="d6-sn" role="group" aria-label="' + esc(tr('Veículo internacional')) + '">'
                      + '<button type="button" data-fila-veic="' + id + '" data-v="1" aria-pressed="' + (v.veic === true) + '"' + (v.veic === true ? ' class="on"' : '') + '>' + esc(tr('Sim')) + '</button>'
                      + '<button type="button" data-fila-veic="' + id + '" data-v="0" aria-pressed="' + (v.veic === false) + '"' + (v.veic === false ? ' class="on"' : '') + '>' + esc(tr('Não')) + '</button>'
                    + '</span></td>'
                    + '<td><input type="text" class="d6-fila-paises" placeholder="' + esc(tr('sem coautor estrangeiro (ex.: US, PT)')) + '" value="' + esc(v.paises.join(', ')) + '"'
                      + ' title="' + esc(v.paises.map(nomePaisD6).join(', ')) + '" data-fila-paises="' + id + '" aria-label="' + esc(tr('Países dos coautores estrangeiros (códigos ISO)')) + '"></td>'
                    + '<td class="tb-num"><input type="checkbox" class="d6-fila-dest" data-fila-dest="' + id + '"' + (v.dest ? ' checked' : '') + ' aria-label="' + esc(tr('Destaque de impacto')) + '"></td>'
                  + '</tr>';
            }).join('');

            const segIes = '<div class="d6-seg" role="group" aria-label="' + esc(tr('Filtrar por IES')) + '">'
                + '<button type="button" data-fila-ies=""' + (!F.ies ? ' class="on"' : '') + ' aria-pressed="' + !F.ies + '">' + esc(tr('Todas · %{n}', { n: base.length })) + '</button>'
                + Object.keys(porIes).sort((a, b) => porIes[b] - porIes[a]).map(k =>
                    '<button type="button" data-fila-ies="' + esc(k) + '"' + (F.ies === k ? ' class="on"' : '') + ' aria-pressed="' + (F.ies === k) + '">' + esc(k) + ' · ' + porIes[k] + '</button>').join('')
                + '</div>';
            const segModo = '<div class="d6-seg" role="group" aria-label="' + esc(tr('O que revisar')) + '">'
                + '<button type="button" data-fila-modo="ev"' + (!F.semAno ? ' class="on"' : '') + '>' + esc(tr('Sem evidência · %{n}', { n: todasSemEv.length })) + '</button>'
                + '<button type="button" data-fila-modo="ano"' + (F.semAno ? ' class="on"' : '') + '>' + esc(tr('Sem ano · %{n}', { n: (estado.dados.producao_cientifica || []).filter(p => !p.ano).length })) + '</button>'
                + '</div>';

            sec.innerHTML = '<div class="gv-head">'
                  + '<div><h2 class="gv-tit" id="d6-fila-tit">' + esc(F.semAno ? tr('Completar o ano das produções') : tr('Revisar produções sem evidência de internacionalização')) + '</h2>'
                  + '<p class="gv-sub">' + esc(F.semAno
                      ? tr('Produções sem ano ficam fora da evolução anual.')
                      : tr('%{n} produções não têm veículo internacional nem coautor estrangeiro informado. Confirme aqui, em lote.', { n: todasSemEv.length })) + '</p></div>'
                  + '<div class="d6-fila-acoes">'
                    + (comDoi && !F.semAno ? '<button type="button" class="gv-btn" data-fila-doi' + (F.buscandoDoi ? ' disabled' : '') + '>'
                        + esc(F.buscandoDoi ? tr('Buscando…') : tr('Buscar dados pelo DOI · %{n}', { n: comDoi })) + '</button>' : '')
                    + '<button type="button" class="gv-btn gv-btn--primario" data-fila-salvar' + (mud.length && !F.salvando ? '' : ' disabled') + '>'
                      + esc(F.salvando ? tr('Salvando…') : (mud.length ? (mud.length === 1 ? tr('Salvar 1 alteração') : tr('Salvar %{n} alterações', { n: mud.length })) : tr('Salvar'))) + '</button>'
                  + '</div>'
                + '</div>'
                + '<div class="d6-fila-filtros">' + segModo + segIes + '</div>'
                + (lista.length
                    ? '<div class="d6-fila-wrap"><table class="d6-fila-tab"><thead><tr>'
                      + '<th scope="col">' + esc(tr('Produção')) + '</th><th scope="col" class="d6-c-ano">' + esc(tr('Ano')) + '</th><th scope="col" class="d6-c-veic">' + esc(tr('Veículo internacional')) + '</th>'
                      + '<th scope="col" class="d6-c-paises">' + esc(tr('Países dos coautores')) + '</th><th scope="col" class="d6-c-dest tb-num">' + esc(tr('Destaque')) + '</th>'
                      + '</tr></thead><tbody>' + linhas + '</tbody></table></div>'
                    : '<p class="gv-vazio">' + esc(tr('Nada a revisar neste recorte.')) + '</p>')
                + '<p class="d6-fila-rodape">'
                  + (lista.length > LIM ? (F.todas ? '<button type="button" class="d6-link" data-fila-todas="0">' + esc(tr('mostrar menos')) + '</button>'
                      : esc(tr('Mostrando %{lim} de %{total} · ', { lim: LIM, total: lista.length })) + '<button type="button" class="d6-link" data-fila-todas="1">' + esc(tr('mostrar todas')) + '</button>') : '')
                  + (prev ? (lista.length > LIM ? ' · ' : '') + tr('Prévia da nota da rede com as alterações marcadas: <strong>%{antes} → %{depois}</strong>', { antes: esc(fmtN(Math.round(prev.antes))), depois: esc(fmtDec(prev.depois)) }) : '')
                + '</p>'
                + '<p class="d6-fila-erro" id="d6-fila-erro" role="alert" hidden></p>';

            ligarFilaD6(sec);
        }

        function editarFila(id, campo, valor) {
            const e = estadoD6.fila.edits.get(id) || {};
            e[campo] = valor;
            estadoD6.fila.edits.set(id, e);
        }

        function ligarFilaD6(sec) {
            sec.querySelectorAll('[data-fila-ies]').forEach(b => b.addEventListener('click', () => {
                estadoD6.fila.ies = b.getAttribute('data-fila-ies'); estadoD6.fila.todas = false; renderFilaD6();
            }));
            sec.querySelectorAll('[data-fila-modo]').forEach(b => b.addEventListener('click', () => {
                estadoD6.fila.semAno = b.getAttribute('data-fila-modo') === 'ano'; estadoD6.fila.ies = ''; renderFilaD6();
            }));
            sec.querySelectorAll('[data-fila-todas]').forEach(b => b.addEventListener('click', () => {
                estadoD6.fila.todas = b.getAttribute('data-fila-todas') === '1'; renderFilaD6();
            }));
            sec.querySelectorAll('[data-fila-veic]').forEach(b => b.addEventListener('click', () => {
                const id = b.getAttribute('data-fila-veic');
                const v = b.getAttribute('data-v') === '1';
                const atual = valorFila((estado.dados.producao_cientifica || []).find(p => String(p.id) === id) || {}).veic;
                editarFila(id, 'veic', atual === v ? null : v);
                renderFilaD6();
            }));
            sec.querySelectorAll('[data-fila-ano]').forEach(inp => inp.addEventListener('change', () => {
                editarFila(inp.getAttribute('data-fila-ano'), 'ano', inp.value.trim()); renderFilaD6();
            }));
            sec.querySelectorAll('[data-fila-paises]').forEach(inp => inp.addEventListener('change', () => {
                const cods = inp.value.split(/[\s,;]+/).map(c => c.trim().toUpperCase()).filter(c => /^[A-Z]{2}$/.test(c) && c !== 'BR');
                editarFila(inp.getAttribute('data-fila-paises'), 'paises', Array.from(new Set(cods))); renderFilaD6();
            }));
            sec.querySelectorAll('[data-fila-dest]').forEach(chk => chk.addEventListener('change', () => {
                editarFila(chk.getAttribute('data-fila-dest'), 'dest', chk.checked); renderFilaD6();
            }));
            const salvar = sec.querySelector('[data-fila-salvar]');
            if (salvar) salvar.addEventListener('click', salvarFilaD6);
            const doi = sec.querySelector('[data-fila-doi]');
            if (doi) doi.addEventListener('click', buscarDoiD6);
        }

        async function salvarFilaD6() {
            const mud = alteracoesFila();
            if (!mud.length) return;
            const token = localStorage.getItem('cgt_token');
            const headers = Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {});
            estadoD6.fila.salvando = true;
            renderFilaD6();
            const falhas = [];
            for (const m of mud) {
                try {
                    const res = await fetch('/api/producoes/' + encodeURIComponent(rede) + '/' + encodeURIComponent(m.p.id), {
                        method: 'PUT', headers, body: JSON.stringify(m.corpo),
                    });
                    if (!res.ok) throw new Error(String(res.status));
                    Object.assign(m.p, m.corpo);
                    estadoD6.fila.edits.delete(String(m.p.id));
                } catch (e) {
                    falhas.push(String(m.p.titulo || '').slice(0, 60));
                }
            }
            estadoD6.fila.salvando = false;
            await recarregarDadosD6();
            if (window.CGT_FORM && window.CGT_FORM.toast) {
                window.CGT_FORM.toast(falhas.length ? tr('Algumas produções não foram salvas.') : tr('Produções atualizadas.'), falhas.length ? 'erro' : undefined);
            }
            if (falhas.length) {
                const erro = host.querySelector('#d6-fila-erro');
                if (erro) { erro.textContent = tr('Não salvou: %{lista}.', { lista: falhas.join('; ') }); erro.hidden = false; }
            }
        }

        // Consulta pública ao OpenAlex (sem chave). Só sugere: nada é gravado sem "Salvar".
        async function buscarDoiD6() {
            const F = estadoD6.fila;
            const lista = itensDaFila().filter(p => p.doi && (!F.ies || (p.ies || p.instituicao_id) === F.ies));
            F.buscandoDoi = true;
            renderFilaD6();
            let achou = 0, falhou = 0;
            for (const p of lista) {
                try {
                    const doiLimpo = String(p.doi).replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').trim();
                    const r = await fetch('https://api.openalex.org/works/https://doi.org/' + encodeURIComponent(doiLimpo) + '?mailto=suporte@qaleph.io');
                    if (!r.ok) { falhou++; continue; }
                    const w = await r.json();
                    const paises = new Set();
                    (w.authorships || []).forEach(a => {
                        (a.countries || []).forEach(c => c && paises.add(String(c).toUpperCase()));
                        (a.institutions || []).forEach(i => i && i.country_code && paises.add(String(i.country_code).toUpperCase()));
                    });
                    paises.delete('BR');
                    let paisVeic = '';
                    const src = w.primary_location && w.primary_location.source;
                    if (src && src.id) {
                        const rs = await fetch('https://api.openalex.org/sources/' + encodeURIComponent(String(src.id).split('/').pop()) + '?mailto=suporte@qaleph.io');
                        if (rs.ok) paisVeic = String(((await rs.json()) || {}).country_code || '').toUpperCase();
                    }
                    const id = String(p.id);
                    if (paises.size) editarFila(id, 'paises', Array.from(paises));
                    if (paisVeic) editarFila(id, 'veic', paisVeic !== 'BR');
                    if (paises.size || paisVeic) { editarFila(id, 'origem', 'openalex'); achou++; }
                } catch (e) {
                    falhou++;
                }
            }
            F.buscandoDoi = false;
            renderFilaD6();
            if (window.CGT_FORM && window.CGT_FORM.toast) {
                window.CGT_FORM.toast(falhou && !achou
                    ? tr('Não foi possível consultar o OpenAlex deste computador.')
                    : tr('%{n} sugestão(ões) preenchida(s). Confira e clique em Salvar.', { n: achou }), falhou && !achou ? 'erro' : undefined);
            }
        }

        async function recarregarDadosD6() {
            try {
                const token = localStorage.getItem('cgt_token');
                const cab = token ? { Authorization: 'Bearer ' + token } : {};
                const qs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
                    ? window.CGT_FILTROS_GLOBAIS.queryString() : '';
                const [rEv, rCons, prods] = await Promise.all([
                    fetch('/api/producoes/' + encodeURIComponent(rede) + '/evolucao-anual' + qs, { headers: cab }),
                    fetch('/api/producoes/' + encodeURIComponent(rede) + '/consolidado-diagnostico' + qs, { headers: cab }),
                    window.CGT.carregar('producao_cientifica').catch(() => null),
                ]);
                if (rEv.ok) estadoD6.dadosEvolucao = await rEv.json();
                if (rCons.ok) estadoD6.dadosConsolidado = await rCons.json();
                if (Array.isArray(prods)) estado.dados.producao_cientifica = prods;
            } catch (e) {
                console.warn('[CGT] recarga D6 falhou:', e);
            }
            atualizarTudoD6(true);
        }

        function atualizarTudoD6(sincronizarArtigos) {
            const selArtIes = host.querySelector('#dm-filtro-ies');
            if (selArtIes && selArtIes.options.length <= 1) {
                const itensIes = (estadoD6.dadosConsolidado && estadoD6.dadosConsolidado.itens) || [];
                itensIes.forEach(i => {
                    const o = document.createElement('option');
                    o.value = i.ies;
                    o.textContent = i.ies;
                    selArtIes.appendChild(o);
                });
            }
            renderBarraTopo();
            renderNotaD6();
            renderSituacaoD6();
            renderGraficoEvolucao();
            renderAbaDesempenhoIES();
            renderFilaD6();
            document.dispatchEvent(new CustomEvent('cgt:d6-recorte', {
                detail: { ies: estadoD6.iesSelecionada, iesTema: obterIESParticipantesAtivas() },
            }));
            if (sincronizarArtigos && typeof estadoD6.recarregarArtigos === 'function') {
                estadoD6.recarregarArtigos();
            }
            atualizarBotaoFiltrosD6();
        }

        function contarFiltrosAtivosD6() {
            return [estadoD6.iesSelecionada !== 'REDE' ? estadoD6.iesSelecionada : '', estadoD6.temaSelecionado].filter(Boolean).length;
        }

        function atualizarBotaoFiltrosD6() {
            const btn = document.getElementById('d6-filtros-toggle');
            const bar = document.getElementById('d6-filtros-bar');
            if (!btn) return;
            const n = contarFiltrosAtivosD6();
            const badge = btn.querySelector('.cg-filtros-badge');
            if (badge) {
                badge.textContent = n;
                badge.hidden = n === 0;
            }
            if (n > 0) {
                btn.classList.add('cg-toggle-ativo');
            } else {
                btn.classList.remove('cg-toggle-ativo');
            }
            btn.setAttribute('aria-expanded', estadoD6.filtroAberto ? 'true' : 'false');
            if (bar) {
                if (estadoD6.filtroAberto) {
                    bar.classList.add('cg-filtros-aberta');
                    bar.setAttribute('aria-hidden', 'false');
                } else {
                    bar.classList.remove('cg-filtros-aberta');
                    bar.setAttribute('aria-hidden', 'true');
                }
            }
        }

        function injetarBotaoToggleD6() {
            if (document.getElementById('d6-filtros-toggle')) return;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'd6-filtros-toggle';
            btn.className = 'cg-filtros-toggle-btn';
            btn.setAttribute('aria-expanded', 'false');
            btn.setAttribute('aria-controls', 'd6-filtros-bar');
            btn.innerHTML =
                '<svg class="cg-filtros-toggle-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor"'
                + ' stroke-width="1.75" stroke-linecap="round" aria-hidden="true">'
                + '<path d="M2 4h12"/><path d="M5 8h6"/><path d="M7 12h2"/>'
                + '</svg>'
                + '<span>' + esc(tr('Filtros')) + '</span>'
                + '<span class="cg-filtros-badge" hidden role="status" aria-atomic="true"></span>';
            btn.addEventListener('click', () => {
                estadoD6.filtroAberto = !estadoD6.filtroAberto;
                atualizarBotaoFiltrosD6();
            });
            const acoes = document.querySelector('.cgt-topbar-acoes');
            if (acoes) acoes.prepend(btn);
        }

        injetarBotaoToggleD6();
        if (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.sincronizar === 'function') {
            window.CGT_FILTROS_GLOBAIS.sincronizar();
        }

        host.querySelectorAll('.d6-visao-tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const modo = btn.getAttribute('data-d6-visao') || 'ambas';
                estadoD6.modoVisaoEvolucao = modo;
                renderGraficoEvolucao();
            });
        });

        const selTema = host.querySelector('#d6-filtro-tema');
        if (selTema) {
            selTema.addEventListener('change', () => {
                estadoD6.temaSelecionado = selTema.value;
                atualizarTudoD6(true);
            });
        }

        const btnLimpar = host.querySelector('#d6-btn-limpar');
        if (btnLimpar) {
            btnLimpar.addEventListener('click', () => {
                estadoD6.iesSelecionada = 'REDE';
                estadoD6.temaSelecionado = '';
                if (selTema) selTema.value = '';
                atualizarTudoD6(true);
            });
        }

        const navAbas = host.querySelector('#d6-tabs-nav');
        if (navAbas) {
            navAbas.querySelectorAll('.ioc-tab-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const idx = Number(btn.getAttribute('data-d6-tab') || 0);
                    estadoD6.abaAtiva = idx;
                    navAbas.querySelectorAll('.ioc-tab-btn').forEach(b => {
                        const ativo = b === btn;
                        b.classList.toggle('active', ativo);
                        b.setAttribute('aria-selected', ativo ? 'true' : 'false');
                    });
                    const p0 = host.querySelector('#d6-tab-pane-0');
                    const p1 = host.querySelector('#d6-tab-pane-1');
                    if (p0) p0.style.display = idx === 0 ? '' : 'none';
                    if (p1) p1.style.display = idx === 1 ? '' : 'none';
                });
            });
        }

        inicializarAbaArtigos();

        try {
            const token = localStorage.getItem('cgt_token');
            const cabecalhos = token ? { 'Authorization': 'Bearer ' + token } : {};
            const qs = (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.queryString === 'function')
                ? window.CGT_FILTROS_GLOBAIS.queryString()
                : '';

            const [respEvolucao, respConsolidado, respEstat] = await Promise.all([
                fetch('/api/producoes/' + encodeURIComponent(rede) + '/evolucao-anual' + qs, { headers: cabecalhos }),
                fetch('/api/producoes/' + encodeURIComponent(rede) + '/consolidado-diagnostico' + qs, { headers: cabecalhos }),
                fetch('/api/producoes/' + encodeURIComponent(rede) + '/estatisticas' + qs, { headers: cabecalhos }).catch(() => null),
            ]);

            if (respEvolucao.ok) {
                estadoD6.dadosEvolucao = await respEvolucao.json();
            }
            if (respConsolidado.ok) {
                estadoD6.dadosConsolidado = await respConsolidado.json();
            }
            const estatD6 = (respEstat && respEstat.ok) ? await respEstat.json().catch(() => null) : null;
            atualizarTudoD6(false);
            // "Sem dados" só quando NENHUMA fonte tem registro: a linha de base
            // agregada (consolidado), a série anual e as produções cadastradas.
            // Antes olhava só o consolidado e escondia os gráficos de redes que
            // já tinham produções lançadas.
            const itensD6 = (estadoD6.dadosConsolidado && estadoD6.dadosConsolidado.itens) || [];
            const serieD6 = (estadoD6.dadosEvolucao && estadoD6.dadosEvolucao.rede_geral) || [];
            const temDadosD6 = itensD6.some(i => Number(i.total || 0) > 0)
                || serieD6.some(s => Number(s.total || 0) > 0)
                || Number((estatD6 && estatD6.total_producoes) || 0) > 0;
            const roteiro = document.getElementById('d6-roteiro');
            if (!temDadosD6) {
                host.hidden = true;
                if (rowDistrib) rowDistrib.hidden = true;
                if (roteiro) {
                    roteiro.hidden = false;
                    roteiro.innerHTML = '<div class="gv-onb">'
                        + '<h3 class="gv-onb-tit" id="d6-rot-tit">' + esc(tr('Ainda não há registros de produção intelectual internacionalizada')) + '</h3>'
                        + '<p class="gv-onb-txt">' + esc(tr('O Anexo III avalia a produção bibliográfica, técnica/tecnológica e artístico-cultural com coautoria estrangeira ou publicada em veículo internacional.')) + '</p>'
                        + '<ol class="gv-etapas">'
                          + '<li class="gv-etapa">'
                            + '<span class="gv-etapa-num" aria-hidden="true">1</span>'
                            + '<div class="gv-etapa-txt"><strong>' + esc(tr('Produções em colaboração internacional')) + '</strong>'
                              + '<span>' + esc(tr('Cadastre artigos, livros, capítulos, patentes, softwares e demais obras da execução (2026+) ou da linha de base (2017–2024), com país do veículo ou dos coautores e crédito CAPES.')) + '</span></div>'
                            + '<button type="button" class="gv-btn gv-btn--primario" data-d6-roteiro="cad">' + esc(tr('Cadastrar produção')) + '</button>'
                          + '</li>'
                          + '<li class="gv-etapa">'
                            + '<span class="gv-etapa-num" aria-hidden="true">2</span>'
                            + '<div class="gv-etapa-txt"><strong>' + esc(tr('Diagnóstico das IES e critérios da Nota D6')) + '</strong>'
                              + '<span>' + esc(tr('Confira as medições de linha de base por IES e os critérios de pontuação (60 pts por coautoria até a meta OCDE de 50% e 40 pts por veículo internacional).')) + '</span></div>'
                            + '<button type="button" class="gv-btn" data-d6-roteiro="diag">' + esc(tr('Ver diagnóstico')) + '</button>'
                          + '</li>'
                        + '</ol></div>';
                    const bCad = roteiro.querySelector('[data-d6-roteiro="cad"]');
                    if (bCad) bCad.addEventListener('click', () => abrirModalCadastroProducao(null));
                    const bDiag = roteiro.querySelector('[data-d6-roteiro="diag"]');
                    if (bDiag) bDiag.addEventListener('click', abrirModalDiagnosticoDim);
                }
            } else {
                if (roteiro) { roteiro.hidden = true; roteiro.innerHTML = ''; }
                host.hidden = false;
            }
            aplicarEstadoVazio(!temDadosD6);
        } catch (e) {
            console.error('[CGT] Erro ao carregar dados de produção:', e);
        }
    }

    function renderTabelaArtigos(host, dados, onMudarPagina) {
        const artigos = dados.artigos || [];
        const total = dados.total || 0;
        const pagina = dados.pagina || 1;
        const totalPaginas = dados.total_paginas || 1;

        if (!artigos.length) {
            host.innerHTML = '<div style="padding:32px;text-align:center;color:var(--color-text-muted);">'
                + '<i class="fi fi-rr-search-alt" style="font-size:var(--fs-kpi);display:block;margin-bottom:8px;opacity:0.6;"></i>'
                + esc(tr('Nenhum artigo encontrado com os filtros aplicados.')) + '</div>';
            return;
        }

        const nomePais = (cod) => {
            const c = String(cod || '').trim();
            if (!/^[A-Za-z]{2}$/.test(c)) return c;
            try { return new Intl.DisplayNames([idiomaAtual()], { type: 'region' }).of(c.toUpperCase()) || c; } catch (e) { return c; }
        };
        const vazioCel = '<span class="d6-muted">—</span>';

        const linhasHtml = artigos.map(a => {
            const titulo = '<span class="d6-art-titulo" title="' + esc(a.titulo) + '">' + esc(a.titulo) + '</span>';
            const linkTitulo = a.link
                ? '<a class="d6-art-link" href="' + esc(a.link) + '" target="_blank" rel="noopener noreferrer">' + titulo
                  + ' <i class="fi fi-rr-arrow-up-right" aria-hidden="true"></i><span class="sr-only">' + esc(tr('(abre em nova aba)')) + '</span></a>'
                : titulo;

            const paisesCo = (a.paises_coautores || []).map(nomePais);
            const celCoaut = a.coautoria_internacional
                ? '<span class="d6-evid-sim">' + esc(tr('Sim')) + '</span>' + (paisesCo.length ? '<small class="d6-evid-pais">' + esc(paisesCo.join(', ')) + '</small>' : '')
                : vazioCel;
            const celVeic = a.veiculo_internacional
                ? '<span class="d6-evid-sim">' + esc(tr('Sim')) + '</span>' + (a.pais_veiculo ? '<small class="d6-evid-pais">' + esc(nomePais(a.pais_veiculo)) + '</small>' : '')
                : (a.pais_veiculo ? '<small class="d6-evid-pais">' + esc(nomePais(a.pais_veiculo)) + '</small>' : vazioCel);
            const semEvid = !a.coautoria_internacional && !a.veiculo_internacional;

            return '<tr' + (semEvid ? ' class="d6-art-sem-evid"' : '') + '>'
                + '<td class="d6-art-col-titulo">' + linkTitulo
                  + (semEvid ? '<span class="d6-art-flag">' + esc(tr('Sem evidência de internacionalização')) + '</span>' : '') + '</td>'
                + '<td class="d6-art-col-veic">' + esc(a.veiculo) + '</td>'
                + '<td><span class="d6-ies-papel">' + esc(a.ies) + '</span></td>'
                + '<td class="tb-num">' + esc(a.ano) + '</td>'
                + '<td class="d6-art-col-evid">' + celCoaut + '</td>'
                + '<td class="d6-art-col-evid">' + celVeic + '</td>'
                + '</tr>';
        }).join('');

        host.innerHTML = ''
            + '<div class="tb-wrap"><table class="tb-tabela">'
              + '<thead><tr>'
                + '<th>' + esc(tr('Título da Produção')) + '</th>'
                + '<th>' + esc(tr('Veículo / Periódico')) + '</th>'
                + '<th>IES</th>'
                + '<th class="tb-num">' + esc(tr('Ano')) + '</th>'
                + '<th>' + esc(tr('Coautoria int.')) + '</th>'
                + '<th>' + esc(tr('Veículo int.')) + '</th>'
              + '</tr></thead>'
              + '<tbody>' + linhasHtml + '</tbody>'
            + '</table></div>'
            + '<div class="dm-paginacao" style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-top:1px solid var(--color-border,#e5e7eb);background:var(--color-bg-card,#fff);border-radius:0 0 8px 8px;">'
              + '<button type="button" class="tb-btn tb-btn-sec" id="dm-btn-ant" ' + (pagina <= 1 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : '') + ' style="font-size:var(--fs-sm);padding:6px 14px;">' + esc(tr('« Anterior')) + '</button>'
              + '<span style="font-size:var(--fs-body);color:var(--color-text-muted,#666);font-weight:500;">' + tr('Página <strong>%{pagina}</strong> de <strong>%{totalPaginas}</strong> (%{total} artigos)', { pagina, totalPaginas, total: esc(total.toLocaleString(idiomaAtual())) }) + '</span>'
              + '<button type="button" class="tb-btn tb-btn-sec" id="dm-btn-prox" ' + (pagina >= totalPaginas ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : '') + ' style="font-size:var(--fs-sm);padding:6px 14px;">' + esc(tr('Próxima »')) + '</button>'
            + '</div>';

        const btnAnt = host.querySelector('#dm-btn-ant');
        const btnProx = host.querySelector('#dm-btn-prox');
        if (btnAnt && pagina > 1) {
            btnAnt.addEventListener('click', () => onMudarPagina(pagina - 1));
        }
        if (btnProx && pagina < totalPaginas) {
            btnProx.addEventListener('click', () => onMudarPagina(pagina + 1));
        }
    }

    function renderBlocos(silencioso, override) {
        const host = document.getElementById('dm-blocos');
        if (!host) return;
        host.innerHTML = '';
        if (DIM.slug === 'producao') {
            renderBlocoProducaoCientifica(host);
            return;
        }
        const contagensBlocos = [];
        DIM.blocos.forEach((b, i) => {
            const div = document.createElement('section');
            div.className = 'dm-bloco';
            div.id = 'bloco-' + i;
            host.appendChild(div);
            const ovBloco = override && Array.isArray(override.porBloco) ? override.porBloco[i] : null;
            const usaOverride = (override && override.colecao === b.colecao) || !!ovBloco;
            const docsBloco = ovBloco
                ? (ovBloco.docs || [])
                : (usaOverride ? (override.docs || []) : (estado.dados[b.colecao] || []));
            const totalOrigBloco = ovBloco && typeof ovBloco.totalOriginal === 'number'
                ? ovBloco.totalOriginal
                : (usaOverride && typeof override.totalOriginal === 'number' ? override.totalOriginal : undefined);
            contagensBlocos[i] = docsBloco.length;
            const cfg = Object.assign({}, b, {
                docs: docsBloco,
                totalOriginal: totalOrigBloco,
                detalhe: b.detalhe ? (base + b.detalhe + '/') : null,

                sessao: estado.sessao,
                aoSalvar: iniciar,

                vazioSilencioso: !!silencioso,
            });
            if (DIM.slug === 'cooperacao') {
                // Abas unificadas (montarAbasCooperacao) substituem o acordeão.
                cfg.menuContexto = true;
                cfg.colapsavel = false;
                cfg.sempreBusca = true;
                cfg.abrirModal = (doc, cadCfg) => abrirModalCadastroConvenio(doc, cadCfg, b);
                cfg.visualizarDetalhes = (doc) => abrirModalDetalhesConvenio(doc, b);
                cfg.excluirRegistro = (doc) => excluirConvenio(doc, b);
            }
            if (DIM.slug === 'curriculo') {
                // As abas já alternam os blocos; recolher escondia a tabela.
                cfg.colapsavel = false;
                cfg.sempreBusca = true;
                cfg.abrirModal = (doc, cadCfg) => abrirModalCadastroCurriculo(doc, cadCfg, b, i);
            }
            if (DIM.slug === 'casa') {
                // As abas já alternam os blocos; recolher escondia a tabela.
                cfg.colapsavel = false;
                cfg.sempreBusca = true;
                cfg.abrirModal = (doc, cadCfg) => abrirModalCadastroCasa(doc, cadCfg, b, i);
            }
            if (DIM.slug === 'mobilidade') {
                cfg.colapsavel = true;
                cfg.colapsadoPadrao = true;
                cfg.sempreBusca = true;
                cfg.abrirModal = (doc, cadCfg) => abrirModalCadastroMobilidade(doc, cadCfg, b, i);
            }
            if (DIM.slug === 'setor-nao-academico') {
                // Sem colapso: o cabeçalho interno (único controle de expandir)
                // é ocultado por CSS em #sna-tabs-secao, e as abas já fazem a
                // alternância. Recolhido por padrão, a tabela ficava invisível.
                cfg.colapsavel = false;
                cfg.sempreBusca = true;
                cfg.abrirModal = (doc, cadCfg) => abrirModalCadastroSetorNaoAcademico(doc, cadCfg, b, i);
            }
            if (DIM.slug === 'governanca') {
                if (b.formato !== 'texto') cfg.sempreBusca = true;
                cfg.abrirModal = (doc, cadCfg) => abrirModalCadastroGovernanca(doc, cadCfg, b, i);
            }
            if (b.formato === 'texto') window.CGT_TABELA.renderTexto(div, cfg);
            else window.CGT_TABELA.render(div, cfg);
        });
        if (DIM.slug === 'cooperacao') montarAbasCooperacao(contagensBlocos);
    }

    // ── Cooperação: abas unificadas no lugar dos acordeões ──────────────────
    const ROTULOS_ABAS_COOP = {
        convenios: 'Parcerias',
        bancas_internacionais: 'Bancas',
        projetos_cooperacao: 'Projetos',
        redes_internacionais: 'Redes',
        visibilidade_internacional: 'Eventos',
    };
    let abaCoopAtiva = 0;

    function aplicarAbaCooperacao(idx) {
        abaCoopAtiva = idx;
        const nav = document.getElementById('coop-tabs-nav');
        if (nav) {
            nav.querySelectorAll('[data-coop-aba]').forEach(btn => {
                const ativo = Number(btn.getAttribute('data-coop-aba')) === idx;
                btn.classList.toggle('active', ativo);
                btn.setAttribute('aria-selected', ativo ? 'true' : 'false');
                btn.tabIndex = ativo ? 0 : -1;
            });
        }
        document.querySelectorAll('#dm-blocos > .dm-bloco').forEach((sec, i) => {
            sec.classList.toggle('ioc-bloco-ativo', i === idx);
            sec.setAttribute('role', 'tabpanel');
            sec.setAttribute('aria-labelledby', 'coop-aba-' + i);
        });
    }

    function montarAbasCooperacao(contagens) {
        const nav = document.getElementById('coop-tabs-nav');
        if (!nav) return;
        if (abaCoopAtiva >= DIM.blocos.length) abaCoopAtiva = 0;
        nav.innerHTML = DIM.blocos.map((b, i) =>
            '<button type="button" class="ioc-tab-btn" role="tab" id="coop-aba-' + i + '"'
            + ' aria-controls="bloco-' + i + '" data-coop-aba="' + i + '">'
            + esc(tr(ROTULOS_ABAS_COOP[b.colecao] || b.titulo || b.colecao))
            + ' <span class="ioc-tab-count">' + Number(contagens[i] || 0).toLocaleString(idiomaAtual()) + '</span>'
            + '</button>'
        ).join('');
        const botoes = Array.from(nav.querySelectorAll('[data-coop-aba]'));
        botoes.forEach((btn, i) => {
            btn.addEventListener('click', () => aplicarAbaCooperacao(i));
            btn.addEventListener('keydown', ev => {
                if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
                ev.preventDefault();
                const prox = (i + (ev.key === 'ArrowRight' ? 1 : -1) + botoes.length) % botoes.length;
                aplicarAbaCooperacao(prox);
                botoes[prox].focus();
            });
        });
        aplicarAbaCooperacao(abaCoopAtiva);
    }

    const DM_SEM_DADOS_CSS = ''
        + '.dm-sem-dados .cv-row-2col,.dm-sem-dados .coop-grid-linha1,.dm-sem-dados .coop-grid-linha2,'
        + '.dm-sem-dados .d6-row-70-30,'
        + '.dm-sem-dados .ioc-tabs-card,.dm-sem-dados #dm-blocos,.dm-sem-dados .dm-bloco{display:none !important;}'
        + '.dm-vazio-dimensao{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;'
        + 'padding:40px 24px;margin-bottom:16px;border:1px dashed var(--color-border,#cbd5e1);border-radius:12px;'
        + 'color:var(--color-text-muted,#64748b);}'
        + '.dm-vazio-dimensao i{font-size:var(--fs-kpi);opacity:.7;}'
        + '.dm-vazio-dimensao strong{color:var(--color-text,#0f172a);font-size:var(--fs-h3);}';

    function aplicarEstadoVazio(semDados) {
        // Governança, Currículo, Casa, Cooperação, Mobilidade, Produção e Setor Não Acadêmico têm roteiro próprio de primeiros passos.
        if (DIM && (DIM.slug === 'governanca' || DIM.slug === 'curriculo' || DIM.slug === 'casa' || DIM.slug === 'cooperacao' || DIM.slug === 'mobilidade' || DIM.slug === 'producao' || DIM.slug === 'setor-nao-academico')) semDados = false;
        if (!document.getElementById('dm-sem-dados-css')) {
            const st = document.createElement('style');
            st.id = 'dm-sem-dados-css';
            st.textContent = DM_SEM_DADOS_CSS;
            document.head.appendChild(st);
        }
        const main = document.getElementById('conteudo') || document.querySelector('main');
        if (!main) return;
        main.classList.toggle('dm-sem-dados', !!semDados);
        let banner = document.getElementById('dm-vazio-dimensao');
        if (!semDados) {
            if (banner) banner.remove();
            return;
        }
        if (!banner) {
            banner = document.createElement('div');
            banner.id = 'dm-vazio-dimensao';
            banner.className = 'dm-vazio-dimensao';
            banner.innerHTML = ''
                + '<i class="fi fi-rr-inbox" aria-hidden="true"></i>'
                + '<strong>' + esc(tr('Ainda não há dados lançados nesta dimensão.')) + '</strong>'
                + '<span>' + esc(tr('Cadastre o primeiro registro para ver os indicadores e gráficos.')) + '</span>'
                + '<button type="button" class="tb-btn dm-btn-cadastrar-topbar" id="dm-vazio-btn-cadastrar">'
                + '<i class="fi fi-rr-plus" aria-hidden="true"></i> ' + esc(tr('Cadastrar')) + '</button>';
            const diag = document.getElementById('dm-diagnostico');
            if (diag && diag.parentNode === main) diag.insertAdjacentElement('afterend', banner);
            else main.insertBefore(banner, main.firstChild);
            banner.querySelector('#dm-vazio-btn-cadastrar').addEventListener('click', () => {
                const alvo = document.querySelector('.cgt-topbar-acoes .dm-btn-cadastrar-topbar');
                if (alvo) alvo.click();
            });
        }
    }

    // Coleções que são registros da própria dimensão, além das dos blocos.
    // As demais que colecoes() carrega são apoio (temas, cadastro das IES,
    // cotas, orçamento) e existem em toda rede implantada: contá-las fazia a
    // dimensão parecer preenchida, p.ex. Casa só com as 6 IES cadastradas.
    const DADOS_PROPRIOS_EXTRAS = {
        cooperacao: ['cotutelas_dupla_titulacao'],
        mobilidade: ['bolsas'],
    };

    function dimensaoSemDados() {
        const proprias = new Set(DIM.blocos.map(b => b.colecao));
        (DADOS_PROPRIOS_EXTRAS[DIM.slug] || []).forEach(c => proprias.add(c));
        return [...proprias].every(n => !(estado.dados[n] || []).length);
    }

    function diagnosticoDaRede() {
        const diag = estado.dados.diagnostico || [];
        return diag.map(d => {
            const sigla = String((d && (d.sigla || d.ies || d.id)) || '').trim();
            return Object.assign({}, d, {
                id: (d && d.id) || sigla,
                sigla: sigla,
                nome: (d && (d.nome || d.nome_completo)) || '',
                papel: (d && d.papel) || '',
            });
        }).filter(d => d.sigla || d.id);
    }

    function colecoes() {
        const s = new Set(['dimensoes', 'diagnostico']);
        if (DIM && DIM.slug === 'cooperacao') {
            s.add('temas');
            s.add('cotutelas_dupla_titulacao');
        }
        if (DIM && DIM.slug === 'producao') {
            s.add('temas');
        }
        if (DIM && DIM.slug === 'casa') {
            s.add('governanca_ies');
        }
        if (DIM && DIM.slug === 'governanca') {
            s.add('membros');
        }
        if (DIM && DIM.slug === 'curriculo') {
            s.add('tema_ppg');
        }
        if (DIM && DIM.slug === 'mobilidade') {
            s.add('bolsas');
            s.add('bolsas_cotas');
            s.add('orcamento');
        }
        if (DIM && DIM.slug === 'setor-nao-academico') {
            s.add('temas');
        }
        DIM.blocos.forEach(b => {
            if (DIM.slug === 'producao' && b.colecao === 'producao_cientifica') return;
            s.add(b.colecao);
        });
        return [...s];
    }

    async function iniciar() {
        if (!DIM) {

            const host = document.getElementById('dm-indicadores');
            if (host) {
                host.innerHTML = '<div class="cgt-vazio"><i class="fi fi-rr-interrogation" aria-hidden="true"></i>'
                    + '<strong>' + esc(tr('Dimensão não encontrada.')) + '</strong>'
                    + '<span>' + esc(tr('Escolha uma dimensão no menu ao lado.')) + '</span></div>';
            }
            return;
        }

        renderCabecalho();
        const secaoDiagInit = document.getElementById('dm-diagnostico');
        if (secaoDiagInit) {
            secaoDiagInit.innerHTML = '';
            secaoDiagInit.style.display = 'none';
        }
        renderDiagnostico();
        const temDashboardProprio = DIM.slug === 'cooperacao' || DIM.slug === 'curriculo' || DIM.slug === 'casa' || DIM.slug === 'producao' || DIM.slug === 'mobilidade' || DIM.slug === 'setor-nao-academico' || DIM.slug === 'governanca';
        if (!temDashboardProprio) {
            carregando(document.getElementById('dm-indicadores'), tr('Carregando…'));
        } else {
            ocultarIndicadores();
        }

        estado.sessao = await window.CGT.sessao();

        const nomes = colecoes();
        const res = await Promise.all(nomes.map(n => carregar(n).catch(() => [])));
        nomes.forEach((n, i) => { estado.dados[n] = res[i] || []; });
        const diag = estado.dados.diagnostico || [];
        estado.dados.instituicoes = diag.map(d => ({
            id: d.sigla || d.id,
            sigla: d.sigla || d.id,
            nome: d.nome || d.nome_completo || '',
            papel: d.papel || '',
        }));
        estado.carregado = true;

        const comeco = temDashboardProprio ? false : tudoPorPreencher();
        const secaoInd = document.getElementById('dm-indicadores');
        if (secaoInd && !temDashboardProprio) secaoInd.style.display = '';

        if (comeco) {
            renderTudoPorPreencher();
        } else {
            ocultarIndicadores();
            renderDiagnostico();
        }
        renderBlocos(comeco);
        if (DIM.slug !== 'producao') aplicarEstadoVazio(dimensaoSemDados());

        if (DIM.slug === 'cooperacao' && typeof window.CGT_ATUALIZAR_MAPA === 'function') {
            window.CGT_ATUALIZAR_MAPA(estado.dados.convenios || [], {
                diagnostico: diagnosticoDaRede(),
                temas: estado.dados.temas || [],
                cotutelas: estado.dados.cotutelas_dupla_titulacao || [],
                projetos_cooperacao: estado.dados.projetos_cooperacao || [],
                redes_internacionais: estado.dados.redes_internacionais || [],
                bancas_internacionais: estado.dados.bancas_internacionais || [],
                visibilidade_internacional: estado.dados.visibilidade_internacional || [],
                atualizarTabela: (docsFiltrados, totalOriginal) => {
                    renderBlocos(false, {
                        colecao: 'convenios',
                        docs: docsFiltrados,
                        totalOriginal: totalOriginal,
                    });
                },
            });
        }

        if (DIM.slug === 'curriculo' && typeof window.CGT_ATUALIZAR_CURRICULO === 'function') {
            window.CGT_CURRICULO_CADASTRAR = (idx) => {
                const i = Number(idx) || 0;
                abrirModalCadastroCurriculo(null, null, DIM.blocos[i], i);
            };
            window.CGT_ATUALIZAR_CURRICULO({
                comunicacao_ppgs: estado.dados.comunicacao_ppgs || [],
                curriculo_internacional: estado.dados.curriculo_internacional || [],
                tema_ppg: estado.dados.tema_ppg || [],
                diagnostico: diagnosticoDaRede(),
            }, {
                atualizarBlocos: (porBloco) => {
                    renderBlocos(false, { porBloco: porBloco });
                },
            });
        }

        if (DIM.slug === 'casa' && typeof window.CGT_ATUALIZAR_CASA === 'function') {
            window.CGT_CASA_CADASTRAR = (idx) => {
                const i = Number(idx) || 0;
                abrirModalCadastroCasa(null, null, DIM.blocos[i], i);
            };
            window.CGT_ATUALIZAR_CASA({
                curriculo_internacional: estado.dados.curriculo_internacional || [],
                presencas_internacionais: estado.dados.presencas_internacionais || [],
                diagnostico: diagnosticoDaRede(),
                governanca_ies: estado.dados.governanca_ies || [],
            }, {
                atualizarBlocos: (porBloco) => {
                    renderBlocos(false, { porBloco: porBloco });
                },
            });
        }

        if (DIM.slug === 'mobilidade' && typeof window.CGT_ATUALIZAR_MOBILIDADE === 'function') {
            window.CGT_ATUALIZAR_MOBILIDADE({
                diagnostico_mobilidade: estado.dados.diagnostico_mobilidade || [],
                editais_internos: estado.dados.editais_internos || [],
                afastamentos: estado.dados.afastamentos || [],
                bolsas: estado.dados.bolsas || [],
                orcamento: estado.dados.orcamento || [],
                bolsas_cotas: estado.dados.bolsas_cotas || [],
                diagnostico: diagnosticoDaRede(),
            }, {
                atualizarBlocos: (porBloco) => {
                    renderBlocos(false, { porBloco: porBloco });
                },
            });
        }

        if (DIM.slug === 'setor-nao-academico' && typeof window.CGT_ATUALIZAR_SETOR_NAO_ACADEMICO === 'function') {
            window.CGT_ATUALIZAR_SETOR_NAO_ACADEMICO({
                setor_nao_academico: estado.dados.setor_nao_academico || [],
                producoes_impacto_sociedade: estado.dados.producoes_impacto_sociedade || [],
                temas: estado.dados.temas || [],
                diagnostico: diagnosticoDaRede(),
            }, {
                atualizarBlocos: (porBloco) => {
                    renderBlocos(false, { porBloco: porBloco });
                },
            });
        }

        if (DIM.slug === 'governanca' && typeof window.CGT_ATUALIZAR_GOVERNANCA === 'function') {
            window.CGT_GOV_CADASTRAR = (colecao) => {
                const i = DIM.blocos.findIndex(b => b.colecao === colecao);
                if (i >= 0) abrirModalCadastroGovernanca(null, null, DIM.blocos[i], i);
            };
            window.CGT_ATUALIZAR_GOVERNANCA({
                governanca_ies: estado.dados.governanca_ies || [],
                governanca: estado.dados.governanca || [],
                plano_acao_pei: estado.dados.plano_acao_pei || [],
                compartilhamento_infraestrutura: estado.dados.compartilhamento_infraestrutura || [],
                riscos: estado.dados.riscos || [],
                comunicacao: estado.dados.comunicacao || [],
                marcos_governanca: estado.dados.marcos_governanca || [],
                membros: estado.dados.membros || [],
                diagnostico: diagnosticoDaRede(),
            }, {
                colecoesBlocos: DIM.blocos.map(b => b.colecao),
                atualizarBlocos: (porBloco) => {
                    renderBlocos(false, { porBloco: porBloco });
                },
            });
        }

        if (DIM.slug === 'producao' && typeof window.CGT_ATUALIZAR_PRODUCAO === 'function') {
            window.CGT_ATUALIZAR_PRODUCAO({
                rede: (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || (window.CGT && window.CGT.REDE) || '',
                producao_cientifica: estado.dados.producao_cientifica || [],
                temas: estado.dados.temas || [],
            });
        }
    }

    if (window.CGT_FILTROS_GLOBAIS && typeof window.CGT_FILTROS_GLOBAIS.aoMudar === 'function') {
        window.CGT_FILTROS_GLOBAIS.aoMudar(function () { iniciar(); });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
