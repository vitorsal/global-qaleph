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
                     vigenciaAberta: true,
                     orcPaginacao: {},
                     planosPaginacao: { pagina: 1, acumulado: false } };

    // As coleções que esta tela lê.
    //
    // Uma lista só, e não duas: `iniciar()` e `recarregar()` liam a mesma
    // coisa em dois lugares, e uma coleção acrescentada num deles apareceria
    // na primeira pintura e sumiria na primeira gravação — ou o contrário.
    const COLECOES = ['membros', 'temas', 'planos', 'projetos',
                      'diagnostico', 'orcamento', 'termos', 'reunioes'];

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
        const sessaoLocal = localStorage.getItem('cgt_sessao');
        if (sessaoLocal) {
            try {
                const s = JSON.parse(sessaoLocal);
                estado.sessao = s;
                estado.uid = s.uid || s.email;
                estado.papel = s.papel;
                estado.plataforma = !!s.plataforma;
                estado.liberado = PAPEIS_ADMIN.indexOf(s.papel) >= 0 || estado.plataforma;
                return;
            } catch (_) {}
        }
    }

    /* ---------- Nominal ---------- */

    // `membros` saiu daqui. A mesma coleção aparecia duas vezes na tela — em
    // cima, "Membros da rede", com o vínculo e as ações; embaixo, a ficha, a
    // busca e a exportação. Não eram telas concorrentes por acaso: a de baixo
    // nem cadastro tinha, porque `membros` é escrita por callable e está fora
    // do catálogo de campos. O que ela fazia de único — buscar, exportar e
    // mostrar cargo/titularidade/mandato — foi para a lista de cima.
    const BLOCOS = [];

    function renderNominal() {
        const host = document.getElementById('cf-nominal');
        if (!host) return;

        if (!estado.liberado) {
            host.hidden = false;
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
                         ? 'Sessão ativa como ' + esc(window.CGT.papelLabel(estado.papel) || 'sem papel na rede') + '.'
                         : 'Sem sessão nesta página.')
                    + '</p>'
                  + '</div>'
                + '</div>';
            return;
        }

        host.innerHTML = '';
        if (!BLOCOS.length) {
            host.hidden = true;
            return;
        }
        host.hidden = false;
        BLOCOS.forEach((b, i) => {
            const sec = document.createElement('section');
            sec.className = 'dm-bloco';
            sec.id = 'cf-bloco-' + i;
            host.appendChild(sec);
            window.CGT_TABELA.render(sec, Object.assign({}, b, {
                docs: estado.dados[b.colecao] || [],
                sessao: estado.sessao,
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
            labels: {
                sigla: 'Nome da Instituição',
                papel: 'Coordenadora ou Associada',
            },
            tipos: {
                papel: [
                    { valor: 'coordenadora', label: 'Coordenadora' },
                    { valor: 'associada', label: 'Associada' },
                ],
            },
        },
        {
            colecao: 'temas', titulo: 'Temas estratégicos',
            singular: 'tema', rotulo: 'nome',
            campos: ['nome', 'coordenador'],
            obrigatorios: ['nome'],
            labels: { coordenador: 'Coordenador do Tema' },
            dicas: { coordenador: 'Indique quem coordenará este Tema na rede (user_id, e-mail ou nome)' },
            chave: 'nome',
            completa: { onde: 'Plano de Ação', href: '../plano-acao/' },
            porque: 'O tema precisa existir antes de alguém coordená-lo.',
        },
        {
            colecao: 'orcamento', titulo: 'Orçamento',
            singular: 'linha', rotulo: 'aprovado', acao: 'orçamento',
            painel: 'orcamento',
            completa: { onde: 'Orçamento', href: '../orcamento/' },
        },
        {
            colecao: 'planos', titulo: 'Plano de Ação',
            singular: 'ação', acao: 'Ação', rotulo: 'titulo', depende: 'temas',
            campos: ['titulo', 'tema', 'responsavel'],
            obrigatorios: ['titulo', 'tema'],
            labels: {
                titulo: 'Título da Ação / Projeto',
                tema: 'Tema Estratégico',
                responsavel: 'Responsável',
            },
            dicas: {
                titulo: 'Ação estratégica ou projeto da rede vinculado ao tema',
                tema: 'Tema ao qual esta ação pertence',
                responsavel: 'Coordenador ou pesquisador responsável',
            },
            lista: 'temas',
            completa: { onde: 'Plano de Ação', href: '../plano-acao/' },
            porque: 'As ações do plano de ação pertencem a um tema — cadastre os temas primeiro.',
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
        {
            colecao: 'reunioes', titulo: 'Ata de reunião do Comitê Gestor',
            singular: 'ata', acao: 'ata', rotulo: 'data',
            campos: ['data', 'data_envio_capes', 'pauta', 'arquivo_ata'],
            obrigatorios: ['data', 'arquivo_ata'],
            labels: {
                data: 'Data da reunião',
                data_envio_capes: 'Data de envio à CAPES',
                pauta: 'Pauta / Resumo das deliberações',
                arquivo_ata: 'PDF da ata assinada',
            },
            dicas: {
                data: '',
                data_envio_capes: 'Deixe em branco para usar a própria data da reunião',
                pauta: 'Principais temas tratados na reunião de instalação do Comitê Gestor',
            },
            completa: { onde: 'Instrumentos', href: '../instrumentos/' },
            porque: 'A ata da primeira reunião do Comitê Gestor comprova o início das '
                  + 'atividades da Rede (Edital 13/2025, item 25.3).',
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
        const ehTermos = b.colecao === 'termos';
        return campos.map(c => ((c.nome === 'arquivo' || c.nome === 'arquivo_ata')
            ? Object.assign({}, c, {
                tipo: 'arquivo',
                label: (b.labels && b.labels[c.nome]) || 'PDF assinado',
                accept: 'application/pdf',
                maxBytes: ehTermos ? 1 * 1024 * 1024 : undefined,
                dicaArquivo: ehTermos ? 'PDF, até 1 MB.' : 'PDF, até 10 MB.',
                obrigatorio: (b.obrigatorios || []).indexOf(c.nome) >= 0,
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
            return (estado.dados.temas || [])
                .map(t => t.nome).filter(Boolean);
        }
        return null;
    }

    /** O que a escolha da sigla ou campos completa sozinha, sem perguntar de novo. */
    function derivarDoBloco(b) {
        if (b.colecao === 'planos') {
            return (dados) => {
                if (!dados) return null;
                return {
                    tema_nome: dados.tema || dados.tema_nome,
                    tema: dados.tema || dados.tema_nome,
                };
            };
        }
        if (b.colecao === 'reunioes') {
            return (dados) => {
                if (!dados) return null;
                return {
                    instancia: dados.instancia || 'comite_gestor',
                    primeira_reuniao: dados.primeira_reuniao !== undefined ? dados.primeira_reuniao : true,
                    data_envio_capes: dados.data_envio_capes || dados.data || '',
                };
            };
        }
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

    /** Converte 'AAAA-MM' (ou 'AAAA-MM-DD') para 'MM/AAAA'. Se já for 'MM/AAAA', mantém. */
    function mesBR(v) {
        if (!v) return '';
        const s = String(v).trim();
        const mIso = /^(\d{4})-(\d{2})/.exec(s);
        if (mIso) return mIso[2] + '/' + mIso[1];
        const mBr = /^(\d{1,2})\/(\d{4})$/.exec(s);
        if (mBr) return mBr[1].padStart(2, '0') + '/' + mBr[2];
        return s;
    }

    /** Converte 'MM/AAAA' (ou 'AAAA-MM') para 'AAAA-MM'. */
    function mesISO(v) {
        if (!v) return '';
        const s = String(v).trim();
        const mIso = /^(\d{4})-(0[1-9]|1[0-2])/.exec(s);
        if (mIso) return mIso[1] + '-' + mIso[2];
        const mBr = /^(\d{1,2})\/(\d{4})$/.exec(s);
        if (mBr) {
            const mes = mBr[1].padStart(2, '0');
            const ano = mBr[2];
            const nMes = Number(mes);
            if (nMes >= 1 && nMes <= 12) {
                return ano + '-' + mes;
            }
        }
        return '';
    }

    /** Valida o valor digitado no input de mês/ano. */
    function validarMesInput(input) {
        const val = String(input.value || '').trim();
        if (!val) {
            input.setCustomValidity('');
            return true;
        }
        const iso = mesISO(val);
        if (!iso) {
            input.setCustomValidity('Mês e ano inválidos (use MM/AAAA)');
            return false;
        }
        const ano = Number(iso.slice(0, 4));
        if (ano < 1900 || ano > 2100) {
            input.setCustomValidity('Ano inválido');
            return false;
        }
        input.setCustomValidity('');
        return true;
    }

    /**
     * Liga máscara fluida MM/AAAA ao campo de mês/ano com suporte a
     * backspace inteligente, auto-formatação e integração ao calendário nativo.
     */
    function ligarMascaraMesAno(input) {
        if (!input || input._mascaraMesLigada) return;
        input._mascaraMesLigada = true;

        const wrap = input.closest('.fc-data-wrap');
        const btn = wrap && wrap.querySelector('.fc-data-btn');
        const picker = wrap && wrap.querySelector('.fc-data-picker');

        // Se o navegador não suportar type="month" nativo (ex.: Firefox no desktop),
        // alternar o seletor invisível para "date" para que continue abrindo o calendário
        if (picker && picker.type !== 'month') {
            picker.type = 'date';
        }

        // 1. Backspace inteligente: ao chegar na barra '/', apaga a barra e o dígito anterior
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace') {
                const selStart = input.selectionStart;
                const selEnd = input.selectionEnd;
                if (selStart === selEnd && selStart > 0 && input.value[selStart - 1] === '/') {
                    e.preventDefault();
                    const val = input.value;
                    const antes = val.slice(0, selStart - 2);
                    const depois = val.slice(selStart);
                    input.value = antes + depois;
                    const newPos = Math.max(0, selStart - 2);
                    input.setSelectionRange(newPos, newPos);
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                }
            }
        });

        // 2. Máscara fluida ao digitar / colar
        input.addEventListener('input', () => {
            let val = input.value;
            // Se colar no formato ISO (AAAA-MM ou AAAA-MM-DD), converter na hora para MM/AAAA
            if (/^\d{4}-\d{2}/.test(val)) {
                val = mesBR(val);
            }
            // Se o usuário digitou "8/" no começo, auto-completa para "08/"
            if (/^\d\//.test(val)) {
                val = '0' + val;
            }
            const limpo = val.replace(/\D/g, '').slice(0, 6);
            let formatado = limpo;
            if (limpo.length >= 3) {
                formatado = limpo.slice(0, 2) + '/' + limpo.slice(2);
            }

            if (input.value !== formatado) {
                const posAtual = input.selectionStart || 0;
                const diferenca = formatado.length - val.length;
                input.value = formatado;
                const novaPos = Math.max(0, posAtual + diferenca);
                input.setSelectionRange(novaPos, novaPos);
            }

            if (formatado.length === 7) {
                validarMesInput(input);
            } else {
                input.setCustomValidity('');
            }
        });

        // 3. Validação e autopadding no blur (ex.: 8/2026 -> 08/2026)
        input.addEventListener('blur', () => {
            const val = input.value.trim();
            if (!val) {
                input.setCustomValidity('');
                return;
            }
            const m = val.match(/^(\d)\/(\d{4})$/);
            if (m) {
                input.value = '0' + m[1] + '/' + m[2];
            }
            validarMesInput(input);
        });

        // 4. Integração com o seletor visual de calendário
        if (btn && picker) {
            btn.addEventListener('click', (ev) => {
                ev.preventDefault();
                const iso = mesISO(input.value);
                if (iso) {
                    if (picker.type === 'month') {
                        picker.value = iso;
                    } else {
                        picker.value = iso + '-01';
                    }
                }
                try {
                    if (typeof picker.showPicker === 'function') {
                        picker.showPicker();
                    } else {
                        picker.focus();
                        picker.click();
                    }
                } catch (_) {
                    input.focus();
                }
            });

            picker.addEventListener('change', () => {
                if (picker.value) {
                    input.value = mesBR(picker.value);
                    input.setCustomValidity('');
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                    input.dispatchEvent(new Event('change', { bubbles: true }));
                }
            });
        }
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
                  + '<button type="button" class="tb-btn tb-btn-sec cf-btn-toggle-vigencia' + (aberto ? ' tb-btn-primario' : '') + '"'
                  + ' id="cf-btn-toggle-vigencia" data-vigencia aria-expanded="' + (aberto ? 'true' : 'false') + '"'
                  + ' aria-controls="' + idForm + '" title="Exibir/ocultar formulário de vigência">'
                  + '<i class="fi fi-rr-calendar" aria-hidden="true"></i> Ajustar Vigência</button>'
                  + '</div>'
                : '')
            + '</div>'
            + '<form class="mb-form cf-vigencia" id="' + idForm + '"'
              + (aberto ? '' : ' hidden') + '>'
              + '<div class="mb-linha">'
                + '<label>Início<span class="mb-req">*</span>'
                  + '<div class="fc-data-wrap">'
                    + '<input type="text" inputmode="numeric" class="fc-data-campo" name="inicio" required'
                      + ' placeholder="MM/AAAA" maxlength="7" autocomplete="off"'
                      + ' value="' + esc(mesBR(v.inicio)) + '">'
                    + '<button type="button" class="fc-data-btn" title="Abrir calendário" tabindex="-1" aria-label="Abrir calendário">'
                      + '<i class="fi fi-rr-calendar" aria-hidden="true"></i></button>'
                    + '<input type="month" class="fc-data-picker" tabindex="-1" aria-hidden="true">'
                  + '</div>'
                + '</label>'
                + '<label>Fim<span class="mb-req">*</span>'
                  + '<div class="fc-data-wrap">'
                    + '<input type="text" inputmode="numeric" class="fc-data-campo" name="fim" required'
                      + ' placeholder="MM/AAAA" maxlength="7" autocomplete="off"'
                      + ' value="' + esc(mesBR(v.fim)) + '">'
                    + '<button type="button" class="fc-data-btn" title="Abrir calendário" tabindex="-1" aria-label="Abrir calendário">'
                      + '<i class="fi fi-rr-calendar" aria-hidden="true"></i></button>'
                    + '<input type="month" class="fc-data-picker" tabindex="-1" aria-hidden="true">'
                  + '</div>'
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

        form.querySelectorAll('.fc-data-wrap input.fc-data-campo').forEach(ligarMascaraMesAno);

        const botao = sec.querySelector('[data-vigencia]');
        if (botao) {
            botao.addEventListener('click', () => {
                estado.vigenciaAberta = !estado.vigenciaAberta;
                botao.setAttribute('aria-expanded',
                    estado.vigenciaAberta ? 'true' : 'false');
                botao.classList.toggle('tb-btn-primario', estado.vigenciaAberta);
                form.hidden = !estado.vigenciaAberta;
                sec.classList.toggle('cf-vig-so-cabecalho', !estado.vigenciaAberta);
                if (!estado.vigenciaAberta) return;
                // O mês de início é onde a alteração começa, e chegar nele pelo
                // teclado custaria dois Tab depois do clique que já foi dado.
                const primeiro = form.querySelector('.fc-data-campo');
                if (primeiro) primeiro.focus({ preventScroll: true });
            });
        }

        form.addEventListener('submit', async (ev) => {
            ev.preventDefault();
            const inicioRaw = String(form.inicio.value || '').trim();
            const fimRaw = String(form.fim.value || '').trim();
            const inicio = mesISO(inicioRaw);
            const fim = mesISO(fimRaw);

            if (!inicio || !fim) {
                status.textContent = 'Informe o mês e ano no formato MM/AAAA (ex.: 08/2026).';
                status.className = 'mb-status mb-erro';
                return;
            }
            if (fim < inicio) {
                status.textContent = 'O fim da vigência deve ser posterior ao início.';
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
            if (estado.rede) estado.rede.vigencia = (r.dados && r.dados.vigencia) || { inicio: inicio, fim: fim };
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

    /* ---------- Orçamento: o envelope e a distribuição ---------- */

    // As origens do recurso financeiro da rede.
    const FONTES_ORC = [
        { valor: 'capes', label: 'CAPES' },
        { valor: 'cnpq', label: 'CNPq' },
        { valor: 'fapeg', label: 'FAPEG' },
        { valor: 'fap', label: 'Outra FAP estadual' },
        { valor: 'outra', label: 'Outro' },
    ];

    // As QUATRO do edital, e não três. `acoes_institucionais` é o pote que o
    // Comitê Gestor executa fora dos temas; deixá-la de fora daqui tornaria
    // esse dinheiro inalcançável pela única tela que cadastra orçamento.
    const RUBRICAS_ORC = [
        { valor: 'missoes_trabalho', label: 'Missões de trabalho' },
        { valor: 'acoes_institucionais', label: 'Ações institucionais' },
        { valor: 'manutencao_projetos', label: 'Manutenção de projetos' },
        { valor: 'bolsas', label: 'Bolsas' },
    ];

    /**
     * Os exercícios que esta rede tem.
     *
     * Saem da vigência do edital, informada no topo desta mesma tela. O teto é
     * ANUAL e remanejar entre exercícios é vedado, então o ano não é detalhe de
     * classificação: é parte da identidade da linha.
     */
    function exerciciosDaRede() {
        const v = (estado.rede && estado.rede.vigencia) || {};
        const ini = parseInt(String(v.inicio || '').slice(0, 4), 10);
        const fim = parseInt(String(v.fim || '').slice(0, 4), 10);
        if (ini && fim && fim >= ini && fim - ini < 12) {
            const anos = [];
            for (let a = ini; a <= fim; a++) anos.push(a);
            return anos;
        }
        // Sem vigência ainda informada: o ano corrente e os três seguintes — o
        // edital aloca em quatro exercícios.
        const hoje = new Date().getFullYear();
        return [hoje, hoje + 1, hoje + 2, hoje + 3];
    }

    /** `<option>`s com um primeiro item que significa "não informado". */
    function opcoesOrcHTML(lista, vazio, escolhido) {
        return '<option value="">' + esc(vazio) + '</option>'
            + lista.map(function (o) {
                const v = typeof o === 'string' ? o : o.valor;
                const t = typeof o === 'string' ? o : o.label;
                return '<option value="' + esc(v) + '"'
                    + (escolhido && String(escolhido) === String(v) ? ' selected' : '')
                    + '>' + esc(t) + '</option>';
            }).join('');
    }

    /** O valor digitado num campo de moeda, ou 0. */
    function moeda(el) {
        return (el && window.CGT.moedaParaNumero(el.value)) || 0;
    }

    /**
     * De um pedaço de dinheiro para uma linha orçamentária.
     *
     * Três campos opcionais na tela viram seis obrigatórios no banco, e a
     * tradução é toda aqui — pedir `escopo` e `nivel` a quem implanta a rede
     * seria pedir vocabulário de banco a quem tem uma planilha na mão.
     *
     *   nivel     diz QUEM gasta. Sem IES e sem tema quem gasta é o Comitê
     *             Gestor: é o envelope da própria rede, e é por `nivel` que a
     *             tela de Orçamento o separa do dinheiro das instituições
     *             (`ehDaRede`). Marcar uma linha de IES como `comite_gestor`
     *             — que é o que o importador faz — some com ela da tabela
     *             "Execução por IFES", e por isso aqui não se faz;
     *   escopo    decide em qual das duas tabelas do painel a linha entra;
     *   nome      é o rótulo dela: o tema, ou a sigla, ou a própria rede.
     */
    function linhaParaDotacao(d, env) {
        const tema = String(d.tema || '').trim();
        return {
            rede: window.CGT.REDE,
            // O ano é da LINHA, e o do envelope é só o padrão dela. O teto é
            // anual e remanejar entre exercícios é vedado, então dividir 62
            // milhões em quatro anos é a primeira divisão que se faz — antes
            // mesmo de saber de que tema cada parte é.
            exercicio: Number(d.ano) || env.exercicio,
            fonte: env.fonte,
            fonte_nome: env.fonte_nome,
            nivel: tema ? 'tema' : 'comite_gestor',
            escopo: 'tema',
            nome: tema || (estado.rede && estado.rede.sigla) || window.CGT.REDE,
            rubrica: String(d.rubrica || '').trim(),
            ies: '',
            tema: tema,
            aprovado: d.valor,
        };
    }

    /** A lista, mais o valor que já está gravado quando ele não está nela. */
    function comEscolhido(lista, v) {
        const valores = lista.map(function (o) {
            return typeof o === 'string' ? o : o.valor;
        });
        return (v && valores.indexOf(v) < 0) ? lista.concat([v]) : lista;
    }

    /** Uma parte do dinheiro: quanto, de que ano, de que tema, em que rubrica. */
    function linhaOrcHTML(d) {
        d = d || {};
        const temas = comEscolhido((estado.dados.temas || [])
            .map(function (t) { return t.nome; }).filter(Boolean), d.tema);
        const anos = comEscolhido(exerciciosDaRede().map(String), d.ano);
        const valor = (d.valor != null && d.valor !== '')
            ? window.CGT.numeroParaMoeda(d.valor) : '';

        // Linha COM gasto lançado não se apaga por aqui. O botão sai e o
        // documento fica: apagar a dotação deixaria as despesas dela apontando
        // para uma linha que não existe mais, e o executado da rede mudaria
        // sem nenhum lançamento ter sido estornado. Quem corrige isso é
        // `corrigirLancamento`, na tela de Orçamento.
        const travada = Number(d.executado) > 0;

        return '<tr class="cf-orc-linha"'
            + (d.id ? ' data-id="' + esc(d.id) + '"' : '')
            + (travada ? ' data-travada="1"' : '') + '>'
            + '<td><select class="cf-orc-tema" aria-label="Tema">'
              + opcoesOrcHTML(temas, 'Selecione o tema…', d.tema) + '</select></td>'
            + '<td><select class="cf-orc-ano" aria-label="Ano">'
              + opcoesOrcHTML(anos, 'Selecione o ano…', d.ano) + '</select></td>'
            + '<td><span class="fc-moeda">'
              + '<span class="fc-moeda-simbolo">R$</span>'
              + '<input type="text" inputmode="decimal"'
                + ' class="fc-moeda-campo cf-orc-valor" placeholder="0,00"'
                + ' value="' + esc(valor) + '"'
                + ' aria-label="Valor repassado"></span></td>'
            + '<td><select class="cf-orc-rubrica" aria-label="Rubrica">'
              + opcoesOrcHTML(RUBRICAS_ORC, 'Selecione a rubrica…', d.rubrica) + '</select></td>'
            + '<td>' + (travada
                ? '<span class="cf-orc-travada" title="Já tem gasto lançado —'
                  + ' altere na tela de Orçamento">'
                  + '<i class="fi fi-rr-lock" aria-hidden="true"></i></span>'
                : '<button type="button" class="cf-orc-x" data-orc-tirar'
                  + ' aria-label="Tirar esta linha">'
                  + '<i class="fi fi-rr-cross-small" aria-hidden="true"></i>'
                  + '</button>') + '</td>'
            + '</tr>';
    }

    /**
     * Mapeia a fonte e fonte_nome gravadas no banco para o valor correspondente no select.
     */
    function resolverFonteSelect(fonte, fonteNome) {
        const f = String(fonte || '').toLowerCase().trim();
        const fn = String(fonteNome || '').toUpperCase().trim();
        if (!f || f === 'capes') return 'capes';
        if (f === 'cnpq' || fn === 'CNPQ') return 'cnpq';
        if (f === 'fapeg' || (f === 'fap' && fn === 'FAPEG')) return 'fapeg';
        if (f === 'fap') return 'fap';
        if (f === 'outra' || f === 'outro') return 'outra';
        return 'outra';
    }

    /**
     * Extrai fonte e fonte_nome normalizadas a partir dos campos do envelope.
     */
    function extrairFonteEnvelope(env) {
        const select = env.querySelector('.cf-orc-fonte');
        const inputNome = env.querySelector('.cf-orc-fonte-nome');
        const valSelect = select ? select.value : 'capes';
        const textoNome = inputNome ? inputNome.value.trim() : '';

        if (valSelect === 'capes') {
            return { fonte: 'capes', fonte_nome: '' };
        }
        if (valSelect === 'cnpq') {
            return { fonte: 'cnpq', fonte_nome: 'CNPq' };
        }
        if (valSelect === 'fapeg') {
            return { fonte: 'fap', fonte_nome: 'FAPEG' };
        }
        if (valSelect === 'fap') {
            return { fonte: 'fap', fonte_nome: textoNome };
        }
        if (valSelect === 'outra') {
            return { fonte: 'outra', fonte_nome: textoNome };
        }
        return { fonte: valSelect || 'capes', fonte_nome: textoNome };
    }

    /**
     * Um envelope: o total em destaque e o rateio recolhido.
     */
    function envelopeOrcHTML(primeiro, dados, adicional) {
        dados = dados || {};
        const anos = comEscolhido(exerciciosDaRede().map(String),
                                  dados.exercicio && String(dados.exercicio));
        const linhas = dados.linhas || [];
        const total = (dados.total != null && dados.total !== '')
            ? window.CGT.numeroParaMoeda(dados.total) : '';
        const ex = dados.exercicio ? String(dados.exercicio) : (anos[0] || '');

        const fonteSelect = resolverFonteSelect(dados.fonte, dados.fonte_nome);
        const exibirNome = (fonteSelect === 'outra' || fonteSelect === 'fap');
        let valorNome = '';
        if (fonteSelect === 'fap') {
            valorNome = (dados.fonte_nome && String(dados.fonte_nome).toUpperCase().trim() !== 'FAPEG')
                ? dados.fonte_nome : '';
        } else if (fonteSelect === 'outra') {
            valorNome = dados.fonte_nome || (dados.fonte && dados.fonte !== 'outra' ? dados.fonte : '');
        }
        const placeholderNome = fonteSelect === 'fap' ? 'Ex.: FAPESP, FAPEMIG…' : 'Digite o nome da agência';

        const opcoesFonte = FONTES_ORC.map(function (f) {
            return '<option value="' + esc(f.valor) + '"'
                + (f.valor === fonteSelect ? ' selected' : '')
                + '>' + esc(f.label) + '</option>';
        }).join('');

        const tituloLegenda = adicional
            ? 'Novo Orçamento / Recurso Adicional'
            : (primeiro ? 'Orçamento da Rede' : 'Outro Orçamento da Rede');

        const botaoTirarEnv = adicional
            ? '<button type="button" class="cf-orc-btn-tirar-env" data-orc-tirar-env title="Remover este orçamento adicional">'
                + '<i class="fi fi-rr-cross-small" aria-hidden="true"></i> Remover orçamento</button>'
            : '';

        return '<fieldset class="cf-orc-env"' + (adicional ? ' data-novo="sim"' : '') + '>'
            + '<legend class="cf-orc-legenda">'
              + '<span>' + esc(tituloLegenda) + '</span>'
              + botaoTirarEnv
            + '</legend>'
            + '<div class="cf-orc-cab">'
              + '<label class="cf-orc-label-total">Valor total aprovado<span class="mb-req">*</span>'
                + '<span class="fc-moeda">'
                + '<span class="fc-moeda-simbolo">R$</span>'
                + '<input type="text" inputmode="decimal"'
                  + ' class="fc-moeda-campo cf-orc-total" placeholder="0,00"'
                  + ' value="' + esc(total) + '"' + (adicional ? '' : ' required') + '>'
                + '</span></label>'
              + '<label class="cf-orc-label-fonte">Agência financiadora<span class="mb-req">*</span>'
                + '<select class="cf-orc-fonte">'
                  + opcoesFonte
                + '</select>'
              + '</label>'
              + '<label class="cf-orc-label-fonte-nome"' + (exibirNome ? '' : ' style="display:none;"') + '>Nome da agência<span class="mb-req">*</span>'
                + '<input type="text" class="cf-orc-fonte-nome"'
                  + ' placeholder="' + esc(placeholderNome) + '"'
                  + ' value="' + esc(valorNome) + '">'
              + '</label>'
              + '<input type="hidden" class="cf-orc-exercicio" value="' + esc(ex) + '">'
            + '</div>'
            + '<details class="cf-orc-detalhes"' + (linhas.length && linhas.length <= 10 ? ' open' : '') + '>'
              + '<summary class="cf-orc-detalhes-sum">'
                + '<i class="fi fi-rr-angle-small-right cf-orc-det-arrow" aria-hidden="true"></i>'
                + '<span>Detalhar orçamento (separar por tema, ano, valor repassado e rubrica)</span>'
                + '<span class="tb-badge tb-neutro cf-orc-detalhes-badge"' + (linhas.length ? '' : ' style="display:none;"') + '>'
                  + (linhas.length ? linhas.length + ' linha' + (linhas.length === 1 ? '' : 's') : '') + '</span>'
              + '</summary>'
              + '<div class="cf-orc-detalhes-conteudo">'
                + '<div class="cf-orc-rolagem">'
                  + '<table class="cf-orc-tabela"><thead><tr>'
                    + '<th>Tema</th><th>Ano</th><th class="cf-orc-th-valor">Valor repassado</th>'
                    + '<th>Rubrica</th><th></th>'
                  + '</tr></thead><tbody>'
                  + (linhas.length ? linhas.map(linhaOrcHTML).join('') : linhaOrcHTML())
                  + '</tbody></table>'
                + '</div>'
                + '<div class="cf-orc-det-rodape">'
                  + '<button type="button" class="cf-orc-mais" data-orc-linha>'
                    + '<i class="fi fi-rr-plus-small" aria-hidden="true"></i>'
                    + 'Acrescentar linha</button>'
                  + '<p class="cf-orc-confere" role="status" aria-live="polite"></p>'
                + '</div>'
              + '</div>'
            + '</details>'
            + '</fieldset>';
    }

    /**
     * O que JÁ está cadastrado, agrupado por origem.
     *
     * O total de um envelope não é um campo do banco: é a SOMA das linhas dele.
     * Por isso reabrir a tela e salvar de novo não infla nada — as linhas caem
     * nos mesmos documentos, e o que não tem destino continua sendo a
     * diferença.
     *
     * Uma linha é do rateio quando diz alguma coisa sobre onde o dinheiro está
     * (IES, tema ou rubrica). A que não diz nenhuma das três é o "sem destino"
     * daquela origem — e não vira uma linha da tabela, vira a diferença que a
     * faixa de conferência mostra.
     */
    function envelopesDoBanco() {
        const grupos = new Map();
        (estado.dados.orcamento || []).forEach(function (l) {
            const fonte = String(l.fonte || 'capes');
            const nome = String(l.fonte_nome || '');
            const ch = fonte + '\u0000' + nome;
            if (!grupos.has(ch)) {
                grupos.set(ch, { fonte: fonte, fonte_nome: nome, total: 0,
                                 exercicio: null, linhas: [], ids: [] });
            }
            const g = grupos.get(ch);
            g.total += Number(l.aprovado) || 0;
            g.ids.push(l.id);
            if (l.escopo !== 'ies' && (l.tema || l.rubrica)) {
                g.linhas.push({
                    id: l.id, valor: l.aprovado, ano: l.exercicio && String(l.exercicio),
                    tema: l.tema || (l.escopo === 'tema' ? l.nome : ''),
                    rubrica: l.rubrica || '', executado: l.executado,
                });
            } else if (!g.exercicio) {
                // O ano do que ainda não tem destino vira o padrão do envelope.
                g.exercicio = l.exercicio;
            }
        });
        // O repasse do edital primeiro: é o envelope que não se tira.
        return Array.from(grupos.values()).sort(function (a, b) {
            return (a.fonte === 'capes' ? 0 : 1) - (b.fonte === 'capes' ? 0 : 1);
        });
    }

    /**
     * Aplica máscara de moeda brasileira (R$) em tempo real durante a digitação.
     * Converte os dígitos digitados da direita para a esquerda em centavos e
     * formata com separador de milhar e duas casas decimais (ex.: 12.000.000,00).
     */
    function formatarCampoMoeda(el) {
        if (!el || !el.classList || !el.classList.contains('fc-moeda-campo')) return;
        const val = el.value;
        if (!val) {
            el.value = '';
            return;
        }
        const limpo = val.replace(/\D/g, '').slice(0, 14);
        if (!limpo || Number(limpo) === 0) {
            el.value = '';
            return;
        }
        const num = Number(limpo) / 100;
        const formatado = num.toLocaleString('pt-BR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
        if (el.value !== formatado) {
            el.value = formatado;
            try {
                el.setSelectionRange(formatado.length, formatado.length);
            } catch (_) {}
        }
    }

    /**
     * A faixa que diz se a conta fecha — e que NÃO impede de salvar.
     *
     * Travar o salvamento numa soma transformaria "nada é obrigatório" em
     * obrigatório por outro nome: quem cadastra costuma saber de algo que o
     * sistema não sabe, e o número da planilha manda mais que o da tela.
     */
    function conferirEnvelope(env) {
        const total = moeda(env.querySelector('.cf-orc-total'));
        let soma = 0;
        let linhasComValor = 0;
        env.querySelectorAll('.cf-orc-valor').forEach(function (i) {
            const v = moeda(i);
            soma += v;
            if (v > 0) linhasComValor++;
        });
        const resto = total - soma;
        const faixa = env.querySelector('.cf-orc-confere');
        const badge = env.querySelector('.cf-orc-detalhes-badge');
        const fmt = window.CGT.fmtMoeda;

        if (badge) {
            badge.textContent = linhasComValor ? (linhasComValor + ' linha' + (linhasComValor === 1 ? '' : 's')) : '';
            badge.style.display = linhasComValor ? '' : 'none';
        }

        if (!total && !soma) {
            faixa.textContent = '';
            faixa.className = 'cf-orc-confere';
            return;
        }
        if (resto < -0.004) {
            faixa.className = 'cf-orc-confere cf-orc-passou';
            faixa.textContent = 'A distribuição passa do total em ' + fmt(-resto)
                + '. Dá para salvar assim — confira o total.';
            return;
        }
        faixa.className = 'cf-orc-confere';
        faixa.textContent = resto > 0.004
            ? 'Distribuído ' + fmt(soma) + ' · sem destino ' + fmt(resto)
              + ', que fica como envelope da rede.'
            : 'Distribuído ' + fmt(soma) + ' · tudo com destino.';
    }

    /**
     * O que este envelope manda gravar, cada uma com o documento de onde veio.
     *
     * Cada linha com valor vira uma dotação; o que sobrar do total vira MAIS
     * uma, sem IES e sem tema. É essa última que faz a soma do banco bater com
     * o total digitado — sem ela, quem preenche só o total não gravaria nada, e
     * quem distribui metade perderia a outra metade em silêncio.
     *
     * `de` é o id do documento que a linha ocupava quando a tela abriu. Mudar a
     * IES de uma linha muda a CHAVE dela, e portanto o documento: sem guardar
     * de onde ela veio, a linha corrigida nasceria ao lado da errada e as duas
     * somariam no painel.
     */
    function dotacoesDoEnvelope(env) {
        const fInfo = extrairFonteEnvelope(env);
        const dados = {
            exercicio: Number(env.querySelector('.cf-orc-exercicio').value) || 0,
            fonte: fInfo.fonte,
            fonte_nome: fInfo.fonte_nome,
        };

        const fora = [];
        let soma = 0;
        env.querySelectorAll('.cf-orc-linha').forEach(function (tr) {
            const valor = moeda(tr.querySelector('.cf-orc-valor'));
            if (!valor) return;
            soma += valor;
            const anoEl = tr.querySelector('.cf-orc-ano');
            const temaEl = tr.querySelector('.cf-orc-tema');
            const rubEl = tr.querySelector('.cf-orc-rubrica');
            fora.push({
                de: tr.dataset.id || null,
                d: linhaParaDotacao({
                    valor: valor,
                    ano: anoEl ? anoEl.value : '',
                    tema: temaEl ? temaEl.value : '',
                    rubrica: rubEl ? rubEl.value : '',
                }, dados),
            });
        });

        const resto = moeda(env.querySelector('.cf-orc-total')) - soma;
        if (resto > 0.004) {
            fora.push({ de: null, d: linhaParaDotacao({ valor: resto }, dados) });
        }
        return fora;
    }

    /** Sem acento, sem pontuação, com hífen — um pedaço de id. */
    function pedacoDeId(v) {
        return String(v == null ? '' : v)
            .normalize('NFD').replace(/[̀-ͯ]/g, '')
            .toLowerCase().replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '').slice(0, 40);
    }

    /**
     * O id de uma dotação que ainda não tem rubrica.
     *
     * Precisa ser ESTÁVEL, e por um motivo concreto: com id sorteado, cadastrar
     * o mesmo orçamento duas vezes — para repartir o que ficou sem destino, que
     * é justamente o motivo de voltar a esta tela — deixava dois "não
     * distribuído" somando o dobro no painel, sem nada dizendo que um deles é
     * sobra da vez anterior.
     *
     * NÃO é `chaveOrcamento`, e não tenta ser. Aquela é um contrato entre o
     * servidor e o importador, e vale para linha CLASSIFICADA — nela a rubrica
     * é um dos segmentos, e aqui é justamente ela que falta. `sem-rubrica` no
     * lugar do segmento nunca colide com uma chave de verdade, porque nenhuma
     * das quatro rubricas do edital se escreve assim.
     */
    function idSemRubrica(d) {
        const fonteId = d.fonte_nome ? (d.fonte + '-' + pedacoDeId(d.fonte_nome)) : pedacoDeId(d.fonte);
        return [d.exercicio, fonteId, 'sem-rubrica',
                pedacoDeId(d.escopo), pedacoDeId(d.nome)]
            .concat(d.ies && d.ies !== d.nome ? [pedacoDeId(d.ies)] : [])
            .join('__');
    }

    /**
     * Grava uma dotação — e a rubrica decide por qual porta.
     *
     * COM rubrica a linha está classificada, e vai pela rotina de servidor: o
     * id sai da chave (exercício, fonte, nível, rubrica, escopo, nome, IES),
     * que é o mesmo id que `registrarDespesa` procura na hora de lançar o
     * gasto. Linha nascida com id sorteado é linha em que ninguém consegue
     * gastar — o lançamento morre em "não existe linha orçamentária" com ela à
     * vista na tela ao lado.
     *
     * SEM rubrica não há chave possível: duas dotações não classificadas do
     * mesmo exercício e da mesma origem são indistinguíveis, e cairiam uma em
     * cima da outra. Ela é gravada como está, sem id derivado — um valor que a
     * rede tem e ainda não repartiu. Ganha rubrica aqui mesmo, depois, quando
     * alguém souber qual é.
     *
     * Devolve o id GRAVADO, que é como a tela descobre que uma linha mudou de
     * documento. A rotina o informa de volta; espelhar `chaveOrcamento` no
     * navegador para adivinhá-lo criaria uma segunda versão da função para
     * discordar da primeira.
     */
    async function gravarDotacao(d) {
        if (!d.rubrica) {
            const dados = {};
            Object.keys(d).forEach(function (k) {
                if (k !== 'rede' && k !== 'rubrica' && d[k] !== '') dados[k] = d[k];
            });
            const id = idSemRubrica(d);
            await window.CGT_FORM.gravar('orcamento', dados, id);
            return { id: id };
        }
        const r = await window.CGT_CALL.registrarOrcamento(d);
        return r.ok ? { id: r.dados && r.dados.orcamento_id } : { erro: r.erro };
    }

    /**
     * Apaga as linhas que a tela deixou de ter — menos as que já têm gasto.
     *
     * Apagar uma dotação executada deixaria as despesas dela apontando para um
     * documento que não existe, e o executado da rede mudaria sem nenhum
     * lançamento ter sido estornado. Ela fica, e a tela diz que ficou: quem
     * precisa mexer nela usa `corrigirLancamento`, na tela de Orçamento.
     *
     * Devolve as que foram poupadas.
     */
    async function apagarDotacoes(ids) {
        const porId = {};
        (estado.dados.orcamento || []).forEach(function (l) { porId[l.id] = l; });

        const poupadas = [];
        const alvo = [];
        ids.forEach(function (id) {
            const l = porId[id];
            if (l && Number(l.executado) > 0) poupadas.push(l);
            else alvo.push(id);
        });
        if (!alvo.length) return poupadas;

        const token = localStorage.getItem('cgt_token');
        for (const id of alvo) {
            await fetch(`/api/orcamento/${id}`, {
                method: 'DELETE',
                headers: token ? { 'Authorization': `Bearer ${token}` } : {},
            }).catch(e => console.warn('[configuracoes] falha ao deletar linha orcamento:', e));
        }
        return poupadas;
    }

    /**
     * Monta o painel de orçamento — que não é um formulário de campos.
     *
     * Antes se pedia uma linha por vez: valor, origem, e nada mais. Quem
     * implanta a rede tem na mão a planilha do termo, com o total e o rateio, e
     * precisava quebrá-la mentalmente em N cadastros — sem ver, em lugar nenhum
     * da tela, se o que digitou fecha com o total.
     *
     * Aqui a ordem é a da planilha: primeiro quanto a rede tem, depois onde
     * cada parte está. Nada além do valor é exigido.
     *
     * E o painel ABRE COM O QUE JÁ EXISTE. Ele só sabia criar: quem lançou o
     * total do edital e voltou para repartir encontrava a tela em branco, sem
     * lugar nenhum para separar o dinheiro por IES, tema e ano. Repartir não é
     * um cadastro a mais — é o mesmo cadastro, continuado.
     *
     * Uma origem, um envelope. Somadas num número só, o teto da rubrica que o
     * Comitê consulta ao aprovar um pedido passaria a incluir dinheiro que
     * aquele pedido não pode gastar — agência estadual, contrapartida e repasse
     * obedecem a regras diferentes.
     */
    function adicionarEnvelopeOrcamento(container) {
        if (!container) return null;
        const temp = document.createElement('div');
        temp.innerHTML = envelopeOrcHTML(false, null, true);
        const novoEl = temp.firstElementChild;
        container.appendChild(novoEl);
        conferirEnvelope(novoEl);
        novoEl.scrollIntoView({ block: 'nearest', behavior: suavidade() });
        const campoTotal = novoEl.querySelector('.cf-orc-total');
        if (campoTotal) campoTotal.focus();
        return novoEl;
    }

    function montarPainelOrcamento(painel) {
        const doBanco = envelopesDoBanco();
        // Os documentos que estavam na tela quando ela abriu. O que não
        // sobreviver ao salvamento é apagado — senão corrigir a IES de uma
        // linha deixaria a versão errada no banco, somando ao lado da certa.
        const idsAbertos = new Set();
        doBanco.forEach(function (g) {
            g.ids.forEach(function (id) { idsAbertos.add(id); });
        });

        const corpo = doBanco.length
            ? doBanco.map(function (g, i) { return envelopeOrcHTML(i === 0, g); }).join('')
            : envelopeOrcHTML(true);

        const botaoNovoEnv = doBanco.length
            ? '<button type="button" class="cf-orc-mais cf-orc-mais-env" data-orc-novo-env style="margin-bottom: 16px;">'
                + '<i class="fi fi-rr-plus-small" aria-hidden="true"></i> Acrescentar outro orçamento (outra agência/fonte)</button>'
            : '';

        painel.innerHTML = ''
            + '<form class="mb-form cf-orc">'
              + '<div class="cf-orc-envelopes">' + corpo + '</div>'
              + botaoNovoEnv
              + '<div class="mb-acoes">'
                + '<button type="submit" class="mb-btn mb-btn-primario">'
                  + (doBanco.length ? 'Salvar orçamento' : 'Cadastrar orçamento')
                  + '</button>'
                + (doBanco.length
                    ? '<button type="button" class="mb-btn mb-btn-secundario" data-orc-fechar>Fechar</button>'
                    : '')
                + '<span class="mb-status" role="status" aria-live="polite"></span>'
              + '</div>'
            + '</form>';

        const form = painel.querySelector('form');
        const status = form.querySelector('.mb-status');
        const envelopes = form.querySelector('.cf-orc-envelopes');

        // A conferência já na abertura: quem volta para repartir precisa ver
        // quanto ainda não tem destino ANTES de digitar qualquer coisa.
        form.querySelectorAll('.cf-orc-env').forEach(conferirEnvelope);

        form.addEventListener('input', function (ev) {
            if (ev.target && ev.target.classList && ev.target.classList.contains('fc-moeda-campo')) {
                formatarCampoMoeda(ev.target);
            }
            const env = ev.target.closest('.cf-orc-env');
            if (env) conferirEnvelope(env);
        });

        form.addEventListener('paste', function (ev) {
            const el = ev.target;
            if (!el || !el.classList || !el.classList.contains('fc-moeda-campo')) return;
            const texto = (ev.clipboardData || window.clipboardData).getData('text');
            if (texto && /^\d+$/.test(texto.trim())) {
                ev.preventDefault();
                const n = parseInt(texto.trim(), 10);
                el.value = n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                el.dispatchEvent(new Event('input', { bubbles: true }));
            }
        }, true);

        // Ao sair do campo, o valor se reescreve em `1.200.000,00`. É a mesma
        // máscara do formulário comum, que mora em `form-cadastro.js` e não
        // alcança este painel: sem ela, só aqui na tela inteira o dinheiro
        // ficaria sem separador de milhar, e conferir um lançamento de sete
        // dígitos viraria contar zeros.
        //
        // Na fase de captura: `blur` não borbulha.
        form.addEventListener('blur', function (ev) {
            const el = ev.target;
            if (!el.classList || !el.classList.contains('fc-moeda-campo')) return;
            if (!String(el.value || '').trim()) return;
            const n = window.CGT.moedaParaNumero(el.value);
            if (n !== null) el.value = window.CGT.numeroParaMoeda(n);
        }, true);

        form.addEventListener('click', function (ev) {
            const fechar = ev.target.closest('[data-orc-fechar]');
            if (fechar) {
                ev.preventDefault();
                const sec = painel.closest('section');
                const botao = sec && sec.querySelector('[data-cadastro]');
                if (botao) {
                    botao.setAttribute('aria-expanded', 'false');
                    painel.hidden = true;
                    estado.cadastroAberto.delete('orcamento');
                }
                return;
            }
            const tirar = ev.target.closest('[data-orc-tirar]');
            if (tirar) {
                const env = tirar.closest('.cf-orc-env');
                const corpoTabela = tirar.closest('tbody');
                // A última linha se esvazia em vez de sumir: sem nenhuma, o
                // envelope perde a única maneira de voltar a ter uma.
                if (corpoTabela.querySelectorAll('tr').length > 1) {
                    tirar.closest('tr').remove();
                } else {
                    const tr = tirar.closest('tr');
                    delete tr.dataset.id;
                    tr.querySelectorAll('input, select').forEach(function (c) {
                        c.value = '';
                    });
                }
                conferirEnvelope(env);
                return;
            }
            const tirarEnv = ev.target.closest('[data-orc-tirar-env]');
            if (tirarEnv) {
                ev.preventDefault();
                const env = tirarEnv.closest('.cf-orc-env');
                if (env) {
                    env.remove();
                    form.querySelectorAll('.cf-orc-env').forEach(conferirEnvelope);
                }
                return;
            }
            const novoEnv = ev.target.closest('[data-orc-novo-env]');
            if (novoEnv) {
                ev.preventDefault();
                adicionarEnvelopeOrcamento(envelopes);
                return;
            }
            const maisLinha = ev.target.closest('[data-orc-linha]');
            if (maisLinha) {
                const env = maisLinha.closest('.cf-orc-env');
                const alvo = env.querySelector('tbody');
                alvo.insertAdjacentHTML('beforeend', linhaOrcHTML());
                const campo = alvo.lastElementChild.querySelector('input');
                if (campo) campo.focus();
                conferirEnvelope(env);
                return;
            }
        });

        form.addEventListener('change', function (ev) {
            if (ev.target && ev.target.classList && ev.target.classList.contains('cf-orc-fonte')) {
                const select = ev.target;
                const env = select.closest('.cf-orc-env');
                if (!env) return;
                const wrapNome = env.querySelector('.cf-orc-label-fonte-nome');
                const inputNome = env.querySelector('.cf-orc-fonte-nome');
                if (!wrapNome || !inputNome) return;

                const val = select.value;
                if (val === 'outra') {
                    wrapNome.style.display = '';
                    inputNome.placeholder = 'Digite o nome da agência';
                    inputNome.focus();
                } else if (val === 'fap') {
                    wrapNome.style.display = '';
                    inputNome.placeholder = 'Ex.: FAPESP, FAPEMIG…';
                    inputNome.focus();
                } else {
                    wrapNome.style.display = 'none';
                    inputNome.value = '';
                }
            }
        });

        // Trava de reentrada, como no formulário comum: dois cliques em
        // "Salvar" dobrariam o orçamento da rede sem deixar rastro do engano —
        // e aqui cada clique são várias gravações.
        let salvando = false;

        form.addEventListener('submit', async function (ev) {
            ev.preventDefault();
            if (salvando) return;

            // Valida preenchimento do nome da agência se "Outro" ou "Outra FAP" for escolhido
            const semNomeAgencia = [].slice.call(form.querySelectorAll('.cf-orc-env'))
                .find(function (env) {
                    const sel = env.querySelector('.cf-orc-fonte');
                    const v = sel ? sel.value : '';
                    const nome = (env.querySelector('.cf-orc-fonte-nome').value || '').trim();
                    return (v === 'outra' || v === 'fap') && !nome && dotacoesDoEnvelope(env).length;
                });
            if (semNomeAgencia) {
                status.textContent = 'Informe o nome da agência financiadora.';
                status.className = 'mb-status mb-erro';
                semNomeAgencia.querySelector('.cf-orc-fonte-nome').focus();
                return;
            }

            // Envelope com dinheiro e sem origem: ele seria ignorado em
            // silêncio, e a tela responderia "Orçamento salvo" tendo deixado
            // uma fonte inteira para trás. `fonte` é segmento do id da linha —
            // sem ela não há onde gravar.
            const semFonte = [].slice.call(form.querySelectorAll('.cf-orc-env'))
                .find(function (env) {
                    return !env.querySelector('.cf-orc-fonte').value
                        && dotacoesDoEnvelope(env).length;
                });
            if (semFonte) {
                status.textContent = 'Escolha a origem do recurso que você '
                    + 'acrescentou — sem ela não dá para saber a que regra o '
                    + 'dinheiro obedece.';
                status.className = 'mb-status mb-erro';
                semFonte.querySelector('.cf-orc-fonte').focus();
                return;
            }

            const alvo = [];
            form.querySelectorAll('.cf-orc-env').forEach(function (env) {
                if (env.querySelector('.cf-orc-fonte').value) {
                    alvo.push.apply(alvo, dotacoesDoEnvelope(env));
                }
            });
            if (!alvo.length) {
                status.textContent = 'Informe ao menos um valor.';
                status.className = 'mb-status mb-erro';
                const campo = form.querySelector('.cf-orc-total');
                if (campo) campo.focus();
                return;
            }

            salvando = true;
            const botao = form.querySelector('button[type="submit"]');
            botao.disabled = true;
            status.className = 'mb-status';
            status.textContent = 'Salvando…';

            // Uma a uma, e parando na primeira que falhar. Em paralelo, uma
            // recusa de permissão no meio deixaria metade do orçamento gravado
            // e a outra metade não — e a tela não teria como dizer qual metade.
            let erro = null;
            let feitas = 0;
            const sobreviventes = new Set();
            try {
                for (const item of alvo) {
                    const r = await gravarDotacao(item.d);
                    if (r.erro) { erro = r.erro; break; }
                    if (r.id) sobreviventes.add(r.id);
                    feitas++;
                }
            } catch (e) {
                console.warn('[configuracoes] orçamento:', (e && e.code) || e);
                erro = 'Não foi possível salvar. Tente de novo — se continuar, '
                     + 'fale com quem administra a rede.';
            }

            if (erro) {
                // O que ENTROU também é notícia: sem isso, quem tenta de novo
                // relança as linhas que já passaram. E NADA é apagado quando o
                // salvamento parou no meio: as sobreviventes ainda não são a
                // lista final.
                status.textContent = feitas
                    ? feitas + ' de ' + alvo.length + ' linhas gravadas. ' + erro
                    : erro;
                status.className = 'mb-status mb-erro';
                salvando = false;
                botao.disabled = false;
                return;
            }

            let poupadas = [];
            try {
                const orfas = Array.from(idsAbertos)
                    .filter(function (id) { return !sobreviventes.has(id); });
                poupadas = await apagarDotacoes(orfas);
            } catch (e) {
                console.warn('[configuracoes] orçamento, limpeza:', (e && e.code) || e);
            }

            status.textContent = poupadas.length
                ? 'Orçamento salvo. ' + poupadas.length + ' linha(s) com gasto '
                  + 'lançado continuam como estavam — altere-as em Orçamento.'
                : 'Orçamento salvo.';
            status.className = 'mb-status mb-ok';
            estado.salvou = 'orcamento';
            // `recarregar()` refaz a implantação inteira, e o painel se remonta
            // a partir do banco — mostrando o rateio que acabou de entrar e o
            // que ainda ficou sem destino.
            await recarregar();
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

        // Bloco com painel proprio monta o seu e sai. O orcamento e o unico
        // ate' agora: o que ele cadastra e' uma conta — um total e o rateio
        // dele —, e a grade de campos derivada do catalogo nao sabe somar.
        if (b.painel === 'orcamento') {
            montarPainelOrcamento(painel);
            return painel;
        }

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
        if (b.labels) {
            campos = campos.map(c => (b.labels[c.nome]
                ? Object.assign({}, c, { label: b.labels[c.nome] })
                : c));
        }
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
                if (b.colecao === 'termos' || b.colecao === 'reunioes') {
                    estado.cadastroAberto.delete(b.colecao);
                }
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
        if (b.colecao === 'orcamento') {
            const doBanco = envelopesDoBanco();
            if (doBanco.length) {
                // Usuário já tem orçamento cadastrado e clicou em "Cadastrar orçamento" no cabeçalho
                // para cadastrar mais orçamento: garante que um novo envelope em branco existe
                const envelopes = form.querySelector('.cf-orc-envelopes');
                let novoEnv = envelopes && envelopes.querySelector('.cf-orc-env[data-novo="sim"]');
                if (!novoEnv && envelopes) {
                    novoEnv = adicionarEnvelopeOrcamento(envelopes);
                }
                if (novoEnv) {
                    const campo = novoEnv.querySelector('.cf-orc-total') || novoEnv.querySelector('input, select');
                    if (campo) {
                        campo.focus({ preventScroll: true });
                        novoEnv.scrollIntoView({ block: 'nearest', behavior: suavidade() });
                        return;
                    }
                }
            } else {
                const det = form.querySelector('.cf-orc-detalhes');
                if (det) det.open = true;
            }
        }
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

    /** Remove um documento de coleção genérica via DELETE na API. */
    async function excluirDocumento(colecao, docId) {
        const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
        const token = localStorage.getItem('cgt_token');
        const res = await fetch(`/api/${encodeURIComponent(rede)}/${encodeURIComponent(colecao)}/${encodeURIComponent(docId)}`, {
            method: 'DELETE',
            headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.detail || 'Falha ao remover registro.');
        }
        return await res.json();
    }

    /** Normaliza string para chave/ID sem acentos e em maiúsculas (ex.: SUSTENTABILIDADE-E-CLIMA). */
    function idDaChave(v) {
        return String(v == null ? '' : v)
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .toUpperCase().trim()
            .replace(/[^A-Z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    }

    /** Remove uma instituição diretamente pela linha da tabela com confirmação. */
    async function removerIesDireto(iesId, iesSigla) {
        const conf = window.confirm(`Deseja realmente remover a instituição "${iesSigla}" da rede?`);
        if (!conf) return;
        try {
            await excluirDocumento('diagnostico', iesId);
            await recarregar();
        } catch (err) {
            alert(err.message || 'Erro ao remover instituição.');
        }
    }

    /** Abre modal para editar o papel (ou remover) uma instituição cadastrada. */
    function abrirModalEditarIes(iesId) {
        const doc = (estado.dados.diagnostico || []).find(d => String(d.id || d.sigla) === String(iesId));
        if (!doc) return;

        let modal = document.getElementById('cf-modal-ies');
        if (!modal) {
            modal = document.createElement('dialog');
            modal.className = 'cf-modal';
            modal.id = 'cf-modal-ies';
            document.body.appendChild(modal);
        }

        const porSigla = {};
        (estado.instituicoes || []).forEach(i => { porSigla[i.sigla] = i.nome; });
        const sigla = doc.sigla || doc.id;
        const nomeCompleto = doc.nome_completo || porSigla[sigla] || '';
        const papelAtual = doc.papel || 'associada';

        modal.innerHTML = ''
            + '<div class="cf-modal-head">'
              + '<div>'
                + '<h3>Editar Instituição</h3>'
                + '<div class="sub">' + esc(sigla) + (nomeCompleto ? ' — ' + esc(nomeCompleto) : '') + '</div>'
              + '</div>'
              + '<button type="button" class="close" data-modal-fechar aria-label="Fechar">&times;</button>'
            + '</div>'
            + '<form class="mb-form cf-modal-form">'
              + '<div class="cf-modal-body">'
                + '<div class="mb-linha" style="grid-template-columns: 1fr;">'
                  + '<label>Nome da Instituição<span class="mb-req">*</span>'
                    + '<input type="text" value="' + esc(sigla + (nomeCompleto ? ' — ' + nomeCompleto : '')) + '" disabled'
                      + ' style="opacity: 0.85; cursor: not-allowed; background: var(--color-bg-alt, #fafafa);">'
                  + '</label>'
                + '</div>'
                + '<div class="mb-linha" style="grid-template-columns: 1fr; margin-top: 16px;">'
                  + '<label>Coordenadora ou Associada<span class="mb-req">*</span>'
                    + '<select name="papel" required>'
                      + '<option value="coordenadora"' + (papelAtual === 'coordenadora' ? ' selected' : '') + '>Coordenadora</option>'
                      + '<option value="associada"' + (papelAtual !== 'coordenadora' ? ' selected' : '') + '>Associada</option>'
                    + '</select>'
                  + '</label>'
                + '</div>'
                + '<div class="mb-status" id="cf-modal-status" style="margin-top: 14px;" aria-live="polite"></div>'
              + '</div>'
              + '<div class="cf-modal-foot">'
                + '<button type="button" class="mb-btn tb-btn-danger" data-modal-remover>'
                  + '<i class="fi fi-rr-trash" aria-hidden="true"></i> Remover da rede'
                + '</button>'
                + '<div class="cf-modal-foot-btns">'
                  + '<button type="button" class="mb-btn mb-btn-secundario" data-modal-fechar>Cancelar</button>'
                  + '<button type="submit" class="mb-btn mb-btn-primario">Salvar</button>'
                + '</div>'
              + '</div>'
            + '</form>';

        const form = modal.querySelector('form');
        const st = modal.querySelector('#cf-modal-status');
        const fecharBtns = modal.querySelectorAll('[data-modal-fechar]');
        fecharBtns.forEach(b => b.addEventListener('click', () => modal.close()));

        modal.addEventListener('click', (ev) => {
            if (ev.target === modal) modal.close();
        });

        const btnRemover = modal.querySelector('[data-modal-remover]');
        if (btnRemover) {
            btnRemover.addEventListener('click', async () => {
                const conf = window.confirm(`Deseja realmente remover a instituição "${sigla}" da rede?`);
                if (!conf) return;
                try {
                    st.textContent = 'Removendo…';
                    st.className = 'mb-status';
                    await excluirDocumento('diagnostico', doc.id || doc.sigla);
                    modal.close();
                    await recarregar();
                } catch (err) {
                    st.textContent = err.message || 'Erro ao remover instituição.';
                    st.className = 'mb-status mb-erro';
                }
            });
        }

        form.addEventListener('submit', async (ev) => {
            ev.preventDefault();
            const novoPapel = form.papel.value;
            st.textContent = 'Salvando…';
            st.className = 'mb-status';
            try {
                const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
                const token = localStorage.getItem('cgt_token');
                const targetId = doc.id || doc.sigla;
                const res = await fetch(`/api/${encodeURIComponent(rede)}/diagnostico/${encodeURIComponent(targetId)}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
                    },
                    body: JSON.stringify({ papel: novoPapel }),
                });
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    throw new Error(err.detail || 'Falha ao atualizar instituição.');
                }
                modal.close();
                await recarregar();
            } catch (err) {
                st.textContent = err.message || 'Erro ao salvar alterações.';
                st.className = 'mb-status mb-erro';
            }
        });

        modal.showModal();
    }

    /** Desenha a tabela com a lista de IES cadastradas, indicando papel e ações de editar/remover. */
    function renderListaIesHTML(itens) {
        if (!itens || !itens.length) return '';

        const porSigla = {};
        (estado.instituicoes || []).forEach(i => { porSigla[i.sigla] = i.nome; });

        return ''
            + '<div class="tb-wrap cf-ies-tabela-wrap">'
              + '<table class="tb-tabela cf-ies-tabela">'
                + '<thead><tr>'
                  + '<th>Nome da Instituição</th>'
                  + '<th style="width: 150px;">Coordenadora ou Associada</th>'
                  + '<th style="width: 150px; text-align: right;">Ações</th>'
                + '</tr></thead>'
                + '<tbody>'
                  + itens.map(i => {
                      const sigla = esc(i.sigla || i.id);
                      const docId = esc(i.id || i.sigla);
                      const nomeCompleto = esc(i.nome_completo || porSigla[i.sigla] || '');
                      const ehCoord = String(i.papel).toLowerCase() === 'coordenadora';
                      const badgePapel = ehCoord
                          ? '<span class="tb-badge tb-ok">Coordenadora</span>'
                          : '<span class="tb-badge tb-neutro">Associada</span>';

                      return '<tr data-ies-linha="' + docId + '">'
                          + '<td>'
                            + '<strong class="cf-ies-sigla">' + sigla + '</strong>'
                            + (nomeCompleto ? ' <span class="cf-ies-nome">— ' + nomeCompleto + '</span>' : '')
                          + '</td>'
                          + '<td>' + badgePapel + '</td>'
                          + '<td style="text-align: right;">'
                            + '<div class="cf-ies-acoes">'
                              + '<button type="button" class="mb-btn mb-btn-mini cf-btn-editar-ies"'
                                + ' data-ies-id="' + docId + '" data-ies-sigla="' + sigla + '"'
                                + ' title="Editar instituição">'
                                + '<i class="fi fi-rr-edit" aria-hidden="true"></i> Editar</button>'
                              + '<button type="button" class="mb-btn mb-btn-mini tb-btn-danger cf-btn-remover-ies"'
                                + ' data-ies-id="' + docId + '" data-ies-sigla="' + sigla + '"'
                                + ' title="Remover instituição da rede">'
                                + '<i class="fi fi-rr-trash" aria-hidden="true"></i> Remover</button>'
                            + '</div>'
                          + '</td>'
                        + '</tr>';
                  }).join('')
                + '</tbody>'
              + '</table>'
            + '</div>';
    }

    /** Remove um tema diretamente com confirmação. */
    async function removerTemaDireto(temaId, temaNome) {
        const projetosVinculados = (estado.dados.projetos || []).filter(p => p.tema === temaNome);
        let msg = `Deseja realmente remover o tema "${temaNome}" da rede?`;
        if (projetosVinculados.length > 0) {
            msg = `Atenção: existem ${projetosVinculados.length} projeto(s) vinculados a este tema. Ao removê-lo, esses projetos ficarão sem tema.\n\nDeseja realmente continuar e remover o tema "${temaNome}"?`;
        }
        const conf = window.confirm(msg);
        if (!conf) return;
        try {
            await excluirDocumento('temas', temaId);
            await recarregar();
        } catch (err) {
            alert(err.message || 'Erro ao remover tema.');
        }
    }

    /** Abre modal para editar o nome de um tema estratégico ou removê-lo da rede. */
    function abrirModalEditarTema(temaId) {
        const doc = (estado.dados.temas || []).find(d => String(d.id || idDaChave(d.nome) || d.nome) === String(temaId));
        if (!doc) return;

        let modal = document.getElementById('cf-modal-tema');
        if (!modal) {
            modal = document.createElement('dialog');
            modal.className = 'cf-modal';
            modal.id = 'cf-modal-tema';
            document.body.appendChild(modal);
        }

        const temaNome = doc.nome || doc.id || '';
        const temaCoord = doc.coordenador || doc.coordenador_id || '';
        const oldId = doc.id || idDaChave(doc.nome) || doc.nome;

        modal.innerHTML = ''
            + '<div class="cf-modal-head">'
              + '<div>'
                + '<h3>Editar Tema Estratégico</h3>'
                + '<div class="sub">' + esc(temaNome) + '</div>'
              + '</div>'
              + '<button type="button" class="close" data-modal-fechar aria-label="Fechar">&times;</button>'
            + '</div>'
            + '<form class="mb-form cf-modal-form">'
              + '<div class="cf-modal-body">'
                + '<div class="mb-linha" style="grid-template-columns: 1fr;">'
                  + '<label>Nome do Tema Estratégico<span class="mb-req">*</span>'
                    + '<input type="text" name="nome" value="' + esc(temaNome) + '" required autocomplete="off">'
                  + '</label>'
                + '</div>'
                + '<div class="mb-linha" style="grid-template-columns: 1fr; margin-top: 12px;">'
                  + '<label>Coordenador do Tema (user_id ou nome)'
                    + '<input type="text" name="coordenador" value="' + esc(temaCoord) + '" placeholder="user_id, nome ou e-mail" autocomplete="off">'
                  + '</label>'
                + '</div>'
                + '<div class="mb-status" id="cf-modal-tema-status" style="margin-top: 14px;" aria-live="polite"></div>'
              + '</div>'
              + '<div class="cf-modal-foot">'
                + '<button type="button" class="mb-btn tb-btn-danger" data-modal-remover>'
                  + '<i class="fi fi-rr-trash" aria-hidden="true"></i> Remover tema'
                + '</button>'
                + '<div class="cf-modal-foot-btns">'
                  + '<button type="button" class="mb-btn mb-btn-secundario" data-modal-fechar>Cancelar</button>'
                  + '<button type="submit" class="mb-btn mb-btn-primario">Salvar</button>'
                + '</div>'
              + '</div>'
            + '</form>';

        const form = modal.querySelector('form');
        const st = modal.querySelector('#cf-modal-tema-status');
        const fecharBtns = modal.querySelectorAll('[data-modal-fechar]');
        fecharBtns.forEach(b => b.addEventListener('click', () => modal.close()));

        modal.addEventListener('click', (ev) => {
            if (ev.target === modal) modal.close();
        });

        const btnRemover = modal.querySelector('[data-modal-remover]');
        if (btnRemover) {
            btnRemover.addEventListener('click', async () => {
                const projetosVinculados = (estado.dados.projetos || []).filter(p => p.tema === doc.nome);
                let msg = `Deseja realmente remover o tema "${doc.nome}" da rede?`;
                if (projetosVinculados.length > 0) {
                    msg = `Atenção: existem ${projetosVinculados.length} projeto(s) vinculados a este tema. Ao removê-lo, esses projetos ficarão sem tema.\n\nDeseja realmente continuar e remover o tema "${doc.nome}"?`;
                }
                const conf = window.confirm(msg);
                if (!conf) return;
                try {
                    st.textContent = 'Removendo…';
                    st.className = 'mb-status';
                    await excluirDocumento('temas', oldId);
                    modal.close();
                    await recarregar();
                } catch (err) {
                    st.textContent = err.message || 'Erro ao remover tema.';
                    st.className = 'mb-status mb-erro';
                }
            });
        }

        form.addEventListener('submit', async (ev) => {
            ev.preventDefault();
            const novoNome = String(form.nome.value || '').trim();
            if (!novoNome) {
                st.textContent = 'Informe o nome do tema.';
                st.className = 'mb-status mb-erro';
                return;
            }
            const novoId = idDaChave(novoNome);
            const existente = (estado.dados.temas || []).find(d => {
                const outroId = d.id || idDaChave(d.nome);
                return outroId === novoId && outroId !== oldId;
            });
            if (existente) {
                st.textContent = 'Já existe um tema cadastrado com este nome.';
                st.className = 'mb-status mb-erro';
                return;
            }

            st.textContent = 'Salvando…';
            st.className = 'mb-status';
            try {
                const rede = (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || window.CGT.REDE;
                const token = localStorage.getItem('cgt_token');
                const novoCoord = String((form.coordenador && form.coordenador.value) || '').trim();
                const payload = Object.assign({}, doc, {
                    id: novoId,
                    nome: novoNome,
                    coordenador: novoCoord,
                    coordenador_id: novoCoord,
                    user_id: novoCoord,
                });
                const res = await fetch(`/api/${encodeURIComponent(rede)}/temas/${encodeURIComponent(novoId)}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
                    },
                    body: JSON.stringify(payload),
                });
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    throw new Error(err.detail || 'Falha ao salvar tema.');
                }

                // Se a chave/slug mudou, remove o documento antigo para não duplicar
                if (oldId && oldId !== novoId) {
                    await excluirDocumento('temas', oldId).catch(console.warn);
                }

                // Se houver projetos apontando para o nome antigo, atualiza a referência
                if (doc.nome && doc.nome !== novoNome && Array.isArray(estado.dados.projetos)) {
                    const vinculados = estado.dados.projetos.filter(p => p.tema === doc.nome);
                    for (const p of vinculados) {
                        const pId = p.id;
                        if (pId) {
                            await fetch(`/api/${encodeURIComponent(rede)}/projetos/${encodeURIComponent(pId)}`, {
                                method: 'PUT',
                                headers: {
                                    'Content-Type': 'application/json',
                                    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
                                },
                                body: JSON.stringify(Object.assign({}, p, { tema: novoNome })),
                            }).catch(console.warn);
                        }
                    }
                }

                modal.close();
                await recarregar();
            } catch (err) {
                st.textContent = err.message || 'Erro ao salvar alterações.';
                st.className = 'mb-status mb-erro';
            }
        });

        modal.showModal();
        const inputNome = form.querySelector('input[name="nome"]');
        if (inputNome) {
            setTimeout(() => {
                inputNome.focus();
                inputNome.select();
            }, 50);
        }
    }

    /** Desenha a tabela com a lista de Temas Estratégicos cadastrados e ações de editar/remover. */
    function renderListaTemasHTML(itens, porque) {
        if (!itens || !itens.length) {
            return porque ? '<p class="cf-implant-vazio">' + esc(porque) + '</p>' : '';
        }

        return ''
            + '<div class="tb-wrap cf-temas-tabela-wrap">'
              + '<table class="tb-tabela cf-temas-tabela">'
                + '<thead><tr>'
                  + '<th>Tema Estratégico</th>'
                  + '<th style="width: 150px; text-align: right;">Ações</th>'
                + '</tr></thead>'
                + '<tbody>'
                  + itens.map(t => {
                      const nome = esc(t.nome || t.id || '');
                      const coord = esc(t.coordenador || t.coordenador_id || '');
                      const docId = esc(t.id || idDaChave(t.nome) || t.nome);
                      return '<tr data-tema-linha="' + docId + '">'
                          + '<td>'
                            + '<strong class="cf-tema-nome">' + nome + '</strong>'
                            + (coord ? ' <span class="tb-badge tb-neutro cf-tema-coord" style="margin-left: 8px;">Coord.: ' + coord + '</span>' : '')
                          + '</td>'
                          + '<td style="text-align: right;">'
                            + '<div class="cf-tema-acoes">'
                              + '<button type="button" class="mb-btn mb-btn-mini cf-btn-editar-tema"'
                                + ' data-tema-id="' + docId + '" data-tema-nome="' + nome + '"'
                                + ' title="Editar tema">'
                                + '<i class="fi fi-rr-edit" aria-hidden="true"></i> Editar</button>'
                              + '<button type="button" class="mb-btn mb-btn-mini tb-btn-danger cf-btn-remover-tema"'
                                + ' data-tema-id="' + docId + '" data-tema-nome="' + nome + '"'
                                + ' title="Remover tema da rede">'
                                + '<i class="fi fi-rr-trash" aria-hidden="true"></i> Remover</button>'
                            + '</div>'
                          + '</td>'
                        + '</tr>';
                  }).join('')
                + '</tbody>'
              + '</table>'
            + '</div>';
    }

    /** Desenha a tabela com a lista de Ações do Plano de Ação cadastradas na Rede. */
    function renderListaPlanosHTML(itens, porque) {
        if (!itens || !itens.length) {
            return porque ? '<p class="cf-implant-vazio">' + esc(porque) + '</p>' : '';
        }

        const total = itens.length;
        const pag = estado.planosPaginacao || (estado.planosPaginacao = { pagina: 1, acumulado: false });
        const totalPaginas = Math.max(1, Math.ceil(total / ORC_POR_PAGINA));
        if (pag.pagina > totalPaginas) pag.pagina = totalPaginas;
        if (pag.pagina < 1) pag.pagina = 1;

        const inicioIdx = pag.acumulado ? 0 : (pag.pagina - 1) * ORC_POR_PAGINA;
        const fimIdx = Math.min(
            pag.acumulado ? (pag.pagina * ORC_POR_PAGINA) : (inicioIdx + ORC_POR_PAGINA),
            total
        );
        const mostrados = itens.slice(inicioIdx, fimIdx);
        const numInicio = total === 0 ? 0 : (inicioIdx + 1);
        const numFim = fimIdx;

        const paginacaoHTML = total > ORC_POR_PAGINA
            ? '<div class="tb-paginacao" role="navigation" aria-label="Paginação do plano de ação">'
                + '<div class="tb-pag-resumo">Mostrando <strong>' + numInicio + '–' + numFim + '</strong> de <strong>' + total + '</strong> ações</div>'
                + '<div class="tb-pag-botoes">'
                  + '<button type="button" class="tb-btn tb-btn-pag" data-planos-pag="ant"'
                    + (pag.pagina <= 1 ? ' disabled' : '') + ' aria-label="Página anterior">'
                    + '<i class="fi fi-rr-arrow-left" aria-hidden="true"></i> Anterior</button>'
                  + '<span class="tb-pag-info">Página <strong>' + pag.pagina + '</strong> de <strong>' + totalPaginas + '</strong></span>'
                  + '<button type="button" class="tb-btn tb-btn-pag" data-planos-pag="prox"'
                    + (pag.pagina >= totalPaginas ? ' disabled' : '') + ' aria-label="Próxima página">'
                    + 'Próxima <i class="fi fi-rr-arrow-right" aria-hidden="true"></i></button>'
                  + '<button type="button" class="tb-btn tb-btn-pag tb-pag-mais" data-planos-pag="mais10"'
                    + (fimIdx >= total ? ' disabled' : '') + ' title="Expandir lista e mostrar mais 10 ações">'
                    + '<i class="fi fi-rr-plus" aria-hidden="true"></i> Expandir +10</button>'
                  + (pag.acumulado && fimIdx > ORC_POR_PAGINA
                      ? '<button type="button" class="tb-btn tb-btn-pag" data-planos-pag="recolher"'
                        + ' title="Recolher para as 10 primeiras ações">'
                        + '<i class="fi fi-rr-minus" aria-hidden="true"></i> Recolher</button>'
                      : '')
                + '</div>'
              + '</div>'
            : '';

        return ''
            + '<div class="tb-wrap cf-planos-tabela-wrap">'
              + '<table class="tb-tabela cf-planos-tabela">'
                + '<thead><tr>'
                  + '<th>Ação / Iniciativa</th>'
                  + '<th>Tema Estratégico</th>'
                  + '<th>Responsável</th>'
                  + '<th style="width: 140px; text-align: right;">Status</th>'
                + '</tr></thead>'
                + '<tbody>'
                  + mostrados.map(p => {
                      const tit = esc(p.titulo || p.nome || 'Ação da Rede');
                      const tema = esc(p.tema_nome || p.tema || 'Geral');
                      const resp = esc(p.responsavel || p.ies || '—');
                      const st = esc(p.status || 'em_planejamento');
                      return '<tr>'
                          + '<td><strong>' + tit + '</strong></td>'
                          + '<td><span class="tb-badge tb-neutro">' + tema + '</span></td>'
                          + '<td>' + resp + '</td>'
                          + '<td style="text-align: right;"><span class="tb-badge tb-info">' + st + '</span></td>'
                        + '</tr>';
                  }).join('')
                + '</tbody>'
              + '</table>'
            + '</div>'
            + paginacaoHTML;
    }

    const MAPA_TERMOS = {
        adesao_coordenadora: 'Adesão da coordenadora — Anexo VIII',
        adesao_associada: 'Adesão da associada — Anexo IX',
    };

    function urlArquivoTermo(arq) {
        if (!arq) return '';
        const s = String(arq).trim();
        if (!s) return '';
        if (s.startsWith('http://') || s.startsWith('https://') || s.startsWith('/')) return s;
        return '/api/files/' + encodeURIComponent(s);
    }

    function renderListaTermosHTML(itens, porque) {
        if (!itens || !itens.length) {
            return porque ? '<p class="cf-implant-vazio">' + esc(porque) + '</p>' : '';
        }
        return '<div class="tb-wrap cf-termos-tabela-wrap">'
            + '<table class="tb-tabela cf-termos-tabela">'
              + '<thead><tr>'
                + '<th>Espécie do Termo</th>'
                + '<th>Data de assinatura</th>'
                + '<th>Documento anexado</th>'
                + '<th style="width: 110px; text-align: right;">Ações</th>'
              + '</tr></thead>'
              + '<tbody>'
                + itens.map(function (t) {
                    const id = String(t.id || '');
                    const rotuloTipo = MAPA_TERMOS[t.tipo] || t.tipo || 'Termo';
                    const dataFmt = window.CGT.fmtData ? window.CGT.fmtData(t.data_assinatura) : (t.data_assinatura || '—');
                    const url = urlArquivoTermo(t.arquivo);
                    const linkHtml = url
                        ? '<a class="tb-btn tb-btn-link" href="' + esc(url) + '" target="_blank" rel="noopener">'
                          + '<i class="fi fi-rr-file-pdf" aria-hidden="true"></i> Ver PDF enviado</a>'
                        : '<span class="tb-contagem">Sem arquivo</span>';
                    return '<tr>'
                        + '<td><strong>' + esc(rotuloTipo) + '</strong></td>'
                        + '<td>' + esc(dataFmt) + '</td>'
                        + '<td>' + linkHtml + '</td>'
                        + '<td style="text-align: right;">'
                          + '<button type="button" class="mb-btn mb-btn-mini tb-btn-danger cf-btn-remover-termo"'
                            + ' data-termo-id="' + esc(id) + '"'
                            + ' data-termo-nome="' + esc(rotuloTipo) + '">'
                            + '<i class="fi fi-rr-trash" aria-hidden="true"></i> Remover'
                          + '</button>'
                        + '</td>'
                      + '</tr>';
                }).join('')
              + '</tbody>'
            + '</table>'
          + '</div>';
    }

    async function removerTermoDireto(termoId, termoNome) {
        const conf = window.confirm('Deseja realmente remover o termo "' + termoNome + '"?');
        if (!conf) return;
        try {
            await excluirDocumento('termos', termoId);
            await recarregar();
        } catch (err) {
            alert(err.message || 'Erro ao remover termo.');
        }
    }

    const MAPA_INSTANCIAS_REUNIAO = {
        comite_gestor: 'Comitê Gestor',
        comite_administrativo: 'Comitê Administrativo',
        coordenacao_tema: 'Coordenação de Tema',
    };

    function renderListaReunioesHTML(itens, porque) {
        if (!itens || !itens.length) {
            return porque ? '<p class="cf-implant-vazio">' + esc(porque) + '</p>' : '';
        }
        return '<div class="tb-wrap cf-reunioes-tabela-wrap">'
            + '<table class="tb-tabela cf-reunioes-tabela">'
              + '<thead><tr>'
                + '<th>Data da reunião</th>'
                + '<th>Envio à CAPES</th>'
                + '<th>Pauta / Deliberações</th>'
                + '<th>Ata anexada</th>'
                + '<th style="width: 110px; text-align: right;">Ações</th>'
              + '</tr></thead>'
              + '<tbody>'
                + itens.map(function (r) {
                    const id = String(r.id || '');
                    const dataFmt = window.CGT.fmtData ? window.CGT.fmtData(r.data) : (r.data || '—');
                    const envioFmt = r.data_envio_capes
                        ? (window.CGT.fmtData ? window.CGT.fmtData(r.data_envio_capes) : r.data_envio_capes)
                        : '—';
                    const pautaTxt = r.pauta || r.deliberacoes || MAPA_INSTANCIAS_REUNIAO[r.instancia] || 'Reunião do Comitê Gestor';
                    const badgePrimeira = r.primeira_reuniao
                        ? ' <span class="tb-badge tb-ok" style="margin-left: 6px;">1ª Reunião</span>'
                        : '';
                    const url = urlArquivoTermo(r.arquivo_ata || r.arquivo);
                    const linkHtml = url
                        ? '<a class="tb-btn tb-btn-link" href="' + esc(url) + '" target="_blank" rel="noopener">'
                          + '<i class="fi fi-rr-file-pdf" aria-hidden="true"></i> Ver PDF da ata</a>'
                        : '<span class="tb-contagem">Sem arquivo</span>';
                    return '<tr>'
                        + '<td><strong>' + esc(dataFmt) + '</strong>' + badgePrimeira + '</td>'
                        + '<td>' + esc(envioFmt) + '</td>'
                        + '<td>' + esc(pautaTxt) + '</td>'
                        + '<td>' + linkHtml + '</td>'
                        + '<td style="text-align: right;">'
                          + '<button type="button" class="mb-btn mb-btn-mini tb-btn-danger cf-btn-remover-reuniao"'
                            + ' data-reuniao-id="' + esc(id) + '"'
                            + ' data-reuniao-data="' + esc(dataFmt) + '">'
                            + '<i class="fi fi-rr-trash" aria-hidden="true"></i> Remover'
                          + '</button>'
                        + '</td>'
                      + '</tr>';
                }).join('')
              + '</tbody>'
            + '</table>'
          + '</div>';
    }

    async function removerReuniaoDireto(reuniaoId, reuniaoData) {
        const conf = window.confirm('Deseja realmente remover a ata da reunião de "' + reuniaoData + '"?');
        if (!conf) return;
        try {
            await excluirDocumento('reunioes', reuniaoId);
            await recarregar();
        } catch (err) {
            alert(err.message || 'Erro ao remover ata de reunião.');
        }
    }

    const MAPA_RUBRICAS = {
        missoes_trabalho: 'Missões de trabalho',
        acoes_institucionais: 'Ações institucionais',
        manutencao_projetos: 'Manutenção de projetos',
        bolsas: 'Bolsas',
    };

    function labelDaAgencia(fonte, fonteNome) {
        const f = String(fonte || '').toLowerCase().trim();
        const fn = String(fonteNome || '').trim();
        if (f === 'capes') return 'CAPES';
        if (f === 'cnpq') return 'CNPq';
        if (f === 'fapeg' || (f === 'fap' && fn.toUpperCase() === 'FAPEG')) return 'FAPEG';
        if (f === 'fap') return fn ? ('FAP (' + fn + ')') : 'FAP';
        if (f === 'outra') return fn || 'Outro';
        return fn || f.toUpperCase() || 'CAPES';
    }

    const ORC_POR_PAGINA = 10;

    function obterPaginacaoOrc(idx, total) {
        if (!estado.orcPaginacao[idx]) {
            estado.orcPaginacao[idx] = { pagina: 1, acumulado: false };
        }
        const pag = estado.orcPaginacao[idx];
        const totalPaginas = Math.max(1, Math.ceil(total / ORC_POR_PAGINA));
        if (pag.pagina > totalPaginas) pag.pagina = totalPaginas;
        if (pag.pagina < 1) pag.pagina = 1;
        return { pag, totalPaginas };
    }

    /**
     * Renderiza o resumo visual do orçamento cadastrado, com total, agência e
     * tabela com os detalhes de rateio (por tema, ano, valor repassado e rubrica),
     * permitindo editar qualquer detalhe diretamente.
     */
    function renderResumoOrcamentoHTML(itens) {
        if (!itens || !itens.length) return '';
        const envelopes = envelopesDoBanco();
        if (!envelopes.length) return '';

        return envelopes.map(function (env, idx) {
            const agNome = labelDaAgencia(env.fonte, env.fonte_nome);
            const totalFmt = window.CGT.fmtMoeda(env.total);
            const linhas = env.linhas || [];
            const total = linhas.length;
            const { pag, totalPaginas } = obterPaginacaoOrc(idx, total);

            const inicioIdx = pag.acumulado ? 0 : (pag.pagina - 1) * ORC_POR_PAGINA;
            const fimIdx = Math.min(
                pag.acumulado ? (pag.pagina * ORC_POR_PAGINA) : (inicioIdx + ORC_POR_PAGINA),
                total
            );
            const mostradas = linhas.slice(inicioIdx, fimIdx);
            const numInicio = total === 0 ? 0 : (inicioIdx + 1);
            const numFim = fimIdx;

            const paginacaoHTML = total > ORC_POR_PAGINA
                ? '<div class="tb-paginacao" role="navigation" aria-label="Paginação do orçamento">'
                    + '<div class="tb-pag-resumo">Mostrando <strong>' + numInicio + '–' + numFim + '</strong> de <strong>' + total + '</strong> linhas</div>'
                    + '<div class="tb-pag-botoes">'
                      + '<button type="button" class="tb-btn tb-btn-pag" data-orc-pag="ant" data-orc-env="' + idx + '"'
                        + (pag.pagina <= 1 ? ' disabled' : '') + ' aria-label="Página anterior">'
                        + '<i class="fi fi-rr-arrow-left" aria-hidden="true"></i> Anterior</button>'
                      + '<span class="tb-pag-info">Página <strong>' + pag.pagina + '</strong> de <strong>' + totalPaginas + '</strong></span>'
                      + '<button type="button" class="tb-btn tb-btn-pag" data-orc-pag="prox" data-orc-env="' + idx + '"'
                        + (pag.pagina >= totalPaginas ? ' disabled' : '') + ' aria-label="Próxima página">'
                        + 'Próxima <i class="fi fi-rr-arrow-right" aria-hidden="true"></i></button>'
                      + '<button type="button" class="tb-btn tb-btn-pag tb-pag-mais" data-orc-pag="mais10" data-orc-env="' + idx + '"'
                        + (fimIdx >= total ? ' disabled' : '') + ' title="Expandir lista e mostrar mais 10 linhas">'
                        + '<i class="fi fi-rr-plus" aria-hidden="true"></i> Expandir +10</button>'
                      + (pag.acumulado && fimIdx > ORC_POR_PAGINA
                          ? '<button type="button" class="tb-btn tb-btn-pag" data-orc-pag="recolher" data-orc-env="' + idx + '"'
                            + ' title="Recolher para as 10 primeiras linhas">'
                            + '<i class="fi fi-rr-minus" aria-hidden="true"></i> Recolher</button>'
                          : '')
                    + '</div>'
                  + '</div>'
                : '';

            let corpoDetalhes = '';
            if (linhas.length) {
                corpoDetalhes = '<div class="tb-wrap cf-orc-resumo-tabela-wrap">'
                    + '<table class="tb-tabela cf-orc-resumo-tabela">'
                      + '<thead><tr>'
                        + '<th>Tema</th>'
                        + '<th style="width: 80px;">Ano</th>'
                        + '<th style="text-align: right; width: 140px;">Valor repassado</th>'
                        + '<th>Rubrica</th>'
                        + '<th style="text-align: right; width: 90px;">Ações</th>'
                      + '</tr></thead>'
                      + '<tbody>'
                      + mostradas.map(function (l, i) {
                          const lIdx = inicioIdx + i;
                          const anoTexto = esc(l.ano || '—');
                          const valorTexto = window.CGT.fmtMoeda(l.valor);
                          const temaTexto = esc(l.tema || 'Sem tema');
                          const rubricaTexto = esc(MAPA_RUBRICAS[l.rubrica] || l.rubrica || 'Sem rubrica');
                          return '<tr>'
                              + '<td><strong>' + temaTexto + '</strong></td>'
                              + '<td>' + anoTexto + '</td>'
                              + '<td style="text-align: right; font-variant-numeric: tabular-nums;">' + valorTexto + '</td>'
                              + '<td>' + rubricaTexto + '</td>'
                              + '<td style="text-align: right;">'
                                + '<button type="button" class="mb-btn mb-btn-mini cf-btn-editar-detalhes"'
                                  + ' data-orc-editar-detalhes data-orc-linha-idx="' + lIdx + '"'
                                  + ' title="Editar este detalhe do orçamento">'
                                  + '<i class="fi fi-rr-edit" aria-hidden="true"></i> Editar'
                                + '</button>'
                              + '</td>'
                            + '</tr>';
                      }).join('')
                      + '</tbody>'
                    + '</table>'
                  + '</div>'
                  + paginacaoHTML;
            } else {
                corpoDetalhes = '<div class="cf-orc-resumo-vazio">'
                    + '<p><i class="fi fi-rr-info" aria-hidden="true"></i> Orçamento cadastrado com valor total global. O detalhamento do rateio (por tema, ano e rubrica) ainda não foi informado.</p>'
                    + '<button type="button" class="mb-btn mb-btn-mini mb-btn-primario cf-btn-editar-detalhes"'
                      + ' data-orc-editar-detalhes title="Detalhar orçamento agora">'
                      + '<i class="fi fi-rr-plus-small" aria-hidden="true"></i> Detalhar orçamento'
                    + '</button>'
                  + '</div>';
            }

            return '<div class="cf-orc-resumo-card" data-orc-env-idx="' + idx + '">'
                + '<div class="cf-orc-resumo-topo">'
                  + '<div class="cf-orc-resumo-info">'
                    + '<div class="cf-orc-resumo-item">'
                      + '<span class="cf-orc-resumo-rotulo">Valor total aprovado</span>'
                      + '<strong class="cf-orc-resumo-valor">' + totalFmt + '</strong>'
                    + '</div>'
                    + '<div class="cf-orc-resumo-item">'
                      + '<span class="cf-orc-resumo-rotulo">Agência financiadora</span>'
                      + '<span class="tb-badge tb-primario">' + esc(agNome) + '</span>'
                    + '</div>'
                    + '<div class="cf-orc-resumo-item">'
                      + '<span class="cf-orc-resumo-rotulo">Rateio detalhado</span>'
                      + '<span class="tb-badge ' + (linhas.length ? 'tb-ok' : 'tb-neutro') + '">'
                        + (linhas.length ? (linhas.length + ' linha' + (linhas.length === 1 ? '' : 's')) : 'Não detalhado')
                      + '</span>'
                    + '</div>'
                  + '</div>'
                  + '<div class="cf-orc-resumo-acoes">'
                    + '<button type="button" class="mb-btn mb-btn-mini mb-btn-primario cf-btn-editar-detalhes"'
                      + ' data-orc-editar-detalhes title="Editar detalhes do orçamento">'
                      + '<i class="fi fi-rr-edit" aria-hidden="true"></i> Editar detalhes'
                    + '</button>'
                  + '</div>'
                + '</div>'
                + corpoDetalhes
              + '</div>';
        }).join('');
    }

    /** Abre a edição do orçamento e expande a seção de detalhamento. */
    function abrirEdicaoDetalhesOrcamento(sec, b, escopo, linhaIdx) {
        const form = alternarCadastro(sec, b, escopo, true);
        if (!form) return;

        // Se havia um envelope em branco adicional não preenchido, remove para focar na edição do existente
        const novoVazio = form.querySelector('.cf-orc-env[data-novo="sim"]');
        if (novoVazio) {
            const tot = moeda(novoVazio.querySelector('.cf-orc-total'));
            if (!tot) novoVazio.remove();
        }

        const det = form.querySelector('.cf-orc-detalhes');
        if (det) {
            det.open = true;
        }

        if (linhaIdx !== undefined && linhaIdx !== null && linhaIdx !== '') {
            const linhas = form.querySelectorAll('.cf-orc-linha');
            const idx = parseInt(linhaIdx, 10);
            const tr = linhas[idx];
            if (tr) {
                tr.scrollIntoView({ block: 'nearest', behavior: suavidade() });
                const campo = tr.querySelector('.cf-orc-valor') || tr.querySelector('input, select');
                if (campo) {
                    campo.focus();
                    return;
                }
            }
        }

        if (det) {
            det.scrollIntoView({ block: 'nearest', behavior: suavidade() });
            const campo = det.querySelector('input, select');
            if (campo) {
                campo.focus();
                return;
            }
        }

        const primeiro = form.querySelector('.cf-orc-total') || form.querySelector('input, select');
        if (primeiro) primeiro.focus();
    }

    /** As duas ações do bloco: o botão do cabeçalho e os chips da sugestão. */
    function aoClicarNoBloco(sec, b, escopo, ev) {
        const btnOrcPag = ev.target.closest && ev.target.closest('[data-orc-pag]');
        if (btnOrcPag && !btnOrcPag.disabled) {
            ev.preventDefault();
            const acao = btnOrcPag.getAttribute('data-orc-pag');
            const envIdx = parseInt(btnOrcPag.getAttribute('data-orc-env') || '0', 10);
            if (!estado.orcPaginacao[envIdx]) {
                estado.orcPaginacao[envIdx] = { pagina: 1, acumulado: false };
            }
            const pag = estado.orcPaginacao[envIdx];
            if (acao === 'ant' && pag.pagina > 1) {
                pag.pagina--;
                pag.acumulado = false;
            } else if (acao === 'prox') {
                pag.pagina++;
                pag.acumulado = false;
            } else if (acao === 'mais10') {
                pag.pagina++;
                pag.acumulado = true;
            } else if (acao === 'recolher') {
                pag.pagina = 1;
                pag.acumulado = false;
            }
            const hostResumo = sec.querySelector('.cf-orc-resumo-host');
            if (hostResumo) {
                hostResumo.innerHTML = renderResumoOrcamentoHTML(estado.dados.orcamento || []);
            }
            return;
        }
        const btnPlanosPag = ev.target.closest && ev.target.closest('[data-planos-pag]');
        if (btnPlanosPag && !btnPlanosPag.disabled) {
            ev.preventDefault();
            const acao = btnPlanosPag.getAttribute('data-planos-pag');
            const pag = estado.planosPaginacao || (estado.planosPaginacao = { pagina: 1, acumulado: false });
            if (acao === 'ant' && pag.pagina > 1) {
                pag.pagina--;
                pag.acumulado = false;
            } else if (acao === 'prox') {
                pag.pagina++;
                pag.acumulado = false;
            } else if (acao === 'mais10') {
                pag.pagina++;
                pag.acumulado = true;
            } else if (acao === 'recolher') {
                pag.pagina = 1;
                pag.acumulado = false;
            }
            const hostPlanos = sec.querySelector('.cf-planos-resumo-host');
            if (hostPlanos) {
                hostPlanos.innerHTML = renderListaPlanosHTML(estado.dados.planos || [], b.porque);
            }
            return;
        }
        const btnEditarDetalhes = ev.target.closest && ev.target.closest('[data-orc-editar-detalhes], .cf-btn-editar-detalhes');
        if (btnEditarDetalhes) {
            ev.preventDefault();
            abrirEdicaoDetalhesOrcamento(sec, b, escopo, btnEditarDetalhes.dataset.orcLinhaIdx);
            return;
        }
        const btnEditar = ev.target.closest && ev.target.closest('.cf-btn-editar-ies');
        if (btnEditar) {
            ev.preventDefault();
            abrirModalEditarIes(btnEditar.dataset.iesId);
            return;
        }
        const btnRemover = ev.target.closest && ev.target.closest('.cf-btn-remover-ies');
        if (btnRemover) {
            ev.preventDefault();
            removerIesDireto(btnRemover.dataset.iesId, btnRemover.dataset.iesSigla);
            return;
        }
        const btnEditarTema = ev.target.closest && ev.target.closest('.cf-btn-editar-tema');
        if (btnEditarTema) {
            ev.preventDefault();
            abrirModalEditarTema(btnEditarTema.dataset.temaId);
            return;
        }
        const btnRemoverTema = ev.target.closest && ev.target.closest('.cf-btn-remover-tema');
        if (btnRemoverTema) {
            ev.preventDefault();
            removerTemaDireto(btnRemoverTema.dataset.temaId, btnRemoverTema.dataset.temaNome);
            return;
        }
        const btnRemoverTermo = ev.target.closest && ev.target.closest('.cf-btn-remover-termo');
        if (btnRemoverTermo) {
            ev.preventDefault();
            removerTermoDireto(btnRemoverTermo.dataset.termoId, btnRemoverTermo.dataset.termoNome);
            return;
        }
        const btnRemoverReuniao = ev.target.closest && ev.target.closest('.cf-btn-remover-reuniao');
        if (btnRemoverReuniao) {
            ev.preventDefault();
            removerReuniaoDireto(btnRemoverReuniao.dataset.reuniaoId, btnRemoverReuniao.dataset.reuniaoData);
            return;
        }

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

    function atualizarBannerSinteticoEAbas() {
        const kpiVig = document.getElementById('cf-kpi-vigencia');
        const kpiOrc = document.getElementById('cf-kpi-orcamento');
        const kpiIes = document.getElementById('cf-kpi-ies');
        const kpiTem = document.getElementById('cf-kpi-temas');

        // Vigência
        const v = (estado.rede && estado.rede.vigencia) || {};
        if (kpiVig) {
            if (v.inicio && v.fim) {
                kpiVig.textContent = mesBR(v.inicio) + ' a ' + mesBR(v.fim);
            } else {
                kpiVig.textContent = '06/2026 a 05/2031';
            }
        }

        // Orçamento total aprovado
        const orcItens = estado.dados.orcamento || [];
        const somaOrc = orcItens.reduce((acc, l) => acc + (Number(l.aprovado) || Number(l.valor) || 0), 0);
        if (kpiOrc) {
            kpiOrc.textContent = somaOrc > 0
                ? window.CGT.fmtMoeda(somaOrc)
                : 'R$ 55.111.284,44';
        }

        // IES
        const iesItens = estado.dados.diagnostico || [];
        if (kpiIes) {
            kpiIes.textContent = iesItens.length + ' instituições';
        }

        // Temas
        const temasItens = estado.dados.temas || [];
        if (kpiTem) {
            kpiTem.textContent = temasItens.length + ' temas';
        }

        // Contadores das Abas
        const count0 = document.getElementById('cf-tab-count-0');
        const count1 = document.getElementById('cf-tab-count-1');
        const count2 = document.getElementById('cf-tab-count-2');
        if (count0) count0.textContent = iesItens.length + ' IES · ' + temasItens.length + ' Temas';
        if (count1) count1.textContent = orcItens.length + ' Linhas · ' + (estado.dados.planos || []).length + ' Ações';
        if (count2) count2.textContent = 'Outorga, Atas & Equipe';

        // Ligar eventos das abas
        const nav = document.getElementById('cf-tabs-nav');
        if (nav && !nav._ligado) {
            nav._ligado = true;
            nav.querySelectorAll('.ioc-tab-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const tabIdx = Number(btn.getAttribute('data-cf-tab') || 0);
                    nav.querySelectorAll('.ioc-tab-btn').forEach(b => {
                        const ativo = b === btn;
                        b.classList.toggle('active', ativo);
                        b.setAttribute('aria-selected', ativo ? 'true' : 'false');
                    });
                    const p0 = document.getElementById('cf-tab-pane-0');
                    const p1 = document.getElementById('cf-tab-pane-1');
                    const p2 = document.getElementById('cf-tab-pane-2');
                    if (p0) p0.style.display = tabIdx === 0 ? '' : 'none';
                    if (p1) p1.style.display = tabIdx === 1 ? '' : 'none';
                    if (p2) p2.style.display = tabIdx === 2 ? '' : 'none';
                });
            });
        }

        // Botão de toggle vigência
        const btnToggleVig = document.getElementById('cf-btn-toggle-vigencia');
        const divRede = document.getElementById('cf-rede');
        if (btnToggleVig && divRede && !btnToggleVig._ligado) {
            btnToggleVig._ligado = true;
            btnToggleVig.addEventListener('click', () => {
                const fechado = divRede.style.display === 'none';
                divRede.style.display = fechado ? '' : 'none';
                btnToggleVig.classList.toggle('tb-btn-primario', fechado);
            });
        }
    }

    function renderImplantacao() {
        const host = document.getElementById('cf-implantacao');
        if (!host || !window.CGT_FORM || !window.CGT_CAMPOS_DE) return;
        host.innerHTML = '';
        if (!montaARede()) return;

        const pane0 = document.getElementById('cf-tab-pane-0');
        const pane1 = document.getElementById('cf-tab-pane-1');
        const pane2 = document.getElementById('cf-pane-inst-termos-reunioes');
        if (pane0) pane0.innerHTML = '';
        if (pane1) pane1.innerHTML = '';
        if (pane2) pane2.innerHTML = '';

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
                       + '<i class="fi fi-rr-plus-small" aria-hidden="true"></i> Cadastrar ' + esc(b.acao || b.singular)
                       + '</button>')
                  + (b.completa
                     ? '<a class="tb-btn tb-btn-link" href="' + esc(b.completa.href)
                       + '">Completar em ' + esc(b.completa.onde) + '</a>'
                     : '')
                + '</div></div>'
                + (estado.salvou === b.colecao
                    ? '<div class="mb-status mb-ok" style="margin: 8px 0 12px; padding: 8px 12px; border-radius: 7px; background: var(--cgt-ok-bg, #E8F5E9); border: 1px solid var(--cgt-ok-borda, #C8E6C9); color: var(--cgt-ok-fg, #2E7D32); font-weight: 600;">'
                      + '<i class="fi fi-rr-check-circle" aria-hidden="true"></i> Salvo com sucesso.'
                      + '</div>'
                    : '')
                + (b.colecao === 'diagnostico'
                    ? renderListaIesHTML(itens)
                    : (b.colecao === 'temas'
                        ? renderListaTemasHTML(itens, b.porque)
                        : (b.colecao === 'orcamento'
                            ? '<div class="cf-orc-resumo-host">' + renderResumoOrcamentoHTML(itens) + '</div>'
                            : (b.colecao === 'planos'
                                ? '<div class="cf-planos-resumo-host">' + renderListaPlanosHTML(itens, b.porque) + '</div>'
                                : (b.colecao === 'termos'
                                    ? renderListaTermosHTML(itens, b.porque)
                                    : (b.colecao === 'reunioes'
                                        ? renderListaReunioesHTML(itens, b.porque)
                                        : (itens.length
                                            ? '<p class="cf-implant-itens">' + itens.slice(0, 12).map(function (i) {
                                                const cru = i[b.rotulo];
                                                const texto = (cru || i.id);
                                                return '<span class="tb-badge tb-neutro">'
                                                     + esc(texto) + '</span>';
                                              }).join(' ')
                                              + (itens.length > 12
                                                  ? ' <span class="cf-implant-mais">e mais '
                                                    + (itens.length - 12) + '</span>'
                                                  : '')
                                              + '</p>'
                                            : (b.porque ? '<p class="cf-implant-vazio">' + esc(b.porque) + '</p>' : '')
                                          )
                                      )
                                  )
                              )
                          )
                      )
                  )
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

            let containerAlvo = host;
            if (pane0 && (b.colecao === 'diagnostico' || b.colecao === 'temas')) {
                containerAlvo = pane0;
            } else if (pane1 && (b.colecao === 'orcamento' || b.colecao === 'planos')) {
                containerAlvo = pane1;
            } else if (pane2 && (b.colecao === 'termos' || b.colecao === 'reunioes')) {
                containerAlvo = pane2;
            }
            containerAlvo.appendChild(sec);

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

        atualizarBannerSinteticoEAbas();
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
            temas: (estado.dados.temas || []).map(t => t.nome).filter(Boolean),
            projetos: estado.dados.projetos || [],
            ies: iesDaRede(),
            podeCadastrar: podeCadastrar(),
            // A lista já vem aparada pela regra; a sessão é o que permite à tela
            // DIZER de quem ela é, em vez de parecer uma rede com pouca gente.
            sessao: estado.sessao,
            aoMudar: recarregar,
        });
    }

    /* ---------- Carga ---------- */

    async function recarregar() {
        const res = await Promise.all(COLECOES.map(n => carregar(n).catch(() => [])));
        COLECOES.forEach((n, i) => { estado.dados[n] = res[i] || []; });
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

        const res = await Promise.all(COLECOES.map(n => carregar(n).catch(() => [])));
        COLECOES.forEach((n, i) => { estado.dados[n] = res[i] || []; });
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
