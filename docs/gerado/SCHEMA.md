# Dicionário de Dados e Esquema Relacional
Retrato integral do modelo de dados vigente no **PostgreSQL 17** do sistema CGT (schema gerenciado por Alembic em revisão `31864c5e60b6`), cobrindo **92 tabelas** (**1556 colunas**), **12 views**, **203 constraints `CHECK`** (em 54 tabelas), **32 enums canônicos** e **38 esquemas de formulário** do frontend.

---
## Visão Geral e Organização no PostgreSQL
- **Isolamento multi-tenant (`rede_id`)**: a maioria das tabelas de domínio carrega `rede_id` (muitas com FK para `painel_config.rede_id`). O isolamento entre redes e por escopo de IES/tema é aplicado na camada FastAPI por `app/core/security.py` (`verificar_pertencimento_rede`, `exigir_membro_da_rede`, `exigir_escopo_ies`, `resolver_contexto_acesso`).
- **Chaves primárias**: tabelas de domínio usam majoritariamente `uuid` (`gen_random_uuid()`), enquanto configurações por rede (`painel_config`, `diagnostico_swot`, `plano_governanca`, `diagnostico_mobilidade`, `rede_parametros_orcamentarios`) ou chaves compostas naturais (`diagnostico_ies` por `(ies, rede_id)`, `cambio_cotacoes` por `(data, moeda)`, `coletor_execucoes` por `(rede_id, nome)`, `config_coleta_ies` por `(rede_id, ies)`, `comparativo_producao_bases` por `(rede_id, ies)`, `diagnostico_bloco_status` por `(rede_id, codigo)`, `catalogo_contrapartida_obrigatoria` por `(rede_id, codigo)`) usam chaves textuais/compostas.
- **Privacidade e CPF (`beneficiarios`, `membros_rede`)**: `colecoes_relacionais.py` calcula `cpf_hash` via HMAC-SHA256 (`gerar_hash_cpf`) e grava `beneficiarios.cpf = None`, evitando armazenamento de CPF em claro nas operações padrão da API.
- **Reconciliação Banco × Modelos SQLAlchemy (`app/models/`)**:
  - **Tabelas existentes no PostgreSQL sem classe `Base` declarativa em `app/models/`** (acessadas via SQL nativo em routers, serviços ou views): `alembic_version`, `ppg_rede`, `prestacao_contas_gestor`, `redes`, `repasse_parcelas`.
  - **Classe ORM sem tabela física correspondente**: `DimensaoBaseline` em `app/models/indicadores.py` aponta para `dimensao_baseline`, que não existe no banco atual; as rotas de `/api/indicadores/{rede}/baselines` e as views analíticas operam sobre `dimensao_baseline_item`.
  - **Aliases ORM sobre a mesma tabela física**: `Comite`/`ComiteRede` (`comites`), `Marco`/`MarcoGovernanca` (`marcos_governanca`), `Parceria`/`AcordoCooperacao` (`acordos_cooperacao`), `Cotutela`/`CotutelaDuplaTitulacao` (`cotutelas_dupla_titulacao`), `ProjetoCooperacao`/`ProjetoCooperacaoAcademica` (`projetos_cooperacao_academica`), `Bolsa`/`BolsaMobilidade` (`bolsas_mobilidade`), `Missao`/`MissaoTrabalho` (`missoes_trabalho`), `ParceiroNaoAcademico`/`ParceriaNaoAcademica` (`parceiros_nao_academicos`), `ProducaoImpacto`/`ProducaoImpactoSociedade` (`producoes_impacto_sociedade`).

---
## Mapeamento Coleções Lógicas → Rotas API → Tabelas PostgreSQL
O frontend (`public/assets/js/core/db.js`) expõe nomes de coleções lógicas que são traduzidos para o router genérico `app/routers/colecoes_relacionais.py` (`/api/{rede}/{colecao}`) ou para os routers especializados por domínio.

### Coleções atendidas por `/api/{rede}/{colecao}` (`colecoes_relacionais.py`)
| Coleção (`MODELOS_RELACIONAIS`) | Tabela PostgreSQL | Regra de Acesso / Comportamento Especial |
|---|---|---|
| `riscos` | `riscos` | Escrita: `comite_administrativo`, `comite_gestor` (`COLECOES_GESTAO_ESCRITA`) |
| `reunioes` | `reunioes` | Escrita: `comite_administrativo`, `comite_gestor` |
| `termos` | `termos` | Escrita: `comite_administrativo`, `comite_gestor` |
| `despesas` | `despesas` | Leitura e exclusão neste router; `POST`/`PUT` retornam **410** (usar `/api/orcamento/{rede}/registrar-despesa`); `dados_extras` achatado na resposta |
| `repasses` | `repasses` | Escrita: `comite_administrativo`, `comite_gestor`; leitura bloqueada para `beneficiario` e `responsavel_plano_acao` |
| `comunicacao_ppgs` | `comunicacao_ppgs` | Escrita operacional por IES (`COLECOES_OPERACIONAL_IES`: admin, gestor, `coord_tema`, `representante_programa`) |
| `acolhimento_iah` | `acolhimento_iah` | Escrita operacional por IES (`COLECOES_OPERACIONAL_IES`) |
| `propriedade_intelectual` | `propriedade_intelectual` | Escrita operacional por IES (`COLECOES_OPERACIONAL_IES`) |
| `documentos` | `documentos` | Escrita operacional por IES (`COLECOES_OPERACIONAL_IES`) |
| `editais_internos` | `editais_internos` | Escrita operacional por IES (`COLECOES_OPERACIONAL_IES`) |
| `bolsas_cotas` | `bolsas_cotas` | Escrita: `comite_administrativo`, `comite_gestor` |
| `beneficiarios` | `beneficiarios` | Escrita: `comite_administrativo`, `comite_gestor`; leitura bloqueada para `beneficiario` e `responsavel_plano_acao`; calcula `cpf_hash` e zera `cpf` |
| `diagnostico_swot` | `diagnostico_swot` | Singleton por rede (`DOC_UNICO_POR_REDE = {"diagnostico_swot": "rede"}`); escrita: gestão |
| `pedidos` | `pedidos` | Pertencimento obrigatório; criação/edição até `beneficiario` e `responsavel_plano_acao` (custeio em Manutenção/Missões no saldo do seu Projeto + prestação de contas); `dados_extras` achatado na resposta |
| `chamados` | `chamados` | Criação por usuário autenticado (`rede_id = '__global__'`); leitura e alteração restritas à `plataforma` (`COLECOES_SO_PLATAFORMA`); `dados_extras` achatado |
| `solicitacoes_comite_gestor` | `solicitacoes_comite_gestor` | `POST` público (indicação sem login); leitura/aprovação restrita a `comite_administrativo` e `comite_gestor` |

### Coleções mapeadas em `db.js` para routers de domínio
| Alias em `db.js` | Endpoint de Destino | Tabela(s) Principal(is) |
|---|---|---|
| `painel/config` (`carregarDoc`) | `/api/configuracoes/{rede}` | `painel_config` |
| `diagnostico` | `/api/diagnostico/{rede}` | `diagnostico_ies`, `ppg_rede`, `diagnostico_bloco_status` |
| `governanca_ies` | `/api/diagnostico/{rede}/governanca` | `governanca_ies` |
| `temas` | `/api/planejamento/{rede}/temas` | `tema` |
| `tema_ppg` | `/api/rede/{rede}/tema_ppgs` | `tema_ppg` |
| `planos` | `/api/planejamento/{rede}/planos` | `plano_acao` |
| `projetos` | `/api/planejamento/{rede}/projetos` | `projeto` |
| `plano_acao_pei` | `/api/planejamento/{rede}/pei` | `plano_acao_pei` |
| `orcamento` | `/api/orcamento/{rede}` | `orcamento`, `orcamento_envelopes`, `orcamento_envelope_linhas`, `rede_parametros_orcamentarios` |
| `contrapartidas` | `/api/orcamento/{rede}/contrapartidas` | `contrapartidas`, `catalogo_contrapartida_obrigatoria` |
| `faps` | `/api/orcamento/{rede}/faps` | `faps` |
| `dimensoes` | `/api/indicadores/{rede}` | `dimensao_indicador` |
| `dimensoes_baseline` | `/api/indicadores/{rede}/baselines` | `dimensao_baseline_item` |
| `convenios` | `/api/cooperacao/{rede}/acordos` | `acordos_cooperacao` |
| `projetos_cooperacao` / `projetos_cooperacao_academica` | `/api/cooperacao/{rede}/projetos-cooperacao` | `projetos_cooperacao_academica` |
| `redes_internacionais` | `/api/cooperacao/{rede}/redes-internacionais` | `redes_internacionais` |
| `visibilidade_internacional` | `/api/cooperacao/{rede}/visibilidade-internacional` | `visibilidade_internacional` |
| `bancas_internacionais` | `/api/cooperacao/{rede}/bancas` | `bancas_internacionais` |
| `cotutelas` / `cotutelas_dupla_titulacao` | `/api/cooperacao/{rede}/cotutelas` | `cotutelas_dupla_titulacao` |
| `compartilhamento_infraestrutura` | `/api/governanca/{rede}/compartilhamentos` | `compartilhamento_infraestrutura` |
| `comunicacao` | `/api/governanca/{rede}/comunicacao` | `acoes_comunicacao` |
| `marcos_governanca` | `/api/governanca/{rede}/marcos` | `marcos_governanca` |
| `plano_governanca_rede` / `governanca` | `/api/governanca/{rede}/plano` | `plano_governanca`, `comites`, `membros_comite` |
| `curriculo_internacional` | agrega `/api/curriculo/{rede}/disciplinas`, `/iniciativas`, `/api/casa/{rede}/eventos`, `/acolhimento` | `disciplinas_ioc`, `iniciativas_ioc`, `eventos_iah`, `acolhimento_iah` |
| `presencas_internacionais` | `/api/casa/{rede}/estrangeiros` | `presencas_estrangeiros` |
| `eventos_iah` | `/api/casa/{rede}/eventos` | `eventos_iah` |
| `diagnostico_mobilidade` | `/api/mobilidade/{rede}/diagnostico` | `diagnostico_mobilidade` |
| `bolsas` / `mobilidade` / `afastamentos` | `/api/mobilidade/{rede}/bolsas` | `bolsas_mobilidade`, `bolsa_periodos`, `bolsa_anexos` (view `bolsas`) |
| `missoes` (`missoes_trabalho`) | `/api/mobilidade/{rede}/missoes` | `missoes_trabalho` |
| `producao_cientifica` | `/api/producoes/{rede}` | `producoes_intelectuais` (e `producoes_cientificas`) |
| `producoes_destaque` | `/api/producoes/{rede}?is_destaque_impacto=true` | `producoes_intelectuais` |
| `setor_nao_academico` / `parceiros_nao_academicos` | `/api/impacto/{rede}/parceiros` | `parceiros_nao_academicos` |
| `producoes_impacto` / `producoes_impacto_sociedade` | `/api/impacto/{rede}/producoes` | `producoes_impacto_sociedade` |
| `relatorios` | `/api/relatorios/{rede}` | `relatorios_prestacao_contas` |
| `membros` | `/api/membros/{rede}` | `membros_rede`, `usuarios`, `vinculos_parentesco` (view `view_membros_usuarios`) |

---
## Principais Cruzamentos Entre Entidades
- **Núcleo da rede**: `redes.id` / `painel_config.rede_id` ← referenciados por quase todas as tabelas de rede via `rede_id`.
- **Identidade e acesso**: `usuarios` (`google_id`, `email`) + `membros_rede` (`rede_id`, `email`, `papel`, `ies_origem`, `tema_id`, `projeto_id`, `ativo`, `status`), unificados na view `view_membros_usuarios`.
- **Pessoa e mobilidade**: `beneficiarios.id` ← referenciado por `bolsas_mobilidade.beneficiario_id`, `missoes_trabalho.beneficiario_id`, `bancas_internacionais.beneficiario_id`, `cotutelas_dupla_titulacao.beneficiario_id`, `pedidos.beneficiario_id` e `termos.beneficiario_id`.
- **Fracionamento e anexos de bolsa**: `bolsas_mobilidade.id` ← `bolsa_periodos.bolsa_id` e `bolsa_anexos.bolsa_id`; `bolsas_mobilidade.bolsa_origem_id` para prorrogação/continuidade e `acordo_id` → `acordos_cooperacao.id`, `edital_interno_id` → `editais_internos.id`.
- **Estrutura temática e planejamento**: `tema` (`id`, `(rede_id, nome)`) ← `tema_ppg.tema_id`, `plano_acao.tema_id`, `projeto.tema_id` (e `projeto.plano_id` → `plano_acao.id`), `dimensao_indicador.plano_acao_id`, `orcamento.tema_id`.
- **Orçamento, repasses e despesas**: `orcamento_envelopes.id` → `orcamento_envelope_linhas.envelope_id`; `orcamento.id` ← `despesas.orcamento_id`; `repasses.id` ← `repasse_parcelas.repasse_id`, `despesas.repasse_id` e `devolucoes.repasse_id`; `despesas.id` ← `despesa_vedacao_checklist.despesa_id` (`vedacao_codigo` → `catalogo_vedacao.codigo`).
- **Anexos centralizados**: tabelas de negócio referenciam `arquivos.id` via colunas `arquivo_id` (ou campos específicos como `ata_arquivo_id`, `comprovante_arquivo_id`, `termo_arquivo_id`, `edital_arquivo_id`, `procuracao_arquivo_id`, `carta_anuencia_*_arquivo_id`, `resultado_final_arquivo_id`).
- **Auditoria e LGPD**: `auditoria_acesso_dados` registra leituras, exportações e downloads em rotas sensíveis (`AuditoriaAcessoDadosMiddleware`); `auditoria_mutacao` registra `INSERT`/`UPDATE`/`DELETE` via listener SQLAlchemy `before_flush` (`app/db/session.py`). Ambas possuem coluna `papel`, aceitam `registro_id` string/UUID e contam com triggers PostgreSQL de imutabilidade bloqueando `UPDATE`/`DELETE`.

---
## Gerenciamento de Uploads (`arquivos`)
Os binários de anexos nunca são armazenados dentro do PostgreSQL.

1. **Armazenamento físico (`UPLOAD_DIR`)**: gravado no diretório configurado em `UPLOAD_DIR` (padrão `/app/uploads` no container) com nome `UUIDv4` + extensão segura.
2. **Tabela `arquivos` (`app/models/arquivo.py`)**: 7 colunas (`id`, `nome_original`, `caminho_relativo` [UNIQUE], `mime_type`, `tamanho_bytes`, `data_upload`, `rede_id` [FK → `painel_config.rede_id` `ON DELETE SET NULL`]).
3. **Endpoints em `app/routers/uploads.py`**:
   - `POST /api/upload`: recebe `multipart/form-data` (`file`, `rede`, `categoria` opcional), valida pertencimento à rede, grava em disco e registra metadados na tabela `arquivos`.
   - `GET /api/files/{id}`: valida acesso e entrega o arquivo via `FileResponse` (`download=true` força `attachment`).
   - Compatibilidade / entrega protegida: `POST /api/uploads/{rede}/{categoria}`, `GET /api/uploads/{rede}/{categoria}/{filename}`, `POST /api/{rede}/upload/{categoria}` e rota interna Nginx `GET /api/uploads-protegido/{rede}/{categoria}/{filename}` (`X-Accel-Redirect` para `/_protected_uploads/`).

---
## Views do PostgreSQL (12 views)

### `bolsas` (64 colunas)
Projeção direta sobre `bolsas_mobilidade` (todas as 64 colunas) usada por consultas analíticas e compatibilidade de nome.
- **Colunas**: `id`, `rede_id`, `instituicao_id`, `beneficiario_id`, `beneficiario_nome`, `modalidade`, `duracao_meses`, `duracao_dias`, `tipo_fluxo`, `pais_destino`, `data_inicio`, `data_fim`, `status`, `valor_mensal`, `tema_id`, `projeto_id`, `origem_registro`, `criado_em`, `atualizado_em`, `ano`, `arquivo_id`, `categoria_beneficiario`, `pais_origem`, `continente`, `is_brics`, `com_acordo`, `acordo_id`, `ppg_id`, `fonte_recurso`, `criado_por`, `atualizado_por`, `edital_interno_id`, `declaracao_ausencia_parentesco`, `valor_mensalidade`, `valor_auxilio_deslocamento`, `valor_auxilio_instalacao`, `valor_seguro_saude`, `valor_adicional_localidade`, `is_cidade_alto_custo`, `moeda`, `taxa_conversao`, `valor_total_concessao`, `qtd_periodos_fracionamento`, `duracao_acumulada_meses`, `bolsa_origem_id`, `data_retorno_brasil`, `intersticio_inicio`, `intersticio_fim`, `declaracao_nao_acumulacao`, `data_suspensao`, `data_retomada`, `motivo_suspensao`, `formato`, `finalidade_capacitacao`, `qtd_dependentes`, `valor_adicional_dependente_mensal`, `valor_adicional_dependente_deslocamento`, `valor_adicional_dependente_instalacao`, `valor_adicional_dependente_seguro`, `data_retorno_previsto`, `situacao_retorno`, `intersticio_adiado_ate`, `janela`, `situacao_selecao`

### `view_membros_usuarios` (14 colunas)
Junção de `usuarios`, `membros_rede` (por `email`) e `redes` (expondo `ies_coordenadora` e `contrato_fim` extraídos de `redes.config`).
- **Colunas**: `usuario_id`, `email`, `nome`, `foto`, `plataforma`, `rede_id`, `rede_nome`, `papel`, `ativo`, `ies_origem`, `tema_id`, `projeto_id`, `ies_coordenadora`, `contrato_fim`

### `vw_analitico_assimetrias_regionais` (11 colunas)
Consolida por IES (`diagnostico_ies`) região geográfica, média de `dimensao_baseline_item` (`BASELINE_LEGADO`), totais de produções, bolsas, acordos, atingimento de metas e delta contra baseline.
- **Colunas**: `rede_id`, `ies`, `papel`, `regiao`, `uf`, `media_baseline_2017_2024`, `total_producoes`, `total_bolsas_mobilidade`, `total_acordos`, `media_atingimento_metas`, `delta_evolucao_baseline`

### `vw_analitico_dimensoes_ies` (8 colunas)
Agrega `dimensao_indicador` e baseline legado por `(rede_id, ies, dim)`, contando indicadores, metas, metas abaixo de 80% e percentual médio de atingimento.
- **Colunas**: `rede_id`, `ies`, `dim`, `total_indicadores`, `indicadores_com_meta`, `indicadores_abaixo_80`, `percentual_medio_atingimento`, `baseline_2017_2024`

### `vw_analitico_execucao_financeira_ies` (12 colunas)
Agrega por `(rede_id, ies)` orçamento aprovado/empenhado/executado, contrapartidas (total e cumpridas) e FAPs (estimado e executado).
- **Colunas**: `rede_id`, `ies`, `papel`, `regiao`, `uf`, `orcamento_aprovado`, `orcamento_empenhado`, `orcamento_executado`, `total_contrapartidas`, `contrapartidas_cumpridas`, `total_fap_estimado`, `total_fap_executado`

### `vw_analitico_temas_estrategicos` (12 colunas)
Consolida por tema estratégico ações do `plano_acao`, progresso médio, orçamento aprovado/executado, produções, destaques, bolsas, acordos e entregas de impacto.
- **Colunas**: `rede_id`, `tema_nome`, `numero`, `total_acoes`, `progresso_medio_acoes`, `orcamento_aprovado`, `orcamento_executado`, `total_producoes`, `total_destaques`, `total_bolsas_mobilidade`, `total_acordos_cooperacao`, `total_entregas_impacto`

### `vw_cobertura_beneficiarios_ies` (11 colunas)
Cruza `bolsas_mobilidade` e `missoes_trabalho` por `(rede_id, instituicao_id, tema_id)` discriminando fluxos IN/OUT e beneficiários distintos.
- **Colunas**: `rede_id`, `instituicao_id`, `tema_id`, `bolsas`, `missoes`, `beneficiarios_distintos`, `bolsas_in`, `bolsas_out`, `missoes_in`, `missoes_out`, `total_acoes`

### `vw_cota_producao_intelectual` (5 colunas)
Conta produções totais (`qtd_amostra`) e em destaque (`qtd_destaques`) em `producoes_intelectuais` por `(rede_id, tema_id, instituicao_id)`.
- **Colunas**: `rede_id`, `tema_id`, `instituicao_id`, `qtd_amostra`, `qtd_destaques`

### `vw_cumprimento_metas_ies` (7 colunas)
Calcula cumprimento de metas por `(rede_id, ies)` aplicando a regra de atingimento >= 80% (`atende_regra_80`).
- **Colunas**: `rede_id`, `ies`, `total_indicadores`, `indicadores_com_meta`, `indicadores_atingidos_80`, `percentual_cumprimento`, `atende_regra_80`

