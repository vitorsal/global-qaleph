# INVENTÁRIO ATUALIZADO 3 — AUDITORIA E RADIOGRAFIA INTEGRAL DO REPOSITÓRIO

> Documento gerado em modo **somente leitura** a partir de inspeção estática integral do código-fonte (`app/`, `public/`).

---

## 1. Banco de Dados, Models ORM e Migrations (`app/models/`, `app/db/migrations/versions/`, `app/main.py`)

### 1.1. Tabelas ORM Ativas

#### `Arquivo` → tabela `arquivos` (`app/models/arquivo.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `-` | `True` |
| `nome_original` | `String(500)` | `False` | `-` | `-` | `False` |
| `caminho_relativo` | `String(500)` | `False` | `-` | `[UNIQUE]` | `False` |
| `mime_type` | `String(255)` | `False` | `'application/octet-stream'` | `-` | `False` |
| `tamanho_bytes` | `BigInteger` | `False` | `-` | `-` | `False` |
| `data_upload` | `DateTime(timezone=True)` | `False` | `agora_utc` | `-` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(Index('idx_arquivos_data_upload', 'data_upload'),)`

#### `EventoIaH` → tabela `eventos_iah` (`app/models/casa.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `instituicao_id` | `String` | `False` | `-` | `-` | `False` |
| `titulo` | `String` | `False` | `-` | `-` | `False` |
| `tipo_evento` | `String` | `False` | `-` | `-` | `False` |
| `data_realizacao` | `Date` | `False` | `-` | `-` | `False` |
| `descricao` | `Text` | `False` | `-` | `-` | `False` |
| `publico_estimado` | `Integer` | `False` | `0` | `-` | `False` |
| `publico_internacional` | `Integer` | `False` | `0` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(CheckConstraint("tipo_evento IN ('seminario', 'congresso', 'conferencia', 'reuniao_rede', 'aula_magna', 'coloquio')", name='ck_eventos_iah_tipo_evento'), CheckConstraint('publico_estimado >= 0', name='ck_eventos_iah_publico_estimado'), CheckConstraint('publico_internacional >= 0', name='ck_eventos_iah_publico_internacional'))`

#### `PresencaEstrangeiro` → tabela `presencas_estrangeiros` (`app/models/casa.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `instituicao_id` | `String` | `False` | `-` | `-` | `False` |
| `identificador` | `String` | `True` | `-` | `-` | `False` |
| `nome` | `String` | `False` | `-` | `-` | `False` |
| `categoria` | `String` | `False` | `-` | `-` | `False` |
| `pais_origem` | `String` | `False` | `-` | `-` | `False` |
| `tipo_vinculo` | `String` | `False` | `-` | `-` | `False` |
| `is_mobilidade_formal` | `Boolean` | `False` | `False` | `-` | `False` |
| `data_inicio` | `Date` | `False` | `-` | `-` | `False` |
| `data_fim` | `Date` | `True` | `-` | `-` | `False` |
| `observacao` | `Text` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(CheckConstraint("categoria IN ('docente', 'pesquisador', 'tecnico', 'pos_graduando')", name='ck_presencas_estrangeiros_categoria'),)`

#### `ProjetoCooperacaoAcademica` → tabela `projetos_cooperacao_academica` (`app/models/cooperacao.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `instituicao_id` | `String` | `False` | `-` | `-` | `False` |
| `ppg_id` | `String` | `True` | `-` | `-` | `False` |
| `nome_projeto` | `String` | `False` | `-` | `-` | `False` |
| `fomento` | `String` | `False` | `-` | `-` | `False` |
| `ies_estrangeira_parceira` | `String` | `False` | `-` | `-` | `False` |
| `pais_parceiro` | `String` | `True` | `-` | `-` | `False` |
| `data_inicio` | `Date` | `True` | `-` | `-` | `False` |
| `data_assinatura` | `Date` | `True` | `-` | `-` | `False` |
| `data_fim` | `Date` | `True` | `-` | `-` | `False` |
| `descricao` | `Text` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `ano_inicio` | `Integer` | `True` | `-` | `-` | `False` |
| `status` | `String` | `True` | `'ativo'` | `-` | `False` |
| `valor_captado` | `Numeric` | `True` | `-` | `-` | `False` |
| `moeda` | `String` | `True` | `'BRL'` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(CheckConstraint("fomento IN ('nacional', 'internacional', 'ambos')", name='ck_projetos_cooperacao_fomento'), CheckConstraint('data_inicio IS NOT NULL OR data_assinatura IS NOT NULL', name='ck_projetos_cooperacao_data'))`

#### `AcordoCooperacao` → tabela `acordos_cooperacao` (`app/models/cooperacao.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `instituicao_id` | `String` | `False` | `-` | `-` | `False` |
| `nome_parceiro` | `String` | `False` | `-` | `-` | `False` |
| `pais` | `String` | `False` | `-` | `-` | `False` |
| `regiao_geografica` | `String` | `False` | `-` | `-` | `False` |
| `is_brics` | `Boolean` | `False` | `False (server: text('false'))` | `-` | `False` |
| `tipo_parceria` | `String` | `False` | `-` | `-` | `False` |
| `finalidade` | `String` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `ppg_id` | `String` | `True` | `-` | `-` | `False` |
| `nivel_abrangencia` | `String` | `True` | `'institucional'` | `-` | `False` |
| `data_inicio` | `Date` | `True` | `-` | `-` | `False` |
| `data_fim` | `Date` | `True` | `-` | `-` | `False` |
| `status` | `String` | `False` | `'ativo'` | `-` | `False` |
| `descricao` | `Text` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(CheckConstraint("regiao_geografica IN ('AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA')", name='ck_acordos_cooperacao_regiao'), CheckConstraint("tipo_parceria IN ('ACADEMICA_CIENTIFICA', 'MULTISSETORIAL_INOVACAO')", name='ck_acordos_cooperacao_tipo'))`

#### `CotutelaDuplaTitulacao` → tabela `cotutelas_dupla_titulacao` (`app/models/cooperacao.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `ppg_id` | `String` | `False` | `-` | `-` | `False` |
| `instituicao_id` | `String` | `True` | `-` | `-` | `False` |
| `tipo_titulacao` | `String` | `False` | `-` | `-` | `False` |
| `ies_estrangeira` | `String` | `False` | `-` | `-` | `False` |
| `qtd_alunos_beneficiados` | `Integer` | `False` | `0` | `-` | `False` |
| `ano_referencia` | `Integer` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `descricao` | `Text` | `True` | `-` | `-` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(CheckConstraint("tipo_titulacao IN ('COTUTELA', 'DUPLA_TITULACAO')", name='ck_cotutelas_tipo'), CheckConstraint('qtd_alunos_beneficiados >= 0', name='ck_cotutelas_qtd_beneficiados'))`

#### `ProducaoDestaque` → tabela `producoes_destaque` (`app/models/cooperacao.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `tema_id` | `String` | `False` | `-` | `-` | `False` |
| `instituicao_id` | `String` | `True` | `-` | `-` | `False` |
| `titulo` | `String` | `False` | `-` | `-` | `False` |
| `tipo_producao` | `String` | `False` | `-` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `doi` | `String` | `True` | `-` | `-` | `False` |
| `veiculo` | `String` | `True` | `-` | `-` | `False` |
| `autores` | `Text` | `True` | `-` | `-` | `False` |
| `is_impacto_nao_academico` | `Boolean` | `False` | `False` | `-` | `False` |
| `detalhes_impacto` | `Text` | `True` | `-` | `-` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

#### `BancaInternacional` → tabela `bancas_internacionais` (`app/models/cooperacao.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `ppg_id` | `String` | `False` | `-` | `-` | `False` |
| `nivel` | `String` | `False` | `-` | `-` | `False` |
| `titulo_trabalho` | `String` | `False` | `-` | `-` | `False` |
| `discente_nome` | `String` | `False` | `-` | `-` | `False` |
| `membro_estrangeiro_nome` | `String` | `False` | `-` | `-` | `False` |
| `ies_estrangeira` | `String` | `False` | `-` | `-` | `False` |
| `pais_estrangeiro` | `String` | `False` | `-` | `-` | `False` |
| `data_defesa` | `Date` | `False` | `-` | `-` | `False` |
| `formato` | `String` | `False` | `-` | `-` | `False` |
| `tipo_participacao` | `String` | `True` | `'examinador_externo'` | `-` | `False` |
| `instituicao_id` | `String` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

#### `RedeInternacional` → tabela `redes_internacionais` (`app/models/cooperacao.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `False` |
| `instituicao_id` | `String` | `False` | `-` | `-` | `False` |
| `ppg_id` | `String` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `nome_rede` | `String` | `False` | `-` | `-` | `False` |
| `sigla` | `String` | `True` | `-` | `-` | `False` |
| `pais_sede` | `String` | `True` | `-` | `-` | `False` |
| `regiao_geografica` | `String` | `True` | `-` | `-` | `False` |
| `is_brics` | `Boolean` | `False` | `False` | `-` | `False` |
| `papel_ies` | `String` | `False` | `'membro_pleno'` | `-` | `False` |
| `qtd_paises` | `Integer` | `True` | `-` | `-` | `False` |
| `ano_ingresso` | `Integer` | `True` | `-` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `status` | `String` | `False` | `'ativa'` | `-` | `False` |
| `evidencia_arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

#### `VisibilidadeInternacional` → tabela `visibilidade_internacional` (`app/models/cooperacao.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `instituicao_id` | `String` | `False` | `-` | `-` | `False` |
| `ppg_id` | `String` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `tipo_registro` | `String` | `False` | `-` | `-` | `False` |
| `titulo` | `String` | `False` | `-` | `-` | `False` |
| `entidade_organizadora` | `String` | `True` | `-` | `-` | `False` |
| `pais` | `String` | `True` | `-` | `-` | `False` |
| `regiao_geografica` | `String` | `True` | `-` | `-` | `False` |
| `is_brics` | `Boolean` | `False` | `False` | `-` | `False` |
| `cidade` | `String` | `True` | `-` | `-` | `False` |
| `data_evento` | `Date` | `True` | `-` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `papel_participacao` | `String` | `True` | `-` | `-` | `False` |
| `publico_estimado` | `Integer` | `True` | `0` | `-` | `False` |
| `descricao` | `Text` | `True` | `-` | `-` | `False` |
| `evidencia_arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

#### `DisciplinaIoc` → tabela `disciplinas_ioc` (`app/models/curriculo.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `instituicao_id` | `String` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `ppg_id` | `String` | `False` | `-` | `-` | `False` |
| `nome` | `String` | `False` | `-` | `-` | `False` |
| `idioma` | `String` | `False` | `-` | `-` | `False` |
| `ano_letivo` | `Integer` | `False` | `-` | `-` | `False` |
| `semestre` | `Integer` | `False` | `-` | `-` | `False` |
| `matriculados` | `Integer` | `False` | `0` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(CheckConstraint('semestre IN (1, 2)', name='ck_disciplinas_ioc_semestre'), CheckConstraint('matriculados >= 0', name='ck_disciplinas_ioc_matriculados'))`

#### `IniciativaIoc` → tabela `iniciativas_ioc` (`app/models/curriculo.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `instituicao_id` | `String` | `False` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `nome` | `String` | `False` | `-` | `-` | `False` |
| `tipo` | `String` | `False` | `-` | `-` | `False` |
| `data_inicio` | `Date` | `False` | `-` | `-` | `False` |
| `docentes` | `Integer` | `False` | `0` | `-` | `False` |
| `discentes` | `Integer` | `False` | `0` | `-` | `False` |
| `tecnicos` | `Integer` | `False` | `0` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(CheckConstraint('docentes >= 0 AND discentes >= 0 AND tecnicos >= 0', name='ck_iniciativas_ioc_participantes_positivos'),)`

#### `PlanoAcaoPei` → tabela `plano_acao_pei` (`app/models/governanca.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `ies` | `String` | `False` | `-` | `-` | `False` |
| `papel` | `String` | `True` | `-` | `-` | `False` |
| `status` | `String` | `True` | `-` | `-` | `False` |
| `data_envio` | `Date` | `True` | `-` | `-` | `False` |
| `arquivo` | `String` | `True` | `-` | `-` | `False` |
| `tamanho` | `String` | `True` | `-` | `-` | `False` |
| `alinhamento_pdi` | `JSONB` | `True` | `-` | `-` | `False` |
| `anuencia` | `JSONB` | `True` | `-` | `-` | `False` |
| `pdi_referencia` | `JSONB` | `True` | `-` | `-` | `False` |
| `ato_normativo` | `String` | `True` | `-` | `-` | `False` |
| `ano_inicio` | `Integer` | `True` | `-` | `-` | `False` |
| `ano_fim` | `Integer` | `True` | `-` | `-` | `False` |
| `link_publico` | `String` | `True` | `-` | `-` | `False` |
| `eixos` | `JSONB` | `True` | `-` | `-` | `False` |
| `metas_resumo` | `Text` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |

#### `GovernancaIes` → tabela `governanca_ies` (`app/models/governanca.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `ies` | `String` | `False` | `-` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `unidade_ri` | `String` | `True` | `-` | `-` | `False` |
| `centro_linguistico` | `String` | `True` | `-` | `-` | `False` |
| `recursos` | `ARRAY(String)` | `True` | `-` | `-` | `False` |
| `recursos_descricao` | `Text` | `True` | `-` | `-` | `False` |
| `sem_recursos` | `Boolean` | `True` | `-` | `-` | `False` |
| `ppgs_nota_5` | `Integer` | `True` | `-` | `-` | `False` |
| `ppgs_nota_6` | `Integer` | `True` | `-` | `-` | `False` |
| `ppgs_nota_7` | `Integer` | `True` | `-` | `-` | `False` |
| `observacoes` | `Text` | `True` | `-` | `-` | `False` |
| `semeado_de` | `String` | `True` | `-` | `-` | `False` |
| `unidade_ri_arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `centro_linguistico_arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `recursos_arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |

#### `ComiteRede` → tabela `comites` (`app/models/governanca.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `False` |
| `tipo_comite` | `String` | `False` | `-` | `-` | `False` |
| `descricao` | `Text` | `True` | `-` | `-` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(CheckConstraint("tipo_comite IN ('GESTOR', 'ADMINISTRATIVO')", name='ck_comites_tipo'),)`

#### `MembroComite` → tabela `membros_comite` (`app/models/governanca.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `comite_id` | `UUID(as_uuid=True)` | `False` | `-` | `ForeignKey('comites.id', ondelete='CASCADE')` | `False` |
| `instituicao_id` | `String` | `False` | `-` | `-` | `False` |
| `nome_representante` | `String` | `False` | `-` | `-` | `False` |
| `cargo_institucional` | `String` | `True` | `-` | `-` | `False` |
| `papel_comite` | `String` | `False` | `-` | `-` | `False` |
| `email` | `String` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `ppg_id` | `String` | `True` | `-` | `-` | `False` |
| `funcao_rede` | `String` | `True` | `-` | `-` | `False` |
| `data_inicio` | `Date` | `True` | `-` | `-` | `False` |
| `data_fim` | `Date` | `True` | `-` | `-` | `False` |
| `status` | `String` | `False` | `'ativo'` | `-` | `False` |
| `motivo_saida` | `Text` | `True` | `-` | `-` | `False` |
| `portaria_arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(CheckConstraint("papel_comite IN ('PRESIDENTE', 'MEMBRO_PRO_REITORIA', 'MEMBRO_RI', 'MEMBRO_EXTERNO', 'COORDENADOR_TEMA', 'REPRESENTANTE_PPG')", name='ck_membros_comite_papel'),)`

#### `PlanoGovernanca` → tabela `plano_governanca` (`app/models/governanca.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE') [UNIQUE]` | `False` |
| `organograma_deliberativo` | `Text` | `True` | `-` | `-` | `False` |
| `politica_distribuicao_recursos` | `Text` | `True` | `-` | `-` | `False` |
| `diretrizes_inclusao_assimetrias` | `Text` | `True` | `-` | `-` | `False` |
| `plano_comunicacao_difusao` | `Text` | `True` | `-` | `-` | `False` |
| `gestao_riscos_mitigacao` | `Text` | `True` | `-` | `-` | `False` |
| `contrapartidas_institucionais` | `Text` | `True` | `-` | `-` | `False` |
| `ano_vigencia` | `Integer` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

#### `MarcoGovernanca` → tabela `marcos_governanca` (`app/models/governanca.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `False` |
| `tipo_marco` | `String` | `False` | `-` | `-` | `False` |
| `data_limite_capes` | `Date` | `False` | `-` | `-` | `False` |
| `data_entrega_efetiva` | `Date` | `True` | `-` | `-` | `False` |
| `status_entrega` | `String` | `False` | `'PENDENTE'` | `-` | `False` |
| `percentual_cumprimento_metas` | `Float` | `True` | `-` | `-` | `False` |
| `arquivo_comprobatorio_url` | `String` | `True` | `-` | `-` | `False` |
| `observacoes` | `Text` | `True` | `-` | `-` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(CheckConstraint("tipo_marco IN ('ATA_INICIAL_60_DIAS', 'RELATORIO_ANO_1', 'AVALIACAO_INTERMEDIARIA_ANO_2', 'RELATORIO_ANO_3', 'AVALIACAO_FINAL_ANO_5', 'INDICADORES_EVOLUCAO')", name='ck_marcos_governanca_tipo'), CheckConstraint("status_entrega IN ('PENDENTE', 'ENTREGUE', 'APROVADA_CAPES', 'REJEITADA')", name='ck_marcos_governanca_status'))`

#### `AcaoComunicacao` → tabela `acoes_comunicacao` (`app/models/governanca.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `False` |
| `data_publicacao` | `Date` | `False` | `-` | `-` | `False` |
| `tipo_midia` | `String` | `False` | `-` | `-` | `False` |
| `idioma` | `String` | `False` | `-` | `-` | `False` |
| `titulo_acao` | `String` | `False` | `-` | `-` | `False` |
| `url_comprovacao` | `String` | `True` | `-` | `-` | `False` |
| `cita_capes` | `Boolean` | `False` | `False (server: text('false'))` | `-` | `False` |
| `instituicao_id` | `String` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(CheckConstraint("tipo_midia IN ('SITE_INSTITUCIONAL', 'REDE_SOCIAL', 'IMPRENSA', 'EVENTO', 'OUTRO')", name='ck_acoes_comunicacao_tipo_midia'), CheckConstraint("idioma IN ('PORTUGUES', 'INGLES', 'ESPANHOL', 'OUTRO')", name='ck_acoes_comunicacao_idioma'))`

#### `CompartilhamentoInfraestrutura` → tabela `compartilhamento_infraestrutura` (`app/models/governanca.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `False` |
| `ies_cedente_id` | `String` | `False` | `-` | `-` | `False` |
| `ies_beneficiaria_id` | `String` | `False` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `tipo_infraestrutura` | `String` | `False` | `-` | `-` | `False` |
| `descricao_uso` | `Text` | `True` | `-` | `-` | `False` |
| `qtd_beneficiarios` | `Integer` | `True` | `0` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `evidencia_arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(CheckConstraint('ies_cedente_id <> ies_beneficiaria_id', name='ck_compartilhamento_ies_distintas'),)`

#### `ParceiroNaoAcademico` → tabela `parceiros_nao_academicos` (`app/models/impacto.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `instituicao_id` | `String` | `False` | `-` | `-` | `False` |
| `tema_id` | `String` | `False` | `-` | `-` | `False` |
| `nome_entidade` | `String` | `False` | `-` | `-` | `False` |
| `tipo_entidade` | `String` | `False` | `-` | `-` | `False` |
| `justificativa` | `Text` | `False` | `-` | `-` | `False` |
| `data_inicio` | `Date` | `True` | `-` | `-` | `False` |
| `data_fim` | `Date` | `True` | `-` | `-` | `False` |
| `status` | `String` | `False` | `'ativo'` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(CheckConstraint("tipo_entidade IN ('EMPRESA', 'GOVERNO', 'TERCEIRO_SETOR', 'SOCIEDADE_CIVIL', 'POLO_INOVACAO')", name='ck_parceiros_nao_academicos_tipo'),)`

#### `ProducaoImpactoSociedade` → tabela `producoes_impacto_sociedade` (`app/models/impacto.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `instituicao_id` | `String` | `False` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `parceiro_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('parceiros_nao_academicos.id', ondelete='SET NULL')` | `False` |
| `nome_parceiro` | `String` | `True` | `-` | `-` | `False` |
| `parceiro_envolvido` | `String` | `True` | `-` | `-` | `False` |
| `titulo` | `String` | `True` | `-` | `-` | `False` |
| `titulo_producao` | `String` | `True` | `-` | `-` | `False` |
| `tipo_producao` | `String` | `True` | `'tecnica'` | `-` | `False` |
| `impacto_gerado` | `Text` | `True` | `-` | `-` | `False` |
| `descricao_impacto` | `Text` | `True` | `-` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `autores` | `Text` | `True` | `-` | `-` | `False` |
| `detalhes` | `Text` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

#### `DimensaoIndicador` → tabela `dimensao_indicador` (`app/models/indicadores.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `dim` | `Integer` | `True` | `-` | `-` | `False` |
| `nome` | `String` | `True` | `-` | `-` | `False` |
| `valor` | `Numeric` | `True` | `-` | `-` | `False` |
| `meta` | `Numeric` | `True` | `-` | `-` | `False` |
| `label` | `String` | `True` | `-` | `-` | `False` |
| `ies` | `String` | `True` | `-` | `-` | `False` |
| `ppg` | `String` | `True` | `-` | `-` | `False` |
| `data_inicio` | `Date` | `True` | `-` | `-` | `False` |
| `atualizado_em` | `Date` | `True` | `-` | `-` | `False` |
| `atualizado_por` | `String` | `True` | `-` | `-` | `False` |
| `fonte_auto` | `String` | `True` | `-` | `-` | `False` |
| `tipo` | `String` | `True` | `-` | `-` | `False` |
| `unidade` | `String` | `True` | `-` | `-` | `False` |
| `proxima` | `Date` | `True` | `-` | `-` | `False` |
| `observacao` | `Text` | `True` | `-` | `-` | `False` |
| `periodo_referencia` | `String` | `True` | `-` | `-` | `False` |
| `plano_acao_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('plano_acao.id', ondelete='CASCADE')` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `marco_ano_avaliacao` | `String` | `True` | `-` | `-` | `False` |

#### `DimensaoBaseline` → tabela `dimensao_baseline` (`app/models/indicadores.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `ies` | `String` | `False` | `-` | `-` | `False` |
| `label` | `String` | `True` | `-` | `-` | `False` |
| `vals` | `ARRAY(Integer)` | `True` | `-` | `-` | `False` |
| `ordem` | `Integer` | `True` | `-` | `-` | `False` |

#### `DiagnosticoMobilidade` → tabela `diagnostico_mobilidade` (`app/models/mobilidade.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `instituicao_id` | `String` | `False` | `-` | `-` | `False` |
| `continente` | `String` | `False` | `-` | `-` | `False` |
| `tipo_fluxo` | `String` | `False` | `-` | `-` | `False` |
| `modalidade` | `String` | `False` | `-` | `-` | `False` |
| `qtd_bolsas` | `Integer` | `False` | `0` | `-` | `False` |
| `ano_referencia` | `Integer` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `categoria_beneficiario` | `String` | `True` | `-` | `-` | `False` |
| `agencia_fomento` | `String` | `True` | `-` | `-` | `False` |
| `com_acordo` | `Boolean` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(CheckConstraint("continente IN ('AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA')", name='ck_diagnostico_mobilidade_continente'), CheckConstraint("tipo_fluxo IN ('IN', 'OUT')", name='ck_diagnostico_mobilidade_tipo_fluxo'), CheckConstraint('qtd_bolsas >= 0', name='ck_diagnostico_mobilidade_qtd_bolsas'))`

#### `BolsaMobilidade` → tabela `bolsas_mobilidade` (`app/models/mobilidade.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `instituicao_id` | `String` | `False` | `-` | `-` | `False` |
| `beneficiario_id` | `String` | `True` | `-` | `-` | `False` |
| `beneficiario_nome` | `String` | `True` | `-` | `-` | `False` |
| `modalidade` | `String` | `False` | `-` | `-` | `False` |
| `duracao_meses` | `Numeric` | `True` | `-` | `-` | `False` |
| `duracao_dias` | `Integer` | `True` | `-` | `-` | `False` |
| `tipo_fluxo` | `String` | `False` | `-` | `-` | `False` |
| `pais_destino` | `String` | `True` | `-` | `-` | `False` |
| `pais_origem` | `String` | `True` | `-` | `-` | `False` |
| `continente` | `String` | `True` | `-` | `-` | `False` |
| `is_brics` | `Boolean` | `False` | `False` | `-` | `False` |
| `com_acordo` | `Boolean` | `False` | `False` | `-` | `False` |
| `acordo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('acordos_cooperacao.id', ondelete='SET NULL')` | `False` |
| `categoria_beneficiario` | `String` | `True` | `-` | `-` | `False` |
| `ppg_id` | `String` | `True` | `-` | `-` | `False` |
| `fonte_recurso` | `String` | `True` | `-` | `-` | `False` |
| `data_inicio` | `Date` | `True` | `-` | `-` | `False` |
| `data_fim` | `Date` | `True` | `-` | `-` | `False` |
| `status` | `String` | `True` | `'planejada'` | `-` | `False` |
| `valor_mensal` | `Numeric` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `projeto_id` | `String` | `True` | `-` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `origem_registro` | `String` | `False` | `'MANUAL_EXTERNO'` | `-` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(CheckConstraint("tipo_fluxo IN ('IN', 'OUT')", name='ck_bolsas_mobilidade_tipo_fluxo'), CheckConstraint("origem_registro IN ('SISTEMA_PEDIDOS', 'MANUAL_EXTERNO')", name='ck_bolsas_origem_registro'))`

#### `MissaoTrabalho` → tabela `missoes_trabalho` (`app/models/mobilidade.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `titulo` | `String` | `False` | `-` | `-` | `False` |
| `descricao` | `Text` | `True` | `-` | `-` | `False` |
| `membro_nome` | `String` | `True` | `-` | `-` | `False` |
| `pais_destino` | `String` | `False` | `-` | `-` | `False` |
| `duracao_dias` | `Integer` | `False` | `-` | `-` | `False` |
| `auxilio_deslocamento` | `Boolean` | `False` | `False` | `-` | `False` |
| `seguro_viagem` | `Boolean` | `False` | `False` | `-` | `False` |
| `instituicao_id` | `String` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `projeto_id` | `String` | `True` | `-` | `-` | `False` |
| `data_inicio` | `Date` | `True` | `-` | `-` | `False` |
| `data_fim` | `Date` | `True` | `-` | `-` | `False` |
| `valor_total` | `Numeric` | `True` | `-` | `-` | `False` |
| `categoria_membro` | `String` | `True` | `-` | `-` | `False` |
| `tipo_missao` | `String` | `True` | `-` | `-` | `False` |
| `com_acordo` | `Boolean` | `False` | `False` | `-` | `False` |
| `acordo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('acordos_cooperacao.id', ondelete='SET NULL')` | `False` |
| `valor_passagens` | `Numeric(14, 2)` | `True` | `-` | `-` | `False` |
| `valor_diarias` | `Numeric(14, 2)` | `True` | `-` | `-` | `False` |
| `valor_seguro` | `Numeric(14, 2)` | `True` | `-` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `origem_registro` | `String` | `False` | `'MANUAL_EXTERNO'` | `-` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(CheckConstraint('duracao_dias >= 7 AND duracao_dias <= 20', name='ck_missoes_trabalho_duracao_dias'), CheckConstraint("origem_registro IN ('SISTEMA_PEDIDOS', 'MANUAL_EXTERNO')", name='ck_missoes_origem_registro'), CheckConstraint('(CASE WHEN instituicao_id IS NOT NULL THEN 1 ELSE 0 END + CASE WHEN tema_id IS NOT NULL THEN 1 ELSE 0 END + CASE WHEN projeto_id IS NOT NULL THEN 1 ELSE 0 END) = 1', name='ck_missoes_trabalho_nivel_exclusivo'))`

#### `RiscoInstitucional` → tabela `riscos` (`app/models/onda0_entidades.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `False` |
| `instituicao_id` | `String` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `ano_referencia` | `Integer` | `True` | `-` | `-` | `False` |
| `titulo` | `String` | `False` | `-` | `-` | `False` |
| `categoria` | `String` | `True` | `-` | `-` | `False` |
| `probabilidade` | `String` | `True` | `-` | `-` | `False` |
| `impacto` | `String` | `True` | `-` | `-` | `False` |
| `responsavel` | `String` | `True` | `-` | `-` | `False` |
| `status` | `String` | `True` | `'identificado'` | `-` | `False` |
| `mitigacao` | `Text` | `True` | `-` | `-` | `False` |
| `prazo_mitigacao` | `Date` | `True` | `-` | `-` | `False` |
| `evidencia_arquivo_id` | `String` | `True` | `-` | `-` | `False` |
| `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |

#### `ReuniaoRede` → tabela `reunioes` (`app/models/onda0_entidades.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `False` |
| `ies` | `String` | `True` | `-` | `-` | `False` |
| `instancia` | `String` | `True` | `-` | `-` | `False` |
| `data` | `Date` | `True` | `-` | `-` | `False` |
| `primeira_reuniao` | `Boolean` | `True` | `False` | `-` | `False` |
| `pauta` | `Text` | `True` | `-` | `-` | `False` |
| `participantes` | `JSONB` | `True` | `-` | `-` | `False` |
| `deliberacoes` | `Text` | `True` | `-` | `-` | `False` |
| `arquivo_ata` | `String` | `True` | `-` | `-` | `False` |
| `data_envio_capes` | `Date` | `True` | `-` | `-` | `False` |
| `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |

#### `TermoOutorga` → tabela `termos` (`app/models/onda0_entidades.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `False` |
| `ies` | `String` | `True` | `-` | `-` | `False` |
| `tipo` | `String` | `True` | `-` | `-` | `False` |
| `numero_processo` | `String` | `True` | `-` | `-` | `False` |
| `parte_tipo` | `String` | `True` | `-` | `-` | `False` |
| `parte_id` | `String` | `True` | `-` | `-` | `False` |
| `data_assinatura` | `Date` | `True` | `-` | `-` | `False` |
| `local_assinatura` | `String` | `True` | `-` | `-` | `False` |
| `vigencia_inicio` | `Date` | `True` | `-` | `-` | `False` |
| `vigencia_fim` | `Date` | `True` | `-` | `-` | `False` |
| `data_envio_capes` | `Date` | `True` | `-` | `-` | `False` |
| `arquivo_assinado` | `String` | `True` | `-` | `-` | `False` |
| `codigo_validacao_capes` | `String` | `True` | `-` | `-` | `False` |
| `status` | `String` | `True` | `'vigente'` | `-` | `False` |
| `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |

#### `DespesaRede` → tabela `despesas` (`app/models/onda0_entidades.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `False` |
| `ies` | `String` | `True` | `-` | `-` | `False` |
| `tema` | `String` | `True` | `-` | `-` | `False` |
| `projeto_id` | `String` | `True` | `-` | `-` | `False` |
| `pedido_id` | `String` | `True` | `-` | `-` | `False` |
| `data_despesa` | `Date` | `True` | `-` | `-` | `False` |
| `tipo_despesa` | `String` | `True` | `-` | `-` | `False` |
| `subtipo_despesa` | `Text` | `True` | `-` | `-` | `False` |
| `forma_pagamento` | `String` | `True` | `-` | `-` | `False` |
| `numero_comprovante` | `String` | `True` | `-` | `-` | `False` |
| `declaracao_ausencia_parentesco` | `Boolean` | `True` | `False` | `-` | `False` |
| `valor` | `Numeric(14, 2)` | `True` | `-` | `-` | `False` |
| `orcamento_id` | `String` | `True` | `-` | `-` | `False` |
| `instituicao_id` | `String` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `exercicio` | `Integer` | `True` | `-` | `-` | `False` |
| `rubrica` | `String` | `True` | `-` | `-` | `False` |
| `meio_pagamento_auxpe` | `String` | `True` | `-` | `-` | `False` |
| `vedacao_verificada` | `Boolean` | `True` | `False` | `-` | `False` |
| `arquivo_id` | `String` | `True` | `-` | `-` | `False` |
| `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |

#### `RepasseRecurso` → tabela `repasses` (`app/models/onda0_entidades.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `False` |
| `ies` | `String` | `True` | `-` | `-` | `False` |
| `numero_auxpe` | `String` | `True` | `-` | `-` | `False` |
| `numero_processo` | `String` | `True` | `-` | `-` | `False` |
| `situacao` | `String` | `True` | `-` | `-` | `False` |
| `tipo_instrumento` | `String` | `True` | `-` | `-` | `False` |
| `valor_repassado` | `Numeric(14, 2)` | `True` | `-` | `-` | `False` |
| `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |

#### `ComunicacaoPpg` → tabela `comunicacao_ppgs` (`app/models/onda0_entidades.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `False` |
| `ies` | `String` | `True` | `-` | `-` | `False` |
| `ppg` | `String` | `True` | `-` | `-` | `False` |
| `nota` | `String` | `True` | `-` | `-` | `False` |
| `idiomas` | `JSONB` | `True` | `-` | `-` | `False` |
| `link` | `String` | `True` | `-` | `-` | `False` |
| `traducao_verificada_em` | `Date` | `True` | `-` | `-` | `False` |
| `situacao_pagina` | `String` | `True` | `-` | `-` | `False` |
| `observacoes` | `Text` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |

