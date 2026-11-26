# Especificações Técnicas e Normativas — QAleph Global

Este diretório centraliza os documentos canônicos de especificação, governança de dados, regras de negócio e registros de decisões arquiteturais do **QAleph Global (CAPES-Global.edu)**.

---

## Índice de Documentos

| Documento | Foco | Descrição |
|---|---|---|
| [**ARQUITETURA.md**](ARQUITETURA.md) | Arquitetura Geral & C4 Model | Diagramas C4 (Contexto, Contêineres, Componentes), fluxo de execução de requisições, auditoria automática, persistência PostgreSQL e versionamento Alembic. |
| [**ESPECIFICACAO.md**](ESPECIFICACAO.md) | Sistema e Telas | Catálogo das telas em `public/` (21 páginas HTML), roteamento Nginx, papéis RBAC, máquina de estados dos pedidos, endpoints REST da API (`app/routers/`), hooks e tarefas em segundo plano. |
| [**SCHEMA.md**](SCHEMA.md) | Modelo e Dicionário de Dados | Dicionário canônico das 92 tabelas relacionais e 12 views em PostgreSQL (`app/models/`), detalhamento de campos de negócio, schemas Pydantic v2 (`app/schemas/`) e esquemas de formulários (`public/assets/js/dados/`). |
| [**RELATORIOS.md**](RELATORIOS.md) | Prestação de Contas e Monitoramento | Especificação das peças de monitoramento e prestação de contas da CAPES (`CGT_RELATORIOS` e API `/api/relatorios`), regra dos 80%, dossiê individual de pedidos e formatos de exportação. |
| [**ACESSIBILIDADE.md**](ACESSIBILIDADE.md) | Conformidade e UX Inclusiva | Implementação de e-MAG 3.1, WCAG 2.1 nível AA e LBI (Lei 13.146/2015) via `acessibilidade.js`, VLibras, escala tipográfica em `rem`/`%`, alto contraste, exceções registradas e conferência E2E. |
| [**FRONTEND_SCRIPTS.md**](FRONTEND_SCRIPTS.md) | Padronização e Dependências Frontend | Estrutura modular em `public/assets/js/`, ordem canônica de carregamento nas 21 páginas HTML, matriz de scripts e geradores de sincronia em `scripts/`. |
| [**MULTI-REDE.md**](MULTI-REDE.md) | Registro de Decisão Arquitetural (ADR) | Isolamento multi-inquilino por `rede_id` em tabelas relacionais compartilhadas no PostgreSQL, fluxos de autenticação JWT/cookie e onboarding de redes. |
| [**onda6_auditoria_normativa_externa.md**](onda6_auditoria_normativa_externa.md) | Onda 6 — Auditoria Normativa Externa | Reconciliação das normas externas (Portarias CAPES 37/2026, 33/2023, 59/2013, 202/2017, 5/2017), validação da equação do item 14.3 no PDF original (F-02), batimento completo do Anexo VII (F-12) e pendências externas (SIPREC/Formulário D1–D7/N-02). |
| [**RESPOSTAS_DUVIDAS_OPERACIONAIS_E_NORMATIVAS.md**](RESPOSTAS_DUVIDAS_OPERACIONAIS_E_NORMATIVAS.md) | Dúvidas Operacionais, Governança e Orçamento | Análise item a item (18 questões) confrontando código atual, Proposta GAIA, Edital nº 13/2025 e dados abertos (CAPES/Sucupira, CNPq, FAPs e SIGAA). |

---

## Princípios de Governança da Documentação

1. **Fonte Única da Verdade**: Regras de negócio e alterações estruturais devem ser refletidas nestas especificações com base no código e no esquema vigente do banco de dados.
2. **Separação de Preocupações**:
   - `ARQUITETURA.md` define **como** os contêineres, módulos e integrações se organizam.
   - `ESPECIFICACAO.md` define **o quê** o sistema expõe (telas, rotas, papéis, hooks e jobs).
   - `SCHEMA.md` define a **estrutura e tipagem dos dados** no PostgreSQL, Pydantic e formulários.
   - `RELATORIOS.md` define o **fluxo temporal, completude e prestação de contas**.
   - `FRONTEND_SCRIPTS.md` define a **organização e carregamento dos scripts e estilos do frontend**.
   - `ACESSIBILIDADE.md` define os **padrões, estado real e verificações de acessibilidade**.
   - `MULTI-REDE.md` registra a **decisão estrutural de particionamento multi-tenant por `rede_id`**.
