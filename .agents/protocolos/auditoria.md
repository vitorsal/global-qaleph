# PROTOCOLO DE AUDITORIA DE CONFORMIDADE — SISTEMA QALEPH GLOBAL × REQUISITOS CANÔNICOS

## CONTEXTO DE EXECUÇÃO
O sistema **Qaleph Global** (rede piloto **GAIA**) apoia a **fase de execução** do programa CAPES-Global.edu. O foco desta auditoria é verificar integralmente se a implementação atual — retratada na radiografia técnica (`docs/gerado/INVENTARIO_INTEGRAL_GAIA_POS_FIX3.md`) — atende a **100% da especificação funcional e de dados** definida em `docs/specs/requisitos.md`, nas regras permanentes em `.agents/regras/` e na documentação gerada em `docs/gerado/`.

---

## INSUMOS E REGRAS ABSOLUTAS DE EXECUÇÃO

### Insumos obrigatórios
1. **Insumo Técnico (Radiografia):** `docs/gerado/INVENTARIO_INTEGRAL_GAIA_POS_FIX3.md` — arquivo gerado pelo Protocolo de Radiografia (`.agents/protocolos/radiografia.md`) contendo o inventário integral de banco de dados, models ORM, constraints, migrations, schemas Pydantic, validações, automações/hooks/jobs, rotas FastAPI, formulários, opções de selects/enums, páginas HTML, cards/KPIs, gráficos e inconsistências estáticas do sistema GAIA. Leia-o integralmente antes de iniciar qualquer seção.
2. **Especificação Funcional Canônica:** `docs/specs/requisitos.md` — fonte única de verdade funcional do projeto (visão geral, perfis e RBAC/LGPD, fluxos operacionais, cadastros base, Formulários `1.1` a `10.10`, Painéis/Dashboards `3.8.0` a `3.8.13`, Regras de Negócio `4.1` a `4.4`, Arquitetura/Integrações/RNF `5.1` a `5.5` e Apêndice A). Leia-o integralmente.
3. **Regras Permanentes e Documentação Gerada Complementar:**
   - `docs/gerado/SCHEMA.md` — dicionário de dados PostgreSQL 17, constraints `CHECK`, views analíticas, enums canônicos e mapeamento coleções/tabelas;
   - `.agents/regras/MULTI-REDE.md` — contrato permanente de isolamento multi-tenant por `rede_id`, autenticação JWT/cookie `cgt_session` e pertencimento em `membros_rede`;
   - `.agents/regras/ACESSIBILIDADE.md` — requisitos permanentes e critérios técnicos de e-MAG 3.1 / WCAG 2.1 nível AA / Lei 13.146/2015;
   - `docs/gerado/ARQUITETURA.md` — contrato de camadas (`app/routers/` → `app/services/` → `app/tasks/` → `app/models/` → `app/schemas/` → `app/core/`), trilha de auditoria e scheduler.
4. **Hierarquia entre fontes internas:** `docs/specs/requisitos.md` prevalece para escopo funcional (MVP vs. Pós-MVP), perfis, formulários, painéis, KPIs, regras de negócio, vedações e prazos. `SCHEMA.md`, `MULTI-REDE.md`, `ACESSIBILIDADE.md` e `ARQUITETURA.md` detalham os contratos técnicos de dados, isolamento, acessibilidade e arquitetura. Registre explicitamente qualquer divergência identificada entre as próprias fontes internas.

