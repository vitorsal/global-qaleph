# Especificação de Requisitos — Qaleph Global

## 1. Visão Geral do Sistema

### 1.1. Identificação e Objetivo Central
O **Qaleph Global** é a plataforma de gestão e monitoramento de ações e indicadores de internacionalização, com foco inicial no atendimento ao **Edital CAPES-Global.edu**. Suas funcionalidades estruturam-se em três eixos centrais:

1. **Evolução das 7 Dimensões:** Monitorar o avanço da maturidade institucional e a redução de assimetrias entre as instituições da Rede.

2. **Cumprimento de Metas:** Acompanhar o Plano de Ação, os prazos normativos e o atingimento do limiar mínimo de execução exigido nas avaliações da CAPES.

3. **Execução Financeira:** Gerir o fluxo ponta a ponta de indicação de bolsas, pedidos de custeio a prestação de contas.

### 1.2. Problemas Resolvidos
O sistema substitui processos manuais e descentralizados na gestão do Edital CAPES-Global.edu, eliminando:

* **Controle por planilhas:** Substituição do monitoramento fragmentado em arquivos locais.

* **Fluxo informal de documentos:** Centralização das entregas na plataforma, eliminando envios por e-mail ou WhatsApp.

* **Ausência de alertas:** Automatização de notificações preventivas para prazos, entregas e etapas críticas.

* **Dispersão de dados:** Consolidação de informações espalhadas em múltiplos sistemas e canais.

* **Baixa transparência:** Rastreabilidade do andamento de ações, recursos e processos para todos os envolvidos.

### 1.3. Partes Interessadas
* **Pró-Reitorias (Pós-Graduação / Relações Internacionais):** Acompanham o panorama institucional de internacionalização e o desempenho dos programas vinculados.

* **Programas de Pós-Graduação (PPGs):** Monitoram a execução orçamentária e as ações de mobilidade de seus docentes, discentes e técnicos.

* **Beneficiários:** Utilizam um canal único para complementar o cadastro, enviar comprovantes e consultar sua situação no edital.

### 1.4. Critérios de Sucesso
A implantação será considerada bem-sucedida quando o sistema operar de forma integrada nos três eixos:

1. **Monitoramento das 7 Dimensões:** Painéis consolidados em tempo real refletem a evolução institucional, os fluxos de mobilidade (*inbound* e *outbound*) e a produção científica internacional da Rede.

2. **Controle de Metas e Prazos:** O Plano de Ação e o calendário normativo da CAPES são rastreados automaticamente, alertando prazos críticos e o atingimento mínimo de 80% das metas nas avaliações intermediária e final.

3. **Fluxo Financeiro e Orçamentário Ponta a Ponta:** Indicações de bolsas e pedidos de custeio percorrem todo o ciclo (solicitação, complementação pelo beneficiário, aprovação e reserva automática de saldo), com registro de despesas e saldos atualizados sem planilhas paralelas.

4. **Automação de Alertas e Relatórios:** Notificações preventivas chegam no prazo aos destinatários e os relatórios institucionais e de prestação de contas (PDF, XLSX e CSV) são gerados diretamente pela plataforma.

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
7. **Beneficiário:** Participante contemplado com bolsa ou auxílio nas modalidades do Programa — incluindo Pós-graduandos (mestrado e doutorado, mantida a exigência de doutorado apenas nas modalidades *Doutorado Sanduíche*), Docentes e Pesquisadores (inclusive aposentados formalmente vinculados ao PPG, em missões de trabalho), Técnicos administrativos/técnicos vinculados à pós-graduação e Pesquisadores/Doutores residentes no exterior (modalidades *inbound*). Acessa a plataforma para complementar cadastro, enviar documentos comprobatórios e consultar sua situação.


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
| **Comitê Administrativo** | Toda a Rede | Operacionaliza editais e bolsas; **aprova os pedidos de custeio dos Temas e Projetos** (item 3.3 B), os **gastos vinculados ao Comitê Gestor** e as **indicações de bolsas de cotas alocadas no Comitê Gestor** (item 3.3 A.4); confere documentos e gera relatórios. |
| **Coordenação de Tema Estratégico** | Seu Tema Estratégico | Visualiza saldos, ações e gastos do seu tema; **aprova indicações de bolsas e ações** vinculadas ao tema; indica coordenadores de projeto. |
| **Representante de Programa (PPG)** | Seu PPG / IES | Visualiza orçamento e ações do seu programa; **realiza indicações de bolsistas e pedidos de custeio**. |
| **Coordenador de Projeto / Ação** | Seu Projeto / Ação | Gerencia atividades e recursos de custeio/auxílio da sua ação; **solicita recursos de custeio** nas rubricas `Manutenção de projetos` e `Missões de trabalho` temáticas (**Formulário 9.3**, item 3.3 B), restrito ao saldo do seu Projeto; acompanha saldos e submete a prestação de contas (**Formulários 9.10 e 9.11**). *Quando a Rede ainda não possuir Projetos de Cooperação cadastrados no exercício, o perfil **não é habilitado** e sua permissão operacional permanece **unificada sob a Coordenação de Tema Estratégico**, que solicita diretamente no saldo do Tema.* |
| **Beneficiário** | Próprio Cadastro | Após receber aviso de indicação, **cadastra/complementa seus dados pessoais**, anexa documentos comprobatórios e acompanha seu status. |

#### Regras de Acumulação de Perfis, Segregação de Funções e Privacidade (LGPD)
* **Acumulação de Perfis e Escopos (Multi-Papel):** Um mesmo usuário pode deter múltiplos vínculos simultâneos na Rede (ex.: docente que atua como *Representante de Programa (PPG)* e *Coordenação de Tema Estratégico*, ou *Pró-Reitor* no Comitê Gestor que também atua como *Coordenador de Projeto*, conforme Edital item 17.6). O sistema aplica a **união aditiva de permissões** vinculada ao escopo de cada papel (com seletor rápido de contexto ativo no cabeçalho), preservando **travas obrigatórias de segregação de funções (conflito de interesses)**: nenhum usuário pode aprovar indicação de bolsa ou pedido de custeio em que figure como solicitante, beneficiário ou parente até 3º grau, nem atuar como avaliador em seleção interna na qual concorra (Edital item 17.6 e Anexo X).
* **Mascaramento de Dados Pessoais e Sensíveis nas Visões Abertas:** Embora os painéis consolidados das 7 dimensões sejam visíveis a todos os perfis autenticados da Rede (`Regra Geral de Visibilidade`), as tabelas nominais das abas operacionais (`Estrangeiros`, `Afastamentos e bolsas`, `Missões de trabalho`) **ocultam ou mascaram** identificadores pessoais (`CPF`, `Passaporte`), dados bancários, endereço, telefone, e-mail pessoal e atributos sensíveis (`gênero`, `raça/cor`, `PcD`, `faixa socioeconômica`) para usuários fora do escopo direto de gestão daquele registro. Tais informações permanecem acessíveis exclusivamente ao próprio titular (`Beneficiário`), às instâncias centrais da Rede (`Comitê Gestor`, `Comitê Administrativo`, `Administrador`) e, no limite necessário à conferência documental, ao gestor responsável pelo respectivo PPG, Tema ou Projeto, com registro obrigatório na trilha de auditoria (`Seção 4.3`).


---

---

## 3. Escopo Funcional e Fluxos Principais

### 3.1. Funcionalidades Essenciais (Core / MVP)

#### Eixo 1 — Evolução das 7 Dimensões da Internacionalização
1. **Registro e Monitoramento das 7 Dimensões:** Formulários estruturados para coleta contínua de dados institucionais, acadêmicos e de impacto (D1 a D7), acompanhando o nível de maturidade e a redução de assimetrias entre as IES da Rede.
2. **Carga e Enriquecimento de Dados:** Importação assistida via planilhas padronizadas (`CSV`/`XLSX`) para linha de base (`2017–2024`), PPGs e produções, além de consulta sob demanda por DOI/OpenAlex e cotação cambial automática (API PTAX/BCB).
3. **Painéis Comparativos das Dimensões:** Dashboards em grade fixa de 4 cards por dimensão, com filtros cruzados e comparação direta entre as instituições participantes.

#### Eixo 2 — Cumprimento de Metas, Prazos e Governança
4. **Estruturação da Rede e Comitês:** Cadastro de IES participantes, vinculação de PPGs aos Temas Estratégicos (com travas de elegibilidade e IDH-M), controle de composição paritária dos Comitês Gestor e Administrativo e gestão de mandatos.
5. **Gestão de Temas, Projetos e Planos de Ação:** Acompanhamento de metas anuais e marcos de avaliação, monitorando automaticamente o limiar mínimo de **80% de execução** na Avaliação Intermediária (2º ano) e Final (5º ano).
6. **Régua de Prazos e Motor de Notificações:** Calendário normativo contado a partir do Termo de Outorga e disparo automatizado de alertas por e-mail e no painel (designações, seguro-saúde em 30 dias, retorno em 60 dias, interstício, relatórios e vencimentos).

#### Eixo 3 — Execução Financeira, Bolsas e Prestação de Contas
7. **Orçamento e Rateio Plurianual:** Controle de linhas orçamentárias por exercício, rubrica e instância de alocação (Comitê Gestor, Tema ou Projeto), com travas contra remanejamento entre exercícios e acompanhamento de contrapartidas institucionais e aportes de FAPs.
8. **Ciclo Ponta a Ponta de Bolsas e Missões:** Parametrização de janelas de seleção, indicação de bolsistas, cadastro complementar bilíngue (`PT-BR`/`EN`) pelo beneficiário, aprovação por alçada, reserva automática de saldo, controle de interstício e gestão de ocorrências (afastamentos e desistências).
9. **Pedidos de Custeio, Repasses e Despesas:** Fluxo de solicitação e aprovação de custeio, registro de repasses (`AUXPE`/`TED`/`Convênio`), lançamento de despesas com validação automática de vedações do edital e limites operacionais do Cartão BB Pesquisa/CAPES.
10. **Prestação de Contas, GRU e Relatórios:** Submissão e análise de prestações de contas individuais e institucionais, registro de devoluções via GRU com estorno/abatimento de saldo, trilha de auditoria LGPD e exportação consolidada em **PDF, XLSX e CSV**.

### 3.2. Estrutura das Sete Dimensões da Internacionalização
O sistema organiza o monitoramento da Rede nas sete dimensões oficiais do Programa:

1. **Dimensão 1 — Governança e Compromisso Institucional:** Políticas e planos estratégicos articulados ao PDI, regulamentos internos, infraestrutura física, equipes de relações internacionais e alocação de recursos institucionais.
2. **Dimensão 2 — Cooperação e Visibilidade Internacional:** Acordos formais, projetos conjuntos, redes internacionais, bancas com membros estrangeiros e participação em eventos internacionais.
3. **Dimensão 3 — Internacionalização do Currículo (IoC):** Disciplinas e cursos em língua estrangeira, ensino de português para estrangeiros, matrizes curriculares globais e práticas interculturais.
4. **Dimensão 4 — Internacionalização em Casa (IaH):** Atividades no campus sem mobilidade de saída (seminários, congressos, conferências, aulas magnas, colóquios) e ações de acolhimento a estrangeiros.
5. **Dimensão 5 — Mobilidade Acadêmica Internacional:** Circulação de pós-graduandos, docentes, pesquisadores, gestores e técnicos nos fluxos *inbound* (entrada) e *outbound* (saída), nas modalidades presencial e virtual.
6. **Dimensão 6 — Produção Intelectual Internacionalizada:** Publicações bibliográficas, técnicas/tecnológicas e artístico-culturais em veículos internacionais ou em coautoria com pesquisadores estrangeiros.
7. **Dimensão 7 — Ações de Internacionalização com Setor Não Acadêmico:** Parcerias com empresas, governos, sociedade civil, polos de inovação e instituições culturais voltadas a ensino, pesquisa, extensão, inovação, empreendedorismo, economia criativa e sustentabilidade.


### 3.3. Fluxos Operacionais Principais

#### A. Estruturação Inicial da Rede (Primeiros Passos)
1. **Vigência, IES e Termos:** O **Administrador** registra a vigência (`2026–2031`), as IES participantes (`Coordenadora` e `Associadas`) e os Termos de Adesão e Outorga — disparando automaticamente o calendário de prazos da CAPES.
2. **Governança e Membros:** Cadastro dos integrantes do Comitê Gestor, Comitê Administrativo, Coordenações de Tema e Representantes de PPG, com envio automático de convite de acesso (OAuth).
3. **Temas, PPGs e Plano de Ação:** Criação dos Temas Estratégicos, vinculação dos PPGs elegíveis (com trava para nota mínima e sinalização de IDH-M) e definição das ações, metas (2º e 5º ano) e prazos.
4. **Orçamento e Cotas:** Lançamento das linhas orçamentárias por exercício, rubrica e instância (Comitê Gestor, Tema ou Projeto), distribuição das cotas de bolsas e abertura das janelas de indicação (`1ª` e `2ª janela`).

#### B. Indicação e Acompanhamento de Bolsas
1. **Pré-indicação:** O **Representante de PPG** seleciona a modalidade, a janela ativa, a instância da cota (`Comitê Gestor`, `Tema Estratégico` ou `Projeto` — Edital, item 13.6) e indica o beneficiário.
2. **Notificação:** O sistema envia e-mail automático ao **Beneficiário** com link de acesso e prazo de preenchimento.
3. **Complementação:** O **Beneficiário** autentica-se (Google/Microsoft OAuth), preenche dados pessoais/acadêmicos, informa a vigência e anexa os documentos exigidos.
4. **Análise e Aprovação:** Cotas alocadas em **Tema** ou **Projeto** são avaliadas pela **Coordenação de Tema Estratégico**; cotas do **Comitê Gestor** são analisadas pelo **Comitê Administrativo** (com deliberação do Comitê Gestor quando exigida). O aprovador valida o pedido ou solicita ajustes.
5. **Reserva e Vigência:** Com a aprovação, o sistema reserva automaticamente o saldo na instância correspondente e inicia o monitoramento de vigência, retorno (60 dias) e interstício (`OUT`).

#### C. Pedidos de Custeio e Execução Financeira
1. **Solicitação:** A **Coordenação de Tema**, o **Coordenador de Projeto** (restrito ao saldo do seu Projeto, nas rubricas `Manutenção de projetos` e `Missões de trabalho`) ou o **Representante de PPG** (restrito ao seu programa e vinculado a um tema) cadastra o pedido com ação, justificativa, rubrica (vedadas despesas de capital) e valor estimado. **Origem do saldo:** se o Tema selecionado possuir orçamento descentralizado em Projetos de Cooperação (**Formulário 9.1**, nível `Projeto de Cooperação`), o campo `Projeto vinculado` é exibido e exigido, e o pedido debita a linha do Projeto; caso contrário, o pedido consome diretamente o saldo da linha do **Tema Estratégico** vinculado ao Plano de Ação.
2. **Aprovação e Reserva:** O **Comitê Administrativo** verifica a conformidade administrativa e orçamentária; aprovado o pedido, o sistema bloqueia o saldo na linha orçamentária do tema.
3. **Repasses e Despesas:** O gestor registra os repasses (`AUXPE`, `TED` ou `Convênio`) e lança as despesas executadas, com validação automática das vedações do edital e dos limites operacionais do Cartão BB Pesquisa/CAPES.
4. **Prestação de Contas e GRU:** Encerrada a bolsa, missão ou ação, o responsável envia o relatório e os comprovantes finais. Saldos reservados não utilizados retornam ao saldo livre; valores já desembolsados e restituídos via **GRU** são abatidos sem recompor o saldo disponível.

#### D. Monitoramento das Dimensões e Avaliações CAPES
1. **Alimentação das 7 Dimensões:** Gestores e representantes registram continuamente os indicadores de D1 a D7 via formulários, importação assistida (`CSV`/`XLSX`) ou consulta sob demanda por DOI/OpenAlex.
2. **Acompanhamento de Metas:** O sistema consolida a evolução comparativa entre as IES e verifica o cumprimento do limiar mínimo de **80% das metas** do Plano de Ação para a Avaliação Intermediária (2º ano) e Final (5º ano).
3. **Entregas Formais:** Com base na régua de prazos e na prontidão dos dados, o Comitê Gestor e o Comitê Administrativo emitem e registram o envio dos relatórios anuais, avaliações e prestações de contas à CAPES[cite: 3].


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
7. **Coletores Assíncronos Contínuos de Bases Externas (`DOU`, `Sucupira`, `ORCID` e `ROR` em lote):** No MVP (`07/12/2026`), a plataforma entrega a **consulta sob demanda por DOI/OpenAlex** no cadastro de produções (`Formulário 6.1`), a **consulta à API PTAX do Banco Central** (com *fallback* manual) e a **importação assistida via planilhas padronizadas (`CSV` / `XLSX`)** para carga histórica (`2017–2024`), PPGs e produções. Rotinas agendadas de varredura automática do **Diário Oficial da União (`DOU`)**, sincronização contínua com a **Plataforma Sucupira**, **ORCID** e enriquecimento em lote via **ROR** ficam planejadas para a Fase 2 (Pós-MVP).


### 3.7. Especificação de Formulários (Inputs e Validações de Tela)

#### 3.7.1. Dimensão 1 — Governança e Compromisso Institucional

##### Formulário 1.1 — Planos Estratégicos de Internacionalização (PEI / PDI)
* **IES da rede:** Seleção (obrigatório)
* **Status de aprovação:** Seleção (obrigatório; obrigatório estar publicado/enviado desde a inscrição para a **IES Coordenadora** conforme Alteração SEI nº 2685287, e acompanhado como documento complementar / meta de vigência nas **IES Associadas** conforme Edital item 7.2, III) — *Opções:* `Publicado e integrado ao PDI`, `Publicado (aguardando integração ao PDI)`, `Em elaboração`, `Não possui`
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
* **Ano de referência:** Seleção/número, `2025` a `2031` (obrigatório — cobrindo os 5 anos da vigência até 2031)
* **Unidade de RI no organograma da IES:** Seleção (obrigatório) — *Opções:* `Sim`, `Em inclusão`, `Não`
* **Centro de capacitação linguística:** Seleção (obrigatório) — *Opções:* `Próprio`, `Parceria externa`, `Não`
* **Flag de ausência:** Caixa de seleção (opcional) — *"A instituição não possui recursos e infraestrutura disponíveis para internacionalização"*
* **Recursos e infraestrutura disponíveis:** Seleção múltipla (opcional; desabilitado se a flag acima estiver marcada) — *Opções:* `Escritório de Internacionalização`, `Laboratório de línguas`, `Centro de apoio a estrangeiros`, `COIL`, `Plataformas e ferramentas para intercâmbio`, `Repositórios e acesso a bases internacionais`, `Programas de mobilidade internacional`, `Programas de apoio a delegações internacionais`, `Atividades de imersão cultural`, `Materiais de boas-vindas e instrucionais para estrangeiros`
* **Documentos comprobatórios (PDF):** Upload de `.pdf` (opcionais) — Organograma/ato de criação da unidade; Ato/termo do centro linguístico; Regulamento/comprovação dos recursos
* **Descrição dos recursos e infraestrutura:** Texto longo (opcional)
* **Quantitativo de PPGs por nota (3, 4, 5, 6 e 7):** Número inteiro (opcional)
* **Observações:** Texto longo (opcional)

