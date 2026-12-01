leia este arquivo. vá fazendo os ajustes e registre se a tarefa foi feita ou não ao terminar.
execute somente as tarefas sem marcação de concluida

## Financeiro e saldo orçamentário

tarefa 1- [CONCLUÍDA — fórmula em `orcamento_service.py` agora é Aprovado − Reservado − Executado − Devolvido (saldo não executado); GRU não recompõe saldo. Testes não executados: pytest indisponível no ambiente] Corrigir a fórmula de saldo em `app/services/orcamento_service.py:1074`: hoje é `aprovado - executado - empenhado + devolvido`. O `devolvido` está sendo somado, recompondo o saldo — a seção 4.1 C.3 exige `Aprovado - Reservado - Executado - Devolvido à CAPES`.

tarefa 2- [CONCLUÍDA — campo `natureza` em `devolucoes` (`saldo_nao_executado` | `valor_ja_executado`), migration `j7e8f9a0b1c2` (também ajusta o gatilho de `orcamento.devolvido`) e payload de `registrarDevolucaoRelatorio`. Testes não executados: pytest indisponível no ambiente] Adicionar em `devolucoes` (`app/models/orcamento.py:228`) um campo que distinga `saldo não executado` de `devolução de valor já executado (glosa)`, e subtrair do saldo apenas o primeiro, evitando abatimento em dobro (4.1 C.3).

tarefa 3- [CONCLUÍDA — `saldo` da linha agora desconta reservado e devolvido. Testes não executados: pytest indisponível no ambiente] Corrigir `patch["saldo"] = aprovado - executado` em `app/services/orcamento_service.py:1923`: ignora `reservado/empenhado` e `devolvido`.

tarefa 4- [CONCLUÍDA — estorno de Reservado volta ao saldo livre (não entra na fórmula); GRU só abate quando natureza = saldo não executado. Testes não executados: pytest indisponível no ambiente] Separar estorno de `Reservado` (volta ao saldo livre) de devolução via GRU (não recompõe saldo), conforme 4.1 C.3.

## Aprovações e controle de acesso

tarefa 5- [CONCLUÍDA — novo `app/services/aprovacao_pedidos.py`: `coord_tema` decide indicação de bolsa (rubrica bolsas) cujo Tema/Projeto tenha cota alocada (`bolsas_cotas.alocacao_instancia` tema/projeto) no seu Tema; usado nos dois pontos de `colecoes_relacionais.py`. Verificação apenas por checagem de sintaxe (python/node); testes automatizados e migrations não executados.] Permitir que `coord_tema` aprove indicações de bolsa com cota alocada em Tema ou Projeto. Hoje `app/routers/colecoes_relacionais.py:684` e `:802` restringem toda decisão a `comite_administrativo`, `comite_gestor` e `plataforma`, contrariando 3.3 B.4 e 4.2 A.3.

tarefa 6- [CONCLUÍDA — trava no mesmo serviço: bloqueia decisor que seja solicitante, beneficiário/criador do pedido ou parente até 3º grau; criada a tabela `vinculos_parentesco` (migration `k8f9a0b1c2d3`). Falta tela/endpoint para cadastrar os vínculos de parentesco (hoje só via banco). Verificação apenas por checagem de sintaxe (python/node); testes automatizados e migrations não executados.] Implementar a trava de segregação de funções na aprovação: bloquear quem figura como solicitante, beneficiário ou parente até 3º grau do pedido (2.3 e 4.1 A.1). Hoje só existe o booleano `declaracao_ausencia_parentesco` e o catálogo de vedações.

tarefa 7- [CONCLUÍDA — migration `l9a0b1c2d3e4` troca o índice único por (rede, e-mail, papel, tema, IES); `resolver_contexto_acesso`/`verificar_papeis` aplicam união aditiva e o header `X-Contexto-Ativo`; endpoints `GET /api/membros/{rede}/contextos` e `POST /api/membros/{rede}/papeis-adicionais`; seletor de perfil no cabeçalho (`nav.js`) e envio do header em `gate.js`. Fluxos legados de `membros_service` seguem operando sobre o vínculo mais antigo do e-mail. Verificação apenas por checagem de sintaxe (python/node); testes automatizados e migrations não executados.] Implementar acumulação de perfis: remover o índice único `uq_membros_rede_rede_email` (`app/models/acesso.py:51`), que limita o usuário a um papel por rede, aplicar união aditiva de permissões por escopo e criar o seletor de contexto ativo no cabeçalho (2.3). O seletor atual em `public/assets/js/ui/nav.js:124` é apenas simulação de dev.

