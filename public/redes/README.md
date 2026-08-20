# `public/redes/` — as telas do sistema

Esta pasta é o front do Qaleph Global. O Firebase Hosting serve o conteúdo de
`public/` em **https://global.qaleph.com** (a mesma constante que as Cloud
Functions usam para montar link de e-mail — `SITE_URL`, em
[`functions/src/lib/site.ts`](../../functions/src/lib/site.ts)).

Não há build, bundler nem framework. Cada módulo é um `index.html` com um
controlador clássico carregado por `<script defer>`; o que os módulos
compartilham mora em [`assets/`](assets/). O que muda de verdade entre eles é o
que cada um pede ao Firestore.

> Este documento já se apresentou como "ambiente de teste (`/teste`)", "área
> pública, sem login", com "seletor RIUDS / GAIA / UNICLIMA" e coleções `cgt_*`
> planas. Nada disso existe: não há rota `/teste`, o acesso exige vínculo, a
> rede vem do endereço e os dados sempre moram em `redes/{rede}/…`. A nota fica
> porque essas afirmações já voltaram a circular mais de uma vez, e cada uma
> delas manda alguém procurar um endereço ou uma coleção que não existe.

## O endereço

O primeiro segmento do caminho é a **rede**; o segundo é o **módulo**:

```
global.qaleph.com/riuds/painel
global.qaleph.com/gaia/convenios
global.qaleph.com/uniclima/dimensao/mobilidade
```

Não há prefixo `/rede-…`. O que se ganha é a URL que o cliente mostra em
proposta e material impresso; o que se paga é que o primeiro segmento vira um
namespace compartilhado entre nome de cliente e rota do sistema — daí a lista de
slugs reservados em [`assets/rotas.js`](assets/rotas.js), que precisa ser a
mesma de `criarRede.ts`: um slug aceito lá e reservado aqui nasceria uma rede
que ninguém consegue abrir.

Quem traduz esse endereço em arquivo são os **rewrites** de
[`firebase.json`](../../firebase.json): `/*/convenios` aponta para
`/redes/convenios/index.html`. As pastas continuam onde estão — criar uma rede
nova **não mexe em infraestrutura nenhuma**, porque o coringa é o primeiro
segmento.

Quem responde "que rede é esta?" dentro da página é `assets/rotas.js`, que
carrega antes de `nav.js`, `gate.js` e `db.js`. Ele também aceita `?rede=` como
segundo caminho, para o servidor local, onde não há rewrite do Hosting.

### Módulos

Cada linha abaixo tem um rewrite em `firebase.json` e uma pasta aqui.

| endereço | pasta | o que é |
|---|---|---|
| `/{rede}/painel` | `painel/` | painel de acompanhamento; é também o destino do cabeçalho da barra lateral |
| `/{rede}/dimensao/{slug}` | `dimensao/` | uma tela, sete endereços — as dimensões do Anexo III |
| `/{rede}/plano-acao` | `plano-acao/` | temas estratégicos e projetos |
| `/{rede}/orcamento` | `orcamento/` | orçamento e execução |
| `/{rede}/capes-pedidos` | `capes-pedidos/` | pedidos, com fluxo e numeração próprios |
| `/{rede}/relatorios` | `relatorios/` | duas metades, e quase ninguém vê as duas: as peças devidas à CAPES, para quem presta contas, e o dossiê dos próprios pedidos, para quem pede — ver [`RELATORIOS.md`](RELATORIOS.md) |
| `/{rede}/instrumentos` | `instrumentos/` | termos, atas e documentos comprobatórios |
| `/{rede}/configuracoes` | `configuracoes/` | membros da rede, PPGs das IES e dado nominal de beneficiários |
| `/{rede}/dimensoes` | `dimensoes/` | metas e indicadores por dimensão |
| `/{rede}/diagnostico` | `diagnostico/` | diagnóstico e SWOT |
| `/{rede}/convenios` | `convenios/` | convênios internacionais |
| `/{rede}/mobilidade` | `mobilidade/` | mobilidade acadêmica |
| `/{rede}/curriculo-internacional` | `curriculo-internacional/` | disciplinas, cursos e eventos |
| `/{rede}/producao-cientifica` | `producao-cientifica/` | produção intelectual |
| `/{rede}/comunicacao` | `comunicacao/` | comunicação e PPGs |
| `/{rede}/riscos` | `riscos/` | gestão de riscos |
| `/{rede}/beneficiarios` | `beneficiarios/` | pessoas dos projetos |
| `/{rede}/meus-dados` | `meus-dados/` | área do beneficiário — portão próprio, ver abaixo |
| `/plataforma` | `plataforma/` | acima das redes: cria e acompanha as redes clientes |
| `/{rede}` (sem módulo) | `index.html` | porta de entrada: hero, login e encaminhamento |

