# Inventário Técnico da Arquitetura — CAPES Global / GAIA

> **Objetivo:** Mapeamento completo (somente leitura) da arquitetura atual de banco de dados, formulários/modais e suas opções, endpoints de leitura (`GET`) e telas/dashboards frontend para revisão de dashboards e formulários.

---

## 1. Banco de Dados (`app/models/`, `app/db/migrations/versions/` e `seeds`/dados auxiliares)

> **Nota de estrutura:** As migrations Alembic ficam em `app/db/migrations/versions/` (não há diretório `alembic/` na raiz). O banco possui **36 tabelas mapeadas via SQLAlchemy ORM** em `app/models/`, **2 tabelas SQL auxiliares** (`redes` e `colecoes_documentos`) e **10 views SQL** definidas em `c0ffee0001ab_initial_schema.py` e `app/main.py`.

### 1.1 Tabelas SQLAlchemy ORM (`app/models/`)

#### 1. `usuarios` (`app/models/usuario.py` → `Usuario`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `google_id` | `String` (migration: `VARCHAR(128)`) | `nullable=True`, `UNIQUE` na migration |
| `email` | `String` | `unique=True`, `nullable=False`, `index=True` (migration: `idx_usuarios_email ON (LOWER(email))`) |
| `nome` | `String` | `nullable=True` |
| `foto` | `String` | `nullable=True` |
| `plataforma` | `Boolean` | `default=False` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc` |

#### 2. `arquivos` (`app/models/arquivo.py` → `Arquivo`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4` |
| `nome_original` | `String(500)` | `nullable=False` |
| `caminho_relativo` | `String(500)` | `nullable=False`, `unique=True` |
| `mime_type` | `String(255)` | `nullable=False`, `default="application/octet-stream"` |
| `tamanho_bytes` | `BigInteger` | `nullable=False` |
| `data_upload` | `DateTime(timezone=True)` | `default=agora_utc`, `nullable=False`, índice `idx_arquivos_data_upload` |

#### 3. `painel_config` (`app/models/rede.py` → `PainelConfig`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `rede_id` | `String` | PK |
| `periodo_inicio` | `String` | `nullable=True` |
| `periodo_fim` | `String` | `nullable=True` |
| `atualizado_em` | `Date` | `nullable=True` |
| `rede_nome` | `String` | `nullable=True` |
| `tecnico_capes` | `JSONB` | `Dict[str, Any]` (`schemas/configuracao.py`: dados do técnico CAPES vinculado) |
| `data_assinatura_termo_outorga` | `Date` | `nullable=True` |
| `data_ata_primeira_reuniao` | `Date` | `nullable=True` |

#### 4. `diagnostico_ies` (`app/models/rede.py` → `DiagnosticoIes`, alias `InstituicaoRede`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `ies` | `String` | PK composta (`ies`, `rede_id`) |
| `rede_id` | `String` | PK composta (`ies`, `rede_id`) |
| `papel` | `String` | `nullable=True` |
| `is_coordenadora` | `Boolean` | `default=False`, `nullable=False` |
| `possui_centro_idiomas` | `Boolean` | `default=False`, `nullable=False` |
| `possui_unidade_relacoes_internacionais` | `Boolean` | `default=False`, `nullable=False` |
| `municipio` | `String` | `nullable=True` |
| `uf` | `String(2)` | `nullable=True` |
| `status` | `String` | `nullable=True` |
| `data_envio` | `Date` | `nullable=True` |
| `base` | `ARRAY(Integer)` | `nullable=True` |
| `atual` | `ARRAY(Integer)` | `nullable=True` |
| `ppgs` | `JSONB` | Lista/objeto de PPGs da IES |
| `infraestrutura` | `JSONB` | Dados de infraestrutura RI/idiomas |
| `anuencia_proposta` | `JSONB` | `dict[str, Any]` (`schemas/diagnostico.py`) |
| `apoio_fap` | `JSONB` | `dict[str, Any]` |
| `cnpj` | `String(14)` | `nullable=True` |
| `contrapartidas` | `JSONB` | `nullable=True` |
| `cotutela_dupla_titulacao` | `JSONB` | `dict[str, Any]` |
| `curriculo_lingua_estrangeira` | `JSONB` | `dict[str, Any]` |
| `dirigente_maximo` | `JSONB` | `dict[str, Any]` |
| `endereco_sede` | `String` | `nullable=True` |
| `governanca_institucional` | `JSONB` | `dict[str, Any]` |
| `instrumento_repasse` | `JSONB` | `dict[str, Any]` |
| `integracao_sociedade_civil` | `JSONB` | `dict[str, Any]` |
| `nao_possui` | `JSONB` | `dict[str, Any]` |
| `natureza_juridica` | `String` | `nullable=True` |
| `nome_completo` | `String` | `nullable=True` |
| `outras_iniciativas` | `Text` | `nullable=True` |
| `outras_redes` | `JSONB` | `dict[str, Any]` |
| `pdi` | `JSONB` | `nullable=True` |
| `periodos_apurados` | `ARRAY(String)` | `nullable=True` |

#### 5. `projeto` (`app/models/rede.py` → `Projeto`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `String` | PK |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` |
| `tema_id` | `String` | `nullable=False` |
| `titulo` | `String` | `nullable=False` |
| `descricao` | `Text` | `nullable=True` |
| `coordenador` | `String` | `nullable=True` |
| `ies_executora` | `String` | `nullable=True` |
| `status` | `String` | `default="ativo"` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc` |

#### 6. `tema` (`app/models/rede.py` → `Tema`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `nome` | `String` | PK composta (`nome`, `rede_id`) |
| `rede_id` | `String` | PK composta (`nome`, `rede_id`), `ForeignKey("painel_config.rede_id")` |
| `numero` | `Integer` | `nullable=True` |
| `coordenador` | `String` | `nullable=True` |
| `coordenador_id` | `String` | `nullable=True` |
| `ods` | `ARRAY(Integer)` | `nullable=True` |
| `politicas` | `ARRAY(String)` | `nullable=True` |
| `coordenadores` | `JSONB` | `list[dict[str, Any]]` (`schemas/planejamento.py` — histórico de coordenadores) |
| `grandes_areas` | `ARRAY(String)` | `nullable=True` |
| `ies_participantes` | `ARRAY(String)` | `nullable=True` |
| `justificativa` | `Text` | `nullable=True` |
| `objetivos` | `Text` | `nullable=True` |
| `ppgs` | `JSONB` | `nullable=True` |

#### 7. `tema_ppg` (`app/models/rede.py` → `TemaPpg`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` |
| `tema_nome` | `String` | `nullable=False` |
| `ies` | `String` | `nullable=False` |
| `codigo_ppg` | `String` | `nullable=False` |
| `nome_ppg` | `String` | `nullable=True` |
| `nota` | `Integer` | `nullable=False` |
| `is_ies_coordenadora` | `Boolean` | `default=False`, `nullable=False` |
| `area_avaliacao` | `String` | `nullable=True` |
| `modalidade` | `String` | `nullable=True` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc` |

#### 8. `plano_acao` (`app/models/rede.py` → `PlanoAcao`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` |
| `tema_nome` | `String` | `nullable=False` |
| `ies` | `String` | `nullable=True` |
| `numero` | `Integer` | `nullable=True` |
| `titulo` | `String` | `nullable=True` |
| `descricao` | `Text` | `nullable=True` |
| `tipo` | `String` | `nullable=True` |
| `responsavel` | `String` | `nullable=True` |
| `parceiro` | `String` | `nullable=True` |
| `status` | `String` | `nullable=True` |
| `progresso` | `Integer` | `nullable=True` |
| `data_inicio` | `Date` | `nullable=True` |
| `data_fim` | `Date` | `nullable=True` |
| `prazo` | `Date` | `nullable=True` |
| `orcamento` | `Numeric` | `nullable=True` |
| `ods` | `ARRAY(Integer)` | `nullable=True` |
| `politicas` | `ARRAY(String)` | `nullable=True` |
| `reduz_assimetrias` | `Boolean` | `nullable=True` |
| `justificativa_nao_execucao` | `Text` | `nullable=True` |
| `indicadores` | `JSONB` | `list[dict[str, Any]]` (`schemas/planejamento.py`) |
| `justificativa` | `Text` | `nullable=True` |
| `objetivos` | `Text` | `nullable=True` |
| `alinhamento_ods` | `JSONB` | `list[int]` (`schemas/planejamento.py`) |
| `acoes_inclusao` | `Text` | `nullable=True` |
| `indicadores_metas` | `JSONB` | `list[dict[str, Any]]` (`schemas/planejamento.py`) |
| `estrategias_comunicacao_externa` | `Text` | `nullable=True` |
| `mecanismos_transferencia_conhecimento` | `Text` | `nullable=True` |

#### 9. `plano_acao_pei` (`app/models/governanca.py` → `PlanoAcaoPei`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` |
| `ies` | `String` | `nullable=False` |
| `papel` | `String` | `nullable=True` |
| `status` | `String` | `nullable=True` |
| `data_envio` | `Date` | `nullable=True` |
| `arquivo` | `String` | `nullable=True` |
| `tamanho` | `String` | `nullable=True` |
| `alinhamento_pdi` | `JSONB` | `dict[str, Any]` — comprovação de alinhamento ao PDI |
| `anuencia` | `JSONB` | `dict[str, Any]` — registro formal de "De acordo" |
| `pdi_referencia` | `JSONB` | `dict[str, Any]` — vigência e link do PDI |

#### 10. `governanca_ies` (`app/models/governanca.py` → `GovernancaIes`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` |
| `ies` | `String` | `nullable=False` |
| `ano` | `Integer` | `nullable=True` |
| `unidade_ri` | `String` | `nullable=True` |
| `centro_linguistico` | `String` | `nullable=True` |
| `recursos` | `ARRAY(String)` | `nullable=True` |
| `recursos_descricao` | `Text` | `nullable=True` |
| `sem_recursos` | `Boolean` | `nullable=True` |
| `ppgs_nota_5` | `Integer` | `nullable=True` |
| `ppgs_nota_6` | `Integer` | `nullable=True` |
| `ppgs_nota_7` | `Integer` | `nullable=True` |
| `observacoes` | `Text` | `nullable=True` |
| `semeado_de` | `String` | `nullable=True` |

#### 11. `comites` (`app/models/governanca.py` → `ComiteRede`, alias `Comite`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id", ondelete="CASCADE")`, `nullable=False` |
| `tipo_comite` | `String` | `nullable=False`, `CHECK IN ('GESTOR', 'ADMINISTRATIVO')` |
| `descricao` | `Text` | `nullable=True` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |
- **Relacionamento ORM:** `membros = relationship("MembroComite", back_populates="comite", cascade="all, delete-orphan")`

#### 12. `membros_comite` (`app/models/governanca.py` → `MembroComite`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `comite_id` | `UUID(as_uuid=True)` | `ForeignKey("comites.id", ondelete="CASCADE")`, `nullable=False` |
| `instituicao_id` | `String` | `nullable=False` |
| `nome_representante` | `String` | `nullable=False` |
| `cargo_institucional` | `String` | `nullable=True` |
| `papel_comite` | `String` | `nullable=False`, `CHECK IN ('PRESIDENTE', 'MEMBRO_PRO_REITORIA', 'MEMBRO_RI', 'MEMBRO_EXTERNO')` |
| `email` | `String` | `nullable=True` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |
- **Relacionamento ORM:** `comite = relationship("ComiteRede", back_populates="membros")`

#### 13. `plano_governanca` (`app/models/governanca.py` → `PlanoGovernanca`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id", ondelete="CASCADE")`, `unique=True`, `nullable=False` |
| `organograma_deliberativo` | `Text` | `nullable=True` |
| `politica_distribuicao_recursos` | `Text` | `nullable=True` |
| `diretrizes_inclusao_assimetrias` | `Text` | `nullable=True` |
| `plano_comunicacao_difusao` | `Text` | `nullable=True` |
| `gestao_riscos_mitigacao` | `Text` | `nullable=True` |
| `contrapartidas_institucionais` | `Text` | `nullable=True` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |

#### 14. `marcos_governanca` (`app/models/governanca.py` → `MarcoGovernanca`, alias `Marco`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id", ondelete="CASCADE")`, `nullable=False` |
| `tipo_marco` | `String` | `nullable=False`, `CHECK IN ('ATA_INICIAL_60_DIAS', 'RELATORIO_ANO_1', 'AVALIACAO_INTERMEDIARIA_ANO_2', 'RELATORIO_ANO_3', 'AVALIACAO_FINAL_ANO_5', 'INDICADORES_EVOLUCAO')` |
| `data_limite_capes` | `Date` | `nullable=False` |
| `data_entrega_efetiva` | `Date` | `nullable=True` |
| `status_entrega` | `String` | `default="PENDENTE"`, `nullable=False`, `CHECK IN ('PENDENTE', 'ENTREGUE', 'APROVADA_CAPES', 'REJEITADA')` |
| `percentual_cumprimento_metas` | `Float` | `nullable=True` |
| `arquivo_comprobatorio_url` | `String` | `nullable=True` |
| `observacoes` | `Text` | `nullable=True` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |

#### 15. `acoes_comunicacao` (`app/models/governanca.py` → `AcaoComunicacao`, alias `Comunicacao`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id", ondelete="CASCADE")`, `nullable=False` |
| `data_publicacao` | `Date` | `nullable=False` |
| `tipo_midia` | `String` | `nullable=False`, `CHECK IN ('SITE_INSTITUCIONAL', 'REDE_SOCIAL', 'IMPRENSA', 'EVENTO', 'OUTRO')` |
| `idioma` | `String` | `nullable=False`, `CHECK IN ('PORTUGUES', 'INGLES', 'ESPANHOL', 'OUTRO')` |
| `titulo_acao` | `String` | `nullable=False` |
| `url_comprovacao` | `String` | `nullable=True` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |

#### 16. `projetos_cooperacao_academica` (`app/models/cooperacao.py` → `ProjetoCooperacaoAcademica`, alias `ProjetoCooperacao`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` |
| `instituicao_id` | `String` | `nullable=False` |
| `ppg_id` | `String` | `nullable=True` |
| `nome_projeto` | `String` | `nullable=False` |
| `fomento` | `String` | `nullable=False`, `CHECK IN ('nacional', 'internacional', 'ambos')` |
| `ies_estrangeira_parceira` | `String` | `nullable=False` |
| `pais_parceiro` | `String` | `nullable=True` |
| `data_inicio` | `Date` | `nullable=True` (`CHECK data_inicio IS NOT NULL OR data_assinatura IS NOT NULL`) |
| `data_assinatura` | `Date` | `nullable=True` |
| `data_fim` | `Date` | `nullable=True` |
| `descricao` | `Text` | `nullable=True` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |

#### 17. `acordos_cooperacao` (`app/models/cooperacao.py` → `AcordoCooperacao`, alias `Parceria`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` (migration: `ON DELETE CASCADE`) |
| `instituicao_id` | `String` | `nullable=False` |
| `nome_parceiro` | `String` | `nullable=False` |
| `pais` | `String` | `nullable=False` |
| `regiao_geografica` | `String` | `nullable=False`, `CHECK IN ('AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA')` |
| `is_brics` | `Boolean` | `nullable=False`, `default=False`, `server_default=text("false")` |
| `tipo_parceria` | `String` | `nullable=False`, `CHECK IN ('ACADEMICA_CIENTIFICA', 'MULTISSETORIAL_INOVACAO')` |
| `finalidade` | `String` | `nullable=True` |
| `tema_id` | `String` | `nullable=True` |
| `data_inicio` | `Date` | `nullable=True` |
| `data_fim` | `Date` | `nullable=True` |
| `status` | `String` | `default="ativo"`, `nullable=False` |
| `descricao` | `Text` | `nullable=True` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |

#### 18. `cotutelas_dupla_titulacao` (`app/models/cooperacao.py` → `CotutelaDuplaTitulacao`, alias `Cotutela`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` (migration: `ON DELETE CASCADE`) |
| `ppg_id` | `String` | `nullable=False` |
| `instituicao_id` | `String` | `nullable=True` |
| `tipo_titulacao` | `String` | `nullable=False`, `CHECK IN ('COTUTELA', 'DUPLA_TITULACAO')` |
| `ies_estrangeira` | `String` | `nullable=False` |
| `qtd_alunos_beneficiados` | `Integer` | `default=0`, `nullable=False`, `CHECK >= 0` |
| `ano_referencia` | `Integer` | `nullable=True` |
| `descricao` | `Text` | `nullable=True` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |

#### 19. `producoes_destaque` (`app/models/cooperacao.py` → `ProducaoDestaque`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` (migration: `ON DELETE CASCADE`) |
| `tema_id` | `String` | `nullable=False` |
| `instituicao_id` | `String` | `nullable=True` |
| `titulo` | `String` | `nullable=False` |
| `tipo_producao` | `String` | `nullable=False` |
| `ano` | `Integer` | `nullable=True` |
| `doi` | `String` | `nullable=True` |
| `veiculo` | `String` | `nullable=True` |
| `autores` | `Text` | `nullable=True` |
| `is_impacto_nao_academico` | `Boolean` | `default=False`, `nullable=False` |
| `detalhes_impacto` | `Text` | `nullable=True` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |

#### 20. `bancas_internacionais` (`app/models/cooperacao.py` → `BancaInternacional`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` |
| `ppg_id` | `String` | `nullable=False` |
| `nivel` | `String` | `nullable=False` |
| `titulo_trabalho` | `String` | `nullable=False` |
| `discente_nome` | `String` | `nullable=False` |
| `membro_estrangeiro_nome` | `String` | `nullable=False` |
| `ies_estrangeira` | `String` | `nullable=False` |
| `pais_estrangeiro` | `String` | `nullable=False` |
| `data_defesa` | `Date` | `nullable=False` |
| `formato` | `String` | `nullable=False` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |

#### 21. `disciplinas_ioc` (`app/models/curriculo.py` → `DisciplinaIoc`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` |
| `ppg_id` | `String` | `nullable=False` |
| `nome` | `String` | `nullable=False` |
| `idioma` | `String` | `nullable=False` |
| `ano_letivo` | `Integer` | `nullable=False` |
| `semestre` | `Integer` | `nullable=False`, `CHECK IN (1, 2)` |
| `matriculados` | `Integer` | `nullable=False`, `default=0`, `CHECK >= 0` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |

#### 22. `iniciativas_ioc` (`app/models/curriculo.py` → `IniciativaIoc`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` |
| `instituicao_id` | `String` | `nullable=False` |
| `nome` | `String` | `nullable=False` |
| `tipo` | `String` | `nullable=False` |
| `data_inicio` | `Date` | `nullable=False` |
| `docentes` | `Integer` | `nullable=False`, `default=0`, `CHECK >= 0` |
| `discentes` | `Integer` | `nullable=False`, `default=0`, `CHECK >= 0` |
| `tecnicos` | `Integer` | `nullable=False`, `default=0`, `CHECK >= 0` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |

#### 23. `eventos_iah` (`app/models/casa.py` → `EventoIaH`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` |
| `instituicao_id` | `String` | `nullable=False` |
| `titulo` | `String` | `nullable=False` |
| `tipo_evento` | `String` | `nullable=False`, `CHECK IN ('seminario', 'congresso', 'conferencia', 'reuniao_rede', 'aula_magna', 'coloquio')` |
| `data_realizacao` | `Date` | `nullable=False` |
| `descricao` | `Text` | `nullable=False` |
| `publico_estimado` | `Integer` | `default=0`, `nullable=False`, `CHECK >= 0` |
| `publico_internacional` | `Integer` | `default=0`, `nullable=False`, `CHECK >= 0` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |

#### 24. `presencas_estrangeiros` (`app/models/casa.py` → `PresencaEstrangeiro`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` |
| `instituicao_id` | `String` | `nullable=False` |
| `identificador` | `String` | `nullable=True` |
| `nome` | `String` | `nullable=False` |
| `categoria` | `String` | `nullable=False`, `CHECK IN ('docente', 'pesquisador', 'tecnico', 'pos_graduando')` |
| `pais_origem` | `String` | `nullable=False` |
| `tipo_vinculo` | `String` | `nullable=False` |
| `is_mobilidade_formal` | `Boolean` | `default=False`, `nullable=False` |
| `data_inicio` | `Date` | `nullable=False` |
| `data_fim` | `Date` | `nullable=True` |
| `observacao` | `Text` | `nullable=True` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |

