<!-- GERADO AUTOMATICAMENTE por scripts/gerar_docs_requisitos.py
     Fonte: docs/specs/requisitos.md — não edite este arquivo à mão. -->

# 3.8. Especificação de Painéis e Dashboards (Outputs, KPIs e Visualizações)

## 3.8.0. Diretrizes de Design dos Painéis das Dimensões (3.8.1 a 3.8.7)
Regras de composição visual aplicáveis aos sete painéis das dimensões da internacionalização, para que cada tela responda a perguntas de gestão em uma única dobra, sem sacrificar o detalhamento:
1. **Grade fixa de 4 cards ($2 \times 2$):** cada painel de dimensão apresenta **no máximo 4 cards analíticos** acima das abas. Toda granularidade adicional (listas nominais, matrizes extensas, bases completas) desce para as **abas de registros** do próprio painel, que permanecem inalteradas como fonte de detalhe e exportação.
2. **Uma unidade por escala:** é vedado compartilhar o mesmo eixo entre grandezas de naturezas diferentes (ex.: nº de eventos ao lado de nº de participantes, ou projetos ao lado de redes/consórcios). Quando houver necessidade de comparar grandezas distintas, usar ***small multiples*** (mini-gráficos alinhados pelo mesmo eixo categórico, com escalas próprias) em vez de barras agrupadas na mesma escala.
3. **Sem codificação redundante:** a mesma variável não é representada duas vezes no mesmo painel (ex.: mapa coroplético e ranking de países). Mapas coropléticos são evitados por distorcerem a percepção em função da área territorial do país, sendo substituídos por **barras horizontais ranqueadas** com *pills* de continente e bloco econômico.
4. **Separação entre análise e operação:** cards são superfícies de leitura. Ferramentas de **entrada e edição em lote**, filas de revisão e diretórios nominais de pessoas não ocupam cards analíticos — vivem nas abas de registros, no Painel de Estrutura da Rede (3.8.12) ou em telas de auditoria diagnóstica, e são classificados como **Pós-MVP** quando não bloqueiam a operação.
5. **Comparação entre IES como eixo primário:** por ser a redução de assimetrias entre as instituições o objetivo central do Edital, **ao menos um dos 4 cards de cada dimensão compara as IES da Rede entre si**, com as instituições no eixo categórico e ordenação que torne a assimetria pré-atentiva (barras empilhadas 100%, barras divergentes, *dumbbell* ou *heatmap*).
6. **Leitura pré-atentiva e razão dado-tinta:** priorizar posição e comprimento (barras, pontos em eixo comum) sobre área e ângulo; reservar cor saturada para exceções, alertas e para o recorte de execução (`2026+`); suprimir grades, molduras e rótulos redundantes.
7. **Cada card declara a pergunta que responde:** a especificação de todo card registra explicitamente o campo *Responde* — a decisão de gestão que a visualização sustenta.

## 3.8.1. Painel de Governança e Compromisso Institucional (Dimensão 1)

### 1. Filtros do Painel
Barra retrátil de filtros com exibição de *chips* dos filtros ativos e botão para limpar seleção:
* **IES da Rede:** `Todas as IES (com contagem)` ou uma instituição específica da rede.
* **Ano de referência:** `Ano mais recente de cada IES` (padrão) ou um ano específico extraído dos registros de Infraestrutura e Comunicação.
* **Situação do PEI:** `Todas`, `Publicado e integrado ao PDI`, `Publicado (aguardando integração ao PDI)`, `Em elaboração` ou `Não possui`.

### 2. Roteiro Inicial (Onboarding Guiado) *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*
Exibido quando a base de Governança ainda não possui marcos, itens do plano de governança, riscos, ações de comunicação nem membros de comitê cadastrados, apresentando barra de progresso em 4 etapas:
1. **Infraestrutura das IES:** `X de Y` IES registradas.
2. **Comitê Gestor:** Membros ativos vs. meta paritária de `1 Pró-Reitor` e `1 responsável de RI` por IES.
3. **Prazos da CAPES:** Ação para geração automática dos marcos obrigatórios a partir da data de assinatura do Termo de Outorga.
4. **Plano de Governança:** `X de 7` itens preenchidos.

### 3. Cards de KPI, Gráficos e Matrizes de Monitoramento
Grade de **4 cards** ($2 \times 2$), conforme as diretrizes de 3.8.0:

* **Card 1 — Régua de Prazos CAPES e Pendências Críticas** *(linha do tempo horizontal + lista priorizada ao lado)*
  * *Consolida:* os antigos cards `A. Pendências com o Edital` e `B. Prazos CAPES do Projeto`.
  * *KPIs no cabeçalho:* `X de Y` marcos entregues e contagem total de pendências abertas.
  * *Linha do tempo:* eixo temporal contínuo da vigência (`2026–2031`) com marcador de `Hoje`, marcações anuais e pontos codificados por status (`entregue`, `atrasado/rejeitado`, `urgente ≤ 30 dias`, `pendente`), cobrindo Ata Inicial de 60 dias, Relatório Ano 1, Avaliação Intermediária, Relatório Ano 3, Avaliação Final, Indicadores de Evolução e Prestações de Contas.
  * *Lista priorizada:* alertas abertos ordenados por severidade (`Crítico / Atrasado / Urgente / Sem comprovante` antes de `Pendente / Risco / Reunião`), cada um com botão de ação direta — marcos CAPES vencidos, rejeitados ou com prazo $\le 30$ dias; Comitê Gestor sem membros ou sem paridade por IES; itens em branco no Plano de Governança (`X de 7`, com atalho para a aba correspondente); **IES Coordenadora** sem PEI enviado (pendência crítica desde a inscrição — Alteração SEI nº 2685287), diferenciando **IES Associadas** com PEI em elaboração/construção (meta ao longo da vigência — Edital item 7.2, III); riscos críticos abertos (Probabilidade Alta $\times$ Impacto Alto não mitigados); ações de comunicação com `Status do Link = Fora do Ar` (**Formulário 1.6**, alimentado pela verificação periódica da **Seção 5.3** ou por marcação manual da equipe de comunicação, exibindo a data da `Última verificação`); reuniões realizadas sem comprovante anexado e reuniões agendadas para os próximos 15 dias.
  * *Responde:* a Rede está em dia com as entregas formais à CAPES e quais bloqueios exigem decisão imediata?
* **Card 2 — Matriz de Assimetrias de Infraestrutura** *(heatmap comparativo IES $\times$ Estrutura)*
  * *Mantém:* o antigo card `E. Infraestrutura das IES`.
  * *KPIs no cabeçalho:* `X de Y` IES com unidade de RI $\cdot$ `Z` com centro de idiomas.
  * *Matriz (linhas = IES da Rede; colunas = atributos de estrutura, com ano de referência):* marcadores visuais (`Possui`, `Parcial`, `Não possui`, `Sem registro`) para Status do PEI, Unidade de RI e Centro de idiomas; coluna sintética de **Recursos de internacionalização** (`X/10`, com célula codificada por intensidade); e **Saldo de Compartilhamento** (`cede X · recebe Y`), evidenciando quem pode apoiar quem.
  * *Responde:* onde estão as assimetrias estruturais entre as universidades da Rede e quais instituições têm capacidade de apoiar as demais?
* **Card 3 — Matriz de Riscos Institucionais** *(heatmap $3 \times 3$ Probabilidade $\times$ Impacto)*
  * *Mantém:* o antigo card `F. Riscos`.
  * *KPIs no cabeçalho:* total de riscos mapeados, mitigados, em monitoramento e sem classificação.
  * *Gráfico e destaque:* grade $3 \times 3$ de Probabilidade (`Baixa`, `Média`, `Alta`) $\times$ Impacto (`Baixo`, `Médio`, `Alto`) com contagem por quadrante e escala visual de severidade, acompanhada do destaque automático do risco aberto de maior severidade (`Crítico` ou `Alto`) com seu prazo de mitigação.
  * *Responde:* quais ameaças operacionais ou orçamentárias estão abertas e com prazo correndo?
* **Card 4 — Comunicação e Conformidade de Divulgação** *(barras horizontais empilhadas por IES)*
  * *Substitui:* o antigo card `G. Comunicação e Divulgação (Gráfico por Idioma)`, que relegava o dado regulatório a um *badge*.
  * *KPIs no cabeçalho:* `N` ações registradas, `X de Y citam a CAPES` e contador de ações com `Status do Link = Fora do Ar` (**Formulário 1.6**), com indicação da data da verificação mais recente e rótulo `Não verificado` quando a rotina da **Seção 5.3** ainda não tiver percorrido os registros do recorte.
  * *Gráfico:* uma barra por IES com o volume de ações segmentado em **Com citação obrigatória à CAPES** vs. **Sem citação** (cláusula de divulgação institucional do Anexo VIII, Cláusula 2.3, X), ordenado pelo maior déficit de conformidade, com *pills* de filtro por idioma (`Português`, `Inglês`, `Espanhol`, `Outro`) e *badge* de links `Fora do Ar` por instituição (derivado do `Status do Link`, com atalho para a aba `Comunicação` filtrada por esse status).
  * *Responde:* as instituições estão dando visibilidade à Rede cumprindo a exigência de referência ao fomento da CAPES?

**Realocações decorrentes do redesenho:**
* O antigo card `C. Pessoas da Rede` (busca nominal, *chips* por papel e lista de contatos) é um **diretório operacional**, não uma visualização analítica: passa a existir apenas no **Painel de Estrutura da Rede** (3.8.12, bloco de Comitês, Membros e Mandatos).
* O antigo card `D. Plano de Governança` (barra de progresso de 7 itens e checklist por grupo) é absorvido pelo **Card 1** como pendência priorizada (`X de 7`), com o checklist completo mantido na aba `Plano de Governança (X/7)`.

### 4. Registros em Abas (Tabelas Detalhadas)
Conjunto de **8 abas** na base do painel (filtradas pelos seletores globais), com contador por aba e ações de inclusão, edição e exportação: `PEI`, `Infraestrutura`, `Compartilhamento`, `Plano de Governança (X/7)`, `Riscos`, `Comunicação`, `Marcos CAPES` e `Reuniões e Checkpoints`.


## 3.8.2. Painel de Cooperação e Visibilidade Internacional (Dimensão 2)

### 1. Filtros do Painel
Barra retrátil com *chips* removíveis dos filtros ativos e botão para limpar tudo:
* **Instituição (IES):** `Todas as IES` ou uma instituição participante da rede.
* **Período (Ano):** `Todos` ou um ano específico de início.
* **Status:** `Todos os status`, `Vigente` ou `Encerrado`.
* **Tema Estratégico:** `Todos os temas` ou um tema com contagem de registros.
* **Filtros cruzados interativos** (ativados ao clicar nas barras, nos *pills* de continente/bloco ou nas séries anuais): `País`, `Continente`, `Bloco Econômico` (`União Europeia`, `BRICS`, `Mercosul`) e `Instrumento`.

