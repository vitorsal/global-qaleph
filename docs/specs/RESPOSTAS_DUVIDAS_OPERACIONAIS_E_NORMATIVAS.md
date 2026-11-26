# Respostas e Reflexões Operacionais — Sistema QAleph Global × Rede GAIA (CAPES-Global.Edu)

Documento técnico-normativo elaborado a partir da inspeção direta do código-fonte (`app/`, `public/`), da base normativa do Programa CAPES-Global.Edu (`documentos_md/`), da Proposta aprovada da **Rede GAIA** (`rede gaia - capes global.md`) e do levantamento de fontes abertas (CAPES/Sucupira, CNPq, FAPs e SIGAA).

---

## Sumário Rápido: O que já existe vs. Lacunas identificadas

| # | Tema | Situação Atual no Sistema |
|---:|---|---|
| 1 | Região geográfica das IES | **Implementado** (`diagnostico_ies.regiao`, derivado de `uf_sede`, `readonly` na UI) |
| 2 | IES participantes nos Temas | **Implementado** (`tema.ies_participantes` no formulário de Temas) |
| 3 | Vínculo de PPGs aos Temas | **Implementado** via tabela/formulário `tema_ppg` (campo `tema.ppgs` é legado não usado) |
| 4 | Questionário aos PPGs + Sucupira/CNPq/FAPs/SIGAA + guarda | **Parcial**: `ppgs_sucupira` e `arquivo_id` existem, mas falta questionário periódico direcionado |
| 5 | Modelos de acordos, guias de financiamento e políticas de PI | **Ausente no sistema** (previsto na Proposta GAIA, p. 205) |
| 6 | Seminário anual da rede (fotos, links, slides, cronograma) | **Parcial**: existe flag `is_seminario_anual_rede` e 1 upload PDF em `eventos_iah`; faltam fotos, links e cronograma |
| 7 | Policy briefs, manuais técnicos, infográficos, vídeos legendados | **Ausente no sistema** (previsto na Proposta GAIA, p. 205–206) |
| 8 | Portal PT/EN/ES, dashboards, mapas, oportunidades, perfis | **Parcial**: 5 idiomas (`i18n.js`), dashboards e mapa mundial existem atrás de login; faltam portal público, banco de oportunidades e perfis |
| 9 | Checkpoints semestrais e envio prévio aos PPGs | **Parcial**: conceito na proposta (p. 207), sem calendário nem coleta prévia automatizada |
| 10 | Adaptação para checkpoints trimestrais por Tema | **Requer adaptação**: existe `instancia="coordenacao_tema"` em `reunioes`, faltam agenda trimestral e visão consolidada do Tema |
| 11 | Espaço para comprovantes e registros de checkpoints | **Parcial**: tabela `reunioes` + `reuniao_participantes` existem, mas aceitam só 1 PDF e não tipificam checkpoint/período |
| 12 | Ciclo ativo vs. ciclo passivo | **Misto**: cobrança de prazos/documentos CAPES e coletores são ativos; metas, checkpoints e tradução de páginas hoje são passivos |
| 13 | Cobrança de tradução das páginas dos PPGs | **Parcial**: coletor `ppgs_traducao` verifica tecnicamente, mas não envia e-mail de cobrança e só roda 1 vez sem `--forcar` |
| 14 | Nomenclatura "Plano de Ação" × "Ação" | **Modelo já certo, UI ambígua**: `plano_acao` já representa **Ações dentro de Temas com Metas dentro**; ajuste é apenas de rótulos |
| 15 | Campo de vigência em Ação | **Implementado** (`data_inicio`, `data_fim`, `prazo` em `plano_acao`) |
| 16 | Responsável pela Ação/Metas + fluxo ativo | **Requer adaptação**: `responsavel` hoje é texto livre oculto na criação e sem e-mail/FK para PPG ou usuário |
| 17 | Estrutura de Orçamento CG/Tema → Missões/Ações/Bolsas + Repasse | **Parcial com 3 travas**: `OrcamentoCreate` rejeita `acoes_institucionais`; fluxo da UI não é guiado em 2 níveis; saldo livre usa `aprovado` em vez de `valor_repassado` |
| 18 | Cadastrar toda a universidade vs. exibir só Rede GAIA | **Decisão arquitetural**: exige flag de escopo (`rede_gaia` × `institucional_ies`) e fila de confirmação para não contaminar cotas CAPES nem sobrecarregar triagem |

---

## 1. Região geográfica das IES participantes

- **Existe local para salvar no banco?** **Sim.** A tabela `diagnostico_ies` (`app/models/rede.py`) possui a coluna `regiao VARCHAR(12)` protegida pela constraint `ck_diagnostico_ies_regiao` (`'NORTE'`, `'NORDESTE'`, `'CENTRO_OESTE'`, `'SUDESTE'`, `'SUL'`).
- **Existe campo em formulário?** **Sim.** No formulário **"IES no diagnóstico"** (`public/assets/js/dados/campos/ies-no-diagnostico.js`), existe o campo `regiao` (`Região Geográfica (Brasil)`), configurado como `readonly: true` com derivação automática a partir de `uf_sede`.
- **Ponto de atenção (Edital item 4.3):** Caso alguma instituição seja *multicampi* com atuação em regiões distintas, o Edital determina usar a região da **sede administrativa**. Como `uf_sede` já representa a sede, a derivação automática atende à regra; apenas vale manter atenção para que o cadastro use sempre a UF da reitoria/sede.

---

## 2. Nos temas tem campo para indicar as IES participantes?

- **Sim.** O modelo `Tema` (`app/models/rede.py`) possui a coluna `ies_participantes` (`ARRAY(String)`), e o formulário `tema-estrategico.js` (`public/assets/js/dados/campos/tema-estrategico.js`) expõe o campo **`ies_participantes`** (*"siglas das IES que atuam neste tema — é o que demonstra a composição obrigatória (coordenadora e ao menos uma associada)"*, Edital item 12.1.3).
- **Reflexão:** Como nem todas as IES participam de todos os temas na Rede GAIA, esse campo evita falhas na verificação de aderência ao item 12.1.3. Contudo, hoje ele é preenchido independentemente de `tema_ppg`: seria recomendável derivar ou confrontar automaticamente `tema.ies_participantes` com o conjunto distinto de `tema_ppg.ies` do respectivo tema para impedir inconsistência entre o que o Tema declara e os PPGs que realmente estão vinculados a ele.

