<!-- GERADO AUTOMATICAMENTE por scripts/gerar_docs_requisitos.py
     Fonte: docs/specs/requisitos.md — não edite este arquivo à mão. -->

# 4. Regras de Negócio e Dados

## 4.1. Regras de Negócio Críticas e Validações Automáticas (Fase de Execução)
Como as Redes já estão aprovadas, o motor de regras do Qaleph Global atua para prevenir glosas financeiras, inconsistências acadêmicas e descumprimento de prazos normativos da CAPES:

### A. Elegibilidade e Restrições de Beneficiários e Coordenadores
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

### B. Regras de Duração, Fracionamento e Benefícios de Bolsas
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

### C. Regras Financeiras, Missões e Vedações de Custeio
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

### D. Prazos Normativos de Governança e Prestação de Contas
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

## 4.2. Ciclo de Vida e Máquina de Estados (Pedidos e Prestação de Contas)

### A. Estados do Pedido (Indicação de Bolsa ou Solicitação de Custeio)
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

### B. Etapas de Prestação de Contas (Após Encerramento da Vigência)
Assim que a data final da bolsa ou ação é atingida, o registro entra automaticamente no ciclo de prestação de contas:
1. **`Pendente de Prestação de Contas`:** Dispara alertas automáticos ao Beneficiário ou Responsável pela Ação para envio de relatórios, bilhetes/cartões de embarque, notas fiscais e comprovantes.
2. **`Prestação de Contas em Análise`:** Documentação submetida e em conferência pelo Comitê Administrativo (e Coordenação de Tema, quanto ao mérito técnico).
3. **`Em Diligência / Pendência`:** Identificada glosa, falta de comprovante ou necessidade de devolução de saldo remanescente via GRU.
4. **`Concluído / Aprovado`:** Prestação de contas validada. **Regra de Saldo:** O valor efetivamente gasto é consolidado como **Executado** e a diferença entre o valor *Reservado* e o *Executado* é baixada da reserva. Essa diferença **retorna ao `Saldo Disponível` da Linha Orçamentária somente quando não tiver sido restituída à CAPES**: se o saldo remanescente foi devolvido via GRU (**Formulário 9.11**), o valor é registrado em `Devolvido à CAPES` e permanece **fora** do `Saldo Disponível`, pois o recurso retornou à União/CAPES (ver 4.1 C.3).



## 4.3. Histórico de Alterações e Trilha de Auditoria
O sistema manterá uma trilha de auditoria imutável (*audit log*) para garantir rastreabilidade administrativa, financeira e conformidade com a LGPD, registrando obrigatoriamente:
* **Mutações de Dados Críticos:** Criação, edição e exclusão lógica de registros financeiros (linhas orçamentárias, despesas, devoluções), indicações de bolsas, solicitações de custeio, cadastros de dimensões e alterações de permissões de usuários.
* **Transições de Status e Aprovações:** Histórico cronológico completo de mudanças na máquina de estados (quem enviou, devolveu, aprovou, interrompeu ou validou a prestação de contas), acompanhado de data/hora, perfil atuante e parecer/justificativa.
* **Rastreamento de Acesso a Dados Sensíveis (LGPD):** Registro de visualização e exportação de dados pessoais sensíveis ou bancários dos beneficiários.
* **Metadados de Auditoria:** Cada evento armazenará identificador do usuário, perfil ativo no momento da ação, timestamp (UTC), endereço IP, entidade afetada e valores anteriores/novos (*before/after*).

## 4.4. Matriz Consolidada de Prazos, Régua de Alertas e Destinatários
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
