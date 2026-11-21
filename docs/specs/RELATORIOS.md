# Que relatório a rede precisa entregar, e de que dado ele vive

Companheiro do [`SCHEMA.md`](SCHEMA.md): lá está o que cada coleção guarda;
aqui está **para que serve** — qual peça de prestação de contas cada campo
alimenta, com que prazo e por força de qual dispositivo.

A ordem é essa de propósito. Enquanto a pergunta for "preencha 685 campos", o
sistema não sai do lugar; quando é "estes 60 campos fecham o relatório do 1º
ano, que vence em tal data", existe fila de trabalho.

> **O formato oficial das peças de monitoramento ainda não foi publicado.** O
> Edital 13/2025 diz *o que* precisa ser demonstrado (itens 27.3 e 27.4) e a
> Portaria 08/2018 fixa os prazos, mas o modelo de relatório virá pelo Sistema
> Global, como veio o formulário de inscrição. O desenho abaixo espelha a
> estrutura do **Relatório da Proposta** — a peça que o próprio sistema da
> CAPES gera (Manual do Sistema Global v2, item 11) — porque é a forma que o
> avaliador já conhece e porque cobre tudo que o item 27.3 manda demonstrar.
> Quando o modelo oficial sair, muda-se a montagem; os campos são os mesmos.

## As peças

| id | peça | nível | quando | base |
|---|---|---|---|---|
| `relatorio_anual` | Relatório Anual de Monitoramento | rede | fim do 1º e do 3º ano | Edital 27.3-I |
| `avaliacao_intermediaria` | Avaliação Intermediária | rede | fim do 2º ano | Edital 27.3-II |
| `avaliacao_final` | Avaliação Final | rede | 90 dias após o fim da vigência | Edital 27.3-III |
| `indicadores_evolucao` | Formulário de indicadores de evolução | rede | contínuo, desde a implementação | Edital 27.4 + Anexo III |
| `relatorio_tecnico_parcial` | Relatório parcial de atividades | projeto | data da documentação de concessão | Portaria 08/2018, art. 59 |
| `relatorio_tecnico_final` | Relatório final de atividades | projeto | até 30 dias após o fim da vigência | Portaria 08/2018, art. 61 |
| `prestacao_contas_anual` | Prestação de contas anual | instrumento de repasse | até 60 dias após o fim de cada ano de vigência | Portaria 08/2018, art. 70 |
| `prestacao_contas_final` | Prestação de contas final | instrumento de repasse | ao encerramento do instrumento | Edital 28; Portaria 59/2013 |

Duas peças decidem dinheiro e não só reputação: a **avaliação intermediária**
define a continuidade do financiamento, e a **prestação de contas** fora do
prazo inscreve o beneficiário em inadimplência e abre Tomada de Contas
Especial (Edital 28.3).

## Saída

Mesma peça, três formatos, e o motivo de cada um:

- **PDF** — a peça formal, para conferência interna, assinatura e arquivo. A4
  retrato, cabeçalho com rede/período/data de corte, rodapé paginado. Sai por
  CSS de impressão, não por biblioteca de PDF: o layout já é o da tela e o
  custo é de uma folha de estilo. O que vale perante a CAPES é o que for
  submetido no Sistema Global — o nosso PDF é o que se leva para a reunião.
- **XLSX** — as tabelas do relatório, uma aba por seção, para quem vai
  conferir número por número.
- **CSV** — extração crua de uma entidade ou tabela relacional, sem formatação. É o formato de quem
  vai cruzar com outra base.

## Meus pedidos — a outra metade da tela

A tela `/{rede}/relatorios` tem duas metades, e quem decide qual aparece é o
papel de quem entrou (`MODO`, em `relatorios.js`; a lista espelha `nav.js`):

| papel | peças da CAPES | dossiê dos pedidos |
|---|---|---|
| `comite_administrativo` | sim | sim — também acompanha e delibera pedidos |
| `comite_gestor` | sim | sim — presta contas da rede **e** executa as rubricas institucionais |
| `coord_tema`, `representante_programa`, `beneficiario` | não — nenhuma das entidades das peças cai no escopo deles | sim |

