# AUDITORIA NORMATIVA E DE CONFORMIDADE — SISTEMA qaleph/GAIA × CAPES-GLOBAL.EDU

**Protocolo executado:** `docs/specs/auditoria.md`
**Insumo técnico:** `docs/specs/INVENTARIO_INTEGRAL_GAIA_POS_FIX3.md` (Radiografia Estática Integral — 88 modelos ORM, 1527 colunas, 161 CheckConstraints, 290 schemas Pydantic, 381 endpoints, 633 campos de formulário)
**Base normativa:** `C:\Users\perei\Documentos\Qaleph\CAPES Global.edu - Documentos e Extracao\documentos_md` (40 arquivos `.md`)
**Fase auditada:** execução, monitoramento e prestação de contas da Rede GAIA (aprovada — colocação 29 do Resultado Final de 20/03/2026)
**Data da auditoria:** 25/11/2026
**Head Alembic no momento da auditoria:** `k2f3a4b5c6d7`

---

## NOTA METODOLÓGICA E CORREÇÕES DE PREMISSA DO PROTOCOLO

Três premissas do protocolo de auditoria (`docs/specs/auditoria.md`) não se confirmam contra a base normativa e são registradas aqui para que nenhuma conclusão derive de atribuição normativa incorreta:

1. **"Portaria 132/2016: 7 a 20 dias, ½ diária no 1º e último dia"** — a Portaria CAPES nº 132/2016 **não** contém nenhuma dessas duas regras. Ela fixa apenas valores (auxílio diário no País R$ 320,00; Exterior por Grupo de países A=USD 180, B=260, C=310, D=370) e as vedações de acumulação (§1º e §2º do Art. 1º). A janela de **7 a 20 dias** consta do **item 13.2 do Edital nº 13/2025** e do **Manual AUXPE, Seção 3.1**; a regra de **meia diária no primeiro e no último dia** consta do **§8º do art. 16 da Portaria CAPES nº 8/2018** (Regulamento Geral para Projetos Internacionais) e do **Manual AUXPE, Seção 3.2 (box ATENÇÃO)**. O código do sistema (`app/schemas/mobilidade.py:1098-1102`) atribui a regra de 7–20 dias à "Portaria 132/2016 e Anexo V" — citação normativa incorreta na mensagem de erro (ver ID **N-01**).
2. **"Manual AUXPE Seção 6 (prestação de contas)" e "Manual Seção 9"** — o Manual AUXPE (maio/2026, v1.0) possui **7 seções**. A Seção 6 é "ACOMPANHAMENTO E AVALIAÇÃO" (relatórios anuais, avaliação intermediária e final, regra dos 80%) e a Seção 7 é a lista de normativos. **Não existe Seção 9**, nem seção específica de prestação de contas no Manual AUXPE. As regras de prestação de contas aplicáveis estão na **Portaria CAPES nº 8/2018, arts. 70 a 75** (prestação anual em até 60 dias após o fim de cada ano de vigência; final ao término) e no **item 28 do Edital**, que remete à **Portaria CAPES nº 59/2013** — documento **ausente da pasta**.
3. **"Todos os itens `RISCO_TENANT` e `VAZAMENTO_TENANT` com severidade Crítica" (Onda 1 bloqueante)** — a radiografia registra **1 (um)** item `RISCO_TENANT` e **zero** `VAZAMENTO_TENANT`. A Onda 1 existe, mas com escopo de um único endpoint (ver ID **T-01**), e não bloqueia materialmente as demais ondas.

Correção adicional sobre o insumo técnico: a classificação `ORM_ONLY` da Seção 1.2.1 da radiografia contém **11 falsos positivos**, porque o extrator não reconheceu constraints declaradas inline em `CREATE TABLE` dentro de `op.execute()` nas migrations. Esta auditoria reverificou nome por nome as 39 constraints `ORM_ONLY` contra `app/db/migrations/versions/` e confirmou que **28 estão realmente ausentes do banco físico** (ver Seção 6.3 e IDs **CK-01** a **CK-28**).

---

# SEÇÃO 0 — INVENTÁRIO DA BASE NORMATIVA CARREGADA

| # | Arquivo | Tipo | Data / Versão | Relevância p/ execução |
|---:|---|---|---|---|
| 1 | `14072025_Edital_2636183_SEI_2634820_Edital_N__13_2025.md` | Edital original (itens 1–30) | 14/07/2025 | **Alta** |
| 2 | `18082025_Edital_2659633_SEI_2657568_Edital_13_2025.md` | Alteração 1 — itens 5.1.2 e 5.3 | 18/08/2025 | Baixa (composição/inscrição) |
| 3 | `22092025_Edital_2685545_SEI_2685287_Edital_N__13_2025___ALTERACAO.md` | Alteração 2 — item 20.3 (documentação) | 22/09/2025 | Média (documentos obrigatórios) |
| 4 | `16042026_Edital_2804104_SEI_2803147_Edital_n__13_2025___ALTERACAO.md` | Alteração 3 — itens 13.1.1 e 13.1.2 (**AUXPE como instrumento do Comitê Gestor**; Portaria 37/2026) | 16/04/2026 | **Alta** |
| 5 | `edital_2867819_sei_2866423_edital_n__13_2025.md` | Alteração 4 — Anexo I item 27 (pós-graduandos = mestrado **ou** doutorado) | 27/07/2026 | **Alta** (elegibilidade de bolsista) |
| 6 | `14072025_Edital_2633445_Anexo_I___Das_Definicoes.md` | Anexo I — 44 definições | 14/07/2025 | **Alta** |
| 7 | `14072025_Edital_2633448_Anexo_II___Merito_formatado__2_.md` | Anexo II — critérios de mérito, cotas de produção, IDH-M ≤ 0,699, distribuição equitativa | 14/07/2025 | **Alta** (baseline) |
| 8 | `14072025_Edital_2633450_Anexo_III___Avaliacao_de_impacto_do_Edital__1_.md` | Anexo III — descrição conceitual das 7 Dimensões | 14/07/2025 | **Alta** |
| 9 | `14072025_Edital_2633452_Anexo_IV_Lista_de_Politicas_Publicas_Voltadas_as_Prioridades_Brasileiras__2_.md` | Anexo IV — lista de políticas públicas | 14/07/2025 | Média |
| 10 | `14072025_Edital_2633460_Anexo_V___Itens_de_Custeio__1_.md` | Anexo V — custeio, auxílio diário, seguro USD 90, manutenção BRL 10.000/ano | 14/07/2025 | **Alta** |
| 11 | `14072025_Edital_2633468_Anexo_VI___Itens_de_Bolsa_Exterior.md` | Anexo VI — totais de bolsa no exterior por vigência | 14/07/2025 | **Alta** |
| 12 | `14072025_Edital_2633475_Anexo_VII___Itens_de_Bolsa_Brasil.md` | Anexo VII — totais de bolsa no Brasil por vigência | 14/07/2025 | **Alta** |
| 13 | `14072025_Edital_2633485_Anexo_VIII_Termo_de_Adesao_IES_Coordenadora.md` | Anexo VIII — Termo de Adesão coordenadora (dupla assinatura) | 14/07/2025 | **Alta** |
| 14 | `14072025_Edital_2633505_Anexo_IX_Termo_de_Adesao_IES_Associada.md` | Anexo IX — Termo de Adesão associada | 14/07/2025 | **Alta** |
| 15 | `14072025_Edital_2633518_Anexo_X___TERMO_DE_OUTORGA_E_ACEITE_DE_PROJETO.md` | Anexo X — Termo de Outorga do coordenador de projeto (9 requisitos de elegibilidade, 27 deveres) | 14/07/2025 | **Alta** |
| 16 | `14072025_Edital_2633521_Anexo_XI___Termo_de_Outorga_Bolsa_Exterior.md` | Anexo XI — Outorga bolsista exterior (retorno 60 dias, interstício) | 14/07/2025 | **Alta** |
| 17 | `14072025_Edital_2633523_Anexo_XII___Termo_de_Outorga_Estrangeiro_no_Brasil.md` | Anexo XII — Outorga estrangeiro no Brasil | 14/07/2025 | **Alta** |
| 18 | `manual-auxpe_-orientacoes-capes-global-edu-21052026.md` | **Manual AUXPE v1.0** — 7 seções (competências CG, AUXPE/Cartão BB, itens financiáveis, 19 vedações, operacionalização, acompanhamento, normativos) | maio/2026 | **Alta — documento central** |
| 19 | `30092025_ManualSistemaGlobal_v2..md` | Manual do formulário de inscrição (12 seções; média de 4 períodos; cotas 60/75/90 + 12/15/18) | 30/09/2025 | **Alta** (semântica dos campos) |
| 20 | `01092025_FAQ2.md` | FAQ (P1–P15) | 01/09/2025 | Média (superado em parte) |
| 21 | `30092025_FAQatualizadoIII.md` | FAQ Atualizado III (29 itens; AUXPE por projeto, vedação de remanejamento entre exercícios, vedação de missão nacional) | 30/09/2025 | **Alta** |
| 22 | `21072025_WebinrioCapesGlobal.edu18072025versao3_linkgravacao.md` | Webinário 1 | 18/07/2025 | Média |
| 23 | `21082025_ApresentaoWebinrioCAPESGlobal.Edu_21agosto2025.md` | Webinário 2 | 21/08/2025 | Média |
| 24 | `22092025_3WebinrioCapesGlobal.edu.md` | Webinário 3 (AUXPE para coordenador de **tema** e de **projeto**) | 22/09/2025 | **Alta** |
| 25 | `20032026_Edital_2787906_SEI_2787736_Edital_13_2025___Resultado_Final.md` | Resultado Final — 31+ redes aprovadas; **Rede GAIA na colocação 29** | 20/03/2026 | **Alta** |
| 26 | `27012026_SEI_CAPES.Global._Resul._Prel.md` | Resultado Preliminar (somente nº de processo e nota; **não nomeia redes**) | 27/01/2026 | Média |
| 27 | `Portaria_CAPES_74_2025_id17766.md` | Institui o Programa (arts. 1–14) | 28/03/2025 | **Alta** |
| 28 | `Portaria_CAPES_79_2025_id17787.md` | Altera 74/2025 (PPG nota 5/6/7; coordenadora associada em até 2 redes) | 03/04/2025 | **Alta** |
| 29 | `Portaria_CAPES_132_2016_id313.md` | Auxílio diário País/Exterior (valores + Grupos A–D) | 18/08/2016 | **Alta** |
| 30 | `Portaria_CAPES_1_2020_id3062.md` | Modalidades e **valores** de bolsas DRI (Anexos I–VI) | 03/01/2020 | **Alta** |
| 31 | `Portaria_CAPES_289_2018_id45.md` | Regulamento de bolsas no exterior (retorno 60 dias, interstício, prestação de contas de chegada/retorno) | 28/12/2018 | **Alta** |
| 32 | `Portaria_CAPES_315_2024_id16463.md` | Adicional localidade (USD 400/mês) + lista de cidades de alto custo | 02/10/2024 | **Alta** |
| 33 | `Portaria_CAPES_8_2018_id138.md` | Regulamento Geral para Projetos Internacionais (missões, vedações art. 19, prestação de contas arts. 70–75) | 12/01/2018 | **Alta** |
| 34 | `Portaria_CAPES_206_2018_id83.md` | Obrigatoriedade de citação da CAPES — **Código 001** | 04/09/2018 | **Alta** |
| 35 | `Portaria_CAPES_23_2017_id258.md` | Prazos máximos de bolsa (24 meses mestrado / 48 doutorado); vedação de acumulação | 30/01/2017 | Média |
| 36 | `Portaria_CAPES_248_2011_id3884.md` | Prorrogação de até 4 meses por parto | 19/12/2011 | Média |
| 37 | `16092025_CAPESGlobal.eduTranslation.md` | Tradução parcial (EN) das seções I–XV do Edital — não substitui o original | 16/09/2025 | Baixa |
| 38 | `16092025_FlyerCAPESGlobalProgram.md` | Flyer promocional (EN) | 16/09/2025 | Baixa |
| 39 | `15072025_Publicacao_no_DOU_2636556_EDITAL_n__13_2025.md` | Publicação no DOU — **`CONTEUDO_VAZIO_NA_EXTRACAO`** (71 bytes, sem texto) | 15/07/2025 | Baixa |
| 40 | `18112025_Lista_Listagem_2722832_Lista_Proponentes_Incritos_Capes_Global.Edu.md` | Lista de proponentes inscritos — **`CONTEUDO_VAZIO_NA_EXTRACAO`** (157 bytes, 4 páginas sem texto) | 18/11/2025 | Baixa |

## 0.1 `DOCUMENTO_AUSENTE_NA_PASTA` — documentos citados e indisponíveis

| Documento citado | Citado em | Trecho da auditoria limitado |
|---|---|---|
| **Portaria CAPES nº 59, de 14/05/2013** (Regulamento do AUXPE) | Edital 13.1.2 e 28.1; Anexo VIII 3.3-II; Portaria 8/2018 art. 17 §4º, art. 18 p.ú., art. 65; FAQ III 19 | Regras finas de prestação de contas do AUXPE, documentos comprobatórios, uso de saldo e GRU: **auditáveis apenas por remissão** |
| **Portaria CAPES nº 37, de 26/01/2026** (condições gerais de concessão, utilização e prestação de contas) | Alteração 3 do Edital (13.1.2); Manual AUXPE Seção 7 | Norma **vigente e mais recente** sobre prestação de contas — não auditável |
| **Portaria CAPES nº 202, de 16/10/2017** (adicional localidade, texto-base) | Portaria 315/2024 art. 1º; Anexo XI | Auditado apenas pelo texto alterador (315/2024) |
| **Portaria CAPES nº 33, de 16/02/2023** (pós-doutorado e doutorado sanduíche) | Anexo VII, nota 2 | **Divergência de valores de bolsa no Brasil não conclusivamente resolvível** (ver ID **F-12**) |
| **Portaria CAPES nº 5, de 06/01/2017** | Anexo XI, Cláusula Terceira, IX | Norma aplicável à concessão de bolsa no exterior |
| **Portaria CAPES nº 125/2018 e nº 255/2018** | Portaria 289/2018 art. 14 | Revogadas pela Portaria 1/2020 (art. 13) — sem impacto |
| **Manual de Utilização de Recursos AUXPE / Manual de Prestação de Contas (SIPREC)** | Portaria 8/2018 art. 18 p.ú. e art. 71 | Checklist documental da prestação de contas não auditável |
| **Manual do Cartão BB Pesquisa/CAPES** | Manual AUXPE Seção 4 | Limites e operações do cartão auditados apenas pelo Manual AUXPE |
| **Formulário de indicadores de evolução da internacionalização** | Edital 27.4; Manual AUXPE Seção 6; Webinário 1 | **Limita a Seção 4 desta auditoria**: a lista oficial de indicadores por Dimensão não existe na pasta (o Anexo III é apenas conceitual) |
| **Equação do item 14.3 do Edital** (teto por porte) | Edital 14.3 | A equação está no Edital como **imagem**; o `.md` extraído traz apenas `", onde"`. A fórmula implementada no sistema **não tem lastro textual verificável** (ver ID **F-02**) |
| **Decreto nº 7.203/2010 e Súmula Vinculante nº 13/STF** (nepotismo) | Anexo X, Cláusula Quarta, XXV | Auditado pela remissão do Anexo X |
| **Lei nº 15.124/2025** (vedação de critério discriminatório por gestação/parto/adoção) | Edital 16.2 | Auditado pela remissão do Edital |
| **Anexo III como "lista de políticas públicas"** | Anexo I, definição 25 | **Inconsistência interna da norma**: a lista de políticas públicas é o Anexo IV, não o Anexo III. Registrada, sem impacto no sistema |

---

# SEÇÃO 1 — CONFORMIDADE DOCUMENTAL E DE REGISTRO (FASE PÓS-APROVAÇÃO)

## 1.1 Registro do Resultado Final

| Atributo exigido | Fonte normativa | Campo no sistema | Classificação |
|---|---|---|---|
| Número/colocação da rede no Resultado Final (GAIA = 29) | Resultado Final 20/03/2026 | `painel_config.resultado_final_colocacao` (Integer, `app/models/rede.py:28`) | `CONFORME` — **registrável, não hardcoded** |
| Data de publicação do resultado | Resultado Final; Edital 24.1 | `painel_config.resultado_final_data` (Date) | `CONFORME` |
| Referência SEI do ato | Resultado Final (SEI 2787736) | `painel_config.resultado_final_sei` (String(32)) | `CONFORME` |
| Arquivo digitalizado do resultado | Edital 24.1 | `painel_config.resultado_final_arquivo_id` → FK `arquivos.id` | `CONFORME` |
| Número do processo CAPES da rede | Anexo X, II-a | `painel_config.numero_processo_capes` (String(32)) | `CONFORME` |
| Status de aprovação por IES | Resultado Final (coluna "Resultado") | `diagnostico_ies.homologada_resultado_final` (Boolean, NOT NULL) + `diagnostico_ies.data_homologacao` (Date) | `CONFORME` |
| 6 IES homologadas (UFG coord. + IF Goiano, UFRRJ, UNIFESP, UNISC, URCA) | Resultado Final, item 29 | `diagnostico_ies` (PK composta `ies` + `rede_id`), `papel`, `is_coordenadora` (Boolean NOT NULL), `regiao` com `ck_diagnostico_ies_regiao` | `CONFORME` — a composição é **dado**, não constante de código |
| Vigência de 5 anos / repasses em 4 anos | Edital 6.2 | `painel_config.periodo_inicio` / `periodo_fim` + `ck_painel_config_vigencia` (`periodo_fim > periodo_inicio`) `[VALIDADO NO BACKEND E FRONTEND]`; exercícios travados em `2026..2030` (bolsas, despesas, contrapartidas, FAPs, orçamento) e `2026..2029` (repasses) | `CONFORME` |
| Nota de mérito da proposta | Resultado Preliminar 27/01/2026 | **`AUSENTE NO SISTEMA`** — não há coluna para a nota de mérito (1–100) nem para o parecer consubstanciado (Edital 21.4.2/21.4.3) | `AUSENTE NO SISTEMA` (ID **D-01**, severidade Baixa — fase de seleção encerrada) |
| Técnico CAPES responsável | prática de execução | `painel_config.tecnico_capes_nome`, `tecnico_capes_email` (+ JSONB legado `tecnico_capes`, `SCHEMA_JSONB_INDOCUMENTADO`) | `CONFORME` com ressalva (ID **J-05**) |

**Conclusão 1.1:** `CONFORME`. Nenhum dado da aprovação está hardcoded; a rede é multi-tenant por `rede_id` e a identidade GAIA é registro.

## 1.2 Termos de Adesão e Outorga (Anexos VIII a XII)

Tabela `termos` (`TermoOutorga`, `app/models/onda0_entidades.py:114`) — `ck_termos_tipo` admite exatamente os 7 instrumentos: `adesao_coordenadora`, `adesao_associada`, `outorga_projeto`, `outorga_bolsista_exterior`, `outorga_bolsista_brasil`, `outorga_comite_gestor`, `instrumento_repasse_institucional`.

| Instrumento | Norma | Cobertura no sistema | Classificação |
|---|---|---|---|
| **Anexo VIII** — Adesão da coordenadora, dupla assinatura (Reitor + Pró-Reitor) | Edital 17.1-I; Anexo VIII assinaturas | `tipo='adesao_coordenadora'`; `assinatura_dirigente_maximo` + `assinatura_pro_reitor` (Boolean NOT NULL), `nome_dirigente`, `data_assinatura_dirigente`, `nome_pro_reitor`, `data_assinatura_pro_reitor`; **`ck_termos_adesao_dupla_assinatura`** (DB) impede status `assinado/enviado/vigente` sem as duas assinaturas; validador `TermoPayload.validar_dupla_assinatura_adesao` | `CONFORME` `[VALIDADO NO BACKEND E FRONTEND]` |
| **Anexo IX** — Adesão de cada associada, mesma dupla assinatura | Edital 17.1-II | `tipo='adesao_associada'` + mesmos campos e a mesma constraint (`tipo NOT LIKE 'adesao%'`) | `CONFORME` `[VALIDADO NO BACKEND E FRONTEND]` |
| **Anexo X** — Outorga do coordenador de projeto | Edital 18.2 | `tipo='outorga_projeto'`, `parte_tipo='projeto'`, `projeto_id`; coerência por `ck_termos_coerencia` | `CONFORME` |
| **Anexo XI** — Outorga de bolsista no exterior | Edital 18.3 | `tipo='outorga_bolsista_exterior'`, `parte_tipo='beneficiario'`, `bolsa_id` FK → `bolsas_mobilidade`, `beneficiario_id` FK → `beneficiarios` | `CONFORME` |
| **Anexo XII** — Outorga de estrangeiro no Brasil | Edital 18.4 | `tipo='outorga_bolsista_brasil'` (mesma estrutura) | `CONFORME` |
| Instrumento do Comitê Gestor (TED/Convênio/Descentralização/AUXPE) | Edital 13.1.1 (red. Alteração 3) | `tipo='outorga_comite_gestor'` e `instrumento_repasse_institucional`, com `parte_tipo IN ('ies','comite','rede')` na constraint | `CONFORME` no banco / `PARCIAL` no formulário (ID **D-02**) |

**Campos de controle por instrumento:**

| Campo exigido pelo protocolo | Situação |
|---|---|
| dupla assinatura | `CONFORME` (4 colunas + constraint DB) |
| `data_assinatura` | `CONFORME` (`termos.data_assinatura`, Date) |
| `data_envio_capes` | `CONFORME` (`termos.data_envio_capes`) **e** `data_envio_pela_capes` (sentido inverso, Edital 25.2/25.4) |
| `codigo_validacao_capes` | `CONFORME` (`termos.codigo_validacao_capes`, String) |
| status de vigência | `CONFORME` — `termos.status` (`pendente/assinado/enviado/vigente/encerrado`) + `vigencia_inicio`/`vigencia_fim` `[VALIDADO NO BACKEND E FRONTEND]` |
| arquivo digitalizado com FK para `arquivos` | `CONFORME` — `termos.arquivo_id` FK `arquivos.id ON DELETE SET NULL` |

**Lacunas identificadas:**

- **ID D-02 — `PARCIAL` / `[VALIDADO APENAS NO BACKEND]`:** o formulário `termos` (`cadastro-campos.js`, 20 campos) oferece `parte_tipo` apenas com `ies / beneficiario / projeto`. Os valores `comite` e `rede`, admitidos por `ck_termos_coerencia` para `outorga_comite_gestor` e `instrumento_repasse_institucional`, **não são selecionáveis na interface**. Severidade Média.
- **ID D-03 — `AUSENTE NO SISTEMA`:** não há campo para o **prazo de 30 dias de desistência** do Comitê Gestor (Edital 25.4) no registro do termo; o tipo de marco `DESISTENCIA_30_DIAS` existe no `ck_marcos_governanca_tipo` mas não no `TipoMarcoEnum` nem na inicialização automática (ver ID **M-03**). Severidade Baixa.
- **ID D-04 — `AUSENTE NO SISTEMA`:** o Anexo X, Cláusula Oitava, Subcláusulas Terceira e Quarta, impõe comunicação à CAPES em **15 dias corridos** em caso de falecimento, incapacidade legal ou afastamento involuntário do coordenador. O sistema registra `projeto.evento_impeditivo_data`, `projeto.evento_impeditivo_tipo` e `projeto.data_comunicacao_capes` — os campos existem —, mas **não há cálculo de prazo-limite nem alerta** sobre os 15 dias. `[SEM VALIDAÇÃO]`. Severidade Média.

## 1.3 Comitê Gestor e Comitê Administrativo — composição homologada

| Regra normativa | Fonte | Implementação | Classificação |
|---|---|---|---|
| CG = 1 Pró-Reitor + 1 responsável de RI **por IES** | Edital 10.1; Anexo I def. 4; FAQ III P13 | `comites` (`ck_comites_tipo` → `GESTOR/ADMINISTRATIVO`) + `membros_comite` com `ck_membros_comite_papel` (`PRESIDENTE`, `MEMBRO_PRO_REITORIA`, `MEMBRO_RI`, `MEMBRO_EXTERNO`, `COORDENADOR_TEMA`, `REPRESENTANTE_PROGRAMA`, `REPRESENTANTE_PPG`) | `CONFORME` |
| Presidência pelo Pró-Reitor da coordenadora | Edital 10.2 | Validador `MembroComiteBase.validar_presidencia_comite_gestor` (model_validator after) | `CONFORME` `[VALIDADO APENAS NO BACKEND]` |
| Comitê Administrativo **indicado pelo Comitê Gestor** | Anexo I def. 3; Manual Sistema 7.2.1 | `membros_comite.indicado_por_reuniao_id` FK → `reunioes.id`; `tema.indicado_por_reuniao_id` para coordenador de tema | `CONFORME` |
| `data_comunicacao_capes` para substituição de membros (item 11.2) | Edital 11.2; FAQ III P13 | `membros_comite.data_comunicacao_capes` (Date) + `data_inicio`/`data_fim`/`status`/`motivo_saida` | `CONFORME` |
| Indicação **nominal** do responsável de RI | FAQ III P13 | `membros_comite.nome_representante` (NOT NULL), `email`, `cargo_institucional` | `CONFORME` |
| Proponente brasileiro nato/naturalizado ou visto permanente | Edital 11.1.2 | `membros_comite.nacionalidade`, `possui_visto_permanente` (Boolean) | `CONFORME` (registro declaratório) |
| Beneficiário de missão **somente** membro do CG/CA | Manual AUXPE 3.2 (box ATENÇÃO) | Validador `MissaoTrabalhoBase.validar_beneficiario_e_membro_comite` + `missoes_trabalho.membro_comite_id` FK → `membros_comite.id` | `CONFORME` `[VALIDADO APENAS NO BACKEND]` |

**Lacuna:** **ID G-01 — `PARCIAL`:** `listas.js` declara `PapelComiteEnum` com **6** valores, omitindo `REPRESENTANTE_PROGRAMA`, presente no enum Python e na constraint do banco (7 valores). Papel não selecionável na interface. Severidade Baixa.

## 1.4 Elegibilidade dos coordenadores — registro histórico

### 1.4.1 Coordenador de projeto — 9 requisitos do Anexo X (Cláusula Terceira)

| # | Requisito do Anexo X | Campo em `projeto` | Classificação |
|---:|---|---|---|
| I | brasileiro nato/naturalizado ou estrangeiro com visto permanente | `declaracao_nacionalidade` (Boolean) | `CONFORME` |
| II | título de doutor obtido no período do instrumento de seleção | `data_titulacao_doutorado` (Date) | `CONFORME` |
| III | vínculo empregatício **permanente**, não aposentado, sem vínculo temporário | `regime_vinculo` + **`ck_projeto_regime_vinculo`** (DB: só `'efetivo_permanente'`) | `CONFORME` `[VALIDADO NO BACKEND E FRONTEND]` |
| IV | vinculado/associado a um PPG | `ppg_vinculado` (String(64)) | `CONFORME` |
| V | pleno gozo das faculdades mentais e saúde física | `declaracao_saude` (Boolean **NOT NULL**) | `CONFORME` |
| VI | quite com obrigações militares | `declaracao_militar` | `CONFORME` |
| VII | quite com obrigações eleitorais | `declaracao_eleitoral` | `CONFORME` |
| VIII | livre de impedimento para se ausentar do país | `declaracao_sem_impedimento_saida` | `CONFORME` |
| IX | sem restrição em Dívida Ativa/CADIN **e** adimplente com a CAPES | `declaracao_sem_restricao_cadin` + `declaracao_adimplente_capes` | `CONFORME` |

