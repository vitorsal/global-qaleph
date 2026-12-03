Leia este arquivo e execute as rodadas de qualidade abaixo, nesta ordem. Esta rodada **não corrige nada** — só diagnostica. Cada achado relevante deve ser registrado como uma **nova tarefa pequena** em `docs/specs/ajustes.md`, numerada em sequência a partir da `tarefa 01` (confira o maior número já usado em `docs/specs/ajustes.md` e em `docs/specs/historico_ajustes.md` antes de começar, pois novas rodadas de `testes.md` e ciclos anteriores podem já ter avançado a numeração), sob um cabeçalho `## Qualidade de código, segurança e performance (QA automatizada)` ao final do arquivo (crie o cabeçalho se ainda não existir).

Formato de cada tarefa nova — igual ao resto do arquivo, **sem** o prefixo `[CONCLUÍDA ...]` (ela nasce pendente):

```
tarefa 45- Descrição objetiva do problema, com `arquivo:linha` e a ferramenta/regra que achou (ex.: SonarQube — python:S1192; mypy — arg-type; ZAP — 10202; Lighthouse — color-contrast). Inclua o trecho ou condição que reproduz o problema.
```

Regras para não virar ruído:
- Uma tarefa por causa raiz, não por ocorrência. Se a mesma regra bate em 40 linhas do mesmo arquivo por um padrão repetido, é **uma** tarefa citando o arquivo e um exemplo de linha, não 40.
- Ignore achados em `app/db/migrations/*`, `node_modules/`, `public/assets/js/i18n/*.js` (dicionários gerados) e qualquer coisa dentro de `tests/`.
- Antes de criar uma tarefa, confira se já não existe uma equivalente (pendente ou `[BLOQUEADA]` em `ajustes.md`, ou concluída em `historico_ajustes.md`) — não duplique.
- Classifique por severidade real (consegue travar produção, vazar dado, quebrar tela) antes de severidade reportada pela ferramenta — uma Vulnerability "High" do Sonar em código morto não é prioridade; um "Medium" do ZAP que expõe PII é.
- Numa execução aberta (sem contexto conversacional) pergunte ao usuário, antes de rodar, se o ambiente de testes (`docker compose`) já está de pé e com dados de seed — Playwright, ZAP e Lighthouse exigem a aplicação rodando em `http://localhost:80`.

---

## 0. Preparação

```bash
docker compose up -d --build
docker compose ps        # confirme db, app, proxy saudáveis
docker compose exec app alembic upgrade head   # garante o schema atualizado, inclusive as migrations novas das tarefas 1-44
```

Garanta que existe ao menos uma rede de teste com dados (seed) e um usuário de cada papel relevante (`comite_gestor`, `coord_tema`, `representante_programa`, `beneficiario`) — vários dos achados de ZAP/Playwright/Lighthouse dependem de sessão autenticada.

---

## 1. mypy (tipagem estática — Python)

A configuração está em `[tool.mypy]` no `pyproject.toml`. Como `app/` não tem `__init__.py`, ela
usa `explicit_package_bases = true` e `mypy_path = "."`; sem isso, rodar em mais de um arquivo
falha com "Source file found twice under different module names".

Rode escopado primeiro — o projeto não tem anotações de tipo hoje, então um `mypy app` completo afoga a rodada em ruído de "missing type hints" sem nenhum valor. Rode primeiro só nos arquivos tocados nas últimas sessões (ajuste a lista se o diff mudou):

```bash
docker compose exec app mypy app/services/backup_service.py app/services/email_templates.py \
     app/services/relatorios_service.py app/services/membros_service.py \
     app/services/beneficiarios_service.py app/services/governanca_service.py \
     app/tasks/coletores/comunicacao_link.py app/tasks/scheduler.py \
     app/schemas/governanca.py app/models/governanca.py
```

