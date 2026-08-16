# CAPES-Global Functions (Onda 1, Entrega 1)

Codebase paralela ao `atendimento`. Hospeda Cloud Functions e modelos do
projeto **CAPES-Global** (governanca dos Coords. de Tema/Projeto, vinculos,
notificacoes ao CG).

## O que ja existe

| Funcao                          | Tipo            | Disparo                       |
| ------------------------------- | --------------- | ----------------------------- |
| `criarCoordTema`                | callable v2     | UI da tela de Cadastro        |
| `notificarCGNovoCoordTema`      | onWrite trigger | usuarios/{uid} (vinculos)     |

## Modelo de dados (Apendice A do prompt)

Documentado em `src/lib/vinculos.ts`. Espelhado no client em
`DAF/public/assets/js/capes-global-vinculos.js`.

`usuarios/{uid}.capes_global_vinculos[]` — mantemos o `role` legado
intocado. `admin_sistema` e implicito quando `role==='admin'`; nao aparece
no array.

## Matriz de responsabilidades (Apendice B)

| Quem                              | Pode (escrita direta)                        |
| --------------------------------- | -------------------------------------------- |
| `role==='admin'` (admin_sistema)  | Tudo em `usuarios` (CG, CA, encerramentos)   |
| CA da IES coordenadora            | Apenas via callable `criarCoordTema`         |
| Outros                            | Sem escrita em `capes_global_vinculos`       |

Regras Firestore bloqueiam mutacao do array para nao-admin — toda criacao
de `coord_tema` passa pela callable, que valida em TS o contexto do ator.

Nota: o admin (`role==='admin'`) tem governanca total em `usuarios/` via
rules, mas NAO tem bypass em `criarProjeto` nem `criarCoordTema` — essas
callables exigem CA da IES coordenadora (ou CT do tema, em `criarProjeto`)
mesmo para o admin.

## Como rodar

### Build + deploy
```bash
cd DAF/functions/capes-global
npm install
npm run build
npm run deploy        # firebase deploy --only functions:capes-global
```

### Testes de regras (emulator)
Veja `test/README.md`.

## Fluxo de primeira carga de usuarios

A decisao operacional do projeto e cadastrar todos os usuarios numa
cadeia humana, NAO em carga massiva. So o seed dos dois admins do
sistema e automatizado.

**Passo 1 — Seed dos dois admins do sistema** (uma unica vez):

Em emulator (vazio):
```bash
cd DAF/functions
npm run build
FIRESTORE_EMULATOR_HOST=localhost:8080 \
  node lib/scripts/seed-admins-capes-global.js \
    --emulator \
    --nome-edimar="Edimar Souza Dantas" \
    --nome-vitor="Vitor Henrique Pereira Salgado"
```

Em producao (os dois docs ja existem em usuarios/, script preserva nome):
```bash
cd DAF/functions
npm run build
GOOGLE_APPLICATION_CREDENTIALS=./serviceAccount.json \
  node lib/scripts/seed-admins-capes-global.js --producao
```

O script e idempotente: re-executar nao duplica vinculos.

**Passo 2 — Comites Gestor e Administrativo das 3 redes (manual).**
Edimar e Vitor logam em `/privado/projetos/capes-global/usuarios/`, clicam "Novo membro
de comite" e cadastram um por um, a partir dos PDFs dos projetos
aprovados pela CAPES em marco de 2026, os membros de CG e CA das tres
redes (RIUDS, GAIA, UNICLIMA).

**Passo 3 — Coord. de Tema (manual, por CA da IES coordenadora).**
- Ana Carolina (UFG) cadastra os Coord. de Tema da GAIA.
- CA da UNIFESP cadastra os Coord. de Tema da RIUDS.
- CA da UFRRJ cadastra os Coord. de Tema da UNICLIMA.

Cada um abre `/privado/projetos/capes-global/usuarios/`, clica "Novo Coord. de Tema"
(botao na cor da rede coordenada), preenche o modal, anexa a ata do CG
(PDF, ate 10 MB). O backend dispara `criarCoordTema` (callable) e o
trigger `notificarCGNovoCoordTema` envia e-mails ao CG.

**Passo 4 — Coord. de Projeto** (Entrega 2 da Onda 1).
Quando a tela de Plano de Acao estiver pronta, cada Coord. de Tema
cadastra seus Coord. de Projeto pelo fluxo proprio. Esta entrega nao
implementa esse passo.

## Migracao em massa (opcional)

`scripts/migrar-capes-global.ts` existe como ferramenta para cenarios
hipoteticos futuros — por exemplo, uma quarta rede que entre com dezenas
de membros vindos de planilha. Para as tres redes atuais NAO e usado.

O script vem com gate explicito: aborta sem a flag `--confirmo-carga-em-massa`.
Antes de usar, revisar o mapeamento `ROLE_TO_PAPEL` e os dados
espelhados de `redes`/`ies` no inicio do arquivo.

## Dependencia compartilhada

Configuracao de e-mail (Gmail OAuth) e reusada do codebase `atendimento`
via Firebase params: `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`,
`GMAIL_REFRESH_TOKEN`, `FROM_EMAIL`, `FROM_NAME`. Esses params sao
globais ao projeto Firebase (compartilhados entre codebases).

## Dividas tecnicas conhecidas

- **Tela de gestao de dados pessoais nao existe.** O DAF ainda nao tem
  tela onde o proprio usuario edite nome/CPF/IES/unidade. O modal
  lookup-first da tela `/privado/projetos/capes-global/usuarios/` mostra a mensagem
  "Para alterar dados pessoais, acesse a tela própria do DAF (em
  construcao)" sem link. Quando essa tela for criada, atualizar a
  string `LABELS.editarDadosPessoais` em `public/privado/projetos/capes-global/usuarios/index.html`
  para apontar pro caminho dela.
- Membros sem conta Google nao conseguem login (so Google SSO esta
  habilitado). Habilitar magic link e PR posterior.
- `rede-config.js` (cliente) e `redes/{slug}` (Firestore) duplicam
  cores/nome de rede. Migrar leitura do cliente para Firestore e PR
  posterior.
- Adicao de vinculo a usuario EXISTENTE via menu da tela ainda nao
  implementada (so pelo modal de novo cadastro).
- `role` default 'comunidade' nos novos cadastros — revisar
  para CG/CA cujo papel mais natural seria 'prpg'.