A segunda metade existe porque faltava a saída do pedido para fora do sistema.
O pedido só vivia dentro do painel lateral de Pedidos (hoje Aba 2 de `orcamento`), que fecha junto
com a aba: não havia como anexá-lo a um processo na instituição, arquivá-lo no
fim do exercício, nem respondê-lo a uma auditoria depois que o vínculo com a
rede acabou. Relatórios nem estava na barra de quem pede — a tela só tinha as
peças que a Rede entrega à CAPES, que um coordenador não produz e não lê.

**O que sai.** Não um resumo do pedido: o pedido. Identificação, o que foi
pedido, destino e período, a memória de cálculo aberta parcela por parcela com
o câmbio e a procedência dele, o formulário como foi preenchido, a norma do
item, as obrigações copiadas no envio, a situação de cada anexo, a decisão e a
trilha inteira do histórico. Um pedido de gasto público é peça de prestação de
contas, e o que se corta na impressão é o que a glosa vem cobrar depois.

**Em que formatos**, e o motivo de cada um:

- **PDF de um pedido** — o que se anexa a um processo, a um pedido de reembolso
  ou a uma resposta de auditoria. Um pedido, um arquivo.
- **PDF de todos** — o arquivo de fim de exercício. Vem com folha de rosto
  (quantos, que período, quanto somam, quantos em cada situação), porque quem
  recebe precisa saber se está completo sem contar à mão. Um pedido por
  página.
- **XLSX** — seis abas, costuradas pela coluna `Código`: um resumo com uma
  linha por pedido, mais memória de cálculo, formulário, documentos, prestação
  de contas e histórico. A conta tem N parcelas e a trilha tem N eventos:
  achatar isso numa célula com separadores devolveria dado que ninguém filtra
  nem soma.
- **CSV** — o mesmo resumo do XLSX, uma linha por pedido, para cruzar com
  outra base.

Os pedidos saem **do mais antigo para o mais recente** — o contrário da tela de
Pedidos, que abre no que acabou de chegar. Aqui o documento é histórico.

**Duas exclusões declaradas.** "Meus" é `criadoPor`, e não o escopo da
consulta: a regra entrega ao Coord. de Projeto os pedidos do projeto inteiro, e
ao Comitê Gestor os da rede — um extrato chamado "Meus pedidos" com os dos
outros dentro seria declaração falsa. E rascunho não entra: não é pedido, é
formulário guardado no meio, sem número e sem data de envio. O rodapé da tabela
diz isso, senão quem tem rascunhos abertos conta um número na tela de Pedidos e
outro aqui.

A montagem do documento mora em [`public/assets/js/pedido-dossie.js`](../../public/assets/js/pedido-dossie.js),
em funções puras — sem DOM, sem sessão, sem acoplamento direto de banco/rede —, para que a mesma peça
possa sair de dentro de Pedidos (`orcamento`) amanhã sem que as duas telas discordem sobre o
que é "o pedido". O catálogo de peças e cálculo de completude da tela de Relatórios
residem em [`public/assets/js/relatorios-catalogo.js`](../../public/assets/js/relatorios-catalogo.js)
e a orquestração em [`public/assets/js/controllers/relatorios.js`](../../public/assets/js/controllers/relatorios.js)
(que unifica em 3 abas os Marcos de Avaliação, Projetos/Prestações de Contas e Comprovação de Entregas vinda de `/instrumentos/`).
O total impresso é a mesma conta de `somarValores`
(`capes-pedidos.js`): um dossiê que dissesse outro valor para o mesmo pedido
seria pior do que dossiê nenhum.

## A regra dos 80%

`avaliacao_intermediaria` e `avaliacao_final` têm o mesmo teste: ou se
demonstra o cumprimento de **80% das metas** do Plano de Ação no período, ou
se apresenta **justificativa fundamentada** para a não execução. Não é texto
de abertura — é o critério que decide a continuidade.

O cálculo sai de `planos.indicadores[]` — e o `planos` aqui é a **coleção**
das ações, não o antigo array dentro do tema. É a diferença que faz a conta
existir: enquanto os indicadores ficavam soltos no documento do tema, ao lado
de um `planos[]` irmão e sem ligação com ele, não se sabia qual indicador
media qual ação. Agora o indicador mora **dentro** da ação.

```
metas do período  = indicadores[] das ações, na janela da peça:
                    meta_intermediaria nos dois primeiros anos,
                    meta_final na avaliação final
cumpridas         = as que têm valor >= meta
percentual        = cumpridas / metas do período
```

