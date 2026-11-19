# PROTOCOLO DE AUDITORIA NORMATIVA E DE CONFORMIDADE — SISTEMA qaleph × CAPES-GLOBAL.EDU

## CONTEXTO DE EXECUÇÃO
O sistema qaleph apoia a **fase de execução** do Edital nº 13/2025 — a Rede GAIA (UFG coordenadora + IF Goiano, UFRRJ, UNIFESP, UNISC, URCA) já foi aprovada no Resultado Final (20/03/2026). A proposta foi submetida e aceita; os Termos de Outorga e Adesão estão sendo ou já foram assinados. O foco desta auditoria **não é** verificar se a rede seria aprovada hoje, mas sim se o sistema suporta corretamente a **execução, o monitoramento e a prestação de contas** do programa. Regras de elegibilidade de composição (item 4) devem ser auditadas apenas sob a ótica de **registro histórico e conformidade documental**, não como trava de inscrição.

---

## INSUMOS E REGRAS ABSOLUTAS DE EXECUÇÃO

### Insumos obrigatórios
1. **Insumo Técnico (Radiografia):** Arquivo `.md` contendo a radiografia integral do banco de dados, schemas, validações, automações, rotas, formulários, opções de selects/enums, cards e gráficos do sistema GAIA (gerado pelo Protocolo de Radiografia). Leia-o integralmente antes de iniciar qualquer seção.

2. **Base Normativa Local:** Pasta `C:\Users\perei\Documentos\Qaleph\CAPES Global.edu - Documentos e Extracao\documentos_md`. Leia **todos** os arquivos `.md` nessa pasta antes de iniciar a auditoria. Os documentos disponíveis são:

   **Edital e Alterações:**
   - `14072025_Edital_2636183_SEI_2634820_Edital_N__13_2025.md` — Edital original
   - `18082025_Edital_2659633_SEI_2657568_Edital_13_2025.md` — Alteração 1 (18/08/2025)
   - `22092025_Edital_2685545_SEI_2685287_Edital_N__13_2025___ALTERACAO.md` — Alteração 2 (22/09/2025)
   - `16042026_Edital_2804104_SEI_2803147_Edital_n__13_2025___ALTERACAO.md` — Alteração 3 (16/04/2026)
   - `edital_2867819_sei_2866423_edital_n__13_2025.md` — Alteração mais recente

   **Anexos:**
   - `14072025_Edital_2633445_Anexo_I___Das_Definicoes.md`
   - `14072025_Edital_2633448_Anexo_II___Merito_formatado__2_.md`
   - `14072025_Edital_2633450_Anexo_III___Avaliacao_de_impacto_do_Edital__1_.md`
   - `14072025_Edital_2633452_Anexo_IV_Lista_de_Politicas_Publicas_Voltadas_as_Prioridades_Brasileiras__2_.md`
   - `14072025_Edital_2633460_Anexo_V___Itens_de_Custeio__1_.md`
   - `14072025_Edital_2633468_Anexo_VI___Itens_de_Bolsa_Exterior.md`
   - `14072025_Edital_2633475_Anexo_VII___Itens_de_Bolsa_Brasil.md`
   - `14072025_Edital_2633485_Anexo_VIII_Termo_de_Adesao_IES_Coordenadora.md`
   - `14072025_Edital_2633505_Anexo_IX_Termo_de_Adesao_IES_Associada.md`
   - `14072025_Edital_2633518_Anexo_X___TERMO_DE_OUTORGA_E_ACEITE_DE_PROJETO.md`
   - `14072025_Edital_2633521_Anexo_XI___Termo_de_Outorga_Bolsa_Exterior.md`
   - `14072025_Edital_2633523_Anexo_XII___Termo_de_Outorga_Estrangeiro_no_Brasil.md`

   **Manuais e FAQs:**
   - `30092025_ManualSistemaGlobal_v2..md` — Manual de Orientação para Preenchimento do Formulário v2
   - `manual-auxpe_-orientacoes-capes-global-edu-21052026.md` — Manual AUXPE v1.0 (maio/2026) **— documento central para a fase de execução**
   - `01092025_FAQ2.md` — FAQ (01/09/2025)
   - `30092025_FAQatualizadoIII.md` — FAQ Atualizado III (30/09/2025)

   **Webinários:**
   - `21072025_WebinrioCapesGlobal.edu18072025versao3_linkgravacao.md` — Webinário 1 (18/07/2025)
   - `21082025_ApresentaoWebinrioCAPESGlobal.Edu_21agosto2025.md` — Webinário 2 (21/08/2025)
   - `22092025_3WebinrioCapesGlobal.edu.md` — Webinário 3 (22/09/2025)

   **Resultado e Publicações:**
   - `20032026_Edital_2787906_SEI_2787736_Edital_13_2025___Resultado_Final.md` — Resultado Final (20/03/2026)
   - `27012026_SEI_CAPES.Global._Resul._Prel.md` — Resultado Preliminar

   **Portarias CAPES (regras de bolsas e execução financeira):**
   - `Portaria_CAPES_74_2025_id17766.md`
   - `Portaria_CAPES_79_2025_id17787.md`
   - `Portaria_CAPES_132_2016_id313.md` — Auxílio diário (missões de trabalho)
   - `Portaria_CAPES_206_2018_id83.md`
   - `Portaria_CAPES_23_2017_id258.md`
   - `Portaria_CAPES_248_2011_id3884.md`
   - `Portaria_CAPES_289_2018_id45.md`
   - `Portaria_CAPES_315_2024_id16463.md`
   - `Portaria_CAPES_8_2018_id138.md`
   - `Portaria_CAPES_1_2020_id3062.md`