---

## 3. Vínculo dos PPGs participantes aos Temas

- **Onde fica hoje?** O vínculo oficial **já é feito no cadastro do PPG** por meio da coleção/tabela relacional **`tema_ppg` ("PPG Vinculado ao Tema")** (`app/models/rede.py` e `public/assets/js/dados/campos/ppg-vinculado-ao-tema-tema-ppg.js`).
  - Ao cadastrar um PPG em `tema_ppg`, informa-se `tema_nome`, `ies`, `codigo_ppg`, `nome_ppg`, `nota`, `area_avaliacao`, `modalidade`, `situacao_ppg`, `natureza_ppg`, `is_ppg_em_rede`, `municipio_ppg`/`uf_ppg` (que deriva automaticamente o `idhm_municipio`).
  - O índice único `uq_tema_ppg_codigo_rede` é `(rede_id, codigo_ppg, tema_nome)` — isso permite inclusive que um mesmo PPG participe de **mais de um Tema**, sem duplicar no mesmo tema.
  - A coluna JSONB legada `tema.ppgs` existe na tabela `tema` apenas por histórico e **não** aparece no formulário de Temas (marcada como redundante pela auditoria, ID `J-03`).
- **Reflexão:** Manter o vínculo em `tema_ppg` é a escolha arquitetural correta. Para melhorar a experiência, a tela de detalhe/listagem do **Tema** deve exibir em aba/painel a lista viva de PPGs consultada de `tema_ppg`, sem duplicar cadastro manual.

---

## 4. Questionário aos PPGs (2026 primeiro + linha de base depois), fontes externas e guarda documental

### 4.1 O que os dados abertos e sistemas já respondem (evitando retrabalho humano)

| Fonte | O que já responde automaticamente | Limitações críticas para a Rede GAIA |
|---|---|---|
| **Dados Abertos CAPES / Sucupira** (`dadosabertos.capes.gov.br` — já usado em `ppgs_sucupira.py`) | • Cadastro completo dos PPGs (`CD_PROGRAMA_IES`, nome, IES, área, nota/conceito, UF, município, natureza, modalidade)<br>• **Docentes** (permanentes/colaboradores/visitantes)<br>• **Discentes** (matriculados, titulados, situação)<br>• **Produção Intelectual** (bibliográfica, técnica, artística, autores e detalhes)<br>• **Projetos de Pesquisa** e **Catálogo de Teses/Dissertações**<br>• Datasets públicos de **bolsas CAPES** pagas no país e exterior | • **Defasagem temporal:** os microdados da Coleta Sucupira só são consolidados e publicados após fechamento do ano-calendário (dados de 2026 só ficam disponíveis em 2027)<br>• Não identificam **Tema da Rede GAIA**, **crédito CAPES Código 001**, **cotutela/dupla titulação detalhada**, nem **setor não acadêmico** |
| **CNPq** (Mapa de Fomento, Painéis BI, Séries Históricas, Base dos Dados) | • Bolsas no país e exterior (modalidade, vigência, país, IES)<br>• Bolsas de Produtividade (`PQ`/`DT`) e projetos de fomento por IES/pesquisador/ano (exportáveis em CSV/planilhas) | • Sem API pública aberta do Lattes em massa (acesso restrito a convênio institucional / LGPD)<br>• Sem vínculo aos temas/ações da Rede GAIA |
| **FAPs Estaduais** (BV-FAPESP, FAPEG, FAPERJ, FAPERGS) | • **BV-FAPESP** (`bv.fapesp.br`) é muito rica: bolsas, auxílios por IES/município/ano ligados a artigos e patentes<br>• **FAPERJ/FAPERGS/FAPEG** oferecem listagens de editais/contemplados em portais de transparência | • Heterogeneidade técnica entre estados (maioria sem API padronizada; exige download manual/scraping de listas)<br>• Não informam execução orçamentária interna nem vínculo GAIA |
| **SIGAA e portais institucionais** (ex.: UFG via `api.ufg.br`, IF Goiano, relatórios PROPPG/SRI) | • **Disciplinas em língua estrangeira** e nº de matriculados (Dimensão 3)<br>• **Editais e discentes em mobilidade** interna/sem bolsa CAPES (Dimensão 5)<br>• **Acordos internacionais vigentes** na SRI/CORIN (Dimensão 2)<br>• Projetos de pesquisa/extensão com flag de **cooperação internacional** | • Cada uma das 6 IES da GAIA usa infraestrutura/ERP próprio (UFG/IF Goiano têm SIGAA; outras têm sistemas diferentes), impossibilitando um conector único imediato<br>• Não contém comprovantes padronizados da CAPES (listas de presença, apólices, relatórios individuais, portarias de afastamento) |

> **Conclusão estratégica:** A plataforma já tem coletores para **Sucupira** (`ppgs_sucupira.py`), **OpenAlex/Unpaywall/DOAJ** (produções científicas), **ORCID**, **ROR** e **páginas de PPGs** (`ppgs_urls.py`, `ppgs_traducao.py`). Portanto, **o questionário ao PPG NÃO deve perguntar o que já vem da Sucupira/OpenAlex**, focando exclusivamente no que nenhum sistema externo captura com o recorte da Rede e **exigindo upload de evidência no mesmo ato** para não perder documentos.

### 4.2 Estrutura recomendada do Questionário aos Representantes de PPG

Estratégia em **duas ondas** (exatamente como você propôs):
- **Onda A (imediata — dados de 2026 com prazo definido):** captura fatos frescos, com anexo imediato de comprovantes enquanto docentes/secretarias ainda os têm à mão.
- **Onda B (subsequente — complementação 2017–2024):** preenche apenas as lacunas da Linha de Base que os microdados da Sucupira/CAPES não entregam (disciplinas IoC antigas, eventos IaH no campus, acolhimento, mobilidades financiadas por outras fontes, parcerias não acadêmicas).

