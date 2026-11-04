/* ============================================================
 * capes-pedidos.js — Pedidos (CAPES Global · teste)
 *
 * Porte do controlador que vivia inline em
 * /privado/projetos/capes-global/capes-pedidos/index.html (o unico modulo
 * que ja lia Firestore de verdade) somado ao render do prototipo
 * /assets/js/capes-pedidos-mock.js. A lista, os KPIs e o painel lateral sao
 * os mesmos; o que mudou:
 *
 *   - a colecao e `redes/{rede}/pedidos`. A colecao de producao `pedidos_capes`
 *     NAO e lida nem escrita por esta pagina, em nenhum caminho de codigo;
 *   - o bloco PEDIDOS (dados ficticios do mock) saiu;
 *   - a dimensao "rede" saiu (sistema de rede unica): o grupo Rede da sidebar,
 *     o mapa REDES, a tag cp-rede-tag e o where('rede','in',...) da query. Como
 *     o titulo do painel era o nome da rede, ele passou a ser a IES;
 *   - o gate por perfil saiu (aplicarPerfil / __PEDIDOS_APLICAR_PERFIL /
 *     PAPEIS_PERMITIDOS / onAuthStateChanged): a pagina de teste e publica e
 *     nao tem sessao para consultar. Com isso a UI de revisao (aprovar,
 *     devolver, aprovar/rejeitar documento) fica sempre visivel — ver
 *     PODE_APROVAR abaixo;
 *   - esc() vem de CGT (db.js) e passou a cobrir tambem os trechos que o
 *     original montava sem escapar (pais/cidade no detalhe de valores,
 *     status de documento usado como classe CSS, data-id do card);
 *   - a ordenacao por criadoEm e feita no cliente: com orderBy no servidor,
 *     documento sem o campo sumiria da lista silenciosamente.
 *
 * Schema de redes/{rede}/pedidos/{id} — ver o retorno do porte para a lista
 * completa.
 * ============================================================ */
