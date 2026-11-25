# Especificação do QAleph Global

Este documento descreve o que o **QAleph Global (CAPES-Global.edu)** expõe hoje: infraestrutura, páginas e rotas HTTP, controle de acesso por papel (RBAC), máquina de estados de pedidos, endpoints REST da API, event hooks pós-escrita, tarefas agendadas e catálogos de referência.

Para a estrutura campo a campo das tabelas, views, schemas Pydantic e esquemas de formulário, consulte [`SCHEMA.md`](SCHEMA.md).

---

## 1. Arquitetura e Stack

O sistema executa em ambiente Docker Compose (`docker-compose.yml`) com 3 serviços:

1. **Proxy Reverso & Servidor Web (`qaleph_nginx`, `nginx:alpine`, porta 80)**: serve os arquivos estáticos de `public/`, realiza roteamento multi-rede e proxy reverso para `/api/*`, `/health` e `/uploads/*`.
2. **Backend API & Agendador (`qaleph_app`, Python 3.12, FastAPI + Uvicorn + SQLAlchemy 2.0 + APScheduler, porta 8000)**: autenticação Google OAuth2 / login administrativo dev, emissão e validação de JWT (Bearer ou cookie HttpOnly `cgt_session`), regras de negócio, event hooks em memória e tarefas agendadas.
3. **Banco de Dados (`qaleph_postgres`, PostgreSQL 17, porta 5432)**: **92 tabelas relacionais** (1.555 colunas) e **12 views**, com auditoria automática de mutação (`auditoria_mutacao`) e de leitura de dados pessoais (`auditoria_acesso_dados`).
4. **Armazenamento de Arquivos (`qaleph_uploads_data` -> `/app/uploads`)**: arquivos gravados com UUIDv4 e entregues via `GET /api/files/{id}` ou via Nginx `X-Accel-Redirect` em `/_protected_uploads/` após validação de JWT e vínculo com a rede em `GET /api/uploads-protegido/{rede}/{categoria}/{filename}`.

---

## 2. Telas, Páginas HTML e Roteamento Nginx

Uma rede é identificada pelo primeiro segmento da URL: `/{rede}/{modulo}` (resolvida por `public/assets/js/core/rotas.js` e `docker/nginx.conf`). Ao todo existem **21 arquivos HTML** em `public/`.

### 2.1 Páginas ativas