### `vw_cumprimento_metas_marco` (5 colunas)
Agrega cumprimento de metas por `(rede_id, marco_ano_avaliacao)` em `dimensao_indicador`.
- **Colunas**: `rede_id`, `marco_ano_avaliacao`, `metas_estipuladas`, `metas_cumpridas`, `percentual`

### `vw_equidade_ppg_ies` (8 colunas)
Relaciona quantidade de PPGs em `ppg_rede` com orçamento aprovado/executado e valores médios por PPG em cada IES.
- **Colunas**: `rede_id`, `ies`, `papel`, `qtd_ppgs`, `orcamento_aprovado`, `orcamento_executado`, `aprovado_por_ppg`, `executado_por_ppg`

### `vw_uso_cartao_dia_mes` (15 colunas)
Monitora limites diários e mensais de saques, boletos e TED em `despesas` com cartão pesquisador por `(rede_id, repasse_id)`.
- **Colunas**: `rede_id`, `repasse_id`, `data_despesa`, `mes_referencia`, `qtd_saques_dia`, `valor_saques_dia`, `valor_boletos_dia`, `valor_ted_dia`, `valor_saques_mes`, `valor_boletos_mes`, `excede_limite_saques_dia`, `excede_limite_saques_mes`, `excede_limite_boletos_dia`, `excede_limite_boletos_mes`, `excede_limite_ted_dia`

---
## Enums Canônicos da API (32 enums — `GET /api/metadados/enums`)
Definidos em `app/schemas/` e espelhados para o frontend em `public/assets/js/dados/listas.js` via `scripts/gerar_listas_enums.py`.

| Enum (`app/schemas`) | Valores Canônicos |
|---|---|
| `FaseProjetoEnum` | `DIAGNOSTICO_2017_2024`, `EXECUCAO_VIGENCIA` |
| `CategoriaProducaoEnum` | `CIENTIFICA`, `TECNOLOGICA`, `IMPACTO_SOCIEDADE`, `DIVULGACAO` |
| `TipoComiteEnum` | `GESTOR`, `ADMINISTRATIVO` |
| `PapelComiteEnum` | `PRESIDENTE`, `MEMBRO_PRO_REITORIA`, `MEMBRO_RI`, `MEMBRO_EXTERNO`, `COORDENADOR_TEMA`, `REPRESENTANTE_PROGRAMA`, `REPRESENTANTE_PPG` |
| `TipoMarcoEnum` | `ATA_INICIAL_60_DIAS`, `RELATORIO_ANO_1`, `AVALIACAO_INTERMEDIARIA_ANO_2`, `RELATORIO_ANO_3`, `AVALIACAO_FINAL_ANO_5`, `INDICADORES_EVOLUCAO` |
| `StatusEntregaEnum` | `PENDENTE`, `ENTREGUE`, `APROVADA_CAPES`, `REJEITADA` |
| `TipoMidiaComunicacaoEnum` | `SITE_INSTITUCIONAL`, `REDE_SOCIAL`, `IMPRENSA`, `EVENTO`, `OUTRO` |
| `IdiomaComunicacaoEnum` | `PORTUGUES`, `INGLES`, `ESPANHOL`, `OUTRO` |
| `TipoRelatorioPrestacaoEnum` | `PRESTACAO_CONTAS_ANUAL`, `PRESTACAO_CONTAS_FINAL`, `PRESTACAO_CONTAS_FINANCEIRA`, `RELATORIO_ANUAL_MONITORAMENTO`, `AVALIACAO_INTERMEDIARIA`, `AVALIACAO_FINAL`, `INDICADORES_EVOLUCAO` |
| `StatusRelatorioEnum` | `PENDENTE`, `EM_PREENCHIMENTO`, `CONCLUIDO`, `ENVIADO`, `APROVADO` |
| `FormatoExportacaoEnum` | `json`, `csv`, `xlsx`, `pdf` |
| `RegiaoGeograficaEnum` | `AFRICA`, `AMERICA_NORTE`, `AMERICA_LATINA_CARIBE`, `ASIA`, `EUROPA`, `OCEANIA` |
| `TipoParceriaEnum` | `ACADEMICA_CIENTIFICA`, `MULTISSETORIAL_INOVACAO` |
| `TipoTitulacaoEnum` | `COTUTELA`, `DUPLA_TITULACAO` |
| `TipoEntidadeNaoAcademicaEnum` | `EMPRESA`, `GOVERNO`, `TERCEIRO_SETOR`, `SOCIEDADE_CIVIL`, `POLO_INOVACAO`, `POLO_DESENVOLVIMENTO`, `INSTITUICAO_CULTURAL` |
| `RegiaoBrasilEnum` | `NORTE`, `NORDESTE`, `CENTRO_OESTE`, `SUDESTE`, `SUL` |
| `InstrumentoRepasseEnum` | `descentralizacao_orcamentaria`, `transferencia_voluntaria`, `auxpe`, `ted_simec`, `convenio_transfere_gov`, `outro` |
| `ModalidadeBolsaEnum` | `DOUTORADO_SANDUICHE_EXTERIOR`, `PROFESSOR_VISITANTE_SENIOR`, `PROFESSOR_VISITANTE_JUNIOR`, `CAPACITACAO_CURTA_DURACAO`, `PROFESSOR_VISITANTE_BRASIL`, `JOVEM_TALENTO_BRASIL`, `POS_DOUTORADO_BRASIL`, `DOUTORADO_SANDUICHE_BRASIL` |
| `TipoProducaoManualEnum` | `ARTISTICO_CULTURAL`, `BIBLIOGRAFICA`, `TECNICA`, `TRABALHO_DE_CONCLUSAO` |
| `SubtipoProducaoEnum` | `artigo`, `capitulo`, `livro`, `anais`, `patente`, `software`, `produto_tecnologico`, `relatorio_tecnico`, `curadoria`, `exposicao`, `obra_artistica`, `apresentacao_artistica`, `dissertacao`, `tese`, `outro` |
| `CodigoContrapartidaEnum` | `I_ATIVIDADES_LETIVAS_INT`, `II_PAGINAS_PPG_IDIOMAS`, `III_TREINAMENTO_CAPACITACAO`, `IV_ACOLHIMENTO_VISITANTES`, `V_COMPARTILHAMENTO_IDIOMAS`, `VI_MANUTENCAO_INSTITUCIONAL`, `VII_ASSINATURAS_ANUIDADES`, `VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS` |
| `EixoAtuacaoD7Enum` | `ensino`, `pesquisa`, `extensao`, `inovacao`, `lideranca`, `empreendedorismo`, `economia_criativa`, `sustentabilidade_economica`, `consciencia_social_ambiental` |
| `ItemFomentoFapEnum` | `MOBILIDADE_NACIONAL`, `SEMINARIOS_INTERNOS_REDE`, `BOLSAS_APOIO_ADMINISTRATIVO`, `OUTROS` |
| `GrupoPaisPortaria132Enum` | `A`, `B`, `C`, `D` |
| `CategoriaBeneficiarioEnum` | `pos_graduando`, `docente`, `pesquisador`, `gestor`, `tecnico` |
| `FormatoMobilidadeEnum` | `presencial`, `virtual`, `hibrido` |
| `StatusBolsaEnum` | `planejada`, `concedida`, `implementada`, `em_andamento`, `suspensa_licenca_parental`, `concluida`, `cancelada`, `desistencia`, `em_intersticio`, `finalizada` |
| `FonteRecursoEnum` | `capes`, `fap`, `contrapartida_ies`, `internacional`, `outra` |
| `TipoParticipacaoBancaEnum` | `examinador_externo`, `coorientador_estrangeiro`, `presidente_convidado` |
| `NivelAbrangenciaEnum` | `institucional`, `ppg`, `rede_tematica` |
| `SituacaoPpgEnum` | `em_funcionamento`, `em_desativacao`, `desativado` |
| `NaturezaPpgEnum` | `ACADEMICO`, `PROFISSIONAL` |

---
## Esquemas de Formulário do Frontend (38 módulos em `public/assets/js/dados/campos/`)
Consolidados em `public/assets/js/dados/cadastro-campos.js` por `scripts/gerar_cadastro_campos.py` (`window.CAMPOS_CADASTRO`).

| Arquivo (`campos/*.js`) | Chave (`C[...]`) | Título | Campos |
|---|---|---|---:|
| `acao-de-comunicacao-e-divulgacao.js` | `comunicacao` | Ação de Comunicação e Divulgação | 13 |
| `acao-do-plano-de-acao.js` | `planos` | Ação do Plano de Ação | 40 |
| `acolhimento-e-integracao-de-estrangeiros-iah.js` | `acolhimento_iah` | Acolhimento e Integração de Estrangeiros (IaH) | 12 |
| `adesao-de-fap.js` | `faps` | adesão de FAP | 16 |
| `ativo-de-pi.js` | `propriedade_intelectual` | ativo de PI | 23 |
| `beneficiario.js` | `beneficiarios` | beneficiário | 37 |
| `bolsa-de-mobilidade.js` | `bolsas` | Bolsa de Mobilidade | 50 |
| `chamada-interna-de-mobilidade.js` | `editais_internos` | Chamada Interna de Mobilidade | 18 |
| `compartilhamento-de-infraestrutura-entre-ies.js` | `compartilhamento_infraestrutura` | compartilhamento de infraestrutura entre IES | 8 |
| `contrapartida-institucional.js` | `contrapartidas` | contrapartida institucional | 10 |
| `cota-de-bolsa.js` | `bolsas_cotas` | cota de bolsa | 14 |
| `cotutela-e-dupla-titulacao.js` | `cotutelas_dupla_titulacao` | cotutela e dupla titulação | 9 |
| `despesa.js` | `despesas` | despesa | 17 |
| `documento.js` | `documentos` | documento | 10 |
| `estrangeiro-presente-na-ies.js` | `presencas_internacionais` | Estrangeiro Presente na IES | 13 |
| `ies-no-diagnostico.js` | `diagnostico` | IES no diagnóstico | 16 |
| `indicador-de-dimensao-anexo-iii.js` | `dimensoes` | Indicador de Dimensão (Anexo III) | 22 |
| `infraestrutura-institucional-da-ies.js` | `governanca_ies` | Infraestrutura Institucional da IES | 14 |
| `linha-de-base-de-mobilidade-2017-2024.js` | `diagnostico_mobilidade` | Linha de Base de Mobilidade (2017–2024) | 14 |
| `linha-de-base.js` | `dimensoes_baseline` | linha de base | 4 |
| `linha-orcamentaria.js` | `orcamento` | Linha Orçamentária | 21 |
| `marco-de-governanca.js` | `marcos_governanca` | marco de governança | 7 |
| `missao-de-trabalho-internacional.js` | `missoes_trabalho` | Missão de Trabalho Internacional | 34 |
| `parceria-acordo-intersetorial.js` | `setor_nao_academico` | Parceria / Acordo Intersetorial | 13 |
| `plano-de-governanca-da-rede.js` | `plano_governanca_rede` | Plano de Governança da Rede | 8 |
| `plano-estrategico-de-internacionalizacao-pei-pdi.js` | `plano_acao_pei` | Plano Estratégico de Internacionalização (PEI / PDI) | 10 |
| `ppg-vinculado-ao-tema-tema-ppg.js` | `tema_ppg` | PPG Vinculado ao Tema (tema_ppg) | 20 |
| `producao-de-impacto-na-sociedade.js` | `producoes_impacto_sociedade` | produção de impacto na sociedade | 10 |
| `producao-intelectual-em-colaboracao-internacional.js` | `producao_cientifica` | Produção Intelectual em Colaboração Internacional | 25 |
| `projeto-da-rede.js` | `projetos` | Projeto da Rede | 22 |
| `registro.js` | `curriculo_internacional` | registro | 21 |
| `relatorio-prestacao-de-contas.js` | `relatorios` | Relatório / Prestação de Contas | 14 |
| `repasse.js` | `repasses` | repasse | 9 |
| `reuniao.js` | `reunioes` | reunião | 12 |
| `risco-institucional.js` | `riscos` | Risco Institucional | 12 |
| `swot-apoio-interno.js` | `diagnostico_swot` | SWOT (apoio interno) | 4 |
| `tema-estrategico.js` | `temas` | tema estratégico | 19 |
| `termo.js` | `termos` | termo | 20 |

---
## Dicionário Relacional Completo (estado atual do PostgreSQL)
Extraído do catálogo PostgreSQL vigente (atualizado até a revisão `31864c5e60b6`): **92+ tabelas** (103 tabelas no banco atual), com colunas e constraints sincronizadas.

### `acoes_comunicacao` (27 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, tema.rede_id |
| `data_publicacao` | date | não |  |
| `tipo_midia` | varchar(32) | não |  |
| `idioma` | varchar(32) | não |  |
| `titulo_acao` | varchar(500) | não |  |
| `url_comprovacao` | varchar(500) | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `instituicao_id` | varchar(64) | sim | FK → diagnostico_ies.ies |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `cita_capes` | boolean | não |  |
| `canal` | varchar | sim |  |
| `autor` | varchar | sim |  |
| `destaque` | boolean | não |  |
| `resumo` | text | sim |  |
| `link_ok` | boolean | sim |  |
| `link_status` | integer | sim |  |
| `link_verificado_em` | timestamp | sim |  |
| `link_situacao` | varchar(16) | sim |  |
| `link_falhas_consecutivas` | integer | não |  |
| `link_origem_status` | varchar(16) | não |  |
| `link_marcado_manualmente_em` | timestamp | sim |  |
| `link_marcado_manualmente_por` | varchar(255) | sim |  |
| `citacao_capes_texto` | text | sim |  |

**Constraints `CHECK`:**
- `acoes_comunicacao_idioma_check`: `CHECK (((idioma)::text = ANY ((ARRAY['PORTUGUES'::character varying, 'INGLES'::character varying, 'ESPANHOL'::character varying, 'OUTRO'::character varying])::text[])))`
- `acoes_comunicacao_tipo_midia_check`: `CHECK (((tipo_midia)::text = ANY ((ARRAY['SITE_INSTITUCIONAL'::character varying, 'REDE_SOCIAL'::character varying, 'IMPRENSA'::character varying, 'EVENTO'::character varying, 'OUTRO'::character varying])::text[])))`

### `acolhimento_iah` (20 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, tema.rede_id |
| `ies` | varchar(64) | sim |  |
| `instituicao_id` | varchar(64) | sim | FK → diagnostico_ies.ies |
| `tipo` | varchar(128) | sim |  |
| `titulo` | varchar(500) | sim |  |
| `data_inicio` | date | sim |  |
| `data_fim` | date | sim |  |
| `publico_alvo` | varchar(255) | sim |  |
| `qtd_atendidos` | integer | sim |  |
| `descricao` | text | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `dados_extras` | jsonb | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `ano` | integer | sim |  |
| `qtd_atendidos_internacional` | integer | não |  |
| `idioma_atendimento` | varchar(64) | sim |  |
| `canal_atendimento` | varchar(64) | sim |  |

**Constraints `CHECK`:**
- `ck_acolhimento_dados_extras_obj`: `CHECK (((dados_extras IS NULL) OR (jsonb_typeof(dados_extras) = 'object'::text)))`
- `ck_acolhimento_publico`: `CHECK (((publico_alvo IS NULL) OR ((publico_alvo)::text = ANY ((ARRAY['estudante'::character varying, 'pesquisador'::character varying, 'docente'::character varying, 'visitante'::character varying, 'todos'::character varying, 'outro'::character varying])::text[]))))`
- `ck_acolhimento_qtd_int`: `CHECK (((qtd_atendidos_internacional >= 0) AND ((qtd_atendidos IS NULL) OR (qtd_atendidos_internacional <= qtd_atendidos))))`
- `ck_acolhimento_tipo`: `CHECK (((tipo IS NULL) OR ((tipo)::text = ANY ((ARRAY['ALJ'::character varying, 'AUX'::character varying, 'PSI'::character varying, 'PLE'::character varying, 'VAM'::character varying])::text[]))))`

### `acordos_cooperacao` (27 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, ppg_rede.rede_id, tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies |
| `nome_parceiro` | varchar(255) | não |  |
| `pais` | varchar(128) | não |  |
| `regiao_geografica` | varchar(64) | não |  |
| `tipo_parceria` | varchar(64) | não |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `data_inicio` | date | sim |  |
| `data_fim` | date | sim |  |
| `status` | varchar(32) | não |  |
| `descricao` | text | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `is_brics` | boolean | não |  |
| `finalidade` | varchar(64) | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `ppg_id` | varchar(128) | sim | FK → ppg_rede.codigo_ppg |
| `nivel_abrangencia` | varchar(32) | sim |  |
| `ano` | integer | sim |  |
| `fonte_externa_id` | varchar(120) | sim |  |
| `ror_id` | varchar(64) | sim |  |
| `ror_nome` | varchar(512) | sim |  |
| `ror_pais` | varchar(128) | sim |  |
| `ror_score` | numeric(6, 3) | sim |  |
| `instrumento` | varchar(32) | sim |  |
| `origem` | varchar(32) | sim |  |

**Constraints `CHECK`:**
- `acordos_cooperacao_tipo_parceria_check`: `CHECK (((tipo_parceria)::text = ANY ((ARRAY['ACADEMICA_CIENTIFICA'::character varying, 'MULTISSETORIAL_INOVACAO'::character varying])::text[])))`
- `ck_acordos_cooperacao_instrumento`: `CHECK (((instrumento IS NULL) OR ((instrumento)::text = ANY ((ARRAY['MOU'::character varying, 'ACORDO_CONVENIO'::character varying, 'COTUTELA_DUPLA'::character varying, 'PROJETO_FINANCIADO'::character varying, 'COLABORACAO'::character varying, 'PROSPECCAO'::character varying])::text[]))))`
- `ck_acordos_cooperacao_regiao`: `CHECK (((regiao_geografica)::text = ANY ((ARRAY['AFRICA'::character varying, 'AMERICA_NORTE'::character varying, 'AMERICA_LATINA_CARIBE'::character varying, 'ASIA'::character varying, 'EUROPA'::character varying, 'OCEANIA'::character varying])::text[])))`
- `ck_acordos_nivel_abrangencia`: `CHECK (((nivel_abrangencia IS NULL) OR (lower((nivel_abrangencia)::text) = ANY (ARRAY['institucional'::text, 'ppg'::text, 'rede_tematica'::text]))))`

### `alembic_version` (1 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `version_num` | varchar(32) | não | PK |

### `arquivos` (7 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `nome_original` | varchar(500) | não |  |
| `caminho_relativo` | varchar(500) | não |  |
| `mime_type` | varchar(255) | não |  |
| `tamanho_bytes` | bigint | não |  |
| `data_upload` | timestamp | não |  |
| `rede_id` | varchar | sim | FK → painel_config.rede_id |

### `auditoria_acesso_dados` (9 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `usuario_id` | uuid | sim | FK → usuarios.id |
| `tabela` | varchar(64) | não |  |
| `registro_id` | varchar | sim |  |
| `operacao` | varchar(8) | não |  |
| `rede_id` | varchar | sim | FK → painel_config.rede_id |
| `papel` | varchar(64) | sim |  |
| `ip` | varchar(45) | sim |  |
| `ocorrido_em` | timestamp | não |  |

**Triggers de imutabilidade:**
- `trg_auditoria_acesso_dados_imutavel`: `BEFORE UPDATE OR DELETE` → `fn_auditoria_imutavel()` (bloqueia alterações e exclusões).

### `auditoria_mutacao` (12 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar | sim | FK → painel_config.rede_id |
| `tabela` | varchar(64) | não |  |
| `registro_id` | varchar | sim |  |
| `operacao` | varchar(8) | não |  |
| `estado_anterior` | jsonb | sim |  |
| `estado_novo` | jsonb | sim |  |
| `motivo` | text | sim |  |
| `usuario_id` | uuid | sim |  |
| `papel` | varchar(64) | sim |  |
| `ip` | varchar(45) | sim |  |
| `ocorrido_em` | timestamp | não |  |

**Triggers de imutabilidade:**
- `trg_auditoria_mutacao_imutavel`: `BEFORE UPDATE OR DELETE` → `fn_auditoria_imutavel()` (bloqueia alterações e exclusões).

### `bancas_internacionais` (20 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(128) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, ppg_rede.rede_id, tema.rede_id |
| `ppg_id` | varchar(255) | não | FK → ppg_rede.codigo_ppg |
| `nivel` | varchar(32) | não |  |
| `titulo_trabalho` | varchar(500) | não |  |
| `discente_nome` | varchar(255) | não |  |
| `membro_estrangeiro_nome` | varchar(255) | não |  |
| `ies_estrangeira` | varchar(255) | não |  |
| `pais_estrangeiro` | varchar(128) | não |  |
| `data_defesa` | date | não |  |
| `formato` | varchar(64) | não |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `instituicao_id` | varchar(64) | sim | FK → diagnostico_ies.ies |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `tipo_participacao` | varchar(64) | sim |  |
| `regiao_geografica` | varchar(32) | sim |  |
| `is_brics` | boolean | não |  |