A **raiz nua** (`/`, sem segmento nenhum) não tem rewrite: o coringa é `/*`, que
casa um segmento, e não existe `public/index.html`. A mesma porta de entrada
responde sem rede no endereço em `/redes/` — `redes` é slug reservado, `rotas.js`
devolve `null`, e a página trata esse caso de propósito, porque é o único lugar
que existe fora de uma rede.

Não existe módulo de Usuários. **Quem gere pessoas é Configurações → Membros**,
pela callable `cadastrarMembro`; a tela, a pasta, o item de menu e o rewrite de
"Usuários" saíram. A tela lia `redes/{rede}/usuarios`, coleção em que nada no
sistema escreve — pessoa mora em `redes/{rede}/membros`.

A coleção de topo `usuarios/` continua existindo como identidade global, gravada
pelo servidor com o Admin SDK. Ao cliente ela é fechada, e **não por uma regra**:
não há um só `match /usuarios` em `firestore.rules`, e o padrão do Firestore é
negar — o mais estreito que existe. Três casos de `escopo.test.ts` guardam isso,
porque `usuarios/{uid}.role` alimenta `isBossOrAdmin()`, que é porta para tudo.
Foi essa mesma ausência que obrigou os avisos do sino a mudar de lugar (adiante).

`assets/` e `hero-globo/` são subpastas de arquivo, não módulos. É por isso que
`rotas.js` as trata à parte ao corrigir links estáticos antigos que ainda
apontam para `/redes/{modulo}/`: esse caminho ainda responde (arquivo estático
vence rewrite), só que sem inquilino — o primeiro segmento vira `redes`, que é
reservado, e a pessoa sai da própria rede no primeiro clique.

### As sete dimensões são uma tela só

`dimensao/` é um arquivo, parametrizado pelo último segmento da URL. Os slugs
válidos são `governanca`, `cooperacao`, `curriculo`, `casa`, `mobilidade`,
`producao` e `setor-nao-academico`; a taxonomia — o que cada uma mede e de que
coleções — está em
[`assets/dimensoes-taxonomia.js`](assets/dimensoes-taxonomia.js).

As sete têm a mesma anatomia: indicadores medidos contra meta, a fatia do
diagnóstico daquela dimensão, e as coleções de domínio. O diagnóstico entra
**dentro** de cada dimensão, e não em tela própria, porque `diagnostico.base` e
`diagnostico.atual` já são `number[7]` — um valor por dimensão. Fatiar por
índice é ler o campo como ele foi desenhado.

O Plano de Ação **não** foi dissolvido nas dimensões: um tema tem ações em
várias dimensões ao mesmo tempo, e diluí-lo perderia o objeto contra o qual se
mede a regra dos 80%.

Uma dimensão recém-aberta tem até cinco lugares por preencher ao mesmo tempo, e
cada um dizia isso por conta própria. Onde a tela deixou de repetir, três
superfícies passaram a responder "o que falta", cada uma na escala em que ela é
útil — e a taxonomia é a mesma nas três, para que não digam coisas diferentes:

| Onde | O que responde | Fonte |
| --- | --- | --- |
| a própria dimensão | o que falta **ali**, em uma linha por bloco | a tela |
| Painel → Pendências de cadastro | quais das sete não têm **nada**, com o caminho | `window.CGT_DIMENSOES` |
| e-mail `lembrarDadosDaRede` | a mesma pergunta, semanal, para quem administra | `functions/src/lib/anexo3.ts`, pinado por teste |