| Rota HTTP | Arquivo em `public/` | Descrição funcional |
|---|---|---|
| `/` ou `/index.html` | `/redes/index.html` | Portal público de entrada (`controllers/index.js` + `controllers/hero-widget.js`), seleção/entrada em rede e login. |
| `/plataforma` | `/redes/plataforma/index.html` | Console do administrador da plataforma (`controllers/plataforma.js`): listagem e criação de redes (`POST /api/redes/`), acompanhamento de chamados e disparo de coletores. |
| `/{rede}/painel` | `/redes/painel/index.html` | Painel de acompanhamento (`controllers/painel-inicio.js`): faixa de identidade da rede com régua de marcos CAPES, roteiro inicial quando a base está vazia, lista de pendências/atenção, checklist de conformidade com o Edital, resumo das 7 dimensões com radar D1–D6 + D7 e blocos de Temas Estratégicos e Orçamento. |
| `/{rede}/meus-dados` | `/redes/meus-dados/index.html` | Perfil e ficha cadastral do usuário autenticado na rede em folha A4 (`controllers/meus-dados.js`, endpoints `GET/PUT /api/membros/{rede}/meus-dados`), acessível pelo menu do avatar no cabeçalho. |
| `/{rede}/cadastro` | `/redes/cadastro.html` | Página de cadastro e edição em folha A4 (`controllers/cadastro-page.js` + `a4-style.css`), carregando dinamicamente qualquer um dos 38 esquemas de `CGT_CAMPOS` e 24 especializadores A4 (PEI/PDI, Governança por IES, Plano de Governança, Orçamento, Planos de Ação, Projetos, Riscos, Dimensões, etc.). |
| `/{rede}/dimensoes/{slug}` (e alias `/{rede}/dimensao/{slug}`) | `/redes/dimensoes/{slug}/index.html` | 7 páginas individuais das dimensões do Anexo III (`governanca`, `cooperacao`, `curriculo`, `casa`, `mobilidade`, `producao`, `setor-nao-academico`), cada uma combinando `dimensoes/*-dashboard.js` (ou `mapa-cooperacao.js`) e `controllers/dimensao.js`. |
| `/{rede}/diagnostico` | `/redes/diagnostico/index.html` | Matriz de maturidade D1–D7 por IES (`controllers/diagnostico.js`), 4 KPIs, validação normativa da composição da rede (4–6 IES & regiões) e regras de PPGs (itens 4.7–4.7.3), progresso dos 10 blocos, radar comparativo Base × Atual, tabela de PPGs por IDH-M, SWOT e infraestrutura. |
| `/{rede}/plano-acao` | `/redes/plano-acao/index.html` | Plano de Ação da Rede (`controllers/plano-acao.js`): barra de filtros (Tema, ODS, Políticas, Tipo, Status), painel de metas do Plano de Ação, acordeão por Tema Estratégico e modal de justificativa completa / não execução. |
| `/{rede}/estrutura` | `/redes/estrutura/index.html` | Hub de configuração da rede (`controllers/configuracoes.js`) com 3 abas: `Instituições e temas`, `Rateio orçamentário` e `Governança e comitês` (inclui gestão de membros via `cadastrarMembro`, `alterarMembro`, `desativarMembro` e `reenviarConvite`). |
| `/{rede}/orcamento` | `/redes/orcamento/index.html` | Painel Financeiro e Central de Pedidos (`controllers/orcamento.js`) com 3 abas: `Rubricas` (aviso de corte e duplicidades, funil do aprovado ao executado, execução por IFES e visão plurianual por Rede/Comitê/Temas), `Pedidos` (fila aguardando aprovação, histórico, fluxo de aprovação/devolução/rejeição/prestação de contas e painel lateral `#cp-painel`) e `Contrapartidas & FAPs`. |
| `/{rede}/relatorios` | `/redes/relatorios/index.html` | Relatórios e Prestação de Contas (`controllers/relatorios.js`): calendário e prontidão das 8 peças CAPES (`CGT_RELATORIOS`), documentos comprobatórios e seção `Solicitações Individuais` (dossiê individual e em lote de pedidos em PDF/XLSX/CSV). |
| `/{rede}/beneficiarios` | `/redes/beneficiarios/index.html` | Painel de Beneficiários (`controllers/beneficiarios.js`): 5 painéis analíticos (Prontidão Cadastral, Cobertura por IES, Situação das Bolsas, Diversidade/Ações Afirmativas e Integração Acadêmica ORCID/Lattes/OpenAlex), filtros múltiplos, tabela nominal e modal de ficha detalhada. |
| `/acessibilidade`, `/privacidade`, `/termos` (ou `/institucional/*.html`) | `/institucional/{acessibilidade,privacidade,termos}.html` | Páginas institucionais públicas com suporte a i18n (`pt-BR`, `en`, `es`, `fr`, `zh`). |

### 2.2 Redirecionamentos configurados no Nginx (`docker/nginx.conf`)

| Rota | Tipo | Destino |
|---|---|---|
| `/{rede}/dimensoes/?$` e `/{rede}/dimensao/?$` | HTTP 302 | `/{rede}/painel/` |
| `/{rede}/convenios`, `/{rede}/cooperacao`, `/redes/convenios` | HTTP 302 | `.../dimensoes/cooperacao/` |
| `/{rede}/mobilidade`, `/redes/mobilidade` | HTTP 302 | `.../dimensoes/mobilidade/` |
| `/{rede}/curriculo-internacional`, `/redes/curriculo-internacional` | HTTP 302 | `.../dimensoes/curriculo/` |
| `/{rede}/producao-cientifica`, `/redes/producao-cientifica` | HTTP 302 | `.../dimensoes/producao/` |
| `/{rede}/riscos`, `/{rede}/governanca`, `/redes/riscos` | HTTP 302 | `.../dimensoes/governanca/` |
| `/{rede}/comunicacao` | HTTP 301 | `/{rede}/dimensoes/governanca/` |
| `/{rede}/capes-pedidos` | HTTP 301 | `/{rede}/orcamento/` |
| `/{rede}/instrumentos` | HTTP 301 | `/{rede}/relatorios/` |
| `/{rede}/estrutura-da-rede`, `/{rede}/configuracoes` | HTTP 301 | `/{rede}/estrutura/` |

