# Especificação e Padronização de Scripts Frontend — QAleph Global

> **Documento de Referência — Frontend MPA**
> Sistema: QAleph Global (CAPES-Global.edu)

---

## 1. Visão Geral da Arquitetura Frontend

O frontend do **QAleph Global** é uma **MPA estática (Multi-Page Application)** composta por **21 páginas HTML** (18 em `public/redes/` e 3 em `public/institucional/`), servida diretamente pelo Nginx (`docker/nginx.conf`) e integrada à API REST FastAPI em `/api/*`.

Os scripts em `public/assets/js/` são organizados em 7 subdiretórios funcionais, e as folhas de estilo em `public/assets/css/` somam 23 arquivos CSS. As referências de `/assets/js/*` e `/assets/css/*` nos arquivos HTML utilizam query string de cache-busting (`?v=<hash>`), gerenciada por `scripts/unificar_cache_busting.py`.

```mermaid
flowchart TD
    subgraph PreRender["1. Pré-Renderização Crítica (Síncrono no <head>)"]
        T["core/theme.js (Dark/Light sem FOUC — páginas de rede)"]
        I["core/i18n.js (Idioma PT base + i18n/{en,es,fr,zh}.js)"]
        C["ui/aviso-cookies.js (Banner de armazenamento local — defer no head)"]
        A["ui/acessibilidade.js (Escala fontSize, contraste, links, voz, VLibras, atalhos)"]
        R["core/rotas.js (Resolução de rede e estilos dinâmicos data-style-*)"]
    end

    subgraph CoreSecurity["2. Segurança, Auth & Navegação (defer no <head>)"]
        N["ui/nav.js (Topbar, sidebar por papel, avatar, menu idioma, injeta ui/sino-rede.js)"]
        G["core/gate.js (Sessão JWT/cookie via /api/auth/me, login Google/admin)"]
        Inat["core/inatividade.js (Timeout de inatividade de 60 minutos)"]
        DB["core/db.js (Cliente REST CGT.carregar/carregarDoc/configRede e abertura autenticada de arquivos)"]
    end

    subgraph DadosComponentes["3. Dados, Tabelas, Formulários & Pedidos (defer no <head>)"]
        Flt["ui/filtros-globais.js"]
        Xlsx["ui/xlsx.js & ui/tabela.js"]
        Campos["dados/cadastro-campos.js (38 formulários) & dados/listas.js"]
        Form["ui/form-cadastro.js & dados/dimensoes-taxonomia.js"]
        Call["core/callables.js & ui/suporte.js & core/clarity.js"]
        Ped["pedidos/pedido-itens.js, pedidos/pedido-novo.js, pedidos/bolsa-novo.js"]
    end

    subgraph Modulo["4. Dashboards & Controladores Específicos (defer no fim do <body>)"]
        Dim["dimensoes/*-dashboard.js / mapa-cooperacao.js / convenios-mapa.js"]
        Ctrl["controllers/*.js (painel-inicio, dimensao, orcamento, relatorios, cadastro-page, etc.)"]
    end

    PreRender --> CoreSecurity
    CoreSecurity --> DadosComponentes
    DadosComponentes --> Modulo
```

---

## 2. Organização de Diretórios (`public/assets/js/`)

| Subdiretório | Arquivos atuais |
|---|---|
| `core/` | `callables.js`, `clarity.js`, `db.js`, `gate.js`, `i18n.js`, `inatividade.js`, `rotas.js`, `theme.js` |
| `ui/` | `acessibilidade.js`, `aviso-cookies.js`, `filtros-globais.js`, `form-cadastro.js`, `nav.js`, `sino-rede.js`, `suporte.js`, `tabela.js`, `xlsx.js` |
| `dados/` | `cadastro-campos.js`, `dimensoes-taxonomia.js`, `listas.js`, além de 38 arquivos modulares em `dados/campos/*.js` |
| `pedidos/` | `bolsa-novo.js`, `pedido-itens.js`, `pedido-novo.js` |
| `dimensoes/` | `casa-dashboard.js`, `convenios-mapa.js`, `curriculo-dashboard.js`, `governanca-dashboard.js`, `mapa-cooperacao.js`, `mobilidade-dashboard.js`, `producao-dashboard.js`, `setor-nao-academico-dashboard.js` |
| `controllers/` | `beneficiarios.js`, `cadastro-page.js`, `configuracoes.js`, `diagnostico.js`, `dimensao.js`, `hero-widget.js`, `index.js`, `meus-dados.js`, `orcamento.js`, `painel-inicio.js`, `plano-acao.js`, `plataforma.js`, `relatorios.js` |
| `i18n/` | `en.js`, `es.js`, `fr.js`, `zh.js` |

