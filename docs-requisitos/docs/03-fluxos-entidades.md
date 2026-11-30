<!-- GERADO AUTOMATICAMENTE por scripts/gerar_docs_requisitos.py
     Fonte: docs/specs/requisitos.md — não edite este arquivo à mão. -->

# 3. Escopo Funcional e Fluxos Principais

## 3.1. Funcionalidades Essenciais (Core / MVP)
1. **Gestão e Cadastro Manual das 7 Dimensões da Internacionalização:** Formulários estruturados para coleta, registro e acompanhamento da evolução do nível de maturidade institucional nas sete dimensões definidas pelo Programa CAPES-Global.edu (permitindo avaliar a redução de assimetrias entre as IES/IP da Rede).
2. **Automatização da Alimentação de Dados das Dimensões:** Rotinas de importação e integração automatizada (via planilhas padronizadas, APIs acadêmicas/bibliográficas ou extrações da Plataforma Sucupira/ORCID/OpenAlex) para alimentar indicadores como produção intelectual internacionalizada, acordos e mobilidade.
3. **Gestão de Indicações de Bolsas e Pedidos de Custeio:** Fluxo completo de solicitação (pelo Representante de PPG ou Comitê Gestor), complementação cadastral e envio de documentos (pelo Beneficiário), análise/aprovação (pela Coordenação de Tema ou Comitê Administrativo) e reserva automática de saldo orçamentário.
4. **Dashboard Consolidado da Rede:** Painéis visuais e interativos apresentando a situação da Rede em tempo real:
   * **Execução Orçamentária:** Orçamento total disponível, reservado e gasto por rubrica, tema estratégico, PPG e IES.
   * **Maturidade nas 7 Dimensões:** Evolução comparativa das instituições da Rede em cada dimensão, fluxos de mobilidade (*inbound* e *outbound*, presencial e virtual), produção intelectual em coautoria estrangeira e parcerias não acadêmicas.
5. **Motor de Avisos e Notificações:** Disparo automatizado de alertas sobre indicações pendentes, prazos de envio documental, vencimentos de bolsas/missões, etapas de aprovação e prestação de contas.

## 3.2. Estrutura das Sete Dimensões da Internacionalização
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


## 3.3. Fluxos Operacionais Principais (Ponta a Ponta)

### A. Fluxo de Indicação e Acompanhamento de Bolsas
1. **Indicação Inicial:** O **Representante de Programa (PPG)** seleciona a modalidade de bolsa, a **instância de alocação da cota** (`Comitê Gestor`, `Tema Estratégico` ou `Projeto de Cooperação` — Edital item 13.6, I a III), o Tema Estratégico vinculado (quando a cota não estiver alocada diretamente no Comitê Gestor) e realiza a pré-indicação do beneficiário no sistema.
2. **Notificação ao Beneficiário:** O sistema dispara automaticamente um alerta por e-mail ao **Beneficiário** com o link de acesso e prazo para preenchimento.
3. **Complementação Cadastral e Documental:** O **Beneficiário** acessa a plataforma (via Google/Microsoft OAuth), preenche seus dados pessoais/acadêmicos, informa o período de vigência e anexa a documentação comprobatória exigida.
4. **Análise e Aprovação (aprovador conforme a instância da cota):** Indicações de cotas alocadas em **Tema Estratégico** ou **Projeto de Cooperação** são analisadas pela **Coordenação de Tema Estratégico**; indicações de cotas alocadas diretamente no **Comitê Gestor** (Edital item 13.6, I; FAQ CAPES-Global.edu, item 23) são analisadas pelo **Comitê Administrativo**, que já detém a competência de aprovar gastos vinculados ao Comitê Gestor (item 2.3), com deliberação do Comitê Gestor quando exigida. O aprovador competente avalia a indicação e a documentação enviada, aprovando ou solicitando ajustes.
5. **Reserva Orçamentária e Vigência:** Com a aprovação do responsável pela instância (Coordenação de Tema ou Comitê Administrativo), o sistema **reserva automaticamente o saldo** correspondente na cota/orçamento da respectiva instância de alocação (Comitê Gestor, Tema ou Projeto) e inicia o acompanhamento do período de vigência da bolsa.
6. **Encerramento e Prestação de Contas:** Ao término do período de vigência previsto, o sistema dispara alertas automáticos ao **Beneficiário** para submissão do relatório/documentos de prestação de contas, que passam por validação final.

### B. Fluxo de Pedidos de Recursos de Custeio
O controle de custeio divide-se conforme a origem e gestão do recurso:

* **Custeio Vinculado aos Temas Estratégicos:**
  1. **Solicitação:** A **Coordenação de Tema Estratégico**, o **Coordenador de Projeto** vinculado ou o **Representante de Programa (PPG)** — conforme a matriz de permissões do item 2.3, neste último caso restrito ao escopo do próprio PPG/IES e sempre vinculado a um Tema Estratégico — cadastra o pedido de custeio detalhando a ação, justificativa, rubrica (vedadas despesas de capital) e valor estimado.
  2. **Análise e Aprovação:** O **Comitê Administrativo** avalia a conformidade administrativa e orçamentária do pedido e realiza a aprovação.
  3. **Reserva Orçamentária:** Após a aprovação do Comitê Administrativo, o saldo é **reservado automaticamente** no orçamento do respectivo tema.
  4. **Execução e Prestação de Contas:** Após a realização da ação, o responsável submete os comprovantes para prestação de contas e baixa/ajuste do saldo efetivamente gasto.

* **Custeio Vinculado ao Comitê Gestor:**
  * Recurso gerido diretamente pela instância central de governança da Rede, com aprovação operacional pelo Comitê Administrativo *(fluxo detalhado a ser definido/refinado em etapa posterior)*.


## 3.4. Modelo de Entidades e Cadastros Básicos

### 1. Estrutura da Rede e Organização Acadêmica (Cadastros Base)
* **Rede:** Identificação da rede de internacionalização, período de vigência, número do processo CAPES e parâmetros gerais de funcionamento.
* **Instituição Participante (IES/IP):** Cadastro das instituições integrantes com seu papel na rede (`Coordenadora` ou `Associada`), região/UF/município, natureza jurídica, CNPJ, dirigente máximo e identificadores acadêmicos.
* **Programa de Pós-Graduação (PPG):** Código do programa (Sucupira/CAPES), nome, instituição vinculada, nota de avaliação, modalidade (acadêmico/profissional, em rede) e situação de funcionamento.
* **Tema Estratégico:** Área temática transversal da rede com justificativa, objetivos, coordenador responsável, ODS, políticas públicas e grandes áreas CAPES vinculadas.
* **Vínculo PPG–Tema:** Associação entre os PPGs elegíveis e os Temas Estratégicos em que atuam.
* **Projeto de Cooperação:** Projetos vinculados a um tema estratégico, com instituição executora, coordenador do projeto, PPG vinculado, vigência e declarações de elegibilidade.
* **Plano de Ação:** Ações planejadas por tema/instituição, contendo metas, responsáveis, prazos, status e percentual de progresso.

### 2. Usuários, Perfis e Governança
* **Usuário:** Identidade de autenticação federada (e-mail institucional, identificador OAuth Google/Microsoft e nome).
* **Membro da Rede (Perfil e Escopo):** Vínculo do usuário com uma rede específica, definindo seu perfil de acesso (`Administrador`, `Comitê Gestor`, `Comitê Administrativo`, `Coordenação de Tema`, `Representante de Programa`, `Responsável por Plano de Ação/Projeto` ou `Beneficiário`), seu escopo de dados (instituição, tema ou projeto) e status de ativação.
* **Comitê e Membros de Comitê:** Registro formal do Comitê Gestor e do Comitê Administrativo, controlando a composição paritária (Pró-Reitoria e Relações Internacionais) por instituição.
* **Reunião e Participantes:** Registro de atas, datas, pautas, presenças e deliberações das instâncias de governança.

### 3. Beneficiários, Bolsas, Missões e Pedidos (Fluxos Operacionais)
* **Beneficiário:** Ficha cadastral única do participante (docente, pesquisador, pós-graduando, técnico ou pesquisador no exterior), reunindo dados pessoais (com CPF protegido por *hash*), dados acadêmicos (ORCID e Lattes), vínculo institucional/PPG, dados bancários, cartas de anuência e registro de consentimento LGPD.
* **Cota de Bolsa:** Planejamento e disponibilidade de cotas por modalidade, ano, destino e instância de alocação (Comitê Gestor, Tema ou Projeto).
* **Pedido (Indicação de Bolsa ou Solicitação de Custeio):** Entidade central da máquina de estados (`Rascunho`, `Enviado`, `Em Análise`, `Aprovado`, `Devolvido`, `Rejeitado` e etapas de `Prestação de Contas`), conectando solicitante, beneficiário, tema/projeto, rubrica, valores, período de vigência e prazo de prestação de contas.
* **Bolsa de Mobilidade (com Períodos e Anexos):** Acompanhamento da bolsa concedida, fluxo (`inbound`/`outbound`), modalidade, duração, fracionamento em períodos, valores detalhados, data de retorno ao Brasil e controle de interstício.
* **Missão de Trabalho Internacional:** Registro de deslocamentos de curta duração ao exterior ou de atração, com justificativa, país, diárias, passagens, seguro e comprovações.