São duas metas, e não uma série anual, porque são dois os momentos que o
edital avalia: a intermediária ao fim do 2º ano e a final ao fim dos cinco. Um
`metas_por_ano[]` daria a série completa e ninguém a preencheria — a rede
declara o que promete nos dois checkpoints que a CAPES lê.

O resultado vai para `relatorios.percentual_metas_cumpridas`. Abaixo de 80%, a
peça só fecha com `planos.justificativa_nao_execucao` preenchida em cada ação
não executada.

Isso deixa explícito por que três campos aparentemente burocráticos são
bloqueantes: sem `meta_intermediaria`, sem `natureza` (o indicador qualitativo
não cabe em valor/meta numéricos) e sem `justificativa_nao_execucao`, a peça
central do edital não pode ser gerada.

---

## `relatorio_anual` — Relatório Anual de Monitoramento

**Base:** Edital 13/2025, item 27.3-I · **Nível:** rede · **Quando:** ao
término do 1º e do 3º ano de financiamento · **Avaliação:** equipe técnica da
CAPES, podendo ir a consultores especializados.

É a peça mais completa e serve de espinha para as outras duas de rede — as
seções são as mesmas, muda a janela de tempo e o que se cobra demonstrar.

| seção | coleção | campos | para quê |
|---|---|---|---|
| 1. Identificação | `redes` | `nome`, `sigla`, `ies_coordenadora`, `vigencia` | capa e qualificação da rede |
| 1. Identificação | `painel` | `periodo_inicio`, `periodo_fim`, `atualizado_em`, `rede_nome`, `tecnico_capes` | período coberto e data de corte |
| 1. Identificação | `termos` | `tipo`, `data_assinatura`, `vigencia_inicio`, `vigencia_fim`, `numero_processo` | marco zero dos prazos |
| 1. Identificação | `diagnostico` | `sigla`, `papel`, `nome_completo`, `cnpj`, `municipio`, `uf` | composição da rede |
| 2. Governança | `governanca` | `justificativa_composicao_rede`, `responsabilidades_comite_gestor`, `responsabilidades_comite_administrativo`, `estrategias`, `controle_monitoramento` | como a rede se organiza |
| 2. Governança | `membros` | `nome`, `cargo`, `ies`, `papeis`, `titularidade`, `mandato`, `data_indicacao` | composição das instâncias |
| 2. Governança | `reunioes` | `instancia`, `data`, `primeira_reuniao`, `pauta`, `deliberacoes`, `arquivo_ata` | prova de funcionamento do Comitê |
| 3. Plano de Ação | `temas` | `numero`, `nome`, `objetivos`, `justificativa`, `coordenador`, `ods`, `politicas`, `ies_participantes`, `grandes_areas` | os temas estratégicos |
| 3. Plano de Ação | `planos` | `tema`, `numero`, `titulo`, `descricao`, `ies`, `data_inicio`, `data_fim`, `prazo`, `status`, `progresso`, `reduz_assimetrias`, `justificativa_nao_execucao` | execução ação a ação |
| 3. Plano de Ação | `planos` | `indicadores[].nome`, `indicadores[].natureza`, `indicadores[].unidade`, `indicadores[].situacao_atual`, `indicadores[].meta_intermediaria`, `indicadores[].meta_final`, `indicadores[].valor` | **a regra dos 80%** |
| 3. Plano de Ação | `plano_acao_pei` | `ies`, `status`, `data_envio`, `alinhamento_pdi` | PEI de cada IES |
| 4. Indicadores (Anexo III) | `dimensoes` | `dim`, `nome`, `valor`, `meta`, `periodo_referencia`, `ies`, `ppg`, `fonte_auto`, `atualizado_em` | as 7 dimensões, medidas no período |
| 4. Indicadores (Anexo III) | `dimensoes_baseline` | `ies`, `vals` | linha de base para medir evolução |
| 4. Indicadores (Anexo III) | `diagnostico` | `base`, `atual` | evolução por IES |
| 5. Cooperação | `convenios` | `titulo`, `instituicao`, `pais`, `regiao`, `tipo`, `status`, `inicio`, `fim`, `ies`, `tema`, `resultados`, `beneficiados_cotutela`, `beneficiados_dupla_titulacao` | acordos e o que produziram |
| 5. Cooperação | `curriculo_internacional` | `registro`, `nome`, `idioma`, `ies`, `periodo`, `discentes_matriculados`, `publico_internacional`, `paises_representados` | Dimensões 3 e 4 |
| 5. Cooperação | `setor_nao_academico` | `nome_organizacao`, `tipo_parceiro`, `pais`, `ies`, `tema`, `foco`, `resultado`, `destaque_impacto` | Dimensão 7 |
| 6. Mobilidade e bolsas | `mobilidade` | `sentido`, `ambito`, `modalidade`, `vinculo`, `pais`, `regiao`, `ies`, `data_inicio`, `data_fim`, `dias`, `formato`, `finalidade`, `custo`, `fonte_recurso` | Dimensão 5 e item 14.5 (todas as IES contempladas) |
| 6. Mobilidade e bolsas | `bolsas` | `tipo`, `destino`, `nivel_formacao`, `data_inicio`, `data_fim`, `situacao`, `unidade_alocacao`, `ies_anfitria`, `instituicao_destino`, `pais_destino`, `exercicio`, `valor_mensal`, `moeda` | concessões do período |
| 6. Mobilidade e bolsas | `bolsas_cotas` | `ano`, `modalidade`, `quantidade`, `valor_total`, `valor_original_aprovado`, `alocacao_instancia` | **concedido contra aprovado** |
| 6. Mobilidade e bolsas | `beneficiarios` | `genero`, `pcd`, `faixa_socioeconomica`, `raca_cor`, `ies`, `ppg`, `vinculo` | inclusão e redução de assimetrias |
| 6. Mobilidade e bolsas | `editais_internos` | `numero`, `titulo`, `ies_emissora`, `criterios_merito`, `criterios_inelegibilidade`, `canais_divulgacao`, `data_publicacao`, `recursos` | prova da seleção por edital (item 16.1) |
| 7. Produção | `producao_cientifica` | `titulo`, `tipo`, `subtipo`, `veiculo_internacional`, `coautoria`, `acesso_aberto`, `doi`, `data`, `tema`, `ies`, `cita_capes`, `ods` | Dimensão 6 |
| 7. Produção | `propriedade_intelectual` | `tipo`, `titulo`, `numero_deposito`, `data_deposito`, `titulares`, `data_comunicacao_capes`, `licenciamento` | as duas comunicações obrigatórias |
| 8. Orçamento | `orcamento` | `exercicio`, `nivel`, `rubrica`, `natureza_despesa`, `escopo`, `nome`, `ies_tema`, `solicitado`, `aprovado`, `valor_empenhado`, `executado`, `fonte` | execução por ano e rubrica |
| 8. Orçamento | `despesas` | `tipo_despesa`, `subtipo_despesa`, `data_despesa`, `favorecido`, `numero_comprovante`, `analise` | o gasto lançado |
| 8. Orçamento | `contrapartidas` | `ies`, `tipo`, `descricao`, `valor_estimado`, `exercicio`, `comprovacao` | item 12.1.12 |
| 8. Orçamento | `faps` | `fap`, `uf`, `ies_beneficiaria`, `itens_fomentados`, `valor_repassado`, `valor_executado` | outras fontes (item 3168 do edital) |
| 9. Riscos e comunicação | `riscos` | `titulo`, `probabilidade`, `impacto`, `mitigacao`, `responsavel`, `status`, `revisado_em` | gestão de riscos |
| 9. Riscos e comunicação | `comunicacao` | `titulo`, `tipo`, `canal`, `data`, `link`, `cita_capes` | item 17.4 — referência ao financiamento |
| 9. Riscos e comunicação | `comunicacao_ppgs` | `ppg`, `ies`, `traduzido`, `idiomas`, `link` | páginas dos PPGs em outros idiomas |
| Anexos | `documentos` | `escopo`, `tipo`, `etapa`, `prazo`, `data_envio`, `status`, `arquivo` | lista dos comprobatórios do período |
| Anexos | `relatorios` | `tipo`, `ano_referencia`, `prazo`, `data_envio`, `protocolo_sei`, `status`, `parecer_capes` | a própria trilha de entregas |