##### Formulário 1.3 — Compartilhamento de Infraestrutura entre IES (Edital 7.1, II)
* **IES Cedente / IES Beneficiária:** Seleção (obrigatórios)
* **Tema Estratégico:** Seleção (opcional)
* **Tipo de Infraestrutura:** Seleção (obrigatório) — *Opções:* `Laboratório de pesquisa`, `Escritório de RI`, `Centro de idiomas`, `Plataforma COIL`, `Repositório de dados`, `Acolhimento a estrangeiros`
* **Qtd. Beneficiários / Ano de Referência:** Número inteiro / Número de ano (opcionais)
* **Descrição do Uso Compartilhado:** Texto longo (opcional)
* **Documento / Evidência (PDF):** Upload de arquivo `.pdf` (opcional)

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
* **Cita a CAPES:** Booleano (obrigatório — conformidade com a cláusula de divulgação institucional do **Anexo VIII, Cláusula 2.3, X**, exigindo o texto padrão *"O(a) presente [tipo da ação, trabalho ou resultado divulgado] foi realizado com financiamento da Coordenação de Aperfeiçoamento de Pessoal de Nível Superior – Brasil (CAPES), no âmbito do Programa CAPES-Global.Edu, processo nº [número do processo]"*, distinto do Código de Financiamento 001 usado em produções científicas)
* **Número do processo / Texto da citação CAPES:** Texto (condicional: exibido quando `Cita a CAPES = Sim`, opcional para conferência)
* **Link da publicação / PDF da publicação:** URL / Upload (opcionais)
* **Status do Link:** Seleção (**condicional: exibido apenas quando `Link da publicação` estiver preenchido**; padrão `Ativo`) — *Opções:* `Ativo`, `Fora do Ar`, `Não verificado`
  * *Marcação manual:* editável pelos perfis de **comunicação/gestão** (`Comitê Administrativo`, `Comitê Gestor`, `Administrador do Sistema` e o autor do registro), permitindo sinalizar indisponibilidade constatada ou reativar o link antes da próxima verificação automática.
  * *Atualização automática:* sobrescrito pela rotina periódica de verificação de disponibilidade de URLs descrita na **Seção 5.3**, que alimenta os alertas dos **Cards 1 e 4** de **3.8.1**.
  * *Campos derivados (somente leitura):* `Última verificação` (data/hora), `Código HTTP da última verificação`, `Falhas consecutivas` e `Origem do status` (`Verificação automática` ou `Marcação manual` — a marcação manual prevalece por **7 dias**, após o que volta a ser regida pela verificação automática).
* **Autor ou setor / Resumo:** Texto / Texto longo (opcionais)
* **Destacar no portal da rede:** Caixa de seleção (opcional)

##### Formulário 1.7 — Marcos de Governança & Entregas CAPES
* **Tipo de Marco:** Seleção (obrigatório) — *Opções:* `Ata inicial (60 dias)`, `Relatório anual (Ano 1)`, `Avaliação intermediária (Ano 2)`, `Relatório anual (Ano 3)`, `Avaliação final (Ano 5)`, `Indicadores de evolução`, `Prestação de contas anual`, `Prestação de contas final`, `Relatório parcial de projeto`, `Relatório final de projeto (30 dias)`, `Desistência / encerramento (30 dias)`
* **Data-limite CAPES / Data de Entrega Efetiva:** Data (prazo obrigatório, calculado automaticamente a partir do Termo de Outorga para os marcos da Rede; entrega efetiva opcional)
* **Protocolo SEI / Registro de Envio à CAPES:** Texto (`Protocolo SEI`, condicional/obrigatório ao registrar envio à CAPES)
* **Situação da Entrega:** Seleção (obrigatório) — *Opções:* `Pendente`, `Entregue`, `Atrasado`, `Rejeitado`
* **Percentual de Cumprimento de Metas (%):** Número decimal, `0` a `100` (opcional; obrigatório na Avaliação Intermediária e na Avaliação Final frente ao mínimo de 80%)
* **Justificativa de Não Execução (< 80% Metas) / Parecer da CAPES:** Texto longo (condicional/opcional)
* **Vínculos (IES / Tema Estratégico / Projeto / Reunião):** Seleção (opcionais)
* **Liberação de Recursos Suspensa?:** Booleano (opcional)
* **Arquivo Comprobatório (PDF) / Observações:** Upload de `.pdf` / Texto longo (opcionais)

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

##### Formulário 1.9 — Documentos Comprobatórios (Checklist de Entregas)
* **Tipo:** Seleção/texto (obrigatório — ex.: `Comprovante de chegada`, `Apólice de seguro-saúde`, `Comprovante de matrícula`, `Comprovante de retorno`, `Certidão de movimentos migratórios`, `Ata`, `Termo assinado`, `Outro`)
* **Escopo:** Seleção (obrigatório — ex.: `Rede`, `IES`, `Tema Estratégico`, `Projeto`, `Bolsa / Missão`)
* **Etapa:** Seleção (obrigatório — ex.: `Implementação`, `Execução`, `Chegada`, `Retorno`, `Prestação de contas`)
* **Obrigatório para:** Seleção/texto indicando o público ou modalidade exigente (obrigatório)
* **Prazo / Data de Envio / Protocolo SEI:** Data (prazo), Data (envio) e Texto (`Protocolo SEI`) — (opcionais conforme etapa)
* **Status:** Seleção (obrigatório) — *Opções:* `Pendente`, `Enviado`, `Validado`, `Rejeitado`, `Vencido`
* **Arquivo (PDF):** Upload de arquivo `.pdf` (condicional/obrigatório ao marcar como enviado)

##### Formulário 1.10 — Diagnóstico das Dimensões, Notas (Base/Atual) e SWOT da Rede
* **Diagnóstico por IES e Dimensão (Notas `Base` e `Atual`):**
  * **IES da Rede / Dimensão (`D1` a `D7`):** Seleção (obrigatórios para perfis autorizados)
  * **Nota Base (`0` a `100`) / Nota Atual (`0` a `100`):** Números inteiros (obrigatórios para compor o comparativo `Base vs. Atual`, média da Rede e gráfico radar do painel)
  * **Média Histórica da Dimensão 3 (IoC):** Lista de `Períodos letivos apurados` (4 períodos letivos de referência) e `Média dos 4 períodos` de disciplinas em língua estrangeira (calculada para a linha de base de D3)
* **Análise SWOT da Rede:**
  * **Forças:** Texto longo (opcional)
  * **Fraquezas:** Texto longo (opcional)
  * **Oportunidades:** Texto longo (opcional)
  * **Ameaças:** Texto longo (opcional)


#### 3.7.2. Dimensão 2 — Cooperação e Visibilidade Internacional

##### Formulário 2.1 — Acordos e Convênios Internacionais *(registro unificado, incluindo Cotutela e Dupla Titulação)*
*(Elimina o formulário isolado de cotutela: quando o vínculo ou finalidade for `Cotutela / dupla titulação`, os campos específicos de titulação e discentes beneficiados são habilitados diretamente neste formulário, evitando duplicidade no `Card 4` do Painel 3.8.2.)*
* **Instituição da rede:** Seleção (obrigatório)
* **Parceiro:** Texto (obrigatório)
* **País do parceiro:** Seleção de países (obrigatório; deriva automaticamente região geográfica e indicação BRICS)
* **Parceiro não acadêmico (empresa, governo, ONG):** Caixa de seleção (opcional)
* **Tipo de vínculo (instrumento):** Seleção (obrigatório) — *Opções:* `Acordo / convênio formal`, `Memorando de entendimento`, `Cotutela / dupla titulação`, `Projeto com financiamento`, `Colaboração sem acordo formal`, `Em prospecção`
* **Finalidade:** Seleção (obrigatório) — *Opções:* `Pesquisa conjunta`, `Mobilidade`, `Redes e consórcios`, `Cotutela / dupla titulação`, `Outro`
* **Abrangência:** Seleção (opcional, padrão `Institucional`) — *Opções:* `Institucional`, `Um PPG`, `Rede ou tema`
* **Programa (PPG):** Seleção (condicional: obrigatório quando a abrangência for `Um PPG` ou quando for `Cotutela / dupla titulação`)
* **Modalidade (Titulação):** Seleção (condicional: obrigatório quando for `Cotutela / dupla titulação`) — *Opções:* `Cotutela`, `Dupla titulação`
* **Discentes beneficiados:** Número inteiro (condicional: obrigatório quando for `Cotutela / dupla titulação`)
* **Situação:** Seleção (obrigatório) — *Opções:* `Ativo`, `Em negociação`, `Encerrado`
* **Início (Data de início ou Ano de início):** Data ou número de ano (obrigatório informar a data exata ou apenas o ano)
* **Fim:** Data (opcional; em branco indica sem prazo)
* **Objeto / Tema:** Texto longo / Seleção (opcionais)
* **Instrumento assinado (PDF):** Upload de arquivo `.pdf` (opcional)

##### Formulário 2.2 — Bancas com Participação Internacional
* **Programa (PPG):** Seleção (obrigatório)
* **Nível:** Seleção (obrigatório) — *Opções:* `Mestrado`, `Doutorado`
* **Título do trabalho / Discente:** Texto (obrigatórios)
* **Membro estrangeiro:** Texto (obrigatório)
* **Participação:** Seleção (obrigatório) — *Opções:* `Examinador externo`, `Coorientador`, `Presidente convidado`
* **Instituição do membro / País:** Texto / Seleção de países (obrigatórios)
* **Data da defesa:** Data (obrigatório)
* **Formato:** Seleção (obrigatório) — *Opções:* `Presencial`, `Remota`, `Híbrida`
* **Tema / Ata da defesa (PDF):** Seleção / Upload de arquivo `.pdf` (opcionais)

##### Formulário 2.3 — Projetos de Cooperação Internacional
* **Instituição da rede:** Seleção (obrigatório)
* **Programa (PPG):** Seleção (opcional; institucional se não informado)
* **Nome do projeto / Instituição estrangeira parceira:** Texto (obrigatórios)
* **País:** Seleção de países (obrigatório)
* **Origem do fomento:** Seleção (obrigatório) — *Opções:* `Nacional`, `Internacional`, `Nacional e internacional`
* **Valor captado / Moeda:** Valor monetário / Seleção (opcionais; padrão `BRL` — *Opções:* `BRL`, `USD`, `EUR`, `GBP`, `CAD`, `AUD`, `CNY`, `JPY`)
* **Situação:** Seleção (obrigatório) — *Opções:* `Em negociação`, `Ativo`, `Concluído`, `Suspenso`
* **Data de início:** Data (obrigatório)
* **Data de assinatura / Data de término:** Data (opcionais)
* **Descrição do projeto / Tema / Termo do projeto (PDF):** Texto longo / Seleção / Upload de arquivo `.pdf` (opcionais)

##### Formulário 2.4 — Redes e Consórcios Internacionais
* **Nome da rede ou consórcio / Sigla:** Texto (nome obrigatório; sigla opcional)
* **Instituição da rede / Programa (PPG):** Seleção (IES obrigatório; PPG opcional)
* **Papel da instituição:** Seleção (obrigatório) — *Opções:* `Coordenadora`, `Membro pleno`, `Membro associado`, `Observadora`
* **País-sede:** Seleção de países (obrigatório)
* **Países participantes:** Número inteiro (opcional)
* **Situação:** Seleção (obrigatório) — *Opções:* `Ativa`, `Inativa`
* **Ano de ingresso:** Número de ano, `1950` a `2035` (obrigatório)
* **Tema / Comprovante de adesão (PDF):** Seleção / Upload de arquivo `.pdf` (opcionais)

##### Formulário 2.5 — Eventos no Exterior e Visibilidade Internacional
* **Tipo de registro:** Seleção (obrigatório) — *Opções:* `Evento no exterior`, `Prêmio internacional`, `Cátedra internacional`, `Comitê editorial`, `Outro marco`
* **Título do evento ou marco:** Texto (obrigatório)
* **Entidade organizadora ou concedente:** Texto (opcional)
* **Instituição da rede / Programa (PPG):** Seleção (IES obrigatório; PPG opcional)
* **Categoria do participante / Papel na participação:** Seleção (opcionais) — *Categorias:* `Docente`, `Pós-graduando`, `Pesquisador`, `Gestor`, `Técnico`; *Papéis:* `Palestrante`, `Conferencista`, `Organizador`, `Moderador`, `Debatedor`, `Expositor`, `Autor`, `Outro`
* **País / Cidade:** Seleção de países (obrigatório) / Texto (opcional)
* **Data:** Data (obrigatório)
* **Público estimado / Descrição / Tema / Comprovante ou programação (PDF):** Número inteiro / Texto longo / Seleção / Upload de arquivo `.pdf` (opcionais)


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
* **Tipo de vínculo:** Seleção (obrigatório) — *Opções:* `Contratado no quadro`, `Pós-doutorado`, `Matriculado regular`, `Cooperação sem bolsa`, `Visitante convidado`, `Outro` *(o vínculo `Mobilidade formal (Dimensão 5)` é bloqueado para cadastro manual em D4, sendo exibido apenas em modo somente leitura a partir dos registros da Dimensão 5 para evitar divergência com o `Card 2` do Painel 3.8.4)*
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

##### Formulário 5.3 — Afastamento / Concessão Externa *(outras fontes, ex.: FAP ou recursos próprios)*
*(Ciclo único de bolsas: bolsas financiadas pelo Programa CAPES-Global não devem ser recadastradas aqui — a indicação aprovada no **Formulário 9.4** evolui automaticamente para a ficha de execução no **Formulário 5.4**. Este formulário simplificado é restrito a mobilidades e afastamentos custeados por outras fontes.)*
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
* **Data de Início / Data de Fim:** Data (Início obrigatório, deriva ano `2026–2031`; Fim opcional)
* **Situação:** Seleção (obrigatório) — *Opções:* `Planejada`, `Concedida`, `Implementada`, `Em andamento`, `Suspensa (licença parental)`, `Concluída`, `Em interstício`, `Finalizada`, `Cancelada`, `Desistência`, `Rascunho`
* **Fonte de Recurso:** Seleção (obrigatório) — *Opções:* `CAPES (outros programas/editais)`, `FAP`, `Contrapartida da IES`, `Financiamento Internacional`, `Outra fonte` — *(a opção CAPES cobre apenas concessões de outros programas/editais da Agência; bolsas do Programa CAPES-Global.edu não são cadastradas neste formulário, pois seguem o ciclo único **Formulário 9.4 → 5.4**)*
* **Tema Estratégico / Comprovante ou Portaria (PDF):** Seleção / Upload de `.pdf` (opcionais)

##### Formulário 5.4 — Bolsa de Mobilidade *(Ficha Completa de Concessão e Execução — evolução automática do Form 9.4)*
*(Estende os campos do registro originado no **Formulário 9.4** — ou do Formulário 5.3 quando de outras fontes — com controles financeiros, normativos e de interstício)*
* **Vínculos e Rastreabilidade:** Projeto, ID/CPF do Beneficiário (protegido por *hash*), Edital Interno Vinculado, Acordo de Cooperação Vinculado, Origem do Registro (`Manual / Externo` ou `Sistema de Pedidos`) — (opcionais)
* **Geografia:** Continente (`África`, `América do Norte`, `América Latina e Caribe`, `Ásia`, `Europa`, `Oceania` — obrigatório) e indicador `País BRICS?` (opcional)
* **Fracionamento e Vigência Acumulada:** Qtd. Períodos de Fracionamento (1 a 3), Períodos do PVB Fracionado (lista), Quantidade de Dependentes, Duração Acumulada em meses (teto de 36 meses para renovações) — (opcionais)
* **Detalhamento Financeiro:** Valor da Mensalidade, Auxílio Deslocamento, Auxílio Instalação, Seguro-Saúde, flag `Cidade de Alto Custo?`, Adicional de Localidade, Moeda da Concessão, Taxa de Conversão (BRL) e Valor Total da Concessão (R$) — (opcionais)
* **Controle de Retorno, Interstício e Embarque:**
  * *Retorno e Interstício:* Data Prevista de Retorno (`Término + 60 dias`), Situação do Retorno ao país de origem/Brasil (`No prazo`, `Vencido`, `Regularizado`) e Data de Retorno; os campos `Início do Interstício` e `Fim do Interstício` aplicam-se **exclusivamente às bolsas `OUT` (Exterior — Anexo XI)**, não sendo exigido interstício no Brasil para bolsistas estrangeiros **`IN` (Anexo XII)** (opcionais).
  * *Embarque Antecipado sem Autorização:* `Data de Embarque / Chegada` com alerta automático de perda do auxílio deslocamento e do auxílio instalação quando ocorrer sem autorização formal da CAPES com mais de **30 dias** de antecedência ao início no exterior (`OUT` — Anexo XI, Cláusula 4ª, IV) ou mais de **60 dias** antes do início no Brasil (`IN` — Anexo XII, *Second Clause*, IV) (opcional).
  * *Atualização Cadastral Pós-Retorno (`OUT`):* Controle do prazo de **10 dias** após o retorno ao Brasil para o ex-bolsista comunicar à CAPES eventuais alterações de endereço, telefone e e-mail/domicílio eletrônico (Anexo XI, Cláusula 6ª, XXV) (opcional).
* **Licença Parental / Maternidade e Paternidade (Lei nº 14.925/2024 e portarias da CAPES, como a Portaria nº 248/2011):** Data da Suspensão (condicional), Data Prevista de Retomada e Motivo da Suspensão — (opcionais)
* **Declarações Normativas:** Declaração de Ausência de Parentesco (Decreto 7.203/2010 — booleano obrigatório) e Declaração de Não Acumulação de Bolsa (booleano obrigatório)

