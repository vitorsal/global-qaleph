/* ============================================================
 * plataforma.js — Criar e acompanhar as redes clientes.
 *
 * Esta tela não pertence a nenhuma rede: ela está acima delas. Por isso mora
 * em /plataforma e não passa pelo `db.js`, que resolve tudo dentro de uma
 * rede. O acesso é pela credencial de plataforma — uma marca no próprio
 * token, que não se forja do cliente e não se concede por documento.
 *
 * É a primeira operação de cada venda: cria a rede e o primeiro Comitê
 * Administrativo. Daí em diante a cadeia anda sozinha, e esta tela só serve
 * para acompanhar.
 * ============================================================ */
(() => {
    'use strict';

    // `recado` é a mensagem que precisa sobreviver ao redesenho: cadastrar
    // qualquer coisa recarrega a lista, e o `render` seguinte apagava o
    // "Rede criada" antes de alguém ler.
    //
    // `nova` é o recolhível do formulário, e nasce `null` de propósito: null é
    // "ninguém mexeu ainda", e aí quem decide é a tela — com a lista vazia não
    // há outro assunto, e o formulário abre sozinho. Depois do primeiro clique
    // vale a escolha de quem clicou, e ela atravessa os redesenhos.
    const estado = {
        sessao: null, redes: [], cas: {}, aberta: null, recado: null,
        ligada: false, nova: null, entrando: false,
    };

    const RE_ENDERECO = /^[a-z0-9][a-z0-9-]{1,38}$/;

    // O endereço que esta tela mostra ao operador — e que ele copia e manda
    // para o cliente. Fica numa constante só: apareceu em três lugares, e o
    // domínio antigo sobreviveu em dois deles até a separação do produto.
    const SITE = 'global.qaleph.com';

    // Para onde vai quem não é da plataforma. Um destino neutro e fora do
    // domínio: a saída não pode ser outra tela nossa, senão o tranco vira
    // pista de que existe algo aqui para se tentar de novo.
    const FORA = 'https://www.google.com';

    function esc(s) {
        if (s === null || s === undefined) return '';
        return String(s).replace(/[&<>"']/g, c => (
            { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
        ));
    }

    /* ---------- Moldura ---------- */

    /**
     * A topbar é estática no HTML: aparece antes de qualquer resposta do
     * Firebase, para a tela nunca nascer sem moldura. Aqui entram só os
     * comportamentos — tema, conta e saída.
     */
    function ligarTopbar(ctx) {
        const tema = document.getElementById('cgt-tema');
        if (tema) {
            // O ícone diz para onde o botão leva, não onde se está: lua no
            // claro, sol no escuro. Esta tela não tem sidebar, então o botão
            // fica no cabeçalho mesmo — nas telas de rede ele mora na barra.
            const marcarTema = () => {
                const escuro = document.documentElement.classList.contains('darkmode');
                const icone = tema.querySelector('i');
                if (icone) icone.className = 'fi ' + (escuro ? 'fi-rr-sun' : 'fi-rr-moon');
                tema.title = escuro ? 'Mudar para o tema claro' : 'Mudar para o tema escuro';
                tema.setAttribute('aria-label', tema.title);
            };
            marcarTema();
            tema.addEventListener('click', () => {
                if (typeof window.toggleTheme === 'function') window.toggleTheme();
                else document.documentElement.classList.toggle('darkmode');
                marcarTema();
            });
        }
        const sair = document.getElementById('pl-sair');
        if (sair) {
            sair.addEventListener('click', async () => {
                await ctx.fbAuth.signOut(ctx.auth);
                window.location.reload();
            });
        }

        // A marca é a porta. Não vira `<button>`, não ganha cursor de mão,
        // título nem foco: quem não sabe não vê botão nenhum, e nesta tela é
        // isso que se quer. Deslogado, o clique abre o login do Google;
        // logado, não faz nada — a sessão já existe.
        const marca = document.getElementById('pl-marca');
        if (marca) marca.addEventListener('click', () => entrar(ctx));
    }

    /**
     * Login do Google. Era um botão na tela; agora a única chamada é o clique
     * na marca, e por isso ele mora numa função só — repetir a montagem do
     * provedor em dois lugares era como o caminho se perdia.
     *
     * A trava existe porque a marca não parece botão: sem o retorno visual de
     * um, o clique repetido é o reflexo natural de quem acha que não pegou —
     * e o segundo `signInWithPopup` derruba a janela que o primeiro abriu.
     */
    async function entrar(ctx) {
        if (estado.entrando || ctx.auth.currentUser) return;
        estado.entrando = true;
        try {
            const { GoogleAuthProvider, signInWithPopup } = ctx.fbAuth;
            await signInWithPopup(ctx.auth, new GoogleAuthProvider());
        } catch (e) {
            // Fechar a janela do Google é desistir, não é erro.
            if (!e || e.code !== 'auth/popup-closed-by-user') {
                console.warn('[plataforma] login:', e && e.code ? e.code : e);
            }
        } finally {
            estado.entrando = false;
        }
    }

    /** Com que conta se está aqui — e o botão de sair dela. */
    function mostrarConta(email) {
        const host = document.getElementById('pl-conta');
        const alvo = document.getElementById('pl-conta-email');
        if (!host || !alvo) return;
        if (!email) { host.hidden = true; return; }
        alvo.textContent = email;
        alvo.title = email;
        host.hidden = false;
    }

    /* ---------- Sessão de plataforma ---------- */

    async function sdk() {
        const [{ auth, db }, fbAuth, fbStore] = await Promise.all([
            import('/assets/js/firebase-config.js'),
            import('https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js'),
            import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js'),
        ]);
        return { auth, db, fbAuth, fbStore };
    }

    /**
     * Estado de bloqueio. Sobrou um caso só: o Firebase que não respondeu — e
     * esse tem de oferecer o "tentar de novo", senão a tela vira um beco.
     *
     * Os outros dois saíram daqui. Conta sem credencial não é barrada, é
     * levada embora (`expulsar`); e quem chega deslogado não vê aviso nenhum —
     * a porta é a marca no cabeçalho, e anunciá-la aqui desfaria o ponto.
     */
    function barrar(titulo, texto, opcoes) {
        const o = opcoes || {};
        const botoes = [];
        if (o.recarregar) {
            botoes.push('<button type="button" class="mb-btn" id="pl-recarregar">'
                + 'Tentar de novo</button>');
        }

        // Sem texto, sem parágrafo: um <p> vazio não é invisível, é um vão
        // entre o título e os botões.
        document.getElementById('pl-conteudo').innerHTML =
            '<div class="pl-bloqueio"><div class="cf-restrito"><i class="fi fi-rr-lock"></i><div>'
            + '<strong>' + esc(titulo) + '</strong>'
            + (texto ? '<p>' + texto + '</p>' : '')
            + (botoes.length ? '<div class="mb-acoes">' + botoes.join('') + '</div>' : '')
            + '</div></div></div>';

        const rec = document.getElementById('pl-recarregar');
        if (rec) rec.addEventListener('click', () => window.location.reload());
    }

    /**
     * Quem não tem a credencial não é avisado: é levado embora. A tela não
     * confirma nada sobre a conta — nem que existe, nem que falta pouco, nem
     * por onde se consegue acesso —, e não deixa rastro de como a credencial
     * é concedida. Quem chegou aqui sem ser da plataforma não tem assunto
     * nesta página.
     *
     * Sai da sessão antes de sair da página: sem isso, a conta continuaria
     * logada no domínio depois do tranco, e a próxima visita repetiria o
     * mesmo tranco em silêncio.
     */
    async function expulsar(ctx) {
        try {
            await ctx.fbAuth.signOut(ctx.auth);
        } catch (e) {
            // Sair é cortesia; ir embora não é negociável.
            console.warn('[plataforma] saída:', e && e.code ? e.code : e);
        }
        // `replace` e não `href`: sem entrada no histórico, o "voltar" do
        // navegador não devolve ninguém para a tela de onde foi tirado.
        window.location.replace(FORA);
    }

    /* ---------- Lista de redes ---------- */

    async function carregarRedes(ctx) {
        const { collection, getDocs, query, where } = ctx.fbStore;
        try {
            const snap = await getDocs(collection(ctx.db, 'redes'));
            const redes = [];
            snap.forEach(d => redes.push({ id: d.id, ...d.data() }));
            estado.redes = redes.sort((a, b) => a.id.localeCompare(b.id));
        } catch (e) {
            console.warn('[plataforma] falha ao listar redes:', e && e.code ? e.code : e);
            estado.redes = [];
        }

        // Quem ja' administra cada rede. A credencial de plataforma le
        // `membros` de qualquer rede, entao a consulta e' direta.
        estado.cas = {};
        await Promise.all(estado.redes.map(async (r) => {
            try {
                const q = query(
                    collection(ctx.db, 'redes', r.id, 'membros'),
                    where('papel', '==', 'comite_administrativo'),
                );
                const snap = await getDocs(q);
                const lista = [];
                snap.forEach(d => {
                    const m = d.data();
                    if (m.ativo !== false) lista.push(m.email || m.nome || d.id);
                });
                estado.cas[r.id] = lista;
            } catch (_) {
                estado.cas[r.id] = null;   // sem leitura: nao inventa "nenhum"
            }
        }));
    }

    /** Rede que existe mas ainda não anda. Lida em três lugares, calculada num. */
    function parada(rede) {
        const cas = estado.cas[rede.id];
        return Array.isArray(cas) && cas.length === 0;
    }

    function listaHTML() {
        if (!estado.redes.length) {
            return '<div class="cgt-vazio"><i class="fi fi-rr-site-alt"></i>'
                + '<strong>Nenhuma rede provisionada.</strong>'
                + '<button type="button" class="mb-btn mb-btn-primario pl-vazio-acao" id="pl-primeira">'
                  + 'Criar a primeira rede</button>'
                + '</div>';
        }

        const linhas = estado.redes.map(r => {
            const cas = estado.cas[r.id];
            const semCA = parada(r);

            // Sem Comite Administrativo a rede nao anda. Era uma frase vermelha
            // dentro da celula; agora e' estado — etiqueta na coluna, faixa na
            // linha e o botao que resolve em destaque.
            const quemAdministra = cas === null
                ? '<span class="tb-badge tb-neutro">sem leitura</span>'
                : cas.length
                    ? '<div class="pl-ca-lista">'
                        + cas.map(e => '<span>' + esc(e) + '</span>').join('')
                      + '</div>'
                    : '<span class="tb-badge tb-danger">sem comitê</span>';

            const classes = [];
            if (r.ativa === false) classes.push('mb-inativo');
            if (semCA) classes.push('pl-parada');

            const linha = '<tr' + (classes.length ? ' class="' + classes.join(' ') + '"' : '') + '>'
                + '<td><div class="pl-id">'
                    + '<span class="pl-id-sigla">' + esc(r.sigla || r.id)
                      + (r.ativa === false ? '<span class="mb-tag">inativa</span>' : '')
                    + '</span>'
                    + '<span class="pl-id-slug">/' + esc(r.id) + '</span>'
                  + '</div></td>'
                + '<td>' + esc(r.ies_coordenadora || '—') + '</td>'
                + '<td>' + situacaoDoContrato(r) + '</td>'
                + '<td>' + quemAdministra + '</td>'
                + '<td class="pl-acoes">'
                  + '<button type="button" class="tb-btn' + (semCA ? ' pl-btn-primario' : '') + '"'
                    + ' data-ca="' + esc(r.id) + '"'
                    + ' aria-expanded="' + (estado.aberta === r.id ? 'true' : 'false') + '">'
                    + (semCA ? 'Cadastrar comitê' : 'Adicionar')
                  + '</button>'
                  + '<a class="tb-btn" href="/' + esc(r.id) + '/painel">Abrir'
                    + '<i class="fi fi-rr-angle-small-right"></i></a>'
                + '</td>'
                + '</tr>';

            if (estado.aberta !== r.id) return linha;

            return linha
                // A tabela tem cinco colunas: com quatro, o painel parava antes
                // da borda e sobrava uma célula vazia à direita dele.
                + '<tr class="pl-form-linha"><td colspan="5">'
                  + '<form class="mb-form pl-form-ca" data-rede="' + esc(r.id) + '">'
                    + '<label>E-mail de quem vai administrar a rede<span class="mb-req">*</span>'
                      + '<input type="email" name="email" required autocomplete="off"'
                        + ' placeholder="pessoa@instituicao.br">'
                    + '</label>'
                    + '<div class="mb-acoes">'
                      + '<button type="submit" class="mb-btn mb-btn-primario">Cadastrar e avisar</button>'
                      + '<button type="button" class="mb-btn" data-cancelar="1">Cancelar</button>'
                      + '<span class="mb-status" aria-live="polite"></span>'
                    + '</div>'
                  + '</form>'
                + '</td></tr>';
        }).join('');

        return '<div class="tb-wrap"><table class="tb-tabela">'
            + '<thead><tr><th>Rede</th><th>Coordenadora</th><th>Contrato</th>'
            + '<th>Comitê Administrativo</th>'
            + '<th><span class="cgt-so-leitor">Ações</span></th></tr></thead>'
            + '<tbody>' + linhas + '</tbody></table></div>';
    }

    /* ---------- Formulário ---------- */

    /**
     * O que acontece depois de criar. Fica ao lado do formulário, e não
     * embaixo: o formulário mede 560px numa página de 1080, e a metade que
     * sobrava era vazio — agora é o passo seguinte, que é justamente o que a
     * lista marca em vermelho quando ninguém dá.
     */
    function ajudaHTML() {
        return '<aside class="pl-ajuda">'
            + '<span class="pl-ajuda-tit">Depois de criar</span>'
            + '<ol class="pl-ajuda-passos">'
              // Sem ponto no fim: o `<code>` tem respiro próprio, e o ponto
              // depois dele fica boiando longe da última letra.
              + '<li>A rede nasce no endereço escolhido — o painel dela abre em '
                + '<code>/<i>nome</i>/painel</code></li>'
              + '<li>Ela entra na lista <strong>sem comitê</strong> — e rede sem '
                + 'comitê não anda.</li>'
              + '<li>Cadastre quem administra pelo botão <strong>Cadastrar comitê</strong> '
                + 'da linha: o convite sai por e-mail.</li>'
            + '</ol>'
          + '</aside>';
    }

    function formularioHTML() {
        return ''
        + '<form class="mb-form pl-form-rede" id="pl-form" novalidate>'
          // O endereco e' a unica decisao irreversivel deste formulario. Em vez
          // de uma frase avisando disso, o campo mostra o que esta' sendo
          // construido: o fixo e' fixo, e so' o miolo e' editavel.
          + '<div class="pl-campo">'
            + '<label for="pl-rede">Endereço da rede<span class="mb-req">*</span></label>'
            + '<div class="pl-url">'
              + '<span class="pl-url-fixo">' + SITE + '/</span>'
              + '<input type="text" id="pl-rede" name="rede" required maxlength="39"'
                + ' placeholder="nome-curto" autocomplete="off" autocapitalize="off"'
                + ' spellcheck="false" aria-describedby="pl-previa">'
              + '<span class="pl-url-fixo">/painel</span>'
            + '</div>'
            + '<p class="pl-dica" id="pl-previa" aria-live="polite"></p>'
          + '</div>'
          // Sigla e IES são um par: como se chama a rede e quem a coordena. Em
          // grupo, o formulário passa a ter três blocos com o mesmo desenho —
          // endereço, identificação e vigência — em vez de campos soltos entre
          // dois grupos nomeados.
          + '<div class="pl-grupo" role="group" aria-labelledby="pl-identificacao">'
            + '<span class="pl-grupo-rot" id="pl-identificacao">Identificação</span>'
            + '<div class="mb-linha">'
              + '<label>Sigla<span class="mb-req">*</span>'
                + '<input type="text" name="sigla" required placeholder="SIGLA" autocomplete="off">'
              + '</label>'
              + '<label>IES coordenadora<span class="mb-req">*</span>'
                + '<input type="text" name="ies_coordenadora" required placeholder="UFX" autocomplete="off">'
              + '</label>'
            + '</div>'
          + '</div>'
          // Vigência do CONTRATO, que decide acesso — não a do edital, que
          // calcula prazo de relatório.
          //
          // As duas datas são UM dado com duas pontas, e não dois campos
          // soltos. Eram dois rótulos repetindo "Contrato —", com o aviso
          // pendurado só na coluna da direita: a base do formulário terminava
          // em pedaços, e o leitor de tela lia a frase inteira como se fosse o
          // nome do campo. Agora o nome do par está em cima, os rótulos são
          // curtos e o aviso atravessa as duas colunas — descrevendo o campo
          // por `aria-describedby`, que é onde aviso de campo mora.
          + '<div class="pl-grupo" role="group" aria-labelledby="pl-vigencia">'
            + '<span class="pl-grupo-rot" id="pl-vigencia">Vigência do contrato</span>'
            + '<div class="mb-linha">'
              + '<label>Início'
                + '<input type="date" name="contrato_inicio">'
              + '</label>'
              + '<label>Fim<span class="mb-req">*</span>'
                + '<input type="date" name="contrato_fim" required'
                  + ' aria-describedby="pl-vigencia-nota">'
              + '</label>'
            + '</div>'
            + '<p class="mb-nota" id="pl-vigencia-nota">Passado o fim, a rede para de '
              + 'abrir — o dado continua inteiro e volta com a renovação. Avisamos o '
              + 'Comitê Administrativo e o Gestor 30 dias antes.</p>'
          + '</div>'
          // Vigência do EDITAL — outra data, outro papel. O contrato acima
          // decide se a rede abre; esta calcula os prazos das peças de
          // prestação de contas. O formulário não a coletava, e a rede nascia
          // com `vigencia: {inicio: null, fim: null}`: enquanto o cronograma
          // não estava publicado ninguém notava, mas ele está agora, e sem
          // estas duas datas ele não tem de onde contar.
          + '<div class="pl-grupo" role="group" aria-labelledby="pl-edital">'
            + '<span class="pl-grupo-rot" id="pl-edital">Vigência do edital</span>'
            + '<div class="mb-linha">'
              + '<label>Início'
                + '<input type="month" name="vigencia_inicio"'
                  + ' aria-describedby="pl-edital-nota">'
              + '</label>'
              + '<label>Fim'
                + '<input type="month" name="vigencia_fim">'
              + '</label>'
            + '</div>'
            + '<p class="mb-nota" id="pl-edital-nota">É desta janela que sai o '
              + 'cronograma de relatórios da rede. Sem ela, o cronograma não '
              + 'pode ser gerado.</p>'
          + '</div>'
          // Quem administra a rede. Era o campo que faltava: a rotina do
          // servidor exige e-mail e nome do primeiro Comitê Administrativo —
          // uma rede não nasce sem administrador —, e o formulário não tinha
          // onde digitá-los. O operador via na tela a recusa do servidor sobre
          // um campo que o formulário não possuía.
          + '<div class="pl-grupo" role="group" aria-labelledby="pl-admin">'
            + '<span class="pl-grupo-rot" id="pl-admin">Quem administra</span>'
            + '<div class="mb-linha">'
              + '<label>Nome<span class="mb-req">*</span>'
                + '<input type="text" name="admin_nome" required placeholder="Nome completo"'
                  + ' autocomplete="off">'
              + '</label>'
              + '<label>E-mail<span class="mb-req">*</span>'
                + '<input type="email" name="admin_email" required'
                  + ' placeholder="pessoa@instituicao.br" autocomplete="off"'
                  + ' aria-describedby="pl-admin-nota">'
              + '</label>'
            + '</div>'
            + '<p class="mb-nota" id="pl-admin-nota">Entra como Comitê '
              + 'Administrativo pela IES coordenadora e recebe o convite por '
              + 'e-mail.</p>'
          + '</div>'
          + '<div class="mb-acoes pl-rodape">'
            + '<button type="submit" class="mb-btn mb-btn-primario">Criar rede</button>'
            + '<span class="mb-status" id="pl-status" aria-live="polite"></span>'
          + '</div>'
        + '</form>';
    }

    /**
     * Situação do contrato, em uma etiqueta.
     *
     * Rede sem data não expira — é o caso das provisionadas antes de o campo
     * existir, e trancá-las por omissão de cadastro puniria o cliente pelo
     * esquecimento de quem vendeu.
     */
    function situacaoDoContrato(r) {
        const fim = r.contrato_fim;
        if (!fim) return '<span class="tb-badge tb-neutro">sem prazo</span>';
        const data = fim.toDate ? fim.toDate() : new Date(fim);
        if (isNaN(data)) return '<span class="tb-badge tb-neutro">—</span>';
        const dias = Math.floor((data - new Date()) / 86400000);
        const rotulo = data.toLocaleDateString('pt-br');
        if (dias < 0) {
            return '<span class="tb-badge tb-danger">suspenso desde ' + esc(rotulo)
                 + '</span>';
        }
        if (dias <= 30) {
            return '<span class="tb-badge tb-alerta">vence em ' + dias
                 + ' dia(s)</span>';
        }
        return '<span class="tb-badge tb-ok">até ' + esc(rotulo) + '</span>';
    }

    /**
     * Diz na hora se o endereço serve. Enviar para descobrir que o nome já
     * existe é caro numa tela onde o endereço não muda depois.
     */
    function conferirEndereco(form, previa) {
        const endereco = form.rede.value.trim().toLowerCase();
        if (!endereco) {
            previa.className = 'pl-dica';
            previa.textContent = '';
            return;
        }
        if (!RE_ENDERECO.test(endereco)) {
            previa.className = 'pl-dica pl-dica-erro';
            previa.innerHTML = '<i class="fi fi-rr-exclamation"></i>'
                + 'Minúsculas, números e hífen, de 2 a 39 caracteres.';
            return;
        }
        // Sem prefixo, o endereço da rede divide o primeiro segmento com as
        // rotas do próprio sistema: uma rede chamada `plataforma` ou `painel`
        // nasceria inalcançável, porque o Hosting serviria a rota antes dela.
        // Quem decide de verdade é a callable — esta é a versão que avisa antes
        // de o operador digitar o resto do formulário.
        if (window.CGT_ROTAS && window.CGT_ROTAS.reservada(endereco)) {
            previa.className = 'pl-dica pl-dica-erro';
            previa.innerHTML = '<i class="fi fi-rr-exclamation"></i>'
                + 'Este nome é uma rota do sistema. Escolha outro.';
            return;
        }
        if (estado.redes.some(r => r.id === endereco)) {
            previa.className = 'pl-dica pl-dica-erro';
            previa.innerHTML = '<i class="fi fi-rr-exclamation"></i>Já existe uma rede neste endereço.';
            return;
        }
        previa.className = 'pl-dica pl-dica-ok';
        previa.innerHTML = '<i class="fi fi-rr-lock"></i>Não muda depois de criado.';
    }

    /** Mensagem que atravessa o redesenho. Pintada uma vez, some na ação seguinte. */
    function recadoHTML() {
        if (!estado.recado) return '';
        const r = estado.recado;
        return '<div class="cgt-recado cgt-recado-' + (r.tipo === 'ok' ? 'ok' : 'erro') + '" role="status">'
            + '<i class="fi fi-rr-' + (r.tipo === 'ok' ? 'check' : 'exclamation') + '"></i>'
            + '<span>' + r.html + '</span>'
            + '</div>';
    }

    function render(ctx) {
        const paradas = estado.redes.filter(parada).length;

        // Criar rede é a ação eventual; a lista é o motivo de a tela existir.
        // Fechado, o formulário custa uma barra, e a lista sobe para o topo.
        // O recolhível é o `.fc-bloco` — o mesmo dos outros formulários do
        // sistema, e não uma gramática nova só para esta tela.
        //
        // Nasce fechado SEMPRE. Antes abria sozinho com a lista vazia, mas
        // nesse caso o vazio da lista já traz o botão que abre — eram duas
        // coisas dizendo a mesma; o que restava era a tela abrindo em
        // formulário para quem só veio conferir as redes.
        const abrirNova = estado.nova === true;

        document.getElementById('pl-conteudo').innerHTML =
            recadoHTML()
            + '<details class="fc-bloco pl-nova" id="pl-nova"' + (abrirNova ? ' open' : '') + '>'
              // A barra fechada é a única pista do que há aqui dentro: com uma
              // palavra só, sobrava uma faixa de mil pixels sem dizer nada.
              + '<summary>'
                + '<span class="pl-nova-tit">Nova rede</span>'
                + '<span class="pl-nova-sub">endereço, identificação e vigência do contrato</span>'
              + '</summary>'
              + '<div class="pl-nova-corpo">'
                + formularioHTML()
                + ajudaHTML()
              + '</div>'
            + '</details>'
            + '<section class="tl-secao tl-card">'
              + '<div class="tb-cab"><div class="tb-cab-tit">'
                + '<h3>Redes provisionadas</h3>'
                + '<span class="tb-contagem">' + estado.redes.length + '</span>'
                + (paradas ? '<span class="tb-badge tb-danger">' + paradas + ' sem comitê</span>' : '')
              + '</div></div>'
              + listaHTML()
            + '</section>';

        // Consumido: o que ficou pintado sobrevive nesta tela, e o próximo
        // redesenho — que só acontece por outra ação — nasce limpo.
        estado.recado = null;

        const form = document.getElementById('pl-form');
        const previa = document.getElementById('pl-previa');
        const nova = document.getElementById('pl-nova');

        form.rede.addEventListener('input', () => conferirEndereco(form, previa));
        form.rede.addEventListener('blur', () => conferirEndereco(form, previa));

        // Abrir e fechar é escolha, e escolha sobrevive ao redesenho: cadastrar
        // um comitê lá embaixo redesenha a tela inteira, e sem isto o
        // formulário voltava para o estado de fábrica no meio do caminho.
        if (nova) nova.addEventListener('toggle', () => { estado.nova = nova.open; });

        const primeira = document.getElementById('pl-primeira');
        if (primeira) {
            primeira.addEventListener('click', () => {
                // Focar campo dentro de um <details> fechado não faz nada:
                // abrir vem antes. Sem redesenhar, para não varrer o que já
                // estiver digitado.
                if (nova) nova.open = true;
                estado.nova = true;
                form.rede.focus();
            });
        }

        form.addEventListener('submit', async (ev) => {
            ev.preventDefault();
            const status = document.getElementById('pl-status');
            const sigla = form.sigla.value.trim();
            // `rede_id`, e não `rede`. A rotina do servidor lê `p.rede_id`, e
            // o formulário mandava `rede`: o campo chegava vazio, a validação
            // recusava com "rede_id deve ter de 2 a 39 caracteres", e o botão
            // Criar rede FALHAVA SEMPRE — a tela nunca criou uma rede. Não há
            // camada nenhuma entre isto e a callable que traduza o nome.
            const p = {
                rede_id: form.rede.value.trim().toLowerCase(),
                sigla: sigla,
                ies_coordenadora: form.ies_coordenadora.value.trim(),
                contrato: {
                    inicio: form.contrato_inicio.value || null,
                    fim: form.contrato_fim.value || null,
                },
                // Vigência do edital: entra como veio do campo `month`
                // (AAAA-MM), que é a granularidade do edital.
                vigencia: {
                    inicio: form.vigencia_inicio.value || null,
                    fim: form.vigencia_fim.value || null,
                },
                admin: {
                    nome: form.admin_nome.value.trim(),
                    email: form.admin_email.value.trim().toLowerCase(),
                },
                // O nome por extenso não é decidido aqui: a sigla serve de
                // rótulo até alguém preenchê-lo, e nenhuma tela fica em branco.
                nome: sigla,
            };
            const erroLocal = validar(p);
            if (erroLocal) {
                status.textContent = erroLocal;
                status.className = 'mb-status mb-erro';
                return;
            }

            status.textContent = 'Criando…';
            status.className = 'mb-status';
            // Sem caminho alternativo. Havia um `criarDireto` que gravava a rede
            // pelo cliente quando a callable "ainda não estava publicada" — ela
            // está, desde então, e o desvio nunca chegava a rodar mesmo: só
            // disparava para códigos como `unavailable`, e o erro real era
            // `invalid-argument`. O que ele fazia de fato era prometer uma saída
            // que não existia e pular a validação do servidor.
            const r = await window.CGT_CALL.criarRede(p);
            if (r.ok) {
                // O convite sai da própria rotina de criar, mas o envio não
                // derruba a criação: a rede existe mesmo que o e-mail falhe.
                // Por isso o resultado dele volta separado — e a tela diz o que
                // de fato aconteceu, em vez de afirmar "enviado" sem saber.
                const enviou = r.dados && r.dados.convite_enviado;
                estado.recado = enviou
                    ? {
                        tipo: 'ok',
                        html: '<strong>Rede criada.</strong> '
                            + '<code>' + SITE + '/' + esc(p.rede_id) + '/painel</code>'
                            + ' — convite enviado para <strong>'
                            + esc(p.admin.email) + '</strong>.',
                    }
                    : {
                        tipo: 'erro',
                        html: '<strong>Rede criada — mas o convite não saiu.</strong> '
                            + 'Avise ' + esc(p.admin.email) + ' e passe o endereço: '
                            + '<code>' + SITE + '/' + esc(p.rede_id) + '/painel</code>',
                    };
                // Feito o que se veio fazer, o formulário recolhe: o recado
                // confirma, a rede nova aparece na lista, e a tela volta ao
                // repouso em vez de deixar oito campos em branco abertos.
                estado.nova = false;
                await carregarRedes(ctx);
                render(ctx);
            } else {
                status.textContent = r.erro;
                status.className = 'mb-status mb-erro';
            }
        });
    }

    /** Validação que a callable faria no servidor — feita aqui quando ela falta. */
    function validar(p) {
        if (!RE_ENDERECO.test(p.rede_id)) {
            return 'Endereço inválido: minúsculas, números e hífen, de 2 a 39 caracteres.';
        }
        if (estado.redes.some(r => r.id === p.rede_id)) {
            return 'Já existe uma rede neste endereço.';
        }
        if (!p.sigla) return 'A sigla é obrigatória.';
        if (!p.ies_coordenadora) return 'A IES coordenadora é obrigatória.';
        // Mesma exigência do servidor: uma rede não nasce sem administrador.
        // Conferir aqui evita uma ida ao servidor para receber a recusa.
        if (!p.admin.nome) return 'O nome de quem administra a rede é obrigatório.';
        if (!p.admin.email) return 'O e-mail de quem administra a rede é obrigatório.';
        if (p.vigencia.inicio && p.vigencia.fim && p.vigencia.inicio > p.vigencia.fim) {
            return 'O fim da vigência do edital tem de ser depois do início.';
        }
        // Sem data de fim a rede nunca expira — o que e' o certo para as redes
        // antigas, e errado para uma que esta nascendo agora com contrato.
        if (!p.contrato || !p.contrato.fim) {
            return 'A data de fim do contrato é obrigatória: é ela que decide '
                 + 'até quando a rede tem acesso.';
        }
        if (p.contrato.inicio && p.contrato.inicio >= p.contrato.fim) {
            return 'O fim do contrato tem de ser depois do início.';
        }
        return null;
    }

    // Aqui viviam `rotinaAusente`, `dataOuNull` e `criarDireto` — a gravação da
    // rede pelo próprio cliente, para quando "a callable ainda não estivesse
    // publicada". Ela está, e o desvio saiu inteiro, por três motivos que se
    // somam: nunca chegava a rodar (só disparava para códigos como
    // `unavailable`, e o erro real da tela era `invalid-argument`); pulava toda
    // a validação do servidor, inclusive a lista de rotas reservadas, que
    // deixaria criar uma rede com endereço que ninguém consegue abrir; e não
    // sabia criar a conta do primeiro administrador nem mandar o convite, que
    // exigem credencial que só existe no servidor. O que ele oferecia era uma
    // saída de emergência que não funcionava e deixava a rede pela metade.
    /* ---------- Comitê Administrativo ---------- */

    /**
     * Delegação ligada UMA vez: `#pl-conteudo` sobrevive ao redesenho, e
     * religar a cada `render` empilhava ouvintes — dois deles alternavam
     * `estado.aberta` duas vezes no mesmo clique, e o formulário não abria
     * mais depois do primeiro cadastro.
     */
    function ligarLista(ctx) {
        const host = document.getElementById('pl-conteudo');

        host.addEventListener('click', (ev) => {
            const abrir = ev.target.closest('[data-ca]');
            if (abrir) {
                estado.aberta = estado.aberta === abrir.dataset.ca ? null : abrir.dataset.ca;
                render(ctx);
                const campo = document.querySelector('.pl-form-ca input[name="email"]');
                if (campo) campo.focus();
                return;
            }
            if (ev.target.closest('[data-cancelar]')) {
                estado.aberta = null;
                render(ctx);
            }
        });

        host.addEventListener('submit', async (ev) => {
            const form = ev.target.closest('.pl-form-ca');
            if (!form) return;
            ev.preventDefault();
            const status = form.querySelector('.mb-status');
            const rede = form.dataset.rede;
            const email = form.email.value.trim();

            status.textContent = 'Cadastrando…';
            status.className = 'mb-status';

            // `ies_origem` vai junto. Sem ele o vínculo nascia com `null`, e nas
            // regras a comparação de IES exige string não vazia dos dois lados:
            // o Comitê Administrativo entrava sem enxergar a própria rede e sem
            // conseguir criar nem o próprio diagnóstico. O default é a IES que
            // coordena a rede, que é de onde o CA responde por ela. O servidor
            // aplica o mesmo default por segurança — mandar daqui evita
            // depender disso e deixa explícito na tela o que está sendo gravado.
            const redeDoc = estado.redes.find(x => x.id === rede);
            const r = await window.CGT_CALL.cadastrarMembro({
                rede, email, papel: 'comite_administrativo',
                ies_origem: (redeDoc && redeDoc.ies_coordenadora) || null,
            });

            if (r.ok) {
                // O envio do convite nao derruba o cadastro, entao o resultado
                // dele volta separado. Dizer "enviado" sem saber deixaria quem
                // cadastrou esperando uma resposta que nunca foi pedida.
                const enviou = r.dados && r.dados.convite_enviado;
                estado.recado = enviou
                    ? { tipo: 'ok', html: '<strong>Cadastrado.</strong> Convite enviado para ' + esc(email) + '.' }
                    : { tipo: 'erro', html: '<strong>Cadastrado — mas o convite não saiu.</strong> '
                        + 'Avise a pessoa e passe o endereço: '
                        + '<code>' + SITE + '/' + esc(rede) + '/painel</code>' };
                estado.aberta = null;
                await carregarRedes(ctx);
                render(ctx);
                return;
            }

            // Este é o único cadastro que NÃO tem alternativa no cliente: criar
            // a conta de quem nunca entrou exige Admin SDK, `membros` é
            // `allow write: if false` de propósito, e o e-mail sai com
            // credencial que vive no servidor. A rotina é o caminho, e é o
            // único.
            //
            // Aqui a tela imprimia, em produção, `node provisionar-rede.js
            // --rede X --ca-email Y` como saída de emergência. Esse arquivo não
            // existe neste repositório e nunca existiu: o operador que batesse
            // nesta mensagem ia procurar um comando que ninguém pode rodar.
            // Mostrar o erro de verdade é menos acolhedor e infinitamente mais
            // útil.
            status.textContent = r.erro;
            status.className = 'mb-status mb-erro';
        });
    }

    /* ---------- Início ---------- */

    async function iniciar() {
        const host = document.getElementById('pl-conteudo');
        host.innerHTML = '<p class="cgt-carregando">Verificando acesso…</p>';

        let ctx;
        try {
            ctx = await sdk();
        } catch (e) {
            barrar('Não foi possível carregar o Firebase',
                'O SDK não respondeu. Pode ser conexão, bloqueador de script ou '
                + 'indisponibilidade momentânea.', { recarregar: true });
            return;
        }

        ligarTopbar(ctx);

        ctx.fbAuth.onAuthStateChanged(ctx.auth, async (user) => {
            mostrarConta(user ? user.email : null);

            if (!user) {
                // Página muda: nem convite, nem aviso, nem botão. Quem tem o
                // que fazer aqui sabe onde clicar; para o resto do mundo esta
                // é uma página em branco com uma marca no alto.
                host.innerHTML = '';
                return;
            }
            let token = await user.getIdTokenResult().catch(() => null);
            let ehPlataforma = !!(token && token.claims && token.claims.plataforma === true);
            if (!ehPlataforma) {
                // A credencial vive no token, e token não se renova sozinho:
                // quem acabou de receber a concessão chega com o token velho.
                // Antes valia perguntar de novo depois de sair e entrar; agora
                // que a resposta é a porta da rua, pergunta-se ao servidor aqui
                // mesmo — expulsar quem já tem acesso não teria conserto.
                token = await user.getIdTokenResult(true).catch(() => null);
                ehPlataforma = !!(token && token.claims && token.claims.plataforma === true);
            }
            if (!ehPlataforma) {
                await expulsar(ctx);
                return;
            }
            estado.sessao = { uid: user.uid, email: user.email };
            await carregarRedes(ctx);
            render(ctx);
            if (!estado.ligada) { ligarLista(ctx); estado.ligada = true; }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
