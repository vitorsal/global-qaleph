<!-- GERADO AUTOMATICAMENTE por scripts/gerar_docs_requisitos.py
     Fonte: docs/specs/requisitos.md — não edite este arquivo à mão. -->

# 3.7. Especificação de Formulários (Inputs e Validações de Tela)

## 3.7.1. Dimensão 1 — Governança e Compromisso Institucional

### Formulário 1.1 — Planos Estratégicos de Internacionalização (PEI / PDI)
* **IES da rede:** Seleção (obrigatório)
* **Status de aprovação:** Seleção (obrigatório; obrigatório estar publicado/enviado desde a inscrição para a **IES Coordenadora** conforme Alteração SEI nº 2685287, e acompanhado como documento complementar / meta de vigência nas **IES Associadas** conforme Edital item 7.2, III) — *Opções:* `Publicado e integrado ao PDI`, `Publicado (aguardando integração ao PDI)`, `Em elaboração`, `Não possui`
* **Ato normativo / Resolução de aprovação:** Texto (condicional: obrigatório quando status for publicado)
* **Data de aprovação / publicação:** Data (condicional: obrigatório quando status for publicado)
* **Ano de início da vigência:** Seleção de ano, `2020` a `2030` (condicional: obrigatório quando status for publicado)
* **Ano de término da vigência:** Seleção de ano, `2022` a `2035` (condicional: obrigatório quando status for publicado)
* **Arquivo do PEI / PDI (PDF):** Upload de arquivo `.pdf` (opcional)
* **Link público / Repositório institucional:** URL (opcional)
* **Eixos contemplados no plano:** Seleção múltipla (condicional: obrigatório quando status for publicado) — *Opções:* `Mobilidade acadêmica`, `Redes de pesquisa e cooperação`, `Dupla titulação / Cotutela`, `Internacionalização em casa e idiomas`, `Pesquisadores visitantes`, `Produção científica conjunta`
* **Principais metas e indicadores de internacionalização:** Texto longo (opcional)
* *Campos complementares de PDI e Anuência da Reitoria (schema completo):*
  * **Ano de Referência:** Número inteiro (opcional)
  * **PDI — Ano de Início / Ano de Término:** Número inteiro (opcional)
  * **Link do PDI Institucional:** URL (opcional)
  * **Anuência Institucional — Nome e Cargo do Responsável:** Texto (opcional)
  * **Data da Anuência:** Data (opcional)
  * **Termo de Anuência Assinado (PDF):** Upload de arquivo `.pdf` (opcional)

### Formulário 1.2 — Infraestrutura Institucional da IES
* **IES da rede:** Seleção (obrigatório)
* **Ano de referência:** Seleção/número, `2025` a `2031` (obrigatório — cobrindo os 5 anos da vigência até 2031)
* **Unidade de RI no organograma da IES:** Seleção (obrigatório) — *Opções:* `Sim`, `Em inclusão`, `Não`
* **Centro de capacitação linguística:** Seleção (obrigatório) — *Opções:* `Próprio`, `Parceria externa`, `Não`
* **Flag de ausência:** Caixa de seleção (opcional) — *"A instituição não possui recursos e infraestrutura disponíveis para internacionalização"*
* **Recursos e infraestrutura disponíveis:** Seleção múltipla (opcional; desabilitado se a flag acima estiver marcada) — *Opções:* `Escritório de Internacionalização`, `Laboratório de línguas`, `Centro de apoio a estrangeiros`, `COIL`, `Plataformas e ferramentas para intercâmbio`, `Repositórios e acesso a bases internacionais`, `Programas de mobilidade internacional`, `Programas de apoio a delegações internacionais`, `Atividades de imersão cultural`, `Materiais de boas-vindas e instrucionais para estrangeiros`
* **Documentos comprobatórios (PDF):** Upload de `.pdf` (opcionais) — Organograma/ato de criação da unidade; Ato/termo do centro linguístico; Regulamento/comprovação dos recursos
* **Descrição dos recursos e infraestrutura:** Texto longo (opcional)
* **Quantitativo de PPGs por nota (3, 4, 5, 6 e 7):** Número inteiro (opcional)
* **Observações:** Texto longo (opcional)

### Formulário 1.3 — Compartilhamento de Infraestrutura entre IES (Edital 7.1, II)
* **IES Cedente / IES Beneficiária:** Seleção (obrigatórios)
* **Tema Estratégico:** Seleção (opcional)
* **Tipo de Infraestrutura:** Seleção (obrigatório) — *Opções:* `Laboratório de pesquisa`, `Escritório de RI`, `Centro de idiomas`, `Plataforma COIL`, `Repositório de dados`, `Acolhimento a estrangeiros`
* **Qtd. Beneficiários / Ano de Referência:** Número inteiro / Número de ano (opcionais)
* **Descrição do Uso Compartilhado:** Texto longo (opcional)
* **Documento / Evidência (PDF):** Upload de arquivo `.pdf` (opcional)

### Formulário 1.4 — Plano de Governança da Rede
* **Organograma Deliberativo e Atribuições:** Texto longo (obrigatório)
* **Política de Distribuição Equitativa de Recursos:** Texto longo (obrigatório)
* **Contrapartidas Institucionais da Rede:** Texto longo (obrigatório)
* **Diretrizes de Inclusão e Redução de Assimetrias:** Texto longo (obrigatório)
* **Plano de Comunicação e Difusão Científica:** Texto longo (obrigatório)
* **Gestão de Riscos, Controle e Mitigação:** Texto longo (obrigatório)
* **Ano de Vigência:** Número inteiro (obrigatório)
* **Plano de Governança Assinado (PDF):** Upload de arquivo `.pdf` (obrigatório)
* *Campos adicionais de detalhamento institucional (opcionais):*
  * Justificativa da Composição da Rede; Responsabilidades do Comitê Gestor; Responsabilidades do Comitê Administrativo; Responsabilidades dos Coordenadores de Temas; Controle e Monitoramento de Metas; Compartilhamento de Conhecimento com a Sociedade; Compartilhamento de Práticas de Gestão entre IES (todos em texto longo).

### Formulário 1.5 — Registro de Riscos Institucionais
* **Descrição do risco:** Texto (obrigatório)
* **Categoria:** Seleção (obrigatório) — *Opções:* `Operacional e Sistêmico`, `Contextual e Ambiental`, `Orçamentário e Financeiro`, `Logístico e Migratório`, `Acadêmico e Institucional`
* **Probabilidade:** Seleção (obrigatório) — *Opções:* `Baixa`, `Média`, `Alta`
* **Impacto:** Seleção (obrigatório) — *Opções:* `Baixo`, `Médio`, `Alto`
* **IES / Tema / Ano:** Seleção/número (opcionais)
* **Situação:** Seleção (obrigatório) — *Opções:* `Identificado`, `Em monitoramento`, `Mitigado`, `Ocorrido`
* **Instância responsável:** Seleção (obrigatório) — *Opções:* `Comitê gestor`, `Comitê administrativo`, `Coordenação de tema`, `Outra`
* **Ação de mitigação:** Texto longo (obrigatório)
* **Prazo da mitigação:** Data (opcional)
* **Evidência:** Upload de arquivo (opcional)

### Formulário 1.6 — Ação de Comunicação e Divulgação
* **Título:** Texto (obrigatório)
* **Tipo:** Seleção (obrigatório) — *Opções:* `Site institucional`, `Rede social`, `Imprensa`, `Evento`, `Outro`
* **Canal:** Texto (obrigatório)
* **Instituição / Tema:** Seleção (opcionais)
* **Data de publicação:** Data (obrigatório)
* **Idioma:** Seleção (obrigatório) — *Opções:* `Português`, `Inglês`, `Espanhol`, `Outro`
* **Cita a CAPES:** Booleano (obrigatório — conformidade com a cláusula de divulgação institucional do **Anexo VIII, Cláusula 2.3, X**, exigindo o texto padrão *"O(a) presente [tipo da ação, trabalho ou resultado divulgado] foi realizado com financiamento da Coordenação de Aperfeiçoamento de Pessoal de Nível Superior – Brasil (CAPES), no âmbito do Programa CAPES-Global.Edu, processo nº [número do processo]"*, distinto do Código de Financiamento 001 usado em produções científicas)
* **Número do processo / Texto da citação CAPES:** Texto (condicional: exibido quando `Cita a CAPES = Sim`, opcional para conferência)
* **Link da publicação / PDF da publicação:** URL / Upload (opcionais)
* **Status do Link:** Seleção (**condicional: exibido apenas quando `Link da publicação` estiver preenchido**; padrão `Ativo`) — *Opções:* `Ativo`, `Fora do Ar`, `Não verificado`
  * *Marcação manual:* editável pelos perfis de **comunicação/gestão** (`Comitê Administrativo`, `Comitê Gestor`, `Administrador do Sistema` e o autor do registro), permitindo sinalizar indisponibilidade constatada ou reativar o link antes da próxima verificação automática.
  * *Atualização automática:* sobrescrito pela rotina periódica de verificação de disponibilidade de URLs descrita na **Seção 5.3**, que alimenta os alertas dos **Cards 1 e 4** de **3.8.1**.
  * *Campos derivados (somente leitura):* `Última verificação` (data/hora), `Código HTTP da última verificação`, `Falhas consecutivas` e `Origem do status` (`Verificação automática` ou `Marcação manual` — a marcação manual prevalece por **7 dias**, após o que volta a ser regida pela verificação automática).
* **Autor ou setor / Resumo:** Texto / Texto longo (opcionais)
* **Destacar no portal da rede:** Caixa de seleção (opcional)

### Formulário 1.7 — Marcos de Governança & Entregas CAPES
* **Tipo de Marco:** Seleção (obrigatório) — *Opções:* `Ata inicial (60 dias)`, `Relatório anual (Ano 1)`, `Avaliação intermediária (Ano 2)`, `Relatório anual (Ano 3)`, `Avaliação final (Ano 5)`, `Indicadores de evolução`, `Prestação de contas anual`, `Prestação de contas final`, `Relatório parcial de projeto`, `Relatório final de projeto (30 dias)`, `Desistência / encerramento (30 dias)`
* **Data-limite CAPES / Data de Entrega Efetiva:** Data (prazo obrigatório, calculado automaticamente a partir do Termo de Outorga para os marcos da Rede; entrega efetiva opcional)
* **Protocolo SEI / Registro de Envio à CAPES:** Texto (`Protocolo SEI`, condicional/obrigatório ao registrar envio à CAPES)
* **Situação da Entrega:** Seleção (obrigatório) — *Opções:* `Pendente`, `Entregue`, `Atrasado`, `Rejeitado`
* **Percentual de Cumprimento de Metas (%):** Número decimal, `0` a `100` (opcional; obrigatório na Avaliação Intermediária e na Avaliação Final frente ao mínimo de 80%)
* **Justificativa de Não Execução (< 80% Metas) / Parecer da CAPES:** Texto longo (condicional/opcional)
* **Vínculos (IES / Tema Estratégico / Projeto / Reunião):** Seleção (opcionais)
* **Liberação de Recursos Suspensa?:** Booleano (opcional)
* **Arquivo Comprobatório (PDF) / Observações:** Upload de `.pdf` / Texto longo (opcionais)

