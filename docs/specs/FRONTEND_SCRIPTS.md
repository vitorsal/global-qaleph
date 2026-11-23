# Especificação e Padronização de Scripts Frontend (QAleph)

> **Documento de Referência Arquitetural — Frontend MPA**
> Data de emissão: Novembro de 2026 | Sistema: QAleph Global (CAPES-Global.edu)

---

## 1. Visão Geral da Arquitetura Frontend

O frontend do **QAleph Global** é estruturado como uma **MPA estática (Multi-Page Application)** de alta performance, servida diretamente pelo Nginx e consumindo uma API REST FastAPI em Python conteinerizada.

Cada rota de módulo (ex: `/redes/dimensoes/governanca/`, `/redes/painel/`, `/redes/relatorios/`) possui seu arquivo `index.html` independente. Para garantir consistência visual, internacionalização, acessibilidade e autenticação unificada, as páginas compartilham uma suíte de scripts em `public/assets/js/`.

```mermaid
flowchart TD
    subgraph PreRender["1. Pré-Renderização Crítica (Síncrono / Head)"]
        T["theme.js (Dark/Light sem FOUC)"]
        I["i18n.js (Idioma & lang no DOM)"]
        A["acessibilidade.js (VLibras, contraste, fonte)"]
        R["rotas.js (Parsing de rede e URLs)"]
    end

    subgraph CoreSecurity["2. Segurança, Auth & Navegação (defer)"]
        G["gate.js (Sessão JWT & Proteção de Rota)"]
        N["nav.js (Header unificado, Menu & Link Perfil)"]
        Sino["sino-rede.js (Notificações da Rede)"]
        Inat["inatividade.js (Timer de inatividade - 1h)"]
        DB["db.js (Cliente REST API & interceptor JWT)"]
    end

    subgraph Componentes["3. Taxonomia, Form, Pedidos & Tabelas (defer)"]
        L["listas.js (ODS, Áreas CAPES)"]
        Tax["dimensoes-taxonomia.js (7 Dimensões)"]
        Campos["cadastro-campos.js (Schemas de formulários)"]
        Form["form-cadastro.js (Gerador dinâmico de formulário)"]
        Tab["tabela.js (Renderizador de tabelas com busca/ordenação)"]
        Ped["pedido-novo / bolsa-novo / pedido-dossie"]
    end

    subgraph Modulo["4. Controlador Específico da Tela (defer)"]
        Mod["dimensao.js / painel.js / relatorios.js / cadastro-page.js / meus-dados.js"]
    end

    PreRender --> CoreSecurity
    CoreSecurity --> Componentes
    Componentes --> Modulo
```

---

## 2. Ordem Canônica de Carregamento

Para evitar erros de referência global (`Uncaught ReferenceError: CGT is not defined`), telas em branco ou quebra de contraste (*FOUC*), a ordem de injeção no `<head>` deve obedecer estritamente aos blocos abaixo:

### Bloco 1: Pré-Renderização Crítica (Síncrono, **sem** `defer`)
Devem executar antes da primeira pintura gráfica da tela pelo navegador:
```html
<script src="/assets/js/theme.js"></script>
<script src="/assets/js/i18n.js"></script>
<script src="/assets/js/aviso-cookies.js" defer></script>
<script src="/assets/js/acessibilidade.js"></script>
<script src="/assets/js/rotas.js"></script>
```

### Bloco 2: Folhas de Estilo (CSS)
```html
<link rel="stylesheet" href="/assets/css/style-global.css">
<link rel="stylesheet" href="https://cdn-uicons.flaticon.com/2.6.0/uicons-regular-rounded/css/uicons-regular-rounded.css">
<link rel="stylesheet" href="/assets/css/teste.css">
<!-- CSS específicos por contexto/módulo quando aplicável:
     /assets/css/telas.css, /assets/css/relatorios.css, /assets/css/relatorios-painel.css,
     /assets/css/painel.css, /assets/css/orcamento-painel.css, /assets/css/plano-acao-painel.css,
     /assets/css/a4-document.css, /assets/css/a4-familias.css, /assets/css/pei-a4.css,
     /assets/css/curriculo-internacional.css, /assets/css/governanca-dashboard.css,
     /assets/css/cooperacao-painel.css, /assets/css/mobilidade-painel.css,
     /assets/css/producao-painel.css, /assets/css/setor-nao-academico-painel.css -->
```

