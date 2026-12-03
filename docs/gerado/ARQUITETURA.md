# Arquitetura do Sistema — QAleph Global

> **Documento Canônico de Arquitetura de Software (C4 Model)**
> **Sistema**: QAleph Global — Plataforma de Gestão e Monitoramento de Redes Acadêmicas (Edital CAPES-Global.edu)
> **Versão da API**: 2.0.0 (`app/core/config.py`)

---

## 1. Visão Geral e Princípios Arquiteturais

O **QAleph Global** é uma plataforma web para governança, planejamento estratégico, gestão de mobilidade, cooperação internacional, execução financeira e prestação de contas de redes acadêmicas institucionais apoiadas pela CAPES.

A arquitetura atual do sistema organiza-se nos seguintes pilares:

1. **Arquitetura em Camadas no Backend (`app/`)**:
   - **Apresentação & Validação**: 22 módulos de routers FastAPI (`app/routers/`) somando 378 endpoints REST e contratos Pydantic v2 (`app/schemas/`).
   - **Middleware de Auditoria de Acesso**: `AuditoriaAcessoDadosMiddleware` (`app/middleware/auditoria_acesso.py`) registra leituras `GET` bem-sucedidas em rotas com dados pessoais na tabela `auditoria_acesso_dados`.
   - **Serviços e Regras de Negócio**: camada `app/services/` com repositórios e lógica de domínio.
   - **Eventos Pós-Escrita (`app/core/events.py` e `app/services/hooks/`)**: dispatcher síncrono em memória acionado após gravações para efeitos colaterais de domínio e notificações.
   - **Domínio e Persistência**: modelos SQLAlchemy 2.0 (`app/models/`) + listener `before_flush` (`app/db/session.py`) que registra automaticamente `INSERT`/`UPDATE`/`DELETE` na tabela `auditoria_mutacao`.
   - **Automação em Segundo Plano**: `APScheduler` (`app/tasks/scheduler.py`) com 10 jobs agendados (1 orquestrador de coletores + 9 tarefas cron/monitoramento).
2. **Ambiente Conteinerizado**:
   - Orquestração via `docker-compose.yml` com 3 serviços: `proxy` (`qaleph_nginx`), `app` (`qaleph_app`) e `db` (`qaleph_postgres`).
3. **Multi-Tenant Estrutural**:
   - Particionamento lógico por `rede_id` nas tabelas de cliente do PostgreSQL 17, validado por JWT (header `Bearer` ou cookie HttpOnly `cgt_session`) e pertencimento ativo em `membros_rede` (`app/core/security.py`).
4. **Versionamento Único de Schema**:
   - Migrações gerenciadas pelo Alembic (`app/db/migrations/versions/`, 134 revisões até `b6c7d8e9f0a1`), aplicadas automaticamente no startup da aplicação (`lifespan` em `app/main.py`).

---

## 2. Diagrama de Contexto (C4 — Nível 1)

