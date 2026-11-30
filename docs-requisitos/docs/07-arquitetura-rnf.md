# REQ-07 · Arquitetura e Requisitos Não-Funcionais

## Stack Tecnológica

| Camada | Tecnologia |
|---|---|
| Backend | Python 3.12 · FastAPI · SQLAlchemy 2.0 · Alembic |
| Banco de dados | PostgreSQL 17 |
| Frontend | Vanilla JS · CSS (sem build step) |
| Documentação | MkDocs Material |
| Proxy | Nginx (Alpine) |
| Container | Docker Compose |
| Autenticação | Google OAuth 2.0 · JWT (HS256) |

## Requisitos Não-Funcionais

### Desempenho
- Tempo de resposta < 500ms para 95% das requisições de leitura sob carga normal.
- Build MkDocs ≤ 30 segundos para o conjunto de documentos.

### Segurança
- HTTPS obrigatório em produção (terminação no load balancer externo ao Docker).
- CSP restritiva em todas as rotas (configurada no Nginx).
- Dados de beneficiários: acesso auditado, CPF armazenado apenas como hash HMAC-SHA256.
- Tokens JWT com expiração de 7 dias e renovação transparente.

### Disponibilidade
- SLA de 99,5% em horário comercial (UTC-3, 08h–18h).
- Healthcheck automático a cada 30 segundos; reinício automático em caso de falha.

### Escalabilidade
- Stateless: múltiplas instâncias do `app` podem rodar em paralelo.
- Workers de coletores desacoplados em contêiner separado (`qaleph_coletores`).

### Manutenibilidade
- Migrações de banco versionadas (Alembic); aplicadas automaticamente no lifespan.
- Zero downtime em deployments de schema (migrações não-destrutivas com `NOT VALID`).

!!! note "Requisito em elaboração"
    Definir estratégia de backup, DR (Disaster Recovery) e monitoramento de SLA.
