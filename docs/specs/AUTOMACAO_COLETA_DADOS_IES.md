# Automação da Coleta de Dados por IES (Ingestão Ampla da Universidade)

Levantamento técnico baseado em **inspeção direta e testes reais das APIs/portais** para definir exatamente **quais dados podem ser automatizados no QAleph Global** (para toda a universidade, com vínculo posterior aos PPGs da rede cadastrada via `tema_ppg`) antes de desenhar o **Questionário Semestral aos PPGs**.

---

## 1. Arquitetura: Convivência dos 3 Caminhos e Ingestão Ampla por IES

### 1.1 Os 3 caminhos convivendo juntos no mesmo banco de dados
A plataforma opera com **três canais paralelos e permanentes** que convergem para as **mesmas tabelas de domínio do PostgreSQL** (`acordos_cooperacao`, `cotutelas_dupla_titulacao`, `bancas_internacionais`, `disciplinas_ioc`, `iniciativas_ioc`, `eventos_iah`, `acolhimento_iah`, `beneficiarios`, `bolsas_cotas`, `producoes_intelectuais`, `propriedade_intelectual`, `parceiros_nao_academicos`, `comunicacao_ppgs`, `plano_acao` e cofre `arquivos`):

1. **Caminho 1 — Coletores Automatizados (`app/tasks/coletores/*.py`):**
   - Varrem bases externas (Sucupira/Observatório, Dados Abertos CAPES, OpenAlex, DOU, Periódicos CAPES) para **toda a universidade**.
   - Estadiam primeiro em `ingestao_institucional` e promovem/atualizam registros oficiais inequívocos (ex.: extratos DOU em `acordos_cooperacao`, catálogo em `comunicacao_ppgs`, `ror_id`/`openalex_id` em `diagnostico_ies`), ou ficam disponíveis para confirmação/promoção sem redigitação.
2. **Caminho 2 — Formulário Direto na Plataforma (usuários autenticados):**
   - Coordenadores de Tema, Comitê Gestor e Representantes de PPG logados cadastram, editam, anexam PDFs, validam pendências vindas dos coletores (`ingestao_institucional` → tabela final) e revisam dados vindos por e-mail diretamente nas mesmas telas e endpoints (`/api/{rede}/...`).
3. **Caminho 3 — Formulários Enviados por E-mail (coleta semestral com os PPGs):**
   - Disparados periodicamente aos e-mails focais dos PPGs (`comunicacao_ppgs`/coordenação/secretaria) com link/formulário dedicado (sem obrigar que cada secretaria ou coordenador de PPG tenha conta prévia para responder).
   - Ao serem respondidos, gravam **nas mesmas tabelas finais de domínio e em `arquivos`**, mantendo histórico de submissão e pré-carregando itens já trazidos pelos coletores ou cadastrados na plataforma para evitar retrabalho.

### 1.2 Regras de convivência e não-conflito entre os 3 caminhos
- **Mesmo repositório, sem silos:** o painel, o cálculo de indicadores (`dimensao_indicador`) e as prestações de contas à CAPES leem exclusivamente as tabelas finais de domínio — independentemente de o registro ter chegado por coletor, por formulário na plataforma ou por formulário de e-mail.
- **Preservação da intervenção humana (precedência):** reexecuções dos coletores automatizados **nunca sobrescrevem** edições, vínculos de `tema_id`, marcações `promovido`/`descartado`, créditos CAPES Código 001 ou anexos PDF enviados pelo formulário na plataforma ou pelo formulário de e-mail.
- **Deduplicação e conciliação na gravação:**
  - `acordos_cooperacao`: chave única `(rede_id, instituicao_id, fonte_externa_id)` + conciliação por parceiro/processo/vigência.
  - `producoes_intelectuais`: conciliação por `doi` normalizado + `rede_id` + `instituicao_id` (complementando créditos CAPES, `tema_id` e PDF quando o artigo já entrou via OpenAlex/Sucupira).
  - `comunicacao_ppgs`: upsert por `codigo_sucupira`, mantendo URLs/idiomas e e-mails focais editados manualmente.
  - `ingestao_institucional`: upsert por `(rede_id, ies, fonte, categoria, chave_externa)` preservando `status_triagem IN ('promovido', 'descartado')` e `tema_id`.
