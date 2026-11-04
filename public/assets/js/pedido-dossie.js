/**
 * pedido-dossie.js — o pedido inteiro, em papel e em planilha.
 *
 * O sistema mostrava o pedido em UM lugar só: o painel lateral de
 * `capes-pedidos`, que existe enquanto a aba está aberta e some com ela. Quem
 * pediu não tinha como levar o pedido para fora — nem para anexar a uma
 * prestação de contas na instituição, nem para arquivar, nem para responder a
 * uma auditoria dois anos depois, quando o vínculo com a rede já acabou e a
 * tela não abre mais.
 *
 * Este arquivo é a saída. Três formatos, do mesmo documento:
 *
 *     html(p, ctx)        o dossiê de um pedido, para a caixa de impressão
 *     linhasCsv(lista)    uma linha por pedido — o resumo que se abre no Excel
 *     abasXlsx(lista)     seis abas: pedido, conta, formulário, documentos,
 *                         prestação e histórico, cada uma com uma linha por
 *                         registro
 *
 * FUNÇÕES PURAS. Não toca no DOM, não lê sessão, não vai ao Firestore: recebe
 * o documento do pedido como ele está gravado e devolve texto. É o que permite
 * a mesma peça sair de Relatórios hoje e de dentro de Pedidos amanhã sem que
 * as duas telas discordem sobre o que é "o pedido".
 *
 * O QUE ENTRA NO DOSSIÊ
 *
 * Tudo que o documento carrega, e não um resumo dele. Um pedido de gasto
 * público é peça de prestação de contas: o que se corta na hora de imprimir é
 * exatamente o que a glosa vem cobrar depois. Entram, então, também a memória
 * de cálculo aberta parcela por parcela, a norma do item como ela estava no
 * dia do pedido, a situação de cada anexo e a trilha inteira do histórico —
 * inclusive as linhas de recusa, que são as que explicam por que o pedido
 * demorou.
 *
 * A norma do item depende de `pedido-catalogo.js` + `pedido-itens.js`. Quando
 * eles não estiverem na página, a seção simplesmente não sai — o resto do
 * dossiê não pode depender de um catálogo de 183 KB para existir.
 */
