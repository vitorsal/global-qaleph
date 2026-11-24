# Especificações Técnicas e Normativas — QAleph Global

Este diretório centraliza os documentos canônicos de especificação, governança de dados, regras de negócio e registros de decisões arquiteturais do **QAleph Global (CAPES-Global.edu)**.

---

## Índice de Documentos

| Documento | Foco | Descrição |
|---|---|---|
| [**ARQUITETURA.md**](ARQUITETURA.md) | Arquitetura Geral & C4 Model | Diagramas C4 (Contexto, Containers, Componentes), fluxo de execução de requisições, modelo de persistência e governança de migrações Alembic. |
| [**ESPECIFICACAO.md**](ESPECIFICACAO.md) | Sistema e Telas | Catálogo de rotas/telas (incluindo página A4 `/cadastro` e perfil `/meus-dados`), máquina de estados dos pedidos de gasto, governança de acesso por coleção, rotas REST da API e tarefas em segundo plano. |
| [**SCHEMA.md**](SCHEMA.md) | Modelo e Dicionário de Dados | Dicionário canônico das 91 tabelas relacionais em PostgreSQL (`app/models/`), detalhamento de campos, validações Pydantic v2 (`app/schemas/`) e dispositivos normativos. |
| [**RELATORIOS.md**](RELATORIOS.md) | Prestação de Contas e Monitoramento | Especificação das peças de monitoramento da CAPES (Relatório Anual, Avaliação Intermediária, Avaliação Final, Indicadores e Prestação de Contas Financeira). |
| [**ACESSIBILIDADE.md**](ACESSIBILIDADE.md) | Conformidade e UX Inclusiva | Diretrizes técnicas de atendimento ao e-MAG 3.1 e WCAG 2.1 nível AA, conformidade com a Lei Brasileira de Inclusão (Lei 13.146/2015), VLibras, leitor de tela e alto contraste. |
| [**FRONTEND_SCRIPTS.md**](FRONTEND_SCRIPTS.md) | Padronização e Dependências Frontend | Ordem canônica de scripts globais (`theme`, `i18n`, `acessibilidade`, `auth`, `tabelas`, `cadastro-page`, dashboards e layout A4), matriz de dependências e roadmap de migração MPA para bundler. |
| [**MULTI-REDE.md**](MULTI-REDE.md) | Registro de Decisão Arquitetural (ADR) | Justificativa técnica do isolamento multi-inquilino por `rede_id` em tabela única versus banco separado por cliente ou schema separado. |
| [**TIPOGRAFIA_REM.md**](TIPOGRAFIA_REM.md) | Tipografia e Escala rem | Escala tipográfica padronizada em `rem`, fontes Inter e JetBrains Mono e integração com o widget de acessibilidade. |
| [**REFATORACAO_CSS.md**](REFATORACAO_CSS.md) | Refatoração de CSS e Remoção de Inline | Plano por tarefas e prompt de execução para consolidar a camada CSS global, remover estilos inline (HTML/JS) e avaliar `style-src` no CSP. |

---

## Princípios de Governança da Documentação

1. **Fonte Única da Verdade**: Regras de negócio alteradas na aplicação devem ser refletidas nestas especificações para manter alinhamento estrito com os editais da CAPES e auditorias de órgãos de controle.
2. **Separação de Preocupações**:
   - `ESPECIFICACAO.md` define **o quê** o sistema expõe (telas, rotas, hooks e jobs).
   - `SCHEMA.md` define a **estrutura e tipagem dos dados**.
   - `RELATORIOS.md` define o **fluxo temporal e prestação de contas**.
   - `ACESSIBILIDADE.md` define os **padrões de acessibilidade**.
   - `MULTI-REDE.md` registra o **porquê das decisões estruturais**.
