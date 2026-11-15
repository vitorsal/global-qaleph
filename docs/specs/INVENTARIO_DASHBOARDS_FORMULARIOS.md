# Relatório Técnico — Arquitetura Atual: CAPES Global / GAIA (Dashboards, Formulários, API e Banco de Dados)

> **Escopo**: Mapeamento completo em modo somente leitura da arquitetura atual do sistema CAPES Global / GAIA (`app/models/`, `app/db/migrations/`, `app/schemas/`, `app/routers/`, `public/`) para revisão de dashboards e formulários.

---

## 1. Banco de Dados (`app/models/`, `app/db/migrations/` e Seeds)

### 1.1 Extensões PostgreSQL (`docker/init-db.sql` e `c0ffee0001ab_initial_schema.py`)
- `uuid-ossp`
- `pgcrypto` (`gen_random_uuid()`)

### 1.2 Tabelas Físicas (35 tabelas na migration `c0ffee0001ab_initial_schema.py`)

> Quando há diferença entre o tipo declarado no Model SQLAlchemy (`SA`) e o DDL da migration (`PG`), ambos são indicados.

#### 1. `redes` *(sem classe SQLAlchemy; gerenciada via SQL direto)*
| Coluna | Tipo (PG) | Restrições / Default |
|---|---|---|
| `id` | `VARCHAR(64)` | `PRIMARY KEY` |
| `nome` | `VARCHAR(255)` | `NOT NULL` |
| `ativa` | `BOOLEAN` | `DEFAULT TRUE` |
| `config` | `JSONB` | `DEFAULT '{}'::jsonb` |
| `criado_em` | `TIMESTAMP WITH TIME ZONE` | `DEFAULT CURRENT_TIMESTAMP` |
| `atualizado_em` | `TIMESTAMP WITH TIME ZONE` | `DEFAULT CURRENT_TIMESTAMP` |

#### 2. `usuarios` — `Usuario` (`app/models/usuario.py`)
| Coluna | Tipo (SA \| PG) | Restrições / Default |
|---|---|---|
| `id` | `UUID` | `PRIMARY KEY`, `default=uuid.uuid4`, `server_default=gen_random_uuid()` |
| `google_id` | `String` \| `VARCHAR(128)` | `nullable=True`, `UNIQUE` (migration) |
| `email` | `String` \| `VARCHAR(255)` | `nullable=False`, `UNIQUE`, `index=True` |
| `nome` | `String` \| `VARCHAR(255)` | `nullable=True` |
| `foto` | `String` \| `VARCHAR(512)` | `nullable=True` |
| `plataforma` | `Boolean` \| `BOOLEAN` | `default=False` |
| `criado_em` | `DateTime` \| `TIMESTAMPTZ` | `default=agora_utc` / `CURRENT_TIMESTAMP` |
| `atualizado_em` | `DateTime` \| `TIMESTAMPTZ` | `default=agora_utc` / `CURRENT_TIMESTAMP` |
- **Índices**: `idx_usuarios_email ON usuarios (LOWER(email))`.

#### 3. `colecoes_documentos` *(sem classe SQLAlchemy; armazém genérico JSONB)*
| Coluna | Tipo (PG) | Restrições / Default |
|---|---|---|
| `rede_id` | `VARCHAR(64)` | `PRIMARY KEY (composta)`, `FK -> redes.id (ON DELETE CASCADE)` |
| `colecao` | `VARCHAR(64)` | `PRIMARY KEY (composta)` |
| `doc_id` | `VARCHAR(128)` | `PRIMARY KEY (composta)` |
| `dados` | `JSONB` | `NOT NULL`, `DEFAULT '{}'::jsonb` |
| `criado_em` | `TIMESTAMPTZ` | `DEFAULT CURRENT_TIMESTAMP` |
| `atualizado_em` | `TIMESTAMPTZ` | `DEFAULT CURRENT_TIMESTAMP` |
- **Índices**: `idx_colecoes_lookup (rede_id, colecao)`, `idx_colecoes_dados_gin USING gin (dados)`.

#### 4. `painel_config` — `PainelConfig` (`app/models/rede.py`)
- `rede_id` (`String | VARCHAR(64)`, PK), `periodo_inicio` (`VARCHAR(32)`), `periodo_fim` (`VARCHAR(32)`), `atualizado_em` (`Date`), `rede_nome` (`VARCHAR(255)`), `tecnico_capes` (`JSONB`), `data_assinatura_termo_outorga` (`Date`), `data_ata_primeira_reuniao` (`Date`).

