# PROTOCOLO DE AUDITORIA NORMATIVA E DE CONFORMIDADE — SISTEMA qaleph × CAPES-GLOBAL.EDU

## INSUMOS E REGRAS ABSOLUTAS DE EXECUÇÃO
1. **Insumo Técnico (Anexo):** Arquivo `.md` contendo a radiografia integral do banco de dados, schemas, validações, automações, rotas, formulários, opções de selects/enums, cards e gráficos do sistema GAIA.
2. **Base Normativa Obrigatória (NotebookLM):** Consultar exaustivamente o caderno `capes-global` (Edital nº 13/2025 e suas alterações, Anexos I a XII, Manual de Orientação para Preenchimento do Formulário, Manual de Orientações AUXPE, FAQs e Webinários oficiais).
3. **PROIBIÇÃO TOTAL DE RESUMOS OU OMISSÕES:** Não utilize expressões como `"etc."`, `"entre outros"`, `"demais itens"`, `"similar ao anterior"` ou `"omitido por brevidade"`. Analise e liste **100%** dos requisitos normativos e **100%** dos formulários/campos/validações presentes no `.md`.
4. **PROIBIÇÃO TOTAL DE INVENÇÃO OU INFERÊNCIA:** Baseie-se **estritamente** no conteúdo explícito do arquivo `.md` anexado e nas fontes do caderno `capes-global` no NotebookLM. Se uma regra não constar nas fontes ou um campo não existir no `.md`, declare explicitamente `NÃO CONSTA NA BASE NORMATIVA` ou `AUSENTE NO SISTEMA`.
5. **ENTREGÁVEL OBRIGATÓRIO:** Gerar o arquivo **`auditoria_conformidade_capes_global_gaia.md`** em Markdown estruturado contendo as **8 seções** abaixo.

---

## ROTEIRO DE AUDITORIA EXAUSTIVA

### SEÇÃO 1 — CONFORMIDADE COM AS REGRAS DO EDITAL Nº 13/2025 E ALTERAÇÕES
Audite item a item as regras estruturais e operacionais do Edital nº 13/2025 (e suas alterações) no caderno `capes-global` contra o banco, schemas, validações e automações do `.md`:
1. **Composição e Elegibilidade da Rede (Item 4 e FAQs):**
   - Número de IES/IP (4 a 6: 1 coordenadora + até 5 associadas), distribuição regional mínima (3 regiões para 4 IES; 4 regiões para 5–6 IES; obrigatoriedade de N, NE ou CO; regra de sede administrativa para multicampi).
   - Regras de notas dos PPGs (Coordenadora com PPG ≥ 5 em cada tema estratégico; limite de associadas com PPG 6 ou 7 em região diferente da coordenadora; elegibilidade de PPGs acadêmicos e profissionais ≥ 3; regra de curso nota A e vedação de cursos desativados/em desativação; regra de PPG em rede).
2. **Instâncias de Governança e Paridade (Itens 10, 12.1.9–12.1.18 e Manual):**
   - Composição do Comitê Gestor (1 Pró-Reitor de Pesquisa/PG ou equivalente + 1 responsável nominal do setor de RI por IES; presidência pela Coordenadora), Comitê Administrativo, Coordenação de Temas Estratégicos e Coordenadores de Projetos.
   - Prazo de início das atividades (até 60 dias da assinatura/envio do Termo de Outorga comprovado pela Ata da 1ª Reunião do Comitê Gestor) e envio de termos de adesão/outorga.
   - Plano de Governança completo (organograma, responsabilidades, distribuição equitativa, contrapartidas obrigatórias a–e, superação de assimetrias e inclusão de grupos socioeconômicos/étnicos/gênero/PcD e municípios IDH-M ≤ 0,699, compartilhamento de práticas/PEI, divulgação bilíngue, monitoramento e gestão de riscos).
