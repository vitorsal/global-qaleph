# Cloud Functions — Qaleph Global

Esta é a única codebase de funções do produto: `firebase.json` declara um só
bloco em `functions` com `codebase: "default"`, e é dele que saem as 38 funções
do sistema. Elas existem para fazer o que regra de Firestore não faz — validar
invariante que depende de somar uma coleção inteira, gravar trilha de auditoria,
mandar e-mail e derivar campo a partir de outro documento.

Projeto Firebase: `global-qaleph`. Banco Firestore em `southamerica-east1`.
Endereço do produto: `https://global.qaleph.com` (constante `SITE_URL` em
`src/lib/site.ts`).

Dado de cliente vive por rede, em `redes/{rede}/{coleção}`: quando uma função
recebe `rede` no payload ou no path do gatilho, é porque o caminho inteiro
depende dela.

Fora dessa árvore ficam poucas coisas, e nenhuma delas é dado de uma rede: a
identidade global em `usuarios/{uid}`, os catálogos compartilhados (`ies`,
`ods`, `politicas_publicas`), a fila da plataforma (`plataforma_fila_receitas`,
`receitas_scraping`) e a coleção `beneficiarios` de raiz, do modelo anterior,
que `onBeneficiarioWrite` ainda mantém coerente — a ficha nova nasce em
`redes/{rede}/beneficiarios`. `usuarios` e `beneficiarios` de raiz não têm
`match` em `firestore.rules`, e o padrão do Firestore é negar: quem lê e escreve
ali é só o servidor.

## As 38 funções

### Callables — 20, em `us-central1`

A região das callables é fixada no `httpsCallable` do front. Mudá-la aqui
quebraria a chamada do outro lado sem que teste nenhum reclamasse.

| Função | O que faz |
| --- | --- |
| `criarRede` | Cria a rede cliente, o seu primeiro `comite_administrativo` e o registro da IES coordenadora em `diagnostico`, num lote atômico (`WriteBatch`). Exclusiva de quem tem a custom claim `plataforma`. |
| `minhasRedes` | Responde de quais redes o chamador participa. Sustenta a porta de entrada em `/`, onde o endereço ainda não diz a rede. |
| `cadastrarMembro` | Cria ou reativa o vínculo em `redes/{rede}/membros`, com documento comprobatório, histórico e convite por e-mail. |
| `alterarMembro` | Troca papel, tema ou projeto do vínculo, registrando o que mudou. |
| `desativarMembro` | Tira o acesso sem apagar o registro. |
| `reenviarConvite` | Reenvia o aviso de cadastro a quem já tem vínculo ativo. Não cria nem altera nada. |
| `hashCpf` | HMAC-SHA-256 do CPF. Devolve o hash e os dois últimos dígitos; o CPF em claro nunca é gravado nem logado. |
| `salvarDiagnostico` | Upsert do diagnóstico de internacionalização de uma IES, com escopo por sigla e trilha de alteração. |
| `salvarDiagnosticoSwot` | SWOT consolidado da rede. |
| `definirMetaDimensao` | Grava a META do indicador do Anexo III. Não toca em `valor`, `origem`, `formula` nem `calculado_em` — esses são do coletor. |
| `gerarCronogramaRelatorios` | Monta, a partir da vigência, o calendário de entregas da rede à CAPES. |
| `registrarEnvioRelatorio` | `pendente` (1ª vez) ou `com_pendencia` (reenvio) → `enviado`. É aqui que a trava das metas é aplicada: entrega que exige percentual e vem abaixo do mínimo (80%, ou o mínimo próprio da entrega) só passa com justificativa fundamentada. |
| `registrarParecerRelatorio` | `enviado` ou `em_analise` → `aprovado`, `com_pendencia` ou `reprovado`. |
| `registrarDevolucaoRelatorio` | Registra devolução de recurso ao erário. Não muda status. |
| `registrarOrcamento` | Dotação por exercício, fonte, nível, rubrica e escopo. |
| `registrarRepasse` | AUXPE/TED recebido: vigência, parcelas, prazo de prestação de contas. |
| `registrarDespesa` | Gasto realizado, com favorecido, comprovante e rubrica. Confere vigência e saldo dentro da transação. |
| `corrigirLancamento` | Corrige um lançamento com motivo, sem apagar o que havia antes. |
| `definirVigencia` | O Comitê Administrativo informa a vigência do edital da própria rede. É callable porque `redes/{rede}` é fechado para todos menos a plataforma, e abrir o documento por duas datas entregaria junto `plano`, `contrato_fim` e `ativa`. |
| `semearGovernanca` | Semeia o registro de governança de 2025 da Dimensão 1 a partir do diagnóstico inicial, um por IES. Idempotente (id `{sigla}-2025`); copia só o que o diagnóstico responde sem ambiguidade, e se recusa a adivinhar o resto. |

