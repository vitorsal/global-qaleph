# Inventário Atualizado do Repositório (Pós-Refatorações)
> Documento gerado em modo somente leitura a partir da inspeção direta do código-fonte.
## 1. Mapeamento Integral do Banco de Dados e Models (`app/models/`, `app/db/migrations/versions/`)
### 1.1 Tabelas ORM Ativas no PostgreSQL
Abaixo estão todas as tabelas ORM mapeadas em `app/models/*.py`, com suas colunas, tipos, chaves primárias, chaves estrangeiras e constraints (`CHECK`, `UNIQUE`, `Index`):
```text
=== arquivo.py :: Arquivo -> arquivos ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
  COL nome_original: Column(String(500), nullable=False)
  COL caminho_relativo: Column(String(500), nullable=False, unique=True)
  COL mime_type: Column(String(255), nullable=False, default='application/octet-stream')
  COL tamanho_bytes: Column(BigInteger, nullable=False)
  COL data_upload: Column(DateTime(timezone=True), default=agora_utc, nullable=False)
  ARGS: (Index('idx_arquivos_data_upload', 'data_upload'),)
=== casa.py :: EventoIaH -> eventos_iah ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL instituicao_id: Column(String, nullable=False)
  COL titulo: Column(String, nullable=False)
  COL tipo_evento: Column(String, nullable=False)
  COL data_realizacao: Column(Date, nullable=False)
  COL descricao: Column(Text, nullable=False)
  COL publico_estimado: Column(Integer, default=0, nullable=False)
  COL publico_internacional: Column(Integer, default=0, nullable=False)
  COL tema_id: Column(String, nullable=True)
  COL ano: Column(Integer, nullable=True)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
  ARGS: (CheckConstraint("tipo_evento IN ('seminario', 'congresso', 'conferencia', 'reuniao_rede', 'aula_magna', 'coloquio')", name='ck_eventos_iah_tipo_evento'), CheckConstraint('publico_estimado >= 0', name='ck_eventos_iah_publico_estimado'), CheckConstraint('publico_internacional >= 0', name='ck_eventos_iah_publico_internacional'))
=== casa.py :: PresencaEstrangeiro -> presencas_estrangeiros ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL instituicao_id: Column(String, nullable=False)
  COL identificador: Column(String, nullable=True)
  COL nome: Column(String, nullable=False)
  COL categoria: Column(String, nullable=False)
  COL pais_origem: Column(String, nullable=False)
  COL tipo_vinculo: Column(String, nullable=False)
  COL is_mobilidade_formal: Column(Boolean, default=False, nullable=False)
  COL data_inicio: Column(Date, nullable=False)
  COL data_fim: Column(Date, nullable=True)
  COL observacao: Column(Text, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL ano: Column(Integer, nullable=True)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
  ARGS: (CheckConstraint("categoria IN ('docente', 'pesquisador', 'tecnico', 'pos_graduando')", name='ck_presencas_estrangeiros_categoria'),)
=== cooperacao.py :: ProjetoCooperacaoAcademica -> projetos_cooperacao_academica ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL instituicao_id: Column(String, nullable=False)
  COL ppg_id: Column(String, nullable=True)
  COL nome_projeto: Column(String, nullable=False)
  COL fomento: Column(String, nullable=False)
  COL ies_estrangeira_parceira: Column(String, nullable=False)
  COL pais_parceiro: Column(String, nullable=True)
  COL data_inicio: Column(Date, nullable=True)
  COL data_assinatura: Column(Date, nullable=True)
  COL data_fim: Column(Date, nullable=True)
  COL descricao: Column(Text, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL ano: Column(Integer, nullable=True)
  COL ano_inicio: Column(Integer, nullable=True)
  COL status: Column(String, default='ativo')
  COL valor_captado: Column(Numeric, nullable=True)
  COL moeda: Column(String, default='BRL')
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
  ARGS: (CheckConstraint("fomento IN ('nacional', 'internacional', 'ambos')", name='ck_projetos_cooperacao_fomento'), CheckConstraint('data_inicio IS NOT NULL OR data_assinatura IS NOT NULL', name='ck_projetos_cooperacao_data'))
=== cooperacao.py :: AcordoCooperacao -> acordos_cooperacao ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL instituicao_id: Column(String, nullable=False)
  COL nome_parceiro: Column(String, nullable=False)
  COL pais: Column(String, nullable=False)
  COL regiao_geografica: Column(String, nullable=False)
  COL is_brics: Column(Boolean, nullable=False, default=False, server_default=text('false'))
  COL tipo_parceria: Column(String, nullable=False)
  COL finalidade: Column(String, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL ppg_id: Column(String, nullable=True)
  COL nivel_abrangencia: Column(String, nullable=True, default='institucional')
  COL data_inicio: Column(Date, nullable=True)
  COL data_fim: Column(Date, nullable=True)
  COL status: Column(String, default='ativo', nullable=False)
  COL descricao: Column(Text, nullable=True)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
  ARGS: (CheckConstraint("regiao_geografica IN ('AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA')", name='ck_acordos_cooperacao_regiao'), CheckConstraint("tipo_parceria IN ('ACADEMICA_CIENTIFICA', 'MULTISSETORIAL_INOVACAO')", name='ck_acordos_cooperacao_tipo'))
=== cooperacao.py :: CotutelaDuplaTitulacao -> cotutelas_dupla_titulacao ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL ppg_id: Column(String, nullable=False)
  COL instituicao_id: Column(String, nullable=True)
  COL tipo_titulacao: Column(String, nullable=False)
  COL ies_estrangeira: Column(String, nullable=False)
  COL qtd_alunos_beneficiados: Column(Integer, default=0, nullable=False)
  COL ano_referencia: Column(Integer, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL descricao: Column(Text, nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
  ARGS: (CheckConstraint("tipo_titulacao IN ('COTUTELA', 'DUPLA_TITULACAO')", name='ck_cotutelas_tipo'), CheckConstraint('qtd_alunos_beneficiados >= 0', name='ck_cotutelas_qtd_beneficiados'))
=== cooperacao.py :: ProducaoDestaque -> producoes_destaque ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL tema_id: Column(String, nullable=False)
  COL instituicao_id: Column(String, nullable=True)
  COL titulo: Column(String, nullable=False)
  COL tipo_producao: Column(String, nullable=False)
  COL ano: Column(Integer, nullable=True)
  COL doi: Column(String, nullable=True)
  COL veiculo: Column(String, nullable=True)
  COL autores: Column(Text, nullable=True)
  COL is_impacto_nao_academico: Column(Boolean, default=False, nullable=False)
  COL detalhes_impacto: Column(Text, nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
=== cooperacao.py :: BancaInternacional -> bancas_internacionais ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL ppg_id: Column(String, nullable=False)
  COL nivel: Column(String, nullable=False)
  COL titulo_trabalho: Column(String, nullable=False)
  COL discente_nome: Column(String, nullable=False)
  COL membro_estrangeiro_nome: Column(String, nullable=False)
  COL ies_estrangeira: Column(String, nullable=False)
  COL pais_estrangeiro: Column(String, nullable=False)
  COL data_defesa: Column(Date, nullable=False)
  COL formato: Column(String, nullable=False)
  COL tipo_participacao: Column(String, nullable=True, default='examinador_externo')
  COL instituicao_id: Column(String, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL ano: Column(Integer, nullable=True)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
=== cooperacao.py :: RedeInternacional -> redes_internacionais ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False)
  COL instituicao_id: Column(String, nullable=False)
  COL ppg_id: Column(String, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL nome_rede: Column(String, nullable=False)
  COL sigla: Column(String, nullable=True)
  COL pais_sede: Column(String, nullable=True)
  COL regiao_geografica: Column(String, nullable=True)
  COL is_brics: Column(Boolean, default=False, nullable=False)
  COL papel_ies: Column(String, default='membro_pleno', nullable=False)
  COL qtd_paises: Column(Integer, nullable=True)
  COL ano_ingresso: Column(Integer, nullable=True)
  COL ano: Column(Integer, nullable=True)
  COL status: Column(String, default='ativa', nullable=False)
  COL evidencia_arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
=== cooperacao.py :: VisibilidadeInternacional -> visibilidade_internacional ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL instituicao_id: Column(String, nullable=False)
  COL ppg_id: Column(String, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL tipo_registro: Column(String, nullable=False)
  COL titulo: Column(String, nullable=False)
  COL entidade_organizadora: Column(String, nullable=True)
  COL pais: Column(String, nullable=True)
  COL regiao_geografica: Column(String, nullable=True)
  COL is_brics: Column(Boolean, default=False, nullable=False)
  COL cidade: Column(String, nullable=True)
  COL data_evento: Column(Date, nullable=True)
  COL ano: Column(Integer, nullable=True)
  COL papel_participacao: Column(String, nullable=True)
  COL publico_estimado: Column(Integer, default=0)
  COL descricao: Column(Text, nullable=True)
  COL evidencia_arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
=== curriculo.py :: DisciplinaIoc -> disciplinas_ioc ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL instituicao_id: Column(String, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL ppg_id: Column(String, nullable=False)
  COL nome: Column(String, nullable=False)
  COL idioma: Column(String, nullable=False)
  COL ano_letivo: Column(Integer, nullable=False)
  COL semestre: Column(Integer, nullable=False)
  COL matriculados: Column(Integer, nullable=False, default=0)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
  ARGS: (CheckConstraint('semestre IN (1, 2)', name='ck_disciplinas_ioc_semestre'), CheckConstraint('matriculados >= 0', name='ck_disciplinas_ioc_matriculados'))
=== curriculo.py :: IniciativaIoc -> iniciativas_ioc ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL instituicao_id: Column(String, nullable=False)
  COL tema_id: Column(String, nullable=True)
  COL ano: Column(Integer, nullable=True)
  COL nome: Column(String, nullable=False)
  COL tipo: Column(String, nullable=False)
  COL data_inicio: Column(Date, nullable=False)
  COL docentes: Column(Integer, nullable=False, default=0)
  COL discentes: Column(Integer, nullable=False, default=0)
  COL tecnicos: Column(Integer, nullable=False, default=0)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
  ARGS: (CheckConstraint('docentes >= 0 AND discentes >= 0 AND tecnicos >= 0', name='ck_iniciativas_ioc_participantes_positivos'),)
=== governanca.py :: PlanoAcaoPei -> plano_acao_pei ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL ies: Column(String, nullable=False)
  COL papel: Column(String)
  COL status: Column(String)
  COL data_envio: Column(Date)
  COL arquivo: Column(String, nullable=True)
  COL tamanho: Column(String, nullable=True)
  COL alinhamento_pdi: Column(JSONB)
  COL anuencia: Column(JSONB)
  COL pdi_referencia: Column(JSONB)
  COL ato_normativo: Column(String, nullable=True)
  COL ano_inicio: Column(Integer, nullable=True)
  COL ano_fim: Column(Integer, nullable=True)
  COL link_publico: Column(String, nullable=True)
  COL eixos: Column(JSONB, nullable=True)
  COL metas_resumo: Column(Text, nullable=True)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
=== governanca.py :: GovernancaIes -> governanca_ies ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL ies: Column(String, nullable=False)
  COL ano: Column(Integer)
  COL unidade_ri: Column(String)
  COL centro_linguistico: Column(String)
  COL recursos: Column(ARRAY(String))
  COL recursos_descricao: Column(Text)
  COL sem_recursos: Column(Boolean)
  COL ppgs_nota_5: Column(Integer)
  COL ppgs_nota_6: Column(Integer)
  COL ppgs_nota_7: Column(Integer)
  COL observacoes: Column(Text)
  COL semeado_de: Column(String)
  COL unidade_ri_arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL centro_linguistico_arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL recursos_arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
=== governanca.py :: ComiteRede -> comites ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False)
  COL tipo_comite: Column(String, nullable=False)
  COL descricao: Column(Text, nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
  ARGS: (CheckConstraint("tipo_comite IN ('GESTOR', 'ADMINISTRATIVO')", name='ck_comites_tipo'),)
=== governanca.py :: MembroComite -> membros_comite ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL comite_id: Column(UUID(as_uuid=True), ForeignKey('comites.id', ondelete='CASCADE'), nullable=False)
  COL instituicao_id: Column(String, nullable=False)
  COL nome_representante: Column(String, nullable=False)
  COL cargo_institucional: Column(String, nullable=True)
  COL papel_comite: Column(String, nullable=False)
  COL email: Column(String, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL ppg_id: Column(String, nullable=True)
  COL funcao_rede: Column(String, nullable=True)
  COL data_inicio: Column(Date, nullable=True)
  COL data_fim: Column(Date, nullable=True)
  COL status: Column(String, nullable=False, default='ativo')
  COL motivo_saida: Column(Text, nullable=True)
  COL portaria_arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
  ARGS: (CheckConstraint("papel_comite IN ('PRESIDENTE', 'MEMBRO_PRO_REITORIA', 'MEMBRO_RI', 'MEMBRO_EXTERNO', 'COORDENADOR_TEMA', 'REPRESENTANTE_PPG')", name='ck_membros_comite_papel'),)
=== governanca.py :: PlanoGovernanca -> plano_governanca ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), unique=True, nullable=False)
  COL organograma_deliberativo: Column(Text, nullable=True)
  COL politica_distribuicao_recursos: Column(Text, nullable=True)
  COL diretrizes_inclusao_assimetrias: Column(Text, nullable=True)
  COL plano_comunicacao_difusao: Column(Text, nullable=True)
  COL gestao_riscos_mitigacao: Column(Text, nullable=True)
  COL contrapartidas_institucionais: Column(Text, nullable=True)
  COL ano_vigencia: Column(Integer, nullable=True)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
=== governanca.py :: MarcoGovernanca -> marcos_governanca ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False)
  COL tipo_marco: Column(String, nullable=False)
  COL data_limite_capes: Column(Date, nullable=False)
  COL data_entrega_efetiva: Column(Date, nullable=True)
  COL status_entrega: Column(String, default='PENDENTE', nullable=False)
  COL percentual_cumprimento_metas: Column(Float, nullable=True)
  COL arquivo_comprobatorio_url: Column(String, nullable=True)
  COL observacoes: Column(Text, nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
  ARGS: (CheckConstraint("tipo_marco IN ('ATA_INICIAL_60_DIAS', 'RELATORIO_ANO_1', 'AVALIACAO_INTERMEDIARIA_ANO_2', 'RELATORIO_ANO_3', 'AVALIACAO_FINAL_ANO_5', 'INDICADORES_EVOLUCAO')", name='ck_marcos_governanca_tipo'), CheckConstraint("status_entrega IN ('PENDENTE', 'ENTREGUE', 'APROVADA_CAPES', 'REJEITADA')", name='ck_marcos_governanca_status'))
=== governanca.py :: AcaoComunicacao -> acoes_comunicacao ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False)
  COL data_publicacao: Column(Date, nullable=False)
  COL tipo_midia: Column(String, nullable=False)
  COL idioma: Column(String, nullable=False)
  COL titulo_acao: Column(String, nullable=False)
  COL url_comprovacao: Column(String, nullable=True)
  COL cita_capes: Column(Boolean, nullable=False, default=False, server_default=text('false'))
  COL instituicao_id: Column(String, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL ano: Column(Integer, nullable=True)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
  ARGS: (CheckConstraint("tipo_midia IN ('SITE_INSTITUCIONAL', 'REDE_SOCIAL', 'IMPRENSA', 'EVENTO', 'OUTRO')", name='ck_acoes_comunicacao_tipo_midia'), CheckConstraint("idioma IN ('PORTUGUES', 'INGLES', 'ESPANHOL', 'OUTRO')", name='ck_acoes_comunicacao_idioma'))
=== governanca.py :: CompartilhamentoInfraestrutura -> compartilhamento_infraestrutura ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False)
  COL ies_cedente_id: Column(String, nullable=False)
  COL ies_beneficiaria_id: Column(String, nullable=False)
  COL tema_id: Column(String, nullable=True)
  COL tipo_infraestrutura: Column(String, nullable=False)
  COL descricao_uso: Column(Text, nullable=True)
  COL qtd_beneficiarios: Column(Integer, default=0)
  COL ano: Column(Integer, nullable=True)
  COL evidencia_arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
  ARGS: (CheckConstraint('ies_cedente_id <> ies_beneficiaria_id', name='ck_compartilhamento_ies_distintas'),)
=== impacto.py :: ParceiroNaoAcademico -> parceiros_nao_academicos ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL instituicao_id: Column(String, nullable=False)
  COL tema_id: Column(String, nullable=False)
  COL nome_entidade: Column(String, nullable=False)
  COL tipo_entidade: Column(String, nullable=False)
  COL justificativa: Column(Text, nullable=False)
  COL data_inicio: Column(Date, nullable=True)
  COL data_fim: Column(Date, nullable=True)
  COL status: Column(String, default='ativo', nullable=False)
  COL ano: Column(Integer, nullable=True)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
  ARGS: (CheckConstraint("tipo_entidade IN ('EMPRESA', 'GOVERNO', 'TERCEIRO_SETOR', 'SOCIEDADE_CIVIL', 'POLO_INOVACAO')", name='ck_parceiros_nao_academicos_tipo'),)
=== impacto.py :: ProducaoImpactoSociedade -> producoes_impacto_sociedade ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL instituicao_id: Column(String, nullable=False)
  COL tema_id: Column(String, nullable=True)
  COL parceiro_id: Column(UUID(as_uuid=True), ForeignKey('parceiros_nao_academicos.id', ondelete='SET NULL'), nullable=True)
  COL nome_parceiro: Column(String, nullable=True)
  COL parceiro_envolvido: Column(String, nullable=True)
  COL titulo: Column(String, nullable=True)
  COL titulo_producao: Column(String, nullable=True)
  COL tipo_producao: Column(String, nullable=True, default='tecnica')
  COL impacto_gerado: Column(Text, nullable=True)
  COL descricao_impacto: Column(Text, nullable=True)
  COL ano: Column(Integer, nullable=True)
  COL autores: Column(Text, nullable=True)
  COL detalhes: Column(Text, nullable=True)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
=== indicadores.py :: DimensaoIndicador -> dimensao_indicador ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL dim: Column(Integer)
  COL nome: Column(String)
  COL valor: Column(Numeric)
  COL meta: Column(Numeric)
  COL label: Column(String)
  COL ies: Column(String, nullable=True)
  COL ppg: Column(String, nullable=True)
  COL data_inicio: Column(Date)
  COL atualizado_em: Column(Date)
  COL atualizado_por: Column(String)
  COL fonte_auto: Column(String)
  COL tipo: Column(String)
  COL unidade: Column(String)
  COL proxima: Column(Date, nullable=True)
  COL observacao: Column(Text)
  COL periodo_referencia: Column(String)
  COL plano_acao_id: Column(UUID(as_uuid=True), ForeignKey('plano_acao.id', ondelete='CASCADE'), nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL marco_ano_avaliacao: Column(String, nullable=True)
=== indicadores.py :: DimensaoBaseline -> dimensao_baseline ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL ies: Column(String, nullable=False)
  COL label: Column(String)
  COL vals: Column(ARRAY(Integer))
  COL ordem: Column(Integer)
=== mobilidade.py :: DiagnosticoMobilidade -> diagnostico_mobilidade ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL instituicao_id: Column(String, nullable=False)
  COL continente: Column(String, nullable=False)
  COL tipo_fluxo: Column(String, nullable=False)
  COL modalidade: Column(String, nullable=False)
  COL qtd_bolsas: Column(Integer, nullable=False, default=0)
  COL ano_referencia: Column(Integer, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL categoria_beneficiario: Column(String, nullable=True)
  COL agencia_fomento: Column(String, nullable=True)
  COL com_acordo: Column(Boolean, nullable=True)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
  ARGS: (CheckConstraint("continente IN ('AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA')", name='ck_diagnostico_mobilidade_continente'), CheckConstraint("tipo_fluxo IN ('IN', 'OUT')", name='ck_diagnostico_mobilidade_tipo_fluxo'), CheckConstraint('qtd_bolsas >= 0', name='ck_diagnostico_mobilidade_qtd_bolsas'))
=== mobilidade.py :: BolsaMobilidade -> bolsas_mobilidade ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL instituicao_id: Column(String, nullable=False)
  COL beneficiario_id: Column(String, nullable=True)
  COL beneficiario_nome: Column(String, nullable=True)
  COL modalidade: Column(String, nullable=False)
  COL duracao_meses: Column(Numeric, nullable=True)
  COL duracao_dias: Column(Integer, nullable=True)
  COL tipo_fluxo: Column(String, nullable=False)
  COL pais_destino: Column(String, nullable=True)
  COL pais_origem: Column(String, nullable=True)
  COL continente: Column(String, nullable=True)
  COL is_brics: Column(Boolean, default=False, nullable=False)
  COL com_acordo: Column(Boolean, default=False, nullable=False)
  COL acordo_id: Column(UUID(as_uuid=True), ForeignKey('acordos_cooperacao.id', ondelete='SET NULL'), nullable=True)
  COL categoria_beneficiario: Column(String, nullable=True)
  COL ppg_id: Column(String, nullable=True)
  COL fonte_recurso: Column(String, nullable=True)
  COL data_inicio: Column(Date, nullable=True)
  COL data_fim: Column(Date, nullable=True)
  COL status: Column(String, default='planejada')
  COL valor_mensal: Column(Numeric, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL projeto_id: Column(String, nullable=True)
  COL ano: Column(Integer, nullable=True)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL origem_registro: Column(String, default='MANUAL_EXTERNO', nullable=False)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
  ARGS: (CheckConstraint("tipo_fluxo IN ('IN', 'OUT')", name='ck_bolsas_mobilidade_tipo_fluxo'), CheckConstraint("origem_registro IN ('SISTEMA_PEDIDOS', 'MANUAL_EXTERNO')", name='ck_bolsas_origem_registro'))
=== mobilidade.py :: MissaoTrabalho -> missoes_trabalho ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL titulo: Column(String, nullable=False)
  COL descricao: Column(Text, nullable=True)
  COL membro_nome: Column(String, nullable=True)
  COL pais_destino: Column(String, nullable=False)
  COL duracao_dias: Column(Integer, nullable=False)
  COL auxilio_deslocamento: Column(Boolean, default=False, nullable=False)
  COL seguro_viagem: Column(Boolean, default=False, nullable=False)
  COL instituicao_id: Column(String, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL projeto_id: Column(String, nullable=True)
  COL data_inicio: Column(Date, nullable=True)
  COL data_fim: Column(Date, nullable=True)
  COL valor_total: Column(Numeric, nullable=True)
  COL categoria_membro: Column(String, nullable=True)
  COL tipo_missao: Column(String, nullable=True)
  COL com_acordo: Column(Boolean, default=False, nullable=False)
  COL acordo_id: Column(UUID(as_uuid=True), ForeignKey('acordos_cooperacao.id', ondelete='SET NULL'), nullable=True)
  COL valor_passagens: Column(Numeric(14, 2), nullable=True)
  COL valor_diarias: Column(Numeric(14, 2), nullable=True)
  COL valor_seguro: Column(Numeric(14, 2), nullable=True)
  COL ano: Column(Integer, nullable=True)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL origem_registro: Column(String, default='MANUAL_EXTERNO', nullable=False)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
  ARGS: (CheckConstraint('duracao_dias >= 7 AND duracao_dias <= 20', name='ck_missoes_trabalho_duracao_dias'), CheckConstraint("origem_registro IN ('SISTEMA_PEDIDOS', 'MANUAL_EXTERNO')", name='ck_missoes_origem_registro'), CheckConstraint('(CASE WHEN instituicao_id IS NOT NULL THEN 1 ELSE 0 END + CASE WHEN tema_id IS NOT NULL THEN 1 ELSE 0 END + CASE WHEN projeto_id IS NOT NULL THEN 1 ELSE 0 END) = 1', name='ck_missoes_trabalho_nivel_exclusivo'))
=== onda0_entidades.py :: RiscoInstitucional -> riscos ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False, index=True)
  COL instituicao_id: Column(String, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL ano_referencia: Column(Integer, nullable=True)
  COL titulo: Column(String, nullable=False)
  COL categoria: Column(String, nullable=True)
  COL probabilidade: Column(String, nullable=True)
  COL impacto: Column(String, nullable=True)
  COL responsavel: Column(String, nullable=True)
  COL status: Column(String, default='identificado', nullable=True)
  COL mitigacao: Column(Text, nullable=True)
  COL prazo_mitigacao: Column(Date, nullable=True)
  COL evidencia_arquivo_id: Column(String, nullable=True)
  COL criado_em: Column(DateTime(timezone=True), default=agora_utc)
  COL atualizado_em: Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)
=== onda0_entidades.py :: ReuniaoRede -> reunioes ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False, index=True)
  COL ies: Column(String, nullable=True)
  COL instancia: Column(String, nullable=True)
  COL data: Column(Date, nullable=True)
  COL primeira_reuniao: Column(Boolean, default=False)
  COL pauta: Column(Text, nullable=True)
  COL participantes: Column(JSONB, nullable=True)
  COL deliberacoes: Column(Text, nullable=True)
  COL arquivo_ata: Column(String, nullable=True)
  COL data_envio_capes: Column(Date, nullable=True)
  COL criado_em: Column(DateTime(timezone=True), default=agora_utc)
  COL atualizado_em: Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)
=== onda0_entidades.py :: TermoOutorga -> termos ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False, index=True)
  COL ies: Column(String, nullable=True)
  COL tipo: Column(String, nullable=True)
  COL numero_processo: Column(String, nullable=True)
  COL parte_tipo: Column(String, nullable=True)
  COL parte_id: Column(String, nullable=True)
  COL data_assinatura: Column(Date, nullable=True)
  COL local_assinatura: Column(String, nullable=True)
  COL vigencia_inicio: Column(Date, nullable=True)
  COL vigencia_fim: Column(Date, nullable=True)
  COL data_envio_capes: Column(Date, nullable=True)
  COL arquivo_assinado: Column(String, nullable=True)
  COL codigo_validacao_capes: Column(String, nullable=True)
  COL status: Column(String, default='vigente', nullable=True)
  COL criado_em: Column(DateTime(timezone=True), default=agora_utc)
  COL atualizado_em: Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)
=== onda0_entidades.py :: DespesaRede -> despesas ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False, index=True)
  COL ies: Column(String, nullable=True)
  COL tema: Column(String, nullable=True)
  COL projeto_id: Column(String, nullable=True)
  COL pedido_id: Column(String, nullable=True)
  COL data_despesa: Column(Date, nullable=True)
  COL tipo_despesa: Column(String, nullable=True)
  COL subtipo_despesa: Column(Text, nullable=True)
  COL forma_pagamento: Column(String, nullable=True)
  COL numero_comprovante: Column(String, nullable=True)
  COL declaracao_ausencia_parentesco: Column(Boolean, default=False)
  COL valor: Column(Numeric(14, 2), nullable=True)
  COL orcamento_id: Column(String, nullable=True)
  COL instituicao_id: Column(String, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL exercicio: Column(Integer, nullable=True)
  COL rubrica: Column(String, nullable=True)
  COL meio_pagamento_auxpe: Column(String, nullable=True)
  COL vedacao_verificada: Column(Boolean, default=False)
  COL arquivo_id: Column(String, nullable=True)
  COL criado_em: Column(DateTime(timezone=True), default=agora_utc)
  COL atualizado_em: Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)
=== onda0_entidades.py :: RepasseRecurso -> repasses ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False, index=True)
  COL ies: Column(String, nullable=True)
  COL numero_auxpe: Column(String, nullable=True)
  COL numero_processo: Column(String, nullable=True)
  COL situacao: Column(String, nullable=True)
  COL tipo_instrumento: Column(String, nullable=True)
  COL valor_repassado: Column(Numeric(14, 2), nullable=True)
  COL criado_em: Column(DateTime(timezone=True), default=agora_utc)
  COL atualizado_em: Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)
=== onda0_entidades.py :: ComunicacaoPpg -> comunicacao_ppgs ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False, index=True)
  COL ies: Column(String, nullable=True)
  COL ppg: Column(String, nullable=True)
  COL nota: Column(String, nullable=True)
  COL idiomas: Column(JSONB, nullable=True)
  COL link: Column(String, nullable=True)
  COL traducao_verificada_em: Column(Date, nullable=True)
  COL situacao_pagina: Column(String, nullable=True)
  COL observacoes: Column(Text, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL ano: Column(Integer, nullable=True)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime(timezone=True), default=agora_utc)
  COL atualizado_em: Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)
=== onda0_entidades.py :: AcolhimentoIah -> acolhimento_iah ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False, index=True)
  COL ies: Column(String, nullable=True)
  COL instituicao_id: Column(String, nullable=True)
  COL tipo: Column(String, nullable=True)
  COL titulo: Column(String, nullable=True)
  COL data_inicio: Column(Date, nullable=True)
  COL data_fim: Column(Date, nullable=True)
  COL publico_alvo: Column(String, nullable=True)
  COL qtd_atendidos: Column(Integer, nullable=True)
  COL descricao: Column(Text, nullable=True)
  COL arquivo_id: Column(String, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL ano: Column(Integer, nullable=True)
  COL dados_extras: Column(JSONB, nullable=True)
  COL criado_em: Column(DateTime(timezone=True), default=agora_utc)
  COL atualizado_em: Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)
=== onda0_entidades.py :: PropriedadeIntelectual -> propriedade_intelectual ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False, index=True)
  COL ies: Column(String, nullable=True)
  COL projeto_id: Column(String, nullable=True)
  COL tipo: Column(String, nullable=True)
  COL titulo: Column(String, nullable=False)
  COL numero_deposito: Column(String, nullable=True)
  COL data_deposito: Column(Date, nullable=True)
  COL orgao: Column(String, nullable=True)
  COL pais: Column(String, nullable=True)
  COL status: Column(String, nullable=True)
  COL vantagens_auferidas: Column(Text, nullable=True)
  COL data_comunicacao_capes: Column(Date, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL ano: Column(Integer, nullable=True)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime(timezone=True), default=agora_utc)
  COL atualizado_em: Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)
=== onda0_entidades.py :: DocumentoRede -> documentos ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False, index=True)
  COL ies: Column(String, nullable=True)
  COL escopo: Column(String, nullable=True)
  COL vinculo_id: Column(String, nullable=True)
  COL tipo: Column(String, nullable=True)
  COL etapa: Column(String, nullable=True)
  COL obrigatorio_para: Column(String, nullable=True)
  COL prazo: Column(Date, nullable=True)
  COL data_envio: Column(Date, nullable=True)
  COL status: Column(String, nullable=True)
  COL arquivo: Column(String, nullable=True)
  COL criado_em: Column(DateTime(timezone=True), default=agora_utc)
  COL atualizado_em: Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)
=== onda0_entidades.py :: EditalInterno -> editais_internos ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False, index=True)
  COL ies_emissora: Column(String, nullable=True)
  COL numero: Column(String, nullable=True)
  COL titulo: Column(String, nullable=False)
  COL tipo_fluxo: Column(String, nullable=True)
  COL publico_alvo: Column(String, nullable=True)
  COL vagas: Column(Integer, nullable=True)
  COL data_publicacao: Column(Date, nullable=True)
  COL data_resultado: Column(Date, nullable=True)
  COL link: Column(String, nullable=True)
  COL criado_em: Column(DateTime(timezone=True), default=agora_utc)
  COL atualizado_em: Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)
=== onda0_entidades.py :: BolsaCota -> bolsas_cotas ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False, index=True)
  COL ies: Column(String, nullable=True)
  COL tema: Column(String, nullable=True)
  COL projeto_id: Column(String, nullable=True)
  COL ano: Column(Integer, nullable=True)
  COL modalidade: Column(String, nullable=True)
  COL destino: Column(String, nullable=True)
  COL duracao_meses: Column(Integer, nullable=True)
  COL quantidade: Column(Integer, nullable=True)
  COL valor_unitario: Column(Numeric(14, 2), nullable=True)
  COL valor_total: Column(Numeric(14, 2), nullable=True)
  COL valor_original_aprovado: Column(Numeric(14, 2), nullable=True)
  COL alocacao_instancia: Column(String, nullable=True)
  COL alocacao_tema: Column(String, nullable=True)
  COL alocacao_projeto_id: Column(String, nullable=True)
  COL criado_em: Column(DateTime(timezone=True), default=agora_utc)
  COL atualizado_em: Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)
=== onda0_entidades.py :: BeneficiarioRede -> beneficiarios ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False, index=True)
  COL nome: Column(String, nullable=False)
  COL vinculo: Column(String, nullable=True)
  COL ies: Column(String, nullable=True)
  COL ppg: Column(String, nullable=True)
  COL genero: Column(String, nullable=True)
  COL pcd: Column(String, nullable=True)
  COL faixa_socioeconomica: Column(String, nullable=True)
  COL ordem: Column(Integer, nullable=True)
  COL aposentado: Column(Boolean, default=False)
  COL cpf: Column(String, nullable=True)
  COL data_nascimento: Column(Date, nullable=True)
  COL email: Column(String, nullable=True)
  COL endereco_brasil: Column(Text, nullable=True)
  COL instituicao_exterior: Column(String, nullable=True)
  COL nacionalidade: Column(String, nullable=True)
  COL orcid_id: Column(String, nullable=True)
  COL pais_residencia: Column(String, nullable=True)
  COL passaporte: Column(String, nullable=True)
  COL raca_cor: Column(String, nullable=True)
  COL regime_vinculo: Column(String, nullable=True)
  COL lattes_id: Column(String, nullable=True)
  COL codigo_sucupira_ppg: Column(String, nullable=True)
  COL cadastro_completo: Column(Boolean, default=False)
  COL origem: Column(String, nullable=True)
  COL criado_por_pedido: Column(String, nullable=True)
  COL criado_em: Column(DateTime(timezone=True), default=agora_utc)
  COL atualizado_em: Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)
=== onda0_entidades.py :: DiagnosticoSwot -> diagnostico_swot ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False, index=True)
  COL forcas: Column(Text, nullable=True)
  COL fraquezas: Column(Text, nullable=True)
  COL oportunidades: Column(Text, nullable=True)
  COL ameacas: Column(Text, nullable=True)
  COL criado_em: Column(DateTime(timezone=True), default=agora_utc)
  COL atualizado_em: Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)
=== orcamento.py :: Orcamento -> orcamento ===
  COL id: Column(String, primary_key=True)
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL escopo: Column(String)
  COL nome: Column(String)
  COL coordenador: Column(String, nullable=True)
  COL papel: Column(String, nullable=True)
  COL aprovado: Column(Numeric)
  COL executado: Column(Numeric)
  COL exercicio: Column(Integer)
  COL ano_exercicio: Column(Integer, nullable=True)
  COL fonte: Column(String)
  COL fonte_nome: Column(String)
  COL instrumento_repasse: Column(String)
  COL missao_parametros: Column(JSONB)
  COL natureza_despesa: Column(String)
  COL nivel: Column(String)
  COL instituicao_id: Column(String, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL projeto_id: Column(String, ForeignKey('projeto.id', ondelete='SET NULL'), nullable=True)
  COL rubrica: Column(String)
  COL solicitado: Column(Numeric)
  COL valor_empenhado: Column(Numeric)
  COL tema: Column(String, nullable=True)
  COL ies: Column(String, nullable=True)
  COL tipo_recurso_auxpe: Column(String, nullable=True)
  COL vedacao_verificada: Column(Boolean, default=False)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  ARGS: (CheckConstraint('(CASE WHEN instituicao_id IS NOT NULL THEN 1 ELSE 0 END + CASE WHEN tema_id IS NOT NULL THEN 1 ELSE 0 END + CASE WHEN projeto_id IS NOT NULL THEN 1 ELSE 0 END) = 1', name='ck_orcamento_recurso_nivel_exclusivo'),)
=== orcamento.py :: Contrapartida -> contrapartidas ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String(64), ForeignKey('painel_config.rede_id'), nullable=False)
  COL ies: Column(String(64), nullable=False)
  COL tipo: Column(String(64), nullable=False)
  COL codigo_contrapartida: Column(String(64), nullable=True)
  COL descricao: Column(Text, nullable=False)
  COL valor_estimado: Column(Numeric(12, 2), nullable=False, default=0)
  COL exercicio: Column(Integer, nullable=False)
  COL responsavel: Column(String(255), nullable=True)
  COL status: Column(String(32), nullable=False, default='ofertada')
  COL comprovacao: Column(Text, nullable=True)
  COL arquivo_url: Column(String(500), nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime(timezone=True), default=agora_utc)
  COL atualizado_em: Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)
=== orcamento.py :: Fap -> faps ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String(64), ForeignKey('painel_config.rede_id'), nullable=False)
  COL fap: Column(String(128), nullable=False)
  COL ies_beneficiaria: Column(String(64), nullable=False)
  COL itens_fomentados: Column(ARRAY(String), nullable=True)
  COL valor_estimado: Column(Numeric(12, 2), nullable=False, default=0)
  COL valor_repassado: Column(Numeric(12, 2), default=0)
  COL valor_executado: Column(Numeric(12, 2), default=0)
  COL exercicio: Column(Integer, nullable=False)
  COL status: Column(String(32), nullable=False, default='vigente')
  COL tema_id: Column(String, nullable=True)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime(timezone=True), default=agora_utc)
  COL atualizado_em: Column(DateTime(timezone=True), default=agora_utc, onupdate=agora_utc)
=== producao.py :: ProducaoIntelectual -> producoes_intelectuais ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL instituicao_id: Column(String, nullable=False)
  COL tema_id: Column(String, nullable=False)
  COL fase_projeto: Column(String, default='EXECUCAO_VIGENCIA', nullable=False)
  COL categoria: Column(String, default='CIENTIFICA', nullable=False)
  COL subtipo: Column(String, nullable=True)
  COL titulo: Column(String, nullable=False)
  COL is_destaque_impacto: Column(Boolean, default=False, nullable=False)
  COL descricao: Column(Text, nullable=True)
  COL resultados_obtidos_esperados: Column(Text, nullable=True)
  COL impactos_obtidos_esperados: Column(Text, nullable=True)
  COL agencias_fomentadoras: Column(String, nullable=True)
  COL possui_credito_capes: Column(Boolean, default=False, nullable=False)
  COL registrado_lattes_inpi: Column(Boolean, default=False, nullable=False)
  COL ano: Column(Integer, nullable=True)
  COL doi: Column(String, nullable=True)
  COL veiculo: Column(String, nullable=True)
  COL issn_isbn: Column(String, nullable=True)
  COL coautores_estrangeiros: Column(Text, nullable=True)
  COL paises_coautores: Column(ARRAY(String), nullable=True)
  COL ppg_id: Column(String, nullable=True)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
  ARGS: (CheckConstraint("fase_projeto IN ('DIAGNOSTICO_2017_2024', 'EXECUCAO_VIGENCIA')", name='ck_producoes_intelectuais_fase'), CheckConstraint("categoria IN ('CIENTIFICA', 'TECNOLOGICA', 'IMPACTO_SOCIEDADE', 'DIVULGACAO')", name='ck_producoes_intelectuais_categoria'))
=== rede.py :: PainelConfig -> painel_config ===
  COL rede_id: Column(String, primary_key=True)
  COL periodo_inicio: Column(String)
  COL periodo_fim: Column(String)
  COL atualizado_em: Column(Date)
  COL rede_nome: Column(String)
  COL tecnico_capes: Column(JSONB)
  COL data_assinatura_termo_outorga: Column(Date)
  COL data_ata_primeira_reuniao: Column(Date)
=== rede.py :: DiagnosticoIes -> diagnostico_ies ===
  COL ies: Column(String, primary_key=True)
  COL rede_id: Column(String, primary_key=True)
  COL papel: Column(String)
  COL is_coordenadora: Column(Boolean, default=False, nullable=False)
  COL possui_centro_idiomas: Column(Boolean, default=False, nullable=False)
  COL possui_unidade_relacoes_internacionais: Column(Boolean, default=False, nullable=False)
  COL municipio: Column(String)
  COL uf: Column(String(2))
  COL status: Column(String)
  COL data_envio: Column(Date)
  COL base: Column(ARRAY(Integer))
  COL atual: Column(ARRAY(Integer))
  COL ppgs: Column(JSONB)
  COL infraestrutura: Column(JSONB)
  COL anuencia_proposta: Column(JSONB)
  COL apoio_fap: Column(JSONB)
  COL cnpj: Column(String(14))
  COL contrapartidas: Column(JSONB)
  COL cotutela_dupla_titulacao: Column(JSONB)
  COL curriculo_lingua_estrangeira: Column(JSONB)
  COL dirigente_maximo: Column(JSONB)
  COL endereco_sede: Column(String)
  COL governanca_institucional: Column(JSONB)
  COL instrumento_repasse: Column(JSONB)
  COL integracao_sociedade_civil: Column(JSONB)
  COL nao_possui: Column(JSONB)
  COL natureza_juridica: Column(String)
  COL nome_completo: Column(String)
  COL outras_iniciativas: Column(Text)
  COL outras_redes: Column(JSONB)
  COL pdi: Column(JSONB)
  COL periodos_apurados: Column(ARRAY(String))
=== rede.py :: Projeto -> projeto ===
  COL id: Column(String, primary_key=True)
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL tema_id: Column(String, nullable=False)
  COL titulo: Column(String, nullable=False)
  COL descricao: Column(Text, nullable=True)
  COL coordenador: Column(String, nullable=True)
  COL ies_executora: Column(String, nullable=True)
  COL status: Column(String, default='ativo')
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc)
=== rede.py :: Tema -> tema ===
  COL nome: Column(String, primary_key=True)
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), primary_key=True)
  COL numero: Column(Integer)
  COL coordenador: Column(String, nullable=True)
  COL coordenador_id: Column(String, nullable=True)
  COL ods: Column(ARRAY(Integer))
  COL politicas: Column(ARRAY(String))
  COL coordenadores: Column(JSONB)
  COL grandes_areas: Column(ARRAY(String))
  COL ies_participantes: Column(ARRAY(String))
  COL justificativa: Column(Text)
  COL objetivos: Column(Text)
  COL ppgs: Column(JSONB)
=== rede.py :: PlanoAcao -> plano_acao ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL tema_nome: Column(String, nullable=False)
  COL ies: Column(String)
  COL numero: Column(Integer)
  COL titulo: Column(String)
  COL descricao: Column(Text)
  COL tipo: Column(String)
  COL responsavel: Column(String)
  COL parceiro: Column(String, nullable=True)
  COL status: Column(String)
  COL progresso: Column(Integer)
  COL data_inicio: Column(Date)
  COL data_fim: Column(Date)
  COL prazo: Column(Date)
  COL orcamento: Column(Numeric, nullable=True)
  COL ods: Column(ARRAY(Integer))
  COL politicas: Column(ARRAY(String))
  COL reduz_assimetrias: Column(Boolean)
  COL justificativa_nao_execucao: Column(Text, nullable=True)
  COL indicadores: Column(JSONB)
  COL justificativa: Column(Text, nullable=True)
  COL objetivos: Column(Text, nullable=True)
  COL alinhamento_ods: Column(JSONB, nullable=True)
  COL acoes_inclusao: Column(Text, nullable=True)
  COL ano_meta: Column(Integer, nullable=True)
  COL ies_participantes: Column(ARRAY(String), nullable=True)
  COL marco_ano_avaliacao: Column(String, nullable=True)
  COL meta_2_ano: Column(Numeric, nullable=True)
  COL meta_5_ano: Column(Numeric, nullable=True)
  COL valor_atingido_2_ano: Column(Numeric, nullable=True)
  COL valor_atingido_5_ano: Column(Numeric, nullable=True)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL indicadores_metas: Column(JSONB, nullable=True)
  COL estrategias_comunicacao_externa: Column(Text, nullable=True)
  COL mecanismos_transferencia_conhecimento: Column(Text, nullable=True)
=== rede.py :: TemaPpg -> tema_ppg ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id'), nullable=False)
  COL tema_nome: Column(String, nullable=False)
  COL ies: Column(String, nullable=False)
  COL codigo_ppg: Column(String, nullable=False)
  COL nome_ppg: Column(String, nullable=True)
  COL nota: Column(Integer, nullable=False)
  COL is_ies_coordenadora: Column(Boolean, default=False, nullable=False)
  COL area_avaliacao: Column(String, nullable=True)
  COL modalidade: Column(String, nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc)
=== relatorios.py :: RelatorioPrestacaoContas -> relatorios_prestacao_contas ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL rede_id: Column(String, ForeignKey('painel_config.rede_id', ondelete='CASCADE'), nullable=False)
  COL ies: Column(String, nullable=True)
  COL tema_id: Column(String, nullable=True)
  COL tipo_relatorio: Column(String, nullable=False)
  COL ano_referencia: Column(Integer, nullable=True)
  COL titulo: Column(String, nullable=True)
  COL prazo_limite: Column(Date, nullable=True)
  COL status: Column(String, default='PENDENTE', nullable=False)
  COL conteudo: Column(JSONB, nullable=False, default=dict)
  COL percentual_completude: Column(Float, default=0.0, nullable=False)
  COL campos_preenchidos: Column(Integer, default=0, nullable=False)
  COL campos_totais: Column(Integer, default=0, nullable=False)
  COL arquivo_id: Column(UUID(as_uuid=True), ForeignKey('arquivos.id', ondelete='SET NULL'), nullable=True)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc, onupdate=agora_utc)
  ARGS: (CheckConstraint("tipo_relatorio IN ('PRESTACAO_CONTAS_FINANCEIRA', 'RELATORIO_ANUAL_MONITORAMENTO', 'AVALIACAO_INTERMEDIARIA', 'AVALIACAO_FINAL', 'INDICADORES_EVOLUCAO')", name='ck_relatorios_tipo'), CheckConstraint("status IN ('PENDENTE', 'EM_PREENCHIMENTO', 'CONCLUIDO', 'ENVIADO', 'APROVADO')", name='ck_relatorios_status'))
=== usuario.py :: Usuario -> usuarios ===
  COL id: Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, server_default=text('gen_random_uuid()'))
  COL google_id: Column(String, nullable=True)
  COL email: Column(String, unique=True, nullable=False, index=True)
  COL nome: Column(String, nullable=True)
  COL foto: Column(String, nullable=True)
  COL plataforma: Column(Boolean, default=False)
  COL criado_em: Column(DateTime, default=agora_utc)
  COL atualizado_em: Column(DateTime, default=agora_utc)
```
### 1.2 Cadeia de Migrations Alembic Aplicadas
| Arquivo | Revision | Down Revision |
|---|---|---|
| `c0ffee0001ab_initial_schema.py` | `c0ffee0001ab` | `None` |
| `a1b2c3d4e5f6_continentes_puros_brics_ortogonal.py` | `a1b2c3d4e5f6` | `c0ffee0001ab` |
| `b2c3d4e5f6a7_drop_pei_columns_governanca_ies.py` | `b2c3d4e5f6a7` | `a1b2c3d4e5f6` |
| `c3d4e5f6a7b8_add_finalidade_acordos_cooperacao.py` | `c3d4e5f6a7b8` | `b2c3d4e5f6a7` |
| `d4e5f6a7b8c9_create_bancas_internacionais.py` | `d4e5f6a7b8c9` | `c3d4e5f6a7b8` |
| `e5f6a7b8c9d0_create_contrapartidas_faps.py` | `e5f6a7b8c9d0` | `d4e5f6a7b8c9` |
| `f6a7b8c9d0e1_create_onda0_relational_tables.py` | `f6a7b8c9d0e1` | `e5f6a7b8c9d0` |
| `a2b3c4d5e6f7_onda1_padronizacao_4_eixos_e_producao.py` | `a2b3c4d5e6f7` | `f6a7b8c9d0e1` |
| `b3c4d5e6f7a8_onda2_lacunas_normativas_edital.py` | `b3c4d5e6f7a8` | `a2b3c4d5e6f7` |
| `c4d5e6f7a8b9_dimensao2_visibilidade_e_bancas.py` | `c4d5e6f7a8b9` | `b3c4d5e6f7a8` |
| `d5e6f7a8b9c0_acordos_ppg_nivel_abrangencia.py` | `d5e6f7a8b9c0` | `c4d5e6f7a8b9` |
| `e6f7a8b9c0d1_onda3_conformidade_auxpe_e_metas_80.py` | `e6f7a8b9c0d1` | `d5e6f7a8b9c0` |
| `f7a8b9c0d1e2_onda4_views_analiticas_dashboards.py` | `f7a8b9c0d1e2` | `e6f7a8b9c0d1` |

