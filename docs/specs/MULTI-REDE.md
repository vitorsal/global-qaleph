# Isolamento multi-inquilino por `rede_id` — registro de decisão

**Status: consolidado e implementado em PostgreSQL relacional.** Registro atualizado em novembro de 2026
após migração integral de coleções semi-estruturadas para tabelas relacionais tipadas.

Este arquivo responde uma pergunta que o README não faz: **por que isolamento
por `rede_id` em tabelas relacionais compartilhadas, e não banco separado por
cliente nem schema separado por cliente**. A resposta muda decisões futuras — onboarding,
exportação, exclusão por fim de contrato — e é a primeira coisa que alguém
questiona ao chegar.

## A decisão

Todos os dados de cada cliente moram em **tabelas relacionais do PostgreSQL** (87 tabelas)
com coluna `rede_id` obrigatória (`NOT NULL`, indexada e com integridade referencial).
O antigo armazém JSONB genérico (`colecoes_documentos`) foi completamente descontinuado
e removido (migration `2d3ae1f2a3b4`). Nada de cliente mora sem `rede_id`.

## As três formas, e por que só uma serve

**1. Sem partição** — todos os documentos numa tabela sem chave de tenant, filtro opcional.
O isolamento depende de *toda* consulta lembrar do filtro. Um `WHERE` esquecido
vaza dado de um cliente para outro.

**2. Banco ou schema separado por cliente** — isolamento máximo, custo
operacional multiplicado: N conexões, N pools, N migrações em paralelo, N secrets.
Só compensa se cada cliente for grande e exigir isolamento contratual forte de
infraestrutura física.

**3. `rede_id` como chave de partição lógica em tabelas relacionais** — é a escolhida.

## Por que `rede_id` nas tabelas relacionais

O isolamento vira **estrutural, não disciplinar**: `rede_id` é coluna NOT NULL
com restrição em nível de banco e validado pelo `security.py` antes de qualquer
query. Não há query bem ou mal escrita que alcance dado de outro inquilino sem
passar pelo token JWT, que carrega o `rede_id` do usuário autenticado.

O resto vem junto:

- **Exportar um cliente** é uma query `WHERE rede_id = ?`. **Apagar** é um
  `DELETE WHERE rede_id = ?` cascateado pelas FKs — LGPD e fim de contrato resolvidos
  com precisão transacional.
- **Custo por cliente** é derivável de `COUNT(*) GROUP BY rede_id`.
- **Integridade referencial estrita**: FKs entre entidades (`pedidos` -> `membros_rede`,
  `despesas` -> `orcamento_envelopes`, etc.) com garantia ACID.
- Consultas analíticas e dashboards operam com índices B-Tree específicos por coluna,
  sem o overhead de busca genérica em documentos JSONB.

## O que ficou no código

| onde | o que ficou |
|---|---|
| `app/core/security.py` | valida JWT, extrai `rede_id` e injeta no contexto de cada request; nenhum router faz query sem ele |
| `app/routers/colecoes_relacionais.py` | adaptador REST de compatibilidade para endpoints que leem/gravam coleções lógicas, persistindo diretamente nas tabelas relacionais correspondentes |
| `public/assets/js/rotas.js` | resolve a rede pelo **primeiro segmento** do caminho: `global.qaleph.com/{rede}/{modulo}`. Sem prefixo, sem `/rede-{nome}` |
| `public/assets/js/db.js` | único ponto do frontend que sabe qual `rede_id` usar; módulos pedem `carregar('beneficiarios')` sem saber o caminho |
| `public/assets/js/gate.js` | descobre o vínculo antes de qualquer query e mostra a tela certa a quem não tem |
| `app/routers/redes.py` | criação de rede via `/api/redes` pela tela `/plataforma`; nenhuma rede nasce por script |
| migrações Alembic | `app/db/migrations/versions/` — cadeia contínua de migrações estruturais; `2d3ae1f2a3b4` removeu a tabela genérica `colecoes_documentos`; `rede_id` é NOT NULL em todas as tabelas de cliente |

## Modelo Relacional Unificado

Ao contrário da fase inicial que combinava documentos semi-estruturados (`colecoes_documentos`)
e tabelas fixas, a arquitetura agora é **100% relacional**:

- **87 tabelas SQL tipadas**: Entidades de negócio (bolsas, missões, acordos, produção, orçamento, governança, etc.) possuem colunas com tipos de dados canônicos (`Date`, `Numeric`, `UUID`, `Integer`, `String`).
- **Integridade e Validação**: Relacionamentos formais com `FOREIGN KEY`, `ON DELETE CASCADE` ou `RESTRICT`, além de `CheckConstraint` para regras e status válidos.
- **Performance**: Índices compostos cobrindo `(rede_id, ...)` para buscas otimizadas em todos os módulos e dashboards analíticos.

## Onboarding de rede

`POST /api/redes` cria o registro em `redes` e o primeiro membro com papel
`comite_administrativo`. As coleções semi-estruturadas nascem no primeiro dado
real — não há documentos-sentinela nem semeadura prévia.

Carga inicial obrigatória após onboarding: metas dimensionais (sem as quais o
cálculo de progresso recusa gravar) e o diagnóstico de cada IES.
