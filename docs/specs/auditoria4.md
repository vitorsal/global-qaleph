# RELATÓRIO DE AUDITORIA TÉCNICA — CAPES GLOBAL / REDE GAIA

**Escopo da Auditoria:** Análise integral do inventário técnico do sistema GAIA (`INVENTARIO_ATUALIZADO_3.md` — 52 Models ORM ativos + 2 tabelas SQL legadas, cadeia Alembic `c0ffee0001ab` → `h9c0d1e2f3a4`, 16 routers FastAPI, schemas Pydantic, 31 formulários dinâmicos em `cadastro-campos.js` e 24 telas HTML/controllers) em conformidade com o **Edital CAPES nº 13/2025 (Programa CAPES Global)**, **Anexo III (Matriz das 7 Dimensões da Internacionalização)**, **Manual de Concessão e Prestação de Contas AUXPE/TED/Convênio** e **Proposta Institucional da Rede GAIA** (6 IES e 4 Temas Estratégicos).

---

## Sumário Executivo & Diagnóstico Geral

A arquitetura do sistema GAIA encontra-se em transição avançada da camada legada JSONB (`colecoes_documentos`) para o modelo relacional normalizado (`Ondas 0 a 4`). Contudo, antes da construção e homologação definitiva dos dashboards gerenciais e de prestação de contas, a auditoria identificou **divergências estruturais críticas entre a camada de captura (Formulários JS), a camada de validação (Schemas Pydantic) e a camada de persistência (Models ORM)**, além de pontos de atrito normativo frente ao Edital 13/2025.

| Indicador de Auditoria | Quantitativo | Situação Crítica |
| :--- | :---: | :--- |
| **Models ORM / Tabelas Mapeadas** | 52 ORM + 2 SQL | 2 tabelas legadas (`redes`, `colecoes_documentos`) ainda recebem gravações de `pedidos`, `projetos` e `chamados`. |
| **Formulários Dinâmicos (`cadastro-campos.js`)** | 31 (34 variantes) | **15 formulários** apresentam incompatibilidade de campos ou tipos com o Schema/ORM (risco de erro HTTP `422` ou perda silenciosa de dados). |
| **Submódulos Normativos Auditados (Eixo 1)** | 28 requisitos | **14 `[COBERTO]`**, **11 `[PARCIALMENTE COBERTO]`**, **3 `[LACUNA CRÍTICA]`**. |
| **Conflitos / Redundâncias (Eixo 3)** | 8 sobreposições | Necessidade de consolidação de **Fonte Única da Verdade (SSOT)** antes da agregação dos painéis. |

---

## 1. Inventário Consolidado das Entidades do Sistema GAIA

Para rastreabilidade total dos Eixos 1, 2 e 3, consolida-se abaixo o mapeamento completo das entidades persistentes, seus formulários correspondentes e endpoints de escrita:

| Domínio | Tabela SQL (`Model ORM`) | Formulário (`cadastro-campos.js`) | Endpoint Principal | Situação de Paridade |
| :--- | :--- | :--- | :--- | :--- |
| **Configuração / Rede** | `painel_config` (`PainelConfig`) + `redes` (SQL) | *(Tela `estrutura` / `plataforma`)* | `/api/configuracoes/{rede_id}`, `/api/redes/` | Tela `painel.js` ainda lê `/api/{rede}/painel/config` (JSONB). |
| **Governança (D1)** | `plano_acao_pei` (`PlanoAcaoPei`) | `plano_acao_pei` | `/api/planejamento/{rede_id}/pei` | Paridade OK. |
| **Governança (D1)** | `governanca_ies` (`GovernancaIes`) | `governanca_ies` | `/api/diagnostico/{rede_id}/governanca` | Form envia `*_arquivo` sem `_id`; ORM espera `*_arquivo_id`. |
| **Governança (D1)** | `compartilhamento_infraestrutura` (`CompartilhamentoInfraestrutura`) | `compartilhamento_infraestrutura` | `/api/governanca/{rede_id}/compartilhamentos` | Paridade OK. |
| **Governança (D1)** | `comites` (`ComiteRede`) + `membros_comite` (`MembroComite`) | *(Tela `estrutura` / `comite-gestor`)* | `/api/governanca/{rede_id}/comites`, `/api/membros/...` | Paridade de paridade (1 coord. + 1 assoc.) implementada; filtro `tema_id`/`ano` ignorado no GET. |
| **Governança (D1)** | `plano_governanca` (`PlanoGovernanca`) | `governanca` | `/api/governanca/{rede_id}/plano` | **Crítico:** 100% dos 9 nomes de campos do Form divergem do Schema/ORM. |
| **Governança (D1)** | `marcos_governanca` (`MarcoGovernanca`) | `marcos_governanca` | `/api/governanca/{rede_id}/marcos` | Schema usa `arquivo_comprobatorio_id`; ORM usa `arquivo_comprobatorio_url`. |
| **Governança (D1)** | `acoes_comunicacao` (`AcaoComunicacao`) | `comunicacao` | `/api/governanca/{rede_id}/comunicacao` | Form envia `canal`, `ies`, `autor`, `destaque`, `resumo` ausentes no ORM/Schema. |
| **Governança (D1)** | `comunicacao_ppgs` (`ComunicacaoPpg`) | `comunicacao_ppgs` | `/api/{rede}/comunicacao_ppgs` (`colecoes_relacionais`) | Paridade OK (via rota genérica relacional). |
| **Governança (D1)** | `riscos` (`RiscoInstitucional`) | `riscos` | `/api/{rede}/riscos` (`colecoes_relacionais`) | Paridade OK; `RiscoInstitucionalCreate` não usado pela rota genérica. |
| **Governança (D1)** | `reunioes` (`ReuniaoRede`) | `reunioes` | `/api/{rede}/reunioes` (`colecoes_relacionais`) | Paridade OK; sem `tema_id` e `ano` explícitos. |
| **Governança (D1)** | `termos` (`TermoOutorga`) | `termos` | `/api/{rede}/termos` (`colecoes_relacionais`) | Paridade OK; sem `tema_id` e `ano` explícitos. |
| **Governança (D1)** | `documentos` (`DocumentoRede`) | `documentos` | `/api/{rede}/documentos` (`colecoes_relacionais`) | Paridade OK; sem `tema_id` e `ano` explícitos. |
| **Diagnóstico** | `diagnostico_ies` (`DiagnosticoIes`) | `diagnostico` | `/api/diagnostico/{rede_id}` | Form usa `sigla` vs `ies` no ORM; `data_envio` texto vs `Date`. |
| **Diagnóstico** | `diagnostico_swot` (`DiagnosticoSwot`) | `diagnostico_swot` | `/api/{rede}/diagnostico_swot` (`colecoes_relacionais`) | Sem vínculo por `ies`, `tema_id` ou `ano`. |
| **Cooperação (D2)** | `acordos_cooperacao` (`AcordoCooperacao`) | `acordos_cooperacao` / `convenios` | `/api/cooperacao/{rede_id}/acordos` | Form `convenios` envia `tipo_titulacao`/`qtd_alunos_beneficiados` (pertencem a `cotutelas`). |
| **Cooperação (D2)** | `projetos_cooperacao_academica` (`ProjetoCooperacaoAcademica`) | `projetos_cooperacao` | `/api/cooperacao/{rede_id}/projetos-cooperacao` | Paridade OK. |
| **Cooperação (D2)** | `redes_internacionais` (`RedeInternacional`) | `redes_internacionais` | `/api/cooperacao/{rede_id}/redes-internacionais` | Paridade OK. |
| **Cooperação (D2)** | `visibilidade_internacional` (`VisibilidadeInternacional`) | `visibilidade_internacional` | `/api/cooperacao/{rede_id}/visibilidade-internacional` | Paridade OK. |
| **Cooperação (D2)** | `bancas_internacionais` (`BancaInternacional`) | `bancas_internacionais` | `/api/cooperacao/{rede_id}/bancas` | Paridade OK (campo `instituicao_id` omitido no Form). |
| **Currículo (D3)** | `disciplinas_ioc` (`DisciplinaIoc`) | `curriculo_internacional:disciplina` | `/api/curriculo/{rede_id}/disciplinas` | Paridade OK. |
| **Currículo (D3)** | `iniciativas_ioc` (`IniciativaIoc`) | `curriculo_internacional:curso` | `/api/curriculo/{rede_id}/iniciativas` | Paridade OK. |
| **Currículo (D3)** | `cotutelas_dupla_titulacao` (`CotutelaDuplaTitulacao`) | `cotutelas_dupla_titulacao` | `/api/cooperacao/{rede_id}/cotutelas` | Paridade OK. |
| **Em Casa (D4)** | `eventos_iah` (`EventoIaH`) | `curriculo_internacional:evento` | `/api/casa/{rede_id}/eventos` | Paridade OK. |
| **Em Casa (D4)** | `presencas_estrangeiros` (`PresencaEstrangeiro`) | `presencas_internacionais` | `/api/casa/{rede_id}/estrangeiros` | Form possui `ppg_id` ausente no ORM/Schema. |
| **Em Casa (D4)** | `acolhimento_iah` (`AcolhimentoIah`) | `curriculo_internacional:acolhimento` *(alias)* | `/api/casa/{rede_id}/acolhimento` | Form dedicado `acolhimento_iah` ausente em `cadastro-campos.js`. |
| **Mobilidade (D5)** | `diagnostico_mobilidade` (`DiagnosticoMobilidade`) | `diagnostico_mobilidade` | `/api/mobilidade/{rede_id}/diagnostico` | `ano_referencia` é `texto` no Form vs `Integer` no ORM. |
| **Mobilidade (D5)** | `bolsas_mobilidade` (`BolsaMobilidade`) | `bolsas` / `mobilidade` / `afastamentos` | `/api/mobilidade/{rede_id}/bolsas` | **Crítico:** 3 formulários gravam na mesma tabela com campos divergentes; `afastamentos` causa erro `422`. |
| **Mobilidade (D5)** | `missoes_trabalho` (`MissaoTrabalho`) | *(Modal `pedido-novo.js`)* | `/api/mobilidade/{rede_id}/missoes` | Sem form em `cadastro-campos.js`; `CheckConstraint` exige `7 <= duracao_dias <= 20`. |
| **Mobilidade (D5)** | `editais_internos` (`EditalInterno`) | `editais_internos` | `/api/mobilidade/{rede_id}/editais-internos` | Paridade OK; sem `tema_id` e `ano` no ORM. |
| **Mobilidade (D5)** | `beneficiarios` (`BeneficiarioRede`) | `beneficiarios` | `/api/{rede}/beneficiarios` (`colecoes_relacionais`) | Paridade OK; sem `tema_id` e `ano` no ORM. |
| **Produção (D6)** | `producoes_intelectuais` (`ProducaoIntelectual`) | `producao_cientifica` / `producoes_destaque` | `/api/producoes/{rede_id}` | `producoes_destaque` envia campos antigos (`autores`, `detalhes_impacto`) ausentes no ORM. |
| **Produção (D6)** | `producoes_destaque` (`ProducaoDestaque`) | *(Tabela ORM órfã)* | `/api/cooperacao/{rede_id}/producoes-destaque` | Tabela e router duplicados sem uso pelo Form principal. |
| **Produção (D6)** | `propriedade_intelectual` (`PropriedadeIntelectual`) | `propriedade_intelectual` | `/api/producoes/{rede_id}/propriedade-intelectual` | Paridade OK. |
| **Impacto / Ext. (D7)** | `parceiros_nao_academicos` (`ParceiroNaoAcademico`) | `setor_nao_academico` | `/api/impacto/{rede_id}/parceiros` | Form possui `pais` ausente no ORM/Schema. |
| **Impacto / Ext. (D7)** | `producoes_impacto_sociedade` (`ProducaoImpactoSociedade`) | `producoes_impacto_sociedade` | `/api/impacto/{rede_id}/producoes` | Paridade OK. |
| **Planejamento** | `tema` (`Tema`) + `tema_ppg` (`TemaPpg`) | `temas` + modal `estrutura` | `/api/planejamento/{rede_id}/temas` | Paridade OK. |
| **Planejamento** | `projeto` (`Projeto`) | *(Legado JSONB `/api/{rede}/projetos`)* | **Sem router relacional CRUD!** | **Lacuna Crítica:** Tabela ORM `projeto` existe, mas frontend usa JSONB. |
| **Planejamento** | `plano_acao` (`PlanoAcao`) | `planos` | `/api/planejamento/{rede_id}/planos` | Form usa `tema` vs `tema_nome` no ORM; `arquivo_id` ausente em `PlanoAcaoCreate`. |
| **Indicadores** | `dimensao_indicador` (`DimensaoIndicador`) + `dimensao_baseline` | `dimensoes` + `dimensoes_baseline` | `/api/indicadores/{rede_id}` | `data_inicio` texto no Form vs `Date` no ORM. |
| **Orçamento** | `orcamento` (`Orcamento`) | `orcamento` | `/api/orcamento/{rede_id}` | `CheckConstraint` exige nível exclusivo (`instituicao_id` XOR `tema_id` XOR `projeto_id`), mas Form não expõe `instituicao_id`/`tema_id`. |
| **Orçamento** | `bolsas_cotas` (`BolsaCota`) | `bolsas_cotas` | `/api/orcamento/{rede_id}/bolsas-cotas` | Paridade OK. |
| **Orçamento** | `despesas` (`DespesaRede`) | `despesas` | `/api/{rede}/despesas` (`colecoes_relacionais`) | Paridade OK; usa `exercicio` (não `ano`). |
| **Orçamento** | `repasses` (`RepasseRecurso`) | `repasses` | `/api/{rede}/repasses` (`colecoes_relacionais`) | Sem `tema_id`, `ano` e `valor_repassado` no Form. |
| **Orçamento** | `contrapartidas` (`Contrapartida`) | `contrapartidas` | `/api/orcamento/{rede_id}/contrapartidas` | Form envia `arquivo` vs `arquivo_id` no ORM. |
| **Orçamento** | `faps` (`Fap`) | `faps` | `/api/orcamento/{rede_id}/faps` | Form envia `ies` vs `ies_beneficiaria` no ORM/Schema. |
| **Relatórios** | `relatorios_prestacao_contas` (`RelatorioPrestacaoContas`) | `relatorios` | `/api/relatorios/{rede_id}` | **Crítico:** Enum de `status` (minúsculo vs MAIÚSCULO) e nomes de campos incompatíveis. |
| **Arquivos** | `arquivos` (`Arquivo`) | *(Componente global `tipo: 'arquivo'`)* | `/api/upload`, `/api/files/{id}` | OK, mas alguns forms ainda enviam `arquivo` em vez de `arquivo_id`. |

---

## 2. Eixo 1 — Verificação de Lacunas Normativas (Edital 13/2025, Anexo III e Manual AUXPE)

A matriz abaixo cruza cada exigência normativa do **CAPES Global (Edital 13/2025)** e da **Rede GAIA** com a implementação atual no sistema:

| Dimensão / Eixo Normativo | Requisito Normativo (Edital 13/2025 / Anexo III / Manual AUXPE) | Entidade(s) Existente(s) no GAIA | Classificação | Diagnóstico Técnico e Evidência |
| :--- | :--- | :--- | :---: | :--- |
| **Dimensão 1** (Governança) | PEI alinhado ao PDI institucional, ato normativo e vigência por IES | `plano_acao_pei` (`PlanoAcaoPei`) | `[COBERTO]` | Captura `status`, `ato_normativo`, `ano_inicio`, `ano_fim`, `link_publico`, `eixos` e `arquivo_id`. |
| **Dimensão 1** (Governança) | Infraestrutura institucional de internacionalização (Escritório de RI, Centro de Idiomas, recursos dedicados e compartilhamento entre as 6 IES) | `governanca_ies` + `compartilhamento_infraestrutura` | `[COBERTO]` | Cobertura completa, inclusive com controle de assimetrias entre IES cedente e beneficiária. |
| **Dimensão 1** (Governança) | Plano de Governança da Rede (Comitê Gestor paritário, Comitê Administrativo, Coordenação de Temas, distribuição equitativa) | `plano_governanca` + `comites` + `membros_comite` | `[PARCIALMENTE COBERTO]` | Backend possui regras de paridade (`obter_paridade_comite_gestor`), mas o Form `governanca` tem os 9 campos desalinhados com o ORM/Schema, impedindo persistência correta via UI. |
| **Dimensão 1** (Governança) | Gestão de Riscos Institucionais (identificação, probabilidade, impacto, responsável, mitigação e contingência) | `riscos` (`RiscoInstitucional`) | `[COBERTO]` | Tabela e formulário cobrem todas as categorias de risco exigidas. |
| **Dimensão 1** (Governança) | Comunicação e Difusão Científica (ações multilingues, portais dos PPGs em língua estrangeira e crédito obrigatório à CAPES) | `acoes_comunicacao` + `comunicacao_ppgs` | `[PARCIALMENTE COBERTO]` | Possui `cita_capes` (migration `g8b9c0d1e2f3`) e `idiomas` dos PPGs, mas o Form `comunicacao` envia 5 campos descartados pelo ORM (`canal`, `ies`, `autor`, `destaque`, `resumo`). |
| **Dimensão 1** (Governança) | Atas de Reunião (incl. 1ª reunião em até 60 dias) e Termos de Outorga/Adesão | `reunioes` + `termos` + `painel_config` | `[COBERTO]` | Campos `primeira_reuniao`, `data_envio_capes`, `codigo_validacao_capes` e `vigencia_inicio/fim` implementados. |
| **Dimensão 2** (Cooperação) | Acordos e Convênios Internacionais (bilaterais/multilaterais, região geográfica, BRICS, abrangência e status) | `acordos_cooperacao` (`AcordoCooperacao`) | `[COBERTO]` | Cobertura completa com `regiao_geografica`, `is_brics`, `tipo_parceria`, `finalidade`, `nivel_abrangencia`. |
| **Dimensão 2** (Cooperação) | Projetos Conjuntos de Pesquisa com financiamento nacional/internacional e valor captado | `projetos_cooperacao_academica` | `[COBERTO]` | Captura `fomento`, `ies_estrangeira_parceira`, `pais_parceiro`, `valor_captado` e `moeda`. |
| **Dimensão 2** (Cooperação) | Participação em Redes e Consórcios Internacionais (papel da IES, país sede, abrangência) | `redes_internacionais` (`RedeInternacional`) | `[COBERTO]` | Captura `papel_ies`, `qtd_paises`, `ano_ingresso`, `is_brics` e evidência. |
| **Dimensão 2** (Cooperação) | Bancas de defesa (Mestrado/Doutorado) com participação de examinador estrangeiro | `bancas_internacionais` (`BancaInternacional`) | `[COBERTO]` | Captura `nivel`, `membro_estrangeiro_nome`, `ies_estrangeira`, `pais_estrangeiro`, `formato` e `tipo_participacao`. |
| **Dimensão 2** (Cooperação) | Eventos internacionais no exterior, prêmios, cátedras e comitês editoriais (visibilidade internacional) | `visibilidade_internacional` | `[COBERTO]` | Cobre `evento_exterior`, `premio_internacional`, `catedra_internacional` e `comite_editorial`. |
| **Dimensão 3** (Currículo - IoC) | Disciplinas ofertadas em língua estrangeira nos PPGs (idioma, semestre, matriculados) | `disciplinas_ioc` (`DisciplinaIoc`) | `[COBERTO]` | Captura `ppg_id`, `idioma`, `ano_letivo`, `semestre` e `matriculados`. |
| **Dimensão 3** (Currículo - IoC) | Português como Língua Estrangeira/Adicional (PLE/PLA), reformas de matrizes curriculares e módulos COIL | `iniciativas_ioc` (`IniciativaIoc`) | `[PARCIALMENTE COBERTO]` | Enum `tipo` contempla `PLE_PLA_ESTRANGEIROS`, `REFORMA_MATRIZ_CURRICULAR` e `COIL_MODULO_INTERNACIONAL`, mas falta vínculo com `ppg_id` e carga horária/ementa resumida. |
| **Dimensão 3** (Currículo - IoC) | Acordos e discentes em Cotutela e Dupla Titulação | `cotutelas_dupla_titulacao` | `[COBERTO]` | Captura `tipo_titulacao` (`COTUTELA` / `DUPLA_TITULACAO`), `ppg_id`, `ies_estrangeira` e `qtd_alunos_beneficiados`. |
| **Dimensão 4** (Em Casa - IaH) | Eventos internacionais realizados no Brasil (seminários, congressos, colóquios, público local e estrangeiro) | `eventos_iah` (`EventoIaH`) | `[COBERTO]` | Captura `tipo_evento`, `publico_estimado` e `publico_internacional`. |
| **Dimensão 4** (Em Casa - IaH) | Capacitação linguística e intercultural para docentes, discentes e técnicos | `iniciativas_ioc` (`IniciativaIoc`) | `[PARCIALMENTE COBERTO]` | Misturada na tabela `iniciativas_ioc` (Dimensão 3) via tipos `LINGUA_ESTRANGEIRA`, `INTERCULTURALIDADE` e `GESTAO_RI`, gerando ambiguidade na agregação D3 vs. D4. |
| **Dimensão 4** (Em Casa - IaH) | Acolhimento e integração de estrangeiros + monitoramento de estrangeiros sem bolsa formal | `acolhimento_iah` + `presencas_estrangeiros` | `[PARCIALMENTE COBERTO]` | Tabelas existem no banco, mas `acolhimento_iah` **não possui formulário próprio** em `cadastro-campos.js` (depende de alias `curriculo_internacional:acolhimento` não declarado). |
| **Dimensão 5** (Mobilidade) | Fluxos `IN` e `OUT` por categoria (`pos_graduando`, `docente`, `pesquisador`, `tecnico`), com e sem acordo, missões de trabalho (7 a 20 dias) e editais internos | `bolsas_mobilidade` + `missoes_trabalho` + `editais_internos` + `diagnostico_mobilidade` | `[PARCIALMENTE COBERTO]` | Banco e constraints estão aderentes ao Edital (inclusive regra 7–20 dias em missões), mas a UI está fragmentada em 3 formulários conflitantes (`bolsas`, `mobilidade`, `afastamentos`) e `missoes_trabalho` só existe via modal de pedidos. |
| **Dimensão 6** (Produção) | Publicações científicas, tecnológicas e de divulgação com coautoria internacional, DOI, crédito CAPES e evolução vs. diagnóstico (2017–2024) | `producoes_intelectuais` + `propriedade_intelectual` | `[COBERTO]` | Cobertura robusta com `fase_projeto`, `coautores_estrangeiros`, `paises_coautores`, `possui_credito_capes` e PI. |
| **Dimensão 7** (Setor Não Acad.) | Parcerias estratégicas com setor não acadêmico (empresas, governo, 3º setor, polos) e entregas de impacto socioambiental/tecnológico | `parceiros_nao_academicos` + `producoes_impacto_sociedade` | `[PARCIALMENTE COBERTO]` | Cobertura funcional, mas falta campo de formalização do instrumento (acordo/termo), país do parceiro (no ORM) e indicadores quantitativos de alcance/beneficiários externos. |
| **Execução** (Plano de Ação) | Metas por Tema Estratégico e regra eliminatória de **$\ge 80\%$ de cumprimento** no 2º ano (Avaliação Intermediária) e 5º ano (Avaliação Final) | `plano_acao` + `dimensao_indicador` + `/alertas/metas-80` | `[PARCIALMENTE COBERTO]` | Campos `meta_2_ano`, `valor_atingido_2_ano`, `meta_5_ano`, `valor_atingido_5_ano` e endpoint `/alertas/metas-80` existem, mas falta automatizar o vínculo entre entregas das Dimensões 1–7 e a apuração das metas do Plano de Ação. |
| **Execução** (Projetos da Rede) | Cadastro e gestão relacional dos Projetos vinculados aos 4 Temas Estratégicos da Rede GAIA | `projeto` (`Projeto` ORM) vs. `colecoes_documentos` (JSONB) | `[LACUNA CRÍTICA]` | Embora a tabela relacional `projeto` exista no ORM, **não há router CRUD relacional nem formulário em `cadastro-campos.js`**; todas as telas (`plano-acao`, `orcamento`, `relatorios`, `estrutura`) ainda leem/gravam `projetos` em JSONB legado. |
| **Execução** (Orçamento & AUXPE) | Segregação entre recursos do Comitê Gestor (`TED`/`Convênio`) vs. Temas/Projetos (`AUXPE`), rubricas (`missoes_trabalho`, `manutencao_projetos`, `bolsas`), cota de bolsas, distribuição equitativa e vedação de despesas | `orcamento` + `repasses` + `despesas` + `bolsas_cotas` | `[PARCIALMENTE COBERTO]` | O ORM `Orcamento` impõe `CheckConstraint` de nível exclusivo (`instituicao_id` XOR `tema_id` XOR `projeto_id`), mas o Form `orcamento` não oferece selects para esses IDs (risco de erro de integridade no banco); além disso, pedidos de execução (`pedidos`) ainda residem em JSONB legado. |
| **Execução** (Contrapartidas & FAPs) | Contrapartidas institucionais obrigatórias (Compromissos I a V do Edital 13/2025) e apoio financeiro das FAPs estaduais | `contrapartidas` + `faps` | `[COBERTO]` | Pré-carregamento dos 5 compromissos obrigatórios (`pre-carregar`) e controle de valores estimados/repassados/executados das FAPs. |
| **Prestação de Contas** (Relatórios) | Cronograma e submissão de Relatórios Anuais (1º e 3º ano), Avaliação Intermediária (2º ano), Avaliação Final (5º ano) e RCO/AUXPE | `relatorios_prestacao_contas` + `marcos_governanca` | `[LACUNA CRÍTICA]` | Incompatibilidade total entre o Form `relatorios` (enums minúsculos e 10 campos próprios) e o ORM `RelatorioPrestacaoContas` (`CheckConstraint` em MAIÚSCULAS), além de duplicidade funcional com `marcos_governanca`. |
| **Transversal** (Trilha de Auditoria e Evidências) | Vinculação obrigatória de documentos comprobatórios (`arquivos.id`) em todos os lançamentos para auditoria CAPES | `arquivos` (`Arquivo`) | `[LACUNA CRÍTICA]` | Várias entidades (`producoes_destaque`, `riscos`, `reunioes`, `termos`, `documentos`, `marcos_governanca`, `contrapartidas`, `acoes_comunicacao`) ainda usam strings de URL/nome de arquivo em vez de FK `arquivo_id` padronizada, ou omitem `arquivo_id` no Schema Pydantic. |