Os 7 campos de declaração são **obrigatórios no formulário** `projetos` (`cadastro-campos.js`) e o validador `ProjetoCreate.validar_elegibilidade_coordenador_anexo_x` (model_validator after) trava a criação. Também implementado: `ck_projeto_regime_vinculo`, `numero_auxpe`, `vigencia_inicio/fim`, `coordenador_cpf_hash` e FK `coordenador_beneficiario_id`.

**Vedações do Anexo X / Portaria 8/2018 art. 9º:**

| Vedação | Fonte | Situação |
|---|---|---|
| Coordenador não pode ser bolsista no próprio projeto, nem indicar cônjuge/parente até 3º grau | Anexo X IV, XXV; Port. 8/2018 art. 9º-I | `bolsas_mobilidade.declaracao_ausencia_parentesco` (Boolean NOT NULL) + `despesas.declaracao_ausencia_parentesco` + `ck_despesas_ausencia_parentesco_custeio` (DB: custeio exige TRUE) + vedação `NEPOTISMO` no `catalogo_vedacao` | `CONFORME` (declaratório) `[VALIDADO NO BACKEND E FRONTEND]` |
| Coordenador não pode coordenar mais de um projeto no mesmo programa | Anexo X XXVI | **`AUSENTE NO SISTEMA`** — nenhuma constraint UNIQUE nem validador sobre `projeto.coordenador_cpf_hash` por rede/programa. `[SEM VALIDAÇÃO]` — ID **D-05**, severidade Média |
| Coordenador não pode se afastar ao exterior > 180 dias (consecutivos ou intercalados) na vigência | Port. 8/2018 art. 9º-II | **`AUSENTE NO SISTEMA`** — não há acumulador de dias de missão por coordenador. `[SEM VALIDAÇÃO]` — ID **D-06**, severidade Média |
| Um mesmo membro da equipe não pode fazer mais de uma missão por ano | Port. 8/2018 art. 9º-III | **`AUSENTE NO SISTEMA`** — `missoes_trabalho` não tem trava por beneficiário/ano. `[SEM VALIDAÇÃO]` — ID **D-07**, severidade Média |
| Nenhum membro da equipe pode ter mais de uma bolsa no projeto | Port. 8/2018 art. 9º-IV | **`AUSENTE NO SISTEMA`** — há `declaracao_nao_acumulacao` (declaratório), sem verificação cruzada em `bolsas_mobilidade`. `[SEM VALIDAÇÃO]` — ID **D-08**, severidade Média |
| Equipe mínima de 2 doutores além do coordenador | Port. 8/2018 art. 8º-I | **`AUSENTE NO SISTEMA`** — não há entidade "equipe do projeto". ID **D-09**, severidade Baixa (exigência do regulamento geral, não reproduzida no Edital 13/2025) |

### 1.4.2 Coordenador de tema — Manual do Sistema 7.1.1

| Requisito | Campo em `tema` | Classificação |
|---|---|---|
| vínculo empregatício permanente | `coordenador_regime_vinculo` (String(32)) | `PARCIAL` `[VALIDADO APENAS NO FRONTEND]` — o formulário oferece `efetivo_permanente/substituto/visitante/voluntario/temporario/aposentado` e **não há CheckConstraint** restringindo a `efetivo_permanente`, ao contrário de `projeto`. Validador `TemaBase.validar_vinculo_coordenador_tema` atua no backend, mas a coluna aceita qualquer valor via API. ID **D-10**, severidade Alta |
| não aposentado | `coordenador_aposentado` + **`ck_tema_coordenador_aposentado`** (DB: `= false`) | `CONFORME` `[VALIDADO NO BACKEND E FRONTEND]` |
| PPG vinculado | `coordenador_ppg` (String(64)) | `CONFORME` |
| `data_titulacao_doutorado` | `tema.coordenador_data_titulacao` (Date) — classificada `[SEM_PROTEÇÃO]` na radiografia | `CONFORME` (campo de data, domínio não aplicável) |
| `declaracao_cadin` | `tema.coordenador_declaracao_cadin` (Boolean) | `CONFORME` |
| `adimplente_capes` | `tema.coordenador_adimplente_capes` (Boolean) | `CONFORME` |
| indicação pelo Comitê Gestor | `tema.indicado_por_reuniao_id` FK → `reunioes.id`; `tema.coordenador_id` FK → `membros_comite.id` | `CONFORME` |

**Lacuna de contrato (ID D-11, `PARCIAL`):** a radiografia (5.5.1) registra que **5 campos normativos do formulário `temas`** — `coordenador_adimplente_capes`, `coordenador_data_titulacao`, `coordenador_declaracao_cadin`, `indicado_por_reuniao_id`, `numero_auxpe` — são **"somente form"**, com risco de descarte (`extra='ignore'`) no schema `TemaCreate`. Isto significa que as declarações de elegibilidade do coordenador de tema podem **não ser persistidas**. Severidade **Alta** (perda de registro exigido).

### 1.4.3 Beneficiários (bolsistas) — registro declaratório

`beneficiarios` cobre: `regime_vinculo`, `aposentado`, `ppg`, `codigo_sucupira_ppg`, `data_titulacao_doutorado`, `nacionalidade`, `pais_residencia`, `passaporte`, `situacao_migratoria`, `servidor_publico`, `afastamento_dou_publicado` (Anexo X V / Port. 8/2018 art. 16 §1º), `aceite_domicilio_eletronico` (NOT NULL — Anexo X II-g), `procurador_nome`/`procurador_documento`/`procuracao_arquivo_id` (Anexo XI, Cláusula Sexta II/III), `carta_anuencia_brasil_arquivo_id`, `carta_anuencia_exterior_arquivo_id`, `situacao_prestacao_contas`, `orcid_id`/`lattes_id` com regex no banco (`ck_beneficiarios_orcid_regex`, `ck_beneficiarios_lattes_regex`), `tipo_conta_bancaria` travado em `conta_corrente_individual`, e LGPD: `cpf_hash`, `base_legal_tratamento`, `finalidade_tratamento`, `data_consentimento`, `data_expurgo_prevista`.

- `CONFORME` para o registro histórico de elegibilidade.
- **ID D-12 — `PARCIAL`:** `aposentado` é Boolean livre em `beneficiarios`, sem trava por modalidade. FAQ III P10 e FAQ2 P10 vedam ao aposentado **ser coordenador de projeto e receber bolsa**, permitindo apenas missão de trabalho. Não existe validação cruzada `beneficiarios.aposentado = TRUE` × `bolsas_mobilidade` (bolsa) ou × `projeto.coordenador_beneficiario_id`. `[SEM VALIDAÇÃO]`. Severidade **Alta**.
- **ID D-13 — `PARCIAL`:** Alteração 4 do Edital (27/07/2026) redefiniu "pós-graduandos" como matriculados em **mestrado ou doutorado**. O sistema registra `categoria_beneficiario='pos_graduando'` sem distinguir nível, e `tema_ppg.modalidade` (`MESTRADO/DOUTORADO/AMBOS`) é `[VALIDADO APENAS NO FRONTEND]`. Não há impedimento normativo, mas o sistema **não permite demonstrar** o nível do pós-graduando beneficiado. Severidade Baixa.
- **ID D-14 — `AUSENTE NO SISTEMA`:** Portaria 23/2017 art. 1º limita a **24 meses (mestrado)** e **48 meses (doutorado)** o tempo total de bolsa por nível, contabilizando mensalidades de outras agências (art. 2º). O sistema controla o teto de **36 meses acumulados** (Edital 13.4) via `ck_bolsas_duracao_acumulada_36`, mas **não** os limites por nível de formação da Portaria 23/2017. `[SEM VALIDAÇÃO]`. Severidade Média.
- **ID D-15 — `AUSENTE NO SISTEMA`:** Portaria 248/2011 permite prorrogação de até **4 meses por parto** em bolsas ≥ 24 meses. Há `status='suspensa_licenca_parental'`, `data_suspensao`, `data_retomada` e `motivo_suspensao`, mas **nenhum campo de prorrogação** nem trava do limite de 4 meses. Severidade Baixa (bolsas do Programa têm no máximo 12 meses por período; a hipótese é residual).

---

# SEÇÃO 2 — CONFORMIDADE COM AS REGRAS FINANCEIRAS E PRESTAÇÃO DE CONTAS

## 2.1 Estrutura de AUXPEs e Repasses

### 2.1.1 Segregação de instrumentos

| Nível | Instrumento normativo | Implementação | Classificação |
|---|---|---|---|
| **Comitê Gestor** | Descentralização orçamentária, transferência voluntária, **AUXPE** ou outra modalidade (Edital 13.1.1, red. **Alteração 3 de 16/04/2026**); TED/SIMEC ou Convênio/Transfere.Gov (Manual AUXPE Seção 2) | `orcamento.instrumento_repasse` + **`ck_orcamento_instrumento`** (DB) com `descentralizacao_orcamentaria`, `transferencia_voluntaria`, `auxpe`, `ted_simec`, `convenio_transfere_gov`, `ted`, `convenio`, `outro`; `repasses.tipo_instrumento` com `ck_repasses_instrumento` (7 valores); validador `OrcamentoCreate.validar_instrumento_por_nivel` | `CONFORME` `[VALIDADO NO BACKEND E FRONTEND]` |
| **Tema** | AUXPE ao coordenador de tema (Webinário 3, p. 25; Manual Sistema 9.2) | `tema.numero_auxpe` (String(64)); `orcamento.nivel='tema'` | `CONFORME` |
| **Projeto** | 1 AUXPE por projeto com recurso de custeio (FAQ III item 21; Anexo VIII 3.3-II) | `projeto.numero_auxpe`; `orcamento.nivel='projeto'` + `projeto_id` FK; `repasses.numero_auxpe` | `CONFORME` |
| Exclusividade de nível | Edital 13.6 | `ck_orcamento_recurso_nivel_exclusivo` (ORM) + validador `OrcamentoBase.validar_recurso_nivel_exclusivo` | `PARCIAL` — constraint **não existe no banco físico** (ID **CK-17**) `[VALIDADO APENAS NO BACKEND]` |

**Conflito normativo registrado (ID N-02):** o **FAQ III item 20** (30/09/2025) afirma que o recurso do Comitê Gestor **não** será repassado por AUXPE; a **Alteração 3 do Edital (16/04/2026)** e o **Manual AUXPE (maio/2026)** passaram a admitir expressamente o AUXPE para o Comitê Gestor. Pela hierarquia do protocolo (alterações mais recentes prevalecem; Manual AUXPE prevalece sobre orientação financeira anterior; FAQ não contradiz documento formal), **prevalece a Alteração 3**. O sistema está alinhado à norma prevalecente (admite `auxpe` em `ck_orcamento_instrumento` e `ck_repasses_instrumento`): `CONFORME`.

### 2.1.2 Campos de repasse exigidos pelo protocolo

| Campo | Coluna | Form `repasses` (9 campos) | Classificação |
|---|---|---|---|
| `numero_auxpe` por projeto | `repasses.numero_auxpe`, `projeto.numero_auxpe`, `tema.numero_auxpe` | sim | `CONFORME` |
| `instrumento_repasse` do CG | `repasses.tipo_instrumento`, `orcamento.instrumento_repasse` | sim | `CONFORME` |
| cronograma de desembolso por exercício | `repasses.cronograma_desembolso` (JSONB), `repasses.parcelas` (JSONB), `orcamento.exercicio` + `ck_*_exercicio (2026–2030)`, `ck_repasses_ano (2026–2029)` | **não** | `PARCIAL` — ID **F-03** |
| concentração nos 4 primeiros anos | Edital 6.2 / 12.1.19 | `ck_repasses_ano` restringe repasses a **2026–2029** (4 exercícios) e orçamento a 2026–2030 | `CONFORME` `[VALIDADO APENAS NO BACKEND]` |
| teto por porte de PPGs (limite 200) | `rede_parametros_orcamentarios` (`porte_agregado_ppgs`, `porte_agregado_limitado`, `teto_anual`, `teto_total_4_anos`) + `ck_rede_param_porte_200` (**presente no banco**) + `calcular_teto_por_porte()` (`app/services/orcamento_service.py:102`) | — | `CONFORME` quanto ao limite de 200; **ver ID F-02 quanto à fórmula** |
| redução de até 30% (Edital 14.7) | `rede_parametros_orcamentarios.percentual_reducao` + `ck_rede_param_reducao_30` (**presente no banco**) + `data_readequacao` + `arquivo_readequacao_id` | — | `CONFORME` |
| `data_repasse` | `repasses.data_repasse` (Date) | **não** | `PARCIAL` — ID **F-03** |
| `valor_bruto` | `repasses.valor_bruto` (Numeric(15,2)) | **não** | `PARCIAL` — ID **F-03** |
| `valor_liquido` | `repasses.valor_liquido` (Numeric(15,2)) | **não** | `PARCIAL` — ID **F-03** |
| `numero_ordem_bancaria` | `repasses.numero_ordem_bancaria` (String(64)) | **não** | `PARCIAL` — ID **F-03** |
| prazo de prestação de contas do repasse | `repasses.prazo_prestacao_contas` (Date) | **não** | `PARCIAL` — ID **F-03** |
| habilitação para uso no exterior (Manual AUXPE Seção 4-a) | `repasses.habilitacao_exterior_ate` (Date) | **não** | `PARCIAL` — ID **F-03** |

**ID F-03 — `PARCIAL` / `[VALIDADO APENAS NO BACKEND]`, severidade Alta:** o formulário `repasses` expõe apenas 9 dos ~30 campos da tabela. **Nenhum** dos campos exigidos pelo protocolo para o histórico de repasses (`data_repasse`, `valor_bruto`, `valor_liquido`, `numero_ordem_bancaria`, `prazo_prestacao_contas`, `vigencia_inicio/fim`, `cronograma_desembolso`, `habilitacao_exterior_ate`, `anexos_formalizacao`) é preenchível pela interface. Os dados existem no banco mas são inalcançáveis pelo usuário da rede.

**ID F-02 — `NÃO CONSTA NA BASE NORMATIVA`, severidade Média:** a função `calcular_teto_por_porte(x, k)` implementa `y = 10^5 · min(x, 200) + 10^6 · k`. O item 14.3 do Edital traz a equação como **imagem**, e o `.md` extraído contém apenas o texto residual `", onde"`. Não é possível confirmar os coeficientes contra a base normativa disponível. Recomenda-se obter o Edital em PDF e validar a fórmula antes de usá-la para qualquer decisão orçamentária.

### 2.1.3 Saldos e execução

`orcamento` possui `solicitado`, `aprovado`, `valor_empenhado`, `executado`, `devolvido`, com `ck_orcamento_valores_nao_negativos` (DB) e sincronização automática de `orcamento.devolvido` a partir de `devolucoes` (migration `39d5f4e5f6b7`). `devolucoes` tem `numero_gru` (Portaria 8/2018 art. 66 p.ú.), `data_devolucao` (NOT NULL), `comprovante_arquivo_id` com `ON DELETE RESTRICT`, `motivo` (NOT NULL) e vínculo a `relatorio_id`/`orcamento_id`. **`CONFORME`** quanto ao ciclo `Aprovado × Empenhado × Executado × Devolvido`.

**ID F-04 — `PARCIAL`, severidade Média:** o **remanejamento entre exercícios é vedado** (FAQ III item 24) e o remanejamento de despesas de manutenção exige **autorização prévia e formal da CAPES** (Anexo X, Cláusula Quarta, XVII; Portaria 8/2018 art. 17 §4º e art. 74 p.ú.). O sistema implementa `orcamento.permitir_remanejamento` + `ck_orcamento_remanejamento_autorizacao` (DB: só permite remanejamento se `autorizacao_previa_capes_numero IS NOT NULL`) — **isso cobre a autorização prévia**, mas **não existe trava que impeça lançar despesa de um exercício contra dotação de outro**: `despesas.exercicio` e `orcamento.exercicio` são colunas independentes, sem constraint de igualdade nem validador cruzado (há apenas `justificativa_exercicio` em `RegistrarDespesaPayload`). `[SEM VALIDAÇÃO]` para a vedação do FAQ III 24.

## 2.2 Execução Financeira — Custeio e Missões de Trabalho

### 2.2.1 Itens financiáveis — Anexo V + Manual AUXPE Seção 3 × `catalogo_subrubrica_auxpe`

O catálogo `catalogo_subrubrica_auxpe` (seed na migration `d9e0f1a2b3c4`, 26 registros, com `base_normativa` e `exige_justificativa`) e o enum do formulário `despesas.subrubrica_codigo` (26 opções) reproduzem **1:1** os itens do Manual AUXPE. Cruzamento item por item:

| Item do Manual AUXPE / Anexo V | Subrubrica no sistema | Classificação |
|---|---|---|
| 3.1-I Passagens aéreas internacionais | `MIS_PASSAGENS` | `CONFORME` |
| 3.1-II Diárias internacionais | `MIS_DIARIAS_INTERNACIONAIS` | `CONFORME` |
| 3.1-III Diárias nacionais para estrangeiros no Brasil | `MIS_DIARIAS_NACIONAIS_ESTRANGEIRO` | `CONFORME` |
| 3.1-IV Seguro-saúde da missão (USD 90 — Anexo V, B) | `MIS_SEGURO_SAUDE` | `CONFORME` |
| 3.2.1.1 Locação de máquinas e equipamentos (não rotineiros) | `PJ_LOCACAO_MAQUINAS` (`exige_justificativa`) | `CONFORME` |
| 3.2.1.2 Tradução e revisão de textos | `PJ_TRADUCAO_REVISAO` (`exige_justificativa`) | `CONFORME` |
| 3.2.1.3 Apoio técnico especializado | `PJ_APOIO_TECNICO` (`exige_justificativa`) | `CONFORME` |
| 3.2.1.4 Comunicação e divulgação da Rede | `PJ_COMUNICACAO_DIVULGACAO` | `CONFORME` |
| 3.2.1.5 Interpretação / tradução simultânea | `PJ_INTERPRETACAO_SIMULTANEA` | `CONFORME` |
| 3.2.2.1 Tradução e revisão textual (PF) | `PF_TRADUCAO_REVISAO` | `CONFORME` |
| 3.2.2.2 Serviços técnicos especializados pontuais (PF) | `PF_TECNICO_PONTUAL` (`exige_justificativa`) | `CONFORME` |
| 3.2.3.1 Materiais gráficos e técnicos | `MC_GRAFICOS_TECNICOS` | `CONFORME` |
| 3.2.4-I-a Passagens de palestrantes | `EV_PJ_PASSAGENS_PALESTRANTE` | `CONFORME` |
| 3.2.4-I-b Hospedagem/locomoção/alimentação de palestrantes (pagas ao estabelecimento) | `EV_PJ_HOSPEDAGEM_PALESTRANTE` + **`ck_despesas_hospedagem_pj`** (DB: exige `favorecido_tipo_documento='CNPJ'`) | `CONFORME` `[VALIDADO NO BACKEND E FRONTEND]` — implementação exemplar |
| 3.2.4-I-c Revisão e publicação de anais | `EV_PJ_ANAIS` | `CONFORME` |
| 3.2.4-I-d Material de divulgação do evento | `EV_PJ_MATERIAL_DIVULGACAO` | `CONFORME` |
| 3.2.4-I-e Locação/montagem de estrutura | `EV_PJ_ESTRUTURA` | `CONFORME` |
| 3.2.4-I-f Locação de equipamentos do evento | `EV_PJ_EQUIPAMENTOS` | `CONFORME` |
| 3.2.4-I-g Serviços de TI | `EV_PJ_TI` | `CONFORME` |
| 3.2.4-I-h Registro (filmagem/fotografia) | `EV_PJ_REGISTRO` | `CONFORME` |
| 3.2.4-I-i Tradução simultânea e Libras (PJ) | `EV_PJ_TRADUCAO_LIBRAS` | `CONFORME` |
| 3.2.4-I-j Serviços administrativos de organização/logística (PJ) | `EV_PJ_ADMIN_LOGISTICA` | `CONFORME` |
| 3.2.4-I-k Coffee break de intervalos curtos | `EV_PJ_COFFEE_BREAK` | `CONFORME` |
| 3.2.4-I-l Brinquedoteca (até 12 anos incompletos) | `EV_PJ_BRINQUEDOTECA` | `CONFORME` |
| 3.2.4-II-a Tradução simultânea/Libras pago ao tradutor (PF) | `EV_PF_TRADUCAO_LIBRAS` | `CONFORME` |
| 3.2.4-II-b Serviços administrativos de logística (PF) | `EV_PF_ADMIN_LOGISTICA` | `CONFORME` |
| Anexo V, C — manutenção de projeto, referência BRL 10.000/ano por projeto | `orcamento.rubrica='manutencao_projetos'` | `PARCIAL` — rubrica existe; **não há parâmetro/alerta do valor de referência anual por projeto**. ID **F-05**, severidade Baixa (valor "flexível" na norma) |

**Validação:** `RegistrarDespesaPayload.validar_subrubrica_e_justificativa` confere o código contra `_SUBRUBRICAS_AUXPE_26` e exige `justificativa_necessidade` nas subrubricas marcadas; no banco, `ck_despesas_subrubrica_custeio` exige `subrubrica_codigo IS NOT NULL` quando `tipo_despesa='custeio'`. `CONFORME` `[VALIDADO NO BACKEND E FRONTEND]`.

### 2.2.2 Auxílio diário e meia diária

| Regra | Fonte | Implementação | Classificação |
|---|---|---|---|
| Missão de 7 a 20 dias | **Edital 13.2** + Manual AUXPE 3.1 (não Portaria 132/2016) | `MissaoTrabalhoBase.validar_duracao_missao` (field_validator: `7 ≤ v ≤ 20`) e em `MissaoTrabalhoUpdate.validar_duracao_missao_upd`; `ck_missoes_trabalho_duracao_dias` **ausente do banco** | `PARCIAL` `[VALIDADO APENAS NO BACKEND]` — ID **CK-22** |
| Mínimo de 7 dias no país de destino com flexibilização de diárias | Portaria 8/2018 art. 16 §7º | mesma validação de duração | `CONFORME` |
| **Meia diária no 1º e no último dia** | Portaria 8/2018 art. 16 §8º; Manual AUXPE 3.2 | `missoes_trabalho.diarias_equivalentes_auxpe` + **`ck_missoes_diarias_equivalentes_auxpe`** (DB: `diarias_equivalentes_auxpe <= duracao_dias - 1`) e comentário explícito da regra em `app/schemas/mobilidade.py:1113` | `CONFORME` `[VALIDADO NO BACKEND E FRONTEND]` — **o sistema calcula/limita automaticamente** |
| Grupos de países A/B/C/D e tetos (USD 180/260/310/370) | Portaria 132/2016, Anexo I | `missoes_trabalho.grupo_pais_portaria_132` + `ck_missoes_grupo_portaria_132` (A–D) + validador `validar_grupo_pais_e_teto_diaria`; `valor_diaria_unitario`, `moeda_diaria`, `qtd_diarias`, `taxa_conversao_bc` | `CONFORME` `[VALIDADO NO BACKEND E FRONTEND]` |
| Estrangeiro no Brasil usa o **Grupo B** (Anexo V, A; Portaria 132/2016 art. 3º; FAQ III P12) | — | **`ck_missoes_fluxo_in_grupo_b`** (DB: `tipo_fluxo <> 'IN' OR grupo = 'B'`) | `CONFORME` — implementação exemplar |
| Vedada acumulação com diárias de outra fonte | Portaria 132/2016 art. 1º §1º e §2º | `missoes_trabalho.recebe_diaria_outra_fonte` + **`ck_missoes_sem_diaria_outra_fonte`** (DB: `= false`) | `CONFORME` `[VALIDADO NO BACKEND E FRONTEND]` |
| Vedado seguro de cortesia da passagem | Portaria 8/2018 art. 16-IV | `missoes_trabalho.seguro_cortesia` + **`ck_missoes_sem_seguro_cortesia`** (DB: `= FALSE`) | `CONFORME` |
| Vedada missão **nacional** com recurso CAPES | FAQ III item 25; Manual Sistema 9 | validador `vedar_missao_nacional_com_recurso_capes` + `ck_missoes_fluxo_pais` (DB: `OUT` exige destino ≠ brasil; `IN` exige `pais_origem`) | `CONFORME` `[VALIDADO NO BACKEND E FRONTEND]` |
| Vedada missão em período de férias/licença; exige afastamento formal com ônus CAPES | Portaria 8/2018 art. 16 §1º | `missoes_trabalho.afastamento_arquivo_id` FK → `arquivos` existe no banco, **mas não há campo no formulário** (34 campos, sem `afastamento_arquivo_id`) e não há validação de obrigatoriedade | `PARCIAL` `[SEM VALIDAÇÃO]` — ID **F-06**, severidade Alta |
| Vedada remarcação de passagem e excesso de bagagem | Manual AUXPE 3.2; Portaria 8/2018 art. 16 §3º | código `REMARCACAO_BAGAGEM` no `catalogo_vedacao` (checklist declaratório) | `PARCIAL` (declaratório) |
| Vedadas taxas de gerenciamento/administração e apoio administrativo com recurso CAPES | Manual AUXPE 3.2 | código `TAXA_GERENCIAMENTO` no `catalogo_vedacao` | `PARCIAL` (declaratório) |

### 2.2.3 Meio de pagamento — Cartão BB Pesquisa/CAPES

| Regra (Manual AUXPE Seções 2 e 4) | Implementação | Classificação |
|---|---|---|
| Cartão é o **único** meio de pagamento, **exclusivamente função crédito**; débito vedado | `despesas.meio_pagamento_auxpe` + **`ck_despesas_meio_pagamento`** (DB: `CARTAO_CREDITO`, `SAQUE_TAA_BB`, `SAQUE_VISA_PLUS_EXTERIOR`, `BOLETO_GRU_TAA`, `BOLETO_GRU_CAIXA`, `TED_TAA_BB`) + validador `vedar_transferencia_mesmo_titular` que rejeita `forma_pagamento` em `{debito, cartao_debito, funcao_debito, débito, cartão_débito}` | `CONFORME` — **a função débito é impossível no domínio do banco** `[VALIDADO NO BACKEND E FRONTEND]` |
| Saque em espécie até **R$ 1.000 por operação** | **`ck_despesas_saque_limite`** (DB: saque ⇒ `valor <= 1000`) | `CONFORME` |
| Até **5 saques/dia** e **R$ 40.000/mês** | view `vw_uso_cartao_dia_mes` calcula `qtd_saques_dia`, `valor_saques_dia` e `excede_limite_saques_mes (> 40000)` | `PARCIAL` — **detecta, não bloqueia**; e a view **não é consumida por nenhum router/service** (`grep` em `app/routers`/`app/services`: 0 ocorrências) ⇒ nenhum painel exibe o alerta. ID **F-07**, severidade Alta |
| Boleto/GRU em TAA até **R$ 20.000/dia** e **R$ 120.000/mês** | **`ck_despesas_ted_limite`** (DB: `TED_TAA_BB`/`BOLETO_GRU_TAA` ⇒ `valor <= 20000`) + `excede_limite_boletos_mes (> 120000)` na view | `PARCIAL` — limite por operação travado; limite mensal apenas detectado e **não exposto** (ID **F-07**) |
| TED somente em TAA do BB, até R$ 20.000/dia | `TED_TAA_BB` + `ck_despesas_ted_limite` | `CONFORME` |
| **Vedada transferência para conta do mesmo titular** | validador `vedar_transferencia_mesmo_titular` comparando `titular_conta_documento` × `favorecido.documento` | `CONFORME` `[VALIDADO APENAS NO BACKEND]` |
| Prazo de contestação de 90 dias; extratos; recomposição de saldo | nenhum campo | `AUSENTE NO SISTEMA` — ID **F-08**, severidade Baixa |
| Despesas em moeda estrangeira convertidas pelo dólar turismo do dia | `despesas.moeda`, `valor_moeda_original`, `taxa_conversao`; coletor `cambio_ptax.py` grava `cambio_cotacoes` (PTAX/BCB) | `PARCIAL` — a norma manda usar a **taxa de venda do dólar turismo do BB**, o sistema coleta **PTAX do Banco Central**. Divergência de fonte cambial. ID **F-09**, severidade Média |
| Vedado parcelar compras / depositar saldo | nenhum campo | `AUSENTE NO SISTEMA` (ID **F-08**) |

