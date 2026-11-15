# Relatório de Auditoria Técnica — Formulários, Contratos de Dados e Lacunas (CAPES Global / GAIA)

> **Objetivo:** Auditar integralmente o inventário atual do sistema GAIA (35 tabelas PostgreSQL, 44 entidades em `CGT_CAMPOS`, 11 formulários/modais avulsos, endpoints FastAPI e telas frontend) frente às **7 Dimensões do Anexo III**, às regras de **Execução e Prestação de Contas do Edital nº 13/2025 e Manual AUXPE** e à topologia da **Rede GAIA** (UFG Coordenadora + IF Goiano, URCA, UFRRJ, UNIFESP, UNISC; 4 Temas Estratégicos), **antes** da construção ou refatoração dos painéis/dashboards.

---

## Sumário Executivo — Diagnóstico Arquitetural

A análise cruzada revelou que a camada visual e os routers analíticos do sistema já estão estruturados para as 7 dimensões, mas existem **4 riscos estruturais críticos** que impedirão os dashboards de refletirem os dados reais se não forem saneados antes:

1. **Split-Brain de Persistência (3 motores ativos simultaneamente):**
   - **PostgreSQL Relacional (`app/models/`):** Onde os endpoints analíticos (`/api/cooperacao/.../estatisticas`, `/api/curriculo/.../media-matriculados`, `/api/casa/.../eventos/estatisticas`, `/api/mobilidade/.../execucao`) buscam dados para os gráficos.
   - **Armazém Genérico JSONB (`colecoes_documentos` via `legacy_genericos.py`):** Onde diversos formulários ativos de `cadastro-campos.js` ainda gravam (`convenios`, `curriculo_internacional`, `presencas_internacionais`, `editais_internos`, `afastamentos`, `membros`).
   - **Firebase Firestore direto no frontend:** `pedido-novo.js` (`redes/{rede}/pedidos`) e `bolsa-novo.js` (`redes/{rede}/bolsas`) gravam diretamente no Firestore, enquanto o PostgreSQL possui `missoes_trabalho` e `bolsas_mobilidade`.
2. **Descasamento de Contrato entre Formulários Ativos e Tabelas Relacionais:**
   - Exemplos graves: o formulário `convenios` (Dimensão 2) não coleta `regiao_geografica` (coluna `NOT NULL` em `acordos_cooperacao`); o formulário `diagnostico_mobilidade` envia `AMERICA_LATINA_CARIBE`, mas a constraint `CHECK` do PostgreSQL exige `AMERICA_SUL` (causando erro de integridade); os formulários de Dimensão 3 e 4 usam nomes de colunas diferentes das tabelas `disciplinas_ioc`, `iniciativas_ioc`, `eventos_iah` e `presencas_estrangeiros`.
3. **Ausência de Cadastro Estruturado de PPGs (`tema_ppg`) como Lookup:**
   - A tabela `tema_ppg` existe no PostgreSQL (com validação de notas 5–7), mas não há tela/modal para gerenciá-la; consequentemente, vários formulários (`disciplinas_ioc`, `comunicacao_ppgs`, `presencas_internacionais`, `beneficiarios`) usam campo de texto livre para `ppg`, inviabilizando o cruzamento confiável por Programa de Pós-Graduação nos painéis.
4. **Duplicidade de Fontes para Mesmos Indicadores:**
   - Comitês/Membros (4 locais), Orçamento/Pedidos/Bolsas (3 locais), Produção Científica/Destaque/Impacto (4 tabelas/formulários), PEI/PDI (4 locais) e Marcos/Relatórios/Termos (4 locais).

---

## 1. Eixo 1 — Verificação de Lacunas (Formulários e Submódulos)

Cruzamento entre o escopo normativo do **Edital nº 13/2025 / Anexo III / Manual AUXPE** e o inventário atual do sistema:

| Domínio / Dimensão | Requisito Normativo (Edital 13/2025 & Anexo III) | Cobertura Atual no Sistema | Status | Severidade |
| :--- | :--- | :--- | :--- | :--- |
| **D1 · Governança** | PEI/PDI integrado, Unidade RI, Centro de Idiomas e Infraestrutura por IES | `plano_acao_pei` + `governanca_ies` ativos e validados em D1 | `[COBERTO]` | Baixa |
| **D1 · Governança** | Plano de Governança da Rede, Riscos Institucionais e Comunicação Multilíngue | `governanca`, `riscos` e `comunicacao` ativos e validados em D1 | `[COBERTO]` | Baixa |
| **D1 · Governança** | Comitê Gestor, Comitê Administrativo, Coordenadores de Tema e Representantes de PPG (com histórico) | `membros-ui.js` (em `estrutura`), `meus-dados`, `comite-gestor` (público) e tabelas `comites`/`membros_comite` (ociosas) | `[PARCIALMENTE COBERTO]` | **Alta** |
| **D1 · Governança** | Ata da 1ª Reunião do Comitê Gestor (até 60 dias — item 25.3) e Termo de Outorga / Adesão | `painel_config` guarda apenas datas; `termos` e `reunioes` existem em `CGT_CAMPOS`, mas sem fluxo integrado aos cards da Aba 3 de `estrutura` | `[PARCIALMENTE COBERTO]` | **Alta** |
| **D2 · Cooperação** | Acordos e Convênios Internacionais ativos por região geográfica e natureza | `convenios` (JSONB) ativo em D2, mas dessincronizado da tabela `acordos_cooperacao` (PG) | `[PARCIALMENTE COBERTO]` | **Alta** |
| **D2 · Cooperação** | Cotutela e Dupla Titulação por PPG (baseline 2017–2024 vs vigência 2026+) | Tabela `cotutelas_dupla_titulacao` + gráfico `#coop-chart-cotutelas` existem, mas **não há formulário ativo na aba D2** (apenas campos condicionais ocultos em `convenios`) | `[PARCIALMENTE COBERTO]` | **Alta** |
| **D2 · Cooperação** | Projetos Conjuntos de Pesquisa/Cooperação (com fomento nacional/internacional — Anexo III 6.2.4) | Tabela `projetos_cooperacao_academica` e router em `casa.py` existem, mas **não há formulário ativo** em D2 nem em D4 | `[LACUNA CRÍTICA]` | **Alta** |
| **D2 · Cooperação** | **Bancas examinadoras (mestrado/doutorado) com participação de docentes estrangeiros** | Não existe tabela, schema nem formulário para bancas internacionais | `[LACUNA CRÍTICA]` | **Alta** |
| **D2 · Cooperação** | **Participação em eventos internacionais no exterior e redes/consórcios internacionais** | `convenios` tem apenas uma opção genérica `"Redes, Grupos & Consórcios"`; não há registro de participação de docentes/discentes em congressos internacionais no exterior | `[LACUNA CRÍTICA]` | Média |
| **D3 · Currículo (IoC)** | Disciplinas ofertadas em língua estrangeira nos PPGs (média de matriculados nos últimos 4 períodos) | Formulário `curriculo_internacional` (`disciplina`) grava em JSONB com campos incompatíveis com a tabela `disciplinas_ioc` usada pelo endpoint de média | `[PARCIALMENTE COBERTO]` | **Alta** |
| **D3 · Currículo (IoC)** | Capacitação linguística, PLE (Português para Estrangeiros) e diversificação curricular | Formulário `curriculo_internacional` (`curso`) grava em JSONB em vez de alimentar `iniciativas_ioc` | `[PARCIALMENTE COBERTO]` | **Alta** |
| **D3 · Currículo (IoC)** | Comunicação multilíngue dos PPGs (sites em inglês/espanhol/outros) | `comunicacao_ppgs` ativo em D3 | `[COBERTO]` | Baixa |
| **D4 · Em Casa (IaH)** | Eventos locais de caráter internacional (`seminario`, `congresso`, `aula_magna`, etc.) | Formulário `curriculo_internacional` (`evento`) grava em JSONB com nomes de campo diferentes de `eventos_iah` | `[PARCIALMENTE COBERTO]` | **Alta** |
| **D4 · Em Casa (IaH)** | Presença de estrangeiros fora da mobilidade formal (Anexo III 6.2.9) | Formulário `presencas_internacionais` (JSONB) diverge de `presencas_estrangeiros` (PG) | `[PARCIALMENTE COBERTO]` | **Alta** |
| **D4 · Em Casa (IaH)** | Ações de acolhimento e integração de estrangeiros | Formulário `curriculo_internacional` (`acolhimento`) em JSONB, mas opções não batem com as pílulas do gráfico (`ALJ/AUX/PSI/PLE/VAM`) | `[PARCIALMENTE COBERTO]` | Média |
| **D5 · Mobilidade** | Linha de base diagnóstica 2017–2024 (IN/OUT por continente e modalidade) | `diagnostico_mobilidade` ativo, mas com **bug bloqueante** na enumeração de continente (`AMERICA_LATINA_CARIBE` vs `AMERICA_SUL`) | `[PARCIALMENTE COBERTO]` | **Alta** |
| **D5 · Mobilidade** | Bolsas de mobilidade financiadas pelo projeto (OUT e IN) e Missões de Trabalho (7–20 dias) | `bolsa-novo.js` e `pedido-novo.js` gravam no **Firestore**, enquanto dashboard `/api/mobilidade/{rede}/execucao` lê PostgreSQL (`bolsas_mobilidade` e `missoes_trabalho`) | `[PARCIALMENTE COBERTO]` | **Alta** |
| **D5 · Mobilidade** | **Mobilidade internacional não financiada pelo projeto (com e sem acordo formal)** | `afastamentos` grava em JSONB de forma isolada; falta fluxo consolidado para mobilidades IN/OUT sem bolsa CAPES-Global | `[LACUNA CRÍTICA]` | Média |
| **D6 · Produção** | Produção intelectual com coautoria internacional (série 2017–2026+, benchmark OCDE 50%, crédito CAPES) | `producao_cientifica` ativo em D6, mas divergente da tabela `producoes_intelectuais` (`fase_projeto`, `possui_credito_capes`) | `[PARCIALMENTE COBERTO]` | **Alta** |
| **D6 · Produção** | Destaques de impacto da produção (limite Edital: até 60–90 na rede / 3 por IES-tema) | Tabela `producoes_destaque` + router existem, mas **não há formulário ativo** em D6 (apenas select Sim/Não em `producao_cientifica`) | `[PARCIALMENTE COBERTO]` | Média |
| **D6 · Produção** | Propriedade intelectual (patentes, softwares, cultivares, depósito/concessão) | Definido em `CGT_CAMPOS.propriedade_intelectual`, mas **não montado em D6** e sem tabela física dedicada | `[LACUNA CRÍTICA]` | Média |
| **D7 · Setor Não Acad.** | Parcerias com setor não acadêmico e Produções de impacto na sociedade | `setor_nao_academico` e `producoes_impacto_sociedade` ativos em D7 (falta FK real entre produção e parceiro) | `[COBERTO]` | Baixa |
| **Execução · Rede** | **Cadastro e gestão dos PPGs vinculados aos 4 Temas Estratégicos por IES** | Tabela `tema_ppg` e validador de notas 5–7 existem no backend, mas **não existe formulário/tela para cadastrar ou editar PPGs** | `[LACUNA CRÍTICA]` | **Alta** |
| **Execução · Plano** | Plano de Ação por Tema/IES, metas intermediárias (2º ano) e finais (5º ano), alerta de ≥ 80% | `planos` e `projetos` ativos em `plano-acao/` | `[COBERTO]` | Baixa |
| **Execução · Orçamento** | Separação Comitê Gestor (TED/Convênio) vs Temas/Projetos (AUXPE), Bolsas e Despesas | `orcamento` (PG) + `cf-orc` (modal em `estrutura`) + `pedido-novo.js` (Firestore) + `despesas`/`repasses` (não montados) | `[PARCIALMENTE COBERTO]` | **Alta** |
| **Execução · Orçamento** | **Contrapartidas Institucionais das 6 IES e Apoio das FAPs** | `contrapartidas` e `faps` existem apenas em `CGT_CAMPOS` (sem tabela física PostgreSQL e sem tela/aba ativa) | `[LACUNA CRÍTICA]` | **Alta** |
| **Prestação de Contas** | Relatórios Anuais (1º/3º ano), Avaliação Intermediária (2º ano), Final (5º ano) e RCO | Tabela `relatorios_prestacao_contas` e tela `relatorios/` ativos, mas sem alimentação automática a partir dos dados executados | `[PARCIALMENTE COBERTO]` | Média |