Duas coisas que essas callables deliberadamente **não** fazem: `registrarOrcamento`
não escreve `executado` (é derivado, ver `onDespesaEscrita`), e `definirMetaDimensao`
não recalcula indicador — as fórmulas moram no Python da automação, e duplicá-las
em TypeScript é como um número começa a divergir de si mesmo.

Nenhuma callable tem lista fechada de redes. O que autoriza a operação é a
existência do documento `redes/{rede}` mais o papel de quem chama; qualquer rede
criada por `criarRede` opera. (Até a separação do produto, quatro dessas funções
carregavam a whitelist `['riuds','gaia','uniclima']` no código — o que fazia toda
rede nova nascer inerte.)

### Gatilhos de Firestore — 9, em `southamerica-east1`

| Função | Documento observado | O que faz |
| --- | --- | --- |
| `notificarCGNovoCoordTema` | `usuarios/{uid}` | Detecta vínculo `coord_tema` novo ou substituído e avisa CG e CA da rede. Idempotente por `notificado_em`. |
| `onUsuarioVinculosChange` | `usuarios/{uid}` | Recalcula os campos `authz_*` que as rules leem para autorizar sem vários `get()`. |
| `avisarCGdeCoordTema` | `redes/{rede}/membros/{uid}` | O mesmo aviso, para as redes que nasceram no modelo por rede. As duas fontes são disjuntas, então não há aviso em dobro. |
| `onBeneficiarioWrite` | `beneficiarios/{id}` | Reidrata `has_pendencia_orcid` e `has_pendencia_lattes` quando um caminho de escrita esquece de setá-las. |
| `onLinkPpgCadastrado` | `redes/{rede}/comunicacao_ppgs/{ppgId}` | Agrupa os links por domínio e enfileira receita de raspagem para a plataforma — só para domínio que ainda não tem receita. |
| `notificarPedido` | `redes/{rede}/pedidos/{pedidoId}` | Avisa a fila de aprovação nos pontos em que ela precisa agir, não só o solicitante. |
| `fluxoDoPedido` | `redes/{rede}/pedidos/{pedidoId}` | Cria a ficha do beneficiário e, na aprovação, a despesa. O id da despesa é derivado do id do pedido, para reentrega não duplicar dinheiro. |
| `onDespesaEscrita` | `redes/{rede}/despesas/{despesaId}` | Recalcula o `executado` da linha orçamentária somando os lançamentos, dentro de transação. |
| `onChamadoResolvido` | `chamados/{id}` | Avisa por e-mail quem abriu o chamado de suporte quando ele passa a `resolvido`, com a resposta que a triagem tiver escrito. Idempotente por `avisado_em`, que o próprio gatilho limpa quando o chamado reabre. |

O motivo da região está escrito em `src/lib/regiao.ts`: gatilho de documento não
é chamado por ninguém — quem o dispara é o próprio Firestore, via Eventarc, a
partir da região do **banco**. Com o gatilho em `us-central1` cada escrita
atravessava o continente para acordar a função e voltava para ler e gravar. Por
isso a constante se chama `REGIAO_GATILHO`, e não `REGIAO`: ela responde por um
tipo de função só. Se o banco mudar de lugar, é esse valor que acompanha.

### Agendadas — 9, em `us-central1`

