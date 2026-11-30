# Especificação de Requisitos — Qaleph Global

## 1. Visão Geral do Sistema

### 1.1. Identificação e Objetivo Central
* **Nome do Sistema:** Qaleph Global
* **Objetivo:** Plataforma para gestão e acompanhamento das ações e indicadores de internacionalização, com foco inicial no atendimento e monitoramento do **Edital CAPES Global**.

### 1.2. Problemas Resolvidos (Contexto Atual)
O sistema substitui processos manuais e descentralizados na gestão do Edital CAPES Global, eliminando:
* **Controle manual por planilhas:** Substituição do monitoramento fragmentado em arquivos locais.
* **Recebimento informal de documentos:** Centralização da entrega de documentação dos beneficiários, eliminando envios via e-mail ou WhatsApp.
* **Ausência de alertas de prazos:** Automatização de avisos e notificações preventivas sobre vencimentos, entregas e etapas críticas.
* **Dispersão de informações:** Consolidação dos dados que hoje estão espalhados em múltiplos sistemas e canais.
* **Falta de transparência:** Garantia de visibilidade clara e rastreável sobre o andamento das ações, recursos e status dos processos para os envolvidos.

### 1.3. Partes Interessadas (Stakeholders)
* **Pró-Reitorias (ex.: Pós-Graduação / Relações Internacionais):** Acompanham o panorama institucional da internacionalização e avaliam o desempenho dos programas vinculados.
* **Programas de Pós-Graduação (PPGs):** Monitoram com clareza a execução de seus orçamentos e as ações de mobilidade/internacionalização de seus docentes e discentes.
* **Beneficiários (Docentes e Discentes):** Utilizam um canal único e simplificado para complementar dados, enviar documentação comprobatória e consultar o status da própria situação no edital.

### 1.4. Critérios de Sucesso (KPIs de Implantação)
O sistema será considerado bem-sucedido quando atender aos seguintes marcos operacionais e gerenciais:
1. **Fluxo Completo de Indicação e Reserva Orçamentária:** Representantes de programas conseguem indicar bolsistas pela plataforma, o bolsista recebe notificação automática e preenche seus dados, o coordenador de tema aprova a indicação e o saldo correspondente é reservado automaticamente.
2. **Painéis Consolidados de Internacionalização:** Todas as dimensões da internacionalização estão centralizadas em dashboards simples e visuais que respondem em tempo real:
   * **Execução Financeira:** Orçamento total disponível, valor já executado e detalhamento de onde os recursos foram gastos.
   * **Fluxo de Mobilidade:** Origem dos pesquisadores/discentes recebidos (inbound) e destino dos enviados (outbound).
   * **Produção Científica Internacional:** Volume e evolução de publicações com coautores estrangeiros e em periódicos internacionais.
3. **Confiabilidade nas Notificações:** Alertas e avisos automatizados chegam de forma pontual e assertiva aos respectivos destinatários em cada etapa ou vencimento.
4. **Automação de Relatórios:** Relatórios institucionais e de prestação de contas são gerados de forma pré-pronta diretamente a partir dos dados inseridos no sistema, eliminando compilação manual.

---

## 2. Usuários e Controle de Acesso

### 2.1. Perfis de Usuário (Atores)
O sistema contemplará sete perfis distintos de acesso, alinhados à estrutura de governança do Programa CAPES-Global.edu:

1. **Administrador do Sistema:** Responsável pela configuração técnica da plataforma, parametrização de regras do edital (modalidades, cotas, rubricas), gestão de usuários e manutenção de permissões.
2. **Comitê Gestor:** Instância de governança da Rede, formada obrigatoriamente por um (1) Pró-Reitor de Pesquisa e Pós-Graduação (ou equivalente) e um (1) responsável pelo setor de Relações Internacionais de cada IES/IP participante (Coordenadora e Associadas). Aprova diretrizes, indica o Comitê Administrativo e os Coordenadores de Tema, e acompanha os indicadores globais.
3. **Comitê Administrativo:** Instância administrativa indicada pelo Comitê Gestor, composta por representantes das pró-reitorias de pesquisa e pós-graduação e das áreas de relações internacionais. Apoia a operacionalização dos editais, gerenciamento das bolsas, conferência documental, controle orçamentário e emissão de relatórios.
4. **Coordenação de Tema Estratégico:** Pesquisador/gestor indicado pelo Comitê Gestor (vinculado à IES Coordenadora ou Associada) responsável pela condução e integração das ações de um Tema Estratégico da Rede, validação/aprovação de indicações de bolsas e indicação dos Coordenadores de Projeto.
5. **Representante de Programa (PPG):** Coordenador ou representante de Programa de Pós-Graduação stricto sensu participante da proposta de Rede aprovada, responsável por indicar bolsistas, acompanhar o orçamento/cotas do programa e monitorar as ações de seus docentes, discentes e técnicos.
6. **Coordenador de Projeto / Responsável por Ação:** Docente ou pesquisador indicado pela Coordenação de Tema, responsável pela condução das atividades de ensino, pesquisa, extensão e formação de um Projeto de Pesquisa em Cooperação Internacional ou ação específica (como missões de trabalho e eventos), gerenciando recursos de custeio/auxílio ao pesquisador e prestando contas.
7. **Beneficiário:** Participante contemplado com bolsa ou auxílio nas modalidades do Programa — incluindo Pós-graduandos (doutorado), Docentes e Pesquisadores (inclusive aposentados formalmente vinculados ao PPG, em missões de trabalho), Técnicos administrativos/técnicos vinculados à pós-graduação e Pesquisadores/Doutores residentes no exterior (modalidades *inbound*). Acessa a plataforma para complementar cadastro, enviar documentos comprobatórios e consultar sua situação.


### 2.2. Cadastro e Autenticação
* **Provedores de Autenticação (MVP):** Login federado via **Google OAuth** e **Microsoft OAuth** (facilitando o uso de contas institucionais acadêmicas e de pesquisadores estrangeiros).
* **Evolução Prevista (Roadmap):** Integração futura com autenticação **Gov.br**.
* **Fluxo de Provisionamento:** Os usuários são vinculados/indicados por perfis de gestão superiores (ex.: Administrador cadastra o Comitê Gestor; Representante de PPG indica o Beneficiário) e recebem convite por e-mail para ativar o acesso com sua conta Google ou Microsoft.

### 2.3. Matriz de Permissões e Visibilidade de Dados

#### Regra Geral de Visibilidade
* **Dimensões e Indicadores da Rede (Visão Macro):** Os painéis consolidados das dimensões da internacionalização (fluxos de mobilidade, indicadores de publicação e panorama geral) são visíveis para **todos os perfis autenticados** no nível de **toda a Rede**.
* **Detalhamento Financeiro e Operacional (Visão Restrita):** O acesso aos dados detalhados de gastos, saldos, programas e temas respeita o escopo de vinculação de cada usuário (seu PPG, seu Tema Estratégico ou sua IES), exceto para as instâncias de gestão central da Rede.

#### Permissões por Perfil

| Perfil | Escopo de Dados | Principais Ações e Aprovações |
| :--- | :--- | :--- |
| **Administrador do Sistema** | Toda a Rede | Gerencia usuários, perfis, parâmetros do edital, rubricas e configurações técnicas. |
| **Comitê Gestor** | Toda a Rede | Visualiza todos os dados operacionais e financeiros; delibera sobre ações e solicita gastos de gestão da Rede. |
| **Comitê Administrativo** | Toda a Rede | Operacionaliza editais e bolsas; **aprova gastos vinculados ao Comitê Gestor**; confere documentos e gera relatórios. |
| **Coordenação de Tema Estratégico** | Seu Tema Estratégico | Visualiza saldos, ações e gastos do seu tema; **aprova indicações de bolsas e ações** vinculadas ao tema; indica coordenadores de projeto. |
| **Representante de Programa (PPG)** | Seu PPG / IES | Visualiza orçamento e ações do seu programa; **realiza indicações de bolsistas e pedidos de custeio**. |
| **Coordenador de Projeto / Ação** | Seu Projeto / Ação | Gerencia atividades e recursos de custeio/auxílio da sua ação e submete a prestação de contas. |
| **Beneficiário** | Próprio Cadastro | Após receber aviso de indicação, **cadastra/complementa seus dados pessoais**, anexa documentos comprobatórios e acompanha seu status. |


---

---

## 3. Escopo Funcional e Fluxos Principais

### 3.1. Funcionalidades Essenciais (Core / MVP)
1. **Gestão e Cadastro Manual das 7 Dimensões da Internacionalização:** Formulários estruturados para coleta, registro e acompanhamento da evolução do nível de maturidade institucional nas sete dimensões definidas pelo Programa CAPES-Global.edu (permitindo avaliar a redução de assimetrias entre as IES/IP da Rede).
2. **Automatização da Alimentação de Dados das Dimensões:** Rotinas de importação e integração automatizada (via planilhas padronizadas, APIs acadêmicas/bibliográficas ou extrações da Plataforma Sucupira/ORCID/OpenAlex) para alimentar indicadores como produção intelectual internacionalizada, acordos e mobilidade.
3. **Gestão de Indicações de Bolsas e Pedidos de Custeio:** Fluxo completo de solicitação (pelo Representante de PPG ou Comitê Gestor), complementação cadastral e envio de documentos (pelo Beneficiário), análise/aprovação (pela Coordenação de Tema ou Comitê Administrativo) e reserva automática de saldo orçamentário.
4. **Dashboard Consolidado da Rede:** Painéis visuais e interativos apresentando a situação da Rede em tempo real:
   * **Execução Orçamentária:** Orçamento total disponível, reservado e gasto por rubrica, tema estratégico, PPG e IES.
   * **Maturidade nas 7 Dimensões:** Evolução comparativa das instituições da Rede em cada dimensão, fluxos de mobilidade (*inbound* e *outbound*, presencial e virtual), produção intelectual em coautoria estrangeira e parcerias não acadêmicas.
5. **Motor de Avisos e Notificações:** Disparo automatizado de alertas sobre indicações pendentes, prazos de envio documental, vencimentos de bolsas/missões, etapas de aprovação e prestação de contas.

### 3.2. Estrutura das Sete Dimensões da Internacionalização
O sistema organizará o monitoramento e a avaliação de impacto da Rede nas seguintes sete dimensões oficiais:

1. **Dimensão 1 — Governança e Compromisso Institucional:**
   * *Foco:* Políticas, planos estratégicos de internacionalização (articulados ao PDI), regulamentos internos, estrutura física, equipes dedicadas à internacionalização e alocação de recursos próprios/institucionais.
2. **Dimensão 2 — Cooperação e Visibilidade Internacional:**
   * *Foco:* Acordos de cooperação formalizados, projetos de pesquisa conjuntos, participação em redes internacionais, bancas de teses/dissertações com membros estrangeiros e participação em eventos internacionais (no Brasil ou exterior).
3. **Dimensão 3 — Internacionalização do Currículo (IoC):**
   * *Foco:* Disciplinas, cursos ou atividades ofertadas em língua estrangeira, cursos de português para estrangeiros, ementas/matrizes curriculares com perspectiva global e práticas interculturais de ensino-aprendizagem.
4. **Dimensão 4 — Internacionalização em Casa:**
   * *Foco:* Atividades realizadas no campus das IES/IP brasileiras sem mobilidade de saída (seminários, congressos, conferências, reuniões de rede, aulas magnas, colóquios e ações de acolhimento/inclusão de estrangeiros).
5. **Dimensão 5 — Mobilidade Acadêmica Internacional:**
   * *Foco:* Circulação de pós-graduandos, docentes, pesquisadores, gestores e técnicos entre instituições nacionais e estrangeiras, contemplando fluxos **inbound** (entrada) e **outbound** (saída), nas modalidades **presencial** e **virtual**.
6. **Dimensão 6 — Produção Intelectual Internacionalizada:**
   * *Foco:* Artigos em periódicos, trabalhos em anais de eventos científicos, livros, capítulos de livros, produção técnica/tecnológica e produção artístico-cultural publicados em veículos internacionais ou em coautoria com pesquisadores estrangeiros.
7. **Dimensão 7 — Ações de Internacionalização com Setor Não Acadêmico:**
   * *Foco:* Parcerias e ações conjuntas com empresas, governos, órgãos públicos, sociedade civil organizada, polos de inovação e instituições culturais voltadas a ensino, pesquisa, extensão, inovação, empreendedorismo, economia criativa e sustentabilidade socioambiental.


### 3.3. Fluxos Operacionais Principais (Ponta a Ponta)

#### A. Fluxo de Indicação e Acompanhamento de Bolsas
1. **Indicação Inicial:** O **Representante de Programa (PPG)** seleciona a modalidade de bolsa, o Tema Estratégico vinculado e realiza a pré-indicação do beneficiário no sistema.
2. **Notificação ao Beneficiário:** O sistema dispara automaticamente um alerta por e-mail ao **Beneficiário** com o link de acesso e prazo para preenchimento.
3. **Complementação Cadastral e Documental:** O **Beneficiário** acessa a plataforma (via Google/Microsoft OAuth), preenche seus dados pessoais/acadêmicos, informa o período de vigência e anexa a documentação comprobatória exigida.
4. **Análise e Aprovação:** A **Coordenação de Tema Estratégico** analisa a indicação e a documentação enviada, aprovando ou solicitando ajustes.
5. **Reserva Orçamentária e Vigência:** Com a aprovação do Coordenador de Tema, o sistema **reserva automaticamente o saldo** correspondente na cota/orçamento do tema e inicia o acompanhamento do período de vigência da bolsa.
6. **Encerramento e Prestação de Contas:** Ao término do período de vigência previsto, o sistema dispara alertas automáticos ao **Beneficiário** para submissão do relatório/documentos de prestação de contas, que passam por validação final.

#### B. Fluxo de Pedidos de Recursos de Custeio
O controle de custeio divide-se conforme a origem e gestão do recurso:

* **Custeio Vinculado aos Temas Estratégicos:**
  1. **Solicitação:** A **Coordenação de Tema Estratégico** (ou Coordenador de Projeto vinculado) cadastra o pedido de custeio detalhando a ação, justificativa, rubrica (vedadas despesas de capital) e valor estimado.
  2. **Análise e Aprovação:** O **Comitê Administrativo** avalia a conformidade administrativa e orçamentária do pedido e realiza a aprovação.
  3. **Reserva Orçamentária:** Após a aprovação do Comitê Administrativo, o saldo é **reservado automaticamente** no orçamento do respectivo tema.
  4. **Execução e Prestação de Contas:** Após a realização da ação, o responsável submete os comprovantes para prestação de contas e baixa/ajuste do saldo efetivamente gasto.

* **Custeio Vinculado ao Comitê Gestor:**
  * Recurso gerido diretamente pela instância central de governança da Rede, com aprovação operacional pelo Comitê Administrativo *(fluxo detalhado a ser definido/refinado em etapa posterior)*.


### 3.4. Modelo de Entidades e Cadastros Básicos