---

## 2. Eixo 2 — Verificação de Campos Faltantes e Incompatibilidades de Contrato

Para que todos os painéis suportem os filtros globais da Rede GAIA (**Filtro por IES**, **Filtro por Tema Estratégico**, **Filtro por Ano/Período** e **Comprovação Documental**) e alimentem sem erro as queries SQL dos dashboards, os formulários abaixo precisam dos seguintes ajustes:

### 2.1 Incompatibilidades Críticas de Contrato (Frontend ↔ PostgreSQL)

| Formulário / Tela | Tabela / Endpoint Alvo | Divergência / Campo Faltante | Impacto Técnico no Dashboard |
| :--- | :--- | :--- | :--- |
| `convenios` (D2) | `acordos_cooperacao` (`/api/cooperacao/{rede}/acordos/estatisticas`) | 1. Falta `regiao_geografica` (`AFRICA`, `AMERICA_NORTE`, `AMERICA_LATINA_CARIBE`, `ASIA`, `EUROPA`, `OCEANIA`, `BRICS`) — pode ser derivado automaticamente de `pais` via `paises-regiao.json` + checkbox `is_brics`.<br>2. `tipo_parceria` no form envia 6 labels livres, mas o PG exige `ACADEMICA_CIENTIFICA` ou `MULTISSETORIAL_INOVACAO`.<br>3. Falta `status` (`ativo`, `em_renovacao`, `encerrado`) e `arquivo` (extrato/termo). | Mapa Mundial D3 e gráfico de acordos por região ficam vazios ou falham ao gravar na tabela relacional. |
| `diagnostico_mobilidade` (D5) | `diagnostico_mobilidade` (`/api/mobilidade/{rede}/diagnostico/resumo`) | Form envia `AMERICA_LATINA_CARIBE`, mas constraint `CHECK` do PostgreSQL só aceita `AMERICA_SUL`. | `IntegrityError` no PostgreSQL ao salvar diagnóstico da América Latina/Caribe. |
| `curriculo_internacional` (`disciplina`) (D3) | `disciplinas_ioc` (`/api/curriculo/{rede}/disciplinas/media-matriculados`) | 1. Form usa `periodo` (texto livre) e `discentes_matriculados`; PG exige `ano_letivo` (`INTEGER`), `semestre` (`1` ou `2`) e `matriculados` (`INTEGER`).<br>2. Tabela `disciplinas_ioc` não possui coluna `instituicao_id` (`ies`), embora o dashboard exiba `#ioc-chart-oferta-ies`.<br>3. `ppg` é texto livre em vez de `ppg_id` (`select` de `tema_ppg`). | O cálculo automático da média dos últimos 4 períodos letivos (divisor `4.0`) retorna `0` e o gráfico por IES não agrupa corretamente. |
| `curriculo_internacional` (`curso`) (D3) | `iniciativas_ioc` (`/api/curriculo/{rede}/iniciativas/estatisticas`) | Form envia `vagas`/`inscritos` e `publico_alvo` (checklist), mas PG exige `data_inicio` (`NOT NULL`) e contadores inteiros `docentes`, `discentes`, `tecnicos`. | KPIs de capacitação (`#ioc-chart-capacitacao`) não contabilizam os cursos cadastrados pelo formulário. |
| `curriculo_internacional` (`evento`) (D4) | `eventos_iah` (`/api/casa/{rede}/eventos/estatisticas`) | Form grava em JSONB usando `ies`, `tipo`, `data_inicio`; PG `eventos_iah` espera `instituicao_id`, `tipo_evento`, `data_realizacao` (`NOT NULL`) e `descricao` (`NOT NULL`). | Gráfico `#casa-chart-eventos-ies` e estatísticas de público internacional ficam zerados. |
| `presencas_internacionais` (D4) | `presencas_estrangeiros` (`/api/casa/{rede}/estrangeiros/contagem`) | Form grava em JSONB (`pais`, `ies`, `natureza_vinculo`, `inicio`); PG espera `pais_origem`, `instituicao_id`, `tipo_vinculo`, `data_inicio` e boolean `is_mobilidade_formal`. | Indicador Anexo III 6.2.9 (que exclui mobilidade formal) não lê os registros inseridos no formulário. |
| `curriculo_internacional` (`acolhimento`) (D4) | `#casa-chart-acolhimento` | Select `tipo` do form usa `recepcao`, `moradia`, `apoio_linguistico`, etc., enquanto o dashboard procura siglas `ALJ`, `AUX`, `PSI`, `PLE`, `VAM`. | Pílulas de categoria no card de Acolhimento não batem com os registros salvos. |
| `producao_cientifica` (D6) | `producoes_intelectuais` (`/api/producoes/{rede}/evolucao-anual`) | 1. Form usa `ies`, `tema_rede`, `tipo`, `destaque_impacto_sociedade` (`'Sim'`/`'Não'`); PG espera `instituicao_id`, `tema_id`, `fase_projeto` (`DIAGNOSTICO_2017_2024` vs `EXECUCAO_VIGENCIA`), `categoria` (`CIENTIFICA`, `TECNOLOGICA`, `IMPACTO_SOCIEDADE`, `DIVULGACAO`), `is_destaque_impacto` (`bool`), `possui_credito_capes` (`bool`) e `registrado_lattes_inpi` (`bool`).<br>2. Falta campo booleano explícito `coautoria_internacional` visível/editável (hoje fixo via `fixos`). | Gráfico de evolução anual 2017–2026+ e contador de crédito CAPES ficam incompletos. |