---

## 3. Papéis de Acesso (RBAC) e Governança de Coleções

O controle de acesso é aplicado no backend por `app/core/security.py` (JWT Bearer ou cookie HttpOnly `cgt_session`, consulta a `membros_rede`, `verificar_pertencimento_rede`, `verificar_papeis` e `exigir_escopo_ies`) e espelhado na interface por `public/assets/js/ui/nav.js` e `public/assets/js/core/db.js`.

### 3.1 Papéis vigentes

- **`plataforma`** (`usuarios.plataforma = true`): acesso irrestrito de administração da plataforma (criação de redes, chamados, disparo de coletores); em desenvolvimento (`ENVIRONMENT != production` ou `DEBUG = true`), pode simular qualquer papel via `POST /api/auth/dev-simular-papel`.
- **`comite_administrativo`**: gestão administrativa, aprovação/rejeição/devolução de pedidos, gestão de membros, orçamento, termos, relatórios e todas as dimensões (com seletor de escopo `Somente {IES}` / `Toda a rede` no frontend quando vinculado à IES coordenadora).
- **`comite_gestor`** (funções `comite_gestor_prpg` e `comite_gestor_ri`): gestão estratégica e financeira da rede, acompanhamento e deliberação de orçamento, planos, relatórios e pedidos.
- **`coord_tema`**: atuação focada no tema estratégico atribuído (`tema_id`), dimensões operacionais, plano de ação, orçamento e pedidos.
- **`representante_programa`**: operação restrita à sua IES (`ies_origem`, validado por `exigir_escopo_ies`) nas dimensões operacionais (`cooperacao`, `curriculo`, `casa`, `mobilidade`, `producao`, `setor-nao-academico`), `orcamento` e `relatorios` (dossiê de pedidos).
- **`responsavel_plano_acao`**: atuação restrita ao módulo `plano-acao` (bloqueado em `pedidos`, `beneficiarios` e `repasses`).
- **`beneficiario`**: acesso a `meus-dados`, leitura/criação/edição/exclusão (em rascunho) apenas dos próprios `pedidos` e visualização dos próprios dossiês em `relatorios` (bloqueado em `beneficiarios` e `repasses`).

### 3.2 Faixas de controle em `colecoes_relacionais.py` e `db.js`

- **Coleções exclusivas de plataforma (leitura/edição/exclusão; criação livre para usuário logado)**: `chamados`.
- **Submissão pública sem login**: `POST /api/{rede}/solicitacoes_comite_gestor` (leitura/exclusão restritas a `comite_administrativo` e `comite_gestor`).
- **Escrita administrativa em `colecoes_relacionais.py` (`comite_administrativo`, `comite_gestor`)**: `riscos`, `reunioes`, `termos`, `repasses`, `bolsas_cotas`, `beneficiarios`, `diagnostico_swot`.
- **Escrita operacional com escopo por IES (`comite_administrativo`, `comite_gestor`, `coord_tema`, `representante_programa`)**: `acolhimento_iah`, `propriedade_intelectual`, `documentos`, `comunicacao_ppgs`, `editais_internos`.
- **Escrita bloqueada na rota genérica `despesas`**: `POST/PUT /api/{rede}/despesas` retorna `HTTP 410 Gone`; o lançamento de despesas ocorre via `POST /api/orcamento/{rede_id}/registrar-despesa` (ou automaticamente pelo hook `fluxo_do_pedido` ao aprovar um pedido).

---

## 4. Máquina de Estados de um Pedido de Gasto

Os pedidos persistem na tabela `pedidos` (`app/models/acesso.py`, validados por `PedidoPayload` em `app/schemas/colecoes_onda0.py` e `app/schemas/pedidos.py`). Apenas `comite_administrativo`, `comite_gestor` e `plataforma` podem gravar estados de decisão (`STATUS_DECISAO_PEDIDO`: `aprovado`, `rejeitado`, `devolvido`, `prest_aprovada`, `prest_pendencia`, `em_execucao`, `executado`).