A seção do Painel lê as coleções por `CGT.carregar()`, e portanto **pelo escopo
de quem está olhando**: um Coord. de Tema vê pendência sobre o tema dele. O
e-mail roda com o Admin SDK, sem escopo, e vai para o Comitê Administrativo e o
Comitê Gestor — os dois respondem à mesma pergunta na faixa de cada leitor, que
é o que se quer. O que nenhum dos dois faz é chamar de "falta cadastrar" uma
coleção que a regra negou: `CGT.motivoDe()` separa os dois casos na tela, e no
servidor um erro de leitura conta como "tem registro", porque errar para o lado
de cobrar produziria um e-mail semanal pedindo o que já está lá.

## Quem entra

[`assets/gate.js`](assets/gate.js) roda **antes** do `db.js` em toda página. A
área não é pública: as coleções em `redes/{rede}/*` exigem vínculo, e escopo por
tema ou projeto só existe se o sistema souber quem é a pessoa.

Dois caminhos de entrada, os dois do Firebase Auth:

- **Google**, para quem tem conta Google;
- **link por e-mail**, para quem não tem — que é boa parte dos membros das IES
  associadas. Sem esse caminho, metade da rede fica de fora.

O link volta para a **mesma** página e sai da barra de endereço depois de usado:
a URL de retorno *é* a credencial, e ela não deve ficar no histórico nem viajar
num compartilhamento.

> O login por link precisa estar habilitado no console do Firebase
> (Authentication → Sign-in method → Email/Password → **Email link**). O gate
> detecta quando está desligado e diz isso, em vez de falhar em silêncio.

O gate resolve o vínculo lendo **duas** coisas de uma vez: `redes/{rede}/membros/{uid}`
(quem é a pessoa, de que IES, com que papel) e `redes/{rede}` (qual IES coordena
a rede). É a comparação entre as duas que decide se ela vê a rede inteira ou só
a própria instituição.

Antes de qualquer login o gate confere se a rede do endereço **existe**. O
rewrite é coringa e serviria o painel para qualquer slug: `/gaia` numa
instalação onde a GAIA nunca foi criada abriria o sistema, consultaria
`redes/gaia/*`, não acharia nada e mostraria todas as telas vazias —
indistinguível de uma rede real recém-criada. Ler **um** documento de rede é
público (`allow get: if true` — a porta de entrada mostra nome, sigla e cores
antes de qualquer login), então dá para responder antes de pedir senha. Listar
a coleção `redes` não é: ela é a carteira de clientes, e `list` é só da
plataforma. Em erro de conexão o gate deixa passar — falha passageira não é
prova de inexistência, e trancar quem tem rede legítima é pior do que deixar
passar um endereço errado.

Seis desfechos, e cada um tem tela própria — nenhum deles é silêncio:

| situação | o que a pessoa vê |
|---|---|
| rede do endereço não existe | "Rede não encontrada", com o slug que ela digitou |
| sem sessão | a caixa de login (Google ou link) |
| entrou, sem vínculo naquela rede | quem cadastra é o Comitê Administrativo da rede, mais "sair e entrar com outra conta" |
| contrato da rede vencido | "Acesso suspenso", dizendo que **nada foi apagado**, e o contato para renovar |
| vínculo desativado | procure o Comitê Administrativo |
| tudo certo | a tela, e o evento `cgt-sessao` com o vínculo resolvido |

A porta de entrada (`index.html`, a mesma em `/{rede}` e em `/redes/`) é o único
arquivo que liga `CGT_GATE_MANUAL`, e nenhuma outra tela do sistema o define:
ali a página monta o hero primeiro e só pede login no clique, porque cobrir a
apresentação com uma caixa de login antes de a pessoa ver onde chegou inverte a
ordem das coisas. Os avisos acima continuam aparecendo sozinhos mesmo assim —
quem já entrou e ainda não passa precisa saber por quê.

Sem rede no endereço não há vínculo a resolver, e o navegador **não pode**
descobrir sozinho de que redes ele é membro: `firestore.rules` só deixa ler
`membros` dentro de uma rede já nomeada. Quem responde é a callable
`minhasRedes`, e é ela que a página de entrada chama para decidir o destino.

`meus-dados/` tem portão **diferente**, de propósito. O bolsista existe no
sistema como registro, não como usuário: não tem vínculo em `membros` e não
coordena nada. A única identidade que carrega é o e-mail em que foi cadastrado,
e é a regra do Firestore que autoriza, comparando o e-mail do token com o do
documento. Nenhuma lista de permissão no cliente — se ele lê, é dele.

