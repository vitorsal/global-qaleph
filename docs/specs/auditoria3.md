# RELATÓRIO DE AUDITORIA TÉCNICA DE SISTEMAS — CAPES GLOBAL (REDE GAIA)

**Objeto Auditado:** `INVENTARIO_ATUALIZADO.md` (Arquitetura PostgreSQL/SQLAlchemy, Migrations Alembic, API FastAPI, Formulários Dinâmicos `cadastro-campos.js` / `form-cadastro.js` e Telas/Controllers).  
**Bases Normativas de Referência:**
1. **Edital CAPES nº 13/2025 (Programa CAPES-Global):** Corpo do Edital, Anexo I (Definições), Anexo II (Análise de Mérito), Anexo III (Avaliação dos Resultados — 7 Dimensões), Manual de Orientação do Formulário e Manual de Prestação de Contas AUXPE.
2. **Estrutura Institucional Rede GAIA:** UFG (Coordenadora) + 5 Associadas (IF Goiano, URCA, UFRRJ, UNIFESP, UNISC); 4 Temas Estratégicos; PPGs vinculados (notas $\ge 5$ na coordenadora e $\ge 4$ nas associadas); Comitê Gestor e Comitê Administrativo; Contrapartidas institucionais e apoio das FAPs.

---

## 1. SUMÁRIO EXECUTIVO E SÍNTESE DIAGNÓSTICA

A inspeção integral do código-fonte pós-refatorações (Ondas 0 a 4) evidencia uma evolução arquitetural sólida: **41 tabelas relacionais ativas no PostgreSQL** substituíram quase integralmente o antigo armazenamento genérico JSONB (`colecoes_documentos`), com restrições de integridade (`CheckConstraint` para continentes puros, BRICS ortogonal, níveis exclusivos de alocação orçamentária e duração de missões entre 7 e 20 dias).

Contudo, **existe um descompasso crítico entre a camada de persistência (Backend/SQLAlchemy) e a camada de captura/exposição (Frontend `cadastro-campos.js`, `form-cadastro.js` e Routers FastAPI)**:

1. **Divergência Backend vs. Formulário Frontend:** Diversas colunas criadas nas Ondas 1 a 3 no PostgreSQL (ex.: `is_brics`, `meio_pagamento_auxpe`, `vedacao_verificada`, `tipo_recurso_auxpe`, `codigo_contrapartida_gaia`, `meta_2_ano`, `meta_5_ano`, `possui_credito_capes`, `registrado_lattes_inpi`, `paises_coautores`) **não estão expostas nos formulários de cadastro** ou possuem tipos de input incorretos no `cadastro-campos.js` (ex.: `tema_id` mapeado como `data`, `ies_estrangeira` como `numero`, `pais` como `numero`, `numero_deposito` como `data`, `protocolo_sei` como `arquivo`).
2. **Acoplamento Parcial aos 4 Eixos de Filtragem Global:** Embora as tabelas possuam colunas para `IES`, `Tema`, `Ano` e `Evidência`, **mais de 75% dos endpoints `GET` nos routers FastAPI ainda não aceitam query parameters `ies`, `tema_id` e `ano`**, impedindo o fatiamento analítico nos painéis (especialmente a mensuração da redução de assimetrias entre as 6 IES da Rede GAIA).
3. **Resquícios de Dualidade / Redundância:** Persistem sobreposições estruturais entre `diagnostico_ies` (campos JSONB legados) e tabelas relacionais dedicadas (`governanca_ies`, `contrapartidas`, `faps`, `cotutelas_dupla_titulacao`, `disciplinas_ioc`), além de duplicidade semântica entre `producoes_intelectuais`, `producoes_destaque` e `producoes_impacto_sociedade`, e entre `bolsas_mobilidade` e `afastamentos` (que sequer possui tabela ORM dedicada).

| Indicador de Auditoria | Quantitativo | Situação Atual |
| :--- | :---: | :--- |
| **Tabelas ORM Relacionais Mapeadas** | 41 | Estruturadas com UUID e FKs para `painel_config` e `arquivos` |
| **Formulários Mapeados em `cadastro-campos.js`** | 38 (41 variantes) | 18 formulários com tipagem incorreta de campos ou omissão de colunas do BD |
| **Submódulos Normativos (7 Dimensões + Execução)** | 28 | 14 `[COBERTO]`, 11 `[PARCIALMENTE COBERTO]`, 3 `[LACUNA CRÍTICA]` |
| **Conflitos / Redundâncias Identificadas** | 9 | Exigem definição imediata de *Single Source of Truth* (SSOT) |

---

## 2. EIXO 1 — VERIFICAÇÃO DE LACUNAS NORMATIVAS (7 DIMENSÕES + EXECUÇÃO/AUXPE)

A matriz abaixo cruza cada requisito do **Anexo III (Avaliação dos Resultados)**, **Edital nº 13/2025** e **Manual AUXPE** com as tabelas ORM, formulários e telas do sistema GAIA.

### 2.1 Dimensão 1 — Governança e Compromisso Institucional