---

## 3. Eixo 2 — Auditoria de Campos Faltantes e Divergências nos Formulários Existentes

Para viabilizar os **4 eixos mínimos de filtragem e agregação global** (`IES`, `Tema Estratégico`, `Ano / Período de Referência` e `Documento / Evidência`) e atender integralmente ao **Anexo III do Edital 13/2025** e ao **Manual AUXPE**, detalham-se abaixo as correções obrigatórias por formulário:

### 3.1. Matriz de Cobertura dos 4 Eixos Mínimos de Dashboard

| Formulário / Entidade | Eixo 1: `IES` | Eixo 2: `Tema Estratégico` | Eixo 3: `Ano / Período` | Eixo 4: `Evidência (arquivo_id)` |
| :--- | :---: | :---: | :---: | :---: |
| `plano_acao_pei` | OK (`ies`) | **Ausente** *(institucional, opcional)* | OK (`ano_inicio`/`ano_fim`) | **Divergente** (`arquivo` string vs `arquivo_id` UUID) |
| `governanca_ies` | OK (`ies`) | **Ausente** *(institucional, opcional)* | OK (`ano`) | **Divergente** (`*_arquivo` no Form vs `*_arquivo_id` no ORM) |
| `compartilhamento_infraestrutura` | OK (`ies_cedente_id`, `ies_beneficiaria_id`) | OK (`tema_id`) | OK (`ano`) | OK (`evidencia_arquivo_id`) |
| `governanca` (`PlanoGovernanca`) | **N/A** *(nível Rede)* | **N/A** *(nível Rede)* | **Ausente no Form** (`ano_vigencia` só no ORM) | **Ausente no Form** (`arquivo_id` só no ORM) |
| `marcos_governanca` | **Ausente** | **Ausente** | **Ausente** *(usa `data_limite_capes`)* | **Divergente** (`arquivo_comprobatorio_id` vs `_url`) |
| `comunicacao` (`AcaoComunicacao`) | **Divergente** (`ies` no Form vs `instituicao_id` no ORM) | OK (`tema_id`) | **Ausente no Form** (`ano` só no ORM) | OK (`arquivo_id` no Form; Schema usa `arquivo_comprovacao_id`) |
| `comunicacao_ppgs` | OK (`ies`) | **Ausente no Form** (`tema_id` só no ORM) | **Ausente no Form** (`ano` só no ORM) | **Ausente no Form** (`arquivo_id` só no ORM) |
| `riscos` (`RiscoInstitucional`) | OK (`instituicao_id`) | OK (`tema_id`) | OK (`ano_referencia`) | **Ausente no Form** (`evidencia_arquivo_id` String no ORM) |
| `reunioes` (`ReuniaoRede`) | OK (`ies`) | **Ausente no ORM/Form** | **Ausente no ORM/Form** *(só `data`)* | **Divergente** (`arquivo_ata` String vs `arquivo_id` UUID) |
| `termos` (`TermoOutorga`) | OK (`ies`) | **Ausente no ORM/Form** | **Ausente no ORM/Form** *(só `data_assinatura`)* | **Divergente** (`arquivo_assinado` String vs `arquivo_id` UUID) |
| `documentos` (`DocumentoRede`) | OK (`ies`) | **Ausente no ORM/Form** | **Ausente no ORM/Form** *(só `data_envio`)* | **Divergente** (`arquivo` String vs `arquivo_id` UUID) |
| `acordos_cooperacao` / `convenios` | OK (`instituicao_id`) | OK (`tema_id`) | **Ausente** *(só `data_inicio`/`data_fim`)* | OK (`arquivo_id`) |
| `projetos_cooperacao` | OK (`instituicao_id`) | OK (`tema_id`) | OK (`ano`) | OK (`arquivo_id`) |
| `redes_internacionais` | OK (`instituicao_id`) | OK (`tema_id`) | **Ausente no Form** (`ano` só no ORM) | OK (`evidencia_arquivo_id`) |
| `visibilidade_internacional` | OK (`instituicao_id`) | OK (`tema_id`) | OK (`ano`) | OK (`evidencia_arquivo_id`) |
| `bancas_internacionais` | **Ausente no Form** (`instituicao_id` só no ORM) | OK (`tema_id`) | **Ausente no Form** (`ano` só no ORM) | OK (`arquivo_id`) |
| `curriculo_internacional:disciplina` | OK (`instituicao_id`) | OK (`tema_id`) | OK (`ano_letivo`) | OK (`arquivo_id`) |
| `curriculo_internacional:curso` | OK (`instituicao_id`) | OK (`tema_id`) | OK (`ano`) | OK (`arquivo_id`) |
| `cotutelas_dupla_titulacao` | OK (`instituicao_id`) | OK (`tema_id`) | OK (`ano_referencia`) | OK (`arquivo_id`) |
| `curriculo_internacional:evento` | OK (`instituicao_id`) | OK (`tema_id`) | **Ausente no Form** (`ano` só no ORM) | OK (`arquivo_id`) |
| `presencas_internacionais` | OK (`instituicao_id`) | OK (`tema_id`) | **Ausente no Form** (`ano` só no ORM) | **Ausente no Form** (`arquivo_id` só no ORM) |
| `diagnostico_mobilidade` | OK (`instituicao_id`) | OK (`tema_id`) | **Tipo errado** (`ano_referencia` texto vs `Integer`) | **Ausente no Form** (`arquivo_id` só no ORM) |
| `bolsas` / `mobilidade` / `afastamentos` | **Divergente** (`ies` vs `instituicao_id`) | **Divergente** (`tema` vs `tema_id`) | **Ausente em `bolsas` e `afastamentos`** | OK em `mobilidade`/`bolsas`; **Ausente** em `afastamentos` |
| `editais_internos` | OK (`ies_emissora`) | **Ausente no ORM/Form** | **Ausente no ORM/Form** | **Ausente no ORM/Form** |
| `producao_cientifica` | OK (`instituicao_id`) | OK (`tema_id`) | OK (`ano`) | **Ausente no Form** (`arquivo_id` só no ORM) |
| `propriedade_intelectual` | OK (`ies`) | OK (`tema_id`) | **Ausente no Form** (`ano` só no ORM) | **Ausente no Form** (`arquivo_id` só no ORM) |
| `setor_nao_academico` | OK (`instituicao_id`) | OK (`tema_id`) | **Ausente no Form** (`ano` só no ORM) | **Ausente no Form** (`arquivo_id` só no ORM) |
| `producoes_impacto_sociedade` | OK (`instituicao_id`) | OK (`tema_id`) | OK (`ano`) | **Ausente no Form** (`arquivo_id` só no ORM) |
| `planos` (`PlanoAcao`) | OK (`ies`) | **Divergente** (`tema` vs `tema_nome`) | **Ausente no Form** (`ano_meta` só no ORM) | OK (`arquivo_id` no Form; falta no Schema) |
| `orcamento` | **Divergente** (`ies` vs `instituicao_id`) | **Divergente** (`tema` vs `tema_id`) | OK (`exercicio`) | OK (`arquivo_id` no Form; falta no Schema) |
| `despesas` | OK (`ies`, `instituicao_id`) | OK (`tema`, `tema_id`) | OK (`exercicio`) | OK (`arquivo_id`) |
| `repasses` | OK (`ies`) | **Ausente no ORM/Form** | **Ausente no ORM/Form** | **Ausente no ORM/Form** |
| `contrapartidas` | OK (`ies`) | OK (`tema_id`) | OK (`exercicio`) | **Divergente** (`arquivo` vs `arquivo_id`) |
| `faps` | **Divergente** (`ies` + `ies_beneficiaria`) | **Ausente no Form** (`tema_id` só no ORM) | OK (`exercicio`) | **Ausente no Form** (`arquivo_id` só no ORM) |
| `relatorios` | OK (`ies`) | **Ausente no Form** (`tema_id` só no ORM) | OK (`ano_referencia`) | **Divergente** (`arquivo` vs `arquivo_id`) |

