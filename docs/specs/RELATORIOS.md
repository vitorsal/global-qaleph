# Relatórios, Monitoramento e Prestação de Contas — QAleph Global

Este documento descreve como o módulo de **Relatórios e Prestação de Contas** funciona hoje no sistema, cobrindo o catálogo de peças CAPES implementado no frontend (`public/assets/js/controllers/relatorios.js`), a API e serviços de backend (`app/routers/relatorios.py`, `app/services/relatorios_service.py`) e o dossiê de solicitações individuais de recursos.

---

## 1. Arquitetura Atual do Módulo

A tela `/{rede}/relatorios` (`public/redes/relatorios/index.html` + `public/assets/js/controllers/relatorios.js`) possui duas seções controladas pelo papel do usuário autenticado:

| Papel | Seção de Peças CAPES (`#rl-pecas`) | Seção de Solicitações Individuais / Dossiê (`#rp-secao`) |
|---|---|---|
| `comite_administrativo`, `comite_gestor`, `plataforma` | Sim — calendário, prontidão, regra dos 80%, registro de envio e documentos comprobatórios | Sim — consulta e exportação de pedidos |
| `coord_tema`, `representante_programa`, `beneficiario` | Não | Sim — dossiê das solicitações no seu escopo |

Na API backend (`app/routers/relatorios.py` + `app/services/relatorios_service.py`), os registros formais de relatórios e prestações persistem na tabela `relatorios_prestacao_contas` (`app/models/relatorios.py`) com cálculo de completude, envio com protocolo SEI, registro de parecer da CAPES, registro de devoluções ao erário e exportação consolidada.

---

## 2. Peças de Monitoramento e Prestação de Contas no Catálogo Frontend (`window.CGT_RELATORIOS`)

Definidas em `public/assets/js/controllers/relatorios.js`, somando **8 peças**:

| ID (`CGT_RELATORIOS`) | Peça | Nível | Quando vence | Base normativa | Herda de |
|---|---|---|---|---|---|
| `relatorio_anual` | Relatório Anual de Monitoramento | `rede` | Ao término do 1º e do 3º ano de financiamento | Edital 13/2025, item 27.3-I | — |
| `avaliacao_intermediaria` | Avaliação Intermediária | `rede` | Ao final do 2º ano (decide continuidade — item 27.6) | Edital 13/2025, item 27.3-II | `relatorio_anual` |
| `avaliacao_final` | Avaliação Final | `rede` | 90 dias após o fim da vigência dos projetos | Edital 13/2025, item 27.3-III | `avaliacao_intermediaria` |
| `indicadores_evolucao` | Formulário de indicadores de evolução | `rede` | Contínuo, desde a implementação | Edital 13/2025, item 27.4 e Anexo III | — |
| `relatorio_tecnico_parcial` | Relatório parcial de atividades do projeto | `projeto` | Data-limite fixada na documentação de concessão | Portaria 08/2018, art. 59; Anexo X, Cláusula Quarta, XXII | — |
| `relatorio_tecnico_final` | Relatório final de atividades do projeto | `projeto` | Até 30 dias após o encerramento da vigência | Portaria 08/2018, art. 61 | `relatorio_tecnico_parcial` |
| `prestacao_contas_anual` | Prestação de contas anual | `instrumento de repasse` | Até 60 dias após o fim de cada ano de vigência | Portaria 08/2018, art. 70; Portaria 37/2026 (revogou 59/2013); Edital 28 | — |
| `prestacao_contas_final` | Prestação de contas final | `instrumento de repasse` | Até 60 dias ao encerramento do instrumento | Edital 28; Portaria 37/2026 (revogou 59/2013) | `prestacao_contas_anual` |

### 2.1 Composição de campos por peça em `CGT_RELATORIOS`

#### `relatorio_anual` (32 blocos de seção)