### Formulário 1.8 — Reuniões, Atas e Checkpoints
* **Tipo de Reunião / Checkpoint:** Seleção (opcional) — *Opções:* `Ordinária`, `Extraordinária`, `Checkpoint Semestral`, `Checkpoint Trimestral de Tema`, `Comitê de Internacionalização`
* **Período de Referência / Ano de Referência:** Texto / Número (opcionais)
* **Instância:** Seleção (opcional) — *Opções:* `Comitê Gestor`, `Comitê Administrativo`, `Coordenação de Tema`, `Assembleia da Rede`, `Outro`
* **Data da Reunião:** Data (obrigatório no fluxo de estrutura; opcional no schema completo)
* **Tema Estratégico / IES:** Seleção (opcionais)
* **Primeira reunião:** Booleano (opcional — marco de início da etapa de *Implementação* conforme Edital)
* **Data de envio à CAPES:** Data (opcional)
* **Pauta / Deliberações e Encaminhamentos:** Texto longo (opcionais)
* **Participantes:** Lista de participantes (opcional)
* **Link da Gravação / Reunião:** URL (opcional)
* **Ata da Reunião (PDF):** Upload de arquivo `.pdf` (opcional)
* **Comprovantes Complementares (lista de presença, slides, painel):** Upload de arquivo (opcional)

### Formulário 1.9 — Documentos Comprobatórios (Checklist de Entregas)
* **Tipo:** Seleção/texto (obrigatório — ex.: `Comprovante de chegada`, `Apólice de seguro-saúde`, `Comprovante de matrícula`, `Comprovante de retorno`, `Certidão de movimentos migratórios`, `Ata`, `Termo assinado`, `Outro`)
* **Escopo:** Seleção (obrigatório — ex.: `Rede`, `IES`, `Tema Estratégico`, `Projeto`, `Bolsa / Missão`)
* **Etapa:** Seleção (obrigatório — ex.: `Implementação`, `Execução`, `Chegada`, `Retorno`, `Prestação de contas`)
* **Obrigatório para:** Seleção/texto indicando o público ou modalidade exigente (obrigatório)
* **Prazo / Data de Envio / Protocolo SEI:** Data (prazo), Data (envio) e Texto (`Protocolo SEI`) — (opcionais conforme etapa)
* **Status:** Seleção (obrigatório) — *Opções:* `Pendente`, `Enviado`, `Validado`, `Rejeitado`, `Vencido`
* **Arquivo (PDF):** Upload de arquivo `.pdf` (condicional/obrigatório ao marcar como enviado)

### Formulário 1.10 — Diagnóstico das Dimensões, Notas (Base/Atual) e SWOT da Rede
* **Diagnóstico por IES e Dimensão (Notas `Base` e `Atual`):**
  * **IES da Rede / Dimensão (`D1` a `D7`):** Seleção (obrigatórios para perfis autorizados)
  * **Nota Base (`0` a `100`) / Nota Atual (`0` a `100`):** Números inteiros (obrigatórios para compor o comparativo `Base vs. Atual`, média da Rede e gráfico radar do painel)
  * **Média Histórica da Dimensão 3 (IoC):** Lista de `Períodos letivos apurados` (4 períodos letivos de referência) e `Média dos 4 períodos` de disciplinas em língua estrangeira (calculada para a linha de base de D3)
* **Análise SWOT da Rede:**
  * **Forças:** Texto longo (opcional)
  * **Fraquezas:** Texto longo (opcional)
  * **Oportunidades:** Texto longo (opcional)
  * **Ameaças:** Texto longo (opcional)


## 3.7.2. Dimensão 2 — Cooperação e Visibilidade Internacional

### Formulário 2.1 — Acordos e Convênios Internacionais *(registro unificado, incluindo Cotutela e Dupla Titulação)*
*(Elimina o formulário isolado de cotutela: quando o vínculo ou finalidade for `Cotutela / dupla titulação`, os campos específicos de titulação e discentes beneficiados são habilitados diretamente neste formulário, evitando duplicidade no `Card 4` do Painel 3.8.2.)*
* **Instituição da rede:** Seleção (obrigatório)
* **Parceiro:** Texto (obrigatório)
* **País do parceiro:** Seleção de países (obrigatório; deriva automaticamente região geográfica e indicação BRICS)
* **Parceiro não acadêmico (empresa, governo, ONG):** Caixa de seleção (opcional)
* **Tipo de vínculo (instrumento):** Seleção (obrigatório) — *Opções:* `Acordo / convênio formal`, `Memorando de entendimento`, `Cotutela / dupla titulação`, `Projeto com financiamento`, `Colaboração sem acordo formal`, `Em prospecção`
* **Finalidade:** Seleção (obrigatório) — *Opções:* `Pesquisa conjunta`, `Mobilidade`, `Redes e consórcios`, `Cotutela / dupla titulação`, `Outro`
* **Abrangência:** Seleção (opcional, padrão `Institucional`) — *Opções:* `Institucional`, `Um PPG`, `Rede ou tema`
* **Programa (PPG):** Seleção (condicional: obrigatório quando a abrangência for `Um PPG` ou quando for `Cotutela / dupla titulação`)
* **Modalidade (Titulação):** Seleção (condicional: obrigatório quando for `Cotutela / dupla titulação`) — *Opções:* `Cotutela`, `Dupla titulação`
* **Discentes beneficiados:** Número inteiro (condicional: obrigatório quando for `Cotutela / dupla titulação`)
* **Situação:** Seleção (obrigatório) — *Opções:* `Ativo`, `Em negociação`, `Encerrado`
* **Início (Data de início ou Ano de início):** Data ou número de ano (obrigatório informar a data exata ou apenas o ano)
* **Fim:** Data (opcional; em branco indica sem prazo)
* **Objeto / Tema:** Texto longo / Seleção (opcionais)
* **Instrumento assinado (PDF):** Upload de arquivo `.pdf` (opcional)

### Formulário 2.2 — Bancas com Participação Internacional
* **Programa (PPG):** Seleção (obrigatório)
* **Nível:** Seleção (obrigatório) — *Opções:* `Mestrado`, `Doutorado`
* **Título do trabalho / Discente:** Texto (obrigatórios)
* **Membro estrangeiro:** Texto (obrigatório)
* **Participação:** Seleção (obrigatório) — *Opções:* `Examinador externo`, `Coorientador`, `Presidente convidado`
* **Instituição do membro / País:** Texto / Seleção de países (obrigatórios)
* **Data da defesa:** Data (obrigatório)
* **Formato:** Seleção (obrigatório) — *Opções:* `Presencial`, `Remota`, `Híbrida`
* **Tema / Ata da defesa (PDF):** Seleção / Upload de arquivo `.pdf` (opcionais)

### Formulário 2.3 — Projetos de Cooperação Internacional
* **Instituição da rede:** Seleção (obrigatório)
* **Programa (PPG):** Seleção (opcional; institucional se não informado)
* **Nome do projeto / Instituição estrangeira parceira:** Texto (obrigatórios)
* **País:** Seleção de países (obrigatório)
* **Origem do fomento:** Seleção (obrigatório) — *Opções:* `Nacional`, `Internacional`, `Nacional e internacional`
* **Valor captado / Moeda:** Valor monetário / Seleção (opcionais; padrão `BRL` — *Opções:* `BRL`, `USD`, `EUR`, `GBP`, `CAD`, `AUD`, `CNY`, `JPY`)
* **Situação:** Seleção (obrigatório) — *Opções:* `Em negociação`, `Ativo`, `Concluído`, `Suspenso`
* **Data de início:** Data (obrigatório)
* **Data de assinatura / Data de término:** Data (opcionais)
* **Descrição do projeto / Tema / Termo do projeto (PDF):** Texto longo / Seleção / Upload de arquivo `.pdf` (opcionais)

### Formulário 2.4 — Redes e Consórcios Internacionais
* **Nome da rede ou consórcio / Sigla:** Texto (nome obrigatório; sigla opcional)
* **Instituição da rede / Programa (PPG):** Seleção (IES obrigatório; PPG opcional)
* **Papel da instituição:** Seleção (obrigatório) — *Opções:* `Coordenadora`, `Membro pleno`, `Membro associado`, `Observadora`
* **País-sede:** Seleção de países (obrigatório)
* **Países participantes:** Número inteiro (opcional)
* **Situação:** Seleção (obrigatório) — *Opções:* `Ativa`, `Inativa`
* **Ano de ingresso:** Número de ano, `1950` a `2035` (obrigatório)
* **Tema / Comprovante de adesão (PDF):** Seleção / Upload de arquivo `.pdf` (opcionais)

### Formulário 2.5 — Eventos no Exterior e Visibilidade Internacional
* **Tipo de registro:** Seleção (obrigatório) — *Opções:* `Evento no exterior`, `Prêmio internacional`, `Cátedra internacional`, `Comitê editorial`, `Outro marco`
* **Título do evento ou marco:** Texto (obrigatório)
* **Entidade organizadora ou concedente:** Texto (opcional)
* **Instituição da rede / Programa (PPG):** Seleção (IES obrigatório; PPG opcional)
* **Categoria do participante / Papel na participação:** Seleção (opcionais) — *Categorias:* `Docente`, `Pós-graduando`, `Pesquisador`, `Gestor`, `Técnico`; *Papéis:* `Palestrante`, `Conferencista`, `Organizador`, `Moderador`, `Debatedor`, `Expositor`, `Autor`, `Outro`
* **País / Cidade:** Seleção de países (obrigatório) / Texto (opcional)
* **Data:** Data (obrigatório)
* **Público estimado / Descrição / Tema / Comprovante ou programação (PDF):** Número inteiro / Texto longo / Seleção / Upload de arquivo `.pdf` (opcionais)


## 3.7.3. Dimensão 3 — Internacionalização do Currículo (IoC)

### Formulário 3.1 — Página do Programa de Pós-Graduação (PPG) em Língua Estrangeira
* **Instituição da rede:** Seleção (obrigatório)
* **Programa (PPG):** Seleção (obrigatório)
* **Nota CAPES:** Seleção (obrigatório) — *Opções:* `3`, `4`, `5`, `6`, `7`
* **Situação da página:** Seleção (obrigatório) — *Opções:* `Publicada e ativa`, `Em atualização`, `Em tradução`, `Inativa`
* **Idiomas disponíveis:** Seleção múltipla (obrigatório) — *Opções:* `Inglês`, `Espanhol`, `Francês`, `Outro(s)`
* **Link da página traduzida:** URL (obrigatório)
* **Data da verificação:** Data até a data atual (obrigatório)
* **Conteúdos disponíveis e observações:** Texto longo, até 500 caracteres (opcional)
* **Tema:** Seleção (opcional)

### Formulário 3.2 — Disciplina em Língua Estrangeira
* **Nome da disciplina:** Texto (obrigatório)
* **Instituição da rede:** Seleção (obrigatório)
* **Programa (PPG):** Seleção (obrigatório)
* **Idioma:** Seleção (obrigatório) — *Opções:* `Inglês`, `Espanhol`, `Francês`, `Alemão`, `Italiano`, `Português (PLE)`, `Libras`, `Outro idioma`
* **Qual idioma:** Texto, até 64 caracteres (condicional: obrigatório quando o idioma selecionado for `Outro idioma`)
* **Ano letivo:** Número inteiro, `2000` a `2100` (obrigatório)
* **Semestre:** Seleção (obrigatório) — *Opções:* `1º semestre`, `2º semestre`
* **Discentes matriculados:** Número inteiro (obrigatório)
* **Tema:** Seleção (opcional)
* **Ementa ou plano de ensino (PDF):** Upload de arquivo `.pdf` (opcional)