### 2.2 Campos de Cruzamento Faltantes nos Formulários (Eixos de Filtro dos Painéis)

| Formulário / Entidade | Campos Faltantes a Incluir | Tipo / Opções Sugeridas | Finalidade nos Painéis |
| :--- | :--- | :--- | :--- |
| `riscos` (D1) | `ies` (opcional — permite `"REDE"` ou uma das 6 IES), `tema_id` (opcional), `data_identificacao` | `select` IES + `select` Tema + `date` | Filtrar riscos específicos de uma IES ou Tema no painel de Governança. |
| `comunicacao` (D1) | `tema_id` (opcional), `alcance_estimado` (opcional) | `select` Tema + `number` | Vincular divulgação científica aos 4 temas estratégicos e medir visibilidade. |
| `convenios` (D2) | `regiao_geografica` (auto-preenchido pelo país), `natureza_acordo`, `status`, `arquivo` | `select` (`ACADEMICA_CIENTIFICA`, `MULTISSETORIAL_INOVACAO`), `select` (`ativo`, `em_renovacao`, `encerrado`), `file` | Alimentar mapa D3, filtro por status de vigência e comprovação documental. |
| `cotutelas_dupla_titulacao` (D2) | **Criar formulário dedicado na aba D2** com `instituicao_id`, `ppg_id` (`select` `tema_ppg`), `tipo_titulacao`, `ies_estrangeira`, `pais_parceiro`, `qtd_alunos_beneficiados`, `ano_referencia` | `select` IES, `select` PPG, `select` (`COTUTELA`, `DUPLA_TITULACAO`), `text`, `select` país, `number`, `number` | Alimentar diretamente o gráfico `#coop-chart-cotutelas` sem depender de gambiarras em `convenios`. |
| `bancas_internacionais` *(Novo — D2)* | `instituicao_id`, `ppg_id`, `tema_id`, `titulo_trabalho`, `nivel` (`mestrado`, `doutorado`), `discente_nome`, `membro_estrangeiro_nome`, `ies_estrangeira`, `pais_estrangeiro`, `data_defesa`, `formato` (`presencial`, `remota`, `hibrida`) | Formulário padrão D2 | Atender indicador obrigatório do Anexo III (participação internacional em bancas). |
| `producoes_impacto_sociedade` (D7) | Substituir `nome_parceiro` (texto livre) por `parceiro_id` (`select` carregado de `parceiros_nao_academicos`) + `arquivo` / `link_evidencia` | `select` (com fallback texto se externo) + `url`/`file` | Garantir integridade relacional entre o parceiro não acadêmico e a entrega gerada. |
| `parceiros_nao_academicos` (D7) | `pais` (default `BRA`, `paises.json`), `esfera` (`nacional`, `internacional`), `arquivo_termo` | `select` país + `select` esfera + `file` | Permitir distinguir parceiros não acadêmicos nacionais e internacionais no painel D7. |
| `planos` (Plano de Ação) | `ies_participantes` (checklist multi-IES, além de `ies` executora principal), `ano_meta_intermediaria` (`2027` — 2º ano), `ano_meta_final` (`2030` — 5º ano) | `checklist` IES + marcos de verificação | Medir com precisão a redução de assimetrias entre as 6 IES e a regra de ≥ 80% no 2º e 5º ano. |
| `orcamento` / `cf-orc` | `instrumento_repasse` (`ted`, `convenio`, `auxpe`), `escopo` (`comite_gestor`, `tema`, `projeto`), `ies` (obrigatório quando `escopo = comite_gestor` ou rateio por IES) | `select` instrumento + `select` escopo + `select` IES | Separar recursos centralizados na UFG (TED/Convênio) dos AUXPEs de Temas/Projetos no painel financeiro. |