**Blocos e perguntas essenciais do Questionário (Onda A — 2026):**
1. **Identificação e Enquadramento (pré-preenchido do sistema para simples confirmação):**
   - Tema(s) estratégico(s) GAIA ao(s) qual(is) o PPG pertence;
   - Responsável focal do PPG e e-mail institucional + e-mail da secretaria;
   - URL oficial do PPG em português e URL(s) da(s) versão(ões) em inglês/espanhol (`comunicacao_ppgs`).
2. **Dimensão 2 — Cooperação e Visibilidade Internacional (2026):**
   - Novos acordos/convênios ou renovações com participação do PPG (parceiro, país, tipo, vigência + **PDF do acordo/extrato DOU**);
   - Discentes em **cotutela ou dupla titulação** ativa/concluída (país, IES parceira, nº de alunos + **PDF do termo**);
   - **Bancas de defesa** com participação estrangeira (mestrado/doutorado, presencial/remota, país do membro externo + **ata PDF**);
   - Participação relevante de docentes/discentes em eventos no exterior (visibilidade internacional).
3. **Dimensão 3 — Internacionalização do Currículo (IoC) e Multilinguismo:**
   - Disciplinas ofertadas em **língua estrangeira** no semestre/ano (nome, idioma, nº de matriculados + **ementa PDF**);
   - Módulos **COIL** / disciplinas compartilhadas virtualmente e ações de **PLE/PLA** ou capacitação linguística/intercultural (+ programa/certificado PDF).
4. **Dimensão 4 — Internacionalização em Casa (IaH):**
   - Eventos internacionais sediados no campus/PPG (título, tipo, data, público total e internacional + **programação/lista de presença PDF**);
   - Ações de **acolhimento** (`ALJ`, `AUX`, `PSI`, `PLE`, `VAM`) e **presença de estrangeiros sem mobilidade formal** (professor visitante convidado, pesquisador em cooperação sem bolsa).
5. **Dimensão 5 — Mobilidade não-CAPES / Complementar (2026):**
   - Mobilidades IN e OUT financiadas por **FAPs, CNPq, recursos próprios ou instituições estrangeiras** (modalidade, país, duração, categoria — evitando duplicar bolsas já lançadas na CAPES dentro da plataforma).
6. **Dimensão 6 — Produção Intelectual e PI (em cooperação internacional):**
   - Indicação de produções de **2026** com coautor estrangeiro ou veículo internacional, **confirmação do crédito CAPES Código 001** (obrigatório na execução — Portaria 206/2018 e Edital 17.4), sinalização para compor a **amostra (até 3 por tema/IES)** ou **destaques de impacto (até 3 por IES)** (+ **link DOI / PDF**);
   - Registros de **Propriedade Intelectual / Patentes / Software** em colaboração internacional (Dimensão 7/6).
7. **Dimensão 7 — Setor Não Acadêmico:**
   - Parcerias com empresas, governos, ONGs, sociedade civil ou polos de desenvolvimento associadas ao PPG + produtos/tecnologias transferidas à sociedade (+ **comprovante PDF**).
8. **Execução das Ações e Metas do Plano de Ação sob responsabilidade do PPG:**
   - Atualização objetiva das metas de 2026 (valor atingido / estágio qualitativo + **evidência PDF** + justificativa se abaixo de 80%).

### 4.3 Local de guarda documental
- Hoje o banco já tem a tabela central `arquivos` e chaves `arquivo_id` nas tabelas (`acordos_cooperacao`, `disciplinas_ioc`, `iniciativas_ioc`, `eventos_iah`, `acolhimento_iah`, `plano_acao`, `producoes_intelectuais`, `documentos`), **mas a maioria é opcional** e não há um **"Cofre Documental do PPG / do Tema"** pesquisável para o gestor navegar por todos os comprovantes enviados. Tornar o anexo **recomendado ou obrigatório na submissão do questionário** resolve a perda histórica.

---

## 5. Modelos de acordos, guias de financiamento e políticas de propriedade intelectual

- **O que diz a Proposta GAIA (`rede gaia - capes global.md`, p. 205, Estratégia II-4):** Prevê expressamente um **"Repositório Digital de Recursos"**: *"criar uma plataforma online com modelos de acordos, guias de financiamento e políticas de propriedade intelectual, o que permitirá agilizar processos e servir como um banco de conhecimento acessível"*.
- **O que existe hoje na plataforma:** **Não existe.**
  - O sistema possui o cadastro de **acordos já firmados ou em prospecção** (`acordos_cooperacao`) e o registro de **ativos/pedidos de patentes** (`propriedade_intelectual`), além de `documentos` (que guarda comprovações jurídicas/bolsistas como ofícios, PEIs, cartas FAP, apólices e comprovantes de retorno).
  - Não há seção de **biblioteca de templates/modelos editáveis** (minutas padrão de MoU, acordo de cotutela, termos de confidencialidade), **guias de editais/financiamento internacional** nem **compêndio das políticas de PI das 6 IES**.
- **Recomendação:** Criar uma seção simples de **Biblioteca / Repositório de Recursos da Rede** (mesmo estática ou alimentada via upload administrativo com categoria `modelo_acordo`, `guia_financiamento`, `politica_pi`, `kit_divulgacao`) visível a todas as IES.

---

## 6. Seminário anual da rede — existência, fotos, comprovantes, links, apresentações e cronograma

- **Previsão normativa:**
  - **Edital nº 13/2025, item 7.3:** *"A Rede deverá promover seminário anual para estimular o intercâmbio de melhores práticas e experiências entre as instituições participantes..."*
  - **Proposta GAIA (p. 205–206):** Prevê o **Seminário da Rede** (anual), além da *International Week* e *Policy Dialogues*.
- **O que existe hoje na plataforma (`eventos_iah` / `public/assets/js/dados/campos/registro.js`):**
  - Há o registro de evento com `tipo_evento = 'seminario'` e o checkbox **`is_seminario_anual_rede`** (*"Seminário anual de intercâmbio da Rede (item 7.3)?"*).
  - **Campos atuais:** `instituicao_id`, `titulo`, `tipo_evento`, `is_seminario_anual_rede`, `data_realizacao`, `publico_estimado`, `publico_internacional`, `descricao`, `tema_id`, `ano`, `arquivo_id`.
