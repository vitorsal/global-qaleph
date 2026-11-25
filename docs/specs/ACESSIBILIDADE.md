# Acessibilidade — QAleph Global

Este documento descreve o estado atual de atendimento a **e-MAG 3.1 / WCAG 2.1 nível AA / Lei Brasileira de Inclusão (Lei 13.146/2015)** no QAleph Global (`https://global.qaleph.com`), incluindo o que está implementado, as exceções aceitas, as pendências verificadas no código e os procedimentos de conferência.

> A página pública `public/institucional/acessibilidade.html` (`/acessibilidade`) destina-se aos usuários finais; este arquivo documenta a implementação técnica e os critérios de verificação para manutenção.

---

## Base Normativa

- **Lei 13.146/2015 (LBI), art. 63**: acessibilidade obrigatória em sítios eletrônicos mantidos por empresas no Brasil ou órgãos públicos.
- **Decreto 5.296/2004, art. 47**: acessibilidade em portais institucionais e de governo.
- **Lei 10.436/2002 e Decreto 5.626/2005**: suporte à Língua Brasileira de Sinais (Libras).
- **e-MAG 3.1 / WCAG 2.1 nível AA**: modelo de acessibilidade avaliado pela ferramenta oficial **ASES**.

---

## Implementação Atual

### 1. Barra e Pré-Carregamento (`public/assets/js/ui/acessibilidade.js` + `public/assets/css/widgets-globais.css`)

`acessibilidade.js` é carregado de forma síncrona (sem `defer`) no `<head>` de **todas as 21 páginas HTML** do repositório (`18` em `public/redes/` e `3` em `public/institucional/`), aplicando preferências antes do primeiro paint.

Recursos entregues:

- **Link de pular (`#qg-pular.qg-pular`)**: primeiro elemento focalizável do `<body>`, com `href="#conteudo"` e `accesskey="1"`, movendo o foco para `<main id="conteudo">`.
- **Atalhos e-MAG**: `accesskey="2"` em `<nav>`, `accesskey="3"` no campo de busca (`input[type="search"], #cgt-busca, [role="search"] input`) e `accesskey="4"` em `<footer>`, com `tabindex="-1"` quando o alvo não é nativamente focalizável.
- **Alto contraste (`html.qg-alto-contraste`)**: alternado por `#qg-contraste` (`aria-pressed`), forçando fundo `#000`, texto `#fff`, bordas `#fff`, links `#ff0` sublinhados e foco `:focus-visible` com `outline: 3px solid #ff0`.
- **Tamanho do texto (`html.style.fontSize`)**: botões `A-`, `A` e `A+` (`#qg-menor`, `#qg-normal`, `#qg-maior`) ajustam `document.documentElement.style.fontSize` em percentual (`87.5%` a `150%`, passo `12.5%`), limpando `zoom`. Como `style-global.css` define `--fs-*` em `rem` (`html { font-size: 100%; }`), a interface escala proporcionalmente; já a folha A4 (`public/assets/css/a4-style.css`) mantém tokens fixos em `px` (`--a4-fs-*`) para preservar a diagramação de impressão.
- **Destaque de links (`html.qg-links-destacados`)**: alternado por `#qg-links` (`aria-pressed`), aplicando sublinhado, negrito e contorno pontilhado nos links.
- **Leitura em voz alta (`window.speechSynthesis`)**: botões `Ouvir` e `Parar` com suporte ao idioma ativo (`pt-BR`, `en-US`, `es-ES`, `fr-FR`, `zh-CN`), removidos automaticamente quando o navegador não possui `speechSynthesis`.
- **VLibras**: carregado de forma assíncrona via `requestIdleCallback` (fallback `setTimeout(..., 1500)`) com widget de `https://vlibras.gov.br/app`.
- **Persistência**: preferências armazenadas em `localStorage` sob a chave `qg-acessibilidade` (`contraste`, `links`, `escala`), independente da chave `daf-theme` usada por `core/theme.js`.
- **Impressão (`@media print` em `widgets-globais.css`)**: oculta `.qg-raiz`, `.qg-pular` e `[vw]` durante a impressão.