3. **Seleção de Bolsistas, Propriedade Intelectual e LGPD (Itens 16, 29, 30 e Termos de Outorga):**
   - Transparência de editais internos, critérios de mérito, inelegibilidade, recurso administrativo e vedação à discriminação por gestação/parto/adoção (Lei nº 15.124/2025).
   - Regras de Propriedade Intelectual (custos de depósito/manutenção, compartilhamento de ganhos Lei 10.973/2004, comunicação à CAPES, registro na Plataforma Lattes e citação obrigatória Código de Financiamento 001 / Finance Code 001).

---

### SEÇÃO 2 — CONFORMIDADE COM AS REGRAS FINANCEIRAS E PRESTAÇÃO DE CONTAS (EDITAL + MANUAL AUXPE + ANEXOS V, VI, VII)
Audite 100% das regras de orçamento, repasse, execução financeira, vedações e prestação de contas do caderno `capes-global` contra as tabelas, selects, validações e automações do `.md`:
1. **Níveis de Alocação e Instrumentos de Repasse (Item 13, Alteração do Item 13.1 e Manual AUXPE):**
   - Segregação entre **Comitê Gestor** (TED via SIMEC, Convênio via Transfere.Gov, Descentralização Orçamentária ou AUXPE conforme alteração do item 13.1.1) vs. **Temas Estratégicos e Projetos de Pesquisa** (AUXPE ao coordenador).
   - Cronograma de desembolso (concentração nos 4 primeiros anos vs. vigência de 5 anos), teto orçamentário por porte agregado de PPGs (limitado a 200 PPGs), redução de até 30% na aprovação e regra de remanejamento prévio.
2. **Auditoria de Opções de Gastos — Custeio e Missões de Trabalho (Item 13.1, 13.2, Anexo V e Manual AUXPE Seção 3):**
   - Cruze **cada item financiável** previsto no Edital/Anexo V/Manual AUXPE (Passagens aéreas, Auxílio diário Portaria 132/2016 de 7 a 20 dias com regra de ½ diária no primeiro e último dia, Seguro-viagem/saúde US$ 90, Serviços de Terceiros PJ: locação de máquinas/equipamentos não rotineiros, tradução/revisão de textos vinculados a entregas, apoio técnico especializado pontual, comunicação/divulgação vinculada à Rede, interpretação/tradução simultânea; Serviços de Terceiros PF: tradução simultânea/Libras, apoio administrativo pontual para eventos; Materiais de Consumo gráficos/técnicos; Organização de eventos/seminários/congressos) contra as opções de selects/enums do sistema (`orcamento`, `despesas`, `missoes_trabalho`, `pedido-catalogo.js`, etc.).
   - Verifique o meio de pagamento exclusivo do AUXPE (**Cartão BB Pesquisa/CAPES na função crédito**, vedação ao débito/saque indevido).
3. **Auditoria de Opções de Gastos — Bolsas no Exterior e no Brasil (Itens 13.3, 13.4, Anexos VI e VII e Termos de Outorga Anexos XI e XII):**
   - Cruze **cada modalidade** (Exterior: Doutorado Sanduíche 4–9 meses, Prof. Visitante Sênior 2–10 meses, Prof. Visitante Júnior 2–10 meses, Capacitação de Curta Duração 15 dias–3 meses sem capacitação linguística; Brasil: Prof. Visitante no Brasil até 12 meses fracionável em até 3 períodos com 1 auxílio deslocamento/instalação, Jovem Talento 6–12 meses renovável até 36 meses, Pós-Doutorado 6–12 meses renovável até 36 meses, Doutorado Sanduíche no Brasil 6–10 meses), duração mínima/máxima, benefícios (mensalidade, auxílio deslocamento, instalação, seguro-saúde, adicional localidade), prazo de retorno (60 dias) e período de interstício.
