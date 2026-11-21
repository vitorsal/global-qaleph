# Especificação do Qaleph Global

Este arquivo responde **o quê**: que telas existem, que coleções existem, quem
alcança o quê, por que estados um pedido passa e como o backend está organizado.
Ele **não** responde *por quê*: a razão de cada decisão mora nos comentários do
código e nas mensagens de commit.

Para o conteúdo campo a campo de cada coleção, com a norma que o exige, veja
[`SCHEMA.md`](SCHEMA.md).

## Arquitetura e Stack

O sistema opera de forma autônoma e autocontida via Docker Compose:

1. **Proxy Reverso / Web Server:** Nginx (`qaleph_nginx`), servindo o frontend estático, arquivos de upload e roteando o tráfego da API.
2. **Backend API & Automação:** Python FastAPI + SQLAlchemy 2.0 + APScheduler (`qaleph_app`), responsável pela autenticação JWT, regras de negócio, webhooks/eventos e rotinas cronometradas.
3. **Banco de Dados:** PostgreSQL 17 (`qaleph_postgres`), com 87 tabelas relacionais fortemente tipadas, auditoria de acesso/mutação e integridade referencial nativa (tendo superado e removido o antigo armazém JSONB `colecoes_documentos`).
4. **Armazenamento de Arquivos:** Volume local montado em `/app/uploads` e servido diretamente pelo Nginx em `/uploads/{rede}/{categoria}/`.

---

## Telas

Uma rede é o primeiro segmento do endereço: `global.qaleph.com/{rede}/{módulo}` (resolvida dinamicamente via `rotas.js` e Nginx).