O Cloud Scheduler acorda a função onde ela estiver; não há salto a economizar,
então elas ficam fora do `REGIAO_GATILHO`. Todas usam o fuso `America/Sao_Paulo`,
porque prazo de edital se conta no horário de Brasília.

| Função | Agenda | O que faz |
| --- | --- | --- |
| `notificarPrazos` | `0 7 * * *` | Varre prestação de contas, relatórios e vigência de repasse de todas as redes. Um e-mail por pessoa, não por item: resumo nos dias 1, 10 e 20, e fora disso só quando um item cruza um marco (60, 30, 15, 7, 3, 1, 0 dias, e 1, 7, 15, 30 de atraso). |
| `avisarContratoAVencer` | `0 7 * * *` | Avisa o contrato da rede a vencer. Rede sem `contrato_fim` não expira, por decisão. |
| `prazosDaBolsa` | `0 8 * * *` | Os dois prazos do termo de outorga que viram devolução de dinheiro: apólice em 30 dias corridos da chegada, e antecedência de retorno (6 meses no doutorado, 4 no mestrado). |
| `lembrarCadastroIncompleto` | `0 9 * * 1` | Cobra o que falta no vínculo — nome, IES de origem, documento do papel — e para de cobrar quando completa. |
| `lembrarDadosDaRede` | `0 9 * * 3` | Percorre a ordem de implantação e diz onde a rede parou. Só cobra o passo cujo pré-requisito existe. Depois das IES cadastradas, cobra também as dimensões do Anexo III sem nenhum registro. |
| `lembrarBeneficiarioDaFicha` | `0 10 * * 2` | Único aviso que não vai a membro da rede: vai ao próprio beneficiário, até `cadastro_completo` virar true. |
| `resumoDeCadastros` | `0 18 * * 1-5` | Um resumo por dia do que entrou, em vez de um e-mail por registro criado. |
| `marcarPrestacaoPendente` | `30 6 * * *` | Vira para pendente a prestação de contas do pedido cujo prazo venceu. Meia hora antes de `notificarPrazos`, para a varredura de prazos já encontrar o estado do dia. Mora em `fluxoDoPedido.ts`, e não junto das outras: é a data do prazo que a dispara, e a regra dos cinco dias está lá. |
| `cobrarDocumentoMembro` | `0 6 * * *` | Cobra o documento do papel dentro do prazo, SUSPENDE (`ativo: false`) quem passou dele, e devolve o acesso sozinha quando o arquivo chega. Avisa a pessoa e quem a cadastrou. |

Seis das nove agendadas moram em `notificarCadastros.ts`; as outras três são
`notificarPrazos`, `marcarPrestacaoPendente` e `cobrarDocumentoMembro`. São
agendadas e não gatilhos porque olham ESTADO ("o que continua incompleto"), não
evento — gatilho avisaria no instante da escrita, que é justamente quando ainda
não há nada a cobrar.

As duas últimas estavam listadas como GATILHOS no `index.ts` e não apareciam em
tabela nenhuma aqui. A segunda tira acesso de gente: é a última que se quer
procurando no bloco errado quando algo der errado. O cabeçalho daquele arquivo
ainda descreve três: nasceu com `lembrarCadastroIncompleto`, `resumoDeCadastros`
e `prazosDaBolsa`, e as outras três entraram depois sem que a contagem no topo
acompanhasse.

### A taxonomia do Anexo III, dos dois lados

`lembrarDadosDaRede` precisa saber em que coleções mora o registro de cada uma
das sete dimensões, e essa lista já existia no frontend
(`public/redes/assets/dimensoes-taxonomia.js`), que é um `<script>` clássico —
não é módulo nem JSON, e não há como importá-lo daqui sem inventar um passo de
build para sete itens. `src/lib/anexo3.ts` é a cópia reduzida ao que o servidor
usa: número, slug, nome e os blocos.

Duas cópias divergem, e a divergência aqui é silenciosa: um bloco novo só no
frontend faria o aviso deixar de cobrar exatamente o cadastro recém-criado, sem
nada quebrar. Por isso `test/anexo3.test.ts` lê o arquivo do frontend, o executa
num sandbox `vm` com um `window` de mentira e compara item a item — divergir
quebra o build, não a produção.

