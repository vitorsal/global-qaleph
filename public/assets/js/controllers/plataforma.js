
(() => {
    'use strict';

    const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

    const estado = {
        sessao: null, redes: [], cas: {}, aberta: null, recado: null,
        ligada: false, nova: null, entrando: false,

        redesIlegivel: false,

        chamados: [], chamadosIlegivel: false, chamadoFiltro: 'aberto',

        chamadoResposta: null,

        chamadoRespostaTexto: '',

        chamadoAvisado: null,
    };

    const RE_ENDERECO = /^[a-z0-9][a-z0-9-]{1,38}$/;

    const SITE = (window.location && window.location.host) || 'global.qaleph.com';

    const FORA = 'https://www.google.com';

    function esc(s) {
        if (s === null || s === undefined) return '';
        return String(s).replace(/[&<>"']/g, c => (
            { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
        ));
    }

    function ligarTopbar() {
        const tema = document.getElementById('cgt-tema');
        if (tema) {
            const marcarTema = () => {
                const escuro = document.documentElement.classList.contains('darkmode');
                const icone = tema.querySelector('i');
                if (icone) icone.className = 'fi ' + (escuro ? 'fi-rr-sun' : 'fi-rr-moon');
                tema.title = escuro ? tr('Mudar para o tema claro') : tr('Mudar para o tema escuro');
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
                localStorage.removeItem('cgt_token');
                localStorage.removeItem('cgt_sessao_ativa');
                localStorage.removeItem('cgt_usuario');
                localStorage.removeItem('cgt_sessao');
                await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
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

    function mostrarConta(email) {
        const host = document.getElementById('pl-conta');
        const alvo = document.getElementById('pl-conta-email');
        if (!host || !alvo) return;
        if (!email) { host.hidden = true; return; }
        alvo.textContent = email;
        alvo.title = email;
        host.hidden = false;
    }

    function barrar(titulo, texto, opcoes) {
        const o = opcoes || {};
        const botoes = [];
        if (o.recarregar) {
            botoes.push('<button type="button" class="mb-btn" id="pl-recarregar">' + tr('Tentar de novo') + '</button>');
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
        localStorage.removeItem('cgt_sessao_ativa');
        localStorage.removeItem('cgt_usuario');
        localStorage.removeItem('cgt_sessao');
        fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
        exibirLogin();
    }

    async function carregarRedes() {
        try {
            const res = await fetch('/api/redes/', {
                credentials: 'same-origin'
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

    function parada(rede) {
        const cas = estado.cas[rede.id];
        return Array.isArray(cas) && cas.length === 0;
    }

    function listaHTML() {

        if (estado.redesIlegivel) {
            return '<div class="cgt-vazio"><i class="fi fi-rr-info" aria-hidden="true"></i>'
                + '<strong>' + tr('Não foi possível listar as redes.') + '</strong>'
                + '<span>' + tr('A leitura falhou — pode ser a conexão. <strong>Não quer dizer que não haja rede provisionada.</strong> Recarregue a página.') + '</span>'
                + '</div>';
        }
        if (!estado.redes.length) {
            return '<div class="cgt-vazio"><i class="fi fi-rr-site-alt" aria-hidden="true"></i>'
                + '<strong>' + tr('Nenhuma rede provisionada.') + '</strong>'
                + '<button type="button" class="mb-btn mb-btn-primario pl-vazio-acao" id="pl-primeira">'
                  + tr('Criar a primeira rede') + '</button>'
                + '</div>';
        }

        const linhas = estado.redes.map(r => {
            const cas = estado.cas[r.id];
            const semCA = parada(r);

            const quemAdministra = cas === null
                ? '<span class="tb-badge tb-neutro">' + tr('sem leitura') + '</span>'
                : cas.length
                    ? '<div class="pl-ca-lista">'
                        + cas.map(e => '<span>' + esc(e) + '</span>').join('')
                      + '</div>'
                    : '<span class="tb-badge tb-danger">' + tr('sem comitê') + '</span>';

            const classes = [];
            if (r.ativa === false) classes.push('mb-inativo');
            if (semCA) classes.push('pl-parada');

            const linha = '<tr' + (classes.length ? ' class="' + classes.join(' ') + '"' : '') + '>'
                + '<td><div class="pl-id">'
                    + '<span class="pl-id-sigla">' + esc(r.sigla || r.id)
                      + (r.ativa === false ? '<span class="mb-tag">' + tr('inativa') + '</span>' : '')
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
                    + (semCA ? tr('Cadastrar comitê') : tr('Adicionar'))
                  + '</button>'
                  + '<a class="tb-btn" href="/' + esc(r.id) + '/painel">' + tr('Abrir')
                    + '<i class="fi fi-rr-angle-small-right" aria-hidden="true"></i></a>'
                + '</td>'
                + '</tr>';

            if (estado.aberta !== r.id) return linha;

            return linha

                + '<tr class="pl-form-linha"><td colspan="5">'
                  + '<form class="mb-form pl-form-ca" data-rede="' + esc(r.id) + '">'
                    + '<label>' + tr('E-mail de quem vai administrar a rede') + '<span class="mb-req">*</span>'
                      + '<input type="email" name="email" required autocomplete="off"'
                        + ' placeholder="' + esc(tr('pessoa@instituicao.br')) + '">'
                    + '</label>'
                    + '<div class="mb-acoes">'
                      + '<button type="submit" class="mb-btn mb-btn-primario">' + tr('Cadastrar e avisar') + '</button>'
                      + '<button type="button" class="mb-btn" data-cancelar="1">' + tr('Cancelar') + '</button>'
                      + '<span class="mb-status" aria-live="polite"></span>'
                    + '</div>'
                  + '</form>'
                + '</td></tr>';
        }).join('');

        return '<div class="tb-wrap"><table class="tb-tabela">'
            + '<thead><tr><th>' + tr('Rede') + '</th><th>' + tr('Coordenadora') + '</th><th>' + tr('Contrato') + '</th>'
            + '<th>' + tr('Comitê Administrativo') + '</th>'
            + '<th><span class="cgt-so-leitor">' + tr('Ações') + '</span></th></tr></thead>'
            + '<tbody>' + linhas + '</tbody></table></div>';
    }

    function formularioHTML() {
        return ''
        + '<form class="mb-form pl-form-rede" id="pl-form" novalidate>'

          + '<div class="pl-campo">'
            + '<label for="pl-rede">' + tr('Endereço da rede') + '<span class="mb-req">*</span></label>'
            + '<div class="pl-url">'
              + '<span class="pl-url-fixo">' + SITE + '/</span>'
              + '<input type="text" id="pl-rede" name="rede" required maxlength="39"'
                + ' placeholder="' + esc(tr('nome-curto')) + '" autocomplete="off" autocapitalize="off"'
                + ' spellcheck="false" aria-describedby="pl-previa">'
              + '<span class="pl-url-fixo">/painel</span>'
            + '</div>'
            + '<p class="pl-dica" id="pl-previa" aria-live="polite"></p>'
          + '</div>'

          + '<div class="pl-grupo" role="group" aria-labelledby="pl-identificacao">'
            + '<span class="pl-grupo-rot" id="pl-identificacao">' + tr('Identificação') + '</span>'
            + '<div class="mb-linha">'
              + '<label>' + tr('Sigla') + '<span class="mb-req">*</span>'
                + '<input type="text" name="sigla" required placeholder="' + esc(tr('SIGLA')) + '" autocomplete="off">'
              + '</label>'
              + '<label>' + tr('IES coordenadora') + '<span class="mb-req">*</span>'
                + '<input type="text" name="ies_coordenadora" required placeholder="UFX" autocomplete="off">'
              + '</label>'
            + '</div>'
          + '</div>'

          + '<div class="pl-grupo" role="group" aria-labelledby="pl-vigencia">'
            + '<span class="pl-grupo-rot" id="pl-vigencia">' + tr('Vigência do contrato') + '</span>'
            + '<div class="mb-linha">'
              + '<label>' + tr('Início')
                + '<div class="fc-data-wrap">'
                  + '<input type="text" inputmode="numeric" class="fc-data-campo" name="contrato_inicio" placeholder="' + esc(tr('DD/MM/AAAA')) + '" maxlength="10">'
                  + '<button type="button" class="fc-data-btn" title="' + esc(tr('Abrir calendário')) + '" tabindex="-1"><i class="fi fi-rr-calendar" aria-hidden="true"></i></button>'
                  + '<input type="date" class="fc-data-picker" tabindex="-1" aria-hidden="true">'
                + '</div>'
              + '</label>'
              + '<label>' + tr('Fim') + '<span class="mb-req">*</span>'
                + '<div class="fc-data-wrap">'
                  + '<input type="text" inputmode="numeric" class="fc-data-campo" name="contrato_fim" placeholder="' + esc(tr('DD/MM/AAAA')) + '" maxlength="10" required>'
                  + '<button type="button" class="fc-data-btn" title="' + esc(tr('Abrir calendário')) + '" tabindex="-1"><i class="fi fi-rr-calendar" aria-hidden="true"></i></button>'
                  + '<input type="date" class="fc-data-picker" tabindex="-1" aria-hidden="true">'
                + '</div>'
              + '</label>'
            + '</div>'
          + '</div>'

          + '<label>' + tr('Quem administra') + '<span class="mb-req">*</span>'
            + '<input type="email" name="admin_email" required'
              + ' placeholder="' + esc(tr('pessoa@instituicao.br')) + '" autocomplete="off">'
          + '</label>'
          + '<div class="mb-acoes pl-rodape">'
            + '<button type="submit" class="mb-btn mb-btn-primario">' + tr('Criar rede') + '</button>'
            + '<span class="mb-status" id="pl-status" aria-live="polite"></span>'
          + '</div>'
        + '</form>';
    }

    function situacaoDoContrato(r) {
        const fim = r.contrato_fim;
        if (!fim) return '<span class="tb-badge tb-neutro">' + tr('sem prazo') + '</span>';
        const data = fim.toDate ? fim.toDate() : new Date(fim);
        if (isNaN(data)) return '<span class="tb-badge tb-neutro">—</span>';
        const dias = Math.floor((data - new Date()) / 86400000);
        const rotulo = data.toLocaleDateString((window.CGT_I18N && window.CGT_I18N.idioma()) || 'pt-br');
        if (dias < 0) {
            return '<span class="tb-badge tb-danger">' + tr('suspenso desde %{data}', { data: esc(rotulo) })
                 + '</span>';
        }
        if (dias <= 30) {
            return '<span class="tb-badge tb-alerta">' + tr('vence em %{n} dia(s)', { n: dias })
                 + '</span>';
        }
        return '<span class="tb-badge tb-ok">' + tr('até %{data}', { data: esc(rotulo) }) + '</span>';
    }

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
                + tr('Minúsculas, números e hífen, de 2 a 39 caracteres.');
            return;
        }

        if (window.CGT_ROTAS && window.CGT_ROTAS.reservada(endereco)) {
            previa.className = 'pl-dica pl-dica-erro';
            previa.innerHTML = '<i class="fi fi-rr-exclamation" aria-hidden="true"></i>'
                + tr('Este nome é uma rota do sistema. Escolha outro.');
            return;
        }
        if (estado.redes.some(r => r.id === endereco)) {
            previa.className = 'pl-dica pl-dica-erro';
            previa.innerHTML = '<i class="fi fi-rr-exclamation" aria-hidden="true"></i>' + tr('Já existe uma rede neste endereço.');
            return;
        }
        previa.className = 'pl-dica';
        previa.textContent = '';
    }

    const PAPEL_CHAMADO = {
        comite_administrativo: tr('Comitê Administrativo'),
        comite_gestor: tr('Comitê Gestor'),
        coord_tema: tr('Coordenação de Tema'),
        representante_programa: tr('Representante de Programa'),
        responsavel_plano_acao: tr('Responsável pelo Plano de Ação'),
        beneficiario: tr('Beneficiário'),
        plataforma: tr('Administrador do Sistema'),
    };

    const TIPO_CHAMADO = {
        suporte: { label: tr('Suporte'), classe: 'tb-neutro' },
        erro: { label: tr('Erro'), classe: 'tb-danger' },
        sugestao: { label: tr('Sugestão'), classe: 'tb-ok' },
        duvida: { label: tr('Dúvida'), classe: 'tb-neutro' },
    };

    async function carregarChamados() {
        try {
            const res = await fetch('/api/__global__/chamados', {
                credentials: 'same-origin'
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

    function navegador(ua) {
        const s = String(ua || '');
        if (!s) return '';
        const nome = /Edg\//.test(s) ? 'Edge'
            : /OPR\//.test(s) ? 'Opera'
            : /Firefox\//.test(s) ? 'Firefox'
            : /Chrome\//.test(s) ? 'Chrome'
            : /Safari\//.test(s) ? 'Safari'
            : tr('navegador');
        const so = /Android/.test(s) ? 'Android'
            : /iPhone|iPad/.test(s) ? 'iOS'
            : /Windows/.test(s) ? 'Windows'
            : /Mac OS X/.test(s) ? 'macOS'
            : /Linux/.test(s) ? 'Linux'
            : '';
        return so ? nome + ' · ' + so : nome;
    }

    function respostaHTML(c) {
        const email = String(c.email || '').trim();
        const quem = esc(c.nome || email || tr('quem abriu'));
        return ''
            + '<div class="pl-ch-resolver">'
              + '<label class="pl-ch-rot" for="pl-resp-' + esc(c.id) + '">'
                + tr('Mensagem para quem abriu <span>(opcional)</span>') + '</label>'
              + '<textarea id="pl-resp-' + esc(c.id) + '" class="pl-ch-campo"'
                + ' rows="3" maxlength="2000" data-resposta="' + esc(c.id) + '"'
                + ' placeholder="' + esc(tr('Ex.: o botão já abre o formulário preenchido. Obrigado por avisar.')) + '">' + esc(estado.chamadoRespostaTexto)
                + '</textarea>'
              + '<p class="pl-ch-dica">'
                + (email
                    ? tr('Ao resolver, <strong>%{quem}</strong> (%{email}) recebe um e-mail dizendo que o chamado foi atendido. O que estiver escrito aqui vai junto.', { quem: quem, email: esc(email) })

                    : tr('Este chamado não traz o e-mail de quem o abriu, então <strong>o aviso não vai sair</strong>. A resposta fica guardada no chamado.'))
              + '</p>'
              + '<div class="pl-ch-acoes">'
                + '<button type="button" class="tb-btn pl-btn-primario"'
                  + ' data-chamado="' + esc(c.id) + '" data-para="resolvido">'
                  + (email ? tr('Resolver e avisar') : tr('Resolver')) + '</button>'
                + '<button type="button" class="tb-btn" data-cancelar-resposta>'
                  + tr('Cancelar') + '</button>'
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

              + '<p class="pl-ch-texto">' + esc(c.texto || '') + '</p>'

              + (c.resposta
                  ? '<p class="pl-ch-resposta"><span class="pl-ch-rot">' + tr('Resposta enviada') + '</span>' + esc(c.resposta) + '</p>'
                  : '')
              + (respondendo ? respostaHTML(c) : '')
              + '<div class="pl-ch-pe">'
                + '<span class="pl-ch-quem" title="' + esc(c.email || '') + '">'
                  + esc(c.nome || c.email || tr('sem nome')) + '</span>'
                + (c.url ? '<code class="pl-ch-url">' + esc(c.url) + '</code>' : '')
                + (nav ? '<span class="pl-ch-nav" title="' + esc(c.user_agent || '')
                       + '">' + esc(nav) + '</span>' : '')
                + (c.viewport ? '<span class="pl-ch-nav">' + esc(c.viewport) + '</span>' : '')

                + (estado.chamadoAvisado === c.id
                    ? '<span class="pl-ch-avisado">' + tr('aviso a caminho') + '</span>'
                    : c.avisado_em
                      ? '<span class="pl-ch-avisado">' + tr('avisado em %{data}', { data: esc(quando(c.avisado_em)) }) + '</span>'
                      : '')

                + (resolvido
                    ? '<button type="button" class="tb-btn pl-ch-btn"'
                      + ' data-chamado="' + esc(c.id) + '" data-para="aberto">'
                      + tr('Reabrir') + '</button>'
                    : respondendo
                      ? ''
                      : '<button type="button" class="tb-btn pl-ch-btn"'
                        + ' data-resolver="' + esc(c.id) + '">'
                        + tr('Marcar resolvido') + '</button>')
              + '</div>'
            + '</article>';
    }

    function chamadosHTML() {

        const filtro = estado.chamadoFiltro || 'aberto';
        const abertos = estado.chamados.filter(c => c.situacao !== 'resolvido');
        const mostrados = filtro === 'aberto' ? abertos : estado.chamados;

        const cab = '<div class="tb-cab"><div class="tb-cab-tit">'
            + '<h3>' + tr('Chamados de suporte') + '</h3>'
            + (abertos.length
                ? '<span class="tb-badge tb-danger">' + (abertos.length === 1 ? tr('%{n} aberto', { n: abertos.length }) : tr('%{n} abertos', { n: abertos.length })) + '</span>'
                : '<span class="tb-contagem">' + tr('nenhum aberto') + '</span>')
            + '</div><div class="tb-cab-acoes">'
              + '<button type="button" class="tb-btn' + (filtro === 'aberto'
                  ? ' pl-ch-ativo' : '') + '" data-filtro="aberto">' + tr('Abertos') + '</button>'
              + '<button type="button" class="tb-btn' + (filtro === 'todos'
                  ? ' pl-ch-ativo' : '') + '" data-filtro="todos">' + tr('Todos (%{n})', { n: estado.chamados.length }) + '</button>'
            + '</div></div>';

        if (estado.chamadosIlegivel) {
            return '<section class="tl-secao tl-card">' + cab
                + '<p class="cgt-sem-registro"><i class="fi fi-rr-info"'
                + ' aria-hidden="true"></i><span>' + tr('Não foi possível ler os chamados agora. Recarregue a página.') + '</span></p></section>';
        }

        if (!mostrados.length) {
            return '<section class="tl-secao tl-card">' + cab
                + '<p class="cgt-sem-registro"><i class="fi fi-rr-inbox"'
                + ' aria-hidden="true"></i><span>'
                + (filtro === 'aberto' && estado.chamados.length
                    ? tr('Nenhum chamado aberto. Os resolvidos estão em "Todos".')
                    : tr('Nada por aqui ainda. Aqui entra o que as pessoas relatam pelo botão de suporte, em qualquer tela.'))
                + '</span></p></section>';
        }

        return '<section class="tl-secao tl-card">' + cab
            + '<div class="pl-chamados">' + mostrados.map(chamadoHTML).join('') + '</div>'
            + (estado.chamados.length >= 200
                ? '<p class="pl-ch-teto">' + tr('A lista mostra os 200 mais recentes.') + '</p>'
                : '')
            + '</section>';
    }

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

            const resposta = para === 'resolvido' && estado.chamadoResposta === id
                ? estado.chamadoRespostaTexto.trim().slice(0, 2000)
                : '';
            bt.disabled = true;
            try {
                const mudanca = { situacao: para };
                if (para === 'resolvido') {

                    mudanca.resolvido_em = new Date().toISOString();
                    mudanca.resolvido_por = (estado.sessao && (estado.sessao.email || estado.sessao.uid)) || null;
                    if (resposta) mudanca.resposta = resposta;
                }
                const res = await fetch('/api/__global__/chamados/' + encodeURIComponent(id), {
                    method: 'PUT',
                    credentials: 'same-origin',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(mudanca)
                });
                if (!res.ok) throw new Error('Falha ao atualizar chamado na API: ' + res.status);

                const c = estado.chamados.find(x => x.id === id);
                if (c) {
                    c.situacao = para;
                    if (resposta) c.resposta = resposta;
                }
                estado.chamadoResposta = null;
                estado.chamadoRespostaTexto = '';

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
                    html: tr('Não foi possível mudar a situação do chamado.'),
                };

                render();
            }
        });

        host.addEventListener('input', (ev) => {
            const campo = ev.target.closest('[data-resposta]');
            if (!campo) return;
            estado.chamadoRespostaTexto = campo.value;
        });
    }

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

        const abrirNova = estado.nova === true;

        document.getElementById('pl-conteudo').innerHTML =
            recadoHTML()
            + '<details class="fc-bloco pl-nova" id="pl-nova"' + (abrirNova ? ' open' : '') + '>'
              + '<summary>' + tr('Nova rede') + '</summary>'
              + '<div class="pl-nova-corpo">' + formularioHTML() + '</div>'
            + '</details>'
            + '<section class="tl-secao tl-card">'
              + '<div class="tb-cab"><div class="tb-cab-tit">'
                + '<h3>' + tr('Redes provisionadas') + '</h3>'
                + '<span class="tb-contagem">' + estado.redes.length + '</span>'
                + (paradas ? '<span class="tb-badge tb-danger">' + tr('%{n} sem comitê', { n: paradas }) + '</span>' : '')
              + '</div></div>'
              + listaHTML()
            + '</section>'

            + chamadosHTML();

        estado.recado = null;

        const form = document.getElementById('pl-form');
        const previa = document.getElementById('pl-previa');
        const nova = document.getElementById('pl-nova');

        if (window.CGT_MASCARA_DATA) window.CGT_MASCARA_DATA(form);

        form.rede.addEventListener('input', () => conferirEndereco(form, previa));
        form.rede.addEventListener('blur', () => conferirEndereco(form, previa));

        if (nova) nova.addEventListener('toggle', () => { estado.nova = nova.open; });

        const primeira = document.getElementById('pl-primeira');
        if (primeira) {
            primeira.addEventListener('click', () => {

                if (nova) nova.open = true;
                estado.nova = true;
                form.rede.focus();
            });
        }

        form.addEventListener('submit', async (ev) => {
            ev.preventDefault();
            const status = document.getElementById('pl-status');
            const sigla = form.sigla.value.trim();

            const parseData = (v) => (window.CGT_FORM && window.CGT_FORM.brParaIso(v)) || v || null;
            const p = {
                rede_id: form.rede.value.trim().toLowerCase(),
                sigla: sigla,
                ies_coordenadora: form.ies_coordenadora.value.trim(),
                contrato: {
                    inicio: parseData(form.contrato_inicio.value),
                    fim: parseData(form.contrato_fim.value),
                },

                admin: {
                    email: form.admin_email.value.trim().toLowerCase(),
                },

                nome: sigla,
            };
            const erroLocal = validar(p);
            if (erroLocal) {
                status.textContent = erroLocal;
                status.className = 'mb-status mb-erro';
                return;
            }

            status.textContent = tr('Criando…');
            status.className = 'mb-status';

            const r = await window.CGT_CALL.criarRede(p);
            if (r.ok) {

                const enviou = r.dados && r.dados.convite_enviado;
                estado.recado = enviou
                    ? {
                        tipo: 'ok',
                        html: tr('<strong>Rede criada.</strong> <code>%{url}</code> — convite enviado para <strong>%{email}</strong>.', { url: SITE + '/' + esc(p.rede_id) + '/painel', email: esc(p.admin.email) }),
                    }
                    : {
                        tipo: 'erro',
                        html: tr('<strong>Rede criada — mas o convite não saiu.</strong> Avise %{email} e passe o endereço: <code>%{url}</code>', { email: esc(p.admin.email), url: SITE + '/' + esc(p.rede_id) + '/painel' }),
                    };

                estado.nova = false;
                await carregarRedes();
                render();
            } else {
                status.textContent = r.erro;
                status.className = 'mb-status mb-erro';
            }
        });
    }

    function validar(p) {
        if (!RE_ENDERECO.test(p.rede_id)) {
            return tr('Endereço inválido: minúsculas, números e hífen, de 2 a 39 caracteres.');
        }
        if (estado.redes.some(r => r.id === p.rede_id)) {
            return tr('Já existe uma rede neste endereço.');
        }
        if (!p.sigla) return tr('A sigla é obrigatória.');
        if (!p.ies_coordenadora) return tr('A IES coordenadora é obrigatória.');

        if (!p.admin.email) return tr('O e-mail de quem administra a rede é obrigatório.');

        if (!p.contrato || !p.contrato.fim) {
            return tr('A data de fim do contrato é obrigatória: é ela que decide até quando a rede tem acesso.');
        }
        if (p.contrato.inicio && p.contrato.inicio >= p.contrato.fim) {
            return tr('O fim do contrato tem de ser depois do início.');
        }
        return null;
    }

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

            status.textContent = tr('Cadastrando…');
            status.className = 'mb-status';

            const redeDoc = estado.redes.find(x => x.id === rede);
            const r = await window.CGT_CALL.cadastrarMembro({
                rede, email, papel: 'comite_administrativo',
                ies_origem: (redeDoc && redeDoc.ies_coordenadora) || null,
            });

            if (r.ok) {

                const enviou = r.dados && r.dados.convite_enviado;
                estado.recado = enviou
                    ? { tipo: 'ok', html: tr('<strong>Cadastrado.</strong> Convite enviado para %{email}.', { email: esc(email) }) }
                    : { tipo: 'erro', html: tr('<strong>Cadastrado — mas o convite não saiu.</strong> Avise a pessoa e passe o endereço: <code>%{url}</code>', { url: SITE + '/' + esc(rede) + '/painel' }) };
                estado.aberta = null;
                await carregarRedes();
                render();
                return;
            }

            status.textContent = r.erro;
            status.className = 'mb-status mb-erro';
        });
    }

    async function verificarSessao() {
        try {
            const res = await fetch('/api/auth/me?rede=demo', {
                credentials: 'same-origin'
            });
            if (!res.ok) return null;
            const data = await res.json();
            if (data.ok && data.usuario && data.usuario.plataforma === true) {
                localStorage.removeItem('cgt_token');
                localStorage.setItem('cgt_sessao_ativa', '1');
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
        if (loginCard) loginCard.classList.add('is-hidden');
        if (conteudo) conteudo.classList.remove('is-hidden');
        mostrarConta(usuario ? (usuario.email || usuario.nome) : null);
    }

    function exibirLogin() {
        const loginCard = document.getElementById('pl-login-card');
        const conteudo = document.getElementById('pl-conteudo');
        if (loginCard) loginCard.classList.remove('is-hidden');
        if (conteudo) {
            conteudo.classList.add('is-hidden');
            conteudo.innerHTML = '';
        }
        mostrarConta(null);
        const erroBox = document.getElementById('pl-login-erro');
        if (erroBox) erroBox.classList.add('is-hidden');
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

            if (erroBox) erroBox.classList.add('is-hidden');
            if (btn) {
                btn.disabled = true;
                btn.textContent = tr('Autenticando…');
            }

            try {
                let csrfToken = '';
                try {
                    const rCsrf = await fetch('/api/auth/csrf-token', { credentials: 'same-origin' });
                    if (rCsrf.ok) {
                        const dCsrf = await rCsrf.json();
                        csrfToken = (dCsrf && dCsrf.csrf_token) || '';
                        const csrfInput = document.getElementById('pl-csrf-token');
                        if (csrfInput) csrfInput.value = csrfToken;
                    }
                } catch (_) {}

                const headers = { 'Content-Type': 'application/json' };
                if (csrfToken) headers['X-CSRF-Token'] = csrfToken;

                const res = await fetch('/api/auth/login-admin', {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers,
                    body: JSON.stringify({ usuario, senha, rede: 'demo' })
                });

                const data = await res.json();
                if (!res.ok || !data.ok) {
                    throw new Error(data.detail || data.erro || tr('Credenciais inválidas.'));
                }

                localStorage.removeItem('cgt_token');
                localStorage.setItem('cgt_sessao_ativa', '1');
                localStorage.setItem('cgt_usuario', JSON.stringify(data.usuario));
                if (data.sessao) {
                    localStorage.setItem('cgt_sessao', JSON.stringify(data.sessao));
                }

                estado.sessao = data.sessao || data.usuario;
                exibirPainel(data.usuario);
                await carregarDadosEIniciar();
            } catch (err) {
                if (erroBox) {
                    erroBox.textContent = err.message || tr('Falha ao autenticar administrador.');
                    erroBox.classList.remove('is-hidden');
                }
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.textContent = tr('Entrar na Plataforma');
                }
            }
        });
    }

    async function carregarDadosEIniciar() {
        const host = document.getElementById('pl-conteudo');
        if (host) host.innerHTML = '<p class="cgt-carregando">' + tr('Carregando redes e chamados…') + '</p>';
        await Promise.all([carregarRedes(), carregarChamados()]);
        render();
        if (!estado.ligada) {
            ligarLista();
            ligarChamados();
            estado.ligada = true;
        }
    }

    let _gisCarregado = null;
    function carregarGSIPlataforma() {
        if (window.google && window.google.accounts && window.google.accounts.id) {
            return Promise.resolve();
        }
        if (_gisCarregado) return _gisCarregado;
        _gisCarregado = new Promise((resolve, reject) => {
            const sc = document.createElement('script');
            sc.src = 'https://accounts.google.com/gsi/client';
            sc.async = true;
            sc.defer = true;
            sc.onload = () => resolve();
            sc.onerror = () => reject(new Error('Falha ao carregar Google Identity Services.'));
            document.head.appendChild(sc);
        });
        return _gisCarregado;
    }

    async function tratarRespostaGooglePlataforma(response) {
        const erroGoogle = document.getElementById('pl-google-erro');
        if (erroGoogle) erroGoogle.classList.add('is-hidden');
        if (!response || !response.credential) {
            if (erroGoogle) {
                erroGoogle.textContent = tr('Credencial do Google não recebida.');
                erroGoogle.classList.remove('is-hidden');
            }
            return;
        }
        try {
            const res = await fetch('/api/auth/google', {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ credential: response.credential, rede: 'demo' }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data.ok) {
                throw new Error(data.detail || tr('Falha ao autenticar pelo Google.'));
            }
            if (!data.usuario || data.usuario.plataforma !== true) {
                await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
                throw new Error(
                    tr('A conta %{email} não possui perfil de Administrador do Sistema (plataforma).', { email: (data.usuario && data.usuario.email) || '' })
                );
            }
            localStorage.removeItem('cgt_token');
            localStorage.setItem('cgt_sessao_ativa', '1');
            localStorage.setItem('cgt_usuario', JSON.stringify(data.usuario));
            if (data.sessao) localStorage.setItem('cgt_sessao', JSON.stringify(data.sessao));
            estado.sessao = data.sessao || data.usuario;
            exibirPainel(data.usuario);
            await carregarDadosEIniciar();
        } catch (err) {
            if (erroGoogle) {
                erroGoogle.textContent = err.message || tr('Erro no login com Google.');
                erroGoogle.classList.remove('is-hidden');
            }
        }
    }

    async function iniciarLoginGooglePlataforma() {
        const wrapper = document.getElementById('pl-google-wrapper');
        const aviso = document.getElementById('pl-google-aviso');
        const details = document.getElementById('pl-admin-alt-details');
        const summary = document.getElementById('pl-admin-alt-summary');
        if (!wrapper) return;
        try {
            const res = await fetch('/api/auth/config', { credentials: 'same-origin' });
            const cfg = res.ok ? await res.json() : {};
            const clientId = (cfg && cfg.google_client_id) || '';
            const adminHabilitado = !cfg || cfg.admin_login_habilitado !== false;
            if (details) details.classList.toggle('is-hidden', !adminHabilitado);
            if (!clientId) {
                wrapper.innerHTML = '';
                wrapper.classList.add('is-hidden');
                if (aviso) aviso.classList.remove('is-hidden');
                if (details && adminHabilitado) details.open = true;
                if (summary) summary.classList.add('is-hidden');
                return;
            }
            await carregarGSIPlataforma();
            wrapper.classList.remove('is-hidden');
            wrapper.style.display = 'flex';
            wrapper.innerHTML = '';
            window.google.accounts.id.initialize({
                client_id: clientId,
                callback: tratarRespostaGooglePlataforma,
                auto_select: false,
                cancel_on_tap_outside: true,
            });
            window.google.accounts.id.renderButton(wrapper, {
                type: 'standard',
                theme: 'filled_blue',
                size: 'large',
                text: 'signin_with',
                shape: 'rectangular',
                logo_alignment: 'left',
                width: 300,
                locale: (window.CGT_I18N && window.CGT_I18N.idioma()) || 'pt-BR',
            });
            if (aviso) aviso.classList.add('is-hidden');
            if (details) details.open = false;
            if (summary) summary.classList.remove('is-hidden');
        } catch (e) {
            console.warn('[plataforma] GIS indisponível:', e);
            if (aviso) aviso.classList.remove('is-hidden');
            if (details) details.open = true;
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
            iniciarLoginGooglePlataforma();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
