leia este arquivo. vá fazendo os ajustes e registre se a tarefa foi feita ou não ao terminar.
execute somente as tarefas sem marcação de concluida.


tarefa 83- Não existe o perfil Coordenador de Projeto / Responsável por Ação (2.1, item 6, e 2.3). A migration `3b17c8d9e0f1_onda7_papeis_membros_oficiais.py` converteu `coord_projeto` em `representante_programa`. O papel mais próximo, `responsavel_plano_acao`, é barrado em pedidos financeiros (`app/services/colecoes_relacionais_service.py:187-191`). Pela 2.3, esse perfil solicita custeio (Form. 9.3) nas rubricas `Manutenção de projetos` e `Missões de trabalho`, limitado ao saldo do seu Projeto, e envia a prestação de contas (Forms. 9.10/9.11). Ele só fica habilitado quando a Rede tem Projeto no exercício. Antes disso, a permissão fica com a Coordenação de Tema. Implementar o papel com escopo de Projeto, ou registrar a decisão de não ter o papel no `requisitos.md`.


tarefa 88- LCP ainda de 6,4 a 9,4 s nas páginas internas depois da tarefa 68 (Lighthouse autenticado, mobile; orçamento 8,9 s, estrutura 9,4 s, beneficiários 6,4 s, minhas-bolsas 6,5 s), com 95% do tempo em **Render Delay**, TBT de 10 ms e só 2 s de thread principal: a página espera rede, não CPU. Medido com `PerformanceObserver('largest-contentful-paint')` sob 4× CPU e rede lenta: (a) o conteúdo principal só pinta quando chegam os dados do próprio controller, e o orçamento ainda faz 48 chamadas distintas a `/api` no carregamento; (b) em várias telas o maior elemento acaba sendo o parágrafo do aviso de cookies (`#cgt-aviso-cookies p`, injetado por `ui/aviso-cookies.js` depois da carga), o que empurra o LCP para quando ele aparece; (c) o gate (`core/gate.js`) rastreia todo `fetch` a `/api` e só sai depois de 220 ms sem requisição ativa, então cada chamada a mais adia a liberação da tela. Caminhos: um endpoint agregado por tela (ex.: `/api/orcamento/{rede}/painel`) no lugar das dezenas de coleções; pintar o esqueleto da página antes dos dados; reservar o espaço do aviso de cookies no HTML ou renderizá-lo junto com a 1ª pintura.

tarefa 89- CLS de 0,35 (mobile) e 0,37 (desktop) em `/gaia/painel/`, não medido na rodada de QA (`PerformanceObserver('layout-shift')` com a sessão `comite_gestor`, depois das tarefas 58 e 64). Um único deslocamento por volta de 520 ms, quando `painel-inicio.js` (`:822`) preenche as faixas com os dados: `#pi-faixa-atencao` muda de 120 para 49 px (mobile) ou de 128 para 283 px (desktop), e `#pi-faixa-dimensoes`/`#pi-faixa-temas` mudam de posição e de altura junto. Não depende do sino. Dar às faixas um esqueleto com a altura final típica enquanto carregam (ou renderizá-las ocultas e revelar as três juntas, como foi feito com `#orc-vis-secao` na tarefa 64).

## Aderência ao `requisitos.md`: painéis (3.8) e formulários (3.7) (revisão de 2026-12-03)

tarefa 90- O Card 4 do painel de Governança (`renderComunicacao` em `public/assets/js/dimensoes/governanca-dashboard.js:779`) ainda é o antigo gráfico por idioma, e a citação à CAPES aparece só num *pill*. A 3.8.1 pede uma barra por IES dividida em `Com citação à CAPES` e `Sem citação`, ordenada pelo maior déficit, com *pills* de idioma que filtram o gráfico. Cada IES deve ter seu *badge* de links `Fora do Ar`, com atalho para a aba `Comunicação` já filtrada. O cabeçalho deve mostrar a data da verificação mais recente, ou `Não verificado`.