- **Pré-preenchimento cruzado:** quando o formulário na plataforma ou o formulário enviado por e-mail é aberto para um PPG, ele já exibe o que os coletores (Caminho 1) ou cadastros prévios na plataforma (Caminho 2) encontraram para aquele PPG/IES no período, cabendo ao respondente apenas **confirmar/complementar** (ex.: confirmar Código 001, marcar Tema da rede e anexar o comprovante).

### 1.3 Ingestão Ampla por IES sem Contaminar os Relatórios CAPES

Conforme definido para o QAleph, os coletores operam em **ingestão ampla por IES** (capturando toda a universidade), gravando os registros na tabela de estadiamento **`ingestao_institucional`** (`app/models/plataforma.py`), com chave única idempotente `(rede_id, ies, fonte, categoria, chave_externa)`:

1. **`pertence_rede` e `tema_id` automáticos:** se o `codigo_ppg` do registro constar em `tema_ppg` para **1 único Tema**, o registro já entra classificado como `status_triagem = 'auto_rede'` com `tema_id` preenchido; se constar em **2+ Temas**, entra como `'pendente_triagem'`; se for de um PPG fora da rede, entra como `'geral_ies'` (visível em painel diagnóstico da IES, **sem contaminar** cotas e cálculos oficiais da rede).
2. **Enriquecimento direto seguro:** identificadores oficiais (`diagnostico_ies.ror_id`, `diagnostico_ies.openalex_id`), o catálogo completo de PPGs (`comunicacao_ppgs`) e extratos oficiais do DOU (`acordos_cooperacao` via `cooperacao_dou.py`) continuam sendo atualizados diretamente sem duplicidade.

---

## 2. Capacidade Real de Automação por Fonte (Verificada em API/Portal)

### 2.1 Plataforma Sucupira / Observatório CAPES (`apigw-proxy.capes.gov.br/observatorio`)
- **Status técnico:** **API REST JSON pública (`HTTP 200`, OpenAPI 3.0 em `/observatorio/v3/api-docs`, sem autenticação).**
- **Endpoints ativos testados:**
  - `GET /data/observatorio/ies?query=sigla:(SIGLA)` → `idIes`, `sigla`, `nome`, `uf`, `municipio`, `regiao`, `organizacaoAcademica`, `categoriaAdministrativa`, `identificadores` (`isni`, `rorid`).
  - `GET /data/observatorio/ppg?query=siglaIes:(SIGLA)` → todos os PPGs da IES (`codigo` Sucupira, `nome`, `grau`, `conceito`, `situacao`, `modalidade`, `programaEmRede`, `nomeAreaAvaliacao`, `nomeAreaConhecimento`, `nomeGrandeAreaConhecimento`).
  - `GET /data/observatorio/producao?query=siglaIes:(SIGLA)` → produções cadastradas (`id`, `nomeProducao`, `anoBase`, `dataPublicacao`, `nomeTipoProducao`, `nomeSubTipoProducao`, `autores`, `nomePrograma`).
- **Limitação observada:** `/data/observatorio/curso`, `docente`, `discente` e `indicadores` retornam `404` nesse gateway (os detalhamentos nominais vêm do CKAN de Dados Abertos).
- **Coletor:** [`app/tasks/coletores/sucupira_observatorio.py`](../../app/tasks/coletores/sucupira_observatorio.py)

### 2.2 Portal de Dados Abertos da CAPES — CKAN (`dadosabertos.capes.gov.br/api/3/action/`)
- **Status técnico:** **API CKAN pública (`package_show`, `datastore_search`, `datastore_search_sql`, `HTTP 200`), com `datastore_active = True` na maioria dos CSVs — permite consultar filtrando direto pela sigla da IES sem baixar arquivos inteiros.**
- **Conjuntos verificados (séries mais recentes 2021–2025):**