### 2. Roteiro Inicial (Onboarding Guiado) *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*
Quando não há nenhum registro nas frentes da dimensão, o painel apresenta um roteiro em 5 etapas com botões diretos de cadastro:
1. Acordos, convênios e cotutelas
2. Bancas com participação internacional
3. Projetos de cooperação internacional
4. Redes e consórcios internacionais
5. Eventos no exterior e visibilidade

### 3. Cards de KPI, Mapas e Gráficos
Grade de **4 cards** ($2 \times 2$), conforme as diretrizes de 3.8.0:

* **Card 1 — Grau de Formalização das Parcerias por IES** *(barras horizontais empilhadas 100% + linha consolidada da Rede)*
  * *Funde:* os antigos cards `A. Síntese de Parcerias`, `B. Situação da Rede` e `E. Matriz Comparativa por IES`.
  * *KPIs e badges no cabeçalho:* total de parcerias no recorte, quantidade de países, `X de Y` IES com parcerias, parcerias com países **BRICS** e contador de pendências com ação direta (parcerias sem acordo formal, sem documento anexado ou sem ano de início; cotutelas sem PPG ou sem quantidade de discentes; frentes da dimensão sem registro; IES sem nenhuma parceria).
  * *Gráfico:* uma barra por IES (clicável para filtrar) dividida em `Formais` (acordo/convênio, cotutela/dupla titulação e memorando de entendimento), `Projetos financiados`, `Sem acordo formal` e `Em prospecção`, exibida em proporção 100% com colunas de contagem absoluta ao lado e **linha consolidada da Rede** como referência; observações automáticas no rodapé destacam instituições sem parceria formal ou com alta proporção de colaborações informais.
  * *Responde:* quais universidades possuem cooperação institucionalizada e quais dependem de colaborações informais?
* **Card 2 — Distribuição Geográfica dos Parceiros** *(barras horizontais ranqueadas Top 10 + pills de continente e bloco)*
  * *Substitui:* os antigos cards `C. Mapa-Múndi Interativo` e `D. Principais países`, que codificavam a mesma variável duas vezes. O mapa coroplético é **descartado** por distorcer a percepção em função da área territorial (países extensos com uma única parceria dominam a leitura, enquanto parceiros europeus desaparecem).
  * *KPIs e controles:* *badge* com total de países distintos (`de N`), *pills* clicáveis de continente (`América Latina/Caribe`, `América do Norte`, `Europa`, `Ásia`, `África`, `Oceania`) e de bloco econômico (`União Europeia`, `BRICS`, `Mercosul`), que filtram o painel.
  * *Gráfico:* ranking dos 10 principais países parceiros em barras horizontais clicáveis, com destaque visual para países **BRICS**, rótulo de contagem por barra e rodapé consolidando os países adicionais e os totais por continente.
  * *Responde:* em quais países e blocos geopolíticos a cooperação internacional da Rede está concentrada?
* **Card 3 — Evolução Histórica da Cooperação** *(colunas empilhadas por ano + linha de tendência)*
  * *Mantém:* o antigo card `F. Parcerias por ano de início`.
  * *Condição de exibição:* quando ao menos 50% dos acordos possuem ano de início informado (com nota de cobertura `X de Y acordos com ano informado`).
  * *Gráfico e interatividade:* colunas verticais empilhadas por IES ao longo dos anos (`2017–2031`), sobrepostas pela linha de tendência do total anual da Rede e com marcação visual do início da execução (`2026`); clique no ano filtra o painel e a legenda por IES permite ocultar/isolar séries.
  * *Responde:* qual é o ritmo de expansão das parcerias antes e durante a execução do projeto?
* **Card 4 — Atividades Acadêmicas Conjuntas por IES** *(small multiples — 4 mini-barras horizontais sincronizadas)*
  * *Substitui:* os antigos cards `G. Cotutela e dupla titulação`, `H. Projetos Conjuntos & Redes` e `I. Bancas & Visibilidade`, que misturavam unidades incompatíveis no mesmo eixo.
  * *Gráfico:* quatro mini-painéis alinhados pelas mesmas IES no eixo Y, **cada um com escala própria** — (1) `Cotutela / Dupla Titulação` (com KPI de discentes beneficiados e PPGs envolvidos), (2) `Projetos Financiados` (com *pills* de fomento `Nacional`, `Internacional`, `Misto`), (3) `Bancas com Estrangeiros` (`Doutorado` e `Mestrado`) e (4) `Redes & Eventos no Exterior` (incluindo prêmios, cátedras e comitês editoriais).
  * *Responde:* quais instituições convertem acordos formais em resultados acadêmicos concretos?

**Realocações decorrentes do redesenho:**
* O antigo card `J. Ainda sem registro` é absorvido pelos alertas do **Card 1** e pelo estado vazio do painel.
* O *modo extraído de acordos* do antigo card `G` (tabela nominal de cotutelas com botão de completar registro) é uma superfície de entrada de dados: migra para a aba `Acordos e convênios internacionais`.

### 4. Registros em Abas (Tabelas Detalhadas)
Conjunto de **5 abas** na base do painel com filtro aplicado, modal de detalhes e ações de cadastro, edição e exclusão: `Acordos e convênios internacionais`, `Bancas com Participação Internacional`, `Projetos de Cooperação Internacional`, `Redes e Consórcios Internacionais` e `Eventos no Exterior e Visibilidade Internacional`.



## 3.8.3. Painel de Internacionalização do Currículo (IoC) — Dimensão 3

### Ações da Barra Superior
* **Ver diagnóstico desta dimensão:** Abre janela comparativa por instituição da rede com colunas de `Base`, `Atual`, variação ($\Delta$) e barra visual de `Situação`, linha consolidada de `Média da Rede`, edição direta de notas (`0` a `100`) para perfis autorizados e lista de declarações preenchidas (*Disciplinas em língua estrangeira* e *Períodos letivos apurados*).
* **Menu Cadastrar:** Atalho direto para abertura dos formulários de *Página de PPG em língua estrangeira*, *Disciplina em língua estrangeira* ou *Curso / Iniciativa Multilíngue*.

### 1. Filtros do Painel
Barra retrátil de filtros com exibição de *chips* removíveis dos filtros ativos, botão para limpar a seleção e integração com os filtros globais de instituição e ano:
* **IES da Rede:** `Todas as IES (com contagem)` ou uma instituição específica da rede.
* **Idioma:** `Todos os idiomas` ou um idioma específico dentre os registrados (`Inglês`, `Espanhol`, `Francês`, `Português (PLE)`, `Alemão`, `Italiano`, `Libras`, `Outro`).
* **Ano:** `Ano mais recente` (padrão para o comparativo de disciplinas; em cursos e iniciativas exibe todos os anos quando não selecionado) ou um ano específico extraído das disciplinas, cursos e iniciativas cadastrados.

### 2. Roteiro Inicial (Onboarding Guiado) *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*
Exibido quando ainda não há páginas de PPGs, disciplinas nem cursos/iniciativas cadastrados na dimensão, ocultando os demais cards do painel e apresentando um roteiro em 3 etapas com botão direto de cadastro:
1. **Páginas dos PPGs em língua estrangeira** (exibe a contagem de PPGs da rede já disponíveis no sistema) — atalho para cadastro.
2. **Disciplinas em língua estrangeira** — atalho para cadastro.
3. **Capacitação linguística e diversificação curricular** — atalho para cadastro.

### 3. Cards de KPI, Gráficos e Matrizes de Monitoramento
Grade de **4 cards** ($2 \times 2$), conforme as diretrizes de 3.8.0:

* **Card 1 — Cobertura de Páginas dos PPGs em Língua Estrangeira** *(barras horizontais empilhadas por IES + alerta por nota CAPES)*
  * *Mantém:* o antigo card `A. Páginas dos PPGs em língua estrangeira`.
  * *KPI principal:* `X de Y PPGs com página verificada · Z%` (com atalho para cadastro).
  * *Gráfico:* uma barra por IES segmentada em `% Publicadas e ativas`, `% Em atualização/tradução` e `% Sem página`, ordenada pelo maior percentual de páginas verificadas, com a razão `verificadas / total` rotulada ao lado.
  * *Alerta embutido:* lista dos PPGs sem página ordenada da maior para a menor **nota CAPES**, destacando os de notas `5–7` ainda pendentes (limitada a 6 registros, com `Ver todos / Mostrar menos`, ou mensagem de conclusão quando não há pendências).
  * *Responde:* a contrapartida institucional de portais multilíngues dos PPGs está sendo cumprida, e quais programas de maior nota seguem descobertos?
* **Card 2 — Evolução de Disciplinas em Língua Estrangeira vs. Linha de Base** *(gráfico de halteres / dumbbell plot por IES)*
  * *Aperfeiçoa:* o antigo card `B. Disciplinas em língua estrangeira`, cujas barras duplas lado a lado dificultavam a leitura do ganho ou da queda frente ao diagnóstico.
  * *Condição de exibição:* quando há disciplinas cadastradas ou alguma instituição com linha de base registrada no diagnóstico.
  * *KPIs no cabeçalho:* total de disciplinas ofertadas no ano de referência e total de discentes matriculados.
  * *Gráfico:* para cada IES, um haltere conectando o ponto da **Média da Linha de Base** (média anual dos 4 períodos letivos apurados) ao ponto do **Ano de Referência**, com seta e cor indicando o sentido da variação ($\Delta$), rótulo numérico do delta e de discentes matriculados, ordenado pelo maior avanço; nota de rodapé explicando a apuração da média.
  * *Responde:* cada universidade ampliou ou reduziu a oferta de disciplinas em idioma estrangeiro em relação ao diagnóstico?
* **Card 3 — Diversidade Linguística** *(barras horizontais agrupadas por idioma)*
  * *Aperfeiçoa:* o antigo card `C. Idiomas de ensino`, que escondia os idiomas das páginas de PPG em um rodapé textual.
  * *Gráfico:* por idioma (`Inglês`, `Espanhol`, `Francês`, `Português (PLE)`, `Alemão`, `Italiano`, `Libras`, `Outros`), duas barras agrupadas comparando `Disciplinas ofertadas` e `Páginas de PPG ativas` — grandezas de mesma natureza (contagem de ofertas), ordenadas por volume decrescente, com contagem absoluta e percentual sobre o total.
  * *Responde:* o multilinguismo da Rede está concentrado no inglês ou contempla outros idiomas e o Português para Estrangeiros (PLE)?