#### 25. `diagnostico_mobilidade` (`app/models/mobilidade.py` → `DiagnosticoMobilidade`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` |
| `instituicao_id` | `String` | `nullable=False` |
| `continente` | `String` | `nullable=False`, `CHECK IN ('AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA')` |
| `tipo_fluxo` | `String` | `nullable=False`, `CHECK IN ('IN', 'OUT')` |
| `modalidade` | `String` | `nullable=False` |
| `qtd_bolsas` | `Integer` | `nullable=False`, `default=0`, `CHECK >= 0` |
| `ano_referencia` | `Integer` | `nullable=True` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |

#### 26. `bolsas_mobilidade` (`app/models/mobilidade.py` → `BolsaMobilidade`, alias `Bolsa`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` |
| `instituicao_id` | `String` | `nullable=False` |
| `beneficiario_id` | `String` | `nullable=True` |
| `beneficiario_nome` | `String` | `nullable=True` |
| `modalidade` | `String` | `nullable=False` |
| `duracao_meses` | `Numeric` | `nullable=True` |
| `duracao_dias` | `Integer` | `nullable=True` |
| `tipo_fluxo` | `String` | `nullable=False`, `CHECK IN ('IN', 'OUT')` |
| `pais_destino` | `String` | `nullable=True` |
| `data_inicio` | `Date` | `nullable=True` |
| `data_fim` | `Date` | `nullable=True` |
| `status` | `String` | `default="planejada"` |
| `valor_mensal` | `Numeric` | `nullable=True` |
| `tema_id` | `String` | `nullable=True` |
| `projeto_id` | `String` | `nullable=True` |
| `origem_registro` | `String` | `default="MANUAL_EXTERNO"`, `nullable=False`, `CHECK IN ('SISTEMA_PEDIDOS', 'MANUAL_EXTERNO')` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |

#### 27. `missoes_trabalho` (`app/models/mobilidade.py` → `MissaoTrabalho`, alias `Missao`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` |
| `titulo` | `String` | `nullable=False` |
| `descricao` | `Text` | `nullable=True` |
| `membro_nome` | `String` | `nullable=True` |
| `pais_destino` | `String` | `nullable=False` |
| `duracao_dias` | `Integer` | `nullable=False`, `CHECK duracao_dias >= 7 AND duracao_dias <= 20` |
| `auxilio_deslocamento` | `Boolean` | `default=False`, `nullable=False` |
| `seguro_viagem` | `Boolean` | `default=False`, `nullable=False` |
| `instituicao_id` | `String` | `nullable=True` |
| `tema_id` | `String` | `nullable=True` |
| `projeto_id` | `String` | `nullable=True` |
| `data_inicio` | `Date` | `nullable=True` |
| `data_fim` | `Date` | `nullable=True` |
| `valor_total` | `Numeric` | `nullable=True` |
| `origem_registro` | `String` | `default="MANUAL_EXTERNO"`, `nullable=False`, `CHECK IN ('SISTEMA_PEDIDOS', 'MANUAL_EXTERNO')` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |
- **CheckConstraint `ck_missoes_trabalho_nivel_exclusivo`:** exatamente 1 entre `instituicao_id`, `tema_id`, `projeto_id` não nulo.

#### 28. `producoes_intelectuais` (`app/models/producao.py` → `ProducaoIntelectual`, alias `ProducaoCientifica`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` (migration: `ON DELETE CASCADE`) |
| `instituicao_id` | `String` | `nullable=False` |
| `tema_id` | `String` | `nullable=False` |
| `fase_projeto` | `String` | `default="EXECUCAO_VIGENCIA"`, `nullable=False`, `CHECK IN ('DIAGNOSTICO_2017_2024', 'EXECUCAO_VIGENCIA')` |
| `categoria` | `String` | `default="CIENTIFICA"`, `nullable=False`, `CHECK IN ('CIENTIFICA', 'TECNOLOGICA', 'IMPACTO_SOCIEDADE', 'DIVULGACAO')` |
| `subtipo` | `String` | `nullable=True` |
| `titulo` | `String` | `nullable=False` |
| `is_destaque_impacto` | `Boolean` | `default=False`, `nullable=False` |
| `descricao` | `Text` | `nullable=True` |
| `resultados_obtidos_esperados` | `Text` | `nullable=True` |
| `impactos_obtidos_esperados` | `Text` | `nullable=True` |
| `agencias_fomentadoras` | `String` | `nullable=True` |
| `possui_credito_capes` | `Boolean` | `default=False`, `nullable=False` |
| `registrado_lattes_inpi` | `Boolean` | `default=False`, `nullable=False` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |

#### 29. `parceiros_nao_academicos` (`app/models/impacto.py` → `ParceiroNaoAcademico`, alias `ParceriaNaoAcademica`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` (migration: `ON DELETE CASCADE`) |
| `instituicao_id` | `String` | `nullable=False` |
| `tema_id` | `String` | `nullable=False` |
| `nome_entidade` | `String` | `nullable=False` |
| `tipo_entidade` | `String` | `nullable=False`, `CHECK IN ('EMPRESA', 'GOVERNO', 'TERCEIRO_SETOR', 'SOCIEDADE_CIVIL', 'POLO_INOVACAO')` |
| `justificativa` | `Text` | `nullable=False` |
| `data_inicio` | `Date` | `nullable=True` |
| `data_fim` | `Date` | `nullable=True` |
| `status` | `String` | `default="ativo"`, `nullable=False` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |

#### 30. `producoes_impacto_sociedade` (`app/models/impacto.py` → `ProducaoImpactoSociedade`, alias `ProducaoImpacto`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` (migration: `ON DELETE CASCADE`) |
| `instituicao_id` | `String` | `nullable=False` |
| `tema_id` | `String` | `nullable=True` |
| `parceiro_id` | `UUID(as_uuid=True)` | `ForeignKey("parceiros_nao_academicos.id", ondelete="SET NULL")`, `nullable=True` |
| `nome_parceiro` | `String` | `nullable=True` |
| `parceiro_envolvido` | `String` | `nullable=True` |
| `titulo` | `String` | `nullable=True` |
| `titulo_producao` | `String` | `nullable=True` |
| `tipo_producao` | `String` | `nullable=True`, `default="tecnica"` |
| `impacto_gerado` | `Text` | `nullable=True` |
| `descricao_impacto` | `Text` | `nullable=True` |
| `ano` | `Integer` | `nullable=True` |
| `autores` | `Text` | `nullable=True` |
| `detalhes` | `Text` | `nullable=True` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |

#### 31. `dimensao_indicador` (`app/models/indicadores.py` → `DimensaoIndicador`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` |
| `dim` | `Integer` | `nullable=True` |
| `nome` | `String` | `nullable=True` |
| `valor` | `Numeric` | `nullable=True` |
| `meta` | `Numeric` | `nullable=True` |
| `label` | `String` | `nullable=True` |
| `ies` | `String` | `nullable=True` |
| `ppg` | `String` | `nullable=True` |
| `data_inicio` | `Date` | `nullable=True` |
| `atualizado_em` | `Date` | `nullable=True` |
| `atualizado_por` | `String` | `nullable=True` |
| `fonte_auto` | `String` | `nullable=True` |
| `tipo` | `String` | `nullable=True` |
| `unidade` | `String` | `nullable=True` |
| `proxima` | `Date` | `nullable=True` |
| `observacao` | `Text` | `nullable=True` |
| `periodo_referencia` | `String` | `nullable=True` |

#### 32. `dimensao_baseline` (`app/models/indicadores.py` → `DimensaoBaseline`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` |
| `ies` | `String` | `nullable=False` |
| `label` | `String` | `nullable=True` |
| `vals` | `ARRAY(Integer)` | `nullable=True` |
| `ordem` | `Integer` | `nullable=True` |

#### 33. `orcamento` (`app/models/orcamento.py` → `Orcamento`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `String` | PK |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id")`, `nullable=False` |
| `escopo` | `String` | `nullable=True` |
| `nome` | `String` | `nullable=True` |
| `coordenador` | `String` | `nullable=True` |
| `papel` | `String` | `nullable=True` |
| `aprovado` | `Numeric` | `nullable=True` |
| `executado` | `Numeric` | `nullable=True` |
| `exercicio` | `Integer` | `nullable=True` |
| `ano_exercicio` | `Integer` | `nullable=True` |
| `fonte` | `String` | `nullable=True` |
| `fonte_nome` | `String` | `nullable=True` |
| `instrumento_repasse` | `String` | `nullable=True` |
| `missao_parametros` | `JSONB` | `dict[str, Any]` (`schemas/orcamento.py` — parâmetros de missões: diárias, destino) |
| `natureza_despesa` | `String` | `nullable=True` |
| `nivel` | `String` | `nullable=True` |
| `instituicao_id` | `String` | `nullable=True` |
| `tema_id` | `String` | `nullable=True` |
| `projeto_id` | `String` | `ForeignKey("projeto.id", ondelete="SET NULL")`, `nullable=True` |
| `rubrica` | `String` | `nullable=True` |
| `solicitado` | `Numeric` | `nullable=True` |
| `valor_empenhado` | `Numeric` | `nullable=True` |
| `tema` | `String` | `nullable=True` |
| `ies` | `String` | `nullable=True` |
- **CheckConstraint `ck_orcamento_recurso_nivel_exclusivo`:** exatamente 1 entre `instituicao_id`, `tema_id`, `projeto_id` não nulo.

#### 34. `contrapartidas` (`app/models/orcamento.py` → `Contrapartida`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String(64)` | `ForeignKey("painel_config.rede_id")`, `nullable=False` |
| `ies` | `String(64)` | `nullable=False` |
| `tipo` | `String(64)` | `nullable=False` |
| `descricao` | `Text` | `nullable=False` |
| `valor_estimado` | `Numeric(12, 2)` | `nullable=False`, `default=0` |
| `exercicio` | `Integer` | `nullable=False` |
| `responsavel` | `String(255)` | `nullable=True` |
| `status` | `String(32)` | `nullable=False`, `default="ofertada"` |
| `comprovacao` | `Text` | `nullable=True` |
| `arquivo_url` | `String(500)` | `nullable=True` |
| `criado_em` | `DateTime(timezone=True)` | `default=agora_utc` |
| `atualizado_em` | `DateTime(timezone=True)` | `default=agora_utc`, `onupdate=agora_utc` |

#### 35. `faps` (`app/models/orcamento.py` → `Fap`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String(64)` | `ForeignKey("painel_config.rede_id")`, `nullable=False` |
| `fap` | `String(128)` | `nullable=False` |
| `ies_beneficiaria` | `String(64)` | `nullable=False` |
| `itens_fomentados` | `ARRAY(String)` | `nullable=True` |
| `valor_estimado` | `Numeric(12, 2)` | `nullable=False`, `default=0` |
| `valor_repassado` | `Numeric(12, 2)` | `default=0` |
| `valor_executado` | `Numeric(12, 2)` | `default=0` |
| `exercicio` | `Integer` | `nullable=False` |
| `status` | `String(32)` | `nullable=False`, `default="vigente"` |
| `criado_em` | `DateTime(timezone=True)` | `default=agora_utc` |
| `atualizado_em` | `DateTime(timezone=True)` | `default=agora_utc`, `onupdate=agora_utc` |

#### 36. `relatorios_prestacao_contas` (`app/models/relatorios.py` → `RelatorioPrestacaoContas`, alias `Relatorio`)
| Coluna | Tipo | Constraints / Defaults |
|---|---|---|
| `id` | `UUID(as_uuid=True)` | PK, `default=uuid.uuid4`, `server_default=text("gen_random_uuid()")` |
| `rede_id` | `String` | `ForeignKey("painel_config.rede_id", ondelete="CASCADE")`, `nullable=False` |
| `tipo_relatorio` | `String` | `nullable=False`, `CHECK IN ('PRESTACAO_CONTAS_FINANCEIRA', 'RELATORIO_ANUAL_MONITORAMENTO', 'AVALIACAO_INTERMEDIARIA', 'AVALIACAO_FINAL', 'INDICADORES_EVOLUCAO')` |
| `ano_referencia` | `Integer` | `nullable=True` |
| `titulo` | `String` | `nullable=True` |
| `prazo_limite` | `Date` | `nullable=True` |
| `status` | `String` | `default="PENDENTE"`, `nullable=False`, `CHECK IN ('PENDENTE', 'EM_PREENCHIMENTO', 'CONCLUIDO', 'ENVIADO', 'APROVADO')` |
| `conteudo` | `JSONB` | `nullable=False`, `default=dict` (`schemas/relatorios.py`: `PrestacaoContasFinanceiraConteudo` (`custeio_institucional`, `custeio_temas_projetos_auxpe`, `bolsas_mobilidade`), `RelatorioAnualMonitoramentoConteudo`, `AvaliacaoIntermediariaConteudo`, `AvaliacaoFinalConteudo`, `IndicadoresEvolucaoConteudo`) |
| `percentual_completude` | `Float` | `default=0.0`, `nullable=False` |
| `campos_preenchidos` | `Integer` | `default=0`, `nullable=False` |
| `campos_totais` | `Integer` | `default=0`, `nullable=False` |
| `criado_em` | `DateTime` | `default=agora_utc` |
| `atualizado_em` | `DateTime` | `default=agora_utc`, `onupdate=agora_utc` |

---

### 1.2 Tabelas e Views SQL sem modelo ORM (`c0ffee0001ab_initial_schema.py` e `app/main.py`)