---

## 3. Ordem Canônica de Carregamento por Tipo de Página

### Páginas internas autenticadas de rede (16 HTMLs)

Inclui `painel/index.html`, `meus-dados/index.html`, `cadastro.html`, `diagnostico/index.html`, `plano-acao/index.html`, `estrutura/index.html`, `orcamento/index.html`, `relatorios/index.html`, `beneficiarios/index.html` e as 7 páginas em `dimensoes/{slug}/index.html` (todas carregando `nav.js`; `plataforma/index.html` e `redes/index.html` não carregam `nav.js`).

1. **Bloco 1 — Pré-renderização no `<head>`** (síncrono, exceto `aviso-cookies.js`):
   - `core/theme.js`
   - `core/i18n.js`
   - `ui/aviso-cookies.js` (`defer`)
   - `ui/acessibilidade.js`
2. **Bloco 2 — Folhas de estilo no `<head>`**:
   - `/assets/css/style-global.css`
   - `/assets/css/widgets-globais.css`
   - Flaticon UIcons (`https://cdn-uicons.flaticon.com/2.6.0/uicons-regular-rounded/css/uicons-regular-rounded.css` com `integrity` SRI e `crossorigin="anonymous"`)
   - `/assets/css/componentes-globais.css`
   - CSS específicos do módulo (entre `governanca-dashboard.css`, `painel.css`, `a4-style.css`, `pedido.css`, `diagnostico.css`, `plano-acao.css`, `estrutura.css`, `orcamento.css`, `relatorios.css`, `beneficiarios.css`, `cooperacao.css`, `curriculo.css`, `casa.css`, `mobilidade.css`, `producao.css`, `setor-nao-academico.css`)
3. **Bloco 3 — Roteamento crítico e núcleo de sessão/navegação no `<head>`**:
   - `core/rotas.js` (síncrono)
   - `defer`: `ui/nav.js`, `core/gate.js`, `core/inatividade.js`, `core/db.js`
4. **Bloco 4 — Componentes compartilhados necessários na tela (`defer` no `<head>`)**:
   - Conforme a tela: `ui/filtros-globais.js`, `ui/xlsx.js`, `ui/tabela.js`, `dados/cadastro-campos.js`, `core/callables.js`, `dados/listas.js`, `ui/form-cadastro.js`, `dados/dimensoes-taxonomia.js`, `pedidos/pedido-itens.js`, `pedidos/pedido-novo.js`, `pedidos/bolsa-novo.js`, `ui/suporte.js`, `core/clarity.js`.
   - `ui/sino-rede.js` é injetado dinamicamente por `ui/nav.js` quando ausente no DOM.
5. **Bloco 5 — Controlador e dashboard da página (final do `<body>`, `defer`)**:
   - Nas 7 páginas de `dimensoes/{slug}/index.html`: `dimensoes/{slug}-dashboard.js` (ou `mapa-cooperacao.js`) seguido de `controllers/dimensao.js` com atributo `data-dim-slug="{slug}"`.
   - Nas demais páginas: o respectivo arquivo em `controllers/*.js`.

### Páginas públicas e console da plataforma

- **Portal inicial (`public/redes/index.html`)**: carrega `theme.js`, `i18n.js`, `aviso-cookies.js` (`defer`), `acessibilidade.js`; CSS `style-global.css`, `widgets-globais.css`, `componentes-globais.css`, `redes.css`; JS `defer`: `rotas.js`, `controllers/index.js`, `core/gate.js`, `core/inatividade.js`, `core/callables.js`, `core/clarity.js` (sem `nav.js` e sem `db.js`).
- **Console da plataforma (`public/redes/plataforma/index.html`)**: carrega `theme.js`, `i18n.js`, `aviso-cookies.js` (`defer`), `acessibilidade.js`, `rotas.js` (síncrono); JS `defer`: `inatividade.js`, `callables.js`, `db.js`, `form-cadastro.js`, `controllers/plataforma.js` (sem `nav.js` e sem `gate.js`, gerindo autenticação própria).
- **Páginas institucionais (`public/institucional/{acessibilidade,privacidade,termos}.html`)**: carregam apenas `institucional.css`, `widgets-globais.css`, `core/i18n.js`, `ui/aviso-cookies.js` (`defer`) e `ui/acessibilidade.js`.