| rota | arquivo | descrição |
|---|---|---|
| `/{rede}/painel` | `/redes/painel/index.html` | Dashboard Executivo Direto (sem cards genéricos de KPI): Grid 50/50 superior com Radar de Maturidade da Internacionalização D1-D7 (média global 99%) à esquerda e Orçamento Consolidado (R$ 55.111.284,44 com rubricas e teto anual) à direita; Navegação por 3 Abas Executivas: Aba 1 (Temas Estratégicos & Orçamento Consolidado), Aba 2 (Cooperação & Produção Científica integrada) e Aba 3 (Checklist de Conformidade Anexo II - 14/26 preenchidos). |
| `/{rede}/meus-dados` | `/redes/meus-dados/index.html` | Perfil e dados cadastrais do membro autenticado em layout A4 (upsert via `GET/PUT /api/membros/{rede}/meus-dados`, acessível pelo avatar no cabeçalho) |
| `/{rede}/cadastro` | `/redes/cadastro.html` | Página dedicada de cadastro e edição de registros em folha A4 (`cadastro-page.js` + `a4-document.css` + `a4-familias.css`), com fluxos especializados para PEI (`pei-a4.js` / `pei-a4.css`), Governança por IES (`gov-ies-a4.js`) e Orçamento (`orcamento-painel.js`), utilizada pelos módulos de dimensões, estrutura, plano de ação, comunicação e orçamento |
| `/{rede}/dimensoes` | `/redes/dimensoes/index.html` | Visão integrada e gráfico Radar das 7 dimensões do edital |
| `/{rede}/dimensoes/{slug}` | `/redes/dimensoes/{slug}/index.html` | Páginas individuais das 7 dimensões do Anexo III (`governanca`, `cooperacao`, `curriculo`, `casa`, `mobilidade`, `producao`, `setor-nao-academico`).<br>• **D1 (Governança)**: Dashboard (`governanca-dashboard.js` + `governanca-dashboard.css`) com Radar de Governança, Matriz de Riscos consolidada, Composição das Instâncias e controle de deliberações.<br>• **D2 (Cooperação)**: Dashboard (`mapa-cooperacao.js` + `cooperacao-painel.css`) com mapa D3 interativo (Países vs. Blocos Regionais), evolução temporal por IES, distribuição por instrumento e programas conjuntos de Dupla Titulação / Cotutela.<br>• **D5 (Mobilidade)**: Dashboard (`mobilidade-dashboard.js` + `mobilidade-painel.css`) com Pirâmide de Mobilidade (In/Out), distribuição por modalidade de bolsa (Doutorado Sanduíche, Professor Visitante, etc.), IES participantes e países parceiros.<br>• **D6 (Produção Científica)**: Dashboard (`producao-dashboard.js` + `producao-painel.css`) com métricas de produção internacionalizada, acesso aberto, DOI, vínculo CAPES e propriedade intelectual.<br>• **D7 (Setor Não Acadêmico)**: Dashboard (`setor-nao-academico-dashboard.js` + `setor-nao-academico-painel.css`) com distribuição por setor de parceiros, estágios/desafios tecnológicos e ativos de transferência tecnológica (`producoes_impacto_sociedade`). |
| `/{rede}/dimensao/{slug}` | `/redes/dimensoes/{slug}/index.html` | Rota retrocompatível no singular para as 7 dimensões |
| `/{rede}/diagnostico` | `/redes/diagnostico/index.html` | Matriz SWOT e diagnóstico institucional |
| `/{rede}/plano-acao` | `/redes/plano-acao/index.html` | Painel Estratégico com 4 KPIs CAPES (Execução de Metas 0/197, Redução de Assimetrias 14/38, Impacto ODS 17/38, Prontidão PEI/PDI 6/6), barra de filtros globais centralizada e Accordion dos 4 Temas Estratégicos com sub-abas internas (Ações da Rede vs. Projetos & Metas) e card compacto de ação com truncamento em 3 linhas e modal de justificativa completa. |
| `/{rede}/estrutura` | `/redes/estrutura/index.html` | Hub de Cadastros Iniciais com abas integradas no cabeçalho: Aba 1 (Instituições & Temas), Aba 2 (Orçamento & Plano de Ação) e Aba 3 (Instrumentos Jurídicos, Governança & Equipe/Membros). Unifica a rota legada `/configuracoes/` e `/estrutura-da-rede/`. |
| `/{rede}/orcamento` | `/redes/orcamento/index.html` | Painel Financeiro Integrado com botão `+ Novo Pedido de Gasto` no topo e 2 Abas: Aba 1 (Painel Executivo & Rubricas - teto aprovado, gráfico de execução por IES e progresso por rubrica) e Aba 2 (Central de Pedidos & Validações - pedidos pendentes com aprovação/rejeição para gestores e histórico processado). Unifica a rota legada `/capes-pedidos/`. |
| `/{rede}/relatorios` | `/redes/relatorios/index.html` | Dashboard de Compliance e Entregas CAPES: Topo com progresso global (38%) e próximo marco obrigatório; 3 Abas: Aba 1 (Marcos de Avaliação da Rede CAPES - Anuais, Intermediário e Final), Aba 2 (Projetos e Prestações de Contas Financeiras) e Aba 3 (Comprovação de Entregas - pendências com prazo e repositório de comprobatórios unificados da rota legada `/instrumentos/`). |
| `/{rede}/convenios` | *Redireciona (HTTP 302)* | Unificado na Dimensão 2 (`/{rede}/dimensoes/cooperacao/`) |
| `/{rede}/curriculo-internacional` | *Redireciona (HTTP 302)* | Unificado na Dimensão 3 (`/{rede}/dimensoes/curriculo/`) |
| `/{rede}/mobilidade` | *Redireciona (HTTP 302)* | Unificado na Dimensão 5 (`/{rede}/dimensoes/mobilidade/`) |
| `/{rede}/producao-cientifica` | *Redireciona (HTTP 302)* | Unificado na Dimensão 6 (`/{rede}/dimensoes/producao/`) |
| `/{rede}/beneficiarios` | `/redes/beneficiarios/index.html` | Cadastro e fichas de bolsistas e participantes |
| `/{rede}/comunicacao` | `/redes/comunicacao/index.html` | Ações de visibilidade, tradução e sites dos PPGs |
| `/{rede}/riscos` | *Redireciona (HTTP 302)* | Unificado na Dimensão 1 (`/{rede}/dimensoes/governanca/`) |
| `/{rede}/governanca` | *Redireciona (HTTP 302)* | Unificado na Dimensão 1 (`/{rede}/dimensoes/governanca/`) |
| `/{rede}/capes-pedidos` | *Redireciona (HTTP 301)* | Unificado na Aba 2 da tela de Orçamento (`/{rede}/orcamento/`) |
| `/{rede}/instrumentos` | *Redireciona (HTTP 301)* | Unificado na Aba 3 de Estrutura da Rede e Aba 3 de Relatórios (`/{rede}/relatorios/`) |
| `/{rede}/configuracoes` | *Redireciona (HTTP 301)* | Unificado na tela de Estrutura da Rede (`/{rede}/estrutura/`) |
| `/{rede}/comite-gestor` | `/redes/comite-gestor/index.html` | Formulário público de solicitação de indicação |
| `/plataforma` | `/redes/plataforma/index.html` | Console do operador da plataforma (criação de redes) |
| `/acessibilidade`, `/privacidade`, `/termos`, `/tutorial-assinatura-externa` | `/institucional/*.html` | Páginas institucionais públicas e tutorial de assinatura externa (`/ajuda` redireciona com HTTP 301 para `/tutorial-assinatura-externa.html`) |