#### `AcolhimentoIah` → tabela `acolhimento_iah` (`app/models/onda0_entidades.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `False` |
| `ies` | `String` | `True` | `-` | `-` | `False` |
| `instituicao_id` | `String` | `True` | `-` | `-` | `False` |
| `tipo` | `String` | `True` | `-` | `-` | `False` |
| `titulo` | `String` | `True` | `-` | `-` | `False` |
| `data_inicio` | `Date` | `True` | `-` | `-` | `False` |
| `data_fim` | `Date` | `True` | `-` | `-` | `False` |
| `publico_alvo` | `String` | `True` | `-` | `-` | `False` |
| `qtd_atendidos` | `Integer` | `True` | `-` | `-` | `False` |
| `descricao` | `Text` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `String` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `dados_extras` | `JSONB` | `True` | `-` | `-` | `False` |
| `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |

#### `PropriedadeIntelectual` → tabela `propriedade_intelectual` (`app/models/onda0_entidades.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `False` |
| `ies` | `String` | `True` | `-` | `-` | `False` |
| `projeto_id` | `String` | `True` | `-` | `-` | `False` |
| `tipo` | `String` | `True` | `-` | `-` | `False` |
| `titulo` | `String` | `False` | `-` | `-` | `False` |
| `numero_deposito` | `String` | `True` | `-` | `-` | `False` |
| `data_deposito` | `Date` | `True` | `-` | `-` | `False` |
| `orgao` | `String` | `True` | `-` | `-` | `False` |
| `pais` | `String` | `True` | `-` | `-` | `False` |
| `status` | `String` | `True` | `-` | `-` | `False` |
| `vantagens_auferidas` | `Text` | `True` | `-` | `-` | `False` |
| `data_comunicacao_capes` | `Date` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |

#### `DocumentoRede` → tabela `documentos` (`app/models/onda0_entidades.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `False` |
| `ies` | `String` | `True` | `-` | `-` | `False` |
| `escopo` | `String` | `True` | `-` | `-` | `False` |
| `vinculo_id` | `String` | `True` | `-` | `-` | `False` |
| `tipo` | `String` | `True` | `-` | `-` | `False` |
| `etapa` | `String` | `True` | `-` | `-` | `False` |
| `obrigatorio_para` | `String` | `True` | `-` | `-` | `False` |
| `prazo` | `Date` | `True` | `-` | `-` | `False` |
| `data_envio` | `Date` | `True` | `-` | `-` | `False` |
| `status` | `String` | `True` | `-` | `-` | `False` |
| `arquivo` | `String` | `True` | `-` | `-` | `False` |
| `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |

#### `EditalInterno` → tabela `editais_internos` (`app/models/onda0_entidades.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `False` |
| `ies_emissora` | `String` | `True` | `-` | `-` | `False` |
| `numero` | `String` | `True` | `-` | `-` | `False` |
| `titulo` | `String` | `False` | `-` | `-` | `False` |
| `tipo_fluxo` | `String` | `True` | `-` | `-` | `False` |
| `publico_alvo` | `String` | `True` | `-` | `-` | `False` |
| `vagas` | `Integer` | `True` | `-` | `-` | `False` |
| `data_publicacao` | `Date` | `True` | `-` | `-` | `False` |
| `data_resultado` | `Date` | `True` | `-` | `-` | `False` |
| `link` | `String` | `True` | `-` | `-` | `False` |
| `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |

#### `BolsaCota` → tabela `bolsas_cotas` (`app/models/onda0_entidades.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `False` |
| `ies` | `String` | `True` | `-` | `-` | `False` |
| `tema` | `String` | `True` | `-` | `-` | `False` |
| `projeto_id` | `String` | `True` | `-` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `modalidade` | `String` | `True` | `-` | `-` | `False` |
| `destino` | `String` | `True` | `-` | `-` | `False` |
| `duracao_meses` | `Integer` | `True` | `-` | `-` | `False` |
| `quantidade` | `Integer` | `True` | `-` | `-` | `False` |
| `valor_unitario` | `Numeric(14, 2)` | `True` | `-` | `-` | `False` |
| `valor_total` | `Numeric(14, 2)` | `True` | `-` | `-` | `False` |
| `valor_original_aprovado` | `Numeric(14, 2)` | `True` | `-` | `-` | `False` |
| `alocacao_instancia` | `String` | `True` | `-` | `-` | `False` |
| `alocacao_tema` | `String` | `True` | `-` | `-` | `False` |
| `alocacao_projeto_id` | `String` | `True` | `-` | `-` | `False` |
| `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |

#### `BeneficiarioRede` → tabela `beneficiarios` (`app/models/onda0_entidades.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `False` |
| `nome` | `String` | `False` | `-` | `-` | `False` |
| `vinculo` | `String` | `True` | `-` | `-` | `False` |
| `ies` | `String` | `True` | `-` | `-` | `False` |
| `ppg` | `String` | `True` | `-` | `-` | `False` |
| `genero` | `String` | `True` | `-` | `-` | `False` |
| `pcd` | `String` | `True` | `-` | `-` | `False` |
| `faixa_socioeconomica` | `String` | `True` | `-` | `-` | `False` |
| `ordem` | `Integer` | `True` | `-` | `-` | `False` |
| `aposentado` | `Boolean` | `True` | `False` | `-` | `False` |
| `cpf` | `String` | `True` | `-` | `-` | `False` |
| `data_nascimento` | `Date` | `True` | `-` | `-` | `False` |
| `email` | `String` | `True` | `-` | `-` | `False` |
| `endereco_brasil` | `Text` | `True` | `-` | `-` | `False` |
| `instituicao_exterior` | `String` | `True` | `-` | `-` | `False` |
| `nacionalidade` | `String` | `True` | `-` | `-` | `False` |
| `orcid_id` | `String` | `True` | `-` | `-` | `False` |
| `pais_residencia` | `String` | `True` | `-` | `-` | `False` |
| `passaporte` | `String` | `True` | `-` | `-` | `False` |
| `raca_cor` | `String` | `True` | `-` | `-` | `False` |
| `regime_vinculo` | `String` | `True` | `-` | `-` | `False` |
| `lattes_id` | `String` | `True` | `-` | `-` | `False` |
| `codigo_sucupira_ppg` | `String` | `True` | `-` | `-` | `False` |
| `cadastro_completo` | `Boolean` | `True` | `False` | `-` | `False` |
| `origem` | `String` | `True` | `-` | `-` | `False` |
| `criado_por_pedido` | `String` | `True` | `-` | `-` | `False` |
| `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |

#### `DiagnosticoSwot` → tabela `diagnostico_swot` (`app/models/onda0_entidades.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `False` |
| `forcas` | `Text` | `True` | `-` | `-` | `False` |
| `fraquezas` | `Text` | `True` | `-` | `-` | `False` |
| `oportunidades` | `Text` | `True` | `-` | `-` | `False` |
| `ameacas` | `Text` | `True` | `-` | `-` | `False` |
| `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |

#### `Orcamento` → tabela `orcamento` (`app/models/orcamento.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `String` | `False` | `-` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `escopo` | `String` | `True` | `-` | `-` | `False` |
| `nome` | `String` | `True` | `-` | `-` | `False` |
| `coordenador` | `String` | `True` | `-` | `-` | `False` |
| `papel` | `String` | `True` | `-` | `-` | `False` |
| `aprovado` | `Numeric` | `True` | `-` | `-` | `False` |
| `executado` | `Numeric` | `True` | `-` | `-` | `False` |
| `exercicio` | `Integer` | `True` | `-` | `-` | `False` |
| `ano_exercicio` | `Integer` | `True` | `-` | `-` | `False` |
| `fonte` | `String` | `True` | `-` | `-` | `False` |
| `fonte_nome` | `String` | `True` | `-` | `-` | `False` |
| `instrumento_repasse` | `String` | `True` | `-` | `-` | `False` |
| `missao_parametros` | `JSONB` | `True` | `-` | `-` | `False` |
| `natureza_despesa` | `String` | `True` | `-` | `-` | `False` |
| `nivel` | `String` | `True` | `-` | `-` | `False` |
| `instituicao_id` | `String` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `projeto_id` | `String` | `True` | `-` | `ForeignKey('projeto.id', ondelete='SET NULL')` | `False` |
| `rubrica` | `String` | `True` | `-` | `-` | `False` |
| `solicitado` | `Numeric` | `True` | `-` | `-` | `False` |
| `valor_empenhado` | `Numeric` | `True` | `-` | `-` | `False` |
| `tema` | `String` | `True` | `-` | `-` | `False` |
| `ies` | `String` | `True` | `-` | `-` | `False` |
| `tipo_recurso_auxpe` | `String` | `True` | `-` | `-` | `False` |
| `vedacao_verificada` | `Boolean` | `True` | `False` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(CheckConstraint('(CASE WHEN instituicao_id IS NOT NULL THEN 1 ELSE 0 END + CASE WHEN tema_id IS NOT NULL THEN 1 ELSE 0 END + CASE WHEN projeto_id IS NOT NULL THEN 1 ELSE 0 END) = 1', name='ck_orcamento_recurso_nivel_exclusivo'),)`

#### `Contrapartida` → tabela `contrapartidas` (`app/models/orcamento.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String(64)` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `ies` | `String(64)` | `False` | `-` | `-` | `False` |
| `tipo` | `String(64)` | `False` | `-` | `-` | `False` |
| `codigo_contrapartida` | `String(64)` | `True` | `-` | `-` | `False` |
| `descricao` | `Text` | `False` | `-` | `-` | `False` |
| `valor_estimado` | `Numeric(12, 2)` | `False` | `0` | `-` | `False` |
| `exercicio` | `Integer` | `False` | `-` | `-` | `False` |
| `responsavel` | `String(255)` | `True` | `-` | `-` | `False` |
| `status` | `String(32)` | `False` | `'ofertada'` | `-` | `False` |
| `comprovacao` | `Text` | `True` | `-` | `-` | `False` |
| `arquivo_url` | `String(500)` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |

#### `Fap` → tabela `faps` (`app/models/orcamento.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String(64)` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `fap` | `String(128)` | `False` | `-` | `-` | `False` |
| `ies_beneficiaria` | `String(64)` | `False` | `-` | `-` | `False` |
| `itens_fomentados` | `ARRAY(String)` | `True` | `-` | `-` | `False` |
| `valor_estimado` | `Numeric(12, 2)` | `False` | `0` | `-` | `False` |
| `valor_repassado` | `Numeric(12, 2)` | `True` | `0` | `-` | `False` |
| `valor_executado` | `Numeric(12, 2)` | `True` | `0` | `-` | `False` |
| `exercicio` | `Integer` | `False` | `-` | `-` | `False` |
| `status` | `String(32)` | `False` | `'vigente'` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `-` | `False` |

#### `ProducaoIntelectual` → tabela `producoes_intelectuais` (`app/models/producao.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `instituicao_id` | `String` | `False` | `-` | `-` | `False` |
| `tema_id` | `String` | `False` | `-` | `-` | `False` |
| `fase_projeto` | `String` | `False` | `'EXECUCAO_VIGENCIA'` | `-` | `False` |
| `categoria` | `String` | `False` | `'CIENTIFICA'` | `-` | `False` |
| `subtipo` | `String` | `True` | `-` | `-` | `False` |
| `titulo` | `String` | `False` | `-` | `-` | `False` |
| `is_destaque_impacto` | `Boolean` | `False` | `False` | `-` | `False` |
| `descricao` | `Text` | `True` | `-` | `-` | `False` |
| `resultados_obtidos_esperados` | `Text` | `True` | `-` | `-` | `False` |
| `impactos_obtidos_esperados` | `Text` | `True` | `-` | `-` | `False` |
| `agencias_fomentadoras` | `String` | `True` | `-` | `-` | `False` |
| `possui_credito_capes` | `Boolean` | `False` | `False` | `-` | `False` |
| `registrado_lattes_inpi` | `Boolean` | `False` | `False` | `-` | `False` |
| `ano` | `Integer` | `True` | `-` | `-` | `False` |
| `doi` | `String` | `True` | `-` | `-` | `False` |
| `veiculo` | `String` | `True` | `-` | `-` | `False` |
| `issn_isbn` | `String` | `True` | `-` | `-` | `False` |
| `coautores_estrangeiros` | `Text` | `True` | `-` | `-` | `False` |
| `paises_coautores` | `ARRAY(String)` | `True` | `-` | `-` | `False` |
| `ppg_id` | `String` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(CheckConstraint("fase_projeto IN ('DIAGNOSTICO_2017_2024', 'EXECUCAO_VIGENCIA')", name='ck_producoes_intelectuais_fase'), CheckConstraint("categoria IN ('CIENTIFICA', 'TECNOLOGICA', 'IMPACTO_SOCIEDADE', 'DIVULGACAO')", name='ck_producoes_intelectuais_categoria'))`

#### `PainelConfig` → tabela `painel_config` (`app/models/rede.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `rede_id` | `String` | `False` | `-` | `-` | `True` |
| `periodo_inicio` | `String` | `True` | `-` | `-` | `False` |
| `periodo_fim` | `String` | `True` | `-` | `-` | `False` |
| `atualizado_em` | `Date` | `True` | `-` | `-` | `False` |
| `rede_nome` | `String` | `True` | `-` | `-` | `False` |
| `tecnico_capes` | `JSONB` | `True` | `-` | `-` | `False` |
| `data_assinatura_termo_outorga` | `Date` | `True` | `-` | `-` | `False` |
| `data_ata_primeira_reuniao` | `Date` | `True` | `-` | `-` | `False` |

#### `DiagnosticoIes` → tabela `diagnostico_ies` (`app/models/rede.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `ies` | `String` | `False` | `-` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `-` | `True` |
| `papel` | `String` | `True` | `-` | `-` | `False` |
| `is_coordenadora` | `Boolean` | `False` | `False` | `-` | `False` |
| `possui_centro_idiomas` | `Boolean` | `False` | `False` | `-` | `False` |
| `possui_unidade_relacoes_internacionais` | `Boolean` | `False` | `False` | `-` | `False` |
| `municipio` | `String` | `True` | `-` | `-` | `False` |
| `uf` | `String(2)` | `True` | `-` | `-` | `False` |
| `status` | `String` | `True` | `-` | `-` | `False` |
| `data_envio` | `Date` | `True` | `-` | `-` | `False` |
| `base` | `ARRAY(Integer)` | `True` | `-` | `-` | `False` |
| `atual` | `ARRAY(Integer)` | `True` | `-` | `-` | `False` |
| `ppgs` | `JSONB` | `True` | `-` | `-` | `False` |
| `infraestrutura` | `JSONB` | `True` | `-` | `-` | `False` |
| `anuencia_proposta` | `JSONB` | `True` | `-` | `-` | `False` |
| `apoio_fap` | `JSONB` | `True` | `-` | `-` | `False` |
| `cnpj` | `String(14)` | `True` | `-` | `-` | `False` |
| `contrapartidas` | `JSONB` | `True` | `-` | `-` | `False` |
| `cotutela_dupla_titulacao` | `JSONB` | `True` | `-` | `-` | `False` |
| `curriculo_lingua_estrangeira` | `JSONB` | `True` | `-` | `-` | `False` |
| `dirigente_maximo` | `JSONB` | `True` | `-` | `-` | `False` |
| `endereco_sede` | `String` | `True` | `-` | `-` | `False` |
| `governanca_institucional` | `JSONB` | `True` | `-` | `-` | `False` |
| `instrumento_repasse` | `JSONB` | `True` | `-` | `-` | `False` |
| `integracao_sociedade_civil` | `JSONB` | `True` | `-` | `-` | `False` |
| `nao_possui` | `JSONB` | `True` | `-` | `-` | `False` |
| `natureza_juridica` | `String` | `True` | `-` | `-` | `False` |
| `nome_completo` | `String` | `True` | `-` | `-` | `False` |
| `outras_iniciativas` | `Text` | `True` | `-` | `-` | `False` |
| `outras_redes` | `JSONB` | `True` | `-` | `-` | `False` |
| `pdi` | `JSONB` | `True` | `-` | `-` | `False` |
| `periodos_apurados` | `ARRAY(String)` | `True` | `-` | `-` | `False` |

#### `Projeto` → tabela `projeto` (`app/models/rede.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `String` | `False` | `-` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `tema_id` | `String` | `False` | `-` | `-` | `False` |
| `titulo` | `String` | `False` | `-` | `-` | `False` |
| `descricao` | `Text` | `True` | `-` | `-` | `False` |
| `coordenador` | `String` | `True` | `-` | `-` | `False` |
| `ies_executora` | `String` | `True` | `-` | `-` | `False` |
| `status` | `String` | `True` | `'ativo'` | `-` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

#### `Tema` → tabela `tema` (`app/models/rede.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `nome` | `String` | `False` | `-` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `True` |
| `numero` | `Integer` | `True` | `-` | `-` | `False` |
| `coordenador` | `String` | `True` | `-` | `-` | `False` |
| `coordenador_id` | `String` | `True` | `-` | `-` | `False` |
| `ods` | `ARRAY(Integer)` | `True` | `-` | `-` | `False` |
| `politicas` | `ARRAY(String)` | `True` | `-` | `-` | `False` |
| `coordenadores` | `JSONB` | `True` | `-` | `-` | `False` |
| `grandes_areas` | `ARRAY(String)` | `True` | `-` | `-` | `False` |
| `ies_participantes` | `ARRAY(String)` | `True` | `-` | `-` | `False` |
| `justificativa` | `Text` | `True` | `-` | `-` | `False` |
| `objetivos` | `Text` | `True` | `-` | `-` | `False` |
| `ppgs` | `JSONB` | `True` | `-` | `-` | `False` |

#### `PlanoAcao` → tabela `plano_acao` (`app/models/rede.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `tema_nome` | `String` | `False` | `-` | `-` | `False` |
| `ies` | `String` | `True` | `-` | `-` | `False` |
| `numero` | `Integer` | `True` | `-` | `-` | `False` |
| `titulo` | `String` | `True` | `-` | `-` | `False` |
| `descricao` | `Text` | `True` | `-` | `-` | `False` |
| `tipo` | `String` | `True` | `-` | `-` | `False` |
| `responsavel` | `String` | `True` | `-` | `-` | `False` |
| `parceiro` | `String` | `True` | `-` | `-` | `False` |
| `status` | `String` | `True` | `-` | `-` | `False` |
| `progresso` | `Integer` | `True` | `-` | `-` | `False` |
| `data_inicio` | `Date` | `True` | `-` | `-` | `False` |
| `data_fim` | `Date` | `True` | `-` | `-` | `False` |
| `prazo` | `Date` | `True` | `-` | `-` | `False` |
| `orcamento` | `Numeric` | `True` | `-` | `-` | `False` |
| `ods` | `ARRAY(Integer)` | `True` | `-` | `-` | `False` |
| `politicas` | `ARRAY(String)` | `True` | `-` | `-` | `False` |
| `reduz_assimetrias` | `Boolean` | `True` | `-` | `-` | `False` |
| `justificativa_nao_execucao` | `Text` | `True` | `-` | `-` | `False` |
| `indicadores` | `JSONB` | `True` | `-` | `-` | `False` |
| `justificativa` | `Text` | `True` | `-` | `-` | `False` |
| `objetivos` | `Text` | `True` | `-` | `-` | `False` |
| `alinhamento_ods` | `JSONB` | `True` | `-` | `-` | `False` |
| `acoes_inclusao` | `Text` | `True` | `-` | `-` | `False` |
| `ano_meta` | `Integer` | `True` | `-` | `-` | `False` |
| `ies_participantes` | `ARRAY(String)` | `True` | `-` | `-` | `False` |
| `marco_ano_avaliacao` | `String` | `True` | `-` | `-` | `False` |
| `meta_2_ano` | `Numeric` | `True` | `-` | `-` | `False` |
| `meta_5_ano` | `Numeric` | `True` | `-` | `-` | `False` |
| `valor_atingido_2_ano` | `Numeric` | `True` | `-` | `-` | `False` |
| `valor_atingido_5_ano` | `Numeric` | `True` | `-` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `indicadores_metas` | `JSONB` | `True` | `-` | `-` | `False` |
| `estrategias_comunicacao_externa` | `Text` | `True` | `-` | `-` | `False` |
| `mecanismos_transferencia_conhecimento` | `Text` | `True` | `-` | `-` | `False` |

#### `TemaPpg` → tabela `tema_ppg` (`app/models/rede.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id')` | `False` |
| `tema_nome` | `String` | `False` | `-` | `-` | `False` |
| `ies` | `String` | `False` | `-` | `-` | `False` |
| `codigo_ppg` | `String` | `False` | `-` | `-` | `False` |
| `nome_ppg` | `String` | `True` | `-` | `-` | `False` |
| `nota` | `Integer` | `False` | `-` | `-` | `False` |
| `is_ies_coordenadora` | `Boolean` | `False` | `False` | `-` | `False` |
| `area_avaliacao` | `String` | `True` | `-` | `-` | `False` |
| `modalidade` | `String` | `True` | `-` | `-` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

#### `RelatorioPrestacaoContas` → tabela `relatorios_prestacao_contas` (`app/models/relatorios.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `rede_id` | `String` | `False` | `-` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `False` |
| `ies` | `String` | `True` | `-` | `-` | `False` |
| `tema_id` | `String` | `True` | `-` | `-` | `False` |
| `tipo_relatorio` | `String` | `False` | `-` | `-` | `False` |
| `ano_referencia` | `Integer` | `True` | `-` | `-` | `False` |
| `titulo` | `String` | `True` | `-` | `-` | `False` |
| `prazo_limite` | `Date` | `True` | `-` | `-` | `False` |
| `status` | `String` | `False` | `'PENDENTE'` | `-` | `False` |
| `conteudo` | `JSONB` | `False` | `dict` | `-` | `False` |
| `percentual_completude` | `Float` | `False` | `0.0` | `-` | `False` |
| `campos_preenchidos` | `Integer` | `False` | `0` | `-` | `False` |
| `campos_totais` | `Integer` | `False` | `0` | `-` | `False` |
| `arquivo_id` | `UUID(as_uuid=True)` | `True` | `-` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

- **Constraints / Indexes (`__table_args__`):** `(CheckConstraint("tipo_relatorio IN ('PRESTACAO_CONTAS_FINANCEIRA', 'RELATORIO_ANUAL_MONITORAMENTO', 'AVALIACAO_INTERMEDIARIA', 'AVALIACAO_FINAL', 'INDICADORES_EVOLUCAO')", name='ck_relatorios_tipo'), CheckConstraint("status IN ('PENDENTE', 'EM_PREENCHIMENTO', 'CONCLUIDO', 'ENVIADO', 'APROVADO')", name='ck_relatorios_status'))`

#### `Usuario` → tabela `usuarios` (`app/models/usuario.py`)

| Coluna | Tipo | `nullable` | `default` | `ForeignKey` | `primary_key` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID(as_uuid=True)` | `False` | `uuid.uuid4 (server: text('gen_random_uuid()'))` | `-` | `True` |
| `google_id` | `String` | `True` | `-` | `-` | `False` |
| `email` | `String` | `False` | `-` | `[UNIQUE]` | `False` |
| `nome` | `String` | `True` | `-` | `-` | `False` |
| `foto` | `String` | `True` | `-` | `-` | `False` |
| `plataforma` | `Boolean` | `True` | `False` | `-` | `False` |
| `criado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |
| `atualizado_em` | `DateTime` | `True` | `agora_utc` | `-` | `False` |

**Total de Models ORM ativos:** 52

#### Tabelas SQL sem Model ORM (`app/db/migrations/versions/c0ffee0001ab_initial_schema.py`)

- `redes`: `id VARCHAR PRIMARY KEY`, `nome VARCHAR NOT NULL`, `ativa BOOLEAN NOT NULL DEFAULT TRUE`, `config JSONB`, `criado_em TIMESTAMPTZ`, `atualizado_em TIMESTAMPTZ`. Consumida via SQL bruto em `app/routers/redes.py`.
- `colecoes_documentos`: `id VARCHAR`, `rede_id VARCHAR`, `colecao VARCHAR`, `dados JSONB`, `criado_em TIMESTAMPTZ`, `atualizado_em TIMESTAMPTZ` (armazém genérico JSONB legado, consumido por `app/routers/legacy_genericos.py`).

### 1.2. Cadeia de Migrations Alembic (`app/db/migrations/versions/`)

| Ordem | Arquivo | `revision` | `down_revision` |
| :---: | :--- | :--- | :--- |
| 1 | `c0ffee0001ab_initial_schema.py` | `c0ffee0001ab` | `None` |
| 2 | `a1b2c3d4e5f6_continentes_puros_brics_ortogonal.py` | `a1b2c3d4e5f6` | `c0ffee0001ab` |
| 3 | `b2c3d4e5f6a7_drop_pei_columns_governanca_ies.py` | `b2c3d4e5f6a7` | `a1b2c3d4e5f6` |
| 4 | `c3d4e5f6a7b8_add_finalidade_acordos_cooperacao.py` | `c3d4e5f6a7b8` | `b2c3d4e5f6a7` |
| 5 | `d4e5f6a7b8c9_create_bancas_internacionais.py` | `d4e5f6a7b8c9` | `c3d4e5f6a7b8` |
| 6 | `e5f6a7b8c9d0_create_contrapartidas_faps.py` | `e5f6a7b8c9d0` | `d4e5f6a7b8c9` |
| 7 | `f6a7b8c9d0e1_create_onda0_relational_tables.py` | `f6a7b8c9d0e1` | `e5f6a7b8c9d0` |
| 8 | `a2b3c4d5e6f7_onda1_padronizacao_4_eixos_e_producao.py` | `a2b3c4d5e6f7` | `f6a7b8c9d0e1` |
| 9 | `b3c4d5e6f7a8_onda2_lacunas_normativas_edital.py` | `b3c4d5e6f7a8` | `a2b3c4d5e6f7` |
| 10 | `c4d5e6f7a8b9_dimensao2_visibilidade_e_bancas.py` | `c4d5e6f7a8b9` | `b3c4d5e6f7a8` |
| 11 | `d5e6f7a8b9c0_acordos_ppg_nivel_abrangencia.py` | `d5e6f7a8b9c0` | `c4d5e6f7a8b9` |
| 12 | `e6f7a8b9c0d1_onda3_conformidade_auxpe_e_metas_80.py` | `e6f7a8b9c0d1` | `d5e6f7a8b9c0` |
| 13 | `f7a8b9c0d1e2_onda4_views_analiticas_dashboards.py` | `f7a8b9c0d1e2` | `e6f7a8b9c0d1` |
| 14 | `g8b9c0d1e2f3_add_cita_capes_acoes_comunicacao.py` | `g8b9c0d1e2f3` | `f7a8b9c0d1e2` |
| 15 | `h9c0d1e2f3a4_rename_codigo_contrapartida.py` | `h9c0d1e2f3a4` | `g8b9c0d1e2f3` |