---

## 4. Matriz de Scripts e Dependências

| Arquivo (`public/assets/js/`) | Responsabilidade Principal | Dependências Principais | Carregamento |
|---|---|---|---|
| `core/theme.js` | Detecção e alternância de tema escuro/claro (`html.darkmode`, chave `daf-theme`). | Nenhuma | Síncrono |
| `core/i18n.js` | Tradução dinâmica (`PT-BR` base; `EN`, `ES`, `FR`, `ZH` via `i18n/*.js`), `document.documentElement.lang` e menu `.qg-idioma-btn`. | Nenhuma | Síncrono |
| `ui/aviso-cookies.js` | Banner LGPD de consentimento de armazenamento local (`#cgt-aviso-cookies`). | `core/i18n.js` | `defer` |
| `ui/acessibilidade.js` | Barra de acessibilidade (alto contraste `qg-alto-contraste`, escala de texto via `fontSize` em `%`, destaque de links, leitura em voz alta, VLibras, link de pular e atalhos). | `core/i18n.js` | Síncrono |
| `core/rotas.js` | Parser de rede na URL (`window.CGT_ROTAS`), lista de rotas reservadas, correção de links estáticos `/redes/*` e aplicador de atributos `data-style-*` (compatível com CSP sem `style-src 'unsafe-inline'`). | Nenhuma | Síncrono |
| `core/gate.js` | Validação de rede (`GET /api/redes/{rede}`) e sessão (`GET /api/auth/me`), fluxo Google Identity Services / login administrativo fallback e estados de bloqueio. | `core/rotas.js`, `core/inatividade.js` | `defer` |
| `core/inatividade.js` | Encerramento automático de sessão após 60 minutos de ociosidade, com aviso aos 58 minutos (`#cgt-ocioso`). | `core/gate.js`, `core/rotas.js` | `defer` |
| `core/db.js` | Camada HTTP/REST (`window.CGT`), mapeamento de coleções para `/api/*`, normalização relacional, cálculos de metas (`metasDoPlano`), filtros de escopo e download autenticado de `/api/files/*` e `/uploads/*`. | `core/rotas.js`, `core/gate.js` | `defer` |
| `core/callables.js` | Cliente de compatibilidade para `POST /api/functions/{nome}` (`window.CGT_CALL`). | `core/db.js` | `defer` |
| `core/clarity.js` | Carregamento do script de telemetria Microsoft Clarity. | Nenhuma | `defer` |
| `ui/nav.js` | Renderização de topbar e sidebar filtrada por papel, seletor de escopo, seletor dev de perfil, avatar com link para `meus-dados`, sino de avisos e injeção de `ui/sino-rede.js`. | `core/rotas.js`, `core/gate.js`, `core/db.js`, `core/i18n.js` | `defer` |
| `ui/sino-rede.js` | Fluxo progressivo do sino de pendências da rede (etapas de configuração inicial e avisos). | `ui/nav.js`, `core/db.js` | Dinâmico (`defer`) |
| `ui/filtros-globais.js` | Barra de filtros globais (`ies`, `tema_id`, `ano`) sincronizada entre módulos. | `core/db.js` | `defer` |
| `ui/tabela.js` | Renderizador de tabelas interativas com busca, ordenação, paginação e exportação. | `core/db.js`, `ui/xlsx.js` | `defer` |
| `ui/xlsx.js` | Exportação tabular para planilhas `.xlsx`. | Nenhuma | `defer` |
| `ui/form-cadastro.js` | Construtor dinâmico de formulários (modal e folha A4) a partir de `CGT_CAMPOS`. | `dados/cadastro-campos.js`, `core/db.js` | `defer` |
| `ui/suporte.js` | Botão e painel flutuante de abertura de chamados de suporte (`POST /api/{rede}/chamados`). | `core/db.js`, `core/gate.js` | `defer` |
| `dados/dimensoes-taxonomia.js` | Taxonomia e metadados das 7 dimensões do Anexo III da CAPES. | Nenhuma | `defer` |
| `dados/cadastro-campos.js` | Bundle gerado com os 38 esquemas de formulário de `dados/campos/*.js`. | Nenhuma | `defer` |
| `dados/listas.js` | Catálogos JSON (`/assets/dados/*.json`) e bloco gerado de enums canônicos de `app/schemas/__init__.py`. | Nenhuma | `defer` |
| `pedidos/pedido-itens.js` | Catálogo de itens financiáveis, diárias, rubricas e obrigações para pedidos. | Nenhuma | `defer` |
| `pedidos/pedido-novo.js` | Modal e fluxo de criação, edição e prestação de contas de pedidos de custeio. | `pedidos/pedido-itens.js`, `core/db.js` | `defer` |
| `pedidos/bolsa-novo.js` | Fluxo especializado de solicitação e edição de bolsas de mobilidade. | `pedidos/pedido-itens.js`, `core/db.js` | `defer` |
| `dimensoes/*.js` | Painéis analíticos e mapas D3 específicos das 7 Dimensões (inclui `mapa-cooperacao.js`, `convenios-mapa.js` e 6 `*-dashboard.js`). | `core/db.js`, `dados/dimensoes-taxonomia.js` | `defer` |
| `controllers/cadastro-page.js` | Controlador da folha A4 (`cadastro.html`) reunindo 24 especializadores A4 (PEI, Governança por IES, Orçamento, Riscos, Planos, Projetos, Dimensões, etc.). | `ui/form-cadastro.js`, `dados/cadastro-campos.js`, `core/db.js` | `defer` |
| `controllers/relatorios.js` | Catálogo `CGT_RELATORIOS` (8 peças), cálculo de prazos/completude, comprovações, gerador de dossiês de pedidos (`dossie()`) e exportações PDF/XLSX/CSV. | `core/db.js`, `ui/tabela.js`, `ui/xlsx.js`, `pedidos/pedido-itens.js` | `defer` |
| `controllers/painel-inicio.js`, `dimensao.js`, `orcamento.js`, `plano-acao.js`, `configuracoes.js`, `diagnostico.js`, `beneficiarios.js`, `meus-dados.js`, `plataforma.js`, `index.js`, `hero-widget.js` | Controladores específicos de cada rota/tela. | `core/db.js` e módulos da tela | `defer` |