### Quando a sessão se fecha sozinha

[`assets/inatividade.js`](assets/inatividade.js) encerra a sessão depois de
**1 hora sem uso**, com aviso 2 minutos antes. O Firebase Auth, sozinho, não
faz isso: a credencial mora no IndexedDB e o token se renova de hora em hora,
então quem entrou uma vez continua entrado até clicar em "Sair" — inclusive no
computador do laboratório e na máquina da secretaria.

Roda nas **20 páginas com sessão**: as 18 telas da rede, a área do beneficiário
e o console da plataforma. Não depende do `gate.js` — fala direto com o SDK —
porque as duas últimas têm portão próprio, e a mais privilegiada de todas é
justamente o console.

Três decisões que não são detalhe:

- **Relógio de parede, não temporizador acumulado.** Existe um carimbo de
  "visto por último" e uma subtração contra `Date.now()`. Um `setInterval` que
  somasse os próprios tiques erraria no caso que mais importa: a máquina
  suspensa devolveria a sessão viva depois de três horas de tampa fechada.
- **O carimbo mora no `localStorage`.** O sistema é multipágina, e uma variável
  de módulo morre a cada clique da barra lateral. Pelo mesmo caminho ele vale
  entre **abas**: quem tem Pedidos numa e Orçamento noutra está usando as duas,
  e a de trás não pode expirar sozinha.
- **O carimbo é apagado quando não há sessão.** É o que separa "navegador
  fechado por três horas com a sessão viva" (o carimbo antigo continua lá, e a
  pessoa é desconectada ao voltar) de "acabou de entrar" (não havia sessão,
  logo não havia carimbo, e ela começa do zero em vez de herdar a hora parada
  de quem usou a máquina antes).

Ao expirar, o sistema sai da sessão **e** sai da tela — nas telas da rede, para
a porta da rede; nas de portão próprio, recarregando. Só encerrar a sessão
deixaria no ar o que já estava pintado: a lista de beneficiários, o pedido
aberto, o nome e o valor. A tela de login seguinte **diz o que houve**
(`CGT_INATIVIDADE.recado()`), em tarja neutra e não vermelha: expirar é o
sistema cumprindo o combinado, e quem volta de uma reunião e encontra a caixa
de login sem explicação não conclui "fiquei parada tempo demais", conclui "o
sistema me derrubou" — e abre chamado.

> Isto é controle de **estação de trabalho desacompanhada**, não fronteira de
> segurança. Roda no navegador, e `firestore.rules` não sabe o que é
> ociosidade: quem tiver o aparelho na mão e o console aberto mantém o token
> vivo. A regra decide o que se lê; isto decide por quanto tempo a tela fica de
> pé. O prazo é um número só, no topo do arquivo.

### Papéis

Quatro, definidos em
[`functions/src/lib/membros.ts`](../../functions/src/lib/membros.ts), mais a
credencial de plataforma, que não é papel de rede e sim uma marca no próprio
token:

| papel | cadastra | alcance |
|---|---|---|
| `plataforma` (custom claim) | cria redes e cadastra em qualquer uma | tudo |
| `comite_administrativo` | cadastra e desativa na sua rede | a rede inteira se for da IES coordenadora — mas a tela **abre na própria IES**, e a rede toda é um seletor na topbar; só a própria IES se for de associada, sem seletor |
| `comite_gestor` | não | a rede inteira |
| `coord_tema` | não | o tema dele, mais o contexto da rede |
| `coord_projeto` | não | o projeto dele, mais o tema, mais o contexto |

O corte por IES não é detalhe: o Comitê Gestor é a instância de governança **da
rede**, com representantes de todas as instituições; o Comitê Administrativo é
**de cada IES**. Dar ao CA de uma associada o conjunto entregaria o orçamento e
a folha das concorrentes.

## Como as telas leem e escrevem

Três portas, e a escolha entre elas não é de estilo.

### Leitura — [`assets/db.js`](assets/db.js)

Exposto como `window.CGT`. Os módulos chamam `CGT.carregar('beneficiarios')` e
recebem os documentos da rede corrente: **nenhum módulo monta caminho de coleção
para listar**, e mudar o layout de leitura é mudar `refColecao()` num arquivo só.