- **Integridade da cadeia:** Linha única contínua sem ramificações (`multiple heads`: **Não**). Head único atual: `h9c0d1e2f3a4`.
- **Migrations recentes (`g8b9c0d1e2f3` e `h9c0d1e2f3a4`):** Presentes na cadeia contínua (`f7a8b9c0d1e2` → `g8b9c0d1e2f3` → `h9c0d1e2f3a4`), e sincronizadas automaticamente no startup via `command.upgrade(alembic_cfg, "head")` no `lifespan` de `app/main.py`.

### 1.3. Bloco `lifespan` de `app/main.py`

1. **Diretório de uploads:** `os.makedirs(settings.upload_path, exist_ok=True)` (L59).
2. **Alembic sync:** `command.upgrade(alembic_cfg, "head")` (L68-69) seguido de `Base.metadata.create_all(bind=engine)` (L78).
3. **DDLs idempotentes (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS` / `CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS`):**
   - `diagnostico_ies`: `is_coordenadora BOOLEAN DEFAULT FALSE NOT NULL`, `possui_centro_idiomas BOOLEAN DEFAULT FALSE NOT NULL`, `possui_unidade_relacoes_internacionais BOOLEAN DEFAULT FALSE NOT NULL`.
   - `orcamento`: `ano_exercicio INTEGER`, `instituicao_id VARCHAR`, `tema_id VARCHAR`.
   - `tema`: `coordenador_id VARCHAR`.
   - `plano_acao`: `justificativa TEXT`, `objetivos TEXT`, `alinhamento_ods JSONB`, `acoes_inclusao TEXT`, `indicadores_metas JSONB`, `estrategias_comunicacao_externa TEXT`, `mecanismos_transferencia_conhecimento TEXT`.
   - `bolsas_mobilidade`: `origem_registro VARCHAR(32) DEFAULT 'MANUAL_EXTERNO' NOT NULL`.
   - `missoes_trabalho`: `origem_registro VARCHAR(32) DEFAULT 'MANUAL_EXTERNO' NOT NULL`.
   - `producoes_impacto_sociedade`: `titulo_producao VARCHAR(500)`, `descricao_impacto TEXT`, `parceiro_envolvido VARCHAR(255)`.
   - `arquivos`: `CREATE TABLE IF NOT EXISTS arquivos (...)` + `CREATE INDEX IF NOT EXISTS idx_arquivos_data_upload ON arquivos (data_upload)`.
4. **Views SQL criadas (`CREATE OR REPLACE VIEW`):**
   - `planos_acao` → `SELECT * FROM plano_acao`
   - `instituicoes_rede` → `SELECT * FROM diagnostico_ies`
   - `projetos_cooperacao` → `SELECT * FROM projetos_cooperacao_academica`
   - `bolsas` → `SELECT * FROM bolsas_mobilidade`
   - `missoes` → `SELECT * FROM missoes_trabalho`
   - `parcerias` → `SELECT * FROM acordos_cooperacao`
   - `cotutelas` → `SELECT * FROM cotutelas_dupla_titulacao`
   - `setor_nao_academico` → `SELECT * FROM parceiros_nao_academicos`
   - `producao_cientifica` → `SELECT * FROM producoes_intelectuais`
5. **Estado de Seed:**
   - Insere rede demonstrativa `'demo'` (`'Rede Piloto'`, `ativa=TRUE`, `config` JSONB) em `redes` com `ON CONFLICT (id) DO NOTHING`.
   - Insere `'demo'` em `painel_config` com `ON CONFLICT DO NOTHING`.
   - Sincroniza todas as redes de `redes` para `painel_config` com `ON CONFLICT (rede_id) DO NOTHING`.
6. **Hooks e Scheduler:** `registrar_hooks()` (L145) e `iniciar_scheduler()` (L149) no startup; `parar_scheduler()` (L156) no shutdown.

---

## 2. Schemas Pydantic e Endpoints FastAPI (`app/schemas/`, `app/routers/`)

### 2.1. Catálogo Completo de Rotas por Router

#### `app/routers/auth.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/auth/config` | `auth_config` | Sem query params de filtro |
| `POST` | `/api/auth/google` | `login_google` | - |
| `POST` | `/api/auth/login-admin` | `login_admin` | - |
| `GET` | `/api/auth/me` | `obter_me` | Sem query params de filtro |
| `GET` | `/api/auth/minhas-redes` | `minhas_redes` | Sem query params de filtro |
| `POST` | `/api/auth/hash-cpf` | `hash_cpf` | - |

#### `app/routers/casa.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/casa/{rede_id}/eventos/estatisticas` | `obter_estatisticas_eventos` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/casa/{rede_id}/eventos` | `listar_eventos` | Aplica SQL: `instituicao_id, tipo_evento, ies, tema_id, ano` |
| `POST` | `/api/casa/{rede_id}/eventos` | `criar_evento` | - |
| `GET` | `/api/casa/{rede_id}/eventos/{evento_id}` | `obter_evento` | Sem query params de filtro |
| `PUT` | `/api/casa/{rede_id}/eventos/{evento_id}` | `atualizar_evento` | - |
| `DELETE` | `/api/casa/{rede_id}/eventos/{evento_id}` | `remover_evento` | - |
| `GET` | `/api/casa/{rede_id}/estrangeiros/contagem` | `obter_contagem_estrangeiros` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/casa/{rede_id}/estrangeiros` | `listar_presencas` | Aplica SQL: `instituicao_id, categoria, apenas_nao_mobilidade, ies, tema_id, ano` |
| `POST` | `/api/casa/{rede_id}/estrangeiros` | `criar_presenca` | - |
| `GET` | `/api/casa/{rede_id}/estrangeiros/{presenca_id}` | `obter_presenca` | Sem query params de filtro |
| `PUT` | `/api/casa/{rede_id}/estrangeiros/{presenca_id}` | `atualizar_presenca` | - |
| `DELETE` | `/api/casa/{rede_id}/estrangeiros/{presenca_id}` | `remover_presenca` | - |
| `GET` | `/api/casa/{rede_id}/acolhimento` | `listar_acolhimento` | Aplica SQL: `ies, tema_id, ano` |
| `POST` | `/api/casa/{rede_id}/acolhimento` | `criar_acolhimento` | - |
| `GET` | `/api/casa/{rede_id}/acolhimento/{acolhimento_id}` | `obter_acolhimento` | Sem query params de filtro |
| `PUT` | `/api/casa/{rede_id}/acolhimento/{acolhimento_id}` | `atualizar_acolhimento` | - |
| `DELETE` | `/api/casa/{rede_id}/acolhimento/{acolhimento_id}` | `remover_acolhimento` | - |

#### `app/routers/colecoes_relacionais.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `GET` | `/apif'/{{rede}}/{colecao_nome}'` | `_listar` | Sem query params de filtro; Dinâmico p/ 13 coleções Onda 0; `listar_relacional` filtra `ies`/`instituicao_id`/`ies_emissora`, `tema_id`/`tema`, `ano`/`ano_referencia` se existirem no model |
| `GET` | `/apif'/{{rede}}/{colecao_nome}/{{doc_id}}'` | `_obter` | Sem query params de filtro; Dinâmico p/ 13 coleções Onda 0; `listar_relacional` filtra `ies`/`instituicao_id`/`ies_emissora`, `tema_id`/`tema`, `ano`/`ano_referencia` se existirem no model |
| `POST` | `/apif'/{{rede}}/{colecao_nome}'` | `_criar` | Dinâmico p/ 13 coleções Onda 0; `listar_relacional` filtra `ies`/`instituicao_id`/`ies_emissora`, `tema_id`/`tema`, `ano`/`ano_referencia` se existirem no model |
| `PUT` | `/apif'/{{rede}}/{colecao_nome}/{{doc_id}}'` | `_atualizar` | Dinâmico p/ 13 coleções Onda 0; `listar_relacional` filtra `ies`/`instituicao_id`/`ies_emissora`, `tema_id`/`tema`, `ano`/`ano_referencia` se existirem no model |
| `DELETE` | `/apif'/{{rede}}/{colecao_nome}/{{doc_id}}'` | `_excluir` | Dinâmico p/ 13 coleções Onda 0; `listar_relacional` filtra `ies`/`instituicao_id`/`ies_emissora`, `tema_id`/`tema`, `ano`/`ano_referencia` se existirem no model |

#### `app/routers/coletores.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/coletores/executar` | `disparar_coletores` | - |

#### `app/routers/configuracoes.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/configuracoes/{rede_id}` | `obter` | Sem query params de filtro |
| `PUT` | `/api/configuracoes/{rede_id}` | `atualizar` | - |

#### `app/routers/cooperacao.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/cooperacao/{rede_id}/acordos/estatisticas` | `obter_estatisticas_acordos` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/cooperacao/{rede_id}/acordos` | `listar_acordos` | Aplica SQL: `instituicao_id, regiao_geografica, tipo_parceria, tema_id, ies, ano` |
| `GET` | `/api/cooperacao/{rede_id}/acordos/{acordo_id}` | `obter_acordo` | Sem query params de filtro |
| `POST` | `/api/cooperacao/{rede_id}/acordos` | `criar_acordo` | - |
| `PUT` | `/api/cooperacao/{rede_id}/acordos/{acordo_id}` | `atualizar_acordo` | - |
| `DELETE` | `/api/cooperacao/{rede_id}/acordos/{acordo_id}` | `deletar_acordo` | - |
| `GET` | `/api/cooperacao/{rede_id}/parcerias` | `listar_parcerias_alias` | Aplica SQL: `instituicao_id, regiao_geografica, tipo_parceria, tema_id, ies, ano` |
| `POST` | `/api/cooperacao/{rede_id}/parcerias` | `criar_parceria_alias` | - |
| `GET` | `/api/cooperacao/{rede_id}/cotutelas/resumo-ppg` | `obter_resumo_cotutelas` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/cooperacao/{rede_id}/cotutelas` | `listar_cotutelas` | Aplica SQL: `ppg_id, tipo_titulacao, ano_referencia, ies, tema_id, ano` |
| `GET` | `/api/cooperacao/{rede_id}/cotutelas/{cotutela_id}` | `obter_cotutela` | Sem query params de filtro |
| `POST` | `/api/cooperacao/{rede_id}/cotutelas` | `criar_cotutela` | - |
| `PUT` | `/api/cooperacao/{rede_id}/cotutelas/{cotutela_id}` | `atualizar_cotutela` | - |
| `DELETE` | `/api/cooperacao/{rede_id}/cotutelas/{cotutela_id}` | `deletar_cotutela` | - |
| `GET` | `/api/cooperacao/{rede_id}/producoes-destaque/estatisticas` | `obter_estatisticas_producoes` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/cooperacao/{rede_id}/producoes-destaque` | `listar_producoes` | Aplica SQL: `tema_id, instituicao_id, is_impacto_nao_academico, ies, ano` |
| `GET` | `/api/cooperacao/{rede_id}/producoes-destaque/{producao_id}` | `obter_producao` | Sem query params de filtro |
| `POST` | `/api/cooperacao/{rede_id}/producoes-destaque` | `criar_producao` | - |
| `PUT` | `/api/cooperacao/{rede_id}/producoes-destaque/{producao_id}` | `atualizar_producao` | - |
| `DELETE` | `/api/cooperacao/{rede_id}/producoes-destaque/{producao_id}` | `deletar_producao` | - |
| `GET` | `/api/cooperacao/{rede_id}/bancas` | `listar_bancas` | Aplica SQL: `ppg_id, nivel, ies, tema_id, ano` |
| `POST` | `/api/cooperacao/{rede_id}/bancas` | `criar_banca` | - |
| `PUT` | `/api/cooperacao/{rede_id}/bancas/{banca_id}` | `atualizar_banca` | - |
| `DELETE` | `/api/cooperacao/{rede_id}/bancas/{banca_id}` | `deletar_banca` | - |
| `GET` | `/api/cooperacao/{rede_id}/projetos-cooperacao/estatisticas` | `obter_estatisticas_projetos_cooperacao` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/cooperacao/{rede_id}/projetos-cooperacao` | `listar_projetos_cooperacao` | Aplica SQL: `instituicao_id, fomento, ies, tema_id, ano` |
| `POST` | `/api/cooperacao/{rede_id}/projetos-cooperacao` | `criar_projeto_cooperacao` | - |
| `GET` | `/api/cooperacao/{rede_id}/projetos-cooperacao/{projeto_id}` | `obter_projeto_cooperacao` | Sem query params de filtro |
| `PUT` | `/api/cooperacao/{rede_id}/projetos-cooperacao/{projeto_id}` | `atualizar_projeto_cooperacao` | - |
| `DELETE` | `/api/cooperacao/{rede_id}/projetos-cooperacao/{projeto_id}` | `remover_projeto_cooperacao` | - |
| `GET` | `/api/cooperacao/{rede_id}/redes-internacionais/estatisticas` | `obter_estatisticas_redes_internacionais` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/cooperacao/{rede_id}/redes-internacionais` | `listar_redes_internacionais` | Aplica SQL: `ies, tema_id, ano` |
| `POST` | `/api/cooperacao/{rede_id}/redes-internacionais` | `criar_rede_internacional` | - |
| `PUT` | `/api/cooperacao/{rede_id}/redes-internacionais/{item_id}` | `atualizar_rede_internacional` | - |
| `DELETE` | `/api/cooperacao/{rede_id}/redes-internacionais/{item_id}` | `remover_rede_internacional` | - |
| `GET` | `/api/cooperacao/{rede_id}/visibilidade-internacional/estatisticas` | `obter_estatisticas_visibilidade_internacional` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/cooperacao/{rede_id}/visibilidade-internacional` | `listar_visibilidade_internacional` | Aplica SQL: `ies, tema_id, ano, tipo_registro` |
| `POST` | `/api/cooperacao/{rede_id}/visibilidade-internacional` | `criar_visibilidade_internacional` | - |
| `PUT` | `/api/cooperacao/{rede_id}/visibilidade-internacional/{item_id}` | `atualizar_visibilidade_internacional` | - |
| `DELETE` | `/api/cooperacao/{rede_id}/visibilidade-internacional/{item_id}` | `remover_visibilidade_internacional` | - |

#### `app/routers/curriculo.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/curriculo/{rede_id}/disciplinas/media-matriculados` | `obter_media_matriculados` | Aplica SQL: `agrupar_por, ies, tema_id, ano` |
| `GET` | `/api/curriculo/{rede_id}/disciplinas` | `listar_disciplinas` | Aplica SQL: `ppg_id, ano_letivo, ies, tema_id, ano` |
| `POST` | `/api/curriculo/{rede_id}/disciplinas` | `criar_disciplina` | - |
| `GET` | `/api/curriculo/{rede_id}/disciplinas/{disciplina_id}` | `obter_disciplina` | Sem query params de filtro |
| `PUT` | `/api/curriculo/{rede_id}/disciplinas/{disciplina_id}` | `atualizar_disciplina` | - |
| `DELETE` | `/api/curriculo/{rede_id}/disciplinas/{disciplina_id}` | `remover_disciplina` | - |
| `GET` | `/api/curriculo/{rede_id}/iniciativas/estatisticas` | `obter_estatisticas_iniciativas` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/curriculo/{rede_id}/iniciativas` | `listar_iniciativas` | Aplica SQL: `instituicao_id, tipo, ies, tema_id, ano` |
| `POST` | `/api/curriculo/{rede_id}/iniciativas` | `criar_iniciativa` | - |
| `GET` | `/api/curriculo/{rede_id}/iniciativas/{iniciativa_id}` | `obter_iniciativa` | Sem query params de filtro |
| `PUT` | `/api/curriculo/{rede_id}/iniciativas/{iniciativa_id}` | `atualizar_iniciativa` | - |
| `DELETE` | `/api/curriculo/{rede_id}/iniciativas/{iniciativa_id}` | `remover_iniciativa` | - |

#### `app/routers/diagnostico.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/diagnostico/{rede_id}` | `listar_diagnosticos` | Sem query params de filtro |
| `GET` | `/api/diagnostico/{rede_id}/ies/{ies}` | `obter_diagnostico` | Sem query params de filtro |
| `POST` | `/api/diagnostico/{rede_id}` | `salvar_diagnostico` | - |
| `PUT` | `/api/diagnostico/{rede_id}/ies/{ies}` | `atualizar_diagnostico` | - |
| `PATCH` | `/api/diagnostico/{rede_id}/ies/{ies}` | `atualizar_diagnostico` | - |
| `POST` | `/api/diagnostico/{rede_id}/ies/{ies}/submeter` | `submeter_diagnostico` | - |
| `GET` | `/api/diagnostico/{rede_id}/governanca` | `listar_governanca` | Aplica SQL: `ies, ano, tema_id` |
| `GET` | `/api/diagnostico/{rede_id}/governanca/{governanca_id}` | `obter_governanca` | Sem query params de filtro |
| `POST` | `/api/diagnostico/{rede_id}/governanca` | `salvar_governanca` | - |
| `PUT` | `/api/diagnostico/{rede_id}/governanca/{governanca_id}` | `atualizar_governanca` | - |
| `POST` | `/api/diagnostico/{rede_id}/governanca/semear` | `semear_governanca` | - |
| `POST` | `/api/diagnostico/{rede_id}/swot` | `salvar_swot` | - |

#### `app/routers/functions.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/functions/{nome}` | `executar_function` | - |

#### `app/routers/governanca.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/governanca/{rede_id}/comites` | `listar_comites` | Aplica SQL: `ies`; **Aceita mas NÃO aplica na query:** `tema_id, ano` |
| `POST` | `/api/governanca/{rede_id}/comites` | `criar_comite` | - |
| `GET` | `/api/governanca/{rede_id}/comites/paridade` | `obter_paridade_comite_gestor` | Sem query params de filtro |
| `GET` | `/api/governanca/{rede_id}/comites/{comite_id}` | `obter_comite` | Sem query params de filtro |
| `POST` | `/api/governanca/{rede_id}/comites/{comite_id}/membros` | `adicionar_membro_comite_com_rede` | - |
| `POST` | `/api/governanca/comites/{comite_id}/membros` | `adicionar_membro_comite_direto` | - |
| `DELETE` | `/api/governanca/{rede_id}/comites/{comite_id}/membros/{membro_id}` | `remover_membro_comite_com_rede` | - |
| `DELETE` | `/api/governanca/comites/{comite_id}/membros/{membro_id}` | `remover_membro_comite_direto` | - |
| `GET` | `/api/governanca/{rede_id}/plano` | `obter_plano_governanca_com_rede` | Sem query params de filtro |
| `GET` | `/api/governanca/plano` | `obter_plano_governanca_padrao` | Sem query params de filtro |
| `PUT` | `/api/governanca/{rede_id}/plano` | `atualizar_plano_governanca_com_rede` | - |
| `POST` | `/api/governanca/{rede_id}/plano` | `criar_ou_atualizar_plano_governanca_com_rede` | - |
| `PUT` | `/api/governanca/{rede_id}/plano/{plano_id}` | `atualizar_plano_governanca_por_id` | - |
| `PUT` | `/api/governanca/plano` | `atualizar_plano_governanca_padrao` | - |
| `GET` | `/api/governanca/{rede_id}/marcos` | `listar_marcos_com_rede` | Aplica SQL: `ano`; **Aceita mas NÃO aplica na query:** `ies, tema_id` |
| `GET` | `/api/governanca/marcos` | `listar_marcos_padrao` | Aplica SQL: `ano`; **Aceita mas NÃO aplica na query:** `ies, tema_id` |
| `POST` | `/api/governanca/{rede_id}/marcos/inicializar` | `inicializar_marcos_com_rede` | - |
| `POST` | `/api/governanca/marcos/inicializar` | `inicializar_marcos_padrao_rota` | - |
| `POST` | `/api/governanca/{rede_id}/marcos` | `criar_marco_com_rede` | - |
| `POST` | `/api/governanca/marcos` | `criar_marco_padrao` | - |
| `PUT` | `/api/governanca/{rede_id}/marcos/{marco_id}` | `atualizar_marco_com_rede` | - |
| `PUT` | `/api/governanca/marcos/{marco_id}` | `atualizar_marco_direto` | - |
| `GET` | `/api/governanca/{rede_id}/comunicacao` | `listar_acoes_comunicacao_com_rede` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/governanca/comunicacao` | `listar_acoes_comunicacao_padrao` | Aplica SQL: `ies, tema_id, ano` |
| `POST` | `/api/governanca/{rede_id}/comunicacao` | `criar_acao_comunicacao_com_rede` | - |
| `POST` | `/api/governanca/comunicacao` | `criar_acao_comunicacao_padrao` | - |
| `GET` | `/api/governanca/{rede_id}/comunicacao/{acao_id}` | `obter_acao_comunicacao_com_rede` | Sem query params de filtro |
| `PUT` | `/api/governanca/{rede_id}/comunicacao/{acao_id}` | `atualizar_acao_comunicacao_com_rede` | - |
| `DELETE` | `/api/governanca/{rede_id}/comunicacao/{acao_id}` | `deletar_acao_comunicacao_com_rede` | - |
| `DELETE` | `/api/governanca/comunicacao/{acao_id}` | `deletar_acao_comunicacao_direto` | - |
| `GET` | `/api/governanca/{rede_id}/compartilhamentos/estatisticas` | `obter_estatisticas_compartilhamentos` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/governanca/{rede_id}/compartilhamentos` | `listar_compartilhamentos` | Aplica SQL: `ies, tema_id, ano` |
| `POST` | `/api/governanca/{rede_id}/compartilhamentos` | `criar_compartilhamento` | - |
| `PUT` | `/api/governanca/{rede_id}/compartilhamentos/{item_id}` | `atualizar_compartilhamento` | - |
| `DELETE` | `/api/governanca/{rede_id}/compartilhamentos/{item_id}` | `remover_compartilhamento` | - |

#### `app/routers/impacto.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/impacto/{rede_id}/consolidado` | `obter_consolidado_impacto` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/impacto/{rede_id}/parceiros` | `listar_parceiros` | Aplica SQL: `instituicao_id, tema_id, tipo_entidade, ies, ano` |
| `GET` | `/api/impacto/{rede_id}/parceiros/{parceiro_id}` | `obter_parceiro` | Sem query params de filtro |
| `POST` | `/api/impacto/{rede_id}/parceiros` | `criar_parceiro` | - |
| `PUT` | `/api/impacto/{rede_id}/parceiros/{parceiro_id}` | `atualizar_parceiro` | - |
| `DELETE` | `/api/impacto/{rede_id}/parceiros/{parceiro_id}` | `deletar_parceiro` | - |
| `GET` | `/api/impacto/{rede_id}/setor-nao-academico` | `listar_setor_nao_academico_alias` | Aplica SQL: `instituicao_id, tema_id, tipo_entidade, ies, ano` |
| `GET` | `/api/impacto/{rede_id}/producoes` | `listar_producoes_impacto` | Aplica SQL: `instituicao_id, tema_id, ies, ano` |
| `GET` | `/api/impacto/{rede_id}/producoes/{producao_id}` | `obter_producao_impacto` | Sem query params de filtro |
| `POST` | `/api/impacto/{rede_id}/producoes` | `criar_producao_impacto` | - |
| `PUT` | `/api/impacto/{rede_id}/producoes/{producao_id}` | `atualizar_producao_impacto` | - |
| `DELETE` | `/api/impacto/{rede_id}/producoes/{producao_id}` | `deletar_producao_impacto` | - |

#### `app/routers/indicadores.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/indicadores/{rede_id}` | `listar_indicadores` | Aplica SQL: `dim, ies, tipo, tema_id, ano` |
| `GET` | `/api/indicadores/{rede_id}/alertas/metas-80` | `obter_alertas_metas` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/indicadores/{rede_id}/painel-consolidado` | `obter_painel_consolidado` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/indicadores/{rede_id}/assimetrias-regionais` | `obter_assimetrias_regionais` | Aplica SQL: `ies` |
| `GET` | `/api/indicadores/{rede_id}/por-tema` | `obter_consolidado_temas` | Aplica SQL: `tema_id` |
| `GET` | `/api/indicadores/{rede_id}/{indicador_id}` | `obter_indicador` | Sem query params de filtro |
| `POST` | `/api/indicadores/{rede_id}` | `criar_indicador` | - |
| `PUT` | `/api/indicadores/{rede_id}/{indicador_id}` | `atualizar_indicador` | - |
| `PATCH` | `/api/indicadores/{rede_id}/{indicador_id}/meta` | `definir_meta` | - |
| `DELETE` | `/api/indicadores/{rede_id}/{indicador_id}` | `deletar_indicador` | - |
| `GET` | `/api/indicadores/{rede_id}/baselines` | `listar_baselines` | Aplica SQL: `ies` |
| `GET` | `/api/indicadores/{rede_id}/baselines/{baseline_id}` | `obter_baseline` | Sem query params de filtro |
| `POST` | `/api/indicadores/{rede_id}/baselines` | `salvar_baseline` | - |
| `PUT` | `/api/indicadores/{rede_id}/baselines/{baseline_id}` | `atualizar_baseline` | - |
| `DELETE` | `/api/indicadores/{rede_id}/baselines/{baseline_id}` | `deletar_baseline` | - |

#### `app/routers/legacy_genericos.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/{rede}/{colecao}` | `listar_documentos` | Aplica SQL: `limite`; **USA JSONB (`colecoes_documentos`)** |
| `GET` | `/api/{rede}/{colecao}/{doc_id}` | `obter_documento` | Sem query params de filtro; **USA JSONB (`colecoes_documentos`)** |
| `POST` | `/api/{rede}/{colecao}` | `criar_documento` | **USA JSONB (`colecoes_documentos`)** |
| `PUT` | `/api/{rede}/{colecao}/{doc_id}` | `gravar_documento` | **USA JSONB (`colecoes_documentos`)** |
| `DELETE` | `/api/{rede}/{colecao}/{doc_id}` | `excluir_documento` | **USA JSONB (`colecoes_documentos`)** |

#### `app/routers/membros.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/membros/cadastrar` | `cadastrar_membro` | - |
| `PUT` | `/api/membros/alterar` | `alterar_membro` | - |
| `PUT` | `/api/membros/desativar` | `desativar_membro` | - |
| `POST` | `/api/membros/reenviar-convite` | `reenviar_convite` | - |
| `POST` | `/api/membros/hash-cpf` | `hash_cpf` | - |
| `POST` | `/api/membros/solicitar-comite-gestor` | `solicitar_comite_gestor` | - |
| `DELETE` | `/api/membros/descartar-solicitacao` | `descartar_solicitacao` | - |
| `GET` | `/api/membros/{rede}/notificacoes` | `listar_notificacoes` | Aplica SQL: `uid, limite` |
| `PUT` | `/api/membros/{rede}/notificacoes/{notif_id}/lida` | `marcar_notificacao_lida` | - |
| `GET` | `/api/membros/{rede}` | `listar_membros` | Aplica SQL: `ies` |
| `GET` | `/api/membros/{rede}/meus-dados` | `obter_meus_dados` | Sem query params de filtro |
| `PUT` | `/api/membros/{rede}/meus-dados` | `atualizar_meus_dados` | - |

#### `app/routers/mobilidade.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/mobilidade/{rede_id}/diagnostico/resumo` | `obter_resumo_diagnostico` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/mobilidade/{rede_id}/diagnostico` | `listar_diagnosticos` | Aplica SQL: `instituicao_id, tipo_fluxo, continente, ies, tema_id, ano` |
| `POST` | `/api/mobilidade/{rede_id}/diagnostico` | `criar_diagnostico` | - |
| `GET` | `/api/mobilidade/{rede_id}/diagnostico/{diag_id}` | `obter_diagnostico` | Sem query params de filtro |
| `PUT` | `/api/mobilidade/{rede_id}/diagnostico/{diag_id}` | `atualizar_diagnostico` | - |
| `DELETE` | `/api/mobilidade/{rede_id}/diagnostico/{diag_id}` | `remover_diagnostico` | - |
| `GET` | `/api/mobilidade/{rede_id}/execucao` | `obter_painel_execucao` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/mobilidade/{rede_id}/bolsas/estatisticas` | `obter_estatisticas_bolsas` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/mobilidade/{rede_id}/bolsas` | `listar_bolsas` | Aplica SQL: `instituicao_id, modalidade, tipo_fluxo, status_bolsa, origem_registro, ies, tema_id, ano` |
| `POST` | `/api/mobilidade/{rede_id}/bolsas` | `criar_bolsa` | - |
| `GET` | `/api/mobilidade/{rede_id}/bolsas/{bolsa_id}` | `obter_bolsa` | Sem query params de filtro |
| `PUT` | `/api/mobilidade/{rede_id}/bolsas/{bolsa_id}` | `atualizar_bolsa` | - |
| `DELETE` | `/api/mobilidade/{rede_id}/bolsas/{bolsa_id}` | `remover_bolsa` | - |
| `GET` | `/api/mobilidade/{rede_id}/missoes/estatisticas` | `obter_estatisticas_missoes` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/mobilidade/{rede_id}/missoes` | `listar_missoes` | Aplica SQL: `instituicao_id, tema_id, projeto_id, ies, ano` |
| `POST` | `/api/mobilidade/{rede_id}/missoes` | `criar_missao` | - |
| `GET` | `/api/mobilidade/{rede_id}/missoes/{missao_id}` | `obter_missao` | Sem query params de filtro |
| `PUT` | `/api/mobilidade/{rede_id}/missoes/{missao_id}` | `atualizar_missao` | - |
| `DELETE` | `/api/mobilidade/{rede_id}/missoes/{missao_id}` | `remover_missao` | - |
| `GET` | `/api/mobilidade/{rede_id}/editais-internos` | `listar_editais_internos` | Aplica SQL: `ies, tema_id, ano, tipo_fluxo` |
| `POST` | `/api/mobilidade/{rede_id}/editais-internos` | `criar_edital_interno` | - |
| `GET` | `/api/mobilidade/{rede_id}/editais-internos/{edital_id}` | `obter_edital_interno` | Sem query params de filtro |
| `PUT` | `/api/mobilidade/{rede_id}/editais-internos/{edital_id}` | `atualizar_edital_interno` | - |
| `DELETE` | `/api/mobilidade/{rede_id}/editais-internos/{edital_id}` | `remover_edital_interno` | - |

#### `app/routers/orcamento.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/orcamento/{rede_id}` | `listar` | Aplica SQL: `exercicio, rubrica, escopo, ies, tema, tema_id, ano` |
| `GET` | `/api/orcamento/{rede_id}/resumo` | `obter_resumo` | Aplica SQL: `exercicio, ies, tema_id, ano` |
| `GET` | `/api/orcamento/{rede_id}/contrapartidas` | `listar_contrapartidas` | Aplica SQL: `exercicio, ies, tema_id, ano` |
| `POST` | `/api/orcamento/{rede_id}/contrapartidas` | `criar_contrapartida` | - |
| `DELETE` | `/api/orcamento/{rede_id}/contrapartidas/{contrapartida_id}` | `deletar_contrapartida` | - |
| `POST` | `/api/orcamento/{rede_id}/contrapartidas/pre-carregar` | `pre_carregar_contrapartidas` | - |
| `GET` | `/api/orcamento/{rede_id}/contrapartidas/resumo-gaia` | `obter_resumo_contrapartidas` | Aplica SQL: `exercicio` |
| `GET` | `/api/orcamento/{rede_id}/faps` | `listar_faps` | Aplica SQL: `exercicio, ies, tema_id, ano` |
| `POST` | `/api/orcamento/{rede_id}/faps` | `criar_fap` | - |
| `DELETE` | `/api/orcamento/{rede_id}/faps/{fap_id}` | `deletar_fap` | - |
| `GET` | `/api/orcamento/{rede_id}/bolsas-cotas` | `listar_bolsas_cotas` | Aplica SQL: `ies, tema, ano` |
| `POST` | `/api/orcamento/{rede_id}/bolsas-cotas` | `criar_bolsa_cota` | - |
| `GET` | `/api/orcamento/{rede_id}/bolsas-cotas/{cota_id}` | `obter_bolsa_cota` | Sem query params de filtro |
| `PUT` | `/api/orcamento/{rede_id}/bolsas-cotas/{cota_id}` | `atualizar_bolsa_cota` | - |
| `DELETE` | `/api/orcamento/{rede_id}/bolsas-cotas/{cota_id}` | `remover_bolsa_cota` | - |
| `GET` | `/api/orcamento/{rede_id}/despesas` | `listar_despesas` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/orcamento/{rede_id}/repasses` | `listar_repasses` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/orcamento/{rede_id}/{orcamento_id}` | `obter` | Sem query params de filtro |
| `POST` | `/api/orcamento/{rede_id}` | `criar` | - |
| `PUT` | `/api/orcamento/{rede_id}/{orcamento_id}` | `atualizar` | - |
| `DELETE` | `/api/orcamento/{rede_id}/{orcamento_id}` | `deletar` | - |
| `POST` | `/api/orcamento/{rede_id}/registrar-repasse` | `registrar_repasse` | - |
| `POST` | `/api/orcamento/{rede_id}/registrar-despesa` | `registrar_despesa` | - |
| `POST` | `/api/orcamento/{rede_id}/corrigir-lancamento` | `corrigir_lancamento` | - |
| `GET` | `/api/rede/{rede_id}/orcamentos` | `listar_envelopes` | Aplica SQL: `ies, tema_id, ano` |
| `POST` | `/api/rede/{rede_id}/orcamentos` | `criar_envelope` | - |
| `PUT` | `/api/rede/{rede_id}/orcamentos/{orcamento_id}` | `atualizar_envelope` | - |
| `DELETE` | `/api/rede/{rede_id}/orcamentos/{orcamento_id}` | `excluir_envelope` | - |

#### `app/routers/planejamento.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/planejamento/{rede_id}/temas` | `listar_temas` | Aplica SQL: `ies, tema_id`; **Aceita mas NÃO aplica na query:** `ano` |
| `GET` | `/api/planejamento/{rede_id}/temas/{tema_nome}` | `obter_tema` | Sem query params de filtro |
| `POST` | `/api/planejamento/{rede_id}/temas` | `criar_tema` | - |
| `PUT` | `/api/planejamento/{rede_id}/temas/{tema_nome}` | `atualizar_tema` | - |
| `DELETE` | `/api/planejamento/{rede_id}/temas/{tema_nome}` | `deletar_tema` | - |
| `GET` | `/api/planejamento/{rede_id}/planos` | `listar_planos` | Aplica SQL: `tema_nome, ies, status_filtro, tema_id, ano` |
| `GET` | `/api/planejamento/{rede_id}/planos/{plano_id}` | `obter_plano` | Sem query params de filtro |
| `POST` | `/api/planejamento/{rede_id}/planos` | `criar_plano` | - |
| `PUT` | `/api/planejamento/{rede_id}/planos/{plano_id}` | `atualizar_plano` | - |
| `DELETE` | `/api/planejamento/{rede_id}/planos/{plano_id}` | `deletar_plano` | - |
| `POST` | `/api/planejamento/{rede_id}/planos/sincronizar-indicadores` | `sincronizar_indicadores_planos` | - |
| `GET` | `/api/planejamento/{rede_id}/pei` | `listar_peis` | Aplica SQL: `ies, ano`; **Aceita mas NÃO aplica na query:** `tema_id` |
| `GET` | `/api/planejamento/{rede_id}/pei/{ies}` | `obter_pei` | Sem query params de filtro |
| `POST` | `/api/planejamento/{rede_id}/pei` | `salvar_pei` | - |
| `GET` | `/api/planejamento/{rede_id}/temas/{tema_nome}/ppgs` | `listar_ppgs_tema` | Aplica SQL: `ies, tema_id`; **Aceita mas NÃO aplica na query:** `ano` |
| `POST` | `/api/planejamento/{rede_id}/temas/{tema_nome}/ppgs` | `vincular_ppg_tema` | - |
| `DELETE` | `/api/planejamento/{rede_id}/temas/ppgs/{vinculo_id}` | `desvincular_ppg_tema` | - |
| `GET` | `/api/planejamento/{rede_id}/temas/{tema_nome}/validar-ppgs` | `validar_ppg_coordenadora` | Sem query params de filtro |
| `GET` | `/api/rede/{rede_id}/tema_ppgs` | `listar_tema_ppgs` | Aplica SQL: `tema_nome, ies, tema_id`; **Aceita mas NÃO aplica na query:** `ano` |
| `POST` | `/api/rede/{rede_id}/tema_ppgs` | `criar_tema_ppg` | - |
| `DELETE` | `/api/rede/{rede_id}/tema_ppgs/{vinculo_id}` | `remover_tema_ppg` | - |

#### `app/routers/producoes.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/producoes/{rede_id}/consolidado-diagnostico` | `obter_consolidado_diagnostico_endpoint` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/producoes/{rede_id}/evolucao-anual` | `obter_evolucao_anual_endpoint` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/producoes/{rede_id}/resumo-painel` | `obter_resumo_painel_endpoint` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/producoes/{rede_id}/artigos` | `listar_artigos_endpoint` | Aplica SQL: `pagina, limite, ies, tema_id, ano, coautoria_int, busca` |
| `GET` | `/api/producoes/{rede_id}/estatisticas` | `obter_estatisticas` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/producoes/{rede_id}` | `listar_producoes` | Aplica SQL: `fase_projeto, categoria, instituicao_id, tema_id, is_destaque_impacto, possui_credito_capes, ies, ano` |
| `GET` | `/api/producoes/{rede_id}/propriedade-intelectual` | `listar_propriedade_intelectual` | Aplica SQL: `ies, tema_id, ano` |
| `POST` | `/api/producoes/{rede_id}/propriedade-intelectual` | `criar_propriedade_intelectual` | - |
| `GET` | `/api/producoes/{rede_id}/propriedade-intelectual/{pi_id}` | `obter_propriedade_intelectual` | Sem query params de filtro |
| `PUT` | `/api/producoes/{rede_id}/propriedade-intelectual/{pi_id}` | `atualizar_propriedade_intelectual` | - |
| `DELETE` | `/api/producoes/{rede_id}/propriedade-intelectual/{pi_id}` | `remover_propriedade_intelectual` | - |
| `GET` | `/api/producoes/{rede_id}/{producao_id}` | `obter_producao` | Sem query params de filtro |
| `POST` | `/api/producoes/{rede_id}` | `criar_producao` | - |
| `PUT` | `/api/producoes/{rede_id}/{producao_id}` | `atualizar_producao` | - |
| `DELETE` | `/api/producoes/{rede_id}/{producao_id}` | `deletar_producao` | - |

#### `app/routers/redes.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/redes/` | `listar_redes_plataforma` | Sem query params de filtro |
| `GET` | `/api/redes/{rede_id}` | `obter_rede` | Sem query params de filtro |
| `POST` | `/api/redes/` | `criar_rede` | - |
| `PUT` | `/api/redes/{rede_id}/vigencia` | `definir_vigencia` | - |

#### `app/routers/relatorios.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/relatorios/{rede_id}` | `listar_relatorios_rede` | Aplica SQL: `ies, tema_id, ano, ano_referencia` |
| `POST` | `/api/relatorios/{rede_id}` | `criar_relatorio_rede` | - |
| `DELETE` | `/api/relatorios/{rede_id}/{rel_id}` | `excluir_relatorio_rede` | - |
| `GET` | `/api/relatorios/{rede_id}/status` | `obter_status_relatorios` | Aplica SQL: `ies, tema_id, ano` |
| `GET` | `/api/relatorios/{rede_id}/{tipo_relatorio}/exportar` | `exportar_relatorio` | Aplica SQL: `formato` |
| `GET` | `/api/relatorios/{rede_id}/{tipo_relatorio}` | `obter_relatorio_detalhe` | Sem query params de filtro |
| `PUT` | `/api/relatorios/{rede_id}/{tipo_relatorio}` | `salvar_relatorio_conteudo` | - |
| `POST` | `/api/relatorios/{rede_id}/{tipo_relatorio}/disparar-alerta-teste` | `disparar_alerta_teste` | - |
| `POST` | `/api/relatorios/cronograma` | `gerar_cronograma` | - |
| `POST` | `/api/relatorios/envio` | `registrar_envio` | - |
| `POST` | `/api/relatorios/parecer` | `registrar_parecer` | - |
| `POST` | `/api/relatorios/devolucao` | `registrar_devolucao` | - |

#### `app/routers/uploads.py`

| Método | Path | Função | Filtros Query (`GET`) / Observações |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/upload` | `upload_padronizado` | - |
| `GET` | `/api/files/{id}` | `servir_arquivo_por_id` | Aplica SQL: `download` |
| `POST` | `/api/uploads/{rede}/{categoria}` | `upload_arquivo` | - |
| `GET` | `/api/uploads/{rede}/{categoria}/{filename}` | `obter_arquivo` | Sem query params de filtro |
| `POST` | `/api/{rede}/upload/{categoria}` | `upload_arquivo_legado` | - |

### 2.2. Uso de Armazém Genérico JSONB (`colecoes_documentos`)

- **`app/routers/colecoes_relacionais.py`:** **NÃO** usa JSONB (`colecoes_documentos`). Persiste diretamente nas 13 tabelas relacionais da Onda 0 (`riscos`, `reunioes`, `termos`, `despesas`, `repasses`, `comunicacao_ppgs`, `acolhimento_iah`, `propriedade_intelectual`, `documentos`, `editais_internos`, `bolsas_cotas`, `beneficiarios`, `diagnostico_swot`).
- **`app/routers/legacy_genericos.py`:** **SIM**, todas as 5 rotas (`GET /{rede}/{colecao}`, `GET /{rede}/{colecao}/{doc_id}`, `POST /{rede}/{colecao}`, `PUT /{rede}/{colecao}/{doc_id}`, `DELETE /{rede}/{colecao}/{doc_id}`) operam sobre a tabela JSONB `colecoes_documentos` (com sincronização secundária para `tema` e `diagnostico_ies`).

### 2.3. Divergências entre Schemas Pydantic (`Create`/`Update`) e Models ORM

- **EventoIaHCreate (app/schemas/casa.py) <-> EventoIaH (app/models/casa.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **EventoIaHUpdate (app/schemas/casa.py) <-> EventoIaH (app/models/casa.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **PresencaEstrangeiroCreate (app/schemas/casa.py) <-> PresencaEstrangeiro (app/models/casa.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **PresencaEstrangeiroUpdate (app/schemas/casa.py) <-> PresencaEstrangeiro (app/models/casa.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **ProjetoCooperacaoAcademicaCreate (app/schemas/casa.py) <-> ProjetoCooperacaoAcademica (app/models/cooperacao.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['ano', 'ano_inicio', 'arquivo_id', 'moeda', 'status', 'tema_id', 'valor_captado']`
- **ProjetoCooperacaoAcademicaUpdate (app/schemas/casa.py) <-> ProjetoCooperacaoAcademica (app/models/cooperacao.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['ano', 'ano_inicio', 'arquivo_id', 'moeda', 'status', 'tema_id', 'valor_captado']`
- **AcolhimentoIahCreate (app/schemas/casa.py) <-> AcolhimentoIah (app/models/onda0_entidades.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['dados_extras']`
- **AcolhimentoIahUpdate (app/schemas/casa.py) <-> AcolhimentoIah (app/models/onda0_entidades.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['dados_extras']`
- **PainelConfigUpdate (app/schemas/configuracao.py) <-> PainelConfig (app/models/rede.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **AcordoCooperacaoCreate (app/schemas/cooperacao.py) <-> AcordoCooperacao (app/models/cooperacao.py)**
  - `ONLY IN SCHEMA: ['is_parceiro_nao_academico', 'qtd_alunos_beneficiados', 'tipo_titulacao']`
- **AcordoCooperacaoUpdate (app/schemas/cooperacao.py) <-> AcordoCooperacao (app/models/cooperacao.py)**
  - `ONLY IN SCHEMA: ['is_parceiro_nao_academico', 'qtd_alunos_beneficiados', 'tipo_titulacao']`
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['arquivo_id']`
- **CotutelaDuplaTitulacaoCreate (app/schemas/cooperacao.py) <-> CotutelaDuplaTitulacao (app/models/cooperacao.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **CotutelaDuplaTitulacaoUpdate (app/schemas/cooperacao.py) <-> CotutelaDuplaTitulacao (app/models/cooperacao.py)**
  - `ONLY IN SCHEMA: ['is_parceiro_nao_academico', 'nivel_abrangencia']`
- **ProducaoDestaqueCreate (app/schemas/cooperacao.py) <-> ProducaoDestaque (app/models/cooperacao.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **ProducaoDestaqueUpdate (app/schemas/cooperacao.py) <-> ProducaoDestaque (app/models/cooperacao.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
  - `[UNMAPPED] app/schemas/cooperacao.py::ConvenioCooperacaoLegacyCreate`
- **BancaInternacionalCreate (app/schemas/cooperacao.py) <-> BancaInternacional (app/models/cooperacao.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **BancaInternacionalUpdate (app/schemas/cooperacao.py) <-> BancaInternacional (app/models/cooperacao.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **ProjetoCooperacaoAcademicaCreate (app/schemas/cooperacao.py) <-> ProjetoCooperacaoAcademica (app/models/cooperacao.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **ProjetoCooperacaoAcademicaUpdate (app/schemas/cooperacao.py) <-> ProjetoCooperacaoAcademica (app/models/cooperacao.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **RedeInternacionalCreate (app/schemas/cooperacao.py) <-> RedeInternacional (app/models/cooperacao.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **RedeInternacionalUpdate (app/schemas/cooperacao.py) <-> RedeInternacional (app/models/cooperacao.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **VisibilidadeInternacionalCreate (app/schemas/cooperacao.py) <-> VisibilidadeInternacional (app/models/cooperacao.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **VisibilidadeInternacionalUpdate (app/schemas/cooperacao.py) <-> VisibilidadeInternacional (app/models/cooperacao.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **DisciplinaIocCreate (app/schemas/curriculo.py) <-> DisciplinaIoc (app/models/curriculo.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **DisciplinaIocUpdate (app/schemas/curriculo.py) <-> DisciplinaIoc (app/models/curriculo.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **IniciativaIocCreate (app/schemas/curriculo.py) <-> IniciativaIoc (app/models/curriculo.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **IniciativaIocUpdate (app/schemas/curriculo.py) <-> IniciativaIoc (app/models/curriculo.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **DiagnosticoIesCreate (app/schemas/diagnostico.py) <-> DiagnosticoIes (app/models/rede.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['data_envio']`
- **DiagnosticoIesUpdate (app/schemas/diagnostico.py) <-> DiagnosticoIes (app/models/rede.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['cnpj', 'data_envio', 'endereco_sede', 'ies', 'municipio', 'nao_possui', 'natureza_juridica', 'nome_completo', 'outras_iniciativas', 'uf']`
- **GovernancaIesCreate (app/schemas/diagnostico.py) <-> GovernancaIes (app/models/governanca.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['centro_linguistico_arquivo_id', 'recursos_arquivo_id', 'unidade_ri_arquivo_id']`
- **GovernancaIesUpdate (app/schemas/diagnostico.py) <-> GovernancaIes (app/models/governanca.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['ano', 'centro_linguistico_arquivo_id', 'ies', 'recursos_arquivo_id', 'semeado_de', 'unidade_ri_arquivo_id']`
- **MembroComiteCreate (app/schemas/governanca.py) <-> MembroComite (app/models/governanca.py)**
  - `ONLY IN SCHEMA: ['is_coordenadora', 'tipo_comite']`
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['comite_id']`
- **ComiteCreate (app/schemas/governanca.py) <-> ComiteRede (app/models/governanca.py)**
  - `ONLY IN SCHEMA: ['membros']`
- **PlanoGovernancaUpdate (app/schemas/governanca.py) <-> PlanoGovernanca (app/models/governanca.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['ano_vigencia', 'arquivo_id']`
- **MarcoGovernancaCreate (app/schemas/governanca.py) <-> MarcoGovernanca (app/models/governanca.py)**
  - `ONLY IN SCHEMA: ['arquivo_comprobatorio_id']`
- **MarcoGovernancaUpdate (app/schemas/governanca.py) <-> MarcoGovernanca (app/models/governanca.py)**
  - `ONLY IN SCHEMA: ['arquivo_comprobatorio_id']`
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['tipo_marco']`
- **AcaoComunicacaoCreate (app/schemas/governanca.py) <-> AcaoComunicacao (app/models/governanca.py)**
  - `ONLY IN SCHEMA: ['arquivo_comprovacao_id']`
- **AcaoComunicacaoUpdate (app/schemas/governanca.py) <-> AcaoComunicacao (app/models/governanca.py)**
  - `ONLY IN SCHEMA: ['arquivo_comprovacao_id']`
  - `[UNMAPPED] app/schemas/governanca.py::PlanoGovernancaRedeCreate`
- **RiscoInstitucionalCreate (app/schemas/governanca.py) <-> RiscoInstitucional (app/models/onda0_entidades.py)**
  - `ONLY IN SCHEMA: ['descricao']`
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['ano_referencia', 'evidencia_arquivo_id', 'instituicao_id', 'prazo_mitigacao', 'tema_id']`
  - `[UNMAPPED] app/schemas/governanca.py::AcaoComunicacaoLegacyCreate`
- **CompartilhamentoInfraestruturaCreate (app/schemas/governanca.py) <-> CompartilhamentoInfraestrutura (app/models/governanca.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **CompartilhamentoInfraestruturaUpdate (app/schemas/governanca.py) <-> CompartilhamentoInfraestrutura (app/models/governanca.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **ParceiroNaoAcademicoCreate (app/schemas/impacto.py) <-> ParceiroNaoAcademico (app/models/impacto.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['ano', 'arquivo_id']`
- **ParceiroNaoAcademicoUpdate (app/schemas/impacto.py) <-> ParceiroNaoAcademico (app/models/impacto.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['ano', 'arquivo_id']`
- **ProducaoImpactoSociedadeCreate (app/schemas/impacto.py) <-> ProducaoImpactoSociedade (app/models/impacto.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['arquivo_id']`
- **ProducaoImpactoSociedadeUpdate (app/schemas/impacto.py) <-> ProducaoImpactoSociedade (app/models/impacto.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['arquivo_id']`
- **DimensaoIndicadorCreate (app/schemas/indicadores.py) <-> DimensaoIndicador (app/models/indicadores.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **DimensaoIndicadorUpdate (app/schemas/indicadores.py) <-> DimensaoIndicador (app/models/indicadores.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['data_inicio', 'dim', 'nome']`
- **DimensaoBaselineCreate (app/schemas/indicadores.py) <-> DimensaoBaseline (app/models/indicadores.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **DimensaoBaselineUpdate (app/schemas/indicadores.py) <-> DimensaoBaseline (app/models/indicadores.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['ies']`
- **DiagnosticoMobilidadeCreate (app/schemas/mobilidade.py) <-> DiagnosticoMobilidade (app/models/mobilidade.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **DiagnosticoMobilidadeUpdate (app/schemas/mobilidade.py) <-> DiagnosticoMobilidade (app/models/mobilidade.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **BolsaMobilidadeCreate (app/schemas/mobilidade.py) <-> BolsaMobilidade (app/models/mobilidade.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['ano', 'arquivo_id']`
- **BolsaMobilidadeUpdate (app/schemas/mobilidade.py) <-> BolsaMobilidade (app/models/mobilidade.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['ano', 'arquivo_id', 'continente', 'is_brics']`
- **MissaoTrabalhoCreate (app/schemas/mobilidade.py) <-> MissaoTrabalho (app/models/mobilidade.py)**
  - `ONLY IN SCHEMA: ['continente', 'diarias_equivalentes_auxpe', 'is_brics']`
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['ano', 'arquivo_id']`
- **MissaoTrabalhoUpdate (app/schemas/mobilidade.py) <-> MissaoTrabalho (app/models/mobilidade.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['ano', 'arquivo_id']`
- **EditalInternoCreate (app/schemas/mobilidade.py) <-> EditalInterno (app/models/onda0_entidades.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **EditalInternoUpdate (app/schemas/mobilidade.py) <-> EditalInterno (app/models/onda0_entidades.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **OrcamentoCreate (app/schemas/orcamento.py) <-> Orcamento (app/models/orcamento.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['arquivo_id']`
- **OrcamentoUpdate (app/schemas/orcamento.py) <-> Orcamento (app/models/orcamento.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['arquivo_id', 'escopo', 'exercicio', 'fonte', 'nome', 'rubrica', 'tipo_recurso_auxpe', 'vedacao_verificada']`
- **OrcamentoEnvelopeCreate (app/schemas/orcamento.py) <-> Orcamento (app/models/orcamento.py)**
  - `ONLY IN SCHEMA: ['agenciaFinanciadora', 'linhas', 'valorTotalAprovado', 'vigenciaFim', 'vigenciaInicio']`
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['ano_exercicio', 'aprovado', 'arquivo_id', 'coordenador', 'escopo', 'executado', 'exercicio', 'fonte', 'fonte_nome', 'ies', 'instituicao_id', 'instrumento_repasse', 'missao_parametros', 'natureza_despesa', 'nivel', 'nome', 'papel', 'projeto_id', 'rubrica', 'solicitado', 'tema', 'tema_id', 'tipo_recurso_auxpe', 'valor_empenhado', 'vedacao_verificada']`
- **OrcamentoEnvelopeUpdate (app/schemas/orcamento.py) <-> Orcamento (app/models/orcamento.py)**
  - `ONLY IN SCHEMA: ['agenciaFinanciadora', 'linhas', 'valorTotalAprovado', 'vigenciaFim', 'vigenciaInicio']`
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['ano_exercicio', 'aprovado', 'arquivo_id', 'coordenador', 'escopo', 'executado', 'exercicio', 'fonte', 'fonte_nome', 'ies', 'instituicao_id', 'instrumento_repasse', 'missao_parametros', 'natureza_despesa', 'nivel', 'nome', 'papel', 'projeto_id', 'rubrica', 'solicitado', 'tema', 'tema_id', 'tipo_recurso_auxpe', 'valor_empenhado', 'vedacao_verificada']`
- **ContrapartidaCreate (app/schemas/orcamento.py) <-> Contrapartida (app/models/orcamento.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **FapCreate (app/schemas/orcamento.py) <-> Fap (app/models/orcamento.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['arquivo_id', 'tema_id']`
- **BolsaCotaCreate (app/schemas/orcamento.py) <-> BolsaCota (app/models/onda0_entidades.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **BolsaCotaUpdate (app/schemas/orcamento.py) <-> BolsaCota (app/models/onda0_entidades.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **TemaCreate (app/schemas/planejamento.py) <-> Tema (app/models/rede.py)**
  - `ONLY IN SCHEMA: ['user_id']`
- **TemaUpdate (app/schemas/planejamento.py) <-> Tema (app/models/rede.py)**
  - `ONLY IN SCHEMA: ['user_id']`
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['nome']`
- **PlanoAcaoCreate (app/schemas/planejamento.py) <-> PlanoAcao (app/models/rede.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['ano_meta', 'arquivo_id']`
  - `[UNMAPPED] app/schemas/planejamento.py::PlanoAcaoLegacyCreate`
- **PlanoAcaoUpdate (app/schemas/planejamento.py) <-> PlanoAcao (app/models/rede.py)**
  - `ONLY IN ORM (excl id/rede_id/timestamps): ['ano_meta', 'arquivo_id', 'tema_nome']`
- **PlanoAcaoPeiCreate (app/schemas/planejamento.py) <-> PlanoAcaoPei (app/models/governanca.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **PlanoAcaoPeiUpdate (app/schemas/planejamento.py) <-> PlanoAcaoPei (app/models/governanca.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
  - `[UNMAPPED] app/schemas/planejamento.py::ProjetoCreate`
  - `[UNMAPPED] app/schemas/planejamento.py::ProjetoUpdate`
- **TemaPpgCreate (app/schemas/planejamento.py) <-> TemaPpg (app/models/rede.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **ProducaoIntelectualCreate (app/schemas/producoes.py) <-> ProducaoIntelectual (app/models/producao.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **ProducaoIntelectualUpdate (app/schemas/producoes.py) <-> ProducaoIntelectual (app/models/producao.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
  - `[UNMAPPED] app/schemas/producoes.py::ProducaoCientificaLegacyCreate`
- **PropriedadeIntelectualCreate (app/schemas/producoes.py) <-> PropriedadeIntelectual (app/models/onda0_entidades.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).
- **PropriedadeIntelectualUpdate (app/schemas/producoes.py) <-> PropriedadeIntelectual (app/models/onda0_entidades.py)**
  - Paridade exata (excl. `id`, `rede_id`, timestamps).

---

## 3. Formulários Dinâmicos, Campos, Opções e Roteamento (`cadastro-campos.js`, `form-cadastro.js`)

### 3.1. Aliases (`ALIASES_SSOT`) e Roteamento de Submissão (`form-cadastro.js`)

- **`ALIASES_SSOT` (`cadastro-campos.js`):**
  - `convenios` → `acordos_cooperacao`
  - `producoes_destaque` → `producao_cientifica`
  - `afastamentos` → `mobilidade`
- **Roteamento em `resolverEndpointRelacional(colecao, rede, dados, cfg)` (`form-cadastro.js` L704-750):**
  - `convenios`, `acordos_cooperacao` → `/api/cooperacao/{rede}/acordos`
  - `projetos_cooperacao`, `projetos_cooperacao_academica` → `/api/cooperacao/{rede}/projetos-cooperacao`
  - `redes_internacionais` → `/api/cooperacao/{rede}/redes-internacionais`
  - `visibilidade_internacional` → `/api/cooperacao/{rede}/visibilidade-internacional`
  - `compartilhamento_infraestrutura` → `/api/governanca/{rede}/compartilhamentos`
  - `cotutelas_dupla_titulacao`, `cotutelas` → `/api/cooperacao/{rede}/cotutelas`
  - `producoes_destaque`, `producao_cientifica` → `/api/producoes/{rede}`
  - `bancas_internacionais` → `/api/cooperacao/{rede}/bancas`
  - `presencas_internacionais` → `/api/casa/{rede}/estrangeiros`
  - `propriedade_intelectual` → `/api/producoes/{rede}/propriedade-intelectual`
  - `setor_nao_academico`, `parceiros_nao_academicos` → `/api/impacto/{rede}/parceiros`
  - `producoes_impacto_sociedade` → `/api/impacto/{rede}/producoes`
  - `contrapartidas` → `/api/orcamento/{rede}/contrapartidas`
  - `faps` → `/api/orcamento/{rede}/faps`
  - `bolsas_cotas` → `/api/orcamento/{rede}/bolsas-cotas`
  - `comunicacao` → `/api/governanca/{rede}/comunicacao`
  - `governanca` → `/api/governanca/{rede}/plano`
  - `marcos_governanca` → `/api/governanca/{rede}/marcos`
  - `planos` → `/api/planejamento/{rede}/planos`
  - `plano_acao_pei` → `/api/planejamento/{rede}/pei`
  - `temas` → `/api/planejamento/{rede}/temas`
  - `diagnostico_mobilidade` → `/api/mobilidade/{rede}/diagnostico`
  - `bolsas`, `afastamentos`, `mobilidade` → `/api/mobilidade/{rede}/bolsas`
  - `editais_internos` → `/api/mobilidade/{rede}/editais-internos`
  - `missoes_trabalho` → `/api/mobilidade/{rede}/missoes`
  - `acolhimento_iah` → `/api/casa/{rede}/acolhimento`
  - `relatorios` → `/api/relatorios/{rede}`
  - `orcamento` → `/api/orcamento/{rede}`
  - `governanca_ies` → `/api/diagnostico/{rede}/governanca`
  - `diagnostico` → `/api/diagnostico/{rede}`
  - `dimensoes` → `/api/indicadores/{rede}`
  - `dimensoes_baseline` → `/api/indicadores/{rede}/baselines`
  - `curriculo_internacional` (`registro` / `variante`): `disciplina` → `/api/curriculo/{rede}/disciplinas`; `curso` → `/api/curriculo/{rede}/iniciativas`; `evento` → `/api/casa/{rede}/eventos`; `acolhimento` → `/api/casa/{rede}/acolhimento`
  - **Fallback `/api/{rede}/{colecao}`:** `diagnostico_swot`, `beneficiarios`, `comunicacao_ppgs`, `riscos`, `documentos`, `termos`, `despesas`, `repasses`, `reunioes` (todos interceptados por `colecoes_relacionais.py`, exceto `curriculo_internacional:ies` ou coleções não migradas que caem em `legacy_genericos.py`).

### 3.2. Catálogo Completo de Formulários e Campos (`cadastro-campos.js`)

#### FORM: orcamento (L6) | titulo='linha orçamentária'
- **-- Variante '' (L9) [22 campos] --**
  - `escopo | tipo=texto | obrig=False | ro=False |`
  - `nome | tipo=texto | obrig=False | ro=False |`
  - `coordenador | tipo=texto | obrig=False | ro=False |`
  - `papel | tipo=texto | obrig=False | ro=False |`
  - `aprovado | tipo=moeda | obrig=False | ro=False |`
  - `executado | tipo=moeda | obrig=False | ro=False |`
  - `ordem | tipo=numero | obrig=False | ro=False |`
  - `exercicio | tipo=numero | obrig=False | ro=False |`
  - `fonte | tipo=select | obrig=False | ro=False | opcoes_estaticas=['capes', 'fap', 'contrapartida_ies', 'internacional', 'outra']`
  - `ies_tema | tipo=texto | obrig=False | ro=False |`
  - `instrumento_repasse | tipo=select | obrig=False | ro=False | opcoes_estaticas=['descentralizacao_orcamentaria', 'transferencia_voluntaria', 'auxpe', 'outro']`
  - `natureza_despesa | tipo=select | obrig=False | ro=False | opcoes_estaticas=['custeio', 'capital', 'missoes', 'bolsas']`
  - `nivel | tipo=select | obrig=False | ro=False | opcoes_estaticas=['comite_gestor', 'tema', 'projeto']`
  - `projeto_id | tipo=texto | obrig=False | ro=False |`
  - `rubrica | tipo=select | obrig=False | ro=False | opcoes_estaticas=['missoes_trabalho', 'manutencao_projetos', 'bolsas']`
  - `solicitado | tipo=moeda | obrig=False | ro=False |`
  - `valor_empenhado | tipo=moeda | obrig=False | ro=False |`
  - `tema | tipo=texto | obrig=False | ro=False |`
  - `ies | tipo=texto | obrig=False | ro=False |`
  - `tipo_recurso_auxpe | tipo=select | obrig=False | ro=False | opcoes_estaticas=['CUSTEIO', 'CAPITAL', 'BOLSA', 'AUXILIO_PESQUISADOR']`
  - `vedacao_verificada | tipo=booleano | obrig=False | ro=False |`
  - `arquivo_id | tipo=arquivo | obrig=False | ro=False |`
#### FORM: temas (L192) | titulo='tema estratégico'
- **-- Variante '' (L195) [9 campos] --**
  - `numero | tipo=numero | obrig=False | ro=False |`
  - `nome | tipo=texto | obrig=False | ro=False |`
  - `coordenador | tipo=texto | obrig=False | ro=False |`
  - `ods | tipo=lista | obrig=False | ro=False |  numerico=True`
  - `politicas | tipo=lista | obrig=False | ro=False |`
  - `ies_participantes | tipo=lista | obrig=False | ro=False |`
  - `grandes_areas | tipo=lista | obrig=False | ro=False |`
  - `justificativa | tipo=area | obrig=False | ro=False |`
  - `objetivos | tipo=area | obrig=False | ro=False |`
#### FORM: plano_acao_pei (L259) | titulo='Plano Estratégico de Internacionalização (PEI / PDI)'
- **-- Variante '' (L262) [10 campos] --**
  - `ies | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `status | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'Publicado e integrado ao PDI', 'label': 'Publicado e integrado ao PDI'}, {'valor': 'Publicado (aguardando integração ao PDI)', 'label': 'Publicado (aguardando integração ao PDI)'}, {'valor': 'Em elaboração', 'label': 'Em elaboração'}, {'valor': 'Não possui', 'label': 'Não possui'}]`
  - `ato_normativo | tipo=texto | obrig=False | ro=False |`
  - `data_envio | tipo=data | obrig=False | ro=False |`
  - `ano_inicio | tipo=select | obrig=False | ro=False | opcoes_estaticas=[{'valor': '2020', 'label': '2020'}, {'valor': '2021', 'label': '2021'}, {'valor': '2022', 'label': '2022'}, {'valor': '2023', 'label': '2023'}, {'valor': '2024', 'label': '2024'}, {'valor': '2025', 'label': '2025'}, {'valor': '2026', 'label': '2026'}, {'valor': '2027', 'label': '2027'}, {'valor': '2028', 'label': '2028'}, {'valor': '2029', 'label': '2029'}, {'valor': '2030', 'label': '2030'}]`
  - `ano_fim | tipo=select | obrig=False | ro=False | opcoes_estaticas=[{'valor': '2022', 'label': '2022'}, {'valor': '2023', 'label': '2023'}, {'valor': '2024', 'label': '2024'}, {'valor': '2025', 'label': '2025'}, {'valor': '2026', 'label': '2026'}, {'valor': '2027', 'label': '2027'}, {'valor': '2028', 'label': '2028'}, {'valor': '2029', 'label': '2029'}, {'valor': '2030', 'label': '2030'}, {'valor': '2031', 'label': '2031'}, {'valor': '2032', 'label': '2032'}, {'valor': '2033', 'label': '2033'}, {'valor': '2034', 'label': '2034'}, {'valor': '2035', 'label': '2035'}]`
  - `arquivo | tipo=arquivo | obrig=False | ro=False |`
  - `link_publico | tipo=url | obrig=False | ro=False |`
  - `eixos | tipo=checklist | obrig=False | ro=False |`
  - `metas_resumo | tipo=area | obrig=False | ro=False |`
#### FORM: governanca_ies (L418) | titulo='Infraestrutura Institucional da IES'
- **-- Variante '' (L421) [14 campos] --**
  - `ies | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `ano | tipo=numero | obrig=True | ro=False |`
  - `unidade_ri | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'sim', 'label': 'Sim'}, {'valor': 'nao', 'label': 'Não'}]`
  - `centro_linguistico | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'sim', 'label': 'Sim'}, {'valor': 'nao', 'label': 'Não'}]`
  - `sem_recursos | tipo=checkbox | obrig=False | ro=False |`
  - `recursos | tipo=checklist | obrig=False | ro=False |`
  - `unidade_ri_arquivo | tipo=arquivo | obrig=False | ro=False |`
  - `centro_linguistico_arquivo | tipo=arquivo | obrig=False | ro=False |`
  - `recursos_arquivo | tipo=arquivo | obrig=False | ro=False |`
  - `recursos_descricao | tipo=area | obrig=False | ro=False |`
  - `ppgs_nota_5 | tipo=numero | obrig=False | ro=False |`
  - `ppgs_nota_6 | tipo=numero | obrig=False | ro=False |`
  - `ppgs_nota_7 | tipo=numero | obrig=False | ro=False |`
  - `observacoes | tipo=area | obrig=False | ro=False |`
#### FORM: dimensoes (L590) | titulo='indicador'
- **-- Variante '' (L593) [6 campos] --**
  - `meta | tipo=numero | obrig=False | ro=False |`
  - `label | tipo=texto | obrig=False | ro=False |`
  - `ies | tipo=texto | obrig=False | ro=False |`
  - `ppg | tipo=texto | obrig=False | ro=False |`
  - `data_inicio | tipo=texto | obrig=False | ro=False |`
  - `ordem | tipo=numero | obrig=False | ro=False |`
#### FORM: dimensoes_baseline (L635) | titulo='linha de base'
- **-- Variante '' (L638) [4 campos] --**
  - `ies | tipo=texto | obrig=False | ro=False |`
  - `label | tipo=texto | obrig=False | ro=False |`
  - `vals | tipo=lista | obrig=False | ro=False |  numerico=True`
  - `ordem | tipo=numero | obrig=False | ro=False |`
#### FORM: diagnostico (L669) | titulo='IES no diagnóstico'
- **-- Variante '' (L672) [10 campos] --**
  - `sigla | tipo=texto | obrig=False | ro=False |`
  - `papel | tipo=select | obrig=False | ro=False | opcoes_estaticas=['coordenadora', 'associada']`
  - `status | tipo=select | obrig=False | ro=False | opcoes_estaticas=['enviado', 'pendente']`
  - `data_envio | tipo=texto | obrig=False | ro=False |`
  - `ordem | tipo=numero | obrig=False | ro=False |`
  - `outras_iniciativas | tipo=texto | obrig=False | ro=False |`
  - `periodos_apurados | tipo=lista | obrig=False | ro=False |`
  - `ppgs[].outros_programas_institucionais | tipo=lista | obrig=False | ro=False |`
  - `ppgs[].programas_institucionais | tipo=lista | obrig=False | ro=False |`
  - `ppgs_temas | tipo=lista | obrig=False | ro=False |`
#### FORM: diagnostico_swot (L744) | titulo='SWOT'
- **-- Variante '' (L747) [4 campos] --**
  - `forcas | tipo=area | obrig=False | ro=False |`
  - `fraquezas | tipo=area | obrig=False | ro=False |`
  - `oportunidades | tipo=area | obrig=False | ro=False |`
  - `ameacas | tipo=area | obrig=False | ro=False |`
#### FORM: acordos_cooperacao (L779) | titulo='acordo de cooperação internacional'
- **-- Variante '' (L782) [13 campos] --**
  - `instituicao_id | tipo=texto | obrig=False | ro=False |`
  - `nome_parceiro | tipo=texto | obrig=False | ro=False |`
  - `pais | tipo=texto | obrig=False | ro=False |`
  - `regiao_geografica | tipo=select | obrig=False | ro=False | opcoes_estaticas=['AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA']`
  - `tipo_parceria | tipo=select | obrig=False | ro=False | opcoes_estaticas=['ACADEMICA_CIENTIFICA', 'MULTISSETORIAL_INOVACAO']`
  - `tema_id | tipo=select | obrig=False | ro=False | opcoes_estaticas=[]`
  - `is_brics | tipo=booleano | obrig=False | ro=False |`
  - `ppg_id | tipo=select | obrig=False | ro=False | opcoes_estaticas=[]`
  - `nivel_abrangencia | tipo=select | obrig=False | ro=False | opcoes_estaticas=['institucional', 'ppg', 'rede']`
  - `data_inicio | tipo=data | obrig=False | ro=False |`
  - `data_fim | tipo=data | obrig=False | ro=False |`
  - `descricao | tipo=area | obrig=False | ro=False |`
  - `arquivo_id | tipo=arquivo | obrig=False | ro=False |`
#### FORM: cotutelas_dupla_titulacao (L895) | titulo='cotutela e dupla titulação'
- **-- Variante '' (L898) [9 campos] --**
  - `ppg_id | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `tipo_titulacao | tipo=select | obrig=False | ro=False | opcoes_estaticas=['COTUTELA', 'DUPLA_TITULACAO']`
  - `ies_estrangeira | tipo=texto | obrig=False | ro=False |`
  - `qtd_alunos_beneficiados | tipo=numero | obrig=False | ro=False |`
  - `ano_referencia | tipo=numero | obrig=False | ro=False |`
  - `instituicao_id | tipo=select | obrig=False | ro=False | opcoes_estaticas=[]`
  - `descricao | tipo=area | obrig=False | ro=False |`
  - `tema_id | tipo=select | obrig=False | ro=False | opcoes_estaticas=[]`
  - `arquivo_id | tipo=arquivo | obrig=False | ro=False |`
#### FORM: bancas_internacionais (L980) | titulo='Banca com Participação Internacional'
- **-- Variante '' (L983) [11 campos] --**
  - `ppg_id | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `nivel | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'Mestrado', 'label': 'Mestrado'}, {'valor': 'Doutorado', 'label': 'Doutorado'}]`
  - `titulo_trabalho | tipo=texto | obrig=True | ro=False |`
  - `discente_nome | tipo=texto | obrig=True | ro=False |`
  - `membro_estrangeiro_nome | tipo=texto | obrig=True | ro=False |`
  - `ies_estrangeira | tipo=texto | obrig=True | ro=False |`
  - `pais_estrangeiro | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `data_defesa | tipo=data | obrig=True | ro=False |`
  - `formato | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'Presencial', 'label': 'Presencial'}, {'valor': 'Remota / Videoconferência', 'label': 'Remota / Videoconferência'}, {'valor': 'Híbrida', 'label': 'Híbrida'}]`
  - `tema_id | tipo=select | obrig=False | ro=False | opcoes_estaticas=[]`
  - `arquivo_id | tipo=arquivo | obrig=False | ro=False |`
#### FORM: producoes_destaque (L1098) | titulo='produção intelectual em destaque'
- **-- Variante '' (L1101) [10 campos] --**
  - `tema_id | tipo=texto | obrig=False | ro=False |`
  - `titulo | tipo=texto | obrig=False | ro=False |`
  - `tipo_producao | tipo=select | obrig=False | ro=False | opcoes_estaticas=['artigo', 'livro', 'capitulo', 'patente', 'tecnica', 'outro']`
  - `is_impacto_nao_academico | tipo=booleano | obrig=False | ro=False |`
  - `instituicao_id | tipo=texto | obrig=False | ro=False |`
  - `ano | tipo=numero | obrig=False | ro=False |`
  - `doi | tipo=texto | obrig=False | ro=False |`
  - `veiculo | tipo=texto | obrig=False | ro=False |`
  - `autores | tipo=area | obrig=False | ro=False |`
  - `detalhes_impacto | tipo=area | obrig=False | ro=False |`
#### FORM: producoes_impacto_sociedade (L1173) | titulo='produção de impacto na sociedade'
- **-- Variante '' (L1176) [9 campos] --**
  - `instituicao_id | tipo=texto | obrig=False | ro=False |`
  - `titulo | tipo=texto | obrig=False | ro=False |`
  - `tipo_producao | tipo=select | obrig=False | ro=False | opcoes_estaticas=['patente', 'tecnica', 'artigo', 'software', 'relatorio_tecnico', 'politica_publica', 'outro']`
  - `impacto_gerado | tipo=area | obrig=False | ro=False |`
  - `tema_id | tipo=texto | obrig=False | ro=False |`
  - `nome_parceiro | tipo=texto | obrig=False | ro=False |`
  - `ano | tipo=numero | obrig=False | ro=False |`
  - `autores | tipo=area | obrig=False | ro=False |`
  - `detalhes | tipo=area | obrig=False | ro=False |`
#### FORM: convenios (L1241) | titulo='Acordo / Parceria Internacional'
- **-- Variante '' (L1244) [13 campos] --**
  - `instituicao_id | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `nome_parceiro | tipo=texto | obrig=True | ro=False |`
  - `pais | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `finalidade | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'COTUTELA_DUPLA_TITULACAO', 'label': 'Cotutela / Dupla Titulação'}, {'valor': 'MOBILIDADE', 'label': 'Mobilidade'}, {'valor': 'PESQUISA_CONJUNTA', 'label': 'Pesquisa Conjunta'}, {'valor': 'REDES_CONSORCIOS', 'label': 'Redes e Consórcios'}, {'valor': 'OUTRO', 'label': 'Outro'}]`
  - `ppg_id | tipo=select | obrig=False | ro=False | opcoes_estaticas=[]`
  - `tipo_titulacao | tipo=select | obrig=False | ro=False | opcoes_estaticas=[{'valor': 'COTUTELA', 'label': 'Cotutela'}, {'valor': 'DUPLA_TITULACAO', 'label': 'Dupla Titulação'}]`
  - `qtd_alunos_beneficiados | tipo=numero | obrig=False | ro=False |`
  - `tema_id | tipo=select | obrig=False | ro=False | opcoes_estaticas=[]`
  - `data_inicio | tipo=data | obrig=True | ro=False |`
  - `data_fim | tipo=data | obrig=False | ro=False |`
  - `status | tipo=select | obrig=False | ro=False | opcoes_estaticas=[{'valor': 'ativo', 'label': 'Ativo'}, {'valor': 'em_negociacao', 'label': 'Em negociação'}, {'valor': 'encerrado', 'label': 'Encerrado'}]`
  - `descricao | tipo=area | obrig=False | ro=False |`
  - `arquivo_id | tipo=arquivo | obrig=False | ro=False |`
#### FORM: diagnostico_mobilidade (L1397) | titulo='Linha de Base de Mobilidade (2017–2024)'
- **-- Variante '' (L1400) [7 campos] --**
  - `instituicao_id | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `continente | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'AMERICA_NORTE', 'label': 'América do Norte'}, {'valor': 'AMERICA_LATINA_CARIBE', 'label': 'América Latina e Caribe'}, {'valor': 'EUROPA', 'label': 'Europa'}, {'valor': 'ASIA', 'label': 'Ásia'}, {'valor': 'AFRICA', 'label': 'África'}, {'valor': 'OCEANIA', 'label': 'Oceania'}]`
  - `tipo_fluxo | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'IN', 'label': 'IN — Entrada (estrangeiro no Brasil)'}, {'valor': 'OUT', 'label': 'OUT — Saída (brasileiro ao exterior)'}]`
  - `modalidade | tipo=texto | obrig=True | ro=False |`
  - `qtd_bolsas | tipo=numero | obrig=True | ro=False |`
  - `ano_referencia | tipo=texto | obrig=False | ro=False |`
  - `tema_id | tipo=select | obrig=False | ro=False | opcoes_estaticas=[]`
#### FORM: mobilidade (L1487) | titulo='movimentação'
- **-- Variante '' (L1490) [25 campos] --**
  - `tipo_fluxo | tipo=select | obrig=False | ro=False | opcoes_estaticas=[{'valor': 'OUT', 'label': 'OUT (Saída — Brasil ao exterior)'}, {'valor': 'IN', 'label': 'IN (Entrada — Estrangeiro ao Brasil)'}]`
  - `categoria_beneficiario | tipo=select | obrig=False | ro=False | opcoes_estaticas=['pos_graduando', 'docente', 'pesquisador', 'tecnico']`
  - `modalidade | tipo=select | obrig=False | ro=False | opcoes_estaticas=['doutorado_sanduiche', 'prof_visitante_senior', 'prof_visitante_junior', 'pos_doutorado', 'jovem_talento', 'missao', 'capacitacao']`
  - `continente | tipo=select | obrig=False | ro=False | opcoes_estaticas=['AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA']`
  - `is_brics | tipo=booleano | obrig=False | ro=False |`
  - `pais | tipo=texto | obrig=False | ro=False |`
  - `ano | tipo=numero | obrig=False | ro=False |`
  - `nivel_alocacao | tipo=select | obrig=False | ro=False | opcoes_estaticas=['comite_gestor', 'tema', 'projeto']`
  - `beneficiario_id | tipo=texto | obrig=False | ro=False |`
  - `com_acordo | tipo=booleano | obrig=False | ro=False |`
  - `acordo_id | tipo=texto | obrig=False | ro=False |`
  - `arquivo_id | tipo=arquivo | obrig=False | ro=False |`
  - `data_fim | tipo=data | obrig=False | ro=False |`
  - `data_inicio | tipo=data | obrig=False | ro=False |`
  - `dias | tipo=numero | obrig=False | ro=False |`
  - `finalidade | tipo=select | obrig=False | ro=False | opcoes_estaticas=['celebracao_parceria', 'visita_tecnica', 'visita_projeto', 'apresentacao_resultados']`
  - `fonte_recurso | tipo=select | obrig=False | ro=False | opcoes_estaticas=['capes', 'fap', 'contrapartida', 'outro']`
  - `formato | tipo=select | obrig=False | ro=False | opcoes_estaticas=['presencial', 'virtual']`
  - `ies | tipo=texto | obrig=False | ro=False |`
  - `mantenedora | tipo=area | obrig=False | ro=False |`
  - `projeto_id | tipo=texto | obrig=False | ro=False |`
  - `recebe_diaria_outra_fonte | tipo=booleano | obrig=False | ro=False |`
  - `tipo_beneficio | tipo=area | obrig=False | ro=False |`
  - `tipo_missao | tipo=select | obrig=False | ro=False | opcoes_estaticas=['trabalho_internacional', 'apresentacao_resultados', 'comite_gestor']`
  - `tema | tipo=texto | obrig=False | ro=False |`
#### FORM: curriculo_internacional (L1707) | titulo='registro'
- **-- Variante 'ies' (L1710) [2 campos] --**
  - `sigla | tipo=texto | obrig=False | ro=False |`
  - `ppgs | tipo=lista | obrig=False | ro=False |`
- **-- Variante 'disciplina' (L1725) [9 campos] --**
  - `instituicao_id | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `ppg_id | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `nome | tipo=texto | obrig=True | ro=False |`
  - `idioma | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'Inglês', 'label': 'Inglês'}, {'valor': 'Espanhol', 'label': 'Espanhol'}, {'valor': 'Francês', 'label': 'Francês'}, {'valor': 'Alemão', 'label': 'Alemão'}, {'valor': 'Italiano', 'label': 'Italiano'}, {'valor': 'Português (PLE)', 'label': 'Português (PLE)'}, {'valor': 'Libras', 'label': 'Libras'}, {'valor': 'Outro', 'label': 'Outro idioma'}]`
  - `ano_letivo | tipo=numero | obrig=True | ro=False |`
  - `semestre | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': '1', 'label': '1º Semestre'}, {'valor': '2', 'label': '2º Semestre'}] numerico=True`
  - `matriculados | tipo=numero | obrig=True | ro=False |`
  - `tema_id | tipo=select | obrig=False | ro=False | opcoes_estaticas=[]`
  - `arquivo_id | tipo=arquivo | obrig=False | ro=False |`
- **-- Variante 'curso' (L1836) [10 campos] --**
  - `instituicao_id | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `nome | tipo=texto | obrig=True | ro=False |`
  - `tipo | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'PLE_PLA_ESTRANGEIROS', 'label': 'Português como Língua Estrangeira / Adicional (PLE/PLA)'}, {'valor': 'LINGUA_ESTRANGEIRA', 'label': 'Curso de Língua Estrangeira'}, {'valor': 'REFORMA_MATRIZ_CURRICULAR', 'label': 'Reforma de Matriz Curricular / Ementas Bilíngues'}, {'valor': 'COIL_MODULO_INTERNACIONAL', 'label': 'Módulo Internacional / COIL'}, {'valor': 'INTERCULTURALIDADE', 'label': 'Capacitação em Interculturalidade'}, {'valor': 'GESTAO_RI', 'label': 'Capacitação em Gestão de RI'}]`
  - `data_inicio | tipo=data | obrig=True | ro=False |`
  - `ano | tipo=numero | obrig=False | ro=False |`
  - `docentes | tipo=numero | obrig=False | ro=False |`
  - `discentes | tipo=numero | obrig=False | ro=False |`
  - `tecnicos | tipo=numero | obrig=False | ro=False |`
  - `tema_id | tipo=select | obrig=False | ro=False | opcoes_estaticas=[]`
  - `arquivo_id | tipo=arquivo | obrig=False | ro=False |`
- **-- Variante 'evento' (L1940) [9 campos] --**
  - `instituicao_id | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `titulo | tipo=texto | obrig=True | ro=False |`
  - `tipo_evento | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'seminario', 'label': 'Seminário'}, {'valor': 'congresso', 'label': 'Congresso'}, {'valor': 'conferencia', 'label': 'Conferência'}, {'valor': 'reuniao_rede', 'label': 'Reunião da Rede'}, {'valor': 'aula_magna', 'label': 'Aula Magna'}, {'valor': 'coloquio', 'label': 'Colóquio'}]`
  - `data_realizacao | tipo=data | obrig=True | ro=False |`
  - `publico_estimado | tipo=numero | obrig=False | ro=False |`
  - `publico_internacional | tipo=numero | obrig=False | ro=False |`
  - `descricao | tipo=area | obrig=True | ro=False |`
  - `tema_id | tipo=select | obrig=False | ro=False | opcoes_estaticas=[]`
  - `arquivo_id | tipo=arquivo | obrig=False | ro=False |`
#### FORM: presencas_internacionais (L2042) | titulo='Estrangeiro Presente na IES'
- **-- Variante '' (L2045) [12 campos] --**
  - `instituicao_id | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `ppg_id | tipo=select | obrig=False | ro=False | opcoes_estaticas=[]`
  - `identificador | tipo=texto | obrig=False | ro=False |`
  - `nome | tipo=texto | obrig=True | ro=False |`
  - `categoria | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'docente', 'label': 'Docente'}, {'valor': 'pesquisador', 'label': 'Pesquisador'}, {'valor': 'pos_graduando', 'label': 'Pós-Graduando'}, {'valor': 'tecnico', 'label': 'Técnico'}]`
  - `pais_origem | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `tipo_vinculo | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'contratado', 'label': 'Contratado no Quadro'}, {'valor': 'pos_doc', 'label': 'Pós-Doutorado'}, {'valor': 'matriculado', 'label': 'Matriculado Regular'}, {'valor': 'cooperacao_sem_bolsa', 'label': 'Cooperação sem Bolsa'}, {'valor': 'visitante_convidado', 'label': 'Visitante Convidado'}, {'valor': 'mobilidade_formal', 'label': 'Mobilidade Formal (Dimensão 5)'}, {'valor': 'outro', 'label': 'Outro'}]`
  - `is_mobilidade_formal | tipo=booleano | obrig=False | ro=False |`
  - `data_inicio | tipo=data | obrig=True | ro=False |`
  - `data_fim | tipo=data | obrig=False | ro=False |`
  - `observacao | tipo=area | obrig=False | ro=False |`
  - `tema_id | tipo=select | obrig=False | ro=False | opcoes_estaticas=[]`
#### FORM: setor_nao_academico (L2175) | titulo='Parceria / Acordo Intersetorial'
- **-- Variante '' (L2178) [8 campos] --**
  - `instituicao_id | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `tema_id | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'Biodiversidade e Sustentabilidade', 'label': 'Biodiversidade e Sustentabilidade'}, {'valor': 'Saúde Única', 'label': 'Saúde Única'}, {'valor': 'Equidade, Diversidade e Redução das Desigualdades', 'label': 'Equidade, Diversidade e Inclusão'}, {'valor': 'Ciência e Inovação para o Desenvolvimento Sustentável', 'label': 'Ciência e Inovação para o Desenvolvimento Sustentável'}]`
  - `nome_entidade | tipo=texto | obrig=True | ro=False |`
  - `tipo_entidade | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'EMPRESA', 'label': 'Empresas & Setor Produtivo'}, {'valor': 'GOVERNO', 'label': 'Governo & Órgãos Públicos'}, {'valor': 'SOCIEDADE_CIVIL', 'label': 'Sociedade Civil Organizada'}, {'valor': 'POLO_INOVACAO', 'label': 'Polos de Inovação & Parques Científicos'}, {'valor': 'TERCEIRO_SETOR', 'label': 'Terceiro Setor & Fundações'}]`
  - `pais | tipo=select | obrig=False | ro=False | lista:paises`
  - `data_inicio | tipo=data | obrig=False | ro=False |`
  - `data_fim | tipo=data | obrig=False | ro=False |`
  - `justificativa | tipo=area | obrig=True | ro=False |`
#### FORM: producao_cientifica (L2273) | titulo='Produção Intelectual em Colaboração Internacional'
- **-- Variante '' (L2276) [13 campos] --**
  - `instituicao_id | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `tema_id | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `fase_projeto | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'EXECUCAO_VIGENCIA', 'label': 'Execução da Vigência'}, {'valor': 'DIAGNOSTICO_2017_2024', 'label': 'Diagnóstico (2017–2024)'}]`
  - `categoria | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'CIENTIFICA', 'label': 'Científica'}, {'valor': 'TECNOLOGICA', 'label': 'Tecnológica'}, {'valor': 'IMPACTO_SOCIEDADE', 'label': 'Impacto na Sociedade'}, {'valor': 'DIVULGACAO', 'label': 'Divulgação Científica'}]`
  - `subtipo | tipo=select | obrig=False | ro=False | opcoes_estaticas=[{'valor': 'artigo', 'label': 'Artigo em periódico indexado'}, {'valor': 'capitulo', 'label': 'Capítulo de livro'}, {'valor': 'livro', 'label': 'Livro publicado'}, {'valor': 'anais', 'label': 'Trabalho completo em anais de evento'}, {'valor': 'patente', 'label': 'Patente / Registro de PI'}, {'valor': 'software', 'label': 'Software / Produto tecnológico'}, {'valor': 'outro', 'label': 'Outro'}]`
  - `ano | tipo=numero | obrig=True | ro=False |`
  - `titulo | tipo=texto | obrig=True | ro=False |`
  - `veiculo | tipo=texto | obrig=True | ro=False |`
  - `issn_isbn | tipo=texto | obrig=False | ro=False |`
  - `doi | tipo=texto | obrig=False | ro=False |`
  - `coautores_estrangeiros | tipo=area | obrig=True | ro=False |`
  - `possui_credito_capes | tipo=booleano | obrig=True | ro=False |`
  - `is_destaque_impacto | tipo=booleano | obrig=False | ro=False |`
#### FORM: beneficiarios (L2426) | titulo='beneficiário'
- **-- Variante '' (L2429) [25 campos] --**
  - `nome | tipo=texto | obrig=False | ro=False |`
  - `vinculo | tipo=select | obrig=False | ro=False | opcoes_estaticas=['docente', 'discente', 'tecnico', 'externo']`
  - `ies | tipo=texto | obrig=False | ro=False |`
  - `ppg | tipo=texto | obrig=False | ro=False |`
  - `genero | tipo=select | obrig=False | ro=False | opcoes_estaticas=['masculino', 'feminino', 'outro', 'nao_informado']`
  - `pcd | tipo=select | obrig=False | ro=False | opcoes_estaticas=['fisica', 'visual', 'auditiva', 'intelectual', 'multipla']`
  - `faixa_socioeconomica | tipo=select | obrig=False | ro=False | opcoes_estaticas=['A', 'B', 'C', 'D-E']`
  - `ordem | tipo=numero | obrig=False | ro=False |`
  - `aposentado | tipo=booleano | obrig=False | ro=False |`
  - `cpf | tipo=area | obrig=False | ro=False |`
  - `data_nascimento | tipo=data | obrig=False | ro=False |`
  - `email | tipo=area | obrig=False | ro=False |`
  - `endereco_brasil | tipo=texto | obrig=False | ro=False |`
  - `instituicao_exterior | tipo=area | obrig=False | ro=False |`
  - `nacionalidade | tipo=area | obrig=False | ro=False |`
  - `orcid_id | tipo=texto | obrig=False | ro=False |`
  - `pais_residencia | tipo=area | obrig=False | ro=False |`
  - `passaporte | tipo=area | obrig=False | ro=False |`
  - `raca_cor | tipo=area | obrig=False | ro=False |`
  - `regime_vinculo | tipo=select | obrig=False | ro=False | opcoes_estaticas=['efetivo_permanente', 'substituto', 'visitante', 'voluntario', 'temporario', 'aposentado']`
  - `lattes_id | tipo=texto | obrig=False | ro=False |`
  - `codigo_sucupira_ppg | tipo=texto | obrig=False | ro=False |`
  - `cadastro_completo | tipo=booleano | obrig=False | ro=False |`
  - `origem | tipo=texto | obrig=False | ro=False |`
  - `criado_por_pedido | tipo=texto | obrig=False | ro=False |`
#### FORM: bolsas (L2623) | titulo='bolsa'
- **-- Variante '' (L2626) [32 campos] --**
  - `origem_registro | tipo=select | obrig=False | ro=False | opcoes_estaticas=['MANUAL_EXTERNO', 'SISTEMA_PEDIDOS']`
  - `beneficiario_nome | tipo=texto | obrig=False | ro=False |`
  - `beneficiario_id | tipo=texto | obrig=False | ro=False |`
  - `modalidade | tipo=select | obrig=False | ro=False | opcoes_estaticas=['DOUTORADO_SANDUICHE', 'PROFESSOR_VISITANTE_OUT', 'CAPACITACAO_CURTA', 'PROFESSOR_VISITANTE_IN', 'JOVEM_TALENTO', 'POS_DOC_IN']`
  - `tipo_fluxo | tipo=select | obrig=False | ro=False | opcoes_estaticas=[{'valor': 'OUT', 'label': 'OUT (Saída — Brasil ao exterior)'}, {'valor': 'IN', 'label': 'IN (Entrada — Estrangeiro ao Brasil)'}]`
  - `categoria_beneficiario | tipo=select | obrig=False | ro=False | opcoes_estaticas=['pos_graduando', 'docente', 'pesquisador', 'tecnico']`
  - `continente | tipo=select | obrig=False | ro=False | opcoes_estaticas=['AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA']`
  - `is_brics | tipo=booleano | obrig=False | ro=False |`
  - `com_acordo | tipo=booleano | obrig=False | ro=False |`
  - `acordo_id | tipo=texto | obrig=False | ro=False |`
  - `arquivo_id | tipo=arquivo | obrig=False | ro=False |`
  - `data_inicio | tipo=data | obrig=False | ro=False |`
  - `data_fim | tipo=data | obrig=False | ro=False |`
  - `agencia | tipo=texto | obrig=False | ro=False |`
  - `ambito | tipo=select | obrig=False | ro=False | opcoes_estaticas=['comite_gestor', 'tema', 'projeto']`
  - `data_chegada_destino | tipo=data | obrig=False | ro=False |`
  - `data_prevista_defesa | tipo=data | obrig=False | ro=False |`
  - `data_primeira_matricula | tipo=data | obrig=False | ro=False |`
  - `data_retorno_brasil | tipo=data | obrig=False | ro=False |`
  - `destino | tipo=select | obrig=False | ro=False | opcoes_estaticas=['exterior', 'brasil']`
  - `edital_interno_id | tipo=texto | obrig=False | ro=False |`
  - `exercicio | tipo=numero | obrig=False | ro=False |`
  - `idioma_atividades | tipo=texto | obrig=False | ro=False |`
  - `ies_anfitria | tipo=area | obrig=False | ro=False |`
  - `instituicao_destino | tipo=area | obrig=False | ro=False |`
  - `interacoes_previas_coorientador | tipo=lista | obrig=False | ro=False |`
  - `moeda | tipo=area | obrig=False | ro=False |`
  - `pais_destino | tipo=area | obrig=False | ro=False |`
  - `projeto_id | tipo=texto | obrig=False | ro=False |`
  - `situacao | tipo=select | obrig=False | ro=False | opcoes_estaticas=['implementada', 'suspensa', 'cancelada', 'desistencia', 'retorno_antecipado', 'encerrada', 'prestacao_pendente']`
  - `tema | tipo=texto | obrig=False | ro=False |`
  - `ies | tipo=texto | obrig=False | ro=False |`
#### FORM: propriedade_intelectual (L2879) | titulo='ativo de PI'
- **-- Variante '' (L2882) [12 campos] --**
  - `tipo | tipo=select | obrig=False | ro=False | opcoes_estaticas=['patente_invencao', 'modelo_utilidade', 'desenho_industrial', 'programa_computador', 'cultivar', 'topografia', 'marca']`
  - `titulo | tipo=texto | obrig=False | ro=False |`
  - `numero_deposito | tipo=texto | obrig=False | ro=False |`
  - `data_deposito | tipo=data | obrig=False | ro=False |`
  - `orgao | tipo=texto | obrig=False | ro=False |`
  - `pais | tipo=texto | obrig=False | ro=False |`
  - `projeto_id | tipo=texto | obrig=False | ro=False |`
  - `status | tipo=select | obrig=False | ro=False | opcoes_estaticas=['depositado', 'concedido', 'licenciado', 'comercializado']`
  - `vantagens_auferidas | tipo=area | obrig=False | ro=False |`
  - `data_comunicacao_capes | tipo=data | obrig=False | ro=False |`
  - `ies | tipo=texto | obrig=False | ro=False |`
  - `tema_id | tipo=select | obrig=False | ro=False | opcoes_estaticas=[]`
#### FORM: comunicacao (L2979) | titulo='Ação de Comunicação e Divulgação'
- **-- Variante '' (L2982) [13 campos] --**
  - `titulo_acao | tipo=texto | obrig=True | ro=False |`
  - `tipo_midia | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'SITE_INSTITUCIONAL', 'label': 'Site Institucional / Portal / Newsletter'}, {'valor': 'REDE_SOCIAL', 'label': 'Rede Social'}, {'valor': 'IMPRENSA', 'label': 'Imprensa / Matéria'}, {'valor': 'EVENTO', 'label': 'Evento / Lançamento'}, {'valor': 'OUTRO', 'label': 'Outro'}]`
  - `canal | tipo=texto | obrig=True | ro=False |`
  - `ies | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `data_publicacao | tipo=data | obrig=True | ro=False |`
  - `idioma | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'PORTUGUES', 'label': 'Português'}, {'valor': 'INGLES', 'label': 'Inglês'}, {'valor': 'ESPANHOL', 'label': 'Espanhol'}, {'valor': 'OUTRO', 'label': 'Outro'}]`
  - `url_comprovacao | tipo=url | obrig=False | ro=False |`
  - `cita_capes | tipo=booleano | obrig=False | ro=False |`
  - `arquivo_id | tipo=arquivo | obrig=False | ro=False |`
  - `autor | tipo=texto | obrig=False | ro=False |`
  - `destaque | tipo=booleano | obrig=False | ro=False |`
  - `resumo | tipo=area | obrig=False | ro=False |`
  - `tema_id | tipo=select | obrig=False | ro=False | opcoes_estaticas=[]`
#### FORM: comunicacao_ppgs (L3118) | titulo='Página do Programa de Pós-Graduação em Língua Estrangeira'
- **-- Variante '' (L3121) [8 campos] --**
  - `ies | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `ppg | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `nota | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': '3', 'label': '3'}, {'valor': '4', 'label': '4'}, {'valor': '5', 'label': '5'}, {'valor': '6', 'label': '6'}, {'valor': '7', 'label': '7'}]`
  - `idiomas | tipo=checklist | obrig=True | ro=False |`
  - `link | tipo=url | obrig=True | ro=False |`
  - `traducao_verificada_em | tipo=data | obrig=True | ro=False |`
  - `situacao_pagina | tipo=select | obrig=True | ro=False | opcoes_estaticas=['Publicada e Ativa', 'Em Atualização de Conteúdo', 'Em Processo de Tradução']`
  - `observacoes | tipo=area | obrig=False | ro=False |`
#### FORM: riscos (L3227) | titulo='Risco Institucional'
- **-- Variante '' (L3230) [11 campos] --**
  - `titulo | tipo=texto | obrig=True | ro=False |`
  - `categoria | tipo=select | obrig=True | ro=False | opcoes_estaticas=['Operacional e Sistêmico', 'Contextual e Ambiental', 'Orçamentário e Financeiro', 'Logístico e Migratório', 'Acadêmico e Institucional']`
  - `instituicao_id | tipo=select | obrig=False | ro=False | opcoes_estaticas=[]`
  - `ano_referencia | tipo=numero | obrig=False | ro=False |`
  - `prazo_mitigacao | tipo=data | obrig=False | ro=False |`
  - `probabilidade | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'baixa', 'label': 'Baixa'}, {'valor': 'media', 'label': 'Média'}, {'valor': 'alta', 'label': 'Alta'}]`
  - `impacto | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'baixo', 'label': 'Baixo'}, {'valor': 'medio', 'label': 'Médio'}, {'valor': 'alto', 'label': 'Alto'}]`
  - `responsavel | tipo=texto | obrig=True | ro=False |`
  - `status | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'identificado', 'label': 'Identificado'}, {'valor': 'em_monitoramento', 'label': 'Em monitoramento'}, {'valor': 'mitigado', 'label': 'Mitigado'}, {'valor': 'ocorrido_contingencia', 'label': 'Ocorrido / Em contingência'}]`
  - `mitigacao | tipo=area | obrig=True | ro=False |`
  - `tema_id | tipo=select | obrig=False | ro=False | opcoes_estaticas=[]`
#### FORM: afastamentos (L3356) | titulo='Afastamento / Concessão'
- **-- Variante '' (L3359) [10 campos] --**
  - `beneficiario | tipo=texto | obrig=True | ro=False |`
  - `ies | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `vinculo_tipo | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'Docente Permanente', 'label': 'Docente Permanente'}, {'valor': 'Pesquisador', 'label': 'Pesquisador'}, {'valor': 'Discente de Doutorado', 'label': 'Discente de Doutorado'}, {'valor': 'Discente de Mestrado', 'label': 'Discente de Mestrado'}, {'valor': 'Técnico Administrativo', 'label': 'Técnico Administrativo'}]`
  - `modalidade | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'Doutorado Sanduíche no Exterior', 'label': 'Doutorado Sanduíche no Exterior (OUT)'}, {'valor': 'Professor Visitante no Exterior (PVE)', 'label': 'Professor Visitante no Exterior - PVE (OUT)'}, {'valor': 'Capacitação / Curta Duração', 'label': 'Capacitação / Curta Duração (OUT)'}, {'valor': 'Doutorado Pleno no Exterior', 'label': 'Doutorado Pleno no Exterior (OUT)'}, {'valor': 'Pós-Doutorado no Exterior', 'label': 'Pós-Doutorado no Exterior (OUT)'}, {'valor': 'Professor Visitante no Brasil (PVB)', 'label': 'Professor Visitante no Brasil - PVB (IN)'}, {'valor': 'Doutorado Sanduíche no Brasil', 'label': 'Doutorado Sanduíche no Brasil (IN)'}, {'valor': 'Pós-Doutorado no Brasil', 'label': 'Pós-Doutorado no Brasil (IN)'}, {'valor': 'Jovem Talento no Brasil', 'label': 'Jovem Talento no Brasil (IN)'}, {'valor': 'Cátedra / Pesquisador Visitante', 'label': 'Cátedra / Pesquisador Visitante (IN)'}]`
  - `destino | tipo=texto | obrig=True | ro=False |`
  - `autorizacao_capes | tipo=texto | obrig=False | ro=False |`
  - `data_inicio | tipo=data | obrig=True | ro=False |`
  - `data_fim | tipo=data | obrig=False | ro=False |`
  - `motivo | tipo=texto | obrig=False | ro=False |`
  - `data_solicitacao | tipo=data | obrig=False | ro=False |`
#### FORM: bolsas_cotas (L3477) | titulo='cota de bolsa'
- **-- Variante '' (L3480) [14 campos] --**
  - `ano | tipo=numero | obrig=False | ro=False |`
  - `modalidade | tipo=texto | obrig=False | ro=False |`
  - `destino | tipo=select | obrig=False | ro=False | opcoes_estaticas=['exterior', 'brasil']`
  - `duracao_meses | tipo=numero | obrig=False | ro=False |`
  - `quantidade | tipo=numero | obrig=False | ro=False |`
  - `valor_unitario | tipo=moeda | obrig=False | ro=False |`
  - `valor_total | tipo=moeda | obrig=False | ro=False |`
  - `valor_original_aprovado | tipo=moeda | obrig=False | ro=False |`
  - `alocacao_instancia | tipo=select | obrig=False | ro=False | opcoes_estaticas=['comite_gestor', 'tema', 'projeto']`
  - `alocacao_tema | tipo=texto | obrig=False | ro=False |`
  - `alocacao_projeto_id | tipo=texto | obrig=False | ro=False |`
  - `ies | tipo=texto | obrig=False | ro=False |`
  - `tema | tipo=texto | obrig=False | ro=False |`
  - `projeto_id | tipo=texto | obrig=False | ro=False |`
#### FORM: editais_internos (L3580) | titulo='Chamada Interna de Mobilidade'
- **-- Variante '' (L3583) [9 campos] --**
  - `numero | tipo=texto | obrig=True | ro=False |`
  - `titulo | tipo=texto | obrig=True | ro=False |`
  - `ies_emissora | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `tipo_fluxo | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'OUT', 'label': 'Saída (OUT)'}, {'valor': 'IN', 'label': 'Entrada (IN)'}]`
  - `publico_alvo | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'Doutorado Sanduíche', 'label': 'Doutorado Sanduíche'}, {'valor': 'Professor Visitante Júnior', 'label': 'Professor Visitante Júnior'}, {'valor': 'Professor Visitante Sênior', 'label': 'Professor Visitante Sênior'}, {'valor': 'Capacitação de Curta Duração', 'label': 'Capacitação de Curta Duração'}, {'valor': 'Professor Visitante no Brasil', 'label': 'Professor Visitante no Brasil'}, {'valor': 'Jovem Talento com Experiência no Exterior', 'label': 'Jovem Talento com Experiência no Exterior'}, {'valor': 'Pós-Doutorado com Experiência no Exterior', 'label': 'Pós-Doutorado com Experiência no Exterior'}, {'valor': 'Doutorado Sanduíche no Brasil', 'label': 'Doutorado Sanduíche no Brasil'}]`
  - `vagas | tipo=numero | obrig=True | ro=False |`
  - `data_publicacao | tipo=data | obrig=False | ro=False |`
  - `data_resultado | tipo=data | obrig=False | ro=False |`
  - `link | tipo=url | obrig=False | ro=False |`
#### FORM: documentos (L3679) | titulo='documento'
- **-- Variante '' (L3682) [10 campos] --**
  - `escopo | tipo=select | obrig=False | ro=False | opcoes_estaticas=['ies', 'bolsa', 'projeto', 'rede']`
  - `vinculo_id | tipo=texto | obrig=False | ro=False |`
  - `tipo | tipo=select | obrig=False | ro=False | opcoes_estaticas=['oficio_autoridade_maxima', 'plano_estrategico_internacionalizacao', 'formulario_ingles', 'carta_apoio_fap', 'comprovante_chegada', 'apolice_seguro', 'comprovante_matricula', 'comprovante_retorno', 'relatorio_final', 'certidao_movimentos_migratorios', 'diploma', 'parecer_orientador', 'outro']`
  - `etapa | tipo=select | obrig=False | ro=False | opcoes_estaticas=['inscricao', 'implementacao', 'chegada', 'retorno', 'intersticio', 'renovacao']`
  - `obrigatorio_para | tipo=select | obrig=False | ro=False | opcoes_estaticas=['coordenadora', 'associada', 'todas']`
  - `prazo | tipo=data | obrig=False | ro=False |`
  - `data_envio | tipo=data | obrig=False | ro=False |`
  - `status | tipo=select | obrig=False | ro=False | opcoes_estaticas=['pendente', 'enviado', 'aceito', 'recusado']`
  - `arquivo | tipo=arquivo | obrig=False | ro=False |`
  - `ies | tipo=texto | obrig=False | ro=False |`
#### FORM: relatorios (L3789) | titulo='relatório'
- **-- Variante '' (L3792) [13 campos] --**
  - `tipo | tipo=select | obrig=False | ro=False | opcoes_estaticas=['relatorio_anual', 'avaliacao_intermediaria', 'avaliacao_final', 'relatorio_tecnico_parcial', 'relatorio_tecnico_final', 'prestacao_contas_anual', 'prestacao_contas_final', 'solicitacao_avulsa']`
  - `escopo | tipo=select | obrig=False | ro=False | opcoes_estaticas=['rede', 'ies', 'tema', 'projeto', 'bolsa']`
  - `vinculo_id | tipo=texto | obrig=False | ro=False |`
  - `ano_referencia | tipo=numero | obrig=False | ro=False |`
  - `prazo | tipo=data | obrig=False | ro=False |`
  - `data_envio | tipo=data | obrig=False | ro=False |`
  - `protocolo_sei | tipo=texto | obrig=False | ro=False |`
  - `arquivo | tipo=arquivo | obrig=False | ro=False |`
  - `status | tipo=select | obrig=False | ro=False | opcoes_estaticas=['pendente', 'enviado', 'em_analise', 'aprovado', 'com_pendencia']`
  - `justificativa_nao_execucao | tipo=area | obrig=False | ro=False |`
  - `parecer_capes | tipo=area | obrig=False | ro=False |`
  - `pendencias | tipo=texto | obrig=False | ro=False |`
  - `ies | tipo=texto | obrig=False | ro=False |`
#### FORM: termos (L3901) | titulo='termo'
- **-- Variante '' (L3904) [13 campos] --**
  - `tipo | tipo=select | obrig=False | ro=False | opcoes_estaticas=['adesao_coordenadora', 'adesao_associada', 'outorga_projeto', 'outorga_bolsista_exterior', 'outorga_bolsista_brasil', 'outorga_rede']`
  - `numero_processo | tipo=texto | obrig=False | ro=False |`
  - `parte_tipo | tipo=select | obrig=False | ro=False | opcoes_estaticas=['ies', 'beneficiario', 'projeto']`
  - `parte_id | tipo=texto | obrig=False | ro=False |`
  - `data_assinatura | tipo=data | obrig=False | ro=False |`
  - `local_assinatura | tipo=texto | obrig=False | ro=False |`
  - `vigencia_inicio | tipo=data | obrig=False | ro=False |`
  - `vigencia_fim | tipo=data | obrig=False | ro=False |`
  - `data_envio_capes | tipo=data | obrig=False | ro=False |`
  - `arquivo_assinado | tipo=arquivo | obrig=False | ro=False |`
  - `codigo_validacao_capes | tipo=texto | obrig=False | ro=False |`
  - `status | tipo=select | obrig=False | ro=False | opcoes_estaticas=['pendente', 'assinado', 'enviado', 'vigente', 'encerrado']`
  - `ies | tipo=texto | obrig=False | ro=False |`
#### FORM: despesas (L4007) | titulo='despesa'
- **-- Variante '' (L4010) [16 campos] --**
  - `data_despesa | tipo=data | obrig=False | ro=False |`
  - `declaracao_ausencia_parentesco | tipo=booleano | obrig=False | ro=False |`
  - `forma_pagamento | tipo=select | obrig=False | ro=False | opcoes_estaticas=['compra_credito', 'saque', 'boleto_gru', 'ted']`
  - `numero_comprovante | tipo=texto | obrig=False | ro=False |`
  - `subtipo_despesa | tipo=area | obrig=False | ro=False |`
  - `tipo_despesa | tipo=select | obrig=False | ro=False | opcoes_estaticas=['custeio', 'capital', 'devolucao']`
  - `projeto_id | tipo=texto | obrig=False | ro=False |`
  - `tema | tipo=texto | obrig=False | ro=False |`
  - `ies | tipo=texto | obrig=False | ro=False |`
  - `pedido_id | tipo=texto | obrig=False | ro=False |`
  - `valor | tipo=moeda | obrig=False | ro=False |`
  - `exercicio | tipo=numero | obrig=False | ro=False |`
  - `rubrica | tipo=select | obrig=False | ro=False | opcoes_estaticas=['missoes_trabalho', 'manutencao_projetos', 'bolsas']`
  - `meio_pagamento_auxpe | tipo=select | obrig=False | ro=False | opcoes_estaticas=['CARTAO_PESQUISADOR', 'TRANSFERENCIA_BANCARIA', 'CAMBIO_INTERNACIONAL']`
  - `vedacao_verificada | tipo=booleano | obrig=False | ro=False |`
  - `arquivo_id | tipo=arquivo | obrig=False | ro=False |`
#### FORM: repasses (L4141) | titulo='repasse'
- **-- Variante '' (L4144) [5 campos] --**
  - `numero_auxpe | tipo=texto | obrig=False | ro=False |`
  - `numero_processo | tipo=texto | obrig=False | ro=False |`
  - `situacao | tipo=select | obrig=False | ro=False | opcoes_estaticas=['em_preenchimento', 'em_analise', 'em_diligencia', 'inadimplente', 'aprovado', 'aprovado_com_ressalva', 'concluido', 'cobranca_administrativa', 'em_cadastramento', 'em_execucao', 'rco_em_analise', 'arquivado']`
  - `tipo_instrumento | tipo=select | obrig=False | ro=False | opcoes_estaticas=['auxpe', 'ted', 'convenio']`
  - `ies | tipo=texto | obrig=False | ro=False |`
#### FORM: contrapartidas (L4199) | titulo='contrapartida'
- **-- Variante '' (L4202) [11 campos] --**
  - `ies | tipo=texto | obrig=False | ro=False |`
  - `tipo | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'temas_internacionais_letivas', 'label': 'Atividades letivas sobre temas internacionais (Compromisso I)'}, {'valor': 'paginas_ppg_outros_idiomas', 'label': 'Páginas dos PPGs em outros idiomas (Compromisso II)'}, {'valor': 'treinamento_capacitacao', 'label': 'Treinamento e capacitação da equipe (Compromisso III)'}, {'valor': 'acolhimento_visitantes', 'label': 'Acolhimento a visitantes estrangeiros (Compromisso IV)'}, {'valor': 'compartilhamento_capacitacao_linguistica', 'label': 'Compartilhamento de capacitação linguística (Compromisso V)'}]`
  - `codigo_contrapartida | tipo=select | obrig=False | ro=False | opcoes_estaticas=[{'valor': 'I_ATIVIDADES_LETIVAS_INT', 'label': 'I — Atividades Letivas Internacionais'}, {'valor': 'II_PAGINAS_PPG_IDIOMAS', 'label': 'II — Páginas dos PPGs em Outros Idiomas'}, {'valor': 'III_TREINAMENTO_CAPACITACAO', 'label': 'III — Treinamento e Capacitação'}, {'valor': 'IV_ACOLHIMENTO_VISITANTES', 'label': 'IV — Acolhimento a Visitantes Estrangeiros'}, {'valor': 'V_COMPARTILHAMENTO_IDIOMAS', 'label': 'V — Compartilhamento de Capacitação Linguística'}]`
  - `tema_id | tipo=select | obrig=False | ro=False | opcoes_estaticas=[]`
  - `descricao | tipo=area | obrig=False | ro=False |`
  - `valor_estimado | tipo=moeda | obrig=False | ro=False |`
  - `exercicio | tipo=numero | obrig=False | ro=False |`
  - `responsavel | tipo=texto | obrig=False | ro=False |`
  - `status | tipo=select | obrig=False | ro=False | opcoes_estaticas=['ofertada', 'em_execucao', 'cumprida', 'nao_cumprida']`
  - `comprovacao | tipo=texto | obrig=False | ro=False |`
  - `arquivo | tipo=arquivo | obrig=False | ro=False |`
#### FORM: faps (L4299) | titulo='adesão de FAP'
- **-- Variante '' (L4302) [9 campos] --**
  - `fap | tipo=texto | obrig=False | ro=False |`
  - `ies_beneficiaria | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `itens_fomentados | tipo=lista | obrig=False | ro=False |`
  - `valor_estimado | tipo=moeda | obrig=False | ro=False |`
  - `valor_repassado | tipo=moeda | obrig=False | ro=False |`
  - `valor_executado | tipo=moeda | obrig=False | ro=False |`
  - `exercicio | tipo=numero | obrig=False | ro=False |`
  - `status | tipo=select | obrig=False | ro=False | opcoes_estaticas=['negociacao', 'vigente', 'encerrado']`
  - `ies | tipo=texto | obrig=False | ro=False |`
#### FORM: reunioes (L4373) | titulo='reunião'
- **-- Variante '' (L4376) [9 campos] --**
  - `instancia | tipo=select | obrig=False | ro=False | opcoes_estaticas=['comite_gestor', 'comite_administrativo', 'coordenacao_tema']`
  - `data | tipo=data | obrig=False | ro=False |`
  - `primeira_reuniao | tipo=booleano | obrig=False | ro=False |`
  - `pauta | tipo=area | obrig=False | ro=False |`
  - `participantes | tipo=lista | obrig=False | ro=False |`
  - `deliberacoes | tipo=area | obrig=False | ro=False |`
  - `arquivo_ata | tipo=arquivo | obrig=False | ro=False |`
  - `data_envio_capes | tipo=data | obrig=False | ro=False |`
  - `ies | tipo=texto | obrig=False | ro=False |`
#### FORM: governanca (L4445) | titulo='Plano de Governança da Rede'
- **-- Variante '' (L4448) [9 campos] --**
  - `responsabilidades_comite_gestor | tipo=area | obrig=True | ro=False |`
  - `responsabilidades_comite_administrativo | tipo=area | obrig=True | ro=False |`
  - `responsabilidades_coordenadores_tema | tipo=area | obrig=False | ro=False |`
  - `estrategias | tipo=area | obrig=True | ro=False |`
  - `estrategias_comunicacao_divulgacao | tipo=area | obrig=True | ro=False |`
  - `controle_monitoramento | tipo=area | obrig=True | ro=False |`
  - `gestao_riscos_estrategia | tipo=area | obrig=True | ro=False |`
  - `justificativa_composicao_rede | tipo=area | obrig=False | ro=False |`
  - `distribuicao_equitativa | tipo=area | obrig=True | ro=False |`
#### FORM: planos (L4554) | titulo='Ação do Plano de Ação'
- **-- Variante '' (L4557) [22 campos] --**
  - `tema | tipo=select | obrig=True | ro=False | opcoes_estaticas=[]`
  - `titulo | tipo=texto | obrig=True | ro=False |`
  - `ies | tipo=select | obrig=False | ro=False | opcoes_estaticas=[]`
  - `tipo | tipo=select | obrig=False | ro=False | opcoes_estaticas=[{'valor': 'pesquisa', 'label': 'Pesquisa'}, {'valor': 'projeto_pesquisa', 'label': 'Projeto de pesquisa'}, {'valor': 'ensino', 'label': 'Ensino'}, {'valor': 'extensao', 'label': 'Extensão'}, {'valor': 'missao_tecnica', 'label': 'Missão técnica'}, {'valor': 'workshop', 'label': 'Workshop'}, {'valor': 'processo_seletivo', 'label': 'Processo seletivo'}, {'valor': 'publicacao', 'label': 'Publicação'}, {'valor': 'edital_interno', 'label': 'Edital interno'}, {'valor': 'outro', 'label': 'Outro'}]`
  - `reduz_assimetrias | tipo=booleano | obrig=False | ro=False |`
  - `data_inicio | tipo=data | obrig=False | ro=False |`
  - `data_fim | tipo=data | obrig=False | ro=False |`
  - `prazo | tipo=data | obrig=False | ro=False |`
  - `status | tipo=select | obrig=False | ro=False | opcoes_estaticas=[{'valor': 'planejado', 'label': 'Planejado'}, {'valor': 'em_planejamento', 'label': 'Em planejamento'}, {'valor': 'em_andamento', 'label': 'Em andamento'}, {'valor': 'em_execucao', 'label': 'Em execução'}, {'valor': 'concluido', 'label': 'Concluído'}, {'valor': 'cancelado', 'label': 'Cancelado'}]`
  - `responsavel | tipo=texto | obrig=False | ro=False |`
  - `orcamento | tipo=moeda | obrig=False | ro=True |`
  - `progresso | tipo=numero | obrig=False | ro=False |`
  - `descricao | tipo=area | obrig=False | ro=False |`
  - `justificativa_nao_execucao | tipo=area | obrig=False | ro=False |`
  - `ods | tipo=checklist | obrig=False | ro=False |  numerico=True`
  - `politicas | tipo=checklist | obrig=False | ro=False |`
  - `indicadores | tipo=linhas | obrig=False | ro=False |  colunas=['nome:texto', 'natureza:select', 'unidade:texto', 'situacao_atual:texto', 'meta_2_ano:numero', 'valor_atingido_2_ano:numero', 'meta_5_ano:numero', 'valor_atingido_5_ano:numero', 'valor:numero']`
  - `meta_2_ano | tipo=numero | obrig=False | ro=False |`
  - `valor_atingido_2_ano | tipo=numero | obrig=False | ro=False |`
  - `meta_5_ano | tipo=numero | obrig=False | ro=False |`
  - `valor_atingido_5_ano | tipo=numero | obrig=False | ro=False |`
  - `arquivo_id | tipo=arquivo | obrig=False | ro=False |`
#### FORM: compartilhamento_infraestrutura (L4808) | titulo='compartilhamento de infraestrutura entre IES'
- **-- Variante '' (L4811) [8 campos] --**
  - `ies_cedente_id | tipo=select | obrig=True | ro=False | lista:ies`
  - `ies_beneficiaria_id | tipo=select | obrig=True | ro=False | lista:ies`
  - `tema_id | tipo=select | obrig=False | ro=False | lista:temas`
  - `tipo_infraestrutura | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'laboratorio_pesquisa', 'label': 'Laboratório de Pesquisa'}, {'valor': 'escritorio_ri', 'label': 'Escritório de Relações Internacionais (RI)'}, {'valor': 'centro_idiomas', 'label': 'Centro de Idiomas'}, {'valor': 'plataforma_coil', 'label': 'Plataforma COIL / Ambiente Virtual'}, {'valor': 'repositorio_dados', 'label': 'Repositório de Dados / Biblioteca'}, {'valor': 'acolhimento_estrangeiros', 'label': 'Estrutura de Acolhimento'}]`
  - `qtd_beneficiarios | tipo=numero | obrig=False | ro=False |`
  - `ano | tipo=numero | obrig=False | ro=False |`
  - `descricao_uso | tipo=area | obrig=False | ro=False |`
  - `evidencia_arquivo_id | tipo=arquivo | obrig=False | ro=False |`
#### FORM: projetos_cooperacao (L4837) | titulo='projeto de cooperação internacional'
- **-- Variante '' (L4840) [16 campos] --**
  - `instituicao_id | tipo=select | obrig=True | ro=False | lista:ies`
  - `ppg_id | tipo=select | obrig=False | ro=False | lista:ppgs`
  - `tema_id | tipo=select | obrig=False | ro=False | lista:temas`
  - `nome_projeto | tipo=texto | obrig=True | ro=False |`
  - `fomento | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'nacional', 'label': 'Nacional'}, {'valor': 'internacional', 'label': 'Internacional'}, {'valor': 'ambos', 'label': 'Nacional e Internacional'}]`
  - `ies_estrangeira_parceira | tipo=texto | obrig=True | ro=False |`
  - `pais_parceiro | tipo=select | obrig=False | ro=False | lista:paises`
  - `data_inicio | tipo=data | obrig=False | ro=False |`
  - `data_assinatura | tipo=data | obrig=False | ro=False |`
  - `data_fim | tipo=data | obrig=False | ro=False |`
  - `status | tipo=select | obrig=False | ro=False | opcoes_estaticas=[{'valor': 'em_negociacao', 'label': 'Em negociação'}, {'valor': 'ativo', 'label': 'Ativo'}, {'valor': 'concluido', 'label': 'Concluído'}, {'valor': 'suspenso', 'label': 'Suspenso'}]`
  - `valor_captado | tipo=moeda | obrig=False | ro=False |`
  - `moeda | tipo=texto | obrig=False | ro=False |`
  - `ano | tipo=numero | obrig=False | ro=False |`
  - `descricao | tipo=area | obrig=False | ro=False |`
  - `arquivo_id | tipo=arquivo | obrig=False | ro=False |`
#### FORM: redes_internacionais (L4882) | titulo='rede ou consórcio internacional'
- **-- Variante '' (L4885) [11 campos] --**
  - `instituicao_id | tipo=select | obrig=True | ro=False | lista:ies`
  - `ppg_id | tipo=select | obrig=False | ro=False | lista:ppgs`
  - `tema_id | tipo=select | obrig=False | ro=False | lista:temas`
  - `nome_rede | tipo=texto | obrig=True | ro=False |`
  - `sigla | tipo=texto | obrig=False | ro=False |`
  - `pais_sede | tipo=select | obrig=False | ro=False | lista:paises`
  - `papel_ies | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'coordenadora', 'label': 'Coordenadora'}, {'valor': 'membro_pleno', 'label': 'Membro Pleno'}, {'valor': 'membro_associado', 'label': 'Membro Associado'}, {'valor': 'observadora', 'label': 'Observadora'}]`
  - `qtd_paises | tipo=numero | obrig=False | ro=False |`
  - `ano_ingresso | tipo=numero | obrig=False | ro=False |`
  - `status | tipo=select | obrig=False | ro=False | opcoes_estaticas=[{'valor': 'ativa', 'label': 'Ativa'}, {'valor': 'inativa', 'label': 'Inativa'}]`
  - `evidencia_arquivo_id | tipo=arquivo | obrig=False | ro=False |`
#### FORM: visibilidade_internacional (L4921) | titulo='evento no exterior ou marco de visibilidade internacional'
- **-- Variante '' (L4924) [14 campos] --**
  - `instituicao_id | tipo=select | obrig=True | ro=False | lista:ies`
  - `ppg_id | tipo=select | obrig=False | ro=False | lista:ppgs`
  - `tema_id | tipo=select | obrig=False | ro=False | lista:temas`
  - `tipo_registro | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'evento_exterior', 'label': 'Evento Internacional no Exterior'}, {'valor': 'premio_internacional', 'label': 'Prêmio / Distinção Internacional'}, {'valor': 'catedra_internacional', 'label': 'Cátedra Internacional'}, {'valor': 'comite_editorial', 'label': 'Comitê Editorial Internacional'}, {'valor': 'outro', 'label': 'Outro Marco de Visibilidade'}]`
  - `titulo | tipo=texto | obrig=True | ro=False |`
  - `entidade_organizadora | tipo=texto | obrig=False | ro=False |`
  - `pais | tipo=select | obrig=False | ro=False | lista:paises`
  - `cidade | tipo=texto | obrig=False | ro=False |`
  - `data_evento | tipo=data | obrig=False | ro=False |`
  - `ano | tipo=numero | obrig=False | ro=False |`
  - `papel_participacao | tipo=texto | obrig=False | ro=False |`
  - `publico_estimado | tipo=numero | obrig=False | ro=False |`
  - `descricao | tipo=area | obrig=False | ro=False |`
  - `evidencia_arquivo_id | tipo=arquivo | obrig=False | ro=False |`
#### FORM: marcos_governanca (L4955) | titulo='marco de governança'
- **-- Variante '' (L4958) [7 campos] --**
  - `tipo_marco | tipo=select | obrig=True | ro=False | opcoes_estaticas=[{'valor': 'ATA_INICIAL_60_DIAS', 'label': 'Ata Inicial (60 dias)'}, {'valor': 'RELATORIO_ANO_1', 'label': 'Relatório Anual (Ano 1)'}, {'valor': 'AVALIACAO_INTERMEDIARIA_ANO_2', 'label': 'Avaliação Intermediária (Ano 2)'}, {'valor': 'RELATORIO_ANO_3', 'label': 'Relatório Anual (Ano 3)'}, {'valor': 'AVALIACAO_FINAL_ANO_5', 'label': 'Avaliação Final (Ano 5)'}, {'valor': 'INDICADORES_EVOLUCAO', 'label': 'Indicadores de Evolução'}]`
  - `data_limite_capes | tipo=data | obrig=True | ro=False |`
  - `data_entrega_efetiva | tipo=data | obrig=False | ro=False |`
  - `status_entrega | tipo=select | obrig=False | ro=False | opcoes_estaticas=[{'valor': 'PENDENTE', 'label': 'Pendente'}, {'valor': 'ENTREGUE', 'label': 'Entregue'}, {'valor': 'APROVADA_CAPES', 'label': 'Aprovada pela CAPES'}, {'valor': 'REJEITADA', 'label': 'Rejeitada / Diligência'}]`
  - `percentual_cumprimento_metas | tipo=numero | obrig=False | ro=False |`
  - `observacoes | tipo=area | obrig=False | ro=False |`
  - `arquivo_comprobatorio_id | tipo=arquivo | obrig=False | ro=False |`

### 3.3. Teste de Paridade (Formulário × ORM × Schema Pydantic)

- **orcamento [var=''] -> /api/orcamento/{rede} | ORM=Orcamento | Schema=OrcamentoCreate**
  - `MISSING IN ORM: ['ordem(numero)', 'ies_tema(texto)']`
  - `MISSING IN SCHEMA: ['ordem(numero)', 'ies_tema(texto)', 'arquivo_id(arquivo)']`
- **temas [var=''] -> /api/planejamento/{rede}/temas | ORM=Tema | Schema=TemaCreate**
  - `OK`
- **plano_acao_pei [var=''] -> /api/planejamento/{rede}/pei | ORM=PlanoAcaoPei | Schema=PlanoAcaoPeiCreate**
  - `OK`
- **governanca_ies [var=''] -> /api/diagnostico/{rede}/governanca | ORM=GovernancaIes | Schema=GovernancaIesCreate**
  - `MISSING IN ORM: ['unidade_ri_arquivo(arquivo)', 'centro_linguistico_arquivo(arquivo)', 'recursos_arquivo(arquivo)']`
  - `MISSING IN SCHEMA: ['unidade_ri_arquivo(arquivo)', 'centro_linguistico_arquivo(arquivo)', 'recursos_arquivo(arquivo)']`
- **dimensoes [var=''] -> /api/indicadores/{rede} | ORM=DimensaoIndicador | Schema=DimensaoIndicadorCreate**
  - `MISSING IN ORM: ['ordem(numero)']`
  - `MISSING IN SCHEMA: ['ordem(numero)']`
  - `TYPE MISMATCHES: ['data_inicio: form=texto vs ORM=Column(Date)']`
- **dimensoes_baseline [var=''] -> /api/indicadores/{rede}/baselines | ORM=DimensaoBaseline | Schema=DimensaoBaselineCreate**
  - `OK`
- **diagnostico [var=''] -> /api/diagnostico/{rede} | ORM=DiagnosticoIes | Schema=DiagnosticoIesCreate**
  - `MISSING IN ORM: ['sigla(texto)', 'ordem(numero)', 'ppgs[].outros_programas_institucionais(lista)', 'ppgs[].programas_institucionais(lista)', 'ppgs_temas(lista)']`
  - `MISSING IN SCHEMA: ['sigla(texto)', 'data_envio(texto)', 'ordem(numero)', 'ppgs[].outros_programas_institucionais(lista)', 'ppgs[].programas_institucionais(lista)', 'ppgs_temas(lista)']`
  - `TYPE MISMATCHES: ['data_envio: form=texto vs ORM=Column(Date)']`
- **diagnostico_swot [var=''] -> /api/{rede}/diagnostico_swot (colecoes_relacionais) | ORM=DiagnosticoSwot | Schema=None**
  - `OK`
- **acordos_cooperacao [var=''] -> /api/cooperacao/{rede}/acordos | ORM=AcordoCooperacao | Schema=AcordoCooperacaoCreate**
  - `OK`
- **cotutelas_dupla_titulacao [var=''] -> /api/cooperacao/{rede}/cotutelas | ORM=CotutelaDuplaTitulacao | Schema=CotutelaDuplaTitulacaoCreate**
  - `OK`
- **bancas_internacionais [var=''] -> /api/cooperacao/{rede}/bancas | ORM=BancaInternacional | Schema=BancaInternacionalCreate**
  - `OK`
- **producoes_destaque [var=''] -> /api/producoes/{rede} | ORM=ProducaoIntelectual | Schema=ProducaoIntelectualCreate**
  - `MISSING IN ORM: ['tipo_producao(select)', 'is_impacto_nao_academico(booleano)', 'autores(area)', 'detalhes_impacto(area)']`
  - `MISSING IN SCHEMA: ['tipo_producao(select)', 'is_impacto_nao_academico(booleano)', 'autores(area)', 'detalhes_impacto(area)']`
- **producoes_impacto_sociedade [var=''] -> /api/impacto/{rede}/producoes | ORM=ProducaoImpactoSociedade | Schema=ProducaoImpactoSociedadeCreate**
  - `OK`
- **convenios [var=''] -> /api/cooperacao/{rede}/acordos | ORM=AcordoCooperacao | Schema=AcordoCooperacaoCreate**
  - `MISSING IN ORM: ['tipo_titulacao(select)', 'qtd_alunos_beneficiados(numero)']`
- **diagnostico_mobilidade [var=''] -> /api/mobilidade/{rede}/diagnostico | ORM=DiagnosticoMobilidade | Schema=DiagnosticoMobilidadeCreate**
  - `TYPE MISMATCHES: ['ano_referencia: form=texto vs ORM=Column(Integer, nullable=True)']`
- **mobilidade [var=''] -> /api/mobilidade/{rede}/bolsas | ORM=BolsaMobilidade | Schema=BolsaMobilidadeCreate**
  - `MISSING IN ORM: ['pais(texto)', 'nivel_alocacao(select)', 'dias(numero)', 'finalidade(select)', 'formato(select)', 'ies(texto)', 'mantenedora(area)', 'recebe_diaria_outra_fonte(booleano)', 'tipo_beneficio(area)', 'tipo_missao(select)', 'tema(texto)']`
  - `MISSING IN SCHEMA: ['pais(texto)', 'ano(numero)', 'nivel_alocacao(select)', 'arquivo_id(arquivo)', 'dias(numero)', 'finalidade(select)', 'formato(select)', 'ies(texto)', 'mantenedora(area)', 'recebe_diaria_outra_fonte(booleano)', 'tipo_beneficio(area)', 'tipo_missao(select)', 'tema(texto)']`
  - `[UNMAPPED FORM] curriculo_internacional:ies`
- **curriculo_internacional [var='disciplina'] -> /api/curriculo/{rede}/disciplinas | ORM=DisciplinaIoc | Schema=DisciplinaIocCreate**
  - `OK`
- **curriculo_internacional [var='curso'] -> /api/curriculo/{rede}/iniciativas | ORM=IniciativaIoc | Schema=IniciativaIocCreate**
  - `OK`
- **curriculo_internacional [var='evento'] -> /api/casa/{rede}/eventos | ORM=EventoIaH | Schema=EventoIaHCreate**
  - `OK`
- **presencas_internacionais [var=''] -> /api/casa/{rede}/estrangeiros | ORM=PresencaEstrangeiro | Schema=PresencaEstrangeiroCreate**
  - `MISSING IN ORM: ['ppg_id(select)']`
  - `MISSING IN SCHEMA: ['ppg_id(select)']`
- **setor_nao_academico [var=''] -> /api/impacto/{rede}/parceiros | ORM=ParceiroNaoAcademico | Schema=ParceiroNaoAcademicoCreate**
  - `MISSING IN ORM: ['pais(select)']`
  - `MISSING IN SCHEMA: ['pais(select)']`
- **producao_cientifica [var=''] -> /api/producoes/{rede} | ORM=ProducaoIntelectual | Schema=ProducaoIntelectualCreate**
  - `OK`
- **beneficiarios [var=''] -> /api/{rede}/beneficiarios (colecoes_relacionais) | ORM=BeneficiarioRede | Schema=None**
  - `OK`
- **bolsas [var=''] -> /api/mobilidade/{rede}/bolsas | ORM=BolsaMobilidade | Schema=BolsaMobilidadeCreate**
  - `MISSING IN ORM: ['agencia(texto)', 'ambito(select)', 'data_chegada_destino(data)', 'data_prevista_defesa(data)', 'data_primeira_matricula(data)', 'data_retorno_brasil(data)', 'destino(select)', 'edital_interno_id(texto)', 'exercicio(numero)', 'idioma_atividades(texto)', 'ies_anfitria(area)', 'instituicao_destino(area)', 'interacoes_previas_coorientador(lista)', 'moeda(area)', 'situacao(select)', 'tema(texto)', 'ies(texto)']`
  - `MISSING IN SCHEMA: ['arquivo_id(arquivo)', 'agencia(texto)', 'ambito(select)', 'data_chegada_destino(data)', 'data_prevista_defesa(data)', 'data_primeira_matricula(data)', 'data_retorno_brasil(data)', 'destino(select)', 'edital_interno_id(texto)', 'exercicio(numero)', 'idioma_atividades(texto)', 'ies_anfitria(area)', 'instituicao_destino(area)', 'interacoes_previas_coorientador(lista)', 'moeda(area)', 'situacao(select)', 'tema(texto)', 'ies(texto)']`
- **propriedade_intelectual [var=''] -> /api/producoes/{rede}/propriedade-intelectual | ORM=PropriedadeIntelectual | Schema=PropriedadeIntelectualCreate**
  - `OK`
- **comunicacao [var=''] -> /api/governanca/{rede}/comunicacao | ORM=AcaoComunicacao | Schema=AcaoComunicacaoCreate**
  - `MISSING IN ORM: ['canal(texto)', 'ies(select)', 'autor(texto)', 'destaque(booleano)', 'resumo(area)']`
  - `MISSING IN SCHEMA: ['canal(texto)', 'ies(select)', 'autor(texto)', 'destaque(booleano)', 'resumo(area)']`
- **comunicacao_ppgs [var=''] -> /api/{rede}/comunicacao_ppgs (colecoes_relacionais) | ORM=ComunicacaoPpg | Schema=None**
  - `OK`
- **riscos [var=''] -> /api/{rede}/riscos (colecoes_relacionais) | ORM=RiscoInstitucional | Schema=None**
  - `OK`
- **afastamentos [var=''] -> /api/mobilidade/{rede}/bolsas | ORM=BolsaMobilidade | Schema=BolsaMobilidadeCreate**
  - `MISSING IN ORM: ['beneficiario(texto)', 'ies(select)', 'vinculo_tipo(select)', 'destino(texto)', 'autorizacao_capes(texto)', 'motivo(texto)', 'data_solicitacao(data)']`
  - `MISSING IN SCHEMA: ['beneficiario(texto)', 'ies(select)', 'vinculo_tipo(select)', 'destino(texto)', 'autorizacao_capes(texto)', 'motivo(texto)', 'data_solicitacao(data)']`
- **bolsas_cotas [var=''] -> /api/orcamento/{rede}/bolsas-cotas | ORM=BolsaCota | Schema=BolsaCotaCreate**
  - `OK`
- **editais_internos [var=''] -> /api/mobilidade/{rede}/editais-internos | ORM=EditalInterno | Schema=EditalInternoCreate**
  - `OK`
- **documentos [var=''] -> /api/{rede}/documentos (colecoes_relacionais) | ORM=DocumentoRede | Schema=None**
  - `OK`
- **relatorios [var=''] -> /api/relatorios/{rede} | ORM=RelatorioPrestacaoContas | Schema=None**
  - `MISSING IN ORM: ['tipo(select)', 'escopo(select)', 'vinculo_id(texto)', 'prazo(data)', 'data_envio(data)', 'protocolo_sei(texto)', 'arquivo(arquivo)', 'justificativa_nao_execucao(area)', 'parecer_capes(area)', 'pendencias(texto)']`
- **termos [var=''] -> /api/{rede}/termos (colecoes_relacionais) | ORM=TermoOutorga | Schema=None**
  - `OK`
- **despesas [var=''] -> /api/{rede}/despesas (colecoes_relacionais) | ORM=DespesaRede | Schema=None**
  - `OK`
- **repasses [var=''] -> /api/{rede}/repasses (colecoes_relacionais) | ORM=RepasseRecurso | Schema=None**
  - `OK`
- **contrapartidas [var=''] -> /api/orcamento/{rede}/contrapartidas | ORM=Contrapartida | Schema=ContrapartidaCreate**
  - `MISSING IN ORM: ['arquivo(arquivo)']`
  - `MISSING IN SCHEMA: ['arquivo(arquivo)']`
- **faps [var=''] -> /api/orcamento/{rede}/faps | ORM=Fap | Schema=FapCreate**
  - `MISSING IN ORM: ['ies(texto)']`
  - `MISSING IN SCHEMA: ['ies(texto)']`
- **reunioes [var=''] -> /api/{rede}/reunioes (colecoes_relacionais) | ORM=ReuniaoRede | Schema=None**
  - `OK`
- **governanca [var=''] -> /api/governanca/{rede}/plano | ORM=PlanoGovernanca | Schema=PlanoGovernancaUpdate**
  - `MISSING IN ORM: ['responsabilidades_comite_gestor(area)', 'responsabilidades_comite_administrativo(area)', 'responsabilidades_coordenadores_tema(area)', 'estrategias(area)', 'estrategias_comunicacao_divulgacao(area)', 'controle_monitoramento(area)', 'gestao_riscos_estrategia(area)', 'justificativa_composicao_rede(area)', 'distribuicao_equitativa(area)']`
  - `MISSING IN SCHEMA: ['responsabilidades_comite_gestor(area)', 'responsabilidades_comite_administrativo(area)', 'responsabilidades_coordenadores_tema(area)', 'estrategias(area)', 'estrategias_comunicacao_divulgacao(area)', 'controle_monitoramento(area)', 'gestao_riscos_estrategia(area)', 'justificativa_composicao_rede(area)', 'distribuicao_equitativa(area)']`
- **planos [var=''] -> /api/planejamento/{rede}/planos | ORM=PlanoAcao | Schema=PlanoAcaoCreate**
  - `MISSING IN ORM: ['tema(select)']`
  - `MISSING IN SCHEMA: ['tema(select)', 'arquivo_id(arquivo)']`
- **compartilhamento_infraestrutura [var=''] -> /api/governanca/{rede}/compartilhamentos | ORM=CompartilhamentoInfraestrutura | Schema=CompartilhamentoInfraestruturaCreate**
  - `OK`
- **projetos_cooperacao [var=''] -> /api/cooperacao/{rede}/projetos-cooperacao | ORM=ProjetoCooperacaoAcademica | Schema=ProjetoCooperacaoAcademicaCreate**
  - `OK`
- **redes_internacionais [var=''] -> /api/cooperacao/{rede}/redes-internacionais | ORM=RedeInternacional | Schema=RedeInternacionalCreate**
  - `OK`
- **visibilidade_internacional [var=''] -> /api/cooperacao/{rede}/visibilidade-internacional | ORM=VisibilidadeInternacional | Schema=VisibilidadeInternacionalCreate**
  - `OK`
- **marcos_governanca [var=''] -> /api/governanca/{rede}/marcos | ORM=MarcoGovernanca | Schema=MarcoGovernancaCreate**
  - `MISSING IN ORM: ['arquivo_comprobatorio_id(arquivo)']`

---

## 4. Telas HTML, Controllers, Cards e Gráficos (`public/redes/**/*.html`, `public/assets/js/controllers/**/*.js`, `public/assets/js/*.js`)

> Nota sobre `db.js`: `CGT.carregar(colecao)` roteia coleções conhecidas para os routers relacionais (`/api/cooperacao/...`, `/api/casa/...`, `/api/curriculo/...`, `/api/orcamento/...`, `/api/planejamento/...`, `/api/mobilidade/...`, `/api/impacto/...`, `/api/indicadores/...`, `/api/governanca/...`, `/api/diagnostico/...`, `/api/relatorios/...`, `/api/membros/...`). Coleções não mapeadas caem em `/api/{rede}/{colecao}` (que aciona `colecoes_relacionais.py` para as 13 entidades da Onda 0 ou `legacy_genericos.py` JSONB para `pedidos`, `chamados`, `projetos`, `painel`). Já `CGT.carregarDoc(colecao, id)` chama sempre `/api/{rede}/{colecao}/{id}`.

### 4.1. `public/redes/painel/index.html`
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js`, `filtros-globais.js?v=1`, `listas.js`, `dimensoes-taxonomia.js?v=100`, `suporte.js`, `clarity.js`, `controllers/painel-visuais.js`, `controllers/painel.js?v=105`.
- **Endpoints de API consumidos:**
  - `fetch` direto: `GET /api/producoes/{redeId}/resumo-painel{qs}` e `GET /api/indicadores/{redeId}/painel-consolidado{qs}`.
  - Via `db.js`: `carregarDoc('painel', 'config')` (**legado JSONB** `/api/{rede}/painel/config`), `carregar` de `beneficiarios`, `comunicacao`, `comunicacao_ppgs`, `convenios`, `curriculo_internacional`, `diagnostico`, `dimensoes`, `membros`, `mobilidade`, `orcamento`, `planos`, `reunioes`, `riscos`, `temas`, `termos`.
- **Cards / KPIs:** `pn-radar-card` (Radar das 7 Dimensões), `pn-orcamento-card` (`pn-orc-resumo` com barra de execução `pctExec`, `pn-orc-grid` por rubrica/ano/tema), `pn-conv-wrap` (Parcerias/Acordos), `pn-prod-wrap` (`pn-prod-kpis` e `pn-prod-barra` de Produção Intelectual), `pn-check-resumo` / `pn-check-grid` (Checklist de Marcos/Implantação).
- **Gráficos / Visualizações:** SVG inline (radar das dimensões em `painel-visuais.js` / `painel.js`, barras horizontais CSS/HTML por rubrica e ano).
- **Filtros globais (`ies`, `tema_id`, `ano`):** Integrado a `CGT_FILTROS_GLOBAIS` (`aoMudar`, `queryString()` enviado para `resumo-painel` e `painel-consolidado`); coleções via `carregar()` usam `montarQueryFiltros()` de `db.js` e agregação complementar no cliente.

### 4.2. `public/redes/dimensoes/index.html`
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js`, `cadastro-campos.js`, `form-cadastro.js`, `suporte.js`, `d3d4-calc.js`, `controllers/dimensoes.js`.
- **Endpoints de API consumidos:** Via `db.js`: `curriculo_internacional`, `dimensoes` (`/api/indicadores/{rede}`), `dimensoes_baseline` (`/api/indicadores/{rede}/baselines`).
- **Cards / KPIs:** `dm-grid` (7 cards de dimensões D1–D7), `dm-indicadores`, `dm-pendencias` (`dm-pend-count`).
- **Gráficos / Visualizações:** `dm-radar-d7` / `dm-radar-svg` (SVG inline comparativo baseline vs atual com `dm-baseline-controls`, `dm-baseline-select`, `dm-show-baseline`).
- **Filtros globais:** Não carrega `filtros-globais.js`; filtro de linha de base por IES (`dm-baseline-ies`) aplicado no cliente.

### 4.3. `public/redes/dimensoes/governanca/index.html` (D1)
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js`, `filtros-globais.js?v=1`, `xlsx.js`, `tabela.js?v=11`, `cadastro-campos.js`, `callables.js`, `listas.js`, `form-cadastro.js?v=21`, `dimensoes-taxonomia.js?v=109`, `suporte.js`, `governanca-dashboard.js?v=12`, `controllers/dimensao.js?v=118`.
- **Endpoints de API consumidos:** Via `db.js`: `dimensoes`, `diagnostico`, `plano_acao_pei`, `governanca_ies`, `compartilhamento_infraestrutura`, `governanca`, `riscos` (`colecoes_relacionais.py`), `comunicacao`, `marcos_governanca`.
- **Cards / KPIs:** `dm-diagnostico`, `gov-painel-infraestrutura` (`gov-badge-infraestrutura`), `gov-card-maturidade`, `gov-painel-riscos` (`gov-badge-riscos`), `gov-card-comunicacao` (`gov-badge-idiomas`).
- **Gráficos / Visualizações:** SVG inline em `governanca-dashboard.js` + abas de tabelas (`gov-tabs-secao`, `gov-tabs-nav`, `gov-tab-count-0..4`).
- **Filtros globais:** Carrega `filtros-globais.js` via `dimensao.js` (`CGT_FILTROS_GLOBAIS.aoMudar`) + filtros locais (`gov-filtro-ies`, `gov-filtro-ano`, `gov-filtro-status`) no cliente.

### 4.4. `public/redes/dimensoes/cooperacao/index.html` (D2)
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js`, `filtros-globais.js?v=1`, `xlsx.js`, `tabela.js?v=9`, `cadastro-campos.js`, `callables.js`, `listas.js`, `form-cadastro.js?v=2`, `dimensoes-taxonomia.js?v=103`, `mapa-cooperacao.js?v=113`, `suporte.js`, `controllers/dimensao.js?v=118`.
- **Endpoints de API consumidos:** Via `db.js`: `dimensoes`, `diagnostico`, `temas`, `cotutelas_dupla_titulacao`, `convenios` (`/api/cooperacao/{rede}/acordos`), `bancas_internacionais`, `projetos_cooperacao`, `redes_internacionais`, `visibilidade_internacional`. `fetch` estático: `PAISES_URL` (`/assets/dados/paises.json` / `world-110m.json`). `dimensao.js` L2298 faz `fetch('/api/{rede}/convenios/{id}')` (**legado**).
- **Cards / KPIs:** `coop-secao-evolucao`, `coop-secao-instrumentos`, `coop-secao-cotutelas`, `coop-secao-projetos-redes`, `coop-secao-bancas-visibilidade`.
- **Gráficos / Visualizações:** Mapa mundi SVG interativo em `cv-mapa-host` (`mapa-cooperacao.js`) com `cv-mapa-legenda` e `cv-mapa-regioes-barra`; gráficos SVG inline em `coop-chart-evolucao`, `coop-chart-instrumentos`, `coop-chart-cotutelas`, `coop-chart-projetos-redes`, `coop-chart-bancas-visibilidade`.
- **Filtros globais:** Integrado a `CGT_FILTROS_GLOBAIS` + barra local (`coop-filtro-ies`, `coop-filtro-ano`, `coop-filtro-status`, `coop-filtro-tema`) com filtragem no cliente e query params em `db.js`.

### 4.5. `public/redes/dimensoes/curriculo/index.html` (D3)
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js`, `filtros-globais.js?v=1`, `xlsx.js`, `tabela.js?v=9`, `cadastro-campos.js?v=7`, `callables.js`, `listas.js`, `form-cadastro.js?v=7`, `dimensoes-taxonomia.js?v=106`, `suporte.js`, `curriculo-dashboard.js?v=14`, `controllers/dimensao.js?v=118`.
- **Endpoints de API consumidos:** Via `db.js`: `dimensoes`, `diagnostico`, `comunicacao_ppgs` (`/api/{rede}/comunicacao_ppgs` via `colecoes_relacionais.py`), `curriculo_internacional` (agrega `/api/curriculo/{rede}/disciplinas`, `/api/curriculo/{rede}/iniciativas`, `/api/casa/{rede}/eventos`, `/api/{rede}/acolhimento_iah`).
- **Cards / KPIs:** `dm-diagnostico`, `ioc-badge-idiomas`, `ioc-badge-capacitacao`, `ioc-badge-cobertura-ppgs`.
- **Gráficos / Visualizações:** Gráficos SVG inline em `curriculo-dashboard.js` (`ioc-chart-oferta-ies`, `ioc-chart-idiomas`, `ioc-chart-capacitacao`, `ioc-chart-cobertura-ppgs`) + tabelas (`ioc-secao-tabelas`, `ioc-tab-count-0..2`).
- **Filtros globais:** Integrado a `CGT_FILTROS_GLOBAIS` (`dimensao.js`) + filtros locais (`ioc-filtro-ies`, `ioc-filtro-ppg`, `ioc-filtro-idioma`) no cliente.

### 4.6. `public/redes/dimensoes/casa/index.html` (D4)
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js`, `filtros-globais.js?v=1`, `xlsx.js`, `tabela.js?v=9`, `cadastro-campos.js?v=7`, `callables.js`, `listas.js`, `form-cadastro.js?v=7`, `dimensoes-taxonomia.js?v=109`, `suporte.js`, `casa-dashboard.js?v=24`, `controllers/dimensao.js?v=118`.
- **Endpoints de API consumidos:** Via `db.js`: `dimensoes`, `diagnostico`, `governanca_ies`, `curriculo_internacional` (`/api/curriculo/{rede}/disciplinas`, `/api/curriculo/{rede}/iniciativas`, `/api/casa/{rede}/eventos`, `/api/{rede}/acolhimento_iah`), `presencas_internacionais` (`/api/casa/{rede}/estrangeiros`).
- **Cards / KPIs:** `dm-diagnostico`, `casa-badge-presenca`, `casa-badge-acolhimento`, `casa-badge-origem`.
- **Gráficos / Visualizações:** Gráficos SVG inline em `casa-dashboard.js` (`casa-chart-eventos-ies`, `casa-chart-presenca-ies`, `casa-chart-acolhimento`, `casa-chart-origem`) + tabelas (`casa-secao-tabelas`, `casa-tab-count-0..2`).
- **Filtros globais:** Integrado a `CGT_FILTROS_GLOBAIS` (`dimensao.js`) + filtros locais (`casa-filtro-ies`, `casa-filtro-categoria`, `casa-filtro-periodo`) no cliente.

### 4.7. `public/redes/dimensoes/mobilidade/index.html` (D5)
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js`, `filtros-globais.js?v=1`, `xlsx.js`, `tabela.js?v=9`, `cadastro-campos.js`, `callables.js`, `listas.js`, `form-cadastro.js`, `dimensoes-taxonomia.js?v=103`, `suporte.js`, `mobilidade-dashboard.js?v=1`, `controllers/dimensao.js?v=118`.
- **Endpoints de API consumidos:** Via `db.js`: `dimensoes`, `diagnostico`, `bolsas`, `bolsas_cotas` (`/api/{rede}/bolsas_cotas` via `colecoes_relacionais.py`), `orcamento`, `diagnostico_mobilidade`, `editais_internos` (`/api/{rede}/editais_internos` via `colecoes_relacionais.py`), `afastamentos` (`/api/mobilidade/{rede}/bolsas?tipo_fluxo=OUT`).
- **Cards / KPIs:** `dm-diagnostico`, `mob-badge-fluxo-ies`, `mob-badge-modalidades`, `mob-badge-regioes`, `mob-badge-execucao`.
- **Gráficos / Visualizações:** Gráficos SVG inline em `mobilidade-dashboard.js` (`mob-chart-fluxo-ies`, `mob-chart-modalidades`, `mob-chart-regioes`, `mob-chart-execucao`) + tabelas (`mob-secao-tabelas`, `mob-tab-count-0..2`).
- **Filtros globais:** Integrado a `CGT_FILTROS_GLOBAIS` (`dimensao.js`) + filtros locais (`mob-filtro-ies`, `mob-filtro-fluxo`, `mob-filtro-continente`, `mob-filtro-modalidade`) no cliente.

### 4.8. `public/redes/dimensoes/producao/index.html` (D6)
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js`, `filtros-globais.js?v=1`, `xlsx.js`, `tabela.js?v=9`, `cadastro-campos.js`, `callables.js`, `listas.js`, `form-cadastro.js`, `dimensoes-taxonomia.js?v=102`, `suporte.js`, `controllers/dimensao.js?v=118`.
- **Endpoints de API consumidos:** `fetch` direto em `dimensao.js`: `GET /api/producoes/{rede}/evolucao-anual{qs}`, `GET /api/producoes/{rede}/consolidado-diagnostico{qs}`, `GET /api/producoes/{rede}/artigos?...`. Via `db.js`: `dimensoes`, `diagnostico`, `temas`, `propriedade_intelectual` (`/api/{rede}/propriedade_intelectual` via `colecoes_relacionais.py`).
- **Cards / KPIs:** `dm-diagnostico`, cards de síntese D6 (Veículo Internacional 40% + Coautoria Internacional 60%, `modal-calculo-d6`).
- **Gráficos / Visualizações:** Gráficos SVG inline de evolução anual e consolidado diagnóstico em `dimensao.js` + tabela paginada de artigos + tabela de propriedade intelectual.
- **Filtros globais:** Integrado a `CGT_FILTROS_GLOBAIS` (`queryString()` enviado diretamente para `/evolucao-anual`, `/consolidado-diagnostico` e `/artigos`).

### 4.9. `public/redes/dimensoes/setor-nao-academico/index.html` (D7)
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js?v=2`, `filtros-globais.js?v=1`, `xlsx.js`, `tabela.js?v=9`, `cadastro-campos.js?v=4`, `callables.js`, `listas.js`, `form-cadastro.js?v=5`, `dimensoes-taxonomia.js?v=104`, `suporte.js`, `setor-nao-academico-dashboard.js`, `controllers/dimensao.js?v=118`.
- **Endpoints de API consumidos:** Via `db.js`: `dimensoes`, `diagnostico`, `temas`, `setor_nao_academico` (`/api/impacto/{rede}/parceiros`), `producoes_impacto_sociedade` (`/api/impacto/{rede}/producoes`).
- **Cards / KPIs:** `dm-diagnostico`, `sna-badge-tipo-ator`, `sna-badge-temas`, `sna-painel-transferencia`, `sna-card-gestao-producoes`.
- **Gráficos / Visualizações:** Gráficos SVG inline em `setor-nao-academico-dashboard.js` (`sna-chart-tipo-ator`, `sna-chart-temas`) + abas de tabelas (`sna-tabs-secao`, `sna-tab-count-0..1`).
- **Filtros globais:** Integrado a `CGT_FILTROS_GLOBAIS` (`dimensao.js`) + filtros locais (`sna-filtro-ies`, `sna-filtro-tipo`, `sna-filtro-tema`) no cliente.

### 4.10. `public/redes/dimensoes/dimensao-singular.html`
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js`, `xlsx.js`, `tabela.js`, `cadastro-campos.js`, `callables.js`, `listas.js`, `form-cadastro.js`, `dimensoes-taxonomia.js`, `suporte.js`, `controllers/dimensao.js`.
- **Endpoints / Cards / Filtros:** Template genérico legado para dimensão singular (`dm-diagnostico`, `dm-blocos`, `dm-indicadores`); não carrega `filtros-globais.js`.

### 4.11. `public/redes/plano-acao/index.html`
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js`, `filtros-globais.js?v=1`, `listas.js`, `form-cadastro.js`, `suporte.js`, `controllers/plano-acao.js?v=2`.
- **Endpoints de API consumidos:** Via `db.js`: `diagnostico`, `planos` (`/api/planejamento/{rede}/planos`), `projetos` (**legado JSONB** `/api/{rede}/projetos`), `temas` (`/api/planejamento/{rede}/temas`).
- **Cards / KPIs:** `pa-kpi-peis`, `pa-kpi-metas`, `pa-kpi-pct-badge`, `pa-kpi-bar-fill`, `pa-kpi-ods`, `pa-kpi-assimetrias`.
- **Gráficos / Visualizações:** Barras de progresso SVG/CSS em `pa-temas-host`.
- **Filtros globais:** Integrado a `CGT_FILTROS_GLOBAIS` (`aoMudar`) + filtros locais (`filtro-tema`, `filtro-ods`, `filtro-politica`, `filtro-tipo`, `filtro-status`) no cliente.

### 4.12. `public/redes/orcamento/index.html`
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js`, `filtros-globais.js?v=1`, `xlsx.js`, `tabela.js`, `cadastro-campos.js`, `form-cadastro.js`, `listas.js`, `pedido-itens.js`, `pedido-catalogo.js`, `pedido-tabelas.js`, `pedido-novo.js`, `bolsa-novo.js`, `suporte.js`, `controllers/orcamento.js?v=2`.
- **Endpoints de API consumidos:**
  - `fetch` direto: `GET /api/orcamento/{rede}/contrapartidas{qs}`, `GET /api/orcamento/{rede}/faps{qs}`, `GET /api/orcamento/{rede}/resumo{qs}`, `GET /api/orcamento/{rede}/contrapartidas/resumo-gaia{qs}`, `POST /api/orcamento/{rede}/contrapartidas/pre-carregar`, `POST /api/orcamento/{rede}/contrapartidas`, `POST /api/orcamento/{rede}/faps`, `DELETE /api/orcamento/{rede}/{rota}/{id}`, `POST /api/upload`, `PUT/DELETE /api/{rede}/pedidos/{id}` (**legado JSONB**).
  - Via `db.js`: `orcamento`, `pedidos` (**legado JSONB**), `projetos` (**legado JSONB**), `diagnostico`.
- **Cards / KPIs:** `orc-razao`, `orc-ifes`, `orc-rubricas`, `orc-contrapartidas-resumo`, `orc-faps-resumo`, `orc-ped-aguardando-secao`, `orc-ped-historico-secao`.
- **Gráficos / Visualizações:** Gráficos SVG inline (`orc-blocos`, `orc-ifes`, `orc-rubricas`) + tabelas de pedidos, contrapartidas e FAPs.
- **Filtros globais:** Integrado a `CGT_FILTROS_GLOBAIS` (`queryString()` enviado aos endpoints `/api/orcamento/...` e `aoMudar` recarrega) + filtros locais (`filtro-fonte`, `filtro-rubrica`, `filtro-exercicio`, `orc-ped-filtro-status`).

### 4.13. `public/redes/relatorios/index.html`
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js`, `filtros-globais.js?v=1`, `xlsx.js`, `tabela.js`, `cadastro-campos.js`, `form-cadastro.js`, `relatorios-catalogo.js`, `pedido-itens.js`, `pedido-catalogo.js`, `pedido-dossie.js`, `suporte.js`, `controllers/relatorios.js?v=3`.
- **Endpoints de API consumidos:** Via `db.js`: `relatorios`, `termos`, `documentos`, `reunioes`, `projetos` (**legado JSONB**), `repasses`, `painel` (**legado JSONB** via `carregarDoc`), `pedidos` (**legado JSONB**), e coleções do `CATALOGO`.
- **Cards / KPIs:** `rl-card-marco-alerta` (`rl-marco-titulo`, `rl-marco-data-limite`), `rl-global-pct-badge` (`rl-global-barra`), `rp-kpi-n`, `rp-kpi-valor`, `rp-kpi-aprovados`, `rp-kpi-fila`, `rp-kpi-periodo`.
- **Gráficos / Visualizações:** SVG inline em `relatorios.js` + tabelas `rl-tabela` e `rp-tabela`.
- **Filtros globais:** Integrado a `CGT_FILTROS_GLOBAIS` (`aoMudar`) + filtros locais (`filtro-nivel`, `filtro-situacao`).

### 4.14. `public/redes/estrutura/index.html`
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js?v=3`, `xlsx.js`, `tabela.js`, `cadastro-campos.js`, `listas.js`, `form-cadastro.js?v=7`, `callables.js`, `membros-ui.js?v=6`, `suporte.js`, `controllers/configuracoes.js?v=21`.
- **Endpoints de API consumidos:**
  - `fetch` direto: `GET/POST/DELETE /api/rede/{rede}/tema_ppgs`, `DELETE /api/orcamento/{id}` (**rota inexistente sem `{rede_id}`**), `PUT/DELETE /api/{rede}/diagnostico/{id}` (**legado**), `PUT/DELETE /api/{rede}/temas/{id}` (**legado**), `DELETE /api/{rede}/projetos/{id}` (**legado JSONB**), `PUT/DELETE /api/{rede}/{colecao}/{docId}`.
  - Via `db.js`: `membros`, `temas`, `planos`, `projetos` (**legado JSONB**), `diagnostico`, `orcamento`, `termos`, `reunioes`.
- **Cards / KPIs:** `cf-kpi-ies`, `cf-kpi-temas`, `cf-kpi-orcamento`, `cf-kpi-vigencia`.
- **Gráficos / Visualizações:** SVG inline em `configuracoes.js` + abas (`cf-tabs-nav`, `cf-tab-pane-0..2`) + tabelas de IES, temas, orçamento, termos, reuniões e membros (`cf-membros`).
- **Filtros globais:** Não carrega `filtros-globais.js`.

### 4.15. `public/redes/diagnostico/index.html`
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js`, `suporte.js`, `controllers/diagnostico.js`.
- **Endpoints de API consumidos:** Via `db.js`: `carregar('diagnostico')` (`/api/diagnostico/{rede}`), `carregarDoc('diagnostico_swot', SWOT_DOC)` (`/api/{rede}/diagnostico_swot/{id}` via `colecoes_relacionais.py`).
- **Cards / KPIs:** `kpi-enviados`, `kpi-baseline`, `kpi-atual`, `kpi-evolucao`, `kpi-idh`.
- **Gráficos / Visualizações:** `dg-matriz-tabela` (matriz de indicadores), `dg-ies-grid` (cards por IES), `dg-tabela` / `dg-tabela-body`, `dg-ppg-tabela`, `dg-swot-details` (`dg-swot-body`).
- **Filtros globais:** Não carrega `filtros-globais.js`; filtro por IES na query/cliente.

### 4.16. `public/redes/beneficiarios/index.html`
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js`, `suporte.js`, `controllers/beneficiarios.js`.
- **Endpoints de API consumidos:** Via `db.js`: `carregar('beneficiarios')` (`/api/{rede}/beneficiarios` via `colecoes_relacionais.py`).
- **Cards / KPIs:** `kpi-total`, `kpi-pendencias`, `kpi-bolsistas`, `kpi-ies`, `kpi-diversidade`.
- **Gráficos / Visualizações:** Tabela `bn-tabela` (`bn-tabela-body`).
- **Filtros globais:** Não carrega `filtros-globais.js`; filtros locais no cliente (`filtro-vinculo`, `filtro-ies`, `filtro-bolsa`, `filtro-pendencia`, `filtro-genero`, `filtro-pcd`, `bn-busca`).

### 4.17. `public/redes/capes-pedidos/index.html`
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js`, `listas.js`, `pedido-itens.js`, `pedido-catalogo.js`, `pedido-tabelas.js`, `pedido-novo.js`, `suporte.js`, `controllers/capes-pedidos.js`.
- **Endpoints de API consumidos:** `fetch` direto em `/api/{rede}/pedidos/{id}` (**legado JSONB**), `POST /api/mobilidade/{rede}/missoes` (via `pedido-novo.js`), `POST /api/upload`; via `db.js`: `orcamento`, `projetos` (**legado JSONB**).
- **Cards / KPIs:** `cp-kpis`, `cp-sum-bar`, `cp-total-det`.
- **Gráficos / Visualizações:** Lista/painel `cp-lista`, `cp-painel`.
- **Filtros globais:** Não carrega `filtros-globais.js`; filtros locais (`filtro-status`, `filtro-busca`) no cliente.

### 4.18. `public/redes/comite-gestor/index.html`
- **Scripts carregados:** `i18n.js`, `acessibilidade.js`, `rotas.js`, `callables.js`, `controllers/comite-gestor.js`.
- **Endpoints de API consumidos:** `GET /api/redes/{rede}`, `POST /api/upload`, `POST /api/functions/...` (via `callables.js`).
- **Cards / KPIs / Visualizações:** `cgp-form`, `cgp-globo`, `cgp-instituicoes`, `cgp-logos`.
- **Filtros globais:** Não aplicável (formulário público/externo de indicação).

### 4.19. `public/redes/instrumentos/index.html`
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js`, `xlsx.js`, `tabela.js`, `cadastro-campos.js`, `form-cadastro.js`, `suporte.js`, `controllers/instrumentos.js`.
- **Endpoints de API consumidos:** Via `db.js`: `termos`, `documentos`, `reunioes` (`/api/{rede}/...` via `colecoes_relacionais.py`).
- **Cards / KPIs / Visualizações:** `in-pendencias`, `in-blocos` (tabelas geradas por `tabela.js`).
- **Filtros globais:** Não carrega `filtros-globais.js`.

### 4.20. `public/redes/meus-dados/index.html`
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js`, `suporte.js`, `controllers/meus-dados.js?v=3`.
- **Endpoints de API consumidos:** `GET/PUT /api/membros/{rede}/meus-dados`, `GET /api/rede/{rede}/tema_ppgs`.
- **Cards / KPIs / Visualizações:** Formulário `md-form-dados` (`md-select-ppg`, `md-status`).
- **Filtros globais:** Não aplicável.

### 4.21. `public/redes/plataforma/index.html`
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `inatividade.js`, `callables.js`, `db.js`, `form-cadastro.js`, `controllers/plataforma.js`.
- **Endpoints de API consumidos:** `GET /api/redes/`, `GET /api/auth/me?rede=demo`, `POST /api/auth/login-admin`, `GET/POST/PUT /api/__global__/chamados` (**legado JSONB**).
- **Cards / KPIs / Visualizações:** `pl-login-card`, `pl-conteudo`, lista de redes e chamados.
- **Filtros globais:** Não aplicável (admin global).

### 4.22. `public/redes/cadastro.html`
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js?v=2`, `rotas.js`, `nav.js`, `gate.js`, `inatividade.js`, `db.js?v=2`, `xlsx.js`, `tabela.js?v=9`, `cadastro-campos.js?v=5`, `callables.js`, `listas.js`, `form-cadastro.js?v=6`, `dimensoes-taxonomia.js?v=105`, `pedido-itens.js`, `pedido-catalogo.js`, `pedido-tabelas.js`, `pedido-novo.js?v=2`, `bolsa-novo.js?v=2`, `suporte.js`, `cadastro-page.js?v=6`.
- **Endpoints de API consumidos:** `GET /api/governanca/{rede}/plano`, `GET /api/rede/{rede}/tema_ppgs`, `POST /api/upload`, roteamento dinâmico de `form-cadastro.js` (`resolverEndpointRelacional`), mais `temas` e `planos` via `db.js`.
- **Cards / KPIs / Visualizações:** Formulário dinâmico em `a4-form-host`.
- **Filtros globais:** Não aplicável.

### 4.23. `public/redes/index.html`
- **Scripts carregados:** `theme.js`, `i18n.js`, `aviso-cookies.js`, `acessibilidade.js`, `rotas.js`, `controllers/index.js`, `gate.js`, `inatividade.js`, `callables.js`, `clarity.js`.
- **Endpoints de API consumidos:** `POST /api/auth/login-admin`, `GET /api/auth/minhas-redes`.
- **Cards / KPIs / Visualizações:** `hero` (globo/landing), modais `login-admin-modal` e `lp-modal`.
- **Filtros globais:** Não aplicável.

### 4.24. `public/redes/comunicacao/index.html` e `public/redes/configuracoes/index.html`
- **`public/redes/comunicacao/index.html`:** Apenas `rotas.js` — página de redirecionamento para Governança (D1). *(Nota: `controllers/comunicacao.js` existe no repo, consumindo `comunicacao`, `comunicacao_ppgs`, `diagnostico`, mas esta HTML apenas redireciona).*
- **`public/redes/configuracoes/index.html`:** Sem scripts — página de redirecionamento para `estrutura/`.

---

## 5. Relatório de Inconsistências Encontradas (Smoke Check Automático)

### 5.1. Rotas chamadas pelo frontend que não existem nos routers (`404` potencial)
1. **`public/assets/js/controllers/configuracoes.js` (L1223):** `fetch('/api/orcamento/' + id, { method: 'DELETE' })` — omite `{rede_id}` (o router `orcamento.py` exige `DELETE /api/orcamento/{rede_id}/{orcamento_id}`).

### 5.2. Campos de formulário com tipo incompatível ou ausente no Schema Pydantic (`422` potencial)
1. **`afastamentos` (`cadastro-campos.js` L3356 → `POST /api/mobilidade/{rede}/bolsas` / `BolsaMobilidadeCreate`):**
   - Omite `instituicao_id` e `tipo_fluxo` (obrigatórios no Schema) e envia `ies`, `beneficiario`, `vinculo_tipo`, `destino`, `autorizacao_capes`, `motivo`, `data_solicitacao` (ausentes no Schema/ORM).
2. **`governanca` (`cadastro-campos.js` L4445 → `PUT /api/governanca/{rede}/plano` / `PlanoGovernancaUpdate`):**
   - Todos os 9 campos (`responsabilidades_comite_gestor`, `responsabilidades_comite_administrativo`, `responsabilidades_coordenadores_tema`, `estrategias`, `estrategias_comunicacao_divulgacao`, `controle_monitoramento`, `gestao_riscos_estrategia`, `justificativa_composicao_rede`, `distribuicao_equitativa`) divergem dos nomes do Schema/ORM (`organograma_deliberativo`, `politica_distribuicao_recursos`, `diretrizes_inclusao_assimetrias`, `plano_comunicacao_difusao`, `gestao_riscos_mitigacao`, `contrapartidas_institucionais`).
3. **`diagnostico_mobilidade` (`cadastro-campos.js` L1397 → `DiagnosticoMobilidadeCreate`):**
   - Campo `ano_referencia` tem `tipo="texto"` no formulário vs `int | None` no Schema e `Integer` no ORM.
4. **`dimensoes` (`cadastro-campos.js` L590 → `DimensaoIndicadorCreate`):**
   - Campo `data_inicio` tem `tipo="texto"` no formulário vs `date | None` no Schema/ORM; `ordem` não existe no Schema/ORM.
5. **`diagnostico` (`cadastro-campos.js` L669 → `DiagnosticoIesCreate`):**
   - Campo `data_envio` tem `tipo="texto"` vs `Date` no ORM (e não existe em `DiagnosticoIesCreate`); formulário usa `sigla` em vez de `ies` (obrigatório em `DiagnosticoIesCreate`), além de `ordem`, `ppgs[].*`, `ppgs_temas` ausentes no Schema/ORM.
6. **`relatorios` (`cadastro-campos.js` L3789 → `/api/relatorios/{rede}`):**
   - Formulário envia `status` em minúsculas (`'pendente'`, `'em_analise'`, `'com_pendencia'`) enquanto o ORM `RelatorioPrestacaoContas` possui `CheckConstraint` em MAIÚSCULAS (`'PENDENTE'`, `'EM_PREENCHIMENTO'`, `'CONCLUIDO'`, `'ENVIADO'`, `'APROVADO'`), além de 10 campos divergentes (`tipo` vs `tipo_relatorio`, `prazo` vs `prazo_limite`, `arquivo` vs `arquivo_id`, etc.).
7. **`governanca_ies` (`cadastro-campos.js` L418 → `GovernancaIesCreate`):**
   - Formulário envia `unidade_ri_arquivo`, `centro_linguistico_arquivo`, `recursos_arquivo` (sem sufixo `_id` e ausentes no Schema).
8. **`comunicacao` (`cadastro-campos.js` L2979 → `AcaoComunicacaoCreate`):**
   - Formulário possui `canal`, `ies`, `autor`, `destaque`, `resumo` ausentes no Schema/ORM.
9. **`faps` (`cadastro-campos.js` L4299 → `FapCreate`), `planos` (`cadastro-campos.js` L4554 → `PlanoAcaoCreate`), `contrapartidas` (`cadastro-campos.js` L4199 → `ContrapartidaCreate`), `marcos_governanca` (`cadastro-campos.js` L4955 → `MarcoGovernancaCreate`):**
   - `faps` envia `ies` (Schema espera `ies_beneficiaria`); `planos` envia `tema` (Schema espera `tema_nome`) e `arquivo_id` (ausente em `PlanoAcaoCreate`); `contrapartidas` envia `arquivo` (ORM espera `arquivo_id`/`arquivo_url`); `marcos_governanca` e Schema usam `arquivo_comprobatorio_id`, mas ORM usa `arquivo_comprobatorio_url`.

### 5.3. Telas / Controllers que ainda leem endpoints depreciados ou coleções JSONB legadas (`legacy_genericos.py` / `colecoes_documentos`)
1. **`painel/index.html` (`controllers/painel.js` L1439):** `carregarDoc('painel', 'config')` lê `/api/{rede}/painel/config` (`colecoes_documentos` JSONB) em vez de `/api/configuracoes/{rede}`.
2. **`capes-pedidos/index.html`, `orcamento/index.html`, `relatorios/index.html`, `pedido-novo.js`:** Coleção `pedidos` (`GET/PUT/DELETE /api/{rede}/pedidos/...`) persiste em `colecoes_documentos` JSONB.
3. **`plano-acao/index.html`, `orcamento/index.html`, `relatorios/index.html`, `estrutura/index.html`, `capes-pedidos/index.html`:** Coleção `projetos` (`GET/DELETE /api/{rede}/projetos/...`) persiste em `colecoes_documentos` JSONB (apesar de existir a tabela `projeto` em `app/models/rede.py`).
4. **`plataforma/index.html` (`controllers/plataforma.js` L337, L564):** Coleção `chamados` (`/api/__global__/chamados`) persiste em `colecoes_documentos` JSONB.
5. **`estrutura/index.html` (`controllers/configuracoes.js` L1810, L2014):** `PUT/DELETE /api/{rede}/diagnostico/{id}` e `PUT/DELETE /api/{rede}/temas/{id}` apontam para `legacy_genericos.py` em vez de `/api/diagnostico/{rede}/ies/{ies}` e `/api/planejamento/{rede}/temas/{tema_nome}`.
6. **`dimensoes/cooperacao/index.html` (`controllers/dimensao.js` L2298):** `DELETE /api/{rede}/convenios/{id}` aponta para `legacy_genericos.py` em vez de `/api/cooperacao/{rede}/acordos/{id}`.

### 5.4. Endpoints `GET` de listagem que ainda não filtram por `ies`, `tema_id` e `ano`
1. **`GET /api/governanca/{rede_id}/comites` (`governanca.py`):** Aceita `ies`, `tema_id`, `ano`, mas **aplica apenas `ies`** na query SQL (`tema_id` e `ano` ignorados).
2. **`GET /api/governanca/{rede_id}/marcos` e `GET /api/governanca/marcos` (`governanca.py`):** Aceitam `ies`, `tema_id`, `ano`, mas **aplicam apenas `ano`** (`ies` e `tema_id` ignorados).
3. **`GET /api/planejamento/{rede_id}/temas` (`planejamento.py`):** Aceita `ies`, `tema_id`, `ano`, mas **não aplica `ano`**.
4. **`GET /api/planejamento/{rede_id}/pei` (`planejamento.py`):** Aceita `ies`, `tema_id`, `ano`, mas **não aplica `tema_id`**.
5. **`GET /api/planejamento/{rede_id}/temas/{tema_nome}/ppgs` e `GET /api/rede/{rede_id}/tema_ppgs` (`planejamento.py`):** Aceitam `ies`, `tema_id`, `ano`, mas **não aplicam `ano`**.
6. **`GET /api/diagnostico/{rede_id}` (`diagnostico.py`):** Não aceita nem filtra por `ies`, `tema_id` ou `ano`.
7. **`GET /api/orcamento/{rede_id}/bolsas-cotas` (`orcamento.py`):** Filtra por `ies`, `tema` (não `tema_id`), `ano`.
8. **`GET /api/orcamento/{rede_id}/contrapartidas/resumo-gaia` (`orcamento.py`):** Filtra apenas por `exercicio` (sem `ies`, `tema_id`, `ano`).
9. **`GET /api/indicadores/{rede_id}/assimetrias-regionais` e `/baselines` (`indicadores.py`):** Filtram apenas por `ies`; `GET /api/indicadores/{rede_id}/por-tema` filtra apenas por `tema_id`.
10. **`GET /api/membros/{rede}` (`membros.py`):** Filtra apenas por `ies` (sem `tema_id` e `ano`).
11. **`GET /api/{rede}/{colecao}` (`colecoes_relacionais.py`):** `despesas` não possui coluna `ano` (usa `exercicio`), `reunioes`/`termos`/`repasses`/`beneficiarios` não possuem `tema_id` nem `ano`, `editais_internos` não possui `tema_id` nem `ano`, `diagnostico_swot` não possui nenhum dos três — logo esses filtros são silenciosamente ignorados nessas coleções.
12. **`GET /api/{rede}/{colecao}` (`legacy_genericos.py`):** Não aceita nem filtra por `ies`, `tema_id` ou `ano`.