### Regras absolutas
5. **PROIBIÇÃO TOTAL DE RESUMOS OU OMISSÕES:** Não utilize expressões como `"etc."`, `"entre outros"`, `"demais itens"`, `"similar ao anterior"` ou `"omitido por brevidade"`. Analise e liste **100%** dos requisitos de `docs/specs/requisitos.md` e **100%** dos formulários, campos, opções, validações, rotas e painéis presentes em `docs/gerado/INVENTARIO_INTEGRAL_GAIA_POS_FIX3.md`.
6. **PROIBIÇÃO TOTAL DE INVENÇÃO OU INFERÊNCIA:** Baseie-se **estritamente** no conteúdo explícito da radiografia `docs/gerado/INVENTARIO_INTEGRAL_GAIA_POS_FIX3.md`, de `docs/specs/requisitos.md`, de `.agents/regras/` e de `docs/gerado/`. Se uma regra não constar nas especificações ou um elemento não existir na radiografia, declare explicitamente `NÃO CONSTA NOS REQUISITOS` ou `AUSENTE NO SISTEMA`.
7. **MARCADORES DE CLASSIFICAÇÃO OBRIGATÓRIOS:**
   - `CONFORME` — requisito integralmente refletido em banco, schema, validação, endpoint e formulário/painel;
   - `PARCIAL` — requisito refletido de forma incompleta ou divergente;
   - `AUSENTE NO SISTEMA` — campo, coluna, opção, regra, cálculo, endpoint, alerta ou visualização exigida em `docs/specs/requisitos.md` (ou regras/docs complementares) que não existe na radiografia;
   - `NÃO CONSTA NOS REQUISITOS` — elemento presente na radiografia sem lastro explícito em `docs/specs/requisitos.md` nem nas regras/docs complementares;
   - `[VALIDADO NO BACKEND E FRONTEND]` — `CheckConstraint`/validador Pydantic/regra de service **e** validação/restrição no formulário frontend;
   - `[VALIDADO APENAS NO FRONTEND]` — restrição apenas no JS/HTML do formulário (risco de contorno via chamada direta à API);
   - `[VALIDADO APENAS NO BACKEND]` — restrição apenas no banco/schema/service sem feedback ou trava preventiva equivalente no frontend (risco de 422/500 sem orientação clara ao usuário);
   - `[SEM VALIDAÇÃO]` — regra obrigatória sem trava efetiva no backend nem no frontend.
8. **ENTREGÁVEL OBRIGATÓRIO:** Gerar o arquivo **`docs/gerado/auditoria_requisitos_gaia.md`** em Markdown estruturado contendo exatamente as **5 seções** abaixo.

---

## ROTEIRO DE AUDITORIA EXAUSTIVA

### SEÇÃO 1 — COBERTURA FUNCIONAL E REGRAS DE NEGÓCIO (REQUISITOS × RADIOGRAFIA)
Confronte integralmente os blocos funcionais e normativos de `docs/specs/requisitos.md` com `docs/gerado/INVENTARIO_INTEGRAL_GAIA_POS_FIX3.md`, classificando cada item com os marcadores obrigatórios (`CONFORME`, `PARCIAL`, `AUSENTE NO SISTEMA`, `NÃO CONSTA NOS REQUISITOS`) e nível de validação:

1. **Perfis, Permissões, Segregação de Funções e LGPD (Seção 2 de `requisitos.md`):**
   - Cruze os 7 perfis (`plataforma`, `comite_administrativo`, `comite_gestor`, `coord_tema`, `representante_programa`, `responsavel_plano_acao`, `beneficiario`), regras de visibilidade por `rede_id`/IES/tema, acumulação de papéis, segregação de funções (vedação de autoaprovação e conflito de interesse/nepotismo) e privacidade LGPD (consentimento, minimização/hash de CPF, portabilidade e restrição de leitura de dados sensíveis).
2. **Escopo MVP vs. Pós-MVP e Fluxos Operacionais (Seções 3.1, 3.3, 3.5, 3.6 e 5.5 de `requisitos.md`):**
   - Audite os fluxos A (Estruturação Inicial da Rede e Termos), B (Indicação, Janelas, Reserva e Acompanhamento de Bolsas), C (Pedidos de Custeio, Repasses, Despesas, Cartão BB e Prestação de Contas) e D (Monitoramento das 7 Dimensões e Avaliações CAPES).
   - Verifique exportações (PDF/XLSX/CSV), importações assistidas e canais de notificação (in-app e e-mail).