O cabeçalho do próprio `db.js` vai além e diz que ele é o *único* ponto do front
que sabe onde os dados moram. Isso descreve a leitura de coleção pelos módulos, e
só ela: sete outros arquivos montam `redes/{rede}/…` à mão, cada um por um
motivo que o `db.js` não atende.

| arquivo | o que endereça direto | por quê |
|---|---|---|
| `assets/gate.js` | `redes/{rede}` e `.../membros/{uid}` | é ele que produz a sessão de que o `db.js` depende; não pode depender do `db.js` |
| `assets/nav.js` | `.../membros/{uid}/notificacoes` | lê os avisos do sino e marca como lidos |
| `assets/form-cadastro.js` | a coleção que o formulário grava | escrita direta, com `addDoc`/`setDoc` |
| `assets/pedido-novo.js` | `.../pedidos` | pedido tem fluxo e numeração próprios |
| `capes-pedidos/capes-pedidos.js` | `.../pedidos` | idem, do outro lado do fluxo |
| `meus-dados/meus-dados.js` | `.../beneficiarios` e `.../pedidos` | portão próprio: consulta pelo e-mail do token, sem sessão de membro |
| `plataforma/plataforma.js` | `redes` inteira e os `membros` de cada uma | é a tela acima das redes, e só a claim de plataforma lista `redes` |

Quem for mexer no layout precisa desta lista, não da frase do cabeçalho.

O `db.js` também monta o `where` do papel antes de consultar. O motivo é técnico e
vale repetir: **regra do Firestore não filtra consulta** — ela autoriza ou nega
o pedido inteiro. Uma consulta ampla demais não volta aparada, volta negada.
Então quem tem escopo precisa pedir só o que pode, e isso se resolve num lugar
só, em vez de dezoito módulos reimplementando a mesma condição.

São três faixas, espelhando o que `firestore.rules` decide:

| faixa | coleções | quem lê |
|---|---|---|
| **rede** | `redes` `painel` `governanca` `plano_acao` `riscos` `projetos` `gestores` `temas` | todo membro |
| **restrita** | `beneficiarios` `membros` `repasses` | a instância administrativa; a associada só o que é dela |
| **escopo** | o resto | aparada por IES, `tema` ou `projeto_id` |

A faixa **rede** é o contexto sem o qual ninguém trabalha: sem ver o plano de
ação, os temas e a governança o Coord. de Tema nem acharia o próprio tema. A
**restrita** é dado pessoal sensível (LGPD) e o dinheiro do repasse.

Regra do Firestore **não faz join**. Para o Coord. de Tema ler só as bolsas do
tema dele, o tema precisa estar no documento da bolsa — não adianta o sistema
saber chegar lá pelo projeto. Por isso toda coleção de escopo carrega os dois
campos canônicos `tema` e `projeto_id`, e o filtro escolhe a ligação mais
específica que a coleção oferece: convênio é do tema, bolsa é do projeto.

#### Quem coordena abre na própria IES

Quem responde pela rede inteira — o CA da IES coordenadora — **abre estreitado
na própria instituição**, e a rede toda é um passo deliberado: um seletor na
topbar, ao lado da sigla da rede, com "Somente UFG" e "Toda a rede". Só esse
papel tem o seletor; o Comitê Gestor é governança da rede e não de uma IES, e a
plataforma não tem instituição a que estreitar.

O padrão é o recorte estreito porque é o caso comum: quem coordena passa o dia
no próprio orçamento e na própria folha, e abrir com todas as IES somadas obriga
a filtrar toda vez para chegar ao trabalho de sempre — além de pôr o número da
rede na primeira dobra quando quase sempre a pergunta era da casa.

Estreitado, a consulta desce pelo **mesmo** caminho do CA de uma associada,
`where('ies', '==', …)`. Não há segundo caminho de escopo a manter, e
`firestore.rules` não muda: consulta mais estreita que a permissão sempre passa.
A faixa **rede** continua inteira nos dois modos — a maioria desses documentos
nem carrega `ies`, e filtrá-los pela sigla não mostraria "a minha parte",
devolveria zero.

