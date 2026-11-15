# Isolamento multi-inquilino por `rede_id` — registro de decisão

**Status: decidido e implementado.** Registro fechado em 2026-08-16 na
migração para FastAPI + PostgreSQL.

Este arquivo responde uma pergunta que o README não faz: **por que isolamento
por `rede_id` na tabela `colecoes_documentos`, e não banco separado por
cliente nem schema separado**. A resposta muda decisões futuras — onboarding,
exportação, exclusão por fim de contrato — e é a primeira coisa que alguém
questiona ao chegar.

## A decisão

O dado semi-estruturado de cada cliente mora em `colecoes_documentos` com
`rede_id` obrigatório. Dados relacionais estruturados (usuários, membros, redes)
ficam em tabelas próprias do PostgreSQL com `rede_id` como chave de partição
lógica. Nada de cliente mora sem `rede_id`.

## As três formas, e por que só uma serve

**1. Sem partição** — todos os documentos numa tabela, filtro por `rede_id`
opcional. Era o risco do modelo anterior (campo `rede` no documento Firestore).
O isolamento depende de *toda* consulta lembrar do filtro. Um `WHERE` esquecido
vaza dado de um cliente para outro.

**2. Banco ou schema separado por cliente** — isolamento máximo, custo
operacional multiplicado: N conexões, N conjuntos de migrações, N secrets.
Só compensa se cada cliente for grande e exigir isolamento contratual forte de
infraestrutura.

**3. `rede_id` como chave de partição lógica** — é a escolhida.

## Por que `rede_id` na mesma tabela

O isolamento vira **estrutural, não disciplinar**: `rede_id` é coluna NOT NULL
com restrição em nível de banco e validado pelo `security.py` antes de qualquer
query. Não há query bem ou mal escrita que alcance dado de outro inquilino sem
passar pelo token JWT, que carrega o `rede_id` do usuário autenticado.

O resto vem junto:

- **Exportar um cliente** é uma query `WHERE rede_id = ?`. **Apagar** é um
  `DELETE WHERE rede_id = ?` — LGPD e fim de contrato resolvidos sem varrer
  tabela por tabela.
- **Custo por cliente** é derivável de `COUNT(*) GROUP BY rede_id`.
- Consultas transversais (visão de fornecedor) são queries normais com
  `GROUP BY rede_id`, sem índice especial.

O preço: o schema da tabela `colecoes_documentos` é genérico (JSONB), então
validação de campos é responsabilidade da camada de serviço em Python, não do
banco.

## O que ficou no código

| onde | o que ficou |
|---|---|
| `app/core/security.py` | valida JWT, extrai `rede_id` e injeta no contexto de cada request; nenhum router faz query sem ele |
| `app/routers/legacy_genericos.py` | CRUD REST unificado para coleções semi-estruturadas; valida coleção contra `COLECOES_VALIDAS` (50 coleções) e aplica validação Pydantic v2 (`_validar_documento_colecao`) antes de persistir |
| `public/assets/js/rotas.js` | resolve a rede pelo **primeiro segmento** do caminho: `global.qaleph.com/{rede}/{modulo}`. Sem prefixo, sem `/rede-{nome}` |
| `public/assets/js/db.js` | único ponto do frontend que sabe qual `rede_id` usar; módulos pedem `carregar('beneficiarios')` sem saber o caminho |
| `public/assets/js/gate.js` | descobre o vínculo antes de qualquer query e mostra a tela certa a quem não tem |
| `app/routers/redes.py` | criação de rede via `/api/redes` pela tela `/plataforma`; nenhuma rede nasce por script |
| migrações Alembic | `app/db/migrations/versions/` — migration inicial `c0ffee0001ab` cria o esquema completo; toda nova alteração versionada em sequência; `rede_id` é NOT NULL em todas as tabelas de cliente |

## Isolamento por coleção x tabela relacional

O sistema tem dois tipos de dado:

**Semi-estruturado** (`colecoes_documentos`): coleções como `beneficiarios`,
`mobilidade`, `convenios`, `planos` etc. — conteúdo variável por coleção,
consultado por `rede_id + colecao + doc_id`. O JSONB guarda o documento completo;
a camada de serviço valida os campos obrigatórios conforme SCHEMA.md.

**Relacional** (tabelas próprias): `redes`, `usuarios`, `membros`, `arquivos`,
`colecoes_documentos` em si. São entidades de plataforma com esquema fixo,
índices próprios e relacionamentos declarados no Alembic.

A separação é deliberada: juntar tudo em JSONB perderia integridade referencial
nos relacionamentos de plataforma; juntar tudo em tabelas relacionais exigiria
migração a cada novo campo de domínio.

## Onboarding de rede

`POST /api/redes` cria o registro em `redes` e o primeiro membro com papel
`comite_administrativo`. As coleções semi-estruturadas nascem no primeiro dado
real — não há documentos-sentinela nem semeadura prévia.

Carga inicial obrigatória após onboarding: metas dimensionais (sem as quais o
cálculo de progresso recusa gravar) e o diagnóstico de cada IES.