tarefa 8- [CONCLUÍDA — `mascarar_dados_sensiveis` em `beneficiarios_service.py` oculta passaporte, dados bancários, endereços, telefone, e-mail não institucional, gênero, raça/cor, PcD e faixa socioeconômica fora do escopo de gestão (Comitês, Plataforma, Rep. da IES do registro, titular); aplicado em listagem e leitura individual. Verificação apenas por checagem de sintaxe (python/node); testes automatizados e migrations não executados.] Mascarar dados pessoais e sensíveis para usuários fora do escopo de gestão do registro: passaporte, dados bancários, endereço, telefone, e-mail pessoal, gênero, raça/cor, PcD e faixa socioeconômica (2.3). Hoje `app/services/beneficiarios_service.py:477` remove apenas o CPF.

tarefa 9- [CONCLUÍDA — `filtrar_escopo_leitura_beneficiarios`: Rep. de Programa só vê a própria IES (sem IES = nada); Coord. de Tema só vê beneficiários do seu Tema ou com pedido no Tema/Projetos do Tema; leitura individual fora do escopo retorna 403. Verificação apenas por checagem de sintaxe (python/node); testes automatizados e migrations não executados.] Restringir a leitura de `beneficiarios` ao escopo de IES/Tema do solicitante. Hoje `coord_tema` e `representante_programa` leem a base nominal inteira sem recorte (`app/routers/colecoes_relacionais.py:190`).

tarefa 10- [CONCLUÍDA — `POST /api/auth/microsoft` (verificação JWKS/audiência/emissor do ID Token Entra ID), envs `MICROSOFT_CLIENT_ID`/`MICROSOFT_TENANT_ID`, botão 'Entrar com Microsoft' (MSAL via jsDelivr) e CSP do nginx ajustada. Requer registrar o app no Entra ID e definir as variáveis. Verificação apenas por checagem de sintaxe (python/node); testes automatizados e migrations não executados.] Implementar login com Microsoft OAuth. Só existe Google (`app/routers/auth.py`, `app/core/config.py:40`); a seção 2.2 exige os dois no MVP.

## Regras normativas de bolsas e missões

tarefa 11- [CONCLUÍDA — limites 2026–2031 em models, schemas, formulários (`dados/campos/*.js` + `cadastro-campos.js` regenerado) e migration `m0b1c2d3e4f5`. Só checagem de sintaxe; testes e migrations não executados.] Estender para 2031 os limites de ano travados em 2030: `bolsas_mobilidade.ano` (`app/models/mobilidade.py:99`), `missoes_trabalho.ano` (`:303`), `despesas.exercicio` (`app/models/onda0_entidades.py:276`), `contrapartidas` e `faps` (`app/models/orcamento.py:114` e `:155`). A vigência é 2026–2031 e 4.1 C.4 permite executar saldos repassados até o 5º ano.

tarefa 12- [CONCLUÍDA — campo `ambito` (internacional/nacional) em `missoes_trabalho`, schemas e formulário 5.5 (com condicionais `e` em `form-cadastro.js`); migration `n1c2d3e4f5a6`. Só checagem de sintaxe; testes e migrations não executados.] Criar o campo `Âmbito da Missão` (`Internacional` / `Nacional`) em `missoes_trabalho` e tornar condicionais os campos que dependem dele (Formulário 5.5).

tarefa 13- [CONCLUÍDA — trava 7–20 dias só para `ambito=internacional` (CHECK, schema e revalidação em `atualizar_missao`); nacional exige ≥ 1 dia. Só checagem de sintaxe; testes e migrations não executados.] Aplicar a trava de 7 a 20 dias apenas a missões internacionais. Hoje `ck_missoes_trabalho_duracao_dias` (`app/models/mobilidade.py:289`) vale para todas, bloqueando missões nacionais de FAP (4.1 C.2).