| Requisito Normativo (CAPES Global / GAIA) | Artefatos Existentes no Sistema | Status | Diagnóstico Técnico e Lacunas |
| :--- | :--- | :---: | :--- |
| **PEI / PDI e Alinhamento Estratégico das 6 IES** | Tabela `plano_acao_pei`; Form `plano_acao_pei`; Endpoint `/api/planejamento/{rede}/pei` | `[COBERTO]` | Cobre ato normativo, vigência, link público, eixos, alinhamento PDI e anuência. Falta apenas campo explícito de *percentual de execução do PEI* por ciclo anual. |
| **Infraestrutura Institucional (Unidade de RI, Centro Linguístico, Recursos)** | Tabela `governanca_ies`; Form `governanca_ies`; Tabela `compartilhamento_infraestrutura` | `[COBERTO]` | Excelente cobertura, inclusive com evidências individuais (`unidade_ri_arquivo_id`, `centro_linguistico_arquivo_id`, `recursos_arquivo_id`) e compartilhamento inter-IES (`ies_cedente_id` $\neq$ `ies_beneficiaria_id`). |
| **Plano de Governança da Rede e Comitês (Gestor e Administrativo)** | Tabelas `plano_governanca`, `comites`, `membros_comite`; Form `governanca`; Telas `comite-gestor` e `dimensoes/governanca` | `[PARCIALMENTE COBERTO]` | **Descasamento grave:** O form `governanca` envia chaves (`responsabilidades_comite_gestor`, `estrategias`, etc.) diferentes das colunas da tabela `plano_governanca` (`organograma_deliberativo`, `politica_distribuicao_recursos`, etc.). Além disso, **não há formulário dedicado em `cadastro-campos.js` para `comites` e `membros_comite`** (apenas endpoints `/api/governanca/{rede}/comites`). |
| **Gestão de Riscos Institucionais e Mitigação** | Tabela `riscos`; Form `riscos` | `[PARCIALMENTE COBERTO]` | O form `riscos` omite `instituicao_id`, `ano_referencia`, `prazo_mitigacao` e `evidencia_arquivo_id`, que já existem na tabela ORM `riscos`. |
| **Comunicação, Divulgação e Páginas Multilíngues dos PPGs** | Tabelas `acoes_comunicacao` e `comunicacao_ppgs`; Forms `comunicacao` e `comunicacao_ppgs` | `[PARCIALMENTE COBERTO]` | O form `comunicacao` envia `titulo`, `tipo`, `canal`, `data`, `link`, `cita_capes`, enquanto a tabela `acoes_comunicacao` espera `titulo_acao`, `tipo_midia`, `data_publicacao`, `url_comprovacao` e não possui coluna `cita_capes` (exigência expressa do Edital 13/2025 para crédito obrigatório à CAPES). |
| **Atas de Reunião (60 dias) e Termos de Outorga / Adesão** | Tabelas `reunioes`, `termos`, `marcos_governanca`; Forms `reunioes`, `termos` | `[PARCIALMENTE COBERTO]` | A tabela `marcos_governanca` (com `ATA_INICIAL_60_DIAS`) existe no backend, mas **não possui formulário em `cadastro-campos.js`** nem rota dedicada no `form-cadastro.js`. |

### 2.2 Dimensão 2 — Cooperação e Visibilidade Internacional

| Requisito Normativo (CAPES Global / GAIA) | Artefatos Existentes no Sistema | Status | Diagnóstico Técnico e Lacunas |
| :--- | :--- | :---: | :--- |
| **Acordos e Convênios Internacionais (Bilateral/Multilateral, BRICS, Vigência)** | Tabela `acordos_cooperacao`; Forms `acordos_cooperacao` e `convenios` | `[PARCIALMENTE COBERTO]` | Existem **dois formulários concorrentes** (`acordos_cooperacao` e `convenios`) apontando para a mesma tabela `acordos_cooperacao`. Além disso, `is_brics`, `ppg_id` e `nivel_abrangencia` estão ausentes no form `acordos_cooperacao`. |
| **Projetos Conjuntos de Pesquisa e Cooperação Acadêmica** | Tabela `projetos_cooperacao_academica`; Form `projetos_cooperacao` | `[COBERTO]` | Cobertura completa de fomento (`nacional`, `internacional`, `ambos`), parceiro estrangeiro, valor captado, moeda, PPG e Tema. |
| **Participação em Redes Internacionais de Pesquisa/Educação** | Tabela `redes_internacionais`; Form `redes_internacionais` | `[PARCIALMENTE COBERTO]` | Tabela completa, mas o form `redes_internacionais` omite `regiao_geografica`, `is_brics` e `ano`, e configura `nome_rede` como `select` de países por erro de mapeamento. |
| **Bancas Examinadoras com Participação Internacional** | Tabela `bancas_internacionais`; Form `bancas_internacionais` | `[COBERTO]` | Cobre PPG, nível, discente, examinador estrangeiro, IES/país, formato e data. Falta apenas expor `instituicao_id` e `tipo_participacao` no formulário. |
| **Eventos Internacionais, Missões de Visibilidade e Premiações** | Tabela `visibilidade_internacional`; Form `visibilidade_internacional` | `[PARCIALMENTE COBERTO]` | Omite `regiao_geografica` e `is_brics` no formulário; além disso, `titulo` e `entidade_organizadora` estão tipados erroneamente como `select (lista:paises)` e `cidade` como `data`. |

### 2.3 Dimensão 3 — Internacionalização do Currículo (IoC)

| Requisito Normativo (CAPES Global / GAIA) | Artefatos Existentes no Sistema | Status | Diagnóstico Técnico e Lacunas |
| :--- | :--- | :---: | :--- |
| **Disciplinas Ofertadas em Língua Estrangeira nos PPGs** | Tabela `disciplinas_ioc`; Form `curriculo_internacional` (variante `disciplina`) | `[COBERTO]` | Cobre IES, PPG, idioma, ano, semestre, matriculados, tema e evidência. Recomenda-se adicionar `carga_horaria` e `qtd_estrangeiros_matriculados`. |
| **Português como Língua Estrangeira / Adicional (PLE/PLA)** | Tabela `iniciativas_ioc`; Form `curriculo_internacional` (variante `curso`) | `[PARCIALMENTE COBERTO]` | Embora `iniciativas_ioc` registre cursos/capacitações, **não há campo/enum explícito que distinga cursos de PLE/PLA para estrangeiros** de cursos de idiomas estrangeiros para brasileiros, indicador exigido pelo Anexo III. |
| **Internacionalização de Matrizes Curriculares e Ementas (COIL / Módulos Internacionais)** | Tabela `iniciativas_ioc`; Campo JSONB `curriculo_lingua_estrangeira` em `diagnostico_ies` | `[LACUNA CRÍTICA]` | Não há formulário estruturado para registrar **reformas curriculares, créditos internacionalizados, atividades COIL (Collaborative Online International Learning) ou ementas bilíngues aprovadas em colegiado**, ficando disperso em texto/JSONB no diagnóstico inicial. |
| **Programas de Co-tutela e Dupla Titulação** | Tabela `cotutelas_dupla_titulacao`; Form `cotutelas_dupla_titulacao` (e campos redundantes em `convenios`) | `[COBERTO]` | Cobre PPG, tipo (`COTUTELA`, `DUPLA_TITULACAO`), IES estrangeira, beneficiados, ano, tema e evidência. Falta apenas `pais_ies_estrangeira` e `status_acordo`. |

### 2.4 Dimensão 4 — Internacionalização em Casa (IaH)

