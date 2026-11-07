/* ============================================================
 * dimensao.js — Uma das 7 dimensões do Anexo III (CAPES Global · teste)
 *
 * Uma tela, sete endereços. Qual dimensão renderizar vem do último segmento
 * da URL (/{rede}/dimensao/{slug}); a taxonomia está em
 * assets/dimensoes-taxonomia.js.
 *
 * Por que uma só: as sete têm a mesma anatomia — indicadores medidos contra
 * meta, a fatia do diagnóstico daquela dimensão, e as coleções de domínio.
 * Sete arquivos seriam sete cópias do mesmo bug.
 *
 * O diagnóstico entra aqui, e não em tela própria, porque `diagnostico.base`
 * e `diagnostico.atual` já são `number[7]` — um valor por dimensão. Fatiar
 * por `diagIdx` é ler o campo como ele foi desenhado.
 * ============================================================ */
(() => {
    'use strict';

    const { carregar, esc, carregando } = window.CGT;

    /* ---------- Qual dimensão ---------- */

    function slugDaUrl() {
        if (window.CGT_DIM_SLUG) return window.CGT_DIM_SLUG;
        const m = window.location.pathname.match(/\/(?:dimensao|dimensoes)\/([a-z0-9-]+)/);
        if (m) return m[1];
        const q = new URLSearchParams(window.location.search).get('d');
        return q && /^[a-z0-9-]+$/.test(q) ? q : null;
    }

    const DIM = window.CGT_DIMENSAO_POR_SLUG(slugDaUrl() || '');

    const base = (window.CGT_ROTAS && window.CGT_ROTAS.base) ? window.CGT_ROTAS.base() : '/';
    const LINK_DIAGNOSTICO =
      '<a class="tb-btn tb-btn-link" href="' + base + 'diagnostico/">Abrir Diagnóstico</a>';

    /* ---------- Estado ---------- */
    const estado = { dados: {}, carregado: false, sessao: null };

    /* ---------- Cabeçalho ---------- */

    // O numero e o nome saiam num cartao no topo do conteudo, repetindo o que a
    // topbar ja' diz. Ficou so' a topbar: o `nav.js` escreve o nome em
    // `dm-titulo`, e aqui garantimos o mesmo para a aba do navegador.
    function renderCabecalho() {
        if (!DIM) return;
        const titulo = document.getElementById('dm-titulo');
        if (titulo) titulo.textContent = DIM.nome;
        document.title = DIM.nome + ' · CAPES Global · teste';
    }

    /**
     * Seção vazia: o cabeçalho, e abaixo dele o que `CGT.vazio()` decidir.
     *
     * Estas duas seções — Indicadores e Diagnóstico — eram as últimas da tela
     * fora da disciplina do vazio, e o preço vinha em duas contas.
     *
     * A PRIMEIRA já estava paga: quem lê por escopo. Um Coord. de Tema faz
     * `carregar('diagnostico')` com `where('tema','==',…)` injetado; a coleção
     * não tem campo `tema`, a consulta é válida, volta com zero linhas e grava
     * motivo NULO. Ele lia "Sem diagnóstico das IES" numa rede com quinze IES
     * cadastradas — e é dessa leitura que sai uma ausência declarada à CAPES
     * que não existe. Delegar ao motivo resolveu isso.
     *
     * A SEGUNDA sobrou, e é a que ficava à vista. Sem motivo — coleção vazia de
     * verdade — elas montavam à mão o CARTÃO TRACEJADO. Só que `db.js` reserva
     * esse cartão para os quatro motivos anormais, "desenhado para parar quem
     * lê"; coleção genuinamente vazia é o curso normal de uma rede em
     * implantação, e ganha uma linha discreta. As duas seções levantavam alarme
     * pelo estado esperado, ao lado de blocos que, no mesmo estado, sussurram.
     *
     * E o texto do cartão apontava para lugar nenhum: "É lá que o indicador e a
     * linha de base são cadastrados" — com o "lá" sem antecedente, porque o
     * único link da seção dizia "Ver completo" e não nomeava destino. Duas
     * frases soltas no meio da tela, uma delas um pronome órfão.
     *
     * Agora quem responde é `CGT.vazio()`, sempre — cartão quando houve motivo,
     * linha quando não houve —, e quem nomeia o caminho é o link do cabeçalho,
     * que passou a dizer para onde vai.
     */
    function secaoVazia(host, cabecalho, colecao, oQue) {
        host.innerHTML = cabecalho + '<div class="dm-vazio"></div>';
        window.CGT.vazio(host.querySelector('.dm-vazio'), colecao, oQue);
    }

    /* ---------- Indicadores ----------
     * Os cartões de KPI (resumo "X% da meta da dimensão" e um cartão por
     * indicador) saíram das páginas das dimensões. A seção `dm-indicadores`
     * continua existindo porque é nela que moram o aviso de dimensão ainda não
     * medida e o de dimensão não encontrada; no caminho normal ela é escondida.
     */
    function ocultarIndicadores() {
        const host = document.getElementById('dm-indicadores');
        if (!host) return;
        host.innerHTML = '';
        host.style.display = 'none';
    }

    /* ---------- A nota desta dimensão ---------- */

    /**
     * Quem preenche o diagnóstico. Mesma regra do servidor
     * (`PAPEIS_QUE_PREENCHEM`, em functions/src/diagnostico.ts): Comitê
     * Administrativo e Comitê Gestor. O CA de uma associada só edita a própria
     * IES, e disso quem cuida é a callable — a tela mostra o campo e o servidor
     * recusa com mensagem, que é melhor do que a tela adivinhar o vínculo.
     */
    function podeDarNota() {
        const s = estado.sessao;
        return !!s && (s.plataforma === true
            || s.papel === 'comite_administrativo'
            || s.papel === 'comite_gestor');
    }

    /**
     * Grava a nota de UMA dimensão sem perder as outras seis.
     *
     * `base` e `atual` são `number[7]` — um valor por dimensão —, e a callable
     * recebe o vetor inteiro. Então o caminho é ler o que está lá, trocar a
     * posição desta dimensão e devolver o vetor completo.
     *
     * RISCO CONHECIDO: duas pessoas editando dimensões diferentes da MESMA IES
     * ao mesmo tempo se sobrescrevem — a última leva, e a nota da outra volta
     * ao que era. Resolver isso de verdade é a callable aceitar posição em vez
     * de vetor, e isso é mudança de servidor. Numa tela que uma ou duas pessoas
     * por IES usam, o risco é pequeno; fica escrito para quando não for.
     */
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

    /* ---------- Diagnóstico, fatiado por dimensão ---------- */

    /** Campo preenchido — vale para texto, lista e objeto declaratório. */
    function temValor(v) {
        return v !== null && v !== undefined && v !== ''
            && !(Array.isArray(v) && !v.length)
            && !(typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
    }

    /**
     * Esta dimensão foi medida por alguém?
     *
     * Duas formas de medir, e as duas contam: a NOTA (`base`/`atual` no índice
     * desta dimensão) e a DECLARAÇÃO (os campos que a taxonomia lista em
     * `diagCampos` — "Integração com a sociedade civil", na 7). Uma IES que
     * escreveu a declaração registrou algo aqui, ainda que sem número, e
     * chamar isso de dimensão vazia seria apagar o trabalho dela da tela.
     *
     * Mora fora do `render` porque duas perguntas dependem dela: se a tabela
     * de notas vale a pena, e se a tela inteira deve falar uma vez só.
     */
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

    /** A célula da nota: campo para quem preenche, número para quem só lê. */
    function celulaNota(d, campo, valor, tem) {
        const sigla = esc(String(d.sigla || d.id));
        if (!podeDarNota()) return tem ? String(valor) : '—';
        return '<input type="number" class="dm-nota" min="0" max="100"'
            + ' data-sigla="' + sigla + '" data-campo="' + campo + '"'
            + ' value="' + (tem ? String(valor) : '') + '"'
            + ' aria-label="' + (campo === 'base' ? 'Linha de base' : 'Valor atual')
            + ' de ' + sigla + ' nesta dimensão">';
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
                + 'Nenhuma instituição cadastrada no diagnóstico da Rede.</div>';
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
                   + (d.papel ? '<span class="dm-papel">' + esc(d.papel) + '</span>' : '') + '</td>'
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
            + '<td>Média da Rede (' + ies.length + ' IES)</td>'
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
            return '<li>' + esc(c.label || c.campo) + ' — '
                 + (comValor.length
                    ? comValor.length + ' de ' + ies.length + ' IES preencheram'
                    : '<span class="dm-falta">nenhuma IES preencheu</span>') + '</li>';
        }).join('') : '';

        return (semMedicao && !podeDarNota()
            ? '<p class="cgt-sem-registro">'
              + '<i class="fi fi-rr-file" aria-hidden="true"></i><span>'
              + 'As ' + ies.length + ' instituições da Rede estão cadastradas, '
              + 'e nenhuma tem medição nesta dimensão ainda.</span></p>'
            : '<div class="tb-wrap"><table class="tb-tabela">'
              + '<thead><tr><th>IES</th><th class="tb-num">Base</th><th class="tb-num">Atual</th>'
              + '<th class="tb-num">Δ</th><th>Situação</th></tr></thead>'
              + '<tbody>' + linhas + '</tbody>'
              + '<tfoot>' + linhaMedia + '</tfoot>'
              + '</table></div>')
            + (detalhes
                ? '<div class="dm-diag-campos"><h4>Declarações desta dimensão</h4>'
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
                + '<h3 style="margin:0; font-size:17px; font-weight:700; color:var(--color-text,#0f172a); display:flex; align-items:center; gap:8px;">'
                  + '<i class="fi fi-rr-chart-histogram" style="color:var(--uc-primary,#2E7D32);" aria-hidden="true"></i>'
                  + 'Diagnóstico — Dimensão ' + DIM.num + ' · ' + esc(DIM.nome)
                + '</h3>'
                + '<p style="margin:4px 0 0; font-size:12.5px; color:var(--color-text-mid,#64748b);">'
                  + ies.length + ' IES da Rede'
                  + (podeDarNota() ? ' · Edite as notas (0 a 100) diretamente nos campos abaixo' : '')
                + '</p>'
              + '</div>'
              + '<button type="button" class="dm-diag-modal-fechar" style="background:transparent; border:none; font-size:18px; cursor:pointer; color:var(--color-text-mid,#64748b); padding:4px 8px; border-radius:6px;" aria-label="Fechar">'
                + '<i class="fi fi-rr-cross" aria-hidden="true"></i>'
              + '</button>'
            + '</div>'
            + '<div id="dm-diag-modal-corpo" style="padding:20px 24px; max-height:72vh; overflow-y:auto;">'
              + montarConteudoDiagnosticoModal()
            + '</div>'
            + '<div style="padding:14px 24px; border-top:1px solid var(--color-border,#e2e8f0); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; background:var(--color-bg-alt,#f8fafc); border-radius:0 0 12px 12px;">'
              + '<div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">'
                + (DIM.slug === 'producao'
                    ? '<button type="button" class="tb-btn tb-btn-sec" id="dm-modal-btn-explicacao"><i class="fi fi-rr-calculator" aria-hidden="true"></i> Como a nota é calculada?</button>'
                    : '')
                + LINK_DIAGNOSTICO
              + '</div>'
              + '<button type="button" class="tb-btn dm-diag-modal-fechar" style="padding:6px 18px;">Fechar</button>'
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

        wrap.innerHTML = ''
            + (DIM.slug === 'producao'
                ? '<button type="button" class="tb-btn tb-btn-sec" id="dm-btn-explicacao">'
                  + '<i class="fi fi-rr-calculator" aria-hidden="true"></i> Como a nota é calculada?'
                  + '</button>'
                : '')
            + '<button type="button" class="tb-btn dm-btn-abrir-diag" id="dm-btn-abrir-diag">'
              + '<i class="fi fi-rr-table-list" aria-hidden="true"></i> Ver diagnóstico desta dimensão'
            + '</button>'
            + '<span class="nav-sep" style="height:22px;margin:0 4px;"></span>';

        const btnAbrir = wrap.querySelector('#dm-btn-abrir-diag');
        if (btnAbrir) {
            btnAbrir.addEventListener('click', abrirModalDiagnosticoDim);
        }

        const btnExp = wrap.querySelector('#dm-btn-explicacao');
        if (btnExp) {
            btnExp.addEventListener('click', abrirModalCalculo);
        }
    }

    /**
     * Modal explicativo do cálculo da Nota D6 (Produção).
     */
    function abrirModalCalculo() {
        let modal = document.getElementById('modal-calculo-d6');
        if (!modal) {
            modal = document.createElement('dialog');
            modal.id = 'modal-calculo-d6';
            modal.className = 'cf-modal';
            modal.style.cssText = 'max-width:680px; width:92vw; border-radius:12px; padding:0; border:1px solid var(--color-border,#cbd5e1); box-shadow:0 20px 45px rgba(0,0,0,0.25); background:var(--color-surface,#fff);';
            document.body.appendChild(modal);
        }

        modal.innerHTML = ''
            + '<div style="padding:20px 24px; border-bottom:1px solid var(--color-border,#e2e8f0); display:flex; justify-content:space-between; align-items:flex-start;">'
              + '<div>'
                + '<h3 style="margin:0; font-size:18px; font-weight:700; color:var(--color-text,#0f172a); display:flex; align-items:center; gap:8px;">'
                  + '<i class="fi fi-rr-calculator" style="color:var(--color-primary,#16a34a);"></i> Metodologia de Cálculo da Dimensão 6'
                + '</h3>'
                + '<p style="margin:4px 0 0; font-size:12.5px; color:var(--color-text-muted,#64748b);">'
                  + 'Produção Intelectual e Tecnológica Internacionalizada · Edital CAPES 13/2025 (Anexo III)'
                + '</p>'
              + '</div>'
              + '<button type="button" class="dm-modal-fechar" style="background:transparent; border:none; font-size:18px; cursor:pointer; color:var(--color-text-muted,#64748b); padding:4px 8px; border-radius:6px;" aria-label="Fechar">'
                + '<i class="fi fi-rr-cross"></i>'
              + '</button>'
            + '</div>'
            + '<div style="padding:24px; max-height:75vh; overflow-y:auto; font-size:13.5px; line-height:1.6; color:var(--color-text,#334155);">'
              + '<div style="background:var(--color-bg-alt,#f8fafc); border:1px solid var(--color-border,#e2e8f0); border-radius:8px; padding:16px; margin-bottom:18px; text-align:center;">'
                + '<div style="font-size:11.5px; font-weight:700; text-transform:uppercase; color:var(--color-text-muted,#64748b); margin-bottom:6px;">Fórmula Matemática</div>'
                + '<div style="font-size:16px; font-weight:700; color:var(--color-primary,#16a34a); font-family:monospace;">'
                  + 'Nota D6 = min(100, round((Taxa Veículo Int × 40) + ((Taxa Coautoria Int / 0.50) × 60)))'
                + '</div>'
              + '</div>'

              + '<h4 style="font-size:14px; font-weight:700; color:var(--color-text,#0f172a); margin:16px 0 8px;">1. Os Dois Componentes da Nota</h4>'
              + '<ul style="margin:0 0 16px; padding-left:20px;">'
                + '<li style="margin-bottom:8px;">'
                  + '<strong>Veículo Internacional (Peso 40%):</strong> Proporção de artigos publicados em periódicos indexados na Scopus em veículos internacionais (ISSN estrangeiro). '
                  + 'Calculado como: <code>(Artigos em Veículo Internacional / Total de Artigos) × 40</code>.'
                + '</li>'
                + '<li style="margin-bottom:8px;">'
                  + '<strong>Coautoria Internacional (Peso 60%):</strong> Proporção de artigos realizados em colaboração com pesquisadores com afiliação no exterior. '
                  + 'Normalizado pela meta de excelência de <strong>50%</strong> de coautoria internacional (padrão de referência das universidades de ponta da OCDE): '
                  + '<code>((Artigos c/ Coautoria Internacional / Total de Artigos) / 0.50) × 60</code>.'
                + '</li>'
              + '</ul>'

              + '<h4 style="font-size:14px; font-weight:700; color:var(--color-text,#0f172a); margin:16px 0 8px;">2. Períodos de Avaliação</h4>'
              + '<div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:16px;">'
                + '<div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:8px; padding:12px;">'
                  + '<strong style="color:#166534; font-size:13px;">Coluna BASE (2017 a 2024)</strong>'
                  + '<p style="margin:4px 0 0; font-size:12px; color:#14532d;">Linha de base histórica comprovada através do extrato de 38.522 publicações Scopus aprovadas na proposta da Rede GAIA.</p>'
                + '</div>'
                + '<div style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:8px; padding:12px;">'
                  + '<strong style="color:#1e40af; font-size:13px;">Coluna ATUAL (2026 em diante)</strong>'
                  + '<p style="margin:4px 0 0; font-size:12px; color:#1e3a8a;">Acompanhamento da execução e impacto durante a vigência do edital. Inicia no patamar da base (Δ = 0) e evolui com os novos artigos.</p>'
                + '</div>'
              + '</div>'

              + '<h4 style="font-size:14px; font-weight:700; color:var(--color-text,#0f172a); margin:16px 0 8px;">3. Exemplos Práticos da Rede</h4>'
              + '<div style="border-left:3px solid var(--color-primary,#16a34a); padding-left:12px; margin-bottom:12px;">'
                + '<strong>URCA (Nota 100):</strong><br>'
                + '<span style="font-size:12.5px; color:var(--color-text-muted);">'
                  + '98,9% Veículo Int (39,6 pts) + (53,3% / 50% × 60 = 63,9 pts) = 103,5 pts → <em>Limitado ao teto de 100 pontos</em>.'
                + '</span>'
              + '</div>'
              + '<div style="border-left:3px solid #f59e0b; padding-left:12px; margin-bottom:12px;">'
                + '<strong>UNIFESP (Nota 95):</strong><br>'
                + '<span style="font-size:12.5px; color:var(--color-text-muted);">'
                  + '95,6% Veículo Int (38,2 pts) + (47,2% / 50% × 60 = 56,6 pts) = 94,9 pts → <em>Arredondado para 95 pontos</em>.'
                + '</span>'
              + '</div>'
              + '<div style="border-left:3px solid #f59e0b; padding-left:12px;">'
                + '<strong>IF Goiano (Nota 80):</strong><br>'
                + '<span style="font-size:12.5px; color:var(--color-text-muted);">'
                  + '96,3% Veículo Int (38,5 pts) + (34,3% / 50% × 60 = 41,2 pts) = 79,7 pts → <em>Arredondado para 80 pontos</em>.'
                + '</span>'
              + '</div>'
            + '</div>'
            + '<div style="padding:14px 24px; border-top:1px solid var(--color-border,#e2e8f0); text-align:right; background:var(--color-bg-alt,#f8fafc); border-radius:0 0 12px 12px;">'
              + '<button type="button" class="tb-btn dm-modal-fechar" style="padding:7px 20px; font-size:13px;">Entendido</button>'
            + '</div>';

        modal.querySelectorAll('.dm-modal-fechar').forEach(btn => {
            btn.addEventListener('click', () => modal.close());
        });

        modal.showModal();
    }

    /**
     * Salva a nota ao sair do campo, e diz o que aconteceu na própria célula.
     *
     * Sem retorno visual, gravar um número num campo solto é indistinguível de
     * não gravar — e quem digita sete notas não vai recarregar a página para
     * conferir cada uma.
     */
    function ligarNotas(host) {
        if (!podeDarNota()) return;
        host.addEventListener('change', async (ev) => {
            const campo = ev.target.closest('.dm-nota');
            if (!campo) return;

            const bruto = String(campo.value || '').trim();
            const n = bruto === '' ? null : Number(bruto);
            if (n !== null && (!isFinite(n) || n < 0 || n > 100)) {
                campo.classList.add('dm-nota-erro');
                campo.title = 'A nota vai de 0 a 100.';
                return;
            }

            campo.classList.remove('dm-nota-erro');
            campo.disabled = true;
            const r = await salvarNota(campo.dataset.sigla, campo.dataset.campo, n);
            campo.disabled = false;

            if (!r || !r.ok) {
                campo.classList.add('dm-nota-erro');
                campo.title = (r && r.erro) || 'Não foi possível salvar.';
                return;
            }
            campo.title = '';
            // Atualiza o que está em memória para o próximo desenho não
            // ressuscitar o valor antigo — e o radar do painel, que lê a mesma
            // coleção, passa a bater na próxima visita.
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

    /* ---------- A dimensão inteira por preencher ---------- */

    /**
     * Nada cadastrado nesta dimensão — e isso é o começo, não um defeito.
     *
     * A tela tem até cinco lugares que podem estar vazios ao mesmo tempo:
     * indicadores, diagnóstico e um a três blocos de domínio. No primeiro dia
     * de uma rede os cinco estão, e cada um dizia isso por conta própria. Cinco
     * avisos empilhados não informam cinco vezes mais — informam uma vez e
     * atrapalham quatro.
     *
     * Só quando o vazio é vazio mesmo. Coleção fora do papel de quem entrou,
     * negada pela regra ou que falhou ao ler também chega aqui como lista de
     * zero itens, e essas a tela tem de dizer uma a uma: resumi-las em "ainda
     * não tem nada cadastrado" é exatamente a declaração de ausência falsa que
     * `CGT.motivoDe()` existe para impedir.
     *
     * E `motivoDe()` não basta. Ele só acusa a coleção que a leitura recusou;
     * a leitura APARADA por escopo é aceita, volta com zero linhas e registra
     * motivo nulo. Para um Coord. de Tema, `carregar()` injeta
     * `where('tema','==',…)`, e `dimensoes`, `diagnostico` e
     * `curriculo_internacional` não têm campo `tema` — a consulta é válida e
     * nunca casa. Sem a trava abaixo, ele abriria uma dimensão de uma rede com
     * quinze IES e todos os indicadores medidos e leria "esta dimensão ainda
     * não tem nada cadastrado".
     *
     * Por isso o aviso único é de quem enxerga a rede inteira. Para os demais
     * a tela continua dizendo bloco a bloco, que é uma afirmação menor e do
     * tamanho do que aquela pessoa realmente vê.
     */
    function tudoPorPreencher() {
        if (!window.CGT.veTudo(estado.sessao)) return false;
        const semIndicador = !(estado.dados.dimensoes || [])
            .some(d => Number(d.dim) === DIM.num);
        // Era `!(estado.dados.diagnostico || []).length` — "a REDE nao tem IES".
        // Numa rede com as seis IES cadastradas e nada medido, a condicao dizia
        // que havia algo, e a tela devolvia quatro avisos separados a dizer que
        // nao havia: um por indicador, um por nota, um por declaracao e um por
        // parceria. A pergunta certa nunca foi sobre a rede, e sim sobre ESTA
        // dimensao.
        if (!semIndicador || !semMedicaoNaDimensao()) return false;
        // `semBloco` saiu da conta. Ele fazia o aviso unico depender das
        // colecoes de dominio: bastava UMA parceria cadastrada para os tres
        // vazios da avaliacao voltarem a falar cada um por si. O aviso cobre a
        // metade que ele de fato substitui — indicador e diagnostico —, e os
        // blocos continuam falando por si quando tem conteudo.
        return colecoes().every(n => !window.CGT.motivoDe(n));
    }

    // `docsDoBloco()` saiu daqui com o `semBloco`, que era seu unico chamador.
    // O recorte polimorfico de `curriculo_internacional` que ela fazia continua
    // vivo nos tres lugares que de fato contam: `aplicarFiltro()` em
    // `tabela.js`, o homonimo no painel, e o `where()` do aviso semanal.

    /**
     * O aviso único, e por onde se começa.
     *
     * Ele carrega os dois links que os blocos vazios levavam cada um por si —
     * e isso não é enfeite: Diagnóstico e Dimensões não estão na barra lateral,
     * e sem porta aqui o primeiro passo da implantação (cadastrar as IES) só
     * seria alcançável digitando a URL no navegador.
     */
    function renderTudoPorPreencher() {
        const host = document.getElementById('dm-indicadores');
        if (!host) return;
        // Quem lê esta tela é mestre ou doutor administrando uma rede. Não
        // precisa que se explique o que é um indicador, nem ouvir quatro vezes
        // que não há nada: precisa saber que esta dimensão está no dia zero e
        // por onde se entra. Duas linhas, e os dois caminhos.
        //
        // A frase muda com o que existe: dizer "começa pelo diagnóstico, onde
        // cada IES entra" para quem já cadastrou as seis é mandar fazer o que
        // já está feito.
        const n = (estado.dados.diagnostico || []).length;
        const contexto = n
            ? (n === 1 ? 'A IES da Rede está cadastrada' : 'As ' + n + ' IES da Rede estão cadastradas')
              + '; falta a nota desta dimensão.'
            : 'Começa no Diagnóstico, onde cada IES da Rede entra.';

        host.innerHTML = ''
            + '<div class="cgt-vazio dm-comeco">'
              + '<i class="fi fi-rr-flag" aria-hidden="true"></i>'
              + '<strong>Esta dimensão ainda não foi medida.</strong>'
              + '<span>' + contexto + '</span>'
              + '<div class="dm-comeco-acoes">'
                // O mesmo rótulo dos cabeçalhos das seções que este aviso
                // substitui: a ação não muda de nome no meio do caminho.
                + '<a class="tb-btn" href="../../diagnostico/">Abrir Diagnóstico</a>'
                + '<a class="tb-btn" href="../../dimensoes/">Abrir Dimensões</a>'
              + '</div>'
            + '</div>';
    }

    /* ---------- Blocos de domínio ---------- */

    /**
     * Renderização especializada da Dimensão 6 (Produção):
     * 1. Série temporal de evolução anual (2017 a 2024) com gráfico e tabela de progressão por IES e geral da Rede.
     * 2. Tabela consolidada de evidências da linha de base (2017 a 2024) por IES com cálculo D6.
     * 3. Explorador sob demanda de artigos Scopus (paginação de 15 por página e filtros de IES e Ano).
     */
    async function renderBlocoProducaoCientifica(host) {
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE || 'gaia';

        const secaoEvolucao = document.createElement('section');
        secaoEvolucao.className = 'tl-secao tl-card dm-bloco';
        secaoEvolucao.id = 'dm-producao-evolucao';
        secaoEvolucao.innerHTML = '<div class="tb-cab"><div class="tb-cab-tit">'
            + '<h3>Evolução Temporal do Indicador de Produção Científica (2017–2024)</h3>'
            + '<span class="tb-contagem">Série Anual</span></div></div>'
            + '<div class="tb-carregando" style="padding:24px;text-align:center;color:var(--color-text-muted);">'
            + '<i class="fi fi-rr-spinner fi-spin" style="margin-right:8px;"></i>Carregando evolução anual...</div>';
        host.appendChild(secaoEvolucao);

        const secaoConsolidada = document.createElement('section');
        secaoConsolidada.className = 'tl-secao tl-card dm-bloco';
        secaoConsolidada.id = 'dm-producao-consolidada';
        secaoConsolidada.innerHTML = '<div class="tb-cab"><div class="tb-cab-tit">'
            + '<h3>Evidências da Linha de Base — Produção Scopus (2017–2024)</h3>'
            + '<span class="tb-contagem">6 IES da Rede</span></div></div>'
            + '<div class="tb-carregando" style="padding:24px;text-align:center;color:var(--color-text-muted);">'
            + '<i class="fi fi-rr-spinner fi-spin" style="margin-right:8px;"></i>Carregando consolidação da base...</div>';
        host.appendChild(secaoConsolidada);

        const secaoArtigos = document.createElement('section');
        secaoArtigos.className = 'tl-secao tl-card dm-bloco';
        secaoArtigos.id = 'dm-producao-artigos';
        host.appendChild(secaoArtigos);

        try {
            const token = localStorage.getItem('cgt_token');
            const cabecalhos = token ? { 'Authorization': 'Bearer ' + token } : {};

            const [respEvolucao, respConsolidado] = await Promise.all([
                fetch('/api/producoes/' + encodeURIComponent(rede) + '/evolucao-anual', { headers: cabecalhos }),
                fetch('/api/producoes/' + encodeURIComponent(rede) + '/consolidado-diagnostico', { headers: cabecalhos }),
            ]);

            if (respEvolucao.ok) {
                const dadosEvolucao = await respEvolucao.json();
                renderSecaoEvolucaoAnual(secaoEvolucao, dadosEvolucao);
            } else {
                secaoEvolucao.innerHTML = '<p class="cgt-sem-registro">Não foi possível carregar a evolução anual.</p>';
            }

            if (respConsolidado.ok) {
                const dadosConsolidado = await respConsolidado.json();
                renderTabelaConsolidada(secaoConsolidada, dadosConsolidado);
            } else {
                secaoConsolidada.innerHTML = '<p class="cgt-sem-registro">Não foi possível carregar o consolidado da base.</p>';
            }
        } catch (e) {
            console.error('[CGT] Erro ao carregar dados de produção:', e);
            secaoEvolucao.innerHTML = '<p class="cgt-sem-registro">Erro ao carregar evolução temporal.</p>';
            secaoConsolidada.innerHTML = '<p class="cgt-sem-registro">Erro ao carregar dados consolidados.</p>';
        }

        renderInterfaceArtigos(secaoArtigos, rede);
    }

    function renderSecaoEvolucaoAnual(container, dados) {
        if (!dados || !dados.anos || !dados.anos.length) {
            container.innerHTML = '<p class="cgt-sem-registro">Sem dados de evolução anual disponíveis.</p>';
            return;
        }

        const iesList = Object.keys(dados.por_ies || {}).sort();
        let iesSelecionada = 'REDE';

        function obterSerie(ies) {
            if (ies === 'REDE') return dados.rede_geral || [];
            return (dados.por_ies && dados.por_ies[ies]) || [];
        }

        // Renderiza estrutura externa com as abas/filtros
        container.innerHTML = ''
            + '<div class="tb-cab">'
              + '<div class="tb-cab-tit">'
                + '<h3>Evolução Temporal do Indicador de Produção Científica (2017–2024)</h3>'
                + '<span class="tb-contagem">Série Anual Scopus</span>'
              + '</div>'
              + '<div class="tb-cab-acoes">'
                + '<span style="font-size:12px;color:var(--color-text-muted);font-weight:500;">8 anos mapeados</span>'
              + '</div>'
            + '</div>'
            + '<div class="dm-evolucao-tabs" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid var(--color-border,#e2e8f0);">'
              + '<span style="font-size:12px;font-weight:600;color:var(--color-text-muted);margin-right:4px;">Visualizar por:</span>'
              + '<button type="button" class="tb-btn btn-ies-tab tb-btn-ativo" data-ies="REDE" style="padding:4px 12px;border-radius:20px;font-size:12px;font-weight:600;">Toda a Rede GAIA</button>'
              + iesList.map(sigla => '<button type="button" class="tb-btn btn-ies-tab" data-ies="' + esc(sigla) + '" style="padding:4px 12px;border-radius:20px;font-size:12px;font-weight:500;">' + esc(sigla) + '</button>').join('')
            + '</div>'
            + '<div id="dm-evolucao-conteudo"></div>';

        const painelConteudo = container.querySelector('#dm-evolucao-conteudo');
        const botoes = container.querySelectorAll('.btn-ies-tab');

        function renderConteudo() {
            const serie = obterSerie(iesSelecionada);
            if (!serie.length) {
                painelConteudo.innerHTML = '<p class="cgt-sem-registro">Sem dados para a seleção.</p>';
                return;
            }

            const p0 = serie[0];
            const pF = serie[serie.length - 1];
            const deltaTotal = pF.total - p0.total;
            const pctCrescimentoTotal = p0.total > 0 ? ((deltaTotal / p0.total) * 100) : 0;
            const deltaCoaut = pF.pct_coautoria - p0.pct_coautoria;
            const deltaNota = pF.nota_d6 - p0.nota_d6;

            const sinalTotal = deltaTotal >= 0 ? '+' : '';
            const sinalCoaut = deltaCoaut >= 0 ? '+' : '';
            const sinalNota = deltaNota >= 0 ? '+' : '';

            // Banners de resumo
            const kpisHtml = ''
                + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:20px;">'
                  + '<div style="background:var(--color-bg-alt,#f8fafc);border:1px solid var(--color-border,#e2e8f0);border-radius:8px;padding:12px 16px;">'
                    + '<div style="font-size:11.5px;color:var(--color-text-muted,#64748b);font-weight:600;text-transform:uppercase;">Volume em ' + pF.ano + '</div>'
                    + '<div style="font-size:22px;font-weight:700;color:var(--color-text,#0f172a);margin-top:2px;">' + pF.total.toLocaleString('pt-BR') + ' arts</div>'
                    + '<div style="font-size:11.5px;color:' + (deltaTotal >= 0 ? 'var(--color-primary,#16a34a)' : '#dc2626') + ';margin-top:2px;font-weight:500;">'
                      + sinalTotal + deltaTotal.toLocaleString('pt-BR') + ' (' + sinalTotal + pctCrescimentoTotal.toFixed(1).replace('.', ',') + '% vs ' + p0.ano + ')'
                    + '</div>'
                  + '</div>'
                  + '<div style="background:var(--color-bg-alt,#f8fafc);border:1px solid var(--color-border,#e2e8f0);border-radius:8px;padding:12px 16px;">'
                    + '<div style="font-size:11.5px;color:var(--color-text-muted,#64748b);font-weight:600;text-transform:uppercase;">% Coautoria Int. (' + pF.ano + ')</div>'
                    + '<div style="font-size:22px;font-weight:700;color:var(--color-text,#0f172a);margin-top:2px;">' + pF.pct_coautoria.toFixed(1).replace('.', ',') + '%</div>'
                    + '<div style="font-size:11.5px;color:' + (deltaCoaut >= 0 ? 'var(--color-primary,#16a34a)' : '#dc2626') + ';margin-top:2px;font-weight:500;">'
                      + sinalCoaut + deltaCoaut.toFixed(1).replace('.', ',') + ' p.p. vs ' + p0.ano
                    + '</div>'
                  + '</div>'
                  + '<div style="background:var(--color-bg-alt,#f8fafc);border:1px solid var(--color-border,#e2e8f0);border-radius:8px;padding:12px 16px;">'
                    + '<div style="font-size:11.5px;color:var(--color-text-muted,#64748b);font-weight:600;text-transform:uppercase;">Nota D6 (' + pF.ano + ')</div>'
                    + '<div style="font-size:22px;font-weight:700;color:var(--color-text,#0f172a);margin-top:2px;">' + pF.nota_d6 + ' <span style="font-size:13px;font-weight:500;color:var(--color-text-muted);">/ 100</span></div>'
                    + '<div style="font-size:11.5px;color:' + (deltaNota >= 0 ? 'var(--color-primary,#16a34a)' : '#dc2626') + ';margin-top:2px;font-weight:500;">'
                      + sinalNota + deltaNota + ' pontos vs ' + p0.ano + ' (era ' + p0.nota_d6 + ')'
                    + '</div>'
                  + '</div>'
                  + '<div style="background:var(--color-bg-alt,#f8fafc);border:1px solid var(--color-border,#e2e8f0);border-radius:8px;padding:12px 16px;">'
                    + '<div style="font-size:11.5px;color:var(--color-text-muted,#64748b);font-weight:600;text-transform:uppercase;">Meta de Excelência (OCDE)</div>'
                    + '<div style="font-size:22px;font-weight:700;color:var(--color-text,#0f172a);margin-top:2px;">50,0%</div>'
                    + '<div style="font-size:11.5px;color:var(--color-text-muted,#64748b);margin-top:2px;">Coautoria c/ parceiro internacional</div>'
                  + '</div>'
                + '</div>';

            // Gráfico de Barras Anual
            const colunasGrafico = serie.map(item => {
                const pctCoaut = item.pct_coautoria;
                // Escala de altura: proporcional a 65% max para que linha de 50% fique bem posicionada
                const alturaPct = Math.min(100, Math.max(12, Math.round((pctCoaut / 65) * 100)));
                const corBarra = pctCoaut >= 50 ? '#16a34a' : pctCoaut >= 40 ? '#2563eb' : '#d97706';
                const badgeNota = item.nota_d6 >= 90 ? 'tb-ok' : item.nota_d6 >= 75 ? 'tb-alerta' : 'tb-danger';

                return '<div style="display:flex;flex-direction:column;align-items:center;flex:1;min-width:0;">'
                    + '<div style="font-size:11.5px;font-weight:700;color:var(--color-text,#1e293b);margin-bottom:2px;">' + item.ano + '</div>'
                    + '<div style="font-size:10.5px;color:var(--color-text-muted,#64748b);margin-bottom:6px;white-space:nowrap;">' + item.total.toLocaleString('pt-BR') + ' arts</div>'
                    + '<div style="position:relative;width:100%;height:140px;background:var(--color-bg-alt,#f1f5f9);border-radius:6px;display:flex;align-items:flex-end;justify-content:center;padding:0 4px;overflow:hidden;border:1px solid var(--color-border,#e2e8f0);">'
                      // Linha de benchmark 50% OCDE
                      + '<div style="position:absolute;bottom:' + Math.round((50 / 65) * 100) + '%;left:0;right:0;border-top:1.5px dashed rgba(22,163,74,0.7);z-index:2;" title="Meta de Excelência 50% OCDE"></div>'
                      + '<div style="width:100%;height:' + alturaPct + '%;background:' + corBarra + ';border-radius:4px 4px 0 0;display:flex;align-items:flex-start;justify-content:center;padding-top:4px;transition:height 0.3s ease;z-index:1;">'
                        + '<span style="font-size:10px;font-weight:700;color:#ffffff;text-shadow:0 1px 2px rgba(0,0,0,0.4);">' + pctCoaut.toFixed(1).replace('.', ',') + '%</span>'
                      + '</div>'
                    + '</div>'
                    + '<div style="margin-top:8px;">'
                      + '<span class="tb-badge ' + badgeNota + '" style="font-size:11px;font-weight:700;padding:2px 8px;" title="Nota D6 calculada no ano">' + item.nota_d6 + ' pts</span>'
                    + '</div>'
                + '</div>';
            }).join('');

            const graficoHtml = ''
                + '<div style="margin-bottom:20px;background:var(--color-bg,#ffffff);border:1px solid var(--color-border,#e2e8f0);border-radius:8px;padding:16px;">'
                  + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:8px;">'
                    + '<span style="font-size:13px;font-weight:600;color:var(--color-text,#1e293b);"><i class="fi fi-rr-chart-histogram" style="margin-right:6px;"></i>Evolução de Coautoria Internacional (%) e Nota D6</span>'
                    + '<span style="font-size:11.5px;color:var(--color-text-muted,#64748b);display:flex;align-items:center;gap:6px;">'
                      + '<span style="display:inline-block;width:16px;border-top:1.5px dashed #16a34a;"></span> Linha verde tracejada: Meta OCDE (50%)'
                    + '</span>'
                  + '</div>'
                  + '<div style="display:flex;gap:8px;align-items:flex-end;width:100%;">'
                    + colunasGrafico
                  + '</div>'
                + '</div>';

            // Tabela Detalhada Ano a Ano
            let anteriorTotal = null;
            let anteriorCoaut = null;
            const linhasTabela = serie.map((item, idx) => {
                const pctCoaut = item.pct_coautoria;
                const pctVeic = item.pct_veiculo;
                const badgeCoaut = pctCoaut >= 50 ? 'tb-ok' : pctCoaut >= 35 ? 'tb-alerta' : 'tb-neutro';
                const badgeNota = item.nota_d6 >= 90 ? 'tb-ok' : item.nota_d6 >= 75 ? 'tb-alerta' : 'tb-danger';

                let deltaAnoTotal = '—';
                let deltaAnoCoaut = '—';
                if (idx > 0) {
                    const difT = item.total - anteriorTotal;
                    deltaAnoTotal = (difT >= 0 ? '+' : '') + difT.toLocaleString('pt-BR');
                    const difC = pctCoaut - anteriorCoaut;
                    deltaAnoCoaut = (difC >= 0 ? '+' : '') + difC.toFixed(1).replace('.', ',') + ' p.p.';
                }
                anteriorTotal = item.total;
                anteriorCoaut = pctCoaut;

                const barraLargura = Math.min(100, Math.round((pctCoaut / 50) * 100));

                return '<tr>'
                    + '<td><strong>' + item.ano + '</strong></td>'
                    + '<td class="tb-num" style="font-weight:600;">' + item.total.toLocaleString('pt-BR') + '</td>'
                    + '<td class="tb-num" style="color:var(--color-text-muted);font-size:11.5px;">' + deltaAnoTotal + '</td>'
                    + '<td class="tb-num">' + item.coautoria_int.toLocaleString('pt-BR') + '</td>'
                    + '<td>'
                      + '<div style="display:flex;align-items:center;gap:8px;justify-content:flex-end;">'
                        + '<div style="flex:1;max-width:80px;height:6px;background:var(--color-border-light,#e2e8f0);border-radius:3px;overflow:hidden;">'
                          + '<div style="width:' + barraLargura + '%;height:100%;background:' + (pctCoaut >= 50 ? '#16a34a' : '#2563eb') + ';border-radius:3px;"></div>'
                        + '</div>'
                        + '<span class="tb-badge ' + badgeCoaut + '" style="font-weight:600;min-width:54px;text-align:right;">' + pctCoaut.toFixed(1).replace('.', ',') + '%</span>'
                      + '</div>'
                    + '</td>'
                    + '<td class="tb-num" style="color:var(--color-text-muted);font-size:11.5px;">' + deltaAnoCoaut + '</td>'
                    + '<td class="tb-num">' + item.veiculo_int.toLocaleString('pt-BR') + ' <span style="font-size:11.5px;color:var(--color-text-muted);">(' + pctVeic.toFixed(1).replace('.', ',') + '%)</span></td>'
                    + '<td class="tb-num"><span class="tb-badge ' + badgeNota + '" style="font-size:12.5px;font-weight:700;padding:2px 10px;">' + item.nota_d6 + '</span></td>'
                    + '</tr>';
            }).join('');

            const tabelaHtml = ''
                + '<div class="tb-wrap"><table class="tb-tabela">'
                  + '<thead><tr>'
                    + '<th>Ano</th>'
                    + '<th class="tb-num">Total Artigos</th>'
                    + '<th class="tb-num" style="font-size:11px;">Var. Artigos</th>'
                    + '<th class="tb-num">Coautoria Int.</th>'
                    + '<th style="text-align:right;">% Coautoria Int.</th>'
                    + '<th class="tb-num" style="font-size:11px;">Var. Coautoria</th>'
                    + '<th class="tb-num">Revista Int. (Qtd e %)</th>'
                    + '<th class="tb-num">Nota D6</th>'
                  + '</tr></thead>'
                  + '<tbody>' + linhasTabela + '</tbody>'
                + '</table></div>';

            painelConteudo.innerHTML = kpisHtml + graficoHtml + tabelaHtml;
        }

        botoes.forEach(btn => {
            btn.addEventListener('click', () => {
                botoes.forEach(b => {
                    b.classList.remove('tb-btn-ativo');
                    b.style.fontWeight = '500';
                    b.style.background = '';
                    b.style.color = '';
                });
                btn.classList.add('tb-btn-ativo');
                btn.style.fontWeight = '600';
                iesSelecionada = btn.getAttribute('data-ies');
                renderConteudo();
            });
        });

        renderConteudo();
    }

    function renderTabelaConsolidada(container, dados) {
        const itens = dados.itens || [];
        const linhasHtml = itens.map(item => {
            const pctCoaut = item.pct_coautoria;
            const pctVeic = item.pct_veiculo;
            const badgeCoaut = pctCoaut >= 50 ? 'tb-ok' : pctCoaut >= 35 ? 'tb-alerta' : 'tb-neutro';
            const badgeNota = item.nota_base >= 90 ? 'tb-ok' : item.nota_base >= 75 ? 'tb-alerta' : 'tb-danger';

            return '<tr>'
                + '<td><strong>' + esc(item.ies) + '</strong>'
                  + (item.papel ? '<span class="dm-papel" style="margin-left:8px;font-size:11px;padding:2px 6px;border-radius:4px;background:var(--color-bg-alt,#f1f5f9);">' + esc(item.papel) + '</span>' : '')
                  + '<div style="font-size:11.5px;color:var(--color-text-muted,#64748b);margin-top:2px;">' + esc(item.nome) + '</div>'
                + '</td>'
                + '<td class="tb-num" style="font-weight:600;">' + item.total.toLocaleString('pt-BR') + '</td>'
                + '<td class="tb-num">' + item.coautoria_int.toLocaleString('pt-BR') + '</td>'
                + '<td class="tb-num"><span class="tb-badge ' + badgeCoaut + '" style="font-weight:600;">' + pctCoaut.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%</span></td>'
                + '<td class="tb-num">' + item.veiculo_int.toLocaleString('pt-BR') + ' <span style="font-size:11.5px;color:var(--color-text-muted,#64748b);">(' + pctVeic.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%)</span></td>'
                + '<td class="tb-num"><span class="tb-badge ' + badgeNota + '" style="font-size:13px;font-weight:700;padding:3px 12px;">' + item.nota_base + '</span></td>'
                + '</tr>';
        }).join('');

        const totalGeral = dados.total_geral || 0;
        const totalCoaut = dados.total_coautoria || 0;
        const pctCoautGeral = dados.pct_coautoria_geral || 0;
        const totalVeic = dados.total_veiculo || 0;
        const pctVeicGeral = dados.pct_veiculo_geral || 0;

        container.innerHTML = ''
            + '<div class="tb-cab">'
              + '<div class="tb-cab-tit">'
                + '<h3>Evidências da Linha de Base — Produção Scopus (2017–2024)</h3>'
                + '<span class="tb-contagem">' + itens.length + ' IES</span>'
              + '</div>'
              + '<div class="tb-cab-acoes">'
                + '<span style="font-size:12px;color:var(--color-text-muted);font-weight:500;">Fórmula: 40% Veículo Int + 60% Coautoria Int</span>'
              + '</div>'
            + '</div>'
            + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:16px;">'
              + '<div style="background:var(--color-bg-alt,#f8fafc);border:1px solid var(--color-border,#e2e8f0);border-radius:8px;padding:12px 16px;">'
                + '<div style="font-size:12px;color:var(--color-text-muted,#64748b);font-weight:600;text-transform:uppercase;">Total de Artigos (Scopus)</div>'
                + '<div style="font-size:22px;font-weight:700;color:var(--color-text,#0f172a);margin-top:4px;">' + totalGeral.toLocaleString('pt-BR') + '</div>'
              + '</div>'
              + '<div style="background:var(--color-bg-alt,#f8fafc);border:1px solid var(--color-border,#e2e8f0);border-radius:8px;padding:12px 16px;">'
                + '<div style="font-size:12px;color:var(--color-text-muted,#64748b);font-weight:600;text-transform:uppercase;">Coautoria Internacional</div>'
                + '<div style="font-size:22px;font-weight:700;color:var(--color-primary,#16a34a);margin-top:4px;">' + totalCoaut.toLocaleString('pt-BR') + ' <span style="font-size:13px;font-weight:500;color:var(--color-text-muted);">(' + pctCoautGeral.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%)</span></div>'
              + '</div>'
              + '<div style="background:var(--color-bg-alt,#f8fafc);border:1px solid var(--color-border,#e2e8f0);border-radius:8px;padding:12px 16px;">'
                + '<div style="font-size:12px;color:var(--color-text-muted,#64748b);font-weight:600;text-transform:uppercase;">Em Periódico Internacional</div>'
                + '<div style="font-size:22px;font-weight:700;color:var(--color-text,#0f172a);margin-top:4px;">' + totalVeic.toLocaleString('pt-BR') + ' <span style="font-size:13px;font-weight:500;color:var(--color-text-muted);">(' + pctVeicGeral.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%)</span></div>'
              + '</div>'
              + '<div style="background:var(--color-bg-alt,#f8fafc);border:1px solid var(--color-border,#e2e8f0);border-radius:8px;padding:12px 16px;">'
                + '<div style="font-size:12px;color:var(--color-text-muted,#64748b);font-weight:600;text-transform:uppercase;">Meta de Excelência (OCDE)</div>'
                + '<div style="font-size:22px;font-weight:700;color:var(--color-text,#0f172a);margin-top:4px;">50,0% <span style="font-size:12px;font-weight:400;color:var(--color-text-muted);">(benchmark)</span></div>'
              + '</div>'
            + '</div>'
            + '<div class="tb-wrap"><table class="tb-tabela">'
              + '<thead><tr>'
                + '<th>IES</th>'
                + '<th class="tb-num">Total Filtrado</th>'
                + '<th class="tb-num">Coautoria Int.</th>'
                + '<th class="tb-num">% Coautoria Int.</th>'
                + '<th class="tb-num">Revista Int. (Qtd e %)</th>'
                + '<th class="tb-num">Nota Base D6</th>'
              + '</tr></thead>'
              + '<tbody>' + linhasHtml + '</tbody>'
              + '<tfoot><tr style="font-weight:700;background:var(--color-bg-alt,#f8fafc);border-top:2px solid var(--color-border,#cbd5e1);">'
                + '<td>Total da Rede GAIA</td>'
                + '<td class="tb-num">' + totalGeral.toLocaleString('pt-BR') + '</td>'
                + '<td class="tb-num">' + totalCoaut.toLocaleString('pt-BR') + '</td>'
                + '<td class="tb-num"><span class="tb-badge tb-ok">' + pctCoautGeral.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%</span></td>'
                + '<td class="tb-num">' + totalVeic.toLocaleString('pt-BR') + ' (' + pctVeicGeral.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%)</td>'
                + '<td class="tb-num"><span class="tb-badge tb-ok" style="font-size:13px;padding:3px 12px;">88</span></td>'
              + '</tr></tfoot>'
            + '</table></div>';
    }

    function renderInterfaceArtigos(container, rede) {
        let paginaAtual = 1;
        const limite = 15;
        let carregandoArtigos = false;

        container.innerHTML = ''
            + '<div class="tb-cab">'
              + '<div class="tb-cab-tit">'
                + '<h3>Consulta Detalhada de Artigos da Linha de Base (Scopus)</h3>'
                + '<span class="tb-contagem" id="dm-artigos-contador">15 por página</span>'
              + '</div>'
              + '<div class="tb-cab-acoes">'
                + '<span style="font-size:12px;color:var(--color-text-muted);">Carregamento sob demanda</span>'
              + '</div>'
            + '</div>'
            + '<div class="dm-filtros-bar" style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;padding:16px;background:var(--color-bg-alt,#f8fafc);border-radius:8px;margin-bottom:16px;border:1px solid var(--color-border,#e2e8f0);">'
              + '<div style="display:flex;flex-direction:column;gap:4px;">'
                + '<label style="font-size:12px;font-weight:600;color:var(--color-text-muted,#475569);">Instituição (IES)</label>'
                + '<select id="dm-filtro-ies" class="tb-input" style="min-width:170px;padding:7px 10px;font-size:13px;border-radius:6px;border:1px solid var(--color-border,#cbd5e1);background:#fff;">'
                  + '<option value="">Todas as IES</option>'
                  + '<option value="UNIFESP">UNIFESP</option>'
                  + '<option value="UFG">UFG</option>'
                  + '<option value="UFRRJ">UFRRJ</option>'
                  + '<option value="URCA">URCA</option>'
                  + '<option value="IF Goiano">IF Goiano</option>'
                  + '<option value="UNISC">UNISC</option>'
                + '</select>'
              + '</div>'
              + '<div style="display:flex;flex-direction:column;gap:4px;">'
                + '<label style="font-size:12px;font-weight:600;color:var(--color-text-muted,#475569);">Ano</label>'
                + '<select id="dm-filtro-ano" class="tb-input" style="min-width:120px;padding:7px 10px;font-size:13px;border-radius:6px;border:1px solid var(--color-border,#cbd5e1);background:#fff;">'
                  + '<option value="">Todos os Anos</option>'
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
              + '<div style="display:flex;flex-direction:column;gap:4px;flex:1;min-width:200px;">'
                + '<label style="font-size:12px;font-weight:600;color:var(--color-text-muted,#475569);">Buscar no Título</label>'
                + '<input type="text" id="dm-filtro-busca" class="tb-input" placeholder="Digite palavras do título..." style="padding:7px 10px;font-size:13px;border-radius:6px;border:1px solid var(--color-border,#cbd5e1);background:#fff;">'
              + '</div>'
              + '<div style="display:flex;align-items:center;gap:8px;padding-bottom:8px;">'
                + '<label style="display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer;font-weight:500;">'
                  + '<input type="checkbox" id="dm-filtro-coautoria" value="1"> Apenas coautoria int.'
                + '</label>'
              + '</div>'
              + '<div>'
                + '<button type="button" class="tb-btn" id="dm-btn-filtrar" style="padding:7px 18px;font-size:13px;display:inline-flex;align-items:center;gap:6px;">'
                  + '<i class="fi fi-rr-search"></i> Filtrar'
                + '</button>'
              + '</div>'
            + '</div>'
            + '<div id="dm-artigos-resultado"></div>';

        const resultadoHost = container.querySelector('#dm-artigos-resultado');

        async function carregarPagina(pag) {
            if (carregandoArtigos) return;
            carregandoArtigos = true;
            paginaAtual = pag;

            resultadoHost.innerHTML = '<div style="padding:32px;text-align:center;color:var(--color-text-muted);">'
                + '<i class="fi fi-rr-spinner fi-spin" style="margin-right:8px;"></i>Carregando artigos...</div>';

            const ies = (container.querySelector('#dm-filtro-ies').value || '').trim();
            const ano = (container.querySelector('#dm-filtro-ano').value || '').trim();
            const busca = (container.querySelector('#dm-filtro-busca').value || '').trim();
            const coaut = container.querySelector('#dm-filtro-coautoria').checked;

            const params = new URLSearchParams();
            params.set('pagina', String(paginaAtual));
            params.set('limite', String(limite));
            if (ies) params.set('ies', ies);
            if (ano) params.set('ano', ano);
            if (busca) params.set('busca', busca);
            if (coaut) params.set('coautoria_int', 'true');

            try {
                const token = localStorage.getItem('cgt_token');
                const resp = await fetch('/api/producoes/' + encodeURIComponent(rede) + '/artigos?' + params.toString(), {
                    headers: token ? { 'Authorization': 'Bearer ' + token } : {},
                });
                if (!resp.ok) {
                    resultadoHost.innerHTML = '<p class="cgt-sem-registro">Erro ao buscar artigos.</p>';
                    carregandoArtigos = false;
                    return;
                }
                const dados = await resp.json();
                renderTabelaArtigos(resultadoHost, dados, carregarPagina);
                const contador = container.querySelector('#dm-artigos-contador');
                if (contador) contador.textContent = (dados.total || 0).toLocaleString('pt-BR') + ' artigos';
            } catch (e) {
                console.error('[CGT] Erro ao buscar artigos:', e);
                resultadoHost.innerHTML = '<p class="cgt-sem-registro">Falha na conexão com o servidor.</p>';
            } finally {
                carregandoArtigos = false;
            }
        }

        container.querySelector('#dm-btn-filtrar').addEventListener('click', () => carregarPagina(1));
        container.querySelector('#dm-filtro-busca').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') carregarPagina(1);
        });
        container.querySelector('#dm-filtro-ies').addEventListener('change', () => carregarPagina(1));
        container.querySelector('#dm-filtro-ano').addEventListener('change', () => carregarPagina(1));
        container.querySelector('#dm-filtro-coautoria').addEventListener('change', () => carregarPagina(1));

        carregarPagina(1);
    }

    function renderTabelaArtigos(host, dados, onMudarPagina) {
        const artigos = dados.artigos || [];
        const total = dados.total || 0;
        const pagina = dados.pagina || 1;
        const totalPaginas = dados.total_paginas || 1;

        if (!artigos.length) {
            host.innerHTML = '<div style="padding:32px;text-align:center;color:var(--color-text-muted);">'
                + '<i class="fi fi-rr-search-alt" style="font-size:24px;display:block;margin-bottom:8px;opacity:0.6;"></i>'
                + 'Nenhum artigo encontrado com os filtros aplicados.</div>';
            return;
        }

        const linhasHtml = artigos.map(a => {
            const linkTitulo = a.link
                ? '<a href="' + esc(a.link) + '" target="_blank" rel="noopener noreferrer" style="color:var(--color-primary,#16a34a);text-decoration:none;font-weight:600;">'
                  + esc(a.titulo)
                  + ' <i class="fi fi-rr-arrow-up-right" style="font-size:10px;vertical-align:middle;"></i></a>'
                : '<strong>' + esc(a.titulo) + '</strong>';

            const badgeCoaut = a.coautoria_internacional
                ? '<span class="tb-badge tb-ok">Sim</span>'
                : '<span class="tb-badge tb-neutro">Não</span>';

            const badgeVeic = a.veiculo_internacional
                ? '<span class="tb-badge tb-ok">Sim</span>'
                : '<span class="tb-badge tb-neutro">Não</span>';

            return '<tr>'
                + '<td style="max-width:380px;">' + linkTitulo + '</td>'
                + '<td style="font-size:12.5px;color:var(--color-text-muted);">' + esc(a.veiculo) + '</td>'
                + '<td><span class="dm-papel" style="font-size:11.5px;padding:2px 6px;border-radius:4px;background:var(--color-bg-alt,#f1f5f9);font-weight:600;">' + esc(a.ies) + '</span></td>'
                + '<td class="tb-num" style="font-size:12.5px;">' + esc(a.ano) + '</td>'
                + '<td style="text-align:center;">' + badgeCoaut + '</td>'
                + '<td style="text-align:center;">' + badgeVeic + '</td>'
                + '</tr>';
        }).join('');

        host.innerHTML = ''
            + '<div class="tb-wrap"><table class="tb-tabela">'
              + '<thead><tr>'
                + '<th>Título da Produção</th>'
                + '<th>Veículo / Periódico</th>'
                + '<th>IES</th>'
                + '<th class="tb-num">Ano</th>'
                + '<th style="text-align:center;">Coautoria Int.</th>'
                + '<th style="text-align:center;">Veículo Int.</th>'
              + '</tr></thead>'
              + '<tbody>' + linhasHtml + '</tbody>'
            + '</table></div>'
            + '<div class="dm-paginacao" style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-top:1px solid var(--color-border,#e5e7eb);background:var(--color-bg-card,#fff);border-radius:0 0 8px 8px;">'
              + '<button type="button" class="tb-btn tb-btn-sec" id="dm-btn-ant" ' + (pagina <= 1 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : '') + ' style="font-size:12.5px;padding:6px 14px;">« Anterior</button>'
              + '<span style="font-size:13px;color:var(--color-text-muted,#666);font-weight:500;">Página <strong>' + pagina + '</strong> de <strong>' + totalPaginas + '</strong> (' + total.toLocaleString('pt-BR') + ' artigos)</span>'
              + '<button type="button" class="tb-btn tb-btn-sec" id="dm-btn-prox" ' + (pagina >= totalPaginas ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : '') + ' style="font-size:12.5px;padding:6px 14px;">Próxima »</button>'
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
        DIM.blocos.forEach((b, i) => {
            const div = document.createElement('section');
            div.className = 'dm-bloco';
            div.id = 'bloco-' + i;
            host.appendChild(div);
            const usaOverride = override && override.colecao === b.colecao;
            const cfg = Object.assign({}, b, {
                docs: usaOverride ? (override.docs || []) : (estado.dados[b.colecao] || []),
                totalOriginal: usaOverride && typeof override.totalOriginal === 'number'
                    ? override.totalOriginal
                    : undefined,
                detalhe: b.detalhe ? (base + b.detalhe + '/') : null,
                // A sessao decide se o bloco ganha botao de cadastro: quem nao
                // pode gravar naquela colecao nao ve o botao.
                sessao: estado.sessao,
                aoSalvar: iniciar,
                // O aviso do alto ja' disse, por todos, que nao ha nada
                // cadastrado ainda: aqui o bloco fica so' com o cabecalho.
                vazioSilencioso: !!silencioso,
            });
            if (b.formato === 'texto') window.CGT_TABELA.renderTexto(div, cfg);
            else window.CGT_TABELA.render(div, cfg);
        });
    }

    /* ---------- Carga ---------- */

    function colecoes() {
        const s = new Set(['dimensoes', 'diagnostico']);
        if (DIM && DIM.slug === 'cooperacao') {
            s.add('temas');
            s.add('cotutelas_dupla_titulacao');
        }
        DIM.blocos.forEach(b => {
            if (DIM.slug === 'producao' && b.colecao === 'producao_cientifica') return;
            s.add(b.colecao);
        });
        return [...s];
    }

    async function iniciar() {
        if (!DIM) {
            // O cartao de cabecalho nao existe mais: o aviso vai para a primeira
            // secao do conteudo. A lista de enderecos validos saiu junto — quem
            // erra a URL nao se orienta por slug, e a navegacao lateral leva
            // para as sete dimensoes.
            const host = document.getElementById('dm-indicadores');
            if (host) {
                host.innerHTML = '<div class="cgt-vazio"><i class="fi fi-rr-interrogation" aria-hidden="true"></i>'
                    + '<strong>Dimensão não encontrada.</strong>'
                    + '<span>Escolha uma dimensão no menu ao lado.</span></div>';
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
        if (DIM.slug !== 'cooperacao') {
            carregando(document.getElementById('dm-indicadores'), 'Carregando…');
        } else {
            ocultarIndicadores();
        }

        estado.sessao = await window.CGT.sessao();

        const nomes = colecoes();
        const res = await Promise.all(nomes.map(n => carregar(n).catch(() => [])));
        nomes.forEach((n, i) => { estado.dados[n] = res[i] || []; });
        estado.carregado = true;

        const comeco = DIM.slug === 'cooperacao' ? false : tudoPorPreencher();
        const secaoInd = document.getElementById('dm-indicadores');
        if (secaoInd && DIM.slug !== 'cooperacao') secaoInd.style.display = '';

        if (comeco) {
            renderTudoPorPreencher();
        } else {
            ocultarIndicadores();
            renderDiagnostico();
        }
        renderBlocos(comeco);

        if (DIM.slug === 'cooperacao' && typeof window.CGT_ATUALIZAR_MAPA === 'function') {
            window.CGT_ATUALIZAR_MAPA(estado.dados.convenios || [], {
                diagnostico: estado.dados.diagnostico || [],
                temas: estado.dados.temas || [],
                cotutelas: estado.dados.cotutelas_dupla_titulacao || [],
                atualizarTabela: (docsFiltrados, totalOriginal) => {
                    renderBlocos(false, {
                        colecao: 'convenios',
                        docs: docsFiltrados,
                        totalOriginal: totalOriginal,
                    });
                },
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