| Conjunto CKAN (`slug`) | Principais campos automatizáveis | Dimensão / Uso no QAleph |
|---|---|---|
| `2021-a-2024-programas-da-pos-graduacao-stricto-sensu-no-brasil` | `CD_PROGRAMA_IES`, `NM_PROGRAMA_IES`, `NM_PROGRAMA_IDIOMA`, `IN_REDE`, `SG_ENTIDADE_ENSINO_REDE`, `CD_CONCEITO_PROGRAMA`, `NM_AREA_AVALIACAO`, `DS_SITUACAO_PROGRAMA` | Estrutura de PPGs da IES inteira (`comunicacao_ppgs`) + cursos em rede |
| `2021-a-2024-docentes-da-pos-graduacao-stricto-sensu-no-brasil` | `NM_DOCENTE`, `ID_PESSOA`, `DS_CATEGORIA_DOCENTE` (`VISITANTE`/`PERMANENTE`), `DS_TIPO_NACIONALIDADE_DOCENTE`, `NM_PAIS_NACIONALIDADE_DOCENTE`, `NM_PAIS_IES_TITULACAO`, `CD_CAT_BOLSA_PRODUTIVIDADE` | **D4** (docentes visitantes/estrangeiros), **D2** (doutorado no exterior) e perfil docente por PPG |
| `2021-a-2024-discentes-da-pos-graduacao-stricto-sensu-do-brasil` | `NM_DISCENTE`, `DS_TIPO_NACIONALIDADE_DISCENTE`, `NM_PAIS_NACIONALIDADE_DISCENTE`, `DS_GRAU_ACADEMICO_DISCENTE`, `NM_SITUACAO_DISCENTE`, `DT_MATRICULA_DISCENTE`, `NM_TESE_DISSERTACAO` | **D4 / D5** (discentes estrangeiros matriculados/titulados na IES) |
| `2017-a-2025-bolsistas-dos-programas-da-diretoria-de-relacoes-internacionais-dri` | `NM_BENEFICIARIO`, `ID_PROCESSO`, `NM_NIVEL`, `AN_INICIO`/`ME_INICIO`, `AN_FIM`/`ME_FIM`, `NM_IES_ORIGEM_PRINCIPAL_DA`, `NM_IES_ESTUDO_PRINCIPAL_DA`, `NM_PAIS_IES_ESTUDO`, `NM_PROGRAMA` (PrInt, PDSE, etc.), `CD_MOEDA`, `VL_BOLSA`, `VL_AUX_DESLOCAMENTO`, `VL_SEGURO_SAUDE` | **D5** (Linha de base 2017–2024 e histórico CAPES/DRI até 2025) |
| `2023-a-2025-projetos-de-cooperacao-internacional-pesquisa-scba` | `NM_BENEFICIARIO`, `AN_CONCESSAO`, `DT_INICIO_CONCESSAO`, `DT_TERMINO_CONCESSAO`, `SG_PROGRAMA_FOMENTO`, `SG_IES_CAPES`, `CD_PPG`, `NM_PPG`, `VL_CONCEDIDO`, `VL_PAGO` | **D2** (projetos internacionais financiados CAPES/SCBA) |
| `2021-a-2024-financiadores-de-projetos-dos-programas-de-pos-graduacao-stricto-sensu-no-brasil` | `ID_PROJETO`, `CD_PROGRAMA_IES`, `NM_FINANCIADOR`, `NM_NATUREZA_FINANCIAMENTO`, `SG_PROGRAMA_FOMENTO`, `IN_FINANCIADOR_ESTRANGEIRO`, `NM_PAIS_FINANCIADOR` | **D2 / D7** (financiadores estrangeiros e não acadêmicos de projetos) |
| `2021-a-2024-detalhes-da-producao-intelectual-tecnica-de-programas-de-pos-graduacao-stricto-sensu` | `IN_REGISTRO_DEPOSITO`, `DS_CODIGO_REGISTRO`, `DS_ESTAGIO_TECNOLOGIA`, `IN_TRANSF_TEC_CONHECIMENTO`, `DS_SETOR_SOCIAL_IMPACTO`, `DS_IMPACTO_NIVEL`, `NM_PAIS`, `DS_IDIOMA` | **D6 / D7** (patentes, softwares, transferência de tecnologia e impacto social) |
| `2021-a-2024-detalhes-da-producao-intelectual-bibliografica-de-programas-de-pos-graduacao` | `NM_TITULO`, `DS_ISBN_ISSN`, `DS_URL` (inclui DOIs), `NM_PAIS`, `DS_IDIOMA`, `DS_EVENTO` | **D6** (produção bibliográfica detalhada por PPG) |
| `2021-a-2024-catalogo-de-teses-e-dissertacoes-brasil` | Título, autor, orientador, PPG, idioma, resumo, `DS_URL_TEXTO_COMPLETO` | **D6** (teses/dissertações e vínculo com produção) |