---

## 3. Eixo 3 — Verificação de Redundância e Conflito entre Formulários

Abaixo estão todas as sobreposições detectadas entre entidades do sistema e a definição da **Fonte Única da Verdade (*Single Source of Truth*)** para eliminar retrabalho do usuário e números divergentes nos dashboards:

| Domínio Sobreposto | Entidades em Conflito no Sistema Atual | Problema Gerado | Fonte Única da Verdade (SSOT) Recomendada | Como os Demais Módulos Devem Consumir |
| :--- | :--- | :--- | :--- | :--- |
| **1. Governança de Pessoas & Comitês** | `colecoes_documentos` (`membros` via `membros-ui.js`), `comites` + `membros_comite` (PG), `comite-gestor` (público), `meus-dados` e `governanca` (textos) | 4 estruturas diferentes; tabelas PG `comites`/`membros_comite` estão vazias enquanto `estrutura` usa JSONB. | **Unificar em tabela relacional `membros_rede` (ou consolidar `membros_comite` com `ies`, `funcao_rede`, `tema_id`, `ppg_id`, `status_mandato`, `data_inicio`, `data_fim`)** gerida exclusivamente em `Estrutura da Rede > Aba 3` + `Meus Dados`. | A tela `Governança` (D1) deve apenas **ler e exibir** os membros ativos agrupados por comitê/IES (somente leitura), sem cadastro duplicado. |
| **2. Orçamento, Pedidos e Bolsas** | PostgreSQL (`orcamento`, `bolsas_mobilidade`, `missoes_trabalho`), JSONB (`bolsas`, `bolsas_cotas`, `despesas`, `repasses`) e **Firestore** (`pedidos`, `bolsas`) | `pedido-novo.js` e `bolsa-novo.js` salvam no Firestore, enquanto os endpoints `/api/mobilidade/{rede}/execucao` e `/api/orcamento/{rede}/resumo` consultam o PostgreSQL. | **Migrar `pedido-novo.js` e `bolsa-novo.js` para endpoints FastAPI/PostgreSQL** (`missoes_trabalho`, `bolsas_mobilidade`, `despesas` e `orcamento`), aposentando a escrita direta no Firestore. | `Orçamento`, `Mobilidade` (D5), `Painel Geral` e `Relatórios` passam a ler uma única base transacional no PostgreSQL. |
| **3. Cooperação Internacional (D2)** | `convenios` (JSONB) vs `acordos_cooperacao` (PG) vs `cotutelas_dupla_titulacao` (PG) vs `projetos_cooperacao_academica` (PG) | Usuário cadastra tudo num formulário genérico `convenios` (JSONB) que não alimenta as tabelas relacionais de estatísticas de D2. | Separar claramente em **3 formulários relacionais na aba D2**:<br>1. `acordos_cooperacao` (convênios/acordos);<br>2. `cotutelas_dupla_titulacao` (cotutelas/dupla titulação);<br>3. `projetos_cooperacao_academica` (projetos conjuntos). | Migrar registros existentes de `convenios` para `acordos_cooperacao` e remover o alias legado `convenios`. |
| **4. Produção Científica, Destaque e Impacto** | `producao_cientifica` (D6 JSONB), `producoes_intelectuais` (D6 PG), `producoes_destaque` (D2 PG) e `producoes_impacto_sociedade` (D7 PG) | 4 modelos para produções; usuário pode ter que cadastrar o mesmo artigo em D6 e novamente como destaque em D2 ou impacto em D7. | **Manter 2 fontes bem delimitadas:**<br>• **D6 (`producoes_intelectuais`):** toda produção científica/tecnológica em coautoria internacional (com flag booleana `is_destaque_impacto` limitada a 3 por IES/tema).<br>• **D7 (`producoes_impacto_sociedade`):** entregas não acadêmicas/sociais vinculadas a um `parceiro_id` do setor não acadêmico. | Painel D2 e Painel Geral leem os destaques marcados em `producoes_intelectuais` (`is_destaque_impacto = true`) sem exigir recadastro. |
| **5. PEI / PDI por IES** | `plano_acao_pei` (D1), `diagnostico_ies.pdi` (Diagnóstico), `governanca_ies.pei_publicado` (D1) e `documentos` (`plano_estrategico_internacionalizacao`) | Status e arquivo do PEI/PDI aparecem em 4 lugares diferentes com risco de divergência (ex.: "Aprovado" em `plano_acao_pei` e "Não informado" em `governanca_ies`). | **`plano_acao_pei` como Fonte Única da Verdade** para status, vigência, eixos e PDF do PEI/PDI de cada uma das 6 IES. | `governanca_ies` e `diagnostico_ies` devem derivar automaticamente o status do PEI de `plano_acao_pei`, removendo o campo redundante `pei_publicado`. |
| **6. Termo de Outorga, Atas e Marcos** | `painel_config` (`data_assinatura_termo_outorga`, `data_ata_primeira_reuniao`), `termos`, `reunioes` e `marcos_governanca` | A data de assinatura do Termo de Outorga e da Ata de 60 dias ficam espalhadas entre `painel_config`, `marcos_governanca` e cards da Aba 3 de `estrutura`. | **`termos` e `reunioes` (em `Estrutura da Rede > Aba 3`) como SSOT** para documentos e datas formais. | Ao salvar o Termo de Outorga da rede ou a 1ª Ata do Comitê Gestor, o backend sincroniza automaticamente `painel_config` e o marco `ATA_INICIAL_60_DIAS` em `marcos_governanca`. |
| **7. Riscos da Rede** | `governanca.gestao_riscos_estrategia` (texto único) vs `riscos` (tabela de riscos individuais) | Usuário preenche a estratégia geral no Plano de Governança e o dashboard alerta que há `0 riscos monitorados`. | **`riscos` como SSOT** para monitoramento operacional (probabilidade, impacto, status, mitigação), mantendo `governanca.gestao_riscos_estrategia` apenas como diretriz metodológica do plano. | Card de Riscos no painel D1 exibe contagem por severidade (`probabilidade × impacto`) e status de mitigação direto de `riscos`. |

