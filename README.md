# Global.Qaleph — o sistema de gestão das redes do CAPES-Global.edu

Plataforma multi-inquilino (SaaS) que reúne, em um só lugar, o que cada rede do CAPES-Global.edu precisa para se gerir e prestar contas, organizada em três pilares:

- **Dimensões**: as 7 dimensões da internacionalização da pós-graduação, com diagnóstico histórico e acompanhamento contínuo. Cada dimensão organiza as evidências e ações da rede.
- **Metas**: o plano de ação da rede desdobrado em projetos e atividades, com instituições responsáveis por entrega, prazos monitorados e vínculo com os Objetivos de Desenvolvimento Sustentável (ODS).
- **Orçamento**: valores aprovados por exercício e rubrica, o que foi solicitado e gasto, o que ainda está disponível e em que cada real foi investido.

Ao alimentar dimensões, metas e despesas no dia a dia, os relatórios e comprovações exigidos pela CAPES e pelas agências de fomento ficam prontos sem correria de última hora, e o sistema avisa com antecedência os responsáveis pelos prazos contratuais da rede.

---

## 1. Arquitetura

O sistema opera 100% conteinerizado em Docker com 3 serviços desacoplados:

```
[ Navegador / Cliente ]
         │
         ▼
┌──────────────────┐
│   Nginx Proxy    │ ───► Frontend estático (public/)
│   (Porta 80)     │ ───► Arquivos de upload (/uploads/)
└────────┬─────────┘
         │ /api/*
         ▼
┌──────────────────┐      ┌─────────────────────────────┐
│  FastAPI (App)   │ ───► │  PostgreSQL 17              │
│  (Porta 8000)    │      │  - 87 tabelas relacionais   │
└────────┬─────────┘      │  - Schema 100% tipado (SQL) │
         │                └─────────────────────────────┘
         ▼
┌──────────────────┐
│   APScheduler    │ ───► Coletores (OpenAlex, ORCID, PTAX, ROR, Sucupira, DOU, Dimensões)
└──────────────────┘
```

- **Multi-inquilino por `rede_id`**: isolamento lógico em todas as tabelas; o primeiro segmento da URL identifica o cliente: `/{rede}/{modulo}`.
- **Autenticação**: Google OAuth 2.0 via Google Identity Services + sessão JWT própria emitida pelo FastAPI.
- **Migrações e Schema Relacional**: Alembic com `upgrade head` automático no startup. O banco opera 100% estruturado e relacional (87 tabelas SQL tipadas).

---

## 2. Stack

| Camada | Tecnologia |
|---|---|
| Backend | Python 3.12, FastAPI, Uvicorn, SQLAlchemy 2.0, Psycopg 3, Alembic, APScheduler |
| Banco | PostgreSQL 17 (Alpine) |
| Proxy | Nginx Alpine |
| Frontend | Vanilla JS (MPA estática), HTML5, CSS3 (layout responsivo e folha A4) — sem build step |
| Coletores | Python (Requests, OpenPyXL, Pillow, NumPy) |
| Infra | Docker & Docker Compose |

---

## 3. Pré-requisitos

- **Docker Engine** 24.0+
- **Docker Compose** v2+

*(Não é necessário instalar Python, Node.js ou PostgreSQL na máquina host.)*

---

## 4. Como rodar

### Configuração

```bash
cp .env.example .env
# edite .env com GOOGLE_CLIENT_ID, JWT_SECRET e, em produção, as credenciais do banco
```

Variáveis principais:

| Variável | Descrição | Padrão |
|---|---|---|
| `POSTGRES_DB` | Nome do banco | `qaleph_global` |
| `POSTGRES_USER` | Usuário do banco | `qaleph_user` |
| `POSTGRES_PASSWORD` | Senha do banco (obrigatória, sem padrão) | — |
| `POSTGRES_PORT` | Porta do banco | `5432` |
| `DATABASE_URL` | String SQLAlchemy | `postgresql+psycopg://qaleph_user:...@db:5432/qaleph_global` |
| `JWT_SECRET` | Chave de assinatura JWT | `chave_secreta_jwt_qaleph_global_2026_desenvolvimento` |
| `JWT_EXPIRATION_HOURS` | Validade do token JWT | `168` |
| `GOOGLE_CLIENT_ID` | OAuth (opcional em dev) | `""` |
| `CPF_HMAC_KEY` | Chave HMAC p/ hash de CPF (fallback: `JWT_SECRET`) | `""` |
| `GMAIL_CLIENT_ID` / `GMAIL_CLIENT_SECRET` / `GMAIL_REFRESH_TOKEN` | OAuth2 da Gmail API para envio de notificações | `""` |
| `SITE_URL` | URL pública usada em e-mails/links | `https://global.qaleph.com` |
| `FROM_EMAIL` / `FROM_NAME` | Remetente dos e-mails do sistema | `global@qaleph.com` / `Global.Qaleph` |
| `UPLOAD_DIR` | Diretório interno de uploads | `/app/uploads` |
| `CGT_REDE` | Rede padrão dos coletores quando rodados sem `--rede` | `demo` |
| `CGT_CONTATO_EMAIL` | Contato no User-Agent das requisições de coleta | `global@qaleph.com` |
| `CGT_INTERVALO_DOMINIO_S` | Segundos entre requisições ao mesmo domínio | `2.0` |
| `SCHEDULE_HOUR` | Hora UTC do ciclo diário de coletores (0-23) | `5` |
| `ADMIN_USER` | Login de fallback | `admin@qaleph.io` |
| `ADMIN_PASSWORD` | Senha de fallback | `admin_temporario_2026` |
| `ADMIN_EMAILS` | E-mails Google com papel de Administrador do Sistema | `""` |