*Nota: na tela de Configurações, o card de revisão de indicações públicas (`solicitacoes_comite_gestor`) foi retirado da interface visual, mantendo-se o cadastro manual via "Cadastrar membro".*

*Diretrizes de UX/UI Corporativo e Gestão Pública:*
1. **Linguagem Sóbria e Tom Institucional**: Erradicação total de emojis em botões, tabelas, headers, modais e menus laterais. Rótulos diretos e formais (ex.: "Indicadores de Execução", "Central de Pedidos", "Marcos Regulatórios").
2. **Empty States Padronizados**: Eliminação de mensagens didáticas ou informais (ex.: "Nada cadastrado ainda..."). Substituição por avisos institucionais padronizados ("Nenhum registro cadastrado", "Nenhum pedido pendente") acompanhados apenas dos botões de ação formais aplicáveis.
3. **Máscaras e Entradas Fluidas**: Os campos de data utilizam input de texto com máscara fluida no formato brasileiro `DD/MM/AAAA` (com suporte total a Backspace sem travar nas barras e atalho de calendário nativo), com conversão transparente para `AAAA-MM-DD`. Dropdowns controlados para seleção de IES e anos formatados numericamente sem separador de milhar.
4. **Padronização de Botões e Ações**: Cores institucionais sem gradientes excessivos (`.btn-primario`, `.btn-secundario`, `.btn-sucesso`, `.btn-perigo`), alinhamentos uniformes à direita e cabeçalhos fixos com ações rápidas.

---

## Entidades e Governança de Dados

Todas as entidades persistem em tabelas relacionais dedicadas do PostgreSQL com particionamento lógico
estrito por `rede_id`. O controle de acesso e autorização é validado pelo token JWT Bearer e serviços
de segurança em Python (`app/core/security.py`).

**Faixa da rede** — todo membro ativo lê (11 entidades):
`redes`, `painel_config`, `plano_governanca`, `tema`, `plano_acao`, `riscos`, `projeto`, `cotutelas_dupla_titulacao`, `projetos_cooperacao_academica`, `governanca_ies`

**Faixa restrita** — Comitê Administrativo e Comitê Gestor (5 entidades):
`beneficiarios`, `membros_rede`, `repasses`, `presencas_estrangeiros`, `solicitacoes_comite_gestor`

**Recortadas por projeto** — o Coord. de Projeto lê só o que carrega o seu `projeto_id` (10 entidades):
`bolsas_mobilidade`, `bolsas_cotas`, `missoes_trabalho`, `despesas`, `orcamento`, `producoes_intelectuais`, `editais_internos`, `propriedade_intelectual`, `pedidos`