##### Formulário 5.5 — Missão de Trabalho Internacional *(execução derivada da aprovação do Form 9.3 ou registro de outras fontes)*
*(A aprovação de um pedido de missão no **Formulário 9.3** cria/atualiza automaticamente o registro de execução correspondente neste formulário, evitando digitação duplicada.)*
* **Identificação:** Título da Missão (texto obrigatório), Nome do Participante (texto obrigatório), Categoria (`Docente`, `Pesquisador`, `Técnico`, `Gestor` — opcional), Tipo de Missão (`Prospecção de parceria`, `Pesquisa de campo`, `Reunião de rede`, `Evento científico` — opcional)
* **Nível de Alocação:** Seleção (obrigatório) — *Opções:* `Comitê Gestor`, `Tema Estratégico`, `Projeto de Cooperação`, espelhando a Linha Orçamentária do **Formulário 9.1** (habilita os campos condicionais `Tema estratégico` e `Projeto`; o campo `IES` permanece disponível em qualquer nível, obrigatório quando a missão deriva de pedido de custeio do **Formulário 9.3**)
* **Âmbito da Missão:** Seleção (obrigatório) — *Opções:* `Internacional` (padrão; única admitida para a fonte `CAPES`) e `Nacional` (admitido nas fontes `FAP`, `Contrapartida da IES` ou `Outra`; vedada apenas a fonte `CAPES`, conforme Edital nº 13/2025, itens 13.1.1 e 13.1.2 e FAQ CAPES-Global.edu, item 25)
* **Fluxo e Localização:** Sentido (`OUT — Saída` ou `IN — Entrada` — **condicional: obrigatório apenas quando `Âmbito = Internacional`**), País de Destino/Origem (condicional ao sentido, aplicável somente ao âmbito internacional), `UF` e `Município` (**condicionais: obrigatórios quando `Âmbito = Nacional`**), Continente (opcional), Formato (`Presencial`, `Virtual`, `Híbrido` — opcional), Grupo do País Portaria 132/2016 (`A`, `B`, `C`, `D` — opcional, aplicável somente ao âmbito internacional)
* **Duração e Datas:** Duração em dias (inteiro obrigatório; a trava de **`7` a `20` dias** do Edital item 13.2 aplica-se **exclusivamente quando `Âmbito = Internacional`** — missões nacionais apoiadas por FAP seguem a duração prevista no instrumento de cooperação pactuado com a Rede), Ano de Referência (obrigatório), Data de Início e Data de Fim (opcionais)
* **Detalhamento Financeiro e Diárias:** Fonte de Recurso (`CAPES`, `FAP`, `Contrapartida da IES`, `Internacional`, `Outra` — obrigatório, com trava sistêmica que veda a fonte `CAPES` quando `Âmbito = Nacional`), Moeda da Diária (`USD`, `EUR`, `GBP`, `CHF`, `CAD`, `AUD`, `JPY`, `BRL`), Taxa de Conversão (BCB/BB), Valor Unitário da Diária, Quantidade de Diárias (com regra de 0,5 no 1º e último dia), Diárias Equivalentes AUXPE, flag `Recebe Diária de Outra Fonte?`, Auxílio Deslocamento, Seguro Viagem, trava `Seguro Viagem Cortesia? (vedado)`, Valor Passagens (R\$), Valor Diárias (R\$), Valor Seguro Viagem (R\$) e Valor Total (R\$)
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
  * **Possui crédito obrigatório CAPES (Código 001)?:** Booleano (obrigatório — conforme **Portaria CAPES nº 206/2018** e **Anexos X, XI e XII**: *"O presente trabalho foi realizado com apoio da Coordenação de Aperfeiçoamento de Pessoal de Nível Superior - Brasil (CAPES) - Código de Financiamento 001"*, distinto da citação institucional de divulgação da Rede em D1)
  * **Texto do crédito CAPES (Código 001):** Texto longo (condicional: exibido quando `Crédito CAPES = Sim`)
  * **Destaque de impacto na sociedade:** Booleano com trava de **máximo 3 destaques por IES** (opcional; caráter **adicional** — não consome a cota da amostra de `60/75/90` produções e exige vínculo com parceria com o setor não acadêmico, conforme Anexo II, item 2.4.2)
  * **Campos complementares (opcionais na tela simplificada / obrigatórios no catálogo completo):** `Registrado no Lattes ou INPI?` (booleano), `Agências fomentadoras` (texto), `Descrição / resumo da produção` (texto longo), `Resultados obtidos ou esperados` (texto longo), `Impactos obtidos ou esperados` (texto longo)
  * **Comprovante em PDF:** Upload de arquivo `.pdf` (opcional)

##### Formulário 6.2 — Ativo de Propriedade Intelectual (PI)
* **Identificação e Registro:** Tipo (`Patente de invenção`, `Modelo de utilidade`, `Desenho industrial`, `Programa de computador`, `Cultivar`, `Topografia`, `Marca`), Título, Número de depósito, Data de depósito, Órgão, País, Projeto vinculado, Status (`Depositado`, `Concedido`, `Licenciado`, `Comercializado`) — (opcionais)
* **Conformidade e Comunicação CAPES (Cláusula de PI):** Vantagens auferidas (texto longo), Data de comunicação à CAPES (data), Data de comunicação do licenciamento (data), `Registrado no Lattes?` (booleano), `Possui Crédito / Apoio CAPES?` (booleano) — (opcionais)
* **Gestão Econômica e Vínculo:** IES, Tema Estratégico, Ano de Referência, Custo de Depósito (R\$), Custo de Manutenção (R\$), Fonte de Custeio, Participação dos Criadores (%), Norma Interna de Referência, Ganho Econômico (R\$) — (opcionais)
* **Comprovante de Depósito / Registro (PDF):** Upload de arquivo `.pdf` (opcional)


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

##### Formulário 7.2 — Produção ou Tecnologia de Impacto na Sociedade *(sem produção prévia em D6)*
*(Produções cadastradas em D6 no **Formulário 6.1** marcadas com `Destaque de impacto na sociedade` ou vinculadas a parceiro não acadêmico espelham automaticamente no Painel 3.8.7, evitando cadastro duplo; utilize este formulário apenas para tecnologias sociais, políticas públicas ou entregas sem registro bibliográfico/PI em D6.)*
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
* **Nível de Alocação (Exclusivo — Edital item 13.6 e FAQ CAPES-Global.edu item 18):** Seleção (obrigatório) — *Opções:* `Comitê Gestor`, `Tema Estratégico`, `Projeto de Cooperação`. O nível define a obrigatoriedade de `Tema estratégico` e `Projeto`, mas **não** torna o vínculo com IES exclusivo: o campo `IES` passa a ser disponível em todos os níveis, conforme a matriz abaixo.
* **Vínculo Institucional (`IES`) por Nível:**
  * *`Comitê Gestor`* — `Tema estratégico` e `Projeto` **não aplicáveis**; `IES` **opcional com preenchimento recomendado**: o padrão espelha a aba `9.1 — Recursos Alocados no Comitê Gestor` do formulário oficial da CAPES, em que cada IES (Coordenadora e Associadas) cadastra seus próprios valores anuais de missões, ações institucionais e bolsas, porque o repasse de custeio institucional ocorre por TED / Convênio / descentralização diretamente a cada IES participante (**Edital item 13.1.1**; FAQ itens 18 e 20). A linha **sem `IES`** fica reservada ao caso específico de **reserva central da governança da Rede**, ainda não rateada entre as instituições.
  * *`Tema Estratégico`* — `Tema estratégico` **obrigatório**; `IES` **opcional / complementar** (IES beneficiária da linha). No formulário oficial da CAPES o orçamento do Tema é consolidado pela IES Coordenadora (aba 9.2), sem detalhamento por instituição; o campo complementar existe na plataforma para viabilizar o cruzamento com os pedidos de custeio do **Formulário 9.3** (que exigem `Instituição` + `Tema estratégico`) e o acompanhamento da **distribuição equitativa** (**Edital item 14.5**).
  * *`Projeto de Cooperação`* — `Tema estratégico` e `Projeto vinculado` **obrigatórios**; `IES` **opcional / complementar** (instituição executora / do coordenador do projeto, a quem o AUXPE será concedido — FAQ item 21), podendo ficar vazia enquanto o coordenador não estiver definido.
  * *Natureza do vínculo:* a `IES` informada nos níveis `Tema Estratégico` e `Projeto de Cooperação` é **atributo de rastreio e conciliação, não teto financeiro**. O Edital não institui teto por IES dentro de um Tema: a fórmula de teto (**Edital itens 14.1 a 14.5**) é **global da Rede por exercício**, calculada sobre o porte agregado e o número de instituições. A plataforma, portanto, **não bloqueia** lançamentos por extrapolação de "teto da IES", limitando-se a alertas de distribuição equitativa (ver **4.1 C.3**).
* **Classificação Orçamentária:**
  * **Exercício Financeiro (Ano):** Número (obrigatório)
  * **Rubrica (Edital 13/2025):** Seleção (obrigatório) — *Opções:* `Missões de trabalho`, `Manutenção de projetos`, `Ações institucionais`, `Bolsas`
  * **Instrumento de Repasse:** Seleção (opcional) — *Opções:* `Descentralização orçamentária`, `Transferência voluntária`, `AUXPE`, `TED (SIMEC)`, `Convênio (Transfere.gov)`, `Outro`
  * **Fonte de Recurso / Nome da Fonte:** Seleção (`CAPES`, `FAP`, `Contrapartida da IES`, `Internacional`, `Outra`) / Texto (opcionais)
  * **Natureza da Despesa / Tipo de Recurso AUXPE-TED:** Seleção (`Custeio`, `Missões`, `Bolsas`) / Seleção (`Custeio AUXPE`, `Bolsas`, `TED / Convênio`) — (opcionais)
* **Saldos e Execução (R$):** `Solicitado`, `Aprovado`, `Empenhado / Reservado`, `Executado`, `Devolvido à CAPES` — Valores monetários (opcionais)
* **Governança e Remanejamento:**
  * `Coordenador Responsável` (texto), `Vedação Verificada (Edital 13/2025)` (booleano) — (opcionais)
  * `Permitir Remanejamento Interno (Manutenção de Projeto)?` (booleano — condicional/restrito: habilitado **apenas** para a rubrica `Manutenção de projetos` no **mesmo exercício financeiro**, com trava sistêmica que bloqueia remanejamento entre anos/exercícios distintos e nas demais rubricas)
  * `Nº da Autorização Prévia da CAPES` (texto — condicional: obrigatório quando remanejamento interno = `Sim`), `Data da Autorização Prévia` (data), `Ofício de Autorização Prévia (PDF)` e `Documento Comprobatório (PDF)` — (opcionais)

##### Formulário 9.2 — Cota de Bolsa
* **Parametrização da Cota:** `Ano` (número), `Modalidade` (texto/seleção), `Destino` (`Exterior`, `Brasil`), `Duração` (número — **unidade dinâmica conforme a `Modalidade` selecionada**, ver abaixo), `Quantidade` (inteiro), `Valor unitário (R$)`, `Valor total (R$)`, `Valor original aprovado (R$)` — (opcionais)
* **Unidade de Medida Dinâmica do Campo `Duração` (parametrizada por modalidade — item 4.1 B.1):**
  * *`Capacitação de Curta Duração`:* o campo é rotulado **`Duração (dias)`**, aceita apenas **inteiros de `15` a `90`** e exibe o sufixo `dias` na interface e nas exportações.
  * *Demais modalidades* (`Doutorado Sanduíche`, `Professor Visitante Sênior`, `Professor Visitante Júnior`, `Professor Visitante no Brasil`, `Jovem Talento com Experiência no Exterior`, `Pós-Doutorado com Experiência no Exterior`, `Doutorado Sanduíche no Brasil`): o campo é rotulado **`Duração (meses)`**, aceita **decimal com passo `0,5`** e aplica a faixa mínima/máxima da respectiva modalidade conforme o item 4.1 B.1.
  * *Troca de modalidade:* alterar a `Modalidade` reavalia o rótulo, a unidade e os limites do campo, mantendo o valor apenas quando ele for válido na nova unidade (caso contrário o campo é limpo, com aviso ao usuário).
  * *Persistência canônica:* independentemente da unidade exibida, o valor é armazenado também em **dias corridos** e em **fração de mensalidade**, segundo a regra de conversão única do item 4.1 B.1, de modo que o abatimento da cota pelas indicações do **Formulário 9.4** seja exato.
* **Alocação:** `Instância de alocação` (`Comitê Gestor`, `Tema`, `Projeto`), `IES` (disponível em qualquer instância, nos termos do **Formulário 9.1**), `Tema de alocação`, `Projeto de alocação` — (opcionais)

##### Formulário 9.3 — Pedido de Custeio / Auxílio (Solicitação de Recursos)
* **Enquadramento:** `Instituição` (seleção obrigatório), `Exercício` (seleção de ano obrigatório), `Tema estratégico` (seleção obrigatório), `Plano de ação` (seleção vinculada ao tema obrigatório), `Projeto vinculado` (seleção **condicional** — **exibida e obrigatória apenas quando o `Tema estratégico` selecionado possuir orçamento descentralizado em Projetos de Cooperação**, isto é, houver Linha Orçamentária de nível `Projeto de Cooperação` para o `Exercício` e a rubrica do pedido no **Formulário 9.1**; nesse caso o pedido debita o saldo do Projeto e a lista é filtrada pelos projetos do tema — e, para o perfil `Coordenador de Projeto / Ação`, pré-selecionada e travada no seu próprio projeto. **Quando o tema não possuir orçamento descentralizado em projetos, o campo é omitido** e o pedido consome diretamente o saldo da linha do `Tema Estratégico` vinculada ao `Plano de ação`), `PPG vinculado` (seleção **opcional** — atribui o pedido a um Programa de Pós-Graduação para efeito do filtro e do agrupamento `Por PPG` em **3.8.9**; sem PPG o lançamento é consolidado como `Sem PPG atribuído`), `Fonte de recurso` (`CAPES`, `FAP`, `Contrapartida da IES`, `Outra` — obrigatório). *A exigência simultânea de `Instituição` e `Tema estratégico` é conciliada com o **Formulário 9.1** pela IES complementar das linhas de Tema/Projeto: o pedido debita a Linha Orçamentária do par `Exercício + Tema (+ Projeto) + Rubrica`, e a `Instituição` do pedido é confrontada com a `IES` da linha quando esta estiver informada — divergência gera **aviso de conciliação**, não bloqueio, já que não há teto por IES dentro do Tema (**Edital itens 14.1 a 14.5**).*
* **Rubrica e Categoria:** `Rubrica de custeio` (`Missões de trabalho`, `Manutenção de projetos` — obrigatório no MVP), `Categoria de custeio` (seleção filtrada pela rubrica — obrigatório)
  * *Rubrica `Ações institucionais` (Pós-MVP):* por ser rubrica própria dos recursos geridos pelo Comitê Gestor, permanece **fora do MVP** em coerência com o item 3.6.4. Quando habilitada em fase posterior, será ofertada com a instância `Comitê Gestor` e **sem** a obrigatoriedade de `Tema estratégico` e `Plano de ação`, que se tornam condicionais/não aplicáveis nesse caso.
* **Memória de Cálculo do Edital (Campos Condicionais):**
  * *Missões / Deslocamento:* `Âmbito / Destino` (`Internacional — País de destino` ou `Nacional — Estado e Município`, sendo missões nacionais **vedadas apenas à fonte `CAPES`** e admitidas nas fontes `FAP`, `Contrapartida da IES` ou `Outra`, com trava sistêmica bloqueando exclusivamente a verba `CAPES` para deslocamento nacional conforme Edital nº 13/2025, itens 13.1.1, 13.1.2, 6.7, 6.8, 12.1.12, 15.1 e FAQ CAPES-Global.edu, item 25), Data de ida, Data de volta, Pessoas nesta missão, Passagem por pessoa (R$), Câmbio do dia (PTAX/BCB) *(a aprovação do pedido de missão gera/atualiza automaticamente o registro em **Formulário 5.5**; pedidos de bolsa são tratados exclusivamente no **Formulário 9.4**)*
* **Detalhamento e Valor:** `Descrição específica do item / serviço` (texto longo obrigatório), `Valor total solicitado (R$)` (valor monetário obrigatório)
* **Beneficiário / Prestador Pessoa Física (Condicional; obrigatório em missões):**
  * Flag `Envolve beneficiário ou prestador pessoa física nominal?` (caixa de seleção)
  * `Nome completo do viajante / beneficiário`, `CPF ou passaporte`, `E-mail institucional / Google do beneficiário`, `Vínculo com a instituição`
* **Anexos e Observações:** Uploads dinâmicos exigidos por rubrica/categoria (`.pdf` ou imagem, até 10 MB) e `Observações` (texto longo opcional)

##### Formulário 9.4 — Indicação de Bolsa (Fluxo de Pedidos)
* **Vínculo e Seleção:**
  * `IES proponente` (obrigatório), `Instância de alocação da cota` (`Comitê Gestor`, `Tema Estratégico`, `Projeto de Cooperação` — obrigatório, espelhando o **Formulário 9.2** e o Edital item 13.6), `Tema estratégico` (**condicional: obrigatório quando a instância é `Tema Estratégico` ou `Projeto de Cooperação`; não aplicável às cotas alocadas diretamente no Comitê Gestor**), `Projeto vinculado` (condicional à instância `Projeto de Cooperação`), `PPG vinculado` (**condicional: obrigatório quando a cota é indicada por PPG**; opcional nas cotas geridas diretamente pelo Comitê Gestor ou pelo Tema, alimentando o agrupamento `Por PPG` de **3.8.9**)
  * `Janela` (`1ª janela`, `2ª janela` — obrigatório; parametrizada no **Formulário 10.10**, controla o período válido de submissão, o agrupamento de lotes de implementação e a prioridade de chamada do `Cadastro reserva` antes de liberar saldo para a janela seguinte), `Situação na seleção` (`Aprovado`, `Cadastro reserva` — obrigatório)
* **Modalidade e Vigência:**
  * `Localidade da bolsa` (`Bolsa no Exterior (OUT)`, `Bolsa no Brasil (IN)` — obrigatório)
  * `Modalidade da bolsa` (seleção filtrada pelo fluxo — obrigatório), `Vigência` (obrigatório — **mesma parametrização de unidade do `Duração` do Formulário 9.2**: `dias` inteiros de `15` a `90` na modalidade `Capacitação de Curta Duração`; `meses` decimais com passo `0,5` nas demais, dentro da faixa do item 4.1 B.1. O valor é convertido para a base canônica em dias corridos / fração de mensalidade e **abatido da cota correspondente** do **Formulário 9.2** na mesma unidade, nos termos do item 4.1 B.1), `País de destino / origem` (obrigatório), `Ano de referência` (`2026` a `2031` — opcional), `Início previsto` e `Término previsto` (datas opcionais)
* **Dados Mínimos do Beneficiário** *(complementados posteriormente pelo próprio bolsista no **Formulário 9.9**)*:
  * `Nome completo do bolsista`, `CPF ou passaporte`, `E-mail institucional / Google do bolsista` — (obrigatórios no cadastro inicial)
  * `Categoria` (`Pós-graduando`, `Docente`, `Pesquisador`, `Técnico` — obrigatório)
  * `Nível do curso` (`Mestrado`, `Doutorado`) — **condicional: obrigatório quando `Categoria = Pós-graduando`** (Alteração do Anexo I, item 27 — SEI nº 2866423). Habilita a trava de elegibilidade do item 4.1 A.3: mestrandos são admitidos nas demais modalidades de pós-graduando e **bloqueados** nas modalidades `Doutorado Sanduíche` (OUT) e `Doutorado Sanduíche no Brasil` (IN), restritas ao `Doutorado` (Edital itens 13.3, I e 13.4, IV)
  * `Currículo Lattes ou ORCID`, `Justificativa acadêmica da indicação` — (opcionais)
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
* **Vinculação e Conformidade:** `Repasse / Termo Vinculado` (seleção obrigatório), `Data da despesa` (data opcional), `Declaração de ausência de parentesco` (booleano obrigatório — abrangendo pessoa física e empresas cujos sócios sejam cônjuge, companheiro ou parentes até 3º grau, conforme Manual AUXPE, p. 13)
* **Meio de Pagamento (Cartão BB / AUXPE — obrigatório; vedados parcelamento e função débito):**
  * *Opções:* `Cartão BB Pesquisa/CAPES — Função Crédito (à vista)`, `Saque em TAA BB (máx. 5 saques/dia de até R$ 1.000,00; teto R$ 40.000,00/mês)`, `Saque em Rede Visa Plus no Exterior`, `Boleto / GRU em TAA BB (até R$ 20.000,00/dia; teto R$ 120.000,00/mês)`, `Boleto / GRU no Caixa BB`, `TED em TAA BB (até R$ 20.000,00/dia; bloqueio sistêmico para conta de mesmo titular do portador AUXPE)`