**Constraints `CHECK`:**
- `ck_bancas_regiao`: `CHECK (((regiao_geografica IS NULL) OR ((regiao_geografica)::text = ANY ((ARRAY['AFRICA'::character varying, 'AMERICA_NORTE'::character varying, 'AMERICA_LATINA_CARIBE'::character varying, 'ASIA'::character varying, 'EUROPA'::character varying, 'OCEANIA'::character varying])::text[]))))`
- `ck_bancas_tipo_participacao`: `CHECK (((tipo_participacao IS NULL) OR ((tipo_participacao)::text = ANY ((ARRAY['examinador_externo'::character varying, 'coorientador_estrangeiro'::character varying, 'presidente_convidado'::character varying, 'membro_externo'::character varying, 'outro'::character varying])::text[]))))`

### `beneficiarios` (66 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id, tema.rede_id |
| `nome` | varchar(255) | não |  |
| `vinculo` | varchar(64) | sim |  |
| `ies` | varchar(64) | sim |  |
| `ppg` | varchar(255) | sim |  |
| `genero` | varchar(64) | sim |  |
| `pcd` | varchar(32) | sim |  |
| `faixa_socioeconomica` | varchar(64) | sim |  |
| `ordem` | integer | sim |  |
| `aposentado` | boolean | sim |  |
| `cpf` | varchar(32) | sim |  |
| `data_nascimento` | date | sim |  |
| `email` | varchar(255) | sim |  |
| `endereco_brasil` | text | sim |  |
| `instituicao_exterior` | varchar(255) | sim |  |
| `nacionalidade` | varchar(128) | sim |  |
| `orcid_id` | varchar(64) | sim |  |
| `pais_residencia` | varchar(128) | sim |  |
| `passaporte` | varchar(64) | sim |  |
| `raca_cor` | varchar(64) | sim |  |
| `regime_vinculo` | varchar(64) | sim |  |
| `lattes_id` | varchar(64) | sim |  |
| `codigo_sucupira_ppg` | varchar(64) | sim |  |
| `cadastro_completo` | boolean | sim |  |
| `origem` | varchar(64) | sim |  |
| `criado_por_pedido` | varchar(128) | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `cpf_hash` | varchar(64) | sim |  |
| `base_legal_tratamento` | varchar(64) | sim |  |
| `finalidade_tratamento` | text | sim |  |
| `data_consentimento` | date | sim |  |
| `versao_termo_lgpd` | varchar(32) | sim |  |
| `data_expurgo_prevista` | date | sim |  |
| `tema_id` | varchar | sim | FK → tema.nome |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `orcid_valido` | boolean | sim |  |
| `orcid_nome` | varchar(255) | sim |  |
| `orcid_afiliacao_atual` | varchar(512) | sim |  |
| `orcid_divergencias` | array | sim |  |
| `data_titulacao_doutorado` | varchar(10) | sim |  |
| `has_pendencia_orcid` | boolean | sim |  |
| `has_pendencia_lattes` | boolean | sim |  |
| `situacao_prestacao_contas` | varchar(32) | sim |  |
| `procurador_nome` | varchar(255) | sim |  |
| `procurador_documento` | varchar(64) | sim |  |
| `procuracao_arquivo_id` | uuid | sim | FK → arquivos.id |
| `endereco_profissional` | text | sim |  |
| `telefone` | varchar(32) | sim |  |
| `banco` | varchar(120) | sim |  |
| `agencia` | varchar(32) | sim |  |
| `conta` | varchar(32) | sim |  |
| `beneficiario_acoes_afirmativas` | boolean | sim |  |
| `carta_anuencia_brasil_arquivo_id` | uuid | sim | FK → arquivos.id |
| `carta_anuencia_exterior_arquivo_id` | uuid | sim | FK → arquivos.id |
| `cep_brasil` | varchar(16) | sim |  |
| `cidade_brasil` | varchar(120) | sim |  |
| `uf_brasil` | varchar(2) | sim |  |
| `endereco_exterior` | text | sim |  |
| `tipo_conta_bancaria` | varchar(32) | sim |  |
| `situacao_migratoria` | varchar(64) | sim |  |
| `servidor_publico` | boolean | sim |  |
| `afastamento_dou_publicado` | boolean | sim |  |
| `aceite_domicilio_eletronico` | boolean | não |  |

**Constraints `CHECK`:**
- `ck_beneficiarios_base_legal`: `CHECK (((base_legal_tratamento IS NULL) OR ((base_legal_tratamento)::text = ANY ((ARRAY['execucao_politica_publica'::character varying, 'cumprimento_obrigacao_legal'::character varying, 'consentimento'::character varying, 'execucao_contrato'::character varying])::text[]))))`
- `ck_beneficiarios_genero`: `CHECK (((genero IS NULL) OR ((genero)::text = ANY ((ARRAY['feminino'::character varying, 'masculino'::character varying, 'nao_binario'::character varying, 'outro'::character varying, 'nao_informado'::character varying])::text[]))))`
- `ck_beneficiarios_lattes_regex`: `CHECK (((lattes_id IS NULL) OR (btrim((lattes_id)::text) = ''::text) OR ((lattes_id)::text ~ '^\d{16}$'::text)))`
- `ck_beneficiarios_orcid_regex`: `CHECK (((orcid_id IS NULL) OR (btrim((orcid_id)::text) = ''::text) OR ((orcid_id)::text ~ '^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$'::text)))`
- `ck_beneficiarios_origem`: `CHECK (((origem IS NULL) OR ((origem)::text = ANY ((ARRAY['manual'::character varying, 'pedido'::character varying, 'importacao'::character varying, 'orcamento'::character varying, 'coletor'::character varying])::text[]))))`
- `ck_beneficiarios_pcd`: `CHECK (((pcd IS NULL) OR ((pcd)::text = ANY ((ARRAY['nao_declarado'::character varying, 'nao_possui'::character varying, 'fisica'::character varying, 'visual'::character varying, 'auditiva'::character varying, 'intelectual'::character varying, 'multipla'::character varying])::text[]))))`
- `ck_beneficiarios_regime_vinculo`: `CHECK (((regime_vinculo IS NULL) OR ((regime_vinculo)::text = ANY ((ARRAY['efetivo_permanente'::character varying, 'substituto'::character varying, 'visitante'::character varying, 'voluntario'::character varying, 'temporario'::character varying, 'aposentado'::character varying, 'discente'::character varying, 'pos_doc'::character varying, 'sem_vinculo'::character varying])::text[]))))`
- `ck_beneficiarios_tipo_conta`: `CHECK (((tipo_conta_bancaria IS NULL) OR ((tipo_conta_bancaria)::text = 'conta_corrente_individual'::text))) NOT VALID`
- `ck_beneficiarios_uf_brasil`: `CHECK (((uf_brasil IS NULL) OR ((uf_brasil)::text ~ '^[A-Z]{2}$'::text))) NOT VALID`

### `bolsa_anexos` (7 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `bolsa_id` | uuid | sim | FK → bolsas_mobilidade.id |
| `missao_id` | uuid | sim | FK → missoes_trabalho.id |
| `tipo_documento` | varchar(64) | não |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `observacao` | text | sim |  |
| `criado_em` | timestamp | não |  |

**Constraints `CHECK`:**
- `ck_bolsa_anexos_vinculo`: `CHECK (((bolsa_id IS NOT NULL) OR (missao_id IS NOT NULL)))`

### `bolsa_periodos` (6 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `bolsa_id` | uuid | não | FK → bolsas_mobilidade.id |
| `ordem` | integer | não |  |
| `inicio` | date | não |  |
| `fim` | date | não |  |
| `criado_em` | timestamp | não |  |

**Constraints `CHECK`:**
- `ck_bolsa_periodos_datas`: `CHECK ((fim >= inicio))`

### `bolsas_cotas` (21 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id |
| `ies` | varchar(64) | sim |  |
| `tema` | varchar(128) | sim |  |
| `projeto_id` | varchar(128) | sim | FK → projeto.id |
| `ano` | integer | sim |  |
| `modalidade` | varchar(128) | sim |  |
| `destino` | varchar(128) | sim |  |
| `duracao_meses` | integer | sim |  |
| `quantidade` | integer | sim |  |
| `valor_unitario` | numeric(14, 2) | sim |  |
| `valor_total` | numeric(14, 2) | sim |  |
| `valor_original_aprovado` | numeric(14, 2) | sim |  |
| `alocacao_instancia` | varchar(64) | sim |  |
| `alocacao_tema` | varchar(128) | sim |  |
| `alocacao_projeto_id` | varchar(128) | sim | FK → projeto.id |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |

**Constraints `CHECK`:**
- `ck_bolsas_cotas_alocacao_instancia`: `CHECK (((alocacao_instancia IS NULL) OR ((alocacao_instancia)::text = ANY ((ARRAY['comite_gestor'::character varying, 'tema'::character varying, 'projeto'::character varying])::text[]))))`
- `ck_bolsas_cotas_modalidade`: `CHECK (((modalidade IS NULL) OR ((modalidade)::text = ANY ((ARRAY['DOUTORADO_SANDUICHE_EXTERIOR'::character varying, 'PROFESSOR_VISITANTE_SENIOR'::character varying, 'PROFESSOR_VISITANTE_JUNIOR'::character varying, 'CAPACITACAO_CURTA_DURACAO'::character varying, 'PROFESSOR_VISITANTE_BRASIL'::character varying, 'JOVEM_TALENTO_BRASIL'::character varying, 'POS_DOUTORADO_BRASIL'::character varying, 'DOUTORADO_SANDUICHE_BRASIL'::character varying, 'DOUTORADO_SANDUICHE'::character varying, 'PROFESSOR_VISITANTE_OUT'::character varying, 'CAPACITACAO_CURTA'::character varying, 'PROFESSOR_VISITANTE_IN'::character varying, 'JOVEM_TALENTO'::character varying, 'POS_DOC_IN'::character varying])::text[]))))`
- `ck_bolsas_cotas_valor_total_consistente`: `CHECK (((valor_total IS NULL) OR (quantidade IS NULL) OR (valor_unitario IS NULL) OR (valor_total = round(((quantidade)::numeric * valor_unitario), 2))))`
- `ck_bolsas_cotas_valores_nao_negativos`: `CHECK ((((duracao_meses IS NULL) OR (duracao_meses >= 0)) AND ((quantidade IS NULL) OR (quantidade >= 0)) AND ((valor_unitario IS NULL) OR (valor_unitario >= (0)::numeric)) AND ((valor_total IS NULL) OR (valor_total >= (0)::numeric)) AND ((valor_original_aprovado IS NULL) OR (valor_original_aprovado >= (0)::numeric))))`

### `bolsas_mobilidade` (65 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, ppg_rede.rede_id, tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies |
| `beneficiario_id` | uuid | sim | FK → beneficiarios.id |
| `beneficiario_nome` | varchar(255) | sim |  |
| `modalidade` | varchar(64) | não |  |
| `duracao_meses` | numeric(4, 1) | sim |  |
| `duracao_dias` | integer | sim |  |
| `tipo_fluxo` | varchar(8) | não |  |
| `pais_destino` | varchar(128) | sim |  |
| `data_inicio` | date | sim |  |
| `data_fim` | date | sim |  |
| `status` | varchar(32) | sim |  |
| `valor_mensal` | numeric(12, 2) | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `projeto_id` | varchar(128) | sim | FK → projeto.id |
| `origem_registro` | varchar(32) | não |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `categoria_beneficiario` | varchar(64) | sim |  |
| `pais_origem` | varchar(128) | sim |  |
| `continente` | varchar(64) | sim |  |
| `is_brics` | boolean | não |  |
| `com_acordo` | boolean | não |  |
| `acordo_id` | uuid | sim | FK → acordos_cooperacao.id |
| `ppg_id` | varchar(128) | sim | FK → ppg_rede.codigo_ppg |
| `fonte_recurso` | varchar(64) | sim |  |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `edital_interno_id` | uuid | sim | FK → editais_internos.id |
| `declaracao_ausencia_parentesco` | boolean | não |  |
| `valor_mensalidade` | numeric(14, 2) | sim |  |
| `valor_auxilio_deslocamento` | numeric(14, 2) | sim |  |
| `valor_auxilio_instalacao` | numeric(14, 2) | sim |  |
| `valor_seguro_saude` | numeric(14, 2) | sim |  |
| `valor_adicional_localidade` | numeric(14, 2) | sim |  |
| `is_cidade_alto_custo` | boolean | não |  |
| `moeda` | varchar(8) | não |  |
| `taxa_conversao` | numeric(10, 4) | sim |  |
| `valor_total_concessao` | numeric(14, 2) | sim |  |
| `qtd_periodos_fracionamento` | integer | não |  |
| `duracao_acumulada_meses` | numeric(5, 1) | sim |  |
| `bolsa_origem_id` | uuid | sim | FK → bolsas_mobilidade.id |
| `data_retorno_brasil` | date | sim |  |
| `intersticio_inicio` | date | sim |  |
| `intersticio_fim` | date | sim |  |
| `declaracao_nao_acumulacao` | boolean | não |  |
| `data_suspensao` | date | sim |  |
| `data_retomada` | date | sim |  |
| `motivo_suspensao` | varchar(64) | sim |  |
| `formato` | varchar(12) | não |  |
| `finalidade_capacitacao` | varchar(64) | sim |  |
| `qtd_dependentes` | integer | não |  |
| `valor_adicional_dependente_mensal` | numeric(14, 2) | sim |  |
| `valor_adicional_dependente_deslocamento` | numeric(14, 2) | sim |  |
| `valor_adicional_dependente_instalacao` | numeric(14, 2) | sim |  |
| `valor_adicional_dependente_seguro` | numeric(14, 2) | sim |  |
| `data_retorno_previsto` | date | sim |  |
| `situacao_retorno` | varchar(32) | sim |  |
| `intersticio_adiado_ate` | date | sim |  |
| `atualizacao_cadastral_em` | date | sim |  |
| `janela` | varchar(16) | sim |  |
| `situacao_selecao` | varchar(32) | sim |  |

**Constraints `CHECK`:**
- `bolsas_mobilidade_origem_registro_check`: `CHECK (((origem_registro)::text = ANY ((ARRAY['SISTEMA_PEDIDOS'::character varying, 'MANUAL_EXTERNO'::character varying])::text[])))`
- `bolsas_mobilidade_tipo_fluxo_check`: `CHECK (((tipo_fluxo)::text = ANY ((ARRAY['IN'::character varying, 'OUT'::character varying])::text[])))`
- `ck_bolsas_categoria`: `CHECK (((categoria_beneficiario IS NULL) OR ((categoria_beneficiario)::text = ANY ((ARRAY['pos_graduando'::character varying, 'docente'::character varying, 'pesquisador'::character varying, 'gestor'::character varying, 'tecnico'::character varying])::text[]))))`
- `ck_bolsas_continente`: `CHECK (((continente IS NULL) OR ((continente)::text = ANY ((ARRAY['AFRICA'::character varying, 'AMERICA_NORTE'::character varying, 'AMERICA_LATINA_CARIBE'::character varying, 'ASIA'::character varying, 'EUROPA'::character varying, 'OCEANIA'::character varying])::text[]))))`
- `ck_bolsas_duracao_acumulada_36`: `CHECK (((duracao_acumulada_meses IS NULL) OR (duracao_acumulada_meses <= (36)::numeric)))`
- `ck_bolsas_duracao_modalidade`: `CHECK (((((modalidade)::text = ANY ((ARRAY['DOUTORADO_SANDUICHE_EXTERIOR'::character varying, 'DOUTORADO_SANDUICHE'::character varying])::text[])) AND ((duracao_meses IS NULL) OR ((duracao_meses >= (4)::numeric) AND (duracao_meses <= (9)::numeric)))) OR (((modalidade)::text = ANY ((ARRAY['PROFESSOR_VISITANTE_SENIOR'::character varying, 'PROFESSOR_VISITANTE_JUNIOR'::character varying, 'PROFESSOR_VISITANTE_OUT'::character varying])::text[])) AND ((duracao_meses IS NULL) OR ((duracao_meses >= (2)::numeric) AND (duracao_meses <= (10)::numeric)))) OR (((modalidade)::text = ANY ((ARRAY['CAPACITACAO_CURTA_DURACAO'::character varying, 'CAPACITACAO_CURTA'::character varying])::text[])) AND ((duracao_dias IS NULL) OR ((duracao_dias >= 15) AND (duracao_dias <= 90)))) OR (((modalidade)::text = ANY ((ARRAY['PROFESSOR_VISITANTE_BRASIL'::character varying, 'PROFESSOR_VISITANTE_IN'::character varying])::text[])) AND ((duracao_meses IS NULL) OR ((duracao_meses >= 0.5) AND (duracao_meses <= (12)::numeric)))) OR (((modalidade)::text = ANY ((ARRAY['JOVEM_TALENTO_BRASIL'::character varying, 'POS_DOUTORADO_BRASIL'::character varying, 'JOVEM_TALENTO'::character varying, 'POS_DOC_IN'::character varying])::text[])) AND ((duracao_meses IS NULL) OR ((duracao_meses >= (6)::numeric) AND (duracao_meses <= (12)::numeric)))) OR (((modalidade)::text = 'DOUTORADO_SANDUICHE_BRASIL'::text) AND ((duracao_meses IS NULL) OR ((duracao_meses >= (6)::numeric) AND (duracao_meses <= (10)::numeric))))))`
- `ck_bolsas_duracao_obrigatoria`: `CHECK (((status IS NULL) OR ((status)::text = ANY ((ARRAY['planejada'::character varying, 'rascunho'::character varying])::text[])) OR
CASE
    WHEN ((modalidade)::text = ANY ((ARRAY['CAPACITACAO_CURTA_DURACAO'::character varying, 'CAPACITACAO_CURTA'::character varying])::text[])) THEN (duracao_dias IS NOT NULL)
    ELSE (duracao_meses IS NOT NULL)
END))`
- `ck_bolsas_finalidade_capacitacao`: `CHECK (((finalidade_capacitacao IS NULL) OR (lower(btrim((finalidade_capacitacao)::text)) <> 'linguistica'::text)))`
- `ck_bolsas_fonte_recurso`: `CHECK (((fonte_recurso IS NULL) OR ((fonte_recurso)::text = ANY ((ARRAY['capes'::character varying, 'fap'::character varying, 'contrapartida_ies'::character varying, 'internacional'::character varying, 'outra'::character varying])::text[]))))`
- `ck_bolsas_formato`: `CHECK (((formato)::text = ANY ((ARRAY['presencial'::character varying, 'virtual'::character varying, 'hibrido'::character varying])::text[])))`
- `ck_bolsas_fracionamento_pvb`: `CHECK (((qtd_periodos_fracionamento = 1) OR ((modalidade)::text = ANY ((ARRAY['PROFESSOR_VISITANTE_BRASIL'::character varying, 'PROFESSOR_VISITANTE_IN'::character varying])::text[]))))`
- `ck_bolsas_fracionamento_range`: `CHECK (((qtd_periodos_fracionamento >= 1) AND (qtd_periodos_fracionamento <= 3)))`
- `ck_bolsas_janela`: `CHECK (((janela IS NULL) OR ((janela)::text = ANY ((ARRAY['1_janela'::character varying, '2_janela'::character varying])::text[]))))`
- `ck_bolsas_mobilidade_ano`: `CHECK (((ano IS NULL) OR ((ano >= 2026) AND (ano <= 2030))))`
- `ck_bolsas_modalidade`: `CHECK (((modalidade)::text = ANY ((ARRAY['DOUTORADO_SANDUICHE_EXTERIOR'::character varying, 'PROFESSOR_VISITANTE_SENIOR'::character varying, 'PROFESSOR_VISITANTE_JUNIOR'::character varying, 'CAPACITACAO_CURTA_DURACAO'::character varying, 'PROFESSOR_VISITANTE_BRASIL'::character varying, 'JOVEM_TALENTO_BRASIL'::character varying, 'POS_DOUTORADO_BRASIL'::character varying, 'DOUTORADO_SANDUICHE_BRASIL'::character varying, 'DOUTORADO_SANDUICHE'::character varying, 'PROFESSOR_VISITANTE_OUT'::character varying, 'CAPACITACAO_CURTA'::character varying, 'PROFESSOR_VISITANTE_IN'::character varying, 'JOVEM_TALENTO'::character varying, 'POS_DOC_IN'::character varying])::text[])))`
- `ck_bolsas_modalidade_fluxo`: `CHECK (((((modalidade)::text = ANY ((ARRAY['DOUTORADO_SANDUICHE_EXTERIOR'::character varying, 'PROFESSOR_VISITANTE_SENIOR'::character varying, 'PROFESSOR_VISITANTE_JUNIOR'::character varying, 'CAPACITACAO_CURTA_DURACAO'::character varying, 'DOUTORADO_SANDUICHE'::character varying, 'PROFESSOR_VISITANTE_OUT'::character varying, 'CAPACITACAO_CURTA'::character varying])::text[])) AND ((tipo_fluxo)::text = 'OUT'::text)) OR (((modalidade)::text = ANY ((ARRAY['PROFESSOR_VISITANTE_BRASIL'::character varying, 'JOVEM_TALENTO_BRASIL'::character varying, 'POS_DOUTORADO_BRASIL'::character varying, 'DOUTORADO_SANDUICHE_BRASIL'::character varying, 'PROFESSOR_VISITANTE_IN'::character varying, 'JOVEM_TALENTO'::character varying, 'POS_DOC_IN'::character varying])::text[])) AND ((tipo_fluxo)::text = 'IN'::text))))`
- `ck_bolsas_qtd_dependentes`: `CHECK (((qtd_dependentes >= 0) AND (qtd_dependentes <= 2)))`
- `ck_bolsas_situacao_retorno`: `CHECK (((situacao_retorno IS NULL) OR ((situacao_retorno)::text = ANY ((ARRAY['no_prazo'::character varying, 'vencido'::character varying, 'regularizado'::character varying])::text[]))))`
- `ck_bolsas_situacao_selecao`: `CHECK (((situacao_selecao IS NULL) OR ((situacao_selecao)::text = ANY ((ARRAY['aprovado'::character varying, 'cadastro_reserva'::character varying])::text[]))))`
- `ck_bolsas_status`: `CHECK (((status IS NULL) OR ((status)::text = ANY ((ARRAY['rascunho'::character varying, 'planejada'::character varying, 'concedida'::character varying, 'implementada'::character varying, 'em_andamento'::character varying, 'em_curso'::character varying, 'suspensa_licenca_parental'::character varying, 'concluida'::character varying, 'cancelada'::character varying, 'desistencia'::character varying, 'em_intersticio'::character varying, 'finalizada'::character varying])::text[]))))`
- `ck_bolsas_valores_nao_negativos`: `CHECK ((((valor_mensal IS NULL) OR (valor_mensal >= (0)::numeric)) AND ((valor_mensalidade IS NULL) OR (valor_mensalidade >= (0)::numeric)) AND ((valor_auxilio_deslocamento IS NULL) OR (valor_auxilio_deslocamento >= (0)::numeric)) AND ((valor_auxilio_instalacao IS NULL) OR (valor_auxilio_instalacao >= (0)::numeric)) AND ((valor_seguro_saude IS NULL) OR (valor_seguro_saude >= (0)::numeric)) AND ((valor_adicional_localidade IS NULL) OR (valor_adicional_localidade >= (0)::numeric)) AND ((valor_total_concessao IS NULL) OR (valor_total_concessao >= (0)::numeric)) AND ((valor_adicional_dependente_mensal IS NULL) OR (valor_adicional_dependente_mensal >= (0)::numeric)) AND ((valor_adicional_dependente_deslocamento IS NULL) OR (valor_adicional_dependente_deslocamento >= (0)::numeric)) AND ((valor_adicional_dependente_instalacao IS NULL) OR (valor_adicional_dependente_instalacao >= (0)::numeric)) AND ((valor_adicional_dependente_seguro IS NULL) OR (valor_adicional_dependente_seguro >= (0)::numeric)) AND ((taxa_conversao IS NULL) OR (taxa_conversao > (0)::numeric))))`