- **O que NÃO existe hoje:**
  - **Fotos:** o campo `arquivo_id` aceita apenas **1 arquivo PDF** (`accept="application/pdf"`); não há upload nem galeria de fotos (JPG/PNG/WebP).
  - **Links de páginas / transmissão / anais:** não há campo `url_evento` nem `url_gravacao` (ao contrário de `comunicacao`, que tem `url_comprovacao`).
  - **O que foi apresentado e cronograma:** não há campo estruturado para **cronograma/programação** nem repositório múltiplo para **arquivos de apresentações/slides** (hoje cabe apenas dentro do texto corrido `descricao` ou misturado no único PDF de *"Programação / Lista de Presença"*).
- **Recomendação:** Para o Seminário Anual (e eventos estratégicos), criar uma ficha estendida ou tabela satélite de anexos do evento permitindo múltiplos arquivos (`fotos`, `cronograma`, `lista_presenca`, `apresentacoes`, `certificados`) e URLs (`url_pagina`, `url_gravacao`).

---

## 7. Policy briefs, manuais técnicos para extensionistas, infográficos interativos e vídeos com legendas

- **Previsão na Proposta GAIA (p. 205–206, Estratégia III-1 — Plataforma Digital de Conhecimento Aplicado):** Consta literalmente o compromisso de desenvolver portal único e multilíngue com *"policy briefs para gestores, manuais técnicos para extensionistas, infográficos interativos e vídeos com legendas para a sociedade"*.
- **O que existe hoje na plataforma:** **Não contempla.**
  - A aplicação atual foi construída como **sistema de gestão, monitoramento normativo e prestação de contas** para a CAPES e gestores da Rede (`redes/*`).
  - Mesmo o módulo `comunicacao` (`acao-de-comunicacao-e-divulgacao.js`) só classifica tipos genéricos (`SITE_INSTITUCIONAL`, `REDE_SOCIAL`, `IMPRENSA`, `EVENTO`, `OUTRO`) com 1 link e 1 PDF — não possui catalogação ou publicação interativa de *policy briefs*, manuais técnicos de extensão, infográficos interativos públicos ou players de vídeo com faixas de legenda (`.vtt`/`.srt`).

---

## 8. Portal em PT/EN/ES, dashboards, mapas interativos de parcerias, banco de oportunidades e perfis institucionais padronizados

Verificação ponto a ponto entre a **Proposta GAIA (p. 206, Estratégia IV-2)** e o código atual:

- **Idiomas PT, EN e ES:** **Implementado na interface interna e pública.** O motor `public/assets/js/core/i18n.js` e os dicionários em `public/assets/js/i18n/` suportam **5 idiomas**: Português (`pt-BR`), Inglês (`en`), Espanhol (`es`), além de Francês (`fr`) e Chinês (`zh`). *(Nota: os dicionários traduzem a interface do sistema; conteúdos dinâmicos digitados pelos usuários permanecem no idioma cadastrado.)*
- **Dashboards e Mapas Interativos de Parcerias:** **Implementado na área restrita (autenticada), não em portal público aberto.** Existem dashboards para cada dimensão e mapa-múndi SVG interativo em `dimensoes/cooperacao` (`mapa-cooperacao.js`) com visão por Países, Continentes e Blocos. Porém, dados nominais/operacionais são protegidos por login/RBAC (LGPD — `T-01`), e hoje **não há um hotsite/vitrine pública** expondo agregados abertos de parcerias sem autenticação.
- **Banco de Oportunidades:** **Não existe.** Só existem `editais_internos` (editais internos de seleção de bolsistas da rede — Edital 16.1) e o campo textual `"oportunidades"` dentro da análise SWOT. Não há mural/banco pesquisável de bolsas abertas, chamadas para COIL, missões ou vagas para parceiros externos.
- **Perfis Institucionais Padronizados:** **Não existe vitrine padronizada pública das 6 IES/PPGs.** Os dados institucionais residem na tela interna de Diagnóstico / Estrutura.

> **Reflexão estratégica (itens 5, 7 e 8):** O sistema atual entrega excelentemente o **"sistema de gestão interna e prestação de contas CAPES"** (Estratégia I-3 / Monitoramento), mas **ainda não possui a camada pública de "Portal/Vitrine de Internacionalização e Conhecimento Aplicado"** descrita na Proposta GAIA (Estratégias II-4, III-1 e IV-2). Vale decidir se essa vitrine pública será um subconjunto público deste próprio sistema (páginas abertas em `public/` consumindo endpoints públicos sanitizados sem dados pessoais) ou um portal CMS institucional integrado (como o microsite citado pela UFG na p. 219).

---

## 9. Data dos checkpoints semestrais e envio prévio de formulário aos PPGs

- **O que consta na Proposta GAIA (p. 207):** Define o papel dos **Checkpoints Semestrais** (reunião conjunta do **Comitê Gestor + Comitê Administrativo + Coordenadores de Tema** para analisar planos de ação, projetos, orçamento, resultados e dificuldades) e dos **Relatórios Semestrais**, mas **não fixa datas exatas** no texto.
- **Como definir as melhores datas (alinhado ao Edital 8.1 e à vigência da GAIA `01/06/2026 – 31/05/2031`):**
  - Como o ano de vigência dos projetos inicia em **junho/2026** (e os marcos anuais/intermediário/final da CAPES fecham ao término de cada ano de vigência — maio/junho — além do fechamento fiscal de dezembro):
    - **Checkpoint Semestral 1 (Fechamento do ano civil / preparação Sucupira e Orçamento):** sugerido entre **25 de novembro e 10 de dezembro**;
    - **Checkpoint Semestral 2 (Aniversário anual de vigência / Avaliação Intermediária do Ano 2 e Relatórios Anuais Ano 1 e Ano 3):** sugerido entre **15 e 30 de maio** (ou primeira semana de junho).
- **Sobre enviar formulário antes e discutir com dados em mãos:** **Sim, é a melhor prática de governança.**
  - Se o formulário fecha semestralmente **sem coleta prévia**, a reunião vira relato oral sem lastro e perde foco decisório.
  - **Cadência recomendada:**
    1. **`D - 21 dias`:** Sistema dispara formulário simplificado aos representantes de PPG e responsáveis de ações com prazo até `D - 7`;
    2. **`D - 6 dias`:** Sistema fecha um **Painel Pré-Checkpoint automático** (metas < 80%, ações atrasadas, saldo financeiro repassado × executado por tema/IES, PPGs sem resposta);
    3. **`Dia D`:** Reunião executiva do Checkpoint Semestral focada exclusivamente em destravamento de pendências, remanejamento orçamentário e mitigação de riscos;
    4. **`D + 5 dias`:** Registro da Ata e deliberações no sistema.