- **Limitação crítica:** os microdados da Coleta Sucupira têm **defasagem anual** (dados do ano-calendário `N` só são consolidados e publicados em `N+1`).
- **Coletor:** [`app/tasks/coletores/capes_dados_abertos.py`](../../app/tasks/coletores/capes_dados_abertos.py)

### 2.3 OpenAlex (`https://api.openalex.org`)
- **Status técnico:** **API REST aberta (`HTTP 200`, sem chave paga, `polite pool` com `mailto:`).**
- **O que automatiza para a IES inteira (filtrando por `institutions.id:{openalex_id}` ou ROR):**
  - **Produções científicas recentes (inclusive 2026 em tempo quase real!):** `doi`, `title`, `publication_year`, `publication_date`, `type`, `language`, `cited_by_count`.
  - **Veículo e Acesso Aberto:** `primary_location.source` (`display_name`, `issn_l`, `country_code`, `is_oa`), `open_access.oa_status` (cruzado com `producao_acesso_aberto.py` via Unpaywall/DOAJ).
  - **Coautoria internacional automática:** `countries_distinct_count`, lista de países e instituições parceiras (`authorships[].institutions[].ror` + `country_code`) → alimenta **D6** e sugere parceiros potenciais para acordos **D2**.
  - **Fomento e ODS:** `awards` / `funders` (sinaliza automaticamente quando a obra declara fomento da CAPES, CNPq, FAPs ou agências estrangeiras) e `sustainable_development_goals` (ODS).
- **Limitação:** não traz vínculo nativo com `CD_PROGRAMA_IES` (PPG) e nem sempre contém a menção exata *"Código 001"* no texto completo quando fechado.
- **Coletores:** [`app/tasks/coletores/openalex_ies.py`](../../app/tasks/coletores/openalex_ies.py) (ingestão ampla por IES — complementa `producao_openalex.py` e `producao_veiculo_openalex.py`).

### 2.4 Diário Oficial da União — DOU (`inlabs.in.gov.br` / XML Seções 2 e 3)
- **Status técnico:**
  - O parser completo da **Seção 3 (Extratos de Convênios, Acordos, MoUs e Termos de Cooperação)** já existe em [`cooperacao_dou.py`](../../app/tasks/coletores/cooperacao_dou.py) e grava em `acordos_cooperacao` com deduplicação por `fonte_externa_id`.
  - Na sondagem ao vivo, tanto `inlabs.in.gov.br/logar.php` quanto `www.in.gov.br/acesso-a-informacao/dados-abertos/base-de-dados` aplicam **WAF/anti-bot** para requisições HTTP genéricas sem sessão autorizada; por isso, o novo coletor automatiza o login/download INLABS (`INLABS_EMAIL` + `INLABS_SENHA` ou `--url-zip`) **com fallback explícito para diretório/ZIP local (`--entrada`)**.