| Seção | Coleção lida | Campos verificados |
|---|---|---|
| 1. Identificação | `redes` | `nome`, `sigla`, `ies_coordenadora`, `vigencia` |
| 1. Identificação | `painel` | `periodo_inicio`, `periodo_fim`, `atualizado_em`, `rede_nome`, `tecnico_capes` |
| 1. Identificação | `termos` | `tipo`, `data_assinatura`, `vigencia_inicio`, `vigencia_fim`, `numero_processo` |
| 1. Identificação | `diagnostico` | `sigla`, `papel`, `nome_completo`, `cnpj`, `municipio`, `uf` |
| 2. Governança | `governanca` | `justificativa_composicao_rede`, `responsabilidades_comite_gestor`, `responsabilidades_comite_administrativo`, `estrategias`, `controle_monitoramento` |
| 2. Governança | `membros` | `nome`, `cargo`, `ies`, `papeis`, `titularidade`, `mandato`, `data_indicacao` |
| 2. Governança | `reunioes` | `instancia`, `data`, `primeira_reuniao`, `pauta`, `deliberacoes`, `arquivo_ata` |
| 3. Plano de Ação | `temas` | `numero`, `nome`, `objetivos`, `justificativa`, `coordenador`, `ods`, `politicas`, `ies_participantes`, `grandes_areas` |
| 3. Plano de Ação | `planos` | `tema`, `numero`, `titulo`, `descricao`, `ies`, `data_inicio`, `data_fim`, `prazo`, `status`, `progresso`, `reduz_assimetrias`, `justificativa_nao_execucao`, `indicadores[].nome`, `indicadores[].natureza`, `indicadores[].unidade`, `indicadores[].situacao_atual`, `indicadores[].meta_intermediaria`, `indicadores[].meta_final`, `indicadores[].valor` |
| 3. Plano de Ação | `plano_acao_pei` | `ies`, `status`, `data_envio` |
| 4. Indicadores (Anexo III) | `dimensoes` | `dim`, `nome`, `valor`, `meta`, `periodo_referencia`, `ies`, `ppg`, `fonte_auto`, `atualizado_em` |
| 4. Indicadores (Anexo III) | `dimensoes_baseline` | `ies`, `vals` |
| 4. Indicadores (Anexo III) | `diagnostico` | `base`, `atual` |
| 5. Cooperação | `convenios` | `titulo`, `instituicao`, `pais`, `regiao`, `tipo`, `status`, `inicio`, `fim`, `ies`, `tema`, `resultados`, `beneficiados_cotutela`, `beneficiados_dupla_titulacao` |
| 5. Cooperação | `curriculo_internacional` | `registro`, `nome`, `idioma`, `ies`, `periodo`, `discentes_matriculados`, `publico_internacional`, `paises_representados` |
| 5. Cooperação | `setor_nao_academico` | `nome_organizacao`, `tipo_parceiro`, `pais`, `ies`, `tema`, `foco`, `resultado`, `destaque_impacto` |
| 6. Mobilidade e bolsas | `mobilidade` | `sentido`, `ambito`, `modalidade`, `vinculo`, `pais`, `regiao`, `ies`, `data_inicio`, `data_fim`, `dias`, `formato`, `finalidade`, `custo`, `fonte_recurso` |
| 6. Mobilidade e bolsas | `bolsas` | `tipo`, `destino`, `nivel_formacao`, `data_inicio`, `data_fim`, `situacao`, `unidade_alocacao`, `ies_anfitria`, `instituicao_destino`, `pais_destino`, `exercicio`, `valor_mensal`, `moeda` |
| 6. Mobilidade e bolsas | `bolsas_cotas` | `ano`, `modalidade`, `quantidade`, `valor_total`, `valor_original_aprovado`, `alocacao_instancia` |
| 6. Mobilidade e bolsas | `beneficiarios` | `genero`, `pcd`, `faixa_socioeconomica`, `raca_cor`, `ies`, `ppg`, `vinculo` |
| 6. Mobilidade e bolsas | `editais_internos` | `numero`, `titulo`, `ies_emissora`, `criterios_merito`, `criterios_inelegibilidade`, `canais_divulgacao`, `data_publicacao`, `recursos` |
| 7. Produção | `producao_cientifica` | `titulo`, `tipo`, `subtipo`, `veiculo_internacional`, `coautoria`, `acesso_aberto`, `doi`, `data`, `tema`, `ies`, `cita_capes`, `ods` |
| 7. Produção | `propriedade_intelectual` | `tipo`, `titulo`, `numero_deposito`, `data_deposito`, `titulares`, `data_comunicacao_capes`, `licenciamento` |
| 8. Orçamento | `orcamento` | `exercicio`, `nivel`, `rubrica`, `natureza_despesa`, `escopo`, `nome`, `ies_tema`, `solicitado`, `aprovado`, `valor_empenhado`, `executado`, `fonte` |
| 8. Orçamento | `despesas` | `tipo_despesa`, `subtipo_despesa`, `data_despesa`, `favorecido`, `numero_comprovante`, `analise` |
| 8. Orçamento | `contrapartidas` | `ies`, `tipo`, `descricao`, `valor_estimado`, `exercicio`, `comprovacao` |
| 8. Orçamento | `faps` | `fap`, `uf`, `ies_beneficiaria`, `itens_fomentados`, `valor_repassado`, `valor_executado` |
| 9. Riscos e comunicação | `riscos` | `titulo`, `probabilidade`, `impacto`, `mitigacao`, `responsavel`, `status`, `revisado_em` |
| 9. Riscos e comunicação | `comunicacao` | `titulo`, `tipo`, `canal`, `data`, `link`, `cita_capes` |
| 9. Riscos e comunicação | `comunicacao_ppgs` | `ppg`, `ies`, `traduzido`, `idiomas`, `link` |
| Anexos | `documentos` | `escopo`, `tipo`, `etapa`, `prazo`, `data_envio`, `status`, `arquivo` |
| Anexos | `relatorios` | `tipo`, `ano_referencia`, `prazo`, `data_envio`, `protocolo_sei`, `status`, `parecer_capes` |

