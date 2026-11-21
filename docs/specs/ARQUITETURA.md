# Arquitetura do Sistema — QAleph Global

> **Documento Canônico de Arquitetura de Software (C4 Model)**
> **Sistema**: QAleph Global — Plataforma de Gestão e Monitoramento de Redes Acadêmicas (Edital CAPES-Global.edu)
> **Versão**: 2.0.0 | **Data de Revisão**: Novembro de 2026

---

## 1. Visão Geral e Princípios Arquiteturais

O **QAleph Global** é uma plataforma corporativa e analítica projetada para governança, gestão de mobilidade, cooperação internacional e prestação de contas de redes acadêmicas institucionais apoiadas pela CAPES.

A arquitetura do sistema é orientada pelos seguintes pilares:
1. **Separação de Preocupações (*SoC*) & Arquitetura em Camadas**:
   - Camada de Apresentação (*Routers* FastAPI).
   - Camada de Serviços e Negócio (*Services*).
   - Camada de Eventos de Ciclo de Vida (*Services/Hooks*).
   - Camada de Domínio e Persistência (*Models* SQLAlchemy 2.0 modularizados).
   - Camada de Automação em Segundo Plano (*Tasks* e coletores APScheduler).
2. **Ambiente 100% Conteinerizado**:
   - Orquestração via Docker Compose com 3 serviços desacoplados: Servidor Web / Proxy Reverso (Nginx), Servidor de Aplicação (FastAPI / Uvicorn) e Banco de Dados (PostgreSQL 17).
3. **Multi-Tenant Estrutural**:
   - Isolamento lógico por identificador de rede (`rede_id`), garantindo auditoria e controle de acesso estrito.
4. **Fonte Única da Verdade para o Esquema**:
   - Versionamento de esquema gerenciado exclusivamente pelo Alembic, sincronizado automaticamente na inicialização da aplicação (*lifespan*).

---

## 2. Diagrama de Contexto (C4 — Nível 1)

O diagrama abaixo descreve os atores do ecossistema e as integrações externas com as quais o QAleph Global se comunica:

```mermaid
flowchart TD
    subgraph Atores["Usuários e Atores"]
        Coord["Coordenador Geral da Rede (IES Proponente)"]
        Gestor["Comitê Gestor & Administrativo (IES Associadas)"]
        Pesq["Pesquisadores & Beneficiários (Discentes / Docentes)"]
        Audit["Avaliadores e Auditores (CAPES)"]
    end

    subgraph QAleph["Sistema QAleph Global"]
        AppQAleph["Plataforma QAleph Global (Portal Web & API de Governança)"]
    end

    subgraph Externos["Sistemas e Provedores Externos"]
        GoogleAuth["Google Identity Services (OAuth 2.0 / JWT)"]
        OpenAlex["OpenAlex API (Produção Científica Internacional)"]
        ROR["ROR API (Registro de Organizações de Pesquisa)"]
        ORCID["ORCID Public API (Identificação de Pesquisadores)"]
        PTAX["Banco Central do Brasil (Cotação Câmbio PTAX)"]
        Gmail["Gmail API / SMTP (Notificações e Alertas CAPES)"]
    end

    Coord -->|"Gerencia governança, orçamentos e relatórios"| AppQAleph
    Gestor -->|"Valida planos de ação e marcos de entrega"| AppQAleph
    Pesq -->|"Submete pedidos e prestações de contas"| AppQAleph
    Audit -->|"Audita metas, indicadores e conformidade do Edital"| AppQAleph

    AppQAleph -->|"Validação de identidade"| GoogleAuth
    AppQAleph -->|"Coleta automatizada de publicações"| OpenAlex
    AppQAleph -->|"Resolução de metadados de IES"| ROR
    AppQAleph -->|"Validação de produção de bolsistas"| ORCID
    AppQAleph -->|"Conversão monetária diária"| PTAX
    AppQAleph -->|"Disparo de alertas e comunicações oficiais"| Gmail
```

---

## 3. Diagrama de Contêineres (C4 — Nível 2)

A infraestrutura é organizada em contêineres Docker independentes conectados por redes internas isoladas:

