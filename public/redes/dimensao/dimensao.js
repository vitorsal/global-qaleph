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
        const m = window.location.pathname.match(/\/dimensao\/([a-z0-9-]+)/);
        if (m) return m[1];
        const q = new URLSearchParams(window.location.search).get('d');
        return q && /^[a-z0-9-]+$/.test(q) ? q : null;
    }

    const DIM = window.CGT_DIMENSAO_POR_SLUG(slugDaUrl() || '');

    // As duas telas de segundo nivel que a sidebar nao lista — por decisao de
    // navegacao: diagnostico e indicadores aparecem DENTRO de cada dimensao.
    // A decisao so' se sustenta se houver como abrir a tela cheia a partir
    // daqui; sem estes links elas ficavam sem porta nenhuma, e o primeiro
    // passo da implantacao (cadastrar as IES da Rede) so' era alcancavel
    // digitando a URL na barra do navegador.
    const LINK_DIAGNOSTICO =
      '<a class="tb-btn tb-btn-link" href="../../diagnostico/">Ver completo</a>';
    const LINK_DIMENSOES =
      '<a class="tb-btn tb-btn-link" href="../../dimensoes/">Ver completo</a>';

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
     * Estado vazio de seção que tem caminho próprio a oferecer.
     *
     * Estas duas seções — Indicadores e Diagnóstico — montavam o cartão à mão
     * para poder dizer onde se cadastra, e eram os únicos estados vazios da
     * tela fora da disciplina do motivo: `CGT.vazio()` distingue "não há
     * registro" de "não deu para ler", e elas afirmavam a primeira coisa em
     * qualquer caso.
     *
     * O preço aparecia inteiro para quem lê por escopo. Um Coord. de Tema faz
     * `carregar('diagnostico')` com `where('tema','==',…)` injetado; a coleção
     * não tem campo `tema`, a consulta é válida, volta com zero linhas e grava
     * motivo NULO. Ele lia "Sem diagnóstico das IES" numa rede com quinze IES
     * cadastradas — e é dessa leitura que sai uma ausência declarada à CAPES
     * que não existe.
     *
     * Agora o motivo decide: quando ele existe, quem responde é `CGT.vazio()`,
     * com o texto que explica o que de fato aconteceu. Sem motivo, o cartão com
     * o caminho continua, que é o que ele foi feito para dizer.
     */
    function vazioDaSecao(colecao, icone, titulo, corpo) {
        if (window.CGT.motivoDe(colecao)) {
            const caixa = document.createElement('div');
            window.CGT.vazio(caixa, colecao, null);
            return caixa.innerHTML;
        }
        return '<div class="cgt-vazio"><i class="fi ' + icone + '"></i>'
             + '<strong>' + esc(titulo) + '</strong>'
             + '<span>' + esc(corpo) + '</span></div>';
    }

    /* ---------- Indicadores ---------- */

    function renderIndicadores() {
        const host = document.getElementById('dm-indicadores');
        if (!host) return;
        const meus = (estado.dados.dimensoes || []).filter(d => Number(d.dim) === DIM.num);

        if (!meus.length) {
            host.innerHTML = ''
                + '<div class="tb-cab"><div class="tb-cab-tit"><h3>Indicadores</h3></div>'
                  + '<div class="tb-cab-acoes">' + LINK_DIMENSOES + '</div></div>'
                + vazioDaSecao('dimensoes', 'fi-rr-chart-histogram',
                    'Sem indicador medido nesta dimensão.',
                    'É lá que o indicador e a linha de base são cadastrados.');
            return;
        }

        const somaValor = meus.reduce((s, d) => s + (Number(d.valor) || 0), 0);
        const somaMeta = meus.reduce((s, d) => s + (Number(d.meta) || 0), 0);
        const pct = somaMeta > 0 ? Math.round((somaValor / somaMeta) * 100) : null;

        const cards = meus.map(d => {
            const v = Number(d.valor) || 0;
            const m = Number(d.meta) || 0;
            const p = m > 0 ? Math.min(100, Math.round((v / m) * 100)) : null;
            const cor = p === null ? 'neutro' : p >= 80 ? 'ok' : p >= 40 ? 'alerta' : 'danger';
            return '<div class="dm-ind">'
                 + '<div class="dm-ind-nome">' + esc(d.nome || d.label || d.id) + '</div>'
                 + '<div class="dm-ind-val">' + esc(String(v))
                   + (m > 0 ? '<span class="dm-ind-meta"> / ' + esc(String(m)) + '</span>' : '')
                 + '</div>'
                 + (p === null
                    ? '<div class="dm-ind-semmeta">sem meta definida</div>'
                    : '<div class="dm-barra"><span class="dm-barra-fill dm-' + cor
                      + '" style="width:' + p + '%"></span></div>')
                 + '<div class="dm-ind-pe">'
                   + (d.ies ? esc(d.ies) + ' · ' : '')
                   + (d.periodo_referencia ? esc(d.periodo_referencia) : 'sem período de referência')
                 + '</div>'
                 + '</div>';
        }).join('');

        host.innerHTML = ''
            + '<div class="tb-cab"><div class="tb-cab-tit"><h3>Indicadores</h3></div>'
              + '<div class="tb-cab-acoes">' + LINK_DIMENSOES + '</div></div>'
            + '<div class="dm-resumo">'
              + '<div class="dm-resumo-pct">' + (pct === null ? '—' : pct + '%') + '</div>'
              + '<div class="dm-resumo-txt">da meta da dimensão<br>'
                + '<span>' + meus.length + ' indicador(es) medido(s)</span></div>'
            + '</div>'
            + '<div class="dm-inds">' + cards + '</div>';
    }

    /* ---------- Diagnóstico, fatiado por dimensão ---------- */

    function renderDiagnostico() {
        const host = document.getElementById('dm-diagnostico');
        if (!host) return;
        const ies = estado.dados.diagnostico || [];

        if (!ies.length) {
            // Estado vazio COM caminho. A tela de Diagnostico e' onde cada IES
            // da Rede e' cadastrada — primeiro passo da implantacao — e ela
            // nao tinha link de lugar nenhum: so' se chegava digitando a URL.
            host.innerHTML = '<div class="tb-cab"><div class="tb-cab-tit">'
                + '<h3>Diagnóstico</h3></div>'
                + '<div class="tb-cab-acoes">' + LINK_DIAGNOSTICO + '</div></div>'
                + vazioDaSecao('diagnostico', 'fi-rr-pulse',
                    'Sem diagnóstico das IES.',
                    'É lá que cada instituição da Rede é cadastrada.');
            return;
        }

        const i = DIM.diagIdx;
        const linhas = ies.map(d => {
            const base = Array.isArray(d.base) ? Number(d.base[i]) : NaN;
            const atual = Array.isArray(d.atual) ? Number(d.atual[i]) : NaN;
            const temBase = isFinite(base);
            const temAtual = isFinite(atual);
            const delta = temBase && temAtual ? atual - base : null;
            const sinal = delta === null ? '' : delta > 0 ? 'dm-sobe' : delta < 0 ? 'dm-desce' : 'dm-igual';
            return '<tr>'
                 + '<td><strong>' + esc(d.sigla || d.id) + '</strong>'
                   + (d.papel ? '<span class="dm-papel">' + esc(d.papel) + '</span>' : '') + '</td>'
                 + '<td class="tb-num">' + (temBase ? base : '—') + '</td>'
                 + '<td class="tb-num">' + (temAtual ? atual : '—') + '</td>'
                 + '<td class="tb-num ' + sinal + '">'
                   + (delta === null ? '—' : (delta > 0 ? '+' : '') + delta) + '</td>'
                 + '<td>' + (temAtual
                     ? '<div class="dm-barra dm-barra-larga"><span class="dm-barra-fill dm-'
                       + (atual >= 80 ? 'ok' : atual >= 40 ? 'alerta' : 'danger')
                       + '" style="width:' + Math.max(0, Math.min(100, atual)) + '%"></span></div>'
                     : '—') + '</td>'
                 + '</tr>';
        }).join('');

        // Campos do diagnóstico que pertencem a esta dimensão, e não à tabela
        // de notas: são objetos declaratórios, um por IES.
        //
        // Pelo nome que a taxonomia dá a cada um, e não pela chave do banco.
        // `governanca_institucional` numa lista de leitura não se lê como um
        // campo do diagnóstico — se lê como texto que ficou por configurar. E
        // o catálogo de cadastro não tem esses rótulos: ele exclui `object` de
        // propósito, que é justamente o que todos estes são.
        const detalhes = DIM.diagCampos.length ? DIM.diagCampos.map(c => {
            const comValor = ies.filter(d => {
                const v = d[c.campo];
                return v !== null && v !== undefined && v !== ''
                    && !(Array.isArray(v) && !v.length)
                    && !(typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
            });
            return '<li>' + esc(c.label || c.campo) + ' — '
                 + (comValor.length
                    ? comValor.length + ' de ' + ies.length + ' IES preencheram'
                    : '<span class="dm-falta">nenhuma IES preencheu</span>') + '</li>';
        }).join('') : '';

        host.innerHTML = ''
            + '<div class="tb-cab"><div class="tb-cab-tit">'
              + '<h3>Diagnóstico — dimensão ' + DIM.num + '</h3>'
              + '<span class="tb-contagem">' + ies.length + ' IES</span>'
            + '</div>'
            + '<div class="tb-cab-acoes">' + LINK_DIAGNOSTICO + '</div></div>'
            + '<div class="tb-wrap"><table class="tb-tabela">'
              + '<thead><tr><th>IES</th><th class="tb-num">Base</th><th class="tb-num">Atual</th>'
              + '<th class="tb-num">Δ</th><th>Situação</th></tr></thead>'
              + '<tbody>' + linhas + '</tbody></table></div>'
            + (detalhes
                ? '<div class="dm-diag-campos"><h4>Declarações desta dimensão</h4>'
                  + '<ul>' + detalhes + '</ul></div>'
                : '');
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
        const semDiagnostico = !(estado.dados.diagnostico || []).length;
        const semBloco = DIM.blocos.every(b => !docsDoBloco(b).length);
        if (!semIndicador || !semDiagnostico || !semBloco) return false;
        return colecoes().every(n => !window.CGT.motivoDe(n));
    }

    /**
     * Os documentos de um bloco, com o filtro que a tabela aplicaria.
     *
     * `curriculo_internacional` é polimórfica: ies, disciplina, curso e evento
     * na mesma coleção. Contá-la crua fazia a Dimensão 3 se dar por preenchida
     * por causa de um evento, que é da 4 — e por causa de um registro `ies`,
     * que não é de dimensão nenhuma. É o mesmo recorte de `aplicarFiltro()` em
     * `tabela.js`, de `docsDoBloco()` no painel e do `where()` no aviso
     * semanal: quatro lugares perguntando a mesma coisa têm de contar igual.
     */
    function docsDoBloco(b) {
        const todos = estado.dados[b.colecao] || [];
        if (!b.filtro) return todos;
        return todos.filter(d => window.CGT_BLOCO_CASA(d, b.filtro));
    }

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
        host.innerHTML = ''
            + '<div class="cgt-vazio dm-comeco">'
              + '<i class="fi fi-rr-flag" aria-hidden="true"></i>'
              + '<strong>Esta dimensão ainda não tem nada cadastrado.</strong>'
              + '<span>Começa pelo diagnóstico, onde cada instituição da Rede '
              + 'entra; depois vêm o indicador e a linha de base. Os blocos '
              + 'abaixo já aceitam cadastro.</span>'
              + '<div class="dm-comeco-acoes">'
                + '<a class="tb-btn" href="../../diagnostico/">Cadastrar as IES</a>'
                + '<a class="tb-btn" href="../../dimensoes/">Cadastrar indicadores</a>'
              + '</div>'
            + '</div>';
    }

    /* ---------- Blocos de domínio ---------- */

    function renderBlocos(silencioso) {
        const host = document.getElementById('dm-blocos');
        if (!host) return;
        host.innerHTML = '';
        DIM.blocos.forEach((b, i) => {
            const div = document.createElement('section');
            div.className = 'dm-bloco';
            div.id = 'bloco-' + i;
            host.appendChild(div);
            const cfg = Object.assign({}, b, {
                docs: estado.dados[b.colecao] || [],
                detalhe: b.detalhe ? '../../' + b.detalhe + '/' : null,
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
        DIM.blocos.forEach(b => s.add(b.colecao));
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
                host.innerHTML = '<div class="cgt-vazio"><i class="fi fi-rr-interrogation"></i>'
                    + '<strong>Dimensão não encontrada.</strong>'
                    + '<span>Escolha uma dimensão no menu ao lado.</span></div>';
            }
            return;
        }

        renderCabecalho();
        ['dm-indicadores', 'dm-diagnostico'].forEach(id =>
            carregando(document.getElementById(id), 'Carregando…'));

        estado.sessao = await window.CGT.sessao();

        const nomes = colecoes();
        const res = await Promise.all(nomes.map(n => carregar(n).catch(() => [])));
        nomes.forEach((n, i) => { estado.dados[n] = res[i] || []; });
        estado.carregado = true;

        // A secao do diagnostico sai da tela quando nada foi cadastrado — nao
        // por estar vazia, mas porque o aviso do alto ja' diz o que ela diria e
        // leva ao mesmo lugar. Ela e' escondida por `display`, e nao esvaziada:
        // `iniciar()` roda de novo a cada cadastro salvo, e o primeiro registro
        // precisa devolver a secao inteira.
        const comeco = tudoPorPreencher();
        const secaoDiag = document.getElementById('dm-diagnostico');
        if (secaoDiag) secaoDiag.style.display = comeco ? 'none' : '';

        if (comeco) {
            renderTudoPorPreencher();
        } else {
            renderIndicadores();
            renderDiagnostico();
        }
        renderBlocos(comeco);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
