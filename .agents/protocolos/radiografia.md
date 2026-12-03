# PROTOCOLO DE RADIOGRAFIA INTEGRAL E AUDITORIA ESTÁTICA

## REGRAS ABSOLUTAS DE EXECUÇÃO (LEIA ANTES DE INICIAR)
1. **MODO ESTRITAMENTE SOMENTE LEITURA:** NÃO altere, crie, renomeie ou exclua nenhum arquivo do repositório (exceto a criação do entregável final `docs/gerado/INVENTARIO_INTEGRAL_GAIA_POS_FIX3.md` e a atualização de `docs/gerado/SCHEMA.md` / `docs/gerado/ARQUITETURA.md` quando aplicável).
2. **PROIBIÇÃO TOTAL DE RESUMOS OU OMISSÕES:** Você está proibido de usar expressões como `"etc."`, `"entre outros"`, `"demais campos"`, `"similar ao anterior"` ou `"omitido por brevidade"`. Liste **100%** dos itens encontrados em cada arquivo.
3. **PROIBIÇÃO TOTAL DE INFERÊNCIA OU INVENÇÃO:** Documente exclusivamente o que está explicitamente escrito no código-fonte. Se algo não existir ou estiver ausente, escreva explicitamente `NÃO ENCONTRADO` ou `AUSENTE`.
4. **METODOLOGIA DE EXTRAÇÃO:** Inspecione diretamente os arquivos em `app/` e `public/` (usando scripts Python locais somente leitura ou busca estruturada em AST/regex se necessário para garantir 100% de cobertura sem perda de linhas).
5. **CLASSIFICAÇÃO DE PROTEÇÃO DE DOMÍNIO:** Para qualquer coluna com domínio controlado (enums, opções fixas), classifique obrigatoriamente o nível de proteção com um dos marcadores abaixo:
   - `[DB]` — protegido por `CheckConstraint` no banco de dados;
   - `[ORM]` — protegido apenas por `Enum` SQLAlchemy (sem DDL no banco);
   - `[SCHEMA]` — protegido apenas por validador Pydantic (`Field(pattern=...)`, `@field_validator`);
   - `[FRONTEND]` — protegido apenas por select/radio no formulário (contornável via API direta);
   - `[SEM_PROTEÇÃO]` — campo livre sem nenhuma restrição de domínio.

---

## ENTREGÁVEL OBRIGATÓRIO
Gerar o arquivo **`docs/gerado/INVENTARIO_INTEGRAL_GAIA_POS_FIX3.md`** contendo exatamente as **9 seções** abaixo:

---

### SEÇÃO 0 — MAPA DE DEPENDÊNCIAS E IMPORTS
Antes de qualquer inspeção de conteúdo, execute varredura de imports em `app/`:
1. **Grafo de imports entre módulos internos:** Para cada arquivo `.py` em `app/`, liste todos os `from app.X import Y` e `import app.X`. Identifique módulos importados por outros mas **nunca chamados** (definidos mas sem uso evidenciado).
2. **Validadores definidos vs. chamados:** Liste todos os `@field_validator`, `@model_validator` e funções `validar_*` / `normalizar_*` declarados em `app/schemas/`. Para cada um, verifique se o schema que o contém é efetivamente usado em alguma rota (`app/routers/`). Marque como `VALIDADOR_ÓRFÃO` qualquer validador cujo schema não apareça em nenhum endpoint.
3. **Services e helpers não roteados:** Liste todos os arquivos em `app/services/` e funções públicas neles definidas. Para cada função, registre se é chamada por algum router, hook, job ou lifespan — ou marque `FUNÇÃO_NÃO_UTILIZADA`.

---