```mermaid
flowchart TD
    subgraph Atores["Usuários e Papéis do Sistema"]
        Plat["Admin do Sistema (plataforma)"]
        CA["Comitê Administrativo (IES)"]
        CG["Comitê Gestor (PRPG / RI)"]
        CT["Coordenação de Tema"]
        RP["Representante de Programa (PPG)"]
        RPA["Responsável pelo Plano de Ação"]
        Ben["Beneficiário (Discente / Docente / Pesquisador)"]
    end

    subgraph QAleph["Sistema QAleph Global"]
        AppQAleph["Plataforma QAleph Global (MPA Estática Nginx + API FastAPI + PostgreSQL 17)"]
    end

    subgraph Externos["Sistemas e Serviços Externos"]
        GoogleAuth["Google Identity Services / Microsoft Entra ID (OAuth 2.0 / ID Token)"]
        OpenAlex["OpenAlex API (Produção Científica e DOI)"]
        Crossref["Crossref / Unpaywall / DOAJ (Metadados e Acesso Aberto)"]
        ROR["ROR API (Registro de Organizações de Pesquisa)"]
        ORCID["ORCID Public API (Identificação e Afiliação)"]
        PTAX["Banco Central do Brasil (Cotação PTAX)"]
        DOU["DOU / INLABS (Extratos de Cooperação)"]
        EmailExt["Gmail API / SMTP (Notificações e Alertas)"]
        VLibras["VLibras (vlibras.gov.br)"]
        Clarity["Microsoft Clarity (Telemetria)"]
    end

    Plat -->|"Provisiona redes, acompanha chamados e dispara coletores"| AppQAleph
    CA -->|"Gere membros, termos, pedidos, despesas, relatórios e dimensões"| AppQAleph
    CG -->|"Coordena governança, orçamento, pedidos e prestação de contas"| AppQAleph
    CT -->|"Gere tema estratégico, planos de ação, projetos e dimensões"| AppQAleph
    RP -->|"Registra indicadores operacionais e solicita recursos da sua IES"| AppQAleph
    RPA -->|"Atualiza ações, solicita custeio do Projeto e envia prestação/GRU"| AppQAleph
    Ben -->|"Completa ficha em Meus dados e submete/presta contas de pedidos"| AppQAleph

    AppQAleph -->|"Valida ID Token"| GoogleAuth
    AppQAleph -->|"Coleta e enriquece publicações"| OpenAlex
    AppQAleph -->|"Enriquece DOI e acesso aberto"| Crossref
    AppQAleph -->|"Normaliza IES parceiras"| ROR
    AppQAleph -->|"Valida ORCID iD e afiliação"| ORCID
    AppQAleph -->|"Atualiza cotações diárias"| PTAX
    AppQAleph -->|"Extrai acordos publicados no DOU"| DOU
    AppQAleph -->|"Envia convites, alertas de prazo e resumos"| EmailExt
    AppQAleph -->|"Widget de tradução em Libras"| VLibras
    AppQAleph -->|"Telemetria de uso em telas públicas/painel"| Clarity
```

---

## 3. Diagrama de Contêineres (C4 — Nível 2)

```mermaid
flowchart TD
    Client["Navegador Web do Cliente"]

    subgraph DockerCompose["Ambiente Docker (docker-compose.yml)"]
        subgraph ProxyContainer["qaleph_nginx (nginx:alpine)"]
            Nginx["Nginx Web Server & Proxy Reverso (Porta 80)"]
            StaticFiles["MPA Estática (public/ -> /var/www/html)"]
        end

        subgraph AppContainer["qaleph_app (Python 3.12 / FastAPI)"]
            FastAPI["Uvicorn + FastAPI (Porta 8000)"]
            Scheduler["APScheduler (10 jobs em segundo plano)"]
        end

        subgraph DBContainer["qaleph_postgres (postgres:17-alpine)"]
            Postgres["PostgreSQL 17 (Porta 5432 · 92 tabelas · 12 views)"]
        end

        subgraph Volumes["Volumes Compartilhados"]
            UploadsVol[("qaleph_uploads_data (/app/uploads)")]
            LogsVol[("qaleph_app_logs (/app/logs)")]
            DBData[("qaleph_postgres_data (/var/lib/postgresql/data)")]
        end
    end

    Client -->|"HTTP (Porta 80)"| Nginx
    Nginx -->|"Estáticos (/, /redes, /assets, /institucional, /plataforma)"| StaticFiles
    Nginx -->|"Proxy reverso (/api/*, /health)"| FastAPI
    Nginx -->|"Uploads protegidos (/uploads/* -> /api/uploads-protegido/*)"| FastAPI
    Nginx -->|"Leitura interna via X-Accel-Redirect (/_protected_uploads/)"| UploadsVol

    FastAPI -->|"SQLAlchemy 2.0 + psycopg"| Postgres
    FastAPI -->|"Gravação/leitura de anexos UUIDv4"| UploadsVol
    FastAPI -->|"Logs da aplicação"| LogsVol
    Scheduler -->|"Executa coletores e jobs periódicos"| Postgres

    Postgres -->|"Armazenamento persistente"| DBData
```

---

## 4. Diagrama de Componentes do Backend (C4 — Nível 3)