### Bloco 3: Núcleo de Segurança, Auth e Sessão (com `defer`)
```html
<script defer src="/assets/js/nav.js"></script>
<script defer src="/assets/js/gate.js"></script>
<script defer src="/assets/js/inatividade.js"></script>
<script defer src="/assets/js/db.js"></script>
```

### Bloco 4: Dados Compartilhados, Tabelas e Formulários (com `defer`)
```html
<script defer src="/assets/js/xlsx.js"></script>
<script defer src="/assets/js/tabela.js"></script>
<script defer src="/assets/js/cadastro-campos.js"></script>
<script defer src="/assets/js/callables.js"></script>
<script defer src="/assets/js/listas.js"></script>
<script defer src="/assets/js/form-cadastro.js"></script>
<script defer src="/assets/js/dimensoes-taxonomia.js"></script>
<script defer src="/assets/js/suporte.js"></script>
```

### Bloco 5: Inicializador do Módulo da Página (final do `<body>`)
```html
<script>window.CGT_DIM_SLUG = 'governanca';</script>
<script defer src="/assets/js/controllers/dimensao.js"></script>
```

---

## 3. Matriz de Scripts e Dependências

| Arquivo (`public/assets/js/`) | Responsabilidade Principal | Dependências | Modo |
| :--- | :--- | :--- | :--- |
| `theme.js` | Detecção e alternância de tema escuro/claro; manipula classes no `<html>`. | Nenhuma | Síncrono |
| `i18n.js` | Tradução dinâmica (PT base; EN, ES, FR, ZH via `i18n/*.js`); define atributo `lang` e traduz textos com `data-t`. | Nenhuma | Síncrono |
| `acessibilidade.js` | Injeção da barra de acessibilidade (VLibras, contraste, fonte, leitor de voz). | `theme.js`, `i18n.js` | Síncrono |
| `rotas.js` | Parser de URL do QAleph, extração de rede/tenant e lista de rotas reservadas. | Nenhuma | Síncrono |
| `gate.js` | Gatekeeper de autenticação: validação de token JWT, sessão ativa e perfil de rede. | `rotas.js` | `defer` |
| `nav.js` | Renderização da barra superior de navegação, breadcrumbs, abas integradas e link do avatar para `/{rede}/meus-dados/`. | `gate.js`, `rotas.js`, `theme.js` | `defer` |
| `sino-rede.js` | Sino de notificações e pendências da rede no cabeçalho. | `nav.js`, `db.js` | `defer` |
| `inatividade.js` | Encerramento automático de sessão por inatividade (timeout de 60 minutos). | `gate.js` | `defer` |
| `db.js` | Camada de abstração HTTP/REST com o backend FastAPI; anexa token Bearer e expõe `carregar`/`gravar`/`atualizar`/`remover` e endpoints de `meus-dados`. | `gate.js` | `defer` |
| `callables.js` | Camada de compatibilidade para chamadas `/api/functions/{name}`. | `db.js` | `defer` |
| `listas.js` | Cache local e carregamento de listas padronizadas (ODS, IES, Países). | `db.js` | `defer` |
| `dimensoes-taxonomia.js` | Metadados e taxonomias completas das 7 dimensões do Anexo III da CAPES. | Nenhuma | `defer` |
| `cadastro-campos.js` | Schemas de campos e regras de validação para os formulários de cadastro. | `dimensoes-taxonomia.js` | `defer` |
| `form-cadastro.js` | Construtor dinâmico de formulários (modais ou página A4) para inserção e edição de dados. | `cadastro-campos.js`, `db.js` | `defer` |
| `cadastro-page.js` | Controlador da página dedicada em folha A4 (`/redes/cadastro.html`), sincronizado com os schemas Pydantic v2. | `form-cadastro.js`, `cadastro-campos.js`, `db.js` | `defer` (controller) |
| `pei-a4.js` | Renderização e validação em folha A4 do Plano Estratégico de Internacionalização (`plano_acao_pei`). | `cadastro-page.js`, `db.js` | `defer` |
| `gov-ies-a4.js` | Renderização e fluxo A4 de Governança por IES (`governanca_ies`), incluindo anexos comprobatórios. | `cadastro-page.js`, `db.js` | `defer` |
| `orcamento-painel.js` | Painel executivo de orçamento, distribuição por rubrica/IES e gestão de pedidos (`orcamento` e `cadastro.html`). | `db.js`, `cadastro-campos.js` | `defer` |
| `filtros-globais.js` | Barra de filtros globais (`ies`, `tema_id`, `ano`) sincronizada entre módulos. | `db.js` | `defer` |
| `membros-ui.js` | Interface de gestão de membros, convites e equipe (Aba 3 de Estrutura). | `db.js`, `form-cadastro.js` | `defer` |
| `tabela.js` | Componente de grid/tabela interativa com busca, paginação e ordenação. | `db.js` | `defer` |
| `xlsx.js` | Utilitário de exportação de dados tabulares para planilhas `.xlsx`. | Nenhuma | `defer` |
| `suporte.js` | Botão e modal flutuante de abertura de chamados de suporte técnico. | `db.js`, `gate.js` | `defer` |
| `aviso-cookies.js` | Banner LGPD de consentimento de cookies essenciais. | Nenhuma | `defer` |
| `clarity.js` | Telemetria de uso (Microsoft Clarity). | Nenhuma | `defer` |
| `painel-visuais.js` | Componentes de visualização do painel executivo (radar D1-D7, gráficos de orçamento, checklist Anexo II). | `db.js`, `dimensoes-taxonomia.js` | `defer` (controller) |
| `governanca-dashboard.js`, `casa-dashboard.js`, `curriculo-dashboard.js`, `mobilidade-dashboard.js`, `producao-dashboard.js`, `setor-nao-academico-dashboard.js`, `mapa-cooperacao.js`, `convenios-mapa.js`, `d3d4-calc.js` | Dashboards analíticos, cálculos de indicadores e mapas D3 específicos das 7 Dimensões. | `db.js`, `dimensoes-taxonomia.js` | `defer` |
| `pedido-itens.js`, `pedido-catalogo.js`, `pedido-tabelas.js`, `pedido-novo.js`, `bolsa-novo.js`, `pedido-dossie.js` | Suíte modular de criação de pedidos de custeio/bolsas, tabelas auxiliares e montagem do dossiê de impressão. | `db.js`, `cadastro-campos.js` | `defer` |
| `relatorios-catalogo.js` | Catálogo das peças CAPES, cálculo de completude e mapeamento de pendências. | `db.js` | `defer` |