#### 1. Estrutura da Rede e Organização Acadêmica (Cadastros Base)
* **Rede:** Identificação da rede de internacionalização, período de vigência, número do processo CAPES e parâmetros gerais de funcionamento.
* **Instituição Participante (IES/IP):** Cadastro das instituições integrantes com seu papel na rede (`Coordenadora` ou `Associada`), região/UF/município, natureza jurídica, CNPJ, dirigente máximo e identificadores acadêmicos.
* **Programa de Pós-Graduação (PPG):** Código do programa (Sucupira/CAPES), nome, instituição vinculada, nota de avaliação, modalidade (acadêmico/profissional, em rede) e situação de funcionamento.
* **Tema Estratégico:** Área temática transversal da rede com justificativa, objetivos, coordenador responsável, ODS, políticas públicas e grandes áreas CAPES vinculadas.
* **Vínculo PPG–Tema:** Associação entre os PPGs elegíveis e os Temas Estratégicos em que atuam.
* **Projeto de Cooperação:** Projetos vinculados a um tema estratégico, com instituição executora, coordenador do projeto, PPG vinculado, vigência e declarações de elegibilidade.
* **Plano de Ação:** Ações planejadas por tema/instituição, contendo metas, responsáveis, prazos, status e percentual de progresso.

#### 2. Usuários, Perfis e Governança
* **Usuário:** Identidade de autenticação federada (e-mail institucional, identificador OAuth Google/Microsoft e nome).
* **Membro da Rede (Perfil e Escopo):** Vínculo do usuário com uma rede específica, definindo seu perfil de acesso (`Administrador`, `Comitê Gestor`, `Comitê Administrativo`, `Coordenação de Tema`, `Representante de Programa`, `Responsável por Plano de Ação/Projeto` ou `Beneficiário`), seu escopo de dados (instituição, tema ou projeto) e status de ativação.
* **Comitê e Membros de Comitê:** Registro formal do Comitê Gestor e do Comitê Administrativo, controlando a composição paritária (Pró-Reitoria e Relações Internacionais) por instituição.
* **Reunião e Participantes:** Registro de atas, datas, pautas, presenças e deliberações das instâncias de governança.

#### 3. Beneficiários, Bolsas, Missões e Pedidos (Fluxos Operacionais)
* **Beneficiário:** Ficha cadastral única do participante (docente, pesquisador, pós-graduando, técnico ou pesquisador no exterior), reunindo dados pessoais (com CPF protegido por *hash*), dados acadêmicos (ORCID e Lattes), vínculo institucional/PPG, dados bancários, cartas de anuência e registro de consentimento LGPD.
* **Cota de Bolsa:** Planejamento e disponibilidade de cotas por modalidade, ano, destino e instância de alocação (Comitê Gestor, Tema ou Projeto).
* **Pedido (Indicação de Bolsa ou Solicitação de Custeio):** Entidade central da máquina de estados (`Rascunho`, `Enviado`, `Em Análise`, `Aprovado`, `Devolvido`, `Rejeitado` e etapas de `Prestação de Contas`), conectando solicitante, beneficiário, tema/projeto, rubrica, valores, período de vigência e prazo de prestação de contas.
* **Bolsa de Mobilidade (com Períodos e Anexos):** Acompanhamento da bolsa concedida, fluxo (`inbound`/`outbound`), modalidade, duração, fracionamento em períodos, valores detalhados, data de retorno ao Brasil e controle de interstício.
* **Missão de Trabalho Internacional:** Registro de deslocamentos de curta duração ao exterior ou de atração, com justificativa, país, diárias, passagens, seguro e comprovações.

#### 4. Orçamento, Execução Financeira e Prestação de Contas
* **Parâmetros e Envelopes Orçamentários:** Tetos anuais e globais da rede, fontes financiadoras e distribuição prevista por tema, rubrica e exercício.
* **Linha Orçamentária:** Controle de saldos por nível de gestão (Instituição, Tema ou Projeto), exercício e rubrica, mantendo os valores `aprovado`, `solicitado`, `reservado/empenhado`, `executado` e `devolvido`.
* **Repasse e Parcelas:** Instrumentos formais de transferência de recursos (AUXPE, TED, convênio etc.), cronograma de desembolso, parcelas liberadas e prazos de prestação de contas.
* **Despesa e Verificação de Vedações:** Lançamentos financeiros vinculados à linha orçamentária, repasse e pedido, detalhando subrubrica, favorecido, meio de pagamento, comprovante fiscal e checagem automática contra despesas vedadas (como despesas de capital).
* **Devolução:** Registro de restituições financeiras (GRU) com motivo, valor e comprovante.
* **Contrapartida Institucional e FAP:** Acompanhamento das contrapartidas obrigatórias assumidas pelas instituições e dos aportes/adesões de Fundações de Amparo à Pesquisa.

#### 5. Monitoramento das 7 Dimensões e Relatórios
* **Indicador de Dimensão e Linha de Base:** Métricas quantitativas e qualitativas das sete dimensões, metas intermediárias/finais, marcos de avaliação e linha de base histórica.
* **Entidades Específicas das Dimensões:**
  * *Dimensão 1 — Governança:* Infraestrutura institucional de internacionalização da IES, plano de governança, compartilhamento de infraestrutura entre instituições, ações de comunicação, riscos institucionais e análise SWOT.
  * *Dimensão 2 — Cooperação e Visibilidade:* Acordos de cooperação, projetos de cooperação acadêmica, redes internacionais, ações de visibilidade internacional, bancas com membros estrangeiros e cotutelas/dupla titulação.
  * *Dimensão 3 — Currículo (IoC):* Disciplinas ofertadas em língua estrangeira e iniciativas curriculares de internacionalização.
  * *Dimensão 4 — Internacionalização em Casa (IaH):* Ações de acolhimento/integração, eventos acadêmicos no campus e registro de estrangeiros presentes na instituição.
  * *Dimensão 5 — Mobilidade:* Bolsas de mobilidade, missões de trabalho, editais/chamadas internas de seleção e diagnóstico histórico de mobilidade.
  * *Dimensão 6 — Produção Intelectual:* Publicações científicas, técnicas e artístico-culturais em coautoria estrangeira ou veículos internacionais, além de ativos de propriedade intelectual.
  * *Dimensão 7 — Setor Não Acadêmico:* Parceiros externos (empresas, governos, terceiro setor etc.) e produções/entregas de impacto na sociedade.
* **Termo Formal:** Termos de adesão das instituições participantes e termos de outorga de projetos, bolsas e comitês.
* **Marco de Governança e Relatório de Prestação de Contas:** Calendário de entregas obrigatórias, relatórios periódicos/finais, percentual de completude e pareceres.

#### 6. Infraestrutura Transversal e Catálogos de Referência
* **Arquivo / Anexo:** Registro centralizado de metadados de todos os documentos e comprovantes enviados na plataforma, garantindo controle de acesso.
* **Notificação:** Fila e histórico de alertas automáticos por e-mail e no painel (indicações pendentes, prazos de envio documental, vencimentos de bolsas/missões e prestação de contas).
* **Auditoria:** Trilha de registro de mutações (criação, alteração e exclusão de dados) e de acessos a dados pessoais sensíveis (LGPD).
* **Catálogos Normativos e Tabelas de Apoio:** Listas padronizadas de modalidades e valores de benefícios, subrubricas permitidas, vedações orçamentárias, contrapartidas obrigatórias, itens de fomento FAP, países/moedas/cotações cambiais, cidades de alto custo, políticas públicas, ODS, grandes áreas CAPES e IDH-M dos municípios.

### 3.5. Relatórios, Exportações e Canais de Notificação
* **Exportação de Dados e Relatórios:** Geração de relatórios gerenciais, indicadores das 7 dimensões e dossiês de prestação de contas nos formatos **PDF** (formatado para assinatura/submissão formal), **XLSX** (planilhas estruturadas) e **CSV** (dados brutos para análise).
* **Canais de Notificação:** Disparo automatizado via **e-mail transacional** e **alertas internos no painel (in-app)** da plataforma, cobrindo indicações, aprovações, pendências documentais e vencimentos de prazos.


### 3.6. Fora de Escopo (Exclusões Explícitas do MVP)
Para garantir agilidade na entrega da primeira versão, os seguintes itens **não** fazem parte do escopo inicial, ficando planejados para fases futuras:
1. **Integração Bidirecional em Tempo Real com Sistemas Governamentais/Institucionais:** Não haverá envio automático direto via API para o SCBA/Sicapes (CAPES), Plataforma Sucupira ou sistemas internos das IES (como SEI ou ERPs financeiros); a comunicação com esses sistemas ocorrerá por meio das exportações estruturadas (PDF, XLSX, CSV) e importação assistida.
2. **Execução Financeira e Pagamentos Bancários Diretos:** O sistema controla saldos, reservas, repasses e comprovantes, mas não realiza ordens bancárias, pagamentos de bolsas ou transferências financeiras diretamente.
3. **Autenticação via Gov.br:** O login único federal ficará para evolução posterior; no MVP, o acesso será exclusivamente via Google OAuth e Microsoft OAuth.
4. **Fluxo Detalhado de Custeio do Comitê Gestor:** Conforme definido na governança atual, a automação do fluxo de solicitação/aprovação específico para os recursos próprios do Comitê Gestor será modelada em etapa subsequente.
5. **Aplicativo Mobile Nativo (iOS/Android):** A plataforma será desenvolvida como aplicação web responsiva (acessível via navegador em desktop e dispositivos móveis), sem publicação de apps nativos nas lojas.
6. **Canais Externos de Mensageria Instantânea:** Notificações via WhatsApp, SMS ou Telegram estão fora do escopo inicial, mantendo-se apenas e-mail e alertas internos no painel.


### 3.7. Especificação de Formulários (Inputs e Validações de Tela)

#### 3.7.1. Dimensão 1 — Governança e Compromisso Institucional

##### Formulário 1.1 — Planos Estratégicos de Internacionalização (PEI / PDI)
* **IES da rede:** Seleção (obrigatório)
* **Status de aprovação:** Seleção (obrigatório) — *Opções:* `Publicado e integrado ao PDI`, `Publicado (aguardando integração ao PDI)`, `Em elaboração`, `Não possui`
* **Ato normativo / Resolução de aprovação:** Texto (condicional: obrigatório quando status for publicado)
* **Data de aprovação / publicação:** Data (condicional: obrigatório quando status for publicado)
* **Ano de início da vigência:** Seleção de ano, `2020` a `2030` (condicional: obrigatório quando status for publicado)
* **Ano de término da vigência:** Seleção de ano, `2022` a `2035` (condicional: obrigatório quando status for publicado)
* **Arquivo do PEI / PDI (PDF):** Upload de arquivo `.pdf` (opcional)
* **Link público / Repositório institucional:** URL (opcional)
* **Eixos contemplados no plano:** Seleção múltipla (condicional: obrigatório quando status for publicado) — *Opções:* `Mobilidade acadêmica`, `Redes de pesquisa e cooperação`, `Dupla titulação / Cotutela`, `Internacionalização em casa e idiomas`, `Pesquisadores visitantes`, `Produção científica conjunta`
* **Principais metas e indicadores de internacionalização:** Texto longo (opcional)
* *Campos complementares de PDI e Anuência da Reitoria (schema completo):*
  * **Ano de Referência:** Número inteiro (opcional)
  * **PDI — Ano de Início / Ano de Término:** Número inteiro (opcional)
  * **Link do PDI Institucional:** URL (opcional)
  * **Anuência Institucional — Nome e Cargo do Responsável:** Texto (opcional)
  * **Data da Anuência:** Data (opcional)
  * **Termo de Anuência Assinado (PDF):** Upload de arquivo `.pdf` (opcional)

##### Formulário 1.2 — Infraestrutura Institucional da IES
* **IES da rede:** Seleção (obrigatório)
* **Ano de referência:** Seleção/número, `2025` a `2029` (obrigatório)
* **Unidade de RI no organograma da IES:** Seleção (obrigatório) — *Opções:* `Sim`, `Em inclusão`, `Não`
* **Centro de capacitação linguística:** Seleção (obrigatório) — *Opções:* `Próprio`, `Parceria externa`, `Não`
* **Flag de ausência:** Caixa de seleção (opcional) — *"A instituição não possui recursos e infraestrutura disponíveis para internacionalização"*
* **Recursos e infraestrutura disponíveis:** Seleção múltipla (opcional; desabilitado se a flag acima estiver marcada) — *Opções:* `Escritório de Internacionalização`, `Laboratório de línguas`, `Centro de apoio a estrangeiros`, `COIL`, `Plataformas e ferramentas para intercâmbio`, `Repositórios e acesso a bases internacionais`, `Programas de mobilidade internacional`, `Programas de apoio a delegações internacionais`, `Atividades de imersão cultural`, `Materiais de boas-vindas e instrucionais para estrangeiros`
* **Documentos comprobatórios (PDF):** Upload de `.pdf` (opcionais) — Organograma/ato de criação da unidade; Ato/termo do centro linguístico; Regulamento/comprovação dos recursos
* **Descrição dos recursos e infraestrutura:** Texto longo (opcional)
* **Quantitativo de PPGs por nota (3, 4, 5, 6 e 7):** Número inteiro (opcional)
* **Observações:** Texto longo (opcional)

##### Formulário 1.4 — Plano de Governança da Rede
* **Organograma Deliberativo e Atribuições:** Texto longo (obrigatório)
* **Política de Distribuição Equitativa de Recursos:** Texto longo (obrigatório)
* **Contrapartidas Institucionais da Rede:** Texto longo (obrigatório)
* **Diretrizes de Inclusão e Redução de Assimetrias:** Texto longo (obrigatório)
* **Plano de Comunicação e Difusão Científica:** Texto longo (obrigatório)
* **Gestão de Riscos, Controle e Mitigação:** Texto longo (obrigatório)
* **Ano de Vigência:** Número inteiro (obrigatório)
* **Plano de Governança Assinado (PDF):** Upload de arquivo `.pdf` (obrigatório)
* *Campos adicionais de detalhamento institucional (opcionais):*
  * Justificativa da Composição da Rede; Responsabilidades do Comitê Gestor; Responsabilidades do Comitê Administrativo; Responsabilidades dos Coordenadores de Temas; Controle e Monitoramento de Metas; Compartilhamento de Conhecimento com a Sociedade; Compartilhamento de Práticas de Gestão entre IES (todos em texto longo).

##### Formulário 1.5 — Registro de Riscos Institucionais
* **Descrição do risco:** Texto (obrigatório)
* **Categoria:** Seleção (obrigatório) — *Opções:* `Operacional e Sistêmico`, `Contextual e Ambiental`, `Orçamentário e Financeiro`, `Logístico e Migratório`, `Acadêmico e Institucional`
* **Probabilidade:** Seleção (obrigatório) — *Opções:* `Baixa`, `Média`, `Alta`
* **Impacto:** Seleção (obrigatório) — *Opções:* `Baixo`, `Médio`, `Alto`
* **IES / Tema / Ano:** Seleção/número (opcionais)
* **Situação:** Seleção (obrigatório) — *Opções:* `Identificado`, `Em monitoramento`, `Mitigado`, `Ocorrido`
* **Instância responsável:** Seleção (obrigatório) — *Opções:* `Comitê gestor`, `Comitê administrativo`, `Coordenação de tema`, `Outra`
* **Ação de mitigação:** Texto longo (obrigatório)
* **Prazo da mitigação:** Data (opcional)
* **Evidência:** Upload de arquivo (opcional)

