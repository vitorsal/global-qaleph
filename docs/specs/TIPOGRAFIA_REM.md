# Padronização de Tipografia e Escala em `rem`

Padronize a tipografia e a escala em `rem` de todo o sistema (CSS e estilos injetados via JS) sem quebrar legibilidade, modo escuro, responsividade mobile ou formulários A4/impressão.

## 1. Família tipográfica padronizada (`Inter` + `JetBrains Mono`)

- Importar **apenas `Inter` e `JetBrains Mono`** do Google Fonts em `public/assets/css/style-global.css` e nos `<link>` HTML (como `tutorial-assinatura-externa.html`), removendo `Roboto` e `Roboto Mono`.
- Definir no `:root` de `public/assets/css/style-global.css`:
  - `--font-main: 'Inter', sans-serif;` (usando `font-variant-numeric: tabular-nums;` em números, valores e tabelas para alinhamento em coluna sem trocar de família)
  - `--font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;`
- Eliminar fontes paralelas e tokens duplicados:
  - Apontar `--cgp-sans` (`comite-gestor.css`), `--doc-sans` (`documento.css`), `--f-main`/`--f-mono` (`tutorial-assinatura-externa.css`) e stacks hardcoded em `aviso-cookies.js`, `hero-widget.js` e `public/redes/comunicacao/index.html` para `var(--font-main)` / `var(--font-mono)`.
  - Substituir `var(--font-sans, var(--font-main))` (`curriculo-internacional.css`) por `var(--font-main)` e stacks monospace literais (`telas.css`, etc.) por `var(--font-mono)`.
  - Manter `--doc-serifa` isolada apenas nos documentos formais/editoriais de `documento.css`.

## 2. Camadas e escala tipográfica em `rem`

No `:root` de `public/assets/css/style-global.css`, trocar `html { font-size: 16px; }` por `html { font-size: 100%; }` e criar tokens semânticos com redução de ~20–25% nos destaques e ajuste moderado no corpo:

- `--fs-display`: `2rem` (ou `clamp(1.625rem, 2.4vw, 2.25rem)`) — KPIs hero e títulos de capa (`painel-inicio.css`, etc.)
- `--fs-kpi`: `1.5rem` — números grandes de cartões e indicadores (`plano-acao-painel.css`, `telas.css`)
- `--fs-h1`: `1.375rem` | `--fs-h2`: `1.125rem` | `--fs-h3`: `0.9375rem` | `--fs-h4`: `0.875rem`
- `--fs-body`: `0.8125rem` (`13px` na base `16px`) — texto base, botões, inputs, tabelas
- `--fs-sm`: `0.75rem` (`12px`) — sidebar, menus, textos auxiliares, dicas
- `--fs-xs`: `0.6875rem` (`11px`, **piso mínimo de leitura**) — badges, `th` de tabelas, metadados
- `--lh-tight`: `1.25` | `--lh-base`: `1.45`
- Ajustar espaçamentos excessivos de cards (`--space-lg` para `1.25rem`) para acompanhar a nova densidade.

## 3. Regras de isolamento e exceções obrigatórias

- **Camada A4 / Impressão (`a4-document.css`, `a4-familias.css`, `pei-a4.css`):** isolar com tokens próprios (`--a4-fs-*`) para que mudanças de escala da interface ou acessibilidade não desalinhem o layout da folha A4 nem a impressão (`@media print`).
- **O que permanece em `px`:** bordas (`1px`/`2px`), `box-shadow`, `outline`, e o `font-size: 16px` em `input, select, textarea` dentro de `@media (max-width: 768px)` (anti-zoom iOS Safari).
- **Widget de acessibilidade (`public/assets/js/acessibilidade.js`):** substituir `raiz.style.zoom` por ajuste percentual em `document.documentElement.style.fontSize` (ex.: `87.5%`, `100%`, `112.5%`, `125%`), mantendo o painel do próprio widget estável.

## 4. Migração de todos os arquivos

- Atualizar `style-global.css`, `teste.css`, `telas.css`, todos os `*-painel.css`, `*-dashboard.css` e demais CSS de módulos em `public/assets/css/`, além de estilos inline em `public/assets/js/*.js`, trocando `font-size` fixo em `px` pelos tokens `--fs-*` correspondentes (garantindo que nada fique menor que `11px`).

## 5. Plano de testes em todas as telas

1. **Auditoria estática no código:**
   - Verificar se restaram `font-size` hardcoded em `px` fora das exceções permitidas (A4, bordas/ícones específicos e `@media (max-width: 768px)` de inputs).
   - Confirmar que não há `font-family` fora de `var(--font-main)`, `var(--font-mono)`, `inherit` ou `--doc-serifa`.
2. **Suíte E2E automatizada (Playwright):**
   - Estender ou rodar `tests/e2e/sistema_completo.spec.ts` cobrindo todas as rotas: Painel, Orçamento, Pedidos CAPES, Beneficiários, Plano de Ação, Relatórios, Estrutura, Instrumentos, Meus Dados, Diagnóstico, Comunicação, Plataforma, as 7 Dimensões e páginas institucionais.
   - Em cada tela (desktop `1440x900` e mobile `390x844`, tema claro e `html.darkmode`), validar automaticamente via `page.evaluate`:
     - `getComputedStyle(el).fontFamily` contém `Inter` nos elementos visíveis (e `JetBrains Mono` nos elementos `code`/mono, exceto ícones `.fi`);
     - Nenhum texto visível tem `fontSize` computado menor que `11px`;
     - Ausência de overflow horizontal (`document.documentElement.scrollWidth <= window.innerWidth`);
     - Ausência de sobreposição ou corte na topbar, sidebar, menus (avatar/idioma/sino), cards de KPI e tabelas;
     - Teste do controle de fonte em `acessibilidade.js` (`A-` / `A+`) e visualização A4 (`/redes/.../cadastro.html`) + `@media print`.
3. **Relatório final:** listar arquivos alterados, qualquer exceção mantida propositalmente, resultado da execução do Playwright e eventuais telas com ajuste fino necessário.