* **Favorecido e Comprovante:** `Número do comprovante` (texto obrigatório), `Nome / Razão Social do Favorecido` (texto obrigatório), `Tipo de Documento` (`CPF`, `CNPJ` — obrigatório), `CPF / CNPJ do Favorecido` (texto obrigatório)
* **Classificação e Valor:**
  * `Tipo de despesa` (`Custeio`, `Devolução` — obrigatório), `Rubrica` (`Missões de trabalho`, `Manutenção de projetos`, `Ações institucionais` — opcional)
  * `Subrubrica Oficial (Manual AUXPE)` (seleção obrigatório: serviço PJ, serviço PF, material gráfico, eventos e missões — passagens, diárias e seguro-saúde)
  * `Justificativa da Necessidade` (texto longo — condicional: exigido para subrubricas que requerem justificativa)
  * `Projeto` (opcional), `Valor (R$)` (valor monetário obrigatório), `Exercício (Ano)` (opcional)
* **Validação Automática de Vedações e Declaração Única (Manual AUXPE / Edital 13.5 — obrigatório):**
  * Em vez da marcação manual de 22 caixas individuais, o sistema valida automaticamente as vedações por meio da `Subrubrica Oficial`, dos campos objetivos (`CPF/CNPJ` do favorecido vs. vínculo ativo/parentesco até 3º grau, tetos de saque/TED do Cartão BB e vedação de remuneração a palestras/consultorias independentemente de vínculo) e exige apenas **uma declaração única de ciência** das vedações do Edital (item 13.5) e do Manual AUXPE (p. 8 e 12–13, mantendo separados os itens III e IV).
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
  * `FAP (Sigla / Nome)` (texto obrigatório no modal rápido), `IES Beneficiária` (seleção obrigatório), `Exercício (Ano)` (`2026` a `2031` — obrigatório)
  * `Itens fomentados` (seleção múltipla/texto opcional): `Mobilidade nacional`, `Seminários internos da rede`, `Bolsas de apoio administrativo`, `Outros`
  * `Valor estimado (R$)` (obrigatório no modal rápido), `Valor repassado (R$)` (opcional), `Valor executado (R$)` (opcional)
  * `Status` (`Vigente`, `Em negociação`, `Encerrado` — obrigatório no modal rápido)
* **Formalização no Cadastro Completo (Opcionais):** `Tema Estratégico`, `Número do Acordo de Cooperação Técnica (ACT)`, datas (`Assinatura`, `Início da Vigência`, `Fim da Vigência`) e uploads `.pdf` (`Termo do ACT Assinado`, `Plano de Trabalho da FAP`, `Carta de Anuência / Termo FAP`)

##### Formulário 9.9 — Cadastro Complementar do Beneficiário *(preenchido pelo próprio Beneficiário após indicação no Form 9.4)*
* **Identificação Pessoal e Acadêmica:**
  * `Nome completo`, `CPF` (protegido por *hash* criptográfico) ou `Passaporte` (para estrangeiros), `Data de nascimento`, `Nacionalidade`, `País de residência`, `E-mail institucional`, `Telefone de contato`, `Endereço no Brasil / no exterior` (CEP, cidade, UF), `Endereço profissional`
  * `ORCID`, `Currículo Lattes` e `Código Sucupira do PPG` (validados por formato)
* **Vínculo, Titulação e Elegibilidade:**
  * `Vínculo / Regime de vínculo` (`Efetivo permanente`, `Substituto`, `Visitante`, `Voluntário`, `Temporário`, `Aposentado`), flag `Docente aposentado?` (booleano — trava que restringe aposentados apenas a missões de trabalho, bloqueando bolsas e coordenação de projeto)
  * `Categoria` (somente leitura, herdada do **Formulário 9.4**) e `Nível do curso` (`Mestrado`, `Doutorado`) — **condicional: obrigatório quando `Categoria = Pós-graduando`** (Alteração do Anexo I, item 27 — SEI nº 2866423), confirmando/complementando o nível informado na indicação
  * `Data de titulação do doutorado` (data — obrigatória para validar enquadramento em **Professor Visitante Júnior** `≤ 10 anos` vs. **Sênior** `> 10 anos`), `Servidor público?`, `Afastamento publicado no DOU?` (booleano)
  * *Procurador (condicional):* `Nome do procurador`, `CPF/Documento` e `Procuração (PDF)` — **obrigatórios nas bolsas no exterior (`OUT`)**, por força do **Anexo XI, Cláusula 6ª, Subcláusula Segunda, II e III** (instituir procurador com poderes expressos para receber citações, intimações e notificações e encaminhar à CAPES cópia da procuração instituída); **opcionais/não aplicáveis** nas bolsas no Brasil (`IN` — Anexo XII, que não traz essa obrigação) e em missões de trabalho
* **Dados Bancários (opcionais / condicionais — para reembolso ou pagamento intermediado):** `Banco`, `Agência`, `Número da conta` e `Tipo de conta` (travado em `Conta corrente individual`). O bloco **não é pré-requisito da indicação nem da implementação da bolsa**: a concessão e o pagamento de bolsas e auxílios do Programa são feitos **diretamente pela CAPES ao beneficiário**, após prévia indicação pela Rede (**Edital item 26.2**), e a plataforma não executa ordens bancárias (item 3.6.2). Os campos são exigidos apenas quando houver **reembolso ou pagamento intermediado pela IES ou por FAP**, e ficam dispensados na indicação de bolsistas estrangeiros (`IN`) que ainda não possuam conta bancária no Brasil, com cobrança diferida para após a chegada
* **Dados de Diversidade e Ações Afirmativas:** `Gênero` (`Masculino`, `Feminino`, `Outro`, `Não informado`), `Raça/cor` (`Branca`, `Preta`, `Parda`, `Amarela`, `Indígena`, `Não declarado`), `Pessoa com Deficiência (PcD)` (`Não declarado`, `Não possui`, `Física`, `Visual`, `Auditiva`, `Intelectual`, `Múltipla`), `Faixa socioeconômica` (`A`, `B`, `C`, `D-E`) e flag `Beneficiário de ações afirmativas?`
* **Consentimento LGPD e Domicílio Eletrônico (obrigatórios):** `Data do consentimento LGPD` e `Aceite de domicílio eletrônico` (booleano obrigatório para comunicações oficiais da CAPES). A `Base legal de tratamento (LGPD Art. 7º)` e a `Finalidade do tratamento` **não são campos preenchidos pelo beneficiário**: constituem definições institucionais do controlador, exibidas como **texto informativo fixo** no termo de aceite (parametrizado pelo Administrador do Sistema) e gravadas no log de consentimento junto da versão do termo aceito
* **Documentos Pré e Pós-Chegada (`.pdf`):** `Cartas de anuência (Brasil / Exterior)`, `Comprovante de chegada`, `Apólice de seguro-saúde` (exigida em **até 30 dias** da chegada ao destino, com cobertura de repatriação funerária e acompanhamento familiar), `Comprovante de matrícula` e `Comprovante de retorno / Certidão de movimentos migratórios`

##### Formulário 9.10 — Prestação de Contas de Bolsa, Missão ou Pedido de Custeio
* **Vínculo da Concessão / Pedido:** `Pedido / Bolsa / Missão vinculado` (seleção obrigatório), `Tipo de prestação` (`Relatório parcial`, `Relatório final`, `Prestação de contas financeira`, `Comprovação de missão`), `Protocolo SEI` (texto opcional)
* **Execução Física e Apuração Financeira:**
  * `Relatório técnico / atividades realizadas` (texto longo + upload `.pdf` obrigatório)
  * `Cartões de embarque / bilhetes e comprovantes de estadia` (uploads `.pdf` obrigatórios para missões e deslocamentos)
  * `Notas fiscais / recibos de despesas` (uploads `.pdf` quando aplicável ao custeio)
  * `Valor aprovado / reservado (R$)` (somente leitura) e `Valor efetivamente executado (R$)` (valor monetário obrigatório — calcula automaticamente a diferença não utilizada para **estorno imediato ao saldo livre** da Linha Orçamentária ou registro de devolução via GRU)
* **Análise e Parecer do Aprovador:**
  * `Situação da prestação` (`Enviada`, `Em análise`, `Em diligência`, `Aprovada`, `Aprovada com ressalva`, `Rejeitada / Inadimplente`)
  * `Parecer de diligência ou aprovação` (texto longo — obrigatório em diligência, ressalva ou rejeição) e `Prazo de resposta à diligência` (data condicional)

##### Formulário 9.11 — Devolução de Recursos via GRU
* **Vínculo Orçamentário:** `Linha orçamentária / Repasse vinculado` (seleção obrigatório), `Relatório / Prestação de contas vinculada` (opcional), `IES`, `Tema estratégico`, `Exercício (Ano)` (obrigatório)
* **Dados da Guia e Restituição:**
  * `Número da GRU` (texto obrigatório)
  * `Valor devolvido (R$)` (valor monetário `> 0` obrigatório)
  * `Data da devolução` (data obrigatório)
  * `Motivo da devolução` (texto longo obrigatório — ex.: saldo não utilizado, glosa, desistência ou descumprimento de interstício)
  * `Comprovante da GRU paga (PDF)` (upload `.pdf` obrigatório)

##### Formulário 9.12 — Ocorrências, Afastamento Extraordinário e Interrupção / Desistência
* **Vínculo:** `Bolsa / Missão / Coordenação de projeto vinculada` (seleção obrigatório)
* **Tipo de Ocorrência (seleção obrigatório):**
  * `Afastamento extraordinário fora do plano` *(regra: exige solicitação com **antecedência mínima de 30 dias**)*
  * `Comunicação de caso fortuito ou força maior` *(regra: comunicação em **até 30 dias** da ocorrência)*
  * `Afastamento / impedimento de coordenador de projeto` *(regra: comunicação em **até 15 dias corridos**)*
  * `Interrupção / desistência durante a vigência` *(regra: comunicação em **até 30 dias** da ocorrência)*
* **Detalhamento e Documentação:** `Data da ocorrência / solicitação` (obrigatório), `Data de início / término previsto` (opcionais/condicionais), `Justificativa formal` (texto longo obrigatório) e `Documento comprobatório (PDF)` (upload `.pdf` opcional/condicional)
* **Estorno Proporcional do Saldo Reservado (Interrupção / Desistência):** Cálculo automático dos meses ou diárias **não utilizados**, efetuando estorno imediato de *Reservado* para *Saldo Disponível* na Linha Orçamentária e habilitando vínculo ao **Formulário 9.11 (GRU)** caso haja valores já desembolsados a restituir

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

##### Formulário 10.3 — Tema Estratégico *(Modo Criação Rápida do Formulário 8.2)*
* **Modo Criação Rápida:** `Nome do tema` (texto obrigatório) e `Coordenador do tema` (texto opcional).
* **Modo Edição Completa:** Aciona diretamente o **Formulário 8.2 — Tema Estratégico** (consolidado como formulário único, com objetivos, justificativa, IES participantes, ODS, políticas nacionais, CPF/vínculo/titulação do coordenador, declarações e AUXPE).

##### Formulário 10.4 — Vincular PPG ao Tema
* **IES:** Seleção das instituições da rede (obrigatório)
* **Tema:** Seleção dos temas cadastrados (obrigatório)
* **Código Sucupira / Nome do programa:** Texto (obrigatórios)
* **Nota CAPES:** Seleção (obrigatório) — *Opções:* `"A"`, `3`, `4`, `5`, `6`, `7`
* **Validação Nota "A" (Avaliação Quadrienal 2021–2024):** Status condicional (obrigatório quando `Nota CAPES = "A"` — `Aguardando validação` ou `Validado com nota ≥ 3 na Quadrienal 2021–2024`, bloqueando fomento e indicações enquanto não comprovado, conforme FAQ item 15) e upload do comprovante (`.pdf` opcional/condicional)
* **Situação do PPG:** Seleção (obrigatório) — *Opções:* `Ativo / Em funcionamento`, `Em desativação`, `Desativado` *(trava bloqueando fomento e novas indicações para PPGs `Em desativação` ou `Desativado`)*
* **Modalidade / Forma de Oferta:** Seleção (obrigatório) — *Opções:* `Acadêmico`, `Profissional`, `Em Rede` *(quando `Em Rede`, habilita a indicação da IES representante na Plataforma Sucupira)*
* **Município / UF / IDH-M:** Texto / Seleção UF / Número decimal (opcionais; sinaliza automaticamente municípios com `IDH-M ≤ 0,699` para monitoramento de redução de assimetrias, conforme Anexo II, item 3.1.2)

##### Formulário 10.5 — Rateio Orçamentário *(Modo Criação Rápida do Formulário 9.1)*
* Consolida os modos **Criação Rápida** (alocação inicial de `Nível`, `Exercício`, `Rubrica`, `Valor aprovado`) e **Edição Completa** diretamente no **Formulário 9.1 — Linha Orçamentária**, sem duplicar especificação de campos.

##### Formulário 10.6 — Termo de Adesão / Outorga
* **Termo (Tipo):** Seleção (obrigatório) — *Opções:* `Termo de Adesão da coordenadora — Anexo VIII`, `Termo de Adesão de associada — Anexo IX`, `Termo de Outorga da Rede (Comitê Gestor)` *(no cadastro completo inclui também termos de outorga de projetos, bolsistas e repasse institucional)*
* **Instituição associada (Parte):** Seleção (opcional/condicional conforme o tipo)
* **Data de assinatura:** Data (obrigatório)
* **Data de envio à CAPES:** Data (condicional: obrigatória para o tipo `Termo de Outorga da Rede (Comitê Gestor)`)
* **Marco Base dos Prazos da Rede (trava de disparo):** O cálculo automático do calendário de prazos de implementação da Rede — como os **60 dias** para envio da cópia da ata da 1ª reunião do Comitê Gestor (**Edital item 25.3** e Manual AUXPE, p. 16) — é disparado **exclusivamente** pelo registro do tipo `Termo de Outorga da Rede (Comitê Gestor)`, contado da **data de assinatura e envio** desse Termo. Os **Termos de Adesão (`Anexos VIII e IX`)** são pré-requisitos documentais de implementação e **não** iniciam a contagem desses prazos.
* **PDF assinado:** Upload de arquivo `.pdf` (obrigatório)

##### Formulário 10.7 — Reuniões, Atas e Checkpoints *(formulário unificado com 1.8)*
* Reutiliza integralmente o **Formulário 1.8 — Reuniões, Atas e Checkpoints** no contexto da aba de Estrutura da Rede, evitando duplicidade de cadastro e mantendo os campos de `Primeira reunião` e `Participantes` em uma única especificação.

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
* **Prestação de Contas do Período (Edital item 17.5 — condicional para Pró-Reitores / gestores de recursos):**
  * `Situação da Prestação de Contas dos Recursos Geridos` (`Registrada / Enviada à CAPES`, `Pendente de envio` — obrigatório no encerramento de mandato de Pró-Reitor no Comitê Gestor, gerando cobrança/alerta automático até regularização)
  * `Comprovante / Protocolo de Prestação de Contas (PDF)` (upload `.pdf` opcional)

##### Formulário 10.10 — Parametrização de Janelas de Indicação de Bolsas
* **Exercício (Ano) / Janela:** Número (`2026` a `2031` — obrigatório) e `Identificação da Janela` (`1ª janela`, `2ª janela` — obrigatório)
* **Período de Submissão:** `Data de abertura` e `Data de encerramento` (datas obrigatórias — bloqueiam novas indicações no **Formulário 9.4** fora do período vigente, salvo reabertura pelo Comitê Gestor/Administrativo)
* **Capacidade e Efeito Operacional:** `Cotas / saldo previsto para a janela` (opcional) e regra de agrupamento de lotes de implementação, definindo a ordem de chamada dos candidatos em `Cadastro reserva` da `1ª janela` antes da abertura ou remanejamento de saldo para a `2ª janela` no mesmo exercício.


### 3.8. Especificação de Painéis e Dashboards (Outputs, KPIs e Visualizações)

#### 3.8.0. Diretrizes de Design dos Painéis das Dimensões (3.8.1 a 3.8.7)
Regras de composição visual aplicáveis aos sete painéis das dimensões da internacionalização, para que cada tela responda a perguntas de gestão em uma única dobra, sem sacrificar o detalhamento:
1. **Grade fixa de 4 cards ($2 \times 2$):** cada painel de dimensão apresenta **no máximo 4 cards analíticos** acima das abas. Toda granularidade adicional (listas nominais, matrizes extensas, bases completas) desce para as **abas de registros** do próprio painel, que permanecem inalteradas como fonte de detalhe e exportação.
2. **Uma unidade por escala:** é vedado compartilhar o mesmo eixo entre grandezas de naturezas diferentes (ex.: nº de eventos ao lado de nº de participantes, ou projetos ao lado de redes/consórcios). Quando houver necessidade de comparar grandezas distintas, usar ***small multiples*** (mini-gráficos alinhados pelo mesmo eixo categórico, com escalas próprias) em vez de barras agrupadas na mesma escala.
3. **Sem codificação redundante:** a mesma variável não é representada duas vezes no mesmo painel (ex.: mapa coroplético e ranking de países). Mapas coropléticos são evitados por distorcerem a percepção em função da área territorial do país, sendo substituídos por **barras horizontais ranqueadas** com *pills* de continente e bloco econômico.
4. **Separação entre análise e operação:** cards são superfícies de leitura. Ferramentas de **entrada e edição em lote**, filas de revisão e diretórios nominais de pessoas não ocupam cards analíticos — vivem nas abas de registros, no Painel de Estrutura da Rede (3.8.12) ou em telas de auditoria diagnóstica, e são classificados como **Pós-MVP** quando não bloqueiam a operação.
5. **Comparação entre IES como eixo primário:** por ser a redução de assimetrias entre as instituições o objetivo central do Edital, **ao menos um dos 4 cards de cada dimensão compara as IES da Rede entre si**, com as instituições no eixo categórico e ordenação que torne a assimetria pré-atentiva (barras empilhadas 100%, barras divergentes, *dumbbell* ou *heatmap*).
6. **Leitura pré-atentiva e razão dado-tinta:** priorizar posição e comprimento (barras, pontos em eixo comum) sobre área e ângulo; reservar cor saturada para exceções, alertas e para o recorte de execução (`2026+`); suprimir grades, molduras e rótulos redundantes.
7. **Cada card declara a pergunta que responde:** a especificação de todo card registra explicitamente o campo *Responde* — a decisão de gestão que a visualização sustenta.