Depois, para ter o terreno completo (sem necessariamente abrir tarefa pra tudo): `docker compose exec app mypy app` e guarde o total de erros atual como referência numa nota no topo da seção (ex.: "baseline: 180 erros em `mypy app`") — isso serve para medir se rodadas futuras estão piorando ou melhorando, sem exigir zerar de uma vez.

**O que virar tarefa:** erros de tipo que apontam um bug real (`arg-type`, `return-value`, `union-attr` em código que de fato pode receber `None`), não o `warn_unused_ignores` nem `no-untyped-def` genérico espalhado pelo legado.

---

## 2. import-linter (fronteiras de arquitetura — Python)

A configuração fica em `[tool.importlinter]` no `pyproject.toml` (montado no container). Contratos:

- `camadas` (layers): `app.tasks.worker` → `app.tasks.scheduler` →
  `app.routers | app.tasks.cron | app.tasks.monitoring` → `app.services` →
  `app.tasks.lib : app.tasks.coletores` → `app.models` → `app.schemas` → `app.core`.
  `|` separa irmãs independentes; `:` irmãs que podem se importar.
- `core-independente` (forbidden): `app.core` não importa `app.routers`, `app.services` nem
  `app.models`.

Rode:

```bash
docker compose exec app lint-imports
```

**O que virar tarefa:** cada contrato violado, citando o import exato (`arquivo:linha`) que pula a camada — ex. um router importando um `Model` do SQLAlchemy direto em vez de passar pelo `service` correspondente.

---

## 2b. jscpd (detecção de código e estilos duplicados — JS, CSS, HTML e Python)

Verifica blocos repetidos em `app/`, `public/assets/js/` e `public/assets/css/` (excluindo `migrations/`, `i18n/` e `node_modules/`) e salva o relatório JSON em `reports/jscpd/`:

```bash
npm run test:duplicacao
```

Inspecione também `reports/jscpd/jscpd-report.json` quando houver muitos clones reportados no console.

**O que virar tarefa:** **uma única tarefa por causa raiz** (`tarefa <N>- [UX]` para JS/CSS/HTML ou `tarefa <N>- [BE]` para Python) apenas para duplicações relevantes e refatoráveis — ex. funções utilitárias repetidas em múltiplos controllers `.js` (formatação, máscaras, modais, filtros), regras CSS idênticas espalhadas em múltiplos stylesheets que deveriam estar em `public/assets/css/style-global.css` / `componentes-globais.css`, ou lógica repetida entre services/routers. Ignore arquivos de terceiros (`public/assets/js/vendor/**`) e arquivos gerados (`listas.js`, `cadastro-campos.js`).

---

## 3. SonarQube Community (self-hosted, gratuito) + sonar-scanner

SonarCloud é gratuito só para repositório público; este é privado, então use o SonarQube Community local via Docker (não exige licença).

> **Regra de memória:** antes de subir o SonarQube, pare **todos** os containers do compose (`docker compose stop` — nunca `down -v`). Ele consome ~4-5 GB de RAM e o WSL tem ~7 GB. Use os alvos do Makefile, que aplicam a regra: `make sonar-up` (para a stack e sobe o SonarQube), `make sonar-scan SONAR_TOKEN=<token>` (recusa rodar com a stack de pé) e `make sonar-down` (para o SonarQube e religa a stack). Por isso, faça esta seção isolada das seções 5–7, que precisam da stack de pé, e termine com `make sonar-down`. Os comandos manuais abaixo ficam como referência do que os alvos fazem.

```bash
docker run -d --name sonarqube -p 9000:9000 sonarqube:community
# aguarde subir (http://localhost:9000, login padrão admin/admin, troque a senha)
# crie um projeto manual com a chave "qaleph-global" e gere um token de análise
```

Crie `config/sonar-project.properties` (se ainda não existir):

```properties
sonar.projectKey=qaleph-global
sonar.projectBaseDir=.
sonar.sources=app,public/assets/js
sonar.exclusions=app/db/migrations/**,public/assets/js/i18n/**,node_modules/**,tests/**
sonar.python.version=3.12
sonar.sourceEncoding=UTF-8
sonar.working.directory=reports/.scannerwork
```