* **Card 4 — Iniciativas Formativas e Público Alcançado** *(barras horizontais empilhadas por categoria)*
  * *Substitui:* a tabela densa do antigo card `D. Capacitação linguística e diversificação curricular`.
  * *KPIs no cabeçalho:* total de iniciativas (com indicação do ano quando filtrado), instituições participantes e atalho `Ver iniciativas` para a aba correspondente.
  * *Gráfico:* ranking das categorias (`Português (PLE / PLA)`, `Módulo internacional / COIL`, `Matriz curricular`, `Língua estrangeira`, `Interculturalidade`, `Gestão de RI` e `Outros`) pelo total de participantes, com cada barra segmentada em `Discentes`, `Docentes` e `Técnicos`.
  * *Responde:* quais ações de capacitação curricular alcançam maior público acadêmico e qual é a composição desse público?

**Realocação decorrente do redesenho:** a matriz consolidada por tipo (descrição da categoria e contagens de iniciativas, docentes, discentes e técnicos, com linha `Total`) permanece disponível na aba `Cursos e iniciativas`.

### 4. Registros em Abas (Tabelas Detalhadas)
Conjunto de **3 abas** na base do painel (filtradas pelos seletores do painel), com contador por aba, campo de busca textual e ações de cadastro e edição:
* **Páginas dos PPGs:** Colunas `PPG`, `IES`, `Nota`, `Idioma`, `Link` e `Data da verificação`.
* **Disciplinas:** Colunas `Disciplina`, `PPG`, `Idioma`, `Ano`, `Semestre` e `Matriculados`.
* **Cursos e iniciativas:** Colunas `Curso / Iniciativa`, `Tipo`, `IES`, `Início`, `Docentes`, `Discentes` e `Técnicos`.




## 3.8.4. Painel de Internacionalização em Casa (IaH) — Dimensão 4

### Ações da Barra Superior
* **Ver diagnóstico desta dimensão:** Abre janela comparativa por instituição da rede com colunas de `Base`, `Atual`, variação ($\Delta$) e barra visual de `Situação`, linha consolidada de `Média da Rede`, edição direta de notas (`0` a `100`) para perfis autorizados e status de preenchimento da declaração *Estrangeiros presentes na IES*.
* **Menu Cadastrar:** Atalho direto para abertura dos formulários de *Evento no Campus / Virtual*, *Estrangeiro Presente na IES* ou *Programa / Ação de Acolhimento*.

### 1. Filtros do Painel
Barra retrátil de filtros com exibição de *chips* removíveis dos filtros ativos, botão para limpar a seleção e integração com os filtros globais de instituição e ano:
* **IES da Rede:** `Todas as IES (com contagem de instituições)` ou uma instituição específica da rede.
* **Ano:** `Ano mais recente / presentes hoje` (padrão que considera o ano mais recente nos eventos, os estrangeiros presentes na data atual e todas as ações de acolhimento) ou um ano específico extraído dos registros de eventos, ações de acolhimento e início de permanência de estrangeiros.

### 2. Roteiro Inicial (Onboarding Guiado) *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*
Exibido quando ainda não há eventos, estrangeiros presentes nem ações de acolhimento cadastrados na dimensão, ocultando os demais cards e tabelas e apresentando um roteiro em 3 etapas com botão direto de cadastro:
1. **Eventos no campus** — atalho para cadastro.
2. **Estrangeiros presentes** — atalho para cadastro.
3. **Ações de acolhimento** — atalho para cadastro.

### 3. Cards de KPI, Gráficos e Matrizes de Monitoramento
Grade de **4 cards** ($2 \times 2$), conforme as diretrizes de 3.8.0:

* **Card 1 — Eventos no Campus e Alcance Internacional** *(barras horizontais empilhadas de público por IES + banner do Seminário Anual)*
  * *Corrige:* o antigo card `A. Eventos no campus`, que colocava nº de eventos e nº de participantes na mesma escala de barras duplas, esmagando visualmente a série menor.
  * *Banner no topo:* status do **Seminário Anual de Intercâmbio da Rede** do ano de referência — `Realizado` (com título e instituição anfitriã) ou `Pendente` (Edital item 7.3).
  * *KPIs no cabeçalho:* total de eventos no ano de referência, total de participantes e quantidade/percentual de público estrangeiro (com atalho `Ver eventos`).
  * *Gráfico:* uma barra por IES com o **público total** segmentado em `Público Internacional` e `Público Local`, com o **número de eventos anotado como rótulo ao lado da barra** (fora da escala de público), ordenado por alcance internacional.
  * *Responde:* os eventos locais estão alcançando tanto estudantes brasileiros sem mobilidade quanto público estrangeiro?
* **Card 2 — Estrangeiros Ativos no Campus por IES e Perfil** *(barras horizontais empilhadas por IES)*
  * *Extrai:* a matriz por IES e categoria do antigo card `B. Estrangeiros na rede`, convertendo-a em gráfico comparativo.
  * *Regra de apuração:* considera estrangeiros presentes na data atual (ou no ano filtrado) e **desconsidera vínculos de mobilidade formal**, contabilizados na Dimensão 5.
  * *KPIs no cabeçalho:* total de estrangeiros presentes e atalho `Ver pessoas` para a aba correspondente.
  * *Gráfico:* uma barra por IES segmentada em `Docentes`, `Pesquisadores`, `Pós-graduandos` e `Técnicos`, ordenada pelo total de presentes.
  * *Responde:* qual é o grau de presença internacional permanente ou visitante em cada campus, e com que perfil?
* **Card 3 — Origem Geográfica dos Estrangeiros** *(barras horizontais Top países + filtro regional)*
  * *Separa:* o gráfico geográfico que estava embutido no antigo card `B`.
  * *KPI e controles:* total de países de origem representados e *pills* de região (`África`, `América do Norte`, `América Latina`, `Ásia`, `Europa`, `Oceania`, `Outros`) que filtram o painel.
  * *Gráfico:* ranking dos principais países de origem com identificação de região e destaque para **BRICS**, e indicação da quantidade de países adicionais no rodapé.
  * *Responde:* de quais países e regiões vêm os estrangeiros integrados às instituições da Rede?
* **Card 4 — Prontidão e Ações de Acolhimento** *(heatmap IES $\times$ 5 eixos IaH + barra lateral de atendidos)*
  * *Simplifica:* o antigo card `C. Acolhimento`, cuja matriz $6 \times 10$ cruzava estrutura e ações em uma única tabela extensa.
  * *KPI no cabeçalho:* total de estrangeiros atendidos pelas ações de acolhimento (com indicação do ano quando filtrado).
  * *Matriz:* linhas = IES da Rede; colunas = os 5 eixos (`Moradia (ALJ)`, `Auxílio (AUX)`, `Psicossocial (PSI)`, `Português (PLE)`, `Migração (VAM)`), com células codificadas em três estados — `Ação ativa`, `Apenas estrutura (Dimensão 1)` e `Ausente` — e **barra lateral de `Estrangeiros Atendidos`** por instituição.
  * *Responde:* quais universidades têm lacunas críticas de suporte para receber estrangeiros?

**Realocação decorrente do redesenho:** o detalhamento da estrutura da IES por eixo (`Apoio ao estrangeiro`, `Boas-vindas`, `Imersão cultural`, `Delegações`, obtido do cadastro de infraestrutura da Dimensão 1) passa a ser exibido no *tooltip* e no *drill-down* das células do Card 4, com a tabela completa na aba `Acolhimento`.

### 4. Registros em Abas (Tabelas Detalhadas)
Conjunto de **3 abas** na base do painel (filtradas pelos seletores do painel), com contador por aba, campo de busca textual e ações de cadastro e edição:
* **Eventos:** Colunas `IES`, `Evento / Atividade`, `Tipo` (`Seminário`, `Congresso`, `Conferência`, `Reunião da Rede`, `Aula Magna`, `Colóquio`), `Data`, `Público Total` e `Público Int.`.
* **Estrangeiros:** Colunas `IES`, `Nome`, `Categoria` (`Docente`, `Pesquisador`, `Pós-graduando`, `Técnico`), `País de Origem`, `Vínculo` (`Contratado no Quadro`, `Pós-Doutorado`, `Matriculado Regular`, `Cooperação sem Bolsa`, `Visitante Convidado`, `Mobilidade Formal`, `Outro`), `Desde` e `Até`. *(As linhas com `Vínculo = Mobilidade Formal` são originadas na **Dimensão 5** (`Formulários 5.3 e 5.4`) e exibidas nesta aba em **modo somente leitura**, sem edição ou exclusão local, e **não** compõem os totais do **Card 2 — Estrangeiros Ativos no Campus por IES e Perfil**, cuja regra de apuração desconsidera vínculos de mobilidade formal.)*
* **Acolhimento:** Colunas `IES`, `Programa / Ação de Acolhimento`, `Eixo` (`Moradia (ALJ)`, `Auxílio (AUX)`, `Psicossocial (PSI)`, `Português (PLE)`, `Migração (VAM)`), `Periodicidade`, `Unidade Responsável`, `Atendidos` e `Início`.



## 3.8.5. Painel de Mobilidade Acadêmica Internacional — Dimensão 5

### Ações da Barra Superior
* **Ver diagnóstico desta dimensão:** Abre janela comparativa por instituição da rede com colunas de `Base`, `Atual`, variação ($\Delta$) e barra visual de `Situação`, linha consolidada de `Média da Rede`, edição direta de notas (`0` a `100`) para perfis autorizados e status de preenchimento da declaração *Linha de Base de Mobilidade Agregada (2017–2024)*.
* **Menu Cadastrar:** Atalho direto para abertura dos formulários de *Linha de Base (Agregada)*, *Chamada Interna de Mobilidade* ou *Afastamento / Concessão*.

### 1. Filtros do Painel
Barra retrátil de filtros com exibição de *chips* removíveis dos filtros ativos, botão para limpar a seleção, integração com o filtro global de instituição e filtros cruzados acionados por clique nos gráficos (`recorte temporal`, `fluxo`, `IES`, `PPG`, `continente` e `modalidade`):
* **Recorte Temporal (Escopo Principal):** Alternância entre `Execução do Projeto (2026+)` (**padrão** na fase de execução), `Linha de Base (2017–2024)` e `Ambos` — aplicando o recorte selecionado aos gráficos de fluxo, IES, destino/origem, modalidades e formato.
* **IES da Rede:** `Todas as IES (com contagem de instituições)` ou uma instituição específica da rede.
* **Programa de Pós-Graduação (PPG):** `Todos os PPGs` ou um PPG específico vinculado à rede.
* **Sentido do Fluxo:** `Todos os Fluxos (IN + OUT)`, `OUT — Saída (Brasileiro no Exterior)` ou `IN — Entrada (Estrangeiro no Brasil)`.
* **Continente / Bloco:** `Todos os Continentes / Blocos`, `Europa`, `América Latina e Caribe`, `América do Norte`, `África`, `Oceania` ou `Ásia`.
* **Modalidade de Bolsa:** `Todas as Modalidades` ou agrupamento de modalidades organizado em `Saída (OUT)` e `Entrada (IN)`.

