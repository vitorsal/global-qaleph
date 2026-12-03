# Qaleph Global — Contexto para Agentes de IA

Sistema de gestão e monitoramento de redes (CAPES-Global.edu). Multi-rede: isolamento por
`rede_id` em tabelas compartilhadas (ver `.agents/regras/MULTI-REDE.md`).

## Stack

- **Backend**: Python 3.12, FastAPI, SQLAlchemy 2, Alembic, Pydantic v2 (container `qaleph_app`)
- **Banco**: PostgreSQL 17 (container `qaleph_postgres`)
- **Worker**: APScheduler + fila no PostgreSQL (container `qaleph_coletores`, `python -m app.tasks.worker`)
- **Proxy / frontend estático**: Nginx (container `qaleph_nginx`, porta 80) servindo `public/`
- **Frontend**: HTML + JS puro em `public/` (controllers em `public/assets/js/controllers/`)
- **Linter/Formatter**: Ruff (config em `pyproject.toml`, line-length=100)
- **Testes**: pytest + pytest-cov (`tests/unit/`, `tests/integration/`), Playwright (`tests/e2e/`)
- **Docs**: MkDocs Material (`docs/manual/` e `docs/mkdocs-requisitos.yml`)

O scheduler roda **só** no worker (`ENABLE_SCHEDULER=true` em `coletores`, `false` em `app`).
Jobs agendados ficam em `app/tasks/scheduler.py`; os módulos em `app/tasks/cron/` e
`app/tasks/coletores/`.

## Estrutura de `app/` e camadas

```
app/routers/   → endpoints FastAPI
app/services/  → regras de negócio (inclui hooks/)
app/tasks/     → worker, cron, coletores, lib
app/models/    → SQLAlchemy
app/schemas/   → Pydantic
app/core/      → config, database, security, events
app/db/migrations/versions/ → Alembic
```

Contratos de camada em `[tool.importlinter]` do `pyproject.toml`: cada camada só importa as de
baixo, na ordem `tasks.worker → tasks.scheduler → routers | tasks.cron | tasks.monitoring →
services → tasks.lib : tasks.coletores → models → schemas → core` (os jobs orquestram services,
como os routers; `tasks.lib` é a fila/ingestão que os services usam). `app.core` não importa
routers/services/models. Router não acessa Model direto: passe pelo service. Código puro (sem
`Session`) usado por schemas ou por várias camadas vai para `app/core/` (ex.:
`duracao_canonica.py`, `regua_catalogo.py`).

## Ambiente

O projeto roda **dentro do WSL2 (Ubuntu)**, em containers Docker.
Caminho do projeto: `~/Qaleph/global`

```bash
docker compose up -d      # sobe db, app, coletores, proxy
docker compose stop       # para preservando dados
docker compose ps         # status
```

`./app`, `./tests`, `pyproject.toml` e `alembic.ini` são montados nos containers: mudanças no
código valem sem rebuild (reinicie `app`/`coletores` se necessário).

Dependências Python: edite `requirements/base.in` (runtime) ou `requirements/dev.in` (ruff, pytest,
mypy etc.), gere os travados com `make lock` (`pip-compile --generate-hashes`) e rode
`docker compose build`. A imagem instala com `--require-hashes`; as de dev só entram com o build
arg `INSTALL_DEV=true`, que o `docker-compose.yml` passa.

Onde cada ferramenta está instalada:

| Onde | Ferramentas |
|---|---|
| Container `app` | ruff, pytest, pytest-cov, alembic, mkdocs, pip-audit, mypy, import-linter |
| WSL | Node 22, npm/npx, Playwright (chromium, firefox, webkit), Lighthouse (`node_modules`), pre-commit |

**Ferramentas Python não estão no WSL** — rode tudo dentro do container `app`, via `make` ou
`docker compose exec app ...`. Ferramentas Node (Playwright, Lighthouse) rodam no WSL.

## Comandos (Makefile)

