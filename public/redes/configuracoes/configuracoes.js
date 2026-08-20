/* ============================================================
 * configuracoes.js — Configurações da Rede (CAPES Global · teste)
 *
 * Aqui moram os dois cadastros que saíram da sidebar: membros (o antigo
 * módulo Usuários) e beneficiários. Não foi arrumação — foi proteção.
 *
 * `beneficiarios` guarda `raca_cor`, `pcd`, `faixa_socioeconomica`,
 * `licenca_maternidade`, `cpf`, `passaporte` e `adimplencia` (CADIN). Raça e
 * saúde são dado pessoal SENSÍVEL pela LGPD (art. 5º, II). Isso não pode ser
 * uma tela que qualquer integrante da rede abre para olhar.
 *
 * A regra desta tela:
 *   agregado    visível a quem acessa a rede — é o que o relatório precisa
 *               (a análise de inclusão vale 25 dos 100 pontos de mérito)
 *   nominal     só Comitê Administrativo
 *
 * ATENÇÃO — o portão daqui é de INTERFACE. Quem impede de verdade é
 * DAF/firestore.rules. Enquanto a regra de `beneficiarios` for a genérica de
 * membro da rede, esconder na tela não protege nada: basta ler a coleção
 * direto. A restrição por papel precisa descer para a regra.
 * ============================================================ */
