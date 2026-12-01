<!-- GERADO AUTOMATICAMENTE por scripts/gerar_docs_requisitos.py
     Fonte: docs/specs/requisitos.md — não edite este arquivo à mão. -->

# 3. Escopo Funcional e Fluxos Principais

## 3.1. Funcionalidades Essenciais (Core / MVP)

### Eixo 1 — Evolução das 7 Dimensões da Internacionalização
1. **Registro e Monitoramento das 7 Dimensões:** Formulários estruturados para coleta contínua de dados institucionais, acadêmicos e de impacto (D1 a D7), acompanhando o nível de maturidade e a redução de assimetrias entre as IES da Rede.
2. **Carga e Enriquecimento de Dados:** Importação assistida via planilhas padronizadas (`CSV`/`XLSX`) para linha de base (`2017–2024`), PPGs e produções, além de consulta sob demanda por DOI/OpenAlex e cotação cambial automática (API PTAX/BCB).
3. **Painéis Comparativos das Dimensões:** Dashboards em grade fixa de 4 cards por dimensão, com filtros cruzados e comparação direta entre as instituições participantes.

### Eixo 2 — Cumprimento de Metas, Prazos e Governança
4. **Estruturação da Rede e Comitês:** Cadastro de IES participantes, vinculação de PPGs aos Temas Estratégicos (com travas de elegibilidade e IDH-M), controle de composição paritária dos Comitês Gestor e Administrativo e gestão de mandatos.
5. **Gestão de Temas, Projetos e Planos de Ação:** Acompanhamento de metas anuais e marcos de avaliação, monitorando automaticamente o limiar mínimo de **80% de execução** na Avaliação Intermediária (2º ano) e Final (5º ano).
6. **Régua de Prazos e Motor de Notificações:** Calendário normativo contado a partir do Termo de Outorga e disparo automatizado de alertas por e-mail e no painel (designações, seguro-saúde em 30 dias, retorno em 60 dias, interstício, relatórios e vencimentos).

### Eixo 3 — Execução Financeira, Bolsas e Prestação de Contas
7. **Orçamento e Rateio Plurianual:** Controle de linhas orçamentárias por exercício, rubrica e instância de alocação (Comitê Gestor, Tema ou Projeto), com travas contra remanejamento entre exercícios e acompanhamento de contrapartidas institucionais e aportes de FAPs.
8. **Ciclo Ponta a Ponta de Bolsas e Missões:** Parametrização de janelas de seleção, indicação de bolsistas, cadastro complementar bilíngue (`PT-BR`/`EN`) pelo beneficiário, aprovação por alçada, reserva automática de saldo, controle de interstício e gestão de ocorrências (afastamentos e desistências).
9. **Pedidos de Custeio, Repasses e Despesas:** Fluxo de solicitação e aprovação de custeio, registro de repasses (`AUXPE`/`TED`/`Convênio`), lançamento de despesas com validação automática de vedações do edital e limites operacionais do Cartão BB Pesquisa/CAPES.
10. **Prestação de Contas, GRU e Relatórios:** Submissão e análise de prestações de contas individuais e institucionais, registro de devoluções via GRU com estorno/abatimento de saldo, trilha de auditoria LGPD e exportação consolidada em **PDF, XLSX e CSV**.

## 3.2. Estrutura das Sete Dimensões da Internacionalização
O sistema organiza o monitoramento da Rede nas sete dimensões oficiais do Programa:

1. **Dimensão 1 — Governança e Compromisso Institucional:** Políticas e planos estratégicos articulados ao PDI, regulamentos internos, infraestrutura física, equipes de relações internacionais e alocação de recursos institucionais.
2. **Dimensão 2 — Cooperação e Visibilidade Internacional:** Acordos formais, projetos conjuntos, redes internacionais, bancas com membros estrangeiros e participação em eventos internacionais.
3. **Dimensão 3 — Internacionalização do Currículo (IoC):** Disciplinas e cursos em língua estrangeira, ensino de português para estrangeiros, matrizes curriculares globais e práticas interculturais.
4. **Dimensão 4 — Internacionalização em Casa (IaH):** Atividades no campus sem mobilidade de saída (seminários, congressos, conferências, aulas magnas, colóquios) e ações de acolhimento a estrangeiros.
5. **Dimensão 5 — Mobilidade Acadêmica Internacional:** Circulação de pós-graduandos, docentes, pesquisadores, gestores e técnicos nos fluxos *inbound* (entrada) e *outbound* (saída), nas modalidades presencial e virtual.
6. **Dimensão 6 — Produção Intelectual Internacionalizada:** Publicações bibliográficas, técnicas/tecnológicas e artístico-culturais em veículos internacionais ou em coautoria com pesquisadores estrangeiros.
7. **Dimensão 7 — Ações de Internacionalização com Setor Não Acadêmico:** Parcerias com empresas, governos, sociedade civil, polos de inovação e instituições culturais voltadas a ensino, pesquisa, extensão, inovação, empreendedorismo, economia criativa e sustentabilidade.