3. **Hierarquia normativa:** Em caso de conflito entre documentos, prevalecem as alterações mais recentes sobre o Edital original. FAQs e Webinários complementam (nunca contradizem) os documentos formais. O Manual AUXPE de maio/2026 prevalece sobre orientações financeiras de documentos anteriores. Registre explicitamente quando há conflito entre fontes.

### Regras absolutas
4. **PROIBIÇÃO TOTAL DE RESUMOS OU OMISSÕES:** Não utilize expressões como `"etc."`, `"entre outros"`, `"demais itens"`, `"similar ao anterior"` ou `"omitido por brevidade"`. Analise e liste **100%** dos requisitos normativos e **100%** dos formulários/campos/validações presentes no `.md`.
5. **PROIBIÇÃO TOTAL DE INVENÇÃO OU INFERÊNCIA:** Baseie-se **estritamente** no conteúdo explícito da radiografia `.md` e dos arquivos em `documentos_md`. Se uma regra não constar nas fontes ou um campo não existir no `.md`, declare explicitamente `NÃO CONSTA NA BASE NORMATIVA` ou `AUSENTE NO SISTEMA`.
6. **MARCADORES DE CLASSIFICAÇÃO OBRIGATÓRIOS:**
   - `CONFORME` — regra normativa integralmente refletida em banco, schema, validação e formulário;
   - `PARCIAL` — regra refletida de forma incompleta;
   - `AUSENTE NO SISTEMA` — campo, coluna, opção, cálculo ou endpoint exigido pela norma não existe no `.md`;
   - `NÃO CONSTA NA BASE NORMATIVA` — elemento presente no sistema sem lastro explícito em nenhum documento de `documentos_md`;
   - `[VALIDADO NO BACKEND E FRONTEND]` — CheckConstraint/validador Pydantic **e** regra de formulário;
   - `[VALIDADO APENAS NO FRONTEND]` — risco de contorno via chamada direta à API;
   - `[VALIDADO APENAS NO BACKEND]` — risco de 422/500 sem feedback claro ao usuário;
   - `[SEM VALIDAÇÃO]` — risco de violação normativa grave.
7. **ENTREGÁVEL OBRIGATÓRIO:** Gerar o arquivo **`auditoria_conformidade_capes_global_gaia.md`** em Markdown estruturado contendo as **9 seções** abaixo.

---

## ROTEIRO DE AUDITORIA EXAUSTIVA

### SEÇÃO 0 — INVENTÁRIO DA BASE NORMATIVA CARREGADA
Antes de qualquer análise, liste todos os arquivos lidos em `documentos_md`:

| Arquivo | Tipo | Data / Versão | Relevância para fase de execução |
|---|---|---|---|
| ... | ... | ... | Alta / Média / Baixa |

Registre como `DOCUMENTO_AUSENTE_NA_PASTA` qualquer documento citado dentro de outro arquivo que não esteja disponível na pasta. Isso limita a auditoria daquele trecho.

---