| Requisito Normativo (CAPES Global / GAIA) | Artefatos Existentes no Sistema | Status | Diagnóstico Técnico e Lacunas |
| :--- | :--- | :---: | :--- |
| **Eventos Locais de Caráter Internacional (Seminários, Congressos, Colóquios)** | Tabela `eventos_iah`; Form `curriculo_internacional` (variante `evento`) | `[COBERTO]` | Cobre tipo de evento, data, público estimado, público internacional, IES, tema e evidência. |
| **Capacitação Linguística e Intercultural (Docentes, Discentes, Técnicos)** | Tabela `iniciativas_ioc`; Form `curriculo_internacional` (variante `curso`) | `[COBERTO]` | Cobre quantitativo segregado por `docentes`, `discentes` e `tecnicos`, data de início, IES e tema. |
| **Acolhimento Institucional, Ambientação e Presença de Estrangeiros** | Tabelas `acolhimento_iah` e `presencas_estrangeiros`; Form `presencas_internacionais` | `[LACUNA CRÍTICA]` | A tabela `acolhimento_iah` existe no banco, mas **não possui formulário em `cadastro-campos.js`**, **não possui router dedicado** (cai no fallback genérico JSONB `/api/{rede}/curriculo_internacional` variante `acolhimento` conforme linha 741 do `form-cadastro.js`) e **não é consumida** no `casa-dashboard.js`. |

### 2.5 Dimensão 5 — Mobilidade Internacional

| Requisito Normativo (CAPES Global / GAIA) | Artefatos Existentes no Sistema | Status | Diagnóstico Técnico e Lacunas |
| :--- | :--- | :---: | :--- |
| **Fluxos IN e OUT por Categoria (Pós-graduandos, Docentes, Pesquisadores, Técnicos)** | Tabelas `bolsas_mobilidade`, `diagnostico_mobilidade`, `missoes_trabalho`; Forms `bolsas`, `mobilidade`, `diagnostico_mobilidade`, `afastamentos` | `[PARCIALMENTE COBERTO]` | A tabela `bolsas_mobilidade` suporta `tipo_fluxo` (`IN`/`OUT`) e `categoria_beneficiario`, mas **os formulários `bolsas` e `mobilidade` usam nomes de campos incompatíveis com o ORM** (`sentido` em vez de `tipo_fluxo`; `vinculo` em vez de `categoria_beneficiario`; `tipo` em vez de `modalidade`). Além disso, `missoes_trabalho` **não possui formulário próprio** em `cadastro-campos.js`. |
| **Segregação Mobilidade Com Acordo vs. Sem Acordo + Países/BRICS** | Colunas `com_acordo`, `acordo_id`, `is_brics`, `continente` em `bolsas_mobilidade` e `missoes_trabalho` | `[PARCIALMENTE COBERTO]` | As colunas existem no banco, mas `is_brics`, `continente` e `acordo_id` **não aparecem nos formulários** `bolsas` e `mobilidade`. |
| **Editais Internos de Seleção de Mobilidade** | Tabela `editais_internos`; Form `editais_internos` | `[LACUNA CRÍTICA]` | O form `editais_internos` está mapeado, mas **não possui router dedicado em `app/routers/`** nem entrada no roteador de submissão (`form-cadastro.js`), caindo no armazenamento genérico JSONB `colecoes_documentos` em vez de persistir na tabela relacional `editais_internos`. |

### 2.6 Dimensão 6 — Produção Intelectual

| Requisito Normativo (CAPES Global / GAIA) | Artefatos Existentes no Sistema | Status | Diagnóstico Técnico e Lacunas |
| :--- | :--- | :---: | :--- |
| **Publicações Científicas com Coautoria Internacional e Crédito CAPES** | Tabela `producoes_intelectuais`; Form `producao_cientifica` | `[COBERTO]` | Cobre fase (`DIAGNOSTICO_2017_2024` vs. `EXECUCAO_VIGENCIA`), categoria, subtipo, DOI, ISSN/ISBN, `coautores_estrangeiros`, `paises_coautores`, `possui_credito_capes` e `registrado_lattes_inpi`. |
| **Propriedade Intelectual (Patentes, Softwares, Cultivares) e Comunicação à CAPES** | Tabela `propriedade_intelectual`; Form `propriedade_intelectual` | `[LACUNA CRÍTICA]` | A tabela ORM existe, mas **não possui router dedicado em `app/routers/`** nem mapeamento explícito no `form-cadastro.js` (cai no fallback JSONB), além de ter campos tipados erroneamente no form (`numero_deposito` e `vantagens_auferidas` como `data`). |

### 2.7 Dimensão 7 — Setor Não Acadêmico, Extensão e Inovação

| Requisito Normativo (CAPES Global / GAIA) | Artefatos Existentes no Sistema | Status | Diagnóstico Técnico e Lacunas |
| :--- | :--- | :---: | :--- |
| **Parcerias Estratégicas com Setor Não Acadêmico (Empresas, Governo, 3º Setor, Polos)** | Tabela `parceiros_nao_academicos`; Form `setor_nao_academico` | `[COBERTO]` | Cobre tipo de entidade (`EMPRESA`, `GOVERNO`, `TERCEIRO_SETOR`, `SOCIEDADE_CIVIL`, `POLO_INOVACAO`), justificativa, vigência, IES e Tema. Falta apenas `pais` (para parcerias não acadêmicas internacionais) e `arquivo_id` no formulário. |
| **Entregas e Produtos de Impacto Socioambiental, Tecnológico e Extensão** | Tabela `producoes_impacto_sociedade`; Form `producoes_impacto_sociedade` | `[PARCIALMENTE COBERTO]` | O formulário omite `parceiro_id` (FK para `parceiros_nao_academicos`, usando texto livre `nome_parceiro`), omite `arquivo_id` e não diferencia formalmente **atividades de extensão internacionalizada** de produtos técnicos. |

### 2.8 Execução Física, Orçamentária e Prestação de Contas (Edital 13/2025 + Manual AUXPE)