### 2. Posicionamento dos Widgets Flutuantes

| Elemento | Posição | `z-index` | Observação |
|---|---|---|---|
| `#qg-pular` | Topo esquerdo (visível no `:focus`) | `100000` | Primeiro item do DOM |
| `#cgt-aviso-cookies` | `fixed`, inferior centralizado (`bottom: 16px`) | `9999` | Quando visível, atualiza `--qg-piso` em `.qg-raiz` |
| `.qg-raiz` (barra de acessibilidade) | `fixed`, inferior esquerdo (`bottom: calc(16px + var(--qg-piso))`) | `9998` | Desloca-se para `calc(var(--cg-sidebar-width, 0px) + 16px)` quando `body.has-cg-sidebar` está ativo |
| VLibras (`[vw]`) | Direita (padrão do plugin) | Alto | Mantém fundo transparente em `html.qg-alto-contraste` |

### 3. Alto Contraste e Tema Escuro (`html.darkmode`)

Medição atual nos **23 arquivos CSS** em `public/assets/css/`:

- Existem **491 blocos `html.darkmode`**, contendo **817 declarações literais de cor** (`#hex`/`rgb()`) contra **265 declarações via `var(--...)`**.
- Como grande parte do tema escuro usa cores literais, `html.qg-alto-contraste` em `widgets-globais.css:162-202` aplica seletor amplo com `!important` e exceções explícitas para `img`, `canvas`, `svg`, `video`, `[vw]` e `[vw] *`.

### 4. Landmarks, Títulos, Controles do Hero e Regiões Vivas

- **`<main id="conteudo">`**: presente em **todas as 21 páginas HTML** do repositório.
- **`.sr-only`**: definida em `public/assets/css/style-global.css:152` e `public/assets/css/institucional.css:267`.
- **`<h1>` por página**: explícito no HTML em `redes/index.html`, `redes/plataforma/index.html` (`<h1 class="sr-only" data-t>Plataforma</h1>`) e `institucional/{acessibilidade,privacidade,termos}.html`; nas 16 páginas internas com `ui/nav.js`, o `<h1>` da topbar (`.cg-topbar-title`) é inserido por `nav.js` (e por `painel-inicio.js` / `meus-dados.js` em seus contextos).
- **Controles ocultos do hero (`public/assets/css/redes.css:720,765,838`)**: `.hgo-cta.hgo-audio-hidden`, `.hgo-audio-toggle.hgo-audio-hidden` e `.hgo-video-toggle.hgo-audio-hidden` aplicam `visibility: hidden !important` com atraso de transição de `0.35s`, retirando os botões ocultos da ordem de tabulação sem quebrar o fade. O `<audio class="hgo-audio">` (`hero-widget.js:88`) usa `preload="none"` sem autoplay.
- **Regiões vivas (`role="status"` / `aria-live="polite"`)**: implementadas em `ui/form-cadastro.js:1405`, `ui/suporte.js:83`, `ui/filtros-globais.js:320`, `controllers/configuracoes.js`, `controllers/beneficiarios.js`, `controllers/cadastro-page.js`, `controllers/dimensao.js`, `controllers/meus-dados.js`, `controllers/plataforma.js`, `pedidos/bolsa-novo.js` e `pedidos/pedido-novo.js`.
- **Acordeão do Plano de Ação (`plano-acao.js`)**: cabeçalhos de temas usam `<button type="button">` com `aria-expanded` e `aria-controls`.
- **Gráficos e indicadores visuais**: o radar do painel (`painel-inicio.js:500`), a régua de marcos (`painel-inicio.js:251`), a barra de conformidade (`painel-inicio.js:320`), a barra de rubricas (`painel-inicio.js:559`) e o radar de diagnóstico (`diagnostico/index.html:112`) possuem `role="img"` e `aria-label`.

---

