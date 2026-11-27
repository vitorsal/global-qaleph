leia este arquivo. vá fazendo os ajustes e registre se a tarefa foi feita ou não ao terminar.
execute somente as tarefas sem marcação de concluida

tarefa 1- com esses csvs eu consigo alimentar o banco de dados do sistema? "C:\Users\perei\Downloads\3.csv"
"C:\Users\perei\Downloads\2.csv"
"C:\Users\perei\Downloads\1.csv"

alimente o banco de dados de produção e também leve os dados da openalex

acho que vou ter que levar todas as publicações pra conseguir fazer os calculos de pocentagem

quero que exista uma seção de card(selecionado por abas) em que cada aba tenha uma tabela:
Totais gerais: Total de artigos únicos; Com coautoria internacional (filiação dos autores); Em revistas estrangeiras (filiação da revista ≠ BR);  Em revistas brasileiras (BR); Revista sem país identificado (51 ISSNs)

Resumo por IES: Total Artigos	;Coautoria Int;.	% Coaut. Int.;	Revista Estrangeira	% ;Rev. Estr.;	Revista BR	Sem país;


Tabela completa por Ano e por IES: Ano;	IES	Total Artigos	;Coautoria Int.;	% Coaut. ;Int.;	Revista Estrangeira	;% Rev. Estr.;	Revista BR	;Sem país;

depois uma comparação de totais gerais por base. scopus, openalex, sucupira — [PARCIALMENTE FEITA] (Carga completa dos CSVs `1.csv`, `2.csv` e `3.csv` executada em `producoes_intelectuais` via `app/tasks/coletores/importar_scopus_csv.py` + migração `h5c6d7e8f9a0`: 51.011 vínculos IES / 49.476 publicações únicas / 39.437 artigos únicos da Rede GAIA, com 579 homônimos estrangeiros filtrados e países dos periódicos via OpenAlex em `app/db/seeds/issn_paises_openalex.json`; endpoints `/api/producoes/{rede_id}/tabelas-scopus`, `/comparativo-bases` e `/distribuicao` implementados; card selecionado por abas [Totais gerais, Resumo por IES, Por Ano e por IES] e comparativo Scopus × OpenAlex × Sucupira adicionados na Dimensão 6 em `public/assets/js/controllers/dimensao.js`, `public/assets/js/dimensoes/producao-dashboard.js` e `public/assets/css/producao.css`, com cache-busting `?v=95867d25`. Pendente apenas a carga ao vivo das obras da OpenAlex por IES em `openalex_ies`/`producao_comparativo_bases` porque a API `api.openalex.org` retornou HTTP 429 `daily_budget` [$0 restante no IP compartilhado até 00:00 UTC]; suporte a `OPENALEX_API_KEY` já adicionado em `app/tasks/lib/coletor.py` e `app/tasks/coletores/producao_comparativo_bases.py` para executar assim que houver chave ou após o reset diário.)[FEITO]

tarefa 2- vc consegue outras coisas no sistema que tem esse mesmo problema? trechos de código fazendo exatamente a mesma coisa, violando a heurística de consistência do Nielsen — [FEITO] (Auditoria concluída no frontend `public/assets/js/`: mapeados 7 padrões duplicados em controllers e dashboards que reimplementam componentes já existentes em `core/db.js`, `ui/tabela.js`, `ui/xlsx.js` e `ui/filtros-globais.js` — (1) paginação `.tb-paginacao`/`.dm-paginacao` fora de `ui/tabela.js` em `configuracoes.js`, `orcamento.js` e `dimensao.js`; (2) abertura/fechamento de `<dialog>` e clique no backdrop repetidos manualmente em `configuracoes.js`, `orcamento.js`, `dimensao.js`, `beneficiarios.js`, `relatorios.js` e `sino-rede.js`; (3) controle de abas `.ioc-tabs-nav`/`.ioc-tab-btn` (`ativarAba`/`abrirAba` e integração `.cf-topbar-tabs` em `.navbar-left`) replicado em `casa-dashboard.js`, `curriculo-dashboard.js`, `governanca-dashboard.js`, `dimensao.js`, `configuracoes.js` e `orcamento.js`; (4) botão toggle de filtros da topbar reimplementado em `dimensao.js` [`injetarBotaoToggleD6`] em vez de `CGT_FILTROS_GLOBAIS.criarBotaoToggle`; (5) exportação CSV manual com `new Blob` em `dimensao.js` [`exportarCsvAnoIes`] em vez de `CGT_XLSX.baixarCsv`; (6) estados vazios `.cgt-vazio` montados manualmente em vez de `CGT.vazio`; e (7) utilitários `esc()`, `fmtData` e `fmtMoedaLocal` redeclarados localmente em dezenas de arquivos apesar de existirem em `window.CGT`.)


