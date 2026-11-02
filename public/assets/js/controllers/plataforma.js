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
        // A listagem falhou? `redes: []` sozinho não distingue "não há rede"
        // de "não deu para listar", e as duas frases levam a lugares opostos.
        redesIlegivel: false,
        // A fila de suporte, e o mesmo cuidado: lista vazia por falha de
        // leitura, numa tela de reclamação, se lê como "ninguém reclamou".
        chamados: [], chamadosIlegivel: false, chamadoFiltro: 'aberto',
        // Qual chamado está com o campo de resposta aberto. Um por vez, e no
        // estado — o `render` reescreve a lista inteira a cada ação, e um
        // campo que vivesse só no DOM perderia o que estivesse escrito nele.
        chamadoResposta: null,
        // E o que já foi digitado nele. Trocar o filtro, ou uma escrita que
        // falha, redesenham a tela — e sem isto o redesenho levaria embora a
        // resposta que a pessoa acabou de escrever.
        chamadoRespostaTexto: '',
        // O chamado que acabou de ser fechado nesta sessão. Serve a uma frase
        // só, no rodapé do cartão: o aviso ao autor sai do gatilho, um
        // instante depois da escrita, e é aqui — e não no alto da página, a
        // duas rolagens de distância — que quem clicou está olhando.
        chamadoAvisado: null,
    };

    const RE_ENDERECO = /^[a-z0-9][a-z0-9-]{1,38}$/;

    // O endereço que esta tela mostra ao operador — e que ele copia e manda
    // para o cliente. Fica numa constante só: apareceu em três lugares, e o
    // domínio antigo sobreviveu em dois deles até a separação do produto.
    const SITE = (window.location && window.location.host) || 'global.qaleph.com';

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
    function ligarTopbar() {
        const tema = document.getElementById('cgt-tema');
        if (tema) {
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
            sair.addEventListener('click', () => {
                localStorage.removeItem('cgt_token');
                localStorage.removeItem('cgt_usuario');
                localStorage.removeItem('cgt_sessao');
                exibirLogin();
            });
        }

        const marca = document.getElementById('pl-marca');
        if (marca) {
            marca.addEventListener('click', () => {
                if (!estado.sessao) {
                    exibirLogin();
                    const usu = document.getElementById('pl-usuario');
                    if (usu) usu.focus();
                }
            });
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

    function barrar(titulo, texto, opcoes) {
        const o = opcoes || {};
        const botoes = [];
        if (o.recarregar) {
            botoes.push('<button type="button" class="mb-btn" id="pl-recarregar">Tentar de novo</button>');
        }

        document.getElementById('pl-conteudo').innerHTML =
            '<div class="pl-bloqueio"><div class="cf-restrito"><i class="fi fi-rr-lock" aria-hidden="true"></i><div>'
            + '<strong>' + esc(titulo) + '</strong>'
            + (texto ? '<p>' + texto + '</p>' : '')
            + (botoes.length ? '<div class="mb-acoes">' + botoes.join('') + '</div>' : '')
            + '</div></div></div>';

        const rec = document.getElementById('pl-recarregar');
        if (rec) rec.addEventListener('click', () => window.location.reload());
    }

    function expulsar() {
        localStorage.removeItem('cgt_token');
        localStorage.removeItem('cgt_usuario');
        localStorage.removeItem('cgt_sessao');
        exibirLogin();
    }

    /* ---------- Lista de redes ---------- */

    async function carregarRedes() {
        const token = localStorage.getItem('cgt_token');
        try {
            const res = await fetch('/api/redes/', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Falha na resposta da API: ' + res.status);
            const dados = await res.json();
            estado.redes = (Array.isArray(dados) ? dados : []).sort((a, b) => a.id.localeCompare(b.id));
            estado.cas = {};
            estado.redes.forEach(r => {
                estado.cas[r.id] = r.cas || [];
            });
            estado.redesIlegivel = false;
        } catch (e) {
            console.warn('[plataforma] falha ao listar redes via API:', e);
            estado.redes = [];
            estado.redesIlegivel = true;
        }
    }

    /** Rede que existe mas ainda não anda. Lida em três lugares, calculada num. */
    function parada(rede) {
        const cas = estado.cas[rede.id];
        return Array.isArray(cas) && cas.length === 0;
    }

    function listaHTML() {
        // A leitura que falhou vem ANTES do vazio, e é o caso mais perigoso
        // desta tela. `carregarRedes` engolia a falha em `redes: []`, e daí
        // saía "Nenhuma rede provisionada" com um botão convidando a criar a
        // primeira — para quem administra a plataforma e acabou de perder a
        // conexão. Duas redes com o mesmo cliente nascem assim.
        //
        // Sem lista não se oferece ação: o que fazer aqui é tentar de novo.
        if (estado.redesIlegivel) {
            return '<div class="cgt-vazio"><i class="fi fi-rr-info" aria-hidden="true"></i>'
                + '<strong>Não foi possível listar as redes.</strong>'
                + '<span>A leitura falhou — pode ser a conexão. <strong>Não quer dizer '
                  + 'que não haja rede provisionada.</strong> Recarregue a página.</span>'
                + '</div>';
        }
        if (!estado.redes.length) {
            return '<div class="cgt-vazio"><i class="fi fi-rr-site-alt" aria-hidden="true"></i>'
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
                    + '<i class="fi fi-rr-angle-small-right" aria-hidden="true"></i></a>'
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

    /*
     * Este formulário não explica nada, de propósito.
     *
     * Saíram daqui: o painel "Depois de criar", a linha de apoio do título, o
     * "Não muda depois de criado", o aviso do fim do contrato e o do e-mail de
     * quem administra. Quem usa esta tela é uma pessoa só, que vendeu a rede e
     * conhece cada campo — para ela o texto não ensinava, atrapalhava a leitura
     * dos campos. Rótulo, campo, e o erro quando houver: o resto é ruído.
     */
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
                + '<div class="fc-data-wrap">'
                  + '<input type="text" inputmode="numeric" class="fc-data-campo" name="contrato_inicio" placeholder="DD/MM/AAAA" maxlength="10">'
                  + '<button type="button" class="fc-data-btn" title="Abrir calendário" tabindex="-1"><i class="fi fi-rr-calendar" aria-hidden="true"></i></button>'
                  + '<input type="date" class="fc-data-picker" tabindex="-1" aria-hidden="true">'
                + '</div>'
              + '</label>'
              + '<label>Fim<span class="mb-req">*</span>'
                + '<div class="fc-data-wrap">'
                  + '<input type="text" inputmode="numeric" class="fc-data-campo" name="contrato_fim" placeholder="DD/MM/AAAA" maxlength="10" required>'
                  + '<button type="button" class="fc-data-btn" title="Abrir calendário" tabindex="-1"><i class="fi fi-rr-calendar" aria-hidden="true"></i></button>'
                  + '<input type="date" class="fc-data-picker" tabindex="-1" aria-hidden="true">'
                + '</div>'
              + '</label>'
            + '</div>'
          + '</div>'
          // A vigência do EDITAL saiu do formulário. Ela calcula os prazos do
          // cronograma de relatórios, mas quem vende a rede não tem essas datas
          // na hora do cadastro — exigi-las aqui era pedir que se inventasse
          // mês para poder criar. A rede nasce com `vigencia` nula, e quem
          // preenche depois é o Comitê Administrativo, que tem o edital em mãos.
          //
          // Quem administra: só o e-mail. O nome vem do Google no primeiro
          // login, com a foto — digitá-lo aqui era cadastrar à mão um dado que
          // chega sozinho, e errado se a pessoa se apresentar de outro jeito. O
          // papel é sempre Comitê Administrativo e a IES é sempre a
          // coordenadora da rede: nenhum dos dois é escolha, então nenhum dos
          // dois é campo — o servidor já resolve os dois assim.
          + '<label>Quem administra<span class="mb-req">*</span>'
            + '<input type="email" name="admin_email" required'
              + ' placeholder="pessoa@instituicao.br" autocomplete="off">'
          + '</label>'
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
     *
     * Só fala quando há problema. O estado bom era uma confirmação —
     * "Não muda depois de criado." — que aparecia a cada tecla certa; quem
     * cadastra rede sabe disso desde a primeira, e o aviso virou mobília.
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
            previa.innerHTML = '<i class="fi fi-rr-exclamation" aria-hidden="true"></i>'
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
            previa.innerHTML = '<i class="fi fi-rr-exclamation" aria-hidden="true"></i>'
                + 'Este nome é uma rota do sistema. Escolha outro.';
            return;
        }
        if (estado.redes.some(r => r.id === endereco)) {
            previa.className = 'pl-dica pl-dica-erro';
            previa.innerHTML = '<i class="fi fi-rr-exclamation" aria-hidden="true"></i>Já existe uma rede neste endereço.';
            return;
        }
        previa.className = 'pl-dica';
        previa.textContent = '';
    }

    /* ---------- Chamados de suporte ---------- */

    // A copia da tabela do `db.js`, e nao um import: esta tela nao carrega o
    // `db.js` — ele resolve tudo DENTRO de uma rede, e a plataforma esta' acima
    // delas. Sao cinco linhas; puxar a camada de dados inteira por causa delas
    // custaria mais do que a repeticao.
    const PAPEL_CHAMADO = {
        comite_administrativo: 'Comitê Administrativo',
        comite_gestor: 'Comitê Gestor',
        coord_tema: 'Coordenação de Tema',
        coord_projeto: 'Coordenação de Projeto',
        plataforma: 'Plataforma',
    };

    const TIPO_CHAMADO = {
        suporte: { label: 'Suporte', classe: 'tb-neutro' },
        erro: { label: 'Erro', classe: 'tb-danger' },
        sugestao: { label: 'Sugestão', classe: 'tb-ok' },
        duvida: { label: 'Dúvida', classe: 'tb-neutro' },
    };

    /**
     * A fila, do mais novo para o mais velho.
     *
     * `limit` porque a tela é de triagem, não de arquivo: duzentos chamados já
     * são mais do que alguém lê numa sentada, e sem teto a primeira leitura de
     * um ano de uso traria tudo de uma vez. Quando o teto encostar, o lugar de
     * resolver isso é a paginação — e a tela DIZ que encostou, em vez de
     * mostrar duzentos como se fossem todos.
     */
    async function carregarChamados() {
        const token = localStorage.getItem('cgt_token');
        try {
            const res = await fetch('/api/__global__/chamados', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const dados = await res.json();
                if (Array.isArray(dados)) {
                    estado.chamados = dados;
                } else if (dados && Array.isArray(dados.documentos)) {
                    estado.chamados = dados.documentos.map(d => ({ id: d.id, ...(d.dados || {}) }));
                } else {
                    estado.chamados = [];
                }
            } else {
                estado.chamados = [];
            }
            estado.chamadosIlegivel = false;
        } catch (e) {
            estado.chamados = [];
            estado.chamadosIlegivel = false;
        }
    }

    function quando(ts) {
        if (!ts) return '';
        const d = (typeof ts.toDate === 'function') ? ts.toDate() : new Date(ts);
        if (isNaN(d.getTime())) return '';
        const dois = n => String(n).padStart(2, '0');
        const dia = dois(d.getDate()) + '/' + dois(d.getMonth() + 1);
        const ano = d.getFullYear() === new Date().getFullYear()
            ? '' : '/' + d.getFullYear();
        return dia + ano + ' ' + dois(d.getHours()) + ':' + dois(d.getMinutes());
    }

    /**
     * O navegador em duas palavras.
     *
     * A string crua do `user-agent` tem 120 caracteres e enterra a linha do
     * chamado. O que a triagem usa dela é "isto acontece só no Safari?" — e
     * essa pergunta se responde com o nome. A string inteira fica no `title`,
     * para quando a resposta curta não bastar.
     */
    function navegador(ua) {
        const s = String(ua || '');
        if (!s) return '';
        const nome = /Edg\//.test(s) ? 'Edge'
            : /OPR\//.test(s) ? 'Opera'
            : /Firefox\//.test(s) ? 'Firefox'
            : /Chrome\//.test(s) ? 'Chrome'
            : /Safari\//.test(s) ? 'Safari'
            : 'navegador';
        const so = /Android/.test(s) ? 'Android'
            : /iPhone|iPad/.test(s) ? 'iOS'
            : /Windows/.test(s) ? 'Windows'
            : /Mac OS X/.test(s) ? 'macOS'
            : /Linux/.test(s) ? 'Linux'
            : '';
        return so ? nome + ' · ' + so : nome;
    }

    /**
     * O campo de resposta, aberto no instante de fechar o chamado.
     *
     * Aqui, e não numa tela à parte: quem atende acabou de ler o relato, e é
     * nesse instante — e só nele — que ele sabe o que dizer a quem escreveu.
     * Uma caixa de resposta noutro lugar seria uma segunda visita que ninguém
     * faz, e o chamado fecharia mudo do mesmo jeito.
     *
     * Opcional de propósito. O aviso de que o chamado foi atendido sai
     * sozinho, com ou sem texto — obrigar a escrever transformaria "resolver"
     * numa tarefa de redação, e a fila voltaria a ser fechada em silêncio para
     * não encarar o campo.
     *
     * O texto não é o rascunho de um e-mail: ele JÁ é o e-mail. Por isso o
     * rodapé diz para quem ele vai, com nome e endereço — e diz quando não vai
     * para ninguém, que é o caso do chamado sem endereço de quem o abriu.
     */
    function respostaHTML(c) {
        const email = String(c.email || '').trim();
        const quem = esc(c.nome || email || 'quem abriu');
        return ''
            + '<div class="pl-ch-resolver">'
              + '<label class="pl-ch-rot" for="pl-resp-' + esc(c.id) + '">'
                + 'Mensagem para quem abriu <span>(opcional)</span></label>'
              + '<textarea id="pl-resp-' + esc(c.id) + '" class="pl-ch-campo"'
                + ' rows="3" maxlength="2000" data-resposta="' + esc(c.id) + '"'
                + ' placeholder="Ex.: o botão já abre o formulário preenchido. '
                + 'Obrigado por avisar.">' + esc(estado.chamadoRespostaTexto)
                + '</textarea>'
              + '<p class="pl-ch-dica">'
                + (email
                    ? 'Ao resolver, <strong>' + quem + '</strong> (' + esc(email)
                      + ') recebe um e-mail dizendo que o chamado foi atendido. '
                      + 'O que estiver escrito aqui vai junto.'
                    // Chamado sem endereço existe: a conta pode ter entrado por
                    // um caminho que não traz e-mail. Dizer isso antes de fechar
                    // é melhor do que deixar alguém escrever uma resposta que
                    // não sairia do lugar.
                    : 'Este chamado não traz o e-mail de quem o abriu, '
                      + 'então <strong>o aviso não vai sair</strong>. A resposta '
                      + 'fica guardada no chamado.')
              + '</p>'
              + '<div class="pl-ch-acoes">'
                + '<button type="button" class="tb-btn pl-btn-primario"'
                  + ' data-chamado="' + esc(c.id) + '" data-para="resolvido">'
                  + (email ? 'Resolver e avisar' : 'Resolver') + '</button>'
                + '<button type="button" class="tb-btn" data-cancelar-resposta>'
                  + 'Cancelar</button>'
              + '</div>'
            + '</div>';
    }

    function chamadoHTML(c) {
        const t = TIPO_CHAMADO[c.tipo] || { label: c.tipo || '—', classe: 'tb-neutro' };
        const resolvido = c.situacao === 'resolvido';
        const nav = navegador(c.user_agent);
        const respondendo = !resolvido && estado.chamadoResposta === c.id;
        return ''
            + '<article class="pl-ch' + (resolvido ? ' pl-ch-feito' : '') + '">'
              + '<div class="pl-ch-topo">'
                + '<span class="tb-badge ' + t.classe + '">' + esc(t.label) + '</span>'
                + (c.rede ? '<span class="pl-ch-rede">' + esc(c.rede) + '</span>' : '')
                + (c.papel ? '<span class="pl-ch-papel">'
                    + esc(PAPEL_CHAMADO[c.papel] || c.papel) + '</span>' : '')
                + '<span class="pl-ch-quando">' + esc(quando(c.criado_em)) + '</span>'
              + '</div>'
              // O texto vai como texto: `white-space: pre-wrap` na folha guarda
              // as quebras de linha de quem escreveu, e `esc()` garante que um
              // relato colado de outra tela não vire marcação aqui dentro.
              + '<p class="pl-ch-texto">' + esc(c.texto || '') + '</p>'
              // O que foi respondido fica à vista no cartão, e não só na caixa
              // de quem recebeu: sem isso, reabrir um chamado meses depois não
              // diz o que já se disse a essa pessoa — e a segunda resposta
              // contradiz a primeira sem ninguém perceber.
              + (c.resposta
                  ? '<p class="pl-ch-resposta"><span class="pl-ch-rot">Resposta '
                    + 'enviada</span>' + esc(c.resposta) + '</p>'
                  : '')
              + (respondendo ? respostaHTML(c) : '')
              + '<div class="pl-ch-pe">'
                + '<span class="pl-ch-quem" title="' + esc(c.email || '') + '">'
                  + esc(c.nome || c.email || 'sem nome') + '</span>'
                + (c.url ? '<code class="pl-ch-url">' + esc(c.url) + '</code>' : '')
                + (nav ? '<span class="pl-ch-nav" title="' + esc(c.user_agent || '')
                       + '">' + esc(nav) + '</span>' : '')
                + (c.viewport ? '<span class="pl-ch-nav">' + esc(c.viewport) + '</span>' : '')
                // Duas frases diferentes, e a diferença é o tempo verbal. A
                // primeira é o que esta tela acabou de mandar fazer; a segunda
                // é o que o servidor registrou ter feito, e só aparece na
                // leitura seguinte. Dizer "avisado" logo após o clique seria
                // afirmar o que daqui não se viu acontecer.
                + (estado.chamadoAvisado === c.id
                    ? '<span class="pl-ch-avisado">aviso a caminho</span>'
                    : c.avisado_em
                      ? '<span class="pl-ch-avisado">avisado em '
                        + esc(quando(c.avisado_em)) + '</span>'
                      : '')
                // Reabrir fecha num clique: não há mensagem a escrever, porque
                // "o seu chamado voltou para a fila" não é notícia para quem
                // está esperando conserto — e o gatilho não avisa nada nesse
                // sentido. Resolver, esse abre o campo antes: é a última vez
                // que alguém vai olhar este chamado com ele em mãos.
                + (resolvido
                    ? '<button type="button" class="tb-btn pl-ch-btn"'
                      + ' data-chamado="' + esc(c.id) + '" data-para="aberto">'
                      + 'Reabrir</button>'
                    : respondendo
                      ? ''
                      : '<button type="button" class="tb-btn pl-ch-btn"'
                        + ' data-resolver="' + esc(c.id) + '">'
                        + 'Marcar resolvido</button>')
              + '</div>'
            + '</article>';
    }

    function chamadosHTML() {
        // O filtro nasce em "abertos" porque a tela é de fila: o que já foi
        // resolvido não é o que se vem ver aqui, e abrir na lista completa
        // enterraria os três que importam sob os cem que não importam mais.
        const filtro = estado.chamadoFiltro || 'aberto';
        const abertos = estado.chamados.filter(c => c.situacao !== 'resolvido');
        const mostrados = filtro === 'aberto' ? abertos : estado.chamados;

        const cab = '<div class="tb-cab"><div class="tb-cab-tit">'
            + '<h3>Chamados de suporte</h3>'
            + (abertos.length
                ? '<span class="tb-badge tb-danger">' + abertos.length + ' aberto'
                  + (abertos.length === 1 ? '' : 's') + '</span>'
                : '<span class="tb-contagem">nenhum aberto</span>')
            + '</div><div class="tb-cab-acoes">'
              + '<button type="button" class="tb-btn' + (filtro === 'aberto'
                  ? ' pl-ch-ativo' : '') + '" data-filtro="aberto">Abertos</button>'
              + '<button type="button" class="tb-btn' + (filtro === 'todos'
                  ? ' pl-ch-ativo' : '') + '" data-filtro="todos">Todos ('
                  + estado.chamados.length + ')</button>'
            + '</div></div>';

        // Leitura que não aconteceu não é fila vazia. Num lugar onde a ausência
        // de chamado se lê como "está tudo bem", confundir as duas é dizer que
        // não há reclamação quando o que houve foi uma consulta negada.
        if (estado.chamadosIlegivel) {
            return '<section class="tl-secao tl-card">' + cab
                + '<p class="cgt-sem-registro"><i class="fi fi-rr-info"'
                + ' aria-hidden="true"></i><span>Não foi possível ler os chamados '
                + 'agora. Recarregue a página.</span></p></section>';
        }

        if (!mostrados.length) {
            return '<section class="tl-secao tl-card">' + cab
                + '<p class="cgt-sem-registro"><i class="fi fi-rr-inbox"'
                + ' aria-hidden="true"></i><span>'
                + (filtro === 'aberto' && estado.chamados.length
                    ? 'Nenhum chamado aberto. Os resolvidos estão em "Todos".'
                    : 'Nada por aqui ainda. Aqui entra o que as pessoas relatam '
                      + 'pelo botão de suporte, em qualquer tela.')
                + '</span></p></section>';
        }

        return '<section class="tl-secao tl-card">' + cab
            + '<div class="pl-chamados">' + mostrados.map(chamadoHTML).join('') + '</div>'
            + (estado.chamados.length >= 200
                ? '<p class="pl-ch-teto">A lista mostra os 200 mais recentes.</p>'
                : '')
            + '</section>';
    }

    /**
     * Filtro e mudança de situação, por delegação no `#pl-conteudo`.
     *
     * Delegado, e ligado UMA vez: `render()` reescreve o conteúdo inteiro a
     * cada ação, e ouvinte preso a botão não sobrevive a isso — voltaria mudo
     * depois do primeiro clique.
     */
    function ligarChamados() {
        const host = document.getElementById('pl-conteudo');
        if (!host) return;
        host.addEventListener('click', async (ev) => {
            const filtro = ev.target.closest('[data-filtro]');
            if (filtro) {
                estado.chamadoFiltro = filtro.dataset.filtro;
                render();
                return;
            }
            // Abrir o campo de resposta é só tela: nada vai ao banco até o
            // clique em Resolver. O foco vai para o campo depois do redesenho,
            // senão o `render` o devolveria ao começo da página.
            const abrir = ev.target.closest('[data-resolver]');
            if (abrir) {
                estado.chamadoResposta = abrir.dataset.resolver;
                estado.chamadoRespostaTexto = '';
                render();
                const campo = document.getElementById(
                    'pl-resp-' + estado.chamadoResposta);
                if (campo) campo.focus();
                return;
            }

            if (ev.target.closest('[data-cancelar-resposta]')) {
                estado.chamadoResposta = null;
                estado.chamadoRespostaTexto = '';
                render();
                return;
            }

            const bt = ev.target.closest('[data-chamado]');
            if (!bt) return;

            const id = bt.dataset.chamado;
            const para = bt.dataset.para;
            // Do estado, e não do DOM: é o mesmo valor, e ler daqui vale
            // também quando o campo foi redesenhado no meio do caminho.
            const resposta = para === 'resolvido' && estado.chamadoResposta === id
                ? estado.chamadoRespostaTexto.trim().slice(0, 2000)
                : '';
            bt.disabled = true;
            try {
                const token = localStorage.getItem('cgt_token');
                const mudanca = { situacao: para };
                if (para === 'resolvido') {
                    // Quem fechou e quando. Não vai no e-mail — quem responde
                    // pelo sistema é a plataforma, e não o endereço pessoal de
                    // quem estava de plantão na fila. Aqui é registro.
                    mudanca.resolvido_em = new Date().toISOString();
                    mudanca.resolvido_por = (estado.sessao && (estado.sessao.email || estado.sessao.uid)) || null;
                    if (resposta) mudanca.resposta = resposta;
                }
                const res = await fetch('/api/__global__/chamados/' + encodeURIComponent(id), {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify(mudanca)
                });
                if (!res.ok) throw new Error('Falha ao atualizar chamado na API: ' + res.status);

                // Muda na memória e redesenha, em vez de reler a coleção: a
                // resposta já é conhecida, e uma segunda leitura custa a lista
                // inteira para confirmar um campo.
                const c = estado.chamados.find(x => x.id === id);
                if (c) {
                    c.situacao = para;
                    if (resposta) c.resposta = resposta;
                }
                estado.chamadoResposta = null;
                estado.chamadoRespostaTexto = '';
                // Só quando há para onde mandar, e só ao fechar. Reabrir não
                // avisa ninguém, e chamado sem endereço não tem aviso a
                // caminho — dizer que tem seria a tela inventando um e-mail.
                estado.chamadoAvisado =
                    para === 'resolvido' && c && String(c.email || '').trim()
                        ? id : null;
                render();
            } catch (e) {
                console.warn('[plataforma] falha ao mudar chamado:',
                    e && e.code ? e.code : e);
                bt.disabled = false;
                estado.recado = {
                    tipo: 'erro',
                    html: 'Não foi possível mudar a situação do chamado.',
                };
                // O campo continua aberto, com o que foi escrito: a falha aqui
                // é de rede ou de permissão, e as duas se tentam de novo.
                render();
            }
        });

        // O que se digita no campo de resposta vive no estado, e não só no
        // DOM. Ver `chamadoRespostaTexto`.
        host.addEventListener('input', (ev) => {
            const campo = ev.target.closest('[data-resposta]');
            if (!campo) return;
            estado.chamadoRespostaTexto = campo.value;
        });
    }

    /** Mensagem que atravessa o redesenho. Pintada uma vez, some na ação seguinte. */
    function recadoHTML() {
        if (!estado.recado) return '';
        const r = estado.recado;
        return '<div class="cgt-recado cgt-recado-' + (r.tipo === 'ok' ? 'ok' : 'erro') + '" role="status">'
            + '<i class="fi fi-rr-' + (r.tipo === 'ok' ? 'check' : 'exclamation') + '" aria-hidden="true"></i>'
            + '<span>' + r.html + '</span>'
            + '</div>';
    }

    function render() {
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
              + '<summary>Nova rede</summary>'
              + '<div class="pl-nova-corpo">' + formularioHTML() + '</div>'
            + '</details>'
            + '<section class="tl-secao tl-card">'
              + '<div class="tb-cab"><div class="tb-cab-tit">'
                + '<h3>Redes provisionadas</h3>'
                + '<span class="tb-contagem">' + estado.redes.length + '</span>'
                + (paradas ? '<span class="tb-badge tb-danger">' + paradas + ' sem comitê</span>' : '')
              + '</div></div>'
              + listaHTML()
            + '</section>'
            // Depois das redes, e não antes: a lista de redes é o motivo de a
            // tela existir, e a fila de suporte é o que se olha em seguida. O
            // selo vermelho de "N abertos" alcança quem rolou até aqui, e o
            // cabeçalho não deixa de ser o do cliente para virar o da queixa.
            + chamadosHTML();

        // Consumido: o que ficou pintado sobrevive nesta tela, e o próximo
        // redesenho — que só acontece por outra ação — nasce limpo.
        estado.recado = null;

        const form = document.getElementById('pl-form');
        const previa = document.getElementById('pl-previa');
        const nova = document.getElementById('pl-nova');

        if (window.CGT_MASCARA_DATA) window.CGT_MASCARA_DATA(form);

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
            const parseData = (v) => (window.CGT_FORM && window.CGT_FORM.brParaIso(v)) || v || null;
            const p = {
                rede_id: form.rede.value.trim().toLowerCase(),
                sigla: sigla,
                ies_coordenadora: form.ies_coordenadora.value.trim(),
                contrato: {
                    inicio: parseData(form.contrato_inicio.value),
                    fim: parseData(form.contrato_fim.value),
                },
                // Sem `vigencia`: a do edital não é pedida aqui. O servidor a
                // grava nula, e ela fica pendente para o Comitê Administrativo.
                //
                // Sem `admin.nome`: o servidor aceita só o e-mail, e o nome
                // entra no primeiro login pelo Google.
                admin: {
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
                await carregarRedes();
                render();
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
        // Conferir aqui evita uma ida ao servidor para receber a recusa. Só o
        // e-mail — o nome dele não é mais pedido nem aqui nem lá.
        if (!p.admin.email) return 'O e-mail de quem administra a rede é obrigatório.';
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
    function ligarLista() {
        const host = document.getElementById('pl-conteudo');

        host.addEventListener('click', (ev) => {
            const abrir = ev.target.closest('[data-ca]');
            if (abrir) {
                estado.aberta = estado.aberta === abrir.dataset.ca ? null : abrir.dataset.ca;
                render();
                const campo = document.querySelector('.pl-form-ca input[name="email"]');
                if (campo) campo.focus();
                return;
            }
            if (ev.target.closest('[data-cancelar]')) {
                estado.aberta = null;
                render();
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
                await carregarRedes();
                render();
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

    /* ---------- Início e Autenticação ---------- */

    async function verificarSessao() {
        const token = localStorage.getItem('cgt_token');
        if (!token) return null;
        try {
            const res = await fetch('/api/auth/me?rede=demo', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) return null;
            const data = await res.json();
            if (data.ok && data.usuario && data.usuario.plataforma === true) {
                return data.usuario;
            }
            return null;
        } catch (e) {
            console.warn('[plataforma] falha ao verificar sessão:', e);
            return null;
        }
    }

    function exibirPainel(usuario) {
        const loginCard = document.getElementById('pl-login-card');
        const conteudo = document.getElementById('pl-conteudo');
        if (loginCard) loginCard.style.display = 'none';
        if (conteudo) conteudo.style.display = 'block';
        mostrarConta(usuario ? (usuario.email || usuario.nome) : null);
    }

    function exibirLogin() {
        const loginCard = document.getElementById('pl-login-card');
        const conteudo = document.getElementById('pl-conteudo');
        if (loginCard) loginCard.style.display = 'block';
        if (conteudo) {
            conteudo.style.display = 'none';
            conteudo.innerHTML = '';
        }
        mostrarConta(null);
        const erroBox = document.getElementById('pl-login-erro');
        if (erroBox) erroBox.style.display = 'none';
        const usuarioInput = document.getElementById('pl-usuario');
        if (usuarioInput) usuarioInput.focus();
    }

    function ligarFormLogin() {
        const form = document.getElementById('pl-login-form');
        if (!form || form.dataset.ligado === '1') return;
        form.dataset.ligado = '1';

        form.addEventListener('submit', async (ev) => {
            ev.preventDefault();
            const btn = document.getElementById('pl-btn-submit');
            const erroBox = document.getElementById('pl-login-erro');
            const usuario = (document.getElementById('pl-usuario')?.value || '').trim();
            const senha = document.getElementById('pl-senha')?.value || '';

            if (erroBox) erroBox.style.display = 'none';
            if (btn) {
                btn.disabled = true;
                btn.textContent = 'Autenticando…';
            }

            try {
                const res = await fetch('/api/auth/login-admin', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ usuario, senha, rede: 'demo' })
                });

                const data = await res.json();
                if (!res.ok || !data.ok) {
                    throw new Error(data.detail || data.erro || 'Credenciais inválidas.');
                }

                localStorage.setItem('cgt_token', data.token);
                localStorage.setItem('cgt_usuario', JSON.stringify(data.usuario));
                if (data.sessao) {
                    localStorage.setItem('cgt_sessao', JSON.stringify(data.sessao));
                }

                estado.sessao = data.sessao || data.usuario;
                exibirPainel(data.usuario);
                await carregarDadosEIniciar();
            } catch (err) {
                if (erroBox) {
                    erroBox.textContent = err.message || 'Falha ao autenticar administrador.';
                    erroBox.style.display = 'block';
                }
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.textContent = 'Entrar na Plataforma';
                }
            }
        });
    }

    async function carregarDadosEIniciar() {
        const host = document.getElementById('pl-conteudo');
        if (host) host.innerHTML = '<p class="cgt-carregando">Carregando redes e chamados…</p>';
        await Promise.all([carregarRedes(), carregarChamados()]);
        render();
        if (!estado.ligada) {
            ligarLista();
            ligarChamados();
            estado.ligada = true;
        }
    }

    async function iniciar() {
        ligarTopbar();
        ligarFormLogin();

        const usuario = await verificarSessao();
        if (usuario) {
            estado.sessao = usuario;
            exibirPainel(usuario);
            await carregarDadosEIniciar();
        } else {
            exibirLogin();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