### 2. Roteiro Inicial (Onboarding Guiado) *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*
Exibido quando não há registros na linha de base nem na execução (cotas, seleções internas, bolsas, afastamentos ou missões), ocultando os demais painéis e tabelas e apresentando um roteiro em 3 etapas com botão direto de cadastro:
1. **Linha de base (2017–2024)** — atalho para cadastro.
2. **Seleções internas e chamadas** — atalho para cadastro.
3. **Afastamentos, concessões e missões** — atalho para cadastro.

### 3. Cards de KPI, Gráficos e Matrizes de Monitoramento
Grade de **4 cards** ($2 \times 2$), conforme as diretrizes de 3.8.0:

* **Card 1 — Funil de Execução `2026+` e Prazos Críticos** *(funil de 5 etapas + watchlist de prazos)*
  * *Funde:* os antigos cards `A. Execução do Projeto · 2026 em diante` e `B. Situação da Rede`.
  * *Controles no cabeçalho:* contador de bolsistas ativos e missões no período (ou `Não iniciada`), botões rápidos `Cadastrar seleção interna`, `Solicitar missão` e `Cadastrar afastamento externo`, e atalho `Beneficiários` (perfis de plataforma, comitês e workspace individual).
  * *Funil:* `Orçado` (valor aprovado na rubrica de bolsas e nº de linhas do exercício) $\rightarrow$ `Cotas` (distribuídas por IES e modalidade) $\rightarrow$ `Seleções` (editais internos, vagas e inscritos) $\rightarrow$ `Bolsistas & Missões Ativos` (concessões em `5.4`, externas em `5.3` e missões em `5.5`) $\rightarrow$ `Retorno / Prestação` (monitorados na janela de 60 dias e em interstício `OUT`), com taxa de conversão entre etapas e alerta automático quando há orçamento previsto sem cotas distribuídas.
  * *Watchlist lateral:* apólice de seguro-saúde pendente em até `30 dias` da chegada; retornos previstos ou vencidos na janela de `60 dias` (com selo `retorno vencido`); bolsistas `OUT` com interstício em curso; bolsistas sem complementação cadastral (`Form 9.9`) ou sem prestação de contas (`Form 9.10`); registros da linha de base sem categoria ou formato; e cobertura institucional (IES sem mobilidade registrada).
  * *Responde:* qual é o ritmo de conversão do orçamento em mobilidade real e quais riscos de descumprimento de prazo são iminentes?
* **Card 2 — Reciprocidade de Mobilidade por IES** *(barras divergentes `OUT` $\leftarrow 0 \rightarrow$ `IN`)*
  * *Substitui:* os antigos cards `C. Síntese de Fluxo` e `E. Mobilidades por IES`, que empilhavam `OUT` e `IN` na mesma direção e escondiam o equilíbrio de reciprocidade exigido pelo Anexo III.
  * *KPIs e controles:* total de bolsas e missões no recorte, nº de instituições, alternância `Execução 2026+` / `Linha de Base 2017–2024` / `Ambos` e seletor de fonte (`Todas`, `CAPES`, `FAP`, `Outras`).
  * *Gráfico:* a partir de um **eixo central zero**, `Saída (OUT)` plotada à esquerda e `Entrada (IN)` à direita para cada IES (barras clicáveis para filtrar), com rótulos absolutos, razão `OUT:IN` por instituição e marcação das IES com desequilíbrio acentuado.
  * *Responde:* cada universidade está equilibrando o envio de brasileiros com a atração de estrangeiros?
* **Card 3 — Corredores Geográficos: Destino e Origem** *(barras divergentes por continente + Top países)*
  * *Substitui:* o antigo card `F. Para onde e de onde`.
  * *Gráfico:* eixo central zero com `OUT` (destinos) à esquerda e `IN` (origens) à direita, por continente (`Europa`, `América Latina e Caribe`, `América do Norte`, `África`, `Oceania`, `Ásia`) e, em segundo nível, pelos principais países, com destaque para **BRICS** e *drill-down* por clique.
  * *Responde:* qual é a direção geográfica dos fluxos de entrada e saída da Rede?
* **Card 4 — Distribuição por Modalidade de Bolsa e Missões** *(barras horizontais comparativas em 2 colunas)*
  * *Mantém:* o antigo card `G. Modalidades de Bolsa e Missões`.
  * *Gráfico:* duas colunas alinhadas — `Saída · brasileiros no exterior` (`Doutorado Sanduíche`, `PV Sênior`, `PV Júnior`, `Capacitação de Curta Duração`, `Missões de Trabalho`) e `Entrada · estrangeiros no Brasil` (`Professor Visitante no Brasil`, `Jovem Talento`, `Pós-Doutorado`, `Doutorado Sanduíche no Brasil`) — com barras clicáveis para filtrar e *pills* secundários de `Formato` (`Presencial`, `Virtual`, `Híbrido`) exibidos quando há formato informado.
  * *Responde:* quais modalidades concentram a demanda e a execução da Rede?

**Realocações decorrentes do redesenho:**
* O antigo card `H. Formato` deixa de ocupar card próprio e passa a *pills* secundários no **Card 4**.
* O antigo card `D. Completar a Linha de Base (Preenchimento em Lote)` é ferramenta de entrada de dados: migra para a aba `Linha de base (2017–2024)` como ação de atualização em lote, mantendo-se como item **Pós-MVP**.
* O subpainel de **Missões de Trabalho** (total planejado/realizado, separação entre **Missões Internacionais (CAPES)** — sujeitas à trava de `7` a `20` dias — e **Missões Nacionais (FAP, contrapartida da IES ou outra fonte — vedada verba CAPES)** — sem trava de duração, conforme o instrumento de cooperação —, participantes do Comitê Gestor/Administrativo vs. projetos e valor consolidado de diárias com regra de `0,5` no 1º e último dia e passagens) é distribuído entre a etapa `Bolsistas & Missões Ativos` do **Card 1**, a série de missões do **Card 4** e a aba `Missões de trabalho`.

### 4. Registros em Abas (Tabelas Detalhadas)
Seção recolhível na base do painel com barra unificada de busca textual, menu de exportação (`Excel (.xlsx)` e `CSV (.csv)`), menu de cadastro e **4 abas** (filtradas pelos seletores do painel) com contador dinâmico por aba:
* **Afastamentos e bolsas (Execução):** Colunas `Beneficiário`, `IES`, `PPG`, `Categoria`, `Fluxo`, `Modalidade da Concessão`, `País`, `Duração`, `Início`, `Fim` e `Situação`.
* **Missões de trabalho:** Colunas `Título da Missão`, `Participante`, `IES / Nível`, `Âmbito` (`Internacional` / `Nacional`), `Destino`, `Fonte` (`CAPES`, `FAP`, `Contrapartida da IES`, `Outra`), `Duração (dias)`, `Valor Total (R$)` e `Situação`.
* **Seleções e cotas:** Colunas `Edital`, `Título da Chamada`, `IES`, `Fluxo`, `Modalidade`, `Cotas / Vagas`, `Situação`, `Publicação`, `Resultado` e `Edital (link)`.
* **Linha de base (2017–2024):** Colunas `IES`, `Fluxo`, `Modalidade`, `País`, `Continente / Região`, `BRICS`, `Bolsas Totais`, `Bolsas CAPES`, `Outras Agências` e `Período`.





## 3.8.6. Painel de Produção Intelectual Internacionalizada — Dimensão 6

### Ações da Barra Superior
* **Como a nota é calculada?:** Abre janela explicativa com a **metodologia de pontuação da plataforma** para a dimensão (indicador gerencial interno, distinto dos critérios oficiais de avaliação da CAPES), detalhando a composição adotada pelo sistema (peso de **60 pontos** para Coautoria Internacional normalizada pela referência OCDE de 50% e peso de **40 pontos** para Veículo Internacional), os períodos de avaliação e exemplos práticos.
* **Ver diagnóstico desta dimensão:** Abre janela comparativa por instituição da rede com colunas de `Base`, `Atual`, variação ($\Delta$) e barra visual de `Situação`, linha consolidada de `Média da Rede`, edição direta de notas (`0` a `100`) para perfis autorizados e atalho para a explicação do cálculo.
* **Botão Cadastrar:** Atalho direto para abertura do formulário de *Produção Intelectual em Colaboração Internacional*.
* **Botão de Filtros:** Expande/recolhe a barra de filtros exibindo o contador de filtros ativos.

### 1. Filtros do Painel
Barra retrátil de filtros com botão para limpar a seleção, integração com os filtros globais e filtros cruzados por clique nas tabelas e séries:
* **Rede / Instituição (IES):** *Pills* clicáveis para `Toda a Rede` ou uma instituição específica participante (destacando de forma atenuada as instituições que não integram diretamente o tema estratégico selecionado).
* **Tema Estratégico:** `Todos os Temas Estratégicos (com contagem)` ou um tema estratégico específico da rede.

### 2. Roteiro Inicial (Onboarding Guiado) *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*
Exibido quando não há registros na linha de base agregada, na série anual nem nas produções cadastradas, ocultando os demais cards e tabelas e apresentando um roteiro em 2 etapas:
1. **Produções em colaboração internacional** — atalho para cadastrar produção.
2. **Diagnóstico das IES e critérios da Nota D6 (índice da plataforma)** — atalho para abrir o diagnóstico da dimensão.

### 3. Cards de KPI, Gráficos e Matrizes de Monitoramento
Grade de **4 cards** ($2 \times 2$), conforme as diretrizes de 3.8.0:

* **Card 1 — Índice Gerencial D6, Conformidade do Código 001 e Ativos de PI** *(scorecard 60/40 + KPIs de conformidade)*
  * *Consolida:* os antigos cards `A. Nota da Dimensão`, `B. Situação da Rede` e `J. Ativos de Propriedade Intelectual`.
  * *KPIs principais:* nota consolidada segundo a metodologia da plataforma (`0` a `100`, **índice gerencial interno, sem caráter de avaliação oficial da CAPES**), pontos faltantes para a nota máxima, total de produções e nº de instituições no recorte.
  * *Scorecard de componentes:* barra proporcional `60/40` detalhando **Coautoria internacional** (`X de 60 pts`, com quantas produções faltam ou a folga frente à referência OCDE de 50% adotada pela plataforma) e **Veículo internacional** (`Y de 40 pts`, com impacto unitário por produção).
  * *Conformidade e PI:* taxa de **crédito obrigatório à CAPES (Código 001)** nas produções da execução (`2026+`); resumo dos **Ativos de PI** (`Form 6.2`) por status (`Depositado`, `Concedido`, `Licenciado`, `Comercializado`) com ganhos econômicos vs. custos de depósito/manutenção; e contador de pendências com ação direta — produções sem veículo internacional nem coautoria estrangeira, produções sem ano de publicação, ativos de PI sem comunicação formal à CAPES ou sem registro no Lattes, instituições acima da cota de 3 destaques de impacto e IES sem produções registradas.
  * *Responde:* qual é a qualidade internacional da produção da Rede e o grau de cumprimento das cláusulas de crédito à CAPES e de propriedade intelectual?
