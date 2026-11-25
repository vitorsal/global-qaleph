# INVENTÁRIO INTEGRAL E RADIOGRAFIA ESTÁTICA — GAIA PÓS-FIX3 (`Qaleph/global`)

**Protocolo executado:** `docs/specs/radiografia.md`
**Escopo:** Auditoria estática integral (read-only sobre código-fonte; zero alterações em código de aplicação).
**Cobertura:** Todas as 9 seções obrigatórias (Seção 0 a Seção 8), sem abreviações, omissões ou generalizações sintéticas.

---

# SEÇÃO 0 — Integridade Estática, Dependências Internas e Detecção de Código Morto
## 0.1 Mapa de Dependências Internas (`app/*`)
Inventário exaustivo de todas as importações internas (`app.*`) em todos os módulos `.py` não-migration do repositório (`app/`), identificando utilização no módulo e imports apenas por efeito colateral.
- **Total de módulos analisados em `app/` (exceto `migrations/`):** 143
- **Total de declarações de import interno (`app.*`):** 1275
- **Imports marcados como não referenciados diretamente no próprio arquivo:** 1

### 0.1.1 Imports Não Referenciados Diretamente no Módulo
| Arquivo | Linha | Declaração Importada | Alias | Observação |
|---|---:|---|---|---|
| `app/db/__init__.py` | 7 | `app.db.session.*` | `—` | Side-effect explícito (`# noqa: F401 - registra listener before_flush`) |

### 0.1.2 Matriz Completa de Imports Internos por Módulo
| Arquivo Origem | Linha | Tipo | Módulo Destino | Símbolo(s) / Alias | Utilizado no Escopo? |
|---|---:|---|---|---|---|
| `app/core/__init__.py` | 6 | `from` | `app.core.config` | `settings` | SIM |
| `app/core/__init__.py` | 7 | `from` | `app.core.database` | `Base` | SIM |
| `app/core/__init__.py` | 7 | `from` | `app.core.database` | `SessionLocal` | SIM |
| `app/core/__init__.py` | 7 | `from` | `app.core.database` | `engine` | SIM |
| `app/core/__init__.py` | 7 | `from` | `app.core.database` | `get_db` | SIM |
| `app/core/__init__.py` | 8 | `from` | `app.core.security` | `criar_jwt` | SIM |
| `app/core/__init__.py` | 8 | `from` | `app.core.security` | `decodificar_jwt` | SIM |
| `app/core/__init__.py` | 8 | `from` | `app.core.security` | `gerar_hash_cpf` | SIM |
| `app/core/__init__.py` | 8 | `from` | `app.core.security` | `obter_usuario_logado` | SIM |
| `app/core/__init__.py` | 8 | `from` | `app.core.security` | `obter_usuario_opcional` | SIM |
| `app/core/__init__.py` | 8 | `from` | `app.core.security` | `verificar_token_google` | SIM |
| `app/core/config.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/core/database.py` | 12 | `from` | `app.core.config` | `settings` | SIM |
| `app/core/events.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/core/geografia.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/core/security.py` | 19 | `from` | `app.core.config` | `settings` | SIM |
| `app/core/security.py` | 20 | `from` | `app.core.database` | `get_db` | SIM |
| `app/db/__init__.py` | 7 | `import` | `app.db.session` | `*` | SIM (side-effect) |
| `app/db/__init__.py` | 8 | `from` | `app.core.database` | `Base` | SIM |
| `app/db/__init__.py` | 8 | `from` | `app.core.database` | `SessionLocal` | SIM |
| `app/db/__init__.py` | 8 | `from` | `app.core.database` | `engine` | SIM |
| `app/db/__init__.py` | 8 | `from` | `app.core.database` | `get_db` | SIM |
| `app/db/migrations/env.py` | 14 | `from` | `app.db` | `engine` | SIM |
| `app/db/migrations/env.py` | 15 | `from` | `app.models` | `Base` | SIM |
| `app/db/session.py` | 20 | `from` | `app.core.database` | `SessionLocal` | SIM |
| `app/db/session.py` | 20 | `from` | `app.core.database` | `get_db` | SIM |
| `app/db/session.py` | 21 | `from` | `app.models.auditoria` | `AuditoriaMutacao` | SIM |
| `app/main.py` | 18 | `import` | `app.db.session` | `*` | SIM |
| `app/main.py` | 19 | `from` | `app.core.config` | `settings` | SIM |
| `app/main.py` | 20 | `from` | `app.core.database` | `engine` | SIM |
| `app/main.py` | 20 | `from` | `app.core.database` | `get_db` | SIM |
| `app/main.py` | 21 | `from` | `app.middleware.auditoria_acesso` | `AuditoriaAcessoDadosMiddleware` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `auth` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `casa` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `colecoes_relacionais` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `coletores` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `configuracoes` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `cooperacao` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `curriculo` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `diagnostico` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `functions` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `governanca` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `impacto` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `indicadores` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `lgpd` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `membros` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `metadados` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `mobilidade` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `orcamento` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `planejamento` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `producoes` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `redes` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `relatorios` | SIM |
| `app/main.py` | 22 | `from` | `app.routers` | `uploads` | SIM |
| `app/main.py` | 46 | `from` | `app.services.hooks.hooks_init` | `registrar_hooks` | SIM |
| `app/main.py` | 47 | `from` | `app.tasks.scheduler` | `iniciar_scheduler` | SIM |
| `app/main.py` | 47 | `from` | `app.tasks.scheduler` | `parar_scheduler` | SIM |
| `app/middleware/__init__.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/middleware/auditoria_acesso.py` | 18 | `from` | `app.core.database` | `SessionLocal` | SIM |
| `app/middleware/auditoria_acesso.py` | 19 | `from` | `app.core.security` | `decodificar_jwt` | SIM |
| `app/middleware/auditoria_acesso.py` | 20 | `from` | `app.models.auditoria` | `AuditoriaAcessoDados` | SIM |
| `app/models/__init__.py` | 7 | `from` | `app.models.acesso` | `MembroRede` | SIM |
| `app/models/__init__.py` | 7 | `from` | `app.models.acesso` | `Notificacao` | SIM |
| `app/models/__init__.py` | 7 | `from` | `app.models.acesso` | `Pedido` | SIM |
| `app/models/__init__.py` | 8 | `from` | `app.models.arquivo` | `Arquivo` | SIM |
| `app/models/__init__.py` | 9 | `from` | `app.models.auditoria` | `AuditoriaAcessoDados` | SIM |
| `app/models/__init__.py` | 9 | `from` | `app.models.auditoria` | `AuditoriaMutacao` | SIM |
| `app/models/__init__.py` | 10 | `from` | `app.models.base` | `Base` | SIM |
| `app/models/__init__.py` | 11 | `from` | `app.models.casa` | `EventoIaH` | SIM |
| `app/models/__init__.py` | 11 | `from` | `app.models.casa` | `PresencaEstrangeiro` | SIM |
| `app/models/__init__.py` | 15 | `from` | `app.models.cooperacao` | `AcordoCooperacao` | SIM |
| `app/models/__init__.py` | 15 | `from` | `app.models.cooperacao` | `BancaInternacional` | SIM |
| `app/models/__init__.py` | 15 | `from` | `app.models.cooperacao` | `Cotutela` | SIM |
| `app/models/__init__.py` | 15 | `from` | `app.models.cooperacao` | `CotutelaDuplaTitulacao` | SIM |
| `app/models/__init__.py` | 15 | `from` | `app.models.cooperacao` | `Parceria` | SIM |
| `app/models/__init__.py` | 15 | `from` | `app.models.cooperacao` | `ProjetoCooperacao` | SIM |
| `app/models/__init__.py` | 15 | `from` | `app.models.cooperacao` | `ProjetoCooperacaoAcademica` | SIM |
| `app/models/__init__.py` | 15 | `from` | `app.models.cooperacao` | `RedeInternacional` | SIM |
| `app/models/__init__.py` | 15 | `from` | `app.models.cooperacao` | `VisibilidadeInternacional` | SIM |
| `app/models/__init__.py` | 26 | `from` | `app.models.curriculo` | `DisciplinaIoc` | SIM |
| `app/models/__init__.py` | 26 | `from` | `app.models.curriculo` | `IniciativaIoc` | SIM |
| `app/models/__init__.py` | 30 | `from` | `app.models.governanca` | `AcaoComunicacao` | SIM |
| `app/models/__init__.py` | 30 | `from` | `app.models.governanca` | `Comite` | SIM |
| `app/models/__init__.py` | 30 | `from` | `app.models.governanca` | `ComiteRede` | SIM |
| `app/models/__init__.py` | 30 | `from` | `app.models.governanca` | `CompartilhamentoInfraestrutura` | SIM |
| `app/models/__init__.py` | 30 | `from` | `app.models.governanca` | `Comunicacao` | SIM |
| `app/models/__init__.py` | 30 | `from` | `app.models.governanca` | `GovernancaIes` | SIM |
| `app/models/__init__.py` | 30 | `from` | `app.models.governanca` | `Marco` | SIM |
| `app/models/__init__.py` | 30 | `from` | `app.models.governanca` | `MarcoGovernanca` | SIM |
| `app/models/__init__.py` | 30 | `from` | `app.models.governanca` | `MembroComite` | SIM |
| `app/models/__init__.py` | 30 | `from` | `app.models.governanca` | `PlanoAcaoPei` | SIM |
| `app/models/__init__.py` | 30 | `from` | `app.models.governanca` | `PlanoGovernanca` | SIM |
| `app/models/__init__.py` | 30 | `from` | `app.models.governanca` | `SolicitacaoCapes` | SIM |
| `app/models/__init__.py` | 44 | `from` | `app.models.impacto` | `ParceiroNaoAcademico` | SIM |
| `app/models/__init__.py` | 44 | `from` | `app.models.impacto` | `ParceriaNaoAcademica` | SIM |
| `app/models/__init__.py` | 44 | `from` | `app.models.impacto` | `ProducaoImpacto` | SIM |
| `app/models/__init__.py` | 44 | `from` | `app.models.impacto` | `ProducaoImpactoSociedade` | SIM |
| `app/models/__init__.py` | 50 | `from` | `app.models.indicadores` | `DimensaoBaseline` | SIM |
| `app/models/__init__.py` | 50 | `from` | `app.models.indicadores` | `DimensaoBaselineItem` | SIM |
| `app/models/__init__.py` | 50 | `from` | `app.models.indicadores` | `DimensaoIndicador` | SIM |
| `app/models/__init__.py` | 55 | `from` | `app.models.mobilidade` | `Bolsa` | SIM |
| `app/models/__init__.py` | 55 | `from` | `app.models.mobilidade` | `BolsaAnexo` | SIM |
| `app/models/__init__.py` | 55 | `from` | `app.models.mobilidade` | `BolsaMobilidade` | SIM |
| `app/models/__init__.py` | 55 | `from` | `app.models.mobilidade` | `BolsaPeriodo` | SIM |
| `app/models/__init__.py` | 55 | `from` | `app.models.mobilidade` | `CatalogoCidadeAltoCusto` | SIM |
| `app/models/__init__.py` | 55 | `from` | `app.models.mobilidade` | `CatalogoPaisMoeda` | SIM |
| `app/models/__init__.py` | 55 | `from` | `app.models.mobilidade` | `CatalogoValorBeneficio` | SIM |
| `app/models/__init__.py` | 55 | `from` | `app.models.mobilidade` | `DiagnosticoMobilidade` | SIM |
| `app/models/__init__.py` | 55 | `from` | `app.models.mobilidade` | `Missao` | SIM |
| `app/models/__init__.py` | 55 | `from` | `app.models.mobilidade` | `MissaoTrabalho` | SIM |
| `app/models/__init__.py` | 67 | `from` | `app.models.onda0_entidades` | `AcolhimentoIah` | SIM |
| `app/models/__init__.py` | 67 | `from` | `app.models.onda0_entidades` | `BeneficiarioRede` | SIM |
| `app/models/__init__.py` | 67 | `from` | `app.models.onda0_entidades` | `BolsaCota` | SIM |
| `app/models/__init__.py` | 67 | `from` | `app.models.onda0_entidades` | `CatalogoSubrubricaAuxpe` | SIM |
| `app/models/__init__.py` | 67 | `from` | `app.models.onda0_entidades` | `CatalogoVedacao` | SIM |
| `app/models/__init__.py` | 67 | `from` | `app.models.onda0_entidades` | `ComunicacaoPpg` | SIM |
| `app/models/__init__.py` | 67 | `from` | `app.models.onda0_entidades` | `DespesaRede` | SIM |
| `app/models/__init__.py` | 67 | `from` | `app.models.onda0_entidades` | `DespesaVedacaoChecklist` | SIM |
| `app/models/__init__.py` | 67 | `from` | `app.models.onda0_entidades` | `DiagnosticoSwot` | SIM |
| `app/models/__init__.py` | 67 | `from` | `app.models.onda0_entidades` | `DocumentoRede` | SIM |
| `app/models/__init__.py` | 67 | `from` | `app.models.onda0_entidades` | `EditalInterno` | SIM |
| `app/models/__init__.py` | 67 | `from` | `app.models.onda0_entidades` | `PropriedadeIntelectual` | SIM |
| `app/models/__init__.py` | 67 | `from` | `app.models.onda0_entidades` | `RepasseRecurso` | SIM |
| `app/models/__init__.py` | 67 | `from` | `app.models.onda0_entidades` | `ReuniaoRede` | SIM |
| `app/models/__init__.py` | 67 | `from` | `app.models.onda0_entidades` | `RiscoInstitucional` | SIM |
| `app/models/__init__.py` | 67 | `from` | `app.models.onda0_entidades` | `TermoOutorga` | SIM |
| `app/models/__init__.py` | 85 | `from` | `app.models.orcamento` | `CatalogoContrapartidaObrigatoria` | SIM |
| `app/models/__init__.py` | 85 | `from` | `app.models.orcamento` | `CatalogoItemFomentoFap` | SIM |
| `app/models/__init__.py` | 85 | `from` | `app.models.orcamento` | `Contrapartida` | SIM |
| `app/models/__init__.py` | 85 | `from` | `app.models.orcamento` | `Devolucao` | SIM |
| `app/models/__init__.py` | 85 | `from` | `app.models.orcamento` | `Fap` | SIM |
| `app/models/__init__.py` | 85 | `from` | `app.models.orcamento` | `Orcamento` | SIM |
| `app/models/__init__.py` | 85 | `from` | `app.models.orcamento` | `OrcamentoEnvelope` | SIM |
| `app/models/__init__.py` | 85 | `from` | `app.models.orcamento` | `OrcamentoEnvelopeLinha` | SIM |
| `app/models/__init__.py` | 85 | `from` | `app.models.orcamento` | `RedeParametrosOrcamentarios` | SIM |
| `app/models/__init__.py` | 96 | `from` | `app.models.plataforma` | `CambioCotacao` | SIM |
| `app/models/__init__.py` | 96 | `from` | `app.models.plataforma` | `Chamado` | SIM |
| `app/models/__init__.py` | 96 | `from` | `app.models.plataforma` | `ColetorExecucao` | SIM |
| `app/models/__init__.py` | 96 | `from` | `app.models.plataforma` | `ComparativoProducaoBases` | SIM |
| `app/models/__init__.py` | 96 | `from` | `app.models.plataforma` | `ConfigColetaIes` | SIM |
| `app/models/__init__.py` | 96 | `from` | `app.models.plataforma` | `ExecucaoTarefa` | SIM |
| `app/models/__init__.py` | 96 | `from` | `app.models.plataforma` | `FilaReceitaPpg` | SIM |
| `app/models/__init__.py` | 96 | `from` | `app.models.plataforma` | `FilaReceitasDominio` | SIM |
| `app/models/__init__.py` | 96 | `from` | `app.models.plataforma` | `ReceitaScraping` | SIM |
| `app/models/__init__.py` | 96 | `from` | `app.models.plataforma` | `SolicitacaoComiteGestor` | SIM |
| `app/models/__init__.py` | 108 | `from` | `app.models.producao` | `ProducaoCientifica` | SIM |
| `app/models/__init__.py` | 108 | `from` | `app.models.producao` | `ProducaoIntelectual` | SIM |
| `app/models/__init__.py` | 112 | `from` | `app.models.rede` | `CatalogoGrandeAreaCapes` | SIM |
| `app/models/__init__.py` | 112 | `from` | `app.models.rede` | `CatalogoIdhmMunicipio` | SIM |
| `app/models/__init__.py` | 112 | `from` | `app.models.rede` | `CatalogoPoliticaPublica` | SIM |
| `app/models/__init__.py` | 112 | `from` | `app.models.rede` | `DiagnosticoBlocoStatus` | SIM |
| `app/models/__init__.py` | 112 | `from` | `app.models.rede` | `DiagnosticoIes` | SIM |
| `app/models/__init__.py` | 112 | `from` | `app.models.rede` | `InstituicaoRede` | SIM |
| `app/models/__init__.py` | 112 | `from` | `app.models.rede` | `PainelConfig` | SIM |
| `app/models/__init__.py` | 112 | `from` | `app.models.rede` | `PlanoAcao` | SIM |
| `app/models/__init__.py` | 112 | `from` | `app.models.rede` | `Projeto` | SIM |
| `app/models/__init__.py` | 112 | `from` | `app.models.rede` | `Tema` | SIM |
| `app/models/__init__.py` | 112 | `from` | `app.models.rede` | `TemaPpg` | SIM |
| `app/models/__init__.py` | 125 | `from` | `app.models.relatorios` | `Relatorio` | SIM |
| `app/models/__init__.py` | 125 | `from` | `app.models.relatorios` | `RelatorioPrestacaoContas` | SIM |
| `app/models/__init__.py` | 129 | `from` | `app.models.usuario` | `Usuario` | SIM |
| `app/models/acesso.py` | 32 | `from` | `app.models.base` | `Base` | SIM |
| `app/models/acesso.py` | 32 | `from` | `app.models.base` | `agora_utc` | SIM |
| `app/models/arquivo.py` | 12 | `from` | `app.models.base` | `Base` | SIM |
| `app/models/arquivo.py` | 12 | `from` | `app.models.base` | `agora_utc` | SIM |
| `app/models/auditoria.py` | 11 | `from` | `app.models.base` | `Base` | SIM |
| `app/models/auditoria.py` | 11 | `from` | `app.models.base` | `agora_utc` | SIM |
| `app/models/base.py` | 8 | `from` | `app.core.database` | `Base` | SIM |
| `app/models/casa.py` | 22 | `from` | `app.models.base` | `Base` | SIM |
| `app/models/casa.py` | 22 | `from` | `app.models.base` | `agora_utc` | SIM |
| `app/models/cooperacao.py` | 24 | `from` | `app.models.base` | `Base` | SIM |
| `app/models/cooperacao.py` | 24 | `from` | `app.models.base` | `agora_utc` | SIM |
| `app/models/curriculo.py` | 20 | `from` | `app.models.base` | `Base` | SIM |
| `app/models/curriculo.py` | 20 | `from` | `app.models.base` | `agora_utc` | SIM |
| `app/models/governanca.py` | 25 | `from` | `app.models.base` | `Base` | SIM |
| `app/models/governanca.py` | 25 | `from` | `app.models.base` | `agora_utc` | SIM |
| `app/models/impacto.py` | 23 | `from` | `app.models.base` | `Base` | SIM |
| `app/models/impacto.py` | 23 | `from` | `app.models.base` | `agora_utc` | SIM |
| `app/models/indicadores.py` | 23 | `from` | `app.models.base` | `Base` | SIM |
| `app/models/indicadores.py` | 23 | `from` | `app.models.base` | `agora_utc` | SIM |
| `app/models/mobilidade.py` | 24 | `from` | `app.models.base` | `Base` | SIM |
| `app/models/mobilidade.py` | 24 | `from` | `app.models.base` | `agora_utc` | SIM |
| `app/models/onda0_entidades.py` | 24 | `from` | `app.models.base` | `Base` | SIM |
| `app/models/onda0_entidades.py` | 24 | `from` | `app.models.base` | `agora_utc` | SIM |
| `app/models/orcamento.py` | 24 | `from` | `app.models.base` | `Base` | SIM |
| `app/models/orcamento.py` | 24 | `from` | `app.models.base` | `agora_utc` | SIM |
| `app/models/plataforma.py` | 16 | `from` | `app.models.base` | `Base` | SIM |
| `app/models/plataforma.py` | 16 | `from` | `app.models.base` | `agora_utc` | SIM |
| `app/models/producao.py` | 21 | `from` | `app.models.base` | `Base` | SIM |
| `app/models/producao.py` | 21 | `from` | `app.models.base` | `agora_utc` | SIM |
| `app/models/rede.py` | 25 | `from` | `app.models.base` | `Base` | SIM |
| `app/models/rede.py` | 25 | `from` | `app.models.base` | `agora_utc` | SIM |
| `app/models/relatorios.py` | 22 | `from` | `app.models.base` | `Base` | SIM |
| `app/models/relatorios.py` | 22 | `from` | `app.models.base` | `agora_utc` | SIM |
| `app/models/usuario.py` | 11 | `from` | `app.models.base` | `Base` | SIM |
| `app/models/usuario.py` | 11 | `from` | `app.models.base` | `agora_utc` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `auth` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `casa` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `colecoes_relacionais` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `coletores` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `configuracoes` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `cooperacao` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `curriculo` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `diagnostico` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `functions` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `governanca` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `impacto` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `indicadores` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `lgpd` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `membros` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `metadados` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `mobilidade` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `orcamento` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `planejamento` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `producoes` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `redes` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `relatorios` | SIM |
| `app/routers/__init__.py` | 6 | `from` | `app.routers` | `uploads` | SIM |
| `app/routers/auth.py` | 14 | `from` | `app.core.config` | `settings` | SIM |
| `app/routers/auth.py` | 15 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/auth.py` | 16 | `from` | `app.core.security` | `COOKIE_SESSAO` | SIM |
| `app/routers/auth.py` | 16 | `from` | `app.core.security` | `gerar_hash_cpf` | SIM |
| `app/routers/auth.py` | 16 | `from` | `app.core.security` | `obter_usuario_logado` | SIM |
| `app/routers/auth.py` | 17 | `from` | `app.schemas.auth` | `AuthConfigResponse` | SIM |
| `app/routers/auth.py` | 17 | `from` | `app.schemas.auth` | `AuthLoginResponse` | SIM |
| `app/routers/auth.py` | 17 | `from` | `app.schemas.auth` | `AuthMeResponse` | SIM |
| `app/routers/auth.py` | 17 | `from` | `app.schemas.auth` | `DevSimularPapelPayload` | SIM |
| `app/routers/auth.py` | 17 | `from` | `app.schemas.auth` | `GoogleAuthPayload` | SIM |
| `app/routers/auth.py` | 17 | `from` | `app.schemas.auth` | `LoginAdminPayload` | SIM |
| `app/routers/auth.py` | 17 | `from` | `app.schemas.auth` | `MinhasRedesResponse` | SIM |
| `app/routers/auth.py` | 26 | `from` | `app.services` | `auth_service` | SIM |
| `app/routers/casa.py` | 13 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/casa.py` | 14 | `from` | `app.core.security` | `exigir_escopo_ies` | SIM |
| `app/routers/casa.py` | 14 | `from` | `app.core.security` | `exigir_membro_da_rede` | SIM |
| `app/routers/casa.py` | 14 | `from` | `app.core.security` | `exigir_papeis` | SIM |
| `app/routers/casa.py` | 14 | `from` | `app.core.security` | `resolver_contexto_acesso` | SIM |
| `app/routers/casa.py` | 20 | `from` | `app.schemas.casa` | `AcolhimentoIahCreate` | SIM |
| `app/routers/casa.py` | 20 | `from` | `app.schemas.casa` | `AcolhimentoIahResponse` | SIM |
| `app/routers/casa.py` | 20 | `from` | `app.schemas.casa` | `AcolhimentoIahUpdate` | SIM |
| `app/routers/casa.py` | 20 | `from` | `app.schemas.casa` | `ContagemEstrangeirosResponse` | SIM |
| `app/routers/casa.py` | 20 | `from` | `app.schemas.casa` | `EstatisticasEventosIaHResponse` | SIM |
| `app/routers/casa.py` | 20 | `from` | `app.schemas.casa` | `EventoIaHCreate` | SIM |
| `app/routers/casa.py` | 20 | `from` | `app.schemas.casa` | `EventoIaHResponse` | SIM |
| `app/routers/casa.py` | 20 | `from` | `app.schemas.casa` | `EventoIaHUpdate` | SIM |
| `app/routers/casa.py` | 20 | `from` | `app.schemas.casa` | `PresencaEstrangeiroCreate` | SIM |
| `app/routers/casa.py` | 20 | `from` | `app.schemas.casa` | `PresencaEstrangeiroResponse` | SIM |
| `app/routers/casa.py` | 20 | `from` | `app.schemas.casa` | `PresencaEstrangeiroUpdate` | SIM |
| `app/routers/casa.py` | 33 | `from` | `app.services` | `casa_service` | SIM |
| `app/routers/colecoes_relacionais.py` | 20 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/colecoes_relacionais.py` | 21 | `from` | `app.core.events` | `dispatch` | SIM |
| `app/routers/colecoes_relacionais.py` | 22 | `from` | `app.core.security` | `exigir_escopo_ies` | SIM |
| `app/routers/colecoes_relacionais.py` | 22 | `from` | `app.core.security` | `exigir_membro_da_rede` | SIM |
| `app/routers/colecoes_relacionais.py` | 22 | `from` | `app.core.security` | `gerar_hash_cpf` | SIM |
| `app/routers/colecoes_relacionais.py` | 22 | `from` | `app.core.security` | `obter_usuario_logado` | SIM |
| `app/routers/colecoes_relacionais.py` | 22 | `from` | `app.core.security` | `resolver_contexto_acesso` | SIM |
| `app/routers/colecoes_relacionais.py` | 22 | `from` | `app.core.security` | `usuario_eh_plataforma` | SIM |
| `app/routers/colecoes_relacionais.py` | 22 | `from` | `app.core.security` | `verificar_papeis` | SIM |
| `app/routers/colecoes_relacionais.py` | 22 | `from` | `app.core.security` | `verificar_pertencimento_rede` | SIM |
| `app/routers/colecoes_relacionais.py` | 32 | `from` | `app.db.session` | `serializar_valor` | SIM |
| `app/routers/colecoes_relacionais.py` | 33 | `from` | `app.models.acesso` | `Pedido` | SIM |
| `app/routers/colecoes_relacionais.py` | 34 | `from` | `app.models.onda0_entidades` | `AcolhimentoIah` | SIM |
| `app/routers/colecoes_relacionais.py` | 34 | `from` | `app.models.onda0_entidades` | `BeneficiarioRede` | SIM |
| `app/routers/colecoes_relacionais.py` | 34 | `from` | `app.models.onda0_entidades` | `BolsaCota` | SIM |
| `app/routers/colecoes_relacionais.py` | 34 | `from` | `app.models.onda0_entidades` | `ComunicacaoPpg` | SIM |
| `app/routers/colecoes_relacionais.py` | 34 | `from` | `app.models.onda0_entidades` | `DespesaRede` | SIM |
| `app/routers/colecoes_relacionais.py` | 34 | `from` | `app.models.onda0_entidades` | `DiagnosticoSwot` | SIM |
| `app/routers/colecoes_relacionais.py` | 34 | `from` | `app.models.onda0_entidades` | `DocumentoRede` | SIM |
| `app/routers/colecoes_relacionais.py` | 34 | `from` | `app.models.onda0_entidades` | `EditalInterno` | SIM |
| `app/routers/colecoes_relacionais.py` | 34 | `from` | `app.models.onda0_entidades` | `PropriedadeIntelectual` | SIM |
| `app/routers/colecoes_relacionais.py` | 34 | `from` | `app.models.onda0_entidades` | `RepasseRecurso` | SIM |
| `app/routers/colecoes_relacionais.py` | 34 | `from` | `app.models.onda0_entidades` | `ReuniaoRede` | SIM |
| `app/routers/colecoes_relacionais.py` | 34 | `from` | `app.models.onda0_entidades` | `RiscoInstitucional` | SIM |
| `app/routers/colecoes_relacionais.py` | 34 | `from` | `app.models.onda0_entidades` | `TermoOutorga` | SIM |
| `app/routers/colecoes_relacionais.py` | 49 | `from` | `app.models.plataforma` | `Chamado` | SIM |
| `app/routers/colecoes_relacionais.py` | 49 | `from` | `app.models.plataforma` | `SolicitacaoComiteGestor` | SIM |
| `app/routers/colecoes_relacionais.py` | 50 | `from` | `app.schemas.colecoes_onda0` | `SCHEMAS_RELACIONAIS` | SIM |
| `app/routers/colecoes_relacionais.py` | 370 | `from` | `app.services.beneficiarios_service` | `enriquecer_beneficiarios` | SIM |
| `app/routers/colecoes_relacionais.py` | 398 | `from` | `app.services.beneficiarios_service` | `enriquecer_beneficiarios` | SIM |
| `app/routers/colecoes_relacionais.py` | 485 | `from` | `app.services` | `governanca_service` | SIM |
| `app/routers/colecoes_relacionais.py` | 510 | `from` | `app.services` | `governanca_service` | SIM |
| `app/routers/colecoes_relacionais.py` | 521 | `from` | `app.models.rede` | `PainelConfig` | SIM |
| `app/routers/colecoes_relacionais.py` | 527 | `from` | `app.models.mobilidade` | `BolsaMobilidade` | SIM |
| `app/routers/colecoes_relacionais.py` | 601 | `from` | `app.services` | `governanca_service` | SIM |
| `app/routers/coletores.py` | 8 | `from` | `app.core.security` | `obter_usuario_logado` | SIM |
| `app/routers/coletores.py` | 8 | `from` | `app.core.security` | `usuario_eh_plataforma` | SIM |
| `app/routers/coletores.py` | 9 | `from` | `app.tasks.scheduler` | `executar_ciclo_coletores` | SIM |
| `app/routers/configuracoes.py` | 9 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/configuracoes.py` | 10 | `from` | `app.core.security` | `exigir_membro_da_rede` | SIM |
| `app/routers/configuracoes.py` | 10 | `from` | `app.core.security` | `exigir_papeis` | SIM |
| `app/routers/configuracoes.py` | 11 | `from` | `app.schemas.configuracao` | `PainelConfigResponse` | SIM |
| `app/routers/configuracoes.py` | 11 | `from` | `app.schemas.configuracao` | `PainelConfigUpdate` | SIM |
| `app/routers/configuracoes.py` | 12 | `from` | `app.services` | `configuracao_service` | SIM |
| `app/routers/cooperacao.py` | 15 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/cooperacao.py` | 16 | `from` | `app.core.security` | `exigir_escopo_ies` | SIM |
| `app/routers/cooperacao.py` | 16 | `from` | `app.core.security` | `exigir_membro_da_rede` | SIM |
| `app/routers/cooperacao.py` | 16 | `from` | `app.core.security` | `exigir_papeis` | SIM |
| `app/routers/cooperacao.py` | 16 | `from` | `app.core.security` | `resolver_contexto_acesso` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `AcordoCooperacaoCreate` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `AcordoCooperacaoResponse` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `AcordoCooperacaoUpdate` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `BancaInternacionalCreate` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `BancaInternacionalResponse` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `BancaInternacionalUpdate` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `CotutelaDuplaTitulacaoCreate` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `CotutelaDuplaTitulacaoResponse` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `CotutelaDuplaTitulacaoUpdate` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `EstatisticasAcordosResponse` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `EstatisticasProjetosCooperacaoResponse` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `EstatisticasRedesInternacionaisResponse` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `EstatisticasVisibilidadeInternacionalResponse` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `ProjetoCooperacaoAcademicaCreate` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `ProjetoCooperacaoAcademicaResponse` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `ProjetoCooperacaoAcademicaUpdate` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `RedeInternacionalCreate` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `RedeInternacionalResponse` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `RedeInternacionalUpdate` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `ResumoCotutelasResponse` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `VisibilidadeInternacionalCreate` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `VisibilidadeInternacionalResponse` | SIM |
| `app/routers/cooperacao.py` | 22 | `from` | `app.schemas.cooperacao` | `VisibilidadeInternacionalUpdate` | SIM |
| `app/routers/cooperacao.py` | 47 | `from` | `app.services` | `cooperacao_service` | SIM |
| `app/routers/curriculo.py` | 13 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/curriculo.py` | 14 | `from` | `app.core.security` | `exigir_escopo_ies` | SIM |
| `app/routers/curriculo.py` | 14 | `from` | `app.core.security` | `exigir_membro_da_rede` | SIM |
| `app/routers/curriculo.py` | 14 | `from` | `app.core.security` | `exigir_papeis` | SIM |
| `app/routers/curriculo.py` | 14 | `from` | `app.core.security` | `resolver_contexto_acesso` | SIM |
| `app/routers/curriculo.py` | 20 | `from` | `app.schemas.curriculo` | `DisciplinaIocCreate` | SIM |
| `app/routers/curriculo.py` | 20 | `from` | `app.schemas.curriculo` | `DisciplinaIocResponse` | SIM |
| `app/routers/curriculo.py` | 20 | `from` | `app.schemas.curriculo` | `DisciplinaIocUpdate` | SIM |
| `app/routers/curriculo.py` | 20 | `from` | `app.schemas.curriculo` | `EstatisticasIniciativasResponse` | SIM |
| `app/routers/curriculo.py` | 20 | `from` | `app.schemas.curriculo` | `IniciativaIocCreate` | SIM |
| `app/routers/curriculo.py` | 20 | `from` | `app.schemas.curriculo` | `IniciativaIocResponse` | SIM |
| `app/routers/curriculo.py` | 20 | `from` | `app.schemas.curriculo` | `IniciativaIocUpdate` | SIM |
| `app/routers/curriculo.py` | 20 | `from` | `app.schemas.curriculo` | `MediaMatriculadosResponse` | SIM |
| `app/routers/curriculo.py` | 30 | `from` | `app.services` | `curriculo_service` | SIM |
| `app/routers/diagnostico.py` | 9 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/diagnostico.py` | 10 | `from` | `app.core.security` | `exigir_membro_da_rede` | SIM |
| `app/routers/diagnostico.py` | 10 | `from` | `app.core.security` | `exigir_papeis` | SIM |
| `app/routers/diagnostico.py` | 11 | `from` | `app.schemas.diagnostico` | `DiagnosticoIesCreate` | SIM |
| `app/routers/diagnostico.py` | 11 | `from` | `app.schemas.diagnostico` | `DiagnosticoIesResponse` | SIM |
| `app/routers/diagnostico.py` | 11 | `from` | `app.schemas.diagnostico` | `DiagnosticoIesUpdate` | SIM |
| `app/routers/diagnostico.py` | 11 | `from` | `app.schemas.diagnostico` | `GovernancaIesCreate` | SIM |
| `app/routers/diagnostico.py` | 11 | `from` | `app.schemas.diagnostico` | `GovernancaIesResponse` | SIM |
| `app/routers/diagnostico.py` | 11 | `from` | `app.schemas.diagnostico` | `GovernancaIesUpdate` | SIM |
| `app/routers/diagnostico.py` | 11 | `from` | `app.schemas.diagnostico` | `ProgressoDiagnosticoResponse` | SIM |
| `app/routers/diagnostico.py` | 11 | `from` | `app.schemas.diagnostico` | `SemearGovernancaPayload` | SIM |
| `app/routers/diagnostico.py` | 11 | `from` | `app.schemas.diagnostico` | `SwotPayload` | SIM |
| `app/routers/diagnostico.py` | 11 | `from` | `app.schemas.diagnostico` | `ValidacaoComposicaoRedeResponse` | SIM |
| `app/routers/diagnostico.py` | 11 | `from` | `app.schemas.diagnostico` | `ValidacaoNotasPpgResponse` | SIM |
| `app/routers/diagnostico.py` | 24 | `from` | `app.services` | `diagnostico_service` | SIM |
| `app/routers/diagnostico.py` | 112 | `from` | `app.models.rede` | `DiagnosticoIes` | SIM |
| `app/routers/functions.py` | 16 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/functions.py` | 17 | `from` | `app.core.security` | `obter_usuario_opcional` | SIM |
| `app/routers/functions.py` | 17 | `from` | `app.core.security` | `usuario_eh_plataforma` | SIM |
| `app/routers/functions.py` | 17 | `from` | `app.core.security` | `verificar_papeis` | SIM |
| `app/routers/functions.py` | 17 | `from` | `app.core.security` | `verificar_pertencimento_rede` | SIM |
| `app/routers/functions.py` | 23 | `from` | `app.schemas.diagnostico` | `DiagnosticoIesCreate` | SIM |
| `app/routers/functions.py` | 23 | `from` | `app.schemas.diagnostico` | `SemearGovernancaPayload` | SIM |
| `app/routers/functions.py` | 24 | `from` | `app.schemas.membros` | `AlterarMembroPayload` | SIM |
| `app/routers/functions.py` | 24 | `from` | `app.schemas.membros` | `CadastrarMembroPayload` | SIM |
| `app/routers/functions.py` | 24 | `from` | `app.schemas.membros` | `DesativarMembroPayload` | SIM |
| `app/routers/functions.py` | 24 | `from` | `app.schemas.membros` | `SolicitarComiteGestorPayload` | SIM |
| `app/routers/functions.py` | 30 | `from` | `app.schemas.orcamento` | `OrcamentoCreate` | SIM |
| `app/routers/functions.py` | 31 | `from` | `app.schemas.redes` | `CriarRedePayload` | SIM |
| `app/routers/functions.py` | 31 | `from` | `app.schemas.redes` | `DefinirVigenciaPayload` | SIM |
| `app/routers/functions.py` | 32 | `from` | `app.services` | `auth_service` | SIM |
| `app/routers/functions.py` | 32 | `from` | `app.services` | `diagnostico_service` | SIM |
| `app/routers/functions.py` | 32 | `from` | `app.services` | `indicadores_service` | SIM |
| `app/routers/functions.py` | 32 | `from` | `app.services` | `membros_service` | SIM |
| `app/routers/functions.py` | 32 | `from` | `app.services` | `orcamento_service` | SIM |
| `app/routers/functions.py` | 32 | `from` | `app.services` | `redes_service` | SIM |
| `app/routers/functions.py` | 32 | `from` | `app.services` | `relatorios_service` | SIM |
| `app/routers/governanca.py` | 12 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/governanca.py` | 13 | `from` | `app.core.security` | `exigir_membro_da_rede` | SIM |
| `app/routers/governanca.py` | 13 | `from` | `app.core.security` | `exigir_papeis` | SIM |
| `app/routers/governanca.py` | 14 | `from` | `app.schemas.governanca` | `AcaoComunicacaoCreate` | SIM |
| `app/routers/governanca.py` | 14 | `from` | `app.schemas.governanca` | `AcaoComunicacaoResponse` | SIM |
| `app/routers/governanca.py` | 14 | `from` | `app.schemas.governanca` | `AcaoComunicacaoUpdate` | SIM |
| `app/routers/governanca.py` | 14 | `from` | `app.schemas.governanca` | `ComiteCreate` | SIM |
| `app/routers/governanca.py` | 14 | `from` | `app.schemas.governanca` | `ComiteResponse` | SIM |
| `app/routers/governanca.py` | 14 | `from` | `app.schemas.governanca` | `CompartilhamentoInfraestruturaCreate` | SIM |
| `app/routers/governanca.py` | 14 | `from` | `app.schemas.governanca` | `CompartilhamentoInfraestruturaResponse` | SIM |
| `app/routers/governanca.py` | 14 | `from` | `app.schemas.governanca` | `CompartilhamentoInfraestruturaUpdate` | SIM |
| `app/routers/governanca.py` | 14 | `from` | `app.schemas.governanca` | `EstatisticasCompartilhamentoResponse` | SIM |
| `app/routers/governanca.py` | 14 | `from` | `app.schemas.governanca` | `MarcoGovernancaCreate` | SIM |
| `app/routers/governanca.py` | 14 | `from` | `app.schemas.governanca` | `MarcoGovernancaResponse` | SIM |
| `app/routers/governanca.py` | 14 | `from` | `app.schemas.governanca` | `MarcoGovernancaUpdate` | SIM |
| `app/routers/governanca.py` | 14 | `from` | `app.schemas.governanca` | `MembroComiteCreate` | SIM |
| `app/routers/governanca.py` | 14 | `from` | `app.schemas.governanca` | `MembroComiteResponse` | SIM |
| `app/routers/governanca.py` | 14 | `from` | `app.schemas.governanca` | `ParidadeComiteGestorResponse` | SIM |
| `app/routers/governanca.py` | 14 | `from` | `app.schemas.governanca` | `PlanoGovernancaRedeCreate` | SIM |
| `app/routers/governanca.py` | 14 | `from` | `app.schemas.governanca` | `PlanoGovernancaResponse` | SIM |
| `app/routers/governanca.py` | 14 | `from` | `app.schemas.governanca` | `PlanoGovernancaUpdate` | SIM |
| `app/routers/governanca.py` | 14 | `from` | `app.schemas.governanca` | `RiscoInstitucionalCreate` | SIM |
| `app/routers/governanca.py` | 35 | `from` | `app.services` | `governanca_service` | SIM |
| `app/routers/governanca.py` | 217 | `from` | `app.models.onda0_entidades` | `RiscoInstitucional` | SIM |
| `app/routers/impacto.py` | 15 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/impacto.py` | 16 | `from` | `app.core.security` | `exigir_escopo_ies` | SIM |
| `app/routers/impacto.py` | 16 | `from` | `app.core.security` | `exigir_membro_da_rede` | SIM |
| `app/routers/impacto.py` | 16 | `from` | `app.core.security` | `exigir_papeis` | SIM |
| `app/routers/impacto.py` | 16 | `from` | `app.core.security` | `resolver_contexto_acesso` | SIM |
| `app/routers/impacto.py` | 22 | `from` | `app.schemas.impacto` | `ConsolidadoImpactoResponse` | SIM |
| `app/routers/impacto.py` | 22 | `from` | `app.schemas.impacto` | `ParceiroNaoAcademicoCreate` | SIM |
| `app/routers/impacto.py` | 22 | `from` | `app.schemas.impacto` | `ParceiroNaoAcademicoResponse` | SIM |
| `app/routers/impacto.py` | 22 | `from` | `app.schemas.impacto` | `ParceiroNaoAcademicoUpdate` | SIM |
| `app/routers/impacto.py` | 22 | `from` | `app.schemas.impacto` | `ProducaoImpactoSociedadeCreate` | SIM |
| `app/routers/impacto.py` | 22 | `from` | `app.schemas.impacto` | `ProducaoImpactoSociedadeResponse` | SIM |
| `app/routers/impacto.py` | 22 | `from` | `app.schemas.impacto` | `ProducaoImpactoSociedadeUpdate` | SIM |
| `app/routers/impacto.py` | 31 | `from` | `app.services` | `impacto_service` | SIM |
| `app/routers/indicadores.py` | 9 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/indicadores.py` | 10 | `from` | `app.core.security` | `exigir_membro_da_rede` | SIM |
| `app/routers/indicadores.py` | 11 | `from` | `app.schemas.indicadores` | `AgregadoOdsPoliticaResponse` | SIM |
| `app/routers/indicadores.py` | 11 | `from` | `app.schemas.indicadores` | `AssimetriaRegionalItem` | SIM |
| `app/routers/indicadores.py` | 11 | `from` | `app.schemas.indicadores` | `CoberturaDistribuicaoEquitativaResponse` | SIM |
| `app/routers/indicadores.py` | 11 | `from` | `app.schemas.indicadores` | `ConsolidadoTemaItem` | SIM |
| `app/routers/indicadores.py` | 11 | `from` | `app.schemas.indicadores` | `CumprimentoMetasMarcoResponse` | SIM |
| `app/routers/indicadores.py` | 11 | `from` | `app.schemas.indicadores` | `DefinirMetaPayload` | SIM |
| `app/routers/indicadores.py` | 11 | `from` | `app.schemas.indicadores` | `DimensaoBaselineCreate` | SIM |
| `app/routers/indicadores.py` | 11 | `from` | `app.schemas.indicadores` | `DimensaoBaselineResponse` | SIM |
| `app/routers/indicadores.py` | 11 | `from` | `app.schemas.indicadores` | `DimensaoBaselineUpdate` | SIM |
| `app/routers/indicadores.py` | 11 | `from` | `app.schemas.indicadores` | `DimensaoIndicadorCreate` | SIM |
| `app/routers/indicadores.py` | 11 | `from` | `app.schemas.indicadores` | `DimensaoIndicadorResponse` | SIM |
| `app/routers/indicadores.py` | 11 | `from` | `app.schemas.indicadores` | `DimensaoIndicadorUpdate` | SIM |
| `app/routers/indicadores.py` | 11 | `from` | `app.schemas.indicadores` | `PainelConsolidadoResponse` | SIM |
| `app/routers/indicadores.py` | 11 | `from` | `app.schemas.indicadores` | `ResumoAlertasMetasResponse` | SIM |
| `app/routers/indicadores.py` | 11 | `from` | `app.schemas.indicadores` | `ResumoDimensoesResponse` | SIM |
| `app/routers/indicadores.py` | 28 | `from` | `app.services` | `indicadores_service` | SIM |
| `app/routers/indicadores.py` | 229 | `from` | `app.models.indicadores` | `DimensaoBaselineItem` | SIM |
| `app/routers/lgpd.py` | 12 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/lgpd.py` | 13 | `from` | `app.core.security` | `exigir_papeis` | SIM |
| `app/routers/lgpd.py` | 14 | `from` | `app.models` | `AuditoriaAcessoDados` | SIM |
| `app/routers/lgpd.py` | 14 | `from` | `app.models` | `BeneficiarioRede` | SIM |
| `app/routers/membros.py` | 11 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/membros.py` | 12 | `from` | `app.core.security` | `exigir_membro_da_rede` | SIM |
| `app/routers/membros.py` | 12 | `from` | `app.core.security` | `obter_usuario_logado` | SIM |
| `app/routers/membros.py` | 13 | `from` | `app.schemas.membros` | `AlterarMembroPayload` | SIM |
| `app/routers/membros.py` | 13 | `from` | `app.schemas.membros` | `CadastrarMembroPayload` | SIM |
| `app/routers/membros.py` | 13 | `from` | `app.schemas.membros` | `DesativarMembroPayload` | SIM |
| `app/routers/membros.py` | 13 | `from` | `app.schemas.membros` | `DescartarSolicitacaoPayload` | SIM |
| `app/routers/membros.py` | 13 | `from` | `app.schemas.membros` | `HashCpfPayload` | SIM |
| `app/routers/membros.py` | 13 | `from` | `app.schemas.membros` | `HashCpfResponse` | SIM |
| `app/routers/membros.py` | 13 | `from` | `app.schemas.membros` | `MembroRedeItem` | SIM |
| `app/routers/membros.py` | 13 | `from` | `app.schemas.membros` | `MembroResponse` | SIM |
| `app/routers/membros.py` | 13 | `from` | `app.schemas.membros` | `MeusDadosPayload` | SIM |
| `app/routers/membros.py` | 13 | `from` | `app.schemas.membros` | `ReenviarConvitePayload` | SIM |
| `app/routers/membros.py` | 13 | `from` | `app.schemas.membros` | `SolicitarComiteGestorPayload` | SIM |
| `app/routers/membros.py` | 26 | `from` | `app.services` | `membros_service` | SIM |
| `app/routers/membros.py` | 212 | `from` | `app.services` | `beneficiarios_service` | SIM |
| `app/routers/metadados.py` | 11 | `import` | `app.schemas` | `* as schemas_pkg` | SIM |
| `app/routers/metadados.py` | 12 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/metadados.py` | 13 | `from` | `app.core.security` | `obter_usuario_logado` | SIM |
| `app/routers/metadados.py` | 14 | `from` | `app.models` | `CatalogoGrandeAreaCapes` | SIM |
| `app/routers/metadados.py` | 14 | `from` | `app.models` | `CatalogoPoliticaPublica` | SIM |
| `app/routers/mobilidade.py` | 13 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/mobilidade.py` | 14 | `from` | `app.core.security` | `exigir_escopo_ies` | SIM |
| `app/routers/mobilidade.py` | 14 | `from` | `app.core.security` | `exigir_membro_da_rede` | SIM |
| `app/routers/mobilidade.py` | 14 | `from` | `app.core.security` | `exigir_papeis` | SIM |
| `app/routers/mobilidade.py` | 14 | `from` | `app.core.security` | `resolver_contexto_acesso` | SIM |
| `app/routers/mobilidade.py` | 20 | `from` | `app.schemas.mobilidade` | `BolsaMobilidadeCreate` | SIM |
| `app/routers/mobilidade.py` | 20 | `from` | `app.schemas.mobilidade` | `BolsaMobilidadeResponse` | SIM |
| `app/routers/mobilidade.py` | 20 | `from` | `app.schemas.mobilidade` | `BolsaMobilidadeUpdate` | SIM |
| `app/routers/mobilidade.py` | 20 | `from` | `app.schemas.mobilidade` | `DiagnosticoMobilidadeCreate` | SIM |
| `app/routers/mobilidade.py` | 20 | `from` | `app.schemas.mobilidade` | `DiagnosticoMobilidadeResponse` | SIM |
| `app/routers/mobilidade.py` | 20 | `from` | `app.schemas.mobilidade` | `DiagnosticoMobilidadeUpdate` | SIM |
| `app/routers/mobilidade.py` | 20 | `from` | `app.schemas.mobilidade` | `EditalInternoCreate` | SIM |
| `app/routers/mobilidade.py` | 20 | `from` | `app.schemas.mobilidade` | `EditalInternoResponse` | SIM |
| `app/routers/mobilidade.py` | 20 | `from` | `app.schemas.mobilidade` | `EditalInternoUpdate` | SIM |
| `app/routers/mobilidade.py` | 20 | `from` | `app.schemas.mobilidade` | `EstatisticasBolsasResponse` | SIM |
| `app/routers/mobilidade.py` | 20 | `from` | `app.schemas.mobilidade` | `EstatisticasMissoesResponse` | SIM |
| `app/routers/mobilidade.py` | 20 | `from` | `app.schemas.mobilidade` | `ItemExecucaoMobilidadeResponse` | SIM |
| `app/routers/mobilidade.py` | 20 | `from` | `app.schemas.mobilidade` | `MissaoTrabalhoCreate` | SIM |
| `app/routers/mobilidade.py` | 20 | `from` | `app.schemas.mobilidade` | `MissaoTrabalhoResponse` | SIM |
| `app/routers/mobilidade.py` | 20 | `from` | `app.schemas.mobilidade` | `MissaoTrabalhoUpdate` | SIM |
| `app/routers/mobilidade.py` | 20 | `from` | `app.schemas.mobilidade` | `PainelExecucaoMobilidadeResponse` | SIM |
| `app/routers/mobilidade.py` | 20 | `from` | `app.schemas.mobilidade` | `ResumoDiagnosticoMobilidadeResponse` | SIM |
| `app/routers/mobilidade.py` | 39 | `from` | `app.services` | `mobilidade_service` | SIM |
| `app/routers/orcamento.py` | 11 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/orcamento.py` | 12 | `from` | `app.core.security` | `exigir_membro_da_rede` | SIM |
| `app/routers/orcamento.py` | 12 | `from` | `app.core.security` | `exigir_papeis` | SIM |
| `app/routers/orcamento.py` | 12 | `from` | `app.core.security` | `obter_usuario_logado` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `BolsaCotaCreate` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `BolsaCotaResponse` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `BolsaCotaUpdate` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `CatalogoSubrubricaItem` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `CoberturaContrapartidasResponse` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `ContrapartidaCreate` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `ContrapartidaResponse` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `CorrigirDespesaPayload` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `CorrigirLancamentoPayload` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `CorrigirOrcamentoPayload` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `CorrigirRepassePayload` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `DespesaItemResponse` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `FapCreate` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `FapResponse` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `OrcamentoCreate` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `OrcamentoEnvelopeCreate` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `OrcamentoEnvelopeUpdate` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `OrcamentoResponse` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `OrcamentoResumo` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `OrcamentoUpdate` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `ParametrosOrcamentariosPayload` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `ParametrosOrcamentariosResponse` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `RegistrarDespesaPayload` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `RegistrarRepassePayload` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `RepasseItemResponse` | SIM |
| `app/routers/orcamento.py` | 13 | `from` | `app.schemas.orcamento` | `TetoOrcamentarioResponse` | SIM |
| `app/routers/orcamento.py` | 41 | `from` | `app.services` | `orcamento_service` | SIM |
| `app/routers/planejamento.py` | 11 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/planejamento.py` | 12 | `from` | `app.core.security` | `exigir_membro_da_rede` | SIM |
| `app/routers/planejamento.py` | 12 | `from` | `app.core.security` | `exigir_papeis` | SIM |
| `app/routers/planejamento.py` | 12 | `from` | `app.core.security` | `resolver_contexto_acesso` | SIM |
| `app/routers/planejamento.py` | 12 | `from` | `app.core.security` | `usuario_eh_plataforma` | SIM |
| `app/routers/planejamento.py` | 18 | `from` | `app.schemas.planejamento` | `PlanoAcaoCreate` | SIM |
| `app/routers/planejamento.py` | 18 | `from` | `app.schemas.planejamento` | `PlanoAcaoPeiCreate` | SIM |
| `app/routers/planejamento.py` | 18 | `from` | `app.schemas.planejamento` | `PlanoAcaoPeiResponse` | SIM |
| `app/routers/planejamento.py` | 18 | `from` | `app.schemas.planejamento` | `PlanoAcaoPeiUpdate` | SIM |
| `app/routers/planejamento.py` | 18 | `from` | `app.schemas.planejamento` | `PlanoAcaoResponse` | SIM |
| `app/routers/planejamento.py` | 18 | `from` | `app.schemas.planejamento` | `PlanoAcaoUpdate` | SIM |
| `app/routers/planejamento.py` | 18 | `from` | `app.schemas.planejamento` | `PorteAgregadoResponse` | SIM |
| `app/routers/planejamento.py` | 18 | `from` | `app.schemas.planejamento` | `ProjetoCreate` | SIM |
| `app/routers/planejamento.py` | 18 | `from` | `app.schemas.planejamento` | `ProjetoResponse` | SIM |
| `app/routers/planejamento.py` | 18 | `from` | `app.schemas.planejamento` | `ProjetoUpdate` | SIM |
| `app/routers/planejamento.py` | 18 | `from` | `app.schemas.planejamento` | `TemaComPlanosResponse` | SIM |
| `app/routers/planejamento.py` | 18 | `from` | `app.schemas.planejamento` | `TemaCreate` | SIM |
| `app/routers/planejamento.py` | 18 | `from` | `app.schemas.planejamento` | `TemaPpgCreate` | SIM |
| `app/routers/planejamento.py` | 18 | `from` | `app.schemas.planejamento` | `TemaPpgResponse` | SIM |
| `app/routers/planejamento.py` | 18 | `from` | `app.schemas.planejamento` | `TemaResponse` | SIM |
| `app/routers/planejamento.py` | 18 | `from` | `app.schemas.planejamento` | `TemaUpdate` | SIM |
| `app/routers/planejamento.py` | 18 | `from` | `app.schemas.planejamento` | `ValidacaoPpgCoordenadoraResponse` | SIM |
| `app/routers/planejamento.py` | 37 | `from` | `app.services` | `planejamento_service` | SIM |
| `app/routers/planejamento.py` | 332 | `from` | `app.models.governanca` | `PlanoAcaoPei` | SIM |
| `app/routers/planejamento.py` | 425 | `from` | `app.models.rede` | `TemaPpg` | SIM |
| `app/routers/producoes.py` | 12 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/producoes.py` | 13 | `from` | `app.core.security` | `exigir_escopo_ies` | SIM |
| `app/routers/producoes.py` | 13 | `from` | `app.core.security` | `exigir_membro_da_rede` | SIM |
| `app/routers/producoes.py` | 13 | `from` | `app.core.security` | `exigir_papeis` | SIM |
| `app/routers/producoes.py` | 13 | `from` | `app.core.security` | `resolver_contexto_acesso` | SIM |
| `app/routers/producoes.py` | 13 | `from` | `app.core.security` | `verificar_pertencimento_rede` | SIM |
| `app/routers/producoes.py` | 20 | `from` | `app.schemas.producoes` | `ArtigosPaginadosResponse` | SIM |
| `app/routers/producoes.py` | 20 | `from` | `app.schemas.producoes` | `ConsolidadoDiagnosticoResponse` | SIM |
| `app/routers/producoes.py` | 20 | `from` | `app.schemas.producoes` | `EstatisticasProducoesResponse` | SIM |
| `app/routers/producoes.py` | 20 | `from` | `app.schemas.producoes` | `EvolucaoAnualResponse` | SIM |
| `app/routers/producoes.py` | 20 | `from` | `app.schemas.producoes` | `ProducaoIntelectualCreate` | SIM |
| `app/routers/producoes.py` | 20 | `from` | `app.schemas.producoes` | `ProducaoIntelectualResponse` | SIM |
| `app/routers/producoes.py` | 20 | `from` | `app.schemas.producoes` | `ProducaoIntelectualUpdate` | SIM |
| `app/routers/producoes.py` | 20 | `from` | `app.schemas.producoes` | `PropriedadeIntelectualCreate` | SIM |
| `app/routers/producoes.py` | 20 | `from` | `app.schemas.producoes` | `PropriedadeIntelectualResponse` | SIM |
| `app/routers/producoes.py` | 20 | `from` | `app.schemas.producoes` | `PropriedadeIntelectualUpdate` | SIM |
| `app/routers/producoes.py` | 32 | `from` | `app.services` | `producoes_service` | SIM |
| `app/routers/redes.py` | 12 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/redes.py` | 13 | `from` | `app.core.security` | `obter_usuario_logado` | SIM |
| `app/routers/redes.py` | 13 | `from` | `app.core.security` | `obter_usuario_opcional` | SIM |
| `app/routers/redes.py` | 14 | `from` | `app.schemas.redes` | `CriarRedePayload` | SIM |
| `app/routers/redes.py` | 14 | `from` | `app.schemas.redes` | `CriarRedeResponse` | SIM |
| `app/routers/redes.py` | 14 | `from` | `app.schemas.redes` | `DefinirVigenciaPayload` | SIM |
| `app/routers/redes.py` | 14 | `from` | `app.schemas.redes` | `DefinirVigenciaResponse` | SIM |
| `app/routers/redes.py` | 20 | `from` | `app.services` | `redes_service` | SIM |
| `app/routers/relatorios.py` | 14 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/relatorios.py` | 15 | `from` | `app.core.security` | `exigir_membro_da_rede` | SIM |
| `app/routers/relatorios.py` | 15 | `from` | `app.core.security` | `exigir_papeis` | SIM |
| `app/routers/relatorios.py` | 16 | `from` | `app.models.relatorios` | `RelatorioPrestacaoContas` | SIM |
| `app/routers/relatorios.py` | 17 | `from` | `app.schemas.relatorios` | `EnvioRelatorioPayload` | SIM |
| `app/routers/relatorios.py` | 17 | `from` | `app.schemas.relatorios` | `ExclusaoRelatorioResponse` | SIM |
| `app/routers/relatorios.py` | 17 | `from` | `app.schemas.relatorios` | `RelatorioDetalheResponse` | SIM |
| `app/routers/relatorios.py` | 17 | `from` | `app.schemas.relatorios` | `RelatorioItemResponse` | SIM |
| `app/routers/relatorios.py` | 17 | `from` | `app.schemas.relatorios` | `RelatorioPrestacaoContasCreate` | SIM |
| `app/routers/relatorios.py` | 17 | `from` | `app.schemas.relatorios` | `RelatorioPrestacaoContasUpdate` | SIM |
| `app/routers/relatorios.py` | 17 | `from` | `app.schemas.relatorios` | `SalvarRelatorioPayload` | SIM |
| `app/routers/relatorios.py` | 17 | `from` | `app.schemas.relatorios` | `StatusRelatoriosResponse` | SIM |
| `app/routers/relatorios.py` | 27 | `from` | `app.services` | `relatorios_service` | SIM |
| `app/routers/relatorios.py` | 161 | `from` | `app.services` | `governanca_service` | SIM |
| `app/routers/uploads.py` | 22 | `from` | `app.core.database` | `get_db` | SIM |
| `app/routers/uploads.py` | 23 | `from` | `app.core.security` | `exigir_membro_da_rede` | SIM |
| `app/routers/uploads.py` | 23 | `from` | `app.core.security` | `get_current_user` | SIM |
| `app/routers/uploads.py` | 23 | `from` | `app.core.security` | `verificar_pertencimento_rede` | SIM |
| `app/routers/uploads.py` | 24 | `from` | `app.schemas.uploads` | `UploadArquivoResponse` | SIM |
| `app/routers/uploads.py` | 25 | `from` | `app.services` | `storage_service` | SIM |
| `app/schemas/__init__.py` | 6 | `from` | `app.schemas.auth` | `AuthConfigResponse` | SIM |
| `app/schemas/__init__.py` | 6 | `from` | `app.schemas.auth` | `AuthLoginResponse` | SIM |
| `app/schemas/__init__.py` | 6 | `from` | `app.schemas.auth` | `AuthMeResponse` | SIM |
| `app/schemas/__init__.py` | 6 | `from` | `app.schemas.auth` | `GoogleAuthPayload` | SIM |
| `app/schemas/__init__.py` | 6 | `from` | `app.schemas.auth` | `MinhasRedesResponse` | SIM |
| `app/schemas/__init__.py` | 6 | `from` | `app.schemas.auth` | `RedeItem` | SIM |
| `app/schemas/__init__.py` | 6 | `from` | `app.schemas.auth` | `SessaoMembroResponse` | SIM |
| `app/schemas/__init__.py` | 6 | `from` | `app.schemas.auth` | `UsuarioResponse` | SIM |
| `app/schemas/__init__.py` | 16 | `from` | `app.schemas.cooperacao` | `AcordoCooperacaoCreate` | SIM |
| `app/schemas/__init__.py` | 16 | `from` | `app.schemas.cooperacao` | `AcordoCooperacaoResponse` | SIM |
| `app/schemas/__init__.py` | 16 | `from` | `app.schemas.cooperacao` | `AcordoCooperacaoUpdate` | SIM |
| `app/schemas/__init__.py` | 16 | `from` | `app.schemas.cooperacao` | `CotutelaDuplaTitulacaoCreate` | SIM |
| `app/schemas/__init__.py` | 16 | `from` | `app.schemas.cooperacao` | `CotutelaDuplaTitulacaoResponse` | SIM |
| `app/schemas/__init__.py` | 16 | `from` | `app.schemas.cooperacao` | `CotutelaDuplaTitulacaoUpdate` | SIM |
| `app/schemas/__init__.py` | 16 | `from` | `app.schemas.cooperacao` | `EstatisticasAcordosResponse` | SIM |
| `app/schemas/__init__.py` | 16 | `from` | `app.schemas.cooperacao` | `NivelAbrangenciaEnum` | SIM |
| `app/schemas/__init__.py` | 16 | `from` | `app.schemas.cooperacao` | `RegiaoGeograficaEnum` | SIM |
| `app/schemas/__init__.py` | 16 | `from` | `app.schemas.cooperacao` | `ResumoCotutelasResponse` | SIM |
| `app/schemas/__init__.py` | 16 | `from` | `app.schemas.cooperacao` | `TipoParceriaEnum` | SIM |
| `app/schemas/__init__.py` | 16 | `from` | `app.schemas.cooperacao` | `TipoParticipacaoBancaEnum` | SIM |
| `app/schemas/__init__.py` | 16 | `from` | `app.schemas.cooperacao` | `TipoTitulacaoEnum` | SIM |
| `app/schemas/__init__.py` | 31 | `from` | `app.schemas.diagnostico` | `RegiaoBrasilEnum` | SIM |
| `app/schemas/__init__.py` | 32 | `from` | `app.schemas.governanca` | `AcaoComunicacaoCreate` | SIM |
| `app/schemas/__init__.py` | 32 | `from` | `app.schemas.governanca` | `AcaoComunicacaoResponse` | SIM |
| `app/schemas/__init__.py` | 32 | `from` | `app.schemas.governanca` | `ComiteCreate` | SIM |
| `app/schemas/__init__.py` | 32 | `from` | `app.schemas.governanca` | `ComiteResponse` | SIM |
| `app/schemas/__init__.py` | 32 | `from` | `app.schemas.governanca` | `IdiomaComunicacaoEnum` | SIM |
| `app/schemas/__init__.py` | 32 | `from` | `app.schemas.governanca` | `MarcoGovernancaCreate` | SIM |
| `app/schemas/__init__.py` | 32 | `from` | `app.schemas.governanca` | `MarcoGovernancaResponse` | SIM |
| `app/schemas/__init__.py` | 32 | `from` | `app.schemas.governanca` | `MarcoGovernancaUpdate` | SIM |
| `app/schemas/__init__.py` | 32 | `from` | `app.schemas.governanca` | `MembroComiteCreate` | SIM |
| `app/schemas/__init__.py` | 32 | `from` | `app.schemas.governanca` | `MembroComiteResponse` | SIM |
| `app/schemas/__init__.py` | 32 | `from` | `app.schemas.governanca` | `PapelComiteEnum` | SIM |
| `app/schemas/__init__.py` | 32 | `from` | `app.schemas.governanca` | `PlanoGovernancaRedeCreate` | SIM |
| `app/schemas/__init__.py` | 32 | `from` | `app.schemas.governanca` | `PlanoGovernancaResponse` | SIM |
| `app/schemas/__init__.py` | 32 | `from` | `app.schemas.governanca` | `PlanoGovernancaUpdate` | SIM |
| `app/schemas/__init__.py` | 32 | `from` | `app.schemas.governanca` | `RiscoInstitucionalCreate` | SIM |
| `app/schemas/__init__.py` | 32 | `from` | `app.schemas.governanca` | `StatusEntregaEnum` | SIM |
| `app/schemas/__init__.py` | 32 | `from` | `app.schemas.governanca` | `TipoComiteEnum` | SIM |
| `app/schemas/__init__.py` | 32 | `from` | `app.schemas.governanca` | `TipoMarcoEnum` | SIM |
| `app/schemas/__init__.py` | 32 | `from` | `app.schemas.governanca` | `TipoMidiaComunicacaoEnum` | SIM |
| `app/schemas/__init__.py` | 53 | `from` | `app.schemas.impacto` | `ConsolidadoImpactoResponse` | SIM |
| `app/schemas/__init__.py` | 53 | `from` | `app.schemas.impacto` | `EixoAtuacaoD7Enum` | SIM |
| `app/schemas/__init__.py` | 53 | `from` | `app.schemas.impacto` | `IesImpactoItem` | SIM |
| `app/schemas/__init__.py` | 53 | `from` | `app.schemas.impacto` | `ParceiroNaoAcademicoCreate` | SIM |
| `app/schemas/__init__.py` | 53 | `from` | `app.schemas.impacto` | `ParceiroNaoAcademicoResponse` | SIM |
| `app/schemas/__init__.py` | 53 | `from` | `app.schemas.impacto` | `ParceiroNaoAcademicoUpdate` | SIM |
| `app/schemas/__init__.py` | 53 | `from` | `app.schemas.impacto` | `ProducaoImpactoSociedadeCreate` | SIM |
| `app/schemas/__init__.py` | 53 | `from` | `app.schemas.impacto` | `ProducaoImpactoSociedadeResponse` | SIM |
| `app/schemas/__init__.py` | 53 | `from` | `app.schemas.impacto` | `ProducaoImpactoSociedadeUpdate` | SIM |
| `app/schemas/__init__.py` | 53 | `from` | `app.schemas.impacto` | `TipoEntidadeNaoAcademicaEnum` | SIM |
| `app/schemas/__init__.py` | 65 | `from` | `app.schemas.mobilidade` | `CategoriaBeneficiarioEnum` | SIM |
| `app/schemas/__init__.py` | 65 | `from` | `app.schemas.mobilidade` | `FonteRecursoEnum` | SIM |
| `app/schemas/__init__.py` | 65 | `from` | `app.schemas.mobilidade` | `FormatoMobilidadeEnum` | SIM |
| `app/schemas/__init__.py` | 65 | `from` | `app.schemas.mobilidade` | `GrupoPaisPortaria132Enum` | SIM |
| `app/schemas/__init__.py` | 65 | `from` | `app.schemas.mobilidade` | `ModalidadeBolsaEnum` | SIM |
| `app/schemas/__init__.py` | 65 | `from` | `app.schemas.mobilidade` | `StatusBolsaEnum` | SIM |
| `app/schemas/__init__.py` | 73 | `from` | `app.schemas.orcamento` | `CodigoContrapartidaEnum` | SIM |
| `app/schemas/__init__.py` | 73 | `from` | `app.schemas.orcamento` | `InstrumentoRepasseEnum` | SIM |
| `app/schemas/__init__.py` | 73 | `from` | `app.schemas.orcamento` | `ItemFomentoFapEnum` | SIM |
| `app/schemas/__init__.py` | 73 | `from` | `app.schemas.orcamento` | `OrcamentoCreate` | SIM |
| `app/schemas/__init__.py` | 73 | `from` | `app.schemas.orcamento` | `OrcamentoResponse` | SIM |
| `app/schemas/__init__.py` | 73 | `from` | `app.schemas.orcamento` | `OrcamentoResumo` | SIM |
| `app/schemas/__init__.py` | 73 | `from` | `app.schemas.orcamento` | `OrcamentoUpdate` | SIM |
| `app/schemas/__init__.py` | 82 | `from` | `app.schemas.pedidos` | `PedidoGenericoPayload` | SIM |
| `app/schemas/__init__.py` | 82 | `from` | `app.schemas.pedidos` | `SolicitacaoBolsaPayload` | SIM |
| `app/schemas/__init__.py` | 82 | `from` | `app.schemas.pedidos` | `identificar_modalidade_bolsa` | SIM |
| `app/schemas/__init__.py` | 82 | `from` | `app.schemas.pedidos` | `validar_payload_pedido_bolsa` | SIM |
| `app/schemas/__init__.py` | 82 | `from` | `app.schemas.pedidos` | `validar_regras_duracao_capes` | SIM |
| `app/schemas/__init__.py` | 89 | `from` | `app.schemas.planejamento` | `NaturezaPpgEnum` | SIM |
| `app/schemas/__init__.py` | 89 | `from` | `app.schemas.planejamento` | `PlanoAcaoCreate` | SIM |
| `app/schemas/__init__.py` | 89 | `from` | `app.schemas.planejamento` | `PlanoAcaoPeiCreate` | SIM |
| `app/schemas/__init__.py` | 89 | `from` | `app.schemas.planejamento` | `PlanoAcaoPeiResponse` | SIM |
| `app/schemas/__init__.py` | 89 | `from` | `app.schemas.planejamento` | `PlanoAcaoPeiUpdate` | SIM |
| `app/schemas/__init__.py` | 89 | `from` | `app.schemas.planejamento` | `PlanoAcaoResponse` | SIM |
| `app/schemas/__init__.py` | 89 | `from` | `app.schemas.planejamento` | `PlanoAcaoUpdate` | SIM |
| `app/schemas/__init__.py` | 89 | `from` | `app.schemas.planejamento` | `SituacaoPpgEnum` | SIM |
| `app/schemas/__init__.py` | 89 | `from` | `app.schemas.planejamento` | `TemaComPlanosResponse` | SIM |
| `app/schemas/__init__.py` | 89 | `from` | `app.schemas.planejamento` | `TemaCreate` | SIM |
| `app/schemas/__init__.py` | 89 | `from` | `app.schemas.planejamento` | `TemaResponse` | SIM |
| `app/schemas/__init__.py` | 89 | `from` | `app.schemas.planejamento` | `TemaUpdate` | SIM |
| `app/schemas/__init__.py` | 103 | `from` | `app.schemas.producoes` | `CategoriaProducaoEnum` | SIM |
| `app/schemas/__init__.py` | 103 | `from` | `app.schemas.producoes` | `EstatisticasProducoesResponse` | SIM |
| `app/schemas/__init__.py` | 103 | `from` | `app.schemas.producoes` | `FaseProjetoEnum` | SIM |
| `app/schemas/__init__.py` | 103 | `from` | `app.schemas.producoes` | `ProducaoIntelectualCreate` | SIM |
| `app/schemas/__init__.py` | 103 | `from` | `app.schemas.producoes` | `ProducaoIntelectualResponse` | SIM |
| `app/schemas/__init__.py` | 103 | `from` | `app.schemas.producoes` | `ProducaoIntelectualUpdate` | SIM |
| `app/schemas/__init__.py` | 103 | `from` | `app.schemas.producoes` | `SubtipoProducaoEnum` | SIM |
| `app/schemas/__init__.py` | 103 | `from` | `app.schemas.producoes` | `TipoProducaoManualEnum` | SIM |
| `app/schemas/__init__.py` | 113 | `from` | `app.schemas.relatorios` | `AvaliacaoFinalConteudo` | SIM |
| `app/schemas/__init__.py` | 113 | `from` | `app.schemas.relatorios` | `AvaliacaoIntermediariaConteudo` | SIM |
| `app/schemas/__init__.py` | 113 | `from` | `app.schemas.relatorios` | `FormatoExportacaoEnum` | SIM |
| `app/schemas/__init__.py` | 113 | `from` | `app.schemas.relatorios` | `IndicadoresEvolucaoConteudo` | SIM |
| `app/schemas/__init__.py` | 113 | `from` | `app.schemas.relatorios` | `ItemStatusRelatorio` | SIM |
| `app/schemas/__init__.py` | 113 | `from` | `app.schemas.relatorios` | `PrestacaoContasFinanceiraConteudo` | SIM |
| `app/schemas/__init__.py` | 113 | `from` | `app.schemas.relatorios` | `RelatorioAnualMonitoramentoConteudo` | SIM |
| `app/schemas/__init__.py` | 113 | `from` | `app.schemas.relatorios` | `RelatorioDetalheResponse` | SIM |
| `app/schemas/__init__.py` | 113 | `from` | `app.schemas.relatorios` | `SalvarRelatorioPayload` | SIM |
| `app/schemas/__init__.py` | 113 | `from` | `app.schemas.relatorios` | `StatusRelatorioEnum` | SIM |
| `app/schemas/__init__.py` | 113 | `from` | `app.schemas.relatorios` | `StatusRelatoriosResponse` | SIM |
| `app/schemas/__init__.py` | 113 | `from` | `app.schemas.relatorios` | `TipoRelatorioPrestacaoEnum` | SIM |
| `app/schemas/__init__.py` | 127 | `from` | `app.schemas.uploads` | `UploadArquivoResponse` | SIM |
| `app/schemas/auth.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/schemas/casa.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/schemas/colecoes_onda0.py` | 468 | `from` | `app.schemas.membros` | `validar_cpf` | SIM |
| `app/schemas/colecoes_onda0.py` | 486 | `from` | `app.schemas.pedidos` | `validar_payload_pedido_bolsa` | SIM |
| `app/schemas/configuracao.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/schemas/cooperacao.py` | 18 | `from` | `app.core.geografia` | `derivar_continente_por_pais` | SIM |
| `app/schemas/cooperacao.py` | 18 | `from` | `app.core.geografia` | `is_pais_brics` | SIM |
| `app/schemas/curriculo.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/schemas/diagnostico.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/schemas/governanca.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/schemas/impacto.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/schemas/indicadores.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/schemas/membros.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/schemas/mobilidade.py` | 16 | `from` | `app.core.geografia` | `derivar_continente_por_pais` | SIM |
| `app/schemas/mobilidade.py` | 16 | `from` | `app.core.geografia` | `is_pais_brics` | SIM |
| `app/schemas/orcamento.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/schemas/pedidos.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/schemas/planejamento.py` | 16 | `from` | `app.core.security` | `gerar_hash_cpf` | SIM |
| `app/schemas/producoes.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/schemas/redes.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/schemas/relatorios.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/schemas/uploads.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/services/__init__.py` | 6 | `from` | `app.services` | `auth_service` | SIM |
| `app/services/__init__.py` | 6 | `from` | `app.services` | `orcamento_service` | SIM |
| `app/services/__init__.py` | 6 | `from` | `app.services` | `planejamento_service` | SIM |
| `app/services/__init__.py` | 6 | `from` | `app.services` | `storage_service` | SIM |
| `app/services/auth_service.py` | 13 | `from` | `app.core` | `security` | SIM |
| `app/services/auth_service.py` | 14 | `from` | `app.core.config` | `settings` | SIM |
| `app/services/auth_service.py` | 15 | `from` | `app.models` | `Usuario` | SIM |
| `app/services/auth_service.py` | 16 | `from` | `app.schemas.auth` | `DevSimularPapelPayload` | SIM |
| `app/services/auth_service.py` | 16 | `from` | `app.schemas.auth` | `GoogleAuthPayload` | SIM |
| `app/services/auth_service.py` | 20 | `from` | `app.schemas.membros` | `PAPEIS_VALIDOS` | SIM |
| `app/services/auth_service.py` | 107 | `from` | `app.core.config` | `settings` | SIM |
| `app/services/auth_service.py` | 329 | `from` | `app.services` | `membros_repo` | SIM |
| `app/services/beneficiarios_service.py` | 20 | `from` | `app.core.security` | `gerar_hash_cpf` | SIM |
| `app/services/beneficiarios_service.py` | 21 | `from` | `app.models` | `Arquivo` | SIM |
| `app/services/beneficiarios_service.py` | 21 | `from` | `app.models` | `BeneficiarioRede` | SIM |
| `app/services/beneficiarios_service.py` | 21 | `from` | `app.models` | `BolsaAnexo` | SIM |
| `app/services/beneficiarios_service.py` | 21 | `from` | `app.models` | `BolsaMobilidade` | SIM |
| `app/services/beneficiarios_service.py` | 21 | `from` | `app.models` | `Pedido` | SIM |
| `app/services/beneficiarios_service.py` | 21 | `from` | `app.models` | `Projeto` | SIM |
| `app/services/beneficiarios_service.py` | 29 | `from` | `app.schemas.membros` | `extrair_lattes_id` | SIM |
| `app/services/beneficiarios_service.py` | 29 | `from` | `app.schemas.membros` | `extrair_orcid_id` | SIM |
| `app/services/beneficiarios_service.py` | 29 | `from` | `app.schemas.membros` | `validar_cpf` | SIM |
| `app/services/beneficiarios_service.py` | 30 | `from` | `app.services` | `membros_repo` | SIM |
| `app/services/beneficiarios_service.py` | 590 | `from` | `app.services.redes_service` | `exigir_pode_gerir_rede` | SIM |
| `app/services/beneficiarios_service.py` | 627 | `from` | `app.services.email_service` | `send_email` | SIM |
| `app/services/beneficiarios_service.py` | 628 | `from` | `app.services.email_templates` | `build_lembrete_meus_dados` | SIM |
| `app/services/beneficiarios_service.py` | 629 | `from` | `app.services.notificacao_service` | `get_rede_info` | SIM |
| `app/services/casa_service.py` | 15 | `from` | `app.models` | `AcolhimentoIah` | SIM |
| `app/services/casa_service.py` | 15 | `from` | `app.models` | `BolsaMobilidade` | SIM |
| `app/services/casa_service.py` | 15 | `from` | `app.models` | `EventoIaH` | SIM |
| `app/services/casa_service.py` | 15 | `from` | `app.models` | `PresencaEstrangeiro` | SIM |
| `app/services/casa_service.py` | 21 | `from` | `app.schemas.casa` | `AcolhimentoIahCreate` | SIM |
| `app/services/casa_service.py` | 21 | `from` | `app.schemas.casa` | `AcolhimentoIahUpdate` | SIM |
| `app/services/casa_service.py` | 21 | `from` | `app.schemas.casa` | `CAMPOS_EXTRAS_ACOLHIMENTO` | SIM |
| `app/services/casa_service.py` | 21 | `from` | `app.schemas.casa` | `ContagemEstrangeirosResponse` | SIM |
| `app/services/casa_service.py` | 21 | `from` | `app.schemas.casa` | `EstatisticasEventosIaHResponse` | SIM |
| `app/services/casa_service.py` | 21 | `from` | `app.schemas.casa` | `EventoIaHCreate` | SIM |
| `app/services/casa_service.py` | 21 | `from` | `app.schemas.casa` | `EventoIaHResponse` | SIM |
| `app/services/casa_service.py` | 21 | `from` | `app.schemas.casa` | `EventoIaHUpdate` | SIM |
| `app/services/casa_service.py` | 21 | `from` | `app.schemas.casa` | `PresencaEstrangeiroCreate` | SIM |
| `app/services/casa_service.py` | 21 | `from` | `app.schemas.casa` | `PresencaEstrangeiroResponse` | SIM |
| `app/services/casa_service.py` | 21 | `from` | `app.schemas.casa` | `PresencaEstrangeiroUpdate` | SIM |
| `app/services/casa_service.py` | 34 | `from` | `app.services.filtros_service` | `aplicar_filtros_cruzados` | SIM |
| `app/services/configuracao_service.py` | 10 | `from` | `app.models` | `PainelConfig` | SIM |
| `app/services/configuracao_service.py` | 11 | `from` | `app.schemas.configuracao` | `PainelConfigUpdate` | SIM |
| `app/services/configuracao_service.py` | 47 | `from` | `app.services` | `governanca_service` | SIM |
| `app/services/cooperacao_service.py` | 23 | `from` | `app.core.geografia` | `derivar_continente_por_pais` | SIM |
| `app/services/cooperacao_service.py` | 23 | `from` | `app.core.geografia` | `is_pais_brics` | SIM |
| `app/services/cooperacao_service.py` | 24 | `from` | `app.models` | `AcordoCooperacao` | SIM |
| `app/services/cooperacao_service.py` | 24 | `from` | `app.models` | `BancaInternacional` | SIM |
| `app/services/cooperacao_service.py` | 24 | `from` | `app.models` | `CotutelaDuplaTitulacao` | SIM |
| `app/services/cooperacao_service.py` | 24 | `from` | `app.models` | `DiagnosticoIes` | SIM |
| `app/services/cooperacao_service.py` | 24 | `from` | `app.models` | `ProjetoCooperacaoAcademica` | SIM |
| `app/services/cooperacao_service.py` | 24 | `from` | `app.models` | `RedeInternacional` | SIM |
| `app/services/cooperacao_service.py` | 24 | `from` | `app.models` | `VisibilidadeInternacional` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `AcordoCooperacaoCreate` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `AcordoCooperacaoUpdate` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `BancaInternacionalCreate` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `BancaInternacionalUpdate` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `CotutelaDuplaTitulacaoCreate` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `CotutelaDuplaTitulacaoUpdate` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `EstatisticasAcordosResponse` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `EstatisticasProjetosCooperacaoResponse` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `EstatisticasRedesInternacionaisResponse` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `EstatisticasVisibilidadeInternacionalResponse` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `ProjetoCooperacaoAcademicaCreate` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `ProjetoCooperacaoAcademicaResponse` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `ProjetoCooperacaoAcademicaUpdate` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `RedeInternacionalCreate` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `RedeInternacionalUpdate` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `ResumoCotutelaPpgItem` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `ResumoCotutelasResponse` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `VisibilidadeInternacionalCreate` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `VisibilidadeInternacionalUpdate` | SIM |
| `app/services/cooperacao_service.py` | 33 | `from` | `app.schemas.cooperacao` | `_derivar_regiao_e_brics_por_pais` | SIM |
| `app/services/cooperacao_service.py` | 55 | `from` | `app.services.filtros_service` | `aplicar_filtros_cruzados` | SIM |
| `app/services/curriculo_service.py` | 15 | `from` | `app.models` | `DisciplinaIoc` | SIM |
| `app/services/curriculo_service.py` | 15 | `from` | `app.models` | `IniciativaIoc` | SIM |
| `app/services/curriculo_service.py` | 16 | `from` | `app.schemas.curriculo` | `DisciplinaIocCreate` | SIM |
| `app/services/curriculo_service.py` | 16 | `from` | `app.schemas.curriculo` | `DisciplinaIocUpdate` | SIM |
| `app/services/curriculo_service.py` | 16 | `from` | `app.schemas.curriculo` | `EstatisticasIniciativasResponse` | SIM |
| `app/services/curriculo_service.py` | 16 | `from` | `app.schemas.curriculo` | `IniciativaIocCreate` | SIM |
| `app/services/curriculo_service.py` | 16 | `from` | `app.schemas.curriculo` | `IniciativaIocResponse` | SIM |
| `app/services/curriculo_service.py` | 16 | `from` | `app.schemas.curriculo` | `IniciativaIocUpdate` | SIM |
| `app/services/curriculo_service.py` | 16 | `from` | `app.schemas.curriculo` | `MediaMatriculadosResponse` | SIM |
| `app/services/curriculo_service.py` | 16 | `from` | `app.schemas.curriculo` | `PeriodoMatriculadosDetalhe` | SIM |
| `app/services/curriculo_service.py` | 26 | `from` | `app.services.filtros_service` | `aplicar_filtros_cruzados` | SIM |
| `app/services/diagnostico_service.py` | 15 | `from` | `app.models` | `DiagnosticoBlocoStatus` | SIM |
| `app/services/diagnostico_service.py` | 15 | `from` | `app.models` | `DiagnosticoIes` | SIM |
| `app/services/diagnostico_service.py` | 15 | `from` | `app.models` | `DiagnosticoSwot` | SIM |
| `app/services/diagnostico_service.py` | 15 | `from` | `app.models` | `GovernancaIes` | SIM |
| `app/services/diagnostico_service.py` | 15 | `from` | `app.models` | `TemaPpg` | SIM |
| `app/services/diagnostico_service.py` | 22 | `from` | `app.schemas.diagnostico` | `BlocoDiagnosticoStatusItem` | SIM |
| `app/services/diagnostico_service.py` | 22 | `from` | `app.schemas.diagnostico` | `DiagnosticoIesCreate` | SIM |
| `app/services/diagnostico_service.py` | 22 | `from` | `app.schemas.diagnostico` | `DiagnosticoIesUpdate` | SIM |
| `app/services/diagnostico_service.py` | 22 | `from` | `app.schemas.diagnostico` | `GovernancaIesCreate` | SIM |
| `app/services/diagnostico_service.py` | 22 | `from` | `app.schemas.diagnostico` | `GovernancaIesUpdate` | SIM |
| `app/services/diagnostico_service.py` | 22 | `from` | `app.schemas.diagnostico` | `ProgressoDiagnosticoResponse` | SIM |
| `app/services/diagnostico_service.py` | 22 | `from` | `app.schemas.diagnostico` | `SemearGovernancaPayload` | SIM |
| `app/services/diagnostico_service.py` | 22 | `from` | `app.schemas.diagnostico` | `ValidacaoComposicaoRedeResponse` | SIM |
| `app/services/diagnostico_service.py` | 22 | `from` | `app.schemas.diagnostico` | `ValidacaoNotasPpgResponse` | SIM |
| `app/services/diagnostico_service.py` | 22 | `from` | `app.schemas.diagnostico` | `_REGIOES_PRIORITARIAS` | SIM |
| `app/services/diagnostico_service.py` | 22 | `from` | `app.schemas.diagnostico` | `_resolver_regiao_por_uf` | SIM |
| `app/services/diagnostico_service.py` | 35 | `from` | `app.services.redes_service` | `exigir_pode_gerir_rede` | SIM |
| `app/services/diagnostico_service.py` | 216 | `from` | `app.services.filtros_service` | `aplicar_filtros_cruzados` | SIM |
| `app/services/email_service.py` | 17 | `from` | `app.core.config` | `settings` | SIM |
| `app/services/email_service.py` | 177 | `from` | `app.services.email_templates` | `renderizar_alerta_prazo_capes` | SIM |
| `app/services/email_templates.py` | 17 | `from` | `app.core.config` | `settings` | SIM |
| `app/services/filtros_service.py` | 12 | `from` | `app.models.rede` | `Tema` | SIM |
| `app/services/filtros_service.py` | 12 | `from` | `app.models.rede` | `TemaPpg` | SIM |
| `app/services/governanca_service.py` | 16 | `from` | `app.models` | `AcaoComunicacao` | SIM |
| `app/services/governanca_service.py` | 16 | `from` | `app.models` | `ComiteRede` | SIM |
| `app/services/governanca_service.py` | 16 | `from` | `app.models` | `CompartilhamentoInfraestrutura` | SIM |
| `app/services/governanca_service.py` | 16 | `from` | `app.models` | `DiagnosticoIes` | SIM |
| `app/services/governanca_service.py` | 16 | `from` | `app.models` | `MarcoGovernanca` | SIM |
| `app/services/governanca_service.py` | 16 | `from` | `app.models` | `MembroComite` | SIM |
| `app/services/governanca_service.py` | 16 | `from` | `app.models` | `PainelConfig` | SIM |
| `app/services/governanca_service.py` | 16 | `from` | `app.models` | `PlanoGovernanca` | SIM |
| `app/services/governanca_service.py` | 26 | `from` | `app.schemas.governanca` | `AcaoComunicacaoCreate` | SIM |
| `app/services/governanca_service.py` | 26 | `from` | `app.schemas.governanca` | `AcaoComunicacaoUpdate` | SIM |
| `app/services/governanca_service.py` | 26 | `from` | `app.schemas.governanca` | `ComiteCreate` | SIM |
| `app/services/governanca_service.py` | 26 | `from` | `app.schemas.governanca` | `CompartilhamentoInfraestruturaCreate` | SIM |
| `app/services/governanca_service.py` | 26 | `from` | `app.schemas.governanca` | `CompartilhamentoInfraestruturaUpdate` | SIM |
| `app/services/governanca_service.py` | 26 | `from` | `app.schemas.governanca` | `EstatisticasCompartilhamentoResponse` | SIM |
| `app/services/governanca_service.py` | 26 | `from` | `app.schemas.governanca` | `MarcoGovernancaCreate` | SIM |
| `app/services/governanca_service.py` | 26 | `from` | `app.schemas.governanca` | `MarcoGovernancaResponse` | SIM |
| `app/services/governanca_service.py` | 26 | `from` | `app.schemas.governanca` | `MarcoGovernancaUpdate` | SIM |
| `app/services/governanca_service.py` | 26 | `from` | `app.schemas.governanca` | `MembroComiteCreate` | SIM |
| `app/services/governanca_service.py` | 26 | `from` | `app.schemas.governanca` | `ParidadeComiteGestorResponse` | SIM |
| `app/services/governanca_service.py` | 26 | `from` | `app.schemas.governanca` | `ParidadeIesComiteItem` | SIM |
| `app/services/governanca_service.py` | 26 | `from` | `app.schemas.governanca` | `PlanoGovernancaUpdate` | SIM |
| `app/services/governanca_service.py` | 26 | `from` | `app.schemas.governanca` | `TipoMarcoEnum` | SIM |
| `app/services/governanca_service.py` | 42 | `from` | `app.services.filtros_service` | `aplicar_filtros_cruzados` | SIM |
| `app/services/governanca_service.py` | 117 | `from` | `app.services` | `membros_repo` | SIM |
| `app/services/hooks/__init__.py` | 6 | `from` | `app.services.hooks.hooks_init` | `registrar_hooks` | SIM |
| `app/services/hooks/beneficiario_hooks.py` | 15 | `from` | `app.services.openalex_sync` | `agendar_sync_beneficiario_openalex` | SIM |
| `app/services/hooks/beneficiario_hooks.py` | 58 | `from` | `app.models.onda0_entidades` | `BeneficiarioRede` | SIM |
| `app/services/hooks/chamado_hooks.py` | 14 | `from` | `app.services.email_templates` | `paragrafo` | SIM |
| `app/services/hooks/chamado_hooks.py` | 14 | `from` | `app.services.email_templates` | `tabela` | SIM |
| `app/services/hooks/chamado_hooks.py` | 14 | `from` | `app.services.email_templates` | `url_modulo` | SIM |
| `app/services/hooks/chamado_hooks.py` | 19 | `from` | `app.services.notificacao_service` | `AlvoNotificacao` | SIM |
| `app/services/hooks/chamado_hooks.py` | 19 | `from` | `app.services.notificacao_service` | `Mensagem` | SIM |
| `app/services/hooks/chamado_hooks.py` | 19 | `from` | `app.services.notificacao_service` | `notificar` | SIM |
| `app/services/hooks/chamado_hooks.py` | 60 | `from` | `app.services.email_templates` | `destaque` | SIM |
| `app/services/hooks/chamado_hooks.py` | 87 | `from` | `app.models.plataforma` | `Chamado` | SIM |
| `app/services/hooks/despesa_hooks.py` | 55 | `from` | `app.services.orcamento_service` | `listar_despesas` | SIM |
| `app/services/hooks/hooks_init.py` | 11 | `from` | `app.core.events` | `on` | SIM |
| `app/services/hooks/hooks_init.py` | 12 | `from` | `app.services.hooks.beneficiario_hooks` | `on_beneficiario_write` | SIM |
| `app/services/hooks/hooks_init.py` | 13 | `from` | `app.services.hooks.chamado_hooks` | `on_chamado_resolvido` | SIM |
| `app/services/hooks/hooks_init.py` | 14 | `from` | `app.services.hooks.despesa_hooks` | `on_despesa_escrita` | SIM |
| `app/services/hooks/hooks_init.py` | 15 | `from` | `app.services.hooks.membro_hooks` | `avisar_cg_coord_tema_membro` | SIM |
| `app/services/hooks/hooks_init.py` | 15 | `from` | `app.services.hooks.membro_hooks` | `notificar_cg` | SIM |
| `app/services/hooks/hooks_init.py` | 19 | `from` | `app.services.hooks.pedido_hooks` | `fluxo_do_pedido` | SIM |
| `app/services/hooks/hooks_init.py` | 19 | `from` | `app.services.hooks.pedido_hooks` | `notificar_pedido` | SIM |
| `app/services/hooks/hooks_init.py` | 20 | `from` | `app.services.hooks.ppg_hooks` | `on_link_ppg_cadastrado` | SIM |
| `app/services/hooks/hooks_init.py` | 21 | `from` | `app.services.hooks.producao_hooks` | `on_producao_write` | SIM |
| `app/services/hooks/membro_hooks.py` | 14 | `from` | `app.services.email_templates` | `esc` | SIM |
| `app/services/hooks/membro_hooks.py` | 14 | `from` | `app.services.email_templates` | `paragrafo` | SIM |
| `app/services/hooks/membro_hooks.py` | 14 | `from` | `app.services.email_templates` | `paragrafo_html` | SIM |
| `app/services/hooks/membro_hooks.py` | 14 | `from` | `app.services.email_templates` | `tabela` | SIM |
| `app/services/hooks/membro_hooks.py` | 14 | `from` | `app.services.email_templates` | `url_modulo` | SIM |
| `app/services/hooks/membro_hooks.py` | 21 | `from` | `app.services.notificacao_service` | `AlvoNotificacao` | SIM |
| `app/services/hooks/membro_hooks.py` | 21 | `from` | `app.services.notificacao_service` | `Mensagem` | SIM |
| `app/services/hooks/membro_hooks.py` | 21 | `from` | `app.services.notificacao_service` | `get_rede_info` | SIM |
| `app/services/hooks/membro_hooks.py` | 21 | `from` | `app.services.notificacao_service` | `notificar` | SIM |
| `app/services/hooks/membro_hooks.py` | 56 | `from` | `app.services.email_templates` | `grade` | SIM |
| `app/services/hooks/pedido_hooks.py` | 15 | `from` | `app.services` | `pedidos_repo` | SIM |
| `app/services/hooks/pedido_hooks.py` | 16 | `from` | `app.services.email_templates` | `destaque` | SIM |
| `app/services/hooks/pedido_hooks.py` | 16 | `from` | `app.services.email_templates` | `esc` | SIM |
| `app/services/hooks/pedido_hooks.py` | 16 | `from` | `app.services.email_templates` | `fmt_data` | SIM |
| `app/services/hooks/pedido_hooks.py` | 16 | `from` | `app.services.email_templates` | `fmt_valor` | SIM |
| `app/services/hooks/pedido_hooks.py` | 16 | `from` | `app.services.email_templates` | `paragrafo` | SIM |
| `app/services/hooks/pedido_hooks.py` | 16 | `from` | `app.services.email_templates` | `paragrafo_html` | SIM |
| `app/services/hooks/pedido_hooks.py` | 16 | `from` | `app.services.email_templates` | `tabela` | SIM |
| `app/services/hooks/pedido_hooks.py` | 16 | `from` | `app.services.email_templates` | `url_modulo` | SIM |
| `app/services/hooks/pedido_hooks.py` | 26 | `from` | `app.services.notificacao_service` | `AlvoNotificacao` | SIM |
| `app/services/hooks/pedido_hooks.py` | 26 | `from` | `app.services.notificacao_service` | `Mensagem` | SIM |
| `app/services/hooks/pedido_hooks.py` | 26 | `from` | `app.services.notificacao_service` | `get_rede_info` | SIM |
| `app/services/hooks/pedido_hooks.py` | 26 | `from` | `app.services.notificacao_service` | `notificar` | SIM |
| `app/services/hooks/pedido_hooks.py` | 126 | `from` | `app.core.events` | `dispatch` | SIM |
| `app/services/hooks/pedido_hooks.py` | 127 | `from` | `app.services.beneficiarios_service` | `localizar_ou_criar_beneficiario` | SIM |
| `app/services/hooks/pedido_hooks.py` | 127 | `from` | `app.services.beneficiarios_service` | `mascarar_cpf_se_numerico` | SIM |
| `app/services/hooks/pedido_hooks.py` | 177 | `from` | `app.services.beneficiarios_service` | `garantir_acesso_beneficiario_rede` | SIM |
| `app/services/hooks/pedido_hooks.py` | 210 | `from` | `app.services.orcamento_service` | `_buscar_despesa` | SIM |
| `app/services/hooks/pedido_hooks.py` | 210 | `from` | `app.services.orcamento_service` | `_salvar_despesa` | SIM |
| `app/services/hooks/pedido_hooks.py` | 549 | `from` | `app.models.acesso` | `Notificacao` | SIM |
| `app/services/hooks/pedido_hooks.py` | 550 | `from` | `app.services.email_service` | `send_email` | SIM |
| `app/services/hooks/pedido_hooks.py` | 551 | `from` | `app.services.email_templates` | `build_indicacao_custeio` | SIM |
| `app/services/hooks/ppg_hooks.py` | 58 | `from` | `app.models.plataforma` | `FilaReceitaPpg` | SIM |
| `app/services/hooks/producao_hooks.py` | 104 | `from` | `app.tasks.lib.adaptadores` | `gravar_producao` | SIM |
| `app/services/impacto_service.py` | 19 | `from` | `app.models` | `DiagnosticoIes` | SIM |
| `app/services/impacto_service.py` | 19 | `from` | `app.models` | `ParceiroNaoAcademico` | SIM |
| `app/services/impacto_service.py` | 19 | `from` | `app.models` | `ProducaoImpactoSociedade` | SIM |
| `app/services/impacto_service.py` | 24 | `from` | `app.schemas.impacto` | `ConsolidadoImpactoResponse` | SIM |
| `app/services/impacto_service.py` | 24 | `from` | `app.schemas.impacto` | `IesImpactoItem` | SIM |
| `app/services/impacto_service.py` | 24 | `from` | `app.schemas.impacto` | `ParceiroNaoAcademicoCreate` | SIM |
| `app/services/impacto_service.py` | 24 | `from` | `app.schemas.impacto` | `ParceiroNaoAcademicoUpdate` | SIM |
| `app/services/impacto_service.py` | 24 | `from` | `app.schemas.impacto` | `ProducaoImpactoSociedadeCreate` | SIM |
| `app/services/impacto_service.py` | 24 | `from` | `app.schemas.impacto` | `ProducaoImpactoSociedadeUpdate` | SIM |
| `app/services/impacto_service.py` | 32 | `from` | `app.services.filtros_service` | `aplicar_filtros_cruzados` | SIM |
| `app/services/indicadores_service.py` | 14 | `from` | `app.models` | `BolsaMobilidade` | SIM |
| `app/services/indicadores_service.py` | 14 | `from` | `app.models` | `DiagnosticoIes` | SIM |
| `app/services/indicadores_service.py` | 14 | `from` | `app.models` | `DimensaoBaselineItem` | SIM |
| `app/services/indicadores_service.py` | 14 | `from` | `app.models` | `DimensaoIndicador` | SIM |
| `app/services/indicadores_service.py` | 14 | `from` | `app.models` | `MissaoTrabalho` | SIM |
| `app/services/indicadores_service.py` | 14 | `from` | `app.models` | `PlanoAcao` | SIM |
| `app/services/indicadores_service.py` | 14 | `from` | `app.models` | `Tema` | SIM |
| `app/services/indicadores_service.py` | 23 | `from` | `app.schemas.indicadores` | `AgregadoOdsPoliticaItem` | SIM |
| `app/services/indicadores_service.py` | 23 | `from` | `app.schemas.indicadores` | `AgregadoOdsPoliticaResponse` | SIM |
| `app/services/indicadores_service.py` | 23 | `from` | `app.schemas.indicadores` | `CoberturaDistribuicaoEquitativaResponse` | SIM |
| `app/services/indicadores_service.py` | 23 | `from` | `app.schemas.indicadores` | `CumprimentoMetasMarcoResponse` | SIM |
| `app/services/indicadores_service.py` | 23 | `from` | `app.schemas.indicadores` | `DimensaoBaselineCreate` | SIM |
| `app/services/indicadores_service.py` | 23 | `from` | `app.schemas.indicadores` | `DimensaoBaselineUpdate` | SIM |
| `app/services/indicadores_service.py` | 23 | `from` | `app.schemas.indicadores` | `DimensaoIndicadorCreate` | SIM |
| `app/services/indicadores_service.py` | 23 | `from` | `app.schemas.indicadores` | `DimensaoIndicadorUpdate` | SIM |
| `app/services/indicadores_service.py` | 33 | `from` | `app.services.filtros_service` | `aplicar_filtros_cruzados` | SIM |
| `app/services/indicadores_service.py` | 34 | `from` | `app.services.planejamento_service` | `deserializar_campo` | SIM |
| `app/services/indicadores_service.py` | 124 | `from` | `app.services.redes_service` | `exigir_pode_gerir_rede` | SIM |
| `app/services/indicadores_service.py` | 442 | `from` | `app.models` | `AcordoCooperacao` | SIM |
| `app/services/indicadores_service.py` | 442 | `from` | `app.models` | `BolsaMobilidade` | SIM |
| `app/services/indicadores_service.py` | 442 | `from` | `app.models` | `DiagnosticoIes` | SIM |
| `app/services/indicadores_service.py` | 442 | `from` | `app.models` | `ProducaoIntelectual` | SIM |
| `app/services/indicadores_service.py` | 544 | `from` | `app.models` | `Tema` | SIM |
| `app/services/indicadores_service.py` | 577 | `from` | `app.services.filtros_service` | `aplicar_filtros_cruzados` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `AcaoComunicacao` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `AcolhimentoIah` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `AcordoCooperacao` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `BancaInternacional` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `BolsaMobilidade` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `CompartilhamentoInfraestrutura` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `CotutelaDuplaTitulacao` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `DisciplinaIoc` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `EventoIaH` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `GovernancaIes` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `IniciativaIoc` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `MarcoGovernanca` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `MissaoTrabalho` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `ParceiroNaoAcademico` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `PresencaEstrangeiro` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `ProducaoImpactoSociedade` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `ProducaoIntelectual` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `ProjetoCooperacaoAcademica` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `PropriedadeIntelectual` | SIM |
| `app/services/indicadores_service.py` | 597 | `from` | `app.models` | `RedeInternacional` | SIM |
| `app/services/indicadores_service.py` | 778 | `from` | `app.services` | `orcamento_service` | SIM |
| `app/services/membros_repo.py` | 16 | `from` | `app.models.acesso` | `MembroRede` | SIM |
| `app/services/membros_service.py` | 19 | `from` | `app.core.events` | `dispatch` | SIM |
| `app/services/membros_service.py` | 20 | `from` | `app.models` | `ComiteRede` | SIM |
| `app/services/membros_service.py` | 20 | `from` | `app.models` | `MembroComite` | SIM |
| `app/services/membros_service.py` | 20 | `from` | `app.models` | `Notificacao` | SIM |
| `app/services/membros_service.py` | 20 | `from` | `app.models` | `SolicitacaoComiteGestor` | SIM |
| `app/services/membros_service.py` | 21 | `from` | `app.schemas.membros` | `AlterarMembroPayload` | SIM |
| `app/services/membros_service.py` | 21 | `from` | `app.schemas.membros` | `CadastrarMembroPayload` | SIM |
| `app/services/membros_service.py` | 21 | `from` | `app.schemas.membros` | `DesativarMembroPayload` | SIM |
| `app/services/membros_service.py` | 21 | `from` | `app.schemas.membros` | `PAPEIS_VALIDOS` | SIM |
| `app/services/membros_service.py` | 21 | `from` | `app.schemas.membros` | `SolicitarComiteGestorPayload` | SIM |
| `app/services/membros_service.py` | 21 | `from` | `app.schemas.membros` | `extrair_lattes_id` | SIM |
| `app/services/membros_service.py` | 21 | `from` | `app.schemas.membros` | `extrair_orcid_id` | SIM |
| `app/services/membros_service.py` | 30 | `from` | `app.services` | `membros_repo` | SIM |
| `app/services/membros_service.py` | 31 | `from` | `app.services.redes_service` | `exigir_pode_gerir_rede` | SIM |
| `app/services/membros_service.py` | 267 | `from` | `app.core.security` | `gerar_hash_cpf` | SIM |
| `app/services/membros_service.py` | 331 | `from` | `app.services.email_service` | `send_email` | SIM |
| `app/services/membros_service.py` | 332 | `from` | `app.services.email_templates` | `build_convite` | SIM |
| `app/services/membros_service.py` | 400 | `from` | `app.core.security` | `gerar_hash_cpf` | SIM |
| `app/services/membros_service.py` | 508 | `from` | `app.services.email_service` | `send_email` | SIM |
| `app/services/membros_service.py` | 509 | `from` | `app.services.email_templates` | `build_convite` | SIM |
| `app/services/membros_service.py` | 590 | `from` | `app.services.email_service` | `send_email` | SIM |
| `app/services/membros_service.py` | 673 | `from` | `app.core.security` | `gerar_hash_cpf` | SIM |
| `app/services/membros_service.py` | 755 | `from` | `app.models.acesso` | `Pedido` | SIM |
| `app/services/membros_service.py` | 756 | `from` | `app.models.mobilidade` | `BolsaMobilidade` | SIM |
| `app/services/membros_service.py` | 757 | `from` | `app.models.onda0_entidades` | `BeneficiarioRede` | SIM |
| `app/services/membros_service.py` | 819 | `from` | `app.core.security` | `verificar_pertencimento_rede` | SIM |
| `app/services/membros_service.py` | 820 | `from` | `app.services.beneficiarios_service` | `garantir_acesso_beneficiario_rede` | SIM |
| `app/services/membros_service.py` | 887 | `from` | `app.models.arquivo` | `Arquivo` | SIM |
| `app/services/membros_service.py` | 968 | `from` | `app.services.beneficiarios_service` | `calcular_cadastro_completo` | SIM |
| `app/services/membros_service.py` | 968 | `from` | `app.services.beneficiarios_service` | `garantir_acesso_beneficiario_rede` | SIM |
| `app/services/membros_service.py` | 1025 | `from` | `app.core.security` | `gerar_hash_cpf` | SIM |
| `app/services/mobilidade_service.py` | 17 | `from` | `app.core.geografia` | `derivar_continente_por_pais` | SIM |
| `app/services/mobilidade_service.py` | 17 | `from` | `app.core.geografia` | `is_pais_brics` | SIM |
| `app/services/mobilidade_service.py` | 18 | `from` | `app.models` | `BolsaAnexo` | SIM |
| `app/services/mobilidade_service.py` | 18 | `from` | `app.models` | `BolsaMobilidade` | SIM |
| `app/services/mobilidade_service.py` | 18 | `from` | `app.models` | `DiagnosticoMobilidade` | SIM |
| `app/services/mobilidade_service.py` | 18 | `from` | `app.models` | `EditalInterno` | SIM |
| `app/services/mobilidade_service.py` | 18 | `from` | `app.models` | `MissaoTrabalho` | SIM |
| `app/services/mobilidade_service.py` | 25 | `from` | `app.schemas.mobilidade` | `BolsaMobilidadeCreate` | SIM |
| `app/services/mobilidade_service.py` | 25 | `from` | `app.schemas.mobilidade` | `BolsaMobilidadeUpdate` | SIM |
| `app/services/mobilidade_service.py` | 25 | `from` | `app.schemas.mobilidade` | `DiagnosticoMobilidadeCreate` | SIM |
| `app/services/mobilidade_service.py` | 25 | `from` | `app.schemas.mobilidade` | `DiagnosticoMobilidadeUpdate` | SIM |
| `app/services/mobilidade_service.py` | 25 | `from` | `app.schemas.mobilidade` | `EditalInternoCreate` | SIM |
| `app/services/mobilidade_service.py` | 25 | `from` | `app.schemas.mobilidade` | `EditalInternoUpdate` | SIM |
| `app/services/mobilidade_service.py` | 25 | `from` | `app.schemas.mobilidade` | `EstatisticasBolsasResponse` | SIM |
| `app/services/mobilidade_service.py` | 25 | `from` | `app.schemas.mobilidade` | `EstatisticasMissoesResponse` | SIM |
| `app/services/mobilidade_service.py` | 25 | `from` | `app.schemas.mobilidade` | `ItemExecucaoMobilidadeResponse` | SIM |
| `app/services/mobilidade_service.py` | 25 | `from` | `app.schemas.mobilidade` | `MissaoTrabalhoCreate` | SIM |
| `app/services/mobilidade_service.py` | 25 | `from` | `app.schemas.mobilidade` | `MissaoTrabalhoResponse` | SIM |
| `app/services/mobilidade_service.py` | 25 | `from` | `app.schemas.mobilidade` | `MissaoTrabalhoUpdate` | SIM |
| `app/services/mobilidade_service.py` | 25 | `from` | `app.schemas.mobilidade` | `PainelExecucaoMobilidadeResponse` | SIM |
| `app/services/mobilidade_service.py` | 25 | `from` | `app.schemas.mobilidade` | `ResumoDiagnosticoMobilidadeResponse` | SIM |
| `app/services/mobilidade_service.py` | 41 | `from` | `app.schemas.pedidos` | `MODALIDADE_POS_DOC_IN` | SIM |
| `app/services/mobilidade_service.py` | 41 | `from` | `app.schemas.pedidos` | `MODALIDADE_PROF_VISITANTE_IN` | SIM |
| `app/services/mobilidade_service.py` | 41 | `from` | `app.schemas.pedidos` | `extrair_dias_do_payload` | SIM |
| `app/services/mobilidade_service.py` | 41 | `from` | `app.schemas.pedidos` | `extrair_meses_do_payload` | SIM |
| `app/services/mobilidade_service.py` | 41 | `from` | `app.schemas.pedidos` | `identificar_modalidade_bolsa` | SIM |
| `app/services/mobilidade_service.py` | 41 | `from` | `app.schemas.pedidos` | `remover_acentos` | SIM |
| `app/services/mobilidade_service.py` | 49 | `from` | `app.services.beneficiarios_service` | `garantir_acesso_beneficiario_rede as _garantir_acesso_beneficiario_rede` | SIM |
| `app/services/mobilidade_service.py` | 49 | `from` | `app.services.beneficiarios_service` | `localizar_ou_criar_beneficiario` | SIM |
| `app/services/mobilidade_service.py` | 53 | `from` | `app.services.filtros_service` | `_norm` | SIM |
| `app/services/mobilidade_service.py` | 53 | `from` | `app.services.filtros_service` | `aplicar_filtros_cruzados` | SIM |
| `app/services/mobilidade_service.py` | 335 | `from` | `app.services` | `pedidos_repo` | SIM |
| `app/services/mobilidade_service.py` | 561 | `from` | `app.services.email_service` | `send_email` | SIM |
| `app/services/mobilidade_service.py` | 562 | `from` | `app.services.email_templates` | `build_indicacao_bolsa` | SIM |
| `app/services/mobilidade_service.py` | 604 | `from` | `app.models.governanca` | `Comite` | SIM |
| `app/services/mobilidade_service.py` | 604 | `from` | `app.models.governanca` | `MembroComite` | SIM |
| `app/services/mobilidade_service.py` | 605 | `from` | `app.models.onda0_entidades` | `BeneficiarioRede` | SIM |
| `app/services/mobilidade_service.py` | 606 | `from` | `app.models.rede` | `Projeto` | SIM |
| `app/services/mobilidade_service.py` | 821 | `from` | `app.core.geografia` | `derivar_continente_por_pais` | SIM |
| `app/services/mobilidade_service.py` | 821 | `from` | `app.core.geografia` | `is_pais_brics` | SIM |
| `app/services/mobilidade_service.py` | 822 | `from` | `app.schemas.mobilidade` | `validar_regras_duracao_bolsa` | SIM |
| `app/services/mobilidade_service.py` | 831 | `from` | `app.models.onda0_entidades` | `BeneficiarioRede` | SIM |
| `app/services/mobilidade_service.py` | 854 | `from` | `app.models.onda0_entidades` | `TermoOutorga` | SIM |
| `app/services/notificacao_service.py` | 17 | `from` | `app.models.acesso` | `Notificacao` | SIM |
| `app/services/notificacao_service.py` | 18 | `from` | `app.services.email_service` | `send_email` | SIM |
| `app/services/notificacao_service.py` | 19 | `from` | `app.services.email_templates` | `build_html` | SIM |
| `app/services/notificacao_service.py` | 19 | `from` | `app.services.email_templates` | `esc` | SIM |
| `app/services/notificacao_service.py` | 19 | `from` | `app.services.email_templates` | `paragrafo_html` | SIM |
| `app/services/notificacao_service.py` | 78 | `from` | `app.services` | `membros_repo` | SIM |
| `app/services/openalex_sync.py` | 19 | `from` | `app.core.database` | `SessionLocal` | SIM |
| `app/services/openalex_sync.py` | 20 | `from` | `app.models.producao` | `ProducaoIntelectual` | SIM |
| `app/services/orcamento_service.py` | 22 | `from` | `app.models` | `Arquivo` | SIM |
| `app/services/orcamento_service.py` | 22 | `from` | `app.models` | `BolsaCota` | SIM |
| `app/services/orcamento_service.py` | 22 | `from` | `app.models` | `CatalogoContrapartidaObrigatoria` | SIM |
| `app/services/orcamento_service.py` | 22 | `from` | `app.models` | `CatalogoSubrubricaAuxpe` | SIM |
| `app/services/orcamento_service.py` | 22 | `from` | `app.models` | `Contrapartida` | SIM |
| `app/services/orcamento_service.py` | 22 | `from` | `app.models` | `DespesaRede` | SIM |
| `app/services/orcamento_service.py` | 22 | `from` | `app.models` | `Devolucao` | SIM |
| `app/services/orcamento_service.py` | 22 | `from` | `app.models` | `DiagnosticoIes` | SIM |
| `app/services/orcamento_service.py` | 22 | `from` | `app.models` | `Fap` | SIM |
| `app/services/orcamento_service.py` | 22 | `from` | `app.models` | `Orcamento` | SIM |
| `app/services/orcamento_service.py` | 22 | `from` | `app.models` | `OrcamentoEnvelope` | SIM |
| `app/services/orcamento_service.py` | 22 | `from` | `app.models` | `OrcamentoEnvelopeLinha` | SIM |
| `app/services/orcamento_service.py` | 22 | `from` | `app.models` | `Projeto` | SIM |
| `app/services/orcamento_service.py` | 22 | `from` | `app.models` | `RedeParametrosOrcamentarios` | SIM |
| `app/services/orcamento_service.py` | 22 | `from` | `app.models` | `RepasseRecurso` | SIM |
| `app/services/orcamento_service.py` | 22 | `from` | `app.models` | `TemaPpg` | SIM |
| `app/services/orcamento_service.py` | 40 | `from` | `app.schemas.orcamento` | `BolsaCotaCreate` | SIM |
| `app/services/orcamento_service.py` | 40 | `from` | `app.schemas.orcamento` | `BolsaCotaUpdate` | SIM |
| `app/services/orcamento_service.py` | 40 | `from` | `app.schemas.orcamento` | `CatalogoSubrubricaItem` | SIM |
| `app/services/orcamento_service.py` | 40 | `from` | `app.schemas.orcamento` | `CoberturaContrapartidasResponse` | SIM |
| `app/services/orcamento_service.py` | 40 | `from` | `app.schemas.orcamento` | `ContrapartidaCreate` | SIM |
| `app/services/orcamento_service.py` | 40 | `from` | `app.schemas.orcamento` | `FapCreate` | SIM |
| `app/services/orcamento_service.py` | 40 | `from` | `app.schemas.orcamento` | `OrcamentoCreate` | SIM |
| `app/services/orcamento_service.py` | 40 | `from` | `app.schemas.orcamento` | `OrcamentoResumo` | SIM |
| `app/services/orcamento_service.py` | 40 | `from` | `app.schemas.orcamento` | `OrcamentoUpdate` | SIM |
| `app/services/orcamento_service.py` | 40 | `from` | `app.schemas.orcamento` | `ParametrosOrcamentariosPayload` | SIM |
| `app/services/orcamento_service.py` | 40 | `from` | `app.schemas.orcamento` | `TetoOrcamentarioResponse` | SIM |
| `app/services/orcamento_service.py` | 53 | `from` | `app.services.filtros_service` | `aplicar_filtros_cruzados` | SIM |
| `app/services/orcamento_service.py` | 54 | `from` | `app.services.redes_service` | `exigir_pode_gerir_rede` | SIM |
| `app/services/orcamento_service.py` | 1125 | `from` | `app.models.governanca` | `MarcoGovernanca` | SIM |
| `app/services/orcamento_service.py` | 1642 | `from` | `app.core.events` | `dispatch` | SIM |
| `app/services/orcamento_service.py` | 1828 | `from` | `app.core.events` | `dispatch` | SIM |
| `app/services/pedidos_repo.py` | 15 | `from` | `app.models.acesso` | `Pedido` | SIM |
| `app/services/pedidos_repo.py` | 26 | `from` | `app.routers.colecoes_relacionais` | `_serializar_linha` | SIM |
| `app/services/pedidos_repo.py` | 44 | `from` | `app.routers.colecoes_relacionais` | `_aplicar_payload` | SIM |
| `app/services/planejamento_service.py` | 17 | `from` | `app.models` | `DiagnosticoIes` | SIM |
| `app/services/planejamento_service.py` | 17 | `from` | `app.models` | `DimensaoIndicador` | SIM |
| `app/services/planejamento_service.py` | 17 | `from` | `app.models` | `Orcamento` | SIM |
| `app/services/planejamento_service.py` | 17 | `from` | `app.models` | `PlanoAcao` | SIM |
| `app/services/planejamento_service.py` | 17 | `from` | `app.models` | `PlanoAcaoPei` | SIM |
| `app/services/planejamento_service.py` | 17 | `from` | `app.models` | `Projeto` | SIM |
| `app/services/planejamento_service.py` | 17 | `from` | `app.models` | `Tema` | SIM |
| `app/services/planejamento_service.py` | 17 | `from` | `app.models` | `TemaPpg` | SIM |
| `app/services/planejamento_service.py` | 27 | `from` | `app.schemas.planejamento` | `PlanoAcaoCreate` | SIM |
| `app/services/planejamento_service.py` | 27 | `from` | `app.schemas.planejamento` | `PlanoAcaoPeiCreate` | SIM |
| `app/services/planejamento_service.py` | 27 | `from` | `app.schemas.planejamento` | `PlanoAcaoUpdate` | SIM |
| `app/services/planejamento_service.py` | 27 | `from` | `app.schemas.planejamento` | `PorteAgregadoResponse` | SIM |
| `app/services/planejamento_service.py` | 27 | `from` | `app.schemas.planejamento` | `ProjetoCreate` | SIM |
| `app/services/planejamento_service.py` | 27 | `from` | `app.schemas.planejamento` | `ProjetoUpdate` | SIM |
| `app/services/planejamento_service.py` | 27 | `from` | `app.schemas.planejamento` | `TemaCreate` | SIM |
| `app/services/planejamento_service.py` | 27 | `from` | `app.schemas.planejamento` | `TemaPpgCreate` | SIM |
| `app/services/planejamento_service.py` | 27 | `from` | `app.schemas.planejamento` | `TemaUpdate` | SIM |
| `app/services/planejamento_service.py` | 38 | `from` | `app.services.filtros_service` | `aplicar_filtros_cruzados` | SIM |
| `app/services/planejamento_service.py` | 247 | `from` | `app.models` | `Usuario` | SIM |
| `app/services/producoes_service.py` | 18 | `from` | `app.models` | `ProducaoIntelectual` | SIM |
| `app/services/producoes_service.py` | 18 | `from` | `app.models` | `PropriedadeIntelectual` | SIM |
| `app/services/producoes_service.py` | 19 | `from` | `app.schemas.producoes` | `EstatisticasProducoesResponse` | SIM |
| `app/services/producoes_service.py` | 19 | `from` | `app.schemas.producoes` | `ProducaoIntelectualCreate` | SIM |
| `app/services/producoes_service.py` | 19 | `from` | `app.schemas.producoes` | `ProducaoIntelectualUpdate` | SIM |
| `app/services/producoes_service.py` | 19 | `from` | `app.schemas.producoes` | `PropriedadeIntelectualCreate` | SIM |
| `app/services/producoes_service.py` | 19 | `from` | `app.schemas.producoes` | `PropriedadeIntelectualUpdate` | SIM |
| `app/services/producoes_service.py` | 19 | `from` | `app.schemas.producoes` | `_validar_tipo_subtipo_producao` | SIM |
| `app/services/producoes_service.py` | 27 | `from` | `app.services.filtros_service` | `_norm` | SIM |
| `app/services/producoes_service.py` | 27 | `from` | `app.services.filtros_service` | `aplicar_filtros_cruzados` | SIM |
| `app/services/producoes_service.py` | 128 | `from` | `app.models.rede` | `DiagnosticoIes` | SIM |
| `app/services/producoes_service.py` | 232 | `from` | `app.models.rede` | `DiagnosticoIes` | SIM |
| `app/services/producoes_service.py` | 233 | `from` | `app.schemas.producoes` | `validar_cotas_producao_anexo_ii` | SIM |
| `app/services/redes_service.py` | 17 | `from` | `app.schemas.redes` | `CriarRedePayload` | SIM |
| `app/services/redes_service.py` | 17 | `from` | `app.schemas.redes` | `DefinirVigenciaPayload` | SIM |
| `app/services/redes_service.py` | 66 | `from` | `app.core.security` | `usuario_eh_plataforma` | SIM |
| `app/services/redes_service.py` | 77 | `from` | `app.core.security` | `resolver_contexto_acesso` | SIM |
| `app/services/redes_service.py` | 77 | `from` | `app.core.security` | `usuario_eh_plataforma` | SIM |
| `app/services/redes_service.py` | 180 | `from` | `app.services` | `membros_repo` | SIM |
| `app/services/redes_service.py` | 186 | `from` | `app.core.events` | `dispatch` | SIM |
| `app/services/redes_service.py` | 193 | `from` | `app.services.email_service` | `send_email` | SIM |
| `app/services/redes_service.py` | 194 | `from` | `app.services.email_templates` | `build_convite` | SIM |
| `app/services/redes_service.py` | 265 | `from` | `app.services` | `membros_repo` | SIM |
| `app/services/relatorios_service.py` | 27 | `from` | `app.models` | `MarcoGovernanca` | SIM |
| `app/services/relatorios_service.py` | 27 | `from` | `app.models` | `PainelConfig` | SIM |
| `app/services/relatorios_service.py` | 27 | `from` | `app.models` | `RelatorioPrestacaoContas` | SIM |
| `app/services/relatorios_service.py` | 32 | `from` | `app.schemas.relatorios` | `ItemStatusRelatorio` | SIM |
| `app/services/relatorios_service.py` | 32 | `from` | `app.schemas.relatorios` | `RelatorioDetalheResponse` | SIM |
| `app/services/relatorios_service.py` | 32 | `from` | `app.schemas.relatorios` | `SalvarRelatorioPayload` | SIM |
| `app/services/relatorios_service.py` | 32 | `from` | `app.schemas.relatorios` | `StatusRelatorioEnum` | SIM |
| `app/services/relatorios_service.py` | 32 | `from` | `app.schemas.relatorios` | `StatusRelatoriosResponse` | SIM |
| `app/services/relatorios_service.py` | 32 | `from` | `app.schemas.relatorios` | `TipoRelatorioPrestacaoEnum` | SIM |
| `app/services/relatorios_service.py` | 40 | `from` | `app.services.governanca_service` | `adicionar_meses` | SIM |
| `app/services/relatorios_service.py` | 40 | `from` | `app.services.governanca_service` | `parse_data_config` | SIM |
| `app/services/relatorios_service.py` | 41 | `from` | `app.services.redes_service` | `exigir_pode_gerir_rede` | SIM |
| `app/services/relatorios_service.py` | 95 | `from` | `app.services` | `membros_repo` | SIM |
| `app/services/relatorios_service.py` | 161 | `from` | `app.services` | `governanca_service` | SIM |
| `app/services/relatorios_service.py` | 234 | `from` | `app.schemas.relatorios` | `EnvioRelatorioPayload` | SIM |
| `app/services/storage_service.py` | 23 | `from` | `app.core.config` | `settings` | SIM |
| `app/services/storage_service.py` | 24 | `from` | `app.core.security` | `usuario_eh_plataforma` | SIM |
| `app/services/storage_service.py` | 24 | `from` | `app.core.security` | `verificar_pertencimento_rede` | SIM |
| `app/services/storage_service.py` | 25 | `from` | `app.models.arquivo` | `Arquivo` | SIM |
| `app/services/storage_service.py` | 26 | `from` | `app.models.base` | `Base` | SIM |
| `app/services/storage_service.py` | 26 | `from` | `app.models.base` | `agora_utc` | SIM |
| `app/services/storage_service.py` | 146 | `from` | `app.models` | `PainelConfig` | SIM |
| `app/tasks/__init__.py` | 6 | `from` | `app.tasks.monitoring` | `monitoramento_prazos` | SIM |
| `app/tasks/__init__.py` | 7 | `from` | `app.tasks.monitoring.monitoramento_prazos` | `JANELAS_DIAS_ALERTA` | SIM |
| `app/tasks/__init__.py` | 7 | `from` | `app.tasks.monitoring.monitoramento_prazos` | `executar_monitoramento_diario` | SIM |
| `app/tasks/__init__.py` | 7 | `from` | `app.tasks.monitoring.monitoramento_prazos` | `verificar_prazos_relatorios` | SIM |
| `app/tasks/__init__.py` | 12 | `from` | `app.tasks.scheduler` | `executar_ciclo_coletores` | SIM |
| `app/tasks/__init__.py` | 12 | `from` | `app.tasks.scheduler` | `iniciar_scheduler` | SIM |
| `app/tasks/__init__.py` | 12 | `from` | `app.tasks.scheduler` | `parar_scheduler` | SIM |
| `app/tasks/coletores/__init__.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/tasks/coletores/beneficiarios_orcid.py` | 12 | `from` | `app.tasks.lib.coletor` | `Coletor` | SIM |
| `app/tasks/coletores/beneficiarios_orcid.py` | 12 | `from` | `app.tasks.lib.coletor` | `http_json` | SIM |
| `app/tasks/coletores/cambio_ptax.py` | 16 | `from` | `app.tasks.lib.coletor` | `Coletor` | SIM |
| `app/tasks/coletores/cambio_ptax.py` | 16 | `from` | `app.tasks.lib.coletor` | `http_json` | SIM |
| `app/tasks/coletores/comunicacao_link.py` | 14 | `from` | `app.tasks.lib.coletor` | `Coletor` | SIM |
| `app/tasks/coletores/comunicacao_link.py` | 14 | `from` | `app.tasks.lib.coletor` | `sessao` | SIM |
| `app/tasks/coletores/cooperacao_dou.py` | 30 | `from` | `app.core.database` | `SessionLocal` | SIM |
| `app/tasks/coletores/cooperacao_dou.py` | 31 | `from` | `app.core.geografia` | `derivar_continente_por_pais` | SIM |
| `app/tasks/coletores/cooperacao_dou.py` | 31 | `from` | `app.core.geografia` | `is_pais_brics` | SIM |
| `app/tasks/coletores/cooperacao_dou.py` | 32 | `from` | `app.models.cooperacao` | `AcordoCooperacao` | SIM |
| `app/tasks/coletores/cooperacao_dou.py` | 33 | `from` | `app.models.rede` | `DiagnosticoIes` | SIM |
| `app/tasks/coletores/cooperacao_dou.py` | 34 | `from` | `app.tasks.lib.coletor` | `http_json` | SIM |
| `app/tasks/coletores/cooperacao_dou.py` | 34 | `from` | `app.tasks.lib.coletor` | `sem_acento` | SIM |
| `app/tasks/coletores/dimensoes_calcular.py` | 49 | `from` | `app.tasks.lib` | `contexto_db` | SIM |
| `app/tasks/coletores/dimensoes_calcular.py` | 50 | `from` | `app.tasks.lib.coletor` | `Coletor` | SIM |
| `app/tasks/coletores/instituicoes_ror.py` | 11 | `from` | `app.tasks.lib.coletor` | `Coletor` | SIM |
| `app/tasks/coletores/instituicoes_ror.py` | 11 | `from` | `app.tasks.lib.coletor` | `http_json` | SIM |
| `app/tasks/coletores/ppgs_sucupira.py` | 14 | `from` | `app.tasks.lib.coletor` | `Coletor` | SIM |
| `app/tasks/coletores/ppgs_sucupira.py` | 14 | `from` | `app.tasks.lib.coletor` | `sem_acento` | SIM |
| `app/tasks/coletores/ppgs_sucupira.py` | 14 | `from` | `app.tasks.lib.coletor` | `sessao` | SIM |
| `app/tasks/coletores/ppgs_traducao.py` | 14 | `from` | `app.tasks.lib` | `receitas` | SIM |
| `app/tasks/coletores/ppgs_traducao.py` | 14 | `from` | `app.tasks.lib` | `web` | SIM |
| `app/tasks/coletores/ppgs_traducao.py` | 15 | `from` | `app.tasks.lib.coletor` | `Coletor` | SIM |
| `app/tasks/coletores/ppgs_urls.py` | 18 | `from` | `app.tasks.lib` | `contexto_db` | SIM |
| `app/tasks/coletores/ppgs_urls.py` | 18 | `from` | `app.tasks.lib` | `receitas` | SIM |
| `app/tasks/coletores/ppgs_urls.py` | 18 | `from` | `app.tasks.lib` | `web` | SIM |
| `app/tasks/coletores/ppgs_urls.py` | 19 | `from` | `app.tasks.lib.coletor` | `Coletor` | SIM |
| `app/tasks/coletores/producao_acesso_aberto.py` | 11 | `from` | `app.tasks.lib.coletor` | `CONTATO` | SIM |
| `app/tasks/coletores/producao_acesso_aberto.py` | 11 | `from` | `app.tasks.lib.coletor` | `Coletor` | SIM |
| `app/tasks/coletores/producao_acesso_aberto.py` | 11 | `from` | `app.tasks.lib.coletor` | `http_json` | SIM |
| `app/tasks/coletores/producao_acesso_aberto.py` | 11 | `from` | `app.tasks.lib.coletor` | `norm_doi` | SIM |
| `app/tasks/coletores/producao_comparativo_bases.py` | 22 | `from` | `app.core.database` | `SessionLocal` | SIM |
| `app/tasks/coletores/producao_comparativo_bases.py` | 23 | `from` | `app.tasks.lib.coletor` | `Coletor` | SIM |
| `app/tasks/coletores/producao_openalex.py` | 12 | `from` | `app.tasks.lib.coletor` | `Coletor` | SIM |
| `app/tasks/coletores/producao_openalex.py` | 12 | `from` | `app.tasks.lib.coletor` | `http_json` | SIM |
| `app/tasks/coletores/producao_openalex.py` | 12 | `from` | `app.tasks.lib.coletor` | `norm_doi` | SIM |
| `app/tasks/coletores/producao_veiculo_openalex.py` | 27 | `from` | `app.core.database` | `SessionLocal` | SIM |
| `app/tasks/coletores/producao_veiculo_openalex.py` | 28 | `from` | `app.models` | `ProducaoIntelectual` | SIM |
| `app/tasks/cron/__init__.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/tasks/cron/beneficiario_ficha.py` | 15 | `from` | `app.core.database` | `SessionLocal` | SIM |
| `app/tasks/cron/beneficiario_ficha.py` | 16 | `from` | `app.services.email_service` | `send_email` | SIM |
| `app/tasks/cron/beneficiario_ficha.py` | 17 | `from` | `app.services.email_templates` | `build_html` | SIM |
| `app/tasks/cron/beneficiario_ficha.py` | 17 | `from` | `app.services.email_templates` | `com_rede` | SIM |
| `app/tasks/cron/beneficiario_ficha.py` | 17 | `from` | `app.services.email_templates` | `destaque` | SIM |
| `app/tasks/cron/beneficiario_ficha.py` | 17 | `from` | `app.services.email_templates` | `paragrafo` | SIM |
| `app/tasks/cron/beneficiario_ficha.py` | 17 | `from` | `app.services.email_templates` | `url_modulo` | SIM |
| `app/tasks/cron/beneficiario_ficha.py` | 24 | `from` | `app.services.notificacao_service` | `get_rede_info` | SIM |
| `app/tasks/cron/beneficiario_ficha.py` | 25 | `from` | `app.tasks.lib.contexto_db` | `redes_ativas` | SIM |
| `app/tasks/cron/cadastro_incompleto.py` | 14 | `from` | `app.core.database` | `SessionLocal` | SIM |
| `app/tasks/cron/cadastro_incompleto.py` | 15 | `from` | `app.services.email_templates` | `destaque` | SIM |
| `app/tasks/cron/cadastro_incompleto.py` | 15 | `from` | `app.services.email_templates` | `lista` | SIM |
| `app/tasks/cron/cadastro_incompleto.py` | 15 | `from` | `app.services.email_templates` | `paragrafo` | SIM |
| `app/tasks/cron/cadastro_incompleto.py` | 15 | `from` | `app.services.email_templates` | `url_modulo` | SIM |
| `app/tasks/cron/cadastro_incompleto.py` | 21 | `from` | `app.services.notificacao_service` | `AlvoNotificacao` | SIM |
| `app/tasks/cron/cadastro_incompleto.py` | 21 | `from` | `app.services.notificacao_service` | `Mensagem` | SIM |
| `app/tasks/cron/cadastro_incompleto.py` | 21 | `from` | `app.services.notificacao_service` | `get_rede_info` | SIM |
| `app/tasks/cron/cadastro_incompleto.py` | 21 | `from` | `app.services.notificacao_service` | `listar_membros_ativos` | SIM |
| `app/tasks/cron/cadastro_incompleto.py` | 21 | `from` | `app.services.notificacao_service` | `notificar` | SIM |
| `app/tasks/cron/cadastro_incompleto.py` | 28 | `from` | `app.tasks.lib.contexto_db` | `redes_ativas` | SIM |
| `app/tasks/cron/cadastro_incompleto.py` | 114 | `from` | `app.services` | `membros_repo` | SIM |
| `app/tasks/cron/cobrar_documento.py` | 16 | `from` | `app.core.database` | `SessionLocal` | SIM |
| `app/tasks/cron/cobrar_documento.py` | 17 | `from` | `app.services` | `membros_repo` | SIM |
| `app/tasks/cron/cobrar_documento.py` | 18 | `from` | `app.services.email_templates` | `destaque` | SIM |
| `app/tasks/cron/cobrar_documento.py` | 18 | `from` | `app.services.email_templates` | `paragrafo` | SIM |
| `app/tasks/cron/cobrar_documento.py` | 18 | `from` | `app.services.email_templates` | `paragrafo_html` | SIM |
| `app/tasks/cron/cobrar_documento.py` | 18 | `from` | `app.services.email_templates` | `url_modulo` | SIM |
| `app/tasks/cron/cobrar_documento.py` | 24 | `from` | `app.services.notificacao_service` | `Destinatario` | SIM |
| `app/tasks/cron/cobrar_documento.py` | 24 | `from` | `app.services.notificacao_service` | `Mensagem` | SIM |
| `app/tasks/cron/cobrar_documento.py` | 24 | `from` | `app.services.notificacao_service` | `enviar_notificacao` | SIM |
| `app/tasks/cron/cobrar_documento.py` | 24 | `from` | `app.services.notificacao_service` | `get_rede_info` | SIM |
| `app/tasks/cron/cobrar_documento.py` | 30 | `from` | `app.tasks.lib.contexto_db` | `hoje_sp` | SIM |
| `app/tasks/cron/cobrar_documento.py` | 30 | `from` | `app.tasks.lib.contexto_db` | `redes_ativas` | SIM |
| `app/tasks/cron/contrato_vencer.py` | 17 | `from` | `app.core.database` | `SessionLocal` | SIM |
| `app/tasks/cron/contrato_vencer.py` | 18 | `from` | `app.services.email_templates` | `destaque` | SIM |
| `app/tasks/cron/contrato_vencer.py` | 18 | `from` | `app.services.email_templates` | `paragrafo` | SIM |
| `app/tasks/cron/contrato_vencer.py` | 18 | `from` | `app.services.email_templates` | `url_modulo` | SIM |
| `app/tasks/cron/contrato_vencer.py` | 19 | `from` | `app.services.notificacao_service` | `AlvoNotificacao` | SIM |
| `app/tasks/cron/contrato_vencer.py` | 19 | `from` | `app.services.notificacao_service` | `Mensagem` | SIM |
| `app/tasks/cron/contrato_vencer.py` | 19 | `from` | `app.services.notificacao_service` | `get_rede_info` | SIM |
| `app/tasks/cron/contrato_vencer.py` | 19 | `from` | `app.services.notificacao_service` | `notificar` | SIM |
| `app/tasks/cron/contrato_vencer.py` | 25 | `from` | `app.tasks.lib.contexto_db` | `hoje_sp` | SIM |
| `app/tasks/cron/dados_rede.py` | 17 | `from` | `app.core.database` | `SessionLocal` | SIM |
| `app/tasks/cron/dados_rede.py` | 18 | `from` | `app.services.email_templates` | `destaque` | SIM |
| `app/tasks/cron/dados_rede.py` | 18 | `from` | `app.services.email_templates` | `grade` | SIM |
| `app/tasks/cron/dados_rede.py` | 18 | `from` | `app.services.email_templates` | `lista` | SIM |
| `app/tasks/cron/dados_rede.py` | 18 | `from` | `app.services.email_templates` | `paragrafo` | SIM |
| `app/tasks/cron/dados_rede.py` | 18 | `from` | `app.services.email_templates` | `url_modulo` | SIM |
| `app/tasks/cron/dados_rede.py` | 25 | `from` | `app.services.notificacao_service` | `AlvoNotificacao` | SIM |
| `app/tasks/cron/dados_rede.py` | 25 | `from` | `app.services.notificacao_service` | `Mensagem` | SIM |
| `app/tasks/cron/dados_rede.py` | 25 | `from` | `app.services.notificacao_service` | `get_rede_info` | SIM |
| `app/tasks/cron/dados_rede.py` | 25 | `from` | `app.services.notificacao_service` | `notificar` | SIM |
| `app/tasks/cron/dados_rede.py` | 31 | `from` | `app.tasks.lib.contexto_db` | `redes_ativas` | SIM |
| `app/tasks/cron/diario.py` | 22 | `from` | `app.tasks.lib` | `contexto_db` | SIM |
| `app/tasks/cron/prazos_bolsa.py` | 17 | `from` | `app.core.database` | `SessionLocal` | SIM |
| `app/tasks/cron/prazos_bolsa.py` | 18 | `from` | `app.services.email_templates` | `fmt_data` | SIM |
| `app/tasks/cron/prazos_bolsa.py` | 18 | `from` | `app.services.email_templates` | `grade` | SIM |
| `app/tasks/cron/prazos_bolsa.py` | 18 | `from` | `app.services.email_templates` | `paragrafo` | SIM |
| `app/tasks/cron/prazos_bolsa.py` | 18 | `from` | `app.services.email_templates` | `url_modulo` | SIM |
| `app/tasks/cron/prazos_bolsa.py` | 24 | `from` | `app.services.notificacao_service` | `AlvoNotificacao` | SIM |
| `app/tasks/cron/prazos_bolsa.py` | 24 | `from` | `app.services.notificacao_service` | `Mensagem` | SIM |
| `app/tasks/cron/prazos_bolsa.py` | 24 | `from` | `app.services.notificacao_service` | `get_rede_info` | SIM |
| `app/tasks/cron/prazos_bolsa.py` | 24 | `from` | `app.services.notificacao_service` | `notificar` | SIM |
| `app/tasks/cron/prazos_bolsa.py` | 30 | `from` | `app.tasks.lib.contexto_db` | `hoje_sp` | SIM |
| `app/tasks/cron/prazos_bolsa.py` | 30 | `from` | `app.tasks.lib.contexto_db` | `redes_ativas` | SIM |
| `app/tasks/cron/prazos_bolsa.py` | 171 | `from` | `app.models.mobilidade` | `BolsaMobilidade` | SIM |
| `app/tasks/cron/prestacao_pendente.py` | 15 | `from` | `app.core.database` | `SessionLocal` | SIM |
| `app/tasks/cron/prestacao_pendente.py` | 16 | `from` | `app.services` | `pedidos_repo` | SIM |
| `app/tasks/cron/prestacao_pendente.py` | 17 | `from` | `app.services.hooks.pedido_hooks` | `deve_passar_a_prestacao_pendente` | SIM |
| `app/tasks/cron/prestacao_pendente.py` | 17 | `from` | `app.services.hooks.pedido_hooks` | `prazo_da_prestacao` | SIM |
| `app/tasks/cron/prestacao_pendente.py` | 21 | `from` | `app.tasks.lib.contexto_db` | `hoje_sp` | SIM |
| `app/tasks/cron/prestacao_pendente.py` | 21 | `from` | `app.tasks.lib.contexto_db` | `redes_ativas` | SIM |
| `app/tasks/cron/resumo_cadastros.py` | 17 | `from` | `app.core.database` | `SessionLocal` | SIM |
| `app/tasks/cron/resumo_cadastros.py` | 18 | `from` | `app.services.email_templates` | `grade` | SIM |
| `app/tasks/cron/resumo_cadastros.py` | 18 | `from` | `app.services.email_templates` | `paragrafo` | SIM |
| `app/tasks/cron/resumo_cadastros.py` | 18 | `from` | `app.services.email_templates` | `url_modulo` | SIM |
| `app/tasks/cron/resumo_cadastros.py` | 23 | `from` | `app.services.notificacao_service` | `AlvoNotificacao` | SIM |
| `app/tasks/cron/resumo_cadastros.py` | 23 | `from` | `app.services.notificacao_service` | `Mensagem` | SIM |
| `app/tasks/cron/resumo_cadastros.py` | 23 | `from` | `app.services.notificacao_service` | `get_rede_info` | SIM |
| `app/tasks/cron/resumo_cadastros.py` | 23 | `from` | `app.services.notificacao_service` | `notificar` | SIM |
| `app/tasks/cron/resumo_cadastros.py` | 29 | `from` | `app.tasks.lib.contexto_db` | `redes_ativas` | SIM |
| `app/tasks/lib/__init__.py` | — | — | `NENHUM_IMPORT_INTERNO` | — | — |
| `app/tasks/lib/adaptadores.py` | 46 | `from` | `app.routers.colecoes_relacionais` | `_converter_para_coluna` | SIM |
| `app/tasks/lib/adaptadores.py` | 431 | `from` | `app.models.plataforma` | `CambioCotacao` | SIM |
| `app/tasks/lib/adaptadores.py` | 446 | `from` | `app.models.plataforma` | `CambioCotacao` | SIM |
| `app/tasks/lib/adaptadores.py` | 467 | `from` | `app.models.plataforma` | `ComparativoProducaoBases` | SIM |
| `app/tasks/lib/adaptadores.py` | 499 | `from` | `app.models.plataforma` | `ColetorExecucao` | SIM |
| `app/tasks/lib/adaptadores.py` | 513 | `from` | `app.models.plataforma` | `ColetorExecucao` | SIM |
| `app/tasks/lib/adaptadores.py` | 539 | `from` | `app.models.cooperacao` | `AcordoCooperacao` | SIM |
| `app/tasks/lib/adaptadores.py` | 540 | `from` | `app.models.governanca` | `AcaoComunicacao` | SIM |
| `app/tasks/lib/adaptadores.py` | 541 | `from` | `app.models.impacto` | `ParceiroNaoAcademico` | SIM |
| `app/tasks/lib/adaptadores.py` | 542 | `from` | `app.models.indicadores` | `DimensaoBaseline` | SIM |
| `app/tasks/lib/adaptadores.py` | 542 | `from` | `app.models.indicadores` | `DimensaoIndicador` | SIM |
| `app/tasks/lib/adaptadores.py` | 543 | `from` | `app.models.onda0_entidades` | `BeneficiarioRede` | SIM |
| `app/tasks/lib/adaptadores.py` | 543 | `from` | `app.models.onda0_entidades` | `ComunicacaoPpg` | SIM |
| `app/tasks/lib/adaptadores.py` | 544 | `from` | `app.models.plataforma` | `ConfigColetaIes` | SIM |
| `app/tasks/lib/adaptadores.py` | 544 | `from` | `app.models.plataforma` | `FilaReceitasDominio` | SIM |
| `app/tasks/lib/adaptadores.py` | 544 | `from` | `app.models.plataforma` | `ReceitaScraping` | SIM |
| `app/tasks/lib/coletor.py` | 23 | `from` | `app.tasks.lib` | `contexto_db` | SIM |
| `app/tasks/lib/contexto_db.py` | 18 | `from` | `app.core.config` | `settings` | SIM |
| `app/tasks/lib/contexto_db.py` | 19 | `from` | `app.core.database` | `SessionLocal` | SIM |
| `app/tasks/lib/contexto_db.py` | 20 | `from` | `app.tasks.lib.adaptadores` | `adaptador` | SIM |
| `app/tasks/lib/receitas.py` | 10 | `from` | `app.tasks.lib` | `contexto_db` | SIM |
| `app/tasks/lib/web.py` | 25 | `from` | `app.core.config` | `settings` | SIM |
| `app/tasks/monitoring/__init__.py` | 6 | `from` | `app.tasks.monitoring.monitoramento_prazos` | `JANELAS_DIAS_ALERTA` | SIM |
| `app/tasks/monitoring/__init__.py` | 6 | `from` | `app.tasks.monitoring.monitoramento_prazos` | `executar_monitoramento_diario` | SIM |
| `app/tasks/monitoring/__init__.py` | 6 | `from` | `app.tasks.monitoring.monitoramento_prazos` | `verificar_prazos_relatorios` | SIM |
| `app/tasks/monitoring/monitoramento_prazos.py` | 14 | `from` | `app.core.config` | `settings` | SIM |
| `app/tasks/monitoring/monitoramento_prazos.py` | 15 | `from` | `app.core.database` | `SessionLocal` | SIM |
| `app/tasks/monitoring/monitoramento_prazos.py` | 16 | `from` | `app.models` | `BolsaMobilidade` | SIM |
| `app/tasks/monitoring/monitoramento_prazos.py` | 16 | `from` | `app.models` | `Fap` | SIM |
| `app/tasks/monitoring/monitoramento_prazos.py` | 16 | `from` | `app.models` | `MarcoGovernanca` | SIM |
| `app/tasks/monitoring/monitoramento_prazos.py` | 16 | `from` | `app.models` | `PainelConfig` | SIM |
| `app/tasks/monitoring/monitoramento_prazos.py` | 16 | `from` | `app.models` | `RelatorioPrestacaoContas` | SIM |
| `app/tasks/monitoring/monitoramento_prazos.py` | 23 | `from` | `app.services.email_service` | `gerar_template_alerta_prazo` | SIM |
| `app/tasks/monitoring/monitoramento_prazos.py` | 23 | `from` | `app.services.email_service` | `send_email_async` | SIM |
| `app/tasks/monitoring/monitoramento_prazos.py` | 27 | `from` | `app.services.governanca_service` | `GovernancaRepository` | SIM |
| `app/tasks/monitoring/monitoramento_prazos.py` | 30 | `from` | `app.services.relatorios_service` | `TITULOS_RELATORIOS` | SIM |
| `app/tasks/monitoring/monitoramento_prazos.py` | 30 | `from` | `app.services.relatorios_service` | `calcular_completude_relatorio` | SIM |
| `app/tasks/monitoring/monitoramento_prazos.py` | 30 | `from` | `app.services.relatorios_service` | `obter_ou_inicializar_relatorio` | SIM |
| `app/tasks/monitoring/monitoramento_prazos.py` | 352 | `from` | `app.models.governanca` | `MembroComite` | SIM |
| `app/tasks/scheduler.py` | 13 | `from` | `app.core.config` | `settings` | SIM |

## 0.2 Inventário de Validadores Pydantic e Funções de Validação (`app/schemas/*`)
Total de validadores e normalizadores inventariados em `app/schemas/`: **284**.

### 0.2.1 Validadores Órfãos e Validadores Fora de Rotas Tipadas
Critério estático aplicado: um validador/função é marcado como **`VALIDADOR_ÓRFÃO`** quando nem seu schema nem a função são referenciados por nenhum router (nem diretamente nem via `SCHEMAS_RELACIONAIS`) nem por services.

| Arquivo | Linha | Classe / Escopo | Função / Validador | Decorators | Status / Rastreio |
|---|---:|---|---|---|---|
| `app/schemas/diagnostico.py` | 72 | `módulo` | `validar_composicao_rede` | `função` | `VALIDADOR_ÓRFÃO (app/schemas/diagnostico.py)` |
| `app/schemas/diagnostico.py` | 243 | `ComposicaoRedePayload` | `validar_composicao_rede` | `model_validator(mode='after')` | `VALIDADOR_ÓRFÃO (sem referências)` |
| `app/schemas/pedidos.py` | 120 | `módulo` | `validar_regras_duracao_capes` | `função` | `VALIDADOR_ÓRFÃO (app/schemas/pedidos.py)` |
| `app/schemas/pedidos.py` | 290 | `SolicitacaoBolsaPayload` | `validar_vigencia_capes` | `model_validator(mode='after')` | `VALIDADOR_ÓRFÃO (sem referências)` |
| `app/schemas/pedidos.py` | 322 | `PedidoGenericoPayload` | `validar_regras_bolsa` | `model_validator(mode='after')` | `VALIDADOR_ÓRFÃO (sem referências)` |
| `app/schemas/producoes.py` | 93 | `módulo` | `validar_cotas_producao_anexo_ii` | `função` | `INVOCADO_NO_SERVICE (app/services/producoes_service.py)` |

### 0.2.2 Inventário Completo dos 284 Validadores em `app/schemas/`
| # | Arquivo | Linha | Classe | Validador / Função | Decorators | Invocado no Router / Rastreio |
|---:|---|---:|---|---|---|---|
| 1 | `app/schemas/casa.py` | 73 | `EventoIaHBase` | `normalizar_aliases_evento` | `model_validator(mode='before'), classmethod` | `SIM: via EventoIaHCreate (direto em app/routers/, em app/services/); via EventoIaHResponse (direto em app/routers/, em app/services/)` |
| 2 | `app/schemas/casa.py` | 88 | `EventoIaHBase` | `limpar_strings_vazias_evento` | `field_validator('tema_id', 'ano', 'arquivo_id', mode='before'), classmethod` | `SIM: via EventoIaHCreate (direto em app/routers/, em app/services/); via EventoIaHResponse (direto em app/routers/, em app/services/)` |
| 3 | `app/schemas/casa.py` | 95 | `EventoIaHBase` | `limpar_espacos_evento` | `field_validator('instituicao_id', 'titulo', 'descricao', mode='before'), classmethod` | `SIM: via EventoIaHCreate (direto em app/routers/, em app/services/); via EventoIaHResponse (direto em app/routers/, em app/services/)` |
| 4 | `app/schemas/casa.py` | 100 | `EventoIaHBase` | `_sim_nao_para_bool` | `field_validator('is_seminario_anual_rede', mode='before'), classmethod` | `SIM: via EventoIaHCreate (direto em app/routers/, em app/services/); via EventoIaHResponse (direto em app/routers/, em app/services/)` |
| 5 | `app/schemas/casa.py` | 105 | `EventoIaHBase` | `normalizar_tipo_evento` | `field_validator('tipo_evento'), classmethod` | `SIM: via EventoIaHCreate (direto em app/routers/, em app/services/); via EventoIaHResponse (direto em app/routers/, em app/services/)` |
| 6 | `app/schemas/casa.py` | 114 | `EventoIaHBase` | `validar_publico_evento` | `model_validator(mode='after')` | `SIM: via EventoIaHCreate (direto em app/routers/, em app/services/); via EventoIaHResponse (direto em app/routers/, em app/services/)` |
| 7 | `app/schemas/casa.py` | 153 | `EventoIaHUpdate` | `limpar_strings_vazias_evento_upd` | `field_validator('instituicao_id', 'titulo', 'descricao', 'tema_id', 'ano', 'arquivo_id', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 8 | `app/schemas/casa.py` | 161 | `EventoIaHUpdate` | `_sim_nao_para_bool_update` | `field_validator('is_seminario_anual_rede', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 9 | `app/schemas/casa.py` | 166 | `EventoIaHUpdate` | `normalizar_tipo_evento_update` | `field_validator('tipo_evento'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 10 | `app/schemas/casa.py` | 240 | `PresencaEstrangeiroBase` | `normalizar_aliases_presenca` | `model_validator(mode='before'), classmethod` | `SIM: via PresencaEstrangeiroResponse (direto em app/routers/, em app/services/); via PresencaEstrangeiroCreate (direto em app/routers/, em app/services/)` |
| 11 | `app/schemas/casa.py` | 265 | `PresencaEstrangeiroBase` | `limpar_strings_vazias` | `field_validator('data_fim', 'identificador', 'observacao', 'ppg_id', 'tema_id', 'ano', 'arquivo_id', mode='before'), classmethod` | `SIM: via PresencaEstrangeiroResponse (direto em app/routers/, em app/services/); via PresencaEstrangeiroCreate (direto em app/routers/, em app/services/)` |
| 12 | `app/schemas/casa.py` | 272 | `PresencaEstrangeiroBase` | `limpar_espacos_presenca` | `field_validator('instituicao_id', 'nome', 'pais_origem', mode='before'), classmethod` | `SIM: via PresencaEstrangeiroResponse (direto em app/routers/, em app/services/); via PresencaEstrangeiroCreate (direto em app/routers/, em app/services/)` |
| 13 | `app/schemas/casa.py` | 277 | `PresencaEstrangeiroBase` | `_mobilidade_para_bool` | `field_validator('is_mobilidade_formal', mode='before'), classmethod` | `SIM: via PresencaEstrangeiroResponse (direto em app/routers/, em app/services/); via PresencaEstrangeiroCreate (direto em app/routers/, em app/services/)` |
| 14 | `app/schemas/casa.py` | 282 | `PresencaEstrangeiroBase` | `normalizar_categoria` | `field_validator('categoria'), classmethod` | `SIM: via PresencaEstrangeiroResponse (direto em app/routers/, em app/services/); via PresencaEstrangeiroCreate (direto em app/routers/, em app/services/)` |
| 15 | `app/schemas/casa.py` | 299 | `PresencaEstrangeiroBase` | `sincronizar_flag_mobilidade` | `model_validator(mode='after')` | `SIM: via PresencaEstrangeiroResponse (direto em app/routers/, em app/services/); via PresencaEstrangeiroCreate (direto em app/routers/, em app/services/)` |
| 16 | `app/schemas/casa.py` | 355 | `PresencaEstrangeiroUpdate` | `limpar_strings_vazias_update` | `field_validator('instituicao_id', 'nome', 'pais_origem', 'tipo_vinculo', 'data_inicio', 'data_fim', 'identificador', 'observacao', 'ppg_id', 'tema_id', 'ano', 'arquivo_id', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 17 | `app/schemas/casa.py` | 363 | `PresencaEstrangeiroUpdate` | `_mobilidade_para_bool_update` | `field_validator('is_mobilidade_formal', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 18 | `app/schemas/casa.py` | 367 | `PresencaEstrangeiroUpdate` | `validar_datas_update` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 19 | `app/schemas/casa.py` | 455 | `AcolhimentoIahBase` | `_mapear_atendidos` | `model_validator(mode='before'), classmethod` | `SIM: via AcolhimentoIahUpdate (direto em app/routers/, em app/services/); via AcolhimentoIahResponse (direto em app/routers/)` |
| 20 | `app/schemas/casa.py` | 486 | `AcolhimentoIahBase` | `_vazio_para_none` | `field_validator('ies', 'instituicao_id', 'tipo', 'titulo', 'data_inicio', 'data_fim', 'publico_alvo', 'qtd_atendidos', 'descricao', 'tema_id', 'ano', 'arquivo_id', 'periodicidade', 'equipe_responsavel', mode='before'), classmethod` | `SIM: via AcolhimentoIahUpdate (direto em app/routers/, em app/services/); via AcolhimentoIahResponse (direto em app/routers/)` |
| 21 | `app/schemas/casa.py` | 496 | `AcolhimentoIahBase` | `_normalizar_eixo_acolhimento` | `field_validator('tipo'), classmethod` | `SIM: via AcolhimentoIahUpdate (direto em app/routers/, em app/services/); via AcolhimentoIahResponse (direto em app/routers/)` |
| 22 | `app/schemas/casa.py` | 513 | `AcolhimentoIahBase` | `_validar_datas_acolhimento` | `model_validator(mode='after')` | `SIM: via AcolhimentoIahUpdate (direto em app/routers/, em app/services/); via AcolhimentoIahResponse (direto em app/routers/)` |
| 23 | `app/schemas/casa.py` | 541 | `AcolhimentoIahResponse` | `_expor_extras` | `model_validator(mode='after')` | `SIM: direto em app/routers/` |
| 24 | `app/schemas/colecoes_onda0.py` | 58 | `TermoPayload` | `validar_dupla_assinatura_adesao` | `model_validator(mode='after')` | `SIM: via SCHEMAS_RELACIONAIS em app/routers/colecoes_relacionais.py` |
| 25 | `app/schemas/colecoes_onda0.py` | 179 | `ReuniaoPayload` | `validar_envio_apos_reuniao` | `model_validator(mode='after')` | `SIM: via SCHEMAS_RELACIONAIS em app/routers/colecoes_relacionais.py` |
| 26 | `app/schemas/colecoes_onda0.py` | 218 | `ComunicacaoPpgPayload` | `mapear_nomes_antigos` | `model_validator(mode='before'), classmethod` | `SIM: via SCHEMAS_RELACIONAIS em app/routers/colecoes_relacionais.py` |
| 27 | `app/schemas/colecoes_onda0.py` | 414 | `PedidoPayload` | `_normalizar_pedido` | `model_validator(mode='before'), classmethod` | `SIM: via SCHEMAS_RELACIONAIS em app/routers/colecoes_relacionais.py` |
| 28 | `app/schemas/colecoes_onda0.py` | 476 | `PedidoPayload` | `_validar_regras_pedido` | `model_validator(mode='after')` | `SIM: via SCHEMAS_RELACIONAIS em app/routers/colecoes_relacionais.py` |
| 29 | `app/schemas/configuracao.py` | 47 | `PainelConfigBase` | `validar_datas_vigencia` | `field_validator('periodo_inicio', 'periodo_fim', mode='before'), classmethod` | `SIM: via PainelConfigResponse (direto em app/routers/)` |
| 30 | `app/schemas/configuracao.py` | 63 | `PainelConfigUpdate` | `validar_datas_vigencia` | `field_validator('periodo_inicio', 'periodo_fim', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 31 | `app/schemas/cooperacao.py` | 131 | `AcordoCooperacaoBase` | `mapear_checkbox_nao_academico` | `model_validator(mode='before'), classmethod` | `SIM: via AcordoCooperacaoCreate (direto em app/routers/, em app/services/); via AcordoCooperacaoResponse (direto em app/routers/)` |
| 32 | `app/schemas/cooperacao.py` | 150 | `AcordoCooperacaoBase` | `validar_nivel_abrangencia` | `field_validator('nivel_abrangencia'), classmethod` | `SIM: via AcordoCooperacaoCreate (direto em app/routers/, em app/services/); via AcordoCooperacaoResponse (direto em app/routers/)` |
| 33 | `app/schemas/cooperacao.py` | 165 | `AcordoCooperacaoBase` | `limpar_strings_vazias` | `field_validator('data_inicio', 'data_fim', 'tema_id', 'descricao', 'finalidade', 'ano', mode='before'), classmethod` | `SIM: via AcordoCooperacaoCreate (direto em app/routers/, em app/services/); via AcordoCooperacaoResponse (direto em app/routers/)` |
| 34 | `app/schemas/cooperacao.py` | 172 | `AcordoCooperacaoBase` | `validar_instrumento` | `field_validator('instrumento', mode='before'), classmethod` | `SIM: via AcordoCooperacaoCreate (direto em app/routers/, em app/services/); via AcordoCooperacaoResponse (direto em app/routers/)` |
| 35 | `app/schemas/cooperacao.py` | 177 | `AcordoCooperacaoBase` | `normalizar_regiao` | `field_validator('regiao_geografica', mode='before'), classmethod` | `SIM: via AcordoCooperacaoCreate (direto em app/routers/, em app/services/); via AcordoCooperacaoResponse (direto em app/routers/)` |
| 36 | `app/schemas/cooperacao.py` | 187 | `AcordoCooperacaoBase` | `normalizar_tipo_parceria` | `field_validator('tipo_parceria', mode='before'), classmethod` | `SIM: via AcordoCooperacaoCreate (direto em app/routers/, em app/services/); via AcordoCooperacaoResponse (direto em app/routers/)` |
| 37 | `app/schemas/cooperacao.py` | 207 | `AcordoCooperacaoCreate` | `limpar_cotutela_vazios` | `field_validator('ppg_id', 'tipo_titulacao', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 38 | `app/schemas/cooperacao.py` | 213 | `AcordoCooperacaoCreate` | `derivar_regiao_e_brics` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 39 | `app/schemas/cooperacao.py` | 259 | `AcordoCooperacaoUpdate` | `limpar_strings_vazias_update` | `field_validator('data_inicio', 'data_fim', 'tema_id', 'descricao', 'finalidade', 'ppg_id', 'tipo_titulacao', 'ano', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 40 | `app/schemas/cooperacao.py` | 266 | `AcordoCooperacaoUpdate` | `validar_instrumento_update` | `field_validator('instrumento', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 41 | `app/schemas/cooperacao.py` | 318 | `CotutelaDuplaTitulacaoBase` | `normalizar_tipo_titulacao` | `field_validator('tipo_titulacao', mode='before'), classmethod` | `SIM: via CotutelaDuplaTitulacaoResponse (direto em app/routers/); via CotutelaDuplaTitulacaoCreate (direto em app/routers/, em app/services/)` |
| 42 | `app/schemas/cooperacao.py` | 438 | `BancaInternacionalBase` | `validar_tipo_participacao` | `field_validator('tipo_participacao'), classmethod` | `SIM: via BancaInternacionalCreate (direto em app/routers/, em app/services/); via BancaInternacionalResponse (direto em app/routers/)` |
| 43 | `app/schemas/cooperacao.py` | 451 | `BancaInternacionalBase` | `normalizar_nivel` | `field_validator('nivel', mode='before'), classmethod` | `SIM: via BancaInternacionalCreate (direto em app/routers/, em app/services/); via BancaInternacionalResponse (direto em app/routers/)` |
| 44 | `app/schemas/cooperacao.py` | 462 | `BancaInternacionalBase` | `normalizar_formato` | `field_validator('formato', mode='before'), classmethod` | `SIM: via BancaInternacionalCreate (direto em app/routers/, em app/services/); via BancaInternacionalResponse (direto em app/routers/)` |
| 45 | `app/schemas/cooperacao.py` | 474 | `BancaInternacionalBase` | `derivar_brics_de_continente_e_pais` | `model_validator(mode='after')` | `SIM: via BancaInternacionalCreate (direto em app/routers/, em app/services/); via BancaInternacionalResponse (direto em app/routers/)` |
| 46 | `app/schemas/cooperacao.py` | 501 | `BancaInternacionalUpdate` | `validar_tipo_participacao_upd` | `field_validator('tipo_participacao'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 47 | `app/schemas/cooperacao.py` | 551 | `ProjetoCooperacaoAcademicaBase` | `normalizar_aliases` | `model_validator(mode='before'), classmethod` | `SIM: via ProjetoCooperacaoAcademicaUpdate (direto em app/routers/, em app/services/); via ProjetoCooperacaoAcademicaCreate (direto em app/routers/, em app/services/)` |
| 48 | `app/schemas/cooperacao.py` | 584 | `ProjetoCooperacaoAcademicaBase` | `limpar_strings_vazias_projeto` | `field_validator('ppg_id', 'pais_parceiro', 'data_inicio', 'data_assinatura', 'data_fim', 'descricao', 'tema_id', 'ano', 'ano_inicio', 'valor_captado', 'moeda', 'arquivo_id', mode='before'), classmethod` | `SIM: via ProjetoCooperacaoAcademicaUpdate (direto em app/routers/, em app/services/); via ProjetoCooperacaoAcademicaCreate (direto em app/routers/, em app/services/)` |
| 49 | `app/schemas/cooperacao.py` | 591 | `ProjetoCooperacaoAcademicaBase` | `normalizar_moeda_projeto` | `field_validator('moeda'), classmethod` | `SIM: via ProjetoCooperacaoAcademicaUpdate (direto em app/routers/, em app/services/); via ProjetoCooperacaoAcademicaCreate (direto em app/routers/, em app/services/)` |
| 50 | `app/schemas/cooperacao.py` | 598 | `ProjetoCooperacaoAcademicaBase` | `normalizar_fomento` | `field_validator('fomento'), classmethod` | `SIM: via ProjetoCooperacaoAcademicaUpdate (direto em app/routers/, em app/services/); via ProjetoCooperacaoAcademicaCreate (direto em app/routers/, em app/services/)` |
| 51 | `app/schemas/cooperacao.py` | 618 | `ProjetoCooperacaoAcademicaBase` | `validar_status_proj` | `field_validator('status'), classmethod` | `SIM: via ProjetoCooperacaoAcademicaUpdate (direto em app/routers/, em app/services/); via ProjetoCooperacaoAcademicaCreate (direto em app/routers/, em app/services/)` |
| 52 | `app/schemas/cooperacao.py` | 627 | `ProjetoCooperacaoAcademicaBase` | `validar_datas_projeto` | `model_validator(mode='after')` | `SIM: via ProjetoCooperacaoAcademicaUpdate (direto em app/routers/, em app/services/); via ProjetoCooperacaoAcademicaCreate (direto em app/routers/, em app/services/)` |
| 53 | `app/schemas/cooperacao.py` | 638 | `ProjetoCooperacaoAcademicaBase` | `derivar_brics_de_continente_e_pais` | `model_validator(mode='after')` | `SIM: via ProjetoCooperacaoAcademicaUpdate (direto em app/routers/, em app/services/); via ProjetoCooperacaoAcademicaCreate (direto em app/routers/, em app/services/)` |
| 54 | `app/schemas/cooperacao.py` | 682 | `ProjetoCooperacaoAcademicaUpdate` | `limpar_strings_vazias_projeto_update` | `field_validator('ppg_id', 'pais_parceiro', 'data_inicio', 'data_assinatura', 'data_fim', 'descricao', 'tema_id', 'ano', 'ano_inicio', 'valor_captado', 'moeda', 'arquivo_id', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 55 | `app/schemas/cooperacao.py` | 689 | `ProjetoCooperacaoAcademicaUpdate` | `normalizar_moeda_update` | `field_validator('moeda'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 56 | `app/schemas/cooperacao.py` | 696 | `ProjetoCooperacaoAcademicaUpdate` | `normalizar_fomento_update` | `field_validator('fomento'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 57 | `app/schemas/cooperacao.py` | 703 | `ProjetoCooperacaoAcademicaUpdate` | `validar_status_update` | `field_validator('status'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 58 | `app/schemas/cooperacao.py` | 755 | `RedeInternacionalBase` | `normalizar_aliases_e_geo` | `model_validator(mode='before'), classmethod` | `SIM: via RedeInternacionalCreate (direto em app/routers/, em app/services/); via RedeInternacionalUpdate (direto em app/routers/, em app/services/)` |
| 59 | `app/schemas/cooperacao.py` | 787 | `RedeInternacionalBase` | `limpar_strings_vazias_rede` | `field_validator('ppg_id', 'tema_id', 'sigla', 'pais_sede', 'regiao_geografica', 'qtd_paises', 'ano_ingresso', 'ano', 'evidencia_arquivo_id', mode='before'), classmethod` | `SIM: via RedeInternacionalCreate (direto em app/routers/, em app/services/); via RedeInternacionalUpdate (direto em app/routers/, em app/services/)` |
| 60 | `app/schemas/cooperacao.py` | 794 | `RedeInternacionalBase` | `validar_papel` | `field_validator('papel_ies'), classmethod` | `SIM: via RedeInternacionalCreate (direto em app/routers/, em app/services/); via RedeInternacionalUpdate (direto em app/routers/, em app/services/)` |
| 61 | `app/schemas/cooperacao.py` | 804 | `RedeInternacionalBase` | `validar_status_rede` | `field_validator('status'), classmethod` | `SIM: via RedeInternacionalCreate (direto em app/routers/, em app/services/); via RedeInternacionalUpdate (direto em app/routers/, em app/services/)` |
| 62 | `app/schemas/cooperacao.py` | 813 | `RedeInternacionalBase` | `derivar_geo_rede` | `model_validator(mode='after')` | `SIM: via RedeInternacionalCreate (direto em app/routers/, em app/services/); via RedeInternacionalUpdate (direto em app/routers/, em app/services/)` |
| 63 | `app/schemas/cooperacao.py` | 853 | `RedeInternacionalUpdate` | `limpar_strings_vazias_rede_upd` | `field_validator('ppg_id', 'tema_id', 'sigla', 'pais_sede', 'regiao_geografica', 'qtd_paises', 'ano_ingresso', 'ano', 'evidencia_arquivo_id', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 64 | `app/schemas/cooperacao.py` | 860 | `RedeInternacionalUpdate` | `validar_papel_upd` | `field_validator('papel_ies'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 65 | `app/schemas/cooperacao.py` | 867 | `RedeInternacionalUpdate` | `validar_status_upd` | `field_validator('status'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 66 | `app/schemas/cooperacao.py` | 943 | `VisibilidadeInternacionalBase` | `normalizar_aliases_e_geo` | `model_validator(mode='before'), classmethod` | `SIM: via VisibilidadeInternacionalUpdate (direto em app/routers/, em app/services/); via VisibilidadeInternacionalCreate (direto em app/routers/, em app/services/)` |
| 67 | `app/schemas/cooperacao.py` | 981 | `VisibilidadeInternacionalBase` | `limpar_strings_vazias_visibilidade` | `field_validator('ppg_id', 'tema_id', 'entidade_organizadora', 'pais', 'regiao_geografica', 'cidade', 'data_evento', 'ano', 'papel_participacao', 'categoria_participante', 'descricao', 'evidencia_arquivo_id', mode='before'), classmethod` | `SIM: via VisibilidadeInternacionalUpdate (direto em app/routers/, em app/services/); via VisibilidadeInternacionalCreate (direto em app/routers/, em app/services/)` |
| 68 | `app/schemas/cooperacao.py` | 988 | `VisibilidadeInternacionalBase` | `validar_tipo_registro` | `field_validator('tipo_registro'), classmethod` | `SIM: via VisibilidadeInternacionalUpdate (direto em app/routers/, em app/services/); via VisibilidadeInternacionalCreate (direto em app/routers/, em app/services/)` |
| 69 | `app/schemas/cooperacao.py` | 998 | `VisibilidadeInternacionalBase` | `validar_papel_participacao` | `field_validator('papel_participacao'), classmethod` | `SIM: via VisibilidadeInternacionalUpdate (direto em app/routers/, em app/services/); via VisibilidadeInternacionalCreate (direto em app/routers/, em app/services/)` |
| 70 | `app/schemas/cooperacao.py` | 1010 | `VisibilidadeInternacionalBase` | `validar_categoria_participante` | `field_validator('categoria_participante'), classmethod` | `SIM: via VisibilidadeInternacionalUpdate (direto em app/routers/, em app/services/); via VisibilidadeInternacionalCreate (direto em app/routers/, em app/services/)` |
| 71 | `app/schemas/cooperacao.py` | 1021 | `VisibilidadeInternacionalBase` | `derivar_geo_visibilidade` | `model_validator(mode='after')` | `SIM: via VisibilidadeInternacionalUpdate (direto em app/routers/, em app/services/); via VisibilidadeInternacionalCreate (direto em app/routers/, em app/services/)` |
| 72 | `app/schemas/cooperacao.py` | 1067 | `VisibilidadeInternacionalUpdate` | `limpar_strings_vazias_visibilidade_upd` | `field_validator('ppg_id', 'tema_id', 'entidade_organizadora', 'pais', 'regiao_geografica', 'cidade', 'data_evento', 'ano', 'papel_participacao', 'categoria_participante', 'publico_estimado', 'descricao', 'evidencia_arquivo_id', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 73 | `app/schemas/cooperacao.py` | 1074 | `VisibilidadeInternacionalUpdate` | `validar_tipo_upd` | `field_validator('tipo_registro'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 74 | `app/schemas/cooperacao.py` | 1081 | `VisibilidadeInternacionalUpdate` | `validar_papel_upd` | `field_validator('papel_participacao'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 75 | `app/schemas/cooperacao.py` | 1088 | `VisibilidadeInternacionalUpdate` | `validar_categoria_upd` | `field_validator('categoria_participante'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 76 | `app/schemas/curriculo.py` | 39 | `DisciplinaIocBase` | `normalizar_aliases_disciplina` | `model_validator(mode='before'), classmethod` | `SIM: via DisciplinaIocCreate (direto em app/routers/, em app/services/); via DisciplinaIocResponse (direto em app/routers/)` |
| 77 | `app/schemas/curriculo.py` | 59 | `DisciplinaIocBase` | `limpar_strings_vazias_disciplina` | `field_validator('instituicao_id', 'tema_id', 'arquivo_id', 'ano_letivo', 'semestre', 'matriculados', mode='before'), classmethod` | `SIM: via DisciplinaIocCreate (direto em app/routers/, em app/services/); via DisciplinaIocResponse (direto em app/routers/)` |
| 78 | `app/schemas/curriculo.py` | 66 | `DisciplinaIocBase` | `limpar_espacos_disciplina` | `field_validator('ppg_id', 'nome', 'idioma', mode='before'), classmethod` | `SIM: via DisciplinaIocCreate (direto em app/routers/, em app/services/); via DisciplinaIocResponse (direto em app/routers/)` |
| 79 | `app/schemas/curriculo.py` | 102 | `DisciplinaIocUpdate` | `limpar_strings_vazias_disciplina_upd` | `field_validator('ppg_id', 'nome', 'idioma', 'ano_letivo', 'semestre', 'matriculados', 'instituicao_id', 'tema_id', 'arquivo_id', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 80 | `app/schemas/curriculo.py` | 160 | `IniciativaIocBase` | `normalizar_aliases_iniciativa` | `model_validator(mode='before'), classmethod` | `SIM: via IniciativaIocResponse (direto em app/routers/, em app/services/); via IniciativaIocCreate (direto em app/routers/, em app/services/)` |
| 81 | `app/schemas/curriculo.py` | 170 | `IniciativaIocBase` | `limpar_strings_vazias_iniciativa` | `field_validator('ppg_id', 'tema_id', 'ano', 'arquivo_id', mode='before'), classmethod` | `SIM: via IniciativaIocResponse (direto em app/routers/, em app/services/); via IniciativaIocCreate (direto em app/routers/, em app/services/)` |
| 82 | `app/schemas/curriculo.py` | 177 | `IniciativaIocBase` | `limpar_espacos_iniciativa` | `field_validator('instituicao_id', 'nome', mode='before'), classmethod` | `SIM: via IniciativaIocResponse (direto em app/routers/, em app/services/); via IniciativaIocCreate (direto em app/routers/, em app/services/)` |
| 83 | `app/schemas/curriculo.py` | 182 | `IniciativaIocBase` | `normalizar_tipo` | `field_validator('tipo'), classmethod` | `SIM: via IniciativaIocResponse (direto em app/routers/, em app/services/); via IniciativaIocCreate (direto em app/routers/, em app/services/)` |
| 84 | `app/schemas/curriculo.py` | 222 | `IniciativaIocUpdate` | `limpar_strings_vazias_iniciativa_upd` | `field_validator('instituicao_id', 'nome', 'ppg_id', 'tema_id', 'ano', 'arquivo_id', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 85 | `app/schemas/curriculo.py` | 230 | `IniciativaIocUpdate` | `normalizar_tipo_update` | `field_validator('tipo'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 86 | `app/schemas/diagnostico.py` | 72 | `(nível de módulo)` | `validar_composicao_rede` | `função auxiliar` | `VALIDADOR_ÓRFÃO: app/schemas/diagnostico.py` |
| 87 | `app/schemas/diagnostico.py` | 184 | `DiagnosticoIesBase` | `derivar_regiao_de_uf` | `model_validator(mode='after')` | `SIM: via DiagnosticoIesCreate (direto em app/routers/, em app/services/); via DiagnosticoIesResponse (direto em app/routers/)` |
| 88 | `app/schemas/diagnostico.py` | 228 | `DiagnosticoIesUpdate` | `derivar_regiao_de_uf` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 89 | `app/schemas/diagnostico.py` | 243 | `ComposicaoRedePayload` | `validar_composicao_rede` | `model_validator(mode='after')` | `VALIDADOR_ÓRFÃO: sem uso` |
| 90 | `app/schemas/diagnostico.py` | 292 | `GovernancaIesBase` | `normalizar_ppgs_vazios` | `model_validator(mode='before'), classmethod` | `SIM: via GovernancaIesCreate (direto em app/routers/, em app/services/); via GovernancaIesResponse (direto em app/routers/)` |
| 91 | `app/schemas/diagnostico.py` | 308 | `GovernancaIesCreate` | `validar_regras_governanca_ies` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 92 | `app/schemas/diagnostico.py` | 347 | `GovernancaIesUpdate` | `normalizar_ppgs_vazios_upd` | `model_validator(mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 93 | `app/schemas/governanca.py` | 82 | `MembroComiteBase` | `normalizar_papel` | `field_validator('papel_comite', mode='before'), classmethod` | `SIM: via MembroComiteCreate (direto em app/routers/, em app/services/, via ComiteCreate (direto em app/routers/, em app/services/))` |
| 94 | `app/schemas/governanca.py` | 88 | `MembroComiteBase` | `validar_presidencia_comite_gestor` | `model_validator(mode='after')` | `SIM: via MembroComiteCreate (direto em app/routers/, em app/services/, via ComiteCreate (direto em app/routers/, em app/services/))` |
| 95 | `app/schemas/governanca.py` | 138 | `ComiteBase` | `normalizar_tipo` | `field_validator('tipo_comite', mode='before'), classmethod` | `SIM: via ComiteCreate (direto em app/routers/, em app/services/); via ComiteResponse (direto em app/routers/)` |
| 96 | `app/schemas/governanca.py` | 210 | `PlanoGovernancaBase` | `mapear_aliases_frontend` | `model_validator(mode='before'), classmethod` | `SIM: via PlanoGovernancaUpdate (direto em app/routers/, em app/services/); via PlanoGovernancaRedeCreate (direto em app/routers/)` |
| 97 | `app/schemas/governanca.py` | 280 | `MarcoGovernancaBase` | `normalizar_tipo_marco` | `field_validator('tipo_marco', mode='before'), classmethod` | `SIM: via MarcoGovernancaCreate (direto em app/routers/, em app/services/)` |
| 98 | `app/schemas/governanca.py` | 287 | `MarcoGovernancaBase` | `normalizar_status` | `field_validator('status_entrega', mode='before'), classmethod` | `SIM: via MarcoGovernancaCreate (direto em app/routers/, em app/services/)` |
| 99 | `app/schemas/governanca.py` | 293 | `MarcoGovernancaBase` | `validar_percentual_metas_capes` | `model_validator(mode='after')` | `SIM: via MarcoGovernancaCreate (direto em app/routers/, em app/services/)` |
| 100 | `app/schemas/governanca.py` | 333 | `MarcoGovernancaUpdate` | `normalizar_tipo_marco` | `field_validator('tipo_marco', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 101 | `app/schemas/governanca.py` | 340 | `MarcoGovernancaUpdate` | `normalizar_status` | `field_validator('status_entrega', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 102 | `app/schemas/governanca.py` | 346 | `MarcoGovernancaUpdate` | `validar_percentual_metas_capes` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 103 | `app/schemas/governanca.py` | 437 | `AcaoComunicacaoBase` | `normalizar_tipo_midia` | `field_validator('tipo_midia', mode='before'), classmethod` | `SIM: via AcaoComunicacaoUpdate (direto em app/routers/, em app/services/); via AcaoComunicacaoCreate (direto em app/routers/, em app/services/)` |
| 104 | `app/schemas/governanca.py` | 455 | `AcaoComunicacaoBase` | `normalizar_idioma` | `field_validator('idioma', mode='before'), classmethod` | `SIM: via AcaoComunicacaoUpdate (direto em app/routers/, em app/services/); via AcaoComunicacaoCreate (direto em app/routers/, em app/services/)` |
| 105 | `app/schemas/governanca.py` | 469 | `AcaoComunicacaoCreate` | `sincronizar_ies` | `model_validator(mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 106 | `app/schemas/governanca.py` | 496 | `AcaoComunicacaoUpdate` | `normalizar_tipo_midia` | `field_validator('tipo_midia', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 107 | `app/schemas/governanca.py` | 501 | `AcaoComunicacaoUpdate` | `normalizar_idioma` | `field_validator('idioma', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 108 | `app/schemas/governanca.py` | 560 | `PlanoGovernancaRedeCreate` | `validar_campos_obrigatorios_governanca_rede` | `model_validator(mode='after')` | `SIM: direto em app/routers/` |
| 109 | `app/schemas/governanca.py` | 613 | `RiscoInstitucionalCreate` | `sincronizar_titulo_descricao` | `model_validator(mode='before'), classmethod` | `SIM: direto em app/routers/` |
| 110 | `app/schemas/governanca.py` | 627 | `RiscoInstitucionalCreate` | `validar_campos_obrigatorios_risco` | `model_validator(mode='after')` | `SIM: direto em app/routers/` |
| 111 | `app/schemas/governanca.py` | 674 | `CompartilhamentoInfraestruturaBase` | `normalizar_aliases` | `model_validator(mode='before'), classmethod` | `SIM: via CompartilhamentoInfraestruturaUpdate (direto em app/routers/, em app/services/); via CompartilhamentoInfraestruturaCreate (direto em app/routers/, em app/services/)` |
| 112 | `app/schemas/governanca.py` | 688 | `CompartilhamentoInfraestruturaBase` | `validar_tipo_infraestrutura` | `field_validator('tipo_infraestrutura'), classmethod` | `SIM: via CompartilhamentoInfraestruturaUpdate (direto em app/routers/, em app/services/); via CompartilhamentoInfraestruturaCreate (direto em app/routers/, em app/services/)` |
| 113 | `app/schemas/governanca.py` | 697 | `CompartilhamentoInfraestruturaBase` | `validar_ies_distintas` | `model_validator(mode='after')` | `SIM: via CompartilhamentoInfraestruturaUpdate (direto em app/routers/, em app/services/); via CompartilhamentoInfraestruturaCreate (direto em app/routers/, em app/services/)` |
| 114 | `app/schemas/governanca.py` | 719 | `CompartilhamentoInfraestruturaUpdate` | `validar_tipo_upd` | `field_validator('tipo_infraestrutura'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 115 | `app/schemas/impacto.py` | 92 | `ParceiroNaoAcademicoBase` | `_vazio_para_none` | `field_validator('data_inicio', 'data_fim', 'ano', 'arquivo_id', 'instrumento_formalizacao', 'pais', mode='before'), classmethod` | `SIM: via ParceiroNaoAcademicoResponse (direto em app/routers/); via ParceiroNaoAcademicoCreate (direto em app/routers/, em app/services/)` |
| 116 | `app/schemas/impacto.py` | 99 | `ParceiroNaoAcademicoBase` | `normalizar_tipo_entidade` | `field_validator('tipo_entidade', mode='before'), classmethod` | `SIM: via ParceiroNaoAcademicoResponse (direto em app/routers/); via ParceiroNaoAcademicoCreate (direto em app/routers/, em app/services/)` |
| 117 | `app/schemas/impacto.py` | 105 | `ParceiroNaoAcademicoBase` | `validar_datas_parceria` | `model_validator(mode='after')` | `SIM: via ParceiroNaoAcademicoResponse (direto em app/routers/); via ParceiroNaoAcademicoCreate (direto em app/routers/, em app/services/)` |
| 118 | `app/schemas/impacto.py` | 142 | `ParceiroNaoAcademicoUpdate` | `_vazio_para_none_upd` | `field_validator('data_inicio', 'data_fim', 'ano', 'arquivo_id', 'instrumento_formalizacao', 'pais', 'tipo_entidade', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 119 | `app/schemas/impacto.py` | 149 | `ParceiroNaoAcademicoUpdate` | `normalizar_tipo_entidade_upd` | `field_validator('tipo_entidade', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 120 | `app/schemas/impacto.py` | 156 | `ParceiroNaoAcademicoUpdate` | `validar_datas_parceria_upd` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 121 | `app/schemas/impacto.py` | 213 | `ProducaoImpactoSociedadeBase` | `_vazio_para_none_prod_imp` | `field_validator('tema_id', 'impacto_gerado', 'nome_parceiro', 'parceiro_id', 'tipo_producao', 'ano', 'autores', 'arquivo_id', mode='before'), classmethod` | `SIM: via ProducaoImpactoSociedadeCreate (direto em app/routers/, em app/services/); via ProducaoImpactoSociedadeResponse (direto em app/routers/)` |
| 122 | `app/schemas/impacto.py` | 249 | `ProducaoImpactoSociedadeUpdate` | `_vazio_para_none_prod_imp_upd` | `field_validator('tema_id', 'impacto_gerado', 'nome_parceiro', 'parceiro_id', 'tipo_producao', 'ano', 'autores', 'arquivo_id', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 123 | `app/schemas/indicadores.py` | 48 | `DimensaoIndicadorBase` | `validar_estrutura_meta_por_tipo` | `model_validator(mode='after')` | `SIM: via DimensaoIndicadorCreate (direto em app/routers/, em app/services/); via DimensaoIndicadorResponse (direto em app/routers/)` |
| 124 | `app/schemas/indicadores.py` | 63 | `DimensaoIndicadorCreate` | `validar_estrutura_meta_por_tipo_create` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 125 | `app/schemas/indicadores.py` | 106 | `DimensaoIndicadorUpdate` | `validar_estrutura_meta_por_tipo` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 126 | `app/schemas/indicadores.py` | 136 | `DimensaoIndicadorResponse` | `calcular_metricas_meta` | `model_validator(mode='after')` | `SIM: direto em app/routers/` |
| 127 | `app/schemas/membros.py` | 17 | `(nível de módulo)` | `validar_cpf` | `função auxiliar` | `SIM: app/schemas/colecoes_onda0.py; app/schemas/membros.py` |
| 128 | `app/schemas/membros.py` | 50 | `(nível de módulo)` | `validar_email` | `função auxiliar` | `SIM: app/schemas/membros.py; DesativarMembroPayload: direto em app/routers/, em app/services/` |
| 129 | `app/schemas/membros.py` | 117 | `CadastrarMembroPayload` | `_validar_cpf` | `field_validator('cpf'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 130 | `app/schemas/membros.py` | 122 | `CadastrarMembroPayload` | `_validar_email` | `field_validator('email'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 131 | `app/schemas/membros.py` | 152 | `AlterarMembroPayload` | `_validar_cpf` | `field_validator('cpf'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 132 | `app/schemas/membros.py` | 157 | `AlterarMembroPayload` | `_validar_email` | `field_validator('email'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 133 | `app/schemas/membros.py` | 175 | `DesativarMembroPayload` | `_validar_email` | `field_validator('email'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 134 | `app/schemas/membros.py` | 185 | `ReenviarConvitePayload` | `_validar_email` | `field_validator('email'), classmethod` | `SIM: direto em app/routers/` |
| 135 | `app/schemas/membros.py` | 206 | `SolicitarComiteGestorPayload` | `_validar_email` | `field_validator('email'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 136 | `app/schemas/membros.py` | 223 | `HashCpfPayload` | `_validar_cpf` | `field_validator('cpf'), classmethod` | `SIM: direto em app/routers/` |
| 137 | `app/schemas/membros.py` | 331 | `MeusDadosPayload` | `_parse_nasc` | `field_validator('data_nascimento', mode='before'), classmethod` | `SIM: direto em app/routers/` |
| 138 | `app/schemas/membros.py` | 370 | `MeusDadosPayload` | `_limpar_vazio` | `field_validator('cargo', 'ppg', 'lattes', 'orcid', 'passaporte', 'telefone', 'nacionalidade', 'pais_residencia', 'instituicao_exterior', 'endereco_brasil', 'cep_brasil', 'cidade_brasil', 'uf_brasil', 'endereco_exterior', 'endereco_profissional', 'data_titulacao_doutorado', 'vinculo', 'regime_vinculo', 'situacao_migratoria', 'procurador_nome', 'procurador_documento', 'procuracao_arquivo_id', 'genero', 'raca_cor', 'pcd', 'faixa_socioeconomica', 'banco', 'agencia', 'conta', 'tipo_conta_bancaria', 'carta_anuencia_brasil_arquivo_id', 'carta_anuencia_exterior_arquivo_id', mode='before'), classmethod` | `SIM: direto em app/routers/` |
| 139 | `app/schemas/membros.py` | 377 | `MeusDadosPayload` | `_validar_cpf_meus_dados` | `field_validator('cpf', mode='before'), classmethod` | `SIM: direto em app/routers/` |
| 140 | `app/schemas/membros.py` | 384 | `MeusDadosPayload` | `_normalizar_data_titulacao` | `field_validator('data_titulacao_doutorado', mode='before'), classmethod` | `SIM: direto em app/routers/` |
| 141 | `app/schemas/membros.py` | 394 | `MeusDadosPayload` | `_normalizar_cep` | `field_validator('cep_brasil'), classmethod` | `SIM: direto em app/routers/` |
| 142 | `app/schemas/membros.py` | 404 | `MeusDadosPayload` | `_normalizar_uf` | `field_validator('uf_brasil'), classmethod` | `SIM: direto em app/routers/` |
| 143 | `app/schemas/membros.py` | 414 | `MeusDadosPayload` | `_validar_vinculo` | `field_validator('vinculo'), classmethod` | `SIM: direto em app/routers/` |
| 144 | `app/schemas/membros.py` | 424 | `MeusDadosPayload` | `_validar_regime_vinculo` | `field_validator('regime_vinculo'), classmethod` | `SIM: direto em app/routers/` |
| 145 | `app/schemas/membros.py` | 434 | `MeusDadosPayload` | `_validar_genero` | `field_validator('genero'), classmethod` | `SIM: direto em app/routers/` |
| 146 | `app/schemas/membros.py` | 444 | `MeusDadosPayload` | `_validar_raca_cor` | `field_validator('raca_cor'), classmethod` | `SIM: direto em app/routers/` |
| 147 | `app/schemas/membros.py` | 454 | `MeusDadosPayload` | `_validar_faixa_socio` | `field_validator('faixa_socioeconomica'), classmethod` | `SIM: direto em app/routers/` |
| 148 | `app/schemas/membros.py` | 464 | `MeusDadosPayload` | `_validar_tipo_conta` | `field_validator('tipo_conta_bancaria'), classmethod` | `SIM: direto em app/routers/` |
| 149 | `app/schemas/membros.py` | 474 | `MeusDadosPayload` | `_validar_situacao_migratoria` | `field_validator('situacao_migratoria'), classmethod` | `SIM: direto em app/routers/` |
| 150 | `app/schemas/membros.py` | 484 | `MeusDadosPayload` | `_validar_pcd` | `field_validator('pcd'), classmethod` | `SIM: direto em app/routers/` |
| 151 | `app/schemas/mobilidade.py` | 150 | `DiagnosticoMobilidadeBase` | `validar_formato` | `field_validator('formato'), classmethod` | `SIM: via DiagnosticoMobilidadeResponse (direto em app/routers/); via DiagnosticoMobilidadeUpdate (direto em app/routers/, em app/services/)` |
| 152 | `app/schemas/mobilidade.py` | 160 | `DiagnosticoMobilidadeBase` | `normalizar_continente` | `field_validator('continente'), classmethod` | `SIM: via DiagnosticoMobilidadeResponse (direto em app/routers/); via DiagnosticoMobilidadeUpdate (direto em app/routers/, em app/services/)` |
| 153 | `app/schemas/mobilidade.py` | 177 | `DiagnosticoMobilidadeBase` | `normalizar_fluxo` | `field_validator('tipo_fluxo'), classmethod` | `SIM: via DiagnosticoMobilidadeResponse (direto em app/routers/); via DiagnosticoMobilidadeUpdate (direto em app/routers/, em app/services/)` |
| 154 | `app/schemas/mobilidade.py` | 186 | `DiagnosticoMobilidadeBase` | `derivar_brics_de_continente_e_pais` | `model_validator(mode='after')` | `SIM: via DiagnosticoMobilidadeResponse (direto em app/routers/); via DiagnosticoMobilidadeUpdate (direto em app/routers/, em app/services/)` |
| 155 | `app/schemas/mobilidade.py` | 228 | `DiagnosticoMobilidadeUpdate` | `validar_formato_upd` | `field_validator('formato'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 156 | `app/schemas/mobilidade.py` | 233 | `DiagnosticoMobilidadeUpdate` | `normalizar_continente_upd` | `field_validator('continente'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 157 | `app/schemas/mobilidade.py` | 240 | `DiagnosticoMobilidadeUpdate` | `normalizar_fluxo_upd` | `field_validator('tipo_fluxo'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 158 | `app/schemas/mobilidade.py` | 340 | `(nível de módulo)` | `normalizar_modalidade_bolsa` | `função auxiliar` | `SIM: app/schemas/mobilidade.py; BolsaMobilidadeUpdate: direto em app/routers/, em app/services/` |
| 159 | `app/schemas/mobilidade.py` | 364 | `(nível de módulo)` | `validar_regras_duracao_bolsa` | `função auxiliar` | `SIM: app/schemas/mobilidade.py; app/services/mobilidade_service.py` |
| 160 | `app/schemas/mobilidade.py` | 568 | `BolsaMobilidadeBase` | `mapear_aliases_frontend` | `model_validator(mode='before'), classmethod` | `SIM: via BolsaMobilidadeUpdate (direto em app/routers/, em app/services/); via BolsaMobilidadeCreate (direto em app/routers/, em app/services/)` |
| 161 | `app/schemas/mobilidade.py` | 608 | `BolsaMobilidadeBase` | `normalizar_janela_bolsa` | `field_validator('janela'), classmethod` | `SIM: via BolsaMobilidadeUpdate (direto em app/routers/, em app/services/); via BolsaMobilidadeCreate (direto em app/routers/, em app/services/)` |
| 162 | `app/schemas/mobilidade.py` | 620 | `BolsaMobilidadeBase` | `normalizar_situacao_selecao_bolsa` | `field_validator('situacao_selecao'), classmethod` | `SIM: via BolsaMobilidadeUpdate (direto em app/routers/, em app/services/); via BolsaMobilidadeCreate (direto em app/routers/, em app/services/)` |
| 163 | `app/schemas/mobilidade.py` | 632 | `BolsaMobilidadeBase` | `normalizar_formato_bolsa` | `field_validator('formato'), classmethod` | `SIM: via BolsaMobilidadeUpdate (direto em app/routers/, em app/services/); via BolsaMobilidadeCreate (direto em app/routers/, em app/services/)` |
| 164 | `app/schemas/mobilidade.py` | 642 | `BolsaMobilidadeBase` | `normalizar_mod` | `field_validator('modalidade'), classmethod` | `SIM: via BolsaMobilidadeUpdate (direto em app/routers/, em app/services/); via BolsaMobilidadeCreate (direto em app/routers/, em app/services/)` |
| 165 | `app/schemas/mobilidade.py` | 647 | `BolsaMobilidadeBase` | `normalizar_fluxo_bolsa` | `field_validator('tipo_fluxo'), classmethod` | `SIM: via BolsaMobilidadeUpdate (direto em app/routers/, em app/services/); via BolsaMobilidadeCreate (direto em app/routers/, em app/services/)` |
| 166 | `app/schemas/mobilidade.py` | 654 | `BolsaMobilidadeBase` | `validar_datas_e_ano` | `model_validator(mode='after')` | `SIM: via BolsaMobilidadeUpdate (direto em app/routers/, em app/services/); via BolsaMobilidadeCreate (direto em app/routers/, em app/services/)` |
| 167 | `app/schemas/mobilidade.py` | 669 | `BolsaMobilidadeBase` | `derivar_continente_brics` | `model_validator(mode='after')` | `SIM: via BolsaMobilidadeUpdate (direto em app/routers/, em app/services/); via BolsaMobilidadeCreate (direto em app/routers/, em app/services/)` |
| 168 | `app/schemas/mobilidade.py` | 681 | `BolsaMobilidadeBase` | `validar_duracao_modalidade` | `model_validator(mode='after')` | `SIM: via BolsaMobilidadeUpdate (direto em app/routers/, em app/services/); via BolsaMobilidadeCreate (direto em app/routers/, em app/services/)` |
| 169 | `app/schemas/mobilidade.py` | 690 | `BolsaMobilidadeBase` | `calcular_valor_total_anexos_vi_vii` | `model_validator(mode='after')` | `SIM: via BolsaMobilidadeUpdate (direto em app/routers/, em app/services/); via BolsaMobilidadeCreate (direto em app/routers/, em app/services/)` |
| 170 | `app/schemas/mobilidade.py` | 695 | `BolsaMobilidadeBase` | `validar_fracionamento_pvb` | `model_validator(mode='after')` | `SIM: via BolsaMobilidadeUpdate (direto em app/routers/, em app/services/); via BolsaMobilidadeCreate (direto em app/routers/, em app/services/)` |
| 171 | `app/schemas/mobilidade.py` | 711 | `BolsaMobilidadeBase` | `validar_renovacao_36_meses` | `model_validator(mode='after')` | `SIM: via BolsaMobilidadeUpdate (direto em app/routers/, em app/services/); via BolsaMobilidadeCreate (direto em app/routers/, em app/services/)` |
| 172 | `app/schemas/mobilidade.py` | 719 | `BolsaMobilidadeBase` | `calcular_intersticio` | `model_validator(mode='after')` | `SIM: via BolsaMobilidadeUpdate (direto em app/routers/, em app/services/); via BolsaMobilidadeCreate (direto em app/routers/, em app/services/)` |
| 173 | `app/schemas/mobilidade.py` | 728 | `BolsaMobilidadeBase` | `validar_retorno_60_dias` | `model_validator(mode='after')` | `SIM: via BolsaMobilidadeUpdate (direto em app/routers/, em app/services/); via BolsaMobilidadeCreate (direto em app/routers/, em app/services/)` |
| 174 | `app/schemas/mobilidade.py` | 767 | `BolsaMobilidadeCreate` | `normalizar_dados_indicacao` | `model_validator(mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 175 | `app/schemas/mobilidade.py` | 786 | `BolsaMobilidadeCreate` | `validar_email_indicacao` | `field_validator('beneficiario_email'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 176 | `app/schemas/mobilidade.py` | 851 | `BolsaMobilidadeUpdate` | `mapear_aliases_frontend` | `model_validator(mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 177 | `app/schemas/mobilidade.py` | 894 | `BolsaMobilidadeUpdate` | `normalizar_janela_upd` | `field_validator('janela'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 178 | `app/schemas/mobilidade.py` | 899 | `BolsaMobilidadeUpdate` | `normalizar_situacao_selecao_upd` | `field_validator('situacao_selecao'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 179 | `app/schemas/mobilidade.py` | 904 | `BolsaMobilidadeUpdate` | `normalizar_formato_upd` | `field_validator('formato'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 180 | `app/schemas/mobilidade.py` | 914 | `BolsaMobilidadeUpdate` | `normalizar_mod_upd` | `field_validator('modalidade'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 181 | `app/schemas/mobilidade.py` | 920 | `BolsaMobilidadeUpdate` | `validar_datas_e_duracao_update` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 182 | `app/schemas/mobilidade.py` | 942 | `BolsaMobilidadeUpdate` | `normalizar_fluxo_upd` | `field_validator('tipo_fluxo'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 183 | `app/schemas/mobilidade.py` | 1098 | `MissaoTrabalhoBase` | `validar_duracao_missao` | `field_validator('duracao_dias'), classmethod` | `SIM: via MissaoTrabalhoCreate (direto em app/routers/, em app/services/); via MissaoTrabalhoResponse (direto em app/routers/, em app/services/)` |
| 184 | `app/schemas/mobilidade.py` | 1106 | `MissaoTrabalhoBase` | `derivar_continente_brics` | `model_validator(mode='after')` | `SIM: via MissaoTrabalhoCreate (direto em app/routers/, em app/services/); via MissaoTrabalhoResponse (direto em app/routers/, em app/services/)` |
| 185 | `app/schemas/mobilidade.py` | 1112 | `MissaoTrabalhoBase` | `validar_regras_auxpe_missao` | `model_validator(mode='after')` | `SIM: via MissaoTrabalhoCreate (direto em app/routers/, em app/services/); via MissaoTrabalhoResponse (direto em app/routers/, em app/services/)` |
| 186 | `app/schemas/mobilidade.py` | 1135 | `MissaoTrabalhoBase` | `validar_nivel_alocacao_exclusivo` | `model_validator(mode='after')` | `SIM: via MissaoTrabalhoCreate (direto em app/routers/, em app/services/); via MissaoTrabalhoResponse (direto em app/routers/, em app/services/)` |
| 187 | `app/schemas/mobilidade.py` | 1149 | `MissaoTrabalhoBase` | `validar_grupo_pais_e_teto_diaria` | `model_validator(mode='after')` | `SIM: via MissaoTrabalhoCreate (direto em app/routers/, em app/services/); via MissaoTrabalhoResponse (direto em app/routers/, em app/services/)` |
| 188 | `app/schemas/mobilidade.py` | 1154 | `MissaoTrabalhoBase` | `vedar_missao_nacional_com_recurso_capes` | `model_validator(mode='after')` | `SIM: via MissaoTrabalhoCreate (direto em app/routers/, em app/services/); via MissaoTrabalhoResponse (direto em app/routers/, em app/services/)` |
| 189 | `app/schemas/mobilidade.py` | 1166 | `MissaoTrabalhoBase` | `validar_beneficiario_e_membro_comite` | `model_validator(mode='after')` | `SIM: via MissaoTrabalhoCreate (direto em app/routers/, em app/services/); via MissaoTrabalhoResponse (direto em app/routers/, em app/services/)` |
| 190 | `app/schemas/mobilidade.py` | 1225 | `MissaoTrabalhoUpdate` | `validar_duracao_missao_upd` | `field_validator('duracao_dias'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 191 | `app/schemas/mobilidade.py` | 1233 | `MissaoTrabalhoUpdate` | `validar_regras_auxpe_missao` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 192 | `app/schemas/mobilidade.py` | 1255 | `MissaoTrabalhoUpdate` | `validar_nivel_alocacao_exclusivo` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 193 | `app/schemas/mobilidade.py` | 1458 | `EditalInternoBase` | `_vazio_para_none` | `field_validator('ies_emissora', 'numero', 'tipo_fluxo', 'publico_alvo', 'vagas', 'data_publicacao', 'data_resultado', 'link', 'tema_id', 'ano', 'arquivo_id', 'criterios_merito', 'criterios_inelegibilidade', 'prazo_recurso_dias', 'data_limite_recurso', 'qtd_recursos_interpostos', 'data_resposta_recursos', 'arquivo_decisao_recursos_id', mode='before'), classmethod` | `SIM: via EditalInternoCreate (direto em app/routers/, em app/services/); via EditalInternoResponse (direto em app/routers/)` |
| 194 | `app/schemas/mobilidade.py` | 1466 | `EditalInternoBase` | `_normalizar_publico_alvo` | `field_validator('publico_alvo', mode='before'), classmethod` | `SIM: via EditalInternoCreate (direto em app/routers/, em app/services/); via EditalInternoResponse (direto em app/routers/)` |
| 195 | `app/schemas/mobilidade.py` | 1471 | `EditalInternoBase` | `_normalizar_fluxo_edital` | `field_validator('tipo_fluxo'), classmethod` | `SIM: via EditalInternoCreate (direto em app/routers/, em app/services/); via EditalInternoResponse (direto em app/routers/)` |
| 196 | `app/schemas/mobilidade.py` | 1481 | `EditalInternoBase` | `_normalizar_meios` | `field_validator('meios_divulgacao', mode='before'), classmethod` | `SIM: via EditalInternoCreate (direto em app/routers/, em app/services/); via EditalInternoResponse (direto em app/routers/)` |
| 197 | `app/schemas/mobilidade.py` | 1485 | `EditalInternoBase` | `validar_requisitos_item_16` | `model_validator(mode='after')` | `SIM: via EditalInternoCreate (direto em app/routers/, em app/services/); via EditalInternoResponse (direto em app/routers/)` |
| 198 | `app/schemas/mobilidade.py` | 1492 | `EditalInternoCreate` | `exigir_declaracao_lei_15124` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 199 | `app/schemas/mobilidade.py` | 1549 | `EditalInternoUpdate` | `_vazio_para_none_upd` | `field_validator('ies_emissora', 'numero', 'titulo', 'tipo_fluxo', 'publico_alvo', 'vagas', 'data_publicacao', 'data_resultado', 'link', 'tema_id', 'ano', 'arquivo_id', 'criterios_merito', 'criterios_inelegibilidade', 'prazo_recurso_dias', 'data_limite_recurso', 'qtd_recursos_interpostos', 'data_resposta_recursos', 'arquivo_decisao_recursos_id', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 200 | `app/schemas/mobilidade.py` | 1557 | `EditalInternoUpdate` | `_normalizar_publico_alvo_upd` | `field_validator('publico_alvo', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 201 | `app/schemas/mobilidade.py` | 1562 | `EditalInternoUpdate` | `_normalizar_fluxo_edital_upd` | `field_validator('tipo_fluxo'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 202 | `app/schemas/mobilidade.py` | 1572 | `EditalInternoUpdate` | `_normalizar_meios_upd` | `field_validator('meios_divulgacao', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 203 | `app/schemas/mobilidade.py` | 1576 | `EditalInternoUpdate` | `validar_requisitos_item_16` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 204 | `app/schemas/orcamento.py` | 144 | `OrcamentoBase` | `normalizar_orcamento` | `model_validator(mode='before'), classmethod` | `SIM: via OrcamentoCreate (direto em app/routers/, em app/services/); via OrcamentoResponse (direto em app/routers/)` |
| 205 | `app/schemas/orcamento.py` | 199 | `OrcamentoBase` | `validar_recurso_nivel_exclusivo` | `model_validator(mode='after')` | `SIM: via OrcamentoCreate (direto em app/routers/, em app/services/); via OrcamentoResponse (direto em app/routers/)` |
| 206 | `app/schemas/orcamento.py` | 226 | `OrcamentoCreate` | `validar_rubrica_oficial` | `field_validator('rubrica'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 207 | `app/schemas/orcamento.py` | 239 | `OrcamentoCreate` | `validar_instrumento_por_nivel` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 208 | `app/schemas/orcamento.py` | 287 | `OrcamentoUpdate` | `validar_rubrica_oficial` | `field_validator('rubrica'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 209 | `app/schemas/orcamento.py` | 300 | `OrcamentoUpdate` | `validar_instrumento_por_nivel` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 210 | `app/schemas/orcamento.py` | 477 | `RegistrarDespesaPayload` | `vedar_capital_e_bolsa_em_custeio` | `model_validator(mode='after')` | `SIM: direto em app/routers/` |
| 211 | `app/schemas/orcamento.py` | 493 | `RegistrarDespesaPayload` | `validar_subrubrica_e_justificativa` | `model_validator(mode='after')` | `SIM: direto em app/routers/` |
| 212 | `app/schemas/orcamento.py` | 510 | `RegistrarDespesaPayload` | `validar_checklist_vedacoes` | `model_validator(mode='after')` | `SIM: direto em app/routers/` |
| 213 | `app/schemas/orcamento.py` | 524 | `RegistrarDespesaPayload` | `vedar_transferencia_mesmo_titular` | `model_validator(mode='after')` | `SIM: direto em app/routers/` |
| 214 | `app/schemas/orcamento.py` | 731 | `ContrapartidaCreate` | `normalizar_ies_contrapartida` | `model_validator(mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 215 | `app/schemas/orcamento.py` | 796 | `FapCreate` | `normalizar_itens_fomentados` | `field_validator('itens_fomentados', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 216 | `app/schemas/orcamento.py` | 864 | `BolsaCotaBase` | `_vazio_para_none` | `field_validator('ano', 'duracao_meses', 'quantidade', 'valor_unitario', 'valor_total', 'valor_original_aprovado', mode='before'), classmethod` | `SIM: via BolsaCotaCreate (direto em app/routers/, em app/services/); via BolsaCotaResponse (direto em app/routers/)` |
| 217 | `app/schemas/pedidos.py` | 120 | `(nível de módulo)` | `validar_regras_duracao_capes` | `função auxiliar` | `VALIDADOR_ÓRFÃO: app/schemas/pedidos.py` |
| 218 | `app/schemas/pedidos.py` | 238 | `(nível de módulo)` | `validar_payload_pedido_bolsa` | `função auxiliar` | `SIM: app/schemas/colecoes_onda0.py; app/schemas/pedidos.py` |
| 219 | `app/schemas/pedidos.py` | 290 | `SolicitacaoBolsaPayload` | `validar_vigencia_capes` | `model_validator(mode='after')` | `VALIDADOR_ÓRFÃO: sem uso` |
| 220 | `app/schemas/pedidos.py` | 322 | `PedidoGenericoPayload` | `validar_regras_bolsa` | `model_validator(mode='after')` | `VALIDADOR_ÓRFÃO: sem uso` |
| 221 | `app/schemas/planejamento.py` | 101 | `TemaBase` | `_tratar_coordenador_cpf` | `field_validator('coordenador_cpf'), classmethod` | `SIM: via TemaCreate (direto em app/routers/, em app/services/); via TemaResponse (direto em app/routers/, via TemaComPlanosResponse (direto em app/routers/))` |
| 222 | `app/schemas/planejamento.py` | 106 | `TemaBase` | `sincronizar_coordenador` | `model_validator(mode='before'), classmethod` | `SIM: via TemaCreate (direto em app/routers/, em app/services/); via TemaResponse (direto em app/routers/, via TemaComPlanosResponse (direto em app/routers/))` |
| 223 | `app/schemas/planejamento.py` | 118 | `TemaBase` | `normalizar_ods` | `field_validator('ods', mode='before'), classmethod` | `SIM: via TemaCreate (direto em app/routers/, em app/services/); via TemaResponse (direto em app/routers/, via TemaComPlanosResponse (direto em app/routers/))` |
| 224 | `app/schemas/planejamento.py` | 126 | `TemaBase` | `normalizar_listas_str` | `field_validator('politicas', 'grandes_areas', 'ies_participantes', mode='before'), classmethod` | `SIM: via TemaCreate (direto em app/routers/, em app/services/); via TemaResponse (direto em app/routers/, via TemaComPlanosResponse (direto em app/routers/))` |
| 225 | `app/schemas/planejamento.py` | 133 | `TemaBase` | `validar_vinculo_coordenador_tema` | `model_validator(mode='after')` | `SIM: via TemaCreate (direto em app/routers/, em app/services/); via TemaResponse (direto em app/routers/, via TemaComPlanosResponse (direto em app/routers/))` |
| 226 | `app/schemas/planejamento.py` | 154 | `TemaCreate` | `validar_vinculo_ods_ou_politica` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 227 | `app/schemas/planejamento.py` | 183 | `TemaUpdate` | `_tratar_coordenador_cpf` | `field_validator('coordenador_cpf'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 228 | `app/schemas/planejamento.py` | 190 | `TemaUpdate` | `validar_vinculo_coordenador_tema` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 229 | `app/schemas/planejamento.py` | 218 | `TemaResponse` | `_tratar_coordenador_cpf` | `field_validator('coordenador_cpf', mode='before'), classmethod` | `SIM: direto em app/routers/; via TemaComPlanosResponse (direto em app/routers/)` |
| 230 | `app/schemas/planejamento.py` | 299 | `PlanoAcaoBase` | `parsear_datas_plano` | `field_validator('data_inicio', 'data_fim', 'prazo', mode='before'), classmethod` | `SIM: via PlanoAcaoResponse (direto em app/routers/, via TemaComPlanosResponse (direto em app/routers/)); via PlanoAcaoCreate (direto em app/routers/, em app/services/)` |
| 231 | `app/schemas/planejamento.py` | 318 | `PlanoAcaoBase` | `limpar_vazios_opcionais` | `field_validator('numero', 'orcamento', 'meta_1_ano', 'meta_2_ano', 'meta_3_ano', 'meta_5_ano', 'valor_atingido_1_ano', 'valor_atingido_2_ano', 'valor_atingido_3_ano', 'valor_atingido_5_ano', 'arquivo_id', 'marco_ano_avaliacao', mode='before'), classmethod` | `SIM: via PlanoAcaoResponse (direto em app/routers/, via TemaComPlanosResponse (direto em app/routers/)); via PlanoAcaoCreate (direto em app/routers/, em app/services/)` |
| 232 | `app/schemas/planejamento.py` | 323 | `PlanoAcaoBase` | `normalizar_progresso_base` | `field_validator('progresso', mode='before'), classmethod` | `SIM: via PlanoAcaoResponse (direto em app/routers/, via TemaComPlanosResponse (direto em app/routers/)); via PlanoAcaoCreate (direto em app/routers/, em app/services/)` |
| 233 | `app/schemas/planejamento.py` | 330 | `PlanoAcaoBase` | `validar_marco_base` | `field_validator('marco_ano_avaliacao'), classmethod` | `SIM: via PlanoAcaoResponse (direto em app/routers/, via TemaComPlanosResponse (direto em app/routers/)); via PlanoAcaoCreate (direto em app/routers/, em app/services/)` |
| 234 | `app/schemas/planejamento.py` | 335 | `PlanoAcaoBase` | `normalizar_ods_plano` | `field_validator('ods', mode='before'), classmethod` | `SIM: via PlanoAcaoResponse (direto em app/routers/, via TemaComPlanosResponse (direto em app/routers/)); via PlanoAcaoCreate (direto em app/routers/, em app/services/)` |
| 235 | `app/schemas/planejamento.py` | 343 | `PlanoAcaoBase` | `normalizar_politicas_plano` | `field_validator('politicas', mode='before'), classmethod` | `SIM: via PlanoAcaoResponse (direto em app/routers/, via TemaComPlanosResponse (direto em app/routers/)); via PlanoAcaoCreate (direto em app/routers/, em app/services/)` |
| 236 | `app/schemas/planejamento.py` | 429 | `PlanoAcaoCreate` | `sincronizar_tema_nome` | `model_validator(mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 237 | `app/schemas/planejamento.py` | 435 | `PlanoAcaoCreate` | `validar_plano_create` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 238 | `app/schemas/planejamento.py` | 480 | `PlanoAcaoUpdate` | `parsear_datas_update` | `field_validator('data_inicio', 'data_fim', 'prazo', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 239 | `app/schemas/planejamento.py` | 500 | `PlanoAcaoUpdate` | `limpar_vazios_update` | `field_validator('numero', 'progresso', 'orcamento', 'meta_1_ano', 'meta_2_ano', 'meta_3_ano', 'meta_5_ano', 'valor_atingido_1_ano', 'valor_atingido_2_ano', 'valor_atingido_3_ano', 'valor_atingido_5_ano', 'arquivo_id', 'marco_ano_avaliacao', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 240 | `app/schemas/planejamento.py` | 505 | `PlanoAcaoUpdate` | `normalizar_listas_update` | `field_validator('ods', 'politicas', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 241 | `app/schemas/planejamento.py` | 516 | `PlanoAcaoUpdate` | `validar_marco_update` | `field_validator('marco_ano_avaliacao'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 242 | `app/schemas/planejamento.py` | 521 | `PlanoAcaoUpdate` | `validar_progresso_0_100` | `field_validator('progresso'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 243 | `app/schemas/planejamento.py` | 527 | `PlanoAcaoUpdate` | `validar_plano_update` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 244 | `app/schemas/planejamento.py` | 549 | `PlanoAcaoResponse` | `calcular_alerta_80` | `model_validator(mode='after')` | `SIM: direto em app/routers/; via TemaComPlanosResponse (direto em app/routers/)` |
| 245 | `app/schemas/planejamento.py` | 659 | `PlanoAcaoPeiBase` | `normalizar_arquivo_alias` | `model_validator(mode='before'), classmethod` | `SIM: via PlanoAcaoPeiResponse (direto em app/routers/); via PlanoAcaoPeiCreate (direto em app/routers/, em app/services/)` |
| 246 | `app/schemas/planejamento.py` | 667 | `PlanoAcaoPeiBase` | `normalizar_data_envio` | `field_validator('data_envio', mode='before'), classmethod` | `SIM: via PlanoAcaoPeiResponse (direto em app/routers/); via PlanoAcaoPeiCreate (direto em app/routers/, em app/services/)` |
| 247 | `app/schemas/planejamento.py` | 673 | `PlanoAcaoPeiCreate` | `validar_regras_criacao` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 248 | `app/schemas/planejamento.py` | 696 | `PlanoAcaoPeiUpdate` | `normalizar_data_envio_upd` | `field_validator('data_envio', mode='before'), classmethod` | `SIM: direto em app/routers/` |
| 249 | `app/schemas/planejamento.py` | 700 | `PlanoAcaoPeiUpdate` | `validar_regras_atualizacao` | `model_validator(mode='after')` | `SIM: direto em app/routers/` |
| 250 | `app/schemas/planejamento.py` | 750 | `TemaPpgBase` | `normalizar_nota` | `field_validator('nota', mode='before'), classmethod` | `SIM: via TemaPpgCreate (direto em app/routers/, em app/services/); via TemaPpgResponse (direto em app/routers/)` |
| 251 | `app/schemas/planejamento.py` | 764 | `TemaPpgBase` | `validar_elegibilidade_ppg_faq_iii` | `model_validator(mode='after')` | `SIM: via TemaPpgCreate (direto em app/routers/, em app/services/); via TemaPpgResponse (direto em app/routers/)` |
| 252 | `app/schemas/planejamento.py` | 804 | `TemaPpgBase` | `derivar_idhm_por_municipio` | `model_validator(mode='after')` | `SIM: via TemaPpgCreate (direto em app/routers/, em app/services/); via TemaPpgResponse (direto em app/routers/)` |
| 253 | `app/schemas/planejamento.py` | 821 | `TemaPpgCreate` | `validar_texto_obrigatorio` | `field_validator('tema_nome', 'ies', 'codigo_ppg', 'nome_ppg'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 254 | `app/schemas/planejamento.py` | 943 | `ProjetoBase` | `parsear_datas_projeto` | `field_validator('data_titulacao_doutorado', 'vigencia_inicio', 'vigencia_fim', mode='before'), classmethod` | `SIM: via ProjetoCreate (direto em app/routers/, em app/services/); via ProjetoResponse (direto em app/routers/)` |
| 255 | `app/schemas/planejamento.py` | 955 | `ProjetoBase` | `limpar_vazios_projeto` | `field_validator('coordenador_beneficiario_id', 'regime_vinculo', 'ppg_vinculado', 'numero_auxpe', 'arquivo_id', mode='before'), classmethod` | `SIM: via ProjetoCreate (direto em app/routers/, em app/services/); via ProjetoResponse (direto em app/routers/)` |
| 256 | `app/schemas/planejamento.py` | 960 | `ProjetoBase` | `validar_status_projeto` | `field_validator('status', mode='before'), classmethod` | `SIM: via ProjetoCreate (direto em app/routers/, em app/services/); via ProjetoResponse (direto em app/routers/)` |
| 257 | `app/schemas/planejamento.py` | 965 | `ProjetoBase` | `_tratar_coordenador_cpf` | `field_validator('coordenador_cpf'), classmethod` | `SIM: via ProjetoCreate (direto em app/routers/, em app/services/); via ProjetoResponse (direto em app/routers/)` |
| 258 | `app/schemas/planejamento.py` | 970 | `ProjetoBase` | `normalizar_aliases_projeto` | `model_validator(mode='before'), classmethod` | `SIM: via ProjetoCreate (direto em app/routers/, em app/services/); via ProjetoResponse (direto em app/routers/)` |
| 259 | `app/schemas/planejamento.py` | 987 | `ProjetoCreate` | `validar_elegibilidade_coordenador_anexo_x` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 260 | `app/schemas/planejamento.py` | 1018 | `ProjetoUpdate` | `parsear_datas_projeto_update` | `field_validator('data_titulacao_doutorado', 'vigencia_inicio', 'vigencia_fim', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 261 | `app/schemas/planejamento.py` | 1030 | `ProjetoUpdate` | `limpar_vazios_projeto_update` | `field_validator('coordenador_beneficiario_id', 'regime_vinculo', 'ppg_vinculado', 'numero_auxpe', 'arquivo_id', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 262 | `app/schemas/planejamento.py` | 1035 | `ProjetoUpdate` | `validar_status_projeto_update` | `field_validator('status', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 263 | `app/schemas/planejamento.py` | 1040 | `ProjetoUpdate` | `_tratar_coordenador_cpf` | `field_validator('coordenador_cpf'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 264 | `app/schemas/planejamento.py` | 1045 | `ProjetoUpdate` | `normalizar_aliases_projeto` | `model_validator(mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 265 | `app/schemas/planejamento.py` | 1061 | `ProjetoUpdate` | `validar_elegibilidade_coordenador_anexo_x` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 266 | `app/schemas/planejamento.py` | 1075 | `ProjetoResponse` | `validar_status_projeto_resp` | `field_validator('status', mode='before'), classmethod` | `SIM: direto em app/routers/` |
| 267 | `app/schemas/planejamento.py` | 1082 | `ProjetoResponse` | `_tratar_coordenador_cpf` | `field_validator('coordenador_cpf', mode='before'), classmethod` | `SIM: direto em app/routers/` |
| 268 | `app/schemas/planejamento.py` | 1086 | `ProjetoResponse` | `preencher_tema_alias` | `model_validator(mode='after')` | `SIM: direto em app/routers/` |
| 269 | `app/schemas/producoes.py` | 93 | `(nível de módulo)` | `validar_cotas_producao_anexo_ii` | `função auxiliar` | `SERVICE: app/services/producoes_service.py` |
| 270 | `app/schemas/producoes.py` | 225 | `ProducaoIntelectualBase` | `_vazio_para_none_prod` | `field_validator('tipo_manual', 'subtipo', 'pais_veiculo', 'texto_credito_capes', 'ppg_id', 'ano', 'arquivo_id', mode='before'), classmethod` | `SIM: via ProducaoIntelectualResponse (direto em app/routers/); via ProducaoIntelectualCreate (direto em app/routers/, em app/services/)` |
| 271 | `app/schemas/producoes.py` | 232 | `ProducaoIntelectualBase` | `normalizar_fase` | `field_validator('fase_projeto', mode='before'), classmethod` | `SIM: via ProducaoIntelectualResponse (direto em app/routers/); via ProducaoIntelectualCreate (direto em app/routers/, em app/services/)` |
| 272 | `app/schemas/producoes.py` | 239 | `ProducaoIntelectualBase` | `normalizar_categoria` | `field_validator('categoria', mode='before'), classmethod` | `SIM: via ProducaoIntelectualResponse (direto em app/routers/); via ProducaoIntelectualCreate (direto em app/routers/, em app/services/)` |
| 273 | `app/schemas/producoes.py` | 245 | `ProducaoIntelectualBase` | `validar_tipo_subtipo_manual` | `model_validator(mode='after')` | `SIM: via ProducaoIntelectualResponse (direto em app/routers/); via ProducaoIntelectualCreate (direto em app/routers/, em app/services/)` |
| 274 | `app/schemas/producoes.py` | 252 | `ProducaoIntelectualCreate` | `validar_cotas_producao_anexo_ii` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 275 | `app/schemas/producoes.py` | 290 | `ProducaoIntelectualUpdate` | `_vazio_para_none_upd` | `field_validator('tipo_manual', 'subtipo', 'pais_veiculo', 'texto_credito_capes', 'ppg_id', 'ano', 'arquivo_id', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 276 | `app/schemas/producoes.py` | 296 | `ProducaoIntelectualUpdate` | `validar_tipo_subtipo_manual` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 277 | `app/schemas/producoes.py` | 522 | `PropriedadeIntelectualBase` | `_vazio_para_none` | `field_validator('data_deposito', 'data_comunicacao_capes', 'data_comunicacao_licenciamento', 'ano', 'arquivo_id', mode='before'), classmethod` | `SIM: via PropriedadeIntelectualCreate (direto em app/routers/, em app/services/)` |
| 278 | `app/schemas/producoes.py` | 528 | `PropriedadeIntelectualBase` | `validar_regras_pi_item_29_3` | `model_validator(mode='after')` | `SIM: via PropriedadeIntelectualCreate (direto em app/routers/, em app/services/)` |
| 279 | `app/schemas/producoes.py` | 573 | `PropriedadeIntelectualUpdate` | `_vazio_para_none_upd` | `field_validator('data_deposito', 'data_comunicacao_capes', 'data_comunicacao_licenciamento', 'ano', 'arquivo_id', mode='before'), classmethod` | `SIM: direto em app/routers/; em app/services/` |
| 280 | `app/schemas/producoes.py` | 579 | `PropriedadeIntelectualUpdate` | `validar_regras_pi_item_29_3` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |
| 281 | `app/schemas/relatorios.py` | 311 | `RelatorioPrestacaoContasCreate` | `normalizar_aliases` | `model_validator(mode='before'), classmethod` | `SIM: direto em app/routers/` |
| 282 | `app/schemas/relatorios.py` | 315 | `RelatorioPrestacaoContasCreate` | `exigir_justificativa_abaixo_80` | `model_validator(mode='after')` | `SIM: direto em app/routers/` |
| 283 | `app/schemas/relatorios.py` | 342 | `RelatorioPrestacaoContasUpdate` | `normalizar_aliases` | `model_validator(mode='before'), classmethod` | `SIM: direto em app/routers/` |
| 284 | `app/schemas/relatorios.py` | 420 | `EnvioRelatorioPayload` | `bloquear_envio_sem_80_ou_justificativa` | `model_validator(mode='after')` | `SIM: direto em app/routers/; em app/services/` |

## 0.3 Inventário de Símbolos Públicos em `app/services/*`
- **Total de arquivos em `app/services/` analisados:** 35
- **Total de símbolos públicos (funções e classes sem prefixo `_`):** 376
- **Funções/Símbolos sem chamadores externos nem internos (`FUNÇÃO_NÃO_UTILIZADA`):** 2

### 0.3.1 Símbolos Públicos sem Chamadores (`FUNÇÃO_NÃO_UTILIZADA`)
| Arquivo | Linha | Símbolo | Tipo | Classificação |
|---|---:|---|---|---|
| `app/services/cooperacao_service.py` | 551 | `calcular_limite_global_rede` | `def` | `FUNÇÃO_NÃO_UTILIZADA` |
| `app/services/membros_repo.py` | 170 | `redes_do_email` | `def` | `FUNÇÃO_NÃO_UTILIZADA` |

### 0.3.2 Lista Integral de Todos os 376 Símbolos Públicos em `app/services/*`
| # | Arquivo | Linha | Tipo | Símbolo | Chamadores Externos | Uso Intra-Arquivo? | Destino / Observação |
|---:|---|---:|---|---|---:|---|---|
| 1 | `app/services/auth_service.py` | 23 | `def` | `autenticar_google` | 1 | `False` | `app/routers/auth.py` |
| 2 | `app/services/auth_service.py` | 98 | `def` | `autenticar_admin` | 1 | `False` | `app/routers/auth.py` |
| 3 | `app/services/auth_service.py` | 182 | `def` | `simular_papel_dev` | 1 | `False` | `app/routers/auth.py` |
| 4 | `app/services/auth_service.py` | 281 | `def` | `resolver_sessao_membro` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 5 | `app/services/auth_service.py` | 389 | `def` | `obter_perfil_atual` | 1 | `False` | `app/routers/auth.py` |
| 6 | `app/services/auth_service.py` | 406 | `def` | `listar_minhas_redes` | 2 | `False` | `app/routers/auth.py, app/routers/functions.py` |
| 7 | `app/services/beneficiarios_service.py` | 49 | `def` | `separar_documento_beneficiario` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 8 | `app/services/beneficiarios_service.py` | 63 | `def` | `mascarar_cpf_se_numerico` | 1 | `False` | `app/services/hooks/pedido_hooks.py` |
| 9 | `app/services/beneficiarios_service.py` | 76 | `def` | `tema_valido_na_rede` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 10 | `app/services/beneficiarios_service.py` | 88 | `def` | `garantir_acesso_beneficiario_rede` | 2 | `True` | `app/services/hooks/pedido_hooks.py, app/services/membros_service.py` |
| 11 | `app/services/beneficiarios_service.py` | 150 | `def` | `localizar_ou_criar_beneficiario` | 2 | `False` | `app/services/hooks/pedido_hooks.py, app/services/mobilidade_service.py` |
| 12 | `app/services/beneficiarios_service.py` | 260 | `def` | `calcular_cadastro_completo` | 1 | `False` | `app/services/membros_service.py` |
| 13 | `app/services/beneficiarios_service.py` | 339 | `def` | `enriquecer_beneficiarios` | 1 | `False` | `app/routers/colecoes_relacionais.py` |
| 14 | `app/services/beneficiarios_service.py` | 586 | `def` | `enviar_lembrete_meus_dados` | 1 | `False` | `app/routers/membros.py` |
| 15 | `app/services/casa_service.py` | 40 | `def` | `formatar_evento_response` | 1 | `True` | `app/routers/casa.py` |
| 16 | `app/services/casa_service.py` | 64 | `def` | `listar_eventos` | 1 | `False` | `app/routers/casa.py` |
| 17 | `app/services/casa_service.py` | 91 | `def` | `obter_evento` | 1 | `True` | `app/routers/casa.py` |
| 18 | `app/services/casa_service.py` | 109 | `def` | `criar_evento` | 1 | `False` | `app/routers/casa.py` |
| 19 | `app/services/casa_service.py` | 133 | `def` | `atualizar_evento` | 1 | `False` | `app/routers/casa.py` |
| 20 | `app/services/casa_service.py` | 166 | `def` | `remover_evento` | 1 | `False` | `app/routers/casa.py` |
| 21 | `app/services/casa_service.py` | 174 | `def` | `obter_estatisticas_eventos` | 1 | `False` | `app/routers/casa.py` |
| 22 | `app/services/casa_service.py` | 219 | `def` | `formatar_presenca_response` | 1 | `True` | `app/routers/casa.py` |
| 23 | `app/services/casa_service.py` | 283 | `def` | `listar_presencas` | 1 | `False` | `app/routers/casa.py` |
| 24 | `app/services/casa_service.py` | 345 | `def` | `obter_presenca` | 1 | `True` | `app/routers/casa.py` |
| 25 | `app/services/casa_service.py` | 363 | `def` | `criar_presenca` | 1 | `False` | `app/routers/casa.py` |
| 26 | `app/services/casa_service.py` | 392 | `def` | `atualizar_presenca` | 1 | `False` | `app/routers/casa.py` |
| 27 | `app/services/casa_service.py` | 431 | `def` | `remover_presenca` | 1 | `False` | `app/routers/casa.py` |
| 28 | `app/services/casa_service.py` | 439 | `def` | `contabilizar_estrangeiros` | 1 | `False` | `app/routers/casa.py` |
| 29 | `app/services/casa_service.py` | 508 | `def` | `listar_acolhimento` | 1 | `False` | `app/routers/casa.py` |
| 30 | `app/services/casa_service.py` | 523 | `def` | `obter_acolhimento` | 1 | `True` | `app/routers/casa.py` |
| 31 | `app/services/casa_service.py` | 541 | `def` | `criar_acolhimento` | 1 | `False` | `app/routers/casa.py` |
| 32 | `app/services/casa_service.py` | 561 | `def` | `atualizar_acolhimento` | 1 | `False` | `app/routers/casa.py` |
| 33 | `app/services/casa_service.py` | 591 | `def` | `remover_acolhimento` | 1 | `False` | `app/routers/casa.py` |
| 34 | `app/services/configuracao_service.py` | 14 | `def` | `obter_ou_criar` | 1 | `True` | `app/routers/configuracoes.py` |
| 35 | `app/services/configuracao_service.py` | 31 | `def` | `atualizar` | 3 | `False` | `app/routers/configuracoes.py, app/services/hooks/pedido_hooks.py, app/tasks/cron/prestacao_pendente.py` |
| 36 | `app/services/cooperacao_service.py` | 61 | `def` | `listar_acordos` | 1 | `False` | `app/routers/cooperacao.py` |
| 37 | `app/services/cooperacao_service.py` | 89 | `def` | `obter_acordo` | 1 | `True` | `app/routers/cooperacao.py` |
| 38 | `app/services/cooperacao_service.py` | 107 | `def` | `acordo_e_cotutela` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 39 | `app/services/cooperacao_service.py` | 113 | `def` | `preencher_cotutela_do_acordo` | 1 | `False` | `app/routers/cooperacao.py` |
| 40 | `app/services/cooperacao_service.py` | 202 | `def` | `criar_acordo` | 1 | `False` | `app/routers/cooperacao.py` |
| 41 | `app/services/cooperacao_service.py` | 249 | `def` | `atualizar_acordo` | 1 | `False` | `app/routers/cooperacao.py` |
| 42 | `app/services/cooperacao_service.py` | 282 | `def` | `deletar_acordo` | 1 | `False` | `app/routers/cooperacao.py` |
| 43 | `app/services/cooperacao_service.py` | 289 | `def` | `obter_estatisticas_acordos` | 1 | `False` | `app/routers/cooperacao.py` |
| 44 | `app/services/cooperacao_service.py` | 331 | `def` | `listar_cotutelas` | 1 | `False` | `app/routers/cooperacao.py` |
| 45 | `app/services/cooperacao_service.py` | 361 | `def` | `obter_cotutela` | 1 | `True` | `app/routers/cooperacao.py` |
| 46 | `app/services/cooperacao_service.py` | 379 | `def` | `criar_cotutela` | 1 | `False` | `app/routers/cooperacao.py` |
| 47 | `app/services/cooperacao_service.py` | 408 | `def` | `atualizar_cotutela` | 1 | `False` | `app/routers/cooperacao.py` |
| 48 | `app/services/cooperacao_service.py` | 428 | `def` | `deletar_cotutela` | 1 | `False` | `app/routers/cooperacao.py` |
| 49 | `app/services/cooperacao_service.py` | 435 | `def` | `obter_resumo_cotutelas` | 1 | `False` | `app/routers/cooperacao.py` |
| 50 | `app/services/cooperacao_service.py` | 551 | `def` | `calcular_limite_global_rede` | 0 | `False` | `FUNÇÃO_NÃO_UTILIZADA` |
| 51 | `app/services/cooperacao_service.py` | 577 | `def` | `listar_bancas` | 1 | `False` | `app/routers/cooperacao.py` |
| 52 | `app/services/cooperacao_service.py` | 599 | `def` | `obter_banca` | 1 | `True` | `app/routers/cooperacao.py` |
| 53 | `app/services/cooperacao_service.py` | 613 | `def` | `criar_banca` | 1 | `False` | `app/routers/cooperacao.py` |
| 54 | `app/services/cooperacao_service.py` | 647 | `def` | `atualizar_banca` | 1 | `False` | `app/routers/cooperacao.py` |
| 55 | `app/services/cooperacao_service.py` | 671 | `def` | `deletar_banca` | 1 | `False` | `app/routers/cooperacao.py` |
| 56 | `app/services/cooperacao_service.py` | 680 | `def` | `formatar_projeto_cooperacao_response` | 1 | `True` | `app/routers/cooperacao.py` |
| 57 | `app/services/cooperacao_service.py` | 717 | `def` | `listar_projetos_cooperacao` | 1 | `False` | `app/routers/cooperacao.py` |
| 58 | `app/services/cooperacao_service.py` | 749 | `def` | `obter_projeto_cooperacao` | 1 | `True` | `app/routers/cooperacao.py` |
| 59 | `app/services/cooperacao_service.py` | 768 | `def` | `criar_projeto_cooperacao` | 1 | `False` | `app/routers/cooperacao.py` |
| 60 | `app/services/cooperacao_service.py` | 805 | `def` | `atualizar_projeto_cooperacao` | 1 | `False` | `app/routers/cooperacao.py` |
| 61 | `app/services/cooperacao_service.py` | 846 | `def` | `remover_projeto_cooperacao` | 1 | `False` | `app/routers/cooperacao.py` |
| 62 | `app/services/cooperacao_service.py` | 853 | `def` | `obter_estatisticas_projetos_cooperacao` | 1 | `False` | `app/routers/cooperacao.py` |
| 63 | `app/services/cooperacao_service.py` | 898 | `def` | `listar_redes_internacionais` | 1 | `True` | `app/routers/cooperacao.py` |
| 64 | `app/services/cooperacao_service.py` | 912 | `def` | `obter_rede_internacional` | 1 | `True` | `app/routers/cooperacao.py` |
| 65 | `app/services/cooperacao_service.py` | 926 | `def` | `criar_rede_internacional` | 1 | `False` | `app/routers/cooperacao.py` |
| 66 | `app/services/cooperacao_service.py` | 959 | `def` | `atualizar_rede_internacional` | 1 | `False` | `app/routers/cooperacao.py` |
| 67 | `app/services/cooperacao_service.py` | 981 | `def` | `remover_rede_internacional` | 1 | `False` | `app/routers/cooperacao.py` |
| 68 | `app/services/cooperacao_service.py` | 987 | `def` | `obter_estatisticas_redes_internacionais` | 1 | `False` | `app/routers/cooperacao.py` |
| 69 | `app/services/cooperacao_service.py` | 1020 | `def` | `listar_visibilidade_internacional` | 1 | `True` | `app/routers/cooperacao.py` |
| 70 | `app/services/cooperacao_service.py` | 1042 | `def` | `obter_visibilidade_internacional` | 1 | `True` | `app/routers/cooperacao.py` |
| 71 | `app/services/cooperacao_service.py` | 1061 | `def` | `criar_visibilidade_internacional` | 1 | `False` | `app/routers/cooperacao.py` |
| 72 | `app/services/cooperacao_service.py` | 1098 | `def` | `atualizar_visibilidade_internacional` | 1 | `False` | `app/routers/cooperacao.py` |
| 73 | `app/services/cooperacao_service.py` | 1122 | `def` | `remover_visibilidade_internacional` | 1 | `False` | `app/routers/cooperacao.py` |
| 74 | `app/services/cooperacao_service.py` | 1128 | `def` | `obter_estatisticas_visibilidade_internacional` | 1 | `False` | `app/routers/cooperacao.py` |
| 75 | `app/services/curriculo_service.py` | 32 | `def` | `listar_disciplinas` | 1 | `False` | `app/routers/curriculo.py` |
| 76 | `app/services/curriculo_service.py` | 59 | `def` | `obter_disciplina` | 1 | `True` | `app/routers/curriculo.py` |
| 77 | `app/services/curriculo_service.py` | 77 | `def` | `criar_disciplina` | 1 | `False` | `app/routers/curriculo.py` |
| 78 | `app/services/curriculo_service.py` | 99 | `def` | `atualizar_disciplina` | 1 | `False` | `app/routers/curriculo.py` |
| 79 | `app/services/curriculo_service.py` | 118 | `def` | `remover_disciplina` | 1 | `False` | `app/routers/curriculo.py` |
| 80 | `app/services/curriculo_service.py` | 129 | `def` | `calcular_media_matriculados` | 1 | `True` | `app/routers/curriculo.py` |
| 81 | `app/services/curriculo_service.py` | 215 | `def` | `formatar_iniciativa_response` | 1 | `True` | `app/routers/curriculo.py` |
| 82 | `app/services/curriculo_service.py` | 243 | `def` | `listar_iniciativas` | 1 | `False` | `app/routers/curriculo.py` |
| 83 | `app/services/curriculo_service.py` | 270 | `def` | `obter_iniciativa` | 1 | `True` | `app/routers/curriculo.py` |
| 84 | `app/services/curriculo_service.py` | 288 | `def` | `criar_iniciativa` | 1 | `False` | `app/routers/curriculo.py` |
| 85 | `app/services/curriculo_service.py` | 314 | `def` | `atualizar_iniciativa` | 1 | `False` | `app/routers/curriculo.py` |
| 86 | `app/services/curriculo_service.py` | 336 | `def` | `remover_iniciativa` | 1 | `False` | `app/routers/curriculo.py` |
| 87 | `app/services/curriculo_service.py` | 344 | `def` | `obter_estatisticas_iniciativas` | 1 | `False` | `app/routers/curriculo.py` |
| 88 | `app/services/diagnostico_service.py` | 41 | `def` | `listar_diagnosticos` | 1 | `False` | `app/routers/mobilidade.py` |
| 89 | `app/services/diagnostico_service.py` | 51 | `def` | `obter_diagnostico` | 3 | `True` | `app/routers/diagnostico.py, app/routers/mobilidade.py, app/services/mobilidade_service.py` |
| 90 | `app/services/diagnostico_service.py` | 118 | `def` | `salvar_diagnostico` | 2 | `False` | `app/routers/diagnostico.py, app/routers/functions.py` |
| 91 | `app/services/diagnostico_service.py` | 158 | `def` | `submeter_diagnostico` | 1 | `False` | `app/routers/diagnostico.py` |
| 92 | `app/services/diagnostico_service.py` | 170 | `def` | `atualizar_diagnostico` | 2 | `False` | `app/routers/diagnostico.py, app/routers/mobilidade.py` |
| 93 | `app/services/diagnostico_service.py` | 208 | `def` | `listar_governanca` | 1 | `False` | `app/routers/diagnostico.py` |
| 94 | `app/services/diagnostico_service.py` | 225 | `def` | `obter_governanca` | 1 | `True` | `app/routers/diagnostico.py` |
| 95 | `app/services/diagnostico_service.py` | 242 | `def` | `salvar_governanca` | 1 | `False` | `app/routers/diagnostico.py` |
| 96 | `app/services/diagnostico_service.py` | 280 | `def` | `atualizar_governanca` | 1 | `False` | `app/routers/diagnostico.py` |
| 97 | `app/services/diagnostico_service.py` | 294 | `def` | `semear_governanca` | 2 | `False` | `app/routers/diagnostico.py, app/routers/functions.py` |
| 98 | `app/services/diagnostico_service.py` | 360 | `def` | `salvar_diagnostico_swot` | 2 | `False` | `app/routers/diagnostico.py, app/routers/functions.py` |
| 99 | `app/services/diagnostico_service.py` | 447 | `def` | `validar_composicao_diagnostico` | 1 | `False` | `app/routers/diagnostico.py` |
| 100 | `app/services/diagnostico_service.py` | 506 | `def` | `validar_notas_ppg_rede` | 1 | `False` | `app/routers/diagnostico.py` |
| 101 | `app/services/diagnostico_service.py` | 579 | `def` | `obter_progresso_diagnostico` | 1 | `False` | `app/routers/diagnostico.py` |
| 102 | `app/services/email_service.py` | 55 | `async def` | `send_email_async` | 1 | `False` | `app/tasks/monitoring/monitoramento_prazos.py` |
| 103 | `app/services/email_service.py` | 133 | `def` | `send_email` | 7 | `False` | `app/services/hooks/pedido_hooks.py, app/tasks/cron/beneficiario_ficha.py, app/services/beneficiarios_service.py, app/services/membros_service.py, app/services/mobilidade_service.py, app/services/notificacao_service.py, app/services/redes_service.py` |
| 104 | `app/services/email_service.py` | 163 | `def` | `gerar_template_alerta_prazo` | 1 | `False` | `app/tasks/monitoring/monitoramento_prazos.py` |
| 105 | `app/services/email_templates.py` | 75 | `def` | `esc` | 3 | `True` | `app/services/hooks/membro_hooks.py, app/services/hooks/pedido_hooks.py, app/services/notificacao_service.py` |
| 106 | `app/services/email_templates.py` | 80 | `def` | `paragrafo` | 10 | `True` | `app/services/hooks/chamado_hooks.py, app/services/hooks/membro_hooks.py, app/services/hooks/pedido_hooks.py, app/tasks/cron/beneficiario_ficha.py, app/tasks/cron/cadastro_incompleto.py, app/tasks/cron/cobrar_documento.py, app/tasks/cron/contrato_vencer.py, app/tasks/cron/dados_rede.py, app/tasks/cron/prazos_bolsa.py, app/tasks/cron/resumo_cadastros.py` |
| 107 | `app/services/email_templates.py` | 84 | `def` | `paragrafo_html` | 4 | `False` | `app/services/hooks/membro_hooks.py, app/services/hooks/pedido_hooks.py, app/tasks/cron/cobrar_documento.py, app/services/notificacao_service.py` |
| 108 | `app/services/email_templates.py` | 88 | `def` | `tabela` | 6 | `True` | `app/services/hooks/chamado_hooks.py, app/services/hooks/membro_hooks.py, app/services/hooks/pedido_hooks.py, app/tasks/cron/dados_rede.py, app/middleware/auditoria_acesso.py, app/services/storage_service.py` |
| 109 | `app/services/email_templates.py` | 109 | `def` | `lista` | 4 | `False` | `app/tasks/cron/cadastro_incompleto.py, app/tasks/cron/dados_rede.py, app/core/geografia.py, app/services/indicadores_service.py` |
| 110 | `app/services/email_templates.py` | 129 | `def` | `destaque` | 8 | `True` | `app/services/hooks/chamado_hooks.py, app/services/hooks/pedido_hooks.py, app/tasks/cron/beneficiario_ficha.py, app/tasks/cron/cadastro_incompleto.py, app/tasks/cron/cobrar_documento.py, app/tasks/cron/contrato_vencer.py, app/tasks/cron/dados_rede.py, app/services/governanca_service.py` |
| 111 | `app/services/email_templates.py` | 141 | `def` | `grade` | 4 | `False` | `app/services/hooks/membro_hooks.py, app/tasks/cron/dados_rede.py, app/tasks/cron/prazos_bolsa.py, app/tasks/cron/resumo_cadastros.py` |
| 112 | `app/services/email_templates.py` | 160 | `def` | `com_rede` | 1 | `True` | `app/tasks/cron/beneficiario_ficha.py` |
| 113 | `app/services/email_templates.py` | 172 | `def` | `url_modulo` | 10 | `False` | `app/services/hooks/chamado_hooks.py, app/services/hooks/membro_hooks.py, app/services/hooks/pedido_hooks.py, app/tasks/cron/beneficiario_ficha.py, app/tasks/cron/cadastro_incompleto.py, app/tasks/cron/cobrar_documento.py, app/tasks/cron/contrato_vencer.py, app/tasks/cron/dados_rede.py, app/tasks/cron/prazos_bolsa.py, app/tasks/cron/resumo_cadastros.py` |
| 114 | `app/services/email_templates.py` | 193 | `def` | `fmt_valor` | 1 | `True` | `app/services/hooks/pedido_hooks.py` |
| 115 | `app/services/email_templates.py` | 203 | `def` | `fmt_data` | 2 | `True` | `app/services/hooks/pedido_hooks.py, app/tasks/cron/prazos_bolsa.py` |
| 116 | `app/services/email_templates.py` | 220 | `def` | `build_html` | 2 | `True` | `app/tasks/cron/beneficiario_ficha.py, app/services/notificacao_service.py` |
| 117 | `app/services/email_templates.py` | 357 | `def` | `build_convite` | 2 | `False` | `app/services/membros_service.py, app/services/redes_service.py` |
| 118 | `app/services/email_templates.py` | 421 | `def` | `build_indicacao_bolsa` | 1 | `False` | `app/services/mobilidade_service.py` |
| 119 | `app/services/email_templates.py` | 474 | `def` | `build_indicacao_custeio` | 1 | `False` | `app/services/hooks/pedido_hooks.py` |
| 120 | `app/services/email_templates.py` | 538 | `def` | `build_lembrete_meus_dados` | 1 | `False` | `app/services/beneficiarios_service.py` |
| 121 | `app/services/email_templates.py` | 574 | `def` | `get_jinja_env` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 122 | `app/services/email_templates.py` | 593 | `def` | `renderizar_template` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 123 | `app/services/email_templates.py` | 606 | `def` | `renderizar_alerta_prazo_capes` | 1 | `False` | `app/services/email_service.py` |
| 124 | `app/services/filtros_service.py` | 24 | `def` | `resolver_ppg_keys` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 125 | `app/services/filtros_service.py` | 50 | `def` | `resolver_ies_do_tema` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 126 | `app/services/filtros_service.py` | 96 | `def` | `aplicar_filtros_cruzados` | 11 | `False` | `app/services/casa_service.py, app/services/cooperacao_service.py, app/services/curriculo_service.py, app/services/diagnostico_service.py, app/services/governanca_service.py, app/services/impacto_service.py, app/services/indicadores_service.py, app/services/mobilidade_service.py, app/services/orcamento_service.py, app/services/planejamento_service.py, app/services/producoes_service.py` |
| 127 | `app/services/governanca_service.py` | 48 | `def` | `obter_ies_coordenadora` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 128 | `app/services/governanca_service.py` | 80 | `def` | `obter_destinatarios_comites` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 129 | `app/services/governanca_service.py` | 147 | `def` | `extrair_emails_membros_comites` | 1 | `True` | `app/tasks/monitoring/monitoramento_prazos.py` |
| 130 | `app/services/governanca_service.py` | 156 | `class` | `GovernancaRepository` | 1 | `False` | `app/tasks/monitoring/monitoramento_prazos.py` |
| 131 | `app/services/governanca_service.py` | 168 | `def` | `listar_comites` | 1 | `False` | `app/routers/governanca.py` |
| 132 | `app/services/governanca_service.py` | 173 | `def` | `obter_comite` | 1 | `True` | `app/routers/governanca.py` |
| 133 | `app/services/governanca_service.py` | 187 | `def` | `criar_comite` | 1 | `False` | `app/routers/governanca.py` |
| 134 | `app/services/governanca_service.py` | 215 | `def` | `adicionar_membro_comite` | 1 | `True` | `app/routers/governanca.py` |
| 135 | `app/services/governanca_service.py` | 355 | `def` | `remover_membro_comite` | 1 | `False` | `app/routers/governanca.py` |
| 136 | `app/services/governanca_service.py` | 383 | `def` | `obter_plano_governanca` | 1 | `True` | `app/routers/governanca.py` |
| 137 | `app/services/governanca_service.py` | 399 | `def` | `atualizar_plano_governanca` | 1 | `False` | `app/routers/governanca.py` |
| 138 | `app/services/governanca_service.py` | 454 | `def` | `listar_marcos` | 1 | `True` | `app/routers/governanca.py` |
| 139 | `app/services/governanca_service.py` | 468 | `def` | `obter_marco` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 140 | `app/services/governanca_service.py` | 482 | `def` | `criar_marco` | 1 | `False` | `app/routers/governanca.py` |
| 141 | `app/services/governanca_service.py` | 514 | `def` | `adicionar_meses` | 1 | `True` | `app/services/relatorios_service.py` |
| 142 | `app/services/governanca_service.py` | 523 | `def` | `parse_data_config` | 1 | `True` | `app/services/relatorios_service.py` |
| 143 | `app/services/governanca_service.py` | 580 | `def` | `sincronizar_ata_inicial` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 144 | `app/services/governanca_service.py` | 615 | `def` | `calcular_datas_marcos_capes` | 1 | `True` | `app/services/relatorios_service.py` |
| 145 | `app/services/governanca_service.py` | 644 | `def` | `recalcular_marcos_pendentes` | 2 | `True` | `app/routers/colecoes_relacionais.py, app/services/configuracao_service.py` |
| 146 | `app/services/governanca_service.py` | 668 | `def` | `inicializar_marcos_padrao` | 1 | `True` | `app/routers/governanca.py` |
| 147 | `app/services/governanca_service.py` | 733 | `def` | `atualizar_marco` | 1 | `False` | `app/routers/governanca.py` |
| 148 | `app/services/governanca_service.py` | 799 | `def` | `listar_acoes_comunicacao` | 1 | `False` | `app/routers/governanca.py` |
| 149 | `app/services/governanca_service.py` | 823 | `def` | `obter_acao_comunicacao` | 1 | `True` | `app/routers/governanca.py` |
| 150 | `app/services/governanca_service.py` | 841 | `def` | `criar_acao_comunicacao` | 1 | `False` | `app/routers/governanca.py` |
| 151 | `app/services/governanca_service.py` | 880 | `def` | `atualizar_acao_comunicacao` | 1 | `False` | `app/routers/governanca.py` |
| 152 | `app/services/governanca_service.py` | 931 | `def` | `deletar_acao_comunicacao` | 1 | `False` | `app/routers/governanca.py` |
| 153 | `app/services/governanca_service.py` | 941 | `def` | `validar_paridade_comite_gestor` | 1 | `False` | `app/routers/governanca.py` |
| 154 | `app/services/governanca_service.py` | 1014 | `def` | `listar_compartilhamentos` | 1 | `True` | `app/routers/governanca.py` |
| 155 | `app/services/governanca_service.py` | 1037 | `def` | `obter_compartilhamento` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 156 | `app/services/governanca_service.py` | 1056 | `def` | `criar_compartilhamento` | 1 | `False` | `app/routers/governanca.py` |
| 157 | `app/services/governanca_service.py` | 1079 | `def` | `atualizar_compartilhamento` | 1 | `False` | `app/routers/governanca.py` |
| 158 | `app/services/governanca_service.py` | 1110 | `def` | `remover_compartilhamento` | 1 | `False` | `app/routers/governanca.py` |
| 159 | `app/services/governanca_service.py` | 1116 | `def` | `obter_estatisticas_compartilhamentos` | 1 | `False` | `app/routers/governanca.py` |
| 160 | `app/services/governanca_service.py` | 1151 | `def` | `sincronizar_marco_automatico` | 2 | `True` | `app/routers/colecoes_relacionais.py, app/routers/relatorios.py` |
| 161 | `app/services/hooks/beneficiario_hooks.py` | 30 | `def` | `on_beneficiario_write` | 1 | `False` | `app/services/hooks/hooks_init.py` |
| 162 | `app/services/hooks/chamado_hooks.py` | 29 | `def` | `on_chamado_resolvido` | 1 | `False` | `app/services/hooks/hooks_init.py` |
| 163 | `app/services/hooks/despesa_hooks.py` | 84 | `def` | `on_despesa_escrita` | 1 | `False` | `app/services/hooks/hooks_init.py` |
| 164 | `app/services/hooks/hooks_init.py` | 24 | `def` | `registrar_hooks` | 1 | `False` | `app/main.py` |
| 165 | `app/services/hooks/membro_hooks.py` | 38 | `def` | `avisar_cg_coord_tema_membro` | 1 | `False` | `app/services/hooks/hooks_init.py` |
| 166 | `app/services/hooks/membro_hooks.py` | 112 | `def` | `notificar_cg` | 1 | `False` | `app/services/hooks/hooks_init.py` |
| 167 | `app/services/hooks/pedido_hooks.py` | 90 | `def` | `prazo_da_prestacao` | 1 | `True` | `app/tasks/cron/prestacao_pendente.py` |
| 168 | `app/services/hooks/pedido_hooks.py` | 98 | `def` | `deve_passar_a_prestacao_pendente` | 1 | `False` | `app/tasks/cron/prestacao_pendente.py` |
| 169 | `app/services/hooks/pedido_hooks.py` | 112 | `def` | `fluxo_do_pedido` | 1 | `False` | `app/services/hooks/hooks_init.py` |
| 170 | `app/services/hooks/pedido_hooks.py` | 286 | `def` | `notificar_pedido` | 1 | `False` | `app/services/hooks/hooks_init.py` |
| 171 | `app/services/hooks/ppg_hooks.py` | 28 | `def` | `on_link_ppg_cadastrado` | 1 | `False` | `app/services/hooks/hooks_init.py` |
| 172 | `app/services/hooks/producao_hooks.py` | 44 | `def` | `on_producao_write` | 1 | `False` | `app/services/hooks/hooks_init.py` |
| 173 | `app/services/impacto_service.py` | 38 | `def` | `listar_parceiros` | 1 | `False` | `app/routers/impacto.py` |
| 174 | `app/services/impacto_service.py` | 63 | `def` | `obter_parceiro` | 1 | `True` | `app/routers/impacto.py` |
| 175 | `app/services/impacto_service.py` | 120 | `def` | `criar_parceiro` | 1 | `False` | `app/routers/impacto.py` |
| 176 | `app/services/impacto_service.py` | 165 | `def` | `atualizar_parceiro` | 1 | `False` | `app/routers/impacto.py` |
| 177 | `app/services/impacto_service.py` | 203 | `def` | `deletar_parceiro` | 1 | `False` | `app/routers/impacto.py` |
| 178 | `app/services/impacto_service.py` | 213 | `def` | `listar_producoes_impacto` | 1 | `False` | `app/routers/impacto.py` |
| 179 | `app/services/impacto_service.py` | 237 | `def` | `obter_producao_impacto` | 1 | `True` | `app/routers/impacto.py` |
| 180 | `app/services/impacto_service.py` | 257 | `def` | `criar_producao_impacto` | 1 | `False` | `app/routers/impacto.py` |
| 181 | `app/services/impacto_service.py` | 303 | `def` | `atualizar_producao_impacto` | 1 | `False` | `app/routers/impacto.py` |
| 182 | `app/services/impacto_service.py` | 339 | `def` | `deletar_producao_impacto` | 1 | `False` | `app/routers/impacto.py` |
| 183 | `app/services/impacto_service.py` | 349 | `def` | `obter_consolidado_impacto` | 1 | `False` | `app/routers/impacto.py` |
| 184 | `app/services/indicadores_service.py` | 40 | `def` | `listar_indicadores` | 1 | `False` | `app/routers/indicadores.py` |
| 185 | `app/services/indicadores_service.py` | 61 | `def` | `obter_indicador` | 1 | `True` | `app/routers/indicadores.py` |
| 186 | `app/services/indicadores_service.py` | 80 | `def` | `criar_indicador` | 1 | `False` | `app/routers/indicadores.py` |
| 187 | `app/services/indicadores_service.py` | 97 | `def` | `atualizar_indicador` | 1 | `False` | `app/routers/indicadores.py` |
| 188 | `app/services/indicadores_service.py` | 115 | `def` | `definir_meta` | 2 | `False` | `app/routers/functions.py, app/routers/indicadores.py` |
| 189 | `app/services/indicadores_service.py` | 156 | `def` | `deletar_indicador` | 1 | `False` | `app/routers/indicadores.py` |
| 190 | `app/services/indicadores_service.py` | 164 | `def` | `obter_resumo_alertas_metas` | 1 | `True` | `app/routers/indicadores.py` |
| 191 | `app/services/indicadores_service.py` | 274 | `def` | `listar_baselines` | 1 | `True` | `app/routers/indicadores.py` |
| 192 | `app/services/indicadores_service.py` | 290 | `def` | `obter_baseline` | 1 | `True` | `app/routers/indicadores.py` |
| 193 | `app/services/indicadores_service.py` | 359 | `def` | `salvar_baseline` | 1 | `False` | `app/routers/indicadores.py` |
| 194 | `app/services/indicadores_service.py` | 381 | `def` | `atualizar_baseline` | 1 | `False` | `app/routers/indicadores.py` |
| 195 | `app/services/indicadores_service.py` | 397 | `def` | `deletar_baseline` | 1 | `False` | `app/routers/indicadores.py` |
| 196 | `app/services/indicadores_service.py` | 412 | `def` | `obter_assimetrias_regionais` | 1 | `True` | `app/routers/indicadores.py` |
| 197 | `app/services/indicadores_service.py` | 512 | `def` | `obter_consolidado_temas` | 1 | `True` | `app/routers/indicadores.py` |
| 198 | `app/services/indicadores_service.py` | 586 | `def` | `obter_resumo_dimensoes` | 1 | `True` | `app/routers/indicadores.py` |
| 199 | `app/services/indicadores_service.py` | 769 | `def` | `obter_painel_consolidado` | 1 | `False` | `app/routers/indicadores.py` |
| 200 | `app/services/indicadores_service.py` | 812 | `def` | `obter_equidade_ppg_ies` | 1 | `False` | `app/routers/indicadores.py` |
| 201 | `app/services/indicadores_service.py` | 838 | `def` | `obter_cobertura_item_14_5` | 1 | `False` | `app/routers/indicadores.py` |
| 202 | `app/services/indicadores_service.py` | 944 | `def` | `contar_metas_das_acoes` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 203 | `app/services/indicadores_service.py` | 980 | `def` | `obter_cumprimento_metas_marco` | 1 | `False` | `app/routers/indicadores.py` |
| 204 | `app/services/indicadores_service.py` | 1035 | `def` | `agregar_por_ods` | 1 | `False` | `app/routers/indicadores.py` |
| 205 | `app/services/indicadores_service.py` | 1039 | `def` | `agregar_por_politica` | 1 | `False` | `app/routers/indicadores.py` |
| 206 | `app/services/membros_repo.py` | 73 | `def` | `para_dict` | 1 | `True` | `app/services/pedidos_repo.py` |
| 207 | `app/services/membros_repo.py` | 90 | `def` | `obter` | 2 | `True` | `app/tasks/lib/contexto_db.py, app/services/pedidos_repo.py` |
| 208 | `app/services/membros_repo.py` | 98 | `def` | `obter_dict` | 4 | `False` | `app/tasks/cron/cadastro_incompleto.py, app/services/auth_service.py, app/services/beneficiarios_service.py, app/services/membros_service.py` |
| 209 | `app/services/membros_repo.py` | 103 | `def` | `listar` | 2 | `True` | `app/tasks/cron/diario.py, app/services/redes_service.py` |
| 210 | `app/services/membros_repo.py` | 123 | `def` | `listar_dicts` | 6 | `False` | `app/tasks/cron/cobrar_documento.py, app/tasks/cron/prestacao_pendente.py, app/services/governanca_service.py, app/services/membros_service.py, app/services/mobilidade_service.py, app/services/notificacao_service.py` |
| 211 | `app/services/membros_repo.py` | 127 | `def` | `salvar` | 4 | `False` | `app/tasks/cron/cobrar_documento.py, app/services/beneficiarios_service.py, app/services/membros_service.py, app/services/redes_service.py` |
| 212 | `app/services/membros_repo.py` | 162 | `def` | `papel_ativo` | 1 | `False` | `app/services/relatorios_service.py` |
| 213 | `app/services/membros_repo.py` | 170 | `def` | `redes_do_email` | 0 | `False` | `FUNÇÃO_NÃO_UTILIZADA` |
| 214 | `app/services/membros_service.py` | 174 | `def` | `listar_membros` | 1 | `False` | `app/routers/membros.py` |
| 215 | `app/services/membros_service.py` | 189 | `def` | `cadastrar_membro` | 2 | `False` | `app/routers/functions.py, app/routers/membros.py` |
| 216 | `app/services/membros_service.py` | 357 | `def` | `alterar_membro` | 2 | `False` | `app/routers/functions.py, app/routers/membros.py` |
| 217 | `app/services/membros_service.py` | 448 | `def` | `desativar_membro` | 2 | `False` | `app/routers/functions.py, app/routers/membros.py` |
| 218 | `app/services/membros_service.py` | 492 | `def` | `reenviar_convite` | 2 | `False` | `app/routers/functions.py, app/routers/membros.py` |
| 219 | `app/services/membros_service.py` | 533 | `def` | `solicitar_comite_gestor` | 2 | `False` | `app/routers/functions.py, app/routers/membros.py` |
| 220 | `app/services/membros_service.py` | 608 | `def` | `descartar_solicitacao_comite_gestor` | 2 | `False` | `app/routers/functions.py, app/routers/membros.py` |
| 221 | `app/services/membros_service.py` | 665 | `def` | `hash_cpf` | 2 | `False` | `app/routers/functions.py, app/routers/membros.py` |
| 222 | `app/services/membros_service.py` | 696 | `def` | `listar_notificacoes` | 1 | `False` | `app/routers/membros.py` |
| 223 | `app/services/membros_service.py` | 711 | `def` | `marcar_notificacao_lida` | 1 | `False` | `app/routers/membros.py` |
| 224 | `app/services/membros_service.py` | 817 | `def` | `obter_meus_dados` | 1 | `False` | `app/routers/membros.py` |
| 225 | `app/services/membros_service.py` | 966 | `def` | `atualizar_meus_dados` | 1 | `False` | `app/routers/membros.py` |
| 226 | `app/services/mobilidade_service.py` | 59 | `def` | `listar_diagnosticos` | 1 | `False` | `app/routers/mobilidade.py` |
| 227 | `app/services/mobilidade_service.py` | 92 | `def` | `obter_diagnostico` | 3 | `True` | `app/routers/diagnostico.py, app/routers/mobilidade.py, app/services/diagnostico_service.py` |
| 228 | `app/services/mobilidade_service.py` | 110 | `def` | `criar_diagnostico` | 1 | `False` | `app/routers/mobilidade.py` |
| 229 | `app/services/mobilidade_service.py` | 140 | `def` | `atualizar_diagnostico` | 2 | `False` | `app/routers/diagnostico.py, app/routers/mobilidade.py` |
| 230 | `app/services/mobilidade_service.py` | 166 | `def` | `remover_diagnostico` | 1 | `False` | `app/routers/mobilidade.py` |
| 231 | `app/services/mobilidade_service.py` | 174 | `def` | `obter_resumo_diagnostico` | 1 | `False` | `app/routers/mobilidade.py` |
| 232 | `app/services/mobilidade_service.py` | 323 | `def` | `obter_painel_execucao` | 1 | `True` | `app/routers/mobilidade.py` |
| 233 | `app/services/mobilidade_service.py` | 464 | `def` | `listar_bolsas` | 1 | `False` | `app/routers/mobilidade.py` |
| 234 | `app/services/mobilidade_service.py` | 494 | `def` | `obter_bolsa` | 1 | `True` | `app/routers/mobilidade.py` |
| 235 | `app/services/mobilidade_service.py` | 592 | `def` | `criar_bolsa` | 1 | `False` | `app/routers/mobilidade.py` |
| 236 | `app/services/mobilidade_service.py` | 812 | `def` | `atualizar_bolsa` | 1 | `False` | `app/routers/mobilidade.py` |
| 237 | `app/services/mobilidade_service.py` | 941 | `def` | `remover_bolsa` | 1 | `False` | `app/routers/mobilidade.py` |
| 238 | `app/services/mobilidade_service.py` | 949 | `def` | `obter_estatisticas_bolsas` | 1 | `False` | `app/routers/mobilidade.py` |
| 239 | `app/services/mobilidade_service.py` | 977 | `def` | `formatar_missao_response` | 1 | `True` | `app/routers/mobilidade.py` |
| 240 | `app/services/mobilidade_service.py` | 1018 | `def` | `listar_missoes` | 1 | `False` | `app/routers/mobilidade.py` |
| 241 | `app/services/mobilidade_service.py` | 1047 | `def` | `obter_missao` | 1 | `True` | `app/routers/mobilidade.py` |
| 242 | `app/services/mobilidade_service.py` | 1065 | `def` | `criar_missao` | 1 | `False` | `app/routers/mobilidade.py` |
| 243 | `app/services/mobilidade_service.py` | 1116 | `def` | `atualizar_missao` | 1 | `False` | `app/routers/mobilidade.py` |
| 244 | `app/services/mobilidade_service.py` | 1148 | `def` | `remover_missao` | 1 | `False` | `app/routers/mobilidade.py` |
| 245 | `app/services/mobilidade_service.py` | 1156 | `def` | `obter_estatisticas_missoes` | 1 | `False` | `app/routers/mobilidade.py` |
| 246 | `app/services/mobilidade_service.py` | 1210 | `def` | `listar_editais_internos` | 1 | `False` | `app/routers/mobilidade.py` |
| 247 | `app/services/mobilidade_service.py` | 1233 | `def` | `obter_edital_interno` | 1 | `True` | `app/routers/mobilidade.py` |
| 248 | `app/services/mobilidade_service.py` | 1248 | `def` | `criar_edital_interno` | 1 | `False` | `app/routers/mobilidade.py` |
| 249 | `app/services/mobilidade_service.py` | 1263 | `def` | `atualizar_edital_interno` | 1 | `False` | `app/routers/mobilidade.py` |
| 250 | `app/services/mobilidade_service.py` | 1308 | `def` | `remover_edital_interno` | 1 | `False` | `app/routers/mobilidade.py` |
| 251 | `app/services/notificacao_service.py` | 30 | `class` | `Destinatario` | 1 | `True` | `app/tasks/cron/cobrar_documento.py` |
| 252 | `app/services/notificacao_service.py` | 38 | `class` | `MembroAtivo` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 253 | `app/services/notificacao_service.py` | 44 | `class` | `AlvoNotificacao` | 8 | `True` | `app/services/hooks/chamado_hooks.py, app/services/hooks/membro_hooks.py, app/services/hooks/pedido_hooks.py, app/tasks/cron/cadastro_incompleto.py, app/tasks/cron/contrato_vencer.py, app/tasks/cron/dados_rede.py, app/tasks/cron/prazos_bolsa.py, app/tasks/cron/resumo_cadastros.py` |
| 254 | `app/services/notificacao_service.py` | 56 | `class` | `Mensagem` | 9 | `True` | `app/services/hooks/chamado_hooks.py, app/services/hooks/membro_hooks.py, app/services/hooks/pedido_hooks.py, app/tasks/cron/cadastro_incompleto.py, app/tasks/cron/cobrar_documento.py, app/tasks/cron/contrato_vencer.py, app/tasks/cron/dados_rede.py, app/tasks/cron/prazos_bolsa.py, app/tasks/cron/resumo_cadastros.py` |
| 255 | `app/services/notificacao_service.py` | 66 | `def` | `get_rede_info` | 10 | `False` | `app/services/hooks/membro_hooks.py, app/services/hooks/pedido_hooks.py, app/tasks/cron/beneficiario_ficha.py, app/tasks/cron/cadastro_incompleto.py, app/tasks/cron/cobrar_documento.py, app/tasks/cron/contrato_vencer.py, app/tasks/cron/dados_rede.py, app/tasks/cron/prazos_bolsa.py, app/tasks/cron/resumo_cadastros.py, app/services/beneficiarios_service.py` |
| 256 | `app/services/notificacao_service.py` | 77 | `def` | `listar_membros_ativos` | 1 | `True` | `app/tasks/cron/cadastro_incompleto.py` |
| 257 | `app/services/notificacao_service.py` | 102 | `def` | `resolver_destinatarios` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 258 | `app/services/notificacao_service.py` | 156 | `def` | `enviar_notificacao` | 1 | `True` | `app/tasks/cron/cobrar_documento.py` |
| 259 | `app/services/notificacao_service.py` | 204 | `def` | `notificar` | 8 | `False` | `app/services/hooks/chamado_hooks.py, app/services/hooks/membro_hooks.py, app/services/hooks/pedido_hooks.py, app/tasks/cron/cadastro_incompleto.py, app/tasks/cron/contrato_vencer.py, app/tasks/cron/dados_rede.py, app/tasks/cron/prazos_bolsa.py, app/tasks/cron/resumo_cadastros.py` |
| 260 | `app/services/openalex_sync.py` | 196 | `def` | `sincronizar_producoes_beneficiario` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 261 | `app/services/openalex_sync.py` | 299 | `def` | `agendar_sync_beneficiario_openalex` | 1 | `False` | `app/services/hooks/beneficiario_hooks.py` |
| 262 | `app/services/orcamento_service.py` | 102 | `def` | `calcular_teto_por_porte` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 263 | `app/services/orcamento_service.py` | 194 | `def` | `slug` | 2 | `True` | `app/tasks/coletores/ppgs_urls.py, app/services/email_templates.py` |
| 264 | `app/services/orcamento_service.py` | 204 | `def` | `chave_orcamento` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 265 | `app/services/orcamento_service.py` | 214 | `def` | `id_despesa` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 266 | `app/services/orcamento_service.py` | 219 | `def` | `arredondar` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 267 | `app/services/orcamento_service.py` | 223 | `def` | `valor_assinado` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 268 | `app/services/orcamento_service.py` | 528 | `def` | `listar_despesas` | 1 | `True` | `app/services/hooks/despesa_hooks.py` |
| 269 | `app/services/orcamento_service.py` | 571 | `def` | `sanitizar_chave` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 270 | `app/services/orcamento_service.py` | 579 | `def` | `gerar_id_orcamento` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 271 | `app/services/orcamento_service.py` | 600 | `def` | `listar_orcamentos` | 1 | `True` | `app/routers/orcamento.py` |
| 272 | `app/services/orcamento_service.py` | 632 | `def` | `obter_orcamento` | 1 | `True` | `app/routers/orcamento.py` |
| 273 | `app/services/orcamento_service.py` | 651 | `def` | `exigir_instituicao_coordenadora` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 274 | `app/services/orcamento_service.py` | 740 | `def` | `criar_orcamento` | 2 | `False` | `app/routers/functions.py, app/routers/orcamento.py` |
| 275 | `app/services/orcamento_service.py` | 861 | `def` | `atualizar_orcamento` | 1 | `False` | `app/routers/orcamento.py` |
| 276 | `app/services/orcamento_service.py` | 918 | `def` | `deletar_orcamento` | 1 | `False` | `app/routers/orcamento.py` |
| 277 | `app/services/orcamento_service.py` | 933 | `def` | `obter_resumo_financeiro` | 2 | `False` | `app/routers/orcamento.py, app/services/indicadores_service.py` |
| 278 | `app/services/orcamento_service.py` | 1146 | `def` | `registrar_repasse` | 2 | `False` | `app/routers/functions.py, app/routers/orcamento.py` |
| 279 | `app/services/orcamento_service.py` | 1347 | `def` | `registrar_despesa` | 2 | `False` | `app/routers/functions.py, app/routers/orcamento.py` |
| 280 | `app/services/orcamento_service.py` | 1667 | `def` | `corrigir_lancamento` | 2 | `False` | `app/routers/functions.py, app/routers/orcamento.py` |
| 281 | `app/services/orcamento_service.py` | 1916 | `def` | `listar_orcamentos_envelope` | 1 | `False` | `app/routers/orcamento.py` |
| 282 | `app/services/orcamento_service.py` | 1926 | `def` | `criar_orcamento_envelope` | 1 | `False` | `app/routers/orcamento.py` |
| 283 | `app/services/orcamento_service.py` | 1948 | `def` | `atualizar_orcamento_envelope` | 1 | `False` | `app/routers/orcamento.py` |
| 284 | `app/services/orcamento_service.py` | 1975 | `def` | `excluir_orcamento_envelope` | 1 | `False` | `app/routers/orcamento.py` |
| 285 | `app/services/orcamento_service.py` | 1986 | `def` | `listar_contrapartidas` | 1 | `False` | `app/routers/orcamento.py` |
| 286 | `app/services/orcamento_service.py` | 2007 | `def` | `criar_contrapartida` | 1 | `False` | `app/routers/orcamento.py` |
| 287 | `app/services/orcamento_service.py` | 2030 | `def` | `obter_contrapartida` | 1 | `False` | `app/routers/orcamento.py` |
| 288 | `app/services/orcamento_service.py` | 2041 | `def` | `atualizar_contrapartida` | 1 | `False` | `app/routers/orcamento.py` |
| 289 | `app/services/orcamento_service.py` | 2088 | `def` | `pre_carregar_contrapartidas_gaia` | 1 | `False` | `app/routers/orcamento.py` |
| 290 | `app/services/orcamento_service.py` | 2143 | `def` | `obter_resumo_contrapartidas_gaia` | 2 | `False` | `app/routers/orcamento.py, app/services/indicadores_service.py` |
| 291 | `app/services/orcamento_service.py` | 2180 | `def` | `deletar_contrapartida` | 1 | `False` | `app/routers/orcamento.py` |
| 292 | `app/services/orcamento_service.py` | 2192 | `def` | `listar_faps` | 1 | `False` | `app/routers/orcamento.py` |
| 293 | `app/services/orcamento_service.py` | 2213 | `def` | `criar_fap` | 1 | `False` | `app/routers/orcamento.py` |
| 294 | `app/services/orcamento_service.py` | 2234 | `def` | `atualizar_fap` | 1 | `False` | `app/routers/orcamento.py` |
| 295 | `app/services/orcamento_service.py` | 2252 | `def` | `deletar_fap` | 1 | `False` | `app/routers/orcamento.py` |
| 296 | `app/services/orcamento_service.py` | 2263 | `def` | `listar_bolsas_cotas` | 1 | `False` | `app/routers/orcamento.py` |
| 297 | `app/services/orcamento_service.py` | 2276 | `def` | `obter_bolsa_cota` | 1 | `True` | `app/routers/orcamento.py` |
| 298 | `app/services/orcamento_service.py` | 2284 | `def` | `criar_bolsa_cota` | 1 | `False` | `app/routers/orcamento.py` |
| 299 | `app/services/orcamento_service.py` | 2293 | `def` | `atualizar_bolsa_cota` | 1 | `False` | `app/routers/orcamento.py` |
| 300 | `app/services/orcamento_service.py` | 2306 | `def` | `remover_bolsa_cota` | 1 | `False` | `app/routers/orcamento.py` |
| 301 | `app/services/orcamento_service.py` | 2316 | `def` | `listar_despesas_rede` | 1 | `False` | `app/routers/orcamento.py` |
| 302 | `app/services/orcamento_service.py` | 2356 | `def` | `listar_repasses_rede` | 1 | `False` | `app/routers/orcamento.py` |
| 303 | `app/services/orcamento_service.py` | 2392 | `def` | `obter_teto_rede` | 1 | `False` | `app/routers/orcamento.py` |
| 304 | `app/services/orcamento_service.py` | 2442 | `def` | `salvar_parametros_orcamentarios` | 1 | `False` | `app/routers/orcamento.py` |
| 305 | `app/services/orcamento_service.py` | 2485 | `def` | `obter_cobertura_contrapartidas` | 1 | `False` | `app/routers/orcamento.py` |
| 306 | `app/services/orcamento_service.py` | 2522 | `def` | `listar_catalogo_subrubricas` | 1 | `False` | `app/routers/orcamento.py` |
| 307 | `app/services/pedidos_repo.py` | 25 | `def` | `para_dict` | 1 | `True` | `app/services/membros_repo.py` |
| 308 | `app/services/pedidos_repo.py` | 31 | `def` | `obter` | 2 | `True` | `app/tasks/lib/contexto_db.py, app/services/membros_repo.py` |
| 309 | `app/services/pedidos_repo.py` | 35 | `def` | `listar_dicts` | 6 | `False` | `app/tasks/cron/cobrar_documento.py, app/tasks/cron/prestacao_pendente.py, app/services/governanca_service.py, app/services/membros_service.py, app/services/mobilidade_service.py, app/services/notificacao_service.py` |
| 310 | `app/services/pedidos_repo.py` | 42 | `def` | `atualizar` | 3 | `False` | `app/routers/configuracoes.py, app/services/hooks/pedido_hooks.py, app/tasks/cron/prestacao_pendente.py` |
| 311 | `app/services/planejamento_service.py` | 41 | `def` | `deserializar_campo` | 1 | `True` | `app/services/indicadores_service.py` |
| 312 | `app/services/planejamento_service.py` | 58 | `def` | `serializar_tema` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 313 | `app/services/planejamento_service.py` | 80 | `def` | `serializar_plano` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 314 | `app/services/planejamento_service.py` | 143 | `def` | `serializar_pei` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 315 | `app/services/planejamento_service.py` | 160 | `def` | `listar_temas` | 1 | `False` | `app/routers/planejamento.py` |
| 316 | `app/services/planejamento_service.py` | 195 | `def` | `obter_tema` | 1 | `False` | `app/routers/planejamento.py` |
| 317 | `app/services/planejamento_service.py` | 222 | `def` | `criar_tema` | 1 | `False` | `app/routers/planejamento.py` |
| 318 | `app/services/planejamento_service.py` | 310 | `def` | `atualizar_tema` | 1 | `False` | `app/routers/planejamento.py` |
| 319 | `app/services/planejamento_service.py` | 342 | `def` | `deletar_tema` | 1 | `False` | `app/routers/planejamento.py` |
| 320 | `app/services/planejamento_service.py` | 375 | `def` | `listar_planos_acao` | 1 | `False` | `app/routers/planejamento.py` |
| 321 | `app/services/planejamento_service.py` | 411 | `def` | `obter_plano_acao` | 1 | `False` | `app/routers/planejamento.py` |
| 322 | `app/services/planejamento_service.py` | 524 | `def` | `sincronizar_todos_planos_para_indicadores` | 1 | `False` | `app/routers/planejamento.py` |
| 323 | `app/services/planejamento_service.py` | 539 | `def` | `criar_plano_acao` | 1 | `False` | `app/routers/planejamento.py` |
| 324 | `app/services/planejamento_service.py` | 605 | `def` | `atualizar_plano_acao` | 1 | `False` | `app/routers/planejamento.py` |
| 325 | `app/services/planejamento_service.py` | 635 | `def` | `deletar_plano_acao` | 1 | `False` | `app/routers/planejamento.py` |
| 326 | `app/services/planejamento_service.py` | 655 | `def` | `listar_peis` | 1 | `False` | `app/routers/planejamento.py` |
| 327 | `app/services/planejamento_service.py` | 666 | `def` | `obter_pei` | 1 | `False` | `app/routers/planejamento.py` |
| 328 | `app/services/planejamento_service.py` | 682 | `def` | `salvar_pei` | 1 | `False` | `app/routers/planejamento.py` |
| 329 | `app/services/planejamento_service.py` | 726 | `def` | `serializar_tema_ppg` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 330 | `app/services/planejamento_service.py` | 755 | `def` | `vincular_ppg_tema` | 1 | `False` | `app/routers/planejamento.py` |
| 331 | `app/services/planejamento_service.py` | 861 | `def` | `listar_ppgs_tema` | 1 | `False` | `app/routers/planejamento.py` |
| 332 | `app/services/planejamento_service.py` | 872 | `def` | `desvincular_ppg_tema` | 1 | `False` | `app/routers/planejamento.py` |
| 333 | `app/services/planejamento_service.py` | 882 | `def` | `validar_regra_ppg_coordenadora` | 1 | `False` | `app/routers/planejamento.py` |
| 334 | `app/services/planejamento_service.py` | 936 | `def` | `listar_projetos` | 1 | `False` | `app/routers/planejamento.py` |
| 335 | `app/services/planejamento_service.py` | 953 | `def` | `obter_projeto` | 1 | `True` | `app/routers/planejamento.py` |
| 336 | `app/services/planejamento_service.py` | 960 | `def` | `criar_projeto` | 1 | `False` | `app/routers/planejamento.py` |
| 337 | `app/services/planejamento_service.py` | 1018 | `def` | `atualizar_projeto` | 1 | `False` | `app/routers/planejamento.py` |
| 338 | `app/services/planejamento_service.py` | 1033 | `def` | `excluir_projeto` | 1 | `False` | `app/routers/planejamento.py` |
| 339 | `app/services/planejamento_service.py` | 1039 | `def` | `obter_porte_agregado` | 1 | `False` | `app/routers/planejamento.py` |
| 340 | `app/services/producoes_service.py` | 54 | `def` | `listar_producoes` | 1 | `False` | `app/routers/producoes.py` |
| 341 | `app/services/producoes_service.py` | 91 | `def` | `obter_producao` | 1 | `True` | `app/routers/producoes.py` |
| 342 | `app/services/producoes_service.py` | 109 | `def` | `criar_producao` | 1 | `False` | `app/routers/producoes.py` |
| 343 | `app/services/producoes_service.py` | 204 | `def` | `atualizar_producao` | 1 | `False` | `app/routers/producoes.py` |
| 344 | `app/services/producoes_service.py` | 274 | `def` | `deletar_producao` | 1 | `False` | `app/routers/producoes.py` |
| 345 | `app/services/producoes_service.py` | 282 | `def` | `obter_estatisticas_producoes` | 1 | `False` | `app/routers/producoes.py` |
| 346 | `app/services/producoes_service.py` | 361 | `def` | `invalidar_cache_producoes` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 347 | `app/services/producoes_service.py` | 387 | `def` | `calcular_nota_d6` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 348 | `app/services/producoes_service.py` | 437 | `def` | `obter_resumo_painel` | 1 | `False` | `app/routers/producoes.py` |
| 349 | `app/services/producoes_service.py` | 510 | `def` | `obter_consolidado_diagnostico` | 1 | `False` | `app/routers/producoes.py` |
| 350 | `app/services/producoes_service.py` | 628 | `def` | `listar_artigos_scopus` | 1 | `False` | `app/routers/producoes.py` |
| 351 | `app/services/producoes_service.py` | 725 | `def` | `obter_evolucao_anual` | 1 | `False` | `app/routers/producoes.py` |
| 352 | `app/services/producoes_service.py` | 835 | `def` | `listar_propriedade_intelectual` | 1 | `False` | `app/routers/producoes.py` |
| 353 | `app/services/producoes_service.py` | 850 | `def` | `obter_propriedade_intelectual` | 1 | `True` | `app/routers/producoes.py` |
| 354 | `app/services/producoes_service.py` | 869 | `def` | `criar_propriedade_intelectual` | 1 | `False` | `app/routers/producoes.py` |
| 355 | `app/services/producoes_service.py` | 883 | `def` | `atualizar_propriedade_intelectual` | 1 | `False` | `app/routers/producoes.py` |
| 356 | `app/services/producoes_service.py` | 899 | `def` | `remover_propriedade_intelectual` | 1 | `False` | `app/routers/producoes.py` |
| 357 | `app/services/redes_service.py` | 65 | `def` | `exigir_plataforma` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 358 | `app/services/redes_service.py` | 75 | `def` | `exigir_pode_gerir_rede` | 6 | `True` | `app/services/beneficiarios_service.py, app/services/diagnostico_service.py, app/services/indicadores_service.py, app/services/membros_service.py, app/services/orcamento_service.py, app/services/relatorios_service.py` |
| 359 | `app/services/redes_service.py` | 90 | `def` | `criar_rede` | 2 | `False` | `app/routers/functions.py, app/routers/redes.py` |
| 360 | `app/services/redes_service.py` | 219 | `def` | `definir_vigencia` | 2 | `False` | `app/routers/functions.py, app/routers/redes.py` |
| 361 | `app/services/redes_service.py` | 252 | `def` | `listar_redes` | 1 | `False` | `app/routers/redes.py` |
| 362 | `app/services/relatorios_service.py` | 157 | `def` | `gerar_cronograma_relatorios` | 1 | `False` | `app/routers/functions.py` |
| 363 | `app/services/relatorios_service.py` | 227 | `def` | `registrar_envio_relatorio` | 2 | `False` | `app/routers/functions.py, app/routers/relatorios.py` |
| 364 | `app/services/relatorios_service.py` | 366 | `def` | `registrar_parecer_relatorio` | 1 | `False` | `app/routers/functions.py` |
| 365 | `app/services/relatorios_service.py` | 459 | `def` | `registrar_devolucao_relatorio` | 1 | `False` | `app/routers/functions.py` |
| 366 | `app/services/relatorios_service.py` | 633 | `def` | `calcular_completude_relatorio` | 1 | `True` | `app/tasks/monitoring/monitoramento_prazos.py` |
| 367 | `app/services/relatorios_service.py` | 660 | `def` | `obter_ou_inicializar_relatorio` | 1 | `True` | `app/tasks/monitoring/monitoramento_prazos.py` |
| 368 | `app/services/relatorios_service.py` | 717 | `def` | `obter_status_relatorios` | 1 | `False` | `app/routers/relatorios.py` |
| 369 | `app/services/relatorios_service.py` | 794 | `def` | `obter_relatorio_detalhe` | 1 | `False` | `app/routers/relatorios.py` |
| 370 | `app/services/relatorios_service.py` | 834 | `def` | `salvar_relatorio_conteudo` | 1 | `False` | `app/routers/relatorios.py` |
| 371 | `app/services/relatorios_service.py` | 889 | `def` | `exportar_relatorio` | 1 | `False` | `app/routers/relatorios.py` |
| 372 | `app/services/storage_service.py` | 66 | `def` | `sanitizar_segmento` | 0 | `True` | `HELPER_INTERNO (usado somente no próprio módulo)` |
| 373 | `app/services/storage_service.py` | 74 | `async def` | `salvar_arquivo` | 1 | `False` | `app/routers/uploads.py` |
| 374 | `app/services/storage_service.py` | 196 | `def` | `obter_arquivo_por_id` | 1 | `False` | `app/routers/uploads.py` |
| 375 | `app/services/storage_service.py` | 217 | `def` | `validar_acesso_arquivo` | 1 | `False` | `app/routers/uploads.py` |
| 376 | `app/services/storage_service.py` | 285 | `def` | `obter_caminho_arquivo` | 1 | `False` | `app/routers/uploads.py` |

---

# SEÇÃO 1 — Camada de Persistência: Modelos ORM, Migrations Alembic e Schema SQL
## 1.1 Inventário Integral dos Modelos ORM (`app/models/*`)
- **Total de classes ORM mapeadas:** 88
- **Total de colunas ORM:** 1527
- **Observação crítica:** `DimensaoBaseline` (`app/models/indicadores.py:138`, tabela `dimensao_baseline`) permanece declarada no ORM como modelo legado/depreciado, embora a tabela física `dimensao_baseline` tenha sido removida por `DROP TABLE IF EXISTS dimensao_baseline` na migration `34e0b9a0b1c2_onda6_64_marcos_relatorios_indicadores.py`.

### 1.1.1 `MembroRede` → tabela `membros_rede` (`app/models/acesso.py:45`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_membros_rede_papel, CheckConstraint:ck_membros_rede_email_minusculo`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String(64)` | `False` | `—` | `—` | `—` |
| 3 | `email` | `String(255)` | `False` | `—` | `—` | `—` |
| 4 | `nome` | `String(255)` | `True` | `—` | `—` | `—` |
| 5 | `papel` | `String(32)` | `False` | `—` | `—` | `[DB] [FRONTEND]` |
| 6 | `funcao_rede` | `String(64)` | `True` | `—` | `—` | `—` |
| 7 | `cargo` | `String(255)` | `True` | `—` | `—` | `—` |
| 8 | `ies_origem` | `String(64)` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 9 | `tema_id` | `String(255)` | `True` | `—` | `—` | `—` |
| 10 | `projeto_id` | `String(255)` | `True` | `—` | `—` | `—` |
| 11 | `ppg` | `String(255)` | `True` | `—` | `—` | `—` |
| 12 | `lattes` | `String(512)` | `True` | `—` | `—` | `—` |
| 13 | `orcid` | `String(64)` | `True` | `—` | `—` | `—` |
| 14 | `cpf_hash` | `String(128)` | `True` | `—` | `—` | `—` |
| 15 | `cpf_ultimos2` | `String(2)` | `True` | `—` | `—` | `—` |
| 16 | `documento` | `JSONB` | `True` | `—` | `—` | `—` |
| 17 | `documento_prazo` | `Date` | `True` | `—` | `—` | `—` |
| 18 | `data_inicio` | `Date` | `True` | `—` | `—` | `—` |
| 19 | `data_fim` | `Date` | `True` | `—` | `—` | `—` |
| 20 | `motivo_saida` | `Text` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 21 | `ativo` | `Boolean` | `False` | `True` | `—` | `—` |
| 22 | `status` | `String(32)` | `True` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 23 | `cadastrado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 24 | `cadastrado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 25 | `desativado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 26 | `suspenso_por` | `String(32)` | `True` | `—` | `—` | `—` |
| 27 | `suspenso_em` | `DateTime(timezone=True)` | `True` | `—` | `—` | `—` |
| 28 | `historico` | `JSONB` | `False` | `list` | `—` | `—` |
| 29 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 30 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.2 `Notificacao` → tabela `notificacoes` (`app/models/acesso.py:98`)
- **Constraints/Índices declarados em `__table_args__`:** ``
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String(64)` | `False` | `—` | `—` | `—` |
| 3 | `destinatario` | `String(255)` | `False` | `—` | `—` | `—` |
| 4 | `tipo` | `String(64)` | `True` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 5 | `titulo` | `String(512)` | `True` | `—` | `—` | `—` |
| 6 | `mensagem` | `Text` | `True` | `—` | `—` | `—` |
| 7 | `link` | `String(1024)` | `True` | `—` | `—` | `—` |
| 8 | `meta` | `JSONB` | `True` | `—` | `—` | `—` |
| 9 | `lida` | `Boolean` | `False` | `False` | `—` | `—` |
| 10 | `lida_em` | `DateTime(timezone=True)` | `True` | `—` | `—` | `—` |
| 11 | `criado_em` | `DateTime(timezone=True)` | `False` | `agora_utc` | `—` | `—` |

### 1.1.3 `Pedido` → tabela `pedidos` (`app/models/acesso.py:124`)
- **Constraints/Índices declarados em `__table_args__`:** ``
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String(64)` | `False` | `—` | `—` | `—` |
| 3 | `status` | `String(32)` | `False` | `'rascunho'` | `—` | `[SCHEMA] [FRONTEND]` |
| 4 | `ies` | `String(64)` | `True` | `—` | `—` | `—` |
| 5 | `tema` | `String(255)` | `True` | `—` | `—` | `—` |
| 6 | `tema_id` | `String(255)` | `True` | `—` | `—` | `—` |
| 7 | `projeto_id` | `String(255)` | `True` | `—` | `—` | `—` |
| 8 | `rubrica` | `String(64)` | `True` | `—` | `—` | `[FRONTEND]` |
| 9 | `item` | `String(255)` | `True` | `—` | `—` | `—` |
| 10 | `item_id` | `String(128)` | `True` | `—` | `—` | `—` |
| 11 | `descricao` | `Text` | `True` | `—` | `—` | `—` |
| 12 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 13 | `valor` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 14 | `valor_aprovado` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 15 | `meses` | `Integer` | `True` | `—` | `—` | `—` |
| 16 | `data_inicio` | `Date` | `True` | `—` | `—` | `—` |
| 17 | `data_ida` | `Date` | `True` | `—` | `—` | `—` |
| 18 | `data_volta` | `Date` | `True` | `—` | `—` | `—` |
| 19 | `prazo_prestacao` | `Date` | `True` | `—` | `—` | `—` |
| 20 | `destino_pais` | `String(128)` | `True` | `—` | `—` | `—` |
| 21 | `nivel` | `String(64)` | `True` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 22 | `beneficiario` | `String(255)` | `True` | `—` | `—` | `—` |
| 23 | `beneficiario_email` | `String(255)` | `True` | `—` | `—` | `—` |
| 24 | `beneficiario_vinculo` | `String(64)` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 25 | `beneficiario_id` | `String(128)` | `True` | `—` | `—` | `—` |
| 26 | `solicitante_uid` | `String(255)` | `True` | `—` | `—` | `—` |
| 27 | `solicitante_nome` | `String(255)` | `True` | `—` | `—` | `—` |
| 28 | `solicitante_email` | `String(255)` | `True` | `—` | `—` | `—` |
| 29 | `prestacao` | `JSONB` | `True` | `—` | `—` | `—` |
| 30 | `historico` | `JSONB` | `True` | `—` | `—` | `—` |
| 31 | `dados_extras` | `JSONB` | `True` | `—` | `—` | `—` |
| 32 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 33 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.4 `Arquivo` → tabela `arquivos` (`app/models/arquivo.py:15`)
- **Constraints/Índices declarados em `__table_args__`:** ``
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `nome_original` | `String(500)` | `False` | `—` | `—` | `—` |
| 3 | `caminho_relativo` | `String(500)` | `False` | `—` | `—` | `—` |
| 4 | `mime_type` | `String(255)` | `False` | `'application/octet-stream'` | `—` | `—` |
| 5 | `tamanho_bytes` | `BigInteger` | `False` | `—` | `—` | `—` |
| 6 | `data_upload` | `DateTime(timezone=True)` | `False` | `agora_utc` | `—` | `—` |
| 7 | `rede_id` | `String` | `True` | `—` | `ForeignKey('painel_config.rede_id', ondelete='SET NULL')` | `—` |

### 1.1.5 `AuditoriaMutacao` → tabela `auditoria_mutacao` (`app/models/auditoria.py:14`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `True` | `—` | `—` | `—` |
| 3 | `tabela` | `String(64)` | `False` | `—` | `—` | `—` |
| 4 | `registro_id` | `String` | `True` | `—` | `—` | `—` |
| 5 | `operacao` | `String(8)` | `False` | `—` | `—` | `—` |
| 6 | `estado_anterior` | `JSONB` | `True` | `—` | `—` | `—` |
| 7 | `estado_novo` | `JSONB` | `True` | `—` | `—` | `—` |
| 8 | `motivo` | `Text` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 9 | `usuario_id` | `UUID(as_uuid=True)` | `True` | `—` | `—` | `—` |
| 10 | `ocorrido_em` | `DateTime(timezone=True)` | `False` | `agora_utc` | `—` | `—` |

### 1.1.6 `AuditoriaAcessoDados` → tabela `auditoria_acesso_dados` (`app/models/auditoria.py:42`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `usuario_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('usuarios.id', ondelete='SET NULL')` | `—` |
| 3 | `tabela` | `String(64)` | `False` | `—` | `—` | `—` |
| 4 | `registro_id` | `String` | `True` | `—` | `—` | `—` |
| 5 | `operacao` | `String(8)` | `False` | `'READ'` | `—` | `—` |
| 6 | `rede_id` | `String` | `True` | `—` | `—` | `—` |
| 7 | `ip` | `String(45)` | `True` | `—` | `—` | `—` |
| 8 | `ocorrido_em` | `DateTime(timezone=True)` | `False` | `agora_utc` | `—` | `—` |

### 1.1.7 `EventoIaH` → tabela `eventos_iah` (`app/models/casa.py:25`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_eventos_iah_tipo_evento, CheckConstraint:ck_eventos_iah_publico_estimado, CheckConstraint:ck_eventos_iah_publico_internacional`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `instituicao_id` | `String` | `False` | `—` | `—` | `—` |
| 4 | `titulo` | `String` | `False` | `—` | `—` | `—` |
| 5 | `tipo_evento` | `String` | `False` | `—` | `—` | `[FRONTEND]` |
| 6 | `data_realizacao` | `Date` | `False` | `—` | `—` | `—` |
| 7 | `descricao` | `Text` | `False` | `—` | `—` | `—` |
| 8 | `publico_estimado` | `Integer` | `False` | `0` | `—` | `—` |
| 9 | `publico_internacional` | `Integer` | `False` | `0` | `—` | `—` |
| 10 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 11 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 12 | `is_seminario_anual_rede` | `Boolean` | `False` | `False` | `—` | `—` |
| 13 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 14 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 15 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.8 `PresencaEstrangeiro` → tabela `presencas_estrangeiros` (`app/models/casa.py:68`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_presencas_estrangeiros_categoria`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `instituicao_id` | `String` | `False` | `—` | `—` | `—` |
| 4 | `identificador` | `String` | `True` | `—` | `—` | `—` |
| 5 | `nome` | `String` | `False` | `—` | `—` | `—` |
| 6 | `categoria` | `String` | `False` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 7 | `pais_origem` | `String` | `False` | `—` | `—` | `[FRONTEND]` |
| 8 | `tipo_vinculo` | `String` | `False` | `—` | `—` | `[FRONTEND]` |
| 9 | `is_mobilidade_formal` | `Boolean` | `False` | `False` | `—` | `—` |
| 10 | `data_inicio` | `Date` | `False` | `—` | `—` | `—` |
| 11 | `data_fim` | `Date` | `True` | `—` | `—` | `—` |
| 12 | `observacao` | `Text` | `True` | `—` | `—` | `—` |
| 13 | `ppg_id` | `String` | `True` | `—` | `—` | `—` |
| 14 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 15 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 16 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 17 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 18 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.9 `ProjetoCooperacaoAcademica` → tabela `projetos_cooperacao_academica` (`app/models/cooperacao.py:27`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_projetos_cooperacao_fomento, CheckConstraint:ck_projetos_cooperacao_data, CheckConstraint:ck_projetos_coop_regiao`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `instituicao_id` | `String` | `False` | `—` | `—` | `—` |
| 4 | `ppg_id` | `String` | `True` | `—` | `—` | `—` |
| 5 | `nome_projeto` | `String` | `False` | `—` | `—` | `—` |
| 6 | `fomento` | `String` | `False` | `—` | `—` | `—` |
| 7 | `ies_estrangeira_parceira` | `String` | `False` | `—` | `—` | `—` |
| 8 | `pais_parceiro` | `String` | `True` | `—` | `—` | `—` |
| 9 | `regiao_geografica` | `String(32)` | `True` | `—` | `—` | `[DB] [SCHEMA]` |
| 10 | `is_brics` | `Boolean` | `False` | `False` | `—` | `—` |
| 11 | `data_inicio` | `Date` | `True` | `—` | `—` | `—` |
| 12 | `data_assinatura` | `Date` | `True` | `—` | `—` | `—` |
| 13 | `data_fim` | `Date` | `True` | `—` | `—` | `—` |
| 14 | `descricao` | `Text` | `True` | `—` | `—` | `—` |
| 15 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 16 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 17 | `ano_inicio` | `Integer` | `True` | `—` | `—` | `—` |
| 18 | `status` | `String` | `True` | `'ativo'` | `—` | `[SCHEMA] [FRONTEND]` |
| 19 | `valor_captado` | `Numeric` | `True` | `—` | `—` | `—` |
| 20 | `moeda` | `String` | `True` | `'BRL'` | `—` | `—` |
| 21 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 22 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 23 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.10 `AcordoCooperacao` → tabela `acordos_cooperacao` (`app/models/cooperacao.py:81`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_acordos_cooperacao_regiao, CheckConstraint:ck_acordos_cooperacao_tipo, CheckConstraint:ck_acordos_cooperacao_instrumento`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `instituicao_id` | `String` | `False` | `—` | `—` | `—` |
| 4 | `nome_parceiro` | `String` | `False` | `—` | `—` | `—` |
| 5 | `pais` | `String` | `False` | `—` | `—` | `—` |
| 6 | `regiao_geografica` | `String` | `False` | `—` | `—` | `[SCHEMA]` |
| 7 | `is_brics` | `Boolean` | `False` | `False` | `—` | `—` |
| 8 | `tipo_parceria` | `String` | `False` | `—` | `—` | `[SCHEMA]` |
| 9 | `finalidade` | `String` | `True` | `—` | `—` | `—` |
| 10 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 11 | `ppg_id` | `String` | `True` | `—` | `—` | `—` |
| 12 | `nivel_abrangencia` | `String` | `True` | `'institucional'` | `—` | `[SEM_PROTEÇÃO]` |
| 13 | `data_inicio` | `Date` | `True` | `—` | `—` | `—` |
| 14 | `data_fim` | `Date` | `True` | `—` | `—` | `—` |
| 15 | `status` | `String` | `False` | `'ativo'` | `—` | `[SCHEMA] [FRONTEND]` |
| 16 | `descricao` | `Text` | `True` | `—` | `—` | `—` |
| 17 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 18 | `instrumento` | `String(32)` | `True` | `—` | `—` | `[DB]` |
| 19 | `origem` | `String(32)` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 20 | `fonte_externa_id` | `String(120)` | `True` | `—` | `—` | `—` |
| 21 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 22 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 23 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 24 | `ror_id` | `String(64)` | `True` | `—` | `—` | `—` |
| 25 | `ror_nome` | `String(512)` | `True` | `—` | `—` | `—` |
| 26 | `ror_pais` | `String(128)` | `True` | `—` | `—` | `—` |
| 27 | `ror_score` | `Numeric(6, 3)` | `True` | `—` | `—` | `—` |

### 1.1.11 `CotutelaDuplaTitulacao` → tabela `cotutelas_dupla_titulacao` (`app/models/cooperacao.py:158`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_cotutelas_tipo, CheckConstraint:ck_cotutelas_qtd_beneficiados`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `ppg_id` | `String` | `False` | `—` | `—` | `—` |
| 4 | `instituicao_id` | `String` | `True` | `—` | `—` | `—` |
| 5 | `tipo_titulacao` | `String` | `False` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 6 | `ies_estrangeira` | `String` | `False` | `—` | `—` | `—` |
| 7 | `qtd_alunos_beneficiados` | `Integer` | `False` | `0` | `—` | `—` |
| 8 | `ano_referencia` | `Integer` | `True` | `—` | `—` | `—` |
| 9 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 10 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 11 | `descricao` | `Text` | `True` | `—` | `—` | `—` |
| 12 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 13 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.12 `BancaInternacional` → tabela `bancas_internacionais` (`app/models/cooperacao.py:192`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_bancas_regiao`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `ppg_id` | `String` | `False` | `—` | `—` | `—` |
| 4 | `nivel` | `String` | `False` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 5 | `titulo_trabalho` | `String` | `False` | `—` | `—` | `—` |
| 6 | `discente_nome` | `String` | `False` | `—` | `—` | `—` |
| 7 | `membro_estrangeiro_nome` | `String` | `False` | `—` | `—` | `—` |
| 8 | `ies_estrangeira` | `String` | `False` | `—` | `—` | `—` |
| 9 | `pais_estrangeiro` | `String` | `False` | `—` | `—` | `—` |
| 10 | `regiao_geografica` | `String(32)` | `True` | `—` | `—` | `[DB] [SCHEMA]` |
| 11 | `is_brics` | `Boolean` | `False` | `False` | `—` | `—` |
| 12 | `data_defesa` | `Date` | `False` | `—` | `—` | `—` |
| 13 | `formato` | `String` | `False` | `—` | `—` | `—` |
| 14 | `tipo_participacao` | `String` | `True` | `'examinador_externo'` | `—` | `[SEM_PROTEÇÃO]` |
| 15 | `instituicao_id` | `String` | `True` | `—` | `—` | `—` |
| 16 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 17 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 18 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 19 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 20 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.13 `RedeInternacional` → tabela `redes_internacionais` (`app/models/cooperacao.py:235`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `instituicao_id` | `String` | `False` | `—` | `—` | `—` |
| 4 | `ppg_id` | `String` | `True` | `—` | `—` | `—` |
| 5 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 6 | `nome_rede` | `String` | `False` | `—` | `—` | `—` |
| 7 | `sigla` | `String` | `True` | `—` | `—` | `—` |
| 8 | `pais_sede` | `String` | `True` | `—` | `—` | `—` |
| 9 | `regiao_geografica` | `String` | `True` | `—` | `—` | `[SCHEMA]` |
| 10 | `is_brics` | `Boolean` | `False` | `False` | `—` | `—` |
| 11 | `papel_ies` | `String` | `False` | `'membro_pleno'` | `—` | `[DB]` |
| 12 | `qtd_paises` | `Integer` | `True` | `—` | `—` | `—` |
| 13 | `ano_ingresso` | `Integer` | `True` | `—` | `—` | `—` |
| 14 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 15 | `status` | `String` | `False` | `'ativa'` | `—` | `[SCHEMA] [FRONTEND]` |
| 16 | `evidencia_arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 17 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 18 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.14 `VisibilidadeInternacional` → tabela `visibilidade_internacional` (`app/models/cooperacao.py:269`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_visibilidade_cat_part`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `instituicao_id` | `String` | `False` | `—` | `—` | `—` |
| 4 | `ppg_id` | `String` | `True` | `—` | `—` | `—` |
| 5 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 6 | `tipo_registro` | `String` | `False` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 7 | `titulo` | `String` | `False` | `—` | `—` | `—` |
| 8 | `entidade_organizadora` | `String` | `True` | `—` | `—` | `—` |
| 9 | `pais` | `String` | `True` | `—` | `—` | `—` |
| 10 | `regiao_geografica` | `String` | `True` | `—` | `—` | `[SCHEMA]` |
| 11 | `is_brics` | `Boolean` | `False` | `False` | `—` | `—` |
| 12 | `cidade` | `String` | `True` | `—` | `—` | `—` |
| 13 | `data_evento` | `Date` | `True` | `—` | `—` | `—` |
| 14 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 15 | `papel_participacao` | `String` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 16 | `categoria_participante` | `String(24)` | `True` | `—` | `—` | `[DB]` |
| 17 | `publico_estimado` | `Integer` | `True` | `0` | `—` | `—` |
| 18 | `descricao` | `Text` | `True` | `—` | `—` | `—` |
| 19 | `evidencia_arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 20 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 21 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.15 `DisciplinaIoc` → tabela `disciplinas_ioc` (`app/models/curriculo.py:23`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_disciplinas_ioc_semestre, CheckConstraint:ck_disciplinas_ioc_matriculados`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `instituicao_id` | `String` | `True` | `—` | `—` | `—` |
| 4 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 5 | `ppg_id` | `String` | `False` | `—` | `—` | `—` |
| 6 | `nome` | `String` | `False` | `—` | `—` | `—` |
| 7 | `idioma` | `String` | `False` | `—` | `—` | `—` |
| 8 | `ano_letivo` | `Integer` | `False` | `—` | `—` | `—` |
| 9 | `semestre` | `Integer` | `False` | `—` | `—` | `—` |
| 10 | `matriculados` | `Integer` | `False` | `0` | `—` | `—` |
| 11 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 12 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 13 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.16 `IniciativaIoc` → tabela `iniciativas_ioc` (`app/models/curriculo.py:54`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_iniciativas_ioc_participantes_positivos`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `instituicao_id` | `String` | `False` | `—` | `—` | `—` |
| 4 | `ppg_id` | `String` | `True` | `—` | `—` | `—` |
| 5 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 6 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 7 | `nome` | `String` | `False` | `—` | `—` | `—` |
| 8 | `tipo` | `String` | `False` | `—` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 9 | `data_inicio` | `Date` | `False` | `—` | `—` | `—` |
| 10 | `docentes` | `Integer` | `False` | `0` | `—` | `—` |
| 11 | `discentes` | `Integer` | `False` | `0` | `—` | `—` |
| 12 | `tecnicos` | `Integer` | `False` | `0` | `—` | `—` |
| 13 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 14 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 15 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.17 `PlanoAcaoPei` → tabela `plano_acao_pei` (`app/models/governanca.py:28`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `ies` | `String` | `False` | `—` | `—` | `—` |
| 4 | `papel` | `String` | `True` | `—` | `—` | `[FRONTEND]` |
| 5 | `status` | `String` | `True` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 6 | `data_envio` | `Date` | `True` | `—` | `—` | `—` |
| 7 | `alinhamento_pdi` | `JSONB` | `True` | `—` | `—` | `—` |
| 8 | `anuencia` | `JSONB` | `True` | `—` | `—` | `—` |
| 9 | `pdi_referencia` | `JSONB` | `True` | `—` | `—` | `—` |
| 10 | `ato_normativo` | `String` | `True` | `—` | `—` | `—` |
| 11 | `ano_inicio` | `Integer` | `True` | `—` | `—` | `—` |
| 12 | `ano_fim` | `Integer` | `True` | `—` | `—` | `—` |
| 13 | `link_publico` | `String` | `True` | `—` | `—` | `—` |
| 14 | `eixos` | `JSONB` | `True` | `—` | `—` | `—` |
| 15 | `metas_resumo` | `Text` | `True` | `—` | `—` | `—` |
| 16 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 17 | `ano_referencia` | `Integer` | `True` | `—` | `—` | `—` |
| 18 | `pdi_inicio` | `Integer` | `True` | `—` | `—` | `—` |
| 19 | `pdi_fim` | `Integer` | `True` | `—` | `—` | `—` |
| 20 | `pdi_link` | `String(512)` | `True` | `—` | `—` | `—` |
| 21 | `anuencia_responsavel_nome` | `String(255)` | `True` | `—` | `—` | `—` |
| 22 | `anuencia_cargo` | `String(128)` | `True` | `—` | `—` | `—` |
| 23 | `anuencia_data` | `Date` | `True` | `—` | `—` | `—` |
| 24 | `anuencia_arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |

### 1.1.18 `GovernancaIes` → tabela `governanca_ies` (`app/models/governanca.py:63`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_governanca_ies_ppgs_notas_3_4`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `ies` | `String` | `False` | `—` | `—` | `—` |
| 4 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 5 | `unidade_ri` | `String` | `True` | `—` | `—` | `—` |
| 6 | `centro_linguistico` | `String` | `True` | `—` | `—` | `—` |
| 7 | `recursos` | `ARRAY(String)` | `True` | `—` | `—` | `—` |
| 8 | `recursos_descricao` | `Text` | `True` | `—` | `—` | `—` |
| 9 | `sem_recursos` | `Boolean` | `True` | `—` | `—` | `—` |
| 10 | `ppgs_nota_3` | `Integer` | `True` | `0` | `—` | `—` |
| 11 | `ppgs_nota_4` | `Integer` | `True` | `0` | `—` | `—` |
| 12 | `ppgs_nota_5` | `Integer` | `True` | `—` | `—` | `—` |
| 13 | `ppgs_nota_6` | `Integer` | `True` | `—` | `—` | `—` |
| 14 | `ppgs_nota_7` | `Integer` | `True` | `—` | `—` | `—` |
| 15 | `ppgs_total_porte` | `Integer` | `True` | `0` | `—` | `—` |
| 16 | `observacoes` | `Text` | `True` | `—` | `—` | `—` |
| 17 | `semeado_de` | `String` | `True` | `—` | `—` | `—` |
| 18 | `unidade_ri_arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 19 | `centro_linguistico_arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 20 | `recursos_arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |

### 1.1.19 `ComiteRede` → tabela `comites` (`app/models/governanca.py:102`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_comites_tipo`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `tipo_comite` | `String` | `False` | `—` | `—` | `[SCHEMA]` |
| 4 | `descricao` | `Text` | `True` | `—` | `—` | `—` |
| 5 | `ano_vigencia` | `Integer` | `True` | `—` | `—` | `—` |
| 6 | `arquivo_ato_criacao_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 7 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 8 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.20 `MembroComite` → tabela `membros_comite` (`app/models/governanca.py:134`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_membros_comite_papel`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `comite_id` | `UUID(as_uuid=True)` | `False` | `—` | `ForeignKey('comites.id', ondelete='CASCADE')` | `—` |
| 3 | `rede_id` | `String` | `True` | `—` | `—` | `—` |
| 4 | `instituicao_id` | `String` | `False` | `—` | `—` | `—` |
| 5 | `nome_representante` | `String` | `False` | `—` | `—` | `—` |
| 6 | `cargo_institucional` | `String` | `True` | `—` | `—` | `—` |
| 7 | `papel_comite` | `String` | `False` | `—` | `—` | `[DB] [SCHEMA]` |
| 8 | `email` | `String` | `True` | `—` | `—` | `—` |
| 9 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 10 | `ppg_id` | `String` | `True` | `—` | `—` | `—` |
| 11 | `funcao_rede` | `String` | `True` | `—` | `—` | `—` |
| 12 | `data_inicio` | `Date` | `True` | `—` | `—` | `—` |
| 13 | `data_fim` | `Date` | `True` | `—` | `—` | `—` |
| 14 | `status` | `String` | `False` | `'ativo'` | `—` | `[SCHEMA] [FRONTEND]` |
| 15 | `motivo_saida` | `Text` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 16 | `portaria_arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 17 | `nacionalidade` | `String(64)` | `True` | `—` | `—` | `—` |
| 18 | `possui_visto_permanente` | `Boolean` | `True` | `—` | `—` | `—` |
| 19 | `data_comunicacao_capes` | `Date` | `True` | `—` | `—` | `—` |
| 20 | `indicado_por_reuniao_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('reunioes.id', ondelete='SET NULL')` | `—` |
| 21 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 22 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.21 `PlanoGovernanca` → tabela `plano_governanca` (`app/models/governanca.py:194`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `organograma_deliberativo` | `Text` | `True` | `—` | `—` | `—` |
| 4 | `politica_distribuicao_recursos` | `Text` | `True` | `—` | `—` | `—` |
| 5 | `diretrizes_inclusao_assimetrias` | `Text` | `True` | `—` | `—` | `—` |
| 6 | `plano_comunicacao_difusao` | `Text` | `True` | `—` | `—` | `—` |
| 7 | `gestao_riscos_mitigacao` | `Text` | `True` | `—` | `—` | `—` |
| 8 | `contrapartidas_institucionais` | `Text` | `True` | `—` | `—` | `—` |
| 9 | `compartilhamento_conhecimento_sociedade` | `Text` | `True` | `—` | `—` | `—` |
| 10 | `compartilhamento_praticas_gestao` | `Text` | `True` | `—` | `—` | `—` |
| 11 | `justificativa_composicao_rede` | `Text` | `True` | `—` | `—` | `—` |
| 12 | `responsabilidades_comite_gestor` | `Text` | `True` | `—` | `—` | `—` |
| 13 | `responsabilidades_comite_administrativo` | `Text` | `True` | `—` | `—` | `—` |
| 14 | `responsabilidades_coordenadores_tema` | `Text` | `True` | `—` | `—` | `—` |
| 15 | `controle_monitoramento` | `Text` | `True` | `—` | `—` | `—` |
| 16 | `ano_vigencia` | `Integer` | `True` | `—` | `—` | `—` |
| 17 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 18 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 19 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.22 `MarcoGovernanca` → tabela `marcos_governanca` (`app/models/governanca.py:229`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_marcos_governanca_tipo, CheckConstraint:ck_marcos_governanca_status, CheckConstraint:ck_marcos_percentual`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `tipo_marco` | `String` | `False` | `—` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 4 | `data_limite_capes` | `Date` | `False` | `—` | `—` | `—` |
| 5 | `data_entrega_efetiva` | `Date` | `True` | `—` | `—` | `—` |
| 6 | `status_entrega` | `String` | `False` | `'PENDENTE'` | `—` | `[SCHEMA] [FRONTEND]` |
| 7 | `percentual_cumprimento_metas` | `Float` | `True` | `—` | `—` | `—` |
| 8 | `ies` | `String` | `True` | `—` | `—` | `—` |
| 9 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 10 | `projeto_id` | `String` | `True` | `—` | `ForeignKey('projeto.id', ondelete='SET NULL')` | `—` |
| 11 | `arquivo_comprobatorio_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 12 | `reuniao_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('reunioes.id', ondelete='SET NULL')` | `—` |
| 13 | `liberacao_recursos_suspensa` | `Boolean` | `False` | `False` | `—` | `—` |
| 14 | `observacoes` | `Text` | `True` | `—` | `—` | `—` |
| 15 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 16 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.23 `AcaoComunicacao` → tabela `acoes_comunicacao` (`app/models/governanca.py:279`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_acoes_comunicacao_tipo_midia, CheckConstraint:ck_acoes_comunicacao_idioma`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `data_publicacao` | `Date` | `False` | `—` | `—` | `—` |
| 4 | `tipo_midia` | `String` | `False` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 5 | `idioma` | `String` | `False` | `—` | `—` | `—` |
| 6 | `titulo_acao` | `String` | `False` | `—` | `—` | `—` |
| 7 | `url_comprovacao` | `String` | `True` | `—` | `—` | `—` |
| 8 | `cita_capes` | `Boolean` | `False` | `False` | `—` | `—` |
| 9 | `instituicao_id` | `String` | `True` | `—` | `—` | `—` |
| 10 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 11 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 12 | `canal` | `String` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 13 | `autor` | `String` | `True` | `—` | `—` | `—` |
| 14 | `destaque` | `Boolean` | `False` | `False` | `—` | `—` |
| 15 | `resumo` | `Text` | `True` | `—` | `—` | `—` |
| 16 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 17 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 18 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 19 | `link_ok` | `Boolean` | `True` | `—` | `—` | `—` |
| 20 | `link_status` | `Integer` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 21 | `link_verificado_em` | `DateTime(timezone=True)` | `True` | `—` | `—` | `—` |

### 1.1.24 `CompartilhamentoInfraestrutura` → tabela `compartilhamento_infraestrutura` (`app/models/governanca.py:330`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_compartilhamento_ies_distintas`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `ies_cedente_id` | `String` | `False` | `—` | `—` | `—` |
| 4 | `ies_beneficiaria_id` | `String` | `False` | `—` | `—` | `—` |
| 5 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 6 | `tipo_infraestrutura` | `String` | `False` | `—` | `—` | `[FRONTEND]` |
| 7 | `descricao_uso` | `Text` | `True` | `—` | `—` | `—` |
| 8 | `qtd_beneficiarios` | `Integer` | `True` | `0` | `—` | `—` |
| 9 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 10 | `evidencia_arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 11 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 12 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.25 `SolicitacaoCapes` → tabela `solicitacoes_capes` (`app/models/governanca.py:385`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `projeto_id` | `String` | `True` | `—` | `ForeignKey('projeto.id', ondelete='SET NULL')` | `—` |
| 4 | `bolsa_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('bolsas_mobilidade.id', ondelete='SET NULL')` | `—` |
| 5 | `tipo` | `String(64)` | `False` | `'informacoes_adicionais'` | `—` | `[SCHEMA] [FRONTEND]` |
| 6 | `descricao` | `Text` | `True` | `—` | `—` | `—` |
| 7 | `data_solicitacao` | `Date` | `False` | `—` | `—` | `—` |
| 8 | `prazo` | `Date` | `False` | `—` | `—` | `—` |
| 9 | `data_resposta` | `Date` | `True` | `—` | `—` | `—` |
| 10 | `status` | `String(32)` | `False` | `'pendente'` | `—` | `[SCHEMA] [FRONTEND]` |
| 11 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 12 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 13 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.26 `ParceiroNaoAcademico` → tabela `parceiros_nao_academicos` (`app/models/impacto.py:26`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_parceiros_tipo`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `instituicao_id` | `String` | `False` | `—` | `—` | `—` |
| 4 | `tema_id` | `String` | `False` | `—` | `—` | `—` |
| 5 | `nome_entidade` | `String` | `False` | `—` | `—` | `—` |
| 6 | `tipo_entidade` | `String` | `False` | `—` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 7 | `eixos_atuacao` | `ARRAY(String)` | `False` | `text("'{}'")` | `—` | `—` |
| 8 | `justificativa` | `Text` | `False` | `—` | `—` | `—` |
| 9 | `data_inicio` | `Date` | `True` | `—` | `—` | `—` |
| 10 | `data_fim` | `Date` | `True` | `—` | `—` | `—` |
| 11 | `status` | `String` | `False` | `'ativo'` | `—` | `[SCHEMA] [FRONTEND]` |
| 12 | `pais` | `String` | `True` | `'Brasil'` | `—` | `—` |
| 13 | `is_internacional` | `Boolean` | `False` | `False` | `—` | `—` |
| 14 | `instrumento_formalizacao` | `String` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 15 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 16 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 17 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 18 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 19 | `ror_id` | `String(64)` | `True` | `—` | `—` | `—` |
| 20 | `ror_nome` | `String(512)` | `True` | `—` | `—` | `—` |
| 21 | `ror_pais` | `String(128)` | `True` | `—` | `—` | `—` |
| 22 | `ror_score` | `Numeric(6, 3)` | `True` | `—` | `—` | `—` |

### 1.1.27 `ProducaoImpactoSociedade` → tabela `producoes_impacto_sociedade` (`app/models/impacto.py:72`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `instituicao_id` | `String` | `False` | `—` | `—` | `—` |
| 4 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 5 | `parceiro_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('parceiros_nao_academicos.id', ondelete='SET NULL')` | `—` |
| 6 | `nome_parceiro` | `String` | `True` | `—` | `—` | `—` |
| 7 | `titulo` | `String` | `False` | `—` | `—` | `—` |
| 8 | `tipo_producao` | `String` | `True` | `'tecnica'` | `—` | `[FRONTEND]` |
| 9 | `impacto_gerado` | `Text` | `True` | `—` | `—` | `—` |
| 10 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 11 | `autores` | `Text` | `True` | `—` | `—` | `—` |
| 12 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 13 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 14 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.28 `DimensaoIndicador` → tabela `dimensao_indicador` (`app/models/indicadores.py:26`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_dimensao_indicador_fase, CheckConstraint:ck_dimensao_indicador_tipo, CheckConstraint:ck_dimensao_indicador_dim, CheckConstraint:ck_dimensao_indicador_marco, CheckConstraint:ck_dimensao_indicador_ano_ref`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `dim` | `Integer` | `True` | `—` | `—` | `—` |
| 4 | `nome` | `String` | `True` | `—` | `—` | `—` |
| 5 | `valor` | `Numeric` | `True` | `—` | `—` | `—` |
| 6 | `meta` | `Numeric` | `True` | `—` | `—` | `—` |
| 7 | `label` | `String` | `True` | `—` | `—` | `—` |
| 8 | `ies` | `String` | `True` | `—` | `—` | `—` |
| 9 | `ppg` | `String` | `True` | `—` | `—` | `—` |
| 10 | `data_inicio` | `Date` | `True` | `—` | `—` | `—` |
| 11 | `atualizado_em` | `Date` | `True` | `—` | `—` | `—` |
| 12 | `atualizado_por` | `String` | `True` | `—` | `—` | `—` |
| 13 | `fonte_auto` | `String` | `True` | `—` | `—` | `—` |
| 14 | `tipo` | `String` | `True` | `—` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 15 | `unidade` | `String` | `True` | `—` | `—` | `—` |
| 16 | `proxima` | `Date` | `True` | `—` | `—` | `—` |
| 17 | `observacao` | `Text` | `True` | `—` | `—` | `—` |
| 18 | `periodo_referencia` | `String` | `True` | `—` | `—` | `—` |
| 19 | `plano_acao_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('plano_acao.id', ondelete='CASCADE')` | `—` |
| 20 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 21 | `marco_ano_avaliacao` | `String` | `True` | `—` | `—` | `—` |
| 22 | `ano_referencia` | `Integer` | `True` | `—` | `—` | `—` |
| 23 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 24 | `fase_projeto` | `String(32)` | `True` | `—` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 25 | `situacao_atual_qualitativa` | `String(64)` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 26 | `meta_intermediaria_texto` | `Text` | `True` | `—` | `—` | `—` |
| 27 | `meta_final_texto` | `Text` | `True` | `—` | `—` | `—` |
| 28 | `chave` | `String(128)` | `True` | `—` | `—` | `—` |
| 29 | `formula` | `Text` | `True` | `—` | `—` | `—` |
| 30 | `limitacao` | `Text` | `True` | `—` | `—` | `—` |
| 31 | `calculado_em` | `DateTime(timezone=True)` | `True` | `—` | `—` | `—` |
| 32 | `valor_mudou_em` | `DateTime(timezone=True)` | `True` | `—` | `—` | `—` |

### 1.1.29 `DimensaoBaselineItem` → tabela `dimensao_baseline_item` (`app/models/indicadores.py:93`)
- **Constraints/Índices declarados em `__table_args__`:** `UniqueConstraint:uq_dim_baseline_item, CheckConstraint:ck_dim_baseline_item_dimensao, CheckConstraint:ck_dim_baseline_item_ano`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `ies` | `String` | `False` | `—` | `—` | `—` |
| 4 | `dimensao` | `Integer` | `False` | `—` | `—` | `—` |
| 5 | `subdimensao_codigo` | `String(64)` | `False` | `—` | `—` | `—` |
| 6 | `ano_referencia` | `Integer` | `True` | `—` | `—` | `—` |
| 7 | `valor` | `Numeric` | `True` | `—` | `—` | `—` |
| 8 | `unidade` | `String(16)` | `True` | `—` | `—` | `—` |
| 9 | `fonte` | `String(64)` | `True` | `—` | `—` | `—` |
| 10 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 11 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.30 `DimensaoBaseline` → tabela `dimensao_baseline` (`app/models/indicadores.py:135`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `ies` | `String` | `False` | `—` | `—` | `—` |
| 4 | `label` | `String` | `True` | `—` | `—` | `—` |
| 5 | `vals` | `ARRAY(Integer)` | `True` | `—` | `—` | `—` |
| 6 | `ordem` | `Integer` | `True` | `—` | `—` | `—` |

### 1.1.31 `DiagnosticoMobilidade` → tabela `diagnostico_mobilidade` (`app/models/mobilidade.py:27`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_diagnostico_mobilidade_continente, CheckConstraint:ck_diagnostico_mobilidade_tipo_fluxo, CheckConstraint:ck_diagnostico_mobilidade_qtd_bolsas, CheckConstraint:ck_diag_mob_formato, CheckConstraint:ck_diag_mob_categoria, CheckConstraint:ck_diag_mob_ano`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `instituicao_id` | `String` | `False` | `—` | `—` | `—` |
| 4 | `continente` | `String` | `False` | `—` | `—` | `—` |
| 5 | `tipo_fluxo` | `String` | `False` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 6 | `modalidade` | `String` | `False` | `—` | `—` | `[FRONTEND]` |
| 7 | `qtd_bolsas` | `Integer` | `False` | `0` | `—` | `—` |
| 8 | `ano_referencia` | `Integer` | `True` | `—` | `—` | `—` |
| 9 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 10 | `categoria_beneficiario` | `String` | `True` | `—` | `—` | `[DB] [FRONTEND]` |
| 11 | `agencia_fomento` | `String` | `True` | `—` | `—` | `—` |
| 12 | `com_acordo` | `Boolean` | `True` | `—` | `—` | `—` |
| 13 | `is_brics` | `Boolean` | `False` | `False` | `—` | `—` |
| 14 | `pais` | `String(128)` | `True` | `—` | `—` | `—` |
| 15 | `formato` | `String(12)` | `True` | `—` | `—` | `—` |
| 16 | `mantenedora` | `String(128)` | `True` | `—` | `—` | `—` |
| 17 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 18 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 19 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.32 `BolsaMobilidade` → tabela `bolsas_mobilidade` (`app/models/mobilidade.py:87`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_bolsas_mobilidade_tipo_fluxo, CheckConstraint:ck_bolsas_origem_registro, CheckConstraint:ck_bolsas_mobilidade_ano, CheckConstraint:ck_bolsas_modalidade, CheckConstraint:ck_bolsas_modalidade_fluxo, CheckConstraint:ck_bolsas_duracao_modalidade, CheckConstraint:ck_bolsas_fracionamento_range, CheckConstraint:ck_bolsas_fracionamento_pvb, CheckConstraint:ck_bolsas_duracao_acumulada_36, CheckConstraint:ck_bolsas_status, CheckConstraint:ck_bolsas_finalidade_capacitacao, CheckConstraint:ck_bolsas_qtd_dependentes, CheckConstraint:ck_bolsas_situacao_retorno, CheckConstraint:ck_bolsas_formato, CheckConstraint:ck_bolsas_categoria, CheckConstraint:ck_bolsas_janela, CheckConstraint:ck_bolsas_situacao_selecao`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `instituicao_id` | `String` | `False` | `—` | `—` | `—` |
| 4 | `beneficiario_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('beneficiarios.id', ondelete='SET NULL')` | `—` |
| 5 | `beneficiario_nome` | `String` | `True` | `—` | `—` | `—` |
| 6 | `modalidade` | `String` | `False` | `—` | `—` | `[DB] [FRONTEND]` |
| 7 | `duracao_meses` | `Numeric` | `True` | `—` | `—` | `—` |
| 8 | `duracao_dias` | `Integer` | `True` | `—` | `—` | `—` |
| 9 | `tipo_fluxo` | `String` | `False` | `—` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 10 | `pais_destino` | `String` | `True` | `—` | `—` | `—` |
| 11 | `pais_origem` | `String` | `True` | `—` | `—` | `[FRONTEND]` |
| 12 | `continente` | `String` | `True` | `—` | `—` | `—` |
| 13 | `is_brics` | `Boolean` | `False` | `False` | `—` | `—` |
| 14 | `formato` | `String(12)` | `False` | `'presencial'` | `—` | `—` |
| 15 | `com_acordo` | `Boolean` | `False` | `False` | `—` | `—` |
| 16 | `acordo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('acordos_cooperacao.id', ondelete='SET NULL')` | `—` |
| 17 | `categoria_beneficiario` | `String` | `True` | `—` | `—` | `[DB] [FRONTEND]` |
| 18 | `ppg_id` | `String` | `True` | `—` | `—` | `—` |
| 19 | `fonte_recurso` | `String` | `True` | `—` | `—` | `—` |
| 20 | `data_inicio` | `Date` | `True` | `—` | `—` | `—` |
| 21 | `data_fim` | `Date` | `True` | `—` | `—` | `—` |
| 22 | `status` | `String` | `True` | `'planejada'` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 23 | `janela` | `String(16)` | `True` | `—` | `—` | `[DB]` |
| 24 | `situacao_selecao` | `String(32)` | `True` | `—` | `—` | `[DB]` |
| 25 | `valor_mensal` | `Numeric` | `True` | `—` | `—` | `—` |
| 26 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 27 | `projeto_id` | `String` | `True` | `—` | `—` | `—` |
| 28 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 29 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 30 | `edital_interno_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('editais_internos.id', ondelete='SET NULL')` | `—` |
| 31 | `origem_registro` | `String` | `False` | `'MANUAL_EXTERNO'` | `—` | `[SCHEMA] [FRONTEND]` |
| 32 | `declaracao_ausencia_parentesco` | `Boolean` | `False` | `False` | `—` | `—` |
| 33 | `valor_mensalidade` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 34 | `valor_auxilio_deslocamento` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 35 | `valor_auxilio_instalacao` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 36 | `valor_seguro_saude` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 37 | `valor_adicional_localidade` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 38 | `is_cidade_alto_custo` | `Boolean` | `False` | `False` | `—` | `—` |
| 39 | `moeda` | `String(8)` | `False` | `'BRL'` | `—` | `—` |
| 40 | `taxa_conversao` | `Numeric(10, 4)` | `True` | `—` | `—` | `—` |
| 41 | `valor_total_concessao` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 42 | `qtd_periodos_fracionamento` | `Integer` | `False` | `1` | `—` | `—` |
| 43 | `duracao_acumulada_meses` | `Numeric(5, 1)` | `True` | `—` | `—` | `—` |
| 44 | `bolsa_origem_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('bolsas_mobilidade.id', ondelete='SET NULL')` | `[SEM_PROTEÇÃO]` |
| 45 | `data_retorno_brasil` | `Date` | `True` | `—` | `—` | `—` |
| 46 | `intersticio_inicio` | `Date` | `True` | `—` | `—` | `—` |
| 47 | `intersticio_fim` | `Date` | `True` | `—` | `—` | `—` |
| 48 | `declaracao_nao_acumulacao` | `Boolean` | `False` | `False` | `—` | `—` |
| 49 | `data_suspensao` | `Date` | `True` | `—` | `—` | `—` |
| 50 | `data_retomada` | `Date` | `True` | `—` | `—` | `—` |
| 51 | `motivo_suspensao` | `String(64)` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 52 | `finalidade_capacitacao` | `String(64)` | `True` | `—` | `—` | `—` |
| 53 | `qtd_dependentes` | `Integer` | `False` | `0` | `—` | `—` |
| 54 | `valor_adicional_dependente_mensal` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 55 | `valor_adicional_dependente_deslocamento` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 56 | `valor_adicional_dependente_instalacao` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 57 | `valor_adicional_dependente_seguro` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 58 | `data_retorno_previsto` | `Date` | `True` | `—` | `—` | `—` |
| 59 | `situacao_retorno` | `String(32)` | `True` | `—` | `—` | `[DB] [FRONTEND]` |
| 60 | `intersticio_adiado_ate` | `Date` | `True` | `—` | `—` | `—` |
| 61 | `criado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 62 | `atualizado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 63 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 64 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.33 `MissaoTrabalho` → tabela `missoes_trabalho` (`app/models/mobilidade.py:265`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_missoes_trabalho_duracao_dias, CheckConstraint:ck_missoes_origem_registro, CheckConstraint:ck_missoes_trabalho_nivel_exclusivo, CheckConstraint:ck_missoes_trabalho_ano, CheckConstraint:ck_missoes_tipo_fluxo, CheckConstraint:ck_missoes_grupo_portaria_132, CheckConstraint:ck_missoes_fonte_recurso, CheckConstraint:ck_missoes_fluxo_pais, CheckConstraint:ck_missoes_sem_diaria_outra_fonte, CheckConstraint:ck_missoes_fluxo_in_grupo_b, CheckConstraint:ck_missoes_sem_seguro_cortesia, CheckConstraint:ck_missoes_continente, CheckConstraint:ck_missoes_formato, CheckConstraint:ck_missoes_categoria_membro`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `titulo` | `String` | `False` | `—` | `—` | `—` |
| 4 | `descricao` | `Text` | `True` | `—` | `—` | `—` |
| 5 | `membro_nome` | `String` | `True` | `—` | `—` | `—` |
| 6 | `pais_destino` | `String` | `True` | `—` | `—` | `—` |
| 7 | `duracao_dias` | `Integer` | `False` | `—` | `—` | `—` |
| 8 | `auxilio_deslocamento` | `Boolean` | `False` | `False` | `—` | `—` |
| 9 | `seguro_viagem` | `Boolean` | `False` | `False` | `—` | `—` |
| 10 | `instituicao_id` | `String` | `True` | `—` | `—` | `—` |
| 11 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 12 | `projeto_id` | `String` | `True` | `—` | `—` | `—` |
| 13 | `data_inicio` | `Date` | `True` | `—` | `—` | `—` |
| 14 | `data_fim` | `Date` | `True` | `—` | `—` | `—` |
| 15 | `valor_total` | `Numeric` | `True` | `—` | `—` | `—` |
| 16 | `categoria_membro` | `String` | `True` | `—` | `—` | `[DB] [FRONTEND]` |
| 17 | `tipo_missao` | `String` | `True` | `—` | `—` | `[FRONTEND]` |
| 18 | `com_acordo` | `Boolean` | `False` | `False` | `—` | `—` |
| 19 | `acordo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('acordos_cooperacao.id', ondelete='SET NULL')` | `—` |
| 20 | `valor_passagens` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 21 | `valor_diarias` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 22 | `valor_seguro` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 23 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 24 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 25 | `origem_registro` | `String` | `False` | `'MANUAL_EXTERNO'` | `—` | `[SCHEMA] [FRONTEND]` |
| 26 | `declaracao_ausencia_parentesco` | `Boolean` | `False` | `False` | `—` | `—` |
| 27 | `tipo_fluxo` | `String(3)` | `False` | `'OUT'` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 28 | `pais_origem` | `String(128)` | `True` | `—` | `—` | `[DB] [FRONTEND]` |
| 29 | `grupo_pais_portaria_132` | `String(1)` | `True` | `—` | `—` | `—` |
| 30 | `valor_diaria_unitario` | `Numeric(10, 2)` | `True` | `—` | `—` | `—` |
| 31 | `moeda_diaria` | `String(8)` | `True` | `—` | `—` | `—` |
| 32 | `qtd_diarias` | `Numeric(5, 1)` | `True` | `—` | `—` | `—` |
| 33 | `diarias_equivalentes_auxpe` | `Numeric(5, 1)` | `True` | `—` | `—` | `—` |
| 34 | `fonte_recurso` | `String(32)` | `True` | `—` | `—` | `—` |
| 35 | `recebe_diaria_outra_fonte` | `Boolean` | `False` | `False` | `—` | `—` |
| 36 | `membro_comite_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('membros_comite.id', ondelete='SET NULL')` | `—` |
| 37 | `taxa_conversao_bc` | `Numeric(12, 6)` | `True` | `—` | `—` | `—` |
| 38 | `data_pagamento_diaria` | `Date` | `True` | `—` | `—` | `—` |
| 39 | `afastamento_arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 40 | `seguro_cortesia` | `Boolean` | `False` | `False` | `—` | `—` |
| 41 | `continente` | `String(32)` | `True` | `—` | `—` | `—` |
| 42 | `is_brics` | `Boolean` | `False` | `False` | `—` | `—` |
| 43 | `formato` | `String(16)` | `False` | `'presencial'` | `—` | `—` |
| 44 | `criado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 45 | `atualizado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 46 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 47 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.34 `BolsaPeriodo` → tabela `bolsa_periodos` (`app/models/mobilidade.py:400`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_bolsa_periodos_datas`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `bolsa_id` | `UUID(as_uuid=True)` | `False` | `—` | `ForeignKey('bolsas_mobilidade.id', ondelete='CASCADE')` | `—` |
| 3 | `ordem` | `Integer` | `False` | `1` | `—` | `—` |
| 4 | `inicio` | `Date` | `False` | `—` | `—` | `—` |
| 5 | `fim` | `Date` | `False` | `—` | `—` | `—` |
| 6 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.35 `CatalogoValorBeneficio` → tabela `catalogo_valor_beneficio` (`app/models/mobilidade.py:421`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `modalidade` | `String(64)` | `True` | `—` | `—` | `[FRONTEND]` |
| 3 | `beneficio` | `String(64)` | `False` | `—` | `—` | `—` |
| 4 | `moeda` | `String(8)` | `False` | `—` | `—` | `—` |
| 5 | `regiao` | `String(64)` | `True` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 6 | `condicao_familiar` | `String(32)` | `True` | `—` | `—` | `—` |
| 7 | `valor` | `Numeric(14, 2)` | `False` | `—` | `—` | `—` |
| 8 | `portaria` | `String(64)` | `False` | `—` | `—` | `—` |
| 9 | `vigencia_inicio` | `Date` | `False` | `—` | `—` | `—` |
| 10 | `ativo` | `Boolean` | `False` | `True` | `—` | `—` |
| 11 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.36 `CatalogoPaisMoeda` → tabela `catalogo_pais_moeda` (`app/models/mobilidade.py:444`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `pais` [PK] | `String(128)` | `False` | `—` | `—` | `—` |
| 2 | `moeda` | `String(8)` | `False` | `—` | `—` | `—` |
| 3 | `regiao` | `String(64)` | `True` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 4 | `portaria` | `String(64)` | `False` | `'Portaria CAPES nº 1/2020'` | `—` | `—` |

### 1.1.37 `CatalogoCidadeAltoCusto` → tabela `catalogo_cidade_alto_custo` (`app/models/mobilidade.py:460`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `cidade` | `String(128)` | `False` | `—` | `—` | `—` |
| 3 | `pais` | `String(128)` | `False` | `—` | `—` | `—` |
| 4 | `cidade_normalizada` | `String(128)` | `False` | `—` | `—` | `—` |
| 5 | `pais_normalizado` | `String(128)` | `False` | `—` | `—` | `—` |
| 6 | `portaria` | `String(64)` | `False` | `'Portaria CAPES nº 315/2024'` | `—` | `—` |
| 7 | `ativo` | `Boolean` | `False` | `True` | `—` | `—` |
| 8 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.38 `BolsaAnexo` → tabela `bolsa_anexos` (`app/models/mobilidade.py:485`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_bolsa_anexos_vinculo`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `bolsa_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('bolsas_mobilidade.id', ondelete='CASCADE')` | `—` |
| 3 | `missao_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('missoes_trabalho.id', ondelete='CASCADE')` | `—` |
| 4 | `tipo_documento` | `String(64)` | `False` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 5 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 6 | `observacao` | `Text` | `True` | `—` | `—` | `—` |
| 7 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.39 `RiscoInstitucional` → tabela `riscos` (`app/models/onda0_entidades.py:27`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `instituicao_id` | `String` | `True` | `—` | `—` | `—` |
| 4 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 5 | `ano_referencia` | `Integer` | `True` | `—` | `—` | `—` |
| 6 | `titulo` | `String` | `False` | `—` | `—` | `—` |
| 7 | `categoria` | `String` | `True` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 8 | `probabilidade` | `String` | `True` | `—` | `—` | `—` |
| 9 | `impacto` | `String` | `True` | `—` | `—` | `—` |
| 10 | `responsavel` | `String` | `True` | `—` | `—` | `—` |
| 11 | `status` | `String` | `True` | `'identificado'` | `—` | `[SCHEMA] [FRONTEND]` |
| 12 | `mitigacao` | `Text` | `True` | `—` | `—` | `—` |
| 13 | `prazo_mitigacao` | `Date` | `True` | `—` | `—` | `—` |
| 14 | `evidencia_arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='RESTRICT')` | `—` |
| 15 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 16 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.40 `ReuniaoRede` → tabela `reunioes` (`app/models/onda0_entidades.py:59`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `ies` | `String` | `True` | `—` | `—` | `—` |
| 4 | `instancia` | `String` | `True` | `—` | `—` | `—` |
| 5 | `data` | `Date` | `True` | `—` | `—` | `—` |
| 6 | `primeira_reuniao` | `Boolean` | `True` | `False` | `—` | `—` |
| 7 | `pauta` | `Text` | `True` | `—` | `—` | `—` |
| 8 | `participantes` | `JSONB` | `True` | `—` | `—` | `—` |
| 9 | `deliberacoes` | `Text` | `True` | `—` | `—` | `—` |
| 10 | `data_envio_capes` | `Date` | `True` | `—` | `—` | `—` |
| 11 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 12 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 13 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 14 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 15 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.41 `ReuniaoParticipante` → tabela `reuniao_participantes` (`app/models/onda0_entidades.py:90`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `reuniao_id` | `UUID(as_uuid=True)` | `False` | `—` | `ForeignKey('reunioes.id', ondelete='CASCADE')` | `—` |
| 3 | `membro_comite_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('membros_comite.id', ondelete='SET NULL')` | `—` |
| 4 | `nome` | `String(255)` | `False` | `—` | `—` | `—` |
| 5 | `instituicao_id` | `String(64)` | `True` | `—` | `—` | `—` |
| 6 | `papel` | `String(64)` | `True` | `—` | `—` | `[FRONTEND]` |
| 7 | `presente` | `Boolean` | `False` | `True` | `—` | `—` |
| 8 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.42 `TermoOutorga` → tabela `termos` (`app/models/onda0_entidades.py:114`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_termos_tipo, CheckConstraint:ck_termos_coerencia`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `ies` | `String` | `True` | `—` | `—` | `—` |
| 4 | `tipo` | `String` | `True` | `—` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 5 | `numero_processo` | `String` | `True` | `—` | `—` | `—` |
| 6 | `parte_tipo` | `String` | `True` | `—` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 7 | `parte_id` | `String` | `True` | `—` | `—` | `—` |
| 8 | `data_assinatura` | `Date` | `True` | `—` | `—` | `—` |
| 9 | `local_assinatura` | `String` | `True` | `—` | `—` | `—` |
| 10 | `vigencia_inicio` | `Date` | `True` | `—` | `—` | `—` |
| 11 | `vigencia_fim` | `Date` | `True` | `—` | `—` | `—` |
| 12 | `data_envio_capes` | `Date` | `True` | `—` | `—` | `—` |
| 13 | `codigo_validacao_capes` | `String` | `True` | `—` | `—` | `—` |
| 14 | `status` | `String` | `True` | `'vigente'` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 15 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 16 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 17 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 18 | `bolsa_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('bolsas_mobilidade.id', ondelete='SET NULL')` | `—` |
| 19 | `assinatura_dirigente_maximo` | `Boolean` | `False` | `False` | `—` | `—` |
| 20 | `assinatura_pro_reitor` | `Boolean` | `False` | `False` | `—` | `—` |
| 21 | `nome_dirigente` | `String(160)` | `True` | `—` | `—` | `—` |
| 22 | `data_assinatura_dirigente` | `Date` | `True` | `—` | `—` | `—` |
| 23 | `nome_pro_reitor` | `String(160)` | `True` | `—` | `—` | `—` |
| 24 | `data_assinatura_pro_reitor` | `Date` | `True` | `—` | `—` | `—` |
| 25 | `data_envio_pela_capes` | `Date` | `True` | `—` | `—` | `—` |
| 26 | `projeto_id` | `String(128)` | `True` | `—` | `—` | `—` |
| 27 | `beneficiario_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('beneficiarios.id', ondelete='SET NULL')` | `—` |
| 28 | `ies_parte` | `String(64)` | `True` | `—` | `—` | `—` |
| 29 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 30 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.43 `PlanoTrabalhoAnual` → tabela `plano_trabalho_anual` (`app/models/onda0_entidades.py:178`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String(64)` | `False` | `—` | `—` | `—` |
| 3 | `nivel` | `String(32)` | `False` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 4 | `referencia_id` | `String(128)` | `True` | `—` | `—` | `—` |
| 5 | `exercicio` | `Integer` | `False` | `—` | `—` | `—` |
| 6 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 7 | `aprovado_capes_em` | `Date` | `True` | `—` | `—` | `—` |
| 8 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.44 `DespesaRede` → tabela `despesas` (`app/models/onda0_entidades.py:200`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_despesas_tipo, CheckConstraint:ck_despesas_rubrica, CheckConstraint:ck_despesas_meio_pagamento, CheckConstraint:ck_despesas_saque_limite, CheckConstraint:ck_despesas_ted_limite, CheckConstraint:ck_despesas_exercicio`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `ies` | `String` | `True` | `—` | `—` | `—` |
| 4 | `tema` | `String` | `True` | `—` | `—` | `—` |
| 5 | `projeto_id` | `String` | `True` | `—` | `ForeignKey('projeto.id', ondelete='SET NULL')` | `—` |
| 6 | `pedido_id` | `String` | `True` | `—` | `—` | `—` |
| 7 | `data_despesa` | `Date` | `True` | `—` | `—` | `—` |
| 8 | `tipo_despesa` | `String` | `True` | `—` | `—` | `[DB] [FRONTEND]` |
| 9 | `subtipo_despesa` | `Text` | `True` | `—` | `—` | `—` |
| 10 | `forma_pagamento` | `String` | `True` | `—` | `—` | `—` |
| 11 | `numero_comprovante` | `String` | `True` | `—` | `—` | `—` |
| 12 | `declaracao_ausencia_parentesco` | `Boolean` | `False` | `False` | `—` | `—` |
| 13 | `valor` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 14 | `orcamento_id` | `String` | `True` | `—` | `ForeignKey('orcamento.id', ondelete='RESTRICT')` | `—` |
| 15 | `repasse_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('repasses.id', ondelete='RESTRICT')` | `—` |
| 16 | `instituicao_id` | `String` | `True` | `—` | `—` | `—` |
| 17 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 18 | `exercicio` | `Integer` | `True` | `—` | `—` | `—` |
| 19 | `rubrica` | `String` | `True` | `—` | `—` | `[DB] [FRONTEND]` |
| 20 | `subrubrica_codigo` | `String(64)` | `True` | `—` | `ForeignKey('catalogo_subrubrica_auxpe.codigo')` | `[DB] [FRONTEND]` |
| 21 | `justificativa_necessidade` | `Text` | `True` | `—` | `—` | `—` |
| 22 | `meio_pagamento_auxpe` | `String` | `True` | `—` | `—` | `[DB] [FRONTEND]` |
| 23 | `favorecido_documento` | `String(20)` | `True` | `—` | `—` | `—` |
| 24 | `favorecido_nome` | `String(255)` | `True` | `—` | `—` | `—` |
| 25 | `favorecido_tipo_documento` | `String(8)` | `True` | `—` | `—` | `[DB] [FRONTEND]` |
| 26 | `vedacao_verificada` | `Boolean` | `True` | `False` | `—` | `—` |
| 27 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='RESTRICT')` | `—` |
| 28 | `criado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 29 | `atualizado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 30 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 31 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 32 | `chave` | `String(160)` | `True` | `—` | `—` | `—` |
| 33 | `status` | `String(32)` | `True` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 34 | `descricao` | `Text` | `True` | `—` | `—` | `—` |
| 35 | `fonte` | `String(32)` | `True` | `—` | `—` | `—` |
| 36 | `natureza_despesa` | `String(32)` | `True` | `—` | `—` | `[FRONTEND]` |
| 37 | `beneficiario_id` | `String(128)` | `True` | `—` | `—` | `—` |
| 38 | `cancelada` | `Boolean` | `True` | `False` | `—` | `—` |
| 39 | `moeda` | `String(8)` | `True` | `'BRL'` | `—` | `—` |
| 40 | `valor_moeda_original` | `Numeric(15, 2)` | `True` | `—` | `—` | `—` |
| 41 | `taxa_conversao` | `Numeric(12, 6)` | `True` | `—` | `—` | `—` |
| 42 | `favorecido_socios_declarados` | `Boolean` | `False` | `False` | `—` | `—` |
| 43 | `plano_trabalho_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('plano_trabalho_anual.id', ondelete='SET NULL')` | `—` |
| 44 | `dados_extras` | `JSONB` | `True` | `—` | `—` | `—` |

### 1.1.45 `RepasseRecurso` → tabela `repasses` (`app/models/onda0_entidades.py:305`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_repasses_instrumento, CheckConstraint:ck_repasses_ano`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `ies` | `String` | `True` | `—` | `—` | `—` |
| 4 | `numero_auxpe` | `String` | `True` | `—` | `—` | `—` |
| 5 | `numero_processo` | `String` | `True` | `—` | `—` | `—` |
| 6 | `situacao` | `String` | `True` | `—` | `—` | `[FRONTEND]` |
| 7 | `tipo_instrumento` | `String` | `True` | `—` | `—` | `[DB] [FRONTEND]` |
| 8 | `valor_repassado` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 9 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 10 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 11 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 12 | `chave` | `String(128)` | `True` | `—` | `—` | `—` |
| 13 | `fonte` | `String(32)` | `True` | `—` | `—` | `—` |
| 14 | `projeto_id` | `String` | `True` | `—` | `—` | `—` |
| 15 | `vigencia_inicio` | `Date` | `True` | `—` | `—` | `—` |
| 16 | `vigencia_fim` | `Date` | `True` | `—` | `—` | `—` |
| 17 | `prazo_prestacao_contas` | `Date` | `True` | `—` | `—` | `—` |
| 18 | `parcelas` | `JSONB` | `True` | `—` | `—` | `—` |
| 19 | `cronograma_desembolso` | `JSONB` | `True` | `—` | `—` | `—` |
| 20 | `data_repasse` | `Date` | `True` | `—` | `—` | `—` |
| 21 | `valor_bruto` | `Numeric(15, 2)` | `True` | `—` | `—` | `—` |
| 22 | `valor_liquido` | `Numeric(15, 2)` | `True` | `—` | `—` | `—` |
| 23 | `numero_ordem_bancaria` | `String(64)` | `True` | `—` | `—` | `—` |
| 24 | `habilitacao_exterior_ate` | `Date` | `True` | `—` | `—` | `—` |
| 25 | `anexos_formalizacao` | `JSONB` | `True` | `—` | `—` | `—` |
| 26 | `historico` | `JSONB` | `True` | `—` | `—` | `—` |
| 27 | `criado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 28 | `atualizado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 29 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 30 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.46 `ComunicacaoPpg` → tabela `comunicacao_ppgs` (`app/models/onda0_entidades.py:364`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `ies` | `String` | `True` | `—` | `—` | `—` |
| 4 | `ppg` | `String` | `True` | `—` | `—` | `—` |
| 5 | `nota` | `String` | `True` | `—` | `—` | `—` |
| 6 | `idiomas` | `JSONB` | `True` | `—` | `—` | `—` |
| 7 | `link` | `String` | `True` | `—` | `—` | `—` |
| 8 | `traducao_verificada_em` | `Date` | `True` | `—` | `—` | `—` |
| 9 | `situacao_pagina` | `String` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 10 | `observacoes` | `Text` | `True` | `—` | `—` | `—` |
| 11 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 12 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 13 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 14 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 15 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 16 | `codigo_sucupira` | `String(32)` | `True` | `—` | `—` | `—` |
| 17 | `area` | `String(255)` | `True` | `—` | `—` | `—` |
| 18 | `nota_ciclo` | `String(16)` | `True` | `—` | `—` | `—` |
| 19 | `uf` | `String(2)` | `True` | `—` | `—` | `—` |
| 20 | `municipio` | `String(255)` | `True` | `—` | `—` | `—` |
| 21 | `link_original` | `String(1024)` | `True` | `—` | `—` | `—` |
| 22 | `link_original_ok` | `Boolean` | `True` | `—` | `—` | `—` |
| 23 | `link_original_candidatos` | `JSONB` | `True` | `—` | `—` | `—` |
| 24 | `dominio` | `String(255)` | `True` | `—` | `—` | `—` |
| 25 | `traduzido` | `Boolean` | `True` | `—` | `—` | `—` |
| 26 | `traducao_confianca` | `String(32)` | `True` | `—` | `—` | `—` |

### 1.1.47 `AcolhimentoIah` → tabela `acolhimento_iah` (`app/models/onda0_entidades.py:408`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_acolhimento_tipo, CheckConstraint:ck_acolhimento_qtd_int`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `ies` | `String` | `True` | `—` | `—` | `—` |
| 4 | `instituicao_id` | `String` | `True` | `—` | `—` | `—` |
| 5 | `tipo` | `String` | `True` | `—` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 6 | `titulo` | `String` | `True` | `—` | `—` | `—` |
| 7 | `data_inicio` | `Date` | `True` | `—` | `—` | `—` |
| 8 | `data_fim` | `Date` | `True` | `—` | `—` | `—` |
| 9 | `publico_alvo` | `String` | `True` | `—` | `—` | `—` |
| 10 | `qtd_atendidos` | `Integer` | `True` | `—` | `—` | `—` |
| 11 | `qtd_atendidos_internacional` | `Integer` | `False` | `0` | `—` | `—` |
| 12 | `descricao` | `Text` | `True` | `—` | `—` | `—` |
| 13 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='RESTRICT')` | `—` |
| 14 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 15 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 16 | `dados_extras` | `JSONB` | `True` | `—` | `—` | `—` |
| 17 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 18 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.48 `PropriedadeIntelectual` → tabela `propriedade_intelectual` (`app/models/onda0_entidades.py:454`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_pi_tipo, CheckConstraint:ck_pi_status`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `ies` | `String` | `True` | `—` | `—` | `—` |
| 4 | `projeto_id` | `String` | `True` | `—` | `—` | `—` |
| 5 | `tipo` | `String` | `True` | `—` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 6 | `titulo` | `String` | `False` | `—` | `—` | `—` |
| 7 | `numero_deposito` | `String` | `True` | `—` | `—` | `—` |
| 8 | `data_deposito` | `Date` | `True` | `—` | `—` | `—` |
| 9 | `orgao` | `String` | `True` | `—` | `—` | `—` |
| 10 | `pais` | `String` | `True` | `—` | `—` | `—` |
| 11 | `status` | `String` | `True` | `—` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 12 | `vantagens_auferidas` | `Text` | `True` | `—` | `—` | `—` |
| 13 | `data_comunicacao_capes` | `Date` | `True` | `—` | `—` | `—` |
| 14 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 15 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 16 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 17 | `valor_custo_deposito` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 18 | `valor_custo_manutencao` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 19 | `fonte_custeio` | `String(32)` | `True` | `—` | `—` | `—` |
| 20 | `percentual_participacao_criadores` | `Numeric(5, 2)` | `True` | `—` | `—` | `—` |
| 21 | `norma_interna_referencia` | `String(255)` | `True` | `—` | `—` | `—` |
| 22 | `valor_ganho_economico` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 23 | `registrado_lattes` | `Boolean` | `False` | `False` | `—` | `—` |
| 24 | `data_comunicacao_licenciamento` | `Date` | `True` | `—` | `—` | `—` |
| 25 | `possui_credito_capes` | `Boolean` | `False` | `False` | `—` | `—` |
| 26 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 27 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.49 `DocumentoRede` → tabela `documentos` (`app/models/onda0_entidades.py:509`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `ies` | `String` | `True` | `—` | `—` | `—` |
| 4 | `escopo` | `String` | `True` | `—` | `—` | `—` |
| 5 | `vinculo_id` | `String` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 6 | `tipo` | `String` | `True` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 7 | `etapa` | `String` | `True` | `—` | `—` | `[FRONTEND]` |
| 8 | `obrigatorio_para` | `String` | `True` | `—` | `—` | `—` |
| 9 | `prazo` | `Date` | `True` | `—` | `—` | `—` |
| 10 | `data_envio` | `Date` | `True` | `—` | `—` | `—` |
| 11 | `status` | `String` | `True` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 12 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 13 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 14 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 15 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 16 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.50 `EditalInterno` → tabela `editais_internos` (`app/models/onda0_entidades.py:541`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `ies_emissora` | `String` | `True` | `—` | `—` | `—` |
| 4 | `numero` | `String` | `True` | `—` | `—` | `—` |
| 5 | `titulo` | `String` | `False` | `—` | `—` | `—` |
| 6 | `tipo_fluxo` | `String` | `True` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 7 | `publico_alvo` | `String` | `True` | `—` | `—` | `—` |
| 8 | `vagas` | `Integer` | `True` | `—` | `—` | `—` |
| 9 | `data_publicacao` | `Date` | `True` | `—` | `—` | `—` |
| 10 | `data_resultado` | `Date` | `True` | `—` | `—` | `—` |
| 11 | `link` | `String` | `True` | `—` | `—` | `—` |
| 12 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 13 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 14 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 15 | `criterios_merito` | `Text` | `True` | `—` | `—` | `—` |
| 16 | `criterios_inelegibilidade` | `Text` | `True` | `—` | `—` | `—` |
| 17 | `prazo_recurso_dias` | `Integer` | `True` | `—` | `—` | `—` |
| 18 | `data_limite_recurso` | `Date` | `True` | `—` | `—` | `—` |
| 19 | `qtd_recursos_interpostos` | `Integer` | `True` | `0` | `—` | `—` |
| 20 | `data_resposta_recursos` | `Date` | `True` | `—` | `—` | `—` |
| 21 | `arquivo_decisao_recursos_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 22 | `meios_divulgacao` | `ARRAY(String)` | `True` | `—` | `—` | `—` |
| 23 | `declaracao_lei_15124` | `Boolean` | `False` | `False` | `—` | `—` |
| 24 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 25 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.51 `BolsaCota` → tabela `bolsas_cotas` (`app/models/onda0_entidades.py:586`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_bolsas_cotas_modalidade, CheckConstraint:ck_bolsas_cotas_valor_total_consistente`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `ies` | `String` | `True` | `—` | `—` | `—` |
| 4 | `tema` | `String` | `True` | `—` | `—` | `—` |
| 5 | `projeto_id` | `String` | `True` | `—` | `—` | `—` |
| 6 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 7 | `modalidade` | `String` | `True` | `—` | `—` | `[DB] [FRONTEND]` |
| 8 | `destino` | `String` | `True` | `—` | `—` | `—` |
| 9 | `duracao_meses` | `Integer` | `True` | `—` | `—` | `—` |
| 10 | `quantidade` | `Integer` | `True` | `—` | `—` | `—` |
| 11 | `valor_unitario` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 12 | `valor_total` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 13 | `valor_original_aprovado` | `Numeric(14, 2)` | `True` | `—` | `—` | `—` |
| 14 | `alocacao_instancia` | `String` | `True` | `—` | `—` | `—` |
| 15 | `alocacao_tema` | `String` | `True` | `—` | `—` | `—` |
| 16 | `alocacao_projeto_id` | `String` | `True` | `—` | `—` | `—` |
| 17 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 18 | `criado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 19 | `atualizado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 20 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 21 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.52 `BeneficiarioRede` → tabela `beneficiarios` (`app/models/onda0_entidades.py:640`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_beneficiarios_pcd, CheckConstraint:ck_beneficiarios_uf_brasil, CheckConstraint:ck_beneficiarios_tipo_conta`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `nome` | `String` | `False` | `—` | `—` | `—` |
| 4 | `vinculo` | `String` | `True` | `—` | `—` | `[FRONTEND]` |
| 5 | `ies` | `String` | `True` | `—` | `—` | `—` |
| 6 | `ppg` | `String` | `True` | `—` | `—` | `—` |
| 7 | `genero` | `String` | `True` | `—` | `—` | `[FRONTEND]` |
| 8 | `pcd` | `String` | `True` | `—` | `—` | `—` |
| 9 | `faixa_socioeconomica` | `String` | `True` | `—` | `—` | `—` |
| 10 | `ordem` | `Integer` | `True` | `—` | `—` | `—` |
| 11 | `aposentado` | `Boolean` | `True` | `False` | `—` | `—` |
| 12 | `cpf` | `String` | `True` | `—` | `—` | `—` |
| 13 | `cpf_hash` | `String(64)` | `True` | `—` | `—` | `—` |
| 14 | `base_legal_tratamento` | `String(64)` | `True` | `—` | `—` | `—` |
| 15 | `finalidade_tratamento` | `Text` | `True` | `—` | `—` | `—` |
| 16 | `data_consentimento` | `Date` | `True` | `—` | `—` | `—` |
| 17 | `data_expurgo_prevista` | `Date` | `True` | `—` | `—` | `—` |
| 18 | `data_nascimento` | `Date` | `True` | `—` | `—` | `—` |
| 19 | `email` | `String` | `True` | `—` | `—` | `—` |
| 20 | `endereco_brasil` | `Text` | `True` | `—` | `—` | `—` |
| 21 | `cep_brasil` | `String(16)` | `True` | `—` | `—` | `—` |
| 22 | `cidade_brasil` | `String(120)` | `True` | `—` | `—` | `—` |
| 23 | `uf_brasil` | `String(2)` | `True` | `—` | `—` | `—` |
| 24 | `endereco_exterior` | `Text` | `True` | `—` | `—` | `—` |
| 25 | `instituicao_exterior` | `String` | `True` | `—` | `—` | `—` |
| 26 | `nacionalidade` | `String` | `True` | `—` | `—` | `—` |
| 27 | `orcid_id` | `String` | `True` | `—` | `—` | `—` |
| 28 | `pais_residencia` | `String` | `True` | `—` | `—` | `—` |
| 29 | `passaporte` | `String` | `True` | `—` | `—` | `—` |
| 30 | `raca_cor` | `String` | `True` | `—` | `—` | `[FRONTEND]` |
| 31 | `regime_vinculo` | `String` | `True` | `—` | `—` | `[FRONTEND]` |
| 32 | `situacao_migratoria` | `String(64)` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 33 | `servidor_publico` | `Boolean` | `True` | `—` | `—` | `—` |
| 34 | `afastamento_dou_publicado` | `Boolean` | `True` | `—` | `—` | `—` |
| 35 | `aceite_domicilio_eletronico` | `Boolean` | `False` | `False` | `—` | `—` |
| 36 | `lattes_id` | `String` | `True` | `—` | `—` | `—` |
| 37 | `codigo_sucupira_ppg` | `String` | `True` | `—` | `—` | `—` |
| 38 | `cadastro_completo` | `Boolean` | `True` | `False` | `—` | `—` |
| 39 | `origem` | `String` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 40 | `criado_por_pedido` | `String` | `True` | `—` | `—` | `—` |
| 41 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 42 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 43 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 44 | `situacao_prestacao_contas` | `String(32)` | `True` | `'adimplente'` | `—` | `[SEM_PROTEÇÃO]` |
| 45 | `procurador_nome` | `String(255)` | `True` | `—` | `—` | `—` |
| 46 | `procurador_documento` | `String(64)` | `True` | `—` | `—` | `—` |
| 47 | `procuracao_arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 48 | `endereco_profissional` | `Text` | `True` | `—` | `—` | `—` |
| 49 | `telefone` | `String(32)` | `True` | `—` | `—` | `—` |
| 50 | `banco` | `String(120)` | `True` | `—` | `—` | `—` |
| 51 | `agencia` | `String(32)` | `True` | `—` | `—` | `—` |
| 52 | `conta` | `String(32)` | `True` | `—` | `—` | `—` |
| 53 | `tipo_conta_bancaria` | `String(32)` | `True` | `—` | `—` | `[DB]` |
| 54 | `beneficiario_acoes_afirmativas` | `Boolean` | `True` | `—` | `—` | `—` |
| 55 | `carta_anuencia_brasil_arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 56 | `carta_anuencia_exterior_arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 57 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 58 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 59 | `orcid_valido` | `Boolean` | `True` | `—` | `—` | `—` |
| 60 | `orcid_nome` | `String(255)` | `True` | `—` | `—` | `—` |
| 61 | `orcid_afiliacao_atual` | `String(512)` | `True` | `—` | `—` | `—` |
| 62 | `orcid_divergencias` | `ARRAY(Text)` | `True` | `—` | `—` | `—` |
| 63 | `data_titulacao_doutorado` | `String(10)` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 64 | `has_pendencia_orcid` | `Boolean` | `True` | `—` | `—` | `—` |
| 65 | `has_pendencia_lattes` | `Boolean` | `True` | `—` | `—` | `—` |

### 1.1.53 `DiagnosticoSwot` → tabela `diagnostico_swot` (`app/models/onda0_entidades.py:749`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `forcas` | `Text` | `True` | `—` | `—` | `—` |
| 4 | `fraquezas` | `Text` | `True` | `—` | `—` | `—` |
| 5 | `oportunidades` | `Text` | `True` | `—` | `—` | `—` |
| 6 | `ameacas` | `Text` | `True` | `—` | `—` | `—` |
| 7 | `ano_referencia` | `Integer` | `True` | `—` | `—` | `—` |
| 8 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 9 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 10 | `criado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 11 | `atualizado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 12 | `historico` | `JSONB` | `True` | `—` | `—` | `—` |

### 1.1.54 `CatalogoSubrubricaAuxpe` → tabela `catalogo_subrubrica_auxpe` (`app/models/onda0_entidades.py:776`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `codigo` [PK] | `String(64)` | `False` | `—` | `—` | `—` |
| 2 | `categoria` | `String(32)` | `False` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 3 | `descricao` | `Text` | `False` | `—` | `—` | `—` |
| 4 | `exige_justificativa` | `Boolean` | `False` | `False` | `—` | `—` |
| 5 | `base_normativa` | `String(64)` | `False` | `—` | `—` | `—` |
| 6 | `ativo` | `Boolean` | `False` | `True` | `—` | `—` |

### 1.1.55 `CatalogoVedacao` → tabela `catalogo_vedacao` (`app/models/onda0_entidades.py:791`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `codigo` [PK] | `String(32)` | `False` | `—` | `—` | `—` |
| 2 | `descricao` | `Text` | `False` | `—` | `—` | `—` |
| 3 | `base_normativa` | `String(128)` | `False` | `—` | `—` | `—` |
| 4 | `contrapartida_obrigatoria` | `Boolean` | `False` | `False` | `—` | `—` |
| 5 | `ativo` | `Boolean` | `False` | `True` | `—` | `—` |

### 1.1.56 `DespesaVedacaoChecklist` → tabela `despesa_vedacao_checklist` (`app/models/onda0_entidades.py:805`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `despesa_id` [PK] | `UUID(as_uuid=True)` | `False` | `—` | `ForeignKey('despesas.id', ondelete='CASCADE')` | `—` |
| 2 | `vedacao_codigo` [PK] | `String(32)` | `False` | `—` | `ForeignKey('catalogo_vedacao.codigo')` | `—` |
| 3 | `verificado` | `Boolean` | `False` | `—` | `—` | `—` |
| 4 | `verificado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 5 | `verificado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.57 `Orcamento` → tabela `orcamento` (`app/models/orcamento.py:27`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_orcamento_recurso_nivel_exclusivo, CheckConstraint:ck_orcamento_natureza, CheckConstraint:ck_orcamento_instrumento, CheckConstraint:ck_orcamento_exercicio, CheckConstraint:ck_orcamento_remanejamento_autorizacao`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `String` | `False` | `—` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `coordenador` | `String` | `True` | `—` | `—` | `—` |
| 4 | `papel` | `String` | `True` | `—` | `—` | `[FRONTEND]` |
| 5 | `aprovado` | `Numeric` | `True` | `—` | `—` | `—` |
| 6 | `executado` | `Numeric` | `True` | `—` | `—` | `—` |
| 7 | `devolvido` | `Numeric(14, 2)` | `True` | `0` | `—` | `—` |
| 8 | `exercicio` | `Integer` | `True` | `—` | `—` | `—` |
| 9 | `fonte` | `String` | `True` | `—` | `—` | `—` |
| 10 | `fonte_nome` | `String` | `True` | `—` | `—` | `—` |
| 11 | `instrumento_repasse` | `String` | `True` | `—` | `—` | `[DB] [FRONTEND]` |
| 12 | `missao_parametros` | `JSONB` | `True` | `—` | `—` | `—` |
| 13 | `natureza_despesa` | `String` | `True` | `—` | `—` | `[DB] [FRONTEND]` |
| 14 | `nivel` | `String` | `True` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 15 | `instituicao_id` | `String` | `True` | `—` | `—` | `—` |
| 16 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 17 | `projeto_id` | `String` | `True` | `—` | `ForeignKey('projeto.id', ondelete='SET NULL')` | `—` |
| 18 | `rubrica` | `String` | `True` | `—` | `—` | `[DB] [FRONTEND]` |
| 19 | `solicitado` | `Numeric` | `True` | `—` | `—` | `—` |
| 20 | `valor_empenhado` | `Numeric` | `True` | `—` | `—` | `—` |
| 21 | `tema` | `String` | `True` | `—` | `—` | `—` |
| 22 | `ies` | `String` | `True` | `—` | `—` | `—` |
| 23 | `tipo_recurso_auxpe` | `String` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 24 | `vedacao_verificada` | `Boolean` | `True` | `False` | `—` | `—` |
| 25 | `autorizacao_previa_capes_numero` | `String(64)` | `True` | `—` | `—` | `—` |
| 26 | `autorizacao_previa_capes_data` | `Date` | `True` | `—` | `—` | `—` |
| 27 | `arquivo_autorizacao_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 28 | `permitir_remanejamento` | `Boolean` | `False` | `False` | `—` | `—` |
| 29 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 30 | `criado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 31 | `atualizado_por` | `String(255)` | `True` | `—` | `—` | `—` |

### 1.1.58 `Contrapartida` → tabela `contrapartidas` (`app/models/orcamento.py:97`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_contrapartidas_codigo, CheckConstraint:ck_contrapartidas_status, CheckConstraint:ck_contrapartidas_exercicio`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String(64)` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `ies` | `String(64)` | `False` | `—` | `—` | `—` |
| 4 | `codigo_contrapartida` | `String(64)` | `True` | `—` | `—` | `—` |
| 5 | `obrigatoria` | `Boolean` | `False` | `False` | `—` | `—` |
| 6 | `descricao` | `Text` | `False` | `—` | `—` | `—` |
| 7 | `valor_estimado` | `Numeric(12, 2)` | `False` | `0` | `—` | `—` |
| 8 | `exercicio` | `Integer` | `False` | `—` | `—` | `—` |
| 9 | `responsavel` | `String(255)` | `True` | `—` | `—` | `—` |
| 10 | `status` | `String(32)` | `False` | `'ofertada'` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 11 | `comprovacao` | `Text` | `True` | `—` | `—` | `—` |
| 12 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 13 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 14 | `criado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 15 | `atualizado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 16 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 17 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.59 `Fap` → tabela `faps` (`app/models/orcamento.py:145`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_faps_status, CheckConstraint:ck_faps_exercicio`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String(64)` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `fap` | `String(128)` | `False` | `—` | `—` | `—` |
| 4 | `ies_beneficiaria` | `String(64)` | `False` | `—` | `—` | `—` |
| 5 | `itens_fomentados` | `ARRAY(String)` | `True` | `—` | `—` | `—` |
| 6 | `valor_estimado` | `Numeric(12, 2)` | `False` | `0` | `—` | `—` |
| 7 | `valor_repassado` | `Numeric(12, 2)` | `True` | `0` | `—` | `—` |
| 8 | `valor_executado` | `Numeric(12, 2)` | `True` | `0` | `—` | `—` |
| 9 | `exercicio` | `Integer` | `False` | `—` | `—` | `—` |
| 10 | `status` | `String(32)` | `False` | `'vigente'` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 11 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 12 | `numero_act` | `String(64)` | `True` | `—` | `—` | `—` |
| 13 | `data_assinatura_act` | `Date` | `True` | `—` | `—` | `—` |
| 14 | `vigencia_act_inicio` | `Date` | `True` | `—` | `—` | `—` |
| 15 | `vigencia_act_fim` | `Date` | `True` | `—` | `—` | `—` |
| 16 | `arquivo_act_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 17 | `arquivo_plano_trabalho_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 18 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 19 | `criado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 20 | `atualizado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 21 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 22 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.60 `RedeParametrosOrcamentarios` → tabela `rede_parametros_orcamentarios` (`app/models/orcamento.py:195`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_rede_param_porte_200, CheckConstraint:ck_rede_param_reducao_30`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `rede_id` [PK] | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 2 | `qtd_ies` | `Integer` | `False` | `—` | `—` | `—` |
| 3 | `porte_agregado_ppgs` | `Integer` | `False` | `—` | `—` | `—` |
| 4 | `porte_agregado_limitado` | `Integer` | `False` | `—` | `—` | `—` |
| 5 | `teto_anual` | `Numeric(16, 2)` | `False` | `—` | `—` | `—` |
| 6 | `teto_total_4_anos` | `Numeric(16, 2)` | `False` | `—` | `—` | `—` |
| 7 | `valor_solicitado` | `Numeric(16, 2)` | `True` | `—` | `—` | `—` |
| 8 | `valor_aprovado` | `Numeric(16, 2)` | `True` | `—` | `—` | `—` |
| 9 | `percentual_reducao` | `Numeric(5, 2)` | `True` | `—` | `—` | `—` |
| 10 | `data_readequacao` | `Date` | `True` | `—` | `—` | `—` |
| 11 | `arquivo_readequacao_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 12 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 13 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.61 `Devolucao` → tabela `devolucoes` (`app/models/orcamento.py:228`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_devolucoes_valor_positivo`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `relatorio_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('relatorios_prestacao_contas.id', ondelete='SET NULL')` | `—` |
| 4 | `orcamento_id` | `String` | `True` | `—` | `ForeignKey('orcamento.id', ondelete='SET NULL')` | `—` |
| 5 | `ies` | `String` | `True` | `—` | `—` | `—` |
| 6 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 7 | `exercicio` | `Integer` | `False` | `—` | `—` | `—` |
| 8 | `valor` | `Numeric(14, 2)` | `False` | `—` | `—` | `—` |
| 9 | `motivo` | `Text` | `False` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 10 | `numero_gru` | `String(64)` | `True` | `—` | `—` | `—` |
| 11 | `data_devolucao` | `Date` | `False` | `—` | `—` | `—` |
| 12 | `comprovante_arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='RESTRICT')` | `—` |
| 13 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 14 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.62 `CatalogoItemFomentoFap` → tabela `catalogo_item_fomento_fap` (`app/models/orcamento.py:265`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `codigo` [PK] | `String(48)` | `False` | `—` | `—` | `—` |
| 2 | `descricao` | `Text` | `False` | `—` | `—` | `—` |
| 3 | `base_normativa` | `String(32)` | `False` | `—` | `—` | `—` |

### 1.1.63 `CatalogoContrapartidaObrigatoria` → tabela `catalogo_contrapartida_obrigatoria` (`app/models/orcamento.py:275`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `rede_id` [PK] | `String(64)` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 2 | `codigo` [PK] | `String(64)` | `False` | `—` | `—` | `—` |
| 3 | `tipo` | `String(128)` | `False` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 4 | `descricao` | `Text` | `False` | `—` | `—` | `—` |
| 5 | `ordem` | `Integer` | `False` | `0` | `—` | `—` |

### 1.1.64 `OrcamentoEnvelope` → tabela `orcamento_envelopes` (`app/models/orcamento.py:300`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `String(64)` | `False` | `—` | `—` | `—` |
| 2 | `rede_id` | `String(64)` | `False` | `—` | `—` | `—` |
| 3 | `agencia_financiadora` | `String(128)` | `False` | `—` | `—` | `—` |
| 4 | `fonte` | `String(32)` | `True` | `—` | `—` | `—` |
| 5 | `fonte_nome` | `String(128)` | `True` | `—` | `—` | `—` |
| 6 | `valor_total_aprovado` | `Numeric(16, 2)` | `False` | `—` | `—` | `—` |
| 7 | `vigencia_inicio` | `String(10)` | `True` | `—` | `—` | `—` |
| 8 | `vigencia_fim` | `String(10)` | `True` | `—` | `—` | `—` |
| 9 | `exercicio` | `Integer` | `True` | `—` | `—` | `—` |
| 10 | `criado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 11 | `atualizado_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 12 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 13 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.65 `OrcamentoEnvelopeLinha` → tabela `orcamento_envelope_linhas` (`app/models/orcamento.py:327`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `envelope_id` | `String(64)` | `False` | `—` | `ForeignKey('orcamento_envelopes.id', ondelete='CASCADE')` | `—` |
| 3 | `ordem` | `Integer` | `False` | `0` | `—` | `—` |
| 4 | `tema` | `String(255)` | `True` | `—` | `—` | `—` |
| 5 | `rubrica` | `String(64)` | `True` | `—` | `—` | `[FRONTEND]` |
| 6 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 7 | `valor` | `Numeric(16, 2)` | `False` | `0` | `—` | `—` |

### 1.1.66 `SolicitacaoComiteGestor` → tabela `solicitacoes_comite_gestor` (`app/models/plataforma.py:28`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `rede_id` | `String(64)` | `False` | `—` | `—` | `—` |
| 2 | `email` | `String(255)` | `False` | `—` | `—` | `—` |
| 3 | `nome` | `String(255)` | `False` | `—` | `—` | `—` |
| 4 | `ies` | `String(64)` | `True` | `—` | `—` | `—` |
| 5 | `cargo` | `String(255)` | `True` | `—` | `—` | `—` |
| 6 | `papel` | `String(32)` | `False` | `'comite_gestor'` | `—` | `[FRONTEND]` |
| 7 | `documento` | `String(255)` | `True` | `—` | `—` | `—` |
| 8 | `status` | `String(32)` | `False` | `'pendente'` | `—` | `[SCHEMA] [FRONTEND]` |
| 9 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.67 `Chamado` → tabela `chamados` (`app/models/plataforma.py:45`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `rede_id` | `String(64)` | `False` | `'__global__'` | `—` | `—` |
| 2 | `tipo` | `String(32)` | `True` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 3 | `texto` | `Text` | `True` | `—` | `—` | `—` |
| 4 | `situacao` | `String(32)` | `False` | `'aberto'` | `—` | `[FRONTEND]` |
| 5 | `uid` | `String(255)` | `True` | `—` | `—` | `—` |
| 6 | `email` | `String(255)` | `True` | `—` | `—` | `—` |
| 7 | `nome` | `String(255)` | `True` | `—` | `—` | `—` |
| 8 | `rede` | `String(64)` | `True` | `—` | `—` | `—` |
| 9 | `assunto` | `String(512)` | `True` | `—` | `—` | `—` |
| 10 | `resposta` | `Text` | `True` | `—` | `—` | `—` |
| 11 | `resolvido_em` | `DateTime(timezone=True)` | `True` | `—` | `—` | `—` |
| 12 | `resolvido_por` | `String(255)` | `True` | `—` | `—` | `—` |
| 13 | `avisado_em` | `DateTime(timezone=True)` | `True` | `—` | `—` | `—` |
| 14 | `dados_extras` | `JSONB` | `True` | `—` | `—` | `—` |
| 15 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |
| 16 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.68 `CambioCotacao` → tabela `cambio_cotacoes` (`app/models/plataforma.py:69`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `data` [PK] | `Date` | `False` | `—` | `—` | `—` |
| 2 | `moeda` [PK] | `String(8)` | `False` | `—` | `—` | `—` |
| 3 | `compra` | `Numeric(14, 6)` | `True` | `—` | `—` | `—` |
| 4 | `venda` | `Numeric(14, 6)` | `True` | `—` | `—` | `—` |
| 5 | `fonte` | `String(32)` | `True` | `—` | `—` | `—` |
| 6 | `coletado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.69 `ColetorExecucao` → tabela `coletor_execucoes` (`app/models/plataforma.py:82`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `rede_id` [PK] | `String(64)` | `False` | `—` | `—` | `—` |
| 2 | `nome` [PK] | `String(64)` | `False` | `—` | `—` | `—` |
| 3 | `descricao` | `Text` | `True` | `—` | `—` | `—` |
| 4 | `ultima_execucao` | `DateTime(timezone=True)` | `True` | `—` | `—` | `—` |
| 5 | `duracao_s` | `Numeric(10, 1)` | `True` | `—` | `—` | `—` |
| 6 | `lidos` | `Integer` | `True` | `—` | `—` | `—` |
| 7 | `escritos` | `Integer` | `True` | `—` | `—` | `—` |
| 8 | `erros` | `Integer` | `True` | `—` | `—` | `—` |
| 9 | `total` | `Integer` | `True` | `—` | `—` | `—` |
| 10 | `avisos` | `ARRAY(Text)` | `True` | `—` | `—` | `—` |
| 11 | `ok` | `Boolean` | `True` | `—` | `—` | `—` |

### 1.1.70 `ExecucaoTarefa` → tabela `execucoes_tarefas` (`app/models/plataforma.py:100`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `tarefa` [PK] | `String(64)` | `False` | `—` | `—` | `—` |
| 2 | `dia` [PK] | `Date` | `False` | `—` | `—` | `—` |
| 3 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.71 `ReceitaScraping` → tabela `receitas_scraping` (`app/models/plataforma.py:110`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `dominio` [PK] | `String(255)` | `False` | `—` | `—` | `—` |
| 2 | `estrategia` | `String(16)` | `False` | `'manual'` | `—` | `—` |
| 3 | `padroes_ppg` | `ARRAY(Text)` | `True` | `—` | `—` | `—` |
| 4 | `catalogo_url` | `String(1024)` | `True` | `—` | `—` | `—` |
| 5 | `catalogo_regex_link` | `Text` | `True` | `—` | `—` | `—` |
| 6 | `deteccao` | `String(16)` | `True` | `—` | `—` | `—` |
| 7 | `rotas_idioma` | `ARRAY(Text)` | `True` | `—` | `—` | `—` |
| 8 | `seletor_link_idioma` | `Text` | `True` | `—` | `—` | `—` |
| 9 | `observacao` | `Text` | `True` | `—` | `—` | `—` |
| 10 | `validada_em` | `DateTime(timezone=True)` | `True` | `—` | `—` | `—` |
| 11 | `ppgs_atendidos` | `Integer` | `True` | `0` | `—` | `—` |
| 12 | `ativa` | `Boolean` | `False` | `False` | `—` | `—` |

### 1.1.72 `FilaReceitasDominio` → tabela `fila_receitas_dominio` (`app/models/plataforma.py:129`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `dominio` [PK] | `String(255)` | `False` | `—` | `—` | `—` |
| 2 | `rede_id` | `String(64)` | `True` | `—` | `—` | `—` |
| 3 | `ppgs_aguardando` | `Integer` | `True` | `—` | `—` | `—` |
| 4 | `detectado_em` | `DateTime(timezone=True)` | `True` | `—` | `—` | `—` |
| 5 | `status` | `String(32)` | `False` | `'pendente'` | `—` | `[SCHEMA] [FRONTEND]` |

### 1.1.73 `FilaReceitaPpg` → tabela `fila_receita_ppg` (`app/models/plataforma.py:141`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `String(512)` | `False` | `—` | `—` | `—` |
| 2 | `rede_id` | `String(64)` | `False` | `—` | `—` | `—` |
| 3 | `ppg_id` | `String(255)` | `True` | `—` | `—` | `—` |
| 4 | `ies` | `String(64)` | `True` | `—` | `—` | `—` |
| 5 | `url` | `String(1024)` | `True` | `—` | `—` | `—` |
| 6 | `dominio` | `String(255)` | `True` | `—` | `—` | `—` |
| 7 | `processado` | `Boolean` | `False` | `False` | `—` | `—` |
| 8 | `criado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.74 `ConfigColetaIes` → tabela `config_coleta_ies` (`app/models/plataforma.py:156`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `rede_id` [PK] | `String(64)` | `False` | `—` | `—` | `—` |
| 2 | `ies` [PK] | `String(64)` | `False` | `—` | `—` | `—` |
| 3 | `dominio` | `String(255)` | `False` | `—` | `—` | `—` |

### 1.1.75 `ComparativoProducaoBases` → tabela `comparativo_producao_bases` (`app/models/plataforma.py:166`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `rede_id` [PK] | `String(64)` | `False` | `—` | `—` | `—` |
| 2 | `ies` [PK] | `String(64)` | `False` | `—` | `—` | `—` |
| 3 | `nome` | `String(255)` | `True` | `—` | `—` | `—` |
| 4 | `papel` | `String(32)` | `True` | `—` | `—` | `[FRONTEND]` |
| 5 | `openalex_id` | `String(64)` | `True` | `—` | `—` | `—` |
| 6 | `ror` | `String(64)` | `True` | `—` | `—` | `—` |
| 7 | `scopus_total` | `Integer` | `True` | `—` | `—` | `—` |
| 8 | `scopus_coautoria_int` | `Integer` | `True` | `—` | `—` | `—` |
| 9 | `scopus_pct_coautoria` | `Numeric(6, 1)` | `True` | `—` | `—` | `—` |
| 10 | `scopus_nota_d6` | `Integer` | `True` | `—` | `—` | `—` |
| 11 | `openalex_total` | `Integer` | `True` | `—` | `—` | `—` |
| 12 | `openalex_coautoria_int` | `Integer` | `True` | `—` | `—` | `—` |
| 13 | `openalex_pct_coautoria` | `Numeric(6, 1)` | `True` | `—` | `—` | `—` |
| 14 | `openalex_nota_d6` | `Integer` | `True` | `—` | `—` | `—` |
| 15 | `openalex_por_ano` | `JSONB` | `True` | `—` | `—` | `—` |
| 16 | `periodo` | `String(32)` | `True` | `—` | `—` | `—` |
| 17 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.76 `ProducaoIntelectual` → tabela `producoes_intelectuais` (`app/models/producao.py:24`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_producoes_intelectuais_fase, CheckConstraint:ck_producoes_intelectuais_categoria, CheckConstraint:ck_producoes_tipo_manual, CheckConstraint:ck_producoes_subtipo, CheckConstraint:ck_producoes_criterio_d6, CheckConstraint:ck_producoes_credito_capes_execucao`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `instituicao_id` | `String` | `False` | `—` | `—` | `—` |
| 4 | `tema_id` | `String` | `False` | `—` | `—` | `—` |
| 5 | `fase_projeto` | `String` | `False` | `'EXECUCAO_VIGENCIA'` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 6 | `categoria` | `String` | `False` | `'CIENTIFICA'` | `—` | `[SCHEMA] [FRONTEND]` |
| 7 | `subtipo` | `String` | `True` | `—` | `—` | `—` |
| 8 | `titulo` | `String` | `False` | `—` | `—` | `—` |
| 9 | `is_destaque_impacto` | `Boolean` | `False` | `False` | `—` | `—` |
| 10 | `descricao` | `Text` | `True` | `—` | `—` | `—` |
| 11 | `resultados_obtidos_esperados` | `Text` | `True` | `—` | `—` | `—` |
| 12 | `impactos_obtidos_esperados` | `Text` | `True` | `—` | `—` | `—` |
| 13 | `agencias_fomentadoras` | `String` | `True` | `—` | `—` | `—` |
| 14 | `possui_credito_capes` | `Boolean` | `False` | `False` | `—` | `—` |
| 15 | `texto_credito_capes` | `Text` | `True` | `—` | `—` | `—` |
| 16 | `registrado_lattes_inpi` | `Boolean` | `False` | `False` | `—` | `—` |
| 17 | `ano` | `Integer` | `True` | `—` | `—` | `—` |
| 18 | `doi` | `String` | `True` | `—` | `—` | `—` |
| 19 | `veiculo` | `String` | `True` | `—` | `—` | `—` |
| 20 | `issn_isbn` | `String` | `True` | `—` | `—` | `—` |
| 21 | `coautores_estrangeiros` | `Text` | `True` | `—` | `—` | `—` |
| 22 | `paises_coautores` | `ARRAY(String)` | `True` | `—` | `—` | `—` |
| 23 | `ppg_id` | `String` | `True` | `—` | `—` | `—` |
| 24 | `tipo_manual` | `String(32)` | `True` | `—` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 25 | `is_veiculo_internacional` | `Boolean` | `False` | `False` | `—` | `—` |
| 26 | `pais_veiculo` | `String(128)` | `True` | `—` | `—` | `—` |
| 27 | `idioma_credito` | `String(16)` | `True` | `—` | `—` | `—` |
| 28 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 29 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 30 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.77 `PainelConfig` → tabela `painel_config` (`app/models/rede.py:28`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `rede_id` [PK] | `String` | `False` | `—` | `—` | `—` |
| 2 | `periodo_inicio` | `Date` | `True` | `—` | `—` | `—` |
| 3 | `periodo_fim` | `Date` | `True` | `—` | `—` | `—` |
| 4 | `atualizado_em` | `Date` | `True` | `—` | `—` | `—` |
| 5 | `rede_nome` | `String` | `True` | `—` | `—` | `—` |
| 6 | `tecnico_capes` | `JSONB` | `True` | `—` | `—` | `—` |
| 7 | `data_assinatura_termo_outorga` | `Date` | `True` | `—` | `—` | `—` |
| 8 | `data_ata_primeira_reuniao` | `Date` | `True` | `—` | `—` | `—` |
| 9 | `numero_processo_capes` | `String(32)` | `True` | `—` | `—` | `—` |
| 10 | `resultado_final_colocacao` | `Integer` | `True` | `—` | `—` | `—` |
| 11 | `resultado_final_data` | `Date` | `True` | `—` | `—` | `—` |
| 12 | `resultado_final_sei` | `String(32)` | `True` | `—` | `—` | `—` |
| 13 | `resultado_final_arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 14 | `tecnico_capes_nome` | `String(255)` | `True` | `—` | `—` | `—` |
| 15 | `tecnico_capes_email` | `String(255)` | `True` | `—` | `—` | `—` |

### 1.1.78 `DiagnosticoIes` → tabela `diagnostico_ies` (`app/models/rede.py:52`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_diagnostico_ies_regiao, CheckConstraint:ck_diagnostico_natureza`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `ies` [PK] | `String` | `False` | `—` | `—` | `—` |
| 2 | `rede_id` [PK] | `String` | `False` | `—` | `—` | `—` |
| 3 | `papel` | `String` | `True` | `—` | `—` | `[FRONTEND]` |
| 4 | `is_coordenadora` | `Boolean` | `False` | `False` | `—` | `—` |
| 5 | `possui_centro_idiomas` | `Boolean` | `False` | `False` | `—` | `—` |
| 6 | `possui_unidade_relacoes_internacionais` | `Boolean` | `False` | `False` | `—` | `—` |
| 7 | `municipio` | `String` | `True` | `—` | `—` | `—` |
| 8 | `uf` | `String(2)` | `True` | `—` | `—` | `—` |
| 9 | `status` | `String` | `True` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 10 | `data_envio` | `Date` | `True` | `—` | `—` | `—` |
| 11 | `base` | `ARRAY(Integer)` | `True` | `—` | `—` | `—` |
| 12 | `atual` | `ARRAY(Integer)` | `True` | `—` | `—` | `—` |
| 13 | `anuencia_proposta` | `JSONB` | `True` | `—` | `—` | `—` |
| 14 | `apoio_fap` | `JSONB` | `True` | `—` | `—` | `—` |
| 15 | `cnpj` | `String(14)` | `True` | `—` | `—` | `—` |
| 16 | `contrapartidas` | `JSONB` | `True` | `—` | `—` | `—` |
| 17 | `cotutela_dupla_titulacao` | `JSONB` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 18 | `curriculo_lingua_estrangeira` | `JSONB` | `True` | `—` | `—` | `—` |
| 19 | `dirigente_maximo` | `JSONB` | `True` | `—` | `—` | `—` |
| 20 | `endereco_sede` | `String` | `True` | `—` | `—` | `—` |
| 21 | `instrumento_repasse` | `JSONB` | `True` | `—` | `—` | `[FRONTEND]` |
| 22 | `integracao_sociedade_civil` | `JSONB` | `True` | `—` | `—` | `—` |
| 23 | `natureza_juridica` | `String` | `True` | `—` | `—` | `[DB] [FRONTEND]` |
| 24 | `nome_completo` | `String` | `True` | `—` | `—` | `—` |
| 25 | `outras_iniciativas` | `Text` | `True` | `—` | `—` | `—` |
| 26 | `outras_redes` | `JSONB` | `True` | `—` | `—` | `—` |
| 27 | `pdi` | `JSONB` | `True` | `—` | `—` | `—` |
| 28 | `periodos_apurados` | `ARRAY(String)` | `True` | `—` | `—` | `—` |
| 29 | `regiao` | `String(12)` | `True` | `—` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 30 | `uf_sede` | `String(2)` | `True` | `—` | `—` | `—` |
| 31 | `municipio_sede` | `String(255)` | `True` | `—` | `—` | `—` |
| 32 | `homologada_resultado_final` | `Boolean` | `False` | `False` | `—` | `—` |
| 33 | `data_homologacao` | `Date` | `True` | `—` | `—` | `—` |
| 34 | `dirigente_nome` | `String(255)` | `True` | `—` | `—` | `—` |
| 35 | `dirigente_cargo` | `String(128)` | `True` | `—` | `—` | `—` |
| 36 | `dirigente_inicio_mandato` | `Date` | `True` | `—` | `—` | `—` |
| 37 | `openalex_id` | `String(32)` | `True` | `—` | `—` | `—` |
| 38 | `ror_id` | `String(255)` | `True` | `—` | `—` | `—` |

### 1.1.79 `Projeto` → tabela `projeto` (`app/models/rede.py:117`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_projeto_regime_vinculo`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `String` | `False` | `—` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `tema_id` | `String` | `False` | `—` | `—` | `—` |
| 4 | `titulo` | `String` | `False` | `—` | `—` | `—` |
| 5 | `descricao` | `Text` | `True` | `—` | `—` | `—` |
| 6 | `coordenador` | `String` | `True` | `—` | `—` | `—` |
| 7 | `ies_executora` | `String` | `True` | `—` | `—` | `—` |
| 8 | `status` | `String` | `True` | `'ativo'` | `—` | `[SCHEMA] [FRONTEND]` |
| 9 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 10 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 11 | `coordenador_cpf` | `String(14)` | `True` | `—` | `—` | `—` |
| 12 | `coordenador_cpf_hash` | `String(64)` | `True` | `—` | `—` | `—` |
| 13 | `coordenador_beneficiario_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('beneficiarios.id', ondelete='SET NULL')` | `—` |
| 14 | `data_titulacao_doutorado` | `Date` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 15 | `regime_vinculo` | `String(32)` | `True` | `—` | `—` | `[DB] [FRONTEND]` |
| 16 | `ppg_vinculado` | `String(64)` | `True` | `—` | `—` | `—` |
| 17 | `declaracao_nacionalidade` | `Boolean` | `True` | `False` | `—` | `—` |
| 18 | `declaracao_militar` | `Boolean` | `True` | `False` | `—` | `—` |
| 19 | `declaracao_eleitoral` | `Boolean` | `True` | `False` | `—` | `—` |
| 20 | `declaracao_sem_impedimento_saida` | `Boolean` | `True` | `False` | `—` | `—` |
| 21 | `declaracao_sem_restricao_cadin` | `Boolean` | `True` | `False` | `—` | `—` |
| 22 | `declaracao_adimplente_capes` | `Boolean` | `True` | `False` | `—` | `—` |
| 23 | `declaracao_saude` | `Boolean` | `False` | `False` | `—` | `—` |
| 24 | `vigencia_inicio` | `Date` | `True` | `—` | `—` | `—` |
| 25 | `vigencia_fim` | `Date` | `True` | `—` | `—` | `—` |
| 26 | `numero_auxpe` | `String(64)` | `True` | `—` | `—` | `—` |
| 27 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 28 | `evento_impeditivo_data` | `Date` | `True` | `—` | `—` | `—` |
| 29 | `evento_impeditivo_tipo` | `String(64)` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 30 | `data_comunicacao_capes` | `Date` | `True` | `—` | `—` | `—` |

### 1.1.80 `Tema` → tabela `tema` (`app/models/rede.py:165`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_tema_coordenador_aposentado, CheckConstraint:ck_tema_ods`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `nome` [PK] | `String` | `False` | `—` | `—` | `—` |
| 2 | `rede_id` [PK] | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `numero` | `Integer` | `True` | `—` | `—` | `—` |
| 4 | `coordenador` | `String` | `True` | `—` | `—` | `—` |
| 5 | `coordenador_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('membros_comite.id', ondelete='SET NULL')` | `—` |
| 6 | `ods` | `ARRAY(Integer)` | `True` | `—` | `—` | `—` |
| 7 | `politicas` | `ARRAY(String)` | `True` | `—` | `—` | `—` |
| 8 | `coordenadores` | `JSONB` | `True` | `—` | `—` | `—` |
| 9 | `grandes_areas` | `ARRAY(String)` | `True` | `—` | `—` | `—` |
| 10 | `ies_participantes` | `ARRAY(String)` | `True` | `—` | `—` | `—` |
| 11 | `justificativa` | `Text` | `True` | `—` | `—` | `—` |
| 12 | `objetivos` | `Text` | `True` | `—` | `—` | `—` |
| 13 | `ppgs` | `JSONB` | `True` | `—` | `—` | `—` |
| 14 | `coordenador_cpf` | `String(14)` | `True` | `—` | `—` | `—` |
| 15 | `coordenador_regime_vinculo` | `String(32)` | `True` | `—` | `—` | `[FRONTEND]` |
| 16 | `coordenador_ppg` | `String(64)` | `True` | `—` | `—` | `—` |
| 17 | `coordenador_aposentado` | `Boolean` | `False` | `False` | `—` | `—` |
| 18 | `ano_referencia` | `Integer` | `True` | `—` | `—` | `—` |
| 19 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 20 | `indicado_por_reuniao_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('reunioes.id', ondelete='SET NULL')` | `—` |
| 21 | `coordenador_data_titulacao` | `Date` | `True` | `—` | `—` | `[SEM_PROTEÇÃO]` |
| 22 | `coordenador_declaracao_cadin` | `Boolean` | `True` | `False` | `—` | `—` |
| 23 | `coordenador_adimplente_capes` | `Boolean` | `True` | `False` | `—` | `—` |
| 24 | `numero_auxpe` | `String(64)` | `True` | `—` | `—` | `—` |

### 1.1.81 `PlanoAcao` → tabela `plano_acao` (`app/models/rede.py:211`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_plano_acao_progresso, CheckConstraint:ck_plano_acao_marco`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `tema_nome` | `String` | `False` | `—` | `—` | `—` |
| 4 | `ies` | `String` | `True` | `—` | `—` | `—` |
| 5 | `numero` | `Integer` | `True` | `—` | `—` | `—` |
| 6 | `titulo` | `String` | `True` | `—` | `—` | `—` |
| 7 | `descricao` | `Text` | `True` | `—` | `—` | `—` |
| 8 | `tipo` | `String` | `True` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 9 | `responsavel` | `String` | `True` | `—` | `—` | `—` |
| 10 | `parceiro` | `String` | `True` | `—` | `—` | `—` |
| 11 | `status` | `String` | `True` | `—` | `—` | `[SCHEMA] [FRONTEND]` |
| 12 | `progresso` | `Integer` | `True` | `—` | `—` | `—` |
| 13 | `data_inicio` | `Date` | `True` | `—` | `—` | `—` |
| 14 | `data_fim` | `Date` | `True` | `—` | `—` | `—` |
| 15 | `prazo` | `Date` | `True` | `—` | `—` | `—` |
| 16 | `orcamento` | `Numeric` | `True` | `—` | `—` | `—` |
| 17 | `ods` | `ARRAY(Integer)` | `True` | `—` | `—` | `—` |
| 18 | `politicas` | `ARRAY(String)` | `True` | `—` | `—` | `—` |
| 19 | `reduz_assimetrias` | `Boolean` | `True` | `—` | `—` | `—` |
| 20 | `justificativa_nao_execucao` | `Text` | `True` | `—` | `—` | `—` |
| 21 | `indicadores` | `JSONB` | `True` | `—` | `—` | `—` |
| 22 | `justificativa` | `Text` | `True` | `—` | `—` | `—` |
| 23 | `objetivos` | `Text` | `True` | `—` | `—` | `—` |
| 24 | `alinhamento_ods` | `JSONB` | `True` | `—` | `—` | `—` |
| 25 | `acoes_inclusao` | `Text` | `True` | `—` | `—` | `—` |
| 26 | `ies_participantes` | `ARRAY(String)` | `True` | `—` | `—` | `—` |
| 27 | `marco_ano_avaliacao` | `String` | `True` | `—` | `—` | `—` |
| 28 | `meta_1_ano` | `Numeric` | `True` | `—` | `—` | `—` |
| 29 | `meta_2_ano` | `Numeric` | `True` | `—` | `—` | `—` |
| 30 | `meta_3_ano` | `Numeric` | `True` | `—` | `—` | `—` |
| 31 | `meta_5_ano` | `Numeric` | `True` | `—` | `—` | `—` |
| 32 | `valor_atingido_1_ano` | `Numeric` | `True` | `—` | `—` | `—` |
| 33 | `valor_atingido_2_ano` | `Numeric` | `True` | `—` | `—` | `—` |
| 34 | `valor_atingido_3_ano` | `Numeric` | `True` | `—` | `—` | `—` |
| 35 | `valor_atingido_5_ano` | `Numeric` | `True` | `—` | `—` | `—` |
| 36 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 37 | `indicadores_metas` | `JSONB` | `True` | `—` | `—` | `—` |
| 38 | `estrategias_comunicacao_externa` | `Text` | `True` | `—` | `—` | `—` |
| 39 | `mecanismos_transferencia_conhecimento` | `Text` | `True` | `—` | `—` | `—` |

### 1.1.82 `TemaPpg` → tabela `tema_ppg` (`app/models/rede.py:271`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_tema_ppg_nota, CheckConstraint:ck_tema_ppg_situacao, CheckConstraint:ck_tema_ppg_em_funcionamento, CheckConstraint:ck_tema_ppg_natureza, CheckConstraint:ck_tema_ppg_elegivel_nota_a`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id')` | `—` |
| 3 | `tema_nome` | `String` | `False` | `—` | `—` | `—` |
| 4 | `ies` | `String` | `False` | `—` | `—` | `—` |
| 5 | `codigo_ppg` | `String` | `False` | `—` | `—` | `—` |
| 6 | `nome_ppg` | `String` | `True` | `—` | `—` | `—` |
| 7 | `nota` | `String(2)` | `False` | `—` | `—` | `—` |
| 8 | `is_ies_coordenadora` | `Boolean` | `False` | `False` | `—` | `—` |
| 9 | `area_avaliacao` | `String` | `True` | `—` | `—` | `—` |
| 10 | `modalidade` | `String` | `True` | `—` | `—` | `[FRONTEND]` |
| 11 | `situacao_ppg` | `String(24)` | `False` | `'em_funcionamento'` | `—` | `[DB] [FRONTEND]` |
| 12 | `natureza_ppg` | `String(16)` | `True` | `—` | `—` | `[DB] [FRONTEND]` |
| 13 | `is_ppg_em_rede` | `Boolean` | `False` | `False` | `—` | `—` |
| 14 | `ies_representante_sucupira` | `String(64)` | `True` | `—` | `—` | `—` |
| 15 | `quadrienio_referencia` | `String(16)` | `True` | `—` | `—` | `—` |
| 16 | `elegivel_fomento` | `Boolean` | `False` | `True` | `—` | `—` |
| 17 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 18 | `declaracao_sem_sombreamento` | `Boolean` | `False` | `False` | `—` | `—` |
| 19 | `municipio_ppg` | `String(255)` | `True` | `—` | `—` | `—` |
| 20 | `uf_ppg` | `String(2)` | `True` | `—` | `—` | `—` |
| 21 | `idhm_municipio` | `Numeric(5, 4)` | `True` | `—` | `—` | `—` |
| 22 | `idhm_ate_0699` | `Boolean` | `True` | `—` | `—` | `—` |
| 23 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 24 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

### 1.1.83 `CatalogoIdhmMunicipio` → tabela `catalogo_idhm_municipio` (`app/models/rede.py:327`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `codigo_ibge` [PK] | `String(7)` | `False` | `—` | `—` | `—` |
| 2 | `municipio` | `String(255)` | `False` | `—` | `—` | `—` |
| 3 | `uf` | `String(2)` | `False` | `—` | `—` | `—` |
| 4 | `idhm` | `Numeric(5, 4)` | `False` | `—` | `—` | `—` |
| 5 | `ano_referencia` | `Integer` | `True` | `—` | `—` | `—` |

### 1.1.84 `DiagnosticoBlocoStatus` → tabela `diagnostico_bloco_status` (`app/models/rede.py:339`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `rede_id` [PK] | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 2 | `ies` [PK] | `String` | `False` | `—` | `—` | `—` |
| 3 | `bloco` [PK] | `String(48)` | `False` | `—` | `—` | `—` |
| 4 | `nao_possui` | `Boolean` | `False` | `False` | `—` | `—` |
| 5 | `concluido` | `Boolean` | `False` | `False` | `—` | `—` |
| 6 | `atualizado_em` | `DateTime(timezone=True)` | `True` | `agora_utc` | `—` | `—` |

### 1.1.85 `CatalogoPoliticaPublica` → tabela `catalogo_politica_publica` (`app/models/rede.py:356`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `codigo` [PK] | `String(16)` | `False` | `—` | `—` | `—` |
| 2 | `nome` | `String(255)` | `False` | `—` | `—` | `—` |
| 3 | `ativo` | `Boolean` | `False` | `True` | `—` | `—` |

### 1.1.86 `CatalogoGrandeAreaCapes` → tabela `catalogo_grande_area_capes` (`app/models/rede.py:366`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `codigo` [PK] | `String(16)` | `False` | `—` | `—` | `—` |
| 2 | `nome` | `String(128)` | `False` | `—` | `—` | `—` |

### 1.1.87 `RelatorioPrestacaoContas` → tabela `relatorios_prestacao_contas` (`app/models/relatorios.py:25`)
- **Constraints/Índices declarados em `__table_args__`:** `CheckConstraint:ck_relatorios_tipo, CheckConstraint:ck_relatorios_status`
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `rede_id` | `String` | `False` | `—` | `ForeignKey('painel_config.rede_id', ondelete='CASCADE')` | `—` |
| 3 | `ies` | `String` | `True` | `—` | `—` | `—` |
| 4 | `tema_id` | `String` | `True` | `—` | `—` | `—` |
| 5 | `tipo_relatorio` | `String` | `False` | `—` | `—` | `[DB] [SCHEMA] [FRONTEND]` |
| 6 | `ano_referencia` | `Integer` | `True` | `—` | `—` | `—` |
| 7 | `titulo` | `String` | `True` | `—` | `—` | `—` |
| 8 | `prazo_limite` | `Date` | `True` | `—` | `—` | `—` |
| 9 | `status` | `String` | `False` | `'PENDENTE'` | `—` | `[SCHEMA] [FRONTEND]` |
| 10 | `conteudo` | `JSONB` | `False` | `dict` | `—` | `—` |
| 11 | `percentual_completude` | `Float` | `False` | `0.0` | `—` | `—` |
| 12 | `campos_preenchidos` | `Integer` | `False` | `0` | `—` | `—` |
| 13 | `campos_totais` | `Integer` | `False` | `0` | `—` | `—` |
| 14 | `arquivo_id` | `UUID(as_uuid=True)` | `True` | `—` | `ForeignKey('arquivos.id', ondelete='SET NULL')` | `—` |
| 15 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 16 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 17 | `chave` | `String(64)` | `True` | `—` | `—` | `—` |
| 18 | `data_envio` | `Date` | `True` | `—` | `—` | `—` |
| 19 | `protocolo_sei` | `String(64)` | `True` | `—` | `—` | `—` |
| 20 | `percentual_metas_cumpridas` | `Float` | `True` | `—` | `—` | `—` |
| 21 | `justificativa_nao_execucao` | `Text` | `True` | `—` | `—` | `—` |
| 22 | `parecer_capes` | `Text` | `True` | `—` | `—` | `—` |
| 23 | `pendencias` | `JSONB` | `True` | `list` | `—` | `—` |

### 1.1.88 `Usuario` → tabela `usuarios` (`app/models/usuario.py:14`)
| # | Coluna | Tipo SQLAlchemy | Nullable | Default / Server Default | FK | Domínio / Proteção |
|---:|---|---|---|---|---|---|
| 1 | `id` [PK] | `UUID(as_uuid=True)` | `False` | `uuid.uuid4` | `—` | `—` |
| 2 | `google_id` | `String` | `True` | `—` | `—` | `—` |
| 3 | `email` | `String` | `False` | `—` | `—` | `—` |
| 4 | `nome` | `String` | `True` | `—` | `—` | `—` |
| 5 | `foto` | `String` | `True` | `—` | `—` | `—` |
| 6 | `plataforma` | `Boolean` | `True` | `False` | `—` | `—` |
| 7 | `criado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |
| 8 | `atualizado_em` | `DateTime` | `True` | `agora_utc` | `—` | `—` |

## 1.2 Constraints (`CHECK`, `UNIQUE`), Índices e Integridade Referencial
### 1.2.1 CheckConstraints Combinadas (Migrations DB × ORM `__table_args__`)
- **Total único `(tabela, constraint)`:** 161 (Presentes em DB+ORM: **88**, Somente DB/Migration: **34**, Somente ORM: **39**)

| Tabela | Constraint | Origem | Expressão SQL |
|---|---|---|---|
| `acoes_comunicacao` | `ck_acoes_comunicacao_idioma` | `ORM_ONLY` | `—` |
| `acoes_comunicacao` | `ck_acoes_comunicacao_tipo_midia` | `ORM_ONLY` | `—` |
| `acolhimento_iah` | `ck_acolhimento_dados_extras_obj` | `DB_ONLY` | `dados_extras IS NULL OR jsonb_typeof(dados_extras) = 'object'` |
| `acolhimento_iah` | `ck_acolhimento_qtd_int` | `DB+ORM` | `qtd_atendidos_internacional >= 0 AND (qtd_atendidos IS NULL OR qtd_atendidos_internacional <= qtd_atendidos)` |
| `acolhimento_iah` | `ck_acolhimento_tipo` | `DB+ORM` | `tipo IS NULL OR tipo IN ('ALJ', 'AUX', 'PSI', 'PLE', 'VAM')` |
| `acordos_cooperacao` | `ck_acordos_cooperacao_instrumento` | `DB+ORM` | `instrumento IS NULL OR instrumento IN (` |
| `acordos_cooperacao` | `ck_acordos_cooperacao_regiao` | `ORM_ONLY` | `—` |
| `acordos_cooperacao` | `ck_acordos_cooperacao_tipo` | `ORM_ONLY` | `—` |
| `auditoria_acesso_dados` | `ck_auditoria_acesso_registro_uuid` | `DB_ONLY` | `registro_id IS NULL OR registro_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'` |
| `auditoria_mutacao` | `ck_auditoria_mutacao_registro_uuid` | `DB_ONLY` | `registro_id IS NULL OR registro_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'` |
| `bancas_internacionais` | `ck_bancas_regiao` | `DB+ORM` | `regiao_geografica IS NULL OR regiao_geografica IN ( 'AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA' )` |
| `beneficiarios` | `ck_beneficiarios_lattes_regex` | `DB_ONLY` | `lattes_id IS NULL OR btrim(lattes_id) = '' OR lattes_id ~ '^\\d{16}$'` |
| `beneficiarios` | `ck_beneficiarios_orcid_regex` | `DB_ONLY` | `orcid_id IS NULL OR btrim(orcid_id) = '' OR orcid_id ~ '^\\d{4}-\\d{4}-\\d{4}-\\d{3}[\\dX]$'` |
| `beneficiarios` | `ck_beneficiarios_pcd` | `DB+ORM` | `pcd IS NULL OR pcd IN ( 'nao_declarado', 'nao_possui', 'fisica', 'visual', 'auditiva', 'intelectual', 'multipla' )` |
| `beneficiarios` | `ck_beneficiarios_tipo_conta` | `DB+ORM` | `tipo_conta_bancaria IS NULL OR tipo_conta_bancaria IN ('conta_corrente_individual')` |
| `beneficiarios` | `ck_beneficiarios_uf_brasil` | `DB+ORM` | `uf_brasil IS NULL OR uf_brasil ~ '^[A-Z]{2}$'` |
| `bolsa_anexos` | `ck_bolsa_anexos_vinculo` | `ORM_ONLY` | `—` |
| `bolsa_periodos` | `ck_bolsa_periodos_datas` | `ORM_ONLY` | `—` |
| `bolsas_cotas` | `ck_bolsas_cotas_modalidade` | `DB+ORM` | `modalidade IS NULL OR modalidade IN ( 'DOUTORADO_SANDUICHE_EXTERIOR', 'PROFESSOR_VISITANTE_SENIOR', 'PROFESSOR_VISITANTE_JUNIOR', 'CAPACITACAO_CURTA_DURACAO', 'PROFESSOR_VISITANTE_BRASIL', 'JOVEM_TALENTO_BRASIL', 'POS_DOUTORADO_BRASIL', 'DOUTORADO_SANDUICHE_BRASIL', 'DOUTORADO_SANDUICHE', 'PROFESSOR_VISITANTE_OUT', 'CAPACITACAO_CURTA', 'PROFESSOR_VISITANTE_IN', 'JOVEM_TALENTO', 'POS_DOC_IN' )` |
| `bolsas_cotas` | `ck_bolsas_cotas_valor_total_consistente` | `DB+ORM` | `valor_total IS NULL OR quantidade IS NULL OR valor_unitario IS NULL OR valor_total = ROUND(quantidade * valor_unitario, 2)` |
| `bolsas_cotas` | `ck_bolsas_cotas_valores_nao_negativos` | `DB_ONLY` | `(duracao_meses IS NULL OR duracao_meses >= 0) AND (quantidade IS NULL OR quantidade >= 0) AND (valor_unitario IS NULL OR valor_unitario >= 0) AND (valor_total IS NULL OR valor_total >= 0) AND (valor_original_aprovado IS NULL OR valor_original_aprovado >= 0)` |
| `bolsas_mobilidade` | `ck_bolsas_categoria` | `DB+ORM` | `categoria_beneficiario IS NULL OR categoria_beneficiario IN ( 'pos_graduando', 'docente', 'pesquisador', 'gestor', 'tecnico' )` |
| `bolsas_mobilidade` | `ck_bolsas_duracao_acumulada_36` | `DB+ORM` | `duracao_acumulada_meses IS NULL OR duracao_acumulada_meses <= 36` |
| `bolsas_mobilidade` | `ck_bolsas_duracao_modalidade` | `DB+ORM` | `(modalidade IN ('DOUTORADO_SANDUICHE_EXTERIOR', 'DOUTORADO_SANDUICHE') AND (duracao_meses IS NULL OR duracao_meses BETWEEN 4 AND 9)) OR (modalidade IN ('PROFESSOR_VISITANTE_SENIOR', 'PROFESSOR_VISITANTE_JUNIOR', 'PROFESSOR_VISITANTE_OUT') AND (duracao_meses IS NULL OR duracao_meses BETWEEN 2 AND 10)) OR (modalidade IN ('CAPACITACAO_CURTA_DURACAO', 'CAPACITACAO_CURTA') AND (duracao_dias IS NULL OR duracao_dias BETWEEN 15 AND 90)) OR (modalidade IN ('PROFESSOR_VISITANTE_BRASIL', 'PROFESSOR_VISITANTE_IN') AND (duracao_meses IS NULL OR duracao_meses BETWEEN 0.5 AND 12)) OR (modalidade IN ('JOVEM_TALENTO_BRASIL', 'POS_DOUTORADO_BRASIL', 'JOVEM_TALENTO', 'POS_DOC_IN') AND (duracao_meses IS NULL OR duracao_meses BETWEEN 6 AND 12)) OR (modalidade = 'DOUTORADO_SANDUICHE_BRASIL' AND (duracao_meses IS NULL OR duracao_meses BETWEEN 6 AND 10))` |
| `bolsas_mobilidade` | `ck_bolsas_duracao_obrigatoria` | `DB_ONLY` | `status IS NULL OR status IN ('planejada', 'rascunho') OR ( CASE WHEN modalidade IN ('CAPACITACAO_CURTA_DURACAO', 'CAPACITACAO_CURTA') THEN duracao_dias IS NOT NULL ELSE duracao_meses IS NOT NULL END )` |
| `bolsas_mobilidade` | `ck_bolsas_finalidade_capacitacao` | `DB+ORM` | `finalidade_capacitacao IS NULL OR lower(btrim(finalidade_capacitacao)) <> 'linguistica'` |
| `bolsas_mobilidade` | `ck_bolsas_formato` | `DB+ORM` | `formato IN ('presencial', 'virtual', 'hibrido')` |
| `bolsas_mobilidade` | `ck_bolsas_fracionamento_pvb` | `DB+ORM` | `qtd_periodos_fracionamento = 1 OR modalidade IN ('PROFESSOR_VISITANTE_BRASIL', 'PROFESSOR_VISITANTE_IN')` |
| `bolsas_mobilidade` | `ck_bolsas_fracionamento_range` | `DB+ORM` | `qtd_periodos_fracionamento BETWEEN 1 AND 3` |
| `bolsas_mobilidade` | `ck_bolsas_janela` | `DB+ORM` | `janela IS NULL OR janela IN ('1_janela', '2_janela')` |
| `bolsas_mobilidade` | `ck_bolsas_mobilidade_ano` | `DB+ORM` | `ano IS NULL OR ano BETWEEN 2026 AND 2030` |
| `bolsas_mobilidade` | `ck_bolsas_mobilidade_tipo_fluxo` | `ORM_ONLY` | `—` |
| `bolsas_mobilidade` | `ck_bolsas_modalidade` | `DB+ORM` | `modalidade IN ( 'DOUTORADO_SANDUICHE_EXTERIOR', 'PROFESSOR_VISITANTE_SENIOR', 'PROFESSOR_VISITANTE_JUNIOR', 'CAPACITACAO_CURTA_DURACAO', 'PROFESSOR_VISITANTE_BRASIL', 'JOVEM_TALENTO_BRASIL', 'POS_DOUTORADO_BRASIL', 'DOUTORADO_SANDUICHE_BRASIL', 'DOUTORADO_SANDUICHE', 'PROFESSOR_VISITANTE_OUT', 'CAPACITACAO_CURTA', 'PROFESSOR_VISITANTE_IN', 'JOVEM_TALENTO', 'POS_DOC_IN' )` |
| `bolsas_mobilidade` | `ck_bolsas_modalidade_fluxo` | `DB+ORM` | `( modalidade IN ( 'DOUTORADO_SANDUICHE_EXTERIOR', 'PROFESSOR_VISITANTE_SENIOR', 'PROFESSOR_VISITANTE_JUNIOR', 'CAPACITACAO_CURTA_DURACAO', 'DOUTORADO_SANDUICHE', 'PROFESSOR_VISITANTE_OUT', 'CAPACITACAO_CURTA' ) AND tipo_fluxo = 'OUT' ) OR ( modalidade IN ( 'PROFESSOR_VISITANTE_BRASIL', 'JOVEM_TALENTO_BRASIL', 'POS_DOUTORADO_BRASIL', 'DOUTORADO_SANDUICHE_BRASIL', 'PROFESSOR_VISITANTE_IN', 'JOVEM_TALENTO', 'POS_DOC_IN' ) AND tipo_fluxo = 'IN' )` |
| `bolsas_mobilidade` | `ck_bolsas_origem_registro` | `ORM_ONLY` | `—` |
| `bolsas_mobilidade` | `ck_bolsas_qtd_dependentes` | `DB+ORM` | `qtd_dependentes BETWEEN 0 AND 2` |
| `bolsas_mobilidade` | `ck_bolsas_situacao_retorno` | `DB+ORM` | `situacao_retorno IS NULL OR situacao_retorno IN ('no_prazo', 'vencido', 'regularizado')` |
| `bolsas_mobilidade` | `ck_bolsas_situacao_selecao` | `DB+ORM` | `situacao_selecao IS NULL OR situacao_selecao IN ('aprovado', 'cadastro_reserva')` |
| `bolsas_mobilidade` | `ck_bolsas_status` | `DB+ORM` | `status IS NULL OR status IN ( 'rascunho', 'planejada', 'concedida', 'implementada', 'em_andamento', 'em_curso', 'suspensa_licenca_parental', 'concluida', 'cancelada', 'desistencia', 'em_intersticio', 'finalizada' )` |
| `bolsas_mobilidade` | `ck_bolsas_valores_nao_negativos` | `DB_ONLY` | `(valor_mensal IS NULL OR valor_mensal >= 0) AND (valor_mensalidade IS NULL OR valor_mensalidade >= 0) AND (valor_auxilio_deslocamento IS NULL OR valor_auxilio_deslocamento >= 0) AND (valor_auxilio_instalacao IS NULL OR valor_auxilio_instalacao >= 0) AND (valor_seguro_saude IS NULL OR valor_seguro_saude >= 0) AND (valor_adicional_localidade IS NULL OR valor_adicional_localidade >= 0) AND (valor_total_concessao IS NULL OR valor_total_concessao >= 0) AND (valor_adicional_dependente_mensal IS NULL OR valor_adicional_dependente_mensal >= 0) AND (valor_adicional_dependente_deslocamento IS NULL OR valor_adicional_dependente_deslocamento >= 0) AND (valor_adicional_dependente_instalacao IS NULL OR valor_adicional_dependente_instalacao >= 0) AND (valor_adicional_dependente_seguro IS NULL OR valor_adicional_dependente_seguro >= 0) AND (taxa_conversao IS NULL OR taxa_conversao > 0)` |
| `comites` | `ck_comites_tipo` | `ORM_ONLY` | `—` |
| `compartilhamento_infraestrutura` | `ck_compartilhamento_ies_distintas` | `ORM_ONLY` | `—` |
| `contrapartidas` | `ck_contrapartidas_codigo` | `DB+ORM` | `codigo_contrapartida IS NULL OR codigo_contrapartida IN ({_CODIGOS_VALIDOS})` |
| `contrapartidas` | `ck_contrapartidas_exercicio` | `DB+ORM` | `exercicio BETWEEN 2026 AND 2030` |
| `contrapartidas` | `ck_contrapartidas_status` | `DB+ORM` | `status IN ('ofertada', 'em_execucao', 'cumprida', 'nao_cumprida')` |
| `contrapartidas` | `ck_contrapartidas_valor_nao_negativo` | `DB_ONLY` | `valor_estimado IS NULL OR valor_estimado >= 0` |
| `cotutelas_dupla_titulacao` | `ck_cotutelas_qtd_beneficiados` | `ORM_ONLY` | `—` |
| `cotutelas_dupla_titulacao` | `ck_cotutelas_tipo` | `ORM_ONLY` | `—` |
| `despesas` | `ck_despesas_ausencia_parentesco_custeio` | `DB_ONLY` | `tipo_despesa <> 'custeio' OR declaracao_ausencia_parentesco = TRUE` |
| `despesas` | `ck_despesas_exercicio` | `DB+ORM` | `exercicio IS NULL OR exercicio BETWEEN 2026 AND 2030` |
| `despesas` | `ck_despesas_hospedagem_pj` | `DB_ONLY` | `subrubrica_codigo IS NULL OR subrubrica_codigo <> 'EV_PJ_HOSPEDAGEM_PALESTRANTE' OR favorecido_tipo_documento = 'CNPJ'` |
| `despesas` | `ck_despesas_meio_pagamento` | `DB+ORM` | `meio_pagamento_auxpe IS NULL OR meio_pagamento_auxpe IN ( 'CARTAO_CREDITO', 'SAQUE_TAA_BB', 'SAQUE_VISA_PLUS_EXTERIOR', 'BOLETO_GRU_TAA', 'BOLETO_GRU_CAIXA', 'TED_TAA_BB' )` |
| `despesas` | `ck_despesas_rubrica` | `DB+ORM` | `rubrica IS NULL OR rubrica IN ( 'missoes_trabalho', 'manutencao_projetos', 'acoes_institucionais' )` |
| `despesas` | `ck_despesas_saque_limite` | `DB+ORM` | `meio_pagamento_auxpe IS NULL OR meio_pagamento_auxpe NOT IN ('SAQUE_TAA_BB', 'saque_bb_autorizado') OR valor <= 1000` |
| `despesas` | `ck_despesas_subrubrica_custeio` | `DB_ONLY` | `tipo_despesa <> 'custeio' OR subrubrica_codigo IS NOT NULL` |
| `despesas` | `ck_despesas_ted_limite` | `DB+ORM` | `meio_pagamento_auxpe IS NULL OR meio_pagamento_auxpe NOT IN ('TED_TAA_BB', 'BOLETO_GRU_TAA', 'ted_convenio') OR valor <= 20000` |
| `despesas` | `ck_despesas_tipo` | `DB+ORM` | `tipo_despesa IS NULL OR tipo_despesa IN ('custeio', 'devolucao')` |
| `despesas` | `ck_despesas_valor_positivo` | `DB_ONLY` | `valor IS NULL OR valor > 0 OR tipo_despesa = 'devolucao'` |
| `devolucoes` | `ck_devolucoes_valor_positivo` | `ORM_ONLY` | `—` |
| `diagnostico_ies` | `ck_diagnostico_ies_regiao` | `DB+ORM` | `regiao IS NULL OR regiao IN ('NORTE', 'NORDESTE', 'CENTRO_OESTE', 'SUDESTE', 'SUL')` |
| `diagnostico_ies` | `ck_diagnostico_natureza` | `DB+ORM` | `natureza_juridica IS NULL OR natureza_juridica IN ( 'PUBLICA_FEDERAL', 'PUBLICA_ESTADUAL', 'PUBLICA_MUNICIPAL', 'PRIVADA_SEM_FINS_LUCRATIVOS', 'IP_PUBLICA', 'IP_PRIVADA_SEM_FINS_LUCRATIVOS' )` |
| `diagnostico_mobilidade` | `ck_diag_mob_agencia_fomento` | `DB_ONLY` | `agencia_fomento IS NULL OR lower(agencia_fomento) IN ('capes', 'nao_capes', 'fap', 'cnpq', 'outras_agencias', 'recursos_proprios', 'internacional')` |
| `diagnostico_mobilidade` | `ck_diag_mob_ano` | `DB+ORM` | `ano_referencia IS NULL OR ano_referencia BETWEEN 2017 AND 2024` |
| `diagnostico_mobilidade` | `ck_diag_mob_categoria` | `DB+ORM` | `categoria_beneficiario IS NULL OR categoria_beneficiario IN ( 'pos_graduando', 'docente', 'pesquisador', 'gestor', 'tecnico' )` |
| `diagnostico_mobilidade` | `ck_diag_mob_formato` | `DB+ORM` | `formato IN ('presencial', 'virtual', 'hibrido')` |
| `diagnostico_mobilidade` | `ck_diagnostico_mobilidade_continente` | `ORM_ONLY` | `—` |
| `diagnostico_mobilidade` | `ck_diagnostico_mobilidade_qtd_bolsas` | `ORM_ONLY` | `—` |
| `diagnostico_mobilidade` | `ck_diagnostico_mobilidade_tipo_fluxo` | `ORM_ONLY` | `—` |
| `dimensao_baseline_item` | `ck_dim_baseline_item_ano` | `ORM_ONLY` | `—` |
| `dimensao_baseline_item` | `ck_dim_baseline_item_dimensao` | `ORM_ONLY` | `—` |
| `dimensao_indicador` | `ck_dimensao_indicador_ano_ref` | `DB+ORM` | `ano_referencia IS NULL OR ano_referencia BETWEEN 2017 AND 2031` |
| `dimensao_indicador` | `ck_dimensao_indicador_dim` | `DB+ORM` | `dim BETWEEN 1 AND 7` |
| `dimensao_indicador` | `ck_dimensao_indicador_fase` | `DB+ORM` | `fase_projeto IS NULL OR fase_projeto IN ('DIAGNOSTICO_2017_2024', 'EXECUCAO_VIGENCIA')` |
| `dimensao_indicador` | `ck_dimensao_indicador_marco` | `DB+ORM` | `marco_ano_avaliacao IS NULL OR marco_ano_avaliacao IN ('ano_1', 'ano_2_intermediario', 'ano_3', 'ano_5_final')` |
| `dimensao_indicador` | `ck_dimensao_indicador_tipo` | `DB+ORM` | `tipo IS NULL OR tipo IN ('quantitativo', 'qualitativo', 'binario')` |
| `disciplinas_ioc` | `ck_disciplinas_ioc_matriculados` | `ORM_ONLY` | `—` |
| `disciplinas_ioc` | `ck_disciplinas_ioc_semestre` | `ORM_ONLY` | `—` |
| `eventos_iah` | `ck_eventos_iah_publico_estimado` | `ORM_ONLY` | `—` |
| `eventos_iah` | `ck_eventos_iah_publico_internacional` | `ORM_ONLY` | `—` |
| `eventos_iah` | `ck_eventos_iah_tipo_evento` | `ORM_ONLY` | `—` |
| `faps` | `ck_faps_consistencia_valores` | `DB_ONLY` | `(valor_executado IS NULL OR valor_repassado IS NULL OR valor_executado <= valor_repassado) AND (valor_repassado IS NULL OR valor_estimado IS NULL OR valor_repassado <= valor_estimado)` |
| `faps` | `ck_faps_exercicio` | `DB+ORM` | `exercicio BETWEEN 2026 AND 2030` |
| `faps` | `ck_faps_status` | `DB+ORM` | `status IN ('negociacao', 'vigente', 'encerrado')` |
| `faps` | `ck_faps_valores_nao_negativos` | `DB_ONLY` | `(valor_estimado IS NULL OR valor_estimado >= 0) AND (valor_repassado IS NULL OR valor_repassado >= 0) AND (valor_executado IS NULL OR valor_executado >= 0)` |
| `governanca_ies` | `ck_governanca_ies_ppgs_notas_3_4` | `DB+ORM` | `ppgs_nota_3 >= 0 AND ppgs_nota_4 >= 0` |
| `iniciativas_ioc` | `ck_iniciativas_ioc_participantes_positivos` | `ORM_ONLY` | `—` |
| `iniciativas_ioc` | `ck_iniciativas_ioc_tipo` | `DB_ONLY` | `tipo IS NULL OR tipo IN ( 'PLE_PLA_ESTRANGEIROS', 'LINGUA_ESTRANGEIRA', 'REFORMA_MATRIZ_CURRICULAR', 'COIL_MODULO_INTERNACIONAL', 'INTERCULTURALIDADE', 'GESTAO_RI' )` |
| `marcos_governanca` | `ck_marcos_governanca_status` | `ORM_ONLY` | `—` |
| `marcos_governanca` | `ck_marcos_governanca_tipo` | `DB+ORM` | `tipo_marco IN ( 'ATA_INICIAL_60_DIAS', 'RELATORIO_ANO_1', 'AVALIACAO_INTERMEDIARIA_ANO_2', 'RELATORIO_ANO_3', 'AVALIACAO_FINAL_ANO_5', 'INDICADORES_EVOLUCAO', 'PRESTACAO_CONTAS_ANUAL', 'PRESTACAO_CONTAS_FINAL', 'RELATORIO_FINAL_PROJETO_30_DIAS', 'RELATORIO_PARCIAL_PROJETO', 'DESISTENCIA_30_DIAS' )` |
| `marcos_governanca` | `ck_marcos_percentual` | `DB+ORM` | `percentual_cumprimento_metas IS NULL OR percentual_cumprimento_metas BETWEEN 0 AND 100` |
| `membros_comite` | `ck_membros_comite_papel` | `DB+ORM` | `papel_comite IN ( 'PRESIDENTE', 'MEMBRO_PRO_REITORIA', 'MEMBRO_RI', 'MEMBRO_EXTERNO', 'COORDENADOR_TEMA', 'REPRESENTANTE_PROGRAMA', 'REPRESENTANTE_PPG' )` |
| `membros_rede` | `ck_membros_rede_email_minusculo` | `ORM_ONLY` | `—` |
| `membros_rede` | `ck_membros_rede_papel` | `DB+ORM` | `papel IN ( 'comite_administrativo', 'comite_gestor', 'coord_tema', 'representante_programa', 'responsavel_plano_acao', 'beneficiario' )` |
| `missoes_trabalho` | `ck_missoes_categoria_membro` | `DB+ORM` | `categoria_membro IS NULL OR categoria_membro IN ( 'pos_graduando', 'docente', 'pesquisador', 'gestor', 'tecnico' )` |
| `missoes_trabalho` | `ck_missoes_continente` | `DB+ORM` | `continente IS NULL OR continente IN ( 'AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA' )` |
| `missoes_trabalho` | `ck_missoes_diarias_equivalentes_auxpe` | `DB_ONLY` | `diarias_equivalentes_auxpe IS NULL OR diarias_equivalentes_auxpe <= duracao_dias - 1` |
| `missoes_trabalho` | `ck_missoes_fluxo_in_grupo_b` | `DB+ORM` | `tipo_fluxo <> 'IN' OR grupo_pais_portaria_132 IS NULL OR grupo_pais_portaria_132 = 'B'` |
| `missoes_trabalho` | `ck_missoes_fluxo_pais` | `DB+ORM` | `(tipo_fluxo = 'OUT' AND pais_destino IS NOT NULL AND lower(btrim(pais_destino)) <> 'brasil') OR (tipo_fluxo = 'IN' AND pais_origem IS NOT NULL)` |
| `missoes_trabalho` | `ck_missoes_fonte_recurso` | `DB+ORM` | `fonte_recurso IS NULL OR fonte_recurso IN ('capes', 'fap', 'contrapartida_ies', 'internacional', 'outra')` |
| `missoes_trabalho` | `ck_missoes_formato` | `DB+ORM` | `formato IN ('presencial', 'virtual', 'hibrido')` |
| `missoes_trabalho` | `ck_missoes_grupo_portaria_132` | `DB+ORM` | `grupo_pais_portaria_132 IS NULL OR grupo_pais_portaria_132 IN ('A', 'B', 'C', 'D')` |
| `missoes_trabalho` | `ck_missoes_origem_registro` | `ORM_ONLY` | `—` |
| `missoes_trabalho` | `ck_missoes_sem_diaria_outra_fonte` | `DB+ORM` | `recebe_diaria_outra_fonte = false` |
| `missoes_trabalho` | `ck_missoes_sem_seguro_cortesia` | `DB+ORM` | `seguro_cortesia = FALSE` |
| `missoes_trabalho` | `ck_missoes_tipo_fluxo` | `DB+ORM` | `tipo_fluxo IN ('IN', 'OUT')` |
| `missoes_trabalho` | `ck_missoes_trabalho_ano` | `DB+ORM` | `ano IS NULL OR ano BETWEEN 2026 AND 2030` |
| `missoes_trabalho` | `ck_missoes_trabalho_duracao_dias` | `ORM_ONLY` | `—` |
| `missoes_trabalho` | `ck_missoes_trabalho_nivel_exclusivo` | `ORM_ONLY` | `—` |
| `missoes_trabalho` | `ck_missoes_valores_nao_negativos` | `DB_ONLY` | `(valor_total IS NULL OR valor_total >= 0) AND (valor_passagens IS NULL OR valor_passagens >= 0) AND (valor_diarias IS NULL OR valor_diarias >= 0) AND (valor_seguro IS NULL OR valor_seguro >= 0) AND (valor_diaria_unitario IS NULL OR valor_diaria_unitario >= 0) AND (qtd_diarias IS NULL OR qtd_diarias >= 0) AND (diarias_equivalentes_auxpe IS NULL OR diarias_equivalentes_auxpe >= 0) AND (taxa_conversao_bc IS NULL OR taxa_conversao_bc > 0)` |
| `orcamento` | `ck_orcamento_exercicio` | `DB+ORM` | `exercicio IS NULL OR exercicio BETWEEN 2026 AND 2030` |
| `orcamento` | `ck_orcamento_instrumento` | `DB+ORM` | `instrumento_repasse IS NULL OR instrumento_repasse IN ( 'descentralizacao_orcamentaria', 'transferencia_voluntaria', 'auxpe', 'ted_simec', 'convenio_transfere_gov', 'ted', 'convenio', 'outro' )` |
| `orcamento` | `ck_orcamento_missao_parametros_obj` | `DB_ONLY` | `missao_parametros IS NULL OR jsonb_typeof(missao_parametros) = 'object'` |
| `orcamento` | `ck_orcamento_natureza` | `DB+ORM` | `natureza_despesa IS NULL OR natureza_despesa IN ('custeio', 'missoes', 'bolsas')` |
| `orcamento` | `ck_orcamento_recurso_nivel_exclusivo` | `ORM_ONLY` | `—` |
| `orcamento` | `ck_orcamento_remanejamento_autorizacao` | `DB+ORM` | `permitir_remanejamento = false OR autorizacao_previa_capes_numero IS NOT NULL` |
| `orcamento` | `ck_orcamento_rubrica` | `DB_ONLY` | `rubrica IS NULL OR rubrica IN ( 'missoes_trabalho', 'manutencao_projetos', 'acoes_institucionais', 'bolsas', 'bolsas_mobilidade' )` |
| `orcamento` | `ck_orcamento_valores_nao_negativos` | `DB_ONLY` | `(aprovado IS NULL OR aprovado >= 0) AND (executado IS NULL OR executado >= 0) AND (solicitado IS NULL OR solicitado >= 0) AND (valor_empenhado IS NULL OR valor_empenhado >= 0) AND (devolvido IS NULL OR devolvido >= 0)` |
| `painel_config` | `ck_painel_config_vigencia` | `DB_ONLY` | `periodo_inicio IS NULL OR periodo_fim IS NULL OR periodo_fim > periodo_inicio` |
| `parceiros_nao_academicos` | `ck_parceiros_tipo` | `DB+ORM` | `tipo_entidade IN ( 'EMPRESA', 'GOVERNO', 'TERCEIRO_SETOR', 'SOCIEDADE_CIVIL', 'POLO_INOVACAO', 'POLO_DESENVOLVIMENTO', 'INSTITUICAO_CULTURAL' )` |
| `plano_acao` | `ck_plano_acao_marco` | `DB+ORM` | `marco_ano_avaliacao IS NULL OR marco_ano_avaliacao IN ('ano_1', 'ano_2_intermediario', 'ano_3', 'ano_5_final')` |
| `plano_acao` | `ck_plano_acao_metas_nao_negativas` | `DB_ONLY` | `(meta_1_ano IS NULL OR meta_1_ano >= 0) AND (meta_2_ano IS NULL OR meta_2_ano >= 0) AND (meta_3_ano IS NULL OR meta_3_ano >= 0) AND (meta_5_ano IS NULL OR meta_5_ano >= 0)` |
| `plano_acao` | `ck_plano_acao_progresso` | `DB+ORM` | `progresso IS NULL OR progresso BETWEEN 0 AND 100` |
| `plano_acao_pei` | `ck_plano_pei_alinhamento_obj` | `DB_ONLY` | `alinhamento_pdi IS NULL OR jsonb_typeof(alinhamento_pdi) = 'object'` |
| `plano_acao_pei` | `ck_plano_pei_anuencia_obj` | `DB_ONLY` | `anuencia IS NULL OR jsonb_typeof(anuencia) = 'object'` |
| `plano_acao_pei` | `ck_plano_pei_pdi_ref_obj` | `DB_ONLY` | `pdi_referencia IS NULL OR jsonb_typeof(pdi_referencia) = 'object'` |
| `presencas_estrangeiros` | `ck_presencas_estrangeiros_categoria` | `ORM_ONLY` | `—` |
| `producoes_intelectuais` | `ck_producoes_credito_capes_execucao` | `DB+ORM` | `fase_projeto <> 'EXECUCAO_VIGENCIA' OR possui_credito_capes = TRUE` |
| `producoes_intelectuais` | `ck_producoes_criterio_d6` | `ORM_ONLY` | `—` |
| `producoes_intelectuais` | `ck_producoes_intelectuais_categoria` | `ORM_ONLY` | `—` |
| `producoes_intelectuais` | `ck_producoes_intelectuais_fase` | `ORM_ONLY` | `—` |
| `producoes_intelectuais` | `ck_producoes_subtipo` | `DB+ORM` | `subtipo IS NULL OR subtipo IN ( 'artigo', 'capitulo', 'livro', 'anais', 'patente', 'software', 'produto_tecnologico', 'relatorio_tecnico', 'curadoria', 'exposicao', 'obra_artistica', 'apresentacao_artistica', 'dissertacao', 'tese', 'outro' )` |
| `producoes_intelectuais` | `ck_producoes_tipo_manual` | `DB+ORM` | `tipo_manual IS NULL OR tipo_manual IN ( 'ARTISTICO_CULTURAL', 'BIBLIOGRAFICA', 'TECNICA', 'TRABALHO_DE_CONCLUSAO' )` |
| `projeto` | `ck_projeto_regime_vinculo` | `DB+ORM` | `regime_vinculo IS NULL OR regime_vinculo = 'efetivo_permanente'` |
| `projetos_cooperacao_academica` | `ck_projetos_coop_regiao` | `DB+ORM` | `regiao_geografica IS NULL OR regiao_geografica IN ( 'AFRICA', 'AMERICA_NORTE', 'AMERICA_LATINA_CARIBE', 'ASIA', 'EUROPA', 'OCEANIA' )` |
| `projetos_cooperacao_academica` | `ck_projetos_cooperacao_data` | `ORM_ONLY` | `—` |
| `projetos_cooperacao_academica` | `ck_projetos_cooperacao_fomento` | `ORM_ONLY` | `—` |
| `projetos_cooperacao_academica` | `ck_projetos_cooperacao_valor_nao_negativo` | `DB_ONLY` | `valor_captado IS NULL OR valor_captado >= 0` |
| `propriedade_intelectual` | `ck_pi_percentual_criadores` | `DB_ONLY` | `percentual_participacao_criadores IS NULL OR percentual_participacao_criadores BETWEEN 0 AND 100` |
| `propriedade_intelectual` | `ck_pi_status` | `DB+ORM` | `status IS NULL OR status IN ('depositado', 'concedido', 'licenciado', 'comercializado')` |
| `propriedade_intelectual` | `ck_pi_tipo` | `DB+ORM` | `tipo IS NULL OR tipo IN ( 'patente_invencao', 'modelo_utilidade', 'desenho_industrial', 'programa_computador', 'cultivar', 'topografia', 'marca' )` |
| `propriedade_intelectual` | `ck_pi_valores_nao_negativos` | `DB_ONLY` | `(valor_custo_deposito IS NULL OR valor_custo_deposito >= 0) AND (valor_custo_manutencao IS NULL OR valor_custo_manutencao >= 0) AND (valor_ganho_economico IS NULL OR valor_ganho_economico >= 0)` |
| `rede_parametros_orcamentarios` | `ck_rede_param_porte_200` | `ORM_ONLY` | `—` |
| `rede_parametros_orcamentarios` | `ck_rede_param_reducao_30` | `ORM_ONLY` | `—` |
| `rede_parametros_orcamentarios` | `ck_rede_param_tetos_nao_negativos` | `DB_ONLY` | `(teto_anual IS NULL OR teto_anual >= 0) AND (teto_total_4_anos IS NULL OR teto_total_4_anos >= 0)` |
| `redes_internacionais` | `ck_redes_int_papel_ies` | `DB_ONLY` | `papel_ies IS NULL OR papel_ies IN ( 'coordenadora', 'membro_pleno', 'membro_associado', 'observadora' )` |
| `relatorios_prestacao_contas` | `ck_relatorios_status` | `ORM_ONLY` | `—` |
| `relatorios_prestacao_contas` | `ck_relatorios_tipo` | `DB+ORM` | `tipo_relatorio IN ( 'PRESTACAO_CONTAS_ANUAL', 'PRESTACAO_CONTAS_FINAL', 'PRESTACAO_CONTAS_FINANCEIRA', 'RELATORIO_ANUAL_MONITORAMENTO', 'AVALIACAO_INTERMEDIARIA', 'AVALIACAO_FINAL', 'INDICADORES_EVOLUCAO' )` |
| `repasses` | `ck_repasses_ano` | `DB+ORM` | `ano IS NULL OR ano BETWEEN 2026 AND 2029` |
| `repasses` | `ck_repasses_instrumento` | `DB+ORM` | `tipo_instrumento IS NULL OR tipo_instrumento IN ( 'auxpe', 'ted_simec', 'convenio_transfere_gov', 'descentralizacao_orcamentaria', 'ted', 'convenio', 'outro' )` |
| `repasses` | `ck_repasses_valor_nao_negativo` | `DB_ONLY` | `valor_repassado IS NULL OR valor_repassado >= 0` |
| `tema` | `ck_tema_coordenador_aposentado` | `DB+ORM` | `coordenador_aposentado = false` |
| `tema` | `ck_tema_ods` | `DB+ORM` | `ods IS NULL OR ods <@ ARRAY[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17]` |
| `tema_ppg` | `ck_tema_ppg_elegivel_nota_a` | `DB+ORM` | `nota <> 'A' OR elegivel_fomento = false` |
| `tema_ppg` | `ck_tema_ppg_em_funcionamento` | `DB+ORM` | `situacao_ppg = 'em_funcionamento'` |
| `tema_ppg` | `ck_tema_ppg_natureza` | `DB+ORM` | `natureza_ppg IS NULL OR natureza_ppg IN ('ACADEMICO', 'PROFISSIONAL')` |
| `tema_ppg` | `ck_tema_ppg_nota` | `DB+ORM` | `nota IN ('A', '3', '4', '5', '6', '7')` |
| `tema_ppg` | `ck_tema_ppg_situacao` | `DB+ORM` | `situacao_ppg IN ('em_funcionamento', 'em_desativacao', 'desativado')` |
| `termos` | `ck_termos_adesao_dupla_assinatura` | `DB_ONLY` | `tipo NOT LIKE 'adesao%' OR status NOT IN ('assinado', 'enviado', 'vigente') OR (assinatura_dirigente_maximo AND assinatura_pro_reitor)` |
| `termos` | `ck_termos_coerencia` | `DB+ORM` | `tipo IS NULL OR parte_tipo IS NULL OR (tipo LIKE 'adesao%' AND parte_tipo = 'ies') OR (tipo = 'outorga_projeto' AND parte_tipo = 'projeto') OR (tipo LIKE 'outorga_bolsista%' AND parte_tipo = 'beneficiario') OR (tipo IN ('outorga_comite_gestor', 'instrumento_repasse_institucional') AND parte_tipo IN ('ies', 'comite', 'rede'))` |
| `termos` | `ck_termos_tipo` | `DB+ORM` | `tipo IS NULL OR tipo IN ( 'adesao_coordenadora', 'adesao_associada', 'outorga_projeto', 'outorga_bolsista_exterior', 'outorga_bolsista_brasil', 'outorga_comite_gestor', 'instrumento_repasse_institucional' )` |
| `visibilidade_internacional` | `ck_visibilidade_cat_part` | `DB+ORM` | `categoria_participante IS NULL OR categoria_participante IN ( 'pos_graduando', 'docente', 'pesquisador', 'gestor', 'tecnico' )` |

### 1.2.2 UniqueConstraints e Índices (ORM + Migrations)
- **ORM UniqueConstraints (`__table_args__` + `unique=True`):** 4 | **ORM Indexes (`__table_args__` + `index=True`):** 29
- **Migrations UniqueConstraints/`CREATE UNIQUE INDEX`:** 15 | **Migrations `Index`:** 103

| Origem | Tabela | Tipo | Nome | Colunas |
|---|---|---|---|---|
| ORM (`app/models/arquivo.py`) | `arquivos` | `UNIQUE` | `col_caminho_relativo_unique` | `caminho_relativo` |
| ORM (`app/models/governanca.py`) | `plano_governanca` | `UNIQUE` | `col_rede_id_unique` | `rede_id` |
| ORM (`app/models/indicadores.py`) | `dimensao_baseline_item` | `UNIQUE` | `uq_dim_baseline_item` | `['rede_id', 'ies', 'dimensao', 'subdimensao_codigo', 'ano_referencia']` |
| ORM (`app/models/usuario.py`) | `usuarios` | `UNIQUE` | `col_email_unique` | `email` |
| ORM (`app/models/acesso.py`) | `membros_rede` | `INDEX` | `ix_membros_rede_rede_id` | `rede_id` |
| ORM (`app/models/acesso.py`) | `membros_rede` | `INDEX` | `ix_membros_rede_email` | `email` |
| ORM (`app/models/acesso.py`) | `pedidos` | `INDEX` | `ix_pedidos_rede_id` | `rede_id` |
| ORM (`app/models/auditoria.py`) | `auditoria_mutacao` | `INDEX` | `ix_auditoria_mutacao_rede_id` | `rede_id` |
| ORM (`app/models/auditoria.py`) | `auditoria_mutacao` | `INDEX` | `ix_auditoria_mutacao_tabela` | `tabela` |
| ORM (`app/models/auditoria.py`) | `auditoria_mutacao` | `INDEX` | `ix_auditoria_mutacao_ocorrido_em` | `ocorrido_em` |
| ORM (`app/models/auditoria.py`) | `auditoria_acesso_dados` | `INDEX` | `ix_auditoria_acesso_dados_usuario_id` | `usuario_id` |
| ORM (`app/models/auditoria.py`) | `auditoria_acesso_dados` | `INDEX` | `ix_auditoria_acesso_dados_tabela` | `tabela` |
| ORM (`app/models/auditoria.py`) | `auditoria_acesso_dados` | `INDEX` | `ix_auditoria_acesso_dados_rede_id` | `rede_id` |
| ORM (`app/models/auditoria.py`) | `auditoria_acesso_dados` | `INDEX` | `ix_auditoria_acesso_dados_ocorrido_em` | `ocorrido_em` |
| ORM (`app/models/onda0_entidades.py`) | `riscos` | `INDEX` | `ix_riscos_rede_id` | `rede_id` |
| ORM (`app/models/onda0_entidades.py`) | `reunioes` | `INDEX` | `ix_reunioes_rede_id` | `rede_id` |
| ORM (`app/models/onda0_entidades.py`) | `termos` | `INDEX` | `ix_termos_rede_id` | `rede_id` |
| ORM (`app/models/onda0_entidades.py`) | `despesas` | `INDEX` | `ix_despesas_rede_id` | `rede_id` |
| ORM (`app/models/onda0_entidades.py`) | `despesas` | `INDEX` | `ix_despesas_repasse_id` | `repasse_id` |
| ORM (`app/models/onda0_entidades.py`) | `repasses` | `INDEX` | `ix_repasses_rede_id` | `rede_id` |
| ORM (`app/models/onda0_entidades.py`) | `comunicacao_ppgs` | `INDEX` | `ix_comunicacao_ppgs_rede_id` | `rede_id` |
| ORM (`app/models/onda0_entidades.py`) | `acolhimento_iah` | `INDEX` | `ix_acolhimento_iah_rede_id` | `rede_id` |
| ORM (`app/models/onda0_entidades.py`) | `propriedade_intelectual` | `INDEX` | `ix_propriedade_intelectual_rede_id` | `rede_id` |
| ORM (`app/models/onda0_entidades.py`) | `documentos` | `INDEX` | `ix_documentos_rede_id` | `rede_id` |
| ORM (`app/models/onda0_entidades.py`) | `editais_internos` | `INDEX` | `ix_editais_internos_rede_id` | `rede_id` |
| ORM (`app/models/onda0_entidades.py`) | `bolsas_cotas` | `INDEX` | `ix_bolsas_cotas_rede_id` | `rede_id` |
| ORM (`app/models/onda0_entidades.py`) | `beneficiarios` | `INDEX` | `ix_beneficiarios_rede_id` | `rede_id` |
| ORM (`app/models/onda0_entidades.py`) | `beneficiarios` | `INDEX` | `ix_beneficiarios_cpf_hash` | `cpf_hash` |
| ORM (`app/models/onda0_entidades.py`) | `diagnostico_swot` | `INDEX` | `ix_diagnostico_swot_rede_id` | `rede_id` |
| ORM (`app/models/orcamento.py`) | `orcamento_envelopes` | `INDEX` | `ix_orcamento_envelopes_rede_id` | `rede_id` |
| ORM (`app/models/orcamento.py`) | `orcamento_envelope_linhas` | `INDEX` | `ix_orcamento_envelope_linhas_envelope_id` | `envelope_id` |
| ORM (`app/models/plataforma.py`) | `solicitacoes_comite_gestor` | `INDEX` | `ix_solicitacoes_comite_gestor_rede_id` | `rede_id` |
| ORM (`app/models/usuario.py`) | `usuarios` | `INDEX` | `ix_usuarios_email` | `email` |
| Migration (`a0b1c2d3e4f5`) | `diagnostico_ies` | `UNIQUE` | `uq_diagnostico_ies_coordenadora` | `rede_id` |
| Migration (`c2d3e4f5a6b7`) | `tema_ppg` | `UNIQUE` | `uq_tema_ppg_codigo_rede` | `rede_id, codigo_ppg, tema_nome` |
| Migration (`d3e4f5a6b7c8`) | `projeto` | `UNIQUE` | `uq_projeto_coordenador_rede` | `rede_id, coordenador_cpf` |
| Migration (`e4f5a6b7c8d9`) | `membros_comite` | `UNIQUE` | `uq_membros_comite_ies_papel` | `comite_id, instituicao_id, papel_comite` |
| Migration (`31b7e6d7e8f9`) | `termos` | `UNIQUE` | `uq_termos_adesao_ies_parte` | `rede_id, tipo, ies_parte` |
| Migration (`31b7e6d7e8f9`) | `termos` | `UNIQUE` | `uq_termos_outorga_bolsa` | `tipo, bolsa_id` |
| Migration (`31b7e6d7e8f9`) | `membros_comite` | `UNIQUE` | `uq_membros_comite_presidente` | `comite_id` |
| Migration (`32c8f7e8f9a0`) | `repasses` | `UNIQUE` | `uq_repasses_rede_auxpe` | `rede_id, numero_auxpe` |
| Migration (`33d9a8f9a0b1`) | `catalogo_valor_beneficio` | `UNIQUE` | `uq_catalogo_valor_beneficio_chave` | `COALESCE(modalidade, ''` |
| Migration (`33d9a8f9a0b1`) | `catalogo_cidade_alto_custo` | `UNIQUE` | `uq_catalogo_cidade_alto_custo_norm` | `cidade_normalizada, pais_normalizado` |
| Migration (`34e0b9a0b1c2`) | `plano_acao_pei` | `UNIQUE` | `uq_plano_acao_pei_rede_ies_ano` | `rede_id, ies, ano_referencia` |
| Migration (`36a2d1b2c3e4`) | `diagnostico_ies` | `UNIQUE` | `uq_diagnostico_ies_rede_ies` | `rede_id, ies` |
| Migration (`36a2d1b2c3e4`) | `tema` | `UNIQUE` | `uq_tema_rede_nome` | `rede_id, nome` |
| Migration (`36a2d1b2c3e4`) | `usuarios` | `UNIQUE` | `uq_usuarios_google_id` | `google_id` |
| Migration (`36a2d1b2c3e4`) | `projeto` | `UNIQUE` | `uq_projeto_coordenador_global` | `coordenador_cpf_hash` |
| Migration (`c0ffee0001ab`) | `usuarios` | `INDEX` | `idx_usuarios_email` | `LOWER(email` |
| Migration (`c0ffee0001ab`) | `colecoes_documentos` | `INDEX` | `idx_colecoes_lookup` | `rede_id, colecao` |
| Migration (`c0ffee0001ab`) | `colecoes_documentos` | `INDEX` | `idx_colecoes_dados_gin` | `dados` |
| Migration (`c0ffee0001ab`) | `projeto` | `INDEX` | `idx_projeto_tema` | `rede_id, tema_id` |
| Migration (`c0ffee0001ab`) | `tema` | `INDEX` | `idx_tema_rede` | `rede_id` |
| Migration (`c0ffee0001ab`) | `tema_ppg` | `INDEX` | `idx_tema_ppg_tema` | `rede_id, tema_nome` |
| Migration (`c0ffee0001ab`) | `tema_ppg` | `INDEX` | `idx_tema_ppg_ies` | `rede_id, ies, nota` |
| Migration (`c0ffee0001ab`) | `diagnostico_ies` | `INDEX` | `idx_diagnostico_ies_rede` | `rede_id` |
| Migration (`c0ffee0001ab`) | `plano_acao` | `INDEX` | `idx_plano_acao_rede` | `rede_id, tema_nome` |
| Migration (`c0ffee0001ab`) | `disciplinas_ioc` | `INDEX` | `idx_disciplinas_ioc_rede_periodo` | `rede_id, ano_letivo, semestre` |
| Migration (`c0ffee0001ab`) | `disciplinas_ioc` | `INDEX` | `idx_disciplinas_ioc_ppg` | `rede_id, ppg_id` |
| Migration (`c0ffee0001ab`) | `iniciativas_ioc` | `INDEX` | `idx_iniciativas_ioc_rede_ies` | `rede_id, instituicao_id` |
| Migration (`c0ffee0001ab`) | `iniciativas_ioc` | `INDEX` | `idx_iniciativas_ioc_data` | `rede_id, data_inicio` |
| Migration (`c0ffee0001ab`) | `eventos_iah` | `INDEX` | `idx_eventos_iah_rede_data` | `rede_id, data_realizacao` |
| Migration (`c0ffee0001ab`) | `eventos_iah` | `INDEX` | `idx_eventos_iah_tipo` | `rede_id, tipo_evento` |
| Migration (`c0ffee0001ab`) | `presencas_estrangeiros` | `INDEX` | `idx_presencas_estrangeiros_rede` | `rede_id, is_mobilidade_formal` |
| Migration (`c0ffee0001ab`) | `presencas_estrangeiros` | `INDEX` | `idx_presencas_estrangeiros_data` | `rede_id, data_inicio` |
| Migration (`c0ffee0001ab`) | `diagnostico_mobilidade` | `INDEX` | `idx_diag_mob_rede_inst` | `rede_id, instituicao_id` |
| Migration (`c0ffee0001ab`) | `diagnostico_mobilidade` | `INDEX` | `idx_diag_mob_fluxo` | `rede_id, tipo_fluxo, continente` |
| Migration (`c0ffee0001ab`) | `bolsas_mobilidade` | `INDEX` | `idx_bolsas_mob_rede` | `rede_id, modalidade` |
| Migration (`c0ffee0001ab`) | `bolsas_mobilidade` | `INDEX` | `idx_bolsas_mob_tema` | `rede_id, tema_id` |
| Migration (`c0ffee0001ab`) | `missoes_trabalho` | `INDEX` | `idx_missoes_rede` | `rede_id, pais_destino` |
| Migration (`c0ffee0001ab`) | `missoes_trabalho` | `INDEX` | `idx_missoes_nivel` | `rede_id, instituicao_id, tema_id, projeto_id` |
| Migration (`c0ffee0001ab`) | `acordos_cooperacao` | `INDEX` | `idx_acordos_cooperacao_rede` | `rede_id, instituicao_id` |
| Migration (`c0ffee0001ab`) | `acordos_cooperacao` | `INDEX` | `idx_acordos_cooperacao_tema` | `rede_id, tema_id` |
| Migration (`c0ffee0001ab`) | `projetos_cooperacao_academica` | `INDEX` | `idx_projetos_coop_rede` | `rede_id, instituicao_id` |
| Migration (`c0ffee0001ab`) | `projetos_cooperacao_academica` | `INDEX` | `idx_projetos_coop_fomento` | `rede_id, fomento` |
| Migration (`c0ffee0001ab`) | `cotutelas_dupla_titulacao` | `INDEX` | `idx_cotutelas_rede` | `rede_id, ppg_id` |
| Migration (`c0ffee0001ab`) | `producoes_destaque` | `INDEX` | `idx_producoes_destaque_rede` | `rede_id, tema_id` |
| Migration (`c0ffee0001ab`) | `parceiros_nao_academicos` | `INDEX` | `idx_parceiros_nao_acad_rede` | `rede_id, instituicao_id` |
| Migration (`c0ffee0001ab`) | `parceiros_nao_academicos` | `INDEX` | `idx_parceiros_nao_acad_tema` | `rede_id, tema_id` |
| Migration (`c0ffee0001ab`) | `producoes_impacto_sociedade` | `INDEX` | `idx_prod_impacto_rede_ies` | `rede_id, instituicao_id` |
| Migration (`c0ffee0001ab`) | `producoes_impacto_sociedade` | `INDEX` | `idx_prod_impacto_tema` | `rede_id, tema_id` |
| Migration (`c0ffee0001ab`) | `producoes_intelectuais` | `INDEX` | `idx_prod_intelectuais_rede` | `rede_id, instituicao_id` |
| Migration (`c0ffee0001ab`) | `producoes_intelectuais` | `INDEX` | `idx_prod_intelectuais_tema` | `rede_id, tema_id` |
| Migration (`c0ffee0001ab`) | `producoes_intelectuais` | `INDEX` | `idx_prod_intelectuais_fase` | `rede_id, fase_projeto` |
| Migration (`c0ffee0001ab`) | `producoes_intelectuais` | `INDEX` | `idx_prod_intelectuais_categoria` | `rede_id, categoria` |
| Migration (`c0ffee0001ab`) | `comites` | `INDEX` | `idx_comites_rede` | `rede_id` |
| Migration (`c0ffee0001ab`) | `membros_comite` | `INDEX` | `idx_membros_comite_comite` | `comite_id` |
| Migration (`c0ffee0001ab`) | `membros_comite` | `INDEX` | `idx_membros_comite_ies` | `instituicao_id` |
| Migration (`c0ffee0001ab`) | `plano_governanca` | `INDEX` | `idx_plano_governanca_rede` | `rede_id` |
| Migration (`c0ffee0001ab`) | `marcos_governanca` | `INDEX` | `idx_marcos_governanca_rede` | `rede_id` |
| Migration (`c0ffee0001ab`) | `marcos_governanca` | `INDEX` | `idx_marcos_governanca_tipo` | `rede_id, tipo_marco` |
| Migration (`c0ffee0001ab`) | `acoes_comunicacao` | `INDEX` | `idx_acoes_comunicacao_rede` | `rede_id` |
| Migration (`c0ffee0001ab`) | `acoes_comunicacao` | `INDEX` | `idx_acoes_comunicacao_data` | `rede_id, data_publicacao DESC` |
| Migration (`c0ffee0001ab`) | `relatorios_prestacao_contas` | `INDEX` | `idx_relatorios_rede_tipo` | `rede_id, tipo_relatorio` |
| Migration (`c0ffee0001ab`) | `relatorios_prestacao_contas` | `INDEX` | `idx_relatorios_rede_ano` | `rede_id, ano_referencia` |
| Migration (`c0ffee0001ab`) | `arquivos` | `INDEX` | `idx_arquivos_data_upload` | `data_upload` |
| Migration (`c0ffee0001ab`) | `governanca_ies` | `INDEX` | `idx_governanca_ies_rede` | `rede_id, ies` |
| Migration (`c0ffee0001ab`) | `plano_acao_pei` | `INDEX` | `idx_plano_acao_pei_rede` | `rede_id, ies` |
| Migration (`c0ffee0001ab`) | `dimensao_indicador` | `INDEX` | `idx_dimensao_indicador_rede` | `rede_id, dim` |
| Migration (`c0ffee0001ab`) | `dimensao_baseline` | `INDEX` | `idx_dimensao_baseline_rede` | `rede_id, ies` |
| Migration (`c0ffee0001ab`) | `orcamento` | `INDEX` | `idx_orcamento_rede` | `rede_id` |
| Migration (`d4e5f6a7b8c9`) | `bancas_internacionais` | `INDEX` | `idx_bancas_internacionais_rede` | `rede_id, data_defesa` |
| Migration (`e5f6a7b8c9d0`) | `contrapartidas` | `INDEX` | `idx_contrapartidas_rede` | `rede_id` |
| Migration (`e5f6a7b8c9d0`) | `contrapartidas` | `INDEX` | `idx_contrapartidas_ies` | `rede_id, ies` |
| Migration (`e5f6a7b8c9d0`) | `faps` | `INDEX` | `idx_faps_rede` | `rede_id` |
| Migration (`e5f6a7b8c9d0`) | `faps` | `INDEX` | `idx_faps_ies` | `rede_id, ies_beneficiaria` |
| Migration (`f6a7b8c9d0e1`) | `riscos` | `INDEX` | `idx_riscos_rede` | `rede_id` |
| Migration (`f6a7b8c9d0e1`) | `reunioes` | `INDEX` | `idx_reunioes_rede` | `rede_id` |
| Migration (`f6a7b8c9d0e1`) | `termos` | `INDEX` | `idx_termos_rede` | `rede_id` |
| Migration (`f6a7b8c9d0e1`) | `despesas` | `INDEX` | `idx_despesas_rede` | `rede_id` |
| Migration (`f6a7b8c9d0e1`) | `repasses` | `INDEX` | `idx_repasses_rede` | `rede_id` |
| Migration (`f6a7b8c9d0e1`) | `comunicacao_ppgs` | `INDEX` | `idx_comunicacao_ppgs_rede` | `rede_id` |
| Migration (`f6a7b8c9d0e1`) | `acolhimento_iah` | `INDEX` | `idx_acolhimento_iah_rede` | `rede_id` |
| Migration (`f6a7b8c9d0e1`) | `propriedade_intelectual` | `INDEX` | `idx_pi_rede` | `rede_id` |
| Migration (`f6a7b8c9d0e1`) | `documentos` | `INDEX` | `idx_documentos_rede` | `rede_id` |
| Migration (`f6a7b8c9d0e1`) | `editais_internos` | `INDEX` | `idx_editais_internos_rede` | `rede_id` |
| Migration (`f6a7b8c9d0e1`) | `bolsas_cotas` | `INDEX` | `idx_bolsas_cotas_rede` | `rede_id` |
| Migration (`f6a7b8c9d0e1`) | `beneficiarios` | `INDEX` | `idx_beneficiarios_rede` | `rede_id` |
| Migration (`f6a7b8c9d0e1`) | `diagnostico_swot` | `INDEX` | `idx_diagnostico_swot_rede` | `rede_id` |
| Migration (`b3c4d5e6f7a8`) | `compartilhamento_infraestrutura` | `INDEX` | `idx_compartilhamento_rede_cedente` | `rede_id, ies_cedente_id` |
| Migration (`b3c4d5e6f7a8`) | `compartilhamento_infraestrutura` | `INDEX` | `idx_compartilhamento_rede_benef` | `rede_id, ies_beneficiaria_id` |
| Migration (`b3c4d5e6f7a8`) | `redes_internacionais` | `INDEX` | `idx_redes_internacionais_rede_ies` | `rede_id, instituicao_id` |
| Migration (`c4d5e6f7a8b9`) | `visibilidade_internacional` | `INDEX` | `idx_visibilidade_int_rede_ies` | `rede_id, instituicao_id` |
| Migration (`c4d5e6f7a8b9`) | `visibilidade_internacional` | `INDEX` | `idx_visibilidade_int_tipo` | `rede_id, tipo_registro` |
| Migration (`8c9d0e1f2a3b`) | `beneficiarios` | `INDEX` | `idx_beneficiarios_cpf_hash` | `rede_id, cpf_hash` |
| Migration (`9d0e1f2a3b4c`) | `despesas` | `INDEX` | `idx_despesas_repasse` | `repasse_id` |
| Migration (`b7c8d9e0f1a2`) | `acordos_cooperacao` | `INDEX` | `idx_axis_acordos_cooperacao_ano` | `rede_id, ano` |
| Migration (`b7c8d9e0f1a2`) | `beneficiarios` | `INDEX` | `idx_axis_beneficiarios_tema_id` | `rede_id, tema_id` |
| Migration (`b7c8d9e0f1a2`) | `beneficiarios` | `INDEX` | `idx_axis_beneficiarios_ano` | `rede_id, ano` |
| Migration (`2a07b8c9d0e1`) | `membros_rede` | `INDEX` | `ix_membros_rede_rede_id` | `["rede_id"]` |
| Migration (`2a07b8c9d0e1`) | `membros_rede` | `INDEX` | `ix_membros_rede_email` | `["email"]` |
| Migration (`2a07b8c9d0e1`) | `membros_rede` | `UNIQUE_INDEX` | `uq_membros_rede_rede_email` | `["rede_id", "email"]` |
| Migration (`2a07b8c9d0e1`) | `notificacoes` | `INDEX` | `ix_notificacoes_rede_destinatario` | `["rede_id", "destinatario", "criado_em"]` |
| Migration (`2a07b8c9d0e1`) | `pedidos` | `INDEX` | `ix_pedidos_rede_id` | `["rede_id"]` |
| Migration (`2a07b8c9d0e1`) | `pedidos` | `INDEX` | `ix_pedidos_rede_status` | `["rede_id", "status"]` |
| Migration (`2b18c9d0e1f2`) | `orcamento_envelopes` | `INDEX` | `ix_orcamento_envelopes_rede_id` | `["rede_id"]` |
| Migration (`2b18c9d0e1f2`) | `orcamento_envelope_linhas` | `INDEX` | `ix_orcamento_envelope_linhas_envelope_id` | `["envelope_id"]` |
| Migration (`2b18c9d0e1f2`) | `repasses` | `UNIQUE_INDEX` | `uq_repasses_rede_chave` | `["rede_id", "chave"]` |
| Migration (`2c29d0e1f2a3`) | `chamados` | `INDEX` | `ix_chamados_situacao` | `["situacao"]` |
| Migration (`31b7e6d7e8f9`) | `prestacao_contas_gestor` | `INDEX` | `ix_prestacao_contas_gestor_rede_id` | `rede_id` |
| Migration (`32c8f7e8f9a0`) | `repasse_parcelas` | `INDEX` | `ix_repasse_parcelas_repasse_id` | `repasse_id` |
| Migration (`32c8f7e8f9a0`) | `plano_trabalho_anual` | `INDEX` | `ix_plano_trabalho_anual_rede_exercicio` | `rede_id, exercicio` |
| Migration (`33d9a8f9a0b1`) | `bolsa_periodos` | `INDEX` | `ix_bolsa_periodos_bolsa_id` | `bolsa_id` |
| Migration (`34e0b9a0b1c2`) | `solicitacoes_capes` | `INDEX` | `ix_solicitacoes_capes_rede_id` | `rede_id` |
| Migration (`34e0b9a0b1c2`) | `documentos` | `INDEX` | `ix_documentos_bolsa_id` | `bolsa_id` |
| Migration (`34e0b9a0b1c2`) | `bolsa_anexos` | `INDEX` | `ix_bolsa_anexos_bolsa_id` | `bolsa_id` |
| Migration (`34e0b9a0b1c2`) | `bolsa_anexos` | `INDEX` | `ix_bolsa_anexos_missao_id` | `missao_id` |
| Migration (`36a2d1b2c3e4`) | `auditoria_mutacao` | `INDEX` | `ix_auditoria_mutacao_tabela_registro` | `tabela, registro_id` |
| Migration (`36a2d1b2c3e4`) | `auditoria_acesso_dados` | `INDEX` | `ix_auditoria_acesso_tabela_registro` | `tabela, registro_id` |
| Migration (`36a2d1b2c3e4`) | `arquivos` | `INDEX` | `ix_arquivos_rede_id` | `rede_id` |
| Migration (`38c4f3d4e5a6`) | `reuniao_participantes` | `INDEX` | `ix_reuniao_participantes_reuniao_id` | `reuniao_id` |

### 1.2.3 Colunas de Referência sem `ForeignKey` (`INTEGRIDADE_REFERENCIAL_AUSENTE`) — 147 colunas
| Modelo ORM | Tabela | Coluna | Tipo | Nullable | Status |
|---|---|---|---|---|---|
| `MembroRede` | `membros_rede` | `rede_id` | `String(64)` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `MembroRede` | `membros_rede` | `ies_origem` | `String(64)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `MembroRede` | `membros_rede` | `tema_id` | `String(255)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `MembroRede` | `membros_rede` | `projeto_id` | `String(255)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Notificacao` | `notificacoes` | `rede_id` | `String(64)` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Pedido` | `pedidos` | `rede_id` | `String(64)` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Pedido` | `pedidos` | `ies` | `String(64)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Pedido` | `pedidos` | `tema_id` | `String(255)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Pedido` | `pedidos` | `projeto_id` | `String(255)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Pedido` | `pedidos` | `item_id` | `String(128)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Pedido` | `pedidos` | `beneficiario_id` | `String(128)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `AuditoriaMutacao` | `auditoria_mutacao` | `rede_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `AuditoriaMutacao` | `auditoria_mutacao` | `registro_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `AuditoriaMutacao` | `auditoria_mutacao` | `usuario_id` | `UUID(as_uuid=True)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `AuditoriaAcessoDados` | `auditoria_acesso_dados` | `registro_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `AuditoriaAcessoDados` | `auditoria_acesso_dados` | `rede_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `EventoIaH` | `eventos_iah` | `instituicao_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `EventoIaH` | `eventos_iah` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `PresencaEstrangeiro` | `presencas_estrangeiros` | `instituicao_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `PresencaEstrangeiro` | `presencas_estrangeiros` | `ppg_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `PresencaEstrangeiro` | `presencas_estrangeiros` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `ProjetoCooperacaoAcademica` | `projetos_cooperacao_academica` | `instituicao_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `ProjetoCooperacaoAcademica` | `projetos_cooperacao_academica` | `ppg_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `ProjetoCooperacaoAcademica` | `projetos_cooperacao_academica` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `AcordoCooperacao` | `acordos_cooperacao` | `instituicao_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `AcordoCooperacao` | `acordos_cooperacao` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `AcordoCooperacao` | `acordos_cooperacao` | `ppg_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `AcordoCooperacao` | `acordos_cooperacao` | `fonte_externa_id` | `String(120)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `AcordoCooperacao` | `acordos_cooperacao` | `ror_id` | `String(64)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `CotutelaDuplaTitulacao` | `cotutelas_dupla_titulacao` | `ppg_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `CotutelaDuplaTitulacao` | `cotutelas_dupla_titulacao` | `instituicao_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `CotutelaDuplaTitulacao` | `cotutelas_dupla_titulacao` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `BancaInternacional` | `bancas_internacionais` | `ppg_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `BancaInternacional` | `bancas_internacionais` | `instituicao_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `BancaInternacional` | `bancas_internacionais` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `RedeInternacional` | `redes_internacionais` | `instituicao_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `RedeInternacional` | `redes_internacionais` | `ppg_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `RedeInternacional` | `redes_internacionais` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `VisibilidadeInternacional` | `visibilidade_internacional` | `instituicao_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `VisibilidadeInternacional` | `visibilidade_internacional` | `ppg_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `VisibilidadeInternacional` | `visibilidade_internacional` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `DisciplinaIoc` | `disciplinas_ioc` | `instituicao_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `DisciplinaIoc` | `disciplinas_ioc` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `DisciplinaIoc` | `disciplinas_ioc` | `ppg_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `IniciativaIoc` | `iniciativas_ioc` | `instituicao_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `IniciativaIoc` | `iniciativas_ioc` | `ppg_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `IniciativaIoc` | `iniciativas_ioc` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `PlanoAcaoPei` | `plano_acao_pei` | `ies` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `GovernancaIes` | `governanca_ies` | `ies` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `MembroComite` | `membros_comite` | `rede_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `MembroComite` | `membros_comite` | `instituicao_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `MembroComite` | `membros_comite` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `MembroComite` | `membros_comite` | `ppg_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `MarcoGovernanca` | `marcos_governanca` | `ies` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `MarcoGovernanca` | `marcos_governanca` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `AcaoComunicacao` | `acoes_comunicacao` | `instituicao_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `AcaoComunicacao` | `acoes_comunicacao` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `CompartilhamentoInfraestrutura` | `compartilhamento_infraestrutura` | `ies_cedente_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `CompartilhamentoInfraestrutura` | `compartilhamento_infraestrutura` | `ies_beneficiaria_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `CompartilhamentoInfraestrutura` | `compartilhamento_infraestrutura` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `ParceiroNaoAcademico` | `parceiros_nao_academicos` | `instituicao_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `ParceiroNaoAcademico` | `parceiros_nao_academicos` | `tema_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `ParceiroNaoAcademico` | `parceiros_nao_academicos` | `ror_id` | `String(64)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `ProducaoImpactoSociedade` | `producoes_impacto_sociedade` | `instituicao_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `ProducaoImpactoSociedade` | `producoes_impacto_sociedade` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `DimensaoIndicador` | `dimensao_indicador` | `ies` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `DimensaoIndicador` | `dimensao_indicador` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `DimensaoBaselineItem` | `dimensao_baseline_item` | `ies` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `DimensaoBaseline` | `dimensao_baseline` | `ies` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `DiagnosticoMobilidade` | `diagnostico_mobilidade` | `instituicao_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `DiagnosticoMobilidade` | `diagnostico_mobilidade` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `BolsaMobilidade` | `bolsas_mobilidade` | `instituicao_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `BolsaMobilidade` | `bolsas_mobilidade` | `ppg_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `BolsaMobilidade` | `bolsas_mobilidade` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `BolsaMobilidade` | `bolsas_mobilidade` | `projeto_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `MissaoTrabalho` | `missoes_trabalho` | `instituicao_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `MissaoTrabalho` | `missoes_trabalho` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `MissaoTrabalho` | `missoes_trabalho` | `projeto_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `RiscoInstitucional` | `riscos` | `instituicao_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `RiscoInstitucional` | `riscos` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `ReuniaoRede` | `reunioes` | `ies` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `ReuniaoRede` | `reunioes` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `ReuniaoParticipante` | `reuniao_participantes` | `instituicao_id` | `String(64)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `TermoOutorga` | `termos` | `ies` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `TermoOutorga` | `termos` | `parte_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `TermoOutorga` | `termos` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `TermoOutorga` | `termos` | `projeto_id` | `String(128)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `PlanoTrabalhoAnual` | `plano_trabalho_anual` | `rede_id` | `String(64)` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `PlanoTrabalhoAnual` | `plano_trabalho_anual` | `referencia_id` | `String(128)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `DespesaRede` | `despesas` | `ies` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `DespesaRede` | `despesas` | `pedido_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `DespesaRede` | `despesas` | `instituicao_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `DespesaRede` | `despesas` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `DespesaRede` | `despesas` | `beneficiario_id` | `String(128)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `RepasseRecurso` | `repasses` | `ies` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `RepasseRecurso` | `repasses` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `RepasseRecurso` | `repasses` | `projeto_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `ComunicacaoPpg` | `comunicacao_ppgs` | `ies` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `ComunicacaoPpg` | `comunicacao_ppgs` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `AcolhimentoIah` | `acolhimento_iah` | `ies` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `AcolhimentoIah` | `acolhimento_iah` | `instituicao_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `AcolhimentoIah` | `acolhimento_iah` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `PropriedadeIntelectual` | `propriedade_intelectual` | `ies` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `PropriedadeIntelectual` | `propriedade_intelectual` | `projeto_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `PropriedadeIntelectual` | `propriedade_intelectual` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `DocumentoRede` | `documentos` | `ies` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `DocumentoRede` | `documentos` | `vinculo_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `DocumentoRede` | `documentos` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `EditalInterno` | `editais_internos` | `ies_emissora` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `EditalInterno` | `editais_internos` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `BolsaCota` | `bolsas_cotas` | `ies` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `BolsaCota` | `bolsas_cotas` | `projeto_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `BolsaCota` | `bolsas_cotas` | `alocacao_projeto_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `BeneficiarioRede` | `beneficiarios` | `ies` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `BeneficiarioRede` | `beneficiarios` | `orcid_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `BeneficiarioRede` | `beneficiarios` | `lattes_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `BeneficiarioRede` | `beneficiarios` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Orcamento` | `orcamento` | `instituicao_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Orcamento` | `orcamento` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Orcamento` | `orcamento` | `ies` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Contrapartida` | `contrapartidas` | `ies` | `String(64)` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Contrapartida` | `contrapartidas` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Fap` | `faps` | `ies_beneficiaria` | `String(64)` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Fap` | `faps` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Devolucao` | `devolucoes` | `ies` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Devolucao` | `devolucoes` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `OrcamentoEnvelope` | `orcamento_envelopes` | `rede_id` | `String(64)` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `SolicitacaoComiteGestor` | `solicitacoes_comite_gestor` | `rede_id` | `String(64)` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `SolicitacaoComiteGestor` | `solicitacoes_comite_gestor` | `ies` | `String(64)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Chamado` | `chamados` | `rede_id` | `String(64)` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Chamado` | `chamados` | `rede` | `String(64)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `FilaReceitasDominio` | `fila_receitas_dominio` | `rede_id` | `String(64)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `FilaReceitaPpg` | `fila_receita_ppg` | `rede_id` | `String(64)` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `FilaReceitaPpg` | `fila_receita_ppg` | `ppg_id` | `String(255)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `FilaReceitaPpg` | `fila_receita_ppg` | `ies` | `String(64)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `ComparativoProducaoBases` | `comparativo_producao_bases` | `openalex_id` | `String(64)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `ProducaoIntelectual` | `producoes_intelectuais` | `instituicao_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `ProducaoIntelectual` | `producoes_intelectuais` | `tema_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `ProducaoIntelectual` | `producoes_intelectuais` | `ppg_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `DiagnosticoIes` | `diagnostico_ies` | `openalex_id` | `String(32)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `DiagnosticoIes` | `diagnostico_ies` | `ror_id` | `String(255)` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Projeto` | `projeto` | `tema_id` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `PlanoAcao` | `plano_acao` | `ies` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `TemaPpg` | `tema_ppg` | `ies` | `String` | `False` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `RelatorioPrestacaoContas` | `relatorios_prestacao_contas` | `ies` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `RelatorioPrestacaoContas` | `relatorios_prestacao_contas` | `tema_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |
| `Usuario` | `usuarios` | `google_id` | `String` | `True` | `INTEGRIDADE_REFERENCIAL_AUSENTE` |

## 1.3 Cobertura de Domínios Controlados (153 colunas)
- **Colunas de domínio controlado inventariadas:** 153
- **Colunas com proteção `[DB]`/`[ORM]`/`[SCHEMA]`/`[FRONTEND]`:** 124
- **Colunas classificadas como `[SEM_PROTEÇÃO]`:** 29

| Tabela | Modelo | Coluna | Tags de Proteção | DB Checks | ORM Checks | Schema Enum/Literal | Campos Frontend |
|---|---|---|---|---|---|---|---:|
| `membros_rede` | `MembroRede` | `papel` | `[DB] [FRONTEND]` | `ck_membros_rede_papel` | `—` | `—` | 1 |
| `membros_rede` | `MembroRede` | `ies_origem` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `membros_rede` | `MembroRede` | `motivo_saida` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `membros_rede` | `MembroRede` | `status` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `notificacoes` | `Notificacao` | `tipo` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `TermoPayload` | 7 |
| `pedidos` | `Pedido` | `status` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `pedidos` | `Pedido` | `rubrica` | `[FRONTEND]` | `—` | `—` | `—` | 2 |
| `pedidos` | `Pedido` | `nivel` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `BancaInternacionalBase, BancaInternacionalCreate, BancaInternacionalResponse, BancaInternacionalUpdate` | 2 |
| `pedidos` | `Pedido` | `beneficiario_vinculo` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `auditoria_mutacao` | `AuditoriaMutacao` | `motivo` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `eventos_iah` | `EventoIaH` | `tipo_evento` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `presencas_estrangeiros` | `PresencaEstrangeiro` | `categoria` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ProducaoIntelectualBase, ProducaoIntelectualCreate, ProducaoIntelectualResponse, ProducaoIntelectualUpdate` | 3 |
| `presencas_estrangeiros` | `PresencaEstrangeiro` | `pais_origem` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `presencas_estrangeiros` | `PresencaEstrangeiro` | `tipo_vinculo` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `projetos_cooperacao_academica` | `ProjetoCooperacaoAcademica` | `regiao_geografica` | `[DB] [SCHEMA]` | `ck_projetos_coop_regiao` | `—` | `AcordoCooperacaoBase, AcordoCooperacaoCreate, AcordoCooperacaoResponse, AcordoCooperacaoUpdate` | 0 |
| `projetos_cooperacao_academica` | `ProjetoCooperacaoAcademica` | `status` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `acordos_cooperacao` | `AcordoCooperacao` | `regiao_geografica` | `[SCHEMA]` | `—` | `—` | `AcordoCooperacaoBase, AcordoCooperacaoCreate, AcordoCooperacaoResponse, AcordoCooperacaoUpdate` | 0 |
| `acordos_cooperacao` | `AcordoCooperacao` | `tipo_parceria` | `[SCHEMA]` | `—` | `—` | `AcordoCooperacaoBase, AcordoCooperacaoCreate, AcordoCooperacaoResponse, AcordoCooperacaoUpdate` | 0 |
| `acordos_cooperacao` | `AcordoCooperacao` | `nivel_abrangencia` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `acordos_cooperacao` | `AcordoCooperacao` | `status` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `acordos_cooperacao` | `AcordoCooperacao` | `instrumento` | `[DB]` | `ck_acordos_cooperacao_instrumento` | `—` | `—` | 0 |
| `acordos_cooperacao` | `AcordoCooperacao` | `origem` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `cotutelas_dupla_titulacao` | `CotutelaDuplaTitulacao` | `tipo_titulacao` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `AcordoCooperacaoCreate, AcordoCooperacaoUpdate, CotutelaDuplaTitulacaoUpdate` | 1 |
| `bancas_internacionais` | `BancaInternacional` | `nivel` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `BancaInternacionalBase, BancaInternacionalCreate, BancaInternacionalResponse, BancaInternacionalUpdate` | 2 |
| `bancas_internacionais` | `BancaInternacional` | `regiao_geografica` | `[DB] [SCHEMA]` | `ck_bancas_regiao` | `—` | `AcordoCooperacaoBase, AcordoCooperacaoCreate, AcordoCooperacaoResponse, AcordoCooperacaoUpdate` | 0 |
| `bancas_internacionais` | `BancaInternacional` | `tipo_participacao` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `redes_internacionais` | `RedeInternacional` | `regiao_geografica` | `[SCHEMA]` | `—` | `—` | `AcordoCooperacaoBase, AcordoCooperacaoCreate, AcordoCooperacaoResponse, AcordoCooperacaoUpdate` | 0 |
| `redes_internacionais` | `RedeInternacional` | `papel_ies` | `[DB]` | `ck_redes_int_papel_ies` | `—` | `—` | 0 |
| `redes_internacionais` | `RedeInternacional` | `status` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `visibilidade_internacional` | `VisibilidadeInternacional` | `tipo_registro` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `visibilidade_internacional` | `VisibilidadeInternacional` | `regiao_geografica` | `[SCHEMA]` | `—` | `—` | `AcordoCooperacaoBase, AcordoCooperacaoCreate, AcordoCooperacaoResponse, AcordoCooperacaoUpdate` | 0 |
| `visibilidade_internacional` | `VisibilidadeInternacional` | `papel_participacao` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `visibilidade_internacional` | `VisibilidadeInternacional` | `categoria_participante` | `[DB]` | `ck_visibilidade_cat_part` | `—` | `—` | 0 |
| `iniciativas_ioc` | `IniciativaIoc` | `tipo` | `[DB] [SCHEMA] [FRONTEND]` | `ck_iniciativas_ioc_tipo` | `—` | `TermoPayload` | 7 |
| `plano_acao_pei` | `PlanoAcaoPei` | `papel` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `plano_acao_pei` | `PlanoAcaoPei` | `status` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `comites` | `ComiteRede` | `tipo_comite` | `[SCHEMA]` | `—` | `—` | `ComiteBase, ComiteCreate, ComiteResponse, MembroComiteBase, MembroComiteCreate` | 0 |
| `membros_comite` | `MembroComite` | `papel_comite` | `[DB] [SCHEMA]` | `ck_membros_comite_papel` | `—` | `MembroComiteBase, MembroComiteCreate, MembroComiteResponse` | 0 |
| `membros_comite` | `MembroComite` | `status` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `membros_comite` | `MembroComite` | `motivo_saida` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `marcos_governanca` | `MarcoGovernanca` | `tipo_marco` | `[DB] [SCHEMA] [FRONTEND]` | `ck_marcos_governanca_tipo` | `—` | `MarcoGovernancaBase, MarcoGovernancaCreate, MarcoGovernancaResponse, MarcoGovernancaUpdate` | 1 |
| `marcos_governanca` | `MarcoGovernanca` | `status_entrega` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `MarcoGovernancaBase, MarcoGovernancaCreate, MarcoGovernancaResponse, MarcoGovernancaUpdate` | 1 |
| `acoes_comunicacao` | `AcaoComunicacao` | `tipo_midia` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `AcaoComunicacaoBase, AcaoComunicacaoCreate, AcaoComunicacaoResponse, AcaoComunicacaoUpdate` | 1 |
| `acoes_comunicacao` | `AcaoComunicacao` | `canal` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `acoes_comunicacao` | `AcaoComunicacao` | `link_status` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `compartilhamento_infraestrutura` | `CompartilhamentoInfraestrutura` | `tipo_infraestrutura` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `solicitacoes_capes` | `SolicitacaoCapes` | `tipo` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `TermoPayload` | 7 |
| `solicitacoes_capes` | `SolicitacaoCapes` | `status` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `parceiros_nao_academicos` | `ParceiroNaoAcademico` | `tipo_entidade` | `[DB] [SCHEMA] [FRONTEND]` | `ck_parceiros_tipo` | `—` | `ParceiroNaoAcademicoBase, ParceiroNaoAcademicoCreate, ParceiroNaoAcademicoResponse, ParceiroNaoAcademicoUpdate` | 1 |
| `parceiros_nao_academicos` | `ParceiroNaoAcademico` | `status` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `parceiros_nao_academicos` | `ParceiroNaoAcademico` | `instrumento_formalizacao` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `producoes_impacto_sociedade` | `ProducaoImpactoSociedade` | `tipo_producao` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `dimensao_indicador` | `DimensaoIndicador` | `tipo` | `[DB] [SCHEMA] [FRONTEND]` | `ck_dimensao_indicador_tipo` | `—` | `TermoPayload` | 7 |
| `dimensao_indicador` | `DimensaoIndicador` | `fase_projeto` | `[DB] [SCHEMA] [FRONTEND]` | `ck_dimensao_indicador_fase` | `—` | `ProducaoIntelectualBase, ProducaoIntelectualCreate, ProducaoIntelectualResponse, ProducaoIntelectualUpdate` | 2 |
| `dimensao_indicador` | `DimensaoIndicador` | `situacao_atual_qualitativa` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `diagnostico_mobilidade` | `DiagnosticoMobilidade` | `tipo_fluxo` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `EditalInternoPayload` | 4 |
| `diagnostico_mobilidade` | `DiagnosticoMobilidade` | `modalidade` | `[FRONTEND]` | `—` | `—` | `—` | 2 |
| `diagnostico_mobilidade` | `DiagnosticoMobilidade` | `categoria_beneficiario` | `[DB] [FRONTEND]` | `ck_diag_mob_categoria` | `—` | `—` | 2 |
| `bolsas_mobilidade` | `BolsaMobilidade` | `modalidade` | `[DB] [FRONTEND]` | `ck_bolsas_duracao_modalidade, ck_bolsas_duracao_obrigatoria, ck_bolsas_fracionamento_pvb, ck_bolsas_modalidade, ck_bolsas_modalidade_fluxo` | `—` | `—` | 2 |
| `bolsas_mobilidade` | `BolsaMobilidade` | `tipo_fluxo` | `[DB] [SCHEMA] [FRONTEND]` | `ck_bolsas_modalidade_fluxo` | `—` | `EditalInternoPayload` | 4 |
| `bolsas_mobilidade` | `BolsaMobilidade` | `pais_origem` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `bolsas_mobilidade` | `BolsaMobilidade` | `categoria_beneficiario` | `[DB] [FRONTEND]` | `ck_bolsas_categoria` | `—` | `—` | 2 |
| `bolsas_mobilidade` | `BolsaMobilidade` | `status` | `[DB] [SCHEMA] [FRONTEND]` | `ck_bolsas_duracao_obrigatoria, ck_bolsas_status` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `bolsas_mobilidade` | `BolsaMobilidade` | `janela` | `[DB]` | `ck_bolsas_janela` | `—` | `—` | 0 |
| `bolsas_mobilidade` | `BolsaMobilidade` | `situacao_selecao` | `[DB]` | `ck_bolsas_situacao_selecao` | `—` | `—` | 0 |
| `bolsas_mobilidade` | `BolsaMobilidade` | `origem_registro` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `BolsaMobilidadeBase, BolsaMobilidadeCreate, BolsaMobilidadeResponse, BolsaMobilidadeUpdate, MissaoTrabalhoBase, MissaoTrabalhoCreate, MissaoTrabalhoResponse, MissaoTrabalhoUpdate` | 2 |
| `bolsas_mobilidade` | `BolsaMobilidade` | `bolsa_origem_id` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `bolsas_mobilidade` | `BolsaMobilidade` | `motivo_suspensao` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `bolsas_mobilidade` | `BolsaMobilidade` | `situacao_retorno` | `[DB] [FRONTEND]` | `ck_bolsas_situacao_retorno` | `—` | `—` | 1 |
| `missoes_trabalho` | `MissaoTrabalho` | `categoria_membro` | `[DB] [FRONTEND]` | `ck_missoes_categoria_membro` | `—` | `—` | 1 |
| `missoes_trabalho` | `MissaoTrabalho` | `tipo_missao` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `missoes_trabalho` | `MissaoTrabalho` | `origem_registro` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `BolsaMobilidadeBase, BolsaMobilidadeCreate, BolsaMobilidadeResponse, BolsaMobilidadeUpdate, MissaoTrabalhoBase, MissaoTrabalhoCreate, MissaoTrabalhoResponse, MissaoTrabalhoUpdate` | 2 |
| `missoes_trabalho` | `MissaoTrabalho` | `tipo_fluxo` | `[DB] [SCHEMA] [FRONTEND]` | `ck_missoes_fluxo_in_grupo_b, ck_missoes_fluxo_pais, ck_missoes_tipo_fluxo` | `—` | `EditalInternoPayload` | 4 |
| `missoes_trabalho` | `MissaoTrabalho` | `pais_origem` | `[DB] [FRONTEND]` | `ck_missoes_fluxo_pais` | `—` | `—` | 1 |
| `catalogo_valor_beneficio` | `CatalogoValorBeneficio` | `modalidade` | `[FRONTEND]` | `—` | `—` | `—` | 2 |
| `catalogo_valor_beneficio` | `CatalogoValorBeneficio` | `regiao` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `DiagnosticoIesBase, DiagnosticoIesCreate, DiagnosticoIesResponse, DiagnosticoIesUpdate` | 1 |
| `catalogo_pais_moeda` | `CatalogoPaisMoeda` | `regiao` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `DiagnosticoIesBase, DiagnosticoIesCreate, DiagnosticoIesResponse, DiagnosticoIesUpdate` | 1 |
| `bolsa_anexos` | `BolsaAnexo` | `tipo_documento` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `riscos` | `RiscoInstitucional` | `categoria` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ProducaoIntelectualBase, ProducaoIntelectualCreate, ProducaoIntelectualResponse, ProducaoIntelectualUpdate` | 3 |
| `riscos` | `RiscoInstitucional` | `status` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `reuniao_participantes` | `ReuniaoParticipante` | `papel` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `termos` | `TermoOutorga` | `tipo` | `[DB] [SCHEMA] [FRONTEND]` | `ck_termos_adesao_dupla_assinatura, ck_termos_coerencia, ck_termos_tipo` | `—` | `TermoPayload` | 7 |
| `termos` | `TermoOutorga` | `parte_tipo` | `[DB] [SCHEMA] [FRONTEND]` | `ck_termos_coerencia` | `—` | `TermoPayload` | 1 |
| `termos` | `TermoOutorga` | `status` | `[DB] [SCHEMA] [FRONTEND]` | `ck_termos_adesao_dupla_assinatura` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `plano_trabalho_anual` | `PlanoTrabalhoAnual` | `nivel` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `BancaInternacionalBase, BancaInternacionalCreate, BancaInternacionalResponse, BancaInternacionalUpdate` | 2 |
| `despesas` | `DespesaRede` | `tipo_despesa` | `[DB] [FRONTEND]` | `ck_despesas_ausencia_parentesco_custeio, ck_despesas_subrubrica_custeio, ck_despesas_tipo, ck_despesas_valor_positivo` | `—` | `—` | 1 |
| `despesas` | `DespesaRede` | `rubrica` | `[DB] [FRONTEND]` | `ck_despesas_rubrica` | `—` | `—` | 2 |
| `despesas` | `DespesaRede` | `subrubrica_codigo` | `[DB] [FRONTEND]` | `ck_despesas_hospedagem_pj, ck_despesas_subrubrica_custeio` | `—` | `—` | 1 |
| `despesas` | `DespesaRede` | `meio_pagamento_auxpe` | `[DB] [FRONTEND]` | `ck_despesas_meio_pagamento, ck_despesas_saque_limite, ck_despesas_ted_limite` | `—` | `—` | 1 |
| `despesas` | `DespesaRede` | `favorecido_tipo_documento` | `[DB] [FRONTEND]` | `ck_despesas_hospedagem_pj` | `—` | `—` | 1 |
| `despesas` | `DespesaRede` | `status` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `despesas` | `DespesaRede` | `natureza_despesa` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `repasses` | `RepasseRecurso` | `situacao` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `repasses` | `RepasseRecurso` | `tipo_instrumento` | `[DB] [FRONTEND]` | `ck_repasses_instrumento` | `—` | `—` | 1 |
| `comunicacao_ppgs` | `ComunicacaoPpg` | `situacao_pagina` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `acolhimento_iah` | `AcolhimentoIah` | `tipo` | `[DB] [SCHEMA] [FRONTEND]` | `ck_acolhimento_tipo` | `—` | `TermoPayload` | 7 |
| `propriedade_intelectual` | `PropriedadeIntelectual` | `tipo` | `[DB] [SCHEMA] [FRONTEND]` | `ck_pi_tipo` | `—` | `TermoPayload` | 7 |
| `propriedade_intelectual` | `PropriedadeIntelectual` | `status` | `[DB] [SCHEMA] [FRONTEND]` | `ck_pi_status` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `documentos` | `DocumentoRede` | `vinculo_id` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `documentos` | `DocumentoRede` | `tipo` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `TermoPayload` | 7 |
| `documentos` | `DocumentoRede` | `etapa` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `documentos` | `DocumentoRede` | `status` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `editais_internos` | `EditalInterno` | `tipo_fluxo` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `EditalInternoPayload` | 4 |
| `bolsas_cotas` | `BolsaCota` | `modalidade` | `[DB] [FRONTEND]` | `ck_bolsas_cotas_modalidade` | `—` | `—` | 2 |
| `beneficiarios` | `BeneficiarioRede` | `vinculo` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `beneficiarios` | `BeneficiarioRede` | `genero` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `beneficiarios` | `BeneficiarioRede` | `raca_cor` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `beneficiarios` | `BeneficiarioRede` | `regime_vinculo` | `[FRONTEND]` | `—` | `—` | `—` | 2 |
| `beneficiarios` | `BeneficiarioRede` | `situacao_migratoria` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `beneficiarios` | `BeneficiarioRede` | `origem` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `beneficiarios` | `BeneficiarioRede` | `situacao_prestacao_contas` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `beneficiarios` | `BeneficiarioRede` | `tipo_conta_bancaria` | `[DB]` | `ck_beneficiarios_tipo_conta` | `—` | `—` | 0 |
| `beneficiarios` | `BeneficiarioRede` | `data_titulacao_doutorado` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `catalogo_subrubrica_auxpe` | `CatalogoSubrubricaAuxpe` | `categoria` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ProducaoIntelectualBase, ProducaoIntelectualCreate, ProducaoIntelectualResponse, ProducaoIntelectualUpdate` | 3 |
| `orcamento` | `Orcamento` | `papel` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `orcamento` | `Orcamento` | `instrumento_repasse` | `[DB] [FRONTEND]` | `ck_orcamento_instrumento` | `—` | `—` | 1 |
| `orcamento` | `Orcamento` | `natureza_despesa` | `[DB] [FRONTEND]` | `ck_orcamento_natureza` | `—` | `—` | 1 |
| `orcamento` | `Orcamento` | `nivel` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `BancaInternacionalBase, BancaInternacionalCreate, BancaInternacionalResponse, BancaInternacionalUpdate` | 2 |
| `orcamento` | `Orcamento` | `rubrica` | `[DB] [FRONTEND]` | `ck_orcamento_rubrica` | `—` | `—` | 2 |
| `orcamento` | `Orcamento` | `tipo_recurso_auxpe` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `contrapartidas` | `Contrapartida` | `status` | `[DB] [SCHEMA] [FRONTEND]` | `ck_contrapartidas_status` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `faps` | `Fap` | `status` | `[DB] [SCHEMA] [FRONTEND]` | `ck_faps_status` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `devolucoes` | `Devolucao` | `motivo` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `catalogo_contrapartida_obrigatoria` | `CatalogoContrapartidaObrigatoria` | `tipo` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `TermoPayload` | 7 |
| `orcamento_envelope_linhas` | `OrcamentoEnvelopeLinha` | `rubrica` | `[FRONTEND]` | `—` | `—` | `—` | 2 |
| `solicitacoes_comite_gestor` | `SolicitacaoComiteGestor` | `papel` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `solicitacoes_comite_gestor` | `SolicitacaoComiteGestor` | `status` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `chamados` | `Chamado` | `tipo` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `TermoPayload` | 7 |
| `chamados` | `Chamado` | `situacao` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `fila_receitas_dominio` | `FilaReceitasDominio` | `status` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `comparativo_producao_bases` | `ComparativoProducaoBases` | `papel` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `producoes_intelectuais` | `ProducaoIntelectual` | `fase_projeto` | `[DB] [SCHEMA] [FRONTEND]` | `ck_producoes_credito_capes_execucao` | `—` | `ProducaoIntelectualBase, ProducaoIntelectualCreate, ProducaoIntelectualResponse, ProducaoIntelectualUpdate` | 2 |
| `producoes_intelectuais` | `ProducaoIntelectual` | `categoria` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ProducaoIntelectualBase, ProducaoIntelectualCreate, ProducaoIntelectualResponse, ProducaoIntelectualUpdate` | 3 |
| `producoes_intelectuais` | `ProducaoIntelectual` | `tipo_manual` | `[DB] [SCHEMA] [FRONTEND]` | `ck_producoes_tipo_manual` | `—` | `ProducaoIntelectualBase, ProducaoIntelectualCreate, ProducaoIntelectualResponse, ProducaoIntelectualUpdate` | 1 |
| `diagnostico_ies` | `DiagnosticoIes` | `papel` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `diagnostico_ies` | `DiagnosticoIes` | `status` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `diagnostico_ies` | `DiagnosticoIes` | `cotutela_dupla_titulacao` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `diagnostico_ies` | `DiagnosticoIes` | `instrumento_repasse` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `diagnostico_ies` | `DiagnosticoIes` | `natureza_juridica` | `[DB] [FRONTEND]` | `ck_diagnostico_natureza` | `—` | `—` | 1 |
| `diagnostico_ies` | `DiagnosticoIes` | `regiao` | `[DB] [SCHEMA] [FRONTEND]` | `ck_diagnostico_ies_regiao` | `—` | `DiagnosticoIesBase, DiagnosticoIesCreate, DiagnosticoIesResponse, DiagnosticoIesUpdate` | 1 |
| `projeto` | `Projeto` | `status` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `projeto` | `Projeto` | `data_titulacao_doutorado` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `projeto` | `Projeto` | `regime_vinculo` | `[DB] [FRONTEND]` | `ck_projeto_regime_vinculo` | `—` | `—` | 2 |
| `projeto` | `Projeto` | `evento_impeditivo_tipo` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `tema` | `Tema` | `coordenador_regime_vinculo` | `[FRONTEND]` | `—` | `—` | `—` | 1 |
| `tema` | `Tema` | `coordenador_data_titulacao` | `[SEM_PROTEÇÃO]` | `—` | `—` | `—` | 0 |
| `plano_acao` | `PlanoAcao` | `tipo` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `TermoPayload` | 7 |
| `plano_acao` | `PlanoAcao` | `status` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |
| `tema_ppg` | `TemaPpg` | `modalidade` | `[FRONTEND]` | `—` | `—` | `—` | 2 |
| `tema_ppg` | `TemaPpg` | `situacao_ppg` | `[DB] [FRONTEND]` | `ck_tema_ppg_em_funcionamento, ck_tema_ppg_situacao` | `—` | `—` | 1 |
| `tema_ppg` | `TemaPpg` | `natureza_ppg` | `[DB] [FRONTEND]` | `ck_tema_ppg_natureza` | `—` | `—` | 1 |
| `relatorios_prestacao_contas` | `RelatorioPrestacaoContas` | `tipo_relatorio` | `[DB] [SCHEMA] [FRONTEND]` | `ck_relatorios_tipo` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate` | 1 |
| `relatorios_prestacao_contas` | `RelatorioPrestacaoContas` | `status` | `[SCHEMA] [FRONTEND]` | `—` | `—` | `ItemStatusRelatorio, RelatorioDetalheResponse, RelatorioPrestacaoContasCreate, RelatorioPrestacaoContasUpdate, SalvarRelatorioPayload, TermoPayload` | 13 |

## 1.4 Colunas JSONB (43 colunas)
Apenas dois schemas no projeto possuem `extra='allow'` (`PedidoPayload` e `ChamadoPayload` em `app/schemas/colecoes_onda0.py`), ambos respaldados por `dados_extras` + achatamento em `MODELOS_EXTRAS_ACHATADOS`.

| Modelo | Tabela | Coluna (`arquivo:linha`) | Nullable | Refs em Código | Chaves Lidas/Escritas ou Classificação |
|---|---|---|---|---:|---|
| `MembroRede` | `membros_rede` | `documento` (`app/models/acesso.py:79`) | `True` | 21 | arquivo, ativo, atualizado_em, cadastrado_em, comprovante_despesa, comprovante_despesa_id, descricao, documento_id, documento_prazo, email, formato, historico, nome, papel, sequencia, suspenso_em, suspenso_por |
| `MembroRede` | `membros_rede` | `historico` (`app/models/acesso.py:93`) | `False` | 31 | anexos_formalizacao, ativo, atualizado_em, atualizado_por, cadastrado_em, corrigido_em, criado_em, criado_por, decisao_continuidade, email, envios, fim, inicio, nome, papel, sub, suspenso_em, total_devolvido, vigencia |
| `Notificacao` | `notificacoes` | `meta` (`app/models/acesso.py:118`) | `True` | 29 | abaixo_80, atingido, atual, count, dim, email, justificativa, marco_ano_avaliacao, meta2, meta_2_ano, meta_final, nome, situacao_atual, sub, total_com_meta, valor |
| `Pedido` | `pedidos` | `prestacao` (`app/models/acesso.py:165`) | `True` | 0 | SCHEMA_JSONB_INDOCUMENTADO |
| `Pedido` | `pedidos` | `historico` (`app/models/acesso.py:166`) | `True` | 31 | anexos_formalizacao, ativo, atualizado_em, atualizado_por, cadastrado_em, corrigido_em, criado_em, criado_por, decisao_continuidade, email, envios, fim, inicio, nome, papel, sub, suspenso_em, total_devolvido, vigencia |
| `Pedido` | `pedidos` | `dados_extras` (`app/models/acesso.py:167`) | `True` | 16 | Payload extra='allow' achatado por MODELOS_EXTRAS_ACHATADOS (PedidoPayload/ChamadoPayload) ou resíduo relacional |
| `AuditoriaMutacao` | `auditoria_mutacao` | `estado_anterior` (`app/models/auditoria.py:29`) | `True` | 0 | SCHEMA_JSONB_INDOCUMENTADO |
| `AuditoriaMutacao` | `auditoria_mutacao` | `estado_novo` (`app/models/auditoria.py:30`) | `True` | 0 | SCHEMA_JSONB_INDOCUMENTADO |
| `PlanoAcaoPei` | `plano_acao_pei` | `alinhamento_pdi` (`app/models/governanca.py:39`) | `True` | 4 | Estrutura dinâmica sem chaves estáticas literais |
| `PlanoAcaoPei` | `plano_acao_pei` | `anuencia` (`app/models/governanca.py:40`) | `True` | 4 | Estrutura dinâmica sem chaves estáticas literais |
| `PlanoAcaoPei` | `plano_acao_pei` | `pdi_referencia` (`app/models/governanca.py:41`) | `True` | 4 | Estrutura dinâmica sem chaves estáticas literais |
| `PlanoAcaoPei` | `plano_acao_pei` | `eixos` (`app/models/governanca.py:46`) | `True` | 1 | Estrutura dinâmica sem chaves estáticas literais |
| `ReuniaoRede` | `reunioes` | `participantes` (`app/models/onda0_entidades.py:78`) | `True` | 2 | curriculo_internacional |
| `DespesaRede` | `despesas` | `dados_extras` (`app/models/onda0_entidades.py:302`) | `True` | 16 | Payload extra='allow' achatado por MODELOS_EXTRAS_ACHATADOS (PedidoPayload/ChamadoPayload) ou resíduo relacional |
| `RepasseRecurso` | `repasses` | `parcelas` (`app/models/onda0_entidades.py:349`) | `True` | 5 | anexos_formalizacao, atualizado_por, criado_por, cronograma_desembolso, email, historico, numero, prazo_prestacao_contas, situacao, sub |
| `RepasseRecurso` | `repasses` | `cronograma_desembolso` (`app/models/onda0_entidades.py:350`) | `True` | 5 | anexos_formalizacao, atualizado_por, criado_por, email, historico, parcelas, situacao, sub |
| `RepasseRecurso` | `repasses` | `anexos_formalizacao` (`app/models/onda0_entidades.py:356`) | `True` | 4 | atualizado_por, criado_por, cronograma_desembolso, email, historico, situacao, sub |
| `RepasseRecurso` | `repasses` | `historico` (`app/models/onda0_entidades.py:357`) | `True` | 31 | anexos_formalizacao, ativo, atualizado_em, atualizado_por, cadastrado_em, corrigido_em, criado_em, criado_por, decisao_continuidade, email, envios, fim, inicio, nome, papel, sub, suspenso_em, total_devolvido, vigencia |
| `ComunicacaoPpg` | `comunicacao_ppgs` | `idiomas` (`app/models/onda0_entidades.py:381`) | `True` | 11 | ano, curriculo_internacional, link, situacao_pagina, traducao_confianca, traducao_verificada_em, traduzido |
| `ComunicacaoPpg` | `comunicacao_ppgs` | `link_original_candidatos` (`app/models/onda0_entidades.py:402`) | `True` | 3 | score, url |
| `AcolhimentoIah` | `acolhimento_iah` | `dados_extras` (`app/models/onda0_entidades.py:449`) | `True` | 16 | Payload extra='allow' achatado por MODELOS_EXTRAS_ACHATADOS (PedidoPayload/ChamadoPayload) ou resíduo relacional |
| `DiagnosticoSwot` | `diagnostico_swot` | `historico` (`app/models/onda0_entidades.py:773`) | `True` | 31 | anexos_formalizacao, ativo, atualizado_em, atualizado_por, cadastrado_em, corrigido_em, criado_em, criado_por, decisao_continuidade, email, envios, fim, inicio, nome, papel, sub, suspenso_em, total_devolvido, vigencia |
| `Orcamento` | `orcamento` | `missao_parametros` (`app/models/orcamento.py:69`) | `True` | 4 | Estrutura dinâmica sem chaves estáticas literais |
| `Chamado` | `chamados` | `dados_extras` (`app/models/plataforma.py:64`) | `True` | 16 | Payload extra='allow' achatado por MODELOS_EXTRAS_ACHATADOS (PedidoPayload/ChamadoPayload) ou resíduo relacional |
| `ComparativoProducaoBases` | `comparativo_producao_bases` | `openalex_por_ano` (`app/models/plataforma.py:185`) | `True` | 0 | SCHEMA_JSONB_INDOCUMENTADO |
| `PainelConfig` | `painel_config` | `tecnico_capes` (`app/models/rede.py:38`) | `True` | 0 | SCHEMA_JSONB_INDOCUMENTADO |
| `DiagnosticoIes` | `diagnostico_ies` | `anuencia_proposta` (`app/models/rede.py:87`) | `True` | 0 | SCHEMA_JSONB_INDOCUMENTADO |
| `DiagnosticoIes` | `diagnostico_ies` | `apoio_fap` (`app/models/rede.py:88`) | `True` | 0 | SCHEMA_JSONB_INDOCUMENTADO |
| `DiagnosticoIes` | `diagnostico_ies` | `contrapartidas` (`app/models/rede.py:90`) | `True` | 0 | SCHEMA_JSONB_INDOCUMENTADO |
| `DiagnosticoIes` | `diagnostico_ies` | `cotutela_dupla_titulacao` (`app/models/rede.py:91`) | `True` | 0 | SCHEMA_JSONB_INDOCUMENTADO |
| `DiagnosticoIes` | `diagnostico_ies` | `curriculo_lingua_estrangeira` (`app/models/rede.py:92`) | `True` | 0 | SCHEMA_JSONB_INDOCUMENTADO |
| `DiagnosticoIes` | `diagnostico_ies` | `dirigente_maximo` (`app/models/rede.py:93`) | `True` | 0 | SCHEMA_JSONB_INDOCUMENTADO |
| `DiagnosticoIes` | `diagnostico_ies` | `instrumento_repasse` (`app/models/rede.py:95`) | `True` | 11 | Estrutura dinâmica sem chaves estáticas literais |
| `DiagnosticoIes` | `diagnostico_ies` | `integracao_sociedade_civil` (`app/models/rede.py:96`) | `True` | 0 | SCHEMA_JSONB_INDOCUMENTADO |
| `DiagnosticoIes` | `diagnostico_ies` | `outras_redes` (`app/models/rede.py:100`) | `True` | 0 | SCHEMA_JSONB_INDOCUMENTADO |
| `DiagnosticoIes` | `diagnostico_ies` | `pdi` (`app/models/rede.py:101`) | `True` | 0 | SCHEMA_JSONB_INDOCUMENTADO |
| `Tema` | `tema` | `coordenadores` (`app/models/rede.py:186`) | `True` | 2 | Estrutura dinâmica sem chaves estáticas literais |
| `Tema` | `tema` | `ppgs` (`app/models/rede.py:191`) | `True` | 4 | diagnostico, nome |
| `PlanoAcao` | `plano_acao` | `indicadores` (`app/models/rede.py:246`) | `True` | 9 | nome, titulo, valor |
| `PlanoAcao` | `plano_acao` | `alinhamento_ods` (`app/models/rede.py:250`) | `True` | 2 | Estrutura dinâmica sem chaves estáticas literais |
| `PlanoAcao` | `plano_acao` | `indicadores_metas` (`app/models/rede.py:265`) | `True` | 4 | nome, titulo |
| `RelatorioPrestacaoContas` | `relatorios_prestacao_contas` | `conteudo` (`app/models/relatorios.py:56`) | `False` | 18 | _entrega, prazo_resposta_parecer, status |
| `RelatorioPrestacaoContas` | `relatorios_prestacao_contas` | `pendencias` (`app/models/relatorios.py:72`) | `True` | 5 | data_parecer, decisao_continuidade, email, historico, nome, prazo_resposta_pendencia, sub |

## 1.5 Views SQL e DDL em Runtime (`main.py` vs Migrations)
- **`app/main.py` (`lifespan`):** **ZERO** comandos `CREATE OR REPLACE VIEW` em runtime no estado atual do código; toda a DDL de views legadas foi movida para `0a1b2c3d4e5f_onda0_arq002_lifespan_ddl.py` e posteriormente 9 views legadas de compatibilidade (`planos_acao`, `instituicoes_rede`, `projetos_cooperacao`, `bolsas`, `missoes`, `parcerias`, `cotutelas`, `setor_nao_academico`, `producao_cientifica`) foram removidas em `27d4e5f6a7b8_onda5_55_drop_views_legadas.py`, com posterior recriação apenas da view `bolsas` (`CREATE OR REPLACE VIEW bolsas AS SELECT * FROM bolsas_mobilidade`) em `8a62b3c4d5e6_bolsas_janela_situacao_e_meus_dados.py:45`.
- **Views SQL ativas ao final da cadeia de migrations (9):** `bolsas` (8a62b3c4d5e6_bolsas_janela_situacao_e_meus_dados.py), `vw_analitico_execucao_financeira_ies` (f7a8b9c0d1e2_onda4_views_analiticas_dashboards.py), `vw_analitico_temas_estrategicos` (f7a8b9c0d1e2_onda4_views_analiticas_dashboards.py), `vw_cobertura_beneficiarios_ies` (39d5f4e5f6b7_onda6_69_views_equidade_cartao_devolucoes.py), `vw_cota_producao_intelectual` (acf3a4b5c6d7_onda1_1e2_dim002_dim003_seg004_producoes.py), `vw_cumprimento_metas_ies` (39d5f4e5f6b7_onda6_69_views_equidade_cartao_devolucoes.py), `vw_cumprimento_metas_marco` (e0c7d8e9a0b1_onda1_1e6_met001_gc011_metas_marcos.py), `vw_equidade_ppg_ies` (39d5f4e5f6b7_onda6_69_views_equidade_cartao_devolucoes.py), `vw_uso_cartao_dia_mes` (39d5f4e5f6b7_onda6_69_views_equidade_cartao_devolucoes.py)
- **Outras views removidas na cadeia Alembic:** 9 views legadas em `27d4e5f6a7b8_onda5_55_drop_views_legadas.py` + `planos_acao` (26c3d4e5f6a7_onda5_53_drop_colunas_legadas.py), `view_membros_usuarios` (2a07b8c9d0e1_jsonb_legado_membros_notificacoes_pedidos.py), `vw_analitico_dimensoes_ies` (34e0b9a0b1c2_onda6_64_marcos_relatorios_indicadores.py), `vw_analitico_assimetrias_regionais` (34e0b9a0b1c2_onda6_64_marcos_relatorios_indicadores.py)
- **Referências a `colecoes_documentos`:** Tabela removida definitivamente em `2d3ae1f2a3b4_drop_colecoes_documentos.py`; **0 referências** em código de runtime (`routers/`, `services/`, `tasks/`, `models/`).

## 1.6 Divergência ORM × Banco Físico (Migrations Ativas)
- **Tabelas físicas criadas nas migrations sem modelo ORM (4):** `ppg_rede`, `prestacao_contas_gestor`, `redes`, `repasse_parcelas`
- **Modelos ORM cuja tabela física foi removida nas migrations (1):** `dimensao_baseline` (`DimensaoBaseline` em `app/models/indicadores.py:138`, tabela `dimensao_baseline` removida em `34e0b9a0b1c2_onda6_64_marcos_relatorios_indicadores.py`)
- **Tabelas históricas criadas e removidas na cadeia Alembic (3):** `producoes_destaque` (25b2c3d4e5f6_onda5_52_dim002_drop_producoes_destaque.py), `colecoes_documentos` (2d3ae1f2a3b4_drop_colecoes_documentos.py), `dimensao_baseline` (34e0b9a0b1c2_onda6_64_marcos_relatorios_indicadores.py)

## 1.7 Cadeia Cronológica Completa de Migrations Alembic (87 migrations)
- **Raiz:** `c0ffee0001ab` (`down_revision=None`) → **Head única:** `k2f3a4b5c6d7` (0 branches paralelas).

| # | Revision | Down Revision | Arquivo | Tabelas Criadas | Tabelas Removidas | Tabelas Alteradas | Views Criadas/Removidas |
|---:|---|---|---|---|---|---|---|
| 1 | `c0ffee0001ab` | `—` | `app/db/migrations/versions/c0ffee0001ab_initial_schema.py` | `acoes_comunicacao, acordos_cooperacao, arquivos, bolsas_mobilidade, colecoes_documentos, comites, cotutelas_dupla_titulacao, diagnostico_ies, diagnostico_mobilidade, dimensao_baseline, dimensao_indicador, disciplinas_ioc, eventos_iah, governanca_ies, iniciativas_ioc, marcos_governanca, membros_comite, missoes_trabalho, orcamento, painel_config, parceiros_nao_academicos, plano_acao, plano_acao_pei, plano_governanca, presencas_estrangeiros, producoes_destaque, producoes_impacto_sociedade, producoes_intelectuais, projeto, projetos_cooperacao_academica, redes, relatorios_prestacao_contas, tema, tema_ppg, usuarios` | `—` | `—` | `CREATE: view_membros_usuarios, instituicoes_rede, bolsas, missoes, parcerias, projetos_cooperacao, cotutelas, setor_nao_academico, producao_cientifica` |
| 2 | `a1b2c3d4e5f6` | `c0ffee0001ab` | `app/db/migrations/versions/a1b2c3d4e5f6_continentes_puros_brics_ortogonal.py` | `—` | `—` | `acordos_cooperacao, diagnostico_mobilidade` | `—` |
| 3 | `b2c3d4e5f6a7` | `a1b2c3d4e5f6` | `app/db/migrations/versions/b2c3d4e5f6a7_drop_pei_columns_governanca_ies.py` | `—` | `—` | `governanca_ies` | `—` |
| 4 | `c3d4e5f6a7b8` | `b2c3d4e5f6a7` | `app/db/migrations/versions/c3d4e5f6a7b8_add_finalidade_acordos_cooperacao.py` | `—` | `—` | `acordos_cooperacao` | `—` |
| 5 | `d4e5f6a7b8c9` | `c3d4e5f6a7b8` | `app/db/migrations/versions/d4e5f6a7b8c9_create_bancas_internacionais.py` | `bancas_internacionais` | `—` | `—` | `—` |
| 6 | `e5f6a7b8c9d0` | `d4e5f6a7b8c9` | `app/db/migrations/versions/e5f6a7b8c9d0_create_contrapartidas_faps.py` | `contrapartidas, faps` | `—` | `—` | `—` |
| 7 | `f6a7b8c9d0e1` | `e5f6a7b8c9d0` | `app/db/migrations/versions/f6a7b8c9d0e1_create_onda0_relational_tables.py` | `acolhimento_iah, beneficiarios, bolsas_cotas, comunicacao_ppgs, despesas, diagnostico_swot, documentos, editais_internos, propriedade_intelectual, repasses, reunioes, riscos, termos` | `—` | `—` | `—` |
| 8 | `a2b3c4d5e6f7` | `f6a7b8c9d0e1` | `app/db/migrations/versions/a2b3c4d5e6f7_onda1_padronizacao_4_eixos_e_producao.py` | `—` | `—` | `governanca_ies, plano_acao_pei, producoes_intelectuais` | `—` |
| 9 | `b3c4d5e6f7a8` | `a2b3c4d5e6f7` | `app/db/migrations/versions/b3c4d5e6f7a8_onda2_lacunas_normativas_edital.py` | `compartilhamento_infraestrutura, redes_internacionais` | `—` | `bolsas_mobilidade, diagnostico_mobilidade, membros_comite, projetos_cooperacao_academica` | `—` |
| 10 | `c4d5e6f7a8b9` | `b3c4d5e6f7a8` | `app/db/migrations/versions/c4d5e6f7a8b9_dimensao2_visibilidade_e_bancas.py` | `visibilidade_internacional` | `—` | `bancas_internacionais` | `—` |
| 11 | `d5e6f7a8b9c0` | `c4d5e6f7a8b9` | `app/db/migrations/versions/d5e6f7a8b9c0_acordos_ppg_nivel_abrangencia.py` | `—` | `—` | `acordos_cooperacao` | `—` |
| 12 | `e6f7a8b9c0d1` | `d5e6f7a8b9c0` | `app/db/migrations/versions/e6f7a8b9c0d1_onda3_conformidade_auxpe_e_metas_80.py` | `—` | `—` | `contrapartidas, despesas, dimensao_indicador, missoes_trabalho, orcamento, plano_acao` | `—` |
| 13 | `f7a8b9c0d1e2` | `e6f7a8b9c0d1` | `app/db/migrations/versions/f7a8b9c0d1e2_onda4_views_analiticas_dashboards.py` | `—` | `—` | `—` | `CREATE: vw_analitico_dimensoes_ies, vw_analitico_temas_estrategicos, vw_analitico_execucao_financeira_ies, vw_analitico_assimetrias_regionais` |
| 14 | `g8b9c0d1e2f3` | `f7a8b9c0d1e2` | `app/db/migrations/versions/g8b9c0d1e2f3_add_cita_capes_acoes_comunicacao.py` | `—` | `—` | `acoes_comunicacao` | `—` |
| 15 | `h9c0d1e2f3a4` | `g8b9c0d1e2f3` | `app/db/migrations/versions/h9c0d1e2f3a4_rename_codigo_contrapartida.py` | `—` | `—` | `contrapartidas` | `—` |
| 16 | `i0d1e2f3a4b5` | `h9c0d1e2f3a4` | `app/db/migrations/versions/i0d1e2f3a4b5_padronizar_eixos_fase3.py` | `—` | `—` | `acoes_comunicacao, iniciativas_ioc, marcos_governanca, parceiros_nao_academicos, presencas_estrangeiros` | `—` |
| 17 | `0a1b2c3d4e5f` | `i0d1e2f3a4b5` | `app/db/migrations/versions/0a1b2c3d4e5f_onda0_arq002_lifespan_ddl.py` | `—` | `—` | `—` | `—` |
| 18 | `1b2c3d4e5f6a` | `0a1b2c3d4e5f` | `app/db/migrations/versions/1b2c3d4e5f6a_onda0_seg002_auditoria_mutacao.py` | `auditoria_mutacao` | `—` | `—` | `—` |
| 19 | `2c3d4e5f6a7b` | `1b2c3d4e5f6a` | `app/db/migrations/versions/2c3d4e5f6a7b_alargar_registro_id_auditoria_mutacao.py` | `—` | `—` | `auditoria_mutacao` | `—` |
| 20 | `3d4e5f6a7b8c` | `2c3d4e5f6a7b` | `app/db/migrations/versions/3d4e5f6a7b8c_onda0_arq004_indices_eixos.py` | `—` | `—` | `—` | `—` |
| 21 | `4e5f6a7b8c9d` | `3d4e5f6a7b8c` | `app/db/migrations/versions/4e5f6a7b8c9d_onda0_gc011_painel_config_date.py` | `—` | `—` | `—` | `—` |
| 22 | `5f6a7b8c9d0e` | `4e5f6a7b8c9d` | `app/db/migrations/versions/5f6a7b8c9d0e_onda0_seg001_auditoria_acesso_dados.py` | `auditoria_acesso_dados` | `—` | `—` | `—` |
| 23 | `6a7b8c9d0e1f` | `5f6a7b8c9d0e` | `app/db/migrations/versions/6a7b8c9d0e1f_onda1_1a1_arq001_arquivos_fk.py` | `—` | `—` | `—` | `—` |
| 24 | `7b8c9d0e1f2a` | `6a7b8c9d0e1f` | `app/db/migrations/versions/7b8c9d0e1f2a_onda1_1a2_arq001_arquivos_duplicados_deprecated.py` | `—` | `—` | `—` | `—` |
| 25 | `8c9d0e1f2a3b` | `7b8c9d0e1f2a` | `app/db/migrations/versions/8c9d0e1f2a3b_onda1_1a3_seg001_beneficiarios_lgpd.py` | `—` | `—` | `beneficiarios` | `—` |
| 26 | `9d0e1f2a3b4c` | `8c9d0e1f2a3b` | `app/db/migrations/versions/9d0e1f2a3b4c_onda1_1a4_fin007_despesas_fks_repasse.py` | `—` | `—` | `despesas` | `—` |
| 27 | `a0b1c2d3e4f5` | `9d0e1f2a3b4c` | `app/db/migrations/versions/a0b1c2d3e4f5_onda1_1b1_gc001_diagnostico_ies_regiao.py` | `—` | `—` | `diagnostico_ies` | `CREATE: instituicoes_rede` |
| 28 | `b1c2d3e4f5a6` | `a0b1c2d3e4f5` | `app/db/migrations/versions/b1c2d3e4f5a6_onda1_1b2_gc002_governanca_ies_ppgs.py` | `—` | `—` | `governanca_ies` | `—` |
| 29 | `c2d3e4f5a6b7` | `b1c2d3e4f5a6` | `app/db/migrations/versions/c2d3e4f5a6b7_onda1_1b3_gc012_dim009_tema_ppg_idhm.py` | `catalogo_idhm_municipio` | `—` | `tema_ppg` | `—` |
| 30 | `d3e4f5a6b7c8` | `c2d3e4f5a6b7` | `app/db/migrations/versions/d3e4f5a6b7c8_onda1_1b4_gc004_projeto_tema_elegibilidade.py` | `—` | `—` | `projeto, tema` | `—` |
| 31 | `e4f5a6b7c8d9` | `d3e4f5a6b7c8` | `app/db/migrations/versions/e4f5a6b7c8d9_onda1_1b5_gc010_membros_comite_paridade.py` | `—` | `—` | `membros_comite` | `—` |
| 32 | `f5a6b7c8d9e0` | `e4f5a6b7c8d9` | `app/db/migrations/versions/f5a6b7c8d9e0_onda1_1b6_gc013_plano_governanca_colunas.py` | `—` | `—` | `plano_governanca` | `—` |
| 33 | `a6b7c8d9e0f1` | `f5a6b7c8d9e0` | `app/db/migrations/versions/a6b7c8d9e0f1_onda1_1b7_gc003_seg003_editais_bolsas.py` | `—` | `—` | `bolsas_mobilidade, editais_internos` | `CREATE: bolsas` |
| 34 | `b7c8d9e0f1a2` | `a6b7c8d9e0f1` | `app/db/migrations/versions/b7c8d9e0f1a2_onda1_1b8_arq004_eixos_faltantes.py` | `—` | `—` | `acordos_cooperacao, beneficiarios, bolsas_cotas, comites, diagnostico_swot, tema` | `CREATE: parcerias` |
| 35 | `c8d9e0f1a2b3` | `b7c8d9e0f1a2` | `app/db/migrations/versions/c8d9e0f1a2b3_onda1_1c1_fin002_rede_parametros_orcamentarios.py` | `rede_parametros_orcamentarios` | `—` | `—` | `—` |
| 36 | `d9e0f1a2b3c4` | `c8d9e0f1a2b3` | `app/db/migrations/versions/d9e0f1a2b3c4_onda1_1c2_fin004_catalogo_subrubrica_auxpe.py` | `catalogo_subrubrica_auxpe` | `—` | `despesas` | `—` |
| 37 | `e0f1a2b3c4d5` | `d9e0f1a2b3c4` | `app/db/migrations/versions/e0f1a2b3c4d5_onda1_1c3_fin005_catalogo_vedacao_parentesco.py` | `catalogo_vedacao, despesa_vedacao_checklist` | `—` | `bolsas_mobilidade, despesas, missoes_trabalho` | `CREATE: bolsas, missoes` |
| 38 | `f1a2b3c4d5e6` | `e0f1a2b3c4d5` | `app/db/migrations/versions/f1a2b3c4d5e6_onda1_1c4_fin008_devolucoes.py` | `devolucoes` | `—` | `orcamento` | `—` |
| 39 | `02b3c4d5e6f7` | `f1a2b3c4d5e6` | `app/db/migrations/versions/02b3c4d5e6f7_onda1_1c5_fin001_fin003_fin020_dominios.py` | `—` | `—` | `despesas, orcamento, repasses` | `—` |
| 40 | `13c4d5e6f7a8` | `02b3c4d5e6f7` | `app/db/migrations/versions/13c4d5e6f7a8_onda1_1c6_fin006_cartao_bb_limites.py` | `—` | `—` | `despesas` | `—` |
| 41 | `24d5e6f7a8b9` | `13c4d5e6f7a8` | `app/db/migrations/versions/24d5e6f7a8b9_onda1_1c7_fin010_exercicios_remanejamento.py` | `—` | `—` | `bolsas_mobilidade, contrapartidas, despesas, faps, missoes_trabalho, orcamento, repasses` | `—` |
| 42 | `35e6f7a8b9c0` | `24d5e6f7a8b9` | `app/db/migrations/versions/35e6f7a8b9c0_onda1_1c8_fin012_contrapartidas_obrigatorias.py` | `—` | `—` | `contrapartidas` | `—` |
| 43 | `46f7a8b9c0d1` | `35e6f7a8b9c0` | `app/db/migrations/versions/46f7a8b9c0d1_onda1_1c9_fin011_faps_act_catalogo.py` | `catalogo_item_fomento_fap` | `—` | `faps` | `—` |
| 44 | `57a8b9c0d1e2` | `46f7a8b9c0d1` | `app/db/migrations/versions/57a8b9c0d1e2_onda1_1d1_bol001_bolsas_modalidade_fluxo.py` | `—` | `—` | `bolsas_mobilidade` | `—` |
| 45 | `68b9c0d1e2f3` | `57a8b9c0d1e2` | `app/db/migrations/versions/68b9c0d1e2f3_onda1_1d2_bol002_bolsas_duracao.py` | `—` | `—` | `bolsas_mobilidade` | `—` |
| 46 | `79c0d1e2f3a4` | `68b9c0d1e2f3` | `app/db/migrations/versions/79c0d1e2f3a4_onda1_1d3_bol003_bol005_seg003_beneficios_intersticio.py` | `—` | `—` | `bolsas_mobilidade` | `CREATE: bolsas` |
| 47 | `8ad1e2f3a4b5` | `79c0d1e2f3a4` | `app/db/migrations/versions/8ad1e2f3a4b5_onda1_1d4_bol004_missoes_in_out_auxpe.py` | `—` | `—` | `missoes_trabalho` | `CREATE: missoes` |
| 48 | `9be2f3a4b5c6` | `8ad1e2f3a4b5` | `app/db/migrations/versions/9be2f3a4b5c6_onda1_1e1_dim001_mobilidade_formato_brics.py` | `—` | `—` | `bolsas_mobilidade, diagnostico_mobilidade` | `CREATE: bolsas` |
| 49 | `acf3a4b5c6d7` | `9be2f3a4b5c6` | `app/db/migrations/versions/acf3a4b5c6d7_onda1_1e2_dim002_dim003_seg004_producoes.py` | `—` | `—` | `producoes_intelectuais` | `CREATE: producao_cientifica, vw_cota_producao_intelectual` |
| 50 | `bdf4a5c6d7e8` | `acf3a4b5c6d7` | `app/db/migrations/versions/bdf4a5c6d7e8_onda1_1e3_dim005_regiao_brics_cooperacao.py` | `—` | `—` | `bancas_internacionais, projetos_cooperacao_academica` | `CREATE: projetos_cooperacao` |
| 51 | `cea5b6d7e8f9` | `bdf4a5c6d7e8` | `app/db/migrations/versions/cea5b6d7e8f9_onda1_1e4_dim007_setor_nao_academico.py` | `—` | `—` | `parceiros_nao_academicos, producoes_impacto_sociedade` | `CREATE: setor_nao_academico` |
| 52 | `dfb6c7d8e9a0` | `cea5b6d7e8f9` | `app/db/migrations/versions/dfb6c7d8e9a0_onda1_1e5_dim008_baseline_item.py` | `dimensao_baseline_item` | `—` | `dimensao_indicador` | `—` |
| 53 | `e0c7d8e9a0b1` | `dfb6c7d8e9a0` | `app/db/migrations/versions/e0c7d8e9a0b1_onda1_1e6_met001_gc011_metas_marcos.py` | `—` | `—` | `marcos_governanca, plano_acao` | `CREATE: planos_acao, vw_cumprimento_metas_marco` |
| 54 | `f1d8e9a0b1c2` | `e0c7d8e9a0b1` | `app/db/migrations/versions/f1d8e9a0b1c2_onda1_1e7_met003_indicadores_relatorios.py` | `—` | `—` | `dimensao_indicador, relatorios_prestacao_contas` | `—` |
| 55 | `02e9a0b1c2d3` | `f1d8e9a0b1c2` | `app/db/migrations/versions/02e9a0b1c2d3_onda1_1e8_seg004_fin009_pi_cobertura.py` | `—` | `—` | `painel_config, propriedade_intelectual` | `CREATE: vw_cobertura_beneficiarios_ies` |
| 56 | `13f0b1c2d3e4` | `02e9a0b1c2d3` | `app/db/migrations/versions/13f0b1c2d3e4_onda1_1e9_complementos_catalogos.py` | `catalogo_grande_area_capes, catalogo_politica_publica, diagnostico_bloco_status` | `—` | `acolhimento_iah, diagnostico_ies, eventos_iah, tema, termos, visibilidade_internacional` | `—` |
| 57 | `24a1b2c3d4e5` | `13f0b1c2d3e4` | `app/db/migrations/versions/24a1b2c3d4e5_onda5_51_arq001_drop_arquivos_duplicados.py` | `—` | `—` | `tabela` | `—` |
| 58 | `25b2c3d4e5f6` | `24a1b2c3d4e5` | `app/db/migrations/versions/25b2c3d4e5f6_onda5_52_dim002_drop_producoes_destaque.py` | `—` | `producoes_destaque` | `—` | `—` |
| 59 | `26c3d4e5f6a7` | `25b2c3d4e5f6` | `app/db/migrations/versions/26c3d4e5f6a7_onda5_53_drop_colunas_legadas.py` | `—` | `—` | `tabela` | `CREATE: planos_acao; DROP: planos_acao` |
| 60 | `27d4e5f6a7b8` | `26c3d4e5f6a7` | `app/db/migrations/versions/27d4e5f6a7b8_onda5_55_drop_views_legadas.py` | `—` | `—` | `—` | `DROP: IF` |
| 61 | `28e5f6a7b8c9` | `27d4e5f6a7b8` | `app/db/migrations/versions/28e5f6a7b8c9_onda5_56_diagnostico_ies_drop_jsonb_redundantes.py` | `—` | `—` | `diagnostico_ies` | `—` |
| 62 | `29f6a7b8c9d0` | `28e5f6a7b8c9` | `app/db/migrations/versions/29f6a7b8c9d0_acordos_cooperacao_fonte_externa.py` | `—` | `—` | `TABELA` | `—` |
| 63 | `2a07b8c9d0e1` | `29f6a7b8c9d0` | `app/db/migrations/versions/2a07b8c9d0e1_jsonb_legado_membros_notificacoes_pedidos.py` | `membros_rede, notificacoes, pedidos` | `—` | `—` | `DROP: view_membros_usuarios` |
| 64 | `2b18c9d0e1f2` | `2a07b8c9d0e1` | `app/db/migrations/versions/2b18c9d0e1f2_jsonb_legado_orcamento_envelopes_repasses.py` | `orcamento_envelope_linhas, orcamento_envelopes` | `—` | `repasses` | `—` |
| 65 | `2c29d0e1f2a3` | `2b18c9d0e1f2` | `app/db/migrations/versions/2c29d0e1f2a3_jsonb_legado_restante.py` | `cambio_cotacoes, chamados, coletor_execucoes, comparativo_producao_bases, config_coleta_ies, execucoes_tarefas, fila_receita_ppg, fila_receitas_dominio, receitas_scraping, solicitacoes_comite_gestor` | `—` | `despesas, tabela` | `—` |
| 66 | `2d3ae1f2a3b4` | `2c29d0e1f2a3` | `app/db/migrations/versions/2d3ae1f2a3b4_drop_colecoes_documentos.py` | `—` | `colecoes_documentos` | `—` | `—` |
| 67 | `2e4bf3a4b5c6` | `2d3ae1f2a3b4` | `app/db/migrations/versions/2e4bf3a4b5c6_d6_limpeza_amostra_producoes.py` | `—` | `—` | `producoes_intelectuais` | `—` |
| 68 | `2f5cf4b5c6d7` | `2e4bf3a4b5c6` | `app/db/migrations/versions/2f5cf4b5c6d7_d5_diagnostico_mobilidade_pais_formato.py` | `—` | `—` | `diagnostico_mobilidade` | `—` |
| 69 | `30a6d5c6d7e8` | `2f5cf4b5c6d7` | `app/db/migrations/versions/30a6d5c6d7e8_d2_acordos_proposta_gaia.py` | `—` | `—` | `acordos_cooperacao` | `—` |
| 70 | `31b7e6d7e8f9` | `30a6d5c6d7e8` | `app/db/migrations/versions/31b7e6d7e8f9_onda6_61_termos_resultado_final_governanca.py` | `prestacao_contas_gestor` | `—` | `diagnostico_ies, painel_config, projeto, tema, termos` | `—` |
| 71 | `32c8f7e8f9a0` | `31b7e6d7e8f9` | `app/db/migrations/versions/32c8f7e8f9a0_onda6_62_repasses_despesas_financeiro.py` | `plano_trabalho_anual, repasse_parcelas` | `—` | `beneficiarios, despesas, orcamento, plano_acao, rede_parametros_orcamentarios, repasses` | `—` |
| 72 | `33d9a8f9a0b1` | `32c8f7e8f9a0` | `app/db/migrations/versions/33d9a8f9a0b1_onda6_63_bolsas_missoes_catalogos.py` | `bolsa_periodos, catalogo_cidade_alto_custo, catalogo_pais_moeda, catalogo_valor_beneficio` | `—` | `beneficiarios, bolsas_cotas, bolsas_mobilidade, missoes_trabalho` | `—` |
| 73 | `34e0b9a0b1c2` | `33d9a8f9a0b1` | `app/db/migrations/versions/34e0b9a0b1c2_onda6_64_marcos_relatorios_indicadores.py` | `bolsa_anexos, solicitacoes_capes` | `dimensao_baseline` | `dimensao_indicador, documentos, marcos_governanca, parceiros_nao_academicos, plano_acao_pei, producoes_intelectuais, projeto, relatorios_prestacao_contas` | `CREATE: vw_analitico_dimensoes_ies, vw_analitico_assimetrias_regionais; DROP: vw_analitico_dimensoes_ies, vw_analitico_assimetrias_regionais` |
| 74 | `35f1c0a1b2d3` | `34e0b9a0b1c2` | `app/db/migrations/versions/35f1c0a1b2d3_onda6_65_catalogo_vedacoes_manual_auxpe.py` | `—` | `—` | `catalogo_vedacao, despesa_vedacao_checklist` | `—` |
| 75 | `36a2d1b2c3e4` | `35f1c0a1b2d3` | `app/db/migrations/versions/36a2d1b2c3e4_onda6_66_integridade_referencial_eixos.py` | `ppg_rede` | `—` | `arquivos, auditoria_acesso_dados, auditoria_mutacao, beneficiarios, bolsas_mobilidade, membros_comite, projeto, tema` | `—` |
| 76 | `37b3e2c3d4f5` | `36a2d1b2c3e4` | `app/db/migrations/versions/37b3e2c3d4f5_onda6_67_dominios_check_constraints.py` | `—` | `—` | `contrapartidas, faps, projetos_cooperacao_academica, propriedade_intelectual` | `—` |
| 77 | `38c4f3d4e5a6` | `37b3e2c3d4f5` | `app/db/migrations/versions/38c4f3d4e5a6_onda6_68_estruturacao_jsonb.py` | `reuniao_participantes` | `—` | `acolhimento_iah, diagnostico_ies, orcamento, painel_config, plano_acao_pei` | `—` |
| 78 | `39d5f4e5f6b7` | `38c4f3d4e5a6` | `app/db/migrations/versions/39d5f4e5f6b7_onda6_69_views_equidade_cartao_devolucoes.py` | `—` | `—` | `—` | `CREATE: vw_uso_cartao_dia_mes, vw_equidade_ppg_ies, vw_cumprimento_metas_ies, vw_cobertura_beneficiarios_ies` |
| 79 | `3a06f5e6a7c8` | `39d5f4e5f6b7` | `app/db/migrations/versions/3a06f5e6a7c8_onda6_70_validate_constraints.py` | `—` | `—` | `diagnostico_mobilidade, governanca_ies, iniciativas_ioc` | `—` |
| 80 | `3b17c8d9e0f1` | `3a06f5e6a7c8` | `app/db/migrations/versions/3b17c8d9e0f1_onda7_papeis_membros_oficiais.py` | `—` | `—` | `membros_comite, membros_rede` | `—` |
| 81 | `4c28d9e0f1a2` | `3b17c8d9e0f1` | `app/db/migrations/versions/4c28d9e0f1a2_redes_internacionais_papel_ies_check.py` | `—` | `—` | `redes_internacionais` | `—` |
| 82 | `5d39e0f1a2b3` | `4c28d9e0f1a2` | `app/db/migrations/versions/5d39e0f1a2b3_iniciativas_ioc_tipos_oficiais.py` | `—` | `—` | `iniciativas_ioc` | `—` |
| 83 | `6e40f1a2b3c4` | `5d39e0f1a2b3` | `app/db/migrations/versions/6e40f1a2b3c4_acolhimento_iah_eixos_oficiais.py` | `—` | `—` | `acolhimento_iah` | `—` |
| 84 | `7f51a2b3c4d5` | `6e40f1a2b3c4` | `app/db/migrations/versions/7f51a2b3c4d5_editais_internos_publico_alvo_text.py` | `—` | `—` | `editais_internos` | `—` |
| 85 | `8a62b3c4d5e6` | `7f51a2b3c4d5` | `app/db/migrations/versions/8a62b3c4d5e6_bolsas_janela_situacao_e_meus_dados.py` | `—` | `—` | `beneficiarios, bolsas_mobilidade` | `CREATE: bolsas` |
| 86 | `j1e2f3a4b5c6` | `8a62b3c4d5e6` | `app/db/migrations/versions/j1e2f3a4b5c6_identificadores_externos_e_catalogo_contrapartidas.py` | `catalogo_contrapartida_obrigatoria` | `—` | `diagnostico_ies` | `—` |
| 87 | `k2f3a4b5c6d7` | `j1e2f3a4b5c6` | `app/db/migrations/versions/k2f3a4b5c6d7_beneficiarios_campos_normativos.py` | `—` | `—` | `beneficiarios` | `—` |

---

# SEÇÃO 2 — Camada de Contratos: Enums, Schemas Pydantic e Paridade
## 2.1 Enums Python Canônicos (34 Enums)
| # | Enum | Arquivo:Linha | Bases | Qtd Membros | Membros | Presente em `listas.js`? |
|---:|---|---|---|---:|---|---|
| 1 | `RegiaoGeograficaEnum` | `app/schemas/cooperacao.py:24` | `StrEnum` | 6 | `['AFRICA', "'AFRICA'"], ['AMERICA_NORTE', "'AMERICA_NORTE'"], ['AMERICA_LATINA_CARIBE', "'AMERICA_LATINA_CARIBE'"], ['ASIA', "'ASIA'"], ['EUROPA', "'EUROPA'"], ['OCEANIA', "'OCEANIA'"]` | SIM |
| 2 | `TipoParceriaEnum` | `app/schemas/cooperacao.py:33` | `StrEnum` | 2 | `['ACADEMICA_CIENTIFICA', "'ACADEMICA_CIENTIFICA'"], ['MULTISSETORIAL_INOVACAO', "'MULTISSETORIAL_INOVACAO'"]` | SIM |
| 3 | `TipoTitulacaoEnum` | `app/schemas/cooperacao.py:38` | `StrEnum` | 2 | `['COTUTELA', "'COTUTELA'"], ['DUPLA_TITULACAO', "'DUPLA_TITULACAO'"]` | SIM |
| 4 | `TipoParticipacaoBancaEnum` | `app/schemas/cooperacao.py:43` | `StrEnum` | 3 | `['EXAMINADOR_EXTERNO', "'examinador_externo'"], ['COORIENTADOR_ESTRANGEIRO', "'coorientador_estrangeiro'"], ['PRESIDENTE_CONVIDADO', "'presidente_convidado'"]` | SIM |
| 5 | `NivelAbrangenciaEnum` | `app/schemas/cooperacao.py:49` | `StrEnum` | 3 | `['INSTITUCIONAL', "'institucional'"], ['PPG', "'ppg'"], ['REDE_TEMATICA', "'rede_tematica'"]` | SIM |
| 6 | `NivelBancaEnum` | `app/schemas/cooperacao.py:381` | `StrEnum` | 2 | `['MESTRADO', "'Mestrado'"], ['DOUTORADO', "'Doutorado'"]` | NÃO |
| 7 | `FormatoBancaEnum` | `app/schemas/cooperacao.py:386` | `StrEnum` | 3 | `['PRESENCIAL', "'Presencial'"], ['REMOTA', "'Remota / Videoconferência'"], ['HIBRIDA', "'Híbrida'"]` | NÃO |
| 8 | `RegiaoBrasilEnum` | `app/schemas/diagnostico.py:14` | `StrEnum` | 5 | `['NORTE', "'NORTE'"], ['NORDESTE', "'NORDESTE'"], ['CENTRO_OESTE', "'CENTRO_OESTE'"], ['SUDESTE', "'SUDESTE'"], ['SUL', "'SUL'"]` | SIM |
| 9 | `TipoComiteEnum` | `app/schemas/governanca.py:18` | `StrEnum` | 2 | `['GESTOR', "'GESTOR'"], ['ADMINISTRATIVO', "'ADMINISTRATIVO'"]` | SIM |
| 10 | `PapelComiteEnum` | `app/schemas/governanca.py:23` | `StrEnum` | 7 | `['PRESIDENTE', "'PRESIDENTE'"], ['MEMBRO_PRO_REITORIA', "'MEMBRO_PRO_REITORIA'"], ['MEMBRO_RI', "'MEMBRO_RI'"], ['MEMBRO_EXTERNO', "'MEMBRO_EXTERNO'"], ['COORDENADOR_TEMA', "'COORDENADOR_TEMA'"], ['REPRESENTANTE_PROGRAMA', "'REPRESENTANTE_PROGRAMA'"], ['REPRESENTANTE_PPG', "'REPRESENTANTE_PPG'"]` | SIM |
| 11 | `TipoMarcoEnum` | `app/schemas/governanca.py:33` | `StrEnum` | 6 | `['ATA_INICIAL_60_DIAS', "'ATA_INICIAL_60_DIAS'"], ['RELATORIO_ANO_1', "'RELATORIO_ANO_1'"], ['AVALIACAO_INTERMEDIARIA_ANO_2', "'AVALIACAO_INTERMEDIARIA_ANO_2'"], ['RELATORIO_ANO_3', "'RELATORIO_ANO_3'"], ['AVALIACAO_FINAL_ANO_5', "'AVALIACAO_FINAL_ANO_5'"], ['INDICADORES_EVOLUCAO', "'INDICADORES_EVOLUCAO'"]` | SIM |
| 12 | `StatusEntregaEnum` | `app/schemas/governanca.py:42` | `StrEnum` | 4 | `['PENDENTE', "'PENDENTE'"], ['ENTREGUE', "'ENTREGUE'"], ['APROVADA_CAPES', "'APROVADA_CAPES'"], ['REJEITADA', "'REJEITADA'"]` | SIM |
| 13 | `TipoMidiaComunicacaoEnum` | `app/schemas/governanca.py:393` | `StrEnum` | 5 | `['SITE_INSTITUCIONAL', "'SITE_INSTITUCIONAL'"], ['REDE_SOCIAL', "'REDE_SOCIAL'"], ['IMPRENSA', "'IMPRENSA'"], ['EVENTO', "'EVENTO'"], ['OUTRO', "'OUTRO'"]` | SIM |
| 14 | `IdiomaComunicacaoEnum` | `app/schemas/governanca.py:401` | `StrEnum` | 4 | `['PORTUGUES', "'PORTUGUES'"], ['INGLES', "'INGLES'"], ['ESPANHOL', "'ESPANHOL'"], ['OUTRO', "'OUTRO'"]` | SIM |
| 15 | `TipoEntidadeNaoAcademicaEnum` | `app/schemas/impacto.py:19` | `StrEnum` | 7 | `['EMPRESA', "'EMPRESA'"], ['GOVERNO', "'GOVERNO'"], ['TERCEIRO_SETOR', "'TERCEIRO_SETOR'"], ['SOCIEDADE_CIVIL', "'SOCIEDADE_CIVIL'"], ['POLO_INOVACAO', "'POLO_INOVACAO'"], ['POLO_DESENVOLVIMENTO', "'POLO_DESENVOLVIMENTO'"], ['INSTITUICAO_CULTURAL', "'INSTITUICAO_CULTURAL'"]` | SIM |
| 16 | `EixoAtuacaoD7Enum` | `app/schemas/impacto.py:29` | `StrEnum` | 9 | `['ENSINO', "'ensino'"], ['PESQUISA', "'pesquisa'"], ['EXTENSAO', "'extensao'"], ['INOVACAO', "'inovacao'"], ['LIDERANCA', "'lideranca'"], ['EMPREENDEDORISMO', "'empreendedorismo'"], ['ECONOMIA_CRIATIVA', "'economia_criativa'"], ['SUSTENTABILIDADE_ECONOMICA', "'sustentabilidade_economica'"], ['CONSCIENCIA_SOCIAL_AMBIENTAL', "'consciencia_social_ambiental'"]` | SIM |
| 17 | `ModalidadeBolsaEnum` | `app/schemas/mobilidade.py:22` | `StrEnum` | 8 | `['DOUTORADO_SANDUICHE_EXTERIOR', "'DOUTORADO_SANDUICHE_EXTERIOR'"], ['PROFESSOR_VISITANTE_SENIOR', "'PROFESSOR_VISITANTE_SENIOR'"], ['PROFESSOR_VISITANTE_JUNIOR', "'PROFESSOR_VISITANTE_JUNIOR'"], ['CAPACITACAO_CURTA_DURACAO', "'CAPACITACAO_CURTA_DURACAO'"], ['PROFESSOR_VISITANTE_BRASIL', "'PROFESSOR_VISITANTE_BRASIL'"], ['JOVEM_TALENTO_BRASIL', "'JOVEM_TALENTO_BRASIL'"], ['POS_DOUTORADO_BRASIL', "'POS_DOUTORADO_BRASIL'"], ['DOUTORADO_SANDUICHE_BRASIL', "'DOUTORADO_SANDUICHE_BRASIL'"]` | SIM |
| 18 | `GrupoPaisPortaria132Enum` | `app/schemas/mobilidade.py:33` | `StrEnum` | 4 | `['A', "'A'"], ['B', "'B'"], ['C', "'C'"], ['D', "'D'"]` | SIM |
| 19 | `CategoriaBeneficiarioEnum` | `app/schemas/mobilidade.py:40` | `StrEnum` | 5 | `['POS_GRADUANDO', "'pos_graduando'"], ['DOCENTE', "'docente'"], ['PESQUISADOR', "'pesquisador'"], ['GESTOR', "'gestor'"], ['TECNICO', "'tecnico'"]` | SIM |
| 20 | `FormatoMobilidadeEnum` | `app/schemas/mobilidade.py:48` | `StrEnum` | 3 | `['PRESENCIAL', "'presencial'"], ['VIRTUAL', "'virtual'"], ['HIBRIDO', "'hibrido'"]` | SIM |
| 21 | `StatusBolsaEnum` | `app/schemas/mobilidade.py:54` | `StrEnum` | 10 | `['PLANEJADA', "'planejada'"], ['CONCEDIDA', "'concedida'"], ['IMPLEMENTADA', "'implementada'"], ['EM_ANDAMENTO', "'em_andamento'"], ['SUSPENSA_LICENCA_PARENTAL', "'suspensa_licenca_parental'"], ['CONCLUIDA', "'concluida'"], ['CANCELADA', "'cancelada'"], ['DESISTENCIA', "'desistencia'"], ['EM_INTERSTICIO', "'em_intersticio'"], ['FINALIZADA', "'finalizada'"]` | SIM |
| 22 | `FonteRecursoEnum` | `app/schemas/mobilidade.py:67` | `StrEnum` | 5 | `['CAPES', "'capes'"], ['FAP', "'fap'"], ['CONTRAPARTIDA_IES', "'contrapartida_ies'"], ['INTERNACIONAL', "'internacional'"], ['OUTRA', "'outra'"]` | SIM |
| 23 | `InstrumentoRepasseEnum` | `app/schemas/orcamento.py:15` | `StrEnum` | 6 | `['DESCENTRALIZACAO_ORCAMENTARIA', "'descentralizacao_orcamentaria'"], ['TRANSFERENCIA_VOLUNTARIA', "'transferencia_voluntaria'"], ['AUXPE', "'auxpe'"], ['TED_SIMEC', "'ted_simec'"], ['CONVENIO_TRANSFERE_GOV', "'convenio_transfere_gov'"], ['OUTRO', "'outro'"]` | SIM |
| 24 | `CodigoContrapartidaEnum` | `app/schemas/orcamento.py:75` | `StrEnum` | 8 | `['I_ATIVIDADES_LETIVAS_INT', "'I_ATIVIDADES_LETIVAS_INT'"], ['II_PAGINAS_PPG_IDIOMAS', "'II_PAGINAS_PPG_IDIOMAS'"], ['III_TREINAMENTO_CAPACITACAO', "'III_TREINAMENTO_CAPACITACAO'"], ['IV_ACOLHIMENTO_VISITANTES', "'IV_ACOLHIMENTO_VISITANTES'"], ['V_COMPARTILHAMENTO_IDIOMAS', "'V_COMPARTILHAMENTO_IDIOMAS'"], ['VI_MANUTENCAO_INSTITUCIONAL', "'VI_MANUTENCAO_INSTITUCIONAL'"], ['VII_ASSINATURAS_ANUIDADES', "'VII_ASSINATURAS_ANUIDADES'"], ['VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS', "'VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS'"]` | SIM |
| 25 | `ItemFomentoFapEnum` | `app/schemas/orcamento.py:88` | `StrEnum` | 4 | `['MOBILIDADE_NACIONAL', "'MOBILIDADE_NACIONAL'"], ['SEMINARIOS_INTERNOS_REDE', "'SEMINARIOS_INTERNOS_REDE'"], ['BOLSAS_APOIO_ADMINISTRATIVO', "'BOLSAS_APOIO_ADMINISTRATIVO'"], ['OUTROS', "'OUTROS'"]` | SIM |
| 26 | `SituacaoPpgEnum` | `app/schemas/planejamento.py:45` | `StrEnum` | 3 | `['EM_FUNCIONAMENTO', "'em_funcionamento'"], ['EM_DESATIVACAO', "'em_desativacao'"], ['DESATIVADO', "'desativado'"]` | SIM |
| 27 | `NaturezaPpgEnum` | `app/schemas/planejamento.py:53` | `StrEnum` | 2 | `['ACADEMICO', "'ACADEMICO'"], ['PROFISSIONAL', "'PROFISSIONAL'"]` | SIM |
| 28 | `FaseProjetoEnum` | `app/schemas/producoes.py:18` | `StrEnum` | 2 | `['DIAGNOSTICO_2017_2024', "'DIAGNOSTICO_2017_2024'"], ['EXECUCAO_VIGENCIA', "'EXECUCAO_VIGENCIA'"]` | SIM |
| 29 | `CategoriaProducaoEnum` | `app/schemas/producoes.py:23` | `StrEnum` | 4 | `['CIENTIFICA', "'CIENTIFICA'"], ['TECNOLOGICA', "'TECNOLOGICA'"], ['IMPACTO_SOCIEDADE', "'IMPACTO_SOCIEDADE'"], ['DIVULGACAO', "'DIVULGACAO'"]` | SIM |
| 30 | `TipoProducaoManualEnum` | `app/schemas/producoes.py:30` | `StrEnum` | 4 | `['ARTISTICO_CULTURAL', "'ARTISTICO_CULTURAL'"], ['BIBLIOGRAFICA', "'BIBLIOGRAFICA'"], ['TECNICA', "'TECNICA'"], ['TRABALHO_DE_CONCLUSAO', "'TRABALHO_DE_CONCLUSAO'"]` | SIM |
| 31 | `SubtipoProducaoEnum` | `app/schemas/producoes.py:37` | `StrEnum` | 15 | `['ARTIGO', "'artigo'"], ['CAPITULO', "'capitulo'"], ['LIVRO', "'livro'"], ['ANAIS', "'anais'"], ['PATENTE', "'patente'"], ['SOFTWARE', "'software'"], ['PRODUTO_TECNOLOGICO', "'produto_tecnologico'"], ['RELATORIO_TECNICO', "'relatorio_tecnico'"], ['CURADORIA', "'curadoria'"], ['EXPOSICAO', "'exposicao'"], ['OBRA_ARTISTICA', "'obra_artistica'"], ['APRESENTACAO_ARTISTICA', "'apresentacao_artistica'"], ['DISSERTACAO', "'dissertacao'"], ['TESE', "'tese'"], ['OUTRO', "'outro'"]` | SIM |
| 32 | `TipoRelatorioPrestacaoEnum` | `app/schemas/relatorios.py:18` | `StrEnum` | 7 | `['PRESTACAO_CONTAS_ANUAL', "'PRESTACAO_CONTAS_ANUAL'"], ['PRESTACAO_CONTAS_FINAL', "'PRESTACAO_CONTAS_FINAL'"], ['PRESTACAO_CONTAS_FINANCEIRA', "'PRESTACAO_CONTAS_FINANCEIRA'"], ['RELATORIO_ANUAL_MONITORAMENTO', "'RELATORIO_ANUAL_MONITORAMENTO'"], ['AVALIACAO_INTERMEDIARIA', "'AVALIACAO_INTERMEDIARIA'"], ['AVALIACAO_FINAL', "'AVALIACAO_FINAL'"], ['INDICADORES_EVOLUCAO', "'INDICADORES_EVOLUCAO'"]` | SIM |
| 33 | `StatusRelatorioEnum` | `app/schemas/relatorios.py:28` | `StrEnum` | 5 | `['PENDENTE', "'PENDENTE'"], ['EM_PREENCHIMENTO', "'EM_PREENCHIMENTO'"], ['CONCLUIDO', "'CONCLUIDO'"], ['ENVIADO', "'ENVIADO'"], ['APROVADO', "'APROVADO'"]` | SIM |
| 34 | `FormatoExportacaoEnum` | `app/schemas/relatorios.py:36` | `StrEnum` | 4 | `['JSON', "'json'"], ['CSV', "'csv'"], ['XLSX', "'xlsx'"], ['PDF', "'pdf'"]` | SIM |

## 2.2 Inventário Completo dos 290 Schemas Pydantic (`app/schemas/*`)
| # | Schema | Arquivo:Linha | Bases | Config `extra` | Campos Próprios + Herdados (Contagem / Nomes) | Validadores |
|---:|---|---|---|---|---|---|
| 1 | `GoogleAuthPayload` | `app/schemas/auth.py:11` | `BaseModel` | `default(ignore)` | (2) `credential: str, rede: str \| None` | `—` |
| 2 | `LoginAdminPayload` | `app/schemas/auth.py:18` | `BaseModel` | `default(ignore)` | (3) `usuario: str, senha: str, rede: str \| None` | `—` |
| 3 | `UsuarioResponse` | `app/schemas/auth.py:26` | `BaseModel` | `default(ignore)` | (5) `id: str, email: str, nome: str \| None, foto: str \| None, plataforma: bool` | `—` |
| 4 | `SessaoMembroResponse` | `app/schemas/auth.py:36` | `BaseModel` | `default(ignore)` | (18) `uid: str, email: str, nome: str, foto: str \| None, plataforma: bool, papel: str \| None, funcao_rede: str \| None, tema_id: str \| None, projeto_id: str \| None, ies_origem: str \| None, ies_coordenadora: str \| None, contrato_fim: str \| None, coordenadora: bool, ativo: bool, rede: str \| None, simulacao_disponivel: bool, simulacao_ativa: bool, papel_real: str \| None` | `—` |
| 5 | `DevSimularPapelPayload` | `app/schemas/auth.py:59` | `BaseModel` | `default(ignore)` | (4) `papel: str, rede: str \| None, ies_origem: str \| None, tema_id: str \| None` | `—` |
| 6 | `AuthLoginResponse` | `app/schemas/auth.py:68` | `BaseModel` | `default(ignore)` | (4) `ok: bool, token: str, usuario: UsuarioResponse, sessao: SessaoMembroResponse` | `—` |
| 7 | `AuthMeResponse` | `app/schemas/auth.py:77` | `BaseModel` | `default(ignore)` | (3) `ok: bool, usuario: dict[str, Any], sessao: SessaoMembroResponse` | `—` |
| 8 | `RedeItem` | `app/schemas/auth.py:85` | `BaseModel` | `default(ignore)` | (4) `id: str, slug: str \| None, nome: str, papel: str \| None` | `—` |
| 9 | `MinhasRedesResponse` | `app/schemas/auth.py:94` | `BaseModel` | `default(ignore)` | (2) `plataforma: bool, redes: list[RedeItem]` | `—` |
| 10 | `AuthConfigResponse` | `app/schemas/auth.py:101` | `BaseModel` | `default(ignore)` | (2) `google_client_id: str \| None, admin_login_habilitado: bool` | `—` |
| 11 | `EventoIaHBase` | `app/schemas/casa.py:40` | `BaseModel` | `default(ignore)` | (11) `instituicao_id: str, titulo: str, tipo_evento: str, data_realizacao: date, descricao: str, publico_estimado: int, publico_internacional: int, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None, is_seminario_anual_rede: bool` | `normalizar_aliases_evento (model_validator(mode='before'), classmethod), limpar_strings_vazias_evento (field_validator('tema_id', 'ano', 'arquivo_id', mode='before'), classmethod), limpar_espacos_evento (field_validator('instituicao_id', 'titulo', 'descricao', mode='before'), classmethod), _sim_nao_para_bool (field_validator('is_seminario_anual_rede', mode='before'), classmethod), normalizar_tipo_evento (field_validator('tipo_evento'), classmethod), validar_publico_evento (model_validator(mode='after'))` |
| 12 | `EventoIaHCreate` | `app/schemas/casa.py:122` | `EventoIaHBase` | `default(ignore)` | (11) `instituicao_id: str, titulo: str, tipo_evento: str, data_realizacao: date, descricao: str, publico_estimado: int, publico_internacional: int, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None, is_seminario_anual_rede: bool` | `—` |
| 13 | `EventoIaHUpdate` | `app/schemas/casa.py:128` | `BaseModel` | `default(ignore)` | (11) `instituicao_id: str \| None, titulo: str \| None, tipo_evento: str \| None, data_realizacao: date \| None, descricao: str \| None, publico_estimado: int \| None, publico_internacional: int \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None, is_seminario_anual_rede: bool \| None` | `limpar_strings_vazias_evento_upd (field_validator('instituicao_id', 'titulo', 'descricao', 'tema_id', 'ano', 'arquivo_id', mode='before'), classmethod), _sim_nao_para_bool_update (field_validator('is_seminario_anual_rede', mode='before'), classmethod), normalizar_tipo_evento_update (field_validator('tipo_evento'), classmethod)` |
| 14 | `EventoIaHResponse` | `app/schemas/casa.py:177` | `EventoIaHBase` | `ConfigDict(from_attributes=True)` | (17) `instituicao_id: str, titulo: str, tipo_evento: str, data_realizacao: date, descricao: str, publico_estimado: int, publico_internacional: int, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None, is_seminario_anual_rede: bool, id: UUID, rede_id: str, is_periodo_historico: bool, is_vigencia_edital: bool, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 15 | `EstatisticasEventosIaHResponse` | `app/schemas/casa.py:190` | `BaseModel` | `default(ignore)` | (6) `rede_id: str, total_eventos: int, por_tipo: dict[str, int], por_periodo: dict[str, int], total_publico: int, total_publico_internacional: int` | `—` |
| 16 | `PresencaEstrangeiroBase` | `app/schemas/casa.py:206` | `BaseModel` | `default(ignore)` | (14) `instituicao_id: str, identificador: str \| None, nome: str, categoria: str, pais_origem: str, tipo_vinculo: str, is_mobilidade_formal: bool, data_inicio: date, data_fim: date \| None, observacao: str \| None, ppg_id: str \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None` | `normalizar_aliases_presenca (model_validator(mode='before'), classmethod), limpar_strings_vazias (field_validator('data_fim', 'identificador', 'observacao', 'ppg_id', 'tema_id', 'ano', 'arquivo_id', mode='before'), classmethod), limpar_espacos_presenca (field_validator('instituicao_id', 'nome', 'pais_origem', mode='before'), classmethod), _mobilidade_para_bool (field_validator('is_mobilidade_formal', mode='before'), classmethod), normalizar_categoria (field_validator('categoria'), classmethod), sincronizar_flag_mobilidade (model_validator(mode='after'))` |
| 17 | `PresencaEstrangeiroCreate` | `app/schemas/casa.py:315` | `PresencaEstrangeiroBase` | `default(ignore)` | (14) `instituicao_id: str, identificador: str \| None, nome: str, categoria: str, pais_origem: str, tipo_vinculo: str, is_mobilidade_formal: bool, data_inicio: date, data_fim: date \| None, observacao: str \| None, ppg_id: str \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None` | `—` |
| 18 | `PresencaEstrangeiroUpdate` | `app/schemas/casa.py:321` | `BaseModel` | `default(ignore)` | (14) `instituicao_id: str \| None, identificador: str \| None, nome: str \| None, categoria: str \| None, pais_origem: str \| None, tipo_vinculo: str \| None, is_mobilidade_formal: bool \| None, data_inicio: date \| None, data_fim: date \| None, observacao: str \| None, ppg_id: str \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None` | `limpar_strings_vazias_update (field_validator('instituicao_id', 'nome', 'pais_origem', 'tipo_vinculo', 'data_inicio', 'data_fim', 'identificador', 'observacao', 'ppg_id', 'tema_id', 'ano', 'arquivo_id', mode='before'), classmethod), _mobilidade_para_bool_update (field_validator('is_mobilidade_formal', mode='before'), classmethod), validar_datas_update (model_validator(mode='after'))` |
| 19 | `PresencaEstrangeiroResponse` | `app/schemas/casa.py:377` | `PresencaEstrangeiroBase` | `ConfigDict(from_attributes=True)` | (23) `instituicao_id: str, identificador: str \| None, nome: str, categoria: str, pais_origem: str, tipo_vinculo: str, is_mobilidade_formal: bool, data_inicio: date, data_fim: date \| None, observacao: str \| None, ppg_id: str \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None, id: UUID, rede_id: str, is_periodo_historico: bool, is_vigencia_edital: bool, em_andamento: bool, somente_leitura: bool, origem_projecao: str \| None, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 20 | `ContagemEstrangeirosResponse` | `app/schemas/casa.py:393` | `BaseModel` | `default(ignore)` | (8) `rede_id: str, criterio: str, total_presencas_computadas: int, pessoas_distintas: int, por_categoria: dict[str, int], por_periodo: dict[str, int], total_mobilidade_formal_excluida: int, nota_auditoria: str` | `—` |
| 21 | `AcolhimentoIahBase` | `app/schemas/casa.py:431` | `BaseModel` | `ConfigDict(extra='ignore')` | (15) `ies: str \| None, instituicao_id: str \| None, tipo: str \| None, titulo: str \| None, data_inicio: date \| None, data_fim: date \| None, publico_alvo: str \| None, qtd_atendidos: int \| None, descricao: str \| None, arquivo_id: str \| None, tema_id: str \| None, ano: int \| None, periodicidade: str \| None, equipe_responsavel: str \| None, paises_representados: str \| list[str] \| None` | `_mapear_atendidos (model_validator(mode='before'), classmethod), _vazio_para_none (field_validator('ies', 'instituicao_id', 'tipo', 'titulo', 'data_inicio', 'data_fim', 'publico_alvo', 'qtd_atendidos', 'descricao', 'tema_id', 'ano', 'arquivo_id', 'periodicidade', 'equipe_responsavel', mode='before'), classmethod), _normalizar_eixo_acolhimento (field_validator('tipo'), classmethod), _validar_datas_acolhimento (model_validator(mode='after'))` |
| 22 | `AcolhimentoIahCreate` | `app/schemas/casa.py:523` | `AcolhimentoIahBase` | `default(ignore)` | (15) `ies: str \| None, instituicao_id: str \| None, tipo: str \| None, titulo: str \| None, data_inicio: date \| None, data_fim: date \| None, publico_alvo: str \| None, qtd_atendidos: int \| None, descricao: str \| None, arquivo_id: str \| None, tema_id: str \| None, ano: int \| None, periodicidade: str \| None, equipe_responsavel: str \| None, paises_representados: str \| list[str] \| None` | `—` |
| 23 | `AcolhimentoIahUpdate` | `app/schemas/casa.py:527` | `AcolhimentoIahBase` | `default(ignore)` | (15) `ies: str \| None, instituicao_id: str \| None, tipo: str \| None, titulo: str \| None, data_inicio: date \| None, data_fim: date \| None, publico_alvo: str \| None, qtd_atendidos: int \| None, descricao: str \| None, arquivo_id: str \| None, tema_id: str \| None, ano: int \| None, periodicidade: str \| None, equipe_responsavel: str \| None, paises_representados: str \| list[str] \| None` | `—` |
| 24 | `AcolhimentoIahResponse` | `app/schemas/casa.py:531` | `AcolhimentoIahBase` | `ConfigDict(from_attributes=True)` | (20) `ies: str \| None, instituicao_id: str \| None, tipo: str \| None, titulo: str \| None, data_inicio: date \| None, data_fim: date \| None, publico_alvo: str \| None, qtd_atendidos: int \| None, descricao: str \| None, arquivo_id: str \| None, tema_id: str \| None, ano: int \| None, periodicidade: str \| None, equipe_responsavel: str \| None, paises_representados: str \| list[str] \| None, id: UUID, rede_id: str, dados_extras: dict \| None, criado_em: datetime \| None, atualizado_em: datetime \| None` | `_expor_extras (model_validator(mode='after'))` |
| 25 | `_ColecaoBase` | `app/schemas/colecoes_onda0.py:14` | `BaseModel` | `ConfigDict(extra='ignore')` | (0) `—` | `—` |
| 26 | `TermoPayload` | `app/schemas/colecoes_onda0.py:18` | `_ColecaoBase` | `default(ignore)` | (26) `ies: str \| None, tipo: Literal['adesao_coordenadora', 'adesao_associada', 'outorga_projeto', 'outorga_bolsista_exterior', 'outorga_bolsista_brasil', 'outorga_comite_gestor', 'instrumento_repasse_institucional'] \| None, numero_processo: str \| None, parte_tipo: Literal['ies', 'projeto', 'beneficiario', 'comite_gestor'] \| None, parte_id: str \| None, projeto_id: str \| None, beneficiario_id: UUID \| None, bolsa_id: UUID \| None, ies_parte: str \| None, data_assinatura: date \| None, local_assinatura: str \| None, vigencia_inicio: date \| None, vigencia_fim: date \| None, data_envio_capes: date \| None, data_envio_pela_capes: date \| None, codigo_validacao_capes: str \| None, status: Literal['pendente', 'assinado', 'enviado', 'vigente', 'encerrado'] \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None, assinatura_dirigente_maximo: bool \| None, assinatura_pro_reitor: bool \| None, nome_dirigente: str \| None, data_assinatura_dirigente: date \| None, nome_pro_reitor: str \| None, data_assinatura_pro_reitor: date \| None` | `validar_dupla_assinatura_adesao (model_validator(mode='after'))` |
| 27 | `RepassePayload` | `app/schemas/colecoes_onda0.py:71` | `_ColecaoBase` | `default(ignore)` | (19) `tipo_instrumento: str \| None, numero_processo: str \| None, numero_auxpe: str \| None, ies: str \| None, tema_id: str \| None, projeto_id: str \| None, ano: int \| None, valor_repassado: float \| None, valor_bruto: float \| None, valor_liquido: float \| None, data_repasse: date \| None, numero_ordem_bancaria: str \| None, habilitacao_exterior_ate: date \| None, vigencia_inicio: date \| None, vigencia_fim: date \| None, prazo_prestacao_contas: date \| None, situacao: str \| None, arquivo_id: UUID \| None, chave: str \| None` | `—` |
| 28 | `BeneficiarioPayload` | `app/schemas/colecoes_onda0.py:93` | `_ColecaoBase` | `default(ignore)` | (52) `nome: str \| None, vinculo: str \| None, ies: str \| None, ppg: str \| None, genero: str \| None, pcd: str \| None, faixa_socioeconomica: str \| None, ordem: int \| None, aposentado: bool \| None, cpf: str \| None, base_legal_tratamento: str \| None, finalidade_tratamento: str \| None, data_consentimento: date \| None, data_expurgo_prevista: date \| None, data_nascimento: date \| None, email: str \| None, endereco_brasil: str \| None, cep_brasil: str \| None, cidade_brasil: str \| None, uf_brasil: str \| None, endereco_exterior: str \| None, endereco_profissional: str \| None, telefone: str \| None, instituicao_exterior: str \| None, nacionalidade: str \| None, orcid_id: str \| None, pais_residencia: str \| None, passaporte: str \| None, raca_cor: str \| None, regime_vinculo: str \| None, situacao_migratoria: str \| None, servidor_publico: bool \| None, afastamento_dou_publicado: bool \| None, aceite_domicilio_eletronico: bool \| None, lattes_id: str \| None, codigo_sucupira_ppg: str \| None, data_titulacao_doutorado: str \| None, banco: str \| None, agencia: str \| None, conta: str \| None, tipo_conta_bancaria: str \| None, beneficiario_acoes_afirmativas: bool \| None, carta_anuencia_brasil_arquivo_id: UUID \| None, carta_anuencia_exterior_arquivo_id: UUID \| None, procurador_nome: str \| None, procurador_documento: str \| None, procuracao_arquivo_id: UUID \| None, cadastro_completo: bool \| None, origem: str \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None` | `—` |
| 29 | `DocumentoPayload` | `app/schemas/colecoes_onda0.py:148` | `_ColecaoBase` | `default(ignore)` | (13) `ies: str \| None, escopo: str \| None, vinculo_id: str \| None, bolsa_id: UUID \| None, tipo: str \| None, etapa: str \| None, obrigatorio_para: str \| None, prazo: date \| None, data_envio: date \| None, status: str \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None` | `—` |
| 30 | `ReuniaoPayload` | `app/schemas/colecoes_onda0.py:164` | `_ColecaoBase` | `default(ignore)` | (11) `titulo: str \| None, instancia: str \| None, data: date \| None, data_envio_capes: date \| None, pauta: str \| None, deliberacoes: str \| None, participantes: list[Any] \| dict[str, Any] \| None, primeira_reuniao: bool \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None` | `validar_envio_apos_reuniao (model_validator(mode='after'))` |
| 31 | `RiscoPayload` | `app/schemas/colecoes_onda0.py:185` | `_ColecaoBase` | `default(ignore)` | (13) `titulo: str \| None, descricao: str \| None, categoria: str \| None, probabilidade: Literal['baixa', 'media', 'alta'] \| None, impacto: Literal['baixo', 'medio', 'alto'] \| None, responsavel: str \| None, status: str \| None, mitigacao: str \| None, instituicao_id: str \| None, tema_id: str \| None, ano_referencia: int \| None, prazo_mitigacao: date \| None, evidencia_arquivo_id: UUID \| None` | `—` |
| 32 | `ComunicacaoPpgPayload` | `app/schemas/colecoes_onda0.py:201` | `_ColecaoBase` | `default(ignore)` | (13) `ies: str \| None, ppg: str \| None, codigo_sucupira: str \| None, nota: str \| None, link: str \| None, idiomas: list[str] \| str \| None, situacao_pagina: str \| None, traducao_verificada_em: date \| None, traduzido: bool \| None, observacoes: str \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None` | `mapear_nomes_antigos (model_validator(mode='before'), classmethod)` |
| 33 | `AcolhimentoIahPayload` | `app/schemas/colecoes_onda0.py:300` | `_ColecaoBase` | `default(ignore)` | (13) `instituicao_id: str \| None, tipo: str \| None, titulo: str \| None, descricao: str \| None, publico_alvo: str \| None, qtd_atendidos: int \| None, qtd_atendidos_internacional: int \| None, idioma_atendimento: str \| None, canal_atendimento: str \| None, data_inicio: date \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None` | `—` |
| 34 | `PropriedadeIntelectualPayload` | `app/schemas/colecoes_onda0.py:316` | `_ColecaoBase` | `default(ignore)` | (23) `ies: str \| None, projeto_id: str \| None, tipo: str \| None, titulo: str \| None, numero_deposito: str \| None, data_deposito: date \| None, orgao: str \| None, pais: str \| None, status: str \| None, vantagens_auferidas: str \| None, data_comunicacao_capes: date \| None, valor_custo_deposito: float \| None, valor_custo_manutencao: float \| None, fonte_custeio: str \| None, percentual_participacao_criadores: float \| None, norma_interna_referencia: str \| None, valor_ganho_economico: float \| None, registrado_lattes: bool \| None, data_comunicacao_licenciamento: date \| None, possui_credito_capes: bool \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None` | `—` |
| 35 | `EditalInternoPayload` | `app/schemas/colecoes_onda0.py:342` | `_ColecaoBase` | `default(ignore)` | (13) `ies_emissora: str \| None, numero: str \| None, titulo: str \| None, tipo_fluxo: Literal['IN', 'OUT', 'AMBOS'] \| None, publico_alvo: str \| None, data_publicacao: date \| None, prazo_inscricoes: date \| None, criterios_merito: str \| None, criterios_inelegibilidade: str \| None, declaracao_lei_15124: bool \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None` | `—` |
| 36 | `BolsaCotaPayload` | `app/schemas/colecoes_onda0.py:358` | `_ColecaoBase` | `default(ignore)` | (15) `ies: str \| None, tema: str \| None, projeto_id: str \| None, ano: int \| None, modalidade: str \| None, destino: str \| None, duracao_meses: int \| None, quantidade: int \| None, valor_unitario: float \| None, valor_total: float \| None, valor_original_aprovado: float \| None, alocacao_instancia: str \| None, alocacao_tema: str \| None, alocacao_projeto_id: str \| None, arquivo_id: UUID \| None` | `—` |
| 37 | `DiagnosticoSwotPayload` | `app/schemas/colecoes_onda0.py:376` | `_ColecaoBase` | `default(ignore)` | (8) `forcas: str \| list[str] \| None, fraquezas: str \| list[str] \| None, oportunidades: str \| list[str] \| None, ameacas: str \| list[str] \| None, sintese: str \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None` | `—` |
| 38 | `PedidoPayload` | `app/schemas/colecoes_onda0.py:387` | `BaseModel` | `ConfigDict(extra='allow')` | (21) `tipo: str \| None, ies: str \| None, tema: str \| None, tema_id: str \| None, projeto_id: str \| None, rubrica: str \| None, item: str \| None, item_id: str \| None, descricao: str \| None, status: str \| None, ano: int \| None, valor: float \| None, meses: int \| None, data_inicio: date \| None, data_ida: date \| None, data_volta: date \| None, beneficiario: str \| None, beneficiario_documento: str \| None, beneficiario_email: str \| None, beneficiario_vinculo: str \| None, arquivo_id: UUID \| None` | `_normalizar_pedido (model_validator(mode='before'), classmethod), _validar_regras_pedido (model_validator(mode='after'))` |
| 39 | `ChamadoPayload` | `app/schemas/colecoes_onda0.py:492` | `BaseModel` | `ConfigDict(extra='allow')` | (6) `titulo: str \| None, descricao: str \| None, categoria: str \| None, prioridade: str \| None, status: str \| None, arquivo_id: UUID \| None` | `—` |
| 40 | `PainelConfigBase` | `app/schemas/configuracao.py:27` | `BaseModel` | `default(ignore)` | (6) `rede_nome: str \| None, periodo_inicio: date \| None, periodo_fim: date \| None, tecnico_capes: dict[str, Any] \| None, data_assinatura_termo_outorga: date \| None, data_ata_primeira_reuniao: date \| None` | `validar_datas_vigencia (field_validator('periodo_inicio', 'periodo_fim', mode='before'), classmethod)` |
| 41 | `PainelConfigUpdate` | `app/schemas/configuracao.py:51` | `BaseModel` | `default(ignore)` | (6) `rede_nome: str \| None, periodo_inicio: date \| None, periodo_fim: date \| None, tecnico_capes: dict[str, Any] \| None, data_assinatura_termo_outorga: date \| None, data_ata_primeira_reuniao: date \| None` | `validar_datas_vigencia (field_validator('periodo_inicio', 'periodo_fim', mode='before'), classmethod)` |
| 42 | `PainelConfigResponse` | `app/schemas/configuracao.py:67` | `PainelConfigBase` | `ConfigDict(from_attributes=True)` | (8) `rede_nome: str \| None, periodo_inicio: date \| None, periodo_fim: date \| None, tecnico_capes: dict[str, Any] \| None, data_assinatura_termo_outorga: date \| None, data_ata_primeira_reuniao: date \| None, rede_id: str, atualizado_em: date \| None` | `—` |
| 43 | `AcordoCooperacaoBase` | `app/schemas/cooperacao.py:79` | `BaseModel` | `default(ignore)` | (20) `instituicao_id: str, nome_parceiro: str, pais: str, regiao_geografica: RegiaoGeograficaEnum \| None, is_brics: bool, tipo_parceria: TipoParceriaEnum, is_parceiro_nao_academico: bool \| None, finalidade: str \| None, tema_id: str \| None, ppg_id: str \| None, nivel_abrangencia: str \| None, data_inicio: date \| None, data_fim: date \| None, status: str \| None, descricao: str \| None, ano: int \| None, instrumento: str \| None, arquivo_id: UUID \| None, qtd_alunos_beneficiados: int \| None, tipo_titulacao: str \| None` | `mapear_checkbox_nao_academico (model_validator(mode='before'), classmethod), validar_nivel_abrangencia (field_validator('nivel_abrangencia'), classmethod), limpar_strings_vazias (field_validator('data_inicio', 'data_fim', 'tema_id', 'descricao', 'finalidade', 'ano', mode='before'), classmethod), validar_instrumento (field_validator('instrumento', mode='before'), classmethod), normalizar_regiao (field_validator('regiao_geografica', mode='before'), classmethod), normalizar_tipo_parceria (field_validator('tipo_parceria', mode='before'), classmethod)` |
| 44 | `AcordoCooperacaoCreate` | `app/schemas/cooperacao.py:194` | `AcordoCooperacaoBase` | `default(ignore)` | (20) `instituicao_id: str, nome_parceiro: str, pais: str, regiao_geografica: RegiaoGeograficaEnum \| None, is_brics: bool, tipo_parceria: TipoParceriaEnum, is_parceiro_nao_academico: bool \| None, finalidade: str \| None, tema_id: str \| None, ppg_id: str \| None, nivel_abrangencia: str \| None, data_inicio: date \| None, data_fim: date \| None, status: str \| None, descricao: str \| None, ano: int \| None, instrumento: str \| None, arquivo_id: UUID \| None, qtd_alunos_beneficiados: int \| None, tipo_titulacao: TipoTitulacaoEnum \| None` | `limpar_cotutela_vazios (field_validator('ppg_id', 'tipo_titulacao', mode='before'), classmethod), derivar_regiao_e_brics (model_validator(mode='after'))` |
| 45 | `AcordoCooperacaoUpdate` | `app/schemas/cooperacao.py:224` | `BaseModel` | `default(ignore)` | (20) `instituicao_id: str \| None, nome_parceiro: str \| None, pais: str \| None, regiao_geografica: RegiaoGeograficaEnum \| None, is_brics: bool \| None, tipo_parceria: TipoParceriaEnum \| None, finalidade: str \| None, tema_id: str \| None, data_inicio: date \| None, data_fim: date \| None, status: str \| None, descricao: str \| None, ano: int \| None, instrumento: str \| None, ppg_id: str \| None, nivel_abrangencia: str \| None, is_parceiro_nao_academico: bool \| None, tipo_titulacao: TipoTitulacaoEnum \| None, qtd_alunos_beneficiados: int \| None, arquivo_id: UUID \| None` | `limpar_strings_vazias_update (field_validator('data_inicio', 'data_fim', 'tema_id', 'descricao', 'finalidade', 'ppg_id', 'tipo_titulacao', 'ano', mode='before'), classmethod), validar_instrumento_update (field_validator('instrumento', mode='before'), classmethod)` |
| 46 | `AcordoCooperacaoResponse` | `app/schemas/cooperacao.py:270` | `AcordoCooperacaoBase` | `ConfigDict(from_attributes=True)` | (25) `instituicao_id: str, nome_parceiro: str, pais: str, regiao_geografica: RegiaoGeograficaEnum \| None, is_brics: bool, tipo_parceria: TipoParceriaEnum, is_parceiro_nao_academico: bool \| None, finalidade: str \| None, tema_id: str \| None, ppg_id: str \| None, nivel_abrangencia: str \| None, data_inicio: date \| None, data_fim: date \| None, status: str \| None, descricao: str \| None, ano: int \| None, instrumento: str \| None, arquivo_id: UUID \| None, qtd_alunos_beneficiados: int \| None, tipo_titulacao: str \| None, id: UUID, rede_id: str, origem: str \| None, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 47 | `EstatisticasAcordosResponse` | `app/schemas/cooperacao.py:280` | `BaseModel` | `default(ignore)` | (7) `rede_id: str, total_acordos: int, por_regiao: dict[str, int], por_tipo: dict[str, int], por_instituicao: dict[str, int], acordos_com_tema: int, total_brics: int` | `—` |
| 48 | `CotutelaDuplaTitulacaoBase` | `app/schemas/cooperacao.py:293` | `BaseModel` | `default(ignore)` | (9) `ppg_id: str, tipo_titulacao: str \| None, ies_estrangeira: str, qtd_alunos_beneficiados: int \| None, ano_referencia: int \| None, instituicao_id: str \| None, tema_id: str \| None, arquivo_id: UUID \| None, descricao: str \| None` | `normalizar_tipo_titulacao (field_validator('tipo_titulacao', mode='before'), classmethod)` |
| 49 | `CotutelaDuplaTitulacaoCreate` | `app/schemas/cooperacao.py:325` | `CotutelaDuplaTitulacaoBase` | `default(ignore)` | (9) `ppg_id: str, tipo_titulacao: str \| None, ies_estrangeira: str, qtd_alunos_beneficiados: int \| None, ano_referencia: int \| None, instituicao_id: str \| None, tema_id: str \| None, arquivo_id: UUID \| None, descricao: str \| None` | `—` |
| 50 | `CotutelaDuplaTitulacaoUpdate` | `app/schemas/cooperacao.py:329` | `BaseModel` | `default(ignore)` | (11) `ppg_id: str \| None, nivel_abrangencia: str \| None, is_parceiro_nao_academico: bool \| None, tipo_titulacao: TipoTitulacaoEnum \| None, ies_estrangeira: str \| None, qtd_alunos_beneficiados: int \| None, ano_referencia: int \| None, instituicao_id: str \| None, tema_id: str \| None, arquivo_id: UUID \| None, descricao: str \| None` | `—` |
| 51 | `CotutelaDuplaTitulacaoResponse` | `app/schemas/cooperacao.py:343` | `CotutelaDuplaTitulacaoBase` | `ConfigDict(from_attributes=True)` | (13) `ppg_id: str, tipo_titulacao: str \| None, ies_estrangeira: str, qtd_alunos_beneficiados: int \| None, ano_referencia: int \| None, instituicao_id: str \| None, tema_id: str \| None, arquivo_id: UUID \| None, descricao: str \| None, id: UUID, rede_id: str, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 52 | `ResumoCotutelaPpgItem` | `app/schemas/cooperacao.py:352` | `BaseModel` | `default(ignore)` | (9) `ppg_id: str, instituicao_id: str \| None, total_programas: int, total_cotutelas: int, total_dupla_titulacao: int, alunos_cotutela: int, alunos_dupla_titulacao: int, total_beneficiados: int, ies_estrangeiras: list[str]` | `—` |
| 53 | `ResumoCotutelasResponse` | `app/schemas/cooperacao.py:364` | `BaseModel` | `default(ignore)` | (8) `rede_id: str, total_programas: int, total_cotutelas: int, total_dupla_titulacao: int, total_alunos_beneficiados: int, linha_base_2017_2024: dict[str, Any], execucao_2026_em_diante: dict[str, Any], por_ppg: list[ResumoCotutelaPpgItem]` | `—` |
| 54 | `BancaInternacionalBase` | `app/schemas/cooperacao.py:407` | `BaseModel` | `default(ignore)` | (16) `ppg_id: str, nivel: NivelBancaEnum, titulo_trabalho: str, discente_nome: str, membro_estrangeiro_nome: str, ies_estrangeira: str, pais_estrangeiro: str, regiao_geografica: str \| None, is_brics: bool, data_defesa: date, formato: FormatoBancaEnum, instituicao_id: str \| None, tema_id: str \| None, ano: int \| None, tipo_participacao: str \| None, arquivo_id: UUID \| None` | `validar_tipo_participacao (field_validator('tipo_participacao'), classmethod), normalizar_nivel (field_validator('nivel', mode='before'), classmethod), normalizar_formato (field_validator('formato', mode='before'), classmethod), derivar_brics_de_continente_e_pais (model_validator(mode='after'))` |
| 55 | `BancaInternacionalCreate` | `app/schemas/cooperacao.py:479` | `BancaInternacionalBase` | `default(ignore)` | (16) `ppg_id: str, nivel: NivelBancaEnum, titulo_trabalho: str, discente_nome: str, membro_estrangeiro_nome: str, ies_estrangeira: str, pais_estrangeiro: str, regiao_geografica: str \| None, is_brics: bool, data_defesa: date, formato: FormatoBancaEnum, instituicao_id: str \| None, tema_id: str \| None, ano: int \| None, tipo_participacao: str \| None, arquivo_id: UUID \| None` | `—` |
| 56 | `BancaInternacionalUpdate` | `app/schemas/cooperacao.py:483` | `BaseModel` | `default(ignore)` | (14) `ppg_id: str \| None, nivel: NivelBancaEnum \| None, titulo_trabalho: str \| None, discente_nome: str \| None, membro_estrangeiro_nome: str \| None, ies_estrangeira: str \| None, pais_estrangeiro: str \| None, data_defesa: date \| None, formato: FormatoBancaEnum \| None, instituicao_id: str \| None, tema_id: str \| None, ano: int \| None, tipo_participacao: str \| None, arquivo_id: UUID \| None` | `validar_tipo_participacao_upd (field_validator('tipo_participacao'), classmethod)` |
| 57 | `BancaInternacionalResponse` | `app/schemas/cooperacao.py:507` | `BancaInternacionalBase` | `ConfigDict(from_attributes=True)` | (20) `ppg_id: str, nivel: NivelBancaEnum, titulo_trabalho: str, discente_nome: str, membro_estrangeiro_nome: str, ies_estrangeira: str, pais_estrangeiro: str, regiao_geografica: str \| None, is_brics: bool, data_defesa: date, formato: FormatoBancaEnum, instituicao_id: str \| None, tema_id: str \| None, ano: int \| None, tipo_participacao: str \| None, arquivo_id: UUID \| None, id: UUID, rede_id: str, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 58 | `ProjetoCooperacaoAcademicaBase` | `app/schemas/cooperacao.py:522` | `BaseModel` | `default(ignore)` | (19) `instituicao_id: str, ppg_id: str \| None, nome_projeto: str, fomento: str, ies_estrangeira_parceira: str, pais_parceiro: str \| None, regiao_geografica: str \| None, is_brics: bool, data_inicio: date \| None, data_assinatura: date \| None, data_fim: date \| None, descricao: str \| None, tema_id: str \| None, ano: int \| None, ano_inicio: int \| None, status: str, valor_captado: float \| None, moeda: str \| None, arquivo_id: UUID \| None` | `normalizar_aliases (model_validator(mode='before'), classmethod), limpar_strings_vazias_projeto (field_validator('ppg_id', 'pais_parceiro', 'data_inicio', 'data_assinatura', 'data_fim', 'descricao', 'tema_id', 'ano', 'ano_inicio', 'valor_captado', 'moeda', 'arquivo_id', mode='before'), classmethod), normalizar_moeda_projeto (field_validator('moeda'), classmethod), normalizar_fomento (field_validator('fomento'), classmethod), validar_status_proj (field_validator('status'), classmethod), validar_datas_projeto (model_validator(mode='after')), derivar_brics_de_continente_e_pais (model_validator(mode='after'))` |
| 59 | `ProjetoCooperacaoAcademicaCreate` | `app/schemas/cooperacao.py:643` | `ProjetoCooperacaoAcademicaBase` | `default(ignore)` | (19) `instituicao_id: str, ppg_id: str \| None, nome_projeto: str, fomento: str, ies_estrangeira_parceira: str, pais_parceiro: str \| None, regiao_geografica: str \| None, is_brics: bool, data_inicio: date \| None, data_assinatura: date \| None, data_fim: date \| None, descricao: str \| None, tema_id: str \| None, ano: int \| None, ano_inicio: int \| None, status: str, valor_captado: float \| None, moeda: str \| None, arquivo_id: UUID \| None` | `—` |
| 60 | `ProjetoCooperacaoAcademicaUpdate` | `app/schemas/cooperacao.py:647` | `BaseModel` | `default(ignore)` | (17) `instituicao_id: str \| None, ppg_id: str \| None, nome_projeto: str \| None, fomento: str \| None, ies_estrangeira_parceira: str \| None, pais_parceiro: str \| None, data_inicio: date \| None, data_assinatura: date \| None, data_fim: date \| None, descricao: str \| None, tema_id: str \| None, ano: int \| None, ano_inicio: int \| None, status: str \| None, valor_captado: float \| None, moeda: str \| None, arquivo_id: UUID \| None` | `limpar_strings_vazias_projeto_update (field_validator('ppg_id', 'pais_parceiro', 'data_inicio', 'data_assinatura', 'data_fim', 'descricao', 'tema_id', 'ano', 'ano_inicio', 'valor_captado', 'moeda', 'arquivo_id', mode='before'), classmethod), normalizar_moeda_update (field_validator('moeda'), classmethod), normalizar_fomento_update (field_validator('fomento'), classmethod), validar_status_update (field_validator('status'), classmethod)` |
| 61 | `ProjetoCooperacaoAcademicaResponse` | `app/schemas/cooperacao.py:709` | `ProjetoCooperacaoAcademicaBase` | `ConfigDict(from_attributes=True)` | (26) `instituicao_id: str, ppg_id: str \| None, nome_projeto: str, fomento: str, ies_estrangeira_parceira: str, pais_parceiro: str \| None, regiao_geografica: str \| None, is_brics: bool, data_inicio: date \| None, data_assinatura: date \| None, data_fim: date \| None, descricao: str \| None, tema_id: str \| None, ano: int \| None, ano_inicio: int \| None, status: str, valor_captado: float \| None, moeda: str \| None, arquivo_id: UUID \| None, id: UUID, rede_id: str, data_referencia: date, is_periodo_historico: bool, is_vigencia_edital: bool, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 62 | `EstatisticasProjetosCooperacaoResponse` | `app/schemas/cooperacao.py:721` | `BaseModel` | `default(ignore)` | (5) `rede_id: str, total_projetos: int, por_fomento: dict[str, int], por_periodo: dict[str, int], ies_parceiras_distintas: int` | `—` |
| 63 | `RedeInternacionalBase` | `app/schemas/cooperacao.py:735` | `BaseModel` | `default(ignore)` | (14) `instituicao_id: str, ppg_id: str \| None, tema_id: str \| None, nome_rede: str, sigla: str \| None, pais_sede: str \| None, regiao_geografica: str \| None, is_brics: bool, papel_ies: str, qtd_paises: int \| None, ano_ingresso: int \| None, ano: int \| None, status: str, evidencia_arquivo_id: UUID \| None` | `normalizar_aliases_e_geo (model_validator(mode='before'), classmethod), limpar_strings_vazias_rede (field_validator('ppg_id', 'tema_id', 'sigla', 'pais_sede', 'regiao_geografica', 'qtd_paises', 'ano_ingresso', 'ano', 'evidencia_arquivo_id', mode='before'), classmethod), validar_papel (field_validator('papel_ies'), classmethod), validar_status_rede (field_validator('status'), classmethod), derivar_geo_rede (model_validator(mode='after'))` |
| 64 | `RedeInternacionalCreate` | `app/schemas/cooperacao.py:819` | `RedeInternacionalBase` | `default(ignore)` | (14) `instituicao_id: str, ppg_id: str \| None, tema_id: str \| None, nome_rede: str, sigla: str \| None, pais_sede: str, regiao_geografica: str \| None, is_brics: bool, papel_ies: str, qtd_paises: int \| None, ano_ingresso: int, ano: int \| None, status: str, evidencia_arquivo_id: UUID \| None` | `—` |
| 65 | `RedeInternacionalUpdate` | `app/schemas/cooperacao.py:824` | `BaseModel` | `default(ignore)` | (14) `instituicao_id: str \| None, ppg_id: str \| None, tema_id: str \| None, nome_rede: str \| None, sigla: str \| None, pais_sede: str \| None, regiao_geografica: str \| None, is_brics: bool \| None, papel_ies: str \| None, qtd_paises: int \| None, ano_ingresso: int \| None, ano: int \| None, status: str \| None, evidencia_arquivo_id: UUID \| None` | `limpar_strings_vazias_rede_upd (field_validator('ppg_id', 'tema_id', 'sigla', 'pais_sede', 'regiao_geografica', 'qtd_paises', 'ano_ingresso', 'ano', 'evidencia_arquivo_id', mode='before'), classmethod), validar_papel_upd (field_validator('papel_ies'), classmethod), validar_status_upd (field_validator('status'), classmethod)` |
| 66 | `RedeInternacionalResponse` | `app/schemas/cooperacao.py:873` | `RedeInternacionalBase` | `ConfigDict(from_attributes=True)` | (18) `instituicao_id: str, ppg_id: str \| None, tema_id: str \| None, nome_rede: str, sigla: str \| None, pais_sede: str \| None, regiao_geografica: str \| None, is_brics: bool, papel_ies: str, qtd_paises: int \| None, ano_ingresso: int \| None, ano: int \| None, status: str, evidencia_arquivo_id: UUID \| None, id: UUID, rede_id: str, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 67 | `EstatisticasRedesInternacionaisResponse` | `app/schemas/cooperacao.py:882` | `BaseModel` | `default(ignore)` | (6) `rede_id: str, total_redes: int, redes_ativas: int, por_papel: dict[str, int], por_regiao: dict[str, int], total_brics: int` | `—` |
| 68 | `VisibilidadeInternacionalBase` | `app/schemas/cooperacao.py:919` | `BaseModel` | `default(ignore)` | (17) `instituicao_id: str, ppg_id: str \| None, tema_id: str \| None, tipo_registro: str, titulo: str, entidade_organizadora: str \| None, pais: str \| None, regiao_geografica: str \| None, is_brics: bool, cidade: str \| None, data_evento: date \| None, ano: int \| None, papel_participacao: str \| None, categoria_participante: str \| None, publico_estimado: int, descricao: str \| None, evidencia_arquivo_id: UUID \| None` | `normalizar_aliases_e_geo (model_validator(mode='before'), classmethod), limpar_strings_vazias_visibilidade (field_validator('ppg_id', 'tema_id', 'entidade_organizadora', 'pais', 'regiao_geografica', 'cidade', 'data_evento', 'ano', 'papel_participacao', 'categoria_participante', 'descricao', 'evidencia_arquivo_id', mode='before'), classmethod), validar_tipo_registro (field_validator('tipo_registro'), classmethod), validar_papel_participacao (field_validator('papel_participacao'), classmethod), validar_categoria_participante (field_validator('categoria_participante'), classmethod), derivar_geo_visibilidade (model_validator(mode='after'))` |
| 69 | `VisibilidadeInternacionalCreate` | `app/schemas/cooperacao.py:1027` | `VisibilidadeInternacionalBase` | `default(ignore)` | (17) `instituicao_id: str, ppg_id: str \| None, tema_id: str \| None, tipo_registro: str, titulo: str, entidade_organizadora: str \| None, pais: str \| None, regiao_geografica: str \| None, is_brics: bool, cidade: str \| None, data_evento: date \| None, ano: int \| None, papel_participacao: str \| None, categoria_participante: str \| None, publico_estimado: int, descricao: str \| None, evidencia_arquivo_id: UUID \| None` | `—` |
| 70 | `VisibilidadeInternacionalUpdate` | `app/schemas/cooperacao.py:1031` | `BaseModel` | `default(ignore)` | (17) `instituicao_id: str \| None, ppg_id: str \| None, tema_id: str \| None, tipo_registro: str \| None, titulo: str \| None, entidade_organizadora: str \| None, pais: str \| None, regiao_geografica: str \| None, is_brics: bool \| None, cidade: str \| None, data_evento: date \| None, ano: int \| None, papel_participacao: str \| None, categoria_participante: str \| None, publico_estimado: int \| None, descricao: str \| None, evidencia_arquivo_id: UUID \| None` | `limpar_strings_vazias_visibilidade_upd (field_validator('ppg_id', 'tema_id', 'entidade_organizadora', 'pais', 'regiao_geografica', 'cidade', 'data_evento', 'ano', 'papel_participacao', 'categoria_participante', 'publico_estimado', 'descricao', 'evidencia_arquivo_id', mode='before'), classmethod), validar_tipo_upd (field_validator('tipo_registro'), classmethod), validar_papel_upd (field_validator('papel_participacao'), classmethod), validar_categoria_upd (field_validator('categoria_participante'), classmethod)` |
| 71 | `VisibilidadeInternacionalResponse` | `app/schemas/cooperacao.py:1094` | `VisibilidadeInternacionalBase` | `ConfigDict(from_attributes=True)` | (21) `instituicao_id: str, ppg_id: str \| None, tema_id: str \| None, tipo_registro: str, titulo: str, entidade_organizadora: str \| None, pais: str \| None, regiao_geografica: str \| None, is_brics: bool, cidade: str \| None, data_evento: date \| None, ano: int \| None, papel_participacao: str \| None, categoria_participante: str \| None, publico_estimado: int, descricao: str \| None, evidencia_arquivo_id: UUID \| None, id: UUID, rede_id: str, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 72 | `EstatisticasVisibilidadeInternacionalResponse` | `app/schemas/cooperacao.py:1103` | `BaseModel` | `default(ignore)` | (7) `rede_id: str, total_registros: int, total_eventos_exterior: int, total_marcos_visibilidade: int, por_tipo: dict[str, int], por_regiao: dict[str, int], total_brics: int` | `—` |
| 73 | `DisciplinaIocBase` | `app/schemas/curriculo.py:17` | `BaseModel` | `default(ignore)` | (9) `ppg_id: str, nome: str, idioma: str, ano_letivo: int, semestre: int, matriculados: int, instituicao_id: str \| None, tema_id: str \| None, arquivo_id: UUID \| None` | `normalizar_aliases_disciplina (model_validator(mode='before'), classmethod), limpar_strings_vazias_disciplina (field_validator('instituicao_id', 'tema_id', 'arquivo_id', 'ano_letivo', 'semestre', 'matriculados', mode='before'), classmethod), limpar_espacos_disciplina (field_validator('ppg_id', 'nome', 'idioma', mode='before'), classmethod)` |
| 74 | `DisciplinaIocCreate` | `app/schemas/curriculo.py:70` | `DisciplinaIocBase` | `default(ignore)` | (9) `ppg_id: str, nome: str, idioma: str, ano_letivo: int, semestre: int, matriculados: int, instituicao_id: str \| None, tema_id: str \| None, arquivo_id: UUID \| None` | `—` |
| 75 | `DisciplinaIocUpdate` | `app/schemas/curriculo.py:76` | `BaseModel` | `default(ignore)` | (9) `ppg_id: str \| None, nome: str \| None, idioma: str \| None, ano_letivo: int \| None, semestre: int \| None, matriculados: int \| None, instituicao_id: str \| None, tema_id: str \| None, arquivo_id: UUID \| None` | `limpar_strings_vazias_disciplina_upd (field_validator('ppg_id', 'nome', 'idioma', 'ano_letivo', 'semestre', 'matriculados', 'instituicao_id', 'tema_id', 'arquivo_id', mode='before'), classmethod)` |
| 76 | `DisciplinaIocResponse` | `app/schemas/curriculo.py:109` | `DisciplinaIocBase` | `ConfigDict(from_attributes=True)` | (13) `ppg_id: str, nome: str, idioma: str, ano_letivo: int, semestre: int, matriculados: int, instituicao_id: str \| None, tema_id: str \| None, arquivo_id: UUID \| None, id: UUID, rede_id: str, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 77 | `IniciativaIocBase` | `app/schemas/curriculo.py:132` | `BaseModel` | `default(ignore)` | (12) `instituicao_id: str, nome: str, tipo: str, data_inicio: date, docentes: int, discentes: int, tecnicos: int, ppg_id: str \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None, is_seminario_anual_rede: bool \| None` | `normalizar_aliases_iniciativa (model_validator(mode='before'), classmethod), limpar_strings_vazias_iniciativa (field_validator('ppg_id', 'tema_id', 'ano', 'arquivo_id', mode='before'), classmethod), limpar_espacos_iniciativa (field_validator('instituicao_id', 'nome', mode='before'), classmethod), normalizar_tipo (field_validator('tipo'), classmethod)` |
| 78 | `IniciativaIocCreate` | `app/schemas/curriculo.py:191` | `IniciativaIocBase` | `default(ignore)` | (12) `instituicao_id: str, nome: str, tipo: str, data_inicio: date, docentes: int, discentes: int, tecnicos: int, ppg_id: str \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None, is_seminario_anual_rede: bool \| None` | `—` |
| 79 | `IniciativaIocUpdate` | `app/schemas/curriculo.py:197` | `BaseModel` | `default(ignore)` | (11) `instituicao_id: str \| None, nome: str \| None, tipo: str \| None, data_inicio: date \| None, docentes: int \| None, discentes: int \| None, tecnicos: int \| None, ppg_id: str \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None` | `limpar_strings_vazias_iniciativa_upd (field_validator('instituicao_id', 'nome', 'ppg_id', 'tema_id', 'ano', 'arquivo_id', mode='before'), classmethod), normalizar_tipo_update (field_validator('tipo'), classmethod)` |
| 80 | `IniciativaIocResponse` | `app/schemas/curriculo.py:241` | `IniciativaIocBase` | `ConfigDict(from_attributes=True)` | (19) `instituicao_id: str, nome: str, tipo: str, data_inicio: date, docentes: int, discentes: int, tecnicos: int, ppg_id: str \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None, is_seminario_anual_rede: bool \| None, id: UUID, rede_id: str, total_participantes: int, is_periodo_historico: bool, is_vigencia_edital: bool, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 81 | `PeriodoMatriculadosDetalhe` | `app/schemas/curriculo.py:258` | `BaseModel` | `default(ignore)` | (6) `ano_letivo: int, semestre: int, periodo_formatado: str, total_matriculados: int, total_disciplinas: int, disciplinas: list[str]` | `—` |
| 82 | `MediaMatriculadosResponse` | `app/schemas/curriculo.py:269` | `BaseModel` | `default(ignore)` | (12) `rede_id: str, agrupamento: str, criterio_calculo: str, divisor_utilizado: float, total_periodos_disponiveis: int, periodos_analisados_qtd: int, total_matriculados: int, media_matriculados: float, total_disciplinas: int, media_disciplinas: float, periodos_analisados: list[PeriodoMatriculadosDetalhe], nota_explicativa: str \| None` | `—` |
| 83 | `EstatisticasIniciativasResponse` | `app/schemas/curriculo.py:291` | `BaseModel` | `default(ignore)` | (8) `rede_id: str, total_iniciativas: int, por_tipo: dict[str, int], por_periodo: dict[str, int], total_docentes: int, total_discentes: int, total_tecnicos: int, total_participantes: int` | `—` |
| 84 | `DiagnosticoIesBase` | `app/schemas/diagnostico.py:142` | `BaseModel` | `default(ignore)` | (30) `papel: str \| None, is_coordenadora: bool \| None, possui_centro_idiomas: bool \| None, possui_unidade_relacoes_internacionais: bool \| None, municipio: str \| None, uf: str \| None, uf_sede: str \| None, municipio_sede: str \| None, regiao: RegiaoBrasilEnum \| str \| None, status: str \| None, base: list[int] \| None, atual: list[int] \| None, anuencia_proposta: dict[str, Any] \| None, apoio_fap: dict[str, Any] \| None, cnpj: str \| None, contrapartidas: dict[str, Any] \| None, cotutela_dupla_titulacao: dict[str, Any] \| None, curriculo_lingua_estrangeira: dict[str, Any] \| None, dirigente_maximo: dict[str, Any] \| None, endereco_sede: str \| None, instrumento_repasse: dict[str, Any] \| None, integracao_sociedade_civil: dict[str, Any] \| None, natureza_juridica: str \| None, nome_completo: str \| None, outras_iniciativas: str \| None, outras_redes: dict[str, Any] \| None, pdi: dict[str, Any] \| None, periodos_apurados: list[str] \| None, ppgs: list[dict[str, Any]] \| None, ppgs_temas: list[dict[str, Any]] \| None` | `derivar_regiao_de_uf (model_validator(mode='after'))` |
| 85 | `DiagnosticoIesCreate` | `app/schemas/diagnostico.py:193` | `DiagnosticoIesBase` | `default(ignore)` | (31) `papel: str \| None, is_coordenadora: bool \| None, possui_centro_idiomas: bool \| None, possui_unidade_relacoes_internacionais: bool \| None, municipio: str \| None, uf: str \| None, uf_sede: str \| None, municipio_sede: str \| None, regiao: RegiaoBrasilEnum \| str \| None, status: str \| None, base: list[int] \| None, atual: list[int] \| None, anuencia_proposta: dict[str, Any] \| None, apoio_fap: dict[str, Any] \| None, cnpj: str \| None, contrapartidas: dict[str, Any] \| None, cotutela_dupla_titulacao: dict[str, Any] \| None, curriculo_lingua_estrangeira: dict[str, Any] \| None, dirigente_maximo: dict[str, Any] \| None, endereco_sede: str \| None, instrumento_repasse: dict[str, Any] \| None, integracao_sociedade_civil: dict[str, Any] \| None, natureza_juridica: str \| None, nome_completo: str \| None, outras_iniciativas: str \| None, outras_redes: dict[str, Any] \| None, pdi: dict[str, Any] \| None, periodos_apurados: list[str] \| None, ppgs: list[dict[str, Any]] \| None, ppgs_temas: list[dict[str, Any]] \| None, ies: str` | `—` |
| 86 | `DiagnosticoIesUpdate` | `app/schemas/diagnostico.py:199` | `BaseModel` | `default(ignore)` | (24) `papel: str \| None, is_coordenadora: bool \| None, possui_centro_idiomas: bool \| None, possui_unidade_relacoes_internacionais: bool \| None, uf: str \| None, uf_sede: str \| None, municipio_sede: str \| None, regiao: RegiaoBrasilEnum \| str \| None, status: str \| None, base: list[int] \| None, atual: list[int] \| None, anuencia_proposta: dict[str, Any] \| None, apoio_fap: dict[str, Any] \| None, contrapartidas: dict[str, Any] \| None, cotutela_dupla_titulacao: dict[str, Any] \| None, curriculo_lingua_estrangeira: dict[str, Any] \| None, dirigente_maximo: dict[str, Any] \| None, instrumento_repasse: dict[str, Any] \| None, integracao_sociedade_civil: dict[str, Any] \| None, outras_redes: dict[str, Any] \| None, pdi: dict[str, Any] \| None, periodos_apurados: list[str] \| None, ppgs: list[dict[str, Any]] \| None, ppgs_temas: list[dict[str, Any]] \| None` | `derivar_regiao_de_uf (model_validator(mode='after'))` |
| 87 | `ComposicaoRedePayload` | `app/schemas/diagnostico.py:237` | `BaseModel` | `default(ignore)` | (1) `instituicoes: list[DiagnosticoIesBase \| dict[str, Any]]` | `validar_composicao_rede (model_validator(mode='after'))` |
| 88 | `DiagnosticoIesResponse` | `app/schemas/diagnostico.py:248` | `DiagnosticoIesBase` | `ConfigDict(from_attributes=True)` | (33) `papel: str \| None, is_coordenadora: bool \| None, possui_centro_idiomas: bool \| None, possui_unidade_relacoes_internacionais: bool \| None, municipio: str \| None, uf: str \| None, uf_sede: str \| None, municipio_sede: str \| None, regiao: RegiaoBrasilEnum \| str \| None, status: str \| None, base: list[int] \| None, atual: list[int] \| None, anuencia_proposta: dict[str, Any] \| None, apoio_fap: dict[str, Any] \| None, cnpj: str \| None, contrapartidas: dict[str, Any] \| None, cotutela_dupla_titulacao: dict[str, Any] \| None, curriculo_lingua_estrangeira: dict[str, Any] \| None, dirigente_maximo: dict[str, Any] \| None, endereco_sede: str \| None, instrumento_repasse: dict[str, Any] \| None, integracao_sociedade_civil: dict[str, Any] \| None, natureza_juridica: str \| None, nome_completo: str \| None, outras_iniciativas: str \| None, outras_redes: dict[str, Any] \| None, pdi: dict[str, Any] \| None, periodos_apurados: list[str] \| None, ppgs: list[dict[str, Any]] \| None, ppgs_temas: list[dict[str, Any]] \| None, ies: str, rede_id: str, data_envio: date \| None` | `—` |
| 89 | `GovernancaIesBase` | `app/schemas/diagnostico.py:273` | `BaseModel` | `default(ignore)` | (13) `ano: int, unidade_ri: str \| None, centro_linguistico: str \| None, recursos: list[str] \| None, recursos_descricao: str \| None, sem_recursos: bool \| None, ppgs_nota_5: int \| None, ppgs_nota_6: int \| None, ppgs_nota_7: int \| None, observacoes: str \| None, unidade_ri_arquivo_id: UUID \| None, centro_linguistico_arquivo_id: UUID \| None, recursos_arquivo_id: UUID \| None` | `normalizar_ppgs_vazios (model_validator(mode='before'), classmethod)` |
| 90 | `GovernancaIesCreate` | `app/schemas/diagnostico.py:301` | `GovernancaIesBase` | `default(ignore)` | (15) `ano: int, unidade_ri: str \| None, centro_linguistico: str \| None, recursos: list[str] \| None, recursos_descricao: str \| None, sem_recursos: bool \| None, ppgs_nota_5: int \| None, ppgs_nota_6: int \| None, ppgs_nota_7: int \| None, observacoes: str \| None, unidade_ri_arquivo_id: UUID \| None, centro_linguistico_arquivo_id: UUID \| None, recursos_arquivo_id: UUID \| None, ies: str, semeado_de: str \| None` | `validar_regras_governanca_ies (model_validator(mode='after'))` |
| 91 | `GovernancaIesUpdate` | `app/schemas/diagnostico.py:328` | `BaseModel` | `default(ignore)` | (12) `unidade_ri: str \| None, centro_linguistico: str \| None, recursos: list[str] \| None, recursos_descricao: str \| None, sem_recursos: bool \| None, ppgs_nota_5: int \| None, ppgs_nota_6: int \| None, ppgs_nota_7: int \| None, observacoes: str \| None, unidade_ri_arquivo_id: UUID \| None, centro_linguistico_arquivo_id: UUID \| None, recursos_arquivo_id: UUID \| None` | `normalizar_ppgs_vazios_upd (model_validator(mode='before'), classmethod)` |
| 92 | `GovernancaIesResponse` | `app/schemas/diagnostico.py:356` | `GovernancaIesBase` | `ConfigDict(from_attributes=True)` | (17) `ano: int, unidade_ri: str \| None, centro_linguistico: str \| None, recursos: list[str] \| None, recursos_descricao: str \| None, sem_recursos: bool \| None, ppgs_nota_5: int \| None, ppgs_nota_6: int \| None, ppgs_nota_7: int \| None, observacoes: str \| None, unidade_ri_arquivo_id: UUID \| None, centro_linguistico_arquivo_id: UUID \| None, recursos_arquivo_id: UUID \| None, id: UUID, rede_id: str, ies: str, semeado_de: str \| None` | `—` |
| 93 | `SemearGovernancaPayload` | `app/schemas/diagnostico.py:367` | `BaseModel` | `default(ignore)` | (3) `ano_origem: int, ano_destino: int, ies_lista: list[str] \| None` | `—` |
| 94 | `SwotPayload` | `app/schemas/diagnostico.py:377` | `BaseModel` | `default(ignore)` | (2) `rede: str, dados: dict[str, Any]` | `—` |
| 95 | `ValidacaoComposicaoRedeResponse` | `app/schemas/diagnostico.py:391` | `BaseModel` | `default(ignore)` | (8) `rede_id: str, qtd_ies: int, qtd_coordenadoras: int, regioes_distintas: list[str], regioes_minimas_exigidas: int, possui_n_ne_co: bool, atende_regra: bool, pendencias: list[str]` | `—` |
| 96 | `ValidacaoNotasPpgResponse` | `app/schemas/diagnostico.py:404` | `BaseModel` | `default(ignore)` | (8) `rede_id: str, associadas_com_6_ou_7: int, limite_permitido: int, excecoes_item_4_7_1: list[str], associadas_em_regiao_igual_coordenadora: list[str], coordenadora_possui_ppg_3_4_5: bool, atende_regra: bool, pendencias: list[str]` | `—` |
| 97 | `BlocoDiagnosticoStatusItem` | `app/schemas/diagnostico.py:417` | `BaseModel` | `default(ignore)` | (4) `ies: str, bloco: str, nao_possui: bool, concluido: bool` | `—` |
| 98 | `ProgressoDiagnosticoResponse` | `app/schemas/diagnostico.py:424` | `BaseModel` | `default(ignore)` | (5) `rede_id: str, total_blocos_esperados: int, total_concluidos: int, percentual_conclusao: float, por_ies: dict[str, list[BlocoDiagnosticoStatusItem]]` | `—` |
| 99 | `MembroComiteBase` | `app/schemas/governanca.py:52` | `BaseModel` | `default(ignore)` | (15) `instituicao_id: str, nome_representante: str, cargo_institucional: str \| None, papel_comite: PapelComiteEnum, email: str \| None, tema_id: str \| None, ppg_id: str \| None, funcao_rede: str \| None, data_inicio: date \| None, data_fim: date \| None, status: str, motivo_saida: str \| None, portaria_arquivo_id: UUID \| None, tipo_comite: TipoComiteEnum \| None, is_coordenadora: bool \| None` | `normalizar_papel (field_validator('papel_comite', mode='before'), classmethod), validar_presidencia_comite_gestor (model_validator(mode='after'))` |
| 100 | `MembroComiteCreate` | `app/schemas/governanca.py:101` | `MembroComiteBase` | `default(ignore)` | (15) `instituicao_id: str, nome_representante: str, cargo_institucional: str \| None, papel_comite: PapelComiteEnum, email: str \| None, tema_id: str \| None, ppg_id: str \| None, funcao_rede: str \| None, data_inicio: date \| None, data_fim: date \| None, status: str, motivo_saida: str \| None, portaria_arquivo_id: UUID \| None, tipo_comite: TipoComiteEnum \| None, is_coordenadora: bool \| None` | `—` |
| 101 | `MembroComiteResponse` | `app/schemas/governanca.py:105` | `BaseModel` | `ConfigDict(from_attributes=True)` | (17) `id: UUID, comite_id: UUID, instituicao_id: str, nome_representante: str, cargo_institucional: str \| None, papel_comite: PapelComiteEnum, email: str \| None, tema_id: str \| None, ppg_id: str \| None, funcao_rede: str \| None, data_inicio: date \| None, data_fim: date \| None, status: str, motivo_saida: str \| None, portaria_arquivo_id: UUID \| None, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 102 | `ComiteBase` | `app/schemas/governanca.py:130` | `BaseModel` | `default(ignore)` | (2) `tipo_comite: TipoComiteEnum, descricao: str \| None` | `normalizar_tipo (field_validator('tipo_comite', mode='before'), classmethod)` |
| 103 | `ComiteCreate` | `app/schemas/governanca.py:144` | `ComiteBase` | `default(ignore)` | (3) `tipo_comite: TipoComiteEnum, descricao: str \| None, membros: list[MembroComiteCreate] \| None` | `—` |
| 104 | `ComiteResponse` | `app/schemas/governanca.py:148` | `ComiteBase` | `ConfigDict(from_attributes=True)` | (7) `tipo_comite: TipoComiteEnum, descricao: str \| None, id: UUID, rede_id: str, membros: list[MembroComiteResponse], criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 105 | `PlanoGovernancaBase` | `app/schemas/governanca.py:161` | `BaseModel` | `default(ignore)` | (15) `organograma_deliberativo: str \| None, politica_distribuicao_recursos: str \| None, diretrizes_inclusao_assimetrias: str \| None, plano_comunicacao_difusao: str \| None, gestao_riscos_mitigacao: str \| None, contrapartidas_institucionais: str \| None, compartilhamento_conhecimento_sociedade: str \| None, compartilhamento_praticas_gestao: str \| None, justificativa_composicao_rede: str \| None, responsabilidades_comite_gestor: str \| None, responsabilidades_comite_administrativo: str \| None, responsabilidades_coordenadores_tema: str \| None, controle_monitoramento: str \| None, ano_vigencia: int \| None, arquivo_id: UUID \| None` | `mapear_aliases_frontend (model_validator(mode='before'), classmethod)` |
| 106 | `PlanoGovernancaUpdate` | `app/schemas/governanca.py:239` | `PlanoGovernancaBase` | `default(ignore)` | (15) `organograma_deliberativo: str \| None, politica_distribuicao_recursos: str \| None, diretrizes_inclusao_assimetrias: str \| None, plano_comunicacao_difusao: str \| None, gestao_riscos_mitigacao: str \| None, contrapartidas_institucionais: str \| None, compartilhamento_conhecimento_sociedade: str \| None, compartilhamento_praticas_gestao: str \| None, justificativa_composicao_rede: str \| None, responsabilidades_comite_gestor: str \| None, responsabilidades_comite_administrativo: str \| None, responsabilidades_coordenadores_tema: str \| None, controle_monitoramento: str \| None, ano_vigencia: int \| None, arquivo_id: UUID \| None` | `—` |
| 107 | `PlanoGovernancaResponse` | `app/schemas/governanca.py:243` | `PlanoGovernancaBase` | `ConfigDict(from_attributes=True)` | (19) `organograma_deliberativo: str \| None, politica_distribuicao_recursos: str \| None, diretrizes_inclusao_assimetrias: str \| None, plano_comunicacao_difusao: str \| None, gestao_riscos_mitigacao: str \| None, contrapartidas_institucionais: str \| None, compartilhamento_conhecimento_sociedade: str \| None, compartilhamento_praticas_gestao: str \| None, justificativa_composicao_rede: str \| None, responsabilidades_comite_gestor: str \| None, responsabilidades_comite_administrativo: str \| None, responsabilidades_coordenadores_tema: str \| None, controle_monitoramento: str \| None, ano_vigencia: int \| None, arquivo_id: UUID \| None, id: UUID, rede_id: str, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 108 | `MarcoGovernancaBase` | `app/schemas/governanca.py:255` | `BaseModel` | `default(ignore)` | (9) `tipo_marco: TipoMarcoEnum, data_limite_capes: date, data_entrega_efetiva: date \| None, status_entrega: StatusEntregaEnum, percentual_cumprimento_metas: float \| None, arquivo_comprobatorio_id: UUID \| None, observacoes: str \| None, ies: str \| None, tema_id: str \| None` | `normalizar_tipo_marco (field_validator('tipo_marco', mode='before'), classmethod), normalizar_status (field_validator('status_entrega', mode='before'), classmethod), validar_percentual_metas_capes (model_validator(mode='after'))` |
| 109 | `MarcoGovernancaCreate` | `app/schemas/governanca.py:318` | `MarcoGovernancaBase` | `default(ignore)` | (9) `tipo_marco: TipoMarcoEnum, data_limite_capes: date, data_entrega_efetiva: date \| None, status_entrega: StatusEntregaEnum, percentual_cumprimento_metas: float \| None, arquivo_comprobatorio_id: UUID \| None, observacoes: str \| None, ies: str \| None, tema_id: str \| None` | `—` |
| 110 | `MarcoGovernancaUpdate` | `app/schemas/governanca.py:322` | `BaseModel` | `default(ignore)` | (7) `tipo_marco: TipoMarcoEnum \| None, data_limite_capes: date \| None, data_entrega_efetiva: date \| None, status_entrega: StatusEntregaEnum \| None, percentual_cumprimento_metas: float \| None, arquivo_comprobatorio_id: UUID \| None, observacoes: str \| None` | `normalizar_tipo_marco (field_validator('tipo_marco', mode='before'), classmethod), normalizar_status (field_validator('status_entrega', mode='before'), classmethod), validar_percentual_metas_capes (model_validator(mode='after'))` |
| 111 | `MarcoGovernancaResponse` | `app/schemas/governanca.py:371` | `BaseModel` | `ConfigDict(from_attributes=True)` | (14) `id: UUID, rede_id: str, tipo_marco: TipoMarcoEnum, data_limite_capes: date, data_entrega_efetiva: date \| None, status_entrega: StatusEntregaEnum, percentual_cumprimento_metas: float \| None, arquivo_comprobatorio_id: UUID \| None, observacoes: str \| None, dias_restantes: int \| None, atrasado: bool, alerta_prazo: str \| None, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 112 | `AcaoComunicacaoBase` | `app/schemas/governanca.py:408` | `BaseModel` | `default(ignore)` | (15) `data_publicacao: date, tipo_midia: TipoMidiaComunicacaoEnum, idioma: IdiomaComunicacaoEnum, titulo_acao: str, arquivo_comprovacao_id: UUID \| None, url_comprovacao: str \| None, cita_capes: bool, instituicao_id: str \| None, tema_id: str \| None, ano: int \| None, canal: str \| None, autor: str \| None, destaque: bool, resumo: str \| None, arquivo_id: UUID \| None` | `normalizar_tipo_midia (field_validator('tipo_midia', mode='before'), classmethod), normalizar_idioma (field_validator('idioma', mode='before'), classmethod)` |
| 113 | `AcaoComunicacaoCreate` | `app/schemas/governanca.py:464` | `AcaoComunicacaoBase` | `default(ignore)` | (16) `data_publicacao: date, tipo_midia: TipoMidiaComunicacaoEnum, idioma: IdiomaComunicacaoEnum, titulo_acao: str, arquivo_comprovacao_id: UUID \| None, url_comprovacao: str \| None, cita_capes: bool, instituicao_id: str \| None, tema_id: str \| None, ano: int \| None, canal: str \| None, autor: str \| None, destaque: bool, resumo: str \| None, arquivo_id: UUID \| None, ies: str \| None` | `sincronizar_ies (model_validator(mode='before'), classmethod)` |
| 114 | `AcaoComunicacaoUpdate` | `app/schemas/governanca.py:476` | `BaseModel` | `default(ignore)` | (16) `data_publicacao: date \| None, tipo_midia: TipoMidiaComunicacaoEnum \| None, idioma: IdiomaComunicacaoEnum \| None, titulo_acao: str \| None, arquivo_comprovacao_id: UUID \| None, url_comprovacao: str \| None, cita_capes: bool \| None, instituicao_id: str \| None, ies: str \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None, canal: str \| None, autor: str \| None, destaque: bool \| None, resumo: str \| None` | `normalizar_tipo_midia (field_validator('tipo_midia', mode='before'), classmethod), normalizar_idioma (field_validator('idioma', mode='before'), classmethod)` |
| 115 | `AcaoComunicacaoResponse` | `app/schemas/governanca.py:505` | `AcaoComunicacaoBase` | `ConfigDict(from_attributes=True)` | (19) `data_publicacao: date, tipo_midia: TipoMidiaComunicacaoEnum, idioma: IdiomaComunicacaoEnum, titulo_acao: str, arquivo_comprovacao_id: UUID \| None, url_comprovacao: str \| None, cita_capes: bool, instituicao_id: str \| None, tema_id: str \| None, ano: int \| None, canal: str \| None, autor: str \| None, destaque: bool, resumo: str \| None, arquivo_id: UUID \| None, id: UUID, rede_id: str, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 116 | `PlanoGovernancaRedeCreate` | `app/schemas/governanca.py:540` | `PlanoGovernancaBase` | `default(ignore)` | (20) `organograma_deliberativo: str \| None, politica_distribuicao_recursos: str \| None, diretrizes_inclusao_assimetrias: str \| None, plano_comunicacao_difusao: str \| None, gestao_riscos_mitigacao: str \| None, contrapartidas_institucionais: str \| None, compartilhamento_conhecimento_sociedade: str \| None, compartilhamento_praticas_gestao: str \| None, justificativa_composicao_rede: str \| None, responsabilidades_comite_gestor: str \| None, responsabilidades_comite_administrativo: str \| None, responsabilidades_coordenadores_tema: str \| None, controle_monitoramento: str \| None, ano_vigencia: int \| None, arquivo_id: UUID \| None, estrategias: str \| None, estrategias_comunicacao_divulgacao: str \| None, gestao_riscos_estrategia: str \| None, distribuicao_equitativa: str \| None, distribuicao_equitativa_comite_gestor: str \| None` | `validar_campos_obrigatorios_governanca_rede (model_validator(mode='after'))` |
| 117 | `RiscoInstitucionalCreate` | `app/schemas/governanca.py:597` | `BaseModel` | `default(ignore)` | (8) `titulo: str \| None, descricao: str \| None, categoria: str \| None, probabilidade: str \| None, impacto: str \| None, responsavel: str \| None, status: str \| None, mitigacao: str \| None` | `sincronizar_titulo_descricao (model_validator(mode='before'), classmethod), validar_campos_obrigatorios_risco (model_validator(mode='after'))` |
| 118 | `CompartilhamentoInfraestruturaBase` | `app/schemas/governanca.py:657` | `BaseModel` | `default(ignore)` | (8) `ies_cedente_id: str, ies_beneficiaria_id: str, tema_id: str \| None, tipo_infraestrutura: str, descricao_uso: str \| None, qtd_beneficiarios: int, ano: int \| None, evidencia_arquivo_id: UUID \| None` | `normalizar_aliases (model_validator(mode='before'), classmethod), validar_tipo_infraestrutura (field_validator('tipo_infraestrutura'), classmethod), validar_ies_distintas (model_validator(mode='after'))` |
| 119 | `CompartilhamentoInfraestruturaCreate` | `app/schemas/governanca.py:703` | `CompartilhamentoInfraestruturaBase` | `default(ignore)` | (8) `ies_cedente_id: str, ies_beneficiaria_id: str, tema_id: str \| None, tipo_infraestrutura: str, descricao_uso: str \| None, qtd_beneficiarios: int, ano: int \| None, evidencia_arquivo_id: UUID \| None` | `—` |
| 120 | `CompartilhamentoInfraestruturaUpdate` | `app/schemas/governanca.py:707` | `BaseModel` | `default(ignore)` | (8) `ies_cedente_id: str \| None, ies_beneficiaria_id: str \| None, tema_id: str \| None, tipo_infraestrutura: str \| None, descricao_uso: str \| None, qtd_beneficiarios: int \| None, ano: int \| None, evidencia_arquivo_id: UUID \| None` | `validar_tipo_upd (field_validator('tipo_infraestrutura'), classmethod)` |
| 121 | `CompartilhamentoInfraestruturaResponse` | `app/schemas/governanca.py:725` | `CompartilhamentoInfraestruturaBase` | `ConfigDict(from_attributes=True)` | (12) `ies_cedente_id: str, ies_beneficiaria_id: str, tema_id: str \| None, tipo_infraestrutura: str, descricao_uso: str \| None, qtd_beneficiarios: int, ano: int \| None, evidencia_arquivo_id: UUID \| None, id: UUID, rede_id: str, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 122 | `EstatisticasCompartilhamentoResponse` | `app/schemas/governanca.py:734` | `BaseModel` | `default(ignore)` | (6) `rede_id: str, total_compartilhamentos: int, total_beneficiarios: int, por_tipo: dict[str, int], por_ies_cedente: dict[str, int], por_ies_beneficiaria: dict[str, int]` | `—` |
| 123 | `ParidadeIesComiteItem` | `app/schemas/governanca.py:743` | `BaseModel` | `default(ignore)` | (5) `ies: str, possui_prpg: bool, possui_ri: bool, completo: bool, qtd_membros_ativos: int` | `—` |
| 124 | `ParidadeComiteGestorResponse` | `app/schemas/governanca.py:751` | `BaseModel` | `default(ignore)` | (7) `rede_id: str, total_ies_rede: int, meta_membros_comite_gestor: int, total_membros_ativos: int, paridade_completa: bool, detalhes_por_ies: list[ParidadeIesComiteItem], pendencias: list[str]` | `—` |
| 125 | `ParceiroNaoAcademicoBase` | `app/schemas/impacto.py:44` | `BaseModel` | `default(ignore)` | (14) `instituicao_id: str, tema_id: str, nome_entidade: str, tipo_entidade: TipoEntidadeNaoAcademicaEnum, eixos_atuacao: list[EixoAtuacaoD7Enum], justificativa: str, data_inicio: date \| None, data_fim: date \| None, status: str \| None, pais: str \| None, is_internacional: bool, instrumento_formalizacao: str \| None, ano: int \| None, arquivo_id: UUID \| None` | `_vazio_para_none (field_validator('data_inicio', 'data_fim', 'ano', 'arquivo_id', 'instrumento_formalizacao', 'pais', mode='before'), classmethod), normalizar_tipo_entidade (field_validator('tipo_entidade', mode='before'), classmethod), validar_datas_parceria (model_validator(mode='after'))` |
| 126 | `ParceiroNaoAcademicoCreate` | `app/schemas/impacto.py:111` | `ParceiroNaoAcademicoBase` | `default(ignore)` | (14) `instituicao_id: str, tema_id: str, nome_entidade: str, tipo_entidade: TipoEntidadeNaoAcademicaEnum, eixos_atuacao: list[EixoAtuacaoD7Enum], justificativa: str, data_inicio: date \| None, data_fim: date \| None, status: str \| None, pais: str \| None, is_internacional: bool, instrumento_formalizacao: str \| None, ano: int \| None, arquivo_id: UUID \| None` | `—` |
| 127 | `ParceiroNaoAcademicoUpdate` | `app/schemas/impacto.py:115` | `BaseModel` | `default(ignore)` | (14) `instituicao_id: str \| None, tema_id: str \| None, nome_entidade: str \| None, tipo_entidade: TipoEntidadeNaoAcademicaEnum \| None, eixos_atuacao: list[EixoAtuacaoD7Enum] \| None, justificativa: str \| None, data_inicio: date \| None, data_fim: date \| None, status: str \| None, pais: str \| None, is_internacional: bool \| None, instrumento_formalizacao: str \| None, ano: int \| None, arquivo_id: UUID \| None` | `_vazio_para_none_upd (field_validator('data_inicio', 'data_fim', 'ano', 'arquivo_id', 'instrumento_formalizacao', 'pais', 'tipo_entidade', mode='before'), classmethod), normalizar_tipo_entidade_upd (field_validator('tipo_entidade', mode='before'), classmethod), validar_datas_parceria_upd (model_validator(mode='after'))` |
| 128 | `ParceiroNaoAcademicoResponse` | `app/schemas/impacto.py:162` | `ParceiroNaoAcademicoBase` | `ConfigDict(from_attributes=True)` | (18) `instituicao_id: str, tema_id: str, nome_entidade: str, tipo_entidade: TipoEntidadeNaoAcademicaEnum, eixos_atuacao: list[EixoAtuacaoD7Enum], justificativa: str, data_inicio: date \| None, data_fim: date \| None, status: str \| None, pais: str \| None, is_internacional: bool, instrumento_formalizacao: str \| None, ano: int \| None, arquivo_id: UUID \| None, id: UUID, rede_id: str, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 129 | `ProducaoImpactoSociedadeBase` | `app/schemas/impacto.py:174` | `BaseModel` | `ConfigDict(extra='ignore')` | (10) `instituicao_id: str, tema_id: str \| None, titulo: str, impacto_gerado: str \| None, nome_parceiro: str \| None, parceiro_id: UUID \| None, tipo_producao: str \| None, ano: int \| None, autores: str \| None, arquivo_id: UUID \| None` | `_vazio_para_none_prod_imp (field_validator('tema_id', 'impacto_gerado', 'nome_parceiro', 'parceiro_id', 'tipo_producao', 'ano', 'autores', 'arquivo_id', mode='before'), classmethod)` |
| 130 | `ProducaoImpactoSociedadeCreate` | `app/schemas/impacto.py:219` | `ProducaoImpactoSociedadeBase` | `default(ignore)` | (10) `instituicao_id: str, tema_id: str \| None, titulo: str, impacto_gerado: str \| None, nome_parceiro: str \| None, parceiro_id: UUID \| None, tipo_producao: str \| None, ano: int \| None, autores: str \| None, arquivo_id: UUID \| None` | `—` |
| 131 | `ProducaoImpactoSociedadeUpdate` | `app/schemas/impacto.py:223` | `BaseModel` | `ConfigDict(extra='ignore')` | (10) `instituicao_id: str \| None, tema_id: str \| None, titulo: str \| None, impacto_gerado: str \| None, nome_parceiro: str \| None, parceiro_id: UUID \| None, tipo_producao: str \| None, ano: int \| None, autores: str \| None, arquivo_id: UUID \| None` | `_vazio_para_none_prod_imp_upd (field_validator('tema_id', 'impacto_gerado', 'nome_parceiro', 'parceiro_id', 'tipo_producao', 'ano', 'autores', 'arquivo_id', mode='before'), classmethod)` |
| 132 | `ProducaoImpactoSociedadeResponse` | `app/schemas/impacto.py:255` | `ProducaoImpactoSociedadeBase` | `ConfigDict(from_attributes=True)` | (14) `instituicao_id: str, tema_id: str \| None, titulo: str, impacto_gerado: str \| None, nome_parceiro: str \| None, parceiro_id: UUID \| None, tipo_producao: str \| None, ano: int \| None, autores: str \| None, arquivo_id: UUID \| None, id: UUID, rede_id: str, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 133 | `IesImpactoItem` | `app/schemas/impacto.py:264` | `BaseModel` | `default(ignore)` | (2) `instituicao_id: str, total_cadastradas: int` | `—` |
| 134 | `ConsolidadoImpactoResponse` | `app/schemas/impacto.py:269` | `BaseModel` | `default(ignore)` | (6) `rede_id: str, total_producoes_cadastradas: int, total_ies_ativas: int, por_ies: list[IesImpactoItem], total_parceiros_nao_academicos: int, parceiros_por_tipo: dict[str, int]` | `—` |
| 135 | `DimensaoIndicadorBase` | `app/schemas/indicadores.py:15` | `BaseModel` | `default(ignore)` | (23) `dim: int, nome: str, valor: float \| None, meta: float \| None, label: str \| None, ies: str \| None, ppg: str \| None, data_inicio: date \| None, atualizado_por: str \| None, fonte_auto: str \| None, tipo: str \| None, unidade: str \| None, proxima: date \| None, observacao: str \| None, periodo_referencia: str \| None, plano_acao_id: UUID \| None, tema_id: str \| None, marco_ano_avaliacao: str \| None, situacao_atual_qualitativa: str \| None, meta_intermediaria_texto: str \| None, meta_final_texto: str \| None, arquivo_id: UUID \| None, fase_projeto: str \| None` | `validar_estrutura_meta_por_tipo (model_validator(mode='after'))` |
| 136 | `DimensaoIndicadorCreate` | `app/schemas/indicadores.py:59` | `DimensaoIndicadorBase` | `default(ignore)` | (23) `dim: int, nome: str, valor: float \| None, meta: float \| None, label: str \| None, ies: str \| None, ppg: str \| None, data_inicio: date \| None, atualizado_por: str \| None, fonte_auto: str \| None, tipo: str \| None, unidade: str \| None, proxima: date \| None, observacao: str \| None, periodo_referencia: str \| None, plano_acao_id: UUID \| None, tema_id: str \| None, marco_ano_avaliacao: str \| None, situacao_atual_qualitativa: str \| None, meta_intermediaria_texto: str \| None, meta_final_texto: str \| None, arquivo_id: UUID \| None, fase_projeto: str \| None` | `validar_estrutura_meta_por_tipo_create (model_validator(mode='after'))` |
| 137 | `DimensaoIndicadorUpdate` | `app/schemas/indicadores.py:79` | `BaseModel` | `default(ignore)` | (20) `valor: float \| None, meta: float \| None, label: str \| None, ies: str \| None, ppg: str \| None, atualizado_por: str \| None, fonte_auto: str \| None, tipo: str \| None, unidade: str \| None, proxima: date \| None, observacao: str \| None, periodo_referencia: str \| None, plano_acao_id: UUID \| None, tema_id: str \| None, marco_ano_avaliacao: str \| None, situacao_atual_qualitativa: str \| None, meta_intermediaria_texto: str \| None, meta_final_texto: str \| None, arquivo_id: UUID \| None, fase_projeto: str \| None` | `validar_estrutura_meta_por_tipo (model_validator(mode='after'))` |
| 138 | `DimensaoIndicadorResponse` | `app/schemas/indicadores.py:117` | `DimensaoIndicadorBase` | `ConfigDict(from_attributes=True)` | (29) `dim: int, nome: str, valor: float \| None, meta: float \| None, label: str \| None, ies: str \| None, ppg: str \| None, data_inicio: date \| None, atualizado_por: str \| None, fonte_auto: str \| None, tipo: str \| None, unidade: str \| None, proxima: date \| None, observacao: str \| None, periodo_referencia: str \| None, plano_acao_id: UUID \| None, tema_id: str \| None, marco_ano_avaliacao: str \| None, situacao_atual_qualitativa: str \| None, meta_intermediaria_texto: str \| None, meta_final_texto: str \| None, arquivo_id: UUID \| None, fase_projeto: str \| None, id: UUID, rede_id: str, atualizado_em: date \| None, percentual_atingimento: float \| None, alerta_abaixo_80_porcento: bool, alerta_marco_anos: str \| None` | `calcular_metricas_meta (model_validator(mode='after'))` |
| 139 | `DimensaoBaselineBase` | `app/schemas/indicadores.py:157` | `BaseModel` | `default(ignore)` | (4) `ies: str, label: str \| None, vals: list[int] \| None, ordem: int \| None` | `—` |
| 140 | `DimensaoBaselineCreate` | `app/schemas/indicadores.py:166` | `DimensaoBaselineBase` | `default(ignore)` | (4) `ies: str, label: str \| None, vals: list[int] \| None, ordem: int \| None` | `—` |
| 141 | `DimensaoBaselineUpdate` | `app/schemas/indicadores.py:172` | `BaseModel` | `default(ignore)` | (3) `label: str \| None, vals: list[int] \| None, ordem: int \| None` | `—` |
| 142 | `DimensaoBaselineResponse` | `app/schemas/indicadores.py:180` | `DimensaoBaselineBase` | `ConfigDict(from_attributes=True)` | (6) `ies: str, label: str \| None, vals: list[int] \| None, ordem: int \| None, id: UUID, rede_id: str` | `—` |
| 143 | `DefinirMetaPayload` | `app/schemas/indicadores.py:189` | `BaseModel` | `default(ignore)` | (2) `meta: float, justificativa: str` | `—` |
| 144 | `CoberturaDistribuicaoEquitativaResponse` | `app/schemas/indicadores.py:198` | `BaseModel` | `default(ignore)` | (5) `rede_id: str, ies_sem_beneficiario_missao: list[str], ies_sem_beneficiario_bolsa: list[str], temas_com_ies_descoberta: list[dict], atende_item_14_5: bool` | `—` |
| 145 | `CumprimentoMetasMarcoResponse` | `app/schemas/indicadores.py:208` | `BaseModel` | `default(ignore)` | (8) `rede_id: str, marco: str, metas_estipuladas: int, metas_cumpridas: int, percentual_global: float, atende_80_porcento: bool, metas_nao_cumpridas: list[dict], justificativa_obrigatoria: bool` | `—` |
| 146 | `FiltrosAplicados` | `app/schemas/indicadores.py:224` | `BaseModel` | `default(ignore)` | (3) `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` |
| 147 | `ContagemMarco` | `app/schemas/indicadores.py:230` | `BaseModel` | `default(ignore)` | (2) `total_com_meta: int, abaixo_80: int` | `—` |
| 148 | `IndicadorEmAlertaItem` | `app/schemas/indicadores.py:235` | `BaseModel` | `default(ignore)` | (12) `id: str, dim: int \| None, nome: str \| None, label: str \| None, valor: float, meta: float, percentual_atingimento: float, plano_acao_id: str \| None, tema_id: str \| None, marco_ano_avaliacao: str \| None, alerta_abaixo_80_porcento: bool, alerta_marco_anos: str \| None` | `—` |
| 149 | `ResumoAlertasMetasResponse` | `app/schemas/indicadores.py:250` | `BaseModel` | `default(ignore)` | (7) `rede_id: str, total_indicadores: int, total_com_meta: int, total_abaixo_80: int, percentual_conformidade: float, por_marco: dict[str, ContagemMarco], indicadores_em_alerta: list[IndicadorEmAlertaItem]` | `—` |
| 150 | `AssimetriaRegionalItem` | `app/schemas/indicadores.py:262` | `BaseModel` | `default(ignore)` | (11) `rede_id: str, ies: str, papel: str \| None, regiao: str \| None, uf: str \| None, media_baseline_2017_2024: float, total_producoes: int, total_bolsas_mobilidade: int, total_acordos: int, media_atingimento_metas: float, delta_evolucao_baseline: float` | `—` |
| 151 | `ConsolidadoTemaItem` | `app/schemas/indicadores.py:276` | `BaseModel` | `default(ignore)` | (12) `rede_id: str, tema_nome: str, numero: int \| None, total_acoes: int, progresso_medio_acoes: float, orcamento_aprovado: float, orcamento_executado: float, total_producoes: int, total_destaques: int, total_bolsas_mobilidade: int, total_acordos_cooperacao: int, total_entregas_impacto: int` | `—` |
| 152 | `DimensoesAnexoIII` | `app/schemas/indicadores.py:291` | `BaseModel` | `default(ignore)` | (7) `D1_governanca: dict[str, int], D2_cooperacao: dict[str, int], D3_curriculo_ioc: dict[str, int], D4_em_casa_iah: dict[str, int], D5_mobilidade: dict[str, int], D6_producao_intelectual: dict[str, int], D7_setor_nao_academico: dict[str, int]` | `—` |
| 153 | `ResumoDimensoesResponse` | `app/schemas/indicadores.py:303` | `BaseModel` | `default(ignore)` | (4) `rede_id: str, filtros: FiltrosAplicados, dimensoes: DimensoesAnexoIII, regra_80_porcento: ResumoAlertasMetasResponse` | `—` |
| 154 | `PainelConsolidadoResponse` | `app/schemas/indicadores.py:310` | `BaseModel` | `default(ignore)` | (8) `rede_id: str, filtros: FiltrosAplicados, financeiro: dict, contrapartidas_gaia: dict \| list \| None, metas_80: ResumoAlertasMetasResponse, por_tema: list[ConsolidadoTemaItem], assimetrias_regionais: list[AssimetriaRegionalItem], dimensoes: DimensoesAnexoIII` | `—` |
| 155 | `AgregadoOdsPoliticaItem` | `app/schemas/indicadores.py:321` | `BaseModel` | `default(ignore)` | (4) `codigo: str, total_temas: int, total_acoes: int, progresso_medio: float` | `—` |
| 156 | `AgregadoOdsPoliticaResponse` | `app/schemas/indicadores.py:328` | `BaseModel` | `default(ignore)` | (3) `rede_id: str, eixo: str, itens: list[AgregadoOdsPoliticaItem]` | `—` |
| 157 | `MembroRedeItem` | `app/schemas/membros.py:60` | `BaseModel` | `ConfigDict(extra='ignore')` | (18) `id: str, email: str \| None, nome: str \| None, papel: str \| None, funcao_rede: str \| None, cargo: str \| None, ies: str \| None, ies_origem: str \| None, tema_id: str \| None, projeto_id: str \| None, ppg: str \| None, lattes: str \| None, orcid: str \| None, status: str \| None, ativo: bool \| None, data_inicio: str \| None, data_fim: str \| None, atualizado_em: str \| None` | `—` |
| 158 | `CadastrarMembroPayload` | `app/schemas/membros.py:95` | `BaseModel` | `default(ignore)` | (16) `rede: str, email: str, papel: str, funcao_rede: str \| None, nome: str \| None, cpf: str \| None, cargo: str \| None, lattes: str \| None, orcid: str \| None, ies_origem: str \| None, tema_id: str \| None, projeto_id: str \| None, ppg: str \| None, data_inicio: str \| None, documento: dict[str, Any] \| str \| UUID \| list[str \| UUID] \| None, documento_id: str \| UUID \| list[str \| UUID] \| None` | `_validar_cpf (field_validator('cpf'), classmethod), _validar_email (field_validator('email'), classmethod)` |
| 159 | `AlterarMembroPayload` | `app/schemas/membros.py:129` | `BaseModel` | `default(ignore)` | (17) `rede: str, email: str, uid: str \| None, nome: str \| None, papel: str \| None, funcao_rede: str \| None, cpf: str \| None, cargo: str \| None, lattes: str \| None, orcid: str \| None, ies_origem: str \| None, tema_id: str \| None, projeto_id: str \| None, ppg: str \| None, data_inicio: str \| None, documento: dict[str, Any] \| str \| UUID \| list[str \| UUID] \| None, documento_id: str \| UUID \| list[str \| UUID] \| None` | `_validar_cpf (field_validator('cpf'), classmethod), _validar_email (field_validator('email'), classmethod)` |
| 160 | `DesativarMembroPayload` | `app/schemas/membros.py:164` | `BaseModel` | `default(ignore)` | (5) `rede: str, email: str \| None, uid: str \| None, motivo_saida: str, data_fim: str \| None` | `_validar_email (field_validator('email'), classmethod)` |
| 161 | `ReenviarConvitePayload` | `app/schemas/membros.py:179` | `BaseModel` | `default(ignore)` | (2) `rede: str, email: str` | `_validar_email (field_validator('email'), classmethod)` |
| 162 | `SolicitarComiteGestorPayload` | `app/schemas/membros.py:192` | `BaseModel` | `default(ignore)` | (8) `rede: str, email: str, nome: str, ies: str \| None, cargo: str \| None, papel: str \| None, documento: dict[str, Any] \| str \| UUID \| list[str \| UUID] \| None, documento_id: str \| UUID \| list[str \| UUID] \| None` | `_validar_email (field_validator('email'), classmethod)` |
| 163 | `DescartarSolicitacaoPayload` | `app/schemas/membros.py:213` | `BaseModel` | `default(ignore)` | (2) `rede: str, id: str` | `—` |
| 164 | `HashCpfPayload` | `app/schemas/membros.py:218` | `BaseModel` | `default(ignore)` | (1) `cpf: str` | `_validar_cpf (field_validator('cpf'), classmethod)` |
| 165 | `HashCpfResponse` | `app/schemas/membros.py:230` | `BaseModel` | `default(ignore)` | (2) `hash: str, ultimos2: str` | `—` |
| 166 | `MeusDadosPayload` | `app/schemas/membros.py:284` | `BaseModel` | `default(ignore)` | (41) `nome: str, cargo: str \| None, ppg: str \| None, lattes: str \| None, orcid: str \| None, cpf: str \| None, passaporte: str \| None, data_nascimento: date \| None, telefone: str \| None, nacionalidade: str \| None, pais_residencia: str \| None, instituicao_exterior: str \| None, endereco_brasil: str \| None, cep_brasil: str \| None, cidade_brasil: str \| None, uf_brasil: str \| None, endereco_exterior: str \| None, endereco_profissional: str \| None, data_titulacao_doutorado: str \| None, vinculo: str \| None, regime_vinculo: str \| None, aposentado: bool \| None, situacao_migratoria: str \| None, servidor_publico: bool \| None, afastamento_dou_publicado: bool \| None, procurador_nome: str \| None, procurador_documento: str \| None, procuracao_arquivo_id: UUID \| None, genero: str \| None, raca_cor: str \| None, pcd: str \| None, faixa_socioeconomica: str \| None, banco: str \| None, agencia: str \| None, conta: str \| None, tipo_conta_bancaria: str \| None, beneficiario_acoes_afirmativas: bool \| None, carta_anuencia_brasil_arquivo_id: UUID \| None, carta_anuencia_exterior_arquivo_id: UUID \| None, aceite_domicilio_eletronico: bool \| None, consentimento_lgpd: bool \| None` | `_parse_nasc (field_validator('data_nascimento', mode='before'), classmethod), _limpar_vazio (field_validator('cargo', 'ppg', 'lattes', 'orcid', 'passaporte', 'telefone', 'nacionalidade', 'pais_residencia', 'instituicao_exterior', 'endereco_brasil', 'cep_brasil', 'cidade_brasil', 'uf_brasil', 'endereco_exterior', 'endereco_profissional', 'data_titulacao_doutorado', 'vinculo', 'regime_vinculo', 'situacao_migratoria', 'procurador_nome', 'procurador_documento', 'procuracao_arquivo_id', 'genero', 'raca_cor', 'pcd', 'faixa_socioeconomica', 'banco', 'agencia', 'conta', 'tipo_conta_bancaria', 'carta_anuencia_brasil_arquivo_id', 'carta_anuencia_exterior_arquivo_id', mode='before'), classmethod), _validar_cpf_meus_dados (field_validator('cpf', mode='before'), classmethod), _normalizar_data_titulacao (field_validator('data_titulacao_doutorado', mode='before'), classmethod), _normalizar_cep (field_validator('cep_brasil'), classmethod), _normalizar_uf (field_validator('uf_brasil'), classmethod), _validar_vinculo (field_validator('vinculo'), classmethod), _validar_regime_vinculo (field_validator('regime_vinculo'), classmethod), _validar_genero (field_validator('genero'), classmethod), _validar_raca_cor (field_validator('raca_cor'), classmethod), _validar_faixa_socio (field_validator('faixa_socioeconomica'), classmethod), _validar_tipo_conta (field_validator('tipo_conta_bancaria'), classmethod), _validar_situacao_migratoria (field_validator('situacao_migratoria'), classmethod), _validar_pcd (field_validator('pcd'), classmethod)` |
| 167 | `MembroResponse` | `app/schemas/membros.py:493` | `BaseModel` | `default(ignore)` | (4) `ok: bool, uid: str \| None, id: str \| None, mensagem: str` | `—` |
| 168 | `DiagnosticoMobilidadeBase` | `app/schemas/mobilidade.py:106` | `BaseModel` | `default(ignore)` | (15) `instituicao_id: str, continente: str \| None, tipo_fluxo: str, modalidade: str, qtd_bolsas: int, ano_referencia: int \| None, tema_id: str \| None, categoria_beneficiario: str \| None, agencia_fomento: str \| None, com_acordo: bool \| None, is_brics: bool \| None, formato: str \| None, mantenedora: str \| None, pais: str \| None, arquivo_id: UUID \| None` | `validar_formato (field_validator('formato'), classmethod), normalizar_continente (field_validator('continente'), classmethod), normalizar_fluxo (field_validator('tipo_fluxo'), classmethod), derivar_brics_de_continente_e_pais (model_validator(mode='after'))` |
| 169 | `DiagnosticoMobilidadeCreate` | `app/schemas/mobilidade.py:203` | `DiagnosticoMobilidadeBase` | `default(ignore)` | (15) `instituicao_id: str, continente: str \| None, tipo_fluxo: str, modalidade: str, qtd_bolsas: int, ano_referencia: int \| None, tema_id: str \| None, categoria_beneficiario: str \| None, agencia_fomento: str \| None, com_acordo: bool \| None, is_brics: bool \| None, formato: str \| None, mantenedora: str \| None, pais: str \| None, arquivo_id: UUID \| None` | `—` |
| 170 | `DiagnosticoMobilidadeUpdate` | `app/schemas/mobilidade.py:209` | `BaseModel` | `default(ignore)` | (13) `instituicao_id: str \| None, continente: str \| None, tipo_fluxo: str \| None, modalidade: str \| None, qtd_bolsas: int \| None, ano_referencia: int \| None, tema_id: str \| None, categoria_beneficiario: str \| None, agencia_fomento: str \| None, com_acordo: bool \| None, pais: str \| None, formato: str \| None, arquivo_id: UUID \| None` | `validar_formato_upd (field_validator('formato'), classmethod), normalizar_continente_upd (field_validator('continente'), classmethod), normalizar_fluxo_upd (field_validator('tipo_fluxo'), classmethod)` |
| 171 | `DiagnosticoMobilidadeResponse` | `app/schemas/mobilidade.py:246` | `DiagnosticoMobilidadeBase` | `ConfigDict(from_attributes=True)` | (19) `instituicao_id: str, continente: str \| None, tipo_fluxo: str, modalidade: str, qtd_bolsas: int, ano_referencia: int \| None, tema_id: str \| None, categoria_beneficiario: str \| None, agencia_fomento: str \| None, com_acordo: bool \| None, is_brics: bool \| None, formato: str \| None, mantenedora: str \| None, pais: str \| None, arquivo_id: UUID \| None, id: UUID, rede_id: str, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 172 | `ResumoDiagnosticoMobilidadeResponse` | `app/schemas/mobilidade.py:257` | `BaseModel` | `default(ignore)` | (7) `rede_id: str, total_bolsas: int, total_in: int, total_out: int, por_continente: dict[str, int], por_modalidade: dict[str, int], total_brics: int` | `—` |
| 173 | `BolsaMobilidadeBase` | `app/schemas/mobilidade.py:493` | `BaseModel` | `default(ignore)` | (49) `instituicao_id: str, beneficiario_id: str \| None, beneficiario_nome: str \| None, modalidade: str, duracao_meses: float \| None, duracao_dias: int \| None, tipo_fluxo: str, pais_destino: str \| None, pais_origem: str \| None, continente: str \| None, is_brics: bool \| None, com_acordo: bool, acordo_id: UUID \| None, categoria_beneficiario: str \| None, ppg_id: str \| None, fonte_recurso: str \| None, data_inicio: date \| None, data_fim: date \| None, status: str \| None, janela: str \| None, situacao_selecao: str \| None, valor_mensal: float \| None, valor_mensalidade: float \| None, valor_auxilio_deslocamento: float \| None, valor_auxilio_instalacao: float \| None, valor_seguro_saude: float \| None, valor_adicional_localidade: float \| None, is_cidade_alto_custo: bool \| None, moeda: str \| None, taxa_conversao: float \| None, valor_total_concessao: float \| None, qtd_periodos_fracionamento: int \| None, duracao_acumulada_meses: float \| None, bolsa_origem_id: UUID \| None, data_retorno_brasil: date \| None, intersticio_inicio: date \| None, intersticio_fim: date \| None, declaracao_nao_acumulacao: bool \| None, declaracao_ausencia_parentesco: bool \| None, data_suspensao: date \| None, data_retomada: date \| None, motivo_suspensao: str \| None, edital_interno_id: UUID \| None, formato: str \| None, tema_id: str \| None, projeto_id: str \| None, ano: int \| None, arquivo_id: UUID \| None, origem_registro: Literal['SISTEMA_PEDIDOS', 'MANUAL_EXTERNO']` | `mapear_aliases_frontend (model_validator(mode='before'), classmethod), normalizar_janela_bolsa (field_validator('janela'), classmethod), normalizar_situacao_selecao_bolsa (field_validator('situacao_selecao'), classmethod), normalizar_formato_bolsa (field_validator('formato'), classmethod), normalizar_mod (field_validator('modalidade'), classmethod), normalizar_fluxo_bolsa (field_validator('tipo_fluxo'), classmethod), validar_datas_e_ano (model_validator(mode='after')), derivar_continente_brics (model_validator(mode='after')), validar_duracao_modalidade (model_validator(mode='after')), calcular_valor_total_anexos_vi_vii (model_validator(mode='after')), validar_fracionamento_pvb (model_validator(mode='after')), validar_renovacao_36_meses (model_validator(mode='after')), calcular_intersticio (model_validator(mode='after')), validar_retorno_60_dias (model_validator(mode='after'))` |
| 174 | `BolsaMobilidadeCreate` | `app/schemas/mobilidade.py:740` | `BolsaMobilidadeBase` | `default(ignore)` | (55) `instituicao_id: str, beneficiario_id: str \| None, beneficiario_nome: str, modalidade: str, duracao_meses: float \| None, duracao_dias: int \| None, tipo_fluxo: str, pais_destino: str \| None, pais_origem: str \| None, continente: str \| None, is_brics: bool \| None, com_acordo: bool, acordo_id: UUID \| None, categoria_beneficiario: str \| None, ppg_id: str \| None, fonte_recurso: str \| None, data_inicio: date \| None, data_fim: date \| None, status: str \| None, janela: str \| None, situacao_selecao: str \| None, valor_mensal: float \| None, valor_mensalidade: float \| None, valor_auxilio_deslocamento: float \| None, valor_auxilio_instalacao: float \| None, valor_seguro_saude: float \| None, valor_adicional_localidade: float \| None, is_cidade_alto_custo: bool \| None, moeda: str \| None, taxa_conversao: float \| None, valor_total_concessao: float \| None, qtd_periodos_fracionamento: int \| None, duracao_acumulada_meses: float \| None, bolsa_origem_id: UUID \| None, data_retorno_brasil: date \| None, intersticio_inicio: date \| None, intersticio_fim: date \| None, declaracao_nao_acumulacao: bool \| None, declaracao_ausencia_parentesco: bool \| None, data_suspensao: date \| None, data_retomada: date \| None, motivo_suspensao: str \| None, edital_interno_id: UUID \| None, formato: str \| None, tema_id: str \| None, projeto_id: str \| None, ano: int \| None, arquivo_id: UUID \| None, origem_registro: Literal['SISTEMA_PEDIDOS', 'MANUAL_EXTERNO'], beneficiario_email: str \| None, beneficiario_documento: str \| None, beneficiario_lattes: str \| None, beneficiario_orcid: str \| None, justificativa_indicacao: str \| None, anexos: list[UUID \| dict[str, Any]] \| None` | `normalizar_dados_indicacao (model_validator(mode='before'), classmethod), validar_email_indicacao (field_validator('beneficiario_email'), classmethod)` |
| 175 | `BolsaMobilidadeUpdate` | `app/schemas/mobilidade.py:797` | `BaseModel` | `default(ignore)` | (48) `instituicao_id: str \| None, beneficiario_id: str \| None, beneficiario_nome: str \| None, modalidade: str \| None, duracao_meses: float \| None, duracao_dias: int \| None, tipo_fluxo: str \| None, pais_destino: str \| None, pais_origem: str \| None, com_acordo: bool \| None, acordo_id: UUID \| None, categoria_beneficiario: str \| None, ppg_id: str \| None, fonte_recurso: str \| None, data_inicio: date \| None, data_fim: date \| None, status: str \| None, janela: str \| None, situacao_selecao: str \| None, anexos: list[UUID \| dict[str, Any]] \| None, valor_mensal: float \| None, valor_mensalidade: float \| None, valor_auxilio_deslocamento: float \| None, valor_auxilio_instalacao: float \| None, valor_seguro_saude: float \| None, valor_adicional_localidade: float \| None, is_cidade_alto_custo: bool \| None, moeda: str \| None, taxa_conversao: float \| None, valor_total_concessao: float \| None, qtd_periodos_fracionamento: int \| None, duracao_acumulada_meses: float \| None, bolsa_origem_id: UUID \| None, data_retorno_brasil: date \| None, intersticio_inicio: date \| None, intersticio_fim: date \| None, declaracao_nao_acumulacao: bool \| None, declaracao_ausencia_parentesco: bool \| None, data_suspensao: date \| None, data_retomada: date \| None, motivo_suspensao: str \| None, edital_interno_id: UUID \| None, formato: str \| None, tema_id: str \| None, projeto_id: str \| None, ano: int \| None, arquivo_id: UUID \| None, origem_registro: Literal['SISTEMA_PEDIDOS', 'MANUAL_EXTERNO'] \| None` | `mapear_aliases_frontend (model_validator(mode='before'), classmethod), normalizar_janela_upd (field_validator('janela'), classmethod), normalizar_situacao_selecao_upd (field_validator('situacao_selecao'), classmethod), normalizar_formato_upd (field_validator('formato'), classmethod), normalizar_mod_upd (field_validator('modalidade'), classmethod), validar_datas_e_duracao_update (model_validator(mode='after')), normalizar_fluxo_upd (field_validator('tipo_fluxo'), classmethod)` |
| 176 | `BolsaMobilidadeResponse` | `app/schemas/mobilidade.py:951` | `BolsaMobilidadeBase` | `ConfigDict(from_attributes=True)` | (53) `instituicao_id: str, beneficiario_id: str \| None, beneficiario_nome: str \| None, modalidade: str, duracao_meses: float \| None, duracao_dias: int \| None, tipo_fluxo: str, pais_destino: str \| None, pais_origem: str \| None, continente: str \| None, is_brics: bool \| None, com_acordo: bool, acordo_id: UUID \| None, categoria_beneficiario: str \| None, ppg_id: str \| None, fonte_recurso: str \| None, data_inicio: date \| None, data_fim: date \| None, status: str \| None, janela: str \| None, situacao_selecao: str \| None, valor_mensal: float \| None, valor_mensalidade: float \| None, valor_auxilio_deslocamento: float \| None, valor_auxilio_instalacao: float \| None, valor_seguro_saude: float \| None, valor_adicional_localidade: float \| None, is_cidade_alto_custo: bool \| None, moeda: str \| None, taxa_conversao: float \| None, valor_total_concessao: float \| None, qtd_periodos_fracionamento: int \| None, duracao_acumulada_meses: float \| None, bolsa_origem_id: UUID \| None, data_retorno_brasil: date \| None, intersticio_inicio: date \| None, intersticio_fim: date \| None, declaracao_nao_acumulacao: bool \| None, declaracao_ausencia_parentesco: bool \| None, data_suspensao: date \| None, data_retomada: date \| None, motivo_suspensao: str \| None, edital_interno_id: UUID \| None, formato: str \| None, tema_id: str \| None, projeto_id: str \| None, ano: int \| None, arquivo_id: UUID \| None, origem_registro: Literal['SISTEMA_PEDIDOS', 'MANUAL_EXTERNO'], id: UUID, rede_id: str, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 177 | `EstatisticasBolsasResponse` | `app/schemas/mobilidade.py:962` | `BaseModel` | `default(ignore)` | (6) `rede_id: str, total_bolsas: int, por_tipo_fluxo: dict[str, int], por_modalidade: dict[str, int], por_status: dict[str, int], por_instituicao: dict[str, int]` | `—` |
| 178 | `MissaoTrabalhoBase` | `app/schemas/mobilidade.py:1028` | `BaseModel` | `default(ignore)` | (37) `titulo: str, descricao: str \| None, membro_nome: str \| None, pais_destino: str, continente: str \| None, is_brics: bool \| None, duracao_dias: int, auxilio_deslocamento: bool, seguro_viagem: bool, instituicao_id: str \| None, tema_id: str \| None, projeto_id: str \| None, data_inicio: date \| None, data_fim: date \| None, valor_total: float \| None, categoria_membro: str \| None, tipo_missao: str \| None, com_acordo: bool, acordo_id: UUID \| None, valor_passagens: float \| None, valor_diarias: float \| None, valor_seguro: float \| None, diarias_equivalentes_auxpe: float \| None, ano: int \| None, arquivo_id: UUID \| None, tipo_fluxo: str, pais_origem: str \| None, grupo_pais_portaria_132: str \| None, valor_diaria_unitario: float \| None, moeda_diaria: str \| None, qtd_diarias: float \| None, fonte_recurso: str \| None, recebe_diaria_outra_fonte: bool, membro_comite_id: UUID \| None, beneficiario_id: UUID \| None, declaracao_ausencia_parentesco: bool \| None, origem_registro: Literal['SISTEMA_PEDIDOS', 'MANUAL_EXTERNO']` | `validar_duracao_missao (field_validator('duracao_dias'), classmethod), derivar_continente_brics (model_validator(mode='after')), validar_regras_auxpe_missao (model_validator(mode='after')), validar_nivel_alocacao_exclusivo (model_validator(mode='after')), validar_grupo_pais_e_teto_diaria (model_validator(mode='after')), vedar_missao_nacional_com_recurso_capes (model_validator(mode='after')), validar_beneficiario_e_membro_comite (model_validator(mode='after'))` |
| 179 | `MissaoTrabalhoCreate` | `app/schemas/mobilidade.py:1174` | `MissaoTrabalhoBase` | `default(ignore)` | (37) `titulo: str, descricao: str \| None, membro_nome: str, pais_destino: str, continente: str \| None, is_brics: bool \| None, duracao_dias: int, auxilio_deslocamento: bool, seguro_viagem: bool, instituicao_id: str \| None, tema_id: str \| None, projeto_id: str \| None, data_inicio: date \| None, data_fim: date \| None, valor_total: float \| None, categoria_membro: str \| None, tipo_missao: str \| None, com_acordo: bool, acordo_id: UUID \| None, valor_passagens: float \| None, valor_diarias: float \| None, valor_seguro: float \| None, diarias_equivalentes_auxpe: float \| None, ano: int \| None, arquivo_id: UUID \| None, tipo_fluxo: str, pais_origem: str \| None, grupo_pais_portaria_132: str \| None, valor_diaria_unitario: float \| None, moeda_diaria: str \| None, qtd_diarias: float \| None, fonte_recurso: str \| None, recebe_diaria_outra_fonte: bool, membro_comite_id: UUID \| None, beneficiario_id: UUID \| None, declaracao_ausencia_parentesco: bool \| None, origem_registro: Literal['SISTEMA_PEDIDOS', 'MANUAL_EXTERNO']` | `—` |
| 180 | `MissaoTrabalhoUpdate` | `app/schemas/mobilidade.py:1184` | `BaseModel` | `default(ignore)` | (35) `titulo: str \| None, descricao: str \| None, membro_nome: str \| None, pais_destino: str \| None, pais_origem: str \| None, tipo_fluxo: str \| None, grupo_pais_portaria_132: str \| None, valor_diaria_unitario: float \| None, moeda_diaria: str \| None, qtd_diarias: float \| None, fonte_recurso: str \| None, recebe_diaria_outra_fonte: bool \| None, membro_comite_id: UUID \| None, beneficiario_id: UUID \| None, declaracao_ausencia_parentesco: bool \| None, duracao_dias: int \| None, auxilio_deslocamento: bool \| None, seguro_viagem: bool \| None, instituicao_id: str \| None, tema_id: str \| None, projeto_id: str \| None, data_inicio: date \| None, data_fim: date \| None, valor_total: float \| None, categoria_membro: str \| None, tipo_missao: str \| None, com_acordo: bool \| None, acordo_id: UUID \| None, valor_passagens: float \| None, valor_diarias: float \| None, valor_seguro: float \| None, diarias_equivalentes_auxpe: float \| None, ano: int \| None, arquivo_id: UUID \| None, origem_registro: Literal['SISTEMA_PEDIDOS', 'MANUAL_EXTERNO'] \| None` | `validar_duracao_missao_upd (field_validator('duracao_dias'), classmethod), validar_regras_auxpe_missao (model_validator(mode='after')), validar_nivel_alocacao_exclusivo (model_validator(mode='after'))` |
| 181 | `MissaoTrabalhoResponse` | `app/schemas/mobilidade.py:1276` | `MissaoTrabalhoBase` | `ConfigDict(from_attributes=True)` | (42) `titulo: str, descricao: str \| None, membro_nome: str \| None, pais_destino: str, continente: str \| None, is_brics: bool \| None, duracao_dias: int, auxilio_deslocamento: bool, seguro_viagem: bool, instituicao_id: str \| None, tema_id: str \| None, projeto_id: str \| None, data_inicio: date \| None, data_fim: date \| None, valor_total: float \| None, categoria_membro: str \| None, tipo_missao: str \| None, com_acordo: bool, acordo_id: UUID \| None, valor_passagens: float \| None, valor_diarias: float \| None, valor_seguro: float \| None, diarias_equivalentes_auxpe: float \| None, ano: int \| None, arquivo_id: UUID \| None, tipo_fluxo: str, pais_origem: str \| None, grupo_pais_portaria_132: str \| None, valor_diaria_unitario: float \| None, moeda_diaria: str \| None, qtd_diarias: float \| None, fonte_recurso: str \| None, recebe_diaria_outra_fonte: bool, membro_comite_id: UUID \| None, beneficiario_id: UUID \| None, declaracao_ausencia_parentesco: bool \| None, origem_registro: Literal['SISTEMA_PEDIDOS', 'MANUAL_EXTERNO'], id: UUID, rede_id: str, nivel_alocacao: str, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 182 | `EstatisticasMissoesResponse` | `app/schemas/mobilidade.py:1288` | `BaseModel` | `default(ignore)` | (8) `rede_id: str, total_missoes: int, total_dias_em_missao: int, com_auxilio_deslocamento: int, com_seguro_viagem: int, por_nivel: dict[str, int], por_pais_destino: dict[str, int], por_instituicao: dict[str, int]` | `—` |
| 183 | `ItemExecucaoMobilidadeResponse` | `app/schemas/mobilidade.py:1304` | `BaseModel` | `default(ignore)` | (17) `id: str, tipo: str, modalidade: str, item: str \| None, beneficiario_nome: str, instituicao_id: str \| None, tipo_fluxo: str \| None, duracao_meses: float \| None, duracao_dias: int \| None, status: str, valor: float \| None, tema: str \| None, projeto_id: str \| None, origem_registro: str, data_inicio: str \| None, data_fim: str \| None, pais_destino: str \| None` | `—` |
| 184 | `PainelExecucaoMobilidadeResponse` | `app/schemas/mobilidade.py:1336` | `BaseModel` | `default(ignore)` | (11) `rede_id: str, total_pedidos_mobilidade: int, total_bolsas: int, total_missoes: int, valor_total_aprovado: float, por_origem: dict[str, int], por_status: dict[str, int], por_modalidade: dict[str, int], por_tipo_fluxo: dict[str, int], por_instituicao: dict[str, int], itens_em_execucao: list[ItemExecucaoMobilidadeResponse]` | `—` |
| 185 | `EditalInternoBase` | `app/schemas/mobilidade.py:1409` | `BaseModel` | `ConfigDict(extra='ignore')` | (21) `ies_emissora: str \| None, numero: str \| None, titulo: str, tipo_fluxo: str \| None, publico_alvo: str \| None, vagas: int \| None, data_publicacao: date \| None, data_resultado: date \| None, link: str \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None, criterios_merito: str \| None, criterios_inelegibilidade: str \| None, prazo_recurso_dias: int \| None, data_limite_recurso: date \| None, qtd_recursos_interpostos: int \| None, data_resposta_recursos: date \| None, arquivo_decisao_recursos_id: UUID \| None, meios_divulgacao: list[str] \| None, declaracao_lei_15124: bool \| None` | `_vazio_para_none (field_validator('ies_emissora', 'numero', 'tipo_fluxo', 'publico_alvo', 'vagas', 'data_publicacao', 'data_resultado', 'link', 'tema_id', 'ano', 'arquivo_id', 'criterios_merito', 'criterios_inelegibilidade', 'prazo_recurso_dias', 'data_limite_recurso', 'qtd_recursos_interpostos', 'data_resposta_recursos', 'arquivo_decisao_recursos_id', mode='before'), classmethod), _normalizar_publico_alvo (field_validator('publico_alvo', mode='before'), classmethod), _normalizar_fluxo_edital (field_validator('tipo_fluxo'), classmethod), _normalizar_meios (field_validator('meios_divulgacao', mode='before'), classmethod), validar_requisitos_item_16 (model_validator(mode='after'))` |
| 186 | `EditalInternoCreate` | `app/schemas/mobilidade.py:1490` | `EditalInternoBase` | `default(ignore)` | (21) `ies_emissora: str \| None, numero: str \| None, titulo: str, tipo_fluxo: str \| None, publico_alvo: str \| None, vagas: int \| None, data_publicacao: date \| None, data_resultado: date \| None, link: str \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None, criterios_merito: str \| None, criterios_inelegibilidade: str \| None, prazo_recurso_dias: int \| None, data_limite_recurso: date \| None, qtd_recursos_interpostos: int \| None, data_resposta_recursos: date \| None, arquivo_decisao_recursos_id: UUID \| None, meios_divulgacao: list[str] \| None, declaracao_lei_15124: bool \| None` | `exigir_declaracao_lei_15124 (model_validator(mode='after'))` |
| 187 | `EditalInternoUpdate` | `app/schemas/mobilidade.py:1501` | `BaseModel` | `ConfigDict(extra='ignore')` | (21) `ies_emissora: str \| None, numero: str \| None, titulo: str \| None, tipo_fluxo: str \| None, publico_alvo: str \| None, vagas: int \| None, data_publicacao: date \| None, data_resultado: date \| None, link: str \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None, criterios_merito: str \| None, criterios_inelegibilidade: str \| None, prazo_recurso_dias: int \| None, data_limite_recurso: date \| None, qtd_recursos_interpostos: int \| None, data_resposta_recursos: date \| None, arquivo_decisao_recursos_id: UUID \| None, meios_divulgacao: list[str] \| None, declaracao_lei_15124: bool \| None` | `_vazio_para_none_upd (field_validator('ies_emissora', 'numero', 'titulo', 'tipo_fluxo', 'publico_alvo', 'vagas', 'data_publicacao', 'data_resultado', 'link', 'tema_id', 'ano', 'arquivo_id', 'criterios_merito', 'criterios_inelegibilidade', 'prazo_recurso_dias', 'data_limite_recurso', 'qtd_recursos_interpostos', 'data_resposta_recursos', 'arquivo_decisao_recursos_id', mode='before'), classmethod), _normalizar_publico_alvo_upd (field_validator('publico_alvo', mode='before'), classmethod), _normalizar_fluxo_edital_upd (field_validator('tipo_fluxo'), classmethod), _normalizar_meios_upd (field_validator('meios_divulgacao', mode='before'), classmethod), validar_requisitos_item_16 (model_validator(mode='after'))` |
| 188 | `EditalInternoResponse` | `app/schemas/mobilidade.py:1583` | `EditalInternoBase` | `ConfigDict(from_attributes=True)` | (25) `ies_emissora: str \| None, numero: str \| None, titulo: str, tipo_fluxo: str \| None, publico_alvo: str \| None, vagas: int \| None, data_publicacao: date \| None, data_resultado: date \| None, link: str \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None, criterios_merito: str \| None, criterios_inelegibilidade: str \| None, prazo_recurso_dias: int \| None, data_limite_recurso: date \| None, qtd_recursos_interpostos: int \| None, data_resposta_recursos: date \| None, arquivo_decisao_recursos_id: UUID \| None, meios_divulgacao: list[str] \| None, declaracao_lei_15124: bool \| None, id: UUID, rede_id: str, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 189 | `OrcamentoBase` | `app/schemas/orcamento.py:97` | `BaseModel` | `default(ignore)` | (22) `exercicio: int, rubrica: str \| None, fonte: str \| None, fonte_nome: str \| None, coordenador: str \| None, papel: str \| None, aprovado: float \| None, executado: float \| None, solicitado: float \| None, valor_empenhado: float \| None, instrumento_repasse: str \| None, natureza_despesa: str \| None, nivel: str \| None, instituicao_id: str \| None, tema_id: str \| None, projeto_id: str \| None, tema: str \| None, ies: str \| None, tipo_recurso_auxpe: str \| None, vedacao_verificada: bool, missao_parametros: dict[str, Any] \| None, arquivo_id: UUID \| None` | `normalizar_orcamento (model_validator(mode='before'), classmethod), validar_recurso_nivel_exclusivo (model_validator(mode='after'))` |
| 190 | `OrcamentoCreate` | `app/schemas/orcamento.py:215` | `OrcamentoBase` | `default(ignore)` | (27) `exercicio: int, rubrica: str \| None, fonte: str \| None, fonte_nome: str \| None, coordenador: str \| None, papel: str \| None, aprovado: float \| None, executado: float \| None, solicitado: float \| None, valor_empenhado: float \| None, instrumento_repasse: str \| None, natureza_despesa: str \| None, nivel: str \| None, instituicao_id: str \| None, tema_id: str \| None, projeto_id: str \| None, tema: str \| None, ies: str \| None, tipo_recurso_auxpe: str \| None, vedacao_verificada: bool, missao_parametros: dict[str, Any] \| None, arquivo_id: UUID \| None, id: str \| None, permitir_remanejamento: bool \| None, autorizacao_previa_capes_numero: str \| None, autorizacao_previa_capes_data: date \| None, arquivo_autorizacao_id: UUID \| None` | `validar_rubrica_oficial (field_validator('rubrica'), classmethod), validar_instrumento_por_nivel (model_validator(mode='after'))` |
| 191 | `OrcamentoUpdate` | `app/schemas/orcamento.py:259` | `BaseModel` | `default(ignore)` | (22) `rubrica: str \| None, aprovado: float \| None, executado: float \| None, solicitado: float \| None, valor_empenhado: float \| None, fonte_nome: str \| None, instrumento_repasse: str \| None, natureza_despesa: str \| None, coordenador: str \| None, papel: str \| None, nivel: str \| None, instituicao_id: str \| None, tema_id: str \| None, projeto_id: str \| None, tema: str \| None, ies: str \| None, missao_parametros: dict[str, Any] \| None, arquivo_id: UUID \| None, permitir_remanejamento: bool \| None, autorizacao_previa_capes_numero: str \| None, autorizacao_previa_capes_data: date \| None, arquivo_autorizacao_id: UUID \| None` | `validar_rubrica_oficial (field_validator('rubrica'), classmethod), validar_instrumento_por_nivel (model_validator(mode='after'))` |
| 192 | `OrcamentoResponse` | `app/schemas/orcamento.py:307` | `OrcamentoBase` | `ConfigDict(from_attributes=True)` | (24) `exercicio: int, rubrica: str \| None, fonte: str \| None, fonte_nome: str \| None, coordenador: str \| None, papel: str \| None, aprovado: float \| None, executado: float \| None, solicitado: float \| None, valor_empenhado: float \| None, instrumento_repasse: str \| None, natureza_despesa: str \| None, nivel: str \| None, instituicao_id: str \| None, tema_id: str \| None, projeto_id: str \| None, tema: str \| None, ies: str \| None, tipo_recurso_auxpe: str \| None, vedacao_verificada: bool, missao_parametros: dict[str, Any] \| None, arquivo_id: UUID \| None, id: str, rede_id: str` | `—` |
| 193 | `OrcamentoResumo` | `app/schemas/orcamento.py:316` | `BaseModel` | `default(ignore)` | (19) `total_solicitado: float, total_aprovado: float, total_empenhado: float, total_executado: float, total_devolvido: float, saldo_remanescente: float, percentual_executado: float, por_rubrica: dict[str, dict[str, float]], por_exercicio: dict[str, dict[str, float]], total_comite_gestor: float, total_temas_projetos: float, total_fap: float, total_capes: float, porte_agregado: int, teto_anual_rede: float, teto_total_rede: float, percentual_teto_utilizado: float, por_ies: dict[str, dict[str, float]], indice_equidade_ies: float \| None` | `—` |
| 194 | `ParcelaPayload` | `app/schemas/orcamento.py:343` | `BaseModel` | `default(ignore)` | (6) `numero: int, valor: float, data_recebimento: str \| None, liberada: bool \| None, extrato_bancario_parcial: str \| None, relatorio_execucao: str \| None` | `—` |
| 195 | `ItemCronogramaPayload` | `app/schemas/orcamento.py:352` | `BaseModel` | `default(ignore)` | (3) `exercicio: int, valor: float, quantidade_dias: int \| None` | `—` |
| 196 | `VigenciaPayload` | `app/schemas/orcamento.py:358` | `BaseModel` | `default(ignore)` | (2) `inicio: str, fim: str` | `—` |
| 197 | `RegistrarRepassePayload` | `app/schemas/orcamento.py:363` | `BaseModel` | `default(ignore)` | (15) `rede: str, tipo_instrumento: str, numero_processo: str, numero_auxpe: str \| None, ies: str \| None, projeto_id: str \| None, fonte: str \| None, valor_total: float \| None, vigencia: VigenciaPayload, prazo_prestacao_contas: str, parcelas: list[ParcelaPayload] \| None, cronograma_desembolso: list[ItemCronogramaPayload] \| None, situacao: str \| None, anexos_formalizacao: list[str \| UUID \| dict[str, Any]] \| None, motivo: str \| None` | `—` |
| 198 | `FavorecidoPayload` | `app/schemas/orcamento.py:381` | `BaseModel` | `default(ignore)` | (3) `tipo_documento: str, documento: str, nome: str` | `—` |
| 199 | `ComprovantePayload` | `app/schemas/orcamento.py:387` | `BaseModel` | `default(ignore)` | (2) `arquivo_id: UUID \| None, formato: str \| None` | `—` |
| 200 | `RegistrarDespesaPayload` | `app/schemas/orcamento.py:439` | `BaseModel` | `default(ignore)` | (34) `rede: str, repasse_id: str, orcamento_id: str \| None, exercicio: int \| None, fonte: str \| None, nivel: str \| None, rubrica: str \| None, escopo: str \| None, nome: str \| None, ies: str \| None, valor: float, data_despesa: str, favorecido: FavorecidoPayload, numero_comprovante: str, forma_pagamento: str, tipo_despesa: str, subtipo_despesa: str \| None, subrubrica_codigo: str \| None, justificativa_necessidade: str \| None, vedacoes_verificadas: list[str] \| None, titular_conta_documento: str \| None, natureza_despesa: str \| None, descricao: str \| None, comprovante_despesa: ComprovantePayload \| UUID \| list[UUID] \| None, comprovante_despesa_id: UUID \| list[UUID] \| None, comprovante_viagem: dict[str, Any] \| UUID \| list[UUID] \| None, pesquisa_preco: dict[str, Any] \| UUID \| list[UUID] \| None, declaracao_ausencia_parentesco: bool \| None, projeto_id: str \| None, pedido_id: str \| None, sequencia: str \| None, justificativa_exercicio: str \| None, permitir_estouro: bool \| None, justificativa_estouro: str \| None` | `vedar_capital_e_bolsa_em_custeio (model_validator(mode='after')), validar_subrubrica_e_justificativa (model_validator(mode='after')), validar_checklist_vedacoes (model_validator(mode='after')), vedar_transferencia_mesmo_titular (model_validator(mode='after'))` |
| 201 | `CorrigirLancamentoPayload` | `app/schemas/orcamento.py:540` | `BaseModel` | `default(ignore)` | (7) `rede: str, colecao: str, id: str, campos: dict[str, Any] \| None, cancelar: bool \| None, motivo: str, permitir_estouro: bool \| None` | `—` |
| 202 | `CorrigirOrcamentoPayload` | `app/schemas/orcamento.py:550` | `BaseModel` | `ConfigDict(extra='forbid')` | (15) `motivo: str, aprovado: float \| None, solicitado: float \| None, valor_empenhado: float \| None, data_empenho: str \| None, coordenador: str \| None, papel: str \| None, ordem: int \| None, ies_tema: str \| None, projeto_id: str \| None, instrumento_repasse: str \| None, numero_instrumento: str \| None, missao_parametros: dict[str, Any] \| None, natureza_despesa: str \| None, ativa: bool \| None` | `—` |
| 203 | `CorrigirRepassePayload` | `app/schemas/orcamento.py:574` | `BaseModel` | `ConfigDict(extra='forbid')` | (16) `motivo: str, vigencia: dict[str, Any] \| None, prazo_prestacao_contas: str \| None, parcelas: list[dict[str, Any]] \| None, cronograma_desembolso: list[dict[str, Any]] \| None, situacao: str \| None, valor_total: float \| None, numero_auxpe: str \| None, anexos_formalizacao: list[Any] \| None, rendimentos_aplicacao: float \| None, prorrogacao: dict[str, Any] \| None, diligencias: list[dict[str, Any]] \| None, declaracao_veracidade: bool \| None, cartao_pesquisa: str \| None, ies: str \| None, projeto_id: str \| None` | `—` |
| 204 | `CorrigirDespesaPayload` | `app/schemas/orcamento.py:599` | `BaseModel` | `ConfigDict(extra='forbid')` | (20) `motivo: str, cancelar: bool, permitir_estouro: bool, valor: float \| None, data_despesa: str \| None, descricao: str \| None, subtipo_despesa: str \| None, tipo_despesa: str \| None, forma_pagamento: str \| None, natureza_despesa: str \| None, comprovante_despesa: str \| None, comprovante_viagem: str \| None, pesquisa_preco: str \| None, declaracao_ausencia_parentesco: bool \| None, analise: dict[str, Any] \| None, pedido_id: str \| None, projeto_id: str \| None, repasse_id: str \| None, orcamento_id: str \| None, favorecido: dict[str, Any] \| None` | `—` |
| 205 | `LinhaRateioPayload` | `app/schemas/orcamento.py:631` | `BaseModel` | `default(ignore)` | (4) `tema: str \| None, rubrica: str \| None, ano: int \| None, valor: float` | `—` |
| 206 | `OrcamentoEnvelopeCreate` | `app/schemas/orcamento.py:638` | `BaseModel` | `default(ignore)` | (5) `agenciaFinanciadora: str, valorTotalAprovado: float, vigenciaInicio: str \| None, vigenciaFim: str \| None, linhas: list[LinhaRateioPayload] \| None` | `—` |
| 207 | `OrcamentoEnvelopeUpdate` | `app/schemas/orcamento.py:656` | `BaseModel` | `default(ignore)` | (5) `agenciaFinanciadora: str \| None, valorTotalAprovado: float \| None, vigenciaInicio: str \| None, vigenciaFim: str \| None, linhas: list[LinhaRateioPayload] \| None` | `—` |
| 208 | `OrcamentoEnvelopeResponse` | `app/schemas/orcamento.py:666` | `BaseModel` | `ConfigDict(from_attributes=False)` | (11) `id: str, rede_id: str, agenciaFinanciadora: str, valorTotalAprovado: float, vigenciaInicio: str \| None, vigenciaFim: str \| None, fonte: str, fonte_nome: str, aprovado: float, exercicio: int \| None, linhas: list[dict]` | `—` |
| 209 | `ContrapartidaCreate` | `app/schemas/orcamento.py:706` | `BaseModel` | `default(ignore)` | (10) `ies: str, codigo_contrapartida: str, descricao: str, valor_estimado: float, exercicio: int, responsavel: str \| None, status: str, comprovacao: str \| None, tema_id: str \| None, arquivo_id: UUID \| None` | `normalizar_ies_contrapartida (model_validator(mode='before'), classmethod)` |
| 210 | `ContrapartidaResponse` | `app/schemas/orcamento.py:751` | `BaseModel` | `ConfigDict(from_attributes=True)` | (14) `id: UUID, rede_id: str, ies: str, codigo_contrapartida: str \| None, descricao: str, valor_estimado: float, exercicio: int, responsavel: str \| None, status: str, comprovacao: str \| None, tema_id: str \| None, arquivo_id: UUID \| None, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 211 | `FapCreate` | `app/schemas/orcamento.py:772` | `BaseModel` | `default(ignore)` | (16) `fap: str, ies_beneficiaria: str, itens_fomentados: list[str] \| None, valor_estimado: float, valor_repassado: float \| None, valor_executado: float \| None, exercicio: int, status: str, tema_id: str \| None, numero_act: str \| None, data_assinatura_act: date \| None, vigencia_act_inicio: date \| None, vigencia_act_fim: date \| None, arquivo_act_id: UUID \| None, arquivo_plano_trabalho_id: UUID \| None, arquivo_id: UUID \| None` | `normalizar_itens_fomentados (field_validator('itens_fomentados', mode='before'), classmethod)` |
| 212 | `FapResponse` | `app/schemas/orcamento.py:802` | `BaseModel` | `ConfigDict(from_attributes=True)` | (20) `id: UUID, rede_id: str, fap: str, ies_beneficiaria: str, itens_fomentados: list[str] \| None, valor_estimado: float, valor_repassado: float \| None, valor_executado: float \| None, exercicio: int, status: str, tema_id: str \| None, numero_act: str \| None, data_assinatura_act: date \| None, vigencia_act_inicio: date \| None, vigencia_act_fim: date \| None, arquivo_act_id: UUID \| None, arquivo_plano_trabalho_id: UUID \| None, arquivo_id: UUID \| None, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 213 | `BolsaCotaBase` | `app/schemas/orcamento.py:834` | `BaseModel` | `ConfigDict(extra='ignore')` | (14) `ies: str \| None, tema: str \| None, projeto_id: str \| None, ano: int \| None, modalidade: str \| None, destino: str \| None, duracao_meses: int \| None, quantidade: int \| None, valor_unitario: float \| None, valor_total: float \| None, valor_original_aprovado: float \| None, alocacao_instancia: str \| None, alocacao_tema: str \| None, alocacao_projeto_id: str \| None` | `_vazio_para_none (field_validator('ano', 'duracao_meses', 'quantidade', 'valor_unitario', 'valor_total', 'valor_original_aprovado', mode='before'), classmethod)` |
| 214 | `BolsaCotaCreate` | `app/schemas/orcamento.py:870` | `BolsaCotaBase` | `default(ignore)` | (14) `ies: str \| None, tema: str \| None, projeto_id: str \| None, ano: int \| None, modalidade: str \| None, destino: str \| None, duracao_meses: int \| None, quantidade: int \| None, valor_unitario: float \| None, valor_total: float \| None, valor_original_aprovado: float \| None, alocacao_instancia: str \| None, alocacao_tema: str \| None, alocacao_projeto_id: str \| None` | `—` |
| 215 | `BolsaCotaUpdate` | `app/schemas/orcamento.py:874` | `BolsaCotaBase` | `default(ignore)` | (14) `ies: str \| None, tema: str \| None, projeto_id: str \| None, ano: int \| None, modalidade: str \| None, destino: str \| None, duracao_meses: int \| None, quantidade: int \| None, valor_unitario: float \| None, valor_total: float \| None, valor_original_aprovado: float \| None, alocacao_instancia: str \| None, alocacao_tema: str \| None, alocacao_projeto_id: str \| None` | `—` |
| 216 | `BolsaCotaResponse` | `app/schemas/orcamento.py:878` | `BolsaCotaBase` | `ConfigDict(from_attributes=True)` | (18) `ies: str \| None, tema: str \| None, projeto_id: str \| None, ano: int \| None, modalidade: str \| None, destino: str \| None, duracao_meses: int \| None, quantidade: int \| None, valor_unitario: float \| None, valor_total: float \| None, valor_original_aprovado: float \| None, alocacao_instancia: str \| None, alocacao_tema: str \| None, alocacao_projeto_id: str \| None, id: UUID, rede_id: str, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 217 | `TetoOrcamentarioResponse` | `app/schemas/orcamento.py:887` | `BaseModel` | `default(ignore)` | (9) `rede_id: str, qtd_ies: int, porte_agregado_ppgs: int, porte_agregado_limitado: int, teto_anual: float, teto_total_4_anos: float, valor_aprovado_atual: float, percentual_utilizado: float, memoria_calculo: str \| None` | `—` |
| 218 | `ParametrosOrcamentariosPayload` | `app/schemas/orcamento.py:901` | `BaseModel` | `default(ignore)` | (6) `qtd_ies: int, porte_agregado_ppgs: int, valor_solicitado: float \| None, valor_aprovado: float \| None, percentual_reducao: float \| None, arquivo_readequacao_id: UUID \| None` | `—` |
| 219 | `ParametrosOrcamentariosResponse` | `app/schemas/orcamento.py:912` | `BaseModel` | `ConfigDict(from_attributes=True)` | (9) `rede_id: str, qtd_ies: int, porte_agregado_ppgs: int, porte_agregado_limitado: int, teto_anual: float, teto_total_4_anos: float, valor_solicitado: float \| None, valor_aprovado: float \| None, percentual_reducao: float \| None` | `—` |
| 220 | `CoberturaContrapartidasResponse` | `app/schemas/orcamento.py:926` | `BaseModel` | `default(ignore)` | (6) `rede_id: str, ies_rede: list[str], ies_sem_contrapartida: list[str], obrigatorias_nao_declaradas: list[str], nao_cumpridas: list[dict[str, Any]], atende_regra: bool` | `—` |
| 221 | `DespesaItemResponse` | `app/schemas/orcamento.py:937` | `BaseModel` | `ConfigDict(extra='ignore')` | (25) `id: str, rede_id: str, repasse_id: str \| None, orcamento_id: str \| None, exercicio: int \| None, rubrica: str \| None, ies: str \| None, tema: str \| None, projeto_id: str \| None, valor: float, data_despesa: str \| None, tipo_despesa: str \| None, subtipo_despesa: str \| None, forma_pagamento: str \| None, meio_pagamento_auxpe: str \| None, vedacao_verificada: bool \| None, numero_comprovante: str \| None, arquivo_id: str \| None, moeda: str \| None, valor_moeda_original: float \| None, taxa_conversao: float \| None, favorecido_socios_declarados: bool \| None, plano_trabalho_id: str \| None, subrubrica_codigo: str \| None, declaracao_ausencia_parentesco: bool \| None` | `—` |
| 222 | `RepasseItemResponse` | `app/schemas/orcamento.py:969` | `BaseModel` | `ConfigDict(extra='ignore')` | (21) `id: str, rede_id: str, tipo_instrumento: str \| None, numero_processo: str \| None, numero_auxpe: str \| None, ies: str \| None, tema_id: str \| None, ano: int \| None, valor_repassado: float, valor_total: float, situacao: str \| None, arquivo_id: str \| None, data_repasse: str \| None, valor_bruto: float \| None, valor_liquido: float \| None, numero_ordem_bancaria: str \| None, habilitacao_exterior_ate: str \| None, vigencia_inicio: str \| None, vigencia_fim: str \| None, prazo_prestacao_contas: str \| None, projeto_id: str \| None` | `—` |
| 223 | `CatalogoSubrubricaItem` | `app/schemas/orcamento.py:997` | `BaseModel` | `ConfigDict(from_attributes=True)` | (6) `codigo: str, categoria: str, descricao: str, exige_justificativa: bool, base_normativa: str, ativo: bool` | `—` |
| 224 | `SolicitacaoBolsaPayload` | `app/schemas/pedidos.py:270` | `BaseModel` | `default(ignore)` | (13) `instituicao_id: str, modalidade: str, beneficiario_nome: str \| None, beneficiario_email: str \| None, beneficiario_cpf: str \| None, duracao_meses: float \| None, duracao_dias: int \| None, data_inicio: str \| None, pais_destino: str \| None, tema_id: str \| None, projeto_id: str \| None, valor: float \| None, observacoes: str \| None` | `validar_vigencia_capes (model_validator(mode='after'))` |
| 225 | `PedidoGenericoPayload` | `app/schemas/pedidos.py:297` | `BaseModel` | `default(ignore)` | (20) `id: str \| None, rubrica: str \| None, item: str \| None, item_id: str \| None, descricao: str \| None, status: str \| None, valor: float \| None, meses: float \| None, data_inicio: str \| None, data_ida: str \| None, data_volta: str \| None, ies: str \| None, tema: str \| None, projeto_id: str \| None, beneficiario: str \| None, beneficiario_email: str \| None, beneficiario_id: str \| None, calculo_campos: dict[str, Any] \| None, memoria_calculo: dict[str, Any] \| None, campos_valores: list[dict[str, Any]] \| dict[str, Any] \| None` | `validar_regras_bolsa (model_validator(mode='after'))` |
| 226 | `TemaBase` | `app/schemas/planejamento.py:61` | `BaseModel` | `default(ignore)` | (18) `numero: int \| None, coordenador: str \| None, coordenador_id: str \| None, user_id: str \| None, ods: list[int], politicas: list[str], coordenadores: list[dict[str, Any]] \| None, grandes_areas: list[str], ies_participantes: list[str], justificativa: str \| None, objetivos: str \| None, ppgs: list[dict[str, Any]] \| None, coordenador_cpf: str \| None, coordenador_regime_vinculo: str \| None, coordenador_ppg: str \| None, coordenador_aposentado: bool \| None, ano_referencia: int \| None, arquivo_id: UUID \| None` | `_tratar_coordenador_cpf (field_validator('coordenador_cpf'), classmethod), sincronizar_coordenador (model_validator(mode='before'), classmethod), normalizar_ods (field_validator('ods', mode='before'), classmethod), normalizar_listas_str (field_validator('politicas', 'grandes_areas', 'ies_participantes', mode='before'), classmethod), validar_vinculo_coordenador_tema (model_validator(mode='after'))` |
| 227 | `TemaCreate` | `app/schemas/planejamento.py:150` | `TemaBase` | `default(ignore)` | (19) `numero: int \| None, coordenador: str \| None, coordenador_id: str \| None, user_id: str \| None, ods: list[int], politicas: list[str], coordenadores: list[dict[str, Any]] \| None, grandes_areas: list[str], ies_participantes: list[str], justificativa: str \| None, objetivos: str \| None, ppgs: list[dict[str, Any]] \| None, coordenador_cpf: str \| None, coordenador_regime_vinculo: str \| None, coordenador_ppg: str \| None, coordenador_aposentado: bool \| None, ano_referencia: int \| None, arquivo_id: UUID \| None, nome: str` | `validar_vinculo_ods_ou_politica (model_validator(mode='after'))` |
| 228 | `TemaUpdate` | `app/schemas/planejamento.py:163` | `BaseModel` | `default(ignore)` | (18) `numero: int \| None, coordenador: str \| None, coordenador_id: str \| None, user_id: str \| None, ods: list[int] \| None, politicas: list[str] \| None, coordenadores: list[dict[str, Any]] \| None, grandes_areas: list[str] \| None, ies_participantes: list[str] \| None, justificativa: str \| None, objetivos: str \| None, ppgs: list[dict[str, Any]] \| None, coordenador_cpf: str \| None, coordenador_regime_vinculo: str \| None, coordenador_ppg: str \| None, coordenador_aposentado: bool \| None, ano_referencia: int \| None, arquivo_id: UUID \| None` | `_tratar_coordenador_cpf (field_validator('coordenador_cpf'), classmethod), validar_vinculo_coordenador_tema (model_validator(mode='after'))` |
| 229 | `TemaResponse` | `app/schemas/planejamento.py:208` | `TemaBase` | `ConfigDict(from_attributes=True)` | (22) `numero: int \| None, coordenador: str \| None, coordenador_id: str \| None, user_id: str \| None, ods: list[int], politicas: list[str], coordenadores: list[dict[str, Any]] \| None, grandes_areas: list[str], ies_participantes: list[str], justificativa: str \| None, objetivos: str \| None, ppgs: list[dict[str, Any]] \| None, coordenador_cpf: str \| None, coordenador_regime_vinculo: str \| None, coordenador_ppg: str \| None, coordenador_aposentado: bool \| None, ano_referencia: int \| None, arquivo_id: UUID \| None, nome: str, rede_id: str, progresso_medio: float, total_acoes: int` | `_tratar_coordenador_cpf (field_validator('coordenador_cpf', mode='before'), classmethod)` |
| 230 | `PlanoAcaoBase` | `app/schemas/planejamento.py:225` | `BaseModel` | `default(ignore)` | (36) `titulo: str \| None, ies: str \| None, numero: int \| None, descricao: str \| None, tipo: str \| None, responsavel: str \| None, parceiro: str \| None, status: str \| None, progresso: int, data_inicio: date \| None, data_fim: date \| None, prazo: date \| None, orcamento: float \| None, ods: list[int], politicas: list[str], reduz_assimetrias: bool, justificativa_nao_execucao: str \| None, indicadores: list[dict[str, Any]] \| None, justificativa: str \| None, objetivos: str \| None, alinhamento_ods: list[int] \| None, acoes_inclusao: str \| None, indicadores_metas: list[dict[str, Any]] \| None, ies_participantes: list[str] \| None, marco_ano_avaliacao: str \| None, meta_1_ano: float \| None, meta_2_ano: float \| None, meta_3_ano: float \| None, meta_5_ano: float \| None, valor_atingido_1_ano: float \| None, valor_atingido_2_ano: float \| None, valor_atingido_3_ano: float \| None, valor_atingido_5_ano: float \| None, arquivo_id: UUID \| None, estrategias_comunicacao_externa: str \| None, mecanismos_transferencia_conhecimento: str \| None` | `parsear_datas_plano (field_validator('data_inicio', 'data_fim', 'prazo', mode='before'), classmethod), limpar_vazios_opcionais (field_validator('numero', 'orcamento', 'meta_1_ano', 'meta_2_ano', 'meta_3_ano', 'meta_5_ano', 'valor_atingido_1_ano', 'valor_atingido_2_ano', 'valor_atingido_3_ano', 'valor_atingido_5_ano', 'arquivo_id', 'marco_ano_avaliacao', mode='before'), classmethod), normalizar_progresso_base (field_validator('progresso', mode='before'), classmethod), validar_marco_base (field_validator('marco_ano_avaliacao'), classmethod), normalizar_ods_plano (field_validator('ods', mode='before'), classmethod), normalizar_politicas_plano (field_validator('politicas', mode='before'), classmethod)` |
| 231 | `PlanoAcaoCreate` | `app/schemas/planejamento.py:424` | `PlanoAcaoBase` | `default(ignore)` | (37) `titulo: str \| None, ies: str \| None, numero: int \| None, descricao: str \| None, tipo: str \| None, responsavel: str \| None, parceiro: str \| None, status: str \| None, progresso: int, data_inicio: date \| None, data_fim: date \| None, prazo: date \| None, orcamento: float \| None, ods: list[int], politicas: list[str], reduz_assimetrias: bool, justificativa_nao_execucao: str \| None, indicadores: list[dict[str, Any]] \| None, justificativa: str \| None, objetivos: str \| None, alinhamento_ods: list[int] \| None, acoes_inclusao: str \| None, indicadores_metas: list[dict[str, Any]] \| None, ies_participantes: list[str] \| None, marco_ano_avaliacao: str \| None, meta_1_ano: float \| None, meta_2_ano: float \| None, meta_3_ano: float \| None, meta_5_ano: float \| None, valor_atingido_1_ano: float \| None, valor_atingido_2_ano: float \| None, valor_atingido_3_ano: float \| None, valor_atingido_5_ano: float \| None, arquivo_id: UUID \| None, estrategias_comunicacao_externa: str \| None, mecanismos_transferencia_conhecimento: str \| None, tema_nome: str` | `sincronizar_tema_nome (model_validator(mode='before'), classmethod), validar_plano_create (model_validator(mode='after'))` |
| 232 | `PlanoAcaoUpdate` | `app/schemas/planejamento.py:440` | `BaseModel` | `default(ignore)` | (36) `titulo: str \| None, ies: str \| None, numero: int \| None, descricao: str \| None, tipo: str \| None, responsavel: str \| None, parceiro: str \| None, status: str \| None, progresso: int \| None, data_inicio: date \| None, data_fim: date \| None, prazo: date \| None, orcamento: float \| None, ods: list[int] \| None, politicas: list[str] \| None, reduz_assimetrias: bool \| None, justificativa_nao_execucao: str \| None, indicadores: list[dict[str, Any]] \| None, justificativa: str \| None, objetivos: str \| None, alinhamento_ods: list[int] \| None, acoes_inclusao: str \| None, indicadores_metas: list[dict[str, Any]] \| None, ies_participantes: list[str] \| None, marco_ano_avaliacao: str \| None, meta_1_ano: float \| None, meta_2_ano: float \| None, meta_3_ano: float \| None, meta_5_ano: float \| None, valor_atingido_1_ano: float \| None, valor_atingido_2_ano: float \| None, valor_atingido_3_ano: float \| None, valor_atingido_5_ano: float \| None, arquivo_id: UUID \| None, estrategias_comunicacao_externa: str \| None, mecanismos_transferencia_conhecimento: str \| None` | `parsear_datas_update (field_validator('data_inicio', 'data_fim', 'prazo', mode='before'), classmethod), limpar_vazios_update (field_validator('numero', 'progresso', 'orcamento', 'meta_1_ano', 'meta_2_ano', 'meta_3_ano', 'meta_5_ano', 'valor_atingido_1_ano', 'valor_atingido_2_ano', 'valor_atingido_3_ano', 'valor_atingido_5_ano', 'arquivo_id', 'marco_ano_avaliacao', mode='before'), classmethod), normalizar_listas_update (field_validator('ods', 'politicas', mode='before'), classmethod), validar_marco_update (field_validator('marco_ano_avaliacao'), classmethod), validar_progresso_0_100 (field_validator('progresso'), classmethod), validar_plano_update (model_validator(mode='after'))` |
| 233 | `PlanoAcaoResponse` | `app/schemas/planejamento.py:532` | `PlanoAcaoBase` | `ConfigDict(from_attributes=True)` | (42) `titulo: str \| None, ies: str \| None, numero: int \| None, descricao: str \| None, tipo: str \| None, responsavel: str \| None, parceiro: str \| None, status: str \| None, progresso: int, data_inicio: date \| None, data_fim: date \| None, prazo: date \| None, orcamento: float \| None, ods: list[int], politicas: list[str], reduz_assimetrias: bool, justificativa_nao_execucao: str \| None, indicadores: list[dict[str, Any]] \| None, justificativa: str \| None, objetivos: str \| None, alinhamento_ods: list[int] \| None, acoes_inclusao: str \| None, indicadores_metas: list[dict[str, Any]] \| None, ies_participantes: list[str] \| None, marco_ano_avaliacao: str \| None, meta_1_ano: float \| None, meta_2_ano: float \| None, meta_3_ano: float \| None, meta_5_ano: float \| None, valor_atingido_1_ano: float \| None, valor_atingido_2_ano: float \| None, valor_atingido_3_ano: float \| None, valor_atingido_5_ano: float \| None, arquivo_id: UUID \| None, estrategias_comunicacao_externa: str \| None, mecanismos_transferencia_conhecimento: str \| None, id: UUID, rede_id: str, tema_nome: str, percentual_atingimento: float, alerta_abaixo_80_porcento: bool, alerta_marco_anos: str \| None` | `calcular_alerta_80 (model_validator(mode='after'))` |
| 234 | `TemaComPlanosResponse` | `app/schemas/planejamento.py:561` | `TemaResponse` | `default(ignore)` | (23) `numero: int \| None, coordenador: str \| None, coordenador_id: str \| None, user_id: str \| None, ods: list[int], politicas: list[str], coordenadores: list[dict[str, Any]] \| None, grandes_areas: list[str], ies_participantes: list[str], justificativa: str \| None, objetivos: str \| None, ppgs: list[dict[str, Any]] \| None, coordenador_cpf: str \| None, coordenador_regime_vinculo: str \| None, coordenador_ppg: str \| None, coordenador_aposentado: bool \| None, ano_referencia: int \| None, arquivo_id: UUID \| None, nome: str, rede_id: str, progresso_medio: float, total_acoes: int, acoes: list[PlanoAcaoResponse]` | `—` |
| 235 | `PlanoAcaoPeiBase` | `app/schemas/planejamento.py:637` | `BaseModel` | `default(ignore)` | (14) `ies: str, papel: str \| None, status: str \| None, ato_normativo: str \| None, data_envio: date \| None, ano_inicio: int \| str \| None, ano_fim: int \| str \| None, arquivo_id: UUID \| None, link_publico: str \| None, eixos: list[str] \| None, metas_resumo: str \| None, alinhamento_pdi: dict[str, Any] \| None, anuencia: dict[str, Any] \| None, pdi_referencia: dict[str, Any] \| None` | `normalizar_arquivo_alias (model_validator(mode='before'), classmethod), normalizar_data_envio (field_validator('data_envio', mode='before'), classmethod)` |
| 236 | `PlanoAcaoPeiCreate` | `app/schemas/planejamento.py:671` | `PlanoAcaoPeiBase` | `default(ignore)` | (14) `ies: str, papel: str \| None, status: str \| None, ato_normativo: str \| None, data_envio: date \| None, ano_inicio: int \| str \| None, ano_fim: int \| str \| None, arquivo_id: UUID \| None, link_publico: str \| None, eixos: list[str] \| None, metas_resumo: str \| None, alinhamento_pdi: dict[str, Any] \| None, anuencia: dict[str, Any] \| None, pdi_referencia: dict[str, Any] \| None` | `validar_regras_criacao (model_validator(mode='after'))` |
| 237 | `PlanoAcaoPeiUpdate` | `app/schemas/planejamento.py:678` | `BaseModel` | `default(ignore)` | (14) `ies: str \| None, papel: str \| None, status: str \| None, ato_normativo: str \| None, data_envio: date \| None, ano_inicio: int \| str \| None, ano_fim: int \| str \| None, arquivo_id: UUID \| None, link_publico: str \| None, eixos: list[str] \| None, metas_resumo: str \| None, alinhamento_pdi: dict[str, Any] \| None, anuencia: dict[str, Any] \| None, pdi_referencia: dict[str, Any] \| None` | `normalizar_data_envio_upd (field_validator('data_envio', mode='before'), classmethod), validar_regras_atualizacao (model_validator(mode='after'))` |
| 238 | `PlanoAcaoPeiResponse` | `app/schemas/planejamento.py:706` | `PlanoAcaoPeiBase` | `ConfigDict(from_attributes=True)` | (16) `ies: str, papel: str \| None, status: str \| None, ato_normativo: str \| None, data_envio: date \| None, ano_inicio: int \| str \| None, ano_fim: int \| str \| None, arquivo_id: UUID \| None, link_publico: str \| None, eixos: list[str] \| None, metas_resumo: str \| None, alinhamento_pdi: dict[str, Any] \| None, anuencia: dict[str, Any] \| None, pdi_referencia: dict[str, Any] \| None, id: UUID, rede_id: str` | `—` |
| 239 | `TemaPpgBase` | `app/schemas/planejamento.py:714` | `BaseModel` | `default(ignore)` | (20) `tema_nome: str, ies: str, codigo_ppg: str, nome_ppg: str \| None, nota: int \| str, is_ies_coordenadora: bool \| None, area_avaliacao: str \| None, modalidade: str \| None, situacao_ppg: str \| None, natureza_ppg: str \| None, is_ppg_em_rede: bool \| None, ies_representante_sucupira: str \| None, quadrienio_referencia: str \| None, elegivel_fomento: bool \| None, arquivo_id: UUID \| None, declaracao_sem_sombreamento: bool \| None, municipio_ppg: str \| None, uf_ppg: str \| None, idhm_municipio: float \| None, idhm_ate_0699: bool \| None` | `normalizar_nota (field_validator('nota', mode='before'), classmethod), validar_elegibilidade_ppg_faq_iii (model_validator(mode='after')), derivar_idhm_por_municipio (model_validator(mode='after'))` |
| 240 | `TemaPpgCreate` | `app/schemas/planejamento.py:814` | `TemaPpgBase` | `default(ignore)` | (20) `tema_nome: str, ies: str, codigo_ppg: str, nome_ppg: str, nota: int \| str, is_ies_coordenadora: bool \| None, area_avaliacao: str \| None, modalidade: str \| None, situacao_ppg: str \| None, natureza_ppg: str \| None, is_ppg_em_rede: bool \| None, ies_representante_sucupira: str \| None, quadrienio_referencia: str \| None, elegivel_fomento: bool \| None, arquivo_id: UUID \| None, declaracao_sem_sombreamento: bool \| None, municipio_ppg: str \| None, uf_ppg: str \| None, idhm_municipio: float \| None, idhm_ate_0699: bool \| None` | `validar_texto_obrigatorio (field_validator('tema_nome', 'ies', 'codigo_ppg', 'nome_ppg'), classmethod)` |
| 241 | `TemaPpgResponse` | `app/schemas/planejamento.py:828` | `TemaPpgBase` | `ConfigDict(from_attributes=True)` | (22) `tema_nome: str, ies: str, codigo_ppg: str, nome_ppg: str \| None, nota: int \| str, is_ies_coordenadora: bool \| None, area_avaliacao: str \| None, modalidade: str \| None, situacao_ppg: str \| None, natureza_ppg: str \| None, is_ppg_em_rede: bool \| None, ies_representante_sucupira: str \| None, quadrienio_referencia: str \| None, elegivel_fomento: bool \| None, arquivo_id: UUID \| None, declaracao_sem_sombreamento: bool \| None, municipio_ppg: str \| None, uf_ppg: str \| None, idhm_municipio: float \| None, idhm_ate_0699: bool \| None, id: UUID, rede_id: str` | `—` |
| 242 | `ValidacaoPpgCoordenadoraResponse` | `app/schemas/planejamento.py:835` | `BaseModel` | `default(ignore)` | (6) `tema_nome: str, ies_coordenadora: str \| None, atende_regra: bool, total_ppgs_tema: int, ppgs_validos: list[dict[str, Any]], mensagem: str` | `—` |
| 243 | `PorteAgregadoResponse` | `app/schemas/planejamento.py:846` | `BaseModel` | `default(ignore)` | (6) `rede_id: str, qtd_ies: int, total_ppgs_elegiveis: int, porte_agregado_limitado: int, por_ies: dict[str, int], ppgs_desconsiderados: int` | `—` |
| 244 | `ProjetoBase` | `app/schemas/planejamento.py:917` | `BaseModel` | `default(ignore)` | (22) `tema_id: str, titulo: str, descricao: str \| None, coordenador: str \| None, ies_executora: str \| None, status: str, coordenador_cpf: str \| None, coordenador_beneficiario_id: UUID \| None, data_titulacao_doutorado: date \| None, regime_vinculo: str \| None, ppg_vinculado: str \| None, declaracao_nacionalidade: bool \| None, declaracao_militar: bool \| None, declaracao_eleitoral: bool \| None, declaracao_sem_impedimento_saida: bool \| None, declaracao_sem_restricao_cadin: bool \| None, declaracao_adimplente_capes: bool \| None, declaracao_saude: bool \| None, vigencia_inicio: date \| None, vigencia_fim: date \| None, numero_auxpe: str \| None, arquivo_id: UUID \| None` | `parsear_datas_projeto (field_validator('data_titulacao_doutorado', 'vigencia_inicio', 'vigencia_fim', mode='before'), classmethod), limpar_vazios_projeto (field_validator('coordenador_beneficiario_id', 'regime_vinculo', 'ppg_vinculado', 'numero_auxpe', 'arquivo_id', mode='before'), classmethod), validar_status_projeto (field_validator('status', mode='before'), classmethod), _tratar_coordenador_cpf (field_validator('coordenador_cpf'), classmethod), normalizar_aliases_projeto (model_validator(mode='before'), classmethod)` |
| 245 | `ProjetoCreate` | `app/schemas/planejamento.py:983` | `ProjetoBase` | `default(ignore)` | (23) `tema_id: str, titulo: str, descricao: str \| None, coordenador: str \| None, ies_executora: str \| None, status: str, coordenador_cpf: str \| None, coordenador_beneficiario_id: UUID \| None, data_titulacao_doutorado: date \| None, regime_vinculo: str \| None, ppg_vinculado: str \| None, declaracao_nacionalidade: bool \| None, declaracao_militar: bool \| None, declaracao_eleitoral: bool \| None, declaracao_sem_impedimento_saida: bool \| None, declaracao_sem_restricao_cadin: bool \| None, declaracao_adimplente_capes: bool \| None, declaracao_saude: bool \| None, vigencia_inicio: date \| None, vigencia_fim: date \| None, numero_auxpe: str \| None, arquivo_id: UUID \| None, id: str \| None` | `validar_elegibilidade_coordenador_anexo_x (model_validator(mode='after'))` |
| 246 | `ProjetoUpdate` | `app/schemas/planejamento.py:992` | `BaseModel` | `default(ignore)` | (22) `tema_id: str \| None, titulo: str \| None, descricao: str \| None, coordenador: str \| None, ies_executora: str \| None, status: str \| None, coordenador_cpf: str \| None, coordenador_beneficiario_id: UUID \| None, data_titulacao_doutorado: date \| None, regime_vinculo: str \| None, ppg_vinculado: str \| None, declaracao_nacionalidade: bool \| None, declaracao_militar: bool \| None, declaracao_eleitoral: bool \| None, declaracao_sem_impedimento_saida: bool \| None, declaracao_sem_restricao_cadin: bool \| None, declaracao_adimplente_capes: bool \| None, declaracao_saude: bool \| None, vigencia_inicio: date \| None, vigencia_fim: date \| None, numero_auxpe: str \| None, arquivo_id: UUID \| None` | `parsear_datas_projeto_update (field_validator('data_titulacao_doutorado', 'vigencia_inicio', 'vigencia_fim', mode='before'), classmethod), limpar_vazios_projeto_update (field_validator('coordenador_beneficiario_id', 'regime_vinculo', 'ppg_vinculado', 'numero_auxpe', 'arquivo_id', mode='before'), classmethod), validar_status_projeto_update (field_validator('status', mode='before'), classmethod), _tratar_coordenador_cpf (field_validator('coordenador_cpf'), classmethod), normalizar_aliases_projeto (model_validator(mode='before'), classmethod), validar_elegibilidade_coordenador_anexo_x (model_validator(mode='after'))` |
| 247 | `ProjetoResponse` | `app/schemas/planejamento.py:1066` | `ProjetoBase` | `ConfigDict(from_attributes=True)` | (27) `tema_id: str, titulo: str, descricao: str \| None, coordenador: str \| None, ies_executora: str \| None, status: str, coordenador_cpf: str \| None, coordenador_beneficiario_id: UUID \| None, data_titulacao_doutorado: date \| None, regime_vinculo: str \| None, ppg_vinculado: str \| None, declaracao_nacionalidade: bool \| None, declaracao_militar: bool \| None, declaracao_eleitoral: bool \| None, declaracao_sem_impedimento_saida: bool \| None, declaracao_sem_restricao_cadin: bool \| None, declaracao_adimplente_capes: bool \| None, declaracao_saude: bool \| None, vigencia_inicio: date \| None, vigencia_fim: date \| None, numero_auxpe: str \| None, arquivo_id: UUID \| None, id: str, rede_id: str, tema: str \| None, criado_em: datetime \| None, atualizado_em: datetime \| None` | `validar_status_projeto_resp (field_validator('status', mode='before'), classmethod), _tratar_coordenador_cpf (field_validator('coordenador_cpf', mode='before'), classmethod), preencher_tema_alias (model_validator(mode='after'))` |
| 248 | `ProducaoIntelectualBase` | `app/schemas/producoes.py:150` | `BaseModel` | `default(ignore)` | (25) `instituicao_id: str, tema_id: str, fase_projeto: FaseProjetoEnum, categoria: CategoriaProducaoEnum, tipo_manual: TipoProducaoManualEnum \| None, subtipo: str \| None, is_veiculo_internacional: bool, pais_veiculo: str \| None, titulo: str, is_destaque_impacto: bool, descricao: str \| None, resultados_obtidos_esperados: str \| None, impactos_obtidos_esperados: str \| None, agencias_fomentadoras: str \| None, possui_credito_capes: bool, texto_credito_capes: str \| None, registrado_lattes_inpi: bool, ano: int \| None, doi: str \| None, veiculo: str \| None, issn_isbn: str \| None, coautores_estrangeiros: str \| None, paises_coautores: list[str] \| None, ppg_id: str \| None, arquivo_id: UUID \| None` | `_vazio_para_none_prod (field_validator('tipo_manual', 'subtipo', 'pais_veiculo', 'texto_credito_capes', 'ppg_id', 'ano', 'arquivo_id', mode='before'), classmethod), normalizar_fase (field_validator('fase_projeto', mode='before'), classmethod), normalizar_categoria (field_validator('categoria', mode='before'), classmethod), validar_tipo_subtipo_manual (model_validator(mode='after'))` |
| 249 | `ProducaoIntelectualCreate` | `app/schemas/producoes.py:250` | `ProducaoIntelectualBase` | `default(ignore)` | (25) `instituicao_id: str, tema_id: str, fase_projeto: FaseProjetoEnum, categoria: CategoriaProducaoEnum, tipo_manual: TipoProducaoManualEnum \| None, subtipo: str \| None, is_veiculo_internacional: bool, pais_veiculo: str \| None, titulo: str, is_destaque_impacto: bool, descricao: str \| None, resultados_obtidos_esperados: str \| None, impactos_obtidos_esperados: str \| None, agencias_fomentadoras: str \| None, possui_credito_capes: bool, texto_credito_capes: str \| None, registrado_lattes_inpi: bool, ano: int \| None, doi: str \| None, veiculo: str \| None, issn_isbn: str \| None, coautores_estrangeiros: str \| None, paises_coautores: list[str] \| None, ppg_id: str \| None, arquivo_id: UUID \| None` | `validar_cotas_producao_anexo_ii (model_validator(mode='after'))` |
| 250 | `ProducaoIntelectualUpdate` | `app/schemas/producoes.py:268` | `BaseModel` | `default(ignore)` | (25) `instituicao_id: str \| None, tema_id: str \| None, fase_projeto: FaseProjetoEnum \| None, categoria: CategoriaProducaoEnum \| None, tipo_manual: TipoProducaoManualEnum \| None, subtipo: str \| None, is_veiculo_internacional: bool \| None, pais_veiculo: str \| None, titulo: str \| None, is_destaque_impacto: bool \| None, descricao: str \| None, resultados_obtidos_esperados: str \| None, impactos_obtidos_esperados: str \| None, agencias_fomentadoras: str \| None, possui_credito_capes: bool \| None, texto_credito_capes: str \| None, registrado_lattes_inpi: bool \| None, ano: int \| None, doi: str \| None, veiculo: str \| None, issn_isbn: str \| None, coautores_estrangeiros: str \| None, paises_coautores: list[str] \| None, ppg_id: str \| None, arquivo_id: UUID \| None` | `_vazio_para_none_upd (field_validator('tipo_manual', 'subtipo', 'pais_veiculo', 'texto_credito_capes', 'ppg_id', 'ano', 'arquivo_id', mode='before'), classmethod), validar_tipo_subtipo_manual (model_validator(mode='after'))` |
| 251 | `ProducaoIntelectualResponse` | `app/schemas/producoes.py:318` | `ProducaoIntelectualBase` | `ConfigDict(from_attributes=True)` | (29) `instituicao_id: str, tema_id: str, fase_projeto: FaseProjetoEnum, categoria: CategoriaProducaoEnum, tipo_manual: TipoProducaoManualEnum \| None, subtipo: str \| None, is_veiculo_internacional: bool, pais_veiculo: str \| None, titulo: str, is_destaque_impacto: bool, descricao: str \| None, resultados_obtidos_esperados: str \| None, impactos_obtidos_esperados: str \| None, agencias_fomentadoras: str \| None, possui_credito_capes: bool, texto_credito_capes: str \| None, registrado_lattes_inpi: bool, ano: int \| None, doi: str \| None, veiculo: str \| None, issn_isbn: str \| None, coautores_estrangeiros: str \| None, paises_coautores: list[str] \| None, ppg_id: str \| None, arquivo_id: UUID \| None, id: UUID, rede_id: str, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 252 | `EstatisticasProducoesResponse` | `app/schemas/producoes.py:327` | `BaseModel` | `default(ignore)` | (9) `rede_id: str, total_producoes: int, por_fase: dict[str, int], por_categoria: dict[str, int], total_destaque_impacto: int, total_execucao: int, execucao_com_credito_capes: int, percentual_credito_capes_execucao: float, total_registrado_lattes_inpi: int` | `—` |
| 253 | `ItemConsolidadoDiagnostico` | `app/schemas/producoes.py:341` | `BaseModel` | `default(ignore)` | (17) `ies: str, nome: str, papel: str, total: int, coautoria_int: int, pct_coautoria: float, veiculo_int: int, pct_veiculo: float, nota_base: int, pts_coautoria: float, pts_veiculo: float, destaques: int, destaques_cota: int, sem_evidencia: int, sem_ano: int, execucao: int, execucao_credito: int` | `—` |
| 254 | `ConsolidadoDiagnosticoResponse` | `app/schemas/producoes.py:361` | `BaseModel` | `default(ignore)` | (20) `rede_id: str, periodo: str, total_geral: int, total_coautoria: int, pct_coautoria_geral: float, total_veiculo: int, pct_veiculo_geral: float, pts_coautoria: float, pts_veiculo: float, nota_rede: int, peso_coautoria: float, peso_veiculo: float, meta_coautoria_pct: float, total_destaques: int, cota_destaques: int, total_sem_evidencia: int, total_sem_ano: int, total_execucao: int, execucao_com_credito: int, itens: list[ItemConsolidadoDiagnostico]` | `—` |
| 255 | `ArtigoCientificoItem` | `app/schemas/producoes.py:384` | `BaseModel` | `default(ignore)` | (11) `id: str, titulo: str, veiculo: str \| None, ies: str, ano: str, coautoria_internacional: bool, veiculo_internacional: bool, pais_veiculo: str \| None, paises_coautores: list[str], doi: str \| None, link: str \| None` | `—` |
| 256 | `ArtigosPaginadosResponse` | `app/schemas/producoes.py:398` | `BaseModel` | `default(ignore)` | (5) `total: int, pagina: int, limite: int, total_paginas: int, artigos: list[ArtigoCientificoItem]` | `—` |
| 257 | `ItemEvolucaoAno` | `app/schemas/producoes.py:406` | `BaseModel` | `default(ignore)` | (7) `ano: str, total: int, coautoria_int: int, pct_coautoria: float, veiculo_int: int, pct_veiculo: float, nota_d6: int` | `—` |
| 258 | `EvolucaoAnualResponse` | `app/schemas/producoes.py:416` | `BaseModel` | `default(ignore)` | (5) `rede_id: str, periodo: str, anos: list[str], rede_geral: list[ItemEvolucaoAno], por_ies: dict[str, list[ItemEvolucaoAno]]` | `—` |
| 259 | `PropriedadeIntelectualBase` | `app/schemas/producoes.py:484` | `BaseModel` | `ConfigDict(extra='ignore')` | (23) `ies: str \| None, projeto_id: str \| None, tipo: str \| None, titulo: str, numero_deposito: str \| None, data_deposito: date \| None, orgao: str \| None, pais: str \| None, status: str \| None, vantagens_auferidas: str \| None, data_comunicacao_capes: date \| None, valor_custo_deposito: float \| None, valor_custo_manutencao: float \| None, fonte_custeio: str \| None, percentual_participacao_criadores: float \| None, norma_interna_referencia: str \| None, valor_ganho_economico: float \| None, registrado_lattes: bool \| None, data_comunicacao_licenciamento: date \| None, possui_credito_capes: bool \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None` | `_vazio_para_none (field_validator('data_deposito', 'data_comunicacao_capes', 'data_comunicacao_licenciamento', 'ano', 'arquivo_id', mode='before'), classmethod), validar_regras_pi_item_29_3 (model_validator(mode='after'))` |
| 260 | `PropriedadeIntelectualCreate` | `app/schemas/producoes.py:533` | `PropriedadeIntelectualBase` | `default(ignore)` | (23) `ies: str \| None, projeto_id: str \| None, tipo: str \| None, titulo: str, numero_deposito: str \| None, data_deposito: date \| None, orgao: str \| None, pais: str \| None, status: str \| None, vantagens_auferidas: str \| None, data_comunicacao_capes: date \| None, valor_custo_deposito: float \| None, valor_custo_manutencao: float \| None, fonte_custeio: str \| None, percentual_participacao_criadores: float \| None, norma_interna_referencia: str \| None, valor_ganho_economico: float \| None, registrado_lattes: bool \| None, data_comunicacao_licenciamento: date \| None, possui_credito_capes: bool \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None` | `—` |
| 261 | `PropriedadeIntelectualUpdate` | `app/schemas/producoes.py:537` | `BaseModel` | `ConfigDict(extra='ignore')` | (23) `ies: str \| None, projeto_id: str \| None, tipo: str \| None, titulo: str \| None, numero_deposito: str \| None, data_deposito: date \| None, orgao: str \| None, pais: str \| None, status: str \| None, vantagens_auferidas: str \| None, data_comunicacao_capes: date \| None, valor_custo_deposito: float \| None, valor_custo_manutencao: float \| None, fonte_custeio: str \| None, percentual_participacao_criadores: float \| None, norma_interna_referencia: str \| None, valor_ganho_economico: float \| None, registrado_lattes: bool \| None, data_comunicacao_licenciamento: date \| None, possui_credito_capes: bool \| None, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None` | `_vazio_para_none_upd (field_validator('data_deposito', 'data_comunicacao_capes', 'data_comunicacao_licenciamento', 'ano', 'arquivo_id', mode='before'), classmethod), validar_regras_pi_item_29_3 (model_validator(mode='after'))` |
| 262 | `PropriedadeIntelectualResponse` | `app/schemas/producoes.py:584` | `BaseModel` | `ConfigDict(from_attributes=True)` | (18) `id: UUID, rede_id: str, ies: str \| None, projeto_id: str \| None, tipo: str \| None, titulo: str, numero_deposito: str \| None, data_deposito: Any, orgao: str \| None, pais: str \| None, status: str \| None, vantagens_auferidas: str \| None, data_comunicacao_capes: Any, tema_id: str \| None, ano: int \| None, arquivo_id: UUID \| None, criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 263 | `AdminPayload` | `app/schemas/redes.py:11` | `BaseModel` | `default(ignore)` | (5) `email: str, nome: str \| None, cpf: str \| None, ies_origem: str \| None, documento: dict[str, Any] \| str \| None` | `—` |
| 264 | `VigenciaPayload` | `app/schemas/redes.py:21` | `BaseModel` | `default(ignore)` | (2) `inicio: str, fim: str` | `—` |
| 265 | `CriarRedePayload` | `app/schemas/redes.py:28` | `BaseModel` | `default(ignore)` | (10) `rede_id: str, nome: str, admin: AdminPayload, sigla: str \| None, descricao: str \| None, ies_coordenadora: str \| None, vigencia: dict[str, str] \| None, contrato: dict[str, str] \| None, plano: str \| None, modulos: list[str] \| None` | `—` |
| 266 | `DefinirVigenciaPayload` | `app/schemas/redes.py:45` | `BaseModel` | `default(ignore)` | (1) `vigencia: VigenciaPayload` | `—` |
| 267 | `CriarRedeResponse` | `app/schemas/redes.py:51` | `BaseModel` | `default(ignore)` | (3) `ok: bool, rede_id: str, mensagem: str` | `—` |
| 268 | `DefinirVigenciaResponse` | `app/schemas/redes.py:57` | `BaseModel` | `default(ignore)` | (2) `ok: bool, vigencia: VigenciaPayload` | `—` |
| 269 | `CusteioInstitucionalSchema` | `app/schemas/relatorios.py:47` | `BaseModel` | `default(ignore)` | (4) `comprovantes_ted: Any \| None, execucao_orcamentaria: Any \| None, notas_fiscais: Any \| None, recibos_eventos: Any \| None` | `—` |
| 270 | `CusteioTemasProjetosSchema` | `app/schemas/relatorios.py:62` | `BaseModel` | `default(ignore)` | (3) `extratos_bancarios: Any \| None, recibos_missoes: Any \| None, nfs_consumo: Any \| None` | `—` |
| 271 | `BolsasMobilidadeSchema` | `app/schemas/relatorios.py:75` | `BaseModel` | `default(ignore)` | (3) `relatorios_frequencia: Any \| None, atividades_individuais: Any \| None, comprovantes_embarque_homologados: Any \| None` | `—` |
| 272 | `PrestacaoContasFinanceiraConteudo` | `app/schemas/relatorios.py:87` | `BaseModel` | `default(ignore)` | (3) `custeio_institucional: CusteioInstitucionalSchema, custeio_temas_projetos_auxpe: CusteioTemasProjetosSchema, bolsas_mobilidade: BolsasMobilidadeSchema` | `—` |
| 273 | `RelatorioAnualMonitoramentoConteudo` | `app/schemas/relatorios.py:98` | `BaseModel` | `default(ignore)` | (4) `andamento_fisico_academico: str \| None, missoes_eventos_realizados: Any \| None, demonstrativo_financeiro_sintetico: Any \| None, atualizacao_producao_intelectual: Any \| None` | `—` |
| 274 | `AvaliacaoIntermediariaConteudo` | `app/schemas/relatorios.py:114` | `BaseModel` | `default(ignore)` | (4) `relatorio_consolidado_anos_1_2: str \| None, matriz_metas: Any \| None, relatorio_reducao_assimetrias: str \| None, parecer_governanca: str \| None` | `—` |
| 275 | `AvaliacaoFinalConteudo` | `app/schemas/relatorios.py:131` | `BaseModel` | `default(ignore)` | (4) `relatorio_final_consolidado: str \| None, balanco_final_metas: Any \| None, destaques_impacto_produtos: Any \| None, relatorio_sustentabilidade: str \| None` | `—` |
| 276 | `IndicadoresEvolucaoConteudo` | `app/schemas/relatorios.py:147` | `BaseModel` | `default(ignore)` | (7) `governanca_compromisso_institucional: Any \| None, novos_acordos_cooperacao: Any \| None, disciplinas_lingua_estrangeira: Any \| None, eventos_iah: Any \| None, mobilidades_continente: Any \| None, producao_intelectual_internacionalizada: Any \| None, projetos_inovacao_sociedade: Any \| None` | `—` |
| 277 | `ItemStatusRelatorio` | `app/schemas/relatorios.py:180` | `BaseModel` | `default(ignore)` | (9) `tipo_relatorio: TipoRelatorioPrestacaoEnum, titulo: str, ano_referencia: int \| None, prazo_limite: date \| None, status: StatusRelatorioEnum, campos_preenchidos: int, campos_totais: int, percentual_completude: float, itens_pendentes: list[str]` | `—` |
| 278 | `StatusRelatoriosResponse` | `app/schemas/relatorios.py:196` | `BaseModel` | `default(ignore)` | (5) `rede_id: str, completude_global: float, total_relatorios: int, relatorios_concluidos: int, relatorios: list[ItemStatusRelatorio]` | `—` |
| 279 | `SalvarRelatorioPayload` | `app/schemas/relatorios.py:209` | `BaseModel` | `default(ignore)` | (4) `conteudo: dict[str, Any], status: StatusRelatorioEnum \| None, ano_referencia: int \| None, prazo_limite: date \| None` | `—` |
| 280 | `RelatorioPrestacaoContasCreate` | `app/schemas/relatorios.py:280` | `BaseModel` | `default(ignore)` | (15) `tipo_relatorio: TipoRelatorioPrestacaoEnum, ies: str \| None, tema_id: str \| None, ano_referencia: int \| None, titulo: str \| None, prazo_limite: date \| None, status: StatusRelatorioEnum, arquivo_id: UUID \| None, protocolo_sei: str \| None, data_envio: date \| None, justificativa_nao_execucao: str \| None, percentual_metas_cumpridas: float \| None, parecer_capes: str \| None, pendencias: str \| list[str] \| None, conteudo: dict[str, Any]` | `normalizar_aliases (model_validator(mode='before'), classmethod), exigir_justificativa_abaixo_80 (model_validator(mode='after'))` |
| 281 | `RelatorioPrestacaoContasUpdate` | `app/schemas/relatorios.py:322` | `BaseModel` | `default(ignore)` | (14) `tipo_relatorio: TipoRelatorioPrestacaoEnum \| None, ies: str \| None, tema_id: str \| None, ano_referencia: int \| None, titulo: str \| None, prazo_limite: date \| None, status: StatusRelatorioEnum \| None, arquivo_id: UUID \| None, protocolo_sei: str \| None, data_envio: date \| None, justificativa_nao_execucao: str \| None, parecer_capes: str \| None, pendencias: str \| list[str] \| None, conteudo: dict[str, Any] \| None` | `normalizar_aliases (model_validator(mode='before'), classmethod)` |
| 282 | `RelatorioItemResponse` | `app/schemas/relatorios.py:346` | `BaseModel` | `ConfigDict(extra='ignore')` | (20) `id: str, rede_id: str, ies: str \| None, tema_id: str \| None, tipo: str \| None, tipo_relatorio: str \| None, ano_referencia: int \| None, titulo: str \| None, prazo: str \| None, prazo_limite: str \| None, status: str \| None, arquivo_id: str \| None, percentual_completude: float \| None, data_envio: str \| None, protocolo_sei: str \| None, percentual_metas_cumpridas: float \| None, justificativa_nao_execucao: str \| None, parecer_capes: str \| None, pendencias: list[Any] \| dict[str, Any] \| None, conteudo: dict[str, Any] \| None` | `—` |
| 283 | `ExclusaoRelatorioResponse` | `app/schemas/relatorios.py:373` | `BaseModel` | `default(ignore)` | (2) `ok: bool, id: str` | `—` |
| 284 | `RelatorioDetalheResponse` | `app/schemas/relatorios.py:378` | `BaseModel` | `ConfigDict(from_attributes=True)` | (14) `id: UUID, rede_id: str, tipo_relatorio: TipoRelatorioPrestacaoEnum, titulo: str \| None, ano_referencia: int \| None, prazo_limite: date \| None, status: StatusRelatorioEnum, conteudo: dict[str, Any], percentual_completude: float, campos_preenchidos: int, campos_totais: int, itens_pendentes: list[str], criado_em: datetime \| None, atualizado_em: datetime \| None` | `—` |
| 285 | `GerarCronogramaPayload` | `app/schemas/relatorios.py:400` | `BaseModel` | `default(ignore)` | (1) `rede: str` | `—` |
| 286 | `GerarCronogramaResponse` | `app/schemas/relatorios.py:404` | `BaseModel` | `default(ignore)` | (2) `ok: bool, relatorios: list[str]` | `—` |
| 287 | `EnvioRelatorioPayload` | `app/schemas/relatorios.py:409` | `BaseModel` | `default(ignore)` | (8) `rede: str, relatorio_id: str, protocolo_sei: str, arquivo_id: UUID \| list[UUID] \| None, data_envio: str \| None, percentual_metas_cumpridas: float \| None, justificativa_nao_execucao: str \| None, observacoes: str \| None` | `bloquear_envio_sem_80_ou_justificativa (model_validator(mode='after'))` |
| 288 | `ParecerRelatorioPayload` | `app/schemas/relatorios.py:427` | `BaseModel` | `default(ignore)` | (7) `rede: str, relatorio_id: str, resultado: str, parecer_capes: str, pendencias: list[str] \| None, prazo_resposta: str \| None, data_parecer: str \| None` | `—` |
| 289 | `DevolucaoRelatorioPayload` | `app/schemas/relatorios.py:437` | `BaseModel` | `default(ignore)` | (7) `rede: str, relatorio_id: str, valor: float, motivo: str, data: str \| None, comprovante_id: UUID \| list[UUID] \| None, numero_gru: str \| None` | `—` |
| 290 | `UploadArquivoResponse` | `app/schemas/uploads.py:12` | `BaseModel` | `ConfigDict(from_attributes=True)` | (11) `id: UUID, nome_original: str, caminho_relativo: str, mime_type: str, tamanho_bytes: int, data_upload: datetime, ok: bool, url: str, filename: str, size: int, content_type: str \| None` | `—` |

## 2.3 Matriz de Paridade Schema × ORM (103 pares) e Frontend × Backend (49 formulários/modelos)
### 2.3.1 Pares Schema Pydantic × Modelo ORM
| # | Schema (`arquivo`) | Modelo ORM (`tabela`) | Extra Config | Somente no Schema (`RISCO_PERDA_SILENCIOSA`) | Somente no ORM | Divergências |
|---:|---|---|---|---|---|---|
| 1 | `TermoPayload` (`app/schemas/colecoes_onda0.py`) | `TermoOutorga` (`termos`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `—` |
| 2 | `RepassePayload` (`app/schemas/colecoes_onda0.py`) | `RepasseRecurso` (`repasses`) | `ignore` | `—` | `anexos_formalizacao, atualizado_em, atualizado_por, criado_em, criado_por, cronograma_desembolso, fonte, historico, id, parcelas, rede_id` | `—` |
| 3 | `BeneficiarioPayload` (`app/schemas/colecoes_onda0.py`) | `BeneficiarioRede` (`beneficiarios`) | `ignore` | `—` | `atualizado_em, cpf_hash, criado_em, criado_por_pedido, has_pendencia_lattes, has_pendencia_orcid, id, orcid_afiliacao_atual, orcid_divergencias, orcid_nome, orcid_valido, rede_id, situacao_prestacao_contas` | `nome: opcional no Schema, NOT NULL sem default no ORM` |
| 4 | `DocumentoPayload` (`app/schemas/colecoes_onda0.py`) | `DocumentoRede` (`documentos`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: bolsa_id` | `atualizado_em, criado_em, id, rede_id` | `—` |
| 5 | `ReuniaoPayload` (`app/schemas/colecoes_onda0.py`) | `ReuniaoRede` (`reunioes`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: titulo` | `atualizado_em, criado_em, id, ies, rede_id` | `—` |
| 6 | `RiscoPayload` (`app/schemas/colecoes_onda0.py`) | `RiscoInstitucional` (`riscos`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: descricao` | `atualizado_em, criado_em, id, rede_id` | `titulo: opcional no Schema, NOT NULL sem default no ORM` |
| 7 | `ComunicacaoPpgPayload` (`app/schemas/colecoes_onda0.py`) | `ComunicacaoPpg` (`comunicacao_ppgs`) | `ignore` | `—` | `area, atualizado_em, criado_em, dominio, id, link_original, link_original_candidatos, link_original_ok, municipio, nota_ciclo, rede_id, traducao_confianca, uf` | `—` |
| 8 | `AcolhimentoIahPayload` (`app/schemas/colecoes_onda0.py`) | `AcolhimentoIah` (`acolhimento_iah`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: canal_atendimento, idioma_atendimento` | `atualizado_em, criado_em, dados_extras, data_fim, id, ies, rede_id` | `—` |
| 9 | `PropriedadeIntelectualPayload` (`app/schemas/colecoes_onda0.py`) | `PropriedadeIntelectual` (`propriedade_intelectual`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `titulo: opcional no Schema, NOT NULL sem default no ORM` |
| 10 | `EditalInternoPayload` (`app/schemas/colecoes_onda0.py`) | `EditalInterno` (`editais_internos`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: prazo_inscricoes` | `arquivo_decisao_recursos_id, atualizado_em, criado_em, data_limite_recurso, data_resposta_recursos, data_resultado, id, link, meios_divulgacao, prazo_recurso_dias, qtd_recursos_interpostos, rede_id, vagas` | `titulo: opcional no Schema, NOT NULL sem default no ORM` |
| 11 | `BolsaCotaPayload` (`app/schemas/colecoes_onda0.py`) | `BolsaCota` (`bolsas_cotas`) | `ignore` | `—` | `atualizado_em, atualizado_por, criado_em, criado_por, id, rede_id` | `—` |
| 12 | `DiagnosticoSwotPayload` (`app/schemas/colecoes_onda0.py`) | `DiagnosticoSwot` (`diagnostico_swot`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: ano, arquivo_id, sintese, tema_id` | `ano_referencia, atualizado_em, atualizado_por, criado_em, criado_por, historico, id, rede_id` | `—` |
| 13 | `PedidoPayload` (`app/schemas/colecoes_onda0.py`) | `Pedido` (`pedidos`) | `ConfigDict(extra='allow')` | `**RISCO_PERDA_SILENCIOSA**: arquivo_id, beneficiario_documento, tipo` | `atualizado_em, beneficiario_id, criado_em, dados_extras, destino_pais, historico, id, nivel, prazo_prestacao, prestacao, rede_id, solicitante_email, solicitante_nome, solicitante_uid, valor_aprovado` | `—` |
| 14 | `ChamadoPayload` (`app/schemas/colecoes_onda0.py`) | `Chamado` (`chamados`) | `ConfigDict(extra='allow')` | `**RISCO_PERDA_SILENCIOSA**: arquivo_id, categoria, descricao, prioridade, status, titulo` | `assunto, atualizado_em, avisado_em, criado_em, dados_extras, email, nome, rede, rede_id, resolvido_em, resolvido_por, resposta, situacao, texto, tipo, uid` | `—` |
| 15 | `EventoIaHCreate` (`app/schemas/casa.py`) | `EventoIaH` (`eventos_iah`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `—` |
| 16 | `EventoIaHUpdate` (`app/schemas/casa.py`) | `EventoIaH` (`eventos_iah`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `data_realizacao: opcional no Schema, NOT NULL sem default no ORM; descricao: opcional no Schema, NOT NULL sem default no ORM; instituicao_id: opcional no Schema, NOT NULL sem default no ORM; tipo_evento: opcional no Schema, NOT NULL sem default no ORM; titulo: opcional no Schema, NOT NULL sem default no ORM` |
| 17 | `PresencaEstrangeiroCreate` (`app/schemas/casa.py`) | `PresencaEstrangeiro` (`presencas_estrangeiros`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `—` |
| 18 | `PresencaEstrangeiroUpdate` (`app/schemas/casa.py`) | `PresencaEstrangeiro` (`presencas_estrangeiros`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `categoria: opcional no Schema, NOT NULL sem default no ORM; data_inicio: opcional no Schema, NOT NULL sem default no ORM; instituicao_id: opcional no Schema, NOT NULL sem default no ORM; nome: opcional no Schema, NOT NULL sem default no ORM; pais_origem: opcional no Schema, NOT NULL sem default no ORM; tipo_vinculo: opcional no Schema, NOT NULL sem default no ORM` |
| 19 | `AcolhimentoIahCreate` (`app/schemas/casa.py`) | `AcolhimentoIah` (`acolhimento_iah`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: equipe_responsavel, paises_representados, periodicidade` | `atualizado_em, criado_em, dados_extras, id, qtd_atendidos_internacional, rede_id` | `—` |
| 20 | `AcolhimentoIahUpdate` (`app/schemas/casa.py`) | `AcolhimentoIah` (`acolhimento_iah`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: equipe_responsavel, paises_representados, periodicidade` | `atualizado_em, criado_em, dados_extras, id, qtd_atendidos_internacional, rede_id` | `—` |
| 21 | `PainelConfigUpdate` (`app/schemas/configuracao.py`) | `PainelConfig` (`painel_config`) | `ignore` | `—` | `atualizado_em, numero_processo_capes, rede_id, resultado_final_arquivo_id, resultado_final_colocacao, resultado_final_data, resultado_final_sei, tecnico_capes_email, tecnico_capes_nome` | `—` |
| 22 | `AcordoCooperacaoCreate` (`app/schemas/cooperacao.py`) | `AcordoCooperacao` (`acordos_cooperacao`) | `ignore` | `is_parceiro_nao_academico, qtd_alunos_beneficiados, tipo_titulacao` | `atualizado_em, criado_em, fonte_externa_id, id, origem, rede_id, ror_id, ror_nome, ror_pais, ror_score` | `regiao_geografica: opcional no Schema, NOT NULL sem default no ORM; tipo_parceria: opcional no Schema, NOT NULL sem default no ORM` |
| 23 | `AcordoCooperacaoUpdate` (`app/schemas/cooperacao.py`) | `AcordoCooperacao` (`acordos_cooperacao`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: is_parceiro_nao_academico, qtd_alunos_beneficiados, tipo_titulacao` | `atualizado_em, criado_em, fonte_externa_id, id, origem, rede_id, ror_id, ror_nome, ror_pais, ror_score` | `instituicao_id: opcional no Schema, NOT NULL sem default no ORM; nome_parceiro: opcional no Schema, NOT NULL sem default no ORM; pais: opcional no Schema, NOT NULL sem default no ORM; regiao_geografica: opcional no Schema, NOT NULL sem default no ORM; tipo_parceria: opcional no Schema, NOT NULL sem default no ORM` |
| 24 | `CotutelaDuplaTitulacaoCreate` (`app/schemas/cooperacao.py`) | `CotutelaDuplaTitulacao` (`cotutelas_dupla_titulacao`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `tipo_titulacao: opcional no Schema, NOT NULL sem default no ORM` |
| 25 | `CotutelaDuplaTitulacaoUpdate` (`app/schemas/cooperacao.py`) | `CotutelaDuplaTitulacao` (`cotutelas_dupla_titulacao`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: is_parceiro_nao_academico, nivel_abrangencia` | `atualizado_em, criado_em, id, rede_id` | `ies_estrangeira: opcional no Schema, NOT NULL sem default no ORM; ppg_id: opcional no Schema, NOT NULL sem default no ORM; tipo_titulacao: opcional no Schema, NOT NULL sem default no ORM` |
| 26 | `BancaInternacionalCreate` (`app/schemas/cooperacao.py`) | `BancaInternacional` (`bancas_internacionais`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `—` |
| 27 | `BancaInternacionalUpdate` (`app/schemas/cooperacao.py`) | `BancaInternacional` (`bancas_internacionais`) | `ignore` | `—` | `atualizado_em, criado_em, id, is_brics, rede_id, regiao_geografica` | `data_defesa: opcional no Schema, NOT NULL sem default no ORM; discente_nome: opcional no Schema, NOT NULL sem default no ORM; formato: opcional no Schema, NOT NULL sem default no ORM; ies_estrangeira: opcional no Schema, NOT NULL sem default no ORM; membro_estrangeiro_nome: opcional no Schema, NOT NULL sem default no ORM; nivel: opcional no Schema, NOT NULL sem default no ORM; pais_estrangeiro: opcional no Schema, NOT NULL sem default no ORM; ppg_id: opcional no Schema, NOT NULL sem default no ORM; titulo_trabalho: opcional no Schema, NOT NULL sem default no ORM` |
| 28 | `ProjetoCooperacaoAcademicaCreate` (`app/schemas/cooperacao.py`) | `ProjetoCooperacaoAcademica` (`projetos_cooperacao_academica`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `—` |
| 29 | `ProjetoCooperacaoAcademicaUpdate` (`app/schemas/cooperacao.py`) | `ProjetoCooperacaoAcademica` (`projetos_cooperacao_academica`) | `ignore` | `—` | `atualizado_em, criado_em, id, is_brics, rede_id, regiao_geografica` | `fomento: opcional no Schema, NOT NULL sem default no ORM; ies_estrangeira_parceira: opcional no Schema, NOT NULL sem default no ORM; instituicao_id: opcional no Schema, NOT NULL sem default no ORM; nome_projeto: opcional no Schema, NOT NULL sem default no ORM` |
| 30 | `RedeInternacionalCreate` (`app/schemas/cooperacao.py`) | `RedeInternacional` (`redes_internacionais`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `ano_ingresso: obrigatório no Schema, nullable=True no ORM; pais_sede: obrigatório no Schema, nullable=True no ORM` |
| 31 | `RedeInternacionalUpdate` (`app/schemas/cooperacao.py`) | `RedeInternacional` (`redes_internacionais`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `instituicao_id: opcional no Schema, NOT NULL sem default no ORM; nome_rede: opcional no Schema, NOT NULL sem default no ORM` |
| 32 | `VisibilidadeInternacionalCreate` (`app/schemas/cooperacao.py`) | `VisibilidadeInternacional` (`visibilidade_internacional`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `—` |
| 33 | `VisibilidadeInternacionalUpdate` (`app/schemas/cooperacao.py`) | `VisibilidadeInternacional` (`visibilidade_internacional`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `instituicao_id: opcional no Schema, NOT NULL sem default no ORM; tipo_registro: opcional no Schema, NOT NULL sem default no ORM; titulo: opcional no Schema, NOT NULL sem default no ORM` |
| 34 | `DisciplinaIocCreate` (`app/schemas/curriculo.py`) | `DisciplinaIoc` (`disciplinas_ioc`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `—` |
| 35 | `DisciplinaIocUpdate` (`app/schemas/curriculo.py`) | `DisciplinaIoc` (`disciplinas_ioc`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `ano_letivo: opcional no Schema, NOT NULL sem default no ORM; idioma: opcional no Schema, NOT NULL sem default no ORM; nome: opcional no Schema, NOT NULL sem default no ORM; ppg_id: opcional no Schema, NOT NULL sem default no ORM; semestre: opcional no Schema, NOT NULL sem default no ORM` |
| 36 | `IniciativaIocCreate` (`app/schemas/curriculo.py`) | `IniciativaIoc` (`iniciativas_ioc`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: is_seminario_anual_rede` | `atualizado_em, criado_em, id, rede_id` | `—` |
| 37 | `IniciativaIocUpdate` (`app/schemas/curriculo.py`) | `IniciativaIoc` (`iniciativas_ioc`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `data_inicio: opcional no Schema, NOT NULL sem default no ORM; instituicao_id: opcional no Schema, NOT NULL sem default no ORM; nome: opcional no Schema, NOT NULL sem default no ORM; tipo: opcional no Schema, NOT NULL sem default no ORM` |
| 38 | `DiagnosticoIesCreate` (`app/schemas/diagnostico.py`) | `DiagnosticoIes` (`diagnostico_ies`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: ppgs, ppgs_temas` | `data_envio, data_homologacao, dirigente_cargo, dirigente_inicio_mandato, dirigente_nome, homologada_resultado_final, openalex_id, rede_id, ror_id` | `—` |
| 39 | `DiagnosticoIesUpdate` (`app/schemas/diagnostico.py`) | `DiagnosticoIes` (`diagnostico_ies`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: ppgs, ppgs_temas` | `cnpj, data_envio, data_homologacao, dirigente_cargo, dirigente_inicio_mandato, dirigente_nome, endereco_sede, homologada_resultado_final, ies, municipio, natureza_juridica, nome_completo, openalex_id, outras_iniciativas, rede_id, ror_id` | `—` |
| 40 | `GovernancaIesCreate` (`app/schemas/diagnostico.py`) | `GovernancaIes` (`governanca_ies`) | `ignore` | `—` | `id, ppgs_nota_3, ppgs_nota_4, ppgs_total_porte, rede_id` | `ano: obrigatório no Schema, nullable=True no ORM` |
| 41 | `GovernancaIesUpdate` (`app/schemas/diagnostico.py`) | `GovernancaIes` (`governanca_ies`) | `ignore` | `—` | `ano, id, ies, ppgs_nota_3, ppgs_nota_4, ppgs_total_porte, rede_id, semeado_de` | `—` |
| 42 | `MembroComiteCreate` (`app/schemas/governanca.py`) | `MembroComite` (`membros_comite`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: is_coordenadora, tipo_comite` | `atualizado_em, comite_id, criado_em, data_comunicacao_capes, id, indicado_por_reuniao_id, nacionalidade, possui_visto_permanente, rede_id` | `—` |
| 43 | `ComiteCreate` (`app/schemas/governanca.py`) | `ComiteRede` (`comites`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: membros` | `ano_vigencia, arquivo_ato_criacao_id, atualizado_em, criado_em, id, rede_id` | `—` |
| 44 | `PlanoGovernancaUpdate` (`app/schemas/governanca.py`) | `PlanoGovernanca` (`plano_governanca`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `—` |
| 45 | `MarcoGovernancaCreate` (`app/schemas/governanca.py`) | `MarcoGovernanca` (`marcos_governanca`) | `ignore` | `—` | `atualizado_em, criado_em, id, liberacao_recursos_suspensa, projeto_id, rede_id, reuniao_id` | `—` |
| 46 | `MarcoGovernancaUpdate` (`app/schemas/governanca.py`) | `MarcoGovernanca` (`marcos_governanca`) | `ignore` | `—` | `atualizado_em, criado_em, id, ies, liberacao_recursos_suspensa, projeto_id, rede_id, reuniao_id, tema_id` | `data_limite_capes: opcional no Schema, NOT NULL sem default no ORM; tipo_marco: opcional no Schema, NOT NULL sem default no ORM` |
| 47 | `AcaoComunicacaoCreate` (`app/schemas/governanca.py`) | `AcaoComunicacao` (`acoes_comunicacao`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: arquivo_comprovacao_id, ies` | `atualizado_em, criado_em, id, link_ok, link_status, link_verificado_em, rede_id` | `—` |
| 48 | `AcaoComunicacaoUpdate` (`app/schemas/governanca.py`) | `AcaoComunicacao` (`acoes_comunicacao`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: arquivo_comprovacao_id, ies` | `atualizado_em, criado_em, id, link_ok, link_status, link_verificado_em, rede_id` | `data_publicacao: opcional no Schema, NOT NULL sem default no ORM; idioma: opcional no Schema, NOT NULL sem default no ORM; tipo_midia: opcional no Schema, NOT NULL sem default no ORM; titulo_acao: opcional no Schema, NOT NULL sem default no ORM` |
| 49 | `PlanoGovernancaRedeCreate` (`app/schemas/governanca.py`) | `PlanoGovernanca` (`plano_governanca`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: distribuicao_equitativa, distribuicao_equitativa_comite_gestor, estrategias, estrategias_comunicacao_divulgacao, gestao_riscos_estrategia` | `atualizado_em, criado_em, id, rede_id` | `—` |
| 50 | `RiscoInstitucionalCreate` (`app/schemas/governanca.py`) | `RiscoInstitucional` (`riscos`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: descricao` | `ano_referencia, atualizado_em, criado_em, evidencia_arquivo_id, id, instituicao_id, prazo_mitigacao, rede_id, tema_id` | `titulo: opcional no Schema, NOT NULL sem default no ORM` |
| 51 | `CompartilhamentoInfraestruturaCreate` (`app/schemas/governanca.py`) | `CompartilhamentoInfraestrutura` (`compartilhamento_infraestrutura`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `—` |
| 52 | `CompartilhamentoInfraestruturaUpdate` (`app/schemas/governanca.py`) | `CompartilhamentoInfraestrutura` (`compartilhamento_infraestrutura`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `ies_beneficiaria_id: opcional no Schema, NOT NULL sem default no ORM; ies_cedente_id: opcional no Schema, NOT NULL sem default no ORM; tipo_infraestrutura: opcional no Schema, NOT NULL sem default no ORM` |
| 53 | `ParceiroNaoAcademicoCreate` (`app/schemas/impacto.py`) | `ParceiroNaoAcademico` (`parceiros_nao_academicos`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id, ror_id, ror_nome, ror_pais, ror_score` | `—` |
| 54 | `ParceiroNaoAcademicoUpdate` (`app/schemas/impacto.py`) | `ParceiroNaoAcademico` (`parceiros_nao_academicos`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id, ror_id, ror_nome, ror_pais, ror_score` | `instituicao_id: opcional no Schema, NOT NULL sem default no ORM; justificativa: opcional no Schema, NOT NULL sem default no ORM; nome_entidade: opcional no Schema, NOT NULL sem default no ORM; tema_id: opcional no Schema, NOT NULL sem default no ORM; tipo_entidade: opcional no Schema, NOT NULL sem default no ORM` |
| 55 | `ProducaoImpactoSociedadeCreate` (`app/schemas/impacto.py`) | `ProducaoImpactoSociedade` (`producoes_impacto_sociedade`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `—` |
| 56 | `ProducaoImpactoSociedadeUpdate` (`app/schemas/impacto.py`) | `ProducaoImpactoSociedade` (`producoes_impacto_sociedade`) | `ConfigDict(extra='ignore')` | `—` | `atualizado_em, criado_em, id, rede_id` | `instituicao_id: opcional no Schema, NOT NULL sem default no ORM; titulo: opcional no Schema, NOT NULL sem default no ORM` |
| 57 | `DimensaoIndicadorCreate` (`app/schemas/indicadores.py`) | `DimensaoIndicador` (`dimensao_indicador`) | `ignore` | `—` | `ano_referencia, atualizado_em, calculado_em, chave, formula, id, limitacao, rede_id, valor_mudou_em` | `dim: obrigatório no Schema, nullable=True no ORM; nome: obrigatório no Schema, nullable=True no ORM` |
| 58 | `DimensaoIndicadorUpdate` (`app/schemas/indicadores.py`) | `DimensaoIndicador` (`dimensao_indicador`) | `ignore` | `—` | `ano_referencia, atualizado_em, calculado_em, chave, data_inicio, dim, formula, id, limitacao, nome, rede_id, valor_mudou_em` | `—` |
| 59 | `DimensaoBaselineCreate` (`app/schemas/indicadores.py`) | `DimensaoBaselineItem` (`dimensao_baseline_item`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: label, ordem, vals` | `ano_referencia, arquivo_id, criado_em, dimensao, fonte, id, rede_id, subdimensao_codigo, unidade, valor` | `—` |
| 60 | `DimensaoBaselineUpdate` (`app/schemas/indicadores.py`) | `DimensaoBaselineItem` (`dimensao_baseline_item`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: label, ordem, vals` | `ano_referencia, arquivo_id, criado_em, dimensao, fonte, id, ies, rede_id, subdimensao_codigo, unidade, valor` | `—` |
| 61 | `CadastrarMembroPayload` (`app/schemas/membros.py`) | `MembroRede` (`membros_rede`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: cpf, documento_id, rede` | `ativo, atualizado_em, cadastrado_em, cadastrado_por, cpf_hash, cpf_ultimos2, criado_em, data_fim, desativado_por, documento_prazo, historico, id, motivo_saida, rede_id, status, suspenso_em, suspenso_por` | `—` |
| 62 | `AlterarMembroPayload` (`app/schemas/membros.py`) | `MembroRede` (`membros_rede`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: cpf, documento_id, rede, uid` | `ativo, atualizado_em, cadastrado_em, cadastrado_por, cpf_hash, cpf_ultimos2, criado_em, data_fim, desativado_por, documento_prazo, historico, id, motivo_saida, rede_id, status, suspenso_em, suspenso_por` | `papel: opcional no Schema, NOT NULL sem default no ORM` |
| 63 | `SolicitarComiteGestorPayload` (`app/schemas/membros.py`) | `SolicitacaoComiteGestor` (`solicitacoes_comite_gestor`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: documento_id, rede` | `criado_em, rede_id, status` | `—` |
| 64 | `MeusDadosPayload` (`app/schemas/membros.py`) | `BeneficiarioRede` (`beneficiarios`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: cargo, consentimento_lgpd, lattes, orcid` | `ano, arquivo_id, atualizado_em, base_legal_tratamento, cadastro_completo, codigo_sucupira_ppg, cpf_hash, criado_em, criado_por_pedido, data_consentimento, data_expurgo_prevista, email, finalidade_tratamento, has_pendencia_lattes, has_pendencia_orcid, id, ies, lattes_id, orcid_afiliacao_atual, orcid_divergencias, orcid_id, orcid_nome, orcid_valido, ordem, origem, rede_id, situacao_prestacao_contas, tema_id` | `—` |
| 65 | `DiagnosticoMobilidadeCreate` (`app/schemas/mobilidade.py`) | `DiagnosticoMobilidade` (`diagnostico_mobilidade`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `continente: opcional no Schema, NOT NULL sem default no ORM` |
| 66 | `DiagnosticoMobilidadeUpdate` (`app/schemas/mobilidade.py`) | `DiagnosticoMobilidade` (`diagnostico_mobilidade`) | `ignore` | `—` | `atualizado_em, criado_em, id, is_brics, mantenedora, rede_id` | `continente: opcional no Schema, NOT NULL sem default no ORM; instituicao_id: opcional no Schema, NOT NULL sem default no ORM; modalidade: opcional no Schema, NOT NULL sem default no ORM; tipo_fluxo: opcional no Schema, NOT NULL sem default no ORM` |
| 67 | `BolsaMobilidadeCreate` (`app/schemas/mobilidade.py`) | `BolsaMobilidade` (`bolsas_mobilidade`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: anexos, beneficiario_documento, beneficiario_email, beneficiario_lattes, beneficiario_orcid, justificativa_indicacao` | `atualizado_em, atualizado_por, criado_em, criado_por, data_retorno_previsto, finalidade_capacitacao, id, intersticio_adiado_ate, qtd_dependentes, rede_id, situacao_retorno, valor_adicional_dependente_deslocamento, valor_adicional_dependente_instalacao, valor_adicional_dependente_mensal, valor_adicional_dependente_seguro` | `beneficiario_nome: obrigatório no Schema, nullable=True no ORM` |
| 68 | `BolsaMobilidadeUpdate` (`app/schemas/mobilidade.py`) | `BolsaMobilidade` (`bolsas_mobilidade`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: anexos` | `atualizado_em, atualizado_por, continente, criado_em, criado_por, data_retorno_previsto, finalidade_capacitacao, id, intersticio_adiado_ate, is_brics, qtd_dependentes, rede_id, situacao_retorno, valor_adicional_dependente_deslocamento, valor_adicional_dependente_instalacao, valor_adicional_dependente_mensal, valor_adicional_dependente_seguro` | `instituicao_id: opcional no Schema, NOT NULL sem default no ORM; modalidade: opcional no Schema, NOT NULL sem default no ORM; tipo_fluxo: opcional no Schema, NOT NULL sem default no ORM` |
| 69 | `MissaoTrabalhoCreate` (`app/schemas/mobilidade.py`) | `MissaoTrabalho` (`missoes_trabalho`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: beneficiario_id` | `afastamento_arquivo_id, atualizado_em, atualizado_por, criado_em, criado_por, data_pagamento_diaria, formato, id, rede_id, seguro_cortesia, taxa_conversao_bc` | `membro_nome: obrigatório no Schema, nullable=True no ORM; pais_destino: obrigatório no Schema, nullable=True no ORM` |
| 70 | `MissaoTrabalhoUpdate` (`app/schemas/mobilidade.py`) | `MissaoTrabalho` (`missoes_trabalho`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: beneficiario_id` | `afastamento_arquivo_id, atualizado_em, atualizado_por, continente, criado_em, criado_por, data_pagamento_diaria, formato, id, is_brics, rede_id, seguro_cortesia, taxa_conversao_bc` | `duracao_dias: opcional no Schema, NOT NULL sem default no ORM; titulo: opcional no Schema, NOT NULL sem default no ORM` |
| 71 | `EditalInternoCreate` (`app/schemas/mobilidade.py`) | `EditalInterno` (`editais_internos`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `—` |
| 72 | `EditalInternoUpdate` (`app/schemas/mobilidade.py`) | `EditalInterno` (`editais_internos`) | `ConfigDict(extra='ignore')` | `—` | `atualizado_em, criado_em, id, rede_id` | `titulo: opcional no Schema, NOT NULL sem default no ORM` |
| 73 | `OrcamentoCreate` (`app/schemas/orcamento.py`) | `Orcamento` (`orcamento`) | `ignore` | `—` | `atualizado_por, criado_por, devolvido, rede_id` | `exercicio: obrigatório no Schema, nullable=True no ORM` |
| 74 | `OrcamentoUpdate` (`app/schemas/orcamento.py`) | `Orcamento` (`orcamento`) | `ignore` | `—` | `atualizado_por, criado_por, devolvido, exercicio, fonte, id, rede_id, tipo_recurso_auxpe, vedacao_verificada` | `—` |
| 75 | `RegistrarRepassePayload` (`app/schemas/orcamento.py`) | `RepasseRecurso` (`repasses`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: motivo, rede, valor_total, vigencia` | `ano, arquivo_id, atualizado_em, atualizado_por, chave, criado_em, criado_por, data_repasse, habilitacao_exterior_ate, historico, id, numero_ordem_bancaria, rede_id, tema_id, valor_bruto, valor_liquido, valor_repassado, vigencia_fim, vigencia_inicio` | `numero_processo: obrigatório no Schema, nullable=True no ORM; prazo_prestacao_contas: obrigatório no Schema, nullable=True no ORM; tipo_instrumento: obrigatório no Schema, nullable=True no ORM` |
| 76 | `RegistrarDespesaPayload` (`app/schemas/orcamento.py`) | `DespesaRede` (`despesas`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: comprovante_despesa, comprovante_despesa_id, comprovante_viagem, escopo, favorecido, justificativa_estouro, justificativa_exercicio, nivel, nome, permitir_estouro, pesquisa_preco, rede, sequencia, titular_conta_documento, vedacoes_verificadas` | `arquivo_id, atualizado_em, atualizado_por, beneficiario_id, cancelada, chave, criado_em, criado_por, dados_extras, favorecido_documento, favorecido_nome, favorecido_socios_declarados, favorecido_tipo_documento, id, instituicao_id, meio_pagamento_auxpe, moeda, plano_trabalho_id, rede_id, status, taxa_conversao, tema, tema_id, valor_moeda_original, vedacao_verificada` | `data_despesa: obrigatório no Schema, nullable=True no ORM; forma_pagamento: obrigatório no Schema, nullable=True no ORM; numero_comprovante: obrigatório no Schema, nullable=True no ORM; repasse_id: obrigatório no Schema, nullable=True no ORM; tipo_despesa: obrigatório no Schema, nullable=True no ORM; valor: obrigatório no Schema, nullable=True no ORM` |
| 77 | `CorrigirOrcamentoPayload` (`app/schemas/orcamento.py`) | `Orcamento` (`orcamento`) | `ConfigDict(extra='forbid')` | `**RISCO_PERDA_SILENCIOSA**: ativa, data_empenho, ies_tema, motivo, numero_instrumento, ordem` | `arquivo_autorizacao_id, arquivo_id, atualizado_por, autorizacao_previa_capes_data, autorizacao_previa_capes_numero, criado_por, devolvido, executado, exercicio, fonte, fonte_nome, id, ies, instituicao_id, nivel, permitir_remanejamento, rede_id, rubrica, tema, tema_id, tipo_recurso_auxpe, vedacao_verificada` | `—` |
| 78 | `CorrigirRepassePayload` (`app/schemas/orcamento.py`) | `RepasseRecurso` (`repasses`) | `ConfigDict(extra='forbid')` | `**RISCO_PERDA_SILENCIOSA**: cartao_pesquisa, declaracao_veracidade, diligencias, motivo, prorrogacao, rendimentos_aplicacao, valor_total, vigencia` | `ano, arquivo_id, atualizado_em, atualizado_por, chave, criado_em, criado_por, data_repasse, fonte, habilitacao_exterior_ate, historico, id, numero_ordem_bancaria, numero_processo, rede_id, tema_id, tipo_instrumento, valor_bruto, valor_liquido, valor_repassado, vigencia_fim, vigencia_inicio` | `—` |
| 79 | `CorrigirDespesaPayload` (`app/schemas/orcamento.py`) | `DespesaRede` (`despesas`) | `ConfigDict(extra='forbid')` | `**RISCO_PERDA_SILENCIOSA**: analise, cancelar, comprovante_despesa, comprovante_viagem, favorecido, motivo, permitir_estouro, pesquisa_preco` | `arquivo_id, atualizado_em, atualizado_por, beneficiario_id, cancelada, chave, criado_em, criado_por, dados_extras, exercicio, favorecido_documento, favorecido_nome, favorecido_socios_declarados, favorecido_tipo_documento, fonte, id, ies, instituicao_id, justificativa_necessidade, meio_pagamento_auxpe, moeda, numero_comprovante, plano_trabalho_id, rede_id, rubrica, status, subrubrica_codigo, taxa_conversao, tema, tema_id, valor_moeda_original, vedacao_verificada` | `—` |
| 80 | `OrcamentoEnvelopeCreate` (`app/schemas/orcamento.py`) | `Orcamento` (`orcamento`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: agenciaFinanciadora, linhas, valorTotalAprovado, vigenciaFim, vigenciaInicio` | `aprovado, arquivo_autorizacao_id, arquivo_id, atualizado_por, autorizacao_previa_capes_data, autorizacao_previa_capes_numero, coordenador, criado_por, devolvido, executado, exercicio, fonte, fonte_nome, id, ies, instituicao_id, instrumento_repasse, missao_parametros, natureza_despesa, nivel, papel, permitir_remanejamento, projeto_id, rede_id, rubrica, solicitado, tema, tema_id, tipo_recurso_auxpe, valor_empenhado, vedacao_verificada` | `—` |
| 81 | `OrcamentoEnvelopeUpdate` (`app/schemas/orcamento.py`) | `Orcamento` (`orcamento`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: agenciaFinanciadora, linhas, valorTotalAprovado, vigenciaFim, vigenciaInicio` | `aprovado, arquivo_autorizacao_id, arquivo_id, atualizado_por, autorizacao_previa_capes_data, autorizacao_previa_capes_numero, coordenador, criado_por, devolvido, executado, exercicio, fonte, fonte_nome, id, ies, instituicao_id, instrumento_repasse, missao_parametros, natureza_despesa, nivel, papel, permitir_remanejamento, projeto_id, rede_id, rubrica, solicitado, tema, tema_id, tipo_recurso_auxpe, valor_empenhado, vedacao_verificada` | `—` |
| 82 | `ContrapartidaCreate` (`app/schemas/orcamento.py`) | `Contrapartida` (`contrapartidas`) | `ignore` | `—` | `atualizado_em, atualizado_por, criado_em, criado_por, id, obrigatoria, rede_id` | `codigo_contrapartida: obrigatório no Schema, nullable=True no ORM` |
| 83 | `FapCreate` (`app/schemas/orcamento.py`) | `Fap` (`faps`) | `ignore` | `—` | `atualizado_em, atualizado_por, criado_em, criado_por, id, rede_id` | `—` |
| 84 | `BolsaCotaCreate` (`app/schemas/orcamento.py`) | `BolsaMobilidade` (`bolsas_mobilidade`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: alocacao_instancia, alocacao_projeto_id, alocacao_tema, destino, ies, quantidade, tema, valor_original_aprovado, valor_total, valor_unitario` | `acordo_id, arquivo_id, atualizado_em, atualizado_por, beneficiario_id, beneficiario_nome, bolsa_origem_id, categoria_beneficiario, com_acordo, continente, criado_em, criado_por, data_fim, data_inicio, data_retomada, data_retorno_brasil, data_retorno_previsto, data_suspensao, declaracao_ausencia_parentesco, declaracao_nao_acumulacao, duracao_acumulada_meses, duracao_dias, edital_interno_id, finalidade_capacitacao, fonte_recurso, formato, id, instituicao_id, intersticio_adiado_ate, intersticio_fim, intersticio_inicio, is_brics, is_cidade_alto_custo, janela, moeda, motivo_suspensao, origem_registro, pais_destino, pais_origem, ppg_id, qtd_dependentes, qtd_periodos_fracionamento, rede_id, situacao_retorno, situacao_selecao, status, taxa_conversao, tema_id, tipo_fluxo, valor_adicional_dependente_deslocamento, valor_adicional_dependente_instalacao, valor_adicional_dependente_mensal, valor_adicional_dependente_seguro, valor_adicional_localidade, valor_auxilio_deslocamento, valor_auxilio_instalacao, valor_mensal, valor_mensalidade, valor_seguro_saude, valor_total_concessao` | `modalidade: opcional no Schema, NOT NULL sem default no ORM` |
| 85 | `BolsaCotaUpdate` (`app/schemas/orcamento.py`) | `BolsaMobilidade` (`bolsas_mobilidade`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: alocacao_instancia, alocacao_projeto_id, alocacao_tema, destino, ies, quantidade, tema, valor_original_aprovado, valor_total, valor_unitario` | `acordo_id, arquivo_id, atualizado_em, atualizado_por, beneficiario_id, beneficiario_nome, bolsa_origem_id, categoria_beneficiario, com_acordo, continente, criado_em, criado_por, data_fim, data_inicio, data_retomada, data_retorno_brasil, data_retorno_previsto, data_suspensao, declaracao_ausencia_parentesco, declaracao_nao_acumulacao, duracao_acumulada_meses, duracao_dias, edital_interno_id, finalidade_capacitacao, fonte_recurso, formato, id, instituicao_id, intersticio_adiado_ate, intersticio_fim, intersticio_inicio, is_brics, is_cidade_alto_custo, janela, moeda, motivo_suspensao, origem_registro, pais_destino, pais_origem, ppg_id, qtd_dependentes, qtd_periodos_fracionamento, rede_id, situacao_retorno, situacao_selecao, status, taxa_conversao, tema_id, tipo_fluxo, valor_adicional_dependente_deslocamento, valor_adicional_dependente_instalacao, valor_adicional_dependente_mensal, valor_adicional_dependente_seguro, valor_adicional_localidade, valor_auxilio_deslocamento, valor_auxilio_instalacao, valor_mensal, valor_mensalidade, valor_seguro_saude, valor_total_concessao` | `modalidade: opcional no Schema, NOT NULL sem default no ORM` |
| 86 | `ParametrosOrcamentariosPayload` (`app/schemas/orcamento.py`) | `RedeParametrosOrcamentarios` (`rede_parametros_orcamentarios`) | `ignore` | `—` | `atualizado_em, criado_em, data_readequacao, porte_agregado_limitado, rede_id, teto_anual, teto_total_4_anos` | `—` |
| 87 | `PedidoGenericoPayload` (`app/schemas/pedidos.py`) | `Pedido` (`pedidos`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: calculo_campos, campos_valores, memoria_calculo` | `ano, atualizado_em, beneficiario_vinculo, criado_em, dados_extras, destino_pais, historico, nivel, prazo_prestacao, prestacao, rede_id, solicitante_email, solicitante_nome, solicitante_uid, tema_id, valor_aprovado` | `—` |
| 88 | `TemaCreate` (`app/schemas/planejamento.py`) | `Tema` (`tema`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: user_id` | `coordenador_adimplente_capes, coordenador_data_titulacao, coordenador_declaracao_cadin, indicado_por_reuniao_id, numero_auxpe, rede_id` | `—` |
| 89 | `TemaUpdate` (`app/schemas/planejamento.py`) | `Tema` (`tema`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: user_id` | `coordenador_adimplente_capes, coordenador_data_titulacao, coordenador_declaracao_cadin, indicado_por_reuniao_id, nome, numero_auxpe, rede_id` | `—` |
| 90 | `PlanoAcaoCreate` (`app/schemas/planejamento.py`) | `PlanoAcao` (`plano_acao`) | `ignore` | `—` | `id, rede_id` | `—` |
| 91 | `PlanoAcaoUpdate` (`app/schemas/planejamento.py`) | `PlanoAcao` (`plano_acao`) | `ignore` | `—` | `id, rede_id, tema_nome` | `—` |
| 92 | `PlanoAcaoPeiCreate` (`app/schemas/planejamento.py`) | `PlanoAcaoPei` (`plano_acao_pei`) | `ignore` | `—` | `ano_referencia, anuencia_arquivo_id, anuencia_cargo, anuencia_data, anuencia_responsavel_nome, id, pdi_fim, pdi_inicio, pdi_link, rede_id` | `—` |
| 93 | `PlanoAcaoPeiUpdate` (`app/schemas/planejamento.py`) | `PlanoAcaoPei` (`plano_acao_pei`) | `ignore` | `—` | `ano_referencia, anuencia_arquivo_id, anuencia_cargo, anuencia_data, anuencia_responsavel_nome, id, pdi_fim, pdi_inicio, pdi_link, rede_id` | `ies: opcional no Schema, NOT NULL sem default no ORM` |
| 94 | `TemaPpgCreate` (`app/schemas/planejamento.py`) | `Tema` (`tema`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: area_avaliacao, codigo_ppg, declaracao_sem_sombreamento, elegivel_fomento, idhm_ate_0699, idhm_municipio, ies, ies_representante_sucupira, is_ies_coordenadora, is_ppg_em_rede, modalidade, municipio_ppg, natureza_ppg, nome_ppg, nota, quadrienio_referencia, situacao_ppg, tema_nome, uf_ppg` | `ano_referencia, coordenador, coordenador_adimplente_capes, coordenador_aposentado, coordenador_cpf, coordenador_data_titulacao, coordenador_declaracao_cadin, coordenador_id, coordenador_ppg, coordenador_regime_vinculo, coordenadores, grandes_areas, ies_participantes, indicado_por_reuniao_id, justificativa, nome, numero, numero_auxpe, objetivos, ods, politicas, ppgs, rede_id` | `—` |
| 95 | `ProjetoCreate` (`app/schemas/planejamento.py`) | `Projeto` (`projeto`) | `ignore` | `—` | `atualizado_em, coordenador_cpf_hash, criado_em, data_comunicacao_capes, evento_impeditivo_data, evento_impeditivo_tipo, rede_id` | `—` |
| 96 | `ProjetoUpdate` (`app/schemas/planejamento.py`) | `Projeto` (`projeto`) | `ignore` | `—` | `atualizado_em, coordenador_cpf_hash, criado_em, data_comunicacao_capes, evento_impeditivo_data, evento_impeditivo_tipo, id, rede_id` | `tema_id: opcional no Schema, NOT NULL sem default no ORM; titulo: opcional no Schema, NOT NULL sem default no ORM` |
| 97 | `ProducaoIntelectualCreate` (`app/schemas/producoes.py`) | `ProducaoIntelectual` (`producoes_intelectuais`) | `ignore` | `—` | `atualizado_em, criado_em, id, idioma_credito, rede_id` | `—` |
| 98 | `ProducaoIntelectualUpdate` (`app/schemas/producoes.py`) | `ProducaoIntelectual` (`producoes_intelectuais`) | `ignore` | `—` | `atualizado_em, criado_em, id, idioma_credito, rede_id` | `instituicao_id: opcional no Schema, NOT NULL sem default no ORM; tema_id: opcional no Schema, NOT NULL sem default no ORM; titulo: opcional no Schema, NOT NULL sem default no ORM` |
| 99 | `PropriedadeIntelectualCreate` (`app/schemas/producoes.py`) | `PropriedadeIntelectual` (`propriedade_intelectual`) | `ignore` | `—` | `atualizado_em, criado_em, id, rede_id` | `—` |
| 100 | `PropriedadeIntelectualUpdate` (`app/schemas/producoes.py`) | `PropriedadeIntelectual` (`propriedade_intelectual`) | `ConfigDict(extra='ignore')` | `—` | `atualizado_em, criado_em, id, rede_id` | `titulo: opcional no Schema, NOT NULL sem default no ORM` |
| 101 | `RelatorioPrestacaoContasCreate` (`app/schemas/relatorios.py`) | `RelatorioPrestacaoContas` (`relatorios_prestacao_contas`) | `ignore` | `—` | `atualizado_em, campos_preenchidos, campos_totais, chave, criado_em, id, percentual_completude, rede_id` | `—` |
| 102 | `RelatorioPrestacaoContasUpdate` (`app/schemas/relatorios.py`) | `RelatorioPrestacaoContas` (`relatorios_prestacao_contas`) | `ignore` | `—` | `atualizado_em, campos_preenchidos, campos_totais, chave, criado_em, id, percentual_completude, percentual_metas_cumpridas, rede_id` | `tipo_relatorio: opcional no Schema, NOT NULL sem default no ORM` |
| 103 | `DevolucaoRelatorioPayload` (`app/schemas/relatorios.py`) | `Devolucao` (`devolucoes`) | `ignore` | `**RISCO_PERDA_SILENCIOSA**: comprovante_id, data, rede` | `atualizado_em, comprovante_arquivo_id, criado_em, data_devolucao, exercicio, id, ies, orcamento_id, rede_id, tema_id` | `relatorio_id: obrigatório no Schema, nullable=True no ORM` |

- **Observação verificada em `app/services/cooperacao_service.py:208-246`:** Em `AcordoCooperacaoCreate`, `tipo_titulacao` e `qtd_alunos_beneficiados` são sincronizados em `CotutelaDuplaTitulacao`, e `arquivo_id` vai para `AcordoCooperacao.arquivo_id`; já **`is_parceiro_nao_academico`** possui **0 ocorrências** em `cooperacao_service.py` e não existe na tabela `acordos_cooperacao` (`RISCO_PERDA_SILENCIOSA`).

---

# SEÇÃO 3 — Camada de API: Endpoints FastAPI, Segurança e Tenant (381 rotas)
## 3.1 Inventário Completo dos 381 Endpoints FastAPI
- **Distribuição por método HTTP:** `DELETE`: **53**, `GET`: **174**, `PATCH`: **2**, `POST`: **89**, `PUT`: **63**
- **Rotas dinâmicas em `app/routers/colecoes_relacionais.py:55-72,660-716`:** 16 coleções × 5 verbos (`GET` list, `GET` item, `POST`, `PUT`, `DELETE`) = **80 endpoints**. `POST`/`PUT`/`DELETE /api/{rede}/despesas` retornam **HTTP 410 Gone** instruindo uso de `POST /api/orcamento/{rede}/registrar-despesa`.

| # | Método | Caminho Completo | Handler (`arquivo:linha`) | Auth / Dependências | Origem `rede_id` | Query Params | Schema In → Out |
|---:|---|---|---|---|---|---|---|
| 1 | `GET` | `/api/auth/csrf-token` | `obter_csrf_token` (`app/routers/auth.py:65`) | `[]` | `NÃO_APLICÁVEL` | `—` | `—` → `dict[str, str]` |
| 2 | `GET` | `/api/auth/config` | `auth_config` (`app/routers/auth.py:83`) | `[]` | `NÃO_APLICÁVEL` | `—` | `—` → `AuthConfigResponse` |
| 3 | `POST` | `/api/auth/google` | `login_google` (`app/routers/auth.py:94`) | `['db=Depends(get_db)']` | `NÃO_APLICÁVEL` | `—` | `payload: GoogleAuthPayload` → `AuthLoginResponse` |
| 4 | `POST` | `/api/auth/login-admin` | `login_admin` (`app/routers/auth.py:113`) | `['db=Depends(get_db)']` | `NÃO_APLICÁVEL` | `—` | `payload: LoginAdminPayload` → `AuthLoginResponse` |
| 5 | `POST` | `/api/auth/dev-simular-papel` | `dev_simular_papel` (`app/routers/auth.py:145`) | `['user=Depends(obter_usuario_logado)', 'db=Depends(get_db)']` | `NÃO_APLICÁVEL` | `—` | `payload: DevSimularPapelPayload` → `AuthLoginResponse` |
| 6 | `POST` | `/api/auth/logout` | `logout` (`app/routers/auth.py:158`) | `[]` | `NÃO_APLICÁVEL` | `—` | `—` → `dict[str, bool]` |
| 7 | `GET` | `/api/auth/me` | `obter_me` (`app/routers/auth.py:167`) | `['user=Depends(obter_usuario_logado)', 'db=Depends(get_db)']` | `TOKEN_JWT / N/A` | `rede: str \| None` | `—` → `AuthMeResponse` |
| 8 | `GET` | `/api/auth/minhas-redes` | `minhas_redes` (`app/routers/auth.py:186`) | `['user=Depends(obter_usuario_logado)', 'db=Depends(get_db)']` | `TOKEN_JWT / N/A` | `—` | `—` → `MinhasRedesResponse` |
| 9 | `POST` | `/api/auth/hash-cpf` | `hash_cpf` (`app/routers/auth.py:206`) | `['user=Depends(obter_usuario_logado)']` | `NÃO_APLICÁVEL` | `—` | `payload: HashCpfPayload` → `HashCpfResponse` |
| 10 | `GET` | `/api/casa/{rede_id}/eventos/estatisticas` | `obter_estatisticas_eventos` (`app/routers/casa.py:54`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `EstatisticasEventosIaHResponse` |
| 11 | `GET` | `/api/casa/{rede_id}/eventos` | `listar_eventos` (`app/routers/casa.py:73`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `instituicao_id: str \| None, tipo_evento: str \| None, ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[EventoIaHResponse]` |
| 12 | `POST` | `/api/casa/{rede_id}/eventos` | `criar_evento` (`app/routers/casa.py:101`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_CASA))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: EventoIaHCreate` → `EventoIaHResponse` |
| 13 | `GET` | `/api/casa/{rede_id}/eventos/{evento_id}` | `obter_evento` (`app/routers/casa.py:118`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `EventoIaHResponse` |
| 14 | `PUT` | `/api/casa/{rede_id}/eventos/{evento_id}` | `atualizar_evento` (`app/routers/casa.py:134`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_CASA))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: EventoIaHUpdate` → `EventoIaHResponse` |
| 15 | `DELETE` | `/api/casa/{rede_id}/eventos/{evento_id}` | `remover_evento` (`app/routers/casa.py:158`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_CASA))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 16 | `GET` | `/api/casa/{rede_id}/estrangeiros/contagem` | `obter_contagem_estrangeiros` (`app/routers/casa.py:180`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `ContagemEstrangeirosResponse` |
| 17 | `GET` | `/api/casa/{rede_id}/estrangeiros` | `listar_presencas` (`app/routers/casa.py:202`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `instituicao_id: str \| None, categoria: str \| None, apenas_nao_mobilidade: bool, ies: str \| None, tema_id: str \| None, ano: int \| None, incluir_mobilidade_d5: bool` | `—` → `list[PresencaEstrangeiroResponse]` |
| 18 | `POST` | `/api/casa/{rede_id}/estrangeiros` | `criar_presenca` (`app/routers/casa.py:240`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_CASA))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: PresencaEstrangeiroCreate` → `PresencaEstrangeiroResponse` |
| 19 | `GET` | `/api/casa/{rede_id}/estrangeiros/{presenca_id}` | `obter_presenca` (`app/routers/casa.py:257`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `PresencaEstrangeiroResponse` |
| 20 | `PUT` | `/api/casa/{rede_id}/estrangeiros/{presenca_id}` | `atualizar_presenca` (`app/routers/casa.py:273`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_CASA))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: PresencaEstrangeiroUpdate` → `PresencaEstrangeiroResponse` |
| 21 | `DELETE` | `/api/casa/{rede_id}/estrangeiros/{presenca_id}` | `remover_presenca` (`app/routers/casa.py:297`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_CASA))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 22 | `GET` | `/api/casa/{rede_id}/acolhimento` | `listar_acolhimento` (`app/routers/casa.py:319`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[AcolhimentoIahResponse]` |
| 23 | `POST` | `/api/casa/{rede_id}/acolhimento` | `criar_acolhimento` (`app/routers/casa.py:339`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_CASA))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: AcolhimentoIahCreate` → `AcolhimentoIahResponse` |
| 24 | `GET` | `/api/casa/{rede_id}/acolhimento/{acolhimento_id}` | `obter_acolhimento` (`app/routers/casa.py:356`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `AcolhimentoIahResponse` |
| 25 | `PUT` | `/api/casa/{rede_id}/acolhimento/{acolhimento_id}` | `atualizar_acolhimento` (`app/routers/casa.py:371`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_CASA))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: AcolhimentoIahUpdate` → `AcolhimentoIahResponse` |
| 26 | `DELETE` | `/api/casa/{rede_id}/acolhimento/{acolhimento_id}` | `remover_acolhimento` (`app/routers/casa.py:393`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_CASA))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `None` |
| 27 | `POST` | `/api/coletores/executar` | `disparar_coletores` (`app/routers/coletores.py:16`) | `['user=Depends(obter_usuario_logado)']` | `QUERY (`rede`)` | `rede: str, so: str` | `—` → `—` |
| 28 | `GET` | `/api/configuracoes/{rede_id}` | `obter` (`app/routers/configuracoes.py:23`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `PainelConfigResponse` |
| 29 | `PUT` | `/api/configuracoes/{rede_id}` | `atualizar` (`app/routers/configuracoes.py:36`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_CONFIG))', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: PainelConfigUpdate` → `PainelConfigResponse` |
| 30 | `GET` | `/api/cooperacao/{rede_id}/acordos/estatisticas` | `obter_estatisticas_acordos` (`app/routers/cooperacao.py:75`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `EstatisticasAcordosResponse` |
| 31 | `GET` | `/api/cooperacao/{rede_id}/acordos` | `listar_acordos` (`app/routers/cooperacao.py:94`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `instituicao_id: str \| None, regiao_geografica: str \| None, tipo_parceria: str \| None, tema_id: str \| None, ies: str \| None, ano: int \| None` | `—` → `list[AcordoCooperacaoResponse]` |
| 32 | `GET` | `/api/cooperacao/{rede_id}/acordos/{acordo_id}` | `obter_acordo` (`app/routers/cooperacao.py:127`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `AcordoCooperacaoResponse` |
| 33 | `POST` | `/api/cooperacao/{rede_id}/acordos` | `criar_acordo` (`app/routers/cooperacao.py:143`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: AcordoCooperacaoCreate` → `AcordoCooperacaoResponse` |
| 34 | `PUT` | `/api/cooperacao/{rede_id}/acordos/{acordo_id}` | `atualizar_acordo` (`app/routers/cooperacao.py:159`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: AcordoCooperacaoUpdate` → `AcordoCooperacaoResponse` |
| 35 | `DELETE` | `/api/cooperacao/{rede_id}/acordos/{acordo_id}` | `deletar_acordo` (`app/routers/cooperacao.py:183`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `None` |
| 36 | `GET` | `/api/cooperacao/{rede_id}/parcerias` | `listar_parcerias_alias` (`app/routers/cooperacao.py:202`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `instituicao_id: str \| None, regiao_geografica: str \| None, tipo_parceria: str \| None, tema_id: str \| None, ies: str \| None, ano: int \| None` | `—` → `list[AcordoCooperacaoResponse]` |
| 37 | `POST` | `/api/cooperacao/{rede_id}/parcerias` | `criar_parceria_alias` (`app/routers/cooperacao.py:224`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: AcordoCooperacaoCreate` → `AcordoCooperacaoResponse` |
| 38 | `GET` | `/api/cooperacao/{rede_id}/cotutelas/resumo-ppg` | `obter_resumo_cotutelas` (`app/routers/cooperacao.py:241`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `ResumoCotutelasResponse` |
| 39 | `GET` | `/api/cooperacao/{rede_id}/cotutelas` | `listar_cotutelas` (`app/routers/cooperacao.py:260`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ppg_id: str \| None, tipo_titulacao: str \| None, ano_referencia: int \| None, ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[CotutelaDuplaTitulacaoResponse]` |
| 40 | `GET` | `/api/cooperacao/{rede_id}/cotutelas/{cotutela_id}` | `obter_cotutela` (`app/routers/cooperacao.py:290`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `CotutelaDuplaTitulacaoResponse` |
| 41 | `POST` | `/api/cooperacao/{rede_id}/cotutelas` | `criar_cotutela` (`app/routers/cooperacao.py:305`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: CotutelaDuplaTitulacaoCreate` → `CotutelaDuplaTitulacaoResponse` |
| 42 | `PUT` | `/api/cooperacao/{rede_id}/cotutelas/{cotutela_id}` | `atualizar_cotutela` (`app/routers/cooperacao.py:320`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: CotutelaDuplaTitulacaoUpdate` → `CotutelaDuplaTitulacaoResponse` |
| 43 | `DELETE` | `/api/cooperacao/{rede_id}/cotutelas/{cotutela_id}` | `deletar_cotutela` (`app/routers/cooperacao.py:344`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `None` |
| 44 | `GET` | `/api/cooperacao/{rede_id}/bancas` | `listar_bancas` (`app/routers/cooperacao.py:367`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ppg_id: str \| None, nivel: str \| None, ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[BancaInternacionalResponse]` |
| 45 | `POST` | `/api/cooperacao/{rede_id}/bancas` | `criar_banca` (`app/routers/cooperacao.py:388`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: BancaInternacionalCreate` → `BancaInternacionalResponse` |
| 46 | `GET` | `/api/cooperacao/{rede_id}/bancas/{banca_id}` | `obter_banca` (`app/routers/cooperacao.py:403`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `BancaInternacionalResponse` |
| 47 | `PUT` | `/api/cooperacao/{rede_id}/bancas/{banca_id}` | `atualizar_banca` (`app/routers/cooperacao.py:417`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: BancaInternacionalUpdate` → `BancaInternacionalResponse` |
| 48 | `DELETE` | `/api/cooperacao/{rede_id}/bancas/{banca_id}` | `deletar_banca` (`app/routers/cooperacao.py:435`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `None` |
| 49 | `GET` | `/api/cooperacao/{rede_id}/projetos-cooperacao/estatisticas` | `obter_estatisticas_projetos_cooperacao` (`app/routers/cooperacao.py:452`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `EstatisticasProjetosCooperacaoResponse` |
| 50 | `GET` | `/api/cooperacao/{rede_id}/projetos-cooperacao` | `listar_projetos_cooperacao` (`app/routers/cooperacao.py:470`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `instituicao_id: str \| None, fomento: str \| None, ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[ProjetoCooperacaoAcademicaResponse]` |
| 51 | `POST` | `/api/cooperacao/{rede_id}/projetos-cooperacao` | `criar_projeto_cooperacao` (`app/routers/cooperacao.py:499`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: ProjetoCooperacaoAcademicaCreate` → `ProjetoCooperacaoAcademicaResponse` |
| 52 | `GET` | `/api/cooperacao/{rede_id}/projetos-cooperacao/{projeto_id}` | `obter_projeto_cooperacao` (`app/routers/cooperacao.py:514`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `ProjetoCooperacaoAcademicaResponse` |
| 53 | `PUT` | `/api/cooperacao/{rede_id}/projetos-cooperacao/{projeto_id}` | `atualizar_projeto_cooperacao` (`app/routers/cooperacao.py:531`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: ProjetoCooperacaoAcademicaUpdate` → `ProjetoCooperacaoAcademicaResponse` |
| 54 | `DELETE` | `/api/cooperacao/{rede_id}/projetos-cooperacao/{projeto_id}` | `remover_projeto_cooperacao` (`app/routers/cooperacao.py:555`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `None` |
| 55 | `GET` | `/api/cooperacao/{rede_id}/redes-internacionais/estatisticas` | `obter_estatisticas_redes_internacionais` (`app/routers/cooperacao.py:578`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `EstatisticasRedesInternacionaisResponse` |
| 56 | `GET` | `/api/cooperacao/{rede_id}/redes-internacionais` | `listar_redes_internacionais` (`app/routers/cooperacao.py:596`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[RedeInternacionalResponse]` |
| 57 | `POST` | `/api/cooperacao/{rede_id}/redes-internacionais` | `criar_rede_internacional` (`app/routers/cooperacao.py:615`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: RedeInternacionalCreate` → `RedeInternacionalResponse` |
| 58 | `GET` | `/api/cooperacao/{rede_id}/redes-internacionais/{item_id}` | `obter_rede_internacional` (`app/routers/cooperacao.py:630`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `RedeInternacionalResponse` |
| 59 | `PUT` | `/api/cooperacao/{rede_id}/redes-internacionais/{item_id}` | `atualizar_rede_internacional` (`app/routers/cooperacao.py:644`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: RedeInternacionalUpdate` → `RedeInternacionalResponse` |
| 60 | `DELETE` | `/api/cooperacao/{rede_id}/redes-internacionais/{item_id}` | `remover_rede_internacional` (`app/routers/cooperacao.py:668`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `None` |
| 61 | `GET` | `/api/cooperacao/{rede_id}/visibilidade-internacional/estatisticas` | `obter_estatisticas_visibilidade_internacional` (`app/routers/cooperacao.py:691`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `EstatisticasVisibilidadeInternacionalResponse` |
| 62 | `GET` | `/api/cooperacao/{rede_id}/visibilidade-internacional` | `listar_visibilidade_internacional` (`app/routers/cooperacao.py:709`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None, tipo_registro: str \| None` | `—` → `list[VisibilidadeInternacionalResponse]` |
| 63 | `POST` | `/api/cooperacao/{rede_id}/visibilidade-internacional` | `criar_visibilidade_internacional` (`app/routers/cooperacao.py:729`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: VisibilidadeInternacionalCreate` → `VisibilidadeInternacionalResponse` |
| 64 | `GET` | `/api/cooperacao/{rede_id}/visibilidade-internacional/{item_id}` | `obter_visibilidade_internacional` (`app/routers/cooperacao.py:744`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `VisibilidadeInternacionalResponse` |
| 65 | `PUT` | `/api/cooperacao/{rede_id}/visibilidade-internacional/{item_id}` | `atualizar_visibilidade_internacional` (`app/routers/cooperacao.py:760`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: VisibilidadeInternacionalUpdate` → `VisibilidadeInternacionalResponse` |
| 66 | `DELETE` | `/api/cooperacao/{rede_id}/visibilidade-internacional/{item_id}` | `remover_visibilidade_internacional` (`app/routers/cooperacao.py:786`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_COOPERACAO))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `None` |
| 67 | `GET` | `/api/curriculo/{rede_id}/disciplinas/media-matriculados` | `obter_media_matriculados` (`app/routers/curriculo.py:51`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `agrupar_por: str, ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `MediaMatriculadosResponse` |
| 68 | `GET` | `/api/curriculo/{rede_id}/disciplinas` | `listar_disciplinas` (`app/routers/curriculo.py:82`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ppg_id: str \| None, ano_letivo: int \| None, ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[DisciplinaIocResponse]` |
| 69 | `POST` | `/api/curriculo/{rede_id}/disciplinas` | `criar_disciplina` (`app/routers/curriculo.py:111`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_CURRICULO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: DisciplinaIocCreate` → `DisciplinaIocResponse` |
| 70 | `GET` | `/api/curriculo/{rede_id}/disciplinas/{disciplina_id}` | `obter_disciplina` (`app/routers/curriculo.py:129`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `DisciplinaIocResponse` |
| 71 | `PUT` | `/api/curriculo/{rede_id}/disciplinas/{disciplina_id}` | `atualizar_disciplina` (`app/routers/curriculo.py:147`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_CURRICULO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: DisciplinaIocUpdate` → `DisciplinaIocResponse` |
| 72 | `DELETE` | `/api/curriculo/{rede_id}/disciplinas/{disciplina_id}` | `remover_disciplina` (`app/routers/curriculo.py:172`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_CURRICULO))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 73 | `GET` | `/api/curriculo/{rede_id}/iniciativas/estatisticas` | `obter_estatisticas_iniciativas` (`app/routers/curriculo.py:194`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `EstatisticasIniciativasResponse` |
| 74 | `GET` | `/api/curriculo/{rede_id}/iniciativas` | `listar_iniciativas` (`app/routers/curriculo.py:216`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `instituicao_id: str \| None, tipo: str \| None, ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[IniciativaIocResponse]` |
| 75 | `POST` | `/api/curriculo/{rede_id}/iniciativas` | `criar_iniciativa` (`app/routers/curriculo.py:247`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_CURRICULO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: IniciativaIocCreate` → `IniciativaIocResponse` |
| 76 | `GET` | `/api/curriculo/{rede_id}/iniciativas/{iniciativa_id}` | `obter_iniciativa` (`app/routers/curriculo.py:264`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `IniciativaIocResponse` |
| 77 | `PUT` | `/api/curriculo/{rede_id}/iniciativas/{iniciativa_id}` | `atualizar_iniciativa` (`app/routers/curriculo.py:282`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_CURRICULO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: IniciativaIocUpdate` → `IniciativaIocResponse` |
| 78 | `DELETE` | `/api/curriculo/{rede_id}/iniciativas/{iniciativa_id}` | `remover_iniciativa` (`app/routers/curriculo.py:306`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_CURRICULO))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 79 | `GET` | `/api/diagnostico/{rede_id}/validar-composicao` | `validar_composicao_rede_endpoint` (`app/routers/diagnostico.py:40`) | `['db=Depends(get_db)', 'user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `ValidacaoComposicaoRedeResponse` |
| 80 | `GET` | `/api/diagnostico/{rede_id}/validar-notas-ppg` | `validar_notas_ppg_endpoint` (`app/routers/diagnostico.py:53`) | `['db=Depends(get_db)', 'user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `ValidacaoNotasPpgResponse` |
| 81 | `GET` | `/api/diagnostico/{rede_id}/resumo-idhm` | `obter_resumo_idhm_endpoint` (`app/routers/diagnostico.py:65`) | `['db=Depends(get_db)', 'user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `—` |
| 82 | `GET` | `/api/diagnostico/{rede_id}/progresso` | `obter_progresso_diagnostico_endpoint` (`app/routers/diagnostico.py:87`) | `['db=Depends(get_db)', 'user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `ProgressoDiagnosticoResponse` |
| 83 | `GET` | `/api/diagnostico/{rede_id}` | `listar_diagnosticos` (`app/routers/diagnostico.py:101`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None [NÃO_USADO], ano: int \| None` | `—` → `list[DiagnosticoIesResponse]` |
| 84 | `GET` | `/api/diagnostico/{rede_id}/ies/{ies}` | `obter_diagnostico` (`app/routers/diagnostico.py:128`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `DiagnosticoIesResponse` |
| 85 | `POST` | `/api/diagnostico/{rede_id}` | `salvar_diagnostico` (`app/routers/diagnostico.py:145`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_DIAGNOSTICO))', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: DiagnosticoIesCreate` → `DiagnosticoIesResponse` |
| 86 | `PUT` | `/api/diagnostico/{rede_id}/ies/{ies}` | `atualizar_diagnostico` (`app/routers/diagnostico.py:173`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_DIAGNOSTICO))', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: DiagnosticoIesUpdate` → `DiagnosticoIesResponse` |
| 87 | `PATCH` | `/api/diagnostico/{rede_id}/ies/{ies}` | `atualizar_diagnostico` (`app/routers/diagnostico.py:173`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_DIAGNOSTICO))', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: DiagnosticoIesUpdate` → `DiagnosticoIesResponse` |
| 88 | `POST` | `/api/diagnostico/{rede_id}/ies/{ies}/submeter` | `submeter_diagnostico` (`app/routers/diagnostico.py:199`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_DIAGNOSTICO))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `DiagnosticoIesResponse` |
| 89 | `GET` | `/api/diagnostico/{rede_id}/governanca` | `listar_governanca` (`app/routers/diagnostico.py:218`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, ano: int \| None, tema_id: str \| None` | `—` → `list[GovernancaIesResponse]` |
| 90 | `GET` | `/api/diagnostico/{rede_id}/governanca/{governanca_id}` | `obter_governanca` (`app/routers/diagnostico.py:238`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `GovernancaIesResponse` |
| 91 | `POST` | `/api/diagnostico/{rede_id}/governanca` | `salvar_governanca` (`app/routers/diagnostico.py:255`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_DIAGNOSTICO))', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: GovernancaIesCreate` → `GovernancaIesResponse` |
| 92 | `PUT` | `/api/diagnostico/{rede_id}/governanca/{governanca_id}` | `atualizar_governanca` (`app/routers/diagnostico.py:271`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_DIAGNOSTICO))', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: GovernancaIesUpdate` → `GovernancaIesResponse` |
| 93 | `POST` | `/api/diagnostico/{rede_id}/governanca/semear` | `semear_governanca` (`app/routers/diagnostico.py:290`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_DIAGNOSTICO))', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: SemearGovernancaPayload` → `list[GovernancaIesResponse]` |
| 94 | `POST` | `/api/diagnostico/{rede_id}/swot` | `salvar_swot` (`app/routers/diagnostico.py:305`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_DIAGNOSTICO))', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: SwotPayload` → `—` |
| 95 | `POST` | `/api/functions/{nome}` | `executar_function` (`app/routers/functions.py:376`) | `['user=Depends(obter_usuario_opcional)', 'db=Depends(get_db)']` | `BODY (ou FORM/Registry)` | `—` | `payload: dict[str, Any]` → `—` |
| 96 | `GET` | `/api/governanca/{rede_id}/comites` | `listar_comites` (`app/routers/governanca.py:51`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None [NÃO_USADO], ano: int \| None` | `—` → `list[ComiteResponse]` |
| 97 | `POST` | `/api/governanca/{rede_id}/comites` | `criar_comite` (`app/routers/governanca.py:85`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: ComiteCreate` → `ComiteResponse` |
| 98 | `GET` | `/api/governanca/{rede_id}/comites/paridade` | `obter_paridade_comite_gestor` (`app/routers/governanca.py:99`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `ParidadeComiteGestorResponse` |
| 99 | `GET` | `/api/governanca/{rede_id}/comites/{comite_id}` | `obter_comite` (`app/routers/governanca.py:112`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `ComiteResponse` |
| 100 | `POST` | `/api/governanca/{rede_id}/comites/{comite_id}/membros` | `adicionar_membro_comite_com_rede` (`app/routers/governanca.py:127`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_GOVERNANCA))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: MembroComiteCreate` → `MembroComiteResponse` |
| 101 | `DELETE` | `/api/governanca/{rede_id}/comites/{comite_id}/membros/{membro_id}` | `remover_membro_comite_com_rede` (`app/routers/governanca.py:147`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_GOVERNANCA))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 102 | `GET` | `/api/governanca/{rede_id}/plano` | `obter_plano_governanca_com_rede` (`app/routers/governanca.py:170`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `PlanoGovernancaResponse` |
| 103 | `PUT` | `/api/governanca/{rede_id}/plano` | `atualizar_plano_governanca_com_rede` (`app/routers/governanca.py:183`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_GOVERNANCA))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: PlanoGovernancaUpdate` → `PlanoGovernancaResponse` |
| 104 | `POST` | `/api/governanca/{rede_id}/plano` | `criar_ou_atualizar_plano_governanca_com_rede` (`app/routers/governanca.py:197`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_GOVERNANCA))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: PlanoGovernancaRedeCreate` → `PlanoGovernancaResponse` |
| 105 | `POST` | `/api/governanca/{rede_id}/riscos` | `criar_risco_institucional` (`app/routers/governanca.py:211`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_GOVERNANCA))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: RiscoInstitucionalCreate` → `—` |
| 106 | `PUT` | `/api/governanca/{rede_id}/plano/{plano_id}` | `atualizar_plano_governanca_por_id` (`app/routers/governanca.py:251`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_GOVERNANCA))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: PlanoGovernancaUpdate` → `PlanoGovernancaResponse` |
| 107 | `GET` | `/api/governanca/{rede_id}/marcos` | `listar_marcos_com_rede` (`app/routers/governanca.py:293`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[MarcoGovernancaResponse]` |
| 108 | `POST` | `/api/governanca/{rede_id}/marcos/inicializar` | `inicializar_marcos_com_rede` (`app/routers/governanca.py:310`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_GOVERNANCA))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `list[MarcoGovernancaResponse]` |
| 109 | `POST` | `/api/governanca/{rede_id}/marcos` | `criar_marco_com_rede` (`app/routers/governanca.py:324`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_GOVERNANCA))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: MarcoGovernancaCreate` → `MarcoGovernancaResponse` |
| 110 | `PUT` | `/api/governanca/{rede_id}/marcos/{marco_id}` | `atualizar_marco_com_rede` (`app/routers/governanca.py:338`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_GOVERNANCA))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: MarcoGovernancaUpdate` → `MarcoGovernancaResponse` |
| 111 | `GET` | `/api/governanca/{rede_id}/comunicacao` | `listar_acoes_comunicacao_com_rede` (`app/routers/governanca.py:361`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[AcaoComunicacaoResponse]` |
| 112 | `POST` | `/api/governanca/{rede_id}/comunicacao` | `criar_acao_comunicacao_com_rede` (`app/routers/governanca.py:381`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: AcaoComunicacaoCreate` → `AcaoComunicacaoResponse` |
| 113 | `GET` | `/api/governanca/{rede_id}/comunicacao/{acao_id}` | `obter_acao_comunicacao_com_rede` (`app/routers/governanca.py:396`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `AcaoComunicacaoResponse` |
| 114 | `PUT` | `/api/governanca/{rede_id}/comunicacao/{acao_id}` | `atualizar_acao_comunicacao_com_rede` (`app/routers/governanca.py:410`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: AcaoComunicacaoUpdate` → `AcaoComunicacaoResponse` |
| 115 | `DELETE` | `/api/governanca/{rede_id}/comunicacao/{acao_id}` | `deletar_acao_comunicacao_com_rede` (`app/routers/governanca.py:427`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 116 | `GET` | `/api/governanca/{rede_id}/compartilhamentos/estatisticas` | `obter_estatisticas_compartilhamentos` (`app/routers/governanca.py:444`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `EstatisticasCompartilhamentoResponse` |
| 117 | `GET` | `/api/governanca/{rede_id}/compartilhamentos` | `listar_compartilhamentos` (`app/routers/governanca.py:462`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[CompartilhamentoInfraestruturaResponse]` |
| 118 | `POST` | `/api/governanca/{rede_id}/compartilhamentos` | `criar_compartilhamento` (`app/routers/governanca.py:481`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: CompartilhamentoInfraestruturaCreate` → `CompartilhamentoInfraestruturaResponse` |
| 119 | `PUT` | `/api/governanca/{rede_id}/compartilhamentos/{item_id}` | `atualizar_compartilhamento` (`app/routers/governanca.py:495`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: CompartilhamentoInfraestruturaUpdate` → `CompartilhamentoInfraestruturaResponse` |
| 120 | `DELETE` | `/api/governanca/{rede_id}/compartilhamentos/{item_id}` | `remover_compartilhamento` (`app/routers/governanca.py:512`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 121 | `GET` | `/api/impacto/{rede_id}/consolidado` | `obter_consolidado_impacto` (`app/routers/impacto.py:52`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `ConsolidadoImpactoResponse` |
| 122 | `GET` | `/api/impacto/{rede_id}/parceiros` | `listar_parceiros` (`app/routers/impacto.py:74`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `instituicao_id: str \| None, tema_id: str \| None, tipo_entidade: str \| None, ies: str \| None, ano: int \| None` | `—` → `list[ParceiroNaoAcademicoResponse]` |
| 123 | `GET` | `/api/impacto/{rede_id}/parceiros/{parceiro_id}` | `obter_parceiro` (`app/routers/impacto.py:104`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `ParceiroNaoAcademicoResponse` |
| 124 | `POST` | `/api/impacto/{rede_id}/parceiros` | `criar_parceiro` (`app/routers/impacto.py:119`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_IMPACTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: ParceiroNaoAcademicoCreate` → `ParceiroNaoAcademicoResponse` |
| 125 | `PUT` | `/api/impacto/{rede_id}/parceiros/{parceiro_id}` | `atualizar_parceiro` (`app/routers/impacto.py:136`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_IMPACTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: ParceiroNaoAcademicoUpdate` → `ParceiroNaoAcademicoResponse` |
| 126 | `DELETE` | `/api/impacto/{rede_id}/parceiros/{parceiro_id}` | `deletar_parceiro` (`app/routers/impacto.py:157`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_IMPACTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `None` |
| 127 | `GET` | `/api/impacto/{rede_id}/setor-nao-academico` | `listar_setor_nao_academico_alias` (`app/routers/impacto.py:175`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `instituicao_id: str \| None, tema_id: str \| None, tipo_entidade: str \| None, ies: str \| None, ano: int \| None` | `—` → `list[ParceiroNaoAcademicoResponse]` |
| 128 | `GET` | `/api/impacto/{rede_id}/producoes` | `listar_producoes_impacto` (`app/routers/impacto.py:196`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `instituicao_id: str \| None, tema_id: str \| None, ies: str \| None, ano: int \| None` | `—` → `list[ProducaoImpactoSociedadeResponse]` |
| 129 | `GET` | `/api/impacto/{rede_id}/producoes/{producao_id}` | `obter_producao_impacto` (`app/routers/impacto.py:220`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `ProducaoImpactoSociedadeResponse` |
| 130 | `POST` | `/api/impacto/{rede_id}/producoes` | `criar_producao_impacto` (`app/routers/impacto.py:235`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_IMPACTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: ProducaoImpactoSociedadeCreate` → `ProducaoImpactoSociedadeResponse` |
| 131 | `PUT` | `/api/impacto/{rede_id}/producoes/{producao_id}` | `atualizar_producao_impacto` (`app/routers/impacto.py:255`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_IMPACTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: ProducaoImpactoSociedadeUpdate` → `ProducaoImpactoSociedadeResponse` |
| 132 | `DELETE` | `/api/impacto/{rede_id}/producoes/{producao_id}` | `deletar_producao_impacto` (`app/routers/impacto.py:276`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_IMPACTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `None` |
| 133 | `GET` | `/api/indicadores/{rede_id}/equidade-ppg` | `obter_equidade_ppg_ies_endpoint` (`app/routers/indicadores.py:38`) | `['db=Depends(get_db)', 'user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `—` |
| 134 | `GET` | `/api/indicadores/{rede_id}/cobertura-item-14-5` | `obter_cobertura_item_14_5_endpoint` (`app/routers/indicadores.py:51`) | `['db=Depends(get_db)', 'user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `CoberturaDistribuicaoEquitativaResponse` |
| 135 | `GET` | `/api/indicadores/{rede_id}/cumprimento-metas/{marco}` | `obter_cumprimento_metas_marco_endpoint` (`app/routers/indicadores.py:64`) | `['db=Depends(get_db)', 'user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `CumprimentoMetasMarcoResponse` |
| 136 | `GET` | `/api/indicadores/{rede_id}/por-ods` | `agregar_por_ods_endpoint` (`app/routers/indicadores.py:78`) | `['db=Depends(get_db)', 'user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `AgregadoOdsPoliticaResponse` |
| 137 | `GET` | `/api/indicadores/{rede_id}/por-politica` | `agregar_por_politica_endpoint` (`app/routers/indicadores.py:91`) | `['db=Depends(get_db)', 'user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `AgregadoOdsPoliticaResponse` |
| 138 | `GET` | `/api/indicadores/{rede_id}` | `listar_indicadores` (`app/routers/indicadores.py:107`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `dim: int \| None, ies: str \| None, tipo: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[DimensaoIndicadorResponse]` |
| 139 | `GET` | `/api/indicadores/{rede_id}/alertas/metas-80` | `obter_alertas_metas` (`app/routers/indicadores.py:129`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `ResumoAlertasMetasResponse` |
| 140 | `GET` | `/api/indicadores/{rede_id}/painel-consolidado` | `obter_painel_consolidado` (`app/routers/indicadores.py:148`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None, brics_excludente: bool` | `—` → `PainelConsolidadoResponse` |
| 141 | `GET` | `/api/indicadores/{rede_id}/assimetrias-regionais` | `obter_assimetrias_regionais` (`app/routers/indicadores.py:174`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None` | `—` → `list[AssimetriaRegionalItem]` |
| 142 | `GET` | `/api/indicadores/{rede_id}/por-tema` | `obter_consolidado_temas` (`app/routers/indicadores.py:188`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `tema_id: str \| None` | `—` → `list[ConsolidadoTemaItem]` |
| 143 | `GET` | `/api/indicadores/{rede_id}/resumo-dimensoes` | `obter_resumo_dimensoes` (`app/routers/indicadores.py:202`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `ResumoDimensoesResponse` |
| 144 | `GET` | `/api/indicadores/{rede_id}/baseline-items` | `listar_baseline_items` (`app/routers/indicadores.py:222`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, dimensao: int \| None` | `—` → `list[dict]` |
| 145 | `GET` | `/api/indicadores/{rede_id}/baselines` | `listar_baselines` (`app/routers/indicadores.py:260`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None` | `—` → `list[DimensaoBaselineResponse]` |
| 146 | `GET` | `/api/indicadores/{rede_id}/baselines/{baseline_id}` | `obter_baseline` (`app/routers/indicadores.py:276`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `DimensaoBaselineResponse` |
| 147 | `POST` | `/api/indicadores/{rede_id}/baselines` | `salvar_baseline` (`app/routers/indicadores.py:293`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: DimensaoBaselineCreate` → `DimensaoBaselineResponse` |
| 148 | `PUT` | `/api/indicadores/{rede_id}/baselines/{baseline_id}` | `atualizar_baseline` (`app/routers/indicadores.py:309`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: DimensaoBaselineUpdate` → `DimensaoBaselineResponse` |
| 149 | `DELETE` | `/api/indicadores/{rede_id}/baselines/{baseline_id}` | `deletar_baseline` (`app/routers/indicadores.py:324`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 150 | `GET` | `/api/indicadores/{rede_id}/{indicador_id}` | `obter_indicador` (`app/routers/indicadores.py:340`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `DimensaoIndicadorResponse` |
| 151 | `POST` | `/api/indicadores/{rede_id}` | `criar_indicador` (`app/routers/indicadores.py:357`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: DimensaoIndicadorCreate` → `DimensaoIndicadorResponse` |
| 152 | `PUT` | `/api/indicadores/{rede_id}/{indicador_id}` | `atualizar_indicador` (`app/routers/indicadores.py:373`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: DimensaoIndicadorUpdate` → `DimensaoIndicadorResponse` |
| 153 | `PATCH` | `/api/indicadores/{rede_id}/{indicador_id}/meta` | `definir_meta` (`app/routers/indicadores.py:392`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: DefinirMetaPayload` → `DimensaoIndicadorResponse` |
| 154 | `DELETE` | `/api/indicadores/{rede_id}/{indicador_id}` | `deletar_indicador` (`app/routers/indicadores.py:412`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 155 | `GET` | `/api/lgpd/{rede_id}/beneficiarios/{beneficiario_id}/portabilidade` | `portabilidade_beneficiario` (`app/routers/lgpd.py:52`) | `['db=Depends(get_db)', "user=Depends(exigir_papeis('comite_gestor', 'comite_administrativo'))"]` | `PATH` | `—` | `—` → `—` |
| 156 | `DELETE` | `/api/lgpd/{rede_id}/beneficiarios/{beneficiario_id}/eliminacao` | `eliminar_dados_beneficiario` (`app/routers/lgpd.py:99`) | `['db=Depends(get_db)', "user=Depends(exigir_papeis('comite_gestor', 'comite_administrativo'))"]` | `PATH` | `—` | `—` → `—` |
| 157 | `POST` | `/api/membros/cadastrar` | `cadastrar_membro` (`app/routers/membros.py:38`) | `['user=Depends(obter_usuario_logado)', 'db=Depends(get_db)']` | `BODY (ou FORM/Registry)` | `—` | `payload: CadastrarMembroPayload` → `MembroResponse` |
| 158 | `PUT` | `/api/membros/alterar` | `alterar_membro` (`app/routers/membros.py:49`) | `['user=Depends(obter_usuario_logado)', 'db=Depends(get_db)']` | `BODY (ou FORM/Registry)` | `—` | `payload: AlterarMembroPayload` → `MembroResponse` |
| 159 | `PUT` | `/api/membros/desativar` | `desativar_membro` (`app/routers/membros.py:60`) | `['user=Depends(obter_usuario_logado)', 'db=Depends(get_db)']` | `BODY (ou FORM/Registry)` | `—` | `payload: DesativarMembroPayload` → `MembroResponse` |
| 160 | `POST` | `/api/membros/reenviar-convite` | `reenviar_convite` (`app/routers/membros.py:73`) | `['user=Depends(obter_usuario_logado)', 'db=Depends(get_db)']` | `BODY (ou FORM/Registry)` | `—` | `payload: ReenviarConvitePayload` → `MembroResponse` |
| 161 | `POST` | `/api/membros/hash-cpf` | `hash_cpf` (`app/routers/membros.py:86`) | `['user=Depends(obter_usuario_logado)']` | `NÃO_APLICÁVEL` | `—` | `payload: HashCpfPayload` → `HashCpfResponse` |
| 162 | `POST` | `/api/membros/solicitar-comite-gestor` | `solicitar_comite_gestor` (`app/routers/membros.py:101`) | `['db=Depends(get_db)']` | `BODY (ou FORM/Registry)` | `—` | `payload: SolicitarComiteGestorPayload` → `MembroResponse` |
| 163 | `DELETE` | `/api/membros/descartar-solicitacao` | `descartar_solicitacao` (`app/routers/membros.py:117`) | `['user=Depends(obter_usuario_logado)', 'db=Depends(get_db)']` | `BODY (ou FORM/Registry)` | `—` | `payload: DescartarSolicitacaoPayload` → `MembroResponse` |
| 164 | `GET` | `/api/membros/{rede}/notificacoes` | `listar_notificacoes` (`app/routers/membros.py:131`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `uid: str \| None, limite: int` | `—` → `list[dict[str, Any]]` |
| 165 | `PUT` | `/api/membros/{rede}/notificacoes/{notif_id}/lida` | `marcar_notificacao_lida` (`app/routers/membros.py:144`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `uid: str \| None` | `—` → `dict[str, Any]` |
| 166 | `GET` | `/api/membros/{rede}` | `listar_membros` (`app/routers/membros.py:159`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None [NÃO_USADO]` | `—` → `list[MembroRedeItem]` |
| 167 | `GET` | `/api/membros/{rede}/meus-dados` | `obter_meus_dados` (`app/routers/membros.py:180`) | `['user=Depends(obter_usuario_logado)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `dict[str, Any]` |
| 168 | `PUT` | `/api/membros/{rede}/meus-dados` | `atualizar_meus_dados` (`app/routers/membros.py:190`) | `['user=Depends(obter_usuario_logado)', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: MeusDadosPayload` → `dict[str, Any]` |
| 169 | `POST` | `/api/membros/{rede}/beneficiarios/{beneficiario_id}/lembrete` | `reenviar_lembrete_beneficiario` (`app/routers/membros.py:205`) | `['user=Depends(obter_usuario_logado)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `MembroResponse` |
| 170 | `GET` | `/api/metadados/enums` | `listar_enums_canonicos` (`app/routers/metadados.py:24`) | `['user=Depends(obter_usuario_logado)']` | `NÃO_APLICÁVEL` | `—` | `—` → `—` |
| 171 | `GET` | `/api/metadados/politicas-publicas` | `listar_politicas_publicas` (`app/routers/metadados.py:37`) | `['db=Depends(get_db)', 'user=Depends(obter_usuario_logado)']` | `NÃO_APLICÁVEL` | `—` | `—` → `—` |
| 172 | `GET` | `/api/metadados/grandes-areas` | `listar_grandes_areas` (`app/routers/metadados.py:54`) | `['db=Depends(get_db)', 'user=Depends(obter_usuario_logado)']` | `NÃO_APLICÁVEL` | `—` | `—` → `—` |
| 173 | `GET` | `/api/mobilidade/{rede_id}/diagnostico/resumo` | `obter_resumo_diagnostico` (`app/routers/mobilidade.py:60`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `ResumoDiagnosticoMobilidadeResponse` |
| 174 | `GET` | `/api/mobilidade/{rede_id}/diagnostico` | `listar_diagnosticos` (`app/routers/mobilidade.py:79`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `instituicao_id: str \| None, tipo_fluxo: str \| None, continente: str \| None, ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[DiagnosticoMobilidadeResponse]` |
| 175 | `POST` | `/api/mobilidade/{rede_id}/diagnostico` | `criar_diagnostico` (`app/routers/mobilidade.py:110`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: DiagnosticoMobilidadeCreate` → `DiagnosticoMobilidadeResponse` |
| 176 | `GET` | `/api/mobilidade/{rede_id}/diagnostico/{diag_id}` | `obter_diagnostico` (`app/routers/mobilidade.py:126`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `DiagnosticoMobilidadeResponse` |
| 177 | `PUT` | `/api/mobilidade/{rede_id}/diagnostico/{diag_id}` | `atualizar_diagnostico` (`app/routers/mobilidade.py:142`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: DiagnosticoMobilidadeUpdate` → `DiagnosticoMobilidadeResponse` |
| 178 | `DELETE` | `/api/mobilidade/{rede_id}/diagnostico/{diag_id}` | `remover_diagnostico` (`app/routers/mobilidade.py:163`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 179 | `GET` | `/api/mobilidade/{rede_id}/execucao` | `obter_painel_execucao` (`app/routers/mobilidade.py:185`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `PainelExecucaoMobilidadeResponse` |
| 180 | `GET` | `/api/mobilidade/{rede_id}/bolsas/estatisticas` | `obter_estatisticas_bolsas` (`app/routers/mobilidade.py:204`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `EstatisticasBolsasResponse` |
| 181 | `GET` | `/api/mobilidade/{rede_id}/bolsas` | `listar_bolsas` (`app/routers/mobilidade.py:223`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `instituicao_id: str \| None, modalidade: str \| None, tipo_fluxo: str \| None, status_bolsa: str \| None, origem_registro: str \| None, ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[ItemExecucaoMobilidadeResponse]` |
| 182 | `POST` | `/api/mobilidade/{rede_id}/bolsas` | `criar_bolsa` (`app/routers/mobilidade.py:259`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_MOBILIDADE))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: BolsaMobilidadeCreate` → `BolsaMobilidadeResponse` |
| 183 | `GET` | `/api/mobilidade/{rede_id}/bolsas/{bolsa_id}` | `obter_bolsa` (`app/routers/mobilidade.py:279`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `BolsaMobilidadeResponse` |
| 184 | `PUT` | `/api/mobilidade/{rede_id}/bolsas/{bolsa_id}` | `atualizar_bolsa` (`app/routers/mobilidade.py:295`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_MOBILIDADE))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: BolsaMobilidadeUpdate` → `BolsaMobilidadeResponse` |
| 185 | `DELETE` | `/api/mobilidade/{rede_id}/bolsas/{bolsa_id}` | `remover_bolsa` (`app/routers/mobilidade.py:324`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_MOBILIDADE))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 186 | `GET` | `/api/mobilidade/{rede_id}/missoes/estatisticas` | `obter_estatisticas_missoes` (`app/routers/mobilidade.py:348`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `EstatisticasMissoesResponse` |
| 187 | `GET` | `/api/mobilidade/{rede_id}/missoes` | `listar_missoes` (`app/routers/mobilidade.py:367`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `instituicao_id: str \| None, tema_id: str \| None, projeto_id: str \| None, ies: str \| None, ano: int \| None` | `—` → `list[MissaoTrabalhoResponse]` |
| 188 | `POST` | `/api/mobilidade/{rede_id}/missoes` | `criar_missao` (`app/routers/mobilidade.py:395`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_MOBILIDADE))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: MissaoTrabalhoCreate` → `MissaoTrabalhoResponse` |
| 189 | `GET` | `/api/mobilidade/{rede_id}/missoes/{missao_id}` | `obter_missao` (`app/routers/mobilidade.py:412`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `MissaoTrabalhoResponse` |
| 190 | `PUT` | `/api/mobilidade/{rede_id}/missoes/{missao_id}` | `atualizar_missao` (`app/routers/mobilidade.py:428`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_MOBILIDADE))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: MissaoTrabalhoUpdate` → `MissaoTrabalhoResponse` |
| 191 | `DELETE` | `/api/mobilidade/{rede_id}/missoes/{missao_id}` | `remover_missao` (`app/routers/mobilidade.py:452`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_MOBILIDADE))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 192 | `GET` | `/api/mobilidade/{rede_id}/editais-internos` | `listar_editais_internos` (`app/routers/mobilidade.py:474`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None, tipo_fluxo: str \| None` | `—` → `list[EditalInternoResponse]` |
| 193 | `POST` | `/api/mobilidade/{rede_id}/editais-internos` | `criar_edital_interno` (`app/routers/mobilidade.py:495`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: EditalInternoCreate` → `EditalInternoResponse` |
| 194 | `GET` | `/api/mobilidade/{rede_id}/editais-internos/{edital_id}` | `obter_edital_interno` (`app/routers/mobilidade.py:510`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `EditalInternoResponse` |
| 195 | `PUT` | `/api/mobilidade/{rede_id}/editais-internos/{edital_id}` | `atualizar_edital_interno` (`app/routers/mobilidade.py:525`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: EditalInternoUpdate` → `EditalInternoResponse` |
| 196 | `DELETE` | `/api/mobilidade/{rede_id}/editais-internos/{edital_id}` | `remover_edital_interno` (`app/routers/mobilidade.py:543`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `None` |
| 197 | `GET` | `/api/orcamento/catalogo-subrubricas` | `listar_catalogo_subrubricas_endpoint` (`app/routers/orcamento.py:54`) | `['db=Depends(get_db)', 'user=Depends(obter_usuario_logado)']` | `NÃO_APLICÁVEL` | `—` | `—` → `list[CatalogoSubrubricaItem]` |
| 198 | `GET` | `/api/orcamento/{rede_id}/teto` | `obter_teto_orcamento_endpoint` (`app/routers/orcamento.py:66`) | `['db=Depends(get_db)', 'user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `TetoOrcamentarioResponse` |
| 199 | `POST` | `/api/orcamento/{rede_id}/parametros` | `salvar_parametros_orcamento_endpoint` (`app/routers/orcamento.py:79`) | `['db=Depends(get_db)', 'user=Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO))']` | `PATH` | `—` | `payload: ParametrosOrcamentariosPayload` → `ParametrosOrcamentariosResponse` |
| 200 | `GET` | `/api/orcamento/{rede_id}/contrapartidas/cobertura` | `obter_cobertura_contrapartidas_endpoint` (`app/routers/orcamento.py:95`) | `['db=Depends(get_db)', 'user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `CoberturaContrapartidasResponse` |
| 201 | `GET` | `/api/orcamento/{rede_id}` | `listar` (`app/routers/orcamento.py:109`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `exercicio: int \| None, rubrica: str \| None, escopo: str \| None, ies: str \| None, tema: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[OrcamentoResponse]` |
| 202 | `GET` | `/api/orcamento/{rede_id}/resumo` | `obter_resumo` (`app/routers/orcamento.py:139`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `exercicio: int \| None, ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `OrcamentoResumo` |
| 203 | `GET` | `/api/orcamento/{rede_id}/contrapartidas` | `listar_contrapartidas` (`app/routers/orcamento.py:162`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `exercicio: int \| None, ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[ContrapartidaResponse]` |
| 204 | `POST` | `/api/orcamento/{rede_id}/contrapartidas` | `criar_contrapartida` (`app/routers/orcamento.py:183`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: ContrapartidaCreate` → `ContrapartidaResponse` |
| 205 | `PUT` | `/api/orcamento/{rede_id}/contrapartidas/{contrapartida_id}` | `atualizar_contrapartida` (`app/routers/orcamento.py:198`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: ContrapartidaCreate` → `ContrapartidaResponse` |
| 206 | `DELETE` | `/api/orcamento/{rede_id}/contrapartidas/{contrapartida_id}` | `deletar_contrapartida` (`app/routers/orcamento.py:216`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `None` |
| 207 | `POST` | `/api/orcamento/{rede_id}/contrapartidas/pre-carregar` | `pre_carregar_contrapartidas` (`app/routers/orcamento.py:231`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO))', 'db=Depends(get_db)']` | `PATH` | `exercicio: int` | `—` → `—` |
| 208 | `GET` | `/api/orcamento/{rede_id}/contrapartidas/resumo-gaia` | `obter_resumo_contrapartidas` (`app/routers/orcamento.py:246`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `exercicio: int \| None` | `—` → `—` |
| 209 | `GET` | `/api/orcamento/{rede_id}/contrapartidas/{contrapartida_id}` | `obter_contrapartida` (`app/routers/orcamento.py:262`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `ContrapartidaResponse` |
| 210 | `GET` | `/api/orcamento/{rede_id}/faps` | `listar_faps` (`app/routers/orcamento.py:279`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `exercicio: int \| None, ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[FapResponse]` |
| 211 | `POST` | `/api/orcamento/{rede_id}/faps` | `criar_fap` (`app/routers/orcamento.py:300`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: FapCreate` → `FapResponse` |
| 212 | `PUT` | `/api/orcamento/{rede_id}/faps/{fap_id}` | `atualizar_fap` (`app/routers/orcamento.py:315`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: FapCreate` → `FapResponse` |
| 213 | `DELETE` | `/api/orcamento/{rede_id}/faps/{fap_id}` | `deletar_fap` (`app/routers/orcamento.py:331`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `None` |
| 214 | `GET` | `/api/orcamento/{rede_id}/bolsas-cotas` | `listar_bolsas_cotas` (`app/routers/orcamento.py:348`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[BolsaCotaResponse]` |
| 215 | `POST` | `/api/orcamento/{rede_id}/bolsas-cotas` | `criar_bolsa_cota` (`app/routers/orcamento.py:369`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: BolsaCotaCreate` → `BolsaCotaResponse` |
| 216 | `GET` | `/api/orcamento/{rede_id}/bolsas-cotas/{cota_id}` | `obter_bolsa_cota` (`app/routers/orcamento.py:384`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `BolsaCotaResponse` |
| 217 | `PUT` | `/api/orcamento/{rede_id}/bolsas-cotas/{cota_id}` | `atualizar_bolsa_cota` (`app/routers/orcamento.py:399`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: BolsaCotaUpdate` → `BolsaCotaResponse` |
| 218 | `DELETE` | `/api/orcamento/{rede_id}/bolsas-cotas/{cota_id}` | `remover_bolsa_cota` (`app/routers/orcamento.py:417`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `None` |
| 219 | `GET` | `/api/orcamento/{rede_id}/despesas` | `listar_despesas` (`app/routers/orcamento.py:431`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[DespesaItemResponse]` |
| 220 | `GET` | `/api/orcamento/{rede_id}/repasses` | `listar_repasses` (`app/routers/orcamento.py:449`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[RepasseItemResponse]` |
| 221 | `GET` | `/api/orcamento/{rede_id}/{orcamento_id}` | `obter` (`app/routers/orcamento.py:467`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `OrcamentoResponse` |
| 222 | `POST` | `/api/orcamento/{rede_id}` | `criar` (`app/routers/orcamento.py:484`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: OrcamentoCreate` → `OrcamentoResponse` |
| 223 | `PUT` | `/api/orcamento/{rede_id}/{orcamento_id}` | `atualizar` (`app/routers/orcamento.py:500`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: OrcamentoUpdate` → `OrcamentoResponse` |
| 224 | `DELETE` | `/api/orcamento/{rede_id}/{orcamento_id}` | `deletar` (`app/routers/orcamento.py:519`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 225 | `POST` | `/api/orcamento/{rede_id}/registrar-repasse` | `registrar_repasse` (`app/routers/orcamento.py:536`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: RegistrarRepassePayload` → `—` |
| 226 | `POST` | `/api/orcamento/{rede_id}/registrar-despesa` | `registrar_despesa` (`app/routers/orcamento.py:549`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO))', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: RegistrarDespesaPayload` → `—` |
| 227 | `POST` | `/api/orcamento/{rede_id}/orcamentos/{orcamento_id}/corrigir` | `corrigir_orcamento` (`app/routers/orcamento.py:564`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: CorrigirOrcamentoPayload` → `—` |
| 228 | `POST` | `/api/orcamento/{rede_id}/repasses/{repasse_id}/corrigir` | `corrigir_repasse` (`app/routers/orcamento.py:590`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: CorrigirRepassePayload` → `—` |
| 229 | `POST` | `/api/orcamento/{rede_id}/despesas/{despesa_id}/corrigir` | `corrigir_despesa` (`app/routers/orcamento.py:616`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: CorrigirDespesaPayload` → `—` |
| 230 | `POST` | `/api/orcamento/{rede_id}/corrigir-lancamento` | `corrigir_lancamento` (`app/routers/orcamento.py:648`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: CorrigirLancamentoPayload` → `—` |
| 231 | `GET` | `/api/rede/{rede_id}/orcamentos` | `listar_envelopes` (`app/routers/orcamento.py:666`) | `['db=Depends(get_db)', 'user=Depends(exigir_membro_da_rede)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `—` |
| 232 | `POST` | `/api/rede/{rede_id}/orcamentos` | `criar_envelope` (`app/routers/orcamento.py:695`) | `['db=Depends(get_db)', 'user=Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO))']` | `PATH` | `—` | `payload: OrcamentoEnvelopeCreate` → `—` |
| 233 | `PUT` | `/api/rede/{rede_id}/orcamentos/{orcamento_id}` | `atualizar_envelope` (`app/routers/orcamento.py:707`) | `['db=Depends(get_db)', 'user=Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO))']` | `PATH` | `—` | `payload: OrcamentoEnvelopeUpdate` → `—` |
| 234 | `DELETE` | `/api/rede/{rede_id}/orcamentos/{orcamento_id}` | `excluir_envelope` (`app/routers/orcamento.py:724`) | `['db=Depends(get_db)', 'user=Depends(exigir_papeis(*PAPEIS_GESTAO_ORCAMENTO))']` | `PATH` | `—` | `—` → `—` |
| 235 | `GET` | `/api/planejamento/{rede_id}/temas` | `listar_temas` (`app/routers/planejamento.py:48`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None [NÃO_USADO]` | `—` → `list[TemaResponse]` |
| 236 | `GET` | `/api/planejamento/{rede_id}/temas/{tema_nome}` | `obter_tema` (`app/routers/planejamento.py:76`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `TemaComPlanosResponse` |
| 237 | `POST` | `/api/planejamento/{rede_id}/temas` | `criar_tema` (`app/routers/planejamento.py:93`) | `["user=Depends(exigir_papeis('comite_administrativo', 'comite_gestor', 'coord_tema'))", 'db=Depends(get_db)']` | `PATH` | `—` | `payload: TemaCreate` → `TemaResponse` |
| 238 | `PUT` | `/api/planejamento/{rede_id}/temas/{tema_nome}` | `atualizar_tema` (`app/routers/planejamento.py:107`) | `["user=Depends(exigir_papeis('comite_administrativo', 'comite_gestor', 'coord_tema'))", 'db=Depends(get_db)']` | `PATH` | `—` | `payload: TemaUpdate` → `TemaResponse` |
| 239 | `DELETE` | `/api/planejamento/{rede_id}/temas/{tema_nome}` | `deletar_tema` (`app/routers/planejamento.py:125`) | `["user=Depends(exigir_papeis('comite_administrativo', 'comite_gestor', 'coord_tema'))", 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 240 | `GET` | `/api/planejamento/{rede_id}/planos` | `listar_planos` (`app/routers/planejamento.py:140`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `tema_nome: str \| None, ies: str \| None, status_filtro: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[PlanoAcaoResponse]` |
| 241 | `GET` | `/api/planejamento/{rede_id}/planos/{plano_id}` | `obter_plano` (`app/routers/planejamento.py:168`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `PlanoAcaoResponse` |
| 242 | `POST` | `/api/planejamento/{rede_id}/planos` | `criar_plano` (`app/routers/planejamento.py:185`) | `["user=Depends(exigir_papeis('comite_administrativo', 'comite_gestor', 'coord_tema'))", 'db=Depends(get_db)']` | `PATH` | `—` | `payload: PlanoAcaoCreate` → `PlanoAcaoResponse` |
| 243 | `PUT` | `/api/planejamento/{rede_id}/planos/{plano_id}` | `atualizar_plano` (`app/routers/planejamento.py:201`) | `["user=Depends(exigir_papeis('comite_administrativo', 'comite_gestor', 'coord_tema', 'responsavel_plano_acao'))", 'db=Depends(get_db)']` | `PATH` | `—` | `payload: PlanoAcaoUpdate` → `PlanoAcaoResponse` |
| 244 | `DELETE` | `/api/planejamento/{rede_id}/planos/{plano_id}` | `deletar_plano` (`app/routers/planejamento.py:242`) | `["user=Depends(exigir_papeis('comite_administrativo', 'comite_gestor', 'coord_tema'))", 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 245 | `POST` | `/api/planejamento/{rede_id}/planos/sincronizar-indicadores` | `sincronizar_indicadores_planos` (`app/routers/planejamento.py:257`) | `["user=Depends(exigir_papeis('comite_administrativo', 'comite_gestor', 'coord_tema'))", 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 246 | `GET` | `/api/planejamento/{rede_id}/pei` | `listar_peis` (`app/routers/planejamento.py:269`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None [NÃO_USADO], ano: int \| None` | `—` → `list[PlanoAcaoPeiResponse]` |
| 247 | `GET` | `/api/planejamento/{rede_id}/pei/{ies}` | `obter_pei` (`app/routers/planejamento.py:295`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `PlanoAcaoPeiResponse` |
| 248 | `POST` | `/api/planejamento/{rede_id}/pei` | `salvar_pei` (`app/routers/planejamento.py:309`) | `["user=Depends(exigir_papeis('comite_administrativo', 'comite_gestor'))", 'db=Depends(get_db)']` | `PATH` | `—` | `payload: PlanoAcaoPeiCreate` → `PlanoAcaoPeiResponse` |
| 249 | `PUT` | `/api/planejamento/{rede_id}/pei/{pei_id}` | `atualizar_pei` (`app/routers/planejamento.py:325`) | `["user=Depends(exigir_papeis('comite_administrativo', 'comite_gestor'))", 'db=Depends(get_db)']` | `PATH` | `—` | `payload: PlanoAcaoPeiUpdate` → `PlanoAcaoPeiResponse` |
| 250 | `GET` | `/api/planejamento/{rede_id}/temas/{tema_nome}/ppgs` | `listar_ppgs_tema` (`app/routers/planejamento.py:355`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None [NÃO_USADO]` | `—` → `list[TemaPpgResponse]` |
| 251 | `POST` | `/api/planejamento/{rede_id}/temas/{tema_nome}/ppgs` | `vincular_ppg_tema` (`app/routers/planejamento.py:380`) | `["user=Depends(exigir_papeis('comite_administrativo', 'comite_gestor', 'coord_tema'))", 'db=Depends(get_db)']` | `PATH` | `—` | `payload: TemaPpgCreate` → `TemaPpgResponse` |
| 252 | `DELETE` | `/api/planejamento/{rede_id}/temas/ppgs/{vinculo_id}` | `desvincular_ppg_tema` (`app/routers/planejamento.py:397`) | `["user=Depends(exigir_papeis('comite_administrativo', 'comite_gestor', 'coord_tema'))", 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 253 | `PUT` | `/api/planejamento/{rede_id}/temas/ppgs/{vinculo_id}` | `atualizar_ppg_tema` (`app/routers/planejamento.py:418`) | `["user=Depends(exigir_papeis('comite_administrativo', 'comite_gestor', 'coord_tema'))", 'db=Depends(get_db)']` | `PATH` | `—` | `payload: TemaPpgCreate` → `TemaPpgResponse` |
| 254 | `PUT` | `/api/rede/{rede_id}/tema_ppgs/{vinculo_id}` | `atualizar_ppg_tema` (`app/routers/planejamento.py:418`) | `["user=Depends(exigir_papeis('comite_administrativo', 'comite_gestor', 'coord_tema'))", 'db=Depends(get_db)']` | `PATH` | `—` | `payload: TemaPpgCreate` → `TemaPpgResponse` |
| 255 | `GET` | `/api/planejamento/{rede_id}/porte-agregado` | `obter_porte_agregado_endpoint` (`app/routers/planejamento.py:443`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `PorteAgregadoResponse` |
| 256 | `GET` | `/api/planejamento/{rede_id}/temas/{tema_nome}/validar-ppgs` | `validar_ppg_coordenadora` (`app/routers/planejamento.py:456`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `ValidacaoPpgCoordenadoraResponse` |
| 257 | `GET` | `/api/planejamento/{rede_id}/projetos` | `listar_projetos` (`app/routers/planejamento.py:475`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, status_proj: str \| None` | `—` → `list[ProjetoResponse]` |
| 258 | `GET` | `/api/planejamento/{rede_id}/projetos/{projeto_id}` | `obter_projeto` (`app/routers/planejamento.py:494`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `ProjetoResponse` |
| 259 | `POST` | `/api/planejamento/{rede_id}/projetos` | `criar_projeto` (`app/routers/planejamento.py:510`) | `["user=Depends(exigir_papeis('comite_administrativo', 'comite_gestor', 'coord_tema'))", 'db=Depends(get_db)']` | `PATH` | `—` | `payload: ProjetoCreate` → `ProjetoResponse` |
| 260 | `PUT` | `/api/planejamento/{rede_id}/projetos/{projeto_id}` | `atualizar_projeto` (`app/routers/planejamento.py:525`) | `["user=Depends(exigir_papeis('comite_administrativo', 'comite_gestor', 'coord_tema'))", 'db=Depends(get_db)']` | `PATH` | `—` | `payload: ProjetoUpdate` → `ProjetoResponse` |
| 261 | `DELETE` | `/api/planejamento/{rede_id}/projetos/{projeto_id}` | `excluir_projeto` (`app/routers/planejamento.py:542`) | `["user=Depends(exigir_papeis('comite_administrativo', 'comite_gestor', 'coord_tema'))", 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 262 | `GET` | `/api/rede/{rede_id}/tema_ppgs` | `listar_tema_ppgs` (`app/routers/planejamento.py:558`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `tema_nome: str \| None, ies: str \| None, tema_id: str \| None, ano: int \| None [NÃO_USADO]` | `—` → `list[TemaPpgResponse]` |
| 263 | `POST` | `/api/rede/{rede_id}/tema_ppgs` | `criar_tema_ppg` (`app/routers/planejamento.py:583`) | `["user=Depends(exigir_papeis('comite_administrativo', 'comite_gestor', 'coord_tema'))", 'db=Depends(get_db)']` | `PATH` | `—` | `payload: TemaPpgCreate` → `TemaPpgResponse` |
| 264 | `DELETE` | `/api/rede/{rede_id}/tema_ppgs/{vinculo_id}` | `remover_tema_ppg` (`app/routers/planejamento.py:598`) | `["user=Depends(exigir_papeis('comite_administrativo', 'comite_gestor', 'coord_tema'))", 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 265 | `GET` | `/api/producoes/{rede_id}/consolidado-diagnostico` | `obter_consolidado_diagnostico_endpoint` (`app/routers/producoes.py:53`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `ConsolidadoDiagnosticoResponse` |
| 266 | `GET` | `/api/producoes/{rede_id}/evolucao-anual` | `obter_evolucao_anual_endpoint` (`app/routers/producoes.py:73`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `EvolucaoAnualResponse` |
| 267 | `GET` | `/api/producoes/{rede_id}/resumo-painel` | `obter_resumo_painel_endpoint` (`app/routers/producoes.py:92`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `dict` |
| 268 | `GET` | `/api/producoes/{rede_id}/artigos` | `listar_artigos_endpoint` (`app/routers/producoes.py:112`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `pagina: int, limite: int, ies: str \| None, tema_id: str \| None, ano: str \| None, coautoria_int: bool \| None, busca: str \| None` | `—` → `ArtigosPaginadosResponse` |
| 269 | `GET` | `/api/producoes/{rede_id}/estatisticas` | `obter_estatisticas` (`app/routers/producoes.py:144`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `EstatisticasProducoesResponse` |
| 270 | `GET` | `/api/producoes/{rede_id}` | `listar_producoes` (`app/routers/producoes.py:169`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `fase_projeto: str \| None, categoria: str \| None, instituicao_id: str \| None, tema_id: str \| None, is_destaque_impacto: bool \| None, possui_credito_capes: bool \| None, ies: str \| None, ano: int \| None` | `—` → `list[ProducaoIntelectualResponse]` |
| 271 | `GET` | `/api/producoes/{rede_id}/propriedade-intelectual` | `listar_propriedade_intelectual` (`app/routers/producoes.py:214`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `list[PropriedadeIntelectualResponse]` |
| 272 | `POST` | `/api/producoes/{rede_id}/propriedade-intelectual` | `criar_propriedade_intelectual` (`app/routers/producoes.py:234`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_PRODUCOES))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: PropriedadeIntelectualCreate` → `PropriedadeIntelectualResponse` |
| 273 | `GET` | `/api/producoes/{rede_id}/propriedade-intelectual/{pi_id}` | `obter_propriedade_intelectual` (`app/routers/producoes.py:251`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `PropriedadeIntelectualResponse` |
| 274 | `PUT` | `/api/producoes/{rede_id}/propriedade-intelectual/{pi_id}` | `atualizar_propriedade_intelectual` (`app/routers/producoes.py:266`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_PRODUCOES))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: PropriedadeIntelectualUpdate` → `PropriedadeIntelectualResponse` |
| 275 | `DELETE` | `/api/producoes/{rede_id}/propriedade-intelectual/{pi_id}` | `remover_propriedade_intelectual` (`app/routers/producoes.py:288`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_PRODUCOES))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `None` |
| 276 | `GET` | `/api/producoes/{rede_id}/{producao_id}` | `obter_producao` (`app/routers/producoes.py:305`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `ProducaoIntelectualResponse` |
| 277 | `POST` | `/api/producoes/{rede_id}` | `criar_producao` (`app/routers/producoes.py:320`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_PRODUCOES))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: ProducaoIntelectualCreate` → `ProducaoIntelectualResponse` |
| 278 | `PUT` | `/api/producoes/{rede_id}/{producao_id}` | `atualizar_producao` (`app/routers/producoes.py:340`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_PRODUCOES))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: ProducaoIntelectualUpdate` → `ProducaoIntelectualResponse` |
| 279 | `DELETE` | `/api/producoes/{rede_id}/{producao_id}` | `deletar_producao` (`app/routers/producoes.py:362`) | `['user=Depends(exigir_papeis(*PAPEIS_ESCRITA_PRODUCOES))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `None` |
| 280 | `GET` | `/api/redes/` | `listar_redes_plataforma` (`app/routers/redes.py:31`) | `['user=Depends(obter_usuario_logado)', 'db=Depends(get_db)']` | `BODY (ou FORM/Registry)` | `—` | `—` → `list[dict[str, Any]]` |
| 281 | `GET` | `/api/redes/{rede_id}` | `obter_rede` (`app/routers/redes.py:40`) | `['user=Depends(obter_usuario_opcional)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `dict[str, Any]` |
| 282 | `POST` | `/api/redes/` | `criar_rede` (`app/routers/redes.py:67`) | `['user=Depends(obter_usuario_logado)', 'db=Depends(get_db)']` | `BODY (ou FORM/Registry)` | `—` | `payload: CriarRedePayload` → `CriarRedeResponse` |
| 283 | `PUT` | `/api/redes/{rede_id}/vigencia` | `definir_vigencia` (`app/routers/redes.py:82`) | `['user=Depends(obter_usuario_logado)', 'db=Depends(get_db)']` | `PATH` | `—` | `payload: DefinirVigenciaPayload` → `DefinirVigenciaResponse` |
| 284 | `GET` | `/api/relatorios/{rede_id}` | `listar_relatorios_rede` (`app/routers/relatorios.py:84`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None, ano_referencia: int \| None` | `—` → `—` |
| 285 | `POST` | `/api/relatorios/{rede_id}` | `criar_relatorio_rede` (`app/routers/relatorios.py:111`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_RELATORIOS))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: RelatorioPrestacaoContasCreate` → `RelatorioItemResponse` |
| 286 | `DELETE` | `/api/relatorios/{rede_id}/{rel_id}` | `excluir_relatorio_rede` (`app/routers/relatorios.py:179`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_RELATORIOS))', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `ExclusaoRelatorioResponse` |
| 287 | `GET` | `/api/relatorios/{rede_id}/status` | `obter_status_relatorios` (`app/routers/relatorios.py:205`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `ies: str \| None, tema_id: str \| None, ano: int \| None` | `—` → `StatusRelatoriosResponse` |
| 288 | `GET` | `/api/relatorios/{rede_id}/cumprimento-metas-ies` | `obter_cumprimento_metas_por_ies` (`app/routers/relatorios.py:230`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 289 | `GET` | `/api/relatorios/{rede_id}/{tipo_relatorio}/exportar` | `exportar_relatorio` (`app/routers/relatorios.py:281`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `formato: str` | `—` → `—` |
| 290 | `GET` | `/api/relatorios/{rede_id}/{tipo_relatorio}` | `obter_relatorio_detalhe` (`app/routers/relatorios.py:319`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `RelatorioDetalheResponse` |
| 291 | `PUT` | `/api/relatorios/{rede_id}/{tipo_relatorio}` | `salvar_relatorio_conteudo` (`app/routers/relatorios.py:336`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_RELATORIOS))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: SalvarRelatorioPayload` → `RelatorioDetalheResponse` |
| 292 | `PUT` | `/api/relatorios/{rede_id}/registro/{rel_id}` | `atualizar_relatorio_registro` (`app/routers/relatorios.py:357`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_RELATORIOS))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: RelatorioPrestacaoContasUpdate` → `RelatorioItemResponse` |
| 293 | `POST` | `/api/relatorios/{rede_id}/{rel_id}/enviar` | `enviar_relatorio_capes` (`app/routers/relatorios.py:383`) | `['user=Depends(exigir_papeis(*PAPEIS_GESTAO_RELATORIOS))', 'db=Depends(get_db)']` | `PATH` | `—` | `dados: EnvioRelatorioPayload` → `—` |
| 294 | `POST` | `/api/upload` | `upload_padronizado` (`app/routers/uploads.py:39`) | `['user=Depends(get_current_user)', 'db=Depends(get_db)']` | `BODY (ou FORM/Registry)` | `—` | `file: UploadFile, rede: str, categoria: str \| None` → `UploadArquivoResponse` |
| 295 | `GET` | `/api/files/{id}` | `servir_arquivo_por_id` (`app/routers/uploads.py:67`) | `['user=Depends(get_current_user)', 'db=Depends(get_db)']` | `NÃO_APLICÁVEL` | `download: bool` | `—` → `FileResponse` |
| 296 | `POST` | `/api/uploads/{rede}/{categoria}` | `upload_arquivo` (`app/routers/uploads.py:98`) | `['user=Depends(get_current_user)', 'db=Depends(get_db)']` | `PATH` | `—` | `file: UploadFile` → `UploadArquivoResponse` |
| 297 | `GET` | `/api/uploads/{rede}/{categoria}/{filename}` | `obter_arquivo` (`app/routers/uploads.py:125`) | `['user=Depends(get_current_user)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `FileResponse` |
| 298 | `GET` | `/api/uploads-protegido/{rede}/{categoria}/{filename}` | `servir_upload_protegido` (`app/routers/uploads.py:151`) | `['user=Depends(get_current_user)', 'db=Depends(get_db)']` | `PATH` | `—` | `—` → `—` |
| 299 | `POST` | `/api/{rede}/upload/{categoria}` | `upload_arquivo_legado` (`app/routers/uploads.py:180`) | `['user=Depends(exigir_membro_da_rede)', 'db=Depends(get_db)']` | `PATH` | `—` | `file: UploadFile` → `UploadArquivoResponse` |
| 300 | `GET` | `/health` | `health_check` (`app/main.py:143`) | `['db=Depends(get_db)']` | `NÃO_APLICÁVEL` | `—` | `—` → `—` |
| 301 | `GET` | `/` | `raiz` (`app/main.py:173`) | `[]` | `NÃO_APLICÁVEL` | `—` | `—` → `—` |
| 302 | `GET` | `/api/{rede}/riscos` | `listar_relacional (riscos)` (`app/routers/colecoes_relacionais.py:666`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `ies: query_param, tema_id: query_param, ano: query_param` | `—` → `list[RiscoInstitucional] (dict)` |
| 303 | `GET` | `/api/{rede}/riscos/{doc_id}` | `obter_relacional (riscos)` (`app/routers/colecoes_relacionais.py:675`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `—` | `—` → `RiscoInstitucional (dict)` |
| 304 | `POST` | `/api/{rede}/riscos` | `criar_relacional (riscos)` (`app/routers/colecoes_relacionais.py:684`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `RiscoPayload` → `RiscoInstitucional (dict)` |
| 305 | `PUT` | `/api/{rede}/riscos/{doc_id}` | `atualizar_relacional (riscos)` (`app/routers/colecoes_relacionais.py:693`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `RiscoPayload` → `RiscoInstitucional (dict)` |
| 306 | `DELETE` | `/api/{rede}/riscos/{doc_id}` | `excluir_relacional (riscos)` (`app/routers/colecoes_relacionais.py:705`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `dict` |
| 307 | `GET` | `/api/{rede}/reunioes` | `listar_relacional (reunioes)` (`app/routers/colecoes_relacionais.py:666`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `ies: query_param, tema_id: query_param, ano: query_param` | `—` → `list[ReuniaoRede] (dict)` |
| 308 | `GET` | `/api/{rede}/reunioes/{doc_id}` | `obter_relacional (reunioes)` (`app/routers/colecoes_relacionais.py:675`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `—` | `—` → `ReuniaoRede (dict)` |
| 309 | `POST` | `/api/{rede}/reunioes` | `criar_relacional (reunioes)` (`app/routers/colecoes_relacionais.py:684`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `ReuniaoPayload` → `ReuniaoRede (dict)` |
| 310 | `PUT` | `/api/{rede}/reunioes/{doc_id}` | `atualizar_relacional (reunioes)` (`app/routers/colecoes_relacionais.py:693`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `ReuniaoPayload` → `ReuniaoRede (dict)` |
| 311 | `DELETE` | `/api/{rede}/reunioes/{doc_id}` | `excluir_relacional (reunioes)` (`app/routers/colecoes_relacionais.py:705`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `dict` |
| 312 | `GET` | `/api/{rede}/termos` | `listar_relacional (termos)` (`app/routers/colecoes_relacionais.py:666`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `ies: query_param, tema_id: query_param, ano: query_param` | `—` → `list[TermoOutorga] (dict)` |
| 313 | `GET` | `/api/{rede}/termos/{doc_id}` | `obter_relacional (termos)` (`app/routers/colecoes_relacionais.py:675`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `—` | `—` → `TermoOutorga (dict)` |
| 314 | `POST` | `/api/{rede}/termos` | `criar_relacional (termos)` (`app/routers/colecoes_relacionais.py:684`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `TermoPayload` → `TermoOutorga (dict)` |
| 315 | `PUT` | `/api/{rede}/termos/{doc_id}` | `atualizar_relacional (termos)` (`app/routers/colecoes_relacionais.py:693`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `TermoPayload` → `TermoOutorga (dict)` |
| 316 | `DELETE` | `/api/{rede}/termos/{doc_id}` | `excluir_relacional (termos)` (`app/routers/colecoes_relacionais.py:705`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `dict` |
| 317 | `GET` | `/api/{rede}/despesas` | `listar_relacional (despesas)` (`app/routers/colecoes_relacionais.py:666`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `ies: query_param, tema_id: query_param, ano: query_param` | `—` → `list[DespesaRede] (dict)` |
| 318 | `GET` | `/api/{rede}/despesas/{doc_id}` | `obter_relacional (despesas)` (`app/routers/colecoes_relacionais.py:675`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `—` | `—` → `DespesaRede (dict)` |
| 319 | `POST` | `/api/{rede}/despesas` | `criar_relacional (despesas)` (`app/routers/colecoes_relacionais.py:684`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `dict[str, Any] (sem schema Pydantic dedicado)` → `DespesaRede (dict)` |
| 320 | `PUT` | `/api/{rede}/despesas/{doc_id}` | `atualizar_relacional (despesas)` (`app/routers/colecoes_relacionais.py:693`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `dict[str, Any] (sem schema Pydantic dedicado)` → `DespesaRede (dict)` |
| 321 | `DELETE` | `/api/{rede}/despesas/{doc_id}` | `excluir_relacional (despesas)` (`app/routers/colecoes_relacionais.py:705`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `dict` |
| 322 | `GET` | `/api/{rede}/repasses` | `listar_relacional (repasses)` (`app/routers/colecoes_relacionais.py:666`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `ies: query_param, tema_id: query_param, ano: query_param` | `—` → `list[RepasseRecurso] (dict)` |
| 323 | `GET` | `/api/{rede}/repasses/{doc_id}` | `obter_relacional (repasses)` (`app/routers/colecoes_relacionais.py:675`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `—` | `—` → `RepasseRecurso (dict)` |
| 324 | `POST` | `/api/{rede}/repasses` | `criar_relacional (repasses)` (`app/routers/colecoes_relacionais.py:684`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `RepassePayload` → `RepasseRecurso (dict)` |
| 325 | `PUT` | `/api/{rede}/repasses/{doc_id}` | `atualizar_relacional (repasses)` (`app/routers/colecoes_relacionais.py:693`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `RepassePayload` → `RepasseRecurso (dict)` |
| 326 | `DELETE` | `/api/{rede}/repasses/{doc_id}` | `excluir_relacional (repasses)` (`app/routers/colecoes_relacionais.py:705`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `dict` |
| 327 | `GET` | `/api/{rede}/comunicacao_ppgs` | `listar_relacional (comunicacao_ppgs)` (`app/routers/colecoes_relacionais.py:666`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `ies: query_param, tema_id: query_param, ano: query_param` | `—` → `list[ComunicacaoPpg] (dict)` |
| 328 | `GET` | `/api/{rede}/comunicacao_ppgs/{doc_id}` | `obter_relacional (comunicacao_ppgs)` (`app/routers/colecoes_relacionais.py:675`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `—` | `—` → `ComunicacaoPpg (dict)` |
| 329 | `POST` | `/api/{rede}/comunicacao_ppgs` | `criar_relacional (comunicacao_ppgs)` (`app/routers/colecoes_relacionais.py:684`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `ComunicacaoPpgPayload` → `ComunicacaoPpg (dict)` |
| 330 | `PUT` | `/api/{rede}/comunicacao_ppgs/{doc_id}` | `atualizar_relacional (comunicacao_ppgs)` (`app/routers/colecoes_relacionais.py:693`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `ComunicacaoPpgPayload` → `ComunicacaoPpg (dict)` |
| 331 | `DELETE` | `/api/{rede}/comunicacao_ppgs/{doc_id}` | `excluir_relacional (comunicacao_ppgs)` (`app/routers/colecoes_relacionais.py:705`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `dict` |
| 332 | `GET` | `/api/{rede}/acolhimento_iah` | `listar_relacional (acolhimento_iah)` (`app/routers/colecoes_relacionais.py:666`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `ies: query_param, tema_id: query_param, ano: query_param` | `—` → `list[AcolhimentoIah] (dict)` |
| 333 | `GET` | `/api/{rede}/acolhimento_iah/{doc_id}` | `obter_relacional (acolhimento_iah)` (`app/routers/colecoes_relacionais.py:675`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `—` | `—` → `AcolhimentoIah (dict)` |
| 334 | `POST` | `/api/{rede}/acolhimento_iah` | `criar_relacional (acolhimento_iah)` (`app/routers/colecoes_relacionais.py:684`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `AcolhimentoIahPayload` → `AcolhimentoIah (dict)` |
| 335 | `PUT` | `/api/{rede}/acolhimento_iah/{doc_id}` | `atualizar_relacional (acolhimento_iah)` (`app/routers/colecoes_relacionais.py:693`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `AcolhimentoIahPayload` → `AcolhimentoIah (dict)` |
| 336 | `DELETE` | `/api/{rede}/acolhimento_iah/{doc_id}` | `excluir_relacional (acolhimento_iah)` (`app/routers/colecoes_relacionais.py:705`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `dict` |
| 337 | `GET` | `/api/{rede}/propriedade_intelectual` | `listar_relacional (propriedade_intelectual)` (`app/routers/colecoes_relacionais.py:666`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `ies: query_param, tema_id: query_param, ano: query_param` | `—` → `list[PropriedadeIntelectual] (dict)` |
| 338 | `GET` | `/api/{rede}/propriedade_intelectual/{doc_id}` | `obter_relacional (propriedade_intelectual)` (`app/routers/colecoes_relacionais.py:675`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `—` | `—` → `PropriedadeIntelectual (dict)` |
| 339 | `POST` | `/api/{rede}/propriedade_intelectual` | `criar_relacional (propriedade_intelectual)` (`app/routers/colecoes_relacionais.py:684`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `PropriedadeIntelectualPayload` → `PropriedadeIntelectual (dict)` |
| 340 | `PUT` | `/api/{rede}/propriedade_intelectual/{doc_id}` | `atualizar_relacional (propriedade_intelectual)` (`app/routers/colecoes_relacionais.py:693`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `PropriedadeIntelectualPayload` → `PropriedadeIntelectual (dict)` |
| 341 | `DELETE` | `/api/{rede}/propriedade_intelectual/{doc_id}` | `excluir_relacional (propriedade_intelectual)` (`app/routers/colecoes_relacionais.py:705`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `dict` |
| 342 | `GET` | `/api/{rede}/documentos` | `listar_relacional (documentos)` (`app/routers/colecoes_relacionais.py:666`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `ies: query_param, tema_id: query_param, ano: query_param` | `—` → `list[DocumentoRede] (dict)` |
| 343 | `GET` | `/api/{rede}/documentos/{doc_id}` | `obter_relacional (documentos)` (`app/routers/colecoes_relacionais.py:675`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `—` | `—` → `DocumentoRede (dict)` |
| 344 | `POST` | `/api/{rede}/documentos` | `criar_relacional (documentos)` (`app/routers/colecoes_relacionais.py:684`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `DocumentoPayload` → `DocumentoRede (dict)` |
| 345 | `PUT` | `/api/{rede}/documentos/{doc_id}` | `atualizar_relacional (documentos)` (`app/routers/colecoes_relacionais.py:693`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `DocumentoPayload` → `DocumentoRede (dict)` |
| 346 | `DELETE` | `/api/{rede}/documentos/{doc_id}` | `excluir_relacional (documentos)` (`app/routers/colecoes_relacionais.py:705`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `dict` |
| 347 | `GET` | `/api/{rede}/editais_internos` | `listar_relacional (editais_internos)` (`app/routers/colecoes_relacionais.py:666`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `ies: query_param, tema_id: query_param, ano: query_param` | `—` → `list[EditalInterno] (dict)` |
| 348 | `GET` | `/api/{rede}/editais_internos/{doc_id}` | `obter_relacional (editais_internos)` (`app/routers/colecoes_relacionais.py:675`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `—` | `—` → `EditalInterno (dict)` |
| 349 | `POST` | `/api/{rede}/editais_internos` | `criar_relacional (editais_internos)` (`app/routers/colecoes_relacionais.py:684`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `EditalInternoPayload` → `EditalInterno (dict)` |
| 350 | `PUT` | `/api/{rede}/editais_internos/{doc_id}` | `atualizar_relacional (editais_internos)` (`app/routers/colecoes_relacionais.py:693`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `EditalInternoPayload` → `EditalInterno (dict)` |
| 351 | `DELETE` | `/api/{rede}/editais_internos/{doc_id}` | `excluir_relacional (editais_internos)` (`app/routers/colecoes_relacionais.py:705`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `dict` |
| 352 | `GET` | `/api/{rede}/bolsas_cotas` | `listar_relacional (bolsas_cotas)` (`app/routers/colecoes_relacionais.py:666`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `ies: query_param, tema_id: query_param, ano: query_param` | `—` → `list[BolsaCota] (dict)` |
| 353 | `GET` | `/api/{rede}/bolsas_cotas/{doc_id}` | `obter_relacional (bolsas_cotas)` (`app/routers/colecoes_relacionais.py:675`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `—` | `—` → `BolsaCota (dict)` |
| 354 | `POST` | `/api/{rede}/bolsas_cotas` | `criar_relacional (bolsas_cotas)` (`app/routers/colecoes_relacionais.py:684`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `BolsaCotaPayload` → `BolsaCota (dict)` |
| 355 | `PUT` | `/api/{rede}/bolsas_cotas/{doc_id}` | `atualizar_relacional (bolsas_cotas)` (`app/routers/colecoes_relacionais.py:693`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `BolsaCotaPayload` → `BolsaCota (dict)` |
| 356 | `DELETE` | `/api/{rede}/bolsas_cotas/{doc_id}` | `excluir_relacional (bolsas_cotas)` (`app/routers/colecoes_relacionais.py:705`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `dict` |
| 357 | `GET` | `/api/{rede}/beneficiarios` | `listar_relacional (beneficiarios)` (`app/routers/colecoes_relacionais.py:666`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `ies: query_param, tema_id: query_param, ano: query_param` | `—` → `list[BeneficiarioRede] (dict)` |
| 358 | `GET` | `/api/{rede}/beneficiarios/{doc_id}` | `obter_relacional (beneficiarios)` (`app/routers/colecoes_relacionais.py:675`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `—` | `—` → `BeneficiarioRede (dict)` |
| 359 | `POST` | `/api/{rede}/beneficiarios` | `criar_relacional (beneficiarios)` (`app/routers/colecoes_relacionais.py:684`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `BeneficiarioPayload` → `BeneficiarioRede (dict)` |
| 360 | `PUT` | `/api/{rede}/beneficiarios/{doc_id}` | `atualizar_relacional (beneficiarios)` (`app/routers/colecoes_relacionais.py:693`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `BeneficiarioPayload` → `BeneficiarioRede (dict)` |
| 361 | `DELETE` | `/api/{rede}/beneficiarios/{doc_id}` | `excluir_relacional (beneficiarios)` (`app/routers/colecoes_relacionais.py:705`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `dict` |
| 362 | `GET` | `/api/{rede}/diagnostico_swot` | `listar_relacional (diagnostico_swot)` (`app/routers/colecoes_relacionais.py:666`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `ies: query_param, tema_id: query_param, ano: query_param` | `—` → `list[DiagnosticoSwot] (dict)` |
| 363 | `GET` | `/api/{rede}/diagnostico_swot/{doc_id}` | `obter_relacional (diagnostico_swot)` (`app/routers/colecoes_relacionais.py:675`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `—` | `—` → `DiagnosticoSwot (dict)` |
| 364 | `POST` | `/api/{rede}/diagnostico_swot` | `criar_relacional (diagnostico_swot)` (`app/routers/colecoes_relacionais.py:684`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `DiagnosticoSwotPayload` → `DiagnosticoSwot (dict)` |
| 365 | `PUT` | `/api/{rede}/diagnostico_swot/{doc_id}` | `atualizar_relacional (diagnostico_swot)` (`app/routers/colecoes_relacionais.py:693`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `DiagnosticoSwotPayload` → `DiagnosticoSwot (dict)` |
| 366 | `DELETE` | `/api/{rede}/diagnostico_swot/{doc_id}` | `excluir_relacional (diagnostico_swot)` (`app/routers/colecoes_relacionais.py:705`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `dict` |
| 367 | `GET` | `/api/{rede}/pedidos` | `listar_relacional (pedidos)` (`app/routers/colecoes_relacionais.py:666`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `ies: query_param, tema_id: query_param, ano: query_param` | `—` → `list[Pedido] (dict)` |
| 368 | `GET` | `/api/{rede}/pedidos/{doc_id}` | `obter_relacional (pedidos)` (`app/routers/colecoes_relacionais.py:675`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `—` | `—` → `Pedido (dict)` |
| 369 | `POST` | `/api/{rede}/pedidos` | `criar_relacional (pedidos)` (`app/routers/colecoes_relacionais.py:684`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `PedidoPayload` → `Pedido (dict)` |
| 370 | `PUT` | `/api/{rede}/pedidos/{doc_id}` | `atualizar_relacional (pedidos)` (`app/routers/colecoes_relacionais.py:693`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `PedidoPayload` → `Pedido (dict)` |
| 371 | `DELETE` | `/api/{rede}/pedidos/{doc_id}` | `excluir_relacional (pedidos)` (`app/routers/colecoes_relacionais.py:705`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `dict` |
| 372 | `GET` | `/api/{rede}/chamados` | `listar_relacional (chamados)` (`app/routers/colecoes_relacionais.py:666`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `ies: query_param, tema_id: query_param, ano: query_param` | `—` → `list[Chamado] (dict)` |
| 373 | `GET` | `/api/{rede}/chamados/{doc_id}` | `obter_relacional (chamados)` (`app/routers/colecoes_relacionais.py:675`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `—` | `—` → `Chamado (dict)` |
| 374 | `POST` | `/api/{rede}/chamados` | `criar_relacional (chamados)` (`app/routers/colecoes_relacionais.py:684`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `—` | `ChamadoPayload` → `Chamado (dict)` |
| 375 | `PUT` | `/api/{rede}/chamados/{doc_id}` | `atualizar_relacional (chamados)` (`app/routers/colecoes_relacionais.py:693`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `—` | `ChamadoPayload` → `Chamado (dict)` |
| 376 | `DELETE` | `/api/{rede}/chamados/{doc_id}` | `excluir_relacional (chamados)` (`app/routers/colecoes_relacionais.py:705`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `—` | `—` → `dict` |
| 377 | `GET` | `/api/{rede}/solicitacoes_comite_gestor` | `listar_relacional (solicitacoes_comite_gestor)` (`app/routers/colecoes_relacionais.py:666`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `ies: query_param, tema_id: query_param, ano: query_param` | `—` → `list[SolicitacaoComiteGestor] (dict)` |
| 378 | `GET` | `/api/{rede}/solicitacoes_comite_gestor/{doc_id}` | `obter_relacional (solicitacoes_comite_gestor)` (`app/routers/colecoes_relacionais.py:675`) | `['user=Depends(obter_usuario_logado)']` | `PATH` | `—` | `—` → `SolicitacaoComiteGestor (dict)` |
| 379 | `POST` | `/api/{rede}/solicitacoes_comite_gestor` | `criar_relacional (solicitacoes_comite_gestor)` (`app/routers/colecoes_relacionais.py:684`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `dict[str, Any] (sem schema Pydantic dedicado)` → `SolicitacaoComiteGestor (dict)` |
| 380 | `PUT` | `/api/{rede}/solicitacoes_comite_gestor/{doc_id}` | `atualizar_relacional (solicitacoes_comite_gestor)` (`app/routers/colecoes_relacionais.py:693`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `dict[str, Any] (sem schema Pydantic dedicado)` → `SolicitacaoComiteGestor (dict)` |
| 381 | `DELETE` | `/api/{rede}/solicitacoes_comite_gestor/{doc_id}` | `excluir_relacional (solicitacoes_comite_gestor)` (`app/routers/colecoes_relacionais.py:705`) | `['user=Depends(exigir_membro_da_rede)']` | `PATH` | `—` | `—` → `dict` |

## 3.2 Auditoria de Parâmetros Query e Filtros (SQL vs Em Memória)
### 3.2.1 Endpoints GET com Query Params Não Referenciados no Corpo do Handler (7 endpoints)
| Endpoint | Arquivo:Linha | Handler | Parâmetro Ignorado no Handler | Observação |
|---|---|---|---|---|
| `GET /api/diagnostico/{rede_id}/matriz-dimensoes` | `app/routers/diagnostico.py:101` | `obter_matriz_dimensoes` | `tema_id` | Declara `tema_id` na assinatura e não o utiliza |
| `GET /api/governanca/{rede_id}/comites` | `app/routers/governanca.py:51` | `listar_comites` | `tema_id` | Declara `tema_id` e filtra `ies`/`ano` em Python após consulta |
| `GET /api/membros/{rede}` | `app/routers/membros.py:159` | `listar_membros` | `ano` | Filtra `tema_id` em Python; `ano` não é usado |
| `GET /api/planejamento/{rede_id}/temas` | `app/routers/planejamento.py:48` | `listar_temas` | `ano` | Filtra `ies` em Python; `ano` não é usado |
| `GET /api/planejamento/{rede_id}/pei` | `app/routers/planejamento.py:269` | `listar_peis` | `tema_id` | Filtra `ies`/`ano` em Python; `tema_id` não é usado |
| `GET /api/planejamento/{rede_id}/projetos` | `app/routers/planejamento.py:355` | `listar_projetos` | `ano` | Encaminha `ies`/`tema_id` ao service; `ano` não é usado |
| `GET /api/planejamento/{rede_id}/tema_ppgs` | `app/routers/planejamento.py:558` | `listar_tema_ppgs` | `ano` | Filtra `ies`/`tema_id` em Python; `ano` não é usado |

## 3.3 Auditoria de Isolamento Multi-Tenant (`rede_id`) e Autorização
- **Rotas com `{rede}`/`{rede_id}` no path:** protegem isolamento via `Depends(exigir_membro_da_rede)` ou `verificar_pertencimento_rede(db, user, rede)` (exceto `GET /api/redes/{rede_id}`, detalhado abaixo).
- **Ponto de atenção — `GET /api/redes/{rede_id}` (`app/routers/redes.py:40`):** utiliza `Depends(obter_usuario_opcional)` (acesso público sem token obrigatório) e retorna `{id, nome, ativa, **config}` diretamente de `redes` (`RISCO_TENANT`: expõe `config` da rede a usuários não autenticados caso `config` contenha configurações internas).
- **Rotas de escrita em `/api/membros/*` sem `rede_id` no path (`cadastrar`, `alterar`, `desativar`, `reenviar-convite`, `descartar-solicitacao`):** utilizam `Depends(obter_usuario_logado)` no router e aplicam **`exigir_pode_gerir_rede(db, user, rede)`** dentro de `app/services/membros_service.py` utilizando `dados.rede` do corpo da requisição.
- **`POST /api/membros/solicitar-comite-gestor` (`app/routers/membros.py:101`):** endpoint propositalmente público (indicação externa ao Comitê Gestor, sem token JWT), limitado por `rede` no body.
- **`PUT /api/redes/{rede_id}/vigencia` e `POST /api/redes/` (`app/routers/redes.py`):** dependem de `obter_usuario_logado` e delegam checagem administrativa para `redes_service.py` (`403 Forbidden` quando não autorizado).
- **`POST /api/functions/{nome}` (`app/routers/functions.py:376`):** validação centralizada por `CallableSpec` (`requer_auth`, `requer_plataforma`, `requer_rede`, `papeis_permitidos`).
- **`colecoes_relacionais.py` (`chamados`):** `COLECOES_SO_PLATAFORMA = {'chamados'}` exige `usuario_eh_plataforma(user)` no router (`obter_usuario_logado`), isolando demais 15 coleções por `exigir_membro_da_rede` e matriz de papéis em `_exigir_pertencimento`.

## 3.4 Middlewares, Segurança e Configuração (`app/main.py`, `app/core/config.py`, `app/core/security.py`)
- **`CORSMiddleware` (`app/main.py:118`):** `allow_credentials=True`, origens configuradas em `settings.CORS_ORIGINS`.
- **`GZipMiddleware` (`app/main.py:127`):** `minimum_size=1024`, `compresslevel=6`.
- **`AuditoriaAcessoDadosMiddleware` (`app/middleware/auditoria_acesso.py`, `app/main.py:130`):** intercepta respostas `GET` com status `< 400` em 9 padrões de URL contendo dados pessoais/sensíveis e grava log de acesso.
- **Segurança JWT / RBAC (`app/core/security.py`):** funções principais `obter_usuario_logado`, `obter_usuario_opcional`, `verificar_pertencimento_rede`, `exigir_membro_da_rede`, `resolver_contexto_acesso`, `verificar_papeis`, `exigir_papeis`, `exigir_escopo_ies`, `gerar_hash_cpf`.

---

# SEÇÃO 4 — Camada de Regras Assíncronas, Lifespan, Hooks, Jobs e Coletores
## 4.1 Startup e Lifespan (`app/main.py:42-104`)
1. Verifica ambiente de produção via `settings.validar_seguranca_producao()`.
2. Executa `alembic upgrade head` programaticamente na inicialização.
3. Executa seed inicial de `redes` e `painel_config` (`rede_id = 'demo'`).
4. Chama `registrar_hooks()` (`app/services/hooks/hooks_init.py`) para registrar listeners pós-escrita em `app/core/events.py`.
5. Chama `iniciar_scheduler()` (`app/tasks/scheduler.py`) e, no shutdown, `parar_scheduler()`.

## 4.2 Event Listeners SQLAlchemy e Hooks de Negócio (`app/services/hooks/`)
- **Listener SQLAlchemy (`app/db/session.py:55-205`):** único listener `@event.listens_for(Session, 'before_flush')` (`registrar_auditoria_before_flush`), preenchendo `criado_por`/`atualizado_por` e gravando snapshots em `AuditoriaMutacao`.
- **Dispatcher de Eventos (`app/core/events.py`):** `on(colecao, fn)` e `dispatch(db, rede, colecao, doc_id, antes, depois)`.

| Coleção Registrada | Módulo | Handler | Status Real em Runtime | Efeito Principal |
|---|---|---|---|---|
| `membros` | `app/services/hooks/membro_hooks.py` | `on_membro_write` | ATIVO (disparado em `membros_service.py` e `colecoes_relacionais` se aplicável) | Envia convite / e-mail boas-vindas ao cadastrar membro |
| `beneficiarios` | `app/services/hooks/beneficiario_hooks.py` | `on_beneficiario_write` | ATIVO (`beneficiarios_service.py`) | Garante acesso como beneficiário e envia lembrete `Meus dados` |
| `pedidos` | `app/services/hooks/pedido_hooks.py` | `on_pedido_write` | ATIVO (`colecoes_relacionais.py` e fluxos de pedido) | Notificações de fila/aprovação/prestação, sincronização de bolsas/auxílios |
| `despesas` | `app/services/hooks/despesa_hooks.py` | `on_despesa_write` | ATIVO (`orcamento_service.py`) | Verificação de teto orçamentário / repasse e notificações |
| `chamados` | `app/services/hooks/chamado_hooks.py` | `on_chamado_write` | ATIVO (`colecoes_relacionais.py`) | Notifica plataforma/solicitante na abertura ou resposta de chamados |
| `tema_ppg` | `app/services/hooks/ppg_hooks.py` | `on_ppg_write` | ATIVO (`planejamento_service.py`) | Sincroniza indicadores/metas de PPGs vinculados a temas |
| `producao_cientifica` | `app/services/hooks/producao_hooks.py` | `on_producao_write` | **INATIVO / ÓRFÃO (`hooks_init.py:33`)** | Registrado em `hooks_init.py`, porém `producao_cientifica` não está em `MODELOS_RELACIONAIS` e `producoes_service.py` não chama `dispatch(..., 'producao_cientifica', ...)` |

## 4.3 APScheduler (`app/tasks/scheduler.py`) e Tarefas em `app/tasks/`
- **Jobs configurados em `app/tasks/scheduler.py` (10 jobs):**
  - `dados_rede` (`app/tasks/cron/dados_rede.py`) — Diário (cron)
  - `cadastro_incompleto` (`app/tasks/cron/cadastro_incompleto.py`) — Diário (cron)
  - `cobrar_documento` (`app/tasks/cron/cobrar_documento.py`) — Diário (cron)
  - `contrato_vencer` (`app/tasks/cron/contrato_vencer.py`) — Diário (cron)
  - `prazos_bolsa` (`app/tasks/cron/prazos_bolsa.py`) — Diário (cron)
  - `prestacao_pendente` (`app/tasks/cron/prestacao_pendente.py`) — Diário (cron)
  - `beneficiario_ficha` (`app/tasks/cron/beneficiario_ficha.py`) — Diário (cron)
  - `resumo_cadastros` (`app/tasks/cron/resumo_cadastros.py`) — Diário (cron)
  - `monitoramento_prazos` (`app/tasks/monitoring/monitoramento_prazos.py`) — Diário (cron)
  - `ciclo_coletores (`cron/diario.py`)` (`app/tasks/scheduler.py:executar_ciclo_coletores`) — Diário (cron) + disparo manual `POST /api/coletores/executar`

- **`COLETORES` em `app/tasks/cron/diario.py` vs arquivos em `app/tasks/coletores/`:** `diario.py` executa **10 coletores** na lista `COLETORES`; o diretório `app/tasks/coletores/` possui **13 arquivos** (todos listados integralmente abaixo).

### 4.3.1 Inventário Completo de Arquivos em `app/tasks/` (29 módulos)
| # | Arquivo | Linhas | Funções | Tabelas / APIs Externas | Resumo Funcional |
|---|---|---:|---|---|---|
| 1 | `app/tasks/coletores/beneficiarios_orcid.py` | 114 | `digito_ok, _texto, main` | Tabelas: `app`; URLs: `https://pub.orcid.org/v3.0/` | beneficiarios_orcid.py — valida o ORCID iD e traz vinculo e titulacao. |
| 2 | `app/tasks/coletores/cambio_ptax.py` | 92 | `main` | Tabelas: `app, datetime`; URLs: `https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/` | cambio_ptax.py — cotacao oficial das moedas usadas nas bolsas no exterior. |
| 3 | `app/tasks/coletores/comunicacao_link.py` | 126 | `_meta, _jsonld, _limpa_titulo, main` | Tabelas: `app, datetime`; URLs: `—` | comunicacao_link.py — enriquece uma peca de comunicacao a partir do link. |
| 4 | `app/tasks/coletores/cooperacao_dou.py` | 597 | `_normalizar, _limpar_html, _formatar_cnpj, _parse_data_br, extrair_materias_xml, iterar_xmls_entrada, eh_extrato_cooperacao, corresponde_ies, extrair_campos_extrato, _identificar_pais_no_texto, resolver_pais_parceiro, _eh_brasil, carregar_ies_cadastradas, processar_entrada, main` | Tabelas: `__future__, app, collections, dataclasses, datetime, pathlib, typing, xml`; URLs: `https://api.ror.org/v2/organizations, https://www.in.gov.br/acesso-a-informacao/dados-abertos/base-de-dados` | cooperacao_dou.py — Coleta extratos de convênios/acordos de cooperação do DOU (Seção 3). |
| 5 | `app/tasks/coletores/dimensoes_calcular.py` | 1327 | `_n, _s, _enum, _sem_acento, _chave_texto, _ano, _eh_brasil, _lista, _obj, _registro, _disciplinas, _cursos, _eventos, _ies_da_rede, _ppgs_da_rede, _paises_da_afiliacao, _media_4_periodos, _lim_periodos, _pei_publicado, _d1_pei, _d1_normativos, _d1_orcamento_proprio, _d1_gestao_em_foruns, _convenios_ativos, _d2_convenios_ativos, _d2_paises_parceiros, _d2_ies_estrangeiras, _d2_visitas_recebidas, _d2_eventos_sediados, _d3_disciplinas_le, _d3_discentes, _d3_idiomas, _d3_ppgs_cobertos, _d3_cursos_capacitacao, _d3_portugues_estrangeiros, _d3_compartilhados, _d4_eventos, _d4_publico_total, _d4_publico_internacional, _d4_paises, _d4_tipos, _d4_multilingues, _d4_ies_com_evento, _mobilidade_por_sentido, _d5_investido, _d5_docentes_missao_curta, _d5_posdocs_estrangeiros, _validadas, _d6_coautoria_internacional, _d6_paises_coautoria, _snac_ativas, _d7_setor_privado, _d7_organismos, _d7_ongs, carregar_base, gravar_indicador, gravar_baseline, explicar, main` | Tabelas: `app, datetime`; URLs: `—` | dimensoes_calcular.py — valor dos indicadores DERIVAVEIS do Anexo III. |
| 6 | `app/tasks/coletores/instituicoes_ror.py` | 110 | `buscar, score, main` | Tabelas: `app`; URLs: `https://api.ror.org/v2/organizations, https://ror.org/` | instituicoes_ror.py — normaliza instituicao estrangeira pelo ROR. |
| 7 | `app/tasks/coletores/ppgs_sucupira.py` | 126 | `_acha, main` | Tabelas: `app`; URLs: `https://dadosabertos.capes.gov.br\n` | ppgs_sucupira.py — carga dos PPGs das IES da rede pelos dados abertos da CAPES. |
| 8 | `app/tasks/coletores/ppgs_traducao.py` | 119 | `main` | Tabelas: `app, datetime, urllib`; URLs: `—` | ppgs_traducao.py — verifica se a pagina do PPG tem versao em outro idioma. |
| 9 | `app/tasks/coletores/ppgs_urls.py` | 279 | `slug, palavras, titulo_da_pagina, pontua, pontua_html, exportar, importar, descobrir, main` | Tabelas: `app, datetime`; URLs: `—` | ppgs_urls.py — as URLs das paginas de PPG entram por aqui. |
| 10 | `app/tasks/coletores/producao_acesso_aberto.py` | 82 | `main` | Tabelas: `app`; URLs: `https://api.unpaywall.org/v2/, https://doaj.org/api/search/journals/issn:` | producao_acesso_aberto.py — situacao de acesso aberto por publicacao. |
| 11 | `app/tasks/coletores/producao_comparativo_bases.py` | 239 | `obter_ies_openalex_db, consultar_openalex_ano, obter_dados_scopus_db, calc_nota_d6, main` | Tabelas: `app, diagnostico_ies, producoes_intelectuais, sqlalchemy`; URLs: `https://api.openalex.org/works` | producao_comparativo_bases.py — Coletor e comparador multi-base de produção científica (Scopus vs OpenAlex). |
| 12 | `app/tasks/coletores/producao_openalex.py` | 258 | `_abstract, _autores, _coautoria, _limpar_doi, _buscar_crossref, main` | Tabelas: `app`; URLs: `https://api.crossref.org/works/, https://api.openalex.org/works/doi:, https://doi.org/{doi}, https://openalex.org/, https://orcid.org/` | producao_openalex.py — enriquece cgt_producao_cientifica pelo OpenAlex. |
| 13 | `app/tasks/coletores/producao_veiculo_openalex.py` | 158 | `_issn, _doi, _paises_autores, executar` | Tabelas: `app, sqlalchemy`; URLs: `https://api.openalex.org` | producao_veiculo_openalex.py — deriva "veículo internacional" da D6 pelo OpenAlex. |
| 14 | `app/tasks/cron/beneficiario_ficha.py` | 97 | `executar` | Tabelas: `app, beneficiarios, sqlalchemy`; URLs: `—` | beneficiario_ficha.py — Lembra o beneficiário de completar a ficha. |
| 15 | `app/tasks/cron/cadastro_incompleto.py` | 116 | `falta_no_vinculo, executar, _dados_membro` | Tabelas: `app`; URLs: `—` | cadastro_incompleto.py — Lembra o membro de completar o cadastro. |
| 16 | `app/tasks/cron/cobrar_documento.py` | 193 | `pendencia_do_documento, executar` | Tabelas: `app, datetime`; URLs: `—` | cobrar_documento.py — Cobra documento comprobatório do papel do membro. |
| 17 | `app/tasks/cron/contrato_vencer.py` | 129 | `_dias_de_contrato, executar` | Tabelas: `app, datetime, redes, sqlalchemy`; URLs: `—` | contrato_vencer.py — Avisa quando o contrato de uma rede está para vencer. |
| 18 | `app/tasks/cron/dados_rede.py` | 305 | `_colecao_tem_registro, _dimensoes_vazias, executar` | Tabelas: `app, sqlalchemy`; URLs: `—` | dados_rede.py — O que a Rede ainda não cadastrou. |
| 19 | `app/tasks/cron/diario.py` | 203 | `roda, main` | Tabelas: `app, datetime`; URLs: `—` | diario.py — orquestrador dos coletores do CAPES Global. |
| 20 | `app/tasks/cron/prazos_bolsa.py` | 266 | `_eh_data, _dias_entre, pendencias_da_bolsa, executar` | Tabelas: `app, dataclasses, datetime`; URLs: `—` | prazos_bolsa.py — Avisa prazos do termo de outorga que geram devolução. |
| 21 | `app/tasks/cron/prestacao_pendente.py` | 88 | `executar` | Tabelas: `app, datetime`; URLs: `—` | prestacao_pendente.py — Marca pedidos aprovados como prestação pendente. |
| 22 | `app/tasks/cron/resumo_cadastros.py` | 113 | `executar` | Tabelas: `app, datetime, sqlalchemy`; URLs: `—` | resumo_cadastros.py — Resumo diário do que foi cadastrado nas últimas 24 h. |
| 23 | `app/tasks/lib/adaptadores.py` | 737 | `_iso, _plano, _converter, gravar_producao, _linha_diagnostico, _linha_orcamento, _registro, adaptador` | Tabelas: `__future__, acolhimento_iah, app, bolsas_mobilidade, collections, datetime, decimal, diagnostico_ies, disciplinas_ioc, eventos_iah, iniciativas_ioc, missoes_trabalho, orcamento, painel_config, plano_acao_pei, producoes_intelectuais, sqlalchemy, typing`; URLs: `—` | adaptadores.py — coleções lógicas dos coletores → tabelas relacionais. |
| 24 | `app/tasks/lib/coletor.py` | 189 | `sessao, http_json, sem_acento, norm_doi` | Tabelas: `app, datetime`; URLs: `http://doi.org/, https://doi.org/` | coletor.py — infraestrutura comum dos coletores. |
| 25 | `app/tasks/lib/contexto_db.py` | 148 | `definir_rede, hoje_sp, col, caminho, redes_ativas, db_collection` | Tabelas: `app, datetime, redes, sqlalchemy, zoneinfo`; URLs: `—` | contexto_db.py — acesso ao banco para scripts batch e coletores. |
| 26 | `app/tasks/lib/receitas.py` | 115 | `receita_vazia, carregar, carregar_todas, urls_por_padrao, links_do_catalogo, idiomas_por_hreflang, idiomas_por_seletor` | Tabelas: `achados, app, filtro, padrao, urllib`; URLs: `—` | receitas.py — como raspar cada dominio. |
| 27 | `app/tasks/lib/web.py` | 235 | `_s, host_de, dominio_de, _carrega_robots, pode_buscar, _espera, _caminho_cache, _do_cache, _grava_cache, buscar, limpar_cache_antigo` | Tabelas: `app, datetime, urllib`; URLs: `https://global.qaleph.com;` | web.py — busca educada em site de terceiro. |
| 28 | `app/tasks/monitoring/monitoramento_prazos.py` | 463 | `verificar_prazos_relatorios, executar_monitoramento_diario, executar` | Tabelas: `app, datetime, sqlalchemy, typing`; URLs: `—` | monitoramento_prazos.py — Agendador e motor de verificação proativa de prazos da CAPES. |
| 29 | `app/tasks/scheduler.py` | 134 | `executar_ciclo_coletores, _rodar_job, iniciar_scheduler, parar_scheduler` | Tabelas: `app, apscheduler, datetime`; URLs: `—` | scheduler.py — Configuração do APScheduler para agendamento de coletores e jobs. |

## 4.4 Cloud Functions Legadas (`app/routers/functions.py` — 22 Callables em `CALLABLE_REGISTRY`)
| # | Callable (`nome`) | Requer Auth | Só Plataforma | Requer Rede | Papéis Permitidos | Alvo / Handler |
|---:|---|---|---|---|---|---|
| 1 | `alterarMembro` | `True` | `False` | `True` | `_PAPEIS_GESTAO_REDE` | `membros_service.alterar_membro` |
| 2 | `analisarPedido` | `True` | `False` | `True` | `('comite_administrativo', 'coordenador_geral', 'comite_gestor')` | `_fn_analisar_pedido (orcamento_service)` |
| 3 | `aplicarTemplateCatalogo` | `True` | `False` | `True` | `_PAPEIS_GESTAO_REDE` | `_fn_aplicar_template_catalogo` |
| 4 | `atribuirPapel` | `True` | `False` | `True` | `_PAPEIS_GESTAO_REDE` | `_fn_atribuir_papel` |
| 5 | `cadastrarMembro` | `True` | `False` | `True` | `_PAPEIS_GESTAO_REDE` | `membros_service.cadastrar_membro` |
| 6 | `corrigirLancamento` | `True` | `False` | `True` | `_PAPEIS_GESTAO_REDE` | `orcamento_service.corrigir_lancamento` |
| 7 | `criarRede` | `True` | `True` | `False` | `Somente plataforma` | `redes_service.criar_rede` |
| 8 | `definirMeta` | `True` | `False` | `True` | `_PAPEIS_GESTAO_REDE` | `_fn_definir_meta` |
| 9 | `definirVigencia` | `True` | `False` | `True` | `_PAPEIS_GESTAO_REDE` | `redes_service.definir_vigencia` |
| 10 | `desativarMembro` | `True` | `False` | `True` | `_PAPEIS_GESTAO_REDE` | `membros_service.desativar_membro` |
| 11 | `descartarSolicitacaoComiteGestor` | `True` | `False` | `True` | `_PAPEIS_GESTAO_REDE` | `membros_service.descartar_solicitacao_comite_gestor` |
| 12 | `enviarMensagemChamado` | `True` | `False` | `False` | `Admin plataforma ou autor` | `_fn_enviar_mensagem_chamado` |
| 13 | `fecharPrestacaoContas` | `True` | `False` | `True` | `_PAPEIS_GESTAO_REDE` | `_fn_fechar_prestacao_contas` |
| 14 | `hashCpf` | `True` | `False` | `False` | `Qualquer usuário autenticado (rate limit)` | `membros_service.hash_cpf` |
| 15 | `marcarNotificacaoLida` | `True` | `False` | `True` | `Membro da rede` | `membros_service.marcar_notificacao_lida` |
| 16 | `reenviarConvite` | `True` | `False` | `True` | `_PAPEIS_GESTAO_REDE` | `membros_service.reenviar_convite` |
| 17 | `registrarDespesa` | `True` | `False` | `True` | `_PAPEIS_GESTAO_REDE + operacional` | `orcamento_service.registrar_despesa` |
| 18 | `responderChamado` | `True` | `True` | `False` | `Somente plataforma` | `_fn_responder_chamado` |
| 19 | `salvarBaseline` | `True` | `False` | `True` | `_PAPEIS_GESTAO_REDE` | `_fn_salvar_baseline` |
| 20 | `semearGovernanca` | `True` | `False` | `True` | `_PAPEIS_GESTAO_REDE` | `_fn_semear_governanca` |
| 21 | `solicitarComiteGestor` | `False` | `False` | `False` | `Público (sem autenticação)` | `membros_service.solicitar_comite_gestor` |
| 22 | `voltarRascunho` | `True` | `False` | `True` | `_PAPEIS_GESTAO_REDE` | `_fn_voltar_rascunho` |

## 4.5 Uploads e Armazenamento (`app/routers/uploads.py`, `app/services/storage_service.py`)
- **Endpoint canônico:** `POST /api/upload` (multipart/form-data com `file`, `rede`, `categoria`), valida pertencimento à rede (`verificar_pertencimento_rede`), grava no disco (`UPLOAD_DIR`) com UUIDv4 e registra metadados na tabela `arquivos` (`ArquivoUpload`).
- **Download canônico:** `GET /api/files/{id}` (`storage_service.validar_acesso_arquivo` -> `FileResponse`).
- **Rotas legadas (marcadas `deprecated=True`):** `POST /api/uploads/{rede}/{categoria}`, `GET /api/uploads/{rede}/{categoria}/{filename}`, `GET /api/uploads-protegido/{rede}/{categoria}/{filename}` (suporte `X-Accel-Redirect`), `POST /api/{rede}/upload/{categoria}`.

---

# SEÇÃO 5 — Camada Frontend: Formulários, Payloads e Contratos com Backend
Nota de caminho verificada no repositório: os scripts listados de forma abreviada no protocolo encontram-se em `public/assets/js/dados/cadastro-campos.js`, `public/assets/js/ui/form-cadastro.js`, `public/assets/js/dados/listas.js`, `public/assets/js/pedidos/pedido-itens.js`, `public/assets/js/pedidos/pedido-novo.js` e `public/assets/js/pedidos/bolsa-novo.js` (complementados por `public/assets/js/dados/dimensoes-taxonomia.js`, `public/assets/js/ui/tabela.js` e `public/assets/js/controllers/cadastro-page.js`).

## 5.1 Formulários Dinâmicos `CGT_CAMPOS` (`public/assets/js/dados/cadastro-campos.js` — 38 coleções, 39 variantes, 633 campos)
### 5.1.1 `comunicacao` — *Ação de Comunicação e Divulgação* (1 variante(s), 13 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `titulo_acao` | `texto` | Título | `True` | `—` |
| 2 | `tipo_midia` | `select` | Tipo | `True` | `SITE_INSTITUCIONAL, REDE_SOCIAL, IMPRENSA, EVENTO, OUTRO` |
| 3 | `canal` | `text` | Canal | `True` | `—` |
| 4 | `instituicao_id` | `select` | Instituição | `False` | `—` |
| 5 | `data_publicacao` | `data` | Data de publicação | `True` | `—` |
| 6 | `tema_id` | `select` | Tema | `False` | `—` |
| 7 | `idioma` | `select` | Idioma | `True` | `PORTUGUES, INGLES, ESPANHOL, OUTRO` |
| 8 | `cita_capes` | `booleano` | Cita a CAPES | `True` | `—` |
| 9 | `url_comprovacao` | `url` | Link da publicação | `False` | `—` |
| 10 | `arquivo_id` | `arquivo` | PDF da publicação | `False` | `—` |
| 11 | `autor` | `text` | Autor ou setor | `False` | `—` |
| 12 | `resumo` | `area` | Resumo | `False` | `—` |
| 13 | `destaque` | `checkbox` | Destacar no portal da rede | `False` | `—` |

### 5.1.2 `planos` — *Ação do Plano de Ação* (1 variante(s), 34 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `tema_nome` | `select` | Tema Estratégico | `True` | `—` |
| 2 | `titulo` | `texto` | Título da Ação | `True` | `—` |
| 3 | `ies` | `select` | IES Responsável | `False` | `—` |
| 4 | `tipo` | `select` | Tipo de Ação | `False` | `pesquisa, projeto_pesquisa, ensino, extensao, missao_tecnica, workshop, processo_seletivo, publicacao, edital_interno, outro` |
| 5 | `reduz_assimetrias` | `booleano` | Redução de Assimetrias Regionais | `False` | `—` |
| 6 | `data_inicio` | `data` | Início | `False` | `—` |
| 7 | `data_fim` | `data` | Término Previsto | `False` | `—` |
| 8 | `prazo` | `data` | Prazo | `False` | `—` |
| 9 | `status` | `select` | Situação | `False` | `planejado, em_planejamento, em_andamento, em_execucao, concluido, cancelado` |
| 10 | `responsavel` | `texto` | Responsável | `False` | `—` |
| 11 | `orcamento` | `moeda` | Orçamento Previsto (Agregado) | `False` | `—` |
| 12 | `progresso` | `numero` | Progresso (%) | `False` | `—` |
| 13 | `descricao` | `area` | Descrição da Ação | `False` | `—` |
| 14 | `justificativa_nao_execucao` | `area` | Justificativa de Não Execução | `False` | `—` |
| 15 | `ods` | `checklist` | ODS Vinculados | `False` | `—` |
| 16 | `politicas` | `checklist` | Políticas Nacionais (Anexo IV) | `False` | `—` |
| 17 | `indicadores` | `linhas` | Indicadores & Metas | `False` | `—` |
| 18 | `meta_2_ano` | `numero` | Meta Quantitativa (2º Ano) | `False` | `—` |
| 19 | `valor_atingido_2_ano` | `numero` | Valor Atingido (2º Ano) | `False` | `—` |
| 20 | `meta_5_ano` | `numero` | Meta Quantitativa (5º Ano) | `False` | `—` |
| 21 | `valor_atingido_5_ano` | `numero` | Valor Atingido (5º Ano) | `False` | `—` |
| 22 | `marco_ano_avaliacao` | `select` | Marco de Avaliação | `False` | `ano_1, ano_2_intermediario, ano_3, ano_5_final` |
| 23 | `meta_1_ano` | `numero` | Meta Quantitativa (1º Ano) | `False` | `—` |
| 24 | `valor_atingido_1_ano` | `numero` | Valor Atingido (1º Ano) | `False` | `—` |
| 25 | `meta_3_ano` | `numero` | Meta Quantitativa (3º Ano) | `False` | `—` |
| 26 | `valor_atingido_3_ano` | `numero` | Valor Atingido (3º Ano) | `False` | `—` |
| 27 | `parceiro` | `texto` | Instituição Estrangeira Parceira | `False` | `—` |
| 28 | `ies_participantes` | `checklist` | IES Participantes na Ação | `False` | `—` |
| 29 | `justificativa` | `area` | Justificativa Estratégica | `False` | `—` |
| 30 | `objetivos` | `area` | Objetivos e Metas Estratégicas | `False` | `—` |
| 31 | `acoes_inclusao` | `area` | Ações Afirmativas, Redução de Assimetrias e Inclusão | `False` | `—` |
| 32 | `estrategias_comunicacao_externa` | `area` | Estratégias de Comunicação Externa | `False` | `—` |
| 33 | `mecanismos_transferencia_conhecimento` | `area` | Mecanismos de Transferência de Conhecimento | `False` | `—` |
| 34 | `arquivo_id` | `arquivo` | Evidência / Documento Comprobatório (PDF) | `False` | `—` |

### 5.1.3 `acolhimento_iah` — *Acolhimento e Integração de Estrangeiros (IaH)* (1 variante(s), 12 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `instituicao_id` | `select` | IES da Rede | `True` | `—` |
| 2 | `tema_id` | `select` | Tema Estratégico (Opcional) | `False` | `—` |
| 3 | `tipo` | `select` | Eixo de Acolhimento | `True` | `ALJ, AUX, PSI, PLE, VAM` |
| 4 | `titulo` | `texto` | Título da Ação / Programa | `True` | `—` |
| 5 | `publico_alvo` | `select` | Público-Alvo | `False` | `discentes_estrangeiros, docentes_pesquisadores_visitantes, ambos` |
| 6 | `qtd_atendidos` | `numero` | Quantidade de Atendidos | `True` | `—` |
| 7 | `qtd_atendidos_internacional` | `numero` | Qtd. Atendidos Internacionais | `False` | `—` |
| 8 | `ano` | `numero` | Ano de Referência | `False` | `—` |
| 9 | `data_inicio` | `data` | Data de Início | `True` | `—` |
| 10 | `data_fim` | `data` | Data de Fim | `False` | `—` |
| 11 | `descricao` | `area` | Descrição | `False` | `—` |
| 12 | `arquivo_id` | `arquivo` | Comprovante / Guia / Relatório (PDF) | `False` | `—` |

### 5.1.4 `faps` — *adesão de FAP* (1 variante(s), 16 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `fap` | `text` | Fap | `False` | `—` |
| 2 | `ies_beneficiaria` | `select` | IES Beneficiária | `True` | `—` |
| 3 | `itens_fomentados` | `checklist` | Itens fomentados (Item 15.1) | `False` | `ENUM `ItemFomentoFapEnum`` |
| 4 | `valor_estimado` | `moeda` | Valor estimado | `False` | `—` |
| 5 | `valor_repassado` | `moeda` | Valor repassado | `False` | `—` |
| 6 | `valor_executado` | `moeda` | Valor executado | `False` | `—` |
| 7 | `exercicio` | `numero` | Exercicio | `True` | `—` |
| 8 | `status` | `select` | Status | `False` | `negociacao, vigente, encerrado` |
| 9 | `tema_id` | `select` | Tema Estratégico (Opcional) | `False` | `—` |
| 10 | `numero_act` | `texto` | Número do Acordo de Cooperação Técnica (ACT) | `False` | `—` |
| 11 | `data_assinatura_act` | `data` | Data de Assinatura do ACT | `False` | `—` |
| 12 | `vigencia_act_inicio` | `data` | Início da Vigência do ACT | `False` | `—` |
| 13 | `vigencia_act_fim` | `data` | Fim da Vigência do ACT | `False` | `—` |
| 14 | `arquivo_act_id` | `arquivo` | Termo do ACT Assinado (PDF) | `False` | `—` |
| 15 | `arquivo_plano_trabalho_id` | `arquivo` | Plano de Trabalho da FAP (PDF) | `False` | `—` |
| 16 | `arquivo_id` | `arquivo` | Carta de Anuência / Termo FAP (PDF) | `False` | `—` |

### 5.1.5 `propriedade_intelectual` — *ativo de PI* (1 variante(s), 23 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `tipo` | `select` | Tipo | `False` | `patente_invencao, modelo_utilidade, desenho_industrial, programa_computador, cultivar, topografia, marca` |
| 2 | `titulo` | `text` | Titulo | `False` | `—` |
| 3 | `numero_deposito` | `texto` | Numero deposito | `False` | `—` |
| 4 | `data_deposito` | `data` | Data deposito | `False` | `—` |
| 5 | `orgao` | `text` | Orgao | `False` | `—` |
| 6 | `pais` | `text` | Pais | `False` | `—` |
| 7 | `projeto_id` | `text` | Projeto id | `False` | `—` |
| 8 | `status` | `select` | Status | `False` | `depositado, concedido, licenciado, comercializado` |
| 9 | `vantagens_auferidas` | `area` | Vantagens auferidas | `False` | `—` |
| 10 | `data_comunicacao_capes` | `data` | Data comunicacao capes | `False` | `—` |
| 11 | `ies` | `text` | Ies | `False` | `—` |
| 12 | `tema_id` | `select` | Tema Estratégico | `False` | `—` |
| 13 | `ano` | `numero` | Ano de Referência | `False` | `—` |
| 14 | `valor_custo_deposito` | `numero` | Custo de Depósito (R$) | `False` | `—` |
| 15 | `valor_custo_manutencao` | `numero` | Custo de Manutenção (R$) | `False` | `—` |
| 16 | `fonte_custeio` | `texto` | Fonte de Custeio | `False` | `—` |
| 17 | `percentual_participacao_criadores` | `numero` | Participação dos Criadores (%) | `False` | `—` |
| 18 | `norma_interna_referencia` | `texto` | Norma Interna de Referência | `False` | `—` |
| 19 | `valor_ganho_economico` | `numero` | Ganho Econômico (R$) | `False` | `—` |
| 20 | `registrado_lattes` | `booleano` | Registrado no Lattes? | `False` | `—` |
| 21 | `data_comunicacao_licenciamento` | `data` | Data de Comunicação do Licenciamento | `False` | `—` |
| 22 | `possui_credito_capes` | `booleano` | Possui Crédito / Apoio CAPES? | `False` | `—` |
| 23 | `arquivo_id` | `arquivo` | Comprovante de Depósito / Registro (PDF) | `False` | `—` |

### 5.1.6 `beneficiarios` — *beneficiário* (1 variante(s), 37 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `nome` | `text` | Nome | `False` | `—` |
| 2 | `vinculo` | `select` | Vinculo | `False` | `docente, discente, tecnico, externo` |
| 3 | `ies` | `text` | Ies | `False` | `—` |
| 4 | `ppg` | `text` | Ppg | `False` | `—` |
| 5 | `genero` | `select` | Genero | `False` | `masculino, feminino, outro, nao_informado` |
| 6 | `pcd` | `select` | Pcd | `False` | `nao_declarado, nao_possui, fisica, visual, auditiva, intelectual, multipla` |
| 7 | `faixa_socioeconomica` | `select` | Faixa socioeconomica | `False` | `A, B, C, D-E` |
| 8 | `ordem` | `numero` | Ordem | `False` | `—` |
| 9 | `aposentado` | `booleano` | Aposentado | `False` | `—` |
| 10 | `cpf` | `texto` | Cpf | `False` | `—` |
| 11 | `data_nascimento` | `data` | Data nascimento | `False` | `—` |
| 12 | `email` | `texto` | Email | `False` | `—` |
| 13 | `endereco_brasil` | `text` | Endereco brasil | `False` | `—` |
| 14 | `instituicao_exterior` | `texto` | Instituicao exterior | `False` | `—` |
| 15 | `nacionalidade` | `texto` | Nacionalidade | `False` | `—` |
| 16 | `orcid_id` | `text` | Orcid id | `False` | `—` |
| 17 | `pais_residencia` | `texto` | Pais residencia | `False` | `—` |
| 18 | `passaporte` | `texto` | Passaporte | `False` | `—` |
| 19 | `raca_cor` | `select` | Raca cor | `False` | `branca, preta, parda, amarela, indigena, nao_declarado` |
| 20 | `regime_vinculo` | `select` | Regime vinculo | `False` | `efetivo_permanente, substituto, visitante, voluntario, temporario, aposentado` |
| 21 | `lattes_id` | `text` | Lattes id | `False` | `—` |
| 22 | `codigo_sucupira_ppg` | `text` | Codigo sucupira ppg | `False` | `—` |
| 23 | `data_titulacao_doutorado` | `data` | Data de Titulação do Doutorado | `False` | `—` |
| 24 | `endereco_profissional` | `texto` | Endereço Profissional | `False` | `—` |
| 25 | `telefone` | `texto` | Telefone de Contato | `False` | `—` |
| 26 | `procurador_nome` | `texto` | Nome do Procurador (se aplicável) | `False` | `—` |
| 27 | `procurador_documento` | `texto` | CPF / Documento do Procurador | `False` | `—` |
| 28 | `procuracao_arquivo_id` | `arquivo` | Procuração (PDF) | `False` | `—` |
| 29 | `cadastro_completo` | `booleano` | Cadastro completo | `False` | `—` |
| 30 | `origem` | `text` | Origem | `False` | `—` |
| 31 | `criado_por_pedido` | `text` | Criado por pedido | `False` | `—` |
| 32 | `base_legal_tratamento` | `select` | Base Legal de Tratamento (LGPD Art. 7º) | `False` | `execucao_politica_publica, cumprimento_obrigacao_legal, consentimento, execucao_contrato` |
| 33 | `finalidade_tratamento` | `area` | Finalidade do Tratamento (LGPD) | `False` | `—` |
| 34 | `data_consentimento` | `data` | Data do Consentimento (LGPD) | `False` | `—` |
| 35 | `tema_id` | `select` | Tema Estratégico | `False` | `—` |
| 36 | `ano` | `numero` | Ano de Referência | `False` | `—` |
| 37 | `arquivo_id` | `arquivo` | Termo / Comprovante (PDF) | `False` | `—` |

### 5.1.7 `bolsas` — *Bolsa de Mobilidade* (1 variante(s), 48 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `instituicao_id` | `select` | IES de Vínculo | `True` | `—` |
| 2 | `tema_id` | `select` | Tema Estratégico | `True` | `—` |
| 3 | `projeto_id` | `texto` | Projeto (opcional) | `False` | `—` |
| 4 | `beneficiario_nome` | `texto` | Nome do Beneficiário | `True` | `—` |
| 5 | `beneficiario_id` | `texto` | ID / CPF do Beneficiário | `False` | `—` |
| 6 | `tipo_fluxo` | `select` | Sentido do Fluxo | `True` | `OUT, IN` |
| 7 | `categoria_beneficiario` | `select` | Categoria do Beneficiário | `True` | `ENUM `CategoriaBeneficiarioEnum`` |
| 8 | `modalidade` | `select` | Modalidade da Bolsa | `True` | `ENUM `ModalidadeBolsaEnum`` |
| 9 | `formato` | `select` | Formato da Mobilidade | `False` | `ENUM `FormatoMobilidadeEnum`` |
| 10 | `edital_interno_id` | `texto` | Edital Interno Vinculado (UUID) | `False` | `—` |
| 11 | `com_acordo` | `booleano` | Vinculada a Acordo Formal? | `True` | `—` |
| 12 | `acordo_id` | `texto` | Acordo de Cooperação Vinculado | `False` | `—` |
| 13 | `pais_origem` | `texto` | País de Origem | `False` | `—` |
| 14 | `pais_destino` | `texto` | País de Destino | `False` | `—` |
| 15 | `continente` | `select` | Continente | `True` | `ENUM `RegiaoGeograficaEnum`` |
| 16 | `is_brics` | `booleano` | País BRICS? | `False` | `—` |
| 17 | `fonte_recurso` | `select` | Fonte de Recurso | `True` | `ENUM `FonteRecursoEnum`` |
| 18 | `ano` | `numero` | Ano de Referência | `True` | `—` |
| 19 | `data_inicio` | `data` | Data de Início | `False` | `—` |
| 20 | `data_fim` | `data` | Data de Fim | `False` | `—` |
| 21 | `duracao_meses` | `numero` | Duração (meses) | `False` | `—` |
| 22 | `duracao_dias` | `numero` | Duração (dias — Capacitação Curta) | `False` | `—` |
| 23 | `qtd_periodos_fracionamento` | `numero` | Qtd. Períodos de Fracionamento (1 a 3) | `False` | `—` |
| 24 | `periodos` | `lista` | Períodos do PVB Fracionado | `False` | `—` |
| 25 | `qtd_dependentes` | `numero` | Quantidade de Dependentes (Portaria 1/2020 Art. 5º) | `False` | `—` |
| 26 | `duracao_acumulada_meses` | `numero` | Duração Acumulada (meses — máx. 36) | `False` | `—` |
| 27 | `valor_mensalidade` | `moeda` | Valor da Mensalidade (Anexos VI/VII) | `False` | `—` |
| 28 | `valor_auxilio_deslocamento` | `moeda` | Auxílio Deslocamento (Anexos VI/VII) | `False` | `—` |
| 29 | `valor_auxilio_instalacao` | `moeda` | Auxílio Instalação (Anexos VI/VII) | `False` | `—` |
| 30 | `valor_seguro_saude` | `moeda` | Seguro-Saúde (Anexos VI/VII) | `False` | `—` |
| 31 | `is_cidade_alto_custo` | `booleano` | Cidade de Alto Custo? | `False` | `—` |
| 32 | `valor_adicional_localidade` | `moeda` | Adicional de Localidade (Anexos VI/VII) | `False` | `—` |
| 33 | `moeda` | `texto` | Moeda da Concessão | `False` | `—` |
| 34 | `taxa_conversao` | `numero` | Taxa de Conversão (para BRL) | `False` | `—` |
| 35 | `valor_total_concessao` | `moeda` | Valor Total da Concessão (R$) | `False` | `—` |
| 36 | `data_retorno_previsto` | `data` | Data Prevista de Retorno (Término + 60 dias) | `False` | `—` |
| 37 | `situacao_retorno` | `select` | Situação do Retorno ao Brasil | `False` | `no_prazo, vencido, regularizado` |
| 38 | `data_retorno_brasil` | `data` | Data de Retorno ao Brasil | `False` | `—` |
| 39 | `intersticio_inicio` | `data` | Início do Interstício | `False` | `—` |
| 40 | `intersticio_fim` | `data` | Fim do Interstício | `False` | `—` |
| 41 | `status` | `select` | Status | `False` | `ENUM `StatusBolsaEnum`` |
| 42 | `data_suspensao` | `data` | Data da Suspensão (Licença Parental) | `False` | `—` |
| 43 | `data_retomada` | `data` | Data Prevista de Retomada | `False` | `—` |
| 44 | `motivo_suspensao` | `texto` | Motivo da Suspensão (Lei 15.124/2025) | `False` | `—` |
| 45 | `declaracao_ausencia_parentesco` | `booleano` | Declaração de Ausência de Parentesco (Decreto 7.203/2010) | `True` | `—` |
| 46 | `declaracao_nao_acumulacao` | `booleano` | Declaração de Não Acumulação de Bolsa | `True` | `—` |
| 47 | `origem_registro` | `select` | Origem do Registro | `False` | `MANUAL_EXTERNO, SISTEMA_PEDIDOS` |
| 48 | `arquivo_id` | `arquivo` | Documento Comprobatório (PDF) | `False` | `—` |

### 5.1.8 `editais_internos` — *Chamada Interna de Mobilidade* (1 variante(s), 18 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `numero` | `text` | Número do Edital | `True` | `—` |
| 2 | `titulo` | `text` | Título da Chamada | `True` | `—` |
| 3 | `ies_emissora` | `select` | IES Emissora | `True` | `—` |
| 4 | `tipo_fluxo` | `select` | Sentido do Fluxo | `True` | `OUT, IN` |
| 5 | `publico_alvo` | `checklist` | Modalidades contempladas (CAPES-Global) | `True` | `Doutorado Sanduíche, Professor Visitante Júnior, Professor Visitante Sênior, Capacitação de Curta Duração, Professor Visitante no Brasil, Jovem Talento com Experiência no Exterior, Pós-Doutorado com Experiência no Exterior, Doutorado Sanduíche no Brasil` |
| 6 | `vagas` | `numero` | Cotas / Vagas | `True` | `—` |
| 7 | `data_publicacao` | `data` | Publicação | `False` | `—` |
| 8 | `data_resultado` | `data` | Resultado | `False` | `—` |
| 9 | `link` | `url` | Link do Edital | `False` | `—` |
| 10 | `criterios_merito` | `area` | Critérios de Mérito | `True` | `—` |
| 11 | `criterios_inelegibilidade` | `area` | Critérios de Inelegibilidade | `True` | `—` |
| 12 | `prazo_recurso_dias` | `numero` | Prazo para Recurso (dias) | `False` | `—` |
| 13 | `data_limite_recurso` | `data` | Data Limite para Recurso | `False` | `—` |
| 14 | `qtd_recursos_interpostos` | `numero` | Qtd. de Recursos Interpostos | `False` | `—` |
| 15 | `data_resposta_recursos` | `data` | Data de Resposta aos Recursos | `False` | `—` |
| 16 | `arquivo_decisao_recursos_id` | `arquivo` | Decisão dos Recursos (PDF) | `False` | `—` |
| 17 | `meios_divulgacao` | `lista` | Meios de Divulgação | `False` | `—` |
| 18 | `declaracao_lei_15124` | `booleano` | Declaração de Conformidade — Lei nº 15.124/2025 (Vedação à Discriminação Parental) | `True` | `—` |

### 5.1.9 `compartilhamento_infraestrutura` — *compartilhamento de infraestrutura entre IES* (1 variante(s), 8 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `ies_cedente_id` | `select` | IES Cedente | `True` | `—` |
| 2 | `ies_beneficiaria_id` | `select` | IES Beneficiária | `True` | `—` |
| 3 | `tema_id` | `select` | Tema Estratégico | `False` | `—` |
| 4 | `tipo_infraestrutura` | `select` | Tipo de Infraestrutura | `True` | `laboratorio_pesquisa, escritorio_ri, centro_idiomas, plataforma_coil, repositorio_dados, acolhimento_estrangeiros` |
| 5 | `qtd_beneficiarios` | `numero` | Qtd. Beneficiários | `False` | `—` |
| 6 | `ano` | `numero` | Ano de Referência | `False` | `—` |
| 7 | `descricao_uso` | `area` | Descrição do Uso Compartilhado | `False` | `—` |
| 8 | `evidencia_arquivo_id` | `arquivo` | Documento / Evidência (PDF) | `False` | `—` |

### 5.1.10 `contrapartidas` — *contrapartida institucional* (1 variante(s), 10 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `ies` | `select` | IES participante | `True` | `—` |
| 2 | `codigo_contrapartida` | `select` | Compromisso | `True` | `ENUM `CodigoContrapartidaEnum`` |
| 3 | `descricao` | `area` | Descrição | `True` | `—` |
| 4 | `exercicio` | `numero` | Exercício | `True` | `—` |
| 5 | `valor_estimado` | `moeda` | Valor estimado | `False` | `—` |
| 6 | `status` | `select` | Status | `True` | `ofertada, em_execucao, cumprida, nao_cumprida` |
| 7 | `tema_id` | `select` | Tema estratégico | `False` | `—` |
| 8 | `responsavel` | `text` | Responsável | `False` | `—` |
| 9 | `comprovacao` | `text` | Comprovação | `False` | `—` |
| 10 | `arquivo_id` | `arquivo` | Comprovante (PDF) | `False` | `—` |

### 5.1.11 `bolsas_cotas` — *cota de bolsa* (1 variante(s), 14 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `ano` | `numero` | Ano | `False` | `—` |
| 2 | `modalidade` | `text` | Modalidade | `False` | `—` |
| 3 | `destino` | `select` | Destino | `False` | `exterior, brasil` |
| 4 | `duracao_meses` | `numero` | Duracao meses | `False` | `—` |
| 5 | `quantidade` | `numero` | Quantidade | `False` | `—` |
| 6 | `valor_unitario` | `moeda` | Valor unitario | `False` | `—` |
| 7 | `valor_total` | `moeda` | Valor total | `False` | `—` |
| 8 | `valor_original_aprovado` | `moeda` | Valor original aprovado | `False` | `—` |
| 9 | `alocacao_instancia` | `select` | Alocacao instancia | `False` | `comite_gestor, tema, projeto` |
| 10 | `alocacao_tema` | `text` | Alocacao tema | `False` | `—` |
| 11 | `alocacao_projeto_id` | `text` | Alocacao projeto id | `False` | `—` |
| 12 | `ies` | `text` | Ies | `False` | `—` |
| 13 | `tema` | `text` | Tema | `False` | `—` |
| 14 | `projeto_id` | `text` | Projeto id | `False` | `—` |

### 5.1.12 `cotutelas_dupla_titulacao` — *cotutela e dupla titulação* (1 variante(s), 9 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `ppg_id` | `select` | Programa de Pós-Graduação (PPG) | `True` | `—` |
| 2 | `tipo_titulacao` | `select` | Tipo de Titulação | `False` | `ENUM `TipoTitulacaoEnum`` |
| 3 | `ies_estrangeira` | `texto` | IES Estrangeira Parceira | `False` | `—` |
| 4 | `qtd_alunos_beneficiados` | `numero` | Qtd. Alunos Beneficiados | `False` | `—` |
| 5 | `ano_referencia` | `numero` | Ano de Referência | `False` | `—` |
| 6 | `instituicao_id` | `select` | IES da Rede | `False` | `—` |
| 7 | `descricao` | `area` | Descrição | `False` | `—` |
| 8 | `tema_id` | `select` | Tema Estratégico | `False` | `—` |
| 9 | `arquivo_id` | `arquivo` | Documento Comprobatório (PDF) | `False` | `—` |

### 5.1.13 `despesas` — *despesa* (1 variante(s), 17 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `repasse_id` | `select` | Repasse / Termo Vinculado | `True` | `—` |
| 2 | `data_despesa` | `data` | Data despesa | `False` | `—` |
| 3 | `declaracao_ausencia_parentesco` | `booleano` | Declaracao ausencia parentesco | `True` | `—` |
| 4 | `meio_pagamento_auxpe` | `select` | Meio de Pagamento (Cartão BB / AUXPE) | `True` | `CARTAO_CREDITO, SAQUE_TAA_BB, BOLETO_GRU_TAA, BOLETO_GRU_CAIXA, TED_TAA_BB` |
| 5 | `numero_comprovante` | `text` | Numero comprovante | `True` | `—` |
| 6 | `favorecido_nome` | `texto` | Nome / Razão Social do Favorecido | `True` | `—` |
| 7 | `favorecido_tipo_documento` | `select` | Tipo de Documento do Favorecido | `True` | `CPF, CNPJ` |
| 8 | `favorecido_documento` | `texto` | CPF / CNPJ do Favorecido | `True` | `—` |
| 9 | `tipo_despesa` | `select` | Tipo despesa | `True` | `custeio, devolucao` |
| 10 | `rubrica` | `select` | Rubrica | `False` | `missoes_trabalho, manutencao_projetos, acoes_institucionais` |
| 11 | `subrubrica_codigo` | `select` | Subrubrica Oficial (Manual AUXPE) | `True` | `PJ_LOCACAO_MAQUINAS, PJ_TRADUCAO_REVISAO, PJ_APOIO_TECNICO, PJ_COMUNICACAO_DIVULGACAO, PJ_INTERPRETACAO_SIMULTANEA, PF_TRADUCAO_REVISAO, PF_TECNICO_PONTUAL, MC_GRAFICOS_TECNICOS, EV_PJ_PASSAGENS_PALESTRANTE, EV_PJ_HOSPEDAGEM_PALESTRANTE, EV_PJ_ANAIS, EV_PJ_MATERIAL_DIVULGACAO, EV_PJ_ESTRUTURA, EV_PJ_EQUIPAMENTOS, EV_PJ_TI, EV_PJ_REGISTRO, EV_PJ_TRADUCAO_LIBRAS, EV_PJ_ADMIN_LOGISTICA, EV_PJ_COFFEE_BREAK, EV_PJ_BRINQUEDOTECA, EV_PF_TRADUCAO_LIBRAS, EV_PF_ADMIN_LOGISTICA, MIS_PASSAGENS, MIS_DIARIAS_INTERNACIONAIS, MIS_DIARIAS_NACIONAIS_ESTRANGEIRO, MIS_SEGURO_SAUDE` |
| 12 | `justificativa_necessidade` | `area` | Justificativa da Necessidade | `False` | `—` |
| 13 | `projeto_id` | `text` | Projeto id | `False` | `—` |
| 14 | `valor` | `moeda` | Valor (R$) | `True` | `—` |
| 15 | `exercicio` | `numero` | Exercício (Ano) | `False` | `—` |
| 16 | `vedacoes_verificadas` | `checklist` | Checklist das Vedações (Manual AUXPE 3.2.4 / Edital 13.5) | `True` | `MAN_I, MAN_II, MAN_III, MAN_IV, MAN_V, MAN_VI, MAN_VII, MAN_VIII, MAN_IX, MAN_X, MAN_XI, MAN_XII, MAN_XIII, MAN_XIV, MAN_XV, MAN_XVI, MAN_XVII, MAN_XVIII, MAN_XIX, NEPOTISMO, REMARCACAO_BAGAGEM, TAXA_GERENCIAMENTO` |
| 17 | `arquivo_id` | `arquivo` | Nota Fiscal / Comprovante (PDF) | `False` | `—` |

### 5.1.14 `documentos` — *documento* (1 variante(s), 10 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `escopo` | `select` | Escopo | `False` | `ies, bolsa, projeto, rede` |
| 2 | `vinculo_id` | `text` | Vinculo id | `False` | `—` |
| 3 | `tipo` | `select` | Tipo | `False` | `oficio_autoridade_maxima, plano_estrategico_internacionalizacao, formulario_ingles, carta_apoio_fap, comprovante_chegada, apolice_seguro, comprovante_matricula, comprovante_retorno, relatorio_final, certidao_movimentos_migratorios, diploma, parecer_orientador, outro` |
| 4 | `etapa` | `select` | Etapa | `False` | `inscricao, implementacao, chegada, retorno, intersticio, renovacao` |
| 5 | `obrigatorio_para` | `select` | Obrigatorio para | `False` | `coordenadora, associada, todas` |
| 6 | `prazo` | `data` | Prazo | `False` | `—` |
| 7 | `data_envio` | `data` | Data envio | `False` | `—` |
| 8 | `status` | `select` | Status | `False` | `pendente, enviado, aceito, recusado` |
| 9 | `arquivo` | `arquivo` | Arquivo | `False` | `—` |
| 10 | `ies` | `text` | Ies | `False` | `—` |

### 5.1.15 `presencas_internacionais` — *Estrangeiro Presente na IES* (1 variante(s), 13 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `instituicao_id` | `select` | IES da Rede | `True` | `—` |
| 2 | `ppg_id` | `select` | Programa de Pós-Graduação (PPG) | `False` | `—` |
| 3 | `identificador` | `texto` | Identificador na IES | `False` | `—` |
| 4 | `nome` | `texto` | Nome completo | `True` | `—` |
| 5 | `categoria` | `select` | Categoria | `True` | `docente, pesquisador, pos_graduando, tecnico` |
| 6 | `pais_origem` | `select` | País de origem | `True` | `—` |
| 7 | `tipo_vinculo` | `select` | Tipo de vínculo | `True` | `contratado, pos_doc, matriculado, cooperacao_sem_bolsa, visitante_convidado, mobilidade_formal, outro` |
| 8 | `is_mobilidade_formal` | `booleano` | É mobilidade formal (Dimensão 5)? | `False` | `—` |
| 9 | `data_inicio` | `data` | Data de início | `True` | `—` |
| 10 | `data_fim` | `data` | Data de término | `False` | `—` |
| 11 | `observacao` | `area` | Observação | `False` | `—` |
| 12 | `tema_id` | `select` | Tema Estratégico | `False` | `—` |
| 13 | `arquivo_id` | `arquivo` | Comprovante / Termo (PDF) | `False` | `—` |

### 5.1.16 `diagnostico` — *IES no diagnóstico* (1 variante(s), 16 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `nome_completo` | `texto` | Nome Completo da IES | `False` | `—` |
| 2 | `cnpj` | `texto` | CNPJ | `False` | `—` |
| 3 | `natureza_juridica` | `select` | Natureza Jurídica (Edital 1.2) | `False` | `PUBLICA_FEDERAL, PUBLICA_ESTADUAL, PUBLICA_MUNICIPAL, PRIVADA_SEM_FINS_LUCRATIVOS, IP_PUBLICA, IP_PRIVADA_SEM_FINS_LUCRATIVOS` |
| 4 | `uf_sede` | `select` | UF da Sede | `False` | `AC, AL, AP, AM, BA, CE, DF, ES, GO, MA, MT, MS, MG, PA, PB, PR, PE, PI, RJ, RN, RS, RO, RR, SC, SP, SE, TO` |
| 5 | `municipio_sede` | `texto` | Município da Sede | `False` | `—` |
| 6 | `regiao` | `select` | Região Geográfica (Brasil) | `False` | `ENUM `RegiaoBrasilEnum`` |
| 7 | `endereco_sede` | `texto` | Endereço da Sede | `False` | `—` |
| 8 | `dirigente_maximo` | `texto` | Dirigente Máximo | `False` | `—` |
| 9 | `papel` | `select` | Papel | `False` | `coordenadora, associada` |
| 10 | `status` | `select` | Status | `False` | `rascunho, enviado, validado` |
| 11 | `data_envio` | `text` | Data envio | `False` | `—` |
| 12 | `outras_iniciativas` | `text` | Outras iniciativas | `False` | `—` |
| 13 | `periodos_apurados` | `lista` | Periodos apurados | `False` | `—` |
| 14 | `ppgs[].outros_programas_institucionais` | `lista` | Ppgs[].outros programas institucionais | `False` | `—` |
| 15 | `ppgs[].programas_institucionais` | `lista` | Ppgs[].programas institucionais | `False` | `—` |
| 16 | `ppgs_temas` | `lista` | Ppgs temas | `False` | `—` |

### 5.1.17 `dimensoes` — *Indicador de Dimensão (Anexo III)* (1 variante(s), 22 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `dim` | `select` | Dimensão CAPES (1 a 7) | `True` | `1, 2, 3, 4, 5, 6, 7` |
| 2 | `nome` | `texto` | Nome do Indicador | `True` | `—` |
| 3 | `tipo` | `select` | Tipo do Indicador | `True` | `quantitativo, qualitativo, binario` |
| 4 | `valor` | `numero` | Valor Apurado Atual | `False` | `—` |
| 5 | `meta` | `numero` | Meta Numérica | `False` | `—` |
| 6 | `unidade` | `texto` | Unidade de Medida | `False` | `—` |
| 7 | `label` | `texto` | Rótulo Curto | `False` | `—` |
| 8 | `situacao_atual_qualitativa` | `area` | Situação Atual (Qualitativa) | `False` | `—` |
| 9 | `meta_intermediaria_texto` | `area` | Meta Intermediária (Ano 2) | `False` | `—` |
| 10 | `meta_final_texto` | `area` | Meta Final (Ano 5) | `False` | `—` |
| 11 | `ies` | `select` | IES (opcional — vazio para rede) | `False` | `—` |
| 12 | `ppg` | `texto` | Código do PPG (quando aplicável) | `False` | `—` |
| 13 | `tema_id` | `select` | Tema Estratégico | `False` | `—` |
| 14 | `plano_acao_id` | `texto` | Plano de Ação (UUID) | `False` | `—` |
| 15 | `periodo_referencia` | `texto` | Período de Referência | `False` | `—` |
| 16 | `marco_ano_avaliacao` | `select` | Marco de Avaliação CAPES | `False` | `ano_1, ano_2_intermediario, ano_3, ano_5_final` |
| 17 | `fase_projeto` | `select` | Fase do Projeto | `False` | `ENUM `FaseProjetoEnum`` |
| 18 | `data_inicio` | `data` | Data de Início | `False` | `—` |
| 19 | `proxima` | `data` | Próxima Data de Apuração | `False` | `—` |
| 20 | `fonte_auto` | `texto` | Coletor Automático de Origem | `False` | `—` |
| 21 | `observacao` | `area` | Observações | `False` | `—` |
| 22 | `arquivo_id` | `arquivo` | Comprovação Documental (PDF) | `False` | `—` |

### 5.1.18 `governanca_ies` — *Infraestrutura Institucional da IES* (1 variante(s), 14 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `ies` | `select` | IES da rede | `True` | `—` |
| 2 | `ano` | `numero` | Ano de referência | `True` | `—` |
| 3 | `unidade_ri` | `select` | Unidade de RI no organograma da IES | `True` | `sim, nao` |
| 4 | `centro_linguistico` | `select` | Centro de capacitação linguística | `True` | `sim, nao` |
| 5 | `sem_recursos` | `checkbox` | A instituição não possui recursos e infraestrutura disponíveis para internacionalização | `False` | `—` |
| 6 | `recursos` | `checklist` | Recursos e infraestrutura disponíveis | `False` | `—` |
| 7 | `unidade_ri_arquivo_id` | `arquivo` | PDF do organograma ou ato de criação da unidade | `False` | `—` |
| 8 | `centro_linguistico_arquivo_id` | `arquivo` | PDF do ato de criação / termo do centro linguístico | `False` | `—` |
| 9 | `recursos_arquivo_id` | `arquivo` | PDF comprobatório dos recursos / regulamento | `False` | `—` |
| 10 | `recursos_descricao` | `area` | Descrição dos recursos e infraestrutura | `False` | `—` |
| 11 | `ppgs_nota_5` | `numero` | Quantidade de PPGs nota 5 | `False` | `—` |
| 12 | `ppgs_nota_6` | `numero` | Quantidade de PPGs nota 6 | `False` | `—` |
| 13 | `ppgs_nota_7` | `numero` | Quantidade de PPGs nota 7 | `False` | `—` |
| 14 | `observacoes` | `area` | Observações | `False` | `—` |

### 5.1.19 `diagnostico_mobilidade` — *Linha de Base de Mobilidade (2017–2024)* (1 variante(s), 14 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `instituicao_id` | `select` | Instituição (IES) | `True` | `—` |
| 2 | `continente` | `select` | Continente | `True` | `ENUM `RegiaoGeograficaEnum`` |
| 3 | `tipo_fluxo` | `select` | Sentido do Fluxo | `True` | `IN, OUT` |
| 4 | `modalidade` | `text` | Modalidade | `True` | `—` |
| 5 | `qtd_bolsas` | `numero` | Quantidade de Bolsas | `True` | `—` |
| 6 | `ano_referencia` | `numero` | Ano de Referência | `False` | `—` |
| 7 | `categoria_beneficiario` | `select` | Categoria do Beneficiário | `False` | `ENUM `CategoriaBeneficiarioEnum`` |
| 8 | `formato` | `select` | Formato da Mobilidade | `False` | `ENUM `FormatoMobilidadeEnum`` |
| 9 | `com_acordo` | `booleano` | Vinculada a Acordo Formal? | `False` | `—` |
| 10 | `agencia_fomento` | `select` | Agência de Fomento | `False` | `capes, fap, outras_agencias, recursos_proprios` |
| 11 | `mantenedora` | `texto` | Mantenedora da IES | `False` | `—` |
| 12 | `is_brics` | `booleano` | País BRICS? | `False` | `—` |
| 13 | `tema_id` | `select` | Tema Estratégico | `False` | `—` |
| 14 | `arquivo_id` | `arquivo` | Documento Comprobatório (PDF) | `False` | `—` |

### 5.1.20 `dimensoes_baseline` — *linha de base* (1 variante(s), 4 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `ies` | `text` | Ies | `False` | `—` |
| 2 | `label` | `text` | Label | `False` | `—` |
| 3 | `vals` | `lista` | Vals | `False` | `—` |
| 4 | `ordem` | `numero` | Ordem | `False` | `—` |

### 5.1.21 `orcamento` — *Linha Orçamentária* (1 variante(s), 21 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `nivel` | `select` | Nível de Alocação (Exclusivo) | `True` | `comite_gestor, tema, projeto` |
| 2 | `instituicao_id` | `select` | IES (Comitê Gestor) | `False` | `—` |
| 3 | `tema_id` | `select` | Tema Estratégico | `False` | `—` |
| 4 | `projeto_id` | `texto` | Projeto de Cooperação (ID) | `False` | `—` |
| 5 | `exercicio` | `numero` | Exercício Financeiro (Ano) | `True` | `—` |
| 6 | `rubrica` | `select` | Rubrica (Edital 13/2025) | `True` | `missoes_trabalho, manutencao_projetos, acoes_institucionais, bolsas` |
| 7 | `instrumento_repasse` | `select` | Instrumento de Repasse | `False` | `ENUM `InstrumentoRepasseEnum`` |
| 8 | `fonte` | `select` | Fonte de Recurso | `False` | `ENUM `FonteRecursoEnum`` |
| 9 | `fonte_nome` | `texto` | Nome da Fonte (se aplicável) | `False` | `—` |
| 10 | `natureza_despesa` | `select` | Natureza da Despesa | `False` | `custeio, missoes, bolsas` |
| 11 | `solicitado` | `moeda` | Solicitado (R$) | `False` | `—` |
| 12 | `aprovado` | `moeda` | Aprovado (R$) | `False` | `—` |
| 13 | `valor_empenhado` | `moeda` | Empenhado (R$) | `False` | `—` |
| 14 | `executado` | `moeda` | Executado (R$) | `False` | `—` |
| 15 | `coordenador` | `texto` | Coordenador Responsável | `False` | `—` |
| 16 | `vedacao_verificada` | `booleano` | Vedação Verificada (Edital 13/2025) | `False` | `—` |
| 17 | `permitir_remanejamento` | `booleano` | Permitir Remanejamento Orçamentário? | `False` | `—` |
| 18 | `autorizacao_previa_capes_numero` | `texto` | Nº da Autorização Prévia da CAPES | `False` | `—` |
| 19 | `autorizacao_previa_capes_data` | `data` | Data da Autorização Prévia da CAPES | `False` | `—` |
| 20 | `arquivo_autorizacao_id` | `arquivo` | Ofício de Autorização Prévia da CAPES (PDF) | `False` | `—` |
| 21 | `arquivo_id` | `arquivo` | Documento Comprobatório (PDF) | `False` | `—` |

### 5.1.22 `marcos_governanca` — *marco de governança* (1 variante(s), 7 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `tipo_marco` | `select` | Tipo de Marco Obrigatório | `True` | `ENUM `TipoMarcoEnum`` |
| 2 | `data_limite_capes` | `data` | Prazo Limite CAPES | `True` | `—` |
| 3 | `data_entrega_efetiva` | `data` | Data da Entrega Efetiva | `False` | `—` |
| 4 | `status_entrega` | `select` | Status da Entrega | `False` | `ENUM `StatusEntregaEnum`` |
| 5 | `percentual_cumprimento_metas` | `numero` | Cumprimento de Metas (%) | `False` | `—` |
| 6 | `observacoes` | `area` | Observações / Parecer | `False` | `—` |
| 7 | `arquivo_comprobatorio_id` | `arquivo` | Documento Comprobatório / Ata (PDF) | `False` | `—` |

### 5.1.23 `missoes_trabalho` — *Missão de Trabalho Internacional* (1 variante(s), 34 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `titulo` | `texto` | Título da Missão | `True` | `—` |
| 2 | `membro_nome` | `texto` | Nome do Participante | `True` | `—` |
| 3 | `categoria_membro` | `select` | Categoria do Participante | `False` | `docente, pesquisador, tecnico, gestor_comite` |
| 4 | `tipo_missao` | `select` | Tipo de Missão | `False` | `prospecao_parceria, pesquisa_campo, reuniao_rede, evento_cientifico` |
| 5 | `nivel` | `select` | Nível de Alocação (Exclusivo) | `True` | `comite_gestor, tema, projeto` |
| 6 | `instituicao_id` | `select` | IES (Comitê Gestor) | `False` | `—` |
| 7 | `tema_id` | `select` | Tema Estratégico | `False` | `—` |
| 8 | `projeto_id` | `texto` | Projeto de Cooperação (ID) | `False` | `—` |
| 9 | `tipo_fluxo` | `select` | Sentido da Missão | `True` | `OUT, IN` |
| 10 | `pais_destino` | `texto` | País de Destino | `False` | `—` |
| 11 | `pais_origem` | `texto` | País de Origem | `False` | `—` |
| 12 | `grupo_pais_portaria_132` | `select` | Grupo do País (Portaria 132/2016) | `False` | `ENUM `GrupoPaisPortaria132Enum`` |
| 13 | `duracao_dias` | `numero` | Duração (dias — 7 a 20) | `True` | `—` |
| 14 | `fonte_recurso` | `select` | Fonte de Recurso | `True` | `ENUM `FonteRecursoEnum`` |
| 15 | `valor_diaria_unitario` | `moeda` | Valor Unitário da Diária | `False` | `—` |
| 16 | `qtd_diarias` | `numero` | Quantidade de Diárias | `False` | `—` |
| 17 | `diarias_equivalentes_auxpe` | `numero` | Diárias Equivalentes AUXPE | `False` | `—` |
| 18 | `recebe_diaria_outra_fonte` | `booleano` | Recebe Diária de Outra Fonte? | `False` | `—` |
| 19 | `membro_comite_id` | `texto` | Membro do Comitê Gestor (UUID) | `False` | `—` |
| 20 | `declaracao_ausencia_parentesco` | `booleano` | Declaração de Ausência de Parentesco (Decreto 7.203/2010) | `True` | `—` |
| 21 | `ano` | `numero` | Ano de Referência | `True` | `—` |
| 22 | `data_inicio` | `data` | Data de Início | `False` | `—` |
| 23 | `data_fim` | `data` | Data de Fim | `False` | `—` |
| 24 | `auxilio_deslocamento` | `booleano` | Auxílio Deslocamento? | `False` | `—` |
| 25 | `seguro_viagem` | `booleano` | Seguro Viagem? | `False` | `—` |
| 26 | `valor_passagens` | `moeda` | Valor Passagens (R$) | `False` | `—` |
| 27 | `valor_diarias` | `moeda` | Valor Diárias (R$) | `False` | `—` |
| 28 | `valor_seguro` | `moeda` | Valor Seguro Viagem (R$) | `False` | `—` |
| 29 | `valor_total` | `moeda` | Valor Total (R$) | `False` | `—` |
| 30 | `com_acordo` | `booleano` | Vinculada a Acordo Formal? | `False` | `—` |
| 31 | `acordo_id` | `texto` | Acordo Vinculado (UUID) | `False` | `—` |
| 32 | `descricao` | `area` | Objetivos e Atividades da Missão | `False` | `—` |
| 33 | `origem_registro` | `select` | Origem do Registro | `False` | `MANUAL_EXTERNO, SISTEMA_PEDIDOS` |
| 34 | `arquivo_id` | `arquivo` | Relatório / Comprovantes da Missão (PDF) | `False` | `—` |

### 5.1.24 `setor_nao_academico` — *Parceria / Acordo Intersetorial* (1 variante(s), 13 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `instituicao_id` | `select` | IES da Rede | `True` | `—` |
| 2 | `tema_id` | `select` | Tema Estratégico | `True` | `—` |
| 3 | `nome_entidade` | `texto` | Nome da Entidade | `True` | `—` |
| 4 | `tipo_entidade` | `select` | Classificação da Entidade | `True` | `ENUM `TipoEntidadeNaoAcademicaEnum`` |
| 5 | `eixos_atuacao` | `checklist` | Eixos de Atuação (9 Focos da D7) | `True` | `ENUM `EixoAtuacaoD7Enum`` |
| 6 | `is_internacional` | `booleano` | Parceria Internacional? | `False` | `—` |
| 7 | `instrumento_formalizacao` | `texto` | Instrumento de Formalização | `False` | `—` |
| 8 | `status` | `select` | Status da Parceria | `False` | `em_prospeccao, ativa, encerrada` |
| 9 | `pais` | `select` | País da Entidade | `False` | `—` |
| 10 | `data_inicio` | `data` | Data de Início | `False` | `—` |
| 11 | `data_fim` | `data` | Data de Fim | `False` | `—` |
| 12 | `justificativa` | `area` | Justificativa / Objeto | `True` | `—` |
| 13 | `arquivo_id` | `arquivo` | Instrumento / Comprovante (PDF) | `False` | `—` |

### 5.1.25 `plano_governanca_rede` — *Plano de Governança da Rede* (1 variante(s), 8 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `organograma_deliberativo` | `area` | Organograma Deliberativo e Atribuições | `True` | `—` |
| 2 | `politica_distribuicao_recursos` | `area` | Política de Distribuição Equitativa de Recursos | `True` | `—` |
| 3 | `diretrizes_inclusao_assimetrias` | `area` | Diretrizes de Inclusão e Redução de Assimetrias | `True` | `—` |
| 4 | `plano_comunicacao_difusao` | `area` | Plano de Comunicação e Difusão Científica | `True` | `—` |
| 5 | `gestao_riscos_mitigacao` | `area` | Gestão de Riscos, Controle e Mitigação | `True` | `—` |
| 6 | `contrapartidas_institucionais` | `area` | Contrapartidas Institucionais da Rede | `True` | `—` |
| 7 | `ano_vigencia` | `numero` | Ano de Vigência | `True` | `—` |
| 8 | `arquivo_id` | `arquivo` | Plano de Governança Assinado (PDF) | `True` | `—` |

### 5.1.26 `plano_acao_pei` — *Plano Estratégico de Internacionalização (PEI / PDI)* (1 variante(s), 10 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `ies` | `select` | IES da rede | `True` | `—` |
| 2 | `status` | `select` | Status de aprovação | `True` | `Publicado e integrado ao PDI, Publicado (aguardando integração ao PDI), Em elaboração, Não possui` |
| 3 | `ato_normativo` | `texto` | Ato normativo / Resolução de aprovação | `False` | `—` |
| 4 | `data_envio` | `data` | Data de aprovação / publicação | `False` | `—` |
| 5 | `ano_inicio` | `select` | Ano de início da vigência | `False` | `2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030` |
| 6 | `ano_fim` | `select` | Ano de término da vigência | `False` | `2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035` |
| 7 | `arquivo_id` | `arquivo` | Arquivo do PEI / PDI (PDF) | `False` | `—` |
| 8 | `link_publico` | `url` | Link público / Repositório institucional | `False` | `—` |
| 9 | `eixos` | `checklist` | Eixos contemplados no plano | `False` | `—` |
| 10 | `metas_resumo` | `area` | Principais metas e indicadores de internacionalização | `False` | `—` |

### 5.1.27 `tema_ppg` — *PPG Vinculado ao Tema (tema_ppg)* (1 variante(s), 20 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `tema_nome` | `texto` | Tema Estratégico | `True` | `—` |
| 2 | `ies` | `select` | IES do PPG | `True` | `—` |
| 3 | `codigo_ppg` | `texto` | Código CAPES do PPG | `True` | `—` |
| 4 | `nome_ppg` | `texto` | Nome Oficial do PPG | `True` | `—` |
| 5 | `nota` | `select` | Nota CAPES | `True` | `A, 3, 4, 5, 6, 7` |
| 6 | `is_ies_coordenadora` | `booleano` | PPG da IES Coordenadora? | `False` | `—` |
| 7 | `area_avaliacao` | `texto` | Área de Avaliação CAPES | `False` | `—` |
| 8 | `modalidade` | `select` | Modalidade do PPG | `False` | `MESTRADO, DOUTORADO, AMBOS` |
| 9 | `situacao_ppg` | `select` | Situação do PPG na CAPES | `False` | `ENUM `SituacaoPpgEnum`` |
| 10 | `natureza_ppg` | `select` | Natureza do PPG | `False` | `ENUM `NaturezaPpgEnum`` |
| 11 | `is_ppg_em_rede` | `booleano` | PPG em Rede? | `False` | `—` |
| 12 | `ies_representante_sucupira` | `texto` | IES Representante na Sucupira | `False` | `—` |
| 13 | `quadrienio_referencia` | `texto` | Quadriênio de Referência | `False` | `—` |
| 14 | `elegivel_fomento` | `booleano` | Elegível ao Fomento CAPES? | `False` | `—` |
| 15 | `declaracao_sem_sombreamento` | `booleano` | Declaração de Ausência de Sombreamento | `False` | `—` |
| 16 | `municipio_ppg` | `texto` | Município do PPG | `False` | `—` |
| 17 | `uf_ppg` | `texto` | UF do PPG | `False` | `—` |
| 18 | `idhm_municipio` | `numero` | IDH-M do Município | `False` | `—` |
| 19 | `idhm_ate_0699` | `booleano` | IDH-M até 0,699? | `False` | `—` |
| 20 | `arquivo_id` | `arquivo` | Comprovante Sucupira / Declaração (PDF) | `False` | `—` |

### 5.1.28 `producoes_impacto_sociedade` — *produção de impacto na sociedade* (1 variante(s), 10 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `instituicao_id` | `select` | IES Participante | `False` | `—` |
| 2 | `titulo` | `text` | Título da Produção | `False` | `—` |
| 3 | `tipo_producao` | `select` | Tipo de Produção | `False` | `patente, tecnica, artigo, software, relatorio_tecnico, politica_publica, outro` |
| 4 | `impacto_gerado` | `area` | Impacto Gerado | `False` | `—` |
| 5 | `tema_id` | `select` | Tema Estratégico | `False` | `—` |
| 6 | `parceiro_id` | `select` | Parceiro Não Acadêmico (Cadastrado) | `False` | `—` |
| 7 | `nome_parceiro` | `text` | Entidade Parceira Não Acadêmica (Texto Livre) | `False` | `—` |
| 8 | `ano` | `numero` | Ano | `False` | `—` |
| 9 | `arquivo_id` | `arquivo` | Comprovante / Evidência (PDF) | `False` | `—` |
| 10 | `autores` | `area` | Autores / Inventores | `False` | `—` |

### 5.1.29 `producao_cientifica` — *Produção Intelectual em Colaboração Internacional* (1 variante(s), 25 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `instituicao_id` | `select` | IES de vínculo | `True` | `—` |
| 2 | `tema_id` | `select` | Tema estratégico da rede | `True` | `—` |
| 3 | `fase_projeto` | `select` | Fase do Projeto | `True` | `ENUM `FaseProjetoEnum`` |
| 4 | `tipo_manual` | `select` | Tipo Oficial (Manual 6.2.5) | `True` | `ENUM `TipoProducaoManualEnum`` |
| 5 | `categoria` | `select` | Categoria Analítica | `True` | `ENUM `CategoriaProducaoEnum`` |
| 6 | `subtipo` | `select` | Subtipo / Tipo de produção | `False` | `ENUM `SubtipoProducaoEnum`` |
| 7 | `ppg_id` | `select` | Programa de Pós-Graduação (PPG) | `False` | `—` |
| 8 | `ano` | `numero` | Ano de publicação | `True` | `—` |
| 9 | `titulo` | `texto` | Título da produção | `True` | `—` |
| 10 | `descricao` | `area` | Descrição / Resumo da Produção (Manual 6.2.5) | `True` | `—` |
| 11 | `resultados_obtidos_esperados` | `area` | Resultados Obtidos ou Esperados (Manual 6.2.5) | `True` | `—` |
| 12 | `impactos_obtidos_esperados` | `area` | Impactos Obtidos ou Esperados (Manual 6.2.5) | `True` | `—` |
| 13 | `agencias_fomentadoras` | `texto` | Agências Fomentadoras (Manual 6.2.5) | `True` | `—` |
| 14 | `registrado_lattes_inpi` | `booleano` | Registrado no Lattes ou INPI? | `True` | `—` |
| 15 | `is_veiculo_internacional` | `booleano` | Publicado em Veículo Internacional? | `True` | `—` |
| 16 | `pais_veiculo` | `texto` | País do Veículo Internacional | `False` | `—` |
| 17 | `veiculo` | `texto` | Veículo / Periódico / Órgão de registro | `True` | `—` |
| 18 | `issn_isbn` | `texto` | ISSN / ISBN / Nº de registro | `False` | `—` |
| 19 | `doi` | `texto` | DOI / URL | `False` | `—` |
| 20 | `coautores_estrangeiros` | `area` | Coautores internacionais | `True` | `—` |
| 21 | `paises_coautores` | `lista` | Países dos Coautores | `False` | `—` |
| 22 | `possui_credito_capes` | `booleano` | Possui crédito obrigatório CAPES (Código 001)? | `True` | `—` |
| 23 | `texto_credito_capes` | `area` | Texto do Crédito CAPES (Código 001) | `False` | `—` |
| 24 | `is_destaque_impacto` | `booleano` | Destaque de impacto na sociedade (até 3 por IES/tema) | `False` | `—` |
| 25 | `arquivo_id` | `arquivo` | Comprovante em PDF | `False` | `—` |

### 5.1.30 `projetos` — *Projeto da Rede* (1 variante(s), 22 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `tema_id` | `select` | Tema Estratégico | `True` | `—` |
| 2 | `titulo` | `texto` | Título do Projeto | `True` | `—` |
| 3 | `ies_executora` | `select` | IES Executora Principal | `False` | `—` |
| 4 | `coordenador` | `texto` | Coordenador do Projeto | `False` | `—` |
| 5 | `status` | `select` | Status | `False` | `ativo, concluido, suspenso` |
| 6 | `descricao` | `area` | Descrição e Objetivos | `False` | `—` |
| 7 | `coordenador_cpf` | `texto` | CPF do Coordenador (Anexo X) | `True` | `—` |
| 8 | `coordenador_beneficiario_id` | `texto` | ID do Coordenador em Beneficiários (UUID) | `False` | `—` |
| 9 | `data_titulacao_doutorado` | `data` | Data de Titulação do Doutorado | `False` | `—` |
| 10 | `regime_vinculo` | `select` | Regime de Vínculo (Anexo X) | `False` | `efetivo_permanente` |
| 11 | `ppg_vinculado` | `texto` | PPG Vinculado | `False` | `—` |
| 12 | `declaracao_nacionalidade` | `checkbox` | Declaração de Nacionalidade / Situação Regular no Brasil (Anexo X) | `True` | `—` |
| 13 | `declaracao_militar` | `checkbox` | Declaração de Quitação Militar (Anexo X) | `True` | `—` |
| 14 | `declaracao_eleitoral` | `checkbox` | Declaração de Quitação Eleitoral (Anexo X) | `True` | `—` |
| 15 | `declaracao_sem_impedimento_saida` | `checkbox` | Declaração de Ausência de Impedimento de Saída do País (Anexo X) | `True` | `—` |
| 16 | `declaracao_sem_restricao_cadin` | `checkbox` | Declaração de Ausência de Restrição no CADIN (Anexo X) | `True` | `—` |
| 17 | `declaracao_adimplente_capes` | `checkbox` | Declaração de Adimplência junto à CAPES (Anexo X) | `True` | `—` |
| 18 | `declaracao_saude` | `checkbox` | Declaração de Saúde Física e Mental (Anexo X Cl. 3ª-V) | `True` | `—` |
| 19 | `vigencia_inicio` | `data` | Início da Vigência | `False` | `—` |
| 20 | `vigencia_fim` | `data` | Fim da Vigência | `False` | `—` |
| 21 | `numero_auxpe` | `texto` | Número do AUXPE | `False` | `—` |
| 22 | `arquivo_id` | `arquivo` | Termo / Projeto de Cooperação (PDF) | `False` | `—` |

### 5.1.31 `curriculo_internacional` — *registro* (2 variante(s), 21 campos)
**Variante `curso` (11 campos):**

| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `instituicao_id` | `select` | IES da Rede | `True` | `—` |
| 2 | `ppg_id` | `select` | Programa (PPG) | `False` | `—` |
| 3 | `nome` | `text` | Nome da iniciativa / curso | `True` | `—` |
| 4 | `tipo` | `select` | Tipo | `True` | `PLE_PLA_ESTRANGEIROS, LINGUA_ESTRANGEIRA, REFORMA_MATRIZ_CURRICULAR, COIL_MODULO_INTERNACIONAL, INTERCULTURALIDADE, GESTAO_RI` |
| 5 | `data_inicio` | `data` | Data de início | `True` | `—` |
| 6 | `ano` | `numero` | Ano de Referência | `False` | `—` |
| 7 | `docentes` | `numero` | Docentes participantes | `False` | `—` |
| 8 | `discentes` | `numero` | Discentes participantes | `False` | `—` |
| 9 | `tecnicos` | `numero` | Técnicos participantes | `False` | `—` |
| 10 | `tema_id` | `select` | Tema Estratégico | `False` | `—` |
| 11 | `arquivo_id` | `arquivo` | Certificado / Programa (PDF) | `False` | `—` |

**Variante `evento` (10 campos):**

| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `instituicao_id` | `select` | IES da Rede | `True` | `—` |
| 2 | `titulo` | `text` | Título do evento / atividade | `True` | `—` |
| 3 | `tipo_evento` | `select` | Tipo de Evento | `True` | `seminario, congresso, conferencia, reuniao_rede, aula_magna, coloquio` |
| 4 | `is_seminario_anual_rede` | `booleano` | Seminário anual de intercâmbio da Rede (item 7.3)? | `False` | `—` |
| 5 | `data_realizacao` | `data` | Data de realização | `True` | `—` |
| 6 | `publico_estimado` | `numero` | Público Total Estimado | `False` | `—` |
| 7 | `publico_internacional` | `numero` | Público Internacional | `False` | `—` |
| 8 | `descricao` | `area` | Descrição das atividades no campus | `True` | `—` |
| 9 | `tema_id` | `select` | Tema Estratégico | `False` | `—` |
| 10 | `arquivo_id` | `arquivo` | Programação / Lista de Presença (PDF) | `False` | `—` |

### 5.1.32 `relatorios` — *Relatório / Prestação de Contas* (1 variante(s), 14 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `tipo_relatorio` | `select` | Tipo de Relatório | `True` | `PRESTACAO_CONTAS_ANUAL, PRESTACAO_CONTAS_FINAL, RELATORIO_ANUAL_MONITORAMENTO, AVALIACAO_INTERMEDIARIA, AVALIACAO_FINAL, INDICADORES_EVOLUCAO` |
| 2 | `titulo` | `texto` | Título | `False` | `—` |
| 3 | `ies` | `select` | IES Responsável | `False` | `—` |
| 4 | `tema_id` | `select` | Tema Estratégico | `False` | `—` |
| 5 | `ano_referencia` | `numero` | Ano de Referência | `False` | `—` |
| 6 | `prazo_limite` | `data` | Prazo Limite | `False` | `—` |
| 7 | `status` | `select` | Status | `True` | `ENUM `StatusRelatorioEnum`` |
| 8 | `data_envio` | `data` | Data de Envio | `False` | `—` |
| 9 | `protocolo_sei` | `texto` | Protocolo SEI | `False` | `—` |
| 10 | `arquivo_id` | `arquivo` | Arquivo do Relatório (PDF) | `False` | `—` |
| 11 | `percentual_metas_cumpridas` | `numero` | Cumprimento de Metas (%) | `False` | `—` |
| 12 | `justificativa_nao_execucao` | `area` | Justificativa de Não Execução (< 80% Metas) | `False` | `—` |
| 13 | `parecer_capes` | `area` | Parecer da CAPES | `False` | `—` |
| 14 | `pendencias` | `texto` | Pendências | `False` | `—` |

### 5.1.33 `repasses` — *repasse* (1 variante(s), 9 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `numero_auxpe` | `text` | Numero auxpe | `False` | `—` |
| 2 | `numero_processo` | `text` | Numero processo | `False` | `—` |
| 3 | `situacao` | `select` | Situacao | `False` | `em_preenchimento, em_analise, em_diligencia, inadimplente, aprovado, aprovado_com_ressalva, concluido, cobranca_administrativa, em_cadastramento, em_execucao, rco_em_analise, arquivado` |
| 4 | `tipo_instrumento` | `select` | Tipo instrumento | `False` | `auxpe, ted_simec, convenio_transfere_gov, descentralizacao_orcamentaria, ted, convenio, outro` |
| 5 | `ies` | `text` | Ies | `False` | `—` |
| 6 | `tema_id` | `select` | Tema Estratégico | `False` | `—` |
| 7 | `valor_repassado` | `moeda` | Valor Repassado (R$) | `True` | `—` |
| 8 | `ano` | `numero` | Exercício / Ano | `True` | `—` |
| 9 | `arquivo_id` | `arquivo` | Termo / Extrato AUXPE (PDF) | `False` | `—` |

### 5.1.34 `reunioes` — *reunião* (1 variante(s), 12 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `instancia` | `select` | Instancia | `False` | `comite_gestor, comite_administrativo, coordenacao_tema` |
| 2 | `data` | `data` | Data | `False` | `—` |
| 3 | `primeira_reuniao` | `booleano` | Primeira reuniao | `False` | `—` |
| 4 | `pauta` | `area` | Pauta | `False` | `—` |
| 5 | `participantes` | `lista` | Participantes | `False` | `—` |
| 6 | `deliberacoes` | `area` | Deliberacoes | `False` | `—` |
| 7 | `arquivo_id` | `arquivo` | Ata da Reunião (PDF) | `False` | `—` |
| 8 | `data_envio_capes` | `data` | Data envio capes | `False` | `—` |
| 9 | `data_envio_pela_capes` | `data` | Data de Envio pela CAPES (Marco 30d Desistência) | `False` | `—` |
| 10 | `tema_id` | `select` | Tema Estratégico | `False` | `—` |
| 11 | `ano` | `numero` | Ano de Referência | `False` | `—` |
| 12 | `ies` | `text` | Ies | `False` | `—` |

### 5.1.35 `riscos` — *Risco Institucional* (1 variante(s), 12 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `titulo` | `text` | Descrição do risco | `True` | `—` |
| 2 | `categoria` | `select` | Categoria | `True` | `Operacional e Sistêmico, Contextual e Ambiental, Orçamentário e Financeiro, Logístico e Migratório, Acadêmico e Institucional` |
| 3 | `probabilidade` | `select` | Probabilidade | `True` | `baixa, media, alta` |
| 4 | `impacto` | `select` | Impacto | `True` | `baixo, medio, alto` |
| 5 | `instituicao_id` | `select` | IES | `False` | `—` |
| 6 | `tema_id` | `select` | Tema | `False` | `—` |
| 7 | `ano_referencia` | `numero` | Ano | `False` | `—` |
| 8 | `status` | `select` | Situação | `True` | `identificado, em_monitoramento, mitigado, ocorrido_contingencia` |
| 9 | `responsavel` | `select` | Instância responsável | `True` | `comite_gestor, comite_administrativo, coordenacao_tema, outra` |
| 10 | `mitigacao` | `area` | Ação de mitigação | `True` | `—` |
| 11 | `prazo_mitigacao` | `data` | Prazo da mitigação | `False` | `—` |
| 12 | `evidencia_arquivo_id` | `arquivo` | Evidência | `False` | `—` |

### 5.1.36 `diagnostico_swot` — *SWOT (apoio interno)* (1 variante(s), 4 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `forcas` | `area` | Forcas | `False` | `—` |
| 2 | `fraquezas` | `area` | Fraquezas | `False` | `—` |
| 3 | `oportunidades` | `area` | Oportunidades | `False` | `—` |
| 4 | `ameacas` | `area` | Ameacas | `False` | `—` |

### 5.1.37 `temas` — *tema estratégico* (1 variante(s), 19 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `numero` | `numero` | Numero | `False` | `—` |
| 2 | `nome` | `text` | Nome | `False` | `—` |
| 3 | `coordenador` | `text` | Coordenador | `False` | `—` |
| 4 | `coordenador_cpf` | `texto` | CPF do Coordenador | `True` | `—` |
| 5 | `coordenador_regime_vinculo` | `select` | Regime de Vínculo do Coordenador (política interna) | `False` | `efetivo_permanente, substituto, visitante, voluntario, temporario, aposentado` |
| 6 | `coordenador_ppg` | `texto` | PPG de Vínculo do Coordenador | `False` | `—` |
| 7 | `indicado_por_reuniao_id` | `texto` | Indicação pelo Comitê Gestor (ID da Reunião) | `False` | `—` |
| 8 | `coordenador_data_titulacao` | `data` | Data de Titulação do Doutorado (Coordenador) | `False` | `—` |
| 9 | `coordenador_declaracao_cadin` | `booleano` | Declaração de Ausência de Restrição no CADIN (Anexo X) | `False` | `—` |
| 10 | `coordenador_adimplente_capes` | `booleano` | Declaração de Adimplência CAPES (Anexo X) | `False` | `—` |
| 11 | `numero_auxpe` | `texto` | Número do AUXPE do Tema | `False` | `—` |
| 12 | `ano_referencia` | `numero` | Ano de Referência | `False` | `—` |
| 13 | `ods` | `checklist` | Ods | `False` | `—` |
| 14 | `politicas` | `checklist` | Politicas | `False` | `—` |
| 15 | `ies_participantes` | `lista` | IES participantes | `False` | `—` |
| 16 | `grandes_areas` | `lista` | Grandes areas | `False` | `—` |
| 17 | `justificativa` | `area` | Justificativa | `False` | `—` |
| 18 | `objetivos` | `area` | Objetivos | `False` | `—` |
| 19 | `arquivo_id` | `arquivo` | Documento Comprobatório (PDF) | `False` | `—` |

### 5.1.38 `termos` — *termo* (1 variante(s), 20 campos)
| # | Campo `nome` | Tipo | Label | Obrigatório | Enum / Opções / Fonte |
|---:|---|---|---|---|---|
| 1 | `tipo` | `select` | Tipo | `False` | `adesao_coordenadora, adesao_associada, outorga_comite_gestor, instrumento_repasse_institucional, outorga_projeto, outorga_bolsista_exterior, outorga_bolsista_brasil` |
| 2 | `numero_processo` | `text` | Numero processo | `False` | `—` |
| 3 | `parte_tipo` | `select` | Parte tipo | `False` | `ies, beneficiario, projeto` |
| 4 | `parte_id` | `text` | Parte id | `False` | `—` |
| 5 | `data_assinatura` | `data` | Data assinatura | `False` | `—` |
| 6 | `local_assinatura` | `text` | Local assinatura | `False` | `—` |
| 7 | `vigencia_inicio` | `data` | Vigencia inicio | `False` | `—` |
| 8 | `vigencia_fim` | `data` | Vigencia fim | `False` | `—` |
| 9 | `data_envio_capes` | `data` | Data envio capes | `False` | `—` |
| 10 | `data_envio_pela_capes` | `data` | Data de Envio pela CAPES (Marco 30d Desistência) | `False` | `—` |
| 11 | `arquivo_id` | `arquivo` | Termo Assinado (PDF) | `False` | `—` |
| 12 | `assinatura_dirigente_maximo` | `booleano` | Assinatura do Dirigente Máximo? | `False` | `—` |
| 13 | `assinatura_pro_reitor` | `booleano` | Assinatura do Pró-Reitor? | `False` | `—` |
| 14 | `nome_dirigente` | `texto` | Nome do Dirigente Máximo Signatário | `False` | `—` |
| 15 | `data_assinatura_dirigente` | `data` | Data da Assinatura (Dirigente Máximo) | `False` | `—` |
| 16 | `nome_pro_reitor` | `texto` | Nome do Pró-Reitor Signatário | `False` | `—` |
| 17 | `data_assinatura_pro_reitor` | `data` | Data da Assinatura (Pró-Reitor) | `False` | `—` |
| 18 | `codigo_validacao_capes` | `text` | Codigo validacao capes | `False` | `—` |
| 19 | `status` | `select` | Status | `False` | `pendente, assinado, enviado, vigente, encerrado` |
| 20 | `ies` | `text` | Ies | `False` | `—` |

## 5.2 Taxonomia de Blocos das Dimensões (`public/assets/js/dados/dimensoes-taxonomia.js` — 25 blocos)
| # | Título do Bloco | Coleção Base | Filtro | Sem Cadastro | Campos Customizados (`cadastroDoBloco`) | Campos Obrigatórios |
|---:|---|---|---|---|---|---|
| 1 | Planos Estratégicos (PEI / PDI) | `plano_acao_pei` | `None` | `False` | `ies, status, ato_normativo, data_envio, ano_inicio, ano_fim, arquivo, link_publico, eixos, metas_resumo` | `ies, status` |
| 2 | Infraestrutura e Recursos por IES | `governanca_ies` | `None` | `False` | `ies, ano, unidade_ri, centro_linguistico, sem_recursos, recursos, unidade_ri_arquivo_id, centro_linguistico_arquivo_id, recursos_arquivo_id, recursos_descricao, ppgs_nota_5, ppgs_nota_6, ppgs_nota_7, observacoes` | `ies, ano, unidade_ri, centro_linguistico` |
| 3 | Compartilhamento de Infraestrutura entre IES (Edital 7.2.II) | `compartilhamento_infraestrutura` | `None` | `False` | `ies_cedente_id, ies_beneficiaria_id, tipo_infraestrutura, tema_id, qtd_beneficiarios, ano, descricao_uso, evidencia_arquivo_id` | `ies_cedente_id, ies_beneficiaria_id, tipo_infraestrutura` |
| 4 | Matriz de Governança & Comitês | `governanca` | `None` | `False` | `herdado` | `—` |
| 5 | Registro de Riscos e Estratégias de Mitigação | `riscos` | `None` | `False` | `herdado` | `—` |
| 6 | Comunicação e Divulgação Multilíngue | `comunicacao` | `None` | `False` | `herdado` | `—` |
| 7 | Marcos de Governança & Entregas CAPES | `marcos_governanca` | `None` | `False` | `herdado` | `—` |
| 8 | Acordos e convênios internacionais | `convenios` | `None` | `False` | `instituicao_id, nome_parceiro, pais, is_parceiro_nao_academico, instrumento, finalidade, nivel_abrangencia, ppg_id, tipo_titulacao, qtd_alunos_beneficiados, status, data_inicio, ano, data_fim, descricao, tema_id, arquivo_id` | `instituicao_id, nome_parceiro, pais, instrumento, finalidade, status` |
| 9 | Bancas com Participação Internacional | `bancas_internacionais` | `None` | `False` | `ppg_id, nivel, titulo_trabalho, discente_nome, membro_estrangeiro_nome, tipo_participacao, ies_estrangeira, pais_estrangeiro, data_defesa, formato, tema_id, arquivo_id` | `ppg_id, nivel, titulo_trabalho, discente_nome, membro_estrangeiro_nome, tipo_participacao, ies_estrangeira, pais_estrangeiro, data_defesa, formato` |
| 10 | Projetos de Cooperação Internacional (Anexo III 6.2.4) | `projetos_cooperacao` | `None` | `False` | `instituicao_id, ppg_id, nome_projeto, ies_estrangeira_parceira, pais_parceiro, fomento, valor_captado, moeda, status, data_inicio, data_assinatura, data_fim, descricao, tema_id, arquivo_id` | `instituicao_id, nome_projeto, ies_estrangeira_parceira, pais_parceiro, fomento, status, data_inicio` |
| 11 | Redes e Consórcios Internacionais | `redes_internacionais` | `None` | `False` | `nome_rede, sigla, instituicao_id, ppg_id, papel_ies, pais_sede, qtd_paises, status, ano_ingresso, tema_id, evidencia_arquivo_id` | `instituicao_id, nome_rede, papel_ies, pais_sede, ano_ingresso, status` |
| 12 | Eventos no Exterior e Visibilidade Internacional | `visibilidade_internacional` | `None` | `False` | `tipo_registro, titulo, entidade_organizadora, instituicao_id, ppg_id, categoria_participante, papel_participacao, pais, cidade, data_evento, publico_estimado, descricao, tema_id, evidencia_arquivo_id` | `instituicao_id, tipo_registro, titulo, pais, data_evento` |
| 13 | Páginas dos PPGs em língua estrangeira | `comunicacao_ppgs` | `None` | `False` | `ies, ppg, nota, situacao_pagina, idiomas, link, traducao_verificada_em, observacoes, tema_id` | `ies, ppg, nota, situacao_pagina, idiomas, link, traducao_verificada_em` |
| 14 | Disciplinas em língua estrangeira | `curriculo_internacional` | `campo: 'registro', valor: 'disciplina'` | `False` | `nome, instituicao_id, ppg_id, idioma, ano_letivo, semestre, matriculados, tema_id, arquivo_id` | `instituicao_id, ppg_id, nome, idioma, ano_letivo, semestre, matriculados` |
| 15 | Cursos e Iniciativas de Multilinguismo | `curriculo_internacional` | `campo: 'registro', valor: 'curso'` | `False` | `nome, tipo, instituicao_id, ppg_id, data_inicio, docentes, discentes, tecnicos, tema_id, arquivo_id` | `instituicao_id, nome, tipo, data_inicio` |
| 16 | Eventos no Campus & Atividades Virtuais | `curriculo_internacional` | `campo: 'registro', valor: 'evento'` | `False` | `titulo, tipo_evento, instituicao_id, data_realizacao, is_seminario_anual_rede, publico_estimado, publico_internacional, descricao, tema_id, arquivo_id` | `instituicao_id, titulo, tipo_evento, data_realizacao, descricao` |
| 17 | Estrangeiros Presentes nas IES | `presencas_internacionais` | `None` | `False` | `nome, pais_origem, identificador, categoria, instituicao_id, ppg_id, tipo_vinculo, is_mobilidade_formal, data_inicio, data_fim, observacao, tema_id, arquivo_id` | `instituicao_id, nome, categoria, pais_origem, tipo_vinculo, data_inicio` |
| 18 | Programas e Ações de Acolhimento | `curriculo_internacional` | `campo: 'registro', valor: 'acolhimento'` | `False` | `titulo, tipo, instituicao_id, data_inicio, data_fim, periodicidade, atendidos, equipe_responsavel, paises_representados, descricao, tema_id, arquivo_id` | `titulo, tipo, instituicao_id, data_inicio` |
| 19 | Diagnóstico da Linha de Base (2017–2024) | `diagnostico_mobilidade` | `None` | `False` | `instituicao_id, tipo_fluxo, pais, formato, modalidade, categoria_beneficiario, agencia_fomento, com_acordo, qtd_bolsas, ano_referencia, tema_id` | `instituicao_id, tipo_fluxo, pais, formato, modalidade, qtd_bolsas` |
| 20 | Seleções Internas & Chamadas de Mobilidade | `editais_internos` | `None` | `False` | `numero, ies_emissora, titulo, tipo_fluxo, publico_alvo, vagas, data_publicacao, data_resultado, link, arquivo_id, meios_divulgacao, criterios_merito, criterios_inelegibilidade, prazo_recurso_dias, data_limite_recurso, qtd_recursos_interpostos, data_resposta_recursos, arquivo_decisao_recursos_id, declaracao_lei_15124, tema_id` | `numero, titulo, ies_emissora, tipo_fluxo, publico_alvo, vagas, criterios_merito, criterios_inelegibilidade, declaracao_lei_15124` |
| 21 | Afastamentos e Concessões Ativas | `afastamentos` | `None` | `False` | `beneficiario_nome, categoria_beneficiario, instituicao_id, ppg_id, tipo_fluxo, formato, modalidade, pais_destino, pais_origem, com_acordo, duracao_meses, duracao_dias, data_inicio, data_fim, status, fonte_recurso, tema_id, arquivo_id` | `beneficiario_nome, categoria_beneficiario, instituicao_id, tipo_fluxo, formato, modalidade, data_inicio, status, fonte_recurso` |
| 22 | Produção | `producao_cientifica` | `None` | `False` | `instituicao_id, ppg_id, tema_id, fase_projeto, tipo_manual, subtipo, categoria, doi, titulo, veiculo, ano, issn_isbn, is_veiculo_internacional, pais_veiculo, paises_coautores, coautores_estrangeiros, possui_credito_capes, texto_credito_capes, is_destaque_impacto, registrado_lattes_inpi, agencias_fomentadoras, descricao, resultados_obtidos_esperados, impactos_obtidos_esperados, arquivo_id` | `instituicao_id, tema_id, fase_projeto, categoria, tipo_manual, titulo, ano, veiculo, is_veiculo_internacional, possui_credito_capes` |
| 23 | Propriedade intelectual | `propriedade_intelectual` | `None` | `False` | `herdado` | `—` |
| 24 | Parcerias e Acordos Ativos | `setor_nao_academico` | `None` | `False` | `instituicao_id, tema_id, nome_entidade, tipo_entidade, pais, is_internacional, eixos_atuacao, status, instrumento_formalizacao, data_inicio, data_fim, justificativa, arquivo_id` | `instituicao_id, tema_id, nome_entidade, tipo_entidade, eixos_atuacao, justificativa` |
| 25 | Produções e Tecnologias de Impacto Social | `producoes_impacto_sociedade` | `None` | `False` | `instituicao_id, tipo_producao, tema_id, titulo, ano, parceiro_id, nome_parceiro, autores, impacto_gerado, arquivo_id` | `instituicao_id, tipo_producao, tema_id, titulo, impacto_gerado` |

## 5.3 Enums do Frontend (`public/assets/js/dados/listas.js` — 32 Enums)
| # | Enum (`listas.js`) | Qtd Valores | Valores Declarados |
|---:|---|---:|---|
| 1 | `FaseProjetoEnum` | 2 | `DIAGNOSTICO_2017_2024, EXECUCAO_VIGENCIA` |
| 2 | `CategoriaProducaoEnum` | 4 | `CIENTIFICA, TECNOLOGICA, IMPACTO_SOCIEDADE, DIVULGACAO` |
| 3 | `TipoComiteEnum` | 2 | `GESTOR, ADMINISTRATIVO` |
| 4 | `PapelComiteEnum` | 6 | `PRESIDENTE, MEMBRO_PRO_REITORIA, MEMBRO_RI, MEMBRO_EXTERNO, COORDENADOR_TEMA, REPRESENTANTE_PPG` |
| 5 | `TipoMarcoEnum` | 6 | `ATA_INICIAL_60_DIAS, RELATORIO_ANO_1, AVALIACAO_INTERMEDIARIA_ANO_2, RELATORIO_ANO_3, AVALIACAO_FINAL_ANO_5, INDICADORES_EVOLUCAO` |
| 6 | `StatusEntregaEnum` | 4 | `PENDENTE, ENTREGUE, APROVADA_CAPES, REJEITADA` |
| 7 | `TipoMidiaComunicacaoEnum` | 5 | `SITE_INSTITUCIONAL, REDE_SOCIAL, IMPRENSA, EVENTO, OUTRO` |
| 8 | `IdiomaComunicacaoEnum` | 4 | `PORTUGUES, INGLES, ESPANHOL, OUTRO` |
| 9 | `TipoRelatorioPrestacaoEnum` | 5 | `PRESTACAO_CONTAS_FINANCEIRA, RELATORIO_ANUAL_MONITORAMENTO, AVALIACAO_INTERMEDIARIA, AVALIACAO_FINAL, INDICADORES_EVOLUCAO` |
| 10 | `StatusRelatorioEnum` | 5 | `PENDENTE, EM_PREENCHIMENTO, CONCLUIDO, ENVIADO, APROVADO` |
| 11 | `FormatoExportacaoEnum` | 4 | `json, csv, xlsx, pdf` |
| 12 | `RegiaoGeograficaEnum` | 6 | `AFRICA, AMERICA_NORTE, AMERICA_LATINA_CARIBE, ASIA, EUROPA, OCEANIA` |
| 13 | `TipoParceriaEnum` | 2 | `ACADEMICA_CIENTIFICA, MULTISSETORIAL_INOVACAO` |
| 14 | `TipoTitulacaoEnum` | 2 | `COTUTELA, DUPLA_TITULACAO` |
| 15 | `TipoEntidadeNaoAcademicaEnum` | 6 | `EMPRESA, GOVERNO, TERCEIRO_SETOR, SOCIEDADE_CIVIL, POLO_INOVACAO, INSTITUICAO_CULTURAL` |
| 16 | `RegiaoBrasilEnum` | 5 | `NORTE, NORDESTE, CENTRO_OESTE, SUDESTE, SUL` |
| 17 | `InstrumentoRepasseEnum` | 6 | `descentralizacao_orcamentaria, transferencia_voluntaria, auxpe, ted_simec, convenio_transfere_gov, outro` |
| 18 | `ModalidadeBolsaEnum` | 8 | `DOUTORADO_SANDUICHE_EXTERIOR, PROFESSOR_VISITANTE_SENIOR, PROFESSOR_VISITANTE_JUNIOR, CAPACITACAO_CURTA_DURACAO, PROFESSOR_VISITANTE_BRASIL, JOVEM_TALENTO_BRASIL, POS_DOUTORADO_BRASIL, DOUTORADO_SANDUICHE_BRASIL` |
| 19 | `TipoProducaoManualEnum` | 4 | `ARTISTICO_CULTURAL, BIBLIOGRAFICA, TECNICA, TRABALHO_DE_CONCLUSAO` |
| 20 | `SubtipoProducaoEnum` | 15 | `artigo, capitulo, livro, anais, patente, software, produto_tecnologico, relatorio_tecnico, curadoria, exposicao, obra_artistica, apresentacao_artistica, dissertacao, tese, outro` |
| 21 | `CodigoContrapartidaEnum` | 8 | `I_ATIVIDADES_LETIVAS_INT, II_PAGINAS_PPG_IDIOMAS, III_TREINAMENTO_CAPACITACAO, IV_ACOLHIMENTO_VISITANTES, V_COMPARTILHAMENTO_IDIOMAS, VI_MANUTENCAO_INSTITUCIONAL, VII_ASSINATURAS_ANUIDADES, VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS` |
| 22 | `EixoAtuacaoD7Enum` | 9 | `ensino, pesquisa, extensao, inovacao, lideranca, empreendedorismo, economia_criativa, sustentabilidade_economica, consciencia_social_ambiental` |
| 23 | `ItemFomentoFapEnum` | 4 | `MOBILIDADE_NACIONAL, SEMINARIOS_INTERNOS_REDE, BOLSAS_APOIO_ADMINISTRATIVO, OUTROS` |
| 24 | `GrupoPaisPortaria132Enum` | 4 | `A, B, C, D` |
| 25 | `CategoriaBeneficiarioEnum` | 5 | `pos_graduando, docente, pesquisador, gestor, tecnico` |
| 26 | `FormatoMobilidadeEnum` | 3 | `presencial, virtual, hibrido` |
| 27 | `StatusBolsaEnum` | 10 | `planejada, concedida, implementada, em_andamento, suspensa_licenca_parental, concluida, cancelada, desistencia, em_intersticio, finalizada` |
| 28 | `FonteRecursoEnum` | 5 | `capes, fap, contrapartida_ies, internacional, outra` |
| 29 | `TipoParticipacaoBancaEnum` | 3 | `examinador_externo, coorientador_estrangeiro, presidente_convidado` |
| 30 | `NivelAbrangenciaEnum` | 3 | `institucional, ppg, rede_tematica` |
| 31 | `SituacaoPpgEnum` | 3 | `em_funcionamento, em_desativacao, desativado` |
| 32 | `NaturezaPpgEnum` | 2 | `ACADEMICO, PROFISSIONAL` |

## 5.4 Formulários Standalone e Controllers (10 arquivos JS)
| Arquivo JS | Linhas | Coleções `CGT_DB` | Endpoints `/api/...` Chamados | Qtd Opções `<option>` Inline |
|---|---:|---|---|---:|
| `public/assets/js/pedidos/pedido-novo.js` | 2928 | `—` | `/api/upload` | 42 |
| `public/assets/js/pedidos/bolsa-novo.js` | 837 | `—` | `/api/mobilidade/, /api/planejamento/, /api/rede/, /api/upload` | 27 |
| `public/assets/js/pedidos/pedido-itens.js` | 2184 | `—` | `—` | 0 |
| `public/assets/js/controllers/meus-dados.js` | 708 | `—` | `/api/files/, /api/membros/, /api/rede/, /api/upload` | 16 |
| `public/assets/js/controllers/configuracoes.js` | 4469 | `—` | `/api/files/, /api/upload` | 29 |
| `public/assets/js/controllers/orcamento.js` | 1950 | `—` | `/api/files/` | 7 |
| `public/assets/js/controllers/relatorios.js` | 4961 | `—` | `/api/files/, /api/governanca/, /api/indicadores/, /api/relatorios/, /api/upload` | 0 |
| `public/assets/js/controllers/plataforma.js` | 1007 | `—` | `/api/__global__/chamados, /api/__global__/chamados/, /api/auth/config, /api/auth/csrf-token, /api/auth/google, /api/auth/login-admin, /api/auth/logout, /api/auth/me?rede=demo, /api/redes/` | 0 |
| `public/assets/js/ui/suporte.js` | 268 | `—` | `/api/__global__/chamados` | 0 |
| `public/assets/js/controllers/index.js` | 449 | `—` | `/api/auth/csrf-token, /api/auth/login-admin, /api/auth/logout, /api/auth/minhas-redes` | 0 |

## 5.5 Contratos Quebrados e Riscos Frontend × Backend (404 / 422 / 500 / Perda Silenciosa)
### 5.5.1 Matriz de Divergências entre Formulários, Schemas Pydantic e ORM (49 entradas verificadas)
| Formulário / Chave | Origem | Endpoint | Schema | ORM | Campos Somente Form (Risco Drop) | Campos Obrigatórios Schema Ausentes no Form |
|---|---|---|---|---|---|---|
| `acolhimento_iah` | `cadastro-campos` | `/api/casa/{rede}/acolhimento` | `AcolhimentoIahCreate` | `AcolhimentoIah` | `qtd_atendidos_internacional` | `—` |
| `beneficiarios` | `cadastro-campos` | `/api/{rede}/beneficiarios` | `BeneficiarioPayload` | `BeneficiarioRede` | `criado_por_pedido` | `—` |
| `bolsas` | `cadastro-campos` | `/api/mobilidade/{rede}/bolsas` | `BolsaMobilidadeCreate` | `BolsaMobilidade` | `data_retorno_previsto, periodos, qtd_dependentes, situacao_retorno` | `—` |
| `convenios` | `taxonomia` | `/api/cooperacao/{rede}/acordos` | `AcordoCooperacaoCreate` | `AcordoCooperacao` | `—` | `—` |
| `curriculo_internacional:acolhimento` | `taxonomia+cadastro-campos` | `/api/casa/{rede}/acolhimento` | `AcolhimentoIahCreate` | `AcolhimentoIah` | `atendidos` | `—` |
| `despesas` | `cadastro-campos` | `/api/orcamento/{rede}/registrar-despesa` | `RegistrarDespesaPayload` | `DespesaRede` | `arquivo_id, favorecido_documento, favorecido_nome, favorecido_tipo_documento, meio_pagamento_auxpe` | `favorecido, forma_pagamento, rede` |
| `diagnostico` | `cadastro-campos` | `/api/diagnostico/{rede}` | `DiagnosticoIesCreate` | `DiagnosticoIes` | `data_envio, ppgs[].outros_programas_institucionais, ppgs[].programas_institucionais` | `ies` |
| `diagnostico_mobilidade` | `taxonomia+cadastro-campos` | `/api/mobilidade/{rede}/diagnostico` | `DiagnosticoMobilidadeCreate` | `DiagnosticoMobilidade` | `—` | `—` |
| `dimensoes_baseline` | `cadastro-campos` | `/api/indicadores/{rede}/baselines` | `DimensaoBaselineCreate` | `DimensaoBaselineItem` | `—` | `—` |
| `documentos` | `cadastro-campos` | `/api/{rede}/documentos` | `DocumentoPayload` | `DocumentoRede` | `arquivo` | `—` |
| `missoes_trabalho` | `cadastro-campos` | `/api/mobilidade/{rede}/missoes` | `MissaoTrabalhoCreate` | `MissaoTrabalho` | `nivel` | `—` |
| `plano_acao_pei` | `taxonomia+cadastro-campos` | `/api/planejamento/{rede}/pei` | `PlanoAcaoPeiCreate` | `PlanoAcaoPei` | `arquivo` | `—` |
| `reunioes` | `cadastro-campos` | `/api/{rede}/reunioes` | `ReuniaoPayload` | `ReuniaoRede` | `data_envio_pela_capes, ies` | `—` |
| `temas` | `cadastro-campos` | `/api/planejamento/{rede}/temas` | `TemaCreate` | `Tema` | `coordenador_adimplente_capes, coordenador_data_titulacao, coordenador_declaracao_cadin, indicado_por_reuniao_id, numero_auxpe` | `—` |

### 5.5.2 Defeitos Críticos de Contrato Confirmados
| Severidade | Origem | Descrição Verificada em Código |
|---|---|---|
| **404 (GET item)** | `cadastro-page.js:7707` × `diagnostico.py` | Modo edição em `diagnostico` monta `/api/diagnostico/{rede}/{id}`, mas a rota backend é `GET /api/diagnostico/{rede}/ies/{ies}`. |
| **404 (GET item ausente)** | `cadastro-page.js:7707` × routers | Rotas `GET /{id}` inexistentes para `compartilhamento_infraestrutura` (`/api/governanca/{rede}/compartilhamentos/{id}`), `faps` (`/api/orcamento/{rede}/faps/{id}`), `marcos_governanca` (`/api/governanca/{rede}/marcos/{id}`), `tema_ppg` (`/api/rede/{rede}/tema_ppgs/{id}`) e `despesas` (`/api/orcamento/{rede}/registrar-despesa/{id}`). |
| **500 CheckViolation** | `cadastro-campos.js:4185` × `ck_missoes_categoria_membro` | `missoes_trabalho` oferece opção `'gestor_comite'`, aceita pelo schema `MissaoTrabalhoCreate`, mas rejeitada no PostgreSQL pela constraint `ck_missoes_categoria_membro` (`pos_graduando`, `docente`, `pesquisador`, `gestor`, `tecnico`). |
| **422 / Campo divergente** | `cadastro-campos.js` × `RegistrarDespesaPayload` | Formulário `despesas` usa `favorecido_nome`/`favorecido_documento`/`favorecido_tipo_documento`/`meio_pagamento_auxpe`/`arquivo_id` enquanto `RegistrarDespesaPayload` exige `favorecido`, `forma_pagamento` e `rede`. |
| **PERDA SILENCIOSA (`extra='ignore'`)** | `reunioes` × `ReuniaoPayload` | `data_envio_pela_capes` e `ies` do formulário `reunioes` não existem em `ReuniaoPayload`. |
| **PERDA SILENCIOSA (`extra='ignore'`)** | `editais_internos` × `EditalInternoPayload` | Se postados na rota relacional `/api/{rede}/editais_internos`, 9 campos (`arquivo_decisao_recursos_id`, `data_limite_recurso`, `data_resposta_recursos`, `data_resultado`, `link`, `meios_divulgacao`, `prazo_recurso_dias`, `qtd_recursos_interpostos`, `vagas`) são ignorados por `EditalInternoPayload`, embora existam no endpoint tipado `EditalInternoCreate` (`/api/mobilidade/{rede}/editais-internos`). |
| **PERDA SILENCIOSA (Upload)** | `documentos` / `plano_acao_pei` (`arquivo` vs `arquivo_id`) | Campos de upload nomeados `arquivo` enviam UUID/metadado em `arquivo`, enquanto `DocumentoPayload` espera `arquivo_id` (exceto quando normalizado pelo formulário/service). |
| **PERDA SILENCIOSA (ORM ausente)** | `AcordoCooperacaoCreate` × `cooperacao_service.py` | Campo `is_parceiro_nao_academico` aceito no schema nunca é gravado em `AcordoCooperacao` (`acordos_cooperacao` não possui essa coluna e `criar_acordo` não a utiliza). |
| **PERDA SILENCIOSA (GET query ignorada)** | 7 rotas `GET` (Seção 3.2.1) | `tema_id` ou `ano` enviados na query string são aceitos pela assinatura FastAPI e descartados sem filtragem SQL. |

---

# SEÇÃO 6 — Camada Frontend: Telas HTML, KPIs, Gráficos e Filtros Globais
## 6.1 Inventário Integral das 21 Páginas HTML (`public/**/*.html`)
| # | Arquivo HTML | Qtd Scripts | Versão Cache-Bust | Tabelas (`#id`) | Canvas / SVG (`#id`) | KPIs / Cards Estáticos no HTML (`#id`) |
|---:|---|---:|---|---|---|---|
| 1 | `public/institucional/acessibilidade.html` | 3 | `b611b8c1` | `—` | `—` | `(renderizado via JS controller)` |
| 2 | `public/institucional/privacidade.html` | 3 | `b611b8c1` | `—` | `—` | `(renderizado via JS controller)` |
| 3 | `public/institucional/termos.html` | 3 | `b611b8c1` | `—` | `—` | `(renderizado via JS controller)` |
| 4 | `public/redes/beneficiarios/index.html` | 11 | `b611b8c1` | `bn-tabela, bn-tabela-body` | `—` | `bn-badge-prontidao, bn-badge-cobertura, bn-badge-bolsas, bn-badge-diversidade, bn-badge-academico, filtro-status-cad` |
| 5 | `public/redes/cadastro.html` | 21 | `b611b8c1` | `—` | `—` | `(renderizado via JS controller)` |
| 6 | `public/redes/diagnostico/index.html` | 11 | `b611b8c1` | `dg-matriz-tabela, dg-ppg-tabela, dg-matriz-body, dg-tabela-body, dg-ppg-tbody` | `dg-radar-svg` | `dg-kpis, kpi-enviados, kpi-baseline, kpi-atual, kpi-evolucao, kpi-idh, dg-comp-badge, dg-ppg-badge, dg-progresso-blocos, dg-prog-badge, dg-status, dg-ppg-count, dg-swot-status, dg-infra-count` |
| 7 | `public/redes/dimensoes/casa/index.html` | 20 | `b611b8c1` | `—` | `—` | `dm-indicadores` |
| 8 | `public/redes/dimensoes/cooperacao/index.html` | 20 | `b611b8c1` | `—` | `—` | `coop-filtro-status, dm-indicadores, coop-resumo` |
| 9 | `public/redes/dimensoes/curriculo/index.html` | 20 | `b611b8c1` | `—` | `—` | `dm-indicadores` |
| 10 | `public/redes/dimensoes/governanca/index.html` | 20 | `b611b8c1` | `—` | `—` | `dm-indicadores, gov-filtro-status` |
| 11 | `public/redes/dimensoes/mobilidade/index.html` | 20 | `b611b8c1` | `—` | `—` | `dm-indicadores, mob-resumo-fluxo, mob-badge-execucao, mob-badge-retorno, mob-badge-fluxo-ies, mob-fluxo-metrica-toggle, mob-badge-regioes, mob-badge-modalidades, mob-badge-formato, mob-tab-count-0, mob-tab-count-1, mob-tab-count-2` |
| 12 | `public/redes/dimensoes/producao/index.html` | 20 | `b611b8c1` | `—` | `—` | `dm-indicadores, prd-badge-paises, prd-badge-tipos` |
| 13 | `public/redes/dimensoes/setor-nao-academico/index.html` | 20 | `b611b8c1` | `—` | `—` | `dm-indicadores, sna-badge-tipo-ator, sna-badge-temas, sna-badge-alcance, sna-badge-eixos, sna-tab-count-0, sna-tab-count-1` |
| 14 | `public/redes/estrutura/index.html` | 17 | `b611b8c1` | `—` | `—` | `(renderizado via JS controller)` |
| 15 | `public/redes/index.html` | 10 | `b611b8c1` | `—` | `—` | `(renderizado via JS controller)` |
| 16 | `public/redes/meus-dados/index.html` | 12 | `b611b8c1` | `—` | `—` | `(renderizado via JS controller)` |
| 17 | `public/redes/orcamento/index.html` | 20 | `b611b8c1` | `—` | `—` | `orc-ped-aguardando-count, orc-ped-historico-count, orc-ped-filtro-status, orc-contrapartidas-count, orc-contrapartidas-resumo, orc-faps-count, orc-faps-resumo, fap-status` |
| 18 | `public/redes/painel/index.html` | 15 | `b611b8c1` | `—` | `—` | `(renderizado via JS controller)` |
| 19 | `public/redes/plano-acao/index.html` | 14 | `b611b8c1` | `—` | `—` | `filtro-status, pa-metas, modal-just-meta` |
| 20 | `public/redes/plataforma/index.html` | 10 | `b611b8c1` | `—` | `—` | `pl-login-card` |
| 21 | `public/redes/relatorios/index.html` | 17 | `b611b8c1` | `rl-tabela, rp-tabela, rl-tabela-body, rp-tabela-body` | `—` | `rl-metas, rp-kpi-n, rp-kpi-valor, rp-kpi-aprovados, rp-kpi-fila, rp-kpi-periodo` |

### 6.1.1 Lista Completa de Scripts por Página HTML
- **`public/institucional/acessibilidade.html`:** `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`
- **`public/institucional/privacidade.html`:** `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`
- **`public/institucional/termos.html`:** `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`
- **`public/redes/beneficiarios/index.html`:** `/assets/js/core/theme.js?v=b611b8c1`, `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`, `/assets/js/core/rotas.js?v=b611b8c1`, `/assets/js/ui/nav.js?v=b611b8c1`, `/assets/js/core/gate.js?v=b611b8c1`, `/assets/js/core/inatividade.js?v=b611b8c1`, `/assets/js/core/db.js?v=b611b8c1`, `/assets/js/ui/suporte.js?v=b611b8c1`, `/assets/js/controllers/beneficiarios.js?v=b611b8c1`
- **`public/redes/cadastro.html`:** `/assets/js/core/theme.js?v=b611b8c1`, `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`, `/assets/js/core/rotas.js?v=b611b8c1`, `/assets/js/ui/nav.js?v=b611b8c1`, `/assets/js/core/gate.js?v=b611b8c1`, `/assets/js/core/inatividade.js?v=b611b8c1`, `/assets/js/core/db.js?v=b611b8c1`, `/assets/js/ui/xlsx.js?v=b611b8c1`, `/assets/js/ui/tabela.js?v=b611b8c1`, `/assets/js/dados/cadastro-campos.js?v=b611b8c1`, `/assets/js/core/callables.js?v=b611b8c1`, `/assets/js/dados/listas.js?v=b611b8c1`, `/assets/js/ui/form-cadastro.js?v=b611b8c1`, `/assets/js/dados/dimensoes-taxonomia.js?v=b611b8c1`, `/assets/js/pedidos/pedido-itens.js?v=b611b8c1`, `/assets/js/pedidos/pedido-novo.js?v=b611b8c1`, `/assets/js/pedidos/bolsa-novo.js?v=b611b8c1`, `/assets/js/ui/suporte.js?v=b611b8c1`, `/assets/js/controllers/cadastro-page.js?v=b611b8c1`
- **`public/redes/diagnostico/index.html`:** `/assets/js/core/theme.js?v=b611b8c1`, `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`, `/assets/js/core/rotas.js?v=b611b8c1`, `/assets/js/ui/nav.js?v=b611b8c1`, `/assets/js/core/gate.js?v=b611b8c1`, `/assets/js/core/inatividade.js?v=b611b8c1`, `/assets/js/core/db.js?v=b611b8c1`, `/assets/js/ui/suporte.js?v=b611b8c1`, `/assets/js/controllers/diagnostico.js?v=b611b8c1`
- **`public/redes/dimensoes/casa/index.html`:** `/assets/js/core/theme.js?v=b611b8c1`, `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`, `/assets/js/core/rotas.js?v=b611b8c1`, `/assets/js/ui/nav.js?v=b611b8c1`, `/assets/js/core/gate.js?v=b611b8c1`, `/assets/js/core/inatividade.js?v=b611b8c1`, `/assets/js/core/db.js?v=b611b8c1`, `/assets/js/ui/filtros-globais.js?v=b611b8c1`, `/assets/js/ui/xlsx.js?v=b611b8c1`, `/assets/js/ui/tabela.js?v=b611b8c1`, `/assets/js/dados/cadastro-campos.js?v=b611b8c1`, `/assets/js/core/callables.js?v=b611b8c1`, `/assets/js/dados/listas.js?v=b611b8c1`, `/assets/js/ui/form-cadastro.js?v=b611b8c1`, `/assets/js/dados/dimensoes-taxonomia.js?v=b611b8c1`, `/assets/js/ui/suporte.js?v=b611b8c1`, `/assets/js/dimensoes/casa-dashboard.js?v=b611b8c1`, `/assets/js/controllers/dimensao.js?v=b611b8c1`
- **`public/redes/dimensoes/cooperacao/index.html`:** `/assets/js/core/theme.js?v=b611b8c1`, `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`, `/assets/js/core/rotas.js?v=b611b8c1`, `/assets/js/ui/nav.js?v=b611b8c1`, `/assets/js/core/gate.js?v=b611b8c1`, `/assets/js/core/inatividade.js?v=b611b8c1`, `/assets/js/core/db.js?v=b611b8c1`, `/assets/js/ui/filtros-globais.js?v=b611b8c1`, `/assets/js/ui/xlsx.js?v=b611b8c1`, `/assets/js/ui/tabela.js?v=b611b8c1`, `/assets/js/dados/cadastro-campos.js?v=b611b8c1`, `/assets/js/core/callables.js?v=b611b8c1`, `/assets/js/dados/listas.js?v=b611b8c1`, `/assets/js/ui/form-cadastro.js?v=b611b8c1`, `/assets/js/dados/dimensoes-taxonomia.js?v=b611b8c1`, `/assets/js/dimensoes/mapa-cooperacao.js?v=b611b8c1`, `/assets/js/ui/suporte.js?v=b611b8c1`, `/assets/js/controllers/dimensao.js?v=b611b8c1`
- **`public/redes/dimensoes/curriculo/index.html`:** `/assets/js/core/theme.js?v=b611b8c1`, `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`, `/assets/js/core/rotas.js?v=b611b8c1`, `/assets/js/ui/nav.js?v=b611b8c1`, `/assets/js/core/gate.js?v=b611b8c1`, `/assets/js/core/inatividade.js?v=b611b8c1`, `/assets/js/core/db.js?v=b611b8c1`, `/assets/js/ui/filtros-globais.js?v=b611b8c1`, `/assets/js/ui/xlsx.js?v=b611b8c1`, `/assets/js/ui/tabela.js?v=b611b8c1`, `/assets/js/dados/cadastro-campos.js?v=b611b8c1`, `/assets/js/core/callables.js?v=b611b8c1`, `/assets/js/dados/listas.js?v=b611b8c1`, `/assets/js/ui/form-cadastro.js?v=b611b8c1`, `/assets/js/dados/dimensoes-taxonomia.js?v=b611b8c1`, `/assets/js/ui/suporte.js?v=b611b8c1`, `/assets/js/dimensoes/curriculo-dashboard.js?v=b611b8c1`, `/assets/js/controllers/dimensao.js?v=b611b8c1`
- **`public/redes/dimensoes/governanca/index.html`:** `/assets/js/core/theme.js?v=b611b8c1`, `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`, `/assets/js/core/rotas.js?v=b611b8c1`, `/assets/js/ui/nav.js?v=b611b8c1`, `/assets/js/core/gate.js?v=b611b8c1`, `/assets/js/core/inatividade.js?v=b611b8c1`, `/assets/js/core/db.js?v=b611b8c1`, `/assets/js/ui/filtros-globais.js?v=b611b8c1`, `/assets/js/ui/xlsx.js?v=b611b8c1`, `/assets/js/ui/tabela.js?v=b611b8c1`, `/assets/js/dados/cadastro-campos.js?v=b611b8c1`, `/assets/js/core/callables.js?v=b611b8c1`, `/assets/js/dados/listas.js?v=b611b8c1`, `/assets/js/ui/form-cadastro.js?v=b611b8c1`, `/assets/js/dados/dimensoes-taxonomia.js?v=b611b8c1`, `/assets/js/ui/suporte.js?v=b611b8c1`, `/assets/js/dimensoes/governanca-dashboard.js?v=b611b8c1`, `/assets/js/controllers/dimensao.js?v=b611b8c1`
- **`public/redes/dimensoes/mobilidade/index.html`:** `/assets/js/core/theme.js?v=b611b8c1`, `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`, `/assets/js/core/rotas.js?v=b611b8c1`, `/assets/js/ui/nav.js?v=b611b8c1`, `/assets/js/core/gate.js?v=b611b8c1`, `/assets/js/core/inatividade.js?v=b611b8c1`, `/assets/js/core/db.js?v=b611b8c1`, `/assets/js/ui/filtros-globais.js?v=b611b8c1`, `/assets/js/ui/xlsx.js?v=b611b8c1`, `/assets/js/ui/tabela.js?v=b611b8c1`, `/assets/js/dados/cadastro-campos.js?v=b611b8c1`, `/assets/js/core/callables.js?v=b611b8c1`, `/assets/js/dados/listas.js?v=b611b8c1`, `/assets/js/ui/form-cadastro.js?v=b611b8c1`, `/assets/js/dados/dimensoes-taxonomia.js?v=b611b8c1`, `/assets/js/ui/suporte.js?v=b611b8c1`, `/assets/js/dimensoes/mobilidade-dashboard.js?v=b611b8c1`, `/assets/js/controllers/dimensao.js?v=b611b8c1`
- **`public/redes/dimensoes/producao/index.html`:** `/assets/js/core/theme.js?v=b611b8c1`, `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`, `/assets/js/core/rotas.js?v=b611b8c1`, `/assets/js/ui/nav.js?v=b611b8c1`, `/assets/js/core/gate.js?v=b611b8c1`, `/assets/js/core/inatividade.js?v=b611b8c1`, `/assets/js/core/db.js?v=b611b8c1`, `/assets/js/ui/filtros-globais.js?v=b611b8c1`, `/assets/js/ui/xlsx.js?v=b611b8c1`, `/assets/js/ui/tabela.js?v=b611b8c1`, `/assets/js/dados/cadastro-campos.js?v=b611b8c1`, `/assets/js/core/callables.js?v=b611b8c1`, `/assets/js/dados/listas.js?v=b611b8c1`, `/assets/js/ui/form-cadastro.js?v=b611b8c1`, `/assets/js/dados/dimensoes-taxonomia.js?v=b611b8c1`, `/assets/js/ui/suporte.js?v=b611b8c1`, `/assets/js/dimensoes/producao-dashboard.js?v=b611b8c1`, `/assets/js/controllers/dimensao.js?v=b611b8c1`
- **`public/redes/dimensoes/setor-nao-academico/index.html`:** `/assets/js/core/theme.js?v=b611b8c1`, `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`, `/assets/js/core/rotas.js?v=b611b8c1`, `/assets/js/ui/nav.js?v=b611b8c1`, `/assets/js/core/gate.js?v=b611b8c1`, `/assets/js/core/inatividade.js?v=b611b8c1`, `/assets/js/core/db.js?v=b611b8c1`, `/assets/js/ui/filtros-globais.js?v=b611b8c1`, `/assets/js/ui/xlsx.js?v=b611b8c1`, `/assets/js/ui/tabela.js?v=b611b8c1`, `/assets/js/dados/cadastro-campos.js?v=b611b8c1`, `/assets/js/core/callables.js?v=b611b8c1`, `/assets/js/dados/listas.js?v=b611b8c1`, `/assets/js/ui/form-cadastro.js?v=b611b8c1`, `/assets/js/dados/dimensoes-taxonomia.js?v=b611b8c1`, `/assets/js/ui/suporte.js?v=b611b8c1`, `/assets/js/dimensoes/setor-nao-academico-dashboard.js?v=b611b8c1`, `/assets/js/controllers/dimensao.js?v=b611b8c1`
- **`public/redes/estrutura/index.html`:** `/assets/js/core/theme.js?v=b611b8c1`, `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`, `/assets/js/core/rotas.js?v=b611b8c1`, `/assets/js/ui/nav.js?v=b611b8c1`, `/assets/js/core/gate.js?v=b611b8c1`, `/assets/js/core/inatividade.js?v=b611b8c1`, `/assets/js/core/db.js?v=b611b8c1`, `/assets/js/ui/xlsx.js?v=b611b8c1`, `/assets/js/ui/tabela.js?v=b611b8c1`, `/assets/js/dados/cadastro-campos.js?v=b611b8c1`, `/assets/js/dados/listas.js?v=b611b8c1`, `/assets/js/ui/form-cadastro.js?v=b611b8c1`, `/assets/js/core/callables.js?v=b611b8c1`, `/assets/js/ui/suporte.js?v=b611b8c1`, `/assets/js/controllers/configuracoes.js?v=b611b8c1`
- **`public/redes/index.html`:** `/assets/js/core/theme.js?v=b611b8c1`, `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`, `/assets/js/core/rotas.js?v=b611b8c1`, `/assets/js/controllers/index.js?v=b611b8c1`, `/assets/js/core/gate.js?v=b611b8c1`, `/assets/js/core/inatividade.js?v=b611b8c1`, `/assets/js/core/callables.js?v=b611b8c1`, `/assets/js/core/clarity.js?v=b611b8c1`
- **`public/redes/meus-dados/index.html`:** `/assets/js/core/theme.js?v=b611b8c1`, `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`, `/assets/js/core/rotas.js?v=b611b8c1`, `/assets/js/ui/nav.js?v=b611b8c1`, `/assets/js/core/gate.js?v=b611b8c1`, `/assets/js/core/inatividade.js?v=b611b8c1`, `/assets/js/core/db.js?v=b611b8c1`, `/assets/js/dados/listas.js?v=b611b8c1`, `/assets/js/ui/suporte.js?v=b611b8c1`, `/assets/js/controllers/meus-dados.js?v=b611b8c1`
- **`public/redes/orcamento/index.html`:** `/assets/js/core/theme.js?v=b611b8c1`, `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`, `/assets/js/core/rotas.js?v=b611b8c1`, `/assets/js/ui/nav.js?v=b611b8c1`, `/assets/js/core/gate.js?v=b611b8c1`, `/assets/js/core/inatividade.js?v=b611b8c1`, `/assets/js/core/db.js?v=b611b8c1`, `/assets/js/ui/filtros-globais.js?v=b611b8c1`, `/assets/js/ui/xlsx.js?v=b611b8c1`, `/assets/js/ui/tabela.js?v=b611b8c1`, `/assets/js/dados/cadastro-campos.js?v=b611b8c1`, `/assets/js/ui/form-cadastro.js?v=b611b8c1`, `/assets/js/dados/listas.js?v=b611b8c1`, `/assets/js/pedidos/pedido-itens.js?v=b611b8c1`, `/assets/js/pedidos/pedido-novo.js?v=b611b8c1`, `/assets/js/pedidos/bolsa-novo.js?v=b611b8c1`, `/assets/js/ui/suporte.js?v=b611b8c1`, `/assets/js/controllers/orcamento.js?v=b611b8c1`
- **`public/redes/painel/index.html`:** `/assets/js/core/theme.js?v=b611b8c1`, `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`, `/assets/js/core/rotas.js?v=b611b8c1`, `/assets/js/ui/nav.js?v=b611b8c1`, `/assets/js/core/gate.js?v=b611b8c1`, `/assets/js/core/inatividade.js?v=b611b8c1`, `/assets/js/core/db.js?v=b611b8c1`, `/assets/js/ui/filtros-globais.js?v=b611b8c1`, `/assets/js/dados/listas.js?v=b611b8c1`, `/assets/js/dados/dimensoes-taxonomia.js?v=b611b8c1`, `/assets/js/ui/suporte.js?v=b611b8c1`, `/assets/js/core/clarity.js?v=b611b8c1`, `/assets/js/controllers/painel-inicio.js?v=b611b8c1`
- **`public/redes/plano-acao/index.html`:** `/assets/js/core/theme.js?v=b611b8c1`, `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`, `/assets/js/core/rotas.js?v=b611b8c1`, `/assets/js/ui/nav.js?v=b611b8c1`, `/assets/js/core/gate.js?v=b611b8c1`, `/assets/js/core/inatividade.js?v=b611b8c1`, `/assets/js/core/db.js?v=b611b8c1`, `/assets/js/ui/filtros-globais.js?v=b611b8c1`, `/assets/js/dados/listas.js?v=b611b8c1`, `/assets/js/ui/form-cadastro.js?v=b611b8c1`, `/assets/js/ui/suporte.js?v=b611b8c1`, `/assets/js/controllers/plano-acao.js?v=b611b8c1`
- **`public/redes/plataforma/index.html`:** `/assets/js/core/theme.js?v=b611b8c1`, `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`, `/assets/js/core/rotas.js?v=b611b8c1`, `/assets/js/core/inatividade.js?v=b611b8c1`, `/assets/js/core/callables.js?v=b611b8c1`, `/assets/js/core/db.js?v=b611b8c1`, `/assets/js/ui/form-cadastro.js?v=b611b8c1`, `/assets/js/controllers/plataforma.js?v=b611b8c1`
- **`public/redes/relatorios/index.html`:** `/assets/js/core/theme.js?v=b611b8c1`, `/assets/js/core/i18n.js?v=b611b8c1`, `/assets/js/ui/aviso-cookies.js?v=b611b8c1`, `/assets/js/ui/acessibilidade.js?v=b611b8c1`, `/assets/js/core/rotas.js?v=b611b8c1`, `/assets/js/ui/nav.js?v=b611b8c1`, `/assets/js/core/gate.js?v=b611b8c1`, `/assets/js/core/inatividade.js?v=b611b8c1`, `/assets/js/core/db.js?v=b611b8c1`, `/assets/js/ui/filtros-globais.js?v=b611b8c1`, `/assets/js/ui/xlsx.js?v=b611b8c1`, `/assets/js/ui/tabela.js?v=b611b8c1`, `/assets/js/dados/cadastro-campos.js?v=b611b8c1`, `/assets/js/ui/form-cadastro.js?v=b611b8c1`, `/assets/js/pedidos/pedido-itens.js?v=b611b8c1`, `/assets/js/ui/suporte.js?v=b611b8c1`, `/assets/js/controllers/relatorios.js?v=b611b8c1`

## 6.2 Classificação de KPIs, Cards, Badges, Gráficos e Tabelas por Controlador/Tela
| Tela / Módulo JS | Elementos / KPIs / Visualizações | Classificação | Fonte Backend / Lógica Frontend |
|---|---|---|---|
| `public/redes/painel/index.html` + `painel-inicio.js` | Painel de situação da rede, checklist de etapas, cartões de atenção (`renderIdentidade`, `renderAtencao`, `renderConformidade`) | `CALCULADO_NO_BACKEND` + `CALCULADO_NO_FRONTEND` | Consome `/api/indicadores/{r}/painel-consolidado`, `/api/producoes/{r}/resumo-painel`, `/api/indicadores/{r}/baseline-items` e `orcamento`, complementados por `avaliarChecklist` e `coletarAtencao` no cliente. |
| `public/redes/diagnostico/index.html` + `diagnostico.js` | `#kpi-idh`, `#dg-comp-badge`, `#dg-ppg-badge`, `#dg-prog-badge`, `#dg-ppg-tbody` | `CALCULADO_NO_BACKEND` | Populados a partir de `/api/diagnostico/{r}/resumo-idhm`, `/conformidade`, `/progresso` e `/ies`. |
| `public/redes/diagnostico/index.html` + `diagnostico.js` | `#kpi-enviados`, `#kpi-baseline`, `#kpi-atual`, `#kpi-evolucao`, `#dg-radar-svg`, `#dg-matriz-tabela` | `CALCULADO_NO_FRONTEND` | Médias e deltas (`mediaDe`, `emparelhadas`, `fmtDelta`) e polígono SVG `#dg-radar-svg` calculados no navegador sobre `diagnostico` + `/baseline-items`. |
| `public/redes/beneficiarios/index.html` + `beneficiarios.js` | `#bn-badge-prontidao`, `#bn-badge-cobertura`, `#bn-badge-bolsas`, `#bn-badge-diversidade`, `#bn-badge-academico`, `#bn-tabela` | `CALCULADO_NO_FRONTEND` | Os 5 painéis/badges e os 7 filtros locais (`#filtro-*`) calculam contagens em memória sobre `estado.itens`. |
| `public/redes/orcamento/index.html` + `orcamento.js` | Execução consolidada por rubrica/ano (`/api/orcamento/{r}/execucao`) | `CALCULADO_NO_BACKEND` | Endpoint de agregação financeira no servidor (`/execucao`), usando `CGT_FILTROS_GLOBAIS.queryString()`. |
| `public/redes/orcamento/index.html` + `orcamento.js` | Visão plurianual, alertas de duplicidade (`duplicidades`), fluxos (`renderFluxo`), visão por IES (`renderPorIes`) | `CALCULADO_NO_FRONTEND` | Reagrupamentos client-side sobre `orcamento`, `pedidos`, `repasses`, `despesas`, `contrapartidas` e `faps`. |
| `public/redes/plano-acao/index.html` + `plano-acao.js` | `renderKPIs()`, `progressoTema()`, barras de metas e faltas (`renderFaltas`, `renderMetas`) | `CALCULADO_NO_FRONTEND` | Percentuais e metas calculados em memória com `CGT_DB` / `/api/planejamento/{r}/planos/{id}` (`CGT_FILTROS_GLOBAIS.aoMudar` sem `queryString`). |
| `public/redes/relatorios/index.html` + `relatorios.js` | `#rp-kpi-n`, `#rp-kpi-valor`, `#rp-kpi-aprovados`, `#rp-kpi-fila`, `#rp-kpi-periodo` | `CALCULADO_NO_FRONTEND` | Somatórios e filtros em memória sobre `estado.pedidos` (linhas 4549-4562). |
| `public/redes/relatorios/index.html` + `relatorios.js` | Quadro `#rl-tabela` e painel de cumprimento de metas Anual | `CALCULADO_NO_BACKEND` | Consome `/api/indicadores/{r}/cumprimento-metas/ano_2`, `/api/relatorios/{r}` e `/api/governanca/{r}/marcos`. |
| `public/redes/dimensoes/*.html` (7 dimensões) + `dimensao.js` + `dimensoes/*-dashboard.js` | Dashboards D1–D7 (cards, tabelas de blocos, mapas `mapa-cooperacao.js`/`convenios-mapa.js`, SVG/gráficos) | `CALCULADO_NO_BACKEND` + `CALCULADO_NO_FRONTEND` | `dimensao.js` usa `CGT_FILTROS_GLOBAIS.queryString()` para APIs e atualiza painéis locais com `*-dashboard.js`. |
| `public/redes/index.html` + `hero-widget.js` | Globo 3D interativo em `<canvas>` (`initGlobe`), arcos Bezier de países, áudio/logos | `HARDCODED` | Coordenadas, pontos continentais, arcos e logotipos definidos estaticamente no script widget. |
| `public/redes/estrutura/index.html` + `configuracoes.js` | Abas de gestão de rede, membros, temas, projetos, diagnósticos e vigência | `CALCULADO_NO_BACKEND` + `CALCULADO_NO_FRONTEND` | Chama `/api/diagnostico`, `/api/planejamento`, `/api/membros`, `/api/redes` e tabula com `CGT_TABELA`. |
| `public/redes/plataforma/index.html` + `plataforma.js` | Painel multi-rede da plataforma, chamados globais e status de contratos | `CALCULADO_NO_BACKEND` | Consome `/api/redes/` e `/api/__global__/chamados` (`situacaoDoContrato` calculada no frontend). |

## 6.3 Mapeamento de Integração com `CGT_FILTROS_GLOBAIS` (`filtros-globais.js`) vs Filtros Locais
| Arquivo JS | Linhas | Registra `aoMudar`? | Envia `queryString()`/`ler()` ao Backend? | Observação de Lacuna / Comportamento |
|---|---:|---|---|---|
| `public/assets/js/controllers/beneficiarios.js` | 952 | `False` | `False` | Filtros locais / reatividade sem `queryString()` nas fetches. |
| `public/assets/js/controllers/cadastro-page.js` | 8649 | `False` | `False` | Filtros locais / reatividade sem `queryString()` nas fetches. |
| `public/assets/js/controllers/configuracoes.js` | 4469 | `True` | `False` | Filtros locais / reatividade sem `queryString()` nas fetches. |
| `public/assets/js/controllers/dimensao.js` | 3915 | `True` | `True` | Aplica `queryString()` nas chamadas HTTP. |
| `public/assets/js/controllers/orcamento.js` | 1950 | `True` | `True` | Aplica `queryString()` nas chamadas HTTP. |
| `public/assets/js/controllers/painel-inicio.js` | 759 | `True` | `False` | **LACUNA (`painel-inicio.js:166-169`)**: escuta `aoMudar`, mas chama 4 APIs sem anexar `queryString()`. |
| `public/assets/js/controllers/plano-acao.js` | 1307 | `True` | `False` | Filtros locais / reatividade sem `queryString()` nas fetches. |
| `public/assets/js/controllers/plataforma.js` | 1007 | `False` | `False` | Filtros locais / reatividade sem `queryString()` nas fetches. |
| `public/assets/js/controllers/relatorios.js` | 4961 | `True` | `False` | Filtros locais / reatividade sem `queryString()` nas fetches. |
| `public/assets/js/dimensoes/casa-dashboard.js` | 532 | `False` | `False` | Filtros locais / reatividade sem `queryString()` nas fetches. |
| `public/assets/js/dimensoes/curriculo-dashboard.js` | 575 | `False` | `False` | Filtros locais / reatividade sem `queryString()` nas fetches. |
| `public/assets/js/dimensoes/governanca-dashboard.js` | 1095 | `False` | `False` | Filtros locais / reatividade sem `queryString()` nas fetches. |
| `public/assets/js/dimensoes/mapa-cooperacao.js` | 1829 | `False` | `False` | Filtros locais / reatividade sem `queryString()` nas fetches. |
| `public/assets/js/dimensoes/mobilidade-dashboard.js` | 1453 | `False` | `False` | Filtros locais / reatividade sem `queryString()` nas fetches. |
| `public/assets/js/dimensoes/producao-dashboard.js` | 234 | `False` | `True` | Aplica `queryString()` nas chamadas HTTP. |
| `public/assets/js/dimensoes/setor-nao-academico-dashboard.js` | 1216 | `False` | `False` | Filtros locais / reatividade sem `queryString()` nas fetches. |
| `public/assets/js/ui/filtros-globais.js` | 450 | `True` | `True` | Aplica `queryString()` nas chamadas HTTP. |
| `public/assets/js/ui/tabela.js` | 1188 | `False` | `False` | Filtros locais / reatividade sem `queryString()` nas fetches. |

---

# SEÇÃO 7 — Checklist de Smoke Check e Pontos Críticos de Validação
| # | Área | Risco / Sintoma Auditado | Arquivo / Rota Afetada | Ação de Verificação Recomendada |
|---:|---|---|---|---|
| 1 | Edição Genérica (404) | `cadastro-page.js:7707` abre `GET /{colecao}/{id}` sem rota existente | `diagnostico`, `compartilhamento_infraestrutura`, `faps`, `marcos_governanca`, `tema_ppg`, `despesas` | Testar clique em 'Editar' em todas essas abas no navegador e confirmar HTTP 200 ou ajustar mapeamento |
| 2 | Missões Trabalho (500) | Opção `'gestor_comite'` não existe em `ck_missoes_categoria_membro` | `cadastro-campos.js:4185` × `app/models/mobilidade.py:325` | Enviar formulário de missão com `gestor_comite` em staging e validar se gera CheckViolation |
| 3 | Despesas (422) | Campos divergentes entre `cadastro-campos.js` (`favorecido_nome`) e `RegistrarDespesaPayload` (`favorecido`) | `POST /api/orcamento/{rede}/registrar-despesa` e `POST /api/{rede}/despesas` (410) | Testar submissão de despesa pelo formulário modal e conferir payload aceito |
| 4 | Perda Silenciosa | `reunioes` e `editais_internos` com campos fora do `*Payload` relacional | `app/schemas/colecoes_onda0.py` | Validar se UI posta `editais_internos` em `/api/mobilidade/{rede}/editais-internos` e remover campos órfãos em `reunioes` |
| 5 | Acordo Cooperação | `is_parceiro_nao_academico` presente no schema, ausente no ORM e `cooperacao_service.py` | `app/schemas/cooperacao.py` × `app/models/cooperacao.py` | Testar criação de acordo marcando parceiro não acadêmico e conferir persistência |
| 6 | Filtros Globais Painel | `painel-inicio.js:166-169` recarrega no `aoMudar`, mas não envia `queryString()` | `GET /api/indicadores/{r}/painel-consolidado`, `/baseline-items`, `/resumo-painel` | Trocar IES/Ano/Tema no topo em `/redes/painel/` e checar Query String na aba Network |
| 7 | Query Params Ignorados | 7 rotas `GET` declaram `tema_id` ou `ano` sem filtrar | `diagnostico.py:101`, `governanca.py:51`, `membros.py:159`, `planejamento.py:48,269,355,558` | Consultar endpoints com `?ano=2025&tema_id=x` e validar diferença na resposta |
| 8 | Rede Pública | `GET /api/redes/{rede_id}` usa `obter_usuario_opcional` e retorna `**config` | `app/routers/redes.py:40` | Testar requisição anônima sem Cookie/Bearer e verificar se `config` expõe dados sensíveis |
| 9 | Hook Inativo | `on_producao_write` registrado em `hooks_init.py:33`, nunca disparado | `app/services/hooks/producao_hooks.py` × `producoes_service.py` | Inserir produção científica e verificar se o efeito esperado do hook deveria disparar |
| 10 | Modelo Fantasma | `DimensaoBaseline` no ORM cuja tabela `dimensao_baseline` já sofreu `DROP TABLE` | `app/models/indicadores.py:138` × `34e0b9a0b1c2` | Garantir que nenhum import ou query acione `DimensaoBaseline` contra PostgreSQL |

# SEÇÃO 8 — Resumo Quantitativo Consolidado e Indicadores da Radiografia
| Dimensão Auditada | Métrica | Quantidade Verificada |
|---|---|---:|
| Seção 0 — Integridade | Módulos `app/` com análise de imports internos | 143 |
| Seção 0 — Integridade | Validadores / normalizadores em `app/schemas/` | 284 |
| Seção 0 — Integridade | Símbolos públicos em `app/services/` | 376 |
| Seção 0 — Integridade | Símbolos de serviço sem chamadores (`FUNÇÃO_NÃO_UTILIZADA`) | 2 |
| Seção 1 — Persistência | Modelos ORM em `app/models/` | 88 |
| Seção 1 — Persistência | Colunas ORM totais mapeadas | 1527 |
| Seção 1 — Persistência | CheckConstraints ativas extraídas das migrations | 122 |
| Seção 1 — Persistência | Colunas de domínio controlado / Sem proteção (`[SEM_PROTEÇÃO]`) | 153 / 29 |
| Seção 1 — Persistência | Colunas JSONB no ORM | 43 |
| Seção 1 — Persistência | Colunas de referência sem FK (`INTEGRIDADE_REFERENCIAL_AUSENTE`) | 147 |
| Seção 1 — Persistência | Migrations Alembic na cadeia linear (`c0ffee0001ab` → `k2f3a4b5c6d7`) | 87 |
| Seção 2 — Contratos | Enums Python canônicos | 34 |
| Seção 2 — Contratos | Classes Pydantic em `app/schemas/` | 290 |
| Seção 2 — Contratos | Pares de paridade Schema × ORM | 103 |
| Seção 3 — API FastAPI | Endpoints FastAPI totais (estáticos + 80 dinâmicos + `/health` + `/`) | 381 |
| Seção 4 — Assíncrono | Arquivos em `app/tasks/` (13 coletores, 9 crons, 1 monitoring, 5 lib, scheduler) | 29 |
| Seção 4 — Assíncrono | Cloud Functions em `CALLABLE_REGISTRY` (`functions.py`) | 22 |
| Seção 5 — Frontend Forms | Coleções em `CGT_CAMPOS` / Total de campos declarados | 38 / 633 |
| Seção 5 — Frontend Forms | Blocos em `dimensoes-taxonomia.js` / Enums em `listas.js` | 25 / 32 |
| Seção 6 — Telas & Dashboards | Páginas HTML auditadas em `public/**/*.html` | 21 |

Observação editorial do protocolo: `docs/specs/radiografia.md` menciona `docs/specs/result_radiografia.md` na linha 4 e determina `docs/specs/INVENTARIO_INTEGRAL_GAIA_POS_FIX3.md` na seção `## ENTREGÁVEL OBRIGATÓRIO` (linha 18). Este documento foi gravado exclusivamente em `docs/specs/INVENTARIO_INTEGRAL_GAIA_POS_FIX3.md`.