O `filtro` de bloco existe por causa de `curriculo_internacional`, que guarda
disciplina e curso (Dimensão 3) e evento (Dimensão 4) na mesma coleção. Sem ele,
"a Dimensão 4 tem registro?" responderia sim por causa de uma disciplina.

## Como rodar

Node 22 (`engines` no `package.json`). Os testes usam o `node --test` embutido.

```bash
npm install
npm run build          # tsc -p tsconfig.build.json, saída em lib/
```

Testes que não precisam de emulador:

```bash
npm test               # vinculo, passos, remetente, prazos-bolsa
```

Testes de regras — precisam do emulador do Firestore, do Storage e do Auth, e
portanto de Java instalado:

```bash
npm run test:emulator      # sobe os emuladores e roda escopo + isolamento
npm run test:regras        # os mesmos testes contra um emulador já de pé
```

Há alvos individuais para rodar um arquivo só: `test:vinculo`, `test:passos`,
`test:remetente`, `test:prazos`, `test:escopo`, `test:isolamento`, e as variantes
`test:escopo:emulator` e `test:isolamento:emulator`, que sobem o emulador sozinhas.

## Deploy

```bash
npm run deploy         # firebase deploy --only functions
npm run logs           # firebase functions:log
```

Sem sufixo de codebase: a única é a `default`. O `--only functions:capes-global`
herdado do repositório antigo falha aqui, porque essa codebase não existe neste
`firebase.json`. O `ignore` do mesmo arquivo mantém `test/`, `lib/test/` e
`ferramentas/` fora do pacote enviado.

`firestore.indexes.json` **não** é gerado por este deploy e não está vazio. Além
dos índices compostos de `convenios`, `dimensoes` e `dimensoes_baseline`, ele
carrega o `fieldOverride` de `membros.uid` em `COLLECTION_GROUP` — sem ele a
consulta de `minhasRedes` não roda e a porta de entrada em `/` para de listar as
redes de quem entra. Recriar o arquivo do zero derruba a tela inicial.

## Configuração

Três params, todos `defineString` em `src/lib/mailer.ts`:

| Param | Origem |
| --- | --- |
| `GMAIL_CLIENT_ID` | `functions/.env` |
| `GMAIL_CLIENT_SECRET` | `functions/.env` |
| `GMAIL_REFRESH_TOKEN` | `functions/.env` |

O firebase-tools resolve dotenv **por diretório de source**. Como o
`firebase.json` aponta `source: "functions"`, o arquivo lido é `functions/.env`.
Sem ele o deploy para e pergunta os valores no terminal — e falha em modo não
interativo. O `.env` não é versionado; note que o próprio deploy grava
`functions/.env.<projeto>` com os params resolvidos, e por isso o `.gitignore` da
raiz cobre a família `.env.*` inteira, não só o nome exato.

Fora do `.env`, há um segredo no Secret Manager: `CAPES_GLOBAL_CPF_HMAC_KEY`,
declarado com `defineSecret` e consumido apenas por `hashCpf`.

### O pré-requisito operacional que mata as notificações em silêncio

A conta que gerou o `GMAIL_REFRESH_TOKEN` precisa ter `global@qaleph.com` com
**"Enviar como" verificado** no Gmail (Configurações → Contas e importação →
Enviar e-mail como). Criar `global@qaleph.com` como grupo do Google não basta:
grupo não vira alias de envio sozinho, a verificação é um passo separado.

Sem essa verificação a Gmail API recusa o envio com um 400 genérico. E `sendEmail`
não propaga falha de envio, por desenho — um destinatário com endereço inválido
não pode derrubar o restante do lote. O efeito combinado é o pior modo de falha
possível: **nenhuma notificação do sistema sai, e nada aparece na tela**. Por isso
`sendEmail` reconhece esse erro específico e loga a instrução de conserto em vez
do erro cru, e devolve `boolean` — quem chama sabe se o e-mail saiu. É o que
permite a `cadastrarMembro` e a `reenviarConvite` dizerem a verdade sobre o
convite ter sido entregue, em vez de responderem "ok" para um envio que não
aconteceu.