### `cambio_cotacoes` (6 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `data` | date | não | PK |
| `moeda` | varchar(8) | não | PK |
| `compra` | numeric(14, 6) | sim |  |
| `venda` | numeric(14, 6) | sim |  |
| `fonte` | varchar(32) | sim |  |
| `coletado_em` | timestamp | sim |  |

### `catalogo_cidade_alto_custo` (8 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `cidade` | varchar(128) | não |  |
| `pais` | varchar(128) | não |  |
| `cidade_normalizada` | varchar(128) | não |  |
| `pais_normalizado` | varchar(128) | não |  |
| `portaria` | varchar(64) | não |  |
| `ativo` | boolean | não |  |
| `criado_em` | timestamp | não |  |

### `catalogo_contrapartida_obrigatoria` (5 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `rede_id` | varchar(64) | não | PK; FK → painel_config.rede_id |
| `codigo` | varchar(64) | não | PK |
| `tipo` | varchar(128) | não |  |
| `descricao` | text | não |  |
| `ordem` | integer | não |  |

### `catalogo_grande_area_capes` (2 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `codigo` | varchar(16) | não | PK |
| `nome` | varchar(128) | não |  |

### `catalogo_idhm_municipio` (5 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `codigo_ibge` | varchar(7) | não | PK |
| `municipio` | varchar(255) | não |  |
| `uf` | varchar(2) | não |  |
| `idhm` | numeric(5, 4) | não |  |
| `ano_referencia` | integer | sim |  |

### `catalogo_item_fomento_fap` (3 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `codigo` | varchar(48) | não | PK |
| `descricao` | text | não |  |
| `base_normativa` | varchar(32) | não |  |

### `catalogo_pais_moeda` (4 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `pais` | varchar(128) | não | PK |
| `moeda` | varchar(8) | não |  |
| `regiao` | varchar(64) | sim |  |
| `portaria` | varchar(64) | não |  |

### `catalogo_politica_publica` (3 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `codigo` | varchar(16) | não | PK |
| `nome` | varchar(255) | não |  |
| `ativo` | boolean | não |  |

### `catalogo_subrubrica_auxpe` (6 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `codigo` | varchar(64) | não | PK |
| `categoria` | varchar(32) | não |  |
| `descricao` | text | não |  |
| `exige_justificativa` | boolean | não |  |
| `base_normativa` | varchar(64) | não |  |
| `ativo` | boolean | não |  |

### `catalogo_valor_beneficio` (11 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `modalidade` | varchar(64) | sim |  |
| `beneficio` | varchar(64) | não |  |
| `moeda` | varchar(8) | não |  |
| `regiao` | varchar(64) | sim |  |
| `condicao_familiar` | varchar(32) | sim |  |
| `valor` | numeric(14, 2) | não |  |
| `portaria` | varchar(64) | não |  |
| `vigencia_inicio` | date | não |  |
| `ativo` | boolean | não |  |
| `criado_em` | timestamp | não |  |

**Constraints `CHECK`:**
- `catalogo_valor_beneficio_valor_check`: `CHECK ((valor >= (0)::numeric))`

### `catalogo_vedacao` (5 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `codigo` | varchar(32) | não | PK |
| `descricao` | text | não |  |
| `base_normativa` | varchar(128) | não |  |
| `contrapartida_obrigatoria` | boolean | não |  |
| `ativo` | boolean | não |  |

### `chamados` (17 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não |  |
| `tipo` | varchar(32) | sim |  |
| `texto` | text | sim |  |
| `situacao` | varchar(32) | não |  |
| `uid` | varchar(255) | sim |  |
| `email` | varchar(255) | sim |  |
| `nome` | varchar(255) | sim |  |
| `rede` | varchar(64) | sim |  |
| `assunto` | varchar(512) | sim |  |
| `resposta` | text | sim |  |
| `resolvido_em` | timestamp | sim |  |
| `resolvido_por` | varchar(255) | sim |  |
| `avisado_em` | timestamp | sim |  |
| `dados_extras` | jsonb | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |

### `coletor_execucoes` (11 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `rede_id` | varchar(64) | não | PK |
| `nome` | varchar(64) | não | PK |
| `descricao` | text | sim |  |
| `ultima_execucao` | timestamp | sim |  |
| `duracao_s` | numeric(10, 1) | sim |  |
| `lidos` | integer | sim |  |
| `escritos` | integer | sim |  |
| `erros` | integer | sim |  |
| `total` | integer | sim |  |
| `avisos` | array | sim |  |
| `ok` | boolean | sim |  |

### `comites` (8 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id |
| `tipo_comite` | varchar(32) | não |  |
| `descricao` | text | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `ano_vigencia` | integer | sim |  |
| `arquivo_ato_criacao_id` | uuid | sim | FK → arquivos.id |

**Constraints `CHECK`:**
- `comites_tipo_comite_check`: `CHECK (((tipo_comite)::text = ANY ((ARRAY['GESTOR'::character varying, 'ADMINISTRATIVO'::character varying])::text[])))`

### `comparativo_producao_bases` (17 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `rede_id` | varchar(64) | não | PK |
| `ies` | varchar(64) | não | PK |
| `nome` | varchar(255) | sim |  |
| `papel` | varchar(32) | sim |  |
| `openalex_id` | varchar(64) | sim |  |
| `ror` | varchar(64) | sim |  |
| `scopus_total` | integer | sim |  |
| `scopus_coautoria_int` | integer | sim |  |
| `scopus_pct_coautoria` | numeric(6, 1) | sim |  |
| `scopus_nota_d6` | integer | sim |  |
| `openalex_total` | integer | sim |  |
| `openalex_coautoria_int` | integer | sim |  |
| `openalex_pct_coautoria` | numeric(6, 1) | sim |  |
| `openalex_nota_d6` | integer | sim |  |
| `openalex_por_ano` | jsonb | sim |  |
| `periodo` | varchar(32) | sim |  |
| `atualizado_em` | timestamp | sim |  |

### `compartilhamento_infraestrutura` (12 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(128) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, tema.rede_id |
| `ies_cedente_id` | varchar(64) | não | FK → diagnostico_ies.ies |
| `ies_beneficiaria_id` | varchar(64) | não | FK → diagnostico_ies.ies |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `tipo_infraestrutura` | varchar(64) | não |  |
| `descricao_uso` | text | sim |  |
| `qtd_beneficiarios` | integer | sim |  |
| `ano` | integer | sim |  |
| `evidencia_arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |

**Constraints `CHECK`:**
- `ck_compartilhamento_ies_distintas`: `CHECK (((ies_cedente_id)::text <> (ies_beneficiaria_id)::text))`

### `comunicacao_ppgs` (26 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id, tema.rede_id |
| `ies` | varchar(64) | sim |  |
| `ppg` | varchar(255) | sim |  |
| `nota` | varchar(16) | sim |  |
| `idiomas` | jsonb | sim |  |
| `link` | varchar(500) | sim |  |
| `traducao_verificada_em` | date | sim |  |
| `situacao_pagina` | varchar(64) | sim |  |
| `observacoes` | text | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `codigo_sucupira` | varchar(32) | sim |  |
| `area` | varchar(255) | sim |  |
| `nota_ciclo` | varchar(16) | sim |  |
| `uf` | varchar(2) | sim |  |
| `municipio` | varchar(255) | sim |  |
| `link_original` | varchar(1024) | sim |  |
| `link_original_ok` | boolean | sim |  |
| `link_original_candidatos` | jsonb | sim |  |
| `dominio` | varchar(255) | sim |  |
| `traduzido` | boolean | sim |  |
| `traducao_confianca` | varchar(32) | sim |  |

**Constraints `CHECK`:**
- `ck_comunicacao_ppgs_nota`: `CHECK (((nota IS NULL) OR ((nota)::text = ANY ((ARRAY['A'::character varying, '3'::character varying, '4'::character varying, '5'::character varying, '6'::character varying, '7'::character varying])::text[]))))`
- `ck_comunicacao_ppgs_situacao`: `CHECK (((situacao_pagina IS NULL) OR ((situacao_pagina)::text = ANY ((ARRAY['ativa'::character varying, 'inativa'::character varying, 'em_construcao'::character varying, 'desatualizada'::character varying, 'pendente'::character varying])::text[]))))`

### `config_coleta_ies` (3 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `rede_id` | varchar(64) | não | PK |
| `ies` | varchar(64) | não | PK |
| `dominio` | varchar(255) | não |  |

### `contrapartidas` (17 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id, tema.rede_id |
| `ies` | varchar(64) | não |  |
| `descricao` | text | não |  |
| `valor_estimado` | numeric(12, 2) | não |  |
| `exercicio` | integer | não |  |
| `responsavel` | varchar(255) | sim |  |
| `status` | varchar(32) | não |  |
| `comprovacao` | text | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `codigo_contrapartida` | varchar(64) | sim |  |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `obrigatoria` | boolean | não |  |

**Constraints `CHECK`:**
- `ck_contrapartidas_codigo`: `CHECK (((codigo_contrapartida IS NULL) OR ((codigo_contrapartida)::text = ANY ((ARRAY['I_ATIVIDADES_LETIVAS_INT'::character varying, 'II_PAGINAS_PPG_IDIOMAS'::character varying, 'III_TREINAMENTO_CAPACITACAO'::character varying, 'IV_ACOLHIMENTO_VISITANTES'::character varying, 'V_COMPARTILHAMENTO_IDIOMAS'::character varying, 'VI_MANUTENCAO_INSTITUCIONAL'::character varying, 'VII_ASSINATURAS_ANUIDADES'::character varying, 'VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS'::character varying])::text[]))))`
- `ck_contrapartidas_exercicio`: `CHECK (((exercicio >= 2026) AND (exercicio <= 2030)))`
- `ck_contrapartidas_status`: `CHECK (((status)::text = ANY ((ARRAY['ofertada'::character varying, 'em_execucao'::character varying, 'cumprida'::character varying, 'nao_cumprida'::character varying])::text[])))`
- `ck_contrapartidas_valor_nao_negativo`: `CHECK (((valor_estimado IS NULL) OR (valor_estimado >= (0)::numeric)))`

### `cotutelas_dupla_titulacao` (13 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, ppg_rede.rede_id, tema.rede_id |
| `ppg_id` | varchar(64) | não | FK → ppg_rede.codigo_ppg |
| `instituicao_id` | varchar(64) | sim | FK → diagnostico_ies.ies |
| `tipo_titulacao` | varchar(32) | não |  |
| `ies_estrangeira` | varchar(255) | não |  |
| `qtd_alunos_beneficiados` | integer | não |  |
| `ano_referencia` | integer | sim |  |
| `descricao` | text | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `arquivo_id` | uuid | sim | FK → arquivos.id |

**Constraints `CHECK`:**
- `cotutelas_dupla_titulacao_qtd_alunos_beneficiados_check`: `CHECK ((qtd_alunos_beneficiados >= 0))`
- `cotutelas_dupla_titulacao_tipo_titulacao_check`: `CHECK (((tipo_titulacao)::text = ANY ((ARRAY['COTUTELA'::character varying, 'DUPLA_TITULACAO'::character varying])::text[])))`

### `despesa_vedacao_checklist` (5 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `despesa_id` | uuid | não | PK; FK → despesas.id |
| `vedacao_codigo` | varchar(32) | não | PK; FK → catalogo_vedacao.codigo |
| `verificado` | boolean | não |  |
| `verificado_por` | varchar(255) | sim |  |
| `verificado_em` | timestamp | sim |  |

### `despesas` (44 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, tema.rede_id |
| `ies` | varchar(64) | sim |  |
| `tema` | varchar(128) | sim |  |
| `projeto_id` | varchar(128) | sim | FK → projeto.id |
| `pedido_id` | varchar(128) | sim |  |
| `data_despesa` | date | sim |  |
| `tipo_despesa` | varchar(128) | sim |  |
| `subtipo_despesa` | text | sim |  |
| `forma_pagamento` | varchar(64) | sim |  |
| `numero_comprovante` | varchar(128) | sim |  |
| `declaracao_ausencia_parentesco` | boolean | não |  |
| `valor` | numeric(14, 2) | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `orcamento_id` | varchar | sim | FK → orcamento.id |
| `instituicao_id` | varchar(64) | sim | FK → diagnostico_ies.ies |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `exercicio` | integer | sim |  |
| `rubrica` | varchar(64) | sim |  |
| `meio_pagamento_auxpe` | varchar(64) | sim |  |
| `vedacao_verificada` | boolean | sim |  |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `repasse_id` | uuid | sim | FK → repasses.id |
| `subrubrica_codigo` | varchar(64) | sim | FK → catalogo_subrubrica_auxpe.codigo |
| `justificativa_necessidade` | text | sim |  |
| `favorecido_documento` | varchar(20) | sim |  |
| `favorecido_nome` | varchar(255) | sim |  |
| `favorecido_tipo_documento` | varchar(8) | sim |  |
| `chave` | varchar(160) | sim |  |
| `status` | varchar(32) | sim |  |
| `descricao` | text | sim |  |
| `fonte` | varchar(32) | sim |  |
| `natureza_despesa` | varchar(32) | sim |  |
| `beneficiario_id` | varchar(128) | sim |  |
| `cancelada` | boolean | sim |  |
| `dados_extras` | jsonb | sim |  |
| `moeda` | varchar(8) | sim |  |
| `valor_moeda_original` | numeric(15, 2) | sim |  |
| `taxa_conversao` | numeric(12, 6) | sim |  |
| `favorecido_socios_declarados` | boolean | não |  |
| `plano_trabalho_id` | uuid | sim | FK → plano_trabalho_anual.id |

**Constraints `CHECK`:**
- `ck_despesas_ausencia_parentesco_custeio`: `CHECK ((((tipo_despesa)::text <> 'custeio'::text) OR (declaracao_ausencia_parentesco = true)))`
- `ck_despesas_exercicio`: `CHECK (((exercicio IS NULL) OR ((exercicio >= 2026) AND (exercicio <= 2030))))`
- `ck_despesas_favorecido_tipo_doc`: `CHECK (((favorecido_tipo_documento IS NULL) OR ((favorecido_tipo_documento)::text = ANY ((ARRAY['CPF'::character varying, 'CNPJ'::character varying, 'PASSAPORTE'::character varying, 'ESTRANGEIRO'::character varying])::text[]))))`
- `ck_despesas_hospedagem_pj`: `CHECK (((subrubrica_codigo IS NULL) OR ((subrubrica_codigo)::text <> 'EV_PJ_HOSPEDAGEM_PALESTRANTE'::text) OR ((favorecido_tipo_documento)::text = 'CNPJ'::text)))`
- `ck_despesas_meio_pagamento`: `CHECK (((meio_pagamento_auxpe IS NULL) OR ((meio_pagamento_auxpe)::text = ANY ((ARRAY['CARTAO_CREDITO'::character varying, 'SAQUE_TAA_BB'::character varying, 'SAQUE_VISA_PLUS_EXTERIOR'::character varying, 'BOLETO_GRU_TAA'::character varying, 'BOLETO_GRU_CAIXA'::character varying, 'TED_TAA_BB'::character varying])::text[]))))`
- `ck_despesas_rubrica`: `CHECK (((rubrica IS NULL) OR ((rubrica)::text = ANY ((ARRAY['missoes_trabalho'::character varying, 'manutencao_projetos'::character varying, 'acoes_institucionais'::character varying])::text[]))))`
- `ck_despesas_saque_limite`: `CHECK (((meio_pagamento_auxpe IS NULL) OR ((meio_pagamento_auxpe)::text <> ALL ((ARRAY['SAQUE_TAA_BB'::character varying, 'saque_bb_autorizado'::character varying])::text[])) OR (valor <= (1000)::numeric)))`
- `ck_despesas_subrubrica_custeio`: `CHECK ((((tipo_despesa)::text <> 'custeio'::text) OR (subrubrica_codigo IS NOT NULL)))`
- `ck_despesas_subtipo`: `CHECK (((subtipo_despesa IS NULL) OR (subtipo_despesa = ANY (ARRAY['diaria'::text, 'passagem'::text, 'hospedagem'::text, 'alimentacao'::text, 'servico_pf'::text, 'servico_pj'::text, 'material_consumo'::text, 'evento'::text, 'seguro'::text, 'outro'::text]))))`
- `ck_despesas_ted_limite`: `CHECK (((meio_pagamento_auxpe IS NULL) OR ((meio_pagamento_auxpe)::text <> ALL ((ARRAY['TED_TAA_BB'::character varying, 'BOLETO_GRU_TAA'::character varying, 'ted_convenio'::character varying])::text[])) OR (valor <= (20000)::numeric)))`
- `ck_despesas_tipo`: `CHECK (((tipo_despesa IS NULL) OR ((tipo_despesa)::text = ANY ((ARRAY['custeio'::character varying, 'devolucao'::character varying])::text[]))))`
- `ck_despesas_valor_positivo`: `CHECK (((valor IS NULL) OR (valor > (0)::numeric) OR ((tipo_despesa)::text = 'devolucao'::text)))`

### `devolucoes` (16 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar | não | FK → painel_config.rede_id, tema.rede_id |
| `relatorio_id` | uuid | sim | FK → relatorios_prestacao_contas.id |
| `orcamento_id` | varchar | sim | FK → orcamento.id |
| `repasse_id` | uuid | sim | FK → repasses.id |
| `ies` | varchar | sim |  |
| `tema_id` | varchar | sim | FK → tema.nome |
| `exercicio` | integer | não |  |
| `valor` | numeric(14, 2) | não |  |
| `motivo` | text | não |  |
| `natureza` | varchar(32) | não |  |
| `numero_gru` | varchar(64) | sim |  |
| `data_devolucao` | date | não |  |
| `comprovante_arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |

**Constraints `CHECK`:**
- `devolucoes_valor_check`: `CHECK ((valor > (0)::numeric))`
- `ck_devolucoes_natureza`: `CHECK (natureza IN ('saldo_nao_executado', 'valor_ja_executado'))`

### `diagnostico_bloco_status` (6 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `rede_id` | varchar | não | PK; FK → painel_config.rede_id |
| `ies` | varchar | não | PK |
| `bloco` | varchar(48) | não | PK |
| `nao_possui` | boolean | não |  |
| `concluido` | boolean | não |  |
| `atualizado_em` | timestamp | sim |  |

### `diagnostico_ies` (38 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `ies` | varchar(64) | não | PK |
| `rede_id` | varchar(64) | não | PK; FK → painel_config.rede_id |
| `papel` | varchar(64) | sim |  |
| `is_coordenadora` | boolean | não |  |
| `possui_centro_idiomas` | boolean | não |  |
| `possui_unidade_relacoes_internacionais` | boolean | não |  |
| `municipio` | varchar(255) | sim |  |
| `uf` | varchar(2) | sim |  |
| `status` | varchar(32) | sim |  |
| `data_envio` | date | sim |  |
| `base` | array | sim |  |
| `atual` | array | sim |  |
| `anuencia_proposta` | jsonb | sim |  |
| `apoio_fap` | jsonb | sim |  |
| `cnpj` | varchar(14) | sim |  |
| `contrapartidas` | jsonb | sim |  |
| `cotutela_dupla_titulacao` | jsonb | sim |  |
| `curriculo_lingua_estrangeira` | jsonb | sim |  |
| `dirigente_maximo` | jsonb | sim |  |
| `endereco_sede` | varchar(255) | sim |  |
| `instrumento_repasse` | jsonb | sim |  |
| `integracao_sociedade_civil` | jsonb | sim |  |
| `natureza_juridica` | varchar(128) | sim |  |
| `nome_completo` | varchar(255) | sim |  |
| `outras_iniciativas` | text | sim |  |
| `outras_redes` | jsonb | sim |  |
| `pdi` | jsonb | sim |  |
| `periodos_apurados` | array | sim |  |
| `regiao` | varchar(12) | sim |  |
| `uf_sede` | varchar(2) | sim |  |
| `municipio_sede` | varchar(255) | sim |  |
| `homologada_resultado_final` | boolean | não |  |
| `data_homologacao` | date | sim |  |
| `dirigente_nome` | varchar(255) | sim |  |
| `dirigente_cargo` | varchar(128) | sim |  |
| `dirigente_inicio_mandato` | date | sim |  |
| `openalex_id` | varchar(32) | sim |  |
| `ror_id` | varchar(255) | sim |  |

**Constraints `CHECK`:**
- `ck_diagnostico_ies_papel`: `CHECK (((papel IS NULL) OR (lower((papel)::text) = ANY (ARRAY['coordenadora'::text, 'associada'::text]))))`
- `ck_diagnostico_ies_regiao`: `CHECK (((regiao IS NULL) OR ((regiao)::text = ANY ((ARRAY['NORTE'::character varying, 'NORDESTE'::character varying, 'CENTRO_OESTE'::character varying, 'SUDESTE'::character varying, 'SUL'::character varying])::text[]))))`
- `ck_diagnostico_ies_uf_sede`: `CHECK (((uf_sede IS NULL) OR ((uf_sede)::text ~ '^[A-Z]{2}$'::text)))`
- `ck_diagnostico_natureza`: `CHECK (((natureza_juridica IS NULL) OR ((natureza_juridica)::text = ANY ((ARRAY['PUBLICA_FEDERAL'::character varying, 'PUBLICA_ESTADUAL'::character varying, 'PUBLICA_MUNICIPAL'::character varying, 'PRIVADA_SEM_FINS_LUCRATIVOS'::character varying, 'IP_PUBLICA'::character varying, 'IP_PRIVADA_SEM_FINS_LUCRATIVOS'::character varying])::text[]))))`

### `diagnostico_mobilidade` (19 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies |
| `continente` | varchar(32) | não |  |
| `tipo_fluxo` | varchar(8) | não |  |
| `modalidade` | varchar(128) | não |  |
| `qtd_bolsas` | integer | não |  |
| `ano_referencia` | integer | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `categoria_beneficiario` | varchar(64) | sim |  |
| `agencia_fomento` | varchar(64) | sim |  |
| `com_acordo` | boolean | sim |  |
| `is_brics` | boolean | não |  |
| `formato` | varchar(12) | sim |  |
| `mantenedora` | varchar(128) | sim |  |
| `pais` | varchar(128) | sim |  |

**Constraints `CHECK`:**
- `ck_diag_mob_agencia_fomento`: `CHECK (((agencia_fomento IS NULL) OR (lower((agencia_fomento)::text) = ANY (ARRAY['capes'::text, 'nao_capes'::text, 'fap'::text, 'cnpq'::text, 'outras_agencias'::text, 'recursos_proprios'::text, 'internacional'::text]))))`
- `ck_diag_mob_ano`: `CHECK (((ano_referencia IS NULL) OR ((ano_referencia >= 2017) AND (ano_referencia <= 2024))))`
- `ck_diag_mob_categoria`: `CHECK (((categoria_beneficiario IS NULL) OR ((categoria_beneficiario)::text = ANY ((ARRAY['pos_graduando'::character varying, 'docente'::character varying, 'pesquisador'::character varying, 'gestor'::character varying, 'tecnico'::character varying])::text[]))))`
- `ck_diag_mob_formato`: `CHECK (((formato)::text = ANY ((ARRAY['presencial'::character varying, 'virtual'::character varying, 'hibrido'::character varying])::text[])))`
- `ck_diagnostico_mobilidade_continente`: `CHECK (((continente)::text = ANY ((ARRAY['AFRICA'::character varying, 'AMERICA_NORTE'::character varying, 'AMERICA_LATINA_CARIBE'::character varying, 'ASIA'::character varying, 'EUROPA'::character varying, 'OCEANIA'::character varying])::text[])))`
- `diagnostico_mobilidade_qtd_bolsas_check`: `CHECK ((qtd_bolsas >= 0))`
- `diagnostico_mobilidade_tipo_fluxo_check`: `CHECK (((tipo_fluxo)::text = ANY ((ARRAY['IN'::character varying, 'OUT'::character varying])::text[])))`

### `diagnostico_swot` (12 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id |
| `forcas` | text | sim |  |
| `fraquezas` | text | sim |  |
| `oportunidades` | text | sim |  |
| `ameacas` | text | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `ano_referencia` | integer | sim |  |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `historico` | jsonb | sim |  |