```bash
make help            # lista tudo
make up | down | build | restart | logs | ps
make lint            # ruff check app/ (no container)
make lint-fix        # ruff check --fix app/
make format          # ruff format app/
make test            # pytest tests/unit/ -v
make test-integration # pytest tests/integration/ -v
make coverage        # gera reports/coverage.xml + reports/test-results.xml
make migrate         # alembic upgrade head
make migrate-status  # alembic current
make audit           # pip-audit
make backup          # docker/backup.sh (dump local em ./backups)
make pre-commit-install | pre-commit-run
make sonar-up | sonar-scan | sonar-down   # SonarQube (para a stack de dev antes)
make manual-build | manual-serve           # manual (porta 8001)
make manual-prints                         # screenshots do manual em docs/manual/assets/
make requisitos-build | requisitos-serve   # requisitos (porta 8002)
```

Equivalente sem make: `docker compose exec app pytest tests/unit/ -v`,
`docker compose exec app ruff check app/`, etc.

Nova migração:
```bash
docker compose exec app alembic revision -m "descricao"
docker compose exec app alembic upgrade head
```

## Testes e qualidade

### Unitários e integração
```bash
make test                                                           # unitários (rápido)
make test-integration                                               # integração (DB / TestClient)
docker compose exec app pytest tests/unit/ tests/integration/ -v --cov=app --cov-report=term-missing
```

### Tipagem e arquitetura
```bash
docker compose exec app mypy app/caminho/arquivo.py      # config [tool.mypy] no pyproject
docker compose exec app lint-imports                   # config [tool.importlinter] no pyproject
```
O código legado quase não tem anotações: rode o mypy por arquivo (ou poucos arquivos), não em
`app/` inteiro.

### End-to-end com Playwright (requer stack de pé)
Browsers já instalados em `~/.cache/ms-playwright`.
```bash
npm run test:e2e:chromium   # ciclo rápido
npm run test:e2e            # chromium, firefox, webkit
npm run test:e2e:ui         # modo visual
```

Os specs autenticados (`fumaca_telas_novas.spec.ts`) precisam de sessões reais por papel; sem
`E2E_SESSOES` eles são **pulados em silêncio** (aparecem como skipped, não como falha). Gere com
`scripts/qa/gerar_sessoes_e2e.py` (login-admin + `/api/auth/dev-simular-papel`, um token por papel):
```bash
npm run test:e2e:sessoes                       # todos os 6 papéis, rede gaia → .auth/sessoes_e2e.json
python3 scripts/qa/gerar_sessoes_e2e.py --rede demo --papeis comite_gestor beneficiario
E2E_SESSOES=.auth/sessoes_e2e.json E2E_REDE=gaia npx playwright test -c config/playwright.config.ts --project=chromium
python3 scripts/qa/gerar_sessoes_e2e.py --cookie comite_gestor   # header Cookie p/ ZAP e Lighthouse
```
`.auth/` está no `.gitignore` (tokens válidos por 168 h): nunca commitar. Gere de novo quando
expirar ou ao trocar de rede. Os papéis são simulados: as telas abrem com os dados da rede, não
com os de um membro real daquele papel.

### Segurança com OWASP ZAP (requer app em localhost:80)
```bash
npm run test:zap            # baseline sem login → reports/zap/zap-report.html
```

### Performance com Lighthouse (requer app em localhost:80)
```bash
npm run test:lighthouse     # → reports/lighthouse/lighthouse-report.*
```

### SonarQube (sob demanda, fora do compose)
Config em `config/sonar-project.properties`. Container `sonarqube` (imagem `sonarqube:community`,
porta 9000), já criado.

**Regra: antes de subir o SonarQube, pare TODOS os containers do compose** (db, app, coletores,
proxy). Ele consome ~4-5 GB de RAM e o WSL tem ~7 GB. Use sempre os alvos do Makefile, que
aplicam a regra; não suba o SonarQube com `docker start` direto:
```bash
make sonar-up                          # docker compose stop + sobe o SonarQube e espera ficar UP
make sonar-scan SONAR_TOKEN=<token>    # recusa se a stack de dev ainda estiver rodando
make sonar-down                        # para o SonarQube e religa a stack (docker compose start)
```
Pare com `docker compose stop`, nunca com `down -v`. Como Playwright, ZAP e Lighthouse precisam
da stack de pé, rode o SonarQube numa janela separada deles e termine sempre com `make sonar-down`.