## `avaliacao_intermediaria` — Avaliação Intermediária

**Base:** Edital 13/2025, item 27.3-II · **Nível:** rede · **Quando:** ao final
do 2º ano · **Herda:** relatorio_anual · **Avaliação:** comitê de consultores
especialistas da DRI-CAPES (27.5) · **Efeito:** decide a continuidade do
financiamento (27.6).

Mesmas 9 seções do `relatorio_anual`, janela de 2 anos, mais o que é
específico desta peça:

| seção | coleção | campos | para quê |
|---|---|---|---|
| 0. Veredito | `planos` | `indicadores[].meta_intermediaria`, `indicadores[].valor`, `indicadores[].natureza` | metas dos dois primeiros anos |
| 0. Veredito | `planos` | `justificativa_nao_execucao` | a alternativa formal aos 80% |
| 0. Veredito | `relatorios` | `percentual_metas_cumpridas`, `justificativa_nao_execucao` | o número que a CAPES vai ler primeiro |
| 0. Veredito | `dimensoes` | `valor`, `meta`, `periodo_referencia` | evolução medida contra a linha de base |

## `avaliacao_final` — Avaliação Final

**Base:** Edital 13/2025, item 27.3-III · **Nível:** rede · **Quando:** 90 dias
após o fim da vigência dos projetos · **Herda:** avaliacao_intermediaria.