### SEÇÃO 1 — CONFORMIDADE DOCUMENTAL E DE REGISTRO (FASE PÓS-APROVAÇÃO)
Esta seção audita se o sistema registra corretamente os marcos e documentos da fase inicial de execução. A rede GAIA foi aprovada; o foco é garantir que os dados de aprovação e os instrumentos jurídicos estejam corretamente registrados.

1. **Registro do Resultado Final:** Verifique se o sistema possui campos para registrar: número da rede no Resultado Final (item 29 do resultado: Rede GAIA), data de publicação do resultado, status de aprovação, e os dados das 6 IES conforme homologados (UFG coordenadora + IF Goiano, UFRRJ, UNIFESP, UNISC, URCA). Classifique se esses dados são registráveis ou apenas hardcoded.

2. **Termos de Adesão e Outorga (Anexos VIII a XII):** Verifique se a tabela `termos` cobre os 5 instrumentos obrigatórios:
   - Termo de Adesão da coordenadora (Anexo VIII) — dupla assinatura: dirigente máximo + Pró-Reitor;
   - Termo de Adesão de cada associada (Anexo IX) — mesma dupla assinatura;
   - Termo de Outorga de cada coordenador de projeto (Anexo X);
   - Termo de Outorga de cada bolsista no exterior (Anexo XI);
   - Termo de Outorga de cada bolsista estrangeiro no Brasil (Anexo XII).
   Para cada instrumento, verifique: registro de dupla assinatura, `data_assinatura`, `data_envio_capes`, `codigo_validacao_capes`, status de vigência e arquivo digitalizado com FK para tabela `arquivos`.

3. **Comitê Gestor e Comitê Administrativo — composição homologada:** Verifique se o sistema registra a composição aprovada (1 Pró-Reitor + 1 responsável de RI por IES, com presidência da UFG), o ato de indicação do Comitê Administrativo pelo Comitê Gestor, e se há campo `data_comunicacao_capes` para substituição de membros (item 11.2).

4. **Elegibilidade dos coordenadores de tema e de projeto — registro histórico:** Os requisitos do Anexo X (9 itens de elegibilidade do coordenador de projeto) e do Manual Seção 7.1.1 (vínculo permanente, não aposentado, PPG vinculado para coordenador de tema) devem estar **registrados** no sistema como declaração — não apenas validados na inscrição. Verifique se há campos para: `regime_vinculo`, `aposentado`, `ppg_vinculado`, `data_titulacao_doutorado`, `declaracao_cadin`, `adimplente_capes` nos models de coordenador.

---

### SEÇÃO 2 — CONFORMIDADE COM AS REGRAS FINANCEIRAS E PRESTAÇÃO DE CONTAS
Esta é a seção de maior criticidade para a fase de execução. Audite 100% das regras financeiras dos documentos em `documentos_md` — com ênfase no **Manual AUXPE (maio/2026)** e nas **Portarias de bolsas** — contra as tabelas, selects, validações e automações do `.md`:

1. **Estrutura de AUXPEs e Repasses (Manual AUXPE Seção 1 e 5; item 13 do Edital e alteração do 13.1.1):**
   - Segregação entre instrumento do Comitê Gestor (TED/SIMEC, Convênio/Transfere.Gov, Descentralização Orçamentária ou AUXPE) vs. AUXPE por coordenador de projeto (FAQ III 21: 1 AUXPE por projeto com recurso de custeio).
   - Verifique se o sistema registra: `numero_auxpe` por projeto, `instrumento_repasse` do Comitê Gestor, cronograma de desembolso por exercício (concentração nos 4 primeiros anos), teto por porte de PPGs (limitado a 200 PPGs), e histórico de repasses com `data_repasse`, `valor_bruto`, `valor_liquido`, `numero_ordem_bancaria`.