---

## 4. Problemas Identificados no Modelo Atual

1. **Repetição de Boilerplate**: Cerca de 30 a 40 linhas idênticas de tags `<script>` e `<link>` são replicadas em cada uma das ~25 telas em `public/redes/` e `public/institucional/`.
2. **Poluição de Escopo Global**: O ecossistema depende de namespaces globais anexados a `window` (`window.CGT`, `window.CGT_DB`, `window.CGT_ROTAS`, etc.).
3. **Ausência de Cache-Busting Automatizado**: Atualizações de scripts dependem de cache do navegador ou parâmetros manuais (`?v=2.0`), aumentando risco de cache stale em clientes.

---

## 5. Proposta de Evolução e Roadmap

### Curto Prazo: Canonical Script Loader (`cgt-loader.js`)
Para reduzir a duplicação imediata sem introduzir ferramentas de build:
- Criar um script unificado `<script src="/assets/js/cgt-loader.js"></script>` que injeta programaticamente todos os scripts de núcleo na ordem canônica correta com `defer`.
- Mantém a compatibilidade total com o modelo estático do Nginx.

### Médio Prazo (Recomendado): Migração para Bundler Leve (Vite)
Migrar a camada frontend para **Vite**:
1. **ESModules Nativos**: Substituir variáveis globais em `window` por `import` e `export` explícitos.
2. **Minificação & Bundling Automático**: Geração de bundles otimizados por rota (*code-splitting*).
3. **HMR (Hot Module Replacement)**: Recarregamento instantâneo em ambiente de desenvolvimento sem reiniciar o Nginx.
4. **Cache Busting**: Hashing automático de assets (`app.[hash].js`), eliminando problemas de cache em produção.