tarefa 91- A pendência de PEI no Card 1 de Governança (`governanca-dashboard.js:518`) trata todas as IES iguais: um único item `Pendente` (nível aviso) para quem não tem PEI. A 3.8.1 pede pendência **crítica** para a IES Coordenadora sem PEI enviado (Alteração SEI nº 2685287), separada das IES Associadas com PEI `Em elaboração`, que são meta ao longo da vigência. O item `PEI registrado por IES` do checklist do Painel Executivo (`public/assets/js/controllers/painel-inicio.js:116`, 3.8.8 B) tem o mesmo problema: exige PEI de todas as IES. Deveria exigir só da Coordenadora e acompanhar as Associadas como meta.

tarefa 92- O Card 4 de Cooperação (`Atividades Acadêmicas Conjuntas por IES`, 3.8.2) não existe como pedido. Hoje há dois cards antigos (`public/redes/dimensoes/cooperacao/index.html:127-160`), e os dois misturam unidades: as cotutelas ficam dentro do card `Evolução e programas conjuntos`, e `renderProjetosRedes` (`mapa-cooperacao.js:1673`) põe projetos por fomento e redes na mesma escala. As bancas de mestrado e de doutorado também dividem escala com eventos e prêmios. Trocar por *small multiples*: 4 mini-barras horizontais com as mesmas IES no eixo Y, cada uma com escala própria. São elas: `Cotutela / Dupla Titulação` (com discentes e PPGs), `Projetos Financiados` (com *pills* `Nacional`/`Internacional`/`Misto`), `Bancas com Estrangeiros` (Doutorado e Mestrado) e `Redes & Eventos no Exterior`. Pela mesma 3.8.2, o card `Ainda sem registro` (`#coop-sem-registro`) sai do painel, e o resumo do topo (`#coop-topo`) se funde ao Card 1, para que a grade fique em 4 cards.

tarefa 93- O painel de Currículo (`public/assets/js/dimensoes/curriculo-dashboard.js`) ainda mostra os cards antigos que a 3.8.3 substitui:
(a) No Card 1 (`renderPaginas`, `:225`), a barra por IES mostra só a fração verificada. Ela deve ser empilhada em `Publicadas e ativas`, `Em atualização/tradução` e `Sem página`.
(b) O Card 2 (`renderDisciplinas`, `:271`) usa duas barras lado a lado. Deve virar *dumbbell* (linha de base → ano de referência), com seta e cor pelo sentido da variação, o Δ rotulado e ordenação pelo maior avanço.
(c) O Card 3 (`renderIdiomas`, `:316`) conta só disciplinas, e as páginas de PPG ficam num rodapé de texto. Deve ter barras agrupadas `Disciplinas ofertadas` e `Páginas de PPG ativas` por idioma.
(d) O Card 4 (`renderCapacitacao`, `:336`) é a tabela densa. Deve virar ranking de categorias por total de participantes, com cada barra dividida em `Discentes`, `Docentes` e `Técnicos`. A tabela consolidada fica na aba `Cursos e iniciativas`.

tarefa 94- Dois cards do painel de Internacionalização em Casa (`public/assets/js/dimensoes/casa-dashboard.js`) não seguem a 3.8.4.
(a) O Card 1 (`renderEventos`, `:207`) mantém as barras duplas `Eventos` × `Público estrangeiro`, que a especificação corrige. Deve ser uma barra por IES com o **público total** empilhado em `Público Internacional` e `Público Local`, o nº de eventos como rótulo fora da escala e ordenação por alcance internacional.
(b) O Card 2 (`renderEstrangeiros`, `:250`) é uma tabela IES × categoria. Deve virar barras horizontais empilhadas por IES (`Docentes`, `Pesquisadores`, `Pós-graduandos`, `Técnicos`), ordenadas pelo total.

tarefa 95- As missões de trabalho estão ausentes do painel de Mobilidade (3.8.5): `mobilidade-dashboard.js` não as lê, e a página tem 3 abas em vez de 4 (`public/redes/dimensoes/mobilidade/index.html:240`). Faltam:
(a) A aba `Missões de trabalho`, com as colunas `Título`, `Participante`, `IES / Nível`, `Âmbito`, `Destino`, `Fonte`, `Duração`, `Valor Total` e `Situação`.
(b) Missões na etapa `Bolsistas & Missões Ativos` do funil (`renderCardExecucao`, `:1100`), com a taxa de conversão entre as etapas e os botões `Solicitar missão` e `Beneficiários`.
(c) No Card 4, a série `Missões de Trabalho`.
A mesma página inclui `ui/ingestao-triagem.js` duas vezes (`:259-260`).