### `dimensao_baseline_item` (11 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar | não | FK → painel_config.rede_id |
| `ies` | varchar | não |  |
| `dimensao` | integer | não |  |
| `subdimensao_codigo` | varchar(64) | não |  |
| `ano_referencia` | integer | sim |  |
| `valor` | numeric | sim |  |
| `unidade` | varchar(16) | sim |  |
| `fonte` | varchar(64) | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_em` | timestamp | sim |  |

**Constraints `CHECK`:**
- `ck_dim_baseline_item_fonte`: `CHECK (((fonte IS NULL) OR ((fonte)::text = ANY ((ARRAY['manual'::character varying, 'sucupira'::character varying, 'plataforma_sucupira'::character varying, 'ies'::character varying, 'dimensao_baseline_legado'::character varying, 'outro'::character varying])::text[]))))`
- `dimensao_baseline_item_ano_referencia_check`: `CHECK (((ano_referencia IS NULL) OR ((ano_referencia >= 2017) AND (ano_referencia <= 2024))))`
- `dimensao_baseline_item_dimensao_check`: `CHECK (((dimensao >= 1) AND (dimensao <= 7)))`

### `dimensao_indicador` (32 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id, tema.rede_id |
| `dim` | integer | sim |  |
| `nome` | varchar(255) | sim |  |
| `valor` | numeric | sim |  |
| `meta` | numeric | sim |  |
| `label` | varchar(255) | sim |  |
| `ies` | varchar(64) | sim |  |
| `ppg` | varchar(64) | sim |  |
| `data_inicio` | date | sim |  |
| `atualizado_em` | date | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `fonte_auto` | varchar(255) | sim |  |
| `tipo` | varchar(64) | sim |  |
| `unidade` | varchar(64) | sim |  |
| `proxima` | date | sim |  |
| `observacao` | text | sim |  |
| `periodo_referencia` | varchar(64) | sim |  |
| `plano_acao_id` | uuid | sim | FK → plano_acao.id |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `marco_ano_avaliacao` | varchar(32) | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `fase_projeto` | varchar(32) | sim |  |
| `situacao_atual_qualitativa` | varchar(64) | sim |  |
| `meta_intermediaria_texto` | text | sim |  |
| `meta_final_texto` | text | sim |  |
| `chave` | varchar(128) | sim |  |
| `formula` | text | sim |  |
| `limitacao` | text | sim |  |
| `calculado_em` | timestamp | sim |  |
| `valor_mudou_em` | timestamp | sim |  |
| `ano_referencia` | integer | sim |  |

**Constraints `CHECK`:**
- `ck_dimensao_indicador_ano_ref`: `CHECK (((ano_referencia IS NULL) OR ((ano_referencia >= 2017) AND (ano_referencia <= 2031))))`
- `ck_dimensao_indicador_dim`: `CHECK (((dim >= 1) AND (dim <= 7)))`
- `ck_dimensao_indicador_fase`: `CHECK (((fase_projeto IS NULL) OR ((fase_projeto)::text = ANY ((ARRAY['DIAGNOSTICO_2017_2024'::character varying, 'EXECUCAO_VIGENCIA'::character varying])::text[]))))`
- `ck_dimensao_indicador_marco`: `CHECK (((marco_ano_avaliacao IS NULL) OR ((marco_ano_avaliacao)::text = ANY ((ARRAY['ano_1'::character varying, 'ano_2_intermediario'::character varying, 'ano_3'::character varying, 'ano_5_final'::character varying])::text[]))))`
- `ck_dimensao_indicador_situacao_qual`: `CHECK (((situacao_atual_qualitativa IS NULL) OR ((situacao_atual_qualitativa)::text = ANY ((ARRAY['nao_iniciado'::character varying, 'em_andamento'::character varying, 'parcialmente_atingido'::character varying, 'atingido'::character varying, 'superado'::character varying])::text[]))))`
- `ck_dimensao_indicador_tipo`: `CHECK (((tipo IS NULL) OR ((tipo)::text = ANY ((ARRAY['quantitativo'::character varying, 'qualitativo'::character varying, 'binario'::character varying])::text[]))))`

### `disciplinas_ioc` (13 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, ppg_rede.rede_id, tema.rede_id |
| `ppg_id` | varchar(64) | não | FK → ppg_rede.codigo_ppg |
| `nome` | varchar(255) | não |  |
| `idioma` | varchar(64) | não |  |
| `ano_letivo` | integer | não |  |
| `semestre` | integer | não |  |
| `matriculados` | integer | não |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `instituicao_id` | varchar(64) | sim | FK → diagnostico_ies.ies |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `arquivo_id` | uuid | sim | FK → arquivos.id |

**Constraints `CHECK`:**
- `disciplinas_ioc_matriculados_check`: `CHECK ((matriculados >= 0))`
- `disciplinas_ioc_semestre_check`: `CHECK ((semestre = ANY (ARRAY[1, 2])))`

### `documentos` (17 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id, tema.rede_id |
| `ies` | varchar(64) | sim |  |
| `escopo` | varchar(64) | sim |  |
| `vinculo_id` | varchar(128) | sim |  |
| `tipo` | varchar(64) | sim |  |
| `etapa` | varchar(64) | sim |  |
| `obrigatorio_para` | varchar(128) | sim |  |
| `prazo` | date | sim |  |
| `data_envio` | date | sim |  |
| `status` | varchar(64) | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `tema_id` | varchar | sim | FK → tema.nome |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `bolsa_id` | uuid | sim | FK → bolsas_mobilidade.id |

**Constraints `CHECK`:**
- `ck_documentos_escopo`: `CHECK (((escopo IS NULL) OR ((escopo)::text = ANY ((ARRAY['rede'::character varying, 'ies'::character varying, 'projeto'::character varying, 'bolsa'::character varying, 'tema'::character varying])::text[]))))`
- `ck_documentos_etapa`: `CHECK (((etapa IS NULL) OR ((etapa)::text = ANY ((ARRAY['inscricao'::character varying, 'implementacao'::character varying, 'chegada'::character varying, 'execucao'::character varying, 'retorno'::character varying, 'prestacao_contas'::character varying, 'encerramento'::character varying])::text[]))))`
- `ck_documentos_tipo`: `CHECK (((tipo IS NULL) OR ((tipo)::text = ANY ((ARRAY['oficio_autoridade_maxima'::character varying, 'plano_estrategico_internacionalizacao'::character varying, 'formulario_ingles'::character varying, 'carta_apoio_fap'::character varying, 'comprovante_chegada'::character varying, 'apolice_seguro'::character varying, 'comprovante_matricula'::character varying, 'comprovante_retorno'::character varying, 'relatorio_final'::character varying, 'certidao_movimentos_migratorios'::character varying, 'diploma'::character varying, 'parecer_orientador'::character varying, 'outro'::character varying])::text[]))))`

### `editais_internos` (25 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id, tema.rede_id |
| `ies_emissora` | varchar(64) | sim |  |
| `numero` | varchar(128) | sim |  |
| `titulo` | varchar(500) | não |  |
| `tipo_fluxo` | varchar(32) | sim |  |
| `publico_alvo` | text | sim |  |
| `vagas` | integer | sim |  |
| `data_publicacao` | date | sim |  |
| `data_resultado` | date | sim |  |
| `link` | varchar(500) | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `tema_id` | varchar | sim | FK → tema.nome |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `criterios_merito` | text | sim |  |
| `criterios_inelegibilidade` | text | sim |  |
| `prazo_recurso_dias` | integer | sim |  |
| `data_limite_recurso` | date | sim |  |
| `qtd_recursos_interpostos` | integer | sim |  |
| `data_resposta_recursos` | date | sim |  |
| `arquivo_decisao_recursos_id` | uuid | sim | FK → arquivos.id |
| `meios_divulgacao` | array | sim |  |
| `declaracao_lei_15124` | boolean | não |  |

**Constraints `CHECK`:**
- `ck_editais_tipo_fluxo`: `CHECK (((tipo_fluxo IS NULL) OR ((tipo_fluxo)::text = ANY ((ARRAY['IN'::character varying, 'OUT'::character varying, 'AMBOS'::character varying])::text[]))))`

### `eventos_iah` (15 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies |
| `titulo` | varchar(255) | não |  |
| `tipo_evento` | varchar(64) | não |  |
| `data_realizacao` | date | não |  |
| `descricao` | text | não |  |
| `publico_estimado` | integer | não |  |
| `publico_internacional` | integer | não |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `is_seminario_anual_rede` | boolean | não |  |

**Constraints `CHECK`:**
- `eventos_iah_publico_estimado_check`: `CHECK ((publico_estimado >= 0))`
- `eventos_iah_publico_internacional_check`: `CHECK ((publico_internacional >= 0))`
- `eventos_iah_tipo_evento_check`: `CHECK (((tipo_evento)::text = ANY ((ARRAY['seminario'::character varying, 'congresso'::character varying, 'conferencia'::character varying, 'reuniao_rede'::character varying, 'aula_magna'::character varying, 'coloquio'::character varying])::text[])))`

### `execucoes_tarefas` (3 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `tarefa` | varchar(64) | não | PK |
| `dia` | date | não | PK |
| `criado_em` | timestamp | sim |  |

### `faps` (22 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id, tema.rede_id |
| `fap` | varchar(128) | não |  |
| `ies_beneficiaria` | varchar(64) | não |  |
| `itens_fomentados` | array | sim |  |
| `valor_estimado` | numeric(12, 2) | não |  |
| `valor_repassado` | numeric(12, 2) | sim |  |
| `valor_executado` | numeric(12, 2) | sim |  |
| `exercicio` | integer | não |  |
| `status` | varchar(32) | não |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `numero_act` | varchar(64) | sim |  |
| `data_assinatura_act` | date | sim |  |
| `vigencia_act_inicio` | date | sim |  |
| `vigencia_act_fim` | date | sim |  |
| `arquivo_act_id` | uuid | sim | FK → arquivos.id |
| `arquivo_plano_trabalho_id` | uuid | sim | FK → arquivos.id |

**Constraints `CHECK`:**
- `ck_faps_consistencia_valores`: `CHECK ((((valor_executado IS NULL) OR (valor_repassado IS NULL) OR (valor_executado <= valor_repassado)) AND ((valor_repassado IS NULL) OR (valor_estimado IS NULL) OR (valor_repassado <= valor_estimado))))`
- `ck_faps_exercicio`: `CHECK (((exercicio >= 2026) AND (exercicio <= 2030)))`
- `ck_faps_status`: `CHECK (((status)::text = ANY ((ARRAY['negociacao'::character varying, 'vigente'::character varying, 'encerrado'::character varying])::text[])))`
- `ck_faps_valores_nao_negativos`: `CHECK ((((valor_estimado IS NULL) OR (valor_estimado >= (0)::numeric)) AND ((valor_repassado IS NULL) OR (valor_repassado >= (0)::numeric)) AND ((valor_executado IS NULL) OR (valor_executado >= (0)::numeric))))`

### `fila_receita_ppg` (8 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | varchar(512) | não | PK |
| `rede_id` | varchar(64) | não |  |
| `ppg_id` | varchar(255) | sim |  |
| `ies` | varchar(64) | sim |  |
| `url` | varchar(1024) | sim |  |
| `dominio` | varchar(255) | sim |  |
| `processado` | boolean | não |  |
| `criado_em` | timestamp | sim |  |

### `fila_receitas_dominio` (5 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `dominio` | varchar(255) | não | PK |
| `rede_id` | varchar(64) | sim |  |
| `ppgs_aguardando` | integer | sim |  |
| `detectado_em` | timestamp | sim |  |
| `status` | varchar(32) | não |  |

### `governanca_ies` (20 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id |
| `ies` | varchar(64) | não |  |
| `ano` | integer | sim |  |
| `unidade_ri` | varchar(32) | sim |  |
| `centro_linguistico` | varchar(32) | sim |  |
| `recursos` | array | sim |  |
| `recursos_descricao` | text | sim |  |
| `sem_recursos` | boolean | sim |  |
| `ppgs_nota_5` | integer | sim |  |
| `ppgs_nota_6` | integer | sim |  |
| `ppgs_nota_7` | integer | sim |  |
| `observacoes` | text | sim |  |
| `semeado_de` | varchar(64) | sim |  |
| `unidade_ri_arquivo_id` | uuid | sim | FK → arquivos.id |
| `centro_linguistico_arquivo_id` | uuid | sim | FK → arquivos.id |
| `recursos_arquivo_id` | uuid | sim | FK → arquivos.id |
| `ppgs_nota_3` | integer | sim |  |
| `ppgs_nota_4` | integer | sim |  |
| `ppgs_total_porte` | integer | sim |  |

**Constraints `CHECK`:**
- `ck_governanca_ies_ppgs_notas_3_4`: `CHECK (((ppgs_nota_3 >= 0) AND (ppgs_nota_4 >= 0)))`

### `iniciativas_ioc` (15 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, ppg_rede.rede_id, tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies |
| `nome` | varchar(255) | não |  |
| `tipo` | varchar(64) | não |  |
| `data_inicio` | date | não |  |
| `docentes` | integer | não |  |
| `discentes` | integer | não |  |
| `tecnicos` | integer | não |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `ppg_id` | varchar | sim | FK → ppg_rede.codigo_ppg |

**Constraints `CHECK`:**
- `ck_iniciativas_ioc_tipo`: `CHECK (((tipo IS NULL) OR ((tipo)::text = ANY ((ARRAY['PLE_PLA_ESTRANGEIROS'::character varying, 'LINGUA_ESTRANGEIRA'::character varying, 'REFORMA_MATRIZ_CURRICULAR'::character varying, 'COIL_MODULO_INTERNACIONAL'::character varying, 'INTERCULTURALIDADE'::character varying, 'GESTAO_RI'::character varying])::text[]))))`
- `iniciativas_ioc_discentes_check`: `CHECK ((discentes >= 0))`
- `iniciativas_ioc_docentes_check`: `CHECK ((docentes >= 0))`
- `iniciativas_ioc_tecnicos_check`: `CHECK ((tecnicos >= 0))`

### `marcos_governanca` (18 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id, tema.rede_id |
| `tipo_marco` | varchar(64) | não |  |
| `data_limite_capes` | date | não |  |
| `data_entrega_efetiva` | date | sim |  |
| `status_entrega` | varchar(32) | não |  |
| `percentual_cumprimento_metas` | numeric(5, 2) | sim |  |
| `observacoes` | text | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `ies` | varchar | sim |  |
| `tema_id` | varchar | sim | FK → tema.nome |
| `arquivo_comprobatorio_id` | uuid | sim | FK → arquivos.id |
| `reuniao_id` | uuid | sim | FK → reunioes.id |
| `liberacao_recursos_suspensa` | boolean | não |  |
| `projeto_id` | varchar | sim | FK → projeto.id |
| `protocolo_sei` | varchar(64) | sim |  |
| `justificativa_nao_execucao` | text | sim |  |

**Constraints `CHECK`:**
- `ck_marcos_governanca_tipo`: `CHECK (((tipo_marco)::text = ANY ((ARRAY['ATA_INICIAL_60_DIAS'::character varying, 'RELATORIO_ANO_1'::character varying, 'AVALIACAO_INTERMEDIARIA_ANO_2'::character varying, 'RELATORIO_ANO_3'::character varying, 'AVALIACAO_FINAL_ANO_5'::character varying, 'INDICADORES_EVOLUCAO'::character varying, 'PRESTACAO_CONTAS_ANUAL'::character varying, 'PRESTACAO_CONTAS_FINAL'::character varying, 'RELATORIO_FINAL_PROJETO_30_DIAS'::character varying, 'RELATORIO_PARCIAL_PROJETO'::character varying, 'DESISTENCIA_30_DIAS'::character varying])::text[])))`
- `ck_marcos_percentual`: `CHECK (((percentual_cumprimento_metas IS NULL) OR ((percentual_cumprimento_metas >= (0)::numeric) AND (percentual_cumprimento_metas <= (100)::numeric))))`
- `marcos_governanca_status_entrega_check`: `CHECK (((status_entrega)::text = ANY ((ARRAY['PENDENTE'::character varying, 'ENTREGUE'::character varying, 'APROVADA_CAPES'::character varying, 'REJEITADA'::character varying])::text[])))`
- `marcos_governanca_tipo_marco_check`: `CHECK (((tipo_marco)::text = ANY ((ARRAY['ATA_INICIAL_60_DIAS'::character varying, 'RELATORIO_ANO_1'::character varying, 'AVALIACAO_INTERMEDIARIA_ANO_2'::character varying, 'RELATORIO_ANO_3'::character varying, 'AVALIACAO_FINAL_ANO_5'::character varying, 'INDICADORES_EVOLUCAO'::character varying])::text[])))`

### `membros_comite` (22 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `comite_id` | uuid | não | FK → comites.id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies |
| `nome_representante` | varchar(255) | não |  |
| `cargo_institucional` | varchar(255) | sim |  |
| `papel_comite` | varchar(32) | não |  |
| `email` | varchar(255) | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `ppg_id` | varchar(128) | sim | FK → ppg_rede.codigo_ppg |
| `funcao_rede` | varchar(64) | sim |  |
| `data_inicio` | date | sim |  |
| `data_fim` | date | sim |  |
| `status` | varchar(32) | não |  |
| `motivo_saida` | text | sim |  |
| `portaria_arquivo_id` | uuid | sim | FK → arquivos.id |
| `nacionalidade` | varchar(64) | sim |  |
| `possui_visto_permanente` | boolean | sim |  |
| `data_comunicacao_capes` | date | sim |  |
| `indicado_por_reuniao_id` | uuid | sim | FK → reunioes.id |
| `rede_id` | varchar | sim | FK → diagnostico_ies.rede_id, ppg_rede.rede_id, tema.rede_id |

**Constraints `CHECK`:**
- `ck_membros_comite_papel`: `CHECK (((papel_comite)::text = ANY ((ARRAY['PRESIDENTE'::character varying, 'MEMBRO_PRO_REITORIA'::character varying, 'MEMBRO_RI'::character varying, 'MEMBRO_EXTERNO'::character varying, 'COORDENADOR_TEMA'::character varying, 'REPRESENTANTE_PROGRAMA'::character varying, 'REPRESENTANTE_PPG'::character varying])::text[])))`
- `membros_comite_papel_comite_check`: `CHECK (((papel_comite)::text = ANY ((ARRAY['PRESIDENTE'::character varying, 'MEMBRO_PRO_REITORIA'::character varying, 'MEMBRO_RI'::character varying, 'MEMBRO_EXTERNO'::character varying])::text[])))`

### `membros_rede` (30 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não |  |
| `email` | varchar(255) | não |  |
| `nome` | varchar(255) | sim |  |
| `papel` | varchar(32) | não |  |
| `funcao_rede` | varchar(64) | sim |  |
| `cargo` | varchar(255) | sim |  |
| `ies_origem` | varchar(64) | sim |  |
| `tema_id` | varchar(255) | sim |  |
| `projeto_id` | varchar(255) | sim |  |
| `ppg` | varchar(255) | sim |  |
| `lattes` | varchar(512) | sim |  |
| `orcid` | varchar(64) | sim |  |
| `cpf_hash` | varchar(128) | sim |  |
| `cpf_ultimos2` | varchar(2) | sim |  |
| `documento` | jsonb | sim |  |
| `documento_prazo` | date | sim |  |
| `data_inicio` | date | sim |  |
| `data_fim` | date | sim |  |
| `motivo_saida` | text | sim |  |
| `ativo` | boolean | não |  |
| `status` | varchar(32) | sim |  |
| `cadastrado_por` | varchar(255) | sim |  |
| `cadastrado_em` | timestamp | sim |  |
| `desativado_por` | varchar(255) | sim |  |
| `suspenso_por` | varchar(32) | sim |  |
| `suspenso_em` | timestamp | sim |  |
| `historico` | jsonb | não |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |

**Constraints `CHECK`:**
- `ck_membros_rede_email_minusculo`: `CHECK (((email)::text = lower((email)::text)))`
- `ck_membros_rede_papel`: `CHECK (((papel)::text = ANY ((ARRAY['comite_administrativo'::character varying, 'comite_gestor'::character varying, 'coord_tema'::character varying, 'representante_programa'::character varying, 'responsavel_plano_acao'::character varying, 'beneficiario'::character varying])::text[])))`

### `missoes_trabalho` (48 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, tema.rede_id |
| `titulo` | varchar(255) | não |  |
| `descricao` | text | sim |  |
| `membro_nome` | varchar(255) | sim |  |
| `pais_destino` | varchar(128) | sim |  |
| `duracao_dias` | integer | não |  |
| `auxilio_deslocamento` | boolean | não |  |
| `seguro_viagem` | boolean | não |  |
| `instituicao_id` | varchar(64) | sim | FK → diagnostico_ies.ies |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `projeto_id` | varchar(128) | sim | FK → projeto.id |
| `data_inicio` | date | sim |  |
| `data_fim` | date | sim |  |
| `valor_total` | numeric(12, 2) | sim |  |
| `origem_registro` | varchar(32) | não |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `categoria_membro` | varchar(64) | sim |  |
| `tipo_missao` | varchar(64) | sim |  |
| `com_acordo` | boolean | sim |  |
| `acordo_id` | uuid | sim | FK → acordos_cooperacao.id |
| `valor_passagens` | numeric(14, 2) | sim |  |
| `valor_diarias` | numeric(14, 2) | sim |  |
| `valor_seguro` | numeric(14, 2) | sim |  |
| `pedido_id` | uuid | sim | FK → pedidos.id (ON DELETE SET NULL; índice único parcial `ux_missoes_trabalho_pedido_id`) |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `declaracao_ausencia_parentesco` | boolean | não |  |
| `tipo_fluxo` | varchar(3) | não |  |
| `pais_origem` | varchar(128) | sim |  |
| `grupo_pais_portaria_132` | varchar(1) | sim |  |
| `valor_diaria_unitario` | numeric(10, 2) | sim |  |
| `moeda_diaria` | varchar(8) | sim |  |
| `qtd_diarias` | numeric(5, 1) | sim |  |
| `diarias_equivalentes_auxpe` | numeric(5, 1) | sim |  |
| `fonte_recurso` | varchar(32) | sim |  |
| `recebe_diaria_outra_fonte` | boolean | não |  |
| `membro_comite_id` | uuid | sim | FK → membros_comite.id |
| `taxa_conversao_bc` | numeric(12, 6) | sim |  |
| `data_pagamento_diaria` | date | sim |  |
| `afastamento_arquivo_id` | uuid | sim | FK → arquivos.id |
| `seguro_cortesia` | boolean | não |  |
| `continente` | varchar(32) | sim |  |
| `is_brics` | boolean | não |  |
| `formato` | varchar(16) | não |  |

**Constraints `CHECK`:**
- `ck_missoes_trabalho_nivel_exclusivo`: `CHECK ((((CASE WHEN (tema_id IS NOT NULL) THEN 1 ELSE 0 END + CASE WHEN (projeto_id IS NOT NULL) THEN 1 ELSE 0 END) <= 1) AND ((instituicao_id IS NOT NULL) OR (tema_id IS NOT NULL) OR (projeto_id IS NOT NULL))))`
- `ck_missoes_categoria_membro`: `CHECK (((categoria_membro IS NULL) OR ((categoria_membro)::text = ANY ((ARRAY['pos_graduando'::character varying, 'docente'::character varying, 'pesquisador'::character varying, 'gestor'::character varying, 'tecnico'::character varying])::text[]))))`
- `ck_missoes_continente`: `CHECK (((continente IS NULL) OR ((continente)::text = ANY ((ARRAY['AFRICA'::character varying, 'AMERICA_NORTE'::character varying, 'AMERICA_LATINA_CARIBE'::character varying, 'ASIA'::character varying, 'EUROPA'::character varying, 'OCEANIA'::character varying])::text[]))))`
- `ck_missoes_diarias_equivalentes_auxpe`: `CHECK (((diarias_equivalentes_auxpe IS NULL) OR (diarias_equivalentes_auxpe <= ((duracao_dias - 1))::numeric)))`
- `ck_missoes_fluxo_in_grupo_b`: `CHECK ((((tipo_fluxo)::text <> 'IN'::text) OR (grupo_pais_portaria_132 IS NULL) OR ((grupo_pais_portaria_132)::text = 'B'::text)))`
- `ck_missoes_fluxo_pais`: `CHECK (((((tipo_fluxo)::text = 'OUT'::text) AND (pais_destino IS NOT NULL) AND (lower(btrim((pais_destino)::text)) <> 'brasil'::text)) OR (((tipo_fluxo)::text = 'IN'::text) AND (pais_origem IS NOT NULL))))`
- `ck_missoes_fonte_recurso`: `CHECK (((fonte_recurso IS NULL) OR ((fonte_recurso)::text = ANY ((ARRAY['capes'::character varying, 'fap'::character varying, 'contrapartida_ies'::character varying, 'internacional'::character varying, 'outra'::character varying])::text[]))))`
- `ck_missoes_formato`: `CHECK (((formato)::text = ANY ((ARRAY['presencial'::character varying, 'virtual'::character varying, 'hibrido'::character varying])::text[])))`
- `ck_missoes_grupo_portaria_132`: `CHECK (((grupo_pais_portaria_132 IS NULL) OR ((grupo_pais_portaria_132)::text = ANY ((ARRAY['A'::character varying, 'B'::character varying, 'C'::character varying, 'D'::character varying])::text[]))))`
- `ck_missoes_sem_diaria_outra_fonte`: `CHECK ((recebe_diaria_outra_fonte = false))`
- `ck_missoes_sem_seguro_cortesia`: `CHECK ((seguro_cortesia = false))`
- `ck_missoes_tipo_fluxo`: `CHECK (((tipo_fluxo)::text = ANY ((ARRAY['IN'::character varying, 'OUT'::character varying])::text[])))`
- `ck_missoes_tipo_missao`: `CHECK (((tipo_missao IS NULL) OR ((tipo_missao)::text = ANY ((ARRAY['prospeccao'::character varying, 'articulacao'::character varying, 'acompanhamento'::character varying, 'pesquisa'::character varying, 'ensino'::character varying, 'evento'::character varying, 'outro'::character varying])::text[]))))`
- `ck_missoes_trabalho_ano`: `CHECK (((ano IS NULL) OR ((ano >= 2026) AND (ano <= 2030))))`
- `ck_missoes_valores_nao_negativos`: `CHECK ((((valor_total IS NULL) OR (valor_total >= (0)::numeric)) AND ((valor_passagens IS NULL) OR (valor_passagens >= (0)::numeric)) AND ((valor_diarias IS NULL) OR (valor_diarias >= (0)::numeric)) AND ((valor_seguro IS NULL) OR (valor_seguro >= (0)::numeric)) AND ((valor_diaria_unitario IS NULL) OR (valor_diaria_unitario >= (0)::numeric)) AND ((qtd_diarias IS NULL) OR (qtd_diarias >= (0)::numeric)) AND ((diarias_equivalentes_auxpe IS NULL) OR (diarias_equivalentes_auxpe >= (0)::numeric)) AND ((taxa_conversao_bc IS NULL) OR (taxa_conversao_bc > (0)::numeric))))`
- `missoes_trabalho_duracao_dias_check`: `CHECK (((duracao_dias >= 7) AND (duracao_dias <= 20)))`
- `missoes_trabalho_origem_registro_check`: `CHECK (((origem_registro)::text = ANY ((ARRAY['SISTEMA_PEDIDOS'::character varying, 'MANUAL_EXTERNO'::character varying])::text[])))`

### `notificacoes` (11 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não |  |
| `destinatario` | varchar(255) | não |  |
| `tipo` | varchar(64) | sim |  |
| `titulo` | varchar(512) | sim |  |
| `mensagem` | text | sim |  |
| `link` | varchar(1024) | sim |  |
| `meta` | jsonb | sim |  |
| `lida` | boolean | não |  |
| `lida_em` | timestamp | sim |  |
| `criado_em` | timestamp | não |  |

### `orcamento` (31 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | varchar(128) | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, tema.rede_id |
| `coordenador` | varchar(255) | sim |  |
| `papel` | varchar(64) | sim |  |
| `aprovado` | numeric | sim |  |
| `executado` | numeric | sim |  |
| `exercicio` | integer | sim |  |
| `fonte` | varchar(64) | sim |  |
| `fonte_nome` | varchar(255) | sim |  |
| `instrumento_repasse` | varchar(255) | sim |  |
| `missao_parametros` | jsonb | sim |  |
| `natureza_despesa` | varchar(64) | sim |  |
| `nivel` | varchar(64) | sim |  |
| `instituicao_id` | varchar(64) | sim | FK → diagnostico_ies.ies |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `projeto_id` | varchar(128) | sim | FK → projeto.id |
| `rubrica` | varchar(64) | sim |  |
| `solicitado` | numeric | sim |  |
| `valor_empenhado` | numeric | sim |  |
| `tema` | varchar(255) | sim |  |
| `ies` | varchar(64) | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `tipo_recurso_auxpe` | varchar(64) | sim |  |
| `vedacao_verificada` | boolean | sim |  |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `devolvido` | numeric(14, 2) | sim |  |
| `autorizacao_previa_capes_numero` | varchar(64) | sim |  |
| `autorizacao_previa_capes_data` | date | sim |  |
| `arquivo_autorizacao_id` | uuid | sim | FK → arquivos.id |
| `permitir_remanejamento` | boolean | não |  |

**Constraints `CHECK`:**
- `ck_orcamento_exercicio`: `CHECK (((exercicio IS NULL) OR ((exercicio >= 2026) AND (exercicio <= 2030))))`
- `ck_orcamento_fonte`: `CHECK (((fonte IS NULL) OR ((fonte)::text = ANY ((ARRAY['capes'::character varying, 'fap'::character varying, 'contrapartida_ies'::character varying, 'internacional'::character varying, 'outra'::character varying])::text[]))))`
- `ck_orcamento_instrumento`: `CHECK (((instrumento_repasse IS NULL) OR ((instrumento_repasse)::text = ANY ((ARRAY['descentralizacao_orcamentaria'::character varying, 'transferencia_voluntaria'::character varying, 'auxpe'::character varying, 'ted_simec'::character varying, 'convenio_transfere_gov'::character varying, 'ted'::character varying, 'convenio'::character varying, 'outro'::character varying])::text[]))))`
- `ck_orcamento_missao_parametros_obj`: `CHECK (((missao_parametros IS NULL) OR (jsonb_typeof(missao_parametros) = 'object'::text)))`
- `ck_orcamento_natureza`: `CHECK (((natureza_despesa IS NULL) OR ((natureza_despesa)::text = ANY ((ARRAY['custeio'::character varying, 'missoes'::character varying, 'bolsas'::character varying])::text[]))))`
- `ck_orcamento_papel`: `CHECK (((papel IS NULL) OR (lower((papel)::text) = ANY (ARRAY['coordenadora'::text, 'associada'::text, 'rede'::text]))))`
- `ck_orcamento_recurso_nivel_exclusivo`: `CHECK ((((
CASE
    WHEN (instituicao_id IS NOT NULL) THEN 1
    ELSE 0
END +
CASE
    WHEN (tema_id IS NOT NULL) THEN 1
    ELSE 0
END) +
CASE
    WHEN (projeto_id IS NOT NULL) THEN 1
    ELSE 0
END) = 1))`
- `ck_orcamento_remanejamento_autorizacao`: `CHECK (((permitir_remanejamento = false) OR (autorizacao_previa_capes_numero IS NOT NULL)))`
- `ck_orcamento_rubrica`: `CHECK (((rubrica IS NULL) OR ((rubrica)::text = ANY ((ARRAY['missoes_trabalho'::character varying, 'manutencao_projetos'::character varying, 'acoes_institucionais'::character varying, 'bolsas'::character varying, 'bolsas_mobilidade'::character varying])::text[]))))`
- `ck_orcamento_valores_nao_negativos`: `CHECK ((((aprovado IS NULL) OR (aprovado >= (0)::numeric)) AND ((executado IS NULL) OR (executado >= (0)::numeric)) AND ((solicitado IS NULL) OR (solicitado >= (0)::numeric)) AND ((valor_empenhado IS NULL) OR (valor_empenhado >= (0)::numeric)) AND ((devolvido IS NULL) OR (devolvido >= (0)::numeric))))`

### `orcamento_envelope_linhas` (7 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `envelope_id` | varchar(64) | não | FK → orcamento_envelopes.id |
| `ordem` | integer | não |  |
| `tema` | varchar(255) | sim |  |
| `rubrica` | varchar(64) | sim |  |
| `ano` | integer | sim |  |
| `valor` | numeric(16, 2) | não |  |

### `orcamento_envelopes` (13 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | varchar(64) | não | PK |
| `rede_id` | varchar(64) | não |  |
| `agencia_financiadora` | varchar(128) | não |  |
| `fonte` | varchar(32) | sim |  |
| `fonte_nome` | varchar(128) | sim |  |
| `valor_total_aprovado` | numeric(16, 2) | não |  |
| `vigencia_inicio` | varchar(10) | sim |  |
| `vigencia_fim` | varchar(10) | sim |  |
| `exercicio` | integer | sim |  |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |

### `painel_config` (15 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `rede_id` | varchar(64) | não | PK; FK → redes.id |
| `periodo_inicio` | date | sim |  |
| `periodo_fim` | date | sim |  |
| `atualizado_em` | date | sim |  |
| `rede_nome` | varchar(255) | sim |  |
| `tecnico_capes` | jsonb | sim |  |
| `data_assinatura_termo_outorga` | date | sim |  |
| `data_ata_primeira_reuniao` | date | sim |  |
| `numero_processo_capes` | varchar(32) | sim |  |
| `resultado_final_colocacao` | integer | sim |  |
| `resultado_final_data` | date | sim |  |
| `resultado_final_sei` | varchar(32) | sim |  |
| `resultado_final_arquivo_id` | uuid | sim | FK → arquivos.id |
| `tecnico_capes_nome` | varchar(255) | sim |  |
| `tecnico_capes_email` | varchar(255) | sim |  |

**Constraints `CHECK`:**
- `ck_painel_config_vigencia`: `CHECK (((periodo_inicio IS NULL) OR (periodo_fim IS NULL) OR (periodo_fim > periodo_inicio)))`

### `parceiros_nao_academicos` (22 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies |
| `tema_id` | varchar(128) | não | FK → tema.nome |
| `nome_entidade` | varchar(255) | não |  |
| `tipo_entidade` | varchar(64) | não |  |
| `justificativa` | text | não |  |
| `data_inicio` | date | sim |  |
| `data_fim` | date | sim |  |
| `status` | varchar(32) | não |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `pais` | varchar | sim |  |
| `is_internacional` | boolean | não |  |
| `instrumento_formalizacao` | varchar | sim |  |
| `eixos_atuacao` | array | não |  |
| `ror_id` | varchar(64) | sim |  |
| `ror_nome` | varchar(512) | sim |  |
| `ror_pais` | varchar(128) | sim |  |
| `ror_score` | numeric(6, 3) | sim |  |

**Constraints `CHECK`:**
- `ck_parceiros_status`: `CHECK (((status)::text = ANY ((ARRAY['ativa'::character varying, 'em_prospeccao'::character varying, 'encerrada'::character varying])::text[])))`
- `ck_parceiros_tipo`: `CHECK (((tipo_entidade)::text = ANY ((ARRAY['EMPRESA'::character varying, 'GOVERNO'::character varying, 'TERCEIRO_SETOR'::character varying, 'SOCIEDADE_CIVIL'::character varying, 'POLO_INOVACAO'::character varying, 'POLO_DESENVOLVIMENTO'::character varying, 'INSTITUICAO_CULTURAL'::character varying])::text[])))`

### `pedidos` (33 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não |  |
| `status` | varchar(32) | não |  |
| `ies` | varchar(64) | sim |  |
| `tema` | varchar(255) | sim |  |
| `tema_id` | varchar(255) | sim |  |
| `projeto_id` | varchar(255) | sim |  |
| `rubrica` | varchar(64) | sim |  |
| `item` | varchar(255) | sim |  |
| `item_id` | varchar(128) | sim |  |
| `descricao` | text | sim |  |
| `ano` | integer | sim |  |
| `valor` | numeric(14, 2) | sim |  |
| `valor_aprovado` | numeric(14, 2) | sim |  |
| `meses` | integer | sim |  |
| `data_inicio` | date | sim |  |
| `data_ida` | date | sim |  |
| `data_volta` | date | sim |  |
| `prazo_prestacao` | date | sim |  |
| `destino_pais` | varchar(128) | sim |  |
| `nivel` | varchar(64) | sim |  |
| `beneficiario` | varchar(255) | sim |  |
| `beneficiario_email` | varchar(255) | sim |  |
| `beneficiario_vinculo` | varchar(64) | sim |  |
| `beneficiario_id` | varchar(128) | sim |  |
| `solicitante_uid` | varchar(255) | sim |  |
| `solicitante_nome` | varchar(255) | sim |  |
| `solicitante_email` | varchar(255) | sim |  |
| `prestacao` | jsonb | sim |  |
| `historico` | jsonb | sim |  |
| `dados_extras` | jsonb | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |

### `plano_acao` (39 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id |
| `tema_nome` | varchar(255) | não |  |
| `ies` | varchar(64) | sim |  |
| `numero` | integer | sim |  |
| `titulo` | varchar(255) | sim |  |
| `descricao` | text | sim |  |
| `tipo` | varchar(64) | sim |  |
| `responsavel` | varchar(255) | sim |  |
| `parceiro` | varchar(255) | sim |  |
| `status` | varchar(32) | sim |  |
| `progresso` | integer | sim |  |
| `data_inicio` | date | sim |  |
| `data_fim` | date | sim |  |
| `prazo` | date | sim |  |
| `orcamento` | numeric | sim |  |
| `ods` | array | sim |  |
| `politicas` | array | sim |  |
| `reduz_assimetrias` | boolean | sim |  |
| `justificativa_nao_execucao` | text | sim |  |
| `indicadores` | jsonb | sim |  |
| `justificativa` | text | sim |  |
| `objetivos` | text | sim |  |
| `alinhamento_ods` | jsonb | sim |  |
| `acoes_inclusao` | text | sim |  |
| `indicadores_metas` | jsonb | sim |  |
| `estrategias_comunicacao_externa` | text | sim |  |
| `mecanismos_transferencia_conhecimento` | text | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `ies_participantes` | array | sim |  |
| `marco_ano_avaliacao` | varchar(32) | sim |  |
| `meta_2_ano` | numeric | sim |  |
| `meta_5_ano` | numeric | sim |  |
| `valor_atingido_2_ano` | numeric | sim |  |
| `valor_atingido_5_ano` | numeric | sim |  |
| `meta_1_ano` | numeric | sim |  |
| `meta_3_ano` | numeric | sim |  |
| `valor_atingido_1_ano` | numeric | sim |  |
| `valor_atingido_3_ano` | numeric | sim |  |

**Constraints `CHECK`:**
- `ck_plano_acao_marco`: `CHECK (((marco_ano_avaliacao IS NULL) OR ((marco_ano_avaliacao)::text = ANY ((ARRAY['ano_1'::character varying, 'ano_2_intermediario'::character varying, 'ano_3'::character varying, 'ano_5_final'::character varying])::text[]))))`
- `ck_plano_acao_metas_nao_negativas`: `CHECK ((((meta_1_ano IS NULL) OR (meta_1_ano >= (0)::numeric)) AND ((meta_2_ano IS NULL) OR (meta_2_ano >= (0)::numeric)) AND ((meta_3_ano IS NULL) OR (meta_3_ano >= (0)::numeric)) AND ((meta_5_ano IS NULL) OR (meta_5_ano >= (0)::numeric))))`
- `ck_plano_acao_progresso`: `CHECK (((progresso IS NULL) OR ((progresso >= 0) AND (progresso <= 100))))`

### `plano_acao_pei` (24 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id |
| `ies` | varchar(64) | não |  |
| `papel` | varchar(64) | sim |  |
| `status` | varchar(32) | sim |  |
| `data_envio` | date | sim |  |
| `alinhamento_pdi` | jsonb | sim |  |
| `anuencia` | jsonb | sim |  |
| `pdi_referencia` | jsonb | sim |  |
| `ato_normativo` | varchar(255) | sim |  |
| `ano_inicio` | integer | sim |  |
| `ano_fim` | integer | sim |  |
| `link_publico` | varchar(500) | sim |  |
| `eixos` | jsonb | sim |  |
| `metas_resumo` | text | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `ano_referencia` | integer | sim |  |
| `pdi_inicio` | integer | sim |  |
| `pdi_fim` | integer | sim |  |
| `pdi_link` | varchar(512) | sim |  |
| `anuencia_responsavel_nome` | varchar(255) | sim |  |
| `anuencia_cargo` | varchar(128) | sim |  |
| `anuencia_data` | date | sim |  |
| `anuencia_arquivo_id` | uuid | sim | FK → arquivos.id |

**Constraints `CHECK`:**
- `ck_plano_acao_pei_anos`: `CHECK ((((ano_inicio IS NULL) OR ((ano_inicio >= 2017) AND (ano_inicio <= 2030))) AND ((ano_fim IS NULL) OR ((ano_fim >= 2017) AND (ano_fim <= 2035)))))`
- `ck_plano_acao_pei_papel`: `CHECK (((papel IS NULL) OR (lower((papel)::text) = ANY (ARRAY['coordenadora'::text, 'associada'::text]))))`
- `ck_plano_pei_alinhamento_obj`: `CHECK (((alinhamento_pdi IS NULL) OR (jsonb_typeof(alinhamento_pdi) = 'object'::text)))`
- `ck_plano_pei_anuencia_obj`: `CHECK (((anuencia IS NULL) OR (jsonb_typeof(anuencia) = 'object'::text)))`
- `ck_plano_pei_pdi_ref_obj`: `CHECK (((pdi_referencia IS NULL) OR (jsonb_typeof(pdi_referencia) = 'object'::text)))`

### `plano_governanca` (19 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id |
| `organograma_deliberativo` | text | sim |  |
| `politica_distribuicao_recursos` | text | sim |  |
| `diretrizes_inclusao_assimetrias` | text | sim |  |
| `plano_comunicacao_difusao` | text | sim |  |
| `gestao_riscos_mitigacao` | text | sim |  |
| `contrapartidas_institucionais` | text | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `ano_vigencia` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `compartilhamento_conhecimento_sociedade` | text | sim |  |
| `compartilhamento_praticas_gestao` | text | sim |  |
| `justificativa_composicao_rede` | text | sim |  |
| `responsabilidades_comite_gestor` | text | sim |  |
| `responsabilidades_comite_administrativo` | text | sim |  |
| `responsabilidades_coordenadores_tema` | text | sim |  |
| `controle_monitoramento` | text | sim |  |

### `plano_trabalho_anual` (8 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não |  |
| `nivel` | varchar(32) | não |  |
| `referencia_id` | varchar(128) | sim |  |
| `exercicio` | integer | não |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `aprovado_capes_em` | date | sim |  |
| `criado_em` | timestamp | não |  |

### `ppg_rede` (6 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `rede_id` | varchar | não | PK; FK → painel_config.rede_id |
| `codigo_ppg` | varchar | não | PK |
| `ies` | varchar | sim |  |
| `nome_ppg` | varchar | sim |  |
| `nota_capes` | varchar(16) | sim |  |
| `criado_em` | timestamp | não |  |

### `presencas_estrangeiros` (18 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, ppg_rede.rede_id, tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies |
| `identificador` | varchar(128) | sim |  |
| `nome` | varchar(255) | não |  |
| `categoria` | varchar(64) | não |  |
| `pais_origem` | varchar(128) | não |  |
| `tipo_vinculo` | varchar(64) | não |  |
| `is_mobilidade_formal` | boolean | não |  |
| `data_inicio` | date | não |  |
| `data_fim` | date | sim |  |
| `observacao` | text | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `ppg_id` | varchar | sim | FK → ppg_rede.codigo_ppg |

**Constraints `CHECK`:**
- `ck_presencas_tipo_vinculo`: `CHECK (((tipo_vinculo IS NULL) OR ((tipo_vinculo)::text = ANY ((ARRAY['contratado'::character varying, 'pos_doc'::character varying, 'matriculado'::character varying, 'cooperacao_sem_bolsa'::character varying, 'visitante_convidado'::character varying, 'mobilidade_formal'::character varying, 'outro'::character varying])::text[]))))`
- `presencas_estrangeiros_categoria_check`: `CHECK (((categoria)::text = ANY ((ARRAY['docente'::character varying, 'pesquisador'::character varying, 'tecnico'::character varying, 'pos_graduando'::character varying])::text[])))`

### `prestacao_contas_gestor` (9 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não |  |
| `membro_comite_id` | uuid | sim | FK → membros_comite.id |
| `periodo_inicio` | date | sim |  |
| `periodo_fim` | date | sim |  |
| `data_envio` | date | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `observacoes` | text | sim |  |
| `criado_em` | timestamp | não |  |

### `producoes_impacto_sociedade` (15 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `parceiro_id` | uuid | sim | FK → parceiros_nao_academicos.id |
| `nome_parceiro` | varchar(255) | sim |  |
| `titulo` | varchar(500) | não |  |
| `tipo_producao` | varchar(64) | sim |  |
| `impacto_gerado` | text | sim |  |
| `ano` | integer | sim |  |
| `autores` | text | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `producao_origem_id` | uuid | sim | FK → producoes_intelectuais.id (UNIQUE; espelhamento D6→D7) |

### `producoes_intelectuais` (31 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, ppg_rede.rede_id, tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies |
| `tema_id` | varchar(128) | não | FK → tema.nome |
| `fase_projeto` | varchar(32) | não |  |
| `categoria` | varchar(32) | não |  |
| `subtipo` | varchar(64) | sim |  |
| `titulo` | varchar(500) | não |  |
| `is_destaque_impacto` | boolean | não |  |
| `descricao` | text | sim |  |
| `resultados_obtidos_esperados` | text | sim |  |
| `impactos_obtidos_esperados` | text | sim |  |
| `agencias_fomentadoras` | varchar(255) | sim |  |
| `possui_credito_capes` | boolean | não |  |
| `registrado_lattes_inpi` | boolean | não |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `ano` | integer | sim |  |
| `doi` | varchar(255) | sim |  |
| `veiculo` | varchar(500) | sim |  |
| `issn_isbn` | varchar(64) | sim |  |
| `coautores_estrangeiros` | text | sim |  |
| `paises_coautores` | array | sim |  |
| `ppg_id` | varchar(128) | sim | FK → ppg_rede.codigo_ppg |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `tipo_manual` | varchar(32) | sim |  |
| `is_veiculo_internacional` | boolean | não |  |
| `pais_veiculo` | varchar(128) | sim |  |
| `texto_credito_capes` | text | sim |  |
| `idioma_credito` | varchar(16) | sim |  |
| `parceiro_id` | uuid | sim | FK → parceiros_nao_academicos.id |

**Constraints `CHECK`:**
- `ck_producoes_credito_capes_execucao`: `CHECK ((((fase_projeto)::text <> 'EXECUCAO_VIGENCIA'::text) OR (possui_credito_capes = true)))`
- `ck_producoes_criterio_d6`: `CHECK (((tipo_manual IS NULL) OR (is_veiculo_internacional = true) OR (NULLIF(TRIM(BOTH FROM coautores_estrangeiros), ''::text) IS NOT NULL) OR ((paises_coautores IS NOT NULL) AND (NOT (paises_coautores <@ ARRAY['BR'::character varying])))))`
- `ck_producoes_subtipo`: `CHECK (((subtipo IS NULL) OR ((subtipo)::text = ANY ((ARRAY['artigo'::character varying, 'capitulo'::character varying, 'livro'::character varying, 'anais'::character varying, 'patente'::character varying, 'software'::character varying, 'produto_tecnologico'::character varying, 'relatorio_tecnico'::character varying, 'curadoria'::character varying, 'exposicao'::character varying, 'obra_artistica'::character varying, 'apresentacao_artistica'::character varying, 'dissertacao'::character varying, 'tese'::character varying, 'outro'::character varying])::text[]))))`
- `ck_producoes_tipo_manual`: `CHECK (((tipo_manual IS NULL) OR ((tipo_manual)::text = ANY ((ARRAY['ARTISTICO_CULTURAL'::character varying, 'BIBLIOGRAFICA'::character varying, 'TECNICA'::character varying, 'TRABALHO_DE_CONCLUSAO'::character varying])::text[]))))`
- `producoes_intelectuais_categoria_check`: `CHECK (((categoria)::text = ANY ((ARRAY['CIENTIFICA'::character varying, 'TECNOLOGICA'::character varying, 'IMPACTO_SOCIEDADE'::character varying, 'DIVULGACAO'::character varying])::text[])))`
- `producoes_intelectuais_fase_projeto_check`: `CHECK (((fase_projeto)::text = ANY ((ARRAY['DIAGNOSTICO_2017_2024'::character varying, 'EXECUCAO_VIGENCIA'::character varying])::text[])))`

### `projeto` (30 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | varchar(128) | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id, ppg_rede.rede_id, tema.rede_id |
| `tema_id` | varchar(128) | não | FK → tema.nome |
| `titulo` | varchar(255) | não |  |
| `descricao` | text | sim |  |
| `coordenador` | varchar(255) | sim |  |
| `ies_executora` | varchar(64) | sim |  |
| `status` | varchar(32) | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `coordenador_cpf` | varchar(14) | sim |  |
| `coordenador_beneficiario_id` | uuid | sim | FK → beneficiarios.id |
| `data_titulacao_doutorado` | date | sim |  |
| `regime_vinculo` | varchar(32) | sim |  |
| `ppg_vinculado` | varchar(64) | sim | FK → ppg_rede.codigo_ppg |
| `declaracao_nacionalidade` | boolean | sim |  |
| `declaracao_militar` | boolean | sim |  |
| `declaracao_eleitoral` | boolean | sim |  |
| `declaracao_sem_impedimento_saida` | boolean | sim |  |
| `declaracao_sem_restricao_cadin` | boolean | sim |  |
| `declaracao_adimplente_capes` | boolean | sim |  |
| `vigencia_inicio` | date | sim |  |
| `vigencia_fim` | date | sim |  |
| `numero_auxpe` | varchar(64) | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `declaracao_saude` | boolean | não |  |
| `evento_impeditivo_data` | date | sim |  |
| `evento_impeditivo_tipo` | varchar(64) | sim |  |
| `data_comunicacao_capes` | date | sim |  |
| `coordenador_cpf_hash` | varchar(64) | sim |  |

**Constraints `CHECK`:**
- `ck_projeto_regime_vinculo`: `CHECK (((regime_vinculo IS NULL) OR ((regime_vinculo)::text = 'efetivo_permanente'::text)))`

### `projetos_cooperacao_academica` (23 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, ppg_rede.rede_id, tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies |
| `ppg_id` | varchar(64) | sim | FK → ppg_rede.codigo_ppg |
| `nome_projeto` | varchar(255) | não |  |
| `fomento` | varchar(64) | não |  |
| `ies_estrangeira_parceira` | varchar(255) | não |  |
| `pais_parceiro` | varchar(128) | sim |  |
| `data_inicio` | date | sim |  |
| `data_assinatura` | date | sim |  |
| `data_fim` | date | sim |  |
| `descricao` | text | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `ano_inicio` | integer | sim |  |
| `status` | varchar(32) | sim |  |
| `valor_captado` | numeric | sim |  |
| `moeda` | varchar(16) | sim |  |
| `regiao_geografica` | varchar(32) | sim |  |
| `is_brics` | boolean | não |  |

**Constraints `CHECK`:**
- `ck_projetos_coop_regiao`: `CHECK (((regiao_geografica IS NULL) OR ((regiao_geografica)::text = ANY ((ARRAY['AFRICA'::character varying, 'AMERICA_NORTE'::character varying, 'AMERICA_LATINA_CARIBE'::character varying, 'ASIA'::character varying, 'EUROPA'::character varying, 'OCEANIA'::character varying])::text[]))))`
- `ck_projetos_cooperacao_data`: `CHECK (((data_inicio IS NOT NULL) OR (data_assinatura IS NOT NULL)))`
- `ck_projetos_cooperacao_valor_nao_negativo`: `CHECK (((valor_captado IS NULL) OR (valor_captado >= (0)::numeric)))`
- `projetos_cooperacao_academica_fomento_check`: `CHECK (((fomento)::text = ANY ((ARRAY['nacional'::character varying, 'internacional'::character varying, 'ambos'::character varying])::text[])))`

### `propriedade_intelectual` (27 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id, tema.rede_id |
| `ies` | varchar(64) | sim |  |
| `projeto_id` | varchar(128) | sim | FK → projeto.id |
| `tipo` | varchar(64) | sim |  |
| `titulo` | varchar(500) | não |  |
| `numero_deposito` | varchar(128) | sim |  |
| `data_deposito` | date | sim |  |
| `orgao` | varchar(128) | sim |  |
| `pais` | varchar(128) | sim |  |
| `status` | varchar(64) | sim |  |
| `vantagens_auferidas` | text | sim |  |
| `data_comunicacao_capes` | date | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `valor_custo_deposito` | numeric(14, 2) | sim |  |
| `valor_custo_manutencao` | numeric(14, 2) | sim |  |
| `fonte_custeio` | varchar(32) | sim |  |
| `percentual_participacao_criadores` | numeric(5, 2) | sim |  |
| `norma_interna_referencia` | varchar(255) | sim |  |
| `valor_ganho_economico` | numeric(14, 2) | sim |  |
| `registrado_lattes` | boolean | não |  |
| `data_comunicacao_licenciamento` | date | sim |  |
| `possui_credito_capes` | boolean | não |  |

**Constraints `CHECK`:**
- `ck_pi_fonte_custeio`: `CHECK (((fonte_custeio IS NULL) OR ((fonte_custeio)::text = ANY ((ARRAY['capes'::character varying, 'fap'::character varying, 'contrapartida_ies'::character varying, 'internacional'::character varying, 'outra'::character varying])::text[]))))`
- `ck_pi_percentual_criadores`: `CHECK (((percentual_participacao_criadores IS NULL) OR ((percentual_participacao_criadores >= (0)::numeric) AND (percentual_participacao_criadores <= (100)::numeric))))`
- `ck_pi_status`: `CHECK (((status IS NULL) OR ((status)::text = ANY ((ARRAY['depositado'::character varying, 'concedido'::character varying, 'licenciado'::character varying, 'comercializado'::character varying])::text[]))))`
- `ck_pi_tipo`: `CHECK (((tipo IS NULL) OR ((tipo)::text = ANY ((ARRAY['patente_invencao'::character varying, 'modelo_utilidade'::character varying, 'desenho_industrial'::character varying, 'programa_computador'::character varying, 'cultivar'::character varying, 'topografia'::character varying, 'marca'::character varying])::text[]))))`
- `ck_pi_valores_nao_negativos`: `CHECK ((((valor_custo_deposito IS NULL) OR (valor_custo_deposito >= (0)::numeric)) AND ((valor_custo_manutencao IS NULL) OR (valor_custo_manutencao >= (0)::numeric)) AND ((valor_ganho_economico IS NULL) OR (valor_ganho_economico >= (0)::numeric))))`

### `receitas_scraping` (12 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `dominio` | varchar(255) | não | PK |
| `estrategia` | varchar(16) | não |  |
| `padroes_ppg` | array | sim |  |
| `catalogo_url` | varchar(1024) | sim |  |
| `catalogo_regex_link` | text | sim |  |
| `deteccao` | varchar(16) | sim |  |
| `rotas_idioma` | array | sim |  |
| `seletor_link_idioma` | text | sim |  |
| `observacao` | text | sim |  |
| `validada_em` | timestamp | sim |  |
| `ppgs_atendidos` | integer | sim |  |
| `ativa` | boolean | não |  |

### `rede_parametros_orcamentarios` (13 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `rede_id` | varchar | não | PK; FK → painel_config.rede_id |
| `qtd_ies` | integer | não |  |
| `porte_agregado_ppgs` | integer | não |  |
| `porte_agregado_limitado` | integer | não |  |
| `teto_anual` | numeric(16, 2) | não |  |
| `teto_total_4_anos` | numeric(16, 2) | não |  |
| `valor_solicitado` | numeric(16, 2) | sim |  |
| `valor_aprovado` | numeric(16, 2) | sim |  |
| `percentual_reducao` | numeric(5, 2) | sim |  |
| `data_readequacao` | date | sim |  |
| `arquivo_readequacao_id` | uuid | sim | FK → arquivos.id |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |

**Constraints `CHECK`:**
- `ck_rede_param_porte_200`: `CHECK ((porte_agregado_limitado <= 200))`
- `ck_rede_param_reducao_30`: `CHECK (((percentual_reducao IS NULL) OR (percentual_reducao <= (30)::numeric)))`
- `ck_rede_param_tetos_nao_negativos`: `CHECK ((((teto_anual IS NULL) OR (teto_anual >= (0)::numeric)) AND ((teto_total_4_anos IS NULL) OR (teto_total_4_anos >= (0)::numeric))))`

### `redes` (6 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | varchar(64) | não | PK |
| `nome` | varchar(255) | não |  |
| `ativa` | boolean | sim |  |
| `config` | jsonb | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |

### `redes_internacionais` (18 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(128) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, ppg_rede.rede_id, tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies |
| `ppg_id` | varchar(128) | sim | FK → ppg_rede.codigo_ppg |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `nome_rede` | varchar(500) | não |  |
| `sigla` | varchar(64) | sim |  |
| `pais_sede` | varchar(128) | sim |  |
| `regiao_geografica` | varchar(64) | sim |  |
| `is_brics` | boolean | não |  |
| `papel_ies` | varchar(64) | não |  |
| `qtd_paises` | integer | sim |  |
| `ano_ingresso` | integer | sim |  |
| `ano` | integer | sim |  |
| `status` | varchar(32) | não |  |
| `evidencia_arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |

**Constraints `CHECK`:**
- `ck_redes_int_papel_ies`: `CHECK (((papel_ies IS NULL) OR ((papel_ies)::text = ANY ((ARRAY['coordenadora'::character varying, 'membro_pleno'::character varying, 'membro_associado'::character varying, 'observadora'::character varying])::text[]))))`

### `relatorios_prestacao_contas` (23 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id, tema.rede_id |
| `tipo_relatorio` | varchar(64) | não |  |
| `ano_referencia` | integer | sim |  |
| `titulo` | varchar(255) | sim |  |
| `prazo_limite` | date | sim |  |
| `status` | varchar(32) | não |  |
| `conteudo` | jsonb | não |  |
| `percentual_completude` | numeric(5, 2) | não |  |
| `campos_preenchidos` | integer | não |  |
| `campos_totais` | integer | não |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `ies` | varchar(64) | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `chave` | varchar(64) | sim |  |
| `data_envio` | date | sim |  |
| `protocolo_sei` | varchar(64) | sim |  |
| `percentual_metas_cumpridas` | numeric(5, 2) | sim |  |
| `justificativa_nao_execucao` | text | sim |  |
| `parecer_capes` | text | sim |  |
| `pendencias` | jsonb | sim |  |

**Constraints `CHECK`:**
- `ck_relatorios_tipo`: `CHECK (((tipo_relatorio)::text = ANY ((ARRAY['PRESTACAO_CONTAS_ANUAL'::character varying, 'PRESTACAO_CONTAS_FINAL'::character varying, 'PRESTACAO_CONTAS_FINANCEIRA'::character varying, 'RELATORIO_ANUAL_MONITORAMENTO'::character varying, 'AVALIACAO_INTERMEDIARIA'::character varying, 'AVALIACAO_FINAL'::character varying, 'INDICADORES_EVOLUCAO'::character varying])::text[])))`
- `relatorios_prestacao_contas_status_check`: `CHECK (((status)::text = ANY ((ARRAY['PENDENTE'::character varying, 'EM_PREENCHIMENTO'::character varying, 'CONCLUIDO'::character varying, 'ENVIADO'::character varying, 'APROVADO'::character varying])::text[])))`