## O remetente

Todo e-mail sai como **`CAPES-Global · Qaleph Tecnologia <global@qaleph.com>`**, e
o rodapé de todo e-mail diz o mesmo:

> Mensagem automática do sistema CAPES-Global.edu, desenvolvido e administrado
> pela Qaleph Tecnologia. Dúvidas: global@qaleph.com

`FROM_EMAIL` e `FROM_NAME` são **constantes** em `src/lib/mailer.ts`, não params
do Firebase. Não adianta usar `defineString` com `default`: em firebase-functions
7.x o `default` é apenas o valor sugerido no prompt de deploy, não um fallback de
runtime (`StringParam.runtimeValue()` devolve `process.env[nome] || ""`), então
sem `.env` o remetente sairia vazio — e um e-mail sem `From` não é um alerta, é
um silêncio.

Quem assina é a Qaleph, fornecedora do sistema, e não a universidade de nenhuma
das redes: o produto é vendido a redes de várias instituições, e assinar a
notificação com a marca de uma delas diz ao destinatário que a mensagem veio de
uma concorrente dele.

O aviso no sistema — o sino da barra superior — é gravado em
`redes/{rede}/membros/{uid}/notificacoes`, dentro da rede a que ele pertence, e
sai junto com o e-mail.

## Ferramentas

`ferramentas/bootstrap-plataforma.js` concede a custom claim `plataforma: true`,
que é o que destrava `criarRede`, a escrita direta em `redes/{rede}` nas rules e
a tela `/plataforma`. A claim mora no token, não em documento — é justamente por
isso que não se forja do cliente, e é por isso que alguém precisa concedê-la de
fora, uma vez, com o Admin SDK.

```bash
gcloud auth application-default login
node ferramentas/bootstrap-plataforma.js alguem@qaleph.com
node ferramentas/bootstrap-plataforma.js alguem@qaleph.com --remover
node ferramentas/bootstrap-plataforma.js --listar
```

A credencial é o Application Default Credentials, não uma chave de conta de
serviço em `GOOGLE_APPLICATION_CREDENTIALS`: a organização `qaleph.com` bloqueia
a criação dessas chaves (`constraints/iam.disableServiceAccountKeyCreation`), e
com razão — é credencial eterna, que não expira, não se rastreia até uma pessoa e
vaza em repositório. O ADC autentica a pessoa, expira sozinho e se desfaz com
`gcloud auth application-default revoke`.

A pessoa precisa já ter entrado uma vez em `global.qaleph.com` (senão não há uid),
e precisa sair e entrar de novo depois: a claim entra no token na emissão
seguinte, e o token em mãos continua valendo sem ela por até uma hora.

`bootstrap-plataforma.js` é o único arquivo de `ferramentas/` e o único script
desta codebase; os outros scripts do repositório são os coletores Python de
`automacao/`. Não existe `provisionar-rede.js`, `seed-admins-*.js` nem
`migrar-*.ts` — rede nasce por `criarRede`, e pessoa nasce por
`cadastrarMembro`.

## Onde as pessoas são geridas

Em **Configurações → Membros**, pela callable `cadastrarMembro`. Não há módulo
"Usuários" no produto: a tela, a rota e o item de menu foram removidos, porque
gerir pessoas por uma tela paralela à de configuração da rede produzia dois
caminhos para o mesmo vínculo.

A escrita direta em `redes/{rede}/membros` é negada nas rules. Tudo passa pelas
callables porque cadastrar exige, atomicamente, validar hierarquia, garantir a
identidade global em `usuarios/{uid}`, anexar o documento comprobatório e
acrescentar ao histórico — regra de Firestore não faz isso, função faz.

O acesso não é público: `public/redes/assets/gate.js` barra quem não tem vínculo
na rede do endereço, e oferece link mágico por e-mail além do login Google — quem
não tem conta Google entra assim.
