# Qaleph Global — gestão de internacionalização universitária

Plataforma multi-inquilino que a Qaleph vende para redes e instituições de ensino superior. Cada cliente tem o seu endereço:

```
global.qaleph.com/riuds/painel
global.qaleph.com/gaia/convenios
global.qaleph.com/uniclima/mobilidade
```

Endereço é `global.qaleph.com/{rede}/{modulo}`, e nada disso é público:
[`gate.js`](public/redes/assets/gate.js) barra quem não tem vínculo na rede do
endereço, antes de a tela montar. **Dado de cliente** segue o mesmo recorte —
`redes/{rede}/{coleção}`, sempre.

Fora da rede só mora o que não é de cliente nenhum: os catálogos da plataforma
(`receitas_scraping`, `plataforma_fila_receitas`, `ies`, `ods` e
`politicas_publicas`, cada um com o seu `match` em
[`firestore.rules`](firestore.rules)) e a identidade global `usuarios/{uid}`, que
`criarRede` e `gerirMembros` mantêm. Nenhum deles guarda dado de cliente, e a
leitura acompanha isso: `plataforma_fila_receitas` só para a plataforma, os
outros para quem está autenticado, e `ies` — catálogo de instituições, que não é
segredo de ninguém — aberto. Uma receita de scraping escrita para um
cliente já serve o próximo — copiá-la para dentro de cada rede seria reescrever o
mesmo conhecimento a cada venda. Uma versão anterior deste README dizia "não há
coleção fora de uma rede"; não é verdade, e a própria seção de lacunas depende de
`usuarios/` existir.

Nasceu separada de `pos-ufg.com` / projeto `financeprpg`, onde convivia com o
portal DAF da UFG. Projeto Firebase próprio (`global-qaleph`), repositório
próprio, domínio próprio — dado de cliente comercial não mora no projeto da
universidade.

## O que mudou em relação à origem

| | Antes (`pos-ufg.com`) | Agora |
|---|---|---|
| Endereço do cliente | `/rede-riuds/painel` | `/riuds/painel` |
| Domínio nos e-mails | `pos-ufg.com` (3 constantes) | `global.qaleph.com` ([`site.ts`](functions/src/lib/site.ts), uma) |
| Resolução do inquilino | 3 cópias da mesma regex | [`rotas.js`](public/redes/assets/rotas.js), uma |
| Banco | compartilhado com a UFG | projeto próprio, **começou vazio** |

O prefixo `rede-` saiu porque declarava que o produto só serve consórcios, e o
mercado de internacionalização é muito maior em instituição única. O preço é
que o primeiro segmento virou namespace compartilhado com as rotas do sistema —
daí a lista de reservados, que existe em **dois lugares que precisam concordar**:
[`public/redes/assets/rotas.js`](public/redes/assets/rotas.js) (avisa) e
[`functions/src/criarRede.ts`](functions/src/criarRede.ts) (decide).

## Estrutura

```
public/
  redes/          as telas — 18 módulos, o seletor /plataforma e a porta de entrada
    assets/       rotas.js, gate.js, db.js, nav.js, callables.js e o resto do comum
    hero-globo/   o globo da porta de entrada
  assets/         css/js/dados compartilhados que vieram do portal (23 arquivos)
functions/        Cloud Functions: criarRede, cadastrarMembro, notificações
  ferramentas/    bootstrap-plataforma.js — operação, `ignore` no firebase.json
automacao/        coletores Python (OpenAlex, ROR, PTAX, Sucupira)
```

`public/redes/` e `public/assets/` mantêm esses nomes mesmo sendo redundantes
aqui: todo HTML os referencia por caminho absoluto (`/assets/js/theme.js`,
`/redes/assets/nav.js`), e preservá-los evitou editar os 20 HTML.

Não existe módulo **Usuários**. Quem administra pessoas é **Configurações →
"Membros da rede"** ([`membros-ui.js`](public/redes/assets/membros-ui.js)), que
chama `cadastrarMembro`, `reenviarConvite` e `desativarMembro` — callables que
conferem o papel de quem chama no servidor. Um segundo lugar para a mesma coisa
é um segundo lugar para divergir.

`alterarMembro` existe no servidor e tem invólucro em
[`callables.js`](public/redes/assets/callables.js), mas **nenhuma tela a chama**:
trocar o papel de alguém hoje é desativar e cadastrar de novo. Fica registrado
porque o caminho curto está pronto e ninguém precisa reescrevê-lo.

## As Cloud Functions