### Formulário 3.3 — Curso ou Iniciativa Formativa (Cursos e Iniciativas de Multilinguismo)
* **Nome do curso ou iniciativa:** Texto (obrigatório)
* **Tipo:** Seleção (obrigatório) — *Opções:* `Português como Língua Estrangeira / Adicional (PLE/PLA)`, `Curso de Língua Estrangeira`, `Reforma de Matriz Curricular / Ementas Bilíngues`, `Módulo Internacional / COIL`, `Capacitação em Interculturalidade`, `Capacitação em Gestão de RI`
* **Instituição da rede:** Seleção (obrigatório)
* **Programa (PPG):** Seleção (opcional; aplica-se a toda a IES se não informado)
* **Data de início:** Data (obrigatório; deriva automaticamente o ano de referência)
* **Participantes (Docentes / Discentes / Técnicos):** Números inteiros (opcionais)
* **Tema:** Seleção (opcional)
* **Certificado ou programa (PDF):** Upload de arquivo `.pdf` (opcional)


## 3.7.4. Dimensão 4 — Internacionalização em Casa (IaH)

### Formulário 4.1 — Eventos no Campus e Atividades Virtuais
* **Título do evento ou atividade:** Texto (obrigatório)
* **Tipo de evento:** Seleção (obrigatório) — *Opções:* `Seminário`, `Congresso`, `Conferência`, `Reunião da rede`, `Aula magna`, `Colóquio`
* **Instituição da rede:** Seleção (obrigatório)
* **Data de realização:** Data (obrigatório; deriva automaticamente o ano de referência)
* **Seminário anual de intercâmbio da Rede (Edital, item 7.3):** Caixa de seleção (opcional)
* **Público total estimado / Público internacional:** Números inteiros (opcionais; validação automática: público internacional não pode exceder o público total)
* **Descrição das atividades no campus:** Texto longo, mínimo 5 caracteres (obrigatório)
* **Tema:** Seleção (opcional)
* **Programação ou lista de presença (PDF):** Upload de arquivo `.pdf` (opcional)

### Formulário 4.2 — Estrangeiros Presentes nas IES
* **Nome completo:** Texto (obrigatório)
* **País de origem:** Seleção de países (obrigatório; deriva automaticamente região geográfica e indicador **BRICS**)
* **Identificador na IES:** Texto, ex.: matrícula, SIAPE ou passaporte (opcional)
* **Categoria:** Seleção (obrigatório) — *Opções:* `Docente`, `Pesquisador`, `Pós-graduando`, `Técnico`
* **Instituição da rede:** Seleção (obrigatório)
* **Programa (PPG):** Seleção (opcional; aplica-se a toda a IES se não informado)
* **Tipo de vínculo:** Seleção (obrigatório) — *Opções:* `Contratado no quadro`, `Pós-doutorado`, `Matriculado regular`, `Cooperação sem bolsa`, `Visitante convidado`, `Outro` *(o vínculo `Mobilidade formal (Dimensão 5)` é bloqueado para cadastro manual em D4, sendo exibido apenas em modo somente leitura a partir dos registros da Dimensão 5 para evitar divergência com o `Card 2` do Painel 3.8.4)*
* **Data de início / Data de término:** Data (início obrigatório; término opcional)
* **Observação / Tema:** Texto longo / Seleção (opcionais)
* **Comprovante ou termo (PDF):** Upload de arquivo `.pdf` (opcional)

### Formulário 4.3 — Programas e Ações de Acolhimento (IaH)
* **Título da ação ou programa:** Texto (obrigatório)
* **Eixo de acolhimento:** Seleção (obrigatório) — *Opções:* `Moradia (ALJ)`, `Auxílio (AUX)`, `Psicossocial (PSI)`, `Português (PLE)`, `Migração (VAM)`
* **Instituição da rede:** Seleção (obrigatório)
* **Data de início / Data de término:** Data (início obrigatório; término opcional)
* **Periodicidade:** Seleção (opcional) — *Opções:* `Contínua`, `Semestral`, `Anual`, `Pontual / Eventual`, `Outro`
* **Estrangeiros atendidos:** Número inteiro (opcional)
* **Unidade responsável:** Texto (opcional)
* **Países de origem:** Lista de países/textos (opcional)
* **Descrição / Tema:** Texto longo / Seleção (opcionais)
* **Regulamento ou comprovante (PDF):** Upload de arquivo `.pdf` (opcional)


## 3.7.5. Dimensão 5 — Mobilidade Acadêmica Internacional

### Formulário 5.1 — Diagnóstico da Linha de Base de Mobilidade (2017–2024)
* **Instituição (IES):** Seleção (obrigatório)
* **Sentido do Fluxo:** Seleção (obrigatório) — *Opções:* `IN — Entrada (estrangeiro no Brasil)`, `OUT — Saída (brasileiro ao exterior)`
* **País:** Texto/seleção com lista de países (obrigatório; continente e indicação **BRICS** preenchidos automaticamente)
* **Formato:** Seleção (obrigatório) — *Opções:* `Presencial`, `Virtual`, `Híbrido`
* **Modalidade / Quantidade de Bolsas:** Texto / Número inteiro agregado (obrigatórios)
* **Categoria do Beneficiário:** Seleção (opcional) — *Opções:* `Pós-graduando`, `Docente`, `Pesquisador`, `Gestor`, `Técnico`
* **Agência de Fomento:** Seleção (opcional) — *Opções:* `CAPES`, `FAP`, `Outras agências`, `Recursos próprios`
* **Vinculada a Acordo Formal? / Ano de Referência (2017–2024) / Tema Estratégico:** Booleano / Número / Seleção (opcionais)
* *Campos adicionais no catálogo completo:* Continente, Mantenedora da IES, País BRICS? e Documento Comprobatório (`.pdf`).

### Formulário 5.2 — Chamada Interna de Mobilidade (Seleções Internas)
* **Número do edital / Título da chamada:** Texto (obrigatórios)
* **IES emissora:** Seleção (obrigatório)
* **Sentido do fluxo:** Seleção (obrigatório) — *Opções:* `Saída (OUT)`, `Entrada (IN)`, `Ambos`
* **Modalidades contempladas (CAPES-Global):** Seleção múltipla (obrigatório) — *Opções:* `Doutorado Sanduíche`, `Professor Visitante Júnior`, `Professor Visitante Sênior`, `Capacitação de Curta Duração`, `Professor Visitante no Brasil`, `Jovem Talento com Experiência no Exterior`, `Pós-Doutorado com Experiência no Exterior`, `Doutorado Sanduíche no Brasil`
* **Cotas / vagas:** Número inteiro (obrigatório)
* **Critérios de mérito / Critérios de inelegibilidade:** Texto longo (obrigatórios)
* **Conformidade Legal (Lei nº 15.124/2025):** Caixa de seleção (obrigatório) — *"Declaração de conformidade com a vedação à discriminação parental"*
* **Cronograma e Publicação:** Publicação (data), Resultado (data), Link do edital (URL), Edital publicado (`.pdf`), Meios de divulgação (lista de textos) — (opcionais)
* **Recursos Administrativos:** Prazo para recurso em dias (inteiro), Data limite (data), Recursos interpostos (inteiro), Resposta aos recursos (data), Decisão dos recursos (`.pdf`) — (opcionais)
* **Tema:** Seleção (opcional)

### Formulário 5.3 — Afastamento / Concessão Externa *(outras fontes, ex.: FAP ou recursos próprios)*
*(Ciclo único de bolsas: bolsas financiadas pelo Programa CAPES-Global não devem ser recadastradas aqui — a indicação aprovada no **Formulário 9.4** evolui automaticamente para a ficha de execução no **Formulário 5.4**. Este formulário simplificado é restrito a mobilidades e afastamentos custeados por outras fontes.)*
* **Nome do Beneficiário:** Texto (obrigatório)
* **Categoria do Beneficiário:** Seleção (obrigatório) — *Opções:* `Pós-Graduando (Mestrado/Doutorado)`, `Docente`, `Pesquisador`, `Gestor`, `Técnico Administrativo`
* **IES de Vínculo / PPG de Vínculo:** Seleção (IES obrigatório; PPG opcional)
* **Sentido do Fluxo:** Seleção (obrigatório) — *Opções:* `Saída (OUT)`, `Entrada (IN)`
* **Formato da Mobilidade:** Seleção (obrigatório) — *Opções:* `Presencial`, `Híbrido`, `Virtual`
* **Modalidade da Concessão:** Seleção filtrada pelo fluxo (obrigatório):
  * *Saída (OUT):* `Doutorado Sanduíche no Exterior` (4 a 9 meses), `Professor Visitante Sênior` (2 a 10 meses), `Professor Visitante Júnior` (2 a 10 meses), `Capacitação de Curta Duração` (15 a 90 dias)
  * *Entrada (IN):* `Professor Visitante no Brasil` (0,5 a 12 meses), `Jovem Talento no Brasil` (6 a 12 meses), `Pós-Doutorado no Brasil` (6 a 12 meses), `Doutorado Sanduíche no Brasil` (6 a 10 meses)
* **País de Destino / País de Origem:** Seleção de países (condicional: Destino obrigatório quando `OUT`; Origem obrigatório quando `IN`)
* **Vinculada a Acordo Formal?:** Seleção `Sim` / `Não` (opcional)
* **Duração (meses) / Duração (dias):** Número decimal passo 0,5 (condicional para modalidades em meses) / Número inteiro 15 a 90 (condicional para *Capacitação de Curta Duração*)
* **Data de Início / Data de Fim:** Data (Início obrigatório, deriva ano `2026–2031`; Fim opcional)
* **Situação:** Seleção (obrigatório) — *Opções:* `Planejada`, `Concedida`, `Implementada`, `Em andamento`, `Suspensa (licença parental)`, `Concluída`, `Em interstício`, `Finalizada`, `Cancelada`, `Desistência`, `Rascunho`
* **Fonte de Recurso:** Seleção (obrigatório) — *Opções:* `CAPES (outros programas/editais)`, `FAP`, `Contrapartida da IES`, `Financiamento Internacional`, `Outra fonte` — *(a opção CAPES cobre apenas concessões de outros programas/editais da Agência; bolsas do Programa CAPES-Global.edu não são cadastradas neste formulário, pois seguem o ciclo único **Formulário 9.4 → 5.4**)*
* **Tema Estratégico / Comprovante ou Portaria (PDF):** Seleção / Upload de `.pdf` (opcionais)

