
(() => {
    'use strict';

    const { carregar, esc, carregando } = window.CGT;

    const COLECOES = ['termos', 'documentos', 'reunioes'];
    const estado = { dados: {}, sessao: null };

    function paraData(v) {
        if (!v) return null;
        if (v && typeof v.toDate === 'function') return v.toDate();
        const m = String(v).match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
        if (!m) return null;
        return new Date(Date.UTC(+m[1], +m[2] - 1, +(m[3] || 1)));
    }

    function diasAte(d) {
        return d ? Math.round((d.getTime() - Date.now()) / 86400000) : null;
    }

    const DIAS_PARA_INICIAR = 60;

    function prazoDoInicio() {
        const termo = (estado.dados.termos || [])
            .filter(t => (t.tipo === 'outorga_rede' || t.tipo === 'adesao_coordenadora') && paraData(t.data_assinatura))
            .sort((a, b) => paraData(a.data_assinatura) - paraData(b.data_assinatura))[0];

        if (!termo) return { estado: 'sem_termo' };

        const assinatura = paraData(termo.data_assinatura);
        const limite = new Date(assinatura.getTime() + DIAS_PARA_INICIAR * 86400000);

        const ata = (estado.dados.reunioes || []).find(r =>
            r && (r.primeira_reuniao || !r.instancia || r.instancia === 'comite_gestor'));
        const envio = ata ? paraData(ata.data_envio_capes || ata.data) : null;

        if (envio) return { estado: 'comprovado', assinatura, limite, envio, dentro: envio <= limite };
        if (ata)   return { estado: 'ata_sem_envio', assinatura, limite, dias: diasAte(limite) };
        return { estado: 'sem_ata', assinatura, limite, dias: diasAte(limite) };
    }

    const ONDE = { termos: 'Termo assinado', documentos: 'Documento comprobatório' };

    function dataBR(d) {
        return d ? d.toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '';
    }

    function avisoDoInicio() {
        const p = prazoDoInicio();
        const caixa = (classe, icone, txt) =>
            '<div class="in-alerta ' + classe + '">'
            + '<i class="fi ' + icone + '" aria-hidden="true"></i> ' + txt + '</div>';

        if (p.estado === 'sem_termo') {

            return caixa('in-alerta--nota', 'fi-rr-info',
                'O prazo de 60 dias para iniciar as atividades começa a contar da '
                + 'assinatura do <strong>Termo de Outorga da Rede</strong>. Ele ainda '
                + 'não foi registrado aqui.');
        }

        const ate = dataBR(p.limite);

        if (p.estado === 'comprovado') {
            return p.dentro
                ? caixa('in-alerta--ok', 'fi-rr-check',
                    'Início das atividades comprovado: a ata da primeira reunião do '
                    + 'Comitê Gestor foi enviada em ' + esc(dataBR(p.envio))
                    + ', dentro do prazo de ' + esc(ate) + '.')
                : caixa('in-alerta--aviso', 'fi-rr-triangle-warning',
                    'A ata da primeira reunião do Comitê Gestor foi enviada em '
                    + esc(dataBR(p.envio)) + ', <strong>depois</strong> do prazo de '
                    + esc(ate) + '.');
        }

        const oQueFalta = p.estado === 'ata_sem_envio'
            ? 'A primeira reunião do Comitê Gestor está registrada, mas a cópia da '
              + 'ata ainda <strong>não foi enviada</strong> à CAPES'
            : 'A primeira reunião do Comitê Gestor ainda não foi registrada';

        if (p.dias !== null && p.dias < 0) {
            return caixa('in-alerta--vencido', 'fi-rr-triangle-warning',
                oQueFalta + '. O prazo venceu em ' + esc(ate) + ', há '
                + Math.abs(p.dias) + (Math.abs(p.dias) === 1 ? ' dia' : ' dias')
                + '. <strong>A liberação dos recursos pode ser suspensa</strong> '
                + '(Edital 13/2025, item 25.3).');
        }

        return caixa('in-alerta--aviso', 'fi-rr-triangle-warning',
            oQueFalta + '. É a comprovação formal do início das atividades da Rede, '
            + 'e o prazo vence em ' + esc(ate) + ' — '
            + (p.dias === 0 ? 'hoje' : 'faltam ' + p.dias + (p.dias === 1 ? ' dia' : ' dias'))
            + '. Sem o envio, a liberação dos recursos pode ser suspensa '
            + '(Edital 13/2025, item 25.3).');
    }

    const ENTREGUE = ['enviado', 'aceito', 'assinado', 'vigente', 'aprovado'];

    function pendencias() {
        const itens = [];
        (estado.dados.documentos || []).forEach(d => {
            if (ENTREGUE.indexOf(d.status) >= 0) return;
            itens.push({
                o_que: d.tipo || d.id, onde: 'documentos',
                escopo: d.escopo || '—', prazo: paraData(d.prazo), status: d.status || 'pendente',
            });
        });
        (estado.dados.termos || []).forEach(t => {
            if (ENTREGUE.indexOf(t.status) >= 0) return;
            itens.push({
                o_que: t.tipo || t.id, onde: 'termos',
                escopo: t.parte_id || '—', prazo: paraData(t.vigencia_fim), status: t.status || 'pendente',
            });
        });
        return itens.sort((a, b) =>
            (a.prazo ? a.prazo.getTime() : Infinity) - (b.prazo ? b.prazo.getTime() : Infinity));
    }

    function renderPendencias() {
        const host = document.getElementById('in-pendencias');
        if (!host) return;
        const itens = pendencias();

        const alerta = avisoDoInicio();

        if (!itens.length) {
            const cab = alerta + '<div class="tb-cab"><div class="tb-cab-tit">'
                + '<h3>Pendências com prazo</h3></div></div>';

            const cru = window.CGT.motivoDe('documentos') ? 'documentos'
                      : (window.CGT.motivoDe('termos') ? 'termos' : null);
            if (cru) {
                host.innerHTML = cab + '<div class="in-vazio"></div>';
                window.CGT.vazio(host.querySelector('.in-vazio'), cru,
                    'um documento ou termo com prazo');
                return;
            }

            const nada = !(estado.dados.documentos || []).length
                      && !(estado.dados.termos || []).length;
            host.innerHTML = cab
                + '<p class="cgt-sem-registro"><i class="fi fi-rr-file" aria-hidden="true"></i>'
                + '<span>' + (nada
                    ? 'Nenhum instrumento cadastrado ainda — os termos e documentos '
                      + 'da Rede entram aqui, e é o prazo deles que esta lista vigia.'
                    : 'Nenhuma pendência: todo instrumento cadastrado está entregue.')
                + '</span></p>';
            return;
        }

        const linhas = itens.map(i => {
            const d = diasAte(i.prazo);
            const classe = d === null ? 'neutro' : d < 0 ? 'danger' : d <= 30 ? 'alerta' : 'ok';
            const texto = d === null ? 'sem prazo'
                        : d < 0 ? `vencido há ${-d} d` : `em ${d} d`;
            return '<tr>'
                 + '<td><strong>' + esc(window.CGT_TABELA.rotulo(i.o_que)) + '</strong></td>'
                 + '<td>' + esc(ONDE[i.onde] || i.onde) + '</td>'
                 + '<td>' + esc(i.escopo) + '</td>'
                 + '<td>' + esc(window.CGT_TABELA.fmtData(i.prazo
                     ? i.prazo.toISOString().slice(0, 10) : '')) + '</td>'
                 + '<td><span class="tb-badge tb-' + classe + '">' + esc(texto) + '</span></td>'
                 + '<td>' + esc(window.CGT_TABELA.rotulo(i.status)) + '</td>'
                 + '</tr>';
        }).join('');

        host.innerHTML = alerta
            + '<div class="tb-cab"><div class="tb-cab-tit">'
              + '<h3>Pendências com prazo</h3>'
              + '<span class="tb-contagem">' + itens.length + ' em aberto</span>'
            + '</div></div>'
            + '<div class="tb-wrap"><table class="tb-tabela">'
              + '<thead><tr><th>O quê</th><th>Natureza</th><th>Escopo</th>'
              + '<th>Prazo</th><th>Situação</th><th>Status</th></tr></thead>'
              + '<tbody>' + linhas + '</tbody></table></div>';
    }

    const BLOCOS = [
        {
            colecao: 'termos', titulo: 'Termos assinados',
            vazioDica: 'um instrumento jurídico assinado (Anexos VIII a XII)',
            colunas: [
                { campo: 'tipo', label: 'Tipo', tipo: 'badge' },
                { campo: 'parte_tipo', label: 'Parte', tipo: 'badge' },
                { campo: 'parte_id', label: 'Quem' },
                { campo: 'numero_processo', label: 'Processo' },
                { campo: 'data_assinatura', label: 'Assinatura', tipo: 'data' },
                { campo: 'vigencia_fim', label: 'Vigência até', tipo: 'data' },
                { campo: 'status', label: 'Status', tipo: 'badge' },
                { campo: 'arquivo_assinado', label: 'PDF', tipo: 'link' },
            ],
        },
        {
            colecao: 'documentos', titulo: 'Documentos comprobatórios',
            vazioDica: 'um comprovante por entrega, com o prazo dela',
            colunas: [
                { campo: 'tipo', label: 'Tipo', tipo: 'badge' },
                { campo: 'escopo', label: 'Escopo', tipo: 'badge' },
                { campo: 'etapa', label: 'Etapa', tipo: 'badge' },
                { campo: 'obrigatorio_para', label: 'Obrigatório para' },
                { campo: 'prazo', label: 'Prazo', tipo: 'data' },
                { campo: 'data_envio', label: 'Envio', tipo: 'data' },
                { campo: 'status', label: 'Status', tipo: 'badge' },
                { campo: 'arquivo', label: 'Arquivo', tipo: 'link' },
            ],
        },
        {
            colecao: 'reunioes', titulo: 'Reuniões das instâncias',
            vazioDica: 'uma reunião registrada, com a ata dela',
            colunas: [
                { campo: 'instancia', label: 'Instância', tipo: 'badge' },
                { campo: 'data', label: 'Data', tipo: 'data' },
                { campo: 'primeira_reuniao', label: 'Primeira', tipo: 'sim_nao' },
                { campo: 'pauta', label: 'Pauta' },
                { campo: 'deliberacoes', label: 'Deliberações' },
                { campo: 'arquivo_ata', label: 'Ata', tipo: 'link' },
                { campo: 'data_envio_capes', label: 'Enviada', tipo: 'data' },
            ],
        },
    ];

    function renderBlocos() {
        const host = document.getElementById('in-blocos');
        if (!host) return;
        host.innerHTML = '';
        BLOCOS.forEach((b, i) => {
            const sec = document.createElement('section');
            sec.className = 'dm-bloco';
            sec.id = 'in-bloco-' + i;
            host.appendChild(sec);
            window.CGT_TABELA.render(sec, Object.assign({}, b, {
                docs: estado.dados[b.colecao] || [],
                sessao: estado.sessao,
                aoSalvar: iniciar,
            }));
        });
    }

    async function iniciar() {
        carregando(document.getElementById('in-pendencias'), 'Carregando…');
        estado.sessao = await window.CGT.sessao();
        const res = await Promise.all(COLECOES.map(c => carregar(c).catch(() => [])));
        COLECOES.forEach((c, i) => { estado.dados[c] = res[i] || []; });
        renderPendencias();
        renderBlocos();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
