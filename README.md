# Qaleph Global — gestão de internacionalização universitária

Plataforma multi-inquilino que a Qaleph vende para redes e instituições de ensino superior. Cada cliente tem o seu endereço:

```
global.qaleph.com/riuds/painel
global.qaleph.com/gaia/convenios
global.qaleph.com/uniclima/mobilidade
```

Nasceu separada de `pos-ufg.com` / projeto `financeprpg`, onde convivia com o
portal DAF da UFG. Projeto Firebase próprio, repositório próprio, domínio
próprio — dado de cliente comercial não mora no projeto da universidade.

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
  redes/          as telas — 19 módulos, o seletor /plataforma e a porta de entrada
    assets/       rotas.js, gate.js, db.js, nav.js e o resto do que é comum
    hero-globo/   o globo da porta de entrada
  assets/         css/js compartilhados que vieram do portal (21 arquivos)
functions/        Cloud Functions: criarRede, cadastrarMembro, notificações
  ferramentas/    scripts de operação, não vão para o deploy
automacao/        coletores Python (OpenAlex, ROR, PTAX, Sucupira)
```

`public/redes/` e `public/assets/` mantêm esses nomes mesmo sendo redundantes
aqui: todo HTML os referencia por caminho absoluto (`/assets/js/theme.js`,
`/redes/assets/nav.js`), e preservá-los evitou editar 21 arquivos.

## Subir do zero

**1. Projeto Firebase** — `global-qaleph`, criado. Falta garantir o **plano
Blaze** (as Functions exigem) e habilitar Firestore, Storage e Authentication
com Google **e** link por e-mail.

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
set GOOGLE_APPLICATION_CREDENTIALS=C:\caminho\chave.json
cd functions && node ferramentas/bootstrap-plataforma.js voce@qaleph.com
```

Recarregue `/plataforma`: a tela pede um token novo antes de decidir, então a
claim vale já no carregamento seguinte, sem sair e entrar de novo. Sem a
concessão, a tela não explica nada — manda a conta para fora do domínio.

**5. Deploy.**

```
firebase deploy --only firestore:rules,storage:rules
cd functions && npm install && npm run build && cd ..
firebase deploy --only functions,hosting
```

## Rodar local

```
firebase emulators:start
```

O Hosting local não aplica os rewrites do mesmo jeito em todo caso; por isso
`rotas.js` também aceita `?rede=riuds`, que é como abrir um módulo direto em
`/redes/painel/?rede=riuds` sem passar pelo roteamento.

## Testes

```
npm test               # 43 testes, sem emulador (convite, vínculo, prazos, remetente)
npm run test:emulator  # 87 testes de regra contra o emulador (escopo + isolamento)
```

`regras.test.ts` e `tickets-murais.test.ts` não vieram: o primeiro era a matriz
do modelo plano antigo (`usuarios/{uid}.capes_global_vinculos[]`, `atas_cg/`) e
o segundo testava tickets e murais do atendimento da UFG. Nenhum dos dois tinha
`match` correspondente nestas regras, então falhavam com "No matching allow
statements" — a resposta certa do Firestore e a errada para um teste. O que
eles cobriam de útil (`redes/{rede}/projetos`) já está em `escopo.test.ts`.

## Antes de publicar

- [ ] `/plataforma` **não** é engolido pelo coringa de inquilino
- [ ] os 19 módulos abrem em `/riuds/<modulo>` sem 404 de asset no console
- [ ] login Google e link por e-mail funcionam no domínio novo
- [ ] criar rede com slug `plataforma` é recusado
- [ ] um convite chega com link `global.qaleph.com/{slug}/painel`
- [ ] um coletor da automação grava em `redes/{rede}/`

## Lacunas conhecidas

**`automacao/importar_execucao.py` não roda.** Ele carrega
`tarefas/capes_global_sync.py`, `config.py` e `lib/sheets_helper.py` — três
arquivos da automação da UFG que não vieram, e uma planilha que é da UFG.
Ficou no repositório em vez de ser apagado porque a *função* (carga inicial de
execução financeira a partir de planilha) é do produto; o que não serve é a
fonte. Quando um cliente precisar disso, se escreve contra a planilha dele.

**Regras de segurança carregam código morto.** `isBossOrAdmin()` e
`membroLegado()` vieram intactos de [`firestore.rules`](firestore.rules) e leem
`users/` e `usuarios/`, coleções que não existem aqui — avaliam `false` e não
concedem nada. Foram mantidas para não reescrever regra de segurança durante uma
migração. Podar quando o modelo próprio estiver assentado.

**Sem índices compostos.** [`firestore.indexes.json`](firestore.indexes.json)
está vazio: os do projeto antigo eram todos de coleções da UFG. O Firestore
avisa, com link pronto, na primeira consulta que precisar de um.

**A porta de entrada ainda mostra a marca do edital.** O hero desenha o `<h1>`
como imagem — `capes-global-name.svg`, "CAPES global.edu" — e o ícone ao lado.
Não é o `logos: false` que resolve: essa opção cobre só a barra institucional
(gov.br, CAPES, UFG, PRPG, SRI), e essas duas ficam fora dela. Copiei os dois
arquivos para não deixar a tela quebrada, mas a decisão é sua: um cliente fora
do programa CAPES-Global vai abrir o próprio endereço e ver a marca de um
edital do qual não participa. Trocar exige mexer no widget, que hoje não aceita
título em texto.

## O que ficou na UFG

`pos-ufg.com` segue com o portal DAF, o CAPES-Global privado em
`/privado/projetos/capes-global/`, a geração antiga (`/riuds`, `/gaia`,
`/uniclima`) e as coleções `pedidos_capes` e `catalogo_servicos`. Nada disso
depende deste repositório, e este repositório não depende de nada de lá.

Quando este produto estiver populado e validado, o repositório da UFG troca as
22 linhas de rewrite `/rede-*` por um 301 para cá.
