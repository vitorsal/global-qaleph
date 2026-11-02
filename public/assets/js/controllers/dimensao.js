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

    const { carregar, esc, carregando, fmtMoeda } = window.CGT;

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
    const LINK_DIMENSOES =
      '<a class="tb-btn tb-btn-link" href="' + base + 'dimensoes/">Abrir Dimensões</a>';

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

    /* ---------- Indicadores ---------- */

    function isMoeda(d) {
        if (!d) return false;
        const u = (d.unidade || '').trim().toLowerCase();
        if (u === 'r$' || u === 'brl' || u === 'reais') return true;
        if (d.id === 'dim1-ind3' || d.id === 'dim5-ind3') return true;
        if (d.nome && /orçamento|investido/i.test(d.nome)) return true;
        return false;
    }

    function formatValorInd(num, ind) {
        if (num === null || num === undefined || isNaN(num)) return '—';
        const n = Number(num);
        if (isMoeda(ind)) {
            const fn = (window.CGT && window.CGT.fmtMoeda) || fmtMoeda;
            return fn ? fn(n) : n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
        }
        if (ind && (ind.unidade === 'sim/não' || ind.unidade === 'sim/nao')) {
            return n ? 'Sim' : 'Não';
        }
        return n.toLocaleString('pt-BR');
    }

    function formatMetaInd(meta, ind) {
        if (meta === null || meta === undefined || isNaN(meta)) return '';
        const n = Number(meta);
        if (isMoeda(ind)) {
            const fn = (window.CGT && window.CGT.fmtMoeda) || fmtMoeda;
            return fn ? fn(n) : n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
        }
        return n.toLocaleString('pt-BR');
    }

    function renderIndicadores() {
        const host = document.getElementById('dm-indicadores');
        if (!host) return;
        const meus = (estado.dados.dimensoes || []).filter(d => Number(d.dim) === DIM.num);

        if (!meus.length) {
            secaoVazia(host,
                '<div class="tb-cab"><div class="tb-cab-tit"><h3>Indicadores</h3></div>'
                  + '<div class="tb-cab-acoes">' + LINK_DIMENSOES + '</div></div>',
                // A meta, e não a linha de base. A linha de base não mora aqui:
                // ela é `diagnostico.base[dim]`, um número por dimensão em cada
                // IES — é o que a seção logo abaixo, de Diagnóstico, tabula na
                // coluna "Base". `dimensoes` guarda o indicador e a META que ele
                // persegue, e é dela que sai o "X% da meta da dimensão" do
                // resumo. A frase mandava procurar neste bloco um campo que
                // está no outro.
                'dimensoes', 'um indicador desta dimensão, com a meta que ele persegue');
            return;
        }

        const comMeta = meus.filter(d => (Number(d.meta) || 0) > 0);
        const pct = comMeta.length
            ? Math.round(comMeta.reduce((s, d) => s + Math.min(100, ((Number(d.valor) || 0) / Number(d.meta)) * 100), 0) / comMeta.length)
            : null;

        const cards = meus.map(d => {
            const v = Number(d.valor) || 0;
            const m = Number(d.meta) || 0;
            const p = m > 0 ? Math.min(100, Math.round((v / m) * 100)) : null;
            const cor = p === null ? 'neutro' : p >= 80 ? 'ok' : p >= 40 ? 'alerta' : 'danger';
            return '<div class="dm-ind">'
                 + '<div class="dm-ind-nome">' + esc(d.nome || d.label || d.id) + '</div>'
                 + '<div class="dm-ind-val">' + esc(formatValorInd(v, d))
                   + (m > 0 ? '<span class="dm-ind-meta"> / ' + esc(formatMetaInd(m, d)) + '</span>' : '')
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

    function renderDiagnostico() {
        const host = document.getElementById('dm-diagnostico');
        if (!host) return;
        const ies = estado.dados.diagnostico || [];

        if (!ies.length) {
            // O caminho continua dito — mas pelo link do cabeçalho, que agora
            // nomeia a tela de Diagnóstico. Ela é onde cada IES da Rede é
            // cadastrada, o primeiro passo da implantação, e não está na barra
            // lateral: sem porta aqui, só se chega digitando a URL.
            secaoVazia(host,
                '<div class="tb-cab"><div class="tb-cab-tit">'
                  + '<h3>Diagnóstico</h3></div>'
                  + '<div class="tb-cab-acoes">' + LINK_DIAGNOSTICO + '</div></div>',
                'diagnostico', 'uma instituição da Rede');
            return;
        }

        const i = DIM.diagIdx;

        // Seis linhas de travessao nao sao uma tabela.
        //
        // As IES existem — foram cadastradas na implantacao —, mas nenhuma tem
        // medicao NESTA dimensao. A tabela desenhava seis linhas com quatro
        // travessoes cada uma, e isso e' pior que um vazio declarado: tem
        // cabecalho, tem borda, tem cara de dado. Quem le' passa o olho e
        // conclui que ha' algo medido ali.
        //
        // A contagem fica, porque ela e' a informacao verdadeira desta tela
        // ("as IES estao cadastradas") e o que falta e' so' a medicao. O link
        // do cabecalho ja' diz para onde ir.
        const semMedicao = semMedicaoNaDimensao();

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
                 // A nota deixa de ser so' leitura para quem preenche o
                 // diagnostico. E' o unico dado desta tela que nao se deriva de
                 // registro nenhum: `base` e `atual` sao a avaliacao que a IES
                 // faz de si mesma, 0 a 100, e alimentam o radar do painel.
                 //
                 // Grava ao SAIR do campo (`change`), e nao a cada tecla: sao
                 // sete dimensoes por IES e uma chamada por digito seria uma
                 // rajada de escritas para um numero de dois digitos.
                 + '<td class="tb-num">' + celulaNota(d, 'base', base, temBase) + '</td>'
                 + '<td class="tb-num">' + celulaNota(d, 'atual', atual, temAtual) + '</td>'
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
            const comValor = ies.filter(d => temValor(d[c.campo]));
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
            + (semMedicao
                ? '<p class="cgt-sem-registro">'
                  + '<i class="fi fi-rr-file" aria-hidden="true"></i><span>'
                  + 'As ' + ies.length + ' instituições da Rede estão cadastradas, '
                  + 'e nenhuma tem medição nesta dimensão ainda.</span></p>'
                : '<div class="tb-wrap"><table class="tb-tabela">'
                  + '<thead><tr><th>IES</th><th class="tb-num">Base</th><th class="tb-num">Atual</th>'
                  + '<th class="tb-num">Δ</th><th>Situação</th></tr></thead>'
                  + '<tbody>' + linhas + '</tbody></table></div>')
            + (detalhes
                ? '<div class="dm-diag-campos"><h4>Declarações desta dimensão</h4>'
                  + '<ul>' + detalhes + '</ul></div>'
                : '');

        ligarNotas(host);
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
                host.innerHTML = '<div class="cgt-vazio"><i class="fi fi-rr-interrogation" aria-hidden="true"></i>'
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

        if (DIM.slug === 'cooperacao' && typeof window.CGT_ATUALIZAR_MAPA === 'function') {
            window.CGT_ATUALIZAR_MAPA(estado.dados.convenios || []);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