Uma codebase só — `firebase.json` traz `source: "functions"`, `codebase:
"default"`. São **38 funções** exportadas em
[`functions/src/index.ts`](functions/src/index.ts), e elas não moram todas na
mesma região:

| Tipo | Quantas | Região | Quem decide |
|---|---|---|---|
| gatilho de Firestore | 9 | `southamerica-east1` | o banco |
| callable | 20 | `us-central1` | o navegador |
| agendada | 9 | `us-central1` | ninguém — tanto faz |

Eram 42 até o plano de ação deixar de ter callable. `criarProjeto`,
`proporProjeto`, `criarCoordTema` e `aprovarProposta` estavam deployadas e
nenhuma tinha chamador: dependiam de uma subcoleção `temas` que nada criava, e
escreviam em `redes/{rede}/projetos` com uma forma incompatível com a que a
tela grava. Saíram, e o tema e a ação viraram dado comum da rede, aparado por
`firestore.rules` como as outras.

Contar por bloco de `index.ts` já errou aqui, e por isso a tabela acima sai do
decorador de cada função e não do arquivo: `semearGovernanca` é `onCall` e
`cobrarDocumentoMembro` é `onSchedule`, e as duas moravam no bloco dos
gatilhos. `marcarPrestacaoPendente` é `onSchedule` e é exportada junto do
gatilho `fluxoDoPedido`, porque mora no mesmo arquivo — é a regra dos cinco
dias da prestação, e ela pertence ao fluxo do pedido, não a uma varredura à
parte.

Gatilho de documento não é chamado por ninguém: quem dispara é o Firestore, via
Eventarc, a partir da região do **banco**, que aqui é `southamerica-east1`.
Enquanto os gatilhos declaravam `us-central1`, cada escrita atravessava o
continente para acordar a função e voltava para ler e gravar. Por isso a
constante em [`functions/src/lib/regiao.ts`](functions/src/lib/regiao.ts) se
chama `REGIAO_GATILHO`, e não `REGIAO`: ela responde por um tipo de função só.

As callables ficam em `us-central1` porque quem fixa a região delas é o outro
lado: [`callables.js`](public/redes/assets/callables.js) passa `'us-central1'`
para `getFunctions()`. Mudar a região no servidor quebraria a chamada no
navegador sem que teste nenhum reclamasse. As agendadas ficam junto por não
haver salto a economizar — o Cloud Scheduler acorda a função onde ela estiver.

Nenhuma whitelist de rede. As callables conferem se o documento `redes/{rede}`
existe — e é só isso. A lista `['riuds','gaia','uniclima']` que vivia em
algumas delas datava de quando o produto era um edital com três consórcios;
num produto vendido, ela recusaria em silêncio o primeiro cliente novo. Pelo
mesmo motivo o tipo `Rede` deixou de ser união fechada: um tipo que enumera
clientes precisa de recompilação a cada venda.

## Quem envia, quem responde

Todo e-mail sai de **global@qaleph.com**, e é esse o contato do rodapé de cada
mensagem e da barra de [`nav.js`](public/redes/assets/nav.js) — a Qaleph
desenvolveu e administra o sistema. O nome que o destinatário lê é o `FROM_NAME`
de [`functions/src/lib/mailer.ts`](functions/src/lib/mailer.ts), hoje
`CAPES-Global · Qaleph Tecnologia`: quem quiser outro texto troca ali, num lugar
só. Nada assina como UFG, PRPG ou DAF, e
[`remetente.test.ts`](functions/test/remetente.test.ts) reprova se voltar a
assinar — o produto é vendido a redes de várias universidades, e assinar como
uma delas diz ao destinatário que a mensagem veio de uma concorrente.

`FROM_EMAIL` e `FROM_NAME` são **constantes**, não params: em
firebase-functions 7.x o `default` de um `defineString` é só o valor sugerido no
prompt de deploy, não um fallback de runtime — sem `.env` o remetente sairia
vazio. Params mesmo há três, todos de credencial: `GMAIL_CLIENT_ID`,
`GMAIL_CLIENT_SECRET` e `GMAIL_REFRESH_TOKEN`, lidos de `functions/.env`.

A conta que gerou o `GMAIL_REFRESH_TOKEN` precisa ter `global@qaleph.com` com
**"Enviar como" verificado** no Gmail. Criar o endereço como grupo do Google não
basta: grupo não vira alias de envio sozinho, a verificação é um passo separado.
Sem ela a Gmail API recusa **todas** as mensagens de uma vez — é o modo de falha
mais provável logo depois de trocar o remetente, e o mais difícil de reconhecer,
porque a resposta é um 400 genérico.