2. **Execução Financeira — Custeio e Missões de Trabalho (Anexo V; Manual AUXPE Seção 3; Portaria 132/2016):**
   - Cruze **cada item financiável** do Anexo V e do Manual AUXPE Seção 3 contra as opções de selects/enums do sistema (`orcamento`, `despesas`, `missoes_trabalho`, `pedido-catalogo.js`).
   - Itens de custeio a verificar: passagens aéreas, auxílio diário (Portaria 132/2016: 7 a 20 dias, ½ diária no 1º e último dia — verifique se o sistema calcula automaticamente), seguro-viagem/saúde US$ 90, Serviços de Terceiros PJ (locação de equipamentos não rotineiros, tradução/revisão vinculada a entregas, apoio técnico especializado pontual, comunicação/divulgação vinculada à Rede, interpretação/tradução simultânea), Serviços de Terceiros PF (tradução simultânea/Libras, apoio administrativo pontual para eventos), Materiais de Consumo gráficos/técnicos, Organização de eventos/seminários/congressos.
   - Meio de pagamento: **Cartão BB Pesquisa/CAPES exclusivamente na função crédito**. Verifique se o sistema registra a forma de pagamento e bloqueia ou alerta para uso indevido (débito/saque).

3. **Execução Financeira — Bolsas no Exterior (Anexo VI; Portarias 74/2025, 79/2025, 289/2018, 315/2024):**
   - Cruze cada modalidade com duração mínima/máxima, benefícios, interstício e prazo de retorno (60 dias):
     - Doutorado Sanduíche Exterior: 4–9 meses;
     - Prof. Visitante Sênior: 2–10 meses;
     - Prof. Visitante Júnior: 2–10 meses;
     - Capacitação de Curta Duração: 15 dias–3 meses (vedada capacitação linguística).
   - Para cada modalidade verifique: `valor_mensalidade`, `auxilio_deslocamento`, `auxilio_instalacao`, `seguro_saude`, `adicional_localidade` conforme as portarias. Registre divergências entre valores no sistema e valores nas portarias vigentes.
   - Verifique se o sistema registra: `data_inicio_bolsa`, `data_fim_bolsa`, `data_retorno_previsto`, `data_retorno_efetivo`, `prazo_retorno_60_dias` e alerta de inadimplência.

4. **Execução Financeira — Bolsas no Brasil (Anexo VII; Portarias 206/2018, 23/2017, 248/2011, 8/2018, 1/2020):**
   - Cruze cada modalidade:
     - Prof. Visitante no Brasil: até 12 meses fracionável em até 3 períodos, 1 auxílio deslocamento/instalação;
     - Jovem Talento: 6–12 meses renovável até 36 meses;
     - Pós-Doutorado: 6–12 meses renovável até 36 meses;
     - Doutorado Sanduíche no Brasil: 6–10 meses.
   - Verifique renovações: o sistema registra histórico de períodos anteriores, controla o teto de 36 meses acumulados e emite alerta quando a renovação ultrapassaria o limite?

5. **Auditoria das 19 Vedações e Nepotismo (Item 13.5 do Edital; Manual AUXPE Seção 3.2.4):**
   Verifique item por item se cada vedação possui bloqueio, campo ou validação:
   1. Despesas de capital (equipamentos permanentes, obras, instalações);
   2. Pró-labore a servidor com vínculo ativo em IES pública;
   3. Remuneração de palestras;
   4. Tuition fees / bench fees;
   5. Taxas de inscrição em eventos;
   6. Pessoal administrativo de rotina;
   7. Manutenção institucional / material de expediente;
   8. Cursos de idiomas (item vedado — distinto da contrapartida de compartilhamento linguístico);
   9. Crachás, pastas, certificados, ornamentação, coquetéis, jantares;
   10. Festividades / buffet;
   11. Assinaturas e anuidades de periódicos e associações;
   12. Locação de computadores e impressoras de rotina;
   13. Tradução contínua institucional (rotineira);
   14. Apoio técnico continuado (não pontual);
   15. Divulgação promocional genérica / brindes;
   16. Atividades sociais / turísticas;
   17. Pagamento de bolsas com recurso de custeio;
   18. Taxas bancárias / multas / juros;
   19. Despesas não previstas no plano de trabalho aprovado.
   - Nepotismo: vedação de contratação/indicação de cônjuge ou parente até 3º grau.
   - Para cada vedação sem bloqueio no sistema, classifique `[SEM VALIDAÇÃO]` e registre o risco normativo.

6. **Contrapartidas Institucionais e Adesão de FAPs:** Verifique as 5 contrapartidas obrigatórias (a–e do item 12.1.12) e os itens classificados como contrapartida obrigatória pelo Manual AUXPE (manutenção institucional, assinaturas/anuidades, locação de equipamentos rotineiros). Verifique se há acompanhamento de ACT/Plano de Trabalho das FAPs parceiras.