---

### 3.2. Especificação Detalhada dos Campos a Adicionar / Corrigir por Formulário

#### A. Governança, Planejamento e Prestação de Contas

1. **Formulário `governanca` (`PlanoGovernanca` — `/api/governanca/{rede}/plano`):**
   - **Problema:** Os 9 campos do formulário (`responsabilidades_comite_gestor`, etc.) não existem no ORM `PlanoGovernanca` nem no Schema `PlanoGovernancaUpdate`.
   - **Correção Técnica:**
     - Alinhar os campos do formulário ou criar mapeamento explícito no Schema/ORM para:
       - `organograma_deliberativo` (`area`, obrigatório — consolida responsabilidades do Comitê Gestor, Administrativo e Coordenadores de Tema)
       - `politica_distribuicao_recursos` (`area`, obrigatório — regras de distribuição equitativa entre as 6 IES e 4 Temas)
       - `diretrizes_inclusao_assimetrias` (`area`, obrigatório — estratégias de redução de assimetrias regionais e inclusão)
       - `plano_comunicacao_difusao` (`area`, obrigatório — estratégias de comunicação bilíngue e divulgação)
       - `gestao_riscos_mitigacao` (`area`, obrigatório — metodologia de gestão de riscos e contingência)
       - `contrapartidas_institucionais` (`area`, obrigatório — compromisso de contrapartidas da rede)
       - `ano_vigencia` (`numero`, obrigatório, ex.: `2025`)
       - `arquivo_id` (`arquivo`, obrigatório — Plano de Governança assinado em PDF)
   - **Impacto no Painel:** Permite que o card `gov-card-maturidade` e os relatórios de governança exibam o texto real aprovado pela rede em vez de campos vazios.

2. **Formulário `relatorios` (`RelatorioPrestacaoContas` — `/api/relatorios/{rede}`):**
   - **Problema:** Divergência de nomes e valores de enum (`status` minúsculo no Form vs. `CheckConstraint` em MAIÚSCULAS no ORM), causando erro `422` ou falha de banco.
   - **Correção Técnica:**
     - Substituir `tipo` por `tipo_relatorio` (`select`, obrigatório) com opções exatas da `CheckConstraint`:
       - `RELATORIO_ANUAL_MONITORAMENTO` (*Relatório Anual de Monitoramento — 1º e 3º ano*)
       - `AVALIACAO_INTERMEDIARIA` (*Relatório de Avaliação Intermediária — 2º ano / Regra 80%*)
       - `AVALIACAO_FINAL` (*Relatório de Avaliação Final — 5º ano / Regra 80%*)
       - `PRESTACAO_CONTAS_FINANCEIRA` (*Prestação de Contas Financeira — RCO / AUXPE / TED*)
       - `INDICADORES_EVOLUCAO` (*Relatório de Indicadores de Evolução*)
     - Substituir valores de `status` por: `PENDENTE`, `EM_PREENCHIMENTO`, `CONCLUIDO`, `ENVIADO`, `APROVADO`.
     - Adicionar campos faltantes no Form/ORM: `tema_id` (`select`, lista `temas`), `protocolo_sei` (`texto`), `parecer_capes` (`area`), `arquivo_id` (`arquivo`, substituindo `arquivo`).
   - **Impacto no Painel:** Habilita o monitoramento de prazos regulatórios (60 dias, Ano 1, Ano 2, Ano 3, Ano 5) e o cálculo de completude (`percentual_completude`) na tela `/redes/relatorios/`.

3. **Formulário `marcos_governanca` (`MarcoGovernanca`):**
   - **Correção Técnica:** Padronizar o nome da coluna no ORM de `arquivo_comprobatorio_url` para `arquivo_comprobatorio_id` (`UUID`, FK `arquivos.id`) para coincidir com o Form e o Schema `MarcoGovernancaCreate`; adicionar `ies` (`select`, opcional) e `tema_id` (`select`, opcional) para filtrar marcos específicos por IES/Tema.

4. **Formulário `comunicacao` (`AcaoComunicacao`):**
   - **Correção Técnica:** Adicionar no ORM e no Schema `AcaoComunicacaoCreate` os campos já existentes no Form: `instituicao_id` (mapear de `ies`), `canal` (`texto`), `autor` (`texto`), `destaque` (`booleano`), `resumo` (`area`), além de expor `ano` (`numero`) no Form e alinhar `arquivo_id` no Schema.

5. **Formulários `reunioes`, `termos` e `documentos`:**
   - **Correção Técnica:** Adicionar `tema_id` (`String`, opcional), `ano` (`Integer`, opcional) e `arquivo_id` (`UUID`, FK `arquivos.id`) nos Models ORM (`ReuniaoRede`, `TermoOutorga`, `DocumentoRede`) e nos formulários, mantendo `arquivo_ata` / `arquivo_assinado` / `arquivo` apenas como alias de compatibilidade legado.

---

#### B. Cooperação, Currículo e Internacionalização em Casa (Dimensões 2, 3 e 4)