* **Card 2 — Desempenho Comparativo por IES** *(barras horizontais agrupadas com linha de meta em 50%)*
  * *Promove:* o comparativo por instituição, que estava relegado a uma aba no rodapé, para card principal — em linha com o objetivo de redução de assimetrias do Edital.
  * *Gráfico:* para cada IES, barras agrupadas de `% Coautoria Internacional` (com **linha vertical de referência em 50%**, da OCDE) e `% Veículo Internacional`, com o total de produções rotulado ao lado e ordenação pela `Nota D6`; linha consolidada da Rede como referência e clique por linha para focar o painel em uma instituição.
  * *Responde:* quais instituições já atingem patamar internacional consolidado e quais apresentam assimetria a ser endereçada?
* **Card 3 — Evolução Anual da Produção e Crédito CAPES** *(colunas empilhadas 2017–2031)*
  * *Mantém:* o antigo card `D. Evolução Anual da Produção Internacionalizada`.
  * *Controles:* alternância entre os critérios `Coautoria internacional` e `Veículo internacional` e seletor segmentado por instituição (`Rede` ou IES individual).
  * *Gráfico:* colunas verticais anuais empilhadas comparando as produções que atendem ao critério escolhido frente às demais, com segmentação adicional entre **Com Código 001** e **Sem Código 001 a partir de `2026`**, total acima da coluna, percentual na base, marcação do início da execução e nota de rodapé sobre produções sem ano (com atalho `completar o ano`).
  * *Responde:* qual é a trajetória histórica e pós-projeto da produção científica internacionalizada e do crédito ao fomento?
* **Card 4 — Países Parceiros e Tipologia da Produção** *(barras horizontais duplas com alternância)*
  * *Funde:* os antigos cards `E. Países da Internacionalização` e `F. Tipos de Produção`.
  * *Visualização:* à esquerda, **Top 8 países** com alternância entre `Coautores` (países dos coautores estrangeiros, excluindo o Brasil) e `Veículos` (país sede do veículo estrangeiro), com *badge* de total de países distintos; à direita, distribuição por **Tipo/Subtipo oficial** (classificação do Manual 6.2.5, agrupada em `Artigos`, `Livros e Capítulos`, `Trabalhos em anais`, `Teses e Dissertações`, `Patentes, Softwares e Produção Técnica` e `Artístico-cultural e Outros`) — cada metade com sua própria escala.
  * *Responde:* com quem publicamos e em quais formatos científicos, técnicos e culturais?

**Realocações decorrentes do redesenho (auditorias diagnósticas fora da operação diária):**
* O antigo card `C. Fila de Revisão em Lote` (consulta DOI, edição em linha e prévia de nota em tempo real) migra para a aba `Base de produções` como ação em lote, mantendo-se **Pós-MVP**.
* Os antigos cards `G. Cotas de Produção do Anexo II`, `H. Produção de Artigos Scopus (2017–2024)` e `I. Comparação de Totais Gerais por Base (Scopus × OpenAlex × Sucupira)` são **auditorias diagnósticas da fase de inscrição e da linha de base**: saem do painel operacional e passam a compor uma tela de auditoria acessível pela barra superior (`Ver auditoria diagnóstica da dimensão`), classificada como **Pós-MVP**, preservando integralmente as métricas e verificadores já especificados (teto global por porte da Rede — `4 IES: 60`, `5 IES: 75`, `6 IES: 90`; trava de no máximo 50% da IES Coordenadora; obrigatoriedade de representação de todas as IES; e até 3 destaques por IES, adicionais à amostra — Anexo II, 2.4.2).

### 4. Registros em Abas (Indicadores por IES, Base de Produções e Propriedade Intelectual)
Conjunto de **3 abas** na base do painel (priorizando por padrão o recorte da **Execução `2026+`** nos indicadores operacionais de coautoria e Código 001):
* **Desempenho por IES (com contador de instituições):** Tabela ranqueada pela `Nota D6` (índice gerencial da plataforma; clicável por linha para focar o painel em uma instituição específica), exibindo `Instituição (IES)`, `Produções`, `Coautoria internacional (meta 50%)` (barra visual com marcador da referência adotada), `Veículo internacional` (barra visual), `Sem evidência`, `Destaques` e `Nota D6`, além da linha consolidada da Rede.
* **Base de produções (com contador de resultados):** Barra própria de filtros (`Instituição (IES)`, `Ano` de `2017` a `2026+` com foco padrão na execução, `Buscar por título do artigo`, opção `Apenas coautoria int.` e botão `Filtrar`) e tabela paginada (15 registros por página) com colunas `Título da Produção` (com link externo e sinalização de `Sem evidência de internacionalização` ou `Sem Código 001` na execução), `Veículo / Periódico`, `IES`, `Ano`, `Coautoria int.` (com países) e `Veículo int.` (com país).
* **Propriedade intelectual (`Formulário 6.2`):** Tabela com colunas `Tipo`, `Título`, `Nº de Depósito`, `Órgão / País`, `IES`, `Status`, `Comunicação CAPES`, `Lattes` e ações de cadastro/edição.


## 3.8.7. Painel de Ações com o Setor Não Acadêmico — Dimensão 7

### Ações da Barra Superior
* **Ver diagnóstico desta dimensão:** Abre janela comparativa por instituição da rede com colunas de `Base`, `Atual`, variação ($\Delta$) e barra visual de `Situação`, linha consolidada de `Média da Rede`, edição direta de notas (`0` a `100`) para perfis autorizados e status de preenchimento da declaração *Integração com a sociedade civil*.
* **Menu Cadastrar:** Atalho direto para abertura dos formulários de *Parceria Intersetorial Ativa* ou *Produção / Tecnologia de Impacto Social*.
* **Botão de Filtros:** Expande/recolhe a barra de filtros exibindo o contador de filtros ativos.

### 1. Filtros do Painel
Barra retrátil de filtros com exibição de *chips* removíveis dos filtros ativos, botão para limpar a seleção, integração com os filtros globais de instituição e tema, e filtros cruzados acionados por clique na síntese, nos gráficos de barras e na matriz IES $\times$ Tema:
* **IES da Rede:** `Todas as IES (com contagem de instituições)` ou uma instituição específica da rede.
* **Tipo de Parceiro:** `Todos os Tipos de Ator`, `Sociedade Civil Organizada`, `Governo & Órgãos Públicos`, `Empresas & Setor Produtivo`, `Terceiro Setor & Fundações`, `Polos de Inovação & Parques`, `Polos de Desenvolvimento` ou `Instituições Culturais`.
* **Tema Estratégico:** `Todos os Temas Estratégicos (com contagem)` ou um tema estratégico específico da rede.
* **Alcance:** `Nacional e internacional`, `Somente internacionais` ou `Somente nacionais`.
* **Eixo de atuação** (ativado via filtro cruzado nos gráficos): Um dos **9 eixos do Anexo III**.

### 2. Roteiro Inicial (Onboarding Guiado) *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*
Exibido quando ainda não há parcerias nem produções de impacto social cadastradas na dimensão, ocultando os demais painéis e tabelas e apresentando um roteiro em 2 etapas com botão direto de cadastro:
1. **Parcerias e acordos intersetoriais** — atalho para cadastro.
2. **Produções e tecnologias de impacto social** — atalho para cadastro.

### 3. Cards de KPI, Gráficos e Matrizes de Monitoramento
Grade de **4 cards** ($2 \times 2$), conforme as diretrizes de 3.8.0:

* **Card 1 — Cobertura Institucional e Temática** *(heatmap IES $\times$ Tema Estratégico + strip de alertas)*
  * *Funde:* os antigos cards `A. Síntese Executiva`, `B. Situação da Rede` e `D. Matriz de Calor por IES e tema`.
  * *KPIs e strip de alertas no cabeçalho:* total de parcerias no recorte, `X de Y` temas com ao menos uma parceria, cobertura de instituições e contador de pendências com ação direta — instituições sem parcerias (`Cadastrar`), parcerias sem eixos do Anexo III (`Classificar`), parceiros citados em produções e ausentes do cadastro (`Revisar`), parcerias sem instrumento de formalização ou sem período (`Listar`) e cobertura dos 7 tipos de ator (Anexo I, item 40).
  * *Matriz:* linhas = IES da Rede; colunas = Temas Estratégicos (`T1`, `T2`, ..., com legenda numerada abaixo), intensidade de cor proporcional ao número de parcerias, colunas e linha de totais, e clique em qualquer célula filtrando simultaneamente instituição e tema.
  * *Responde:* onde existem vazios de articulação intersetorial entre as instituições e os temas da Rede?
* **Card 2 — Ecossistema de Parceiros por Setor e Alcance** *(barras horizontais empilhadas Nacional vs. Internacional)*
  * *Funde:* o antigo card `C. Parcerias por tipo de ator` com a barra proporcional de alcance do antigo card `E`.
  * *KPI:* *badge* `X de 7 tipos ativos` no recorte.
  * *Gráfico:* os 7 tipos de ator (`Empresas & setor produtivo`, `Governo & órgãos públicos`, `Sociedade civil organizada`, `Polos de inovação & parques científicos`, `Polos de desenvolvimento`, `Terceiro setor & fundações`, `Instituições culturais`) em barras horizontais clicáveis ordenadas por volume, **cada barra segmentada em `Nacionais` vs. `Internacionais`**, com contagem absoluta, percentual e nota explicativa sobre o critério de alcance internacional.
  * *Responde:* quais setores não acadêmicos são mais mobilizados e qual proporção dessa articulação envolve parceiros internacionais?
* **Card 3 — Foco das Ações Intersetoriais: os 9 Eixos do Anexo III** *(barras horizontais ranqueadas)*
  * *Mantém:* o antigo card `F. Eixos de atuação`.
  * *KPI:* *badge* `X de Y informadas` e resumo de quantos dos 9 eixos possuem ao menos uma parceria.
  * *Gráfico:* ranking dos 9 focos do Anexo III (`Ensino`, `Pesquisa`, `Extensão`, `Inovação`, `Liderança`, `Empreendedorismo`, `Economia criativa`, `Sustentabilidade econômica`, `Consciência social e ambiental`) em barras clicáveis com contagem e percentual; quando nenhuma parceria tiver eixo preenchido, exibe atalho `Classificar eixos`.
  * *Responde:* qual é a natureza substantiva da cooperação com a sociedade?