---

### SEÇÃO 3 — SUFICIÊNCIA E NECESSIDADE DOS DADOS DOS FORMULÁRIOS E CAMPOS
Para **cada formulário e variante** mapeados no `.md`:

1. **Teste de Necessidade (Excesso / Redundância):** Identifique campos sem lastro normativo em nenhum documento de `documentos_md`, ou duplicados entre formulários sem justificativa operacional. Classifique como `NÃO CONSTA NA BASE NORMATIVA`. Dê atenção especial a campos remanescentes da fase de proposta que não têm utilidade na fase de execução.

2. **Teste de Suficiência (Omissão — fase de execução):** Identifique atributos exigidos para a fase de execução que não possuem campo no sistema. Priorize: campos do Manual AUXPE (Seções 3–9), campos dos Termos de Outorga (Anexos X, XI, XII), campos das Portarias de bolsas, e campos de prestação de contas (Seção 6 do Manual AUXPE).

3. **Eixos Obrigatórios de Filtragem e Desagregação:** Verifique se cada entidade possui vínculo explícito e funcional com `IES`, `Tema Estratégico`, `Ano / Período de Referência`, `PPG` (quando aplicável) e `Comprovação / Arquivo`.

4. **Auditoria de JSONB indocumentados:** Para cada coluna marcada como `SCHEMA_JSONB_INDOCUMENTADO` na radiografia (Seção 1), verifique se o conteúdo esperado pode ser inferido a partir do uso nos routers ou nos documentos normativos. Proponha schema estruturado ou justifique a necessidade de migração para tabela relacional.

---

### SEÇÃO 4 — ADEQUAÇÃO DO MONITORAMENTO DAS 7 DIMENSÕES (ANEXO III) E EVOLUÇÃO DO BASELINE (ANEXO II)
Esta seção é central na fase de execução: o sistema deve registrar a **evolução real** dos indicadores em relação ao baseline aprovado. Cruze cada uma das 7 Dimensões do Anexo III com os formulários, cálculos automáticos, cards e gráficos do `.md`. Para cada indicador, classifique a fonte do card/KPI correspondente (`CALCULADO_NO_BACKEND`, `CALCULADO_NO_FRONTEND`, `HARDCODED`, `FONTE_INDETERMINADA`) e avalie se ela é adequada para acompanhamento longitudinal (série histórica por ano/IES/tema):

- **Dimensão 1:** Governança e compromisso institucional — PEI/PDI, Unidade de RI, Centro de Idiomas, infraestrutura, comitês, atas, termos, comunicação, riscos. Verifique se o sistema registra evolução anual, não apenas snapshot de proposta.
- **Dimensão 2:** Cooperação e visibilidade internacional — Acordos por região e BRICS, projetos conjuntos com fomento nacional/internacional, redes internacionais, bancas, eventos no exterior.
- **Dimensão 3:** IoC — Disciplinas em LE com **média dos últimos 4 anos/períodos** (verifique se o sistema calcula a média automaticamente), PLE/PLA, COIL, cotutela, dupla titulação.
- **Dimensão 4:** IaH — Eventos no campus, capacitação linguística/intercultural, acolhimento de visitantes, docentes/pesquisadores/técnicos estrangeiros (exceto mobilidade formal).
- **Dimensão 5:** Mobilidade — Fluxos IN e OUT por categoria (pós-graduandos, docentes, pesquisadores, gestores, técnicos), por continente e BRICS, presencial e virtual, com e sem acordo.
- **Dimensão 6:** Produção intelectual internacionalizada — Artigos, livros/capítulos, produção técnica/tecnológica/artístico-cultural. Verifique: **limite da amostra diagnóstico de até 3 por tema/IES**, teto de 90 + 18 destaques com teto de 50% da coordenadora, crédito CAPES Código 001.
- **Dimensão 7:** Setor não acadêmico — Empresas, governos, sociedade civil, polos de desenvolvimento.

Para cada dimensão: o sistema registra dados por **ano de referência** de forma a permitir a Avaliação Intermediária (fim do 2º ano) e a Avaliação Final (5º ano)?

---

### SEÇÃO 5 — ADEQUAÇÃO DO MONITORAMENTO DE METAS, RELATÓRIOS E MARCOS TEMPORAIS