(() => {
    'use strict';

    const { carregar, esc, carregando } = window.CGT;

    // A tela inteira e' do Comite Administrativo. O Comite Gestor ja' esteve
    // aqui, por ser a governanca da rede; saiu porque quem administra cadastro
    // e dado nominal e' a instancia administrativa — e e' so' ela que a
    // callable de membros aceita, entao para o CG a tela era metade leitura e
    // metade botao que responde "permission-denied".
    //
    // O corte por IES vem da regra: o CA da coordenadora ve a rede toda, o de
    // uma associada ve a propria instituicao.
    const PAPEIS_ADMIN = ['comite_administrativo', 'plataforma'];

    const estado = { dados: {}, uid: null, papel: null,
                     liberado: false, sessao: null, rede: null,
                     instituicoes: [],
                     // Quais blocos da implantação estão com o formulário
                     // aberto, e qual acabou de gravar. Os dois sobrevivem ao
                     // redesenho de propósito: `recarregar()` refaz a
                     // implantação inteira a cada gravação, e quem implanta uma
                     // rede cadastra seis IES seguidas, não uma.
                     cadastroAberto: new Set(), salvou: null,
                     // O formulário da vigência, quando ela JÁ existe: aí ele é
                     // alteração eventual, e abre por botão. Faltando, ele abre
                     // sozinho e este campo não decide nada.
                     vigenciaAberta: false };

    /** Só o Comitê Administrativo cadastra — a callable exige o mesmo. */
    function podeCadastrar() {
        return estado.papel === 'comite_administrativo' || estado.plataforma === true;
    }

    /* ---------- Sessão ---------- */

    /**
     * Descobre o papel de quem está olhando. A página de teste não tem fluxo
     * de login; se houver sessão do portal ela é aproveitada, e se não houver
     * a tela assume visitante — que é o caso comum e o mais restrito.
     */
    async function resolverSessao() {
        // O gate ja resolveu o vinculo; aproveitar evita uma segunda leitura
        // e mantem as duas telas dizendo a mesma coisa.
        const doGate = window.CGT_GATE && await window.CGT_GATE.pronta.catch(() => null);
        if (doGate) {
            estado.sessao = doGate;
            estado.uid = doGate.uid;
            estado.papel = doGate.papel;
            estado.plataforma = doGate.plataforma;
            estado.liberado = PAPEIS_ADMIN.indexOf(doGate.papel) >= 0 || doGate.plataforma;
            return;
        }
        try {
            const { auth } = await import('/assets/js/firebase-config.js');
            const u = auth && auth.currentUser;
            if (!u) return;
            estado.uid = u.uid;
            const eu = (estado.dados.membros || []).find(m => m.uid === u.uid || m.id === u.uid);
            if (eu) {
                estado.papel = eu.papel || (Array.isArray(eu.papeis) ? eu.papeis[0] : null);
                estado.liberado = PAPEIS_ADMIN.indexOf(estado.papel) >= 0;
            }
            const tk = await u.getIdTokenResult().catch(() => null);
            estado.plataforma = !!(tk && tk.claims && tk.claims.plataforma === true);
            if (estado.plataforma) estado.liberado = true;
        } catch (_) {
            // Sem SDK ou sem sessão: segue como visitante.
        }
    }

    /* ---------- Nominal ---------- */

    // `membros` saiu daqui. A mesma coleção aparecia duas vezes na tela — em
    // cima, "Membros da rede", com o vínculo e as ações; embaixo, a ficha, a
    // busca e a exportação. Não eram telas concorrentes por acaso: a de baixo
    // nem cadastro tinha, porque `membros` é escrita por callable e está fora
    // do catálogo de campos. O que ela fazia de único — buscar, exportar e
    // mostrar cargo/titularidade/mandato — foi para a lista de cima.
    const BLOCOS = [
        {
            colecao: 'beneficiarios', titulo: 'Beneficiários',
            // Começa dizendo O QUE é um registro, que é a pergunta do slot; de
            // onde ele vem entra depois, como oração. Estava só a segunda parte
            // ("cadastrados na tela de Pedidos, por quem coordena…"), e a frase
            // saía sem sujeito.
            vazioDica: 'uma pessoa com bolsa — quem cadastra é quem coordena o '
                     + 'tema ou o projeto que a banca, na tela de Pedidos',
            detalhe: '../beneficiarios/',
            // Aqui se ve e se edita; quem cadastra e' quem faz o pedido.
            semCadastro: true,
            colunas: [
                { campo: 'nome', label: 'Nome' },
                { campo: 'vinculo', label: 'Vínculo', tipo: 'badge' },
                { campo: 'ies', label: 'IES' },
                { campo: 'ppg', label: 'PPG' },
                { campo: 'email', label: 'E-mail' },
                { campo: 'lattes_id', label: 'Lattes' },
                { campo: 'orcid_id', label: 'ORCID' },
            ],
        },
    ];

    function renderNominal() {
        const host = document.getElementById('cf-nominal');
        if (!host) return;

        if (!estado.liberado) {
            host.innerHTML = ''
                + '<div class="cf-restrito">'
                  + '<i class="fi fi-rr-lock" aria-hidden="true"></i>'
                  + '<div>'
                    + '<strong>Dados nominais restritos ao Comitê Administrativo.</strong>'
                    + '<p>Nome, CPF, passaporte, e-mail, situação de adimplência e os campos '
                      + 'de diversidade são pessoais — parte deles sensíveis pela LGPD. '
                      + 'Quem precisa completar o próprio cadastro recebe link por e-mail; '
                      + 'quem precisa do conjunto pede ao Comitê Administrativo.</p>'
                    + '<p class="cf-restrito-tec">'
                      + (estado.uid
                         // O nome do orgao, e nao a chave do banco. `<code>`
                         // dizia a quem le' que aquilo era codigo — e era: a
                         // frase mostrava `comite_gestor` para quem se conhece
                         // como Comitê Gestor.
                         ? 'Sessão ativa como ' + esc(window.CGT.papelLabel(estado.papel) || 'sem papel na rede') + '.'
                         : 'Sem sessão nesta página.')
                    + '</p>'
                  + '</div>'
                + '</div>';
            return;
        }

        host.innerHTML = '';
        BLOCOS.forEach((b, i) => {
            const sec = document.createElement('section');
            sec.className = 'dm-bloco';
            sec.id = 'cf-bloco-' + i;
            host.appendChild(sec);
            window.CGT_TABELA.render(sec, Object.assign({}, b, {
                docs: estado.dados[b.colecao] || [],
                sessao: estado.sessao,
                // `recarregar`, e nao `iniciar`: releem-se os dados e
                // redesenha-se, sem refazer a resolucao de sessao nem os
                // avisos de carregamento.
                aoSalvar: recarregar,
            }));
        });
    }

    /* ---------- Portão da tela ---------- */

    /**
     * O bloqueio é da tela inteira, e não só do bloco nominal.
     *
     * Antes só o nominal fechava: quem não era da instância administrativa
     * entrava, via um formulário de cadastro que a callable ia recusar. Tela
     * que abre pela metade ensina errado quem pode o quê — e deixa o botão de
     * cadastrar para quem não cadastra.
     */
    function renderRestrito() {
        ['cf-rede', 'cf-implantacao', 'cf-membros'].forEach(id => {
            const el = document.getElementById(id);
            if (el) { el.innerHTML = ''; el.hidden = true; }
        });
        const host = document.getElementById('cf-nominal');
        if (!host) return;
        host.innerHTML = ''
            + '<div class="cf-restrito"><i class="fi fi-rr-lock" aria-hidden="true"></i><div>'
              + '<strong>Configurações são do Comitê Administrativo.</strong>'
              + '<p>Aqui ficam o cadastro de membros e os dados nominais dos '
                + 'beneficiários — nome, CPF, passaporte e os campos de diversidade, '
                + 'parte deles sensíveis pela LGPD.</p>'
              + '<p class="cf-restrito-tec">'
                + (estado.uid
                   ? 'Sessão ativa como ' + esc(window.CGT.papelLabel(estado.papel) || 'sem papel na rede') + '.'
                   : 'Sem sessão nesta página.')
              + '</p>'
            + '</div></div>';
    }

    /**
     * Implantação da rede: os blocos, na ordem em que dependem uns dos outros.
     *
     * Estavam espalhados por cinco telas, e cada uma pedia tudo o que a coleção
     * aceita — dezenove campos para lançar uma linha de orçamento, quando montar
     * a rede precisa de cinco. Quem implanta uma rede nova não quer o formulário
     * completo: quer pôr a estrutura de pé e completar depois.
     *
     * Aqui vai só o básico. Cada bloco diz onde se completa o resto, e mostra o
     * que já existe — a implantação é uma sequência, e saber em que passo se
     * está vale mais do que qualquer instrução.
     *
     * `depende` impede o formulário de aparecer cedo demais: cadastrar projeto
     * antes de existir tema produz registro órfão que ninguém enxerga depois.
     */
    const IMPLANTACAO = [
        {
            colecao: 'diagnostico', titulo: 'IES da Rede',
            // `acao` existe porque o contador e o botão querem palavras
            // diferentes: "1 instituição" se lê bem, "Cadastrar instituição"
            // não é como se fala aqui — no edital e na boca de todo mundo é IES.
            singular: 'instituição', acao: 'IES', rotulo: 'sigla',
            // Sigla e papel, e nada mais. A sigla vem da lista fechada das 112
            // IES do edital (`instituicoes.json`) e o nome por extenso é
            // COMPLETADO dela — ver `derivar`. Digitá-lo de novo é pedir o que
            // o sistema já sabe, e a segunda grafia da mesma instituição quebra
            // o casamento por sigla de que dependem o id do documento e o
            // vínculo de cada membro.
            //
            // UF e município saíram: o edital traz só sigla e nome, o JSON os
            // guarda nulos, e quem os preenche é a tela de Diagnóstico, com
            // quem sabe. Aqui eles eram dois campos vazios travando a
            // implantação.
            campos: ['sigla', 'papel'],
            // A SIGLA E' O ID. Sem isto o cadastro usava `addDoc`, e a mesma
            // IES entrava quantas vezes se clicasse — "IF Goiano" cinco vezes,
            // cada uma um documento. E o callable `salvarDiagnostico` ja
            // gravava com id derivado da sigla: as duas portas escreviam na
            // mesma colecao com regras de id diferentes, e a mesma instituicao
            // virava dois registros conforme por onde entrasse.
            chave: 'sigla',
            // Sem papel a IES entra sem se saber se coordena — e e' o papel que
            // decide quem enxerga a rede inteira.
            obrigatorios: ['sigla', 'papel'],
            lista: 'instituicoes',
            completa: { onde: 'Diagnóstico', href: '../diagnostico/' },
            porque: 'Escolha a instituição e diga se ela coordena.',
        },
        {
            colecao: 'plano_acao', titulo: 'Temas estratégicos',
            singular: 'tema', rotulo: 'nome',
            // Só o nome. Número, coordenador e objetivos são do Coordenador de
            // Tema, que ainda não existe quando o tema é cadastrado — o tema
            // precisa existir ANTES de alguém coordená-lo, e pedir o
            // coordenador aqui é pedir uma resposta que a ordem dos fatos não
            // permite dar.
            campos: ['nome'],
            obrigatorios: ['nome'],
            completa: { onde: 'Plano de Ação', href: '../plano-acao/' },
            porque: 'O tema precisa existir antes de alguém coordená-lo.',
        },
        {
            colecao: 'orcamento', titulo: 'Orçamento',
            singular: 'linha', rotulo: 'aprovado',
            // O valor global, e só. Exercício, escopo, rubrica e nome detalham
            // a execução — e quem detalha é quem executa: o Coordenador de
            // Tema e o de Projeto, na tela de Orçamento. Na implantação o que
            // se sabe é quanto a rede tem.
            campos: ['aprovado', 'fonte', 'fonte_nome'],
            obrigatorios: ['aprovado', 'fonte'],
            // A ORIGEM do dinheiro, ao lado do valor.
            //
            // A rede não vive só do repasse da CAPES: agência estadual, edital
            // próprio da IES e fundação entram no mesmo orçamento e obedecem a
            // regras diferentes. Somados num número só, o teto da rubrica que o
            // Comitê consulta ao aprovar pedido passa a incluir dinheiro que
            // aquele pedido não pode gastar.
            //
            // `fonte` já existia no schema, e é chave de `registrarDespesa` —
            // (exercicio, fonte, nivel, rubrica, escopo, nome). O que faltava
            // era pedi-la aqui, onde a linha nasce.
            fonteRotulos: [
                { valor: 'capes', label: 'CAPES-Global (o repasse do edital)' },
                { valor: 'fap', label: 'Fundação de Amparo à Pesquisa (FAP)' },
                { valor: 'outra', label: 'Outra agência ou edital' },
                { valor: 'contrapartida_ies', label: 'Contrapartida da IES' },
                { valor: 'internacional', label: 'Parceiro internacional' },
            ],
            dicas: {
                fonte: 'de onde vem o recurso desta linha',
                fonte_nome: 'qual — FAPEG, FAPESP, edital interno da IES… '
                          + 'deixe em branco se for o repasse da CAPES',
            },
            completa: { onde: 'Orçamento', href: '../orcamento/' },
            porque: 'Quanto a rede tem, e de onde vem. O detalhamento por '
                  + 'rubrica vem depois.',
        },
        {
            colecao: 'projetos', titulo: 'Projetos',
            singular: 'projeto', rotulo: 'nome', depende: 'plano_acao',
            // Nome e tema. O tema não é digitado: sai dos temas já cadastrados
            // logo acima — projeto pertence a um tema, e o nome do tema é a
            // chave que os liga (`projetos.tema` casa com `plano_acao.nome`).
            // Digitado, um acento a mais desliga o projeto do tema e ele some
            // da tela de quem o coordena.
            //
            // IES, contraparte e status ficaram para a tela do Plano de Ação:
            // são decisões de quem toca o projeto, não de quem monta a rede.
            campos: ['nome', 'tema'],
            obrigatorios: ['nome', 'tema'],
            lista: 'temas',
            completa: { onde: 'Plano de Ação', href: '../plano-acao/' },
            porque: 'O projeto pertence a um tema — cadastre os temas primeiro.',
        },
        {
            colecao: 'termos', titulo: 'Termo de outorga',
            singular: 'termo', rotulo: 'tipo',
            // Qual adesão, quando foi assinada, e o PDF. Nada mais.
            //
            // O número do processo SEI e a vigência saíram: os dois estão
            // DENTRO do PDF que se anexa aqui, e quem monta a rede está com o
            // documento na mão — copiá-los à mão é transcrever o que já
            // subiu, com a chance de errar um dígito que ninguém confere.
            // Ficam para Instrumentos, com quem trata do processo.
            //
            // A data de assinatura fica porque não é transcrição: é dela que
            // o sistema calcula TODOS os prazos da rede, e nenhuma outra
            // coisa nesta tela tem esse alcance.
            campos: ['tipo', 'data_assinatura', 'arquivo'],
            obrigatorios: ['tipo', 'data_assinatura', 'arquivo'],
            // Dos seis tipos do catálogo, só os dois de ADESÃO. Os outros
            // quatro — outorga de projeto, de bolsista e de rede — são
            // instrumentos de execução, assinados ao longo do programa por
            // quem coordena. Aqui é implantação: o que existe é a adesão da
            // coordenadora (Anexo VIII) e a de cada associada (Anexo IX).
            //
            // Com rótulo, e não com a chave crua. `adesao_coordenadora` é o que
            // vai ao banco; quem assina o termo o conhece pelo anexo do edital,
            // e é assim que ele está escrito no documento em cima da mesa.
            tipos: {
                tipo: [
                    { valor: 'adesao_coordenadora',
                      label: 'Adesão da coordenadora — Anexo VIII' },
                    { valor: 'adesao_associada',
                      label: 'Adesão da associada — Anexo IX' },
                ],
            },
            // O catálogo descreve o campo para quem lê a planilha de schema: a
            // dica de `data_assinatura` abre dizendo o formato `'AAAA-MM-DD'`,
            // que num `<input type="date">` é falso — o navegador mostra
            // dd/mm/aaaa e não aceita outra coisa —, e fecha repetindo o que a
            // frase do bloco já diz logo acima, com menos palavras.
            dicas: { data_assinatura: '' },
            completa: { onde: 'Instrumentos', href: '../instrumentos/' },
            porque: 'A data de assinatura é o que faz o sistema calcular TODOS os '
                  + 'prazos da Rede.',
        },
    ];

    /** Os campos pedidos, na ordem pedida, com o tipo que o catálogo conhece. */
    function camposBasicos(colecao, nomes, escopo) {
        const cat = window.CGT_CAMPOS_DE && window.CGT_CAMPOS_DE(colecao);
        const porNome = {};
        ((cat && cat.campos) || []).forEach(c => { porNome[c.nome] = c; });
        return nomes
            .filter(n => !(n in escopo))
            .map(n => porNome[n] || {
                nome: n, label: window.CGT_TABELA.rotulo(n),
            });
    }

    /**
     * Troca um campo de texto por uma lista fechada.
     *
     * Devolve uma CÓPIA: os campos vêm do catálogo compartilhado, e mexer neles
     * no lugar mudaria o formulário de todas as outras telas junto.
     *
     * A dica do catálogo cai junto. Ela descreve o que se DIGITA — "sigla da
     * IES", ou a lista das seis espécies de termo separadas por barra —, e
     * virou lista fechada: no melhor caso repete o rótulo, e no pior contradiz
     * o seletor logo abaixo, oferecendo por escrito quatro opções que esta tela
     * não tem. `extras` vem depois e pode repor uma dica, se houver o que
     * dizer.
     */
    function comOpcoes(campos, nome, opcoes, extras) {
        return campos.map(c => (c.nome === nome
            ? Object.assign({}, c, { tipo: 'select', opcoes: opcoes, dica: '' },
                            extras || {})
            : c));
    }

    /**
     * O campo `arquivo` vira seletor de arquivo de verdade.
     *
     * Ele não está no catálogo do edital — o catálogo descreve os DADOS do
     * instrumento, e o PDF é o instrumento. Sem esta linha `camposBasicos` cai
     * no fallback e desenha uma caixa de texto: a pessoa com o termo assinado
     * na mão clicaria esperando o seletor e não aconteceria nada. Foi
     * exatamente o defeito que o comprovante de papel tinha.
     */
    function comoArquivo(campos, b) {
        if ((b.campos || []).indexOf('arquivo') < 0) return campos;
        return campos.map(c => (c.nome === 'arquivo'
            ? Object.assign({}, c, {
                tipo: 'arquivo',
                label: 'PDF assinado',
                accept: 'application/pdf',
                obrigatorio: (b.obrigatorios || []).indexOf('arquivo') >= 0,
                largo: true,
            })
            : c));
    }

    /* ---------- Sugestão do edital ---------- */

    /** Sem acento, sem pontuação, minúsculas — para comparar nome com nome. */
    function chave(s) {
        return String(s || '')
            .normalize('NFD').replace(/[̀-ͯ]/g, '')
            .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    }

    /**
     * Qual das 33 redes do edital é esta.
     *
     * O casamento é por SEMELHANÇA, e pode errar — foi decisão consciente: a
     * sugestão é conferida item a item por quem cadastra, então um palpite
     * ruim custa um "não é essa" e nada mais. A alternativa era gravar o
     * número do edital em cada rede, o que resolve com exatidão e cobra um
     * preenchimento a mais de todo mundo para um problema que a conferência
     * já cobre.
     *
     * Por isso a tela DIZ qual rede casou. Palpite que não se pode conferir
     * seria outra coisa; este a pessoa vê e recusa.
     *
     * Pontua o slug e a sigla como palavra inteira do nome do edital — "gaia"
     * casa "Rede GAIA: ...", e não casa "Rede GLOBALIS". Empate fica com o
     * nome mais curto, que é o menos genérico.
     */
    function redeDoEdital(redes) {
        const alvos = [chave(window.CGT.REDE),
                       chave(estado.rede && estado.rede.sigla),
                       chave(estado.rede && estado.rede.nome)].filter(Boolean);
        if (!alvos.length) return null;

        let melhor = null;
        (redes || []).forEach(r => {
            const palavras = chave(r.nome).split(' ');
            let pontos = 0;
            alvos.forEach((a, i) => {
                if (!a) return;
                // Peso maior para o slug e a sigla, que são identificadores;
                // o nome por extenso da rede casa por palavra.
                if (palavras.indexOf(a) >= 0) pontos += (i < 2 ? 10 : 4);
                else if (a.length > 3 && chave(r.nome).indexOf(a) >= 0) pontos += 2;
            });
            if (!pontos) return;
            if (!melhor || pontos > melhor.pontos
                || (pontos === melhor.pontos && r.nome.length < melhor.r.nome.length)) {
                melhor = { r: r, pontos: pontos };
            }
        });
        return melhor ? melhor.r : null;
    }

    /**
     * O bloco "o edital diz que esta rede tem estas".
     *
     * Some quando todas já estiverem cadastradas: cumprido o seu papel, ele
     * vira ruído permanente no alto da tela. É a mesma gramática dos outros
     * blocos da implantação, que explicam o vazio e calam quando estão cheios.
     */
    function sugestaoHTML(doEdital, jaTem) {
        if (!doEdital || !doEdital.instituicoes) return '';
        const faltam = doEdital.instituicoes.filter(s => !jaTem.has(s));
        if (!faltam.length) return '';

        const porSigla = {};
        (estado.instituicoes || []).forEach(i => { porSigla[i.sigla] = i; });

        return ''
            + '<div class="cf-sugestao">'
              + '<div class="cf-sugestao-cab">'
                + '<strong>O edital diz que esta rede tem '
                  + doEdital.instituicoes.length + ' instituições.</strong> '
                + '<span>Confira e cadastre as que faltam.</span>'
              + '</div>'
              // O nome da rede casada fica à vista, e é o que torna o palpite
              // conferível: casou errado, a pessoa vê aqui antes de cadastrar.
              + '<p class="cf-sugestao-fonte">Rede ' + esc(String(doEdital.numero))
                + ' — ' + esc(doEdital.nome) + '</p>'
              + '<div class="cf-sugestao-itens">'
                + doEdital.instituicoes.map(sigla => {
                    const info = porSigla[sigla];
                    const nome = info ? info.nome : '';
                    if (jaTem.has(sigla)) {
                        return '<span class="cf-sug-item cf-sug-ok" title="' + esc(nome) + '">'
                            + esc(sigla) + ' · cadastrada</span>';
                    }
                    return '<button type="button" class="cf-sug-item cf-sug-add"'
                        + ' data-sigla="' + esc(sigla) + '" title="' + esc(nome) + '">'
                        + esc(sigla) + '</button>';
                }).join('')
              + '</div>'
            + '</div>';
    }

    /**
     * As opções de cada bloco que tem lista, e o que a escolha completa.
     *
     * `instituicoes` vem do JSON servido pelo Hosting; `temas`, do que já está
     * cadastrado na própria rede — a lista de temas não é catálogo externo, é o
     * que esta rede decidiu.
     */
    function opcoesDoBloco(b) {
        if (b.lista === 'instituicoes') {
            return (estado.instituicoes || []).map(i => ({
                valor: i.sigla, label: i.sigla + ' — ' + i.nome,
            }));
        }
        if (b.lista === 'temas') {
            return (estado.dados.plano_acao || [])
                .map(t => t.nome).filter(Boolean);
        }
        return null;
    }

    /** O que a escolha da sigla completa sozinha, sem perguntar de novo. */
    function derivarDoBloco(b) {
        if (b.lista !== 'instituicoes') return null;
        return (dados) => {
            const escolhida = (estado.instituicoes || []).find(
                i => String(i.sigla) === String(dados.sigla));
            if (!escolhida) return null;
            // `ies` é a própria sigla, e sem ele a IES nasce invisível para
            // quem responde por ela.
            //
            // A regra compara `doc.ies` com o `ies_origem` de quem lê, e
            // `casa()` recusa vazio dos dois lados: documento sem `ies` some
            // para o Comitê Administrativo daquela instituição. Quem monta a
            // rede é o CA da coordenadora, e para ele `escopoDeEscrita`
            // devolve `{}` — então nada preenchia o campo, e cada IES
            // cadastrada aqui ficava legível só para a coordenadora.
            //
            // `criarRede` já grava assim a coordenadora (`ies: sigla`); esta
            // linha faz a tela dizer o mesmo.
            const completado = { nome_completo: escolhida.nome, ies: escolhida.sigla };
            if (escolhida.uf) completado.uf = escolhida.uf;
            if (escolhida.municipio) completado.municipio = escolhida.municipio;
            return completado;
        };
    }

    /**
     * Montar a rede é de quem responde por ela.
     *
     * O Comitê Administrativo de uma associada não cadastra as IES da Rede, os
     * temas nem o orçamento do conjunto — ele cuida da própria instituição, e
     * o cadastro de MEMBROS (logo abaixo) continua aberto a ele, que é o passo
     * em que cada IES cadastra a sua gente.
     */
    function montaARede() {
        const s = estado.sessao;
        return !!s && (s.plataforma === true
            || (s.papel === 'comite_administrativo' && s.coordenadora === true));
    }

    /* ---------- Vigência do edital ---------- */

    /** A mesma forma que `definirVigencia` exige no servidor. */
    const RE_MES = /^\d{4}-(0[1-9]|1[0-2])$/;

    /** 'AAAA-MM' -> 'MM/AAAA'. O banco guarda ordenável; a tela mostra legível. */
    function mesBR(v) {
        const m = /^(\d{4})-(\d{2})/.exec(String(v || ''));
        return m ? m[2] + '/' + m[1] : '';
    }

    /**
     * As duas datas de que dependem todos os prazos da rede.
     *
     * Não é escrita direta: `firestore.rules` fecha `redes/{rede}` para todos
     * menos a plataforma, e no mesmo documento moram `plano`, `contrato_fim` e
     * `ativa` — abrir por causa de duas datas entregaria junto a chave do
     * contrato. Quem grava é `definirVigencia`, que confere o papel.
     *
     * Fica no topo da tela porque é o passo que destrava o resto: sem ele o
     * cronograma de relatórios não existe, e é dele que saem os prazos das
     * peças de prestação de contas.
     */
    /**
     * Quem informa a vigência, nesta tela.
     *
     * NÃO é `montaARede()`. Aquele exige `coordenadora === true`, que o gate
     * calcula comparando a IES do vínculo com a da rede — e devolve `false`
     * quando a rede não tem `ies_coordenadora` gravada, que é o caso das
     * provisionadas antes de o campo existir. A callable abre esse caso de
     * propósito (senão a rede fica sem cronograma e sem ninguém que possa
     * resolver), e a tela escondia justamente ele: o servidor deixava, e não
     * havia formulário na tela para chegar lá.
     */
    function informaVigencia() {
        const s = estado.sessao;
        if (!s) return false;
        if (s.plataforma === true) return true;
        if (s.papel !== 'comite_administrativo') return false;
        return s.coordenadora === true
            || !(estado.rede && estado.rede.ies_coordenadora);
    }

    function renderVigencia() {
        const host = document.getElementById('cf-rede');
        if (!host) return;
        host.innerHTML = '';
        if (!informaVigencia()) return;

        // `configRede()` devolve null tanto para "rede não existe" quanto para
        // "a leitura falhou" — e os dois viravam o selo vermelho "não
        // informada", que manda preencher de novo o que talvez já esteja lá.
        if (estado.redeIlegivel) {
            host.innerHTML = '<section class="tl-secao tl-card">'
                + '<div class="tb-cab"><div class="tb-cab-tit">'
                  + '<h3>Vigência do edital</h3>'
                  + '<span class="tb-badge tb-neutro">sem leitura</span>'
                + '</div></div>'
                + '<p class="cf-implant-vazio">Não foi possível ler a configuração '
                  + 'da rede agora. Recarregue a página.</p>'
              + '</section>';
            return;
        }

        const v = (estado.rede && estado.rede.vigencia) || {};
        const temAmbas = !!(v.inicio && v.fim);

        // Recolhido só depois de informada.
        //
        // Faltando, este formulário é o passo que trava a rede inteira — sem as
        // duas datas não há cronograma de relatórios, e nenhum prazo de
        // prestação de contas existe. Escondê-lo atrás de um botão poria uma
        // porta na frente da única coisa que a tela precisa que aconteça.
        //
        // Informada, a vigência já está DITA no selo verde ao lado do título:
        // o formulário deixa de informar e passa a ser o que é, a alteração
        // eventual — e vai para trás do mesmo botão de cabeçalho que os blocos
        // de implantação usam, com o verbo que o próprio botão de salvar usa.
        const aberto = !temAmbas || estado.vigenciaAberta;
        const idForm = 'cf-vigencia-form';

        const sec = document.createElement('section');
        // Recolhido, o cartão é uma linha só — o fato e o botão que o altera —,
        // e os 12px que o cabeçalho reserva para o que viria embaixo viram um
        // vão no pé de um cartão que não tem embaixo.
        sec.className = 'tl-secao tl-card' + (aberto ? '' : ' cf-vig-so-cabecalho');
        sec.innerHTML = '<div class="tb-cab"><div class="tb-cab-tit">'
            + '<h3>Vigência do edital</h3>'
            + (temAmbas
                ? '<span class="tb-badge tb-ok">' + esc(mesBR(v.inicio))
                  + ' a ' + esc(mesBR(v.fim)) + '</span>'
                : '<span class="tb-badge tb-danger">não informada</span>')
            // Uma frase, e só enquanto falta — a mesma gramática dos blocos de
            // implantação, que explicam o vazio e calam quando estão cheios.
            //
            // Na MESMA linha do título, dentro de `.tb-cab-tit`: era um <p>
            // abaixo do cabeçalho, e uma frase de uma linha ocupando uma faixa
            // inteira empurrava o formulário para baixo sem dizer nada a mais.
            // O contêiner já é flex com `align-items: baseline` e `flex-wrap`,
            // então ela assenta ao lado do selo e quebra sozinha no celular.
            + (temAmbas ? '' : '<span class="cf-vig-motivo">Sem ela o cronograma '
                + 'de relatórios não pode ser gerado.</span>')
            + '</div>'
            // Botão só quando há o que alterar. Faltando a vigência o
            // formulário já está aberto, e um botão de recolher ao lado dele
            // ofereceria fechar justamente o que trava a rede.
            + (temAmbas
                ? '<div class="tb-cab-acoes">'
                  + '<button type="button" class="tb-btn tb-btn-cadastro"'
                  + ' data-vigencia aria-expanded="' + (aberto ? 'true' : 'false') + '"'
                  + ' aria-controls="' + idForm + '">'
                  + '<i class="fi fi-rr-edit" aria-hidden="true"></i>Alterar</button>'
                  + '</div>'
                : '')
            + '</div>'
            + '<form class="mb-form cf-vigencia" id="' + idForm + '"'
              + (aberto ? '' : ' hidden') + '>'
              + '<div class="mb-linha">'
                // `pattern` e `placeholder` não são enfeite: Safari e Firefox
                // no desktop não implementam `type="month"` e o campo cai para
                // texto livre. Sem eles, `required` passava com qualquer coisa
                // digitada e a conferência de ordem virava comparação
                // alfabética de frase. Quem suporta `month` ignora os dois.
                + '<label>Início<span class="mb-req">*</span>'
                  + '<input type="month" name="inicio" required placeholder="AAAA-MM"'
                    + ' pattern="\\d{4}-(0[1-9]|1[0-2])" value="'
                    + esc(String(v.inicio || '').slice(0, 7)) + '">'
                + '</label>'
                + '<label>Fim<span class="mb-req">*</span>'
                  + '<input type="month" name="fim" required placeholder="AAAA-MM"'
                    + ' pattern="\\d{4}-(0[1-9]|1[0-2])" value="'
                    + esc(String(v.fim || '').slice(0, 7)) + '">'
                + '</label>'
              + '</div>'
              + '<div class="mb-acoes">'
                + '<button type="submit" class="mb-btn mb-btn-primario">'
                  + (temAmbas ? 'Alterar' : 'Salvar') + '</button>'
                + '<span class="mb-status" aria-live="polite"></span>'
              + '</div>'
            + '</form>';
        host.appendChild(sec);

        const form = sec.querySelector('.cf-vigencia');
        const status = sec.querySelector('.mb-status');

        const botao = sec.querySelector('[data-vigencia]');
        if (botao) {
            botao.addEventListener('click', () => {
                estado.vigenciaAberta = !estado.vigenciaAberta;
                botao.setAttribute('aria-expanded',
                    estado.vigenciaAberta ? 'true' : 'false');
                form.hidden = !estado.vigenciaAberta;
                sec.classList.toggle('cf-vig-so-cabecalho', !estado.vigenciaAberta);
                if (!estado.vigenciaAberta) return;
                // O mês de início é onde a alteração começa, e chegar nele pelo
                // teclado custaria dois Tab depois do clique que já foi dado.
                const primeiro = form.querySelector('input');
                if (primeiro) primeiro.focus({ preventScroll: true });
            });
        }

        form.addEventListener('submit', async (ev) => {
            ev.preventDefault();
            const inicio = String(form.inicio.value || '').trim();
            const fim = String(form.fim.value || '').trim();
            // A mesma forma que o servidor exige, conferida antes de comparar:
            // onde `type="month"` não existe, o campo é texto livre e
            // `'setembro' < 'agosto'` não quer dizer nada.
            if (!RE_MES.test(inicio) || !RE_MES.test(fim)) {
                status.textContent = 'Use o formato AAAA-MM (ex.: 2026-08).';
                status.className = 'mb-status mb-erro';
                return;
            }
            if (fim < inicio) {
                status.textContent = 'O fim vem depois do início.';
                status.className = 'mb-status mb-erro';
                return;
            }
            status.textContent = 'Salvando…';
            status.className = 'mb-status';
            const r = await window.CGT_CALL.definirVigencia({
                rede: window.CGT.REDE, vigencia: { inicio: inicio, fim: fim },
            });
            if (!r.ok) {
                status.textContent = r.erro;
                status.className = 'mb-status mb-erro';
                return;
            }
            // O que a rotina devolve É o que ficou gravado — e vem normalizado,
            // com o dia explícito, que não é o que foi enviado. Usar a resposta
            // evita uma segunda leitura que pode falhar e apagar da tela o que
            // acabou de ser salvo.
            if (estado.rede) estado.rede.vigencia = (r.dados && r.dados.vigencia) || estado.rede.vigencia;
            // Aberto ao redesenhar, e não recolhido pela boa notícia.
            //
            // Gravada a vigência, `temAmbas` passa a ser verdadeiro e o bloco
            // nasceria fechado — levando junto o `<span aria-live>` que recebe
            // "Vigência salva." e o botão que recebe o foco, os dois para
            // dentro de um `[hidden]`. Ninguém veria, ninguém ouviria, e o
            // foco cairia no `<body>`. Quem recolhe é o botão, depois.
            estado.vigenciaAberta = true;
            // Redesenha PRIMEIRO, confirma depois — e no nó novo.
            //
            // Escrever antes não funcionava: `renderVigencia()` começa com
            // `host.innerHTML = ''`, e as duas instruções rodam na mesma tarefa
            // síncrona. O `<span aria-live>` que recebia o texto era destruído
            // antes de o navegador pintar e antes de o leitor de tela processar
            // a fila da região viva: ninguém via, ninguém ouvia. Reenviar as
            // mesmas datas ficava indistinguível de não ter feito nada.
            renderVigencia();
            const novo = document.querySelector('#cf-rede .cf-vigencia');
            const st = novo && novo.querySelector('.mb-status');
            if (st) {
                st.textContent = 'Vigência salva.';
                st.className = 'mb-status mb-ok';
            }
            const dnv = novo && novo.querySelector('button[type="submit"]');
            if (dnv) dnv.focus();
        });
    }

    /** Rolagem suave, menos para quem pediu ao sistema para reduzir movimento. */
    function suavidade() {
        return (window.matchMedia
            && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
            ? 'auto' : 'smooth';
    }

    /**
     * Monta o formulário do bloco dentro do painel, uma vez só.
     *
     * Na primeira abertura, e não no desenho da tela: os cinco blocos somados
     * passam de vinte campos, e o comum aqui é cadastrar num bloco de cada vez
     * — montar todos de saída é trabalho para formulário que ninguém abriu.
     */
    function montarCadastro(sec, b, escopo) {
        const painel = sec.querySelector('.cf-implant-form');
        if (!painel || painel.firstChild) return painel;

        let campos = camposBasicos(b.colecao, b.campos, escopo);
        // Com um punhado de campos, "opcional" nao existe: cada um que
        // sobrou e' o minimo para o registro significar alguma coisa.
        const exigidos = new Set(b.obrigatorios || []);
        campos = campos.map(c => (exigidos.has(c.nome)
            ? Object.assign({}, c, { obrigatorio: true })
            : c));
        // Dicas que o bloco cala, uma a uma e com o motivo dito em `IMPLANTACAO`.
        campos = campos.map(c => ((b.dicas && c.nome in b.dicas)
            ? Object.assign({}, c, { dica: b.dicas[c.nome] })
            : c));
        // Os rótulos humanos da fonte. O catálogo traz `capes | fap |
        // contrapartida_ies | internacional | outra` — vocabulário de banco,
        // que numa tela de implantação faz a pessoa escolher no chute.
        if (b.fonteRotulos) campos = comOpcoes(campos, 'fonte', b.fonteRotulos);
        const opcoes = opcoesDoBloco(b);
        if (opcoes && opcoes.length) {
            // O campo que a lista substitui é o primeiro do bloco no caso
            // das IES (`sigla`) e o `tema` no caso dos projetos.
            const alvo = b.lista === 'instituicoes' ? 'sigla' : 'tema';
            campos = comOpcoes(campos, alvo, opcoes, { obrigatorio: true });
        }
        // Um subconjunto das opções que o catálogo traz. O catálogo é do
        // edital inteiro; esta tela é a implantação, e mostrar as seis
        // espécies de termo aqui convida a cadastrar na hora errada o que
        // só existe meses depois.
        Object.keys(b.tipos || {}).forEach(nome => {
            campos = comOpcoes(campos, nome, b.tipos[nome], { obrigatorio: true });
        });
        campos = comoArquivo(campos, b);

        window.CGT_FORM.render(painel, {
            colecao: b.colecao,
            titulo: 'Cadastrar ' + (b.acao || b.singular),
            campos: campos,
              // Colecao com chave natural grava por `setDoc` no id da chave —
              // e a duplicata deixa de caber.
              chave: b.chave,
            fixos: escopo,
            derivar: derivarDoBloco(b),
            // Já aberto: quem abre e fecha é o botão do cabeçalho, e o
            // recolhível que `form-cadastro.js` monta seria um segundo
            // "Cadastrar IES" a dois dedos do primeiro. A folha esconde o
            // `<summary>` dele.
            aberto: true,
            aoSalvar: function () {
                estado.salvou = b.colecao;
                return recarregar();
            },
        });
        return painel;
    }

    /**
     * Abre ou fecha o painel de cadastro do bloco.
     *
     * Devolve o formulário quando fica aberto, e `null` quando fecha — quem
     * chama costuma querer mexer no que abriu.
     */
    function alternarCadastro(sec, b, escopo, abrir) {
        const botao = sec.querySelector('[data-cadastro]');
        const painel = sec.querySelector('.cf-implant-form');
        if (!botao || !painel) return null;
        if (abrir === undefined) {
            abrir = botao.getAttribute('aria-expanded') !== 'true';
        }
        botao.setAttribute('aria-expanded', abrir ? 'true' : 'false');
        painel.hidden = !abrir;
        if (abrir) estado.cadastroAberto.add(b.colecao);
        else estado.cadastroAberto.delete(b.colecao);
        if (!abrir) return null;
        montarCadastro(sec, b, escopo);
        return painel.querySelector('form');
    }

    /** Abre pelo botão do cabeçalho: foco no primeiro campo, painel à vista. */
    function abrirPeloBotao(sec, b, escopo) {
        const form = alternarCadastro(sec, b, escopo);
        if (!form) return;
        const primeiro = form.querySelector('input, select, textarea');
        if (primeiro) primeiro.focus({ preventScroll: true });
        const painel = sec.querySelector('.cf-implant-form');
        if (painel && painel.scrollIntoView) {
            painel.scrollIntoView({ block: 'nearest', behavior: suavidade() });
        }
    }

    /**
     * Clicar numa sigla sugerida PREENCHE o formulário — não grava.
     *
     * A validação que o operador faz é apertar Cadastrar depois de ver o que
     * entrou; gravar no clique tiraria dele justamente o ato de conferir, que é
     * o motivo de a sugestão poder errar sem custo.
     *
     * Abrir vem ANTES de preencher: com o painel fechado o formulário não está
     * na tela, a sigla entrava num campo que ninguém via e o `focus()` no botão
     * de salvar não ia a lugar nenhum. Clicar numa sigla não fazia nada.
     *
     * O papel vem derivado: coordenadora é a que o documento da rede declara, e
     * o resto é associada. É a mesma conta que o servidor faz, e pedi-la de
     * novo seria perguntar o que o sistema sabe.
     */
    function preencherComSugestao(sec, b, escopo, chip) {
        const form = alternarCadastro(sec, b, escopo, true);
        if (!form) return;
        const sigla = chip.dataset.sigla;
        const coord = String((estado.rede && estado.rede.ies_coordenadora) || '');
        if (form.elements.sigla) form.elements.sigla.value = sigla;
        if (form.elements.papel) {
            form.elements.papel.value =
                sigla === coord ? 'coordenadora' : 'associada';
        }
        const submit = form.querySelector('button[type="submit"]');
        if (submit) submit.focus();
    }

    /** As duas ações do bloco: o botão do cabeçalho e os chips da sugestão. */
    function aoClicarNoBloco(sec, b, escopo, ev) {
        const alvo = ev.target.closest
            && ev.target.closest('[data-cadastro], .cf-sug-add');
        if (!alvo || !sec.contains(alvo)) return;
        if (alvo.classList.contains('cf-sug-add')) {
            preencherComSugestao(sec, b, escopo, alvo);
        } else {
            abrirPeloBotao(sec, b, escopo);
        }
    }

    /**
     * Reabre o painel que estava aberto antes do redesenho.
     *
     * `recarregar()` refaz a implantação inteira a cada gravação, e quem
     * implanta uma rede cadastra seis IES seguidas: fechar o formulário a cada
     * uma cobrava um clique por instituição só para voltar ao mesmo lugar.
     *
     * O foco volta ao primeiro campo de quem acabou de gravar — ele tinha
     * ficado no botão que o redesenho destruiu, ou seja, de volta ao `<body>`,
     * e quem cadastra a lista pelo teclado perdia o lugar a cada registro. Só
     * se ninguém o pegou no caminho: a releitura leva um instante, e tomá-lo de
     * onde a pessoa já está é pior do que não devolver.
     */
    function reabrirCadastro(sec, b, escopo) {
        if (!estado.cadastroAberto.has(b.colecao)) return;
        const form = alternarCadastro(sec, b, escopo, true);
        if (!form || estado.salvou !== b.colecao) return;
        if (document.activeElement !== document.body) return;
        const primeiro = form.querySelector('input, select, textarea');
        if (primeiro) primeiro.focus({ preventScroll: true });
    }

    function renderImplantacao() {
        const host = document.getElementById('cf-implantacao');
        if (!host || !window.CGT_FORM || !window.CGT_CAMPOS_DE) return;
        host.innerHTML = '';
        if (!montaARede()) return;

        for (const b of IMPLANTACAO) {
            const escopo = window.CGT.escopoDeEscrita(b.colecao, estado.sessao);
            if (!escopo) continue;

            const itens = estado.dados[b.colecao] || [];
            // O bloco de que este depende, quando ele ainda está vazio. Nomeado
            // pelo que se faz com ele: é o título dele que a frase mostra, e é
            // a existência dele que decide se há botão de cadastrar.
            const antes = (b.depende && !(estado.dados[b.depende] || []).length)
                ? IMPLANTACAO.find(function (x) { return x.colecao === b.depende; })
                : null;
            const idPainel = 'cf-cad-' + b.colecao;

            const sec = document.createElement('section');
            sec.className = 'tl-secao tl-card';
            sec.innerHTML = '<div class="tb-cab"><div class="tb-cab-tit">'
                + '<h3>' + esc(b.titulo) + '</h3>'
                + '<span class="tb-contagem">' + itens.length + ' '
                  + esc(b.singular) + (itens.length === 1 ? '' : 's') + '</span>'
                + '</div><div class="tb-cab-acoes">'
                  // Cadastrar na MESMA linha do título, e não numa faixa
                  // própria embaixo. É a `.tb-btn-cadastro` das tabelas e do
                  // cadastro de membros, na mesma ordem que lá: a ação antes
                  // do link, porque o link leva embora.
                  //
                  // Sem a dependência não há botão: o que se pede não é um
                  // clique aqui, é cadastrar outra coisa antes. Botão desligado
                  // diria isso só a quem passasse o mouse por cima — quem diz é
                  // a frase no corpo do bloco.
                  + (antes ? ''
                     : '<button type="button" class="tb-btn tb-btn-cadastro"'
                       + ' data-cadastro aria-expanded="false"'
                       + ' aria-controls="' + idPainel + '">'
                       + '<i class="fi fi-rr-plus-small" aria-hidden="true"></i>'
                       + 'Cadastrar ' + esc(b.acao || b.singular) + '</button>')
                  + '<a class="tb-btn tb-btn-link" href="' + esc(b.completa.href)
                  + '">Completar em ' + esc(b.completa.onde) + '</a>'
                + '</div></div>'
                + (itens.length
                    ? '<p class="cf-implant-itens">' + itens.slice(0, 12).map(function (i) {
                        // O orçamento é rotulado pelo valor, e valor cru na
                        // etiqueta ("1200000") não se lê como dinheiro.
                        const cru = i[b.rotulo];
                        const texto = (b.colecao === 'orcamento' && cru != null)
                            ? window.CGT.fmtMoeda(cru)
                            : (cru || i.id);
                        return '<span class="tb-badge tb-neutro">'
                             + esc(texto) + '</span>';
                      }).join(' ')
                      + (itens.length > 12
                          ? ' <span class="cf-implant-mais">e mais '
                            + (itens.length - 12) + '</span>'
                          : '')
                      + '</p>'
                    : '<p class="cf-implant-vazio">' + esc(b.porque) + '</p>')
                // A sugestão do edital vem ANTES do formulário: a pergunta que
                // ela responde ("quais são as minhas?") vem antes da que o
                // formulário faz ("qual você quer cadastrar?").
                + (b.lista === 'instituicoes'
                    ? sugestaoHTML(estado.doEdital,
                        new Set(itens.map(i => i.sigla || i.id)))
                    : '')
                // O botão subiu para o cabeçalho; o PAINEL ficou aqui embaixo,
                // e não foi esquecimento. É daqui que ele responde à pergunta
                // anterior — e são os chips logo acima que o preenchem: chip
                // que preenche um formulário desenhado antes dele preenche o
                // que a pessoa já passou.
                + (antes
                    ? '<p class="cf-implant-vazio">Cadastre antes: '
                      + esc(antes.titulo) + '.</p>'
                    : '<div class="cf-implant-form" id="' + idPainel
                      + '" hidden></div>');
            host.appendChild(sec);

            if (antes) continue;

            sec.addEventListener('click',
                (ev) => aoClicarNoBloco(sec, b, escopo, ev));

            reabrirCadastro(sec, b, escopo);
        }
        // Consumido, e depois do laço: o foco volta UMA vez, para quem acabou
        // de gravar. Zerar dentro do laço deixava a marca pendurada quando o
        // bloco que gravou saía cedo — e o redesenho seguinte, que não tem nada
        // com ela, roubaria o foco de onde a pessoa estivesse.
        estado.salvou = null;
    }

    /**
     * As IES que ESTA rede cadastrou — não as 112 do edital.
     *
     * A sigla escolhida no cadastro de membro vira o `ies_origem` do vínculo,
     * e é por ela que a regra do Firestore decide o que a pessoa enxerga
     * (`doc.ies` contra `ies_origem`). Oferecer o catálogo inteiro deixaria
     * cadastrar alguém numa instituição que não é da rede: o vínculo nasce, o
     * convite sai, a pessoa entra e não vê nada — com a mesma cara de um
     * sistema quebrado.
     *
     * A fonte é `diagnostico`, que é onde uma IES existe: é lá que o bloco
     * "IES da Rede", acima nesta mesma tela, grava cada uma, e é lá que
     * `criarRede` põe a coordenadora quando a rede nasce.
     */
    function iesDaRede() {
        const vistas = new Set();
        const lista = [];
        (estado.dados.diagnostico || []).forEach(i => {
            const sigla = i.sigla || i.id;
            if (!sigla || vistas.has(sigla)) return;
            vistas.add(sigla);
            lista.push({ sigla: sigla, nome: i.nome_completo || '' });
        });
        return lista.sort((a, b) => a.sigla.localeCompare(b.sigla));
    }

    function renderMembros() {
        const host = document.getElementById('cf-membros');
        if (!host || !window.CGT_MEMBROS_UI) return;
        window.CGT_MEMBROS_UI.render(host, {
            membros: estado.dados.membros || [],
            temas: (estado.dados.plano_acao || []).map(t => t.nome).filter(Boolean),
            projetos: estado.dados.projetos || [],
            ies: iesDaRede(),
            podeCadastrar: podeCadastrar(),
            // A lista já vem aparada pela regra; a sessão é o que permite à tela
            // DIZER de quem ela é, em vez de parecer uma rede com pouca gente.
            sessao: estado.sessao,
            aoMudar: recarregar,
        });
    }

    async function recarregar() {
        const nomes = ['membros', 'beneficiarios', 'plano_acao', 'projetos',
                       'diagnostico', 'orcamento', 'termos'];
        const res = await Promise.all(nomes.map(n => carregar(n).catch(() => [])));
        nomes.forEach((n, i) => { estado.dados[n] = res[i] || []; });
        // O doc da rede não é coleção — vem à parte, e é dele que sai a
        // vigência do edital.
        // Estrito: distingue "rede sem doc" de "nao deu para ler". O bloco da
        // vigencia oferece um formulario, e formulario que nasce vazio por
        // falha de leitura pede para redigitar o que ja' esta' gravado.
        try {
            estado.rede = await window.CGT.configRede({ estrito: true });
            estado.redeIlegivel = false;
        } catch (e) {
            estado.rede = null;
            estado.redeIlegivel = true;
        }
        // As 112 IES do edital, para o cadastro escolher em vez de digitar.
        // Falha vira lista vazia: `opcoesDoBloco` devolve nada e o campo
        // continua sendo o do catálogo — cadastro sem sugestão, mas aberto.
        estado.instituicoes = window.CGT_LISTAS
            ? await window.CGT_LISTAS.instituicoes().catch(() => [])
            : [];

        // E as 33 redes aprovadas, para saber quais IES sao as DESTA. O
        // casamento e por semelhanca e pode errar — a tela diz qual rede
        // casou, e quem cadastra confere antes de aceitar.
        estado.doEdital = window.CGT_LISTAS
            ? redeDoEdital(await window.CGT_LISTAS.redes().catch(() => []))
            : null;

        renderVigencia();
        renderImplantacao();
        renderNominal();
        renderMembros();
    }

    async function iniciar() {

        // A sessão vem primeiro. Ler as quatro coleções antes do portão gastava
        // consultas que a regra ia recusar, e pintava a tela por um instante
        // antes de fechá-la na cara de quem não devia vê-la.
        await resolverSessao();
        if (!estado.liberado) { renderRestrito(); return; }

        const nomes = ['membros', 'beneficiarios', 'plano_acao', 'projetos',
                       'diagnostico', 'orcamento', 'termos'];
        const res = await Promise.all(nomes.map(n => carregar(n).catch(() => [])));
        nomes.forEach((n, i) => { estado.dados[n] = res[i] || []; });
        // Estrito: distingue "rede sem doc" de "nao deu para ler". O bloco da
        // vigencia oferece um formulario, e formulario que nasce vazio por
        // falha de leitura pede para redigitar o que ja' esta' gravado.
        try {
            estado.rede = await window.CGT.configRede({ estrito: true });
            estado.redeIlegivel = false;
        } catch (e) {
            estado.rede = null;
            estado.redeIlegivel = true;
        }

        // As 112 IES do edital, para o cadastro escolher em vez de digitar.
        // Falha vira lista vazia: `opcoesDoBloco` devolve nada e o campo
        // continua sendo o do catálogo — cadastro sem sugestão, mas aberto.
        estado.instituicoes = window.CGT_LISTAS
            ? await window.CGT_LISTAS.instituicoes().catch(() => [])
            : [];

        // E as 33 redes aprovadas, para saber quais IES sao as DESTA. O
        // casamento e por semelhanca e pode errar — a tela diz qual rede
        // casou, e quem cadastra confere antes de aceitar.
        estado.doEdital = window.CGT_LISTAS
            ? redeDoEdital(await window.CGT_LISTAS.redes().catch(() => []))
            : null;

        renderVigencia();
        renderImplantacao();
        renderNominal();
        renderMembros();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