### Formulário 5.4 — Bolsa de Mobilidade *(Ficha Completa de Concessão e Execução — evolução automática do Form 9.4)*
*(Estende os campos do registro originado no **Formulário 9.4** — ou do Formulário 5.3 quando de outras fontes — com controles financeiros, normativos e de interstício)*
* **Vínculos e Rastreabilidade:** Projeto, ID/CPF do Beneficiário (protegido por *hash*), Edital Interno Vinculado, Acordo de Cooperação Vinculado, Origem do Registro (`Manual / Externo` ou `Sistema de Pedidos`) — (opcionais)
* **Geografia:** Continente (`África`, `América do Norte`, `América Latina e Caribe`, `Ásia`, `Europa`, `Oceania` — obrigatório) e indicador `País BRICS?` (opcional)
* **Fracionamento e Vigência Acumulada:** Qtd. Períodos de Fracionamento (1 a 3), Períodos do PVB Fracionado (lista), Quantidade de Dependentes, Duração Acumulada em meses (teto de 36 meses para renovações) — (opcionais)
* **Detalhamento Financeiro:** Valor da Mensalidade, Auxílio Deslocamento, Auxílio Instalação, Seguro-Saúde, flag `Cidade de Alto Custo?`, Adicional de Localidade, Moeda da Concessão, Taxa de Conversão (BRL) e Valor Total da Concessão (R$) — (opcionais)
* **Controle de Retorno, Interstício e Embarque:**
  * *Retorno e Interstício:* Data Prevista de Retorno (`Término + 60 dias`), Situação do Retorno ao país de origem/Brasil (`No prazo`, `Vencido`, `Regularizado`) e Data de Retorno; os campos `Início do Interstício` e `Fim do Interstício` aplicam-se **exclusivamente às bolsas `OUT` (Exterior — Anexo XI)**, não sendo exigido interstício no Brasil para bolsistas estrangeiros **`IN` (Anexo XII)** (opcionais).
  * *Embarque Antecipado sem Autorização:* `Data de Embarque / Chegada` com alerta automático de perda do auxílio deslocamento e do auxílio instalação quando ocorrer sem autorização formal da CAPES com mais de **30 dias** de antecedência ao início no exterior (`OUT` — Anexo XI, Cláusula 4ª, IV) ou mais de **60 dias** antes do início no Brasil (`IN` — Anexo XII, *Second Clause*, IV) (opcional).
  * *Atualização Cadastral Pós-Retorno (`OUT`):* Controle do prazo de **10 dias** após o retorno ao Brasil para o ex-bolsista comunicar à CAPES eventuais alterações de endereço, telefone e e-mail/domicílio eletrônico (Anexo XI, Cláusula 6ª, XXV) (opcional).
* **Licença Parental / Maternidade e Paternidade (Lei nº 14.925/2024 e portarias da CAPES, como a Portaria nº 248/2011):** Data da Suspensão (condicional), Data Prevista de Retomada e Motivo da Suspensão — (opcionais)
* **Declarações Normativas:** Declaração de Ausência de Parentesco (Decreto 7.203/2010 — booleano obrigatório) e Declaração de Não Acumulação de Bolsa (booleano obrigatório)

### Formulário 5.5 — Missão de Trabalho Internacional *(execução derivada da aprovação do Form 9.3 ou registro de outras fontes)*
*(A aprovação de um pedido de missão no **Formulário 9.3** cria/atualiza automaticamente o registro de execução correspondente neste formulário, evitando digitação duplicada.)*
* **Identificação:** Título da Missão (texto obrigatório), Nome do Participante (texto obrigatório), Categoria (`Docente`, `Pesquisador`, `Técnico`, `Gestor` — opcional), Tipo de Missão (`Prospecção de parceria`, `Pesquisa de campo`, `Reunião de rede`, `Evento científico` — opcional)
* **Nível de Alocação:** Seleção (obrigatório) — *Opções:* `Comitê Gestor`, `Tema Estratégico`, `Projeto de Cooperação`, espelhando a Linha Orçamentária do **Formulário 9.1** (habilita os campos condicionais `Tema estratégico` e `Projeto`; o campo `IES` permanece disponível em qualquer nível, obrigatório quando a missão deriva de pedido de custeio do **Formulário 9.3**)
* **Âmbito da Missão:** Seleção (obrigatório) — *Opções:* `Internacional` (padrão; única admitida para a fonte `CAPES`) e `Nacional` (admitido nas fontes `FAP`, `Contrapartida da IES` ou `Outra`; vedada apenas a fonte `CAPES`, conforme Edital nº 13/2025, itens 13.1.1 e 13.1.2 e FAQ CAPES-Global.edu, item 25)
* **Fluxo e Localização:** Sentido (`OUT — Saída` ou `IN — Entrada` — **condicional: obrigatório apenas quando `Âmbito = Internacional`**), País de Destino/Origem (condicional ao sentido, aplicável somente ao âmbito internacional), `UF` e `Município` (**condicionais: obrigatórios quando `Âmbito = Nacional`**), Continente (opcional), Formato (`Presencial`, `Virtual`, `Híbrido` — opcional), Grupo do País Portaria 132/2016 (`A`, `B`, `C`, `D` — opcional, aplicável somente ao âmbito internacional)
* **Duração e Datas:** Duração em dias (inteiro obrigatório; a trava de **`7` a `20` dias** do Edital item 13.2 aplica-se **exclusivamente quando `Âmbito = Internacional`** — missões nacionais apoiadas por FAP seguem a duração prevista no instrumento de cooperação pactuado com a Rede), Ano de Referência (obrigatório), Data de Início e Data de Fim (opcionais)
* **Detalhamento Financeiro e Diárias:** Fonte de Recurso (`CAPES`, `FAP`, `Contrapartida da IES`, `Internacional`, `Outra` — obrigatório, com trava sistêmica que veda a fonte `CAPES` quando `Âmbito = Nacional`), Moeda da Diária (`USD`, `EUR`, `GBP`, `CHF`, `CAD`, `AUD`, `JPY`, `BRL`), Taxa de Conversão (BCB/BB), Valor Unitário da Diária, Quantidade de Diárias (com regra de 0,5 no 1º e último dia), Diárias Equivalentes AUXPE, flag `Recebe Diária de Outra Fonte?`, Auxílio Deslocamento, Seguro Viagem, trava `Seguro Viagem Cortesia? (vedado)`, Valor Passagens (R\$), Valor Diárias (R\$), Valor Seguro Viagem (R\$) e Valor Total (R\$)
* **Governança e Conformidade:** Membro do Comitê Gestor, Vinculada a Acordo Formal?, Acordo Vinculado, Declaração de Ausência de Parentesco (Decreto 7.203/2010 — booleano obrigatório), Objetivos e Atividades da Missão, Origem do Registro
* **Documentos Comprobatórios (PDF):** Relatório / Comprovantes da Missão (`.pdf` opcional) e Portaria / Ato de Afastamento com Ônus CAPES (`.pdf` condicional)

## 3.7.6. Dimensão 6 — Produção Intelectual Internacionalizada

### Formulário 6.1 — Produção Intelectual em Colaboração Internacional
* **Vinculação:** IES de vínculo (seleção obrigatório), Programa de Pós-Graduação — PPG (seleção opcional), Tema estratégico da rede (seleção obrigatório), Fase do projeto (`Execução da vigência`, `Diagnóstico (2017–2024)` — obrigatório)
* **Tipologia e Classificação:**
  * **Tipo oficial (Manual 6.2.5):** Seleção (obrigatório) — *Opções:* `Bibliográfica`, `Técnica / tecnológica`, `Artístico-cultural`, `Trabalho de conclusão`
  * **Subtipo:** Seleção filtrada pelo tipo oficial (opcional):
    * *Bibliográfica:* `Artigo em periódico indexado`, `Capítulo de livro`, `Livro publicado`, `Trabalho completo em anais de evento`, `Outro`
    * *Técnica / tecnológica:* `Patente / Registro de PI`, `Software / Produto de computador`, `Produto tecnológico`, `Relatório técnico`, `Outro`
    * *Artístico-cultural:* `Curadoria`, `Exposição`, `Obra artística`, `Apresentação artística`, `Outro`
    * *Trabalho de conclusão:* `Dissertação`, `Tese`, `Outro`
  * **Categoria analítica:** Seleção (obrigatório) — *Opções:* `Científica`, `Tecnológica`, `Impacto na sociedade`, `Divulgação`
* **Identificação e Metadados:**
  * **DOI ou link de acesso:** Texto com botão de busca automática de metadados via API (opcional)
  * **Título da produção / Veículo, periódico ou órgão de registro:** Texto (obrigatórios)
  * **Ano de publicação:** Número inteiro, `2017` a `2031` (obrigatório)
  * **ISSN / ISBN / nº de registro:** Texto (opcional)
* **Critérios de Internacionalização (Validação Conjunta):**
  * **Publicado em veículo internacional?:** Booleano (obrigatório)
  * **País do veículo:** Texto com lista de países (condicional: exibido quando `Publicado em veículo internacional = Sim`)
  * **Países dos coautores estrangeiros:** Lista de países excluindo Brasil (opcional; compõe a regra de internacionalização junto com veículo internacional ou coautores)
  * **Coautores internacionais:** Texto longo com nomes, afiliações e países (condicional: obrigatório quando não publicado em veículo internacional)
* **Conformidade CAPES e Impacto:**
  * **Possui crédito obrigatório CAPES (Código 001)?:** Booleano (obrigatório — conforme **Portaria CAPES nº 206/2018** e **Anexos X, XI e XII**: *"O presente trabalho foi realizado com apoio da Coordenação de Aperfeiçoamento de Pessoal de Nível Superior - Brasil (CAPES) - Código de Financiamento 001"*, distinto da citação institucional de divulgação da Rede em D1)
  * **Texto do crédito CAPES (Código 001):** Texto longo (condicional: exibido quando `Crédito CAPES = Sim`)
  * **Destaque de impacto na sociedade:** Booleano com trava de **máximo 3 destaques por IES** (opcional; caráter **adicional** — não consome a cota da amostra de `60/75/90` produções e exige vínculo com parceria com o setor não acadêmico, conforme Anexo II, item 2.4.2)
  * **Campos complementares (opcionais na tela simplificada / obrigatórios no catálogo completo):** `Registrado no Lattes ou INPI?` (booleano), `Agências fomentadoras` (texto), `Descrição / resumo da produção` (texto longo), `Resultados obtidos ou esperados` (texto longo), `Impactos obtidos ou esperados` (texto longo)
  * **Comprovante em PDF:** Upload de arquivo `.pdf` (opcional)

### Formulário 6.2 — Ativo de Propriedade Intelectual (PI)
* **Identificação e Registro:** Tipo (`Patente de invenção`, `Modelo de utilidade`, `Desenho industrial`, `Programa de computador`, `Cultivar`, `Topografia`, `Marca`), Título, Número de depósito, Data de depósito, Órgão, País, Projeto vinculado, Status (`Depositado`, `Concedido`, `Licenciado`, `Comercializado`) — (opcionais)
* **Conformidade e Comunicação CAPES (Cláusula de PI):** Vantagens auferidas (texto longo), Data de comunicação à CAPES (data), Data de comunicação do licenciamento (data), `Registrado no Lattes?` (booleano), `Possui Crédito / Apoio CAPES?` (booleano) — (opcionais)
* **Gestão Econômica e Vínculo:** IES, Tema Estratégico, Ano de Referência, Custo de Depósito (R\$), Custo de Manutenção (R\$), Fonte de Custeio, Participação dos Criadores (%), Norma Interna de Referência, Ganho Econômico (R\$) — (opcionais)
* **Comprovante de Depósito / Registro (PDF):** Upload de arquivo `.pdf` (opcional)


## 3.7.7. Dimensão 7 — Ações de Internacionalização com Setor Não Acadêmico

### Formulário 7.1 — Parceria / Acordo Intersetorial
* **Vinculação:** IES da rede (seleção obrigatório), Tema estratégico (seleção obrigatório)
* **Entidade Parceira:**
  * **Nome da entidade parceira:** Texto (obrigatório)
  * **Classificação da entidade:** Seleção (obrigatório) — *Opções:* `Empresas e setor produtivo`, `Governo e órgãos públicos`, `Sociedade civil organizada`, `Polos de inovação e parques científicos`, `Polos de desenvolvimento`, `Terceiro setor e fundações`, `Instituições culturais`
  * **País da entidade:** Seleção de países (opcional; entidades sediadas fora do Brasil são marcadas automaticamente como internacionais)
  * **Parceria internacional?:** Booleano (opcional; sinaliza organismos internacionais atuando no Brasil, como UNESCO/ACNUR)