---

## 4. Plano de Ação Priorizado (Antes de Construir / Refatorar os Painéis)

Para evitar retrabalho nos dashboards, execute as correções na ordem abaixo:

### Onda 1 — Saneamento de Persistência e Contratos Quebrados *(Bloqueadores)*
1. **Corrigir `diagnostico_mobilidade` (`AMERICA_LATINA_CARIBE` vs `AMERICA_SUL`):** Alinhar a constraint/enum do PostgreSQL e do schema Pydantic para aceitar `AMERICA_LATINA_CARIBE` (padrão IBGE/CAPES usado no restante do sistema).
2. **Eliminar gravação direta no Firestore (`pedido-novo.js` e `bolsa-novo.js`):** Redirecionar ambos os formulários para endpoints FastAPI/PostgreSQL (`missoes_trabalho` / `despesas` e `bolsas_mobilidade`), garantindo que os gráficos de Execução Orçamentária e Mobilidade leiam dados reais.
3. **Alinhar formulários de D2, D3, D4 e D6 às tabelas relacionais PostgreSQL:**
   - D2: Migrar `convenios` -> `acordos_cooperacao` (derivando `regiao_geografica` automaticamente de `pais`).
   - D3: Alinhar `disciplina` -> `disciplinas_ioc` (incluindo `instituicao_id`, `ano_letivo`, `semestre` e `ppg_id`) e `curso` -> `iniciativas_ioc`.
   - D4: Alinhar `evento` -> `eventos_iah`, `presencas_internacionais` -> `presencas_estrangeiros` e padronizar códigos de `acolhimento` (`ALJ`, `AUX`, `PSI`, `PLE`, `VAM`).
   - D6: Alinhar `producao_cientifica` -> `producoes_intelectuais` (incluindo `fase_projeto`, `possui_credito_capes` e `is_destaque_impacto`).

