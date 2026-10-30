# Qaleph Global — Gestão de Internacionalização Universitária

Plataforma multi-inquilino de gestão e governança de internacionalização universitária (CAPES-Global.edu), desenhada para monitoramento de redes acadêmicas, execução orçamentária, mobilidade docente/discente e prestação de contas.

---

## 1. Arquitetura do Sistema

O sistema opera 100% conteinerizado em Docker, composto por 3 camadas desacopladas:

```
[ Navegador / Cliente ]
         │
         ▼
┌──────────────────┐
│   Nginx Proxy    │ ───► Entrega Frontend SPA (/var/www/html)
│   (Porta 80)     │ ───► Servidor direto de Uploads (/uploads/)
└────────┬─────────┘
         │ /api/*
         ▼
┌──────────────────┐      ┌─────────────────────────────┐
│  FastAPI (App)   │ ───► │  PostgreSQL 17              │
│  (Porta 8000)    │      │  - Tabelas relacionais      │
└────────┬─────────┘      │  - Documentos em JSONB      │
         │                └─────────────────────────────┘
         ▼
┌──────────────────┐
│   APScheduler    │ ───► Coletores automáticos (OpenAlex, PTAX, ORCID, Sucupira)
└──────────────────┘
```

- **Roteamento Multi-Inquilino**: O primeiro segmento da URL identifica a rede: `/{rede}/{modulo}` (ex: `/gaia/painel`, `/gaia/orcamento`).
- **Autenticação**: Google OAuth 2.0 nativo via Google Identity Services no frontend com validação de ID Token e emissão de JWT próprio pelo backend FastAPI.

---

## 2. Stack Tecnológica

- **Backend**: Python 3.12, FastAPI, Uvicorn, SQLAlchemy 2.0, Psycopg 3, APScheduler.
- **Banco de Dados**: PostgreSQL 17 (imagem oficial Alpine).
- **Servidor Web & Proxy Reverso**: Nginx Alpine.
- **Autenticação**: Google Identity Services + Sessão JWT (PyJWT).
- **Frontend**: Single Page Application (Vanilla JavaScript ES Modules, HTML5, CSS3, sem dependência de frameworks ou build steps).
- **Coletores de Dados**: Python (Requests, OpenPyXL, Pillow, NumPy).
- **Infraestrutura**: Docker & Docker Compose.

---

## 3. Pré-requisitos

Para rodar a aplicação completa localmente, você precisa ter instalado apenas:

- **Docker Engine** (24.0+)
- **Docker Compose** (v2+)

*(Não é necessário instalar Python, Node.js ou PostgreSQL na máquina host).*

---

## 4. Configuração do Ambiente (.env) e Como Rodar

### 4.1 Configuração

Copie o arquivo de exemplo para criar o `.env` local:

```bash
cp docker/.env.example .env
```

Principais variáveis configuráveis no `.env`:

| Variável | Descrição | Padrão |
|---|---|---|
| `POSTGRES_DB` | Nome do banco de dados | `qaleph_global` |
| `POSTGRES_USER` | Usuário do banco de dados | `qaleph_user` |
| `POSTGRES_PASSWORD` | Senha do banco de dados | `qaleph_secure_pass_2026` |
| `DATABASE_URL` | String de conexão SQLAlchemy | `postgresql+psycopg://...` |
| `GOOGLE_CLIENT_ID` | Client ID da Google Cloud Console | `seu-client-id` |
| `JWT_SECRET` | Chave secreta de assinatura dos tokens JWT | `chave-secreta-de-dev` |
| `UPLOAD_DIR` | Diretório interno onde os uploads são salvos | `/app/uploads` |

### 4.2 Inicialização

Suba os containers com build automático:

```bash
docker compose up --build -d
```

### 4.3 Acessos

- **Aplicação Web (SPA)**: [http://localhost/gaia/painel](http://localhost/gaia/painel)
- **Healthcheck Geral**: [http://localhost/health](http://localhost/health)
- **Documentação Interativa da API (Swagger)**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Uploads de Arquivos**: [http://localhost/uploads/{rede}/{categoria}/{arquivo}](http://localhost/uploads/)

Para visualizar logs do backend em tempo real:

```bash
docker compose logs -f app
```

---

## 5. Estrutura de Diretórios (Mapa do Projeto)

```text
global/
├── automacao/              # Backend Python (FastAPI + Clean Architecture)
│   ├── main.py             # Ponto de entrada: lifespan, middlewares, routers
│   ├── core/               # Configuração, banco e segurança
│   │   ├── config.py       # Pydantic Settings (DATABASE_URL, JWT, etc.)
│   │   ├── database.py     # SessionLocal, engine, get_db()
│   │   └── security.py     # JWT, hashing, autenticação
│   ├── models/             # SQLAlchemy: ColecaoDocumento, Usuario, …
│   ├── schemas/            # Pydantic v2: request/response DTOs
│   ├── services/           # Regras de negócio (migradas das Cloud Functions)
│   ├── routers/            # APIRouter por domínio (auth, orcamento, dimensoes…)
│   ├── jobs/               # Automação e coleta de dados
│   │   ├── scheduler.py    # APScheduler: ciclo diário de coletores
│   │   ├── diario.py       # Orquestrador que roda cada coletor em sequência
│   │   ├── lib/            # Utilitários: contexto_db, coletor, web, receitas
│   │   └── coletores/      # 9 coletores + motor de dimensões (dimensoes_calcular)
│   ├── importar_*.py       # Scripts manuais de carga (diagnóstico, dimensões, execução)
│   └── .env.example        # Template de variáveis de ambiente
│
├── docker/                 # Arquivos de infraestrutura Docker
│   ├── init-db.sql         # DDL inicial do PostgreSQL (tabelas e views)
│   ├── nginx.conf          # Configuração do Nginx (proxy reverso e SPA rewrites)
│   └── .env.example        # Template de variáveis de ambiente
│
├── public/                 # Frontend estático da aplicação
│   ├── redes/              # Telas e módulos das redes (painel, orcamento, etc.)
│   │   ├── SCHEMA.md       # Dicionário de dados canônico (referência para o DB)
│   │   ├── RELATORIOS.md   # Especificação normativa de prestação de contas
│   │   └── assets/         # Scripts centrais (gate.js, db.js, callables.js)
│   └── assets/             # Estilos compartilhados, imagens e dados estáticos
│
├── functions/              # Cloud Functions TypeScript (triggers e scheduled)
├── Dockerfile              # Imagem Docker multi-stage da aplicação Python
├── docker-compose.yml      # Definição dos serviços db, app e proxy
└── requirements.txt        # Dependências Python gerenciadas pelo pip
```