- **O que automatiza para a IES inteira:**
  - **Seção 3 (`cooperacao_dou.py`):** Extratos de Acordos Internacionais, Convênios, Protocolos de Intenções e Parcerias Multissetoriais (**D2** e **D7**).
  - **Seção 2 (`dou_inlabs.py`):** **Portarias e Despachos de Afastamento do País** de docentes/técnicos da IES (nome, país/evento de destino, período início/fim) → alimenta **D5 (Mobilidade OUT sem bolsa CAPES / institucional)**.
- **Limitação:** acordos assinados que não passam por publicação de extrato no DOU (ex.: acordos estaduais/privados sem repasse ou cartas internas) e acordos de IES estaduais/privadas publicados em Diário Oficial Estadual (ex.: DOE-SP/GO/RS) não aparecem no DOU federal.
- **Coletor:** [`app/tasks/coletores/dou_inlabs.py`](../../app/tasks/coletores/dou_inlabs.py)

### 2.5 Portal de Periódicos CAPES (`periodicos.capes.gov.br`)
- **Status técnico (verificado ao vivo):**
  - O **buscador integrado (`buscador.html`) retorna `HTTP 403`** fora de sessão CAFe/OAuth (`sso.capes.gov.br`) e **não expõe API pública JSON/XML** para busca bibliográfica de artigos.
  - As páginas públicas **`/index.php/acervo/lista-a-z-periodicos.html`** (`HTTP 200`, 605 KB) e **`/index.php/acervo/lista-a-z-bases.html`** (`HTTP 200`, 362 KB) são acessíveis e permitem raspar o **catálogo público de títulos e bases do Portal** (ex.: confirmar se um periódico/base integra o acervo CAPES).
- **Alternativa automatizada adotada:** para metadados bibliométricos de periódicos (ISSN, país do veículo, editora, acesso aberto), o sistema utiliza **OpenAlex `/sources/issn:{issn}` + DOAJ/Unpaywall** (`producao_veiculo_openalex.py` / `producao_acesso_aberto.py`), complementado pelo scraper do catálogo A–Z do Portal de Periódicos.
- **Coletor:** [`app/tasks/coletores/periodicos_capes.py`](../../app/tasks/coletores/periodicos_capes.py)

---

## 3. Matriz Consolidada: O que Automatizamos vs. O que Fica para o Questionário Semestral

| Dimensão | Automatizado (100% ou pré-preenchido) | Fonte / Coletor | O que permanece no Questionário Semestral aos PPGs |
|---|---|---|---|
| **Estrutura / PPGs** | Lista de PPGs da IES, nota, área, situação, idioma da página | `sucupira_observatorio.py`, `capes_dados_abertos.py` (`programas`), `ppgs_urls.py`, `ppgs_traducao.py` | Apenas confirmação do ponto focal (e-mail coord./secretaria) e eventual link de página não descoberto |
| **D2 — Cooperação** | Acordos publicados no DOU (`Seção 3`), projetos CAPES/SCBA, financiadores estrangeiros em projetos, doutorados no exterior (docentes), coautorias institucionais (OpenAlex/ROR) | `dou_inlabs.py`, `cooperacao_dou.py`, `capes_dados_abertos.py` (`projetos_scba`, `financiadores`, `docentes`), `openalex_ies.py`, `instituicoes_ror.py` | Acordos/MoUs recém-assinados sem extrato no DOU (+ PDF), **cotutelas/duplas titulações em andamento** (+ termo), **bancas com membro estrangeiro** (+ ata) e eventos no exterior recentes |
| **D3 — IoC** | Páginas dos PPGs em outro idioma (`comunicacao_ppgs`) | `ppgs_urls.py`, `ppgs_traducao.py` | **Disciplinas em língua estrangeira no semestre**, módulos **COIL**, cursos/ações **PLE/PLA** (+ ementa PDF) — não existem em base aberta CAPES |
| **D4 — IaH** | Docentes visitantes/estrangeiros e discentes estrangeiros consolidados até ano anterior (`docentes`, `discentes`) | `capes_dados_abertos.py` (`docentes`, `discentes`) | **Eventos internacionais no campus no semestre** (público total/estrangeiro + presença PDF), ações de **acolhimento** e visitantes estrangeiros do semestre corrente |
| **D5 — Mobilidade** | Bolsas CAPES/DRI (histórico 2017–2025) + Portarias de afastamento do país no DOU (`Seção 2`) + bolsas já lançadas na plataforma | `capes_dados_abertos.py` (`bolsas_dri`), `dou_inlabs.py` (`Seção 2`) | **Mobilidades IN/OUT financiadas por FAPs, CNPq, IES ou exterior no semestre** sem registro no DOU/CAPES |
| **D6 — Produção & PI** | Artigos da IES no OpenAlex (tempo real), país do veículo, acesso aberto, coautoria internacional, histórico Sucupira + patentes/registros em produção técnica (até `N-1`) | `openalex_ies.py`, `producao_openalex.py`, `producao_veiculo_openalex.py`, `producao_acesso_aberto.py`, `sucupira_observatorio.py`, `capes_dados_abertos.py` (`producao_tecnica/bibliografica`, `teses`), `periodicos_capes.py` | **Vínculo ao Tema da rede**, **confirmação do Crédito CAPES Código 001**, indicação de **amostra/destaques de impacto** e **PI recente do semestre** (+ comprovante) |
| **D7 — Setor Não Acadêmico** | Financiadores externos/não acadêmicos e transferência de tecnologia na Sucupira (`N-1`) + extratos DOU multissetoriais | `capes_dados_abertos.py` (`financiadores`, `producao_tecnica`), `dou_inlabs.py` | **Novas parcerias e entregas não acadêmicas do semestre** (+ comprovante) |
| **Plano de Ação** | Cruzamento de indicadores calculáveis (`dimensoes_calcular.py`) | `dimensoes_calcular.py` | **Atualização das metas das Ações** sob responsabilidade do PPG/responsável + evidências PDF |