### 4. Orçamento, Execução Financeira e Prestação de Contas
* **Parâmetros e Envelopes Orçamentários:** Tetos anuais e globais da rede, fontes financiadoras e distribuição prevista por tema, rubrica e exercício.
* **Linha Orçamentária:** Controle de saldos por nível de gestão (Instituição, Tema ou Projeto), exercício e rubrica, mantendo os valores `aprovado`, `solicitado`, `reservado/empenhado`, `executado` e `devolvido`.
* **Repasse e Parcelas:** Instrumentos formais de transferência de recursos (AUXPE, TED, convênio etc.), cronograma de desembolso, parcelas liberadas e prazos de prestação de contas.
* **Despesa e Verificação de Vedações:** Lançamentos financeiros vinculados à linha orçamentária, repasse e pedido, detalhando subrubrica, favorecido, meio de pagamento, comprovante fiscal e checagem automática contra despesas vedadas (como despesas de capital).
* **Devolução:** Registro de restituições financeiras (GRU) com motivo, valor e comprovante.
* **Contrapartida Institucional e FAP:** Acompanhamento das contrapartidas obrigatórias assumidas pelas instituições e dos aportes/adesões de Fundações de Amparo à Pesquisa.

### 5. Monitoramento das 7 Dimensões e Relatórios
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

### 6. Infraestrutura Transversal e Catálogos de Referência
* **Arquivo / Anexo:** Registro centralizado de metadados de todos os documentos e comprovantes enviados na plataforma, garantindo controle de acesso.
* **Notificação:** Fila e histórico de alertas automáticos por e-mail e no painel (indicações pendentes, prazos de envio documental, vencimentos de bolsas/missões e prestação de contas).
* **Auditoria:** Trilha de registro de mutações (criação, alteração e exclusão de dados) e de acessos a dados pessoais sensíveis (LGPD).
* **Catálogos Normativos e Tabelas de Apoio:** Listas padronizadas de modalidades e valores de benefícios, subrubricas permitidas, vedações orçamentárias, contrapartidas obrigatórias, itens de fomento FAP, países/moedas/cotações cambiais, cidades de alto custo, políticas públicas, ODS, grandes áreas CAPES e IDH-M dos municípios.

## 3.5. Relatórios, Exportações e Canais de Notificação
* **Exportação de Dados e Relatórios:** Geração de relatórios gerenciais, indicadores das 7 dimensões e dossiês de prestação de contas nos formatos **PDF** (formatado para assinatura/submissão formal), **XLSX** (planilhas estruturadas) e **CSV** (dados brutos para análise).
* **Canais de Notificação:** Disparo automatizado via **e-mail transacional** e **alertas internos no painel (in-app)** da plataforma, cobrindo indicações, aprovações, pendências documentais e vencimentos de prazos.


## 3.6. Fora de Escopo (Exclusões Explícitas do MVP)
Para garantir agilidade na entrega da primeira versão, os seguintes itens **não** fazem parte do escopo inicial, ficando planejados para fases futuras:
1. **Integração Bidirecional em Tempo Real com Sistemas Governamentais/Institucionais:** Não haverá envio automático direto via API para o SCBA/Sicapes (CAPES), Plataforma Sucupira ou sistemas internos das IES (como SEI ou ERPs financeiros); a comunicação com esses sistemas ocorrerá por meio das exportações estruturadas (PDF, XLSX, CSV) e importação assistida.
2. **Execução Financeira e Pagamentos Bancários Diretos:** O sistema controla saldos, reservas, repasses e comprovantes, mas não realiza ordens bancárias, pagamentos de bolsas ou transferências financeiras diretamente.
3. **Autenticação via Gov.br:** O login único federal ficará para evolução posterior; no MVP, o acesso será exclusivamente via Google OAuth e Microsoft OAuth.
4. **Fluxo Detalhado de Custeio do Comitê Gestor:** Conforme definido na governança atual, a automação do fluxo de solicitação/aprovação específico para os recursos próprios do Comitê Gestor será modelada em etapa subsequente.
5. **Aplicativo Mobile Nativo (iOS/Android):** A plataforma será desenvolvida como aplicação web responsiva (acessível via navegador em desktop e dispositivos móveis), sem publicação de apps nativos nas lojas.
6. **Canais Externos de Mensageria Instantânea:** Notificações via WhatsApp, SMS ou Telegram estão fora do escopo inicial, mantendo-se apenas e-mail e alertas internos no painel.
7. **Coletores Assíncronos Contínuos de Bases Externas (`DOU`, `Sucupira`, `ORCID` e `ROR` em lote):** No MVP (`07/12/2026`), a plataforma entrega a **consulta sob demanda por DOI/OpenAlex** no cadastro de produções (`Formulário 6.1`), a **consulta à API PTAX do Banco Central** (com *fallback* manual) e a **importação assistida via planilhas padronizadas (`CSV` / `XLSX`)** para carga histórica (`2017–2024`), PPGs e produções. Rotinas agendadas de varredura automática do **Diário Oficial da União (`DOU`)**, sincronização contínua com a **Plataforma Sucupira**, **ORCID** e enriquecimento em lote via **ROR** ficam planejadas para a Fase 2 (Pós-MVP).
