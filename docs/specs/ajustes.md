leia este arquivo. vá fazendo os ajustes e registre se a tarefa foi feita ou não ao terminar.
execute somente as tarefas sem marcação de concluida.

## Qualidade de código, segurança e performance (QA automatizada)

> Nota de baseline: `mypy app` registrou 936 erros em 69 arquivos (184 analisados; código legado sem anotações). `import-linter` manteve 2/2 contratos. Playwright (`chromium`) passou 57/57. OWASP ZAP baseline teve `FAIL-NEW: 0` (2 `WARN-NEW` esperados: `10049` e `90004` COOP `same-origin-allow-popups`). Lighthouse atingiu Performance ≥ 80 (80–88), Accessibility ≥ 92 (92–100) e Best Practices 96 em todas as páginas (`SEO=58` nas páginas internas decorre de `noindex` intencional).

tarefa 76- [UX] Consolidar utilitários JS e regras CSS duplicadas apontados pelo `jscpd`: reutilizar `moedaParaNumero` de `public/assets/js/core/db.js:575-600` em `public/assets/js/pedidos/pedido-novo.js:389-414` (28 linhas idênticas) e mover a definição comum de `.cf-topbar-tabs` repetida em `public/assets/css/estrutura.css:31-50` e `public/assets/css/orcamento.css:136-155` (20 linhas idênticas) para `public/assets/css/componentes-globais.css`.
tarefa 77- [BE] Extrair helper compartilhado para lógica Python duplicada apontada pelo `jscpd`: unificar a filtragem de PPGs por `ies` e `ano` repetida nos dois endpoints de `app/routers/planejamento.py:398-416` e `651-669` (22 linhas idênticas) e consolidar o bloco repetido em `app/services/cooperacao_service.py:237-259` e `284-306` (23 linhas).