---

## Estados de um pedido de gasto

| valor no banco | rótulo na tela |
|---|---|
| `rascunho` | Rascunho — não enviado |
| `enviado` | Aguardando aprovação |
| `em_analise` | Aguardando aprovação |
| `aprovado` | Aprovado |
| `devolvido` | Devolvido |
| `rejeitado` | Rejeitado |
| `prest_pendente` | Prestação pendente |
| `prest_em_analise` | Prestação em análise |
| `prest_pendencia` | Doc rejeitado |
| `prest_aprovada` | Concluído |

---

## Servidor (FastAPI & APScheduler)

### 1. Rotas REST (`app/routers/`)
- `auth.py`: Autenticação Google OAuth2 nativa (com promoção automática via `ADMIN_EMAILS`), fallback para login administrativo/avaliação (`/api/auth/login-admin`), resolução de perfil (`/api/auth/me`), seletor de simulação de papel em dev (`/api/auth/dev-simular-papel`), listagem multi-rede (`/api/auth/minhas-redes`) e hash LGPD (`/api/auth/hash-cpf`).
- `redes.py`: Criação e governança de redes (`/api/redes`), dados cadastrais (`/api/redes/{rede_id}`) e alteração de vigência (`/api/redes/definir-vigencia`).
- `membros.py`: Cadastro, edição, desativação, reenvio de convites, feed de notificações (`/api/membros/...`) e perfil próprio do membro (`GET/PUT /api/membros/{rede}/meus-dados`).
- `configuracoes.py`: Gestão de configurações de rede, vigência e PPGs.
- `governanca.py`: Comitês, marcos de avaliação e deliberações.
- `cooperacao.py`: Convênios, acordos internacionais e projetos de cooperação.
- `curriculo.py`: Dimensão 3 (IoC) — disciplinas em língua estrangeira e currículos internacionais.
- `casa.py`: Dimensão 4 (Internacionalização em Casa) — eventos, cursos, acolhimento e presença internacional.
- `mobilidade.py`: Dimensão 5 — missões, bolsas e movimentações de pessoas.
- `producoes.py`: Dimensão 6 — produção científica e propriedade intelectual.
- `impacto.py`: Produções de impacto na sociedade e transferência tecnológica (Dimensão 7).
- `indicadores.py`: Leitura e atualização dos indicadores das 7 dimensões do Anexo III.
- `orcamento.py`: Registro de orçamento, envelopes orçamentários por rede (`/api/orcamento/envelopes`), repasses e despesas com validações contábeis.
- `relatorios.py`: Envio de relatórios parciais/finais, pareceres e devoluções com controle da regra dos 80%.
- `planejamento.py` & `diagnostico.py`: Metas dimensionais, matriz SWOT e diagnósticos.
- `coletores.py`: Endpoints de disparo e status de coletores automáticos (OpenAlex, Scopus, PTAX, ORCID).
- `uploads.py`: Upload seguro multipart/form-data e entrega autenticada de arquivos (`/api/upload`, `/api/files/{id}`, `/api/uploads/{rede}/{categoria}`, `/api/uploads-protegido/{rede}/{categoria}/{filename}` via `X-Accel-Redirect`).
- `lgpd.py`: Endpoints de conformidade LGPD e auditoria de logs de acesso e exportação de dados.
- `colecoes_relacionais.py`: CRUD REST relacional de compatibilidade para requisições de coleções (`/api/{rede}/{colecao}`). Mapeia coleções lógicas para os modelos SQLAlchemy correspondentes, convertendo e persistindo dados diretamente nas tabelas tipadas do banco com validação de schemas Pydantic v2 e integridade referencial.
- `functions.py`: Rota de compatibilidade para callables do frontend (`/api/functions/{name}`). Mensagens de erro são tratadas com instruções orientadas ao gestor e opções de retry.