3. **Painéis, Dashboards, KPIs e Visualizações (Seção 3.8 de `requisitos.md` — `3.8.0` a `3.8.13`):**
   - Audite 100% dos painéis (`Dimensão 1` a `Dimensão 7`, `/painel/`, `/orcamento/`, `/relatorios/`, `/plano-acao/`, `/estrutura/`, `/beneficiarios/` e `/minhas-bolsas/`), incluindo as telas diagnósticas (`3.8.6` / diagnóstico), filtros globais e locais (`CGT_FILTROS_GLOBAIS`: `ies`, `tema_id`, `ano` e filtros específicos), abas, cards/KPIs e gráficos.
   - Para cada KPI/card, registre a fonte observada na radiografia (`CALCULADO_NO_BACKEND`, `CALCULADO_NO_FRONTEND`, `HARDCODED`, `FONTE_INDETERMINADA`) e verifique se atende à regra da Seção `3.8` (séries históricas por ano/IES/tema, regra dos `>= 80%`, distribuição equitativa ponderada por PPGs, média dos últimos 4 anos em IoC, limites da amostra diagnóstica em D6 e saldos financeiros `Aprovado × Reservado/Empenhado × Executado × Devolvido`).
4. **Regras de Negócio Críticas e Validações Automáticas (Seção 4.1 de `requisitos.md` — Blocos A, B, C e D):**
   - **Bloco A (Elegibilidade e Restrições):** registro histórico e declarações dos coordenadores de tema e projeto, vínculo permanente/não aposentado/PPG vinculado, adimplência CAPES/CADIN, restrições de beneficiários e conflito de interesse.
   - **Bloco B (Duração, Fracionamento e Benefícios de Bolsas):** valide cada modalidade no exterior (Doutorado Sanduíche Exterior, Prof. Visitante Sênior, Prof. Visitante Júnior, Capacitação de Curta Duração) e no Brasil (Prof. Visitante no Brasil com até 3 períodos, Jovem Talento até 36 meses, Pós-Doutorado até 36 meses, Doutorado Sanduíche no Brasil), incluindo interstício, prazo de retorno de 60 dias, inadimplência e embarque antecipado.
   - **Bloco C (Regras Financeiras, Missões e Vedações):** estrutura de AUXPEs e instrumento do Comitê Gestor, cronograma/exercícios, cálculo automático de auxílio diário (7 a 20 dias, ½ diária no 1º e último dia), seguro-viagem US$ 90, classe tarifária, meio de pagamento exclusivo Cartão BB Pesquisa/CAPES função crédito, contrapartidas obrigatórias, FAPs e **todas as vedações de custeio listadas na Seção 4.1.C** (verificadas item a item).
   - **Bloco D (Prazos Normativos de Governança e Prestação de Contas):** cálculo automático de datas limite a partir da assinatura/envio do Termo de Outorga (ata inicial de 60 dias, relatórios anuais, avaliação intermediária 2º ano, avaliação final, prestações de contas anuais e final, devolução via GRU).
5. **Máquina de Estados, Trilha de Auditoria e Régua de Alertas (Seções 4.2, 4.3 e 4.4 de `requisitos.md`):**
   - Confronte os estados de Pedido/Indicação de Bolsa, etapas de Prestação de Contas, eventos registrados em `auditoria_mutacao` e `auditoria_acesso_dados`, e cada item da Matriz Consolidada de Prazos/Régua de Alertas (`4.4`) com os hooks, listeners e jobs `APScheduler` da radiografia.

---

### SEÇÃO 2 — CONFORMIDADE DE MODELOS, FORMULÁRIOS, SELECTS E VALIDAÇÕES
Audite **100%** das entidades da Seção `3.4` e **100%** dos formulários e variantes da Seção `3.7` de `docs/specs/requisitos.md` (`Formulário 1.1` até `Formulário 10.10`) contra `docs/gerado/INVENTARIO_INTEGRAL_GAIA_POS_FIX3.md` e `docs/gerado/SCHEMA.md`:

1. **Inventário Completo de Conformidade por Formulário (`1.1` a `10.10`):**
   - Para **cada** formulário e variante (`1.1`–`1.10`, `2.1`–`2.5`, `3.1`–`3.3`, `4.1`–`4.3`, `5.1`–`5.5`, `6.1`–`6.2`, `7.1`–`7.2`, `8.1`–`8.3`, `9.1`–`9.12`, `10.1`–`10.10`):
     - Cruze todos os campos especificados em `requisitos.md` contra o formulário frontend (`cadastro-campos.js` / `campos/*.js` / modais específicos), o Schema Pydantic (`Create` / `Update`) e o Model ORM / tabela PostgreSQL (`SCHEMA.md` e Seção 1 da radiografia).
     - Liste explicitamente: campos `CONFORME`, `PARCIAL`, `AUSENTE NO SISTEMA` (no frontend, schema ou banco) e `NÃO CONSTA NOS REQUISITOS` (campos extras sem lastro em `requisitos.md`).
2. **Conformidade de Selects, Enums e `CheckConstraint`:**
   - Cruze 100% das opções de selects, rádios e domínios descritos em `requisitos.md` (e nos 32 enums canônicos de `SCHEMA.md`) com as opções em `listas.js` / formulários e com os `CheckConstraint` / validadores Pydantic da radiografia.
   - Classifique o nível de proteção de cada regra e campo crítico (`[VALIDADO NO BACKEND E FRONTEND]`, `[VALIDADO APENAS NO FRONTEND]`, `[VALIDADO APENAS NO BACKEND]`, `[SEM VALIDAÇÃO]`).
3. **Saúde Estrutural de Schemas, Validadores e JSONB (Seções 0, 1 e 2 da Radiografia):**
   - Audite todos os itens marcados na radiografia como `VALIDADOR_ÓRFÃO`, `RISCO_PERDA_SILENCIOSA` (`extra='allow'`), `SCHEMA_JSONB_INDOCUMENTADO` e divergências de paridade (`Schema × ORM × Banco`, incluindo `DimensaoBaseline` ou tabelas sem ORM em `SCHEMA.md`).
   - Avalie o impacto funcional de cada item frente às exigências de `requisitos.md`.

---

### SEÇÃO 3 — SEGURANÇA, ISOLAMENTO MULTI-TENANT E INTEGRIDADE TÉCNICA
Audite os requisitos não funcionais (`requisitos.md` Seção 5) e os contratos das especificações canônicas internas (`MULTI-REDE.md`, `ACESSIBILIDADE.md`, `ARQUITETURA.md`, `SCHEMA.md`) frente à radiografia:

1. **Isolamento Multi-Tenant e Controle de Acesso (`MULTI-REDE.md` e `requisitos.md` Seções 2.3 e 5.4):**
   - Examine 100% dos itens `RISCO_TENANT` e `VAZAMENTO_TENANT` da radiografia.
   - Verifique todas as rotas de leitura e escrita quanto à validação do `rede_id` do JWT/cookie `cgt_session` contra o `rede_id` do path/payload/recurso e vínculo ativo em `membros_rede`, além da aplicação efetiva dos filtros de escopo (`ies`, `tema_id`, `ano`) nas queries SQL (identificando parâmetros aceitos na assinatura mas ignorados no SQL).
   - Verifique isolamento de anexos/arquivos (`arquivos`), exportações e coletores por rede.