* **Escopo e Formalização:**
  * **Eixos de atuação (Dimensão 7):** Seleção múltipla (obrigatório) — *Opções:* `Ensino`, `Pesquisa`, `Extensão`, `Inovação`, `Liderança`, `Empreendedorismo`, `Economia criativa`, `Sustentabilidade econômica`, `Consciência social e ambiental`
  * **Situação da parceria:** Seleção (opcional) — *Opções:* `Ativa`, `Em prospecção`, `Encerrada`
  * **Instrumento de formalização:** Texto, ex.: ACT, Convênio, Protocolo de Intenções (opcional)
  * **Data de início / Data de término:** Data (opcionais)
  * **Justificativa / objeto:** Texto longo (obrigatório)
  * **Instrumento ou carta de apoio (PDF):** Upload de arquivo `.pdf` (opcional)

### Formulário 7.2 — Produção ou Tecnologia de Impacto na Sociedade *(sem produção prévia em D6)*
*(Produções cadastradas em D6 no **Formulário 6.1** marcadas com `Destaque de impacto na sociedade` ou vinculadas a parceiro não acadêmico espelham automaticamente no Painel 3.8.7, evitando cadastro duplo; utilize este formulário apenas para tecnologias sociais, políticas públicas ou entregas sem registro bibliográfico/PI em D6.)*
* **Vinculação:** IES participante (seleção obrigatório), Tema estratégico (seleção obrigatório), Parceria cadastrada (seleção vinculada às parcerias da Dimensão 7 — opcional), Entidade parceira em texto livre (opcional)
* **Identificação da Produção:**
  * **Tipo de produção:** Seleção (obrigatório) — *Opções:* `Patente / propriedade intelectual`, `Tecnologia social / técnica`, `Artigo aplicado`, `Software / solução digital`, `Relatório técnico`, `Política pública / norma técnica`, `Outro`
  * **Título da produção:** Texto (obrigatório)
  * **Ano:** Número inteiro, `2017` a `2031` (opcional)
  * **Autores / inventores:** Texto (opcional)
* **Evidência e Resultados:**
  * **Impacto gerado na sociedade / economia:** Texto longo (obrigatório)
  * **Comprovante / evidência (PDF):** Upload de arquivo `.pdf` (opcional)


## 3.7.8. Governança Executiva — Temas Estratégicos, Projetos e Planos de Ação

### Formulário 8.1 — Ação do Plano de Ação
* **Identificação e Responsabilidade:**
  * **Tema Estratégico:** Seleção (obrigatório)
  * **Título da Ação:** Texto (obrigatório)
  * **IES Responsável:** Seleção (opcional)
  * **Tipo de Ação:** Seleção (opcional) — *Opções:* `Pesquisa`, `Projeto de pesquisa`, `Ensino`, `Extensão`, `Missão técnica`, `Workshop`, `Processo seletivo`, `Publicação`, `Edital interno`, `Outro`
  * **Instituição Estrangeira Parceira:** Texto (opcional)
  * **Redução de Assimetrias Regionais:** Booleano (opcional)
  * **Responsável pela Ação:** Texto com busca de membros da rede (opcional)
  * **E-mail do Responsável (Avisos):** E-mail com *autocomplete* de membros da rede (opcional; ativa notificações automáticas de prazos)
* **Cronograma, Execução e Orçamento:**
  * **Início / Término Previsto / Prazo (data-limite para cálculo de atraso):** Data (opcionais)
  * **Situação:** Seleção (opcional) — *Opções:* `Planejado`, `Em planejamento`, `Em andamento`, `Em execução`, `Concluído`, `Cancelado`
  * **Progresso (%):** Número de `0` a `100` (opcional)
  * **Orçamento Previsto (Agregado):** Valor monetário calculado automaticamente a partir das dotações em Orçamento (opcional)
  * **Justificativa de Não Execução:** Texto longo (condicional: obrigatório quando cancelada ou em andamento com progresso abaixo de 100%)
  * **Descrição da Ação:** Texto longo (opcional)
* **Alinhamento e Detalhamento Estratégico (Opcionais / Expansíveis):**
  * **Escopo Institucional e Temático:** `IES Participantes na Ação` (seleção múltipla), `ODS Vinculados` (seleção múltipla com os 17 ODS), `Políticas Nacionais (Anexo IV)` (seleção múltipla)
  * **Campos Textuais Expansíveis:** `Justificativa Estratégica`, `Objetivos e Metas Estratégicas`, `Ações Afirmativas, Redução de Assimetrias e Inclusão`, `Estratégias de Comunicação Externa`, `Mecanismos de Transferência de Conhecimento` (texto longo)
* **Indicadores, Marcos e Evidências:**
  * **Marco de Avaliação:** Seleção (opcional) — *Opções:* `Ano 1`, `Ano 2 — Avaliação Intermediária`, `Ano 3`, `Ano 5 — Avaliação Final`
  * **Metas e Valores Atingidos (2º e 5º Ano — principais; 1º e 3º Ano — grupo expansível):** Números (opcionais)
  * **Indicadores & Metas (detalhamento):** Lista estruturada de indicadores quantitativos e qualitativos (opcional)
  * **Evidência / Documento Comprobatório (PDF):** Upload de arquivo `.pdf` (opcional)

### Formulário 8.2 — Tema Estratégico
* **Cadastro Principal:**
  * **Nome do tema:** Texto (obrigatório na criação/edição)
  * **Coordenador do tema:** Texto (opcional)
  * **IES participantes / ODS vinculados / Políticas nacionais (Anexo IV):** Seleção múltipla (opcionais)
  * **Objetivo do tema / Justificativa:** Texto longo (opcionais)
* **Conformidade e Governança do Tema (Catálogo Completo):**
  * **Identificação e Vínculo:** `Número do tema` (número), `CPF do Coordenador` (texto — obrigatório no cadastro completo), `Regime de Vínculo do Coordenador` (`Efetivo permanente`), `PPG de Vínculo do Coordenador` (texto), `Indicação pelo Comitê Gestor (ID da Reunião)` (texto), `Data de Titulação do Doutorado` (data), `Número do AUXPE do Tema` (texto), `Ano de Referência` (número), `Grandes áreas` (lista) — (opcionais)
  * **Declarações Normativas (Anexo X):** `Declaração de Ausência de Restrição no CADIN` (booleano), `Declaração de Adimplência CAPES` (booleano) — (opcionais)
  * **Documento Comprobatório (PDF):** Upload de arquivo `.pdf` (opcional)

### Formulário 8.3 — Projeto da Rede
* **Dados Gerais e Coordenação:**
  * **Tema Estratégico / Título do Projeto:** Seleção / Texto (obrigatórios)
  * **IES Executora Principal / Coordenador do Projeto / Descrição e Objetivos / PPG Vinculado:** Seleção / Texto / Texto longo (opcionais)
  * **Status:** Seleção (opcional) — *Opções:* `Ativo`, `Concluído`, `Suspenso`
  * **CPF do Coordenador (Anexo X):** Texto (obrigatório)
  * **Qualificação e Vínculo:** `ID do Coordenador em Beneficiários` (texto), `Data de Titulação do Doutorado` (data), `Regime de Vínculo (Anexo X)` (`Efetivo permanente - quadro próprio`) — (opcionais)
* **Declarações Obrigatórias do Anexo X (Caixas de Seleção):**
  * `Declaração de Nacionalidade / Situação Regular no Brasil` (obrigatório)
  * `Declaração de Quitação Militar` (obrigatório)
  * `Declaração de Quitação Eleitoral` (obrigatório)
  * `Declaração de Ausência de Impedimento de Saída do País` (obrigatório)
  * `Declaração de Ausência de Restrição no CADIN` (obrigatório)
  * `Declaração de Adimplência junto à CAPES` (obrigatório)
  * `Declaração de Saúde Física e Mental` (obrigatório)
* **Vigência e Instrumento:**
  * **Início da Vigência / Fim da Vigência:** Data (opcionais)
  * **Número do AUXPE:** Texto (opcional)
  * **Termo / Projeto de Cooperação (PDF):** Upload de arquivo `.pdf` (opcional)



## 3.7.9. Fluxos Operacionais e Financeiros (Bolsas, Custeio, Orçamento e Execução)

### Formulário 9.1 — Linha Orçamentária
* **Nível de Alocação (Exclusivo — Edital item 13.6 e FAQ CAPES-Global.edu item 18):** Seleção (obrigatório) — *Opções:* `Comitê Gestor`, `Tema Estratégico`, `Projeto de Cooperação`. O nível define a obrigatoriedade de `Tema estratégico` e `Projeto`, mas **não** torna o vínculo com IES exclusivo: o campo `IES` passa a ser disponível em todos os níveis, conforme a matriz abaixo.
* **Vínculo Institucional (`IES`) por Nível:**
  * *`Comitê Gestor`* — `Tema estratégico` e `Projeto` **não aplicáveis**; `IES` **opcional com preenchimento recomendado**: o padrão espelha a aba `9.1 — Recursos Alocados no Comitê Gestor` do formulário oficial da CAPES, em que cada IES (Coordenadora e Associadas) cadastra seus próprios valores anuais de missões, ações institucionais e bolsas, porque o repasse de custeio institucional ocorre por TED / Convênio / descentralização diretamente a cada IES participante (**Edital item 13.1.1**; FAQ itens 18 e 20). A linha **sem `IES`** fica reservada ao caso específico de **reserva central da governança da Rede**, ainda não rateada entre as instituições.
  * *`Tema Estratégico`* — `Tema estratégico` **obrigatório**; `IES` **opcional / complementar** (IES beneficiária da linha). No formulário oficial da CAPES o orçamento do Tema é consolidado pela IES Coordenadora (aba 9.2), sem detalhamento por instituição; o campo complementar existe na plataforma para viabilizar o cruzamento com os pedidos de custeio do **Formulário 9.3** (que exigem `Instituição` + `Tema estratégico`) e o acompanhamento da **distribuição equitativa** (**Edital item 14.5**).
  * *`Projeto de Cooperação`* — `Tema estratégico` e `Projeto vinculado` **obrigatórios**; `IES` **opcional / complementar** (instituição executora / do coordenador do projeto, a quem o AUXPE será concedido — FAQ item 21), podendo ficar vazia enquanto o coordenador não estiver definido.
  * *Natureza do vínculo:* a `IES` informada nos níveis `Tema Estratégico` e `Projeto de Cooperação` é **atributo de rastreio e conciliação, não teto financeiro**. O Edital não institui teto por IES dentro de um Tema: a fórmula de teto (**Edital itens 14.1 a 14.5**) é **global da Rede por exercício**, calculada sobre o porte agregado e o número de instituições. A plataforma, portanto, **não bloqueia** lançamentos por extrapolação de "teto da IES", limitando-se a alertas de distribuição equitativa (ver **4.1 C.3**).