### Onda 2 — Fontes Únicas da Verdade e Cadastro de PPGs
4. **Criar CRUD/Modal de `tema_ppg` (PPGs da Rede por IES e Tema) em `Estrutura da Rede`:** Transformar todos os campos `ppg` de texto livre (`disciplinas_ioc`, `comunicacao_ppgs`, `cotutelas_dupla_titulacao`, `presencas_estrangeiros`, `meus-dados`) em `select` padronizado vindo de `tema_ppg`.
5. **Consolidar `plano_acao_pei` como fonte única do PEI/PDI:** Remover campo duplicado `pei_publicado` de `governanca_ies` e sincronizar a exibição no card de Infraestrutura de D1.
6. **Conectar `termos` e `reunioes` da Aba 3 de `Estrutura da Rede`:** Garantir que o upload do Termo de Outorga e da Ata de 60 dias atualize automaticamente a vigência global (`painel_config`) e o cronograma de marcos (`marcos_governanca`).

### Onda 3 — Cobertura das Lacunas Normativas do Anexo III e Prestação de Contas
7. **Montar formulários faltantes de D2 e D6:**
   - D2: Formulário de `cotutelas_dupla_titulacao`, `projetos_cooperacao_academica` e nova entidade `bancas_internacionais`.
   - D6: Montar `propriedade_intelectual` na aba de Produção Intelectual.
   - D7: Trocar `nome_parceiro` (texto livre) por `parceiro_id` (`select` de `parceiros_nao_academicos`) em `producoes_impacto_sociedade`.
8. **Montar aba/submódulo de `contrapartidas` e `faps` em `Orçamento`:** Criar tabelas físicas no PostgreSQL e habilitar o registro das contrapartidas institucionais das 6 IES e aportes das FAPs para prestação de contas.

### Onda 4 — Refatoração dos Painéis / Dashboards
9. Com 100% dos formulários gravando nas tabelas relacionais padronizadas por `ies`, `tema_id`, `ppg_id` e `ano_referencia`, refatorar os painéis de **D1 a D7**, **Plano de Ação**, **Orçamento**, **Relatórios** e o **Painel Geral** com filtros cruzados consistentes.
