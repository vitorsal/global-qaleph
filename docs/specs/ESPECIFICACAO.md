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
3. **Banco de Dados:** PostgreSQL 17 (`qaleph_postgres`), com tabelas estruturadas (`redes`, `usuarios`) e tabela de documentos semi-estruturados (`colecoes_documentos`).
4. **Armazenamento de Arquivos:** Volume local montado em `/app/uploads` e servido diretamente pelo Nginx em `/uploads/{rede}/{categoria}/`.

---

## Telas

Uma rede é o primeiro segmento do endereço: `global.qaleph.com/{rede}/{módulo}` (resolvida dinamicamente via `rotas.js` e Nginx).

| rota | arquivo | descrição |
|---|---|---|
| `/{rede}/painel` | `/redes/painel/index.html` | Painel geral de indicadores, prazos e métricas da rede |
| `/{rede}/meus-dados` | `/redes/meus-dados/index.html` | Consulta individual de beneficiários por magic link |
| `/{rede}/dimensoes` | `/redes/dimensoes/index.html` | Visão integrada e gráfico Radar das 7 dimensões do edital |
| `/{rede}/dimensoes/{slug}` | `/redes/dimensoes/{slug}/index.html` | Páginas individuais das 7 dimensões do Anexo III (`governanca`, `cooperacao`, `curriculo`, `casa`, `mobilidade`, `producao`, `setor-nao-academico`). Dimensão 2 opera como Dashboard Gerencial focado em visualização geográfica e gráficos (sem cards de KPI no topo): barra de filtros globais (IES, Período/Ano, Status e Tema Estratégico), Mapa de Cooperação Internacional D3 interativo com alternância entre Países e Regiões/Blocos Econômicos (América Latina/Caribe, BRICS, Europa, África, Ásia, América do Norte e Oceania), Evolução Temporal comparando as 6 IES da rede, Distribuição por Tipo de Instrumento (rosca), Painel dedicado a Programas Conjuntos (Dupla Titulação / Cotutela com discentes beneficiados e PPGs envolvidos por IES) e tabela detalhada no rodapé com resposta dinâmica aos filtros. Tabelas suportam edição rápida via hover `.tb-btn-editar` com atualização via PUT `/api/{rede}/{colecao}/{id}`. |
| `/{rede}/dimensao/{slug}` | `/redes/dimensoes/{slug}/index.html` | Rota retrocompatível no singular para as 7 dimensões |
| `/{rede}/diagnostico` | `/redes/diagnostico/index.html` | Matriz SWOT e diagnóstico institucional |
| `/{rede}/plano-acao` | `/redes/plano-acao/index.html` | Plano de ação estratégico e metas |
| `/{rede}/convenios` | *Redireciona (HTTP 302)* | Unificado na Dimensão 2 (`/{rede}/dimensoes/cooperacao/`) |
| `/{rede}/curriculo-internacional` | *Redireciona (HTTP 302)* | Unificado na Dimensão 3 (`/{rede}/dimensoes/curriculo/`) |
| `/{rede}/mobilidade` | *Redireciona (HTTP 302)* | Unificado na Dimensão 5 (`/{rede}/dimensoes/mobilidade/`) |
| `/{rede}/producao-cientifica` | *Redireciona (HTTP 302)* | Unificado na Dimensão 6 (`/{rede}/dimensoes/producao/`) |
| `/{rede}/beneficiarios` | `/redes/beneficiarios/index.html` | Cadastro e fichas de bolsistas e participantes |
| `/{rede}/comunicacao` | `/redes/comunicacao/index.html` | Ações de visibilidade, tradução e sites dos PPGs |
| `/{rede}/riscos` | *Redireciona (HTTP 302)* | Unificado na Dimensão 1 (`/{rede}/dimensoes/governanca/`) |
| `/{rede}/capes-pedidos` | `/redes/capes-pedidos/index.html` | Fila de análise e deliberação de pedidos de gasto |
| `/{rede}/relatorios` | `/redes/relatorios/index.html` | Cronograma e prestação de contas dos relatórios |
| `/{rede}/orcamento` | `/redes/orcamento/index.html` | Execução orçamentária, repasses e despesas |
| `/{rede}/instrumentos` | `/redes/instrumentos/index.html` | Repositório de termos e documentos comprobatórios |
| `/{rede}/configuracoes` | `/redes/configuracoes/index.html` | Gestão de membros, IES, vigência e PPGs da rede |
| `/{rede}/comite-gestor` | `/redes/comite-gestor/index.html` | Formulário público de solicitação de indicação |
| `/plataforma` | `/redes/plataforma/index.html` | Console do operador da plataforma (criação de redes) |

*Nota: na tela de Configurações, o card de revisão de indicações públicas (`solicitacoes_comite_gestor`) foi retirado da interface visual, mantendo-se o cadastro manual via "Cadastrar membro".*