A mesma peça da intermediária, com a janela dos cinco anos de execução, mais o
que só existe no fim: resultado consolidado, e não progresso.

| seção | coleção | campos | para quê |
|---|---|---|---|
| 10. Resultados | `producao_cientifica` | `impactos_obtidos_esperados`, `resultados_obtidos_esperados`, `destaque_impacto_sociedade` | o que a produção gerou |
| 10. Resultados | `convenios` | `resultados` | o que cada acordo entregou |
| 10. Resultados | `setor_nao_academico` | `resultado`, `destaque_impacto`, `evidencia` | Dimensão 7 ao fim |
| 10. Resultados | `propriedade_intelectual` | `vantagens_auferidas`, `licenciamento` | retorno da proteção intelectual |
| 11. Encerramento | `bolsas` | `encerramento`, `entregaveis_previstos`, `intersticio`, `data_retorno_brasil` | fechamento de cada concessão |
| 11. Encerramento | `termos` | `status`, `vigencia_fim`, `data_envio_capes` | instrumentos encerrados |

## `indicadores_evolucao` — Formulário de indicadores de evolução

**Base:** Edital 13/2025, item 27.4 e Anexo III · **Nível:** rede ·
**Quando:** desde a implementação, continuamente.

Não é peça de fim de período: é o formulário que a CAPES usa para avaliar o
**programa**, não a rede. Sete dimensões, uma medição por período de
referência.

| seção | coleção | campos | para quê |
|---|---|---|---|
| Medição | `dimensoes` | `dim`, `nome`, `valor`, `meta`, `label`, `ies`, `ppg`, `periodo_referencia`, `atualizado_em`, `fonte_auto` | um indicador por documento, dentro de uma das 7 dimensões |
| Medição | `dimensoes_baseline` | `ies`, `vals` | linha de base contra a qual se mede evolução |
| Dim. 1 — Governança | `diagnostico` | `governanca_institucional`, `infraestrutura`, `pdi` | normativos, equipe e estrutura de RI |
| Dim. 1 — Governança | `plano_acao_pei` | `ies`, `status`, `alinhamento_pdi`, `pdi_referencia` | PEI institucionalizado |
| Dim. 2 — Cooperação | `convenios` | `titulo`, `instituicao`, `pais`, `tipo`, `status`, `presenca_permanente`, `resultados` | acordos formalizados |
| Dim. 2 — Cooperação | `projetos` | `contraparte`, `fomento`, `ppgs` | projetos conjuntos |
| Dim. 3 — Currículo (IoC) | `curriculo_internacional` | `registro`, `nome`, `idioma`, `carga_horaria`, `discentes_matriculados`, `ementa_resumo`, `modalidade` | disciplinas e cursos em língua estrangeira |
| Dim. 3 — Currículo (IoC) | `diagnostico` | `curriculo_lingua_estrangeira`, `periodos_apurados` | média declarada dos 4 períodos |
| Dim. 4 — Internac. em casa | `curriculo_internacional` | `titulo`, `tipo`, `data_inicio`, `publico_estimado`, `publico_internacional`, `paises_representados`, `transmissao_online` | eventos no campus |
| Dim. 4 — Internac. em casa | `diagnostico` | `presenca_internacional` | estrangeiros na IES, exceto mobilidade |
| Dim. 5 — Mobilidade | `mobilidade` | `sentido`, `ambito`, `formato`, `modalidade`, `vinculo`, `pais`, `regiao`, `ies`, `ano` | circulação de pessoas, presencial e virtual |
| Dim. 5 — Mobilidade | `bolsas` | `tipo`, `destino`, `nivel_formacao`, `pais_destino`, `situacao` | mobilidade financiada pelo programa |
| Dim. 6 — Produção | `producao_cientifica` | `tipo`, `subtipo`, `veiculo_internacional`, `coautoria`, `acesso_aberto`, `doi`, `data` | produção internacionalizada |
| Dim. 6 — Produção | `propriedade_intelectual` | `tipo`, `data_deposito`, `pais`, `titulares` | produção técnica protegida |
| Dim. 7 — Setor não acadêmico | `setor_nao_academico` | `nome_organizacao`, `tipo_parceiro`, `pais`, `foco`, `situacao` | colaboração fora da academia |
| Dim. 7 — Setor não acadêmico | `diagnostico` | `integracao_sociedade_civil` | entidades da sociedade civil |

