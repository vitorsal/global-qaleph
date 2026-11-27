leia este arquivo. vá fazendo os ajustes e registre se a tarefa foi feita ou não ao terminar.
execute somente as tarefas sem marcação de concluida

tarefa 1 - em /painel/, no modal Implantação da Rede substituir o texto: "Escrever os planos de ação dos temas", por: "Escrever as ações dos temas" — [FEITA]

tarefa 2 - em /painel/ no modal Implantação da Rede procurar um titulo melhor para este modal. me perguntar antes de implementar se gostei da sugestão. — [FEITA]

tarefa 3- em /dimensoes/casa/ o estado vazio ainda mostra dois cards: Estrutura de acolhimento das IES e Registros. ocultar estes cards no estado vazio — [FEITA]

tarefa 4- em /relatorios/ os 3 pontinhos do card Todas as peças estão sem formatação(estilo). ajuste-os — [FEITA]

tarefa 5- a rede holograma do estado de carregamento esta girando. eu quero ela balançando. como se fosse ondas. uma rede balançando em ondas — [FEITA]

tarefa 6- ao clicar em /painel/, Registrar o Termo de Outorga da Rede assinado no modal Primeiros passos da Rede, "ir" que seja direcionado para /estrutura/?aba=3 — [FEITA]

tarefa 7- ao clicar em /painel/, Enviar a ata da primeira reunião do Comitê Gestor no modal Primeiros passos da Rede, "ir" que seja direcionado para /estrutura/?aba=3 — [FEITA]

tarefa 8- de /painel/ pode remover o texto: Rede CAPES-Global · coordenada pela UNIVERSIDADE — [FEITA]

tarefa 9- com os dados de "C:\Users\perei\Downloads\proposta-rede-gaia.pdf" popular o banco de dados da redegaia. começar por /estrutura/ e preencher IES da rede. não mockar e não inventar nenhum dado. vá marcando o que preencher: — [FEITA]

/estrutura/
IES da rede — [FEITA] (6 IES: UFG coordenadora + IF Goiano, URCA, UFRRJ, UNIFESP, UNISC)
Temas estratégicos — [FEITA] (4 temas estratégicos cadastrados com justificativas, objetivos, ODS, prioridades e coordenadores)
Programas de Pós-Graduação (PPGs) Vinculados — [FEITA] (54 PPGs vinculados conforme Anexo I)
Orçamento da Rede — [FEITA] (104 linhas orçamentárias: R$ 7.284.688,84 Comitê Gestor + R$ 55.095.228,44 Temas = R$ 62.379.917,28)

/plano-acao/
completar — [FEITA]
Temas estratégicos da rede — [FEITA] (4 temas completos: Biodiversidade e Sustentabilidade, Saúde Única, Equidade, Diversidade e Redução das Desigualdades, Ciência e Inovação para o Desenvolvimento Sustentável)
Ações e metas do Plano de Ação — [FEITA] (38 ações do Plano de Ação e 250 indicadores/metas populados sem dados mockados)

tarefa 10- percebi agora que a tradução de alguns cards do estado vazio não estão atendendo o i18n: /painel/, /orcamento/, /plano-acao/, /dimensoes/cooperacao/, /dimensoes/mobilidade/, /dimensoes/producao/, /dimensoes/setor-nao-academico/. — [FEITA] (158 chaves ausentes adicionadas em en.js, es.js, fr.js e zh.js e versão de cache i18n.js atualizada para v=3)

tarefa 11- vc consegue me indicar algo para fazermos a documentação do sistema. estou pensando no mkdocs. o que acha? me apresente sugestões

penso em criar uma pasta na raiz mesmo: manual
vou colocar o link para o manual na sidebar

penso em criar uma pasta na raiz mesmo: manual
vou colocar o link para o manual na sidebar a cima de suporte — [FEITA] (Estruturado em manual/ com Material for MkDocs, tema capes-global.css alinhado aos tokens claro/escuro do sistema, 9 páginas de documentação em manual/docs/, build estático em public/manual/, rota /manual/ configurada em docker/nginx.conf e link #cgt-manual com target="_blank" adicionado em nav.js acima de #cgt-suporte)

12- como /estrutura/?aba=3, o formulario Cadastrar reunião ou checkpoint, virou um formulario muito grande é melhor migra-lo para o formato A4, no estilo do sistema. exemplo de formulario com o estilo do sistema: /cadastro.html?rede=gaia&colecao=plano_acao_pei&retorno=%2Fgaia%2Fdimensoes%2Fgovernanca%2F; /cadastro.html?rede=gaia&colecao=governanca_ies&retorno=%2Fgaia%2Fdimensoes%2Fgovernanca%2F; /cadastro.html?rede=gaia&colecao=riscos&retorno=%2Fgaia%2Fdimensoes%2Fgovernanca%2F; /cadastro.html?rede=gaia&colecao=comunicacao&retorno=%2Fgaia%2Fdimensoes%2Fgovernanca%2F — [FEITA] (CGT_REUNIOES_A4 implementado em cadastro-page.js com layout a4-familias, normalização, validação inline de datas/URL/tema e links de anexos; /estrutura/?aba=3 atualizado em configuracoes.js para abrir e editar reuniões na folha A4; estilos em a4-style.css e traduções em i18n v=4)

13- /estrutura/, em Programas de Pós-Graduação (PPGs) Vinculados, os filtros em telas grandes podem ficar na mesma linha do titulo do card. fazer esse mesmo ajuste em outras telas que tenham tabelas com campos de filtros. — [FEITA] (Filtros movidos para .tb-cab-acoes com .tb-barra-linha--inline em configuracoes.js [PPGs Vinculados], orcamento/index.html [Histórico de pedidos], orcamento.js [Contrapartidas], beneficiarios/index.html [Beneficiários cadastrados] e tabela.js; estilos responsivos em style-global.css, estrutura.css e orcamento.css)

14- se for obrigatorio manter a pasta /mnt/c/Users/perei/Documents/docs/capes-global/C:\Users\perei\AppData\Local\lighthouse.hZYQDC no meu projeto, inclui-la no .vscode para oculta-la
o mesmo para o arquivo: /mnt/c/Users/perei/Documents/docs/capes-global/zap-report-baseline.html — [FEITA] (Ambos eram artefatos temporários/não rastreados de execuções anteriores e não são obrigatórios: pasta C:\Users\perei\AppData\Local\lighthouse.hZYQDC e arquivo zap-report-baseline.html removidos da raiz; padrão zap-report*.html adicionado em .vscode/settings.json e .gitignore)

15- 