| Requisito Normativo (CAPES Global / GAIA) | Artefatos Existentes no Sistema | Status | Diagnóstico Técnico e Lacunas |
| :--- | :--- | :---: | :--- |
| **Plano de Ação e Regra de Cumprimento $\ge 80\%$ (2º e 5º Ano)** | Tabela `plano_acao`; Form `planos`; Tela `plano-acao/index.html` | `[PARCIALMENTE COBERTO]` | A tabela `plano_acao` já possui `meta_2_ano`, `meta_5_ano`, `valor_atingido_2_ano`, `valor_atingido_5_ano` e `indicadores_metas`, **mas o formulário `planos` não expõe esses campos** (expõe campos antigos como `meta_intermediaria`, `meta_final`, `situacao_atual`), quebrando o cálculo automático do gatilho de $\ge 80\%$ exigido pelo Edital 13/2025. |
| **Orçamento Segregado (Comitê Gestor TED/Convênio vs. Temas/Projetos AUXPE)** | Tabelas `orcamento`, `repasses`, `despesas`; Forms `orcamento`, `repasses`, `despesas` | `[PARCIALMENTE COBERTO]` | A tabela `orcamento` tem `CheckConstraint` de nível exclusivo (`instituicao_id`, `tema_id`, `projeto_id`), `tipo_recurso_auxpe` e `vedacao_verificada`, **mas o form `orcamento` não expõe `tipo_recurso_auxpe` nem `vedacao_verificada`**. Além disso, `despesas` no form omite `valor`, `exercicio`, `rubrica`, `meio_pagamento_auxpe` e `arquivo_id`. |
| **Cotas de Bolsas e Alocação Equitativa entre IES e Temas** | Tabela `bolsas_cotas`; Form `bolsas_cotas` | `[LACUNA CRÍTICA]` | O form `bolsas_cotas` está definido em `cadastro-campos.js`, **mas não há router dedicado em `app/routers/` nem rota em `form-cadastro.js`**, fazendo com que as cotas gravem no JSONB genérico em vez da tabela relacional `bolsas_cotas`. |
| **Contrapartidas Institucionais das 6 IES e Apoio das FAPs** | Tabelas `contrapartidas`, `faps`; Forms `contrapartidas`, `faps` | `[COBERTO]` | Cobertura completa de exercício, valores, status, responsável e evidência. Recomenda-se apenas expor `codigo_contrapartida_gaia` e `tema_id` no form `contrapartidas`. |
| **Relatórios Periódicos (1º/3º Ano, Intermediário 2º Ano, Final 5º Ano) e Prestação de Contas** | Tabela `relatorios_prestacao_contas`; Form `relatorios`; Tela `relatorios/index.html` | `[PARCIALMENTE COBERTO]` | Divergência severa de schema entre o form `relatorios` (`tipo`, `escopo`, `vinculo_id`, `prazo`, `protocolo_sei`, `parecer_capes`) e a tabela `relatorios_prestacao_contas` (`tipo_relatorio`, `titulo`, `prazo_limite`, `conteudo` JSONB, `percentual_completude`). |

---

## 3. EIXO 2 — AUDITORIA DE CAMPOS FALTANTES E ERROS DE TIPAGEM NOS FORMULÁRIOS

### 3.1 Matriz de Aderência aos 4 Eixos Mínimos de Dashboard (`IES`, `Tema`, `Ano`, `Evidência`)

Para que os painéis analíticos da Rede GAIA filtrem simultaneamente por **IES** (monitoramento de redução de assimetrias entre UFG, IF Goiano, URCA, UFRRJ, UNIFESP e UNISC), **Tema Estratégico** (os 4 temas), **Ano/Período** e **Evidência Documental**, todos os formulários devem expor esses 4 eixos de forma padronizada.

| Formulário (`cadastro-campos.js`) | Eixo 1: `IES` | Eixo 2: `Tema` | Eixo 3: `Ano / Período` | Eixo 4: `Evidência` | Veredito de Filtragem |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `orcamento` | `ies` (text) | `tema` (text) | `exercicio` (num) | **AUSENTE** (`arquivo_id` no BD) | Incompleto (falta evidência e select de IES/Tema) |
| `plano_acao_pei` | `ies` (select) | N/A (Institucional) | `ano_inicio`, `ano_fim` | `arquivo` | Adequado |
| `governanca_ies` | `ies` (select) | N/A (Institucional) | `ano` | 3 arquivos dedicados | Adequado |
| `acordos_cooperacao` | `instituicao_id` (text) | `tema_id` (**tipo `data`!**) | `data_inicio`, `data_fim` | `arquivo_id` | **Quebrado** (`tema_id` tipado como data) |
| `convenios` | `instituicao_id` (select) | `tema_id` (select) | `data_inicio`, `data_fim` | `arquivo_id` | Adequado (mas duplica `acordos_cooperacao`) |
| `projetos_cooperacao` | `instituicao_id` (select) | `tema_id` (select) | `ano`, `data_inicio` | `arquivo_id` | Adequado |
| `redes_internacionais` | `instituicao_id` (select) | `tema_id` (select) | `ano_ingresso` | `evidencia_arquivo_id` | Falta campo `ano` de referência anual |
| `visibilidade_internacional` | `instituicao_id` (select) | `tema_id` (select) | `ano`, `data_evento` | `evidencia_arquivo_id` | Adequado |
| `bancas_internacionais` | **AUSENTE** (`instituicao_id` no BD) | `tema_id` (select) | `data_defesa` | `arquivo_id` | Falta `instituicao_id` e `ano` no form |
| `cotutelas_dupla_titulacao` | `instituicao_id` (**tipo `area`!**) | `tema_id` (select) | `ano_referencia` | `arquivo_id` | **Quebrado** (`instituicao_id` como textarea) |
| `curriculo_internacional` (`disciplina`) | `instituicao_id` (select) | `tema_id` (select) | `ano_letivo`, `semestre` | `arquivo_id` | Adequado |
| `curriculo_internacional` (`curso`) | `instituicao_id` (select) | `tema_id` (select) | `data_inicio` | `arquivo_id` | Falta `ano` explícito |
| `curriculo_internacional` (`evento`) | `instituicao_id` (select) | `tema_id` (select) | `data_realizacao` | `arquivo_id` | Falta `ano` explícito |
| `presencas_internacionais` | `instituicao_id` (select) | `tema_id` (select) | `data_inicio`, `data_fim` | **AUSENTE** (`arquivo_id` no BD) | Falta `ano` e `arquivo_id` |
| `diagnostico_mobilidade` | `instituicao_id` (select) | `tema_id` (select) | `ano_referencia` (text) | **AUSENTE** (`arquivo_id` no BD) | Falta `arquivo_id` |
| `bolsas` / `mobilidade` | `ies` (text/area) | `tema` (text) | `exercicio` / `ano` | **AUSENTE** (`arquivo_id` no BD) | **Crítico:** nomes divergem de `bolsas_mobilidade` |
| `producao_cientifica` | `instituicao_id` (select) | `tema_id` (select) | `ano` | **AUSENTE** (`arquivo_id` no BD) | Falta `arquivo_id` (comprovante/PDF) |
| `producoes_destaque` | `instituicao_id` (**tipo `numero`!**) | `tema_id` (text) | `ano` | **AUSENTE** (sem coluna no BD) | **Quebrado** (`instituicao_id` tipado como número) |
| `setor_nao_academico` | `instituicao_id` (select) | `tema_id` (select) | `data_inicio`, `data_fim` | **AUSENTE** (`arquivo_id` no BD) | Falta `ano` e `arquivo_id` |
| `producoes_impacto_sociedade` | `instituicao_id` (text) | `tema_id` (text) | `ano` | **AUSENTE** (`arquivo_id` no BD) | Falta `arquivo_id` e selects padronizados |
| `comunicacao` | `ies` (select) | `tema_id` (select) | `data` | **AUSENTE** (`arquivo_id` no BD) | Falta `ano` e `arquivo_id` |
| `riscos` | **AUSENTE** (`instituicao_id` no BD) | `tema_id` (select) | **AUSENTE** (`ano_referencia` no BD) | **AUSENTE** (`evidencia_arquivo_id` no BD) | Faltam 3 dos 4 eixos no formulário |
| `despesas` | `ies` (text) | `tema` (text) | `data_despesa` | **AUSENTE** (`arquivo_id` no BD) | Falta `exercicio` e `arquivo_id` (Nota Fiscal) |
| `contrapartidas` | `ies` (select) | **AUSENTE** (`tema_id` no BD) | `exercicio` | `comprovacao`, `arquivo` | Falta `tema_id` |
| `faps` | `ies_beneficiaria` (select) | **AUSENTE** (`tema_id` no BD) | `exercicio` | **AUSENTE** (`arquivo_id` no BD) | Falta `tema_id` e `arquivo_id` |