---

## 10. Adaptações para os coordenadores de temas nos checkpoints trimestrais

- **O que já existe no sistema:**
  - A tabela/formulário `reunioes` já aceita `instancia = "coordenacao_tema"` com seleção de `tema_id`;
  - Na Onda 5, o endpoint `GET /api/indicadores/{rede}/cumprimento-metas/{marco}` ganhou filtro `tema_id` e detalhamento `por_tema`.
- **Adaptações necessárias para suportar Checkpoints Trimestrais de Tema na prática:**
  1. **Marcos/Alertas Trimestrais por Tema:** hoje `marcos_governanca` e `monitoramento_prazos.py` só cobram os marcos formais da CAPES. Faltam lembretes de ciclo trimestral (`T1, T2, T3, T4`) para os Coordenadores de Tema;
  2. **Painel ("Sala") do Coordenador de Tema:** visão unificada filtrada no seu Tema mostrando: (i) PPGs vinculados (`tema_ppg`) com contato dos representantes, (ii) ações e metas em semáforo (no prazo / < 80% / sem atualização no trimestre), (iii) orçamento e repasses do tema, (iv) últimas reuniões/atas do tema;
  3. **Pauta automática do Checkpoint Trimestral:** botão *"Gerar Pauta do Trimestre"* listando automaticamente ações em atraso, bolsas/missões previstas para os próximos 90 dias e metas não atualizadas.

---

## 11. Espaço no sistema para comprovantes e registros de checkpoints e reuniões

- **O que já existe (`reunioes` + `reuniao_participantes` em `app/models/onda0_entidades.py` e `reuniao.js`):**
  - Campos já disponíveis: `instancia` (`comite_gestor`, `comite_administrativo`, `coordenacao_tema`), `data`, `primeira_reuniao`, `pauta`, `participantes`, lista estruturada de presença (`reuniao_participantes`), `deliberacoes`, `data_envio_capes`, `tema_id`, `ano`, `ies` e **1 campo `arquivo_id` (*"Ata da Reunião (PDF)"*)**.
- **O que falta adaptar para os Checkpoints:**
  1. **Classificação e competência do checkpoint:** incluir campo `tipo_reuniao` (`ordinaria`, `extraordinaria`, `checkpoint_semestral`, `checkpoint_trimestral_tema`, `comite_internacionalizacao`) e `periodo_referencia` (ex.: `2026-T3`, `2026-S2`), evitando que atas de checkpoints se percam no meio de reuniões operacionais comuns;
  2. **Múltiplos comprovantes da reunião:** hoje `arquivo_id` guarda **só 1 PDF**. Para armazenar juntos **ata assinada**, **lista de presença**, **apresentação/slides usados no checkpoint** e **link da gravação em vídeo**, vale adicionar campo `url_gravacao` e permitir múltiplos anexos por reunião (ex.: tabela `reuniao_anexos` ou lista de arquivos).

---

## 12. Todo o ciclo é positivo? Existe algum ciclo passivo?

- **O que a Proposta GAIA chama de "ciclo positivo" (p. 207):** refere-se ao loop contínuo de governança (planejar → executar → monitorar nos checkpoints → ajustar riscos → relatar → retroalimentar o planejamento).
- **Como o sistema opera hoje (radiografia real dos ciclos em `app/tasks/`):**
  - **Ciclos ATIVOS (executam sozinhos por cron/APScheduler em `app/tasks/scheduler.py`):**
    1. *Cobrança humana / e-mails automáticos (`cron/` e `monitoring/`):*
       - `cobrar_documento` (diário): cobra e suspende membro que não subiu documento do papel;
       - `contrato_vencer` (diário): avisa acordos internacionais perto do vencimento;
       - `prazos_bolsa` (diário): cobra retorno (60d), PC chegada (30d), PC retorno (60d) e interstício (60m);
       - `monitoramento_prazos` (diário): avisa janelas de 30/15/7 dias dos 11 marcos CAPES e pendências nos relatórios abaixo de 100%;
       - `cadastro_incompleto` (semanal), `beneficiario_ficha` (semanal), `dados_rede` (semanal — avisa só se toda uma etapa/dimensão está com zero registros) e `resumo_cadastros` (seg–sex).
    2. *Coletores automáticos passivos para o usuário (`coletores/` + `diario.py`):* PTAX, OpenAlex, Unpaywall/DOAJ, ORCID, ROR, validação de link de comunicação, URLs/tradução de PPGs e cálculo de indicadores deriváveis (`dimensoes_calcular`).
  - **Onde o ciclo ainda é PASSIVO hoje (depende de alguém lembrar de abrir e preencher):**
    1. **Atualização de metas das ações (`plano_acao`):** o sistema **não envia** questionário/cobrança periódica aos responsáveis das ações nem cobra registro de cumprimento trimestral/semestral;
    2. **Checkpoints trimestrais e semestrais:** não há cron de preparação pré-checkpoint nem cobrança automática da ata pós-checkpoint;
    3. **Tradução de páginas de PPGs (`comunicacao_ppgs`):** verifica tecnicamente, mas **não envia cobrança por e-mail** para os programas sem versão em outro idioma;
    4. **Coleta periódica com os PPGs das 7 dimensões:** não há formulário/campanha ativa com prazo automático para os PPGs reportarem avanços (disciplinas IoC, eventos IaH, parceiros D7, cotutelas).
- **Reflexão sobre equilíbrio Ativo × Passivo:**
  - Os coletores externos (Sucupira, OpenAlex, PTAX, ROR, verificador de URLs) **devem permanecer silenciosos/passivos para o usuário** (coletando dados sem incomodar pessoas).
  - Já os **ciclos de cobrança ativa devem ser cirúrgicos e direcionados por responsabilidade**, senão a rede inteira passa a ignorar os e-mails por fadiga de alertas: *cobrar o responsável específico pela Ação/PPG na véspera do checkpoint* (não o Comitê Gestor inteiro por cada detalhe).

