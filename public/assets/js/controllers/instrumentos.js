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

    /* ---------- A regra 25.3: 60 dias para iniciar ---------- */

    /**
     * O prazo que da razao de existir a esta tela — e que ela nao calculava.
     *
     * Edital 13/2025, item 25.3, com todas as letras:
     *
     *   "O prazo de inicio das atividades da Rede e' de ate 60 (sessenta) dias,
     *    a contar da data de assinatura e envio do Termo de Outorga pelo Comite
     *    Gestor, cuja comprovacao se dara' pelo envio de copia da ata da
     *    primeira reuniao do Comite Gestor. Caso nao ocorra o envio, a
     *    liberacao dos recursos podera' ser suspensa."
     *
     * O cabecalho deste arquivo ja dizia que a data de assinatura e' o marco
     * desse prazo. Nada no sistema o contava: a tela vigiava a vigencia dos
     * termos e ignorava o unico relogio que pode suspender o dinheiro.
     *
     * Tres precisoes que o texto do edital exige e que a versao anterior nao
     * fazia:
     *
     *   o marco e' o Termo de Outorga DA REDE (`outorga_rede`), e nao um termo
     *   qualquer — adesao de IES e outorga de bolsista tem outro papel;
     *
     *   a comprovacao e' o ENVIO da copia, e nao a reuniao ter acontecido. Uma
     *   ata guardada na gaveta nao comprova nada, e a tela dava por resolvido
     *   quem so' tinha marcado `primeira_reuniao`;
     *
     *   a reuniao e' do COMITE GESTOR. Primeira reuniao de outra instancia nao
     *   serve.
     */
    const DIAS_PARA_INICIAR = 60;

    function prazoDoInicio() {
        const termo = (estado.dados.termos || [])
            .filter(t => (t.tipo === 'outorga_rede' || t.tipo === 'adesao_coordenadora') && paraData(t.data_assinatura))
            .sort((a, b) => paraData(a.data_assinatura) - paraData(b.data_assinatura))[0];

        // Sem o termo nao ha marco, e sem marco nao ha prazo. Chutar a data de
        // hoje daria um relogio inventado numa tela que cobra dinheiro.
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

    /** O nome da coleção como quem usa a chama. */
    const ONDE = { termos: 'Termo assinado', documentos: 'Documento comprobatório' };

    /** Data em pt-BR, ou vazio. */
    function dataBR(d) {
        return d ? d.toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '';
    }

    /**
     * O aviso do inicio das atividades.
     *
     * Cinco estados, e nenhum deles inventa alarme. O anterior tinha um so':
     * "nao ha reuniao marcada como primeira_reuniao" — que soava igual para a
     * Rede que ainda nem assinou o termo (e portanto nao tem prazo correndo) e
     * para a que passou dos 60 dias (e pode ter o recurso suspenso). Alarme que
     * nao distingue os dois nao ajuda em nenhum.
     */
    function avisoDoInicio() {
        const p = prazoDoInicio();
        const caixa = (classe, icone, txt) =>
            '<div class="in-alerta ' + classe + '">'
            + '<i class="fi ' + icone + '" aria-hidden="true"></i> ' + txt + '</div>';

        if (p.estado === 'sem_termo') {
            // Nao e' pendencia: e' o estado de quem ainda nao chegou la'. O
            // relogio do 25.3 so' comeca a andar com o Termo de Outorga da Rede
            // assinado, e cobrar antes disso seria cobrar o que nao venceu.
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

        // Falta o envio. O edital e' explicito: o que comprova e' o ENVIO da
        // copia, e nao a reuniao ter ocorrido — por isso a ata guardada sem
        // envio continua sendo pendencia, e a frase diz exatamente o que falta.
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

        const alerta = avisoDoInicio();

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