##### Formulário 1.6 — Ação de Comunicação e Divulgação
* **Título:** Texto (obrigatório)
* **Tipo:** Seleção (obrigatório) — *Opções:* `Site institucional`, `Rede social`, `Imprensa`, `Evento`, `Outro`
* **Canal:** Texto (obrigatório)
* **Instituição / Tema:** Seleção (opcionais)
* **Data de publicação:** Data (obrigatório)
* **Idioma:** Seleção (obrigatório) — *Opções:* `Português`, `Inglês`, `Espanhol`, `Outro`
* **Cita a CAPES:** Booleano (obrigatório — conformidade com cláusula de divulgação do Termo de Outorga)
* **Link da publicação / PDF da publicação:** URL / Upload (opcionais)
* **Autor ou setor / Resumo:** Texto / Texto longo (opcionais)
* **Destacar no portal da rede:** Caixa de seleção (opcional)

##### Formulário 1.8 — Reuniões, Atas e Checkpoints
* **Tipo de Reunião / Checkpoint:** Seleção (opcional) — *Opções:* `Ordinária`, `Extraordinária`, `Checkpoint Semestral`, `Checkpoint Trimestral de Tema`, `Comitê de Internacionalização`
* **Período de Referência / Ano de Referência:** Texto / Número (opcionais)
* **Instância:** Seleção (opcional) — *Opções:* `Comitê Gestor`, `Comitê Administrativo`, `Coordenação de Tema`, `Assembleia da Rede`, `Outro`
* **Data da Reunião:** Data (obrigatório no fluxo de estrutura; opcional no schema completo)
* **Tema Estratégico / IES:** Seleção (opcionais)
* **Primeira reunião:** Booleano (opcional — marco de início da etapa de *Implementação* conforme Edital)
* **Data de envio à CAPES:** Data (opcional)
* **Pauta / Deliberações e Encaminhamentos:** Texto longo (opcionais)
* **Participantes:** Lista de participantes (opcional)
* **Link da Gravação / Reunião:** URL (opcional)
* **Ata da Reunião (PDF):** Upload de arquivo `.pdf` (opcional)
* **Comprovantes Complementares (lista de presença, slides, painel):** Upload de arquivo (opcional)


1. Acordos e Convênios Internacionais

(Inclui também o registro de cotutela e dupla titulação quando selecionado no vínculo ou na finalidade)

Instituição da rede — seleção (obrigatório)
Parceiro — texto (obrigatório)
País do parceiro — seleção de países (obrigatório; deriva automaticamente região geográfica e indicação BRICS)
Parceiro não acadêmico (empresa, governo, ONG) — caixa de seleção (opcional)
Tipo de vínculo (instrumento) — seleção (obrigatório): Acordo / convênio formal, Memorando de entendimento, Cotutela / dupla titulação, Projeto com financiamento, Colaboração sem acordo formal, Em prospecção
Finalidade — seleção (obrigatório): Pesquisa conjunta, Mobilidade, Redes e consórcios, Cotutela / dupla titulação, Outro
Abrangência — seleção (opcional, padrão Institucional): Institucional, Um PPG, Rede ou tema
Programa (PPG) — seleção (condicional: obrigatório quando a abrangência for Um PPG ou quando for Cotutela / dupla titulação)
Modalidade (Titulação) — seleção (condicional: obrigatório quando for Cotutela / dupla titulação): Cotutela, Dupla titulação
Discentes beneficiados — número inteiro (condicional: obrigatório quando for Cotutela / dupla titulação)
Situação — seleção (obrigatório): Ativo, Em negociação, Encerrado
Início (Data de início ou Ano de início) — data ou número de ano (obrigatório informar a data exata ou apenas o ano)
Fim — data (opcional; em branco indica sem prazo)
Objeto — texto longo (opcional)
Tema — seleção (opcional)
Instrumento assinado (PDF) — upload de arquivo PDF (opcional)
2. Bancas com Participação Internacional
Programa (PPG) — seleção (obrigatório)
Nível — seleção (obrigatório): Mestrado, Doutorado
Título do trabalho — texto (obrigatório)
Discente — texto (obrigatório)
Membro estrangeiro — texto (obrigatório)
Participação — seleção (obrigatório): Examinador externo, Coorientador, Presidente convidado
Instituição do membro — texto (obrigatório)
País — seleção de países (obrigatório)
Data da defesa — data (obrigatório)
Formato — seleção (obrigatório): Presencial, Remota, Híbrida
Tema — seleção (opcional)
Ata da defesa (PDF) — upload de arquivo PDF (opcional)
3. Projetos de Cooperação Internacional
Instituição da rede — seleção (obrigatório)
Programa (PPG) — seleção (opcional; institucional se não informado)
Nome do projeto — texto (obrigatório)
Instituição estrangeira parceira — texto (obrigatório)
País — seleção de países (obrigatório)
Origem do fomento — seleção (obrigatório): Nacional, Internacional, Nacional e internacional
Valor captado — valor monetário (opcional)
Moeda — seleção (opcional, padrão BRL): BRL, USD, EUR, GBP, CAD, AUD, CNY, JPY
Situação — seleção (obrigatório): Em negociação, Ativo, Concluído, Suspenso
Data de início — data (obrigatório)
Data de assinatura — data (opcional)
Data de término — data (opcional)
Descrição do projeto — texto longo (opcional)
Tema — seleção (opcional)
Termo do projeto (PDF) — upload de arquivo PDF (opcional)
4. Redes e Consórcios Internacionais
Nome da rede ou consórcio — texto (obrigatório)
Sigla — texto (opcional)
Instituição da rede — seleção (obrigatório)
Programa (PPG) — seleção (opcional)
Papel da instituição — seleção (obrigatório): Coordenadora, Membro pleno, Membro associado, Observadora
País-sede — seleção de países (obrigatório)
Países participantes — número inteiro (opcional)
Situação — seleção (obrigatório): Ativa, Inativa
Ano de ingresso — número de ano, 1950 a 2035 (obrigatório)
Tema — seleção (opcional)
Comprovante de adesão (PDF) — upload de arquivo PDF (opcional)
5. Eventos no Exterior e Visibilidade Internacional
Tipo de registro — seleção (obrigatório): Evento no exterior, Prêmio internacional, Cátedra internacional, Comitê editorial, Outro marco
Título do evento ou marco — texto (obrigatório)
Entidade organizadora ou concedente — texto (opcional)
Instituição da rede — seleção (obrigatório)
Programa (PPG) — seleção (opcional)
Categoria do participante — seleção (opcional): Docente, Pós-graduando, Pesquisador, Gestor, Técnico
Papel na participação — seleção (opcional): Palestrante, Conferencista, Organizador, Moderador, Debatedor, Expositor, Autor, Outro
País — seleção de países (obrigatório)
Cidade — texto (opcional)
Data — data (obrigatório)
Público estimado — número inteiro (opcional)
Descrição — texto longo (opcional)
Tema — seleção (opcional)
Comprovante ou programação (PDF) — upload de arquivo PDF (opcional)
6. Cotutela e Dupla Titulação (formulário específico complementar no catálogo)

(Embora na tela da Dimensão 2 o registro ocorra dentro de Acordos e Convênios, existe também o esquema dedicado com os seguintes campos):

Programa de Pós-Graduação (PPG) — seleção (obrigatório)
Tipo de Titulação — seleção (opcional): Cotutela, Dupla titulação
IES Estrangeira Parceira — texto (opcional)
Qtd. Alunos Beneficiados — número (opcional)
Ano de Referência — número (opcional)
IES da Rede — seleção (opcional)
Descrição — texto longo (opcional)
Tema Estratégico — seleção (opcional)
Documento Comprobatório (PDF) — upload de arquivo PDF (opcional)


#### 3.7.3. Dimensão 3 — Internacionalização do Currículo (IoC)

##### Formulário 3.1 — Página do Programa de Pós-Graduação (PPG) em Língua Estrangeira
* **Instituição da rede:** Seleção (obrigatório)
* **Programa (PPG):** Seleção (obrigatório)
* **Nota CAPES:** Seleção (obrigatório) — *Opções:* `3`, `4`, `5`, `6`, `7`
* **Situação da página:** Seleção (obrigatório) — *Opções:* `Publicada e ativa`, `Em atualização`, `Em tradução`, `Inativa`
* **Idiomas disponíveis:** Seleção múltipla (obrigatório) — *Opções:* `Inglês`, `Espanhol`, `Francês`, `Outro(s)`
* **Link da página traduzida:** URL (obrigatório)
* **Data da verificação:** Data até a data atual (obrigatório)
* **Conteúdos disponíveis e observações:** Texto longo, até 500 caracteres (opcional)
* **Tema:** Seleção (opcional)

##### Formulário 3.2 — Disciplina em Língua Estrangeira
* **Nome da disciplina:** Texto (obrigatório)
* **Instituição da rede:** Seleção (obrigatório)
* **Programa (PPG):** Seleção (obrigatório)
* **Idioma:** Seleção (obrigatório) — *Opções:* `Inglês`, `Espanhol`, `Francês`, `Alemão`, `Italiano`, `Português (PLE)`, `Libras`, `Outro idioma`
* **Qual idioma:** Texto, até 64 caracteres (condicional: obrigatório quando o idioma selecionado for `Outro idioma`)
* **Ano letivo:** Número inteiro, `2000` a `2100` (obrigatório)
* **Semestre:** Seleção (obrigatório) — *Opções:* `1º semestre`, `2º semestre`
* **Discentes matriculados:** Número inteiro (obrigatório)
* **Tema:** Seleção (opcional)
* **Ementa ou plano de ensino (PDF):** Upload de arquivo `.pdf` (opcional)

##### Formulário 3.3 — Curso ou Iniciativa Formativa (Cursos e Iniciativas de Multilinguismo)
* **Nome do curso ou iniciativa:** Texto (obrigatório)
* **Tipo:** Seleção (obrigatório) — *Opções:* `Português como Língua Estrangeira / Adicional (PLE/PLA)`, `Curso de Língua Estrangeira`, `Reforma de Matriz Curricular / Ementas Bilíngues`, `Módulo Internacional / COIL`, `Capacitação em Interculturalidade`, `Capacitação em Gestão de RI`
* **Instituição da rede:** Seleção (obrigatório)
* **Programa (PPG):** Seleção (opcional; aplica-se a toda a IES se não informado)
* **Data de início:** Data (obrigatório; deriva automaticamente o ano de referência)
* **Participantes (Docentes / Discentes / Técnicos):** Números inteiros (opcionais)
* **Tema:** Seleção (opcional)
* **Certificado ou programa (PDF):** Upload de arquivo `.pdf` (opcional)


#### 3.7.4. Dimensão 4 — Internacionalização em Casa (IaH)

##### Formulário 4.1 — Eventos no Campus e Atividades Virtuais
* **Título do evento ou atividade:** Texto (obrigatório)
* **Tipo de evento:** Seleção (obrigatório) — *Opções:* `Seminário`, `Congresso`, `Conferência`, `Reunião da rede`, `Aula magna`, `Colóquio`
* **Instituição da rede:** Seleção (obrigatório)
* **Data de realização:** Data (obrigatório; deriva automaticamente o ano de referência)
* **Seminário anual de intercâmbio da Rede (Edital, item 7.3):** Caixa de seleção (opcional)
* **Público total estimado / Público internacional:** Números inteiros (opcionais; validação automática: público internacional não pode exceder o público total)
* **Descrição das atividades no campus:** Texto longo, mínimo 5 caracteres (obrigatório)
* **Tema:** Seleção (opcional)
* **Programação ou lista de presença (PDF):** Upload de arquivo `.pdf` (opcional)

##### Formulário 4.2 — Estrangeiros Presentes nas IES
* **Nome completo:** Texto (obrigatório)
* **País de origem:** Seleção de países (obrigatório; deriva automaticamente região geográfica e indicador **BRICS**)
* **Identificador na IES:** Texto, ex.: matrícula, SIAPE ou passaporte (opcional)
* **Categoria:** Seleção (obrigatório) — *Opções:* `Docente`, `Pesquisador`, `Pós-graduando`, `Técnico`
* **Instituição da rede:** Seleção (obrigatório)
* **Programa (PPG):** Seleção (opcional; aplica-se a toda a IES se não informado)
* **Tipo de vínculo:** Seleção (obrigatório) — *Opções:* `Contratado no quadro`, `Pós-doutorado`, `Matriculado regular`, `Cooperação sem bolsa`, `Visitante convidado`, `Mobilidade formal (Dimensão 5)`, `Outro`
* **Veio por mobilidade formal (Dimensão 5):** Caixa de seleção (opcional; sincroniza automaticamente com o tipo de vínculo `Mobilidade formal`)
* **Data de início / Data de término:** Data (início obrigatório; término opcional)
* **Observação / Tema:** Texto longo / Seleção (opcionais)
* **Comprovante ou termo (PDF):** Upload de arquivo `.pdf` (opcional)

##### Formulário 4.3 — Programas e Ações de Acolhimento (IaH)
* **Título da ação ou programa:** Texto (obrigatório)
* **Eixo de acolhimento:** Seleção (obrigatório) — *Opções:* `Moradia (ALJ)`, `Auxílio (AUX)`, `Psicossocial (PSI)`, `Português (PLE)`, `Migração (VAM)`
* **Instituição da rede:** Seleção (obrigatório)
* **Data de início / Data de término:** Data (início obrigatório; término opcional)
* **Periodicidade:** Seleção (opcional) — *Opções:* `Contínua`, `Semestral`, `Anual`, `Pontual / Eventual`, `Outro`
* **Estrangeiros atendidos:** Número inteiro (opcional)
* **Unidade responsável:** Texto (opcional)
* **Países de origem:** Lista de países/textos (opcional)
* **Descrição / Tema:** Texto longo / Seleção (opcionais)
* **Regulamento ou comprovante (PDF):** Upload de arquivo `.pdf` (opcional)


#### 3.7.5. Dimensão 5 — Mobilidade Acadêmica Internacional

##### Formulário 5.1 — Diagnóstico da Linha de Base de Mobilidade (2017–2024)
* **Instituição (IES):** Seleção (obrigatório)
* **Sentido do Fluxo:** Seleção (obrigatório) — *Opções:* `IN — Entrada (estrangeiro no Brasil)`, `OUT — Saída (brasileiro ao exterior)`
* **País:** Texto/seleção com lista de países (obrigatório; continente e indicação **BRICS** preenchidos automaticamente)
* **Formato:** Seleção (obrigatório) — *Opções:* `Presencial`, `Virtual`, `Híbrido`
* **Modalidade / Quantidade de Bolsas:** Texto / Número inteiro agregado (obrigatórios)
* **Categoria do Beneficiário:** Seleção (opcional) — *Opções:* `Pós-graduando`, `Docente`, `Pesquisador`, `Gestor`, `Técnico`
* **Agência de Fomento:** Seleção (opcional) — *Opções:* `CAPES`, `FAP`, `Outras agências`, `Recursos próprios`
* **Vinculada a Acordo Formal? / Ano de Referência (2017–2024) / Tema Estratégico:** Booleano / Número / Seleção (opcionais)
* *Campos adicionais no catálogo completo:* Continente, Mantenedora da IES, País BRICS? e Documento Comprobatório (`.pdf`).