### SEÇÃO 1 — BANCO DE DADOS, MODELS ORM, CONSTRAINTS, VIEWS E MIGRATIONS
Inspecione todos os arquivos em `app/models/`, `app/db/migrations/versions/` e `app/main.py`:
1. **Tabela de Models ORM Ativos:** Para cada classe ORM, liste nome da classe, arquivo de origem, nome da tabela (`__tablename__`) e uma tabela completa com **todas as colunas** (`nome`, `tipo SQLAlchemy`, `nullable`, `default / server_default`, `primary_key`, `unique`, `ForeignKey + ondelete`).
2. **Constraints e Índices:** Liste 100% das `CheckConstraint`, `UniqueConstraint` e `Index` de cada tabela (com o nome exato da constraint e sua expressão SQL). Para tabelas sem nenhuma constraint, registre explicitamente `SEM CONSTRAINTS`.
3. **Colunas String sem FK que referenciam IDs de outras tabelas:** Inspecione todas as colunas do tipo `String` ou `Text` cujo nome termine em `_id`, `_arquivo`, `_uuid`, `_ref` ou similar e que **não** sejam declaradas como `ForeignKey`. Liste 100% desses casos com tabela, coluna e tabela referenciada presumida. Classifique como `INTEGRIDADE_REFERENCIAL_AUSENTE`.
4. **Colunas JSONB — schema esperado:** Para cada coluna do tipo `JSONB` ou `JSON`, liste: tabela, coluna, e o schema esperado do conteúdo (chaves, tipos, estrutura) conforme documentado em código, comentários ou uso nos routers/schemas. Se não houver documentação, registre `SCHEMA_JSONB_INDOCUMENTADO`.
5. **Schemas com `ConfigDict(extra='allow')` ou `model_config = ConfigDict(extra='allow')`:** Liste todos os schemas Pydantic com essa configuração. Para cada um, indique se os campos extras têm colunas correspondentes no ORM — ou marque `RISCO_PERDA_SILENCIOSA` quando não houver correspondência.
6. **Views SQL e Tabelas sem ORM:** Liste todas as `CREATE OR REPLACE VIEW` executadas no `lifespan` de `app/main.py` e quaisquer tabelas criadas nas migrations que não possuam Model ORM (ex.: `redes`, `colecoes_documentos`).
7. **Cadeia de Migrations Alembic:** Liste em ordem cronológica 100% dos arquivos em `app/db/migrations/versions/` com `arquivo`, `revision`, `down_revision` e resumo técnico das DDLs executadas, confirmando se há `head` único ou ramificações.

---

### SEÇÃO 2 — VALIDAÇÕES, SCHEMAS PYDANTIC E REGRAS DE NEGÓCIO
Inspecione todos os arquivos em `app/schemas/` e funções de validação nos routers/services:
1. **Catálogo de Schemas (`Create`, `Update`, `Response` e auxiliares):** Para cada schema Pydantic, liste o arquivo, a classe, **todos os campos**, seus tipos exatos, valores `default`, obrigatoriedade (`obrigatório` vs `opcional`) e validadores (`@field_validator`, `@model_validator`, `Field(ge=..., le=..., pattern=...)`).
2. **Matriz de Paridade (Schema × ORM):** Compare cada par `SchemaCreate` / `SchemaUpdate` contra o respectivo Model ORM e liste:
   - Campos presentes apenas no Schema;
   - Campos presentes apenas no ORM;
   - Divergências de tipo ou obrigatoriedade.

---