```mermaid
flowchart TD
    subgraph Middleware["Middleware & Segurança (app/middleware & app/core)"]
        M_Audit["AuditoriaAcessoDadosMiddleware (auditoria_acesso.py)"]
        C_Sec["security.py (JWT Bearer / Cookie cgt_session, RBAC, LGPD HMAC)"]
        C_Cfg["config.py (Settings Pydantic)"]
    end

    subgraph Apresentacao["Camada de Routers & Schemas (app/routers — 22 módulos | app/schemas)"]
        R_Auth["auth.py | redes.py | membros.py | configuracoes.py"]
        R_Gov["governanca.py | diagnostico.py | planejamento.py | indicadores.py"]
        R_Dim["cooperacao.py | curriculo.py | casa.py | mobilidade.py | producoes.py | impacto.py"]
        R_Fin["orcamento.py | relatorios.py"]
        R_Sup["uploads.py | lgpd.py | coletores.py | metadados.py | functions.py"]
        R_Col["colecoes_relacionais.py (16 coleções CRUD em /api/{rede}/{colecao})"]
    end

    subgraph Negocio["Camada de Serviços (app/services)"]
        S_Core["auth_service, redes_service, configuracao_service, membros_service, membros_repo, pedidos_repo"]
        S_Dom["governanca_service, diagnostico_service, planejamento_service, indicadores_service"]
        S_Dim["cooperacao_service, curriculo_service, casa_service, mobilidade_service, producoes_service, impacto_service, openalex_sync"]
        S_Fin["orcamento_service, relatorios_service, beneficiarios_service, filtros_service"]
        S_Infra["storage_service, email_service, email_templates, notificacao_service"]
    end

    subgraph Eventos["Event Hooks Pós-Escrita (app/core/events.py & app/services/hooks)"]
        H_Init["hooks_init.py (9 handlers em 8 coleções)"]
        H_List["chamado_hooks, despesa_hooks, pedido_hooks (2), membro_hooks (2), ppg_hooks, beneficiario_hooks, producao_hooks"]
    end

    subgraph Background["Background & Tarefas (app/tasks)"]
        Sched["scheduler.py (APScheduler)"]
        Cron["tasks/cron/ (diario.py + 8 jobs de cobrança, prazos e lembretes)"]
        Col["tasks/coletores/ (13 coletores: PTAX, OpenAlex, ROR, ORCID, DOU, PPGs, Dimensões)"]
        Mon["tasks/monitoring/ (monitoramento_prazos.py)"]
    end

    subgraph Dominio["Modelos & Persistência (app/models & app/db)"]
        Models["17 módulos de domínio (+ base.py) em app/models/ (SQLAlchemy 2.0)"]
        SessionAudit["db/session.py (before_flush -> auditoria_mutacao)"]
        Alembic["db/migrations/ (134 revisões Alembic; head f4a5b6c7d8e9)"]
    end

    Middleware --> Apresentacao
    Apresentacao --> Negocio
    Negocio --> Eventos
    Negocio --> Dominio
    Eventos --> S_Infra
    Background --> Negocio
    Background --> Dominio
    Dominio --> SessionAudit
```

---

## 5. Fluxo de Execução de Requisições

```mermaid
sequenceDiagram
    autonumber
    actor User as Usuário / Navegador
    participant Nginx as Nginx (Proxy)
    participant AuditMW as AuditoriaAcessoDadosMiddleware
    participant Auth as security.py (JWT + RBAC)
    participant Router as Router FastAPI
    participant Service as Service Layer
    participant DB as PostgreSQL (before_flush -> auditoria_mutacao)
    participant Hook as Event Hooks (events.dispatch)

    User->>Nginx: Requisição HTTP (/api/...)
    Nginx->>AuditMW: Encaminha requisição para FastAPI (porta 8000)
    AuditMW->>Router: Invoca rota correspondente
    Router->>Auth: Valida JWT (Bearer ou cookie cgt_session) e papel/pertencimento
    Auth-->>Router: Contexto do usuário (email, rede, papel, ies_origem, tema_id)
    Router->>Service: Executa regra de negócio com schema Pydantic v2
    Service->>DB: Persiste no PostgreSQL; listener before_flush grava auditoria_mutacao
    DB-->>Service: Confirmação transacional
    opt Mutação com efeitos colaterais
        Service->>Hook: events.dispatch(db, rede, colecao, id, antes, depois)
    end
    Service-->>Router: Resposta serializada
    Router-->>AuditMW: HTTP Response
    opt GET < 400 em rota de dados pessoais
        AuditMW->>DB: Registra leitura em auditoria_acesso_dados
    end
    AuditMW-->>Nginx: HTTP Response
    Nginx-->>User: JSON / Arquivo
```