tarefa 14- [CONCLUÍDA — `uf`/`municipio` obrigatórios no nacional; `tipo_fluxo` (agora nullable) e país só no internacional. Só checagem de sintaxe; testes e migrations não executados.] Adicionar `UF` e `Município` obrigatórios para missão nacional e tornar `tipo_fluxo`/país obrigatórios só quando o âmbito for internacional (`ck_missoes_tipo_fluxo` e `ck_missoes_fluxo_pais` hoje são sempre exigidos).

tarefa 15- [CONCLUÍDA — CHECK `ck_missoes_nacional_sem_capes` + validação no schema e no serviço bloqueiam `fonte_recurso = capes` (ou vazia) em missão nacional. Só checagem de sintaxe; testes e migrations não executados.] Bloquear `fonte_recurso = capes` quando o âmbito da missão for nacional (4.1 C.2 e Edital 13.1.1/13.1.2).

tarefa 16- [CONCLUÍDA — novo `app/services/duracao_canonica.py`: interstício = duração concedida contada da data de retorno (meses ou dias); `intersticio_prazo_limite` deixou de ser fixo em 60 meses (coluna comum, migration `o2d3e4f5a6b7`). Só checagem de sintaxe; testes e migrations não executados.] Calcular o interstício como igual ao tempo de financiamento concedido, contado da data de retorno. Hoje `intersticio_prazo_limite` (`app/models/mobilidade.py:260`) é fixo em 60 meses (4.1 A.4).

tarefa 17- [CONCLUÍDA — colunas `duracao_dias_corridos`/`duracao_mensalidades` em `bolsas_mobilidade` e `bolsas_cotas` (1 mensalidade = 30 dias, passo 0,5, ≤15 dias = 0,5), preenchidas em criação/edição; `BolsaCotaPayload` valida dias (15–90) só em Capacitação. Formulário de cotas ainda não ganhou o campo de dias na tela. Só checagem de sintaxe; testes e migrations não executados.] Persistir a conversão canônica `duracao_dias_corridos` e `duracao_mensalidades` (1 mensalidade = 30 dias, passo 0,5) para todas as modalidades. Hoje só existe `converter_dias_pvb_mensalidades` para PV Brasil (`app/schemas/mobilidade.py:471`), conforme 4.1 B.1.

tarefa 18- [CONCLUÍDA — novo `app/services/cotas_service.py`: capacidade = Quantidade × Duração (mensalidades); `criar_bolsa`/`atualizar_bolsa` bloqueiam (409) a indicação que exceder o saldo. Sem cota cadastrada para o escopo, não bloqueia. Só checagem de sintaxe; testes e migrations não executados.] Validar o consumo de cota na base canônica e bloquear a indicação que exceder `Quantidade × Duração` da cota. `bolsas_cotas` (`app/models/onda0_entidades.py:644`) hoje é CRUD puro, sem apuração de saldo.

tarefa 19- [CONCLUÍDA — model `JanelaIndicacao` (migration `p3e4f5a6b7c8`), coleção `janelas_indicacao` via API relacional (escrita: Comitês; inclui `reaberta_ate`) e `janelas_service.validar_janela_indicacao` em `criar_bolsa` (só aplica quando a Rede parametrizou janelas no exercício). A tela de parametrização entra na tarefa 39. Só checagem de sintaxe; testes e migrations não executados.] Implementar o Formulário 10.10 (Janelas de Indicação): entidade com exercício, janela, data de abertura, data de encerramento e cotas previstas, bloqueando indicações fora do período vigente. Hoje `janela` é só um select livre `1_janela`/`2_janela` (`public/assets/js/pedidos/bolsa-novo.js:192`).

