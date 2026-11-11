
(() => {
    'use strict';

    const esc = (s) => window.CGT.esc(s);
    const fmtMoeda = (v) => window.CGT.fmtMoeda(v);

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

    function dataIso(v) {
        const t = ms(v);
        if (!t) return '';
        const d = new Date(t);
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')
             + '-' + String(d.getDate()).padStart(2, '0');
    }

    function dataBR(v) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(txt(v).trim());
        return m ? m[3] + '/' + m[2] + '/' + m[1] : txt(v);
    }

    function codigo(p) {
        const id = (p && p.id) || '';
        return /^RASC-/.test(id) ? '(sem número — rascunho)' : id;
    }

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

    function rotuloRubrica(r) {
        return (window.CGT_PEDIDO_RUBRICAS || {})[txt(r)] || txt(r).replace(/_/g, ' ');
    }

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

    function nomeProjeto(p, ctx) {
        const id = txt(p && p.projeto_id);
        if (!id) return '';
        const hit = arr(ctx && ctx.projetos).find(x => x && x.id === id);
        const nome = hit && (hit.titulo || hit.nome);
        return nome ? txt(nome) : id;
    }

    function secao(titulo, corpo) {
        if (!corpo) return '';
        return '<section class="pd-secao"><h2>' + esc(titulo) + '</h2>' + corpo + '</section>';
    }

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

    function obrigacoes(p) {
        const lista = arr(p.obrigacoes).map(txt).filter(Boolean);
        if (!lista.length) return '';
        return secao('Obrigações do beneficiário',
            '<ul class="pd-lista">' + lista.map(o => '<li>' + esc(o) + '</li>').join('') + '</ul>'
            + '<p class="pd-nota">Copiadas do item do edital no momento do envio: é esta redação, '
            + 'e não a de hoje, que vale para este pedido.</p>');
    }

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

    function quemAgiu(h) {
        const nome = txt(h && (h.por_nome || h.por)).trim();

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

        [['Memória de cálculo', conta], ['Formulário', campos], ['Documentos', anexos],
         ['Prestação de contas', prest], ['Histórico', trilha]]
            .forEach(par => { if (par[1].length > 1) abas.push({ nome: par[0], linhas: par[1] }); });
        return abas;
    }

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

    function nomeArquivo(p, ext) {
        const base = txt(p && p.id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        return 'pedido-' + (base || 'sem-codigo') + '.' + ext;
    }

    window.CGT_PEDIDO_DOSSIE = {
        html, capa, linhasCsv, abasXlsx, ordenar, nomeArquivo,

        codigo, situacao, totalDoPedido, rotuloRubrica, dataCurta, ms,
    };
})();