---

## 6. Banco de Dados, Inicialização e Migrações

1. **Bootstrap do PostgreSQL (`docker/init-db.sql`)**:
   - Instala apenas as extensões `uuid-ossp` e `pgcrypto`.
2. **Inicialização da Aplicação (`lifespan` em `app/main.py`)**:
   - Valida segredos obrigatórios em produção (`settings.validar_seguranca_producao()`).
   - Garante a criação do diretório de uploads (`settings.upload_path`).
   - Executa `alembic upgrade head` via `alembic.ini`, mantendo o banco sincronizado com a revisão `b6c7d8e9f0a1`.
   - Executa seed idempotente da rede piloto `demo` em `redes` e sincroniza entradas ausentes de `painel_config` a partir de `redes`.
   - Registra os hooks de ciclo de vida (`registrar_hooks()`) e inicia o `APScheduler` (`iniciar_scheduler()`).
3. **Trilha de Auditoria em Banco**:
   - **Mutações (`app/db/session.py`)**: o listener SQLAlchemy `before_flush` captura automaticamente `INSERT`, `UPDATE` e `DELETE` das entidades ORM (incluindo PKs string como `orcamento`, `projeto` e `redes`) e grava snapshots com `usuario_id`, `papel` e `ip` em `auditoria_mutacao`, protegida por trigger PostgreSQL de imutabilidade (`trg_auditoria_mutacao_imutavel`).
   - **Acessos a Dados Pessoais (`app/middleware/auditoria_acesso.py`)**: leituras, exportações e downloads `GET` bem-sucedidos em rotas de beneficiários, membros, bolsas, missões, comitês, estrangeiros, termos, pedidos, exportações de relatórios (`/api/relatorios/{rede}/.../exportar`), downloads (`/api/files/{id}`, `/api/uploads-protegido/...`) e portabilidade LGPD são registrados com `papel` em `auditoria_acesso_dados`, protegida por trigger PostgreSQL de imutabilidade (`trg_auditoria_acesso_dados_imutavel`).
4. **Atalhos Operacionais (`Makefile`)**:
   - `make up` / `make down` / `make build` / `make restart` / `make logs` / `make ps`
   - `make lint` / `make lint-fix` / `make format` (Ruff)
   - `make test` / `make coverage` / `make check` (Pytest em `tests/unit/`)
   - `make e2e` (`npm run test:e2e`, Playwright)
   - `make migrate` / `make migrate-status` (Alembic no contêiner `app`)
   - `make backup` (`docker/backup.sh`) / `make audit` (`pip-audit`)

---

## 7. Referências e Especificações Complementares

- [**ESPECIFICACAO.md**](ESPECIFICACAO.md): Telas, rotas HTTP/Nginx, papéis RBAC, máquina de estados de pedidos, endpoints REST, hooks e jobs.
- [**SCHEMA.md**](SCHEMA.md): Dicionário de dados canônico (92 tabelas e 12 views), schemas Pydantic e esquemas de formulários.
- [**RELATORIOS.md**](RELATORIOS.md): Peças CAPES, regra dos 80%, dossiê de pedidos e prestação de contas.
- [**FRONTEND_SCRIPTS.md**](FRONTEND_SCRIPTS.md): Organização de scripts, ordem de carregamento e geradores frontend.
- [**ACESSIBILIDADE.md**](ACESSIBILIDADE.md): Estado atual de acessibilidade digital (e-MAG 3.1 / WCAG 2.1 AA / LBI).
- [**MULTI-REDE.md**](MULTI-REDE.md): ADR sobre isolamento multi-inquilino por `rede_id`.