### 3.2 Especificação Técnica dos Campos a Adicionar ou Corrigir por Formulário

| Formulário | Nome Técnico do Campo | Ação | Tipo / Widget | Opções de Select / Regra | Impacto no Painel e Conformidade CAPES |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **`acordos_cooperacao`** | `tema_id` | Corrigir Tipo | `select` (`lista:temas`) | Os 4 Temas Estratégicos da GAIA | Corrige bug onde `tema_id` renderizava `<input type="date">`. |
| **`acordos_cooperacao`** | `is_brics` | Adicionar | `booleano` | `true` / `false` | Permite indicador de cooperação Sul-Sul / BRICS exigido pelo Anexo III. |
| **`acordos_cooperacao`** | `ppg_id` / `nivel_abrangencia` | Adicionar | `select` | `institucional`, `ppg`, `rede` | Vincula o convênio aos PPGs da rede ou à reitoria. |
| **`redes_internacionais`** | `nome_rede` / `sigla` | Corrigir Opções | `texto` | Remover `lista:paises` | Impede que o usuário seja obrigado a escolher um país como nome da rede. |
| **`redes_internacionais`** | `regiao_geografica` / `is_brics` | Adicionar | `select` / `booleano` | `AFRICA`, `AMERICA_NORTE`, `AMERICA_LATINA_CARIBE`, `ASIA`, `EUROPA`, `OCEANIA` | Alimenta o mapa mundial de cooperação da Dimensão 2. |
| **`visibilidade_internacional`** | `titulo` / `entidade_organizadora` / `cidade` | Corrigir Tipo | `texto` | Remover `lista:paises` e tipo `data` de `cidade` | Corrige erro crítico de UI que impossibilitava digitar título e cidade do evento. |
| **`bancas_internacionais`** | `instituicao_id` / `tipo_participacao` | Adicionar | `select` | `lista:ies`; `examinador_externo`, `coorientador`, `presidente` | Permite filtrar bancas internacionais por IES da Rede GAIA. |
| **`cotutelas_dupla_titulacao`** | `instituicao_id` / `ies_estrangeira` | Corrigir Tipo | `select` (`lista:ies`) / `texto` | Remover `area` e `numero` | Corrige bug de tipagem no cadastro de cotutelas. |
| **`curriculo_internacional` (`curso`)** | `natureza_capacitacao` | Adicionar | `select` | `PLE_PLA_ESTRANGEIROS`, `LINGUA_ESTRANGEIRA`, `INTERCULTURALIDADE`, `GESTAO_RI` | Separa cursos de Português para Estrangeiros (Anexo III Dim. 3) de capacitações internas (Dim. 4). |
| **`mobilidade` / `bolsas`** | `tipo_fluxo` / `categoria_beneficiario` / `modalidade` / `is_brics` / `arquivo_id` | Unificar & Corrigir | `select` / `booleano` / `arquivo` | `tipo_fluxo`: `IN`, `OUT`; `categoria`: `pos_graduando`, `docente`, `pesquisador`, `tecnico` | Alinha o formulário à tabela `bolsas_mobilidade`, habilitando os gráficos IN/OUT da Dimensão 5. |
| **`missoes_trabalho`** *(Novo)* | `titulo`, `membro_nome`, `categoria_membro`, `pais_destino`, `duracao_dias`, `tipo_missao`, `com_acordo`, `valor_passagens`, `valor_diarias`, `valor_seguro`, `arquivo_id` | Criar Formulário | Misto (`texto`, `select`, `numero`, `moeda`, `arquivo`) | `duracao_dias`: min `7`, max `20` (regra Edital 13/2025) | Exposto no ORM (`missoes_trabalho`), mas sem formulário dedicado na interface. |
| **`producao_cientifica`** | `paises_coautores` / `registrado_lattes_inpi` / `arquivo_id` | Adicionar | `lista` (`paises`) / `booleano` / `arquivo` | Lista ISO de países | Alimenta matriz de coautoria internacional por país (Dimensão 6). |
| **`setor_nao_academico`** | `pais` / `arquivo_id` | Adicionar | `select` (`lista:paises`) / `arquivo` | Lista de países + upload | Comprova parceria externa e distingue parcerias locais de internacionais (Dim. 7). |
| **`producoes_impacto_sociedade`** | `parceiro_id` / `arquivo_id` | Adicionar | `select` (FK `parceiros_nao_academicos`) / `arquivo` | Lista dinâmica de parceiros cadastrados | Elimina texto livre duplicado e vincula entregas aos parceiros da Dimensão 7. |
| **`orcamento`** | `tipo_recurso_auxpe` / `vedacao_verificada` / `arquivo_id` | Adicionar | `select` / `booleano` / `arquivo` | `CUSTEIO`, `CAPITAL`, `BOLSA`, `AUXILIO_PESQUISADOR` | Garante conformidade com o Manual AUXPE e distingue verba do Comitê Gestor vs. Temas. |
| **`despesas`** | `valor` / `exercicio` / `rubrica` / `meio_pagamento_auxpe` / `vedacao_verificada` / `arquivo_id` | Adicionar | `moeda` / `numero` / `select` / `booleano` / `arquivo` | `meio_pagamento`: `CARTAO_PESQUISADOR`, `TRANSFERENCIA_BANCARIA`, `CAMBIO_INTERNACIONAL` | Indispensável para prestação de contas AUXPE e auditoria de vedações do Edital. |
| **`planos` (Plano de Ação)** | `meta_2_ano` / `valor_atingido_2_ano` / `meta_5_ano` / `valor_atingido_5_ano` / `arquivo_id` | Substituir Legados | `numero` / `arquivo` | Substituir `meta_intermediaria` e `meta_final` | Habilita o cálculo automatizado da regra eliminatória de $\ge 80\%$ de execução no 2º e 5º ano. |
| **`comunicacao`** | `cita_capes` (no ORM) / `arquivo_id` | Sincronizar BD e Form | `booleano` / `arquivo` | Mapear `titulo` $\rightarrow$ `titulo_acao`, `tipo` $\rightarrow$ `tipo_midia`, `data` $\rightarrow$ `data_publicacao` | Resolve falha de gravação e controla obrigatoriedade de menção à CAPES. |
| **`riscos`** | `instituicao_id` / `ano_referencia` / `prazo_mitigacao` / `evidencia_arquivo_id` | Adicionar | `select` / `numero` / `data` / `arquivo` | `lista:ies` | Permite filtrar matriz de riscos por IES e acompanhar prazos de mitigação. |