#### 5. `projeto` — `Projeto` (`app/models/rede.py`)
- `id` (`VARCHAR(128)`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id`), `tema_id` (`VARCHAR(128)`, `NOT NULL`), `titulo` (`VARCHAR(255)`, `NOT NULL`), `descricao` (`TEXT`), `coordenador` (`VARCHAR(255)`), `ies_executora` (`VARCHAR(64)`), `status` (`VARCHAR(32)`, `default='ativo'`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Índices**: `idx_projeto_tema (rede_id, tema_id)`.

#### 6. `tema` — `Tema` (`app/models/rede.py`)
- `nome` (`VARCHAR(255)`, PK composta), `rede_id` (`VARCHAR(64)`, PK composta, `FK -> painel_config.rede_id`), `numero` (`INTEGER`), `coordenador` (`VARCHAR(255)`), `coordenador_id` (`VARCHAR(128)`), `ods` (`INTEGER[]`), `politicas` (`VARCHAR[]`), `coordenadores` (`JSONB`), `grandes_areas` (`VARCHAR[]`), `ies_participantes` (`VARCHAR[]`), `justificativa` (`TEXT`), `objetivos` (`TEXT`), `ppgs` (`JSONB`).
- **Índices**: `idx_tema_rede (rede_id)`.

#### 7. `tema_ppg` — `TemaPpg` (`app/models/rede.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id`), `tema_nome` (`VARCHAR(255)`, `NOT NULL`), `ies` (`VARCHAR(64)`, `NOT NULL`), `codigo_ppg` (`VARCHAR(64)`, `NOT NULL`), `nome_ppg` (`VARCHAR(255)`), `nota` (`INTEGER`, `NOT NULL`), `is_ies_coordenadora` (`BOOLEAN`, `NOT NULL`, `default=False`), `area_avaliacao` (`VARCHAR(255)`), `modalidade` (`VARCHAR(64)`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Índices**: `idx_tema_ppg_tema (rede_id, tema_nome)`, `idx_tema_ppg_ies (rede_id, ies, nota)`.

#### 8. `diagnostico_ies` — `DiagnosticoIes` / alias `InstituicaoRede` (`app/models/rede.py`)
- `ies` (`VARCHAR(64)`, PK composta), `rede_id` (`VARCHAR(64)`, PK composta, `FK -> painel_config.rede_id` na migration), `papel` (`VARCHAR(64)`), `is_coordenadora` (`BOOLEAN`, `NOT NULL`, `default=False`), `possui_centro_idiomas` (`BOOLEAN`, `NOT NULL`, `default=False`), `possui_unidade_relacoes_internacionais` (`BOOLEAN`, `NOT NULL`, `default=False`), `municipio` (`VARCHAR(255)`), `uf` (`VARCHAR(2)`), `status` (`VARCHAR(32)`), `data_envio` (`DATE`), `base` (`INTEGER[]`), `atual` (`INTEGER[]`), `ppgs` (`JSONB`), `infraestrutura` (`JSONB`), `anuencia_proposta` (`JSONB`), `apoio_fap` (`JSONB`), `cnpj` (`VARCHAR(14)`), `contrapartidas` (`JSONB`), `cotutela_dupla_titulacao` (`JSONB`), `curriculo_lingua_estrangeira` (`JSONB`), `dirigente_maximo` (`JSONB`), `endereco_sede` (`VARCHAR(255)`), `governanca_institucional` (`JSONB`), `instrumento_repasse` (`JSONB`), `integracao_sociedade_civil` (`JSONB`), `nao_possui` (`JSONB`), `natureza_juridica` (`VARCHAR(128)`), `nome_completo` (`VARCHAR(255)`), `outras_iniciativas` (`TEXT`), `outras_redes` (`JSONB`), `pdi` (`JSONB`), `periodos_apurados` (`VARCHAR[]`).
- **Índices**: `idx_diagnostico_ies_rede (rede_id)`.

#### 9. `plano_acao` — `PlanoAcao` (`app/models/rede.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id`), `tema_nome` (`VARCHAR(255)`, `NOT NULL`), `ies` (`VARCHAR(64)`), `numero` (`INTEGER`), `titulo` (`VARCHAR(255)`), `descricao` (`TEXT`), `tipo` (`VARCHAR(64)`), `responsavel` (`VARCHAR(255)`), `parceiro` (`VARCHAR(255)`), `status` (`VARCHAR(32)`), `progresso` (`INTEGER`), `data_inicio` (`DATE`), `data_fim` (`DATE`), `prazo` (`DATE`), `orcamento` (`NUMERIC`), `ods` (`INTEGER[]`), `politicas` (`VARCHAR[]`), `reduz_assimetrias` (`BOOLEAN`), `justificativa_nao_execucao` (`TEXT`), `indicadores` (`JSONB`), `justificativa` (`TEXT`), `objetivos` (`TEXT`), `alinhamento_ods` (`JSONB`), `acoes_inclusao` (`TEXT`), `indicadores_metas` (`JSONB`), `estrategias_comunicacao_externa` (`TEXT`), `mecanismos_transferencia_conhecimento` (`TEXT`).
- **Índices**: `idx_plano_acao_rede (rede_id, tema_nome)`.

#### 10. `disciplinas_ioc` — `DisciplinaIoc` (`app/models/curriculo.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id`), `ppg_id` (`VARCHAR(64)`, `NOT NULL`), `nome` (`VARCHAR(255)`, `NOT NULL`), `idioma` (`VARCHAR(64)`, `NOT NULL`), `ano_letivo` (`INTEGER`, `NOT NULL`), `semestre` (`INTEGER`, `NOT NULL`), `matriculados` (`INTEGER`, `NOT NULL`, `default=0`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Constraints**: `semestre IN (1, 2)`, `matriculados >= 0`.
- **Índices**: `idx_disciplinas_ioc_rede_periodo (rede_id, ano_letivo, semestre)`, `idx_disciplinas_ioc_ppg (rede_id, ppg_id)`.

#### 11. `iniciativas_ioc` — `IniciativaIoc` (`app/models/curriculo.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id`), `instituicao_id` (`VARCHAR(64)`, `NOT NULL`), `nome` (`VARCHAR(255)`, `NOT NULL`), `tipo` (`VARCHAR(64)`, `NOT NULL`), `data_inicio` (`DATE`, `NOT NULL`), `docentes` (`INTEGER`, `NOT NULL`, `default=0`), `discentes` (`INTEGER`, `NOT NULL`, `default=0`), `tecnicos` (`INTEGER`, `NOT NULL`, `default=0`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Constraints**: `docentes >= 0 AND discentes >= 0 AND tecnicos >= 0`.
- **Índices**: `idx_iniciativas_ioc_rede_ies (rede_id, instituicao_id)`, `idx_iniciativas_ioc_data (rede_id, data_inicio)`.

#### 12. `eventos_iah` — `EventoIaH` (`app/models/casa.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id`), `instituicao_id` (`VARCHAR(64)`, `NOT NULL`), `titulo` (`VARCHAR(255)`, `NOT NULL`), `tipo_evento` (`VARCHAR(64)`, `NOT NULL`), `data_realizacao` (`DATE`, `NOT NULL`), `descricao` (`TEXT`, `NOT NULL`), `publico_estimado` (`INTEGER`, `NOT NULL`, `default=0`), `publico_internacional` (`INTEGER`, `NOT NULL`, `default=0`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Constraints**: `tipo_evento IN ('seminario', 'congresso', 'conferencia', 'reuniao_rede', 'aula_magna', 'coloquio')`, `publico_estimado >= 0`, `publico_internacional >= 0`.
- **Índices**: `idx_eventos_iah_rede_data (rede_id, data_realizacao)`, `idx_eventos_iah_tipo (rede_id, tipo_evento)`.

#### 13. `presencas_estrangeiros` — `PresencaEstrangeiro` (`app/models/casa.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id`), `instituicao_id` (`VARCHAR(64)`, `NOT NULL`), `identificador` (`VARCHAR(128)`), `nome` (`VARCHAR(255)`, `NOT NULL`), `categoria` (`VARCHAR(64)`, `NOT NULL`), `pais_origem` (`VARCHAR(128)`, `NOT NULL`), `tipo_vinculo` (`VARCHAR(64)`, `NOT NULL`), `is_mobilidade_formal` (`BOOLEAN`, `NOT NULL`, `default=False`), `data_inicio` (`DATE`, `NOT NULL`), `data_fim` (`DATE`), `observacao` (`TEXT`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Constraints**: `categoria IN ('docente', 'pesquisador', 'tecnico', 'pos_graduando')`.
- **Índices**: `idx_presencas_estrangeiros_rede (rede_id, is_mobilidade_formal)`, `idx_presencas_estrangeiros_data (rede_id, data_inicio)`.

#### 14. `diagnostico_mobilidade` — `DiagnosticoMobilidade` (`app/models/mobilidade.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id`), `instituicao_id` (`VARCHAR(64)`, `NOT NULL`), `continente` (`VARCHAR(32)`, `NOT NULL`), `tipo_fluxo` (`VARCHAR(8)`, `NOT NULL`), `modalidade` (`VARCHAR(128)`, `NOT NULL`), `qtd_bolsas` (`INTEGER`, `NOT NULL`, `default=0`), `ano_referencia` (`INTEGER`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Constraints**: `continente IN ('AMERICA_NORTE', 'AMERICA_SUL', 'EUROPA', 'ASIA', 'AFRICA', 'OCEANIA')`, `tipo_fluxo IN ('IN', 'OUT')`, `qtd_bolsas >= 0`.
- **Índices**: `idx_diag_mob_rede_inst (rede_id, instituicao_id)`, `idx_diag_mob_fluxo (rede_id, tipo_fluxo, continente)`.

#### 15. `bolsas_mobilidade` — `BolsaMobilidade` / alias `Bolsa` (`app/models/mobilidade.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id`), `instituicao_id` (`VARCHAR(64)`, `NOT NULL`), `beneficiario_id` (`VARCHAR(128)`), `beneficiario_nome` (`VARCHAR(255)`), `modalidade` (`VARCHAR(64)`, `NOT NULL`), `duracao_meses` (`NUMERIC(4,1)`), `duracao_dias` (`INTEGER`), `tipo_fluxo` (`VARCHAR(8)`, `NOT NULL`), `pais_destino` (`VARCHAR(128)`), `data_inicio` (`DATE`), `data_fim` (`DATE`), `status` (`VARCHAR(32)`, `default='planejada'`), `valor_mensal` (`NUMERIC(12,2)`), `tema_id` (`VARCHAR(128)`), `projeto_id` (`VARCHAR(128)`), `origem_registro` (`VARCHAR(32)`, `NOT NULL`, `default='MANUAL_EXTERNO'`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Constraints**: `tipo_fluxo IN ('IN', 'OUT')`, `origem_registro IN ('SISTEMA_PEDIDOS', 'MANUAL_EXTERNO')`.
- **Índices**: `idx_bolsas_mob_rede (rede_id, modalidade)`, `idx_bolsas_mob_tema (rede_id, tema_id)`.

#### 16. `missoes_trabalho` — `MissaoTrabalho` / alias `Missao` (`app/models/mobilidade.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id`), `titulo` (`VARCHAR(255)`, `NOT NULL`), `descricao` (`TEXT`), `membro_nome` (`VARCHAR(255)`), `pais_destino` (`VARCHAR(128)`, `NOT NULL`), `duracao_dias` (`INTEGER`, `NOT NULL`), `auxilio_deslocamento` (`BOOLEAN`, `NOT NULL`, `default=False`), `seguro_viagem` (`BOOLEAN`, `NOT NULL`, `default=False`), `instituicao_id` (`VARCHAR(64)`), `tema_id` (`VARCHAR(128)`), `projeto_id` (`VARCHAR(128)`), `data_inicio` (`DATE`), `data_fim` (`DATE`), `valor_total` (`NUMERIC(12,2)`), `origem_registro` (`VARCHAR(32)`, `NOT NULL`, `default='MANUAL_EXTERNO'`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Constraints**: `duracao_dias >= 7 AND duracao_dias <= 20`, `origem_registro IN ('SISTEMA_PEDIDOS', 'MANUAL_EXTERNO')`, exatamente 1 entre `(instituicao_id, tema_id, projeto_id)` `NOT NULL`.
- **Índices**: `idx_missoes_rede (rede_id, pais_destino)`, `idx_missoes_nivel (rede_id, instituicao_id, tema_id, projeto_id)`.

#### 17. `acordos_cooperacao` — `AcordoCooperacao` / alias `Parceria` (`app/models/cooperacao.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id ON DELETE CASCADE`), `instituicao_id` (`VARCHAR(64)`, `NOT NULL`), `nome_parceiro` (`VARCHAR(255)`, `NOT NULL`), `pais` (`VARCHAR(128)`, `NOT NULL`), `regiao_geografica` (`VARCHAR(64)`, `NOT NULL`), `tipo_parceria` (`VARCHAR(64)`, `NOT NULL`), `tema_id` (`VARCHAR(128)`), `data_inicio` (`DATE`), `data_fim` (`DATE`), `status` (`VARCHAR(32)`, `NOT NULL`, `default='ativo'`), `descricao` (`TEXT`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Constraints**: `regiao_geografica IN ('AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA', 'BRICS')`, `tipo_parceria IN ('ACADEMICA_CIENTIFICA', 'MULTISSETORIAL_INOVACAO')`.
- **Índices**: `idx_acordos_cooperacao_rede (rede_id, instituicao_id)`, `idx_acordos_cooperacao_tema (rede_id, tema_id)`.

#### 18. `projetos_cooperacao_academica` — `ProjetoCooperacaoAcademica` / alias `ProjetoCooperacao` (`app/models/cooperacao.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id`), `instituicao_id` (`VARCHAR(64)`, `NOT NULL`), `ppg_id` (`VARCHAR(64)`), `nome_projeto` (`VARCHAR(255)`, `NOT NULL`), `fomento` (`VARCHAR(64)`, `NOT NULL`), `ies_estrangeira_parceira` (`VARCHAR(255)`, `NOT NULL`), `pais_parceiro` (`VARCHAR(128)`), `data_inicio` (`DATE`), `data_assinatura` (`DATE`), `data_fim` (`DATE`), `descricao` (`TEXT`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Constraints**: `fomento IN ('nacional', 'internacional', 'ambos')`, `data_inicio IS NOT NULL OR data_assinatura IS NOT NULL`.
- **Índices**: `idx_projetos_coop_rede (rede_id, instituicao_id)`, `idx_projetos_coop_fomento (rede_id, fomento)`.

#### 19. `cotutelas_dupla_titulacao` — `CotutelaDuplaTitulacao` / alias `Cotutela` (`app/models/cooperacao.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id ON DELETE CASCADE`), `ppg_id` (`VARCHAR(64)`, `NOT NULL`), `instituicao_id` (`VARCHAR(64)`), `tipo_titulacao` (`VARCHAR(32)`, `NOT NULL`), `ies_estrangeira` (`VARCHAR(255)`, `NOT NULL`), `qtd_alunos_beneficiados` (`INTEGER`, `NOT NULL`, `default=0`), `ano_referencia` (`INTEGER`), `descricao` (`TEXT`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Constraints**: `tipo_titulacao IN ('COTUTELA', 'DUPLA_TITULACAO')`, `qtd_alunos_beneficiados >= 0`.
- **Índices**: `idx_cotutelas_rede (rede_id, ppg_id)`.

#### 20. `producoes_destaque` — `ProducaoDestaque` (`app/models/cooperacao.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id ON DELETE CASCADE`), `tema_id` (`VARCHAR(128)`, `NOT NULL`), `instituicao_id` (`VARCHAR(64)`), `titulo` (`VARCHAR(500)`, `NOT NULL`), `tipo_producao` (`VARCHAR(64)`, `NOT NULL`), `ano` (`INTEGER`), `doi` (`VARCHAR(255)`), `veiculo` (`VARCHAR(255)`), `autores` (`TEXT`), `is_impacto_nao_academico` (`BOOLEAN`, `NOT NULL`, `default=False`), `detalhes_impacto` (`TEXT`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Índices**: `idx_producoes_destaque_rede (rede_id, tema_id)`.

#### 21. `parceiros_nao_academicos` — `ParceiroNaoAcademico` / alias `ParceriaNaoAcademica` (`app/models/impacto.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id ON DELETE CASCADE`), `instituicao_id` (`VARCHAR(64)`, `NOT NULL`), `tema_id` (`VARCHAR(128)`, `NOT NULL`), `nome_entidade` (`VARCHAR(255)`, `NOT NULL`), `tipo_entidade` (`VARCHAR(64)`, `NOT NULL`), `justificativa` (`TEXT`, `NOT NULL`), `data_inicio` (`DATE`), `data_fim` (`DATE`), `status` (`VARCHAR(32)`, `NOT NULL`, `default='ativo'`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Constraints**: `tipo_entidade IN ('EMPRESA', 'GOVERNO', 'TERCEIRO_SETOR', 'SOCIEDADE_CIVIL', 'POLO_INOVACAO')`.
- **Índices**: `idx_parceiros_nao_acad_rede (rede_id, instituicao_id)`, `idx_parceiros_nao_acad_tema (rede_id, tema_id)`.

#### 22. `producoes_impacto_sociedade` — `ProducaoImpactoSociedade` / alias `ProducaoImpacto` (`app/models/impacto.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id ON DELETE CASCADE`), `instituicao_id` (`VARCHAR(64)`, `NOT NULL`), `tema_id` (`VARCHAR(128)`), `parceiro_id` (`UUID`, `FK -> parceiros_nao_academicos.id ON DELETE SET NULL`), `nome_parceiro` (`VARCHAR(255)`), `parceiro_envolvido` (`VARCHAR(255)`), `titulo` (`VARCHAR(500)`), `titulo_producao` (`VARCHAR(500)`), `tipo_producao` (`VARCHAR(64)`, `default='tecnica'`), `impacto_gerado` (`TEXT`), `descricao_impacto` (`TEXT`), `ano` (`INTEGER`), `autores` (`TEXT`), `detalhes` (`TEXT`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Índices**: `idx_prod_impacto_rede_ies (rede_id, instituicao_id)`, `idx_prod_impacto_tema (rede_id, tema_id)`.

#### 23. `producoes_intelectuais` — `ProducaoIntelectual` / alias `ProducaoCientifica` (`app/models/producao.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id ON DELETE CASCADE`), `instituicao_id` (`VARCHAR(64)`, `NOT NULL`), `tema_id` (`VARCHAR(128)`, `NOT NULL`), `fase_projeto` (`VARCHAR(32)`, `NOT NULL`, `default='EXECUCAO_VIGENCIA'`), `categoria` (`VARCHAR(32)`, `NOT NULL`, `default='CIENTIFICA'`), `subtipo` (`VARCHAR(64)`), `titulo` (`VARCHAR(500)`, `NOT NULL`), `is_destaque_impacto` (`BOOLEAN`, `NOT NULL`, `default=False`), `descricao` (`TEXT`), `resultados_obtidos_esperados` (`TEXT`), `impactos_obtidos_esperados` (`TEXT`), `agencias_fomentadoras` (`VARCHAR(255)`), `possui_credito_capes` (`BOOLEAN`, `NOT NULL`, `default=False`), `registrado_lattes_inpi` (`BOOLEAN`, `NOT NULL`, `default=False`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Constraints**: `fase_projeto IN ('DIAGNOSTICO_2017_2024', 'EXECUCAO_VIGENCIA')`, `categoria IN ('CIENTIFICA', 'TECNOLOGICA', 'IMPACTO_SOCIEDADE', 'DIVULGACAO')`.
- **Índices**: `idx_prod_intelectuais_rede`, `idx_prod_intelectuais_tema`, `idx_prod_intelectuais_fase`, `idx_prod_intelectuais_categoria`.

#### 24. `comites` — `ComiteRede` / alias `Comite` (`app/models/governanca.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id ON DELETE CASCADE`), `tipo_comite` (`VARCHAR(32)`, `NOT NULL`), `descricao` (`TEXT`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Constraints**: `tipo_comite IN ('GESTOR', 'ADMINISTRATIVO')`.
- **Relacionamento SQLAlchemy**: `membros = relationship("MembroComite", back_populates="comite", cascade="all, delete-orphan")`.
- **Índices**: `idx_comites_rede (rede_id)`.

#### 25. `membros_comite` — `MembroComite` (`app/models/governanca.py`)
- `id` (`UUID`, PK), `comite_id` (`UUID`, `NOT NULL`, `FK -> comites.id ON DELETE CASCADE`), `instituicao_id` (`VARCHAR(64)`, `NOT NULL`), `nome_representante` (`VARCHAR(255)`, `NOT NULL`), `cargo_institucional` (`VARCHAR(255)`), `papel_comite` (`VARCHAR(32)`, `NOT NULL`), `email` (`VARCHAR(255)`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Constraints**: `papel_comite IN ('PRESIDENTE', 'MEMBRO_PRO_REITORIA', 'MEMBRO_RI', 'MEMBRO_EXTERNO')`.
- **Índices**: `idx_membros_comite_comite (comite_id)`, `idx_membros_comite_ies (instituicao_id)`.

#### 26. `plano_governanca` — `PlanoGovernanca` (`app/models/governanca.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `UNIQUE`, `FK -> painel_config.rede_id ON DELETE CASCADE`), `organograma_deliberativo` (`TEXT`), `politica_distribuicao_recursos` (`TEXT`), `diretrizes_inclusao_assimetrias` (`TEXT`), `plano_comunicacao_difusao` (`TEXT`), `gestao_riscos_mitigacao` (`TEXT`), `contrapartidas_institucionais` (`TEXT`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Índices**: `idx_plano_governanca_rede (rede_id)`.

#### 27. `marcos_governanca` — `MarcoGovernanca` / alias `Marco` (`app/models/governanca.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id ON DELETE CASCADE`), `tipo_marco` (`VARCHAR(64)`, `NOT NULL`), `data_limite_capes` (`DATE`, `NOT NULL`), `data_entrega_efetiva` (`DATE`), `status_entrega` (`VARCHAR(32)`, `NOT NULL`, `default='PENDENTE'`), `percentual_cumprimento_metas` (`Float | NUMERIC(5,2)`), `arquivo_comprobatorio_url` (`VARCHAR(500)`), `observacoes` (`TEXT`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Constraints**: `tipo_marco IN ('ATA_INICIAL_60_DIAS', 'RELATORIO_ANO_1', 'AVALIACAO_INTERMEDIARIA_ANO_2', 'RELATORIO_ANO_3', 'AVALIACAO_FINAL_ANO_5', 'INDICADORES_EVOLUCAO')`, `status_entrega IN ('PENDENTE', 'ENTREGUE', 'APROVADA_CAPES', 'REJEITADA')`.
- **Índices**: `idx_marcos_governanca_rede (rede_id)`, `idx_marcos_governanca_tipo (rede_id, tipo_marco)`.

#### 28. `acoes_comunicacao` — `AcaoComunicacao` / alias `Comunicacao` (`app/models/governanca.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id ON DELETE CASCADE`), `data_publicacao` (`DATE`, `NOT NULL`), `tipo_midia` (`VARCHAR(32)`, `NOT NULL`), `idioma` (`VARCHAR(32)`, `NOT NULL`), `titulo_acao` (`VARCHAR(500)`, `NOT NULL`), `url_comprovacao` (`VARCHAR(500)`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Constraints**: `tipo_midia IN ('SITE_INSTITUCIONAL', 'REDE_SOCIAL', 'IMPRENSA', 'EVENTO', 'OUTRO')`, `idioma IN ('PORTUGUES', 'INGLES', 'ESPANHOL', 'OUTRO')`.
- **Índices**: `idx_acoes_comunicacao_rede (rede_id)`, `idx_acoes_comunicacao_data (rede_id, data_publicacao DESC)`.

#### 29. `relatorios_prestacao_contas` — `RelatorioPrestacaoContas` / alias `Relatorio` (`app/models/relatorios.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id ON DELETE CASCADE`), `tipo_relatorio` (`VARCHAR(64)`, `NOT NULL`), `ano_referencia` (`INTEGER`), `titulo` (`VARCHAR(255)`), `prazo_limite` (`DATE`), `status` (`VARCHAR(32)`, `NOT NULL`, `default='PENDENTE'`), `conteudo` (`JSONB`, `NOT NULL`, `default='{}'::jsonb`), `percentual_completude` (`Float | NUMERIC(5,2)`, `NOT NULL`, `default=0.0`), `campos_preenchidos` (`INTEGER`, `NOT NULL`, `default=0`), `campos_totais` (`INTEGER`, `NOT NULL`, `default=0`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
- **Constraints**: `tipo_relatorio IN ('PRESTACAO_CONTAS_FINANCEIRA', 'RELATORIO_ANUAL_MONITORAMENTO', 'AVALIACAO_INTERMEDIARIA', 'AVALIACAO_FINAL', 'INDICADORES_EVOLUCAO')`, `status IN ('PENDENTE', 'EM_PREENCHIMENTO', 'CONCLUIDO', 'ENVIADO', 'APROVADO')`.
- **Índices**: `idx_relatorios_rede_tipo (rede_id, tipo_relatorio)`, `idx_relatorios_rede_ano (rede_id, ano_referencia)`.

#### 30. `arquivos` — `Arquivo` (`app/models/arquivo.py`)
- `id` (`UUID`, PK), `nome_original` (`VARCHAR(500)`, `NOT NULL`), `caminho_relativo` (`VARCHAR(500)`, `NOT NULL`, `UNIQUE`), `mime_type` (`VARCHAR(255)`, `NOT NULL`, `default='application/octet-stream'`), `tamanho_bytes` (`BigInteger | BIGINT`, `NOT NULL`), `data_upload` (`TIMESTAMPTZ`, `NOT NULL`).
- **Índices**: `idx_arquivos_data_upload (data_upload)`.

#### 31. `governanca_ies` — `GovernancaIes` (`app/models/governanca.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id`), `ies` (`VARCHAR(64)`, `NOT NULL`), `ano` (`INTEGER`), `pei_publicado` (`VARCHAR(32)`), `pei_arquivo` (`VARCHAR(500)`), `unidade_ri` (`VARCHAR(32)`), `centro_linguistico` (`VARCHAR(32)`), `recursos` (`VARCHAR[]`), `recursos_descricao` (`TEXT`), `sem_recursos` (`BOOLEAN`), `ppgs_nota_5` (`INTEGER`), `ppgs_nota_6` (`INTEGER`), `ppgs_nota_7` (`INTEGER`), `observacoes` (`TEXT`), `semeado_de` (`VARCHAR(64)`).
- **Índices**: `idx_governanca_ies_rede (rede_id, ies)`.

#### 32. `plano_acao_pei` — `PlanoAcaoPei` (`app/models/governanca.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id`), `ies` (`VARCHAR(64)`, `NOT NULL`), `papel` (`VARCHAR(64)`), `status` (`VARCHAR(32)`), `data_envio` (`DATE`), `arquivo` (`VARCHAR(500)`), `tamanho` (`VARCHAR(64)`), `alinhamento_pdi` (`JSONB`), `anuencia` (`JSONB`), `pdi_referencia` (`JSONB`).
- **Índices**: `idx_plano_acao_pei_rede (rede_id, ies)`.

#### 33. `dimensao_indicador` — `DimensaoIndicador` (`app/models/indicadores.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id`), `dim` (`INTEGER`), `nome` (`VARCHAR(255)`), `valor` (`NUMERIC`), `meta` (`NUMERIC`), `label` (`VARCHAR(255)`), `ies` (`VARCHAR(64)`), `ppg` (`VARCHAR(64)`), `data_inicio` (`DATE`), `atualizado_em` (`DATE`), `atualizado_por` (`VARCHAR(255)`), `fonte_auto` (`VARCHAR(255)`), `tipo` (`VARCHAR(64)`), `unidade` (`VARCHAR(64)`), `proxima` (`DATE`), `observacao` (`TEXT`), `periodo_referencia` (`VARCHAR(64)`).
- **Índices**: `idx_dimensao_indicador_rede (rede_id, dim)`.

#### 34. `dimensao_baseline` — `DimensaoBaseline` (`app/models/indicadores.py`)
- `id` (`UUID`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id`), `ies` (`VARCHAR(64)`, `NOT NULL`), `label` (`VARCHAR(255)`), `vals` (`INTEGER[]`), `ordem` (`INTEGER`).
- **Índices**: `idx_dimensao_baseline_rede (rede_id, ies)`.

#### 35. `orcamento` — `Orcamento` (`app/models/orcamento.py`)
- `id` (`VARCHAR(128)`, PK), `rede_id` (`VARCHAR(64)`, `NOT NULL`, `FK -> painel_config.rede_id`), `escopo` (`VARCHAR(64)`), `nome` (`VARCHAR(255)`), `coordenador` (`VARCHAR(255)`), `papel` (`VARCHAR(64)`), `aprovado` (`NUMERIC`), `executado` (`NUMERIC`), `exercicio` (`INTEGER`), `ano_exercicio` (`INTEGER`), `fonte` (`VARCHAR(64)`), `fonte_nome` (`VARCHAR(255)`), `instrumento_repasse` (`VARCHAR(255)`), `missao_parametros` (`JSONB`), `natureza_despesa` (`VARCHAR(64)`), `nivel` (`VARCHAR(64)`), `instituicao_id` (`VARCHAR(64)`), `tema_id` (`VARCHAR(128)`), `projeto_id` (`VARCHAR(128)`, `FK -> projeto.id ON DELETE SET NULL`), `rubrica` (`VARCHAR(64)`), `solicitado` (`NUMERIC`), `valor_empenhado` (`NUMERIC`), `tema` (`VARCHAR(255)`), `ies` (`VARCHAR(64)`).
- **Constraints**: `ck_orcamento_recurso_nivel_exclusivo` — exatamente 1 entre `(instituicao_id, tema_id, projeto_id)` `NOT NULL`.
- **Índices**: `idx_orcamento_rede (rede_id)`.

### 1.3 Views PostgreSQL
- `view_membros_usuarios` (migration `c0ffee0001ab`): `LEFT JOIN` entre `usuarios`, `colecoes_documentos` (`colecao = 'membros'`) e `redes`.
- Views de compatibilidade/alias (`SELECT * FROM <tabela>`): `instituicoes_rede` → `diagnostico_ies`; `planos_acao` → `plano_acao` (criada em `app/main.py`); `projetos_cooperacao` → `projetos_cooperacao_academica`; `bolsas` → `bolsas_mobilidade`; `missoes` → `missoes_trabalho`; `parcerias` → `acordos_cooperacao`; `cotutelas` → `cotutelas_dupla_titulacao`; `setor_nao_academico` → `parceiros_nao_academicos`; `producao_cientifica` → `producoes_intelectuais`.

### 1.4 Estruturas de Campos `JSONB`
- `redes.config`: `{ sigla, descricao, ies_coordenadora, contrato_fim, vigencia, plano, modulos }`.
- `colecoes_documentos.dados`: documentos dinâmicos por `colecao` (ex.: `membros`, `pedidos`, `swot` `{ forcas, fraquezas, oportunidades, ameacas }`, notificações, chamados).
- `painel_config.tecnico_capes`: dados do técnico CAPES vinculado (`dict`).
- `diagnostico_ies.*` (`ppgs`, `infraestrutura`, `anuencia_proposta`, `apoio_fap`, `contrapartidas`, `cotutela_dupla_titulacao`, `curriculo_lingua_estrangeira`, `dirigente_maximo`, `governanca_institucional`, `instrumento_repasse`, `integracao_sociedade_civil`, `nao_possui`, `outras_redes`, `pdi`): `dict[str, Any] | None`.
- `tema.coordenadores` / `tema.ppgs`: `list[dict[str, Any]] | None`.
- `plano_acao.indicadores` / `plano_acao.indicadores_metas`: `list[dict[str, Any]] | None`; `plano_acao.alinhamento_ods`: `list[int] | None`.
- `plano_acao_pei` (`alinhamento_pdi`, `anuencia`, `pdi_referencia`): objetos estruturados do PEI/PDI e anuência por IES.
- `orcamento.missao_parametros`: parâmetros de missões (diárias, destino — `dict`).
- `relatorios_prestacao_contas.conteudo`:
  - `PRESTACAO_CONTAS_FINANCEIRA`: `{ custeio_institucional: { comprovantes_ted, execucao_orcamentaria, notas_fiscais, recibos_eventos }, custeio_temas_projetos_auxpe: { extratos_bancarios, recibos_missoes, nfs_consumo }, bolsas_mobilidade: { relatorios_frequencia, atividades_individuais, comprovantes_embarque_homologados } }`
  - `RELATORIO_ANUAL_MONITORAMENTO`: `{ andamento_fisico_academico, missoes_eventos_realizados, demonstrativo_financeiro_sintetico, atualizacao_producao_intelectual }`
  - `AVALIACAO_INTERMEDIARIA`: `{ relatorio_consolidado_anos_1_2, matriz_metas, relatorio_reducao_assimetrias, parecer_governanca }`
  - `AVALIACAO_FINAL`: `{ relatorio_final_consolidado, balanco_final_metas, destaques_impacto_produtos, relatorio_sustentabilidade }`
  - `INDICADORES_EVOLUCAO`: `{ disciplinas_lingua_estrangeira, eventos_iah, mobilidades_continente, novos_acordos_cooperacao, projetos_inovacao_sociedade }`

### 1.5 Seeds e Tabelas Auxiliares/Domínio
- Não há tabelas de domínio/lookup separadas no PostgreSQL; domínios são validados via `CHECK` constraints, Enums Pydantic e arquivos JSON em `public/assets/dados/`.
- `colecoes_documentos` funciona como tabela auxiliar JSONB multi-tenant para coleções não relacionais.
- **`app/main.py` (`lifespan`, linhas 120–137)** realiza o seed inicial idempotente:
  1. Insere a rede `'demo'` (`'Rede Piloto'`) em `redes` (`ON CONFLICT DO NOTHING`).
  2. Insere `'demo'` em `painel_config` e sincroniza todas as redes de `redes` em `painel_config`.
- `docker/init-db.sql` e `c0ffee0001ab_initial_schema.py` não possuem `INSERT`s de seed.

---

## 2. Inventário Completo de Formulários, Campos e Opções

### 2.1 Schemas Pydantic de Entrada e Enums (`app/schemas/`)

- **`auth.py` / `routers/auth.py`**: `GoogleAuthPayload` (`credential*`, `rede`), `LoginAdminPayload` (`usuario*`, `senha*`, `rede`), `HashCpfPayload` (`cpf*`).
- **`configuracao.py`**: `PainelConfigUpdate` (`rede_nome`, `periodo_inicio`, `periodo_fim`, `tecnico_capes`, `data_assinatura_termo_outorga`, `data_ata_primeira_reuniao` — todos opcionais).
- **`casa.py`**:
  - `EventoIaHCreate` (`instituicao_id*`, `titulo*`, `tipo_evento*` ∈ `{seminario, congresso, conferencia, reuniao_rede, aula_magna, coloquio}`, `data_realizacao*`, `descricao*`, `publico_estimado=0`, `publico_internacional=0`).
  - `PresencaEstrangeiroCreate` (`instituicao_id*`, `identificador`, `nome*`, `categoria*` ∈ `{docente, pesquisador, tecnico, pos_graduando}`, `pais_origem*`, `tipo_vinculo*`, `is_mobilidade_formal=False`, `data_inicio*`, `data_fim`, `observacao`).
  - `ProjetoCooperacaoAcademicaCreate` (`instituicao_id*`, `ppg_id`, `nome_projeto*`, `fomento*` ∈ `{nacional, internacional, ambos}`, `ies_estrangeira_parceira*`, `pais_parceiro`, `data_inicio`, `data_assinatura`, `data_fim`, `descricao`; exige `data_inicio` ou `data_assinatura`).
- **`cooperacao.py`**:
  - Enums: `RegiaoGeograficaEnum` (`AFRICA`, `AMERICA_NORTE`, `AMERICA_LATINA_CARIBE`, `ASIA`, `EUROPA`, `OCEANIA`, `BRICS`); `TipoParceriaEnum` (`ACADEMICA_CIENTIFICA`, `MULTISSETORIAL_INOVACAO`); `TipoTitulacaoEnum` (`COTUTELA`, `DUPLA_TITULACAO`).
  - `AcordoCooperacaoCreate` (`instituicao_id*`, `nome_parceiro*`, `pais*`, `regiao_geografica*`, `tipo_parceria*`, `tema_id`, `data_inicio`, `data_fim`, `status='ativo'`, `descricao`).
  - `CotutelaDuplaTitulacaoCreate` (`ppg_id*`, `tipo_titulacao*`, `ies_estrangeira*`, `qtd_alunos_beneficiados=0`, `ano_referencia`, `instituicao_id`, `descricao`).
  - `ProducaoDestaqueCreate` (`tema_id*`, `titulo*`, `tipo_producao='artigo'`, `instituicao_id`, `ano`, `doi`, `veiculo`, `autores`, `is_impacto_nao_academico=False`, `detalhes_impacto`).
  - `ConvenioCooperacaoLegacyCreate` (`instituicao_id*`, `nome_parceiro*`, `pais*`, `tipo_parceria*`, `inicio*`, `numero_processo`, `tema_id`, `fim`, `descricao`).
- **`curriculo.py`**:
  - `DisciplinaIocCreate` (`ppg_id*`, `nome*`, `idioma*`, `ano_letivo*` 2000..2100, `semestre*` 1..2, `matriculados*` >=0).
  - `IniciativaIocCreate` (`instituicao_id*`, `nome*`, `tipo*` ∈ `{diversificacao_curricular, capacitacao_linguistica}`, `data_inicio*`, `docentes=0`, `discentes=0`, `tecnicos=0`).
- **`diagnostico.py`**:
  - `DiagnosticoIesCreate` (`ies*`, `papel`, `is_coordenadora=False`, `possui_centro_idiomas=False`, `possui_unidade_relacoes_internacionais=False`, `municipio`, `uf`, `status`, `base`, `atual`, `ppgs`, `infraestrutura`, `anuencia_proposta`, `apoio_fap`, `cnpj`, `contrapartidas`, `cotutela_dupla_titulacao`, `curriculo_lingua_estrangeira`, `dirigente_maximo`, `endereco_sede`, `governanca_institucional`, `instrumento_repasse`, `integracao_sociedade_civil`, `nao_possui`, `natureza_juridica`, `nome_completo`, `outras_iniciativas`, `outras_redes`, `pdi`, `periodos_apurados`).
  - `GovernancaIesCreate` (`ies*`, `ano*` >=2000, `semeado_de`, `pei_publicado`, `pei_arquivo_id`/`pei_arquivo`, `unidade_ri`, `centro_linguistico`, `recursos`, `recursos_descricao`, `sem_recursos=False`, `ppgs_nota_5/6/7=0`, `observacoes`).
  - `SemearGovernancaPayload` (`ano_origem*`, `ano_destino*`, `ies_lista`), `SwotPayload` (`rede*`, `dados*`).
- **`governanca.py`**:
  - Enums: `TipoComiteEnum` (`GESTOR`, `ADMINISTRATIVO`), `PapelComiteEnum` (`PRESIDENTE`, `MEMBRO_PRO_REITORIA`, `MEMBRO_RI`, `MEMBRO_EXTERNO`), `TipoMarcoEnum` (`ATA_INICIAL_60_DIAS`, `RELATORIO_ANO_1`, `AVALIACAO_INTERMEDIARIA_ANO_2`, `RELATORIO_ANO_3`, `AVALIACAO_FINAL_ANO_5`, `INDICADORES_EVOLUCAO`), `StatusEntregaEnum` (`PENDENTE`, `ENTREGUE`, `APROVADA_CAPES`, `REJEITADA`), `TipoMidiaComunicacaoEnum` (`SITE_INSTITUCIONAL`, `REDE_SOCIAL`, `IMPRENSA`, `EVENTO`, `OUTRO`), `IdiomaComunicacaoEnum` (`PORTUGUES`, `INGLES`, `ESPANHOL`, `OUTRO`).
  - Schemas: `ComiteCreate`, `MembroComiteCreate`, `PlanoGovernancaUpdate`, `MarcoGovernancaCreate`, `MarcoGovernancaUpdate`, `AcaoComunicacaoCreate`, e legados `PlanoGovernancaRedeCreate`, `RiscoInstitucionalCreate`, `AcaoComunicacaoLegacyCreate`.
- **`impacto.py`**:
  - Enum: `TipoEntidadeNaoAcademicaEnum` (`EMPRESA`, `GOVERNO`, `TERCEIRO_SETOR`, `SOCIEDADE_CIVIL`, `POLO_INOVACAO`).
  - `ParceiroNaoAcademicoCreate` (`instituicao_id*`, `tema_id*`, `nome_entidade*`, `tipo_entidade*`, `justificativa*`, `data_inicio`, `data_fim`, `status='ativo'`), `ProducaoImpactoSociedadeCreate`.
- **`indicadores.py`**: `DimensaoIndicadorCreate` (`dim*`, `nome*`, ...), `DimensaoBaselineCreate` (`ies*`, ...), `DefinirMetaPayload` (`meta*` 0..1e9, `justificativa*` min 10).
- **`membros.py`**: `PAPEIS_VALIDOS = [comite_administrativo, comite_gestor, coord_tema, coord_projeto, representante_ppg, tecnico, leitor]`. Payloads: `CadastrarMembroPayload`, `AlterarMembroPayload`, `DesativarMembroPayload`, `ReenviarConvitePayload`, `SolicitarComiteGestorPayload`, `DescartarSolicitacaoPayload`, `HashCpfPayload`, `MeusDadosPayload`.
- **`mobilidade.py`**:
  - `CONTINENTES_VALIDOS = {AMERICA_NORTE, AMERICA_SUL, EUROPA, ASIA, AFRICA, OCEANIA}`, `origem_registro ∈ {SISTEMA_PEDIDOS, MANUAL_EXTERNO}`.
  - `DiagnosticoMobilidadeCreate`, `BolsaMobilidadeCreate` (valida duração por modalidade: 4–9m Sanduíche; 2–10m PV OUT; 0.5–3m / 15–90d Capacitação; <=12m PV IN; >=6m Jovem Talento/Pós-Doc IN), `MissaoTrabalhoCreate` (`duracao_dias` 7..20 e exatamente 1 nível entre `instituicao_id`, `tema_id`, `projeto_id`).
- **`orcamento.py`**: `OrcamentoCreate` (exige exatamente 1 nível entre `instituicao_id`, `tema_id`, `projeto_id`), `RegistrarRepassePayload`, `RegistrarDespesaPayload`, `CorrigirLancamentoPayload`, `OrcamentoEnvelopeCreate`.
- **`pedidos.py`**: `SolicitacaoBolsaPayload`, `PedidoGenericoPayload`.
- **`planejamento.py`**: `TemaCreate`, `PlanoAcaoCreate`, `PlanoAcaoLegacyCreate`, `PlanoAcaoPeiCreate`, `ProjetoCreate`, `TemaPpgCreate`.
- **`producoes.py`**: Enums `FaseProjetoEnum` (`DIAGNOSTICO_2017_2024`, `EXECUCAO_VIGENCIA`), `CategoriaProducaoEnum` (`CIENTIFICA`, `TECNOLOGICA`, `IMPACTO_SOCIEDADE`, `DIVULGACAO`); `ProducaoIntelectualCreate`, `ProducaoCientificaLegacyCreate` (`TIPOS_PRODUCAO_OFICIAIS`).
- **`redes.py`**: `CriarRedePayload`, `DefinirVigenciaPayload`.
- **`relatorios.py`**: Enums `TipoRelatorioPrestacaoEnum` (`PRESTACAO_CONTAS_FINANCEIRA`, `RELATORIO_ANUAL_MONITORAMENTO`, `AVALIACAO_INTERMEDIARIA`, `AVALIACAO_FINAL`, `INDICADORES_EVOLUCAO`), `StatusRelatorioEnum` (`PENDENTE`, `EM_PREENCHIMENTO`, `CONCLUIDO`, `ENVIADO`, `APROVADO`), `FormatoExportacaoEnum` (`json`, `csv`, `xlsx`, `pdf`); `SalvarRelatorioPayload`, `GerarCronogramaPayload`, `EnvioRelatorioPayload`, `ParecerRelatorioPayload`, `DevolucaoRelatorioPayload`.

---

### 2.2 Listas de Referência Compartilhadas (`listas.js` e `public/assets/dados/*.json`)

- **ODS (`ods.json`, 17 itens)**: `1` Erradicação da pobreza; `2` Fome zero e agricultura sustentável; `3` Saúde e bem-estar; `4` Educação de qualidade; `5` Igualdade de gênero; `6` Água potável e saneamento; `7` Energia limpa e acessível; `8` Trabalho decente e crescimento econômico; `9` Indústria, inovação e infraestrutura; `10` Redução das desigualdades; `11` Cidades e comunidades sustentáveis; `12` Consumo e produção responsáveis; `13` Ação contra a mudança global do clima; `14` Vida na água; `15` Vida terrestre; `16` Paz, justiça e instituições eficazes; `17` Parcerias e meios de implementação.
- **Políticas Nacionais — Anexo IV (`politicas.json`, 49 itens)**: `ANFPNS`, `ATIR`, `EPANB`, `EJSPCA`, `ENB`, `ENCTI`, `BIM BR`, `ENEV-LGBT+`, `ENEC`, `ENGD`, `ENI`, `Regula Melhor`, `ENPI`, `ENTD-LGBT+`, `NIB`, `AM+S`, `PBSF`, `PBIA`, `Plano Clima`, `PNA`, `PCTIMA`, `PTD-MEC`, `PJNV`, `PNCult`, `PNDA`, `PNEC`, `PNE`, `PNEDH`, `PNEVCA`, `PNETE`, `PlanHab`, `PNPA`, `PNPM`, `PNPPC`, `PNPG`, `PNTA`, `PNDPCD`, `NE+S`, `ZPE`, `PNAAB`, `PNAPO`, `PND`, `PNDR`, `PNDSPCT`, `PNDTS`, `PNED`, `PNGATI`, `PNPIR`, `PNPCTTMA`.
- **Estados (`estados.json`, 27 UFs)**: `AC`, `AL`, `AM`, `AP`, `BA`, `CE`, `DF`, `ES`, `GO`, `MA`, `MG`, `MS`, `MT`, `PA`, `PB`, `PE`, `PI`, `PR`, `RJ`, `RN`, `RO`, `RR`, `RS`, `SC`, `SE`, `SP`, `TO`.
- **Regiões (`paises-regiao.json`)**: `brics` (`BRA`, `RUS`, `IND`, `CHN`, `ZAF`, `EGY`, `ETH`, `IRN`, `ARE`, `SAU`, `IDN`), `africa`, `america_norte` (`CAN`, `USA`), `america_latina_caribe`, `asia`, `europa`, `oceania`.
- **Listas JSON extensas**: `paises.json` (193 países IBGE), `municipios.json` (5.570 municípios IBGE), `instituicoes.json` (IES brasileiras), `moedas.json` (códigos/nomes de moedas).

---

### 2.3 Formulários Registrados via `form-cadastro.js` (`cadastro-campos.js`, `dimensoes-taxonomia.js`, `cadastro-page.js`)

**Fluxo padrão**:
- Tela: `/redes/cadastro.html?colecao=<colecao>[&variante=<v>][&id=<id>][&modo=visualizar][&tema=<tema>]` ou modal via `CGT_TABELA.cadastroDoBloco`.
- Envio: `POST /api/{rede}/{colecao}` (criação) | `PUT /api/{rede}/{colecao}/{id}` (edição) | `DELETE /api/{rede}/{colecao}/{id}` (exclusão).
- Upload (`tipo: 'arquivo'`): `POST /api/upload` (`rede`, `categoria=colecao`), limite 10 MB (`1 MB` em `termos`).
- **Regra automática em `form-cadastro.js`**: Campos `ies`, `instituicao_id`, `ies_origem`, `instituicao`, `ies_responsavel`, `ies_executora`, `ies_emissora` são convertidos em `select` dinâmico via `GET /api/{rede}/diagnostico` (fallback `instituicoes.json`). Campos `pais` viram `select` via `paises.json`. Campos `tema_id`, `tema`, `tema_vinculado` sem `opcoes` fixas carregam de `temas` da rede.

#### Dimensão 1 — `governanca` (`/redes/dimensoes/governanca/`)
1. **`plano_acao_pei`** (`exclusivo: true`)
   - `ies` (`select`, obrig.): "IES da rede" (opções dinâmicas IES).
   - `status` (`select`, obrig.): "Status de aprovação" — `Publicado e integrado ao PDI`, `Publicado (aguardando integração ao PDI)`, `Em elaboração`, `Não possui`.
   - `ato_normativo` (`texto`, `obrigatorioQuando: status publicado`): "Ato normativo / Resolução de aprovação".
   - `data_envio` (`data`, `obrigatorioQuando: status publicado`): "Data de aprovação / publicação".
   - `ano_inicio` (`select`, `obrigatorioQuando: status publicado`): "Ano de início da vigência" — `"2020"`..`"2030"`.
   - `ano_fim` (`select`, `obrigatorioQuando: status publicado`, `>= ano_inicio`): "Ano de término da vigência" — `"2022"`..`"2035"`.
   - `arquivo` (`arquivo`, PDF até 10 MB): "Arquivo do PEI / PDI (PDF)".
   - `link_publico` (`url`): "Link público / Repositório institucional" *(se status publicado, exige `arquivo` OU `link_publico`)*.
   - `eixos` (`checklist`, `obrigatorioQuando: status publicado`): "Eixos contemplados no plano" — `mobilidade` ("Mobilidade acadêmica"), `redes_pesquisa` ("Redes de pesquisa e cooperação"), `dupla_titulacao` ("Dupla titulação / Cotutela"), `casa_idiomas` ("Internacionalização em casa e idiomas"), `visitantes` ("Pesquisadores visitantes"), `producao_conjunta` ("Produção científica conjunta").
   - `metas_resumo` (`area`, max 1000, opc.): "Principais metas e indicadores de internacionalização".

2. **`governanca_ies`** (`exclusivo: true`)
   - `ies` (`select`, obrig.): "IES da rede"; `ano` (`numero`, min 2000, obrig.): "Ano de referência".
   - `unidade_ri` (`select`, obrig.): "Unidade de RI no organograma da IES" — `sim` ("Sim"), `nao` ("Não").
   - `centro_linguistico` (`select`, obrig.): "Centro de capacitação linguística" — `sim` ("Sim"), `nao` ("Não").
   - `sem_recursos` (`checkbox`, opc.): "A instituição não possui recursos e infraestrutura disponíveis para internacionalização" *(desmarca e desabilita `recursos`)*.
   - `recursos` (`checklist`, cond.): "Recursos e infraestrutura disponíveis" — `escritorio_ri` ("Escritório de Internacionalização"), `laboratorio_linguas` ("Laboratório de línguas"), `centro_apoio` ("Centro de apoio a estrangeiros"), `coil` ("Collaborative Online International Learning (COIL)"), `plataformas` ("Plataformas e ferramentas para intercâmbio"), `repositorios` ("Repositórios e acesso a base de dados internacionais"), `prog_mobilidade` ("Programas de mobilidade internacional ofertados pela IES/IP"), `delegacoes` ("Programas de apoio a delegações internacionais"), `imersao` ("Atividades de imersão cultural"), `boas_vindas` ("Materiais de boas-vindas e instrucionais para estrangeiros").
   - `unidade_ri_arquivo`, `centro_linguistico_arquivo`, `recursos_arquivo` (`arquivo`, PDF até 10 MB, opc.).
   - `recursos_descricao` (`area`, cond.: se `!sem_recursos`, exige >=1 item em `recursos` OU `recursos_descricao`).
   - `ppgs_nota_5`, `ppgs_nota_6`, `ppgs_nota_7` (`numero`, min 0, inteiros, opc.); `observacoes` (`area`, opc.).

3. **`governanca`** (Plano de Governança da Rede)
   - `responsabilidades_comite_gestor` (`area`, obrig.), `responsabilidades_comite_administrativo` (`area`, obrig.), `responsabilidades_coordenadores_tema` (`area`, opc.), `estrategias` (`area`, obrig.), `estrategias_comunicacao_divulgacao` (`area`, obrig.), `controle_monitoramento` (`area`, obrig.), `gestao_riscos_estrategia` (`area`, obrig.), `justificativa_composicao_rede` (`area`, opc.), `distribuicao_equitativa` (`area`, obrig.).

4. **`riscos`**
   - `titulo` (`texto`, obrig.): "Descrição do risco".
   - `categoria` (`select`, obrig.): `Operacional e Sistêmico`, `Contextual e Ambiental`, `Orçamentário e Financeiro`, `Logístico e Migratório`, `Acadêmico e Institucional`.
   - `probabilidade` (`select`, obrig.): `baixa` ("Baixa"), `media` ("Média"), `alta` ("Alta").
   - `impacto` (`select`, obrig.): `baixo` ("Baixo"), `medio` ("Médio"), `alto` ("Alto").
   - `responsavel` (`texto`, obrig.): "Instância / Responsável".
   - `status` (`select`, obrig.): `identificado` ("Identificado"), `em_monitoramento` ("Em monitoramento"), `mitigado` ("Mitigado"), `ocorrido_contingencia` ("Ocorrido / Em contingência").
   - `mitigacao` (`area`, obrig.): "Ação / Estratégia de mitigação".

5. **`comunicacao`**
   - `titulo` (`texto`, obrig.), `tipo` (`select`, obrig.: `noticia`, `materia`, `post_social`, `video`, `podcast`, `newsletter`, `infografico`, `outro`), `canal` (`texto`, obrig.), `ies` (`select`, obrig.), `data` (`data`, obrig.), `idioma` (`select`, obrig.: `portugues`, `ingles`, `espanhol`, `bilingue`, `outro`), `link` (`url`, opc., deve iniciar com `http(s)://`), `cita_capes` (`booleano`, opc.), `autor` (`texto`, opc.), `destaque` (`booleano`, opc.), `resumo` (`area`, opc.).

#### Dimensão 2 — `cooperacao` (`/redes/dimensoes/cooperacao/`)
6. **`convenios`** (`exclusivo: true`)
   - `instituicao_id` (`select`, obrig.), `nome_parceiro` (`texto`, obrig.), `pais` (`select`, obrig., `paises.json`), `numero_processo` (`texto`, opc.), `tipo_parceria` (`select`, obrig.: `Cotutela / Dupla Titulação`, `Mobilidade (Discente / Docente)`, `Pesquisa & Inovação`, `Redes, Grupos & Consórcios`, `Ensino & Desenvolvimento Curricular`, `Outros / Cooperação Institucional Ampla`), `tema_id` (`select`, opc.), `inicio` (`data`, obrig.), `fim` (`data`, opc., `>= inicio`), `beneficiados_cotutela` (`numero`, `visivelQuando: tipo_parceria == 'Cotutela / Dupla Titulação'`), `ppgs_envolvidos` (`texto`, `visivelQuando: tipo_parceria == 'Cotutela / Dupla Titulação'`), `beneficiarios_mobilidade` (`numero`, `visivelQuando: tipo_parceria == 'Mobilidade (Discente / Docente)'`), `descricao` (`area`, opc.).

#### Dimensão 3 — `curriculo` (`/redes/dimensoes/curriculo/`)
7. **`comunicacao_ppgs`**
   - `ies` (`select`, obrig.), `ppg` (`texto`, obrig., autocomplete `GET /api/{rede}/comunicacao_ppgs`), `nota` (`select`, obrig.: `"3"`, `"4"`, `"5"`, `"6"`, `"7"`), `idiomas` (`checklist`, obrig.: `Inglês`, `Espanhol`, `Francês`, `Outro(s)` — exibe `#cgt-idioma-outro`), `link` (`url`, obrig., `http(s)://`), `traducao_verificada_em` (`data`, obrig., `maxHoje: true`), `situacao_pagina` (`select`, obrig.: `Publicada e Ativa`, `Em Atualização de Conteúdo`, `Em Processo de Tradução`), `observacoes` (`area`, max 500, opc.).

8. **`curriculo_internacional` — variante `disciplina`** (`fixos: { registro: 'disciplina' }`, `exclusivo: true`)
   - `nome` (`texto`, obrig.), `ppg` (`texto`, obrig.), `ies` (`select`, opc.), `docente_responsavel` (`texto`, opc.), `vinculo_docente` (`select`, obrig.: `Docente Permanente da IES`, `Docente Colaborador da IES`, `Professor Visitante Estrangeiro`), `modalidade` (`select`, opc.: `presencial`, `hibrida`, `remota`), `idioma` (`select`, opc.: `ingles`, `espanhol`, `frances`, `alemao`, `italiano`, `portugues`, `libras`, `outro`), `periodo` (`texto`, opc.), `carga_horaria` (`numero`, opc.), `discentes_matriculados` (`numero`, opc.), `ementa_resumo` (`area`, opc.).

9. **`curriculo_internacional` — variante `curso`** (`fixos: { registro: 'curso' }`, `exclusivo: true`)
   - `nome` (`texto`, obrig.), `tipo` (`select`, obrig.: `idioma_estrangeiro`, `portugues_estrangeiros`, `preparatorio`, `intercultural`), `idioma` (`select`, opc.: `ingles`, `espanhol`, `frances`, `alemao`, `italiano`, `portugues`, `libras`, `outro`), `modalidade` (`select`, obrig.: `presencial`, `remoto`, `hibrido`), `ies` (`select`, opc.), `parceiro` (`texto`, opc.), `publico_alvo` (`checklist`, opc.: `Discentes de Graduação`, `Discentes de Pós-Graduação`, `Docentes`, `Técnicos-Administrativos`, `Comunidade Externa`), `periodo` (`texto`, obrig.), `status` (`select`, obrig.: `em_andamento`, `concluido`, `planejado`), `vagas` (`numero`, opc.), `inscritos` (`numero`, opc.), `carga_horaria` (`numero`, opc.), `certificacao` (`booleano`, opc.), `compartilhado_rede` (`booleano`, opc.), `descricao` (`area`, opc.).

#### Dimensão 4 — `casa` (`/redes/dimensoes/casa/`)
10. **`curriculo_internacional` — variante `evento`** (`fixos: { registro: 'evento' }`, `exclusivo: true`)
    - `titulo` (`texto`, obrig.), `tipo` (`select`, obrig.: `seminario`, `congresso`, `conferencia`, `reuniao_rede`, `aula_magna`, `coloquio`, `workshop`, `simposio`, `oficina`, `outro`), `modalidade` (`select`, opc.: `presencial`, `virtual`, `hibrido`), `ies` (`select`, obrig.), `data_inicio` (`data`, obrig.), `data_fim` (`data`, opc.), `publico_estimado` (`numero`, opc.), `publico_internacional` (`numero`, opc.), `idiomas` (`lista`, opc.), `transmissao_online` (`booleano`, opc.), `parceiros` (`lista`, opc.), `local` (`texto`, opc.), `descricao` (`area`, opc.), `paises_representados` (`lista`, opc.), `tema_vinculado` (`select`, opc.), `seminario_anual_rede` (`booleano`, opc.).

11. **`presencas_internacionais`** (`exclusivo: true`)
    - `identificador` (`texto`, obrig.), `nome` (`texto`, opc.), `categoria` (`select`, obrig.: `docente`, `pesquisador`, `pos_graduando`, `tecnico`), `pais` (`select`, obrig., `paises.json`), `ies` (`select`, obrig.), `natureza_vinculo` (`select`, obrig.: `contratado`, `pos_doc`, `matriculado`, `cooperacao_sem_bolsa`, `bolsista`, `mobilidade`, `outro`), `ppg` (`texto`, opc.), `instituicao_origem` (`texto`, opc.), `qtd_representada` (`numero`, min 1, opc.), `inicio` (`data`, obrig.), `fim` (`data`, opc.), `observacao` (`area`, opc.).

12. **`curriculo_internacional` — variante `acolhimento`** (`fixos: { registro: 'acolhimento' }`, `exclusivo: true`)
    - `titulo` (`texto`, obrig.), `tipo` (`select`, obrig.: `recepcao`, `moradia`, `apoio_linguistico`, `integracao_cultural`, `alimentacao`, `apoio_psicossocial`, `regularizacao_migratoria`, `outro`), `ies` (`select`, obrig.), `data_inicio` (`data`, obrig.), `data_fim` (`data`, opc.), `atendidos` (`numero`, opc.), `periodicidade` (`select`, opc.: `continua`, `semestral`, `anual`, `pontual`, `outro`), `equipe_responsavel` (`texto`, opc.), `paises_representados` (`lista`, opc.), `descricao` (`area`, opc.).

#### Dimensão 5 — `mobilidade` (`/redes/dimensoes/mobilidade/`)
13. **`diagnostico_mobilidade`** (`exclusivo: true`)
    - `instituicao_id` (`select`, obrig.), `continente` (`select`, obrig.: `AMERICA_NORTE`, `AMERICA_LATINA_CARIBE`, `EUROPA`, `ASIA`, `AFRICA`, `OCEANIA`), `tipo_fluxo` (`select`, obrig.: `IN`, `OUT`), `modalidade` (`texto`, obrig.), `qtd_bolsas` (`numero`, obrig.), `ano_referencia` (`texto`, opc.).

14. **`editais_internos`** (`exclusivo: true`)
    - `numero` (`texto`, obrig.), `titulo` (`texto`, obrig.), `ies_emissora` (`select`, obrig.), `tipo_fluxo` (`select`, obrig.: `OUT`, `IN`), `publico_alvo` (`select`, obrig., filtrado por `tipo_fluxo`: `OUT` → `Doutorado Sanduíche`, `Professor Visitante Júnior`, `Professor Visitante Sênior`, `Capacitação de Curta Duração`; `IN` → `Professor Visitante no Brasil`, `Jovem Talento com Experiência no Exterior`, `Pós-Doutorado com Experiência no Exterior`, `Doutorado Sanduíche no Brasil`), `vagas` (`numero`, obrig.), `data_publicacao` (`data`, opc.), `data_resultado` (`data`, opc.), `link` (`url`, opc.).

15. **`afastamentos`** (`exclusivo: true`)
    - `beneficiario` (`texto`, obrig.), `ies` (`select`, obrig.), `vinculo_tipo` (`select`, obrig.: `Docente Permanente`, `Pesquisador`, `Discente de Doutorado`, `Discente de Mestrado`, `Técnico Administrativo`), `modalidade` (`select`, obrig.: `Doutorado Sanduíche no Exterior`, `Professor Visitante no Exterior (PVE)`, `Capacitação / Curta Duração`, `Doutorado Pleno no Exterior`, `Pós-Doutorado no Exterior`, `Professor Visitante no Brasil (PVB)`, `Doutorado Sanduíche no Brasil`, `Pós-Doutorado no Brasil`, `Jovem Talento no Brasil`, `Cátedra / Pesquisador Visitante`), `destino` (`texto`, obrig.), `autorizacao_capes` (`texto`, opc.), `data_inicio` (`data`, obrig.), `data_fim` (`data`, opc.), `motivo` (`texto`, opc.), `data_solicitacao` (`data`, opc.).

#### Dimensão 6 — `producao` (`/redes/dimensoes/producao/`)
16. **`producao_cientifica`** (`exclusivo: true`, `fixos: { coautoria_internacional: true }`)
    - `ies` (`select`, obrig.), `tema_rede` (`select`, opc.: `1` Biodiversidade e Sustentabilidade, `2` Saúde Única, `3` Equidade, Diversidade e Redução das Desigualdades, `4` Ciência e Inovação para o Desenvolvimento Sustentável), `tipo` (`select`, obrig.: `Artigo em periódico indexado`, `Capítulo de livro`, `Livro publicado`, `Trabalho completo em anais de evento`, `Patente / Registro de propriedade intelectual`, `Software / Produto tecnológico`, `Outro`), `titulo` (`texto`, obrig.), `ano` (`numero`, 2017..2031, obrig.), `veiculo` (`texto`, obrig.), `issn_isbn` (`texto`, opc.), `doi` (`texto`, opc., dispara lookup OpenAlex/Crossref), `coautores_estrangeiros` (`area`, obrig.), `destaque_impacto_sociedade` (`select`, opc.: `Não`, `Sim`), `fomentadoras` (`texto`, opc.).

17. **`propriedade_intelectual`**
    - `tipo` (`select`: `patente_invencao`, `modelo_utilidade`, `desenho_industrial`, `programa_computador`, `cultivar`, `topografia`, `marca`), `titulo` (`texto`), `numero_deposito` (`texto`), `data_deposito` (`data`), `orgao` (`texto`), `pais` (`select`, `paises.json`), `projeto_id` (`texto`), `status` (`select`: `depositado`, `concedido`, `licenciado`, `comercializado`), `vantagens_auferidas` (`texto`), `data_comunicacao_capes` (`data`), `ies` (`select`).

#### Dimensão 7 — `setor-nao-academico` (`/redes/dimensoes/setor-nao-academico/`)
18. **`setor_nao_academico`** (`exclusivo: true`)
    - `instituicao_id` (`select`, obrig.), `tema_id` (`select`, obrig.: os 4 temas padrão), `nome_entidade` (`texto`, obrig.), `tipo_entidade` (`select`, obrig.: `EMPRESA`, `GOVERNO`, `SOCIEDADE_CIVIL`, `POLO_INOVACAO`, `TERCEIRO_SETOR`), `data_inicio` (`data`, opc.), `data_fim` (`data`, opc.), `justificativa` (`area`, obrig.).

19. **`producoes_impacto_sociedade`** (`exclusivo: true` — também aberto no modal `#sna-modal-producao`)
    - `instituicao_id` (`select`, obrig.), `tipo_producao` (`select`, obrig.: `patente`, `tecnica`, `artigo`, `software`, `relatorio_tecnico`, `politica_publica`, `outro`), `tema_id` (`select`, obrig.: os 4 temas padrão), `titulo` (`texto`, obrig.), `ano` (`numero`, opc.), `nome_parceiro` (`texto`, opc.), `autores` (`texto`, opc.), `impacto_gerado` (`area`, obrig.).

#### Gestão e Planejamento (`cadastro-page.js` overrides)
20. **`temas`** (`exclusivo: true`): `nome` (`texto`, obrig.), `coordenador` (`texto`), `ies_participantes` (`checklist`, dinâmico IES), `objetivos` (`area`), `justificativa` (`area`), `ods` (`checklist`, numérico, 17 ODS), `politicas` (`checklist`, 49 políticas).
21. **`planos`** (`exclusivo: true`): `tema` (`select`, obrig. ou fixo via `?tema=`), `titulo` (`texto`, obrig.), `ies` (`select`), `tipo` (`select`: `pesquisa`, `projeto_pesquisa`, `ensino`, `extensao`, `missao_tecnica`, `workshop`, `processo_seletivo`, `publicacao`, `edital_interno`, `outro`), `reduz_assimetrias` (`booleano`, `semVazio: true`), `data_inicio` (`data`), `data_fim` (`data`), `prazo` (`data`, `somenteEdicao`), `status` (`select`, `somenteEdicao`: `planejado`, `em_planejamento`, `em_andamento`, `em_execucao`, `concluido`, `cancelado`), `responsavel` (`texto`, `somenteEdicao`), `orcamento` (`moeda`, `somenteEdicao`), `progresso` (`numero` 0..100, `somenteEdicao`), `descricao` (`area`), `justificativa_nao_execucao` (`area`, `somenteEdicao`, visível/obrig. se `status === 'cancelado'` ou `progresso < 100` fora de `planejado`/`em_planejamento`), `ods` (`checklist`), `politicas` (`checklist`), `indicadores` (`linhas` com `nome`, `natureza`: `quantitativo`/`qualitativo`, `unidade`, `situacao_atual`, `meta_intermediaria`, `meta_final`, `valor` `somenteEdicao`).
22. **`projetos`** (`exclusivo: true`): `tema` (`select`, obrig. ou fixo via `?tema=`), `nome` (`texto`, obrig.), `plano_id` (`select`, condicional se houver planos), `ies` (`select`), `data_inicio` (`data`), `data_fim` (`data`), `descricao` (`area`), `ppgs` (`lista`), `metas` (`linhas`: `nome`, `unidade`, `meta_2ano`, `meta_5ano`).

#### Demais Entidades em `cadastro-campos.js` (`CGT_CAMPOS`)
23. **`orcamento`**: `escopo`, `nome`, `coordenador`, `papel`, `aprovado` (`moeda`), `executado` (`moeda`), `ordem`, `exercicio`, `fonte` (`capes`, `fap`, `contrapartida_ies`, `internacional`, `outra`), `ies_tema`, `instrumento_repasse` (`descentralizacao_orcamentaria`, `transferencia_voluntaria`, `auxpe`, `outro`), `natureza_despesa` (`custeio`, `capital`, `missoes`, `bolsas`), `nivel` (`comite_gestor`, `tema`, `projeto`), `projeto_id`, `rubrica` (`missoes_trabalho`, `acoes_institucionais`, `manutencao_projetos`, `bolsas`), `solicitado` (`moeda`), `valor_empenhado` (`moeda`), `tema` (`select`), `ies` (`select`).
24. **`dimensoes`**: `meta`, `label`, `ies` (`select`), `ppg`, `data_inicio`, `ordem`.
25. **`dimensoes_baseline`**: `ies` (`select`), `label`, `vals` (`lista` numérica), `ordem`.
26. **`diagnostico`**: `sigla`, `papel` (`coordenadora`, `associada`), `status` (`enviado`, `pendente`), `data_envio`, `ordem`, `outras_iniciativas`, `periodos_apurados` (`lista`), `ppgs[].outros_programas_institucionais` (`lista`), `ppgs[].programas_institucionais` (`lista`), `ppgs_temas` (`lista`).
27. **`diagnostico_swot`**: `forcas` (`area`), `fraquezas` (`area`), `oportunidades` (`area`), `ameacas` (`area`).
28. **`acordos_cooperacao`**: `instituicao_id`, `nome_parceiro`, `pais` (`paises.json`), `regiao_geografica` (`AFRICA`, `AMERICA_NORTE`, `AMERICA_LATINA_CARIBE`, `ASIA`, `EUROPA`, `OCEANIA`, `BRICS`), `tipo_parceria` (`ACADEMICA_CIENTIFICA`, `MULTISSETORIAL_INOVACAO`), `tema_id`, `data_inicio`, `data_fim`, `descricao`.
29. **`cotutelas_dupla_titulacao`**: `ppg_id`, `tipo_titulacao` (`COTUTELA`, `DUPLA_TITULACAO`), `ies_estrangeira`, `qtd_alunos_beneficiados`, `ano_referencia`, `instituicao_id`, `descricao`.
30. **`producoes_destaque`**: `tema_id`, `titulo`, `tipo_producao` (`artigo`, `livro`, `capitulo`, `patente`, `tecnica`, `outro`), `is_impacto_nao_academico` (`booleano`), `instituicao_id`, `ano`, `doi`, `veiculo`, `autores`, `detalhes_impacto`.
31. **`parceiros_nao_academicos`**: `instituicao_id`, `tema_id`, `nome_entidade`, `tipo_entidade` (`EMPRESA`, `GOVERNO`, `TERCEIRO_SETOR`, `SOCIEDADE_CIVIL`, `POLO_INOVACAO`), `justificativa`, `data_inicio`, `data_fim`.
32. **`mobilidade`**: `sentido`, `vinculo` (`discente`, `docente`, `tecnico`), `modalidade` (`doutorado_sanduiche`, `prof_visitante_senior`, `prof_visitante_junior`, `pos_doutorado`, `jovem_talento`, `missao`, `capacitacao`), `regiao` (`europa`, `america_latina`, `brics`, `africa`, `asia`, `america_norte`, `oceania`), `pais` (`paises.json`), `ano`, `nivel_alocacao` (`comite_gestor`, `tema`, `projeto`), `beneficiario_id`, `com_acordo` (`booleano`), `data_fim`, `data_inicio`, `dias`, `finalidade` (`celebracao_parceria`, `visita_tecnica`, `visita_projeto`, `apresentacao_resultados`), `fonte_recurso` (`capes`, `fap`, `contrapartida`, `outro`), `formato` (`presencial`, `virtual`), `ies`, `mantenedora`, `projeto_id`, `recebe_diaria_outra_fonte` (`booleano`), `tipo_beneficio`, `tipo_missao` (`trabalho_internacional`, `apresentacao_resultados`, `comite_gestor`), `tema`.
33. **`curriculo_internacional` (variante `ies`)**: `sigla`, `ppgs` (`lista`).
34. **`beneficiarios`**: `nome`, `vinculo` (`docente`, `discente`, `tecnico`, `externo`), `ies`, `ppg`, `genero` (`masculino`, `feminino`, `outro`, `nao_informado`), `pcd` (`fisica`, `visual`, `auditiva`, `intelectual`, `multipla`), `faixa_socioeconomica` (`A`, `B`, `C`, `D-E`), `ordem`, `aposentado` (`booleano`), `cpf`, `data_nascimento`, `email`, `endereco_brasil`, `instituicao_exterior`, `nacionalidade`, `orcid_id`, `pais_residencia`, `passaporte`, `raca_cor`, `regime_vinculo` (`efetivo_permanente`, `substituto`, `visitante`, `voluntario`, `temporario`, `aposentado`), `lattes_id`, `codigo_sucupira_ppg`, `cadastro_completo` (`booleano`), `origem`, `criado_por_pedido`.
35. **`bolsas` (catálogo `CGT_CAMPOS`)**: `origem_registro` (`MANUAL_EXTERNO`, `SISTEMA_PEDIDOS`), `beneficiario_nome`, `beneficiario_id`, `tipo`, `data_inicio`, `data_fim`, `agencia`, `ambito` (`comite_gestor`, `tema`, `projeto`), `data_chegada_destino`, `data_prevista_defesa`, `data_primeira_matricula`, `data_retorno_brasil`, `destino` (`exterior`, `brasil`), `edital_interno_id`, `exercicio`, `idioma_atividades`, `ies_anfitria`, `instituicao_destino`, `interacoes_previas_coorientador` (`lista`), `moeda`, `pais_destino`, `projeto_id`, `situacao` (`implementada`, `suspensa`, `cancelada`, `desistencia`, `retorno_antecipado`, `encerrada`, `prestacao_pendente`), `tema`, `ies`.
36. **`bolsas_cotas`**: `ano`, `modalidade`, `destino` (`exterior`, `brasil`), `duracao_meses`, `quantidade`, `valor_unitario`, `valor_total`, `valor_original_aprovado`, `alocacao_instancia` (`comite_gestor`, `tema`, `projeto`), `alocacao_tema`, `alocacao_projeto_id`, `ies`, `tema`, `projeto_id`.
37. **`documentos`**: `escopo` (`ies`, `bolsa`, `projeto`, `rede`), `vinculo_id`, `tipo` (`oficio_autoridade_maxima`, `plano_estrategico_internacionalizacao`, `formulario_ingles`, `carta_apoio_fap`, `comprovante_chegada`, `apolice_seguro`, `comprovante_matricula`, `comprovante_retorno`, `relatorio_final`, `certidao_movimentos_migratorios`, `diploma`, `parecer_orientador`, `outro`), `etapa` (`inscricao`, `implementacao`, `chegada`, `retorno`, `intersticio`, `renovacao`), `obrigatorio_para` (`coordenadora`, `associada`, `todas`), `prazo`, `data_envio`, `status` (`pendente`, `enviado`, `aceito`, `recusado`), `arquivo`, `ies`.
38. **`relatorios`**: `tipo` (`relatorio_anual`, `avaliacao_intermediaria`, `avaliacao_final`, `relatorio_tecnico_parcial`, `relatorio_tecnico_final`, `prestacao_contas_anual`, `prestacao_contas_final`, `solicitacao_avulsa`), `escopo` (`rede`, `ies`, `tema`, `projeto`, `bolsa`), `vinculo_id`, `ano_referencia`, `prazo`, `data_envio`, `protocolo_sei`, `arquivo`, `status` (`pendente`, `enviado`, `em_analise`, `aprovado`, `com_pendencia`), `justificativa_nao_execucao`, `parecer_capes`, `pendencias`, `ies`.
39. **`termos`** (upload máx 1 MB): `tipo` (`adesao_coordenadora`, `adesao_associada`, `outorga_projeto`, `outorga_bolsista_exterior`, `outorga_bolsista_brasil`, `outorga_rede`), `numero_processo`, `parte_tipo` (`ies`, `beneficiario`, `projeto`), `parte_id`, `data_assinatura`, `local_assinatura`, `vigencia_inicio`, `vigencia_fim`, `data_envio_capes`, `arquivo_assinado`, `codigo_validacao_capes`, `status` (`pendente`, `assinado`, `enviado`, `vigente`, `encerrado`), `ies`.
40. **`despesas`**: `data_despesa`, `declaracao_ausencia_parentesco` (`booleano`), `forma_pagamento` (`compra_credito`, `saque`, `boleto_gru`, `ted`), `numero_comprovante`, `subtipo_despesa`, `tipo_despesa` (`custeio`, `capital`, `devolucao`), `projeto_id`, `tema`, `ies`, `pedido_id`.
41. **`repasses`**: `numero_auxpe`, `numero_processo`, `situacao` (`em_preenchimento`, `em_analise`, `em_diligencia`, `inadimplente`, `aprovado`, `aprovado_com_ressalva`, `concluido`, `cobranca_administrativa`, `em_cadastramento`, `em_execucao`, `rco_em_analise`, `arquivado`), `tipo_instrumento` (`auxpe`, `ted`, `convenio`), `ies`.
42. **`contrapartidas`**: `ies`, `tipo` (`temas_internacionais_letivas`, `paginas_ppg_outros_idiomas`, `treinamento_capacitacao`, `acolhimento_visitantes`, `compartilhamento_capacitacao_linguistica`, `financeira`, `infraestrutura`, `pessoal`, `manutencao`), `descricao`, `valor_estimado`, `exercicio`, `responsavel`, `status` (`ofertada`, `em_execucao`, `cumprida`, `nao_cumprida`), `comprovacao`, `arquivo`.
43. **`faps`**: `fap`, `ies_beneficiaria`, `itens_fomentados` (`lista`), `valor_estimado`, `valor_repassado`, `valor_executado`, `exercicio`, `status` (`negociacao`, `vigente`, `encerrado`), `ies`.
44. **`reunioes`**: `instancia` (`comite_gestor`, `comite_administrativo`, `coordenacao_tema`), `data`, `primeira_reuniao` (`booleano`), `pauta`, `participantes` (`lista`), `deliberacoes`, `arquivo_ata`, `data_envio_capes`, `ies`.

---

### 2.4 Formulários e Modais Avulsos (fora de `cadastro-campos.js`)

1. **Login Administrativo (`#login-admin-modal` → `#form-login-admin`)** — `/redes/index.html` → `POST /api/auth/login-admin`
   - `usuario` (`#admin-usuario`, `text`, obrig., default `"admin@qaleph.io"`), `senha` (`#admin-senha`, `password`, obrig.).

2. **Plataforma (`/redes/plataforma/index.html`, `controllers/plataforma.js`)**
   - Login (`#pl-login-form`, `POST /api/auth/login-admin`): `usuario` (`text`, obrig.), `senha` (`password`, obrig.).
   - Nova Rede (`#pl-form`, `POST /api/functions/criarRede`): `rede` (`text`, obrig., `^[a-z0-9][a-z0-9-]{1,38}$`), `sigla` (`text`, obrig.), `ies_coordenadora` (`text`, obrig.), `contrato_inicio` (`text`/date, opc.), `contrato_fim` (`text`/date, obrig., `> contrato_inicio`), `admin_email` (`email`, obrig.).
   - Adicionar Comitê Administrativo (`form.pl-form-ca`, `POST /api/functions/cadastrarMembro`): `email` (`email`, obrig.).
   - Resolver Chamado (`#pl-resp-{id}`, `PUT /api/__global__/chamados/{id}`): `textarea` (max 2000, opc.).

3. **Indicação Pública Comitê Gestor/Administrativo (`#cgp-form`)** — `/redes/comite-gestor/` → `POST /api/upload` + `POST /api/functions/solicitarComiteGestor`
   - `papel` (radio, obrig.): `comite_gestor`, `comite_administrativo`.
   - `cargo` (radio, obrig.): `pro_reitor_ppg`, `responsavel_ri`, `outro`.
   - `nome` (`text`, obrig.), `vinculo` (`text`, obrig.), `email` (`email`, obrig.), `telefone` (`tel`, obrig.).
   - `documento_tipo` (`select`, obrig.): `declaracao_chefia`, `portaria_designacao`, `outro`.
   - `documento_arquivo` (`file`, `application/pdf,image/*`, < 10 MB, obrig.).

4. **Meus Dados (`#md-form-dados`)** — `/redes/meus-dados/` → `PUT /api/membros/{REDE}/meus-dados`
   - `nome` (`text`, min 2, obrig.), `cargo` (`text`, min 2, obrig.), `ppg` (`text`, obrig. se `representante_ppg`), `orcid` (`text`, opc.), `lattes` (`url`, opc.).

5. **Gestão de Membros (`estrutura/index.html`, `membros-ui.js`)**
   - Modal Cadastrar/Editar (`#mb-modal-cadastro` → `#mb-form`, `POST /api/functions/cadastrarMembro` / `alterarMembro` + `POST /api/upload`):
     - `email` (`email`, obrig., readonly em edição), `ies_origem` (`select` IES ou readonly, obrig.), `funcao_rede` (`select`, obrig.: `comite_gestor_prpg`, `comite_gestor_ri`, `comite_administrativo`, `coord_tema`, `representante_ppg`), `tema_id` (`select`, visível/obrig. se `coord_tema`).
     - Somente edição (`.mb-somente-edicao`): `nome` (`text`), `cargo` (`text`), `data_inicio` (`date`), `ppg` (`text`, se `representante_ppg`), `lattes` (`url`), `orcid` (`text`), `documento_tipo` (`select`: `ata_cg`, `portaria`, `oficio`, `termo_posse`, `designacao`, `outro`), `documento_arquivo` (`file`).
   - Modal Encerrar Mandato (`#mb-modal-encerrar` → `#mb-form-encerrar`, `POST /api/functions/desativarMembro`): `data_fim` (`date`, obrig.), `motivo_saida` (`text`, obrig.).

6. **Estrutura da Rede (`estrutura/index.html`, `controllers/configuracoes.js`)**
   - Modal Vigência (`#cf-vigencia-form`, `POST /api/functions/definirVigencia`): `inicio` (MM/AAAA, obrig.), `fim` (MM/AAAA, obrig., `>= inicio`).
   - Modal Orçamento (`form.cf-orc`, `POST`/`PUT /api/rede/{REDE}/orcamentos`): `.cf-orc-total` (moeda, obrig.), `.cf-orc-fonte` (`select`, obrig.: `capes`, `cnpq`, `fapeg`, `fap`, `outra`), `.cf-orc-fonte-nome` (`text`, visível/obrig. se `fap`/`outra`), linhas dinâmicas (`.cf-orc-tema`, `.cf-orc-ano`, `.cf-orc-valor`, `.cf-orc-rubrica`: `missoes_trabalho`, `acoes_institucionais`, `manutencao_projetos`, `bolsas`).
   - Modal Editar IES (`#cf-modal-ies`, `PUT`/`DELETE /api/{rede}/diagnostico/{id}`): `papel` (`select`, obrig.: `coordenadora`, `associada`).
   - Modal Editar Tema (`#cf-modal-tema`, `PUT`/`DELETE /api/{rede}/temas/{id}`): `nome` (`text`, obrig.), `coordenador` (`text`, opc.).

7. **Solicitação de Custeio — `pedidos` (`pedido-novo.js` via `cadastro.html?colecao=pedidos`)**
   - Persistência direta no Firestore `redes/{rede}/pedidos/{id}` + `POST /api/upload` (`categoria: 'pedidos'`/`'prestacao'`).
   - Campos: `#pn-ano` (`select`, obrig.), `#pn-tema` (`select`, obrig.), `#pn-plano_acao` (`select`, obrig., dependente de tema), `#pn-rubrica` (radio cards: `missoes_trabalho`, `manutencao_projetos`).
   - Se `missoes_trabalho`: `#pn-nome_viajante`, `#pn-pais_destino`, `#pn-cidade_destino`, `#pn-data_ida`, `#pn-data_volta`, `#pn-passagem_valor`, `#pn-diarias_total`, `#pn-seguro_saude` + calculadora dinâmica (`#pn-c-pais`, `#pn-c-uf`, `#pn-c-municipio`, `#pn-c-cidade`, `#pn-c-ida`, `#pn-c-volta`, `#pn-c-inicio`, `#pn-c-meses`, `#pn-c-pessoas`, `#pn-c-passagem`, `#pn-c-mensalidade`, `#pn-c-regiao`, `#pn-c-altocusto`, `#pn-c-cambio` PTAX BCB) + anexos (`Plano de Trabalho`, `Cotação Passagem`, `Carta de Convite`) + beneficiário (`#pn-beneficiario`, `#pn-beneficiario_email`, `#pn-beneficiario_vinculo`: `discente`, `docente`, `tecnico`, `pesquisador`, `externo`).
   - Se `manutencao_projetos`: `#pn-item` (`select` com 8 itens `pedivel: true` de `pedido-itens.js`), `#pn-descricao` (`textarea`, obrig.), `#pn-valor` (`moeda`, obrig.), anexos (`Cotações`, `Termo de Referência`).
   - Modo Prestação de Contas: inputs `file` dinâmicos `#pn-prest-{i}` + "Outro documento" repetível.

8. **Indicação de Bolsa — `bolsas` (`bolsa-novo.js` via `cadastro.html?colecao=bolsas`)**
   - Persistência direta no Firestore `redes/{rede}/bolsas` + Firebase Storage.
   - Campos: `#bn-tema` (`select`, obrig.), `#bn-plano_acao` (`select`, obrig.), `#bn-localidade` (radio: `exterior` / `brasil`), `#bn-modalidade` (`select`, obrig. condicional: `exterior` → `doutorado_sanduiche_ext`, `professor_visitante_junior`, `professor_visitante_senior`, `capacitacao`; `brasil` → `pos_doutorado`, `doutorado_sanduiche_br`, `professor_visitante`, `jovem_talento`), `#bn-vigencia` (`select`, obrig.: `0.5`, `1`..`12`), `#bn-bolsista_nome`, `#bn-bolsista_doc`, `#bn-bolsista_email`, `#bn-bolsista_lattes`, documentos condicionais (`exterior`: 5 PDFs obrig.; `brasil`: 2 PDFs obrig. + 1 opc.), `#bn-justificativa` (`textarea`, obrig.).

9. **Análise de Pedidos (`capes-pedidos` e `orcamento`)**: `#att-reject-motivo`, `#prest-reject-motivo`, `#motivo-rejeicao` (`PUT /api/{REDE}/pedidos/{id}`).
10. **Notas Diagnósticas (`dimensoes/*/index.html`, `#modal-diagnostico-dim`)**: inputs `number` 0..100 por IES (`base` e `atual`) → `POST /api/functions/salvarDiagnostico`.
11. **Suporte Global (`suporte.js`, `#sp-painel`)**: `#sp-texto` (`textarea`, max 2000, obrig.) → `POST /api/__global__/chamados`.

---

## 3. Endpoints de Leitura / Agregação (`GET` em `app/routers/` e `app/main.py`)

| Router / Prefixo | Rota `GET` | Query Params | Retorno / Finalidade |
|---|---|---|---|
| `main.py` | `/health` | — | Healthcheck (`status`, `database`) |
| `main.py` | `/` | — | Metadados da API |
| `auth.py` (`/api/auth`) | `/api/auth/config` | — | `google_client_id` |
| `auth.py` | `/api/auth/me` | `rede` | Usuário e papel resolvido na rede |
| `auth.py` | `/api/auth/minhas-redes` | — | Lista de redes do usuário |
| `uploads.py` (`/api`) | `/api/files/{id}` | `download` | Download/inline de arquivo por UUID |
| `uploads.py` (legado) | `/api/uploads/{rede}/{categoria}/{filename}` | — | Download legado de arquivo |
| `orcamento.py` (`/api/orcamento`) | `/api/orcamento/{rede_id}` | `exercicio`, `rubrica`, `escopo`, `ies`, `tema` | Linhas orçamentárias |
| `orcamento.py` | `/api/orcamento/{rede_id}/resumo` | `exercicio` | Balanço consolidado (`por_rubrica`, `por_exercicio`, saldos) |
| `orcamento.py` | `/api/orcamento/{rede_id}/{orcamento_id}` | — | Detalhe de linha orçamentária |
| `orcamento.py` (`/api/rede`) | `/api/rede/{rede_id}/orcamentos` | — | Envelopes orçamentários da rede |
| `planejamento.py` (`/api/planejamento`) | `/api/planejamento/{rede_id}/temas` | — | Temas estratégicos + progresso médio |
| `planejamento.py` | `/api/planejamento/{rede_id}/temas/{tema_nome}` | — | Tema + ações hierárquicas |
| `planejamento.py` | `/api/planejamento/{rede_id}/planos` | `tema_nome`, `ies`, `status` | Planos de ação + alertas 80% e marcos |
| `planejamento.py` | `/api/planejamento/{rede_id}/planos/{plano_id}` | — | Detalhe de plano de ação |
| `planejamento.py` | `/api/planejamento/{rede_id}/pei` | — | Situação de entrega do PEI por IES |
| `planejamento.py` | `/api/planejamento/{rede_id}/pei/{ies}` | — | PEI de uma IES |
| `planejamento.py` | `/api/planejamento/{rede_id}/temas/{tema_nome}/ppgs` | — | PPGs vinculados ao tema |
| `planejamento.py` | `/api/planejamento/{rede_id}/temas/{tema_nome}/validar-ppgs` | — | Validação CAPES PPG nota 5–7 |
| `configuracoes.py` (`/api/configuracoes`) | `/api/configuracoes/{rede_id}` | — | `PainelConfigResponse` |
| `diagnostico.py` (`/api/diagnostico`) | `/api/diagnostico/{rede_id}` | — | Diagnósticos de todas as IES |
| `diagnostico.py` | `/api/diagnostico/{rede_id}/ies/{ies}` | — | Diagnóstico de uma IES |
| `diagnostico.py` | `/api/diagnostico/{rede_id}/governanca` | `ies`, `ano` | Governança por IES/ano |
| `diagnostico.py` | `/api/diagnostico/{rede_id}/governanca/{governanca_id}` | — | Detalhe de governança IES |
| `cooperacao.py` (`/api/cooperacao`) | `/api/cooperacao/{rede_id}/acordos/estatisticas` | — | Totais por região, tipo, IES, tema |
| `cooperacao.py` | `/api/cooperacao/{rede_id}/acordos` *(e alias `/parcerias`)* | `instituicao_id`, `regiao_geografica`, `tipo_parceria`, `tema_id` | Lista de acordos de cooperação |
| `cooperacao.py` | `/api/cooperacao/{rede_id}/acordos/{acordo_id}` | — | Detalhe de acordo |
| `cooperacao.py` | `/api/cooperacao/{rede_id}/cotutelas/resumo-ppg` | — | Resumo por PPG (2017-2024 vs >=2026) |
| `cooperacao.py` | `/api/cooperacao/{rede_id}/cotutelas` | `ppg_id`, `tipo_titulacao`, `ano_referencia` | Lista de cotutelas/duplas titulações |
| `cooperacao.py` | `/api/cooperacao/{rede_id}/cotutelas/{cotutela_id}` | — | Detalhe de cotutela |
| `cooperacao.py` | `/api/cooperacao/{rede_id}/producoes-destaque/estatisticas` | — | Teto global (60–90), vagas, por tema |
| `cooperacao.py` | `/api/cooperacao/{rede_id}/producoes-destaque` | `tema_id`, `instituicao_id`, `is_impacto_nao_academico` | Lista de produções em destaque |
| `cooperacao.py` | `/api/cooperacao/{rede_id}/producoes-destaque/{producao_id}` | — | Detalhe de produção destaque |
| `curriculo.py` (`/api/curriculo`) | `/api/curriculo/{rede_id}/disciplinas/media-matriculados` | `agrupar_por` (`periodo_letivo` \| `ano_letivo`) | Média dos 4 últimos períodos (divisor 4.0) |
| `curriculo.py` | `/api/curriculo/{rede_id}/disciplinas` | `ppg_id`, `ano_letivo` | Lista de disciplinas IoC |
| `curriculo.py` | `/api/curriculo/{rede_id}/disciplinas/{disciplina_id}` | — | Detalhe de disciplina IoC |
| `curriculo.py` | `/api/curriculo/{rede_id}/iniciativas/estatisticas` | — | Estatísticas de iniciativas IoC |
| `curriculo.py` | `/api/curriculo/{rede_id}/iniciativas` | `instituicao_id`, `tipo` | Lista de iniciativas IoC |
| `curriculo.py` | `/api/curriculo/{rede_id}/iniciativas/{iniciativa_id}` | — | Detalhe de iniciativa IoC |
| `casa.py` (`/api/casa`) | `/api/casa/{rede_id}/eventos/estatisticas` | — | Totais eventos IaH, público, por tipo |
| `casa.py` | `/api/casa/{rede_id}/eventos` | `instituicao_id`, `tipo_evento` | Lista de eventos IaH |
| `casa.py` | `/api/casa/{rede_id}/eventos/{evento_id}` | — | Detalhe de evento IaH |
| `casa.py` | `/api/casa/{rede_id}/estrangeiros/contagem` | — | Anexo III 6.2.9 (exclui mobilidade formal) |
| `casa.py` | `/api/casa/{rede_id}/estrangeiros` | `instituicao_id`, `categoria`, `apenas_nao_mobilidade` | Lista de presenças estrangeiras |
| `casa.py` | `/api/casa/{rede_id}/estrangeiros/{presenca_id}` | — | Detalhe de presença |
| `casa.py` | `/api/casa/{rede_id}/projetos-cooperacao/estatisticas` | — | Anexo III 6.2.4 (projetos cooperação) |
| `casa.py` | `/api/casa/{rede_id}/projetos-cooperacao` | `instituicao_id`, `fomento` | Lista de projetos cooperação |
| `casa.py` | `/api/casa/{rede_id}/projetos-cooperacao/{projeto_id}` | — | Detalhe de projeto cooperação |
| `mobilidade.py` (`/api/mobilidade`) | `/api/mobilidade/{rede_id}/diagnostico/resumo` | — | Linha de base 2017–2024 IN/OUT/continente |
| `mobilidade.py` | `/api/mobilidade/{rede_id}/diagnostico` | `instituicao_id`, `tipo_fluxo`, `continente` | Lista de diagnósticos mobilidade |
| `mobilidade.py` | `/api/mobilidade/{rede_id}/diagnostico/{diag_id}` | — | Detalhe diagnóstico mobilidade |
| `mobilidade.py` | `/api/mobilidade/{rede_id}/execucao` | — | Painel híbrido (Pedidos + Manual) |
| `mobilidade.py` | `/api/mobilidade/{rede_id}/bolsas/estatisticas` | — | Estatísticas de bolsas |
| `mobilidade.py` | `/api/mobilidade/{rede_id}/bolsas` | `instituicao_id`, `modalidade`, `tipo_fluxo`, `status_bolsa`, `origem_registro` | Lista consolidada de bolsas |
| `mobilidade.py` | `/api/mobilidade/{rede_id}/bolsas/{bolsa_id}` | — | Detalhe de bolsa |
| `mobilidade.py` | `/api/mobilidade/{rede_id}/missoes/estatisticas` | — | Estatísticas de missões |
| `mobilidade.py` | `/api/mobilidade/{rede_id}/missoes` | `instituicao_id`, `tema_id`, `projeto_id` | Lista de missões |
| `mobilidade.py` | `/api/mobilidade/{rede_id}/missoes/{missao_id}` | — | Detalhe de missão |
| `impacto.py` (`/api/impacto`) | `/api/impacto/{rede_id}/consolidado` | — | Consolidado de impacto e parceiros |
| `impacto.py` | `/api/impacto/{rede_id}/parceiros` *(e alias `/setor-nao-academico`)* | `instituicao_id`, `tema_id`, `tipo_entidade` | Lista de parceiros não acadêmicos |
| `impacto.py` | `/api/impacto/{rede_id}/parceiros/{parceiro_id}` | — | Detalhe de parceiro |
| `impacto.py` | `/api/impacto/{rede_id}/producoes` | `instituicao_id`, `tema_id` | Produções de impacto na sociedade |
| `impacto.py` | `/api/impacto/{rede_id}/producoes/{producao_id}` | — | Detalhe de produção de impacto |
| `producoes.py` (`/api/producoes`) | `/api/producoes/{rede_id}/consolidado-diagnostico` | — | Consolidado Scopus por IES |
| `producoes.py` | `/api/producoes/{rede_id}/evolucao-anual` | — | Série 2017–2026+ e nota D6 |
| `producoes.py` | `/api/producoes/{rede_id}/resumo-painel` | — | Métricas leves para o Painel Geral |
| `producoes.py` | `/api/producoes/{rede_id}/artigos` | `pagina`, `limite`, `ies`, `ano`, `coautoria_int`, `busca` | Artigos Scopus paginados |
| `producoes.py` | `/api/producoes/{rede_id}/estatisticas` | — | Estatísticas por fase/categoria/crédito CAPES |
| `producoes.py` | `/api/producoes/{rede_id}` | `fase_projeto`, `categoria`, `instituicao_id`, `tema_id`, `is_destaque_impacto`, `possui_credito_capes` | Lista de produções intelectuais |
| `producoes.py` | `/api/producoes/{rede_id}/{producao_id}` | — | Detalhe de produção intelectual |
| `governanca.py` (`/api/governanca`) | `/api/governanca/{rede_id}/comites` e `/comites/{comite_id}` | — | Lista e detalhe de comitês |
| `governanca.py` | `/api/governanca/{rede_id}/plano` e `/api/governanca/plano` | `rede_id` (na rota sem path) | Plano de governança da rede |
| `governanca.py` | `/api/governanca/{rede_id}/marcos` e `/api/governanca/marcos` | `rede_id` (na rota sem path) | Marcos regulatórios CAPES |
| `governanca.py` | `/api/governanca/{rede_id}/comunicacao` e `/api/governanca/comunicacao` | `rede_id` (na rota sem path) | Ações de comunicação |
| `indicadores.py` (`/api/indicadores`) | `/api/indicadores/{rede_id}` | `dim`, `ies`, `tipo` | Indicadores Anexo III + % atingimento |
| `indicadores.py` | `/api/indicadores/{rede_id}/alertas/metas-80` | — | Conformidade com limiar de 80% |
| `indicadores.py` | `/api/indicadores/{rede_id}/baselines` e `/baselines/{baseline_id}` | `ies` | Linhas de base por IES *(atenção: `/{indicador_id}` vem antes no router)* |
| `indicadores.py` | `/api/indicadores/{rede_id}/{indicador_id}` | — | Detalhe de indicador |
| `redes.py` (`/api/redes`) | `/api/redes/` e `/api/redes/{rede_id}` | — | Lista (plataforma) e detalhe de rede |
| `membros.py` (`/api/membros`) | `/api/membros/{rede}/notificacoes` | `uid`, `limite` | Notificações do sino |
| `membros.py` | `/api/membros/{rede}/meus-dados` | — | Ficha do membro autenticado |
| `relatorios.py` (`/api/relatorios`) | `/api/relatorios/{rede_id}/status` | — | Completude global das 5 peças CAPES |
| `relatorios.py` | `/api/relatorios/{rede_id}/{tipo_relatorio}/exportar` | `formato` (`json`, `csv`, `xlsx`, `pdf`) | Exportação de relatório |
| `relatorios.py` | `/api/relatorios/{rede_id}/{tipo_relatorio}` | — | Detalhe e itens pendentes da peça |
| `legacy_genericos.py` | `/api/{rede}/{colecao}` e `/api/{rede}/{colecao}/{doc_id}` | `limite` | Leitura genérica de coleções/tabelas |

*(Nota: `coletores.py` e `functions.py` não possuem rotas `GET`.)*

---

## 4. Mapa de Telas Frontend (`public/`)

### 4.1 Estrutura do Menu Lateral (`public/assets/js/nav.js`)

- **Topo (Brand)**: **Painel** (`painel/`). *(Para `coord_projeto`, aponta para `orcamento/` e remove `capes-pedidos`.)*
- **Grupo `Avaliação · Anexo III`**:
  - **Governança** (`dimensoes/governanca`) — `comite_administrativo`, `comite_gestor`
  - **Cooperação** (`dimensoes/cooperacao`) — todos os papéis
  - **Currículo internacional** (`dimensoes/curriculo`) — `comite_administrativo`, `comite_gestor`, `coord_tema`
  - **Internacionalização em casa** (`dimensoes/casa`) — `SO_REDE` (`comite_administrativo`, `comite_gestor`, `coord_tema`, `coord_projeto`)
  - **Mobilidade** (`dimensoes/mobilidade`) — todos os papéis
  - **Produção intelectual** (`dimensoes/producao`) — todos os papéis
  - **Setor não acadêmico** (`dimensoes/setor-nao-academico`) — `SO_REDE`
- **Grupo `Execução`**:
  - **Plano de Ação** (`plano-acao`) — `SO_REDE`
  - **Orçamento** (`orcamento`) — `SO_REDE`
- **Grupo `Prestação de contas`**:
  - **Relatórios** (`relatorios`) — `comite_administrativo`, `comite_gestor`, `coord_tema`, `coord_projeto`
- **Grupo final (sem título)**:
  - **Estrutura da Rede** (`estrutura`) — `comite_administrativo`
- **Rodapé / Avatar**: `#cgt-suporte` (**Suporte**), `#cgt-tema` (**Modo escuro/claro**), `meus-dados` (**Meus dados**), `#cgt-avatar-sair` (**Sair**).

### 4.2 Telas, Scripts Principais e Widgets / KPIs / Gráficos

> **Nota**: O projeto não utiliza Chart.js. Os gráficos são construídos com **D3 v7 + TopoJSON + Datamaps** (mapa de Cooperação) ou **SVG/HTML/CSS customizados**.

| Tela / Menu | Arquivo `.html` | `.js` Principais | Widgets / KPIs / Gráficos / Tabelas |
|---|---|---|---|
| **Painel** | `public/redes/painel/index.html` | `controllers/painel.js`, `controllers/painel-visuais.js`, `db.js` | Radar SVG D1–D7 (`#pn-radar-svg`), resumo orçamentário + barra empilhada por rubrica + teto anual (`#pn-orcamento-card`), abas: **Temas & Plano de Ação** (`#pn-orc-temas-host`, `#pn-temas`), **Cooperação & Produção** (`#pn-convenios`, `#pn-producao` com 4 mini-KPIs + barra empilhada), **Checklist Edital** (4 critérios de `CHECKLIST`), exportação PDF. |
| **Governança** | `public/redes/dimensoes/governanca/index.html` | `governanca-dashboard.js`, `controllers/dimensao.js`, `tabela.js` | Filtros (`#gov-filtros-bar`), 4 cards: Status PEI/PDI (`#gov-chart-pei`), Infraestrutura IES (`#gov-chart-infra`), Matriz de Riscos (`#gov-chart-riscos`), Ações de Comunicação (`#gov-chart-comunicacao`), abas `#dm-blocos` (`CGT_TABELA`). |
| **Cooperação** | `public/redes/dimensoes/cooperacao/index.html` | `convenios-mapa.js`, `mapa-cooperacao.js`, `controllers/dimensao.js`, D3/TopoJSON/Datamaps | Filtros + chips, Mapa Mundial interativo D3 (`#cv-mapa-host`, modos países/continentes/blocos + drilldown), SVG barras + tendência (`#coop-chart-evolucao`), Donut SVG instrumentos (`#coop-chart-instrumentos`), barras empilhadas cotutela/dupla titulação (`#coop-chart-cotutelas`), tabela `convenios` e modal `#cv-modal-detalhes`. |
| **Currículo internacional** | `public/redes/dimensoes/curriculo/index.html` | `curriculo-dashboard.js`, `controllers/dimensao.js`, `tabela.js` | Filtros, 4 cards: Oferta por IES (`#ioc-chart-oferta-ies`), Donut SVG de idiomas (`#ioc-chart-idiomas`), Capacitação com 4 KPIs (`#ioc-chart-capacitacao`), Cobertura de PPGs (`#ioc-chart-cobertura-ppgs`), 3 abas `#dm-blocos`. |
| **Internacionalização em casa** | `public/redes/dimensoes/casa/index.html` | `casa-dashboard.js`, `controllers/dimensao.js`, `tabela.js` | Filtros, 4 cards: Eventos por IES (`#casa-chart-eventos-ies`), Presença estrangeira com sparkline (`#casa-chart-presenca-ies`), Acolhimento com KPI e pílulas ALJ/AUX/PSI/PLE/VAM (`#casa-chart-acolhimento`), Origem por região (`#casa-chart-origem`), 3 abas `#dm-blocos`. |
| **Mobilidade** | `public/redes/dimensoes/mobilidade/index.html` | `mobilidade-dashboard.js`, `controllers/dimensao.js`, `tabela.js` | Filtros, 4 cards: Fluxo OUT/IN por IES (`#mob-chart-fluxo-ies`), Modalidades (`#mob-chart-modalidades`), Regiões OUT/IN (`#mob-chart-regioes`), Execução com 3 KPIs (`#mob-chart-execucao`), 3 abas `#dm-blocos`. |
| **Produção intelectual** | `public/redes/dimensoes/producao/index.html` | `controllers/dimensao.js`, `tabela.js` | Modal cálculo D6 (`#modal-calculo-d6`), filtros (`#d6-ies-pills`, `#d6-filtro-tema`), barras anuais 2017–2026+ com linha OCDE 50% (`#d6-card-evolucao`), card síntese pontuação 0–100 (`#d6-card-sintese`), tabela por IES e tabela paginada de artigos Scopus (`/api/producoes/{rede}/artigos`). |
| **Setor não acadêmico** | `public/redes/dimensoes/setor-nao-academico/index.html` | `setor-nao-academico-dashboard.js`, `controllers/dimensao.js`, `tabela.js` | Filtros, 4 cards do dashboard intersetorial, abas `#dm-blocos` (`setor_nao_academico`, `producoes_impacto_sociedade`) e modal `#sna-modal-producao`. |
| **Plano de Ação** | `public/redes/plano-acao/index.html` | `controllers/plano-acao.js`, `tabela.js` | Filtros (tema, ODS, política, tipo, status), 4 KPIs (`#pa-kpi-metas`, `#pa-kpi-assimetrias`, `#pa-kpi-ods`, `#pa-kpi-peis`), alerta `#pa-faltas`, cards expansíveis por tema (`#pa-temas-host`) com abas Ações/Projetos, modais `#pa-modal-excluir` e `#modal-justificativa`. |
| **Orçamento** | `public/redes/orcamento/index.html` | `controllers/orcamento.js` | Abas **Rubricas** (`#orc-razao`, `#orc-ifes` barras segmentadas por IFES, `#orc-rubricas`) e **Pedidos** (`#orc-ped-aguardando-secao`, `#orc-ped-historico-secao`, drawer `#cp-painel`), botões novo pedido/bolsa. |
| **Relatórios** | `public/redes/relatorios/index.html` | `controllers/relatorios.js`, `xlsx.js`, `html2pdf.js` | Completude global (`#rl-global-pct-badge`), próximo marco (`#rl-card-marco-alerta`), 3 abas (Marcos, Projetos/Financeiro, Comprovação de Entregas), exportações XLSX/CSV/PDF, prévia `#rl-modal-previa`, 5 KPIs e tabela `#rp-tabela-body` para `QUEM_PEDE`. |
| **Estrutura da Rede** | `public/redes/estrutura/index.html` | `controllers/configuracoes.js`, `membros-ui.js`, `xlsx.js` | Card rede + vigência (`#cf-rede`), 3 abas: IES & Temas, Rateio Orçamentário, Termos/Reuniões & Gestão de Membros (por IES, filtros e exportação XLSX/CSV). |
| **Entrada / Landing** *(fora menu)* | `public/redes/index.html` | `controllers/index.js`, `controllers/hero-widget.js` | Globo 3D Three.js (`#hero`), seletor de idioma, 6 cards `.lp-oque`, modal login admin, seletor de rede. |
| **Cadastro A4** *(fora menu)* | `public/redes/cadastro.html` | `cadastro-page.js`, `form-cadastro.js`, `pedido-novo.js`, `bolsa-novo.js` | Roteia `pedidos` → `CGT_PEDIDO`, `bolsas` → `CGT_BOLSA`, `modo=visualizar` → A4 leitura, demais → `CGT_FORM`. |
| **Diagnóstico** *(fora menu)* | `public/redes/diagnostico/index.html` | `controllers/diagnostico.js` | Matriz D1–D7, 4 KPIs, grid IES, Radar SVG comparativo (`#dg-radar-svg`), PPGs por IDH-M, SWOT e Infraestrutura. |
| **Beneficiários** *(fora menu)* | `public/redes/beneficiarios/index.html` | `controllers/beneficiarios.js` | 5 KPIs, 7 filtros e tabela `#bn-tabela`. |
| **CAPES Pedidos** *(fora menu)* | `public/redes/capes-pedidos/index.html` | `controllers/capes-pedidos.js` | 3 KPIs (`#cp-kpis`), filtros, lista `#cp-lista` e drawer de análise `#cp-painel`. |
| **Comitê Gestor (público)** *(fora menu)* | `public/redes/comite-gestor/index.html` | `controllers/comite-gestor.js`, `hero-widget.js` | Globo 3D lateral + formulário `#cgp-form`. |
| **Meus Dados** *(menu avatar)* | `public/redes/meus-dados/index.html` | `controllers/meus-dados.js` | Ficha A4 + `#md-form-dados`. |
| **Plataforma** *(fora menu)* | `public/redes/plataforma/index.html` | `controllers/plataforma.js` | Login, colapsável Nova Rede, tabela de redes provisionadas e painel de chamados de suporte. |
| **Auxiliares** *(fora menu)* | `dimensoes/index.html`, `dimensoes/dimensao-singular.html`, `comunicacao/index.html`, `instrumentos/index.html`, `configuracoes/index.html`, `public/institucional/*.html` | `controllers/dimensoes.js`, `controllers/dimensao.js`, `controllers/comunicacao.js`, `controllers/instrumentos.js`, `controllers/tutorial-assinatura-externa.js` | Listagem D1–D7, fallback de dimensão, tabelas `CGT_TABELA` e páginas institucionais estáticas. |