| Valor no banco | Rótulo na interface (`relatorios.js`) | Transições / Comportamento |
|---|---|---|
| `rascunho` | Rascunho — não enviado | Salvo pelo solicitante sem enviar para análise; pode ser excluído pelo próprio `beneficiario`. |
| `enviado` | Enviado — aguardando análise | Submetido para fila de análise; dispara criação/vínculo automático de `beneficiarios` e notificação ao comitê. |
| `em_analise` | Em análise pelo Comitê Administrativo | Em conferência pelo comitê decisor. |
| `aprovado` | Aprovado | Gera despesa automática (`PED-{pedido_id}`) em `despesas` via `fluxo_do_pedido` e calcula `prazo_prestacao` (`fim_do_uso + 5 dias`). |
| `devolvido` | Devolvido para correção | Retorna ao solicitante com `motivoDevolucao` para ajuste e reenvio. |
| `rejeitado` | Rejeitado | Encerrado negativamente com `motivoRejeicao`. |
| `prest_pendente` | Aprovado — prestação de contas pendente | Atribuído automaticamente pelo job diário `prestacao_pendente` quando `hoje >= prazo_prestacao`. |
| `prest_em_analise` | Prestação de contas em análise | Solicitante enviou os comprovantes via modal de prestação de contas. |
| `prest_pendencia` | Prestação de contas com pendência | Um ou mais comprovantes rejeitados pelo comitê; aguarda reenvio. |
| `prest_aprovada` | Prestação de contas aprovada | Prestação de contas conferida e concluída. |

---

## 5. Backend FastAPI: Routers, Hooks e Agendamentos

### 5.1 Routers REST (`app/routers/` — 22 módulos, 377 endpoints no OpenAPI)

| Router (`app/routers/`) | Prefixo principal | Qtd. endpoints | Escopo |
|---|---|---|---|
| `auth.py` | `/api/auth` | 9 | `config`, `csrf-token`, `google`, `login-admin`, `dev-simular-papel`, `logout`, `me`, `minhas-redes`, `hash-cpf`. |
| `redes.py` | `/api/redes` | 4 | Listagem (plataforma), leitura, criação de rede e definição de vigência. |
| `configuracoes.py` | `/api/configuracoes` | 2 | Leitura e atualização de `painel_config`. |
| `membros.py` | `/api/membros` | 13 | Cadastro, alteração, desativação, reenvio de convite, descarte de solicitação, hash CPF, solicitação pública CG, notificações, lembretes e `meus-dados`. |
| `governanca.py` | `/api/governanca` | 25 | Comitês e paridade, membros de comitê, compartilhamento de infraestrutura, ações de comunicação, marcos de governança, plano de governança e riscos. |
| `diagnostico.py` | `/api/diagnostico` | 16 | Diagnóstico por IES, blocos, submissão, progresso, resumo IDH-M, validação de composição/notas PPG, governança por IES (`semear`) e SWOT. |
| `planejamento.py` | `/api/planejamento` e `/api/rede` | 30 | Temas estratégicos, vínculo e validação de PPGs (`tema_ppg`), ações do plano de ação (`planos`) + sincronização de indicadores, PEI (`plano_acao_pei`), projetos da rede e porte agregado. |
| `indicadores.py` | `/api/indicadores` | 22 | Indicadores D1–D7 (`dimensao_indicador`), baselines (`dimensao_baseline_item`), alertas de metas 80%, assimetrias regionais, cobertura item 14.5, equidade PPG, visões por ODS/política/tema e `painel-consolidado`. |
| `cooperacao.py` | `/api/cooperacao` | 35 | Acordos de cooperação + estatísticas, bancas internacionais, cotutelas/dupla titulação + resumo PPG, projetos de cooperação, redes internacionais e visibilidade internacional. |
| `curriculo.py` | `/api/curriculo` | 12 | Dimensão 3 (IoC): disciplinas em língua estrangeira (com média de matriculados) e iniciativas curriculares. |
| `casa.py` | `/api/casa` | 17 | Dimensão 4 (IaH): ações de acolhimento, presença de estrangeiros (com contagem excluindo mobilidade) e eventos no campus. |
| `mobilidade.py` | `/api/mobilidade` | 24 | Dimensão 5: bolsas de mobilidade, diagnóstico de mobilidade (2017–2024), editais internos, missões de trabalho e execução. |
| `producoes.py` | `/api/producoes` | 15 | Dimensão 6: produções intelectuais, artigos, estatísticas, evolução anual, consolidado diagnóstico, resumo painel e propriedade intelectual. |
| `impacto.py` | `/api/impacto` | 11 | Dimensão 7: parceiros não acadêmicos, produções de impacto na sociedade e consolidado. |
| `orcamento.py` | `/api/orcamento` e `/api/rede` | 38 | Orçamento anual, catálogo de subrubricas, bolsas-cotas, contrapartidas (+ pré-carregamento e resumo), FAPs, despesas, repasses, parâmetros orçamentários, correções/estornos, resumo e teto. |
| `relatorios.py` | `/api/relatorios` | 10 | CRUD de registros de relatórios, status/completude das 5 peças, cumprimento de metas por IES (`vw_cumprimento_metas_ies`), envio com trava dos 80% e exportação (`json`/`csv`/`xlsx`/`pdf`). |
| `uploads.py` | `/api` | 5 | `POST /api/upload`, `GET /api/files/{id}` e 3 rotas legadas marcadas como `deprecated` (além da rota interna `/api/uploads-protegido/{rede}/{categoria}/{filename}`). |
| `lgpd.py` | `/api/lgpd` | 2 | Portabilidade (`GET .../portabilidade`) e eliminação/anonimização (`DELETE .../eliminacao`) de titular em `beneficiarios` com auditoria. |
| `coletores.py` | `/api/coletores` | 1 | `POST /api/coletores/executar` (disparo assíncrono restrito a `plataforma`). |
| `metadados.py` | `/api/metadados` | 3 | `GET /enums` (32 enums canônicos), `GET /politicas-publicas` e `GET /grandes-areas`. |
| `functions.py` | `/api/functions` | 1 | `POST /api/functions/{nome}` (`deprecated=True`), despachando 22 callables nomeados em `CALLABLE_REGISTRY`. |
| `colecoes_relacionais.py` | `/api/{rede}/{colecao}` | 80 | CRUD genérico (GET list, GET item, POST, PUT, DELETE) sobre 16 coleções relacionais (`riscos`, `reunioes`, `termos`, `despesas`, `repasses`, `comunicacao_ppgs`, `acolhimento_iah`, `propriedade_intelectual`, `documentos`, `editais_internos`, `bolsas_cotas`, `beneficiarios`, `diagnostico_swot`, `pedidos`, `chamados`, `solicitacoes_comite_gestor`). |
| `main.py` | `/` e `/health` | 2 | Metadados da API e healthcheck do PostgreSQL. |