4. **Auditoria das 19 Vedações (Item 13.5 do Edital e Seção 3.2.4 do Manual AUXPE) e Nepotismo:**
   - Verifique item por item se as 19 vedações (despesas de capital, obras, pró-labore a servidor com vínculo ativo, remuneração de palestras, tuition/bench fees, taxas de inscrição em eventos, pessoal administrativo de rotina, manutenção institucional/expediente, cursos de idiomas, crachás/pastas/certificados/ornamentação/coquetéis/jantares, festividades/buffet, assinaturas/anuidades de periódicos/associações, locação de computadores/impressoras de rotina, tradução contínua institucional, apoio técnico continuado, divulgação promocional genérica/brindes, atividades sociais/turísticas, pagamento de bolsas com recurso de custeio, taxas bancárias/multas/juros) e a vedação de contratação/indicação de cônjuge ou parente até 3º grau possuem bloqueio, campo ou validação no sistema.
5. **Contrapartidas Institucionais e Adesão de FAPs (Itens 12.1.12, 15 e Manual):**
   - Verifique as 5 contrapartidas típicas (a–e) e os itens que o Manual AUXPE classifica como contrapartida obrigatória (manutenção institucional, assinaturas/anuidades, locação de equipamentos rotineiros), além do acompanhamento de ACT/Plano de Trabalho das FAPs.

---

### SEÇÃO 3 — SUFICIÊNCIA E NECESSIDADE DOS DADOS DOS FORMULÁRIOS E CAMPOS
Para **cada formulário e variante** mapeados no `.md`:
1. **Teste de Necessidade (Excesso / Redundância):** Identifique campos que não possuem lastro normativo no Edital/Anexos/Manuais ou que estão duplicados entre formulários sem justificativa operacional.
2. **Teste de Suficiência (Omissão):** Identifique atributos obrigatórios pelo Formulário de Inscrição (Manual de Preenchimento), Anexo II (Critérios de Mérito), Anexo III (Avaliação de Resultados) ou Manual AUXPE que não possuem campo correspondente no formulário ou no banco.
3. **Eixos Obrigatórios de Filtragem e Desagregação:** Verifique se cada entidade possui vínculo explícito e funcional com `IES` (para aferição de redução de assimetrias entre as 6 IES), `Tema Estratégico`, `Ano / Período de Referência`, `PPG` (quando aplicável) e `Comprovação / Arquivo`.

---

### SEÇÃO 4 — ADEQUAÇÃO DO ACOMPANHAMENTO DAS 7 DIMENSÕES (ANEXO III) E BASELINE (ANEXO II)
Cruze **cada uma das 7 Dimensões do Anexo III** e os **itens de diagnóstico 2017–2024 do Anexo II / Manual** com os formulários, cálculos automáticos, cards e gráficos do `.md`:
- **Dimensão 1:** Governança e compromisso institucional (PEI/PDI, Unidade de RI no organograma, Centro de Idiomas, infraestrutura, comitês, atas, termos, comunicação, riscos).
- **Dimensão 2:** Cooperação e visibilidade internacional (Acordos bi/multilaterais por região geográfica e BRICS, projetos conjuntos com membro estrangeiro e fomento nacional/internacional, redes internacionais, bancas com participação internacional, eventos internacionais no exterior).
- **Dimensão 3:** Internacionalização do currículo — IoC (Disciplinas em língua estrangeira e média dos últimos 4 anos/períodos, Português como Língua Estrangeira/Adicional — PLE/PLA, reforma de matrizes curriculares, COIL, cotutela e dupla titulação com contagem de PPGs e alunos beneficiados).
- **Dimensão 4:** Internacionalização em casa — IaH (Eventos internacionais no campus, capacitação linguística/intercultural, acolhimento de visitantes, presença de docentes/pesquisadores/técnicos estrangeiros exceto mobilidade formal).
- **Dimensão 5:** Mobilidade acadêmica internacional (Fluxos IN e OUT, presencial e virtual, com e sem acordo, por categoria: pós-graduandos, docentes, pesquisadores, gestores e corpo técnico, por continente e BRICS).
- **Dimensão 6:** Produção intelectual internacionalizada (Artigos em periódicos/anais, livros/capítulos, produção técnica/tecnológica e artístico-cultural, em veículos internacionais ou coautoria estrangeira; limites da amostra diagnóstico de até 3 por tema/IES e teto de 90 + 18 destaques com teto de 50% da coordenadora; crédito CAPES Código 001).
- **Dimensão 7:** Ações de internacionalização com setor não acadêmico (Empresas, governos, sociedade civil organizada, polos de desenvolvimento; entregas em ensino, pesquisa, extensão, inovação, empreendedorismo, economia criativa, sustentabilidade e transferência de conhecimento/tecnologia).