tarefa 20- [CONCLUÍDA — novo `app/models/ocorrencia.py` + `ocorrencias_service.py` + `routers/ocorrencias.py` (`POST/GET /api/ocorrencias/{rede}`), migration `q4f5a6b7c8d9`: antecedência de 30 dias bloqueia afastamento; 30/15 dias sinalizam `fora_do_prazo`; desistência calcula mensalidades não usadas, estorna proporcional do Reservado (`valor_empenhado`), marca a bolsa como `desistencia` e aceita `devolucao_id` (GRU 9.11). Sem tela ainda (tarefa 37 cobre o workspace). Só checagem de sintaxe; testes e migrations não executados.] Implementar o Formulário 9.12 (Ocorrências, Afastamento Extraordinário e Interrupção/Desistência) com as regras de 30 e 15 dias, estorno proporcional do saldo reservado e vínculo ao Formulário 9.11 (GRU). Não existe hoje.

tarefa 21- [CONCLUÍDA — novo `elegibilidade_service.py` chamado em criar/atualizar bolsa: PV Júnior/Sênior pela data de doutoramento (corte de 10 anos), PPG em desativação/desativado ou nota A sem comprovação bloqueados, Pró-Reitor identificado também por e-mail (17.7). Limite de 1 coordenação por pesquisador e vedação de aposentado já existiam em `planejamento_service` (D-05/D-12). Só checagem de sintaxe; testes e migrations não executados.] Implementar as travas de elegibilidade ausentes (4.1 A.2, A.3 e A.5): enquadramento de Professor Visitante Júnior/Sênior pela data de doutoramento (10 anos), bloqueio de PPG em desativação ou desativado, PPG conceito A sem nota ≥ 3 na quadrienal 2021–2024, limite de uma coordenação de projeto por pesquisador e vedação de bolsa a Pró-Reitor do Comitê Gestor (item 17.7).

## Régua de alertas

tarefa 22- Substituir a janela genérica `JANELAS_DIAS_ALERTA = {30, 15, 7}` (`app/tasks/monitoring/monitoramento_prazos.py:55`) pela régua por evento da matriz 4.4, com destinatários próprios por evento e trava de deduplicação por marco.

tarefa 23- Cobrir os eventos da matriz 4.4 que não têm disparo hoje: documento de designação (D+1, D+3), atualização cadastral pós-retorno (D+5, D+10), afastamento de coordenador de projeto (15 dias), desistência formal da Rede (D-10, D-3), viagem fora do plano (30 dias de antecedência) e prestação de contas de repasses (D-60, D-30, D-15, D+1).

## Painéis das dimensões (grade de 4 cards — 3.8.0)

tarefa 24- D1 Governança: reduzir de 7 para 4 cards (`public/redes/dimensoes/governanca/index.html:74-93`). Consolidar `gv-pendencias`, `gv-prazos` e `gv-plano` no Card 1 (linha do tempo + lista priorizada) e remover `gv-pessoas`, que vai para 3.8.12.

tarefa 25- D2 Cooperação: reduzir de ~9 para 4 cards e remover o mapa coroplético `dm-mapa-secao` (`public/redes/dimensoes/cooperacao/index.html`), substituído pelo ranking Top 10 de países em barras horizontais com pills de continente e bloco — 3.8.2 Card 2 declara o mapa descartado.

tarefa 26- D4 Internacionalização em Casa: separar a geografia do card de estrangeiros para o Card 3 próprio (Top países + pills de região + destaque BRICS) e converter o acolhimento em heatmap IES × 5 eixos com barra lateral de atendidos (3.8.4).

tarefa 27- D5 Mobilidade: reduzir de ~8 para 4 cards (`public/redes/dimensoes/mobilidade/index.html`), com funil de 5 etapas + watchlist, barras divergentes OUT/IN por IES, corredores geográficos e modalidades com pills de formato.

tarefa 28- D5 Mobilidade: adicionar os filtros `Recorte Temporal` (Execução 2026+ / Linha de Base 2017–2024 / Ambos) e `PPG`. Hoje existem só IES, fluxo, continente e modalidade.

tarefa 29- D6 Produção: reduzir de 7 para 4 cards e criar o Card 2 — Desempenho Comparativo por IES, com barras agrupadas de coautoria e veículo internacional e linha de referência em 50% (OCDE). Hoje o comparativo só existe em aba.

tarefa 30- D6 Produção: retirar do painel operacional a fila de revisão em lote (`d6-fila`), o card analítico Scopus (`d6-card-analise-scopus`) e as cotas do Anexo II (`prd-secao-cotas`), movendo-os para aba e para a tela de auditoria diagnóstica (Pós-MVP).