### 5.2 Event Hooks Pós-Escrita (`app/services/hooks/hooks_init.py`)

Registrados no `lifespan` em `app/core/events.py` (9 handlers em 8 coleções):

- `chamados` → `on_chamado_resolvido` (`chamado_hooks.py`): notifica quando um chamado de suporte é resolvido.
- `despesas` → `on_despesa_escrita` (`despesa_hooks.py`): recalcula o valor `executado` na linha orçamentária correspondente.
- `pedidos` → `fluxo_do_pedido` e `notificar_pedido` (`pedido_hooks.py`): vincula/cria ficha em `beneficiarios`, garante acesso do beneficiário na rede ao sair de `rascunho`, calcula `prazo_prestacao`, cria despesa `PED-{id}` na aprovação e dispara notificações no sino e por e-mail em cada transição.
- `usuarios` → `notificar_cg` (`membro_hooks.py`): deriva atributos de autorização e notifica o Comitê Gestor quando um coordenador de tema é vinculado.
- `membros` → `avisar_cg_coord_tema_membro` (`membro_hooks.py`): notifica o Comitê Gestor sobre vínculo de coordenação de tema via cadastro de membro.
- `comunicacao_ppgs` → `on_link_ppg_cadastrado` (`ppg_hooks.py`): agrupa novos domínios de URLs de PPGs em `fila_receitas_dominio` / `fila_receita_ppg`.
- `beneficiarios` → `on_beneficiario_write` (`beneficiario_hooks.py`): avalia pendências de `orcid_id` e `lattes_id`.
- `producao_cientifica` → `on_producao_write` (`producao_hooks.py`): enriquece metadados por DOI consultando OpenAlex e Crossref.

### 5.3 Agendamentos (`app/tasks/scheduler.py`) e Coletores (`app/tasks/coletores/`)

O `APScheduler` registra **10 jobs** em horário UTC (referência BRT = UTC-3):