2. **Segurança da Informação, LGPD e Trilha de Auditoria (`requisitos.md` Seções 4.3 e 5.5; `ARQUITETURA.md`):**
   - Verifique proteção de dados pessoais e sensíveis (CPF, dados bancários, passaporte, documentos comprobatórios), trilha de auditoria (`auditoria_mutacao` e `auditoria_acesso_dados` com contexto de usuário, papel e IP), segurança de uploads (MIME, tamanho, sanitização), segurança de URLs/coletores (SSRF) e CSP (`nginx.conf` / ausência de inline scripts).
3. **Integridade Referencial, Contratos API × Frontend e Acessibilidade (`SCHEMA.md`, `ARQUITETURA.md`, `ACESSIBILIDADE.md`):**
   - Audite todos os casos de `INTEGRIDADE_REFERENCIAL_AUSENTE` (colunas `_id`/`_arquivo`/`_uuid`/`_ref` sem FK declarada), chamadas a endpoints inexistentes (`404`), incompatibilidades de payload (`422`/`500`) e eventuais resíduos legados (`colecoes_documentos`).
   - Audite a conformidade com `.agents/regras/ACESSIBILIDADE.md` (e-MAG 3.1 / WCAG 2.1 AA: landmarks, `<h1>`, contraste, foco em modais/painéis, vazamento de listeners, `aria-hidden` em ícones decorativos, barra de acessibilidade, VLibras e `@media print`).

---

### SEÇÃO 4 — MATRIZ DE LACUNAS E INCONSISTÊNCIAS
Consolide **100%** das lacunas, divergências, riscos e itens sem validação identificados nas Seções 1, 2 e 3.

1. **Tabela Consolidada de Lacunas e Inconsistências:**
   | ID | Severidade | Origem (`requisitos.md` Seção/Item ou Spec Canônica) | Classificação | Diagnóstico no Sistema (tabela/coluna/schema/endpoint/JS) | Ajuste Backend / Banco | Ajuste Frontend / UX |
   |---|---|---|---|---|---|---|

   **Critérios de Severidade:**
   - `Crítica` — vazamento ou risco multi-tenant (`RISCO_TENANT` / `VAZAMENTO_TENANT`), exposição LGPD, falha de RBAC/segregação de funções ou violação grave sem trava;
   - `Alta` — regra de negócio obrigatória em `requisitos.md` ausente/quebrada, cálculo errado, risco de glosa/422/500 em fluxo principal, `[SEM VALIDAÇÃO]` em regra financeira/bolsa/prazo ou `[VALIDADO APENAS NO FRONTEND]` em domínio crítico;
   - `Média` — implementação `PARCIAL`, `VALIDADOR_ÓRFÃO`, `RISCO_PERDA_SILENCIOSA`, `SCHEMA_JSONB_INDOCUMENTADO`, `INTEGRIDADE_REFERENCIAL_AUSENTE`, `FONTE_INDETERMINADA` em KPI, filtro ignorado em query ou pendência de `ACESSIBILIDADE.md`;
   - `Baixa` — melhoria de UX, item `NÃO CONSTA NOS REQUISITOS` sem risco operacional, redundância de campo ou ajuste cosmético.

   **Inclusão obrigatória na matriz:**
   - Todos os itens `RISCO_TENANT` e `VAZAMENTO_TENANT` (`Crítica`);
   - Todos os itens `AUSENTE NO SISTEMA` e `PARCIAL` identificados nas Seções 1 a 3;
   - Todos os itens `[SEM VALIDAÇÃO]` e `[VALIDADO APENAS NO FRONTEND]` em regras financeiras, bolsas, prazos e permissões;
   - Todos os `VALIDADOR_ÓRFÃO`, `RISCO_PERDA_SILENCIOSA`, `SCHEMA_JSONB_INDOCUMENTADO`, `INTEGRIDADE_REFERENCIAL_AUSENTE` e KPIs `FONTE_INDETERMINADA`;
   - Todas as pendências abertas de `ACESSIBILIDADE.md`, `MULTI-REDE.md` e `SCHEMA.md`.

