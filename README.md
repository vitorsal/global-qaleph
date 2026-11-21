# Qaleph Global — Gestão de Internacionalização Universitária

Plataforma multi-inquilino (SaaS) de gestão e governança de internacionalização universitária (**CAPES-Global.edu**), projetada para monitoramento de redes acadêmicas, execução orçamentária, mobilidade docente/discente e prestação de contas perante a CAPES.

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
- **Migrações e Schema Relacional**: Alembic com `upgrade head` automático no startup. O banco opera 100% estruturado e relacional (87 tabelas SQL tipadas), tendo migrado completamente as antigas coleções JSONB (`colecoes_documentos` removida).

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
| `POSTGRES_PASSWORD` | Senha do banco | `qaleph_secure_pass_2026` |
| `DATABASE_URL` | String SQLAlchemy | `postgresql+psycopg://qaleph_user:...@db:5432/qaleph_global` |
| `GOOGLE_CLIENT_ID` | OAuth (opcional em dev) | `""` |
| `ADMIN_USER` | Login de fallback | `admin@qaleph.io` |
| `ADMIN_PASSWORD` | Senha de fallback | `admin_temporario_2026` |
| `JWT_SECRET` | Chave de assinatura JWT | `chave-secreta-de-dev` |
| `UPLOAD_DIR` | Diretório interno de uploads | `/app/uploads` |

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
| `http://localhost/{rede}/cadastro` | Página dedicada de cadastro/edição em folha A4 (PEI, Governança IES, Orçamento e coleções) |
| `http://localhost/{rede}/meus-dados/` | Perfil e dados cadastrais do membro autenticado (layout A4) |
| `http://localhost/health` | Healthcheck da aplicação (via Nginx) |

```bash
docker compose logs -f app   # logs do backend em tempo real
```

### Testes

```bash
# Testes unitários Python
docker exec qaleph_app pytest tests/ -v

# Testes end-to-end (Playwright)
npm run test:e2e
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
│   │   └── versions/               # Migrações Alembic (80 migrações até a Onda 7)
│   ├── models/                     # SQLAlchemy 2.0 por domínio (87 tabelas relacionais)
│   │   ├── acesso.py, arquivo.py, auditoria.py, base.py, casa.py, cooperacao.py
│   │   ├── curriculo.py, governanca.py, impacto.py, indicadores.py, mobilidade.py
│   │   ├── onda0_entidades.py, orcamento.py, plataforma.py, producao.py
│   │   └── rede.py, relatorios.py, usuario.py
│   ├── schemas/                    # Pydantic v2 — DTOs e validação de payloads
│   ├── services/                   # Regras de negócio e repositórios por domínio
│   │   ├── membros_repo.py, pedidos_repo.py
│   │   └── hooks/                  # Event hooks pós-escrita (pedido, membro, despesa, producao, etc.)
│   ├── routers/                    # APIRouters por domínio
│   │   ├── auth, governanca, cooperacao, curriculo, casa,
│   │   ├── mobilidade, producoes, impacto, indicadores,
│   │   ├── orcamento, relatorios, membros, redes, uploads, lgpd, ...
│   │   └── colecoes_relacionais.py # Adaptador REST relacional para retrocompatibilidade do frontend
│   └── tasks/                      # Background jobs (APScheduler)
│       ├── scheduler.py
│       ├── cron/                   # Jobs diários: prazos, contratos, bolsas, resumos
│       ├── coletores/              # OpenAlex, ORCID, PTAX, ROR, Sucupira, DOU
│       ├── lib/                    # adaptadores (coletores → tabelas), contexto_db, coletor, web, receitas
│       └── monitoring/             # monitoramento_prazos.py
│
├── docs/specs/                     # Especificações técnicas e normativas
│   ├── README.md                   # Índice das specs
│   ├── ARQUITETURA.md              # C4 Model, diagramas e governança de banco
│   ├── ESPECIFICACAO.md            # Telas, rotas, estados de pedidos e coleções
│   ├── SCHEMA.md                   # Dicionário de dados (800+ campos)
│   ├── RELATORIOS.md               # Peças de prestação de contas CAPES
│   ├── ACESSIBILIDADE.md           # e-MAG 3.1 / WCAG 2.1 AA
│   ├── FRONTEND_SCRIPTS.md         # Ordem canônica de scripts e dependências
│   └── MULTI-REDE.md               # ADR: isolamento multi-inquilino por rede_id
│
├── docker/
│   ├── init-db.sql                 # Bootstrap: extensões + seed demo + carimbo Alembic
│   └── nginx.conf                  # Proxy reverso e rewrites de rota
│
├── public/                         # Frontend estático (MPA)
│   ├── assets/
│   │   ├── css/                    # Estilos globais e por módulo
│   │   ├── js/                     # Scripts globais (rotas, db, gate, nav, etc.)
│   │   │   ├── controllers/        # Controladores por tela
│   │   │   └── i18n/               # Dicionários PT/EN/ES
│   │   ├── dados/                  # Listas IBGE, moedas, TopoJSON
│   │   └── img/
│   ├── institucional/              # Páginas institucionais e tutoriais (acessibilidade, privacidade, termos, assinatura)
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