#### 3.8.1. Painel de Governança e Compromisso Institucional (Dimensão 1)

##### 1. Filtros do Painel
Barra retrátil de filtros com exibição de *chips* dos filtros ativos e botão para limpar seleção:
* **IES da Rede:** `Todas as IES (com contagem)` ou uma instituição específica da rede.
* **Ano de referência:** `Ano mais recente de cada IES` (padrão) ou um ano específico extraído dos registros de Infraestrutura e Comunicação.
* **Situação do PEI:** `Todas`, `Publicado e integrado ao PDI`, `Publicado (aguardando integração ao PDI)`, `Em elaboração` ou `Não possui`.

##### 2. Roteiro Inicial (Onboarding Guiado) *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*
Exibido quando a base de Governança ainda não possui marcos, itens do plano de governança, riscos, ações de comunicação nem membros de comitê cadastrados, apresentando barra de progresso em 4 etapas:
1. **Infraestrutura das IES:** `X de Y` IES registradas.
2. **Comitê Gestor:** Membros ativos vs. meta paritária de `1 Pró-Reitor` e `1 responsável de RI` por IES.
3. **Prazos da CAPES:** Ação para geração automática dos marcos obrigatórios a partir da data de assinatura do Termo de Outorga.
4. **Plano de Governança:** `X de 7` itens preenchidos.

##### 3. Cards de KPI, Gráficos e Matrizes de Monitoramento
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

##### 4. Registros em Abas (Tabelas Detalhadas)
Conjunto de **8 abas** na base do painel (filtradas pelos seletores globais), com contador por aba e ações de inclusão, edição e exportação: `PEI`, `Infraestrutura`, `Compartilhamento`, `Plano de Governança (X/7)`, `Riscos`, `Comunicação`, `Marcos CAPES` e `Reuniões e Checkpoints`.


#### 3.8.2. Painel de Cooperação e Visibilidade Internacional (Dimensão 2)

##### 1. Filtros do Painel
Barra retrátil com *chips* removíveis dos filtros ativos e botão para limpar tudo:
* **Instituição (IES):** `Todas as IES` ou uma instituição participante da rede.
* **Período (Ano):** `Todos` ou um ano específico de início.
* **Status:** `Todos os status`, `Vigente` ou `Encerrado`.
* **Tema Estratégico:** `Todos os temas` ou um tema com contagem de registros.
* **Filtros cruzados interativos** (ativados ao clicar nas barras, nos *pills* de continente/bloco ou nas séries anuais): `País`, `Continente`, `Bloco Econômico` (`União Europeia`, `BRICS`, `Mercosul`) e `Instrumento`.

##### 2. Roteiro Inicial (Onboarding Guiado) *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*
Quando não há nenhum registro nas frentes da dimensão, o painel apresenta um roteiro em 5 etapas com botões diretos de cadastro:
1. Acordos, convênios e cotutelas
2. Bancas com participação internacional
3. Projetos de cooperação internacional
4. Redes e consórcios internacionais
5. Eventos no exterior e visibilidade

##### 3. Cards de KPI, Mapas e Gráficos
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

##### 4. Registros em Abas (Tabelas Detalhadas)
Conjunto de **5 abas** na base do painel com filtro aplicado, modal de detalhes e ações de cadastro, edição e exclusão: `Acordos e convênios internacionais`, `Bancas com Participação Internacional`, `Projetos de Cooperação Internacional`, `Redes e Consórcios Internacionais` e `Eventos no Exterior e Visibilidade Internacional`.



#### 3.8.3. Painel de Internacionalização do Currículo (IoC) — Dimensão 3

##### Ações da Barra Superior
* **Ver diagnóstico desta dimensão:** Abre janela comparativa por instituição da rede com colunas de `Base`, `Atual`, variação ($\Delta$) e barra visual de `Situação`, linha consolidada de `Média da Rede`, edição direta de notas (`0` a `100`) para perfis autorizados e lista de declarações preenchidas (*Disciplinas em língua estrangeira* e *Períodos letivos apurados*).
* **Menu Cadastrar:** Atalho direto para abertura dos formulários de *Página de PPG em língua estrangeira*, *Disciplina em língua estrangeira* ou *Curso / Iniciativa Multilíngue*.

##### 1. Filtros do Painel
Barra retrátil de filtros com exibição de *chips* removíveis dos filtros ativos, botão para limpar a seleção e integração com os filtros globais de instituição e ano:
* **IES da Rede:** `Todas as IES (com contagem)` ou uma instituição específica da rede.
* **Idioma:** `Todos os idiomas` ou um idioma específico dentre os registrados (`Inglês`, `Espanhol`, `Francês`, `Português (PLE)`, `Alemão`, `Italiano`, `Libras`, `Outro`).
* **Ano:** `Ano mais recente` (padrão para o comparativo de disciplinas; em cursos e iniciativas exibe todos os anos quando não selecionado) ou um ano específico extraído das disciplinas, cursos e iniciativas cadastrados.

##### 2. Roteiro Inicial (Onboarding Guiado) *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*
Exibido quando ainda não há páginas de PPGs, disciplinas nem cursos/iniciativas cadastrados na dimensão, ocultando os demais cards do painel e apresentando um roteiro em 3 etapas com botão direto de cadastro:
1. **Páginas dos PPGs em língua estrangeira** (exibe a contagem de PPGs da rede já disponíveis no sistema) — atalho para cadastro.
2. **Disciplinas em língua estrangeira** — atalho para cadastro.
3. **Capacitação linguística e diversificação curricular** — atalho para cadastro.

##### 3. Cards de KPI, Gráficos e Matrizes de Monitoramento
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

##### 4. Registros em Abas (Tabelas Detalhadas)
Conjunto de **3 abas** na base do painel (filtradas pelos seletores do painel), com contador por aba, campo de busca textual e ações de cadastro e edição:
* **Páginas dos PPGs:** Colunas `PPG`, `IES`, `Nota`, `Idioma`, `Link` e `Data da verificação`.
* **Disciplinas:** Colunas `Disciplina`, `PPG`, `Idioma`, `Ano`, `Semestre` e `Matriculados`.
* **Cursos e iniciativas:** Colunas `Curso / Iniciativa`, `Tipo`, `IES`, `Início`, `Docentes`, `Discentes` e `Técnicos`.




#### 3.8.4. Painel de Internacionalização em Casa (IaH) — Dimensão 4

##### Ações da Barra Superior
* **Ver diagnóstico desta dimensão:** Abre janela comparativa por instituição da rede com colunas de `Base`, `Atual`, variação ($\Delta$) e barra visual de `Situação`, linha consolidada de `Média da Rede`, edição direta de notas (`0` a `100`) para perfis autorizados e status de preenchimento da declaração *Estrangeiros presentes na IES*.
* **Menu Cadastrar:** Atalho direto para abertura dos formulários de *Evento no Campus / Virtual*, *Estrangeiro Presente na IES* ou *Programa / Ação de Acolhimento*.

##### 1. Filtros do Painel
Barra retrátil de filtros com exibição de *chips* removíveis dos filtros ativos, botão para limpar a seleção e integração com os filtros globais de instituição e ano:
* **IES da Rede:** `Todas as IES (com contagem de instituições)` ou uma instituição específica da rede.
* **Ano:** `Ano mais recente / presentes hoje` (padrão que considera o ano mais recente nos eventos, os estrangeiros presentes na data atual e todas as ações de acolhimento) ou um ano específico extraído dos registros de eventos, ações de acolhimento e início de permanência de estrangeiros.

##### 2. Roteiro Inicial (Onboarding Guiado) *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*
Exibido quando ainda não há eventos, estrangeiros presentes nem ações de acolhimento cadastrados na dimensão, ocultando os demais cards e tabelas e apresentando um roteiro em 3 etapas com botão direto de cadastro:
1. **Eventos no campus** — atalho para cadastro.
2. **Estrangeiros presentes** — atalho para cadastro.
3. **Ações de acolhimento** — atalho para cadastro.

##### 3. Cards de KPI, Gráficos e Matrizes de Monitoramento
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

##### 4. Registros em Abas (Tabelas Detalhadas)
Conjunto de **3 abas** na base do painel (filtradas pelos seletores do painel), com contador por aba, campo de busca textual e ações de cadastro e edição:
* **Eventos:** Colunas `IES`, `Evento / Atividade`, `Tipo` (`Seminário`, `Congresso`, `Conferência`, `Reunião da Rede`, `Aula Magna`, `Colóquio`), `Data`, `Público Total` e `Público Int.`.
* **Estrangeiros:** Colunas `IES`, `Nome`, `Categoria` (`Docente`, `Pesquisador`, `Pós-graduando`, `Técnico`), `País de Origem`, `Vínculo` (`Contratado no Quadro`, `Pós-Doutorado`, `Matriculado Regular`, `Cooperação sem Bolsa`, `Visitante Convidado`, `Mobilidade Formal`, `Outro`), `Desde` e `Até`. *(As linhas com `Vínculo = Mobilidade Formal` são originadas na **Dimensão 5** (`Formulários 5.3 e 5.4`) e exibidas nesta aba em **modo somente leitura**, sem edição ou exclusão local, e **não** compõem os totais do **Card 2 — Estrangeiros Ativos no Campus por IES e Perfil**, cuja regra de apuração desconsidera vínculos de mobilidade formal.)*
* **Acolhimento:** Colunas `IES`, `Programa / Ação de Acolhimento`, `Eixo` (`Moradia (ALJ)`, `Auxílio (AUX)`, `Psicossocial (PSI)`, `Português (PLE)`, `Migração (VAM)`), `Periodicidade`, `Unidade Responsável`, `Atendidos` e `Início`.



#### 3.8.5. Painel de Mobilidade Acadêmica Internacional — Dimensão 5

##### Ações da Barra Superior
* **Ver diagnóstico desta dimensão:** Abre janela comparativa por instituição da rede com colunas de `Base`, `Atual`, variação ($\Delta$) e barra visual de `Situação`, linha consolidada de `Média da Rede`, edição direta de notas (`0` a `100`) para perfis autorizados e status de preenchimento da declaração *Linha de Base de Mobilidade Agregada (2017–2024)*.
* **Menu Cadastrar:** Atalho direto para abertura dos formulários de *Linha de Base (Agregada)*, *Chamada Interna de Mobilidade* ou *Afastamento / Concessão*.

##### 1. Filtros do Painel
Barra retrátil de filtros com exibição de *chips* removíveis dos filtros ativos, botão para limpar a seleção, integração com o filtro global de instituição e filtros cruzados acionados por clique nos gráficos (`recorte temporal`, `fluxo`, `IES`, `PPG`, `continente` e `modalidade`):
* **Recorte Temporal (Escopo Principal):** Alternância entre `Execução do Projeto (2026+)` (**padrão** na fase de execução), `Linha de Base (2017–2024)` e `Ambos` — aplicando o recorte selecionado aos gráficos de fluxo, IES, destino/origem, modalidades e formato.
* **IES da Rede:** `Todas as IES (com contagem de instituições)` ou uma instituição específica da rede.
* **Programa de Pós-Graduação (PPG):** `Todos os PPGs` ou um PPG específico vinculado à rede.
* **Sentido do Fluxo:** `Todos os Fluxos (IN + OUT)`, `OUT — Saída (Brasileiro no Exterior)` ou `IN — Entrada (Estrangeiro no Brasil)`.
* **Continente / Bloco:** `Todos os Continentes / Blocos`, `Europa`, `América Latina e Caribe`, `América do Norte`, `África`, `Oceania` ou `Ásia`.
* **Modalidade de Bolsa:** `Todas as Modalidades` ou agrupamento de modalidades organizado em `Saída (OUT)` e `Entrada (IN)`.

##### 2. Roteiro Inicial (Onboarding Guiado) *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*
Exibido quando não há registros na linha de base nem na execução (cotas, seleções internas, bolsas, afastamentos ou missões), ocultando os demais painéis e tabelas e apresentando um roteiro em 3 etapas com botão direto de cadastro:
1. **Linha de base (2017–2024)** — atalho para cadastro.
2. **Seleções internas e chamadas** — atalho para cadastro.
3. **Afastamentos, concessões e missões** — atalho para cadastro.

##### 3. Cards de KPI, Gráficos e Matrizes de Monitoramento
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

##### 4. Registros em Abas (Tabelas Detalhadas)
Seção recolhível na base do painel com barra unificada de busca textual, menu de exportação (`Excel (.xlsx)` e `CSV (.csv)`), menu de cadastro e **4 abas** (filtradas pelos seletores do painel) com contador dinâmico por aba:
* **Afastamentos e bolsas (Execução):** Colunas `Beneficiário`, `IES`, `PPG`, `Categoria`, `Fluxo`, `Modalidade da Concessão`, `País`, `Duração`, `Início`, `Fim` e `Situação`.
* **Missões de trabalho:** Colunas `Título da Missão`, `Participante`, `IES / Nível`, `Âmbito` (`Internacional` / `Nacional`), `Destino`, `Fonte` (`CAPES`, `FAP`, `Contrapartida da IES`, `Outra`), `Duração (dias)`, `Valor Total (R$)` e `Situação`.
* **Seleções e cotas:** Colunas `Edital`, `Título da Chamada`, `IES`, `Fluxo`, `Modalidade`, `Cotas / Vagas`, `Situação`, `Publicação`, `Resultado` e `Edital (link)`.
* **Linha de base (2017–2024):** Colunas `IES`, `Fluxo`, `Modalidade`, `País`, `Continente / Região`, `BRICS`, `Bolsas Totais`, `Bolsas CAPES`, `Outras Agências` e `Período`.





#### 3.8.6. Painel de Produção Intelectual Internacionalizada — Dimensão 6

##### Ações da Barra Superior
* **Como a nota é calculada?:** Abre janela explicativa com a **metodologia de pontuação da plataforma** para a dimensão (indicador gerencial interno, distinto dos critérios oficiais de avaliação da CAPES), detalhando a composição adotada pelo sistema (peso de **60 pontos** para Coautoria Internacional normalizada pela referência OCDE de 50% e peso de **40 pontos** para Veículo Internacional), os períodos de avaliação e exemplos práticos.
* **Ver diagnóstico desta dimensão:** Abre janela comparativa por instituição da rede com colunas de `Base`, `Atual`, variação ($\Delta$) e barra visual de `Situação`, linha consolidada de `Média da Rede`, edição direta de notas (`0` a `100`) para perfis autorizados e atalho para a explicação do cálculo.
* **Botão Cadastrar:** Atalho direto para abertura do formulário de *Produção Intelectual em Colaboração Internacional*.
* **Botão de Filtros:** Expande/recolhe a barra de filtros exibindo o contador de filtros ativos.

##### 1. Filtros do Painel
Barra retrátil de filtros com botão para limpar a seleção, integração com os filtros globais e filtros cruzados por clique nas tabelas e séries:
* **Rede / Instituição (IES):** *Pills* clicáveis para `Toda a Rede` ou uma instituição específica participante (destacando de forma atenuada as instituições que não integram diretamente o tema estratégico selecionado).
* **Tema Estratégico:** `Todos os Temas Estratégicos (com contagem)` ou um tema estratégico específico da rede.

##### 2. Roteiro Inicial (Onboarding Guiado) *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*
Exibido quando não há registros na linha de base agregada, na série anual nem nas produções cadastradas, ocultando os demais cards e tabelas e apresentando um roteiro em 2 etapas:
1. **Produções em colaboração internacional** — atalho para cadastrar produção.
2. **Diagnóstico das IES e critérios da Nota D6 (índice da plataforma)** — atalho para abrir o diagnóstico da dimensão.

##### 3. Cards de KPI, Gráficos e Matrizes de Monitoramento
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

##### 4. Registros em Abas (Indicadores por IES, Base de Produções e Propriedade Intelectual)
Conjunto de **3 abas** na base do painel (priorizando por padrão o recorte da **Execução `2026+`** nos indicadores operacionais de coautoria e Código 001):
* **Desempenho por IES (com contador de instituições):** Tabela ranqueada pela `Nota D6` (índice gerencial da plataforma; clicável por linha para focar o painel em uma instituição específica), exibindo `Instituição (IES)`, `Produções`, `Coautoria internacional (meta 50%)` (barra visual com marcador da referência adotada), `Veículo internacional` (barra visual), `Sem evidência`, `Destaques` e `Nota D6`, além da linha consolidada da Rede.
* **Base de produções (com contador de resultados):** Barra própria de filtros (`Instituição (IES)`, `Ano` de `2017` a `2026+` com foco padrão na execução, `Buscar por título do artigo`, opção `Apenas coautoria int.` e botão `Filtrar`) e tabela paginada (15 registros por página) com colunas `Título da Produção` (com link externo e sinalização de `Sem evidência de internacionalização` ou `Sem Código 001` na execução), `Veículo / Periódico`, `IES`, `Ano`, `Coautoria int.` (com países) e `Veículo int.` (com país).
* **Propriedade intelectual (`Formulário 6.2`):** Tabela com colunas `Tipo`, `Título`, `Nº de Depósito`, `Órgão / País`, `IES`, `Status`, `Comunicação CAPES`, `Lattes` e ações de cadastro/edição.


#### 3.8.7. Painel de Ações com o Setor Não Acadêmico — Dimensão 7

##### Ações da Barra Superior
* **Ver diagnóstico desta dimensão:** Abre janela comparativa por instituição da rede com colunas de `Base`, `Atual`, variação ($\Delta$) e barra visual de `Situação`, linha consolidada de `Média da Rede`, edição direta de notas (`0` a `100`) para perfis autorizados e status de preenchimento da declaração *Integração com a sociedade civil*.
* **Menu Cadastrar:** Atalho direto para abertura dos formulários de *Parceria Intersetorial Ativa* ou *Produção / Tecnologia de Impacto Social*.
* **Botão de Filtros:** Expande/recolhe a barra de filtros exibindo o contador de filtros ativos.

##### 1. Filtros do Painel
Barra retrátil de filtros com exibição de *chips* removíveis dos filtros ativos, botão para limpar a seleção, integração com os filtros globais de instituição e tema, e filtros cruzados acionados por clique na síntese, nos gráficos de barras e na matriz IES $\times$ Tema:
* **IES da Rede:** `Todas as IES (com contagem de instituições)` ou uma instituição específica da rede.
* **Tipo de Parceiro:** `Todos os Tipos de Ator`, `Sociedade Civil Organizada`, `Governo & Órgãos Públicos`, `Empresas & Setor Produtivo`, `Terceiro Setor & Fundações`, `Polos de Inovação & Parques`, `Polos de Desenvolvimento` ou `Instituições Culturais`.
* **Tema Estratégico:** `Todos os Temas Estratégicos (com contagem)` ou um tema estratégico específico da rede.
* **Alcance:** `Nacional e internacional`, `Somente internacionais` ou `Somente nacionais`.
* **Eixo de atuação** (ativado via filtro cruzado nos gráficos): Um dos **9 eixos do Anexo III**.