tarefa 96- Ajustes nos demais cards do painel de Mobilidade (3.8.5):
(a) A `Situação da rede` (`renderSituacaoMob`, `:891`) fica num bloco à parte, quando deveria ser a *watchlist* do Card 1. A lista também não traz a apólice de seguro-saúde pendente (até 30 dias da chegada) nem os bolsistas sem complementação cadastral (Form. 9.9) ou sem prestação de contas (Form. 9.10).
(b) O card `Completar a linha de base` (`#mob-completar`) deve sair do painel para a aba `Linha de base`, como ação em lote (Pós-MVP).
(c) O Card 2 (`renderGraficoFluxoIES`, `:636`) não mostra a razão `OUT:IN` por IES nem marca o desequilíbrio acentuado, e falta o seletor de fonte (`Todas`, `CAPES`, `FAP`, `Outras`).
(d) O Card 3 (`renderGraficoRegioes`, `:998`) empilha OUT e IN na mesma direção. Deve virar barras divergentes por continente (OUT à esquerda, IN à direita), com *drill-down* para os principais países. O BRICS vira destaque dentro do Card 3, e não uma aba separada.
(e) O `Formato` deve virar *pills* dentro do Card 4, em vez de um sub-bloco com gráfico próprio (`#mob-secao-formato`).

tarefa 97- O painel de Produção (3.8.6) não mostra Propriedade Intelectual nem o crédito à CAPES.
(a) Falta a 3ª aba, `Propriedade intelectual (Form. 6.2)`. A coleção `propriedade_intelectual` é carregada (`public/assets/js/controllers/dimensao.js:4136`), mas `renderBlocos` (`:3931`) só desenha a base de produções. O resultado é que os ativos de PI não têm tela de listagem nem de edição no painel.
(b) O Card 1 (`#d6-topo`) não tem a taxa de crédito obrigatório (Código 001) nas produções `2026+`: hoje mostra só "será verificado" (`:2660`). Faltam também o resumo dos ativos de PI por status, com ganhos × custos, e as pendências de PI sem comunicação à CAPES ou sem Lattes.
(c) O Card 3 (evolução anual) não separa `Com Código 001` / `Sem Código 001` a partir de 2026.
(d) `Países da internacionalização` e `Tipos de produção` são dois cards. Pela 3.8.6, formam um único Card 4 com duas metades de escala própria, para que a grade fique em 4.

tarefa 98- No Card 2 do painel do Setor Não Acadêmico (3.8.7), `renderTipoAtor` (`public/assets/js/dimensoes/setor-nao-academico-dashboard.js:709`) desenha uma barra única por tipo de ator, e o alcance nacional/internacional fica num gráfico à parte (`#sna-chart-alcance`). A especificação pede **cada barra de tipo dividida em `Nacionais` e `Internacionais`**, com contagem, percentual e nota sobre o critério de alcance internacional. O *badge* também deve ser `X de 7 tipos ativos`. Como nos outros painéis, a síntese e as pendências (`#sna-sintese`) ficam num bloco acima da grade, quando deveriam estar no cabeçalho do Card 1.

tarefa 99- Falta a visão `Por PPG` em "Onde está o dinheiro" (3.8.9). O seletor de agrupamento (`public/assets/js/controllers/orcamento.js:415`) só oferece `Por IES`, `Por tema` e `Por rubrica`. Adicionar `Por PPG`, que consolida o `Reservado` e o `Executado` das bolsas (Form. 9.4) e dos pedidos de custeio (Form. 9.3) com PPG vinculado. Nessa visão, `Orçado` e `Livre` aparecem como `—` e a barra de `Uso` não é exibida, porque não há teto por PPG. Os lançamentos sem PPG ficam numa linha `Sem PPG atribuído`. O `Reservado` desta visão depende da tarefa 71.