## Exceções Aceitas e Pendências Verificadas no Código

| Critério WCAG | Situação Atual | Evidência no Código |
|---|---|---|
| **1.4.3** Contraste de texto | **Exceção aceita.** Quatro tokens de `:root` sobre `--color-bg: #fafafa` ficam abaixo de 4,5:1 (`--color-info: #1976D2`, `--color-warning: #d97706`, `--color-text-muted: #9e9e9e`, `--color-placeholder: #ababab`). O modo de alto contraste sobrescreve todos os textos para `#fff` sobre `#000`. | `public/assets/css/style-global.css:48-63` |
| **1.4.11** Contraste de borda de campo | **Exceção aceita.** Campos `.input`, `input`, `select` e `textarea` usam `background: var(--color-bg)` e `border: 1px solid var(--color-border-light)` (`#efefef` sobre `#fafafa`; no tema escuro `#2D2D2D` sobre `#1E1E1E`) com `appearance: none` na regra base. | `public/assets/css/style-global.css:264-270, 608-614` |
| **2.4.3** Foco em painel e vazamento de listener | Ao abrir o painel lateral de pedido (`#cp-painel`) em `orcamento.js:1034-1112`, o foco não é movido para dentro do painel. Em `pedidos/pedido-novo.js:2871-2875`, o listener de `Escape` em `document` só é removido dentro do próprio ramo `ev.key === 'Escape'`, permanecendo registrado quando o modal é fechado por clique no overlay ou botão. | `public/assets/js/controllers/orcamento.js:1034-1112`, `public/assets/js/pedidos/pedido-novo.js:2871-2875` |
| **1.1.1** Ícones decorativos sem `aria-hidden` | Nos HTMLs, **69 de 77** ícones `<i class="fi ...">` têm `aria-hidden="true"`; **7** ícones ainda não possuem o atributo (`relatorios/index.html:150,157,166,200,207` e `plano-acao/index.html:120,123`). Nos arquivos JS, **259 de 266** ícones possuem `aria-hidden="true"`. | `public/redes/relatorios/index.html`, `public/redes/plano-acao/index.html` |
| **1.2.2** Legenda de vídeo | Vídeo do hero depende de trilha/legenda externa do conteúdo publicado. | `public/assets/js/controllers/hero-widget.js` |

---

## Como Conferir

1. **Suíte Playwright E2E (`npm run test:e2e`)**:
   - `tests/e2e/sistema_completo.spec.ts` (testes `6.1` a `6.4`) valida automaticamente em viewports desktop (`1440×900`) e mobile (`390×844`), nos temas claro e escuro: ausência de overflow horizontal, `font-size >= 11px`, `font-family` (`Inter` / `JetBrains Mono`), limites e ausência de sobreposição na topbar, comportamento de `acessibilidade.js` (`html.style.fontSize` para `A+`/`A-`/`A`), isolamento da folha A4 (`/redes/cadastro.html`) e ocultação do widget em `@media print`.
   - `tests/e2e/i18n.spec.ts` valida tradução de textos e atributos `lang` nos 5 idiomas (`pt-BR`, `en`, `es`, `fr`, `zh`).
2. **Navegação por teclado**: carregar a página, pressionar `Tab` (o primeiro foco deve abrir o link `#qg-pular` visível no topo esquerdo) e percorrer controles verificando foco visível (`:focus-visible`) e ausência de foco em elementos ocultos.
3. **Leitor de tela (NVDA / VoiceOver)**: testar páginas públicas (`/`, `/acessibilidade`, `/privacidade`, `/termos`) e formulários (`/redes/cadastro.html`, `/redes/meus-dados/`).
4. **Alto contraste e escala de texto**: ativar `Alto contraste` e `A+` até `150%` nas telas internas para verificar legibilidade sobre regras `html.darkmode` e tabelas.
5. **ASES (`asesweb.governoeletronico.gov.br`)**: validação automática externa sobre as rotas publicadas para conformidade com e-MAG 3.1.