1. **`redes`** (tenants):
   - `id` (`VARCHAR(64) PRIMARY KEY`), `nome` (`VARCHAR(255) NOT NULL`), `ativa` (`BOOLEAN DEFAULT TRUE`), `config` (`JSONB DEFAULT '{}'::jsonb` — chaves: `sigla`, `descricao`, `ies_coordenadora`, `contrato_fim`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
2. **`colecoes_documentos`** (armazém genérico JSONB para coleções legadas/dinâmicas):
   - `rede_id` (`VARCHAR(64) NOT NULL REFERENCES redes(id) ON DELETE CASCADE`), `colecao` (`VARCHAR(64) NOT NULL`), `doc_id` (`VARCHAR(128) NOT NULL`), `dados` (`JSONB NOT NULL DEFAULT '{}'::jsonb`), `criado_em` (`TIMESTAMPTZ`), `atualizado_em` (`TIMESTAMPTZ`).
   - PK composta: `(rede_id, colecao, doc_id)`. Índices: `idx_colecoes_lookup (rede_id, colecao)` e `idx_colecoes_dados_gin USING gin (dados)`.
3. **10 Views SQL**:
   - `view_membros_usuarios` (join `usuarios` + `colecoes_documentos` (`colecao='membros'`) + `redes`)
   - `instituicoes_rede` (`SELECT * FROM diagnostico_ies`)
   - `projetos_cooperacao` (`SELECT * FROM projetos_cooperacao_academica`)
   - `bolsas` (`SELECT * FROM bolsas_mobilidade`)
   - `missoes` (`SELECT * FROM missoes_trabalho`)
   - `parcerias` (`SELECT * FROM acordos_cooperacao`)
   - `cotutelas` (`SELECT * FROM cotutelas_dupla_titulacao`)
   - `setor_nao_academico` (`SELECT * FROM parceiros_nao_academicos`)
   - `producao_cientifica` (`SELECT * FROM producoes_intelectuais`)
   - `planos_acao` (`SELECT * FROM plano_acao` — criada em `app/main.py` lifespan)

---

### 1.3 Histórico de Migrations (`app/db/migrations/versions/`)

1. **`c0ffee0001ab`** (`down_revision=None`): `initial_schema` — Extensões `uuid-ossp` e `pgcrypto`; cria 35 tabelas iniciais (incluindo `redes` e `colecoes_documentos`) e 9 views.
2. **`a1b2c3d4e5f6`** (`down_revision="c0ffee0001ab"`): `continentes_puros_brics_ortogonal` — Substitui `AMERICA_SUL` por `AMERICA_LATINA_CARIBE` em `diagnostico_mobilidade`; adiciona `is_brics` em `acordos_cooperacao`, remapeia registros `'BRICS'` para o continente real via `derivar_continente_por_pais` e restringe CHECK para os 6 continentes puros.
3. **`b2c3d4e5f6a7`** (`down_revision="a1b2c3d4e5f6"`): `drop_pei_columns_governanca_ies` — Remove `pei_publicado` e `pei_arquivo` de `governanca_ies`.
4. **`c3d4e5f6a7b8`** (`down_revision="b2c3d4e5f6a7"`): `add_finalidade_acordos_cooperacao` — Adiciona `finalidade VARCHAR(64)` em `acordos_cooperacao`.
5. **`d4e5f6a7b8c9`** (`down_revision="c3d4e5f6a7b8"`): `create_bancas_internacionais` — Cria `bancas_internacionais` e índice `idx_bancas_internacionais_rede`.
6. **`e5f6a7b8c9d0`** (`down_revision="d4e5f6a7b8c9"`): `create_contrapartidas_faps` — Cria `contrapartidas` e `faps` com seus índices.

---

### 1.4 Seeds, Startup (`app/main.py`), Domínios Geográficos e JSONs Estáticos (`public/assets/dados/`)

- **`docker/init-db.sql`**: Apenas `CREATE EXTENSION IF NOT EXISTS "uuid-ossp";` e `"pgcrypto";`.
- **`app/main.py` (lifespan)**: Executa `alembic upgrade head`, `Base.metadata.create_all`, ajustes idempotentes (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS`, `CREATE OR REPLACE VIEW planos_acao`), e **seed da rede `'demo'`** (`'Rede Piloto'`, `config={'sigla':'PILOTO','descricao':'Rede demonstrativa padrão','ies_coordenadora':'UNIVERSIDADE'}`) em `redes` e `painel_config`, sincronizando `redes -> painel_config`. Não há scripts `seed*.py` ativos no repositório.
- **`app/core/geografia.py`**: Define `CONTINENTES` (6 regiões do Edital) e `BRICS_ISO3` (11 países: `BRA`, `RUS`, `IND`, `CHN`, `ZAF`, `EGY`, `ETH`, `IRN`, `ARE`, `SAU`, `IDN`), lendo `public/assets/dados/paises.json`.
- **Tabelas/Domínios estáticos em `public/assets/dados/*.json`**:
  - `estados.json`: 27 UFs do Brasil (`id`, `sigla`, `nome`, `regiao`).
  - `municipios.json`: 5.571 municípios IBGE (`id`, `nome`, `uf`).
  - `instituicoes.json`: 112 instituições brasileiras (`sigla`, `nome`, `municipio`, `uf`) e 33 `redes`.
  - `paises.json`: 196 países (`iso2`, `iso3`, `nome`, `nome_en`, `moedas`, `regiao`, `brics`) — `listas.js` carrega 193 países IBGE no select de países.
  - `paises-regiao.json`: agrupamento ISO-3 nas 6 regiões (`africa`, `america_norte`, `america_latina_caribe`, `asia`, `europa`, `oceania`) + `brics` (11 membros).
  - `moedas.json`: 145 moedas ISO-4217 (`codigo`, `numerico`, `nome`, `paises`).
  - `ods.json`: 17 ODS da Agenda 2030 (`num`, `nome`).
  - `politicas.json`: 49 políticas públicas/estratégias nacionais do Anexo IV (`sigla`, `nome`).
  - `world-110m.json`: TopoJSON do mapa-múndi.

---
## 2. Inventário Completo de Formulários, Campos e Opções (`app/schemas/`, `cadastro-campos.js`, `form-cadastro.js`, `dimensoes-taxonomia.js` e modais/formulários em `public/`)

### 2.1 Mecânica Global de Renderização, Endpoints e Fontes Dinâmicas

- **Rotas padrão (`form-cadastro.js` / `cadastro-page.js`):**
  - Criação: `POST /api/{rede}/{colecao}` | Edição: `PUT /api/{rede}/{colecao}/{id}` | Exclusão: `DELETE /api/{rede}/{colecao}/{id}` | Leitura unitária: `GET /api/{rede}/{colecao}/{id}`
- **Sobrescritas relacionais (`resolverEndpointRelacional` em `form-cadastro.js`):**
  - `convenios`: `POST/PUT /api/cooperacao/{rede}/acordos[/{id}]`
  - `bancas_internacionais`: `POST/PUT /api/cooperacao/{rede}/bancas[/{id}]`
  - `presencas_internacionais`: `POST/PUT /api/casa/{rede}/estrangeiros[/{id}]`
  - `producao_cientifica`: `POST/PUT /api/producoes/{rede}[/{id}]`
  - `curriculo_internacional` (`variante === 'disciplina'`): `POST/PUT /api/curriculo/{rede}/disciplinas[/{id}]`
  - `curriculo_internacional` (`variante === 'curso'`): `POST/PUT /api/curriculo/{rede}/iniciativas[/{id}]`
  - `curriculo_internacional` (`variante === 'evento'`): `POST/PUT /api/casa/{rede}/eventos[/{id}]`
  - `curriculo_internacional` (`variante === 'ies'` ou `'acolhimento'`): fallback `/api/{rede}/curriculo_internacional`
- **Upload de arquivos (`tipo: 'arquivo'`):** `POST /api/upload` (`FormData`: `file`, `rede`, `categoria`).
- **Fontes dinâmicas de opções (`form-cadastro.js` + `listas.js`):**
  1. **IES** (`ies`, `instituicao_id`, `ies_origem`, `instituicao`, `ies_responsavel`, `ies_executora`, `ies_emissora`, `ies_participantes`): forçado como `select` (ou `checklist` para `ies_participantes`), populado por `obterIesDaRede()` via `GET /api/diagnostico/{rede}`, com fallback em `public/assets/dados/instituicoes.json`.
  2. **Países** (`pais`, `pais_origem`, `pais_estrangeiro`): populado por `CGT_LISTAS.paises()` (`public/assets/dados/paises.json`, 193 países IBGE).
  3. **PPGs** (`ppg_id`, `ppg`): populado por `GET /api/rede/{rede}/tema_ppgs`, filtrado pela IES selecionada (`instituicao_id` / `ies`).
  4. **Temas** (`tema_id`, `tema`, `tema_vinculado`): populado por `obterTemasDaRede()` (`CGT_ESTADO_DASH.temasRede` ou `temas`), fallback: `Biodiversidade e Sustentabilidade` ("Tema 1 — Biodiversidade e Sustentabilidade"), `Saúde Única` ("Tema 2 — Saúde Única"), `Equidade, Diversidade e Redução das Desigualdades` ("Tema 3 — Equidade, Diversidade e Redução das Desigualdades"), `Ciência e Inovação para o Desenvolvimento Sustentável` ("Tema 4 — Ciência e Inovação para o Desenvolvimento Sustentável"). (`tema_vinculado` inclui ainda `Outro / Não se aplica`).
  5. **ODS (`public/assets/dados/ods.json`, 17 itens):** `1` Erradicação da pobreza; `2` Fome zero e agricultura sustentável; `3` Saúde e bem-estar; `4` Educação de qualidade; `5` Igualdade de gênero; `6` Água potável e saneamento; `7` Energia limpa e acessível; `8` Trabalho decente e crescimento econômico; `9` Indústria, inovação e infraestrutura; `10` Redução das desigualdades; `11` Cidades e comunidades sustentáveis; `12` Consumo e produção responsáveis; `13` Ação contra a mudança global do clima; `14` Vida na água; `15` Vida terrestre; `16` Paz, justiça e instituições eficazes; `17` Parcerias e meios de implementação.
  6. **Políticas Nacionais (`public/assets/dados/politicas.json`, 49 itens):** `ANFPNS` (Agenda Nacional de Formação de Pessoal de Nível Superior), `ATIR` (Agenda Transversal de Igualdade Racial), `EPANB` (Estratégia e Planos de Ação Nacionais para a Biodiversidade), `EJSPCA` (Estratégia de Justiça e Segurança Pública para Proteção de Crianças e Adolescentes), `ENB` (Estratégia Nacional de Bioeconomia), `ENCTI` (Estratégia Nacional de Ciência, Tecnologia e Inovação), `BIM BR` (Estratégia Nacional de Disseminação do Building Information Modelling no Brasil), `ENEV-LGBT+` (Estratégia Nacional de Enfrentamento à Violência contra pessoas LGBTQIA+), `ENEC` (Estratégia Nacional de Escolas Conectadas), `ENGD` (Estratégia Nacional de Governo Digital), `ENI` (Estratégia Nacional de Inovação), `Regula Melhor` (Estratégia Nacional de Melhoria Regulatória — Regula Melhor), `ENPI` (Estratégia Nacional de Propriedade Intelectual), `ENTD-LGBT+` (Estratégia Nacional de Trabalho Digno, Educação e Geração de Renda para pessoas LGBTQIA+ vulneráveis), `NIB` (Nova Indústria Brasil), `AM+S` (Plano Amazônia+Sustentável), `PBSF` (Plano Brasil Sem Fome), `PBIA` (Plano Brasileiro de Inteligência Artificial), `Plano Clima` (Plano Clima), `PNA` (Plano Nacional de Adaptação à Mudança do Clima), `PCTIMA` (Plano de Ciência, Tecnologia e Inovação em Materiais Avançados), `PTD-MEC` (Plano de Transformação Digital do MEC), `PJNV` (Plano Juventude Negra Viva), `PNCult` (Plano Nacional da Cultura), `PNDA` (Plano Nacional de Desenvolvimento da Aquicultura), `PNEC` (Plano Nacional de Economia Circular), `PNE` (Plano Nacional de Educação), `PNEDH` (Plano Nacional de Educação em Direitos Humanos), `PNEVCA` (Plano Nacional de Enfrentamento da Violência contra Crianças e Adolescentes), `PNETE` (Plano Nacional de Erradicação do Trabalho Escravo), `PlanHab` (Plano Nacional de Habitação PlanHab — 2040), `PNPA` (Plano Nacional da Pesca Artesanal), `PNPM` (Plano Nacional de Políticas para Mulheres), `PNPPC` (Plano Nacional de Políticas para Povos Ciganos), `PNPG` (Plano Nacional de Pós-graduação), `PNTA` (Plano Nacional de Tecnologia Assistiva), `PNDPCD` (Plano Nacional dos Direitos da Pessoa com Deficiência), `NE+S` (Plano Nordeste+Sustentável), `ZPE` (Política Nacional das Zonas de Processamento de Exportação), `PNAAB` (Política Nacional de Abastecimento Alimentar), `PNAPO` (Política Nacional de Agroecologia e Produção Orgânica), `PND` (Política Nacional de Defesa e Estratégia Nacional de Defesa), `PNDR` (Política Nacional de Desenvolvimento Regional), `PNDSPCT` (Política Nacional de Desenvolvimento Sustentável dos Povos e Comunidades Tradicionais), `PNDTS` (Política Nacional de Desenvolvimento Territorial Sustentável), `PNED` (Política Nacional de Educação Digital), `PNGATI` (Política Nacional de Gestão Territorial e Ambiental de Terras Indígenas), `PNPIR` (Política Nacional de Promoção da Igualdade Racial), `PNPCTTMA` (Política Nacional para Povos e Comunidades Tradicionais de Terreiros e de Matriz Africana).
  7. **Campos `booleano`:** renderizam `<select>` com `""` (`placeholder || "Não informado"`), `"sim"` ("Sim"), `"nao"` ("Não"); se `semVazio: true`, apenas `"nao"` ("Não") e `"sim"` ("Sim").

---

### 2.2 Entidades Registradas em `cadastro-campos.js` / `form-cadastro.js` / `cadastro-page.js` (1–24)

#### 1. `orcamento` — *linha orçamentária*
- **Rotas:** `POST /api/{rede}/orcamento` | `PUT /api/{rede}/orcamento/{id}`
- **Telas:** `public/redes/orcamento/index.html`, `public/redes/cadastro.html?colecao=orcamento`
- **Campos:**
  - `escopo` (`Escopo`, `text`, opc.)
  - `nome` (`Nome`, `text`, opc.)
  - `coordenador` (`Coordenador`, `text`, opc.)
  - `papel` (`Papel`, `text`, opc.)
  - `aprovado` (`Aprovado`, `moeda`, opc.)
  - `executado` (`Executado`, `moeda`, opc.)
  - `ordem` (`Ordem`, `numero`, opc.)
  - `exercicio` (`Exercicio`, `numero`, opc.)
  - `fonte` (`Fonte`, `select`, opc.): `capes`, `fap`, `contrapartida_ies`, `internacional`, `outra`
  - `ies_tema` (`Ies tema`, `text`, opc.)
  - `instrumento_repasse` (`Instrumento repasse`, `select`, opc.): `descentralizacao_orcamentaria`, `transferencia_voluntaria`, `auxpe`, `outro`
  - `natureza_despesa` (`Natureza despesa`, `select`, opc.): `custeio`, `capital`, `missoes`, `bolsas`
  - `nivel` (`Nivel`, `select`, opc.): `comite_gestor`, `tema`, `projeto`
  - `projeto_id` (`Projeto id`, `text`, opc.)
  - `rubrica` (`Rubrica`, `select`, opc.): `missoes_trabalho`, `acoes_institucionais`, `manutencao_projetos`, `bolsas`
  - `solicitado` (`Solicitado`, `moeda`, opc.)
  - `valor_empenhado` (`Valor empenhado`, `moeda`, opc.)
  - `tema` (`Tema`, `text`, opc.)
  - `ies` (`Ies`, `select` dinâmico `obterIesDaRede()`, opc.)

#### 2. `temas` — *tema estratégico*
- **Rotas:** `POST /api/{rede}/temas` | `PUT /api/{rede}/temas/{id}`
- **Telas:** `public/redes/plano-acao/index.html`, `public/redes/cadastro.html?colecao=temas`
- **Campos (`cadastro-campos.js`):**
  - `numero` (`Numero`, `numero`, opc.), `nome` (`Nome`, `text`, opc.), `coordenador` (`Coordenador`, `text`, opc.), `ods` (`Ods`, `lista` numérico, opc.), `politicas` (`Politicas`, `lista`, opc.), `ies_participantes` (`IES participantes`, `lista`, opc.), `grandes_areas` (`Grandes areas`, `lista`, opc.), `justificativa` (`Justificativa`, `area`, opc.), `objetivos` (`Objetivos`, `area`, opc.)
- **Sobrescritas no `cadastro-page.js`:**
  - `nome` (`Nome do tema`, `text`, **obrig.**)
  - `coordenador` (`Coordenador`, `text`, opc.)
  - `ies_participantes` (`IES participantes`, `checklist` dinâmico `obterIesDaRede()`, opc.)
  - `objetivos` (`Objetivo do tema`, `area`, opc.)
  - `justificativa` (`Justificativa`, `area`, opc.)
  - `ods` (`ODS Vinculados`, `checklist` numérico — 17 itens de `ods.json`, opc.)
  - `politicas` (`Políticas Nacionais (Anexo IV)`, `checklist` — 49 itens de `politicas.json`, opc.)

#### 3. `plano_acao_pei` — *Plano Estratégico de Internacionalização (PEI / PDI)*
- **Rotas:** `POST /api/{rede}/plano_acao_pei` | `PUT /api/{rede}/plano_acao_pei/{id}`
- **Telas:** `public/redes/dimensoes/governanca/index.html`, `public/redes/cadastro.html?colecao=plano_acao_pei`
- **Campos:**
  - `ies` (`IES da rede`, `select` dinâmico `obterIesDaRede()`, **obrig.**)
  - `status` (`Status de aprovação`, `select`, **obrig.**): `Publicado e integrado ao PDI`, `Publicado (aguardando integração ao PDI)`, `Em elaboração`, `Não possui`
  - `ato_normativo` (`Ato normativo / Resolução de aprovação`, `texto`, obrig. quando `status` ∈ `["Publicado e integrado ao PDI", "Publicado (aguardando integração ao PDI)"]`)
  - `data_envio` (`Data de aprovação / publicação`, `data`, obrig. quando `status` ∈ publicados)
  - `ano_inicio` (`Ano de início da vigência`, `select`, obrig. quando `status` ∈ publicados): `2020`, `2021`, `2022`, `2023`, `2024`, `2025`, `2026`, `2027`, `2028`, `2029`, `2030`
  - `ano_fim` (`Ano de término da vigência`, `select`, obrig. quando `status` ∈ publicados): `2022`, `2023`, `2024`, `2025`, `2026`, `2027`, `2028`, `2029`, `2030`, `2031`, `2032`, `2033`, `2034`, `2035`
  - `arquivo` (`Arquivo do PEI / PDI (PDF)`, `arquivo` `application/pdf`, opc. — se `status` publicado, exige `arquivo` OU `link_publico`)
  - `link_publico` (`Link público / Repositório institucional`, `url`, opc.)
  - `eixos` (`Eixos contemplados no plano`, `checklist`, obrig. quando `status` ∈ publicados): `mobilidade` ("Mobilidade acadêmica"), `redes_pesquisa` ("Redes de pesquisa e cooperação"), `dupla_titulacao` ("Dupla titulação / Cotutela"), `casa_idiomas` ("Internacionalização em casa e idiomas"), `visitantes` ("Pesquisadores visitantes"), `producao_conjunta` ("Produção científica conjunta")
  - `metas_resumo` (`Principais metas e indicadores de internacionalização`, `area` `maxlength: 1000`, opc.)

#### 4. `governanca_ies` — *Infraestrutura Institucional da IES*
- **Rotas:** `POST /api/{rede}/governanca_ies` | `PUT /api/{rede}/governanca_ies/{id}`
- **Telas:** `public/redes/dimensoes/governanca/index.html`, `public/redes/cadastro.html?colecao=governanca_ies`
- **Campos:**
  - `ies` (`IES da rede`, `select` dinâmico `obterIesDaRede()`, **obrig.**)
  - `ano` (`Ano de referência`, `numero` `min: 2000`, **obrig.**)
  - `unidade_ri` (`Unidade de RI no organograma da IES`, `select`, **obrig.**): `sim` ("Sim"), `nao` ("Não")
  - `centro_linguistico` (`Centro de capacitação linguística`, `select`, **obrig.**): `sim` ("Sim"), `nao` ("Não")
  - `sem_recursos` (`A instituição não possui recursos e infraestrutura disponíveis para internacionalização`, `checkbox`, opc. — se marcado, desabilita/limpa `recursos`)
  - `recursos` (`Recursos e infraestrutura disponíveis`, `checklist`, opc. — validação exige `sem_recursos` marcado OU ≥1 item em `recursos` OU `recursos_descricao`): `escritorio_ri` ("Escritório de Internacionalização"), `laboratorio_linguas` ("Laboratório de línguas"), `centro_apoio` ("Centro de apoio a estrangeiros"), `coil` ("Collaborative Online International Learning (COIL)"), `plataformas` ("Plataformas e ferramentas para intercâmbio"), `repositorios` ("Repositórios e acesso a base de dados internacionais"), `prog_mobilidade` ("Programas de mobilidade internacional ofertados pela IES/IP"), `delegacoes` ("Programas de apoio a delegações internacionais"), `imersao` ("Atividades de imersão cultural"), `boas_vindas` ("Materiais de boas-vindas e instrucionais para estrangeiros")
  - `unidade_ri_arquivo` (`PDF do organograma ou ato de criação da unidade`, `arquivo` `application/pdf`, opc.)
  - `centro_linguistico_arquivo` (`PDF do ato de criação / termo do centro linguístico`, `arquivo` `application/pdf`, opc.)
  - `recursos_arquivo` (`PDF comprobatório dos recursos / regulamento`, `arquivo` `application/pdf`, opc.)
  - `recursos_descricao` (`Descrição dos recursos e infraestrutura`, `area`, opc.)
  - `ppgs_nota_5` (`Quantidade de PPGs nota 5`, `numero` `min: 0`, opc.)
  - `ppgs_nota_6` (`Quantidade de PPGs nota 6`, `numero` `min: 0`, opc.)
  - `ppgs_nota_7` (`Quantidade de PPGs nota 7`, `numero` `min: 0`, opc.)
  - `observacoes` (`Observações`, `area`, opc.)

#### 5. `dimensoes` — *indicador*
- **Rotas:** `POST /api/{rede}/dimensoes` | `PUT /api/{rede}/dimensoes/{id}`
- **Telas:** `public/redes/dimensoes/index.html`, `public/redes/cadastro.html?colecao=dimensoes`
- **Campos:** `meta` (`Meta`, `numero`, opc.), `label` (`Label`, `text`, opc.), `ies` (`Ies`, `select` dinâmico `obterIesDaRede()`, opc.), `ppg` (`Ppg`, `text`, opc.), `data_inicio` (`Data inicio`, `text`, opc.), `ordem` (`Ordem`, `numero`, opc.)

#### 6. `dimensoes_baseline` — *linha de base*
- **Rotas:** `POST /api/{rede}/dimensoes_baseline` | `PUT /api/{rede}/dimensoes_baseline/{id}`
- **Telas:** `public/redes/dimensoes/index.html`, `public/redes/cadastro.html?colecao=dimensoes_baseline`
- **Campos:** `ies` (`Ies`, `select` dinâmico `obterIesDaRede()`, opc.), `label` (`Label`, `text`, opc.), `vals` (`Vals`, `lista` numérico, opc.), `ordem` (`Ordem`, `numero`, opc.)

#### 7. `diagnostico` — *IES no diagnóstico*
- **Rotas:** `POST /api/{rede}/diagnostico` | `PUT /api/{rede}/diagnostico/{id}`
- **Telas:** `public/redes/estrutura/index.html`, `public/redes/cadastro.html?colecao=diagnostico`
- **Campos:** `sigla` (`Sigla`, `text`, opc.), `papel` (`Papel`, `select`, opc.: `coordenadora`, `associada`), `status` (`Status`, `select`, opc.: `enviado`, `pendente`), `data_envio` (`Data envio`, `text`, opc.), `ordem` (`Ordem`, `numero`, opc.), `outras_iniciativas` (`Outras iniciativas`, `text`, opc.), `periodos_apurados` (`Periodos apurados`, `lista`, opc.), `ppgs[].outros_programas_institucionais` (`lista`, opc.), `ppgs[].programas_institucionais` (`lista`, opc.), `ppgs_temas` (`lista`, opc.)

#### 8. `diagnostico_swot` — *SWOT*
- **Rotas:** `POST /api/{rede}/diagnostico_swot` | `PUT /api/{rede}/diagnostico_swot/{id}`
- **Telas:** `public/redes/cadastro.html?colecao=diagnostico_swot`
- **Campos:** `forcas` (`Forcas`, `area`, opc.), `fraquezas` (`Fraquezas`, `area`, opc.), `oportunidades` (`Oportunidades`, `area`, opc.), `ameacas` (`Ameacas`, `area`, opc.)

#### 9. `acordos_cooperacao` — *acordo de cooperação internacional*
- **Rotas:** `POST /api/{rede}/acordos_cooperacao` | `PUT /api/{rede}/acordos_cooperacao/{id}`
- **Telas:** `public/redes/cadastro.html?colecao=acordos_cooperacao`
- **Campos:**
  - `instituicao_id` (`IES da Rede`, `select` dinâmico `obterIesDaRede()`, opc.)
  - `nome_parceiro` (`Nome do Parceiro Internacional`, `text`, opc.)
  - `pais` (`País`, `text`, opc.)
  - `regiao_geografica` (`Região Geográfica`, `select`, opc.): `AFRICA`, `AMERICA_NORTE`, `AMERICA_LATINA_CARIBE`, `ASIA`, `EUROPA`, `OCEANIA`
  - `tipo_parceria` (`Tipo de Parceria`, `select`, opc.): `ACADEMICA_CIENTIFICA`, `MULTISSETORIAL_INOVACAO`
  - `tema_id` (`Tema Estratégico (Opcional)`, `text`, opc.)
  - `data_inicio` (`Data de Início`, `data`, opc.)
  - `data_fim` (`Data de Fim`, `data`, opc.)
  - `descricao` (`Descrição / Objeto`, `area`, opc.)

#### 10. `cotutelas_dupla_titulacao` — *cotutela e dupla titulação*
- **Rotas:** `POST /api/{rede}/cotutelas_dupla_titulacao` | `PUT /api/{rede}/cotutelas_dupla_titulacao/{id}`
- **Telas:** `public/redes/cadastro.html?colecao=cotutelas_dupla_titulacao`
- **Campos:**
  - `ppg_id` (`Programa de Pós-Graduação (PPG)`, `select` dinâmico `tema_ppgs`, **obrig.**)
  - `tipo_titulacao` (`Tipo de Titulação`, `select`, opc.): `COTUTELA`, `DUPLA_TITULACAO`
  - `ies_estrangeira` (`IES Estrangeira Parceira`, `text`, opc.)
  - `qtd_alunos_beneficiados` (`Qtd. Alunos Beneficiados`, `numero`, opc.)
  - `ano_referencia` (`Ano de Referência`, `numero`, opc.)
  - `instituicao_id` (`IES da Rede`, `select` dinâmico `obterIesDaRede()`, opc.)
  - `descricao` (`Descrição`, `area`, opc.)

#### 11. `bancas_internacionais` — *Banca com Participação Internacional*
- **Rotas:** `POST /api/cooperacao/{rede}/bancas` | `PUT /api/cooperacao/{rede}/bancas/{id}`
- **Telas:** `public/redes/dimensoes/cooperacao/index.html`, `public/redes/cadastro.html?colecao=bancas_internacionais`
- **Campos:**
  - `ppg_id` (`Programa de Pós-Graduação (PPG)`, `select` dinâmico `tema_ppgs`, **obrig.**)
  - `nivel` (`Nível`, `select`, **obrig.**): `Mestrado`, `Doutorado`
  - `titulo_trabalho` (`Título do Trabalho`, `texto`, **obrig.**)
  - `discente_nome` (`Nome do Discente`, `texto`, **obrig.**)
  - `membro_estrangeiro_nome` (`Membro Estrangeiro da Banca`, `texto`, **obrig.**)
  - `ies_estrangeira` (`IES Estrangeira`, `texto`, **obrig.**)
  - `pais_estrangeiro` (`País da IES Estrangeira`, `select` dinâmico `paises.json`, **obrig.**)
  - `data_defesa` (`Data da Defesa`, `data`, **obrig.**)
  - `formato` (`Formato`, `select`, **obrig.**): `Presencial`, `Remota / Videoconferência`, `Híbrida`

#### 12. `producoes_destaque` — *produção intelectual em destaque*
- **Rotas:** `POST /api/{rede}/producoes_destaque` | `PUT /api/{rede}/producoes_destaque/{id}`
- **Telas:** `public/redes/cadastro.html?colecao=producoes_destaque`
- **Campos:**
  - `tema_id` (`Tema Estratégico`, `text`, opc.)
  - `titulo` (`Título da Produção`, `text`, opc.)
  - `tipo_producao` (`Tipo de Produção`, `select`, opc.): `artigo`, `livro`, `capitulo`, `patente`, `tecnica`, `outro`
  - `is_impacto_nao_academico` (`Impacto Não-Acadêmico / Multissetorial`, `booleano`: `""`, `sim`, `nao`, opc.)
  - `instituicao_id` (`IES Indicante`, `select` dinâmico `obterIesDaRede()`, opc.)
  - `ano` (`Ano`, `numero`, opc.), `doi` (`DOI / Link`, `text`, opc.), `veiculo` (`Periódico / Editora / Veículo`, `text`, opc.), `autores` (`Autores`, `area`, opc.), `detalhes_impacto` (`Detalhes do Impacto`, `area`, opc.)

#### 13. `parceiros_nao_academicos` — *parceiro não acadêmico*
- **Rotas:** `POST /api/{rede}/parceiros_nao_academicos` | `PUT /api/{rede}/parceiros_nao_academicos/{id}`
- **Telas:** `public/redes/cadastro.html?colecao=parceiros_nao_academicos`
- **Campos:**
  - `instituicao_id` (`IES da Rede`, `select` dinâmico `obterIesDaRede()`, opc.)
  - `tema_id` (`Tema Estratégico`, `text`, opc.)
  - `nome_entidade` (`Nome da Entidade`, `text`, opc.)
  - `tipo_entidade` (`Tipo de Entidade`, `select`, opc.): `EMPRESA`, `GOVERNO`, `TERCEIRO_SETOR`, `SOCIEDADE_CIVIL`, `POLO_INOVACAO`
  - `justificativa` (`Justificativa Estratégica`, `area`, opc.), `data_inicio` (`Data de Início`, `data`, opc.), `data_fim` (`Data de Fim`, `data`, opc.)

#### 14. `producoes_impacto_sociedade` — *produção de impacto na sociedade*
- **Rotas:** `POST /api/{rede}/producoes_impacto_sociedade` | `PUT /api/{rede}/producoes_impacto_sociedade/{id}`
- **Telas:** `public/redes/dimensoes/setor-nao-academico/index.html`, `public/redes/cadastro.html?colecao=producoes_impacto_sociedade`
- **Campos (`cadastro-campos.js`):**
  - `instituicao_id` (`IES Participante`, `select` dinâmico `obterIesDaRede()`, opc.)
  - `titulo` (`Título da Produção`, `text`, opc.)
  - `tipo_producao` (`Tipo de Produção`, `select`, opc.): `patente`, `tecnica`, `artigo`, `software`, `relatorio_tecnico`, `politica_publica`, `outro`
  - `impacto_gerado` (`Impacto Gerado`, `area`, opc.), `tema_id` (`Tema Estratégico`, `text`, opc.), `nome_parceiro` (`Entidade Parceira Não Acadêmica`, `text`, opc.), `ano` (`Ano`, `numero`, opc.), `autores` (`Autores / Inventores`, `area`, opc.), `detalhes` (`Detalhes / Registros de PI`, `area`, opc.)
- **Sobrescritas em `dimensoes-taxonomia.js` (Dimensão 7, `exclusivo: true`):**
  - Torna obrigatórios: `instituicao_id`, `tipo_producao`, `tema_id` (`select` com 4 temas), `titulo`, `impacto_gerado` (`Impacto Gerado na Sociedade/Economia`); `ano`, `nome_parceiro` (`Entidade Parceira`), `autores` (`text`) opcionais; omite `detalhes`.

#### 15. `convenios` — *Acordo / Parceria Internacional*
- **Rotas:** `POST /api/cooperacao/{rede}/acordos` | `PUT /api/cooperacao/{rede}/acordos/{id}`
- **Telas:** `public/redes/dimensoes/cooperacao/index.html`, `public/redes/cadastro.html?colecao=convenios`
- **Campos:**
  - `instituicao_id` (`IES da Rede`, `select` dinâmico `obterIesDaRede()`, **obrig.**)
  - `nome_parceiro` (`Instituição Parceira`, `texto`, **obrig.**)
  - `pais` (`País`, `select` dinâmico `paises.json`, **obrig.**) — `form-cadastro.js` deriva `regiao_geografica` e `is_brics` via `paises-regiao.json` e define `tipo_parceria = 'ACADEMICA_CIENTIFICA'` por padrão.
  - `finalidade` (`Finalidade / Natureza do Acordo`, `select`, **obrig.**): `COTUTELA_DUPLA_TITULACAO` ("Cotutela / Dupla Titulação"), `MOBILIDADE` ("Mobilidade"), `PESQUISA_CONJUNTA` ("Pesquisa Conjunta"), `REDES_CONSORCIOS` ("Redes e Consórcios"), `OUTRO` ("Outro")
  - `tema_id` (`Tema Estratégico`, `select` dinâmico `obterTemasDaRede()`, opc.)
  - `data_inicio` (`Data de início`, `data`, **obrig.**)
  - `data_fim` (`Data de fim`, `data`, opc.)
  - `status` (`Status`, `select`, opc.): `ativo` ("Ativo"), `em_negociacao` ("Em negociação"), `encerrado` ("Encerrado")
  - `descricao` (`Objeto / Descrição resumida`, `area`, opc.)

#### 16. `diagnostico_mobilidade` — *Linha de Base de Mobilidade (2017–2024)*
- **Rotas:** `POST /api/{rede}/diagnostico_mobilidade` | `PUT /api/{rede}/diagnostico_mobilidade/{id}`
- **Telas:** `public/redes/dimensoes/mobilidade/index.html`, `public/redes/cadastro.html?colecao=diagnostico_mobilidade`
- **Campos:**
  - `instituicao_id` (`Instituição (IES)`, `select` dinâmico `obterIesDaRede()`, **obrig.**)
  - `continente` (`Continente`, `select`, **obrig.**): `AMERICA_NORTE` ("América do Norte"), `AMERICA_LATINA_CARIBE` ("América Latina e Caribe"), `EUROPA` ("Europa"), `ASIA` ("Ásia"), `AFRICA` ("África"), `OCEANIA` ("Oceania")
  - `tipo_fluxo` (`Sentido do Fluxo`, `select`, **obrig.**): `IN` ("IN — Entrada (estrangeiro no Brasil)"), `OUT` ("OUT — Saída (brasileiro ao exterior)")
  - `modalidade` (`Modalidade`, `text`, **obrig.**)
  - `qtd_bolsas` (`Quantidade de Bolsas`, `numero`, **obrig.**)
  - `ano_referencia` (`Ano de Referência`, `texto`, opc.)

#### 17. `mobilidade` — *movimentação*
- **Rotas:** `POST /api/{rede}/mobilidade` | `PUT /api/{rede}/mobilidade/{id}`
- **Telas:** `public/redes/cadastro.html?colecao=mobilidade`
- **Campos:**
  - `sentido` (`text`, opc.), `vinculo` (`select`, opc.: `discente`, `docente`, `tecnico`), `modalidade` (`select`, opc.: `doutorado_sanduiche`, `prof_visitante_senior`, `prof_visitante_junior`, `pos_doutorado`, `jovem_talento`, `missao`, `capacitacao`), `regiao` (`select`, opc.: `europa`, `america_latina`, `brics`, `africa`, `asia`, `america_norte`, `oceania`), `pais` (`text`, opc.), `ano` (`numero`, opc.), `nivel_alocacao` (`select`, opc.: `comite_gestor`, `tema`, `projeto`), `beneficiario_id` (`text`, opc.), `com_acordo` (`booleano`, opc.), `data_fim` (`data`, opc.), `data_inicio` (`data`, opc.), `dias` (`numero`, opc.), `finalidade` (`select`, opc.: `celebracao_parceria`, `visita_tecnica`, `visita_projeto`, `apresentacao_resultados`), `fonte_recurso` (`select`, opc.: `capes`, `fap`, `contrapartida`, `outro`), `formato` (`select`, opc.: `presencial`, `virtual`), `ies` (`select` dinâmico `obterIesDaRede()`, opc.), `mantenedora` (`area`, opc.), `projeto_id` (`text`, opc.), `recebe_diaria_outra_fonte` (`booleano`, opc.), `tipo_beneficio` (`area`, opc.), `tipo_missao` (`select`, opc.: `trabalho_internacional`, `apresentacao_resultados`, `comite_gestor`), `tema` (`text`, opc.)

#### 18. `curriculo_internacional` (5 variantes: `ies`, `disciplina`, `curso`, `evento`, `acolhimento`)
- **18a. `ies`** (`POST/PUT /api/{rede}/curriculo_internacional`): `sigla` (`text`, opc.), `ppgs` (`lista`, opc.)
- **18b. `disciplina`** (*Disciplina em Língua Estrangeira* — `POST/PUT /api/curriculo/{rede}/disciplinas[/{id}]`, tela `dimensoes/curriculo/`):
  - `instituicao_id` (`IES da Rede`, `select` dinâmico `obterIesDaRede()`, **obrig.**)
  - `ppg_id` (`Programa de Pós-Graduação (PPG)`, `select` dinâmico `tema_ppgs` filtrado por `instituicao_id`, **obrig.**)
  - `nome` (`Nome da disciplina`, `text`, **obrig.**)
  - `idioma` (`Idioma`, `select`, **obrig.**): `Inglês`, `Espanhol`, `Francês`, `Alemão`, `Italiano`, `Português (PLE)`, `Libras`, `Outro` ("Outro idioma")
  - `ano_letivo` (`Ano letivo`, `numero` `2000..2100`, **obrig.**)
  - `semestre` (`Semestre`, `select` numérico, **obrig.**): `1` ("1º Semestre"), `2` ("2º Semestre")
  - `matriculados` (`Discentes matriculados`, `numero` `min: 0`, **obrig.**)
- **18c. `curso`** (*Curso / Atividade Formativa* — `POST/PUT /api/curriculo/{rede}/iniciativas[/{id}]`, tela `dimensoes/curriculo/`):
  - `instituicao_id` (`IES da Rede`, `select` dinâmico `obterIesDaRede()`, **obrig.**)
  - `nome` (`Nome da iniciativa / curso`, `text`, **obrig.**)
  - `tipo` (`Tipo`, `select`, **obrig.**): `diversificacao_curricular` ("Diversificação Curricular"), `capacitacao_linguistica` ("Capacitação Linguística / Idiomas")
  - `data_inicio` (`Data de início`, `data`, **obrig.**)
  - `docentes` (`Docentes participantes`, `numero`, opc.), `discentes` (`Discentes participantes`, `numero`, opc.), `tecnicos` (`Técnicos participantes`, `numero`, opc.)
- **18d. `evento`** (*Evento* — `POST/PUT /api/casa/{rede}/eventos[/{id}]`, tela `dimensoes/casa/`):
  - `instituicao_id` (`IES da Rede`, `select` dinâmico `obterIesDaRede()`, **obrig.**)
  - `titulo` (`Título do evento / atividade`, `text`, **obrig.**)
  - `tipo_evento` (`Tipo de Evento`, `select`, **obrig.**): `seminario` ("Seminário"), `congresso` ("Congresso"), `conferencia` ("Conferência"), `reuniao_rede` ("Reunião da Rede"), `aula_magna` ("Aula Magna"), `coloquio` ("Colóquio")
  - `data_realizacao` (`Data de realização`, `data`, **obrig.**)
  - `publico_estimado` (`Público Total Estimado`, `numero`, opc.), `publico_internacional` (`Público Internacional`, `numero`, opc.)
  - `descricao` (`Descrição das atividades no campus`, `area`, **obrig.**)
- **18e. `acolhimento`** (*Ação de Acolhimento* — `dimensoes-taxonomia.js`, `POST/PUT /api/{rede}/curriculo_internacional` com `fixos: { registro: 'acolhimento' }`, tela `dimensoes/casa/`):
  - `titulo` (`Ação / Programa de Acolhimento`, `text`, **obrig.**)
  - `tipo` (`Tipo / Eixo`, `select`, **obrig.**): `ALJ` ("ALJ — Alojamento / Moradia"), `AUX` ("AUX — Apoio financeiro / material"), `PSI` ("PSI — Apoio psicossocial"), `PLE` ("PLE — Português para estrangeiros"), `VAM` ("VAM — Visitas e adaptação migratória / regularização")
  - `ies` (`IES da Rede`, `select` dinâmico `obterIesDaRede()`, **obrig.**)
  - `data_inicio` (`Data de início`, `data`, **obrig.**), `data_fim` (`Data de fim`, `data`, opc.), `atendidos` (`Estrangeiros atendidos`, `numero`, opc.)
  - `periodicidade` (`Periodicidade`, `select`, opc.): `continua` ("Contínua"), `semestral` ("Semestral"), `anual` ("Anual"), `pontual` ("Pontual / Eventual"), `outro` ("Outro")
  - `equipe_responsavel` (`Unidade Responsável`, `text`, opc.), `paises_representados` (`Países de origem`, `lista`, opc.), `descricao` (`Descrição`, `area`, opc.)

#### 19. `presencas_internacionais` — *Estrangeiro Presente na IES*
- **Rotas:** `POST /api/casa/{rede}/estrangeiros` | `PUT /api/casa/{rede}/estrangeiros/{id}`
- **Telas:** `public/redes/dimensoes/casa/index.html`, `public/redes/cadastro.html?colecao=presencas_internacionais`
- **Campos:**
  - `instituicao_id` (`IES da Rede`, `select` dinâmico `obterIesDaRede()`, **obrig.**)
  - `ppg_id` (`Programa de Pós-Graduação (PPG)`, `select` dinâmico `tema_ppgs`, opc. — omitido quando `exclusivo: true` em `dimensoes-taxonomia.js`)
  - `identificador` (`Identificador na IES`, `texto`, opc.)
  - `nome` (`Nome completo`, `texto`, **obrig.**)
  - `categoria` (`Categoria`, `select`, **obrig.**): `docente` ("Docente"), `pesquisador` ("Pesquisador"), `pos_graduando` ("Pós-Graduando"), `tecnico` ("Técnico")
  - `pais_origem` (`País de origem`, `select` dinâmico `paises.json`, **obrig.**)
  - `tipo_vinculo` (`Tipo de vínculo`, `select`, **obrig.**): `contratado` ("Contratado no Quadro"), `pos_doc` ("Pós-Doutorado"), `matriculado` ("Matriculado Regular"), `cooperacao_sem_bolsa` ("Cooperação sem Bolsa"), `visitante_convidado` ("Visitante Convidado"), `mobilidade_formal` ("Mobilidade Formal (Dimensão 5)"), `outro` ("Outro")
  - `is_mobilidade_formal` (`É mobilidade formal (Dimensão 5)?`, `booleano`: `""`, `sim`, `nao`, opc.)
  - `data_inicio` (`Data de início`, `data`, **obrig.**), `data_fim` (`Data de término`, `data`, opc.), `observacao` (`Observação`, `area`, opc.)

#### 20. `setor_nao_academico` — *Parceria / Acordo Intersetorial*
- **Rotas:** `POST /api/{rede}/setor_nao_academico` | `PUT /api/{rede}/setor_nao_academico/{id}`
- **Telas:** `public/redes/dimensoes/setor-nao-academico/index.html`, `public/redes/cadastro.html?colecao=setor_nao_academico`
- **Campos:**
  - `instituicao_id` (`IES da Rede`, `select` dinâmico `obterIesDaRede()`, **obrig.**)
  - `tema_id` (`Tema Estratégico`, `select`, **obrig.**): `Biodiversidade e Sustentabilidade`, `Saúde Única`, `Equidade, Diversidade e Redução das Desigualdades` ("Equidade, Diversidade e Inclusão"), `Ciência e Inovação para o Desenvolvimento Sustentável`
  - `nome_entidade` (`Nome da Entidade`, `texto`, **obrig.**)
  - `tipo_entidade` (`Classificação da Entidade`, `select`, **obrig.**): `EMPRESA` ("Empresas & Setor Produtivo"), `GOVERNO` ("Governo & Órgãos Públicos"), `SOCIEDADE_CIVIL` ("Sociedade Civil Organizada"), `POLO_INOVACAO` ("Polos de Inovação & Parques Científicos"), `TERCEIRO_SETOR` ("Terceiro Setor & Fundações")
  - `data_inicio` (`Data de Início`, `data`, opc.), `data_fim` (`Data de Fim`, `data`, opc.), `justificativa` (`Justificativa / Objeto`, `area`, **obrig.**)

#### 21. `producao_cientifica` — *Produção Intelectual em Colaboração Internacional*
- **Rotas:** `POST /api/producoes/{rede}` | `PUT /api/producoes/{rede}/{id}`
- **Telas:** `public/redes/dimensoes/producao/index.html`, `public/redes/cadastro.html?colecao=producao_cientifica`
- **Campos:**
  - `instituicao_id` (`IES de vínculo`, `select` dinâmico `obterIesDaRede()`, **obrig.**)
  - `tema_id` (`Tema estratégico da rede`, `select` dinâmico `obterTemasDaRede()`, **obrig.**)
  - `fase_projeto` (`Fase do Projeto`, `select`, **obrig.**): `EXECUCAO_VIGENCIA` ("Execução da Vigência"), `DIAGNOSTICO_2017_2024` ("Diagnóstico (2017–2024)")
  - `categoria` (`Categoria`, `select`, **obrig.**): `CIENTIFICA` ("Científica"), `TECNOLOGICA` ("Tecnológica"), `IMPACTO_SOCIEDADE` ("Impacto na Sociedade"), `DIVULGACAO` ("Divulgação Científica")
  - `subtipo` (`Subtipo / Tipo de produção`, `select`, opc.): `artigo` ("Artigo em periódico indexado"), `capitulo` ("Capítulo de livro"), `livro` ("Livro publicado"), `anais` ("Trabalho completo em anais de evento"), `patente` ("Patente / Registro de PI"), `software` ("Software / Produto tecnológico"), `outro` ("Outro")
  - `ano` (`Ano de publicação`, `numero` `2017..2031`, **obrig.**)
  - `titulo` (`Título da produção`, `texto`, **obrig.**)
  - `veiculo` (`Veículo / Periódico / Órgão de registro`, `texto`, **obrig.**)
  - `issn_isbn` (`ISSN / ISBN / Nº de registro`, `texto`, opc.)
  - `doi` (`DOI / URL`, `texto`, opc. — dispara busca OpenAlex/Crossref no evento `change`)
  - `coautores_estrangeiros` (`Coautores internacionais`, `area`, **obrig.**)
  - `possui_credito_capes` (`Possui crédito obrigatório CAPES (Código 001)?`, `booleano`, **obrig.**)
  - `is_destaque_impacto` (`Destaque de impacto na sociedade (até 3 por IES/tema)`, `booleano`, opc.)

#### 22. `beneficiarios` — *beneficiário*
- **Rotas:** `POST /api/{rede}/beneficiarios` | `PUT /api/{rede}/beneficiarios/{id}`
- **Telas:** `public/redes/cadastro.html?colecao=beneficiarios`
- **Campos:**
  - `nome` (`text`, opc.), `vinculo` (`select`, opc.: `docente`, `discente`, `tecnico`, `externo`), `ies` (`select` dinâmico `obterIesDaRede()`, opc.), `ppg` (`text`, opc.), `genero` (`select`, opc.: `masculino`, `feminino`, `outro`, `nao_informado`), `pcd` (`select`, opc.: `fisica`, `visual`, `auditiva`, `intelectual`, `multipla`), `faixa_socioeconomica` (`select`, opc.: `A`, `B`, `C`, `D-E`), `ordem` (`numero`, opc.), `aposentado` (`booleano`, opc.), `cpf` (`area`, opc.), `data_nascimento` (`data`, opc.), `email` (`area`, opc.), `endereco_brasil` (`text`, opc.), `instituicao_exterior` (`area`, opc.), `nacionalidade` (`area`, opc.), `orcid_id` (`text`, opc.), `pais_residencia` (`area`, opc.), `passaporte` (`area`, opc.), `raca_cor` (`area`, opc.), `regime_vinculo` (`select`, opc.: `efetivo_permanente`, `substituto`, `visitante`, `voluntario`, `temporario`, `aposentado`), `lattes_id` (`text`, opc.), `codigo_sucupira_ppg` (`text`, opc.), `cadastro_completo` (`booleano`, opc.), `origem` (`text`, opc.), `criado_por_pedido` (`text`, opc.)

#### 23. `bolsas` — *bolsa* (nota: `cadastro-page.js` delega para `bolsa-novo.js`)
- **Rotas:** `POST /api/{rede}/bolsas` | `PUT /api/{rede}/bolsas/{id}`
- **Campos (`cadastro-campos.js`):**
  - `origem_registro` (`select`, opc.: `MANUAL_EXTERNO`, `SISTEMA_PEDIDOS`), `beneficiario_nome` (`text`, opc.), `beneficiario_id` (`text`, opc.), `tipo` (`text`, opc.), `data_inicio` (`data`, opc.), `data_fim` (`data`, opc.), `agencia` (`text`, opc.), `ambito` (`select`, opc.: `comite_gestor`, `tema`, `projeto`), `data_chegada_destino` (`data`, opc.), `data_prevista_defesa` (`data`, opc.), `data_primeira_matricula` (`data`, opc.), `data_retorno_brasil` (`data`, opc.), `destino` (`select`, opc.: `exterior`, `brasil`), `edital_interno_id` (`text`, opc.), `exercicio` (`numero`, opc.), `idioma_atividades` (`text`, opc.), `ies_anfitria` (`area`, opc.), `instituicao_destino` (`area`, opc.), `interacoes_previas_coorientador` (`lista`, opc.), `moeda` (`area`, opc.), `pais_destino` (`area`, opc.), `projeto_id` (`text`, opc.), `situacao` (`select`, opc.: `implementada`, `suspensa`, `cancelada`, `desistencia`, `retorno_antecipado`, `encerrada`, `prestacao_pendente`), `tema` (`text`, opc.), `ies` (`select` dinâmico `obterIesDaRede()`, opc.)

#### 24. `propriedade_intelectual` — *ativo de PI*
- **Rotas:** `POST /api/{rede}/propriedade_intelectual` | `PUT /api/{rede}/propriedade_intelectual/{id}`
- **Telas:** `public/redes/dimensoes/producao/index.html`, `public/redes/cadastro.html?colecao=propriedade_intelectual`
- **Campos:**
  - `tipo` (`select`, opc.: `patente_invencao`, `modelo_utilidade`, `desenho_industrial`, `programa_computador`, `cultivar`, `topografia`, `marca`)
  - `titulo` (`text`, opc.), `numero_deposito` (`text`, opc.), `data_deposito` (`data`, opc.), `orgao` (`text`, opc.), `pais` (`text`, opc.), `projeto_id` (`text`, opc.)
  - `status` (`select`, opc.: `depositado`, `concedido`, `licenciado`, `comercializado`)
  - `vantagens_auferidas` (`text`, opc.), `data_comunicacao_capes` (`data`, opc.), `ies` (`select` dinâmico `obterIesDaRede()`, opc.)

#### 25. `comunicacao` — *Ação de Comunicação e Divulgação*
- **Rotas:** `POST /api/{rede}/comunicacao` | `PUT /api/{rede}/comunicacao/{id}`
- **Telas:** `public/redes/dimensoes/governanca/index.html`, `public/redes/cadastro.html?colecao=comunicacao`
- **Campos:**
  - `titulo` (`Título da publicação / ação`, `text`, **obrig.**)
  - `tipo` (`Tipo de publicação`, `select`, **obrig.**): `noticia` ("Notícia"), `materia` ("Matéria"), `post_social` ("Post em rede social"), `video` ("Vídeo"), `podcast` ("Podcast"), `newsletter` ("Boletim / Newsletter"), `infografico` ("Infográfico"), `outro` ("Outro")
  - `canal` (`Canal de divulgação`, `text`, **obrig.**)
  - `ies` (`IES responsável`, `select` dinâmico `obterIesDaRede()`, **obrig.**)
  - `data` (`Data de veiculação`, `data`, **obrig.**)
  - `idioma` (`Idioma`, `select`, **obrig.**): `portugues` ("Português"), `ingles` ("Inglês"), `espanhol` ("Espanhol"), `bilingue` ("Bilíngue / Multilíngue"), `outro` ("Outro")
  - `link` (`Link da publicação / comprovação`, `url`, opc.)
  - `cita_capes` (`Menção explícita à CAPES`, `booleano`, opc.)
  - `autor` (`Autor / Responsável`, `text`, opc.)
  - `destaque` (`Destaque no portal institucional`, `booleano`, opc.)
  - `resumo` (`Resumo / descrição da divulgação`, `area` `rows: 4`, opc.)

#### 26. `comunicacao_ppgs` — *Página do Programa de Pós-Graduação em Língua Estrangeira*
- **Rotas:** `POST /api/{rede}/comunicacao_ppgs` | `PUT /api/{rede}/comunicacao_ppgs/{id}`
- **Telas:** `public/redes/dimensoes/curriculo/index.html`, `public/redes/cadastro.html?colecao=comunicacao_ppgs`
- **Campos:**
  - `ies` (`IES da Rede`, `select` dinâmico `obterIesDaRede()`, **obrig.**)
  - `ppg` (`Programa de Pós-Graduação (PPG)`, `select` dinâmico `tema_ppgs` filtrado por `ies`, **obrig.**)
  - `nota` (`Nota CAPES`, `select`, **obrig.**, auto-sincronizada pelo PPG): `3`, `4`, `5`, `6`, `7`
  - `idiomas` (`Idiomas Disponíveis`, `checklist`, **obrig.**): `Inglês`, `Espanhol`, `Francês`, `Outro(s)` — campo condicional `idioma_outro` (`text`) exibido quando `Outro(s)` está marcado
  - `link` (`Link da Página Traduzida`, `url`, **obrig.**)
  - `traducao_verificada_em` (`Data da Verificação`, `data` `maxHoje: true`, **obrig.**)
  - `situacao_pagina` (`Situação da Página`, `select`, **obrig.**): `Publicada e Ativa`, `Em Atualização de Conteúdo`, `Em Processo de Tradução`
  - `observacoes` (`Conteúdos Disponibilizados / Observações`, `area` `maxlength: 500`, opc.)

#### 27. `riscos` — *Risco Institucional*
- **Rotas:** `POST /api/{rede}/riscos` | `PUT /api/{rede}/riscos/{id}`
- **Telas:** `public/redes/dimensoes/governanca/index.html`, `public/redes/cadastro.html?colecao=riscos`
- **Campos:**
  - `titulo` (`Descrição do risco`, `text`, **obrig.**)
  - `categoria` (`Categoria`, `select`, **obrig.**): `Operacional e Sistêmico`, `Contextual e Ambiental`, `Orçamentário e Financeiro`, `Logístico e Migratório`, `Acadêmico e Institucional`
  - `probabilidade` (`Probabilidade`, `select`, **obrig.**): `baixa` ("Baixa"), `media` ("Média"), `alta` ("Alta")
  - `impacto` (`Impacto`, `select`, **obrig.**): `baixo` ("Baixo"), `medio` ("Médio"), `alto` ("Alto")
  - `responsavel` (`Instância / Responsável`, `text`, **obrig.**)
  - `status` (`Status`, `select`, **obrig.**): `identificado` ("Identificado"), `em_monitoramento` ("Em monitoramento"), `mitigado` ("Mitigado"), `ocorrido_contingencia` ("Ocorrido / Em contingência")
  - `mitigacao` (`Ação / Estratégia de mitigação`, `area` `rows: 4`, **obrig.**)

#### 28. `afastamentos` — *Afastamento / Concessão*
- **Rotas:** `POST /api/{rede}/afastamentos` | `PUT /api/{rede}/afastamentos/{id}`
- **Telas:** `public/redes/dimensoes/mobilidade/index.html`, `public/redes/cadastro.html?colecao=afastamentos`
- **Campos:**
  - `beneficiario` (`Nome do Beneficiário`, `texto`, **obrig.**)
  - `ies` (`IES de Vínculo`, `select` dinâmico `obterIesDaRede()`, **obrig.**)
  - `vinculo_tipo` (`Vínculo Funcional / Acadêmico`, `select`, **obrig.**): `Docente Permanente`, `Pesquisador`, `Discente de Doutorado`, `Discente de Mestrado`, `Técnico Administrativo`
  - `modalidade` (`Modalidade da Concessão`, `select`, **obrig.**): `Doutorado Sanduíche no Exterior` ("Doutorado Sanduíche no Exterior (OUT)"), `Professor Visitante no Exterior (PVE)` ("Professor Visitante no Exterior - PVE (OUT)"), `Capacitação / Curta Duração` ("Capacitação / Curta Duração (OUT)"), `Doutorado Pleno no Exterior` ("Doutorado Pleno no Exterior (OUT)"), `Pós-Doutorado no Exterior` ("Pós-Doutorado no Exterior (OUT)"), `Professor Visitante no Brasil (PVB)` ("Professor Visitante no Brasil - PVB (IN)"), `Doutorado Sanduíche no Brasil` ("Doutorado Sanduíche no Brasil (IN)"), `Pós-Doutorado no Brasil` ("Pós-Doutorado no Brasil (IN)"), `Jovem Talento no Brasil` ("Jovem Talento no Brasil (IN)"), `Cátedra / Pesquisador Visitante` ("Cátedra / Pesquisador Visitante (IN)")
  - `destino` (`Destino / País`, `texto`, **obrig.**)
  - `autorizacao_capes` (`Termo de Outorga / Portaria CAPES`, `texto`, opc.)
  - `data_inicio` (`Data de Início`, `data`, **obrig.**)
  - `data_fim` (`Data de Fim`, `data`, opc.)
  - `motivo` (`Finalidade / Missão Detalhada`, `texto`, opc.)
  - `data_solicitacao` (`Data da Solicitação Formal`, `data`, opc.)

#### 29. `bolsas_cotas` — *cota de bolsa*
- **Rotas:** `POST /api/{rede}/bolsas_cotas` | `PUT /api/{rede}/bolsas_cotas/{id}`
- **Telas:** `public/redes/cadastro.html?colecao=bolsas_cotas`
- **Campos:** `ano` (`numero`), `modalidade` (`text`), `destino` (`select`: `exterior`, `brasil`), `duracao_meses` (`numero`), `quantidade` (`numero`), `valor_unitario` (`moeda`), `valor_total` (`moeda`), `valor_original_aprovado` (`moeda`), `alocacao_instancia` (`select`: `comite_gestor`, `tema`, `projeto`), `alocacao_tema` (`text`), `alocacao_projeto_id` (`text`), `ies` (`select` dinâmico `obterIesDaRede()`), `tema` (`text`), `projeto_id` (`text`) — todos opcionais.

#### 30. `editais_internos` — *Chamada Interna de Mobilidade*
- **Rotas:** `POST /api/{rede}/editais_internos` | `PUT /api/{rede}/editais_internos/{id}`
- **Telas:** `public/redes/dimensoes/mobilidade/index.html`, `public/redes/cadastro.html?colecao=editais_internos`
- **Campos:**
  - `numero` (`Número do Edital`, `text`, **obrig.**)
  - `titulo` (`Título da Chamada`, `text`, **obrig.**)
  - `ies_emissora` (`IES Emissora`, `select` dinâmico `obterIesDaRede()`, **obrig.**)
  - `tipo_fluxo` (`Sentido do Fluxo`, `select`, **obrig.**): `OUT` ("Saída (OUT)"), `IN` ("Entrada (IN)")
  - `publico_alvo` (`Modalidade (CAPES-Global)`, `select`, **obrig.**, filtrada dinamicamente por `tipo_fluxo`):
    - Se `OUT`: `Doutorado Sanduíche`, `Professor Visitante Júnior`, `Professor Visitante Sênior`, `Capacitação de Curta Duração`
    - Se `IN`: `Professor Visitante no Brasil`, `Jovem Talento com Experiência no Exterior`, `Pós-Doutorado com Experiência no Exterior`, `Doutorado Sanduíche no Brasil`
  - `vagas` (`Cotas / Vagas`, `numero`, **obrig.**), `data_publicacao` (`Publicação`, `data`, opc.), `data_resultado` (`Resultado`, `data`, opc.), `link` (`Link do Edital`, `url`, opc.)

#### 31. `documentos` — *documento*
- **Rotas:** `POST /api/{rede}/documentos` | `PUT /api/{rede}/documentos/{id}`
- **Telas:** `public/redes/relatorios/index.html`, `public/redes/cadastro.html?colecao=documentos`
- **Campos:**
  - `escopo` (`select`, opc.: `ies`, `bolsa`, `projeto`, `rede`), `vinculo_id` (`text`, opc.)
  - `tipo` (`select`, opc.: `oficio_autoridade_maxima`, `plano_estrategico_internacionalizacao`, `formulario_ingles`, `carta_apoio_fap`, `comprovante_chegada`, `apolice_seguro`, `comprovante_matricula`, `comprovante_retorno`, `relatorio_final`, `certidao_movimentos_migratorios`, `diploma`, `parecer_orientador`, `outro`)
  - `etapa` (`select`, opc.: `inscricao`, `implementacao`, `chegada`, `retorno`, `intersticio`, `renovacao`)
  - `obrigatorio_para` (`select`, opc.: `coordenadora`, `associada`, `todas`)
  - `prazo` (`data`, opc.), `data_envio` (`data`, opc.)
  - `status` (`select`, opc.: `pendente`, `enviado`, `aceito`, `recusado`)
  - `arquivo` (`arquivo`, opc.), `ies` (`select` dinâmico `obterIesDaRede()`, opc.)

#### 32. `relatorios` — *relatório*
- **Rotas:** `POST /api/{rede}/relatorios` | `PUT /api/{rede}/relatorios/{id}`
- **Telas:** `public/redes/relatorios/index.html`, `public/redes/cadastro.html?colecao=relatorios`
- **Campos:**
  - `tipo` (`select`, opc.: `relatorio_anual`, `avaliacao_intermediaria`, `avaliacao_final`, `relatorio_tecnico_parcial`, `relatorio_tecnico_final`, `prestacao_contas_anual`, `prestacao_contas_final`, `solicitacao_avulsa`)
  - `escopo` (`select`, opc.: `rede`, `ies`, `tema`, `projeto`, `bolsa`), `vinculo_id` (`text`, opc.), `ano_referencia` (`numero`, opc.), `prazo` (`data`, opc.), `data_envio` (`data`, opc.), `protocolo_sei` (`text`, opc.), `arquivo` (`arquivo`, opc.)
  - `status` (`select`, opc.: `pendente`, `enviado`, `em_analise`, `aprovado`, `com_pendencia`)
  - `justificativa_nao_execucao` (`area`, opc.), `parecer_capes` (`area`, opc.), `pendencias` (`text`, opc.), `ies` (`select` dinâmico `obterIesDaRede()`, opc.)

#### 33. `termos` — *termo*
- **Rotas:** `POST /api/{rede}/termos` | `PUT /api/{rede}/termos/{id}`
- **Telas:** `public/redes/instrumentos/index.html`, `public/redes/estrutura/index.html`, `public/redes/cadastro.html?colecao=termos`
- **Campos:**
  - `tipo` (`select`, opc. — **obrig.** em `configuracoes.js`): `adesao_coordenadora`, `adesao_associada`, `outorga_projeto`, `outorga_bolsista_exterior`, `outorga_bolsista_brasil`, `outorga_rede`
  - `numero_processo` (`text`, opc.), `parte_tipo` (`select`, opc.: `ies`, `beneficiario`, `projeto`)
  - `parte_id` (`text` — `select` em `configuracoes.js`, condicional `visivelQuando: { campo: 'tipo', valor: 'adesao_associada' }`, opc.)
  - `data_assinatura` (`data`, opc.), `local_assinatura` (`text`, opc.), `vigencia_inicio` (`data`, opc.), `vigencia_fim` (`data`, opc.), `data_envio_capes` (`data`, opc.), `arquivo_assinado` (`arquivo` máx 1 MB, opc.), `codigo_validacao_capes` (`text`, opc.)
  - `status` (`select`, opc.: `pendente`, `assinado`, `enviado`, `vigente`, `encerrado`)
  - `ies` (`select` dinâmico `obterIesDaRede()`, opc.)

#### 34. `despesas` — *despesa*
- **Rotas:** `POST /api/{rede}/despesas` | `PUT /api/{rede}/despesas/{id}`
- **Telas:** `public/redes/orcamento/index.html`, `public/redes/cadastro.html?colecao=despesas`
- **Campos:**
  - `data_despesa` (`data`, opc.), `declaracao_ausencia_parentesco` (`booleano`, opc.), `forma_pagamento` (`select`, opc.: `compra_credito`, `saque`, `boleto_gru`, `ted`), `numero_comprovante` (`text`, opc.), `subtipo_despesa` (`area`, opc.), `tipo_despesa` (`select`, opc.: `custeio`, `capital`, `devolucao`), `projeto_id` (`text`, opc.), `tema` (`text`, opc.), `ies` (`select` dinâmico `obterIesDaRede()`, opc.), `pedido_id` (`text`, opc.)

#### 35. `repasses` — *repasse*
- **Rotas:** `POST /api/{rede}/repasses` | `PUT /api/{rede}/repasses/{id}`
- **Telas:** `public/redes/orcamento/index.html`, `public/redes/cadastro.html?colecao=repasses`
- **Campos:**
  - `numero_auxpe` (`text`, opc.), `numero_processo` (`text`, opc.)
  - `situacao` (`select`, opc.: `em_preenchimento`, `em_analise`, `em_diligencia`, `inadimplente`, `aprovado`, `aprovado_com_ressalva`, `concluido`, `cobranca_administrativa`, `em_cadastramento`, `em_execucao`, `rco_em_analise`, `arquivado`)
  - `tipo_instrumento` (`select`, opc.: `auxpe`, `ted`, `convenio`)
  - `ies` (`select` dinâmico `obterIesDaRede()`, opc.)

#### 36. `contrapartidas` — *contrapartida*
- **Rotas:** `POST /api/{rede}/contrapartidas` | `PUT /api/{rede}/contrapartidas/{id}`
- **Telas:** `public/redes/orcamento/index.html`, `public/redes/cadastro.html?colecao=contrapartidas`
- **Campos:**
  - `ies` (`select` dinâmico `obterIesDaRede()`, opc.), `tipo` (`select`, opc.: `temas_internacionais_letivas`, `paginas_ppg_outros_idiomas`, `treinamento_capacitacao`, `acolhimento_visitantes`, `compartilhamento_capacitacao_linguistica`, `financeira`, `infraestrutura`, `pessoal`, `manutencao`), `descricao` (`area`, opc.), `valor_estimado` (`moeda`, opc.), `exercicio` (`numero`, opc.), `responsavel` (`text`, opc.), `status` (`select`, opc.: `ofertada`, `em_execucao`, `cumprida`, `nao_cumprida`), `comprovacao` (`text`, opc.), `arquivo` (`arquivo`, opc.)

#### 37. `faps` — *adesão de FAP*
- **Rotas:** `POST /api/{rede}/faps` | `PUT /api/{rede}/faps/{id}`
- **Telas:** `public/redes/orcamento/index.html`, `public/redes/cadastro.html?colecao=faps`
- **Campos:**
  - `fap` (`text`, opc.), `ies_beneficiaria` (`text`, opc.), `itens_fomentados` (`lista`, opc.), `valor_estimado` (`moeda`, opc.), `valor_repassado` (`moeda`, opc.), `valor_executado` (`moeda`, opc.), `exercicio` (`numero`, opc.), `status` (`select`, opc.: `negociacao`, `vigente`, `encerrado`), `ies` (`select` dinâmico `obterIesDaRede()`, opc.)

#### 38. `reunioes` — *reunião*
- **Rotas:** `POST /api/{rede}/reunioes` | `PUT /api/{rede}/reunioes/{id}`
- **Telas:** `public/redes/cadastro.html?colecao=reunioes`
- **Campos:**
  - `instancia` (`select`, opc.: `comite_gestor`, `comite_administrativo`, `coordenacao_tema`), `data` (`data`, opc.), `primeira_reuniao` (`booleano`, opc.), `pauta` (`area`, opc.), `participantes` (`lista`, opc.), `deliberacoes` (`area`, opc.), `arquivo_ata` (`arquivo`, opc.), `data_envio_capes` (`data`, opc.), `ies` (`select` dinâmico `obterIesDaRede()`, opc.)

#### 39. `governanca` — *Plano de Governança da Rede*
- **Rotas:** `POST /api/{rede}/governanca` | `PUT /api/{rede}/governanca/{id}`
- **Telas:** `public/redes/dimensoes/governanca/index.html`, `public/redes/cadastro.html?colecao=governanca`
- **Campos:**
  - `responsabilidades_comite_gestor` (`Responsabilidades do Comitê Gestor`, `area`, **obrig.**)
  - `responsabilidades_comite_administrativo` (`Responsabilidades do Comitê Administrativo`, `area`, **obrig.**)
  - `responsabilidades_coordenadores_tema` (`Responsabilidades dos Coordenadores de Temas Estratégicos`, `area`, opc.)
  - `estrategias` (`Estratégias de inclusão, redução de assimetrias, gestão e compartilhamento`, `area`, **obrig.**)
  - `estrategias_comunicacao_divulgacao` (`Estratégias para comunicação e divulgação`, `area`, **obrig.**)
  - `controle_monitoramento` (`Controle e monitoramento`, `area`, **obrig.**)
  - `gestao_riscos_estrategia` (`Estratégia de gestão de riscos`, `area`, **obrig.**)
  - `justificativa_composicao_rede` (`Justificativa da composição da Rede`, `area`, opc.)
  - `distribuicao_equitativa` (`Distribuição equitativa de recursos`, `area`, **obrig.**)

#### 40. `planos` — *Ação do Plano de Ação*
- **Rotas:** `POST /api/{rede}/planos` | `PUT /api/{rede}/planos/{id}`
- **Telas:** `public/redes/plano-acao/index.html`, `public/redes/cadastro.html?colecao=planos`
- **Campos:**
  - `tema` (`Tema Estratégico`, `select` dinâmico `obterTemasDaRede()`, **obrig.** — movido para `fixos` se `?tema=` na URL)
  - `titulo` (`Título da Ação`, `texto`, **obrig.**)
  - `ies` (`IES Responsável`, `select` dinâmico `obterIesDaRede()`, opc.)
  - `tipo` (`Tipo de Ação`, `select`, opc.): `pesquisa`, `projeto_pesquisa`, `ensino`, `extensao`, `missao_tecnica`, `workshop`, `processo_seletivo`, `publicacao`, `edital_interno`, `outro`
  - `reduz_assimetrias` (`Redução de Assimetrias Regionais`, `booleano` `semVazio: true`: `nao`, `sim`, opc.)
  - `data_inicio` (`Início`, `data`, opc.), `data_fim` (`Término Previsto`, `data`, opc.)
  - `prazo` (`Prazo`, `data`, opc., `somenteEdicao: true`)
  - `status` (`Situação`, `select`, opc., `somenteEdicao: true`): `planejado`, `em_planejamento`, `em_andamento`, `em_execucao`, `concluido`, `cancelado`
  - `responsavel` (`Responsável`, `texto`, opc., `somenteEdicao: true`)
  - `orcamento` (`Orçamento Previsto`, `moeda`, opc., `somenteEdicao: true`)
  - `progresso` (`Progresso (%)`, `numero` `0..100`, opc., `somenteEdicao: true`)
  - `descricao` (`Descrição da Ação`, `area`, opc.)
  - `justificativa_nao_execucao` (`Justificativa de Não Execução`, `area`, `somenteEdicao: true` — torna-se visível e **obrig.** quando `status === 'cancelado'` OU (`progresso < 100` e `status` ∉ `['planejado', 'em_planejamento']`))
  - `ods` (`ODS Vinculados`, `checklist` numérico — 17 itens de `ods.json`, opc.)
  - `politicas` (`Políticas Nacionais (Anexo IV)`, `checklist` — 49 itens de `politicas.json`, opc.)
  - `indicadores` (`Indicadores & Metas`, `linhas`, opc.) — subcolunas: `nome` (`text`), `natureza` (`select`: `quantitativo`, `qualitativo`), `unidade` (`text`), `situacao_atual` (`text`), `meta_intermediaria` (`text`), `meta_final` (`text`), `valor` (`numero`, `somenteEdicao: true`)

#### 41. `projetos` (construído dinamicamente em `cadastro-page.js` e `plano-acao.js`)
- **Rotas:** `POST /api/{rede}/projetos` | `PUT /api/{rede}/projetos/{id}`
- **Telas:** `public/redes/plano-acao/index.html`, `public/redes/cadastro.html?colecao=projetos`
- **Campos:**
  - `tema` (`Tema Estratégico`, `select` dinâmico `temas`, **obrig.** — omitido se `?tema=`)
  - `nome` (`Nome do projeto`, `text`, **obrig.**)
  - `plano_id` (`Ação Vinculada`, `select` dinâmico `planos`, exibido apenas se houver planos, opc.)
  - `ies` (`IES Executora`, `select` dinâmico `obterIesDaRede()`, opc.)
  - `data_inicio` (`Início`, `data`, opc.), `data_fim` (`Término Previsto`, `data`, opc.), `descricao` (`Descrição`, `area`, opc.), `ppgs` (`PPGs Vinculados`, `lista`, opc.)
  - `metas` (`Metas Quantitativas`, `linhas`, opc.) — subcolunas: `nome` (`text`), `unidade` (`text`), `meta_2ano` (`numero`), `meta_5ano` (`numero`)

---

### 2.3 Formulários e Modais Avulsos (`public/redes/**/*.html` e `controllers/*.js`)

1. **Auth / Gate / Plataforma (`index.html`, `gate.js`, `plataforma/index.html`, `plataforma.js`):**
   - **Login Admin (`#login-admin-modal` / `#form-login-admin`, `#cgt-gate-admin-form`, `#pl-login-form`):** `POST /api/auth/login-admin` (`LoginAdminPayload`). Campos: `usuario` (`text`, **obrig.**), `senha` (`password`, **obrig.**), `rede` (`"demo"`). Login Google usa `POST /api/auth/google` (`credential`, `rede`).
   - **Nova Rede (`#pl-nova` / `#pl-form` em `plataforma.js`):** `POST /api/functions/criarRede` (`CriarRedePayload`). Campos: `rede` (`text`, **obrig.**, slug `^[a-z0-9][a-z0-9-]{1,38}$`), `sigla` (`text`, **obrig.**), `ies_coordenadora` (`text`, **obrig.**), `contrato_inicio` (`text`/`date`, opc.), `contrato_fim` (`text`/`date`, **obrig.** > início), `admin_email` (`email`, **obrig.**).
   - **Adicionar Comitê Administrativo (`.pl-form-ca`):** `POST /api/functions/cadastrarMembro`. Campo: `email` (`email`, **obrig.**).
   - **Responder Chamado (`.pl-ch-resolver`):** `PUT /api/__global__/chamados/{id}`. Campo: `resposta` (`textarea`, `maxlength=2000`, opc.).

2. **Suporte Flutuante (`#sp-painel` / `.sp-form` em `suporte.js` — global):**
   - **Rota:** `POST /api/__global__/chamados`. Campo: `texto` (`#sp-texto`, `textarea`, `maxlength=2000`, **obrig.**) + metadados automáticos (`tipo: 'suporte'`, `situacao: 'aberto'`, `uid`, `email`, `nome`, `url`, `rede`, `papel`, `ies`).

3. **Indicação de Comitê Gestor (`#cgp-form` em `comite-gestor/index.html` + `comite-gestor.js`):**
   - **Rotas:** `POST /api/upload` -> `POST /api/functions/solicitarComiteGestor` (`SolicitarComiteGestorPayload`).
   - **Campos:** `papel` (`radio`, **obrig.**: `comite_gestor`, `comite_administrativo`), `cargo` (`radio`, **obrig.**: `pro_reitor_ppg`, `responsavel_ri`, `outro`), `nome` (`text`, **obrig.**), `vinculo` (`text`, **obrig.**), `email` (`email`, **obrig.**), `telefone` (`tel`, **obrig.**), `documento_tipo` (`select`, **obrig.**: `declaracao_chefia`, `portaria_designacao`, `outro`), `documento_arquivo` (`file` PDF/imagem máx 10 MB, **obrig.**).

4. **Meus Dados (`#md-form-dados` em `meus-dados/index.html` + `meus-dados.js`):**
   - **Rota:** `PUT /api/membros/{rede}/meus-dados` (`MeusDadosPayload`).
   - **Campos:** `nome` (`text`, **obrig.**), `cargo` (`text`, **obrig.**), `ppg` (`#md-select-ppg`, `select` dinâmico `tema_ppgs` filtrado por `ies`, **obrig.** se `representante_ppg`), `orcid` (`text`, opc.), `lattes` (`url`, opc.).

5. **Estrutura da Rede (`estrutura/index.html` + `configuracoes.js` + `membros-ui.js`):**
   - **Editar Vigência (`#cf-modal-vigencia` / `#cf-vigencia-form`):** `POST /api/functions/definirVigencia`. Campos: `inicio` (`MM/AAAA`, **obrig.**), `fim` (`MM/AAAA`, **obrig.** ≥ início).
   - **Envelope e Rateio Orçamentário (`#cf-modal-orcamento` / `form.cf-orc`):** `POST/PUT /api/rede/{rede}/orcamentos[/{id}]`. Campos do envelope: `.cf-orc-total` (`text` moeda, **obrig.**), `.cf-orc-fonte` (`select`, **obrig.**: `capes`, `cnpq`, `fapeg`, `fap`, `outra`), `.cf-orc-fonte-nome` (`text`, obrig. se `fap`/`outra`), `.cf-orc-exercicio` (`hidden`). Linhas dinâmicas: `.cf-orc-tema` (`select` temas), `.cf-orc-ano` (`select` anos da vigência), `.cf-orc-valor` (`text` moeda), `.cf-orc-rubrica` (`select`: `missoes_trabalho`, `acoes_institucionais`, `manutencao_projetos`, `bolsas`).
   - **Editar IES (`#cf-modal-ies`):** `PUT /api/{rede}/diagnostico/{id}`. Campo: `papel` (`select`, **obrig.**: `coordenadora`, `associada`).
   - **Editar Tema (`#cf-modal-tema`):** `PUT /api/{rede}/temas/{id}`. Campos: `nome` (`text`, **obrig.**), `coordenador` (`text`, opc.).
   - **Vincular PPG a Tema (`#modal-tema-ppg` / `#form-tema-ppg`):** `POST /api/rede/{rede}/tema_ppgs`. Campos: `tema_nome` (`select` temas, **obrig.**), `ies` (`select` IES, **obrig.**), `codigo_ppg` (`text`, **obrig.**), `nome_ppg` (`text`, **obrig.**), `nota` (`select`, **obrig.**: `3`, `4`, `5`, `6`, `7`).
   - **Cadastrar/Editar Membro (`#mb-modal-cadastro` / `#mb-form` em `membros-ui.js`):** `POST /api/functions/cadastrarMembro` ou `POST /api/functions/alterarMembro`.
     - Criação: `email` (`email`, **obrig.**), `ies_origem` (`select`/`text` readonly, **obrig.**), `funcao_rede` (`select`, **obrig.**: `comite_gestor_prpg`, `comite_gestor_ri`, `comite_administrativo`, `coord_tema`, `representante_ppg`), `tema_id` (`select` temas, obrig. quando `funcao_rede === 'coord_tema'`).
     - Edição (`.mb-somente-edicao`): `nome` (`text`), `cargo` (`text`), `data_inicio` (`date`), `ppg` (`text`, visível se `representante_ppg`), `lattes` (`url`), `orcid` (`text`), `documento_tipo` (`select`: `ata_cg`, `portaria`, `oficio`, `termo_posse`, `designacao`, `outro`), `documento_arquivo` (`file` PDF/imagem máx 10 MB, obrig. se `documento_tipo` selecionado).
   - **Encerrar Mandato de Membro (`#mb-modal-encerrar` / `#mb-form-encerrar`):** `POST /api/functions/desativarMembro`. Campos: `data_fim` (`date`, **obrig.**), `motivo_saida` (`text`, **obrig.**).

6. **Orçamento — Contrapartidas e FAPs (`orcamento/index.html` + `orcamento.js`):**
   - **Contrapartida (`#modal-contrapartida` / `#form-contrapartida`):** `POST /api/upload` -> `POST /api/orcamento/{rede}/contrapartidas`. Campos: `ies` (`select` IES, **obrig.**), `tipo` (`select`, **obrig.**: `apoio_institucional`, `infraestrutura`, `pessoal`, `capacitacao_linguistica`, `letivas_internacionais`, `bolsas_auxilios`, `outro`), `descricao` (`textarea`, **obrig.**), `valor_estimado` (`number`, **obrig.**), `exercicio` (`number`, **obrig.**), `responsavel` (`text`, opc.), `status` (`select`, **obrig.**: `ofertada`, `em_execucao`, `cumprida`, `nao_cumprida`), `comprovacao` (`textarea`, opc.), `arquivo` (`file`, opc.).
   - **Aporte FAP (`#modal-fap` / `#form-fap`):** `POST /api/orcamento/{rede}/faps`. Campos: `fap` (`text`, **obrig.**), `ies_beneficiaria` (`select` IES, **obrig.**), `itens_fomentados` (`text`, opc.), `valor_estimado` (`number`, **obrig.**), `valor_repassado` (`number`, opc.), `valor_executado` (`number`, opc.), `exercicio` (`number`, **obrig.**), `status` (`select`, **obrig.**: `vigente`, `negociacao`, `encerrado`).

7. **Solicitação de Custeio — Missões e Manutenção (`#pn-modal` / `#pn-form` em `pedido-novo.js`):**
   - **Rotas:** `POST /api/upload` -> `POST /api/mobilidade/{rede}/missoes` (quando `rubrica === 'missoes_trabalho'` e envio) ou `POST/PUT /api/{rede}/pedidos[/{id}]`.
   - **Campos comuns:** `ano` (`select`, **obrig.**), `tema` (`select`, **obrig.**), `plano_acao` (`select`, **obrig.**), `rubrica` (`radio` cards, **obrig.**: `missoes_trabalho`, `manutencao_projetos`).
   - **Bloco Missões (`#pn-bloco-missao`, condicional):** `nome_viajante` (**obrig.**), `pais_destino` (**obrig.**), `cidade_destino` (**obrig.**), `data_ida` (`date`, **obrig.**), `data_volta` (`date`, **obrig.**), `passagem_valor` (moeda), `diarias_total` (moeda), `seguro_saude` (moeda), além de calculadora dinâmica `#pn-calculo` (`#pn-c-pais`, `#pn-c-uf`, `#pn-c-municipio`, `#pn-c-cidade`, `#pn-c-ida`, `#pn-c-volta`, `#pn-c-inicio`, `#pn-c-meses`, `#pn-c-pessoas`, `#pn-c-passagem`, `#pn-c-mensalidade`, `#pn-c-regiao`, `#pn-c-altocusto`, `#pn-c-cambio`). Anexos: Plano de Trabalho (obrig.), Cotação Passagem (obrig.), Carta Convite/Aceite (opc.).
   - **Bloco Manutenção (`#pn-bloco-manutencao`, condicional):** `item` (`select` dinâmico `CGT_PEDIDO_ITENS`, **obrig.**), `descricao` (`textarea`, **obrig.**), `valor` (moeda, **obrig.**). Anexos: Cotações/Propostas (obrig.), Termo de Referência/Justificativa (obrig.).
   - **Rodapé:** `observacoes` (`textarea`, opc.); bloco `#pn-sec-beneficiario`: `beneficiario` (`text`), `beneficiario_email` (`text`), `beneficiario_vinculo` (`select`: `discente`, `docente`, `tecnico`, `pesquisador`, `externo`).
   - **Análise em `#cp-painel` (`capes-pedidos.js`):** `PUT /api/{rede}/pedidos/{id}` com `#att-reject-motivo`, `#prest-reject-motivo`, `#motivo-rejeicao`.

8. **Indicação de Bolsa (`#bn-modal` / `#bn-form` em `bolsa-novo.js`):**
   - **Rotas:** `POST /api/upload` -> `POST /api/mobilidade/{rede}/bolsas`.
   - **Campos:** `tema` (`select`, **obrig.**), `plano_acao` (`select`, **obrig.**), `localidade` (`radio`, **obrig.**: `exterior`, `brasil`), `modalidade` (`select` condicional por `localidade`, **obrig.** — Exterior: `doutorado_sanduiche_ext`, `professor_visitante_junior`, `professor_visitante_senior`, `capacitacao`; Brasil: `pos_doutorado`, `doutorado_sanduiche_br`, `professor_visitante`, `jovem_talento`), `vigencia` (`select`, **obrig.**: `0.5`, `1`..`12` meses), `bolsista_nome` (`text`, **obrig.**), `bolsista_doc` (`text`, **obrig.**), `bolsista_email` (`email`, **obrig.**), `bolsista_lattes` (`url`, opc.), `justificativa` (`textarea`, **obrig.**).
   - **Anexos condicionais:** Exterior (5 PDFs obrig.: Plano de Trabalho, Carta de Aceite, Seguro-Saúde, Autorização Afastamento, Termo de Outorga Anexo XI); Brasil (2 PDFs obrig.: Plano de Atividades, Termo de Outorga Anexo XII; 1 opc.: Passaporte/Visto).

9. **Notas de Diagnóstico por Dimensão (`#modal-diagnostico-dim` em `dimensao.js`):**
   - **Rota:** `POST /api/functions/salvarDiagnostico`. Inputs numéricos inline (`min=0 max=100`) para `base` e `atual` por IES.

---
## 3. Endpoints de Leitura/Agregação (`app/routers/` e `app/main.py` — 98 Rotas `GET`)

### 3.1 `app/main.py` (sem prefixo)
| Método e Rota | Função | Parâmetros | Retorno / Agregação |
|---|---|---|---|
| `GET /health` | `health_check` | — | Healthcheck (`status`, `timestamp`, `ambiente`, `versao`, `database`) |
| `GET /` | `raiz` | — | Metadados da API (`sistema`, `versao`, `ambiente`, `documentacao`, `healthcheck`) |

### 3.2 `app/routers/auth.py` (prefixo `/api/auth`)
| Rota | Função | Parâmetros | Retorno |
|---|---|---|---|
| `GET /api/auth/config` | `auth_config` | — | `AuthConfigResponse` (`{google_client_id}`) |
| `GET /api/auth/me` | `obter_me` | query `rede?` | `AuthMeResponse` (`usuario` + `sessao` na rede) |
| `GET /api/auth/minhas-redes` | `minhas_redes` | — | `MinhasRedesResponse` (`plataforma`, `redes[]`) |

### 3.3 `app/routers/casa.py` (prefixo `/api/casa` — Dimensão 4: IaH)
| Rota | Função | Parâmetros | Retorno / Agregação |
|---|---|---|---|
| `GET /api/casa/{rede_id}/eventos/estatisticas` | `obter_estatisticas_eventos` | query `ies?`, `tema_id?`, `ano?` | `EstatisticasEventosIaHResponse` (`total_eventos`, `por_tipo`, `por_periodo`, `total_publico`, `total_publico_internacional`) |
| `GET /api/casa/{rede_id}/eventos` | `listar_eventos` | query `instituicao_id?`, `tipo_evento?`, `ies?`, `tema_id?`, `ano?` | `list[EventoIaHResponse]` |
| `GET /api/casa/{rede_id}/eventos/{evento_id}` | `obter_evento` | path `evento_id: UUID` | `EventoIaHResponse` |
| `GET /api/casa/{rede_id}/estrangeiros/contagem` | `obter_contagem_estrangeiros` | query `ies?`, `tema_id?`, `ano?` | `ContagemEstrangeirosResponse` (Anexo III 6.2.9: `total_presencas_computadas`, `pessoas_distintas`, `por_categoria`, `por_periodo`, `total_mobilidade_formal_excluida`) |
| `GET /api/casa/{rede_id}/estrangeiros` | `listar_presencas` | query `instituicao_id?`, `categoria?`, `apenas_nao_mobilidade=True`, `ies?`, `tema_id?`, `ano?` | `list[PresencaEstrangeiroResponse]` |
| `GET /api/casa/{rede_id}/estrangeiros/{presenca_id}` | `obter_presenca` | path `presenca_id: UUID` | `PresencaEstrangeiroResponse` |
| `GET /api/casa/{rede_id}/projetos-cooperacao/estatisticas` | `obter_estatisticas_projetos_cooperacao` | query `ies?`, `tema_id?`, `ano?` | `EstatisticasProjetosCooperacaoResponse` (Anexo III 6.2.4: `total_projetos`, `por_fomento`, `por_periodo`, `ies_parceiras_distintas`) |
| `GET /api/casa/{rede_id}/projetos-cooperacao` | `listar_projetos_cooperacao` | query `instituicao_id?`, `fomento?`, `ies?`, `tema_id?`, `ano?` | `list[ProjetoCooperacaoAcademicaResponse]` |
| `GET /api/casa/{rede_id}/projetos-cooperacao/{projeto_id}` | `obter_projeto_cooperacao` | path `projeto_id: UUID` | `ProjetoCooperacaoAcademicaResponse` |

### 3.4 `app/routers/configuracoes.py` (prefixo `/api/configuracoes`)
| Rota | Função | Parâmetros | Retorno |
|---|---|---|---|
| `GET /api/configuracoes/{rede_id}` | `obter` | path `rede_id` | `PainelConfigResponse` (cria default se ausente) |

### 3.5 `app/routers/cooperacao.py` (prefixo `/api/cooperacao` — Dimensão 2)
| Rota | Função | Parâmetros | Retorno / Agregação |
|---|---|---|---|
| `GET /api/cooperacao/{rede_id}/acordos/estatisticas` | `obter_estatisticas_acordos` | query `ies?`, `tema_id?`, `ano?` | `EstatisticasAcordosResponse` (`total_acordos`, `por_regiao`, `por_tipo`, `por_instituicao`, `acordos_com_tema`, `total_brics`) |
| `GET /api/cooperacao/{rede_id}/acordos` | `listar_acordos` | query `instituicao_id?`, `regiao_geografica?`, `tipo_parceria?`, `tema_id?`, `ies?`, `ano?` | `list[AcordoCooperacaoResponse]` |
| `GET /api/cooperacao/{rede_id}/acordos/{acordo_id}` | `obter_acordo` | path `acordo_id: UUID` | `AcordoCooperacaoResponse` |
| `GET /api/cooperacao/{rede_id}/parcerias` | `listar_parcerias_alias` | query `instituicao_id?`, `regiao_geografica?`, `tipo_parceria?`, `tema_id?`, `ies?`, `ano?` | Alias oculto para `listar_acordos` |
| `GET /api/cooperacao/{rede_id}/cotutelas/resumo-ppg` | `obter_resumo_cotutelas` | query `ies?`, `tema_id?`, `ano?` | `ResumoCotutelasResponse` (`total_programas`, `total_cotutelas`, `total_dupla_titulacao`, `total_alunos_beneficiados`, `linha_base_2017_2024`, `execucao_2026_em_diante`, `por_ppg[]`) |
| `GET /api/cooperacao/{rede_id}/cotutelas` | `listar_cotutelas` | query `ppg_id?`, `tipo_titulacao?`, `ano_referencia?`, `ies?`, `tema_id?`, `ano?` | `list[CotutelaDuplaTitulacaoResponse]` |
| `GET /api/cooperacao/{rede_id}/cotutelas/{cotutela_id}` | `obter_cotutela` | path `cotutela_id: UUID` | `CotutelaDuplaTitulacaoResponse` |
| `GET /api/cooperacao/{rede_id}/producoes-destaque/estatisticas` | `obter_estatisticas_producoes` | query `ies?`, `tema_id?`, `ano?` | `EstatisticasProducoesDestaqueResponse` (`total_cadastradas`, `limite_global_rede`, `qtd_associadas`, `vagas_restantes_rede`, `is_teto_rede_atingido`, `por_tema`, `com_impacto_nao_academico`) |
| `GET /api/cooperacao/{rede_id}/producoes-destaque` | `listar_producoes` | query `tema_id?`, `instituicao_id?`, `is_impacto_nao_academico?`, `ies?`, `ano?` | `list[ProducaoDestaqueResponse]` |
| `GET /api/cooperacao/{rede_id}/producoes-destaque/{producao_id}` | `obter_producao` | path `producao_id: UUID` | `ProducaoDestaqueResponse` |
| `GET /api/cooperacao/{rede_id}/bancas` | `listar_bancas` | query `ppg_id?`, `nivel?`, `ies?`, `tema_id?`, `ano?` | `list[BancaInternacionalResponse]` |

### 3.6 `app/routers/curriculo.py` (prefixo `/api/curriculo` — Dimensão 3: IoC)
| Rota | Função | Parâmetros | Retorno / Agregação |
|---|---|---|---|
| `GET /api/curriculo/{rede_id}/disciplinas/media-matriculados` | `obter_media_matriculados` | query `agrupar_por="periodo_letivo"`, `ies?`, `tema_id?`, `ano?` | `MediaMatriculadosResponse` (CAPES FAQ Q26, divisor fixo `4.0` nos últimos 4 períodos) |
| `GET /api/curriculo/{rede_id}/disciplinas` | `listar_disciplinas` | query `ppg_id?`, `ano_letivo?`, `ies?`, `tema_id?`, `ano?` | `list[DisciplinaIocResponse]` |
| `GET /api/curriculo/{rede_id}/disciplinas/{disciplina_id}` | `obter_disciplina` | path `disciplina_id: UUID` | `DisciplinaIocResponse` |
| `GET /api/curriculo/{rede_id}/iniciativas/estatisticas` | `obter_estatisticas_iniciativas` | query `ies?`, `tema_id?`, `ano?` | `EstatisticasIniciativasResponse` (`total_iniciativas`, `por_tipo`, `por_periodo`, `total_docentes`, `total_discentes`, `total_tecnicos`, `total_participantes`) |
| `GET /api/curriculo/{rede_id}/iniciativas` | `listar_iniciativas` | query `instituicao_id?`, `tipo?`, `ies?`, `tema_id?`, `ano?` | `list[IniciativaIocResponse]` |
| `GET /api/curriculo/{rede_id}/iniciativas/{iniciativa_id}` | `obter_iniciativa` | path `iniciativa_id: UUID` | `IniciativaIocResponse` |

### 3.7 `app/routers/diagnostico.py` (prefixo `/api/diagnostico`)
| Rota | Função | Parâmetros | Retorno |
|---|---|---|---|
| `GET /api/diagnostico/{rede_id}` | `listar_diagnosticos` | path `rede_id` | `list[DiagnosticoIesResponse]` |
| `GET /api/diagnostico/{rede_id}/ies/{ies}` | `obter_diagnostico` | path `rede_id`, `ies` | `DiagnosticoIesResponse` |
| `GET /api/diagnostico/{rede_id}/governanca` | `listar_governanca` | query `ies?`, `ano?`, `tema_id?` | `list[GovernancaIesResponse]` |
| `GET /api/diagnostico/{rede_id}/governanca/{governanca_id}` | `obter_governanca` | path `governanca_id` | `GovernancaIesResponse` |

### 3.8 `app/routers/governanca.py` (prefixo `/api/governanca`)
| Rota | Função | Parâmetros | Retorno |
|---|---|---|---|
| `GET /api/governanca/{rede_id}/comites` | `listar_comites` | path `rede_id` | `list[ComiteResponse]` (inclui `membros[]`) |
| `GET /api/governanca/{rede_id}/comites/{comite_id}` | `obter_comite` | path `comite_id: UUID` | `ComiteResponse` |
| `GET /api/governanca/{rede_id}/plano` | `obter_plano_governanca_com_rede` | path `rede_id` | `PlanoGovernancaResponse` |
| `GET /api/governanca/plano` | `obter_plano_governanca_padrao` | query `rede_id?` | `PlanoGovernancaResponse` |
| `GET /api/governanca/{rede_id}/marcos` | `listar_marcos_com_rede` | path `rede_id` | `list[MarcoGovernancaResponse]` (inclui `dias_restantes`, `atrasado`, `alerta_prazo`) |
| `GET /api/governanca/marcos` | `listar_marcos_padrao` | query `rede_id?` | `list[MarcoGovernancaResponse]` |
| `GET /api/governanca/{rede_id}/comunicacao` | `listar_acoes_comunicacao_com_rede` | path `rede_id` | `list[AcaoComunicacaoResponse]` |
| `GET /api/governanca/comunicacao` | `listar_acoes_comunicacao_padrao` | query `rede_id?` | `list[AcaoComunicacaoResponse]` |

### 3.9 `app/routers/impacto.py` (prefixo `/api/impacto` — Dimensão 7)
| Rota | Função | Parâmetros | Retorno / Agregação |
|---|---|---|---|
| `GET /api/impacto/{rede_id}/consolidado` | `obter_consolidado_impacto` | query `ies?`, `tema_id?`, `ano?` | `ConsolidadoImpactoResponse` (`total_producoes_cadastradas`, `total_ies_ativas`, `por_ies[]`, `total_parceiros_nao_academicos`, `parceiros_por_tipo`) |
| `GET /api/impacto/{rede_id}/parceiros` | `listar_parceiros` | query `instituicao_id?`, `tema_id?`, `tipo_entidade?`, `ies?`, `ano?` | `list[ParceiroNaoAcademicoResponse]` |
| `GET /api/impacto/{rede_id}/parceiros/{parceiro_id}` | `obter_parceiro` | path `parceiro_id: UUID` | `ParceiroNaoAcademicoResponse` |
| `GET /api/impacto/{rede_id}/setor-nao-academico` | `listar_setor_nao_academico_alias` | query `instituicao_id?`, `tema_id?`, `tipo_entidade?`, `ies?`, `ano?` | Alias oculto para `listar_parceiros` |
| `GET /api/impacto/{rede_id}/producoes` | `listar_producoes_impacto` | query `instituicao_id?`, `tema_id?`, `ies?`, `ano?` | `list[ProducaoImpactoSociedadeResponse]` |
| `GET /api/impacto/{rede_id}/producoes/{producao_id}` | `obter_producao_impacto` | path `producao_id: UUID` | `ProducaoImpactoSociedadeResponse` |

### 3.10 `app/routers/indicadores.py` (prefixo `/api/indicadores` — Anexo III CAPES)
| Rota | Função | Parâmetros | Retorno / Agregação |
|---|---|---|---|
| `GET /api/indicadores/{rede_id}` | `listar_indicadores` | query `dim?`, `ies?`, `tipo?`, `tema_id?`, `ano?` | `list[DimensaoIndicadorResponse]` (com `percentual_atingimento`, `alerta_abaixo_80_porcento`, `alerta_marco_anos`) |
| `GET /api/indicadores/{rede_id}/alertas/metas-80` | `obter_alertas_metas` | query `ies?`, `tema_id?`, `ano?` | Diagnóstico de conformidade ≥ 80% nos marcos de 2 e 5 anos (`total_indicadores`, `total_com_meta`, `total_abaixo_80`, `percentual_conformidade`, `indicadores_em_alerta[]`) |
| `GET /api/indicadores/{rede_id}/{indicador_id}` | `obter_indicador` | path `indicador_id` | `DimensaoIndicadorResponse` |
| `GET /api/indicadores/{rede_id}/baselines` | `listar_baselines` | query `ies?` | `list[DimensaoBaselineResponse]` |
| `GET /api/indicadores/{rede_id}/baselines/{baseline_id}` | `obter_baseline` | path `baseline_id` | `DimensaoBaselineResponse` |

### 3.11 `app/routers/membros.py` (prefixo `/api/membros`)
| Rota | Função | Parâmetros | Retorno |
|---|---|---|---|
| `GET /api/membros/{rede}/notificacoes` | `listar_notificacoes` | query `uid?`, `limite=20` | `list[dict]` de notificações do sino |
| `GET /api/membros/{rede}/meus-dados` | `obter_meus_dados` | path `rede` | Perfil do membro autenticado na rede |

### 3.12 `app/routers/mobilidade.py` (prefixo `/api/mobilidade` — Dimensão 5)
| Rota | Função | Parâmetros | Retorno / Agregação |
|---|---|---|---|
| `GET /api/mobilidade/{rede_id}/diagnostico/resumo` | `obter_resumo_diagnostico` | query `ies?`, `tema_id?`, `ano?` | `ResumoDiagnosticoMobilidadeResponse` (`total_bolsas`, `total_in`, `total_out`, `por_continente`, `por_modalidade`, `total_brics`) |
| `GET /api/mobilidade/{rede_id}/diagnostico` | `listar_diagnosticos` | query `instituicao_id?`, `tipo_fluxo?`, `continente?`, `ies?`, `tema_id?`, `ano?` | `list[DiagnosticoMobilidadeResponse]` |
| `GET /api/mobilidade/{rede_id}/diagnostico/{diag_id}` | `obter_diagnostico` | path `diag_id: UUID` | `DiagnosticoMobilidadeResponse` |
| `GET /api/mobilidade/{rede_id}/execucao` | `obter_painel_execucao` | query `ies?`, `tema_id?`, `ano?` | `PainelExecucaoMobilidadeResponse` (`total_pedidos_mobilidade`, `total_bolsas`, `total_missoes`, `valor_total_aprovado`, `por_origem`, `por_status`, `por_modalidade`, `por_tipo_fluxo`, `por_instituicao`, `itens_em_execucao[]`) |
| `GET /api/mobilidade/{rede_id}/bolsas/estatisticas` | `obter_estatisticas_bolsas` | query `ies?`, `tema_id?`, `ano?` | `EstatisticasBolsasResponse` (`total_bolsas`, `por_tipo_fluxo`, `por_modalidade`, `por_status`) |
| `GET /api/mobilidade/{rede_id}/bolsas` | `listar_bolsas` | query `instituicao_id?`, `modalidade?`, `tipo_fluxo?`, `status_bolsa?`, `origem_registro?`, `ies?`, `tema_id?`, `ano?` | `list[ItemExecucaoMobilidadeResponse]` |
| `GET /api/mobilidade/{rede_id}/bolsas/{bolsa_id}` | `obter_bolsa` | path `bolsa_id: UUID` | `BolsaMobilidadeResponse` |
| `GET /api/mobilidade/{rede_id}/missoes/estatisticas` | `obter_estatisticas_missoes` | query `ies?`, `tema_id?`, `ano?` | `EstatisticasMissoesResponse` (`total_missoes`, `total_dias_em_missao`, `com_auxilio_deslocamento`, `com_seguro_viagem`, `por_nivel`, `por_pais_destino`) |
| `GET /api/mobilidade/{rede_id}/missoes` | `listar_missoes` | query `instituicao_id?`, `tema_id?`, `projeto_id?`, `ies?`, `ano?` | `list[MissaoTrabalhoResponse]` |
| `GET /api/mobilidade/{rede_id}/missoes/{missao_id}` | `obter_missao` | path `missao_id: UUID` | `MissaoTrabalhoResponse` |

### 3.13 `app/routers/orcamento.py` (prefixos `/api/orcamento` e `/api/rede`)
| Rota | Função | Parâmetros | Retorno / Agregação |
|---|---|---|---|
| `GET /api/orcamento/{rede_id}` | `listar` | query `exercicio?`, `rubrica?`, `escopo?`, `ies?`, `tema?`, `tema_id?`, `ano?` | `list[OrcamentoResponse]` |
| `GET /api/orcamento/{rede_id}/resumo` | `obter_resumo` | query `exercicio?`, `ies?`, `tema_id?`, `ano?` | `OrcamentoResumo` (`total_solicitado`, `total_aprovado`, `total_empenhado`, `total_executado`, `saldo_remanescente`, `percentual_executado`, `por_rubrica`, `por_exercicio`) |
| `GET /api/orcamento/{rede_id}/contrapartidas` | `listar_contrapartidas` | query `exercicio?`, `ies?`, `tema_id?`, `ano?` | `list[ContrapartidaResponse]` |
| `GET /api/orcamento/{rede_id}/faps` | `listar_faps` | query `exercicio?`, `ies?`, `tema_id?`, `ano?` | `list[FapResponse]` |
| `GET /api/orcamento/{rede_id}/{orcamento_id}` | `obter` | path `orcamento_id` | `OrcamentoResponse` |
| `GET /api/rede/{rede_id}/orcamentos` | `listar_envelopes` | path `rede_id` | `list[dict]` de envelopes (`colecao='orcamento'`, `envelope='true'`) |

### 3.14 `app/routers/planejamento.py` (prefixos `/api/planejamento` e `/api/rede`)
| Rota | Função | Parâmetros | Retorno / Agregação |
|---|---|---|---|
| `GET /api/planejamento/{rede_id}/temas` | `listar_temas` | path `rede_id` | `list[TemaResponse]` (com `progresso_medio` e `total_acoes`) |
| `GET /api/planejamento/{rede_id}/temas/{tema_nome}` | `obter_tema` | path `tema_nome` | `TemaComPlanosResponse` |
| `GET /api/planejamento/{rede_id}/planos` | `listar_planos` | query `tema_nome?`, `ies?`, `status?`, `tema_id?`, `ano?` | `list[PlanoAcaoResponse]` |
| `GET /api/planejamento/{rede_id}/planos/{plano_id}` | `obter_plano` | path `plano_id: UUID` | `PlanoAcaoResponse` |
| `GET /api/planejamento/{rede_id}/pei` | `listar_peis` | path `rede_id` | `list[PlanoAcaoPeiResponse]` |
| `GET /api/planejamento/{rede_id}/pei/{ies}` | `obter_pei` | path `ies` | `PlanoAcaoPeiResponse` |
| `GET /api/planejamento/{rede_id}/temas/{tema_nome}/ppgs` | `listar_ppgs_tema` | path `tema_nome` | `list[TemaPpgResponse]` |
| `GET /api/planejamento/{rede_id}/temas/{tema_nome}/validar-ppgs` | `validar_ppg_coordenadora` | path `tema_nome` | `ValidacaoPpgCoordenadoraResponse` (valida ≥ 1 PPG nota 5–7 da IES coordenadora) |
| `GET /api/rede/{rede_id}/tema_ppgs` | `listar_tema_ppgs` | query `tema_nome?` | `list[TemaPpgResponse]` |

### 3.15 `app/routers/producoes.py` (prefixo `/api/producoes` — Dimensão 6)
| Rota | Função | Parâmetros | Retorno / Agregação |
|---|---|---|---|
| `GET /api/producoes/{rede_id}/consolidado-diagnostico` | `obter_consolidado_diagnostico_endpoint` | query `ies?`, `tema_id?`, `ano?` | `ConsolidadoDiagnosticoResponse` (`total_geral`, `total_coautoria`, `pct_coautoria_geral`, `total_veiculo`, `pct_veiculo_geral`, `itens[]`) |
| `GET /api/producoes/{rede_id}/evolucao-anual` | `obter_evolucao_anual_endpoint` | query `ies?`, `tema_id?`, `ano?` | `EvolucaoAnualResponse` (`anos`, `rede_geral[]`, `por_ies`) |
| `GET /api/producoes/{rede_id}/resumo-painel` | `obter_resumo_painel_endpoint` | query `ies?`, `tema_id?`, `ano?` | Resumo leve (`detectadas`, `validadas`, `coautoria_intl`, `citam_capes`, `sem_citacao`, `tipos{}`) |
| `GET /api/producoes/{rede_id}/artigos` | `listar_artigos_endpoint` | query `pagina=1`, `limite=15`, `ies?`, `ano?`, `coautoria_int?`, `busca?` | `ArtigosPaginadosResponse` (`total`, `pagina`, `limite`, `total_paginas`, `artigos[]`) |
| `GET /api/producoes/{rede_id}/estatisticas` | `obter_estatisticas` | query `ies?`, `tema_id?`, `ano?` | `EstatisticasProducoesResponse` (`total_producoes`, `por_fase`, `por_categoria`, `total_destaque_impacto`, `total_execucao`, `execucao_com_credito_capes`, `percentual_credito_capes_execucao`, `total_registrado_lattes_inpi`) |
| `GET /api/producoes/{rede_id}` | `listar_producoes` | query `fase_projeto?`, `categoria?`, `instituicao_id?`, `tema_id?`, `is_destaque_impacto?`, `possui_credito_capes?`, `ies?`, `ano?` | `list[ProducaoIntelectualResponse]` |
| `GET /api/producoes/{rede_id}/{producao_id}` | `obter_producao` | path `producao_id: UUID` | `ProducaoIntelectualResponse` |

### 3.16 `app/routers/redes.py` (prefixo `/api/redes`)
| Rota | Função | Parâmetros | Retorno |
|---|---|---|---|
| `GET /api/redes/` | `listar_redes_plataforma` | — (plataforma) | `list[dict]` de todas as redes com `config` |
| `GET /api/redes/{rede_id}` | `obter_rede` | path `rede_id` | `dict` da rede com `config` |

### 3.17 `app/routers/relatorios.py` (prefixo `/api/relatorios`)
| Rota | Função | Parâmetros | Retorno / Agregação |
|---|---|---|---|
| `GET /api/relatorios/{rede_id}/status` | `obter_status_relatorios` | query `ies?`, `tema_id?`, `ano?` | `StatusRelatoriosResponse` (`completude_global`, `total_relatorios`, `relatorios_concluidos`, `relatorios[]`) |
| `GET /api/relatorios/{rede_id}/{tipo_relatorio}/exportar` | `exportar_relatorio` | query `formato="json"` (`json`/`csv`/`xlsx`/`pdf`) | JSON ou arquivo para download |
| `GET /api/relatorios/{rede_id}/{tipo_relatorio}` | `obter_relatorio_detalhe` | path `tipo_relatorio` | `RelatorioDetalheResponse` |

### 3.18 `app/routers/uploads.py` (prefixo `/api` e legado)
| Rota | Função | Parâmetros | Retorno |
|---|---|---|---|
| `GET /api/files/{id}` | `servir_arquivo_por_id` | path `id: UUID`, query `download=False` | `FileResponse` da tabela `arquivos` |
| `GET /api/uploads/{rede}/{categoria}/{filename}` | `obter_arquivo` | path `rede`, `categoria`, `filename` | `FileResponse` local |

### 3.19 `app/routers/legacy_genericos.py` (registrado por último)
| Rota | Função | Parâmetros | Retorno |
|---|---|---|---|
| `GET /api/{rede}/{colecao}` | `listar_documentos` | query `limite=50000` (máx `100000`, `500` em `producao_cientifica`) | `{"rede", "colecao", "total", "documentos": [{"id", "dados"}]}` |
| `GET /api/{rede}/{colecao}/{doc_id}` | `obter_documento` | path `doc_id` | `{"id", "dados"}` |

*(Observação: `app/routers/coletores.py` e `app/routers/functions.py` possuem apenas rotas `POST`.)*

---

## 4. Mapa de Telas Frontend (`public/`)

### 4.1 Infraestrutura Compartilhada (`nav.js`, `rotas.js`, `filtros-globais.js`)
- **Topbar (`nav.js`):** badge da rede (`#cgt-rede-id`), seletor de escopo (`#cgt-escopo-sel`: `Somente {IES}` vs `Toda a rede`), título da página (`PAGINAS`), filtros globais (`filtros-globais.js`), seletor de idioma (`data-qg-idioma`), sino de notificações (`#cgt-sino` / `sino-rede.js`), avatar/conta (`#cgt-avatar`).
- **Filtros Cruzados Globais (`filtros-globais.js`):** expõe `window.CGT_FILTROS_GLOBAIS` (`ies`, `tema_id`, `ano`), alimentado por `/api/redes/{rede}` e `/api/planejamento/{rede}/temas`, acoplando-se às barras `.cg-filtros-retravel` existentes ou injetando `#cg-filtros-globais-bar` + `#cg-filtros-toggle` na topbar.

### 4.2 Telas do Menu Lateral (`GRUPOS` em `nav.js`)

| Item do Menu | HTML (`public/redes/...`) | JS Principais (`public/assets/js/...`) | Filtros | Widgets, KPIs, Gráficos e Tabelas Existentes |
|---|---|---|---|---|
| **Painel** | `painel/index.html` | `controllers/painel.js`, `controllers/painel-visuais.js`, `dimensoes-taxonomia.js`, `filtros-globais.js` | Barra global injetada (`ies`, `tema_id`, `ano`) | **KPIs:** Média de Maturidade (`#pn-radar-media`), Resumo Orçamentário (`#pn-orc-resumo`: Aprovado, Executado R$/%, Saldo), Produção Científica (`#pn-producao`: Detectadas, Validadas %, Coautoria Int. %, Citação CAPES %), Checklist 26 itens (`#pn-check-resumo`, `#pn-check-barra`).<br>**Gráficos:** Radar SVG 7 eixos D1–D7 (`#pn-radar-svg`), Barras HTML/CSS empilhadas de orçamento (`#pn-orc-grid`) e produção por tipo (`.pn-bar` via `/api/producoes/{rede}/resumo-painel`).<br>**Abas:** Temas/Orçamento (`#pn-orc-temas-host`), Cooperação/Produção (`#pn-convenios`, `#pn-producao`), Checklist (`#pn-checklist`). |
| **Governança** | `dimensoes/governanca/index.html` | `governanca-dashboard.js`, `controllers/dimensao.js`, `dimensoes-taxonomia.js`, `tabela.js`, `form-cadastro.js`, `filtros-globais.js` | `#gov-filtros-bar` (`ies`, `ano`, `status`, `tema_id`) + chips | **Widgets:** Tabela resumo Infraestrutura por IES (`#gov-painel-infraestrutura`: RI, Idiomas, Recursos `X/8`), Checklist 7 pilares Plano de Governança (`#gov-card-maturidade`), Quadro de Riscos 3 colunas (`#gov-painel-riscos`), Mini-KPIs Comunicação Multilíngue PT/EN/ES/FR + % CAPES (`#gov-card-comunicacao`).<br>**Gráficos:** Nenhum.<br>**Tabelas (5 abas em `#gov-tabs-nav`):** `plano_acao_pei`, `governanca_ies`, `governanca`, `riscos`, `comunicacao`. |
| **Cooperação** | `dimensoes/cooperacao/index.html` | `mapa-cooperacao.js`, `controllers/dimensao.js`, `dimensoes-taxonomia.js`, `tabela.js`, `form-cadastro.js`, `filtros-globais.js` *(auxiliar: `convenios-mapa.js`)* | `#coop-barra-filtros` (`ies`, `ano`, `status`, `tema`) + chips | **Gráficos:** Mapa Mundi Choropleth **D3 v7 + TopoJSON v3** (`#cv-mapa-host`: Países, Continentes, Blocos Econômicos + `#cv-mapa-regioes-barra`), Barras SVG empilhadas/agrupadas por ano (`#coop-chart-evolucao`), Donut SVG 160x160 por instrumento (`#coop-chart-instrumentos`), Barras de Dupla Titulação/Cotutela (`#coop-chart-cotutelas`).<br>**Tabelas:** `convenios` e `bancas_internacionais` em `#dm-blocos`. |
| **Currículo internacional** | `dimensoes/curriculo/index.html` | `curriculo-dashboard.js`, `controllers/dimensao.js`, `dimensoes-taxonomia.js`, `tabela.js`, `form-cadastro.js`, `filtros-globais.js` | `#ioc-filtros-bar` (`ies`, `ppg`, `idioma`, `tema_id`, `ano`) + chips | **Gráficos/Widgets:** Barras horizontais HTML/CSS Disciplinas por IES (`#ioc-chart-oferta-ies` com toggle `Média 4 anos`, `Discentes/ano`, `Catálogo ativo`), Donut SVG Idiomas (`#ioc-chart-idiomas`), Painel Capacitação Linguística/Diversificação (`#ioc-chart-capacitacao`), Barras Cobertura de Páginas PPGs (`#ioc-chart-cobertura-ppgs`).<br>**Tabelas (3 abas `#ioc-tabs-nav`):** `comunicacao_ppgs`, `curriculo_internacional` (disciplinas), `curriculo_internacional` (cursos/iniciativas). |
| **Internacionalização em casa** | `dimensoes/casa/index.html` | `casa-dashboard.js`, `controllers/dimensao.js`, `dimensoes-taxonomia.js`, `tabela.js`, `form-cadastro.js`, `filtros-globais.js` | `#casa-filtros-bar` (`ies`, `categoria`, `periodo`, `tema_id`, `ano`) + chips | **Gráficos/Widgets:** Barras horizontais HTML/CSS Eventos por IES (`#casa-chart-eventos-ies` com toggle `Eventos`, `Público Total`, `Público Int.`), Barras Presença de Estrangeiros por IES (`#casa-chart-presenca-ies`), Painel Capacidade de Acolhimento (`#casa-chart-acolhimento`), Barras Origem por Continente/País (`#casa-chart-origem`).<br>**Tabelas (3 abas `#casa-secao-tabelas`):** Eventos (`curriculo_internacional`), Estrangeiros (`presencas_internacionais`), Acolhimento (`curriculo_internacional`). |
| **Mobilidade** | `dimensoes/mobilidade/index.html` | `mobilidade-dashboard.js`, `controllers/dimensao.js`, `dimensoes-taxonomia.js`, `tabela.js`, `form-cadastro.js`, `filtros-globais.js` | `#mob-filtros-bar` (`ies`, `fluxo`, `continente`, `modalidade`, `tema_id`, `ano`) + chips | **Gráficos/Widgets:** Barras horizontais empilhadas OUT/IN por IES (`#mob-chart-fluxo-ies` com toggle `Bolsas Totais`, `Bolsas CAPES`, `Outras Agências`), Barras por Modalidade (`#mob-chart-modalidades`), Barras empilhadas OUT/IN por Continente/Bloco (`#mob-chart-regioes`), Card Execução 2026+ Cotas/Editais (`#mob-chart-execucao`).<br>**Tabelas (3 abas `#mob-secao-tabelas`):** `diagnostico_mobilidade`, `editais_internos`, `afastamentos`. |
| **Produção intelectual** | `dimensoes/producao/index.html` | `controllers/dimensao.js`, `dimensoes-taxonomia.js`, `tabela.js`, `form-cadastro.js`, `filtros-globais.js` | `#d6-filtros-bar` (pills IES, `tema`, `ano`) + barra artigos (`ies`, `ano`, `busca`, `coautoria`) | **KPIs/Gráficos:** Colunas verticais duplas HTML/CSS Evolução Anual 2017–2026+ (`#d6-evolucao-body` com abas `Coautoria Int. (%)`, `Periódicos Int. (%)`, `Ambas` e linha meta OCDE 50%), Card Síntese com Nota D6 (`/100` + delta) e barras de Coautoria/Periódicos (`#d6-sintese-body`), Modal Fórmula D6 (`#modal-calculo-d6`).<br>**Tabelas (2 abas `#d6-tabs-nav`):** Desempenho por IES (`#d6-tab-pane-0`) e Base de Artigos paginada (`/api/producoes/{rede}/artigos`, `#d6-tab-pane-1`). |
| **Setor não acadêmico** | `dimensoes/setor-nao-academico/index.html` | `setor-nao-academico-dashboard.js`, `controllers/dimensao.js`, `dimensoes-taxonomia.js`, `tabela.js`, `form-cadastro.js`, `filtros-globais.js` | `#sna-filtros-bar` (`ies`, `tipo`, `tema`, `ano`) + chips | **Gráficos/Widgets:** Donut SVG 112x112 por Tipo de Ator (`#sna-chart-tipo-ator` + barras de progresso), Barras horizontais Parcerias por Tema (`#sna-chart-temas`), Painel Transferência de Tecnologia (`#sna-painel-transferencia`), Card Produções de Impacto (`#sna-card-gestao-producoes`).<br>**Tabelas (2 abas `#sna-tabs-nav`):** `setor_nao_academico`, `producoes_impacto_sociedade`. |
| **Plano de Ação** | `plano-acao/index.html` | `controllers/plano-acao.js`, `listas.js`, `form-cadastro.js`, `filtros-globais.js` | `#pa-filtros-bar` (`tema`, `ods`, `politica`, `tipo`, `status`, `ies`, `ano`) | **KPIs:** Metas Atingidas (`#pa-kpi-metas` + barra `#pa-kpi-bar-fill`), Foco em Assimetrias (`#pa-kpi-assimetrias`), ODS & Políticas (`#pa-kpi-ods`), PEIs Aprovados (`#pa-kpi-peis`), Banner de pendências (`#pa-faltas`).<br>**Widgets:** Cards expansíveis por Tema Estratégico (`#pa-temas-host`) com ODS, Políticas, Metas, Indicadores e Planos/Ações. |
| **Orçamento** | `orcamento/index.html` | `controllers/orcamento.js`, `pedido-itens.js`, `pedido-catalogo.js`, `pedido-tabelas.js`, `pedido-novo.js`, `bolsa-novo.js`, `tabela.js`, `form-cadastro.js`, `filtros-globais.js` | `#orc-filtros-bar` (`fonte`, `rubrica`, `exercicio`, `ies`, `tema_id`) | **Aba 0 (Execução Orçamentária):** Ledger Global (`#orc-razao`: teto, comprometido, saldo, vigência), Barras empilhadas por IES (`#orc-ifes`) e por Rubrica (`#orc-rubricas`), Tabelas (`#orc-blocos`).<br>**Aba 1 (Central de Pedidos):** Aguardando aprovação (`#orc-ped-aguardando-secao`), Histórico (`#orc-ped-historico-secao` + busca/status), Drawer `#cp-painel`.<br>**Aba 2 (Contrapartidas & FAPs):** Tabelas e modais `#orc-contrapartidas-secao` e `#orc-faps-secao`. |
| **Relatórios** | `relatorios/index.html` | `controllers/relatorios.js`, `relatorios-catalogo.js`, `pedido-itens.js`, `pedido-catalogo.js`, `pedido-dossie.js`, `tabela.js`, `filtros-globais.js` | `#filtro-situacao` + barra global | **KPIs/Widgets:** Progresso Global (`#rl-global-pct-badge`, `#rl-global-barra`), Próximo Marco (`#rl-card-marco-alerta`), Alertas de Prazos (`#rl-razao`).<br>**3 Abas:** Marcos CAPES (`#rl-tabela`), Projetos/Prestação de Contas, Comprovação de Entregas (`#rl-pendencias-conteudo` + `#rl-documentos-conteudo`).<br>**Seção Individual (`#rp-secao`):** 5 KPIs (`#rp-kpi-*`), exportação `xlsx/csv/pdf`, tabela `#rp-tabela`. |
| **Estrutura da Rede** | `estrutura/index.html` | `controllers/configuracoes.js`, `membros-ui.js`, `tabela.js`, `form-cadastro.js` | — | **Header (`#cf-rede`).**<br>**3 Abas (`#cf-tabs-nav`):** Aba 0 Instituições, Temas, Planos e Vínculos Tema–PPG (`#cf-tab-pane-0`); Aba 1 Rateio Orçamentário (`#cf-tab-pane-1`); Aba 2 Termos de Outorga, Reuniões e Membros (`#cf-tab-pane-2` + `#cf-membros`). |

### 4.3 Telas Secundárias, Auxiliares e Redirecionamentos

- **Diagnóstico (`diagnostico/index.html` | `controllers/diagnostico.js`):** 4 KPIs (`#kpi-enviados`, `#kpi-baseline`/`#kpi-atual`, `#kpi-evolucao`, `#kpi-idh`), Radar SVG comparativo Diagnóstico vs Atual (`#dg-radar-svg`), Matriz D1–D7 por IES (`#dg-matriz-tabela`), Tabela comparativa (`#dg-tabela-body`), Grid IES (`#dg-ies-grid`), PPGs por IDH-M (`#dg-ppg-tabela`), SWOT (`#dg-swot-details`), Infraestrutura (`#dg-infra-details`).
- **Visão Geral de Dimensões (`dimensoes/index.html` | `controllers/dimensoes.js`, `d3d4-calc.js`):** Radar SVG D1–D6 (`#dm-radar-svg`) + card D7 (`#dm-radar-d7`), 7 cards de dimensões (`#dm-grid`), indicadores operacionais (`#dm-indicadores`), pendências (`#dm-pendencias`).
- **Dimensão Singular Fallback (`dimensoes/dimensao-singular.html` | `controllers/dimensao.js`):** Container genérico (`#dm-indicadores`, `#dm-diagnostico`, `#dm-blocos`).
- **Pedidos CAPES (`capes-pedidos/index.html` | `controllers/capes-pedidos.js`, `pedido-*.js`):** Filtros (`#filtro-status`, `#filtro-busca`), 3 KPIs (`#cp-kpis`), lista (`#cp-lista`) e drawer de análise (`#cp-painel`).
- **Beneficiários (`beneficiarios/index.html` | `controllers/beneficiarios.js`):** Busca + 6 filtros, 5 KPIs (`#kpi-total`, `#kpi-pendencias`, `#kpi-bolsistas`, `#kpi-ies`, `#kpi-diversidade`), tabela `#bn-tabela`.
- **Instrumentos (`instrumentos/index.html` | `controllers/instrumentos.js`):** Prazos pendentes (`#in-pendencias`) e blocos documentais (`#in-blocos`).
- **Comitê Gestor (`comite-gestor/index.html` | `controllers/comite-gestor.js`):** Formulário público de indicação (`#cgp-conteudo`).
- **Meus Dados (`meus-dados/index.html` | `controllers/meus-dados.js`):** Formulário A4 do perfil do membro (`#md-conteudo`).
- **Cadastro A4 (`cadastro.html` | `cadastro-page.js`, `form-cadastro.js`, `pedido-novo.js`, `bolsa-novo.js`):** Workspace A4 (`#a4-form-host`) para qualquer coleção.
- **Plataforma (`plataforma/index.html` | `controllers/plataforma.js`):** Console super-admin (login, gestão de redes e chamados globais).
- **Landing (`public/redes/index.html` | `controllers/index.js`, `controllers/hero-widget.js`):** Página inicial pública com globo 3D/TopoJSON (`#hero`), cards de módulos e modal de login admin.
- **Redirecionamentos:** `comunicacao/index.html` → `/{rede}/dimensoes/governanca/`; `configuracoes/index.html` → `../estrutura/`.