| Job ID | Módulo | Agendamento | Função |
|---|---|---|---|
| `ciclo_diario_coletores` | `app.tasks.cron.diario` | Diário às `SCHEDULE_HOUR:00` (padrão `05:00`) | Orquestrador dos coletores automáticos. |
| `cobrar_documento_membro` | `app.tasks.cron.cobrar_documento` | Diário `09:00 UTC` (06:00 BRT) | Cobra documento comprobatório de membro (regra dos 3 dias) e suspende/reativa acesso. |
| `marcar_prestacao_pendente` | `app.tasks.cron.prestacao_pendente` | Diário `09:30 UTC` (06:30 BRT) | Move pedidos `aprovado` com `prazo_prestacao` vencido para `prest_pendente`. |
| `avisar_contrato_a_vencer` | `app.tasks.cron.contrato_vencer` | Diário `10:00 UTC` (07:00 BRT) | Alerta vencimento do contrato da rede (30, 15, 7, 1 dia e suspensão). |
| `monitoramento_prazos_capes` | `app.tasks.monitoring.monitoramento_prazos` | Diário `10:45 UTC` (07:45 BRT) | Varre marcos, relatórios, bolsas e FAPs a 30, 15 e 7 dias do vencimento. |
| `prazos_da_bolsa` | `app.tasks.cron.prazos_bolsa` | Diário `11:00 UTC` (08:00 BRT) | Monitora prazo de seguro-saúde (30 dias) e retorno antes da defesa (6m doutorado / 4m mestrado). |
| `lembrar_cadastro_incompleto` | `app.tasks.cron.cadastro_incompleto` | Segunda `12:00 UTC` (09:00 BRT) | Lembra membros com pendência cadastral. |
| `lembrar_beneficiario_da_ficha` | `app.tasks.cron.beneficiario_ficha` | Terça `13:00 UTC` (10:00 BRT) | Envia lembrete por e-mail a beneficiários com ficha incompleta. |
| `lembrar_dados_da_rede` | `app.tasks.cron.dados_rede` | Quarta `12:00 UTC` (09:00 BRT) | Verifica etapas de implantação e dimensões do Anexo III sem registros. |
| `resumo_de_cadastros` | `app.tasks.cron.resumo_cadastros` | Seg–Sex `21:00 UTC` (18:00 BRT) | Envia resumo consolidado de cadastros das últimas 24h. |

Coletores existentes em `app/tasks/coletores/` (13 módulos, dos quais 10 estão listados em `app/tasks/cron/diario.py`):
- **Diários em `diario.py`**: `cambio_ptax.py`, `producao_openalex.py`, `producao_acesso_aberto.py`, `dimensoes_calcular.py`.
- **Semanais em `diario.py` (segundas-feiras)**: `beneficiarios_orcid.py`, `comunicacao_link.py`, `instituicoes_ror.py`, `ppgs_traducao.py`, `ppgs_urls.py`.
- **Manual em `diario.py`**: `ppgs_sucupira.py` (depende de `CGT_URL_CURSOS_CAPES`).
- **Execução avulsa / sob demanda**: `cooperacao_dou.py`, `producao_comparativo_bases.py`, `producao_veiculo_openalex.py`.

---

## 6. Listas de Referência Estáticas (`public/assets/dados/`)

Servidas pelo Nginx em `/assets/dados/`:

| Arquivo | Quantidade / Conteúdo | Fonte |
|---|---|---|
| `estados.json` | 27 estados | IBGE — Serviço de Dados Abertos |
| `instituicoes.json` | 112 instituições | Edital CAPES nº 13/2025 — Resultado Final |
| `moedas.json` | 145 moedas | IBGE — Serviço de Dados Abertos |
| `municipios.json` | 5.571 municípios | IBGE — Serviço de Dados Abertos |
| `ods.json` | 17 Objetivos de Desenvolvimento Sustentável | ONU (ODS 2030) |
| `paises.json` | 196 países | IBGE — Serviço de Dados Abertos |
| `paises-regiao.json` | 6 regiões (`africa`: 54, `america_norte`: 2, `america_latina_caribe`: 33, `asia`: 42, `europa`: 48, `oceania`: 14) + 11 países BRICS | Agrupamento geográfico de referência |
| `politicas.json` | 49 políticas públicas | Catálogo de políticas institucionais (Anexo IV) |
| `world-110m.json` | TopoJSON mundial (110m) | Geometria para mapas D3 |