A escolha vive em `sessionStorage`, não em `localStorage`: *abrir* na própria
IES é sobre abrir. Ela vale enquanto se trabalha — ir de Orçamento a
Beneficiários não a desfaz —, e a aba seguinte começa de novo no padrão; em
`localStorage`, um dia em que se olhou a rede toda viraria o padrão permanente
sem ninguém ter pedido. Trocar recarrega a página: cada módulo lê o que precisa
uma vez, na montagem, e não há caminho comum de "recarregue tudo" que valha para
os vinte.

E o seletor não toca em `escopoDeEscrita`. Se o escopo de tela carimbasse `ies`
na criação, a mesma ação gravaria dado diferente conforme a posição de um
seletor, e um lançamento da rede feito com ele esquecido em "somente UFG"
viraria, no banco, um lançamento da UFG.

Ler e escrever deixaram de andar juntos. A faixa de leitura encolheu quando ela
passou a ser aparada por IES; quem pode **criar** um termo de adesão, uma
prestação de contas ou uma ata não mudou por causa disso, e é o que a lista
`ESCRITA_ADMINISTRATIVA` guarda — estreitar visibilidade não deve alargar, de
carona, quem produz as peças administrativas da rede.

Texto vindo do banco passa por `CGT.esc()` antes de entrar em `innerHTML`, e cor
vinda do banco por `CGT.cor()`, que só devolve o que for hex, `rgb()`/`rgba()` ou
nome de cor — qualquer outra coisa vira o padrão, em vez de ser injetada num
atributo `style`. Quem escreve numa coleção é um conjunto diferente de quem lê.

Quando não há o que mostrar, `CGT.motivoDe()` diz por quê. A lista voltava `[]`
em cinco situações e a tela dizia "Sem dados ainda." nas cinco: coleção
realmente vazia (motivo `null`), endereço sem rede, coleção que o papel não
alcança, consulta negada pela regra, e leitura que falhou. Quatro delas não são
ausência de dado, são problema — e a mais cara é a terceira: o coordenador lê
"sem dados" sobre uma coleção cheia e declara à CAPES uma ausência que não
existe.

O motivo também decide o **peso** do aviso, e não só o texto. Os quatro que são
problema mantêm o cartão tracejado, que foi desenhado para parar quem lê; o
quinto — coleção vazia de verdade — virou uma linha discreta. Ele é o curso
normal da implantação: uma dimensão abre com até cinco lugares por preencher, e
cinco cartões seguidos transformam o normal em alarme — alarme repetido deixa de
ser lido justamente nas quatro vezes em que importa. O que o cartão dizia
continua dito pelo cabeçalho do bloco (nome da coleção, contagem em zero, botão
de cadastrar); sobra na linha o que nenhum deles dá, que é o que seria um
registro ali.

E quando a dimensão inteira está por preencher — sem indicador, sem diagnóstico
e sem nenhum bloco, todos com motivo `null` —, a tela diz isso **uma vez**, no
alto, com as duas portas que os blocos vazios levavam cada um por si:
Diagnóstico e Dimensões não estão na barra lateral, e sem esses links o primeiro
passo da implantação só seria alcançável digitando a URL no navegador. Os blocos
abaixo ficam com o cabeçalho e o botão, via `vazioSilencioso` — que cala a linha
do vazio e só ela: coleção negada pela regra ou que falhou ao ler não se cala
por decisão de layout.

### Escrita direta — [`assets/form-cadastro.js`](assets/form-cadastro.js)

A maior parte das coleções não tem formulário próprio. Escrever um à mão para
cada uma seria escrever o mesmo defeito dezenas de vezes, e a descrição de cada
campo — nome, tipo, explicação — já existe: está em
[`assets/cadastro-campos.js`](assets/cadastro-campos.js), que é **gerado** e não
se edita à mão. Ele cobre hoje **30 coleções**, de `orcamento` a `governanca`.

Ficam de fora, e o próprio arquivo diz por quê: campo automatizável (tem API ou
base aberta — digitar à mão criaria divergência com a fonte), campo derivado,
campo `object`/`object[]` que não cabe num `<input>`, e as coleções que têm
porta própria — `membros` e `redes` pela callable, `projetos` dentro do tema no
Plano de Ação, `pedidos` pelo fluxo com numeração.