## 3.3. Fluxos Operacionais Principais

### A. Estruturação Inicial da Rede (Primeiros Passos)
1. **Vigência, IES e Termos:** O **Administrador** registra a vigência (`2026–2031`), as IES participantes (`Coordenadora` e `Associadas`) e os Termos de Adesão e Outorga — disparando automaticamente o calendário de prazos da CAPES.
2. **Governança e Membros:** Cadastro dos integrantes do Comitê Gestor, Comitê Administrativo, Coordenações de Tema e Representantes de PPG, com envio automático de convite de acesso (OAuth).
3. **Temas, PPGs e Plano de Ação:** Criação dos Temas Estratégicos, vinculação dos PPGs elegíveis (com trava para nota mínima e sinalização de IDH-M) e definição das ações, metas (2º e 5º ano) e prazos.
4. **Orçamento e Cotas:** Lançamento das linhas orçamentárias por exercício, rubrica e instância (Comitê Gestor, Tema ou Projeto), distribuição das cotas de bolsas e abertura das janelas de indicação (`1ª` e `2ª janela`).

### B. Indicação e Acompanhamento de Bolsas
1. **Pré-indicação:** O **Representante de PPG** seleciona a modalidade, a janela ativa, a instância da cota (`Comitê Gestor`, `Tema Estratégico` ou `Projeto` — Edital, item 13.6) e indica o beneficiário.
2. **Notificação:** O sistema envia e-mail automático ao **Beneficiário** com link de acesso e prazo de preenchimento.
3. **Complementação:** O **Beneficiário** autentica-se (Google/Microsoft OAuth), preenche dados pessoais/acadêmicos, informa a vigência e anexa os documentos exigidos.
4. **Análise e Aprovação:** Cotas alocadas em **Tema** ou **Projeto** são avaliadas pela **Coordenação de Tema Estratégico**; cotas do **Comitê Gestor** são analisadas pelo **Comitê Administrativo** (com deliberação do Comitê Gestor quando exigida). O aprovador valida o pedido ou solicita ajustes.
5. **Reserva e Vigência:** Com a aprovação, o sistema reserva automaticamente o saldo na instância correspondente e inicia o monitoramento de vigência, retorno (60 dias) e interstício (`OUT`).

### C. Pedidos de Custeio e Execução Financeira
1. **Solicitação:** A **Coordenação de Tema**, o **Coordenador de Projeto** (restrito ao saldo do seu Projeto, nas rubricas `Manutenção de projetos` e `Missões de trabalho`) ou o **Representante de PPG** (restrito ao seu programa e vinculado a um tema) cadastra o pedido com ação, justificativa, rubrica (vedadas despesas de capital) e valor estimado. **Origem do saldo:** se o Tema selecionado possuir orçamento descentralizado em Projetos de Cooperação (**Formulário 9.1**, nível `Projeto de Cooperação`), o campo `Projeto vinculado` é exibido e exigido, e o pedido debita a linha do Projeto; caso contrário, o pedido consome diretamente o saldo da linha do **Tema Estratégico** vinculado ao Plano de Ação.
2. **Aprovação e Reserva:** O **Comitê Administrativo** verifica a conformidade administrativa e orçamentária; aprovado o pedido, o sistema bloqueia o saldo na linha orçamentária do tema.
3. **Repasses e Despesas:** O gestor registra os repasses (`AUXPE`, `TED` ou `Convênio`) e lança as despesas executadas, com validação automática das vedações do edital e dos limites operacionais do Cartão BB Pesquisa/CAPES.
4. **Prestação de Contas e GRU:** Encerrada a bolsa, missão ou ação, o responsável envia o relatório e os comprovantes finais. Saldos reservados não utilizados retornam ao saldo livre; valores já desembolsados e restituídos via **GRU** são abatidos sem recompor o saldo disponível.

### D. Monitoramento das Dimensões e Avaliações CAPES
1. **Alimentação das 7 Dimensões:** Gestores e representantes registram continuamente os indicadores de D1 a D7 via formulários, importação assistida (`CSV`/`XLSX`) ou consulta sob demanda por DOI/OpenAlex.
2. **Acompanhamento de Metas:** O sistema consolida a evolução comparativa entre as IES e verifica o cumprimento do limiar mínimo de **80% das metas** do Plano de Ação para a Avaliação Intermediária (2º ano) e Final (5º ano).
3. **Entregas Formais:** Com base na régua de prazos e na prontidão dos dados, o Comitê Gestor e o Comitê Administrativo emitem e registram o envio dos relatórios anuais, avaliações e prestações de contas à CAPES[cite: 3].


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