`sendEmail` não propaga a exceção: um endereço inválido não pode derrubar um
lote de notificações. Mas **devolve `false`**, e quem chama decide.
`reenviarConvite` falha com erro — enviar é a única coisa que essa rotina faz —
e `cadastrarMembro` responde `convite_enviado: false` com um `convite_erro` que
diz onde olhar. Antes o retorno era `void`, e a tela escrevia "convite enviado
para fulano" sem que nada tivesse sido verificado; o convite é o único aviso que
a pessoa tem de que existe uma área dela. Quem envia em lote
(`enviarNotificacao`) continua ignorando o resultado de propósito: ali o certo é
seguir para o próximo destinatário.

Nem todo aviso é e-mail. O sino da barra superior lê
`redes/{rede}/membros/{uid}/notificacoes`, que o servidor escreve pelo Admin SDK.
A regra deixa só o dono ler, e a única escrita permitida ao cliente é marcar como
lida (`lida`, `lida_em`) — nem o CA que enxerga o vínculo pela hierarquia entra
ali: poder saber que você existe na rede não é poder ler o que chegou para você.
Antes isso morava em `usuarios/{uid}/notificacoes`, fora da rede, onde não há um
só `match`: o Firestore negava a leitura para todo mundo, inclusive para o dono.
Era escrita paga sem leitor, e um sino que nunca acendia.

## Subir do zero