* **Card 4 — Alcance Internacional e Entregas de Impacto Social** *(barras horizontais Top países + tipologia do Form 7.2)*
  * *Combina:* o ranking de países do antigo card `E` com a visibilidade das **Produções e Tecnologias de Impacto Social** (`Formulário 7.2`), antes restritas às abas.
  * *KPIs:* nº de países distintos no recorte e total de produções/integrações de impacto registradas.
  * *Visualização:* à esquerda, os 8 principais países das entidades parceiras (com resumo dos países adicionais); à direita, distribuição das produções de impacto por tipo (`Tecnologia social`, `Política pública / norma`, `Patente / Software`, `Relatório técnico`, `Artigo aplicado`) — cada metade com sua própria escala.
  * *Responde:* de onde vêm os parceiros externos e quais resultados tangíveis foram entregues à sociedade?

**Realocação decorrente do redesenho:** o antigo card `G. Classificação em Lote — Eixos de atuação` é ferramenta de entrada de dados: migra para a aba `Parcerias e Acordos Ativos` como ação `Editar eixos em lote` (com contador de parcerias classificadas e alterações pendentes), mantendo-se como item **Pós-MVP**.

### 4. Registros em Abas (Tabelas Detalhadas)
Seção unificada na base do painel com barra de busca textual, menu de exportação (`Excel (.xlsx)` e `CSV (.csv)`), menu `Cadastrar`, expansão por clique de textos longos e **2 abas** (filtradas pelos seletores do painel) com contador dinâmico por aba:
* **Parcerias e Acordos Ativos:** Colunas `Parceiro`, `Tipo`, `IES`, `Tema`, `País`, `Eixos` e `Justificativa / Objeto`.
* **Produções e Integrações de Impacto Social:** Colunas `Título`, `IES`, `Tipo`, `Parceiro`, `Ano` e `Impacto Gerado`.




## 3.8.8. Painel Executivo de Acompanhamento da Rede (`/painel/`)

### Ações da Barra Superior e Contexto de Filtros
* **Exportar PDF:** Gera e baixa a versão em PDF do painel executivo completo (expandindo automaticamente o detalhamento de conformidade durante a geração).
* **Filtros:** O painel não possui barra de filtros própria no corpo da página, respondendo diretamente aos filtros globais de contexto da plataforma quando acionados.

### 1. Apresentação e Linha do Tempo da Rede (Topo)
* **Identidade da Rede:** Período de vigência previsto, nome da rede, resumo quantitativo (total de instituições, regiões do país representadas, temas estratégicos e programas de pós-graduação) e listagem das siglas das instituições participantes (com a coordenadora destacada primeiro).
* **Régua do Projeto (Linha do Tempo):** Linha do tempo horizontal derivada do Termo de Outorga, Ata Inicial e marcos cadastrados da rede, exibindo marcador de `Hoje`, pontos diferenciados por situação (`concluído`, `próximo prazo` e `pendente`), indicação em destaque do próximo prazo e data de encerramento da vigência.

### 2. Roteiro Inicial (Onboarding Guiado) *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*
Exibido quando a rede ainda não possui notas de diagnóstico, temas, orçamento, marcos nem registros nas dimensões, ocultando os blocos de indicadores e apresentando barra de progresso em 4 etapas com links diretos:
1. **IES da rede e vigência** (indica quantas instituições já estão cadastradas) — atalho para *Estrutura da Rede*.
2. **Governança da rede** — atalho para o painel de *Governança*.
3. **Temas estratégicos e Plano de Ação** — atalho para o *Plano de Ação*.
4. **Orçamento aprovado** — atalho para o *Orçamento*.

### 3. Cards de KPI, Gráficos e Matrizes de Monitoramento
* **A. Precisa de atenção:**
  * *KPI:* Contador total de pendências abertas.
  * *Lista priorizada (`Crítico` antes de `Aviso`) com atalho direto:* Marcos da CAPES vencidos ou com vencimento em até 90 dias (atalho para *Governança*); Comitê Gestor sem membros ou com paridade incompleta por instituição (atalho para *Comitê Gestor*); e publicações validadas sem citação obrigatória à CAPES conforme a Portaria 206/2018 (atalho para *Produção Intelectual*).
* **B. Checklist de Saúde e Execução da Rede (`Conformidade com o edital`):**
  * *KPI e Gráfico:* Percentual consolidado de atendimento e quantidade (`X de 25 itens`), acompanhados de barra horizontal de progresso *(sem exibição de pesos de pontuação da etapa de seleção — `30/35/25/10 pts` —, visto que na fase de execução a CAPES avalia o cumprimento de ≥ 80% das metas do Plano de Ação, execução financeira sem glosas, entregas no prazo e evolução das 7 dimensões)*.
  * *Checklist expansível (`Ver itens por eixo` / `Ocultar itens`):* Agrupa **25 verificações automáticas de saúde da Rede** em **4 eixos de acompanhamento**:
    1. **Coerência e adequação (`4 itens`):** Temas estratégicos cadastrados; planos de ação vinculados aos temas; vinculação a pelo menos uma política pública prioritária (Anexo IV) **ou** a um ODS por tema (Manual do Formulário, p. 13); e representatividade regional parametrizada pelo porte da Rede (4 IES: ≥ 3 regiões; 5–6 IES: ≥ 4 regiões; e presença obrigatória nas regiões Norte, Nordeste ou Centro-Oeste — Edital itens 4.2 e 4.5).
    2. **Promoção da internacionalização (`12 itens`):** PEI registrado (obrigatório na IES Coordenadora desde a inscrição — Alteração SEI nº 2685287 — e acompanhado como meta de vigência em construção nas IES Associadas — Edital item 7.2, III); convênios internacionais ativos; mobilidade de entrada e saída; disciplinas em língua estrangeira; capacitação linguística; produção científica validada; coautoria internacional; publicações que citam a CAPES; cotutela com beneficiados; eventos internacionais no campus; comunicação e divulgação da rede; e páginas de PPG em língua estrangeira.
    3. **Inclusão e redução de assimetrias (`5 itens`):** Diagnóstico de linha de base das IES; IDH-M dos municípios dos PPGs; orçamento distribuído por IES; dados de diversidade dos beneficiários; e análise SWOT da rede.
    4. **Governança e monitoramento (`4 itens`):** Comitê Gestor registrado; coordenador em cada tema; riscos com mitigação; e unidade de relações internacionais em cada IES.
* **C. As 7 dimensões e Maturidade por dimensão:**
  * *Lista das 7 Dimensões (`D1` a `D7`):* Indicador visual de preenchimento (com ou sem registros), código e nome da dimensão, até 2 fatos quantitativos resumidos (infraestrutura, acordos, disciplinas, eventos, bolsas, produções, parceiros e PPGs com página em língua estrangeira) e link direto para o respectivo painel.
  * *Gráfico Radar — Maturidade por dimensão:* Gráfico hexagonal de `0%` a `100%` comparando a série de `Diagnóstico` (tracejada) e a série `Atual` (polígono sólido colorido por faixa de desempenho) para as Dimensões `1` a `6`, acompanhado de indicador próprio para a `Dimensão 7` (*Setor não acadêmico*), variação média global em pontos percentuais ($\pm X\text{ pp}$) desde o diagnóstico e atalho `Abrir Diagnóstico`.
* **D. Temas estratégicos:**
  * Lista dos temas estratégicos ordenados por maior orçamento aprovado, exibindo nome do tema, coordenador, quantidade de ações vinculadas no Plano de Ação e valor aprovado (com link para o *Plano de Ação* ou atalho `Cadastrar temas` quando vazio).
* **E. Orçamento:**
  * *KPIs principais:* Valor total aprovado (em milhões de reais), percentual executado e percentual do teto do edital utilizado.
  * *Gráfico Proporcional:* Barra horizontal segmentada por rubrica (`Bolsas`, `Missões`, `Manutenção` e `Ações institucionais`) com legenda percentual, detalhamento de valores aprovados por exercício anual e link `Ver orçamento completo` (ou atalho `Cadastrar orçamento` quando não houver registros).




## 3.8.9. Painel de Orçamento e Execução Financeira (`/orcamento/`)

### Ações da Barra Superior e Navegação Principal
* **Abas principais na barra superior:** Alterna entre `Rubricas`, `Pedidos` (com contador total de pedidos), `Repasses & Execução` (`AUXPE / Cartão BB / GRU`) e `Contrapartidas & FAPs` (com contador somado de contrapartidas e aportes de FAP).
* **Botões de ação rápida:** `Indicação de Bolsa`, `Solicitação de Custeio`, `Registrar Despesa` e botão para expandir/recolher os filtros (exibindo o contador de filtros ativos).

### 1. Aba Rubricas (Orçamento e Execução)
* **Filtros da Aba (barra retrátil integrada aos filtros globais de contexto):**
  * **Origem do recurso:** `CAPES-Global e outras origens`, `Só CAPES-Global` ou `Só outras agências e editais`.
  * **Rubrica:** `Todas as rubricas` ou uma rubrica específica presente no orçamento.
  * **Programa de Pós-Graduação (PPG):** `Todos os PPGs` ou um PPG específico vinculado à rede.
  * **Exercício:** `Todos os exercícios` ou um exercício específico (iniciando automaticamente no ano corrente, quando presente nos lançamentos).
* **Roteiro Inicial (Onboarding Guiado)** *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*:
  Exibido quando não há linhas orçamentárias, pedidos nem repasses registrados, ocultando os demais blocos e apresentando barra de progresso em 3 etapas:
  1. **Envelopes orçamentários e rateio** — atalho para a tela de *Estrutura da Rede*.
  2. **Solicitações de custeio** — atalho para abrir solicitação de custeio.
  3. **Indicação de bolsas** — atalho para indicar bolsista.
