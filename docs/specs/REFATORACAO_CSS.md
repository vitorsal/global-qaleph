# Refatoração de CSS e Remoção de Estilos Inline — Plano por Tarefas

Este documento define o plano técnico e o prompt de execução para consolidar o CSS compartilhado do **QAleph Global (CAPES-Global.edu)** e eliminar estilos inline em HTML e JavaScript, sem regressões visuais, de acessibilidade ou nos testes automatizados.

---

## Diagnóstico Atual do Repositório

- **Volume CSS atual:** `34` arquivos em `public/assets/css/` somando `37.730` linhas.
- **Concentração e acoplamento:**
  - `public/assets/css/curriculo-internacional.css` (`11.780` linhas) e `public/assets/css/teste.css` (`2.165` linhas) misturam regras específicas com componentes globais (`.tb-cab-acoes`, `.ioc-metrica-switch`, sidebar/topbar).
  - Páginas como `public/redes/orcamento/index.html` importam `11` folhas de estilo externas, gerando CSS não utilizado e bloqueio de renderização (*render-blocking*).
- **Estilos inline existentes:**
  - `1` bloco `<style>` em `public/redes/orcamento/index.html`.
  - `79` atributos `style="..."` distribuídos em `15` arquivos HTML de `public/`.
  - `312` atributos `style="..."` montados via template strings (`innerHTML`) nos scripts de `public/assets/js/`.
  - Injeção dinâmica de tags `<style>` em `public/assets/js/acessibilidade.js`, `public/assets/js/aviso-cookies.js` e `public/assets/js/controllers/hero-widget.js`.
- **CSP (`docker/nginx.conf`):** a diretiva `style-src` mantém `'unsafe-inline'` devido aos estilos inline acima e a widgets de terceiros (`vlibras.gov.br` e `accounts.google.com`).

---

## Pré-requisitos Obrigatórios

- Ler `.agent/skills/ux-design/SKILL.md` e `docs/specs/TIPOGRAFIA_REM.md` antes de editar qualquer estilo.
- Preservar integralmente:
  - Tokens de cor, tema claro/escuro (`html.darkmode`) e alto contraste (`html.qg-alto-contraste`).
  - Isolamento da folha A4 (`public/assets/css/a4-document.css` e `@media print`).
  - Controle de escala em `rem` de `acessibilidade.js` (e painel `#qg-painel` estável).

---

## Divisão em Tarefas

### Tarefa 1 — Auditoria e Inventário de Estilos
- [ ] Mapear todas as ocorrências de `<style>`, atributos `style="..."` em HTML e strings `style=` em `public/assets/js/`.
- [ ] Classificar os estilos encontrados em:
  1. **Layout e estrutura global** (topbar, sidebar `.cg-nav`, grid/flex utilitário, estados `[hidden]` / `.is-hidden`).
  2. **Componentes compartilhados** (tabelas `.tb-*`, modais, cartões `.tl-card`, barras `.gv-barra`, badges).
  3. **Estilos dinâmicos de runtime** (largura de progresso em `%`, coordenadas calculadas de dropdowns).
  4. **Estilos específicos de módulo** (orçamento, mobilidade, diagnóstico, relatório, landing, institucional).
- **Critério de aceite:** lista consolidada sem perder nenhum caso especial de darkmode, A4 ou `@media print`.

### Tarefa 2 — Consolidação da Camada CSS Global
- [ ] Unificar no CSS global (`public/assets/css/style-global.css`, ou camada base + tokens + componentes) os tokens, utilitários e componentes compartilhados que hoje estão espalhados em `curriculo-internacional.css`, `teste.css` e `telas.css`.
- [ ] Criar classes utilitárias e semânticas reutilizáveis para substituir os padrões repetidos dos `style="..."` (ex.: ocultação, espaçamentos na escala 4/8, grids de formulário, alinhamento numérico).
- [ ] Garantir que páginas como `public/redes/orcamento/index.html` deixem de depender de `curriculo-internacional.css` para estilos de cabeçalho, abas ou seletores compartilhados.
- **Critério de aceite:** nenhuma página interna perde estilo ou quebra especificidade em desktop/mobile e claro/darkmode.

### Tarefa 3 — Extração de `<style>` Internos e Injetados por Scripts
- [ ] Mover o bloco `<style>` de `public/redes/orcamento/index.html` para arquivo CSS externo adequado.
- [ ] Extrair o CSS injetado dinamicamente por `public/assets/js/acessibilidade.js` e `public/assets/js/aviso-cookies.js` para CSS externo (garantindo carregamento também nas páginas `/institucional/*.html` que usam `documento.css`).
- [ ] Extrair o CSS injetado por `public/assets/js/controllers/hero-widget.js` para CSS externo (ex.: `public/assets/css/redes.css` ou folha dedicada do hero).
- **Critério de aceite:** zero tags `<style>` estáticas em HTML e zero `document.createElement('style')` nos scripts próprios de `public/assets/js/`.

