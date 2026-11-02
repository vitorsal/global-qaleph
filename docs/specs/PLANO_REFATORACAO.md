# Plano de Melhoria Arquitetural e Boas Práticas (QAleph)

> **Instrução Operacional:** Este documento consolida o diagnóstico arquitetural e serve como backlog temporário de refatoração. As tarefas abaixo devem ser executadas **uma por vez**, validadas via suíte de testes (`pytest` / `nginx -t`) e marcadas como concluídas (`[x]`). **Ao final da conclusão de todas as tarefas, este arquivo `.md` deverá ser removido.**

---

## Visão Geral da Evolução

```mermaid
flowchart TD
    subgraph Atual["Estrutura Atual (Pontos de Atenção)"]
        A1["automacao/ (nome legado de scripts)"] --> A2["models/__init__.py monolítico (850+ linhas)"]
        A1 --> A3["Divisão confusa: jobs/ vs tasks/"]
        A1 --> A4["Testes divididos: automacao/tests/ e tests/e2e/"]
        A5["docker/init-db.sql + Alembic (Risco de Schema Drift)"]
        A6["public/ (HTMLs com <head> duplicado e arquivos soltos)"]
    end

    subgraph Proposta["Arquitetura Alvo Proposta"]
        P1["app/ ou backend/ (Domínio FastAPI explícito)"]
        P1 --> P2["models/ modular por domínio (rede, governanca, etc.)"]
        P1 --> P3["tasks/ unificado (cron/ + monitoring/)"]
        P1 --> P4["tests/ centralizado (tests/unit, tests/e2e)"]
        P5["Alembic como fonte única da verdade para DDL"]
        P6["Organização de public/institucional/ e DX"]
    end
```

---

## 1. Backend e Organização de Diretórios (FastAPI)

| Área | Diagnóstico Atual | Proposta de Melhoria | Benefício / Impacto |
| :--- | :--- | :--- | :--- |
| **Nomenclatura da raiz do backend** | A pasta do backend chama-se `automacao/`. Esse nome é um resquício histórico da época em que existiam apenas scripts de automação. Hoje ela abriga toda a API FastAPI, regras de negócio, banco e schemas. | Renomear `automacao/` para **`backend/`** ou **`app/`**. | Clareza arquitetural imediata; padrão adotado pelo ecossistema FastAPI. |
| **Modelos Relacionais (`models/`)** | O arquivo `automacao/models/__init__.py` tornou-se um monólito de ~850 linhas, contendo todas as entidades (Redes, Governança, Comitês, Parcerias, Mobilidade, Produção, etc.). | Quebrar em módulos por domínio:<br>• `models/rede.py`<br>• `models/governanca.py`<br>• `models/cooperacao.py`<br>• `models/mobilidade.py`<br>• `models/producao.py`<br>Mantendo o re-export em `models/__init__.py` para retrocompatibilidade. | Facilidade de leitura, redução de conflitos em git merges e isolamento de escopo. |
| **Convergência de Tarefas em Segundo Plano** | Coexistem duas pastas com propósitos sobrepostos:<br>• `automacao/jobs/` (rotinas diárias, coletores e scheduler)<br>• `automacao/tasks/` (`monitoramento_prazos.py`) | Unificar em um único namespace:<br>**`tasks/`** ou **`jobs/`**, subdividindo em:<br>• `tasks/cron/` (jobs diários do scheduler)<br>• `tasks/monitoring/` (monitoramento e alertas) | Elimina duplicidade de conceitos para rotinas em background. |
| **Organização de Hooks vs Services** | Dentro de `automacao/services/`, convivem serviços de domínio (`*_service.py`) e gatilhos de ciclo de vida (`*_hooks.py`). | Mover os gatilhos para uma subpasta dedicada:<br>`services/hooks/` ou `events/listeners/`. | Separação nítida entre lógica de negócio (*Service Layer*) e efeitos colaterais de eventos (*Lifecycle Hooks*). |