*Nota de UX em Formulários: os campos de data utilizam input de texto com máscara fluida em formato brasileiro `DD/MM/AAAA`, permitindo apagar com Backspace diretamente sem travar nas barras, seleção total (`Ctrl+A`) e botão auxiliar para abertura de calendário nativo, convertendo automaticamente para `AAAA-MM-DD` no envio para a API. Os campos de instituição vinculada (IES) utilizam dropdowns controlados populados com as IES participantes da Rede em todas as telas (Governança, Cooperação, Produção, etc.), e anos de referência são formatados sem separador de milhar.*

---

## Coleções e Governança de Dados

Os dados semi-estruturados persistem na tabela `colecoes_documentos` com isolamento por `rede_id`. O controle de acesso é validado pelo token JWT Bearer e serviços de autorização em Python (`automacao/core/security.py`).

**Faixa da rede** — todo membro ativo lê (11):
`redes`, `painel`, `governanca`, `temas`, `planos`, `riscos`, `projetos`, `gestores`, `cotutelas`, `projetos_cooperacao`, `governanca_ies`

**Faixa restrita** — Comitê Administrativo e Comitê Gestor (5):
`beneficiarios`, `membros`, `repasses`, `presencas_internacionais`, `solicitacoes_comite_gestor`

**Recortadas por projeto** — o Coord. de Projeto lê só o que carrega o seu `projeto_id` (10):
`bolsas`, `bolsas_cotas`, `mobilidade`, `despesas`, `afastamentos`, `orcamento`, `producao_cientifica`, `editais_internos`, `propriedade_intelectual`, `pedidos`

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

### 1. Rotas REST (`automacao/routers/`)
- `auth.py`: Autenticação Google OAuth2 nativa, fallback para login administrativo/avaliação (`/api/auth/login-admin`), resolução de perfil (`/api/auth/me`), listagem multi-rede (`/api/auth/minhas-redes`) e hash LGPD (`/api/auth/hash-cpf`).
- `redes.py`: Criação e governança de redes (`/api/redes`), dados cadastrais (`/api/redes/{rede_id}`) e alteração de vigência (`/api/redes/definir-vigencia`).
- `membros.py`: Cadastro, edição, desativação, reenvio de convites e feed de notificações (`/api/membros/...`).
- `orcamento.py`: Registro de orçamento (`registrarOrcamento`), repasses e despesas com validações contábeis e amarração estrutural em `painel_config`.
- `relatorios.py`: Envio de relatórios parciais/finais, pareceres e devoluções com controle da regra dos 80%.
- `planejamento.py` & `diagnostico.py`: Metas dimensionais, matriz SWOT e diagnósticos.
- `uploads.py`: Upload seguro multipart/form-data e entrega de arquivos (`/api/uploads/{rede}/{categoria}`).
- `legacy_genericos.py`: CRUD REST unificado para coleções semi-estruturadas (`/api/{rede}/{colecao}`). Valida a existência de coleções conhecidas contra `COLECOES_VALIDAS` e banco de dados, retornando estritamente `404 Not Found` para coleções inexistentes.
- `functions.py`: Rota de compatibilidade para callables do frontend (`/api/functions/{name}`). Mensagens de erro são tratadas com instruções orientadas ao gestor e opções de retry.

### 2. Event Hooks pós-escrita (`automacao/services/*_hooks.py`)
Disparados automaticamente no ciclo de gravação (`automacao/core/events.py`):
- `chamados`: Notifica quando um chamado de suporte é resolvido.
- `despesas`: Repercute lançamentos na execução financeira.
- `pedidos`: Valida fluxo de aprovação e solicitações de compra/diárias/bolsas.
- `membros`: Acompanha pendência documental da regra dos 3 dias.
- `comunicacao_ppgs`: Monitora cadastro de links traduzidos das IES.
- `beneficiarios`: Verifica preenchimento de identificadores acadêmicos (Lattes/ORCID).

### 3. Agendamentos em Segundo Plano (`automacao/jobs/`)
Executados via APScheduler integrado à aplicação:
- `cobrar_documento`: Verifica prazos expirados de documentos de membros.
- `prestacao_pendente`: Monitora pedidos aprovados sem prestação de contas no prazo.
- `contrato_vencer`: Alerta sobre o vencimento de vigência da rede (60/30/15 dias).
- `notificar_prazos`: Varredura periódica de compromissos e metas.
- `prazos_bolsa`: Acompanhamento de término de vigência de bolsistas.
- `cadastro_incompleto`: Notifica membros com pendências de ficha cadastral.
- `dados_rede`: Consolidação periódica de dados estatísticos da rede.
- `beneficiario_ficha`: Disparo de links mágicos para coleta de dados de beneficiários.
- `resumo_cadastros`: Resumo consolidado de cadastros para a coordenação.

---

## Armazenamento de Arquivos (Uploads)

Substitui o Firebase Storage por volume compartilhado no Docker:
- Caminho em disco: `/app/uploads/{rede}/{categoria}/{filename}`
- URL pública: `/uploads/{rede}/{categoria}/{filename}` (servida com cache de 30 dias pelo Nginx)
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