### Tarefa 4 — Remoção de `style="..."` em HTML e Templates JS
- [ ] Substituir os `79` atributos `style="..."` nos arquivos HTML de `public/` por classes CSS.
- [ ] Substituir os `312` atributos `style="..."` em strings `innerHTML` dos arquivos JS de `public/assets/js/` por classes CSS.
- [ ] Para valores calculados dinamicamente em runtime (ex.: `width` em `%` de barras, posição `top`/`right` de menus flutuantes), aplicar via propriedades DOM/CSSOM (`el.style.width = ...`, `el.style.setProperty(...)`) após inserir o HTML, em vez de concatenar `style="..."` na string HTML.
- **Critério de aceite:** busca por `<style` e `style=` em HTML e templates HTML dentro de JS retorna zero ocorrências no código próprio.

### Tarefa 5 — Enxugamento das Importações `<link rel="stylesheet">`
- [ ] Revisar o `<head>` de todas as páginas em `public/redes/` e `public/institucional/` para que cada página importe apenas o CSS global + o CSS específico do seu módulo (eliminando folhas redundantes ou não utilizadas).
- [ ] Remover regras mortas/duplicadas que ficaram obsoletas após a consolidação.
- **Critério de aceite:** redução no número de requisições CSS bloqueantes por página sem regressão visual.

### Tarefa 6 — Avaliação de CSP (`style-src`) em `docker/nginx.conf`
- [ ] Testar a aplicação com `'unsafe-inline'` removido de `style-src` em `docker/nginx.conf` (após `docker compose restart proxy`) observando o console do navegador em `/`, `/plataforma` e páginas internas.
- [ ] Verificar o comportamento dos scripts de terceiros (`vlibras.gov.br` e `accounts.google.com`):
  - Se não houver violações CSP bloqueantes, manter `style-src` sem `'unsafe-inline'`.
  - Se algum widget externo exigir `'unsafe-inline'` para estilos injetados por terceiros, documentar exatamente qual widget/origem gerou a violação e manter o código próprio 100% livre de estilos inline.
- **Critério de aceite:** zero erros de CSP no console causados pelo código próprio do sistema.

### Tarefa 7 — Cache-Busting e Validação Completa
- [ ] Executar `python3 scripts/unificar_cache_busting.py` e confirmar `--check` aprovado.
- [ ] Executar `npm run test:e2e:chromium` (todos os `54` cenários: i18n, dimensões, perfis, tipografia, desktop/mobile, claro/darkmode e A4/@media print devem passar).
- [ ] Executar `npm run test:lighthouse` e `npm run test:zap` contra `http://localhost:80` e registrar o comparativo antes/depois (Performance, Accessibility, Best Practices, SEO e alertas ZAP).

---

## Prompt Pronto para Outra Conversa

```markdown
Execute o plano de refatoração de CSS documentado em @docs/specs/REFATORACAO_CSS.md, seguindo rigorosamente a ordem das Tarefas 1 a 7.

Regras de execução:
1. Leia `.agent/skills/ux-design/SKILL.md` e `docs/specs/TIPOGRAFIA_REM.md` antes de editar qualquer arquivo de UI/CSS.
2. Trabalhe de forma incremental (por tarefa), preservando darkmode (`html.darkmode`), alto contraste (`html.qg-alto-contraste`), escala `rem` da acessibilidade e a camada A4/@media print (`a4-document.css`).
3. Não junte 37 mil linhas em um único arquivo monolítico sem critério: consolide na camada global apenas tokens, layout base, utilitários e componentes compartilhados, mantendo folhas enxutas por módulo e reduzindo `<link rel="stylesheet">` redundantes por página.
4. Para larguras e posições dinâmicas calculadas em JS, use manipulação via CSSOM (`el.style.*`) ou variáveis CSS após montar o DOM, nunca `style="..."` concatenado em `innerHTML`.
5. Ao concluir cada etapa relevante e ao final (Tarefa 7), valide com `python3 scripts/unificar_cache_busting.py --check`, `npm run test:e2e:chromium`, `npm run test:lighthouse` e `npm run test:zap`, reportando o comparativo antes/depois e qualquer comportamento observado com `vlibras.gov.br` ou `accounts.google.com` no CSP.
```