### Inicialização

```bash
docker compose up --build -d
docker compose ps   # todos devem estar Up / healthy
```

O banco é inicializado automaticamente:
1. `docker/init-db.sql` instala as extensões PostgreSQL e insere a rede `demo`
2. O FastAPI executa `alembic upgrade head` no startup e cria todas as tabelas

### URLs principais

*(Substitua `{rede}` pelo slug da rede ativa, ex.: `demo`.)*

| URL | Descrição |
|---|---|
| `http://localhost/{rede}/painel/` | Painel executivo (Radar D1-D7 + Orçamento) |
| `http://localhost/{rede}/estrutura/` | Hub de cadastros iniciais (Instituições, Orçamento, Governança & Equipe) |
| `http://localhost/{rede}/plano-acao/` | Plano de ação (4 KPIs CAPES) |
| `http://localhost/{rede}/orcamento/` | Execução financeira + Central de Pedidos |
| `http://localhost/{rede}/relatorios/` | Marcos CAPES e comprovação documental |
| `http://localhost/{rede}/dimensoes/` | Dashboards das 7 dimensões do Anexo III |
| `http://localhost/{rede}/diagnostico/` | Diagnóstico histórico das 7 dimensões |
| `http://localhost/{rede}/beneficiarios/` | Cadastro de beneficiários (bolsas, mobilidade) |
| `http://localhost/{rede}/comite-gestor/` | Indicação para o Comitê de Governança Territorial (CGT) |
| `http://localhost/{rede}/plataforma/` | Configurações da plataforma e metadados da rede |
| `http://localhost/{rede}/cadastro` | Página dedicada de cadastro/edição em folha A4 (Plano de Governança, PEI, Governança IES, Orçamento e coleções) |
| `http://localhost/{rede}/meus-dados/` | Perfil e dados cadastrais do membro autenticado (layout A4) |
| `http://localhost/health` | Healthcheck da aplicação (via Nginx) |

```bash
docker compose logs -f app   # logs do backend em tempo real
```

### Testes

```bash
# Testes unitários Python
docker exec qaleph_app pytest tests/ -v
make test            # atalho equivalente

# Testes end-to-end (Playwright)
npm run test:e2e
make e2e             # atalho equivalente
```

### Outros atalhos do Makefile

```bash
make up / down / restart / build   # ciclo de vida dos containers
make logs / ps                     # observabilidade
make lint / lint-fix / format      # qualidade de código Python
make coverage                      # cobertura de testes
make backup                        # backup do banco (docker/backup.sh)
make audit                         # auditoria de dependências
make pre-commit-install / pre-commit-run
```

### Migrações de schema

```bash
# Gerar migration a partir de mudanças nos models
alembic revision --autogenerate -m "descricao"

# Aplicar migrações pendentes
make migrate

# Ver revisão atual do banco
make migrate-status
```

---

## 5. Estrutura de diretórios