* **Classificação Orçamentária:**
  * **Exercício Financeiro (Ano):** Número (obrigatório)
  * **Rubrica (Edital 13/2025):** Seleção (obrigatório) — *Opções:* `Missões de trabalho`, `Manutenção de projetos`, `Ações institucionais`, `Bolsas`
  * **Instrumento de Repasse:** Seleção (opcional) — *Opções:* `Descentralização orçamentária`, `Transferência voluntária`, `AUXPE`, `TED (SIMEC)`, `Convênio (Transfere.gov)`, `Outro`
  * **Fonte de Recurso / Nome da Fonte:** Seleção (`CAPES`, `FAP`, `Contrapartida da IES`, `Internacional`, `Outra`) / Texto (opcionais)
  * **Natureza da Despesa / Tipo de Recurso AUXPE-TED:** Seleção (`Custeio`, `Missões`, `Bolsas`) / Seleção (`Custeio AUXPE`, `Bolsas`, `TED / Convênio`) — (opcionais)
* **Saldos e Execução (R$):** `Solicitado`, `Aprovado`, `Empenhado / Reservado`, `Executado`, `Devolvido à CAPES` — Valores monetários (opcionais)
* **Governança e Remanejamento:**
  * `Coordenador Responsável` (texto), `Vedação Verificada (Edital 13/2025)` (booleano) — (opcionais)
  * `Permitir Remanejamento Interno (Manutenção de Projeto)?` (booleano — condicional/restrito: habilitado **apenas** para a rubrica `Manutenção de projetos` no **mesmo exercício financeiro**, com trava sistêmica que bloqueia remanejamento entre anos/exercícios distintos e nas demais rubricas)
  * `Nº da Autorização Prévia da CAPES` (texto — condicional: obrigatório quando remanejamento interno = `Sim`), `Data da Autorização Prévia` (data), `Ofício de Autorização Prévia (PDF)` e `Documento Comprobatório (PDF)` — (opcionais)

### Formulário 9.2 — Cota de Bolsa
* **Parametrização da Cota:** `Ano` (número), `Modalidade` (texto/seleção), `Destino` (`Exterior`, `Brasil`), `Duração` (número — **unidade dinâmica conforme a `Modalidade` selecionada**, ver abaixo), `Quantidade` (inteiro), `Valor unitário (R$)`, `Valor total (R$)`, `Valor original aprovado (R$)` — (opcionais)
* **Unidade de Medida Dinâmica do Campo `Duração` (parametrizada por modalidade — item 4.1 B.1):**
  * *`Capacitação de Curta Duração`:* o campo é rotulado **`Duração (dias)`**, aceita apenas **inteiros de `15` a `90`** e exibe o sufixo `dias` na interface e nas exportações.
  * *Demais modalidades* (`Doutorado Sanduíche`, `Professor Visitante Sênior`, `Professor Visitante Júnior`, `Professor Visitante no Brasil`, `Jovem Talento com Experiência no Exterior`, `Pós-Doutorado com Experiência no Exterior`, `Doutorado Sanduíche no Brasil`): o campo é rotulado **`Duração (meses)`**, aceita **decimal com passo `0,5`** e aplica a faixa mínima/máxima da respectiva modalidade conforme o item 4.1 B.1.
  * *Troca de modalidade:* alterar a `Modalidade` reavalia o rótulo, a unidade e os limites do campo, mantendo o valor apenas quando ele for válido na nova unidade (caso contrário o campo é limpo, com aviso ao usuário).
  * *Persistência canônica:* independentemente da unidade exibida, o valor é armazenado também em **dias corridos** e em **fração de mensalidade**, segundo a regra de conversão única do item 4.1 B.1, de modo que o abatimento da cota pelas indicações do **Formulário 9.4** seja exato.
* **Alocação:** `Instância de alocação` (`Comitê Gestor`, `Tema`, `Projeto`), `IES` (disponível em qualquer instância, nos termos do **Formulário 9.1**), `Tema de alocação`, `Projeto de alocação` — (opcionais)

### Formulário 9.3 — Pedido de Custeio / Auxílio (Solicitação de Recursos)
* **Enquadramento:** `Instituição` (seleção obrigatório), `Exercício` (seleção de ano obrigatório), `Tema estratégico` (seleção obrigatório), `Plano de ação` (seleção vinculada ao tema obrigatório), `Projeto vinculado` (seleção **condicional** — **exibida e obrigatória apenas quando o `Tema estratégico` selecionado possuir orçamento descentralizado em Projetos de Cooperação**, isto é, houver Linha Orçamentária de nível `Projeto de Cooperação` para o `Exercício` e a rubrica do pedido no **Formulário 9.1**; nesse caso o pedido debita o saldo do Projeto e a lista é filtrada pelos projetos do tema — e, para o perfil `Coordenador de Projeto / Ação`, pré-selecionada e travada no seu próprio projeto. **Quando o tema não possuir orçamento descentralizado em projetos, o campo é omitido** e o pedido consome diretamente o saldo da linha do `Tema Estratégico` vinculada ao `Plano de ação`), `PPG vinculado` (seleção **opcional** — atribui o pedido a um Programa de Pós-Graduação para efeito do filtro e do agrupamento `Por PPG` em **3.8.9**; sem PPG o lançamento é consolidado como `Sem PPG atribuído`), `Fonte de recurso` (`CAPES`, `FAP`, `Contrapartida da IES`, `Outra` — obrigatório). *A exigência simultânea de `Instituição` e `Tema estratégico` é conciliada com o **Formulário 9.1** pela IES complementar das linhas de Tema/Projeto: o pedido debita a Linha Orçamentária do par `Exercício + Tema (+ Projeto) + Rubrica`, e a `Instituição` do pedido é confrontada com a `IES` da linha quando esta estiver informada — divergência gera **aviso de conciliação**, não bloqueio, já que não há teto por IES dentro do Tema (**Edital itens 14.1 a 14.5**).*
* **Rubrica e Categoria:** `Rubrica de custeio` (`Missões de trabalho`, `Manutenção de projetos` — obrigatório no MVP), `Categoria de custeio` (seleção filtrada pela rubrica — obrigatório)
  * *Rubrica `Ações institucionais` (Pós-MVP):* por ser rubrica própria dos recursos geridos pelo Comitê Gestor, permanece **fora do MVP** em coerência com o item 3.6.4. Quando habilitada em fase posterior, será ofertada com a instância `Comitê Gestor` e **sem** a obrigatoriedade de `Tema estratégico` e `Plano de ação`, que se tornam condicionais/não aplicáveis nesse caso.
* **Memória de Cálculo do Edital (Campos Condicionais):**
  * *Missões / Deslocamento:* `Âmbito / Destino` (`Internacional — País de destino` ou `Nacional — Estado e Município`, sendo missões nacionais **vedadas apenas à fonte `CAPES`** e admitidas nas fontes `FAP`, `Contrapartida da IES` ou `Outra`, com trava sistêmica bloqueando exclusivamente a verba `CAPES` para deslocamento nacional conforme Edital nº 13/2025, itens 13.1.1, 13.1.2, 6.7, 6.8, 12.1.12, 15.1 e FAQ CAPES-Global.edu, item 25), Data de ida, Data de volta, Pessoas nesta missão, Passagem por pessoa (R$), Câmbio do dia (PTAX/BCB) *(a aprovação do pedido de missão gera/atualiza automaticamente o registro em **Formulário 5.5**; pedidos de bolsa são tratados exclusivamente no **Formulário 9.4**)*
* **Detalhamento e Valor:** `Descrição específica do item / serviço` (texto longo obrigatório), `Valor total solicitado (R$)` (valor monetário obrigatório)
* **Beneficiário / Prestador Pessoa Física (Condicional; obrigatório em missões):**
  * Flag `Envolve beneficiário ou prestador pessoa física nominal?` (caixa de seleção)
  * `Nome completo do viajante / beneficiário`, `CPF ou passaporte`, `E-mail institucional / Google do beneficiário`, `Vínculo com a instituição`
* **Anexos e Observações:** Uploads dinâmicos exigidos por rubrica/categoria (`.pdf` ou imagem, até 10 MB) e `Observações` (texto longo opcional)

### Formulário 9.4 — Indicação de Bolsa (Fluxo de Pedidos)
* **Vínculo e Seleção:**
  * `IES proponente` (obrigatório), `Instância de alocação da cota` (`Comitê Gestor`, `Tema Estratégico`, `Projeto de Cooperação` — obrigatório, espelhando o **Formulário 9.2** e o Edital item 13.6), `Tema estratégico` (**condicional: obrigatório quando a instância é `Tema Estratégico` ou `Projeto de Cooperação`; não aplicável às cotas alocadas diretamente no Comitê Gestor**), `Projeto vinculado` (condicional à instância `Projeto de Cooperação`), `PPG vinculado` (**condicional: obrigatório quando a cota é indicada por PPG**; opcional nas cotas geridas diretamente pelo Comitê Gestor ou pelo Tema, alimentando o agrupamento `Por PPG` de **3.8.9**)
  * `Janela` (`1ª janela`, `2ª janela` — obrigatório; parametrizada no **Formulário 10.10**, controla o período válido de submissão, o agrupamento de lotes de implementação e a prioridade de chamada do `Cadastro reserva` antes de liberar saldo para a janela seguinte), `Situação na seleção` (`Aprovado`, `Cadastro reserva` — obrigatório)
* **Modalidade e Vigência:**
  * `Localidade da bolsa` (`Bolsa no Exterior (OUT)`, `Bolsa no Brasil (IN)` — obrigatório)
  * `Modalidade da bolsa` (seleção filtrada pelo fluxo — obrigatório), `Vigência` (obrigatório — **mesma parametrização de unidade do `Duração` do Formulário 9.2**: `dias` inteiros de `15` a `90` na modalidade `Capacitação de Curta Duração`; `meses` decimais com passo `0,5` nas demais, dentro da faixa do item 4.1 B.1. O valor é convertido para a base canônica em dias corridos / fração de mensalidade e **abatido da cota correspondente** do **Formulário 9.2** na mesma unidade, nos termos do item 4.1 B.1), `País de destino / origem` (obrigatório), `Ano de referência` (`2026` a `2031` — opcional), `Início previsto` e `Término previsto` (datas opcionais)
* **Dados Mínimos do Beneficiário** *(complementados posteriormente pelo próprio bolsista no **Formulário 9.9**)*:
  * `Nome completo do bolsista`, `CPF ou passaporte`, `E-mail institucional / Google do bolsista` — (obrigatórios no cadastro inicial)
  * `Categoria` (`Pós-graduando`, `Docente`, `Pesquisador`, `Técnico` — obrigatório)
  * `Nível do curso` (`Mestrado`, `Doutorado`) — **condicional: obrigatório quando `Categoria = Pós-graduando`** (Alteração do Anexo I, item 27 — SEI nº 2866423). Habilita a trava de elegibilidade do item 4.1 A.3: mestrandos são admitidos nas demais modalidades de pós-graduando e **bloqueados** nas modalidades `Doutorado Sanduíche` (OUT) e `Doutorado Sanduíche no Brasil` (IN), restritas ao `Doutorado` (Edital itens 13.3, I e 13.4, IV)
  * `Currículo Lattes ou ORCID`, `Justificativa acadêmica da indicação` — (opcionais)
* **Documentos Comprobatórios (Opcionais na indicação, `.pdf` ou imagem):**
  * *Exterior (OUT):* Plano de Trabalho no Exterior, Carta de Aceite da Instituição Parceira, Comprovante de Apólice de Seguro-Saúde com Repatriação, Autorização de Afastamento Assinada pelo Dirigente, Termo de Outorga e Aceite de Bolsa (Anexo XI)
  * *Brasil (IN):* Plano de Atividades no Brasil, Termo de Outorga e Aceite para Estrangeiro/Visitante (Anexo XII), Cópia do Passaporte e Visto de Entrada

