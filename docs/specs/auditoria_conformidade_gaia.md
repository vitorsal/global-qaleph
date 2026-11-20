# AUDITORIA NORMATIVA E DE CONFORMIDADE — SISTEMA qaleph (Rede GAIA) × CAPES-GLOBAL.EDU (Edital nº 13/2025)

> Protocolo: `global/docs/specs/auditoria.md`
> Insumo técnico: `global/docs/specs/INVENTARIO_INTEGRAL_GAIA_POS_FIX3.md`
> Base normativa: `CAPES Global.edu - Documentos e Extracao/documentos_md/` (40 arquivos `.md`)
> Data de execução: 19/11/2026

---

## SEÇÃO 0 — INVENTÁRIO DA BASE NORMATIVA CARREGADA

**Escopo da leitura.** Foram lidos os 40 arquivos `.md` existentes em `CAPES Global.edu - Documentos e Extracao/documentos_md/` e a radiografia `INVENTARIO_INTEGRAL_GAIA_POS_FIX3.md` (11.770 linhas; Seções 0 a 8 da radiografia). O protocolo (`auditoria.md`) relaciona 36 arquivos; a pasta contém 4 arquivos adicionais não previstos no protocolo (marcados abaixo com ✚). O nome do entregável segue a instrução de execução recebida (`docs/specs/auditoria_conformidade_gaia.md`), que diverge do nome previsto no item 7 do protocolo (`auditoria_conformidade_capes_global_gaia.md`).

**Observação sobre a extração dos arquivos de Portarias.** Seis arquivos de Portarias são extrações de páginas inteiras do DOU e contêm atos de terceiros na mesma página; o texto da Portaria CAPES pertinente foi localizado dentro de cada arquivo e somente ele foi considerado: `Portaria_CAPES_206_2018` (contém também Portaria nº 1.355/GC3 do Comando da Aeronáutica), `Portaria_CAPES_23_2017` (contém também Portaria nº 63/2017 da Secretaria de Fomento à Cultura), `Portaria_CAPES_248_2011` (contém atos do IFMG/CEFET-MG), `Portaria_CAPES_74_2025` (contém também Portaria nº 598/2025 da UFAM e Portaria CAPES de cotas de pró-reitoria), `Portaria_CAPES_79_2025` (contém também Portaria nº 321/2025 do FNDE) e `Portaria_CAPES_132_2016` (contém trecho de regimento da CTAA/Inep).

### 0.1 Inventário dos arquivos lidos

| # | Arquivo | Tipo | Data / Versão | Relevância para fase de execução |
|---:|---|---|---|---|
| 1 | `14072025_Edital_2636183_SEI_2634820_Edital_N__13_2025.md` | Edital (original) — SEI 2634820 | Assinado 11/07/2025; DOU 14/07/2025 | Alta |
| 2 | `18082025_Edital_2659633_SEI_2657568_Edital_13_2025.md` | Alteração 1 do Edital (itens 5.1.2 e 5.3 — participação em mais de uma rede) — SEI 2657568 | Assinada 15/08/2025 | Baixa |
| 3 | `22092025_Edital_2685545_SEI_2685287_Edital_N__13_2025___ALTERACAO.md` | Alteração 2 do Edital (item 20.3 — documentação de inscrição) — SEI 2685287 | Assinada 19/09/2025 | Baixa |
| 4 | `16042026_Edital_2804104_SEI_2803147_Edital_n__13_2025___ALTERACAO.md` | Alteração 3 do Edital (itens 13.1.1 e 13.1.2 — instrumentos de repasse, inclusão de AUXPE no Comitê Gestor e da Portaria CAPES nº 37/2026) — SEI 2803147 | Assinada 15/04/2026 | Alta |
| 5 | `edital_2867819_sei_2866423_edital_n__13_2025.md` | Alteração 4 do Edital (Anexo I, definição 27 — pós-graduandos de mestrado ou doutorado) — SEI 2866423 | Assinada 27/07/2026 | Alta |
| 6 | `14072025_Edital_2633445_Anexo_I___Das_Definicoes.md` | Anexo I — Definições (44 definições) | 14/07/2025 (def. 27 alterada em 27/07/2026) | Média |
| 7 | `14072025_Edital_2633448_Anexo_II___Merito_formatado__2_.md` | Anexo II — Critérios de mérito (baseline 2017–2024, cotas de produção) | 14/07/2025 | Média |
| 8 | `14072025_Edital_2633450_Anexo_III___Avaliacao_de_impacto_do_Edital__1_.md` | Anexo III — 7 Dimensões de avaliação/monitoramento | 14/07/2025 | Alta |
| 9 | `14072025_Edital_2633452_Anexo_IV_Lista_de_Politicas_Publicas_Voltadas_as_Prioridades_Brasileiras__2_.md` | Anexo IV — Lista não exaustiva de políticas públicas | 14/07/2025 | Baixa |
| 10 | `14072025_Edital_2633460_Anexo_V___Itens_de_Custeio__1_.md` | Anexo V — Itens de custeio (Tabela II de diárias A–D; seguro USD 90; manutenção BRL 10.000/projeto/ano; câmbio R$ 6,00) | 14/07/2025 | Alta |
| 11 | `14072025_Edital_2633468_Anexo_VI___Itens_de_Bolsa_Exterior.md` | Anexo VI — Tabela de bolsas no exterior (câmbio R$ 6,59) | 14/07/2025 | Alta |
| 12 | `14072025_Edital_2633475_Anexo_VII___Itens_de_Bolsa_Brasil.md` | Anexo VII — Tabela de bolsas no Brasil | 14/07/2025 | Alta |
| 13 | `14072025_Edital_2633485_Anexo_VIII_Termo_de_Adesao_IES_Coordenadora.md` | Anexo VIII — Termo de Adesão da coordenadora (dupla assinatura) | 14/07/2025 | Média |
| 14 | `14072025_Edital_2633505_Anexo_IX_Termo_de_Adesao_IES_Associada.md` | Anexo IX — Termo de Adesão da associada (dupla assinatura) | 14/07/2025 | Média |
| 15 | `14072025_Edital_2633518_Anexo_X___TERMO_DE_OUTORGA_E_ACEITE_DE_PROJETO.md` | Anexo X — Termo de Outorga de coordenador de projeto (AUXPE; 9 requisitos de elegibilidade; 27 deveres) | 14/07/2025 | Alta |
| 16 | `14072025_Edital_2633521_Anexo_XI___Termo_de_Outorga_Bolsa_Exterior.md` | Anexo XI — Termo de Outorga de bolsista no exterior (retorno 60 dias, interstício) | 14/07/2025 | Alta |
| 17 | `14072025_Edital_2633523_Anexo_XII___Termo_de_Outorga_Estrangeiro_no_Brasil.md` | Anexo XII — Termo de Outorga de bolsista estrangeiro no Brasil (em inglês) | 14/07/2025 | Alta |
| 18 | `30092025_ManualSistemaGlobal_v2..md` | Manual de Orientação para Preenchimento do Formulário — v2 | 30/09/2025 | Média |
| 19 | `manual-auxpe_-orientacoes-capes-global-edu-21052026.md` | Manual "Orientações para Implementação e Uso do Custeio AUXPE" — v1.0 | Maio/2026 (arquivo 21/05/2026) | Alta (documento central) |
| 20 | `01092025_FAQ2.md` | FAQ (15 perguntas) | 01/09/2025 | Média |
| 21 | `30092025_FAQatualizadoIII.md` | FAQ Atualizado III (29 perguntas) | 30/09/2025 | Média |
| 22 | `21072025_WebinrioCapesGlobal.edu18072025versao3_linkgravacao.md` | Webinário 1 (apresentação v3) | Realizado 18/07/2025; arquivo 21/07/2025 | Média |
| 23 | `21082025_ApresentaoWebinrioCAPESGlobal.Edu_21agosto2025.md` | Webinário 2 (orçamento; memória de cálculo de diárias com ½ diária) | 21/08/2025 | Média |
| 24 | `22092025_3WebinrioCapesGlobal.edu.md` | Webinário 3 (formulário; cotas 90 + 18 produções) | 22/09/2025 | Média |
| 25 | `20032026_Edital_2787906_SEI_2787736_Edital_13_2025___Resultado_Final.md` | Resultado Final (33 redes aprovadas; Rede GAIA na colocação 29) — SEI 2787736 | Assinado 19/03/2026; arquivo 20/03/2026 | Alta |
| 26 | `27012026_SEI_CAPES.Global._Resul._Prel.md` | Resultado Preliminar (posições e nº de processo, sem nome de rede) | 27/01/2026 | Baixa |
| 27 | `Portaria_CAPES_74_2025_id17766.md` | Portaria CAPES nº 74/2025 — institui o Programa CAPES-Global.Edu | 28/03/2025 (DOU 31/03/2025) | Média |
| 28 | `Portaria_CAPES_79_2025_id17787.md` | Portaria CAPES nº 79/2025 — altera a Portaria nº 74/2025 | 03/04/2025 | Média |
| 29 | `Portaria_CAPES_132_2016_id313.md` | Portaria CAPES nº 132/2016 — auxílio diário (Grupos A–D; R$ 320 no país; vedação de acúmulo) | 18/08/2016 (DOU 05/09/2016) | Alta |
| 30 | `Portaria_CAPES_206_2018_id83.md` | Portaria CAPES nº 206/2018 — citação obrigatória (Código 001) | 04/09/2018 | Alta |
| 31 | `Portaria_CAPES_23_2017_id258.md` | Portaria CAPES nº 23/2017 — períodos máximos (24/48 meses) e vedação de acúmulo | 30/01/2017 | Média |
| 32 | `Portaria_CAPES_248_2011_id3884.md` | Portaria CAPES nº 248/2011 — prorrogação de até 4 meses por parto | 19/12/2011 | Média |
| 33 | `Portaria_CAPES_289_2018_id45.md` | Portaria CAPES nº 289/2018 — Regulamento de bolsas no exterior (retorno 60 dias; interstício; prestação de contas de chegada 30 dias e de retorno) | 28/12/2018 (DOU 02/01/2019) | Alta |
| 34 | `Portaria_CAPES_315_2024_id16463.md` | Portaria CAPES nº 315/2024 — altera Portaria nº 202/2017 (adicional localidade: US$ 400 / € 400 / £ 400 e lista de cidades) | 02/10/2024 (vigência 01/02/2024) | Alta |
| 35 | `Portaria_CAPES_8_2018_id138.md` | Portaria CAPES nº 8/2018 — Regulamento Geral para Projetos Internacionais | 12/01/2018 | Alta |
| 36 | `Portaria_CAPES_1_2020_id3062.md` | Portaria CAPES nº 1/2020 — modalidades e valores de bolsas DRI (Anexos I a VI) | 03/01/2020 (vigência 01/01/2020) | Alta |
| 37 ✚ | `16092025_CAPESGlobal.eduTranslation.md` | Tradução parcial do Edital para o inglês (Seções I a XV) | 16/09/2025 | Baixa |
| 38 ✚ | `16092025_FlyerCAPESGlobalProgram.md` | Flyer do Programa (inglês) | 16/09/2025 | Baixa |
| 39 ✚ | `15072025_Publicacao_no_DOU_2636556_EDITAL_n__13_2025.md` | Publicação no DOU do Edital — **arquivo sem conteúdo textual** (71 bytes; apenas cabeçalho) | 15/07/2025 | Baixa (sem conteúdo auditável) |
| 40 ✚ | `18112025_Lista_Listagem_2722832_Lista_Proponentes_Incritos_Capes_Global.Edu.md` | Lista de proponentes inscritos — **arquivo sem conteúdo textual** (157 bytes; apenas marcadores de página) | 18/11/2025 | Baixa (sem conteúdo auditável) |

### 0.2 Documentos citados nas fontes e ausentes da pasta (`DOCUMENTO_AUSENTE_NA_PASTA`)

| # | Documento citado | Onde é citado | Trecho cuja auditoria fica limitada |
|---:|---|---|---|
| A1 | Portaria CAPES nº 59, de 14/05/2013 (Regulamento AUXPE) | Edital 13.1.2 e 28.1; Anexo VIII 3.3-II; FAQ III P19; Portaria 8/2018 (seção de manutenção de projeto); Alteração 3 (13.1.2) | Regras de prestação de contas do AUXPE de projetos/temas; prazos e formulários de prestação de contas |
| A2 | Portaria CAPES nº 37, de 26/01/2026 ("condições gerais para concessão, utilização e prestação de contas de recursos financeiros da CAPES") | Alteração 3 do Edital (13.1.2); Manual AUXPE Seção 7 | **Calendário e forma da prestação de contas anual e final** (Seção 5 desta auditoria) |
| A3 | Portaria CAPES nº 202, de 16/10/2017 (adicional localidade — texto original) | Portaria 1/2020 Art. 3º-V; Portaria 315/2024; Anexos XI e XII | Regras de concessão do adicional localidade não alteradas pela Portaria 315/2024 |
| A4 | Portaria nº 5, de 06/01/2017 | Anexo XI, Cláusula Terceira-IX | Normas aplicáveis à bolsa no exterior |
| A5 | Portaria nº 33, de 16/02/2023 (pós-doutorado e doutorado sanduíche no Brasil) | Anexo VII, item 2 | Valores de mensalidade de Pós-doutorado e Doutorado Sanduíche no Brasil posteriores à Portaria 1/2020 |
| A6 | Portaria CAPES nº 125/2018 | Portaria 289/2018 Art. 24 (auxílio instalação) | Referência revogada pela Portaria 1/2020 Art. 13 — sem impacto |
| A7 | Manual do Cartão BB Pesquisa/CAPES | Manual AUXPE Seção 4 | Operações permitidas do cartão além das listadas na Seção 4 do Manual AUXPE |
| A8 | "Manual de Utilização de Recursos AUXPE" e "Manual de Prestação de Contas" (SIPREC) | Portaria 8/2018 (artigo de manutenção de projetos) | Formato de prestação de contas no SIPREC |
| A9 | Formulário de indicadores de evolução da internacionalização ("orientações adicionais serão enviadas oportunamente") | Edital 27.4; Manual AUXPE Seção 6 | Estrutura oficial dos indicadores de evolução (Seção 4 desta auditoria) |
| A10 | Plano de Trabalho Anual aprovado | Edital 26.1; Anexo X Subcláusula Segunda-XVI | Vedação nº 19 do protocolo ("despesa não prevista no plano de trabalho") |
| A11 | Proposta aprovada da Rede GAIA (Formulário de Inscrição, Plano de Ação, Diagnóstico/baseline, orçamento aprovado) | Edital 27.3 ("conforme cadastrado no Formulário de Inscrição da Rede"); Manual AUXPE Seção 6 | Conferência do baseline real e das metas aprovadas da GAIA (Seção 4) |
| A12 | Termos de Outorga efetivamente firmados com a CAPES (Comitê Gestor e coordenadores) e Termos de Adesão assinados | Edital 17.1, 18, 25.2 | Conferência de datas reais de assinatura (Seção 1) |
| A13 | Acordos de Cooperação Técnica (ACT) e Planos de Trabalho com FAPs | Edital 15.3 | Itens efetivamente pactuados com FAPs (Seção 2.6) |
| A14 | Lei nº 15.124/2025 | Edital 16.2 | Texto integral da vedação de critérios discriminatórios em seleção de bolsistas |
| A15 | Lei nº 10.973/2004 e Decreto nº 9.283/2018 | Edital 29.2 e 29.3-II | Regras de titularidade e compartilhamento de ganhos de PI |
| A16 | Lei nº 13.709/2018 (LGPD), Lei nº 12.527/2011, Lei nº 12.965/2014, Decreto nº 8.771/2016 | Edital 30.3; Anexos VIII e IX (2.1-d/e) | Bases legais de tratamento de dados de bolsistas (Seção 6.4) |
| A17 | Decreto nº 7.203/2010 e Súmula Vinculante nº 13/STF | Anexo X Subcláusula Segunda-XXV | Definição de nepotismo |
| A18 | Decreto nº 9.094/2017 | Anexos X e XI | Sem impacto direto no sistema |
| A19 | Portaria CAPES nº 06/2021 | Assinaturas eletrônicas de todos os atos SEI | Sem impacto no sistema |

### 0.3 Conflitos e tensões entre fontes registrados (hierarquia aplicada conforme item 3 do protocolo)

| ID | Fonte A | Fonte B | Natureza | Regra adotada nesta auditoria |
|---|---|---|---|---|
| CF-01 | FAQ III P20 (30/09/2025): repasse do Comitê Gestor **não** será por AUXPE | Alteração 3 do Edital (15/04/2026) item 13.1.1 e Manual AUXPE Seção 2 (maio/2026): AUXPE admitido para o Comitê Gestor | Contradição | Prevalece a Alteração 3 e o Manual AUXPE (mais recentes e formais) |
| CF-02 | FAQ2 P15 (01/09/2025): PPG nota "A" vedado | FAQ III P15 (30/09/2025): nota "A" pode constar, mas só recebe fomento se obtiver nota ≥ 3 na Quadrienal 2021–2024 | Contradição entre FAQs | Prevalece FAQ III (mais recente) |
| CF-03 | Anexo I, def. 27 (14/07/2025): pós-graduandos = discentes de doutorado | Alteração 4 (27/07/2026): mestrado ou doutorado | Alteração formal | Prevalece Alteração 4 |
| CF-04 | Edital 13.5: 7 vedações | Manual AUXPE 3.2.4: 19 vedações + vedação de nepotismo | Complementação/expansão | Adotado o rol do Manual AUXPE (prevalece em matéria financeira) |
| CF-05 | Manual AUXPE 3.2 ("ATENÇÃO"): vedado "pagamento de apoio administrativo com recursos da CAPES" | Manual AUXPE 3.2.4 I-j e II-b: financiáveis "serviços administrativos para organização e logística do evento" | Tensão interna do Manual | Interpretado como vedado o apoio administrativo genérico e permitido apenas o vinculado à organização/logística de evento |
| CF-06 | Edital 13.5-VII: vedados "coquetel, jantares" | Manual AUXPE 3.2.4 I-k: financiável "lanche para intervalos curtos do evento (coffee break)" | Distinção de escopo | Coffee break permitido; coquetel/jantar vedados |
| CF-07 | Manual AUXPE Seção 2: cartão é "único meio de pagamento" e opera "exclusivamente na função crédito" | Manual AUXPE Seção 4: saques em espécie, boletos/GRU e TED em TAA permitidos com limites | Tensão interna do Manual | Adotado o rol operacional da Seção 4 (com limites) e vedada a função débito |
| CF-08 | Anexo II 2.4.2: "até 3 destaques de impacto das instituições participantes" | FAQ III P28, Manual do Sistema v2 (6.2.x) e Webinário 3: 3 destaques **por IES** (18 para 6 IES) | Complementação | Adotado 3 por IES (teto 18 para a GAIA) |
| CF-09 | Webinário 3 (22/09/2025): "cada tema poderá ter cadastrada 1 produção adicional" de destaque | Manual do Sistema v2 (30/09/2025): "cada instituição poderá cadastrar até 3 produções adicionais (em qualquer tema)" | Contradição | Prevalece Manual do Sistema v2 (mais recente) |
| CF-10 | Manual AUXPE Seção 3 cita "Edital 13/2026" | Edital nº 13/2025 | Erro material | Considerado Edital nº 13/2025 |
| CF-11 | Edital 25.1: "Comitês Gestor e Assessor" | Manual AUXPE Seção 5 e Anexo I def. 3: "Comitê Administrativo" | Terminologia | Considerado "Comitê Administrativo" |
| CF-12 | Protocolo (Seção 5.2): "Prestação de Contas anual/final conforme Manual AUXPE Seção 6" | Manual AUXPE Seção 6 trata de relatórios e avaliações e **não** define prazos de prestação de contas; remete à Portaria nº 37/2026 (ausente — A2) | Lacuna | Prazos de prestação de contas classificados como `NÃO CONSTA NA BASE NORMATIVA` |
| CF-13 | Portaria 132/2016 | Edital 13.2, Manual AUXPE 3.1 e Webinário 2 | A Portaria 132/2016 **não** contém a duração de 7 a 20 dias nem a regra de ½ diária; ambas constam do Edital 13.2 (7–20 dias), do Manual AUXPE 3.1 (½ diária no 1º e último dia) e do Webinário 2 (10 dias = 9 diárias) | Fonte das regras atribuída ao Edital e ao Manual AUXPE |
| CF-14 | Portaria 8/2018 Art. 9º-III: um mesmo membro não pode realizar mais de uma missão por ano ou em anos consecutivos "a menos que haja disposição em contrário no instrumento de seleção" | Edital 13/2025 e Manual AUXPE: silentes | Regra supletiva | Considerada aplicável às missões de projetos (Anexo X remete à Portaria 8/2018) |
| CF-15 | Anexo XI-IV: perde auxílio deslocamento/instalação se viajar com mais de **30** dias de antecedência | Anexo XII: perde se viajar com mais de **60** dias de antecedência | Regras distintas por instrumento | Aplicadas separadamente (exterior × Brasil) |

> ✓ SEÇÃO 0 CONCLUÍDA

---

## SEÇÃO 1 — CONFORMIDADE DOCUMENTAL E DE REGISTRO (FASE PÓS-APROVAÇÃO)

**Fontes normativas desta seção:** Resultado Final (SEI 2787736); Edital 10, 11, 17, 18, 25; Anexo I (defs. 3, 4, 5, 6, 43, 44); Anexos VIII a XII; FAQ III P10, P13; Manual AUXPE Seções 1 e 5; Manual do Sistema v2 Seção 7.
**Fontes técnicas:** radiografia Seções 1.1 (`painel_config`, `redes`, `diagnostico_ies`, `termos`, `comites`, `membros_comite`, `reunioes`, `projeto`, `tema`), 1.2, 1.3, 3.2, 4.1, 4.5, 5.2 (variantes `termos`, `projetos`, `temas`, `reunioes`, `mb-form`, `cgp-form`) e 5.3.

### 1.1 Registro do Resultado Final

Base normativa: o Resultado Final (assinado em 19/03/2026, SEI 2787736, processo 23038.004143/2024-44) lista 33 redes aprovadas; na **colocação 29** consta "Rede GAIA: Rede Global para Ações Integradas em Sustentabilidade e Equidade Social", com a Universidade Federal de Goiás (UFG) e as associadas IF Goiano, UFRRJ, UNIFESP, UNISC e URCA, resultado "Aprovado". O Resultado Final não traz número de processo por rede (o Resultado Preliminar traz números de processo `88887.2365xx/2025-00` sem nome de rede, o que impede o cruzamento).

| Dado exigido | Onde o sistema registra (radiografia) | Registrável ou hardcoded | Classificação | Validação |
|---|---|---|---|---|
| Nome da rede ("Rede GAIA: …") | `painel_config.rede_nome` (`String`, nullable) e `redes.nome` (tabela sem ORM) | Registrável (seed em `app/main.py` cria apenas a rede `demo` — "Rede Piloto"; a GAIA não é hardcoded) | CONFORME | [SEM VALIDAÇÃO] (sem domínio; texto livre) |
| Colocação no Resultado Final (29) | Nenhuma coluna | — | AUSENTE NO SISTEMA | — |
| Data de publicação/assinatura do Resultado Final | Nenhuma coluna (`painel_config` só tem `periodo_inicio`, `periodo_fim`, `data_assinatura_termo_outorga`, `data_ata_primeira_reuniao`) | — | AUSENTE NO SISTEMA | — |
| Nº SEI / ato do Resultado Final (2787736) e arquivo | Nenhuma coluna; `documentos.tipo` não possui opção para resultado (opções: `oficio_autoridade_maxima`, `plano_estrategico_internacionalizacao`, `formulario_ingles`, `carta_apoio_fap`, `comprovante_chegada`, `apolice_seguro`, `comprovante_matricula`, `comprovante_retorno`, `relatorio_final`, `certidao_movimentos_migratorios`, `diploma`, `parecer_orientador`, `outro`) | Registrável apenas como `outro` | PARCIAL | [SEM VALIDAÇÃO] |
| Status de aprovação da rede | `redes.config.situacao` (JSONB sem ORM, chave documentada em `redes_service.py`/`main.py:84`) | Registrável sem domínio | PARCIAL | [SEM VALIDAÇÃO] (JSONB livre) |
| Nº do processo CAPES da rede | `painel_config.numero_processo_capes` (`String(32)`) | Registrável | CONFORME | [SEM VALIDAÇÃO] (sem máscara/formato) |
| Vigência da rede (5 anos — Edital 6.2) | `painel_config.periodo_inicio`/`periodo_fim` (validador `PainelConfigBase.validar_datas_vigencia`, ATIVO) e `redes.config.vigencia` (callable `definirVigencia`) | Registrável em **duas fontes** (relacional e JSONB) | PARCIAL (duplicidade de fonte) | [VALIDADO APENAS NO BACKEND] (não há regra de 5 anos no banco nem no formulário) |
| 6 IES homologadas (UFG coordenadora + 5 associadas) | `diagnostico_ies` (`ies`, `nome_completo`, `cnpj`, `natureza_juridica`, `uf_sede`, `municipio_sede`, `regiao`, `is_coordenadora`, `papel`) | Registrável (não hardcoded) | PARCIAL — a tabela é de diagnóstico da fase de proposta; não há marcador de "IES homologada no Resultado Final", nem data de homologação, nem vínculo com o ato | `uq_diagnostico_ies_coordenadora` garante **uma** coordenadora por rede [DB]; `GET /api/diagnostico/{rede}/validar-composicao` calcula 4–6 IES e regiões no backend; `ComposicaoRedePayload.validar_composicao_rede` é **VALIDADOR_ÓRFÃO** |
| Papel coordenadora/associada | `diagnostico_ies.is_coordenadora` (bool, [DB] via índice parcial) e `diagnostico_ies.papel` (`[FRONTEND]`, opções `coordenadora`/`associada`) | Registrável em dois campos redundantes | PARCIAL | `configuracoes.js:1817` envia `{papel}` para `DiagnosticoIesUpdate`, que não define `papel` → campo ignorado (radiografia 7.2) |

Conclusão 1.1: o sistema permite registrar a rede e as IES, mas **não registra os marcos formais do Resultado Final** (colocação, data, ato SEI, arquivo). A composição homologada depende da tabela de diagnóstico da proposta, sem distinção entre "proposta" e "homologada".

### 1.2 Termos de Adesão e de Outorga (Anexos VIII a XII)

Tabela `termos` (`app/models/onda0_entidades.py:90`): `ies`, `tipo` [DB: `ck_termos_tipo` = `adesao_coordenadora`, `adesao_associada`, `outorga_projeto`, `outorga_bolsista_exterior`, `outorga_bolsista_brasil`], `numero_processo`, `parte_tipo` [FRONTEND], `parte_id` (sem FK — polimórfico), `data_assinatura`, `local_assinatura`, `vigencia_inicio`, `vigencia_fim`, `data_envio_capes`, `codigo_validacao_capes`, `status` (default `vigente`), `tema_id`, `ano`, `arquivo_id` (FK `arquivos.id` SET NULL), `assinatura_dirigente_maximo` (bool NOT NULL), `assinatura_pro_reitor` (bool NOT NULL). CheckConstraint `ck_termos_coerencia` amarra `adesao%`→`parte_tipo='ies'`, `outorga_projeto`→`projeto`, `outorga_bolsista%`→`beneficiario`.
**Escrita:** `POST/PUT/DELETE /api/{rede}/termos` em `colecoes_relacionais.py` — **sem schema Pydantic dedicado** (payload `dict`, radiografia 5.3) e **RISCO_TENANT** (radiografia 3.2). Upload: categoria `termos` aceita apenas `.pdf` com limite de **1 MB** (`MAX_FILE_SIZE_POR_CATEGORIA`, radiografia 4.5).

| Atributo verificado | Adesão coordenadora (Anexo VIII) | Adesão associada (Anexo IX) | Outorga coordenador de projeto (Anexo X) | Outorga bolsista exterior (Anexo XI) | Outorga bolsista estrangeiro no Brasil (Anexo XII) |
|---|---|---|---|---|---|
| Tipo no enum | CONFORME (`adesao_coordenadora`) | CONFORME (`adesao_associada`) | CONFORME (`outorga_projeto`) | CONFORME (`outorga_bolsista_exterior`) | CONFORME (`outorga_bolsista_brasil`) |
| Dupla assinatura (dirigente máximo + Pró-Reitor — Edital 17.1-I/II; assinaturas finais dos Anexos VIII e IX) | PARCIAL — colunas booleanas existem; **não há CheckConstraint** que exija ambas `true` quando `tipo LIKE 'adesao%'` e `status` ∈ {`assinado`,`enviado`,`vigente`}; formulário marca as duas como "obrigatório condicional" (`?`) → [VALIDADO APENAS NO FRONTEND] | PARCIAL — idem → [VALIDADO APENAS NO FRONTEND] | Não se aplica (assinatura única do outorgado e da CAPES) — as duas colunas booleanas ficam sem significado (NÃO CONSTA NA BASE NORMATIVA para este tipo) | Não se aplica — idem | Não se aplica — idem |
| Nome dos signatários | AUSENTE NO SISTEMA (só booleanos; `diagnostico_ies.dirigente_maximo` é JSONB indocumentado da fase de proposta) | AUSENTE NO SISTEMA | AUSENTE NO SISTEMA (outorgado identificado só por `parte_id` textual) | AUSENTE NO SISTEMA | AUSENTE NO SISTEMA |
| `data_assinatura` | CONFORME (coluna única; não distingue data de cada signatário) | CONFORME (idem) | CONFORME | CONFORME | CONFORME |
| `data_envio_capes` | CONFORME | CONFORME | CONFORME | CONFORME | CONFORME |
| `codigo_validacao_capes` | CONFORME (texto livre, [SEM VALIDAÇÃO]) | CONFORME ([SEM VALIDAÇÃO]) | CONFORME ([SEM VALIDAÇÃO]) | CONFORME ([SEM VALIDAÇÃO]) | CONFORME ([SEM VALIDAÇÃO]) |
| Status de vigência | PARCIAL — opções do formulário `pendente`, `assinado`, `enviado`, `vigente`, `encerrado`; sem CheckConstraint no banco; a radiografia marca `[SCHEMA]`, mas a rota usa `dict` sem schema → [VALIDADO APENAS NO FRONTEND]. Anexo VIII/IX §4: vigência "até o encerramento da execução do projeto da Rede" — não há derivação de `vigencia_fim` a partir de `painel_config.periodo_fim` | PARCIAL — idem | PARCIAL — `vigencia_inicio/fim` livres; Anexo X Cláusula Primeira-VI exige vigência da concessão; não há amarração com `projeto.vigencia_inicio/fim` | PARCIAL — Anexo XI Cláusula Terceira-VIII: vigência do Termo = vigência da concessão **acrescida do interstício**; não há cálculo a partir de `bolsas_mobilidade.intersticio_fim` | PARCIAL — sem amarração com `bolsas_mobilidade` |
| Arquivo digitalizado (FK `arquivos`) | CONFORME (`arquivo_id` FK SET NULL); limite de 1 MB para `termos` | CONFORME (idem) | CONFORME (idem) | CONFORME (idem) | CONFORME (idem) |
| Vínculo com a parte | PARCIAL — `parte_id` sem FK (`INTEGRIDADE_REFERENCIAL_AUSENTE`) | PARCIAL — idem | PARCIAL — `parte_id` sem FK para `projeto.id` | PARCIAL — `parte_id` sem FK para `beneficiarios.id`/`bolsas_mobilidade.id` | PARCIAL — idem |
| Unicidade (um termo por IES/projeto/bolsa) | AUSENTE NO SISTEMA (sem `UniqueConstraint`) | AUSENTE NO SISTEMA | AUSENTE NO SISTEMA | AUSENTE NO SISTEMA | AUSENTE NO SISTEMA |
| Valor concedido / plano de aplicação (Anexo X Cláusula Segunda; Anexo XI Cláusula Quarta Quadro 1) | Não se aplica | Não se aplica | AUSENTE NO SISTEMA em `termos` (existe `projeto.numero_auxpe`, sem valor) | AUSENTE NO SISTEMA em `termos` (valores estão em `bolsas_mobilidade`, sem vínculo com o termo) | AUSENTE NO SISTEMA em `termos` |
| Condição de implementação (Portaria 289/2018 Art. 47: implementação da bolsa condicionada ao envio do Termo assinado) | Não se aplica | Não se aplica | Não se aplica | AUSENTE NO SISTEMA (nenhuma trava impede `bolsas_mobilidade.status='implementada'` sem termo `outorga_bolsista_exterior` assinado) | AUSENTE NO SISTEMA (idem) |

Instrumento **não coberto pelo enum**: o Termo de Outorga do **Comitê Gestor** (Edital 25.2; Manual AUXPE Seção 5 — documento cuja "data de assinatura e envio" inicia o prazo de 60 dias) e os instrumentos institucionais de repasse (TED/SIMEC, Convênio/Transfere.Gov, descentralização, AUXPE do Comitê Gestor). O sistema guarda **uma única** `painel_config.data_assinatura_termo_outorga` por rede, sem arquivo, sem número e sem distinção por IES → AUSENTE NO SISTEMA como tipo de termo; PARCIAL como data.
Prazo de desistência (Edital 25.4: 30 dias contados do envio do Termo de Outorga pela CAPES): não há coluna de "data de envio pela CAPES" (só `data_envio_capes`, que é o envio **à** CAPES) → AUSENTE NO SISTEMA.

### 1.3 Comitê Gestor e Comitê Administrativo — composição homologada

| Requisito normativo | Fonte | Implementação | Classificação | Validação |
|---|---|---|---|---|
| CG = 1 Pró-Reitor (ou equivalente) + 1 responsável de RI **por IES** | Edital 10.1; Anexo I def. 4 | `membros_comite.papel_comite` ∈ {`PRESIDENTE`, `MEMBRO_PRO_REITORIA`, `MEMBRO_RI`, `MEMBRO_EXTERNO`, `COORDENADOR_TEMA`, `REPRESENTANTE_PPG`} [DB]; índice único parcial `uq_membros_comite_ies_papel` (`comite_id`, `instituicao_id`, `papel_comite`) para `status='ativo'` e papéis `MEMBRO_PRO_REITORIA`/`MEMBRO_RI` [DB]; `validar_paridade_comite_gestor` (service) + `GET /api/governanca/{rede}/comites/paridade` | CONFORME (no máximo 1 PR e 1 RI ativos por IES) / PARCIAL (não há trava de **mínimo** — a falta de PR ou RI de uma IES só é apontada no endpoint de paridade) | [VALIDADO NO BACKEND E FRONTEND] para o máximo; [VALIDADO APENAS NO BACKEND] para o mínimo (consulta, não bloqueio) |
| Papéis `MEMBRO_EXTERNO`, `COORDENADOR_TEMA`, `REPRESENTANTE_PPG` dentro de comitê do tipo `GESTOR` | Edital 10.1 restringe a composição a PR + RI | Permitidos pelo `ck_membros_comite_papel` sem distinção de `tipo_comite` | NÃO CONSTA NA BASE NORMATIVA (para o CG) | [SEM VALIDAÇÃO] (não há regra papel × tipo de comitê) |
| Presidência pelo Pró-Reitor da coordenadora (UFG) | Edital 10.2; 17.2.1 | `MembroComiteBase.validar_presidencia_comite_gestor` (ATIVO) | CONFORME | [VALIDADO APENAS NO BACKEND] (não há índice único de `PRESIDENTE` por comitê no banco) |
| RI indicado nominalmente | FAQ III P13 | `nome_representante` NOT NULL; `email`, `cargo_institucional` | CONFORME | [VALIDADO NO BACKEND E FRONTEND] (NOT NULL + campo do formulário) |
| Proponente brasileiro nato/naturalizado ou estrangeiro com visto permanente | Edital 11.1.2 | `membros_comite.nacionalidade` (`String(64)`), `possui_visto_permanente` (bool) | PARCIAL — colunas existem, sem regra que exija `possui_visto_permanente=true` quando nacionalidade estrangeira para PR | [SEM VALIDAÇÃO] |
| Ato de criação/designação | Edital 12.1.10; Anexo I def. 23 | `comites.arquivo_ato_criacao_id`, `membros_comite.portaria_arquivo_id` (FK SET NULL) | CONFORME | [SEM VALIDAÇÃO] (opcionais) |
| Comitê Administrativo indicado pelo CG, composto por representantes das PRPG e de RI | Anexo I def. 3; Manual do Sistema 7.2.1 | `comites.tipo_comite='ADMINISTRATIVO'` [DB]; `membros_comite.indicado_por_reuniao_id` (FK `reunioes.id`) | PARCIAL — o ato de indicação é registrável, mas é **opcional** e não há regra de composição (PRPG + RI) para o CA | [SEM VALIDAÇÃO] |
| Substituição de membro e comunicação à CAPES; gestão transferida "a partir do momento em que a CAPES for formalmente comunicada" | Edital 11.2; Manual do Sistema 7.1.1 | `data_comunicacao_capes`, `data_inicio`, `data_fim`, `status`, `motivo_saida` | CONFORME (campo existe) / PARCIAL (nenhum job alerta substituição de PR sem `data_comunicacao_capes`; não há bloqueio que impeça o novo PR de gerir antes da comunicação) | [SEM VALIDAÇÃO] |
| Prestação de contas pelo gestor substituído | Edital 17.5 | Nenhum registro de prestação de contas por período de gestão | AUSENTE NO SISTEMA | — |
| Pró-Reitor não pode ser bolsista nem indicar a si próprio enquanto no cargo | Edital 17.7 | Nenhum cruzamento `membros_comite` (PR ativo) × `bolsas_mobilidade.beneficiario_id` | AUSENTE NO SISTEMA | [SEM VALIDAÇÃO] |
| Fonte única dos membros | — | Membros mantidos em **duas** fontes: `colecoes_documentos` (`colecao='membros'`, usada por `verificar_pertencimento_rede`) e `membros_comite` (relacional); callables `cadastrarMembro`/`alterarMembro`/`desativarMembro` gravam em ambas | PARCIAL (risco de divergência) | — |

### 1.4 Elegibilidade dos coordenadores — registro histórico

**Coordenador de projeto** (Anexo X, Cláusula Terceira, 9 requisitos) — tabela `projeto` + validador `ProjetoBase.validar_elegibilidade_coordenador_anexo_x` (ATIVO em `planejamento.py`; a radiografia não detalha o corpo do validador):

| Requisito do Anexo X | Campo no sistema | Classificação | Validação |
|---|---|---|---|
| I – brasileiro nato/naturalizado ou estrangeiro com visto permanente | `declaracao_nacionalidade` (bool) | CONFORME | [VALIDADO NO BACKEND E FRONTEND] (obrigatório no formulário + validador Anexo X) |
| II – título de doutor obtido no período do instrumento de seleção | `data_titulacao_doutorado` (Date) | PARCIAL — o Edital 13/2025 não fixa período de titulação para coordenador de projeto (NÃO CONSTA NA BASE NORMATIVA o período); campo opcional no formulário | [SEM VALIDAÇÃO] |
| III – vínculo empregatício permanente; não aposentado; sem vínculo temporário | `regime_vinculo` com `ck_projeto_regime_vinculo` (`IS NULL OR = 'efetivo_permanente'`) | PARCIAL — o banco aceita `NULL`; o formulário oferece `substituto`, `visitante`, `voluntario`, `temporario`, `aposentado`, que o banco rejeita com **500** | [VALIDADO APENAS NO BACKEND] (risco de 500 sem feedback) |
| (campo `aposentado` pedido pelo protocolo) | Inexistente em `projeto` (coberto indiretamente por `regime_vinculo`) | PARCIAL | — |
| IV – vinculado a PPG | `ppg_vinculado` (`String(64)`, sem FK para `tema_ppg`) | PARCIAL (`INTEGRIDADE_REFERENCIAL_AUSENTE` conceitual) | [SEM VALIDAÇÃO] |
| V – pleno gozo das faculdades mentais e saúde física | Nenhum campo | AUSENTE NO SISTEMA | — |
| VI – quite com obrigações militares | `declaracao_militar` | CONFORME | [VALIDADO NO BACKEND E FRONTEND] |
| VII – quite com obrigações eleitorais | `declaracao_eleitoral` | CONFORME | [VALIDADO NO BACKEND E FRONTEND] |
| VIII – livre de impedimento para se ausentar do país | `declaracao_sem_impedimento_saida` | CONFORME | [VALIDADO NO BACKEND E FRONTEND] |
| IX – sem restrição na Dívida Ativa/CADIN **e** adimplente com a CAPES | `declaracao_sem_restricao_cadin` + `declaracao_adimplente_capes` | CONFORME | [VALIDADO NO BACKEND E FRONTEND] |
| XXVI – não coordenar mais de um projeto no mesmo programa | Índice único `uq_projeto_coordenador_rede` (`rede_id`, `coordenador_cpf`) | PARCIAL — a unicidade é por rede; o Anexo X fala em "mesmo programa" (todas as redes do CAPES-Global) | [VALIDADO APENAS NO BACKEND] |
| Data/registro da declaração (registro histórico) | Não há data da declaração nem versão/arquivo do Termo vinculado ao projeto (somente `projeto.arquivo_id` genérico) | PARCIAL | — |
| CPF do coordenador | `coordenador_cpf` `String(14)` em texto claro (em `beneficiarios` existe `cpf_hash`) | PARCIAL (LGPD — ver Seção 6.4) | [SEM VALIDAÇÃO] de formato no banco |

**Coordenador de tema** — tabela `tema`: `coordenador`, `coordenador_id` (sem FK), `coordenador_cpf`, `coordenador_regime_vinculo` [FRONTEND], `coordenador_ppg`, `coordenador_aposentado` com `ck_tema_coordenador_aposentado` (= false) [DB], validadores `validar_vinculo_coordenador_tema` (ATIVO).
- Requisito normativo localizado: Anexo I def. 5 (indicado pelo Comitê Gestor, vinculado à coordenadora ou associada). O protocolo atribui ao "Manual Seção 7.1.1" os requisitos de vínculo permanente, não aposentado e PPG vinculado para coordenador de tema; **a Seção 7.1.1 do Manual do Sistema v2 trata apenas da composição do Comitê Gestor** → requisitos de vínculo/aposentadoria para coordenador de tema: `NÃO CONSTA NA BASE NORMATIVA`. A FAQ III P10 veda aposentado apenas como **coordenador de projeto** e bolsista.
- `coordenador_aposentado = false` [DB] e `coordenador_regime_vinculo` [FRONTEND]: NÃO CONSTA NA BASE NORMATIVA (restrição mais rigorosa que a norma; sem risco de glosa).
- Indicação do coordenador de tema pelo Comitê Gestor (ato/reunião): AUSENTE NO SISTEMA em `tema` (não há `indicado_por_reuniao_id` em `tema`; existe em `membros_comite` quando o coordenador é cadastrado como `COORDENADOR_TEMA`).
- `data_titulacao_doutorado`, `declaracao_cadin`, `adimplente_capes` para coordenador de tema: AUSENTE NO SISTEMA — e também `NÃO CONSTA NA BASE NORMATIVA` como exigência para tema (o coordenador de tema recebe AUXPE conforme Webinários 2 e 3, "AUXPE para o Coordenador do Tema"; o Termo aplicável seria o Anexo X, cujos requisitos não estão registrados em `tema`) → classificação final: PARCIAL.

| Campo pedido pelo protocolo | `projeto` | `tema` |
|---|---|---|
| `regime_vinculo` | Presente (`regime_vinculo`) | Presente (`coordenador_regime_vinculo`, só [FRONTEND]) |
| `aposentado` | Ausente (coberto por `regime_vinculo`) | Presente (`coordenador_aposentado`, [DB]) |
| `ppg_vinculado` | Presente (`ppg_vinculado`) | Presente (`coordenador_ppg`) |
| `data_titulacao_doutorado` | Presente | AUSENTE NO SISTEMA |
| `declaracao_cadin` | Presente (`declaracao_sem_restricao_cadin`) | AUSENTE NO SISTEMA |
| `adimplente_capes` | Presente (`declaracao_adimplente_capes`) | AUSENTE NO SISTEMA |

> ✓ SEÇÃO 1 CONCLUÍDA

---

## SEÇÃO 2 — CONFORMIDADE COM AS REGRAS FINANCEIRAS E PRESTAÇÃO DE CONTAS

**Fontes normativas desta seção:** Edital 6.2, 12.1.11, 12.1.12, 12.1.19, 13 (com Alteração 3 de 15/04/2026), 14, 15, 26, 28; Anexos V, VI, VII, X, XI, XII; Manual AUXPE (maio/2026) Seções 2, 3, 4 e 5; FAQ III P18–P25; Webinário 2; Portarias CAPES 132/2016, 1/2020, 289/2018, 315/2024, 8/2018, 23/2017, 248/2011.
**Fontes técnicas:** radiografia 1.1 (`orcamento`, `repasses`, `despesas`, `despesa_vedacao_checklist`, `catalogo_subrubrica_auxpe`, `catalogo_vedacao`, `devolucoes`, `rede_parametros_orcamentarios`, `contrapartidas`, `faps`, `catalogo_item_fomento_fap`, `bolsas_mobilidade`, `bolsas_cotas`, `missoes_trabalho`, `projeto`), 1.2, 2.1 (`RegistrarRepassePayload`, `RegistrarDespesaPayload`, `BolsaMobilidadeBase`, `MissaoTrabalhoBase`), 3.2, 4.2–4.4, 5.2 (variantes `orcamento`, `despesas`, `repasses`, `bolsas`, `missoes_trabalho`, `contrapartidas`, `faps`, `bolsas_cotas`, `bolsa-novo.js`, `pedido-novo.js`, `modal-contrapartida`, `modal-fap`) e 5.3.

**Três caminhos de escrita de despesa coexistem** e recebem controles distintos — este fato condiciona todas as classificações abaixo:
1. `POST /api/orcamento/{rede}/registrar-despesa` (`RegistrarDespesaPayload`, **PROTEGIDO**): aplica `vedar_capital_e_bolsa_em_custeio`, `validar_subrubrica_e_justificativa`, `validar_checklist_vedacoes`, `vedar_transferencia_mesmo_titular`.
2. `POST/PUT /api/{rede}/despesas` (`colecoes_relacionais.py`, payload `dict`, **sem schema**, **RISCO_TENANT**) — é o destino do formulário `despesas` de `cadastro-campos.js` (fallback genérico, radiografia 5.1); o campo `vedacoes_verificadas` enviado pelo formulário **não existe** no ORM `DespesaRede` (radiografia 5.3) e é descartado; o formulário não envia `repasse_id` → **422**.
3. Hook `pedido_hooks.fluxo_do_pedido` grava despesas em `colecoes_documentos` (JSONB legado) quando um pedido é aprovado (radiografia 4.2), fora das tabelas relacionais.

### 2.1 Estrutura de AUXPEs e Repasses

| Requisito normativo | Fonte | Implementação no sistema | Classificação | Validação |
|---|---|---|---|---|
| Segregação Comitê Gestor (ações institucionais) × Temas × Projetos | Edital 13.1.1, 13.1.2, 13.6; FAQ III P18 | `orcamento.nivel` (`comite_gestor`/`tema`/`projeto`) com `ck_orcamento_recurso_nivel_exclusivo` (exatamente um de `instituicao_id`/`tema_id`/`projeto_id`); `OrcamentoBase.validar_recurso_nivel_exclusivo`; idem em `missoes_trabalho` (`ck_missoes_trabalho_nivel_exclusivo`) | CONFORME | [VALIDADO NO BACKEND E FRONTEND] |
| Instrumento do Comitê Gestor: descentralização orçamentária, transferência voluntária, AUXPE ou outra modalidade | Edital 13.1.1 alterado em 15/04/2026; Manual AUXPE Seção 2 (AUXPE, TED/SIMEC, Convênio/Transfere.Gov) | `orcamento.instrumento_repasse` [DB] ∈ {`descentralizacao_orcamentaria`, `transferencia_voluntaria`, `auxpe`, `ted_simec`, `convenio_transfere_gov`, `ted`, `convenio`, `outro`}; `OrcamentoCreate.validar_instrumento_por_nivel` | CONFORME (o enum cobre todos os instrumentos da Alteração 3 e do Manual) — duplicidade `ted`/`ted_simec` e `convenio`/`convenio_transfere_gov` é `NÃO CONSTA NA BASE NORMATIVA` | [VALIDADO NO BACKEND E FRONTEND] |
| Instrumento no registro de repasse | Idem | `repasses.tipo_instrumento` [DB] aceita `auxpe`, `ted_simec`, `convenio_transfere_gov`, `descentralizacao_orcamentaria`, `ted`, `convenio`, `outro`; o **formulário** `repasses` oferece apenas `auxpe`, `ted`, `convenio` | PARCIAL (opções do formulário incompletas frente ao banco e à Alteração 3) | [VALIDADO NO BACKEND E FRONTEND] para o domínio; UX incompleta |
| 1 AUXPE por projeto com custeio, destinado ao coordenador | FAQ III P21; Webinários 2 e 3; Anexo X Cláusula Primeira-IV | `projeto.numero_auxpe` (`String(64)`) e `repasses.numero_auxpe`; **sem** `UniqueConstraint` de `numero_auxpe`; `repasses` **não tem** coluna `projeto_id` (o `RegistrarRepassePayload` recebe `projeto_id`, mas não há coluna correspondente em `repasses`) | PARCIAL | [SEM VALIDAÇÃO] (unicidade e vínculo repasse→projeto inexistentes) |
| AUXPE do coordenador de tema (recurso alocado diretamente no tema) | Webinários 2 e 3 ("AUXPE para o Coordenador do Tema") | `repasses.tema_id` (sem FK), `tema` sem `numero_auxpe` | PARCIAL | [SEM VALIDAÇÃO] |
| Cronograma de desembolso por exercício, concentrado nos 4 primeiros anos | Edital 6.2, 12.1.19; Manual do Sistema 9.1 (2026–2029) | `repasses.ano` com `ck_repasses_ano` (2026–2029) [DB]; `orcamento.exercicio` 2026–2030 [DB]; `RegistrarRepassePayload.cronograma_desembolso` e `parcelas` **sem coluna** em `repasses` | PARCIAL (ano do repasse protegido; cronograma estruturado não persistido em coluna própria) | [VALIDADO APENAS NO BACKEND] (o formulário `repasses` não limita `ano`) |
| Teto por porte agregado (≤ 200 PPGs) e teto de 4 anos | Edital 14.1–14.4 | `rede_parametros_orcamentarios.porte_agregado_limitado` com `ck_rede_param_porte_200` [DB]; `teto_anual`, `teto_total_4_anos`; `orcamento_service.calcular_teto_por_porte`; `GET /api/orcamento/{rede}/teto` | PARCIAL — **a equação do item 14.3 não foi preservada na extração `.md` do Edital** (o texto contém apenas "calculado por meio da seguinte equação: , onde …"); não é possível auditar a fórmula implementada | [VALIDADO APENAS NO BACKEND] |
| Redução de até 30% e readequação do plano | Edital 14.7, 14.8 | `percentual_reducao` com `ck_rede_param_reducao_30` [DB]; `data_readequacao`, `arquivo_readequacao_id` | CONFORME | [VALIDADO APENAS NO BACKEND] |
| Sem suplementação além do aprovado | Edital 14.6 | `RegistrarDespesaPayload.permitir_estouro` (default `False`) + `justificativa_estouro` | PARCIAL — existe uma via de "estouro" com justificativa sem lastro normativo (NÃO CONSTA NA BASE NORMATIVA a possibilidade de estouro) | [VALIDADO APENAS NO BACKEND] |
| Vedação de remanejamento entre exercícios | FAQ III P24 | `RegistrarDespesaPayload.justificativa_exercicio` (admite lançamento em exercício diverso com justificativa) | PARCIAL / risco de violação da FAQ III P24 | [VALIDADO APENAS NO BACKEND] |
| Remanejamento de manutenção de projeto só com aprovação prévia da CAPES | Anexo X Subcláusula Segunda-XVII; Portaria 8/2018 | `orcamento.permitir_remanejamento` + `autorizacao_previa_capes_numero`/`_data`/`arquivo_autorizacao_id` com `ck_orcamento_remanejamento_autorizacao` [DB]; **ausentes do `OrcamentoCreate`** (radiografia 5.3: o formulário envia os quatro campos e o schema os descarta) | PARCIAL (protegido no banco, mas inalcançável pela API de criação) | [VALIDADO APENAS NO BACKEND] |
| Histórico de repasses: `data_repasse` | — | Inexistente em `repasses` | AUSENTE NO SISTEMA | — |
| `valor_bruto` / `valor_liquido` | — | Somente `repasses.valor_repassado` | AUSENTE NO SISTEMA | — |
| `numero_ordem_bancaria` | — | Inexistente | AUSENTE NO SISTEMA | — |
| Situação do repasse | — | `repasses.situacao` [FRONTEND] (12 opções: `em_preenchimento` … `arquivado`) | NÃO CONSTA NA BASE NORMATIVA (as 12 situações não constam de nenhum documento da pasta) | [VALIDADO APENAS NO FRONTEND] |
| Prestação de contas contínua; inadimplência → Tomada de Contas Especial | Edital 28.2, 28.3 | `relatorios_prestacao_contas` (tipos `PRESTACAO_CONTAS_*`), `devolucoes` (GRU, `ck_devolucoes_valor_positivo`), cron `marcar_prestacao_pendente` (lê `colecoes_documentos.pedidos`) | PARCIAL (não há status de inadimplência/TCE por beneficiário) | [VALIDADO APENAS NO BACKEND] |
| Recursos de outras fontes na planilha do relatório anual | Edital 6.7, 6.8 | `orcamento.fonte` [FRONTEND] (`capes`, `fap`, `contrapartida_ies`, `internacional`, `outra`), `fonte_nome` | CONFORME | [VALIDADO APENAS NO FRONTEND] |

### 2.2 Execução financeira — Custeio e Missões de Trabalho

**2.2.a Itens financiáveis × opções do sistema** (select `despesas.subrubrica_codigo`, FK para `catalogo_subrubrica_auxpe.codigo`; select `missoes_trabalho`; rubricas)

| Item financiável | Fonte | Opção no sistema | Classificação |
|---|---|---|---|
| Passagens aéreas internacionais (classe econômica, tarifa promocional) | Edital 13.2; Manual AUXPE 3.1-I; Anexo V-2 | `MIS_PASSAGENS`; `missoes_trabalho.valor_passagens`; `auxilio_deslocamento` (bool) | CONFORME (classe econômica: apenas declaratória em `VED_16`) |
| Diárias internacionais | Manual AUXPE 3.1-II; Anexo V-3 (Tabela II: A US$ 180, B 260, C 310, D 370); Portaria 132/2016 Anexo | `MIS_DIARIAS_INTERNACIONAIS`; `grupo_pais_portaria_132` [DB A–D, derivado/readonly]; `valor_diaria_unitario`; `moeda_diaria`; `MissaoTrabalhoBase.validar_grupo_pais_e_teto_diaria` | CONFORME |
| Diárias nacionais para estrangeiros no Brasil (valor do Grupo B convertido no dia do pagamento) | Manual AUXPE 3.1-III; Anexo V-A; Portaria 132/2016 Art. 3º; FAQ III P12 | `MIS_DIARIAS_NACIONAIS_ESTRANGEIRO`; `tipo_fluxo='IN'` com `pais_origem` obrigatório (`ck_missoes_fluxo_pais`) | PARCIAL — não há regra explícita que imponha o Grupo B para `tipo_fluxo='IN'` nem registro da taxa do Banco Central do dia do pagamento |
| Seguro-saúde/viagem (orçamento: US$ 90 por missão; pagamento conforme Portaria 1/2020) | Edital 13.2; Anexo V-B; Manual AUXPE 3.1-IV | `MIS_SEGURO_SAUDE`; `missoes_trabalho.seguro_viagem` (bool), `valor_seguro` (`ge=0`) | PARCIAL — sem teto; vedação de seguro "cortesia" da passagem (Portaria 8/2018 Art. 13-IV) AUSENTE NO SISTEMA |
| Duração da missão 7 a 20 dias | Edital 13.2; Manual AUXPE 3.1 | `ck_missoes_trabalho_duracao_dias` (7–20) [DB] + `validar_duracao_missao` | CONFORME [VALIDADO NO BACKEND E FRONTEND] |
| ½ diária no 1º e no último dia | Manual AUXPE 3.2 ("ATENÇÃO"); Webinário 2 (10 dias = 9 diárias) | `diarias_equivalentes_auxpe` (readonly no formulário; descrição do schema: "meia diária na ida e na volta"); `validar_regras_auxpe_missao` (ATIVO) | CONFORME quanto à existência do cálculo automático; a radiografia não detalha se o backend recalcula ou apenas confere o valor enviado → [VALIDADO NO BACKEND E FRONTEND] com ressalva |
| Beneficiário da missão do CG: somente membros do Comitê Gestor/Administrativo | Manual AUXPE 3.2 ("ATENÇÃO"); Edital 13.1.1-I | `missoes_trabalho.membro_comite_id` (FK `membros_comite.id`); `validar_beneficiario_e_membro_comite` (ATIVO) | CONFORME [VALIDADO APENAS NO BACKEND] (no formulário `membro_comite_id` é texto livre opcional) |
| Vedação de missão nacional com recurso CAPES | FAQ III P25 | `vedar_missao_nacional_com_recurso_capes` + `ck_missoes_fluxo_pais` (destino ≠ Brasil para `OUT`) | CONFORME [VALIDADO NO BACKEND E FRONTEND] |
| Vedação de acúmulo com diária de outra fonte | Portaria 132/2016 Art. 1º §§ 1º e 2º | `recebe_diaria_outra_fonte` com `ck_missoes_sem_diaria_outra_fonte` (= false) [DB] | CONFORME — o formulário oferece "sim", que gera **500** (risco de UX) |
| Vedação de remarcação de passagem e excesso de bagagem | Manual AUXPE 3.2 ("ATENÇÃO") | Nenhuma subrubrica/campo/validação | AUSENTE NO SISTEMA [SEM VALIDAÇÃO] |
| Missão vedada em férias/licença; afastamento formal com ônus CAPES | Portaria 8/2018 Art. 13 §1º | Nenhum campo de afastamento | AUSENTE NO SISTEMA |
| Um mesmo membro: no máximo 1 missão por ano ou em anos consecutivos (exceto coordenador) | Portaria 8/2018 Art. 9º-III (CF-14) | Nenhuma contagem por `membro_comite_id`/`membro_nome` | AUSENTE NO SISTEMA |
| Flexibilização entre itens da missão dentro do total; diárias como teto | Portaria 8/2018 (Seção da missão, §§ 5º–7º) | `valor_total` livre | CONFORME (não há trava indevida) |
| Serviços de terceiros PJ — locação de máquinas e equipamentos (justificada) | Manual AUXPE 3.2.1.1 | `PJ_LOCACAO_MAQUINAS` + `justificativa_necessidade` obrigatória (frontend `obrigatorioQuando` + `validar_subrubrica_e_justificativa`) | CONFORME no caminho 1; [VALIDADO APENAS NO FRONTEND] no caminho 2 |
| PJ — tradução e revisão de textos | Manual AUXPE 3.2.1.2 | `PJ_TRADUCAO_REVISAO` | CONFORME (sem campo de vínculo a "entrega" — ver vedação 13) |
| PJ — apoio técnico especializado | Manual AUXPE 3.2.1.3 | `PJ_APOIO_TECNICO` | CONFORME |
| PJ — comunicação e divulgação | Manual AUXPE 3.2.1.4 | `PJ_COMUNICACAO_DIVULGACAO` | CONFORME |
| PJ — interpretação e tradução simultânea | Manual AUXPE 3.2.1.5 | `PJ_INTERPRETACAO_SIMULTANEA` | CONFORME |
| PF — tradução e revisão textual | Manual AUXPE 3.2.2.1 | `PF_TRADUCAO_REVISAO` | CONFORME |
| PF — serviços técnicos especializados pontuais | Manual AUXPE 3.2.2.2 | `PF_TECNICO_PONTUAL` | CONFORME |
| Materiais de consumo gráficos e técnicos | Manual AUXPE 3.2.3.1 | `MC_GRAFICOS_TECNICOS` | CONFORME |
| Evento — PJ: passagens de palestrantes | Manual AUXPE 3.2.4 I-a | `EV_PJ_PASSAGENS_PALESTRANTE` | CONFORME |
| Evento — PJ: hospedagem, locomoção e alimentação de palestrantes (pagos ao estabelecimento) | Manual AUXPE 3.2.4 I-b | `EV_PJ_HOSPEDAGEM_PALESTRANTE` | PARCIAL (locomoção urbana e alimentação não nomeadas; "pago diretamente ao estabelecimento" não verificável — `favorecido_tipo_documento` aceita CPF) |
| Evento — PJ: revisão e publicação de anais | Manual AUXPE 3.2.4 I-c | `EV_PJ_ANAIS` | CONFORME |
| Evento — PJ: material de divulgação do evento | Manual AUXPE 3.2.4 I-d | `EV_PJ_MATERIAL_DIVULGACAO` | CONFORME |
| Evento — PJ: locação/montagem de estrutura | Manual AUXPE 3.2.4 I-e | `EV_PJ_ESTRUTURA` | CONFORME |
| Evento — PJ: locação de equipamentos (computadores, projetor, telões) | Manual AUXPE 3.2.4 I-f | `EV_PJ_EQUIPAMENTOS` (+ justificativa obrigatória) | CONFORME |
| Evento — PJ: serviços de TI | Manual AUXPE 3.2.4 I-g | `EV_PJ_TI` | CONFORME |
| Evento — PJ: registro (filmagem, fotografia) | Manual AUXPE 3.2.4 I-h | `EV_PJ_REGISTRO` | CONFORME |
| Evento — PJ: tradução simultânea e Libras | Manual AUXPE 3.2.4 I-i | `EV_PJ_TRADUCAO_LIBRAS` | CONFORME |
| Evento — PJ: serviços administrativos de organização e logística | Manual AUXPE 3.2.4 I-j (CF-05) | `EV_PJ_ADMIN_LOGISTICA` | CONFORME (com a tensão CF-05) |
| Evento — PJ: coffee break | Manual AUXPE 3.2.4 I-k (CF-06) | `EV_PJ_COFFEE_BREAK` (+ justificativa obrigatória) | CONFORME |
| Evento — PJ: brinquedoteca (crianças até 12 anos incompletos, demanda identificada) | Manual AUXPE 3.2.4 I-l | `EV_PJ_BRINQUEDOTECA` (+ justificativa obrigatória) | CONFORME (a condição "demanda previamente identificada" fica na justificativa textual) |
| Evento — PF: tradução simultânea e Libras (pago ao tradutor) | Manual AUXPE 3.2.4 II-a | `EV_PF_TRADUCAO_LIBRAS` | CONFORME |
| Evento — PF: serviços administrativos de organização e logística | Manual AUXPE 3.2.4 II-b | `EV_PF_ADMIN_LOGISTICA` | CONFORME |
| Manutenção de projetos (referência BRL 10.000/ano/projeto) | Edital 13.1.2-III; Anexo V-C | Rubrica `manutencao_projetos` (`despesas.rubrica` [DB]; `orcamento.rubrica` [FRONTEND]) | CONFORME |
| Rubrica `acoes_institucionais` | Edital 13.1.1-II; `pedido-itens.js` | `despesas.rubrica` [DB] aceita; o formulário `orcamento` **não oferece** `acoes_institucionais` (oferece `missoes_trabalho`, `manutencao_projetos`, `bolsas`) | PARCIAL (incoerência entre envelope `orcamento` e `despesas`) |
| Rubrica `bolsas` no envelope `orcamento` | Edital 13.3, 13.4, 13.6 | `orcamento.rubrica` aceita `bolsas`; `orcamento.natureza_despesa` [DB] aceita `bolsas` | CONFORME (bolsas são planejadas no envelope; pagas pela CAPES diretamente — Edital 26.2) |
| Organização do item "Material de consumo" além de gráficos/técnicos | Manual AUXPE 3.2.3 ("desde que não se caracterizem como despesas administrativas ordinárias") | Apenas `MC_GRAFICOS_TECNICOS` | CONFORME (lista positiva restritiva) |

**2.2.b Meio de pagamento — Cartão BB Pesquisa/CAPES** (Manual AUXPE Seções 2 e 4; CF-07)

| Regra | Implementação | Classificação | Validação |
|---|---|---|---|
| Função crédito; vedado débito | `despesas.meio_pagamento_auxpe` [DB] ∈ {`CARTAO_CREDITO`, `SAQUE_TAA_BB`, `BOLETO_GRU_TAA`, `BOLETO_GRU_CAIXA`, `TED_TAA_BB`, `cartao_pesquisador_credito`, `saque_bb_autorizado`, `gru_devolucao`, `ted_convenio`} — **não existe opção "débito"** | CONFORME (débito impossível de registrar). Os 4 códigos minúsculos legados duplicam os maiúsculos: NÃO CONSTA NA BASE NORMATIVA | [VALIDADO NO BACKEND E FRONTEND] |
| Saque em espécie: até R$ 1.000,00 por saque, até 5 saques/dia, até R$ 40.000,00/mês, apenas em TAA do BB | `ck_despesas_saque_limite` (valor ≤ 1.000 para `SAQUE_TAA_BB`/`saque_bb_autorizado`) [DB] | PARCIAL — limite por operação CONFORME; limites diário (5 saques) e mensal (R$ 40.000) AUSENTE NO SISTEMA | [VALIDADO APENAS NO BACKEND] por operação; [SEM VALIDAÇÃO] agregada |
| Boletos/títulos/GRU Simples em TAA: até R$ 20.000/dia e R$ 120.000/mês | `ck_despesas_ted_limite` (valor ≤ 20.000 para `TED_TAA_BB`, `BOLETO_GRU_TAA`, `ted_convenio`) [DB] | PARCIAL — limite por operação aplicado como se fosse diário; limite mensal AUSENTE | [VALIDADO APENAS NO BACKEND] |
| Boletos/GRU em caixa de agência: sem limite | `BOLETO_GRU_CAIXA` sem restrição | CONFORME | — |
| TED somente em TAA, até R$ 20.000/dia | Idem acima (por operação) | PARCIAL (agregado diário AUSENTE) | [VALIDADO APENAS NO BACKEND] |
| Vedada transferência para conta do mesmo titular | `RegistrarDespesaPayload.vedar_transferencia_mesmo_titular` (usa `titular_conta_documento`) | CONFORME no caminho 1; AUSENTE no caminho 2 (`dict` sem validador) | [VALIDADO APENAS NO BACKEND] |
| Saque Visa/Plus no exterior; uso no exterior exige habilitação prévia pela CGOFI | Nenhuma opção de saque no exterior; nenhum registro de habilitação | AUSENTE NO SISTEMA | — |
| Conversão de despesa em moeda estrangeira pela taxa do dólar turismo do BB no dia | `despesas` não possui `moeda`/`taxa_conversao` | AUSENTE NO SISTEMA | — |
| Controle mensal e contestação em até 90 dias | Nenhum campo de contestação | AUSENTE NO SISTEMA (Baixa) | — |
| Campo redundante `despesas.forma_pagamento` (texto livre, exigido no `RegistrarDespesaPayload`) | Coexiste com `meio_pagamento_auxpe` | NÃO CONSTA NA BASE NORMATIVA (redundância) | [SEM VALIDAÇÃO] |
| Valor da despesa positivo | `despesas.valor` `Numeric(14,2)` sem `CheckConstraint valor > 0`; `RegistrarDespesaPayload.valor: float` sem `ge`/`gt` | AUSENTE NO SISTEMA | [SEM VALIDAÇÃO] |

### 2.3 Execução financeira — Bolsas no Exterior

Tabela `bolsas_mobilidade` (todas as modalidades); constraints `ck_bolsas_modalidade`, `ck_bolsas_modalidade_fluxo`, `ck_bolsas_duracao_modalidade`, `ck_bolsas_status`, `ck_bolsas_duracao_acumulada_36`, `ck_bolsas_fracionamento_*`, `ck_bolsas_mobilidade_ano` (2026–2030); validadores `validar_duracao_modalidade`, `calcular_valor_total_anexos_vi_vii`, `validar_renovacao_36_meses`, `calcular_intersticio`, `validar_retorno_60_dias` (todos ATIVOS). Formulários: variante `bolsas` (`cadastro-campos.js`) e modal `bolsa-novo.js`.

**2.3.a Duração por modalidade**

| Modalidade | Norma (Edital 13.3) | Banco | Formulário `bolsas` | Modal `bolsa-novo.js` | Classificação |
|---|---|---|---|---|---|
| Doutorado Sanduíche Exterior | 4 a 9 meses | `duracao_meses BETWEEN 4 AND 9` (aceita `NULL`) | `duracao_meses` condicional | Select `vigência` 0,5 a 12 meses para qualquer modalidade → valores fora da faixa geram **500** | PARCIAL — [VALIDADO APENAS NO BACKEND] (aceita `NULL`; UI permite valores inválidos) |
| Professor Visitante Sênior | 2 a 10 meses | `BETWEEN 2 AND 10` | idem | idem | PARCIAL — idem |
| Professor Visitante Júnior | 2 a 10 meses | `BETWEEN 2 AND 10` | idem | idem | PARCIAL — idem |
| Capacitação de Curta Duração | 15 dias a 3 meses; vedada capacitação linguística (Anexo I def. 2) | `duracao_dias BETWEEN 15 AND 90` (aceita `NULL`); `BolsaMobilidadeBase.duracao_dias ge=15` | `duracao_dias` condicional | O modal envia vigência em meses (0,5…), não `duracao_dias` | PARCIAL — duração protegida; **vedação de capacitação linguística AUSENTE NO SISTEMA** (sem campo de finalidade/área) |
| Códigos legados `DOUTORADO_SANDUICHE`, `PROFESSOR_VISITANTE_OUT`, `CAPACITACAO_CURTA` | — | aceitos pelo `ck_bolsas_modalidade` | não oferecidos | — | NÃO CONSTA NA BASE NORMATIVA (`PROFESSOR_VISITANTE_OUT` não distingue Sênior/Júnior) |

**2.3.b Benefícios e valores** (Portaria 1/2020 Anexos I–IV; Portaria 315/2024; Anexo VI)

| Benefício | Valores normativos (extraídos da pasta) | Campo no sistema | Classificação |
|---|---|---|---|
| Mensalidade | Portaria 1/2020 Anexo I Tabela 1: PV Sênior US$ 2.300 (€ 2.300; £ 1.900); PV Júnior US$ 2.100 (€ 2.100; £ 1.700); linha agrupando Doutorado Pleno/Doutorado Sanduíche/Mestrado/Capacitação US$ 1.300 (€ 1.300; £ 1.300) — a extração `.md` agrupa linhas da tabela, o que impõe ressalva de leitura | `valor_mensalidade` (`Numeric(14,2)`, `ge=0`) e `valor_mensal` (redundante) | PARCIAL — não há catálogo de valores por modalidade/moeda; valor digitado livremente; **divergência sistema × portaria não verificável** porque o sistema não armazena o valor normativo |
| Auxílio deslocamento | Portaria 1/2020 Anexo II Tabela 1 (US$): África 1.300; América Central 1.260; América do Norte 1.260; América do Sul 550; Ásia 1.730; Europa 1.050 (€ 950; £ 850); Oceania 2.240. Até 10 meses: parcela única; acima de 10 meses: 2 parcelas de 70% (Art. 3º-II) | `valor_auxilio_deslocamento` | PARCIAL — sem tabela por região; sem regra de parcelamento; sem perda do benefício para viagem com mais de 30 dias de antecedência (Anexo XI Cláusula Quarta-IV) |
| Auxílio instalação | Portaria 1/2020 Anexo III Tabela 1: PV Sênior US$ 2.300; PV Júnior US$ 2.100; demais modalidades da linha agrupada US$ 1.300 (mesma ressalva de leitura) | `valor_auxilio_instalacao` | PARCIAL — idem |
| Seguro-saúde | Portaria 1/2020 Anexo IV Tabela 1: solteiro US$ 90; 1 dependente US$ 120; 2 dependentes US$ 150 | `valor_seguro_saude` | PARCIAL — sem tabela; apólice em 30 dias da chegada (Anexo XI Subcláusula Segunda-IX) AUSENTE NO SISTEMA como prazo (existe apenas `documentos.tipo='apolice_seguro'` com `prazo` livre) |
| Adicional localidade | Portaria 315/2024 Anexo I: US$ 400; € 400; £ 400; CAN 452; A$ 507; ¥ 45.812; SEK 3.610; DKK 3.000; NOK 3.250; CHF 500 — pago mensalmente, mantido até o fim mesmo se a cidade sair da lista (Art. 3º); cidades no Anexo II | `is_cidade_alto_custo` (bool), `valor_adicional_localidade` | PARCIAL — sem catálogo de cidades do Anexo II nem de valores por moeda |
| Adicional dependente (mensalidade, deslocamento, instalação, seguro) | Portaria 1/2020 Art. 3º-VI e Anexos III-Tabela 3, IV, V | Inexistente | AUSENTE NO SISTEMA |
| Moeda por país de destino | Portaria 1/2020 Art. 5º | `moeda` (`String(8)`, default `BRL`), `taxa_conversao` | PARCIAL — sem regra país→moeda; default `BRL` é incorreto para bolsa no exterior |
| Valor total da concessão | Anexo VI (tabela de referência **para cálculo do orçamento**, câmbio R$ 6,59) | `valor_total_concessao` (readonly) calculado por `calcular_valor_total_anexos_vi_vii` | PARCIAL — o nome do validador indica uso das tabelas dos Anexos VI/VII, que o próprio Anexo VI (item 1) e o Anexo VII (item 1) restringem ao **cálculo do orçamento**; o valor efetivo da concessão é o da Portaria 1/2020 → risco de divergência entre valor registrado e valor concedido |
| Devolução de meia mensalidade se retornar até o 15º dia do mês | Portaria 289/2018 Art. 19 parágrafo único | Inexistente | AUSENTE NO SISTEMA (Baixa) |

**2.3.c Datas, retorno e interstício**

| Campo / requisito | Fonte normativa | Campo no sistema | Classificação | Validação |
|---|---|---|---|---|
| `data_inicio_bolsa` | Anexo XI Cl. 3ª-VII | `data_inicio` | CONFORME | [SEM VALIDAÇÃO] de coerência com vigência da rede |
| `data_fim_bolsa` | Anexo XI Cl. 3ª-VII; Edital 13.4 | `data_fim` | CONFORME | [SEM VALIDAÇÃO] (não há `data_fim ≤ painel_config.periodo_fim`) |
| `data_retorno_previsto` (= `data_fim` + 60 dias ou fim antecipado das atividades) | Anexo XI Subcláusula Segunda-XXIII; Portaria 289/2018 Art. 95 | Inexistente como coluna | AUSENTE NO SISTEMA | — |
| `data_retorno_efetivo` | Portaria 289/2018 Art. 96-I-a (comprovante de retorno) | `data_retorno_brasil` (coluna única, sem distinção previsto/efetivo) | PARCIAL | — |
| `prazo_retorno_60_dias` | Anexo XI XXIII; Portaria 289/2018 Art. 95 | Validador `validar_retorno_60_dias` (ATIVO) | PARCIAL — regra existe no backend; não há coluna de status do prazo | [VALIDADO APENAS NO BACKEND] |
| Alerta de inadimplência de retorno | Portaria 289/2018 Art. 95 §4º; Edital 28.3 | Job `prazos_da_bolsa` lê **`colecoes_documentos` (`bolsas`)**, não a tabela relacional `bolsas_mobilidade` (radiografia 4.3 e 3.4); job `monitoramento_prazos_capes` lê `bolsas_mobilidade` (janelas 30/15/7 dias de "termos de bolsa") | PARCIAL — o alerta de retorno/interstício opera sobre a base legada (split-brain); não existe status `inadimplente` em `ck_bolsas_status` | [VALIDADO APENAS NO BACKEND] |
| Interstício = período igual ao tempo de financiamento, contado da chegada ao Brasil | Anexo XI XXIII–XXIV; Portaria 289/2018 itens 45–46 | `intersticio_inicio`, `intersticio_fim` (readonly) por `calcular_intersticio`; status `em_intersticio` | CONFORME | [VALIDADO NO BACKEND E FRONTEND] |
| Adiamento de interstício autorizado pela CAPES | Portaria 289/2018 Art. 94 | Inexistente | AUSENTE NO SISTEMA (Baixa) | — |
| Prestação de contas de chegada (30 dias) e de retorno (60 dias; documentos: comprovante de retorno, relatório final, contatos, certidão de movimentos migratórios) | Portaria 289/2018 Arts. 21, 22, 96 | `documentos.etapa` ∈ {`chegada`, `retorno`, `intersticio`…} e `documentos.tipo` ∈ {`comprovante_chegada`, `comprovante_retorno`, `relatorio_final`, `certidao_movimentos_migratorios`…}, `prazo` livre | PARCIAL — tipos existem; prazos não são calculados; `vinculo_id` sem FK para a bolsa | [VALIDADO APENAS NO FRONTEND] (rota `dict`) |
| Não acumulação de bolsas | Anexo XI XVII; Portaria 1/2020 Art. 6º; Portaria 23/2017 Art. 3º-I | `declaracao_nao_acumulacao` (NOT NULL default false) | PARCIAL — declaração registrada; nenhum cruzamento entre bolsas do mesmo beneficiário | [VALIDADO NO BACKEND E FRONTEND] para a declaração |
| Limite 48 meses de doutorado (soma de mensalidades de qualquer agência) | Portaria 23/2017 Arts. 1º–2º | Inexistente | AUSENTE NO SISTEMA (Baixa) | — |
| PV Júnior: até 10 anos de doutoramento; PV Sênior: mais de 10 anos; vínculo empregatício e PPG da proposta | Anexo I defs. 31 e 33; Portaria 289/2018 | `beneficiarios` não possui data de titulação; `regime_vinculo` [FRONTEND] | AUSENTE NO SISTEMA (data de doutoramento) | [SEM VALIDAÇÃO] |
| Pró-Reitor e coordenador não podem ser bolsistas do próprio projeto; sem nepotismo | Edital 17.7; Anexo X XVIII-c, XXV; Portaria 8/2018 Art. 9º-I | `declaracao_ausencia_parentesco` existe no ORM, mas **não existe no `BolsaMobilidadeCreate`** (radiografia 5.3) → o valor enviado pelo formulário é descartado e o banco grava sempre `false` | AUSENTE NO SISTEMA (efetivamente) | [SEM VALIDAÇÃO] |
| Suspensão por licença parental | Portaria 248/2011 (prorrogação até 4 meses por parto, sem suspensão de pagamento); Lei 15.124/2025 (A14) | Status `suspensa_licenca_parental`; colunas `data_suspensao`, `data_retomada`, `motivo_suspensao` — **ausentes do `BolsaMobilidadeCreate`** (radiografia 5.3) | PARCIAL (colunas inalcançáveis na criação) | [VALIDADO APENAS NO FRONTEND] |
| Rascunho de indicação | — | `bolsa-novo.js:379` envia `status='rascunho'`, rejeitado por `ck_bolsas_status` → **500** | NÃO CONSTA NA BASE NORMATIVA (status) e falha técnica | — |
| Origem do registro | — | `origem_registro` ∈ {`SISTEMA_PEDIDOS`, `MANUAL_EXTERNO`} [DB] | NÃO CONSTA NA BASE NORMATIVA (controle interno legítimo) | [VALIDADO NO BACKEND E FRONTEND] |

### 2.4 Execução financeira — Bolsas no Brasil

| Regra | Fonte | Implementação | Classificação | Validação |
|---|---|---|---|---|
| Professor Visitante no Brasil: até 12 meses | Edital 13.4-I | `duracao_meses BETWEEN 0.5 AND 12` [DB]; Anexo VII item 3 (≤ 15 dias = 0,5) | CONFORME | [VALIDADO APENAS NO BACKEND] (aceita `NULL`) |
| PVB fracionável em até 3 períodos ao longo de um ano | Edital 13.4-I | `qtd_periodos_fracionamento BETWEEN 1 AND 3` e `= 1` para não-PVB [DB]; `validar_fracionamento_pvb` | CONFORME quanto à contagem; PARCIAL quanto às datas — não há tabela de períodos (início/fim de cada estadia) nem verificação de que os períodos caibam em um ano | [VALIDADO NO BACKEND E FRONTEND] (contagem) |
| PVB fracionado: apenas 1 auxílio deslocamento e instalação; mensalidades só nos períodos de efetiva permanência | Edital 13.4-I | Nenhuma regra sobre `valor_auxilio_*` quando `qtd_periodos_fracionamento > 1` | AUSENTE NO SISTEMA | [SEM VALIDAÇÃO] |
| Jovem Talento: 6 a 12 meses, renovável até 36 meses dentro da vigência da Rede | Edital 13.4-II | `BETWEEN 6 AND 12` [DB]; `duracao_acumulada_meses ≤ 36` [DB]; `bolsa_origem_id` (autorreferência, [SEM_PROTEÇÃO]); `validar_renovacao_36_meses` | PARCIAL — `duracao_acumulada_meses` é **digitado** no formulário (não readonly), não derivado da cadeia `bolsa_origem_id`; limite "dentro da vigência da Rede" AUSENTE | [VALIDADO NO BACKEND E FRONTEND] (teto de 36) |
| Pós-doutorado com experiência no exterior: 6 a 12 meses, renovável até 36 | Edital 13.4-III | Idem | PARCIAL — idem | idem |
| Doutorado Sanduíche no Brasil: 6 a 10 meses dentro da duração da Rede | Edital 13.4-IV | `BETWEEN 6 AND 10` [DB] | CONFORME (duração); AUSENTE (limite da vigência da Rede) | [VALIDADO APENAS NO BACKEND] |
| Histórico de períodos anteriores e alerta ao ultrapassar 36 meses | Edital 13.4-II/III | `bolsa_origem_id` + constraint de 36 meses (bloqueio, não alerta prévio) | PARCIAL | [VALIDADO APENAS NO BACKEND] |
| Requisitos do bolsista estrangeiro (maior de 18 anos; residir fora do Brasil; aluno de IES estrangeira para DS Brasil; graduação concluída; não ter iniciado curso no Brasil no mesmo nível) | Anexo XII (Eligibility I–VII) | `beneficiarios.pais_residencia`, `data_nascimento`, `instituicao_exterior` (sem regras) | PARCIAL | [SEM VALIDAÇÃO] |
| Retorno ao país de origem em até 60 dias | Anexo XII (XIII/XIV) | Coluna nomeada `data_retorno_brasil` (semântica inadequada para fluxo `IN`) | PARCIAL | [VALIDADO APENAS NO BACKEND] |
| Perda de deslocamento/instalação se viajar com mais de 60 dias de antecedência | Anexo XII | Inexistente | AUSENTE NO SISTEMA | — |
| Auxílio instalação no Brasil (R$ 2.200) só para quem reside no exterior | Portaria 1/2020 Art. 3º §2º e Anexo III Tabela 2 | Sem regra | AUSENTE NO SISTEMA | — |
| Valores Brasil (Portaria 1/2020): mensalidade PV R$ 14.000; Jovem Talento R$ 8.000; Pós-doutorado R$ 4.100; linha agrupada Doutorado Pleno/Doutorado Sanduíche R$ 2.200; deslocamento destino Brasil por região (África 5.190; Am. Central 5.050; Am. do Norte 5.050; Am. do Sul 2.200; Ásia 6.910; Europa 4.190; Oceania 8.970); seguro R$ 400 | Portaria 1/2020 Anexos I–IV; Anexo VII cita também Portaria 33/2023 (A5 — ausente) | Campos de valor livres | PARCIAL — divergência não verificável (sem catálogo); valores de Pós-doutorado/DS Brasil posteriores (Portaria 33/2023) não auditáveis | [SEM VALIDAÇÃO] |
| Cotas de bolsas planejadas | Manual do Sistema 9.1.3, 9.2.3 | `bolsas_cotas.modalidade` texto livre [SEM_PROTEÇÃO], `destino` [FRONTEND] | PARCIAL | [SEM VALIDAÇÃO] (modalidade fora do domínio de `ck_bolsas_modalidade`) |

### 2.5 Auditoria das 19 Vedações e Nepotismo

**Divergência estrutural:** o checklist do sistema (`despesas.vedacoes_verificadas`, opções `VED_01` a `VED_19`, FK `despesa_vedacao_checklist.vedacao_codigo → catalogo_vedacao.codigo`) **não reproduz** o rol de 19 vedações do Manual AUXPE 3.2.4 nem o rol do protocolo. Rótulos do sistema (radiografia 5.2, variante `despesas`): VED_01 salários/remuneração de pessoal com vínculo; VED_02 pró-labore/gratificações/horas extras; VED_03 parentes até 3º grau; VED_04 taxas administrativas/overhead; VED_05 capital/material permanente; VED_06 obras/reformas; VED_07 imóveis, terrenos ou veículos; VED_08 manutenção rotineira ou serviços contínuos; VED_09 tributos, multas, juros, tarifas bancárias; VED_10 publicidade não vinculada/brindes; VED_11 bebidas alcoólicas, tabaco ou confraternização; VED_12 água/energia/telefone/internet/condomínio; VED_13 material de consumo rotineiro de escritório/limpeza/copa; VED_14 transferência a terceiros/subcontratação integral; VED_15 fora da vigência ou antes da liberação; VED_16 classe executiva/primeira classe; VED_17 duplicidade de diárias/passagens/auxílio-moradia; VED_18 comprovação fiscal idônea e cotação; VED_19 acordo com o plano de trabalho aprovado.
Itens do sistema sem lastro literal na pasta: VED_07 (veículos), VED_11 (bebidas alcoólicas e tabaco), VED_14 (subcontratação integral), VED_18 (cotação/comprovação fiscal — dependeria da Portaria 59/2013, A1) → `NÃO CONSTA NA BASE NORMATIVA`. O checklist é **declaratório** e só é validado no caminho 1 (`validar_checklist_vedacoes`); no caminho 2 o campo é descartado.

| # (protocolo) | Vedação | Fonte normativa | Mecanismo no sistema | Classificação | Risco normativo |
|---:|---|---|---|---|---|
| 1 | Despesas de capital (bens permanentes, obras, instalações) | Edital 13.5-I/II; Manual AUXPE 3.2.4 I–II; Anexo I def. 7; Portaria 8/2018 Art. 19-I/II | `ck_despesas_tipo` (`custeio`/`devolucao`) [DB] impede categoria "capital"; `vedar_capital_e_bolsa_em_custeio` (caminho 1); lista positiva `subrubrica_codigo` (sem item de bem permanente); VED_05, VED_06 | PARCIAL — [VALIDADO NO BACKEND E FRONTEND] no caminho 1; no caminho 2 `subrubrica_codigo` é anulável e um bem permanente lançado como `custeio` não é detectado | Glosa de despesa de capital lançada como custeio |
| 2 | Pró-labore/remuneração a quem tem vínculo profissional ativo com a IES/IP contemplada | Edital 13.5-III; Manual AUXPE 3.2.4 III; Portaria 8/2018 Art. 19-III/VI | VED_01, VED_02 (declaratórios); `favorecido_documento`/`favorecido_tipo_documento` sem cruzamento com membros/servidores | PARCIAL — [VALIDADO APENAS NO BACKEND] (declaração, caminho 1) | Pagamento a servidor/docente da própria IES |
| 3 | Remuneração de palestras, conferências, workshops | Manual AUXPE 3.2.4 IV | Nenhum item do checklist; lista positiva não contém honorário de palestrante | [SEM VALIDAÇÃO] (proteção indireta apenas quando `subrubrica_codigo` é exigido) | Pagamento de cachê lançado como `PF_TECNICO_PONTUAL` |
| 4 | Tuition fees / bench fees a parceiras estrangeiras | Edital 13.5-IV; Manual AUXPE 3.2.4 V | Nenhum item do checklist; nenhuma subrubrica | [SEM VALIDAÇÃO] | Glosa |
| 5 | Taxas de inscrição em eventos | Edital 13.5-VII; Manual AUXPE 3.2.4 VI | Nenhum item do checklist | [SEM VALIDAÇÃO] | Glosa (comum em missões a congressos — Edital 13.1.2-II) |
| 6 | Pessoal técnico e administrativo de rotina | Manual AUXPE 3.2.4 VII; Manual AUXPE 3.2 ("ATENÇÃO" — apoio administrativo) | VED_01 (parcial) | PARCIAL — [VALIDADO APENAS NO BACKEND] | Contratação continuada mascarada como `EV_PF_ADMIN_LOGISTICA` (CF-05) |
| 7 | Manutenção institucional / material de expediente (contrapartida obrigatória) | Edital 13.5-V; Manual AUXPE 3.2.4 VIII; Portaria 8/2018 Art. 19-V | VED_12, VED_13; contrapartida `VI_MANUTENCAO_INSTITUCIONAL` | PARCIAL — [VALIDADO APENAS NO BACKEND] | Glosa |
| 8 | Cursos de idiomas / capacitação linguística (distinto da contrapartida de compartilhamento linguístico) | Edital 13.5-VI; Manual AUXPE 3.2.4 IX; Anexo I def. 2 | Nenhum item do checklist; contrapartida `V_COMPARTILHAMENTO_IDIOMAS` existe (distinta); nenhuma trava em bolsa de Capacitação | [SEM VALIDAÇÃO] | Despesa ou bolsa de capacitação linguística |
| 9 | Crachás, pastas, certificados, ornamentação, coquetéis, jantares | Edital 13.5-VII; Manual AUXPE 3.2.4 X; Portaria 8/2018 Art. 19-IV | VED_11 cobre apenas "bebidas alcoólicas, tabaco ou confraternização"; `EV_PJ_MATERIAL_DIVULGACAO` pode absorver pastas/crachás | [SEM VALIDAÇÃO] (para crachás, pastas, certificados, ornamentação) / PARCIAL (coquetel) | Glosa |
| 10 | Solenidades, festividades, buffet comemorativo | Manual AUXPE 3.2.4 XI | VED_11 (parcial) | PARCIAL — [VALIDADO APENAS NO BACKEND] | Glosa; confusão com `EV_PJ_COFFEE_BREAK` (CF-06) |
| 11 | Assinaturas e anuidades (contrapartida institucional) | Manual AUXPE 3.2.4 XII | Nenhum item do checklist; contrapartida `VII_ASSINATURAS_ANUIDADES` existe | [SEM VALIDAÇÃO] (na despesa) | Glosa |
| 12 | Locação de computadores/impressoras de rotina (contrapartida institucional) | Manual AUXPE 3.2.4 XIII | `PJ_LOCACAO_MAQUINAS` exige justificativa; contrapartida `VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS` | PARCIAL — [VALIDADO NO BACKEND E FRONTEND] (justificativa) no caminho 1 | Locação rotineira justificada genericamente |
| 13 | Tradução/revisão contínua ou institucional não vinculada a entrega da Rede | Manual AUXPE 3.2.4 XIV | VED_08 ("serviços contínuos"); `PJ_TRADUCAO_REVISAO`/`PF_TRADUCAO_REVISAO` sem campo de entrega/produto vinculado | PARCIAL — [VALIDADO APENAS NO BACKEND] | Glosa |
| 14 | Apoio técnico que substitua atividade permanente ou configure vínculo continuado | Manual AUXPE 3.2.4 XV | VED_08; `PF_TECNICO_PONTUAL` sem controle de recorrência por favorecido | PARCIAL — [VALIDADO APENAS NO BACKEND] | Vínculo trabalhista/continuado |
| 15 | Divulgação promocional genérica; brindes, ornamentação | Manual AUXPE 3.2.4 XVI | VED_10 | PARCIAL — [VALIDADO APENAS NO BACKEND] | Glosa |
| 16 | Atividades sociais ou turísticas | Manual AUXPE 3.2.4 XVII | Nenhum item do checklist | [SEM VALIDAÇÃO] | Glosa |
| 17 | Pagamento de bolsa com recurso de custeio | Manual AUXPE 3.2.4 XVIII | `ck_despesas_rubrica` não admite `bolsas` [DB]; `vedar_capital_e_bolsa_em_custeio` | CONFORME — [VALIDADO NO BACKEND E FRONTEND] | — |
| 18 | Taxas bancárias, multas, juros, correção monetária | Manual AUXPE 3.2.4 XIX; Portaria 8/2018 Art. 19-VIII | VED_09 | PARCIAL — [VALIDADO APENAS NO BACKEND] | Glosa |
| 19 | Despesa não prevista no plano de trabalho aprovado | Anexo X Subcláusula Segunda-XV/XVI; Manual AUXPE 3.2.4 (caput: "devidamente justificadas no plano de trabalho"); Edital 26.1 (Plano de Trabalho Anual) — **o rol de 19 do Manual não contém este item** (o protocolo funde os incisos I e II do Manual e acrescenta este) | VED_19 (declaratório); `despesas.orcamento_id` FK `RESTRICT` para envelope; não existe entidade "Plano de Trabalho Anual" (A10) | PARCIAL — [VALIDADO APENAS NO BACKEND] | Despesa fora do plano |
| — | Taxas de gerenciamento/administração de recursos | Manual AUXPE 3.2 ("ATENÇÃO"); Portaria 8/2018 Art. 19-VII | VED_04 | PARCIAL — [VALIDADO APENAS NO BACKEND] | Glosa |
| — | Remarcação de passagem / excesso de bagagem | Manual AUXPE 3.2 ("ATENÇÃO") | Nenhum | [SEM VALIDAÇÃO] | Glosa em missões |
| N | **Nepotismo** — contratar cônjuge, companheiro ou parente até 3º grau, ou adquirir de empresa em que sejam sócios; indicar parente como bolsista | Manual AUXPE 3.2.4 ("Atenção"); Anexo X Subcláusula Segunda-XVIII-c e XXV; Decreto 7.203/2010 e Súmula Vinculante 13 (A17) | `despesas.declaracao_ausencia_parentesco` (NOT NULL default false; obrigatório no formulário; **sem CheckConstraint** exigindo `true`); VED_03; `missoes_trabalho.declaracao_ausencia_parentesco` (presente no schema); `bolsas_mobilidade.declaracao_ausencia_parentesco` **descartado pelo schema** (2.3.c); nenhuma verificação de quadro societário de PJ | PARCIAL — despesas [VALIDADO APENAS NO FRONTEND]; bolsas [SEM VALIDAÇÃO]; sócios de PJ AUSENTE NO SISTEMA | Nepotismo não rastreável na prestação de contas |

### 2.6 Contrapartidas Institucionais e Adesão de FAPs

| Requisito | Fonte | Implementação | Classificação | Validação |
|---|---|---|---|---|
| a) Temas internacionais nas atividades letivas | Edital 12.1.12-a | `I_ATIVIDADES_LETIVAS_INT` [DB]; modal: `temas_internacionais_letivas` | CONFORME | [VALIDADO NO BACKEND E FRONTEND] |
| b) Páginas dos PPGs em outros idiomas | Edital 12.1.12-b | `II_PAGINAS_PPG_IDIOMAS`; tabela `comunicacao_ppgs` | CONFORME | idem |
| c) Treinamento e capacitação para internacionalização | Edital 12.1.12-c | `III_TREINAMENTO_CAPACITACAO` | CONFORME | idem |
| d) Apoio e acolhimento a visitantes | Edital 12.1.12-d | `IV_ACOLHIMENTO_VISITANTES`; tabela `acolhimento_iah` | CONFORME | idem |
| e) Compartilhamento das iniciativas de capacitação linguística | Edital 12.1.12-e | `V_COMPARTILHAMENTO_IDIOMAS` | CONFORME | idem |
| Contrapartida obrigatória: manutenção institucional | Edital 13.5-V; Manual AUXPE 3.2.4 VIII | `VI_MANUTENCAO_INSTITUCIONAL` (variante `contrapartidas`); **não oferecida no `modal-contrapartida`** (5 opções) | PARCIAL | [VALIDADO NO BACKEND E FRONTEND] no domínio; UX incompleta |
| Contrapartida institucional: assinaturas e anuidades | Manual AUXPE 3.2.4 XII | `VII_ASSINATURAS_ANUIDADES` (idem) | PARCIAL | idem |
| Contrapartida institucional: locação de equipamentos rotineiros | Manual AUXPE 3.2.4 XIII | `VIII_LOCACAO_EQUIPAMENTOS_ROTINEIROS` (idem) | PARCIAL | idem |
| Garantir as contrapartidas ofertadas | Anexo VIII 2.3-IX | `contrapartidas.status` ∈ {`ofertada`, `em_execucao`, `cumprida`, `nao_cumprida`} [DB]; `obrigatoria`; `comprovacao`; `arquivo_id`; `GET …/contrapartidas/cobertura` e `…/resumo-gaia` | CONFORME | [VALIDADO NO BACKEND E FRONTEND] |
| Exercício 2026–2030 | — | Banco `BETWEEN 2026 AND 2030`; `modal-contrapartida` e `ContrapartidaCreate` aceitam 2000–2100 → **500** | PARCIAL | [VALIDADO APENAS NO BACKEND] (risco de 500) |
| FAP: financiamento de custeio repassado direto à IES (mobilidade nacional, seminários internos, bolsas de apoio administrativo, outros) | Edital 15.1; Webinário 2 | `faps.itens_fomentados` [FRONTEND] ∈ {`MOBILIDADE_NACIONAL`, `SEMINARIOS_INTERNOS_REDE`, `BOLSAS_APOIO_ADMINISTRATIVO`, `OUTROS`}; `catalogo_item_fomento_fap`; `modal-fap` usa texto livre separado por vírgula | CONFORME (variante) / PARCIAL (modal) | [VALIDADO APENAS NO FRONTEND] |
| Formalização CAPES–FAP por ACT e Plano de Trabalho | Edital 15.3 | Colunas `numero_act`, `data_assinatura_act`, `vigencia_act_inicio`, `vigencia_act_fim`, `arquivo_act_id`, `arquivo_plano_trabalho_id` existem no ORM, mas **não existem no `FapCreate`** (radiografia 5.3) → descartadas; `relatorios.js:786` espera `data_fim_act`/`vigencia_fim`/`data_vencimento_act` e o backend devolve `vigencia_act_fim` (radiografia 7.5) | PARCIAL (acompanhamento de ACT inalcançável pela API; job `monitoramento_prazos_capes` verifica ACTs que não podem ser preenchidos) | [SEM VALIDAÇÃO] |
| Status da FAP | — | `negociacao`/`vigente`/`encerrado` [DB] | CONFORME | [VALIDADO NO BACKEND E FRONTEND] |
| Execução FAP (valores estimado, repassado, executado) | Webinário 2 ("A CAPES realizará o acompanhamento dessa execução") | `valor_estimado`, `valor_repassado`, `valor_executado` | CONFORME | [SEM VALIDAÇÃO] (sem `executado ≤ repassado`) |
| Exercício FAP | — | Banco 2026–2030; modal/schema 2000–2100 → **500** | PARCIAL | [VALIDADO APENAS NO BACKEND] |

> ✓ SEÇÃO 2 CONCLUÍDA

---

## SEÇÃO 3 — SUFICIÊNCIA E NECESSIDADE DOS DADOS DOS FORMULÁRIOS E CAMPOS

**Fontes técnicas:** radiografia 1.1, 1.3, 1.4, 5.1, 5.2 (55 formulários/variantes: 46 variantes de `cadastro-campos.js` + `bolsa-novo.js` + `pedido-novo.js` + 7 modais/formulários avulsos), 5.3 e 7.2–7.5.
**Convenção:** "Descartado" = campo enviado pelo formulário que não existe no schema Pydantic e/ou no ORM (radiografia 5.3) e, portanto, **não é persistido**. Campos remanescentes da fase de proposta são assinalados como "(proposta)".

### 3.1 e 3.2 Testes de Necessidade (excesso/redundância) e de Suficiência (omissão) por formulário

| # | Formulário / variante | Teste de Necessidade — campos sem lastro, redundantes ou de proposta | Teste de Suficiência — atributos exigidos para a execução e ausentes / descartados |
|---:|---|---|---|
| 1 | `orcamento` | `tipo_recurso_auxpe` (`custeio_auxpe`/`bolsas`/`ted_convenio`) redundante com `natureza_despesa` e `instrumento_repasse` → NÃO CONSTA NA BASE NORMATIVA; `papel` (Coordenadora/Associada) redundante com `diagnostico_ies.is_coordenadora`; `coordenador` texto livre redundante com `projeto.coordenador`/`tema.coordenador`; `solicitado` (proposta — mantido por servir à redução de até 30%, Edital 14.7) | Rubrica `acoes_institucionais` (Edital 13.1.1-II) AUSENTE nas opções; nº do instrumento (TED/convênio/AUXPE) AUSENTE; data de empenho AUSENTE; **descartados**: `permitir_remanejamento`, `autorizacao_previa_capes_numero`, `autorizacao_previa_capes_data`, `arquivo_autorizacao_id` (Anexo X XVII) |
| 2 | `temas` | `coordenadores` (lista JSONB) + `coordenador` + `coordenador_id` (triplicidade de fonte); `coordenador_regime_vinculo`/`coordenador_aposentado` → NÃO CONSTA NA BASE NORMATIVA para tema (Seção 1.4) | Ato de indicação do coordenador pelo Comitê Gestor (Anexo I def. 5) AUSENTE; nº do AUXPE do tema AUSENTE; `ies_participantes` sem vínculo com `diagnostico_ies` |
| 3 | `plano_acao_pei` | (proposta — documento obrigatório de inscrição, Alteração 2 item 20.3-II); útil na execução para a Dimensão 1 | `arquivo` enviado em vez de `arquivo_id` → anexo **descartado**; edição dispara `PUT …/pei/{id}` inexistente (**405**); sem ano de referência do acompanhamento (só `ano_inicio`/`ano_fim` de vigência) |
| 4 | `governanca_ies` | `ppgs_nota_5/6/7` (proposta — itens 4.6/4.7 do Edital, composição) | **Descartados**: `unidade_ri_arquivo_id`, `centro_linguistico_arquivo_id`, `recursos_arquivo_id` (comprovação da Dimensão 1) |
| 5 | `dimensoes` | `fonte_auto` texto livre [SEM_PROTEÇÃO]; `label`/`nome` redundantes | Opções de `marco_ano_avaliacao` no formulário: só `ano_2_intermediario` e `ano_5_final` (banco aceita também `ano_1` e `ano_3`) → relatórios anuais de 1º e 3º ano (Edital 27.3-I) sem marcação; evidência (`arquivo_id`) opcional |
| 6 | `dimensoes_baseline` | Tabela legada `dimensao_baseline` (`label`, `vals` ARRAY de inteiros, `ordem`) sem dimensão nem ano → redundante com `dimensao_baseline_item` → NÃO CONSTA NA BASE NORMATIVA no formato | Ano de referência, dimensão e subdimensão AUSENTES (existem apenas em `dimensao_baseline_item`, sem formulário próprio) |
| 7 | `diagnostico` | (proposta — Edital 12.1.2); `status` (`rascunho`/`enviado`/`validado`) e `data_envio` (texto) da fase de inscrição sem utilidade na execução | **Descartados**: `ppgs[].programas_institucionais`, `ppgs[].outros_programas_institucionais` (necessários ao controle de sombreamento do Edital 4.7.4 durante a execução), `ppgs_temas`; edição dispara rota inexistente (**404**) |
| 8 | `diagnostico_swot` | Matriz SWOT: lastro parcial no Anexo I def. 8 ("pontos fortes, desafios e oportunidades") — sem exigência de formato SWOT → NÃO CONSTA NA BASE NORMATIVA no formato | Leitura relacional × gravação JSONB (split-brain, radiografia 7.5-5) |
| 9 | `cotutelas_dupla_titulacao` | — | Data e vigência do acordo de cotutela AUSENTES (somente `ano_referencia`) |
| 10 | `bancas_internacionais` | — | — (campos suficientes para Dimensão 2) |
| 11 | `producoes_impacto_sociedade` | Redundante com `producoes_intelectuais` (`categoria='IMPACTO_SOCIEDADE'`, `is_destaque_impacto`) — duas fontes para os "destaques de impacto" (Anexo II 2.4.2) | **Descartados**: `arquivo_id`, `detalhes` |
| 12 | `convenios` (`acordos_cooperacao`) | — | **Descartados**: `qtd_alunos_beneficiados`, `tipo_titulacao`; `tipo_parceria` (obrigatório no ORM) não é campo do formulário (derivado por `mapear_checkbox_nao_academico`) |
| 13 | `diagnostico_mobilidade` | (proposta — baseline 2017–2024, Anexo II 2.3.2-c); necessário como linha de base | `modalidade` texto livre [SEM_PROTEÇÃO] — impede comparação com `bolsas_mobilidade.modalidade` |
| 14 | `curriculo_internacional` / `disciplina` | — | — |
| 15 | `curriculo_internacional` / `curso` | — | — |
| 16 | `curriculo_internacional` / `evento` | — | **Descartado**: `is_seminario_anual_rede` → o seminário anual obrigatório (Edital 7.3) não é rastreável |
| 17 | `presencas_internacionais` | — | — |
| 18 | `setor_nao_academico` | — | **Descartado**: `eixos_atuacao` (eixos do Edital 2.2-III e Anexo III Dim. 7) |
| 19 | `producao_cientifica` | — | **Descartado**: `texto_credito_capes` (Portaria 206/2018) |
| 20 | `beneficiarios` | `ordem`, `origem`, `criado_por_pedido`, `cadastro_completo` (controles internos) → NÃO CONSTA NA BASE NORMATIVA; `cpf` em claro coexistindo com `cpf_hash` | Procurador (Anexo XI Subcláusula Segunda-II/III) AUSENTE; endereço profissional e telefone (Anexo XI XXV–XXVI) AUSENTES; data de doutoramento (Anexo I defs. 31/33) AUSENTE |
| 21 | `bolsas` | `valor_mensal` redundante com `valor_mensalidade`; `origem_registro` (controle interno) | Ver Seção 2.3/2.4; **descartados**: `data_suspensao`, `data_retomada`, `motivo_suspensao`, `declaracao_ausencia_parentesco` |
| 22 | `missoes_trabalho` | `nivel` (descartado, derivável); `auxilio_deslocamento`/`seguro_viagem` booleanos redundantes com `valor_passagens`/`valor_seguro` | Afastamento formal (Portaria 8/2018 Art. 13 §1º), comprovante de embarque e relatório da missão AUSENTES |
| 23 | `propriedade_intelectual` | — | — (cobre Edital 29.3-I a VI) |
| 24 | `comunicacao` | — | **Descartado**: `ies` (o ORM usa `instituicao_id`, que o formulário não envia) → ação de comunicação sem IES |
| 25 | `comunicacao_ppgs` | — | Select `nota` sem `A` (coerente com FAQ III P15) |
| 26 | `riscos` | — | Gravação por `dict` (sem `RiscoInstitucionalCreate`, cujos validadores são órfãos) |
| 27 | `bolsas_cotas` | `alocacao_tema`/`tema` texto livre duplicados | `modalidade` livre sem domínio |
| 28 | `editais_internos` | — | — (cobre Edital 16.1-I a IV e 16.2) |
| 29 | `documentos` | — | `arquivo` em vez de `arquivo_id` → anexo **descartado**; `vinculo_id` sem FK |
| 30 | `relatorios` | — | `tipo_relatorio` `PRESTACAO_CONTAS_ANUAL`/`_FINAL` rejeitado pelo schema (**422**); `data_envio`, `protocolo_sei`, `percentual_metas_cumpridas`, `justificativa_nao_execucao`, `parecer_capes`, `pendencias` sem coluna no ORM (dependem do JSONB `conteudo`) |
| 31 | `termos` | `assinatura_dirigente_maximo`/`assinatura_pro_reitor` sem significado para tipos `outorga_*` | Ver Seção 1.2 (nomes dos signatários, valor, unicidade, termo do Comitê Gestor) |
| 32 | `despesas` | `tema`, `ies`, `pedido_id` texto livre redundantes com `tema_id`, `instituicao_id`, `orcamento_id` | `repasse_id` ausente no formulário (**422**); **descartado**: `vedacoes_verificadas`; moeda/câmbio AUSENTES |
| 33 | `repasses` | `situacao` (12 opções sem lastro) | `data_repasse`, `numero_ordem_bancaria`, vigência e prazo de prestação de contas AUSENTES no formulário |
| 34 | `contrapartidas` | — | — |
| 35 | `faps` | — | **Descartados**: `numero_act`, `data_assinatura_act`, `vigencia_act_inicio`, `vigencia_act_fim`, `arquivo_act_id`, `arquivo_plano_trabalho_id`, `arquivo_id`, `tema_id` |
| 36 | `reunioes` | — | `participantes` JSONB indocumentado (sem verificação de quórum/composição) |
| 37 | `plano_governanca_rede` | (proposta — Edital 12.1.9 a 12.1.18) | **Descartados**: `organograma_deliberativo`, `politica_distribuicao_recursos`, `diretrizes_inclusao_assimetrias`, `plano_comunicacao_difusao`, `gestao_riscos_mitigacao`, `contrapartidas_institucionais`, `ano_vigencia`, `arquivo_id` (8 de 8 campos do formulário) → formulário inoperante |
| 38 | `projetos` | — | Requisito V do Anexo X (saúde) AUSENTE; ver Seção 1.4 |
| 39 | `planos` | `tema` enviado em vez de `tema_nome` | **Descartados**: `meta_1_ano`, `valor_atingido_1_ano`, `meta_3_ano`, `valor_atingido_3_ano`, `arquivo_id` → metas dos relatórios anuais de 1º e 3º ano não persistem |
| 40 | `compartilhamento_infraestrutura` | — | — |
| 41 | `projetos_cooperacao` | — | — |
| 42 | `redes_internacionais` | — | — |
| 43 | `visibilidade_internacional` | `papel_participacao` texto livre [SEM_PROTEÇÃO] | **Descartado**: `categoria_participante` (categorias do Anexo III Dim. 2) |
| 44 | `acolhimento_iah` | `dados_extras` JSONB "pega-tudo" | **Descartado**: `qtd_atendidos_internacional` |
| 45 | `marcos_governanca` | — | — (`data_limite_capes` readonly calculada) |
| 46 | `tema_ppg` | (proposta — elegibilidade de PPG: nota, situação, sombreamento, IDH-M) — `idhm_municipio`/`idhm_ate_0699` necessários ao Anexo II 3.1.2 | Edição dispara `PUT` inexistente (**405**) |
| 47 | `bolsa-novo.js` | Select de vigência único (0,5–12) para todas as modalidades | **Descartado**: `anexos` (5 documentos do exterior: plano de trabalho, carta de aceite, apólice, autorização de afastamento, Termo Anexo XI; 3 do Brasil) → documentos de implementação perdidos; `status='rascunho'` → **500** |
| 48 | `pedido-novo.js` | — | `POST/PUT /api/{rede}/pedidos` inexistentes (**404/405**); na missão, `anexos` **descartado** |
| 49 | `modal-contrapartida` | — | Opções VI, VII e VIII ausentes; `exercicio` 2000–2100 (**500** fora de 2026–2030) |
| 50 | `modal-fap` | `itens_fomentados` como texto separado por vírgula | Campos de ACT ausentes; `exercicio` 2000–2100 (**500**) |
| 51 | `cgp-form` (indicação externa) | Cargo `outro` → NÃO CONSTA NA BASE NORMATIVA para o CG (Edital 10.1) | Grava só em `colecoes_documentos` (`solicitacoes_comite_gestor`), sem vínculo com `membros_comite`; rota pública sem autenticação |
| 52 | `md-form-dados` | — | — |
| 53 | `mb-form` | `funcao_rede` `representante_ppg` (sem lastro como função de comitê) | Nacionalidade/visto permanente do PR (Edital 11.1.2) não coletados neste formulário |
| 54 | `sp-painel` (suporte) | Operacional (sem lastro normativo; legítimo) | Endpoint inexistente (**404**) |
| 55 | `form-login-admin` / `pl-login-form` | Operacional | — |

### 3.3 Eixos obrigatórios de filtragem e desagregação

Legenda: ✔ coluna existe; ✔* existe sem FK/sem domínio no banco (`INTEGRIDADE_REFERENCIAL_AUSENTE` ou `[FRONTEND]`); ✖ inexistente; (N) anulável. "Funcional" considera a aplicação dos filtros globais `ies`/`tema_id`/`ano` nos `GET` (radiografia 7.4).

| Entidade | IES | Tema | Ano / Período | PPG | Comprovação (FK `arquivos`) | Observação funcional |
|---|---|---|---|---|---|---|
| `eventos_iah` | ✔* `instituicao_id` | ✔* `tema_id` (N) | ✔ `ano` (N) | ✖ | ✔ | — |
| `presencas_estrangeiros` | ✔* | ✔* (N) | ✔ `ano` (N) | ✔* `ppg_id` (N) | ✔ | — |
| `projetos_cooperacao_academica` | ✔* | ✔* (N) | ✔ `ano`, `ano_inicio` (N) | ✔* (N) | ✔ | — |
| `acordos_cooperacao` | ✔* | ✔* (N) | ✔ `ano` (N) | ✔* (N) | ✔ | `GET …/parcerias` filtra `ies`/`tema_id`/`ano` só em Python |
| `cotutelas_dupla_titulacao` | ✔* (N) | ✔* (N) | ✔ `ano_referencia` (N) | ✔* | ✔ | — |
| `bancas_internacionais` | ✔* (N) | ✔* (N) | ✔ `ano` (N) | ✔* | ✔ | — |
| `redes_internacionais` | ✔* | ✔* (N) | ✔ `ano` (N) | ✔* (N) | ✔ `evidencia_arquivo_id` | — |
| `visibilidade_internacional` | ✔* | ✔* (N) | ✔ `ano` (N) | ✔* (N) | ✔ `evidencia_arquivo_id` | — |
| `disciplinas_ioc` | ✔* (N) | ✔* (N) | ✔ `ano_letivo` + `semestre` | ✔* | ✔ | Média de 4 períodos: `GET …/disciplinas/media-matriculados` |
| `iniciativas_ioc` | ✔* | ✔* (N) | ✔ `ano` (N) | ✔ (N) | ✔ | — |
| `plano_acao_pei` | ✔* `ies` | ✖ | ✔ `ano_inicio`/`ano_fim` (vigência, não ano de referência) | ✖ | ✔ (anexo descartado — 3.1 #3) | `GET …/pei` ignora `tema_id`; `ies`/`ano` em Python |
| `governanca_ies` | ✔* `ies` | ✖ | ✔ `ano` (N) | ✖ | ✔ (3 FKs, descartadas na criação) | — |
| `comites` | ✖ | ✖ | ✔ `ano_vigencia` (N) | ✖ | ✔ | `GET …/comites` ignora `tema_id` |
| `membros_comite` | ✔ `instituicao_id` (sem FK) | ✔* (N) | ✔ `data_inicio`/`data_fim` | ✔* (N) | ✔ `portaria_arquivo_id` | — |
| `plano_governanca` | ✖ (nível rede) | ✖ | ✔ `ano_vigencia` (N) | ✖ | ✔ | — |
| `marcos_governanca` | ✔ `ies` (N, sem FK) | ✔* (N) | ✔ `data_limite_capes` | ✖ | ✔ `arquivo_comprobatorio_id` | `GET …/marcos` filtra tudo em Python |
| `acoes_comunicacao` | ✔ (N) | ✔* (N) | ✔ `ano` (N) | ✖ | ✔ | IES descartada no formulário (3.1 #24) |
| `compartilhamento_infraestrutura` | ✔* cedente + beneficiária | ✔* (N) | ✔ `ano` (N) | ✖ | ✔ `evidencia_arquivo_id` | — |
| `parceiros_nao_academicos` | ✔* | ✔* (NOT NULL) | ✔ `ano` (N) | ✖ | ✔ | `GET …/setor-nao-academico` filtra em Python |
| `producoes_impacto_sociedade` | ✔* | ✔* (N) | ✔ `ano` (N) | ✖ | ✔ (descartado na criação) | — |
| `dimensao_indicador` | ✔* `ies` (N) | ✔* (N) | ✔ `periodo_referencia` (texto livre), `marco_ano_avaliacao` | ✔ `ppg` texto | ✔ | Período em texto impede série histórica numérica |
| `dimensao_baseline_item` | ✔ `ies` (NOT NULL) | ✖ | ✔ `ano_referencia` 2017–2024 [DB] | ✖ | ✔ | Sem formulário próprio |
| `dimensao_baseline` | ✔ `ies` | ✖ | ✖ | ✖ | ✖ | Legado |
| `diagnostico_mobilidade` | ✔* | ✔* (N) | ✔ `ano_referencia` 2017–2024 [DB] | ✖ | ✔ | — |
| `bolsas_mobilidade` | ✔* | ✔* (N) | ✔ `ano` 2026–2030 [DB] | ✔* (N) | ✔ | — |
| `missoes_trabalho` | ✔* (nível CG) | ✔* (nível tema) | ✔ `ano` 2026–2030 [DB] | ✖ | ✔ | Nível exclusivo [DB] impede desagregar missão de tema por IES do beneficiário |
| `riscos` | ✔* (N) | ✔* (N) | ✔ `ano_referencia` (N) | ✖ | ✔ (RESTRICT) | — |
| `reunioes` | ✔ `ies` (N) | ✔* (N) | ✔ `ano` (N) | ✖ | ✔ | — |
| `termos` | ✔ `ies` (N) | ✔* (N) | ✔ `ano` (N) | ✖ | ✔ | — |
| `despesas` | ✔ `ies` + `instituicao_id` (duplicados) | ✔ `tema` + `tema_id` (duplicados) | ✔ `exercicio` 2026–2030 [DB] | ✖ | ✔ (RESTRICT) | — |
| `repasses` | ✔ `ies` (N) | ✔* (N) | ✔ `ano` 2026–2029 [DB] | ✖ | ✔ | — |
| `comunicacao_ppgs` | ✔* | ✔ (N) | ✔ `ano` (N) | ✔* `ppg` | ✔ | — |
| `acolhimento_iah` | ✔ `ies` + `instituicao_id` (duplicados) | ✔* (N) | ✔ `ano` (N) | ✖ | ✔ (RESTRICT) | — |
| `propriedade_intelectual` | ✔ `ies` (N) | ✔* (N) | ✔ `ano` (N) | ✖ | ✔ | — |
| `documentos` | ✔ `ies` (N) | ✔ (N) | ✔ `ano` (N) | ✖ | ✔ (anexo descartado) | — |
| `editais_internos` | ✔* `ies_emissora` | ✔ (N) | ✔ `ano` (N) | ✖ | ✔ (2 FKs) | — |
| `bolsas_cotas` | ✔ `ies` (N) | ✔ `tema` texto | ✔ `ano` (N) | ✖ | ✔ | — |
| `beneficiarios` | ✔ `ies` texto | ✔* (N) | ✔ `ano` (N) | ✔ `ppg` texto | ✔ | Dados pessoais (LGPD) |
| `diagnostico_swot` | ✖ | ✖ | ✔ `ano_referencia` (N) | ✖ | ✖ | Sem IES: SWOT único por rede |
| `orcamento` | ✔ `ies` + `instituicao_id` | ✔ `tema` + `tema_id` | ✔ `exercicio` 2026–2030 [DB] | ✖ | ✔ | `GET /api/rede/{rede}/orcamentos` filtra em Python |
| `contrapartidas` | ✔ `ies` (NOT NULL) | ✔* (N) | ✔ `exercicio` [DB] | ✖ | ✔ | — |
| `faps` | ✔* `ies_beneficiaria` | ✔* (N, descartado) | ✔ `exercicio` [DB] | ✖ | ✔ (3 FKs, descartadas) | — |
| `devolucoes` | ✔ `ies` (N) | ✔* (N) | ✔ `exercicio` (NOT NULL) | ✖ | ✔ (RESTRICT) | Sem formulário próprio |
| `producoes_intelectuais` | ✔* | ✔* (NOT NULL) | ✔ `ano` (N) + `fase_projeto` | ✔* (N) | ✔ | — |
| `diagnostico_ies` | ✔ `ies` | ✖ | ✖ (somente `periodos_apurados` texto) | ✖ | ✖ | `GET /api/diagnostico/{rede}` ignora `tema_id` |
| `projeto` | ✔* `ies_executora` | ✔* `tema_id` (NOT NULL) | ✔ `vigencia_inicio/fim` | ✔ `ppg_vinculado` texto | ✔ | — |
| `tema` | ✔ `ies_participantes` (array texto) | — | ✔ `ano_referencia` (N) | ✔ `coordenador_ppg` texto | ✔ | `GET …/temas` ignora `ano` |
| `plano_acao` | ✔* `ies` (N) | ✔ `tema_nome` (texto, chave diferente de `tema_id`) | ✔ metas por ano (1, 2, 3, 5) — 1 e 3 descartadas | ✖ | ✔ (descartado) | Chave de tema inconsistente com as demais tabelas |
| `tema_ppg` | ✔* `ies` | ✔ `tema_nome` | ✔ `quadrienio_referencia` texto | ✔ `codigo_ppg` | ✔ | `GET …/tema_ppgs` ignora `ano` |
| `relatorios_prestacao_contas` | ✔* `ies` (N) | ✔* (N) | ✔ `ano_referencia` (N) | ✖ | ✔ | `GET /api/relatorios/{rede}` filtra `ies`/`tema_id` em Python |
| `diagnostico_bloco_status` | ✔ `ies` | ✖ | ✖ | ✖ | ✖ | Controle de preenchimento da proposta |

Tabelas sem eixos por natureza (fora do escopo deste teste, listadas para completude): `arquivos`, `auditoria_mutacao`, `auditoria_acesso_dados`, `painel_config`, `rede_parametros_orcamentarios`, `catalogo_subrubrica_auxpe`, `catalogo_vedacao`, `despesa_vedacao_checklist`, `catalogo_item_fomento_fap`, `catalogo_idhm_municipio`, `catalogo_politica_publica`, `catalogo_grande_area_capes`, `usuarios`.

**Achados transversais do eixo:**
1. **IES**: nenhuma tabela possui FK para `diagnostico_ies`; o domínio é aplicado só no frontend (select dinâmico). Seis tabelas têm a IES em **duas colunas** (`ies` e `instituicao_id`).
2. **Tema**: três chaves diferentes (`tema_id`, `tema` texto, `tema_nome`), nenhuma com FK; impossível garantir consistência após renomear um tema (a rota de exclusão de tema é por `tema_nome`).
3. **Ano**: anulável na maioria das tabelas de execução; apenas `bolsas_mobilidade`, `missoes_trabalho`, `despesas`, `orcamento`, `contrapartidas`, `faps`, `repasses` têm faixa no banco. `dimensao_indicador.periodo_referencia` é texto livre.
4. **PPG**: ausente em entidades de mobilidade de missões, comunicação, despesas, PI e eventos; onde existe é texto sem FK para `tema_ppg`.
5. **Comprovação**: FK presente em quase todas as tabelas; em 8 formulários o anexo é **descartado** (3.1 #3, #4, #11, #29, #35, #39, #47, #48).

### 3.4 JSONB indocumentados (`SCHEMA_JSONB_INDOCUMENTADO` — radiografia 1.4)

| # | Tabela.coluna | Conteúdo inferível (routers/documentos) | Proposta |
|---:|---|---|---|
| J1 | `reunioes.participantes` | Lista de participantes da reunião (formulário: tipo `lista`); necessária para comprovar a 1ª reunião do CG (Edital 25.3) e a composição do CG/CA | **Migrar para tabela relacional** `reuniao_participantes` (`reuniao_id` FK, `membro_comite_id` FK anulável, `nome`, `instituicao_id`, `papel`, `presente` bool) |
| J2 | `acolhimento_iah.dados_extras` | Campos livres absorvidos por `_aplicar_payload` (sem schema) | Eliminar: mapear `qtd_atendidos_internacional` (já existe coluna) e rejeitar chaves desconhecidas (`extra='forbid'`) |
| J3 | `plano_acao_pei.alinhamento_pdi` | Dados de alinhamento ao PDI (Edital 2.2-II; Alteração 2 item 20.3-II) | Schema: `{"pdi_vigencia_inicio": int, "pdi_vigencia_fim": int, "objetivos_pdi_relacionados": [str], "pagina_pdi": str}` |
| J4 | `plano_acao_pei.anuencia` | Registro formal de "de acordo" | Schema: `{"responsavel_nome": str, "cargo": str, "data": date, "arquivo_id": uuid}` |
| J5 | `plano_acao_pei.pdi_referencia` | Vigência e link do PDI | Fundir com J3 em colunas `pdi_inicio`, `pdi_fim`, `pdi_link` |
| J6 | `orcamento.missao_parametros` | Parâmetros de missão (`OrcamentoCreate`) — Anexo V (grupo de país, nº de diárias, passagem estimada, seguro USD 90, câmbio R$ 6,00) | Schema: `{"qtd_missoes": int, "grupo_pais": "A, B, C ou D", "qtd_dias": int (7–20), "valor_passagem": decimal, "valor_seguro_usd": decimal, "cambio": decimal}` |
| J7 | `painel_config.tecnico_capes` | Contato do técnico CAPES | Colunas `tecnico_capes_nome`, `tecnico_capes_email` |
| J8 | `diagnostico_ies.anuencia_proposta` | (proposta) anuência da IES à proposta (Edital 20.3-I — ofício) | Migrar para `documentos` (`tipo='oficio_autoridade_maxima'`) e manter JSONB somente leitura histórica |
| J9 | `diagnostico_ies.apoio_fap` | (proposta) carta de apoio da FAP (Edital 15.2) | Migrar para `faps` (status `negociacao`) + `documentos` (`carta_apoio_fap`) |
| J10 | `diagnostico_ies.contrapartidas` | (proposta) contrapartidas ofertadas (Edital 12.1.12) | Migrar para `contrapartidas` (status `ofertada`) |
| J11 | `diagnostico_ies.cotutela_dupla_titulacao` | (proposta) baseline de cotutelas 2017–2024 (Anexo II 2.3.2-d) | Migrar para `cotutelas_dupla_titulacao` com `ano_referencia` ≤ 2024 ou para `dimensao_baseline_item` (dimensão 3) |
| J12 | `diagnostico_ies.curriculo_lingua_estrangeira` | (proposta) média de 4 períodos de disciplinas/discentes (FAQ III P26) | Migrar para `dimensao_baseline_item` (dimensão 3, subdimensões `disciplinas_le_media`, `discentes_le_media`) |
| J13 | `diagnostico_ies.dirigente_maximo` | Nome/cargo do reitor (signatário dos Anexos VIII/IX) | Colunas `dirigente_nome`, `dirigente_cargo`, `dirigente_inicio_mandato` (e reutilização em `termos`) |
| J14 | `diagnostico_ies.instrumento_repasse` | Instrumento escolhido para o CG (Manual AUXPE Seção 2) | Migrar para `orcamento.instrumento_repasse` (nível `comite_gestor`) / `repasses.tipo_instrumento` |
| J15 | `diagnostico_ies.integracao_sociedade_civil` | (proposta) iniciativas com setor não acadêmico (Anexo II 2.3.2-i) | Migrar para `parceiros_nao_academicos` |
| J16 | `diagnostico_ies.outras_redes` | (proposta) redes internacionais | Migrar para `redes_internacionais` |
| J17 | `diagnostico_ies.pdi` | Dados do PDI | Fundir com J3/J5 em `plano_acao_pei` |
| J18 | `colecoes_documentos.dados` (sem ORM) | Documento JSONB legado (coleções mapeadas na radiografia 3.4 e 4.2–4.4: `membros`, `solicitacoes_comite_gestor`, `notificacoes`, `config`, `usuarios`, `pedidos`, `despesas`, `orcamento`, `bolsas`, `chamados`, `receitas`, `producao_cientifica`, `diagnosticos_comparativos`, `beneficiarios`, `diagnostico_swot`, `relatorios`, `repasses`, `setor_nao_academico`, `diagnostico`, `governanca_ies`, `plataforma_execucoes`, `cambio`, `comunicacao`, `convenios`, `comunicacao_ppgs`, `painel`, `coletores`) | Concluir migração (script `migrar_colecoes_para_relacional.py`) e tornar a tabela somente leitura; prioridade para `membros` (autorização), `bolsas` (alertas de retorno) e `pedidos`/`despesas` (prestação de contas) |

> ✓ SEÇÃO 3 CONCLUÍDA

---

## SEÇÃO 4 — ADEQUAÇÃO DO MONITORAMENTO DAS 7 DIMENSÕES (ANEXO III) E EVOLUÇÃO DO BASELINE (ANEXO II)

**Fontes normativas:** Anexo III (7 Dimensões); Anexo II itens 2.3.2 (a–j), 2.4.1, 2.4.2, 3.1.2; Edital 7.3, 12.1.8, 27.3, 27.4; Manual AUXPE Seção 6; FAQ III P26 e P28; Manual do Sistema v2 Seções 6.2.7–6.2.9 e 8 (indicadores qualitativos/quantitativos); Webinário 3; Portaria 206/2018.
**Fontes técnicas:** radiografia 1.1 (tabelas das dimensões, `dimensao_indicador`, `dimensao_baseline_item`, `dimensao_baseline`), 1.6 (8 views analíticas), 3.1 (endpoints de `indicadores`, `curriculo`, `producoes`, `cooperacao`, `casa`, `mobilidade`, `impacto`), 4.4 (coletor `dimensoes_calcular.py`), 6 (cards e gráficos) e 7.9.
**Limitação:** o formulário oficial de indicadores de evolução (Edital 27.4) e o baseline aprovado da GAIA não estão na pasta (A9, A11); a auditoria verifica a capacidade estrutural do sistema, não os valores.

### 4.0 Infraestrutura longitudinal comum às 7 dimensões

| Componente | Situação | Adequação longitudinal (ano × IES × tema) |
|---|---|---|
| `dimensao_baseline_item` (`ies`, `dimensao` 1–7 [DB], `subdimensao_codigo`, `ano_referencia` 2017–2024 [DB], `valor`, `fonte`, `arquivo_id`; `uq_dim_baseline_item`) | CONFORME para o baseline do Anexo II (2017–2024); sem formulário próprio em `cadastro-campos.js` (o formulário `dimensoes_baseline` grava na tabela legada `dimensao_baseline`) | Adequada por ano e IES; sem eixo tema |
| `dimensao_indicador` (`dim` 1–7 [DB], `tipo` quantitativo/qualitativo/binário [DB], `valor`, `meta`, `situacao_atual_qualitativa`, `meta_intermediaria_texto`, `meta_final_texto`, `marco_ano_avaliacao` {`ano_1`,`ano_2_intermediario`,`ano_3`,`ano_5_final`} [DB], `fase_projeto` [DB], `periodo_referencia` texto, `ies`, `tema_id`, `plano_acao_id` FK CASCADE) | CONFORME com o Manual do Sistema 8 (indicadores qualitativo e quantitativo com metas intermediária e final) | PARCIAL — `periodo_referencia` é texto livre; o formulário só oferece `ano_2_intermediario` e `ano_5_final` |
| Views `vw_analitico_dimensoes_ies`, `vw_analitico_temas_estrategicos`, `vw_analitico_assimetrias_regionais`, `vw_cumprimento_metas_marco` | Existem (migrations `f7a8b9c0d1e2`, `e0c7d8e9a0b1`) | Fonte de backend para série histórica |
| Endpoints `GET /api/indicadores/{rede}/resumo-dimensoes`, `/painel-consolidado`, `/por-tema`, `/assimetrias-regionais`, `/baseline-items`, `/cumprimento-metas/{marco}`, `/alertas/metas-80` | Existem | — |
| Coletor `dimensoes_calcular.py` ("calcula indicadores deriváveis do Anexo III") | **Não registrado** em `COLETORES` (`app/tasks/cron/diario.py`) → nunca executa automaticamente | Cálculo automático dos indicadores derivados: AUSENTE NO SISTEMA na prática |
| Radar global `#dm-radar-svg` (`dimensoes/index.html`) | CALCULADO_NO_FRONTEND (`dimensoes.js` + `d3d4-calc.js`) | Inadequado para série auditável (recalculado no navegador) |
| Radar do painel `#pn-radar-svg` / `#pn-radar-media` | CALCULADO_NO_BACKEND (`/painel-consolidado`) com fallback frontend | Adequado (com ressalva do fallback) |
| Radar do diagnóstico `#dg-radar-svg`; KPIs `#kpi-baseline`, `#kpi-atual`, `#kpi-evolucao` | CALCULADO_NO_FRONTEND | Inadequado — a "evolução" (atual − baseline) é calculada no cliente |

### 4.1 Dimensão 1 — Governança e compromisso institucional

| Subitem (Anexo III; Anexo II 2.3.2-h) | Registro / formulário | Cálculo | Cards e gráficos (fonte) | Registro por ano? | Classificação |
|---|---|---|---|---|---|
| PEI/PDI (Edital 2.2-II; 7.2-III) | `plano_acao_pei` (`status`, `ano_inicio`, `ano_fim`, `link_publico`, `eixos`, `metas_resumo`) | — | `#gov-chart-evolucao-pei` (CALCULADO_NO_FRONTEND); `#gov-badge-chart-pei` (CALCULADO_NO_FRONTEND) | ✖ (snapshot por IES; sem ano de referência nem unicidade por ano) | PARCIAL |
| Unidade de RI, Centro de Idiomas, infraestrutura (recursos) | `governanca_ies` (`unidade_ri`, `centro_linguistico`, `recursos`, `ano`) | — | `#gov-chart-maturidade-ies`, `#gov-painel-infraestrutura`, `#gov-card-maturidade` (CALCULADO_NO_FRONTEND) | ✔ (`ano`, anulável) | CONFORME (estrutura) / PARCIAL (comprovações descartadas — 3.1 #4) |
| Comitês e composição | `comites`, `membros_comite` | `GET …/comites/paridade` (backend) | `#gov-tab-count-*` (CALCULADO_NO_FRONTEND); `#gov-tab-count-5` **HARDCODED** (`0`) | ✔ (datas de início/fim) | CONFORME |
| Atas | `reunioes` (`data`, `instancia`, `primeira_reuniao`, `arquivo_id`) | — | Contadores de aba (frontend) | ✔ (`ano`) | CONFORME |
| Termos | `termos` | — | `#in-pendencias` (`instrumentos/index.html`, CALCULADO_NO_FRONTEND) | ✔ (`ano`) | PARCIAL (Seção 1.2) |
| Comunicação (Edital 12.1.16; citação CAPES) | `acoes_comunicacao` (`idioma` [DB], `tipo_midia` [DB], `cita_capes`) | — | `#gov-chart-comunicacao-idioma`, `#gov-card-comunicacao` (CALCULADO_NO_FRONTEND) | ✔ (`ano`) | PARCIAL (IES descartada no formulário) |
| Riscos (Edital 12.1.18) | `riscos` (`probabilidade`, `impacto`, `status`, `ano_referencia`) | — | `#gov-chart-riscos-matriz`, `#gov-painel-riscos`, `#gov-badge-riscos` (CALCULADO_NO_FRONTEND) | ✔ | CONFORME |
| Compartilhamento de infraestrutura (Edital 7.1-II) | `compartilhamento_infraestrutura` | `GET …/compartilhamentos/estatisticas` | (sem card próprio mapeado) | ✔ | CONFORME |
| Indicadores da dimensão | `dimensao_indicador` (`dim=1`) | — | `#dm-indicadores`, `#dm-diagnostico` (CALCULADO_NO_FRONTEND) | PARCIAL | PARCIAL |
**Veredito D1:** registra evolução anual para infraestrutura, comunicação, riscos e atas; **PEI/PDI permanece como snapshot de proposta** e todos os cards da dimensão são calculados no frontend (inadequados para auditoria longitudinal reprodutível).

### 4.2 Dimensão 2 — Cooperação e visibilidade internacional

| Subitem | Registro | Cálculo | Cards/gráficos (fonte) | Por ano? | Classificação |
|---|---|---|---|---|---|
| Acordos por região (África, Am. Norte, Am. Latina e Caribe, Ásia, Europa, Oceania) e BRICS (Anexo II 2.3.2-b; Manual do Sistema 6.2.8 — México em Am. Latina) | `acordos_cooperacao.regiao_geografica` [DB 6 regiões], `is_brics` (ortogonal, derivado por `derivar_regiao_e_brics`) | `GET …/acordos/estatisticas` (backend) | `#cv-mapa-host`/`#cv-mapa-regioes-barra`, `#coop-chart-evolucao`, `#coop-chart-instrumentos` (CALCULADO_NO_FRONTEND, `mapa-cooperacao.js`) | ✔ (`ano`, anulável; `data_inicio`) | CONFORME (estrutura); KPI inadequado (frontend) |
| Projetos conjuntos com fomento nacional/internacional (Anexo II 2.3.2-e) | `projetos_cooperacao_academica.fomento` [DB nacional/internacional/ambos], `valor_captado`, `moeda` | `GET …/projetos-cooperacao/estatisticas` | `#coop-chart-projetos-redes` (CALCULADO_NO_FRONTEND) | ✔ | CONFORME |
| Redes internacionais | `redes_internacionais` (sem constraints) | `GET …/redes-internacionais/estatisticas` | idem | ✔ | PARCIAL (sem domínio no banco) |
| Bancas internacionalizadas | `bancas_internacionais` (região [DB], BRICS derivado) | — | `#coop-chart-bancas-visibilidade` (CALCULADO_NO_FRONTEND) | ✔ | CONFORME |
| Eventos no exterior; participação por categoria (pós-graduandos, pesquisadores, professores, gestores, técnicos) | `visibilidade_internacional` (`tipo_registro`, `categoria_participante` [DB]) | `GET …/visibilidade-internacional/estatisticas` | idem | ✔ | PARCIAL (`categoria_participante` descartado no formulário — 3.1 #43) |
| Indicadores da dimensão | `dimensao_indicador` (`dim=2`) | — | `#dm-indicadores` (CALCULADO_NO_FRONTEND) | PARCIAL | PARCIAL |
**Veredito D2:** estrutura adequada para série por região/BRICS/ano; os endpoints estatísticos de backend existem, mas os cards e gráficos são recalculados no frontend.

### 4.3 Dimensão 3 — Internacionalização do Currículo (IoC)

| Subitem | Registro | Cálculo | Cards/gráficos (fonte) | Por ano? | Classificação |
|---|---|---|---|---|---|
| Disciplinas em LE — **média dos últimos 4 anos/períodos** (FAQ III P26; Manual do Sistema 6.2.7) | `disciplinas_ioc` (`idioma`, `ano_letivo`, `semestre` [DB 1–2], `matriculados`) | **CALCULADO_NO_BACKEND**: `GET /api/curriculo/{rede}/disciplinas/media-matriculados` (`curriculo_service.calcular_media_matriculados`, `MediaMatriculadosResponse` com `PeriodoMatriculadosDetalhe`) | `#ioc-kpi-media-disciplinas` — **CALCULADO_NO_FRONTEND** (`curriculo-dashboard.js`), apesar de existir o cálculo de backend; `#ioc-chart-oferta-ies`, `#ioc-chart-idiomas` (frontend) | ✔ | PARCIAL — média calculada automaticamente no backend (CONFORME), mas o KPI exibido não usa essa fonte (risco de divergência) |
| PLE/PLA para estrangeiros | `iniciativas_ioc.tipo='PLE_PLA_ESTRANGEIROS'` | `GET …/iniciativas/estatisticas` | `#ioc-chart-capacitacao`, `#ioc-badge-capacitacao` (frontend) | ✔ | CONFORME |
| COIL / módulo internacional | `tipo='COIL_MODULO_INTERNACIONAL'` | idem | idem | ✔ | CONFORME |
| Reforma de matriz curricular (perspectivas globais) | `tipo='REFORMA_MATRIZ_CURRICULAR'` | idem | idem | ✔ | CONFORME |
| Cotutela / dupla titulação (Anexo II 2.3.2-d: nº de PPGs e de beneficiados) | `cotutelas_dupla_titulacao` (`tipo_titulacao` [DB], `qtd_alunos_beneficiados`, `ano_referencia`) | `GET …/cotutelas/resumo-ppg` (backend) | `#coop-chart-cotutelas` (frontend) | ✔ | CONFORME |
| Páginas dos PPGs em LE (contrapartida b) | `comunicacao_ppgs` | Coletores `ppgs_traducao`/`ppgs_urls` (gravam em `colecoes_documentos`, não na tabela relacional) | `#ioc-chart-cobertura-ppgs` (frontend) | ✔ | PARCIAL (coletores no legado) |
**Veredito D3:** a média de 4 períodos **é calculada no backend**; o card, porém, recalcula no frontend.

### 4.4 Dimensão 4 — Internacionalização em Casa (IaH)

| Subitem | Registro | Cálculo | Cards/gráficos (fonte) | Por ano? | Classificação |
|---|---|---|---|---|---|
| Eventos no campus: seminários, congressos, conferências, reuniões das redes, aulas magnas, colóquios | `eventos_iah.tipo_evento` [DB] com exatamente os 6 tipos do Anexo III | `GET …/eventos/estatisticas` | `#casa-chart-eventos-ies` (frontend) | ✔ | CONFORME |
| Seminário anual da Rede (Edital 7.3) | `eventos_iah.is_seminario_anual_rede` | — | — | ✔ | PARCIAL (campo descartado na criação — 3.1 #16) |
| Capacitação linguística/intercultural | `iniciativas_ioc.tipo` ∈ {`LINGUA_ESTRANGEIRA`, `INTERCULTURALIDADE`} (registrado na D3) | — | `#ioc-chart-capacitacao` (frontend) | ✔ | PARCIAL (sem marcação de dimensão 4) |
| Acolhimento de visitantes (contrapartida d) | `acolhimento_iah` (`tipo`, `qtd_atendidos`, `qtd_atendidos_internacional` [DB ≤ total]) | — | `#casa-chart-acolhimento`, `#casa-badge-acolhimento` (frontend) | ✔ | PARCIAL (`qtd_atendidos_internacional` descartado) |
| Docentes/pesquisadores/técnicos estrangeiros, exceto mobilidade formal (Anexo II 2.3.2-g) | `presencas_estrangeiros` (`categoria` [DB], `is_mobilidade_formal`, `sincronizar_flag_mobilidade`) | `GET …/estrangeiros/contagem` (backend) | `#casa-chart-presenca-ies`, `#casa-chart-origem` (frontend) | ✔ (`ano`, datas) | CONFORME |
**Veredito D4:** domínio dos eventos idêntico ao Anexo III; série anual possível; KPIs no frontend.

### 4.5 Dimensão 5 — Mobilidade acadêmica

| Subitem | Registro | Cálculo | Cards/gráficos (fonte) | Por ano? | Classificação |
|---|---|---|---|---|---|
| Fluxos IN e OUT | `bolsas_mobilidade.tipo_fluxo` [DB]; `missoes_trabalho.tipo_fluxo` [DB]; `diagnostico_mobilidade.tipo_fluxo` [DB] | `GET …/bolsas/estatisticas`, `/missoes/estatisticas`, `/execucao`, `/diagnostico/resumo` (backend) | `#mob-chart-fluxo-ies` (frontend) | ✔ | CONFORME |
| Categorias: pós-graduandos, docentes, pesquisadores, gestores, técnicos | `categoria_beneficiario` [DB] em bolsas e diagnóstico; `missoes_trabalho.categoria_membro` [FRONTEND] (`docente`, `pesquisador`, `tecnico`, `gestor_comite` — sem pós-graduando) | — | — | ✔ | PARCIAL (missões sem domínio no banco e sem pós-graduando) |
| Por continente e BRICS (Manual do Sistema 6.2.8: regiões "exceto BRICS" + "Países BRICS") | `continente` [DB] + `is_brics` em bolsas/diagnóstico; `missoes_trabalho` **não tem colunas** `continente`/`is_brics` (o validador `derivar_continente_brics` existe, mas não há coluna para persistir) | — | `#mob-chart-regioes` (frontend) | ✔ | PARCIAL. Observação: o modelo do sistema trata BRICS como **ortogonal** (país pode contar no continente e em BRICS), enquanto o Manual do Sistema 6.2.8 trata BRICS como **excludente** das regiões — divergência de método de contagem |
| Presencial e virtual | `formato` [DB] em bolsas e diagnóstico | — | `#mob-chart-formato` (frontend) | ✔ | CONFORME (missões sem `formato`) |
| Com e sem acordo | `com_acordo` + `acordo_id` (FK) em bolsas e missões | — | — | ✔ | CONFORME |
| Prazos de retorno e interstício | Ver Seção 2.3.c | — | `#mob-retorno-body`, `#mob-badge-retorno` (frontend) | ✔ | PARCIAL |
| Execução (cotas e editais) | `bolsas_cotas`, `editais_internos` | `GET …/mobilidade/{rede}/execucao` | `#mob-chart-execucao` (frontend) | ✔ | PARCIAL |
**Veredito D5:** completa para bolsas; incompleta para missões (sem continente/BRICS/formato persistidos e sem pós-graduando). **Atualização 2026-11-20:** `diagnostico_mobilidade` ganha `pais` (migração `2f5cf4b5c6d7`); continente e `is_brics` passam a ser derivados do país e persistidos (antes o service descartava `pais`, `is_brics`, `formato` e `mantenedora`). Método BRICS adotado: **ortogonal** — o país conta no continente e, à parte, em BRICS (card próprio na página). `formato` passou a opcional: o "presencial" dos 260 registros importados era default do banco e foi zerado para aparecer como não informado. Formulário da linha de base pede país e formato. Missões (DIM-05) seguem pendentes.

### 4.6 Dimensão 6 — Produção intelectual internacionalizada

| Subitem | Registro | Cálculo / validação | Cards/gráficos (fonte) | Por ano? | Classificação |
|---|---|---|---|---|---|
| Artigos, livros/capítulos, produção técnica/tecnológica, artístico-cultural | `producoes_intelectuais.tipo_manual` [DB] {`ARTISTICO_CULTURAL`, `BIBLIOGRAFICA`, `TECNICA`, `TRABALHO_DE_CONCLUSAO`}; `subtipo` [DB] (15 valores); `categoria` [DB] | — | `#prd-chart-por-categoria` (frontend) | ✔ (`ano`, `fase_projeto`) | CONFORME. `TRABALHO_DE_CONCLUSAO` e `dissertacao`/`tese` não constam do rol do Anexo III Dim. 6 → NÃO CONSTA NA BASE NORMATIVA |
| Veículo internacional **ou** coautoria estrangeira | `ck_producoes_criterio_d6` [DB] (exige `is_veiculo_internacional` ou `coautores_estrangeiros`) | — | `#prd-chart-coautoria-paises` (frontend) | ✔ | CONFORME [VALIDADO NO BACKEND E FRONTEND] |
| Amostra do diagnóstico: até 3 por tema por IES; teto 90 (6 IES); máximo 50% da coordenadora; todas as IES representadas (Anexo II 2.4.1; Manual do Sistema; Webinário 3) | `ProducaoIntelectualCreate.validar_cotas_producao_anexo_ii` (ATIVO na tabela 0.2); a função de módulo homônima consta como `VALIDADOR_ÓRFÃO` (radiografia 7.8) — **inconsistência interna da radiografia**; view `vw_cota_producao_intelectual` | CALCULADO_NO_BACKEND: `#prd-kpi-cota-restante` | — | ✔ | PARCIAL — trava existe na criação; não existe no `ProducaoIntelectualUpdate` (reclassificação de `fase_projeto`/`instituicao_id` contorna a cota); exigência de "todas as IES representadas" não é verificável na radiografia |
| 18 destaques de impacto (3 por IES — CF-08) | `is_destaque_impacto` + `producoes_impacto_sociedade` (duas fontes) | — | `#prd-badge-*` (CALCULADO_NO_BACKEND / CALCULADO_NO_FRONTEND) | ✔ | PARCIAL (teto de 3 por IES não identificado na radiografia) |
| Crédito CAPES Código 001 (Portaria 206/2018; Anexos X-XIII e XI-XXX) | `possui_credito_capes` (bool), `idioma_credito`, `texto_credito_capes` (descartado no formulário) | — | `#prd-kpi-credito-001`, `#prd-chart-credito-capes` (CALCULADO_NO_BACKEND) | ✔ | PARCIAL — não há trava que exija `possui_credito_capes=true` para `fase_projeto='EXECUCAO_VIGENCIA'` (obrigação legal para produção financiada); o card apenas mede conformidade |
| Total e Lattes/INPI | `registrado_lattes_inpi` | — | `#prd-kpi-total`, `#prd-kpi-lattes` (CALCULADO_NO_BACKEND) | ✔ | CONFORME |
| Evolução anual (OpenAlex/Scopus/execução) | Coletores `producao_openalex`, `producao_acesso_aberto` (gravam em `colecoes_documentos`); `producao_comparativo_bases.py` não registrado | — | `#prd-chart-evolucao-anual` (frontend) | ✔ | PARCIAL (enriquecimento automático no legado) |
**Veredito D6:** única dimensão com KPIs majoritariamente calculados no backend; separa diagnóstico (2017–2024) e execução por `fase_projeto` — adequada às avaliações intermediária e final. **Atualização 2026-11-20:** amostra saneada (migração `2e4bf3a4b5c6`: 30 registros-rótulo excluídos; texto fixo "Colaboração internacional (PDF seção 3.2.e)" removido de 61 registros); `ck_producoes_criterio_d6` passa a aceitar país ≠ BR em `paises_coautores` (NOT VALID para legados); veículo internacional derivado do ISSN via OpenAlex (coletor `producao_veiculo_openalex`); nota D6 calculada no backend (`calcular_nota_d6`, coautoria limitada a 60 pts na meta OCDE) e exibida decomposta no topo da página com a Situação da rede (pendências: sem evidência, sem ano, cota de 3 destaques por IES).

### 4.7 Dimensão 7 — Setor não acadêmico

| Subitem | Registro | Cálculo | Cards/gráficos (fonte) | Por ano? | Classificação |
|---|---|---|---|---|---|
| Empresas, governos, sociedade civil, polos de desenvolvimento/inovação, instituições culturais (Anexo I def. 40; Edital 12.1.8) | `parceiros_nao_academicos.tipo_entidade` [DB] {`EMPRESA`, `GOVERNO`, `TERCEIRO_SETOR`, `SOCIEDADE_CIVIL`, `POLO_INOVACAO`, `INSTITUICAO_CULTURAL`} | `GET /api/impacto/{rede}/consolidado` (backend) | `#sna-chart-tipo-ator` (barras, 6 tipos), `#sna-chart-temas` (matriz IES × tema), `#sna-chart-alcance`, `#sna-kpis` (frontend) | ✔ | CONFORME ("polos de desenvolvimento" do Edital 12.1.8 representado por `POLO_INOVACAO` — PARCIAL semântico) |
| Eixos: ensino, pesquisa, extensão, inovação, liderança, empreendedorismo, economia criativa, sustentabilidade econômica, consciência social e ambiental (Anexo III Dim. 7; Edital 2.2-III) | `eixos_atuacao` ARRAY — opções idênticas ao Anexo III; obrigatório no formulário, persistido pela API (lista vazia aceita para legados) | — | `#sna-chart-eixos` (frontend, com alerta de pendência) | ✔ | PARCIAL — 43 registros legados sem eixos a completar |
| Produções/impacto com parceiro não acadêmico | `producoes_impacto_sociedade` (`parceiro_id` FK) | — | `#sna-kpis` (contagem e vínculos), aba "Produções e Integrações" (frontend) | ✔ | PARCIAL (anexo descartado) |
| Indicadores da dimensão | `dimensao_indicador` (`dim=7`) | — | `#dm-indicadores` (frontend) | PARCIAL | PARCIAL |
**Veredito D7:** domínio de atores conforme; eixos do Anexo III passam a persistir, pendente o preenchimento dos registros legados.

### 4.8 Registro por ano de referência para Avaliação Intermediária (fim do 2º ano) e Final (5º ano)

| Dimensão | Ano de referência em todas as entidades? | Distinção baseline × execução | Marcação do marco de avaliação | Apto à Avaliação Intermediária e Final? |
|---|---|---|---|---|
| D1 | Parcial (PEI sem ano de referência) | Não (mesmas tabelas) | Via `dimensao_indicador.marco_ano_avaliacao` | PARCIAL |
| D2 | Sim (anulável) | Por `ano` (≤ 2024 baseline) | idem | PARCIAL |
| D3 | Sim | Por `ano_letivo` | idem | PARCIAL |
| D4 | Sim (anulável) | Por `ano` | idem | PARCIAL |
| D5 | Sim | Tabelas distintas (`diagnostico_mobilidade` 2017–2024 × `bolsas_mobilidade` 2026–2030) | idem | CONFORME (bolsas) / PARCIAL (missões) |
| D6 | Sim | `fase_projeto` [DB] | idem | CONFORME |
| D7 | Sim (anulável) | Por `ano` | idem | PARCIAL |

Classificação geral da Seção 4: **PARCIAL**. Dos 61 cards/KPIs/tabelas e 36 gráficos mapeados na radiografia, 10 elementos são `CALCULADO_NO_BACKEND`, 51 `CALCULADO_NO_FRONTEND` e 1 `HARDCODED` (`#gov-tab-count-5`); nenhum `FONTE_INDETERMINADA` (radiografia 7.9). Os gráficos das 7 dimensões são renderizados a partir de agregações no frontend.

> ✓ SEÇÃO 4 CONCLUÍDA

---

## SEÇÃO 5 — ADEQUAÇÃO DO MONITORAMENTO DE METAS, RELATÓRIOS E MARCOS TEMPORAIS

**Fontes normativas:** Edital 12.1.11, 14.5, 17.2.4, 25.3, 25.4, 26, 27.3, 27.4, 28; Manual AUXPE Seções 5 e 6; Anexo II 3.2.1; Anexo X (Subcláusula Segunda-XXII/XXIII; Cláusula Sétima; Cláusula Oitava-Subcláusula Terceira); Anexo XI (XXIII–XXV); Portaria 8/2018 Arts. 10, 57, 59, 61; Portaria 289/2018 Arts. 21, 22, 95, 96; Portaria 1/2020 Art. 7º.
**Fontes técnicas:** radiografia 0.2 (validadores de metas e relatórios), 0.3 (`governanca_service.calcular_datas_marcos_capes`, `inicializar_marcos_padrao`, `sincronizar_marco_automatico`, `relatorios_service.gerar_cronograma_relatorios`), 1.1 (`marcos_governanca`, `relatorios_prestacao_contas`, `plano_acao`, `painel_config`, `orcamento`, `devolucoes`), 1.6 (views), 4.3 (jobs), 5.3, 6 (`orcamento`, `painel`, `relatorios`) e 7.2.

### 5.1 Regra dos ≥ 80% das metas (Avaliação Intermediária e Final)

| Elemento | Implementação | Classificação | Validação |
|---|---|---|---|
| Metas por ano no Plano de Ação | `plano_acao.meta_1_ano`, `meta_2_ano`, `meta_3_ano`, `meta_5_ano` e `valor_atingido_*`; **`meta_1_ano`, `meta_3_ano`, `valor_atingido_1_ano`, `valor_atingido_3_ano` são descartados pelo `PlanoAcaoCreate`** (radiografia 5.3) | PARCIAL (apenas 2º e 5º anos persistem) | — |
| Cálculo do cumprimento | `PlanoAcaoResponse.calcular_alerta_80` (por ação, no backend); `vw_cumprimento_metas_marco`; `GET /api/indicadores/{rede}/cumprimento-metas/{marco}`; `GET /api/indicadores/{rede}/alertas/metas-80`; card `#rl-marco-metas-80` (CALCULADO_NO_BACKEND) | CONFORME quanto à existência do cálculo automático. Ressalva: o Edital 27.3 fala em "cumprimento de pelo menos 80% das metas"; a radiografia não explicita se o sistema mede a **proporção de metas atingidas** ou a **média de atingimento** — método não auditável | [VALIDADO APENAS NO BACKEND] |
| Desagregação por tema e por IES | `GET /api/indicadores/{rede}/por-tema` e `vw_analitico_temas_estrategicos` (tema); por IES: `plano_acao.ies` existe, mas não há endpoint de cumprimento por IES mapeado | PARCIAL (tema: sim; IES: não identificado) | — |
| Percentual no marco | `marcos_governanca.percentual_cumprimento_metas` (`BETWEEN 0 AND 100` [DB]; readonly no formulário); `validar_percentual_metas_capes` | CONFORME | [VALIDADO NO BACKEND E FRONTEND] |
| Justificativa fundamentada de não execução | `plano_acao.justificativa_nao_execucao` (Text); `RelatorioPrestacaoContasCreate.exigir_justificativa_abaixo_80` (ATIVO); campo condicional no formulário `relatorios` | PARCIAL — em `relatorios_prestacao_contas` os campos `percentual_metas_cumpridas` e `justificativa_nao_execucao` **não são colunas** (dependem do JSONB `conteudo`); `RelatorioPrestacaoContasUpdate.normalizar_aliases` é **VALIDADOR_ÓRFÃO** | [VALIDADO NO BACKEND E FRONTEND] na criação |
| Bloqueio do **envio** do relatório sem 80% ou justificativa | `EnvioRelatorioPayload.bloquear_envio_sem_80_ou_justificativa` — **VALIDADOR_ÓRFÃO**; o envio ocorre por `registrarEnvioRelatorio` (callable) sem esse schema | AUSENTE NO SISTEMA (efetivamente) | [SEM VALIDAÇÃO] |
| Suspensão de recursos | `marcos_governanca.liberacao_recursos_suspensa` (bool) | CONFORME (registro; Edital 25.3) | [SEM VALIDAÇÃO] (não bloqueia despesas/repasses) |

### 5.2 Ciclo de Relatórios e Marcos — calendário completo

Mecanismos: `marcos_governanca.tipo_marco` [DB] ∈ {`ATA_INICIAL_60_DIAS`, `RELATORIO_ANO_1`, `AVALIACAO_INTERMEDIARIA_ANO_2`, `RELATORIO_ANO_3`, `AVALIACAO_FINAL_ANO_5`, `INDICADORES_EVOLUCAO`}; `data_limite_capes` NOT NULL e **readonly** no formulário; `calcular_datas_marcos_capes` + `inicializar_marcos_padrao` (`POST /api/governanca/{rede}/marcos/inicializar`) derivam as datas de `painel_config` por `parse_data_config`/`adicionar_meses` (a radiografia não explicita se a base é `data_assinatura_termo_outorga` ou `periodo_inicio`); `relatorios_service.gerar_cronograma_relatorios` (callable) calcula **outro** cronograma em `relatorios_prestacao_contas.prazo_limite` com as mesmas funções (duas fontes de prazo); `sincronizar_marco_automatico` é chamado por `colecoes_relacionais.py` (gravação de `reunioes`) e por `relatorios.py`; job `monitoramento_prazos_capes` (diário, 07:45 BRT) alerta em janelas de 30/15/7 dias lendo `marcos_governanca` e `relatorios_prestacao_contas`; job `notificar_prazos` (07:30 BRT) alerta prazos lendo `colecoes_documentos` (`relatorios`, `repasses`, `pedidos`) — dois sistemas de alerta paralelos.

| Marco | Prazo normativo (fonte) | Campo no sistema | `data_limite` | `data_entrega_efetiva` | `status` | `arquivo_comprobatorio` | Alerta automático | Data limite calculada automaticamente? | Classificação |
|---|---|---|---|---|---|---|---|---|---|
| Ata da 1ª Reunião do Comitê Gestor | Até 60 dias da assinatura **e envio** do Termo de Outorga pelo CG (Edital 25.3; Manual AUXPE 5); sem envio, liberação pode ser suspensa | `marcos_governanca` `ATA_INICIAL_60_DIAS`; `reuniao_id` FK `reunioes`; `reunioes.primeira_reuniao`; `painel_config.data_ata_primeira_reuniao` (redundante) | ✔ | ✔ | ✔ (`PENDENTE`/`ENTREGUE`/`APROVADA_CAPES`/`REJEITADA` [DB]) | ✔ | ✔ `monitoramento_prazos_capes` | Sim, a partir de `painel_config` (uma data por rede; não há data de **envio** do Termo) | CONFORME com ressalva (base de cálculo não explicitada) |
| Relatório Anual — 1º ano | Ao término do 1º ano de financiamento (Edital 27.3-I; Manual AUXPE 6-I) | `RELATORIO_ANO_1`; relatório `RELATORIO_ANUAL_MONITORAMENTO` | ✔ | ✔ | ✔ | ✔ | ✔ | Sim | PARCIAL (metas do 1º ano descartadas — 5.1) |
| Avaliação Intermediária | Final do 2º ano de vigência; ≥ 80% das metas dos 2 primeiros anos ou justificativa (Edital 27.3-II) | `AVALIACAO_INTERMEDIARIA_ANO_2`; relatório `AVALIACAO_INTERMEDIARIA` | ✔ | ✔ | ✔ | ✔ | ✔ | Sim | PARCIAL (bloqueio de envio órfão — 5.1) |
| Relatório Anual — 3º ano | Ao término do 3º ano de financiamento (Edital 27.3-I) | `RELATORIO_ANO_3`; relatório `RELATORIO_ANUAL_MONITORAMENTO` | ✔ | ✔ | ✔ | ✔ | ✔ | Sim | PARCIAL (metas do 3º ano descartadas) |
| Avaliação Final | "Ocorrerá 90 dias após o fim da vigência dos projetos"; ≥ 80% das metas dos 5 anos ou justificativa (Edital 27.3-III; Manual AUXPE 6-III) | `AVALIACAO_FINAL_ANO_5`; relatório `AVALIACAO_FINAL` | ✔ | ✔ | ✔ | ✔ | ✔ | Sim (regra de +90 dias sobre `periodo_fim` não detalhada na radiografia) | PARCIAL |
| Formulário de indicadores de evolução | Na etapa de implementação (Edital 27.4) — **prazo não definido** | `INDICADORES_EVOLUCAO`; relatório `INDICADORES_EVOLUCAO` | ✔ | ✔ | ✔ | ✔ | ✔ | Sim (prazo sem lastro: NÃO CONSTA NA BASE NORMATIVA) | PARCIAL |
| Prestação de Contas anual | Exigida (Anexo X Subcl. Segunda-XXIII; Portaria 8/2018 Art. 10-VIII; Anexo VIII 2.3-VIII); **prazo: NÃO CONSTA NA BASE NORMATIVA** (Manual AUXPE Seção 6 não o define; remete à Portaria 37/2026 e à Portaria 59/2013 — ausentes, A1/A2; CF-12) | Nenhum `tipo_marco`; `relatorios.tipo_relatorio='PRESTACAO_CONTAS_ANUAL'` aceito pelo banco e **rejeitado pelo schema** (`TipoRelatorioPrestacaoEnum` só aceita `PRESTACAO_CONTAS_FINANCEIRA`) → **422** | ✖ | ✖ | ✖ | ✖ | Somente legado (`marcar_prestacao_pendente`/`notificar_prazos` sobre `colecoes_documentos.pedidos`) | ✖ | AUSENTE NO SISTEMA |
| Prestação de Contas final | Idem; relatório final de atividades do projeto até **30 dias** após o encerramento da vigência (Portaria 8/2018 Art. 61) | Idem (`PRESTACAO_CONTAS_FINAL` → 422); nenhum marco por projeto/AUXPE | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | AUSENTE NO SISTEMA |
| Relatório parcial de atividades do projeto (Portaria 8/2018 Art. 59) | Data na documentação de concessão (A12) | Nenhum marco por `projeto` | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | AUSENTE NO SISTEMA |
| Desistência do CG | 30 dias do envio do Termo de Outorga pela CAPES (Edital 25.4) | Nenhum | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | AUSENTE NO SISTEMA |
| Informações adicionais solicitadas pela CAPES | 30 dias da solicitação (Portaria 8/2018 Art. 57, parágrafo único) | Nenhum | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | AUSENTE NO SISTEMA |
| Comunicação de falecimento/incapacidade do coordenador | 15 dias (Anexo X, Cláusula Oitava, Subcláusulas Terceira e Quarta) | Nenhum | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | AUSENTE NO SISTEMA |
| Justificativa de resolução do Termo | 30 dias (Anexo X Cláusula Sétima Subcl. Segunda; Anexo XI Cláusula Nona Subcl. Segunda) | Nenhum | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | AUSENTE NO SISTEMA |
| Apólice de seguro do bolsista | 30 dias da chegada (Anexo XI IX; Anexo XII) | `documentos` (`apolice_seguro`, `prazo` livre) | Manual | ✔ (`data_envio`) | ✔ | ✔ | ✖ | ✖ | PARCIAL |
| Prestação de contas de chegada / retorno do bolsista | 30 dias após chegada; 60 dias após término (Portaria 289/2018 Arts. 21, 22, 96) | `documentos` (`etapa` `chegada`/`retorno`) | Manual | ✔ | ✔ | ✔ | ✖ | ✖ | PARCIAL |

### 5.3 Acompanhamento financeiro e distribuição equitativa

| Requisito | Fonte | Implementação | Fonte do KPI | Classificação |
|---|---|---|---|---|
| Distribuição equitativa entre as 6 IES **ponderada pelo número de PPGs vinculados** | Edital 12.1.11; Anexo II 3.2.1; Anexo I def. 9 | Insumos existem (`tema_ppg` por IES; `governanca_ies.ppgs_total_porte`; `orcamento` por `instituicao_id`); **não há cálculo de ponderação por PPG** em nenhuma view/endpoint mapeado; tabela `#orc-ifes` por IES é CALCULADO_NO_FRONTEND | CALCULADO_NO_FRONTEND (sem ponderação) | AUSENTE NO SISTEMA (cálculo ponderado) |
| Beneficiários de todas as IES (missões e temas) | Edital 14.5; 13.6 | `vw_cobertura_beneficiarios_ies`; `GET /api/indicadores/{rede}/cobertura-item-14-5`; card `#pn-eq-badge`/`#pn-eq-body` | CALCULADO_NO_BACKEND | PARCIAL (cobertura por tema e por missões não confirmada na radiografia) |
| Segregação por nível (CG × Tema × Projeto), exercício (2026–2030) e rubrica | Edital 13.6; Manual do Sistema 9 | `orcamento.nivel`/`exercicio` [DB]/`rubrica`; `#orc-chart-rede` (Ano × Rubrica), `#orc-chart-comite-gestor`, `#orc-chart-temas-projetos`, `#orc-rubricas` | CALCULADO_NO_FRONTEND | PARCIAL (estrutura conforme; KPIs no cliente) |
| Saldo Aprovado × Empenhado × Executado × Devolvido em tempo real | Edital 27.1 (acompanhamento contínuo) | `orcamento.aprovado`, `valor_empenhado`, `executado` (recalculado pelo hook `on_despesa_escrita` nas bases relacional e JSONB), `devolvido` + tabela `devolucoes`; `GET /api/orcamento/{rede}/resumo` → `#orc-teto-utilizado`, `#orc-reducao-capes`, `#orc-devolvido` | CALCULADO_NO_BACKEND (com fallback frontend em `orcamento.js:290-330`); `#orc-razao`/`#orc-rz-teto` CALCULADO_NO_FRONTEND | PARCIAL — `devolvido` existe em coluna **e** em tabela (duas fontes); despesas geradas por `pedido_hooks` ficam em `colecoes_documentos` |
| Rastreabilidade despesa → AUXPE / IES / tema | Edital 28; Anexo X XV–XVI | `despesas.repasse_id` NOT NULL FK `repasses` (RESTRICT) → `repasses.numero_auxpe`; `orcamento_id` FK (RESTRICT); `projeto_id` FK; `ies`/`instituicao_id`/`tema`/`tema_id` sem FK | — | PARCIAL (AUXPE e envelope rastreáveis; IES e tema sem integridade referencial) |
| Liberação condicionada ao Plano de Trabalho Anual | Edital 26.1 | Inexistente (A10) | — | AUSENTE NO SISTEMA |
| Concessão de bolsas diretamente pela CAPES após indicação | Edital 26.2 | `bolsas_mobilidade.origem_registro`, `edital_interno_id` | — | CONFORME |

### 5.4 Prazo de retorno de bolsistas e interstício

| Controle | Implementação | Classificação | Validação |
|---|---|---|---|
| Retorno ao Brasil em até 60 dias (Anexo XI XXIII; Portaria 289/2018 Art. 95) | `validar_retorno_60_dias` (backend) sobre `data_fim` × `data_retorno_brasil`; sem coluna de data prevista | PARCIAL | [VALIDADO APENAS NO BACKEND] |
| Alerta automático de inadimplência | Job `prazos_da_bolsa` lê `colecoes_documentos` (`bolsas`) — **não** a tabela `bolsas_mobilidade`; não existe status `inadimplente` | PARCIAL (split-brain) | [SEM VALIDAÇÃO] sobre a base relacional |
| Interstício (período igual ao financiamento, a partir da chegada) | `calcular_intersticio` → `intersticio_inicio`/`intersticio_fim` (readonly); status `em_intersticio` | CONFORME | [VALIDADO NO BACKEND E FRONTEND] |
| Vedação de nova concessão na mesma modalidade/nível (Portaria 1/2020 Art. 7º, ressalvadas as renovações do Edital 13.4-II/III) | `bolsa_origem_id` só para renovação; `beneficiario_id` sem FK impede cruzar bolsas do mesmo beneficiário | AUSENTE NO SISTEMA | [SEM VALIDAÇÃO] |
| Bolsa dentro da vigência da Rede (Edital 13.4-II/III/IV) | Sem comparação com `painel_config.periodo_fim` | AUSENTE NO SISTEMA | [SEM VALIDAÇÃO] |

> ✓ SEÇÃO 5 CONCLUÍDA

---

## SEÇÃO 6 — AUDITORIA DAS VALIDAÇÕES E TRAVAS DO SISTEMA

**Fontes técnicas:** radiografia 0.2 (176 validadores; 162 ativos; 14 `VALIDADOR_ÓRFÃO`), 1.1 (marcadores `[DB]`, `[SCHEMA]`, `[FRONTEND]`, `[SEM_PROTEÇÃO]`), 1.2, 1.5, 3.2, 3.3, 4.4, 4.5, 5.3, 7.6–7.8.
**Fontes normativas:** as citadas por regra; para multi-tenant e LGPD: Edital 30.2 (sigilo das propostas), 30.3 (LGPD, Marco Civil); Anexos VIII e IX 2.1-c/d/e (confidencialidade e proteção de dados pessoais, inclusive sensíveis).

### 6.1 Validadores órfãos (`VALIDADOR_ÓRFÃO`)

| # | Validador (arquivo:linha) | Regra normativa que deveria proteger | Cobertura alternativa existente | Classificação | Risco |
|---:|---|---|---|---|---|
| O1 | `ComposicaoRedePayload.validar_composicao_rede` (`diagnostico.py:239`) | Edital 4.1 (4–6 IES), 4.2 (3 ou 4 regiões), 4.5 (ao menos uma IES N/CO/NE) | `GET /api/diagnostico/{rede}/validar-composicao` (consulta) e `uq_diagnostico_ies_coordenadora` | [SEM VALIDAÇÃO] efetiva na escrita | Baixa (fase de execução — registro histórico) |
| O2 | `[módulo] validar_composicao_rede` (`diagnostico.py:72`, helper de O1) | Idem | Idem | [SEM VALIDAÇÃO] | Baixa |
| O3 | `PlanoGovernancaRedeCreate.validar_campos_obrigatorios_governanca_rede` (`governanca.py:537`) | Edital 12.1.9 a 12.1.18 (conteúdo mínimo do Plano de Governança) | Nenhuma; o formulário `plano_governanca_rede` tem 8 de 8 campos descartados (3.1 #37) | [SEM VALIDAÇÃO] | Média |
| O4 | `RiscoInstitucionalCreate.sincronizar_titulo_descricao` (`governanca.py:582`) | Edital 12.1.18 | Gravação de `riscos` por `dict` em `colecoes_relacionais.py` | [SEM VALIDAÇÃO] | Baixa |
| O5 | `RiscoInstitucionalCreate.validar_campos_obrigatorios_risco` (`governanca.py:596`) | Edital 12.1.18 (identificar, avaliar, mitigar) | Obrigatoriedade apenas no formulário | [VALIDADO APENAS NO FRONTEND] | Média |
| O6 | `SolicitacaoBolsaPayload.validar_vigencia_capes` (`pedidos.py:273`) | Edital 13.3/13.4 (durações) | `ck_bolsas_duracao_modalidade` [DB] + `validar_duracao_modalidade` (ATIVO) | Coberta por outro mecanismo | Baixa (código morto) |
| O7 | `PedidoGenericoPayload.validar_regras_bolsa` (`pedidos.py:304`) | Edital 13.3/13.4 | Idem; rotas `POST/PUT /api/{rede}/pedidos` inexistentes | Coberta | Baixa |
| O8 | `[módulo] validar_regras_duracao_capes` (`pedidos.py:109`) | Edital 13.3/13.4 | Idem | Coberta | Baixa |
| O9 | `[módulo] validar_payload_pedido_bolsa` (`pedidos.py:225`) | Edital 13.3/13.4 | Idem | Coberta | Baixa |
| O10 | `PlanoAcaoPeiUpdate.normalizar_data_envio_upd` (`planejamento.py:531`) | Alteração 2 item 20.3-II | Não existe rota `PUT …/pei/{id}` (**405**) | [SEM VALIDAÇÃO] (edição impossível) | Média |
| O11 | `PlanoAcaoPeiUpdate.validar_regras_atualizacao` (`planejamento.py:535`) | Idem (atualização anual do PEI — Dimensão 1) | Idem | [SEM VALIDAÇÃO] | Média |
| O12 | `RelatorioPrestacaoContasUpdate.normalizar_aliases` (`relatorios.py:340`) | Edital 27.3; 28 | `PUT /api/relatorios/{rede}/{tipo_relatorio}` sem este schema | [SEM VALIDAÇÃO] (aliases do formulário não normalizados na atualização) | Média |
| O13 | `EnvioRelatorioPayload.bloquear_envio_sem_80_ou_justificativa` (`relatorios.py:414`) | Edital 27.3-II/III; Manual AUXPE 6-II/III (≥ 80% ou justificativa fundamentada) | Validação apenas na **criação** (`exigir_justificativa_abaixo_80`); o envio (`registrarEnvioRelatorio`) não usa o schema | [SEM VALIDAÇÃO] no envio | **Alta** |
| O14 | `[módulo] validar_cotas_producao_anexo_ii` (`producoes.py:93`) | Anexo II 2.4.1 (3 por tema; 90; 50% da coordenadora) | `ProducaoIntelectualCreate.validar_cotas_producao_anexo_ii` (ATIVO, linha 231) — a radiografia classifica a função de módulo como órfã e o método da classe como ativo; ausente no `ProducaoIntelectualUpdate` | PARCIAL ([VALIDADO APENAS NO BACKEND] na criação; [SEM VALIDAÇÃO] na atualização) | Média |

### 6.2 Schemas com `extra='allow'` e perda silenciosa (`RISCO_PERDA_SILENCIOSA`)

**(a) Os 4 schemas com `extra='allow'` são de saída:**

| Schema | Rota | Risco normativo |
|---|---|---|
| `MembroRedeItem` (`membros.py:61`) | `GET /api/membros/{rede}` (lê `colecoes_documentos`, `colecao='membros'`) | Devolve **qualquer chave** do JSONB legado; se o documento contiver dados pessoais (CPF, telefone, documentos), eles são expostos na resposta → risco LGPD (Edital 30.3; Anexos VIII/IX 2.1-d/e). A radiografia não enumera as chaves do JSONB — risco **Alta** (não confirmado) |
| `DespesaItemResponse` (`orcamento.py:929`) | `GET /api/orcamento/{rede}/despesas` | Pode exibir chaves sem coluna correspondente, dando aparência de dado persistido na prestação de contas — Média |
| `RepasseItemResponse` (`orcamento.py:948`) | `GET /api/orcamento/{rede}/repasses` | Idem (vigência, parcelas, cronograma do `RegistrarRepassePayload` não têm coluna em `repasses`) — Média |
| `RelatorioItemResponse` (`relatorios.py:364`) | `POST /api/relatorios/{rede}` | Achata o JSONB `conteudo`; campos de prestação de contas (`percentual_metas_cumpridas`, `justificativa_nao_execucao`, `protocolo_sei`) existem só no JSONB — Média |

**(b) Perda silenciosa efetiva em entradas** (schemas `Create` sem `extra='allow'` **descartam** campos enviados — comportamento padrão do Pydantic, radiografia 5.3). Avaliação de risco normativo:

| Campo(s) descartado(s) | Formulário | Regra normativa afetada | Risco |
|---|---|---|---|
| `permitir_remanejamento`, `autorizacao_previa_capes_numero`, `autorizacao_previa_capes_data`, `arquivo_autorizacao_id` | `orcamento` | Anexo X XVII (remanejamento só com aprovação prévia) | Alta |
| `arquivo` (em vez de `arquivo_id`) | `plano_acao_pei`, `documentos` | Edital 20.3-II; comprovação documental | Média |
| `unidade_ri_arquivo_id`, `centro_linguistico_arquivo_id`, `recursos_arquivo_id` | `governanca_ies` | Anexo III Dim. 1 (comprovação) | Média |
| `ppgs[].programas_institucionais`, `ppgs[].outros_programas_institucionais`, `ppgs_temas` | `diagnostico` | Edital 4.7.4 (sombreamento) | Média |
| `arquivo_id`, `detalhes` | `producoes_impacto_sociedade` | Anexo II 2.4.2 | Baixa |
| `qtd_alunos_beneficiados`, `tipo_titulacao` | `convenios` | Anexo II 2.3.2-d | Baixa |
| `is_seminario_anual_rede` | `curriculo_internacional/evento` | Edital 7.3 (seminário anual obrigatório) | Média |
| `eixos_atuacao` | `setor_nao_academico` | Anexo III Dim. 7; Edital 2.2-III | Média |
| `texto_credito_capes` | `producao_cientifica` | Portaria 206/2018 | Média |
| `data_suspensao`, `data_retomada`, `motivo_suspensao`, `declaracao_ausencia_parentesco` | `bolsas` | Portaria 248/2011; Anexo X XVIII-c/XXV (nepotismo) | **Alta** |
| `anexos` (5 documentos exterior / 3 Brasil) | `bolsa-novo.js` | Anexo XI IV, V, VIII, IX; Portaria 289/2018 Art. 47 | **Alta** |
| `anexos` | `pedido-novo.js` (missão) | Comprovação de missão | Média |
| `nivel` | `missoes_trabalho` | — (derivável) | Baixa |
| `ies` | `comunicacao` | Anexo III Dim. 1 (desagregação por IES) | Média |
| `data_envio`, `justificativa_nao_execucao`, `parecer_capes`, `pendencias`, `percentual_metas_cumpridas`, `protocolo_sei` (sem coluna no ORM) | `relatorios` | Edital 27.3 | Alta (dependência exclusiva do JSONB) |
| `vedacoes_verificadas` | `despesas` (caminho 2) | Manual AUXPE 3.2.4 | **Alta** |
| `numero_act`, `data_assinatura_act`, `vigencia_act_inicio`, `vigencia_act_fim`, `arquivo_act_id`, `arquivo_plano_trabalho_id`, `arquivo_id`, `tema_id` | `faps` | Edital 15.3 (ACT e Plano de Trabalho) | Alta |
| `organograma_deliberativo`, `politica_distribuicao_recursos`, `diretrizes_inclusao_assimetrias`, `plano_comunicacao_difusao`, `gestao_riscos_mitigacao`, `contrapartidas_institucionais`, `ano_vigencia`, `arquivo_id` | `plano_governanca_rede` | Edital 12.1.9–12.1.18 | Média |
| `meta_1_ano`, `valor_atingido_1_ano`, `meta_3_ano`, `valor_atingido_3_ano`, `arquivo_id` | `planos` | Edital 27.3-I (relatórios do 1º e 3º ano) | Alta |
| `categoria_participante` | `visibilidade_internacional` | Anexo III Dim. 2 | Média |
| `qtd_atendidos_internacional` | `acolhimento_iah` | Anexo III Dim. 4 | Média |
| Payload genérico absorvido em `acolhimento_iah.dados_extras` | `acolhimento_iah` (via `colecoes_relacionais`) | — | Baixa |

### 6.3 Domínios sem proteção no banco (`[FRONTEND]` e `[SEM_PROTEÇÃO]`)

A radiografia (1.1) marca **142** colunas `[FRONTEND]` e **16** colunas `[SEM_PROTEÇÃO]`. Como todas as rotas de escrita dessas tabelas são `RISCO_TENANT` ou usam `dict` sem schema, qualquer valor pode ser gravado por chamada direta à API. Avaliação de risco normativo por coluna (agrupada por tabela; colunas críticas em negrito):

**(a) Colunas `[FRONTEND]` — classificação [VALIDADO APENAS NO FRONTEND]**

| Tabela | Colunas `[FRONTEND]` | Risco normativo de contorno via API |
|---|---|---|
| `orcamento` | `papel`, `fonte`, `instituicao_id`, `tema_id`, **`rubrica`**, `tipo_recurso_auxpe` | **Alta** — `orcamento.rubrica` aceita qualquer texto (o `despesas.rubrica` é [DB]); envelope com rubrica inexistente quebra a segregação por rubrica (Edital 13.1) |
| `despesas` | **`subrubrica_codigo`** (com FK para o catálogo, mas anulável), `favorecido_tipo_documento` | **Alta** — sem subrubrica a lista positiva de itens financiáveis não se aplica; `favorecido_tipo_documento` livre impede distinguir PF/PJ (Manual AUXPE 3.2.1 × 3.2.2) |
| `repasses` | `situacao`, `tema_id` | Média |
| `faps` | `ies_beneficiaria`, **`itens_fomentados`**, `tema_id` | Média (Edital 15.1) |
| `contrapartidas` | `tema_id` | Baixa |
| `bolsas_cotas` | `destino`, `alocacao_instancia` | Média |
| `bolsas_mobilidade` | `instituicao_id`, **`continente`**, **`fonte_recurso`**, `tema_id` | Alta — `fonte_recurso` livre compromete a distinção CAPES × FAP × própria (Edital 6.8); `continente` livre compromete a Dimensão 5 |
| `missoes_trabalho` | `instituicao_id`, `tema_id`, **`categoria_membro`**, `tipo_missao` | Alta — `categoria_membro` livre impede verificar que o beneficiário é membro do CG/CA (Manual AUXPE 3.2) |
| `projeto` | `tema_id`, `ies_executora`, `regime_vinculo` (a radiografia marca `[FRONTEND]`, mas existe `ck_projeto_regime_vinculo` — inconsistência interna da radiografia; considerado [DB]) | Média |
| `tema` | `ods`, `politicas`, `coordenador_regime_vinculo` | Baixa (`ods` tem `ck_tema_ods` [DB]) |
| `plano_acao` | `ies`, `tipo`, `ods`, `politicas`, `alinhamento_ods`, `ies_participantes` | Média (Edital 12.1.6) |
| `beneficiarios` | `vinculo`, `genero`, `faixa_socioeconomica`, **`base_legal_tratamento`**, `raca_cor`, `regime_vinculo`, `tema_id` | **Alta (LGPD)** — `base_legal_tratamento` livre invalida o registro da base legal de tratamento de dados sensíveis (`raca_cor`, `pcd`); `regime_vinculo` livre compromete elegibilidade (Anexo I defs. 31/33) |
| `termos` | `parte_tipo` (coberta por `ck_termos_coerencia` quando `tipo` presente) | Baixa |
| `documentos` | `escopo`, `tipo`, `etapa`, `obrigatorio_para` | Média (prestação de contas de chegada/retorno) |
| `editais_internos` | `ies_emissora`, `tipo_fluxo`, `publico_alvo` | Média (Edital 16) |
| `reunioes` | `instancia`, `tema_id` | Média (ata do CG — Edital 25.3) |
| `riscos` | `instituicao_id`, `tema_id`, `probabilidade`, `impacto` | Baixa |
| `relatorios_prestacao_contas` | `ies`, `tema_id` | Média |
| `diagnostico_mobilidade` | `instituicao_id`, `tema_id`, `agencia_fomento` | Baixa |
| `diagnostico_ies` | `papel`, `uf_sede` | Média (`uf_sede` deriva `regiao`) |
| `dimensao_indicador` | `ies`, `tema_id` | Média |
| `eventos_iah` | `instituicao_id`, `tema_id` | Baixa |
| `presencas_estrangeiros` | `instituicao_id`, `pais_origem`, `tipo_vinculo`, `ppg_id`, `tema_id` | Baixa |
| `projetos_cooperacao_academica` | `instituicao_id`, `ppg_id`, `pais_parceiro`, `tema_id` | Baixa (BRICS derivado do país) |
| `acordos_cooperacao` | `instituicao_id`, `pais`, `finalidade`, `tema_id`, `ppg_id` | Baixa |
| `cotutelas_dupla_titulacao` | `ppg_id`, `instituicao_id`, `tema_id` | Baixa |
| `bancas_internacionais` | `ppg_id`, `pais_estrangeiro`, `tipo_participacao`, `instituicao_id`, `tema_id` | Baixa |
| `redes_internacionais` | `instituicao_id`, `ppg_id`, `tema_id`, `pais_sede`, `papel_ies` | Baixa |
| `visibilidade_internacional` | `instituicao_id`, `ppg_id`, `tema_id`, `tipo_registro`, `pais` | Baixa |
| `disciplinas_ioc` | `instituicao_id`, `tema_id`, `ppg_id` | Baixa |
| `iniciativas_ioc` | `instituicao_id`, `tema_id`, `tipo` | Baixa |
| `plano_acao_pei` | `ies`, `ano_inicio`, `ano_fim`, `eixos` | Baixa |
| `governanca_ies` | `ies`, `unidade_ri`, `centro_linguistico`, `recursos` | Baixa |
| `acoes_comunicacao` | `tema_id` | Baixa |
| `compartilhamento_infraestrutura` | `ies_cedente_id`, `ies_beneficiaria_id`, `tema_id`, `tipo_infraestrutura` | Baixa |
| `parceiros_nao_academicos` | `instituicao_id`, `tema_id`, `eixos_atuacao`, `pais` | Baixa |
| `producoes_impacto_sociedade` | `instituicao_id`, `tema_id`, `parceiro_id`, `tipo_producao` | Baixa |
| `comunicacao_ppgs` | `ies`, `ppg`, `nota`, `idiomas`, `situacao_pagina` | Baixa |
| `acolhimento_iah` | `instituicao_id`, `tipo`, `publico_alvo`, `tema_id` | Baixa |
| `propriedade_intelectual` | `tema_id` | Baixa |
| `producoes_intelectuais` | `instituicao_id`, `tema_id`, `ppg_id` | Média (cotas por IES do Anexo II 2.4.1 dependem de `instituicao_id`) |
| `tema_ppg` | `ies`, `modalidade` | Baixa |

**(b) Colunas `[SEM_PROTEÇÃO]` — classificação [SEM VALIDAÇÃO]**

| Tabela.coluna | Risco normativo |
|---|---|
| `despesas.subtipo_despesa` | Alta — texto livre paralelo à subrubrica oficial |
| `orcamento.fonte_nome` | Baixa |
| `propriedade_intelectual.fonte_custeio` | Média — Edital 29.3-I (custos de PI pelas instituições, não pela CAPES) |
| `bolsas_cotas.modalidade` | Média — fora do domínio de modalidades do Edital 13.3/13.4 |
| `bolsas_mobilidade.pais_origem` | Baixa |
| `bolsas_mobilidade.bolsa_origem_id` | Média — cadeia de renovação (36 meses) sem verificação de mesma modalidade/beneficiário |
| `missoes_trabalho.pais_origem` | Baixa (exigido por `ck_missoes_fluxo_pais` para `IN`, sem domínio) |
| `missoes_trabalho.recebe_diaria_outra_fonte` | A radiografia marca `[SEM_PROTEÇÃO]`, mas lista `ck_missoes_sem_diaria_outra_fonte` — considerado [DB] |
| `diagnostico_mobilidade.modalidade` | Baixa |
| `beneficiarios.origem` | Baixa |
| `acordos_cooperacao.nivel_abrangencia` | Baixa (há `validar_nivel_abrangencia` no schema) |
| `visibilidade_internacional.papel_participacao` | Baixa |
| `plano_acao_pei.papel` | Baixa |
| `dimensao_indicador.fonte_auto` | Média — origem do indicador não rastreável |
| `dimensao_indicador.situacao_atual_qualitativa` | Média — Manual do Sistema 8 prevê opções pré-definidas |
| `dimensao_baseline_item.fonte` | Média — origem do baseline não rastreável |

**(c) Campos financeiros sem `CheckConstraint` de sinal/limite** (complemento exigido pela Seção 7): `orcamento.aprovado`, `executado`, `solicitado`, `valor_empenhado` (sem `≥ 0` e sem `executado ≤ aprovado`); `despesas.valor` (sem `> 0`); `repasses.valor_repassado` (sem `> 0`); `bolsas_mobilidade.valor_*` e `valor_total_concessao` (apenas `ge=0` no schema); `missoes_trabalho.valor_*` (apenas `ge=0` no schema); `contrapartidas.valor_estimado`, `faps.valor_*` (sem `≥ 0` no banco); `bolsas_cotas.valor_unitario`, `valor_total`, `valor_original_aprovado` (sem constraint; sem `valor_total = quantidade × valor_unitario`); `propriedade_intelectual.valor_*`. Apenas `devolucoes.valor > 0` e os limites de saque/TED/boleto de `despesas` existem no banco.

### 6.4 Isolamento multi-tenant (`RISCO_TENANT` e `VAZAMENTO_TENANT`)

**Severidade: Crítica para todos os itens.** A radiografia registra **160** rotas de escrita `RISCO_TENANT` (autenticadas por `obter_usuario_logado`, sem confronto entre o usuário e o `rede_id` do path) e **1** `VAZAMENTO_TENANT` (`POST /api/coletores/executar`). `verificar_pertencimento_rede` está importado em `colecoes_relacionais.py:21`, mas não é chamado nas 65 rotas dinâmicas. Na fase de execução, uma conta autenticada de **qualquer** rede pode criar, alterar ou excluir registros financeiros, de bolsistas e documentos de outra rede.

| Router | Nº de rotas | Dados expostos/alteráveis | Natureza do dado (Edital 30.2/30.3; Anexos VIII/IX 2.1) |
|---|---:|---|---|
| `colecoes_relacionais.py` | 39 | `riscos`, `reunioes`, **`termos`**, **`despesas`**, **`repasses`**, `comunicacao_ppgs`, `acolhimento_iah`, `propriedade_intelectual`, **`documentos`**, `editais_internos`, `bolsas_cotas`, **`beneficiarios`**, `diagnostico_swot` (POST/PUT/DELETE de cada) | Financeiro (prestação de contas), instrumentos jurídicos, **dados pessoais e sensíveis de beneficiários** (CPF, passaporte, data de nascimento, endereço, raça/cor, PcD) |
| `cooperacao.py` | 19 | Acordos, parcerias, cotutelas, bancas (nome de discentes), projetos, redes, visibilidade | Dados acadêmicos e pessoais (nomes) |
| `planejamento.py` | 15 | Temas, planos, **projetos (CPF do coordenador, declarações do Anexo X)**, PEI, vínculos de PPG | Dados pessoais; elegibilidade |
| `governanca.py` | 15 | Comitês, **membros**, plano, **marcos (prazos CAPES)**, comunicação, compartilhamentos | Governança; prazos que suspendem recursos |
| `mobilidade.py` | 12 | Diagnóstico, **bolsas (beneficiário, valores)**, **missões (valores, diárias)**, editais internos | Financeiro e dados pessoais de bolsistas |
| `orcamento.py` | 12 | Parâmetros (teto), contrapartidas, FAPs, cotas de bolsas, envelopes `/api/rede/{rede}/orcamentos` | Financeiro |
| `casa.py` | 9 | Eventos, presenças de estrangeiros (nomes), acolhimento | Dados pessoais |
| `diagnostico.py` | 7 | Diagnóstico de IES, governança | Institucional |
| `curriculo.py` | 6 | Disciplinas, iniciativas | Acadêmico |
| `impacto.py` | 6 | Parceiros, produções de impacto | Institucional |
| `indicadores.py` | 6 | Baselines e indicadores (base das avaliações) | Integridade da avaliação |
| `producoes.py` | 6 | Produções e **PI (ganhos econômicos)** | Sigilo de PI (Edital 30.2) |
| `relatorios.py` | 3 | Relatórios de prestação de contas | Prestação de contas |
| `configuracoes.py` | 1 | `PUT /api/configuracoes/{rede}` — **vigência e datas do Termo de Outorga** (base do cálculo de todos os marcos) | Integridade de prazos |
| `lgpd.py` | 1 | **`DELETE /api/lgpd/{rede}/beneficiarios/{id}/eliminacao`** | **Eliminação de dados pessoais de outra rede** (LGPD) |
| `membros.py` | 1 | `PUT /api/membros/{rede}/notificacoes/{id}/lida` | Baixo impacto |
| `uploads.py` | 1 | `POST /api/{rede}/upload/{categoria}` (legado) | Arquivos |
| `coletores.py` | 1 | **`POST /api/coletores/executar` — `VAZAMENTO_TENANT`**: sem `usuario_eh_plataforma` e sem `verificar_pertencimento_rede`; sem `rede` na query, dispara coletores em todas as redes ativas | Execução cross-tenant de rotinas que gravam em `colecoes_documentos` (beneficiários/ORCID, produções, comunicação, PPGs) |
| **Total** | **160** | | |

Riscos correlatos (não contabilizados como `RISCO_TENANT` pela radiografia):
- `POST /api/upload` sem `rede` no Form cria arquivo sem vínculo de tenant (`CONDICIONAL`, radiografia 3.2/3.3) — Média.
- `POST /api/membros/solicitar-comite-gestor` é público, com `rede` vindo do body — permite injetar solicitações em qualquer rede — Média.
- `verificar_pertencimento_rede` consulta `colecoes_documentos` (`membros`) e não `membros_comite` — a autorização depende da base legada — Alta.
- A radiografia (Seção 3.2) mapeia apenas rotas de **escrita**; o isolamento das rotas `GET` (leitura de beneficiários, bolsas, despesas) **não consta na radiografia** — limitação desta auditoria.

### 6.5 Catálogo integral dos 176 validadores e classificação normativa

Critério: validador com regra normativa identificada e ATIVO = "Regra aplicada no backend"; com regra e ÓRFÃO = "[SEM VALIDAÇÃO] efetiva"; validador sem lastro normativo = `NÃO CONSTA NA BASE NORMATIVA`; normalizadores e saneadores técnicos (aliases, strings vazias, enums) = "técnico".

| # | Arquivo | Classe | Validador | Status (radiografia) | Regra normativa protegida | Classificação |
|---:|---|---|---|---|---|---|
| 1 | `casa.py` | `EventoIaHBase` | `normalizar_tipo_evento` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 2 | `casa.py` | `EventoIaHUpdate` | `normalizar_tipo_evento_update` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 3 | `casa.py` | `PresencaEstrangeiroBase` | `limpar_strings_vazias` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 4 | `casa.py` | `PresencaEstrangeiroBase` | `normalizar_categoria` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 5 | `casa.py` | `PresencaEstrangeiroBase` | `sincronizar_flag_mobilidade` | ATIVO | Anexo III Dim. 4 / Anexo II 2.3.2-g (presença exceto mobilidade formal) | Regra aplicada no backend |
| 6 | `casa.py` | `PresencaEstrangeiroUpdate` | `limpar_strings_vazias_update` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 7 | `casa.py` | `AcolhimentoIahBase` | `_vazio_para_none` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 8 | `configuracao.py` | `PainelConfigBase` | `validar_datas_vigencia` | ATIVO | Edital 6.2 (vigência da rede) | Regra aplicada no backend |
| 9 | `configuracao.py` | `PainelConfigUpdate` | `validar_datas_vigencia` | ATIVO | Edital 6.2 (vigência da rede) | Regra aplicada no backend |
| 10 | `cooperacao.py` | `AcordoCooperacaoBase` | `mapear_checkbox_nao_academico` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 11 | `cooperacao.py` | `AcordoCooperacaoBase` | `validar_nivel_abrangencia` | ATIVO | Sem lastro direto (nível de abrangência do acordo) — NÃO CONSTA | NÃO CONSTA NA BASE NORMATIVA |
| 12 | `cooperacao.py` | `AcordoCooperacaoBase` | `limpar_strings_vazias` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 13 | `cooperacao.py` | `AcordoCooperacaoBase` | `normalizar_regiao` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 14 | `cooperacao.py` | `AcordoCooperacaoBase` | `normalizar_tipo_parceria` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 15 | `cooperacao.py` | `AcordoCooperacaoCreate` | `limpar_cotutela_vazios` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 16 | `cooperacao.py` | `AcordoCooperacaoCreate` | `derivar_regiao_e_brics` | ATIVO | Anexo II 2.3.2-b (regiões + BRICS) | Regra aplicada no backend |
| 17 | `cooperacao.py` | `AcordoCooperacaoUpdate` | `limpar_strings_vazias_update` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 18 | `cooperacao.py` | `CotutelaDuplaTitulacaoBase` | `normalizar_tipo_titulacao` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 19 | `cooperacao.py` | `BancaInternacionalBase` | `validar_tipo_participacao` | ATIVO | Anexo III Dim. 2 (bancas) | Regra aplicada no backend |
| 20 | `cooperacao.py` | `BancaInternacionalBase` | `normalizar_nivel` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 21 | `cooperacao.py` | `BancaInternacionalBase` | `normalizar_formato` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 22 | `cooperacao.py` | `BancaInternacionalBase` | `derivar_brics_de_continente_e_pais` | ATIVO | Anexo II 2.3.2-b/c (BRICS) | Regra aplicada no backend |
| 23 | `cooperacao.py` | `BancaInternacionalUpdate` | `validar_tipo_participacao_upd` | ATIVO | Anexo III Dim. 2 (bancas) | Regra aplicada no backend |
| 24 | `cooperacao.py` | `ProjetoCooperacaoAcademicaBase` | `normalizar_aliases` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 25 | `cooperacao.py` | `ProjetoCooperacaoAcademicaBase` | `normalizar_fomento` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 26 | `cooperacao.py` | `ProjetoCooperacaoAcademicaBase` | `validar_status_proj` | ATIVO | Sem lastro (status de projeto de cooperação) | NÃO CONSTA NA BASE NORMATIVA |
| 27 | `cooperacao.py` | `ProjetoCooperacaoAcademicaBase` | `validar_ao_menos_uma_data` | ATIVO | Anexo II 2.3.2-e (recorte temporal 2017–2024) | Regra aplicada no backend |
| 28 | `cooperacao.py` | `ProjetoCooperacaoAcademicaBase` | `derivar_brics_de_continente_e_pais` | ATIVO | Anexo II 2.3.2-b/c (BRICS) | Regra aplicada no backend |
| 29 | `cooperacao.py` | `ProjetoCooperacaoAcademicaUpdate` | `normalizar_fomento_update` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 30 | `cooperacao.py` | `ProjetoCooperacaoAcademicaUpdate` | `validar_status_update` | ATIVO | Sem lastro (status) | NÃO CONSTA NA BASE NORMATIVA |
| 31 | `cooperacao.py` | `RedeInternacionalBase` | `normalizar_aliases_e_geo` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 32 | `cooperacao.py` | `RedeInternacionalBase` | `validar_papel` | ATIVO | Sem lastro (papel em rede internacional) | NÃO CONSTA NA BASE NORMATIVA |
| 33 | `cooperacao.py` | `RedeInternacionalBase` | `validar_status_rede` | ATIVO | Sem lastro | NÃO CONSTA NA BASE NORMATIVA |
| 34 | `cooperacao.py` | `RedeInternacionalUpdate` | `validar_papel_upd` | ATIVO | Sem lastro | NÃO CONSTA NA BASE NORMATIVA |
| 35 | `cooperacao.py` | `RedeInternacionalUpdate` | `validar_status_upd` | ATIVO | Sem lastro | NÃO CONSTA NA BASE NORMATIVA |
| 36 | `cooperacao.py` | `VisibilidadeInternacionalBase` | `normalizar_aliases_e_geo` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 37 | `cooperacao.py` | `VisibilidadeInternacionalBase` | `validar_tipo_registro` | ATIVO | Anexo III Dim. 2 (eventos no exterior) | Regra aplicada no backend |
| 38 | `cooperacao.py` | `VisibilidadeInternacionalUpdate` | `validar_tipo_upd` | ATIVO | Anexo III Dim. 2 / Dim. 1 | Regra aplicada no backend |
| 39 | `curriculo.py` | `IniciativaIocBase` | `normalizar_tipo` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 40 | `curriculo.py` | `IniciativaIocUpdate` | `normalizar_tipo_update` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 41 | `diagnostico.py` | `DiagnosticoIesBase` | `derivar_regiao_de_uf` | ATIVO | Edital 4.2/4.3 (região da sede); Anexo I def. 39 | Regra aplicada no backend |
| 42 | `diagnostico.py` | `DiagnosticoIesUpdate` | `derivar_regiao_de_uf` | ATIVO | Edital 4.2/4.3 (região da sede); Anexo I def. 39 | Regra aplicada no backend |
| 43 | `diagnostico.py` | `ComposicaoRedePayload` | `validar_composicao_rede` | ÓRFÃO | Edital 4.1, 4.2, 4.5 (composição 4–6 IES e regiões) | [SEM VALIDAÇÃO] efetiva |
| 44 | `diagnostico.py` | `GovernancaIesBase` | `normalizar_ppgs_vazios` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 45 | `diagnostico.py` | `GovernancaIesCreate` | `validar_regras_governanca_ies` | ATIVO | Edital 9.1-VI/VII (unidade de RI, capacitação linguística); Anexo II 2.3.2-h | Regra aplicada no backend |
| 46 | `diagnostico.py` | `GovernancaIesUpdate` | `normalizar_ppgs_vazios_upd` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 47 | `governanca.py` | `MembroComiteBase` | `normalizar_papel` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 48 | `governanca.py` | `MembroComiteBase` | `validar_presidencia_comite_gestor` | ATIVO | Edital 10.2 (presidência pelo PR da coordenadora) | Regra aplicada no backend |
| 49 | `governanca.py` | `ComiteBase` | `normalizar_tipo` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 50 | `governanca.py` | `PlanoGovernancaBase` | `mapear_aliases_frontend` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 51 | `governanca.py` | `MarcoGovernancaBase` | `normalizar_tipo_marco` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 52 | `governanca.py` | `MarcoGovernancaBase` | `normalizar_status` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 53 | `governanca.py` | `MarcoGovernancaBase` | `validar_percentual_metas_capes` | ATIVO | Edital 27.3 (≥ 80%) | Regra aplicada no backend |
| 54 | `governanca.py` | `MarcoGovernancaUpdate` | `normalizar_tipo_marco` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 55 | `governanca.py` | `MarcoGovernancaUpdate` | `normalizar_status` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 56 | `governanca.py` | `MarcoGovernancaUpdate` | `validar_percentual_metas_capes` | ATIVO | Edital 27.3 (≥ 80%) | Regra aplicada no backend |
| 57 | `governanca.py` | `AcaoComunicacaoBase` | `normalizar_tipo_midia` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 58 | `governanca.py` | `AcaoComunicacaoBase` | `normalizar_idioma` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 59 | `governanca.py` | `AcaoComunicacaoUpdate` | `normalizar_tipo_midia` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 60 | `governanca.py` | `AcaoComunicacaoUpdate` | `normalizar_idioma` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 61 | `governanca.py` | `PlanoGovernancaRedeCreate` | `validar_campos_obrigatorios_governanca_rede` | ÓRFÃO | Edital 12.1.9–12.1.18 (Plano de Governança) | [SEM VALIDAÇÃO] efetiva |
| 62 | `governanca.py` | `RiscoInstitucionalCreate` | `sincronizar_titulo_descricao` | ÓRFÃO | Normalização/saneamento técnico — sem regra normativa própria | [SEM VALIDAÇÃO] (técnico) |
| 63 | `governanca.py` | `RiscoInstitucionalCreate` | `validar_campos_obrigatorios_risco` | ÓRFÃO | Edital 12.1.18 (gestão de riscos) | [SEM VALIDAÇÃO] efetiva |
| 64 | `governanca.py` | `CompartilhamentoInfraestruturaBase` | `normalizar_aliases` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 65 | `governanca.py` | `CompartilhamentoInfraestruturaBase` | `validar_tipo_infraestrutura` | ATIVO | Edital 7.1-II (compartilhamento de infraestrutura) | Regra aplicada no backend |
| 66 | `governanca.py` | `CompartilhamentoInfraestruturaBase` | `validar_ies_distintas` | ATIVO | Edital 7.1-II | Regra aplicada no backend |
| 67 | `governanca.py` | `CompartilhamentoInfraestruturaUpdate` | `validar_tipo_upd` | ATIVO | Anexo III Dim. 2 / Dim. 1 | Regra aplicada no backend |
| 68 | `impacto.py` | `ParceiroNaoAcademicoBase` | `normalizar_tipo_entidade` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 69 | `indicadores.py` | `DimensaoIndicadorBase` | `validar_estrutura_meta_por_tipo` | ATIVO | Manual do Sistema 8 (indicador qualitativo × quantitativo) | Regra aplicada no backend |
| 70 | `indicadores.py` | `DimensaoIndicadorCreate` | `validar_estrutura_meta_por_tipo_create` | ATIVO | Manual do Sistema 8 | Regra aplicada no backend |
| 71 | `indicadores.py` | `DimensaoIndicadorUpdate` | `validar_estrutura_meta_por_tipo` | ATIVO | Manual do Sistema 8 (indicador qualitativo × quantitativo) | Regra aplicada no backend |
| 72 | `indicadores.py` | `DimensaoIndicadorResponse` | `calcular_metricas_meta` | ATIVO | Edital 27.3 (cumprimento de metas) | Regra aplicada no backend |
| 73 | `membros.py` | `CadastrarMembroPayload` | `_validar_cpf` | ATIVO | Anexos X/XI (qualificação do outorgado: CPF) | Regra aplicada no backend |
| 74 | `membros.py` | `CadastrarMembroPayload` | `_validar_email` | ATIVO | Anexos X/XI (domicílio eletrônico) | Regra aplicada no backend |
| 75 | `membros.py` | `AlterarMembroPayload` | `_validar_cpf` | ATIVO | Anexos X/XI (qualificação do outorgado: CPF) | Regra aplicada no backend |
| 76 | `membros.py` | `AlterarMembroPayload` | `_validar_email` | ATIVO | Anexos X/XI (domicílio eletrônico) | Regra aplicada no backend |
| 77 | `membros.py` | `DesativarMembroPayload` | `_validar_email` | ATIVO | Anexos X/XI (domicílio eletrônico) | Regra aplicada no backend |
| 78 | `membros.py` | `ReenviarConvitePayload` | `_validar_email` | ATIVO | Anexos X/XI (domicílio eletrônico) | Regra aplicada no backend |
| 79 | `membros.py` | `SolicitarComiteGestorPayload` | `_validar_email` | ATIVO | Anexos X/XI (domicílio eletrônico) | Regra aplicada no backend |
| 80 | `membros.py` | `HashCpfPayload` | `_validar_cpf` | ATIVO | Anexos X/XI (qualificação do outorgado: CPF) | Regra aplicada no backend |
| 81 | `mobilidade.py` | `DiagnosticoMobilidadeBase` | `normalizar_continente` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 82 | `mobilidade.py` | `DiagnosticoMobilidadeBase` | `normalizar_fluxo` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 83 | `mobilidade.py` | `DiagnosticoMobilidadeBase` | `derivar_brics_de_continente_e_pais` | ATIVO | Anexo II 2.3.2-b/c (BRICS) | Regra aplicada no backend |
| 84 | `mobilidade.py` | `DiagnosticoMobilidadeUpdate` | `normalizar_continente_upd` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 85 | `mobilidade.py` | `DiagnosticoMobilidadeUpdate` | `normalizar_fluxo_upd` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 86 | `mobilidade.py` | `BolsaMobilidadeBase` | `mapear_aliases_frontend` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 87 | `mobilidade.py` | `BolsaMobilidadeBase` | `normalizar_mod` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 88 | `mobilidade.py` | `BolsaMobilidadeBase` | `normalizar_fluxo_bolsa` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 89 | `mobilidade.py` | `BolsaMobilidadeBase` | `derivar_continente_brics` | ATIVO | Anexo III Dim. 5 (continente/BRICS) | Regra aplicada no backend |
| 90 | `mobilidade.py` | `BolsaMobilidadeBase` | `validar_duracao_modalidade` | ATIVO | Edital 13.3 e 13.4 (durações) | Regra aplicada no backend |
| 91 | `mobilidade.py` | `BolsaMobilidadeBase` | `calcular_valor_total_anexos_vi_vii` | ATIVO | Anexos VI e VII (referência orçamentária) — ver Seção 2.3.b | Regra aplicada no backend |
| 92 | `mobilidade.py` | `BolsaMobilidadeBase` | `validar_fracionamento_pvb` | ATIVO | Edital 13.4-I (até 3 períodos) | Regra aplicada no backend |
| 93 | `mobilidade.py` | `BolsaMobilidadeBase` | `validar_renovacao_36_meses` | ATIVO | Edital 13.4-II/III (36 meses) | Regra aplicada no backend |
| 94 | `mobilidade.py` | `BolsaMobilidadeBase` | `calcular_intersticio` | ATIVO | Anexo XI XXIII–XXIV; Portaria 289/2018 | Regra aplicada no backend |
| 95 | `mobilidade.py` | `BolsaMobilidadeBase` | `validar_retorno_60_dias` | ATIVO | Anexo XI XXIII; Portaria 289/2018 Art. 95 | Regra aplicada no backend |
| 96 | `mobilidade.py` | `BolsaMobilidadeUpdate` | `mapear_aliases_frontend` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 97 | `mobilidade.py` | `BolsaMobilidadeUpdate` | `normalizar_mod_upd` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 98 | `mobilidade.py` | `BolsaMobilidadeUpdate` | `validar_duracao_modalidade` | ATIVO | Edital 13.3 e 13.4 (durações) | Regra aplicada no backend |
| 99 | `mobilidade.py` | `BolsaMobilidadeUpdate` | `normalizar_fluxo_upd` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 100 | `mobilidade.py` | `MissaoTrabalhoBase` | `validar_duracao_missao` | ATIVO | Edital 13.2; Manual AUXPE 3.1 (7–20 dias) | Regra aplicada no backend |
| 101 | `mobilidade.py` | `MissaoTrabalhoBase` | `derivar_continente_brics` | ATIVO | Anexo III Dim. 5 (continente/BRICS) | Regra aplicada no backend |
| 102 | `mobilidade.py` | `MissaoTrabalhoBase` | `validar_regras_auxpe_missao` | ATIVO | Manual AUXPE 3.2 (½ diária; beneficiários) | Regra aplicada no backend |
| 103 | `mobilidade.py` | `MissaoTrabalhoBase` | `validar_nivel_alocacao_exclusivo` | ATIVO | Edital 13.6 (nível de alocação) | Regra aplicada no backend |
| 104 | `mobilidade.py` | `MissaoTrabalhoBase` | `validar_grupo_pais_e_teto_diaria` | ATIVO | Portaria 132/2016 Anexo; Anexo V Tabela II | Regra aplicada no backend |
| 105 | `mobilidade.py` | `MissaoTrabalhoBase` | `vedar_missao_nacional_com_recurso_capes` | ATIVO | FAQ III P25 | Regra aplicada no backend |
| 106 | `mobilidade.py` | `MissaoTrabalhoBase` | `validar_beneficiario_e_membro_comite` | ATIVO | Manual AUXPE 3.2 (só membros do CG/CA) | Regra aplicada no backend |
| 107 | `mobilidade.py` | `MissaoTrabalhoUpdate` | `validar_duracao_missao_upd` | ATIVO | Edital 13.2 | Regra aplicada no backend |
| 108 | `mobilidade.py` | `MissaoTrabalhoUpdate` | `validar_regras_auxpe_missao` | ATIVO | Manual AUXPE 3.2 (½ diária; beneficiários) | Regra aplicada no backend |
| 109 | `mobilidade.py` | `MissaoTrabalhoUpdate` | `validar_nivel_alocacao_exclusivo` | ATIVO | Edital 13.6 (nível de alocação) | Regra aplicada no backend |
| 110 | `mobilidade.py` | `EditalInternoBase` | `_vazio_para_none` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 111 | `mobilidade.py` | `EditalInternoBase` | `validar_requisitos_item_16` | ATIVO | Edital 16.1-I a IV | Regra aplicada no backend |
| 112 | `mobilidade.py` | `EditalInternoCreate` | `exigir_declaracao_lei_15124` | ATIVO | Edital 16.2 (Lei 15.124/2025) | Regra aplicada no backend |
| 113 | `mobilidade.py` | `EditalInternoUpdate` | `_vazio_para_none_upd` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 114 | `mobilidade.py` | `EditalInternoUpdate` | `validar_requisitos_item_16` | ATIVO | Edital 16.1-I a IV | Regra aplicada no backend |
| 115 | `orcamento.py` | `OrcamentoBase` | `normalizar_orcamento` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 116 | `orcamento.py` | `OrcamentoBase` | `validar_recurso_nivel_exclusivo` | ATIVO | Edital 13.6 | Regra aplicada no backend |
| 117 | `orcamento.py` | `OrcamentoCreate` | `validar_rubrica_oficial` | ATIVO | Edital 13.1 (rubricas) | Regra aplicada no backend |
| 118 | `orcamento.py` | `OrcamentoCreate` | `validar_instrumento_por_nivel` | ATIVO | Edital 13.1.1 alterado; Manual AUXPE 2 | Regra aplicada no backend |
| 119 | `orcamento.py` | `OrcamentoUpdate` | `validar_rubrica_oficial` | ATIVO | Edital 13.1 (rubricas) | Regra aplicada no backend |
| 120 | `orcamento.py` | `OrcamentoUpdate` | `validar_instrumento_por_nivel` | ATIVO | Edital 13.1.1 alterado; Manual AUXPE 2 | Regra aplicada no backend |
| 121 | `orcamento.py` | `RegistrarDespesaPayload` | `vedar_capital_e_bolsa_em_custeio` | ATIVO | Edital 13.5-I; Manual AUXPE 3.2.4 I e XVIII | Regra aplicada no backend |
| 122 | `orcamento.py` | `RegistrarDespesaPayload` | `validar_subrubrica_e_justificativa` | ATIVO | Manual AUXPE 3.2.1.1 e 3.2.4 (justificativa) | Regra aplicada no backend |
| 123 | `orcamento.py` | `RegistrarDespesaPayload` | `validar_checklist_vedacoes` | ATIVO | Manual AUXPE 3.2.4 (vedações) — rol divergente (Seção 2.5) | Regra aplicada no backend |
| 124 | `orcamento.py` | `RegistrarDespesaPayload` | `vedar_transferencia_mesmo_titular` | ATIVO | Manual AUXPE 4 (vedada transferência ao mesmo titular) | Regra aplicada no backend |
| 125 | `orcamento.py` | `ContrapartidaCreate` | `normalizar_ies_contrapartida` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 126 | `orcamento.py` | `FapCreate` | `normalizar_itens_fomentados` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 127 | `orcamento.py` | `BolsaCotaBase` | `_vazio_para_none` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 128 | `pedidos.py` | `SolicitacaoBolsaPayload` | `validar_vigencia_capes` | ÓRFÃO | Edital 13.3/13.4 | [SEM VALIDAÇÃO] efetiva |
| 129 | `pedidos.py` | `PedidoGenericoPayload` | `validar_regras_bolsa` | ÓRFÃO | Edital 13.3/13.4 | [SEM VALIDAÇÃO] efetiva |
| 130 | `planejamento.py` | `TemaBase` | `sincronizar_coordenador` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 131 | `planejamento.py` | `TemaBase` | `normalizar_ods` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 132 | `planejamento.py` | `TemaBase` | `normalizar_listas_str` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 133 | `planejamento.py` | `TemaBase` | `validar_vinculo_coordenador_tema` | ATIVO | Anexo I def. 5 (restrição de aposentado: NÃO CONSTA para tema) | Regra aplicada no backend |
| 134 | `planejamento.py` | `TemaCreate` | `validar_vinculo_ods_ou_politica` | ATIVO | Edital 12.1.3.1; Manual do Sistema 5.1 | Regra aplicada no backend |
| 135 | `planejamento.py` | `TemaUpdate` | `validar_vinculo_coordenador_tema` | ATIVO | Anexo I def. 5 (restrição de aposentado: NÃO CONSTA para tema) | Regra aplicada no backend |
| 136 | `planejamento.py` | `PlanoAcaoBase` | `normalizar_ods_plano` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 137 | `planejamento.py` | `PlanoAcaoBase` | `normalizar_politicas_plano` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 138 | `planejamento.py` | `PlanoAcaoCreate` | `sincronizar_tema_nome` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 139 | `planejamento.py` | `PlanoAcaoCreate` | `validar_plano_create` | ATIVO | Edital 12.1.6 (metas, prazos, indicadores) | Regra aplicada no backend |
| 140 | `planejamento.py` | `PlanoAcaoUpdate` | `validar_progresso_0_100` | ATIVO | Sem lastro (percentual de progresso) | NÃO CONSTA NA BASE NORMATIVA |
| 141 | `planejamento.py` | `PlanoAcaoUpdate` | `validar_plano_update` | ATIVO | Edital 12.1.6 | Regra aplicada no backend |
| 142 | `planejamento.py` | `PlanoAcaoResponse` | `calcular_alerta_80` | ATIVO | Edital 27.3 (≥ 80%) | Regra aplicada no backend |
| 143 | `planejamento.py` | `PlanoAcaoPeiBase` | `normalizar_data_envio` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 144 | `planejamento.py` | `PlanoAcaoPeiCreate` | `validar_regras_criacao` | ATIVO | Alteração 2 item 20.3-II (PEI alinhado ao PDI) | Regra aplicada no backend |
| 145 | `planejamento.py` | `PlanoAcaoPeiUpdate` | `normalizar_data_envio_upd` | ÓRFÃO | Normalização/saneamento técnico — sem regra normativa própria | [SEM VALIDAÇÃO] (técnico) |
| 146 | `planejamento.py` | `PlanoAcaoPeiUpdate` | `validar_regras_atualizacao` | ÓRFÃO | Alteração 2 item 20.3-II | [SEM VALIDAÇÃO] efetiva |
| 147 | `planejamento.py` | `TemaPpgBase` | `normalizar_nota` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 148 | `planejamento.py` | `TemaPpgBase` | `validar_elegibilidade_ppg_faq_iii` | ATIVO | FAQ III P15–P17; Edital 4.7.4 | Regra aplicada no backend |
| 149 | `planejamento.py` | `TemaPpgBase` | `derivar_idhm_por_municipio` | ATIVO | Anexo II 3.1.2 (IDH-M ≤ 0,699) | Regra aplicada no backend |
| 150 | `planejamento.py` | `TemaPpgCreate` | `validar_texto_obrigatorio` | ATIVO | Edital 12.1.4 (lista de PPGs) | Regra aplicada no backend |
| 151 | `planejamento.py` | `ProjetoBase` | `normalizar_aliases_projeto` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 152 | `planejamento.py` | `ProjetoBase` | `validar_elegibilidade_coordenador_anexo_x` | ATIVO | Anexo X Cláusula Terceira | Regra aplicada no backend |
| 153 | `planejamento.py` | `ProjetoUpdate` | `normalizar_aliases_projeto` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 154 | `planejamento.py` | `ProjetoUpdate` | `validar_elegibilidade_coordenador_anexo_x` | ATIVO | Anexo X Cláusula Terceira | Regra aplicada no backend |
| 155 | `planejamento.py` | `ProjetoResponse` | `preencher_tema_alias` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 156 | `producoes.py` | `ProducaoIntelectualBase` | `normalizar_fase` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 157 | `producoes.py` | `ProducaoIntelectualBase` | `normalizar_categoria` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 158 | `producoes.py` | `ProducaoIntelectualBase` | `validar_tipo_subtipo_manual` | ATIVO | Anexo III Dim. 6 (tipos de produção) | Regra aplicada no backend |
| 159 | `producoes.py` | `ProducaoIntelectualCreate` | `validar_cotas_producao_anexo_ii` | ATIVO | Anexo II 2.4.1 (3 por tema; 90; 50%) | Regra aplicada no backend |
| 160 | `producoes.py` | `ProducaoIntelectualUpdate` | `validar_tipo_subtipo_manual` | ATIVO | Anexo III Dim. 6 (tipos de produção) | Regra aplicada no backend |
| 161 | `producoes.py` | `PropriedadeIntelectualBase` | `_vazio_para_none` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 162 | `producoes.py` | `PropriedadeIntelectualBase` | `validar_regras_pi_item_29_3` | ATIVO | Edital 29.3 | Regra aplicada no backend |
| 163 | `producoes.py` | `PropriedadeIntelectualUpdate` | `_vazio_para_none_upd` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 164 | `producoes.py` | `PropriedadeIntelectualUpdate` | `validar_regras_pi_item_29_3` | ATIVO | Edital 29.3 | Regra aplicada no backend |
| 165 | `relatorios.py` | `RelatorioPrestacaoContasCreate` | `normalizar_aliases` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 166 | `relatorios.py` | `RelatorioPrestacaoContasCreate` | `exigir_justificativa_abaixo_80` | ATIVO | Edital 27.3 (justificativa) | Regra aplicada no backend |
| 167 | `relatorios.py` | `RelatorioPrestacaoContasUpdate` | `normalizar_aliases` | ÓRFÃO | Normalização/saneamento técnico — sem regra normativa própria | [SEM VALIDAÇÃO] (técnico) |
| 168 | `relatorios.py` | `EnvioRelatorioPayload` | `bloquear_envio_sem_80_ou_justificativa` | ÓRFÃO | Edital 27.3 (≥ 80% ou justificativa) | [SEM VALIDAÇÃO] efetiva |
| 169 | `diagnostico.py` | `[módulo]` | `validar_composicao_rede` | ÓRFÃO | Edital 4.1, 4.2, 4.5 (composição 4–6 IES e regiões) | [SEM VALIDAÇÃO] efetiva |
| 170 | `membros.py` | `[módulo]` | `validar_cpf` | ATIVO | Anexos X/XI (CPF) | Regra aplicada no backend |
| 171 | `membros.py` | `[módulo]` | `validar_email` | ATIVO | Anexos X/XI (domicílio eletrônico) | Regra aplicada no backend |
| 172 | `mobilidade.py` | `[módulo]` | `normalizar_modalidade_bolsa` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 173 | `mobilidade.py` | `[módulo]` | `validar_regras_duracao_bolsa` | ATIVO | Normalização/saneamento técnico — sem regra normativa própria | NÃO CONSTA NA BASE NORMATIVA (técnico) |
| 174 | `pedidos.py` | `[módulo]` | `validar_regras_duracao_capes` | ÓRFÃO | Edital 13.3/13.4 | [SEM VALIDAÇÃO] efetiva |
| 175 | `pedidos.py` | `[módulo]` | `validar_payload_pedido_bolsa` | ÓRFÃO | Edital 13.3/13.4 | [SEM VALIDAÇÃO] efetiva |
| 176 | `producoes.py` | `[módulo]` | `validar_cotas_producao_anexo_ii` | ÓRFÃO | Anexo II 2.4.1 (3 por tema; 90; 50%) | [SEM VALIDAÇÃO] efetiva |

> ✓ SEÇÃO 6 CONCLUÍDA

---

## SEÇÃO 7 — MATRIZ DE LACUNAS, INCONSISTÊNCIAS E ROTEIRO DE AJUSTE

Matriz consolidada de **268** itens. Prefixos: `TEN` = Multi-tenant e LGPD (Seção 6.4); `DOC` = Conformidade documental (Seção 1); `FIN` = Regras financeiras (Seção 2); `DSC` = Campos descartados (Seções 3 e 6.2); `FRM` = Formulários e contratos (Seção 3); `DIM` = Monitoramento das dimensões (Seção 4); `MET` = Metas, marcos e painéis (Seção 5); `VAL` = Validadores órfãos (Seção 6.1); `EXT` = Schemas `extra='allow'` (Seção 6.2); `JSN` = JSONB indocumentados (Seção 3.4); `FK` = Integridade referencial (radiografia 1.3); `CK` = Campos financeiros sem CheckConstraint (Seção 6.3-c); `DOM` = Domínios sem proteção no banco (Seção 6.3); `KPI` = KPIs (radiografia 7.9).
Severidade conforme o protocolo: `Crítica` (conformidade legal, multi-tenant, LGPD), `Alta` (viola regra sem trava, risco de glosa), `Média` (lacuna parcial ou risco de 422/500), `Baixa` (UX/redundância).

| ID | Severidade | Arquivo Normativo (fonte exata + item/página) | Diagnóstico no Sistema (tabela/coluna/schema/endpoint/JS) | Ajuste no Banco/Migration | Ajuste no Schema/Router/Hook | Ajuste no Formulário/Dashboard |
|---|---|---|---|---|---|---|
| TEN-01 | Crítica | Edital 30.2 e 30.3; Anexos VIII/IX 2.1-c/d/e (LGPD) | RISCO_TENANT — `app/routers/casa.py` (9 rotas: `POST /api/casa/{rede_id}/eventos`, `PUT /api/casa/{rede_id}/eventos/{evento_id}`, `DELETE /api/casa/{rede_id}/eventos/{evento_id}`, `POST /api/casa/{rede_id}/estrangeiros`, `PUT /api/casa/{rede_id}/estrangeiros/{presenca_id}`, `DELETE /api/casa/{rede_id}/estrangeiros/{presenca_id}`, `POST /api/casa/{rede_id}/acolhimento`, `PUT /api/casa/{rede_id}/acolhimento/{acolhimento_id}`, `DELETE /api/casa/{rede_id}/acolhimento/{acolhimento_id}`). Dados: dados da rede | Opcional: Row-Level Security por `rede_id` nas tabelas particionadas | Adicionar dependência `Depends(verificar_pertencimento_rede)` (e papel de gestão quando aplicável) em todas as rotas listadas; teste automatizado de isolamento por rota | — |
| TEN-02 | Crítica | Edital 30.2 e 30.3; Anexos VIII/IX 2.1-c/d/e (LGPD) | VAZAMENTO_TENANT + RISCO_TENANT — `app/routers/coletores.py` (1 rotas: `POST /api/coletores/executar`). Dados: execução cross-tenant | Opcional: Row-Level Security por `rede_id` nas tabelas particionadas | Exigir `usuario_eh_plataforma` e `rede` obrigatória; rejeitar execução global por usuário comum | — |
| TEN-03 | Crítica | Edital 30.2 e 30.3; Anexos VIII/IX 2.1-c/d/e (LGPD) | RISCO_TENANT — `app/routers/configuracoes.py` (1 rotas: `PUT /api/configuracoes/{rede_id}`). Dados: datas-base dos marcos | Opcional: Row-Level Security por `rede_id` nas tabelas particionadas | Adicionar dependência `Depends(verificar_pertencimento_rede)` (e papel de gestão quando aplicável) em todas as rotas listadas; teste automatizado de isolamento por rota | — |
| TEN-04 | Crítica | Edital 30.2 e 30.3; Anexos VIII/IX 2.1-c/d/e (LGPD) | RISCO_TENANT — `app/routers/cooperacao.py` (19 rotas: `POST /api/cooperacao/{rede_id}/acordos`, `PUT /api/cooperacao/{rede_id}/acordos/{acordo_id}`, `DELETE /api/cooperacao/{rede_id}/acordos/{acordo_id}`, `POST /api/cooperacao/{rede_id}/parcerias`, `POST /api/cooperacao/{rede_id}/cotutelas`, `PUT /api/cooperacao/{rede_id}/cotutelas/{cotutela_id}`, `DELETE /api/cooperacao/{rede_id}/cotutelas/{cotutela_id}`, `POST /api/cooperacao/{rede_id}/bancas`, `PUT /api/cooperacao/{rede_id}/bancas/{banca_id}`, `DELETE /api/cooperacao/{rede_id}/bancas/{banca_id}`, `POST /api/cooperacao/{rede_id}/projetos-cooperacao`, `PUT /api/cooperacao/{rede_id}/projetos-cooperacao/{projeto_id}`, `DELETE /api/cooperacao/{rede_id}/projetos-cooperacao/{projeto_id}`, `POST /api/cooperacao/{rede_id}/redes-internacionais`, `PUT /api/cooperacao/{rede_id}/redes-internacionais/{item_id}`, `DELETE /api/cooperacao/{rede_id}/redes-internacionais/{item_id}`, `POST /api/cooperacao/{rede_id}/visibilidade-internacional`, `PUT /api/cooperacao/{rede_id}/visibilidade-internacional/{item_id}`, `DELETE /api/cooperacao/{rede_id}/visibilidade-internacional/{item_id}`). Dados: dados da rede | Opcional: Row-Level Security por `rede_id` nas tabelas particionadas | Adicionar dependência `Depends(verificar_pertencimento_rede)` (e papel de gestão quando aplicável) em todas as rotas listadas; teste automatizado de isolamento por rota | — |
| TEN-05 | Crítica | Edital 30.2 e 30.3; Anexos VIII/IX 2.1-c/d/e (LGPD) | RISCO_TENANT — `app/routers/curriculo.py` (6 rotas: `POST /api/curriculo/{rede_id}/disciplinas`, `PUT /api/curriculo/{rede_id}/disciplinas/{disciplina_id}`, `DELETE /api/curriculo/{rede_id}/disciplinas/{disciplina_id}`, `POST /api/curriculo/{rede_id}/iniciativas`, `PUT /api/curriculo/{rede_id}/iniciativas/{iniciativa_id}`, `DELETE /api/curriculo/{rede_id}/iniciativas/{iniciativa_id}`). Dados: dados da rede | Opcional: Row-Level Security por `rede_id` nas tabelas particionadas | Adicionar dependência `Depends(verificar_pertencimento_rede)` (e papel de gestão quando aplicável) em todas as rotas listadas; teste automatizado de isolamento por rota | — |
| TEN-06 | Crítica | Edital 30.2 e 30.3; Anexos VIII/IX 2.1-c/d/e (LGPD) | RISCO_TENANT — `app/routers/diagnostico.py` (7 rotas: `POST /api/diagnostico/{rede_id}`, `PUT /api/diagnostico/{rede_id}/ies/{ies}`, `PATCH /api/diagnostico/{rede_id}/ies/{ies}`, `POST /api/diagnostico/{rede_id}/ies/{ies}/submeter`, `POST /api/diagnostico/{rede_id}/governanca`, `PUT /api/diagnostico/{rede_id}/governanca/{governanca_id}`, `POST /api/diagnostico/{rede_id}/governanca/semear`). Dados: dados da rede | Opcional: Row-Level Security por `rede_id` nas tabelas particionadas | Adicionar dependência `Depends(verificar_pertencimento_rede)` (e papel de gestão quando aplicável) em todas as rotas listadas; teste automatizado de isolamento por rota | — |
| TEN-07 | Crítica | Edital 30.2 e 30.3; Anexos VIII/IX 2.1-c/d/e (LGPD) | RISCO_TENANT — `app/routers/governanca.py` (15 rotas: `POST /api/governanca/{rede_id}/comites`, `POST /api/governanca/{rede_id}/comites/{comite_id}/membros`, `DELETE /api/governanca/{rede_id}/comites/{comite_id}/membros/{membro_id}`, `PUT /api/governanca/{rede_id}/plano`, `POST /api/governanca/{rede_id}/plano`, `PUT /api/governanca/{rede_id}/plano/{plano_id}`, `POST /api/governanca/{rede_id}/marcos/inicializar`, `POST /api/governanca/{rede_id}/marcos`, `PUT /api/governanca/{rede_id}/marcos/{marco_id}`, `POST /api/governanca/{rede_id}/comunicacao`, `PUT /api/governanca/{rede_id}/comunicacao/{acao_id}`, `DELETE /api/governanca/{rede_id}/comunicacao/{acao_id}`, `POST /api/governanca/{rede_id}/compartilhamentos`, `PUT /api/governanca/{rede_id}/compartilhamentos/{item_id}`, `DELETE /api/governanca/{rede_id}/compartilhamentos/{item_id}`). Dados: membros e marcos | Opcional: Row-Level Security por `rede_id` nas tabelas particionadas | Adicionar dependência `Depends(verificar_pertencimento_rede)` (e papel de gestão quando aplicável) em todas as rotas listadas; teste automatizado de isolamento por rota | — |
| TEN-08 | Crítica | Edital 30.2 e 30.3; Anexos VIII/IX 2.1-c/d/e (LGPD) | RISCO_TENANT — `app/routers/impacto.py` (6 rotas: `POST /api/impacto/{rede_id}/parceiros`, `PUT /api/impacto/{rede_id}/parceiros/{parceiro_id}`, `DELETE /api/impacto/{rede_id}/parceiros/{parceiro_id}`, `POST /api/impacto/{rede_id}/producoes`, `PUT /api/impacto/{rede_id}/producoes/{producao_id}`, `DELETE /api/impacto/{rede_id}/producoes/{producao_id}`). Dados: dados da rede | Opcional: Row-Level Security por `rede_id` nas tabelas particionadas | Adicionar dependência `Depends(verificar_pertencimento_rede)` (e papel de gestão quando aplicável) em todas as rotas listadas; teste automatizado de isolamento por rota | — |
| TEN-09 | Crítica | Edital 30.2 e 30.3; Anexos VIII/IX 2.1-c/d/e (LGPD) | RISCO_TENANT — `app/routers/indicadores.py` (6 rotas: `POST /api/indicadores/{rede_id}/baselines`, `PUT /api/indicadores/{rede_id}/baselines/{baseline_id}`, `DELETE /api/indicadores/{rede_id}/baselines/{baseline_id}`, `POST /api/indicadores/{rede_id}`, `PUT /api/indicadores/{rede_id}/{indicador_id}`, `DELETE /api/indicadores/{rede_id}/{indicador_id}`). Dados: dados da rede | Opcional: Row-Level Security por `rede_id` nas tabelas particionadas | Adicionar dependência `Depends(verificar_pertencimento_rede)` (e papel de gestão quando aplicável) em todas as rotas listadas; teste automatizado de isolamento por rota | — |
| TEN-10 | Crítica | Edital 30.2 e 30.3; Anexos VIII/IX 2.1-c/d/e (LGPD) | RISCO_TENANT — `app/routers/lgpd.py` (1 rotas: `DELETE /api/lgpd/{rede_id}/beneficiarios/{beneficiario_id}/eliminacao`). Dados: eliminação de dados pessoais | Opcional: Row-Level Security por `rede_id` nas tabelas particionadas | Adicionar dependência `Depends(verificar_pertencimento_rede)` (e papel de gestão quando aplicável) em todas as rotas listadas; teste automatizado de isolamento por rota | — |
| TEN-11 | Crítica | Edital 30.2 e 30.3; Anexos VIII/IX 2.1-c/d/e (LGPD) | RISCO_TENANT — `app/routers/membros.py` (1 rotas: `PUT /api/membros/{rede}/notificacoes/{notif_id}/lida`). Dados: dados da rede | Opcional: Row-Level Security por `rede_id` nas tabelas particionadas | Adicionar dependência `Depends(verificar_pertencimento_rede)` (e papel de gestão quando aplicável) em todas as rotas listadas; teste automatizado de isolamento por rota | — |
| TEN-12 | Crítica | Edital 30.2 e 30.3; Anexos VIII/IX 2.1-c/d/e (LGPD) | RISCO_TENANT — `app/routers/mobilidade.py` (12 rotas: `POST /api/mobilidade/{rede_id}/diagnostico`, `PUT /api/mobilidade/{rede_id}/diagnostico/{diag_id}`, `DELETE /api/mobilidade/{rede_id}/diagnostico/{diag_id}`, `POST /api/mobilidade/{rede_id}/bolsas`, `PUT /api/mobilidade/{rede_id}/bolsas/{bolsa_id}`, `DELETE /api/mobilidade/{rede_id}/bolsas/{bolsa_id}`, `POST /api/mobilidade/{rede_id}/missoes`, `PUT /api/mobilidade/{rede_id}/missoes/{missao_id}`, `DELETE /api/mobilidade/{rede_id}/missoes/{missao_id}`, `POST /api/mobilidade/{rede_id}/editais-internos`, `PUT /api/mobilidade/{rede_id}/editais-internos/{edital_id}`, `DELETE /api/mobilidade/{rede_id}/editais-internos/{edital_id}`). Dados: bolsas e missões (financeiro + LGPD) | Opcional: Row-Level Security por `rede_id` nas tabelas particionadas | Adicionar dependência `Depends(verificar_pertencimento_rede)` (e papel de gestão quando aplicável) em todas as rotas listadas; teste automatizado de isolamento por rota | — |
| TEN-13 | Crítica | Edital 30.2 e 30.3; Anexos VIII/IX 2.1-c/d/e (LGPD) | RISCO_TENANT — `app/routers/orcamento.py` (12 rotas: `POST /api/orcamento/{rede_id}/parametros`, `POST /api/orcamento/{rede_id}/contrapartidas`, `DELETE /api/orcamento/{rede_id}/contrapartidas/{contrapartida_id}`, `POST /api/orcamento/{rede_id}/contrapartidas/pre-carregar`, `POST /api/orcamento/{rede_id}/faps`, `DELETE /api/orcamento/{rede_id}/faps/{fap_id}`, `POST /api/orcamento/{rede_id}/bolsas-cotas`, `PUT /api/orcamento/{rede_id}/bolsas-cotas/{cota_id}`, `DELETE /api/orcamento/{rede_id}/bolsas-cotas/{cota_id}`, `POST /api/rede/{rede_id}/orcamentos`, `PUT /api/rede/{rede_id}/orcamentos/{orcamento_id}`, `DELETE /api/rede/{rede_id}/orcamentos/{orcamento_id}`). Dados: financeiro | Opcional: Row-Level Security por `rede_id` nas tabelas particionadas | Adicionar dependência `Depends(verificar_pertencimento_rede)` (e papel de gestão quando aplicável) em todas as rotas listadas; teste automatizado de isolamento por rota | — |
| TEN-14 | Crítica | Edital 30.2 e 30.3; Anexos VIII/IX 2.1-c/d/e (LGPD) | RISCO_TENANT — `app/routers/planejamento.py` (15 rotas: `POST /api/planejamento/{rede_id}/temas`, `PUT /api/planejamento/{rede_id}/temas/{tema_nome}`, `DELETE /api/planejamento/{rede_id}/temas/{tema_nome}`, `POST /api/planejamento/{rede_id}/planos`, `PUT /api/planejamento/{rede_id}/planos/{plano_id}`, `DELETE /api/planejamento/{rede_id}/planos/{plano_id}`, `POST /api/planejamento/{rede_id}/planos/sincronizar-indicadores`, `POST /api/planejamento/{rede_id}/pei`, `POST /api/planejamento/{rede_id}/temas/{tema_nome}/ppgs`, `DELETE /api/planejamento/{rede_id}/temas/ppgs/{vinculo_id}`, `POST /api/planejamento/{rede_id}/projetos`, `PUT /api/planejamento/{rede_id}/projetos/{projeto_id}`, `DELETE /api/planejamento/{rede_id}/projetos/{projeto_id}`, `POST /api/rede/{rede_id}/tema_ppgs`, `DELETE /api/rede/{rede_id}/tema_ppgs/{vinculo_id}`). Dados: projetos (CPF/declarações) | Opcional: Row-Level Security por `rede_id` nas tabelas particionadas | Adicionar dependência `Depends(verificar_pertencimento_rede)` (e papel de gestão quando aplicável) em todas as rotas listadas; teste automatizado de isolamento por rota | — |
| TEN-15 | Crítica | Edital 30.2 e 30.3; Anexos VIII/IX 2.1-c/d/e (LGPD) | RISCO_TENANT — `app/routers/producoes.py` (6 rotas: `POST /api/producoes/{rede_id}/propriedade-intelectual`, `PUT /api/producoes/{rede_id}/propriedade-intelectual/{pi_id}`, `DELETE /api/producoes/{rede_id}/propriedade-intelectual/{pi_id}`, `POST /api/producoes/{rede_id}`, `PUT /api/producoes/{rede_id}/{producao_id}`, `DELETE /api/producoes/{rede_id}/{producao_id}`). Dados: dados da rede | Opcional: Row-Level Security por `rede_id` nas tabelas particionadas | Adicionar dependência `Depends(verificar_pertencimento_rede)` (e papel de gestão quando aplicável) em todas as rotas listadas; teste automatizado de isolamento por rota | — |
| TEN-16 | Crítica | Edital 30.2 e 30.3; Anexos VIII/IX 2.1-c/d/e (LGPD) | RISCO_TENANT — `app/routers/relatorios.py` (3 rotas: `POST /api/relatorios/{rede_id}`, `DELETE /api/relatorios/{rede_id}/{rel_id}`, `PUT /api/relatorios/{rede_id}/{tipo_relatorio}`). Dados: dados da rede | Opcional: Row-Level Security por `rede_id` nas tabelas particionadas | Adicionar dependência `Depends(verificar_pertencimento_rede)` (e papel de gestão quando aplicável) em todas as rotas listadas; teste automatizado de isolamento por rota | — |
| TEN-17 | Crítica | Edital 30.2 e 30.3; Anexos VIII/IX 2.1-c/d/e (LGPD) | RISCO_TENANT — `app/routers/uploads.py` (1 rotas: `POST /api/{rede}/upload/{categoria}`). Dados: dados da rede | Opcional: Row-Level Security por `rede_id` nas tabelas particionadas | Adicionar dependência `Depends(verificar_pertencimento_rede)` (e papel de gestão quando aplicável) em todas as rotas listadas; teste automatizado de isolamento por rota | — |
| TEN-18 | Crítica | Edital 30.2 e 30.3; Anexos VIII/IX 2.1-c/d/e (LGPD) | RISCO_TENANT — `app/routers/colecoes_relacionais.py` (39 rotas: `POST /api/{rede}/riscos`, `PUT /api/{rede}/riscos/{doc_id}`, `DELETE /api/{rede}/riscos/{doc_id}`, `POST /api/{rede}/reunioes`, `PUT /api/{rede}/reunioes/{doc_id}`, `DELETE /api/{rede}/reunioes/{doc_id}`, `POST /api/{rede}/termos`, `PUT /api/{rede}/termos/{doc_id}`, `DELETE /api/{rede}/termos/{doc_id}`, `POST /api/{rede}/despesas`, `PUT /api/{rede}/despesas/{doc_id}`, `DELETE /api/{rede}/despesas/{doc_id}`, `POST /api/{rede}/repasses`, `PUT /api/{rede}/repasses/{doc_id}`, `DELETE /api/{rede}/repasses/{doc_id}`, `POST /api/{rede}/comunicacao_ppgs`, `PUT /api/{rede}/comunicacao_ppgs/{doc_id}`, `DELETE /api/{rede}/comunicacao_ppgs/{doc_id}`, `POST /api/{rede}/acolhimento_iah`, `PUT /api/{rede}/acolhimento_iah/{doc_id}`, `DELETE /api/{rede}/acolhimento_iah/{doc_id}`, `POST /api/{rede}/propriedade_intelectual`, `PUT /api/{rede}/propriedade_intelectual/{doc_id}`, `DELETE /api/{rede}/propriedade_intelectual/{doc_id}`, `POST /api/{rede}/documentos`, `PUT /api/{rede}/documentos/{doc_id}`, `DELETE /api/{rede}/documentos/{doc_id}`, `POST /api/{rede}/editais_internos`, `PUT /api/{rede}/editais_internos/{doc_id}`, `DELETE /api/{rede}/editais_internos/{doc_id}`, `POST /api/{rede}/bolsas_cotas`, `PUT /api/{rede}/bolsas_cotas/{doc_id}`, `DELETE /api/{rede}/bolsas_cotas/{doc_id}`, `POST /api/{rede}/beneficiarios`, `PUT /api/{rede}/beneficiarios/{doc_id}`, `DELETE /api/{rede}/beneficiarios/{doc_id}`, `POST /api/{rede}/diagnostico_swot`, `PUT /api/{rede}/diagnostico_swot/{doc_id}`, `DELETE /api/{rede}/diagnostico_swot/{doc_id}`). Dados: financeiro (despesas/repasses), termos, documentos, beneficiários (LGPD) | Opcional: Row-Level Security por `rede_id` nas tabelas particionadas | Adicionar dependência `Depends(verificar_pertencimento_rede)` (e papel de gestão quando aplicável) em todas as rotas listadas; teste automatizado de isolamento por rota | — |
| TEN-19 | Alta | Edital 30.3 | `verificar_pertencimento_rede` (`app/core/security.py:105`) consulta `colecoes_documentos` (`membros`), não `membros_comite` | Índice em `membros_comite(comite_id, email, status)` | Reescrever a verificação sobre a tabela relacional; manter o JSONB apenas como leitura de transição | — |
| TEN-20 | Média | Edital 30.3 | `POST /api/upload` sem `rede` no Form grava arquivo sem tenant (`CONDICIONAL`) | Coluna `arquivos.rede_id` NOT NULL (FK `painel_config.rede_id`) com backfill pelas tabelas referenciadoras | Tornar `rede` obrigatória e sempre chamar `verificar_pertencimento_rede` | Enviar `rede` em todos os uploads (`bolsa-novo.js`, `pedido-novo.js`, `form-cadastro.js`) |
| TEN-21 | Média | Edital 10.1; 11.2 | `POST /api/membros/solicitar-comite-gestor` público com `rede` no body | — | Rate limit + captcha + confirmação por e-mail; validar existência e situação da rede | — |
| TEN-22 | Média | Edital 30.3 | Isolamento de rotas `GET` não consta na radiografia (Seção 3.2 cobre só escrita) | — | Auditar e aplicar `verificar_pertencimento_rede` em todos os `GET /{rede}/…` | — |
| TEN-23 | Alta | Edital 30.3; Anexos VIII/IX 2.1-d | `MembroRedeItem` com `extra='allow'` devolve todas as chaves do JSONB `membros` em `GET /api/membros/{rede}` (exposição potencial de dados pessoais) | — | Trocar para `extra='ignore'` e lista explícita de campos públicos | — |
| DOC-01 | Média | Resultado Final (SEI 2787736) — colocação 29 | Sem registro de colocação, data, ato SEI e arquivo do Resultado Final (`painel_config`) | `painel_config`: `resultado_final_colocacao` int, `resultado_final_data` date, `resultado_final_sei` varchar(32), `resultado_final_arquivo_id` FK `arquivos` | `PainelConfigUpdate` com os novos campos | Bloco "Aprovação" em `configuracoes/index.html` |
| DOC-02 | Média | Resultado Final; Edital 4.1 | Composição homologada depende de `diagnostico_ies` (dados de proposta), sem marcador de homologação | `diagnostico_ies`: `homologada_resultado_final` bool, `data_homologacao` date | `DiagnosticoIesUpdate` com os campos; corrigir envio de `papel` (`configuracoes.js:1817`) para `is_coordenadora` | Exibir selo "homologada" na estrutura da rede |
| DOC-03 | Baixa | Edital 6.2 | Vigência em duas fontes (`painel_config.periodo_*` e `redes.config.vigencia`) | Tornar `painel_config` fonte única; `CHECK (periodo_fim > periodo_inicio)` | `definirVigencia` grava só em `painel_config` | — |
| DOC-04 | Alta | Edital 17.1-I/II; Anexos VIII e IX (assinaturas) | Dupla assinatura de termos de adesão sem trava no banco ([VALIDADO APENAS NO FRONTEND]) | `CHECK (tipo NOT LIKE 'adesao%' OR status NOT IN ('assinado','enviado','vigente') OR (assinatura_dirigente_maximo AND assinatura_pro_reitor))` | Criar `TermoCreate`/`TermoUpdate` Pydantic (substituir `dict`) com o mesmo `model_validator` | Tornar os dois campos obrigatórios quando `tipo` = adesão |
| DOC-05 | Média | Anexos VIII e IX (signatários) | Nomes dos signatários e datas individuais de assinatura ausentes | `termos`: `nome_dirigente`, `data_assinatura_dirigente`, `nome_pro_reitor`, `data_assinatura_pro_reitor` | Incluir no schema de termos | Campos condicionais no formulário `termos` |
| DOC-06 | Alta | Edital 25.2, 25.3; Manual AUXPE 5 | Termo de Outorga do Comitê Gestor/instrumento institucional não é tipo de termo; data única em `painel_config` | Ampliar `ck_termos_tipo` com `outorga_comite_gestor` e `instrumento_repasse_institucional`; `termos.data_envio_pela_capes` | Derivar `painel_config.data_assinatura_termo_outorga` do termo `outorga_comite_gestor` da coordenadora | Opção no select `tipo` |
| DOC-07 | Média | Anexos VIII/IX §4; Anexo XI Cl. 3ª-VIII | Vigência dos termos não derivada (rede; concessão + interstício) | — | Hook: `vigencia_fim` = `painel_config.periodo_fim` (adesão) ou `bolsas_mobilidade.intersticio_fim` (outorga bolsista) | Exibir vigência calculada (readonly) |
| DOC-08 | Média | Edital 18; Anexo X | `termos.parte_id` polimórfico sem FK; sem unicidade por parte | Colunas `projeto_id` (FK `projeto.id`), `beneficiario_id` (FK `beneficiarios.id`), `bolsa_id` (FK `bolsas_mobilidade.id`), `ies_parte`; `UNIQUE (rede_id, tipo, ies_parte)` para adesões; `UNIQUE (tipo, bolsa_id)` | Validar coerência no schema | Selects dinâmicos no formulário em vez de texto |
| DOC-09 | Alta | Portaria 289/2018 Art. 47 | Bolsa pode ser `implementada` sem Termo Anexo XI/XII assinado | — | `model_validator` em `BolsaMobilidadeUpdate`: status ∈ {`implementada`,`em_andamento`,`em_curso`} exige termo `outorga_bolsista_*` com `status` ≥ `assinado` | Alerta na ficha da bolsa |
| DOC-10 | Baixa | Edital 20.2 (5 MB por documento na inscrição) | Upload de `termos` limitado a 1 MB (pode impedir termos digitalizados) | — | Elevar `MAX_FILE_SIZE_POR_CATEGORIA['termos']` para 5 MB | Mensagem de limite no upload |
| DOC-11 | Média | Edital 10.1 | Papéis `MEMBRO_EXTERNO`, `COORDENADOR_TEMA`, `REPRESENTANTE_PPG` admitidos em comitê `GESTOR` | Trigger/CHECK via função: papel × `comites.tipo_comite` | Validar no `MembroComiteBase` | Filtrar opções de papel pelo tipo de comitê |
| DOC-12 | Média | Edital 10.1 | Mínimo de 1 PR + 1 RI por IES apenas consultável (`/comites/paridade`) | — | Bloquear `status` operacional da rede/marcos se paridade incompleta; alerta no job diário | Badge de paridade no painel do CG |
| DOC-13 | Baixa | Edital 10.2 | Presidência validada só no schema | Índice único parcial `(comite_id) WHERE papel_comite='PRESIDENTE' AND status='ativo'` | — | — |
| DOC-14 | Média | Edital 11.1.2 | Nacionalidade/visto permanente do PR sem regra | — | Regra: PR estrangeiro exige `possui_visto_permanente=true` | Campos no `mb-form` |
| DOC-15 | Média | Anexo I def. 3; Manual do Sistema 7.2.1 | Comitê Administrativo sem ato de indicação obrigatório e sem regra de composição | — | Exigir `indicado_por_reuniao_id` para membros de comitê `ADMINISTRATIVO` | Campo obrigatório no cadastro |
| DOC-16 | Média | Edital 11.2 | Substituição de PR sem alerta de `data_comunicacao_capes` | — | Job diário: membro PR com `data_inicio` recente e `data_comunicacao_capes` nula → alerta | Indicador de pendência |
| DOC-17 | Média | Edital 17.5 | Prestação de contas do gestor substituído não registrada | Tabela `prestacao_contas_gestor` (`membro_comite_id`, período, `arquivo_id`, `data_envio`) | Rotas CRUD protegidas | Aba no painel do CG |
| DOC-18 | Alta | Edital 17.7; Anexo X XXV | Sem cruzamento PR/coordenador × bolsista | — | Validador em bolsas: beneficiário ≠ PR ativo e ≠ coordenador do projeto/tema vinculado | Mensagem de bloqueio |
| DOC-19 | Média | Anexo X Cl. 3ª-V | Requisito V (saúde física e mental) ausente | `projeto.declaracao_saude` bool NOT NULL default false | Incluir no `validar_elegibilidade_coordenador_anexo_x` | Checkbox obrigatório |
| DOC-20 | Média | Anexo X Cl. 3ª-III | `regime_vinculo` aceita NULL; formulário oferece opções rejeitadas (500) | `ALTER COLUMN regime_vinculo SET NOT NULL` após backfill | Tratar `IntegrityError` com 422 descritivo | Remover opções `substituto`, `visitante`, `voluntario`, `temporario`, `aposentado` do select de projeto |
| DOC-21 | Baixa | Anexo X Cl. 3ª-IV | `ppg_vinculado` sem FK | FK composta para catálogo de PPGs da rede (ver FK-03) | — | Select dinâmico de PPGs |
| DOC-22 | Média | Anexo X Subcl. 2ª-XXVI | Unicidade de coordenador só por rede (norma: mesmo programa) | Índice único global `(coordenador_cpf_hash)` em `projeto` ativo | — | — |
| DOC-23 | Alta | Edital 30.3; LGPD | `projeto.coordenador_cpf` e `tema.coordenador_cpf` em texto claro | Colunas `*_cpf_hash` + criptografia/mascaramento do CPF | Gravar hash via `HashCpfPayload` | Exibir CPF mascarado |
| DOC-24 | Baixa | Anexo I def. 5; FAQ III P10 | Restrições de vínculo/aposentadoria para coordenador de tema sem lastro (NÃO CONSTA) | Manter `ck_tema_coordenador_aposentado` (sem conflito) ou remover | Documentar a regra como política interna | Rótulo "política interna" |
| DOC-25 | Média | Anexo I def. 5 | Indicação do coordenador de tema pelo CG não registrada em `tema` | `tema.indicado_por_reuniao_id` FK `reunioes.id` | — | Campo no formulário `temas` |
| DOC-26 | Média | Webinários 2 e 3 (AUXPE do coordenador de tema); Anexo X | Coordenador de tema sem campos do Anexo X (titulação, CADIN, adimplência) | `tema`: `coordenador_data_titulacao`, `coordenador_declaracao_cadin`, `coordenador_adimplente_capes`, `numero_auxpe` | Validador Anexo X também para tema com AUXPE | Campos no formulário `temas` |
| DOC-27 | Baixa | Edital 25.4 | Prazo de desistência (30 dias do envio do Termo pela CAPES) não registrado | `termos.data_envio_pela_capes` (DOC-06) | Marco derivado `DESISTENCIA_30_DIAS` | — |
| DOC-28 | Média | Edital 10.1; Manual do Sistema 7 | Membros em duas fontes (`colecoes_documentos.membros` e `membros_comite`) | Concluir migração; `colecoes_documentos.membros` somente leitura | Callables `cadastrarMembro`/`alterarMembro`/`desativarMembro` gravam só no relacional | — |
| FIN-01 | Alta | Manual AUXPE 3.2.4; Edital 13.5 | Caminho 2 de despesas (`/api/{rede}/despesas`, `dict`) ignora vedações, subrubrica, titularidade e descarta `vedacoes_verificadas` | — | Desativar escrita de `despesas` em `colecoes_relacionais.py`; redirecionar formulário para `POST /api/orcamento/{rede}/registrar-despesa` | `form-cadastro.js:718-765`: mapear `despesas` → `registrar-despesa`; incluir `repasse_id` (select dinâmico) |
| FIN-02 | Alta | Manual AUXPE 3.2.4 (19 incisos) | Checklist `VED_01`–`VED_19` não reproduz o rol do Manual (faltam incisos IV, V, VI, IX, X, XII, XIII, XVII, XVIII literais) | Reseed de `catalogo_vedacao` com os 19 incisos do Manual (códigos `MAN_I`…`MAN_XIX`) + `NEPOTISMO`, `REMARCACAO_BAGAGEM`, `TAXA_GERENCIAMENTO`; manter códigos antigos como `ativo=false` | `validar_checklist_vedacoes` exige todos os códigos ativos | Atualizar opções e rótulos do checklist em `cadastro-campos.js` |
| FIN-03 | Alta | Manual AUXPE 3.2.4 (lista positiva) | `despesas.subrubrica_codigo` anulável | `SET NOT NULL` para `tipo_despesa='custeio'` (CHECK) | Obrigatório em `RegistrarDespesaPayload` | — |
| FIN-04 | Alta | Manual AUXPE 3.2.4 (Atenção — nepotismo) | `despesas.declaracao_ausencia_parentesco` sem trava no banco; sem verificação de sócios de PJ | `CHECK (tipo_despesa <> 'custeio' OR declaracao_ausencia_parentesco)`; coluna `favorecido_socios_declarados` bool | Exigir declaração no schema | Texto da declaração incluindo quadro societário |
| FIN-05 | Média | Manual AUXPE 4 | Limites agregados do cartão (5 saques/dia; R$ 40.000/mês; boletos TAA R$ 20.000/dia e R$ 120.000/mês; TED R$ 20.000/dia) não controlados | View `vw_uso_cartao_dia_mes` por `repasse_id` | Validador agregado em `registrar_despesa` consultando a view | Alerta de limite no formulário |
| FIN-06 | Média | Manual AUXPE 4 | Sem saque Visa/Plus no exterior e sem registro de habilitação CGOFI; sem moeda/câmbio da despesa | `despesas`: `moeda`, `valor_moeda_original`, `taxa_conversao`; `repasses.habilitacao_exterior_ate` date; ampliar `ck_despesas_meio_pagamento` com `SAQUE_VISA_PLUS_EXTERIOR` | Regra: uso no exterior exige habilitação vigente | Campos condicionais |
| FIN-07 | Baixa | Manual AUXPE 4 | Códigos de meio de pagamento duplicados (maiúsculos × minúsculos legados) e `forma_pagamento` redundante | Migrar dados para códigos maiúsculos e remover os 4 legados do CHECK; deprecar `forma_pagamento` | Aceitar só `meio_pagamento_auxpe` | — |
| FIN-08 | Alta | Edital 28; Manual AUXPE 3 | `despesas.valor` sem `> 0` | `CHECK (valor > 0 OR tipo_despesa='devolucao')` | `Field(gt=0)` em `RegistrarDespesaPayload.valor` | `min=0.01` |
| FIN-09 | Média | FAQ III P21 | Sem unicidade de AUXPE por projeto; `repasses` sem `projeto_id` | `repasses.projeto_id` FK `projeto.id`; `UNIQUE (rede_id, numero_auxpe)` parcial (não nulo) | Persistir `projeto_id` do `RegistrarRepassePayload` | Select de projeto no formulário `repasses` |
| FIN-10 | Alta | Edital 6.2, 12.1.19, 27.1 | `repasses` sem `data_repasse`, `valor_bruto`, `valor_liquido`, `numero_ordem_bancaria`, vigência e prazo de prestação de contas (payload sem coluna) | `repasses`: `data_repasse`, `valor_bruto`, `valor_liquido`, `numero_ordem_bancaria`, `vigencia_inicio`, `vigencia_fim`, `prazo_prestacao_contas`; tabela `repasse_parcelas` (`repasse_id`, `exercicio`, `valor_previsto`, `valor_liberado`, `data`) | Persistir `parcelas`/`cronograma_desembolso`/`vigencia`/`prazo_prestacao_contas` | Campos no formulário `repasses` |
| FIN-11 | Média | Alteração 3 (13.1.1); Manual AUXPE 2 | Formulário `repasses` oferece só `auxpe`, `ted`, `convenio` | — | — | Incluir `ted_simec`, `convenio_transfere_gov`, `descentralizacao_orcamentaria` |
| FIN-12 | Média | Edital 14.3 | Fórmula do teto não auditável (equação ausente no `.md`); implementação em `calcular_teto_por_porte` | — | Documentar a fórmula implementada e anexar o Edital em PDF como referência | Exibir memória de cálculo do teto |
| FIN-13 | Alta | FAQ III P24; Edital 14.6 | `justificativa_exercicio` e `permitir_estouro` admitem lançamento fora do exercício e acima do aprovado | — | Bloquear despesa com `exercicio` ≠ exercício do envelope; remover `permitir_estouro` (ou exigir `autorizacao_previa_capes_numero`) | — |
| FIN-14 | Alta | Anexo X XVII | Campos de remanejamento descartados pelo `OrcamentoCreate` | — | Incluir `permitir_remanejamento`, `autorizacao_previa_capes_numero`, `autorizacao_previa_capes_data`, `arquivo_autorizacao_id` em `OrcamentoCreate`/`Update` | — |
| FIN-15 | Média | Edital 13.1.1-II | Rubrica `acoes_institucionais` ausente no formulário `orcamento`; `orcamento.rubrica` [FRONTEND] | `CHECK rubrica IN ('missoes_trabalho','manutencao_projetos','acoes_institucionais','bolsas')` | `validar_rubrica_oficial` com a mesma lista | Incluir a opção no select |
| FIN-16 | Média | Manual AUXPE 3.1-III; Portaria 132/2016 Art. 3º | Diária de estrangeiro no Brasil sem imposição do Grupo B e sem taxa do dia | `missoes_trabalho.taxa_conversao_bc`, `data_pagamento_diaria` | `tipo_fluxo='IN'` ⇒ `grupo_pais_portaria_132='B'` | Readonly no formulário |
| FIN-17 | Média | Manual AUXPE 3.2 (Atenção); Portaria 8/2018 Art. 13 | Sem vedação de remarcação/excesso de bagagem; sem afastamento formal; seguro cortesia | `missoes_trabalho`: `afastamento_arquivo_id` FK, `seguro_cortesia` bool CHECK false | Regras no `MissaoTrabalhoBase` | Campos e declarações |
| FIN-18 | Média | Portaria 8/2018 Art. 9º-III | Sem limite de 1 missão/ano por membro (exceto coordenador) | Índice/consulta por `membro_comite_id`, `ano` | Validador de recorrência | Aviso no formulário |
| FIN-19 | Média | Edital 13.3; Anexo I def. 2 | Capacitação de curta duração sem vedação de capacitação linguística | `bolsas_mobilidade.finalidade_capacitacao` + `CHECK` excluindo `linguistica` | Validador | Campo obrigatório para a modalidade |
| FIN-20 | Alta | Edital 13.3, 13.4 | Durações aceitam `NULL`; modal oferece vigências inválidas (500) | `CHECK` exigindo `duracao_meses` (ou `duracao_dias` para capacitação) não nulo quando `status` ≠ `planejada` | Retornar 422 descritivo | `bolsa-novo.js`: opções de vigência por modalidade; enviar `duracao_dias` para capacitação |
| FIN-21 | Alta | Portaria 1/2020 Anexos I–IV; Portaria 315/2024 | Sem catálogo de valores normativos; `calcular_valor_total_anexos_vi_vii` usa tabelas de referência orçamentária | Tabela `catalogo_valor_beneficio` (`modalidade`, `beneficio`, `moeda`, `regiao`, `valor`, `portaria`, `vigencia_inicio`) | Calcular valores da concessão pelo catálogo; manter Anexos VI/VII só para orçamento | Preencher valores automaticamente (readonly) |
| FIN-22 | Média | Portaria 1/2020 Art. 3º-II e VI; Art. 5º | Sem parcelamento do deslocamento (>10 meses: 2×70%), adicional dependente e moeda por país | `bolsas_mobilidade`: `qtd_dependentes`, `valor_adicional_dependente_*`; catálogo país→moeda | Regras no validador | Campos condicionais |
| FIN-23 | Média | Portaria 315/2024 Anexo II | Adicional localidade sem catálogo de cidades | Tabela `catalogo_cidade_alto_custo` | Derivar `is_cidade_alto_custo` pela cidade | Select de cidade |
| FIN-24 | Alta | Anexo XI XXIII; Portaria 289/2018 Art. 95 | Sem `data_retorno_previsto` e sem status de inadimplência | `bolsas_mobilidade.data_retorno_previsto` (gerada = `data_fim` + 60), `situacao_retorno` (`no_prazo`/`vencido`/`regularizado`) | Recalcular no validador | Badge "retorno vencido" |
| FIN-25 | Alta | Anexo X XVIII-c, XXV; Edital 17.7 | `declaracao_ausencia_parentesco` e campos de suspensão descartados pelo `BolsaMobilidadeCreate` | `CHECK (declaracao_ausencia_parentesco)` para `origem_registro='SISTEMA_PEDIDOS'` | Incluir `declaracao_ausencia_parentesco`, `data_suspensao`, `data_retomada`, `motivo_suspensao` no schema | — |
| FIN-26 | Média | Edital 13.4-I | PVB fracionado sem regra de auxílio único e sem registro dos períodos | Tabela `bolsa_periodos` (`bolsa_id`, `inicio`, `fim`); CHECK de auxílio único via trigger | Validador: soma dos períodos ≤ 12 meses em 1 ano | Sub-formulário de períodos |
| FIN-27 | Média | Edital 13.4-II/III | `duracao_acumulada_meses` digitado; sem limite da vigência da Rede | Coluna gerada/trigger somando a cadeia `bolsa_origem_id`; `CHECK data_fim ≤ periodo_fim` via trigger | Calcular no backend | Tornar readonly |
| FIN-28 | Média | Anexo XII | Requisitos do bolsista estrangeiro e perda de auxílios (60 dias de antecedência) sem regra | — | Validador com `beneficiarios.pais_residencia`, `data_nascimento`, `instituicao_exterior`; `data_viagem_ida` | Campos no modal |
| FIN-29 | Baixa | Portaria 289/2018 Art. 19 par. único; Art. 94 | Sem devolução de ½ mensalidade e sem adiamento de interstício | `bolsas_mobilidade.intersticio_adiado_ate` | Regra de cálculo | — |
| FIN-30 | Baixa | Portaria 23/2017 Arts. 1º–3º | Sem controle de 48 meses de doutorado e de acúmulo entre bolsas | — | Consulta por `beneficiario_id` (após FK-07) | Aviso |
| FIN-31 | Média | Edital 13.6; Manual do Sistema 9 | `bolsas_cotas.modalidade` livre; `valor_total` sem consistência | `CHECK modalidade IN (…8 modalidades…)`; `CHECK valor_total = quantidade*valor_unitario` | Schema com enum | Select de modalidade |
| FIN-32 | Média | Manual AUXPE 3.2.4 I-b | Hospedagem/alimentação de palestrante deve ser paga ao estabelecimento (PJ) | `CHECK (subrubrica_codigo <> 'EV_PJ_HOSPEDAGEM_PALESTRANTE' OR favorecido_tipo_documento='CNPJ')` | Idem no schema | Travar tipo de documento |
| FIN-33 | Alta | Edital 15.3 | Campos do ACT/Plano de Trabalho das FAPs descartados (`FapCreate`); contrato divergente com `relatorios.js` | — | Incluir os 8 campos no `FapCreate`/`FapUpdate` | `modal-fap`: campos de ACT; `relatorios.js:786` usar `vigencia_act_fim` |
| FIN-34 | Média | Edital 12.1.12; Manual AUXPE 3.2.4 VIII, XII, XIII | `modal-contrapartida` sem opções VI–VIII; exercício 2000–2100 | — | `ContrapartidaCreate.exercicio` `ge=2026, le=2030`; `FapCreate` idem | Incluir VI–VIII; `min=2026 max=2030` |
| FIN-35 | Baixa | Webinário 2 | FAP sem consistência `executado ≤ repassado ≤ estimado` | `CHECK` correspondente | — | — |
| FIN-36 | Média | Edital 28.3 | Sem status de inadimplência/TCE por beneficiário de auxílio | `beneficiarios.situacao_prestacao_contas` | Hook a partir de relatórios/devoluções | Indicador |
| DSC-01 | Média | Alteração 2 item 20.3-II | Campos descartados no formulário `plano_acao_pei / documentos`: `arquivo` → `arquivo_id` (radiografia 5.3) | — | Incluir os campos nos schemas `Create`/`Update` correspondentes; teste de paridade formulário×schema×ORM em CI | Ajustar nomes dos campos enviados |
| DSC-02 | Média | Anexo III Dim. 1 | Campos descartados no formulário `governanca_ies`: `unidade_ri_arquivo_id`, `centro_linguistico_arquivo_id`, `recursos_arquivo_id` (radiografia 5.3) | — | Incluir os campos nos schemas `Create`/`Update` correspondentes; teste de paridade formulário×schema×ORM em CI | — |
| DSC-03 | Média | Edital 4.7.4 | Campos descartados no formulário `diagnostico`: `ppgs[].programas_institucionais`, `ppgs[].outros_programas_institucionais`, `ppgs_temas` (radiografia 5.3) | — | Incluir os campos nos schemas `Create`/`Update` correspondentes; teste de paridade formulário×schema×ORM em CI | — |
| DSC-04 | Baixa | Anexo II 2.4.2 | Campos descartados no formulário `producoes_impacto_sociedade`: `arquivo_id`, `detalhes` (radiografia 5.3) | — | Incluir os campos nos schemas `Create`/`Update` correspondentes; teste de paridade formulário×schema×ORM em CI | — |
| DSC-05 | Baixa | Anexo II 2.3.2-d | Campos descartados no formulário `convenios`: `qtd_alunos_beneficiados`, `tipo_titulacao` (radiografia 5.3) | — | Incluir os campos nos schemas `Create`/`Update` correspondentes; teste de paridade formulário×schema×ORM em CI | — |
| DSC-06 | Média | Edital 7.3 | Campos descartados no formulário `curriculo_internacional/evento`: `is_seminario_anual_rede` (radiografia 5.3) | — | Incluir os campos nos schemas `Create`/`Update` correspondentes; teste de paridade formulário×schema×ORM em CI | — |
| DSC-07 | Média | Anexo III Dim. 7 | Campos descartados no formulário `setor_nao_academico`: `eixos_atuacao` (radiografia 5.3) | — | Incluir os campos nos schemas `Create`/`Update` correspondentes; teste de paridade formulário×schema×ORM em CI | — |
| DSC-08 | Média | Portaria 206/2018 | Campos descartados no formulário `producao_cientifica`: `texto_credito_capes` (radiografia 5.3) | — | Incluir os campos nos schemas `Create`/`Update` correspondentes; teste de paridade formulário×schema×ORM em CI | — |
| DSC-09 | Média | Anexo III Dim. 1 | Campos descartados no formulário `comunicacao`: `ies` (→ `instituicao_id`) (radiografia 5.3) | — | Incluir os campos nos schemas `Create`/`Update` correspondentes; teste de paridade formulário×schema×ORM em CI | Ajustar nomes dos campos enviados |
| DSC-10 | Média | Edital 12.1.9–12.1.18 | Campos descartados no formulário `plano_governanca_rede`: 8 campos (organograma … arquivo_id) (radiografia 5.3) | — | Incluir os campos nos schemas `Create`/`Update` correspondentes; teste de paridade formulário×schema×ORM em CI | — |
| DSC-11 | Alta | Edital 27.3-I | Campos descartados no formulário `planos`: `meta_1_ano`, `valor_atingido_1_ano`, `meta_3_ano`, `valor_atingido_3_ano`, `arquivo_id`; `tema` → `tema_nome` (radiografia 5.3) | — | Incluir os campos nos schemas `Create`/`Update` correspondentes; teste de paridade formulário×schema×ORM em CI | Ajustar nomes dos campos enviados |
| DSC-12 | Média | Anexo III Dim. 2 | Campos descartados no formulário `visibilidade_internacional`: `categoria_participante` (radiografia 5.3) | — | Incluir os campos nos schemas `Create`/`Update` correspondentes; teste de paridade formulário×schema×ORM em CI | — |
| DSC-13 | Média | Anexo III Dim. 4 | Campos descartados no formulário `acolhimento_iah`: `qtd_atendidos_internacional` (radiografia 5.3) | — | Incluir os campos nos schemas `Create`/`Update` correspondentes; teste de paridade formulário×schema×ORM em CI | — |
| DSC-14 | Alta | Anexo XI IV, V, VIII, IX; Portaria 289/2018 Art. 47 | Campos descartados no formulário `bolsa-novo.js`: `anexos` (documentos de implementação) (radiografia 5.3) | Criar colunas onde não existam (relatórios: colunas dedicadas; bolsas: tabela `bolsa_anexos` (`bolsa_id`, `tipo_documento`, `arquivo_id`)) | Incluir os campos nos schemas `Create`/`Update` correspondentes; teste de paridade formulário×schema×ORM em CI | — |
| DSC-15 | Média | Comprovação de missão | Campos descartados no formulário `pedido-novo.js (missão)`: `anexos` (radiografia 5.3) | Criar colunas onde não existam (relatórios: colunas dedicadas; bolsas: tabela `bolsa_anexos` (`bolsa_id`, `tipo_documento`, `arquivo_id`)) | Incluir os campos nos schemas `Create`/`Update` correspondentes; teste de paridade formulário×schema×ORM em CI | — |
| DSC-16 | Alta | Edital 27.3 | Campos descartados no formulário `relatorios`: `data_envio`, `protocolo_sei`, `percentual_metas_cumpridas`, `justificativa_nao_execucao`, `parecer_capes`, `pendencias` sem coluna (radiografia 5.3) | Criar colunas onde não existam (relatórios: colunas dedicadas; bolsas: tabela `bolsa_anexos` (`bolsa_id`, `tipo_documento`, `arquivo_id`)) | Incluir os campos nos schemas `Create`/`Update` correspondentes; teste de paridade formulário×schema×ORM em CI | — |
| FRM-01 | Alta | Edital 27.3; 28 | `relatorios.tipo_relatorio` `PRESTACAO_CONTAS_ANUAL`/`FINAL` → 422 | — | Incluir os dois valores em `TipoRelatorioPrestacaoEnum` | — |
| FRM-02 | Média | — | `bolsa-novo.js` envia `status='rascunho'` → 500 | Incluir `rascunho` em `ck_bolsas_status` ou remover o botão | Tratar `IntegrityError` → 422 | Remover/ajustar botão "Salvar rascunho" |
| FRM-03 | Alta | Edital 28 | Formulário `despesas` sem `repasse_id` → 422 | — | — | Select obrigatório de repasse (ver FIN-01) |
| FRM-04 | Média | — | `contrapartidas`/`faps` exercício 2000–2100 × banco 2026–2030 → 500 | — | Ver FIN-34 | Ver FIN-34 |
| FRM-05 | Média | — | Edições com rotas inexistentes: `PUT /api/diagnostico/{rede}/{id}`, `PUT /api/planejamento/{rede}/pei/{id}`, `PUT /api/rede/{rede}/tema_ppgs/{id}`, `DELETE /api/{rede}/diagnostico/{id}`, `DELETE /api/{rede}/temas/{id}` (404/405) | — | Criar `PUT /pei/{id}` (conectar O10/O11) e `PUT /tema_ppgs/{id}` | `form-cadastro.js:1012-1023` e `configuracoes.js` usar as rotas corretas |
| FRM-06 | Média | — | `POST/PUT /api/{rede}/pedidos` e `/api/__global__/chamados` inexistentes (404/405) | Tabela relacional `pedidos` (ou desativar o módulo) | Rotas protegidas | `pedido-novo.js`, `capes-pedidos.js`, `orcamento.js`, `suporte.js` |
| FRM-07 | Baixa | — | Divergências de contrato `db.js`/`form-cadastro.js` (`window.CGT_DB`, `producoes_impacto`, `diagnostico_swot` split-brain) | — | `salvar_diagnostico_swot` grava na tabela relacional | Corrigir `form-cadastro.js:55-57`, `db.js:391` |
| FRM-08 | Média | Anexo III (longitudinal) | Filtros `tema_id`/`ano` ignorados ou aplicados em memória (radiografia 7.4: 12 endpoints) | Índices `(rede_id, ano)`, `(rede_id, tema_id)` | Aplicar filtros em SQL nos 12 endpoints | — |
| FRM-09 | Baixa | — | Campos redundantes: `orcamento.tipo_recurso_auxpe`, `orcamento.papel`, `bolsas.valor_mensal`, `despesas.tema`/`ies`/`pedido_id`, `acolhimento_iah.ies`, `tema.coordenadores` | Deprecar colunas após migração de dados | Ignorar no schema | Remover dos formulários |
| FRM-10 | Média | Anexos X/XI (procurador, endereço profissional, telefone) | `beneficiarios` sem procurador, endereço profissional, telefone e data de doutoramento | `beneficiarios`: `procurador_nome`, `procurador_documento`, `procuracao_arquivo_id`, `endereco_profissional`, `telefone`, `data_titulacao_doutorado` | Incluir em schema dedicado (substituir `dict`) | Campos no formulário |
| FRM-11 | Média | Anexo III; Edital 12.1.6 | Chave de tema heterogênea (`tema_id`, `tema`, `tema_nome`) | Padronizar `tema_id` (FK `tema.id`) em todas as tabelas; backfill por nome | Aceitar apenas `tema_id` | Selects enviam `tema_id` |
| FRM-12 | Baixa | Anexo I def. 8 | `diagnostico_swot` sem lastro de formato | — | — | Manter como apoio interno, rotulado |
| DIM-01 | Média | Anexo III; Edital 27.4 | 51 de 61 cards e todos os 36 gráficos calculados no frontend | Views por dimensão/ano/IES/tema | Endpoints de agregação (um por painel) | Consumir agregados do backend; remover recálculos |
| DIM-02 | Média | Anexo III | Coletor `dimensoes_calcular.py` não registrado em `COLETORES` | — | Registrar em `app/tasks/cron/diario.py` (ou job próprio) gravando em `dimensao_indicador` | — |
| DIM-03 | Média | FAQ III P26 | `#ioc-kpi-media-disciplinas` não usa `GET …/media-matriculados` | — | — | `curriculo-dashboard.js` consumir o endpoint |
| DIM-04 | Média | Anexo III Dim. 1 | PEI/PDI sem série anual | `plano_acao_pei.ano_referencia` + `UNIQUE (rede_id, ies, ano_referencia)` | — | Campo ano de referência |
| DIM-05 | Média | Anexo III Dim. 5; Manual do Sistema 6.2.8 | Missões sem `continente`, `is_brics`, `formato`; `categoria_membro` sem pós-graduando e sem domínio no banco | `missoes_trabalho`: `continente` (CHECK 6 regiões), `is_brics`, `formato` (CHECK); `CHECK categoria_membro` | Persistir o resultado de `derivar_continente_brics` | Campos readonly |
| DIM-06 | Baixa | Manual do Sistema 6.2.8 | Método BRICS ortogonal × excludente | — | Parâmetro de agregação "BRICS excludente" nos relatórios CAPES | Alternância no gráfico de regiões |
| DIM-07 | Média | Anexo II 2.4.1 | Cota de produções não verificada no `Update`; "todas as IES representadas" não verificável | — | Aplicar `validar_cotas_producao_anexo_ii` no `ProducaoIntelectualUpdate`; regra de representação | KPI de representação por IES |
| DIM-08 | Média | FAQ III P28; Manual do Sistema (3 destaques por IES) | Teto de 18 destaques não identificado; duas fontes de destaques | — | Validador de 3 por IES; unificar em `producoes_intelectuais.is_destaque_impacto` | — |
| DIM-09 | Alta | Portaria 206/2018; Anexo X XIII; Anexo XI XXX | Produção de execução sem obrigatoriedade de crédito CAPES 001 | `CHECK (fase_projeto <> 'EXECUCAO_VIGENCIA' OR possui_credito_capes)` | Idem no schema; persistir `texto_credito_capes` | Aviso e campo obrigatório |
| DIM-10 | Baixa | Anexo III Dim. 6 | `TRABALHO_DE_CONCLUSAO`, `dissertacao`, `tese` sem lastro | — | — | Rotular como "complementar" |
| DIM-11 | Média | Manual do Sistema 8 | `dimensao_indicador.periodo_referencia` texto; formulário só com `ano_2_intermediario`/`ano_5_final` | `ano_referencia` int (CHECK 2017–2031) | — | Incluir `ano_1`, `ano_3` no select |
| DIM-12 | Baixa | Anexo II 2.3.2 | `dimensao_baseline` legado sem dimensão/ano | Migrar para `dimensao_baseline_item` e remover a tabela | — | Formulário para `dimensao_baseline_item` |
| DIM-13 | Baixa | Edital 12.1.8 | "Polos de desenvolvimento" representado por `POLO_INOVACAO` | Ampliar CHECK com `POLO_DESENVOLVIMENTO` | — | Opção no select |
| DIM-14 | Baixa | Anexo III Dim. 3 | Coletores de páginas de PPG gravam em `colecoes_documentos` | — | Gravar em `comunicacao_ppgs` | — |
| MET-01 | Alta | Edital 27.3-II/III | Envio de relatório sem 80%/justificativa não bloqueado (O13) | — | Aplicar `EnvioRelatorioPayload` em `registrarEnvioRelatorio` | Bloqueio visual no envio |
| MET-02 | Média | Edital 27.3 | Método do cálculo de 80% não documentado; sem cumprimento por IES | View `vw_cumprimento_metas_ies` | Documentar e expor por IES | KPI por IES |
| MET-03 | Alta | Portaria 8/2018 Art. 10-VIII; Anexo X XXIII | Prestação de contas anual sem marco, prazo e alerta | Ampliar `ck_marcos_governanca_tipo` com `PRESTACAO_CONTAS_ANUAL` (por exercício e por AUXPE) | Gerar marcos por `repasses`/`projeto` (prazo parametrizável até obter a Portaria 37/2026 — A2) | Linha no cronograma |
| MET-04 | Alta | Portaria 8/2018 Art. 61 | Prestação de contas final / relatório final do projeto (30 dias) sem marco | Tipos `PRESTACAO_CONTAS_FINAL`, `RELATORIO_FINAL_PROJETO_30_DIAS`; `marcos_governanca.projeto_id` FK | Cálculo = `projeto.vigencia_fim` + 30 dias | Idem |
| MET-05 | Média | Portaria 8/2018 Art. 59 | Relatório parcial do projeto sem marco | Tipo `RELATORIO_PARCIAL_PROJETO` | Data manual (documentação de concessão) | — |
| MET-06 | Baixa | Edital 25.4 | Desistência (30 dias) sem marco | Tipo `DESISTENCIA_30_DIAS` | Cálculo = `termos.data_envio_pela_capes` + 30 | — |
| MET-07 | Baixa | Portaria 8/2018 Art. 57 | Informações adicionais CAPES (30 dias) sem registro | Tabela `solicitacoes_capes` (`data_solicitacao`, `prazo`, `data_resposta`) | CRUD protegido | — |
| MET-08 | Baixa | Anexo X Cl. 8ª Subcl. 3ª/4ª | Comunicação de falecimento/incapacidade (15 dias) sem registro | `projeto.evento_impeditivo_data`, `data_comunicacao_capes` | Alerta | — |
| MET-09 | Baixa | Anexo X Cl. 7ª; Anexo XI Cl. 9ª | Justificativa de resolução (30 dias) sem registro | Idem MET-07 | — | — |
| MET-10 | Média | Anexo XI IX; Portaria 289/2018 Arts. 21, 22, 96 | Prazos de apólice (30 dias), chegada (30) e retorno (60) sem cálculo automático | `documentos.bolsa_id` FK; trigger de prazo por `etapa` | Gerar pendências ao implementar/encerrar bolsa | Checklist da bolsa |
| MET-11 | Média | Edital 25.3; 27.3 | Base de cálculo dos marcos não explicitada; dois calculadores (`calcular_datas_marcos_capes` e `gerar_cronograma_relatorios`) | — | Unificar em um serviço; base = data de assinatura **e envio** do Termo do CG (25.3) e `periodo_inicio` (anos de vigência); recalcular ao alterar `painel_config` | Exibir base de cálculo |
| MET-12 | Média | Edital 25.3 | `liberacao_recursos_suspensa` não bloqueia despesas/repasses | — | Bloquear `registrar-despesa`/`registrar-repasse` quando houver marco com suspensão ativa | Aviso |
| MET-13 | Alta | Edital 12.1.11; Anexo II 3.2.1 | Distribuição equitativa ponderada por PPGs não calculada | View `vw_equidade_ppg_ies` (alocado/executado por IES ÷ nº de PPGs vinculados) | Endpoint | Card de equidade ponderada |
| MET-14 | Média | Edital 14.5 | Cobertura de beneficiários por tema e por missões não confirmada | Ampliar `vw_cobertura_beneficiarios_ies` (tema; missões) | — | Detalhamento no card `#pn-eq` |
| MET-15 | Média | Edital 27.1 | `devolvido` em coluna e em tabela; despesas legadas em JSONB | Coluna gerada a partir de `devolucoes`; migrar despesas de `colecoes_documentos` | Hook único | — |
| MET-16 | Média | Edital 26.1 | Plano de Trabalho Anual inexistente | Tabela `plano_trabalho_anual` (`rede_id`, `nivel`, `referencia_id`, `exercicio`, `arquivo_id`, `aprovado_capes_em`) | `despesas.plano_trabalho_id` FK | Cadastro e vínculo |
| MET-17 | Alta | Anexo XI XXIII; Portaria 289/2018 | Job `prazos_da_bolsa` lê `colecoes_documentos` (`bolsas`) | — | Reescrever sobre `bolsas_mobilidade` | — |
| MET-18 | Média | Portaria 1/2020 Art. 7º | Sem vedação de nova bolsa na mesma modalidade/nível | Ver FK-07 | Validador por `beneficiario_id` | Aviso |
| MET-19 | Baixa | — | Dois sistemas de alerta (`notificar_prazos` legado e `monitoramento_prazos_capes`) | — | Desativar varredura legada após migração | — |
| VAL-01 | Baixa | Edital 4.1, 4.2, 4.5 | VALIDADOR_ÓRFÃO O1: `ComposicaoRedePayload.validar_composicao_rede` (`diagnostico.py:239`) | — | Conectar ao `POST/PUT /api/diagnostico/{rede}` como alerta (não bloqueante na execução) | — |
| VAL-02 | Baixa | Edital 4.1, 4.2, 4.5 | VALIDADOR_ÓRFÃO O2: `[módulo] validar_composicao_rede` (`diagnostico.py:72`) | — | Idem O1 | — |
| VAL-03 | Média | Edital 12.1.9–12.1.18 | VALIDADOR_ÓRFÃO O3: `PlanoGovernancaRedeCreate.validar_campos_obrigatorios_governanca_rede` (`governanca.py:537`) | — | Usar `PlanoGovernancaRedeCreate` em `POST/PUT /api/governanca/{rede}/plano` | — |
| VAL-04 | Baixa | Edital 12.1.18 | VALIDADOR_ÓRFÃO O4: `RiscoInstitucionalCreate.sincronizar_titulo_descricao` (`governanca.py:582`) | — | Criar rota `POST /api/governanca/{rede}/riscos` com `RiscoInstitucionalCreate` e retirar `riscos` de `colecoes_relacionais` | — |
| VAL-05 | Média | Edital 12.1.18 | VALIDADOR_ÓRFÃO O5: `RiscoInstitucionalCreate.validar_campos_obrigatorios_risco` (`governanca.py:596`) | — | Idem O4 | — |
| VAL-06 | Baixa | Edital 13.3/13.4 | VALIDADOR_ÓRFÃO O6: `SolicitacaoBolsaPayload.validar_vigencia_capes` (`pedidos.py:273`) | — | Remover (coberto por `ck_bolsas_duracao_modalidade`) ou reutilizar no módulo de pedidos | — |
| VAL-07 | Baixa | Edital 13.3/13.4 | VALIDADOR_ÓRFÃO O7: `PedidoGenericoPayload.validar_regras_bolsa` (`pedidos.py:304`) | — | Idem O6 | — |
| VAL-08 | Baixa | Edital 13.3/13.4 | VALIDADOR_ÓRFÃO O8: `[módulo] validar_regras_duracao_capes` (`pedidos.py:109`) | — | Idem O6 | — |
| VAL-09 | Baixa | Edital 13.3/13.4 | VALIDADOR_ÓRFÃO O9: `[módulo] validar_payload_pedido_bolsa` (`pedidos.py:225`) | — | Idem O6 | — |
| VAL-10 | Média | Alteração 2 item 20.3-II | VALIDADOR_ÓRFÃO O10: `PlanoAcaoPeiUpdate.normalizar_data_envio_upd` (`planejamento.py:531`) | — | Criar `PUT /api/planejamento/{rede}/pei/{id}` com `PlanoAcaoPeiUpdate` | — |
| VAL-11 | Média | Alteração 2 item 20.3-II | VALIDADOR_ÓRFÃO O11: `PlanoAcaoPeiUpdate.validar_regras_atualizacao` (`planejamento.py:535`) | — | Idem O10 | — |
| VAL-12 | Média | Edital 27.3; 28 | VALIDADOR_ÓRFÃO O12: `RelatorioPrestacaoContasUpdate.normalizar_aliases` (`relatorios.py:340`) | — | Usar `RelatorioPrestacaoContasUpdate` em `PUT /api/relatorios/{rede}/{tipo_relatorio}` | — |
| VAL-13 | Alta | Edital 27.3-II/III; Manual AUXPE 6 | VALIDADOR_ÓRFÃO O13: `EnvioRelatorioPayload.bloquear_envio_sem_80_ou_justificativa` (`relatorios.py:414`) | — | Usar `EnvioRelatorioPayload` no callable `registrarEnvioRelatorio` e em rota REST de envio | — |
| VAL-14 | Média | Anexo II 2.4.1 | VALIDADOR_ÓRFÃO O14: `[módulo] validar_cotas_producao_anexo_ii` (`producoes.py:93`) | — | Chamar no `ProducaoIntelectualUpdate`; eliminar duplicidade com o método da classe | — |
| EXT-01 | Média | Edital 28 | `DespesaItemResponse` `extra='allow'` exibe chaves sem coluna | — | `extra='ignore'` + campos explícitos | — |
| EXT-02 | Média | Edital 6.2; 28 | `RepasseItemResponse` `extra='allow'` exibe vigência/parcelas não persistidas | Ver FIN-10 | `extra='ignore'` | — |
| EXT-03 | Média | Edital 27.3 | `RelatorioItemResponse` achata `conteudo` JSONB | Ver DSC-16 | Campos explícitos | — |
| JSN-01 | Média | Edital 25.3 | SCHEMA_JSONB_INDOCUMENTADO: `reunioes.participantes` | Tabela `reuniao_participantes` (`reuniao_id` FK, `membro_comite_id` FK anulável, `nome`, `instituicao_id`, `papel`, `presente`) | Schema Pydantic tipado para o JSONB (ou para a nova tabela) | Formulário estruturado |
| JSN-02 | Baixa | Anexo III Dim. 4 | SCHEMA_JSONB_INDOCUMENTADO: `acolhimento_iah.dados_extras` | Eliminar após mapear chaves; `extra='forbid'` | Schema Pydantic tipado para o JSONB (ou para a nova tabela) | Formulário estruturado |
| JSN-03 | Baixa | Edital 2.2-II | SCHEMA_JSONB_INDOCUMENTADO: `plano_acao_pei.alinhamento_pdi` | Schema `{pdi_vigencia_inicio, pdi_vigencia_fim, objetivos_pdi_relacionados[], pagina_pdi}` | Schema Pydantic tipado para o JSONB (ou para a nova tabela) | Formulário estruturado |
| JSN-04 | Baixa | Alteração 2 item 20.3-II | SCHEMA_JSONB_INDOCUMENTADO: `plano_acao_pei.anuencia` | Schema `{responsavel_nome, cargo, data, arquivo_id}` | Schema Pydantic tipado para o JSONB (ou para a nova tabela) | Formulário estruturado |
| JSN-05 | Baixa | Edital 2.2-II | SCHEMA_JSONB_INDOCUMENTADO: `plano_acao_pei.pdi_referencia` | Colunas `pdi_inicio`, `pdi_fim`, `pdi_link` | Schema Pydantic tipado para o JSONB (ou para a nova tabela) | Formulário estruturado |
| JSN-06 | Média | Anexo V | SCHEMA_JSONB_INDOCUMENTADO: `orcamento.missao_parametros` | Schema `{qtd_missoes, grupo_pais A–D, qtd_dias 7–20, valor_passagem, valor_seguro_usd, cambio}` | Schema Pydantic tipado para o JSONB (ou para a nova tabela) | Formulário estruturado |
| JSN-07 | Baixa | Manual AUXPE 1-VIII (comunicação com a CAPES) | SCHEMA_JSONB_INDOCUMENTADO: `painel_config.tecnico_capes` | Colunas `tecnico_capes_nome`, `tecnico_capes_email` | Schema Pydantic tipado para o JSONB (ou para a nova tabela) | Formulário estruturado |
| JSN-08 | Baixa | Alteração 2 item 20.3-I | SCHEMA_JSONB_INDOCUMENTADO: `diagnostico_ies.anuencia_proposta` | Migrar para `documentos` (`oficio_autoridade_maxima`) | Schema Pydantic tipado para o JSONB (ou para a nova tabela) | Formulário estruturado |
| JSN-09 | Baixa | Edital 15.2 | SCHEMA_JSONB_INDOCUMENTADO: `diagnostico_ies.apoio_fap` | Migrar para `faps` + `documentos` (`carta_apoio_fap`) | Schema Pydantic tipado para o JSONB (ou para a nova tabela) | Formulário estruturado |
| JSN-10 | Média | Edital 12.1.12 | SCHEMA_JSONB_INDOCUMENTADO: `diagnostico_ies.contrapartidas` | Migrar para `contrapartidas` (`ofertada`) | Schema Pydantic tipado para o JSONB (ou para a nova tabela) | Formulário estruturado |
| JSN-11 | Baixa | Anexo II 2.3.2-d | SCHEMA_JSONB_INDOCUMENTADO: `diagnostico_ies.cotutela_dupla_titulacao` | Migrar para `cotutelas_dupla_titulacao`/`dimensao_baseline_item` | Schema Pydantic tipado para o JSONB (ou para a nova tabela) | Formulário estruturado |
| JSN-12 | Baixa | FAQ III P26 | SCHEMA_JSONB_INDOCUMENTADO: `diagnostico_ies.curriculo_lingua_estrangeira` | Migrar para `dimensao_baseline_item` (dim. 3) | Schema Pydantic tipado para o JSONB (ou para a nova tabela) | Formulário estruturado |
| JSN-13 | Média | Anexos VIII/IX | SCHEMA_JSONB_INDOCUMENTADO: `diagnostico_ies.dirigente_maximo` | Colunas `dirigente_nome`, `dirigente_cargo`, `dirigente_inicio_mandato` | Schema Pydantic tipado para o JSONB (ou para a nova tabela) | Formulário estruturado |
| JSN-14 | Média | Manual AUXPE 2 | SCHEMA_JSONB_INDOCUMENTADO: `diagnostico_ies.instrumento_repasse` | Migrar para `orcamento.instrumento_repasse` (nível CG) | Schema Pydantic tipado para o JSONB (ou para a nova tabela) | Formulário estruturado |
| JSN-15 | Baixa | Anexo II 2.3.2-i | SCHEMA_JSONB_INDOCUMENTADO: `diagnostico_ies.integracao_sociedade_civil` | Migrar para `parceiros_nao_academicos` | Schema Pydantic tipado para o JSONB (ou para a nova tabela) | Formulário estruturado |
| JSN-16 | Baixa | Anexo III Dim. 2 | SCHEMA_JSONB_INDOCUMENTADO: `diagnostico_ies.outras_redes` | Migrar para `redes_internacionais` | Schema Pydantic tipado para o JSONB (ou para a nova tabela) | Formulário estruturado |
| JSN-17 | Baixa | Edital 2.2-II | SCHEMA_JSONB_INDOCUMENTADO: `diagnostico_ies.pdi` | Fundir com `plano_acao_pei` | Schema Pydantic tipado para o JSONB (ou para a nova tabela) | Formulário estruturado |
| JSN-18 | Alta | Edital 28; 30.3 | SCHEMA_JSONB_INDOCUMENTADO: `colecoes_documentos.dados` | Concluir migração; somente leitura (prioridade: `membros`, `bolsas`, `pedidos`/`despesas`) | Schema Pydantic tipado para o JSONB (ou para a nova tabela) | Formulário estruturado |
| FK-01 | Baixa | Anexo III (eixos de desagregação); Edital 27–28 (rastreabilidade) | INTEGRIDADE_REFERENCIAL_AUSENTE — referência presumida: redes / painel_config (rede_id) (4 colunas): `auditoria_mutacao.rede_id`, `auditoria_acesso_dados.rede_id`, `painel_config.rede_id`, `diagnostico_ies.rede_id` | FK para `painel_config.rede_id` (ON DELETE CASCADE nas tabelas de dados; RESTRICT em auditoria) — em `painel_config.rede_id`, FK para `redes.id` | Validar existência da referência no schema enquanto a FK não for criada | Selects dinâmicos (sem texto livre) |
| FK-02 | Baixa | Anexo III (eixos de desagregação); Edital 27–28 (rastreabilidade) | INTEGRIDADE_REFERENCIAL_AUSENTE — referência presumida: Polimórfico (registro alvo da auditoria) (2 colunas): `auditoria_mutacao.registro_id`, `auditoria_acesso_dados.registro_id` | Manter polimórfico (auditoria genérica); adicionar `CHECK` de formato UUID e índice `(tabela, registro_id)` | Validar existência da referência no schema enquanto a FK não for criada | Selects dinâmicos (sem texto livre) |
| FK-03 | Média | Anexo III (eixos de desagregação); Edital 27–28 (rastreabilidade) | INTEGRIDADE_REFERENCIAL_AUSENTE — referência presumida: diagnostico_ies / catálogo de IES (sigla) (24 colunas): `eventos_iah.instituicao_id`, `presencas_estrangeiros.instituicao_id`, `projetos_cooperacao_academica.instituicao_id`, `acordos_cooperacao.instituicao_id`, `cotutelas_dupla_titulacao.instituicao_id`, `bancas_internacionais.instituicao_id`, `redes_internacionais.instituicao_id`, `visibilidade_internacional.instituicao_id`, `disciplinas_ioc.instituicao_id`, `iniciativas_ioc.instituicao_id`, `membros_comite.instituicao_id`, `acoes_comunicacao.instituicao_id`, `compartilhamento_infraestrutura.ies_cedente_id`, `compartilhamento_infraestrutura.ies_beneficiaria_id`, `parceiros_nao_academicos.instituicao_id`, `producoes_impacto_sociedade.instituicao_id`, `diagnostico_mobilidade.instituicao_id`, `bolsas_mobilidade.instituicao_id`, `missoes_trabalho.instituicao_id`, `riscos.instituicao_id`, `despesas.instituicao_id`, `acolhimento_iah.instituicao_id`, `orcamento.instituicao_id`, `producoes_intelectuais.instituicao_id` | Criar `UNIQUE (rede_id, ies)` em `diagnostico_ies` e FK composta `(rede_id, instituicao_id) → diagnostico_ies(rede_id, ies)` (ON UPDATE CASCADE) | Validar existência da referência no schema enquanto a FK não for criada | Selects dinâmicos (sem texto livre) |
| FK-04 | Média | Anexo III (eixos de desagregação); Edital 27–28 (rastreabilidade) | INTEGRIDADE_REFERENCIAL_AUSENTE — referência presumida: tema (nome/id) (38 colunas): `eventos_iah.tema_id`, `presencas_estrangeiros.tema_id`, `projetos_cooperacao_academica.tema_id`, `acordos_cooperacao.tema_id`, `cotutelas_dupla_titulacao.tema_id`, `bancas_internacionais.tema_id`, `redes_internacionais.tema_id`, `visibilidade_internacional.tema_id`, `disciplinas_ioc.tema_id`, `iniciativas_ioc.tema_id`, `membros_comite.tema_id`, `marcos_governanca.tema_id`, `acoes_comunicacao.tema_id`, `compartilhamento_infraestrutura.tema_id`, `parceiros_nao_academicos.tema_id`, `producoes_impacto_sociedade.tema_id`, `dimensao_indicador.tema_id`, `diagnostico_mobilidade.tema_id`, `bolsas_mobilidade.tema_id`, `missoes_trabalho.tema_id`, `riscos.tema_id`, `reunioes.tema_id`, `termos.tema_id`, `despesas.tema_id`, `repasses.tema_id`, `comunicacao_ppgs.tema_id`, `acolhimento_iah.tema_id`, `propriedade_intelectual.tema_id`, `documentos.tema_id`, `editais_internos.tema_id`, `beneficiarios.tema_id`, `orcamento.tema_id`, `contrapartidas.tema_id`, `faps.tema_id`, `devolucoes.tema_id`, `producoes_intelectuais.tema_id`, `projeto.tema_id`, `relatorios_prestacao_contas.tema_id` | FK `tema_id → tema.id` (backfill por nome; unificar `tema`/`tema_nome` — FRM-11) | Validar existência da referência no schema enquanto a FK não for criada | Selects dinâmicos (sem texto livre) |
| FK-05 | Média | Anexo III (eixos de desagregação); Edital 27–28 (rastreabilidade) | INTEGRIDADE_REFERENCIAL_AUSENTE — referência presumida: tema_ppg / PPG Sucupira (12 colunas): `presencas_estrangeiros.ppg_id`, `projetos_cooperacao_academica.ppg_id`, `acordos_cooperacao.ppg_id`, `cotutelas_dupla_titulacao.ppg_id`, `bancas_internacionais.ppg_id`, `redes_internacionais.ppg_id`, `visibilidade_internacional.ppg_id`, `disciplinas_ioc.ppg_id`, `iniciativas_ioc.ppg_id`, `membros_comite.ppg_id`, `bolsas_mobilidade.ppg_id`, `producoes_intelectuais.ppg_id` | Criar catálogo `ppg_rede (rede_id, codigo_ppg, ies)` PK composta; FK composta `(rede_id, ppg_id) → ppg_rede` | Validar existência da referência no schema enquanto a FK não for criada | Selects dinâmicos (sem texto livre) |
| FK-06 | Alta | Anexo III (eixos de desagregação); Edital 27–28 (rastreabilidade) | INTEGRIDADE_REFERENCIAL_AUSENTE — referência presumida: beneficiarios (id/cpf_hash) (1 colunas): `bolsas_mobilidade.beneficiario_id` | Converter para UUID e FK `beneficiario_id → beneficiarios.id` (SET NULL) | Validar existência da referência no schema enquanto a FK não for criada | Selects dinâmicos (sem texto livre) |
| FK-07 | Média | Anexo III (eixos de desagregação); Edital 27–28 (rastreabilidade) | INTEGRIDADE_REFERENCIAL_AUSENTE — referência presumida: projeto (id) (5 colunas): `bolsas_mobilidade.projeto_id`, `missoes_trabalho.projeto_id`, `propriedade_intelectual.projeto_id`, `bolsas_cotas.projeto_id`, `bolsas_cotas.alocacao_projeto_id` | FK `projeto_id → projeto.id` (SET NULL) | Validar existência da referência no schema enquanto a FK não for criada | Selects dinâmicos (sem texto livre) |
| FK-08 | Média | Anexo III (eixos de desagregação); Edital 27–28 (rastreabilidade) | INTEGRIDADE_REFERENCIAL_AUSENTE — referência presumida: Polimórfico (membro/IES/beneficiário) (1 colunas): `termos.parte_id` | Substituir por colunas tipadas (`projeto_id`, `beneficiario_id`, `bolsa_id`, `ies_parte`) — ver DOC-08 | Validar existência da referência no schema enquanto a FK não for criada | Selects dinâmicos (sem texto livre) |
| FK-09 | Baixa | Anexo III (eixos de desagregação); Edital 27–28 (rastreabilidade) | INTEGRIDADE_REFERENCIAL_AUSENTE — referência presumida: colecoes_documentos ('pedidos') / legado (1 colunas): `despesas.pedido_id` | Após migração de pedidos (FRM-06), FK `pedido_id → pedidos.id`; até lá, coluna somente leitura | Validar existência da referência no schema enquanto a FK não for criada | Selects dinâmicos (sem texto livre) |
| FK-10 | Média | Anexo III (eixos de desagregação); Edital 27–28 (rastreabilidade) | INTEGRIDADE_REFERENCIAL_AUSENTE — referência presumida: Polimórfico (vínculo de origem) (1 colunas): `documentos.vinculo_id` | Substituir por `bolsa_id`, `projeto_id`, `ies` tipados (ver MET-10) | Validar existência da referência no schema enquanto a FK não for criada | Selects dinâmicos (sem texto livre) |
| FK-11 | Baixa | Anexo III (eixos de desagregação); Edital 27–28 (rastreabilidade) | INTEGRIDADE_REFERENCIAL_AUSENTE — referência presumida: Identificador externo ORCID (1 colunas): `beneficiarios.orcid_id` | Sem FK (identificador externo): `CHECK` regex `^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$` | Validar existência da referência no schema enquanto a FK não for criada | Selects dinâmicos (sem texto livre) |
| FK-12 | Baixa | Anexo III (eixos de desagregação); Edital 27–28 (rastreabilidade) | INTEGRIDADE_REFERENCIAL_AUSENTE — referência presumida: Identificador externo CNPq Lattes (1 colunas): `beneficiarios.lattes_id` | Sem FK (identificador externo): `CHECK` regex de 16 dígitos | Validar existência da referência no schema enquanto a FK não for criada | Selects dinâmicos (sem texto livre) |
| FK-13 | Baixa | Anexo III (eixos de desagregação); Edital 27–28 (rastreabilidade) | INTEGRIDADE_REFERENCIAL_AUSENTE — referência presumida: usuarios / membros (1 colunas): `tema.coordenador_id` | FK `coordenador_id → membros_comite.id` (SET NULL) | Validar existência da referência no schema enquanto a FK não for criada | Selects dinâmicos (sem texto livre) |
| FK-14 | Baixa | Anexo III (eixos de desagregação); Edital 27–28 (rastreabilidade) | INTEGRIDADE_REFERENCIAL_AUSENTE — referência presumida: Identificador externo Google OAuth (`sub`) (1 colunas): `usuarios.google_id` | Sem FK (identificador externo): `UNIQUE (google_id)` | Validar existência da referência no schema enquanto a FK não for criada | Selects dinâmicos (sem texto livre) |
| CK-01 | Alta | Edital 14.6 | Campo financeiro sem CheckConstraint: `orcamento.aprovado`, `executado`, `solicitado`, `valor_empenhado` | `CHECK (aprovado >= 0 AND executado >= 0 AND solicitado >= 0 AND valor_empenhado >= 0)`; `CHECK (valor_empenhado <= aprovado)` | `Field(ge=0)` correspondente nos schemas | `min=0` nos inputs |
| CK-02 | Média | Edital 6.2 | Campo financeiro sem CheckConstraint: `repasses.valor_repassado` | `CHECK (valor_repassado > 0)` | `Field(ge=0)` correspondente nos schemas | `min=0` nos inputs |
| CK-03 | Média | Portaria 1/2020 | Campo financeiro sem CheckConstraint: `bolsas_mobilidade.valor_mensal`, `valor_mensalidade`, `valor_auxilio_deslocamento`, `valor_auxilio_instalacao`, `valor_seguro_saude`, `valor_adicional_localidade`, `valor_total_concessao`, `taxa_conversao` | `CHECK (… >= 0)` em cada coluna; `taxa_conversao > 0` | `Field(ge=0)` correspondente nos schemas | `min=0` nos inputs |
| CK-04 | Média | Manual AUXPE 3.1–3.2 | Campo financeiro sem CheckConstraint: `missoes_trabalho.valor_total`, `valor_passagens`, `valor_diarias`, `valor_seguro`, `valor_diaria_unitario`, `qtd_diarias`, `diarias_equivalentes_auxpe` | `CHECK (… >= 0)`; `CHECK (diarias_equivalentes_auxpe <= duracao_dias - 1)` | `Field(ge=0)` correspondente nos schemas | `min=0` nos inputs |
| CK-05 | Baixa | Edital 12.1.12 | Campo financeiro sem CheckConstraint: `contrapartidas.valor_estimado` | `CHECK (valor_estimado >= 0)` | `Field(ge=0)` correspondente nos schemas | `min=0` nos inputs |
| CK-06 | Baixa | Edital 15.1 | Campo financeiro sem CheckConstraint: `faps.valor_estimado`, `valor_repassado`, `valor_executado` | `CHECK (… >= 0)` (ver FIN-35) | `Field(ge=0)` correspondente nos schemas | `min=0` nos inputs |
| CK-07 | Média | Manual do Sistema 9.1.3 | Campo financeiro sem CheckConstraint: `bolsas_cotas.duracao_meses`, `quantidade`, `valor_unitario`, `valor_total`, `valor_original_aprovado` | `CHECK (… >= 0)`; consistência (FIN-31) | `Field(ge=0)` correspondente nos schemas | `min=0` nos inputs |
| CK-08 | Baixa | Edital 29.3 | Campo financeiro sem CheckConstraint: `propriedade_intelectual.valor_custo_deposito`, `valor_custo_manutencao`, `valor_ganho_economico`, `percentual_participacao_criadores` | `CHECK (… >= 0)`; `percentual BETWEEN 0 AND 100` | `Field(ge=0)` correspondente nos schemas | `min=0` nos inputs |
| CK-09 | Média | Edital 14.4 | Campo financeiro sem CheckConstraint: `rede_parametros_orcamentarios.teto_anual`, `teto_total_4_anos`, `valor_solicitado`, `valor_aprovado` | `CHECK (teto_total_4_anos = teto_anual * 4)` (Edital 14.4); `CHECK (… >= 0)` | `Field(ge=0)` correspondente nos schemas | `min=0` nos inputs |
| CK-10 | Baixa | Edital 12.1.19 | Campo financeiro sem CheckConstraint: `plano_acao.orcamento` | `CHECK (orcamento >= 0)` | `Field(ge=0)` correspondente nos schemas | `min=0` nos inputs |
| CK-11 | Baixa | Anexo II 2.3.2-e | Campo financeiro sem CheckConstraint: `projetos_cooperacao_academica.valor_captado` | `CHECK (valor_captado >= 0)` | `Field(ge=0)` correspondente nos schemas | `min=0` nos inputs |
| DOM-01 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `eventos_iah`: `instituicao_id`, `tema_id` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-02 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `presencas_estrangeiros`: `instituicao_id`, `pais_origem`, `tipo_vinculo`, `ppg_id`, `tema_id` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-03 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `projetos_cooperacao_academica`: `instituicao_id`, `ppg_id`, `pais_parceiro`, `tema_id` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-04 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `acordos_cooperacao`: `instituicao_id`, `pais`, `finalidade`, `tema_id`, `ppg_id` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-05 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `cotutelas_dupla_titulacao`: `ppg_id`, `instituicao_id`, `tema_id` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-06 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `bancas_internacionais`: `ppg_id`, `pais_estrangeiro`, `tipo_participacao`, `instituicao_id`, `tema_id` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-07 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `redes_internacionais`: `instituicao_id`, `ppg_id`, `tema_id`, `pais_sede`, `papel_ies` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-08 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `visibilidade_internacional`: `instituicao_id`, `ppg_id`, `tema_id`, `tipo_registro`, `pais` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-09 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `disciplinas_ioc`: `instituicao_id`, `tema_id`, `ppg_id` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-10 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `iniciativas_ioc`: `instituicao_id`, `tema_id`, `tipo` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-11 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `plano_acao_pei`: `ies`, `ano_inicio`, `ano_fim`, `eixos` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-12 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `governanca_ies`: `ies`, `unidade_ri`, `centro_linguistico`, `recursos` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-13 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `acoes_comunicacao`: `tema_id` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-14 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `compartilhamento_infraestrutura`: `ies_cedente_id`, `ies_beneficiaria_id`, `tema_id`, `tipo_infraestrutura` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-15 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `parceiros_nao_academicos`: `instituicao_id`, `tema_id`, `eixos_atuacao`, `pais` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-16 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `producoes_impacto_sociedade`: `instituicao_id`, `tema_id`, `parceiro_id`, `tipo_producao` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-17 | Média | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `dimensao_indicador`: `ies`, `tema_id` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-18 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `diagnostico_mobilidade`: `instituicao_id`, `tema_id`, `agencia_fomento` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-19 | Alta | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `bolsas_mobilidade`: `instituicao_id`, `continente`, `fonte_recurso`, `tema_id` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-20 | Alta | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `missoes_trabalho`: `instituicao_id`, `tema_id`, `categoria_membro`, `tipo_missao` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-21 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `riscos`: `instituicao_id`, `tema_id`, `probabilidade`, `impacto` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-22 | Média | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `reunioes`: `instancia`, `tema_id` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-23 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `termos`: `parte_tipo` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-24 | Alta | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `despesas`: `subrubrica_codigo`, `favorecido_tipo_documento` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-25 | Média | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `repasses`: `situacao`, `tema_id` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-26 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `comunicacao_ppgs`: `ies`, `ppg`, `nota`, `idiomas`, `situacao_pagina` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-27 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `acolhimento_iah`: `instituicao_id`, `tipo`, `publico_alvo`, `tema_id` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-28 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `propriedade_intelectual`: `tema_id` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-29 | Média | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `documentos`: `escopo`, `tipo`, `etapa`, `obrigatorio_para` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-30 | Média | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `editais_internos`: `ies_emissora`, `tipo_fluxo`, `publico_alvo` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-31 | Média | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `bolsas_cotas`: `destino`, `alocacao_instancia` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-32 | Alta | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `beneficiarios`: `vinculo`, `genero`, `faixa_socioeconomica`, `base_legal_tratamento`, `raca_cor`, `regime_vinculo`, `tema_id` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-33 | Alta | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `orcamento`: `papel`, `fonte`, `instituicao_id`, `tema_id`, `rubrica`, `tipo_recurso_auxpe` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-34 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `contrapartidas`: `tema_id` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-35 | Média | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `faps`: `ies_beneficiaria`, `itens_fomentados`, `tema_id` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-36 | Média | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `producoes_intelectuais`: `instituicao_id`, `tema_id`, `ppg_id` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-37 | Média | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `diagnostico_ies`: `papel`, `uf_sede` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-38 | Média | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `projeto`: `tema_id`, `ies_executora`, `regime_vinculo` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-39 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `tema`: `ods`, `politicas`, `coordenador_regime_vinculo` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-40 | Média | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `plano_acao`: `ies`, `tipo`, `ods`, `politicas`, `alinhamento_ods`, `ies_participantes` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-41 | Baixa | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `tema_ppg`: `ies`, `modalidade` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-42 | Média | Conforme domínio de cada campo (Seção 6.3) | [VALIDADO APENAS NO FRONTEND] — `relatorios_prestacao_contas`: `ies`, `tema_id` | `CHECK (col IN (...))` com as opções do formulário (ou FK para catálogo/`diagnostico_ies`/`tema`) | Enum/`Literal` no schema (criar schema onde a rota usa `dict`) | Manter selects; tratar 422 |
| DOM-43 | Baixa | Seção 6.3(b) | [SEM VALIDAÇÃO] — `acordos_cooperacao.nivel_abrangencia` sem proteção de domínio | `CHECK`/FK de catálogo (ou remoção, se redundante) | Validador no schema | Select com opções fechadas |
| DOM-44 | Baixa | Seção 6.3(b) | [SEM VALIDAÇÃO] — `visibilidade_internacional.papel_participacao` sem proteção de domínio | `CHECK`/FK de catálogo (ou remoção, se redundante) | Validador no schema | Select com opções fechadas |
| DOM-45 | Baixa | Seção 6.3(b) | [SEM VALIDAÇÃO] — `plano_acao_pei.papel` sem proteção de domínio | `CHECK`/FK de catálogo (ou remoção, se redundante) | Validador no schema | Select com opções fechadas |
| DOM-46 | Média | Seção 6.3(b) | [SEM VALIDAÇÃO] — `dimensao_indicador.fonte_auto` sem proteção de domínio | `CHECK`/FK de catálogo (ou remoção, se redundante) | Validador no schema | Select com opções fechadas |
| DOM-47 | Média | Seção 6.3(b) | [SEM VALIDAÇÃO] — `dimensao_indicador.situacao_atual_qualitativa` sem proteção de domínio | `CHECK`/FK de catálogo (ou remoção, se redundante) | Validador no schema | Select com opções fechadas |
| DOM-48 | Média | Seção 6.3(b) | [SEM VALIDAÇÃO] — `dimensao_baseline_item.fonte` sem proteção de domínio | `CHECK`/FK de catálogo (ou remoção, se redundante) | Validador no schema | Select com opções fechadas |
| DOM-49 | Baixa | Seção 6.3(b) | [SEM VALIDAÇÃO] — `diagnostico_mobilidade.modalidade` sem proteção de domínio | `CHECK`/FK de catálogo (ou remoção, se redundante) | Validador no schema | Select com opções fechadas |
| DOM-50 | Baixa | Seção 6.3(b) | [SEM VALIDAÇÃO] — `bolsas_mobilidade.pais_origem` sem proteção de domínio | `CHECK`/FK de catálogo (ou remoção, se redundante) | Validador no schema | Select com opções fechadas |
| DOM-51 | Média | Seção 6.3(b) | [SEM VALIDAÇÃO] — `bolsas_mobilidade.bolsa_origem_id` sem proteção de domínio | `CHECK`/FK de catálogo (ou remoção, se redundante) | Validador no schema | Select com opções fechadas |
| DOM-52 | Baixa | Seção 6.3(b) | [SEM VALIDAÇÃO] — `missoes_trabalho.pais_origem` sem proteção de domínio | `CHECK`/FK de catálogo (ou remoção, se redundante) | Validador no schema | Select com opções fechadas |
| DOM-53 | Baixa | Seção 6.3(b) | [SEM VALIDAÇÃO] — `missoes_trabalho.recebe_diaria_outra_fonte` sem proteção de domínio | `CHECK`/FK de catálogo (ou remoção, se redundante) | Validador no schema | Select com opções fechadas |
| DOM-54 | Alta | Seção 6.3(b) | [SEM VALIDAÇÃO] — `despesas.subtipo_despesa` sem proteção de domínio | `CHECK`/FK de catálogo (ou remoção, se redundante) | Validador no schema | Select com opções fechadas |
| DOM-55 | Média | Seção 6.3(b) | [SEM VALIDAÇÃO] — `propriedade_intelectual.fonte_custeio` sem proteção de domínio | `CHECK`/FK de catálogo (ou remoção, se redundante) | Validador no schema | Select com opções fechadas |
| DOM-56 | Média | Seção 6.3(b) | [SEM VALIDAÇÃO] — `bolsas_cotas.modalidade` sem proteção de domínio | `CHECK`/FK de catálogo (ou remoção, se redundante) | Validador no schema | Select com opções fechadas |
| DOM-57 | Baixa | Seção 6.3(b) | [SEM VALIDAÇÃO] — `beneficiarios.origem` sem proteção de domínio | `CHECK`/FK de catálogo (ou remoção, se redundante) | Validador no schema | Select com opções fechadas |
| DOM-58 | Baixa | Seção 6.3(b) | [SEM VALIDAÇÃO] — `orcamento.fonte_nome` sem proteção de domínio | `CHECK`/FK de catálogo (ou remoção, se redundante) | Validador no schema | Select com opções fechadas |
| KPI-01 | Baixa | — | `FONTE_INDETERMINADA`: 0 ocorrências (radiografia 7.9) — nenhuma proposta de fonte necessária | — | — | — |
| KPI-02 | Baixa | Anexo III Dim. 1 | `#gov-tab-count-5` HARDCODED (`0`) | — | — | Atribuir contagem em `governanca-dashboard.js` |

> ✓ SEÇÃO 7 CONCLUÍDA

---

## SEÇÃO 8 — RESUMO QUANTITATIVO DA AUDITORIA

**Metodologia de contagem.**
- **Coluna "Total"**: número de ocorrências do marcador de classificação nas tabelas de auditoria das Seções 1 a 6 deste documento (excluído o catálogo 6.5, informado à parte), ou — para as categorias da radiografia — a contagem exata da própria radiografia (rotas, validadores, colunas).
- **Colunas de severidade**: distribuição dos **itens da Matriz da Seção 7** cuja classificação principal pertence à categoria (cada item da matriz foi atribuído a uma única categoria; total de 268 itens). Para `INTEGRIDADE_REFERENCIAL_AUSENTE` a distribuição é por coluna (93), segundo a severidade do grupo de FK correspondente.

| Categoria | Total | Crítica | Alta | Média | Baixa |
|---|---|---|---|---|---|
| Itens `CONFORME` | 125 | — | — | — | — |
| Itens `PARCIAL` | 146 | 0 | 7 | 27 | 10 |
| Itens `AUSENTE NO SISTEMA` | 65 | 0 | 10 | 32 | 9 |
| Itens `NÃO CONSTA NA BASE NORMATIVA` | 24 (+ 80 no catálogo de validadores 6.5) | 0 | 0 | 1 | 5 |
| Itens `[SEM VALIDAÇÃO]` | 58 (+ 15 no catálogo 6.5; + 16 colunas `[SEM_PROTEÇÃO]`) | 0 | 12 | 22 | 15 |
| Itens `[VALIDADO APENAS NO FRONTEND]` | 12 (+ 142 colunas `[FRONTEND]` da Seção 6.3-a) | 0 | 8 | 13 | 25 |
| Itens `[VALIDADO APENAS NO BACKEND]` | 39 | 0 | 1 | 5 | 1 |
| Itens `[VALIDADO NO BACKEND E FRONTEND]` (informativo) | 30 | — | — | — | — |
| Riscos `RISCO_TENANT` / `VAZAMENTO_TENANT` | 160 rotas de escrita (das quais 1 também `VAZAMENTO_TENANT`: `POST /api/coletores/executar`) — 18 itens de matriz (TEN-01 a TEN-18) | 18 itens (160 rotas) | 0 | 0 | 0 |
| `VALIDADOR_ÓRFÃO` | 14 (11 órfãos diretos + 3 helpers) | 0 | 1 | 6 | 7 |
| `SCHEMA_JSONB_INDOCUMENTADO` | 18 colunas | 0 | 1 | 5 | 12 |
| `FONTE_INDETERMINADA` (KPIs) | 0 (1 elemento `HARDCODED`: `#gov-tab-count-5`) | 0 | 0 | 0 | 0 |
| `INTEGRIDADE_REFERENCIAL_AUSENTE` | 93 colunas (14 grupos de FK — FK-01 a FK-14) | 0 | 1 | 81 | 11 |
| `DOCUMENTO_AUSENTE_NA_PASTA` | 19 (A1 a A19) | — | — | — | — |

**Totais da Matriz da Seção 7:** 268 itens — Crítica 18; Alta 41; Média 117; Baixa 92.

| Bloco da matriz | Itens | Crítica | Alta | Média | Baixa |
|---|---:|---:|---:|---:|---:|
| `TEN` — Multi-tenant e LGPD | 23 | 18 | 2 | 3 | 0 |
| `DOC` — Conformidade documental | 28 | 0 | 5 | 17 | 6 |
| `FIN` — Regras financeiras | 36 | 0 | 13 | 19 | 4 |
| `DSC` — Campos descartados | 16 | 0 | 3 | 11 | 2 |
| `FRM` — Formulários e contratos | 12 | 0 | 2 | 7 | 3 |
| `DIM` — Dimensões do Anexo III | 14 | 0 | 1 | 8 | 5 |
| `MET` — Metas, marcos e painéis | 19 | 0 | 5 | 9 | 5 |
| `VAL` — Validadores órfãos | 14 | 0 | 1 | 6 | 7 |
| `EXT` — `extra='allow'` | 3 | 0 | 0 | 3 | 0 |
| `JSN` — JSONB indocumentados | 18 | 0 | 1 | 5 | 12 |
| `FK` — Integridade referencial (grupos) | 14 | 0 | 1 | 6 | 7 |
| `CK` — Campos financeiros sem CheckConstraint | 11 | 0 | 1 | 5 | 5 |
| `DOM` — Domínios sem proteção no banco | 58 | 0 | 6 | 18 | 34 |
| `KPI` — Fonte de KPIs | 2 | 0 | 0 | 0 | 2 |
| **Total** | **268** | **18** | **41** | **117** | **92** |

> ✓ SEÇÃO 8 CONCLUÍDA

---

## SEÇÃO 9 — PLANO DE EXECUÇÃO PRIORIZADO

**Princípios de compatibilidade (aplicados a todas as ondas):** (i) toda coluna nova entra como anulável ou com `server_default`, seguida de *backfill* e só então `SET NOT NULL`; (ii) todo `CHECK` novo é criado com `NOT VALID`, os dados legados são saneados por script idempotente e o `VALIDATE CONSTRAINT` é executado em migration posterior; (iii) colunas redundantes são **deprecadas** (mantidas e ignoradas pelo schema) por pelo menos um ciclo antes de remoção; (iv) rotas legadas (`colecoes_relacionais`, callables `deprecated=True`, `colecoes_documentos`) permanecem em leitura até a migração completa; (v) cada onda termina com teste de regressão de paridade formulário × schema × ORM (radiografia 5.3) e teste de isolamento por rede.
**Cadeia de migrations:** a cadeia atual é linear com *head* único `28e5f6a7b8c9` (`onda5_56_diagnostico_ies_drop_jsonb_redundantes`). Os identificadores de revisão abaixo são sugestões; o `down_revision` de cada migration é a anterior da lista.
**Cobertura:** os 268 itens da Matriz (Seção 7) estão distribuídos sem repetição entre as 5 ondas; os ajustes de formulário dos itens das Ondas 2 e 3 (coluna "Ajuste no Formulário/Dashboard") são publicados junto com a Onda 4.

### Onda 1 — Segurança e Multi-tenant (Crítico — bloqueante)

Pré-requisito de todas as demais ondas. Nenhuma migration estrutural das Ondas 2 a 5 deve ser aplicada antes da conclusão e validação desta onda.

| Passo | Ação | Itens |
|---:|---|---|
| 1 | Criar dependência única `exigir_membro_da_rede(rede_id)` (usuário autenticado + pertencimento + papel mínimo) e aplicá-la a **todas** as 160 rotas `RISCO_TENANT`, começando pelas que tocam dados LGPD e financeiros: `colecoes_relacionais.py` (39), `lgpd.py` (1), `mobilidade.py` (12), `orcamento.py` (12), `planejamento.py` (15), `governanca.py` (15), `configuracoes.py` (1) | `TEN-01` a `TEN-18` |
| 2 | `POST /api/coletores/executar`: exigir `usuario_eh_plataforma` e `rede` obrigatória (`VAZAMENTO_TENANT`) | `TEN-03` (coletores) |
| 3 | Reescrever `verificar_pertencimento_rede` sobre `membros_comite` (fonte relacional), mantendo o JSONB `membros` apenas como *fallback* de leitura temporário | `TEN-19` |
| 4 | Uploads: `rede` obrigatória em `POST /api/upload`; rate limit e confirmação no formulário público de indicação ao CG; inventário e proteção das rotas `GET` | `TEN-20`, `TEN-21`, `TEN-22` |
| 5 | LGPD: `MembroRedeItem` com `extra='ignore'`; hash/mascaramento de CPF de coordenadores; priorizar a migração do JSONB `membros` e `bolsas` | `TEN-23`, `DOC-23`, `JSN-18` |
| 6 | Testes automatizados: para cada rota de escrita, um usuário da rede A deve receber 403 ao operar na rede B | Todos acima |

Itens da Onda 1 (25): `TEN-01`, `TEN-02`, `TEN-03`, `TEN-04`, `TEN-05`, `TEN-06`, `TEN-07`, `TEN-08`, `TEN-09`, `TEN-10`, `TEN-11`, `TEN-12`, `TEN-13`, `TEN-14`, `TEN-15`, `TEN-16`, `TEN-17`, `TEN-18`, `TEN-19`, `TEN-20`, `TEN-21`, `TEN-22`, `TEN-23`, `DOC-23`, `JSN-18`.

### Onda 2 — Banco & Migrations

| # | `revision` sugerida | `down_revision` | Nome | Conteúdo | Itens |
|---:|---|---|---|---|---|
| M1 | `29a1b2c3d4e5` | `28e5f6a7b8c9` | `onda6_61_termos_resultado_final_governanca` | Colunas de Resultado Final em `painel_config`; homologação em `diagnostico_ies`; `termos` (signatários, `data_envio_pela_capes`, colunas tipadas de parte, novos tipos `outorga_comite_gestor`/`instrumento_repasse_institucional`, CHECK de dupla assinatura `NOT VALID`); `prestacao_contas_gestor`; índice único de presidente; campos do Anexo X em `projeto`/`tema`; `tema.indicado_por_reuniao_id` | `DOC-01`, `DOC-02`, `DOC-03`, `DOC-04`, `DOC-05`, `DOC-06`, `DOC-08`, `DOC-13`, `DOC-17`, `DOC-19`, `DOC-25`, `DOC-26`, `DOC-27` |
| M2 | `2ab2c3d4e5f6` | `29a1b2c3d4e5` | `onda6_62_repasses_despesas_financeiro` | `repasses` (data, bruto, líquido, ordem bancária, vigência, prazo, `projeto_id`, habilitação no exterior) + `repasse_parcelas`; `despesas` (moeda/câmbio, `CHECK valor > 0`, subrubrica obrigatória para custeio, declaração de parentesco, PJ para hospedagem de palestrante; saneamento dos códigos de meio de pagamento); `plano_trabalho_anual`; `beneficiarios.situacao_prestacao_contas`; CHECKs financeiros de `orcamento`, `repasses`, `rede_parametros_orcamentarios`, `plano_acao` | `FIN-03`, `FIN-04`, `FIN-06`, `FIN-07`, `FIN-08`, `FIN-09`, `FIN-10`, `FIN-15`, `FIN-32`, `FIN-36`, `MET-16`, `CK-01`, `CK-02`, `CK-09`, `CK-10` |
| M3 | `2bc3d4e5f6a7` | `2ab2c3d4e5f6` | `onda6_63_bolsas_missoes_catalogos` | `catalogo_valor_beneficio`, `catalogo_cidade_alto_custo`; `bolsas_mobilidade` (retorno previsto, situação do retorno, dependentes, finalidade de capacitação, interstício adiado; CHECKs de duração não nula e acumulado derivado) + `bolsa_periodos`; `missoes_trabalho` (continente, BRICS, formato, taxa BC, afastamento, seguro cortesia, CHECK de categoria); status `rascunho`; campos de procurador/endereço profissional/telefone/titulação em `beneficiarios`; CHECKs de valores de bolsas, missões e cotas | `FIN-16`, `FIN-17`, `FIN-19`, `FIN-20`, `FIN-21`, `FIN-22`, `FIN-23`, `FIN-24`, `FIN-26`, `FIN-27`, `FIN-29`, `FIN-31`, `DIM-05`, `FRM-02`, `FRM-10`, `CK-03`, `CK-04`, `CK-07` |
| M4 | `2cd4e5f6a7b8` | `2bc3d4e5f6a7` | `onda6_64_marcos_relatorios_indicadores` | Ampliar `ck_marcos_governanca_tipo` (prestação de contas anual/final, relatório parcial e final de projeto, desistência); `marcos_governanca.projeto_id`; `solicitacoes_capes`; `documentos.bolsa_id`; colunas dedicadas em `relatorios_prestacao_contas` (`data_envio`, `protocolo_sei`, `percentual_metas_cumpridas`, `justificativa_nao_execucao`, `parecer_capes`, `pendencias`); `bolsa_anexos`; `plano_acao_pei.ano_referencia`; CHECK de crédito CAPES na execução (`NOT VALID`); `dimensao_indicador.ano_referencia`; migração de `dimensao_baseline`; `POLO_DESENVOLVIMENTO` | `MET-03`, `MET-04`, `MET-05`, `MET-06`, `MET-07`, `MET-08`, `MET-09`, `MET-10`, `DSC-14`, `DSC-15`, `DSC-16`, `DIM-04`, `DIM-09`, `DIM-11`, `DIM-12`, `DIM-13` |
| M5 | `2de5f6a7b8c9` | `2cd4e5f6a7b8` | `onda6_65_catalogo_vedacoes_manual_auxpe` | Reseed de `catalogo_vedacao` com os 19 incisos do Manual AUXPE 3.2.4 + nepotismo + remarcação/bagagem + taxa de gerenciamento; códigos `VED_*` antigos com `ativo=false` | `FIN-02` |
| M6 | `2ef6a7b8c9d0` | `2de5f6a7b8c9` | `onda6_66_integridade_referencial_eixos` | `UNIQUE (rede_id, ies)` em `diagnostico_ies`; catálogo `ppg_rede`; FKs das 93 colunas (`NOT VALID` → saneamento → `VALIDATE`); padronização de `tema_id`; `arquivos.rede_id`; unicidade global de coordenador | `FK-01`, `FK-02`, `FK-03`, `FK-04`, `FK-05`, `FK-06`, `FK-07`, `FK-08`, `FK-09`, `FK-10`, `FK-11`, `FK-12`, `FK-13`, `FK-14`, `FRM-11`, `DOC-21`, `DOC-22` |
| M7 | `2f07b8c9d0e1` | `2ef6a7b8c9d0` | `onda6_67_dominios_check_constraints` | CHECKs de domínio das 142 colunas `[FRONTEND]` e 16 `[SEM_PROTEÇÃO]` (`NOT VALID`), CHECKs restantes de valores (contrapartidas, FAPs, PI, cotação), consistência FAP, papel × tipo de comitê | `DOM-01`, `DOM-02`, `DOM-03`, `DOM-04`, `DOM-05`, `DOM-06`, `DOM-07`, `DOM-08`, `DOM-09`, `DOM-10`, `DOM-11`, `DOM-12`, `DOM-13`, `DOM-14`, `DOM-15`, `DOM-16`, `DOM-17`, `DOM-18`, `DOM-19`, `DOM-20`, `DOM-21`, `DOM-22`, `DOM-23`, `DOM-24`, `DOM-25`, `DOM-26`, `DOM-27`, `DOM-28`, `DOM-29`, `DOM-30`, `DOM-31`, `DOM-32`, `DOM-33`, `DOM-34`, `DOM-35`, `DOM-36`, `DOM-37`, `DOM-38`, `DOM-39`, `DOM-40`, `DOM-41`, `DOM-42`, `DOM-43`, `DOM-44`, `DOM-45`, `DOM-46`, `DOM-47`, `DOM-48`, `DOM-49`, `DOM-50`, `DOM-51`, `DOM-52`, `DOM-53`, `DOM-54`, `DOM-55`, `DOM-56`, `DOM-57`, `DOM-58`, `CK-05`, `CK-06`, `CK-08`, `CK-11`, `FIN-35`, `DOC-11` |
| M8 | `3018c9d0e1f2` | `2f07b8c9d0e1` | `onda6_68_estruturacao_jsonb` | Tabela `reuniao_participantes`; schemas tipados/colunas para os 17 JSONB indocumentados; migração de dados de `diagnostico_ies.*` para as tabelas de execução; conclusão da migração de `membros` | `JSN-01`, `JSN-02`, `JSN-03`, `JSN-04`, `JSN-05`, `JSN-06`, `JSN-07`, `JSN-08`, `JSN-09`, `JSN-10`, `JSN-11`, `JSN-12`, `JSN-13`, `JSN-14`, `JSN-15`, `JSN-16`, `JSN-17`, `DOC-28` |
| M9 | `3129d0e1f2a3` | `3018c9d0e1f2` | `onda6_69_views_equidade_cartao_devolucoes` | Views `vw_equidade_ppg_ies`, `vw_cumprimento_metas_ies`, `vw_uso_cartao_dia_mes`; ampliação de `vw_cobertura_beneficiarios_ies`; coluna gerada de `devolvido` | `MET-13`, `MET-14`, `MET-15`, `FIN-05` |
| M10 | `3230e1f2a3b4` | `3129d0e1f2a3` | `onda6_70_validate_constraints` | `VALIDATE CONSTRAINT` de todos os CHECKs e FKs criados como `NOT VALID` nas migrations M1–M9, após os scripts de saneamento | Validação final dos itens M1–M9 |

Itens da Onda 2 (166): `DOC-01`, `DOC-02`, `DOC-03`, `DOC-04`, `DOC-05`, `DOC-06`, `DOC-08`, `DOC-13`, `DOC-17`, `DOC-19`, `DOC-25`, `DOC-26`, `DOC-27`, `FIN-03`, `FIN-04`, `FIN-06`, `FIN-07`, `FIN-08`, `FIN-09`, `FIN-10`, `FIN-15`, `FIN-32`, `FIN-36`, `MET-16`, `CK-01`, `CK-02`, `CK-09`, `CK-10`, `FIN-16`, `FIN-17`, `FIN-19`, `FIN-20`, `FIN-21`, `FIN-22`, `FIN-23`, `FIN-24`, `FIN-26`, `FIN-27`, `FIN-29`, `FIN-31`, `DIM-05`, `FRM-02`, `FRM-10`, `CK-03`, `CK-04`, `CK-07`, `MET-03`, `MET-04`, `MET-05`, `MET-06`, `MET-07`, `MET-08`, `MET-09`, `MET-10`, `DSC-14`, `DSC-15`, `DSC-16`, `DIM-04`, `DIM-09`, `DIM-11`, `DIM-12`, `DIM-13`, `FIN-02`, `FK-01`, `FK-02`, `FK-03`, `FK-04`, `FK-05`, `FK-06`, `FK-07`, `FK-08`, `FK-09`, `FK-10`, `FK-11`, `FK-12`, `FK-13`, `FK-14`, `FRM-11`, `DOC-21`, `DOC-22`, `DOM-01`, `DOM-02`, `DOM-03`, `DOM-04`, `DOM-05`, `DOM-06`, `DOM-07`, `DOM-08`, `DOM-09`, `DOM-10`, `DOM-11`, `DOM-12`, `DOM-13`, `DOM-14`, `DOM-15`, `DOM-16`, `DOM-17`, `DOM-18`, `DOM-19`, `DOM-20`, `DOM-21`, `DOM-22`, `DOM-23`, `DOM-24`, `DOM-25`, `DOM-26`, `DOM-27`, `DOM-28`, `DOM-29`, `DOM-30`, `DOM-31`, `DOM-32`, `DOM-33`, `DOM-34`, `DOM-35`, `DOM-36`, `DOM-37`, `DOM-38`, `DOM-39`, `DOM-40`, `DOM-41`, `DOM-42`, `DOM-43`, `DOM-44`, `DOM-45`, `DOM-46`, `DOM-47`, `DOM-48`, `DOM-49`, `DOM-50`, `DOM-51`, `DOM-52`, `DOM-53`, `DOM-54`, `DOM-55`, `DOM-56`, `DOM-57`, `DOM-58`, `CK-05`, `CK-06`, `CK-08`, `CK-11`, `FIN-35`, `DOC-11`, `JSN-01`, `JSN-02`, `JSN-03`, `JSN-04`, `JSN-05`, `JSN-06`, `JSN-07`, `JSN-08`, `JSN-09`, `JSN-10`, `JSN-11`, `JSN-12`, `JSN-13`, `JSN-14`, `JSN-15`, `JSN-16`, `JSN-17`, `DOC-28`, `MET-13`, `MET-14`, `MET-15`, `FIN-05`.

### Onda 3 — Schemas & Validações Backend

| Passo | Ação | Itens |
|---:|---|---|
| 1 | Conectar validadores órfãos: `EnvioRelatorioPayload` no envio de relatórios (prioridade — regra dos 80%); `PlanoAcaoPeiUpdate` em nova rota `PUT …/pei/{id}`; `RelatorioPrestacaoContasUpdate`; `PlanoGovernancaRedeCreate`; `RiscoInstitucionalCreate` em rota própria; cotas de produção no `Update`; composição como alerta; remover validadores de pedidos cobertos pelo banco | `VAL-01` a `VAL-14`, `MET-01`, `DIM-07` |
| 2 | Corrigir perda silenciosa: incluir nos schemas `Create`/`Update` todos os campos descartados (radiografia 5.3) e trocar `extra='allow'` por campos explícitos nas respostas | `DSC-01` a `DSC-13`, `EXT-01` a `EXT-03`, `FIN-14`, `FIN-25`, `FIN-33` |
| 3 | Substituir as gravações por `dict` de `colecoes_relacionais.py` por schemas dedicados (`termos`, `despesas`, `repasses`, `beneficiarios`, `documentos`, `reunioes`, `riscos`, `comunicacao_ppgs`, `acolhimento_iah`, `propriedade_intelectual`, `editais_internos`, `bolsas_cotas`, `diagnostico_swot`); despesas passam a usar exclusivamente `registrar-despesa` | `FIN-01`, `DOC-07`, `DOC-09` |
| 4 | Novos validadores normativos: exercício do envelope e vedação de estouro (FAQ III P24; Edital 14.6); limite de 1 missão/ano (Portaria 8/2018 Art. 9º-III); requisitos do Anexo XII; acúmulo/48 meses (Portaria 23/2017); paridade mínima do CG; nacionalidade/visto do PR; composição do CA; vedação PR/coordenador como bolsista; regime de vínculo com 422; vedação de nova bolsa na mesma modalidade; suspensão de recursos bloqueando despesas | `FIN-13`, `FIN-18`, `FIN-28`, `FIN-30`, `DOC-12`, `DOC-14`, `DOC-15`, `DOC-18`, `DOC-20`, `MET-12`, `MET-18`, `DIM-08` |
| 5 | Contratos e rotas: `TipoRelatorioPrestacaoEnum` com `PRESTACAO_CONTAS_ANUAL`/`FINAL`; rotas `PUT` ausentes; módulo relacional de pedidos e chamados; filtros `ies`/`tema_id`/`ano` em SQL nos 12 endpoints da radiografia 7.4 | `FRM-01`, `FRM-05`, `FRM-06`, `FRM-08` |
| 6 | Documentar o método do cálculo dos 80% e expor por IES; reescrever o job `prazos_da_bolsa` sobre `bolsas_mobilidade` | `MET-02`, `MET-17` |

Itens da Onda 3 (56): `VAL-01`, `VAL-02`, `VAL-03`, `VAL-04`, `VAL-05`, `VAL-06`, `VAL-07`, `VAL-08`, `VAL-09`, `VAL-10`, `VAL-11`, `VAL-12`, `VAL-13`, `VAL-14`, `EXT-01`, `EXT-02`, `EXT-03`, `DSC-01`, `DSC-02`, `DSC-03`, `DSC-04`, `DSC-05`, `DSC-06`, `DSC-07`, `DSC-08`, `DSC-09`, `DSC-10`, `DSC-11`, `DSC-12`, `DSC-13`, `FIN-01`, `FIN-13`, `FIN-14`, `FIN-18`, `FIN-25`, `FIN-28`, `FIN-30`, `FIN-33`, `FRM-01`, `FRM-05`, `FRM-06`, `FRM-08`, `DOC-07`, `DOC-09`, `DOC-12`, `DOC-14`, `DOC-15`, `DOC-18`, `DOC-20`, `MET-01`, `MET-02`, `MET-12`, `MET-17`, `MET-18`, `DIM-07`, `DIM-08`.

### Onda 4 — Formulários & Opções Frontend

| Passo | Ação | Itens |
|---:|---|---|
| 1 | Alinhar opções de select aos `CHECK` do banco: exercício 2026–2030 nos modais; opções VI–VIII em `modal-contrapartida`; instrumentos `ted_simec`/`convenio_transfere_gov`/`descentralizacao_orcamentaria` em `repasses`; vigências por modalidade em `bolsa-novo.js`; remoção de regimes inválidos no formulário de projeto; `ano_1`/`ano_3` em `dimensoes`; `acoes_institucionais` em `orcamento` | `FRM-04`, `FIN-11`, `FIN-34` (e a coluna "Formulário" de `FIN-15`, `FIN-20`, `DOC-20`, `DIM-11`) |
| 2 | Incluir `repasse_id` (select) no formulário de despesas e redirecionar para `registrar-despesa`; corrigir nomes enviados (`arquivo_id`, `tema_nome`, `instituicao_id`); corrigir contratos `db.js`/`form-cadastro.js` | `FRM-03`, `FRM-07` (e a coluna "Formulário" de `FIN-01`, `DSC-01`, `DSC-09`, `DSC-11`) |
| 3 | Novos campos de execução nos formulários (signatários e tipo de termo do CG; declaração de saúde; indicação do coordenador de tema; campos do Anexo X para tema; procurador/endereço/telefone do beneficiário; períodos do PVB; dependentes; retorno previsto readonly; checklist das 19 vedações do Manual) | Coluna "Formulário" dos itens `DOC-05`, `DOC-06`, `DOC-19`, `DOC-25`, `DOC-26`, `FRM-10`, `FIN-02`, `FIN-22`, `FIN-24`, `FIN-26` |
| 4 | Remover/ocultar campos de proposta e redundantes sem utilidade na execução (`tipo_recurso_auxpe`, `papel` do orçamento, `valor_mensal`, `tema`/`ies`/`pedido_id` em despesas, `coordenadores` JSON do tema); rotular SWOT, restrições de coordenador de tema e tipos de produção sem lastro como "política interna/complementar" | `FRM-09`, `FRM-12`, `DOC-24`, `DIM-10` |
| 5 | Elevar o limite de upload de `termos` para 5 MB; atribuir contagem a `#gov-tab-count-5` | `DOC-10`, `KPI-02`, `KPI-01` (registro de inexistência de `FONTE_INDETERMINADA`) |

Itens da Onda 4 (12): `FRM-03`, `FRM-04`, `FRM-07`, `FRM-09`, `FRM-12`, `FIN-11`, `FIN-34`, `DOC-10`, `DOC-24`, `DIM-10`, `KPI-02`, `KPI-01`.

### Onda 5 — Cálculos, Alertas & Painéis

| Passo | Ação | Itens |
|---:|---|---|
| 1 | **Datas de marcos calculadas automaticamente** a partir da data de assinatura e envio do Termo de Outorga do CG (Ata — Edital 25.3) e de `periodo_inicio`/`periodo_fim` (relatórios anuais, avaliação intermediária e final + 90 dias), com recálculo ao alterar `painel_config`; unificar `calcular_datas_marcos_capes` e `gerar_cronograma_relatorios`; marcos de prestação de contas por AUXPE (prazos parametrizáveis até a obtenção da Portaria CAPES nº 37/2026 — A2) | `MET-11` (dependências: `MET-03`–`MET-06`) |
| 2 | **Amarração reunião × marco**: manter `sincronizar_marco_automatico` (já existente) após a migração de `reunioes` para schema dedicado e `reuniao_participantes` | `MET-11` (dependências: `JSN-01`, `DOC-28`) |
| 3 | **½ diária (Manual AUXPE 3.2 / Webinário 2)**: garantir que `validar_regras_auxpe_missao` **recalcule** `diarias_equivalentes_auxpe = duracao_dias − 1` no backend (não apenas confira o valor enviado); teto por grupo A–D e Grupo B para estrangeiros | `FIN-16`, `CK-04` (implementados nas Ondas 2/3; validação nesta onda) |
| 4 | **Retorno de bolsistas (60 dias)**: alertas D-30/D-15/D-7/D+1 sobre `data_retorno_previsto`; situação "vencido"; interstício | `FIN-24`, `MET-17` (validação), `MET-19` (desativar alertas legados) |
| 5 | **Distribuição equitativa ponderada por PPGs** e cobertura do item 14.5 por tema e missões no painel | `MET-13`, `MET-14` (validação) |
| 6 | **IDH-M**: o campo já existe (`tema_ppg.idhm_municipio`, `idhm_ate_0699`, `catalogo_idhm_municipio`, `derivar_idhm_por_municipio`) — mover o KPI `#kpi-idh` para cálculo no backend | `DIM-01` |
| 7 | **KPIs e painéis**: migrar os 51 cards e 36 gráficos calculados no frontend para agregações de backend por ano × IES × tema; registrar o coletor `dimensoes_calcular.py`; KPI de média de 4 períodos pelo endpoint existente; alternância BRICS excludente; coletores de PPG na tabela relacional; alerta de substituição de PR sem comunicação à CAPES; memória de cálculo do teto | `DIM-01`, `DIM-02`, `DIM-03`, `DIM-06`, `DIM-14`, `DOC-16`, `FIN-12` |
| 8 | **Regra dos ≥ 80%** por tema e por IES nos painéis de relatórios, com bloqueio de envio (Onda 3) e alerta prévio aos marcos `AVALIACAO_INTERMEDIARIA_ANO_2` e `AVALIACAO_FINAL_ANO_5` | `MET-01`, `MET-02` (validação) |
| 9 | **KPIs `FONTE_INDETERMINADA`**: nenhum a corrigir (radiografia 7.9) | `KPI-01` (registrado na Onda 4) |

Itens da Onda 5 (9): `MET-11`, `MET-19`, `DIM-01`, `DIM-02`, `DIM-03`, `DIM-06`, `DIM-14`, `DOC-16`, `FIN-12`.

> ✓ SEÇÃO 9 CONCLUÍDA

---