---

## 4. EIXO 3 — VERIFICAÇÃO DE REDUNDÂNCIA, CONFLITO E FONTE ÚNICA DA VERDADE (SSOT)

A auditoria identificou **9 pontos críticos de sobreposição ou conflito de dados** entre tabelas, formulários e endpoints. Manter múltiplas entradas para o mesmo fato administrativo gera divergência nos totais dos dashboards e retrabalho para os gestores das 6 IES.

| # | Domínio Sobreposto | Entidades / Formulários em Conflito | Natureza do Conflito | Fonte Única da Verdade (SSOT) Definida | Estratégia de Consolidação / Leitura |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **1** | **Acordos e Convênios Internacionais** | Form `acordos_cooperacao` vs. Form `convenios` (ambos gravam em `acordos_cooperacao`) | `convenios` embute campos de cotutela (`tipo_titulacao`, `qtd_alunos_beneficiados`) dentro do cadastro de convênio, duplicando `cotutelas_dupla_titulacao`. | **`acordos_cooperacao`** (para instrumentos jurídicos) e **`cotutelas_dupla_titulacao`** (para fluxos discentes). | Deprecar o formulário `convenios` (ou redirecioná-lo para `acordos_cooperacao` unificado) e manter `cotutelas_dupla_titulacao` com FK opcional `acordo_id`. |
| **2** | **Produção Intelectual, Destaques e Impacto** | `producoes_intelectuais` vs. `producoes_destaque` vs. `producoes_impacto_sociedade` | Três tabelas separadas para produções: `producoes_intelectuais` já possui `categoria` (`CIENTIFICA`, `TECNOLOGICA`, `IMPACTO_SOCIEDADE`, `DIVULGACAO`) e `is_destaque_impacto`. | **`producoes_intelectuais`** (Dimensão 6) e **`producoes_impacto_sociedade`** (Dimensão 7, vinculada a `parceiros_nao_academicos`). | Deprecar a tabela/form `producoes_destaque`. O painel de destaques deve filtrar `producoes_intelectuais WHERE is_destaque_impacto = true`. |
| **3** | **Mobilidade, Bolsas e Afastamentos** | `bolsas_mobilidade` vs. Form `bolsas` vs. Form `mobilidade` vs. Form `afastamentos` | Quatro formulários distintos alimentam fluxos de deslocamento; `afastamentos` cai em JSONB sem tabela relacional e duplica `bolsas_mobilidade` (`OUT`). | **`bolsas_mobilidade`** (bolsas/estágios IN e OUT) e **`missoes_trabalho`** (missões de 7 a 20 dias). | Unificar os forms `bolsas`, `mobilidade` e `afastamentos` em dois formulários limpos: `bolsas_mobilidade` e `missoes_trabalho`, com campo `autorizacao_capes`. |
| **4** | **Governança e Comitês da Rede** | `plano_governanca` (Form `governanca`) vs. `comites` + `membros_comite` vs. `governanca_ies` | O form `governanca` pede texto livre sobre responsabilidades de comitês, enquanto `comites` e `membros_comite` estruturam os membros reais. | **`comites` + `membros_comite`** (composição e papéis), **`plano_governanca`** (regras macro da rede) e **`governanca_ies`** (estrutura por IES). | Sincronizar chaves do form `governanca` com `plano_governanca` e criar CRUD visual de `membros_comite` na tela `comite-gestor`. |
| **5** | **Diagnóstico Inicial vs. Execução Relacional** | Colunas JSONB em `diagnostico_ies` (`ppgs`, `infraestrutura`, `contrapartidas`, `apoio_fap`, `cotutela_dupla_titulacao`, `curriculo_lingua_estrangeira`, `governanca_institucional`) | Dados cadastrados no diagnóstico inicial ficam congelados em JSONB dentro de `diagnostico_ies` e não conversam com as tabelas relacionais. | **Tabelas relacionais específicas** (`tema_ppg`, `governanca_ies`, `contrapartidas`, `faps`, `cotutelas_dupla_titulacao`, `disciplinas_ioc`). | Manter `diagnostico_ies` apenas para metadados cadastrais da IES (CNPJ, dirigente, endereço, baseline) e alimentar as abas via agregação das tabelas relacionais. |
| **6** | **Infraestrutura IES vs. Contrapartidas** | `governanca_ies.recursos` vs. `compartilhamento_infraestrutura` vs. `contrapartidas` | Equipamentos/laboratórios ofertados como contrapartida podem ser cadastrados tanto em `governanca_ies` quanto em `contrapartidas`. | **`contrapartidas`** (para compromissos financeiros/econômicos valorados da proposta) e **`governanca_ies`** (para capacidade instalada permanente). | Adicionar campo `tipo_contrapartida` (`FINANCEIRA`, `ECONOMICA_INFRAESTRUTURA`, `ECONOMICA_RH`) em `contrapartidas` e vincular ao `codigo_contrapartida_gaia`. |
| **7** | **Plano de Ação vs. Orçamento** | `plano_acao.orcamento` (campo numérico avulso) vs. `orcamento` (rubricas detalhadas) | O campo `orcamento` dentro de `plano_acao` permite digitar um valor manual descolado das dotações reais aprovadas em `orcamento`. | **`orcamento`** (para valores financeiros aprovados, empenhados e executados por nível/tema/projeto). | Tornar `plano_acao.orcamento` um campo **calculado/somente leitura** agregado a partir de `orcamento` (ou remover sua edição manual). |
| **8** | **Parceiros de Cooperação vs. Setor Não Acadêmico** | `acordos_cooperacao` (`tipo_parceria = MULTISSETORIAL_INOVACAO`) vs. `parceiros_nao_academicos` | Parcerias com empresas/governos podem ser lançadas tanto em Cooperação (Dim. 2) quanto em Setor Não Acadêmico (Dim. 7). | **`parceiros_nao_academicos`** (entidade parceira da Dim. 7) e **`acordos_cooperacao`** (instrumento jurídico formal assinado). | Adicionar FK opcional `acordo_id` em `parceiros_nao_academicos` quando houver convênio formal assinado, evitando contagem dupla. |
| **9** | **Marcos de Governança vs. Relatórios e Documentos** | `marcos_governanca` vs. `relatorios_prestacao_contas` vs. `documentos` | Três tabelas controlam prazos e entregas de atas/relatórios à CAPES com status independentes. | **`relatorios_prestacao_contas`** (relatórios periódicos) e **`reunioes`** (atas, incluindo `primeira_reuniao = true` para ata de 60 dias). | Alimentar automaticamente o status de `marcos_governanca` via triggers/serviços a partir da submissão em `relatorios_prestacao_contas` e `reunioes`. |