O roteiro completo da rodada de QA (mypy, import-linter, Sonar, Playwright, ZAP, Lighthouse) está
em `.agents/protocolos/testes.md`.

### CI (GitHub Actions)
- `.github/workflows/e2e-playwright.yml` — sobe o compose e roda Playwright (chromium)
- `.github/workflows/security-audit.yml` — pip-audit em push/PR e semanal

## Documentação e arquivos gerados

- `docs/specs/` — especificação funcional (`requisitos.md`), backlog operacional pendente (`ajustes.md`) e histórico de tarefas concluídas (`historico_ajustes.md`, onde as linhas `[CONCLUÍDA ...]` são arquivadas automaticamente).
- `docs/gerado/` — documentação técnica gerada a partir do código (`ARQUITETURA.md`, `SCHEMA.md`
  e relatórios de radiografia/auditoria quando gerados).
- `.agents/regras/` — contratos permanentes de arquitetura e UX (`MULTI-REDE.md`,
  `ACESSIBILIDADE.md`).
- `.agents/protocolos/` — protocolos fixos de execução de agentes (`radiografia.md`,
  `auditoria.md`, `testes.md`).
- `docs/manual/` — fonte do Manual do Sistema (MkDocs Material, compilado em `public/manual/`).
- `docs/_build/requisitos/` é **gerado** a partir de `docs/specs/requisitos.md` (e `docs/requisitos/`):
  edite a fonte e rode `make requisitos-gerar` (ou `make requisitos-check` para conferir).
- Listas de enums e campos de cadastro do frontend são geradas: `npm run build:enums`
  (`npm run check:enums` para conferir).

## Convenções

- Commits ao fim do dia de trabalho antes do `docker compose stop`
- Volumes nomeados (`qaleph_postgres_data`, `qaleph_uploads_data`, `qaleph_app_logs`) persistem
  entre `stop/start`
- `down -v` apaga o banco — nunca usar no fim do dia
- Formatter on save configurado no VS Code (Ruff, com fixAll e organizeImports)
- Imports organizados pelo Ruff (isort integrado, `known-first-party = ["app"]`)
- pre-commit configurado (`.pre-commit-config.yaml`): ruff, ruff-format e hooks básicos
- Ruff ignora `app/db/migrations/` e `public/`
- **Proibido criar arquivos temporários na raiz:** é proibido criar arquivos temporários, scripts de diagnóstico descartáveis, dumps ou relatórios na raiz do projeto — qualquer artefato temporário deve ir para `reports/` ou `/tmp` (e logs de execução para `logs/`).

## Variáveis de ambiente

Copie `.env.example` para `.env` antes de subir pela primeira vez.
Nunca commitar o `.env` — está no `.gitignore`.

O backup em nuvem (`app/services/backup_service.py`, jobs `backup_diario`/`backup_semanal`) usa
variáveis que ainda não estão no `.env.example`: `GDRIVE_CLIENT_ID`, `GDRIVE_CLIENT_SECRET`,
`GDRIVE_REFRESH_TOKEN`, `GDRIVE_BACKUP_FOLDER_ID`, `BACKUP_ENCRYPTION_KEY`,
`BACKUP_RETENCAO_DIARIA_DIAS`, `BACKUP_RETENCAO_SEMANAL_SEMANAS`.

## Extensões VS Code instaladas (WSL)

`ms-python.python`, `ms-python.vscode-pylance`, `charliermarsh.ruff`,
`ms-azuretools.vscode-docker`, `cweijan.vscode-postgresql-client2`, `eamodio.gitlens`,
`redhat.vscode-yaml`, `wholroyd.jinja`, `usernamehw.errorlens`