---

## 4. Como Executar os Novos Coletores

Todos os scripts aceitam `--rede <id_rede>`, `--ies <SIGLA>`, `--dry-run` e `--limite N`:

```bash
# 1. Sucupira / Observatório CAPES (IES + todos os PPGs + produções)
python -m app.tasks.coletores.sucupira_observatorio --rede <id_rede> --dry-run

# 2. Dados Abertos CAPES CKAN (programas, docentes, discentes, bolsas_dri, projetos_scba, financiadores, producao_tecnica, producao_bibliografica, teses)
python -m app.tasks.coletores.capes_dados_abertos --rede <id_rede> --modulos programas,docentes,discentes,bolsas_dri --dry-run

# 3. OpenAlex por IES inteira (artigos, coautorias internacionais, fomento, ODS)
python -m app.tasks.coletores.openalex_ies --rede <id_rede> --ano-inicio 2024 --dry-run

# 4. DOU (Seção 3 Acordos + Seção 2 Afastamentos do País) via INLABS ou diretório local XML/ZIP
python -m app.tasks.coletores.dou_inlabs --rede <id_rede> --entrada ./dados_dou --dry-run

# 5. Portal de Periódicos CAPES (catálogo público A-Z de periódicos e bases)
python -m app.tasks.coletores.periodicos_capes --rede <id_rede> --dry-run

# 6. Monitoramento de divulgação do CAPES Global nas páginas cadastradas dos PPGs (a cada 3 dias no worker)
python -m app.tasks.coletores.ppgs_divulgacao --rede <id_rede> --dry-run
```

## 5. Contêiner Dedicado de Coletores (`qaleph_coletores`)

- O serviço `coletores` em [`docker-compose.yml`](../../docker-compose.yml) executa `python -m app.tasks.worker` separado do servidor FastAPI (`qaleph_app`, onde `ENABLE_SCHEDULER=false`).
- O worker agenda os ciclos várias vezes ao dia (`COLETA_HORARIOS_UTC`, padrão `5,11,17,23` UTC), agenda `ppgs_divulgacao` a cada 3 dias (`day="*/3"`) e consome continuamente a fila PostgreSQL `fila_coletores` (disparada ao cadastrar nova IES em `diagnostico_ies` ou via `POST /api/coletores/executar`).