Cada documento de `dimensoes` é um indicador dentro de uma dessas sete, com
`periodo_referencia` — sem esse campo a série histórica se perde e "evolução"
vira um número único que se sobrescreve.

## `relatorio_tecnico_parcial` — Relatório parcial de atividades do projeto

**Base:** Portaria 08/2018, art. 59; Anexo X, Cláusula Quarta, XXII ·
**Nível:** projeto · **Quando:** data-limite fixada na documentação de
concessão · **Efeito:** subsidia a decisão de renovação (art. 60).

Precisa conter, além do executado, **justificativa e planejamento da segunda
etapa** — não é só prestação do passado.

| seção | coleção | campos | para quê |
|---|---|---|---|
| Identificação | `projetos` | `nome`, `descricao`, `tema`, `ies`, `ppgs`, `data_inicio`, `data_fim`, `coordenador_id`, `auxilio`, `contraparte` | qualificação do projeto |
| Equipe | `projetos` | `beneficiarios` | quem participa |
| Equipe | `beneficiarios` | `nome`, `vinculo`, `ies`, `ppg`, `lattes_id`, `orcid_id` | currículo da equipe |
| Execução | `mobilidade` | `projeto_id`, `modalidade`, `pais`, `dias`, `custo` | missões do projeto |
| Execução | `bolsas` | `projeto_id`, `tipo`, `situacao`, `data_inicio`, `data_fim`, `entregaveis_previstos` | bolsas do projeto |
| Execução | `afastamentos` | `vinculo_tipo`, `vinculo_id`, `motivo`, `data_inicio`, `data_fim` | tetos de afastamento |
| Execução | `projetos` | `afastamentos_coordenador` | teto de 180 dias do coordenador |
| Resultados | `producao_cientifica` | `projeto_id`, `titulo`, `tipo`, `doi`, `coautoria`, `resultados_obtidos_esperados` | produção do projeto |
| Resultados | `propriedade_intelectual` | `projeto_id`, `tipo`, `numero_deposito` | proteção gerada |
| Financeiro | `despesas` | `tipo_despesa`, `data_despesa`, `favorecido`, `analise` | o gasto do projeto |
| Próxima etapa | `projetos` | `relatorios`, `prestacao_contas` | justificativa e planejamento |

## `relatorio_tecnico_final` — Relatório final de atividades do projeto

**Base:** Portaria 08/2018, art. 61 · **Nível:** projeto · **Quando:** até 30
dias após o encerramento da vigência · **Herda:** relatorio_tecnico_parcial ·
**Sem:** Próxima etapa · **Avaliação:** consultores *ad hoc*.

Mesmo conteúdo do parcial — não há segunda etapa a planejar — mais o
fechamento:

| seção | coleção | campos | para quê |
|---|---|---|---|
| Encerramento | `projetos` | `evento_coordenacao`, `status`, `data_fim` | substituição de coordenação, se houve |
| Encerramento | `bolsas` | `encerramento`, `data_retorno_brasil`, `entregaveis_previstos` | fechamento das concessões do projeto |
| Encerramento | `projetos` | `relatorios`, `prestacao_contas` | trilha das entregas do projeto |

## `prestacao_contas_anual` — Prestação de contas anual

**Base:** Portaria 08/2018, art. 70; Portaria 59/2013; Edital 28 · **Nível:**
instrumento de repasse · **Quando:** até 60 dias após o fim de cada ano de
vigência do auxílio · **Sistema:** SIPREC (AUXPE) ou RCO no SIMEC (TED).