##### 2. Roteiro Inicial (Onboarding Guiado) *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*
Exibido quando ainda não há parcerias nem produções de impacto social cadastradas na dimensão, ocultando os demais painéis e tabelas e apresentando um roteiro em 2 etapas com botão direto de cadastro:
1. **Parcerias e acordos intersetoriais** — atalho para cadastro.
2. **Produções e tecnologias de impacto social** — atalho para cadastro.

##### 3. Cards de KPI, Gráficos e Matrizes de Monitoramento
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

##### 4. Registros em Abas (Tabelas Detalhadas)
Seção unificada na base do painel com barra de busca textual, menu de exportação (`Excel (.xlsx)` e `CSV (.csv)`), menu `Cadastrar`, expansão por clique de textos longos e **2 abas** (filtradas pelos seletores do painel) com contador dinâmico por aba:
* **Parcerias e Acordos Ativos:** Colunas `Parceiro`, `Tipo`, `IES`, `Tema`, `País`, `Eixos` e `Justificativa / Objeto`.
* **Produções e Integrações de Impacto Social:** Colunas `Título`, `IES`, `Tipo`, `Parceiro`, `Ano` e `Impacto Gerado`.




#### 3.8.8. Painel Executivo de Acompanhamento da Rede (`/painel/`)

##### Ações da Barra Superior e Contexto de Filtros
* **Exportar PDF:** Gera e baixa a versão em PDF do painel executivo completo (expandindo automaticamente o detalhamento de conformidade durante a geração).
* **Filtros:** O painel não possui barra de filtros própria no corpo da página, respondendo diretamente aos filtros globais de contexto da plataforma quando acionados.

##### 1. Apresentação e Linha do Tempo da Rede (Topo)
* **Identidade da Rede:** Período de vigência previsto, nome da rede, resumo quantitativo (total de instituições, regiões do país representadas, temas estratégicos e programas de pós-graduação) e listagem das siglas das instituições participantes (com a coordenadora destacada primeiro).
* **Régua do Projeto (Linha do Tempo):** Linha do tempo horizontal derivada do Termo de Outorga, Ata Inicial e marcos cadastrados da rede, exibindo marcador de `Hoje`, pontos diferenciados por situação (`concluído`, `próximo prazo` e `pendente`), indicação em destaque do próximo prazo e data de encerramento da vigência.

##### 2. Roteiro Inicial (Onboarding Guiado) *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*
Exibido quando a rede ainda não possui notas de diagnóstico, temas, orçamento, marcos nem registros nas dimensões, ocultando os blocos de indicadores e apresentando barra de progresso em 4 etapas com links diretos:
1. **IES da rede e vigência** (indica quantas instituições já estão cadastradas) — atalho para *Estrutura da Rede*.
2. **Governança da rede** — atalho para o painel de *Governança*.
3. **Temas estratégicos e Plano de Ação** — atalho para o *Plano de Ação*.
4. **Orçamento aprovado** — atalho para o *Orçamento*.

##### 3. Cards de KPI, Gráficos e Matrizes de Monitoramento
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




#### 3.8.9. Painel de Orçamento e Execução Financeira (`/orcamento/`)

##### Ações da Barra Superior e Navegação Principal
* **Abas principais na barra superior:** Alterna entre `Rubricas`, `Pedidos` (com contador total de pedidos), `Repasses & Execução` (`AUXPE / Cartão BB / GRU`) e `Contrapartidas & FAPs` (com contador somado de contrapartidas e aportes de FAP).
* **Botões de ação rápida:** `Indicação de Bolsa`, `Solicitação de Custeio`, `Registrar Despesa` e botão para expandir/recolher os filtros (exibindo o contador de filtros ativos).

##### 1. Aba Rubricas (Orçamento e Execução)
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

##### 2. Aba Pedidos (Central de Solicitações e Aprovações)
* **Roteiro Inicial** *(Pós-MVP — substituído no MVP pelo onboarding único do Painel de Estrutura da Rede, 3.8.12)*: Exibido quando ainda não há pedidos cadastrados, apresentando 2 etapas com botões diretos (`Solicitações de custeio` e `Indicação de bolsas`, além do atalho `Beneficiários` para perfis autorizados).
* **Blocos de Monitoramento e Tabelas:**
  * **Aguardando aprovação:**
    * *KPI:* Contador de pedidos pendentes (`N pendentes`).
    * *Tabela:* Colunas `Código`, `Solicitante` (com instituição e projeto), `Item` (com rubrica), `Valor`, `Justificativa` e ações (`Detalhes`, `Aprovar` e `Rejeitar` para perfis aprovadores, ou *badge* `Em análise` + `Detalhes` para os demais perfis).
  * **Histórico de pedidos:**
    * *Filtros próprios e Atalho:* Busca textual (código, solicitante, item ou IES), filtro de status (`Todos os status`, `Aprovado`, `Em execução`, `Prestação pendente`, `Concluído`, `Rejeitado / Devolvido`), contador de pedidos e link `Beneficiários` (para perfis de plataforma, comitê administrativo ou comitê gestor).
    * *Tabela:* Colunas `Código`, `Data`, `Solicitante`, `Item`, `Valor`, `Devolvido`, `Status` (*badge* colorido) e botão `Detalhes`.
  * **Painel Lateral de Detalhes do Pedido:** Aberto ao clicar em `Detalhes`, exibindo código, valor solicitado, solicitante, IFES/Rede, rubrica, status, projeto/tema, justificativa e motivo da rejeição (quando aplicável).

##### 3. Aba Contrapartidas & FAPs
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


##### 4. Aba Repasses & Execução (`Formulários 9.5, 9.6, 9.10 e 9.11`)
* **KPIs e Monitoramento do Cartão BB Pesquisa/CAPES:**
  * Totais consolidados de `Repassado`, `Executado`, `Saldo em Conta / Cartão` e `Devolvido via GRU`, além de medidores de uso frente aos tetos operacionais do Cartão BB (`saques/dia` e `R$ 40.000/mês`; `boletos/GRU em TAA` e `R$ 120.000/mês`; prazo de `Habilitação para uso no exterior`).
* **Tabela de Repasses Financeiros (`Form 9.5`):**
  * Colunas `Instrumento` (`AUXPE`, `TED`, `Convênio`), `Nº do Instrumento / Processo`, `Destinatário` (`Comitê Gestor` / `IES` / `Tema / Projeto`), `Exercício`, `Valor Líquido (R$)`, `Vigência`, `Prazo de Prestação de Contas`, `Situação` e ações (`Editar`, `Registrar Despesa`, `Registrar Devolução GRU`).
* **Extrato de Despesas e Devoluções (`Forms 9.6 e 9.11`):**
  * Filtros por `Repasse`, `Subrubrica`, `Meio de pagamento`, `Exercício` e `Situação da prestação`;
  * Tabela de despesas com `Data`, `Favorecido (CPF/CNPJ)`, `Subrubrica`, `Meio de Pagamento`, `Valor (R$)`, `Nota Fiscal (PDF)`, status de conformidade e ações (`Editar`, `Prestar Contas — Form 9.10`), além da sub-tabela de **Devoluções via GRU (`Form 9.11`)** com `Nº GRU`, `Motivo`, `Valor (R$)`, `Data` e `Comprovante (PDF)`.


#### 3.8.10. Painel de Relatórios e Prestação de Contas (`/relatorios/`)

##### Visibilidade por Perfil e Contexto
A tela adapta sua exibição conforme o perfil de acesso: perfis de gestão e plataforma visualizam o bloco de **Prestação de Contas e Entregas à CAPES**, enquanto perfis solicitantes da rede visualizam o bloco de **Solicitações Individuais** (`Comitê Gestor` e `Comitê Administrativo` visualizam ambos). Responde aos filtros globais de contexto da plataforma.

##### 1. Bloco de Prestação de Contas e Entregas à CAPES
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

##### 2. Bloco de Solicitações Individuais (Meus Pedidos)
* **Exportação:** Menu para exportar os pedidos do usuário em `Excel (.xlsx)`, `CSV (.csv)` ou `PDF com todos (.pdf)`.
* **Cards de KPI (5 Indicadores):** `Total de Solicitações` (excluindo rascunhos), `Montante Solicitado` (soma acumulada), `Aprovados`, `Em Análise` e `Período` (intervalo entre a primeira e a última solicitação).
* **Tabela Detalhada:** Colunas `#`, `Pedido` (item/rubrica, código e beneficiário), `Aberto em`, `Valor`, `Situação` (*badge* colorido) e botão `PDF` para emissão do dossiê individual completo.


#### 3.8.11. Painel de Plano de Ação, Temas Estratégicos e Projetos (`/plano-acao/`)
* **Escopo e Formulários Integrados:** Consolida a gestão executiva dos **Formulários 8.1, 8.2 e 8.3** (`Ações`, `Temas Estratégicos` e `Projetos de Cooperação`), respondendo aos filtros globais e filtros próprios por `Tema`, `IES`, `Status` e `Marco de Avaliação`.
* **Cards de KPI e Alertas de Metas:**
  * *Atingimento de Metas (2º e 5º Ano — Trava de 80%):* Barra de progresso e indicadores por Tema comparando metas cumpridas frente à exigência mínima de **80%** na Avaliação Intermediária (2º ano) e na Avaliação Final (5º ano), sinalizando ações sem justificativa de não execução quando abaixo do limiar.
  * *Alertas de Prazo e Atraso:* Destaca ações vencidas ou em atraso frente à data-limite cadastrada e projetos com afastamento/impedimento de coordenador ou pendência de declarações obrigatórias do Anexo X.
* **Visões em Abas:**
  1. *Temas Estratégicos (`Form 8.2`):* Lista de temas com coordenador, CPF/vínculo validados, PPGs vinculados, alinhamento ODS/Anexo IV, orçamento alocado e AUXPE.
  2. *Plano de Ação (`Form 8.1`):* Tabela de ações com `Tema`, `Título`, `IES Responsável`, `Tipo`, `Prazo`, `Progresso (%)`, `Orçamento Agregado`, `Situação` e ações (`Editar`, `Atualizar Progresso`).
  3. *Projetos da Rede (`Form 8.3`):* Tabela de projetos com `Tema`, `Título`, `IES Executora`, `Coordenador`, `Nº AUXPE`, `Vigência`, `Conformidade Anexo X` e ações (`Editar`, `Registrar Ocorrência — Form 9.12`).


#### 3.8.12. Painel de Estrutura da Rede e Comitês (`/estrutura/`)
* **Escopo e Formulários Integrados:** Centraliza a configuração institucional da Rede, consolidando **Formulários 10.1 a 10.10** (incluindo os modos rápidos de `8.2`, `9.1` e o formulário unificado `1.8`).
* **Onboarding Único da Rede (MVP):** Barra de progresso inicial consolidada (substituindo roteiros fragmentados nos painéis individuais no MVP) guiando: (1) Vigência (`2026–2031`) e IES participantes; (2) Termos de Adesão/Outorga (`Anexos VIII e IX`); (3) Comitê Gestor e Administrativo (paridade por IES); (4) Temas e PPGs vinculados; e (5) Rateio Orçamentário e Janelas de Indicação.
* **Blocos e Abas de Gestão:**
  1. *IES, Vigência e Composição Regional (`Forms 10.1 e 10.2`):* Vigência da Rede, papel (`Coordenadora` vs. `Associadas`), validação automática da composição regional conforme porte (`4 IES: ≥ 3 regiões`; `5–6 IES: ≥ 4 regiões`; presença em `N/NE/CO`) e status de PEI.
  2. *Comitês, Membros e Mandatos (`Forms 1.8, 10.8 e 10.9`):* Controle de paridade do Comitê Gestor (`1 Pró-Reitor + 1 RI` por IES), designação documental (alerta de 3 dias), atas/reuniões (`Form 1.8`) e fluxo de encerramento de mandato (`Form 10.9`) com cobrança de prestação de contas para Pró-Reitores (item 17.5). Inclui o **diretório nominal de Pessoas da Rede** (realocado do Painel de Governança): `N` pessoas com acesso ativo, busca por nome, IES, cargo ou e-mail, *chips* de filtro rápido por papel (`Todos`, `Comitê Gestor`, `Comitê Administrativo`, `Coordenação de Tema`, `Representante de Programa`, `Responsável pelo Plano de Ação`, `Beneficiário`) e lista expansível com iniciais, instituição, cargo/papel, e-mail e cópia rápida de e-mail.
  3. *Temas, PPGs e Janelas (`Forms 8.2, 10.4 e 10.10`):* Vinculação de PPGs com trava para `Nota A` sem validação 2021–2024 e bloqueio de PPGs em desativação/desativados, sinalização de `IDH-M ≤ 0,699`, e parametrização de datas/cotas da `1ª` e `2ª janela` de bolsas (`Form 10.10`).
  4. *Termos e Rateio Orçamentário (`Forms 9.1 e 10.6`):* Gestão dos Termos de Adesão/Outorga — com o marco base para cálculo dos prazos da CAPES contado **exclusivamente a partir do `Termo de Outorga da Rede (Comitê Gestor)`** (Edital item 25.3), e não dos Termos de Adesão — e rateio orçamentário por exercício/rubrica.


#### 3.8.13. Painel de Gestão de Beneficiários e Workspace do Beneficiário (`/beneficiarios/` e `/minhas-bolsas/`)
* **Visão de Gestão de Beneficiários (`/beneficiarios/` — perfis gestores e comitês):**
  * *Filtros e KPIs:* Busca por nome/CPF/ORCID, filtros por `IES`, `PPG`, `Categoria`, `Modalidade`, `Status cadastral` (`Aguardando beneficiário`, `Completo`, `Pendente seguro-saúde`, `Em interstício`, `Prestação pendente`) e indicadores de cobertura de diversidade e conformidade LGPD.
  * *Tabela Nominal:* Exibe `Beneficiário`, `IES / PPG`, `Modalidade / Missão`, `Dados Bancários & LGPD` (`Form 9.9`), `Seguro-Saúde (30 dias)`, `Retorno (60 dias) / Interstício OUT` e `Prestação de Contas / GRU`, com acesso ao dossiê e histórico de ocorrências (`Form 9.12`).
* **Workspace do Beneficiário (`/minhas-bolsas/` — perfil Beneficiário):**
  * *Acompanhamento da Concessão:* Visão exclusiva para o bolsista ou participante indicado acompanhar o status da indicação (`Aguardando Beneficiário` → `Em Análise` → `Aprovado / Em Vigência`), vigência, valores previstos, prazos críticos (envio de apólice de seguro-saúde em até `30 dias` da chegada; retorno em até `60 dias`; contagem de interstício em bolsas `OUT` e aviso de atualização cadastral em `10 dias` após retorno).
  * *Ações Diretas do Beneficiário:* Preenchimento/atualização do **Formulário 9.9** (dados pessoais, bancários, LGPD, diversidade, titulação e anexos), solicitação de afastamento extraordinário ou comunicação de interrupção/desistência (**Formulário 9.12**) e envio de relatório técnico/comprovantes de prestação de contas individual ou GRU (**Formulários 9.10 e 9.11**).


---

## 4. Regras de Negócio e Dados

### 4.1. Regras de Negócio Críticas e Validações Automáticas (Fase de Execução)
Como as Redes já estão aprovadas, o motor de regras do Qaleph Global atua para prevenir glosas financeiras, inconsistências acadêmicas e descumprimento de prazos normativos da CAPES:

#### A. Elegibilidade e Restrições de Beneficiários e Coordenadores
1. **Vedação ao Nepotismo e Autoindicação (Anexo X e Edital Itens 17.5 a 17.7):**
   * O sistema deve barrar a indicação de bolsistas ou contratação de serviços (inclusive aquisição de produtos/serviços de empresas cujos sócios sejam parentes) de pessoas físicas/jurídicas que possuam vínculo de cônjuge, companheiro ou parentesco (até 3º grau) com o coordenador do projeto, equipe de seleção ou portador do AUXPE.
   * Coordenador de projeto não pode indicar a si próprio como beneficiário de bolsa no projeto que coordena (mesmo que deixe a coordenação).
   * **Vedações e Obrigações para Pró-Reitores (Comitê Gestor — Edital, itens 17.5 a 17.7):**
     * *Vedação a bolsas (item 17.7):* O Pró-Reitor (membro do Comitê Gestor) não pode indicar a si próprio nem se candidatar a qualquer modalidade de bolsa no âmbito do projeto enquanto ocupar o cargo (permitida apenas a participação em **missões de trabalho** custeadas com recursos de custeio).
     * *Impedimento em avaliação seletiva (item 17.6):* O Pró-Reitor não pode atuar como avaliador em nenhuma etapa de processo seletivo no qual concorra como coordenador de projeto de pesquisa em cooperação internacional.
     * *Prestação de contas ao fim do mandato (item 17.5):* Ao encerrar o mandato ou desligar-se da função na instituição (Formulário 10.9), o sistema deve registrar e cobrar a prestação de contas à CAPES referente aos recursos geridos no período.
2. **Limite de Coordenação de Projeto (Anexo X):** Um pesquisador não pode figurar simultaneamente como coordenador de mais de um Projeto de Cooperação no âmbito do mesmo programa.
3. **Regras Específicas por Perfil/Vínculo (FAQ e Anexo I):**
   * **Pós-graduandos (Mestrado e Doutorado — Alteração do Anexo I, item 27):** São elegíveis discentes regularmente matriculados em PPG *stricto sensu* de **mestrado ou doutorado** relacionado na proposta de Rede aprovada; a trava exclusiva para **doutorado** deve ser mantida apenas nas modalidades *Doutorado Sanduíche* (*outbound*) e *Doutorado Sanduíche no Brasil* (*inbound*).
   * **Docentes Aposentados:** Elegíveis *apenas* como beneficiários de **missões de trabalho** (se integrarem formalmente o corpo docente de PPG da Rede). O sistema deve bloquear a indicação de aposentados para **bolsas de estudo** ou **coordenação de projeto**.
   * **Titulação de Professor Visitante (Exterior):** Validar data de doutoramento para enquadramento: **Júnior** (titulado há até 10 anos) vs. **Sênior** (titulado há mais de 10 anos).
   * **Vedação de Capacitação Linguística:** Na modalidade *Capacitação de Curta Duração*, bloquear cursos de idiomas.
4. **Não Acúmulo de Bolsas e Interstício (Anexos XI e XII):**
   * Alertar/bloquear acúmulo com outra bolsa pública federal de mesmo nível.
   * **Interstício exclusivo para bolsas `OUT` (Anexo XI):** Após o término de bolsa no exterior (`OUT`), calcular automaticamente o **período de interstício** obrigatório no Brasil (igual ao tempo de financiamento concedido, contado a partir da data de retorno, que deve ocorrer em até 60 dias após o fim da bolsa), impedindo nova saída incompatível. Bolsistas estrangeiros das modalidades **`IN` (Brasil — Anexo XII)** devem retornar ao país de origem em até 60 dias, mas **não cumprem interstício no Brasil**.