### SEÇÃO 3 — TODAS AS ROTAS E ENDPOINTS DA API FASTAPI
Inspecione 100% dos arquivos em `app/routers/` e o registro de routers em `app/main.py`:
1. **Tabela Completa de Endpoints:** Para cada router, liste **todas as rotas** com: `Método HTTP`, `Path completo`, `Função handler`, `Schema de entrada`, `Schema de saída`, `Parâmetros Query aceitos` e `Parâmetros Query efetivamente aplicados no SQL` (destacando explicitamente qualquer parâmetro aceito na assinatura da função mas ignorado na query SQL).
2. **Origem do `rede_id` em cada rota de escrita:** Para cada endpoint de método `POST`, `PUT`, `PATCH` ou `DELETE` que acesse tabela com coluna `rede_id`, registre explicitamente de onde vem o `rede_id` usado na operação SQL: `PATH` (parâmetro de path), `TOKEN_JWT` (extraído do usuário autenticado), `BODY` (payload), `HARDCODED` ou `NÃO_APLICADO`. Marque como `RISCO_TENANT` qualquer rota onde o `rede_id` do token não é confrontado com o `rede_id` do path ou do recurso acessado.
3. **Rotas sem `rede_id` que acessam tabelas particionadas:** Identifique todas as rotas que **não recebem `rede_id`** (nem no path, nem no token) mas executam queries em tabelas que possuem coluna `rede_id`. Classifique como `VAZAMENTO_TENANT`.
4. **Rastreamento de Legado JSONB:** Identifique quais rotas ainda leem ou gravam na tabela `colecoes_documentos` (`legacy_genericos.py`) versus tabelas relacionais.

---

### SEÇÃO 4 — AUTOMAÇÕES, HOOKS, SCHEDULER, COLETORES E CALLABLES
Inspecione `app/main.py` (`lifespan`), `app/services/`, `app/routers/coletores.py`, `app/routers/functions.py`, `app/routers/uploads.py` e quaisquer módulos de background/eventos:
1. **Lifespan & Seed:** Liste todas as operações executadas no startup e shutdown da aplicação (migrations, DDLs idempotentes, views, seeds, inicialização de hooks e scheduler).
2. **Hooks / Event Listeners SQLAlchemy:** Liste 100% dos listeners registrados (`after_insert`, `after_update`, `after_delete`, etc.), em quais modelos/tabelas atuam e o que executam.
3. **Agendamentos (Scheduler) e Tarefas Assíncronas:** Liste todos os jobs agendados (intervalo/cron, função alvo, efeito no banco).
4. **Coletores e Functions (`POST /api/coletores/executar` e `POST /api/functions/{nome}`):** Liste 100% das funções/callables disponíveis, parâmetros esperados e tabelas afetadas.
5. **Fluxo de Arquivos e Uploads:** Liste todas as rotas de upload/download, regras de validação de MIME/tamanho e persistência na tabela `arquivos`.

---

### SEÇÃO 5 — TODOS OS FORMULÁRIOS, VARIANTES, CAMPOS E OPÇÕES (FRONTEND)
Inspecione integralmente `public/assets/js/cadastro-campos.js`, `public/assets/js/form-cadastro.js`, `public/assets/js/listas.js`, `public/assets/js/pedido-catalogo.js`, `public/assets/js/pedido-novo.js`, `public/assets/js/bolsa-novo.js` e quaisquer modais de formulário em HTML/JS:
1. **Roteamento de Submissão (`resolverEndpointRelacional` e `ALIASES_SSOT`):** Liste 100% do mapa `coleção/variante -> endpoint HTTP` e aliases.
2. **Inventário Exaustivo de Formulários:** Para cada formulário e cada variante (incluindo modais avulsos), liste:
   - Identificador técnico da coleção, variante e título exibido;
   - Tabela completa com **100% dos campos**: `nome_tecnico`, `label`, `tipo`, `obrigatório`, `readonly`, `condição de exibição (se houver)` e **100% das opções estáticas (`valor` e `label`) ou lista dinâmica vinculada**.
3. **Matriz de Paridade Tripla (Formulário × Schema Pydantic × Model ORM):** Para cada formulário/variante, aponte exatamente:
   - Campos enviados pelo formulário que **não existem** no Schema ou no ORM;
   - Campos obrigatórios no Schema/ORM que **estão ausentes** no formulário;
   - Incompatibilidades de tipo ou de valores de `enum`/`CheckConstraint` (ex.: minúsculo vs maiúsculo).

---