Rode o scanner (container oficial, sem instalar nada localmente):

```bash
docker run --rm --network host \
  -e SONAR_HOST_URL="http://localhost:9000" \
  -e SONAR_TOKEN="<token gerado no passo anterior>" \
  -v "$(pwd):/usr/src" \
  sonarsource/sonar-scanner-cli -Dproject.settings=config/sonar-project.properties
```

Veja os achados em `http://localhost:9000/dashboard?id=qaleph-global`, filtrando por **New Code** (código novo desde a última análise) primeiro, depois pelo total.

**O que virar tarefa:** Bugs e Vulnerabilities com severidade Blocker/Critical sempre; Major só se for um padrão real (não estilo); Code Smells só os de alta complexidade/duplicação concentrada, não cosmético.

---

## 4. SonarLint

SonarLint não tem modo de execução em lote — é um plugin de IDE (VS Code/JetBrains), então esta rodada não gera achados por si: ele reusa exatamente o motor e as regras do SonarQube do item 3 quando conectado em **Connected Mode** ao servidor local (`http://localhost:9000`, mesmo projeto `qaleph-global`). Instale o plugin, conecte, e use como feedback em tempo real ao editar — não crie tarefas separadas daqui, os achados equivalentes já saem do item 3.

---

## 5. Playwright (E2E)

Já configurado no repositório (`config/playwright.config.ts`, `tests/e2e/`). Com o ambiente de pé (seção 0):

```bash
npx playwright install --with-deps   # só na primeira vez
npm run test:e2e
```

A suíte atual (`sistema_completo.spec.ts`, `i18n.spec.ts`) não cobre as telas novas/alteradas nas últimas sessões. Antes de só rodar e reportar falha, adicione specs mínimos de fumaça para o que não tem cobertura nenhuma hoje:
- `/{rede}/minhas-bolsas/` carrega sem erro de console, mostra a seção de concessão (ou o estado vazio) e abre o modal de ocorrência.
- A 4ª aba `Repasses & Execução` em `/{rede}/orcamento/` abre e renderiza as 3 seções (repasses, cartão, despesas) sem lançar exceção JS.
- `/{rede}/beneficiarios/` com o filtro `filtro-ppg` aplicado reduz a lista corretamente.
- `/{rede}/estrutura/` aba "Governança e comitês" mostra o painel de paridade e o de composição regional sem erro, mesmo sem dados.

Esses specs usam sessão real por papel e são **pulados em silêncio** sem `E2E_SESSOES`. Gere as sessões antes (uma por papel, via login-admin + `/api/auth/dev-simular-papel`; o arquivo fica em `.auth/`, ignorado pelo git):

```bash
npm run test:e2e:sessoes        # = python3 scripts/qa/gerar_sessoes_e2e.py (rede gaia, 6 papéis)
E2E_SESSOES=.auth/sessoes_e2e.json E2E_REDE=gaia npx playwright test -c config/playwright.config.ts --project=chromium
```

Confira na saída que os testes de `fumaca_telas_novas.spec.ts` **rodaram** (passed/failed), não `skipped`.

Rode com `--project=chromium` primeiro para ciclo rápido; os 3 browsers (`npm run test:e2e`) na rodada final.

**O que virar tarefa:** qualquer teste (novo ou existente) que falhe de forma reprodutível — cite o nome do teste, o seletor/asserção que falhou e o `arquivo:linha` da página/controller provavelmente responsável. Teste flaky (passa ao re-rodar sem mudança) não vira tarefa — ajuste o teste, não o produto.

---

## 6. OWASP ZAP

Já há um script (`npm run test:zap`, baseline) contra `http://localhost:80` sem autenticação. Rode primeiro esse básico:

```bash
npm run test:zap
```