A escrita aqui vai **direto** ao Firestore, sem callable, e pode: essas coleções
são dado da rede, e a regra já decide quem escreve — papel, faixa e escopo. Sem
`id` cria (`addDoc`, carimbando `criado_em`); com `id` atualiza com `merge`
(`atualizado_em`), e os campos que a pessoa esvaziou vão explicitamente como
`deleteField()` — com merge, não mandar o campo significa "não mexa nele", não
"apague".

Quem chama passa o escopo obtido de `CGT.escopoDeEscrita()`, para que o
documento novo já nasça com o `tema`, o `projeto_id` ou a `ies` que fazem ele
caber no escopo de quem gravou. Do contrário o autor gravaria um registro que
ele mesmo não consegue ler de volta.

Campo booleano vira `<select>` de três estados, e não caixa de marcar: "não
respondido" é diferente de "não", e a checkbox gravaria `false` em todo campo
que a pessoa nem leu — mentira que depois conta como resposta no relatório.

Duas peças acompanham: [`assets/tabela.js`](assets/tabela.js) (tabela de coleção
com busca, cadastro e export) e [`assets/xlsx.js`](assets/xlsx.js) (escritor de
`.xlsx` e `.csv` sem dependência externa — a política de conteúdo bloqueia CDN).

### Servidor — [`assets/callables.js`](assets/callables.js)

O que exige validação transacional ou de identidade não passa pela regra: passa
por Cloud Function. Criar rede e cadastrar membro precisam validar hierarquia,
exigir o documento comprobatório, gravar histórico e disparar o convite, tudo
atomicamente — e regra do Firestore não faz nada disso. É por isso que
`redes/{rede}/membros` tem `allow write: if false`: a única porta é o servidor.

`window.CGT_CALL` expõe `criarRede`, `minhasRedes`, `cadastrarMembro`,
`alterarMembro`, `desativarMembro` e `reenviarConvite`, mais o `chamar` genérico.
Os consumidores são a porta de entrada (`minhasRedes`), `assets/membros-ui.js`
(Configurações → Membros: cadastrar, reenviar convite, desativar) e a tela de
plataforma (`criarRede`, `cadastrarMembro`). `alterarMembro` está publicada e
exposta aqui, e nenhuma tela a chama ainda — trocar o papel de alguém hoje é
desativar e cadastrar de novo. Todas as seis são exportadas em
[`functions/src/index.ts`](../../functions/src/index.ts).

A região é fixada em `us-central1` no `httpsCallable`. **É essa fixação que
define onde as callables têm de ser publicadas** — os gatilhos de Firestore
rodam em `southamerica-east1`, junto do banco, mas mover uma callable para lá
quebraria a chamada deste lado sem que teste nenhum reclamasse.

O erro que volta é traduzido antes de chegar à tela: `permission-denied` cru
manda a pessoa depurar a regra errada; o que ela precisa ler é "só o Comitê
Administrativo desta rede cadastra". `already-exists` é a exceção deliberada —
a mensagem do servidor diz *quem* já existe e com que papel, e trocar isso por
texto fixo deixa quem cadastra sem saber o que fazer a seguir.

### Escrever aqui dispara e-mail

`capes-pedidos/` grava em `redes/{rede}/pedidos`, e é exatamente esse o caminho
do gatilho `notificarPedido`
([`functions/src/notificarPedido.ts`](../../functions/src/notificarPedido.ts)),
que roda em `southamerica-east1` e avisa nos seis momentos do fluxo. Já se
afirmou aqui o contrário — que "nenhuma notificação por e-mail é disparada",
citando um `pedidoNotify.js` que não existe neste repositório. Não é verdade e
nunca foi inofensivo: quem testa o fluxo com endereço real manda e-mail real.

Notificações no sistema são gravadas em
`redes/{rede}/membros/{uid}/notificacoes` e aparecem no **sino** da barra
superior, que o `nav.js` monta ao lado do avatar — e, como ele, nasce escondido
até o gate resolver o vínculo.

Elas moravam em `usuarios/{uid}/notificacoes`, fora da rede, e ninguém nunca viu
uma: sem `match /usuarios`, o Firestore negava a leitura para todo mundo,
inclusive para o dono. Era escrita paga, sem leitor e sem tela. No lugar novo a
regra é do dono e só dele — nem o Comitê Administrativo que enxerga o vínculo
pela hierarquia entra, porque saber que alguém existe na rede não é o mesmo que
ler os avisos dela. Do cliente, a única escrita permitida é marcar como lida
(`lida` e `lida_em`, e mais nada): sem essa lista fechada o dono reescreveria o
título e o link do próprio aviso, e o que o sistema notificou deixaria de ser o
que ele avisou. Criar e apagar são só do servidor.