---

## 13. Cobrança para tradução de páginas dos PPGs (destinatários, escopo, periodicidade e cadência)

### 13.1 O que dizem as normas e a Proposta GAIA
- **Edital nº 13/2025, item 12.1.12-b:** A contrapartida refere-se à *"Produção das páginas dos programas de pós-graduação **participantes da Rede** em outros idiomas, incluindo a divulgação na instituição por diferentes meios"*.
- **Na Proposta GAIA (pp. 211–222):**
  - `UFRRJ`, `IF Goiano` e `UFG` comprometeram expressamente as páginas dos **PPGs participantes da Rede** (embora a UFG mencione criar portal central da "Rede Gaia - Escola Doutoral").
  - `UNIFESP` mencionou *"PPGs da instituição"* e `UNISC` informou que *todos os seus PPGs já contam com páginas em inglês e espanhol*.

### 13.2 Respostas recomendadas às suas 4 subperguntas
1. **Cobrar somente PPGs da Rede ou todos os PPGs da universidade?**
   - **Cobrança ativa formal: SOMENTE aos PPGs participantes da Rede (`tema_ppg`).** Motivo: é essa a obrigação auditada pela CAPES como contrapartida da Rede; cobrar PPGs alheios à Rede por um sistema externo gera ruído institucional e falta de governança ("por que este programa precisa responder à Rede GAIA?").
   - Se a universidade (como UNIFESP/UNISC) monitorar todos os seus PPGs internamente, os demais devem aparecer apenas em **painel diagnóstico para a PROPPG/SRI daquela IES**, nunca recebendo cobrança automática direta como inadimplentes da Rede.
2. **Enviar para e-mail da secretaria e do coordenador?**
   - **Sim, enviar para ambos (`coordenador` + `secretaria`)** no mesmo disparo (ou coordenador no `Para` e secretaria em `Cc`). Motivo prático: o coordenador valida o conteúdo científico/acadêmico e autoriza a publicação; a secretaria (ou TI da unidade) frequentemente operacionaliza o CMS institucional. Enviar apenas a um dos dois costuma travar a entrega.
3. **De quanto em quanto tempo verificar tecnicamente a tradução (`ppgs_traducao.py`)?**
   - **Atenção ao comportamento atual do código:** Hoje, apesar de `diario.py` agendar `ppgs_traducao` semanalmente, a linha `if d.get("traducao_verificada_em") and not c.forcar: continue` em `app/tasks/coletores/ppgs_traducao.py` faz com que **um PPG já verificado nunca mais seja rechecado automaticamente**!
   - **Cadência técnica ideal:**
     - **PPGs sem tradução detectada (`traduzido = False`):** rechecar **semanalmente ou quinzenalmente** em silêncio — assim, no instante em que o PPG publicar `/en` ou `/es`, o sistema detecta sozinho e **interrompe cobranças futuras**;
     - **PPGs já traduzidos (`traduzido = True`):** rechecar **semestralmente** (a cada 180 dias) apenas para confirmar que o link não quebrou (`link_original_ok` / link traduzido ativo).
4. **Se não identificada a tradução, de quanto em quanto tempo cobrar o programa?**
   - **Cadência recomendada:** **a cada 60 dias (bimestral)** ou **por trimestre (90 dias antes de cada checkpoint)** — **nunca semanal ou diariamente**.
   - **Escalonamento saudável:**
     - *Dia 0 (detecção inicial):* aviso orientativo ao Coordenador + Secretaria do PPG explicando o compromisso da Contrapartida II (inglês e/ou espanhol) e anexando o template padrão da Rede;
     - *+60 dias (ainda sem tradução):* 2º lembrete ao PPG + aviso consolidado para o representante da respectiva IES no **Comitê Administrativo** (pois na proposta da UFRRJ/UNIFESP/URCA a execução envolve o departamento de TI da IES, não só o PPG!);
     - *Antes dos Checkpoints Semestrais:* relatório de conformidade por IES para o Comitê Gestor.

---

## 14. Desconsiderar "Plano de Ação" e usar "Ação", com as metas dentro das ações

- **Como o sistema realmente funciona hoje:**
  - Estruturalmente, **o sistema já está modelado exatamente como você descreveu**:
    `Tema` → `N` registros em `plano_acao` (onde **cada registro é uma Ação**) → dentro de cada registro existem as `indicadores` / metas (`Indicadores & Metas`, qualitativas e quantitativas).
  - Na interface de formulário (`public/assets/js/dados/campos/acao-do-plano-de-acao.js`), o título já é *"Ação do Plano de Ação"*, mas o menu/página e vários textos misturam *"Plano de Ação"* (nome da coleção/módulo e da seção global no Edital 12.1.6) com *"Ação"* (o item individual dentro do tema).
- **Recomendação prática:**
  - **Não renomear a tabela nem a rota de API (`plano_acao` / `/planos`)** — isso evitaria quebrar dezenas de integrações, migrações e testes;
  - **Ajustar apenas os rótulos visíveis na interface (UI)**: chamar o módulo/relatório consolidado de **"Plano de Ação da Rede"** (alinhado ao Edital 12.1.6), e dentro de cada Tema chamar os cards/botões estritamente de **"Ações do Tema"**, **"Nova Ação"**, **"Metas da Ação"** — nunca "Criar Plano de Ação" quando o usuário está criando uma Ação individual.

---

## 15. Campo para registrar vigência em Ação

- **Sim, já existe.** Na tabela `plano_acao` (`app/models/rede.py`) e no formulário `acao-do-plano-de-acao.js`, há três campos de data:
  - `data_inicio` (*"Início"*);
  - `data_fim` (*"Término Previsto"*);
  - `prazo` (*"Prazo"*, hoje marcado como `somenteEdicao: true`).
- **Observação:** Na Proposta GAIA (pp. 223–225), as ações realmente têm **vigências próprias** (ex.: `01/06/2026 – 31/05/2031`, `01/06/2026 – 31/12/2029`, `01/07/2026 – 31/07/2028`, `01/07/2028 – 31/07/2030`). Basta renomear visualmente `data_inicio` / `data_fim` para **"Início da Vigência"** / **"Fim da Vigência"** e adicionar validação opcional garantindo consistência com a vigência geral da Rede (`2026–2031`).