```
global/
├── app/                            # Backend Python (FastAPI + Clean Architecture)
│   ├── main.py                     # Ponto de entrada Uvicorn; lifespan faz upgrade Alembic
│   ├── core/
│   │   ├── config.py               # Pydantic Settings
│   │   ├── database.py             # SessionLocal, engine, get_db()
│   │   ├── events.py               # Dispatcher de lifecycle hooks
│   │   └── security.py             # JWT, hashing, injeção de rede_id
│   ├── db/migrations/
│   │   └── versions/               # Migrações Alembic (86 migrações)
│   ├── models/                     # SQLAlchemy 2.0 por domínio (87 tabelas relacionais)
│   │   ├── acesso.py, arquivo.py, auditoria.py, base.py, casa.py, cooperacao.py
│   │   ├── curriculo.py, governanca.py, impacto.py, indicadores.py, mobilidade.py
│   │   ├── onda0_entidades.py, orcamento.py, plataforma.py, producao.py
│   │   └── rede.py, relatorios.py, usuario.py
│   ├── schemas/                    # Pydantic v2 — DTOs e validação de payloads
│   ├── services/                   # Regras de negócio e repositórios por domínio (~22 arquivos)
│   │   ├── auth_service.py, membros_service.py, membros_repo.py, pedidos_repo.py
│   │   ├── governanca_service.py, cooperacao_service.py, curriculo_service.py, casa_service.py
│   │   ├── mobilidade_service.py, producoes_service.py, impacto_service.py, indicadores_service.py
│   │   ├── orcamento_service.py, planejamento_service.py, diagnostico_service.py, redes_service.py
│   │   ├── configuracao_service.py, filtros_service.py, storage_service.py, openalex_sync.py
│   │   ├── email_service.py, email_templates.py, notificacao_service.py
│   │   └── hooks/                  # Event hooks pós-escrita (pedido, membro, despesa, producao, etc.)
│   ├── routers/                    # APIRouters por domínio (23 arquivos)
│   │   ├── auth, governanca, cooperacao, curriculo, casa, diagnostico,
│   │   ├── mobilidade, producoes, impacto, indicadores, planejamento,
│   │   ├── orcamento, relatorios, membros, redes, uploads, lgpd,
│   │   ├── configuracoes, metadados, coletores, functions,
│   │   └── colecoes_relacionais.py # Adaptador REST relacional para retrocompatibilidade do frontend
│   └── tasks/                      # Background jobs (APScheduler)
│       ├── scheduler.py
│       ├── cron/                   # Jobs diários: prazos, contratos, bolsas, resumos
│       ├── coletores/              # OpenAlex, ORCID, PTAX, ROR, Sucupira, DOU, dimensões, acesso aberto
│       ├── lib/                    # adaptadores (coletores → tabelas), contexto_db, coletor, web, receitas
│       └── monitoring/             # monitoramento_prazos.py
│
├── docs/specs/                     # Especificações técnicas e normativas
│   ├── README.md                   # Índice das specs
│   ├── ARQUITETURA.md              # C4 Model, diagramas e governança de banco
│   ├── ESPECIFICACAO.md            # Telas, rotas, estados de pedidos e coleções
│   ├── SCHEMA.md                   # Dicionário de dados
│   ├── RELATORIOS.md               # Peças de prestação de contas CAPES
│   ├── ACESSIBILIDADE.md           # e-MAG 3.1 / WCAG 2.1 AA
│   ├── FRONTEND_SCRIPTS.md         # Ordem canônica de scripts e dependências
│   ├── TIPOGRAFIA_REM.md           # Escala tipográfica e fontes
│   └── MULTI-REDE.md               # ADR: isolamento multi-inquilino por rede_id
│
├── docker/
│   ├── init-db.sql                 # Bootstrap: extensões + seed demo + carimbo Alembic
│   ├── nginx.conf                  # Proxy reverso e rewrites de rota
│   └── backup.sh                   # Backup do banco (usado por `make backup`)
│
├── public/                         # Frontend estático (MPA)
│   ├── assets/
│   │   ├── css/                    # Estilos globais e por módulo
│   │   ├── js/                     # Scripts globais (rotas, db, gate, nav, etc.)
│   │   │   ├── controllers/        # Controladores por tela
│   │   │   └── i18n/               # Dicionários EN/ES/FR/ZH (PT é o idioma base)
│   │   ├── dados/                  # Listas IBGE, moedas, TopoJSON
│   │   └── img/
│   ├── institucional/              # Páginas institucionais (acessibilidade, privacidade, termos)
│   └── redes/                      # Módulos da plataforma (uma pasta por tela + cadastro.html em A4)
│
├── tests/
│   ├── unit/                       # Testes unitários Python (pytest)
│   └── e2e/                        # Testes end-to-end Playwright
│
├── uploads/                        # Volume de arquivos enviados (apenas .gitkeep)
├── .env.example
├── .gitignore
├── alembic.ini
├── Dockerfile
├── docker-compose.yml
├── Makefile
├── package.json                    # Scripts Playwright (test:e2e e variantes)
├── playwright.config.ts
├── pyproject.toml
└── requirements.txt
```

---

## 6. Governança e diretrizes

1. **Agnosticismo de rede**: nenhum código ou CSS deve referenciar universidades ou redes específicas. O produto adapta-se via `/{rede}/`.
2. **Variáveis de ambiente**: residem estritamente no `.env` da raiz; subpastas não têm `.env` locais.
3. **Assets centralizados**: tudo em `public/assets/`; nenhuma duplicação entre módulos.
4. **UX institucional**: tom sóbrio, sem emojis, empty states formais ("Nenhum registro cadastrado"), máscaras de data `DD/MM/AAAA` com conversão automática.
5. **Schema via Alembic**: toda alteração estrutural vai para `app/db/migrations/versions/`; nunca altere DDL diretamente no banco. Use `alembic revision --autogenerate` após modificar os models.

Especificações detalhadas em [`docs/specs/`](docs/specs/).