**1. Projeto Firebase** — `global-qaleph`, criado. Falta garantir o **plano
Blaze** (as Functions exigem) e habilitar Firestore, Storage e Authentication
com Google **e** link por e-mail. O Firestore fica em **`southamerica-east1`**;
região de banco não se muda depois, e é ela que decide onde os gatilhos rodam —
ver [As Cloud Functions](#as-cloud-functions).

O id do projeto já está em [`.firebaserc`](.firebaserc), e as credenciais do
cliente em
[`public/assets/js/firebase-config.js`](public/assets/js/firebase-config.js) —
o único lugar do frontend com a config do Firebase.

**2. Domínio.** No Console → Hosting → Adicionar domínio personalizado →
`global.qaleph.com`. Ele dá um TXT de verificação e depois dois registros A,
que vão no DNS do `qaleph.com`, no nome `global`. Não mexe no apex nem no `www`.

**3. Authentication → Settings → Authorized domains** → `global.qaleph.com`.
Sem isso o login do Google recusa a origem.

**4. A primeira credencial de plataforma.** Entre uma vez no site com a sua
conta Google (é o login que cria o uid), depois:

```
gcloud auth application-default login
cd functions && node ferramentas/bootstrap-plataforma.js voce@qaleph.com
```

Não use `GOOGLE_APPLICATION_CREDENTIALS` com uma chave `.json`: a organização
`qaleph.com` bloqueia a criação de chave de conta de serviço
(`constraints/iam.disableServiceAccountKeyCreation`), e com razão — é credencial
eterna, que não expira, não se rastreia até uma pessoa e vaza em repositório. O
Application Default Credentials autentica a **pessoa**, o token expira sozinho,
e `gcloud auth application-default revoke` desfaz. O próprio
[`bootstrap-plataforma.js`](functions/ferramentas/bootstrap-plataforma.js)
explica isso no cabeçalho e sabe reconhecer a falta de credencial.

Recarregue `/plataforma`: a tela lê a claim, e se não achar chama
`getIdTokenResult(true)` antes de decidir — a claim vale já no carregamento
seguinte, sem sair e entrar de novo. Sem a concessão, a tela não explica nada:
manda a conta para fora do domínio.

**5. Ligar o gancho de commit.** Uma vez por cópia do repositório:

```
git config core.hooksPath automacao/ganchos
```

`.git/hooks/` não entra no repositório, então um gancho ali protegeria só a
máquina de quem o escreveu. Com `core.hooksPath` apontando para
[`automacao/ganchos/`](automacao/ganchos/), ele viaja com o código.

O que o `pre-commit` faz, e por que cada linha existe:

| passo | por quê |
|---|---|
| regera `ESPECIFICACAO.md` e a inclui no commit | especificação gerada que fica para trás é pior que nenhuma: tem data, tem cara de atual, e descreve o sistema de ontem |
| confere `SCHEMA.md` contra o que o código grava | a referência já ficou nove campos atrás sem ninguém notar |
| roda as 127 provas do servidor | um deploy já saiu com prova falhando porque os comandos foram encadeados com `;` em vez de `&&` |

Ele **recusa** o commit quando algo falha. Não commita, não empurra, não
publica — publicar continua sendo decisão de quem responde pela rede. Para
pular numa emergência, `git commit --no-verify`.

Os três caminhos foram provados: árvore em ordem passa; campo sem
documentação recusa; prova do servidor falhando recusa.

**6. Deploy.**

```
firebase deploy --only firestore:rules,firestore:indexes,storage
cd functions && npm install && npm run build && cd ..
firebase deploy --only functions,hosting
```

`firestore:indexes` não é opcional. Os índices vão no mesmo passo das regras
porque consulta sem índice não falha no deploy — falha na tela do usuário, com
`FAILED_PRECONDITION`, depois que tudo já subiu.

### `storage`, e não `storage:rules`

Esta linha já dizia `storage:rules`, e o alvo **não existe**. Depois dos dois
pontos o Firebase CLI espera um *deploy target* — o apelido de um bucket, para
quem tem mais de um —, e não o nome do artefato. Sem nenhum bucket apelidado de
`rules`, o comando morre em `Could not find rules for the following storage
targets: rules` **antes de publicar qualquer coisa**: as regras do Firestore e
os índices, que vinham na mesma linha, também não sobem.

Custou caro. As regras de `storage.rules` ficaram só no repositório, e o bucket
continuou com o que o Console pôs nele no dia em que o Storage foi habilitado —
que nega tudo. Quem anexava a ata do Comitê Gestor em Configurações recebia
`storage/unauthorized` e não tinha como saber que o arquivo do repositório
estava certo: ele estava, só nunca tinha sido publicado.

Para o bucket padrão, o alvo é `storage`, sem sufixo.

### O arquivo de índices nunca esteve vazio

Uma versão anterior deste README dizia que
[`firestore.indexes.json`](firestore.indexes.json) estava vazio e que o
Firestore avisaria com link pronto quando faltasse algum. Era falso, e do jeito
perigoso: quem acreditasse recriaria o arquivo do zero e derrubaria a porta de
entrada em `/`. O arquivo tem duas partes, e as duas são carregáveis:

- `indexes` — seis índices compostos: `convenios`, `dimensoes` e
  `dimensoes_baseline`, cada um por `[ies, ordem]` e por `[tema, ordem]`. Saem
  de [`db.js`](public/redes/assets/db.js): quem tem escopo pede só o que pode
  ler, porque regra do Firestore não filtra consulta. Então a leitura leva
  `where('ies'|'tema', '==', …)` junto com o `orderBy('ordem')` da tela — e
  igualdade em um campo com ordenação em outro é exatamente o caso que exige
  índice composto.
- `fieldOverrides` — `membros.uid` com escopo `COLLECTION_GROUP`. Sem ele a
  consulta `collectionGroup('membros').where('uid','==',uid)` de
  [`minhasRedes`](functions/src/minhasRedes.ts) volta `FAILED_PRECONDITION`, e
  `/` para de listar as redes de quem acabou de entrar — sem nenhuma tela
  quebrada para denunciar o motivo.

Acrescente, não substitua.

## Rodar local

```
firebase emulators:start
```

O Hosting local não aplica os rewrites do mesmo jeito em todo caso; por isso
`rotas.js` também aceita `?rede=riuds`, que é como abrir um módulo direto em
`/redes/painel/?rede=riuds` sem passar pelo roteamento.

## Testes

Os dois rodam de dentro de `functions/` — não há `package.json` na raiz.

```
cd functions
npm test               # 43 testes, sem emulador (vínculo, passos, remetente, prazos)
npm run test:emulator  # 135 provas de regra contra o emulador
                       # (escopo, isolamento, chamados, contador, quem decide o pedido)
```

`regras.test.ts` e `tickets-murais.test.ts` não vieram: o primeiro era a matriz
do modelo plano antigo (`usuarios/{uid}.capes_global_vinculos[]`, `atas_cg/`) e
o segundo testava tickets e murais do atendimento da UFG. Nenhum dos dois tinha
`match` correspondente nestas regras, então falhavam com "No matching allow
statements" — a resposta certa do Firestore e a errada para um teste. O que
eles cobriam de útil (`redes/{rede}/projetos`) já está em `escopo.test.ts`.

## Antes de publicar

- [ ] `/plataforma` **não** é engolido pelo coringa de inquilino
- [ ] os 18 módulos abrem em `/riuds/<modulo>` sem 404 de asset no console —
      `dimensao` é o único que exige o segundo segmento
      (`/riuds/dimensao/governanca`); o rewrite dele é `/*/dimensao/**`, e
      sozinho ele cai no coringa e serve o painel, sem erro nenhum na tela
- [ ] quem não tem vínculo na rede do endereço é barrado pelo `gate.js`
- [ ] login Google e link por e-mail funcionam no domínio novo
- [ ] criar rede com slug `plataforma` é recusado
- [ ] uma rede recém-criada, de nome qualquer, abre e aceita cadastro
- [ ] `/` lista as redes de quem entra (é o índice `membros.uid` respondendo)
- [ ] um convite chega de `global@qaleph.com` com link
      `global.qaleph.com/{slug}/painel`
- [ ] um coletor da automação grava em `redes/{rede}/`

## Lacunas conhecidas

**`automacao/importar_execucao.py` não roda.** Ele carrega
`tarefas/capes_global_sync.py`, `config.py` e `lib/sheets_helper.py` — três
arquivos da automação da UFG que não vieram, e uma planilha que é da UFG.
Ficou no repositório em vez de ser apagado porque a *função* (carga inicial de
execução financeira a partir de planilha) é do produto; o que não serve é a
fonte. Quando um cliente precisar disso, se escreve contra a planilha dele.

**As regras carregam um caminho legado que ainda está vivo.**
[`firestore.rules`](firestore.rules) traz `isBossOrAdmin()` e `membroLegado()`
intactos da origem. Os dois lados são diferentes, e o README dizia antes que
ambos liam coleções inexistentes — metade disso é falso, e a metade falsa é a
que concede acesso:

- `users/` de fato não existe aqui (era do atendimento da UFG). Nada neste
  repositório escreve nessa coleção, então esse ramo avalia `false`.
- `usuarios/` **existe**. [`criarRede`](functions/src/criarRede.ts) e
  [`gerirMembros`](functions/src/gerirMembros.ts) gravam `usuarios/{uid}` como
  identidade global, e o gatilho
  [`onUsuarioVinculosChange`](functions/src/onUsuarioVinculosChange.ts), que
  está no ar, deriva e escreve nesse mesmo documento o campo
  `authz_redes_ca_cg[]` — que é exatamente o que `membroLegado()` confere.

Hoje o array sai vazio, porque nada aqui grava `capes_global_vinculos[]`, a
fonte de onde ele é derivado. Então o efeito prático é o mesmo de código morto —
mas a causa não é, e a diferença importa: qualquer coisa que volte a popular
`capes_global_vinculos[]` passa a conceder acesso de rede por esse caminho, sem
passar por `redes/{rede}/membros`. `minhasRedes` já lê o campo de propósito, para
não sumir da porta de entrada com um CA que só existe no modelo legado. Podar
exige apagar as duas pontas juntas.

O comentário no alto do próprio `firestore.rules` ainda repete o diagnóstico
errado — diz que as duas funções leem coleções que "não existem aqui". Quem for
podar começa por corrigi-lo, senão o próximo leitor conclui de novo que não há
nada a fazer.

**A porta de entrada ainda mostra a marca do edital.** O hero desenha o `<h1>`
como imagem — `capes-global-name.svg`, "CAPES global.edu" — e o ícone ao lado.
Não é o `logos: false` que resolve: essa opção cobre só a barra institucional
(gov.br, CAPES, UFG, PRPG, SRI), e essas duas ficam fora dela — moram no
`hgo-content`, junto do texto. Os dois arquivos vieram para não deixar a tela
quebrada, e a decisão de trocá-los é de produto: um cliente fora
do programa CAPES-Global vai abrir o próprio endereço e ver a marca de um
edital do qual não participa. Trocar exige mexer no widget, que hoje não aceita
título em texto.

## O que ficou na UFG

`pos-ufg.com` segue com o portal DAF, o CAPES-Global privado em
`/privado/projetos/capes-global/`, a geração antiga (`/riuds`, `/gaia`,
`/uniclima`) e as coleções `pedidos_capes` e `catalogo_servicos` — o que de fato
resta lá se confere lá, não daqui. O que se confere daqui é a independência: nada
neste repositório lê aquele banco nem aponta para aquele domínio, e
`remetente.test.ts` reprova o rodapé que voltar a apontar para `financeprpg`.

Quando este produto estiver populado e validado, o repositório da UFG troca os
rewrites `/rede-*` por um 301 para cá. Quantos são se confere lá, não aqui — o
número não é verificável deste lado, e documento não deve afirmar o que não
alcança.

---

**Qaleph Tecnologia** — desenvolve e administra o sistema.
Contato: [global@qaleph.com](mailto:global@qaleph.com) · https://global.qaleph.com