##### Formulário 5.2 — Chamada Interna de Mobilidade (Seleções Internas)
* **Número do edital / Título da chamada:** Texto (obrigatórios)
* **IES emissora:** Seleção (obrigatório)
* **Sentido do fluxo:** Seleção (obrigatório) — *Opções:* `Saída (OUT)`, `Entrada (IN)`, `Ambos`
* **Modalidades contempladas (CAPES-Global):** Seleção múltipla (obrigatório) — *Opções:* `Doutorado Sanduíche`, `Professor Visitante Júnior`, `Professor Visitante Sênior`, `Capacitação de Curta Duração`, `Professor Visitante no Brasil`, `Jovem Talento com Experiência no Exterior`, `Pós-Doutorado com Experiência no Exterior`, `Doutorado Sanduíche no Brasil`
* **Cotas / vagas:** Número inteiro (obrigatório)
* **Critérios de mérito / Critérios de inelegibilidade:** Texto longo (obrigatórios)
* **Conformidade Legal (Lei nº 15.124/2025):** Caixa de seleção (obrigatório) — *"Declaração de conformidade com a vedação à discriminação parental"*
* **Cronograma e Publicação:** Publicação (data), Resultado (data), Link do edital (URL), Edital publicado (`.pdf`), Meios de divulgação (lista de textos) — (opcionais)
* **Recursos Administrativos:** Prazo para recurso em dias (inteiro), Data limite (data), Recursos interpostos (inteiro), Resposta aos recursos (data), Decisão dos recursos (`.pdf`) — (opcionais)
* **Tema:** Seleção (opcional)

##### Formulário 5.3 — Afastamento / Concessão Ativa (Formulário Simplificado da Dimensão)
* **Nome do Beneficiário:** Texto (obrigatório)
* **Categoria do Beneficiário:** Seleção (obrigatório) — *Opções:* `Pós-Graduando (Mestrado/Doutorado)`, `Docente`, `Pesquisador`, `Gestor`, `Técnico Administrativo`
* **IES de Vínculo / PPG de Vínculo:** Seleção (IES obrigatório; PPG opcional)
* **Sentido do Fluxo:** Seleção (obrigatório) — *Opções:* `Saída (OUT)`, `Entrada (IN)`
* **Formato da Mobilidade:** Seleção (obrigatório) — *Opções:* `Presencial`, `Híbrido`, `Virtual`
* **Modalidade da Concessão:** Seleção filtrada pelo fluxo (obrigatório):
  * *Saída (OUT):* `Doutorado Sanduíche no Exterior` (4 a 9 meses), `Professor Visitante Sênior` (2 a 10 meses), `Professor Visitante Júnior` (2 a 10 meses), `Capacitação de Curta Duração` (15 a 90 dias)
  * *Entrada (IN):* `Professor Visitante no Brasil` (0,5 a 12 meses), `Jovem Talento no Brasil` (6 a 12 meses), `Pós-Doutorado no Brasil` (6 a 12 meses), `Doutorado Sanduíche no Brasil` (6 a 10 meses)
* **País de Destino / País de Origem:** Seleção de países (condicional: Destino obrigatório quando `OUT`; Origem obrigatório quando `IN`)
* **Vinculada a Acordo Formal?:** Seleção `Sim` / `Não` (opcional)
* **Duração (meses) / Duração (dias):** Número decimal passo 0,5 (condicional para modalidades em meses) / Número inteiro 15 a 90 (condicional para *Capacitação de Curta Duração*)
* **Data de Início / Data de Fim:** Data (Início obrigatório, deriva ano 2026–2030; Fim opcional)
* **Situação:** Seleção (obrigatório) — *Opções:* `Planejada`, `Concedida`, `Implementada`, `Em andamento`, `Suspensa (licença parental)`, `Concluída`, `Em interstício`, `Finalizada`, `Cancelada`, `Desistência`, `Rascunho`
* **Fonte de Recurso:** Seleção (obrigatório) — *Opções:* `CAPES`, `FAP`, `Contrapartida da IES`, `Financiamento Internacional`, `Outra fonte`
* **Tema Estratégico / Comprovante ou Portaria (PDF):** Seleção / Upload de `.pdf` (opcionais)

##### Formulário 5.4 — Bolsa de Mobilidade (Ficha Completa de Concessão e Execução)
*(Estende os campos do Formulário 5.3 com controles financeiros, normativos e de interstício)*
* **Vínculos e Rastreabilidade:** Projeto, ID/CPF do Beneficiário (protegido por *hash*), Edital Interno Vinculado, Acordo de Cooperação Vinculado, Origem do Registro (`Manual / Externo` ou `Sistema de Pedidos`) — (opcionais)
* **Geografia:** Continente (`África`, `América do Norte`, `América Latina e Caribe`, `Ásia`, `Europa`, `Oceania` — obrigatório) e indicador `País BRICS?` (opcional)
* **Fracionamento e Vigência Acumulada:** Qtd. Períodos de Fracionamento (1 a 3), Períodos do PVB Fracionado (lista), Quantidade de Dependentes, Duração Acumulada em meses (teto de 36 meses para renovações) — (opcionais)
* **Detalhamento Financeiro:** Valor da Mensalidade, Auxílio Deslocamento, Auxílio Instalação, Seguro-Saúde, flag `Cidade de Alto Custo?`, Adicional de Localidade, Moeda da Concessão, Taxa de Conversão (BRL) e Valor Total da Concessão (R$) — (opcionais)
* **Controle de Retorno e Interstício:** Data Prevista de Retorno (`Término + 60 dias`), Situação do Retorno ao Brasil (`No prazo`, `Vencido`, `Regularizado`), Data de Retorno ao Brasil, Início do Interstício e Fim do Interstício — (opcionais)
* **Licença Parental (Lei 15.124/2025):** Data da Suspensão (condicional), Data Prevista de Retomada e Motivo da Suspensão — (opcionais)
* **Declarações Normativas:** Declaração de Ausência de Parentesco (Decreto 7.203/2010 — booleano obrigatório) e Declaração de Não Acumulação de Bolsa (booleano obrigatório)

##### Formulário 5.5 — Missão de Trabalho Internacional
* **Identificação:** Título da Missão (texto obrigatório), Nome do Participante (texto obrigatório), Categoria (`Docente`, `Pesquisador`, `Técnico`, `Gestor` — opcional), Tipo de Missão (`Prospecção de parceria`, `Pesquisa de campo`, `Reunião de rede`, `Evento científico` — opcional)
* **Nível de Alocação (Exclusivo):** Seleção (obrigatório) — *Opções:* `Comitê Gestor / IES`, `Tema Estratégico`, `Projeto de Cooperação` (habilita o campo condicional correspondente: IES, Tema ou Projeto)
* **Fluxo e Localização:** Sentido (`OUT — Saída` ou `IN — Entrada` — obrigatório), País de Destino/Origem (condicional ao fluxo), Continente (opcional), Formato (`Presencial`, `Virtual`, `Híbrido` — opcional), Grupo do País Portaria 132/2016 (`A`, `B`, `C`, `D` — opcional)
* **Duração e Datas:** Duração em dias (`7` a `20` — inteiro obrigatório), Ano de Referência (obrigatório), Data de Início e Data de Fim (opcionais)
* **Detalhamento Financeiro e Diárias:** Fonte de Recurso (`CAPES`, `FAP`, `Contrapartida da IES`, `Internacional`, `Outra` — obrigatório), Moeda da Diária (`USD`, `EUR`, `GBP`, `CHF`, `CAD`, `AUD`, `JPY`, `BRL`), Taxa de Conversão (BCB/BB), Valor Unitário da Diária, Quantidade de Diárias (com regra de 0,5 no 1º e último dia), Diárias Equivalentes AUXPE, flag `Recebe Diária de Outra Fonte?`, Auxílio Deslocamento, Seguro Viagem, trava `Seguro Viagem Cortesia? (vedado)`, Valor Passagens (R$), Valor Diárias (R$), Valor Seguro Viagem (R$) e Valor Total (R$)
* **Governança e Conformidade:** Membro do Comitê Gestor, Vinculada a Acordo Formal?, Acordo Vinculado, Declaração de Ausência de Parentesco (Decreto 7.203/2010 — booleano obrigatório), Objetivos e Atividades da Missão, Origem do Registro
* **Documentos Comprobatórios (PDF):** Relatório / Comprovantes da Missão (`.pdf` opcional) e Portaria / Ato de Afastamento com Ônus CAPES (`.pdf` condicional)

#### 3.7.6. Dimensão 6 — Produção Intelectual Internacionalizada

##### Formulário 6.1 — Produção Intelectual em Colaboração Internacional
* **Vinculação:** IES de vínculo (seleção obrigatório), Programa de Pós-Graduação — PPG (seleção opcional), Tema estratégico da rede (seleção obrigatório), Fase do projeto (`Execução da vigência`, `Diagnóstico (2017–2024)` — obrigatório)
* **Tipologia e Classificação:**
  * **Tipo oficial (Manual 6.2.5):** Seleção (obrigatório) — *Opções:* `Bibliográfica`, `Técnica / tecnológica`, `Artístico-cultural`, `Trabalho de conclusão`
  * **Subtipo:** Seleção filtrada pelo tipo oficial (opcional):
    * *Bibliográfica:* `Artigo em periódico indexado`, `Capítulo de livro`, `Livro publicado`, `Trabalho completo em anais de evento`, `Outro`
    * *Técnica / tecnológica:* `Patente / Registro de PI`, `Software / Produto de computador`, `Produto tecnológico`, `Relatório técnico`, `Outro`
    * *Artístico-cultural:* `Curadoria`, `Exposição`, `Obra artística`, `Apresentação artística`, `Outro`
    * *Trabalho de conclusão:* `Dissertação`, `Tese`, `Outro`
  * **Categoria analítica:** Seleção (obrigatório) — *Opções:* `Científica`, `Tecnológica`, `Impacto na sociedade`, `Divulgação`
* **Identificação e Metadados:**
  * **DOI ou link de acesso:** Texto com botão de busca automática de metadados via API (opcional)
  * **Título da produção / Veículo, periódico ou órgão de registro:** Texto (obrigatórios)
  * **Ano de publicação:** Número inteiro, `2017` a `2031` (obrigatório)
  * **ISSN / ISBN / nº de registro:** Texto (opcional)
* **Critérios de Internacionalização (Validação Conjunta):**
  * **Publicado em veículo internacional?:** Booleano (obrigatório)
  * **País do veículo:** Texto com lista de países (condicional: exibido quando `Publicado em veículo internacional = Sim`)
  * **Países dos coautores estrangeiros:** Lista de países excluindo Brasil (opcional; compõe a regra de internacionalização junto com veículo internacional ou coautores)
  * **Coautores internacionais:** Texto longo com nomes, afiliações e países (condicional: obrigatório quando não publicado em veículo internacional)
* **Conformidade CAPES e Impacto:**
  * **Possui crédito obrigatório CAPES (Código 001)?:** Booleano (obrigatório)
  * **Texto do crédito CAPES (Código 001):** Texto longo (condicional: exibido quando `Crédito CAPES = Sim`)
  * **Destaque de impacto na sociedade:** Booleano com trava de **máximo 3 destaques por IES** (opcional)
  * **Campos complementares (opcionais na tela simplificada / obrigatórios no catálogo completo):** `Registrado no Lattes ou INPI?` (booleano), `Agências fomentadoras` (texto), `Descrição / resumo da produção` (texto longo), `Resultados obtidos ou esperados` (texto longo), `Impactos obtidos ou esperados` (texto longo)
  * **Comprovante em PDF:** Upload de arquivo `.pdf` (opcional)

##### Formulário 6.2 — Ativo de Propriedade Intelectual (PI)
* **Identificação e Registro:** Tipo (`Patente de invenção`, `Modelo de utilidade`, `Desenho industrial`, `Programa de computador`, `Cultivar`, `Topografia`, `Marca`), Título, Número de depósito, Data de depósito, Órgão, País, Projeto vinculado, Status (`Depositado`, `Concedido`, `Licenciado`, `Comercializado`) — (opcionais)
* **Conformidade e Comunicação CAPES (Cláusula de PI):** Vantagens auferidas (texto longo), Data de comunicação à CAPES (data), Data de comunicação do licenciamento (data), `Registrado no Lattes?` (booleano), `Possui Crédito / Apoio CAPES?` (booleano) — (opcionais)
* **Gestão Econômica e Vínculo:** IES, Tema Estratégico, Ano de Referência, Custo de Depósito (R$), Custo de Manutenção (R$), Fonte de Custeio, Participação dos Criadores (%), Norma Interna de Referência, Ganho Econômico (R$) — (opcionais)
* **Comprovante de Depósito / Registro (PDF):** Upload de arquivo `.pdf` (opcional)







---

## 4. Regras de Negócio e Dados

### 4.1. Regras de Negócio Críticas e Validações Automáticas (Fase de Execução)
Como as Redes já estão aprovadas, o motor de regras do Qaleph Global atua para prevenir glosas financeiras, inconsistências acadêmicas e descumprimento de prazos normativos da CAPES:

#### A. Elegibilidade e Restrições de Beneficiários e Coordenadores
1. **Vedação ao Nepotismo e Autoindicação (Anexo X):**
   * O sistema deve barrar a indicação de bolsistas ou contratação de serviços de pessoas físicas/jurídicas que possuam vínculo de cônjuge, companheiro ou parentesco (até 3º grau) com o coordenador do projeto ou equipe de seleção.
   * Coordenador de projeto não pode indicar a si próprio como beneficiário de bolsa no projeto que coordena (mesmo que deixe a coordenação).
2. **Limite de Coordenação de Projeto (Anexo X):** Um pesquisador não pode figurar simultaneamente como coordenador de mais de um Projeto de Cooperação no âmbito do mesmo programa.
3. **Regras Específicas por Perfil/Vínculo (FAQ e Anexo I):**
   * **Docentes Aposentados:** Elegíveis *apenas* como beneficiários de **missões de trabalho** (se integrarem formalmente o corpo docente de PPG da Rede). O sistema deve bloquear a indicação de aposentados para **bolsas de estudo** ou **coordenação de projeto**.
   * **Titulação de Professor Visitante (Exterior):** Validar data de doutoramento para enquadramento: **Júnior** (titulado há até 10 anos) vs. **Sênior** (titulado há mais de 10 anos).
   * **Vedação de Capacitação Linguística:** Na modalidade *Capacitação de Curta Duração*, bloquear cursos de idiomas.
4. **Não Acúmulo de Bolsas e Interstício (Anexo XI):**
   * Alertar/bloquear acúmulo com outra bolsa pública federal de mesmo nível.
   * Após o término de bolsa no exterior, calcular automaticamente o **período de interstício** obrigatório no Brasil (igual ao tempo de financiamento concedido, contado a partir da data de retorno, que deve ocorrer em até 60 dias após o fim da bolsa), impedindo nova saída incompatível.
5. **Elegibilidade de PPGs em Execução (FAQ / Alteração Edital):**
   * PPGs em desativação ou desativados são bloqueados.
   * PPGs com conceito "A" na proposta só podem receber fomento após comprovação de nota $\ge 3$ na Avaliação Quadrienal (2021–2024).