---

## 16. Responsável pela Ação, distribuição da carga de metas (~40+ metas por tema) e cobrança ativa

- **Diagnóstico atual do sistema (`acao-do-plano-de-acao.js` e `app/models/rede.py`):**
  1. `plano_acao.responsavel` hoje é **texto livre (`String`)**, sem e-mail nem vínculo a `membros_comite` / `usuarios` / `tema_ppg`;
  2. Pior: no formulário atual, `responsavel` está com `"somenteEdicao": true` — **nem aparece na criação de uma nova ação!**;
  3. Não existe campo vinculando uma `Ação` a um `codigo_ppg` específico, e as metas dentro de `indicadores` (JSONB) também não possuem responsável individual.
- **Por que vincular cada Ação a um único PPG não resolve 100% dos casos na Rede GAIA?**
  - Olhando a seção `5. PLANO DE AÇÃO` da Proposta GAIA (`rede gaia - capes global.md`, pp. 223–273): existem **38 ações** distribuídas nos 4 temas (10 em Biodiversidade, 12 em Saúde Única, 8 em Equidade, 8 em Ciência & Inovação), cada uma com **8 a 12 metas** (portanto são frequentemente **80 a 120+ metas por tema**, bem mais do que 40!).
  - Além disso, na GAIA cada ação está associada a uma **IES executora** (`UFG`, `IF Goiano`, `URCA`, `UFRRJ`, `UNIFESP`, `UNISC`), e **várias ações são transversais ou multi-programa** dentro daquela IES (não pertencem a um único PPG só — ex.: *"Integração Transversal entre os Temas"*, *"Estruturação acadêmica para internacionalização"*, *"Promoção da Diversidade"*).
- **Arranjo organizacional ideal (descentralizado e automatizável):**
  1. **Responsável nominal obrigatório por Ação** (com **ID de usuário/membro + e-mail** e IES executora, exposto já na criação): quando a ação pertence a 1 PPG, o próprio **representante daquele PPG** é o responsável; quando envolve vários PPGs ou gestão institucional da IES, o coordenador do tema indica **1 líder/ponto focal daquela ação na IES executora**;
  2. **Vínculo opcional M:N (ou lista `ppgs_vinculados`) com `tema_ppg`:** permite saber quais PPGs executam a ação sem obrigar que toda ação caiba em 1 único PPG;
  3. **Opção de delegação por Meta (facultativa):** se uma ação grande tiver 12 metas de naturezas muito distintas (ex.: uma de ensino COIL e outra de patentes), permitir opcionalmente informar o responsável daquela meta específica (herdando o responsável da Ação por padrão);
  4. **Ciclo ativo de prestação de status:** com `responsavel_email` real, o sistema envia **link direto/notificação ativa** apenas para o responsável daquela Ação (ex.: 15 dias antes do checkpoint trimestral/semestral) pedindo que atualize suas **8–12 metas** e anexe evidências. Assim, o **Coordenador de Tema deixa de digitar ~100 metas** e passa apenas a **revisar, cobrar inadimplentes e consolidar o painel do Tema**!

---

## 17. Estrutura de orçamento aprovado (Comitê Gestor / Tema → Missões, Ações, Bolsas) + Repasse CAPES

### 17.1 Aderência à Proposta GAIA e ao Edital
O desenho que você descreveu reproduz **fielmente** o Capítulo 6 da Proposta GAIA (`6.1 Recursos do Comitê Gestor por IES -> Missões, Ações Institucionais, Bolsas` e `6.2 Recursos por Tema -> Missões, Manutenção de Projetos, Bolsas`) e o item 13.1 do Edital nº 13/2025.

### 17.2 O que já existe hoje e o que precisa ser ajustado no sistema

| Requisito pedido por você | Como está hoje no código (`orcamento.py`, `orcamento_service.py`, `linha-orcamentaria.js`, `orcamento.js`) | Lacuna / Ajuste necessário |
|---|---|---|
| Duas entradas principais: **Comitê Gestor (por IES)** ou **Tema** | O banco exige nível exclusivo (`comite_gestor` com `instituicao_id`, `tema` com `tema_id`, ou `projeto` com `projeto_id`). No form, aparecem **3 opções** (`Comitê Gestor / IES`, `Tema Estratégico`, `Projeto de Cooperação`). | Se a GAIA concentra todo recurso nos níveis CG e Tema (cap. 6.2 tem `projetos = R$ 0`), pode-se destacar **2 escolhas principais (Comitê Gestor por IES ou Tema)** e ocultar/deixar avançado o nível `projeto`, criando UX em etapas (ou formulário matricial). |
| Detalhamento por **Missões**, **Ações (Institucionais / Manutenção)** e **Bolsas** | `linha-orcamentaria.js` oferece 4 rubricas (`missoes_trabalho`, `manutencao_projetos`, `acoes_institucionais`, `bolsas`), **PORÉM `OrcamentoCreate.validar_rubrica_oficial` (`app/schemas/orcamento.py:242`) bloqueia `acoes_institucionais` (retorna HTTP 422)**! | **Correção pontual necessária:** incluir `"acoes_institucionais"` nas rubricas aceitas por `OrcamentoCreate` / `OrcamentoUpdate` (especialmente para `nivel="comite_gestor"` — pois `DespesaRede.ck_despesas_rubrica` já aceita `"acoes_institucionais"`!). Além disso, permitir cadastrar as 3 rubricas (Missões, Ações, Bolsas) em uma mesma tela em vez de 3 cadastros isolados. |
| Informar **valor repassado pela CAPES + instrumento + data** | Já existe na coleção **`repasses`** (`valor_repassado`, `tipo_instrumento`, `data_repasse`, `ies`, `tema_id`, `ano`, `numero_auxpe`, `numero_processo`, `prazo_prestacao_contas`). | Melhorar o fluxo permitindo registrar/vincular o repasse diretamente no contexto do orçamento da IES/Tema (não como módulo isolado distante do orçamento aprovado). |
| Acompanhar **Disponível, Reservado e Gasto a partir do Repassado** | Hoje `orcamento.js` (linha 478) e `obter_resumo_financeiro` calculam `livre = aprovado - reservado - executado` (**a partir do Orçado/Aprovado**, não a partir do **Repassado pela CAPES**!). | **Ajuste essencial:** distinguir dois indicadores na tela:<br>1. **Orçamento Aprovado (Teto 4 anos/Ano)** × Planejado;<br>2. **Saldo Financeiro em Conta (`Repassado CAPES − Reservado − Gasto`)** para custeio (`Missões` e `Ações/Manutenção`).<br>*(Atenção normativa para **Bolsas**: pelo item 26.2 do Edital, bolsas são pagas **diretamente pela CAPES ao bolsista**, sem repasse financeiro à conta do pesquisador; logo, em `Bolsas`, o disponível mede-se sobre o **orçado/aprovado ou cotas**, nunca por saldo bancário AUXPE!)* |