### `repasse_parcelas` (7 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `repasse_id` | uuid | não | FK → repasses.id |
| `exercicio` | integer | não |  |
| `valor_previsto` | numeric(15, 2) | não |  |
| `valor_liberado` | numeric(15, 2) | não |  |
| `data_liberacao` | date | sim |  |
| `criado_em` | timestamp | não |  |

### `repasses` (30 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id, tema.rede_id |
| `ies` | varchar(64) | sim |  |
| `numero_auxpe` | varchar(128) | sim |  |
| `numero_processo` | varchar(128) | sim |  |
| `situacao` | varchar(64) | sim |  |
| `tipo_instrumento` | varchar(64) | sim |  |
| `valor_repassado` | numeric(14, 2) | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `tema_id` | varchar | sim | FK → tema.nome |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `chave` | varchar(128) | sim |  |
| `fonte` | varchar(32) | sim |  |
| `projeto_id` | varchar | sim |  |
| `vigencia_inicio` | date | sim |  |
| `vigencia_fim` | date | sim |  |
| `prazo_prestacao_contas` | date | sim |  |
| `parcelas` | jsonb | sim |  |
| `cronograma_desembolso` | jsonb | sim |  |
| `anexos_formalizacao` | jsonb | sim |  |
| `historico` | jsonb | sim |  |
| `data_repasse` | date | sim |  |
| `valor_bruto` | numeric(15, 2) | sim |  |
| `valor_liquido` | numeric(15, 2) | sim |  |
| `numero_ordem_bancaria` | varchar(64) | sim |  |
| `habilitacao_exterior_ate` | date | sim |  |

**Constraints `CHECK`:**
- `ck_repasses_ano`: `CHECK (((ano IS NULL) OR ((ano >= 2026) AND (ano <= 2029))))`
- `ck_repasses_instrumento`: `CHECK (((tipo_instrumento IS NULL) OR ((tipo_instrumento)::text = ANY ((ARRAY['auxpe'::character varying, 'ted_simec'::character varying, 'convenio_transfere_gov'::character varying, 'descentralizacao_orcamentaria'::character varying, 'ted'::character varying, 'convenio'::character varying, 'outro'::character varying])::text[]))))`
- `ck_repasses_situacao`: `CHECK (((situacao IS NULL) OR ((situacao)::text = ANY ((ARRAY['em_preenchimento'::character varying, 'previsto'::character varying, 'empenhado'::character varying, 'liquidado'::character varying, 'pago'::character varying, 'repassado'::character varying, 'em_execucao'::character varying, 'prestacao_contas'::character varying, 'aprovado'::character varying, 'cancelado'::character varying, 'devolvido'::character varying, 'arquivado'::character varying])::text[]))))`
- `ck_repasses_valor_nao_negativo`: `CHECK (((valor_repassado IS NULL) OR (valor_repassado >= (0)::numeric)))`

### `reuniao_participantes` (8 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `reuniao_id` | uuid | não | FK → reunioes.id |
| `membro_comite_id` | uuid | sim | FK → membros_comite.id |
| `nome` | varchar(255) | não |  |
| `instituicao_id` | varchar(64) | sim |  |
| `papel` | varchar(64) | sim |  |
| `presente` | boolean | não |  |
| `criado_em` | timestamp | não |  |

### `reunioes` (15 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id, tema.rede_id |
| `ies` | varchar(64) | sim |  |
| `instancia` | varchar(128) | sim |  |
| `data` | date | sim |  |
| `primeira_reuniao` | boolean | sim |  |
| `pauta` | text | sim |  |
| `participantes` | jsonb | sim |  |
| `deliberacoes` | text | sim |  |
| `data_envio_capes` | date | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `tema_id` | varchar | sim | FK → tema.nome |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |

**Constraints `CHECK`:**
- `ck_reunioes_instancia`: `CHECK (((instancia IS NULL) OR ((instancia)::text = ANY ((ARRAY['comite_gestor'::character varying, 'comite_administrativo'::character varying, 'coordenacao_tema'::character varying, 'assembleia_rede'::character varying, 'outro'::character varying])::text[]))))`

### `riscos` (16 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, tema.rede_id |
| `instituicao_id` | varchar(64) | sim | FK → diagnostico_ies.ies |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `ano_referencia` | integer | sim |  |
| `titulo` | varchar(500) | não |  |
| `categoria` | varchar(64) | sim |  |
| `probabilidade` | varchar(32) | sim |  |
| `impacto` | varchar(32) | sim |  |
| `responsavel` | varchar(255) | sim |  |
| `status` | varchar(32) | sim |  |
| `mitigacao` | text | sim |  |
| `prazo_mitigacao` | date | sim |  |
| `evidencia_arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |

**Constraints `CHECK`:**
- `ck_riscos_impacto`: `CHECK (((impacto IS NULL) OR ((impacto)::text = ANY ((ARRAY['baixo'::character varying, 'medio'::character varying, 'alto'::character varying])::text[]))))`
- `ck_riscos_probabilidade`: `CHECK (((probabilidade IS NULL) OR ((probabilidade)::text = ANY ((ARRAY['baixa'::character varying, 'media'::character varying, 'alta'::character varying])::text[]))))`

### `solicitacoes_capes` (13 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar | não | FK → painel_config.rede_id |
| `projeto_id` | varchar | sim | FK → projeto.id |
| `bolsa_id` | uuid | sim | FK → bolsas_mobilidade.id |
| `tipo` | varchar(64) | não |  |
| `descricao` | text | sim |  |
| `data_solicitacao` | date | não |  |
| `prazo` | date | não |  |
| `data_resposta` | date | sim |  |
| `status` | varchar(32) | não |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_em` | timestamp | não |  |
| `atualizado_em` | timestamp | não |  |

### `solicitacoes_comite_gestor` (10 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não |  |
| `email` | varchar(255) | não |  |
| `nome` | varchar(255) | não |  |
| `ies` | varchar(64) | sim |  |
| `cargo` | varchar(255) | sim |  |
| `papel` | varchar(32) | não |  |
| `documento` | varchar(255) | sim |  |
| `status` | varchar(32) | não |  |
| `criado_em` | timestamp | sim |  |

### `tema` (24 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `nome` | varchar(255) | não | PK |
| `rede_id` | varchar(64) | não | PK; FK → painel_config.rede_id |
| `numero` | integer | sim |  |
| `coordenador` | varchar(255) | sim |  |
| `coordenador_id` | uuid | sim | FK → membros_comite.id |
| `ods` | array | sim |  |
| `politicas` | array | sim |  |
| `coordenadores` | jsonb | sim |  |
| `grandes_areas` | array | sim |  |
| `ies_participantes` | array | sim |  |
| `justificativa` | text | sim |  |
| `objetivos` | text | sim |  |
| `ppgs` | jsonb | sim |  |
| `coordenador_cpf` | varchar(14) | sim |  |
| `coordenador_regime_vinculo` | varchar(32) | sim |  |
| `coordenador_ppg` | varchar(64) | sim |  |
| `coordenador_aposentado` | boolean | não |  |
| `ano_referencia` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `indicado_por_reuniao_id` | uuid | sim | FK → reunioes.id |
| `coordenador_data_titulacao` | date | sim |  |
| `coordenador_declaracao_cadin` | boolean | sim |  |
| `coordenador_adimplente_capes` | boolean | sim |  |
| `numero_auxpe` | varchar(64) | sim |  |

**Constraints `CHECK`:**
- `ck_tema_coordenador_aposentado`: `CHECK ((coordenador_aposentado = false))`
- `ck_tema_coordenador_regime`: `CHECK (((coordenador_regime_vinculo IS NULL) OR ((coordenador_regime_vinculo)::text = ANY ((ARRAY['efetivo_permanente'::character varying, 'substituto'::character varying, 'visitante'::character varying, 'voluntario'::character varying, 'temporario'::character varying, 'aposentado'::character varying])::text[]))))`
- `ck_tema_ods`: `CHECK (((ods IS NULL) OR (ods <@ ARRAY[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17])))`

### `tema_ppg` (24 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id |
| `tema_nome` | varchar(255) | não |  |
| `ies` | varchar(64) | não |  |
| `codigo_ppg` | varchar(64) | não |  |
| `nome_ppg` | varchar(255) | sim |  |
| `nota` | varchar(2) | não |  |
| `is_ies_coordenadora` | boolean | não |  |
| `area_avaliacao` | varchar(255) | sim |  |
| `modalidade` | varchar(64) | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `situacao_ppg` | varchar(24) | não |  |
| `natureza_ppg` | varchar(16) | sim |  |
| `is_ppg_em_rede` | boolean | não |  |
| `ies_representante_sucupira` | varchar(64) | sim |  |
| `quadrienio_referencia` | varchar(16) | sim |  |
| `elegivel_fomento` | boolean | não |  |
| `status_validacao_quadrienal` | varchar(16) | não |  |
| `comprovante_quadrienal_id` | uuid | sim | FK → arquivos.id |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `declaracao_sem_sombreamento` | boolean | não |  |
| `municipio_ppg` | varchar(255) | sim |  |
| `uf_ppg` | varchar(2) | sim |  |
| `idhm_municipio` | numeric(5, 4) | sim |  |
| `idhm_ate_0699` | boolean | sim |  |

**Constraints `CHECK`:**
- `ck_tema_ppg_elegivel_nota_a`: `CHECK ((((nota)::text <> 'A'::text) OR (elegivel_fomento = false) OR (((status_validacao_quadrienal)::text = 'validado'::text) AND (comprovante_quadrienal_id IS NOT NULL))))`
- `ck_tema_ppg_status_quadrienal`: `CHECK (((status_validacao_quadrienal)::text = ANY ((ARRAY['pendente'::character varying, 'validado'::character varying, 'reprovado'::character varying])::text[])))`
- `ck_tema_ppg_em_funcionamento`: `CHECK (((situacao_ppg)::text = 'em_funcionamento'::text))`
- `ck_tema_ppg_modalidade`: `CHECK (((modalidade IS NULL) OR (upper((modalidade)::text) = ANY (ARRAY['ACADEMICO'::text, 'PROFISSIONAL'::text, 'MESTRADO'::text, 'DOUTORADO'::text, 'AMBOS'::text]))))`
- `ck_tema_ppg_natureza`: `CHECK (((natureza_ppg IS NULL) OR ((natureza_ppg)::text = ANY ((ARRAY['ACADEMICO'::character varying, 'PROFISSIONAL'::character varying])::text[]))))`
- `ck_tema_ppg_nota`: `CHECK (((nota)::text = ANY ((ARRAY['A'::character varying, '3'::character varying, '4'::character varying, '5'::character varying, '6'::character varying, '7'::character varying])::text[])))`
- `ck_tema_ppg_situacao`: `CHECK (((situacao_ppg)::text = ANY ((ARRAY['em_funcionamento'::character varying, 'em_desativacao'::character varying, 'desativado'::character varying])::text[])))`

### `termos` (30 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id, tema.rede_id |
| `ies` | varchar(64) | sim |  |
| `tipo` | varchar(64) | sim |  |
| `numero_processo` | varchar(128) | sim |  |
| `parte_tipo` | varchar(64) | sim |  |
| `parte_id` | varchar(255) | sim |  |
| `data_assinatura` | date | sim |  |
| `local_assinatura` | varchar(255) | sim |  |
| `vigencia_inicio` | date | sim |  |
| `vigencia_fim` | date | sim |  |
| `data_envio_capes` | date | sim |  |
| `codigo_validacao_capes` | varchar(128) | sim |  |
| `status` | varchar(32) | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `tema_id` | varchar | sim | FK → tema.nome |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `assinatura_dirigente_maximo` | boolean | não |  |
| `assinatura_pro_reitor` | boolean | não |  |
| `nome_dirigente` | varchar(160) | sim |  |
| `data_assinatura_dirigente` | date | sim |  |
| `nome_pro_reitor` | varchar(160) | sim |  |
| `data_assinatura_pro_reitor` | date | sim |  |
| `data_envio_pela_capes` | date | sim |  |
| `projeto_id` | varchar(128) | sim |  |
| `beneficiario_id` | uuid | sim | FK → beneficiarios.id |
| `bolsa_id` | uuid | sim | FK → bolsas_mobilidade.id |
| `ies_parte` | varchar(64) | sim |  |

**Constraints `CHECK`:**
- `ck_termos_adesao_dupla_assinatura`: `CHECK ((((tipo)::text !~~ 'adesao%'::text) OR ((status)::text <> ALL ((ARRAY['assinado'::character varying, 'enviado'::character varying, 'vigente'::character varying])::text[])) OR (assinatura_dirigente_maximo AND assinatura_pro_reitor)))`
- `ck_termos_coerencia`: `CHECK (((tipo IS NULL) OR (parte_tipo IS NULL) OR (((tipo)::text ~~ 'adesao%'::text) AND ((parte_tipo)::text = 'ies'::text)) OR (((tipo)::text = 'outorga_projeto'::text) AND ((parte_tipo)::text = 'projeto'::text)) OR (((tipo)::text ~~ 'outorga_bolsista%'::text) AND ((parte_tipo)::text = 'beneficiario'::text)) OR (((tipo)::text = ANY ((ARRAY['outorga_comite_gestor'::character varying, 'instrumento_repasse_institucional'::character varying])::text[])) AND ((parte_tipo)::text = ANY ((ARRAY['ies'::character varying, 'comite'::character varying, 'rede'::character varying])::text[])))))`
- `ck_termos_parte_tipo`: `CHECK (((parte_tipo IS NULL) OR ((parte_tipo)::text = ANY ((ARRAY['ies'::character varying, 'projeto'::character varying, 'beneficiario'::character varying, 'comite_gestor'::character varying])::text[]))))`
- `ck_termos_tipo`: `CHECK (((tipo IS NULL) OR ((tipo)::text = ANY ((ARRAY['adesao_coordenadora'::character varying, 'adesao_associada'::character varying, 'outorga_projeto'::character varying, 'outorga_bolsista_exterior'::character varying, 'outorga_bolsista_brasil'::character varying, 'outorga_comite_gestor'::character varying, 'instrumento_repasse_institucional'::character varying])::text[]))))`

### `usuarios` (8 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `google_id` | varchar(128) | sim |  |
| `email` | varchar(255) | não |  |
| `nome` | varchar(255) | sim |  |
| `foto` | varchar(512) | sim |  |
| `plataforma` | boolean | sim |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |

### `visibilidade_internacional` (21 colunas)

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(128) | não | FK → diagnostico_ies.rede_id, painel_config.rede_id, ppg_rede.rede_id, tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies |
| `ppg_id` | varchar(128) | sim | FK → ppg_rede.codigo_ppg |
| `tema_id` | varchar(128) | sim | FK → tema.nome |
| `tipo_registro` | varchar(64) | não |  |
| `titulo` | varchar(500) | não |  |
| `entidade_organizadora` | varchar(255) | sim |  |
| `pais` | varchar(128) | sim |  |
| `regiao_geografica` | varchar(64) | sim |  |
| `is_brics` | boolean | não |  |
| `cidade` | varchar(128) | sim |  |
| `data_evento` | date | sim |  |
| `ano` | integer | sim |  |
| `papel_participacao` | varchar(128) | sim |  |
| `publico_estimado` | integer | sim |  |
| `descricao` | text | sim |  |
| `evidencia_arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `categoria_participante` | varchar(24) | sim |  |

**Constraints `CHECK`:**
- `ck_visibilidade_cat_part`: `CHECK (((categoria_participante IS NULL) OR ((categoria_participante)::text = ANY ((ARRAY['pos_graduando'::character varying, 'docente'::character varying, 'pesquisador'::character varying, 'gestor'::character varying, 'tecnico'::character varying])::text[]))))`
- `ck_visibilidade_papel_participacao`: `CHECK (((papel_participacao IS NULL) OR ((papel_participacao)::text = ANY ((ARRAY['palestrante'::character varying, 'conferencista'::character varying, 'organizador'::character varying, 'moderador'::character varying, 'debatedor'::character varying, 'expositor'::character varying, 'autor'::character varying, 'outro'::character varying])::text[]))))`