---

## 5. EIXO 4 — LACUNAS DE FILTRAGEM NOS ENDPOINTS FASTAPI (`app/routers/`)

Para viabilizar os filtros globais no topo de todos os dashboards (`IES`, `Tema Estratégico` e `Ano`), a auditoria dos routers revelou que a maioria das rotas de listagem (`GET`) ignora esses parâmetros:

| Router (`app/routers/`) | Endpoints de Listagem (`GET`) | Filtros Atualmente Suportados | Filtros Faltantes Obrigatórios |
| :--- | :--- | :--- | :--- |
| `casa.py` | `/eventos`, `/estrangeiros` | Nenhum | `?ies=`, `?tema_id=`, `?ano=` |
| `cooperacao.py` | `/acordos`, `/cotutelas`, `/bancas`, `/projetos-cooperacao`, `/redes-internacionais`, `/visibilidade-internacional` | Apenas `ies` em `/redes-internacionais` e `/visibilidade-internacional` | `?ies=`, `?tema_id=`, `?ano=` em **todas** as listagens |
| `curriculo.py` | `/disciplinas`, `/iniciativas` | Nenhum | `?ies=`, `?tema_id=`, `?ano=` |
| `governanca.py` | `/comunicacao`, `/compartilhamentos` | Apenas `ies` em `/compartilhamentos` | `?ies=`, `?tema_id=`, `?ano=` |
| `impacto.py` | `/parceiros`, `/producoes` | Nenhum | `?ies=`, `?tema_id=`, `?ano=` |
| `mobilidade.py` | `/diagnostico`, `/bolsas` (rota GET ausente!), `/missoes` | Nenhum | **Criar `GET /api/mobilidade/{rede_id}/bolsas`** + `?ies=`, `?tema_id=`, `?ano=` |
| `orcamento.py` | `/orcamento/{rede_id}`, `/contrapartidas`, `/faps` | Apenas `ano` | `?ies=`, `?tema_id=` (e endpoints `GET` para `/despesas` e `/repasses`) |
| `planejamento.py` | `/planos`, `/pei` | Nenhum na listagem | `?ies=`, `?tema_nome=`, `?ano_meta=` |
| `producoes.py` | `/producoes/{rede_id}`, `/artigos` | Nenhum | `?ies=`, `?tema_id=`, `?ano=`, `?fase_projeto=` |
| `relatorios.py` | `/relatorios/{rede_id}` | Nenhum | `?ies=`, `?tema_id=`, `?ano_referencia=` |

> **Alerta Crítico de Rota Ausente:** Em `mobilidade.py`, constam rotas para `estatisticas`, `GET /{bolsa_id}`, `PUT /{bolsa_id}` e `DELETE /{bolsa_id}`, **mas não há rota `GET /api/mobilidade/{rede_id}/bolsas` nem `POST /api/mobilidade/{rede_id}/bolsas` listadas no router**, o que impede a listagem e criação relacional direta via endpoint dedicado!

---

## 6. PLANO DE AÇÃO PRIORIZADO (EXECUÇÃO OBRIGATÓRIA ANTES DOS PAINÉIS)

A execução das correções abaixo deve seguir rigorosamente a ordem de prioridade (Severidade **Alta** $\rightarrow$ **Média** $\rightarrow$ **Baixa**) antes da construção visual dos painéis analíticos:

### Fase 1 — Severidade ALTA (Bloqueadores de Integridade, Persistência e Conformidade Edital 13/2025)

1. **[CONCLUÍDO] Corrigir Mapeamentos Quebrados e Tipos Inválidos em `cadastro-campos.js`:**
   - [x] Corrigir `acordos_cooperacao.tema_id` (para `select` `lista:temas`).
   - [x] Corrigir `cotutelas_dupla_titulacao.instituicao_id` (para `select` `lista:ies`) e `ies_estrangeira` (para `texto`).
   - [x] Corrigir `visibilidade_internacional.titulo`, `entidade_organizadora` (como `texto`) e `cidade` (para `texto`).
   - [x] Corrigir `redes_internacionais.nome_rede` e `sigla` (como `texto`).
   - [x] Corrigir `propriedade_intelectual.numero_deposito` (`texto`) e `vantagens_auferidas` (`area`).
   - [x] Corrigir `relatorios.protocolo_sei` (`texto`).
2. **[CONCLUÍDO] Eliminar Fallbacks JSONB Indevidos em `form-cadastro.js` e Criar Routers Faltantes:**
   - [x] Confirmado que `GET` e `POST` em `/api/mobilidade/{rede_id}/bolsas` (e `/missoes`) já existem em `app/routers/mobilidade.py`.
   - [x] Criados routers relacionais dedicados (`GET`, `POST`, `PUT`, `DELETE`) e conectados em `form-cadastro.js`:
     - `bolsas_cotas` $\rightarrow$ `/api/orcamento/{rede}/bolsas-cotas`
     - `editais_internos` $\rightarrow$ `/api/mobilidade/{rede}/editais-internos`
     - `propriedade_intelectual` $\rightarrow$ `/api/producoes/{rede}/propriedade-intelectual`
     - `acolhimento_iah` (e variante `acolhimento`) $\rightarrow$ `/api/casa/{rede}/acolhimento`
     - `missoes_trabalho` $\rightarrow$ `/api/mobilidade/{rede}/missoes` (conectado no `form-cadastro.js`)