---

## 5. Automação de Sincronia e Cache-Busting (`scripts/`)

O repositório mantém três scripts Python para manter o frontend sincronizado sem etapa de bundler JS:

| Script | Finalidade | Verificação |
|---|---|---|
| `scripts/gerar_cadastro_campos.py` | Consolida os 38 arquivos de `public/assets/js/dados/campos/*.js` em `public/assets/js/dados/cadastro-campos.js`. | `python3 scripts/gerar_cadastro_campos.py --check` |
| `scripts/gerar_listas_enums.py` | Extrai os enums canônicos de `app/schemas/__init__.py` e atualiza o bloco `BEGIN/END GENERATED ENUMS` em `public/assets/js/dados/listas.js`. | `python3 scripts/gerar_listas_enums.py --check` |
| `scripts/unificar_cache_busting.py` | Calcula o hash SHA-256 (8 hex) do conteúdo dos arquivos CSS/JS e aplica `?v=<hash>` nas 21 páginas HTML e em 4 arquivos JS (`mapa-cooperacao.js`, `nav.js`, `sino-rede.js`, `index.js`). | `python3 scripts/unificar_cache_busting.py --check` |

*Observação do estado atual do repositório*: `gerar_cadastro_campos.py --check` passa com 38 formulários sincronizados; `gerar_listas_enums.py --check` reporta `listas.js` desatualizado frente a `app/schemas/` (32 enums exportados por `GET /api/metadados/enums`); `unificar_cache_busting.py --check` aponta que as páginas ainda referenciam `?v=b611b8c1` enquanto o hash atual calculado dos assets é `d8ac41a6`.
