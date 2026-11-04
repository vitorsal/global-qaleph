# Qaleph Global — Gestão de Internacionalização Universitária

Plataforma multi-inquilino (SaaS) de gestão e governança de internacionalização universitária (**CAPES-Global.edu**), desenhada para monitoramento de redes acadêmicas, execução orçamentária, mobilidade docente/discente e prestação de contas.

---

## 1. Arquitetura do Sistema

O sistema opera 100% conteinerizado em Docker, composto por 3 camadas desacopladas:

```
[ Navegador / Cliente ]
         │
         ▼
┌──────────────────┐
│   Nginx Proxy    │ ───► Entrega Frontend SPA (/usr/share/nginx/html)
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

- **Plataforma SaaS Multi-Rede Agnóstica**: O sistema é 100% neutro e desacoplado de qualquer universidade ou consórcio específico. O primeiro segmento da URL identifica o inquilino: `/{rede}/{modulo}` (ex: `/demo/painel`, `/demo/orcamento`, `/demo/convenios`).
- **Autenticação**: Google OAuth 2.0 nativo via Google Identity Services no frontend com validação de ID Token e emissão de sessão JWT próprio pelo backend FastAPI.

---

## 2. Stack Tecnológica

- **Backend**: Python 3.12, FastAPI, Uvicorn (`app.main:app`), SQLAlchemy 2.0, Psycopg 3, APScheduler.
- **Banco de Dados**: PostgreSQL 17 (imagem oficial Alpine).
- **Servidor Web & Proxy Reverso**: Nginx Alpine.
- **Autenticação**: Google Identity Services + Sessão JWT (PyJWT).
- **Frontend**: Single Page Application (Vanilla JavaScript ES Modules, HTML5, CSS3, sem dependência de frameworks pesados ou build steps).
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

Copie o arquivo de exemplo para criar o `.env` local na raiz:

```bash
cp .env.example .env
```

Principais variáveis configuráveis no `.env`:

| Variável | Descrição | Padrão |
|---|---|---|
| `POSTGRES_DB` | Nome do banco de dados | `qaleph_global` |
| `POSTGRES_USER` | Usuário do banco de dados | `qaleph_user` |
| `POSTGRES_PASSWORD` | Senha do banco de dados | `qaleph_secure_pass_2026` |
| `DATABASE_URL` | String de conexão SQLAlchemy | `postgresql+psycopg://qaleph_user:qaleph_secure_pass_2026@db:5432/qaleph_global` |
| `GOOGLE_CLIENT_ID` | Client ID da Google Cloud Console (opcional em ambiente local/demo) | `""` |
| `ADMIN_USER` | Usuário para login administrativo / fallback de avaliação | `admin@qaleph.io` |
| `ADMIN_PASSWORD` | Senha de acesso administrativo de avaliação | `admin_temporario_2026` |
| `JWT_SECRET` | Chave secreta de assinatura dos tokens JWT | `chave-secreta-de-dev` |
| `UPLOAD_DIR` | Diretório interno onde os uploads são salvos | `/app/uploads` |

### 4.2 Inicialização

Suba os containers com build automático:

```bash
docker compose up --build -d
```

Verifique o status dos containers:

```bash
docker compose ps
```

Todos os serviços (`qaleph_app`, `qaleph_postgres`, `qaleph_nginx`) devem apresentar status `Up` (e `healthy`).

### 4.3 Acessos