Isso só varre o que é acessível sem login (login, páginas públicas, estáticos). Para cobrir os endpoints que mudaram ou nasceram nas últimas sessões — que exigem sessão —, configure um **Context** autenticado no ZAP (via `-n` com um arquivo de contexto exportado da UI, ou injetando como header fixo o cookie gerado por `python3 scripts/qa/gerar_sessoes_e2e.py --cookie <papel>` — veja a seção 5; ao rodar o container ZAP manualmente, monte `-v "$(pwd)/reports/zap:/zap/wrk:rw"` com `-r zap-report.html` para salvar em `reports/zap/zap-report.html`) e rode contra, no mínimo:
- `POST/PUT /api/{rede}/janelas_indicacao` e `/{id}` (CRUD novo do Formulário 10.10)
- `POST /api/ocorrencias/{rede}` e `GET` (Formulário 9.12)
- `GET/PUT /api/membros/{rede}/meus-dados`
- `PUT /api/governanca/{rede}/comunicacao/{id}` com o campo `link_situacao` (marcação manual — checar que só papéis de gestão conseguem setar)
- `GET /api/governanca/{rede}/comites/paridade`

**O que virar tarefa:** alertas Medium/High reais (IDOR, falta de autorização por papel, injeção, exposição de dado sensível). Alertas Low de header (CSP, X-Content-Type-Options) só se não existir nenhuma tarefa cobrindo isso ainda — agrupe todos os headers faltantes numa única tarefa, não uma por header.

---

## 7. Lighthouse

Já há script (`npm run test:lighthouse`) mas só mede a página pública em `http://localhost:80` (login). Lighthouse não autentica por padrão — para medir páginas internas, reaproveite uma sessão já logada:

```bash
# Cookie de sessão gerado pelo script da seção 5 (npm run test:e2e:sessoes antes, se .auth/ não existir).
mkdir -p reports/lighthouse
COOKIE=$(python3 scripts/qa/gerar_sessoes_e2e.py --cookie comite_gestor)
CHROME_PATH=$(node -e "console.log(require('playwright').chromium.executablePath())") \
npx lighthouse "http://localhost:80/<rede>/orcamento/" \
  --output=html --output=json --output-path=reports/lighthouse/lighthouse-report-orcamento \
  --chrome-flags='--headless=new --no-sandbox' \
  --extra-headers="{\"Cookie\":\"$COOKIE\"}"
```

Repita para `/<rede>/beneficiarios/`, `/<rede>/minhas-bolsas/` e `/<rede>/estrutura/` — as páginas tocadas nas últimas sessões — além da página pública de login já cobert pelo script padrão.

**O que virar tarefa:** qualquer categoria (Performance/Accessibility/Best Practices/SEO) abaixo de 80, citando a auditoria específica que puxou a nota pra baixo (não "performance baixa" genérico) — ex. "`color-contrast` falha em `.bn-bolsa-status.expirada` (`beneficiarios.js`) — contraste 2.8:1, mínimo 4.5:1".


## Instruções para agentes

Ao executar este arquivo:

1. **Escreva cada tarefa imediatamente** ao encontrá-la — não acumule para escrever no final.
2. **Verifique o último número** em `docs/specs/ajustes.md` e `docs/specs/historico_ajustes.md` antes de numerar a primeira tarefa nova.
3. **Pare a stack antes do SonarQube** (`docker compose stop`) — ele consome 4-5 GB de RAM.
4. **Siga a ordem das seções** — SonarQube (seção 3) isolado; Playwright/ZAP/Lighthouse (seções 5-7) com a stack de pé.
5. **Pergunte antes de rodar** as seções 5-7 se o ambiente está de pé e com dados de seed.
6. **Uma tarefa por causa raiz** — mesma regra em 40 arquivos = 1 tarefa, não 40.
7. **Não duplique** — verifique se já existe tarefa equivalente em `ajustes.md` ou `historico_ajustes.md` antes de criar.