### 2.2.4 Defeito crítico do checklist de vedações

**ID F-01 — `[SEM VALIDAÇÃO]` efetiva + defeito de contrato, severidade CRÍTICA**

Três camadas usam **códigos diferentes** para a mesma regra:

1. `catalogo_vedacao` (migration `35f1c0a1b2d3`): códigos **`MAN_I`…`MAN_XIX`** + `NEPOTISMO` + `REMARCACAO_BAGAGEM` + `TAXA_GERENCIAMENTO`, e **todos os códigos `VED_%` foram marcados `ativo = FALSE`**.
2. Formulário `despesas` (`cadastro-campos.js`): campo **obrigatório** `vedacoes_verificadas` com checklist de exatamente esses 22 códigos `MAN_*`/`NEPOTISMO`/`REMARCACAO_BAGAGEM`/`TAXA_GERENCIAMENTO`.
3. Validador `RegistrarDespesaPayload.validar_checklist_vedacoes` (`app/schemas/orcamento.py:510`) compara o que foi enviado contra **`_VEDACOES_AUXPE_19 = {VED_01 … VED_19}`** (`app/schemas/orcamento.py:432`) — conjunto **obsoleto**.

Consequência verificada por leitura de código: sempre que a interface envia o checklist correto (`MAN_*`), o validador calcula `faltantes = {VED_01..VED_19}` e **levanta `ValueError` → HTTP 422**, com a mensagem "Checklist de vedações do Manual AUXPE incompleto". O registro de despesa fica **impossível pela interface**; e se o campo for omitido, a verificação das 19 vedações **nunca ocorre**. Em qualquer dos cenários, a trava normativa das 19 vedações do Manual AUXPE **é inoperante**.

Esse defeito **soma-se** ao já registrado na radiografia (5.5.2): o formulário envia `favorecido_nome`/`favorecido_documento`/`favorecido_tipo_documento`/`meio_pagamento_auxpe`/`arquivo_id`, enquanto `RegistrarDespesaPayload` exige `favorecido` (objeto), `forma_pagamento` e `rede`. **O fluxo de registro de despesa está quebrado ponta a ponta.**

## 2.3 Execução Financeira — Bolsas no Exterior

### 2.3.1 Modalidades, durações e fluxo

| Modalidade | Vigência normativa (Edital 13.3) | Implementação | Classificação |
|---|---|---|---|
| Doutorado Sanduíche Exterior | 4 a 9 meses | `ck_bolsas_duracao_modalidade` (DB): `BETWEEN 4 AND 9` | `CONFORME` `[VALIDADO NO BACKEND E FRONTEND]` |
| Professor Visitante Sênior | 2 a 10 meses | `BETWEEN 2 AND 10` | `CONFORME` |
| Professor Visitante Júnior | 2 a 10 meses | `BETWEEN 2 AND 10` | `CONFORME` |
| Capacitação de Curta Duração | 15 dias a 3 meses | `duracao_dias BETWEEN 15 AND 90`; `ck_bolsas_duracao_obrigatoria` (DB) exige `duracao_dias` para essa modalidade; validador exige 0,5–3 meses | `CONFORME` |
| **Vedada capacitação linguística** | Anexo I def. 2; Edital 13.5-VI; Manual AUXPE 3.2.4-IX | **`ck_bolsas_finalidade_capacitacao`** (DB: `lower(finalidade_capacitacao) <> 'linguistica'`) | `CONFORME` — implementação exemplar |
| Coerência modalidade × fluxo | Edital 13.3/13.4 | **`ck_bolsas_modalidade_fluxo`** (DB: as 4 modalidades de exterior exigem `tipo_fluxo='OUT'`; as 4 do Brasil exigem `'IN'`) | `CONFORME` |

### 2.3.2 Benefícios por modalidade × Portarias 1/2020 e 315/2024

`catalogo_valor_beneficio` (99 registros semeados na migration `33d9a8f9a0b1`) foi conferido linha a linha contra os anexos da Portaria 1/2020 e da Portaria 315/2024:

| Benefício | Valor na norma | Valor no sistema | Classificação |
|---|---|---|---|
| Mensalidade PV Sênior (USD/EUR/GBP/CAD/AUD/JPY/SEK/DKK/NOK/CHF) | 2.300 / 2.300 / 1.900 / 3.060 / 3.420 / 311.300 / 20.780 / 17.160 / 18.670 / 2.810 | idêntico | `CONFORME` |
| Mensalidade PV Júnior | 2.100 / 2.100 / 1.700 / 2.660 / 3.000 / 270.700 / 18.980 / 15.670 / 17.050 / 2.570 | idêntico | `CONFORME` |
| Mensalidade Dout. Sanduíche e Capacitação | 1.300 / 1.300 / 1.300 / 1.470 / 1.650 / 148.890 / 11.750 / 9.700 / 10.550 / 1.590 | idêntico | `CONFORME` |
| Auxílio deslocamento exterior por região (7 regiões, Anexo II Tab. 1) | África 1.300; Am. Central 1.260; Am. Norte 1.260 (CAD 1.680); Am. Sul 550; Ásia 1.730 (JPY 184.380); Europa 1.050/€950/£850/SEK 10.320/DKK 7.120/NOK 9.550/CHF 1.050; Oceania 2.240 (AUD 3.320) | idêntico | `CONFORME` |
| Seguro-saúde exterior solteiro (Anexo IV Tab. 1) | USD/EUR/GBP 90; CAD 100; AUD 110; JPY 9.480; … | idêntico (**USD 90 = Anexo V, B do Edital**) | `CONFORME` |
| Adicional localidade | USD/EUR/GBP 400; CAD 452; AUD 507; JPY 45.812; SEK 3.610; DKK 3.000; NOK 3.250; CHF 500 — **mensal, durante toda a bolsa** (Portaria 315/2024, novo art. 3º) | idêntico, com `portaria='Portaria CAPES nº 315/2024'` e `vigencia_inicio='2024-02-01'` | `CONFORME` |
| Cidades de alto custo | Anexo II da Portaria 315/2024 | tabela `catalogo_cidade_alto_custo` + seed `app/db/seeds/catalogo_cidade_alto_custo_315_2024.json`, com normalização e índice único | `CONFORME` |
| **Auxílio instalação EXTERIOR por modalidade** (Portaria 1/2020 Anexo III Tabela 1: Cátedra 5.000; PV Sênior 2.300; PV Júnior e Pós-Doutorado 2.100; Doutorado Pleno, Doutorado Sanduíche, Mestrado Pleno, Mestrado Sanduíche, Capacitação, Aperfeiçoamento Linguístico, Assistente de Ensino ou Pesquisa, Desenvolvimento Tecnológico e Graduação 1.300 — valores em USD/EUR/GBP, com equivalentes nas outras 7 moedas) | **`AUSENTE NO SISTEMA`** — o seed contém **apenas** `auxilio_instalacao / BRL / BRASIL / 2.200`; nenhum valor de instalação para bolsas no exterior | `AUSENTE NO SISTEMA` — ID **F-10**, severidade Alta |
| Adicional dependente — deslocamento, instalação e seguro (Anexos II*, III Tab. 3 e IV Tab. 1) | 1 dep.: instalação 200, seguro 120; 2 dep.: 400 / 150 (USD) | **`AUSENTE NO SISTEMA`** — só `adicional_dependente_mensalidade` (6 registros: USD/EUR/GBP × 1 e 2 dependentes) foi semeado; faltam as demais moedas e os 3 outros tipos de adicional, embora as **colunas** `valor_adicional_dependente_deslocamento/instalacao/seguro` existam em `bolsas_mobilidade` | `PARCIAL` — ID **F-11**, severidade Média |
| Limite de 2 dependentes | Portaria 1/2020 art. 3º-VI; Portaria 289/2018 art. 33 | **`ck_bolsas_qtd_dependentes`** (DB: `BETWEEN 0 AND 2`) | `CONFORME` |

**ID F-13 — `[SEM VALIDAÇÃO]` + defeito de cálculo, severidade CRÍTICA:**

1. **O catálogo normativo nunca é consultado.** `grep` por `catalogo_valor_beneficio`, `CatalogoValorBeneficio`, `catalogo_pais_moeda` e `catalogo_cidade_alto_custo` em `app/services/`, `app/routers/`, `app/schemas/` e `app/tasks/` retorna **zero ocorrências**. As três tabelas-catálogo são semeadas e **nunca lidas**: os valores de benefício são digitados manualmente, sem qualquer confronto com as Portarias. A pergunta do protocolo — "registre divergências entre valores no sistema e valores nas portarias vigentes" — **não pode ser respondida pelo sistema**, porque ele não compara.
2. **O cálculo do total da concessão está normativamente errado.** `_aplicar_regras_anexos_vi_vii_bolsa` (`app/schemas/mobilidade.py:439-453`) calcula
   `valor_total_concessao = (valor_mensalidade + valor_auxilio_deslocamento + valor_auxilio_instalacao + valor_seguro_saude + valor_adicional_localidade) × taxa_conversao`,
   isto é, soma a **mensalidade uma única vez** e ignora `duracao_meses`, ignora o adicional localidade **mensal** e ignora os 4 adicionais de dependente. Pelos Anexos VI e VII, o total é `(mensalidade + seguro_saude + adicional_localidade) × meses + deslocamento + instalacao`. Exemplo de erro: para um Doutorado Sanduíche de 9 meses, informando os valores unitários das Portarias (mensalidade USD 1.300, deslocamento USD 1.260, instalação USD 2.100, seguro-saúde USD 90), a fórmula atual devolve **USD 4.750**, enquanto o Anexo VI do Edital estabelece **USD 17.590** como total dessa vigência. A conferência das progressões do próprio Anexo VI confirma a natureza mensal dos componentes: a diferença entre as vigências de 9 e de 4 meses (17.590 − 9.240 = USD 8.350) equivale a 5 × (mensalidade 1.300 + seguro-saúde 90 + adicional localidade ponderado 280), ou seja, **USD 1.670 por mês adicional** — o que demonstra que mensalidade, seguro-saúde e adicional localidade são multiplicados pela duração, e apenas deslocamento e instalação são parcela única. O nome do validador (`calcular_valor_total_anexos_vi_vii`) promete conformidade que a fórmula não entrega.

### 2.3.3 Retorno, interstício e inadimplência

| Regra | Fonte | Implementação | Classificação |
|---|---|---|---|
| `data_inicio_bolsa` / `data_fim_bolsa` | Anexo XI, Cláusula Terceira VII | `bolsas_mobilidade.data_inicio` / `data_fim` + validador `validar_datas_e_ano` | `CONFORME` |
| `data_retorno_previsto` | Anexo XI XXIII; Portaria 289/2018 art. 95 | **coluna gerada no banco**: `data_retorno_previsto DATE GENERATED ALWAYS AS (data_fim + 60) STORED` | `CONFORME` — **cálculo automático no próprio banco** |
| `data_retorno_efetivo` | — | `bolsas_mobilidade.data_retorno_brasil` | `CONFORME` |
| `prazo_retorno_60_dias` | Anexo XI XXIII; Portaria 289/2018 arts. 22, 95, 997-VIII | validador `validar_retorno_60_dias` (rejeita `data_retorno_brasil - data_fim > 60`) + `situacao_retorno` com `ck_bolsas_situacao_retorno` (`no_prazo/vencido/regularizado`) | `CONFORME` `[VALIDADO NO BACKEND E FRONTEND]` |
| Alerta de inadimplência de retorno | Portaria 289/2018 art. 997-VIII (cancelamento) | job diário **`prazos_bolsa`** (`app/tasks/cron/prazos_bolsa.py`, 266 linhas, função `pendencias_da_bolsa`) usa `data_retorno_previsto` e `situacao_retorno` e notifica | `CONFORME` |
| Interstício (período igual ao do financiamento, contado da chegada) | Portaria 289/2018 arts. 98-99; Anexo XI XXIII/XXIV | `intersticio_inicio` / `intersticio_fim`, calculados por `calcular_intersticio` (`inicio = data_retorno_brasil`; `fim = inicio + round(duracao_meses × 30) dias`); `status='em_intersticio'`; `intersticio_adiado_ate` (art. 94) | `PARCIAL` — ID **F-14**: o cálculo usa **mês de 30 dias**, não meses calendário; para 9 meses gera 270 dias em vez de ~274. Severidade Baixa, mas produz prazo legal inexato |
| Prazo máximo de integralização do interstício: 60 meses | Portaria 289/2018 arts. 100-101 | **`AUSENTE NO SISTEMA`** — nenhuma trava/alerta de 60 meses nem registro de devolução proporcional | `AUSENTE NO SISTEMA` — ID **F-15**, severidade Média |
| Suspensão do interstício (saída ≥ 60 dias, art. 111) | Portaria 289/2018 art. 111 | `data_suspensao`/`data_retomada`/`motivo_suspensao` existem, mas sem regra dos 60 dias nem do limite de 30 dias que **não** suspende (§4º) | `PARCIAL` — ID **F-16**, severidade Baixa |
| Prestação de contas de **chegada** em 30 dias (arts. 21, 67) | Portaria 289/2018 | tipos de documento `comprovante_chegada`, `apolice_seguro`, `comprovante_matricula` em `documentos.tipo` + `documentos.prazo`/`data_envio`/`status`; **sem cálculo automático do prazo de 30 dias** | `PARCIAL` `[SEM VALIDAÇÃO]` — ID **F-17**, severidade Média |
| Prestação de contas de **retorno** em 60 dias improrrogáveis (art. 22) | Portaria 289/2018 | `documentos.tipo='comprovante_retorno'`, `certidao_movimentos_migratorios`; `beneficiarios.situacao_prestacao_contas`; job `prestacao_pendente` | `PARCIAL` — prazo não calculado automaticamente (ID **F-17**) |
| Chegada até o último dia do mês de início (art. 66) e perda de deslocamento/instalação se viajar > 30 dias antes (Anexo XI, Cláusula Quarta IV) | Portaria 289/2018 art. 66 | `AUSENTE NO SISTEMA` — ID **F-18**, severidade Baixa |
| Vedada acumulação de bolsas | Portaria 1/2020 art. 6º; Portaria 23/2017 art. 3º; Anexo XI XVII/XVIII | `bolsas_mobilidade.declaracao_nao_acumulacao` (Boolean NOT NULL) — declaratório, sem verificação cruzada | `PARCIAL` (ver ID **D-08**) |
| Dedicação integral e permanência no país (Anexo XI XI/XII; autorização prévia de 30 dias) | Anexo XI | `AUSENTE NO SISTEMA` — ID **F-19**, severidade Baixa |
| Vedada nova bolsa na mesma modalidade/nível (Portaria 1/2020 arts. 7º-8º) | — | `AUSENTE NO SISTEMA` — ID **F-20**, severidade Média |

## 2.4 Execução Financeira — Bolsas no Brasil

| Modalidade | Vigência normativa (Edital 13.4) | Implementação | Classificação |
|---|---|---|---|
| Professor Visitante no Brasil | até 12 meses, fracionável em até 3 períodos; **1 só** auxílio deslocamento/instalação; mensalidades só nos períodos de permanência efetiva | `ck_bolsas_duracao_modalidade`: `BETWEEN 0.5 AND 12`; **`ck_bolsas_fracionamento_range`** (1–3) e **`ck_bolsas_fracionamento_pvb`** (fracionamento > 1 só para PVB); tabela `bolsa_periodos` (ordem, início, fim) com `ck_bolsa_periodos_datas`; validador `validar_fracionamento_pvb` | `CONFORME` quanto a duração e fracionamento; **`AUSENTE NO SISTEMA`** a trava de **um único** deslocamento/instalação no fracionamento e o pagamento de mensalidade apenas nos períodos de permanência — ID **F-21**, severidade Alta |
| Jovem Talento | 6 a 12 meses, renovável até 36 | `BETWEEN 6 AND 12` + `ck_bolsas_duracao_acumulada_36` | `CONFORME` |
| Pós-Doutorado | 6 a 12 meses, renovável até 36 | `BETWEEN 6 AND 12` + `ck_bolsas_duracao_acumulada_36` | `CONFORME` |
| Doutorado Sanduíche no Brasil | 6 a 10 meses | `BETWEEN 6 AND 10` | `CONFORME` |
| PV Brasil ≤ 15 dias usa 0,5 mensalidade; 16+ dias dentro de um mês usa 1 (Anexo VII, nota 3) | — | `duracao_meses` aceita 0,5 (`ge=0.5`) | `PARCIAL` — a granularidade existe, **sem regra automática** de conversão dias→0,5/1 mensalidade. ID **F-22**, severidade Baixa |

**Controle de renovações:** `bolsas_mobilidade.bolsa_origem_id` (FK autorreferente), `duracao_acumulada_meses`, `ck_bolsas_duracao_acumulada_36` (DB) e validador `validar_renovacao_36_meses` (erro acima de 36). O histórico de períodos anteriores é rastreável pela cadeia `bolsa_origem_id` e por `bolsa_periodos`. **`PARCIAL`**, por duas razões (ID **F-23**, severidade Alta):
- `duracao_acumulada_meses` é **campo de entrada**, não calculado: nada impede informar 12 quando a cadeia de renovações já soma 30. Não existe serviço que percorra `bolsa_origem_id` e recalcule o acumulado.
- **Não há alerta preventivo** "a renovação ultrapassaria o limite": a violação só aparece como erro de validação no momento do salvamento, e apenas se o campo acumulado estiver correto.

**ID F-12 — divergência de valores, severidade Média (`PARCIAL`):** o seed de mensalidades no Brasil usa a Portaria 1/2020 Anexo I Tabela 2 — PV Brasil **R$ 14.000**, Jovem Talento **R$ 8.000**, Pós-Doutorado **R$ 4.100**, Doutorado Sanduíche **R$ 2.200**. As progressões do **Anexo VII do Edital** implicam mensalidades de **R$ 14.400**, **R$ 8.400**, **R$ 5.600** e **R$ 3.500** respectivamente (deltas estáveis entre as vigências de 6 e 7 meses, com parcela fixa de R$ 7.250), coerentes com a nota 2 do Anexo VII, que manda aplicar também a **Portaria nº 33, de 16/02/2023** para pós-doutorado e doutorado sanduíche. Como a Portaria 33/2023 está **ausente da pasta** (`DOCUMENTO_AUSENTE_NA_PASTA`), a divergência fica **registrada e não resolvida**: os valores do sistema são os de 2020 e muito provavelmente estão defasados.

## 2.5 Auditoria das 19 Vedações e do Nepotismo

Tabela `catalogo_vedacao` (`codigo`, `descricao`, `base_normativa`, `contrapartida_obrigatoria`, `ativo`) + `despesa_vedacao_checklist` (PK composta `despesa_id` + `vedacao_codigo`, com `verificado`, `verificado_por`, `verificado_em`). Os 19 incisos do Manual AUXPE 3.2.4 foram semeados **literalmente** com `base_normativa='Manual AUXPE 3.2.4, <inciso>'`.

| # | Vedação (Manual AUXPE 3.2.4 / Edital 13.5) | Código | Trava existente | Classificação |
|---:|---|---|---|---|
| 1 | Despesas de capital / bens permanentes | `MAN_I` | validador `vedar_capital_e_bolsa_em_custeio` (rejeita `tipo_despesa='capital'` e `natureza_despesa='capital'`) + `ck_despesas_tipo` (DB só admite `custeio`/`devolucao`) | `CONFORME` `[VALIDADO NO BACKEND E FRONTEND]` |
| 2 | Obras, reformas, intervenções em infraestrutura | `MAN_II` | só checklist declaratório | `[SEM VALIDAÇÃO]` |
| 3 | Pró-labore/gratificação a quem tem vínculo ativo na IES | `MAN_III` | só checklist | `[SEM VALIDAÇÃO]` |
| 4 | Remuneração por palestras/conferências/simpósios | `MAN_IV` | só checklist | `[SEM VALIDAÇÃO]` |
| 5 | Tuition fees / bench fees | `MAN_V` | só checklist | `[SEM VALIDAÇÃO]` |
| 6 | Taxas de inscrição em eventos | `MAN_VI` | só checklist | `[SEM VALIDAÇÃO]` |
| 7 | Pessoal técnico/administrativo de rotina | `MAN_VII` | só checklist | `[SEM VALIDAÇÃO]` |
| 8 | Manutenção institucional / material de expediente (**contrapartida obrigatória**) | `MAN_VIII` (`contrapartida_obrigatoria = TRUE`) | checklist + `CodigoContrapartidaEnum.VI_MANUTENCAO_INSTITUCIONAL` + `catalogo_contrapartida_obrigatoria` | `PARCIAL` — reclassificação como contrapartida é registrável; gasto não é bloqueado |
| 9 | Capacitação linguística / cursos de idiomas | `MAN_IX` | checklist **+ `ck_bolsas_finalidade_capacitacao` (DB)** para bolsas | `PARCIAL` — bloqueado em bolsas, declaratório em despesas |
| 10 | Crachás, pastas, certificados, ornamentação, coquetéis, jantares | `MAN_X` | só checklist | `[SEM VALIDAÇÃO]` |
| 11 | Solenidades, festividades, buffet | `MAN_XI` | só checklist | `[SEM VALIDAÇÃO]` |
| 12 | Assinaturas e anuidades (**contrapartida obrigatória**) | `MAN_XII` (`TRUE`) | checklist + `VII_ASSINATURAS_ANUIDADES` | `PARCIAL` |
| 13 | Locação de máquinas/equipamentos de uso rotineiro (**contrapartida obrigatória**) | `MAN_XIII` (`TRUE`) | checklist + `VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS`; subrubrica `PJ_LOCACAO_MAQUINAS` exige justificativa | `PARCIAL` |
| 14 | Tradução/revisão contínua ou institucional | `MAN_XIV` | checklist + `exige_justificativa` em `PJ_TRADUCAO_REVISAO` | `PARCIAL` |
| 15 | Apoio técnico que substitua atividade permanente / vínculo continuado | `MAN_XV` | checklist + `exige_justificativa` em `PJ_APOIO_TECNICO` e `PF_TECNICO_PONTUAL` | `PARCIAL` |
| 16 | Comunicação/divulgação promocional genérica, brindes | `MAN_XVI` | só checklist | `[SEM VALIDAÇÃO]` |
| 17 | Atividades sociais ou turísticas | `MAN_XVII` | só checklist | `[SEM VALIDAÇÃO]` |
| 18 | **Pagamento de qualquer modalidade de bolsa com custeio** | `MAN_XVIII` | validador `vedar_capital_e_bolsa_em_custeio` (rejeita `rubrica='bolsas'`) + `ck_despesas_rubrica` (DB: só `missoes_trabalho`, `manutencao_projetos`, `acoes_institucionais`) | `CONFORME` `[VALIDADO NO BACKEND E FRONTEND]` |
| 19 | Taxas bancárias, multas, juros, correção monetária | `MAN_XIX` | só checklist | `[SEM VALIDAÇÃO]` |
| — | **Nepotismo** — cônjuge/companheiro/parente até 3º grau e empresas em que sejam sócios | `NEPOTISMO` | `despesas.declaracao_ausencia_parentesco` + **`ck_despesas_ausencia_parentesco_custeio`** (DB: custeio exige TRUE) + `despesas.favorecido_socios_declarados` (NOT NULL) + `bolsas_mobilidade.declaracao_ausencia_parentesco` + `missoes_trabalho.declaracao_ausencia_parentesco` | `CONFORME` (declaratório, com trava no banco) |
| — | Remarcação de passagem / excesso de bagagem | `REMARCACAO_BAGAGEM` | só checklist | `[SEM VALIDAÇÃO]` |
| — | Taxa de gerenciamento/administração | `TAXA_GERENCIAMENTO` | só checklist | `[SEM VALIDAÇÃO]` |

**Síntese das vedações:** 3 das 19 têm bloqueio efetivo no banco (I, XVIII e — para bolsas — IX); 7 são mitigadas por catálogo de subrubricas com justificativa obrigatória ou por reclassificação como contrapartida; **11 dependem exclusivamente do checklist declaratório** — que, pelo **ID F-01**, está **inoperante**. Risco normativo: despesa vedada registrada sem qualquer barreira, com exposição a **glosa na prestação de contas** e a restituição ao erário (Portaria 8/2018 art. 65-IV).

## 2.6 Contrapartidas Institucionais e Adesão de FAPs

| Contrapartida | Fonte | Código no sistema | Classificação |
|---|---|---|---|
| a) Incorporação de temas internacionais nas atividades letivas | Edital 12.1.12-a | `I_ATIVIDADES_LETIVAS_INT` | `CONFORME` |
| b) Páginas dos PPGs em outros idiomas | 12.1.12-b | `II_PAGINAS_PPG_IDIOMAS` (+ tabela `comunicacao_ppgs` com `idiomas`, `traduzido`, `link_original_ok`, coletor `ppgs_traducao.py`) | `CONFORME` |
| c) Treinamento e capacitação de docentes/pesquisadores/técnicos | 12.1.12-c | `III_TREINAMENTO_CAPACITACAO` | `CONFORME` |
| d) Apoio e acolhimento a visitantes no Brasil | 12.1.12-d | `IV_ACOLHIMENTO_VISITANTES` (+ `acolhimento_iah`) | `CONFORME` |
| e) Compartilhamento das iniciativas de capacitação linguística | 12.1.12-e | `V_COMPARTILHAMENTO_IDIOMAS` (+ `compartilhamento_infraestrutura.tipo='centro_idiomas'`) | `CONFORME` |
| Manutenção institucional (contrapartida obrigatória) | Manual AUXPE 3.2.4-VIII; Edital 13.5-V | `VI_MANUTENCAO_INSTITUCIONAL` | `CONFORME` |
| Assinaturas e anuidades (contrapartida obrigatória) | Manual AUXPE 3.2.4-XII | `VII_ASSINATURAS_ANUIDADES` | `CONFORME` |
| Locação de equipamentos rotineiros (contrapartida obrigatória) | Manual AUXPE 3.2.4-XIII | `VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS` | `CONFORME` |