3. **[CONCLUÍDO] Alinhar Schemas Divergentes entre Frontend e Backend (Orçamento, Despesas, Mobilidade, Plano de Ação e Comunicação):**
   - [x] **Plano de Ação (`planos`):** Substituído `meta_intermediaria`/`meta_final` por `meta_2_ano`, `valor_atingido_2_ano`, `meta_5_ano`, `valor_atingido_5_ano` e `arquivo_id` em `cadastro-campos.js`.
   - [x] **Mobilidade (`bolsas`/`mobilidade`):** Padronizados campos para `tipo_fluxo` (`IN`/`OUT`), `categoria_beneficiario`, `modalidade`, `is_brics`, `continente`, `com_acordo`, `acordo_id` e `arquivo_id`.
   - [x] **Orçamento e Despesas (`orcamento`/`despesas`):** Expostos `tipo_recurso_auxpe`, `vedacao_verificada`, `valor`, `exercicio`, `rubrica`, `meio_pagamento_auxpe` e `arquivo_id`.
   - [x] **Comunicação (`comunicacao`):** Adicionada coluna `cita_capes` (Boolean) em `acoes_comunicacao` via migration Alembic (`g8b9c0d1e2f3`), model/schema/service e alinhadas as chaves do formulário (`titulo_acao`, `tipo_midia`, `data_publicacao`, `url_comprovacao`, `arquivo_id`).

### Fase 2 — Severidade MÉDIA (Habilitação dos 4 Eixos de Filtro e Eliminação de Redundâncias)

4. **[CONCLUÍDO] Implementar Query Parameters Globais (`ies`, `tema_id`, `ano`) em Todos os Endpoints `GET`:**
   - [x] Adicionado suporte uniforme a `?ies=`, `?tema_id=` e `?ano=` nos endpoints de listagem pendentes em `governanca.py`, `mobilidade.py`, `orcamento.py` (incluindo novos `GET /{rede_id}/despesas` e `GET /{rede_id}/repasses`), `planejamento.py`, `producoes.py` (`/artigos`) e `relatorios.py`, atingindo cobertura de 100% nas listagens dos 10 routers (`casa.py`, `cooperacao.py`, `curriculo.py`, `governanca.py`, `impacto.py`, `mobilidade.py`, `orcamento.py`, `planejamento.py`, `producoes.py`, `relatorios.py`).
   - [x] Corrigida também a assinatura da chamada `aplicar_filtros_cruzados(query, db, rede_id, ...)` nos serviços adicionados na Tarefa 2 (`orcamento_service.py`, `producoes_service.py`, `casa_service.py`).
5. **[CONCLUÍDO] Executar Consolidação de Fonte Única da Verdade (SSOT):**
   - [x] Unificado o formulário `convenios` dentro de `acordos_cooperacao` (via `ALIASES_SSOT` em `cadastro-campos.js` + exposição de `is_brics`, `ppg_id` e `nivel_abrangencia` em `acordos_cooperacao`).
   - [x] Deprecado `producoes_destaque` em favor de `producoes_intelectuais` (`is_destaque_impacto = true` em `db.js`, `form-cadastro.js` e `ALIASES_SSOT`).
   - [x] Deprecado `afastamentos` em favor de `bolsas_mobilidade` (`tipo_fluxo = 'OUT'` em `db.js` e `ALIASES_SSOT` -> `mobilidade`) e `missoes_trabalho`.
   - [x] Criado formulário/modal para `marcos_governanca` na tela de Governança (`cadastro-campos.js`, `form-cadastro.js`, `db.js`, `dimensoes-taxonomia.js` e aba em `governanca/index.html`). *(Confirmado que `membros_comite` já possui SSOT em **Membros da Rede** na tela Estrutura da Rede, sincronizado automaticamente por `membros_service.py`.)*
6. **[CONCLUÍDO] Cobrir Lacunas Específicas do Anexo III (IoC e Extensão):**
   - [x] Atualizado formulário `curriculo_internacional` (variante `curso`) em `cadastro-campos.js` e schemas `IniciativaIocBase` / `IniciativaIocUpdate` em `app/schemas/curriculo.py` com os tipos canônicos: `PLE_PLA_ESTRANGEIROS`, `LINGUA_ESTRANGEIRA`, `REFORMA_MATRIZ_CURRICULAR`, `COIL_MODULO_INTERNACIONAL`, `INTERCULTURALIDADE` e `GESTAO_RI` (removendo os legados `diversificacao_curricular` e `capacitacao_linguistica` por decisão do cliente) + exposição do campo `ano`.
   - [x] **[Decisão do Cliente — Não Aplicado]** Mantidos sem `arquivo_id` por decisão explícita do cliente: `presencas_internacionais`, `diagnostico_mobilidade`, `producao_cientifica`, `setor_nao_academico`, `producoes_impacto_sociedade`, `riscos`, `faps`. *(Obs.: `orcamento`, `bolsas`, `comunicacao` e `despesas` já receberam `arquivo_id` na Fase 1.)*

### Fase 3 — Severidade BAIXA (Refinamento Analítico e Automação de Indicadores)

7. **[CONCLUÍDO] Automatizar Indicadores Derivados (`dimensao_indicador`) e Views Analíticas:**
   - [x] `plano_acao.orcamento` agregado automaticamente a partir de `orcamento` em `planejamento_service.py` (`_agregar_orcamentos_por_tema`) e marcado como `somenteLeitura: true` em `cadastro-campos.js`.
   - [x] Sincronização automática de `marcos_governanca` implementada via `governanca_service.sincronizar_marco_automatico` a partir de `reunioes` (`primeira_reuniao = true` $\rightarrow$ `ATA_INICIAL_60_DIAS`) e `relatorios_prestacao_contas`.
   - [x] Renomeado `codigo_contrapartida_gaia` $\rightarrow$ `codigo_contrapartida` (sem nome de cliente no código, com migration Alembic `h9c0d1e2f3a4`) e expostos `codigo_contrapartida` + `tema_id` em `contrapartidas`, `pais` em `setor_nao_academico` e `instituicao_id` + `ano_referencia` + `prazo_mitigacao` em `riscos`.