tarefa 31- D7 Setor Não Acadêmico: reduzir de 7 para 4 cards, fundindo tipo de ator com alcance no Card 2 e países com produções de impacto no Card 4; mover `sna-classif` (classificação em lote) para a aba de parcerias.

## Painéis executivos e operacionais

tarefa 32- `/orcamento/`: criar a 4ª aba `Repasses & Execução (AUXPE / Cartão BB / GRU)`. Hoje só existem 3 abas — Rubricas, Pedidos e Contrapartidas & FAPs (`public/assets/js/controllers/orcamento.js:566-580`) — embora o backend já exponha `/uso-cartao`, repasses, despesas e devoluções.

tarefa 33- `/orcamento/`: adicionar filtro e agrupamento por PPG (3.8.9 e Síntese de Priorização).

tarefa 34- `/painel/`: ajustar o checklist de conformidade de 26 para 25 itens, unificando `ODS vinculados` e `Políticas públicas vinculadas` em um único item com lógica OU (`public/assets/js/controllers/painel-inicio.js:103-105`).

tarefa 35- `/painel/`: remover a exibição dos pesos de pontuação da etapa de seleção (`· %{peso} pts`, `painel-inicio.js:431`), que 3.8.8 B veda na fase de execução.

tarefa 36- `/painel/`: parametrizar a representatividade regional pelo porte da Rede (4 IES ≥ 3 regiões; 5–6 IES ≥ 4 regiões) e exigir presença em Norte, Nordeste ou Centro-Oeste. Hoje é fixo em `regioes.size >= 3` (`painel-inicio.js:104`).

tarefa 37- Criar o Workspace do Beneficiário `/minhas-bolsas/` (3.8.13). Não existe. `public/redes/meus-dados/` cobre só o Formulário 9.9; falta o acompanhamento da concessão (status, vigência, valores, prazos de 30, 60 e 10 dias, interstício) e as ações dos Formulários 9.10, 9.11 e 9.12.

tarefa 38- `/beneficiarios/`: adicionar o filtro por PPG e as colunas de `Dados Bancários & LGPD`, `Seguro-Saúde (30 dias)`, `Retorno (60 dias) / Interstício OUT` e `Prestação de Contas / GRU` (3.8.13).

tarefa 39- `/estrutura/`: implementar o Onboarding Único da Rede em 5 etapas, realocar para cá o diretório nominal de Pessoas da Rede (vindo de 3.8.1), expor a paridade do Comitê Gestor (o endpoint `/comites/paridade` já existe), validar a composição regional por porte e parametrizar as janelas do Formulário 10.10.

## Exportações, integrações e continuidade

tarefa 40- Gerar PDF real na exportação do backend. Hoje `formato=pdf` devolve `text/plain` com extensão `.txt` (`app/services/relatorios_service.py:1102-1140`), enquanto 3.5 exige PDF formatado para assinatura e submissão formal.

tarefa 41- Completar o verificador de disponibilidade de URLs (5.3 e Formulário 1.6): `Status do Link` em três estados (`Ativo`, `Fora do Ar`, `Não verificado`), contador de falhas consecutivas com transição para `Fora do Ar` só na 2ª falha, `Origem do status` com prevalência de 7 dias da marcação manual, fallback `HEAD` → `GET` parcial em 405/501 e registro das transições na trilha de auditoria. Hoje só há `link_ok`, `link_status` e `link_verificado_em` (`app/models/governanca.py:332`).

tarefa 42- Mudar a periodicidade do coletor `comunicacao_link` de semanal para diária (`app/tasks/cron/diario.py:42`), conforme 5.3.

tarefa 43- Implementar e-mails transacionais bilíngues PT-BR/EN para modalidades inbound (5.1). `app/services/email_templates.py` hoje é só português.

tarefa 44- Implementar o backup automatizado em nuvem: dump criptografado do PostgreSQL e sincronização incremental de `/uploads/` para o Google Drive, agendado via cron/APScheduler, com retenção diária e semanal (5.5). Hoje só existe `docker/backup.sh`, manual e local.