#### `avaliacao_intermediaria` (herda as 32 seções de `relatorio_anual` + 3 próprias de `0. Veredito`)

| Seção própria | Coleção | Campos |
|---|---|---|
| 0. Veredito | `planos` | `indicadores[].meta_intermediaria`, `indicadores[].valor`, `indicadores[].natureza`, `justificativa_nao_execucao` |
| 0. Veredito | `relatorios` | `percentual_metas_cumpridas`, `justificativa_nao_execucao` |
| 0. Veredito | `dimensoes` | `valor`, `meta`, `periodo_referencia` |

#### `avaliacao_final` (herda `avaliacao_intermediaria` + 6 próprias de `10. Resultados` e `11. Encerramento`)

| Seção própria | Coleção | Campos |
|---|---|---|
| 10. Resultados | `producao_cientifica` | `impactos_obtidos_esperados`, `resultados_obtidos_esperados`, `destaque_impacto_sociedade` |
| 10. Resultados | `convenios` | `resultados` |
| 10. Resultados | `setor_nao_academico` | `resultado`, `destaque_impacto`, `evidencia` |
| 10. Resultados | `propriedade_intelectual` | `vantagens_auferidas`, `licenciamento` |
| 11. Encerramento | `bolsas` | `encerramento`, `entregaveis_previstos`, `intersticio`, `data_retorno_brasil` |
| 11. Encerramento | `termos` | `status`, `vigencia_fim`, `data_envio_capes` |

#### `indicadores_evolucao` (18 blocos)

Cobre `dimensoes`, `dimensoes_baseline`, e cruzamentos por dimensão D1–D7 sobre `diagnostico`, `plano_acao_pei`, `convenios`, `projetos`, `curriculo_internacional`, `mobilidade`, `bolsas`, `producao_cientifica`, `propriedade_intelectual` e `setor_nao_academico`.

#### `relatorio_tecnico_parcial` e `relatorio_tecnico_final` (nível `projeto`)

- **Parcial (11 blocos)**: `projetos`, `beneficiarios`, `mobilidade`, `bolsas`, `afastamentos`, `producao_cientifica`, `propriedade_intelectual`, `despesas` e planejamento da próxima etapa (`projetos.relatorios`, `projetos.prestacao_contas`).
- **Final (13 blocos, herda parcial)**: substitui o bloco de próxima etapa por `Encerramento` (`projetos.evento_coordenacao`, `projetos.status`, `projetos.data_fim`, `bolsas.encerramento`, `bolsas.data_retorno_brasil`, `bolsas.entregaveis_previstos`, `projetos.relatorios`, `projetos.prestacao_contas`).

#### `prestacao_contas_anual` e `prestacao_contas_final` (nível `instrumento de repasse`)

- **Anual (11 blocos)**: `repasses` (`tipo_instrumento`, `numero_processo`, `numero_auxpe`, `vigencia`, `situacao`, `cronograma_desembolso`, `parcelas`, `rendimentos_aplicacao`, `cartao_pesquisa`, `diligencias`, `prorrogacao`, `prazo_prestacao_contas`, `declaracao_veracidade`), `diagnostico`, `orcamento`, `despesas`, `pedidos`, `bolsas`, `documentos`.
- **Final (14 blocos, herda anual)**: acrescenta `Encerramento` (`repasses`, `despesas.devolucao_gru`, `termos`).

---

## 3. Regra dos 80% e Validação no Backend