5. **Elegibilidade de PPGs em Execução (FAQ / Alteração Edital):**
   * PPGs em desativação ou desativados são bloqueados.
   * PPGs com conceito "A" na proposta só podem receber fomento após comprovação de nota $\ge 3$ na Avaliação Quadrienal (2021–2024).

#### B. Regras de Duração, Fracionamento e Benefícios de Bolsas
1. **Limites de Vigência por Modalidade (Edital Item 13.3 e 13.4):**
   * *Doutorado Sanduíche (Exterior):* 4 a 9 meses.
   * *Professor Visitante Sênior / Júnior (Exterior):* 2 a 10 meses.
   * *Capacitação de Curta Duração (Exterior):* **15 a 90 dias** (equivalente a 15 dias a 3 meses — única modalidade cuja duração é capturada em dias; ver *Unidade de Medida e Conversão Canônica* abaixo).
   * *Professor Visitante no Brasil (Inbound):* Até 12 meses, podendo ser fracionado em **no máximo 3 períodos** dentro de 1 ano (auxílio deslocamento e instalação pagos **apenas uma vez**; mensalidades apenas nos meses de efetiva estadia; estadias $\le 15$ dias computam $0,5$ cota/mensalidade).
   * *Jovem Talento / Pós-Doutorado no Brasil (Inbound):* 6 a 12 meses, renováveis até o teto de 36 meses (respeitando a vigência da Rede).
   * *Doutorado Sanduíche no Brasil (Inbound):* 6 a 10 meses.
   * **Unidade de Medida e Conversão Canônica (parametrização dos Formulários 9.2 e 9.4):** A duração é **capturada na unidade própria da modalidade** — `dias` (inteiro, `15` a `90`) exclusivamente para `Capacitação de Curta Duração`; `meses` (decimal, passo `0,5`) para todas as demais — e **normalizada internamente** em duas grandezas persistidas em conjunto:
     * `duracao_dias_corridos` — base de conferência de vigência e de prazos; e
     * `duracao_mensalidades` — base de cálculo financeiro, obtida pela equivalência **`1 mensalidade = 30 dias corridos`**, arredondada ao passo de `0,5` (meia mensalidade), coerente com a regra de fracionamento do `Professor Visitante no Brasil`, em que estadias $\le 15$ dias computam $0,5$ cota/mensalidade.
     * *Abatimento exato cota → indicação:* a validação de saldo de cotas confronta a `Duração` planejada no **Formulário 9.2** com a `Vigência` indicada no **Formulário 9.4** **sempre na base canônica**, nunca no rótulo exibido, impedindo que uma cota planejada em meses seja abatida por indicação em dias (ou o inverso) com erro de conversão. O consumo é debitado em `duracao_mensalidades` × `Valor unitário (R$)` e bloqueia a indicação quando exceder a `Quantidade` × `Duração` da cota (regra de saldo do item 4.1 C.3).
     * *Exibição:* painéis e exportações apresentam a duração na unidade de origem da modalidade, com a equivalência canônica disponível em *tooltip*, evitando somatórios que misturem dias e meses na mesma coluna.
2. **Seguro-Saúde Obrigatório (Anexos XI e XII):**
   * Para bolsistas no exterior e estrangeiros no Brasil, exigir envio da apólice de seguro-saúde (com cobertura de repatriação funerária e acompanhamento familiar) em **até 30 dias** da chegada ao destino, gerando alerta de suspensão de pagamento em caso de atraso.
3. **Perda de Auxílios por Embarque Antecipado sem Autorização (Anexo XI, Cláusula 4ª, IV; Anexo XII, *Second Clause*, IV):**
   * Alertar e bloquear a concessão de **auxílio deslocamento** e **auxílio instalação** caso o bolsista embarque sem autorização formal da CAPES com mais de **30 dias** de antecedência ao início da bolsa no exterior (`OUT`) ou mais de **60 dias** de antecedência ao início da bolsa no Brasil (`IN`).
4. **Janelas de Indicação de Bolsas (Formulários 9.4 e 10.10):**
   * Exigir vínculo à janela ativa (`1ª janela` ou `2ª janela`) parametrizada por exercício no **Formulário 10.10**, bloqueando submissões fora do período definido e priorizando a chamada do `Cadastro reserva` da `1ª janela` antes da abertura ou realocação de saldo para a `2ª janela`.

#### C. Regras Financeiras, Missões e Vedações de Custeio
1. **Bloqueio de Despesas Vedadas (Edital Item 13.5, Portaria CAPES nº 37/2026 e Manual AUXPE):** O sistema deve impedir o cadastro/aprovação de despesas nas seguintes categorias:
   * Despesas de capital (aquisição de bens permanentes) e obras/reformas;
   * Pró-labore, gratificações ou remunerações a indivíduos com vínculo profissional ativo com IES/IP contemplada/participante (Manual AUXPE, item III);
   * Consultoria, gratificação ou remuneração para apresentação de palestras, conferências, simpósios e workshops, em geral, independentemente de vínculo com a IES/IP (vedado inclusive para palestrantes externos — Manual AUXPE, item IV);
   * Taxas acadêmicas/administrativas (*tuition fees*, *bench fees*), taxas de inscrição em eventos, anuidades ou assinaturas de periódicos;
   * Taxas de gerenciamento ou administração de recursos e pagamento de apoio administrativo com recursos da CAPES (Manual AUXPE, p. 8);
   * Contratação de serviços ou aquisição de produtos de empresas cujos sócios sejam cônjuge, companheiro ou parentes até 3º grau (Manual AUXPE, p. 13);
   * Despesas rotineiras de manutenção institucional (expediente, água, luz, telefone, internet — classificadas como contrapartida obrigatória);
   * Capacitação linguística (cursos de idiomas);
   * Itens não técnicos de eventos (crachás, pastas, certificados, ornamentação, coquetéis, jantares, brindes) e atividades turísticas;
   * Remarcação de passagens, excesso de bagagem, taxas bancárias, multas ou juros.
2. **Regras de Missões de Trabalho (Edital Item 13.2, FAQ CAPES-Global.edu item 25 e Manual AUXPE):**
   * **Duração:** Entre 7 e 20 dias — trava aplicável **exclusivamente às missões internacionais** (Edital item 13.2). Missões **nacionais** (apoiadas por FAP, contrapartida da IES ou outra fonte) não estão sujeitas a esse intervalo e seguem a duração prevista no instrumento de cooperação pactuado com a Rede (**Formulário 5.5**, campo `Âmbito da Missão`).
   * **Público:** Missões custeadas pelo recurso do Comitê Gestor são restritas exclusivamente a membros do Comitê Gestor e Comitê Administrativo.
   * **Missões Nacionais vs. Internacionais:** Verba **CAPES** cobre exclusivamente missões internacionais; missões nacionais (Estado e Município no Brasil) são bloqueadas **apenas** na fonte `CAPES`, sendo admitidas nas fontes `FAP`, `Contrapartida da IES` e `Outra` (Edital nº 13/2025, itens 6.7, 6.8, 12.1.12, 15.1 e 20.3-I).
   * **Cálculo de Diárias:** Aplicar automaticamente **meia diária (0,5)** no primeiro e no último dia de deslocamento da missão, respeitando o teto por grupo de país (Portaria 132/2016) ou Grupo B para estrangeiros no Brasil.
   * **Passagens:** Restritas à classe econômica e tarifa promocional.
3. **Equilíbrio, Execução Financeira e Saldo Orçamentário (Edital Itens 6.2, 8.1, 12.1.19, 13.1 e 14.5; FAQ Item 29; Portaria CAPES nº 37/2026):**
   * Observar as condições gerais para concessão, utilização e prestação de contas de recursos financeiros previstas na **Portaria CAPES nº 37/2026** (em conjunto com as Portarias CAPES nº 59/2013, nº 132/2016 e nº 08/2018 e o Manual AUXPE), aplicáveis aos repasses de Temas/Projetos e aos repasses via AUXPE, TED ou Convênio no âmbito do Comitê Gestor.
   * **Vigência de 5 anos vs. Repasses em 4 anos:** Os projetos possuem vigência de **5 anos (`2026–2031`)**, enquanto os repasses ocorrem nos **4 primeiros anos (`2026–2029`)**, permitindo a execução de saldos remanescentes até o encerramento do 5º ano (`2031`).
   * Bloquear qualquer reserva ou lançamento financeiro superior ao saldo disponível na respectiva **Linha Orçamentária**, apurado como $\text{Saldo Disponível} = \text{Aprovado} - \text{Reservado} - \text{Executado} - \text{Devolvido à CAPES (saldo não executado)}$.
     A parcela `Devolvido à CAPES` entra na fórmula **apenas quando a GRU restitui saldo não executado** (saldo remanescente, desistência ou interrupção). Quando a GRU decorrer de **glosa sobre valor já contabilizado em `Executado`**, o lançamento é marcado como `Devolução de valor já executado` e **não** é subtraído novamente, evitando abatimento em dobro.
   * **Devoluções via GRU não recompõem o Saldo Disponível:** Valores efetivamente devolvidos à CAPES por GRU (**Formulário 9.11**) retornam à União/CAPES e, portanto, **não** voltam a compor o `Saldo Disponível` da Linha Orçamentária; são registrados no campo `Devolvido à CAPES` (**Formulário 9.1**) e, quando referentes a **saldo não executado**, abatidos na fórmula do `Saldo Disponível` acima, reduzindo o valor executável do exercício. Isso difere do **estorno de saldo ainda apenas `Reservado`** (pedido cancelado, glosa ou execução inferior à reserva **antes do desembolso**), que retorna integralmente ao saldo livre da Linha Orçamentária.
   * Monitorar a **Distribuição Equitativa** (Item 14.5), alertando quando um Tema ou o Comitê Gestor não contemplar beneficiários de todas as IES/IP participantes da Rede. O monitoramento é **qualitativo e por alerta**: o teto financeiro (**Itens 14.1 a 14.5**) é global da Rede por exercício (porte agregado e número de instituições), de modo que **não existe teto numérico travado por IES dentro de um Tema** — a justificativa da distribuição é textual, nos campos equivalentes às abas 9.1.4 e 9.2.4 do formulário oficial. A `IES` complementar das linhas de Tema/Projeto (**Formulário 9.1**) serve a esse acompanhamento e à conciliação com o **Formulário 9.3**, nunca como trava de bloqueio.
4. **Vedação de Remanejamento entre Exercícios e Regra de Alteração Interna (FAQ CAPES-Global.edu, item 24; Anexo X, Cláusula Quarta, XVII; Portaria CAPES nº 08/2018):**
   * **Bloqueio de Remanejamento entre Anos/Exercícios:** É vedado o remanejamento de bolsas e recursos de custeio de um exercício financeiro para outro; o sistema deve bloquear a transferência de **planejamento, cotas de bolsa e saldos ainda não repassados** entre anos/exercícios distintos, incluindo a realocação de dotação de um exercício para outro no Plano de Aplicação.
   * **Execução de Saldos já Repassados (não configura remanejamento):** O bloqueio acima **não impede** o lançamento de despesas em exercícios posteriores ao do repasse. Saldos já descentralizados/repassados (AUXPE, TED ou Convênio vigentes) podem ser executados até o encerramento do 5º ano de vigência (`2031`), conforme **Edital item 6.2** e **FAQ CAPES-Global.edu, item 29**. Toda despesa deve ser lançada **vinculada à Linha Orçamentária do exercício que originou o repasse**, preservando a rastreabilidade da dotação de origem — o que o sistema bloqueia é reatribuir a dotação a outro exercício, não executá-la depois.
   * **Alteração Interna em Manutenção de Projeto:** A opção de remanejamento orçamentário aplica-se exclusivamente à alteração interna de despesas na rubrica `Manutenção de projetos` dentro do **mesmo exercício financeiro**, condicionada ao registro obrigatório da autorização prévia e formal da CAPES.
5. **Travas Operacionais do Cartão BB Pesquisa/CAPES (Manual AUXPE, p. 13–15):**
   * Bloquear transferências TED para conta bancária do **mesmo titular** (portador do AUXPE);
   * Validar os tetos operacionais de movimentação: máximo de **5 saques/dia** de até **R$ 1.000,00** cada com teto mensal de **R$ 40.000,00** em TAA BB; pagamento de boletos/títulos/GRU Simples em TAA BB até **R$ 20.000,00/dia** com teto mensal de **R$ 120.000,00**; e TED em TAA BB até **R$ 20.000,00/dia**;
   * Vedar **compras parceladas** e operações na **função débito** (uso restrito à função crédito à vista).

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
   * Comunicação pelo ex-bolsista (`OUT`) de alteração de endereço, telefone ou e-mail após o retorno ao Brasil: **até 10 dias** da ocorrência (Anexo XI, Cláusula 6ª, XXV).
3. **Prestação de Contas dos Instrumentos de Repasse (Portaria CAPES nº 08/2018 e Portaria CAPES nº 37/2026):**
   * Controlar relatórios parciais/finais e prestações de contas anuais/finais dos repasses (AUXPE, TED, Convênio e demais instrumentos) em conformidade com as condições gerais de concessão, utilização e prestação de contas da **Portaria CAPES nº 37/2026** e da **Portaria CAPES nº 08/2018**.

### 4.2. Ciclo de Vida e Máquina de Estados (Pedidos e Prestação de Contas)

#### A. Estados do Pedido (Indicação de Bolsa ou Solicitação de Custeio)
1. **`Rascunho`:** Iniciado pelo solicitante (Representante de PPG, Coordenação de Tema ou Coordenador de Projeto, conforme o item 2.3), ainda editável e sem impacto no saldo orçamentário.
2. **`Aguardando Beneficiário` (apenas Bolsas):** Após a indicação pelo PPG, o sistema aguarda o bolsista preencher seus dados e anexar documentos. Ainda não bloqueia saldo.
3. **`Enviado / Em Análise`:** Submetido para avaliação do aprovador competente: **Coordenação de Tema** para bolsas de cotas alocadas em Tema ou Projeto; **Comitê Administrativo** para pedidos de custeio e para bolsas de cotas alocadas diretamente no **Comitê Gestor** (item 3.3 A.4).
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
4. **`Concluído / Aprovado`:** Prestação de contas validada. **Regra de Saldo:** O valor efetivamente gasto é consolidado como **Executado** e a diferença entre o valor *Reservado* e o *Executado* é baixada da reserva. Essa diferença **retorna ao `Saldo Disponível` da Linha Orçamentária somente quando não tiver sido restituída à CAPES**: se o saldo remanescente foi devolvido via GRU (**Formulário 9.11**), o valor é registrado em `Devolvido à CAPES` e permanece **fora** do `Saldo Disponível`, pois o recurso retornou à União/CAPES (ver 4.1 C.3).



### 4.3. Histórico de Alterações e Trilha de Auditoria
O sistema manterá uma trilha de auditoria imutável (*audit log*) para garantir rastreabilidade administrativa, financeira e conformidade com a LGPD, registrando obrigatoriamente:
* **Mutações de Dados Críticos:** Criação, edição e exclusão lógica de registros financeiros (linhas orçamentárias, despesas, devoluções), indicações de bolsas, solicitações de custeio, cadastros de dimensões e alterações de permissões de usuários.
* **Transições de Status e Aprovações:** Histórico cronológico completo de mudanças na máquina de estados (quem enviou, devolveu, aprovou, interrompeu ou validou a prestação de contas), acompanhado de data/hora, perfil atuante e parecer/justificativa.
* **Rastreamento de Acesso a Dados Sensíveis (LGPD):** Registro de visualização e exportação de dados pessoais sensíveis ou bancários dos beneficiários.
* **Metadados de Auditoria:** Cada evento armazenará identificador do usuário, perfil ativo no momento da ação, timestamp (UTC), endereço IP, entidade afetada e valores anteriores/novos (*before/after*).

### 4.4. Matriz Consolidada de Prazos, Régua de Alertas e Destinatários
Para assegurar uniformidade operacional e evitar glosas ou inadimplência perante a CAPES, o motor de notificações (`APScheduler` + `SMTP` + alertas *in-app*) aplica a régua consolidada abaixo com trava de deduplicação por marco:

| Evento / Obrigação | Prazo Normativo (Base Legal) | Régua de Disparo | Destinatários | Efeito / Trava no Sistema |
| :--- | :--- | :--- | :--- | :--- |
| **Documento de designação de membro** (Comitês e Coordenação de Tema) | **Até 3 dias** após cadastro com opção `"Enviar depois"` (`Form 10.8`) | `D+1`, `D+3` (vencido) | Membro indicado, Comitê Administrativo e Administrador | Sinaliza pendência cadastral no Painel de Estrutura (`3.8.12`). |
| **Atualização de endereço, telefone e e-mail pós-retorno** (bolsas `OUT`) | **Até 10 dias** após o retorno ao Brasil (`Anexo XI, Cláusula 6ª, XXV`) | `D+5`, `D+10` | Ex-bolsista (`OUT`) e Comitê Administrativo | Alerta de conformidade cadastral durante o interstício. |
| **Comunicação de falecimento, incapacidade ou afastamento de Coordenador de Projeto** | **Até 15 dias corridos** da ocorrência (`Anexo X, Cláusula 8ª, Subcláusulas 3ª e 4ª`) | Imediato ao registro + alerta diário até substituição | IES executora, Comitê Gestor e Comitê Administrativo | Exige indicação de substituto (com anuência CAPES) ou devolução do saldo remanescente. |
| **Desistência formal da Rede** após envio do Termo de Outorga pela CAPES | **Até 30 dias** do envio do Termo de Outorga (`Edital, item 25.4`) | `D-10`, `D-3` | Comitê Gestor (todos os integrantes) | Exige ofício assinado com ciência de todos os membros. |
| **Envio da apólice de seguro-saúde** (repatriação funerária e acompanhamento familiar) | **Até 30 dias** da chegada ao país de destino/Brasil (`Anexos XI e XII`) | `D+15`, `D+25`, `D+30` (vencido) | Beneficiário, Coordenação de Tema e Comitê Administrativo | Alerta crítico de risco de **suspensão do pagamento** da bolsa. |
| **Solicitação de viagem/afastamento do bolsista** fora do plano de atividades | **Antecedência mínima de 30 dias** da viagem (`Anexos XI e XII`) | Validação no ato do envio (`Form 9.12`) | Beneficiário, Coordenação de Tema e Comitê Administrativo | Bloqueia pedido fora do prazo mínimo sem justificativa excepcional. |
| **Comunicação de caso fortuito, força maior ou interrupção/desistência** | **Até 30 dias** da ocorrência (`Anexo X, Cl. 7ª`; `Anexo XI, Cl. 9ª`; `Anexo XII, Cl. 7ª`) | `D+15`, `D+25`, `D+30` | Beneficiário / Coordenador, Coordenação de Tema e Comitê Administrativo | Estorno proporcional do saldo reservado e apuração de GRU (`Forms 9.11 e 9.12`). |
| **Relatório final de projeto de pesquisa** em cooperação | **Até 30 dias** após o término da vigência do projeto (`Portaria 08/2018` / `Form 1.7`) | `D-15`, `D-5`, `D+1` (vencido) | Coordenador de Projeto, Coordenação de Tema e Comitê Administrativo | Marca pendência em Relatórios (`3.8.10`) e sinaliza inadimplência do coordenador. |
| **Prestação de contas individual** de bolsa, missão ou pedido de custeio | **Até 30 dias** após retorno ou encerramento da ação (`3.3 A.6`, `4.2 B` e `Portaria 37/2026`) | `D+1` (pós-término), `D+15`, `D+25`, `D+30` | Beneficiário / Responsável pela Ação e Comitê Administrativo | Altera status para `Pendente de Prestação de Contas`; bloqueia novas concessões ao inadimplente. |
| **Início das atividades da Rede e envio da ata da 1ª reunião do Comitê Gestor** | **Até 60 dias** da assinatura e envio do Termo de Outorga (`Edital, item 25.3`) | `D-30`, `D-15`, `D-5`, `D+1` | Comitê Gestor (IES Coordenadora) e Comitê Administrativo | Risco de **suspensão da liberação de recursos** da Rede. |
| **Retorno ao país de origem / Brasil** após término da bolsa ou conclusão das atividades | **Até 60 dias** após o fim da concessão (`Anexos XI e XII`) | `D-30` (do fim da bolsa), `D+30`, `D+45`, `D+60` | Beneficiário, Coordenação de Tema e Comitê Administrativo | Inicia contagem do **interstício** (`OUT`) ou aplica selo `Retorno vencido` (`3.8.5` e `3.8.13`). |
| **Relatórios Anuais (1º e 3º ano) e Avaliação Intermediária (2º ano — meta $\ge 80\%$)** | Término do **1º, 2º e 3º ano** de vigência (`Edital, item 27.3, I e II`) | `D-60`, `D-30`, `D-10` | Comitê Gestor, Comitê Administrativo e Coordenações de Tema | Avaliação Intermediária condiciona a **continuidade do financiamento** da Rede. |
| **Avaliação Final da Rede** (cumprimento de $\ge 80\%$ das metas dos 5 anos) | **Até 90 dias** após o encerramento da vigência da Rede (`Edital, item 27.3, III`) | `D-60`, `D-30`, `D-10` | Comitê Gestor e Comitê Administrativo | Encerramento formal da Rede perante a CAPES. |
| **Prestação de contas anual e final de repasses** (`AUXPE / TED / Convênio`) | Conforme cronograma do instrumento (`Portaria 37/2026` e `Portaria 08/2018`) | `D-60`, `D-30`, `D-15`, `D+1` | Portador do AUXPE / Pró-Reitor (inclusive fim de mandato — `item 17.5`) e Comitê Administrativo | Previne inadimplência institucional e Tomada de Contas Especial (`Edital, item 28.3`). |