#### B. Regras de Duração, Fracionamento e Benefícios de Bolsas
1. **Limites de Vigência por Modalidade (Edital Item 13.3 e 13.4):**
   * *Doutorado Sanduíche (Exterior):* 4 a 9 meses.
   * *Professor Visitante Sênior / Júnior (Exterior):* 2 a 10 meses.
   * *Capacitação de Curta Duração (Exterior):* 15 dias a 3 meses.
   * *Professor Visitante no Brasil (Inbound):* Até 12 meses, podendo ser fracionado em **no máximo 3 períodos** dentro de 1 ano (auxílio deslocamento e instalação pagos **apenas uma vez**; mensalidades apenas nos meses de efetiva estadia; estadias $\le 15$ dias computam $0,5$ cota/mensalidade).
   * *Jovem Talento / Pós-Doutorado no Brasil (Inbound):* 6 a 12 meses, renováveis até o teto de 36 meses (respeitando a vigência da Rede).
   * *Doutorado Sanduíche no Brasil (Inbound):* 6 a 10 meses.
2. **Seguro-Saúde Obrigatório (Anexos XI e XII):**
   * Para bolsistas no exterior e estrangeiros no Brasil, exigir envio da apólice de seguro-saúde (com cobertura de repatriação funerária e acompanhamento familiar) em **até 30 dias** da chegada ao destino, gerando alerta de suspensão de pagamento em caso de atraso.

#### C. Regras Financeiras, Missões e Vedações de Custeio
1. **Bloqueio de Despesas Vedadas (Edital Item 13.5 e Manual AUXPE):** O sistema deve impedir o cadastro/aprovação de despesas nas seguintes categorias:
   * Despesas de capital (aquisição de bens permanentes) e obras/reformas;
   * Pró-labore, consultoria ou gratificação de palestra para pessoal com vínculo ativo com IES/IP participante;
   * Taxas acadêmicas/administrativas (*tuition fees*, *bench fees*), taxas de inscrição em eventos, anuidades ou assinaturas de periódicos;
   * Despesas rotineiras de manutenção institucional (expediente, água, luz, telefone, internet — classificadas como contrapartida obrigatória);
   * Capacitação linguística (cursos de idiomas);
   * Itens não técnicos de eventos (crachás, pastas, certificados, ornamentação, coquetéis, jantares, brindes) e atividades turísticas;
   * Remarcação de passagens, excesso de bagagem, taxas bancárias, multas ou juros.
2. **Regras de Missões de Trabalho (Edital Item 13.2 e Manual AUXPE):**
   * **Duração:** Entre 7 e 20 dias.
   * **Público:** Missões custeadas pelo recurso do Comitê Gestor são restritas exclusivamente a membros do Comitê Gestor e Comitê Administrativo.
   * **Cálculo de Diárias:** Aplicar automaticamente **meia diária (0,5)** no primeiro e no último dia de deslocamento da missão, respeitando o teto por grupo de país (Portaria 132/2016) ou Grupo B para estrangeiros no Brasil.
   * **Passagens:** Restritas à classe econômica e tarifa promocional.
3. **Equilíbrio e Saldo Orçamentário:**
   * Bloquear qualquer reserva ou lançamento financeiro superior ao saldo disponível na respectiva **Linha Orçamentária** ($\text{Saldo Disponível} = \text{Aprovado} - \text{Reservado} - \text{Executado}$).
   * Monitorar a **Distribuição Equitativa** (Item 14.5), alertando quando um Tema ou o Comitê Gestor não contemplar beneficiários de todas as IES/IP participantes da Rede.

#### D. Prazos Normativos de Governança e Prestação de Contas
1. **Marcos Obrigatórios da Rede (Edital Item 27.3):**
   * **Relatórios Anuais:** Término do 1º e 3º ano de execução.
   * **Avaliação Intermediária (2º ano):** Monitorar o atingimento mínimo de **80% das metas** do Plano de Ação (ou exigir justificativa fundamentada) como condição de continuidade.
   * **Avaliação Final:** Até **90 dias** após o encerramento da vigência da Rede (exigindo $\ge 80\%$ das metas ou justificativa).
2. **Prazos de Ocorrências e Alterações (Termos de Outorga):**
   * Viagens/afastamentos do bolsista fora do plano: solicitação com **antecedência mínima de 30 dias**.
   * Comunicação de caso fortuito, força maior ou interrupção: **até 30 dias** da ocorrência.
   * Comunicação de afastamento/impedimento de coordenador de projeto: **até 15 dias corridos**.
   * Retorno ao país de origem após o fim da bolsa: **até 60 dias**.

### 4.2. Ciclo de Vida e Máquina de Estados (Pedidos e Prestação de Contas)

#### A. Estados do Pedido (Indicação de Bolsa ou Solicitação de Custeio)
1. **`Rascunho`:** Iniciado pelo solicitante (Representante de PPG ou Coordenação de Tema), ainda editável e sem impacto no saldo orçamentário.
2. **`Aguardando Beneficiário` (apenas Bolsas):** Após a indicação pelo PPG, o sistema aguarda o bolsista preencher seus dados e anexar documentos. Ainda não bloqueia saldo.
3. **`Enviado / Em Análise`:** Submetido para avaliação do aprovador competente (Coordenação de Tema para bolsas; Comitê Administrativo para custeio).
4. **`Devolvido para Ajustes`:** O aprovador identifica pendência documental ou erro de enquadramento e retorna o pedido ao solicitante/beneficiário com parecer. **Não reserva saldo** até ser reenviado e aprovado.
5. **`Rejeitado`:** Pedido negado definitivamente por inelegibilidade ou falta de mérito. Fluxo encerrado sem impacto financeiro.
6. **`Aprovado / Em Vigência`:** Pedido validado. Neste momento:
   * O valor total estimado passa de **Disponível** para **Reservado/Empenhado** na Linha Orçamentária.
   * Inicia-se o monitoramento do cronograma (vigência da bolsa ou data da missão/ação).
7. **`Interrompido / Cancelado`:** Desistência, força maior ou cancelamento durante a vigência:
   * O sistema exige justificativa formal e registro de eventual devolução (GRU).
   * **Regra de Saldo:** O valor proporcional aos meses/diárias **não utilizados** é imediatamente estornado do status *Reservado* para *Saldo Disponível* na Linha Orçamentária.

#### B. Etapas de Prestação de Contas (Após Encerramento da Vigência)
Assim que a data final da bolsa ou ação é atingida, o registro entra automaticamente no ciclo de prestação de contas:
1. **`Pendente de Prestação de Contas`:** Dispara alertas automáticos ao Beneficiário ou Responsável pela Ação para envio de relatórios, bilhetes/cartões de embarque, notas fiscais e comprovantes.
2. **`Prestação de Contas em Análise`:** Documentação submetida e em conferência pelo Comitê Administrativo (e Coordenação de Tema, quanto ao mérito técnico).
3. **`Em Diligência / Pendência`:** Identificada glosa, falta de comprovante ou necessidade de devolução de saldo remanescente via GRU.
4. **`Concluído / Aprovado`:** Prestação de contas validada. **Regra de Saldo:** O valor efetivamente gasto é consolidado como **Executado**, e qualquer diferença não utilizada entre o valor *Reservado* e o *Executado* retorna automaticamente ao **Saldo Disponível** da Linha Orçamentária.



### 4.3. Histórico de Alterações e Trilha de Auditoria
O sistema manterá uma trilha de auditoria imutável (*audit log*) para garantir rastreabilidade administrativa, financeira e conformidade com a LGPD, registrando obrigatoriamente:
* **Mutações de Dados Críticos:** Criação, edição e exclusão lógica de registros financeiros (linhas orçamentárias, despesas, devoluções), indicações de bolsas, solicitações de custeio, cadastros de dimensões e alterações de permissões de usuários.
* **Transições de Status e Aprovações:** Histórico cronológico completo de mudanças na máquina de estados (quem enviou, devolveu, aprovou, interrompeu ou validou a prestação de contas), acompanhado de data/hora, perfil atuante e parecer/justificativa.
* **Rastreamento de Acesso a Dados Sensíveis (LGPD):** Registro de visualização e exportação de dados pessoais sensíveis ou bancários dos beneficiários.
* **Metadados de Auditoria:** Cada evento armazenará identificador do usuário, perfil ativo no momento da ação, timestamp (UTC), endereço IP, entidade afetada e valores anteriores/novos (*before/after*).

---

## 5. Arquitetura, Integrações e Requisitos Não Funcionais

### 5.1. Formato da Aplicação e Interface
* **Plataforma Web Responsiva:** Aplicação web acessível via navegadores modernos (Chrome, Firefox, Edge, Safari) com layout adaptável tanto para uso administrativo intensivo em **desktop** quanto para consultas e envios rápidos pelo beneficiário em **dispositivos móveis** (smartphones e tablets).

### 5.2. Arquitetura Técnica e Stack Tecnológica
O sistema será hospedado em **Máquina Virtual (VM) institucional da universidade**, utilizando conteinerização via **Docker & Docker Compose** com a seguinte topologia e stack:

[ Navegador / Cliente ]
         │
         ▼