* **Alertas, KPIs e Matrizes de Monitoramento:**
  * **Alertas Automáticos:**
    * *Aviso de corte orçamentário:* Exibido quando o total aprovado fica abaixo do solicitado no recorte, informando o percentual de redução e a necessidade de readequação do Plano de Ação.
    * *Alerta de lançamentos em duplicidade:* Detecta linhas idênticas (mesmo exercício, escopo, tema/IES, rubrica, fonte e valor) lançadas mais de uma vez, informando o valor excedente e oferecendo o botão `Revisar lançamentos`.
  * **Onde está o dinheiro (Tabela Consolidada de Alocação e Uso):**
    * *Controles no cabeçalho:* Indicação do exercício filtrado (ou todos os exercícios), seletor de agrupamento entre `Por IES`, `Por tema`, `Por PPG` e `Por rubrica`, e menu com ação `Informar repasse` (disponível para perfis aprovadores).
    * *Semântica da visão `Por PPG`:* consolida **exclusivamente as reservas e a execução atribuídas ao PPG** (bolsas com `PPG vinculado` no **Formulário 9.4** e pedidos de custeio com `PPG vinculado` no **Formulário 9.3**) e **não** representa teto orçamentário próprio do programa — não há Linha Orçamentária por PPG no **Formulário 9.1**. Por isso, nessa visão as colunas `Orçado` e `Livre` exibem **`—` (não aplicável)** e a barra de `Uso` fica suprimida, apresentando-se apenas `Reservado` (na acepção descrita em *Semântica da coluna `Reservado`*) e `Executado` por programa, com linha `Sem PPG atribuído` para os lançamentos não vinculados a PPG. O teto continua sendo lido nas visões `Por IES`, `Por tema` e `Por rubrica`.
    * *Tabela e Indicadores:* Colunas `Orçado`, `Reservado` (*comprometido em bolsas/ações aprovadas ou em curso, pendentes de prestação de contas*), `Executado`, `Livre` (destacado quando negativo) e barra percentual de `Uso`, além de *badges* de alerta para valores vencidos ou a prestar contas e linha `Total` no rodapé. Na visão `Por IES`, organiza as linhas em **3 grupos**: `Comitê Gestor · reserva central da Rede (sem IES atribuída)` — apenas as linhas de nível `Comitê Gestor` ainda não rateadas; `Instituições` — uma linha por IES, somando as cotas do `Comitê Gestor` atribuídas àquela IES (padrão do **Formulário 9.1**) e as linhas de `Tema Estratégico` / `Projeto de Cooperação` com `IES` complementar informada; e `Temas e Projetos · sem IES atribuída` — linhas de Tema/Projeto cuja IES beneficiária não foi informada. Nos grupos `Instituições` e `Temas e Projetos`, as colunas `Orçado` e `Livre` refletem o rateio registrado nas linhas, **sem** caráter de teto normativo por IES (ver **Formulário 9.1**, *Natureza do vínculo*).
    * *Semântica da coluna `Reservado` (alinhamento com a máquina de estados):* o valor permanece em `Reservado` **durante todo o intervalo entre a aprovação do pedido e a aprovação da sua prestação de contas** — ou seja, abrange os estados `Aprovado / Em Vigência` (**4.2 A.6**, quando o valor estimado migra de *Disponível* para *Reservado/Empenhado*), `Pendente de Prestação de Contas`, `Prestação de Contas em Análise` e `Em Diligência / Pendência`. A baixa da reserva só ocorre em `Concluído / Aprovado` (**4.2 B.4**), quando o gasto efetivo é consolidado em `Executado` e a diferença retorna ao `Livre` (ou é registrada em `Devolvido à CAPES`, se restituída via GRU), ou no estorno proporcional de `Interrompido / Cancelado` (**4.2 A.7**). Portanto a coluna **não** representa "pedidos aprovados ainda não iniciados": bolsas e ações já em curso seguem contabilizadas em `Reservado` até o encerramento da prestação de contas, e o *tooltip* da coluna exibe esse texto, com a decomposição por estado disponível no detalhamento da linha.
  * **Visão Plurianual (3 Sub-abas):**
    1. *Rede (`Ano x Rubrica`):* Tabela cruzando exercícios anuais (com destaque para o exercício filtrado) pelas rubricas, exibindo totais por ano e por rubrica e coluna `Composição` com barra proporcional colorida e legenda.
    2. *Comitê Gestor (`IES x Ano`):* Matriz comparativa cruzando instituição por exercício com valores aprovados e total acumulado.
    3. *Temas / Projetos (`Tema x Ano`):* Matriz comparativa cruzando tema estratégico ou projeto por exercício com valores aprovados e total acumulado.

### 2. Aba Pedidos (Central de Solicitações e Aprovações)
* **Roteiro Inicial** *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*: Exibido quando ainda não há pedidos cadastrados, apresentando 2 etapas com botões diretos (`Solicitações de custeio` e `Indicação de bolsas`, além do atalho `Beneficiários` para perfis autorizados).
* **Blocos de Monitoramento e Tabelas:**
  * **Aguardando aprovação:**
    * *KPI:* Contador de pedidos pendentes (`N pendentes`).
    * *Tabela:* Colunas `Código`, `Solicitante` (com instituição e projeto), `Item` (com rubrica), `Valor`, `Justificativa` e ações (`Detalhes`, `Aprovar` e `Rejeitar` para perfis aprovadores, ou *badge* `Em análise` + `Detalhes` para os demais perfis).
  * **Histórico de pedidos:**
    * *Filtros próprios e Atalho:* Busca textual (código, solicitante, item ou IES), filtro de status (`Todos os status`, `Aprovado`, `Em execução`, `Prestação pendente`, `Concluído`, `Rejeitado / Devolvido`), contador de pedidos e link `Beneficiários` (para perfis de plataforma, comitê administrativo ou comitê gestor).
    * *Tabela:* Colunas `Código`, `Data`, `Solicitante`, `Item`, `Valor`, `Devolvido`, `Status` (*badge* colorido) e botão `Detalhes`.
  * **Painel Lateral de Detalhes do Pedido:** Aberto ao clicar em `Detalhes`, exibindo código, valor solicitado, solicitante, IFES/Rede, rubrica, status, projeto/tema, justificativa e motivo da rejeição (quando aplicável).

### 3. Aba Contrapartidas & FAPs
* **Roteiro Inicial** *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*: Exibido quando ainda não há contrapartidas nem aportes de FAP cadastrados, apresentando 2 etapas (`Contrapartidas institucionais das IES`, com botão de pré-carregamento dos compromissos assumidos na proposta e contrapartidas obrigatórias faltantes, e `Aportes das FAPs`).
* **Blocos de Monitoramento e Tabelas:**
  * **Contrapartidas Institucionais das IES:**
    * *Indicadores e Ações:* Contador de cobertura no exercício (`X de Y compromissos ofertados · Z comprovados`), somatório do valor estimado das contrapartidas, botão `Pré-carregar faltantes` (quando há itens pendentes entre compromissos da proposta ou contrapartidas obrigatórias) e botão `+ Registrar Contrapartida`.
    * *Matriz de Compromissos Assumidos na Proposta (`IES x Itens I a V`):* Grade interativa cruzando cada instituição com os **5 compromissos assumidos na proposta** (`I — Atividades letivas internacionais`, `II — Páginas dos PPGs em outros idiomas`, `III — Treinamento e capacitação`, `IV — Acolhimento a visitantes`, `V — Compartilhamento linguístico` — Edital item 12.1.12), com marcadores clicáveis (`Comprovada`, `Ofertada, sem comprovação`, `Não registrada` e `Não cumprida`) que abrem o registro correspondente.
    * *Contrapartidas Institucionais Obrigatórias do Edital (`Itens VI a VIII`):* Os itens `VI — Manutenção institucional`, `VII — Assinaturas e anuidades` e `VIII — Locação de equipamentos rotineiros` (Edital item 13.5 e Manual AUXPE) são sinalizados como **contrapartidas institucionais obrigatórias do Edital** (despesas vedadas ao custeio CAPES que devem ser mantidas pelas IES).
    * *Filtros próprios e Tabela Paginada (10 registros por página):* Seletores de `IES`, `Compromisso / Contrapartida` e `Status`; colunas `Compromisso / Contrapartida` (sinalizando `Compromisso da proposta (I–V)` ou `Contrapartida obrigatória do Edital (VI–VIII)`), `IES`, `Descrição`, `Exercício`, `Valor estimado`, `Status`, `Comprovação` e menu de ações (`Editar / Remover`).
  * **Aportes das Fundações de Amparo à Pesquisa (FAPs):**
    * *KPIs de síntese:* Contador de registros e totais consolidados de `Estimado`, `Repassado` e `Executado`, com botão `+ Registrar Aporte FAP`.
    * *Tabela:* Colunas `FAP`, `IES beneficiária`, `Itens fomentados`, `Exercício`, `Estimado`, `Repassado`, `Executado`, `Status` (`Vigente`, `Em negociação`, `Encerrado`) e menu de ações (`Editar / Remover`).


### 4. Aba Repasses & Execução (`Formulários 9.5, 9.6, 9.10 e 9.11`)
* **KPIs e Monitoramento do Cartão BB Pesquisa/CAPES:**
  * Totais consolidados de `Repassado`, `Executado`, `Saldo em Conta / Cartão` e `Devolvido via GRU`, além de medidores de uso frente aos tetos operacionais do Cartão BB (`saques/dia` e `R$ 40.000/mês`; `boletos/GRU em TAA` e `R$ 120.000/mês`; prazo de `Habilitação para uso no exterior`).
* **Tabela de Repasses Financeiros (`Form 9.5`):**
  * Colunas `Instrumento` (`AUXPE`, `TED`, `Convênio`), `Nº do Instrumento / Processo`, `Destinatário` (`Comitê Gestor` / `IES` / `Tema / Projeto`), `Exercício`, `Valor Líquido (R$)`, `Vigência`, `Prazo de Prestação de Contas`, `Situação` e ações (`Editar`, `Registrar Despesa`, `Registrar Devolução GRU`).
* **Extrato de Despesas e Devoluções (`Forms 9.6 e 9.11`):**
  * Filtros por `Repasse`, `Subrubrica`, `Meio de pagamento`, `Exercício` e `Situação da prestação`;
  * Tabela de despesas com `Data`, `Favorecido (CPF/CNPJ)`, `Subrubrica`, `Meio de Pagamento`, `Valor (R$)`, `Nota Fiscal (PDF)`, status de conformidade e ações (`Editar`, `Prestar Contas — Form 9.10`), além da sub-tabela de **Devoluções via GRU (`Form 9.11`)** com `Nº GRU`, `Motivo`, `Valor (R$)`, `Data` e `Comprovante (PDF)`.


## 3.8.10. Painel de Relatórios e Prestação de Contas (`/relatorios/`)

### Visibilidade por Perfil e Contexto
A tela adapta sua exibição conforme o perfil de acesso: perfis de gestão e plataforma visualizam o bloco de **Prestação de Contas e Entregas à CAPES**, enquanto perfis solicitantes da rede visualizam o bloco de **Solicitações Individuais** (`Comitê Gestor` e `Comitê Administrativo` visualizam ambos). Responde aos filtros globais de contexto da plataforma.