---

### SEÇÃO 5 — ADEQUAÇÃO DO MONITORAMENTO DE METAS, RELATÓRIOS E RECURSOS FINANCEIROS
1. **Plano de Ação e Regra dos ≥ 80% (Item 27.3 do Edital e Seção 8 do Manual):**
   - Avalie como o sistema acompanha metas quantitativas e qualitativas por tema/IES/ODS/políticas públicas e como calcula e alerta o cumprimento mínimo de **80% no 2º ano (Avaliação Intermediária)** e no **5º ano (Avaliação Final)**, além do registro de justificativa fundamentada de não execução.
2. **Ciclo de Relatórios e Marcos Temporais (Item 27.3 e Manual AUXPE Seção 6):**
   - Verifique a aderência dos tipos de relatórios, prazos (Ata inicial em 60 dias; Relatórios Anuais no 1º e 3º ano; Avaliação Intermediária ao final do 2º ano; Avaliação Final em até 90 dias após o fim da vigência; Prestação de Contas anual e final) e formulários de indicadores de evolução (Item 27.4).
3. **Acompanhamento Financeiro e Distribuição Equitativa (Itens 14.5, 26, 28 e Manual Seção 9):**
   - Avalie se os painéis e endpoints de orçamento permitem auditar a **distribuição equitativa entre as 6 IES**, a segregação por nível (`Comitê Gestor` vs `Tema` vs `Projeto`), por exercício (2026–2029/2030), por rubrica e o saldo `Aprovado × Empenhado × Executado × Devolvido`.

---

### SEÇÃO 6 — AUDITORIA DAS VALIDAÇÕES E TRAVAS DO SISTEMA
Examine 100% das validações mapeadas no `.md` (CheckConstraints no PostgreSQL, validadores Pydantic, regras de frontend e hooks) e classifique cada regra normativa crítica como:
- `[VALIDADO NO BACKEND E FRONTEND]`
- `[VALIDADO APENAS NO FRONTEND]` (risco de contorno via API)
- `[VALIDADO APENAS NO BACKEND]` (risco de erro 422/500 sem feedback claro ao usuário)
- `[SEM VALIDAÇÃO]` (risco de violação normativa grave)

---

### SEÇÃO 7 — MATRIZ DE LACUNAS, INCONSISTÊNCIAS E ROTEIRO DE AJUSTE
Para **cada** item faltante, opção incompleta, cálculo inadequado ou validação ausente identificada nas Seções 1 a 6, apresente uma tabela e especificações técnicas contendo:
1. **ID e Severidade** (`Crítica`, `Alta`, `Média`, `Baixa`);
2. **Base Normativa Exata** (Item do Edital, Anexo, Página do Manual ou FAQ no caderno `capes-global`);
3. **Diagnóstico no Sistema Atual** (tabela, coluna, schema, endpoint ou arquivo JS afetado no `.md`);
4. **Rota Exata para Ajuste:**
   - Alteração necessária no Banco / Migration Alembic (nome da tabela, coluna, tipo, constraint);
   - Alteração necessária no Schema Pydantic / Router / Hook;
   - Alteração necessária no Formulário (`cadastro-campos.js` / catálogo) ou Dashboard (`controllers/`), incluindo as opções exatas de select/enum exigidas pela norma.

---

### SEÇÃO 8 — PLANO DE EXECUÇÃO PRIORIZADO
Ordene todos os ajustes recomendados na Seção 7 em ondas sequenciais de implementação (1. Banco & Migrations → 2. Schemas & Validações Backend → 3. Formulários & Opções Frontend → 4. Cálculos & Painéis de Acompanhamento), garantindo zero quebra de compatibilidade com os dados já cadastrados.