```mermaid
flowchart TD
    Client["Navegador Web do Cliente (Desktop / Mobile)"]

    subgraph DockerCompose["Ambiente Docker (docker-compose)"]
        subgraph ProxyContainer["qaleph_nginx (nginx:alpine)"]
            Nginx["Nginx Web Server & Proxy Reverso (Porta 80)"]
            StaticFiles["Arquivos Estáticos (public/) - MPA"]
        end

        subgraph AppContainer["qaleph_app (Python 3.12 / FastAPI)"]
            FastAPI["Servidor Uvicorn + FastAPI (Porta 8000)"]
            Scheduler["APScheduler (Coletores & Cron Jobs diários)"]
        end

        subgraph DBContainer["qaleph_postgres (postgres:17-alpine)"]
            Postgres["PostgreSQL 17 Database (Porta 5432)"]
        end

        subgraph Volumes["Volumes Compartilhados"]
            UploadsVol[("uploads_data (/app/uploads)")]
            LogsVol[("app_logs (/app/logs)")]
            DBData[("pgdata_global (/var/lib/postgresql/data)")]
        end
    end

    Client -->|"HTTP / HTTPS (Porta 80)"| Nginx
    Nginx -->|"Rotas estáticas (/assets, /redes, /institucional)"| StaticFiles
    Nginx -->|"Proxy reverso para rotas de negócio (/api/*, /health)"| FastAPI
    Nginx -->|"Acesso direto de leitura a arquivos enviados (/uploads/*)"| UploadsVol

    FastAPI -->|"Persistência relacional em PostgreSQL 17 (87 tabelas tipadas)"| Postgres
    FastAPI -->|"Gravação de anexos e documentos comprobatórios"| UploadsVol
    FastAPI -->|"Registro de logs estruturados de auditoria"| LogsVol
    Scheduler -->|"Executa jobs em segundo plano e lê/grava dados"| Postgres

    Postgres -->|"Armazenamento persistente seguro"| DBData
```

---

## 4. Diagrama de Componentes do Backend (C4 — Nível 3)

A aplicação FastAPI em `app/` é organizada de acordo com uma arquitetura modular por domínio:

```mermaid
flowchart TD
    subgraph Apresentacao["Camada de Apresentação & Validação (app/routers & app/schemas)"]
        R_Auth["auth.py & security.py"]
        R_Gov["governanca.py"]
        R_Coop["cooperacao.py & curriculo.py & casa.py"]
        R_Mob["mobilidade.py"]
        R_Orc["orcamento.py"]
        R_Prod["producoes.py & impacto.py & indicadores.py"]
        R_Relat["relatorios.py & colecoes_relacionais.py"]
        R_Conf["configuracoes.py & redes.py & membros.py & uploads.py & lgpd.py"]
        R_Cole["coletores.py & planejamento.py & diagnostico.py & metadados.py"]
    end

    subgraph Negocio["Camada de Serviços (app/services)"]
        S_Gov["governanca_service.py"]
        S_Coop["cooperacao_service.py"]
        S_Mob["mobilidade_service.py"]
        S_Rel["relatorios_service.py"]
        S_Orc["orcamento_service.py"]
        S_Email["email_service.py & notificacao_service.py"]
    end

    subgraph Eventos["Camada de Gatilhos de Ciclo de Vida (app/services/hooks)"]
        H_Init["hooks_init.py"]
        H_Membro["membro_hooks.py & beneficiario_hooks.py"]
        H_Pedido["pedido_hooks.py & chamado_hooks.py"]
        H_Desp["despesa_hooks.py & ppg_hooks.py & producao_hooks.py"]
    end

    subgraph Background["Camada de Background & Tarefas (app/tasks)"]
        Sched["scheduler.py (APScheduler)"]
        Cron["tasks/cron/ (Jobs diários, contratos, prazos)"]
        Col["tasks/coletores/ (OpenAlex, ROR, ORCID, PTAX, DOU, Dimensões)"]
        Mon["tasks/monitoring/ (monitoramento_prazos.py)"]
    end

    subgraph Dominio["Camada de Modelos e Dados (app/models — 87 tabelas)"]
        M_Base["base.py"]
        M_Acesso["acesso.py (MembrosRede, Notificacoes, Pedidos)"]
        M_Gov["governanca.py (Comites, Marcos, Planos)"]
        M_Coop["cooperacao.py & curriculo.py & casa.py"]
        M_Mob["mobilidade.py (Bolsas, Missoes)"]
        M_Rel["relatorios.py (PrestacaoContas)"]
        M_Prod["producao.py & impacto.py & indicadores.py"]
        M_Orc["orcamento.py (Envelopes, Repasses, Despesas)"]
        M_Plat["plataforma.py (Chamados, Solicitacoes, Cotacoes, Filas)"]
        M_Audit["auditoria.py & onda0_entidades.py"]
        M_Rede["rede.py & usuario.py & arquivo.py"]
    end

    subgraph Persistencia["Infraestrutura de Banco (app/core & app/db)"]
        DBSession["database.py (SessionLocal, Engine)"]
        Alembic["db/migrations/ (Alembic Versioning)"]
    end

    Apresentacao -->|"Invoca regras de negócio"| Negocio
    Apresentacao -->|"Injeta contexto de sessão"| DBSession
    Negocio -->|"Dispara efeitos colaterais"| Eventos
    Negocio -->|"Mapeia entidades relacionais"| Dominio
    Eventos -->|"Dispara notificações e logs"| S_Email
    Background -->|"Consulta e atualiza entidades"| Dominio
    Background -->|"Envia e-mails pró-ativos"| S_Email
    Dominio -->|"Herda Base declarativa"| M_Base
    DBSession -->|"Gerencia conexões e pool"| Postgres
    Alembic -->|"Aplica DDL head no startup"| Postgres
```