tarefa 100- A aba `Repasses & Execução` do orçamento (`renderRepassesExecucao`, `orcamento.js:1457`) é um esqueleto perto da 3.8.9 (4).
(a) Faltam os KPIs `Repassado`, `Executado`, `Saldo em Conta / Cartão` e `Devolvido via GRU`. Os medidores do Cartão BB só mostram limites mensais: faltam `saques/dia` e o prazo de `Habilitação para uso no exterior`.
(b) A tabela de repasses tem só `Data`, `Instrumento` e `Valor`. Faltam `Nº do Instrumento / Processo`, `Destinatário`, `Exercício`, `Valor Líquido`, `Vigência`, `Prazo de Prestação de Contas` e `Situação`, e as ações `Editar`, `Registrar Despesa` e `Registrar Devolução GRU`.
(c) O extrato de despesas tem só `Data`, `Tipo` e `Valor`, sem filtros (`Repasse`, `Subrubrica`, `Meio de pagamento`, `Exercício`, `Situação da prestação`). Faltam as colunas `Favorecido (CPF/CNPJ)`, `Subrubrica`, `Meio de Pagamento`, `Nota Fiscal (PDF)` e `conformidade`, e as ações `Editar` e `Prestar Contas — Form 9.10`.
(d) As devoluções aparecem misturadas às despesas. Elas precisam de uma sub-tabela própria (Form. 9.11), com `Nº GRU`, `Motivo`, `Valor`, `Data` e `Comprovante`.

tarefa 101- Lacunas no painel do Plano de Ação (3.8.11, `public/assets/js/controllers/plano-acao.js`):
(a) A régua de 80% (`:261`) cobre só o 2º ano (Avaliação Intermediária). Falta a do 5º ano (Avaliação Final) e o destaque das ações não executadas sem justificativa quando o tema está abaixo do limiar.
(b) Os filtros são `Tema`, `ODS`, `Política`, `Tipo` e `Status`. Faltam `IES` e `Marco de Avaliação`.
(c) Não há alertas de ações vencidas ou em atraso frente à data-limite, nem de projetos com coordenador afastado ou impedido, nem de declarações do Anexo X pendentes.
(d) Os projetos de cada tema (`projetosDoTemaHTML`, `:700`) aparecem só pelo nome. A visão de projetos (Form. 8.3) deve mostrar `IES Executora`, `Coordenador`, `Nº AUXPE`, `Vigência` e `Conformidade Anexo X`, com as ações `Editar` e `Registrar Ocorrência — Form 9.12`.

tarefa 102- Faltam dois blocos no painel de Estrutura da Rede (3.8.12, `public/redes/estrutura/index.html` e `public/assets/js/controllers/configuracoes.js`).
(a) O **onboarding único da Rede (MVP)** não existe. A barra de progresso em 5 passos (vigência e IES; Termos de Adesão/Outorga; Comitê Gestor e Administrativo com paridade; temas e PPGs; rateio e janelas) é o que substitui, no MVP, os roteiros de cada painel, e hoje nenhuma tela a mostra.
(b) O **diretório nominal de Pessoas da Rede** também não existe: busca por nome, IES, cargo ou e-mail, *chips* por papel e cópia rápida de e-mail. A 3.8.1 o tirou do painel de Governança para a Estrutura, mas ele não foi recriado aqui.
(c) O bloco de Temas e PPGs não sinaliza os PPGs com `IDH-M ≤ 0,699`. O dado existe (`idhm_ate_0699` em `app/schemas/planejamento.py:858`), mas só o Diagnóstico o usa.

tarefa 103- Lacunas na gestão de Beneficiários (3.8.13, `public/redes/beneficiarios/index.html` e `public/assets/js/controllers/beneficiarios.js`):
(a) Faltam os filtros `Categoria` e `Modalidade`.
(b) O `Status cadastral` só tem `Completo` e `Pendente em Meus dados`. Faltam `Aguardando beneficiário`, `Pendente seguro-saúde`, `Em interstício` e `Prestação pendente`.
(c) A busca é por nome, e-mail ou projeto, sem CPF (por hash) nem ORCID.
(d) Não há acesso ao dossiê do beneficiário nem ao histórico de ocorrências (Form. 9.12) a partir da tabela.