Suporte: `contrapartidas` com `ck_contrapartidas_codigo` (DB, lista fechada), `ck_contrapartidas_status` (`ofertada/em_execucao/cumprida/nao_cumprida`), `ck_contrapartidas_exercicio` (2026–2030), `valor_estimado` (NOT NULL), `comprovacao`, `arquivo_id`, `obrigatoria` (Boolean NOT NULL) e `catalogo_contrapartida_obrigatoria` por rede. **`CONFORME`** — as 5 contrapartidas do item 12.1.12 e as 3 obrigatórias do Manual AUXPE estão integralmente cobertas, com acompanhamento de execução por exercício.

**FAPs (Edital 15):** `faps` registra `fap`, `ies_beneficiaria`, `itens_fomentados` (ARRAY com `ItemFomentoFapEnum`: mobilidade nacional, seminários internos, bolsas de apoio administrativo, outros — exatamente o item 15.1), `valor_estimado/repassado/executado` com `ck_faps_consistencia_valores` (executado ≤ repassado ≤ estimado), `numero_act`, `data_assinatura_act`, `vigencia_act_inicio/fim`, `arquivo_act_id`, `arquivo_plano_trabalho_id`, `status` (`negociacao/vigente/encerrado`) e `exercicio` (2026–2030). O **ACT e o Plano de Trabalho** exigidos pelo item 15.3 têm campo próprio e arquivo. **`CONFORME`**.

**ID F-24 — `AUSENTE NO SISTEMA`, severidade Baixa:** Edital 6.8 exige que recursos de **outras fontes** constem da "planilha de recursos aplicados do relatório anual". Há `orcamento.fonte`/`fonte_nome`, `FonteRecursoEnum` e `orcamento_envelopes.agencia_financiadora`, mas não há consolidação dessas fontes no conteúdo do relatório anual (`relatorios_prestacao_contas.conteudo`).

---

# SEÇÃO 3 — SUFICIÊNCIA E NECESSIDADE DOS DADOS DOS FORMULÁRIOS E CAMPOS

Auditadas **38 coleções / 39 variantes / 633 campos** de `CGT_CAMPOS` (`public/assets/js/dados/cadastro-campos.js`), os **25 blocos** de `dimensoes-taxonomia.js` e os **10 formulários standalone** de `5.4`.

## 3.1 Teste de Necessidade (excesso / redundância) e 3.2 Teste de Suficiência (omissão)

| # | Coleção (campos) | Excesso / sem lastro normativo | Omissão para a fase de execução | Classificação |
|---:|---|---|---|---|
| 1 | `comunicacao` (13) | `destaque` ("Destacar no portal da rede") — `NÃO CONSTA NA BASE NORMATIVA` (recurso de produto) | — (cobre Edital 12.1.16 e 17.4: `cita_capes`, `idioma`, `url_comprovacao`) | `CONFORME` |
| 2 | `planos` (34) | — | — (metas ano 1/2/3/5, valores atingidos, `justificativa_nao_execucao`, `marco_ano_avaliacao`, `reduz_assimetrias`) | `CONFORME` |
| 3 | `acolhimento_iah` (12) | — | — | `CONFORME` |
| 4 | `faps` (16) | — | — (ACT, plano de trabalho, vigência) | `CONFORME` |
| 5 | `propriedade_intelectual` (23) | — | — (Edital 29.3: custos, % criadores, ganho econômico, Lattes, comunicação à CAPES) | `CONFORME` |
| 6 | `beneficiarios` (37) | `ordem`, `origem`, `criado_por_pedido` — controle interno, `NÃO CONSTA NA BASE NORMATIVA` (aceitável) | `situacao_migratoria`, `servidor_publico`, `afastamento_dou_publicado`, `aceite_domicilio_eletronico`, dados bancários, cartas de anuência, `situacao_prestacao_contas` — existem no banco, **só preenchíveis pelo autoatendimento** (`MeusDadosPayload`), não pelo gestor | `PARCIAL` (ID **S-01**, Média) |
| 7 | `bolsas` (48) | — | `valor_adicional_dependente_*` (4), `intersticio_adiado_ate`, `janela`, `situacao_selecao` ausentes do form (existem no banco); `periodos`, `qtd_dependentes`, `data_retorno_previsto`, `situacao_retorno` são **"somente form"** com risco de descarte (radiografia 5.5.1) | `PARCIAL` (ID **S-02**, Alta) |
| 8 | `editais_internos` (18) | — | — (Edital 16.1: mérito, inelegibilidade, recurso, divulgação; 16.2: `declaracao_lei_15124` obrigatória) | `CONFORME` |
| 9 | `compartilhamento_infraestrutura` (8) | — | — (Edital 7.1-II) | `CONFORME` |
| 10 | `contrapartidas` (10) | — | — | `CONFORME` |
| 11 | `bolsas_cotas` (14) | — | — (alocação por instância: CG/tema/projeto — Edital 13.6) | `CONFORME` |
| 12 | `cotutelas_dupla_titulacao` (9) | — | — (Anexo II 2.3.2-d) | `CONFORME` |
| 13 | `despesas` (17) | — | `favorecido_socios_declarados` (nepotismo em empresas — Manual AUXPE), `moeda`/`valor_moeda_original`/`taxa_conversao`, `plano_trabalho_id`, `orcamento_id` ausentes do form; `SAQUE_VISA_PLUS_EXTERIOR` ausente do select (existe no banco) | `PARCIAL` (ID **S-03**, Alta) |
| 14 | `documentos` (10) | — | — (13 tipos cobrem Edital 20.3, Portaria 289/2018 arts. 96-97 e etapas chegada/retorno/interstício) | `CONFORME` |
| 15 | `presencas_internacionais` (13) | — | — (Anexo II 2.3.2-g; Dimensão 4) | `CONFORME` |
| 16 | `diagnostico` (16) | `ppgs[].programas_institucionais` e `ppgs[].outros_programas_institucionais` — **"somente form"**, descartados pelo schema (radiografia 5.5.1); servem ao item 4.7.4 (sombreamento), hoje coberto por `tema_ppg.declaracao_sem_sombreamento` | `ies` é obrigatório no schema e **ausente do form** → 422 (radiografia 5.5.1) | `PARCIAL` (ID **S-04**, Alta) |
| 17 | `dimensoes` (22) | — | — (`dim` 1–7, tipo, `fase_projeto`, `marco_ano_avaliacao`, `ano_referencia`, metas textuais) | `CONFORME` |
| 18 | `governanca_ies` (14) | — | `ppgs_nota_3` e `ppgs_nota_4` existem no banco (com `ck_governanca_ies_ppgs_notas_3_4`) e **não estão no form**, que só expõe notas 5/6/7 — prejudica o cálculo do **porte agregado** (Edital 14.2, que conta PPGs **nota ≥ 3**) | `PARCIAL` (ID **S-05**, **Alta**) |
| 19 | `diagnostico_mobilidade` (14) | campos de **fase de proposta** (linha de base 2017–2024) — mantidos legitimamente como baseline (Anexo II 2.3.2-c) | — | `CONFORME` |
| 20 | `dimensoes_baseline` (4) | `label`, `vals`, `ordem` — estrutura do **modelo legado `DimensaoBaseline`**, cuja tabela física foi removida (migration `34e0b9a0b1c2`) | o form não expõe `dimensao`, `subdimensao_codigo`, `ano_referencia`, `fonte` de `dimensao_baseline_item` (tabela viva) | `PARCIAL` (ID **S-06**, Alta — risco de 500) |
| 21 | `orcamento` (21) | — | `devolvido`, `tipo_recurso_auxpe`, `missao_parametros` ausentes do form | `PARCIAL` (ID **S-07**, Média) |
| 22 | `marcos_governanca` (7) | — | `ies`, `tema_id`, `projeto_id`, `reuniao_id`, `liberacao_recursos_suspensa` ausentes do form (existem no banco); enum do form com 6 de 11 tipos | `PARCIAL` (ID **M-03**, Alta) |
| 23 | `missoes_trabalho` (34) | opção `gestor_comite` em `categoria_membro` — **não existe** em `ck_missoes_categoria_membro` ⇒ **500 CheckViolation** (radiografia 5.5.2) | `afastamento_arquivo_id` (Portaria 8/2018 art. 16 §1º), `seguro_cortesia`, `moeda_diaria`, `taxa_conversao_bc`, `data_pagamento_diaria`, `continente`, `formato`, `is_brics` | `PARCIAL` + defeito 500 (IDs **F-06**, **C-03**, Alta) |
| 24 | `setor_nao_academico` (13) | — | — (Dimensão 7; Anexo I def. 40) | `CONFORME` |
| 25 | `plano_governanca_rede` (8) | — | o banco tem 13 campos textuais de governança (inclui `compartilhamento_conhecimento_sociedade`, `compartilhamento_praticas_gestao`, `responsabilidades_comite_*`, `controle_monitoramento`, `justificativa_composicao_rede`); o form expõe 6 → itens 12.1.14/12.1.15/12.1.17 **sem campo na interface** | `PARCIAL` (ID **S-08**, Média) |
| 26 | `plano_acao_pei` (10) | — | `anuencia_responsavel_nome/cargo/data/arquivo_id` e `pdi_inicio/pdi_fim/pdi_link` ausentes do form | `PARCIAL` (ID **S-09**, Baixa) |
| 27 | `tema_ppg` (20) | — | — (IDH-M, situação, natureza, quadriênio, sombreamento, elegibilidade nota A) | `CONFORME` |
| 28 | `producoes_impacto_sociedade` (10) | — | — | `CONFORME` |
| 29 | `producao_cientifica` (25) | — | — (Anexo II 2.4; crédito CAPES 001; veículo internacional) | `CONFORME` |
| 30 | `projetos` (22) | — | — (9 requisitos do Anexo X) | `CONFORME` |
| 31 | `curriculo_internacional` (2 variantes, 21) | — | `semestre`/`ano_letivo`/`matriculados` aparecem no bloco 14 da taxonomia, não na variante base | `CONFORME` |
| 32 | `relatorios` (14) | — | `percentual_completude`, `campos_preenchidos/totais`, `chave` são de controle (ok). **`PRESTACAO_CONTAS_FINANCEIRA` ausente do select** (existe no banco) | `PARCIAL` (ID **M-04**, Média) |
| 33 | `repasses` (9) | — | 10 campos de execução financeira ausentes — ver **ID F-03** | `PARCIAL` (**Alta**) |
| 34 | `reunioes` (12) | `data_envio_pela_capes` e `ies` são **"somente form"** e **descartados** por `ReuniaoPayload` (`extra='ignore'`) — perda silenciosa (radiografia 5.5.2) | `participantes` é JSONB no form, mas existe a tabela relacional `reuniao_participantes` (com `presente`, `membro_comite_id`) sem campo no form | `PARCIAL` (ID **C-01**, Alta) |
| 35 | `riscos` (12) | — | — (Edital 12.1.18) | `CONFORME` |
| 36 | `diagnostico_swot` (4) | — | `ano_referencia` existe no banco e **não** no form ⇒ SWOT não tem série histórica anual | `PARCIAL` (ID **S-10**, Baixa) |
| 37 | `temas` (19) | — | 5 campos normativos **"somente form"** com risco de descarte — ver **ID D-11** | `PARCIAL` (**Alta**) |
| 38 | `termos` (20) | — | `parte_tipo` sem `comite`/`rede` — ver **ID D-02** | `PARCIAL` (Média) |

**Campos remanescentes da fase de proposta sem utilidade na execução** (`NÃO CONSTA NA BASE NORMATIVA` para a fase atual, severidade Baixa — ID **S-11**): `diagnostico.status` (`rascunho/enviado/validado`) e `diagnostico.data_envio`; `diagnostico_ies.anuencia_proposta`; `plano_acao_pei.status='Em elaboração'`; `dimensoes_baseline` integral; `tema_ppg.elegivel_fomento`/`nota='A'` (elegibilidade resolvida com o Resultado Final); `editais_internos`… (este último **permanece necessário**: a seleção de bolsistas é atividade de execução, item 16). Recomenda-se **ocultar**, não excluir, para preservar o registro histórico exigido pela Seção 1.

## 3.3 Eixos obrigatórios de filtragem e desagregação

Verificação de `IES`, `Tema`, `Ano/Período`, `PPG` e `Comprovação/Arquivo` em todas as entidades de execução:

| Entidade | IES | Tema | Ano | PPG | Arquivo | Observação |
|---|:--:|:--:|:--:|:--:|:--:|---|
| `bolsas_mobilidade` | ✔ `instituicao_id` | ✔ | ✔ | ✔ | ✔ | completo |
| `missoes_trabalho` | ✔ | ✔ | ✔ | n/a | ✔ | completo |
| `despesas` | ✔ `ies`+`instituicao_id` | ✔ `tema`+`tema_id` | ✔ `exercicio` | n/a | ✔ | **duplicidade** `ies`×`instituicao_id` e `tema`×`tema_id` (ID **S-12**, Baixa) |
| `orcamento` | ✔ `ies`+`instituicao_id` | ✔ `tema`+`tema_id` | ✔ `exercicio` | n/a | ✔ | mesma duplicidade |
| `repasses` | ✔ | ✔ | ✔ | n/a | ✔ | completo |
| `contrapartidas` / `faps` / `devolucoes` | ✔ | ✔ | ✔ | n/a | ✔ | completo |
| `producoes_intelectuais` | ✔ | ✔ (NOT NULL) | ✔ | ✔ | ✔ | completo |
| `marcos_governanca` | ✔ | ✔ | ✖ | n/a | ✔ | **sem `ano`/`ano_referencia`** (ID **S-13**, Média) |
| `relatorios_prestacao_contas` | ✔ | ✔ | ✔ | n/a | ✔ | completo |
| `dimensao_indicador` | ✔ | ✔ | ✔ | ✔ | ✔ | completo |
| `reunioes` | ✔ | ✔ | ✔ | ✔(n/a) | ✔ | completo |
| `termos` | ✔ | ✔ | ✔ | n/a | ✔ | completo |
| `plano_governanca` | ✖ | ✖ | ✔ | n/a | ✔ | é documento **da rede** (correto) |
| `diagnostico_swot` | ✖ | ✖ | ✔ (banco) | n/a | ✖ | ver ID **S-10** |
| `riscos` | ✔ | ✔ | ✔ | n/a | ✔ | completo |
| `propriedade_intelectual` | ✔ | ✔ | ✔ | n/a | ✔ | completo |
| `acolhimento_iah`, `eventos_iah`, `presencas_estrangeiros`, `disciplinas_ioc`, `iniciativas_ioc`, `acordos_cooperacao`, `projetos_cooperacao_academica`, `bancas_internacionais`, `redes_internacionais`, `visibilidade_internacional`, `cotutelas_dupla_titulacao`, `parceiros_nao_academicos`, `producoes_impacto_sociedade`, `comunicacao_ppgs`, `editais_internos`, `compartilhamento_infraestrutura`, `acoes_comunicacao` | ✔ | ✔ | ✔ | ✔ onde aplicável | ✔ | completos |

`CONFORME` em 29 de 31 entidades de execução. **Ressalva funcional importante (ID S-14, severidade Alta):** os eixos existem no modelo, mas **7 endpoints GET declaram `tema_id` ou `ano` e os descartam** (radiografia 3.2.1), e **13 dos 18 controladores JS** não enviam `CGT_FILTROS_GLOBAIS.queryString()` — inclusive `painel-inicio.js`, que escuta `aoMudar` e recarrega 4 APIs **sem** os filtros. A desagregação por IES/Tema/Ano, exigida para a Avaliação Intermediária, é portanto **parcialmente ilusória na interface**.

## 3.4 Auditoria dos JSONB indocumentados

43 colunas JSONB; 14 classificadas `SCHEMA_JSONB_INDOCUMENTADO` (0 referências em código):

| # | Coluna | Conteúdo inferível | Proposta |
|---:|---|---|---|
| 1 | `pedidos.prestacao` | nenhum uso; substituída pelo fluxo `relatorios_prestacao_contas` + `beneficiarios.situacao_prestacao_contas` | **Remover** (migration de drop) |
| 2-3 | `auditoria_mutacao.estado_anterior` / `estado_novo` | snapshots de linha gravados por `registrar_auditoria_before_flush` (`app/db/session.py:55-205`) — **genéricos por natureza** | **Manter sem schema** (documentar: "snapshot serializado da linha"); é o padrão correto para auditoria |
| 4 | `comparativo_producao_bases.openalex_por_ano` | `{ano: contagem}` gravado por `producao_comparativo_bases.py` | Documentar como `dict[str(ano), int]`; opcional: tabela `comparativo_producao_ano` |
| 5 | `painel_config.tecnico_capes` | legado de `tecnico_capes_nome`/`tecnico_capes_email`, já colunas próprias | **Remover** |
| 6 | `diagnostico_ies.anuencia_proposta` | anuência da proposta (fase de inscrição) | **Remover** (fase encerrada) ou migrar para `termos` |
| 7 | `diagnostico_ies.apoio_fap` | carta de apoio da FAP (Edital 20.3.2-II) — hoje relacional em `faps` | **Remover**; `faps` é a fonte |
| 8 | `diagnostico_ies.contrapartidas` | superseded por `contrapartidas` | **Remover** |
| 9 | `diagnostico_ies.cotutela_dupla_titulacao` (também `[SEM_PROTEÇÃO]`) | superseded por `cotutelas_dupla_titulacao` | **Remover** |
| 10 | `diagnostico_ies.curriculo_lingua_estrangeira` | superseded por `disciplinas_ioc` + `iniciativas_ioc` | **Remover** |
| 11 | `diagnostico_ies.dirigente_maximo` | superseded por `dirigente_nome`/`dirigente_cargo`/`dirigente_inicio_mandato` | **Remover** |
| 12 | `diagnostico_ies.integracao_sociedade_civil` | superseded por `parceiros_nao_academicos` | **Remover** |
| 13 | `diagnostico_ies.outras_redes` | item 5 do Edital (participação em outras redes) — **sem substituto relacional** | **Estruturar**: tabela `ies_outra_rede (rede_id, ies, rede_externa, papel, tema, ppg)` |
| 14 | `diagnostico_ies.pdi` | superseded por `plano_acao_pei` (`pdi_inicio`, `pdi_fim`, `pdi_link`, `alinhamento_pdi`) | **Remover** |

JSONB **com uso** e sem schema estruturado, que merecem tipagem por carregarem dado normativo (ID **J-01** a **J-05**):

| Coluna | Risco normativo | Proposta |
|---|---|---|
| `repasses.cronograma_desembolso` e `repasses.parcelas` | cronograma de desembolso por exercício é exigência do Edital 12.1.19/26.1 e está em JSONB livre | tabela `repasse_parcela (repasse_id, exercicio, ordem, valor, data_prevista, data_liberacao, liberada)` — **a tabela física `repasse_parcelas` já existe sem modelo ORM** (migration `32c8f7e8f9a0`): basta mapeá-la (ID **J-01**, Alta) |
| `relatorios_prestacao_contas.conteudo` (NOT NULL) | guarda **todo** o corpo dos 7 tipos de relatório, incluindo matriz de metas e balanço final | há 8 schemas Pydantic de conteúdo (`RelatorioAnualMonitoramentoConteudo`, `AvaliacaoIntermediariaConteudo`, `AvaliacaoFinalConteudo`, `IndicadoresEvolucaoConteudo`, `CusteioInstitucionalSchema`, `CusteioTemasProjetosSchema`, `BolsasMobilidadeSchema`) — **vincular por `tipo_relatorio` com `discriminator`** (ID **J-02**, Alta) |
| `relatorios_prestacao_contas.pendencias` | prazos de resposta a parecer da CAPES | estruturar `{data_parecer, prazo_resposta_pendencia, itens[]}` (ID **J-03**, Média) |
| `orcamento.missao_parametros` | parâmetros de cálculo de missão (diárias/grupo) | já há `ck_orcamento_missao_parametros_obj`; tipar com schema (ID **J-04**, Baixa) |
| `membros_rede.historico`, `pedidos.historico`, `repasses.historico`, `diagnostico_swot.historico` | trilha de alteração paralela a `auditoria_mutacao` | consolidar em `auditoria_mutacao` (ID **J-06**, Baixa) |
| `tema.coordenadores`, `tema.ppgs` | duplicam `membros_comite` e `tema_ppg` | remover após migração de dados (ID **J-07**, Média) |
| `plano_acao.indicadores`, `plano_acao.indicadores_metas` | duplicam `dimensao_indicador` (que tem FK `plano_acao_id`) | remover após migração (ID **J-08**, Média) |
| `diagnostico_ies.instrumento_repasse` (JSONB, 11 refs) | instrumento de repasse é regra do Edital 13.1.1 e já é coluna em `orcamento`/`repasses` | consolidar (ID **J-09**, Média) |