2. **Resumo Quantitativo da Auditoria:**
   | Categoria | Total | Crítica | Alta | Média | Baixa |
   |---|---|---|---|---|---|
   | Itens `CONFORME` | | — | — | — | — |
   | Itens `PARCIAL` | | | | | |
   | Itens `AUSENTE NO SISTEMA` | | | | | |
   | Itens `NÃO CONSTA NOS REQUISITOS` | | | | | |
   | Itens `[SEM VALIDAÇÃO]` | | | | | |
   | Itens `[VALIDADO APENAS NO FRONTEND]` | | | | | |
   | Itens `[VALIDADO APENAS NO BACKEND]` | | | | | |
   | Riscos `RISCO_TENANT` / `VAZAMENTO_TENANT` | | | | | |
   | `VALIDADOR_ÓRFÃO` | | | | | |
   | `RISCO_PERDA_SILENCIOSA` (`extra='allow'`) | | | | | |
   | `SCHEMA_JSONB_INDOCUMENTADO` | | | | | |
   | `INTEGRIDADE_REFERENCIAL_AUSENTE` | | | | | |
   | `FONTE_INDETERMINADA` (KPIs) | | | | | |
   | Pendências de `ACESSIBILIDADE.md` | | | | | |

---

### SEÇÃO 5 — PLANO DE EXECUÇÃO PRIORIZADO (ONDAS 1 A 5)
Ordene **todos** os IDs da Seção 4 em 5 ondas sequenciais, indicando para cada item o alvo provável (`[BE]` ou `[UX]`), dependência de onda anterior e garantia de compatibilidade com dados existentes:

- **Onda 1 — Segurança, Multi-tenant e LGPD (`Crítica` — bloqueante):**
  Todos os itens `RISCO_TENANT`, `VAZAMENTO_TENANT`, falhas de RBAC/segregação de funções, exposição de dados pessoais LGPD e lacunas críticas de auditoria de acesso/mutação. Nenhuma onda seguinte deve ser iniciada antes desta.
- **Onda 2 — Banco de Dados, Integridade Referencial & Migrations Alembic:**
  Colunas ausentes em tabelas existentes, novas tabelas quando exigidas por `requisitos.md`, FKs para `INTEGRIDADE_REFERENCIAL_AUSENTE`, `CheckConstraint` faltantes, saneamento de `SCHEMA_JSONB_INDOCUMENTADO` e reconciliação ORM × PostgreSQL (`SCHEMA.md`). Indicar `down_revision` esperado ou sequência lógica de migrations.
- **Onda 3 — Schemas Pydantic, Services, Hooks, Jobs & Validações Backend:**
  Conexão ou remoção justificada de `VALIDADOR_ÓRFÃO`, correção de `extra='allow'` (`RISCO_PERDA_SILENCIOSA`), novos `@field_validator`/`@model_validator`, regras de negócio em `app/services/` (bolsas, diárias, vedações, reserva, prestação de contas, máquina de estados), aplicação efetiva de filtros em queries SQL e jobs/régua de alertas.
- **Onda 4 — Formulários, Selects/Enums, Acessibilidade & Fluxos Frontend:**
  Campos ausentes ou divergentes nos formulários `1.1`–`10.10`, alinhamento de opções em `listas.js` / `build:enums`, migração de travas `[VALIDADO APENAS NO FRONTEND]` para o backend com feedback claro de UI, remoção/revisão de itens `NÃO CONSTA NOS REQUISITOS` e correção das pendências de `ACESSIBILIDADE.md`.
- **Onda 5 — Painéis, KPIs, Cálculos Automáticos & Relatórios:**
  Substituição de KPIs `HARDCODED` / `FONTE_INDETERMINADA` por agregações reais no backend (`CALCULADO_NO_BACKEND`), cálculo automático de prazos/marcos, regra dos `>= 80%`, distribuição equitativa ponderada por PPGs, média de 4 anos (IoC), telas diagnósticas e exportações/relatórios da Seção `3.5` e `3.8`.