### 2. Event Hooks pós-escrita (`app/services/hooks/`)
Disparados automaticamente no ciclo de gravação (`app/core/events.py`):
- `chamados` (`chamado_hooks.py`): Notifica quando um chamado de suporte é resolvido.
- `despesas` (`despesa_hooks.py`): Repercute lançamentos na execução financeira.
- `pedidos` (`pedido_hooks.py`): Valida fluxo de aprovação e solicitações de compra/diárias/bolsas.
- `usuarios` / `membros` (`membro_hooks.py`): Acompanha vínculos, notifica o Comitê Gestor e monitora pendência documental da regra dos 3 dias.
- `comunicacao_ppgs` (`ppg_hooks.py`): Monitora cadastro de links traduzidos das IES.
- `beneficiarios` (`beneficiario_hooks.py`): Verifica preenchimento de identificadores acadêmicos (Lattes/ORCID).
- `producao_cientifica` (`producao_hooks.py`): Processa efeitos pós-gravação de produções científicas.

### 3. Agendamentos em Segundo Plano (`app/tasks/`)
Executados via APScheduler integrado à aplicação:
- `cobrar_documento`: Verifica prazos expirados de documentos de membros.
- `prestacao_pendente`: Monitora pedidos aprovados sem prestação de contas no prazo.
- `contrato_vencer`: Alerta sobre o vencimento de vigência da rede (60/30/15 dias).
- `notificar_prazos`: Varredura periódica de compromissos e metas.
- `monitoramento_prazos` (`app/tasks/monitoring/`): Monitoramento proativo de prazos e pendências CAPES (30, 15, 7 dias).
- `prazos_bolsa`: Acompanhamento de término de vigência de bolsistas.
- `cadastro_incompleto`: Notifica membros com pendências de ficha cadastral.
- `dados_rede`: Consolidação periódica de dados estatísticos da rede.
- `beneficiario_ficha`: Disparo de links mágicos para coleta de dados de beneficiários.
- `resumo_cadastros`: Resumo consolidado de cadastros para a coordenação.
- `diario` (coletores): Ciclo diário de coleta automática (OpenAlex, ROR, ORCID, PTAX, Sucupira, DOU Cooperação, Comunicação) e cálculo consolidado das dimensões (`dimensoes_calcular.py`).

---

## Armazenamento de Arquivos (Uploads)

Substitui o Firebase Storage por volume compartilhado no Docker:
- Caminho em disco: `/app/uploads/{rede}/{categoria}/{filename}`
- URL de acesso autenticado: `/uploads/{rede}/{categoria}/{filename}` (protegida por JWT e pertencimento à rede via FastAPI + Nginx `X-Accel-Redirect` em `/_protected_uploads/`)
- Categorias protegidas: `membros`, `solicitacoes_comite_gestor`, `termos`, `cotutelas`, `setor_nao_academico`, `governanca_ies`, `pedidos`

---

## Listas de referência

Servidas diretamente em `/assets/dados/`, com `max-age=3600`.

| arquivo | registros | fonte |
|---|---|---|
| `estados.json` | 27 | IBGE — Serviço de Dados Abertos (servicodados.ibge.gov.br) |
| `instituicoes.json` | 112 | Edital CAPES nº 13/2025 — Resultado Final (SEI 2787736), 7 páginas |
| `moedas.json` | 145 | IBGE — Serviço de Dados Abertos (servicodados.ibge.gov.br) |
| `municipios.json` | 5571 | IBGE — Serviço de Dados Abertos (servicodados.ibge.gov.br) |
| `ods.json` | 17 | Organização das Nações Unidas (ODS 2030) |
| `paises-regiao.json` | 4 | Agrupamento por continente das 193 nações da lista do IBGE |
| `paises.json` | 193 | IBGE — Serviço de Dados Abertos (servicodados.ibge.gov.br) |
| `politicas.json` | 49 | Catálogo de políticas institucionais |
| `world-110m.json` | TopoJSON | Geometria mundial (110m) para mapas D3 de Cooperação e Mobilidade |