### Formulário 9.5 — Repasse Financeiro
* **Dados Principais (Modal Rápido / Obrigatórios):**
  * `Valor do repasse (R$)` (valor monetário obrigatório), `Data do repasse (crédito em conta)` (data obrigatório no modal rápido)
  * `Instrumento` (`AUXPE`, `TED`, `TED (SIMEC)`, `Convênio`, `Convênio (Transfere.gov)`, `Descentralização Orçamentária`, `Outro` — obrigatório no modal rápido)
  * `IES destinatária` (seleção opcional; aplica-se ao Comitê Gestor/todas se em branco), `Tema estratégico` (opcional), `Nº do instrumento / AUXPE` (opcional)
* **Cadastro Completo de Repasse (Campos Adicionais):**
  * `Exercício / Ano` (número obrigatório), `Número do processo` (texto), `Projeto vinculado` (texto), `Fonte de recurso` (`CAPES`, `FAP`, `Contrapartida da IES`, `Internacional`, `Outra`)
  * `Situação`: `Em preenchimento`, `Em análise`, `Em diligência`, `Inadimplente`, `Aprovado`, `Aprovado com ressalva`, `Concluído`, `Cobrança administrativa`, `Em cadastramento`, `Em execução`, `RCO em análise`, `Arquivado`
  * **Execução Bancária e Prazos:** `Valor Bruto (R$)`, `Valor Líquido (R$)`, `Número da Ordem Bancária`, `Início da Vigência`, `Fim da Vigência`, `Prazo de Prestação de Contas`, `Habilitação para Uso no Exterior até`, `Cronograma de Desembolso por Exercício` (lista de parcelas) e `Termo / Extrato AUXPE (PDF)`

### Formulário 9.6 — Despesa (Execução Financeira)
* **Vinculação e Conformidade:** `Repasse / Termo Vinculado` (seleção obrigatório), `Data da despesa` (data opcional), `Declaração de ausência de parentesco` (booleano obrigatório — abrangendo pessoa física e empresas cujos sócios sejam cônjuge, companheiro ou parentes até 3º grau, conforme Manual AUXPE, p. 13)
* **Meio de Pagamento (Cartão BB / AUXPE — obrigatório; vedados parcelamento e função débito):**
  * *Opções:* `Cartão BB Pesquisa/CAPES — Função Crédito (à vista)`, `Saque em TAA BB (máx. 5 saques/dia de até R$ 1.000,00; teto R$ 40.000,00/mês)`, `Saque em Rede Visa Plus no Exterior`, `Boleto / GRU em TAA BB (até R$ 20.000,00/dia; teto R$ 120.000,00/mês)`, `Boleto / GRU no Caixa BB`, `TED em TAA BB (até R$ 20.000,00/dia; bloqueio sistêmico para conta de mesmo titular do portador AUXPE)`
* **Favorecido e Comprovante:** `Número do comprovante` (texto obrigatório), `Nome / Razão Social do Favorecido` (texto obrigatório), `Tipo de Documento` (`CPF`, `CNPJ` — obrigatório), `CPF / CNPJ do Favorecido` (texto obrigatório)
* **Classificação e Valor:**
  * `Tipo de despesa` (`Custeio`, `Devolução` — obrigatório), `Rubrica` (`Missões de trabalho`, `Manutenção de projetos`, `Ações institucionais` — opcional)
  * `Subrubrica Oficial (Manual AUXPE)` (seleção obrigatório: serviço PJ, serviço PF, material gráfico, eventos e missões — passagens, diárias e seguro-saúde)
  * `Justificativa da Necessidade` (texto longo — condicional: exigido para subrubricas que requerem justificativa)
  * `Projeto` (opcional), `Valor (R$)` (valor monetário obrigatório), `Exercício (Ano)` (opcional)
* **Validação Automática de Vedações e Declaração Única (Manual AUXPE / Edital 13.5 — obrigatório):**
  * Em vez da marcação manual de 22 caixas individuais, o sistema valida automaticamente as vedações por meio da `Subrubrica Oficial`, dos campos objetivos (`CPF/CNPJ` do favorecido vs. vínculo ativo/parentesco até 3º grau, tetos de saque/TED do Cartão BB e vedação de remuneração a palestras/consultorias independentemente de vínculo) e exige apenas **uma declaração única de ciência** das vedações do Edital (item 13.5) e do Manual AUXPE (p. 8 e 12–13, mantendo separados os itens III e IV).
* **Nota Fiscal / Comprovante (PDF):** Upload de arquivo `.pdf` (opcional)

### Formulário 9.7 — Contrapartida Institucional
* **IES participante / Exercício / Descrição / Status:** Seleção IES (obrigatório), Número Exercício (obrigatório), Texto longo Descrição (obrigatório), Seleção Status (`Ofertada`, `Em execução`, `Cumprida`, `Não cumprida` — obrigatório)
* **Compromisso (seleção obrigatório):**
  * `I — Atividades letivas sobre temas internacionais`
  * `II — Páginas dos PPGs em outros idiomas`
  * `III — Treinamento e capacitação da equipe`
  * `IV — Acolhimento a visitantes estrangeiros`
  * `V — Compartilhamento de capacitação linguística`
  * `VI — Manutenção institucional`
  * `VII — Assinaturas e anuidades`
  * `VIII — Locação de equipamentos rotineiros`
* **Complementos (Opcionais):** `Valor estimado (R$)`, `Tema estratégico`, `Responsável`, `Comprovação` (texto) e `Comprovante (PDF)`

### Formulário 9.8 — Adesão / Aporte de FAP
* **Dados Principais:**
  * `FAP (Sigla / Nome)` (texto obrigatório no modal rápido), `IES Beneficiária` (seleção obrigatório), `Exercício (Ano)` (`2026` a `2031` — obrigatório)
  * `Itens fomentados` (seleção múltipla/texto opcional): `Mobilidade nacional`, `Seminários internos da rede`, `Bolsas de apoio administrativo`, `Outros`
  * `Valor estimado (R$)` (obrigatório no modal rápido), `Valor repassado (R$)` (opcional), `Valor executado (R$)` (opcional)
  * `Status` (`Vigente`, `Em negociação`, `Encerrado` — obrigatório no modal rápido)
* **Formalização no Cadastro Completo (Opcionais):** `Tema Estratégico`, `Número do Acordo de Cooperação Técnica (ACT)`, datas (`Assinatura`, `Início da Vigência`, `Fim da Vigência`) e uploads `.pdf` (`Termo do ACT Assinado`, `Plano de Trabalho da FAP`, `Carta de Anuência / Termo FAP`)

### Formulário 9.9 — Cadastro Complementar do Beneficiário *(preenchido pelo próprio Beneficiário após indicação no Form 9.4)*
* **Identificação Pessoal e Acadêmica:**
  * `Nome completo`, `CPF` (protegido por *hash* criptográfico) ou `Passaporte` (para estrangeiros), `Data de nascimento`, `Nacionalidade`, `País de residência`, `E-mail institucional`, `Telefone de contato`, `Endereço no Brasil / no exterior` (CEP, cidade, UF), `Endereço profissional`
  * `ORCID`, `Currículo Lattes` e `Código Sucupira do PPG` (validados por formato)
* **Vínculo, Titulação e Elegibilidade:**
  * `Vínculo / Regime de vínculo` (`Efetivo permanente`, `Substituto`, `Visitante`, `Voluntário`, `Temporário`, `Aposentado`), flag `Docente aposentado?` (booleano — trava que restringe aposentados apenas a missões de trabalho, bloqueando bolsas e coordenação de projeto)
  * `Categoria` (somente leitura, herdada do **Formulário 9.4**) e `Nível do curso` (`Mestrado`, `Doutorado`) — **condicional: obrigatório quando `Categoria = Pós-graduando`** (Alteração do Anexo I, item 27 — SEI nº 2866423), confirmando/complementando o nível informado na indicação
  * `Data de titulação do doutorado` (data — obrigatória para validar enquadramento em **Professor Visitante Júnior** `≤ 10 anos` vs. **Sênior** `> 10 anos`), `Servidor público?`, `Afastamento publicado no DOU?` (booleano)
  * *Procurador (condicional):* `Nome do procurador`, `CPF/Documento` e `Procuração (PDF)` — **obrigatórios nas bolsas no exterior (`OUT`)**, por força do **Anexo XI, Cláusula 6ª, Subcláusula Segunda, II e III** (instituir procurador com poderes expressos para receber citações, intimações e notificações e encaminhar à CAPES cópia da procuração instituída); **opcionais/não aplicáveis** nas bolsas no Brasil (`IN` — Anexo XII, que não traz essa obrigação) e em missões de trabalho
* **Dados Bancários (opcionais / condicionais — para reembolso ou pagamento intermediado):** `Banco`, `Agência`, `Número da conta` e `Tipo de conta` (travado em `Conta corrente individual`). O bloco **não é pré-requisito da indicação nem da implementação da bolsa**: a concessão e o pagamento de bolsas e auxílios do Programa são feitos **diretamente pela CAPES ao beneficiário**, após prévia indicação pela Rede (**Edital item 26.2**), e a plataforma não executa ordens bancárias (item 3.6.2). Os campos são exigidos apenas quando houver **reembolso ou pagamento intermediado pela IES ou por FAP**, e ficam dispensados na indicação de bolsistas estrangeiros (`IN`) que ainda não possuam conta bancária no Brasil, com cobrança diferida para após a chegada
* **Dados de Diversidade e Ações Afirmativas:** `Gênero` (`Masculino`, `Feminino`, `Outro`, `Não informado`), `Raça/cor` (`Branca`, `Preta`, `Parda`, `Amarela`, `Indígena`, `Não declarado`), `Pessoa com Deficiência (PcD)` (`Não declarado`, `Não possui`, `Física`, `Visual`, `Auditiva`, `Intelectual`, `Múltipla`), `Faixa socioeconômica` (`A`, `B`, `C`, `D-E`) e flag `Beneficiário de ações afirmativas?`
* **Consentimento LGPD e Domicílio Eletrônico (obrigatórios):** `Data do consentimento LGPD` e `Aceite de domicílio eletrônico` (booleano obrigatório para comunicações oficiais da CAPES). A `Base legal de tratamento (LGPD Art. 7º)` e a `Finalidade do tratamento` **não são campos preenchidos pelo beneficiário**: constituem definições institucionais do controlador, exibidas como **texto informativo fixo** no termo de aceite (parametrizado pelo Administrador do Sistema) e gravadas no log de consentimento junto da versão do termo aceito
* **Documentos Pré e Pós-Chegada (`.pdf`):** `Cartas de anuência (Brasil / Exterior)`, `Comprovante de chegada`, `Apólice de seguro-saúde` (exigida em **até 30 dias** da chegada ao destino, com cobertura de repatriação funerária e acompanhamento familiar), `Comprovante de matrícula` e `Comprovante de retorno / Certidão de movimentos migratórios`