O caminho do dinheiro muda por instituição, e com ele muda o conjunto de
documentos: `repasses.tipo_instrumento` é o discriminador.

| seção | coleção | campos | para quê |
|---|---|---|---|
| Instrumento | `repasses` | `tipo_instrumento`, `numero_processo`, `numero_auxpe`, `vigencia`, `situacao`, `cronograma_desembolso`, `parcelas` | qualificação do processo |
| Instrumento | `diagnostico` | `natureza_juridica`, `instrumento_repasse` | qual regra se aplica |
| Recursos | `orcamento` | `exercicio`, `rubrica`, `natureza_despesa`, `aprovado`, `valor_empenhado`, `executado`, `fonte` | o que foi previsto |
| Despesas | `despesas` | `data_despesa`, `tipo_despesa`, `subtipo_despesa`, `favorecido`, `numero_comprovante`, `comprovante_despesa`, `comprovante_viagem`, `forma_pagamento`, `pesquisa_preco`, `declaracao_ausencia_parentesco` | lançamento a lançamento |
| Despesas | `pedidos` | `rubrica`, `natureza_despesa`, `valor`, `ies`, `tema`, `prestacao`, `prazo_prestacao` | origem interna do lançamento — o pedido que virou despesa |
| Bolsas | `bolsas` | `exercicio`, `valor_mensal`, `moeda`, `beneficios`, `situacao` | o pago a bolsista |
| Devoluções | `despesas` | `devolucao_gru` | saldo devolvido |
| Devoluções | `repasses` | `rendimentos_aplicacao` | rendimento de aplicação (TED) |
| Cartão | `repasses` | `cartao_pesquisa` | Cartão BB Pesquisa, quando AUXPE |
| Diligências | `repasses` | `diligencias`, `prorrogacao`, `prazo_prestacao_contas`, `declaracao_veracidade` | trilha com a CAPES |
| Anexos | `documentos` | `escopo`, `tipo`, `prazo`, `data_envio`, `status`, `arquivo` | comprobatórios |

## `prestacao_contas_final` — Prestação de contas final

**Base:** Edital 28; Portaria 59/2013 · **Nível:** instrumento de repasse ·
**Quando:** ao encerramento do instrumento · **Herda:** prestacao_contas_anual.

Mesmas seções da anual, consolidando toda a vigência, mais o encerramento:

| seção | coleção | campos | para quê |
|---|---|---|---|
| Encerramento | `repasses` | `cartao_pesquisa`, `situacao`, `vigencia` | cartão encerrado e comprovante |
| Encerramento | `despesas` | `devolucao_gru` | saldo devolvido aos cofres públicos |
| Encerramento | `termos` | `status`, `data_envio_capes` | instrumento encerrado |

---

## As quatro coleções que nenhuma peça consome

Não é esquecimento, e vale registrar para ninguém procurar depois:

- `receitas_scraping`, `plataforma_fila_receitas`, `config_coleta` —
  infraestrutura de coleta, conhecimento da plataforma. Não é dado da rede e
  não entra em relatório para a CAPES.
- `diagnostico_swot` — o SWOT foi peça da **proposta**, não do monitoramento.
  Entra num relatório interno de gestão, se a rede quiser; o edital não o
  pede de volta.

## O que a tela precisa saber

Cada linha da tela de Relatórios é uma peça **por período**: `relatorio_anual`
de 2026 é uma linha, o de 2028 é outra. O documento vive em `relatorios`, com
`tipo`, `escopo`, `vinculo_id`, `ano_referencia`, `prazo` e `status`.

Três números por linha, e nenhum deles é decorativo:

1. **prazo** — vindo da regra de cada peça acima, calculado sobre
   `termos.data_assinatura` (rede) ou `repasses.vigencia` (financeiro);
2. **completude** — campos preenchidos sobre campos exigidos pela peça, que é
   o mapa deste arquivo. Conte **campos distintos**: o mesmo campo aparece em
   duas seções de propósito (as metas do Plano de Ação são reimpressas no
   veredito), e contar a repetição faria a peça parecer maior do que é;
3. **o que falta** — a lista dos campos vazios, com link para onde preencher.

É a terceira que faz a tela valer: sem ela isto é um botão de download; com
ela é o índice de trabalho da rede.