### Tarefas da Seção 1

- [x] **Tarefa 1.1 — Separar Hooks de Services (`services/hooks/`):**
  - Mover `beneficiario_hooks.py`, `chamado_hooks.py`, `despesa_hooks.py`, `hooks_init.py`, `membro_hooks.py`, `pedido_hooks.py` e `ppg_hooks.py` para `services/hooks/`.
  - Atualizar os imports em `main.py` e nos serviços correspondentes.
  - Rodar testes para validar que nenhum import foi quebrado.

- [x] **Tarefa 1.2 — Unificar `jobs/` e `tasks/` em um único namespace:**
  - Consolidar `automacao/jobs/` e `automacao/tasks/` sob uma estrutura única e coesa (`tasks/cron/`, `tasks/monitoring/`, `tasks/coletores/`).
  - Atualizar referências no `scheduler.py` e nos testes (`test_monitoramento_prazos.py`).

- [x] **Tarefa 1.3 — Modularizar Modelos Relacionais (`models/`):**
  - Extrair as classes do monólito `models/__init__.py` (~850 linhas) em arquivos por domínio (`base.py`, `rede.py`, `governanca.py`, `cooperacao.py`, `mobilidade.py`, `curriculo.py`, `casa.py`, `producao.py`, `impacto.py`, `orcamento.py`, `relatorios.py`).
  - Re-exportar todas as classes e Enums no `models/__init__.py` para manter 100% de compatibilidade com os imports existentes e com o `env.py` do Alembic.

- [x] **Tarefa 1.4 — Renomear diretório do Backend (`automacao/` -> `app/` ou `backend/`):**
  - Renomear a pasta raiz do backend e atualizar os imports do projeto.
  - Atualizar configurações em `Dockerfile`, `docker-compose.yml`, `alembic.ini`, `pyproject.toml` e `sonar-project.properties`.

---

## 2. Estrutura de Testes

| Ponto de Atenção | Situação Atual | Proposta |
| :--- | :--- | :--- |
| **Testes fragmentados em dois lugares** | Os testes unitários do backend ficam em `automacao/tests/`, enquanto os testes E2E do Playwright ficam na raiz em `tests/e2e/`. | Centralizar na raiz do projeto em **`tests/`**:<br>• `tests/unit/` (ou `tests/backend/`)<br>• `tests/e2e/`<br>• `tests/fixtures/` (dados compartilhados) |

### Tarefas da Seção 2

- [x] **Tarefa 2.1 — Centralizar Suíte de Testes na Raiz (`tests/`):**
  - Mover os arquivos `test_*.py` de `automacao/tests/` para `tests/unit/` (ou `tests/backend/`).
  - Atualizar `testpaths` no `pyproject.toml`, `sonar-project.properties`, `Dockerfile` / `docker-compose.yml` e `Makefile`.
  - Validar execução do `pytest` apontando para o novo caminho.

---

## 3. Banco de Dados e Versionamento de Esquema

| Ponto de Atenção | Situação Atual | Proposta |
| :--- | :--- | :--- |
| **Risco de *Schema Drift* (DDL estático vs Migrações)** | `docker/init-db.sql` possui um snapshot DDL estático (516 linhas), enquanto as alterações recentes (marcos, comitês, governança, relatórios) estão em migrações do Alembic (`automacao/db/migrations/`). Em novos ambientes, há risco de incompatibilidade se o Alembic não carimbar a revisão inicial. | Tornar o **Alembic a fonte única da verdade**: no entrypoint de inicialização da aplicação/container, executar `alembic upgrade head`. O `init-db.sql` deve conter apenas comandos de infraestrutura (criação de banco, extensões como `uuid-ossp` e permissões). |

### Tarefas da Seção 3