6. **Formulário `acordos_cooperacao` (e unificação de `convenios`):**
   - **Campos a adicionar no Form `acordos_cooperacao`:**
     - `finalidade` (`select`, obrigatório): `['PESQUISA_CONJUNTA', 'MOBILIDADE', 'COTUTELA_DUPLA_TITULACAO', 'REDES_CONSORCIOS', 'CAPACITACAO', 'OUTRO']` *(já existe no ORM, ausente no Form `acordos_cooperacao`)*.
     - `status` (`select`, obrigatório): `['ativo', 'em_negociacao', 'encerrado']` *(já existe no ORM, ausente no Form `acordos_cooperacao`)*.
     - `ano` (`numero`, derivado automaticamente de `data_inicio` se omitido).
   - **Impacto no Painel:** Permite filtrar acordos vigentes vs. em negociação e cruzar acordos por finalidade no mapa de cooperação (`mapa-cooperacao.js`).

7. **Formulário `bancas_internacionais` (`BancaInternacional`):**
   - **Campos a adicionar no Form:**
     - `instituicao_id` (`select`, obrigatório, lista `ies`) — atualmente só existe no ORM; sem ele, bancas não podem ser filtradas por IES no filtro global!
     - `tipo_participacao` (`select`, obrigatório): `['examinador_externo', 'coorientador', 'presidente_banca', 'membro_suplente']` — já existe no ORM com default `'examinador_externo'`.
     - `ano` (`numero`, derivado de `data_defesa`).

8. **Formulário `curriculo_internacional:curso` (`IniciativaIoc`):**
   - **Campos a adicionar no Form e ORM:**
     - `ppg_id` (`select`, opcional, lista `ppgs`) — essencial para saber quais PPGs da rede reformaram suas matrizes curriculares ou ofertaram módulos COIL.
     - `carga_horaria` (`numero`, opcional) e `idioma` (`select`, opcional).

9. **Formulário `presencas_internacionais` (`PresencaEstrangeiro`) e novo formulário `acolhimento_iah` (`AcolhimentoIah`):**
   - **Correção Técnica:**
     - Em `PresencaEstrangeiro`: adicionar `ppg_id` (`String`) e `arquivo_id` (`UUID` FK) no ORM/Schema e expor `ano` e `arquivo_id` no Form.
     - Criar o formulário explícito `acolhimento_iah` em `cadastro-campos.js` com os campos: `instituicao_id` (`select` IES, obrigatório), `tema_id` (`select` Temas, opcional), `tipo` (`select` obrigatório: `['guia_boas_vindas', 'suporte_visto_documentacao', 'buddy_program_apadrinhamento', 'alojamento_moradia', 'curso_acolhimento_cultural', 'atendimento_bilingue']`), `titulo` (`texto`, obrigatório), `publico_alvo` (`select`: `['discentes_estrangeiros', 'docentes_pesquisadores_visitantes', 'ambos']`), `qtd_atendidos` (`numero`, obrigatório), `data_inicio` (`data`, obrigatório), `data_fim` (`data`), `descricao` (`area`), `arquivo_id` (`arquivo`).

---

#### C. Mobilidade Internacional (Dimensão 5)

10. **Consolidação dos Formulários de Mobilidade (`bolsas`, `mobilidade`, `afastamentos`, `missoes_trabalho`):**
    - **Problema:** Existem 3 definições de formulário (`bolsas`, `mobilidade`, `afastamentos`) apontando para `POST /api/mobilidade/{rede}/bolsas`, sendo que `afastamentos` omite `instituicao_id` e `tipo_fluxo` (causando erro `422`) e envia 7 campos inexistentes no banco.
    - **Correção Técnica:**
      - Depreciar `afastamentos` como formulário separado e redirecionar seu alias para `bolsas` (com `tipo_fluxo='OUT'` pré-selecionado).
      - Padronizar `bolsas` (`BolsaMobilidade`) com todos os campos exigidos pelo Anexo III e Manual de Bolsas CAPES:
        - `instituicao_id` (`select` IES, obrigatório — substituir `ies`)
        - `tema_id` (`select` Temas, obrigatório — substituir `tema`)
        - `projeto_id` (`select` Projetos, opcional)
        - `tipo_fluxo` (`select`, obrigatório: `'OUT'`, `'IN'`)
        - `categoria_beneficiario` (`select`, obrigatório: `'pos_graduando'`, `'docente'`, `'pesquisador'`, `'tecnico'`)
        - `modalidade` (`select`, obrigatório: `'DOUTORADO_SANDUICHE'`, `'PROFESSOR_VISITANTE_JUNIOR'`, `'PROFESSOR_VISITANTE_SENIOR'`, `'CAPACITACAO_CURTA'`, `'PROFESSOR_VISITANTE_BRASIL'`, `'JOVEM_TALENTO'`, `'POS_DOC_EXTERIOR'`, `'DOUTORADO_SANDUICHE_BRASIL'`)
        - `com_acordo` (`booleano`, obrigatório) e `acordo_id` (`select` Acordos, condicional quando `com_acordo=True`)
        - `pais_origem` e `pais_destino` (`select` Países, obrigatórios conforme fluxo `IN`/`OUT`)
        - `continente` (`select`, obrigatório) e `is_brics` (`booleano`)
        - `fonte_recurso` (`select`, obrigatório: `'CAPES_GLOBAL'`, `'FAP'`, `'CONTRAPARTIDA_IES'`, `'OUTRA_AGENCIA'`)
        - `ano` (`numero`, obrigatório), `data_inicio` (`data`), `data_fim` (`data`), `duracao_meses` (`numero`)
        - `status` (`select`: `'planejada'`, `'implementada'`, `'em_curso'`, `'concluida'`, `'cancelada'`, `'desistencia'`)
        - `arquivo_id` (`arquivo` — Carta de aceite / Termo de Outorga / Comprovante de chegada)
      - Criar formulário dedicado `missoes_trabalho` em `cadastro-campos.js` mapeado para `/api/mobilidade/{rede}/missoes` (`MissaoTrabalho`), respeitando a regra normativa de **7 a 20 dias** (`duracao_dias`) e o nível exclusivo (`instituicao_id` XOR `tema_id` XOR `projeto_id`).

---

#### D. Produção Intelectual, Setor Não Acadêmico e Orçamento (Dimensões 6, 7 e Execução)

11. **Formulário `setor_nao_academico` (`ParceiroNaoAcademico`):**
    - **Campos a adicionar no ORM/Schema e Form:**
      - `pais` (`String`, default `'Brasil'`, com `is_internacional` boolean) — o Form já possui `pais`, mas o ORM/Schema descarta esse dado!
      - `instrumento_formalizacao` (`select`, obrigatório): `['acordo_cooperacao', 'protocolo_intencoes', 'contrato_pd', 'carta_apoio', 'sem_instrumento_formal']`
      - `ano` (`numero`, derivado de `data_inicio`) e `arquivo_id` (`arquivo`).

12. **Formulário `producoes_impacto_sociedade` (`ProducaoImpactoSociedade`):**
    - **Campos a adicionar no Form e ORM:**
      - `parceiro_id` (`select`, lista `parceiros_nao_academicos`) — já existe FK no ORM (`parceiro_id`), mas o Form usa apenas texto livre `nome_parceiro`, quebrando o relacionamento analítico entre parceiros e entregas na Dimensão 7!
      - `publico_beneficiado_estimado` (`numero`, opcional) e `ods` (`checklist` numérico 1–17) para mensurar impacto socioambiental.
      - `arquivo_id` (`arquivo`).

