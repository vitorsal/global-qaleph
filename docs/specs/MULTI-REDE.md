# Isolamento multi-inquilino por `rede_id` — registro de decisão

**Status: consolidado e implementado em PostgreSQL 17 relacional.**

Este documento registra a decisão arquitetural de **isolamento por `rede_id` em tabelas relacionais compartilhadas**, em vez de banco separado por cliente ou schema separado por cliente.

## A decisão

Os dados de cada rede cliente residem em **tabelas relacionais do PostgreSQL 17** (92 tabelas e 12 views no banco vigente) com coluna `rede_id` obrigatória (`NOT NULL`, indexada e com integridade referencial para `painel_config.rede_id` ou chaves estrangeiras compostas) nas tabelas de escopo de rede.

## As três alternativas avaliadas

1. **Sem partição** — tabelas sem chave de inquilino e filtro opcional. O isolamento depende de toda consulta aplicar o filtro manualmente; um `WHERE` omitido expõe dados entre clientes.
2. **Banco ou schema separado por cliente** — isolamento físico por cliente, com custo operacional multiplicado (N pools de conexão, N execuções de migrações Alembic e N conjuntos de segredos/backups independentes).
3. **`rede_id` como chave de partição lógica em tabelas relacionais** — adotada pelo sistema.

## Por que `rede_id` nas tabelas relacionais

O isolamento é estrutural em banco e aplicação: `rede_id` é validado pela camada de segurança (`app/core/security.py`) antes da execução das operações de negócio, utilizando o identificador do token JWT (via header `Authorization: Bearer` ou cookie HttpOnly `cgt_session`) e o vínculo ativo em `membros_rede`.

Consequências operacionais:

- **Exportação e exclusão por cliente**: consultas filtram por `WHERE rede_id = ?`, e a exclusão cascateada pelas chaves estrangeiras atende à LGPD e ao encerramento de contrato.
- **Métricas por cliente**: deriváveis diretamente com agregações por `rede_id`.
- **Integridade referencial**: chaves estrangeiras entre entidades (como `diagnostico_ies`, `tema`, `projeto`, `orcamento`, `repasses`, `bolsas_mobilidade`, `pedidos` e `arquivos`) têm validação nativa e garantia transacional ACID.
- **Desempenho analítico**: consultas operam sobre índices B-Tree por coluna e views analíticas (`vw_analitico_*`, `vw_cumprimento_*`, `vw_equidade_ppg_ies`, `vw_uso_cartao_dia_mes`).

## Implementação atual no código

| Onde | O que faz |
|---|---|
| `app/core/security.py` | Valida JWT (Bearer ou cookie `cgt_session`), resolve `resolver_contexto_acesso`, verifica pertencimento ativo em `membros_rede` (`verificar_pertencimento_rede`, `exigir_membro_da_rede`) e impõe RBAC/escopo (`exigir_papeis`, `exigir_escopo_ies`). |
| `app/routers/colecoes_relacionais.py` | Expõe CRUD REST em `/api/{rede}/{colecao}` para 16 coleções relacionais mapeadas a modelos SQLAlchemy e validadas por `SCHEMAS_RELACIONAIS` (`app/schemas/colecoes_onda0.py`). |
| `public/assets/js/core/rotas.js` | Resolve a rede pelo primeiro segmento do caminho (`/{rede}/{modulo}`), parâmetro `?rede=`, `document.referrer`, `sessionStorage` (`cgt_rede_ativa`), `localStorage` (`cgt_sessao`) ou mapa `window.QALEPH_DOMINIOS`. |
| `public/assets/js/core/db.js` | Ponto único do frontend que consulta `/api/...` com a rede ativa e normaliza as coleções para os módulos (`CGT.carregar`, `CGT.carregarDoc`, `CGT.configRede`). |
| `public/assets/js/core/gate.js` | Verifica existência da rede (`GET /api/redes/{rede}`) e sessão (`GET /api/auth/me?rede={rede}`), exibindo login Google OAuth/administrativo ou aviso de bloqueio/sem vínculo. |
| `app/routers/redes.py` e `app/services/redes_service.py` | Provisiona redes via `POST /api/redes/` (restrito ao perfil `plataforma`) na tela `/plataforma`; `app/main.py` garante idempotentemente a rede piloto `demo` na inicialização. |
| `app/db/migrations/versions/` | Cadeia contínua de 87 revisões Alembic até o head `k2f3a4b5c6d7`. |

## Onboarding de rede

`POST /api/redes/` (somente perfil `plataforma`) realiza em transação:

1. Insere/atualiza o registro em `redes` (`id`, `nome`, `ativa = TRUE`, `config` JSONB com `sigla`, `descricao`, `ies_coordenadora`, `vigencia`, `plano`, `modulos` e `contrato_fim`).
2. Cria o registro correspondente em `painel_config`.
3. Cria o usuário em `usuarios` (se ainda não existir) e grava o primeiro vínculo em `membros_rede` com papel `comite_administrativo` e histórico inicial `criacao_rede`.
4. Dispara o evento `membros` via `app.core.events.dispatch` e envia e-mail de convite ao administrador inicial.