tarefa 104- Prazos e ações errados em Minhas bolsas (3.8.13, `public/assets/js/controllers/minhas-bolsas.js`):
(a) `Prestação de contas (encerramento)` usa 10 dias (`:94`, também no texto de `public/redes/minhas-bolsas/index.html:56`), e o prazo é 30 dias (4.4, tarefa 81). Os 10 dias da especificação são o **aviso de atualização cadastral após o retorno**, que falta como item próprio.
(b) O interstício usa limite de 1 dia (`badgePrazo(..., 1)`, `:90`), então aparece como vencido no dia seguinte ao início. Deve mostrar a contagem até `intersticio_fim`.
(c) A seção `Ações` só oferece o Form. 9.12. Faltam o envio do relatório técnico e dos comprovantes de prestação de contas individual (Form. 9.10), a devolução via GRU (Form. 9.11) e o atalho para o Form. 9.9 (Meus dados).
(d) O acompanhamento `Aguardando Beneficiário → Em Análise → Aprovado / Em Vigência` depende dos estados da tarefa 82.

tarefa 105- O Form. 1.2 (Infraestrutura da IES, bloco `governanca_ies` em `public/assets/js/dados/dimensoes-taxonomia.js:201`) diverge da 3.7.1 em dois pontos. (a) `Ano de referência` só oferece 2025 a 2029, e a especificação pede 2025 a 2031, cobrindo a vigência inteira. (b) O cadastro pede só `ppgs_nota_5`, `ppgs_nota_6` e `ppgs_nota_7`, mas o quantitativo de PPGs deve cobrir as notas 3, 4, 5, 6 e 7. Os campos `ppgs_nota_3` e `ppgs_nota_4` já existem em `dados/campos/infraestrutura-institucional-da-ies.js`.

tarefa 106- O Form. 1.6 (Comunicação, `campos/acao-de-comunicacao-e-divulgacao.js`) não tem `Número do processo / Texto da citação CAPES` (exibido quando `Cita a CAPES = Sim`). Também não tem `Status do Link` (`Ativo`/`Fora do Ar`/`Não verificado`, exibido quando há link) nem os campos somente leitura `Última verificação`, `Código HTTP`, `Falhas consecutivas` e `Origem do status`. O backend já aceita a marcação manual (`link_situacao` em `app/services/governanca_service.py:1139`), mas a tela não a oferece. Além disso, a marcação manual não altera `link_ok`, que é o que o painel lê (`governanca-dashboard.js:321`), então um link marcado à mão como `Fora do Ar` não aparece nos Cards 1 e 4. O painel deve ler `link_situacao`.

tarefa 107- Campos faltando nos Forms. 1.7 e 1.9.
(a) Marco de Governança (`campos/marco-de-governanca.js`): faltam `Vínculos (IES / Tema / Projeto / Reunião)` e `Liberação de Recursos Suspensa?`, que já existem no model (`app/models/governanca.py:270-278`). Também faltam `Protocolo SEI` e `Justificativa de Não Execução (< 80%)`. `Cumprimento de Metas (%)` é somente leitura, mas a 3.7.1 o exige na Avaliação Intermediária e na Final.
(b) Documentos (`campos/documento.js`): faltam o `Protocolo SEI`, o escopo `Tema Estratégico` e as etapas `Execução` e `Prestação de contas`. O status não tem `Vencido`, e o arquivo não passa a ser obrigatório quando o status é `enviado`.

tarefa 108- Forms. 3.2 e 4.2.
(a) No Form. 3.2 (Disciplina em Língua Estrangeira, `dimensoes-taxonomia.js:1090`) falta o campo `Qual idioma`, texto de até 64 caracteres, obrigatório quando o idioma for `Outro idioma`.
(b) O Form. 4.2 (Estrangeiros Presentes, `:1226`) ainda oferece `Mobilidade formal (Dimensão 5)` em `Tipo de vínculo`, além do *checkbox* `is_mobilidade_formal`, e `criar_presenca` (`app/services/casa_service.py:405`) aceita esses valores. A 3.7.4 bloqueia esse vínculo no cadastro manual da D4: essas linhas vêm só da Dimensão 5 e aparecem na aba em modo somente leitura. Retirar a opção e o *checkbox* do formulário, recusar no backend e não permitir editar nem excluir essas linhas na aba `Estrangeiros`.