13. **Formulário `orcamento` (`Orcamento`) e `repasses` (`RepasseRecurso`):**
    - **Problema:** A tabela `orcamento` possui uma `CheckConstraint` estrita (`ck_orcamento_recurso_nivel_exclusivo`) que exige que **exatamente um** entre `instituicao_id`, `tema_id` ou `projeto_id` seja preenchido. Porém, o Form `orcamento` não possui selects para `instituicao_id` nem `tema_id` (apenas campos texto livres `ies` e `tema`), o que provoca falha de integridade (`IntegrityError`) ao salvar linhas vinculadas ao Comitê Gestor (IES) ou a um Tema!
    - **Correção Técnica:**
      - Tornar o campo `nivel` (`select`, obrigatório: `'comite_gestor'`, `'tema'`, `'projeto'`) controlador condicional no Form `orcamento`:
        - Se `nivel == 'comite_gestor'` → exigir `instituicao_id` (`select` IES) e sugerir `instrumento_repasse` (`'ted'` / `'convenio'`).
        - Se `nivel == 'tema'` → exigir `tema_id` (`select` Temas) e sugerir `instrumento_repasse` (`'auxpe'`).
        - Se `nivel == 'projeto'` → exigir `projeto_id` (`select` Projetos) e sugerir `instrumento_repasse` (`'auxpe'`).
      - No Form `repasses` (`RepasseRecurso`), adicionar `valor_repassado` (`moeda`, obrigatório — já existe no ORM, ausente no Form!), `exercicio` (`numero`, obrigatório), `tema_id` (`select`, opcional) e `arquivo_id` (`arquivo` — Termo de Execução Descentralizada / Extrato AUXPE).

14. **Formulário `faps` (`Fap`):**
    - **Correção Técnica:** Remover o campo duplicado `ies` do Form `faps` (mantendo apenas `ies_beneficiaria` obrigatório, conforme Schema `FapCreate`), e expor `tema_id` (`select`, opcional) e `arquivo_id` (`arquivo` — Carta de Anuência / Termo FAP) que já existem no ORM `Fap`.

---

## 4. Eixo 3 — Verificação de Redundância e Conflito entre Formulários (Single Source of Truth)

A auditoria detectou **8 sobreposições de dados** entre tabelas/formulários distintos que geram risco de dupla contagem nos KPIs dos dashboards ou dessincronização entre telas:

| # | Sobreposição / Conflito Identificado | Entidades Envolvidas | Fonte Única da Verdade (SSOT) Definida | Estratégia de Integração / Consumo Automático |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **Composição da Governança e Membros da Rede** | `plano_governanca` vs. `comites` + `membros_comite` vs. `tema.coordenadores` | **`comites` + `membros_comite`** (para Comitê Gestor e Administrativo) e **`tema`** (para Coordenadores de Tema). | `plano_governanca` deve armazenar exclusivamente os **textos normativos e regras** (organograma deliberativo, critérios de equidade, mitigação de riscos). A lista nominal de membros e a verificação de paridade devem ser lidas dinamicamente de `membros_comite`. |
| **2** | **Parcerias Internacionais vs. Setor Não Acadêmico vs. Parceiros de Tema** | `acordos_cooperacao` (`tipo_parceria='MULTISSETORIAL_INOVACAO'`) vs. `parceiros_nao_academicos` vs. `plano_acao.parceiro` | **`acordos_cooperacao`** para instituições estrangeiras/acadêmicas (D2); **`parceiros_nao_academicos`** para empresas, governo, ONGs e polos de inovação (D7). | Quando um `acordo_cooperacao` for marcado como `MULTISSETORIAL_INOVACAO` ou vinculado a um parceiro não acadêmico, criar FK opcional `parceiro_nao_academico_id` em `acordos_cooperacao` para evitar contagem dupla entre D2 e D7. |
| **3** | **Estrangeiros na IES (Em Casa) vs. Mobilidade IN (Dimensão 5)** | `presencas_estrangeiros` (`is_mobilidade_formal=True`) vs. `bolsas_mobilidade` (`tipo_fluxo='IN'`) | **`bolsas_mobilidade` (`tipo_fluxo='IN'`)** para mobilidade formal com bolsa/fomento; **`presencas_estrangeiros`** para estrangeiros do quadro permanente, visitantes sem bolsa ou cooperação informal. | Criar hook/trigger no backend: todo registro criado em `bolsas_mobilidade` com `tipo_fluxo='IN'` projeta automaticamente uma visão somente-leitura na Dimensão 4 (com badge *"Mobilidade Formal D5"*), bloqueando cadastro manual duplicado. |
| **4** | **Capacitação Linguística / Intercultural (D3 vs. D4)** | `iniciativas_ioc` (D3) vs. `eventos_iah` / `acolhimento_iah` (D4) | **`disciplinas_ioc` e `iniciativas_ioc`** (apenas reformas curriculares, disciplinas em LE, PLE/PLA e COIL) na **D3**; **`eventos_iah` e `acolhimento_iah`** (workshops interculturais, oficinas de idiomas e acolhimento) na **D4**. | Segregar por `tipo` na consulta analítica: tipos curriculares alimentam os KPIs da Dimensão 3; tipos de capacitação extracurriculares e eventos alimentam os KPIs da Dimensão 4. |
| **5** | **Produção Científica e Destaque de Impacto (D6 vs. D2 vs. D7)** | `producoes_intelectuais` vs. `producoes_destaque` (D2) vs. `producoes_impacto_sociedade` (D7) | **`producoes_intelectuais`** como SSOT para toda produção bibliográfica/técnica indexada (D6); **`producoes_impacto_sociedade`** como SSOT para entregas aplicadas em parceria com o setor não acadêmico (D7). | **Depreciar** a tabela `producoes_destaque` (`app/models/cooperacao.py`). O destaque de impacto deve ser consumido via flag `is_destaque_impacto=True` diretamente de `producoes_intelectuais`. |
| **6** | **Infraestrutura da IES vs. Compartilhamento vs. Contrapartidas** | `governanca_ies` vs. `compartilhamento_infraestrutura` vs. `contrapartidas` | **`governanca_ies`** para estrutura física existente; **`compartilhamento_infraestrutura`** para uso interinstitucional entre as 6 IES; **`contrapartidas`** para mensuração financeira/operacional dos Compromissos I–V do Edital. | Ao registrar um `compartilhamento_infraestrutura` do tipo `centro_idiomas`, sugerir/vincular automaticamente o cumprimento da Contrapartida V (`V_COMPARTILHAMENTO_IDIOMAS`). |
| **7** | **Orçamento Aprovado vs. Plano de Ação vs. Pedidos de Execução** | `orcamento` vs. `plano_acao.orcamento` vs. `pedidos` (JSONB) + `despesas` | **`orcamento`** como SSOT do planejamento financeiro aprovado; **`despesas`** como SSOT da execução financeira comprovada; **`bolsas_mobilidade` + `missoes_trabalho`** como SSOT da execução física de mobilidade. | Manter `plano_acao.orcamento` estritamente como campo calculado (`readOnly: true`, já configurado no Form) somando as linhas de `orcamento` vinculadas ao tema/projeto; migrar `pedidos` do JSONB para fluxo que gera registros em `despesas`, `bolsas_mobilidade` e `missoes_trabalho` com `origem_registro='SISTEMA_PEDIDOS'`. |
| **8** | **Marcos de Governança vs. Relatórios de Prestação de Contas** | `marcos_governanca` (`governanca.py`) vs. `relatorios_prestacao_contas` (`relatorios.py`) | **`relatorios_prestacao_contas`** como SSOT para todos os relatórios periódicos e prestações de contas (Anos 1, 2, 3, 5 e RCO); **`marcos_governanca`** restrito a marcos deliberativos não-relatório (ex.: `ATA_INICIAL_60_DIAS`). | Sincronizar automaticamente o status de entrega de `relatorios_prestacao_contas` com os cards de acompanhamento na tela de Governança (D1) e Relatórios (`/redes/relatorios/`). |

---

## 5. Classificação de Severidade e Plano de Ação Priorizado (Pré-Dashboards)

Antes de construir ou conectar os componentes visuais dos dashboards definitivos, a equipe de engenharia deve executar o plano de saneamento abaixo em **4 ondas sequenciais**:

### 5.1. Matriz de Severidade dos Achados