1. **Regra dos ≥ 80% (Item 27.3 e Seção 8 do Manual):** Avalie se o sistema calcula e alerta o cumprimento mínimo de **80% das metas no 2º ano (Avaliação Intermediária)** e no **5º ano (Avaliação Final)**, por tema e por IES. Verifique se há campo de **justificativa fundamentada de não execução** quando a meta não é atingida.

2. **Ciclo de Relatórios e Marcos — calendário completo (Item 27.3; Manual AUXPE Seção 6):**
   | Marco | Prazo normativo | Campo no sistema | Alerta automático |
   |---|---|---|---|
   | Ata da 1ª Reunião do Comitê Gestor | 60 dias da assinatura do Termo de Outorga | `marcos_governanca` `ATA_INICIAL_60_DIAS` | Job `monitoramento_prazos_capes` |
   | Relatório Anual 1º ano | Fim do 1º ano de vigência | ? | ? |
   | Avaliação Intermediária | Fim do 2º ano de vigência | ? | ? |
   | Relatório Anual 3º ano | Fim do 3º ano de vigência | ? | ? |
   | Avaliação Final | Até 90 dias após o fim da vigência | ? | ? |
   | Prestação de Contas anual | Conforme Manual AUXPE Seção 6 | ? | ? |
   | Prestação de Contas final | Conforme Manual AUXPE Seção 6 | ? | ? |
   Para cada marco: registre se existe campo de `data_limite`, `data_entrega_efetiva`, `status`, `arquivo_comprobatorio` e alerta automático. Verifique se as datas limite são **calculadas automaticamente** a partir da data de assinatura do Termo de Outorga ou são preenchidas manualmente.

3. **Acompanhamento Financeiro e Distribuição Equitativa (Itens 14.5, 26, 28 e Manual Seção 9):** Avalie se os painéis permitem auditar:
   - Distribuição equitativa entre as 6 IES **ponderada pelo número de PPGs vinculados** (item 12.1.11 e Anexo II 3.2.1);
   - Segregação por nível (Comitê Gestor vs Tema vs Projeto), por exercício (2026–2030) e por rubrica;
   - Saldo `Aprovado × Empenhado × Executado × Devolvido` em tempo real;
   - Rastreabilidade de cada despesa ao AUXPE, à IES e ao tema correspondente.

4. **Prazo de retorno de bolsistas e interstício:** O sistema monitora o prazo de 60 dias de retorno ao Brasil para bolsistas no exterior? Há alerta automático de inadimplência? O interstício entre bolsas da mesma modalidade é controlado?

---

### SEÇÃO 6 — AUDITORIA DAS VALIDAÇÕES E TRAVAS DO SISTEMA
Examine 100% das validações mapeadas no `.md` e classifique cada regra normativa crítica. Inclua obrigatoriamente:

1. **Validadores órfãos** (`VALIDADOR_ÓRFÃO` da Seção 0 da radiografia): para cada validador definido mas nunca chamado em nenhuma rota, avalie qual regra normativa ele deveria proteger e classifique como `[SEM VALIDAÇÃO]` efetiva.

2. **Schemas com `extra='allow'` e risco de perda silenciosa** (`RISCO_PERDA_SILENCIOSA`): avalie se a perda silenciosa representa risco de violação do Edital ou de perda de dados de prestação de contas.

3. **Domínios sem proteção no banco** (`[FRONTEND]` e `[SEM_PROTEÇÃO]`): para cada coluna protegida apenas no frontend ou sem proteção, avalie o risco normativo de contorno via API — especialmente para campos financeiros, de vedação e de modalidade de bolsa.

4. **Isolamento multi-tenant:** Cruze os itens `RISCO_TENANT` e `VAZAMENTO_TENANT` da radiografia com as regras do Edital. Na fase de execução, um vazamento de tenant pode expor dados financeiros, dados de bolsistas (LGPD) e documentos sigilosos entre redes distintas. Classifique a severidade como `Crítica`.

---

### SEÇÃO 7 — MATRIZ DE LACUNAS, INCONSISTÊNCIAS E ROTEIRO DE AJUSTE
Para **cada** item faltante, opção incompleta, cálculo inadequado ou validação ausente identificada nas Seções 1 a 6, apresente:

| ID | Severidade | Arquivo Normativo (fonte exata + item/página) | Diagnóstico no Sistema (tabela/coluna/schema/endpoint/JS) | Ajuste no Banco/Migration | Ajuste no Schema/Router/Hook | Ajuste no Formulário/Dashboard |
|---|---|---|---|---|---|---|