tarefa 109- O Form. 5.4 (ficha completa da bolsa) não tem tela. `colecao=bolsas` abre o módulo de indicação (`public/assets/js/pedidos/bolsa-novo.js`, Form. 9.4). A aba `Afastamentos` usa o mesmo endpoint `/bolsas` (`public/assets/js/ui/form-cadastro.js:1015`) com o formulário simplificado da 5.3. Por isso, a definição `campos/bolsa-de-mobilidade.js` nunca é usada, e não há onde editar os campos financeiros (mensalidade, auxílios, seguro, dependentes, alto custo, câmbio, valor total), o fracionamento e a duração acumulada, o retorno e o interstício (`data_retorno_brasil`, `situacao_retorno`, só para `OUT`) nem a licença parental. Criar a ficha de execução da bolsa, aberta pela aba de Mobilidade quando a bolsa vem do Form. 9.4 (`origem_registro = SISTEMA_PEDIDOS`), e manter o Form. 5.3 só para concessões de outras fontes, como a 3.7.5 prevê.

tarefa 110- O Form. 9.6 (Despesa) ainda exige marcar à mão as 22 caixas de vedação (`vedacoes_verificadas` obrigatório em `public/assets/js/dados/campos/despesa.js` e `validar_checklist_vedacoes` em `app/schemas/orcamento.py:646`, que recusa a despesa se faltar qualquer item de `_VEDACOES_MANUAL_22`). A 3.7.9 troca o checklist por validação automática: pela `Subrubrica Oficial`, pelo CPF/CNPJ do favorecido frente a vínculo ativo e parentesco e pelos tetos do Cartão BB. Ao usuário fica uma **declaração única de ciência** das vedações do Edital (13.5) e do Manual AUXPE, com os itens III e IV separados. Substituir o checklist por esse booleano e manter as travas objetivas que já existem.

tarefa 111- Faltam campos e telas nos Forms. 9.2, 9.3 e 9.4.
(a) A Cota de Bolsa (Form. 9.2) tem API (`/api/orcamento/{rede}/bolsas-cotas`, `app/routers/orcamento.py:357`) e definição (`campos/cota-de-bolsa.js`), mas nenhuma tela leva ao cadastro. O painel de Mobilidade só lê as cotas. A definição também não tem a `Duração` com unidade dinâmica (dias de 15 a 90 para Capacitação de Curta Duração; meses com passo 0,5 nas demais), nem a gravação canônica em dias e em fração de mensalidade usada no abatimento.
(b) No Form. 9.3 (`public/assets/js/pedidos/pedido-novo.js`) falta o `PPG vinculado` opcional, que alimenta a visão `Por PPG` (tarefa 99).
(c) No Form. 9.4 (`public/assets/js/pedidos/bolsa-novo.js`) falta a `Instância de alocação da cota` (`Comitê Gestor`/`Tema`/`Projeto`), com `Tema` e `Projeto` condicionais a ela. Hoje o tema é sempre obrigatório, inclusive para cota do Comitê Gestor.

tarefa 112- O Form. 9.9 (Meus dados, `public/assets/js/controllers/meus-dados.js`) não tem `Nível do curso` (obrigatório quando `Categoria = Pós-graduando`; veja a tarefa 75). Também faltam os **documentos pré e pós-chegada**: cartas de anuência, comprovante de chegada, apólice de seguro-saúde (até 30 dias da chegada), comprovante de matrícula e comprovante de retorno / certidão de movimentos migratórios. Nem Meus dados nem Minhas bolsas têm onde enviá-los, embora o prazo de 30 dias apareça em Minhas bolsas e no status `Pendente seguro-saúde`.

tarefa 113- O Form. 10.6 (Termo de Adesão / Outorga) na Estrutura da Rede (`public/assets/js/controllers/configuracoes.js:1375`) pede só `tipo`, `parte_id`, `data_assinatura` e `arquivo_id`. Falta a `Data de envio à CAPES`, obrigatória quando o tipo é `Termo de Outorga da Rede (Comitê Gestor)`. Pela 3.7.10, o marco base dos prazos da Rede (ex.: Ata inicial em 60 dias) conta da assinatura **e envio** desse termo. O campo `data_envio_capes` já existe em `campos/termo.js`.