**Perda silenciosa (`RISCO_PERDA_SILENCIOSA`):** apenas 2 schemas usam `extra='allow'` (`PedidoPayload`, `ChamadoPayload`), ambos com `dados_extras` + achatamento em `MODELOS_EXTRAS_ACHATADOS` — **mitigado**, `CONFORME`. O risco real está nos schemas com `extra='ignore'` (padrão) que recebem campos de formulário inexistentes: `reunioes` (ID **C-01**), `editais_internos` pela rota relacional (9 campos — ID **C-02**), `temas` (ID **D-11**), `diagnostico` (ID **S-04**), `bolsas` e `despesas` (IDs **S-02**/**S-03**), e `AcordoCooperacaoCreate.is_parceiro_nao_academico`, aceito pelo schema e **inexistente no ORM** (ID **C-04**).

---

# SEÇÃO 4 — MONITORAMENTO DAS 7 DIMENSÕES (ANEXO III) E EVOLUÇÃO DO BASELINE (ANEXO II)

## 4.0 Limitação estrutural desta seção

O **Anexo III é exclusivamente conceitual**: descreve as 7 Dimensões em prosa e **não enumera indicadores**. O **"formulário de indicadores de evolução da internacionalização"** que o Edital 27.4 e o Manual AUXPE Seção 6 mandam preencher na implementação **não está na pasta** (`DOCUMENTO_AUSENTE_NA_PASTA`). Portanto, a aderência indicador-a-indicador **não é auditável**; o que se audita aqui é (a) a cobertura dos **eixos descritos** no Anexo III, (b) a cobertura dos **itens do Anexo II 2.3.2 e 2.4** (que são a lista concreta de indicadores do diagnóstico/baseline) e (c) a **capacidade de série histórica**.

## 4.1 Infraestrutura comum de indicadores

- `dimensao_indicador`: `dim` (1–7, `ck_dimensao_indicador_dim`), `tipo` (`quantitativo/qualitativo/binario`), `valor`, `meta`, `unidade`, `ies`, `ppg`, `tema_id`, **`ano_referencia`** (`ck_dimensao_indicador_ano_ref` 2017–2031), **`fase_projeto`** (`DIAGNOSTICO_2017_2024` | `EXECUCAO_VIGENCIA`), **`marco_ano_avaliacao`** (`ano_1/ano_2_intermediario/ano_3/ano_5_final`), `situacao_atual_qualitativa`, `meta_intermediaria_texto`, `meta_final_texto`, `formula`, `limitacao`, `fonte_auto`, `calculado_em`, `valor_mudou_em`, `plano_acao_id` FK, `arquivo_id` FK.
- `dimensao_baseline_item`: `UniqueConstraint (rede_id, ies, dimensao, subdimensao_codigo, ano_referencia)` + `fonte` + `arquivo_id` — **estrutura correta para série histórica anual por IES**.
- Coletor `dimensoes_calcular.py` (1327 linhas, 60+ funções) calcula os indicadores **deriváveis** por Dimensão; 25 blocos em `dimensoes-taxonomia.js`; 7 telas `public/redes/dimensoes/*` com dashboards próprios.

**A separação diagnóstico × execução existe e é explícita** (`fase_projeto`, `ck_producoes_intelectuais_fase`, `ck_diag_mob_ano` 2017–2024 vs `ck_bolsas_mobilidade_ano` 2026–2030). Este é o ponto mais forte do sistema para a fase de execução: `CONFORME`.

## 4.2 Defeitos que inviabilizam o cálculo automático (severidade CRÍTICA)

**ID DIM-01 — `[SEM VALIDAÇÃO]` / falha de execução, Crítica.** `gravar_indicador` (`app/tasks/coletores/dimensoes_calcular.py:1140`) grava `"tipo": "auto"`; o adaptador `AdaptadorORM("dimensoes", DimensaoIndicador, …)` (`app/tasks/lib/adaptadores.py:652-672`) mapeia `tipo → DimensaoIndicador.tipo`; e o banco tem **`ck_dimensao_indicador_tipo CHECK (tipo IN ('quantitativo','qualitativo','binario'))`**. Toda gravação de indicador calculado viola a constraint ⇒ **CheckViolation**. Consequência: **o job diário de cálculo das 7 Dimensões não consegue persistir resultado algum**; os cards "calculados no backend" exibem apenas o que foi digitado manualmente.

**ID DIM-02 — `[SEM VALIDAÇÃO]` / falha de execução, Crítica.** O mesmo adaptador registra `"dimensoes_baseline" → DimensaoBaseline`, modelo cuja **tabela física foi removida** por `DROP TABLE IF EXISTS dimensao_baseline` (migration `34e0b9a0b1c2`). A função `gravar_baseline()` do coletor escreve nessa coleção ⇒ erro de tabela inexistente (HTTP 500 / falha do job). O baseline **vivo** é `dimensao_baseline_item`, que o coletor **não** alimenta.

**ID DIM-03 — `PARCIAL`, Alta.** O coletor grava `periodo_referencia` (String, ex.: `"2026"`) e **não** grava `ano_referencia` (Integer) nem `fase_projeto` — exatamente as duas colunas que sustentam a série histórica e a separação diagnóstico/execução. O adaptador não mapeia esses campos. Resultado: mesmo corrigidos DIM-01/DIM-02, os indicadores calculados **não ficariam desagregados por ano de referência**.

## 4.3 Dimensão por Dimensão

### Dimensão 1 — Governança e compromisso institucional
| Eixo (Anexo III / Anexo II 2.3.2-h) | Entidade / cálculo | Série anual? | Fonte do KPI |
|---|---|:--:|---|
| PEI/PDI e alinhamento | `plano_acao_pei` (`status`, `ato_normativo`, `alinhamento_pdi`, `pdi_link`, `ano_inicio/ano_fim`, `ano_referencia`); `_d1_pei` | ✔ `ano_referencia` | `CALCULADO_NO_BACKEND` (`/api/diagnostico/{r}/conformidade`, `/progresso`) |
| Unidade de RI e Centro de Idiomas no organograma | `governanca_ies.unidade_ri`, `centro_linguistico` (+ 3 arquivos comprobatórios), `diagnostico_ies.possui_unidade_relacoes_internacionais`, `possui_centro_idiomas` | ✔ `governanca_ies.ano` | `CALCULADO_NO_BACKEND` |
| Infraestrutura e recursos | `governanca_ies.recursos` (ARRAY) + `recursos_descricao` + `sem_recursos`; `compartilhamento_infraestrutura` | ✔ | `CALCULADO_NO_BACKEND` |
| Comitês e atas | `comites`, `membros_comite`, `reunioes`, `reuniao_participantes` | ✔ `reunioes.ano` | `CALCULADO_NO_BACKEND` (`/api/governanca/{r}/comites`) |
| Termos | `termos` (7 tipos) | ✔ `ano` | `CALCULADO_NO_BACKEND` |
| Comunicação | `acoes_comunicacao` (+ `link_ok`, `link_status`, coletor `comunicacao_link.py`) | ✔ `ano` | `CALCULADO_NO_BACKEND` |
| Riscos | `riscos` (`probabilidade`, `impacto`, `mitigacao`, `prazo_mitigacao`, `ano_referencia`) | ✔ | `CALCULADO_NO_FRONTEND` (`governanca-dashboard.js`) |
| Normativos / orçamento próprio / gestão em fóruns | `_d1_normativos`, `_d1_orcamento_proprio`, `_d1_gestao_em_foruns` | ✔ | `CALCULADO_NO_BACKEND` (bloqueado por **DIM-01**) |
**Veredito D1:** `CONFORME` quanto a evolução anual (não é snapshot de proposta) — ressalvados DIM-01/02/03.

### Dimensão 2 — Cooperação e visibilidade internacional
| Eixo | Entidade | Série anual? | Fonte |
|---|---|:--:|---|
| Acordos por região + BRICS (Anexo II 2.3.2-b, i–vii) | `acordos_cooperacao` (`regiao_geografica` com `ck_acordos_cooperacao_regiao`, `is_brics` ortogonal, `instrumento`, `nivel_abrangencia`, `ror_id`), coletor `cooperacao_dou.py` + `instituicoes_ror.py` | ✔ `ano` | `CALCULADO_NO_BACKEND` + mapa `mapa-cooperacao.js` |
| Projetos conjuntos com fomento nacional/internacional (2.3.2-e) | `projetos_cooperacao_academica` (`fomento`, `valor_captado`, `moeda`) | ✔ `ano`, `ano_inicio` | `CALCULADO_NO_BACKEND` |
| Redes internacionais | `redes_internacionais` (`papel_ies`, `qtd_paises`, `ano_ingresso`) | ✔ | `CALCULADO_NO_BACKEND` |
| Bancas internacionalizadas | `bancas_internacionais` (`nivel`, `tipo_participacao`, `formato`, `is_brics`) | ✔ `ano` | `CALCULADO_NO_BACKEND` |
| Eventos no exterior / visibilidade | `visibilidade_internacional` (`tipo_registro`, `papel_participacao`, `categoria_participante`) | ✔ `ano` | `CALCULADO_NO_BACKEND` |
| Cotutela e dupla titulação (2.3.2-d) | `cotutelas_dupla_titulacao` (`tipo_titulacao`, `qtd_alunos_beneficiados`) | ✔ `ano_referencia` | `CALCULADO_NO_BACKEND` (`/resumo-cotutela-ppg`) |
**Veredito D2:** `CONFORME`. Os 6 continentes + BRICS do Anexo II estão modelados com constraint no banco e `is_brics` ortogonal — exemplar.

### Dimensão 3 — IoC e multilinguismo
| Eixo | Implementação | Classificação |
|---|---|---|
| **Média das disciplinas em LE dos últimos 4 anos/períodos** (Manual Sistema 6.2.7; FAQ III item 26) | `disciplinas_ioc` (`ano_letivo`, `semestre`, `matriculados`, `idioma`) + **endpoint dedicado** `GET /api/curriculo/{rede_id}/disciplinas/media-matriculados` (`curriculo_service.calcular_media_matriculados`) + `_media_4_periodos()` no coletor, que usa **divisor fixo 4** conforme a FAQ e **emite a limitação explícita** quando há menos de 4 períodos (`_lim_periodos`) | **`CONFORME` — o sistema calcula a média automaticamente**, com transparência metodológica. Implementação exemplar |
| PLE/PLA para estrangeiros | `iniciativas_ioc.tipo='PLE_PLA_ESTRANGEIROS'` (`ck_iniciativas_ioc_tipo` no banco) + `_d3_portugues_estrangeiros` | `CONFORME` |
| COIL / módulo internacional | `tipo='COIL_MODULO_INTERNACIONAL'` | `CONFORME` |
| Reforma de matriz curricular, interculturalidade, gestão de RI | `tipo IN ('REFORMA_MATRIZ_CURRICULAR','INTERCULTURALIDADE','GESTAO_RI')` | `CONFORME` |
| Cotutela/dupla titulação | em D2 (`cotutelas_dupla_titulacao`) | `CONFORME` |
| Compartilhamento linguístico na Rede (contrapartida e) | `compartilhamento_infraestrutura.tipo='centro_idiomas'` + `_d3_compartilhados` | `CONFORME` |
| Páginas de PPG em outros idiomas | `comunicacao_ppgs` + coletor `ppgs_traducao.py` | `CONFORME` |
**Veredito D3:** `CONFORME`, inclusive no único cálculo automático explicitamente exigido pelo protocolo.

### Dimensão 4 — IaH
`eventos_iah` (`tipo_evento`, `publico_estimado`, `publico_internacional`, `is_seminario_anual_rede` — Edital 7.3), `acolhimento_iah` (`ck_acolhimento_tipo`: ALJ/AUX/PSI/PLE/VAM; `qtd_atendidos_internacional` com `ck_acolhimento_qtd_int`), `presencas_estrangeiros` (`categoria`, `tipo_vinculo`, **`is_mobilidade_formal`** — que materializa a exclusão "exceto mobilidade formal" do Anexo III e do Anexo II 2.3.2-g), `iniciativas_ioc` (capacitação linguística/intercultural). Cálculos `_d4_*` (7 funções). Todos com `ano`. **Veredito D4:** `CONFORME`.

### Dimensão 5 — Mobilidade
| Eixo exigido | Implementação | Classificação |
|---|---|---|
| Fluxos IN e OUT | `tipo_fluxo` + `ck_bolsas_mobilidade_tipo_fluxo` (ORM, **ausente do banco** — ID **CK-04**) e `ck_missoes_tipo_fluxo` (no banco) | `PARCIAL` |
| Por categoria (pós-graduandos, docentes, pesquisadores, gestores, técnicos) | `ck_bolsas_categoria`, `ck_diag_mob_categoria`, `ck_missoes_categoria_membro`, `ck_visibilidade_cat_part` — **as 5 categorias do Anexo III em 4 tabelas** | `CONFORME` |
| Por continente e BRICS | `continente`/`ck_missoes_continente`, `ck_diagnostico_mobilidade_continente`, `is_brics` | `CONFORME` |
| Presencial e virtual | `formato` com `ck_bolsas_formato`, `ck_diag_mob_formato`, `ck_missoes_formato` (`presencial/virtual/hibrido`) | `CONFORME` |
| Com e sem acordo | `com_acordo` (Boolean NOT NULL) + `acordo_id` FK em bolsas e missões | `CONFORME` |
| Linha de base 2017–2024 | `diagnostico_mobilidade` + `ck_diag_mob_ano (2017–2024)` + `agencia_fomento` + `mantenedora` (Manual Sistema 6.2.8: só bolsas não CAPES) | `CONFORME` |
| Execução 2026–2030 | `bolsas_mobilidade` + `ck_bolsas_mobilidade_ano (2026–2030)`; `_d5_investido`, `_d5_docentes_missao_curta`, `_d5_posdocs_estrangeiros` | `CONFORME` |
**Veredito D5:** `CONFORME` (ressalva CK-04).

### Dimensão 6 — Produção intelectual internacionalizada
| Regra | Implementação | Classificação |
|---|---|---|
| Tipos: artigos, livros/capítulos, técnica/tecnológica, artístico-cultural | `tipo_manual` (`ck_producoes_tipo_manual`: ARTISTICO_CULTURAL/BIBLIOGRAFICA/TECNICA/TRABALHO_DE_CONCLUSAO — **os 4 tipos do Manual Sistema 6.2.5**) + `subtipo` (15 valores, `ck_producoes_subtipo`) | `CONFORME` |
| **Amostra: até 3 por tema e por IES** (Anexo II 2.4.1; Manual 6.2.5) | `validar_cotas_producao_anexo_ii`: erro em `total_tema_ies >= 3` | `CONFORME` `[VALIDADO APENAS NO BACKEND]` |
| **Teto global 60/75/90 conforme 4/5/6 IES** | `teto_amostra = 15 × max(qtd_ies, 4)` → 60/75/90 | `CONFORME` |
| **Até 3 destaques por IES (12/15/18 na rede)** | `total_destaques_ies >= 3` e `teto_destaques = 3 × max(qtd_ies,4)`; `is_destaque_impacto` | `CONFORME` (FAQ III item 28: destaques são **por instituição** — exatamente como implementado) |
| **Máx. 50% da coordenadora** | `percentual_coordenadora > 50.0` ⇒ erro | `CONFORME` |
| Critério de internacionalização (veículo internacional **ou** coautor estrangeiro) | `ck_producoes_criterio_d6` (DB, `NOT VALID` — vale para novos registros) + validação espelhada no schema | `CONFORME` |
| **Crédito CAPES Código 001** | `possui_credito_capes` + `texto_credito_capes` + `idioma_credito` + **`ck_producoes_credito_capes_execucao`** (DB: `fase_projeto='EXECUCAO_VIGENCIA'` ⇒ `possui_credito_capes = TRUE`) | `CONFORME` — **implementação exemplar** da Portaria 206/2018 e do Edital 17.4 |
| Comparativo multi-base (Scopus × OpenAlex) | `comparativo_producao_bases` + coletores `producao_comparativo_bases.py`, `producao_openalex.py`, `producao_veiculo_openalex.py`, `producao_acesso_aberto.py` | `NÃO CONSTA NA BASE NORMATIVA` (enriquecimento legítimo, sem exigência normativa) |
| View `vw_cota_producao_intelectual` | criada na migration `acf3a4b5c6d7` e **não consumida** por router/service | ID **K-01**, Baixa |
**Veredito D6:** `CONFORME`.

### Dimensão 7 — Setor não acadêmico
`parceiros_nao_academicos` (`ck_parceiros_tipo`: EMPRESA, GOVERNO, TERCEIRO_SETOR, SOCIEDADE_CIVIL, POLO_INOVACAO, **POLO_DESENVOLVIMENTO**, INSTITUICAO_CULTURAL — cobre integralmente a definição 40 do Anexo I), `eixos_atuacao` (ARRAY com os **9 eixos** do Edital 2.2-III/`EixoAtuacaoD7Enum`), `producoes_impacto_sociedade`, `_d7_setor_privado`/`_d7_organismos`/`_d7_ongs`/`_snac_ativas`. **Veredito D7:** `CONFORME`.
**Ressalva (ID G-02, Baixa):** `listas.js` omite `POLO_DESENVOLVIMENTO` (6 de 7 valores) — tipo de parceiro exigido pelo Edital 12.1.8 **não selecionável** na interface.

## 4.4 Classificação das fontes de KPI e adequação ao acompanhamento longitudinal

| Tela / KPI | Classificação | Adequado a série histórica por ano/IES/tema? |
|---|---|---|
| `painel/index.html` + `painel-inicio.js` (situação da rede, checklist, cartões de atenção) | `CALCULADO_NO_BACKEND` + `CALCULADO_NO_FRONTEND` | **Não** — consome 4 APIs **sem** `queryString()` dos filtros globais (ID **S-14**) |
| `diagnostico` — `#kpi-idh`, `#dg-comp-badge`, `#dg-ppg-badge`, `#dg-prog-badge` | `CALCULADO_NO_BACKEND` (`/resumo-idhm`, `/conformidade`, `/progresso`) | Sim (por IES) |
| `diagnostico` — `#kpi-enviados`, `#kpi-baseline`, `#kpi-atual`, `#kpi-evolucao`, `#dg-radar-svg` | `CALCULADO_NO_FRONTEND` (`mediaDe`, `emparelhadas`, `fmtDelta`) | **Parcialmente** — o delta baseline×atual é calculado no navegador sobre `diagnostico` + `/baseline-items`; sem trilha de cálculo auditável nem recorte por ano |
| `beneficiarios` — 5 badges (`prontidao`, `cobertura`, `bolsas`, `diversidade`, `academico`) | `CALCULADO_NO_FRONTEND` (contagens em memória) | **Não** — sem recorte por ano; a cobertura equitativa do item 14.5 deveria vir de `vw_cobertura_beneficiarios_ies` (view existente e **não consumida**) — ID **K-02**, Média |
| `orcamento` — execução por rubrica/ano | `CALCULADO_NO_BACKEND` (`/api/orcamento/{r}/execucao` com `queryString`) | Sim |
| `orcamento` — visão plurianual, duplicidades, fluxos, por IES | `CALCULADO_NO_FRONTEND` | Parcialmente |
| `plano-acao` — `renderKPIs()`, `progressoTema()`, metas e faltas | `CALCULADO_NO_FRONTEND` | **Não** — percentuais de meta calculados no cliente, sem `queryString` (ID **S-14**); duplica a lógica de 80% do backend |
| `relatorios` — `#rp-kpi-*` (pedidos) | `CALCULADO_NO_FRONTEND` | Não |
| `relatorios` — `#rl-tabela` + cumprimento de metas | `CALCULADO_NO_BACKEND` (`/api/indicadores/{r}/cumprimento-metas/ano_2`, `vw_cumprimento_metas_ies`) | **Sim** — por marco e por IES |
| 7 telas `dimensoes/*` + `dimensao.js` | `CALCULADO_NO_BACKEND` + `CALCULADO_NO_FRONTEND` | Sim no backend (`dimensao.js` envia `queryString`); **não** nos 6 `*-dashboard.js` que não registram `aoMudar` |
| `index.html` + `hero-widget.js` (globo 3D, arcos, logos) | **`HARDCODED`** | n/a — elemento institucional, `NÃO CONSTA NA BASE NORMATIVA` (sem impacto) |
| `estrutura` + `configuracoes.js` | `CALCULADO_NO_BACKEND` + `CALCULADO_NO_FRONTEND` | Parcialmente (`aoMudar` sem `queryString`) |
| `plataforma` + `plataforma.js` | `CALCULADO_NO_BACKEND` | n/a (multi-rede) |

**`FONTE_INDETERMINADA`:** nenhum KPI ficou sem fonte identificável — a radiografia rastreou todos a endpoint, a cálculo em JS ou a conteúdo estático. Total: **0**.

## 4.5 Avaliação Intermediária (fim do 2º ano) e Final (5º ano) — registro por ano de referência

O modelo **suporta** o recorte: `dimensao_indicador.ano_referencia` + `marco_ano_avaliacao` + `fase_projeto`; `dimensao_baseline_item` com unicidade por `(rede, ies, dimensão, subdimensão, ano)`; `plano_acao` com `meta_1_ano/2_ano/3_ano/5_ano` e `valor_atingido_*`; `relatorios_prestacao_contas.ano_referencia`; views `vw_cumprimento_metas_marco` e `vw_cumprimento_metas_ies`.

**Veredito da Seção 4:** `PARCIAL`. A modelagem é adequada e, em vários pontos, exemplar; **a alimentação automática está interrompida** pelos defeitos DIM-01/DIM-02 e a desagregação por ano não é preenchida pelo coletor (DIM-03). Hoje a evolução longitudinal depende **integralmente de digitação manual**.

---

# SEÇÃO 5 — MONITORAMENTO DE METAS, RELATÓRIOS E MARCOS TEMPORAIS

## 5.1 Regra dos ≥ 80% (Edital 27.3-II/III; Manual AUXPE Seção 6-II/III)

| Exigência | Implementação | Classificação |
|---|---|---|
| Cálculo do cumprimento de metas | `indicadores_service.py:173-234` — percorre as metas, computa `pct`, conta `abaixo_80` por marco (`ano_2_intermediario`, `ano_5_final`, `geral`) e devolve `percentual_cumprimento`, `total_abaixo_80`, `total_com_meta` | `CONFORME` `CALCULADO_NO_BACKEND` |
| Alerta de descumprimento | `indicadores_service.py:765` (`regra_80_porcento`) e `:805` (`metas_80`); `PlanoAcaoResponse.calcular_alerta_80` (model_validator); `MarcoGovernancaBase.validar_percentual_metas_capes`; endpoint `/api/indicadores/{r}/cumprimento-metas/{marco}`; views `vw_cumprimento_metas_marco` e `vw_cumprimento_metas_ies` | `CONFORME` |
| **Por marco (2º e 5º ano)** | `ck_plano_acao_marco` e `ck_dimensao_indicador_marco` (DB) com `ano_1/ano_2_intermediario/ano_3/ano_5_final`; `marcos_governanca.percentual_cumprimento_metas` + `ck_marcos_percentual` (0–100) | `CONFORME` |
| **Por IES** | `vw_cumprimento_metas_ies` (consumida em `app/routers/relatorios.py`) | `CONFORME` |
| **Por tema** | `plano_acao.tema_nome` (NOT NULL) e `dimensao_indicador.tema_id` permitem o recorte; o endpoint `/cumprimento-metas/{marco}` agrega por marco e por IES | `PARCIAL` — ID **M-01**, severidade Média: **não há agregação por tema** exposta, embora o Edital 27.3 e o Anexo II 2.1.2 organizem as metas **por tema** |
| **Justificativa fundamentada de não execução** | `plano_acao.justificativa_nao_execucao` (Text) + `relatorios_prestacao_contas.justificativa_nao_execucao` + `RelatorioPrestacaoContasCreate.exigir_justificativa_abaixo_80` + **`EnvioRelatorioPayload.bloquear_envio_sem_80_ou_justificativa`** | `CONFORME` `[VALIDADO NO BACKEND E FRONTEND]` — **o envio do relatório é bloqueado abaixo de 80% sem justificativa**: implementação exemplar do Edital 27.3 |

## 5.2 Ciclo de relatórios e marcos — calendário completo

As datas-limite **são calculadas automaticamente** por `calcular_datas_marcos_capes()` (`app/services/governanca_service.py:613-640`) a partir da **data de assinatura do Termo de Outorga** (função `_obter_data_base_outorga_cg`: usa `MIN(data_assinatura)` dos termos `outorga_rede`/`outorga_comite_gestor`; na falta, a adesão da coordenadora; na falta, `painel_config.data_assinatura_termo_outorga`; por último, a data corrente), e **são recalculadas** quando a configuração muda (`recalcular_marcos_pendentes`, MET-11).

| Marco | Prazo normativo | Campo no sistema | Cálculo automático | Alerta automático |
|---|---|---|---|---|
| Ata da 1ª Reunião do Comitê Gestor | 60 dias da assinatura e envio do Termo (Edital 25.3; Manual AUXPE Seção 5) | `marcos_governanca.tipo_marco='ATA_INICIAL_60_DIAS'`; `reunioes.primeira_reuniao` + `data_envio_capes` | **Sim** — `data_outorga + 60 dias`; baixa automática por `sincronizar_ata_inicial()` quando a 1ª reunião é registrada | **Sim** — job `monitoramento_prazos` (janelas de 30/15/7 dias) |
| Relatório Anual 1º ano | fim do 1º ano (Edital 27.3-I) | `RELATORIO_ANO_1` | **Sim** — `periodo_inicio + 12 meses` | **Sim** |
| Avaliação Intermediária | fim do 2º ano (27.3-II) | `AVALIACAO_INTERMEDIARIA_ANO_2` | **Sim** — `+24 meses` | **Sim** |
| Relatório Anual 3º ano | fim do 3º ano (27.3-I) | `RELATORIO_ANO_3` | **Sim** — `+36 meses` | **Sim** |
| Avaliação Final | **90 dias após o fim da vigência** (27.3-III) | `AVALIACAO_FINAL_ANO_5` | **Sim** — `periodo_fim + 90 dias` | **Sim** |
| Formulário de indicadores de evolução | etapa de implementação (27.4) | `INDICADORES_EVOLUCAO` | **Sim** — `+12 meses` (**interpretação do sistema**; a norma diz "na etapa de implementação", sem prazo fixo) | **Sim** |
| **Prestação de Contas anual** | **60 dias após o fim de cada ano de vigência** (Portaria 8/2018 art. 70) | `ck_marcos_governanca_tipo` **admite** `PRESTACAO_CONTAS_ANUAL`; `relatorios_prestacao_contas.tipo_relatorio` também | **Não** — ausente de `TipoMarcoEnum` (6 valores), de `inicializar_marcos_padrao()` e de `calcular_datas_marcos_capes()` | Parcial (job cobre `PRESTACAO_CONTAS_FINANCEIRA` por tipo de relatório) |
| **Prestação de Contas final** | ao término da vigência (Portaria 8/2018 art. 73) | idem | **Não** | Parcial |
| Relatório final de projeto em 30 dias | `RELATORIO_FINAL_PROJETO_30_DIAS` no `ck_marcos_governanca_tipo` | — | **Não** | Não |
| Relatório parcial de projeto | `RELATORIO_PARCIAL_PROJETO` | — | **Não** | Não |
| Desistência em 30 dias (Edital 25.4) | `DESISTENCIA_30_DIAS` | — | **Não** | Não |

**ID M-03 — `PARCIAL`, severidade Alta.** Há **divergência de domínio em três camadas** para os tipos de marco: o **banco** admite **11** valores; o **enum Python** `TipoMarcoEnum` e o **`listas.js`** admitem **6**. Os 5 tipos exclusivos do banco — `PRESTACAO_CONTAS_ANUAL`, `PRESTACAO_CONTAS_FINAL`, `RELATORIO_FINAL_PROJETO_30_DIAS`, `RELATORIO_PARCIAL_PROJETO`, `DESISTENCIA_30_DIAS` — **não são criáveis pela API tipada nem selecionáveis na interface**, e não têm cálculo de prazo. Consequência normativa direta: **os marcos de prestação de contas (anual e final) do art. 70 da Portaria 8/2018 não são monitorados como marcos**, embora existam como tipo de relatório.

**ID M-04 — `PARCIAL`, severidade Média.** Mesma classe de divergência em relatórios: o banco admite 7 tipos (`ck_relatorios_tipo`), `TipoRelatorioPrestacaoEnum` (Python) admite 7, o formulário `relatorios` oferece 6 (sem `PRESTACAO_CONTAS_FINANCEIRA`) e o **`listas.js` oferece 5, omitindo justamente `PRESTACAO_CONTAS_ANUAL` e `PRESTACAO_CONTAS_FINAL`**. As duas fontes de domínio do frontend (`cadastro-campos.js` e `listas.js`) **divergem entre si**.

**Campos de controle por marco:** `data_limite_capes` (NOT NULL), `data_entrega_efetiva`, `status_entrega` (`PENDENTE/ENTREGUE/APROVADA_CAPES/REJEITADA`), `arquivo_comprobatorio_id` FK, `reuniao_id` FK, `percentual_cumprimento_metas`, `liberacao_recursos_suspensa` (Boolean NOT NULL — materializa a suspensão do Edital 25.3), `observacoes`. **`CONFORME`** — a amarração marco↔reunião existe e funciona.
**Ressalva (ID M-05, Média):** `marcos_governanca` não tem `ano`/`ano_referencia` (ver ID **S-13**) e `ck_marcos_governanca_status` **não existe no banco** (ID **CK-20**); além disso não há rota `GET /marcos/{id}`, o que quebra a edição na interface (radiografia 5.5.2 / Seção 7 item 1).

## 5.3 Acompanhamento financeiro e distribuição equitativa

| Exigência | Implementação | Classificação |
|---|---|---|
| **Distribuição equitativa ponderada pelo nº de PPGs** (Edital 12.1.11; Anexo II 3.2.1) | **view `vw_equidade_ppg_ies`**: `aprovado_por_ppg` e `executado_por_ppg` = orçamento ÷ `COUNT(ppg_rede)` por IES, com `papel` (coordenadora/associada); consumida por `indicadores_service.py:813` (`MET-13`) | `CONFORME` — **o cálculo ponderado existe e é usado** |
| Cobertura de beneficiários em **todas** as IES (Edital 14.5) | `obter_cobertura_item_14_5()` (`indicadores_service.py:838`) + `CoberturaDistribuicaoEquitativaResponse`; view `vw_cobertura_beneficiarios_ies` | `PARCIAL` — a função existe, mas a **view `vw_cobertura_beneficiarios_ies` não é consumida** por nenhum router/service (ID **K-02**) |
| Segregação por nível (CG × Tema × Projeto) | `orcamento.nivel` (`ck_orcamento_recurso_nivel_exclusivo` — ORM, **fora do banco**), `missoes_trabalho` com `validar_nivel_alocacao_exclusivo`, `bolsas_cotas.alocacao_instancia` | `PARCIAL` (ID **CK-17**) |
| Segregação por exercício (2026–2030) | `ck_orcamento_exercicio`, `ck_despesas_exercicio`, `ck_contrapartidas_exercicio`, `ck_faps_exercicio`, `ck_repasses_ano`, `ck_bolsas_mobilidade_ano`, `ck_missoes_trabalho_ano` | `CONFORME` |
| Segregação por rubrica | `ck_orcamento_rubrica` (5 valores) e `ck_despesas_rubrica` (3 valores) + `OrcamentoCreate.validar_rubrica_oficial` | `CONFORME` |
| Saldo `Aprovado × Empenhado × Executado × Devolvido` em tempo real | `orcamento` (4 colunas + `solicitado`), sincronização automática de `devolvido` via trigger/UPDATE da migration `39d5f4e5f6b7`, endpoint `/api/orcamento/{r}/execucao`, view `vw_analitico_execucao_financeira_ies` | `CONFORME` quanto ao dado; **a view `vw_analitico_execucao_financeira_ies` não é consumida** (ID **K-03**, Baixa) |
| Rastreabilidade de cada despesa ao AUXPE, à IES e ao tema | `despesas.repasse_id` FK (`ON DELETE RESTRICT`) → `repasses.numero_auxpe`; `despesas.orcamento_id` FK (`RESTRICT`); `instituicao_id` com FK composta → `diagnostico_ies`; `tema_id` com FK composta → `tema`; `plano_trabalho_id` FK → `plano_trabalho_anual` | `CONFORME` — **cadeia completa e com `RESTRICT`**, impedindo exclusão de repasse/orçamento com despesa vinculada |
| Plano de Trabalho Anual aprovado pela CAPES (Edital 26.1) | `plano_trabalho_anual` (`nivel`, `referencia_id`, `exercicio`, `aprovado_capes_em`, `arquivo_id`) | `CONFORME` |

**ID F-25 — `PARCIAL`, severidade Média:** `ppg_rede`, base do cálculo ponderado, é **populada uma única vez** (seed `INSERT INTO ppg_rede (rede_id, codigo_ppg, ies, nome_ppg, nota_capes) SELECT DISTINCT ON (rede_id, codigo_ppg) ... FROM tema_ppg` na migration `36a2d1b2c3e4`) e **nenhum serviço a mantém sincronizada** com `tema_ppg`. PPG vinculado após a migration: (a) não entra no denominador da equidade e (b) é **rejeitado** por `_validar_ppg_rede` (`app/services/mobilidade_service.py:512-520`) ao cadastrar bolsa, e pelas 13 FKs compostas que apontam para `ppg_rede`. Risco operacional alto na execução.

## 5.4 Prazos de bolsistas, interstício e devoluções

| Regra | Implementação | Classificação |
|---|---|---|
| Prazo de 60 dias para retorno ao Brasil | `data_retorno_previsto` **gerada no banco** (`data_fim + 60`), `situacao_retorno` (`no_prazo/vencido/regularizado`), validador `validar_retorno_60_dias` | `CONFORME` |
| Alerta automático de inadimplência | job diário **`prazos_bolsa`** (`pendencias_da_bolsa`, 266 linhas) + **`monitoramento_prazos`** com janelas de **30/15/7 dias** e ainda `-1` (vencido) para prazos de bolsa | `CONFORME` |
| Interstício controlado | `intersticio_inicio`/`intersticio_fim` calculados; `status='em_intersticio'`; alerta de interstício no job (`dias_interst`) | `PARCIAL` — ver IDs **F-14**, **F-15**, **F-16** |
| **Interstício entre bolsas da mesma modalidade** | o protocolo pergunta se "o interstício entre bolsas da mesma modalidade é controlado": **não há verificação** de que o interstício anterior foi cumprido antes de conceder nova bolsa ao mesmo beneficiário; a vedação de nova bolsa na mesma modalidade/nível (Portaria 1/2020 arts. 7º-8º) também não é verificada | `[SEM VALIDAÇÃO]` — IDs **F-20**/**F-26**, severidade Média |
| Prazos do Termo de Outorga que geram devolução | job `prazos_bolsa` ("Avisa prazos do termo de outorga que geram devolução") + `devolucoes` com GRU e comprovante | `CONFORME` |
| Prazo de resposta a parecer da CAPES | `relatorios_prestacao_contas.pendencias` (JSONB com `prazo_resposta_pendencia`) + alerta `dias_parecer` no job | `PARCIAL` (ID **J-03** — dado em JSONB livre) |
| Vigência do ACT das FAPs | alerta `dias_act` no job + `vigencia_act_fim` | `CONFORME` |
| Suspensão de liberação de recursos por falta da ata (Edital 25.3) | `marcos_governanca.liberacao_recursos_suspensa` | `CONFORME` (campo; acionamento manual) |

**Jobs ativos (10):** `dados_rede`, `cadastro_incompleto`, `cobrar_documento`, `contrato_vencer`, `prazos_bolsa`, `prestacao_pendente`, `beneficiario_ficha`, `resumo_cadastros`, `monitoramento_prazos`, `ciclo_coletores` — todos diários via APScheduler (`app/tasks/scheduler.py`). **`CONFORME`** quanto à cobertura de alertas da fase de execução.

---

# SEÇÃO 6 — AUDITORIA DAS VALIDAÇÕES E TRAVAS DO SISTEMA

Universo auditado: **284 validadores** em `app/schemas/`, **161 pares (tabela, constraint)**, **153 colunas de domínio controlado**, **381 endpoints**, **7 hooks** e **10 jobs**.

## 6.1 Validadores órfãos (`VALIDADOR_ÓRFÃO`) — 5 itens

| Validador | Local | Regra normativa que deveria proteger | Avaliação |
|---|---|---|---|
| `validar_composicao_rede` (função de módulo) | `app/schemas/diagnostico.py:72` | Edital 4.1 a 4.7 e 9.1/9.2: 4 a 6 IES, 3/4 regiões, obrigatoriedade de IES do N/NE/CO, PPG 5-6-7 na coordenadora, limite de associadas com PPG 6/7 | `[SEM VALIDAÇÃO]` efetiva. **Impacto normativo baixo na fase de execução** (composição homologada e imutável), porém **perde-se a verificação de integridade do registro histórico**: nada impede que a composição registrada da GAIA seja editada para um estado não conforme. Severidade Baixa |
| `ComposicaoRedePayload.validar_composicao_rede` | `app/schemas/diagnostico.py:243` | idem | idem — o schema **não é referenciado por nenhum router** |
| `validar_regras_duracao_capes` (função de módulo) | `app/schemas/pedidos.py:120` | Edital 13.3/13.4 — durações por modalidade **no fluxo de pedidos** | `[SEM VALIDAÇÃO]` efetiva. **Severidade Alta**: o fluxo de *pedidos* (`pedido-novo.js`, `bolsa-novo.js`, 2.928 + 837 linhas, e os 22 callables) é o caminho pelo qual a rede **solicita** bolsas e auxílios; as durações só são travadas depois, no cadastro de `bolsas_mobilidade` |
| `SolicitacaoBolsaPayload.validar_vigencia_capes` | `app/schemas/pedidos.py:290` | vigência da concessão dentro da vigência da rede | `[SEM VALIDAÇÃO]` efetiva — Severidade Alta (mesma razão) |
| `PedidoGenericoPayload.validar_regras_bolsa` | `app/schemas/pedidos.py:322` | regras de bolsa no pedido genérico | `[SEM VALIDAÇÃO]` efetiva — Severidade Alta |

**Observação:** `PedidoPayload` (o schema **efetivamente usado** pela rota relacional de pedidos) tem `_normalizar_pedido` e `_validar_regras_pedido` ativos; a lacuna está nos três schemas de pedido **específicos de bolsa**, que não foram ligados a rota alguma. Recomenda-se ligar `SolicitacaoBolsaPayload`/`PedidoGenericoPayload` às rotas de pedido de bolsa **ou** invocar `validar_regras_duracao_capes` dentro de `_validar_regras_pedido`.

**Função de serviço não utilizada com reflexo normativo:** `cooperacao_service.calcular_limite_global_rede` (`app/services/cooperacao_service.py:551`) — `FUNÇÃO_NÃO_UTILIZADA`. Dado o módulo, deveria calcular um limite global da rede (cota de registros do Anexo II 2.4.1 por rede). Como a cota de produção é validada em `producoes_service` por `validar_cotas_producao_anexo_ii`, trata-se de **código morto**: remover (ID **V-01**, Baixa). `membros_repo.redes_do_email` idem, sem reflexo normativo.

## 6.2 Schemas com `extra='allow'` e perda silenciosa (`RISCO_PERDA_SILENCIOSA`)

Apenas **2** schemas usam `extra='allow'`: `PedidoPayload` e `ChamadoPayload`, ambos com destino explícito em `dados_extras` (JSONB) e achatamento por `MODELOS_EXTRAS_ACHATADOS`. **Não há risco de perda silenciosa por `extra='allow'`**: `CONFORME`. Três schemas usam `extra='forbid'` (`CorrigirOrcamentoPayload`, `CorrigirRepassePayload`, `CorrigirDespesaPayload`) — postura correta para correção de lançamento financeiro.

O risco material está em schemas com o padrão `extra='ignore'` recebendo campos de formulário inexistentes. Avaliação do **risco normativo** de cada perda confirmada:

| Perda | Campos | Risco normativo | Severidade |
|---|---|---|---|
| `temas` × `TemaCreate` (ID **D-11**) | `coordenador_declaracao_cadin`, `coordenador_adimplente_capes`, `coordenador_data_titulacao`, `indicado_por_reuniao_id`, `numero_auxpe` | **Perda de declarações de elegibilidade do coordenador de tema** (Manual Sistema 7.1.1 e Anexo X por analogia) e do número do AUXPE do tema | **Alta** |
| `reunioes` × `ReuniaoPayload` (ID **C-01**) | `data_envio_pela_capes`, `ies` | Perda do registro de envio pela CAPES e da IES anfitriã da reunião — a ata é a **comprovação do marco de 60 dias** (Edital 25.3) | **Alta** |
| `editais_internos` × `EditalInternoPayload` pela rota relacional (ID **C-02**) | 9 campos: `vagas`, `link`, `data_resultado`, `prazo_recurso_dias`, `data_limite_recurso`, `qtd_recursos_interpostos`, `data_resposta_recursos`, `arquivo_decisao_recursos_id`, `meios_divulgacao` | Perda da comprovação dos **4 princípios do item 16.1** (transparência/ampla divulgação, mérito, inelegibilidade, direito a recurso e resposta) | **Alta** |
| `bolsas` (ID **S-02**) | `data_retorno_previsto`, `periodos`, `qtd_dependentes`, `situacao_retorno` | `data_retorno_previsto` e `situacao_retorno` são **derivados/calculados** (coluna gerada) — perda tolerável; `periodos` e `qtd_dependentes` afetam fracionamento (Edital 13.4-I) e adicionais | Média |
| `despesas` (ID **S-03**/**F-01**) | `favorecido_*`, `meio_pagamento_auxpe`, `arquivo_id` | Fluxo quebrado (422); sem comprovante nem favorecido não há prestação de contas | **Crítica** |
| `diagnostico` (ID **S-04**) | `ies` obrigatório ausente; `ppgs[].programas_institucionais` | 422 na criação; perda do controle de sombreamento (item 4.7.4) | **Alta** |
| `AcordoCooperacaoCreate.is_parceiro_nao_academico` (ID **C-04**) | campo aceito, **sem coluna no ORM** e não usado por `criar_acordo` | Perda da marcação de parceria com setor não acadêmico (Edital 12.1.8; Dimensão 7) | Média |
| `acolhimento_iah` / `curriculo_internacional:acolhimento` | `qtd_atendidos_internacional`, `atendidos` | Perda do recorte internacional do acolhimento (Dimensão 4) | Média |
| `documentos` / `plano_acao_pei` (`arquivo` vs `arquivo_id`) | upload | Perda do vínculo do arquivo comprobatório | Média |

## 6.3 Domínios sem proteção no banco

### 6.3.1 CheckConstraints declaradas no ORM e **ausentes do banco físico** — 28 itens

Como SQLAlchemy só materializa `CheckConstraint` em DDL (`create_all`), e o schema é gerido por Alembic, estas 28 regras **não existem no PostgreSQL** e só valem se houver validador Pydantic equivalente:

| ID | Tabela.constraint | Regra normativa | Proteção efetiva restante | Severidade |
|---|---|---|---|---|
| **CK-01** | `acoes_comunicacao.ck_acoes_comunicacao_idioma` | Edital 12.1.16 (português + língua estrangeira) | `normalizar_idioma` (schema) | Baixa |
| **CK-02** | `acoes_comunicacao.ck_acoes_comunicacao_tipo_midia` | Edital 12.1.16 (diferentes mídias) | `normalizar_tipo_midia` | Baixa |
| **CK-03** | `acordos_cooperacao.ck_acordos_cooperacao_tipo` | Anexo II 2.3.2-b | `normalizar_tipo_parceria` | Baixa |
| **CK-04** | `bolsas_mobilidade.ck_bolsas_mobilidade_tipo_fluxo` | Edital 13.3 × 13.4 (IN/OUT) | `normalizar_fluxo_bolsa` + `ck_bolsas_modalidade_fluxo` (**no banco**, cobre indiretamente) | Média |
| **CK-05** | `bolsas_mobilidade.ck_bolsas_origem_registro` | rastreabilidade manual × sistema de pedidos | `origem_registro` no schema | Baixa |
| **CK-06** | `comites.ck_comites_tipo` | Edital 10 / Anexo I def. 3 e 4 (**só** GESTOR e ADMINISTRATIVO) | `ComiteBase.normalizar_tipo` | Média |
| **CK-07** | `cotutelas_dupla_titulacao.ck_cotutelas_qtd_beneficiados` | Anexo II 2.3.2-d (nº de beneficiados ≥ 0) | — | Baixa |
| **CK-08** | `cotutelas_dupla_titulacao.ck_cotutelas_tipo` | Anexo II 2.3.2-d (COTUTELA/DUPLA_TITULACAO) | `normalizar_tipo_titulacao` | Baixa |
| **CK-09** | `devolucoes.ck_devolucoes_valor_positivo` | Portaria 8/2018 art. 65-66 (devolução ao erário) | nenhum validador Pydantic correspondente | **Alta** |
| **CK-10** | `diagnostico_mobilidade.ck_diagnostico_mobilidade_qtd_bolsas` | Anexo II 2.3.2-c | — | Baixa |
| **CK-11** | `diagnostico_mobilidade.ck_diagnostico_mobilidade_tipo_fluxo` | Anexo II 2.3.2-c (IN/OUT) | `normalizar_fluxo` | Baixa |
| **CK-12** | `dimensao_baseline_item.ck_dim_baseline_item_ano` | série histórica do baseline | — | Média |
| **CK-13** | `dimensao_baseline_item.ck_dim_baseline_item_dimensao` | Anexo III (1–7) | — | Média |
| **CK-14** | `disciplinas_ioc.ck_disciplinas_ioc_matriculados` | Manual Sistema 6.2.7 (nº de discentes) | — | Média |
| **CK-15** | `disciplinas_ioc.ck_disciplinas_ioc_semestre` | média de 4 períodos letivos (FAQ III 26) | — | **Alta** — semestre inválido corrompe a média |
| **CK-16** | `eventos_iah.ck_eventos_iah_publico_estimado` | Dimensão 4 | `validar_publico_evento` (schema) | Baixa |
| **CK-17** | `eventos_iah.ck_eventos_iah_publico_internacional` | Dimensão 4 (público internacional ≤ total) | `validar_publico_evento` | Média |
| **CK-18** | `eventos_iah.ck_eventos_iah_tipo_evento` | Anexo III D4 | `normalizar_tipo_evento` | Baixa |
| **CK-19** | `iniciativas_ioc.ck_iniciativas_ioc_participantes_positivos` | Dimensão 3 | — | Baixa |
| **CK-20** | `marcos_governanca.ck_marcos_governanca_status` | Edital 27.3 (controle de entrega dos marcos) | `normalizar_status` | **Alta** |
| **CK-21** | `missoes_trabalho.ck_missoes_origem_registro` | rastreabilidade | — | Baixa |
| **CK-22** | `missoes_trabalho.ck_missoes_trabalho_duracao_dias` | **Edital 13.2 (7 a 20 dias)** | `validar_duracao_missao` (schema) | **Alta** |
| **CK-23** | `missoes_trabalho.ck_missoes_trabalho_nivel_exclusivo` | **Edital 13.6** (alocação exclusiva CG/Tema/Projeto) | `validar_nivel_alocacao_exclusivo` | **Alta** |
| **CK-24** | `presencas_estrangeiros.ck_presencas_estrangeiros_categoria` | Anexo II 2.3.2-g | `normalizar_categoria` | Média |
| **CK-25** | `producoes_intelectuais.ck_producoes_intelectuais_categoria` | Anexo II 2.4 | `normalizar_categoria` | Média |
| **CK-26** | `producoes_intelectuais.ck_producoes_intelectuais_fase` | separação diagnóstico × execução | `normalizar_fase` + `ck_producoes_credito_capes_execucao` (no banco) | Média |
| **CK-27** | `projetos_cooperacao_academica.ck_projetos_cooperacao_fomento` | Anexo II 2.3.2-e (fomento nacional/internacional) | `normalizar_fomento` | Baixa |
| **CK-28** | `relatorios_prestacao_contas.ck_relatorios_status` | Edital 27.3 / Portaria 8/2018 art. 70 | `StatusRelatorioEnum` no schema | **Alta** |

**11 constraints classificadas `ORM_ONLY` pela radiografia existem, sim, no banco** (falsos positivos do extrator, confirmados em `app/db/migrations/versions/`): `ck_acordos_cooperacao_regiao`, `ck_bolsa_anexos_vinculo`, `ck_bolsa_periodos_datas`, `ck_compartilhamento_ies_distintas`, `ck_diagnostico_mobilidade_continente`, `ck_membros_rede_email_minusculo`, `ck_orcamento_recurso_nivel_exclusivo`, `ck_producoes_criterio_d6`, `ck_projetos_cooperacao_data`, `ck_rede_param_porte_200`, `ck_rede_param_reducao_30`.
*(Correção parcial: `ck_orcamento_recurso_nivel_exclusivo` aparece nas migrations — mantém-se a ressalva do ID CK-17/5.3 apenas quanto à sua validação `NOT VALID`.)*

### 6.3.2 Colunas `[SEM_PROTEÇÃO]` — 29, avaliadas por risco normativo

| Coluna | Risco normativo de contorno via API | Severidade |
|---|---|---|
| `orcamento.tipo_recurso_auxpe` | **classifica o recurso AUXPE** (missões × ações institucionais × manutenção) sem domínio travado — afeta a prestação de contas | **Alta** |
| `beneficiarios.situacao_prestacao_contas` | status de adimplência do bolsista (Edital 28.3; Portaria 289/2018 art. 22) sem domínio | **Alta** |
| `devolucoes.motivo` | motivo da devolução ao erário (Portaria 8/2018 art. 65 I-IV) é texto livre, sem taxonomia | **Alta** |
| `bolsas_mobilidade.motivo_suspensao` | suspensão/licença parental (Portaria 248/2011) sem domínio | Média |
| `bolsas_mobilidade.bolsa_origem_id` | encadeamento de renovações (teto de 36 meses) sem FK nem domínio | **Alta** |
| `beneficiarios.situacao_migratoria` | visto/situação migratória (Anexo XII) | Média |
| `beneficiarios.data_titulacao_doutorado` (String(10)) | **tipo textual** para data normativa (Anexo I def. 31/33: Júnior ≤ 10 anos, Sênior > 10 anos de titulação) | **Alta** |
| `projeto.data_titulacao_doutorado`, `tema.coordenador_data_titulacao` | idem (Anexo X II) — aqui são `Date`, apenas sem domínio | Baixa |
| `projeto.evento_impeditivo_tipo` | tipologia do evento impeditivo (Anexo X, Cl. Oitava) | Média |
| `bolsa_anexos.tipo_documento` | tipifica o comprovante da bolsa (Portaria 289/2018 arts. 67, 96) sem domínio | **Alta** |
| `documentos.vinculo_id` | referência polimórfica sem FK | Média |
| `beneficiarios.origem`, `membros_rede.ies_origem` | rastreabilidade/IES de origem | Média |
| `membros_rede.motivo_saida`, `membros_comite.motivo_saida` | substituição de membros (Edital 11.2) | Baixa |
| `acordos_cooperacao.nivel_abrangencia` | `NivelAbrangenciaEnum` existe no schema; coluna sem check | Baixa |
| `acordos_cooperacao.origem` | procedência do registro (coletor DOU × manual) | Baixa |
| `bancas_internacionais.tipo_participacao`, `visibilidade_internacional.tipo_registro`/`papel_participacao` | Dimensão 2 — validadores de schema existem | Baixa |
| `parceiros_nao_academicos.instrumento_formalizacao` | Dimensão 7 | Baixa |
| `dimensao_indicador.situacao_atual_qualitativa` | indicador qualitativo do Plano de Ação (Manual Sistema 8) | Média |
| `comunicacao_ppgs.situacao_pagina` | contrapartida (b) do item 12.1.12 | Média |
| `acoes_comunicacao.canal`, `link_status` | Baixa | Baixa |
| `pedidos.beneficiario_vinculo` | Baixa | Baixa |
| `auditoria_mutacao.motivo` | trilha de auditoria | Baixa |
| `diagnostico_ies.cotutela_dupla_titulacao` | JSONB legado (ver Seção 3.4) | Baixa |

### 6.3.3 Colunas protegidas **apenas no frontend** — 28, destaques de risco

| Coluna | Regra | Severidade |
|---|---|---|
| `tema.coordenador_regime_vinculo` | Manual Sistema 7.1.1 (vínculo permanente) — contrastar com `ck_projeto_regime_vinculo`, que existe | **Alta** (ID **D-10**) |
| `despesas.natureza_despesa` | separa custeio × capital (Edital 13.5-I) — o validador cobre `'capital'`, mas a coluna aceita qualquer texto | **Alta** |
| `repasses.situacao` | 12 estados de execução do AUXPE sem check no banco | **Alta** |
| `diagnostico_ies.instrumento_repasse` | Edital 13.1.1 | Média |
| `beneficiarios.regime_vinculo`, `vinculo` | Anexo I def. 10/41 | Média |
| `beneficiarios.genero`, `raca_cor` | Edital 12.1.13 (inclusão/diversidade) — dado sensível LGPD sem domínio | Média |
| `missoes_trabalho.tipo_missao` | Edital 13.1.2 I/II | Média |
| `diagnostico_mobilidade.modalidade`, `tema_ppg.modalidade` | Anexo II 2.3.2-c | Média |
| `bolsas_mobilidade.pais_origem`, `presencas_estrangeiros.pais_origem`/`tipo_vinculo` | Dimensões 4 e 5 | Baixa |
| `orcamento.papel`, `orcamento_envelope_linhas.rubrica`, `pedidos.rubrica` | rubricas financeiras | Média |
| `catalogo_valor_beneficio.modalidade` | catálogo normativo | Baixa |
| `documentos.etapa`, `reuniao_participantes.papel`, `plano_acao_pei.papel`, `compartilhamento_infraestrutura.tipo_infraestrutura`, `producoes_impacto_sociedade.tipo_producao`, `eventos_iah.tipo_evento`, `chamados.situacao`, `solicitacoes_comite_gestor.papel`, `comparativo_producao_bases.papel`, `diagnostico_ies.papel` | diversos | Baixa |

## 6.4 Isolamento multi-tenant

| Item | Situação | Classificação |
|---|---|---|
| Rotas com `{rede}`/`{rede_id}` no path | protegidas por `Depends(exigir_membro_da_rede)` ou `verificar_pertencimento_rede(db, user, rede)` | `CONFORME` |
| Escritas em `/api/membros/*` sem `rede_id` no path | `obter_usuario_logado` no router + `exigir_pode_gerir_rede(db, user, dados.rede)` no service | `CONFORME` |
| `POST /api/membros/solicitar-comite-gestor` | público **por desenho** (indicação externa ao CG), limitado por `rede` no corpo | `CONFORME` (risco residual: cadastro não solicitado — mitigado por `solicitacoes_comite_gestor.status` e descarte) |
| `colecoes_relacionais.py` | `COLECOES_SO_PLATAFORMA={'chamados'}` exige `usuario_eh_plataforma`; as outras 15 coleções passam por `exigir_membro_da_rede` + matriz de papéis `_exigir_pertencimento` | `CONFORME` |
| `POST /api/functions/{nome}` (22 callables) | `CallableSpec` com `requer_auth`, `requer_plataforma`, `requer_rede`, `papeis_permitidos` | `CONFORME` |
| Middleware de auditoria de acesso a dados pessoais | `AuditoriaAcessoDadosMiddleware` intercepta GET `< 400` em 9 padrões de URL sensíveis e grava `auditoria_acesso_dados` | `CONFORME` — atende Edital 30.3 e Anexo VIII 2.1-d/e (LGPD) |
| **`RISCO_TENANT` — `GET /api/redes/{rede_id}`** (`app/routers/redes.py:40`) | usa `Depends(obter_usuario_opcional)` (**acesso anônimo**) e retorna `{id, nome, ativa, **config}` direto da tabela `redes` | **Severidade Crítica** — ID **T-01** |
| `VAZAMENTO_TENANT` | **0 itens** na radiografia | `CONFORME` |

**ID T-01 — `[SEM VALIDAÇÃO]`, severidade Crítica.** O endpoint devolve o dicionário `config` da rede a usuário **não autenticado**. Como `config` é um campo livre da tabela `redes` (tabela física **sem modelo ORM**, portanto sem schema de resposta tipado), não é possível garantir estaticamente que ele não contenha dados de execução — orçamento aprovado, nomes de dirigentes, e-mails de membros, dados de bolsistas. Na fase de execução isso configura risco de exposição de **dados financeiros e pessoais (LGPD, Lei 13.709/2018, art. 30.3 do Edital)** entre redes distintas e para o público. Correção mínima: exigir autenticação **ou** restringir a resposta a uma allowlist (`{id, nome, ativa}`), com schema Pydantic de saída.

## 6.5 Outras travas verificadas (positivas, por completude)

- **Hook órfão (ID V-02, Baixa):** `on_producao_write` registrado em `hooks_init.py:33` e **nunca disparado** (`producao_cientifica` não está em `MODELOS_RELACIONAIS` e `producoes_service.py` não chama `dispatch`). Avaliar qual efeito normativo se esperava (provável notificação de cota do Anexo II) e ligar ou remover.
- **410 Gone deliberado:** `POST/PUT/DELETE /api/{rede}/despesas` retornam 410 orientando o uso de `POST /api/orcamento/{rede}/registrar-despesa` — desenho correto para forçar o fluxo validado. `CONFORME`.
- **Auditoria de mutação:** listener único `before_flush` (`app/db/session.py:55-205`) grava `criado_por`/`atualizado_por` e snapshots em `auditoria_mutacao` — atende "livre acesso aos documentos de execução" (Anexo VIII 2.1-c). `CONFORME`.
- **Uploads:** `POST /api/upload` valida pertencimento à rede, grava com UUIDv4 e registra metadados em `arquivos`; download por `GET /api/files/{id}` com `validar_acesso_arquivo`. `CONFORME`. Ressalva: 4 rotas legadas `deprecated=True` ainda ativas (ID **V-03**, Baixa).

---

# SEÇÃO 7 — MATRIZ DE LACUNAS, INCONSISTÊNCIAS E ROTEIRO DE AJUSTE

Severidades: `Crítica` (bloqueia conformidade legal, expõe multi-tenant ou LGPD) · `Alta` (viola regra normativa sem trava, risco de glosa na prestação de contas) · `Média` (lacuna parcial ou risco de 422/500) · `Baixa` (UX ou redundância).

## 7.1 Críticas

| ID | Sev. | Arquivo normativo (fonte + item) | Diagnóstico no sistema | Ajuste no banco / migration | Ajuste no schema / router / hook | Ajuste no formulário / dashboard |
|---|---|---|---|---|---|---|
| **T-01** | Crítica | Edital 30.3 (LGPD, Lei 13.709/2018); Anexo VIII 2.1-d/e | `GET /api/redes/{rede_id}` (`app/routers/redes.py:40`) usa `obter_usuario_opcional` e retorna `**config` da tabela `redes` a usuário anônimo | mapear `redes` em ORM (hoje tabela física sem modelo) e tipar `config` | trocar por `Depends(obter_usuario_logado)` + `verificar_pertencimento_rede`; criar `RedePublicaResponse` com allowlist `{id, nome, ativa}` | nenhum (consumido por `plataforma.js`; ajustar chamada se exigir token) |
| **F-01** | Crítica | Manual AUXPE 3.2.4 (19 incisos) + "Atenção" (nepotismo); Edital 13.5 | `_VEDACOES_AUXPE_19 = {VED_01..VED_19}` (`app/schemas/orcamento.py:432`) × catálogo e formulário em `MAN_I..MAN_XIX`+3 ⇒ 422 sempre que o checklist é enviado; trava das vedações inoperante | nenhum (catálogo já correto; `VED_%` já `ativo=false`) | substituir o `frozenset` por consulta a `catalogo_vedacao WHERE ativo` (ou constante `_VEDACOES_MANUAL_22`); manter `faltantes` sobre os códigos ativos | nenhum (formulário já correto) |
| **F-13** | Crítica | Anexos VI e VII do Edital; Portaria 1/2020 (Anexos I–V); Portaria 315/2024 | `_aplicar_regras_anexos_vi_vii_bolsa` soma os 5 benefícios **uma vez** e ignora `duracao_meses`, adicional localidade mensal e 4 adicionais de dependente; `catalogo_valor_beneficio`/`catalogo_pais_moeda`/`catalogo_cidade_alto_custo` **nunca são lidos** (0 referências em `services`/`routers`/`schemas`) | completar o seed: `auxilio_instalacao` **exterior** por modalidade (Anexo III Tab. 1) e `adicional_dependente_{deslocamento,instalacao,seguro}` em todas as moedas | reescrever para `total = (mensalidade + seguro_saude + adicional_localidade) × meses + deslocamento + instalacao + adicionais de dependente`, conforme a progressão verificada nos Anexos VI e VII, **buscando os valores em `catalogo_valor_beneficio`** por `(modalidade, benefício, moeda, região, condição familiar, vigência)`; derivar `moeda` de `catalogo_pais_moeda` e `is_cidade_alto_custo` de `catalogo_cidade_alto_custo` | exibir os valores sugeridos pelo catálogo (read-only) com alerta de divergência quando o usuário alterar |
| **DIM-01** | Crítica | Edital 27.4 e Anexo III (monitoramento das 7 Dimensões) | coletor grava `tipo="auto"` (`dimensoes_calcular.py:1140`); banco exige `tipo IN ('quantitativo','qualitativo','binario')` ⇒ CheckViolation em toda gravação de indicador calculado | opção A: ampliar `ck_dimensao_indicador_tipo` para incluir `'auto'`; **opção B (recomendada)**: manter o domínio normativo | gravar `tipo='quantitativo'`/`'binario'` conforme `item['unidade']` e registrar a procedência em `fonte_auto`/`origem` (coluna a criar), não em `tipo`; mapear o campo no `AdaptadorORM` | nenhum |
| **DIM-02** | Crítica | Anexo II 2.3 (baseline por IES); Edital 27.4 | `AdaptadorORM("dimensoes_baseline", DimensaoBaseline, …)` aponta para tabela **removida** (`DROP TABLE dimensao_baseline`, migration `34e0b9a0b1c2`); `gravar_baseline()` falha | nenhum (a tabela correta `dimensao_baseline_item` existe) | remover o modelo legado `DimensaoBaseline` (`app/models/indicadores.py:138`) e os 4 schemas `DimensaoBaseline*`; reapontar o adaptador para `DimensaoBaselineItem` com `(rede, ies, dimensao, subdimensao_codigo, ano_referencia)` | aposentar o formulário `dimensoes_baseline` (4 campos) e passar a usar os campos de `dimensao_baseline_item` |
| **S-03/F-01 (contrato)** | Crítica | Edital 28 (prestação de contas); Manual AUXPE 3 e 4 | formulário `despesas` envia `favorecido_nome`/`favorecido_documento`/`favorecido_tipo_documento`/`meio_pagamento_auxpe`/`arquivo_id`; `RegistrarDespesaPayload` exige `favorecido` (objeto), `forma_pagamento` e `rede` ⇒ 422 | nenhum | aceitar os dois formatos (`model_validator(mode='before')` que monte `FavorecidoPayload` a partir dos campos planos e derive `forma_pagamento` de `meio_pagamento_auxpe`) | alinhar `pedido-novo.js`/`cadastro-campos.js` ao contrato tipado; incluir `SAQUE_VISA_PLUS_EXTERIOR` no select |

## 7.2 Altas

| ID | Sev. | Arquivo normativo | Diagnóstico | Ajuste no banco / migration | Ajuste no schema / router / hook | Ajuste no formulário / dashboard |
|---|---|---|---|---|---|---|
| **D-10** | Alta | Manual Sistema 7.1.1; Anexo X Cl. 3ª III | `tema.coordenador_regime_vinculo` `[VALIDADO APENAS NO FRONTEND]`; `projeto` tem `ck_projeto_regime_vinculo`, `tema` não | `ALTER TABLE tema ADD CONSTRAINT ck_tema_coordenador_regime CHECK (coordenador_regime_vinculo IS NULL OR coordenador_regime_vinculo = 'efetivo_permanente') NOT VALID` | reforçar `TemaBase.validar_vinculo_coordenador_tema` | restringir o select a `efetivo_permanente` |
| **D-11** | Alta | Manual Sistema 7.1.1; Edital 13.6-III | 5 campos normativos do form `temas` descartados por `extra='ignore'` | nenhum | incluir `coordenador_declaracao_cadin`, `coordenador_adimplente_capes`, `coordenador_data_titulacao`, `indicado_por_reuniao_id`, `numero_auxpe` em `TemaCreate`/`TemaUpdate` | nenhum |
| **D-12** | Alta | FAQ III P10; FAQ2 P10; Anexo I def. 10 | aposentado pode, no sistema, receber bolsa ou coordenar projeto | constraint inviável em SQL puro (envolve duas tabelas); usar validador de aplicação (preferir validador, por envolver 2 tabelas) | validador em `BolsaMobilidadeCreate` e `ProjetoCreate`: rejeitar quando `beneficiarios.aposentado = TRUE` (permitindo apenas missão) | alerta no formulário de bolsa/projeto |
| **D-05** | Alta | Anexo X Cl. 4ª XXVI | nada impede o mesmo coordenador em 2 projetos | `CREATE UNIQUE INDEX uq_projeto_coordenador_rede ON projeto (rede_id, coordenador_cpf_hash) WHERE status <> 'concluido'` | validador em `ProjetoCreate` | mensagem na UI |
| **F-03** | Alta | Edital 12.1.19, 26.1; Manual AUXPE 2 e 4 | 10 campos de execução do repasse inalcançáveis pela interface | nenhum | expor em `RepassePayload`/`RegistrarRepassePayload` | adicionar ao form `repasses`: `data_repasse`, `valor_bruto`, `valor_liquido`, `numero_ordem_bancaria`, `prazo_prestacao_contas`, `vigencia_inicio/fim`, `habilitacao_exterior_ate`, cronograma por exercício |
| **F-06** | Alta | Portaria 8/2018 art. 16 §1º | `missoes_trabalho.afastamento_arquivo_id` existe e **não** há campo no form nem exigência | `ALTER TABLE missoes_trabalho ADD CONSTRAINT ck_missoes_afastamento CHECK (fonte_recurso <> 'capes' OR afastamento_arquivo_id IS NOT NULL) NOT VALID` | exigir no `MissaoTrabalhoCreate` quando `fonte_recurso='capes'` | incluir upload "Portaria/ato de afastamento com ônus CAPES" |
| **F-07** | Alta | Manual AUXPE Seção 4-b/d | limites **mensais** do cartão (R$ 40.000 saques / R$ 120.000 boletos) apenas detectados pela view `vw_uso_cartao_dia_mes`, que **nenhum endpoint consome** | criar índice de apoio por `(rede_id, repasse_id, mes_referencia)` se necessário | novo endpoint `GET /api/orcamento/{rede}/uso-cartao` lendo a view; validador de alerta (não bloqueante) em `registrar_despesa` | painel de execução financeira com os flags `excede_limite_saques_mes` / `excede_limite_boletos_mes` e contagem de 5 saques/dia |
| **F-10** | Alta | Portaria 1/2020 Anexo III Tab. 1 | `auxilio_instalacao` do **exterior** por modalidade ausente do seed | migration de seed complementar do `auxilio_instalacao` exterior nas 10 moedas: Cátedra 5.000; PV Sênior 2.300; PV Júnior e Pós-Doutorado 2.100; Doutorado Pleno, Doutorado Sanduíche, Mestrado Pleno, Mestrado Sanduíche, Capacitação, Aperfeiçoamento Linguístico, Assistente de Ensino ou Pesquisa, Desenvolvimento Tecnológico e Graduação 1.300. **Conferência cruzada com o Anexo VI**: a parcela única das modalidades confirma esses valores (PV Sênior 8.900 − 2 × 2.670 = 3.560 = instalação 2.300 + deslocamento 1.260; PV Júnior 8.300 − 2 × 2.470 = 3.360 = 2.100 + 1.260; Doutorado Sanduíche 9.240 − 4 × 1.670 = 2.560 = 1.300 + 1.260) | — | — |
| **F-21** | Alta | Edital 13.4-I | fracionamento de PVB não limita a **1** auxílio deslocamento/instalação nem restringe mensalidade aos períodos de permanência | `ALTER TABLE bolsas_mobilidade ADD CONSTRAINT ck_bolsas_pvb_um_deslocamento CHECK (qtd_periodos_fracionamento = 1 OR (valor_auxilio_deslocamento IS NULL OR valor_auxilio_instalacao IS NULL) OR TRUE)` → preferir validador | em `_aplicar_regras_anexos_vi_vii_bolsa`: somar mensalidade apenas sobre `SUM(bolsa_periodos.fim - inicio)` e cobrar deslocamento/instalação uma única vez | exibir os períodos e o total recalculado |
| **F-23** | Alta | Edital 13.4-II/III | `duracao_acumulada_meses` é digitado; sem recálculo pela cadeia `bolsa_origem_id`; sem alerta preventivo | FK em `bolsa_origem_id` (ver FK-03) | serviço `recalcular_duracao_acumulada(bolsa_id)` percorrendo `bolsa_origem_id`; `model_validator` usando o valor recalculado; alerta "renovação excederia 36 meses" | aviso no formulário de renovação |
| **M-03** | Alta | Edital 25.3, 25.4, 27.3; Portaria 8/2018 arts. 70 e 73 | banco admite 11 tipos de marco; enum Python e `listas.js` admitem 6; `PRESTACAO_CONTAS_ANUAL/FINAL` e os 3 marcos de projeto não são criáveis nem têm data calculada | nenhum (banco já correto) | ampliar `TipoMarcoEnum` para os 11 valores; incluir em `calcular_datas_marcos_capes`: `PRESTACAO_CONTAS_ANUAL` = fim de cada ano de vigência **+ 60 dias** (art. 70) para os 5 exercícios, `PRESTACAO_CONTAS_FINAL` = `periodo_fim + 60 dias` (art. 73), `RELATORIO_FINAL_PROJETO_30_DIAS` = `projeto.vigencia_fim + 30`, `DESISTENCIA_30_DIAS` = `termos.data_envio_pela_capes + 30`; ampliar `inicializar_marcos_padrao` | atualizar `listas.js` (`TipoMarcoEnum`) e o select do form `marcos_governanca` |
| **M-04** | Alta | Edital 27.3; Portaria 8/2018 art. 70 | `listas.js` omite `PRESTACAO_CONTAS_ANUAL` e `PRESTACAO_CONTAS_FINAL`; form omite `PRESTACAO_CONTAS_FINANCEIRA`; duas fontes de domínio divergentes no frontend | nenhum | nenhum (enum Python correto) | unificar: `listas.js` como **única** fonte dos 7 tipos e `cadastro-campos.js` referenciando `ENUM TipoRelatorioPrestacaoEnum` |
| **C-01** | Alta | Edital 25.3 | `reunioes`: `data_envio_pela_capes` e `ies` descartados por `ReuniaoPayload` | nenhum | adicionar os 2 campos a `ReuniaoPayload` | nenhum |
| **C-02** | Alta | Edital 16.1-I a IV; 16.2 | 9 campos de `editais_internos` descartados na rota relacional | nenhum | ou adicionar os 9 a `EditalInternoPayload`, ou **remover a coleção da rota relacional** e forçar `/api/mobilidade/{rede}/editais-internos` | apontar o form para o endpoint tipado |
| **C-03** | Alta | Anexo III D5 (categorias) | opção `gestor_comite` no form × `ck_missoes_categoria_membro` ⇒ 500 CheckViolation | nenhum | nenhum | trocar `gestor_comite` por `gestor` em `cadastro-campos.js:4185` |
| **S-04** | Alta | Edital 12.1.2; 4.7.4 | form `diagnostico` sem `ies` (obrigatório no schema) ⇒ 422; e `GET /api/diagnostico/{rede}/{id}` inexistente ⇒ 404 na edição | nenhum | nenhum | incluir `ies` no form; corrigir `cadastro-page.js:7707` para `/api/diagnostico/{rede}/ies/{ies}` |
| **S-05** | Alta | Edital 14.2 e 14.3 (porte = PPGs nota ≥ 3) | form `governanca_ies` só expõe notas 5/6/7; `ppgs_nota_3` e `ppgs_nota_4` existem no banco e não são preenchíveis ⇒ **porte agregado subestimado** | nenhum | nenhum | incluir `ppgs_nota_3` e `ppgs_nota_4` no form e no cálculo de `ppgs_total_porte` |
| **S-06** | Alta | Anexo II 2.3 | form `dimensoes_baseline` escreve em modelo cuja tabela foi removida (ver DIM-02) | nenhum | ver DIM-02 | substituir pelo cadastro de `dimensao_baseline_item` |
| **S-14** | Alta | Edital 27.3 (monitoramento por IES/tema/ano) | 7 rotas GET descartam `tema_id`/`ano`; 13 de 18 controladores JS não enviam `queryString()`; `painel-inicio.js:166-169` escuta `aoMudar` e recarrega 4 APIs sem filtros | nenhum | aplicar `tema_id`/`ano` no SQL de `diagnostico.py:101`, `governanca.py:51`, `membros.py:159`, `planejamento.py:48/269/355/558` | anexar `CGT_FILTROS_GLOBAIS.queryString()` em `painel-inicio.js`, `plano-acao.js`, `relatorios.js`, `configuracoes.js`, `beneficiarios.js` e nos 6 `*-dashboard.js` |
| **O-01…O-05** | Alta (O-03/04/05) / Baixa (O-01/02) | Edital 13.3/13.4 (durações); Edital 4.x (composição) | 5 `VALIDADOR_ÓRFÃO`: `validar_composicao_rede` ×2, `validar_regras_duracao_capes`, `SolicitacaoBolsaPayload.validar_vigencia_capes`, `PedidoGenericoPayload.validar_regras_bolsa` | nenhum | ligar `SolicitacaoBolsaPayload`/`PedidoGenericoPayload` às rotas de pedido de bolsa (`functions.py` e `colecoes_relacionais`), ou invocar `validar_regras_duracao_capes` dentro de `PedidoPayload._validar_regras_pedido`; expor `ComposicaoRedePayload` em endpoint de validação de integridade | botão "validar composição da rede" na tela de estrutura |
| **CK-09, CK-15, CK-20, CK-22, CK-23, CK-28** | Alta | Portaria 8/2018 arts. 65-66; FAQ III 26; Edital 13.2, 13.6, 27.3 | 6 CheckConstraints normativamente relevantes **declaradas no ORM e ausentes do banco** | criar as 6 por migration (`NOT VALID`): `ck_devolucoes_valor_positivo (valor > 0)`, `ck_disciplinas_ioc_semestre (semestre IN (1,2))`, `ck_marcos_governanca_status (status_entrega IN ('PENDENTE','ENTREGUE','APROVADA_CAPES','REJEITADA'))`, `ck_missoes_trabalho_duracao_dias (duracao_dias BETWEEN 7 AND 20)`, `ck_missoes_trabalho_nivel_exclusivo`, `ck_relatorios_status (status IN ('PENDENTE','EM_PREENCHIMENTO','CONCLUIDO','ENVIADO','APROVADO'))` | nenhum (validadores já existem para 4 delas) | nenhum |
| **P-01…P-08** | Alta | Edital 13.1/13.5/28; Portaria 289/2018 art. 22; Anexo I def. 31/33 | campos financeiros/normativos sem proteção no banco: `orcamento.tipo_recurso_auxpe`, `repasses.situacao`, `despesas.natureza_despesa`, `beneficiarios.situacao_prestacao_contas`, `devolucoes.motivo`, `bolsas_mobilidade.bolsa_origem_id`, `bolsa_anexos.tipo_documento`, `beneficiarios.data_titulacao_doutorado` (String(10) para data) | criar CheckConstraints de domínio para os 7 primeiros; `ALTER COLUMN beneficiarios.data_titulacao_doutorado TYPE DATE USING to_date(data_titulacao_doutorado, 'YYYY-MM-DD')` | criar os enums correspondentes em `app/schemas/` e usar `Literal`/`StrEnum` | popular os selects a partir dos novos enums em `listas.js` |
| **J-01** | Alta | Edital 12.1.19 e 26.1 | cronograma de desembolso em JSONB livre (`repasses.cronograma_desembolso`, `parcelas`) | **mapear em ORM a tabela física `repasse_parcelas`, já existente** (migration `32c8f7e8f9a0`) e migrar os dados do JSONB | modelo `RepasseParcela` + schemas + rotas | tela de cronograma por exercício |
| **J-02** | Alta | Edital 27.3; Manual AUXPE Seção 6 | `relatorios_prestacao_contas.conteudo` (JSONB NOT NULL) guarda todo o corpo dos 7 tipos de relatório | opcional: `CHECK (jsonb_typeof(conteudo) = 'object')` | união discriminada por `tipo_relatorio` usando os 8 schemas de conteúdo já existentes | validação de completude por tipo na tela de relatórios |
| **F-25** | Alta | Edital 12.1.11; Anexo II 3.2.1 | `ppg_rede` (base da equidade ponderada e de 13 FKs compostas) é semeada uma única vez e não é sincronizada com `tema_ppg` | trigger `AFTER INSERT OR UPDATE ON tema_ppg` que faz `INSERT INTO ppg_rede ... ON CONFLICT (rede_id, codigo_ppg) DO UPDATE` | alternativamente, sincronizar no hook `on_ppg_write` (já ativo) | nenhum |

## 7.3 Médias

| ID | Sev. | Arquivo normativo | Diagnóstico | Ajuste no banco | Ajuste no schema/router | Ajuste no form/dashboard |
|---|---|---|---|---|---|---|
| **D-02** | Média | Edital 13.1.1 | form `termos` sem `parte_tipo IN ('comite','rede')` | — | — | incluir as 2 opções |
| **D-04** | Média | Anexo X Cl. 8ª §3º/§4º | prazo de 15 dias para comunicar falecimento/incapacidade sem cálculo nem alerta | — | derivar `prazo_comunicacao = evento_impeditivo_data + 15` e alertar no job | badge de pendência |
| **D-06** | Média | Portaria 8/2018 art. 9º-II | afastamento do coordenador > 180 dias não controlado | — | acumulador de `duracao_dias` por coordenador/vigência em `missoes_trabalho` | alerta |
| **D-07** | Média | Portaria 8/2018 art. 9º-III | mais de uma missão por ano para o mesmo membro | `CREATE UNIQUE INDEX uq_missao_membro_ano ON missoes_trabalho (rede_id, membro_comite_id, ano) WHERE membro_comite_id IS NOT NULL` | validador com exceção para o coordenador | mensagem |
| **D-08** | Média | Portaria 8/2018 art. 9º-IV; Portaria 1/2020 art. 6º | acumulação de bolsas apenas declaratória | — | validador cruzado por `beneficiario_id` + vigências sobrepostas | alerta |
| **D-14** | Média | Portaria 23/2017 arts. 1º-3º | tetos de 24/48 meses por nível não controlados | — | validador por nível de formação | alerta |
| **F-04** | Média | FAQ III item 24; Anexo X XVII | lançar despesa de um exercício contra dotação de outro não é impedido | `ck_despesas_exercicio_orcamento` (via trigger/`CHECK` com função) ou FK composta `(orcamento_id, exercicio)` | validador cruzando `despesas.exercicio` com `orcamento.exercicio` e exigindo `justificativa_exercicio` + autorização | alerta |
| **F-09** | Média | Manual AUXPE Seção 4 | conversão por PTAX/BCB em vez do dólar turismo do BB | — | registrar a fonte da taxa em `despesas` (nova coluna `fonte_taxa`) e documentar a divergência | exibir a fonte |
| **F-11** | Média | Portaria 1/2020 Anexos II–IV | adicionais de dependente parcialmente semeados | completar o seed | usar o catálogo (ver F-13) | — |
| **F-12** | Média | Anexo VII nota 2 (+ Portaria 33/2023, **ausente**) | mensalidades Brasil com valores de 2020 (14.000/8.000/4.100/2.200) × valores implícitos do Anexo VII (≈14.400/8.400/5.600/3.500) | após obter a Portaria 33/2023, nova migration de seed com `vigencia_inicio` correta | usar o catálogo com vigência | — |
| **F-15** | Média | Portaria 289/2018 arts. 100-101 | prazo de 60 meses para integralizar o interstício sem controle | coluna `intersticio_prazo_limite` gerada (`intersticio_inicio + 60 meses`) | alerta no job `prazos_bolsa`; registro de devolução proporcional | badge |
| **F-17** | Média | Portaria 289/2018 arts. 21-22, 96-97 | prazos de prestação de contas de chegada (30 d) e retorno (60 d) não calculados | coluna gerada `prazo_pc_chegada = data_inicio + 30` / `prazo_pc_retorno = data_fim + 60` | criar `documentos` automaticamente com `prazo` ao implementar a bolsa | checklist de documentos por etapa |
| **F-20/F-26** | Média | Portaria 1/2020 arts. 7º-8º; Portaria 289/2018 art. 98 | nova bolsa na mesma modalidade/nível e interstício não cumprido não são verificados | — | validador cruzado por `beneficiario_id` + `modalidade` + `intersticio_fim` | alerta |
| **J-03, J-07, J-08, J-09** | Média | Edital 12.1.17; 13.1.1 | JSONB que duplica estrutura relacional (`tema.coordenadores`/`ppgs`, `plano_acao.indicadores*`, `diagnostico_ies.instrumento_repasse`, `relatorios.pendencias`) | migrar dados e remover colunas | ajustar leitura para as tabelas relacionais | — |
| **K-01, K-02, K-03** | Média | Edital 14.5; Anexo II 2.4.1 | 4 views normativas **não consumidas**: `vw_cota_producao_intelectual`, `vw_cobertura_beneficiarios_ies`, `vw_analitico_execucao_financeira_ies`, `vw_uso_cartao_dia_mes` | — | criar endpoints de leitura | cards de cota de produção, cobertura por IES, execução por IES e uso do cartão |
| **M-01** | Média | Edital 27.3; Anexo II 2.1.2 | cumprimento de metas não agregado **por tema** | — | parâmetro `tema_id` em `/cumprimento-metas/{marco}` | recorte por tema no painel |
| **M-05, S-13** | Média | Edital 27.3 | `marcos_governanca` sem `ano`/`ano_referencia`; sem rota `GET /marcos/{id}` | `ADD COLUMN ano_referencia INTEGER` + check 2026–2031 | criar a rota de item | corrigir edição |
| **S-01, S-07, S-08** | Média | Edital 12.1.14/15/17; Manual AUXPE 2 | campos existentes no banco e ausentes dos formulários (`beneficiarios` de gestor, `orcamento.devolvido`/`tipo_recurso_auxpe`, 7 campos textuais de `plano_governanca`) | — | — | completar os 3 formulários |
| **CK-04, CK-06, CK-12, CK-13, CK-14, CK-17, CK-24, CK-25, CK-26** | Média | diversos (ver 6.3.1) | 9 CheckConstraints de domínio ausentes do banco | criar por migration (`NOT VALID`) | — | — |
| **V-02** | Média | Anexo II 2.4.1 | hook `on_producao_write` registrado e nunca disparado | — | ligar o `dispatch` em `producoes_service` **ou** remover o registro | — |
| **D-13, G-01, G-02** | Baixa/Média | Alteração 4 (Anexo I 27); Edital 10.1; 12.1.8 | `listas.js` divergente do backend (`PapelComiteEnum` 6×7, `TipoEntidadeNaoAcademicaEnum` 6×7); nível do pós-graduando não registrado | — | — | sincronizar `listas.js` com os enums Python (fonte única) |

## 7.4 Baixas

| ID | Sev. | Diagnóstico | Ajuste |
|---|---|---|---|
| **D-01** | Baixa | nota de mérito e parecer consubstanciado (Edital 21.4.2/21.4.3) não registráveis | `painel_config.nota_merito NUMERIC(5,2)` + `parecer_merito_arquivo_id` |
| **D-03** | Baixa | prazo de desistência de 30 dias (Edital 25.4) sem marco | ver M-03 |
| **D-09** | Baixa | equipe mínima de 2 doutores (Portaria 8/2018 art. 8º) | entidade `projeto_equipe` (opcional) |
| **D-15** | Baixa | prorrogação de 4 meses por parto (Portaria 248/2011) | `prorrogacao_parental_meses` + check `<= 4` |
| **F-05** | Baixa | valor de referência de BRL 10.000/ano por projeto (Anexo V, C) | parâmetro em `rede_parametros_orcamentarios` + alerta informativo |
| **F-08** | Baixa | contestação de 90 dias, extratos e recomposição de saldo do cartão | campos informativos em `repasses` |
| **F-14** | Baixa | interstício calculado com mês de 30 dias | usar `adicionar_meses()` (já existe em `governanca_service`) |
| **F-16** | Baixa | suspensão de interstício sem as regras de 60/30 dias (art. 111) | validador |
| **F-18** | Baixa | chegada até o último dia do mês (art. 66) e perda de benefícios se viajar > 30 dias antes | validador |
| **F-19** | Baixa | dedicação integral / permanência no país (Anexo XI XI-XII) | campo declaratório |
| **F-22** | Baixa | conversão dias → 0,5/1 mensalidade para PVB (Anexo VII nota 3) | cálculo automático |
| **F-24** | Baixa | recursos de outras fontes no relatório anual (Edital 6.8) | incluir em `RelatorioAnualMonitoramentoConteudo` |
| **J-04, J-05, J-06** | Baixa | JSONB a tipar/remover (`orcamento.missao_parametros`, `painel_config.tecnico_capes`, 4 `historico`) | ver Seção 3.4 |
| **S-09, S-10, S-11, S-12** | Baixa | campos de anuência do PEI; `ano_referencia` do SWOT; campos de proposta a ocultar; duplicidade `ies`×`instituicao_id` | ver Seção 3 |
| **N-01** | Baixa | mensagem de erro atribui a janela de 7–20 dias à Portaria 132/2016 | corrigir a citação para "Edital 13.2 e Manual AUXPE 3.1" |
| **V-01, V-03** | Baixa | `calcular_limite_global_rede` e `redes_do_email` sem chamadores; 4 rotas de upload legadas | remover |
| **CK-01, CK-02, CK-03, CK-05, CK-07, CK-08, CK-10, CK-11, CK-16, CK-18, CK-19, CK-21, CK-27** | Baixa | 13 CheckConstraints de domínio ausentes do banco, com validador Pydantic equivalente | criar por migration quando houver janela |

## 7.5 `INTEGRIDADE_REFERENCIAL_AUSENTE` — correção quantitativa e proposta de FK

A radiografia aponta **147 colunas** sem `ForeignKey`. Reverificação contra as migrations mostra que **79 dessas colunas já possuem FK composta `NOT VALID` no banco físico**, criadas por `36a2d1b2c3e4_onda6_66_integridade_referencial_eixos.py` (24 colunas `instituicao_id`/`ies_*` → `diagnostico_ies(rede_id, ies)`; 38 `tema_id` → `tema(rede_id, nome)`; 12 `ppg_id` + `projeto.ppg_vinculado` → `ppg_rede(rede_id, codigo_ppg)`; 5 `projeto_id`; `painel_config.rede_id`; `diagnostico_ies.rede_id`). A radiografia só inspecionou declarações `ForeignKey(<tabela>.<coluna>)` no ORM, invisíveis para FKs criadas em SQL. **Lacuna real: 68 colunas**, assim classificadas:

| Grupo | Colunas | Proposta | Sev. |
|---|---|---|---|
| **FK-01 — coluna `ies`/`ies_*` sem FK** (25) | `acolhimento_iah.ies`, `beneficiarios.ies`, `bolsas_cotas.ies`, `comunicacao_ppgs.ies`, `contrapartidas.ies`, `despesas.ies`, `devolucoes.ies`, `dimensao_baseline_item.ies`, `dimensao_indicador.ies`, `documentos.ies`, `editais_internos.ies_emissora`, `faps.ies_beneficiaria`, `governanca_ies.ies`, `marcos_governanca.ies`, `orcamento.ies`, `plano_acao.ies`, `plano_acao_pei.ies`, `propriedade_intelectual.ies`, `relatorios_prestacao_contas.ies`, `repasses.ies`, `reunioes.ies`, `reuniao_participantes.instituicao_id`, `solicitacoes_comite_gestor.ies`, `tema_ppg.ies`, `termos.ies` | FK composta `(rede_id, <col>) → diagnostico_ies(rede_id, ies) ON UPDATE CASCADE NOT VALID`, no mesmo padrão de `_FK03_IES_COLS` | **Alta** — desagregação por IES é exigência do Edital 14.5/27.3 |
| **FK-02 — `rede_id` sem FK** (13) | `auditoria_mutacao`, `auditoria_acesso_dados`, `chamados` (`rede_id` e `rede`), `fila_receita_ppg`, `fila_receitas_dominio`, `membros_comite`, `membros_rede`, `notificacoes`, `orcamento_envelopes`, `pedidos`, `plano_trabalho_anual`, `solicitacoes_comite_gestor` | FK `rede_id → painel_config(rede_id)`; manter **sem** FK apenas em `auditoria_*` (a trilha deve sobreviver à exclusão da rede) e em `chamados`/`fila_*` (escopo `__global__`) | Média (multi-tenant) |
| **FK-03 — referências a projeto/beneficiário/pedido** (8) | `membros_rede.projeto_id`, `pedidos.projeto_id`, `repasses.projeto_id`, `termos.projeto_id`, `despesas.beneficiario_id`, `pedidos.beneficiario_id`, `despesas.pedido_id`, `bolsas_mobilidade.bolsa_origem_id` | FK para `projeto(id)`, `beneficiarios(id)`, `pedidos(id)` e autorreferência em `bolsas_mobilidade` | Média (`bolsa_origem_id` é **Alta** — sustenta o teto de 36 meses) |
| **FK-04 — identificadores externos e referências polimórficas** (22) | `ror_id` (3 tabelas), `openalex_id` (2), `lattes_id`, `orcid_id`, `google_id`, `fonte_externa_id`, `registro_id` (2), `vinculo_id`, `parte_id`, `referencia_id`, `item_id`, `membros_rede.ies_origem`, `membros_rede.tema_id`, `pedidos.tema_id`, `pedidos.item_id`, `dimensao_baseline.ies` (tabela removida) | **Manter sem FK** — são identificadores de bases externas (ROR, OpenAlex, Lattes, ORCID, Google) ou referências polimórficas legítimas. Recomenda-se apenas **CHECK de formato** (já existe para `orcid_id` e `lattes_id`) e documentação | Baixa |

## 7.6 Itens de inclusão obrigatória — conferência

| Exigência do protocolo | Situação nesta matriz |
|---|---|
| Todos os `RISCO_TENANT` / `VAZAMENTO_TENANT` como Crítica | **T-01** (1 item; 0 vazamentos) ✔ |
| Todos os campos financeiros sem `CheckConstraint` (`[FRONTEND]`/`[SEM_PROTEÇÃO]`) | **P-01…P-08** (Altas) + grupos Médios/Baixos nas Seções 6.3.2 e 6.3.3 ✔ |
| Todos os marcos sem cálculo automático de data-limite | **M-03** (5 tipos: prestação de contas anual e final, relatório final/parcial de projeto, desistência) ✔ |
| Todos os `VALIDADOR_ÓRFÃO` com avaliação de risco | **O-01…O-05** ✔ |
| Todos os `SCHEMA_JSONB_INDOCUMENTADO` com proposta | 14 itens na Seção 3.4 + **J-01…J-09** ✔ |
| Todos os KPIs com `FONTE_INDETERMINADA` | **0 itens** — todos os KPIs foram rastreados a endpoint, cálculo JS ou conteúdo estático (Seção 4.4) ✔ |
| Todos os campos com `INTEGRIDADE_REFERENCIAL_AUSENTE` com proposta de FK | **FK-01…FK-04**, com correção de 147 → 68 ✔ |

---

# SEÇÃO 8 — RESUMO QUANTITATIVO DA AUDITORIA

## 8.1 Classificações atribuídas (Seções 1 a 6)

| Categoria | Total | Crítica | Alta | Média | Baixa |
|---|---:|---:|---:|---:|---:|
| Itens `CONFORME` | 210 | — | — | — | — |
| Itens `PARCIAL` | 68 | 4 | 24 | 27 | 13 |
| Itens `AUSENTE NO SISTEMA` | 23 | — | 6 | 9 | 8 |
| Itens `NÃO CONSTA NA BASE NORMATIVA` | 6 | — | — | 1 | 5 |
| Itens `[SEM VALIDAÇÃO]` | 33 | 3 | 11 | 13 | 6 |
| Itens `[VALIDADO APENAS NO FRONTEND]` | 3 (+28 colunas em 6.3.3) | — | 3 | 12 | 16 |
| Itens `[VALIDADO APENAS NO BACKEND]` | 9 | — | 4 | 4 | 1 |
| Itens `[VALIDADO NO BACKEND E FRONTEND]` | 20 | — | — | — | — |
| Riscos `RISCO_TENANT` / `VAZAMENTO_TENANT` | 1 / 0 | 1 | — | — | — |
| `VALIDADOR_ÓRFÃO` | 5 | — | 3 | — | 2 |
| `SCHEMA_JSONB_INDOCUMENTADO` | 14 (+9 JSONB com uso a estruturar) | — | 2 | 6 | 15 |
| `FONTE_INDETERMINADA` (KPIs) | **0** | — | — | — | — |
| `INTEGRIDADE_REFERENCIAL_AUSENTE` | **68** (147 declarados − 79 cobertos por FK composta) | — | 26 | 20 | 22 |
| `DOCUMENTO_AUSENTE_NA_PASTA` | 13 | — | — | — | — |
| `CONTEUDO_VAZIO_NA_EXTRACAO` | 2 | — | — | — | — |

## 8.2 Matriz de ajustes (Seção 7)

| Severidade | Itens na matriz |
|---|---:|
| Crítica | 6 |
| Alta | 25 |
| Média | 21 |
| Baixa | 17 |
| **Total de IDs de ajuste** | **69 linhas / 108 identificadores** |

## 8.3 Cobertura do universo auditado

| Universo | Quantidade | Auditado |
|---|---:|---|
| Arquivos `.md` da base normativa | 40 | 40 (100%) — 2 sem conteúdo extraível |
| Modelos ORM / colunas | 88 / 1527 | 100% (inventário cruzado) |
| CheckConstraints `(tabela, constraint)` | 161 | 100% + reverificação das 39 `ORM_ONLY` |
| Colunas de domínio controlado | 153 | 100% (124 protegidas, 29 `[SEM_PROTEÇÃO]`) |
| Colunas JSONB | 43 | 100% |
| Enums Python × `listas.js` | 34 × 32 | 100% (3 divergências de domínio) |
| Schemas Pydantic / validadores | 290 / 284 | 100% (105 schemas com validador; 5 órfãos) |
| Endpoints FastAPI | 381 | 100% (7 com query param descartado; 1 `RISCO_TENANT`) |
| Callables legados | 22 | 100% |
| Jobs / hooks / coletores | 10 / 7 / 13 | 100% (1 hook órfão) |
| Formulários `CGT_CAMPOS` / campos | 38 / 633 | 100% |
| Blocos de dimensões / enums frontend | 25 / 32 | 100% |
| Páginas HTML / KPIs e cards | 21 / 13 grupos | 100% |
| Migrations Alembic | 87 (`c0ffee0001ab` → `k2f3a4b5c6d7`) | 100% |

## 8.4 Veredito consolidado por seção do protocolo

| Seção | Veredito | Observação |
|---|---|---|
| 1 — Conformidade documental e de registro | `CONFORME` com ressalvas | Resultado Final, 7 tipos de termo, dupla assinatura e os 9 requisitos do Anexo X estão integralmente modelados; lacunas em travas de acumulação/vedações pessoais (D-05 a D-08, D-12) |
| 2 — Regras financeiras e prestação de contas | **`PARCIAL` — maior concentração de risco** | Catálogo de 26 subrubricas e limites do cartão exemplares; **3 defeitos Críticos** (F-01, F-13 e contrato de despesas) comprometem o registro de despesa e o cálculo de bolsas |
| 3 — Suficiência e necessidade dos campos | `PARCIAL` | 20 de 38 formulários `CONFORME`; 18 `PARCIAL`, sobretudo por campos existentes no banco e ausentes da interface |
| 4 — 7 Dimensões e baseline | `PARCIAL` | Modelagem adequada e, em D3/D6, exemplar; **o cálculo automático está interrompido** (DIM-01, DIM-02, DIM-03) |
| 5 — Metas, relatórios e marcos | `CONFORME` com ressalvas | Datas-limite **calculadas automaticamente** a partir do Termo de Outorga, com recálculo e alertas em 30/15/7 dias; faltam os marcos de prestação de contas (M-03) |
| 6 — Validações e travas | `PARCIAL` | 20 regras com trava dupla (banco + frontend); 28 CheckConstraints do ORM ausentes do banco; 1 `RISCO_TENANT` Crítico |

---

# SEÇÃO 9 — PLANO DE EXECUÇÃO PRIORIZADO

Premissas: **zero quebra de compatibilidade** com dados já cadastrados — toda nova constraint entra como `NOT VALID` (padrão já adotado em `36a2d1b2c3e4`, `2e4bf3a4b5c6` e `3a06f5e6a7c8`, que depois valida em janela separada); nenhuma coluna é removida antes da migração dos dados; nenhum domínio é estreitado sem antes normalizar os valores existentes. **Head atual: `v3q4r5s6t7u8`.** Ondas 1 e 2 executadas: a cadeia vai de `l3f4a5b6c7d8` (Onda 1) a `v3q4r5s6t7u8` (Onda 2.11), e todas as 529 constraints `CHECK`/`FK` do schema `public` estão validadas. O head antes da Onda 1 era `k2f3a4b5c6d7`. **Pendências registradas:** o item 2.10 aguarda a Onda 3.4 reapontar o `AdaptadorORM` (`adaptadores.py:673`) — remover `DimensaoBaseline` antes disso quebra a importação dos coletores; e três subitens dependem de norma ausente da pasta (ver Onda 6.1): a taxonomia do art. 65 I-IV para `devolucoes.motivo`, a lista da Portaria 289/2018 arts. 67/96 para `bolsa_anexos.tipo_documento`, e a Portaria 1/2020 Anexos II-IV para as 9 moedas restantes do `auxilio_instalacao` e os três `adicional_dependente_*` (**F-11**).

## Onda 1 — Segurança, multi-tenant e LGPD (bloqueante)

| # | Item | Ação |
|---:|---|---|
| 1.1 | **T-01** (`RISCO_TENANT`, Crítica) | `GET /api/redes/{rede_id}`: exigir `obter_usuario_logado` + `verificar_pertencimento_rede`; criar `RedePublicaResponse` com allowlist `{id, nome, ativa}`; mapear `redes` em ORM para tipar `config`. Ajustar `plataforma.js` se necessário |
| 1.2 | **FK-02** (parcial, multi-tenant) | `rede_id → painel_config(rede_id)` `NOT VALID` em `membros_rede`, `membros_comite`, `notificacoes`, `pedidos`, `orcamento_envelopes`, `plano_trabalho_anual`, `solicitacoes_comite_gestor`. **Não** aplicar em `auditoria_mutacao`/`auditoria_acesso_dados` (a trilha deve sobreviver ao expurgo) nem em `chamados`/`fila_*` (escopo `__global__`) |
| 1.3 | LGPD — dados sensíveis sem domínio | CheckConstraints de domínio em `beneficiarios.genero`, `raca_cor`, `situacao_migratoria`, `situacao_prestacao_contas` (parte de **P-04**); conferir que o `AuditoriaAcessoDadosMiddleware` cobre as rotas de `beneficiarios`, `bolsas` e `termos` |
| 1.4 | Verificação | `pytest` de tenant: usuário da rede A não lê nenhuma rota `{rede}` da rede B; requisição anônima a `/api/redes/{id}` retorna 401 |

**Nenhuma onda posterior deve iniciar antes de 1.1 concluído.** As ondas 2 e 3, porém, contêm itens Críticos de conformidade financeira (F-01, F-13, DIM-01/02) que devem correr em paralelo desde o primeiro dia, por serem de código de aplicação e não tocarem no isolamento.

## Onda 2 — Banco e migrations

Sugestão de cadeia linear (`down_revision` encadeado a partir do head):

| # | Revision sugerida | `down_revision` | Conteúdo | IDs |
|---:|---|---|---|---|
| 2.1 | `l3g4h5i6j7k8_fk_ies_composta` | `l3f4a5b6c7d8` | 25 FKs compostas `(rede_id, ies*) → diagnostico_ies(rede_id, ies) ON UPDATE CASCADE NOT VALID` | **FK-01** |
| 2.2 | `m4h5i6j7k8l9_fk_tenant_e_projeto` | `l3g4h5i6j7k8` | FKs de `projeto_id` (4 tabelas), `beneficiario_id` (2), `pedido_id`, autorreferência `bolsas_mobilidade.bolsa_origem_id` — as FKs de `rede_id` (Onda 1.2) já entraram em `l3f4a5b6c7d8` | **FK-02** (restante), **FK-03** |
| 2.3 | `n5i6j7k8l9m0_checks_orm_faltantes_altas` | `m4h5i6j7k8l9` | 6 CheckConstraints Altas: `ck_devolucoes_valor_positivo`, `ck_disciplinas_ioc_semestre`, `ck_marcos_governanca_status`, `ck_missoes_trabalho_duracao_dias` (7–20), `ck_missoes_trabalho_nivel_exclusivo`, `ck_relatorios_status` — todas `NOT VALID` | **CK-09, CK-15, CK-20, CK-22, CK-23, CK-28** |
| 2.4 | `o6j7k8l9m0n1_checks_orm_faltantes_restantes` | `n5i6j7k8l9m0` | as outras 22 CheckConstraints `ORM_ONLY` ausentes do banco | **CK-01…CK-28** (restantes) |
| 2.5 | `p7k8l9m0n1o2_dominios_financeiros` | `o6j7k8l9m0n1` | domínios de `orcamento.tipo_recurso_auxpe`, `repasses.situacao` (12 estados), `despesas.natureza_despesa`, `devolucoes.motivo` (taxonomia do art. 65 I-IV), `bolsa_anexos.tipo_documento`, `beneficiarios.situacao_prestacao_contas`; `ALTER COLUMN beneficiarios.data_titulacao_doutorado TYPE DATE` | **P-01…P-08** |
| 2.6 | `q8l9m0n1o2p3_colunas_execucao` | `p7k8l9m0n1o2` | `marcos_governanca.ano_referencia` (+check 2026–2031); `tema.ck_tema_coordenador_regime`; `missoes_trabalho.ck_missoes_afastamento`; `bolsas_mobilidade.intersticio_prazo_limite` (gerada, +60 meses); `bolsas_mobilidade.prazo_pc_chegada`/`prazo_pc_retorno` (geradas); `painel_config.nota_merito` + `parecer_merito_arquivo_id`; `despesas.fonte_taxa` | **M-05/S-13, D-10, F-06, F-15, F-17, D-01, F-09** |
| 2.7 | `r9m0n1o2p3q4_seed_catalogo_beneficios` | `q8l9m0n1o2p3` | completar `catalogo_valor_beneficio`: `auxilio_instalacao` **exterior** por modalidade (10 moedas) e `adicional_dependente_{deslocamento,instalacao,seguro}`; preparar linhas de vigência para a Portaria 33/2023 (inativas até a norma ser obtida) | **F-10, F-11, F-12** |
| 2.8 | `s0n1o2p3q4r5_estruturar_jsonb` | `r9m0n1o2p3q4` | mapear `repasse_parcelas` (tabela física já existente) e migrar `repasses.cronograma_desembolso`/`parcelas`; criar `ies_outra_rede`; migrar e **remover** os 11 JSONB legados de `diagnostico_ies`, `pedidos.prestacao` e `painel_config.tecnico_capes` | **J-01, J-05, Seção 3.4** |
| 2.9 | `t1o2p3q4r5s6_sincronizar_ppg_rede` | `s0n1o2p3q4r5` | trigger `AFTER INSERT OR UPDATE ON tema_ppg` → `INSERT INTO ppg_rede ... ON CONFLICT (rede_id, codigo_ppg) DO UPDATE`; backfill imediato | **F-25** |
| 2.10 | sem migration (só código) | — | **somente após** a Onda 3 reapontar o adaptador: remover o modelo ORM `DimensaoBaseline` e as referências ao nome `dimensoes_baseline`. A tabela física já foi removida em `34e0b9a0b1c2`, então não há DDL — é alteração de Python. **Não executado:** `adaptadores.py:673-674` e `dimensoes_calcular.py:1184` ainda dependem do modelo | **DIM-02, S-06** |
| 2.11 | `v3q4r5s6t7u8_onda2_211_validate_constraints` | `t1o2p3q4r5s6` | `VALIDATE CONSTRAINT` de todas as constraints `NOT VALID`, após relatório de linhas violadoras (padrão de `3a06f5e6a7c8`). Relatório: `scripts/relatorio_constraints_nao_validadas.py` — apontou 89 constraints `NOT VALID` e **nenhuma linha violadora** | — |

## Onda 3 — Schemas e validações de backend

| # | Item | Ação | IDs |
|---:|---|---|---|
| 3.1 | **Checklist de vedações (Crítico)** | substituir `_VEDACOES_AUXPE_19` por consulta a `catalogo_vedacao WHERE ativo = TRUE` (ou constante `_VEDACOES_MANUAL_22`); testar o fluxo completo de `registrar-despesa` | **F-01** |
| 3.2 | **Contrato de despesa (Crítico)** | `model_validator(mode='before')` em `RegistrarDespesaPayload` aceitando os campos planos do formulário e derivando `favorecido`/`forma_pagamento`/`rede` | **S-03** |
| 3.3 | **Cálculo de bolsa (Crítico)** | reescrever `_aplicar_regras_anexos_vi_vii_bolsa` multiplicando mensalidade, seguro-saúde e adicional localidade pela duração, somando deslocamento e instalação uma única vez, e acrescentando os adicionais de dependente, **lendo `catalogo_valor_beneficio`**; derivar moeda de `catalogo_pais_moeda` e `is_cidade_alto_custo` de `catalogo_cidade_alto_custo`; alertar divergência quando o usuário alterar valores | **F-13, F-10, F-11** |
| 3.4 | **Indicadores das Dimensões (Crítico)** | corrigir `gravar_indicador` (`tipo` normativo + procedência em `fonte_auto`), mapear `ano_referencia` e `fase_projeto` no `AdaptadorORM`, e reapontar `dimensoes_baseline` → `DimensaoBaselineItem` | **DIM-01, DIM-02, DIM-03** |
| 3.5 | Validadores órfãos | ligar `SolicitacaoBolsaPayload`/`PedidoGenericoPayload` às rotas de pedido de bolsa ou invocar `validar_regras_duracao_capes` em `PedidoPayload._validar_regras_pedido`; expor `ComposicaoRedePayload` em endpoint de integridade | **O-01…O-05** |
| 3.6 | Travas pessoais e de acumulação | validadores cruzados: aposentado sem bolsa/coordenação; 1 projeto por coordenador; ≤ 180 dias de afastamento; 1 missão/ano por membro; 1 bolsa por membro; tetos de 24/48 meses; interstício cumprido antes de nova bolsa; nova bolsa na mesma modalidade | **D-05…D-08, D-12, D-14, F-20, F-26** |
| 3.7 | Marcos | ampliar `TipoMarcoEnum` para 11 valores; incluir prestação de contas anual (fim de cada ano + 60 dias), final (`periodo_fim + 60`), relatório final de projeto (`vigencia_fim + 30`) e desistência (`data_envio_pela_capes + 30`) em `calcular_datas_marcos_capes` e `inicializar_marcos_padrao` | **M-03, D-03** |
| 3.8 | Campos descartados | incluir os campos faltantes em `TemaCreate/Update`, `ReuniaoPayload`, `EditalInternoPayload` (ou remover a coleção da rota relacional), `BolsaMobilidade*`, `AcordoCooperacao` (criar coluna `is_parceiro_nao_academico` ou remover do schema) | **D-11, C-01, C-02, C-04, S-02** |
| 3.9 | Filtros no SQL | aplicar `tema_id`/`ano` nos 7 handlers que os descartam | **S-14** |
| 3.10 | Exercício e remanejamento | validador cruzando `despesas.exercicio` × `orcamento.exercicio`, exigindo `justificativa_exercicio` + autorização prévia | **F-04** |
| 3.11 | Renovação de bolsa | serviço `recalcular_duracao_acumulada` + alerta preventivo de 36 meses | **F-23** |
| 3.12 | Hook e código morto | ligar ou remover `on_producao_write`; remover `calcular_limite_global_rede` e `redes_do_email`; remover as 4 rotas de upload legadas | **V-01, V-02, V-03** |
| 3.13 | Citação normativa | corrigir a mensagem de `validar_duracao_missao` para "Edital 13.2 e Manual AUXPE 3.1" | **N-01** |

## Onda 4 — Formulários e opções de frontend

| # | Item | Ação | IDs |
|---:|---|---|---|
| 4.1 | Defeito 500 | trocar `gestor_comite` → `gestor` em `cadastro-campos.js:4185` | **C-03** |
| 4.2 | Defeitos 404 na edição | corrigir o mapeamento de `cadastro-page.js:7707` para `diagnostico` e criar as rotas `GET /{id}` de `compartilhamento_infraestrutura`, `faps`, `marcos_governanca`, `tema_ppg` e `despesas` | **S-04**, Seção 7 item 1 da radiografia |
| 4.3 | **Fonte única de domínios** | gerar `listas.js` a partir dos enums Python (build step) e eliminar as divergências: `PapelComiteEnum` (6→7), `TipoEntidadeNaoAcademicaEnum` (6→7), `TipoMarcoEnum` (6→11), `TipoRelatorioPrestacaoEnum` (5→7), `meio_pagamento_auxpe` (+`SAQUE_VISA_PLUS_EXTERIOR`), `termos.parte_tipo` (+`comite`, `rede`), `tema.coordenador_regime_vinculo` (→ só `efetivo_permanente`) | **G-01, G-02, M-03, M-04, D-02, D-10, S-03** |
| 4.4 | Repasses | adicionar os 10 campos de execução financeira ao formulário | **F-03** |
| 4.5 | Governança e porte | `ppgs_nota_3`/`ppgs_nota_4` no form `governanca_ies`; 7 campos textuais de `plano_governanca`; `orcamento.devolvido`/`tipo_recurso_auxpe`; `ano_referencia` no SWOT; campos de anuência do PEI | **S-05, S-07, S-08, S-09, S-10** |
| 4.6 | Missões | upload do ato de afastamento; `seguro_cortesia`, `moeda_diaria`, `taxa_conversao_bc`, `continente`, `formato` | **F-06** |
| 4.7 | Baseline | substituir o form `dimensoes_baseline` pelo cadastro de `dimensao_baseline_item` | **S-06** |
| 4.8 | Campos de proposta | **ocultar** (não excluir) os campos sem utilidade na execução, preservando o registro histórico | **S-11** |
| 4.9 | Filtros globais | anexar `queryString()` em `painel-inicio.js`, `plano-acao.js`, `relatorios.js`, `configuracoes.js`, `beneficiarios.js` e nos 6 `*-dashboard.js` | **S-14** |

## Onda 5 — Cálculos, alertas e painéis

| # | Item | Ação | IDs |
|---:|---|---|---|
| 5.1 | Uso do cartão BB | endpoint `GET /api/orcamento/{rede}/uso-cartao` sobre `vw_uso_cartao_dia_mes` + card com `excede_limite_saques_mes`, `excede_limite_boletos_mes` e contagem de 5 saques/dia | **F-07** |
| 5.2 | Views órfãs | expor `vw_cota_producao_intelectual` (cota do Anexo II), `vw_cobertura_beneficiarios_ies` (item 14.5) e `vw_analitico_execucao_financeira_ies` | **K-01, K-02, K-03** |
| 5.3 | Metas por tema | parâmetro `tema_id` em `/cumprimento-metas/{marco}` e recorte por tema no painel de metas | **M-01** |
| 5.4 | Prazos derivados | alertas para prestação de contas de chegada (30 d) e retorno (60 d), interstício de 60 meses, comunicação de 15 dias de evento impeditivo, e os novos marcos de prestação de contas no job `monitoramento_prazos` | **F-15, F-17, D-04, M-03** |
| 5.5 | Interstício exato | trocar `duracao_meses × 30` por `adicionar_meses()` | **F-14** |
| 5.6 | Fracionamento de PVB | mensalidade proporcional aos `bolsa_periodos` e 1 único deslocamento/instalação; conversão dias → 0,5/1 mensalidade | **F-21, F-22** |
| 5.7 | Equidade ponderada | manter `vw_equidade_ppg_ies` (já em uso) e expor o card "aprovado/executado por PPG por IES" com o papel coordenadora/associada | Edital 12.1.11 |
| 5.8 | IDH-M | **já implementado** (`catalogo_idhm_municipio`, `tema_ppg.idhm_municipio`, `idhm_ate_0699`, `derivar_idhm_por_municipio`, `/resumo-idhm`, `#kpi-idh`) — apenas confirmar o seed do catálogo para os municípios das 6 IES da GAIA | Anexo II 3.1.2 |
| 5.9 | Regra dos 80% | **já implementada** com bloqueio de envio sem justificativa — acrescentar o recorte por tema (5.3) e o alerta preventivo no 2º ano | Edital 27.3 |
| 5.10 | Relatório anual | incluir a planilha de recursos de outras fontes em `RelatorioAnualMonitoramentoConteudo` e a união discriminada de `conteudo` por `tipo_relatorio` | **F-24, J-02** |

## Onda 6 — Pendências normativas externas (não dependem de código)

| # | Ação |
|---:|---|
| 6.1 | Obter e incorporar à pasta: **Portaria CAPES nº 59/2013**, **Portaria CAPES nº 37/2026**, **Portaria nº 33/2023**, **Portaria nº 202/2017**, **Portaria nº 5/2017**, o **Manual de Prestação de Contas (SIPREC)**, o **Manual do Cartão BB Pesquisa/CAPES** e o **formulário de indicadores de evolução da internacionalização** |
| 6.2 | Obter o **Edital 13/2025 em PDF** para transcrever a equação do item 14.3 e validar `calcular_teto_por_porte` (**F-02**) |
| 6.3 | Reauditar as Seções 2.4 (valores de bolsa no Brasil) e 4 (lista oficial de indicadores por Dimensão) após 6.1 |
| 6.4 | Confirmar com a CAPES o entendimento sobre o instrumento de repasse do Comitê Gestor (**N-02**: FAQ III 20 × Alteração 3 do Edital) |

---

**Encerramento.** Foram auditados 100% dos 40 arquivos da base normativa e 100% dos elementos inventariados na radiografia. O sistema demonstra maturidade normativa incomum em pontos sensíveis da fase de execução — catálogo das 26 subrubricas do Manual AUXPE, as 19 vedações com base normativa literal, meia diária com trava no banco, Grupo B obrigatório para estrangeiros no Brasil, retorno de 60 dias como coluna gerada, cotas de produção do Anexo II, crédito CAPES 001 obrigatório na execução, média de 4 períodos com limitação declarada, datas de marcos calculadas a partir do Termo de Outorga e bloqueio de envio de relatório abaixo de 80% sem justificativa. As falhas concentram-se em **três pontos de ruptura entre camadas**: o checklist de vedações (códigos divergentes), o cálculo do total de concessão de bolsa (fórmula e catálogo não consultado) e a persistência dos indicadores das 7 Dimensões (domínio de `tipo` e tabela removida) — todos corrigíveis sem alteração do modelo de dados.