- [x] **Tarefa 3.1 — Sincronizar `init-db.sql` e Automação do Alembic:**
  - Garantir que o esquema inicial e as migrações do Alembic estejam 100% alinhados (ou carimbados via `alembic stamp` / `alembic upgrade head` no startup da aplicação).
  - Testar subida limpa do banco de dados verificando a tabela `alembic_version`.

---

## 4. Camada Frontend (`public/`)

| Ponto de Atenção | Situação Atual | Proposta de Curto e Médio Prazo |
| :--- | :--- | :--- |
| **Duplicação de Boilerplate HTML** | Todas as telas (`dimensoes/casa`, `cooperacao`, `governanca`, `painel`, etc.) repetem dezenas de linhas de `<head>`, `<link>` de CSS e `<script>` em ordem rígida. | **Curto prazo:** Manter a estrutura MPA estática, mas padronizar scripts comuns em um loader único ou documentar a ordem canônica.<br>**Médio prazo:** Avaliar a introdução de um bundler leve (ex: **Vite**) para permitir ESModules nativos (`import`/`export`), minificação automática e eliminação de dependências globais via `window.CGT`. |
| **Arquivos soltos na raiz de `public/`** | `acessibilidade.html`, `privacidade.html`, `termos.html` e `tutorial-assinatura-externa.html` convivem diretamente na raiz junto a pastas de assets. | Agrupar páginas institucionais em uma pasta `public/institucional/` (com redirecionamento/rewrite transparente no Nginx) para manter a raiz limpa. |

### Tarefas da Seção 4

- [x] **Tarefa 4.1 — Organizar Páginas Institucionais Soltas em `public/institucional/`:**
  - Mover `acessibilidade.html`, `privacidade.html`, `termos.html` e `tutorial-assinatura-externa.html` para `public/institucional/`.
  - Configurar `try_files` ou `rewrite` no `docker/nginx.conf` para que URLs diretas (`/acessibilidade.html`, `/privacidade.html`, `/termos.html`, `/tutorial-assinatura-externa.html`) continuem funcionando sem quebrar nenhum link existente.
- [x] **Tarefa 4.2 — Padronização de Scripts / Avaliar Loader Comum no Frontend:**
  - Documentar ou consolidar o carregamento base de scripts compartilhados das páginas de módulos em `public/redes/` (criado `docs/specs/FRONTEND_SCRIPTS.md`).

---

## 5. Padronização de Desenvolvimento (DX - Developer Experience)

| Área | Proposta |
| :--- | :--- |
| **Makefile Unificado** | Consolidar no `Makefile` da raiz os atalhos essenciais do dia a dia:<br>• `make up` / `make down` (sobe e desce o ambiente Docker)<br>• `make test` (roda `pytest` e `playwright`)<br>• `make lint` (roda `ruff check` e `ruff format --check`)<br>• `make migrate` (roda `alembic upgrade head`)<br>• `make pre-commit-install` (ativa o hook localmente) |
| **Documentação de Arquitetura** | Criar e manter um diagrama C4 (Contexto / Containers / Componentes) em `docs/specs/ARQUITETURA.md` formalizando o fluxo: `Browser -> Nginx -> FastAPI -> PostgreSQL / APScheduler`. |

### Tarefas da Seção 5

- [ ] **Tarefa 5.1 — Atualizar `Makefile` com Comandos Padronizados de DX:**
  - Incluir e testar os alvos `up`, `down`, `test`, `lint`, `migrate` e `pre-commit-install` no `Makefile`.
- [ ] **Tarefa 5.2 — Criar `docs/specs/ARQUITETURA.md` com Diagramas C4:**
  - Documentar a arquitetura oficial do sistema (Fluxo de Requisições, Containers Docker, Camadas do Backend FastAPI e Agendador).
  - Atualizar o índice em `docs/specs/README.md`.

---

## Encerramento do Ciclo

- [ ] **Tarefa Final — Remoção deste arquivo de backlog:**
  - Após todas as tarefas acima estarem marcadas como `[x]` e homologadas, excluir `docs/specs/PLANO_REFATORACAO.md`.