(() => {
    'use strict';

    const { carregar, esc, vazio, carregando, fmtMoeda, fmtData, REDE } = window.CGT;

    const KEY = 'pedidos';            // carregar() resolve: redes/{REDE}/pedidos

    // No original isto vinha do perfil (admin_sistema / comite_administrativo).
    // Aqui nao ha login: a UI de revisao fica visivel mas a escrita e barrada.
    // Vinha fixo em `true` porque a tela portada nao tinha sessao: sem saber
    // quem olhava, ela mostrava a revisao para todos. Agora ha vinculo, e
    // aprovar e' de quem administra a rede — o Coord. de Projeto que abre
    // esta tela vinha recebendo os botoes de aprovar e devolver os pedidos
    // dos outros.
    let PODE_APROVAR = false;
    // Ligada por `PAPEIS_QUE_ACOMPANHAM` — ver o comentario delas abaixo.
    let PODE_ACOMPANHAR = false;

    /**
     * Quem DECIDE o pedido. So' o Comite Administrativo.
     *
     * O Comite Gestor saiu daqui. Ele delibera sobre a rede e executa as
     * rubricas institucionais — inclusive PEDINDO nelas —, e deixa-lo tambem
     * aprovar punha o pedido e a decisao sobre ele na mesma instancia.
     *
     * Aprovar o pedido e aprovar os DOCUMENTOS dele sao a mesma decisao, e
     * saem juntos: carimbar o comprovante de um pedido que nao se pode aprovar
     * nao e' meia autoridade, e' autoridade pela porta dos fundos.
     */
    const PAPEIS_QUE_APROVAM = ['comite_administrativo'];

    /**
     * Quem ACOMPANHA a fila — que nao e' a mesma pergunta.
     *
     * O Comite Gestor perdeu os botoes, e nao devia perder a vista: ele
     * responde pelo teto das rubricas da rede, e a faixa de KPIs, o saldo da
     * rubrica e o historico do beneficiario sao leitura de governanca, nao
     * poder de decisao. Fundir as duas coisas numa constante so' teria
     * apagado da tela dele tudo que nao fosse a lista crua — bem mais do que
     * "tirar a aprovacao".
     *
     * A trilha de auditoria (quem aprovou, quando, com que motivo) nunca
     * dependeu de nenhuma das duas: ela aparece para todo mundo que ve o
     * pedido, e e' assim que tem de continuar.
     */
    const PAPEIS_QUE_ACOMPANHAM = ['comite_administrativo', 'comite_gestor'];

    /**
     * A partir de quantos dias a fila deixa de ser rotina.
     *
     * Nao e' SLA pactuado, e o rotulo nao promete que seja: diz "demora", nao
     * "atrasado". Quinze dias e' meio mes — tempo em que um pedido de missao
     * ja' compromete a compra da passagem. Se a rede pactuar outro numero,
     * muda-se aqui, num lugar so'.
     */
    const DIAS_DEMORA = 15;
    /**
     * Quem esta' agindo, para a trilha de auditoria.
     *
     * Era `const AUTOR = 'teste'` — marcador do porte, que nunca foi ligado a'
     * sessao. TODA linha do historico foi gravada com "teste" no lugar de quem
     * decidiu, desde que esta tela existe.
     *
     * E' funcao, e nao constante, de proposito: a sessao chega depois do
     * carregamento do arquivo. Uma constante avaliada no topo pegaria `null` e
     * o defeito voltaria por outra porta.
     *
     * Grava os DOIS: o uid, que nao muda e e' o que uma auditoria persegue, e o
     * nome, que e' o que se le' na tela. Guardar so' o uid faria a linha do
     * tempo mostrar `KYjCnN4K...` — o mesmo defeito que o campo Projeto tinha.
     * Guardar so' o nome deixaria a trilha sem ancora quando a pessoa trocar de
     * nome, ou quando duas se chamarem igual.
     */
    function autorDaAcao() {
        const s = estado.sessao || {};
        return {
            uid: s.uid || null,
            nome: s.nome || s.email || s.uid || 'sem identificacao',
        };
    }

    /**
     * O nome de quem agiu numa linha do historico.
     *
     * `'teste'` volta como vazio: e' o marcador antigo, e escrever "teste" ao
     * lado de uma aprovacao de dinheiro e' pior do que nao escrever nada — quem
     * audita leria como se houvesse um usuario chamado teste decidindo.
     */
    function quemAgiu(item) {
        const nome = String((item && (item.por_nome || item.por)) || '').trim();
        if (!nome || nome === 'teste') return '';
        return nome;
    }

    /* ---------- Rotulos e cores (presentacional, nao e dado) ---------- */
    /* ---------- Rotulos e cores (presentacional, nao e dado) ----------
     *
     * `tb` e' a variante de `.tb-badge` em telas.css, que pinta com os tokens
     * `--cgt-*`. Antes era `b: 'badge-blue'` e companhia, servidas por um
     * `injetaBadgeCss()` que criava `.badge-*` no `<head>` a cada carga — a
     * TERCEIRA encarnacao da etiqueta no portal, e a unica com hex cravado dos
     * dois temas. Com o token, o escuro vem de graca e a cor e' a mesma que o
     * resto do sistema usa para dizer a mesma coisa.
     */
    const SC = {
        // O rascunho FALTAVA, e `SC[p.status] || SC.enviado` fazia ele cair no
        // rótulo do enviado: um pedido que ninguém mandou aparecia como
        // "Aguardando aprovação" — para quem o escreveu e para o Comitê
        // Administrativo, que via na fila dele um rascunho alheio pela metade.
        // O botão de aprovar não aparecia (`p.status === 'enviado'` barrava),
        // então a etiqueta prometia uma decisão que a tela não oferecia.
        rascunho:         { tb: 'tb-neutro', t: 'Rascunho — não enviado', css: '' },
        enviado:          { tb: 'tb-neutro', t: 'Aguardando aprovação',  css: '' },
        // `em_analise` mostra o MESMO rotulo de `enviado`, de proposito.
        //
        // Os dois sao o mesmo momento visto de dois lugares: o pedido esta'
        // na fila esperando decisao. A diferenca — alguem do comite ja' o
        // pegou para analisar — e' de quem opera a fila, e para quem pede ela
        // nao muda nada: continua esperando, e continua sem poder mexer.
        // Duas etiquetas para uma espera so' faziam a pessoa perguntar qual
        // das duas e' pior.
        //
        // O VALOR continua distinto no banco: e' ele que dispara o e-mail
        // "seu pedido entrou em analise" e que a fila usa para saber o que ja'
        // foi pego. So' o rotulo funde.
        em_analise:       { tb: 'tb-neutro', t: 'Aguardando aprovação',  css: '' },
        aprovado:         { tb: 'tb-ok',     t: 'Aprovado',              css: 'cp-status-badge--green' },
        devolvido:        { tb: 'tb-danger', t: 'Devolvido',             css: 'cp-status-badge--red' },
        rejeitado:        { tb: 'tb-danger', t: 'Rejeitado',             css: 'cp-status-badge--red' },
        prest_pendente:   { tb: 'tb-alerta', t: 'Prestação pendente',    css: 'cp-status-badge--yellow' },
        prest_em_analise: { tb: 'tb-alerta', t: 'Prestação em análise',  css: '' },
        prest_pendencia:  { tb: 'tb-danger', t: 'Doc rejeitado',         css: 'cp-status-badge--red' },
        prest_aprovada:   { tb: 'tb-ok',     t: 'Concluído',             css: 'cp-status-badge--green' },
    };

    const DOT = {
        rascunho: 'gray',
        enviado: 'blue', em_analise: 'blue',
        aprovado: 'green',
        devolvido: 'red', rejeitado: 'red',
        prest_pendente: 'yellow', prest_em_analise: 'yellow', prest_pendencia: 'yellow',
        prest_aprovada: 'gray',
    };

    const PILL_STATUSES = {
        aguardando: ['enviado', 'em_analise'],
        aprovado:   ['aprovado'],
        prest:      ['prest_pendente', 'prest_em_analise', 'prest_pendencia'],
        concluido:  ['prest_aprovada'],
    };

    const ACAO_LABEL = {
        pedido_enviado:        'Pedido enviado',
        // O reenvio de um pedido devolvido. Merece linha propria: na trilha,
        // "enviado" duas vezes esconde que houve uma correcao no meio.
        pedido_reenviado:      'Pedido corrigido e reenviado',
        rascunho_criado:       'Rascunho criado',
        rascunho_salvo:        'Rascunho salvo',
        // Escrito por `pedido-novo.js` antes de os nomes se alinharem a este
        // mapa. Fica para as linhas ja' gravadas nao virarem 'enviado' cru.
        enviado:               'Pedido enviado',
        formulario_preenchido: 'Formulário preenchido',
        pedido_aprovado:       'Pedido aprovado',
        pedido_devolvido:      'Pedido devolvido',
        pedido_rejeitado:      'Pedido rejeitado',
        doc_pedido_aprovado:   'Documento do pedido aprovado',
        doc_pedido_avaliacao_desfeita: 'Avaliação de documento desfeita',
        doc_pedido_rejeitado:  'Documento do pedido rejeitado',
        doc_aprovado:          'Documento de prestação aprovado',
        doc_rejeitado:         'Documento de prestação rejeitado',
    };

    // Tabelas de referencia regulamentar (Portarias CAPES). Sao constantes de
    // calculo/apresentacao — nenhum registro de pedido vem daqui.
    const MOEDA_PAIS = {
        'alemanha': 'EUR', 'angola': 'USD', 'argentina': 'USD', 'australia': 'AUD',
        'austria': 'EUR', 'belgica': 'EUR', 'canada': 'CAD', 'chile': 'USD',
        'china': 'USD', 'coreia do sul': 'USD', 'cuba': 'USD', 'dinamarca': 'DKK',
        'espanha': 'EUR', 'estados unidos': 'USD', 'finlandia': 'EUR', 'franca': 'EUR',
        'grecia': 'EUR', 'holanda': 'EUR', 'paises baixos': 'EUR', 'hong kong': 'USD',
        'irlanda': 'EUR', 'israel': 'USD', 'italia': 'EUR', 'japao': 'JPY',
        'luxemburgo': 'EUR', 'mexico': 'USD', 'noruega': 'NOK', 'nova zelandia': 'USD',
        'portugal': 'EUR', 'reino unido': 'GBP', 'russia': 'USD', 'singapura': 'USD',
        'suecia': 'SEK', 'suica': 'CHF', 'timor-leste': 'USD', 'uruguai': 'USD',
        'venezuela': 'USD',
    };
    const VAL_ADICIONAL = { USD: 400, EUR: 400, GBP: 400, CAD: 452, AUD: 507, JPY: 45812, SEK: 3610, DKK: 3000, NOK: 3250, CHF: 500 };
    const GRUPOS_DIARIA = [{ g: 'A', v: 180 }, { g: 'B', v: 260 }, { g: 'C', v: 310 }, { g: 'D', v: 370 }];
    const COTACAO_USD_PADRAO = 5.20;

    const DOC_ICON = '<i class="fi fi-rr-document cp-doc-row-icon" aria-hidden="true"></i>';

    /* ---------- Estado ---------- */
    const estado = {
        pedidos: [],
        carregado: false,
        status: '',      // filtro da sidebar
        busca: '',
        sessao: null,    // vinculo resolvido pelo gate
        papelResolvido: false,  // ate' o gate responder, a tela nao sabe de quem e'
        rede: null,      // doc da rede: sigla e vigencia, para o modal de pedido
        projetos: [],    // para traduzir `projeto_id` no nome do projeto
        orcamento: [],   // para dizer, na aprovação, se ainda cabe no exercício
    };

    /**
     * A partir de que estado o pedido vira dinheiro comprometido.
     *
     * A MESMA lista de `orcamento.js` (`PEDIDO_VALE`), e tem de continuar
     * sendo: enviado e devolvido não são dinheiro, aprovado é. Se as duas
     * telas contarem diferente, o Orçamento e a aprovação passam a dizer
     * saldos diferentes sobre a mesma rubrica — e quem aprova acredita no
     * número que está na frente dele.
     */
    const PEDIDO_COMPROMETE = new Set([
        'aprovado', 'prest_pendente', 'prest_em_analise', 'prest_pendencia', 'prest_aprovada',
    ]);

    /**
     * Nome da rubrica por extenso.
     *
     * `CGT_TABELA.rotulo` não serve aqui: `tabela.js` não é carregado nesta
     * página. A fonte certa é a mesma do formulário de pedido — o
     * levantamento do edital —, e não uma transformação do nome do campo.
     */
    function rotuloRubrica(r) {
        return (window.CGT_PEDIDO_RUBRICAS || {})[txt(r)] || txt(r).replace(/_/g, ' ');
    }

    /** `beneficiario_email` -> `Beneficiario email`. Último recurso de rótulo. */
    function rotuloCampo(n) {
        return txt(n).replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase());
    }

    /** Data ISO na tela: 2026-07-01 -> 01/07/2026. O resto passa intacto. */
    function dataBR(v) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(txt(v).trim());
        return m ? m[3] + '/' + m[2] + '/' + m[1] : txt(v);
    }

    /**
     * Rascunho MEU, que eu posso continuar.
     *
     * Rascunho não é pedido: é um formulário guardado no meio. Quem o escreveu
     * precisa voltar nele; qualquer outra pessoa não tem por que abri-lo — nem
     * o Comitê Administrativo, que não decide sobre o que ainda não foi
     * enviado. A regra do Firestore já entrega ao Coord. de Projeto só os
     * pedidos do projeto dele; aqui se aperta mais, até o autor.
     *
     * `criadoPor` é gravado por `pedido-novo.js` com o uid de quem montou.
     */
    function meuRascunho(p) {
        const s = estado.sessao;
        return !!p && p.status === 'rascunho' && !!s && !!s.uid && p.criadoPor === s.uid;
    }

    /**
     * O que EU ainda posso mexer — que nao e' a mesma pergunta que "isto e'
     * rascunho?".
     *
     * Sao duas perguntas e precisam continuar sendo duas funcoes.
     * `meuRascunho` responde "isto e' rascunho meu?", e e' dela que `soVisiveis`
     * depende para esconder rascunho ALHEIO; alarga-la faria o devolvido de
     * outro projeto reaparecer onde nao devia.
     *
     * Esta responde "eu posso reabrir isto?", e o devolvido cabe: ele voltou
     * PARA CORRECAO. Ate agora nao cabia em lugar nenhum — o botao so' nascia
     * sob `meuRascunho`, e `continuarRascunho` conferia a mesma coisa de novo.
     * Resultado: o pedido voltava com "corrija tal documento" e o solicitante
     * nao tinha, em tela nenhuma, onde anexar o documento novo. Lia o motivo e
     * parava ali.
     *
     * O resto da pilha ja' estava pronto para isto: `firestore.rules` ja' lista
     * 'devolvido' entre os estados que o autor altera, `storage.rules` ja'
     * aceita anexo novo, e `gravar` ja' sabe nao renumerar quem tem codigo.
     * Faltava so' a porta.
     */
    function meuEEditavel(p) {
        const s = estado.sessao;
        if (!p || !s || !s.uid || p.criadoPor !== s.uid) return false;
        return p.status === 'rascunho' || p.status === 'devolvido';
    }

    /** O que o botao diz, que nao e' a mesma acao nos dois casos. */
    function rotuloReabrir(p) {
        return p && p.status === 'devolvido' ? 'Corrigir' : 'Continuar';
    }

    /**
     * Eu tenho prestacao de contas a entregar neste pedido?
     *
     * A entrega e' de quem PEDIU — `criadoPor` —, que e' quem a regra do banco
     * autoriza e quem esta' nesta lista. Tres estados de partida:
     *
     *   aprovado          entregar antes do prazo e' virtude, nao erro
     *   prest_pendente    o prazo dos cinco dias venceu
     *   prest_pendencia   o Comite recusou documento e pediu outro
     *
     * `prest_em_analise` fica de fora: ja' esta' na mao de quem confere, e
     * reenviar por cima apagaria o que ele esta' avaliando.
     */
    function minhaPrestacao(p) {
        const s = estado.sessao;
        if (!p || !s || !s.uid || p.criadoPor !== s.uid) return false;
        return ['aprovado', 'prest_pendente', 'prest_pendencia'].indexOf(p.status) >= 0;
    }

    /**
     * O que esta tela mostra: tudo, menos rascunho dos outros.
     *
     * Rascunho nao e' pedido — e' um formulario guardado no meio, e nao ha' o
     * que decidir sobre ele. Aparecendo na lista do Comite Administrativo, do
     * Comite Gestor ou do Coord. de Tema, ele so' faz duas coisas, as duas
     * ruins: ocupa a fila de quem procura o que decidir, e expoe trabalho pela
     * metade — texto rascunhado, valor que ainda vai mudar, beneficiario que
     * talvez nem seja aquele.
     *
     * O corte e' na ENTRADA, e nao no desenho da lista, porque os KPIs e a
     * soma "em aberto" leem `estado.pedidos` direto: filtrar so' na lista
     * deixaria a faixa de cima contando o que a lista de baixo nao mostra.
     *
     * ATENCAO — isto e' portao de INTERFACE. A regra de `redes/{rede}/pedidos`
     * continua entregando o rascunho a quem le' a colecao, e quem quiser ler
     * pelo SDK le'. Fechar de verdade exige a consulta partida em duas (o que
     * nao e' rascunho, mais os meus rascunhos), porque regra do Firestore nao
     * filtra consulta: ela autoriza ou nega inteira.
     */
    function soVisiveis(itens) {
        return (itens || []).filter(p => p && (p.status !== 'rascunho' || meuRascunho(p)));
    }

    /** Dias de uma viagem, contando ida e volta. Zero quando falta data. */
    function diasDeViagem(p) {
        const ida = txt(p && p.data_ida), volta = txt(p && p.data_volta);
        if (!ida || !volta) return 0;
        const d = Math.round((Date.parse(volta) - Date.parse(ida)) / 86400000) + 1;
        return d > 0 ? d : 0;
    }

    /**
     * O nome do projeto de quem está olhando.
     *
     * `sessao.projeto_id` é o ID DO DOCUMENTO no Firestore — vinte caracteres
     * como `KYjCnN4Kzu8Sn4YAC2pV`, gerados pelo banco. A tela mostrava isso
     * cru, ao lado do título e dentro do modal de pedido, e quem lia não tinha
     * como saber que aquilo era o projeto dele: parecia sujeira ou erro.
     *
     * O `tema_id` do mesmo vínculo nunca teve esse problema porque tema é
     * escolhido pelo NOME (`temas.nome`) — só o projeto guarda id.
     *
     * `projetos` está na faixa da rede: qualquer membro lê a coleção inteira,
     * então esta tradução não depende de permissão nova.
     */
    function nomeDoProjeto() {
        const id = estado.sessao && estado.sessao.projeto_id;
        if (!id) return '';
        const p = (estado.projetos || []).find(x => x.id === id);
        return (p && p.nome) || '';
    }

    /* ---------- Helpers de leitura defensiva ---------- */
    // Tudo abaixo assume que o documento pode vir incompleto ou com o tipo
    // errado: a pagina nao pode quebrar com a colecao vazia nem com lixo.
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

    function dataCurta(v) {
        const t = ms(v);
        if (t) return new Date(t).toLocaleDateString('pt-BR');
        return v ? fmtData(v) : '—';
    }

    /**
     * O codigo que se diz em voz alta: `P00000007`.
     *
     * Ele E' o id do documento — nao ha' campo separado, e por isso nao ha'
     * como um divergir do outro. Tres formas de id convivem na lista, e cada
     * uma sai daqui de um jeito:
     *
     *   `P00000007`   pedido numerado. Aparece.
     *   `RASC-…`      rascunho, que so' ganha numero ao ser enviado. NAO
     *                 aparece: mostrar seria ensinar como codigo um texto que
     *                 o pedido nunca vai carregar.
     *   `PED-…`       pedido aberto antes da numeracao existir. Aparece como
     *                 esta': feio, mas e' o que consta na conversa de quem o
     *                 abriu, e reescrever aqui nao mudaria o banco.
     */
    function codigo(p) {
        const id = (p && p.id) || '';
        return /^RASC-/.test(id) ? '' : id;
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

    function getIniciais(nome) {
        const partes = txt(nome).split(' ').filter(Boolean);
        if (!partes.length) return '?';
        return partes.map(p => p[0]).slice(0, 2).join('').toUpperCase();
    }

    /** Primeiro campo de `campos_valores` cujo nome contem um dos termos. */
    function getCv(p, ...nomes) {
        const cv = arr(p && p.campos_valores);
        for (const n of nomes) {
            const alvo = n.toLowerCase();
            const f = cv.find(c => c && txt(c.nome).toLowerCase().includes(alvo));
            if (f && f.valor) return f.valor;
        }
        return '';
    }

    function isCampoMonetario(nome) {
        return /valor|diaria|passag|seguro|mensal|adicional|auxilio|instalac|total|bolsa/.test(norm(nome));
    }

    function classificarCampo(nome, valor) {
        const n = norm(nome);
        if (/valor|passag|seguro|mensal|adicional|auxilio|instalac|total|bolsa/.test(n)) return 'valores';
        if (/pais|cidade|instituic|destino|saida|retorno|periodo|data|local|evento/.test(n)) return 'viagem';
        if (/diaria/.test(n)) return (typeof valor === 'number' && valor > 100) ? 'valores' : 'viagem';
        return 'identificacao';
    }

    /** Soma os campos monetarios do pedido; cai em `valor` quando nao ha nenhum. */
    function somarValores(p) {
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


    /**
     * Erro cuja mensagem ja explica a causa para quem esta na tela — vale
     * mostrar como veio, em vez do texto generico da acao.
     */
    function explicavel(e) {
        return !!e && (e.code === 'permission-denied' || e.code === 'sem-rede');
    }

    /** Firestore rejeita `undefined`; os patches sao limpos antes de subir. */
    function limpar(obj) {
        if (Array.isArray(obj)) return obj.map(limpar);
        if (obj && typeof obj === 'object' && !(obj instanceof Date)) {
            const out = {};
            for (const [k, v] of Object.entries(obj)) if (v !== undefined) out[k] = limpar(v);
            return out;
        }
        return obj;
    }

    /**
     * Grava um patch no pedido.
     *
     * ATENCAO: /teste e uma pagina publica, sem login, e as regras do Firestore
     * exigem vinculo com a rede para escrever em redes/{REDE}/... (escrita
     * anonima seria um vetor de abuso obvio). Na pratica, aqui esta acao SEMPRE
     * falha com permission-denied — a menos que o navegador tenha uma sessao de
     * admin de outra aba do portal. A UI de revisao foi mantida para o porte
     * ficar fiel; o erro e traduzido para dizer a causa real em vez de um
     * "erro" generico.
     *
     * O destino tem de ser o mesmo de onde a tela leu. Enquanto isto apontou
     * para a colecao plana `cgt_pedidos`, herdada de antes da migracao para o
     * layout multi-rede, aprovar um pedido nao mexia no documento exibido.
     */
    async function gravar(id, patch) {
        if (!REDE) {
            const err = new Error('Sem rede na URL: abra por /{nome}/capes-pedidos para revisar pedidos.');
            err.code = 'sem-rede';
            throw err;
        }
        const token = localStorage.getItem('cgt_token');
        try {
            const res = await fetch(`/api/${encodeURIComponent(REDE)}/pedidos/${encodeURIComponent(id)}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                },
                body: JSON.stringify(Object.assign({}, limpar(patch), { atualizadoEm: new Date().toISOString() }))
            });
            if (!res.ok) {
                const errJson = await res.json().catch(() => ({}));
                const err = new Error(errJson.detail || 'Falha ao atualizar pedido.');
                if (res.status === 403 || res.status === 401) err.code = 'permission-denied';
                throw err;
            }
        } catch (e) {
            if (e && e.code === 'permission-denied') {
                const err = new Error('Escrita bloqueada: revisar pedidos exige login de admin. A tela de teste é somente leitura.');
                err.code = 'permission-denied';
                throw err;
            }
            throw e;
        }
    }

    /* ---------- KPIs ---------- */
    /**
     * KPIs no cartão do sistema (`.tl-kpi`), e só de leitura.
     *
     * Eram uma faixa própria — herói à esquerda, quatro pastilhas clicáveis à
     * direita, dinheiro em monoespaçada e abreviado ("R$ 12k"). Duas coisas
     * mudaram. A forma: `.tl-kpi` é o cartão que orçamento e relatórios usam,
     * com rótulo em versalete, valor grande e uma linha de apoio. E a função:
     * a pastilha filtrava o mesmo campo que a barra lateral, uma cancelando a
     * outra — quem clicasse numa não descobria por que a outra desmarcou.
     * Filtrar é do `<select>`; aqui é painel.
     *
     * E é painel de quem lê a rede inteira. Quem faz pedido tem os seus —
     * quatro, cinco —, todos visíveis sem rolar, cada um com o status em
     * pastilha e o valor na própria linha: as cinco pastilhas repetiam, em
     * mais altura do que a lista inteira ocupa, o que ela já dizia, e três
     * delas ficariam em zero na maior parte do tempo. Parede de zeros não se
     * lê como "você tem poucos pedidos", se lê como sistema vazio. Para ele
     * sobra o que os olhos não fazem sozinhos — somar dinheiro —, na linha ao
     * lado do título da lista (`textoDaContagem`).
     */
    function renderKpis() {
        const host = document.getElementById('cp-kpis');
        if (!host) return;

        // Vazio, e não escondido: `.tl-kpis:empty` tira a faixa e a margem
        // dela junto, sem um segundo lugar para dessincronizar. Antes de o
        // papel chegar também fica vazio: pintar o esqueleto de cinco cartões
        // para depois recolhê-lo é a mesma faixa aparecendo e sumindo na cara
        // de quem pede.
        // `PODE_ACOMPANHAR`, e não `!podeFazerPedido()`. A faixa fala de fila de
        // decisão, e quem só acompanha a rede não decide nada — para essa
        // pessoa "o mais antigo há 23 dias" é acusação sobre trabalho alheio.
        // Ela recebe, três linhas abaixo, o aviso de que aprovar é do Comitê.
        if (!estado.papelResolvido || !PODE_ACOMPANHAR) {
            host.innerHTML = '';
            return;
        }

        const base = estado.pedidos;
        const traco = !estado.carregado || !base.length;
        const soma = (lst) => lst.reduce((acc, p) => acc + somarValores(p), 0);

        const aguardando = base.filter(p => PILL_STATUSES.aguardando.includes(p.status));
        const devolvidos = base.filter(p => p.status === 'devolvido');
        const aPrestar   = base.filter(p => PILL_STATUSES.prest.includes(p.status));

        const cartoes = [];

        // ── 1. A fila de decisão, em dinheiro e em tempo ──
        //
        // Os dois primeiros cartões da versão anterior eram o MESMO conjunto
        // impresso duas vezes, com valor e apoio trocados de lugar: 20% da
        // faixa por zero informação. A contagem desce para a linha de apoio, e
        // o espaço que sobra vai para o que ninguém tinha — o relógio.
        cartoes.push({
            rot: 'Aguardando o Comitê',
            val: traco ? '—' : fmtMoeda(soma(aguardando)),
            sub: traco ? '—' : contagemComIdade(aguardando, 'aguardando'),
        });

        // ── 2. O que voltou ──
        //
        // `devolvido` é escrito por ESTA tela e não aparecia em cartão nenhum:
        // quem devolveu de manhã não tinha onde ver o que voltou, e o filtro
        // que alcançaria só aparece acima de 8 pedidos.
        //
        // Só entra quando há: a grade é `auto-fit` e fecha sozinha, então o
        // cartão nunca vira um zero mudo dizendo "sistema vazio".
        if (devolvidos.length) {
            cartoes.push({
                rot: 'Devolvidos, esperando correção',
                val: String(devolvidos.length),
                sub: fmtMoeda(soma(devolvidos)) + ' · ' + idadeDoMaisAntigo(devolvidos),
            });
        }

        // ── 3. A prestação de contas ──
        //
        // O prazo é 5 dias depois do fim da missão ou da bolsa, gravado pelo
        // servidor em `prazo_prestacao` (fluxoDoPedido.ts). Pedido sem data de
        // uso não tem prazo — e são 64 dos 84 itens do catálogo —, então o
        // apoio conta quantos VENCEM, não quantos existem: anunciar "0 vencem"
        // sobre uma pilha sem prazo seria dizer que está tudo em dia.
        if (aPrestar.length) {
            const venc = aVencer(aPrestar, 15);
            cartoes.push({
                rot: 'A prestar contas',
                val: String(aPrestar.length),
                sub: venc.vencidos
                    ? venc.vencidos + ' vencid' + (venc.vencidos !== 1 ? 'os' : 'o')
                      + badge('atrasado')
                    : (venc.proximos
                        ? venc.proximos + ' vence' + (venc.proximos !== 1 ? 'm' : '') + ' em 15 dias'
                        : fmtMoeda(soma(aPrestar))),
            });
        }

        host.innerHTML = cartoes.map(c => '<div class="tl-kpi cp-kpi">'
            + '<div class="label">' + esc(c.rot) + '</div>'
            + '<div class="val">' + esc(c.val) + '</div>'
            // `sub` pode trazer a etiqueta de atraso, que é marcação. Cada
            // pedaço de texto já entrou por `esc()` na função que o montou.
            + '<div class="sub">' + c.sub + '</div>'
            + '</div>').join('');
    }

    /* ---------- Tempo ---------- */

    /**
     * Há quantos dias o pedido mais antigo do lote está aberto.
     *
     * `ms()` devolve 0 para campo ausente, e existem pedidos sem `criadoEm` —
     * o próprio arquivo registra isso na ordenação. Sem filtrar o zero antes
     * de tirar o mínimo, a conta parte de 1970 e a manchete vira "aberto há
     * 20.700 dias". O filtro é a linha mais importante desta função.
     *
     * Devolve `null` quando nenhum pedido do lote tem data utilizável.
     */
    /** Dias desde uma data. `null` quando o campo não é utilizável. */
    function diasDesde(v) {
        const t = ms(v);
        if (!t) return null;
        return Math.floor((Date.now() - t) / 86400000);
    }

    function diasDoMaisAntigo(lista) {
        const tempos = lista.map(p => ms(p.criadoEm)).filter(t => t > 0);
        if (!tempos.length) return null;
        return Math.floor((Date.now() - Math.min.apply(null, tempos)) / 86400000);
    }

    /** "há N dias" — ou nada, quando não há data em que confiar. */
    function idadeDoMaisAntigo(lista) {
        const d = diasDoMaisAntigo(lista);
        if (d === null) return '';
        return 'o mais antigo há ' + d + ' dia' + (d !== 1 ? 's' : '');
    }

    /**
     * "12 pedidos · o mais antigo aberto há 23 dias".
     *
     * "Aberto há", e não "esperando há": `criadoEm` conta desde a criação, e
     * devolver e reenviar não zera o relógio. A palavra tem de dizer o que o
     * número mede.
     */
    function contagemComIdade(lista, tom) {
        const n = lista.length;
        const txt = n + ' pedido' + (n !== 1 ? 's' : '');
        const d = diasDoMaisAntigo(lista);
        if (d === null) return txt;
        return txt + ' · o mais antigo aberto há ' + d + ' dia' + (d !== 1 ? 's' : '')
            + (tom === 'aguardando' && d >= DIAS_DEMORA ? badge('demora') : '');
    }

    /**
     * Etiqueta, e não recoloração do número.
     *
     * Medi `--cgt-alerta-fg` (#B26A00) sobre o branco do cartão: 4,24:1, abaixo
     * dos 4,5 exigidos para texto de 11,5px. A `.tb-badge` tem fundo e borda
     * próprios, já passa, e não comunica só por cor — esta tela já a usa nove
     * vezes nas pastilhas de status.
     */
    function badge(texto) {
        return ' <span class="tb-badge tb-alerta">' + esc(texto) + '</span>';
    }

    /** Prestações vencidas e a vencer, por `prazo_prestacao` (AAAA-MM-DD). */
    function aVencer(lista, dias) {
        const hoje = new Date().toISOString().slice(0, 10);
        const limite = new Date(Date.now() + dias * 86400000).toISOString().slice(0, 10);
        let vencidos = 0, proximos = 0;
        lista.forEach(p => {
            const pz = p.prazo_prestacao;
            // Sem prazo não entra em nenhuma das duas contas: 64 dos 84 itens
            // do catálogo não coletam data, e contá-los como "em dia" diria
            // que estão em dia.
            if (typeof pz !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(pz)) return;
            if (pz < hoje) vencidos++;
            else if (pz <= limite) proximos++;
        });
        return { vencidos, proximos };
    }

    /**
     * As opções do filtro saem de SC, não de uma lista à parte.
     *
     * `SIDEBAR_STATUS` tinha sete dos nove status: `em_analise` e
     * `prest_pendencia` ficaram de fora, e são gravados pela própria tela ao
     * avaliar documento — um pedido nesses estados não era alcançável por
     * filtro nenhum. Lendo de SC, quem acrescentar um status ganha a opção de
     * graça.
     */
    /** O rotulo visivel de um status — e' por ele que a tela agrupa. */
    function rotuloStatus(st) {
        const sc = SC[st];
        return sc ? sc.t : '';
    }

    /**
     * Uma opcao por ROTULO, e nao por status.
     *
     * `enviado` e `em_analise` mostram o mesmo "Aguardando aprovacao" desde que
     * a espera deixou de ser contada em dois tempos para quem pede. Uma opcao
     * por status poria a mesma palavra duas vezes na lista, e escolher uma
     * delas esconderia metade da fila sem dizer por que.
     */
    function montarFiltroStatus() {
        const sel = document.getElementById('filtro-status');
        if (!sel || sel.dataset.pronto) return;
        sel.dataset.pronto = '1';
        const vistos = new Set();
        const opcoes = [];
        Object.keys(SC).forEach(st => {
            const rot = SC[st].t;
            if (vistos.has(rot)) return;
            vistos.add(rot);
            opcoes.push('<option value="' + esc(st) + '">' + esc(rot) + '</option>');
        });
        sel.insertAdjacentHTML('beforeend', opcoes.join(''));
    }

    /* ---------- Lista ---------- */
    function aplicaFiltros(p) {
        // Compara pelo ROTULO: escolher "Aguardando aprovacao" tem de trazer o
        // que esta' `enviado` e o que ja' esta' `em_analise` — sao a mesma
        // espera, e a lista promete isso na etiqueta de cada linha.
        if (estado.status && rotuloStatus(p.status) !== rotuloStatus(estado.status)) return false;

        if (estado.busca) {
            const alvo = [codigo(p), p.ies, p.beneficiario, p.rubrica, p.clientName,
                          p.descricao, p.tema]
                .map(txt).join(' ').toLowerCase();
            const porCodigo = comoCodigo(estado.busca);
            if (!alvo.includes(estado.busca)
                && !(porCodigo && alvo.includes(porCodigo))) return false;
        }
        return true;
    }

    /**
     * "p7", "007", "P00000007" — tudo isso e' o pedido `P00000007`.
     *
     * Quem procura digita o numero que leu num e-mail ou ouviu no telefone, e
     * ninguem repete oito zeros. Sem isto a busca so' acharia quem colasse o
     * codigo inteiro — que e' justamente o caso em que a pessoa NAO precisava
     * procurar, porque ja' o tinha na mao.
     *
     * Devolve '' quando o texto nao tem cara de codigo, e ai' a busca segue so'
     * pelo texto. O casamento e' somado ao de sempre, nunca no lugar dele:
     * digitar "2026" continua achando o que fala de 2026, e de quebra acha o
     * pedido P00002026 se ele existir.
     */
    function comoCodigo(q) {
        const m = /^p?0*(\d{1,8})$/i.exec(String(q || '').trim());
        return m ? 'p' + m[1].padStart(8, '0') : '';
    }

    /**
     * A ordem da lista depende do que se está fazendo com ela.
     *
     * O padrão é o mais recente primeiro, que é o certo para acompanhar. Mas
     * quando o filtro é uma fila de decisão — "Aguardando aprovação" ou "Em
     * análise" —, a pergunta muda: quem espera há mais tempo? Nessa hora o
     * mais recente primeiro empurra o caso pior para a última linha, fora da
     * tela, justamente enquanto o cartão do topo anuncia que ele existe.
     *
     * A faixa denunciava o atraso e a lista escondia onde ele estava.
     *
     * Só inverte para quem aprova: quem acompanha os próprios pedidos quer o
     * que acabou de mandar.
     */
    function ordenar(lista) {
        const filaDeDecisao = PODE_ACOMPANHAR
            && PILL_STATUSES.aguardando.indexOf(estado.status) >= 0;
        // Pedido sem `criadoEm` tem ms()=0. No ramo crescente ele iria para o
        // topo fingindo ser o mais antigo do mundo — vai para o fim, junto com
        // os demais sem data.
        if (filaDeDecisao) {
            return lista.slice().sort((a, b) => {
                const ta = ms(a.criadoEm), tb = ms(b.criadoEm);
                if (!ta) return 1;
                if (!tb) return -1;
                return ta - tb;
            });
        }
        return lista.slice().sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
    }

    function renderLista() {
        const host = document.getElementById('cp-lista');
        const sumBar = document.getElementById('cp-sum-bar');
        if (!host) return;

        if (!estado.carregado) {
            carregando(host, 'Carregando pedidos…');
            if (sumBar) sumBar.textContent = '';
            return;
        }

        if (!estado.pedidos.length) {
            vazio(host, KEY, 'um pedido de gasto, com a rubrica e o valor solicitado');
            if (sumBar) sumBar.textContent = '';
            return;
        }

        const lista = ordenar(estado.pedidos.filter(aplicaFiltros));
        if (!lista.length) {
            host.innerHTML = '<div class="cp-empty"><i class="fi fi-rr-inbox" aria-hidden="true"></i><p>Nenhum pedido encontrado.</p></div>';
            if (sumBar) sumBar.textContent = '0 pedidos encontrados';
            return;
        }

        if (sumBar) sumBar.textContent = textoDaContagem(lista);

        host.innerHTML = lista.map(p => {
            const sc = SC[p.status] || SC.enviado;
            const iesLabel = getCv(p, 'ppg', 'ies') || p.ies || '—';
            const iesNome  = getCv(p, 'universidade', 'ies') || p.ies || '';
            const ppgNome  = getCv(p, 'programa', 'ppg') || '';
            // A idade entra ao lado da data, e só para quem aprova e só na
            // fila de decisão: a data diz QUANDO chegou, e quem decide precisa
            // de HÁ QUANTO TEMPO. Fora da fila é ruído — num pedido concluído
            // ninguém está esperando nada.
            const emFila = PODE_ACOMPANHAR
                && PILL_STATUSES.aguardando.indexOf(p.status) >= 0;
            const dias = emFila ? diasDesde(p.criadoEm) : null;
            const meta = [dataCurta(p.criadoEm), p.clientName, iesNome, ppgNome]
                .filter(Boolean).map(m => esc(m)).join(' · ')
                + (dias === null ? '' : ' · <span class="cp-idade' + (dias >= DIAS_DEMORA ? ' cp-idade-demora' : '')
                    + '">há ' + dias + ' dia' + (dias !== 1 ? 's' : '') + '</span>');
            return `
                <div class="cp-pedido" data-id="${esc(p.id)}" role="button" tabindex="0">
                    <div class="cp-pedido-dot cp-pedido-dot--${esc(DOT[p.status] || 'gray')}"></div>
                    <div class="cp-pedido-info">
                        <div class="cp-pedido-titulo">${codigo(p)
                            ? `<span class="cp-codigo">${esc(codigo(p))}</span> `
                            : ''}${esc(iesLabel)} · ${esc(p.rubrica || '')}</div>
                        <div class="cp-pedido-meta">${meta}</div>
                    </div>
                    <div class="cp-pedido-right">
                        <span class="cp-pedido-valor">${esc(fmtMoeda(somarValores(p)))}</span>
                        <span class="tb-badge ${sc.tb}">${esc(sc.t)}</span>
                        ${meuEEditavel(p) ? `<button type="button" class="cp-continuar"
                            data-continuar="${esc(p.id)}">${esc(rotuloReabrir(p))}</button>` : ''}
                        ${minhaPrestacao(p) ? `<button type="button" class="cp-continuar"
                            data-prestar="${esc(p.id)}">Prestar contas</button>` : ''}
                    </div>
                </div>`;
        }).join('');
    }

    /**
     * A linha ao lado do título da lista.
     *
     * Para quem aprova ela conta o que o filtro achou. Para quem pede ela é o
     * que sobrou dos KPIs: dos cinco cartões, o único número que a lista não
     * dá de graça é a soma em dinheiro — ninguém soma quatro valores de
     * cabeça, e é contra o orçamento do projeto que ele precisa lê-los.
     *
     * "Aprovado" é tudo que passou pelo sim, e não só o status `aprovado`:
     * pedido em prestação ou concluído também teve o dinheiro liberado, e
     * somar só um dos três diria a ele que o projeto gastou menos do que
     * gastou. Devolvido e rejeitado não entram em nenhum dos dois — não estão
     * esperando decisão nem foram autorizados —, e continuam ditos onde
     * sempre estiveram: na pastilha da própria linha.
     *
     * Com busca ou filtro ativo volta a contagem: somar "em aberto" sobre uma
     * lista aparada anunciaria um total que não é o dele.
     */
    function textoDaContagem(lista) {
        const n = lista.length;
        const s = n !== 1 ? 's' : '';
        if (!listaEhMeuEscopo() || estado.busca || estado.status) {
            return n + ' pedido' + s + ' encontrado' + s;
        }
        const soma = (status) => estado.pedidos
            .filter(p => status.includes(p.status))
            .reduce((acc, p) => acc + somarValores(p), 0);
        const liberado = PILL_STATUSES.aprovado
            .concat(PILL_STATUSES.prest, PILL_STATUSES.concluido);
        return n + ' pedido' + s
            + ' · ' + fmtMoeda(soma(PILL_STATUSES.aguardando)) + ' em aberto'
            + ' · ' + fmtMoeda(soma(liberado)) + ' aprovado';
    }

    /**
     * O filtro de status aparece quando há o que filtrar.
     *
     * Nove estados num `<select>` para uma lista de quatro linhas é maquinário
     * sem trabalho: a pastilha de cada linha já diz o estado, e todas cabem na
     * tela. O critério é o tamanho da lista, não o papel — a mesma tela vazia
     * de uma rede que começou agora também não tem o que filtrar, e o
     * coordenador que juntar pedidos ao longo do projeto recebe o filtro de
     * volta sozinho, sem ninguém ter de lembrar de devolvê-lo.
     */
    const MIN_PARA_FILTRAR = 8;

    function ajustarFiltro() {
        const row = document.querySelector('.tl-header-row');
        if (!row) return;
        row.hidden = !(estado.carregado && estado.pedidos.length > MIN_PARA_FILTRAR);
    }

    function render() {
        renderKpis();
        ajustarFiltro();
        renderLista();
    }

    /* ---------- Painel: blocos de documento ---------- */
    function renderDocRow({ idx, nome, url, status, justificativaRejeicao, showActions,
                           actionClass, avaliadoPor }) {
        const key = status || 'pendente';
        // "Aprovado" e "Aprovado por Fulano" nao dizem a mesma coisa. Sem o
        // nome, um documento que veio marcado no proprio envio parece decisao
        // do Comite — e nesta lista o `status` chega pelo mesmo mapa que quem
        // entrega escreve.
        const porQuem = avaliadoPor ? ' por ' + esc(avaliadoPor) : '';
        const badge = key === 'aprovado'  ? '<span class="tb-badge tb-ok">Aprovado' + porQuem + '</span>'
                    : key === 'rejeitado' ? '<span class="tb-badge tb-danger">Rejeitado' + porQuem + '</span>'
                    : '<span class="tb-badge tb-alerta">Pendente</span>';
        // Escapar HTML NAO e' validar URL, e este href e' o botao que o Comite
        // aperta para conferir.
        //
        // `esc()` troca `& < > " '` — e `javascript:fetch('...'+document.cookie)`
        // nao tem nenhum desses caracteres. Saia intacto no atributo, e
        // `target="_blank" rel="noopener"` nao protege: o esquema `javascript:`
        // ignora o target e roda no documento atual, com a sessao de quem
        // clicou. Quem clica aqui e' o Comite Administrativo — a unica
        // credencial que aprova pedido e que le a faixa restrita.
        //
        // O valor vem do documento do pedido, e agora ha' caminho legitimo para
        // o AUTOR escrever ali (a entrega da prestacao). O `https://` e' a
        // trava; o que nao passa cai no mesmo "Não enviado" que ja' existia.
        const rawUrl = String(url || '').trim();
        const resolvedUrl = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawUrl)
            ? '/api/files/' + rawUrl
            : rawUrl;
        const linkOk = /^(https?:\/\/|\/api\/files\/|\/uploads\/)/i.test(resolvedUrl);
        const link = linkOk
            ? `<a class="cp-doc-row-link" href="${esc(resolvedUrl)}" target="_blank" rel="noopener">Visualizar</a>`
            : '<span class="cp-doc-row-link cp-doc-row-link--disabled">Não enviado</span>';
        const motivo = (key === 'rejeitado' && justificativaRejeicao)
            ? `<div class="cp-doc-row-motivo"><strong>Motivo:</strong> ${esc(justificativaRejeicao)}</div>` : '';
        // Avaliado, some o par aprovar/rejeitar e entra o DESFAZER.
        //
        // Antes o documento aprovado perdia os botoes e nao ganhava nada no
        // lugar: quem clicasse no certo por engano — os dois ficam colados —
        // nao tinha caminho nenhum de volta pela tela. Nao ha' contagem de
        // tempo aqui: o que fecha a janela e' a DECISAO do pedido, e enquanto
        // ela nao sai, mudar de ideia sobre um anexo e' parte de revisar.
        const acoes = !showActions ? ''
            : (key === 'pendente' ? `
            <button class="cp-doc-btn cp-doc-btn--aprovar ${actionClass || ''}" data-idx="${idx}" title="Aprovar"><i class="fi fi-rr-check" aria-hidden="true"></i></button>
            <button class="cp-doc-btn cp-doc-btn--rejeitar ${actionClass || ''}" data-idx="${idx}" title="Rejeitar"><i class="fi fi-rr-cross" aria-hidden="true"></i></button>
        ` : `
            <button class="cp-doc-btn cp-doc-btn--desfazer ${actionClass || ''}" data-idx="${idx}"
                data-desfazer="1" title="Desfazer esta avaliação e voltar a pendente">
                <i class="fi fi-rr-undo" aria-hidden="true"></i></button>
        `);
        return `
            <div class="cp-doc-row cp-doc-row--${esc(key)}" data-idx="${idx}">
                <div class="cp-doc-row-left">
                    ${DOC_ICON}
                    <div class="cp-doc-row-body">
                        <span class="cp-doc-row-nome">${esc(nome)}</span>
                        ${motivo}
                    </div>
                </div>
                <div class="cp-doc-row-right">
                    ${link}
                    ${badge}
                    ${acoes}
                </div>
            </div>`;
    }

    function renderDocList({ titulo, itens, variante, open, rejectAreaId, aprovarTodosBtnId }) {
        const total = itens.length;
        const pendentes = itens.filter(it => (it.status || 'pendente') === 'pendente').length;
        const contador = `${total} arquivo${total !== 1 ? 's' : ''}` +
            (pendentes > 0 ? ` · ${pendentes} pendente${pendentes !== 1 ? 's' : ''}` : '');
        const btnTodos = aprovarTodosBtnId && pendentes > 0
            ? `<button class="cp-doc-list-aprovar-todos" id="${aprovarTodosBtnId}">Aprovar todos</button>` : '';
        const areaRejeicao = rejectAreaId ? `
            <div class="cp-doc-list-reject-area" id="${rejectAreaId}" hidden>
                <textarea id="${rejectAreaId}-motivo" aria-label="Justificativa da rejeição do documento" placeholder="Justificativa da rejeição do documento..."></textarea>
                <button class="cp-doc-list-reject-btn" id="${rejectAreaId}-confirmar">Confirmar rejeição</button>
            </div>` : '';
        return `
            <details class="cp-doc-list cp-doc-list--${variante}"${open ? ' open' : ''}>
                <summary class="cp-doc-list-summary">
                    <i class="fi fi-rr-angle-small-down cp-doc-list-chevron" aria-hidden="true"></i>
                    <span class="cp-doc-list-titulo">${esc(titulo)}</span>
                    <span class="cp-doc-list-counter">${contador}</span>
                    ${btnTodos}
                </summary>
                <div class="cp-doc-list-body">${itens.map(renderDocRow).join('')}</div>
                ${areaRejeicao}
            </details>`;
    }

    /**
     * O que ainda está em aberto na documentação do pedido.
     *
     * Aprovar o pedido é o carimbo final, e ele vinha saindo por cima de anexo
     * que ninguém conferiu — ou, pior, de anexo RECUSADO. Os dois pares de
     * botões eram decisões independentes na tela: dava para rejeitar a nota
     * fiscal e aprovar o pedido no mesmo minuto, e é o pedido aprovado que
     * autoriza o gasto. Documentação em aberto embaixo de um "aprovado" é
     * glosa esperando data.
     *
     * Pendente e recusado vêm contados em separado porque a saída de cada um é
     * outra: o pendente se decide aqui mesmo, no par de botões da lista; o
     * recusado não tem como virar aprovado sem arquivo novo, e arquivo novo só
     * entra pela devolução do pedido — é `subirAnexos` (pedido-novo.js) quem
     * aposenta o anexo recusado quando o autor reenvia.
     *
     * Pedido SEM anexo nenhum não trava: há item do edital que não exige
     * documento, e inventar exigência onde ela não existe pararia a fila.
     *
     * @returns `null` quando não há o que esperar.
     */
    function pendenciaDeDocumentos(p) {
        const anexos = arr(p && p.attachments);
        if (!anexos.length) return null;
        let pendentes = 0, recusados = 0;
        anexos.forEach(a => {
            // Ausente é pendente: o autor grava o anexo sem `status`, e é a
            // revisão que carimba. Qualquer valor que não seja `aprovado`
            // segura o pedido — inclusive um que este código não conheça.
            const st = norm((a && a.status) || 'pendente');
            if (st === 'aprovado') return;
            if (st === 'rejeitado' || st === 'recusado' || st === 'devolvido') recusados++;
            else pendentes++;
        });
        if (!pendentes && !recusados) return null;
        const plural = (n, s1, s2) => n + ' ' + (n === 1 ? s1 : s2);
        const partes = [];
        if (pendentes) partes.push(plural(pendentes, 'documento por conferir', 'documentos por conferir'));
        if (recusados) partes.push(plural(recusados, 'documento recusado', 'documentos recusados'));
        const resumo = partes.join(' e ');
        return {
            pendentes, recusados, resumo,
            motivo: 'Este pedido tem ' + resumo + '. Ele não pode ser aprovado enquanto '
                + 'houver pendência na documentação'
                + (recusados ? ' — e o documento recusado só sai com arquivo novo, '
                             + 'que só entra devolvendo o pedido.' : '.'),
        };
    }

    /** A trava de aprovação deste pedido, ou `null` — só para quem decide. */
    function travaDeAprovacao(p) {
        if (!p || p.status !== 'enviado' || !PODE_APROVAR) return null;
        return pendenciaDeDocumentos(p);
    }

    function timelineDotClass(acao) {
        const a = txt(acao);
        if (!a) return '';
        if (/pedido_enviado|pedido_reenviado|formulario_preenchido/.test(a)) return 'cp-tl-dot--blue';
        if (/pedido_aprovado|doc_aprovado|doc_pedido_aprovado/.test(a)) return 'cp-tl-dot--green';
        if (/pedido_rejeitado|doc_rejeitado|doc_pedido_rejeitado/.test(a)) return 'cp-tl-dot--red';
        return '';
    }

    /**
     * Ainda cabe na rubrica deste exercício?
     *
     * O teto do programa é ANUAL e o remanejamento entre exercícios é vedado —
     * então a conta que importa na aprovação é rubrica × exercício, não o
     * total da rede. Aprovado já conta como comprometido: é a mesma régua de
     * `orcamento.js`, e é a régua certa, porque a partir dali o dinheiro tem
     * dono.
     *
     * Devolve `null` quando NÃO HÁ linha de orçamento para aquela rubrica e
     * exercício. Zero e ausência são coisas diferentes: mostrar "saldo R$
     * 0,00" para uma rubrica que ninguém lançou faria o Comitê recusar um
     * pedido legítimo por causa de um cadastro que falta.
     */
    function saldoDaRubrica(p) {
        const ex = txt(p.ano);
        const rub = norm(p.rubrica);
        if (!rub) return null;

        /**
         * O corte por NÍVEL, que faltava.
         *
         * `missoes_trabalho` tem duas coisas dentro: a missão institucional do
         * Comitê Gestor e a missão da equipe do tema ou do projeto. Elas saem
         * de envelopes diferentes — é o que `orcamento.nivel` diz —, e sem este
         * corte comiam o saldo uma da outra: o "sobra depois deste" e o alerta
         * de estouro apontavam o pote errado nos dois sentidos.
         *
         * Pedido e linha SEM `nivel` continuam no comportamento de antes, e não
         * são resíduo a limpar: até o Comitê Gestor ganhar o botão, todo pedido
         * era de coordenador, e a rede pode ter lançado a linha sem o campo.
         * Quando um dos dois lados cala, a comparação não acontece — é a
         * escolha honesta, porque afirmar nível onde ele não foi declarado
         * inventaria uma separação que o cadastro não fez.
         */
        const nivel = txt(p.nivel);
        const mesmoNivel = (x) => !nivel || !txt(x && x.nivel) || txt(x.nivel) === nivel;

        const linhas = arr(estado.orcamento).filter(l => l
            && norm(l.rubrica || l.natureza_despesa) === rub
            && (!ex || String(l.exercicio || '') === ex)
            && mesmoNivel(l));
        if (!linhas.length) return null;

        const aprovado = linhas.reduce((s, l) => s + (Number(l.aprovado) || 0), 0);
        // O próprio pedido fica de fora da soma: ele é o que está sendo
        // decidido, e somá-lo ao comprometido o contaria duas vezes.
        const comprometido = arr(estado.pedidos)
            .filter(q => q && q.id !== p.id && PEDIDO_COMPROMETE.has(q.status)
                && norm(q.rubrica) === rub && txt(q.ano) === ex && mesmoNivel(q))
            .reduce((s, q) => s + (Number(q.valor) || 0), 0);
        const este = Number(p.valor) || 0;
        return { aprovado, comprometido, este, sobra: aprovado - comprometido - este };
    }

    function saldoHTML(p) {
        const s = saldoDaRubrica(p);
        const rot = rotuloRubrica(p.rubrica);
        let html = '<div class="cp-dl-separator"></div><div class="cp-dl-section">'
            + '<div class="cp-dl-section-label">Cabe no orçamento?</div>';
        if (!s) {
            html += '<p class="cp-saldo-sem">Não há linha de orçamento cadastrada para '
                + '<strong>' + esc(rot) + '</strong> no exercício <strong>' + esc(txt(p.ano))
                + '</strong>. Sem ela o sistema não tem contra o que medir este pedido — '
                + 'não quer dizer que não haja verba.</p>';
            return html + '</div>';
        }
        const linha = (r, v, cls) => '<div class="cp-dl-row"><div class="cp-dl-label">' + esc(r)
            + '</div><div class="cp-dl-value cp-dl-value--money' + (cls ? ' ' + cls : '')
            + '">' + esc(fmtMoeda(v)) + '</div></div>';
        html += linha('Aprovado na rubrica · ' + txt(p.ano), s.aprovado)
             +  linha('Já comprometido', -s.comprometido)
             +  linha('Este pedido', -s.este)
             +  linha('Sobra depois deste', s.sobra, s.sobra < 0 ? 'cp-saldo-estouro' : 'cp-saldo-ok');
        if (s.sobra < 0) {
            html += '<div class="cp-regra-alerta"><i class="fi fi-rr-triangle-warning" aria-hidden="true"></i>'
                + '<span>Aprovar este pedido estoura a rubrica em <strong>'
                + esc(fmtMoeda(-s.sobra)) + '</strong>. O teto é anual e o remanejamento '
                + 'entre exercícios é vedado.</span></div>';
        }
        return html + '</div>';
    }

    /**
     * O que esta pessoa já consumiu — com a ressalva escrita.
     *
     * O edital limita missão por pessoa (uma por ano, exceto o coordenador) e
     * dá ao coordenador um teto de 180 dias na vigência inteira do projeto.
     * Quem aprova não tem como somar isso de cabeça.
     *
     * A RESSALVA não é rodapé: esta soma só enxerga o que passou por este
     * sistema. Missão aprovada por fora — ou antes de a rede entrar aqui — não
     * aparece. Um número que parece completo e não é, num campo de
     * conformidade, é pior que número nenhum; então ele vem dito como o que é,
     * na mesma caixa, e não em letra miúda embaixo.
     */
    function historicoHTML(p) {
        const email = txt(p.beneficiario_email).toLowerCase();
        const nome = norm(p.beneficiario);
        if (!email && !nome) return '';

        const mesma = arr(estado.pedidos).filter(q => q && q.id !== p.id
            && PEDIDO_COMPROMETE.has(q.status)
            && (email ? txt(q.beneficiario_email).toLowerCase() === email
                      : norm(q.beneficiario) === nome));
        const noAno = mesma.filter(q => txt(q.ano) === txt(p.ano));
        const diasTotais = mesma.reduce((s, q) => s + diasDeViagem(q), 0);
        const diasEste = diasDeViagem(p);

        const plural = (n, s1, s2) => n + ' ' + (n === 1 ? s1 : s2);
        let html = '<div class="cp-dl-separator"></div><div class="cp-dl-section">'
            + '<div class="cp-dl-section-label">Histórico de '
            + esc(txt(p.beneficiario) || txt(p.beneficiario_email)) + '</div>';

        html += '<div class="cp-dl-row"><div class="cp-dl-label">Aprovados em '
            + esc(txt(p.ano)) + '</div><div class="cp-dl-value">'
            + esc(plural(noAno.length, 'pedido', 'pedidos')) + '</div></div>';
        html += '<div class="cp-dl-row"><div class="cp-dl-label">Dias fora, somados</div>'
            + '<div class="cp-dl-value">' + esc(plural(diasTotais, 'dia', 'dias'))
            + (diasEste ? ' · <span class="cp-hist-este">+' + diasEste
                          + ' neste pedido = ' + (diasTotais + diasEste) + '</span>' : '')
            + '</div></div>';

        html += '<p class="cp-hist-ressalva"><i class="fi fi-rr-info" aria-hidden="true"></i>'
            + '<span>Esta soma conta <strong>apenas o que passou por este sistema</strong>. '
            + 'Missão aprovada fora dele, ou antes de a Rede começar a usá-lo, não aparece '
            + 'aqui — confirme com a instituição antes de usar este número para aplicar '
            + 'limite do edital.</span></p>';
        return html + '</div>';
    }

    /**
     * A regra do item, para quem aprova.
     *
     * Quem PEDE via a norma inteira ao escolher o item: quem pode receber, o
     * que a rubrica paga, o teto, o prazo, a ressalva, e a lista do que aquela
     * rubrica NÃO paga. Quem APROVA não via nada disso — decidia de memória,
     * ou abrindo o edital em outra aba.
     *
     * É a assimetria mais cara desta tela: o pedido chega aqui com um número e
     * três anexos, e a pergunta que o Comitê Administrativo tem de responder é
     * justamente a normativa. Devolver custa uma semana de ida e volta.
     *
     * A fonte é a MESMA de `pedido-novo.js` (`CGT_PEDIDO_ITENS` e
     * `CGT_PEDIDO_VEDADOS`, levantados do Edital 13/2025) — as duas pontas
     * leem o mesmo levantamento, então não há como a tela de pedir e a de
     * aprovar discordarem na próxima retificação.
     */
    function regraHTML(p) {
        const rubrica = txt(p.rubrica);
        // Casa por `item_id` e cai no título para os pedidos gravados antes
        // desse campo. Ver o cabeçalho de `pedido-catalogo.js`.
        const it = window.CGT_PEDIDO_CATALOGO.achar(rubrica, p);
        const vedados = (window.CGT_PEDIDO_VEDADOS || {})[rubrica] || [];
        if (!it && !vedados.length) return '';

        let html = '<div class="cp-dl-separator"></div><div class="cp-dl-section">'
            + '<div class="cp-dl-section-label">A norma deste item</div>';

        if (it) {
            const p_ = (rot, v) => v
                ? '<div class="cp-regra-p"><strong>' + rot + '</strong> ' + esc(v) + '</div>' : '';
            html += p_('Quem pode receber:', it.quem)
                 +  p_('O que paga:', it.paga)
                 +  p_('Valor:', it.valor)
                 +  p_('Prazo:', it.prazo);
            if (it.alerta) {
                html += '<div class="cp-regra-alerta"><i class="fi fi-rr-triangle-warning" aria-hidden="true"></i>'
                     + '<span>' + esc(it.alerta) + '</span></div>';
            }
            // O que o edital manda anexar PARA ESTE ITEM, conferido contra o
            // que veio. Aprovar sem um documento que o edital exige é o
            // caminho mais curto para a glosa — e quem aprova não tem como
            // saber a lista de cor: são 84 itens, cada um com a sua.
            const exigidos = arr(it.docs);
            if (exigidos.length) {
                const anexados = arr(p.attachments).map(a => norm((a && (a.label || a.name)) || ''));
                html += '<div class="cp-regra-docs"><strong>Documentos que o edital exige:</strong><ul>'
                    + exigidos.map(d => {
                        const veio = anexados.some(a => a.includes(norm(d).slice(0, 24)));
                        return '<li class="' + (veio ? 'cp-regra-doc-ok' : 'cp-regra-doc-falta') + '">'
                            + '<i class="fi fi-rr-' + (veio ? 'check' : 'cross-small') + '" aria-hidden="true"></i>'
                            + '<span>' + esc(d) + '</span></li>';
                    }).join('')
                    + '</ul><span class="cp-regra-nota">A conferência é pelo rótulo do anexo — '
                    + 'confirme abrindo cada documento.</span></div>';
            }
        }

        if (vedados.length) {
            html += '<details class="cp-vedados"><summary>'
                + '<i class="fi fi-rr-ban" aria-hidden="true"></i> O que esta rubrica <strong>não paga</strong>'
                + '<span class="cp-vedados-n">' + vedados.length + '</span></summary><ul>'
                + vedados.map(v => '<li><strong>' + esc(v.item) + '</strong>'
                    + (v.porque ? '<span>' + esc(v.porque) + '</span>' : '') + '</li>').join('')
                + '</ul></details>';
        }

        return html + '</div>';
    }

    /**
     * A memória de cálculo, que era `[object Object]`.
     *
     * `campos_valores` é uma lista de `{nome, valor}` despejada na tela, e o
     * despejo passava qualquer coisa por `String()`. Objeto virava
     * `[object Object]` — e o objeto em questão é justamente a peça mais útil
     * para quem aprova: quantas diárias, de que grupo de país, a que câmbio,
     * de que dia.
     *
     * Pior: logo abaixo há uma heurística que tenta ADIVINHAR o grupo da
     * diária a partir do valor, testando cotações até uma bater. Ela nasceu
     * quando o pedido não trazia a conta. Agora traz — e a tela destruía o
     * dado explícito enquanto reconstituía o mesmo dado por tentativa.
     */
    /** As parcelas da conta, ou lista vazia quando o pedido nao traz memoria. */
    function parcelasDaConta(p) {
        const m = p && p.memoria_calculo;
        if (!m || typeof m !== 'object') return [];
        return arr(m.linhas).filter(l => l && (l.rotulo || l.valor));
    }

    /**
     * @param p       o pedido
     * @param nu      `true` devolve so' a tabela, sem a moldura de secao — e'
     *                a forma que entra recolhida dentro do Total.
     */
    function memoriaHTML(p, nu) {
        const m = p && p.memoria_calculo;
        if (!m || typeof m !== 'object') return '';
        const linhas = parcelasDaConta(p);
        if (!linhas.length) return '';

        const dinheiro = (v) => fmtMoeda(Number(v) || 0);
        let html = (nu ? '' : '<div class="cp-dl-separator"></div><div class="cp-dl-section">'
            + '<div class="cp-dl-section-label">Memória de cálculo</div>')
            + '<table class="cp-mem"><tbody>'
            + linhas.map(l => '<tr><th>' + esc(txt(l.rotulo)) + '</th>'
                + '<td>' + esc(txt(l.detalhe)) + '</td>'
                + '<td class="cp-mem-num">' + esc(dinheiro(l.valor)) + '</td></tr>').join('');

        const pessoas = Number(p.participantes) || 1;
        if (pessoas > 1 && m.por_pessoa) {
            html += '<tr class="cp-mem-sub"><th>Por pessoa</th><td></td>'
                + '<td class="cp-mem-num">' + esc(dinheiro(m.por_pessoa)) + '</td></tr>'
                + '<tr class="cp-mem-tot"><th>' + pessoas + ' pessoas</th><td></td>'
                + '<td class="cp-mem-num">' + esc(dinheiro(m.total)) + '</td></tr>';
        } else if (m.total) {
            html += '<tr class="cp-mem-tot"><th>Total da conta</th><td></td>'
                + '<td class="cp-mem-num">' + esc(dinheiro(m.total)) + '</td></tr>';
        }
        html += '</tbody></table>';

        // O câmbio com a PROCEDÊNCIA. "R$ 5,20" tanto pode ser o fechamento do
        // Banco Central de um dia quanto um número que alguém teclou, e quem
        // aprova precisa saber qual dos dois está assinando.
        const cambio = Number(m.cambio) || Number(p.cambio) || 0;
        if (cambio) {
            const taxa = cambio.toLocaleString('pt-BR',
                { minimumFractionDigits: 4, maximumFractionDigits: 4 });
            const fonte = txt(m.cambio_fonte || p.cambio_fonte);
            const dia = txt(m.cambio_data || p.cambio_data);
            html += '<p class="cp-mem-nota">Convertido a <strong>R$ ' + esc(taxa) + '</strong> por dólar — '
                + (fonte === 'ptax'
                    ? 'cotação de fechamento do Banco Central'
                      + (dia ? ' em ' + esc(dia.split('-').reverse().join('/')) : '') + '.'
                    : fonte === 'edital'
                      ? '<strong>premissa do edital</strong>, não a taxa do dia: a consulta ao '
                        + 'Banco Central não respondeu quando o pedido foi montado.'
                      : 'origem não registrada — pedido montado antes de o sistema gravar a procedência.')
                + '</p>';
        }
        return html + (nu ? '' : '</div>');
    }

    /* ---------- Painel: coluna esquerda (dados do pedido) ---------- */
    function colunaEsquerda(p, valorTotal) {
        let html = '';
        const cv = arr(p.campos_valores).filter(c =>
            c && c.valor !== undefined && c.valor !== null && c.valor !== '' && c.valor !== 0 && c.nome !== 'Rubrica'
            // Objeto e lista NUNCA vão para a tela por `String()`: o resultado
            // é `[object Object]`, que não informa nada e ainda parece defeito
            // do sistema. Quem tem forma própria — `memoria_calculo` — ganha
            // seção própria; o que não tiver fica de fora até ganhar uma.
            && typeof c.valor !== 'object');

        const fmtVal = (c) => {
            const v = c.valor;
            if (typeof v === 'number') {
                // O original so olhava o nome do campo, entao uma contagem
                // ("Diárias: 10") saia formatada como R$ 10,00. Aqui o campo
                // tambem precisa ter caido no grupo "valores".
                if (isCampoMonetario(c.nome) && classificarCampo(c.nome, v) === 'valores') {
                    return 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2 });
                }
                return v.toLocaleString('pt-BR', { minimumFractionDigits: v % 1 !== 0 ? 2 : 0 });
            }
            // Data ISO é formato de banco. Quem aprova lê 01/07/2026.
            return dataBR(v);
        };
        const linha = (label, valor, money) =>
            `<div class="cp-dl-row"><div class="cp-dl-label">${esc(label)}</div>` +
            `<div class="cp-dl-value${money ? ' cp-dl-value--money' : ''}">${esc(valor)}</div></div>`;

        if (cv.length) {
            const grupos = { identificacao: [], viagem: [], valores: [] };
            cv.forEach(c => grupos[classificarCampo(c.nome, c.valor)].push(c));

            // ── Identificação ──
            if (grupos.identificacao.length) {
                html += '<div class="cp-dl-section"><div class="cp-dl-section-label">Identificação</div>';
                const campos = grupos.identificacao;
                const acha = (kw) => campos.find(c => norm(c.nome).includes(kw));
                const beneficiario = acha('benefici');
                const cargo        = acha('cargo') || acha('vinculo');
                const objetivo     = acha('objetivo');
                const ano          = acha('ano');
                const universidade = acha('universidade') || acha('ies');
                const programa     = acha('programa') || acha('ppg');
                const feitos = new Set();
                campos.forEach(c => {
                    if (feitos.has(c.nome)) return;
                    if (c === universidade && programa && !feitos.has(programa.nome)) {
                        html += linha('Programa de Pós-Graduação', fmtVal(c) + ' · ' + fmtVal(programa), false);
                        feitos.add(c.nome); feitos.add(programa.nome); return;
                    }
                    if (c === programa && universidade && feitos.has(universidade.nome)) return;
                    if (c === beneficiario && cargo && !feitos.has(cargo.nome)) {
                        html += linha('Beneficiário', fmtVal(c) + ' · ' + fmtVal(cargo), false);
                        feitos.add(c.nome); feitos.add(cargo.nome); return;
                    }
                    if (c === cargo && beneficiario && feitos.has(beneficiario.nome)) return;
                    if (c === objetivo && ano && !feitos.has(ano.nome)) {
                        html += linha('Objetivo', fmtVal(c) + ' · Ano ' + fmtVal(ano), false);
                        feitos.add(c.nome); feitos.add(ano.nome); return;
                    }
                    if (c === ano && objetivo && feitos.has(objetivo.nome)) return;
                    html += linha(rotuloCampo(c.nome), fmtVal(c), false);
                    feitos.add(c.nome);
                });
                html += '</div>';
            }

            // ── Viagem / Evento ──
            if (grupos.viagem.length) {
                html += '<div class="cp-dl-separator"></div>';
                html += '<div class="cp-dl-section"><div class="cp-dl-section-label">Viagem / Evento</div>';
                const campos = grupos.viagem;
                const acha = (kw) => campos.find(c => norm(c.nome).includes(kw));
                const pais = acha('pais'), cidade = acha('cidade');
                // `data_ida`/`data_volta` são os nomes que o formulário grava;
                // `saida`/`retorno` são os da vitrine, que ainda podem estar em
                // pedido antigo. Os dois pares caem na mesma linha de Período —
                // sem isto, as datas escorriam para o rodapé genérico e saíam
                // como `data_ida  2026-07-01`, rótulo e formato de banco.
                const saida = acha('data_ida') || acha('saida');
                const retorno = acha('data_volta') || acha('retorno');
                const diarias = acha('diaria');
                const feitos = new Set();
                if (pais && cidade) {
                    html += linha('Destino', fmtVal(cidade) + ', ' + fmtVal(pais), false);
                    feitos.add(pais.nome); feitos.add(cidade.nome);
                }
                if (saida && retorno) {
                    let v = fmtVal(saida) + ' — ' + fmtVal(retorno);
                    // Quantos dias, contando ida e volta. É o número contra o
                    // qual o prazo do edital se confere, e ninguém o faz de
                    // cabeça a partir de duas datas.
                    const d = diasDeViagem({ data_ida: saida.valor, data_volta: retorno.valor });
                    if (d) v += ' · ' + d + (d === 1 ? ' dia' : ' dias');
                    if (diarias) { v += ' (' + fmtVal(diarias) + ' diárias)'; feitos.add(diarias.nome); }
                    html += linha('Período', v, false);
                    feitos.add(saida.nome); feitos.add(retorno.nome);
                }
                campos.forEach(c => {
                    if (feitos.has(c.nome)) return;
                    html += linha(rotuloCampo(c.nome), fmtVal(c), false);
                    feitos.add(c.nome);
                });
                html += '</div>';
            }

            // ── Valores ──
            if (grupos.valores.length) {
                html += '<div class="cp-dl-separator"></div>';
                html += '<div class="cp-dl-section"><div class="cp-dl-section-label">Valores</div>';

                const valorDe = (kw) => { const c = cv.find(x => norm(x.nome).includes(kw)); return c ? c.valor : null; };
                const pais      = valorDe('pais');
                const cidade    = valorDe('cidade');
                const nDiarias  = Number(valorDe('diaria')) || 0;
                const paisNorm  = pais ? norm(pais) : '';
                const cotacoes  = (p.cotacoes && typeof p.cotacoes === 'object') ? p.cotacoes : {};
                const cotUSD    = Number(cotacoes.USD) || COTACAO_USD_PADRAO;
                const moedaPais = paisNorm ? (MOEDA_PAIS[paisNorm] || 'USD') : null;

                // Tenta reconstituir o grupo de diaria da Portaria a partir do
                // valor informado. So roda com destino exterior e diarias > 0.
                let grupoPais = null;
                if (paisNorm && paisNorm !== 'brasil' && nDiarias > 0) {
                    const campoDiaria = cv.find(x => /valor.*diaria|diaria.*valor/.test(norm(x.nome)));
                    if (campoDiaria && typeof campoDiaria.valor === 'number' && campoDiaria.valor > 0) {
                        for (const gr of GRUPOS_DIARIA) {
                            const esperado = nDiarias * gr.v * cotUSD;
                            if (Math.abs(esperado - campoDiaria.valor) / campoDiaria.valor < 0.05) {
                                grupoPais = { g: gr.g, v: gr.v, cot: cotUSD }; break;
                            }
                        }
                        if (!grupoPais) {
                            for (const gr of GRUPOS_DIARIA) {
                                const cot = campoDiaria.valor / (nDiarias * gr.v);
                                if (cot >= 3 && cot <= 10) { grupoPais = { g: gr.g, v: gr.v, cot }; break; }
                            }
                        }
                    }
                }

                grupos.valores.forEach(c => {
                    const n = norm(c.nome);
                    let info = '';
                    if (/valor.*diaria|diaria.*valor/.test(n) && typeof c.valor === 'number' && c.valor > 0) {
                        if (grupoPais && nDiarias) {
                            const totalUSD = nDiarias * grupoPais.v;
                            info = `Grupo ${esc(grupoPais.g)} · USD ${grupoPais.v}/dia × ${nDiarias} = USD ` +
                                   `${totalUSD.toLocaleString('pt-BR')} × R$ ${grupoPais.cot.toFixed(2)}`;
                        } else if (paisNorm === 'brasil' && nDiarias) {
                            info = `Nacional · R$ 320/dia × ${nDiarias} diárias`;
                        } else if (nDiarias && paisNorm) {
                            info = `${nDiarias} diárias · ${esc(pais)}`;
                        }
                    } else if (/adicional.*local|auxilio.*local|instalac/.test(n) &&
                               typeof c.valor === 'number' && c.valor > 0 && moedaPais) {
                        const valOrig = VAL_ADICIONAL[moedaPais] || 400;
                        const cotMoeda = c.valor / valOrig;
                        info = (cidade ? `${esc(cidade)} · ` : '') +
                               `${moedaPais} ${valOrig.toLocaleString('pt-BR')}/mês × R$ ${cotMoeda.toFixed(2)}`;
                    } else if (/seguro/.test(n) && typeof c.valor === 'number' && c.valor > 0 && nDiarias) {
                        info = `Estimativa para ${nDiarias} dia${nDiarias !== 1 ? 's' : ''} no exterior`;
                    }

                    if (info) {
                        html += `<div class="cp-dl-row"><div class="cp-dl-label">${esc(rotuloCampo(c.nome))}</div>` +
                                `<div class="cp-dl-value cp-dl-value--money">${esc(fmtVal(c))}` +
                                `<div style="font-size:11px;color:var(--color-text-mid);font-weight:400;margin-top:2px;">${info}</div>` +
                                `</div></div>`;
                    } else {
                        html += linha(rotuloCampo(c.nome), fmtVal(c), true);
                    }
                });

                if (valorTotal > 0) {
                    // O total ABRE a conta quando ele e' soma de varias
                    // parcelas — deslocamento, diarias, seguro, instalacao.
                    //
                    // Recolhido de proposito: a pergunta de quem aprova comeca
                    // em "quanto e'", e o detalhamento so' interessa a quem
                    // desconfiou do numero. Aberto sempre, empurra a norma e os
                    // documentos para baixo da dobra em todo pedido.
                    //
                    // `<details>` e nao um botao com script: o teclado, o Enter
                    // e o leitor de tela ja' sabem lidar com ele, e o estado
                    // aberto sobrevive a impressao da pagina.
                    //
                    // Uma parcela so' NAO ganha o "+": abrir para ver a mesma
                    // linha que ja' esta' na frente e' promessa que nao se
                    // cumpre.
                    const parcelas = parcelasDaConta(p);
                    if (parcelas.length > 1) {
                        html += `<details class="cp-total-det" id="cp-total-det">
                            <summary class="cp-dl-total">
                                <span class="cp-dl-total-label">
                                    <span class="cp-total-mais" aria-hidden="true"></span>Total
                                </span>
                                <span class="cp-dl-total-val">${esc(fmtMoeda(valorTotal))}</span>
                            </summary>
                            <div class="cp-total-corpo">${memoriaHTML(p, true)}</div>
                        </details>`;
                    } else {
                        html += `<div class="cp-dl-total">
                            <span class="cp-dl-total-label">Total</span>
                            <span class="cp-dl-total-val">${esc(fmtMoeda(valorTotal))}</span>
                        </div>`;
                    }
                }
                html += '</div>';
            }
        }

        // A ordem é a das perguntas de quem aprova, e não a do documento no
        // banco: o que é → quanto dá e como → posso pagar isto → cabe no
        // orçamento → esta pessoa já usou quanto.
        // A memoria so' vira secao propria quando NAO coube no Total — pedido
        // sem bloco de Valores, ou com uma parcela so'. Duas copias da mesma
        // tabela na mesma tela seria a terceira vez que este arquivo faz isso.
        if (parcelasDaConta(p).length <= 1 || !cv.length) html += memoriaHTML(p);
        html += regraHTML(p);
        // Saldo e histórico são de quem decide. Para quem só acompanha o
        // próprio pedido, o saldo da rubrica da rede inteira não é assunto —
        // e `orcamento` nem chega a ser lido.
        if (PODE_ACOMPANHAR) {
            html += saldoHTML(p);
            html += historicoHTML(p);
        }

        // Solicitante
        html += '<div class="cp-dl-separator"></div>';
        html += `<div class="cp-solicitante">
                <div class="cp-solicitante-avatar">${esc(getIniciais(p.clientName))}</div>
                <div>
                    <div class="cp-solicitante-nome">${esc(p.clientName || '—')}</div>
                    <div class="cp-solicitante-email">${esc(p.clientContact || '—')}</div>
                </div>
            </div>`;

        if (p.observacoes) {
            html += '<div class="cp-dl-separator"></div>';
            html += `<div class="cp-dl-section">
                <div class="cp-dl-section-label">Observações</div>
                <div style="font-size:13px;color:var(--color-text);white-space:pre-wrap;padding:4px 0;">${esc(p.observacoes)}</div>
            </div>`;
        }

        return html;
    }

    /* ---------- Painel: coluna direita (documentos, motivo, historico) ---------- */
    function colunaDireita(p) {
        let html = '';

        // A trava vem ANTES das listas, e não depois: é a resposta para "por
        // que o botão Aprovar está apagado", e quem a procura olha para os
        // documentos. Embaixo de uma lista de dez anexos ela ficaria fora da
        // tela — que é o mesmo que não existir.
        const trava = travaDeAprovacao(p);
        if (trava) {
            html += '<div class="cp-regra-alerta" id="cp-trava-aprovar">'
                + '<i class="fi fi-rr-triangle-warning" aria-hidden="true"></i>'
                + '<span><strong>Documentação em aberto:</strong> ' + esc(trava.resumo)
                + '. O pedido não pode ser aprovado enquanto houver pendência — decida '
                + 'cada documento abaixo, ou devolva o pedido para o autor corrigir.</span></div>';
        }

        const anexos = arr(p.attachments);
        const prestDocs = arr(p.prestacao && p.prestacao.documentos);
        const temPrest = prestDocs.length > 0 &&
            ['prest_em_analise', 'prest_pendencia', 'prest_pendente', 'prest_aprovada'].includes(p.status);

        if (anexos.length) {
            // `em_analise` entra junto: desde que as duas etiquetas viraram
            // "Aguardando aprovacao", um pedido que alguem pegou para analisar
            // aparecia como esperando decisao e nao oferecia botao nenhum.
            const revisar = (p.status === 'enviado' || p.status === 'em_analise') && PODE_APROVAR;
            const itens = anexos.map((a, i) => {
                const isStr = typeof a === 'string';
                const idArq = isStr ? a : (a && (a.id || a.arquivo_id || a.arquivo));
                const urlArq = (a && a.url) || (idArq ? '/api/files/' + idArq : '');
                return {
                    idx: i,
                    nome: isStr ? ('Anexo ' + (i + 1)) : ((a && (a.label || a.name)) || ('Anexo ' + (i + 1))),
                    url: urlArq,
                    status: (a && a.status) || 'pendente',
                    justificativaRejeicao: a && a.justificativaRejeicao,
                    showActions: revisar,
                    actionClass: 'cp-att-action',
                };
            });
            const variante = p.status === 'devolvido' ? 'rejeitado'
                : (p.status === 'aprovado' || (typeof p.status === 'string' && p.status.startsWith('prest_'))) ? 'aprovado'
                : 'pendente';
            html += renderDocList({
                titulo: 'Documentos do pedido',
                itens,
                variante,
                open: p.status === 'enviado' || p.status === 'devolvido',
                rejectAreaId: revisar ? 'att-reject' : null,
                aprovarTodosBtnId: revisar ? 'aprovar-todos-att' : null,
            });
        }

        if (temPrest) {
            const revisar = p.status === 'prest_em_analise' && PODE_APROVAR;
            const itens = prestDocs.map((d, i) => {
                const isStr = typeof d === 'string';
                const idArq = isStr ? d : (d && (d.id || d.arquivo_id || d.arquivo));
                const urlArq = (d && d.url) || (idArq ? '/api/files/' + idArq : '');
                return {
                    idx: i,
                    nome: isStr ? ('Documento ' + (i + 1)) : ((d && d.nome) || ('Documento ' + (i + 1))),
                    url: urlArq,
                    status: d && d.status,
                    justificativaRejeicao: d && d.justificativaRejeicao,
                    showActions: revisar && !!urlArq,
                    avaliadoPor: d && d.avaliado_nome,
                    actionClass: 'cp-prest-action',
                };
            });
            html += renderDocList({
                titulo: 'Documentos da prestação de contas',
                itens,
                variante: p.status === 'prest_aprovada' ? 'aprovado' : 'prestacao',
                open: p.status !== 'prest_aprovada',
                rejectAreaId: revisar ? 'prest-reject' : null,
            });
        }

        if (!anexos.length && !temPrest) {
            html += '<div class="cp-doc-list-empty">Nenhum documento anexado a este pedido.</div>';
        }

        if (p.status === 'enviado' && PODE_APROVAR) {
            html += '<textarea class="cp-motivo-input" id="motivo-rejeicao" aria-label="Motivo da devolução do pedido" placeholder="Descreva o motivo da devolução..." style="margin-top:12px;"></textarea>';
            html += '<button id="confirmar-rejeicao-pedido" class="cp-doc-list-reject-btn" style="display:none;margin-top:6px;">Confirmar devolução</button>';
        }

        const motivo = p.motivoDevolucao || p.motivoRejeicao;
        if ((p.status === 'devolvido' || p.status === 'rejeitado') && motivo) {
            html += `<h4>${p.status === 'devolvido' ? 'Motivo da devolução' : 'Motivo da rejeição'}</h4>
                <div class="cp-dado" style="background:#fdecea;border-radius:var(--radius-sm);padding:10px 14px;">
                    <div class="cp-dado-valor" style="color:#c62828;">${esc(motivo)}</div>
                </div>`;
        }

        const historico = arr(p.historico);
        if (historico.length) {
            const rotuloDoc = (raw, acao) => {
                if (!raw) return '';
                if (/^doc_pedido_/.test(txt(acao))) {
                    const hit = arr(p.attachments).find(a => a && (a.name === raw || a.label === raw));
                    if (hit) return hit.label || hit.name;
                }
                if (/^doc_(aprovado|rejeitado)$/.test(txt(acao))) {
                    const hit = arr(p.prestacao && p.prestacao.documentos).find(d => d && d.nome === raw);
                    if (hit) return hit.nome;
                }
                return raw;
            };
            // A trilha e' gravada com push: a linha mais nova cai no FIM do
            // array. Quem abre o pedido quer saber o que acabou de acontecer,
            // e lia primeiro o cadastro de meses atras. Inverte-se so' aqui, na
            // exibicao: `p.historico` continua em ordem cronologica, que e' o
            // que toda gravacao com `concat` mais adiante pressupoe.
            const linhas = historico.slice().reverse();
            html += '<h4>Histórico</h4><div class="cp-timeline-v2">';
            linhas.forEach((h, i) => {
                const item = h || {};
                // Mostrava o SOLICITANTE em toda linha: testava `item.por` e
                // imprimia `p.clientName`. Aprovacao, devolucao e recusa
                // apareciam assinadas por quem tinha pedido — exatamente o
                // contrario do que a trilha existe para dizer.
                const quem = quemAgiu(item);
                const acao = ACAO_LABEL[item.acao] || txt(item.acao).replace(/_/g, ' ');
                const doc = rotuloDoc(item.doc, item.acao);
                const just = item.justificativa || item.motivo;
                html += `<div class="cp-tl-item">
                    <div class="cp-tl-dot-col">
                        <div class="cp-tl-dot ${timelineDotClass(item.acao)}"></div>
                        ${i === linhas.length - 1 ? '' : '<div class="cp-tl-line"></div>'}
                    </div>
                    <div class="cp-tl-content">
                        <div class="cp-tl-action">${esc(acao)}${doc ? ` · <span class="cp-tl-doc">${esc(doc)}</span>` : ''}</div>
                        <div class="cp-tl-date">${esc(dataHora(item.em))}${quem ? ' · ' + esc(quem) : ''}</div>
                        ${just ? `<div class="cp-tl-motivo"><strong>Motivo:</strong> ${esc(just)}</div>` : ''}
                    </div>
                </div>`;
            });
            html += '</div>';
        }

        return html;
    }

    /* ---------- Painel lateral ---------- */
    function fecharPainel() {
        const overlay = document.getElementById('cp-overlay');
        const painel = document.getElementById('cp-painel');
        if (overlay) overlay.classList.remove('open');
        if (painel) painel.classList.remove('open');
    }

    function abrirPainel(id) {
        const p = estado.pedidos.find(x => x.id === id);
        if (!p) return;
        const overlay = document.getElementById('cp-overlay');
        const painel = document.getElementById('cp-painel');
        const header = document.getElementById('painel-header');
        const body = document.getElementById('painel-body');
        if (!overlay || !painel || !header || !body) return;

        const sc = SC[p.status] || SC.enviado;
        const valorTotal = somarValores(p);
        // O original usava o nome da rede como titulo; sem rede, entra a IES.
        const titulo = getCv(p, 'universidade', 'ies') || p.ies || 'Pedido';
        // O cabeçalho e a coluna da direita leem a MESMA trava: o botão fica
        // apagado exatamente quando o aviso está escrito lá embaixo.
        const trava = travaDeAprovacao(p);

        header.innerHTML = `
            <div class="cp-painel-header-top">
                <div class="cp-painel-header-left">
                    <h3 class="cp-painel-titulo">${esc(titulo)}</h3>
                    <span class="cp-painel-subtitulo">${[codigo(p), p.rubrica || '', dataCurta(p.criadoEm)]
                        .filter(Boolean).map(x => esc(x)).join(' · ')}</span>
                </div>
                <div class="cp-painel-header-right">
                    <span class="tb-badge ${sc.tb}">${esc(sc.t)}</span>
                    ${parcelasDaConta(p).length > 1 ? `
                    <button type="button" class="cp-valor-total cp-valor-detalhar"
                            id="cp-detalhar" aria-expanded="false"
                            aria-controls="cp-total-det"
                            title="Ver diárias, passagem, seguro e demais parcelas">
                        <span class="cp-total-mais" aria-hidden="true"></span>
                        <span class="cp-valor-total-label">Total </span>${esc(fmtMoeda(valorTotal))}
                    </button>` : `
                    <span class="cp-valor-total">
                        <span class="cp-valor-total-label">Total </span>${esc(fmtMoeda(valorTotal))}
                    </span>`}
                    ${p.status === 'enviado' && PODE_APROVAR ? `
                        <button type="button" class="mb-btn cp-btn-devolver" id="btn-rejeitar">
                            <i class="fi fi-rr-arrow-left" aria-hidden="true"></i> Devolver</button>
                        <button type="button" class="mb-btn mb-btn-primario" id="btn-aprovar"
                            ${trava ? 'disabled aria-describedby="cp-trava-aprovar" title="'
                                + esc(trava.motivo) + '"' : ''}>
                            <i class="fi fi-rr-check" aria-hidden="true"></i> Aprovar</button>
                    ` : ''}
                    ${meuEEditavel(p) ? `
                        <button type="button" class="mb-btn mb-btn-primario" id="btn-corrigir">
                            <i class="fi fi-rr-edit" aria-hidden="true"></i> ${esc(rotuloReabrir(p))}</button>
                    ` : ''}
                    ${minhaPrestacao(p) ? `
                        <button type="button" class="mb-btn mb-btn-primario" id="btn-prestar">
                            <i class="fi fi-rr-receipt" aria-hidden="true"></i> Prestar contas</button>
                    ` : ''}
                    <button class="cp-painel-close" id="painel-close" aria-label="Fechar o painel"><i class="fi fi-rr-cross" aria-hidden="true"></i></button>
                </div>
            </div>`;

        body.innerHTML =
            `<div class="cp-painel-col-left">${colunaEsquerda(p, valorTotal)}</div>` +
            `<div class="cp-painel-col-right">${colunaDireita(p)}</div>`;

        ligarAcoesPainel(p);

        overlay.classList.add('open');
        painel.classList.add('open');
    }

    /* ---------- Painel: acoes de revisao (escrevem no pedido da rede) ------- */
    function ligarAcoesPainel(p) {
        const close = document.getElementById('painel-close');
        if (close) close.addEventListener('click', fecharPainel);

        // O botao do AUTOR, no mesmo lugar em que ele acabou de ler o motivo
        // da devolucao. Sem ele, corrigir exigia fechar o painel e procurar o
        // botao na linha da lista — com o motivo ja' fora da vista.
        const corrigir = document.getElementById('btn-corrigir');
        if (corrigir) corrigir.addEventListener('click', () => reabrirParaAutor(p.id));

        // O total do cabecalho abre a memoria que ja' existe no corpo.
        //
        // A tabela NAO e' repetida aqui. Ela mora recolhida dentro do bloco de
        // Valores, e o comentario daquele trecho ja' avisa que duas copias da
        // mesma tabela na mesma tela seria a terceira vez que este arquivo faz
        // isso. O que faltava era a porta: o total do cabecalho e' o numero que
        // quem aprova olha primeiro, e ele nao dizia que havia detalhe atras —
        // a memoria ficava a uma rolagem de distancia, sem nada anuncia-la.
        const detalhar = document.getElementById('cp-detalhar');
        if (detalhar) detalhar.addEventListener('click', () => {
            const det = document.getElementById('cp-total-det');
            if (!det) return;
            det.open = true;
            detalhar.setAttribute('aria-expanded', 'true');
            if (det.scrollIntoView) det.scrollIntoView({ block: 'center', behavior: 'smooth' });
            const foco = det.querySelector('summary');
            if (foco) foco.focus({ preventScroll: true });
        });

        const prestar = document.getElementById('btn-prestar');
        if (prestar) prestar.addEventListener('click', () => prestarContas(p.id));

        if (p.status === 'enviado' && PODE_APROVAR) {
            const btnAprovar = document.getElementById('btn-aprovar');
            if (btnAprovar) btnAprovar.addEventListener('click', () => aprovar(p.id));

            const btnRejeitar = document.getElementById('btn-rejeitar');
            if (btnRejeitar) btnRejeitar.addEventListener('click', () => {
                const motivo = document.getElementById('motivo-rejeicao');
                const confirmar = document.getElementById('confirmar-rejeicao-pedido');
                if (motivo) { motivo.style.display = 'block'; motivo.focus(); }
                if (confirmar) confirmar.style.display = 'inline-block';
            });

            const confirmar = document.getElementById('confirmar-rejeicao-pedido');
            if (confirmar) confirmar.addEventListener('click', () => {
                const motivo = document.getElementById('motivo-rejeicao');
                const texto = motivo && motivo.value.trim();
                if (!texto) { if (motivo) motivo.focus(); return; }
                devolver(p.id, texto);
            });
        }

        const btnTodos = document.getElementById('aprovar-todos-att');
        if (btnTodos) btnTodos.addEventListener('click', () => aprovarTodosAnexos(p.id, btnTodos));

        ligarRevisaoDocs({
            seletorLista: '.cp-doc-list:not(.cp-doc-list--prestacao)',
            areaId: 'att-reject',
            avaliar: (idx, status, just) => avaliarAnexo(p.id, idx, status, just),
        });
        ligarRevisaoDocs({
            seletorLista: '.cp-doc-list--prestacao',
            areaId: 'prest-reject',
            avaliar: (idx, status, just) => avaliarDocPrestacao(p.id, idx, status, just),
        });
    }

    /** Aprovar/rejeitar por documento: o rejeitar abre a caixa de justificativa. */
    function ligarRevisaoDocs({ seletorLista, areaId, avaliar }) {
        let rejeitando = null;

        document.querySelectorAll(`${seletorLista} .cp-doc-btn--aprovar`).forEach(btn => {
            btn.addEventListener('click', () => {
                if (rejeitando !== null) return;
                btn.classList.add('cp-doc-btn--aprovado');
                avaliar(parseInt(btn.dataset.idx, 10), 'aprovado');
            });
        });

        document.querySelectorAll(`${seletorLista} .cp-doc-btn--desfazer`).forEach(btn => {
            btn.addEventListener('click', () => {
                if (rejeitando !== null) return;
                btn.disabled = true;
                avaliar(parseInt(btn.dataset.idx, 10), 'pendente');
            });
        });

        document.querySelectorAll(`${seletorLista} .cp-doc-btn--rejeitar`).forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.dataset.idx, 10);
                const area = document.getElementById(areaId);
                const motivo = document.getElementById(areaId + '-motivo');
                if (rejeitando === idx && btn.classList.contains('cp-doc-btn--rejeitado')) {
                    btn.classList.remove('cp-doc-btn--rejeitado');
                    rejeitando = null;
                    if (area) area.setAttribute('hidden', '');
                    if (motivo) motivo.value = '';
                } else if (rejeitando === null) {
                    btn.classList.add('cp-doc-btn--rejeitado');
                    rejeitando = idx;
                    if (area) area.removeAttribute('hidden');
                    if (motivo) motivo.focus();
                }
            });
        });

        const confirmar = document.getElementById(areaId + '-confirmar');
        if (confirmar) confirmar.addEventListener('click', () => {
            const input = document.getElementById(areaId + '-motivo');
            const texto = input && input.value.trim();
            if (!texto) { if (input) input.focus(); return; }
            if (rejeitando === null) return;
            avaliar(rejeitando, 'rejeitado', texto);
        });
    }

    async function avaliarAnexo(pedidoId, idx, status, justificativa) {
        const p = estado.pedidos.find(x => x.id === pedidoId);
        if (!p) return;
        const anexos = arr(p.attachments).map(a => Object.assign({}, a));
        if (!anexos[idx]) return;
        const antes = anexos[idx].status || 'pendente';
        anexos[idx].status = status;
        if (justificativa) anexos[idx].justificativaRejeicao = justificativa;
        // Voltando a pendente, o motivo da rejeicao sai junto: ele explicava
        // uma decisao que deixou de existir, e deixado ali reapareceria na
        // proxima rejeicao como se fosse o motivo dela.
        if (status === 'pendente') delete anexos[idx].justificativaRejeicao;

        const historico = arr(p.historico).slice();
        // Desfazer NAO apaga a avaliacao anterior da trilha — acrescenta uma
        // linha. Quem audita precisa ver que houve um aprovado e um recuo, e
        // nao uma tela onde nada aconteceu.
        const entrada = {
            acao: status === 'pendente' ? 'doc_pedido_avaliacao_desfeita' : `doc_pedido_${status}`,
            doc: anexos[idx].label || anexos[idx].name || '',
            por: autorDaAcao().uid,
            por_nome: autorDaAcao().nome,
            em: new Date().toISOString(),
        };
        if (status === 'pendente') entrada.detalhe = `estava ${antes}`;
        if (justificativa) entrada.justificativa = justificativa;
        historico.push(entrada);

        try {
            await gravar(pedidoId, { attachments: anexos, historico });
            p.attachments = anexos;
            p.historico = historico;
            mostrarStatus(status === 'pendente'
                ? 'Avaliacao desfeita — o documento voltou a pendente'
                : `Documento ${status === 'aprovado' ? 'aprovado' : 'rejeitado'}`);
            abrirPainel(pedidoId);
        } catch (e) {
            console.error(e);
            mostrarStatus(explicavel(e) ? e.message : 'Erro ao avaliar documento.', true);
        }
    }

    async function aprovarTodosAnexos(pedidoId, btn) {
        const p = estado.pedidos.find(x => x.id === pedidoId);
        if (!p) return;
        btn.disabled = true;
        btn.textContent = 'Aprovando...';
        const anexos = arr(p.attachments).map(a => Object.assign({}, a));
        const historico = arr(p.historico).slice();
        let mudou = false;
        anexos.forEach((a, i) => {
            if ((a.status || 'pendente') === 'pendente') {
                anexos[i].status = 'aprovado';
                historico.push({
                    acao: 'doc_pedido_aprovado',
                    doc: a.label || a.name || '',
                    por: autorDaAcao().uid,
                    por_nome: autorDaAcao().nome,
                    em: new Date().toISOString(),
                });
                mudou = true;
            }
        });
        if (!mudou) { btn.disabled = false; btn.textContent = 'Aprovar todos'; return; }

        try {
            await gravar(pedidoId, { attachments: anexos, historico });
            p.attachments = anexos;
            p.historico = historico;
            mostrarStatus('Todos os documentos aprovados!');
            abrirPainel(pedidoId);
            render();
        } catch (e) {
            console.error(e);
            mostrarStatus(explicavel(e) ? e.message : 'Erro ao aprovar documentos.', true);
            btn.disabled = false;
            btn.textContent = 'Aprovar todos';
        }
    }

    async function avaliarDocPrestacao(pedidoId, idx, status, justificativa) {
        const p = estado.pedidos.find(x => x.id === pedidoId);
        if (!p) return;
        const docs = arr(p.prestacao && p.prestacao.documentos).map(d => Object.assign({}, d));
        if (!docs[idx]) return;
        const quem = autorDaAcao();
        docs[idx].status = status;
        if (justificativa) docs[idx].justificativaRejeicao = justificativa;
        // O CARIMBO de quem avaliou — e' ele que distingue decisao de string.
        //
        // O `status` de cada documento chega no mesmo mapa `prestacao` que o
        // AUTOR grava ao entregar, e a regra do Firestore nao consegue olhar
        // dentro de um array: `affectedKeys()` e' de primeiro nivel. Sem
        // carimbo, um autor que gravasse os proprios documentos como
        // `aprovado` fechava a prestacao — o Comite via linhas verdes, e
        // `todosAprovados` contava o carimbo de quem entregou.
        if (status === 'pendente') {
            delete docs[idx].avaliado_por;
            delete docs[idx].avaliado_em;
        } else {
            docs[idx].avaliado_por = quem.uid;
            docs[idx].avaliado_nome = quem.nome;
            docs[idx].avaliado_em = new Date().toISOString();
        }

        // `avaliado_por`, e nao `status === 'aprovado'`: so' fecha a prestacao
        // o que ALGUEM do Comite carimbou.
        const todosAprovados = docs.every(d => d.status === 'aprovado' && !!d.avaliado_por);
        const temRejeitado = docs.some(d => d.status === 'rejeitado');
        let novoStatus, novoPrest;
        if (todosAprovados)      { novoStatus = 'prest_aprovada';  novoPrest = 'aprovado'; }
        else if (temRejeitado)   { novoStatus = 'prest_pendencia'; novoPrest = 'pendente_correcao'; }
        else                     { novoStatus = 'prest_em_analise'; novoPrest = 'em_analise'; }

        const historico = arr(p.historico).slice();
        const a = quem;
        const entrada = { acao: `doc_${status}`, doc: docs[idx].nome || '',
                          por: a.uid, por_nome: a.nome, em: new Date().toISOString() };
        if (justificativa) entrada.justificativa = justificativa;
        historico.push(entrada);

        try {
            await gravar(pedidoId, {
                status: novoStatus,
                'prestacao.status': novoPrest,
                'prestacao.documentos': docs,
                historico,
            });
            p.status = novoStatus;
            if (!p.prestacao || typeof p.prestacao !== 'object') p.prestacao = {};
            p.prestacao.status = novoPrest;
            p.prestacao.documentos = docs;
            p.historico = historico;
            mostrarStatus(`Documento ${status === 'aprovado' ? 'aprovado' : 'rejeitado'}`);
            abrirPainel(pedidoId);
            render();
        } catch (e) {
            console.error(e);
            mostrarStatus(explicavel(e) ? e.message : 'Erro ao avaliar documento.', true);
        }
    }

    async function aprovar(id) {
        const p = estado.pedidos.find(x => x.id === id);
        if (!p) return;
        // A trava aqui, e não só no `disabled` do botão: avaliar um documento
        // redesenha o painel, e entre o clique e o redesenho o botão antigo
        // ainda está na tela com o ouvinte ligado. É também o único ponto por
        // onde a aprovação passa — o `disabled` é o aviso, isto é a regra.
        const trava = pendenciaDeDocumentos(p);
        if (trava) {
            mostrarStatus(trava.motivo, true);
            // Redesenha para a trava aparecer POR ESCRITO ao lado dos
            // documentos: a faixa de status mora no <main>, atrás do véu do
            // painel, e ninguém com o painel aberto a lê.
            abrirPainel(id);
            return;
        }
        const btn = document.getElementById('btn-aprovar');
        if (btn) { btn.disabled = true; btn.textContent = 'Aprovando...'; }
        const historico = arr(p.historico).slice();
        const aA = autorDaAcao();
        historico.push({ acao: 'pedido_aprovado', por: aA.uid, por_nome: aA.nome,
                         em: new Date().toISOString() });
        try {
            await gravar(id, { status: 'aprovado', aprovadoPor: aA.uid,
                               aprovadoPor_nome: aA.nome, historico });
            p.status = 'aprovado';
            p.historico = historico;
            mostrarStatus('Pedido aprovado com sucesso!');
            fecharPainel();
            render();
        } catch (e) {
            console.error(e);
            mostrarStatus(explicavel(e) ? e.message : 'Erro ao aprovar.', true);
            if (btn) { btn.disabled = false; btn.innerHTML = '✓ Aprovar'; }
        }
    }

    async function devolver(id, motivo) {
        const p = estado.pedidos.find(x => x.id === id);
        if (!p) return;
        const btn = document.getElementById('btn-rejeitar');
        if (btn) { btn.disabled = true; btn.textContent = 'Devolvendo...'; }
        const historico = arr(p.historico).slice();
        const aD = autorDaAcao();
        historico.push({ acao: 'pedido_devolvido', por: aD.uid, por_nome: aD.nome,
                         motivo, em: new Date().toISOString() });
        try {
            await gravar(id, { status: 'devolvido', motivoDevolucao: motivo, historico });
            p.status = 'devolvido';
            p.motivoDevolucao = motivo;
            p.historico = historico;
            mostrarStatus('Pedido devolvido ao solicitante.');
            fecharPainel();
            render();
        } catch (e) {
            console.error(e);
            mostrarStatus(explicavel(e) ? e.message : 'Erro ao devolver.', true);
            if (btn) { btn.disabled = false; btn.innerHTML = '↩ Devolver'; }
        }
    }

    function mostrarStatus(msg, erro) {
        const el = document.getElementById('cp-status');
        if (!el) return;
        el.textContent = msg;
        el.className = 'cp-status ' + (erro ? 'erro' : 'ok');
        setTimeout(() => { el.className = 'cp-status'; }, 4000);
    }

    /* ---------- Handlers ---------- */
    /**
     * Um controle de status, e um só.
     *
     * Eram dois: a barra lateral e as pastilhas de KPI, sobre o mesmo campo,
     * cada uma zerando a outra — `estado.pill` vencia `estado.status` no
     * filtro, então clicar na barra depois da pastilha parecia não fazer nada.
     * Sobra o `<select>`, que é onde o resto do sistema põe filtro.
     */
    function bindFiltroStatus() {
        const sel = document.getElementById('filtro-status');
        if (!sel) return;
        sel.addEventListener('change', () => {
            estado.status = sel.value;
            renderLista();
        });
    }

    function bindBusca() {
        const input = document.getElementById('filtro-busca');
        if (!input) return;
        input.addEventListener('input', () => {
            estado.busca = input.value.toLowerCase().trim();
            renderLista();
        });
    }

    /**
     * Reabre o rascunho no MESMO formulário em que ele foi escrito.
     *
     * Não é uma tela de edição nova: é `CGT_PEDIDO.abrir` recebendo o
     * documento. O caminho de gravação já sabia atualizar — `gravar` usa
     * `setDoc(..., { merge: true })` sobre `ctx.id` —, o que faltava era o
     * caminho de volta.
     */
    /**
     * Reabre o formulario do AUTOR — rascunho ou devolvido.
     *
     * `fecharPainel()` antes de abrir, e nao por elegancia: o painel lateral e'
     * `z-index: 501` sobre um veu de 500, e o modal do pedido e' 301 sobre 300.
     * Os dois sao filhos de `body`, no mesmo contexto de empilhamento — aberto
     * de dentro do painel, o modal nascia ATRAS dele. A pessoa via o painel de
     * sempre, o primeiro clique caia no veu (que fecha o painel) e so' o
     * segundo revelava o formulario, com o foco ja' perdido num campo que ela
     * nao enxergava.
     */
    /** Mesma tela, mesmo modal — o pedido recolhido e os comprovantes abertos. */
    function prestarContas(id) {
        const p = estado.pedidos.find(x => x && x.id === id);
        if (!p || !minhaPrestacao(p) || !window.CGT_PEDIDO) return;
        fecharPainel();
        window.CGT_PEDIDO.abrir({
            sessao: estado.sessao,
            rede: estado.rede,
            projeto_nome: nomeDoProjeto(),
            pedido: p,
            modo: 'prestacao',
            aoGravar: recarregar,
        });
    }

    function reabrirParaAutor(id) {
        const p = estado.pedidos.find(x => x && x.id === id);
        if (!p || !meuEEditavel(p) || !window.CGT_PEDIDO) return;
        fecharPainel();
        window.CGT_PEDIDO.abrir({
            sessao: estado.sessao,
            rede: estado.rede,
            projeto_nome: nomeDoProjeto(),
            pedido: p,
            aoGravar: recarregar,
        });
    }

    function bindPainel() {
        const lista = document.getElementById('cp-lista');
        if (lista) {
            lista.addEventListener('click', e => {
                // "Continuar" vem ANTES do card, e para o clique ali: o botão
                // vive dentro da linha, que é clicável inteira. Sem isto, o
                // clique abriria o painel de leitura por cima do formulário
                // que ele acabou de pedir.
                const cont = e.target.closest('[data-continuar]');
                if (cont) {
                    e.stopPropagation();
                    reabrirParaAutor(cont.dataset.continuar);
                    return;
                }
                const prest = e.target.closest('[data-prestar]');
                if (prest) {
                    e.stopPropagation();
                    prestarContas(prest.dataset.prestar);
                    return;
                }
                const card = e.target.closest('.cp-pedido');
                if (card && card.dataset.id) abrirPainel(card.dataset.id);
            });
            lista.addEventListener('keydown', e => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                const card = e.target.closest('.cp-pedido');
                if (card && card.dataset.id) { e.preventDefault(); abrirPainel(card.dataset.id); }
            });
        }
        const overlay = document.getElementById('cp-overlay');
        if (overlay) overlay.addEventListener('click', fecharPainel);
        document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharPainel(); });
    }

    /* ---------- Init ---------- */
    async function init() {
        montarFiltroStatus();
        bindFiltroStatus();
        bindBusca();
        bindPainel();
        render();

        estado.sessao = window.CGT_GATE
            ? await window.CGT_GATE.pronta.catch(() => null)
            : null;
        const s = estado.sessao;
        PODE_APROVAR = !s || s.plataforma || PAPEIS_QUE_APROVAM.indexOf(s.papel) >= 0;
        // Quem decide tambem acompanha; o contrario nao vale.
        PODE_ACOMPANHAR = PODE_APROVAR
            || (!!s && PAPEIS_QUE_ACOMPANHAM.indexOf(s.papel) >= 0);
        // Com o papel na mão a tela já sabe o que mostrar, e os pedidos ainda
        // vêm a caminho: quem aprova ganha aqui o esqueleto dos KPIs, quem
        // pede segue sem faixa nenhuma.
        estado.papelResolvido = true;
        render();
        // A sigla e a vigência da rede alimentam o cabeçalho e o seletor de ano
        // do pedido. Falhar aqui não impede pedir: o modal cai no ano corrente.
        estado.rede = await window.CGT.configRede().catch(() => null);
        // Antes do cabeçalho: é dela que sai o nome do projeto que o cabeçalho
        // mostra. Falhar aqui não impede nada — cai no nome do tema.
        estado.projetos = await carregar('projetos').catch(() => []);
        // O orçamento entra para a aprovação poder dizer se o pedido ainda
        // cabe na rubrica do exercício. Quem só acompanha não lê a coleção —
        // e o bloco do saldo simplesmente não aparece para ele.
        if (PODE_ACOMPANHAR) {
            estado.orcamento = await carregar('orcamento').catch(() => []);
        }
        avisoDeAcompanhamento();
        cabecalhoDoCoordenador();

        // Ordenacao no cliente: com orderBy('criadoEm') no servidor, pedido sem
        // o campo seria descartado pelo Firestore sem aviso.
        const itens = await carregar(KEY);
        itens.sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
        estado.pedidos = soVisiveis(itens);
        estado.carregado = true;
        render();
        abrirPedidoDoEndereco();
    }

    /**
     * `?pedido=P00000007` abre AQUELE pedido.
     *
     * Todo aviso de pedido — o da fila, o da decisao, o do prazo de prestacao —
     * manda link com este parametro (`urlModulo(rede, 'capes-pedidos',
     * { pedido: id })`, em `notificarPedido.ts` e `notificarPrazos.ts`). A tela
     * nunca o leu: a pessoa era cobrada por e-mail, clicava, e caia numa lista
     * sem indicacao de qual dos pedidos era o do aviso.
     *
     * Passou a doer agora porque o e-mail deixou de ser so' informativo — ele
     * manda ABRIR o pedido e clicar em "Prestar contas". Um link que nao chega
     * la' transforma a instrucao em caca ao tesouro.
     *
     * DEPOIS de `render()`, e nao antes: `abrirPainel` procura o pedido em
     * `estado.pedidos`, que so' existe depois da carga.
     *
     * Nao achar nao e' erro de tela: o id pode ser de pedido que esta' fora do
     * escopo de quem abriu o link — encaminhado por outra pessoa, ou de um
     * vinculo que mudou. A lista fica como esta', e a linha de status explica.
     */
    function abrirPedidoDoEndereco() {
        let alvo = '';
        try {
            alvo = new URLSearchParams(window.location.search).get('pedido') || '';
        } catch (_) { return; }
        if (!alvo) return;
        if (estado.pedidos.some(p => p && p.id === alvo)) {
            abrirPainel(alvo);
            return;
        }
        const st = document.getElementById('cp-status');
        if (st) {
            st.textContent = 'O pedido ' + alvo + ' não está entre os que você acompanha.';
            st.className = 'cgt-aviso';
        }
    }

    /**
     * Para quem nao aprova, esta tela e' de acompanhamento — e precisa dizer
     * isso, senao a pessoa procura o botao de aprovar e conclui que quebrou.
     *
     * O Coord. de Projeto tem cabecalho proprio (`cabecalhoDoCoordenador`),
     * com o botao de pedir: para ele o aviso seria redundante.
     */
    function avisoDeAcompanhamento() {
        // `listaEhMeuEscopo`, e nao `podeFazerPedido`: o Comite Gestor passou a
        // ter o botao e continua sendo o unico publico desta faixa. Amarrada ao
        // botao, ela sumiria justamente de quem precisa dela — quem ve a fila
        // inteira, com os indicadores de fila, e nao tem os botoes de decidir.
        if (PODE_APROVAR || listaEhMeuEscopo()) return;
        const main = document.querySelector('.cp-main') || document.body;
        if (document.getElementById('cp-aviso-papel')) return;
        const el = document.createElement('div');
        el.id = 'cp-aviso-papel';
        el.className = 'cgt-aviso';
        // "a rede inteira", e nao "o seu escopo": o unico papel que le esta
        // faixa e' o Comite Gestor, e o escopo dele e' a rede toda.
        el.innerHTML = '<i class="fi fi-rr-info" aria-hidden="true"></i> <span>Você acompanha aqui os pedidos '
            + 'da rede inteira, e abre os do envelope institucional. '
            + 'Aprovar e devolver é do Comitê Administrativo.</span>';
        main.insertBefore(el, main.firstChild);
    }

    /**
      * Quem faz pedido: quem coordena um tema ou um projeto.
      *
      * Era so' o de projeto. A regra do banco sempre aceitou os dois — para o
      * Coord. de Tema ela devolve o escopo `{tema}` —, entao o que faltava era
      * o botao. Quem coordena um tema tambem gasta: missao, evento, material.
      */
    function podeFazerPedido() {
        const s = estado.sessao;
        return !!s && !s.plataforma
            && (s.papel === 'coord_projeto' || s.papel === 'coord_tema'
                // O Comite Gestor executa as acoes institucionais e as missoes
                // do proprio comite — 29 itens do catalogo carregam o nome
                // dele, a rubrica `acoes_institucionais` inteira entre eles. Sem
                // o botao, esses itens nao tinham requerente em tela nenhuma: o
                // filtro do modal os escondia de quem tinha o botao, e quem
                // eles nomeiam nao tinha como abrir o modal.
                //
                // Ele NAO decide: aprovar continua sendo do Comite
                // Administrativo. Pedir e decidir voltaram a ser duas maos.
                || s.papel === 'comite_gestor');
    }

    /**
     * A lista desta tela e' o MEU escopo?
     *
     * Nao e' a mesma pergunta que "tenho o botao de pedir", e por um tempo foi:
     * o unico jeito de ter o botao era ser coordenador, e coordenador so' le o
     * proprio projeto ou tema. O Comite Gestor quebrou o par — ele pede, e ao
     * mesmo tempo le a fila da rede inteira.
     *
     * Tres textos dependem DESTA pergunta, e nao da outra: o titulo "Meus
     * pedidos", a linha de contagem com o proprio gasto, e a faixa que explica
     * a quem nao decide por que ele nao decide. Amarrados ao botao, o titulo
     * passaria a chamar de "meus" os pedidos de todos os coordenadores da rede.
     */
    function listaEhMeuEscopo() {
        const s = estado.sessao;
        return !!s && !s.plataforma
            && (s.papel === 'coord_projeto' || s.papel === 'coord_tema');
    }

    /**
     * A tela do Coordenador de Projeto é outra: aqui ele não revisa pedido de
     * ninguém, ele faz o dele e acompanha. São duas ações — "Fazer pedido" e
     * "Meus pedidos" —, as mesmas da vitrine, e é assim que ela se chama.
     *
     * As duas vivem no cabeçalho da página, não numa barra abaixo dele. A
     * barra própria repetia o que o topbar já fazia — dizer em que tela se
     * está — e o resultado eram dois títulos em cima um do outro, "Pedidos" e
     * "Meus pedidos", com a ação da tela ainda mais abaixo. Nenhuma outra tela
     * do sistema abre o `<main>` com título próprio; esta agora também não.
     *
     * A lista abaixo já vem aparada pela regra: `pedidos` entrou na faixa por
     * projeto, então o que ele lê é o do projeto dele. O título diz isso, para
     * a lista curta não parecer sistema vazio — e o escopo vai ao lado dele,
     * onde antes ficava, para não se perder na mudança.
     */
    function cabecalhoDoCoordenador() {
        if (!podeFazerPedido()) return;
        if (document.getElementById('cp-pedir')) return;

        // O topbar é montado por `nav.js`, script `defer` que roda antes deste
        // e insere na hora; aqui, depois do vínculo chegar, ele já existe.
        const titulo = listaEhMeuEscopo() ? document.querySelector('.cg-topbar-title') : null;
        if (titulo) {
            titulo.textContent = 'Meus pedidos';
            // Nome do projeto, ou o do tema — nunca o id. Esta marca fica
            // solta ao lado do título, sem rótulo nenhum que a explique: uma
            // sequência de vinte caracteres ali não informa, assusta. Sem o
            // cadastro do projeto (apagado, ou ainda não criado), o tema é o
            // escopo verdadeiro mais próximo, e é o que o vínculo garante ter.
            const escopo = nomeDoProjeto() || estado.sessao.tema_id || '';
            if (escopo && !document.getElementById('cp-escopo')) {
                const marca = document.createElement('span');
                marca.id = 'cp-escopo';
                marca.className = 'cp-escopo';
                marca.textContent = escopo;
                // O id fica ao alcance de quem precisa dele para dar suporte,
                // sem ocupar a tela de quem não precisa.
                if (estado.sessao.projeto_id) marca.title = estado.sessao.projeto_id;
                titulo.insertAdjacentElement('afterend', marca);
            }
        }

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'cp-pedir';
        btn.className = 'cp-btn-pedir';
        // No telefone o rotulo sai e fica so' o icone: o nome da acao tem de
        // continuar dito em algum lugar.
        btn.setAttribute('aria-label', 'Fazer pedido');
        btn.innerHTML = '<i class="fi fi-rr-plus-small" aria-hidden="true"></i>'
            + '<span class="cp-btn-pedir-txt">Fazer pedido</span>';
        // Antes do avatar, que é o canto da conta, não da tela. Sem o topbar
        // — servidor local sem `nav.js` — o botão cai na linha de filtros, que
        // é do próprio HTML: melhor deslocado que ausente.
        const acoes = document.querySelector('.cgt-topbar-acoes');
        if (acoes) acoes.insertBefore(btn, acoes.firstChild);
        else (document.querySelector('.tl-header-row') || document.body).appendChild(btn);

        btn.addEventListener('click', () => {
            if (!window.CGT_PEDIDO) return;
            window.CGT_PEDIDO.abrir({
                sessao: estado.sessao,
                rede: estado.rede,
                // O modal repete "de onde sai o pedido"; sem o nome, ele
                // repetia o id do banco no lugar do projeto.
                projeto_nome: nomeDoProjeto(),
                // Pedido novo entra na lista sem recarregar a página: quem
                // acabou de enviar quer ver o próprio pedido ali.
                aoGravar: recarregar,
            });
        });
    }

    async function recarregar() {
        const itens = await carregar(KEY);
        itens.sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
        estado.pedidos = soVisiveis(itens);
        render();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