| Código | Achado Técnico | Severidade | Impacto Direto nos Dashboards |
| :--- | :--- | :---: | :--- |
| **AUD-01** | Desalinhamento total de campos em `governanca` (`PlanoGovernanca`) e enums/campos em `relatorios` (`RelatorioPrestacaoContas`). | **Alta** | Impede gravação de dados reais de governança e relatórios pela UI; quebra gráficos de completude e alertas de prazos CAPES. |
| **AUD-02** | Fragmentação de Mobilidade em 3 formulários (`bolsas`, `mobilidade`, `afastamentos`) com erro `422` em `afastamentos` e ausência de form para `missoes_trabalho`. | **Alta** | Distorce contagens de fluxo `IN/OUT`, categoria de beneficiário e execução orçamentária da rubrica de missões na Dimensão 5. |
| **AUD-03** | Ausência de selects de nível exclusivo (`instituicao_id` XOR `tema_id` XOR `projeto_id`) no Form `orcamento` e persistência legada JSONB de `projetos` e `pedidos`. | **Alta** | Causa `IntegrityError` no banco ao cadastrar linhas orçamentárias por IES/Tema e impede agregação SQL confiável por Projeto/Tema nos painéis financeiros. |
| **AUD-04** | Endpoints `GET` que aceitam mas ignoram filtros globais (`comites`, `marcos`, `temas`, `pei`, `tema_ppgs`, `diagnostico`) e ausência de `instituicao_id` no Form `bancas_internacionais`. | **Alta** | Ao selecionar uma IES, Tema ou Ano no filtro global do cabeçalho, os cards desses módulos não filtram os dados, exibindo totais incorretos da rede inteira. |
| **AUD-05** | Rota quebrada `DELETE /api/orcamento/{id}` (sem `{rede_id}`) em `configuracoes.js` L1223 e chamadas legadas `/api/{rede}/convenios/{id}`, `/temas/{id}`, `/diagnostico/{id}`. | **Média** | Falha (`404`) ao excluir linha orçamentária na tela de Estrutura e dessincronização entre cache legado e tabelas relacionais. |
| **AUD-06** | Formulários que enviam campos ignorados pelo Schema/ORM (`comunicacao`, `presencas_internacionais`, `setor_nao_academico`, `faps`, `contrapartidas`, `governanca_ies`). | **Média** | Perda silenciosa de anexos (`arquivo_id`), país do parceiro não acadêmico e metadados de comunicação. |
| **AUD-07** | Ausência de formulário dedicado para `acolhimento_iah` e uso de texto livre `nome_parceiro` em vez de FK `parceiro_id` em `producoes_impacto_sociedade`. | **Média** | Subnotificação de indicadores da Dimensão 4 (acolhimento) e perda de rastreabilidade entre parceiros e entregas na Dimensão 7. |
| **AUD-08** | Coexistência da tabela órfã `producoes_destaque` com `producoes_intelectuais` e leitura de `/api/{rede}/painel/config` (JSONB) em `painel.js`. | **Baixa** | Código morto e risco de leitura de configuração desatualizada no painel executivo principal. |

---

### 5.2. Plano de Execução Priorizado (Ordem Obrigatória antes dos Painéis)

#### Fase 1 — Saneamento Crítico de Contratos (Schemas, Formulários e Constraints) `[Severidade Alta]`
1. **Corrigir `governanca` (`PlanoGovernanca`):** Alinhar `cadastro-campos.js` (L4445) aos campos do ORM (`organograma_deliberativo`, `politica_distribuicao_recursos`, `diretrizes_inclusao_assimetrias`, `plano_comunicacao_difusao`, `gestao_riscos_mitigacao`, `contrapartidas_institucionais`, `ano_vigencia`, `arquivo_id`).
2. **Corrigir `relatorios` (`RelatorioPrestacaoContas`):** Criar `RelatorioPrestacaoContasCreate/Update` em `app/schemas/` e atualizar `cadastro-campos.js` (L3789) para usar `tipo_relatorio`, `prazo_limite`, `arquivo_id` e os valores em MAIÚSCULAS exigidos pela `CheckConstraint`.
3. **Unificar Mobilidade (`bolsas` + `missoes_trabalho`):**
   - Redirecionar `afastamentos` para `bolsas` com `tipo_fluxo='OUT'`; padronizar `instituicao_id`, `tema_id`, `ano`, `com_acordo`, `acordo_id` e `arquivo_id` em `bolsas`.
   - Adicionar formulário `missoes_trabalho` em `cadastro-campos.js` com validação de `7 <= duracao_dias <= 20` e nível exclusivo (`instituicao_id` XOR `tema_id` XOR `projeto_id`).
4. **Corrigir `orcamento` (`Orcamento`):** Implementar no Form `orcamento` a seleção condicional baseada em `nivel` (`comite_gestor` → `instituicao_id`; `tema` → `tema_id`; `projeto` → `projeto_id`) e incluir `arquivo_id` em `OrcamentoCreate`.

#### Fase 2 — Migração Definitiva dos Últimos Legados JSONB (`projetos`, `pedidos`, `painel/config`) `[Severidade Alta/Média]`
5. **Criar CRUD relacional para `Projeto` (`/api/planejamento/{rede_id}/projetos`):** Expor a tabela `projeto` (já existente no ORM) com formulário `projetos` em `cadastro-campos.js` e atualizar `plano-acao.js`, `orcamento.js`, `relatorios.js` e `configuracoes.js` para lerem da rota relacional.
6. **Atualizar leitura de configuração do Painel (`painel.js` L1439):** Substituir `carregarDoc('painel', 'config')` por `GET /api/configuracoes/{rede_id}`.
7. **Corrigir rotas de exclusão/edição em `configuracoes.js` e `dimensao.js`:** Corrigir `DELETE /api/orcamento/{rede_id}/{id}` e apontar `diagnostico`, `temas` e `convenios` para seus respectivos routers relacionais.

#### Fase 3 — Completude dos 4 Eixos de Filtro (`IES`, `Tema`, `Ano`, `Evidência`) e Filtros SQL `[Severidade Alta/Média]`
8. **Migration de Padronização de Eixos:**
   - Adicionar `tema_id`, `ano` e `arquivo_id` (UUID FK) nas tabelas `reunioes`, `termos`, `documentos`, `editais_internos` e `repasses`.
   - Adicionar `pais` e `instrumento_formalizacao` em `parceiros_nao_academicos`.
   - Adicionar `ppg_id` em `presencas_estrangeiros` e `iniciativas_ioc`.
   - Padronizar `arquivo_comprobatorio_id` (UUID FK) em `marcos_governanca`.
9. **Atualizar Formulários Secundários:**
   - Adicionar `instituicao_id` e `tipo_participacao` em `bancas_internacionais`.
   - Criar formulário `acolhimento_iah` em `cadastro-campos.js`.
   - Vincular `parceiro_id` (`select`) em `producoes_impacto_sociedade`.
   - Corrigir mapeamento de `arquivo_id` em `governanca_ies`, `contrapartidas`, `faps` (usar `ies_beneficiaria`) e `comunicacao`.
10. **Corrigir Filtros SQL nos Routers `GET`:** Aplicar efetivamente `ies`, `tema_id` e `ano` nas queries de `governanca.py` (`comites`, `marcos`), `planejamento.py` (`temas`, `pei`, `tema_ppgs`), `diagnostico.py`, `orcamento.py` (`bolsas-cotas`, `resumo-gaia`) e `membros.py`.

#### Fase 4 — Consolidação de SSOT e Views Analíticas para Dashboards `[Severidade Média/Baixa]`
11. **Depreciar `producoes_destaque`:** Redirecionar `/api/cooperacao/{rede_id}/producoes-destaque` para consultar `producoes_intelectuais` onde `is_destaque_impacto = True`.
12. **Implementar Projeção Automática D5 (`IN`) → D4:** Na listagem de `presencas_estrangeiros`, consolidar automaticamente via `UNION` ou projeção virtual os registros de `bolsas_mobilidade` com `tipo_fluxo = 'IN'`, marcando `is_mobilidade_formal = True`.
13. **Criar Endpoints Agregados de Dashboard por Dimensão (D1–D7) e Regra 80%:** Disponibilizar endpoints analíticos pré-agregados no backend (a exemplo de `/api/producoes/{rede}/resumo-painel`) para que os gráficos de evolução anual, redução de assimetrias entre as 6 IES e cumprimento de metas (≥ 80% no 2º e 5º ano) operem 100% sobre consultas SQL indexadas.