┌──────────────────┐
│   Nginx Proxy    │ ───► Frontend estático (public/)
│   (Porta 80/443) │ ───► Arquivos de upload (/uploads/)
└────────┬─────────┘
         │ /api/*
         ▼
┌──────────────────┐      ┌─────────────────────────────┐
│  FastAPI (App)   │ ───► │  PostgreSQL 17              │
│  (Porta 8000)    │      │  - tabelas relacionais   │
└────────┬─────────┘      │  - Schema 100% tipado (SQL) │
         │                └─────────────────────────────┘
         ▼
┌──────────────────┐
│   APScheduler    │ ───► Coletores (OpenAlex, ORCID, PTAX, ROR, Sucupira, DOU, Dimensões)
└──────────────────┘

CamadaTecnologia / EspecificaçãoBackend & APIPython 3.12, FastAPI, Uvicorn, SQLAlchemy 2.0, Psycopg 3, AlembicAgendamento & ColetoresAPScheduler, Python (Requests, OpenPyXL, Pillow, NumPy)Banco de DadosPostgreSQL 17 (Alpine) — 87 tabelas relacionais com schema 100% tipadoServidor Web / ProxyNginx (Alpine) servindo assets estáticos, uploads protegidos e proxy reverso /api/*FrontendVanilla JS (MPA estática), HTML5, CSS3 (layout responsivo e folha A4 para relatórios) — sem build stepInfraestruturaDocker & Docker Compose em VM institucional


### 5.3. Integrações Externas e Coletores de Dados
* **Autenticação Federada:** Google OAuth 2.0 e Microsoft OAuth 2.0 (com suporte planejado para Gov.br em versão futura).
* **Coletores Automatizados (APScheduler):**
  * **OpenAlex e ORCID:** Coleta e atualização automatizada de produção intelectual internacionalizada e coautorias estrangeiras (Dimensão 6).
  * **ROR (Research Organization Registry):** Padronização e enriquecimento cadastral de instituições estrangeiras parceiras.
  * **PTAX (Banco Central do Brasil):** Atualização de cotações cambiais para conversão e referência de auxílios/diárias internacionais.
  * **Plataforma Sucupira (CAPES):** Sincronização de metadados, notas e situação de funcionamento dos Programas de Pós-Graduação (PPGs).
  * **DOU (Diário Oficial da União):** Monitoramento de portarias, extratos e publicações oficiais relacionadas ao Programa CAPES-Global.edu e à Rede.
* **Serviço de Mensageria:** Integração com servidor SMTP institucional/transacional para envio de notificações e alertas de prazos.


### 5.4. Volumetria, Escala e Arquitetura Multi-Rede
* **Modelo Multi-Tenant (Multi-Rede):** A arquitetura e o banco de dados são estruturados para operar de forma **multi-rede**, permitindo que múltiplas Redes aprovadas no Programa CAPES-Global.edu utilizem a plataforma simultaneamente com isolamento lógico de dados por Rede.
* **Dimensionamento Inicial (Fase 1 / Ano 1):**
  * **Escopo Ativo Inicial:** 1 Rede composta por **6 instituições participantes** (1 Coordenadora + 5 Associadas).
  * **Base de Usuários:** Aproximadamente **80 usuários cadastrados** (entre gestores, coordenadores de tema, representantes de PPGs e beneficiários), com baixa concorrência simultânea (picos estimados de 15 a 30 sessões ativas).
  * **Volume Histórico de Dados:** Carga histórica consolidada de **2017 até o momento atual (2026+)** abrangendo todas as 6 universidades da Rede (PPGs, publicações internacionais, acordos, mobilidade e linha de base das 7 dimensões), além dos registros operacionais e anexos documentais gerados ao longo da execução.


### 5.5. Requisitos Não Funcionais: Segurança, LGPD, Backup e Cronograma

#### Segurança e Conformidade com a LGPD
* **Proteção de Dados Pessoais e Sensíveis:** Armazenamento de identificadores pessoais (como CPF) protegido por *hash* criptográfico e controle estrito de acesso a dados bancários e documentais dos beneficiários.
* **Consentimento e Rastreabilidade:** Registro explícito do termo de consentimento LGPD no primeiro acesso/cadastro do beneficiário e log de auditoria para visualização ou exportação de dados pessoais sensíveis.
* **Segurança de Transporte e Sessão:** Comunicação cifrada via HTTPS/TLS no Nginx Proxy, autenticação delegada via provedores OAuth 2.0 confiáveis (Google/Microsoft) e controle de acesso baseado em perfil e escopo (RBAC/ABAC) validado em todas as rotas `/api/*`.
* **Proteção de Arquivos:** Upload de comprovantes e termos armazenados fora da raiz pública direta, servidos mediante verificação de permissão de acesso.

#### Política de Backup e Continuidade
* **Backup Automatizado em Nuvem (Google Drive):** Rotina agendada (via cron/APScheduler) para geração de *dumps* compactados e criptografados do banco **PostgreSQL 17** e sincronização incremental dos arquivos enviados (`/uploads/`), com envio automático para repositório institucional dedicado no **Google Drive**.
* **Retenção e Recuperação:** Manutenção de cópias diárias e semanais para garantir rápida restauração do ambiente Docker Compose na VM institucional em caso de falha.

#### Cronograma de Entrega (Marco MVP)
* **Entrega da Primeira Versão (MVP):** **07 de dezembro de 2026**, contemplando a infraestrutura base multi-rede, operação inicial da primeira Rede (6 IES e ~80 usuários), fluxo completo de indicação de bolsas e custeio dos temas, painéis das 7 dimensões e carga histórica (2017–2026).

#### 3.7.7. Dimensão 7 — Ações de Internacionalização com Setor Não Acadêmico

##### Formulário 7.1 — Parceria / Acordo Intersetorial
* **Vinculação:** IES da rede (seleção obrigatório), Tema estratégico (seleção obrigatório)
* **Entidade Parceira:**
  * **Nome da entidade parceira:** Texto (obrigatório)
  * **Classificação da entidade:** Seleção (obrigatório) — *Opções:* `Empresas e setor produtivo`, `Governo e órgãos públicos`, `Sociedade civil organizada`, `Polos de inovação e parques científicos`, `Polos de desenvolvimento`, `Terceiro setor e fundações`, `Instituições culturais`
  * **País da entidade:** Seleção de países (opcional; entidades sediadas fora do Brasil são marcadas automaticamente como internacionais)
  * **Parceria internacional?:** Booleano (opcional; sinaliza organismos internacionais atuando no Brasil, como UNESCO/ACNUR)
* **Escopo e Formalização:**
  * **Eixos de atuação (Dimensão 7):** Seleção múltipla (obrigatório) — *Opções:* `Ensino`, `Pesquisa`, `Extensão`, `Inovação`, `Liderança`, `Empreendedorismo`, `Economia criativa`, `Sustentabilidade econômica`, `Consciência social e ambiental`
  * **Situação da parceria:** Seleção (opcional) — *Opções:* `Ativa`, `Em prospecção`, `Encerrada`
  * **Instrumento de formalização:** Texto, ex.: ACT, Convênio, Protocolo de Intenções (opcional)
  * **Data de início / Data de término:** Data (opcionais)
  * **Justificativa / objeto:** Texto longo (obrigatório)
  * **Instrumento ou carta de apoio (PDF):** Upload de arquivo `.pdf` (opcional)

##### Formulário 7.2 — Produção de Impacto na Sociedade (Produções e Tecnologias de Impacto Social)
* **Vinculação:** IES participante (seleção obrigatório), Tema estratégico (seleção obrigatório), Parceria cadastrada (seleção vinculada às parcerias da Dimensão 7 — opcional), Entidade parceira em texto livre (opcional)
* **Identificação da Produção:**
  * **Tipo de produção:** Seleção (obrigatório) — *Opções:* `Patente / propriedade intelectual`, `Tecnologia social / técnica`, `Artigo aplicado`, `Software / solução digital`, `Relatório técnico`, `Política pública / norma técnica`, `Outro`
  * **Título da produção:** Texto (obrigatório)
  * **Ano:** Número inteiro, `2017` a `2031` (opcional)
  * **Autores / inventores:** Texto (opcional)
* **Evidência e Resultados:**
  * **Impacto gerado na sociedade / economia:** Texto longo (obrigatório)
  * **Comprovante / evidência (PDF):** Upload de arquivo `.pdf` (opcional)


  #### 3.7.8. Governança Executiva — Temas Estratégicos, Projetos e Planos de Ação

##### Formulário 8.1 — Ação do Plano de Ação
* **Identificação e Responsabilidade:**
  * **Tema Estratégico:** Seleção (obrigatório)
  * **Título da Ação:** Texto (obrigatório)
  * **IES Responsável:** Seleção (opcional)
  * **Tipo de Ação:** Seleção (opcional) — *Opções:* `Pesquisa`, `Projeto de pesquisa`, `Ensino`, `Extensão`, `Missão técnica`, `Workshop`, `Processo seletivo`, `Publicação`, `Edital interno`, `Outro`
  * **Instituição Estrangeira Parceira:** Texto (opcional)
  * **Redução de Assimetrias Regionais:** Booleano (opcional)
  * **Responsável pela Ação:** Texto com busca de membros da rede (opcional)
  * **E-mail do Responsável (Avisos):** E-mail com *autocomplete* de membros da rede (opcional; ativa notificações automáticas de prazos)
* **Cronograma, Execução e Orçamento:**
  * **Início / Término Previsto / Prazo (data-limite para cálculo de atraso):** Data (opcionais)
  * **Situação:** Seleção (opcional) — *Opções:* `Planejado`, `Em planejamento`, `Em andamento`, `Em execução`, `Concluído`, `Cancelado`
  * **Progresso (%):** Número de `0` a `100` (opcional)
  * **Orçamento Previsto (Agregado):** Valor monetário calculado automaticamente a partir das dotações em Orçamento (opcional)
  * **Justificativa de Não Execução:** Texto longo (condicional: obrigatório quando cancelada ou em andamento com progresso abaixo de 100%)
  * **Descrição da Ação:** Texto longo (opcional)
* **Alinhamento e Detalhamento Estratégico (Opcionais / Expansíveis):**
  * **Escopo Institucional e Temático:** `IES Participantes na Ação` (seleção múltipla), `ODS Vinculados` (seleção múltipla com os 17 ODS), `Políticas Nacionais (Anexo IV)` (seleção múltipla)
  * **Campos Textuais Expansíveis:** `Justificativa Estratégica`, `Objetivos e Metas Estratégicas`, `Ações Afirmativas, Redução de Assimetrias e Inclusão`, `Estratégias de Comunicação Externa`, `Mecanismos de Transferência de Conhecimento` (texto longo)
* **Indicadores, Marcos e Evidências:**
  * **Marco de Avaliação:** Seleção (opcional) — *Opções:* `Ano 1`, `Ano 2 — Avaliação Intermediária`, `Ano 3`, `Ano 5 — Avaliação Final`
  * **Metas e Valores Atingidos (2º e 5º Ano — principais; 1º e 3º Ano — grupo expansível):** Números (opcionais)
  * **Indicadores & Metas (detalhamento):** Lista estruturada de indicadores quantitativos e qualitativos (opcional)
  * **Evidência / Documento Comprobatório (PDF):** Upload de arquivo `.pdf` (opcional)

##### Formulário 8.2 — Tema Estratégico
* **Cadastro Principal:**
  * **Nome do tema:** Texto (obrigatório na criação/edição)
  * **Coordenador do tema:** Texto (opcional)
  * **IES participantes / ODS vinculados / Políticas nacionais (Anexo IV):** Seleção múltipla (opcionais)
  * **Objetivo do tema / Justificativa:** Texto longo (opcionais)
* **Conformidade e Governança do Tema (Catálogo Completo):**
  * **Identificação e Vínculo:** `Número do tema` (número), `CPF do Coordenador` (texto — obrigatório no cadastro completo), `Regime de Vínculo do Coordenador` (`Efetivo permanente`), `PPG de Vínculo do Coordenador` (texto), `Indicação pelo Comitê Gestor (ID da Reunião)` (texto), `Data de Titulação do Doutorado` (data), `Número do AUXPE do Tema` (texto), `Ano de Referência` (número), `Grandes áreas` (lista) — (opcionais)
  * **Declarações Normativas (Anexo X):** `Declaração de Ausência de Restrição no CADIN` (booleano), `Declaração de Adimplência CAPES` (booleano) — (opcionais)
  * **Documento Comprobatório (PDF):** Upload de arquivo `.pdf` (opcional)

##### Formulário 8.3 — Projeto da Rede
* **Dados Gerais e Coordenação:**
  * **Tema Estratégico / Título do Projeto:** Seleção / Texto (obrigatórios)
  * **IES Executora Principal / Coordenador do Projeto / Descrição e Objetivos / PPG Vinculado:** Seleção / Texto / Texto longo (opcionais)
  * **Status:** Seleção (opcional) — *Opções:* `Ativo`, `Concluído`, `Suspenso`
  * **CPF do Coordenador (Anexo X):** Texto (obrigatório)
  * **Qualificação e Vínculo:** `ID do Coordenador em Beneficiários` (texto), `Data de Titulação do Doutorado` (data), `Regime de Vínculo (Anexo X)` (`Efetivo permanente - quadro próprio`) — (opcionais)
* **Declarações Obrigatórias do Anexo X (Caixas de Seleção):**
  * `Declaração de Nacionalidade / Situação Regular no Brasil` (obrigatório)
  * `Declaração de Quitação Militar` (obrigatório)
  * `Declaração de Quitação Eleitoral` (obrigatório)
  * `Declaração de Ausência de Impedimento de Saída do País` (obrigatório)
  * `Declaração de Ausência de Restrição no CADIN` (obrigatório)
  * `Declaração de Adimplência junto à CAPES` (obrigatório)
  * `Declaração de Saúde Física e Mental` (obrigatório)
* **Vigência e Instrumento:**
  * **Início da Vigência / Fim da Vigência:** Data (opcionais)
  * **Número do AUXPE:** Texto (opcional)
  * **Termo / Projeto de Cooperação (PDF):** Upload de arquivo `.pdf` (opcional)



#### 3.7.9. Fluxos Operacionais e Financeiros (Bolsas, Custeio, Orçamento e Execução)

##### Formulário 9.1 — Linha Orçamentária
* **Nível de Alocação (Exclusivo):** Seleção (obrigatório) — *Opções:* `Comitê Gestor / IES`, `Tema Estratégico`, `Projeto de Cooperação` (habilita o campo condicional correspondente: IES, Tema ou Projeto)
* **Classificação Orçamentária:**
  * **Exercício Financeiro (Ano):** Número (obrigatório)
  * **Rubrica (Edital 13/2025):** Seleção (obrigatório) — *Opções:* `Missões de trabalho`, `Manutenção de projetos`, `Ações institucionais`, `Bolsas`
  * **Instrumento de Repasse:** Seleção (opcional) — *Opções:* `Descentralização orçamentária`, `Transferência voluntária`, `AUXPE`, `TED (SIMEC)`, `Convênio (Transfere.gov)`, `Outro`
  * **Fonte de Recurso / Nome da Fonte:** Seleção (`CAPES`, `FAP`, `Contrapartida da IES`, `Internacional`, `Outra`) / Texto (opcionais)
  * **Natureza da Despesa / Tipo de Recurso AUXPE-TED:** Seleção (`Custeio`, `Missões`, `Bolsas`) / Seleção (`Custeio AUXPE`, `Bolsas`, `TED / Convênio`) — (opcionais)
* **Saldos e Execução (R$):** `Solicitado`, `Aprovado`, `Empenhado / Reservado`, `Executado`, `Devolvido à CAPES` — Valores monetários (opcionais)
* **Governança e Remanejamento:**
  * `Coordenador Responsável` (texto), `Vedação Verificada (Edital 13/2025)` (booleano), `Permitir Remanejamento Orçamentário?` (booleano) — (opcionais)
  * `Nº da Autorização Prévia da CAPES` (texto — condicional: obrigatório quando remanejamento = `Sim`), `Data da Autorização Prévia` (data), `Ofício de Autorização Prévia (PDF)` e `Documento Comprobatório (PDF)` — (opcionais)

##### Formulário 9.2 — Cota de Bolsa
* **Parametrização da Cota:** `Ano` (número), `Modalidade` (texto/seleção), `Destino` (`Exterior`, `Brasil`), `Duração (meses)` (número), `Quantidade` (inteiro), `Valor unitário (R$)`, `Valor total (R$)`, `Valor original aprovado (R$)` — (opcionais)
* **Alocação:** `Instância de alocação` (`Comitê Gestor`, `Tema`, `Projeto`), `IES`, `Tema de alocação`, `Projeto de alocação` — (opcionais)

##### Formulário 9.3 — Pedido de Custeio / Auxílio (Solicitação de Recursos)
* **Enquadramento:** `Instituição` (seleção obrigatório), `Exercício` (seleção de ano obrigatório), `Tema estratégico` (seleção obrigatório), `Plano de ação` (seleção vinculada ao tema obrigatório)
* **Rubrica e Categoria:** `Rubrica de custeio` (`Missões de trabalho`, `Manutenção de projetos`, `Ações institucionais` — obrigatório), `Categoria de custeio` (seleção filtrada pela rubrica — obrigatório)
* **Memória de Cálculo do Edital (Campos Condicionais):**
  * *Missões / Deslocamento:* Estado e Município ou País de destino, Data de ida, Data de volta, Pessoas nesta missão, Passagem por pessoa (R$), Câmbio do dia (PTAX/BCB)
  * *Auxílio/Bolsa em Pedido:* Início previsto, Tempo/meses de bolsa, Mensalidade (US$/mês), Região do destino, flag `Campus em cidade de alto custo?` (adicional de localidade)
* **Detalhamento e Valor:** `Descrição específica do item / serviço` (texto longo obrigatório), `Valor total solicitado (R$)` (valor monetário obrigatório)
* **Beneficiário / Prestador Pessoa Física (Condicional; obrigatório em missões):**
  * Flag `Envolve beneficiário ou prestador pessoa física nominal?` (caixa de seleção)
  * `Nome completo do viajante / beneficiário`, `CPF ou passaporte`, `E-mail institucional / Google do beneficiário`, `Vínculo com a instituição`
* **Anexos e Observações:** Uploads dinâmicos exigidos por rubrica/categoria (`.pdf` ou imagem, até 10 MB) e `Observações` (texto longo opcional)

##### Formulário 9.4 — Indicação de Bolsa (Fluxo de Pedidos)
* **Vínculo e Seleção:**
  * `IES proponente` (obrigatório), `Tema estratégico` (obrigatório), `Projeto vinculado` (opcional), `PPG vinculado` (opcional)
  * `Janela` (`1ª janela`, `2ª janela` — obrigatório), `Situação na seleção` (`Aprovado`, `Cadastro reserva` — obrigatório)
* **Modalidade e Vigência:**
  * `Localidade da bolsa` (`Bolsa no Exterior (OUT)`, `Bolsa no Brasil (IN)` — obrigatório)
  * `Modalidade da bolsa` (seleção filtrada pelo fluxo — obrigatório), `Vigência (meses ou dias)` (seleção conforme modalidade — obrigatório), `País de destino / origem` (obrigatório), `Ano de referência` (`2026` a `2030` — opcional), `Início previsto` e `Término previsto` (datas opcionais)
* **Dados Mínimos do Beneficiário:**
  * `Nome completo do bolsista`, `CPF ou passaporte`, `E-mail institucional / Google do bolsista` — (obrigatórios no cadastro inicial)
  * `Categoria` (`Pós-graduando`, `Docente`, `Pesquisador`, `Técnico`), `Currículo Lattes ou ORCID`, `Justificativa acadêmica da indicação` — (opcionais)
* **Documentos Comprobatórios (Opcionais na indicação, `.pdf` ou imagem):**
  * *Exterior (OUT):* Plano de Trabalho no Exterior, Carta de Aceite da Instituição Parceira, Comprovante de Apólice de Seguro-Saúde com Repatriação, Autorização de Afastamento Assinada pelo Dirigente, Termo de Outorga e Aceite de Bolsa (Anexo XI)
  * *Brasil (IN):* Plano de Atividades no Brasil, Termo de Outorga e Aceite para Estrangeiro/Visitante (Anexo XII), Cópia do Passaporte e Visto de Entrada

##### Formulário 9.5 — Repasse Financeiro
* **Dados Principais (Modal Rápido / Obrigatórios):**
  * `Valor do repasse (R$)` (valor monetário obrigatório), `Data do repasse (crédito em conta)` (data obrigatório no modal rápido)
  * `Instrumento` (`AUXPE`, `TED`, `TED (SIMEC)`, `Convênio`, `Convênio (Transfere.gov)`, `Descentralização Orçamentária`, `Outro` — obrigatório no modal rápido)
  * `IES destinatária` (seleção opcional; aplica-se ao Comitê Gestor/todas se em branco), `Tema estratégico` (opcional), `Nº do instrumento / AUXPE` (opcional)
* **Cadastro Completo de Repasse (Campos Adicionais):**
  * `Exercício / Ano` (número obrigatório), `Número do processo` (texto), `Projeto vinculado` (texto), `Fonte de recurso` (`CAPES`, `FAP`, `Contrapartida da IES`, `Internacional`, `Outra`)
  * `Situação`: `Em preenchimento`, `Em análise`, `Em diligência`, `Inadimplente`, `Aprovado`, `Aprovado com ressalva`, `Concluído`, `Cobrança administrativa`, `Em cadastramento`, `Em execução`, `RCO em análise`, `Arquivado`
  * **Execução Bancária e Prazos:** `Valor Bruto (R$)`, `Valor Líquido (R$)`, `Número da Ordem Bancária`, `Início da Vigência`, `Fim da Vigência`, `Prazo de Prestação de Contas`, `Habilitação para Uso no Exterior até`, `Cronograma de Desembolso por Exercício` (lista de parcelas) e `Termo / Extrato AUXPE (PDF)`

##### Formulário 9.6 — Despesa (Execução Financeira)
* **Vinculação e Conformidade:** `Repasse / Termo Vinculado` (seleção obrigatório), `Data da despesa` (data opcional), `Declaração de ausência de parentesco` (booleano obrigatório)
* **Meio de Pagamento (Cartão BB / AUXPE — obrigatório):**
  * *Opções:* `Cartão BB Pesquisa/CAPES — Função Crédito`, `Saque em TAA BB (limite R$ 1.000,00)`, `Saque em Rede Visa Plus no Exterior`, `Boleto / GRU em TAA BB (limite R$ 20.000,00)`, `Boleto / GRU no Caixa BB`, `TED em TAA BB (limite R$ 20.000,00)`
* **Favorecido e Comprovante:** `Número do comprovante` (texto obrigatório), `Nome / Razão Social do Favorecido` (texto obrigatório), `Tipo de Documento` (`CPF`, `CNPJ` — obrigatório), `CPF / CNPJ do Favorecido` (texto obrigatório)
* **Classificação e Valor:**
  * `Tipo de despesa` (`Custeio`, `Devolução` — obrigatório), `Rubrica` (`Missões de trabalho`, `Manutenção de projetos`, `Ações institucionais` — opcional)
  * `Subrubrica Oficial (Manual AUXPE)` (seleção obrigatório: serviço PJ, serviço PF, material gráfico, eventos e missões — passagens, diárias e seguro-saúde)
  * `Justificativa da Necessidade` (texto longo — condicional: exigido para subrubricas que requerem justificativa)
  * `Projeto` (opcional), `Valor (R$)` (valor monetário obrigatório), `Exercício (Ano)` (opcional)
* **Checklist das Vedações (Manual AUXPE / Edital 13.5 — obrigatório):**
  * Confirmação múltipla obrigatória verificando os **22 itens vedados** (despesas de capital, obras, pró-labore, taxas acadêmicas/inscrição, manutenção rotineira, cursos de idiomas, itens não técnicos/festivos de eventos, bolsas, taxas/multas, nepotismo e remarcação/bagagem)
* **Nota Fiscal / Comprovante (PDF):** Upload de arquivo `.pdf` (opcional)

##### Formulário 9.7 — Contrapartida Institucional
* **IES participante / Exercício / Descrição / Status:** Seleção IES (obrigatório), Número Exercício (obrigatório), Texto longo Descrição (obrigatório), Seleção Status (`Ofertada`, `Em execução`, `Cumprida`, `Não cumprida` — obrigatório)
* **Compromisso (seleção obrigatório):**
  * `I — Atividades letivas sobre temas internacionais`
  * `II — Páginas dos PPGs em outros idiomas`
  * `III — Treinamento e capacitação da equipe`
  * `IV — Acolhimento a visitantes estrangeiros`
  * `V — Compartilhamento de capacitação linguística`
  * `VI — Manutenção institucional`
  * `VII — Assinaturas e anuidades`
  * `VIII — Locação de equipamentos rotineiros`
* **Complementos (Opcionais):** `Valor estimado (R$)`, `Tema estratégico`, `Responsável`, `Comprovação` (texto) e `Comprovante (PDF)`

##### Formulário 9.8 — Adesão / Aporte de FAP
* **Dados Principais:**
  * `FAP (Sigla / Nome)` (texto obrigatório no modal rápido), `IES Beneficiária` (seleção obrigatório), `Exercício (Ano)` (`2026` a `2030` — obrigatório)
  * `Itens fomentados` (seleção múltipla/texto opcional): `Mobilidade nacional`, `Seminários internos da rede`, `Bolsas de apoio administrativo`, `Outros`
  * `Valor estimado (R$)` (obrigatório no modal rápido), `Valor repassado (R$)` (opcional), `Valor executado (R$)` (opcional)
  * `Status` (`Vigente`, `Em negociação`, `Encerrado` — obrigatório no modal rápido)
* **Formalização no Cadastro Completo (Opcionais):** `Tema Estratégico`, `Número do Acordo de Cooperação Técnica (ACT)`, datas (`Assinatura`, `Início da Vigência`, `Fim da Vigência`) e uploads `.pdf` (`Termo do ACT Assinado`, `Plano de Trabalho da FAP`, `Carta de Anuência / Termo FAP`)

#### 3.7.10. Estruturação da Rede, Instrumentos Jurídicos e Gestão de Membros

##### Formulário 10.1 — Vigência da Rede (Edital)
* **Início:** Mês/Ano no formato `MM/AAAA` (obrigatório)
* **Fim:** Mês/Ano no formato `MM/AAAA` (obrigatório)

##### Formulário 10.2 — Instituição da Rede (IES)
* **Cadastro Rápido na Estrutura:**
  * **Instituição (Sigla):** Seleção (obrigatório)
  * **Papel na rede:** Seleção (obrigatório) — *Opções:* `Associada`, `Coordenadora`
* **Ficha Completa da Instituição (Edição Institucional):**
  * **Identificação e Localização:** `Sigla da IES` (seleção obrigatório), `Nome Completo da IES` (texto), `CNPJ` (texto), `Natureza Jurídica` (`Pública Federal`, `Pública Estadual`, `Pública Municipal`, `Privada sem fins lucrativos`, `IP Pública`, `IP Privada sem fins lucrativos`), `UF da Sede` (seleção de UF), `Município da Sede` (texto), `Região Geográfica` (`Norte`, `Nordeste`, `Centro-Oeste`, `Sudeste`, `Sul`), `Endereço da Sede` (texto), `Dirigente Máximo` (texto) — (opcionais)
  * **Situação e Vínculos:** `Papel na rede` (`Coordenadora`, `Associada`), `Status` (`Rascunho`, `Enviado`, `Validado`), `Data de envio` (data), `Outras iniciativas` (texto), `Períodos apurados` (lista), `Programas institucionais e temas dos PPGs` (listas vinculadas) — (opcionais)

##### Formulário 10.3 — Tema Estratégico (Cadastro Rápido na Estrutura)
* **Nome do tema:** Texto (obrigatório)
* **Coordenador do tema:** Texto (opcional)
* *(A edição completa aciona o **Formulário 8.2 — Tema Estratégico**, com objetivos, justificativa, IES participantes, ODS, políticas nacionais, CPF/vínculo/titulação do coordenador, declarações e AUXPE.)*

##### Formulário 10.4 — Vincular PPG ao Tema
* **IES:** Seleção das instituições da rede (obrigatório)
* **Tema:** Seleção dos temas cadastrados (obrigatório)
* **Código Sucupira:** Texto (obrigatório)
* **Nome do programa:** Texto (obrigatório)
* **Nota CAPES:** Seleção (obrigatório) — *Opções:* `3`, `4`, `5`, `6`, `7`

##### Formulário 10.5 — Rateio Orçamentário (Orçamento da Rede)
* Aciona diretamente o **Formulário 9.1 — Linha Orçamentária** (alocação entre Comitê Gestor / IES, Tema Estratégico ou Projeto de Cooperação, exercício, rubrica, instrumento de repasse, valores, verificação de vedações e remanejamento).

##### Formulário 10.6 — Termo de Adesão / Outorga
* **Termo (Tipo):** Seleção (obrigatório) — *Opções:* `Da coordenadora — Anexo VIII`, `De associada — Anexo IX` *(no cadastro completo inclui também termos de outorga do comitê gestor, projetos, bolsistas e repasse institucional)*
* **Instituição associada (Parte):** Seleção (opcional/condicional conforme o tipo)
* **Data de assinatura:** Data (obrigatório; marco base para cálculo automático dos prazos da rede)
* **PDF assinado:** Upload de arquivo `.pdf` (obrigatório)

##### Formulário 10.7 — Reuniões, Atas e Checkpoints (Visão de Estrutura)
* **Tipo de Reunião / Checkpoint:** Seleção (opcional) — *Opções:* `Ordinária`, `Extraordinária`, `Checkpoint semestral`, `Checkpoint trimestral de tema`, `Comitê de Internacionalização`
* **Período de Referência / Tema Estratégico:** Texto / Seleção (opcionais)
* **Instância:** Seleção (opcional) — *Opções:* `Comitê Gestor`, `Comitê Administrativo`, `Coordenação de Tema`, `Assembleia da Rede`, `Outra`
* **Data da reunião:** Data (obrigatório)
* **Envio à CAPES:** Data (opcional)
* **Pauta / Deliberações:** Texto longo (opcionais)
* **Link da gravação:** URL (opcional)
* **PDF da ata assinada / Comprovantes complementares (lista de presença, slides, painel):** Upload de arquivos (opcionais)

##### Formulário 10.8 — Cadastro e Edição de Membro da Rede (Governança e Comitês)
* **E-mail institucional:** E-mail (obrigatório)
* **Instituição (IES):** Seleção (obrigatório conforme a função)
* **Função na rede:** Seleção (obrigatório) — *Opções:* `Comitê Gestor · Pró-reitoria`, `Comitê Gestor · Relações internacionais`, `Comitê Administrativo`, `Coordenação de tema`, `Representante de programa`, `Responsável pelo plano de ação`, `Beneficiário`
* **Tema:** Seleção (condicional: exibido quando função = `Coordenação de tema`)
* **PPG:** Seleção com busca (condicional: exibido para funções vinculadas a programa)
* **Documento de designação (tipo):** Seleção na edição (opcional) — *Opções:* `Ata`, `Portaria`, `Ofício`, `Enviar depois` *(gera alerta/prazo de 3 dias para Comitês e Coordenação de Tema)*
* **Arquivo do documento de designação:** Upload de `.pdf` ou imagem, até 10 MB (condicional ao tipo de documento escolhido)

##### Formulário 10.9 — Encerramento de Mandato / Vínculo de Membro
* **Data de término:** Data (obrigatório)
* **Motivo do encerramento:** Texto (obrigatório)


### 3.8. Especificação de Painéis e Dashboards (Outputs, KPIs e Visualizações)

#### 3.8.1. Painel de Governança e Compromisso Institucional (Dimensão 1)

##### 1. Filtros do Painel
Barra retrátil de filtros com exibição de *chips* dos filtros ativos e botão para limpar seleção:
* **IES da Rede:** `Todas as IES (com contagem)` ou uma instituição específica da rede.
* **Ano de referência:** `Ano mais recente de cada IES` (padrão) ou um ano específico extraído dos registros de Infraestrutura e Comunicação.
* **Situação do PEI:** `Todas`, `Publicado e integrado ao PDI`, `Publicado (aguardando integração ao PDI)`, `Em elaboração` ou `Não possui`.

##### 2. Roteiro Inicial (Onboarding Guiado)
Exibido quando a base de Governança ainda não possui marcos, itens do plano de governança, riscos, ações de comunicação nem membros de comitê cadastrados, apresentando barra de progresso em 4 etapas:
1. **Infraestrutura das IES:** `X de Y` IES registradas.
2. **Comitê Gestor:** Membros ativos vs. meta paritária de `1 Pró-Reitor` e `1 responsável de RI` por IES.
3. **Prazos da CAPES:** Ação para geração automática dos marcos obrigatórios a partir da data de assinatura do Termo de Outorga.
4. **Plano de Governança:** `X de 7` itens preenchidos.

##### 3. Cards de KPI, Gráficos e Matrizes de Monitoramento
* **A. Pendências com o Edital:**
  * *Indicador:* Contagem total de pendências abertas no cabeçalho.
  * *Visualização:* Lista priorizada (`Crítico / Atrasado / Urgente / Sem comprovante` antes de `Pendente / Risco / Reunião`) com botão de ação direta para correção: marcos CAPES vencidos, rejeitados ou com prazo $\le 30$ dias; Comitê Gestor sem membros ou sem paridade por IES; itens em branco no Plano de Governança; IES sem PEI enviado; riscos críticos abertos (Probabilidade Alta $\times$ Impacto Alto não mitigados); ações de comunicação com link público fora do ar; reuniões realizadas sem comprovante anexado e reuniões agendadas para os próximos 15 dias.
* **B. Prazos CAPES do Projeto (Linha do Tempo):**
  * *KPI:* `X de Y` marcos entregues.
  * *Gráfico:* Linha do tempo horizontal com marcador de `Hoje`, marcações anuais e pontos codificados por status (`entregue`, `atrasado/rejeitado`, `urgente <= 30 dias`, `pendente`) cobrindo Ata Inicial de 60 dias, Relatório Ano 1, Avaliação Intermediária, Relatório Ano 3, Avaliação Final, Indicadores de Evolução e Prestações de Contas.
* **C. Pessoas da Rede:**
  * *KPI:* `N` pessoas com acesso ativo.
  * *Controles e Visualização:* Campo de busca (nome, IES, cargo ou e-mail), *chips* de filtro rápido por papel (`Todos`, `Comitê Gestor`, `Comitê Administrativo`, `Coordenação de Tema`, `Representante de Programa`, `Responsável pelo Plano de Ação`, `Beneficiário`) e lista nominal expansível com iniciais, instituição, cargo/papel, e-mail e cópia rápida de e-mail.
* **D. Plano de Governança:**
  * *KPI e Gráfico:* `X de 7` itens preenchidos acompanhado de barra de progresso percentual.
  * *Checklist por Grupo:* Instâncias e recursos (Organograma deliberativo; Distribuição equitativa; Contrapartidas), Estratégias transversais (Inclusão e assimetrias; Comunicação; Gestão de riscos) e Formalização (Plano assinado em PDF).
* **E. Infraestrutura das IES (Matriz Comparativa):**
  * *KPIs:* `X de Y` com unidade de RI $\cdot$ `Z` com centro de idiomas.
  * *Matriz por IES (com ano de referência):* Marcadores visuais (`Possui`, `Parcial`, `Não possui`, `Sem registro`) para Estrutura (Unidade de RI e Centro de idiomas), os **10 Recursos de internacionalização**, Total de recursos (`X/10`), Compartilhamento entre IES (`cede X · recebe Y`) e badge colorido de Status do PEI.
* **F. Riscos (Matriz Probabilidade $\times$ Impacto):**
  * *KPIs:* Total de riscos mapeados, mitigados, em monitoramento e sem classificação.
  * *Gráfico e Destaque:* Matriz $3 \times 3$ de Probabilidade (`Baixa`, `Média`, `Alta`) $\times$ Impacto (`Baixo`, `Médio`, `Alto`) com contagem por quadrante, escala visual de severidade e card automático destacando o risco aberto de maior severidade (`Crítico` ou `Alto`) e seu prazo de mitigação.
* **G. Comunicação e Divulgação (Gráfico por Idioma):**
  * *KPI e Badges:* `N` ações registradas, badge `X de Y citam a CAPES` e alerta de links fora do ar.
  * *Gráfico:* Barras horizontais por idioma (`Português`, `Inglês`, `Espanhol`, `Outro`) com quantitativo por barra.

##### 4. Registros em Abas (Tabelas Detalhadas)
Conjunto de **8 abas** na base do painel (filtradas pelos seletores globais), com contador por aba e ações de inclusão, edição e exportação: `PEI`, `Infraestrutura`, `Compartilhamento`, `Plano de Governança (X/7)`, `Riscos`, `Comunicação`, `Marcos CAPES` e `Reuniões e Checkpoints`.


#### 3.8.2. Painel de Cooperação e Visibilidade Internacional (Dimensão 2)

##### 1. Filtros do Painel
Barra retrátil com *chips* removíveis dos filtros ativos e botão para limpar tudo:
* **Instituição (IES):** `Todas as IES` ou uma instituição participante da rede.
* **Período (Ano):** `Todos` ou um ano específico de início.
* **Status:** `Todos os status`, `Vigente` ou `Encerrado`.
* **Tema Estratégico:** `Todos os temas` ou um tema com contagem de registros.
* **Filtros cruzados interativos** (ativados ao clicar no mapa ou nos gráficos): `País`, `Continente`, `Bloco Econômico` (`União Europeia`, `BRICS`, `Mercosul`) e `Instrumento`.

##### 2. Roteiro Inicial (Onboarding Guiado)
Quando não há nenhum registro nas frentes da dimensão, o painel apresenta um roteiro em 5 etapas com botões diretos de cadastro:
1. Acordos, convênios e cotutelas
2. Bancas com participação internacional
3. Projetos de cooperação internacional
4. Redes e consórcios internacionais
5. Eventos no exterior e visibilidade

##### 3. Cards de KPI, Mapas e Gráficos
* **A. Síntese de Parcerias e Grau de Formalização (Topo):**
  * *KPIs principais:* Total de Parcerias no recorte, quantidade de países, quantidade de IES participantes e quantidade de parcerias com países **BRICS**.
  * *Gráfico:* Barra empilhada proporcional distribuindo o grau de formalização em 4 grupos: `Formais` (acordo/convênio formal, cotutela/dupla titulação e memorando de entendimento — detalhados por quantidade), `Projetos financiados`, `Colaborações sem acordo` e `Em prospecção`.
* **B. Situação da Rede (Pendências e Cobertura):**
  * *KPI:* Contador total de pendências (avaliado sempre sobre a base completa).
  * *Alertas interativos com ação direta:* Quantidade e percentual de parcerias sem acordo formal; parcerias sem documento anexado e registros sem ano de início; cotutelas sem PPG ou quantidade de discentes informados; frentes da dimensão sem registro; cobertura institucional (`X de Y IES` com parcerias / lista das IES sem parcerias) e detalhamento de parcerias **BRICS** por país.
* **C. Mapa-Múndi Interativo — Onde estão os parceiros:**
  * Alternância entre 3 modos de visualização:
    1. *Países:* Mapa coroplético mundial com legenda por faixas (`1`, `2`, `3–4`, `5+`) e clique para filtrar/aproximar um país (com botão de retorno ao mapa-múndi).
    2. *Continentes:* Barra de *pills* clicáveis com contagem por continente (`América Latina/Caribe`, `América do Norte`, `Europa`, `Ásia`, `África`, `Oceania`).
    3. *Blocos:* Barra de *pills* clicáveis com contagem por bloco econômico (`União Europeia`, `BRICS`, `Mercosul`).
* **D. Gráfico de Barras Horizontais — Principais países:**
  * Ranking dos 10 principais países parceiros (clicáveis para filtrar o painel), indicador de total de países (`de N`) e rodapé consolidando totais por continente.
* **E. Matriz Comparativa — Parcerias por IES e grau de formalização:**
  * Tabela com barra empilhada por instituição (clicável para filtrar) exibindo composição proporcional e colunas de contagem (`Formais`, `Projetos`, `Colaborações`, `Prospecção`, `Total` e linha consolidada da Rede).
  * *Observações automáticas no rodapé:* Destaca instituições sem parceria formal ou com alta proporção de colaborações sem acordo.
* **F. Gráfico Combinado (Barras Empilhadas + Linha) — Parcerias por ano de início:**
  * *Condição de exibição:* Quando ao menos 50% dos acordos possuem ano de início informado.
  * *Gráfico e Interatividade:* Barras verticais empilhadas por IES ao longo dos anos sobrepostas por linha de tendência com o total anual da rede. Clique no ano filtra o painel; legenda clicável por IES (clique simples oculta/exibe; duplo clique isola) e nota de cobertura (`X de Y acordos com ano de início informado`).
* **G. Painel — Programas conjuntos · cotutela e dupla titulação:**
  * *Modo consolidado:* 3 cards de KPI (`Discentes Beneficiados`, `PPGs Envolvidos`, `Total de Programas`) e gráfico de barras segmentadas por IES comparando `Cotutela` vs. `Dupla Titulação` (clicável para filtrar por IES).
  * *Modo extraído de acordos:* Tabela nominal (`Parceiro`, `País`, `IES`, `Tipo`, `PPG`, `Discentes`) com botão direto para completar/editar o registro.
* **H. Painel — Projetos Conjuntos & Redes Internacionais:**
  * *KPIs:* Total de projetos e total de redes (ativas e BRICS).
  * *Gráfico:* Barras horizontais comparando `Projetos — Fomento Nacional`, `Projetos — Fomento Internacional`, `Projetos — Fomento Misto (Ambos)` e `Redes & Consórcios Internacionais`.
* **I. Painel — Bancas & Visibilidade Internacional:**
  * *KPIs:* Total de bancas (`Doutorado` e `Mestrado`), eventos no exterior e outros marcos.
  * *Gráfico:* Barras horizontais comparando `Bancas de Doutorado com Estrangeiro`, `Bancas de Mestrado com Estrangeiro`, `Eventos Organizados no Exterior` e `Prêmios, Cátedras & Comitês Editoriais`.
* **J. Card — Ainda sem registro:**
  * Exibe cartões para frentes faltantes entre as 5 frentes da dimensão com atalho direto para cadastro.

##### 4. Registros em Abas (Tabelas Detalhadas)
Conjunto de **5 abas** na base do painel com filtro aplicado, modal de detalhes e ações de cadastro, edição e exclusão: `Acordos e convênios internacionais`, `Bancas com Participação Internacional`, `Projetos de Cooperação Internacional`, `Redes e Consórcios Internacionais` e `Eventos no Exterior e Visibilidade Internacional`.




---

## Apêndice A — Glossário e Conceitos do Edital CAPES-Global.edu

### A.1. Estrutura e Governança da Rede
* **Redes Institucionais de Internacionalização:** Conjunto formado por no mínimo 4 e no máximo 6 IES ou IP, localizadas em diferentes regiões do país, com atuação colaborativa em temas estratégicos definidos no âmbito do Programa CAPES-Global.edu.
* **IES/IP Coordenadora:** Instituição responsável pela coordenação da Rede. Deve possuir reconhecido prestígio científico, trajetória consolidada de internacionalização, capacidade técnica/institucional e, no mínimo, um PPG com nota 5, 6 ou 7 com expertise nos temas estratégicos.
* **IES/IP Associada:** Instituição componente da Rede participante da execução das atividades, com PPG recomendado pela CAPES (nota mínima 3) e atuação em pelo menos um dos temas estratégicos.
* **Instituições de Educação Superior (IES):** Instituições públicas ou privadas brasileiras que oferecem PPGs *stricto sensu* recomendados pela CAPES e reconhecidos pelo MEC.
* **Instituições de Pesquisa Brasileiras (IP):** Instituições públicas ou privadas de caráter científico e tecnológico com PPGs *stricto sensu* recomendados pela CAPES e reconhecidos pelo MEC.
* **PPG (Programa de Pós-Graduação):** Programa *stricto sensu* recomendado pela CAPES, reconhecido pelo CNE/MEC e homologado pelo MEC (notas baseadas na Avaliação Quadrienal 2017–2020).
* **PPG em Rede:** Programa *stricto sensu* associativo oferecido por 2 ou mais instituições (brasileiras ou estrangeiras). Para comprovação de requisitos na composição da Rede, considera-se apenas a instituição representante na Plataforma Sucupira; para vinculação a temas estratégicos, todas as instituições participantes podem incluí-lo.
* **Setores Não Acadêmicos:** Organizações fora do ambiente acadêmico (empresas, governos, órgãos públicos, sociedade civil, polos de inovação, instituições culturais) que colaboram com a Rede para ampliar o impacto social, econômico e tecnológico.
* **Comitê Gestor:** Instância de governança formada obrigatoriamente por 1 Pró-Reitor de Pesquisa e Pós-Graduação (ou equivalente) e 1 responsável pelo setor de Relações Internacionais de cada IES/IP da Rede.
* **Comitê Administrativo:** Instância indicada pelo Comitê Gestor, composta por representantes das pró-reitorias de pesquisa/pós-graduação e de relações internacionais, responsável pelo apoio operacional (editais, gestão de bolsas, etc.).
* **Proponentes:** Pró-reitores(as) de pesquisa e pós-graduação (ou equivalentes) das instituições participantes, responsáveis pela apresentação da proposta e gestão do projeto junto à CAPES.
* **Coordenação de Tema Estratégico:** Responsável pela condução e integração das ações de um tema específico da Rede, indicado pelo Comitê Gestor e vinculado à IES Coordenadora ou Associada.
* **Coordenador de Projeto de Pesquisa em Cooperação Internacional:** Responsável pelas atividades de ensino, pesquisa, extensão e formação de um projeto específico vinculado a um tema estratégico, indicado pela Coordenação de Tema.

### A.2. Planejamento, Execução e Instrumentos Formais
* **Tema Estratégico:** Área temática transversal de atuação da Rede, alinhada às políticas públicas de prioridades nacionais e/ou aos ODS, devendo contar obrigatoriamente com a participação da IES Coordenadora e de pelo menos uma IES Associada, integrando ensino, pesquisa, extensão e inovação.
* **Objetivo do Tema Estratégico:** Resultado proposto no âmbito de cada tema estratégico visando à qualificação institucional, acadêmica e científica.
* **Plano de Ação:** Conjunto de ações da Rede por tema estratégico, contendo metas, prazos, indicadores e atividades vinculadas aos objetivos da proposta.
* **Plano de Governança:** Estrutura organizacional e de gestão da Rede, definindo responsabilidades, instâncias decisórias e mecanismos de monitoramento, transparência, controle e comunicação.
* **Planos Estratégicos de Internacionalização:** Documento institucional articulado ao Plano de Desenvolvimento Institucional (PDI) que define metas e estratégias de internacionalização da IES/IP.
* **Diagnóstico:** Levantamento e análise das condições institucionais de internacionalização das IES/IP participantes para identificar pontos fortes, desafios e oportunidades.
* **Termo de Adesão:** Documento formal assinado pelas instituições coordenadora e associadas manifestando compromisso com as diretrizes do Programa e a proposta da Rede.
* **Termo de Outorga:** Instrumento jurídico firmado entre a CAPES e os beneficiários das instituições participantes que formaliza a concessão de bolsas ou custeio.
* **Implementação:** Etapa de início da execução das ações da Rede, condicionada à assinatura do Termo de Outorga e ao envio da ata da primeira reunião do Comitê Gestor.
* **Prestação de Contas:** Processo de comprovação da correta aplicação dos recursos recebidos mediante envio de documentos técnicos e financeiros exigidos pela CAPES.

### A.3. Perfis de Participantes (Público-Alvo)
* **Docentes e Pesquisadores:** Profissionais com vínculo empregatício com IES/IP brasileira em PPG participante da Rede, atuantes em ensino, pesquisa, extensão e/ou gestão acadêmica. *Exceção:* profissionais aposentados podem participar como beneficiários de missões de trabalho, desde que integrem formalmente o corpo docente do PPG participante.
* **Pós-graduandos:** Discentes regularmente matriculados em curso de doutorado vinculado a PPG relacionado na proposta de Rede aprovada.
* **Técnicos:** Profissionais com vínculo administrativo ou técnico com as instituições da Rede, atuantes em atividades de suporte à pós-graduação e à internacionalização.

### A.4. Modalidades de Bolsas e Missões
* **Capacitação de Curta Duração:** Bolsa para treinamentos e cursos técnicos, científicos ou pedagógicos voltados ao aprimoramento profissional (exceto capacitação linguística), destinada a pós-graduandos, docentes, pesquisadores e técnicos vinculados à proposta.
* **Doutorado Sanduíche:** Bolsa para pós-graduandos vinculados a IES/IP brasileira realizarem estágios de curta duração no exterior durante o doutorado (*outbound*).
* **Doutorado Sanduíche no Brasil:** Apoio a pós-graduandos de doutorado residentes no exterior e vinculados a IES estrangeira para estágio em PPG brasileiro (*inbound*).
* **Jovem Talento:** Bolsa para atração de jovens pesquisadores doutores residentes no exterior (brasileiros ou estrangeiros), com produção científica internacional relevante, para atividades no Brasil (*inbound*).
* **Pós-Doutorado com Experiência no Exterior:** Bolsa voltada à atração de doutores residentes no exterior com experiência internacional (brasileiros ou estrangeiros) para atividades acadêmicas no Brasil (*inbound*).
* **Professor Visitante Júnior:** Bolsa para professores doutores brasileiros titulados há até 10 anos, com vínculo empregatício formal na IES/IP participante e vinculados a PPG da Rede.
* **Professor Visitante Sênior:** Bolsa para professores doutores brasileiros com ampla experiência acadêmica, titulados há mais de 10 anos, com vínculo empregatício formal na IES/IP participante e vinculados a PPG da Rede.
* **Professor Visitante no Brasil:** Bolsa para atração de docentes ou pesquisadores doutores residentes e vinculados a instituições no exterior, com reconhecida trajetória acadêmica, para atuação em instituições brasileiras (*inbound*).
* **Missões de Trabalho Internacionais:** Deslocamentos ao exterior realizados por integrantes da Rede para celebração de parcerias, visitas técnicas/de projetos ou apresentação de resultados em eventos científicos.

### A.5. Recursos Financeiros e Rubricas
* **Recursos de Custeio para Ações Institucionais:** Valores destinados à realização de seminários, simpósios, encontros temáticos e missões internacionais no âmbito da Rede. Repassados à IES Coordenadora e Associadas via instrumento específico de caráter institucional.
* **Recursos de Custeio para Ações Vinculadas aos Temas e Projetos de Pesquisa:** Valores destinados à execução das atividades de pesquisa vinculadas aos temas da Rede, repassados via Auxílio ao Pesquisador.
* **Recursos para Manutenção de Projetos de Pesquisa em Cooperação Internacional:** Valores destinados à manutenção e execução das atividades dos projetos de pesquisa da Rede, repassados via Auxílio ao Pesquisador.
* **Despesas de Capital:** Gastos com aquisição de bens permanentes ou obras — **expressamente vedados** neste Programa.

### A.6. Diretrizes Transversais e Referências
* **Assimetrias do País:** Desigualdades no desenvolvimento regional observadas no Brasil que o programa busca mitigar.
* **Distribuição Equitativa:** Princípio que orienta a alocação justa e proporcional de recursos, oportunidades e ações entre as instituições da Rede, respeitando suas especificidades e necessidades.
* **Regiões do País:** As cinco grandes regiões geográficas do Brasil segundo o IBGE (Norte, Nordeste, Centro-Oeste, Sudeste e Sul).
* **Objetivos do Desenvolvimento Sustentável (ODS):** Os 17 objetivos interdependentes da Agenda 2030 da ONU (`https://brasil.un.org/pt-br/sdgs`).
* **Políticas Públicas Voltadas às Prioridades Brasileiras:** Planos, programas ou diretrizes do Governo Federal que definem áreas estratégicas para o desenvolvimento nacional (conforme Anexo III do Edital).