Severidade: `Crítica` (bloqueia conformidade legal, expõe multi-tenant ou expõe LGPD), `Alta` (viola regra normativa sem trava, risco de glosa na prestação de contas), `Média` (lacuna parcial ou risco de 422/500), `Baixa` (melhoria de UX ou redundância).

Inclua obrigatoriamente na matriz:
- Todos os itens `RISCO_TENANT` e `VAZAMENTO_TENANT` da radiografia com severidade `Crítica`;
- Todos os campos financeiros sem `CheckConstraint` no banco (`[FRONTEND]` ou `[SEM_PROTEÇÃO]`);
- Todos os marcos sem cálculo automático de data limite;
- Todos os `VALIDADOR_ÓRFÃO` com avaliação de risco normativo;
- Todos os `SCHEMA_JSONB_INDOCUMENTADO` com proposta de estruturação;
- Todos os KPIs com `FONTE_INDETERMINADA` com proposta de fonte;
- Todos os campos com `INTEGRIDADE_REFERENCIAL_AUSENTE` com proposta de FK.

---

### SEÇÃO 8 — RESUMO QUANTITATIVO DA AUDITORIA

| Categoria | Total | Crítica | Alta | Média | Baixa |
|---|---|---|---|---|---|
| Itens `CONFORME` | | — | — | — | — |
| Itens `PARCIAL` | | | | | |
| Itens `AUSENTE NO SISTEMA` | | | | | |
| Itens `NÃO CONSTA NA BASE NORMATIVA` | | | | | |
| Itens `[SEM VALIDAÇÃO]` | | | | | |
| Itens `[VALIDADO APENAS NO FRONTEND]` | | | | | |
| Itens `[VALIDADO APENAS NO BACKEND]` | | | | | |
| Riscos `RISCO_TENANT` / `VAZAMENTO_TENANT` | | | | | |
| `VALIDADOR_ÓRFÃO` | | | | | |
| `SCHEMA_JSONB_INDOCUMENTADO` | | | | | |
| `FONTE_INDETERMINADA` (KPIs) | | | | | |
| `INTEGRIDADE_REFERENCIAL_AUSENTE` | | | | | |
| `DOCUMENTO_AUSENTE_NA_PASTA` | | — | — | — | — |

---

### SEÇÃO 9 — PLANO DE EXECUÇÃO PRIORIZADO
Ordene todos os ajustes em ondas sequenciais, garantindo zero quebra de compatibilidade com dados já cadastrados:

**Onda 1 — Segurança e Multi-tenant (Crítico — bloqueante)**
Todos os itens `RISCO_TENANT` e `VAZAMENTO_TENANT`. Nenhuma onda subsequente deve ser iniciada sem a conclusão desta. Inclui também exposição de dados LGPD (bolsistas).

**Onda 2 — Banco & Migrations**
Novas colunas obrigatórias para fase de execução (campos financeiros, campos de coordenador, campos de marcos), FKs ausentes (`INTEGRIDADE_REFERENCIAL_AUSENTE`), `CheckConstraints` faltantes, estruturação de JSONB indocumentados. Inclua o `down_revision` sugerido para cada migration.

**Onda 3 — Schemas & Validações Backend**
Validadores órfãos a conectar, schemas com `extra='allow'` a corrigir, novos `@field_validator` e `@model_validator` exigidos pela norma, especialmente para campos financeiros e de vedação.

**Onda 4 — Formulários & Opções Frontend**
Campos ausentes em formulários, opções de select/enum incompletas ou incompatíveis com `CheckConstraint`, campos `[VALIDADO APENAS NO FRONTEND]` a migrar para backend. Inclui remoção de campos de proposta sem utilidade na fase de execução.

**Onda 5 — Cálculos, Alertas & Painéis**
Cálculo automático de datas de marcos (a partir da data de assinatura do Termo de Outorga), amarração entre reuniões e marcos, cálculo de ½ diária (Portaria 132/2016), monitoramento de prazo de retorno de bolsistas (60 dias), cálculo de distribuição equitativa ponderada por PPGs, implementação do campo IDH-M, KPIs com `FONTE_INDETERMINADA`, regra dos ≥ 80% de metas.