- **Frontend (`public/assets/js/core/db.js` — `metasDoPlano`)**: lê `indicadores_metas` e `indicadores` dentro das ações de `planos` (excluindo registros `tipo === 'plano_estrategico'`). Para quantitativos com meta numérica `> 0`, considera cumprida quando `atual >= meta`; para qualitativos com meta preenchida, considera cumprida quando `cumprida_2_ano === true` (ou `cumprida_final === true` na avaliação final).
- **Backend — Cumprimento por IES (`GET /api/relatorios/{rede_id}/cumprimento-metas-ies`)**: consulta a view `vw_cumprimento_metas_ies` calculando a média por IES de `LEAST((COALESCE(valor, 0) / meta) * 100, 100)` sobre `dimensao_indicador` com `meta > 0`, marcando `atende_regra_80 = (percentual_cumprimento >= 80.0)`.
- **Backend — Trava de envio (`POST /api/relatorios/{rede_id}/{rel_id}/enviar`)**: em `app/services/relatorios_service.py`, `META_MINIMA_PERCENTUAL = 80` e `MIN_JUSTIFICATIVA = 80` caracteres. Se `percentual_metas_cumpridas < 80` e `justificativa_nao_execucao` tiver menos de 80 caracteres, o envio é rejeitado com HTTP 400.

---

## 4. API de Relatórios e Prestação de Contas (`app/routers/relatorios.py`)

### 4.1 Tipos e status no PostgreSQL (`relatorios_prestacao_contas`)

- **Tipos aceitos na constraint `ck_relatorios_tipo`**: `PRESTACAO_CONTAS_ANUAL`, `PRESTACAO_CONTAS_FINAL`, `PRESTACAO_CONTAS_FINANCEIRA`, `RELATORIO_ANUAL_MONITORAMENTO`, `AVALIACAO_INTERMEDIARIA`, `AVALIACAO_FINAL`, `INDICADORES_EVOLUCAO`.
- **Status na coluna `status` (`ck_relatorios_status`)**: `PENDENTE`, `EM_PREENCHIMENTO`, `CONCLUIDO`, `ENVIADO`, `APROVADO`.
- **Status nas 5 peças consolidadas (`GET /api/relatorios/{rede_id}/status`)**: avalia `PRESTACAO_CONTAS_FINANCEIRA`, `RELATORIO_ANUAL_MONITORAMENTO`, `AVALIACAO_INTERMEDIARIA`, `AVALIACAO_FINAL` e `INDICADORES_EVOLUCAO` contra `CAMPOS_OBRIGATORIOS_POR_TIPO` (em `relatorios_service.py`) e retorna `completude_global` + `itens_pendentes`.
- **Ciclo de vida da entrega (`_entrega` em `conteudo` JSONB)**:
  - `registrar_envio_relatorio`: exige `protocolo_sei`, `arquivo_id`/`arquivo`, `data_envio` não futura e regra dos 80%.
  - `registrar_parecer_relatorio`: transiciona `enviado`/`em_analise` → `aprovado` | `com_pendencia` (exige lista `pendencias`) | `reprovado`; em peças com `decide_continuidade`, grava `decisao_continuidade` (`aprovada` | `condicionada` | `negada`).
  - `registrar_devolucao_relatorio`: registra devoluções de recurso com `valor > 0`, `motivo`, `data`, `numero_gru` e `comprovante` sem alterar o status da entrega.
  - `gerar_cronograma_relatorios` (`POST /api/functions/gerarCronogramaRelatorios`): gera as 5 entregas anuais (`anual_{ano}`), calculando prazos a partir da vigência em `painel_config`/`redes`.
- **Exportação (`GET /api/relatorios/{rede_id}/{tipo_relatorio}/exportar?formato=`)**: suporta `json`, `csv`, `xlsx` e `pdf`.

---

## 5. Dossiê de Pedidos (`Solicitações Individuais` em `relatorios.js`)

Na metade `#rp-secao` da tela `/{rede}/relatorios`, a função `dossie()` em `public/assets/js/controllers/relatorios.js` gera o extrato auditável dos pedidos de gasto (excluindo rascunhos, ordenados do mais antigo para o mais recente):

- **Escopo**: para `comite_administrativo` e `comite_gestor`, lista os pedidos da rede/escopo; para os demais papéis, filtra pelas solicitações do usuário (`criadoPor` / `solicitante_email`).
- **Conteúdo do dossiê**: cabeçalho, identificação, objeto do pedido, destino/período, formulário preenchido, memória de cálculo com câmbio e parcelas, norma do item, obrigações, situação dos anexos, prestação de contas, decisão e trilha de histórico.
- **Formatos exportados**:
  - **PDF individual ou consolidado (com folha de rosto)** via impressão CSS (`#rl-impressao` e prévia `#rl-modal-previa`).
  - **XLSX (`abasXlsx`)**: 6 abas vinculadas por `Código` (resumo, memória de cálculo, formulário, documentos, prestação de contas e histórico).
  - **CSV (`linhasCsv`)**: resumo tabular (uma linha por pedido).