## Testes das regras

O que protege estas telas não é o `gate.js` — ele é interface. Quem decide é
[`firestore.rules`](../../firestore.rules), e é ele que os testes atacam. Eles
moram em `functions/test/` e rodam contra o emulador, **a partir de
`functions/`** (não existe mais `DAF/functions/capes-global`):

```bash
cd functions
npm run test:escopo:emulator       # o escopo dentro da rede
npm run test:isolamento:emulator   # o isolamento entre redes
npm run test:emulator              # as duas suítes, com storage e auth
```

[`functions/test/escopo.test.ts`](../../functions/test/escopo.test.ts) tem **81
casos** em 15 blocos, com positivo e negativo para cada faixa: o Coord. de Tema
lê a bolsa do próprio tema e não lê a do vizinho, não lê beneficiários nem
repasses, não reetiqueta a bolsa de outro para si nem empurra a própria para
outro tema; o CA de associada vê só a própria IES, inclusive em `membros`;
documento órfão (sem tema e sem projeto) não vira porta dos fundos; quem pede
não aprova; escrita não vira leitura; e ninguém se concede papel escrevendo no
próprio documento.

[`functions/test/isolamento.test.ts`](../../functions/test/isolamento.test.ts)
tem **6 casos**, e cobre a pergunta mais barata de errar: autenticado **sem
vínculo** não lê gestores, temas nem projetos da rede — login não é vínculo. Os
outros três são o contrapositivo, e existem para que o teste não passe por ter
trancado tudo: membro ativo continua lendo as três coleções.

Não há harness de teste de tela neste repositório. Se alguém precisar de um, ele
precisa ser escrito; não existe bateria jsdom para rodar, apesar de o texto
anterior descrever uma.

## O rodapé do produto

A assinatura **Qaleph Tecnologia · global@qaleph.com** é montada por
[`assets/nav.js`](assets/nav.js), no pé da barra lateral. Ela mora ali por dois
motivos:

1. a barra lateral é o único elemento presente em todos os módulos — repetir a
   assinatura em cada `index.html` seria garantir que eles saiam de sincronia;
2. é o **mesmo** par que fecha o rodapé de todo e-mail do produto — "sistema
   CAPES-Global.edu, desenvolvido e administrado pela Qaleph Tecnologia.
   Dúvidas: global@qaleph.com" —, montado por `buildHtml()` em
   [`functions/src/lib/mailer.ts`](../../functions/src/lib/mailer.ts). Quem
   precisa de suporte acha o endereço sem procurar, e acha o mesmo, tenha
   chegado pela tela ou por uma notificação.

O endereço é constante de código, não param do Firebase: `FROM_EMAIL` e
`CONTATO` valem `global@qaleph.com`, e `FROM_NAME` — o nome que aparece no campo
"de" da mensagem, não no rodapé — é `CAPES-Global · Qaleph Tecnologia`. O
próprio `mailer.ts` explica por que não podem ser param: em firebase-functions
7.x o `default` de `defineString` é só o valor sugerido no prompt de deploy, e
sem `.env` o remetente sairia **vazio**. Params ali são três, e só de
credencial: `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`.

O cabeçalho não leva logo institucional nenhuma. As que havia eram gov.br,
CAPES, UFG, PRPG e SRI — as três últimas de **uma** universidade, e cada rede é
de outra. Marca de terceiro no cabeçalho do cliente é erro de fato, não enfeite,
e as duas federais dariam a entender endosso do que a rede escreve ali dentro.
No lugar vai o que o cabeçalho deveria dizer desde o início: em que rede a
pessoa está.

## Onde está o resto

- [`SCHEMA.md`](SCHEMA.md) — campo a campo de cada coleção.
- [`RELATORIOS.md`](RELATORIOS.md) — as peças devidas à CAPES e seus campos.
- [`../../firestore.rules`](../../firestore.rules) — quem pode o quê, de verdade.