(() => {
    'use strict';

    const esc = (s) => window.CGT.esc(s);
    const fmtMoeda = (v) => window.CGT.fmtMoeda(v);

    /* ---------- Leitura defensiva ----------
     * Mesmas guardas de `capes-pedidos.js`: o documento pode vir incompleto,
     * com o tipo errado, ou de uma versão do formulário que não existe mais.
     * Nenhum pedido pode derrubar a geração do lote inteiro. */
    const arr = (v) => (Array.isArray(v) ? v : []);
    const txt = (v) => (v === null || v === undefined ? '' : String(v));
    const norm = (s) => txt(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

    /** Milissegundos de um campo de data (Timestamp, {seconds} ou ISO). */
    function ms(v) {
        if (!v) return 0;
        if (typeof v.toDate === 'function') { const d = v.toDate(); return isNaN(d) ? 0 : d.getTime(); }
        if (typeof v === 'object' && typeof v.seconds === 'number') return v.seconds * 1000;
        const d = new Date(v);
        return isNaN(d) ? 0 : d.getTime();
    }

    /** Dia e hora, no fuso de Brasília — o carimbo que a auditoria lê. */
    function dataHora(v) {
        const t = ms(v);
        if (!t) return '—';
        return new Date(t).toLocaleString('pt-BR', {
            timeZone: 'America/Sao_Paulo',
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit',
        });
    }

    function dataCurta(v) {
        const t = ms(v);
        return t ? new Date(t).toLocaleDateString('pt-BR') : '—';
    }

    /** ISO puro (`AAAA-MM-DD`) para célula de planilha: ordena e filtra. */
    function dataIso(v) {
        const t = ms(v);
        if (!t) return '';
        const d = new Date(t);
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')
             + '-' + String(d.getDate()).padStart(2, '0');
    }

    /** Data ISO na tela: 2026-07-01 -> 01/07/2026. O resto passa intacto. */
    function dataBR(v) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(txt(v).trim());
        return m ? m[3] + '/' + m[2] + '/' + m[1] : txt(v);
    }

    /**
     * O código do pedido — que É o id do documento.
     *
     * `RASC-…` não é código: rascunho só ganha número ao ser enviado, e
     * imprimir o id interno ensinaria como código um texto que o pedido nunca
     * vai carregar. Mesma decisão de `capes-pedidos.js`.
     */
    function codigo(p) {
        const id = (p && p.id) || '';
        return /^RASC-/.test(id) ? '(sem número — rascunho)' : id;
    }

    /**
     * A situação, escrita para um DOCUMENTO — e por isso diferente da tela.
     *
     * `capes-pedidos.js` funde `enviado` e `em_analise` no mesmo rótulo de
     * propósito: para quem espera, os dois são a mesma espera. Aqui não podem
     * fundir. O dossiê é o registro do que aconteceu, e "entrou na fila" e
     * "alguém pegou para analisar" são dois fatos distintos — é justamente a
     * diferença entre eles que explica uma demora quando alguém for perguntar.
     */
    const SITUACAO = {
        rascunho:         'Rascunho — não enviado',
        enviado:          'Enviado — aguardando análise',
        em_analise:       'Em análise pelo Comitê Administrativo',
        aprovado:         'Aprovado',
        devolvido:        'Devolvido para correção',
        rejeitado:        'Rejeitado',
        prest_pendente:   'Aprovado — prestação de contas pendente',
        prest_em_analise: 'Prestação de contas em análise',
        prest_pendencia:  'Prestação de contas com pendência',
        prest_aprovada:   'Prestação de contas aprovada',
    };

    function situacao(p) {
        return SITUACAO[txt(p && p.status)] || txt(p && p.status) || '—';
    }

    /** Nome da rubrica por extenso, quando o catálogo está na página. */
    function rotuloRubrica(r) {
        return (window.CGT_PEDIDO_RUBRICAS || {})[txt(r)] || txt(r).replace(/_/g, ' ');
    }

    /** `beneficiario_email` -> `Beneficiario email`. Último recurso de rótulo. */
    function rotuloCampo(n) {
        return txt(n).replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase());
    }

    const NIVEL = {
        comite_gestor: 'Comitê Gestor (institucional)',
        tema: 'Tema estratégico',
        projeto: 'Projeto',
    };

    const SIT_DOC = {
        pendente:  'aguardando decisão',
        aprovado:  'aprovado',
        rejeitado: 'recusado',
    };

    function isCampoMonetario(nome) {
        return /valor|diaria|passag|seguro|mensal|adicional|auxilio|instalac|total|bolsa/.test(norm(nome));
    }

    /**
     * O total do pedido.
     *
     * Cópia deliberada de `somarValores` em `capes-pedidos.js`, e tem de
     * continuar sendo a mesma conta: é o número que a lista mostra, que os
     * KPIs somam e que o painel imprime como Total. Um dossiê que dissesse
     * outro valor para o mesmo pedido seria pior do que dossiê nenhum.
     */
    function totalDoPedido(p) {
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

    /** O projeto pelo id, com o nome que a pessoa reconhece. */
    function nomeProjeto(p, ctx) {
        const id = txt(p && p.projeto_id);
        if (!id) return '';
        const hit = arr(ctx && ctx.projetos).find(x => x && x.id === id);
        const nome = hit && (hit.titulo || hit.nome);
        return nome ? txt(nome) : id;
    }

    /* ---------- Montagem do HTML ---------- */

    /** Seção que some quando não há corpo: bloco vazio com título é ruído. */
    function secao(titulo, corpo) {
        if (!corpo) return '';
        return '<section class="pd-secao"><h2>' + esc(titulo) + '</h2>' + corpo + '</section>';
    }

    /** Tabela rótulo/valor. Pares com valor vazio caem fora. */
    function pares(lista) {
        const linhas = lista.filter(l => l && l[1] !== '' && l[1] !== null && l[1] !== undefined);
        if (!linhas.length) return '';
        return '<table class="pd-pares"><tbody>'
            + linhas.map(l => '<tr><th>' + esc(l[0]) + '</th><td>' + esc(l[1]) + '</td></tr>').join('')
            + '</tbody></table>';
    }

    function tabela(cabs, linhas, classe) {
        if (!linhas.length) return '';
        return '<table class="pd-tabela' + (classe ? ' ' + classe : '') + '">'
            + '<thead><tr>' + cabs.map(c => '<th>' + esc(c) + '</th>').join('') + '</tr></thead>'
            + '<tbody>' + linhas.map(l => '<tr>'
                + l.map(c => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('')
            + '</tbody></table>';
    }

    function cabecalho(p, ctx) {
        const rede = (ctx && ctx.rede) || {};
        const onde = [txt(p.ies), txt(rede.nome) || (window.CGT.REDE || '')]
            .filter(Boolean).join(' · ');
        return '<header class="pd-cab">'
            + '<div class="pd-cab-linha">'
              + '<span class="pd-codigo">' + esc(codigo(p)) + '</span>'
              + '<span class="pd-situacao">' + esc(situacao(p)) + '</span>'
            + '</div>'
            + '<h1>' + esc(txt(p.item) || rotuloRubrica(p.rubrica) || 'Pedido de gasto') + '</h1>'
            + '<p class="pd-cab-sub">' + esc(onde) + ' · ' + esc(fmtMoeda(totalDoPedido(p))) + '</p>'
            + '<p class="pd-cab-meta">Aberto em ' + esc(dataHora(p.criadoEm))
              + (p.ano ? ' · exercício ' + esc(txt(p.ano)) : '')
              + ' · rubrica ' + esc(rotuloRubrica(p.rubrica)) + '</p>'
            + '</header>';
    }

    function identificacao(p, ctx) {
        return secao('Identificação', pares([
            ['Solicitante', txt(p.clientName)],
            ['E-mail do solicitante', txt(p.clientContact)],
            ['Beneficiário', txt(p.beneficiario)],
            ['E-mail do beneficiário', txt(p.beneficiario_email)],
            ['Vínculo do beneficiário', rotuloCampo(p.beneficiario_vinculo)],
            ['Instituição', txt(p.ies)],
            ['Tema estratégico', txt(p.tema)],
            ['Projeto', nomeProjeto(p, ctx)],
            ['Envelope orçamentário', NIVEL[txt(p.nivel)] || rotuloCampo(p.nivel)],
        ]));
    }

    function oQueFoiPedido(p) {
        const corpo = pares([
            ['Rubrica', rotuloRubrica(p.rubrica)],
            ['Item do edital', txt(p.item)],
            ['Exercício', txt(p.ano)],
            ['Natureza da despesa', rotuloCampo(p.natureza_despesa)],
            ['Valor total', fmtMoeda(totalDoPedido(p))],
        ]) + (p.descricao
            ? '<div class="pd-prosa"><h3>Descrição</h3><p>' + esc(txt(p.descricao)) + '</p></div>' : '')
          + (p.observacoes
            ? '<div class="pd-prosa"><h3>Observações</h3><p>' + esc(txt(p.observacoes)) + '</p></div>' : '');
        return secao('O que foi pedido', corpo);
    }

    /**
     * O destino e o período, fora do despejo de `campos_valores`.
     *
     * Estes seis campos subiram para a raiz do documento porque outras coisas
     * os leem (o funil do Orçamento, o prazo de prestação). No papel eles
     * merecem o mesmo destaque: é o que responde "quando e para onde", que é a
     * primeira pergunta de quem confere uma missão.
     */
    function destino(p) {
        return secao('Destino e período', pares([
            ['País', txt(p.destino_pais)],
            ['Cidade', txt(p.destino_cidade)],
            ['UF', txt(p.destino_uf)],
            ['Ida', dataBR(p.data_ida)],
            ['Volta', dataBR(p.data_volta)],
            ['Início', dataBR(p.data_inicio)],
            ['Duração (meses)', p.meses ? txt(p.meses) : ''],
            ['Participantes', p.participantes ? txt(p.participantes) : ''],
        ]));
    }

    /**
     * O formulário como foi preenchido.
     *
     * Sai INTEIRO, e não só os campos que a tela mostra: o painel lateral
     * filtra os zeros e os objetos porque está respondendo "quanto é". O
     * dossiê responde "o que foi declarado", e um campo deixado em zero é
     * declaração igual aos outros. Só os objetos ficam de fora — `String()`
     * neles imprime `[object Object]`, e o único que existe hoje
     * (`memoria_calculo`) tem seção própria logo acima.
     */
    function formulario(p) {
        const linhas = arr(p.campos_valores)
            .filter(c => c && typeof c.valor !== 'object' && txt(c.nome) !== 'rubrica')
            .map(c => {
                const v = c.valor;
                let saida;
                if (typeof v === 'number') {
                    saida = isCampoMonetario(c.nome) && v > 0
                        ? fmtMoeda(v)
                        : v.toLocaleString('pt-BR', { minimumFractionDigits: v % 1 !== 0 ? 2 : 0 });
                } else if (typeof v === 'boolean') {
                    saida = v ? 'sim' : 'não';
                } else {
                    saida = dataBR(v);
                }
                return [rotuloCampo(c.nome), saida];
            })
            .filter(l => l[1] !== '');
        return secao('Formulário preenchido', tabela(['Campo', 'Valor'], linhas, 'pd-tabela-campos'));
    }

    /**
     * A conta aberta, parcela por parcela.
     *
     * É a seção que a prestação de contas cobra: meses depois, quem confere o
     * comprovante não é quem montou o pedido, e "R$ 12.480,00" sem a conta
     * atrás não se confere contra nada. O câmbio sai com a PROCEDÊNCIA pelo
     * mesmo motivo — taxa do Banco Central e premissa do edital são dois
     * números diferentes com a mesma cara.
     */
    function memoria(p) {
        const m = p && p.memoria_calculo;
        if (!m || typeof m !== 'object') return '';
        const linhas = arr(m.linhas).filter(l => l && (l.rotulo || l.valor));
        if (!linhas.length) return '';

        const corpo = linhas.map(l => [txt(l.rotulo), txt(l.detalhe), fmtMoeda(l.valor)]);
        const pessoas = Number(p.participantes) || 1;
        if (pessoas > 1 && m.por_pessoa) {
            corpo.push(['Por pessoa', '', fmtMoeda(m.por_pessoa)]);
            corpo.push([pessoas + ' pessoas', '', fmtMoeda(m.total)]);
        } else if (m.total) {
            corpo.push(['Total da conta', '', fmtMoeda(m.total)]);
        }

        let html = tabela(['Parcela', 'Detalhe', 'Valor'], corpo, 'pd-tabela-num');

        const cambio = Number(m.cambio) || Number(p.cambio) || 0;
        if (cambio) {
            const taxa = cambio.toLocaleString('pt-BR',
                { minimumFractionDigits: 4, maximumFractionDigits: 4 });
            const fonte = txt(m.cambio_fonte || p.cambio_fonte);
            const dia = txt(m.cambio_data || p.cambio_data);
            html += '<p class="pd-nota">Convertido a <strong>R$ ' + esc(taxa) + '</strong> por dólar — '
                + (fonte === 'ptax'
                    ? 'cotação de fechamento do Banco Central'
                      + (dia ? ' em ' + esc(dataBR(dia)) : '') + '.'
                    : fonte === 'edital'
                      ? 'premissa do edital, e não a taxa do dia.'
                      : 'origem não registrada — pedido montado antes de o sistema gravar a procedência.')
                + '</p>';
        }
        return secao('Memória de cálculo', html);
    }

    /**
     * A norma do item, para quem for conferir o pedido depois.
     *
     * Sai do catálogo do edital, que é arquivo estático desta aplicação —
     * então o que se imprime hoje é a redação de hoje, e não necessariamente a
     * do dia do pedido. A ressalva vai escrita no rodapé da seção, porque a
     * diferença importa numa retificação. O que É do dia do pedido são as
     * `obrigacoes`, que `pedido-novo.js` copia para dentro do documento no
     * momento do envio — e por isso elas têm seção própria e não dependem do
     * catálogo.
     */
    function norma(p) {
        const cat = window.CGT_PEDIDO_CATALOGO;
        if (!cat) return '';
        const it = cat.achar(txt(p.rubrica), p);
        if (!it) return '';

        const linha = (rot, v) => v
            ? '<div class="pd-prosa"><h3>' + esc(rot) + '</h3><p>' + esc(v) + '</p></div>' : '';
        let html = linha('Quem pode receber', it.quem)
                 + linha('O que paga', it.paga)
                 + linha('Valor', it.valor)
                 + linha('Prazo', it.prazo)
                 + linha('Atenção', it.alerta);

        const exigidos = arr(it.docs);
        if (exigidos.length) {
            const anexados = arr(p.attachments).map(a => norm((a && (a.label || a.name)) || ''));
            html += '<h3 class="pd-h3">Documentos que o edital exige</h3><ul class="pd-lista">'
                + exigidos.map(d => {
                    const veio = anexados.some(a => a.includes(norm(d).slice(0, 24)));
                    return '<li>' + (veio ? '[anexado] ' : '[não localizado] ') + esc(d) + '</li>';
                }).join('')
                + '</ul><p class="pd-nota">A conferência é pelo rótulo do anexo, não pelo conteúdo '
                + 'do arquivo.</p>';
        }
        if (!html) return '';
        return secao('A norma deste item', html
            + '<p class="pd-nota">Texto do catálogo do edital na data desta emissão. '
            + 'Uma retificação posterior ao pedido muda o que se lê aqui, e não o que valia '
            + 'quando ele foi feito.</p>');
    }

    /** O que o beneficiário se comprometeu a guardar, copiado no envio. */
    function obrigacoes(p) {
        const lista = arr(p.obrigacoes).map(txt).filter(Boolean);
        if (!lista.length) return '';
        return secao('Obrigações do beneficiário',
            '<ul class="pd-lista">' + lista.map(o => '<li>' + esc(o) + '</li>').join('') + '</ul>'
            + '<p class="pd-nota">Copiadas do item do edital no momento do envio: é esta redação, '
            + 'e não a de hoje, que vale para este pedido.</p>');
    }

    /**
     * Os anexos, com o link.
     *
     * O endereço do arquivo entra como link e não como texto: colado por
     * extenso, um endereço do Storage ocupa três linhas de papel e não se
     * digita. Quem imprimir em papel perde o clique — mas o nome, o rótulo e a
     * situação de cada documento, que é o que a conferência precisa, ficam. O
     * endereço por extenso existe na aba `Documentos` do XLSX, para quem
     * precisar dele em texto.
     */
    function docs(titulo, lista, campoNome) {
        const itens = arr(lista).filter(Boolean);
        if (!itens.length) return '';
        return secao(titulo, '<table class="pd-tabela"><thead><tr>'
            + '<th>Documento</th><th>Arquivo enviado</th><th>Situação</th><th>Motivo da recusa</th>'
            + '</tr></thead><tbody>'
            + itens.map(d => {
                const isStr = typeof d === 'string';
                const idArq = isStr ? d : (d.id || d.arquivo_id || d.arquivo);
                const urlArq = (!isStr && d.url) || (idArq ? '/api/files/' + idArq : '');
                const nome = isStr ? idArq : txt(d[campoNome] || d.label || d.name || idArq);
                const sit = (!isStr && (SIT_DOC[txt(d.status)] || txt(d.status))) || 'sem decisão registrada';
                const quem = isStr ? '' : txt(d.avaliado_nome);
                const rot = urlArq
                    ? '<a href="' + esc(urlArq) + '">' + esc(nome) + '</a>'
                    : esc(nome);
                return '<tr><td>' + rot + '</td><td>' + esc(isStr ? idArq : txt(d.nome_original || idArq)) + '</td>'
                     + '<td>' + esc(sit + (quem ? ' (por ' + quem + ')' : '')) + '</td>'
                     + '<td>' + esc(isStr ? '' : txt(d.justificativaRejeicao)) + '</td></tr>';
            }).join('')
            + '</tbody></table>');
    }

    function prestacao(p) {
        const pr = (p && p.prestacao) || {};
        const resumo = pares([
            ['Prazo de entrega', dataBR(p.prazo_prestacao)],
            ['Entregue em', pr.enviado_em ? dataHora(pr.enviado_em) : ''],
            ['Situação da entrega', SIT_DOC[txt(pr.status)] || rotuloCampo(pr.status)],
        ]);
        return (resumo ? secao('Prestação de contas', resumo) : '')
            + docs('Documentos da prestação de contas', pr.documentos, 'nome');
    }

    function decisao(p) {
        const motivo = txt(p.motivoDevolucao || p.motivoRejeicao);
        return secao('Decisão', pares([
            ['Aprovado por', txt(p.aprovadoPor_nome)],
            ['Última gravação', p.atualizadoEm ? dataHora(p.atualizadoEm) : ''],
            [txt(p.status) === 'rejeitado' ? 'Motivo da rejeição' : 'Motivo da devolução', motivo],
        ]));
    }

    /**
     * A trilha inteira, em ordem cronológica.
     *
     * Ao contrário da tela, que inverte para mostrar primeiro o que acabou de
     * acontecer: num documento arquivado a pergunta não é "e agora?" e sim
     * "como chegou aqui" — que se lê do começo.
     */
    const ACAO = {
        pedido_enviado: 'Pedido enviado',
        pedido_reenviado: 'Pedido corrigido e reenviado',
        enviado: 'Pedido enviado',
        rascunho_criado: 'Rascunho criado',
        rascunho_salvo: 'Rascunho salvo',
        formulario_preenchido: 'Formulário preenchido',
        pedido_aprovado: 'Pedido aprovado',
        pedido_devolvido: 'Pedido devolvido',
        pedido_rejeitado: 'Pedido rejeitado',
        prestacao_enviada: 'Prestação de contas enviada',
        doc_pedido_aprovado: 'Documento do pedido aprovado',
        doc_pedido_rejeitado: 'Documento do pedido rejeitado',
        doc_pedido_avaliacao_desfeita: 'Avaliação de documento desfeita',
        doc_aprovado: 'Documento de prestação aprovado',
        doc_rejeitado: 'Documento de prestação recusado',
    };

    /** Quem agiu numa linha da trilha. Ver `quemAgiu` em `capes-pedidos.js`. */
    function quemAgiu(h) {
        const nome = txt(h && (h.por_nome || h.por)).trim();
        // 'teste' é o marcador do porte, gravado enquanto a tela não tinha
        // sessão. Escrever "teste" ao lado de uma decisão sobre dinheiro é
        // pior do que deixar em branco: quem audita leria como se houvesse um
        // usuário chamado teste decidindo.
        return !nome || nome === 'teste' ? '' : nome;
    }

    function historico(p) {
        const linhas = arr(p.historico).filter(Boolean).map(h => [
            dataHora(h.em),
            ACAO[txt(h.acao)] || rotuloCampo(h.acao),
            quemAgiu(h),
            txt(h.documento || h.motivo || h.observacao),
        ]);
        return secao('Histórico', tabela(['Quando', 'O que aconteceu', 'Quem', 'Detalhe'], linhas));
    }

    /** O dossiê de UM pedido. */
    function html(p, ctx) {
        if (!p) return '';
        return '<article class="pd-doc">'
            + cabecalho(p, ctx)
            + identificacao(p, ctx)
            + oQueFoiPedido(p)
            + destino(p)
            + memoria(p)
            + formulario(p)
            + norma(p)
            + obrigacoes(p)
            + docs('Documentos do pedido', p.attachments, 'label')
            + decisao(p)
            + prestacao(p)
            + historico(p)
            + '<footer class="pd-rodape">' + esc(codigo(p))
              + ' · emitido pelo sistema da rede em ' + esc(dataHora(new Date()))
              + '. Reproduz o que está gravado no sistema; não substitui a submissão '
              + 'pelo Sistema Global da CAPES.</footer>'
            + '</article>';
    }

    /**
     * A folha de rosto do lote.
     *
     * Um PDF com trinta pedidos dentro precisa dizer, na primeira página, de
     * quem é, quantos são, que período cobre e quanto soma — senão quem recebe
     * o arquivo tem de contar à mão para saber se está completo.
     */
    function capa(lista, ctx) {
        const itens = arr(lista);
        const rede = (ctx && ctx.rede) || {};
        const pessoa = (ctx && ctx.pessoa) || {};
        const total = itens.reduce((s, p) => s + totalDoPedido(p), 0);
        const datas = itens.map(p => ms(p && p.criadoEm)).filter(Boolean).sort((a, b) => a - b);
        const periodo = datas.length
            ? new Date(datas[0]).toLocaleDateString('pt-BR') + ' a '
              + new Date(datas[datas.length - 1]).toLocaleDateString('pt-BR')
            : '—';

        const porSituacao = new Map();
        itens.forEach(p => {
            const k = situacao(p);
            porSituacao.set(k, (porSituacao.get(k) || 0) + 1);
        });

        return '<article class="pd-doc pd-capa">'
            + '<header class="pd-cab">'
              + '<div class="pd-cab-linha"><span class="pd-codigo">Relatório de pedidos</span></div>'
              + '<h1>' + esc(txt(pessoa.nome) || 'Meus pedidos') + '</h1>'
              + '<p class="pd-cab-sub">' + esc(txt(rede.nome) || ('rede ' + (window.CGT.REDE || '—'))) + '</p>'
              + '<p class="pd-cab-meta">Emitido em ' + esc(dataHora(new Date())) + '</p>'
            + '</header>'
            + secao('O que este documento reúne', pares([
                ['Solicitante', txt(pessoa.nome)],
                ['E-mail', txt(pessoa.email)],
                ['Pedidos', String(itens.length)],
                ['Período de abertura', periodo],
                ['Soma dos valores pedidos', fmtMoeda(total)],
            ]) + '<p class="pd-nota">Os pedidos vêm na ordem em que foram abertos, do mais antigo '
               + 'para o mais recente. A soma é do que foi PEDIDO, e não do que foi pago: pedido '
               + 'devolvido, rejeitado ou ainda em análise entra nela do mesmo jeito.</p>')
            + secao('Por situação', tabela(['Situação', 'Pedidos'],
                [...porSituacao.entries()].map(par => [par[0], String(par[1])])))
            + secao('Sumário', tabela(['#', 'Código', 'Aberto em', 'Item', 'Valor', 'Situação'],
                itens.map((p, i) => [String(i + 1), codigo(p), dataCurta(p.criadoEm),
                                     txt(p.item) || rotuloRubrica(p.rubrica),
                                     fmtMoeda(totalDoPedido(p)), situacao(p)])))
            + '</article>';
    }

    /* ---------- Planilha ---------- */

    /**
     * As colunas do resumo — uma linha por pedido.
     *
     * É a mesma lista para o CSV e para a primeira aba do XLSX: quem baixa os
     * dois formatos não deve receber recortes diferentes do mesmo dado.
     *
     * Data em ISO (`AAAA-MM-DD`) e não em 01/07/2026: é a única forma que o
     * Excel ordena e filtra sem depender da configuração regional de quem
     * abriu o arquivo.
     */
    const COLUNAS = [
        ['Código',                  (p) => codigo(p)],
        ['Aberto em',               (p) => dataIso(p.criadoEm)],
        ['Situação',                (p) => situacao(p)],
        ['Rubrica',                 (p) => rotuloRubrica(p.rubrica)],
        ['Item',                    (p) => txt(p.item)],
        ['Exercício',               (p) => txt(p.ano)],
        ['Valor pedido',            (p) => totalDoPedido(p)],
        ['Instituição',             (p) => txt(p.ies)],
        ['Tema',                    (p) => txt(p.tema)],
        ['Projeto',                 (p, ctx) => nomeProjeto(p, ctx)],
        ['Envelope',                (p) => NIVEL[txt(p.nivel)] || txt(p.nivel)],
        ['Natureza da despesa',     (p) => txt(p.natureza_despesa)],
        ['Beneficiário',            (p) => txt(p.beneficiario)],
        ['E-mail do beneficiário',  (p) => txt(p.beneficiario_email)],
        ['Vínculo',                 (p) => txt(p.beneficiario_vinculo)],
        ['País',                    (p) => txt(p.destino_pais)],
        ['Cidade',                  (p) => txt(p.destino_cidade)],
        ['UF',                      (p) => txt(p.destino_uf)],
        ['Ida',                     (p) => txt(p.data_ida)],
        ['Volta',                   (p) => txt(p.data_volta)],
        ['Início da bolsa',         (p) => txt(p.data_inicio)],
        ['Meses',                   (p) => (p.meses === undefined ? '' : p.meses)],
        ['Participantes',           (p) => (p.participantes === undefined ? '' : p.participantes)],
        ['Câmbio',                  (p) => (p.cambio === undefined ? '' : p.cambio)],
        ['Fonte do câmbio',         (p) => txt(p.cambio_fonte)],
        ['Descrição',               (p) => txt(p.descricao)],
        ['Observações',             (p) => txt(p.observacoes)],
        ['Motivo da devolução',     (p) => txt(p.motivoDevolucao || p.motivoRejeicao)],
        ['Aprovado por',            (p) => txt(p.aprovadoPor_nome)],
        ['Prazo da prestação',      (p) => txt(p.prazo_prestacao)],
        ['Documentos anexados',     (p) => arr(p.attachments).length],
        ['Documentos da prestação', (p) => arr(p.prestacao && p.prestacao.documentos).length],
    ];

    function linhasCsv(lista, ctx) {
        const linhas = [COLUNAS.map(c => c[0])];
        arr(lista).forEach(p => linhas.push(COLUNAS.map(c => c[1](p, ctx))));
        return linhas;
    }

    /**
     * As abas do XLSX.
     *
     * Uma linha por pedido não comporta o que o pedido tem: a conta tem N
     * parcelas, o formulário tem N campos, os anexos são N arquivos e o
     * histórico é N eventos. Achatar isso numa célula com separadores
     * devolveria um dado que ninguém filtra nem soma. Por isso cada lista vira
     * uma aba própria, e o `Código` é a coluna que costura todas de volta.
     */
    function abasXlsx(lista, ctx) {
        const itens = arr(lista);
        const abas = [{ nome: 'Pedidos', linhas: linhasCsv(itens, ctx) }];

        const conta = [['Código', 'Parcela', 'Detalhe', 'Valor']];
        const campos = [['Código', 'Campo', 'Valor']];
        const anexos = [['Código', 'Documento', 'Arquivo enviado', 'Situação', 'Motivo da recusa', 'Endereço']];
        const prest = [['Código', 'Documento', 'Arquivo enviado', 'Situação', 'Avaliado por', 'Endereço']];
        const trilha = [['Código', 'Quando', 'O que aconteceu', 'Quem', 'Detalhe']];

        itens.forEach(p => {
            const cod = codigo(p);
            const m = p.memoria_calculo;
            if (m && typeof m === 'object') {
                arr(m.linhas).filter(l => l && (l.rotulo || l.valor))
                    .forEach(l => conta.push([cod, txt(l.rotulo), txt(l.detalhe), Number(l.valor) || 0]));
                if (m.total) conta.push([cod, 'Total da conta', '', Number(m.total) || 0]);
            }
            arr(p.campos_valores).filter(c => c && typeof c.valor !== 'object')
                .forEach(c => campos.push([cod, rotuloCampo(c.nome),
                    typeof c.valor === 'number' ? c.valor : txt(c.valor)]));
            arr(p.attachments).filter(Boolean).forEach(a => anexos.push([
                cod, txt(a.label || a.name), txt(a.nome_original),
                SIT_DOC[txt(a.status)] || txt(a.status) || 'sem decisão registrada',
                txt(a.justificativaRejeicao), txt(a.url),
            ]));
            arr(p.prestacao && p.prestacao.documentos).filter(Boolean).forEach(d => prest.push([
                cod, txt(d.nome || d.name), txt(d.nome_original),
                SIT_DOC[txt(d.status)] || txt(d.status) || 'sem decisão registrada',
                txt(d.avaliado_nome), txt(d.url),
            ]));
            arr(p.historico).filter(Boolean).forEach(h => trilha.push([
                cod, dataHora(h.em), ACAO[txt(h.acao)] || rotuloCampo(h.acao),
                quemAgiu(h), txt(h.documento || h.motivo || h.observacao),
            ]));
        });

        // Aba com só o cabeçalho é aba vazia: some, para a planilha não
        // prometer uma lista que nenhum dos pedidos tem.
        [['Memória de cálculo', conta], ['Formulário', campos], ['Documentos', anexos],
         ['Prestação de contas', prest], ['Histórico', trilha]]
            .forEach(par => { if (par[1].length > 1) abas.push({ nome: par[0], linhas: par[1] }); });
        return abas;
    }

    /* ---------- Utilidades de saída ---------- */

    /**
     * Do mais antigo para o mais recente.
     *
     * O contrário da lista de Pedidos, que abre no que acabou de chegar. Aqui
     * o documento é histórico: quem arquiva e quem presta contas lê na ordem
     * em que as coisas aconteceram. Pedido sem `criadoEm` vai para o fim — não
     * some, que é o que um `orderBy` no servidor faria com ele.
     */
    function ordenar(lista) {
        return arr(lista).slice().sort((a, b) => {
            const ta = ms(a && a.criadoEm);
            const tb = ms(b && b.criadoEm);
            if (!ta && !tb) return 0;
            if (!ta) return 1;
            if (!tb) return -1;
            return ta - tb;
        });
    }

    /** `P00000007` -> `pedido-p00000007.pdf`. Rascunho cai no id do documento. */
    function nomeArquivo(p, ext) {
        const base = txt(p && p.id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        return 'pedido-' + (base || 'sem-codigo') + '.' + ext;
    }

    window.CGT_PEDIDO_DOSSIE = {
        html, capa, linhasCsv, abasXlsx, ordenar, nomeArquivo,
        // Expostos porque a tela que LISTA os pedidos precisa dizer o mesmo
        // que o dossiê diz. Dois vocabulários para o mesmo pedido, na mesma
        // página, é exatamente como as etiquetas divergem.
        codigo, situacao, totalDoPedido, rotuloRubrica, dataCurta, ms,
    };
})();