### Formulário 9.10 — Prestação de Contas de Bolsa, Missão ou Pedido de Custeio
* **Vínculo da Concessão / Pedido:** `Pedido / Bolsa / Missão vinculado` (seleção obrigatório), `Tipo de prestação` (`Relatório parcial`, `Relatório final`, `Prestação de contas financeira`, `Comprovação de missão`), `Protocolo SEI` (texto opcional)
* **Execução Física e Apuração Financeira:**
  * `Relatório técnico / atividades realizadas` (texto longo + upload `.pdf` obrigatório)
  * `Cartões de embarque / bilhetes e comprovantes de estadia` (uploads `.pdf` obrigatórios para missões e deslocamentos)
  * `Notas fiscais / recibos de despesas` (uploads `.pdf` quando aplicável ao custeio)
  * `Valor aprovado / reservado (R$)` (somente leitura) e `Valor efetivamente executado (R$)` (valor monetário obrigatório — calcula automaticamente a diferença não utilizada para **estorno imediato ao saldo livre** da Linha Orçamentária ou registro de devolução via GRU)
* **Análise e Parecer do Aprovador:**
  * `Situação da prestação` (`Enviada`, `Em análise`, `Em diligência`, `Aprovada`, `Aprovada com ressalva`, `Rejeitada / Inadimplente`)
  * `Parecer de diligência ou aprovação` (texto longo — obrigatório em diligência, ressalva ou rejeição) e `Prazo de resposta à diligência` (data condicional)

### Formulário 9.11 — Devolução de Recursos via GRU
* **Vínculo Orçamentário:** `Linha orçamentária / Repasse vinculado` (seleção obrigatório), `Relatório / Prestação de contas vinculada` (opcional), `IES`, `Tema estratégico`, `Exercício (Ano)` (obrigatório)
* **Dados da Guia e Restituição:**
  * `Número da GRU` (texto obrigatório)
  * `Valor devolvido (R$)` (valor monetário `> 0` obrigatório)
  * `Data da devolução` (data obrigatório)
  * `Motivo da devolução` (texto longo obrigatório — ex.: saldo não utilizado, glosa, desistência ou descumprimento de interstício)
  * `Comprovante da GRU paga (PDF)` (upload `.pdf` obrigatório)

### Formulário 9.12 — Ocorrências, Afastamento Extraordinário e Interrupção / Desistência
* **Vínculo:** `Bolsa / Missão / Coordenação de projeto vinculada` (seleção obrigatório)
* **Tipo de Ocorrência (seleção obrigatório):**
  * `Afastamento extraordinário fora do plano` *(regra: exige solicitação com **antecedência mínima de 30 dias**)*
  * `Comunicação de caso fortuito ou força maior` *(regra: comunicação em **até 30 dias** da ocorrência)*
  * `Afastamento / impedimento de coordenador de projeto` *(regra: comunicação em **até 15 dias corridos**)*
  * `Interrupção / desistência durante a vigência` *(regra: comunicação em **até 30 dias** da ocorrência)*
* **Detalhamento e Documentação:** `Data da ocorrência / solicitação` (obrigatório), `Data de início / término previsto` (opcionais/condicionais), `Justificativa formal` (texto longo obrigatório) e `Documento comprobatório (PDF)` (upload `.pdf` opcional/condicional)
* **Estorno Proporcional do Saldo Reservado (Interrupção / Desistência):** Cálculo automático dos meses ou diárias **não utilizados**, efetuando estorno imediato de *Reservado* para *Saldo Disponível* na Linha Orçamentária e habilitando vínculo ao **Formulário 9.11 (GRU)** caso haja valores já desembolsados a restituir

## 3.7.10. Estruturação da Rede, Instrumentos Jurídicos e Gestão de Membros

### Formulário 10.1 — Vigência da Rede (Edital)
* **Início:** Mês/Ano no formato `MM/AAAA` (obrigatório)
* **Fim:** Mês/Ano no formato `MM/AAAA` (obrigatório)

### Formulário 10.2 — Instituição da Rede (IES)
* **Cadastro Rápido na Estrutura:**
  * **Instituição (Sigla):** Seleção (obrigatório)
  * **Papel na rede:** Seleção (obrigatório) — *Opções:* `Associada`, `Coordenadora`
* **Ficha Completa da Instituição (Edição Institucional):**
  * **Identificação e Localização:** `Sigla da IES` (seleção obrigatório), `Nome Completo da IES` (texto), `CNPJ` (texto), `Natureza Jurídica` (`Pública Federal`, `Pública Estadual`, `Pública Municipal`, `Privada sem fins lucrativos`, `IP Pública`, `IP Privada sem fins lucrativos`), `UF da Sede` (seleção de UF), `Município da Sede` (texto), `Região Geográfica` (`Norte`, `Nordeste`, `Centro-Oeste`, `Sudeste`, `Sul`), `Endereço da Sede` (texto), `Dirigente Máximo` (texto) — (opcionais)
  * **Situação e Vínculos:** `Papel na rede` (`Coordenadora`, `Associada`), `Status` (`Rascunho`, `Enviado`, `Validado`), `Data de envio` (data), `Outras iniciativas` (texto), `Períodos apurados` (lista), `Programas institucionais e temas dos PPGs` (listas vinculadas) — (opcionais)

### Formulário 10.3 — Tema Estratégico *(Modo Criação Rápida do Formulário 8.2)*
* **Modo Criação Rápida:** `Nome do tema` (texto obrigatório) e `Coordenador do tema` (texto opcional).
* **Modo Edição Completa:** Aciona diretamente o **Formulário 8.2 — Tema Estratégico** (consolidado como formulário único, com objetivos, justificativa, IES participantes, ODS, políticas nacionais, CPF/vínculo/titulação do coordenador, declarações e AUXPE).

### Formulário 10.4 — Vincular PPG ao Tema
* **IES:** Seleção das instituições da rede (obrigatório)
* **Tema:** Seleção dos temas cadastrados (obrigatório)
* **Código Sucupira / Nome do programa:** Texto (obrigatórios)
* **Nota CAPES:** Seleção (obrigatório) — *Opções:* `"A"`, `3`, `4`, `5`, `6`, `7`
* **Validação Nota "A" (Avaliação Quadrienal 2021–2024):** Status condicional (obrigatório quando `Nota CAPES = "A"` — `Aguardando validação` ou `Validado com nota ≥ 3 na Quadrienal 2021–2024`, bloqueando fomento e indicações enquanto não comprovado, conforme FAQ item 15) e upload do comprovante (`.pdf` opcional/condicional)
* **Situação do PPG:** Seleção (obrigatório) — *Opções:* `Ativo / Em funcionamento`, `Em desativação`, `Desativado` *(trava bloqueando fomento e novas indicações para PPGs `Em desativação` ou `Desativado`)*
* **Modalidade / Forma de Oferta:** Seleção (obrigatório) — *Opções:* `Acadêmico`, `Profissional`, `Em Rede` *(quando `Em Rede`, habilita a indicação da IES representante na Plataforma Sucupira)*
* **Município / UF / IDH-M:** Texto / Seleção UF / Número decimal (opcionais; sinaliza automaticamente municípios com `IDH-M ≤ 0,699` para monitoramento de redução de assimetrias, conforme Anexo II, item 3.1.2)

### Formulário 10.5 — Rateio Orçamentário *(Modo Criação Rápida do Formulário 9.1)*
* Consolida os modos **Criação Rápida** (alocação inicial de `Nível`, `Exercício`, `Rubrica`, `Valor aprovado`) e **Edição Completa** diretamente no **Formulário 9.1 — Linha Orçamentária**, sem duplicar especificação de campos.

### Formulário 10.6 — Termo de Adesão / Outorga
* **Termo (Tipo):** Seleção (obrigatório) — *Opções:* `Termo de Adesão da coordenadora — Anexo VIII`, `Termo de Adesão de associada — Anexo IX`, `Termo de Outorga da Rede (Comitê Gestor)` *(no cadastro completo inclui também termos de outorga de projetos, bolsistas e repasse institucional)*
* **Instituição associada (Parte):** Seleção (opcional/condicional conforme o tipo)
* **Data de assinatura:** Data (obrigatório)
* **Data de envio à CAPES:** Data (condicional: obrigatória para o tipo `Termo de Outorga da Rede (Comitê Gestor)`)
* **Marco Base dos Prazos da Rede (trava de disparo):** O cálculo automático do calendário de prazos de implementação da Rede — como os **60 dias** para envio da cópia da ata da 1ª reunião do Comitê Gestor (**Edital item 25.3** e Manual AUXPE, p. 16) — é disparado **exclusivamente** pelo registro do tipo `Termo de Outorga da Rede (Comitê Gestor)`, contado da **data de assinatura e envio** desse Termo. Os **Termos de Adesão (`Anexos VIII e IX`)** são pré-requisitos documentais de implementação e **não** iniciam a contagem desses prazos.
* **PDF assinado:** Upload de arquivo `.pdf` (obrigatório)

### Formulário 10.7 — Reuniões, Atas e Checkpoints *(formulário unificado com 1.8)*
* Reutiliza integralmente o **Formulário 1.8 — Reuniões, Atas e Checkpoints** no contexto da aba de Estrutura da Rede, evitando duplicidade de cadastro e mantendo os campos de `Primeira reunião` e `Participantes` em uma única especificação.

### Formulário 10.8 — Cadastro e Edição de Membro da Rede (Governança e Comitês)
* **E-mail institucional:** E-mail (obrigatório)
* **Instituição (IES):** Seleção (obrigatório conforme a função)
* **Função na rede:** Seleção (obrigatório) — *Opções:* `Comitê Gestor · Pró-reitoria`, `Comitê Gestor · Relações internacionais`, `Comitê Administrativo`, `Coordenação de tema`, `Representante de programa`, `Responsável pelo plano de ação`, `Beneficiário`
* **Tema:** Seleção (condicional: exibido quando função = `Coordenação de tema`)
* **PPG:** Seleção com busca (condicional: exibido para funções vinculadas a programa)
* **Documento de designação (tipo):** Seleção na edição (opcional) — *Opções:* `Ata`, `Portaria`, `Ofício`, `Enviar depois` *(gera alerta/prazo de 3 dias para Comitês e Coordenação de Tema)*
* **Arquivo do documento de designação:** Upload de `.pdf` ou imagem, até 10 MB (condicional ao tipo de documento escolhido)

### Formulário 10.9 — Encerramento de Mandato / Vínculo de Membro
* **Data de término:** Data (obrigatório)
* **Motivo do encerramento:** Texto (obrigatório)
* **Prestação de Contas do Período (Edital item 17.5 — condicional para Pró-Reitores / gestores de recursos):**
  * `Situação da Prestação de Contas dos Recursos Geridos` (`Registrada / Enviada à CAPES`, `Pendente de envio` — obrigatório no encerramento de mandato de Pró-Reitor no Comitê Gestor, gerando cobrança/alerta automático até regularização)
  * `Comprovante / Protocolo de Prestação de Contas (PDF)` (upload `.pdf` opcional)

### Formulário 10.10 — Parametrização de Janelas de Indicação de Bolsas
* **Exercício (Ano) / Janela:** Número (`2026` a `2031` — obrigatório) e `Identificação da Janela` (`1ª janela`, `2ª janela` — obrigatório)
* **Período de Submissão:** `Data de abertura` e `Data de encerramento` (datas obrigatórias — bloqueiam novas indicações no **Formulário 9.4** fora do período vigente, salvo reabertura pelo Comitê Gestor/Administrativo)
* **Capacidade e Efeito Operacional:** `Cotas / saldo previsto para a janela` (opcional) e regra de agrupamento de lotes de implementação, definindo a ordem de chamada dos candidatos em `Cadastro reserva` da `1ª janela` antes da abertura ou remanejamento de saldo para a `2ª janela` no mesmo exercício.