---

## 5. Arquitetura, Integrações e Requisitos Não Funcionais

### 5.1. Formato da Aplicação e Interface
* **Plataforma Web Responsiva:** Aplicação web acessível via navegadores modernos (Chrome, Firefox, Edge, Safari) com layout adaptável tanto para uso administrativo intensivo em **desktop** quanto para consultas e envios rápidos pelo beneficiário em **dispositivos móveis** (smartphones e tablets).
* **Suporte Bilíngue (Português / Inglês) no Workspace do Beneficiário (MVP):** Em alinhamento com o *Anexo XII (Grant and Acceptance of Scholarship Agreement)*, o ambiente de acesso do perfil **Beneficiário** (`/minhas-bolsas/`), os formulários de preenchimento individual (**Formulário 9.9 — Cadastro Complementar**, **Formulário 9.10 — Prestação de Contas** e **Formulário 9.12 — Ocorrências**) e os e-mails transacionais direcionados a modalidades *inbound* contarão no MVP com seletor de idioma **Português (PT-BR) / Inglês (EN)**. Os painéis administrativos, financeiros e de governança da Rede permanecem em Português.

### 5.2. Arquitetura Técnica e Stack Tecnológica
O sistema será hospedado em **Máquina Virtual (VM) institucional da universidade**, utilizando conteinerização via **Docker & Docker Compose** com a seguinte topologia e stack:

```text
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
│  (Porta 8000)    │      │  - tabelas relacionais      │
└────────┬─────────┘      │  - Schema 100% tipado (SQL) │
         │                └─────────────────────────────┘
         ▼
┌──────────────────┐
│   APScheduler    │ ───► Coletores (OpenAlex, ORCID, PTAX, ROR, Sucupira, DOU, Dimensões)
└──────────────────┘
```

| Camada | Tecnologia / Especificação |
| :--- | :--- |
| **Backend & API** | Python 3.12, FastAPI, Uvicorn, SQLAlchemy 2.0, Psycopg 3, Alembic |
| **Agendamento & Coletores** | APScheduler, Python (Requests, OpenPyXL, Pillow, NumPy) |
| **Banco de Dados** | PostgreSQL 17 (Alpine) — 87 tabelas relacionais com schema 100% tipado |
| **Servidor Web / Proxy** | Nginx (Alpine) servindo assets estáticos, uploads protegidos e proxy reverso `/api/*` |
| **Frontend** | Vanilla JS (MPA estática), HTML5, CSS3 (layout responsivo e folha A4 para relatórios) — sem build step |
| **Infraestrutura** | Docker & Docker Compose em VM institucional |


### 5.3. Integrações Externas e Coletores de Dados
* **Autenticação Federada:** Google OAuth 2.0 e Microsoft OAuth 2.0 (com suporte planejado para Gov.br em versão futura).
* **Coletores Automatizados (APScheduler):**
  * **OpenAlex e ORCID:** Coleta e atualização automatizada de produção intelectual internacionalizada e coautorias estrangeiras (Dimensão 6).
  * **ROR (Research Organization Registry):** Padronização e enriquecimento cadastral de instituições estrangeiras parceiras.
  * **PTAX (Banco Central do Brasil):** Atualização de cotações cambiais para conversão e referência de auxílios/diárias internacionais.
  * **Plataforma Sucupira (CAPES):** Sincronização de metadados, notas e situação de funcionamento dos Programas de Pós-Graduação (PPGs).
  * **DOU (Diário Oficial da União):** Monitoramento de portarias, extratos e publicações oficiais relacionadas ao Programa CAPES-Global.edu e à Rede.
  * **Verificador de Disponibilidade de URLs (`Status do Link` — Formulário 1.6):** Rotina **assíncrona e periódica** (`APScheduler`, execução **diária** em janela de baixa demanda, com concorrência limitada e *jitter* entre requisições para não sobrecarregar os sites das IES) que percorre as ações de comunicação com `Link da publicação` preenchido e atualiza o campo `Status do Link` e seus derivados:
    * *Método:* requisição **`HEAD`** com `timeout` curto e *fallback* automático para **`GET` parcial** (apenas cabeçalhos/primeiros bytes) quando o servidor não suportar `HEAD` (respostas `405` ou `501`), seguindo redirecionamentos (`3xx`) até um limite definido.
    * *Classificação:* `2xx` (e `3xx` resolvido) → `Ativo`; `4xx` / `5xx`, falha de DNS/TLS ou `timeout` → contabiliza **falha consecutiva**, e o status muda para `Fora do Ar` somente após **2 verificações consecutivas com falha**, evitando alarme por indisponibilidade momentânea. URLs nunca verificadas permanecem em `Não verificado`.
    * *Precedência:* respeita a prevalência temporária da `Marcação manual` (7 dias) definida no **Formulário 1.6**, e registra cada transição de status na trilha de auditoria (**Seção 4.3**).
    * *Contingência:* indisponibilidade da própria rotina **não bloqueia** o cadastro nem a operação do painel — os registros apenas mantêm o último status conhecido, com a data da `Última verificação` exposta na aba `Comunicação` de **3.8.1**, nos termos da política de tolerância a falhas abaixo.
* **Serviço de Mensageria:** Integração com servidor SMTP institucional/transacional para envio de notificações e alertas de prazos.
* **Contingência Manual e Tolerância a Falhas nas Integrações Externas:** Indisponibilidades, limites de requisição ou mudanças de estrutura em serviços externos (`PTAX/BCB`, `OpenAlex`, `ORCID`, `ROR`, `Plataforma Sucupira`, `DOU` e o `Verificador de Disponibilidade de URLs`) **não bloqueiam** a operação do sistema. Toda rotina alimentada por fonte externa dispõe de **fallback manual ou importação assistida via planilha (`CSV` / `XLSX`)** — incluindo digitação manual da taxa de câmbio nos **Formulários 9.3 e 5.5** (registrando fonte e data de referência) quando a API do Banco Central falhar, preenchimento manual de metadados bibliográficos no **Formulário 6.1** quando a consulta por DOI estiver indisponível e carga/atualização em lote de PPGs e produções via planilhas padronizadas.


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
* **Entrega da Primeira Versão (MVP):** **07 de dezembro de 2026**, contemplando a infraestrutura base multi-rede, operação inicial da primeira Rede (6 IES e ~80 usuários), fluxo completo de indicação de bolsas e custeio dos temas, painéis operacionais e carga histórica (2017–2026).

#### Síntese de Priorização (MVP vs. Pós-MVP)
1. **Essenciais para o MVP (`07/12/2026` — Execução e Gestão da Rede):**
   * **Novos fluxos e painéis operacionais:** Cadastro Complementar e Workspace do Beneficiário (**Formulário 9.9** e **3.8.13**), Prestação de Contas Individual / GRU / Ocorrências (**Formulários 9.10 a 9.12**), Painel de Plano de Ação e Projetos (`/plano-acao/`, **3.8.11**), Painel de Estrutura e Comitês (`/estrutura/`, **3.8.12**) e aba `Repasses & Execução` (`AUXPE / Cartão BB / GRU`) em `/orcamento/` (**3.8.9**).
   * **Unificação de formulários duplicados:** Consolidação de `1.8/10.7` (reuniões), `2.1/2.6` (cotutela em acordos), `5.3/5.4/9.4` (ciclo único de bolsas), `5.5/9.3` (aprovação de missão gerando execução), `6.1/7.2` (espelhamento de destaques de impacto), `8.2/10.3` e `9.1/10.5` (modos rápido/completo), além da validação automática simplificada de vedações no **Formulário 9.6**.
   * **Foco na Execução (`2026+`):** Destaque prioritário para o recorte `Execução 2026+`, visibilidade de Missões de Trabalho em **3.8.5** e filtro/agrupamento **Por PPG** em **3.8.5** e **3.8.9**.
   * **Redesenho dos painéis das dimensões para a grade de 4 cards (3.8.0 a 3.8.7):** aplicação das diretrizes de design de painéis em **3.8.1 a 3.8.7**, com realocação das ferramentas operacionais para abas e para o Painel de Estrutura da Rede (os itens decorrentes constam da lista de Pós-MVP abaixo).
   * **Conformidade operacional transversal:** Matriz consolidada de prazos e régua de alertas (**4.4**), regras de acumulação de perfis com segregação de funções e mascaramento de dados sensíveis (**2.3**), suporte bilíngue `PT-BR / EN` no workspace do beneficiário (**5.1**) e *fallback* manual / importação assistida em todas as integrações externas (**5.3**).
2. **Candidatos a Pós-MVP / Simplificação (Não bloqueiam a operação):**
   * Mapa-múndi coroplético interativo com zoom — **descartado** e substituído pelo ranking de países do `Card 2` de **3.8.2** (barras horizontais, sem a distorção de área territorial dos mapas coropléticos);
   * Filas de edição em lote com consulta DOI e simulação de nota em tempo real — realocadas dos cards para as abas de registros: linha de base em **3.8.5** (aba `Linha de base 2017–2024`), base de produções em **3.8.6** (aba `Base de produções`) e eixos do Anexo III em **3.8.7** (aba `Parcerias e Acordos Ativos`);
   * Tela de **auditoria diagnóstica** de **3.8.6** (acessível pela barra superior do painel), reunindo o comparador triplo `Scopus × OpenAlex × Sucupira`, o painel analítico de artigos Scopus (`2017–2024`) e a auditoria de cotas de submissão do Anexo II;
   * Roteiros de *Onboarding Guiado* individualizados em cada um dos 10 painéis (substituídos pelo checklist único inicial no Painel de Estrutura da Rede — **3.8.12**);
   * Diretório nominal de **Pessoas da Rede**, realocado do Painel de Governança (**3.8.1**) para o Painel de Estrutura da Rede (**3.8.12**);
   * Coletores assíncronos contínuos de monitoramento do `DOU` e sincronização automática em lote com `Sucupira`, `ORCID` e `ROR` (substituídos no MVP pela consulta sob demanda por DOI/OpenAlex, API `PTAX/BCB` e importação assistida via `CSV`/`XLSX` — item 3.6.7).


---

## Apêndice A — Glossário e Conceitos do Edital CAPES-Global.edu

### A.1. Estrutura e Governança da Rede
* **Redes Institucionais de Internacionalização:** Conjunto formado por no mínimo 4 e no máximo 6 IES ou IP, localizadas em diferentes regiões do país, com atuação colaborativa em temas estratégicos definidos no âmbito do Programa CAPES-Global.edu.
* **IES/IP Coordenadora:** Instituição responsável pela coordenação da Rede. Deve possuir reconhecido prestígio científico, trajetória consolidada de internacionalização, capacidade técnica/institucional e, no mínimo, um PPG com nota 5, 6 ou 7 com expertise nos temas estratégicos.
* **IES/IP Associada:** Instituição componente da Rede participante da execução das atividades, com PPG recomendado pela CAPES (nota mínima 3) e atuação em pelo menos um dos temas estratégicos.
* **Instituições de Educação Superior (IES):** Instituições públicas ou privadas brasileiras que oferecem PPGs *stricto sensu* recomendados pela CAPES e reconhecidos pelo MEC.
* **Instituições de Pesquisa Brasileiras (IP):** Instituições públicas ou privadas de caráter científico e tecnológico com PPGs *stricto sensu* recomendados pela CAPES e reconhecidos pelo MEC.
* **PPG (Programa de Pós-Graduação):** Programa *stricto sensu* recomendado pela CAPES, reconhecido pelo CNE/MEC e homologado pelo MEC (notas baseadas na Avaliação Quadrienal **2017–2020** para fins de composição e elegibilidade na inscrição da proposta; na fase de execução, aplica-se a Avaliação Quadrienal **2021–2024** para habilitação ao fomento de PPGs com conceito `"A"`, conforme FAQ item 15 e Seção 4.1.A.5).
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
* **Pós-graduandos:** Discentes regularmente matriculados em Programa de Pós-Graduação *stricto sensu* de mestrado ou doutorado relacionado na proposta de Rede aprovada (mantida a exigência de doutorado apenas para as modalidades *Doutorado Sanduíche* e *Doutorado Sanduíche no Brasil*).
* **Técnicos:** Profissionais com vínculo administrativo ou técnico com as instituições da Rede, atuantes em atividades de suporte à pós-graduação e à internacionalização.

### A.4. Modalidades de Bolsas e Missões
* **Capacitação de Curta Duração:** Bolsa para treinamentos e cursos técnicos, científicos ou pedagógicos voltados ao aprimoramento profissional (exceto capacitação linguística), destinada a pós-graduandos, docentes, pesquisadores e técnicos vinculados à proposta.
* **Doutorado Sanduíche:** Bolsa para pós-graduandos de doutorado vinculados a IES/IP brasileira realizarem estágios de curta duração no exterior durante o doutorado (*outbound*).
* **Doutorado Sanduíche no Brasil:** Apoio a pós-graduandos de doutorado residentes no exterior e vinculados a IES estrangeira para estágio em PPG brasileiro (*inbound*).
* **Jovem Talento:** Bolsa para atração de jovens pesquisadores doutores residentes no exterior (brasileiros ou estrangeiros), com produção científica internacional relevante, para atividades no Brasil (*inbound*).
* **Pós-Doutorado com Experiência no Exterior:** Bolsa voltada à atração de doutores residentes no exterior com experiência internacional (brasileiros ou estrangeiros) para atividades acadêmicas no Brasil (*inbound*).
* **Professor Visitante Júnior:** Bolsa para professores doutores brasileiros titulados há até 10 anos, com vínculo empregatício formal na IES/IP participante e vinculados a PPG da Rede.
* **Professor Visitante Sênior:** Bolsa para professores doutores brasileiros com ampla experiência acadêmica, titulados há mais de 10 anos, com vínculo empregatício formal na IES/IP participante e vinculados a PPG da Rede.
* **Professor Visitante no Brasil:** Bolsa para atração de docentes ou pesquisadores doutores residentes e vinculados a instituições no exterior, com reconhecida trajetória acadêmica, para atuação em instituições brasileiras (*inbound*).
* **Missões de Trabalho Internacionais:** Deslocamentos ao exterior realizados por integrantes da Rede para celebração de parcerias, visitas técnicas/de projetos ou apresentação de resultados em eventos científicos.

### A.5. Recursos Financeiros e Rubricas
* **Recursos de Custeio para Ações Institucionais (Comitê Gestor):** Valores destinados à realização de seminários, simpósios, encontros temáticos e missões internacionais no âmbito da Rede. Repassados à IES/IP Coordenadora e Associadas por meio de descentralização orçamentária (TED), transferência voluntária (convênio), **Termo de Outorga de Auxílio Financeiro a Projeto Educacional ou de Pesquisa e Pós-Graduação (AUXPE)** ou outra modalidade de repasse, conforme normas vigentes.
* **Recursos de Custeio para Ações Vinculadas aos Temas e Projetos de Pesquisa:** Valores destinados à execução das atividades de pesquisa vinculadas aos temas da Rede, repassados via Auxílio ao Pesquisador.
* **Recursos para Manutenção de Projetos de Pesquisa em Cooperação Internacional:** Valores destinados à manutenção e execução das atividades dos projetos de pesquisa da Rede, repassados via Auxílio ao Pesquisador.
* **Despesas de Capital:** Gastos com aquisição de bens permanentes ou obras — **expressamente vedados** neste Programa.

### A.6. Diretrizes Transversais e Referências
* **Assimetrias do País:** Desigualdades no desenvolvimento regional observadas no Brasil que o programa busca mitigar.
* **Distribuição Equitativa:** Princípio que orienta a alocação justa e proporcional de recursos, oportunidades e ações entre as instituições da Rede, respeitando suas especificidades e necessidades.
* **Regiões do País:** As cinco grandes regiões geográficas do Brasil segundo o IBGE (Norte, Nordeste, Centro-Oeste, Sudeste e Sul).
* **Objetivos do Desenvolvimento Sustentável (ODS):** Os 17 objetivos interdependentes da Agenda 2030 da ONU (`https://brasil.un.org/pt-br/sdgs`).
* **Políticas Públicas Voltadas às Prioridades Brasileiras:** Planos, programas ou diretrizes do Governo Federal que definem áreas estratégicas para o desenvolvimento nacional (conforme **Anexo IV** do Edital; *nota:* o Anexo I, item 25, do Edital contém erro material ao remeter ao "Anexo III", que no corpo oficial do Edital corresponde às *Dimensões de avaliação e monitoramento das atividades da Rede*).