### SEÇÃO 6 — TODAS AS PÁGINAS HTML, CONTROLLERS, CARDS E GRÁFICOS
Inspecione 100% dos arquivos `.html` em `public/` e `.js` em `public/assets/js/`:
Para **cada página HTML** do sistema, documente:
1. **Caminho do arquivo HTML** e **todos os scripts `.js` carregados** (com versões/query strings).
2. **Todos os Endpoints de API consumidos** pela página/controllers (distinguindo `fetch` direto vs chamadas via `db.js` e marcando chamadas a endpoints legados/JSONB).
3. **Todos os Cards / KPIs / Badges / Tabelas:** Liste os IDs DOM, títulos/rótulos e classifique a **fonte de dados** de cada KPI com um dos marcadores:
   - `CALCULADO_NO_BACKEND` — valor vem de endpoint dedicado com query SQL;
   - `CALCULADO_NO_FRONTEND` — valor calculado por JS a partir de dados brutos já carregados;
   - `HARDCODED` — valor fixo no HTML ou JS;
   - `FONTE_INDETERMINADA` — ID DOM existe mas não foi possível rastrear a origem do dado.
4. **Todos os Gráficos e Visualizações:** Liste os IDs DOM dos containers, tipo de visualização (SVG inline, mapa mundi, barras CSS, radar, etc.), arquivo JS responsável pela renderização e métricas plotadas.
5. **Filtros Globais e Locais:** Informe se a página integra `CGT_FILTROS_GLOBAIS` (`ies`, `tema_id`, `ano`), quais filtros locais possui e se a filtragem ocorre via query SQL no backend ou filtragem em memória no cliente.

---

### SEÇÃO 7 — RELATÓRIO DE INCONSISTÊNCIAS E SMOKE CHECK ESTÁTICO
Com base nos dados extraídos nas Seções 0 a 6, gere uma matriz objetiva listando:
1. **Rotas chamadas pelo frontend que não existem no backend (risco de `404`).**
2. **Submissões de formulário incompatíveis com Schema Pydantic ou CheckConstraint do banco (risco de `422` ou `500`).**
3. **Chamadas remanescentes a endpoints depreciados ou coleções JSONB (`colecoes_documentos`).**
4. **Endpoints `GET` que aceitam `ies`, `tema_id` ou `ano` na assinatura mas não aplicam o filtro na query.**
5. **Divergências de contrato entre `db.js` / `form-cadastro.js` e os routers FastAPI.**
6. **Rotas de escrita sem verificação de autenticação ou sem confronto do `rede_id` do token com o recurso acessado (`RISCO_TENANT` e `VAZAMENTO_TENANT` da Seção 3).**
7. **Schemas com `ConfigDict(extra='allow')` cujos campos extras não têm coluna no ORM (`RISCO_PERDA_SILENCIOSA` da Seção 1).**
8. **Validadores declarados em schemas nunca utilizados em rotas (`VALIDADOR_ÓRFÃO` da Seção 0).**
9. **KPIs e cards com `FONTE_INDETERMINADA` (Seção 6, item 3).**
10. **Colunas String que referenciam IDs de outras tabelas sem FK declarada (`INTEGRIDADE_REFERENCIAL_AUSENTE` da Seção 1).**

---

### SEÇÃO 8 — RESUMO QUANTITATIVO DA RADIOGRAFIA
Apresente uma tabela final consolidada com a contagem exata de:
- Total de Models ORM e tabelas físicas;
- Total de Migrations Alembic (e hash do `head`);
- Total de Schemas Pydantic (discriminando quantos têm `extra='allow'`);
- Total de Endpoints FastAPI por método HTTP;
- Total de Hooks, Jobs e Callables;
- Total de Formulários e Variantes mapeados;
- Total de Páginas HTML, Cards/KPIs e Gráficos mapeados;
- Total de colunas JSONB com schema documentado vs. `SCHEMA_JSONB_INDOCUMENTADO`;
- Total de rotas classificadas como `RISCO_TENANT` ou `VAZAMENTO_TENANT`;
- Total de Inconsistências detectadas por categoria (confirmando `0` nos itens já saneados).