- **Landing Page Institucional**: [http://localhost/redes/](http://localhost/redes/)
- **Painel da Rede (Demonstração)**: [http://localhost/demo/painel/](http://localhost/demo/painel/) (ou `http://localhost/{rede}/painel/`)
- **Tutorial de Assinatura Externa**: [http://localhost/tutorial-assinatura-externa.html](http://localhost/tutorial-assinatura-externa.html)
- **Healthcheck Geral**: [http://localhost/health](http://localhost/health)
- **Documentação Interativa da API (Swagger)**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Upload e Download de Arquivos**: `POST /api/upload` e `GET /api/files/{id}` (armazenamento físico UUIDv4 em `UPLOAD_DIR` e metadados na tabela `arquivos`)

Para visualizar logs do backend em tempo real:

```bash
docker compose logs -f app
```

### 4.4 Testes Automatizados

O sistema conta com suíte de testes unitários e de integração cobrindo regras de negócio do edital CAPES nº 13/2025, integridade de orçamentos, dimensões, autenticação e validações de API:

```bash
docker exec qaleph_app pytest tests/ -v
```

---

## 5. Estrutura de Diretórios (Mapa do Projeto)

```text
global/
├── app/                    # Backend Python (FastAPI + Clean Architecture)
│   ├── main.py             # Ponto de entrada Uvicorn (app.main:app)
│   ├── core/               # Configuração, banco e segurança
│   │   ├── config.py       # Pydantic Settings (DATABASE_URL, JWT, etc.)
│   │   ├── database.py     # SessionLocal, engine, get_db()
│   │   └── security.py     # JWT, hashing, autenticação
│   ├── db/                 # Banco de dados e migrações versionadas
│   │   └── migrations/     # Scripts e versões do Alembic (alembic.ini)
│   ├── models/             # SQLAlchemy: ColecaoDocumento, Usuario, etc.
│   ├── schemas/            # Pydantic v2: DTOs de request e response
│   ├── services/           # Regras de negócio (migradas das Cloud Functions)
│   ├── routers/            # APIRouters organizados por domínio (auth, orcamento, etc.)
│   ├── tasks/              # Tarefas assíncronas (monitoramento proativo de prazos)
│   ├── templates/          # Templates de e-mail (alerta_prazo_capes.html, base.html)
│   ├── jobs/               # Automação e coletores de dados
│   │   ├── scheduler.py    # APScheduler: ciclo diário de coletores
│   │   ├── diario.py       # Orquestrador que roda cada coletor em sequência
│   │   ├── lib/            # Utilitários: contexto_db, coletor, web, receitas
│   │   └── coletores/      # 9 coletores + motor de dimensões
│   └── tests/              # Testes automatizados do backend
│
├── docs/                   # Documentação e especificações do projeto
│   └── specs/              # Especificações técnicas e normativas (.md)
│       ├── README.md       # Índice e visão geral das especificações
│       ├── ESPECIFICACAO.md# Arquitetura, rotas, telas e estados de pedidos
│       ├── SCHEMA.md       # Dicionário de dados canônico das coleções
│       ├── RELATORIOS.md   # Normas de prestação de contas e relatórios CAPES
│       ├── ACESSIBILIDADE.md # Diretrizes de acessibilidade e-MAG 3.1 / WCAG 2.1
│       └── MULTI-REDE.md   # Registro de decisão arquitetural (ADR)
│
├── docker/                 # Arquivos de infraestrutura Docker
│   ├── init-db.sql         # DDL inicial do PostgreSQL (tabelas e views multi-rede)
│   └── nginx.conf          # Configuração do Nginx (proxy reverso e SPA rewrites)
│
├── public/                 # Frontend estático da aplicação (HTML5, CSS3, JS Vanilla)
│   ├── assets/             # Recursos compartilhados e centralizados
│   │   ├── css/            # Estilos dos módulos e componentes globais
│   │   ├── js/             # Scripts do sistema (rotas.js, db.js, nav.js, gate.js...)
│   │   │   ├── controllers/# Controladores específicos de páginas e telas
│   │   │   └── i18n/       # Dicionários de internacionalização (en.js, es.js)
│   │   ├── dados/          # Tabelas e listas oficiais (IBGE, moedas, TopoJSON mundial)
│   │   ├── hero-globo/     # Dados e áudio do globo 3D interativo da landing page
│   │   └── img/            # Marcas e identidades visuais neutras do sistema
│   │
│   ├── institucional/      # Tutoriais, termos, privacidade e acessibilidade (HTML)
│   │   ├── acessibilidade.html
│   │   ├── privacidade.html
│   │   ├── termos.html
│   │   └── tutorial-assinatura-externa.html
│   │
│   └── redes/              # Telas e módulos da plataforma (100% apenas páginas HTML)
│       ├── painel/         # Dashboard executivo da rede
│       ├── orcamento/      # Execução orçamentária e planejamento financeiro
│       ├── convenios/      # Acordos internacionais e mapa múndi de parcerias
│       ├── capes-pedidos/  # Gestão de diárias, passagens, missões e bolsas
│       ├── beneficiarios/  # Acompanhamento de bolsistas e participantes
│       ├── diagnostico/    # Diagnóstico institucional da rede
│       ├── dimensoes/      # As 7 dimensões de internacionalização (Anexo III)
│       └── relatorios/     # Relatórios anuais e prestação de contas CAPES
│
├── .env.example            # Template unificado de variáveis de ambiente
├── .gitignore              # Regras unificadas de exclusão do repositório
├── Dockerfile              # Imagem Docker multi-stage da aplicação Python
├── docker-compose.yml      # Definição dos serviços db, app e proxy
└── requirements.txt        # Dependências Python gerenciadas pelo pip
```

---

## 6. Diretrizes de Governança e Multi-Inquilino

1. **Agnosticismo de Rede**: Nenhum código, script, CSS ou documentação deve conter menções fixas a universidades específicas ou redes exclusivas. O produto é comercializado como SaaS e se adapta dinamicamente via parâmetro `/{rede}/`.
2. **Centralização de Configurações**: Variáveis de ambiente devem residir estritamente no `.env` da raiz, referenciadas pelo Docker Compose. Subpastas não devem conter arquivos `.env` locais.
3. **Padrão de Assets**: Recursos estáticos são organizados de forma única em `public/assets/` (`css/`, `js/`, `dados/`, `img/`), evitando duplicações entre módulos.