---

## 5. Fluxo de Execução de Requisições

```mermaid
sequenceDiagram
    autonumber
    actor User as Usuário / Navegador
    participant Nginx as Nginx (Proxy)
    participant Auth as Security / JWT Gate
    participant Router as Router (FastAPI)
    participant Service as Service Layer
    participant Hook as Lifecycle Hook
    participant DB as PostgreSQL
    participant Email as Email / Notification

    User->>Nginx: POST /api/governanca/marcos (Bearer Token)
    Nginx->>Router: Encaminha requisição HTTP
    Router->>Auth: Valida assinatura JWT e perfil do usuário
    Auth-->>Router: Identidade autenticada (email, rede, role)
    Router->>Service: governanca_service.atualizar_marco(db, payload)
    Service->>DB: UPDATE marcos_governanca SET status = 'ENTREGUE'
    DB-->>Service: Confirmação de persistência
    Service->>Hook: notificar_entrega_marco(marco_id)
    opt Alerta de Prazo ou Marco Crítico
        Hook->>Email: disparar_alerta_comite_gestor()
    end
    Service-->>Router: DTO / Schema validado de resposta
    Router-->>Nginx: 200 OK (JSON)
    Nginx-->>User: Renderização no frontend do painel
```

---

## 6. Governança de Migrações e Banco de Dados

1. **Alembic como Fonte Única da Verdade**:
   - Todas as modificações estruturais de tabelas, índices e restrições são versionadas em `app/db/migrations/versions/`.
   - A base conta com um encadeamento contínuo de migrações: do `c0ffee0001ab` inicial às Ondas 1 a 5 de auditoria normativa CAPES, culminando na migração relacional completa de todas as antigas coleções semi-estruturadas (`2a07b8c9d0e1`, `2b18c9d0e1f2`, `2c29d0e1f2a3`) e remoção definitiva da tabela `colecoes_documentos` (`2d3ae1f2a3b4`).
   - O schema consolidado opera com **87 tabelas relacionais fortemente tipadas** (80 migrações Alembic acumuladas até a Onda 7), eliminando armazenamento JSONB genérico e garantindo integridade referencial nativa.
   - Na inicialização do FastAPI (`lifespan` em `app/main.py`), a aplicação executa automaticamente `command.upgrade(alembic_cfg, "head")`, garantindo que o banco esteja sempre sincronizado.
2. **`docker/init-db.sql` — Apenas Bootstrap**:
   - O arquivo contém exclusivamente: instalação de extensões PostgreSQL (`uuid-ossp`, `pgcrypto`), seed mínimo de desenvolvimento (rede `demo`) e o carimbo inicial Alembic (`c0ffee0001ab`).
   - Em ambientes novos, o Docker executa `init-db.sql` antes do app subir; quando o app inicia, o `alembic upgrade head` aplica a cadeia incremental até o head mais recente de forma idempotente e segura.
3. **Workflow de Alteração de Schema**:
   - Altere o model Python → `alembic revision --autogenerate -m "descricao"` → revise o arquivo gerado → `alembic upgrade head`.
   - `alembic check` no CI detecta drift entre models e banco e bloqueia merge.
4. **Atalhos Operacionais**:
   - `make migrate` executa migrações pendentes no contêiner.
   - `make migrate-status` exibe a revisão ativa do banco.

---

## 7. Referências e Especificações Complementares

- [**ESPECIFICACAO.md**](ESPECIFICACAO.md): Telas, rotas e máquina de estados de pedidos.
- [**SCHEMA.md**](SCHEMA.md): Dicionário de dados canônico.
- [**RELATORIOS.md**](RELATORIOS.md): Diretrizes de relatórios e prestação de contas CAPES.
- [**FRONTEND_SCRIPTS.md**](FRONTEND_SCRIPTS.md): Matriz de scripts e dependências do frontend.
- [**ACESSIBILIDADE.md**](ACESSIBILIDADE.md): Padrões de acessibilidade digital (e-MAG / WCAG).
- [**MULTI-REDE.md**](MULTI-REDE.md): Registro de decisão arquitetural (ADR) sobre particionamento multi-tenant.