### 1.3 Estado do Seed e Startup em `app/main.py`
- No `lifespan` de `app/main.py` (linhas 49-115):
  1. Garante a pasta local de uploads (`settings.upload_path`).
  2. Executa `alembic.command.upgrade(alembic_cfg, "head")` para sincronizar o schema.
  3. Executa `Base.metadata.create_all(bind=engine)`.
  4. Executa DDL idempotente (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS` e `CREATE OR REPLACE VIEW` para `planos_acao`, `instituicoes_rede`, `projetos_cooperacao`, `bolsas`, `missoes`, `parcerias`, `cotutelas`, `setor_nao_academico`, `producao_cientifica`, além de `CREATE TABLE IF NOT EXISTS arquivos`).
  5. **Não há seed automático de dados** no startup em `app/main.py`.

## 2. Inventário de Endpoints FastAPI (`app/routers/`)
Relação completa dos endpoints por router, indicando filtros globais da topologia (`ies`, `tema_id`, `ano`) e se o router utiliza armazenamento genérico JSONB (`colecoes_documentos`):
```text
=== auth.py (prefix=/api/auth, jsonb=False) ===
  GET    /api/auth/config -> auth_config | filters:[ies=False, tema=False, ano=False]
  POST   /api/auth/google -> login_google | filters:[ies=False, tema=False, ano=False]
  POST   /api/auth/login-admin -> login_admin | filters:[ies=False, tema=False, ano=False]
  GET    /api/auth/me -> obter_me | filters:[ies=False, tema=False, ano=False]
  GET    /api/auth/minhas-redes -> minhas_redes | filters:[ies=False, tema=False, ano=False]
=== casa.py (prefix=/api/casa, jsonb=False) ===
  GET    /api/casa/{rede_id}/eventos/estatisticas -> obter_estatisticas_eventos | filters:[ies=True, tema=False, ano=False]
  GET    /api/casa/{rede_id}/eventos -> listar_eventos | filters:[ies=False, tema=False, ano=False]
  POST   /api/casa/{rede_id}/eventos -> criar_evento | filters:[ies=False, tema=False, ano=False]
  GET    /api/casa/{rede_id}/eventos/{evento_id} -> obter_evento | filters:[ies=False, tema=False, ano=False]
  PUT    /api/casa/{rede_id}/eventos/{evento_id} -> atualizar_evento | filters:[ies=False, tema=False, ano=False]
  DELETE /api/casa/{rede_id}/eventos/{evento_id} -> remover_evento | filters:[ies=False, tema=False, ano=False]
  GET    /api/casa/{rede_id}/estrangeiros -> listar_presencas | filters:[ies=False, tema=False, ano=False]
  POST   /api/casa/{rede_id}/estrangeiros -> criar_presenca | filters:[ies=False, tema=False, ano=False]
  GET    /api/casa/{rede_id}/estrangeiros/{presenca_id} -> obter_presenca | filters:[ies=False, tema=False, ano=False]
  PUT    /api/casa/{rede_id}/estrangeiros/{presenca_id} -> atualizar_presenca | filters:[ies=False, tema=False, ano=False]
  DELETE /api/casa/{rede_id}/estrangeiros/{presenca_id} -> remover_presenca | filters:[ies=False, tema=False, ano=False]
=== colecoes_relacionais.py (prefix=/api, jsonb=True) ===
  GET    /api/{rede}/{colecao} -> listar_relacional | filters:[ies=False, tema=False, ano=False]
  GET    /api/{rede}/{colecao}/{doc_id} -> obter_relacional | filters:[ies=False, tema=False, ano=False]
  POST   /api/{rede}/{colecao} -> criar_relacional | filters:[ies=False, tema=False, ano=False]
  PUT    /api/{rede}/{colecao}/{doc_id} -> atualizar_relacional | filters:[ies=False, tema=False, ano=False]
  DELETE /api/{rede}/{colecao}/{doc_id} -> excluir_relacional | filters:[ies=False, tema=False, ano=False]
=== coletores.py (prefix=/api/coletores, jsonb=False) ===
  POST   /api/coletores/executar -> disparar_coletores | filters:[ies=False, tema=False, ano=False]
=== configuracoes.py (prefix=/api/configuracoes, jsonb=False) ===
  GET    /api/configuracoes/{rede_id} -> obter | filters:[ies=False, tema=False, ano=False]
  PUT    /api/configuracoes/{rede_id} -> atualizar | filters:[ies=False, tema=False, ano=False]
=== cooperacao.py (prefix=/api/cooperacao, jsonb=False) ===
  GET    /api/cooperacao/{rede_id}/acordos/estatisticas -> obter_estatisticas_acordos | filters:[ies=True, tema=False, ano=False]
  GET    /api/cooperacao/{rede_id}/acordos -> listar_acordos | filters:[ies=False, tema=False, ano=False]
  GET    /api/cooperacao/{rede_id}/acordos/{acordo_id} -> obter_acordo | filters:[ies=False, tema=False, ano=False]
  POST   /api/cooperacao/{rede_id}/acordos -> criar_acordo | filters:[ies=False, tema=False, ano=False]
  PUT    /api/cooperacao/{rede_id}/acordos/{acordo_id} -> atualizar_acordo | filters:[ies=False, tema=False, ano=False]
  DELETE /api/cooperacao/{rede_id}/acordos/{acordo_id} -> deletar_acordo | filters:[ies=False, tema=False, ano=False]
  GET    /api/cooperacao/{rede_id}/parcerias -> listar_parcerias_alias | filters:[ies=False, tema=False, ano=False]
  POST   /api/cooperacao/{rede_id}/parcerias -> criar_parceria_alias | filters:[ies=False, tema=False, ano=False]
  GET    /api/cooperacao/{rede_id}/cotutelas/resumo-ppg -> obter_resumo_cotutelas | filters:[ies=True, tema=False, ano=False]
  GET    /api/cooperacao/{rede_id}/cotutelas -> listar_cotutelas | filters:[ies=False, tema=False, ano=False]
  GET    /api/cooperacao/{rede_id}/cotutelas/{cotutela_id} -> obter_cotutela | filters:[ies=False, tema=False, ano=False]
  POST   /api/cooperacao/{rede_id}/cotutelas -> criar_cotutela | filters:[ies=False, tema=False, ano=False]
  PUT    /api/cooperacao/{rede_id}/cotutelas/{cotutela_id} -> atualizar_cotutela | filters:[ies=False, tema=False, ano=False]
  DELETE /api/cooperacao/{rede_id}/cotutelas/{cotutela_id} -> deletar_cotutela | filters:[ies=False, tema=False, ano=False]
  GET    /api/cooperacao/{rede_id}/producoes-destaque/estatisticas -> obter_estatisticas_producoes | filters:[ies=True, tema=False, ano=False]
  GET    /api/cooperacao/{rede_id}/producoes-destaque -> listar_producoes | filters:[ies=False, tema=True, ano=False]
  GET    /api/cooperacao/{rede_id}/producoes-destaque/{producao_id} -> obter_producao | filters:[ies=False, tema=False, ano=False]
  POST   /api/cooperacao/{rede_id}/producoes-destaque -> criar_producao | filters:[ies=False, tema=False, ano=False]
  PUT    /api/cooperacao/{rede_id}/producoes-destaque/{producao_id} -> atualizar_producao | filters:[ies=False, tema=False, ano=False]
  DELETE /api/cooperacao/{rede_id}/producoes-destaque/{producao_id} -> deletar_producao | filters:[ies=False, tema=False, ano=False]
  GET    /api/cooperacao/{rede_id}/bancas -> listar_bancas | filters:[ies=False, tema=False, ano=False]
  POST   /api/cooperacao/{rede_id}/bancas -> criar_banca | filters:[ies=False, tema=False, ano=False]
  PUT    /api/cooperacao/{rede_id}/bancas/{banca_id} -> atualizar_banca | filters:[ies=False, tema=False, ano=False]
  DELETE /api/cooperacao/{rede_id}/bancas/{banca_id} -> deletar_banca | filters:[ies=False, tema=False, ano=False]
  GET    /api/cooperacao/{rede_id}/projetos-cooperacao/estatisticas -> obter_estatisticas_projetos_cooperacao | filters:[ies=True, tema=False, ano=False]
  GET    /api/cooperacao/{rede_id}/projetos-cooperacao -> listar_projetos_cooperacao | filters:[ies=False, tema=False, ano=False]
  POST   /api/cooperacao/{rede_id}/projetos-cooperacao -> criar_projeto_cooperacao | filters:[ies=False, tema=False, ano=False]
  GET    /api/cooperacao/{rede_id}/projetos-cooperacao/{projeto_id} -> obter_projeto_cooperacao | filters:[ies=False, tema=False, ano=False]
  PUT    /api/cooperacao/{rede_id}/projetos-cooperacao/{projeto_id} -> atualizar_projeto_cooperacao | filters:[ies=False, tema=False, ano=False]
  DELETE /api/cooperacao/{rede_id}/projetos-cooperacao/{projeto_id} -> remover_projeto_cooperacao | filters:[ies=False, tema=False, ano=False]
  GET    /api/cooperacao/{rede_id}/redes-internacionais/estatisticas -> obter_estatisticas_redes_internacionais | filters:[ies=True, tema=False, ano=False]
  GET    /api/cooperacao/{rede_id}/redes-internacionais -> listar_redes_internacionais | filters:[ies=True, tema=False, ano=False]
  POST   /api/cooperacao/{rede_id}/redes-internacionais -> criar_rede_internacional | filters:[ies=False, tema=False, ano=False]
  PUT    /api/cooperacao/{rede_id}/redes-internacionais/{item_id} -> atualizar_rede_internacional | filters:[ies=False, tema=False, ano=False]
  DELETE /api/cooperacao/{rede_id}/redes-internacionais/{item_id} -> remover_rede_internacional | filters:[ies=False, tema=False, ano=False]
  GET    /api/cooperacao/{rede_id}/visibilidade-internacional/estatisticas -> obter_estatisticas_visibilidade_internacional | filters:[ies=True, tema=False, ano=False]
  GET    /api/cooperacao/{rede_id}/visibilidade-internacional -> listar_visibilidade_internacional | filters:[ies=True, tema=False, ano=False]
  POST   /api/cooperacao/{rede_id}/visibilidade-internacional -> criar_visibilidade_internacional | filters:[ies=False, tema=False, ano=False]
  PUT    /api/cooperacao/{rede_id}/visibilidade-internacional/{item_id} -> atualizar_visibilidade_internacional | filters:[ies=False, tema=False, ano=False]
  DELETE /api/cooperacao/{rede_id}/visibilidade-internacional/{item_id} -> remover_visibilidade_internacional | filters:[ies=False, tema=False, ano=False]
=== curriculo.py (prefix=/api/curriculo, jsonb=False) ===
  GET    /api/curriculo/{rede_id}/disciplinas/media-matriculados -> obter_media_matriculados | filters:[ies=False, tema=False, ano=False]
  GET    /api/curriculo/{rede_id}/disciplinas -> listar_disciplinas | filters:[ies=False, tema=False, ano=False]
  POST   /api/curriculo/{rede_id}/disciplinas -> criar_disciplina | filters:[ies=False, tema=False, ano=False]
  GET    /api/curriculo/{rede_id}/disciplinas/{disciplina_id} -> obter_disciplina | filters:[ies=False, tema=False, ano=False]
  PUT    /api/curriculo/{rede_id}/disciplinas/{disciplina_id} -> atualizar_disciplina | filters:[ies=False, tema=False, ano=False]
  DELETE /api/curriculo/{rede_id}/disciplinas/{disciplina_id} -> remover_disciplina | filters:[ies=False, tema=False, ano=False]
  GET    /api/curriculo/{rede_id}/iniciativas/estatisticas -> obter_estatisticas_iniciativas | filters:[ies=True, tema=False, ano=False]
  GET    /api/curriculo/{rede_id}/iniciativas -> listar_iniciativas | filters:[ies=False, tema=False, ano=False]
  POST   /api/curriculo/{rede_id}/iniciativas -> criar_iniciativa | filters:[ies=False, tema=False, ano=False]
  GET    /api/curriculo/{rede_id}/iniciativas/{iniciativa_id} -> obter_iniciativa | filters:[ies=False, tema=False, ano=False]
  PUT    /api/curriculo/{rede_id}/iniciativas/{iniciativa_id} -> atualizar_iniciativa | filters:[ies=False, tema=False, ano=False]
  DELETE /api/curriculo/{rede_id}/iniciativas/{iniciativa_id} -> remover_iniciativa | filters:[ies=False, tema=False, ano=False]
=== diagnostico.py (prefix=/api/diagnostico, jsonb=False) ===
  GET    /api/diagnostico/{rede_id} -> listar_diagnosticos | filters:[ies=False, tema=False, ano=False]
  GET    /api/diagnostico/{rede_id}/ies/{ies} -> obter_diagnostico | filters:[ies=True, tema=False, ano=False]
  POST   /api/diagnostico/{rede_id} -> salvar_diagnostico | filters:[ies=False, tema=False, ano=False]
  PATCH  /api/diagnostico/{rede_id}/ies/{ies} -> atualizar_diagnostico | filters:[ies=True, tema=False, ano=False]
  POST   /api/diagnostico/{rede_id}/ies/{ies}/submeter -> submeter_diagnostico | filters:[ies=True, tema=False, ano=False]
  GET    /api/diagnostico/{rede_id}/governanca -> listar_governanca | filters:[ies=True, tema=False, ano=False]
  GET    /api/diagnostico/{rede_id}/governanca/{governanca_id} -> obter_governanca | filters:[ies=False, tema=False, ano=False]
  POST   /api/diagnostico/{rede_id}/governanca -> salvar_governanca | filters:[ies=False, tema=False, ano=False]
  PUT    /api/diagnostico/{rede_id}/governanca/{governanca_id} -> atualizar_governanca | filters:[ies=False, tema=False, ano=False]
  POST   /api/diagnostico/{rede_id}/governanca/semear -> semear_governanca | filters:[ies=False, tema=False, ano=False]
  POST   /api/diagnostico/{rede_id}/swot -> salvar_swot | filters:[ies=False, tema=False, ano=False]
=== functions.py (prefix=/api/functions, jsonb=False) ===
  POST   /api/functions/{nome} -> executar_function | filters:[ies=False, tema=False, ano=False]
=== governanca.py (prefix=/api/governanca, jsonb=False) ===
  GET    /api/governanca/{rede_id}/comites -> listar_comites | filters:[ies=False, tema=False, ano=False]
  GET    /api/governanca/{rede_id}/comites/{comite_id} -> obter_comite | filters:[ies=False, tema=False, ano=False]
  POST   /api/governanca/comites/{comite_id}/membros -> adicionar_membro_comite_direto | filters:[ies=False, tema=False, ano=False]
  DELETE /api/governanca/{rede_id}/comites/{comite_id}/membros/{membro_id} -> remover_membro_comite_com_rede | filters:[ies=False, tema=False, ano=False]
  DELETE /api/governanca/comites/{comite_id}/membros/{membro_id} -> remover_membro_comite_direto | filters:[ies=False, tema=False, ano=False]
  GET    /api/governanca/{rede_id}/plano -> obter_plano_governanca_com_rede | filters:[ies=False, tema=False, ano=False]
  GET    /api/governanca/plano -> obter_plano_governanca_padrao | filters:[ies=False, tema=False, ano=False]
  PUT    /api/governanca/{rede_id}/plano -> atualizar_plano_governanca_com_rede | filters:[ies=False, tema=False, ano=True]
  POST   /api/governanca/{rede_id}/plano -> criar_ou_atualizar_plano_governanca_com_rede | filters:[ies=False, tema=False, ano=True]
  PUT    /api/governanca/{rede_id}/plano/{plano_id} -> atualizar_plano_governanca_por_id | filters:[ies=False, tema=False, ano=True]
  PUT    /api/governanca/plano -> atualizar_plano_governanca_padrao | filters:[ies=False, tema=False, ano=True]
  GET    /api/governanca/{rede_id}/marcos -> listar_marcos_com_rede | filters:[ies=False, tema=False, ano=False]
  GET    /api/governanca/marcos -> listar_marcos_padrao | filters:[ies=False, tema=False, ano=False]
  POST   /api/governanca/{rede_id}/marcos/inicializar -> inicializar_marcos_com_rede | filters:[ies=False, tema=False, ano=False]
  POST   /api/governanca/marcos/inicializar -> inicializar_marcos_padrao_rota | filters:[ies=False, tema=False, ano=False]
  POST   /api/governanca/{rede_id}/marcos -> criar_marco_com_rede | filters:[ies=False, tema=False, ano=False]
  POST   /api/governanca/marcos -> criar_marco_padrao | filters:[ies=False, tema=False, ano=False]
  PUT    /api/governanca/marcos/{marco_id} -> atualizar_marco_direto | filters:[ies=False, tema=False, ano=False]
  GET    /api/governanca/comunicacao -> listar_acoes_comunicacao_padrao | filters:[ies=False, tema=False, ano=False]
  POST   /api/governanca/{rede_id}/comunicacao -> criar_acao_comunicacao_com_rede | filters:[ies=False, tema=False, ano=False]
  POST   /api/governanca/comunicacao -> criar_acao_comunicacao_padrao | filters:[ies=False, tema=False, ano=False]
  GET    /api/governanca/{rede_id}/comunicacao/{acao_id} -> obter_acao_comunicacao_com_rede | filters:[ies=False, tema=False, ano=False]
  PUT    /api/governanca/{rede_id}/comunicacao/{acao_id} -> atualizar_acao_comunicacao_com_rede | filters:[ies=False, tema=False, ano=False]
  DELETE /api/governanca/{rede_id}/comunicacao/{acao_id} -> deletar_acao_comunicacao_com_rede | filters:[ies=False, tema=False, ano=False]
  DELETE /api/governanca/comunicacao/{acao_id} -> deletar_acao_comunicacao_direto | filters:[ies=False, tema=False, ano=False]
  GET    /api/governanca/{rede_id}/compartilhamentos/estatisticas -> obter_estatisticas_compartilhamentos | filters:[ies=True, tema=False, ano=False]
  GET    /api/governanca/{rede_id}/compartilhamentos -> listar_compartilhamentos | filters:[ies=True, tema=False, ano=False]
  POST   /api/governanca/{rede_id}/compartilhamentos -> criar_compartilhamento | filters:[ies=False, tema=False, ano=False]
  PUT    /api/governanca/{rede_id}/compartilhamentos/{item_id} -> atualizar_compartilhamento | filters:[ies=False, tema=False, ano=False]
  DELETE /api/governanca/{rede_id}/compartilhamentos/{item_id} -> remover_compartilhamento | filters:[ies=False, tema=False, ano=False]
=== impacto.py (prefix=/api/impacto, jsonb=False) ===
  GET    /api/impacto/{rede_id}/consolidado -> obter_consolidado_impacto | filters:[ies=True, tema=False, ano=False]
  GET    /api/impacto/{rede_id}/parceiros -> listar_parceiros | filters:[ies=False, tema=False, ano=False]
  GET    /api/impacto/{rede_id}/parceiros/{parceiro_id} -> obter_parceiro | filters:[ies=False, tema=False, ano=False]
  POST   /api/impacto/{rede_id}/parceiros -> criar_parceiro | filters:[ies=False, tema=False, ano=False]
  PUT    /api/impacto/{rede_id}/parceiros/{parceiro_id} -> atualizar_parceiro | filters:[ies=False, tema=False, ano=False]
  DELETE /api/impacto/{rede_id}/parceiros/{parceiro_id} -> deletar_parceiro | filters:[ies=False, tema=False, ano=False]
  GET    /api/impacto/{rede_id}/setor-nao-academico -> listar_setor_nao_academico_alias | filters:[ies=False, tema=False, ano=False]
  GET    /api/impacto/{rede_id}/producoes -> listar_producoes_impacto | filters:[ies=False, tema=False, ano=False]
  GET    /api/impacto/{rede_id}/producoes/{producao_id} -> obter_producao_impacto | filters:[ies=False, tema=False, ano=False]
  PUT    /api/impacto/{rede_id}/producoes/{producao_id} -> atualizar_producao_impacto | filters:[ies=False, tema=False, ano=False]
  DELETE /api/impacto/{rede_id}/producoes/{producao_id} -> deletar_producao_impacto | filters:[ies=False, tema=False, ano=False]
=== indicadores.py (prefix=/api/indicadores, jsonb=False) ===
  GET    /api/indicadores/{rede_id} -> listar_indicadores | filters:[ies=False, tema=False, ano=False]
  GET    /api/indicadores/{rede_id}/por-tema -> obter_consolidado_temas | filters:[ies=False, tema=True, ano=False]
  GET    /api/indicadores/{rede_id}/{indicador_id} -> obter_indicador | filters:[ies=False, tema=False, ano=False]
  POST   /api/indicadores/{rede_id} -> criar_indicador | filters:[ies=False, tema=False, ano=False]
  PUT    /api/indicadores/{rede_id}/{indicador_id} -> atualizar_indicador | filters:[ies=False, tema=False, ano=False]
  PATCH  /api/indicadores/{rede_id}/{indicador_id}/meta -> definir_meta | filters:[ies=False, tema=False, ano=False]
  DELETE /api/indicadores/{rede_id}/{indicador_id} -> deletar_indicador | filters:[ies=False, tema=False, ano=False]
  GET    /api/indicadores/{rede_id}/baselines -> listar_baselines | filters:[ies=True, tema=False, ano=False]
  GET    /api/indicadores/{rede_id}/baselines/{baseline_id} -> obter_baseline | filters:[ies=False, tema=False, ano=False]
  POST   /api/indicadores/{rede_id}/baselines -> salvar_baseline | filters:[ies=False, tema=False, ano=False]
  PUT    /api/indicadores/{rede_id}/baselines/{baseline_id} -> atualizar_baseline | filters:[ies=False, tema=False, ano=False]
  DELETE /api/indicadores/{rede_id}/baselines/{baseline_id} -> deletar_baseline | filters:[ies=False, tema=False, ano=False]
=== legacy_genericos.py (prefix=, jsonb=True) ===
  GET    /api/{rede}/{colecao} -> listar_documentos | filters:[ies=False, tema=False, ano=False]
  GET    /api/{rede}/{colecao}/{doc_id} -> obter_documento | filters:[ies=False, tema=False, ano=False]
  POST   /api/{rede}/{colecao} -> criar_documento | filters:[ies=False, tema=False, ano=False]
  PUT    /api/{rede}/{colecao}/{doc_id} -> gravar_documento | filters:[ies=False, tema=False, ano=False]
  DELETE /api/{rede}/{colecao}/{doc_id} -> excluir_documento | filters:[ies=False, tema=False, ano=False]
=== membros.py (prefix=/api/membros, jsonb=False) ===
  POST   /api/membros/cadastrar -> cadastrar_membro | filters:[ies=False, tema=False, ano=False]
  PUT    /api/membros/alterar -> alterar_membro | filters:[ies=False, tema=False, ano=False]
  PUT    /api/membros/desativar -> desativar_membro | filters:[ies=False, tema=False, ano=False]
  POST   /api/membros/reenviar-convite -> reenviar_convite | filters:[ies=False, tema=False, ano=False]
  POST   /api/membros/hash-cpf -> hash_cpf | filters:[ies=False, tema=False, ano=False]
  POST   /api/membros/solicitar-comite-gestor -> solicitar_comite_gestor | filters:[ies=False, tema=False, ano=False]
  DELETE /api/membros/descartar-solicitacao -> descartar_solicitacao | filters:[ies=False, tema=False, ano=False]
  GET    /api/membros/{rede}/notificacoes -> listar_notificacoes | filters:[ies=False, tema=False, ano=False]
  PUT    /api/membros/{rede}/notificacoes/{notif_id}/lida -> marcar_notificacao_lida | filters:[ies=False, tema=False, ano=False]
  GET    /api/membros/{rede}/meus-dados -> obter_meus_dados | filters:[ies=False, tema=False, ano=False]
  PUT    /api/membros/{rede}/meus-dados -> atualizar_meus_dados | filters:[ies=False, tema=False, ano=False]
=== mobilidade.py (prefix=/api/mobilidade, jsonb=False) ===
  GET    /api/mobilidade/{rede_id}/diagnostico -> listar_diagnosticos | filters:[ies=False, tema=False, ano=False]
  POST   /api/mobilidade/{rede_id}/diagnostico -> criar_diagnostico | filters:[ies=False, tema=False, ano=False]
  GET    /api/mobilidade/{rede_id}/diagnostico/{diag_id} -> obter_diagnostico | filters:[ies=False, tema=False, ano=False]
  PUT    /api/mobilidade/{rede_id}/diagnostico/{diag_id} -> atualizar_diagnostico | filters:[ies=False, tema=False, ano=False]
  DELETE /api/mobilidade/{rede_id}/diagnostico/{diag_id} -> remover_diagnostico | filters:[ies=False, tema=False, ano=False]
  GET    /api/mobilidade/{rede_id}/bolsas/estatisticas -> obter_estatisticas_bolsas | filters:[ies=True, tema=False, ano=False]
  GET    /api/mobilidade/{rede_id}/bolsas/{bolsa_id} -> obter_bolsa | filters:[ies=False, tema=False, ano=False]
  PUT    /api/mobilidade/{rede_id}/bolsas/{bolsa_id} -> atualizar_bolsa | filters:[ies=False, tema=False, ano=False]
  DELETE /api/mobilidade/{rede_id}/bolsas/{bolsa_id} -> remover_bolsa | filters:[ies=False, tema=False, ano=False]
  GET    /api/mobilidade/{rede_id}/missoes/estatisticas -> obter_estatisticas_missoes | filters:[ies=True, tema=False, ano=False]
  GET    /api/mobilidade/{rede_id}/missoes -> listar_missoes | filters:[ies=False, tema=False, ano=False]
  POST   /api/mobilidade/{rede_id}/missoes -> criar_missao | filters:[ies=False, tema=False, ano=False]
  GET    /api/mobilidade/{rede_id}/missoes/{missao_id} -> obter_missao | filters:[ies=False, tema=False, ano=False]
  PUT    /api/mobilidade/{rede_id}/missoes/{missao_id} -> atualizar_missao | filters:[ies=False, tema=False, ano=False]
  DELETE /api/mobilidade/{rede_id}/missoes/{missao_id} -> remover_missao | filters:[ies=False, tema=False, ano=False]
=== orcamento.py (prefix=/api/orcamento, jsonb=False) ===
  GET    /api/orcamento/{rede_id} -> listar | filters:[ies=False, tema=False, ano=True]
  GET    /api/orcamento/{rede_id}/resumo -> obter_resumo | filters:[ies=False, tema=False, ano=False]
  GET    /api/orcamento/{rede_id}/contrapartidas -> listar_contrapartidas | filters:[ies=False, tema=False, ano=True]
  POST   /api/orcamento/{rede_id}/contrapartidas -> criar_contrapartida | filters:[ies=False, tema=False, ano=False]
  DELETE /api/orcamento/{rede_id}/contrapartidas/{contrapartida_id} -> deletar_contrapartida | filters:[ies=False, tema=False, ano=False]
  GET    /api/orcamento/{rede_id}/contrapartidas/resumo-gaia -> obter_resumo_contrapartidas | filters:[ies=False, tema=False, ano=True]
  GET    /api/orcamento/{rede_id}/faps -> listar_faps | filters:[ies=False, tema=False, ano=True]
  POST   /api/orcamento/{rede_id}/faps -> criar_fap | filters:[ies=False, tema=False, ano=False]
  DELETE /api/orcamento/{rede_id}/faps/{fap_id} -> deletar_fap | filters:[ies=False, tema=False, ano=False]
  GET    /api/orcamento/{rede_id}/{orcamento_id} -> obter | filters:[ies=False, tema=False, ano=False]
  POST   /api/orcamento/{rede_id} -> criar | filters:[ies=False, tema=False, ano=False]
  PUT    /api/orcamento/{rede_id}/{orcamento_id} -> atualizar | filters:[ies=False, tema=False, ano=False]
  DELETE /api/orcamento/{rede_id}/{orcamento_id} -> deletar | filters:[ies=False, tema=False, ano=False]
  POST   /api/orcamento/{rede_id}/registrar-repasse -> registrar_repasse | filters:[ies=False, tema=False, ano=False]
  POST   /api/orcamento/{rede_id}/registrar-despesa -> registrar_despesa | filters:[ies=False, tema=False, ano=False]
  POST   /api/orcamento/{rede_id}/corrigir-lancamento -> corrigir_lancamento | filters:[ies=False, tema=False, ano=False]
=== planejamento.py (prefix=/api/planejamento, jsonb=False) ===
  GET    /api/planejamento/{rede_id}/temas -> listar_temas | filters:[ies=False, tema=False, ano=False]
  GET    /api/planejamento/{rede_id}/temas/{tema_nome} -> obter_tema | filters:[ies=False, tema=False, ano=False]
  POST   /api/planejamento/{rede_id}/temas -> criar_tema | filters:[ies=False, tema=False, ano=False]
  PUT    /api/planejamento/{rede_id}/temas/{tema_nome} -> atualizar_tema | filters:[ies=False, tema=False, ano=False]
  DELETE /api/planejamento/{rede_id}/temas/{tema_nome} -> deletar_tema | filters:[ies=False, tema=False, ano=False]
  GET    /api/planejamento/{rede_id}/planos -> listar_planos | filters:[ies=False, tema=False, ano=False]
  GET    /api/planejamento/{rede_id}/planos/{plano_id} -> obter_plano | filters:[ies=False, tema=False, ano=True]
  POST   /api/planejamento/{rede_id}/planos -> criar_plano | filters:[ies=False, tema=False, ano=True]
  PUT    /api/planejamento/{rede_id}/planos/{plano_id} -> atualizar_plano | filters:[ies=False, tema=False, ano=True]
  DELETE /api/planejamento/{rede_id}/planos/{plano_id} -> deletar_plano | filters:[ies=False, tema=False, ano=True]
  POST   /api/planejamento/{rede_id}/planos/sincronizar-indicadores -> sincronizar_indicadores_planos | filters:[ies=False, tema=False, ano=False]
  GET    /api/planejamento/{rede_id}/pei -> listar_peis | filters:[ies=False, tema=False, ano=False]
  GET    /api/planejamento/{rede_id}/pei/{ies} -> obter_pei | filters:[ies=True, tema=False, ano=False]
  POST   /api/planejamento/{rede_id}/pei -> salvar_pei | filters:[ies=False, tema=False, ano=True]
  GET    /api/planejamento/{rede_id}/temas/{tema_nome}/ppgs -> listar_ppgs_tema | filters:[ies=False, tema=False, ano=False]
  POST   /api/planejamento/{rede_id}/temas/{tema_nome}/ppgs -> vincular_ppg_tema | filters:[ies=False, tema=False, ano=False]
  DELETE /api/planejamento/{rede_id}/temas/ppgs/{vinculo_id} -> desvincular_ppg_tema | filters:[ies=False, tema=False, ano=False]
  GET    /api/planejamento/{rede_id}/temas/{tema_nome}/validar-ppgs -> validar_ppg_coordenadora | filters:[ies=False, tema=False, ano=False]
=== producoes.py (prefix=/api/producoes, jsonb=False) ===
  GET    /api/producoes/{rede_id}/artigos -> listar_artigos_endpoint | filters:[ies=False, tema=False, ano=False]
  GET    /api/producoes/{rede_id}/estatisticas -> obter_estatisticas | filters:[ies=True, tema=False, ano=False]
  GET    /api/producoes/{rede_id} -> listar_producoes | filters:[ies=False, tema=False, ano=False]
  GET    /api/producoes/{rede_id}/{producao_id} -> obter_producao | filters:[ies=False, tema=False, ano=False]
  PUT    /api/producoes/{rede_id}/{producao_id} -> atualizar_producao | filters:[ies=False, tema=False, ano=False]
  DELETE /api/producoes/{rede_id}/{producao_id} -> deletar_producao | filters:[ies=False, tema=False, ano=False]
=== redes.py (prefix=/api/redes, jsonb=False) ===
  GET    /api/redes/{rede_id} -> obter_rede | filters:[ies=False, tema=False, ano=False]
  POST   /api/redes/ -> criar_rede | filters:[ies=False, tema=False, ano=False]
  PUT    /api/redes/{rede_id}/vigencia -> definir_vigencia | filters:[ies=False, tema=False, ano=False]
=== relatorios.py (prefix=/api/relatorios, jsonb=False) ===
  GET    /api/relatorios/{rede_id} -> listar_relatorios_rede | filters:[ies=False, tema=False, ano=False]
  POST   /api/relatorios/{rede_id} -> criar_relatorio_rede | filters:[ies=False, tema=False, ano=False]
  DELETE /api/relatorios/{rede_id}/{rel_id} -> excluir_relatorio_rede | filters:[ies=False, tema=False, ano=False]
  GET    /api/relatorios/{rede_id}/status -> obter_status_relatorios | filters:[ies=True, tema=False, ano=False]
  GET    /api/relatorios/{rede_id}/{tipo_relatorio}/exportar -> exportar_relatorio | filters:[ies=False, tema=False, ano=False]
  GET    /api/relatorios/{rede_id}/{tipo_relatorio} -> obter_relatorio_detalhe | filters:[ies=False, tema=False, ano=False]
  PUT    /api/relatorios/{rede_id}/{tipo_relatorio} -> salvar_relatorio_conteudo | filters:[ies=False, tema=False, ano=False]
  POST   /api/relatorios/{rede_id}/{tipo_relatorio}/disparar-alerta-teste -> disparar_alerta_teste | filters:[ies=False, tema=False, ano=False]
  POST   /api/relatorios/cronograma -> gerar_cronograma | filters:[ies=False, tema=False, ano=False]
  POST   /api/relatorios/envio -> registrar_envio | filters:[ies=False, tema=False, ano=False]
  POST   /api/relatorios/parecer -> registrar_parecer | filters:[ies=False, tema=False, ano=False]
  POST   /api/relatorios/devolucao -> registrar_devolucao | filters:[ies=False, tema=False, ano=False]
=== uploads.py (prefix=/api, jsonb=False) ===
```

## 3. Mapeamento Completo de Formulários, Campos e Opções
### 3.1 Roteamento de Submissão (`public/assets/js/form-cadastro.js`, linhas 706-743)
- `convenios` / `acordos_cooperacao` -> `/api/cooperacao/{rede}/acordos` (**Relacional PostgreSQL**)
- `projetos_cooperacao` / `projetos_cooperacao_academica` -> `/api/cooperacao/{rede}/projetos-cooperacao` (**Relacional PostgreSQL**)
- `redes_internacionais` -> `/api/cooperacao/{rede}/redes-internacionais` (**Relacional PostgreSQL**)
- `visibilidade_internacional` -> `/api/cooperacao/{rede}/visibilidade-internacional` (**Relacional PostgreSQL**)
- `compartilhamento_infraestrutura` -> `/api/governanca/{rede}/compartilhamentos` (**Relacional PostgreSQL**)
- `cotutelas_dupla_titulacao` / `cotutelas` -> `/api/cooperacao/{rede}/cotutelas` (**Relacional PostgreSQL**)
- `producoes_destaque` (alias legado) -> `/api/producoes/{rede}` (`is_destaque_impacto=true`, **SSOT em `producoes_intelectuais`**)
- `marcos_governanca` -> `/api/governanca/{rede}/marcos` (**Relacional PostgreSQL**)
- `bancas_internacionais` -> `/api/cooperacao/{rede}/bancas` (**Relacional PostgreSQL**)
- `presencas_internacionais` -> `/api/casa/{rede}/estrangeiros` (**Relacional PostgreSQL**)
- `producao_cientifica` -> `/api/producoes/{rede}` (**Relacional PostgreSQL**)
- `propriedade_intelectual` -> `/api/producoes/{rede}/propriedade-intelectual` (**Relacional PostgreSQL**)
- `setor_nao_academico` / `parceiros_nao_academicos` -> `/api/impacto/{rede}/parceiros` (**Relacional PostgreSQL**)
- `producoes_impacto_sociedade` -> `/api/impacto/{rede}/producoes` (**Relacional PostgreSQL**)
- `contrapartidas` -> `/api/orcamento/{rede}/contrapartidas` (**Relacional PostgreSQL**)
- `faps` -> `/api/orcamento/{rede}/faps` (**Relacional PostgreSQL**)
- `bolsas_cotas` -> `/api/orcamento/{rede}/bolsas-cotas` (**Relacional PostgreSQL**)
- `comunicacao` -> `/api/governanca/{rede}/comunicacao` (**Relacional PostgreSQL**)
- `governanca` -> `/api/governanca/{rede}/plano` (**Relacional PostgreSQL**)
- `planos` -> `/api/planejamento/{rede}/planos` (**Relacional PostgreSQL**)
- `plano_acao_pei` -> `/api/planejamento/{rede}/pei` (**Relacional PostgreSQL**)
- `temas` -> `/api/planejamento/{rede}/temas` (**Relacional PostgreSQL**)
- `diagnostico_mobilidade` -> `/api/mobilidade/{rede}/diagnostico` (**Relacional PostgreSQL**)
- `bolsas` / `afastamentos` / `mobilidade` -> `/api/mobilidade/{rede}/bolsas` (**Relacional PostgreSQL**)
- `editais_internos` -> `/api/mobilidade/{rede}/editais-internos` (**Relacional PostgreSQL**)
- `missoes_trabalho` -> `/api/mobilidade/{rede}/missoes` (**Relacional PostgreSQL**)
- `acolhimento_iah` -> `/api/casa/{rede}/acolhimento` (**Relacional PostgreSQL**)
- `relatorios` -> `/api/relatorios/{rede}` (**Relacional PostgreSQL**)
- `orcamento` -> `/api/orcamento/{rede}` (**Relacional PostgreSQL**)
- `governanca_ies` -> `/api/diagnostico/{rede}/governanca` (**Relacional PostgreSQL**)
- `diagnostico` -> `/api/diagnostico/{rede}` (**Relacional PostgreSQL**)
- `dimensoes` -> `/api/indicadores/{rede}` (**Relacional PostgreSQL**)
- `dimensoes_baseline` -> `/api/indicadores/{rede}/baselines` (**Relacional PostgreSQL**)
- `curriculo_internacional` (variante `disciplina`) -> `/api/curriculo/{rede}/disciplinas` (**Relacional PostgreSQL**)
- `curriculo_internacional` (variante `curso`) -> `/api/curriculo/{rede}/iniciativas` (**Relacional PostgreSQL**)
- `curriculo_internacional` (variante `evento`) -> `/api/casa/{rede}/eventos` (**Relacional PostgreSQL**)
- `curriculo_internacional` (variante `acolhimento`) -> `/api/casa/{rede}/acolhimento` (**Relacional PostgreSQL**)
- Demais coleções sem rota dedicada -> `/api/{rede}/{colecao}` (**Armazém genérico JSONB `colecoes_documentos` / `colecoes_relacionais.py`**)

### 3.2 Formulários, Variantes, Campos e Fontes de Opções (`public/assets/js/cadastro-campos.js`)
```text
FORM: orcamento (L6)
  VARIANTE: [default]
    - escopo (text)
    - nome (text)
    - coordenador (text)
    - papel (moeda)
    - aprovado (moeda)
    - executado (moeda)
    - ordem (numero)
    - exercicio (numero)
    - fonte (select, opcoes_estaticas)
    - ies_tema (select, opcoes_estaticas)
    - instrumento_repasse (select, opcoes_estaticas)
    - natureza_despesa (select, opcoes_estaticas)
    - nivel (select, opcoes_estaticas)
    - projeto_id (select)
    - rubrica (select, opcoes_estaticas)
    - solicitado (moeda)
    - valor_empenhado (moeda)
    - tema (text)
    - ies (text)
FORM: temas (L165)
  VARIANTE: [default]
    - numero (numero)
    - nome (text)
    - coordenador (lista)
    - ods (lista)
    - politicas (lista)
    - ies_participantes (lista)
    - grandes_areas (lista)
    - justificativa (area)
    - objetivos (area)
FORM: plano_acao_pei (L232)
  VARIANTE: [default]
    - ies (select, opcoes_estaticas)
    - status (select, opcoes_estaticas)
    - ato_normativo (texto)
    - data_envio (data)
    - ano_inicio (select, opcoes_estaticas)
    - ano_fim (select, opcoes_estaticas)
    - arquivo (arquivo)
    - link_publico (url)
    - eixos (checklist)
    - metas_resumo (area)
FORM: governanca_ies (L391)
  VARIANTE: [default]
    - ies (select, opcoes_estaticas)
    - ano (numero)
    - unidade_ri (select, opcoes_estaticas)
    - centro_linguistico (select, opcoes_estaticas)
    - sem_recursos (checkbox)
    - recursos (checklist)
    - unidade_ri_arquivo (arquivo)
    - centro_linguistico_arquivo (arquivo)
    - recursos_arquivo (arquivo)
    - recursos_descricao (area)
    - ppgs_nota_5 (numero)
    - ppgs_nota_6 (numero)
    - ppgs_nota_7 (numero)
    - observacoes (area)
FORM: dimensoes (L563)
  VARIANTE: [default]
    - meta (numero)
    - label (text)
    - ies (text)
    - ppg (text)
    - data_inicio (numero)
    - ordem (numero)
FORM: dimensoes_baseline (L608)
  VARIANTE: [default]
    - ies (text)
    - label (lista)
    - vals (lista)
    - ordem (numero)
FORM: diagnostico (L642)
  VARIANTE: [default]
    - sigla (select)
    - papel (select, opcoes_estaticas)
    - status (select, opcoes_estaticas)
    - data_envio (numero)
    - ordem (numero)
    - outras_iniciativas (lista)
    - periodos_apurados (lista)
    - ppgs[].outros_programas_institucionais (lista)
    - ppgs[].programas_institucionais (lista)
    - ppgs_temas (lista)
FORM: diagnostico_swot (L717)
  VARIANTE: [default]
    - forcas (area)
    - fraquezas (area)
    - oportunidades (area)
    - ameacas (area)
FORM: acordos_cooperacao (L752)
  VARIANTE: [default]
    - instituicao_id (text)
    - nome_parceiro (text)
    - pais (select)
    - regiao_geografica (select, opcoes_estaticas)
    - tipo_parceria (select, opcoes_estaticas)
    - tema_id (select, lista:temas)
    - data_inicio (data)
    - data_fim (data)
    - descricao (area)
    - arquivo_id (arquivo)
FORM: cotutelas_dupla_titulacao (L837)
  VARIANTE: [default]
    - ppg_id (select, opcoes_estaticas)
    - tipo_titulacao (select, opcoes_estaticas)
    - ies_estrangeira (texto)
    - qtd_alunos_beneficiados (numero)
    - ano_referencia (numero)
    - instituicao_id (select, lista:ies)
    - descricao (area)
    - tema_id (select, opcoes_estaticas)
    - arquivo_id (arquivo)
FORM: bancas_internacionais (L917)
  VARIANTE: [default]
    - ppg_id (select, opcoes_estaticas)
    - nivel (select, opcoes_estaticas)
    - titulo_trabalho (texto)
    - discente_nome (texto)
    - membro_estrangeiro_nome (texto)
    - ies_estrangeira (texto)
    - pais_estrangeiro (select, lista:paises, opcoes_estaticas)
    - data_defesa (data)
    - formato (select, opcoes_estaticas)
    - tema_id (select, opcoes_estaticas)
    - arquivo_id (arquivo)
FORM: producoes_destaque (L1035)
  VARIANTE: [default]
    - tema_id (text)
    - titulo (select)
    - tipo_producao (select, opcoes_estaticas)
    - is_impacto_nao_academico (booleano)
    - instituicao_id (numero)
    - ano (numero)
    - doi (text)
    - veiculo (area)
    - autores (area)
    - detalhes_impacto (area)
FORM: producoes_impacto_sociedade (L1110)
  VARIANTE: [default]
    - instituicao_id (text)
    - titulo (select, opcoes_estaticas)
    - tipo_producao (select, opcoes_estaticas)
    - impacto_gerado (area)
    - tema_id (text)
    - nome_parceiro (numero)
    - ano (numero)
    - autores (area)
    - detalhes (area)
FORM: convenios (L1178)
  VARIANTE: [default]
    - instituicao_id (select, opcoes_estaticas)
    - nome_parceiro (texto)
    - pais (select, lista:paises, opcoes_estaticas)
    - finalidade (select, opcoes_estaticas)
    - ppg_id (select, opcoes_estaticas)
    - tipo_titulacao (select, opcoes_estaticas)
    - qtd_alunos_beneficiados (numero)
    - tema_id (select, opcoes_estaticas)
    - data_inicio (data)
    - data_fim (data)
    - status (select, opcoes_estaticas)
    - descricao (area)
    - arquivo_id (arquivo)
FORM: diagnostico_mobilidade (L1334)
  VARIANTE: [default]
    - instituicao_id (select, opcoes_estaticas)
    - continente (select, opcoes_estaticas)
    - tipo_fluxo (select, opcoes_estaticas)
    - modalidade (text)
    - qtd_bolsas (numero)
    - ano_referencia (texto)
    - tema_id (select, opcoes_estaticas)
FORM: mobilidade (L1424)
  VARIANTE: [default]
    - sentido (select)
    - vinculo (select, opcoes_estaticas)
    - modalidade (select, opcoes_estaticas)
    - regiao (select, opcoes_estaticas)
    - pais (numero)
    - ano (numero)
    - nivel_alocacao (select, opcoes_estaticas)
    - beneficiario_id (booleano)
    - com_acordo (booleano)
    - data_fim (data)
    - data_inicio (data)
    - dias (numero)
    - finalidade (select, opcoes_estaticas)
    - fonte_recurso (select, opcoes_estaticas)
    - formato (select, opcoes_estaticas)
    - ies (area)
    - mantenedora (area)
    - projeto_id (booleano)
    - recebe_diaria_outra_fonte (booleano)
    - tipo_beneficio (area)
    - tipo_missao (select, opcoes_estaticas)
    - tema (text)
FORM: curriculo_internacional (L1618)
  VARIANTE: [ies]
    - sigla (lista)
    - ppgs (lista)
  VARIANTE: [disciplina]
    - instituicao_id (select, opcoes_estaticas)
    - ppg_id (select, opcoes_estaticas)
    - nome (text)
    - idioma (select, opcoes_estaticas)
    - ano_letivo (numero)
    - semestre (select, opcoes_estaticas)
    - matriculados (numero)
    - tema_id (select, opcoes_estaticas)
    - arquivo_id (arquivo)
  VARIANTE: [curso]
    - instituicao_id (select, opcoes_estaticas)
    - nome (text)
    - tipo (select, opcoes_estaticas)
    - data_inicio (data)
    - docentes (numero)
    - discentes (numero)
    - tecnicos (numero)
    - tema_id (select, opcoes_estaticas)
    - arquivo_id (arquivo)
  VARIANTE: [evento]
    - instituicao_id (select, opcoes_estaticas)
    - titulo (text)
    - tipo_evento (select, opcoes_estaticas)
    - data_realizacao (data)
    - publico_estimado (numero)
    - publico_internacional (numero)
    - descricao (area)
    - tema_id (select, opcoes_estaticas)
    - arquivo_id (arquivo)
FORM: presencas_internacionais (L1939)
  VARIANTE: [default]
    - instituicao_id (select, opcoes_estaticas)
    - ppg_id (select, opcoes_estaticas)
    - identificador (texto)
    - nome (texto)
    - categoria (select, opcoes_estaticas)
    - pais_origem (select, lista:paises, opcoes_estaticas)
    - tipo_vinculo (select, opcoes_estaticas)
    - is_mobilidade_formal (booleano)
    - data_inicio (data)
    - data_fim (data)
    - observacao (area)
    - tema_id (select, opcoes_estaticas)
FORM: setor_nao_academico (L2072)
  VARIANTE: [default]
    - instituicao_id (select, opcoes_estaticas)
    - tema_id (select, opcoes_estaticas)
    - nome_entidade (texto)
    - tipo_entidade (select, opcoes_estaticas)
    - data_inicio (data)
    - data_fim (data)
    - justificativa (area)
FORM: producao_cientifica (L2160)
  VARIANTE: [default]
    - instituicao_id (select, opcoes_estaticas)
    - tema_id (select, opcoes_estaticas)
    - fase_projeto (select, opcoes_estaticas)
    - categoria (select, opcoes_estaticas)
    - subtipo (select, opcoes_estaticas)
    - ano (numero)
    - titulo (texto)
    - veiculo (texto)
    - issn_isbn (texto)
    - doi (texto)
    - coautores_estrangeiros (area)
    - possui_credito_capes (booleano)
    - is_destaque_impacto (booleano)
FORM: beneficiarios (L2313)
  VARIANTE: [default]
    - nome (select)
    - vinculo (select, opcoes_estaticas)
    - ies (text)
    - ppg (select)
    - genero (select, opcoes_estaticas)
    - pcd (select, opcoes_estaticas)
    - faixa_socioeconomica (select, opcoes_estaticas)
    - ordem (numero)
    - aposentado (booleano)
    - cpf (area)
    - data_nascimento (data)
    - email (area)
    - endereco_brasil (area)
    - instituicao_exterior (area)
    - nacionalidade (area)
    - orcid_id (area)
    - pais_residencia (area)
    - passaporte (area)
    - raca_cor (area)
    - regime_vinculo (select, opcoes_estaticas)
    - lattes_id (text)
    - codigo_sucupira_ppg (booleano)
    - cadastro_completo (booleano)
    - origem (text)
    - criado_por_pedido (text)
FORM: bolsas (L2510)
  VARIANTE: [default]
    - origem_registro (select, opcoes_estaticas)
    - beneficiario_nome (text)
    - beneficiario_id (text)
    - tipo (data)
    - data_inicio (data)
    - data_fim (data)
    - agencia (select, opcoes_estaticas)
    - ambito (select, opcoes_estaticas)
    - data_chegada_destino (data)
    - data_prevista_defesa (data)
    - data_primeira_matricula (data)
    - data_retorno_brasil (data)
    - destino (select, opcoes_estaticas)
    - edital_interno_id (numero)
    - exercicio (numero)
    - idioma_atividades (area)
    - ies_anfitria (area)
    - instituicao_destino (area)
    - interacoes_previas_coorientador (lista)
    - moeda (area)
    - pais_destino (area)
    - projeto_id (select)
    - situacao (select, opcoes_estaticas)
    - tema (text)
    - ies (text)
FORM: propriedade_intelectual (L2696)
  VARIANTE: [default]
    - tipo (select, opcoes_estaticas)
    - titulo (text)
    - numero_deposito (texto)
    - data_deposito (data)
    - orgao (text)
    - pais (text)
    - projeto_id (select)
    - status (select, opcoes_estaticas)
    - vantagens_auferidas (area)
    - data_comunicacao_capes (data)
    - ies (select)
    - tema_id (select, opcoes_estaticas)
FORM: comunicacao (L2793)
  VARIANTE: [default]
    - titulo (text)
    - tipo (select, opcoes_estaticas)
    - canal (text)
    - ies (select, opcoes_estaticas)
    - data (data)
    - idioma (select, opcoes_estaticas)
    - link (url)
    - cita_capes (booleano)
    - autor (text)
    - destaque (booleano)
    - resumo (area)
    - tema_id (select, opcoes_estaticas)
FORM: comunicacao_ppgs (L2927)
  VARIANTE: [default]
    - ies (select, opcoes_estaticas)
    - ppg (select, opcoes_estaticas)
    - nota (select, opcoes_estaticas)
    - idiomas (checklist)
    - link (url)
    - traducao_verificada_em (data)
    - situacao_pagina (select, opcoes_estaticas)
    - observacoes (area)
FORM: riscos (L3036)
  VARIANTE: [default]
    - titulo (text)
    - categoria (select, opcoes_estaticas)
    - probabilidade (select, opcoes_estaticas)
    - impacto (select, opcoes_estaticas)
    - responsavel (text)
    - status (select, opcoes_estaticas)
    - mitigacao (area)
    - tema_id (select, opcoes_estaticas)
FORM: afastamentos (L3141)
  VARIANTE: [default]
    - beneficiario (texto)
    - ies (select, opcoes_estaticas)
    - vinculo_tipo (select, opcoes_estaticas)
    - modalidade (select, opcoes_estaticas)
    - destino (texto)
    - autorizacao_capes (texto)
    - data_inicio (data)
    - data_fim (data)
    - motivo (texto)
    - data_solicitacao (data)
FORM: bolsas_cotas (L3262)
  VARIANTE: [default]
    - ano (numero)
    - modalidade (select)
    - destino (select, opcoes_estaticas)
    - duracao_meses (numero)
    - quantidade (numero)
    - valor_unitario (moeda)
    - valor_total (moeda)
    - valor_original_aprovado (moeda)
    - alocacao_instancia (select, opcoes_estaticas)
    - alocacao_tema (text)
    - alocacao_projeto_id (text)
    - ies (text)
    - tema (text)
    - projeto_id (text)
FORM: editais_internos (L3365)
  VARIANTE: [default]
    - numero (text)
    - titulo (text)
    - ies_emissora (select, opcoes_estaticas)
    - tipo_fluxo (select, opcoes_estaticas)
    - publico_alvo (select, opcoes_estaticas)
    - vagas (numero)
    - data_publicacao (data)
    - data_resultado (data)
    - link (url)
FORM: documentos (L3464)
  VARIANTE: [default]
    - escopo (select, opcoes_estaticas)
    - vinculo_id (select)
    - tipo (select, opcoes_estaticas)
    - etapa (select, opcoes_estaticas)
    - obrigatorio_para (select, opcoes_estaticas)
    - prazo (data)
    - data_envio (data)
    - status (select, opcoes_estaticas)
    - arquivo (arquivo)
    - ies (text)
FORM: relatorios (L3574)
  VARIANTE: [default]
    - tipo (select, opcoes_estaticas)
    - escopo (select, opcoes_estaticas)
    - vinculo_id (numero)
    - ano_referencia (numero)
    - prazo (data)
    - data_envio (data)
    - protocolo_sei (texto)
    - arquivo (arquivo)
    - status (select, opcoes_estaticas)
    - justificativa_nao_execucao (area)
    - parecer_capes (area)
    - pendencias (text)
    - ies (text)
FORM: termos (L3685)
  VARIANTE: [default]
    - tipo (select, opcoes_estaticas)
    - numero_processo (select)
    - parte_tipo (select, opcoes_estaticas)
    - parte_id (data)
    - data_assinatura (data)
    - local_assinatura (data)
    - vigencia_inicio (data)
    - vigencia_fim (data)
    - data_envio_capes (data)
    - arquivo_assinado (arquivo)
    - codigo_validacao_capes (select, opcoes_estaticas)
    - status (select, opcoes_estaticas)
    - ies (text)
FORM: despesas (L3791)
  VARIANTE: [default]
    - data_despesa (data)
    - declaracao_ausencia_parentesco (booleano)
    - forma_pagamento (select, opcoes_estaticas)
    - numero_comprovante (area)
    - subtipo_despesa (area)
    - tipo_despesa (select, opcoes_estaticas)
    - projeto_id (text)
    - tema (text)
    - ies (text)
    - pedido_id (text)
FORM: repasses (L3873)
  VARIANTE: [default]
    - numero_auxpe (text)
    - numero_processo (select)
    - situacao (select, opcoes_estaticas)
    - tipo_instrumento (select, opcoes_estaticas)
    - ies (text)
FORM: contrapartidas (L3931)
  VARIANTE: [default]
    - ies (select)
    - tipo (select, opcoes_estaticas)
    - descricao (area)
    - valor_estimado (moeda)
    - exercicio (numero)
    - responsavel (select, opcoes_estaticas)
    - status (select, opcoes_estaticas)
    - comprovacao (arquivo)
    - arquivo (arquivo)
FORM: faps (L4009)
  VARIANTE: [default]
    - fap (select)
    - ies_beneficiaria (select, opcoes_estaticas)
    - itens_fomentados (lista)
    - valor_estimado (moeda)
    - valor_repassado (moeda)
    - valor_executado (moeda)
    - exercicio (numero)
    - status (select, opcoes_estaticas)
    - ies (text)
FORM: reunioes (L4083)
  VARIANTE: [default]
    - instancia (select, opcoes_estaticas)
    - data (data)
    - primeira_reuniao (booleano)
    - pauta (area)
    - participantes (lista)
    - deliberacoes (area)
    - arquivo_ata (arquivo)
    - data_envio_capes (data)
    - ies (text)
FORM: governanca (L4155)
  VARIANTE: [default]
    - responsabilidades_comite_gestor (area)
    - responsabilidades_comite_administrativo (area)
    - responsabilidades_coordenadores_tema (area)
    - estrategias (area)
    - estrategias_comunicacao_divulgacao (area)
    - controle_monitoramento (area)
    - gestao_riscos_estrategia (area)
    - justificativa_composicao_rede (area)
    - distribuicao_equitativa (area)
FORM: planos (L4264)
  VARIANTE: [default]
    - tema (select, opcoes_estaticas)
    - titulo (texto)
    - ies (select, opcoes_estaticas)
    - tipo (select, opcoes_estaticas)
    - reduz_assimetrias (booleano)
    - data_inicio (data)
    - data_fim (data)
    - prazo (data)
    - status (select, opcoes_estaticas)
    - responsavel (texto)
    - orcamento (moeda)
    - progresso (numero)
    - descricao (area)
    - justificativa_nao_execucao (area)
    - ods (checklist)
    - politicas (checklist)
    - indicadores (linhas)
    - nome (select)
    - natureza (select, opcoes_estaticas)
    - unidade (numero)
    - situacao_atual (numero)
    - meta_intermediaria (numero)
    - meta_final (numero)
    - valor (numero)
FORM: compartilhamento_infraestrutura (L4474)
  VARIANTE: [default]
    - ies_cedente_id (select, lista:ies)
    - ies_beneficiaria_id (select, lista:ies, opcoes_estaticas)
    - tema_id (select, lista:temas, opcoes_estaticas)
    - tipo_infraestrutura (select, opcoes_estaticas)
    - qtd_beneficiarios (numero)
    - ano (numero)
    - descricao_uso (area)
    - evidencia_arquivo_id (arquivo, lista:ies)
FORM: projetos_cooperacao (L4503)
  VARIANTE: [default]
    - instituicao_id (select, lista:ies)
    - ppg_id (select, lista:ppgs)
    - tema_id (select, lista:temas, opcoes_estaticas)
    - nome_projeto (select, opcoes_estaticas)
    - fomento (select, opcoes_estaticas)
    - ies_estrangeira_parceira (select, lista:paises)
    - pais_parceiro (select, lista:paises)
    - data_inicio (data, opcoes_estaticas)
    - data_assinatura (data, opcoes_estaticas)
    - data_fim (data, opcoes_estaticas)
    - status (select, opcoes_estaticas)
    - valor_captado (moeda)
    - moeda (numero)
    - ano (numero)
    - descricao (area)
    - arquivo_id (arquivo, lista:ies)
FORM: redes_internacionais (L4548)
  VARIANTE: [default]
    - instituicao_id (select, lista:ies)
    - ppg_id (select, lista:ppgs)
    - tema_id (select, lista:temas)
    - nome_rede (texto)
    - sigla (texto)
    - pais_sede (select, lista:paises, opcoes_estaticas)
    - papel_ies (select, opcoes_estaticas)
    - qtd_paises (numero, opcoes_estaticas)
    - ano_ingresso (numero, opcoes_estaticas)
    - status (select, opcoes_estaticas)
    - evidencia_arquivo_id (arquivo, lista:ies)
FORM: visibilidade_internacional (L4587)
  VARIANTE: [default]
    - instituicao_id (select, lista:ies)
    - ppg_id (select, lista:ppgs, opcoes_estaticas)
    - tema_id (select, lista:temas, opcoes_estaticas)
    - tipo_registro (select, opcoes_estaticas)
    - titulo (texto)
    - entidade_organizadora (texto)
    - pais (select, lista:paises)
    - cidade (texto)
    - data_evento (data)
    - ano (numero)
    - papel_participacao (numero)
    - publico_estimado (numero)
    - descricao (area)
    - evidencia_arquivo_id (arquivo)
```

## 4. Conexão de Telas, Controllers e Gráficos (`public/redes/` e `public/assets/js/controllers/`)
| Tela (`public/redes/`) | Scripts / Controllers / Visualização | Endpoints Consumidos |
|---|---|---|
| `public/redes/index.html` | `controllers/index.js` | `/api/auth/login-admin`, `/api/auth/minhas-redes` |
| `public/redes/painel/index.html` | `controllers/painel-visuais.js`, `controllers/painel.js` | `/api/indicadores/{rede}`, `/api/producoes/{rede}` + coleções via `db.js` |
| `public/redes/dimensoes/index.html` | `controllers/dimensoes.js` | Coleções e indicadores via `db.js` |
| `public/redes/dimensoes/dimensao-singular.html` | `tabela.js`, `controllers/dimensao.js` | `/api/indicadores/{rede}`, `/api/producoes/{rede}` + coleções via `db.js` |
| `public/redes/dimensoes/casa/index.html` | `tabela.js`, `casa-dashboard.js`, `controllers/dimensao.js` | `/api/casa/{rede}/eventos`, `/api/casa/{rede}/estrangeiros`, `/api/curriculo/{rede}/disciplinas` |
| `public/redes/dimensoes/cooperacao/index.html` | `tabela.js`, `mapa-cooperacao.js`, `controllers/dimensao.js` | `/api/cooperacao/{rede}/acordos`, `/api/cooperacao/{rede}/cotutelas`, `/api/cooperacao/{rede}/bancas`, `/api/cooperacao/{rede}/producoes-destaque` |
| `public/redes/dimensoes/curriculo/index.html` | `tabela.js`, `curriculo-dashboard.js`, `controllers/dimensao.js` | `/api/curriculo/{rede}/disciplinas`, `/api/curriculo/{rede}/iniciativas` |
| `public/redes/dimensoes/governanca/index.html` | `tabela.js`, `governanca-dashboard.js`, `controllers/dimensao.js` | `/api/governanca/{rede}/plano`, `/api/governanca/{rede}/comunicacao`, `/api/governanca/{rede}/compartilhamentos` |
| `public/redes/dimensoes/mobilidade/index.html` | `tabela.js`, `mobilidade-dashboard.js`, `controllers/dimensao.js` | `/api/mobilidade/{rede}/bolsas`, `/api/mobilidade/{rede}/diagnostico` |
| `public/redes/dimensoes/producao/index.html` | `tabela.js`, `controllers/dimensao.js` | `/api/producoes/{rede}` |
| `public/redes/dimensoes/setor-nao-academico/index.html` | `tabela.js`, `setor-nao-academico-dashboard.js`, `controllers/dimensao.js` | `/api/impacto/{rede}/parceiros`, `/api/impacto/{rede}/producoes` |
| `public/redes/plano-acao/index.html` | `controllers/plano-acao.js` | `/api/planejamento/{rede}/planos`, `/api/planejamento/{rede}/pei`, `/api/planejamento/{rede}/temas` |
| `public/redes/orcamento/index.html` | `tabela.js`, `pedido-tabelas.js`, `controllers/orcamento.js` | `/api/orcamento/{rede}`, `/api/orcamento/{rede}/contrapartidas`, `/api/orcamento/{rede}/faps`, `/api/upload` |
| `public/redes/relatorios/index.html` | `tabela.js`, `controllers/relatorios.js` | `/api/relatorios/{rede}` |
| `public/redes/estrutura/index.html` | `tabela.js`, `controllers/configuracoes.js` | `/api/rede/{id}`, `/api/rede/{id}/orcamentos`, `/api/orcamento/{id}` |
| `public/redes/diagnostico/index.html` | `controllers/diagnostico.js` | `/api/diagnostico/{rede}`, `/api/diagnostico/{rede}/governanca` |
| `public/redes/beneficiarios/index.html` | `controllers/beneficiarios.js` | Coleção `beneficiarios` via `db.js` |
| `public/redes/capes-pedidos/index.html` | `pedido-tabelas.js`, `controllers/capes-pedidos.js` | `/api/files/` + pedidos via `db.js` |
| `public/redes/comite-gestor/index.html` | `controllers/comite-gestor.js` | `/api/redes/{rede}`, `/api/upload` |
| `public/redes/instrumentos/index.html` | `tabela.js`, `controllers/instrumentos.js` | Coleções de instrumentos via `db.js` |
| `public/redes/meus-dados/index.html` | `controllers/meus-dados.js` | `/api/membros/`, `/api/rede/` |
| `public/redes/plataforma/index.html` | `controllers/plataforma.js` | `/api/auth/me`, `/api/auth/login-admin`, `/api/redes/`, `/api/__global__/chamados` |
| `public/redes/cadastro.html` | `tabela.js`, `pedido-tabelas.js` | Formulário dinâmico via `form-cadastro.js` |