---

## 18. Cadastrar tudo de toda a universidade vs. exibir só o que pertence a Temas e PPGs da Rede GAIA

### 18.1 Avaliação dos dois lados da decisão

| Critério | Cadastrar tudo da IES no banco (e filtrar na visualização) | Cadastrar/importar somente o escopo da Rede GAIA |
|---|---|---|
| **Visão institucional (PROPPG/SRI)** | Alta: permite comparar evolução da Rede contra a média da universidade e reaproveitar diagnósticos institucionais. | Baixa: enxerga apenas a fração da Rede. |
| **Conformidade CAPES (risco de erro nos relatórios)** | **Alto risco se não houver trava forte:** cotas do Anexo II (máx. 3 por tema/IES, teto 60/75/90), regra dos 80%, e cobertura do item 14.5 **só podem contar registros da Rede**. | **Baixo risco:** tudo na base já pertence à Rede. |
| **Carga de trabalho manual (triagem)** | **Alta se ingênua:** se OpenAlex/Sucupira/SIGAA trouxerem 3.000 artigos/ano ou dezenas de acordos da universidade inteira e alguém tiver que classificar um por um em Tema X/Y/Z, o trabalho operacional fica inviável. | **Baixa:** o usuário cadastra ou importa apenas o recorte dos PPGs participantes. |

### 18.2 Arquitetura recomendada (o melhor dos dois mundos sem sobrecarregar ninguém)

Se você optar por **ingestão ampla por IES (toda a universidade)** mantendo painéis/relatórios restritos à **Rede GAIA**, adote **três regras de proteção para o trabalho humano não explodir**:

1. **Filtro automático pelo cadastro de PPGs da Rede (`tema_ppg`) na própria coleta:**
   - Os coletores automáticos (Sucupira, OpenAlex, páginas, SIGAA) podem até guardar o **catálogo completo da IES** em tabelas auxiliares de referência/diagnóstico (ex.: `comunicacao_ppgs` geral ou `catalogo_institucional`), **mas só promovem/vinculam automaticamente ao painel da Rede** registros cujo **`codigo_ppg` conste em `tema_ppg`**.
   - Se o PPG participa de **apenas 1 Tema**, o coletor já preenche o `tema_id` **automaticamente** (zero esforço manual!).
   - O esforço humano de classificação temática só ocorre nos casos excepcionais em que um PPG participa de **2 ou mais Temas** ou quando a produção/acordo vem sem vínculo de PPG.
2. **Estado explícito de escopo (`escopo_rede` = `'rede_gaia' | 'geral_ies' | 'pendente_triagem'`):**
   - Nunca misturar registros gerais da IES na mesma query sem filtro. Todas as views e cálculos CAPES (`vw_cota_producao_intelectual`, `vw_equidade_ppg_ies`, `vw_cobertura_beneficiarios_ies`, relatórios de prestação de contas e regra dos 80%) devem filtrar estritamente `escopo_rede = 'rede_gaia'` e `tema_id IS NOT NULL` (ou `nivel = 'comite_gestor'` quando institucional da rede).
3. **Fluxo de "Caixa de Entrada / Pré-cadastro" para o PPG validar (não digitar):**
   - Em vez de despejar dados de toda a universidade diretamente nos dashboards da Rede (ou forçar digitação do zero), os dados puxados do OpenAlex/Sucupira/SIGAA entram como **sugestões pré-preenchidas por PPG**. O representante do PPG simplesmente seleciona em lote o que faz parte das ações da Rede GAIA e escolhe o Tema (1 clique), garantindo **integridade para a CAPES** e **baixo esforço humano**.

---

## Referências Verificadas

- **Proposta Rede GAIA (CAPES-Global.Edu):** `CAPES Global.edu - Documentos e Extracao/rede gaia - capes global.md` (Cap. 4 Governança/Repositório/Portal/Checkpoints pp. 201–222; Cap. 5 Plano de Ação pp. 223–273; Cap. 6 Orçamento pp. 274–293)
- **Edital CAPES nº 13/2025 e Anexos:** itens 4.3, 6.2, 6.5, 7.3, 8.1, 12.1.3, 12.1.6, 12.1.12-b, 13.1, 13.5, 13.6, 16.1, 17.4, 26.2; Anexos II e III
- **Base de código inspecionada:** [rede.py](../../app/models/rede.py), [onda0_entidades.py](../../app/models/onda0_entidades.py), [casa.py](../../app/models/casa.py), [orcamento.py](../../app/models/orcamento.py), [orcamento.py (schemas)](../../app/schemas/orcamento.py), [orcamento_service.py](../../app/services/orcamento_service.py), [indicadores_service.py](../../app/services/indicadores_service.py), [scheduler.py](../../app/tasks/scheduler.py), [dados_rede.py](../../app/tasks/cron/dados_rede.py), [ppgs_sucupira.py](../../app/tasks/coletores/ppgs_sucupira.py), [ppgs_traducao.py](../../app/tasks/coletores/ppgs_traducao.py), [i18n.js](../../public/assets/js/core/i18n.js), [orcamento.js](../../public/assets/js/controllers/orcamento.js) e definições em `public/assets/js/dados/campos/`
- **Fontes externas consultadas via busca web:** Portal Dados Abertos CAPES (`dadosabertos.capes.gov.br`), Portais/APIs SIGAA UFG (`api.ufg.br`) e Dados Abertos IFG, Painéis e Mapa de Fomento CNPq / Base dos Dados, e Biblioteca Virtual FAPESP (`bv.fapesp.br`) / portais FAPERJ, FAPERGS e FAPEG