### 1. Bloco de Prestação de Contas e Entregas à CAPES
* **Ações da Barra Superior (Exportações Gerais):** Menu suspenso para download consolidado em `Excel — Base completa (.xlsx)`, `CSV — Situação das peças (.csv)` e `CSV — Checklist geral (.csv)`.
* **Filtros do Painel:** Seletor de `Situação` na tabela de *Todas as peças* (`Todas as situações`, `Vencidas`, `Vencem em 60 dias`, `No prazo`, `Entregues` ou `Sem prazo`).
* **Cards de KPI, Gráficos e Alertas de Monitoramento:**
  * **A. Calendário de entregas à CAPES (Linha do Tempo):**
    * *Condição sem vigência:* Quando o Termo de Outorga não está cadastrado, exibe aviso orientativo com botão `Cadastrar Termo de Outorga`.
    * *Linha do tempo horizontal:* Contada a partir da assinatura do Termo de Outorga, exibe marcador de `Hoje`, legenda de status (`Entregue`, `Vencido`, `A vencer`) e os marcos principais da rede (`Ata inicial do Comitê`, `Relatório anual · ano 1`, `Avaliação intermediária`, `Relatório anual · ano 3` e `Avaliação final`), além de nota sobre o caráter contínuo do *Formulário de indicadores de evolução (Anexo III)*.
  * **B. Peça em Foco (Atenção Imediata):**
    * *Condição de exibição:* Quando há peça obrigatória da rede vencida ou com vencimento em até 60 dias.
    * *KPIs, Detalhamento e Ações:* Exibe contagem regressiva/atraso do prazo, base legal e impacto no edital, `Prontidão dos dados (%)` com barra de progresso e proporção de campos preenchidos, listagem de seções do relatório com barra de completude e links diretos para os módulos de origem, além dos botões `Prévia do relatório`, `Baixar dados (.xlsx)` e `Registrar envio à CAPES`.
  * **C. Alerta de Metas — Avaliação Intermediária (80%):**
    * *Condição de exibição:* Enquanto a Avaliação Intermediária não tiver sido entregue.
    * *Indicadores:* Mostra metas do 2º ano cumpridas e percentual global frente à exigência mínima de **80%** do edital, alerta preventivo do 2º ano, *pills* de desempenho por tema estratégico e atalho para atualização no *Plano de Ação*.
* **Tabelas Detalhadas e Modais:**
  * **1. Todas as peças:**
    * *Resumo e Agrupamento:* Contagem total, entregues e vencidas, divididas entre **Rede · Edital 13/2025** (*Ata inicial do Comitê Gestor, Relatório Anual anos 1 e 3, Avaliação Intermediária, Avaliação Final e Formulário de indicadores de evolução*) e **Projetos e instrumentos de repasse · Portaria 08/2018 e Portaria CAPES nº 37/2026** (*Relatório parcial, Relatório final, Prestação de contas anual e Prestação de contas final*).
    * *Colunas e Interatividade:* `Peça` (linha expansível com detalhamento por seção e links de preenchimento), `Prazo`, `Situação`, `Prontidão` (barra percentual), `Envio` (data, protocolo SEI e link do PDF) e menu de ações (`Registrar envio à CAPES`, `Prévia`, `Baixar PDF`, `Baixar dados (.xlsx)` e `Checklist de campos (.csv)`), acionando modais de *Prévia do Comprovante Institucional* e *Registro de Envio à CAPES*.
  * **2. Documentos comprobatórios:**
    * *Controles e Tabela:* Contador de registros, busca textual, exportação e botão `Cadastrar`; colunas `Tipo`, `Escopo`, `Etapa`, `Obrigatório para`, `Prazo`, `Envio`, `Status` e `Arquivo (PDF)`, com ações de cadastro, edição e exclusão.

### 2. Bloco de Solicitações Individuais (Meus Pedidos)
* **Exportação:** Menu para exportar os pedidos do usuário em `Excel (.xlsx)`, `CSV (.csv)` ou `PDF com todos (.pdf)`.
* **Cards de KPI (5 Indicadores):** `Total de Solicitações` (excluindo rascunhos), `Montante Solicitado` (soma acumulada), `Aprovados`, `Em Análise` e `Período` (intervalo entre a primeira e a última solicitação).
* **Tabela Detalhada:** Colunas `#`, `Pedido` (item/rubrica, código e beneficiário), `Aberto em`, `Valor`, `Situação` (*badge* colorido) e botão `PDF` para emissão do dossiê individual completo.


## 3.8.11. Painel de Plano de Ação, Temas Estratégicos e Projetos (`/plano-acao/`)
* **Escopo e Formulários Integrados:** Consolida a gestão executiva dos **Formulários 8.1, 8.2 e 8.3** (`Ações`, `Temas Estratégicos` e `Projetos de Cooperação`), respondendo aos filtros globais e filtros próprios por `Tema`, `IES`, `Status` e `Marco de Avaliação`.
* **Cards de KPI e Alertas de Metas:**
  * *Atingimento de Metas (2º e 5º Ano — Trava de 80%):* Barra de progresso e indicadores por Tema comparando metas cumpridas frente à exigência mínima de **80%** na Avaliação Intermediária (2º ano) e na Avaliação Final (5º ano), sinalizando ações sem justificativa de não execução quando abaixo do limiar.
  * *Alertas de Prazo e Atraso:* Destaca ações vencidas ou em atraso frente à data-limite cadastrada e projetos com afastamento/impedimento de coordenador ou pendência de declarações obrigatórias do Anexo X.
* **Visões em Abas:**
  1. *Temas Estratégicos (`Form 8.2`):* Lista de temas com coordenador, CPF/vínculo validados, PPGs vinculados, alinhamento ODS/Anexo IV, orçamento alocado e AUXPE.
  2. *Plano de Ação (`Form 8.1`):* Tabela de ações com `Tema`, `Título`, `IES Responsável`, `Tipo`, `Prazo`, `Progresso (%)`, `Orçamento Agregado`, `Situação` e ações (`Editar`, `Atualizar Progresso`).
  3. *Projetos da Rede (`Form 8.3`):* Tabela de projetos com `Tema`, `Título`, `IES Executora`, `Coordenador`, `Nº AUXPE`, `Vigência`, `Conformidade Anexo X` e ações (`Editar`, `Registrar Ocorrência — Form 9.12`).


## 3.8.12. Painel de Estrutura da Rede e Comitês (`/estrutura/`)
* **Escopo e Formulários Integrados:** Centraliza a configuração institucional da Rede, consolidando **Formulários 10.1 a 10.10** (incluindo os modos rápidos de `8.2`, `9.1` e o formulário unificado `1.8`).
* **Onboarding Único da Rede (MVP):** Barra de progresso inicial consolidada (substituindo roteiros fragmentados nos painéis individuais no MVP) guiando: (1) Vigência (`2026–2031`) e IES participantes; (2) Termos de Adesão/Outorga (`Anexos VIII e IX`); (3) Comitê Gestor e Administrativo (paridade por IES); (4) Temas e PPGs vinculados; e (5) Rateio Orçamentário e Janelas de Indicação.
* **Blocos e Abas de Gestão:**
  1. *IES, Vigência e Composição Regional (`Forms 10.1 e 10.2`):* Vigência da Rede, papel (`Coordenadora` vs. `Associadas`), validação automática da composição regional conforme porte (`4 IES: ≥ 3 regiões`; `5–6 IES: ≥ 4 regiões`; presença em `N/NE/CO`) e status de PEI.
  2. *Comitês, Membros e Mandatos (`Forms 1.8, 10.8 e 10.9`):* Controle de paridade do Comitê Gestor (`1 Pró-Reitor + 1 RI` por IES), designação documental (alerta de 3 dias), atas/reuniões (`Form 1.8`) e fluxo de encerramento de mandato (`Form 10.9`) com cobrança de prestação de contas para Pró-Reitores (item 17.5). Inclui o **diretório nominal de Pessoas da Rede** (realocado do Painel de Governança): `N` pessoas com acesso ativo, busca por nome, IES, cargo ou e-mail, *chips* de filtro rápido por papel (`Todos`, `Comitê Gestor`, `Comitê Administrativo`, `Coordenação de Tema`, `Representante de Programa`, `Responsável pelo Plano de Ação`, `Beneficiário`) e lista expansível com iniciais, instituição, cargo/papel, e-mail e cópia rápida de e-mail.
  3. *Temas, PPGs e Janelas (`Forms 8.2, 10.4 e 10.10`):* Vinculação de PPGs com trava para `Nota A` sem validação 2021–2024 e bloqueio de PPGs em desativação/desativados, sinalização de `IDH-M ≤ 0,699`, e parametrização de datas/cotas da `1ª` e `2ª janela` de bolsas (`Form 10.10`).
  4. *Termos e Rateio Orçamentário (`Forms 9.1 e 10.6`):* Gestão dos Termos de Adesão/Outorga — com o marco base para cálculo dos prazos da CAPES contado **exclusivamente a partir do `Termo de Outorga da Rede (Comitê Gestor)`** (Edital item 25.3), e não dos Termos de Adesão — e rateio orçamentário por exercício/rubrica.


## 3.8.13. Painel de Gestão de Beneficiários e Workspace do Beneficiário (`/beneficiarios/` e `/minhas-bolsas/`)
* **Visão de Gestão de Beneficiários (`/beneficiarios/` — perfis gestores e comitês):**
  * *Filtros e KPIs:* Busca por nome/CPF/ORCID, filtros por `IES`, `PPG`, `Categoria`, `Modalidade`, `Status cadastral` (`Aguardando beneficiário`, `Completo`, `Pendente seguro-saúde`, `Em interstício`, `Prestação pendente`) e indicadores de cobertura de diversidade e conformidade LGPD.
  * *Tabela Nominal:* Exibe `Beneficiário`, `IES / PPG`, `Modalidade / Missão`, `Dados Bancários & LGPD` (`Form 9.9`), `Seguro-Saúde (30 dias)`, `Retorno (60 dias) / Interstício OUT` e `Prestação de Contas / GRU`, com acesso ao dossiê e histórico de ocorrências (`Form 9.12`).
* **Workspace do Beneficiário (`/minhas-bolsas/` — perfil Beneficiário):**
  * *Acompanhamento da Concessão:* Visão exclusiva para o bolsista ou participante indicado acompanhar o status da indicação (`Aguardando Beneficiário` → `Em Análise` → `Aprovado / Em Vigência`), vigência, valores previstos, prazos críticos (envio de apólice de seguro-saúde em até `30 dias` da chegada; retorno em até `60 dias`; contagem de interstício em bolsas `OUT` e aviso de atualização cadastral em `10 dias` após retorno).
  * *Ações Diretas do Beneficiário:* Preenchimento/atualização do **Formulário 9.9** (dados pessoais, bancários, LGPD, diversidade, titulação e anexos), solicitação de afastamento extraordinário ou comunicação de interrupção/desistência (**Formulário 9.12**) e envio de relatório técnico/comprovantes de prestação de contas individual ou GRU (**Formulários 9.10 e 9.11**).
