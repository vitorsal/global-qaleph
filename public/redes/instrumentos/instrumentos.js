/* ============================================================
 * instrumentos.js — Instrumentos e comprovação (CAPES Global · teste)
 *
 * Termos assinados, documentos com prazo e atas de reunião. É a camada que
 * prova que a Rede existe formalmente: a data de assinatura do termo é o marco
 * dos prazos de 60 dias para início das atividades, e a ata da primeira
 * reunião do Comitê Gestor é o ÚNICO meio de comprovar esse início.
 *
 * Por isso a tela abre por prazo, não por lista: o que vence primeiro aparece
 * primeiro, e o que já venceu aparece em vermelho.
 * ============================================================ */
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

    /* ---------- Pendências com prazo ---------- */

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

        const primeira = (estado.dados.reunioes || []).find(r => r.primeira_reuniao);
        const alerta = !primeira
            ? '<div class="in-alerta"><i class="fi fi-rr-triangle-warning" aria-hidden="true"></i> '
              + 'Nenhuma reunião marcada como <code>primeira_reuniao</code>. A cópia dessa ata '
              + 'é a comprovação formal do início das atividades da Rede; sem ela a liberação '
              + 'de recursos pode ser suspensa.</div>'
            : '';

        if (!itens.length) {
            const cab = alerta + '<div class="tb-cab"><div class="tb-cab-tit">'
                + '<h3>Pendências com prazo</h3></div></div>';

            // Leitura que não aconteceu não é lista limpa. "Nenhuma pendência"
            // é notícia BOA, e dá-la a quem simplesmente não conseguiu ler é o
            // pior erro possível numa tela de prazo: a pessoa fecha tranquila
            // com um termo vencendo do outro lado.
            const cru = window.CGT.motivoDe('documentos') ? 'documentos'
                      : (window.CGT.motivoDe('termos') ? 'termos' : null);
            if (cru) {
                host.innerHTML = cab + '<div class="in-vazio"></div>';
                window.CGT.vazio(host.querySelector('.in-vazio'), cru,
                    'um documento ou termo com prazo');
                return;
            }

            // Os dois estados que o texto antigo tentava separar mostrando o
            // CAMINHO das coleções no Firestore — `redes/gaia/documentos` na
            // tela de quem usa. Isso é instrução de programador, e nem
            // respondia a pergunta: quem lê quer saber se pode ficar tranquilo.
            //
            // Quem responde é a contagem, que a tela já tem na mão.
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
                 + '<td><code>' + esc(i.onde) + '</code></td>'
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
              + '<thead><tr><th>O quê</th><th>Onde</th><th>Escopo</th>'
              + '<th>Prazo</th><th>Situação</th><th>Status</th></tr></thead>'
              + '<tbody>' + linhas + '</tbody></table></div>';
    }

    /* ---------- Blocos ---------- */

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
