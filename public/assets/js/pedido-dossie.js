
(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);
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
        return /^RASC-/.test(id) ? tr('(sem número — rascunho)') : id;
    }

    function mapaSituacao() {
        return {
            rascunho:         tr('Rascunho — não enviado'),
            enviado:          tr('Enviado — aguardando análise'),
            em_analise:       tr('Em análise pelo Comitê Administrativo'),
            aprovado:         tr('Aprovado'),
            devolvido:        tr('Devolvido para correção'),
            rejeitado:        tr('Rejeitado'),
            prest_pendente:   tr('Aprovado — prestação de contas pendente'),
            prest_em_analise: tr('Prestação de contas em análise'),
            prest_pendencia:  tr('Prestação de contas com pendência'),
            prest_aprovada:   tr('Prestação de contas aprovada'),
        };
    }

    function situacao(p) {
        const k = txt(p && p.status);
        return mapaSituacao()[k] || k || '—';
    }

    function rotuloRubrica(r) {
        return (window.CGT_PEDIDO_RUBRICAS || {})[txt(r)] || txt(r).replace(/_/g, ' ');
    }

    function rotuloCampo(n) {
        return txt(n).replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase());
    }

    function mapaNivel() {
        return {
            comite_gestor: tr('Comitê Gestor (institucional)'),
            tema: tr('Tema estratégico'),
            projeto: tr('Projeto'),
        };
    }

    function mapaSitDoc() {
        return {
            pendente:  tr('aguardando decisão'),
            aprovado:  tr('aprovado'),
            rejeitado: tr('recusado'),
        };
    }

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
            + '<h1>' + esc(txt(p.item) || rotuloRubrica(p.rubrica) || tr('Pedido de gasto')) + '</h1>'
            + '<p class="pd-cab-sub">' + esc(onde) + ' · ' + esc(fmtMoeda(totalDoPedido(p))) + '</p>'
            + '<p class="pd-cab-meta">' + esc(tr('Aberto em %{data}', { data: dataHora(p.criadoEm) }))
              + (p.ano ? ' · ' + esc(tr('exercício %{ano}', { ano: txt(p.ano) })) : '')
              + ' · ' + esc(tr('rubrica %{rubrica}', { rubrica: rotuloRubrica(p.rubrica) })) + '</p>'
            + '</header>';
    }

    function identificacao(p, ctx) {
        const niveis = mapaNivel();
        return secao(tr('Identificação'), pares([
            [tr('Solicitante'), txt(p.clientName)],
            [tr('E-mail do solicitante'), txt(p.clientContact)],
            [tr('Beneficiário'), txt(p.beneficiario)],
            [tr('E-mail do beneficiário'), txt(p.beneficiario_email)],
            [tr('Vínculo do beneficiário'), rotuloCampo(p.beneficiario_vinculo)],
            [tr('Instituição'), txt(p.ies)],
            [tr('Tema estratégico'), txt(p.tema)],
            [tr('Projeto'), nomeProjeto(p, ctx)],
            [tr('Envelope orçamentário'), niveis[txt(p.nivel)] || rotuloCampo(p.nivel)],
        ]));
    }

    function oQueFoiPedido(p) {
        const corpo = pares([
            [tr('Rubrica'), rotuloRubrica(p.rubrica)],
            [tr('Item do edital'), txt(p.item)],
            [tr('Exercício'), txt(p.ano)],
            [tr('Natureza da despesa'), rotuloCampo(p.natureza_despesa)],
            [tr('Valor total'), fmtMoeda(totalDoPedido(p))],
        ]) + (p.descricao
            ? '<div class="pd-prosa"><h3>' + esc(tr('Descrição')) + '</h3><p>' + esc(txt(p.descricao)) + '</p></div>' : '')
          + (p.observacoes
            ? '<div class="pd-prosa"><h3>' + esc(tr('Observações')) + '</h3><p>' + esc(txt(p.observacoes)) + '</p></div>' : '');
        return secao(tr('O que foi pedido'), corpo);
    }

    function destino(p) {
        return secao(tr('Destino e período'), pares([
            [tr('País'), txt(p.destino_pais)],
            [tr('Cidade'), txt(p.destino_cidade)],
            [tr('UF'), txt(p.destino_uf)],
            [tr('Ida'), dataBR(p.data_ida)],
            [tr('Volta'), dataBR(p.data_volta)],
            [tr('Início'), dataBR(p.data_inicio)],
            [tr('Duração (meses)'), p.meses ? txt(p.meses) : ''],
            [tr('Participantes'), p.participantes ? txt(p.participantes) : ''],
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
                    saida = v ? tr('sim') : tr('não');
                } else {
                    saida = dataBR(v);
                }
                return [rotuloCampo(c.nome), saida];
            })
            .filter(l => l[1] !== '');
        return secao(tr('Formulário preenchido'), tabela([tr('Campo'), tr('Valor')], linhas, 'pd-tabela-campos'));
    }

    function memoria(p) {
        const m = p && p.memoria_calculo;
        if (!m || typeof m !== 'object') return '';
        const linhas = arr(m.linhas).filter(l => l && (l.rotulo || l.valor));
        if (!linhas.length) return '';

        const corpo = linhas.map(l => [txt(l.rotulo), txt(l.detalhe), fmtMoeda(l.valor)]);
        const pessoas = Number(p.participantes) || 1;
        if (pessoas > 1 && m.por_pessoa) {
            corpo.push([tr('Por pessoa'), '', fmtMoeda(m.por_pessoa)]);
            corpo.push([tr('%{n} pessoas', { n: pessoas }), '', fmtMoeda(m.total)]);
        } else if (m.total) {
            corpo.push([tr('Total da conta'), '', fmtMoeda(m.total)]);
        }

        let html = tabela([tr('Parcela'), tr('Detalhe'), tr('Valor')], corpo, 'pd-tabela-num');

        const cambio = Number(m.cambio) || Number(p.cambio) || 0;
        if (cambio) {
            const taxa = cambio.toLocaleString('pt-BR',
                { minimumFractionDigits: 4, maximumFractionDigits: 4 });
            const fonte = txt(m.cambio_fonte || p.cambio_fonte);
            const dia = txt(m.cambio_data || p.cambio_data);
            const origemTxt = fonte === 'ptax'
                ? (dia
                    ? tr('cotação de fechamento do Banco Central em %{data}.', { data: esc(dataBR(dia)) })
                    : tr('cotação de fechamento do Banco Central.'))
                : (fonte === 'edital'
                    ? tr('premissa do edital, e não a taxa do dia.')
                    : tr('origem não registrada — pedido montado antes de o sistema gravar a procedência.'));
            html += '<p class="pd-nota">' + tr('Convertido a <strong>R$ %{taxa}</strong> por dólar — %{origem}', { taxa: esc(taxa), origem: origemTxt }) + '</p>';
        }
        return secao(tr('Memória de cálculo'), html);
    }

    function norma(p) {
        const cat = window.CGT_PEDIDO_CATALOGO;
        if (!cat) return '';
        const it = cat.achar(txt(p.rubrica), p);
        if (!it) return '';

        const linha = (rot, v) => v
            ? '<div class="pd-prosa"><h3>' + esc(rot) + '</h3><p>' + esc(v) + '</p></div>' : '';
        let html = linha(tr('Quem pode receber'), it.quem)
                 + linha(tr('O que paga'), it.paga)
                 + linha(tr('Valor'), it.valor)
                 + linha(tr('Prazo'), it.prazo)
                 + linha(tr('Atenção'), it.alerta);

        const exigidos = arr(it.docs);
        if (exigidos.length) {
            const anexados = arr(p.attachments).map(a => norm((a && (a.label || a.name)) || ''));
            html += '<h3 class="pd-h3">' + esc(tr('Documentos que o edital exige')) + '</h3><ul class="pd-lista">'
                + exigidos.map(d => {
                    const veio = anexados.some(a => a.includes(norm(d).slice(0, 24)));
                    return '<li>' + esc(veio ? tr('[anexado]') : tr('[não localizado]')) + ' ' + esc(d) + '</li>';
                }).join('')
                + '</ul><p class="pd-nota">' + esc(tr('A conferência é pelo rótulo do anexo, não pelo conteúdo do arquivo.')) + '</p>';
        }
        if (!html) return '';
        return secao(tr('A norma deste item'), html
            + '<p class="pd-nota">' + esc(tr('Texto do catálogo do edital na data desta emissão. Uma retificação posterior ao pedido muda o que se lê aqui, e não o que valia quando ele foi feito.')) + '</p>');
    }

    function obrigacoes(p) {
        const lista = arr(p.obrigacoes).map(txt).filter(Boolean);
        if (!lista.length) return '';
        return secao(tr('Obrigações do beneficiário'),
            '<ul class="pd-lista">' + lista.map(o => '<li>' + esc(o) + '</li>').join('') + '</ul>'
            + '<p class="pd-nota">' + esc(tr('Copiadas do item do edital no momento do envio: é esta redação, e não a de hoje, que vale para este pedido.')) + '</p>');
    }

    function docs(titulo, lista, campoNome) {
        const itens = arr(lista).filter(Boolean);
        if (!itens.length) return '';
        const sitDocs = mapaSitDoc();
        return secao(titulo, '<table class="pd-tabela"><thead><tr>'
            + '<th>' + esc(tr('Documento')) + '</th><th>' + esc(tr('Arquivo enviado')) + '</th><th>' + esc(tr('Situação')) + '</th><th>' + esc(tr('Motivo da recusa')) + '</th>'
            + '</tr></thead><tbody>'
            + itens.map(d => {
                const isStr = typeof d === 'string';
                const idArq = isStr ? d : (d.id || d.arquivo_id || d.arquivo);
                const urlArq = (!isStr && d.url) || (idArq ? '/api/files/' + idArq : '');
                const nome = isStr ? idArq : txt(d[campoNome] || d.label || d.name || idArq);
                const sit = (!isStr && (sitDocs[txt(d.status)] || txt(d.status))) || tr('sem decisão registrada');
                const quem = isStr ? '' : txt(d.avaliado_nome);
                const rot = urlArq
                    ? '<a href="' + esc(urlArq) + '">' + esc(nome) + '</a>'
                    : esc(nome);
                return '<tr><td>' + rot + '</td><td>' + esc(isStr ? idArq : txt(d.nome_original || idArq)) + '</td>'
                     + '<td>' + esc(sit + (quem ? ' ' + tr('(por %{nome})', { nome: quem }) : '')) + '</td>'
                     + '<td>' + esc(isStr ? '' : txt(d.justificativaRejeicao)) + '</td></tr>';
            }).join('')
            + '</tbody></table>');
    }

    function prestacao(p) {
        const pr = (p && p.prestacao) || {};
        const sitDocs = mapaSitDoc();
        const resumo = pares([
            [tr('Prazo de entrega'), dataBR(p.prazo_prestacao)],
            [tr('Entregue em'), pr.enviado_em ? dataHora(pr.enviado_em) : ''],
            [tr('Situação da entrega'), sitDocs[txt(pr.status)] || rotuloCampo(pr.status)],
        ]);
        return (resumo ? secao(tr('Prestação de contas'), resumo) : '')
            + docs(tr('Documentos da prestação de contas'), pr.documentos, 'nome');
    }

    function decisao(p) {
        const motivo = txt(p.motivoDevolucao || p.motivoRejeicao);
        return secao(tr('Decisão'), pares([
            [tr('Aprovado por'), txt(p.aprovadoPor_nome)],
            [tr('Última gravação'), p.atualizadoEm ? dataHora(p.atualizadoEm) : ''],
            [txt(p.status) === 'rejeitado' ? tr('Motivo da rejeição') : tr('Motivo da devolução'), motivo],
        ]));
    }

    function mapaAcao() {
        return {
            pedido_enviado: tr('Pedido enviado'),
            pedido_reenviado: tr('Pedido corrigido e reenviado'),
            enviado: tr('Pedido enviado'),
            rascunho_criado: tr('Rascunho criado'),
            rascunho_salvo: tr('Rascunho salvo'),
            formulario_preenchido: tr('Formulário preenchido'),
            pedido_aprovado: tr('Pedido aprovado'),
            pedido_devolvido: tr('Pedido devolvido'),
            pedido_rejeitado: tr('Pedido rejeitado'),
            prestacao_enviada: tr('Prestação de contas enviada'),
            doc_pedido_aprovado: tr('Documento do pedido aprovado'),
            doc_pedido_rejeitado: tr('Documento do pedido rejeitado'),
            doc_pedido_avaliacao_desfeita: tr('Avaliação de documento desfeita'),
            doc_aprovado: tr('Documento de prestação aprovado'),
            doc_rejeitado: tr('Documento de prestação recusado'),
        };
    }

    function quemAgiu(h) {
        const nome = txt(h && (h.por_nome || h.por)).trim();

        return !nome || nome === 'teste' ? '' : nome;
    }

    function historico(p) {
        const acoes = mapaAcao();
        const linhas = arr(p.historico).filter(Boolean).map(h => [
            dataHora(h.em),
            acoes[txt(h.acao)] || rotuloCampo(h.acao),
            quemAgiu(h),
            txt(h.documento || h.motivo || h.observacao),
        ]);
        return secao(tr('Histórico'), tabela([tr('Quando'), tr('O que aconteceu'), tr('Quem'), tr('Detalhe')], linhas));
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
            + docs(tr('Documentos do pedido'), p.attachments, 'label')
            + decisao(p)
            + prestacao(p)
            + historico(p)
            + '<footer class="pd-rodape">' + esc(codigo(p))
              + ' · ' + esc(tr('emitido pelo sistema da rede em %{data}. Reproduz o que está gravado no sistema; não substitui a submissão pelo Sistema Global da CAPES.', { data: dataHora(new Date()) }))
              + '</footer>'
            + '</article>';
    }

    function capa(lista, ctx) {
        const itens = arr(lista);
        const rede = (ctx && ctx.rede) || {};
        const pessoa = (ctx && ctx.pessoa) || {};
        const total = itens.reduce((s, p) => s + totalDoPedido(p), 0);
        const datas = itens.map(p => ms(p && p.criadoEm)).filter(Boolean).sort((a, b) => a - b);
        const periodo = datas.length
            ? tr('%{inicio} a %{fim}', {
                inicio: new Date(datas[0]).toLocaleDateString('pt-BR'),
                fim: new Date(datas[datas.length - 1]).toLocaleDateString('pt-BR'),
              })
            : '—';

        const porSituacao = new Map();
        itens.forEach(p => {
            const k = situacao(p);
            porSituacao.set(k, (porSituacao.get(k) || 0) + 1);
        });

        return '<article class="pd-doc pd-capa">'
            + '<header class="pd-cab">'
              + '<div class="pd-cab-linha"><span class="pd-codigo">' + esc(tr('Relatório de pedidos')) + '</span></div>'
              + '<h1>' + esc(txt(pessoa.nome) || tr('Meus pedidos')) + '</h1>'
              + '<p class="pd-cab-sub">' + esc(txt(rede.nome) || tr('rede %{nome}', { nome: window.CGT.REDE || '—' })) + '</p>'
              + '<p class="pd-cab-meta">' + esc(tr('Emitido em %{data}', { data: dataHora(new Date()) })) + '</p>'
            + '</header>'
            + secao(tr('O que este documento reúne'), pares([
                [tr('Solicitante'), txt(pessoa.nome)],
                [tr('E-mail'), txt(pessoa.email)],
                [tr('Pedidos'), String(itens.length)],
                [tr('Período de abertura'), periodo],
                [tr('Soma dos valores pedidos'), fmtMoeda(total)],
            ]) + '<p class="pd-nota">' + esc(tr('Os pedidos vêm na ordem em que foram abertos, do mais antigo para o mais recente. A soma é do que foi PEDIDO, e não do que foi pago: pedido devolvido, rejeitado ou ainda em análise entra nela do mesmo jeito.')) + '</p>')
            + secao(tr('Por situação'), tabela([tr('Situação'), tr('Pedidos')],
                [...porSituacao.entries()].map(par => [par[0], String(par[1])])))
            + secao(tr('Sumário'), tabela(['#', tr('Código'), tr('Aberto em'), tr('Item'), tr('Valor'), tr('Situação')],
                itens.map((p, i) => [String(i + 1), codigo(p), dataCurta(p.criadoEm),
                                     txt(p.item) || rotuloRubrica(p.rubrica),
                                     fmtMoeda(totalDoPedido(p)), situacao(p)])))
            + '</article>';
    }

    function colunasExport() {
        const niveis = mapaNivel();
        return [
            [tr('Código'),                  (p) => codigo(p)],
            [tr('Aberto em'),               (p) => dataIso(p.criadoEm)],
            [tr('Situação'),                (p) => situacao(p)],
            [tr('Rubrica'),                 (p) => rotuloRubrica(p.rubrica)],
            [tr('Item'),                    (p) => txt(p.item)],
            [tr('Exercício'),               (p) => txt(p.ano)],
            [tr('Valor pedido'),            (p) => totalDoPedido(p)],
            [tr('Instituição'),             (p) => txt(p.ies)],
            [tr('Tema'),                    (p) => txt(p.tema)],
            [tr('Projeto'),                 (p, ctx) => nomeProjeto(p, ctx)],
            [tr('Envelope'),                (p) => niveis[txt(p.nivel)] || txt(p.nivel)],
            [tr('Natureza da despesa'),     (p) => txt(p.natureza_despesa)],
            [tr('Beneficiário'),            (p) => txt(p.beneficiario)],
            [tr('E-mail do beneficiário'),  (p) => txt(p.beneficiario_email)],
            [tr('Vínculo'),                 (p) => txt(p.beneficiario_vinculo)],
            [tr('País'),                    (p) => txt(p.destino_pais)],
            [tr('Cidade'),                  (p) => txt(p.destino_cidade)],
            [tr('UF'),                      (p) => txt(p.destino_uf)],
            [tr('Ida'),                     (p) => txt(p.data_ida)],
            [tr('Volta'),                   (p) => txt(p.data_volta)],
            [tr('Início da bolsa'),         (p) => txt(p.data_inicio)],
            [tr('Meses'),                   (p) => (p.meses === undefined ? '' : p.meses)],
            [tr('Participantes'),           (p) => (p.participantes === undefined ? '' : p.participantes)],
            [tr('Câmbio'),                  (p) => (p.cambio === undefined ? '' : p.cambio)],
            [tr('Fonte do câmbio'),         (p) => txt(p.cambio_fonte)],
            [tr('Descrição'),               (p) => txt(p.descricao)],
            [tr('Observações'),             (p) => txt(p.observacoes)],
            [tr('Motivo da devolução'),     (p) => txt(p.motivoDevolucao || p.motivoRejeicao)],
            [tr('Aprovado por'),            (p) => txt(p.aprovadoPor_nome)],
            [tr('Prazo da prestação'),      (p) => txt(p.prazo_prestacao)],
            [tr('Documentos anexados'),     (p) => arr(p.attachments).length],
            [tr('Documentos da prestação'), (p) => arr(p.prestacao && p.prestacao.documentos).length],
        ];
    }

    function linhasCsv(lista, ctx) {
        const cols = colunasExport();
        const linhas = [cols.map(c => c[0])];
        arr(lista).forEach(p => linhas.push(cols.map(c => c[1](p, ctx))));
        return linhas;
    }

    function abasXlsx(lista, ctx) {
        const itens = arr(lista);
        const abas = [{ nome: tr('Pedidos'), linhas: linhasCsv(itens, ctx) }];
        const sitDocs = mapaSitDoc();
        const acoes = mapaAcao();

        const conta = [[tr('Código'), tr('Parcela'), tr('Detalhe'), tr('Valor')]];
        const campos = [[tr('Código'), tr('Campo'), tr('Valor')]];
        const anexos = [[tr('Código'), tr('Documento'), tr('Arquivo enviado'), tr('Situação'), tr('Motivo da recusa'), tr('Endereço')]];
        const prest = [[tr('Código'), tr('Documento'), tr('Arquivo enviado'), tr('Situação'), tr('Avaliado por'), tr('Endereço')]];
        const trilha = [[tr('Código'), tr('Quando'), tr('O que aconteceu'), tr('Quem'), tr('Detalhe')]];

        itens.forEach(p => {
            const cod = codigo(p);
            const m = p.memoria_calculo;
            if (m && typeof m === 'object') {
                arr(m.linhas).filter(l => l && (l.rotulo || l.valor))
                    .forEach(l => conta.push([cod, txt(l.rotulo), txt(l.detalhe), Number(l.valor) || 0]));
                if (m.total) conta.push([cod, tr('Total da conta'), '', Number(m.total) || 0]);
            }
            arr(p.campos_valores).filter(c => c && typeof c.valor !== 'object')
                .forEach(c => campos.push([cod, rotuloCampo(c.nome),
                    typeof c.valor === 'number' ? c.valor : txt(c.valor)]));
            arr(p.attachments).filter(Boolean).forEach(a => anexos.push([
                cod, txt(a.label || a.name), txt(a.nome_original),
                sitDocs[txt(a.status)] || txt(a.status) || tr('sem decisão registrada'),
                txt(a.justificativaRejeicao), txt(a.url),
            ]));
            arr(p.prestacao && p.prestacao.documentos).filter(Boolean).forEach(d => prest.push([
                cod, txt(d.nome || d.name), txt(d.nome_original),
                sitDocs[txt(d.status)] || txt(d.status) || tr('sem decisão registrada'),
                txt(d.avaliado_nome), txt(d.url),
            ]));
            arr(p.historico).filter(Boolean).forEach(h => trilha.push([
                cod, dataHora(h.em), acoes[txt(h.acao)] || rotuloCampo(h.acao),
                quemAgiu(h), txt(h.documento || h.motivo || h.observacao),
            ]));
        });

        [[tr('Memória de cálculo'), conta], [tr('Formulário'), campos], [tr('Documentos'), anexos],
         [tr('Prestação de contas'), prest], [tr('Histórico'), trilha]]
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
