# Dicionário de Dados e Esquema Relacional

Referência de conteúdo das entidades e dados do Qaleph Global (CAPES-Global.edu), em
`https://global.qaleph.com`.

**Layout multi-rede relacional.** Todas as entidades moram em tabelas PostgreSQL nativas
(91 tabelas relacionais) com `rede_id` obrigatório — partição lógica estrita por cliente.
Ao longo deste documento, entidades como `beneficiarios`, `pedidos` ou `membros_rede`
referem-se às tabelas relacionais filtradas pelo `rede_id` corrente, com `{rede}` valendo
o primeiro segmento do endereço (`global.qaleph.com/{rede}/{módulo}`); nenhuma
rede é especial, e o documento não fixa nenhuma. Quem resolve o `rede_id` é
`public/assets/js/db.js` no frontend (via token JWT) e `app/core/security.py`
no backend (injetado em cada request); nenhum módulo monta o filtro
diretamente. Ver [MULTI-REDE.md](MULTI-REDE.md) para a justificativa arquitetural.

> **Evolução Arquitetural:** O antigo repositório genérico semi-estruturado `colecoes_documentos` (JSONB)
> foi completamente descontinuado e removido (migration `2d3ae1f2a3b4`). Todas as entidades foram
> promovidas a modelos SQLAlchemy e tabelas SQL com colunas estritamente tipadas, chaves primárias UUID,
> integridade referencial via chaves estrangeiras (`CASCADE`/`RESTRICT`), índices B-Tree e restrições de validação (`CheckConstraint`).
> A retrocompatibilidade com endpoints frontend que acessam `/api/{rede}/{colecao}` é assegurada de forma transparente
> pelo roteador relacional `app/routers/colecoes_relacionais.py`.

**Contagem.** O banco opera com 91 tabelas relacionais tipadas (incluindo `alembic_version`), todas listadas no dicionário gerado ao final deste documento. Os verbetes de negócio acima descrevem o conteúdo de cada entidade; o dicionário gerado é a referência de tipos, nulabilidade e chaves estrangeiras. A planilha de conferência externa deixou de ser mantida.

Não foi sempre assim, e o modo como falhou vale o registro. A planilha era
escrita à mão, e à mão parou em 38 verbetes e 732 campos enquanto este arquivo
seguia crescendo: dez coleções ficaram sem aba nenhuma — entre elas
`cotutelas` e `projetos_cooperacao`, que existem justamente para atender o
6.2.3 e o 6.2.4 do Anexo III —, a aba de `pedidos` ignorava quinze campos que o
formulário grava, e a de `config_coleta` listava quatro campos que não existem
em lugar nenhum do código. Planilha defasada não avisa que está defasada: quem
a abre para saber o que cadastrar recebe uma resposta completa e errada.

Quatro verbetes descrevem coleção que existe apenas como coleção/regra de
referência ou acesso sem campo próprio documentado — `gestores`, `ies`, `ods` e
`politicas_publicas`. Estão aqui de propósito: verbete vazio diz que a coleção
foi vista e não esquecida, e a aba correspondente na planilha diz o mesmo.

A conta é de verbetes, não de caminhos: subcoleção descrita dentro de um
verbete não soma. É o caso de `membros/{uid}/notificacoes`, documentada no
verbete de `membros` porque só faz sentido junto do vínculo.

E a conta também não é de tudo o que existe no banco. **Duas entidades de
operação de rede ficam de fora**, e vale nomeá-las para que ninguém as tome por
lixo: `cambio` (uma cotação PTAX por moeda por dia, `cambio_ptax.py`) e
`coletores` (o batimento de cada coletor mais o registro `_execucao`, gravados
por `app/tasks/lib/coletor.py` e `app/tasks/cron/diario.py`). São operação da
automação, não dado do programa: nenhuma tela as lê diretamente via coleções
genéricas.

**Mapeamento Relacional e Compatibilidade na API (`app/routers/colecoes_relacionais.py`):** Todas as
operações em `/api/{rede}/{colecao}` mapeiam diretamente para os modelos SQLAlchemy correspondentes,
com validação de schemas Pydantic v2 estritos. A persistência é realizada em tabelas SQL dedicadas com tipagem
estrita (`Date`, `Numeric`, `UUID`, `Integer`, `String`, etc.), convertendo valores de frontend para o tipo SQL
apropriado e garantindo auditoria de mutação (`auditoria_mutacao`) e integridade referencial.

Convenções:

- `id` do documento é livre (UUID gerado pelo backend), salvo onde indicado
- campo ausente ≠ erro: os módulos normalizam para `'—'`, `0` ou vazio
- `ordem` é opcional em quase todas — **exceto em `convenios`**, onde é
  obrigatória (a listagem usa `ORDER BY dados->>'ordem'` e documentos sem o
  campo ficam no fim ou fora do resultado)
- siglas de IES precisam ser idênticas entre coleções (`UFG`, não `ufg`)

---

## Núcleo do programa

### `painel` — documento único, id `config`

Cabeçalho do painel.

| campo | tipo | conteúdo |
|---|---|---|
| `periodo_inicio` | string | vigência, `'AAAA-MM'` — vira "abr/2026" |
| `periodo_fim` | string | `'AAAA-MM'` |
| `atualizado_em` | string | `'AAAA-MM-DD'` — data de corte dos dados |
| `rede_nome` | string | Nome e sigla oficiais da Rede (com a IES coordenadora). O titulo do plano de trabalho do TED e literalmente montado com esses dados, e o objeto do instrumento cita o nome da Rede. painel hoje so tem periodo e data de corte - a rede nao tem nome em lugar nenhum do schema. *(recomendado)* |
| `tecnico_capes` | object | { nome, email }. Cada rede tem um tecnico da CAPES nominalmente designado como interlocutor (a Rede GAIA, coordenada pela UFG, e atendida por Mayara, mayara.neves@capes.gov.br), alem do canal Linha Direta para a coordenadora. *(recomendado)* |
| `data_assinatura_termo_outorga` | string | `'AAAA-MM-DD'` — assinatura do Termo de Outorga da Rede. É o **marco zero**: dele contam os 60 dias para o início das atividades, e todo prazo do programa. `periodo_inicio` e `periodo_fim` são a vigência declarada, e `atualizado_em` é a data de corte dos dados — nenhum dos três é o marco jurídico. Denormalizado de `termos.data_assinatura` (tipo `outorga_*`): mora aqui porque o painel é o documento único que toda tela lê, e calcular prazo varrendo `termos` sairia caro em toda página. |
| `data_ata_primeira_reuniao` | string | `'AAAA-MM-DD'` — data da primeira reunião do Comitê Gestor. É ela que se compara com o marco acima para saber se os 60 dias foram cumpridos. O comprovante fica em `repasses.ata_primeira_reuniao_comite`. |

### `orcamento` — uma linha orçamentária por documento

Único dado financeiro que nenhum outro módulo tem. Alimenta as duas tabelas de
orçamento do painel.

| campo | tipo | conteúdo |
|---|---|---|
| `escopo` | string | `'tema'` ou `'ies'` — decide em qual tabela a linha aparece |
| `nome` | string | nome do tema (`escopo='tema'`) ou sigla da IES (`escopo='ies'`) |
| `coordenador` | string | só `escopo='tema'` |
| `papel` | string | só `escopo='ies'`: `'Coordenadora'` ou `'Associada'` |
| `aprovado` | number | reais, sem centavos separados |
| `executado` | number | reais; `0` é válido |
| `ordem` | number | opcional |
| `exercicio` | number | Ano do exercicio financeiro da linha orcamentaria. O teto e ANUAL, a alocacao ocorre dentro de quatro anos e o remanejamento entre exercicios e proibido - portanto aprovado/executado tem de ser por ano Consolidou `ano`. O teto é anual e o remanejamento entre exercícios é vedado, então a chave da linha é (nível, rubrica, exercício). |
| `fonte` | string | Origem do recurso da linha: 'capes' \| 'fap' \| 'contrapartida_ies' \| 'internacional' \| 'outra'. O edital admite outras fontes de financiamento e obriga que elas constem da planilha de recursos aplicados do relatorio anual. |
| `fonte_nome` | string | qual, por extenso — FAPEG, FAPESP, edital interno da IES. `fonte` diz a ESPECIE do dinheiro e sozinha nao distingue uma FAP da outra, que e o que a planilha de recursos aplicados pede nominalmente. Vazio quando a fonte e o repasse da CAPES. |
| `ies_tema` | string | ~~Segunda chave de classificacao da linha orcamentaria: hoje 'escopo' obriga a escolher tema OU ies, nunca os dois, entao nao existe 'quanto do tema X ficou com a IES Y'.~~ **Superado por `tema` + `ies`**, que passaram a existir como campos proprios e ja' respondem 'quanto do tema X ficou com a IES Y' — e' esse par que a secao "Execucao por IFES" usa. Nao criar um terceiro campo para a mesma pergunta. |
| `instrumento_repasse` | string | 'descentralizacao_orcamentaria' \| 'transferencia_voluntaria' \| 'auxpe' \| 'outro', mais numero_instrumento e vinculo (projeto_id, quando AUXPE). |
| `missao_parametros` | object | { quantidade, continente_destino, diarias } — memoria de calculo da rubrica de missoes exigida pelo Anexo V. O valor sozinho nao permite reconstruir nem defender a estimativa em diligencia. *(recomendado)* |
| `natureza_despesa` | string | Natureza da despesa: custeio (manutencao de projeto) \| capital (material permanente) \| missoes \| bolsas. |
| `nivel` | string | comite_gestor \| tema \| projeto (com projeto_id quando aplicavel), somado a rubrica: missoes \| acoes_institucionais \| manutencao_projetos \| bolsas. |
| `projeto_id` | string | Id de projetos quando a linha orcamentaria e alocada a um Projeto de Pesquisa em Cooperacao Internacional. |
| `rubrica` | string | Rubrica de custeio/bolsa da linha orcamentaria: 'missoes_trabalho' \| 'acoes_institucionais' \| 'manutencao_projetos' \| 'bolsas'. Os itens financiaveis do Anexo V e dos Anexos VI/VII sao cadastrados e prestados por rubrica, e as vedacoes do item 13.5 se aplicam por rubrica. |
| `solicitado` | number | Valor solicitado a CAPES, distinto de 'aprovado'. A CAPES pode aprovar ate 30% menos que o solicitado, e a reducao obriga a readequacao do plano de acao. Sem guardar o solicitado nao se mede o corte nem se rastreia a readequacao exigida. *(recomendado)* |
| `valor_empenhado` | number | Valor efetivamente empenhado no exercicio (com data_empenho). Existe um estado intermediario entre 'aprovado' e 'executado' com consequencia propria: o que nao for empenhado ate o prazo pode ser recolhido pela CAPES e some do exercicio. |
| `tema` | string | Tema estratégico da linha — casa com `temas.nome`. Hoje o tema mora em `nome` quando `escopo='tema'`, o que é ambíguo (o mesmo campo guarda sigla de IES no outro escopo) e por isso não serve de filtro. Campo próprio, sempre preenchido quando a linha pertence a um tema. Não confundir com `ies_tema`, que cruza tema × IES. |
| `ies` | string | sigla da IES dona da linha. **Escopo**: é por ele que o Comitê Administrativo de uma associada enxerga o próprio orçamento. Distinto de `ies_tema`, que classifica a linha entre tema e IES. |
| — | — | **Consolidado:** `distribuicao_equitativa` está em `governanca` — é texto de justificativa da Rede inteira, e repetido por linha orçamentária teria uma versão por linha. |

`nome` com `escopo='tema'` deve bater com `temas.nome`.

O **id** do documento sai de `chaveOrcamento()` (`services/orcamento_service.py`): `exercicio__fonte__nivel__rubrica__escopo__nome`, mais `__ies` quando a linha tem IES e ela nao esta ja em `nome`. O setimo segmento existe porque o cruzamento tema x IES — duas instituicoes no mesmo tema e na mesma rubrica — caia num documento so, e a segunda gravacao apagava o teto da primeira.

### `temas` — um tema estratégico por documento

Era `plano_acao`. O nome mudou porque a coisa mudou de tamanho: o documento
guardava o tema E as ações dele, num array `planos[]`, e as ações passaram a
ter coleção própria (`planos`). O que fica aqui é o tema — o que a rede
escolheu perseguir, e contra o que os indicadores das ações são medidos.

Havia uma segunda coleção com este nome, que guardava só um id de documento
para o backend autorizar contra ele. Ela não existe mais: nada a criava, as
três callables que dependiam dela lançavam `not-found` sempre, e o `tema_id`
que a interface produz é o **nome** do tema, não um id. As duas metades viraram
uma, e a ligação continua sendo o `nome`.

**A chave é o `nome`.** É por ele que `orcamento`, `planos`, `projetos`,
`bolsas`, `despesas`, `producao_cientifica` e o `tema_id` de `membros` se
ligam ao tema — por TEXTO, porque regra do Firestore não faz join.

Duas consequências, e as duas são travas de verdade e não convenção:

**O `nome` não muda.** `allow update` recusa qualquer escrita que altere o
campo, para todo mundo — o Coord. de Tema, o Comitê Gestor e o CA da
coordenadora. Renomear o tema não renomeia nada do que aponta para ele: desliga
as seis pontas de uma vez, em silêncio, e o tema reaparece vazio com o dado
dele órfão atrás do nome antigo. A saída é só da plataforma, que é quem alcança
as outras coleções para migrar as pontas junto.

**O id do documento sai do nome.** `idDaChave()` (`assets/form-cadastro.js`) —
maiúsculas, sem acento, não-alfanumérico virando hífen: `Saúde Única` →
`SAUDE-UNICA`. Sem isso o cadastro usava `addDoc` e o mesmo tema entrava
quantas vezes se clicasse, com dois documentos disputando a mesma chave. Com
ele, recadastrar cai no mesmo documento e faz `merge` — e se a grafia tiver
mudado, a trava do parágrafo acima recusa a escrita em vez de sobrescrever o
nome por baixo.

| campo | tipo | conteúdo |
|---|---|---|
| `numero` | number | número do tema; ordena os cards |
| `nome` | string | nome do tema — **a chave**, imutável depois de criada |
| `coordenador` | string \| null | `null` marca o tema como **pendente** |
| `ods` | number[] | ODS vinculados, 1..17 |
| `politicas` | string[] | siglas do Anexo IV (`PNEDH`, `PNDR`, …) |
| `coordenadores` | object[] | Historico de coordenadores do tema: [{ nome, cpf, ies, ppg, situacao ('ativo'\|'substituido'), data_indicacao, data_substituicao }]. |
| `grandes_areas` | string[] | Grandes Areas do Conhecimento da CAPES a que o tema estrategico adere. O schema ja guarda ods[] e politicas[] (Anexo IV), mas a aderencia e avaliada tambem contra as Grandes Areas, que nao tem onde ser registradas. *(recomendado)* |
| `ies_participantes` | string[] | Siglas das IES/IP que atuam em cada tema estrategico. Sem isso nao ha como demonstrar a regra de composicao obrigatoria de cada tema (coordenadora + pelo menos uma associada), nem quais associadas cumprem o requisito de atuar em ao menos um tema |
| `justificativa` | string | Justificativa da escolha do tema considerando a composicao da Rede. |
| `objetivos` | string | Objetivo do Tema Estrategico — o resultado proposto para o tema. E um objeto formalmente definido no Anexo I e o primeiro item avaliado do Plano de Acao (2.1.1). |
| `ppgs` | object[] | [{ ppg, ies, nota, em_rede }] — PPGs vinculados a cada tema |
| — | — | **Consolidado:** `distribuicao_equitativa` está em `governanca`, junto com `distribuicao_equitativa_comite_gestor`. |

O progresso do tema **não** é campo: é a média do `progresso` das suas ações
em `planos`.

**Quem escreve.** Tem `match /temas/{temaId}` próprio em `firestore.rules`, e
não passa pelo match genérico, porque criar e editar não têm o mesmo dono:

| ato | quem |
|---|---|
| criar | Comitê Administrativo da **IES coordenadora** — é o desenho da rede, está na proposta que ela assinou |
| editar | quem responde pela rede (CA da coordenadora, Comitê Gestor) **ou** o Coord. de Tema **daquele** tema — nenhum deles muda o `nome` |
| apagar | Comitê Administrativo da IES coordenadora |

O tema nasce com o nome e nada mais, em Configurações → Implantação. Quem o
completa é quem o coordena — e ele só é designado depois de o tema existir.

A tela concorda com a regra, e isso é provado: `escopoDeEscrita` (`assets/db.js`)
resolve `temas` e `projetos` **antes** da regra geral, porque a geral devolve
`{ ies }` para todo Comitê Administrativo sem olhar se ele é da coordenadora.
`functions/test/escopo-tela.test.ts` trava as duas matrizes lado a lado — sem
ele, o CA de uma associada via "Editar tema" e levava permission-denied.

---

### `planos` — uma ação do plano de ação por documento

O plano de ação de cada tema. Era o array `planos[]` dentro do documento do
tema, e saiu de lá por duas razões que são a mesma:

**Permissão não se recorta por elemento de array.** O Firestore autoriza por
DOCUMENTO. Com as ações dentro do tema — que é da rede, e que seis IES
enxergam —, não havia como deixar a UFG editar a ação da UFG sem deixá-la
editar as das outras cinco. Como documento, a ação tem dono.

**Nem escrita concorrente.** Gravar um array reescreve o array inteiro: duas
IES cadastrando ação no mesmo tema ao mesmo tempo, e a segunda apaga a
primeira sem que nada reclame.

Os indicadores continuam em array — mas **dentro da ação**, que é onde o
Sistema Global os cadastra, e não no tema. Um array de uma dúzia de itens
dentro de um documento de um dono só é a forma certa; o problema nunca foi o
array, foi o documento em que ele estava.

| campo | tipo | conteúdo |
|---|---|---|
| `tema` | string | **a ligação** — casa com `temas.nome`. É por ele que a regra decide o que o Coord. de Tema escreve |
| `ies` | string | sigla da IES que executa a ação. Coordenadora e associadas cadastram ações no mesmo tema; sem isto não há como apurar quantas ações cada IES tem, nem cruzar com o orçamento por IES |
| `numero` | number | número da ação dentro do tema; ordena a lista |
| `titulo` | string | título da ação |
| `descricao` | string | descrição da ação |
| `tipo` | string | `'projeto_pesquisa'` \| `'missao_tecnica'` \| `'workshop'` \| `'processo_seletivo'` \| `'publicacao'` \| `'edital_interno'` \| `'outro'` — os mesmos sete do filtro da tela |
| `responsavel` | string | quem responde pela ação |
| `parceiro` | string \| null | parceiro estrangeiro, quando há |
| `status` | string | `'em_planejamento'` \| `'em_execucao'` \| `'concluido'` \| `'cancelado'`. Não confundir com o de `projetos`, que é outro conjunto (`planejado`/`em_andamento`/`concluido`) — a ação e o projeto são coisas diferentes, e os dois vocabulários já existiam separados |
| `progresso` | number | 0-100, autorrelato de quem executa |
| `data_inicio` | string | `'AAAA-MM-DD'` — início da execução |
| `data_fim` | string | `'AAAA-MM-DD'` — término previsto |
| `prazo` | string | `'AAAA-MM-DD'` — data-limite. O edital exige que o plano de ação contenha prazos e que o pró-reitor os monitore; sem o campo não existe atraso detectável, só progresso |
| `orcamento` | number \| null | valor previsto para a ação |
| `ods` | number[] | ODS que a ação persegue, 1..17 |
| `politicas` | string[] | siglas do Anexo IV |
| `reduz_assimetrias` | boolean | a ação tem finalidade de reduzir assimetrias regionais. É pergunta objetiva do formulário oficial e critério que a CAPES cobra |
| `justificativa_nao_execucao` | string | justificativa fundamentada para a não execução da ação ou da meta. É a alternativa formalmente prevista ao cumprimento dos 80%: ou se cumpre a meta, ou se justifica. Ver `relatorios.justificativa_nao_execucao`, que é a da REDE |
| `indicadores` | object[] | `{ nome, natureza, unidade, situacao_atual, meta_intermediaria, meta_final, valor }` — ver abaixo |

**O objeto de `indicadores[]`:**

| chave | tipo | conteúdo |
|---|---|---|
| `nome` | string | o que se mede |
| `natureza` | string | `'quantitativo'` \| `'qualitativo'`. No qualitativo a situação atual vem de lista pré-definida e as metas são texto livre — não cabem em valor/meta numéricos. Sem este campo o indicador qualitativo simplesmente não pode ser guardado |
| `unidade` | string | unidade de medida, quando quantitativo |
| `situacao_atual` | string | ponto de partida (número quando quantitativo, texto quando qualitativo) |
| `meta_intermediaria` | string | meta do meio da vigência. A avaliação intermediária cobra 80% das metas dos dois primeiros anos; sem ela não há o que aferir no meio do caminho |
| `meta_final` | string | meta ao fim da vigência |
| `valor` | number \| null | valor corrente apurado, quando quantitativo. Alimenta a barra de progresso do indicador |

**Quem escreve.** Passa pelo match genérico de `firestore.rules` e está em
`escritaAdministrativa`, então o Comitê Administrativo (de qualquer IES) e o
Comitê Gestor escrevem. A exceção em `podeEscreverNaFaixaRede` acrescenta o
Coord. de Tema, comparando `planos.tema` com o `tema_id` do vínculo dele — nas
duas pontas, o documento como está e como ficará.

Leitura é da faixa REDE: todo membro vê o plano de ação inteiro. Recortá-lo por
IES faria o cartão do tema aparecer pela metade para quem não é da IES que
cadastrou a ação, e o plano de ação é justamente o que a rede combina em
conjunto.

### `plano_acao_pei` — um PEI por IES

| campo | tipo | conteúdo |
|---|---|---|
| `ies` | string | sigla |
| `papel` | string | papel institucional |
| `status` | string | `'aprovado'` \| `'enviado'` \| `'revisao'` \| `'pendente'` |
| `data_envio` | string | ISO |
| `arquivo` | string \| null | nome do arquivo |
| `tamanho` | string \| null | ex.: `'2,4 MB'` |
| `alinhamento_pdi` | object | {comprovado: boolean, arquivo, referencia} — comprovacao do alinhamento do Plano Estrategico de Internacionalizacao com o Plano de Desenvolvimento Institucional. |
| `anuencia` | object | { de_acordo: boolean, responsavel, data }. O fluxo de submissao exige que cada associada registre o 'De acordo na proposta' antes de a coordenadora enviar a CAPES - e um ato formal por IES, com autor e data, que fica sem registro no schema. *(sugerido)* |
| `pdi_referencia` | object | { documento, vigencia_inicio, vigencia_fim, link } do PDI ao qual o PEI se articula. A definicao de PEI exige a articulacao com o Plano de Desenvolvimento Institucional; o schema so controla envio do arquivo (status, data_envio, arquivo, tamanho). *(sugerido)* |

---

### `governanca_ies` — a governanca de cada IES, um documento por ano

Responde a secao 6.2.1 do Manual do Sistema Global ("Plano estrategico e
infraestrutura para internacionalizacao"), que e' o que a CAPES efetivamente
coleta na dimensao 1 — o Anexo III do edital apenas DEFINE a dimensao, sem
trazer indicador.

Um documento por **IES e por ano**: a pergunta e' "a instituicao tem isto
hoje?", e a resposta muda. E' a serie anual que mostra uma associada saindo
de "em processo de inclusao" para "sim". `ano` ate 2025 conta no diagnostico;
de 2026 em diante, no acompanhamento.

| campo | tipo | conteúdo |
|---|---|---|
| `ies` | string | sigla da IES participante |
| `ano` | number | ano de referencia da resposta |
| `pei_publicado` | string | `'sim'` \| `'nao'` — PEI publicado e integrado ao PDI |
| `pei_arquivo` | string \| null | caminho no Storage do PDF do PEI |
| `pei_arquivo_nome_original` | string \| null | nome do arquivo como veio da maquina de quem subiu |
| `unidade_ri` | string | `'sim'` \| `'em_inclusao'` \| `'nao'` — unidade de relacoes internacionais no organograma |
| `unidade_ri_arquivo` / `unidade_ri_arquivo_id` | string / UUID \| null | caminho no Storage / FK para `arquivos` do organograma ou ato de criacao (`GovernancaIesBase` e `GovernancaIesUpdate` aceitam ambos os nomes) |
| `unidade_ri_arquivo_nome_original` | string \| null | nome original |
| `centro_linguistico` | string | `'sim'` \| `'parceria_externa'` \| `'nao'` — centro de capacitacao linguistica |
| `centro_linguistico_arquivo` / `centro_linguistico_arquivo_id` | string / UUID \| null | caminho no Storage / FK para `arquivos` do ato de criacao ou do termo de parceria |
| `centro_linguistico_arquivo_nome_original` | string \| null | nome original |
| `recursos` | string[] | tipos de estrutura marcados, entre os oito do 6.2.1: `centro_apoio`, `coil`, `plataformas`, `repositorios`, `prog_mobilidade`, `delegacoes`, `imersao`, `boas_vindas` |
| `recursos_descricao` | string \| null | descricao livre dos recursos marcados |
| `recursos_arquivo` / `recursos_arquivo_id` | string / UUID \| null | caminho no Storage / FK para `arquivos` do material comprobatorio |
| `recursos_arquivo_nome_original` | string \| null | nome original |
| `sem_recursos` | boolean | a IES declara que NAO possui recursos e infraestrutura. Diferente de `recursos: []`, que e' a ausencia de resposta |
| `ppgs_nota_5` | number \| null | quantidade de PPGs nota 5 |
| `ppgs_nota_6` | number \| null | quantidade de PPGs nota 6 |
| `ppgs_nota_7` | number \| null | quantidade de PPGs nota 7 |
| `observacoes` | string \| null | texto livre |
| `semeado_de` | string \| null | `'diagnostico'` quando o registro nasceu da rotina `semearGovernanca`, e nao foi digitado. Serve para quem abre o registro saber que as respostas em branco nao foram esquecidas: elas nao puderam ser deduzidas de um booleano do diagnostico inicial |

---

## Avaliação

### `dimensoes` — um indicador por documento

As 7 dimensões do Anexo III **não** viram documento: são taxonomia fixa no JS.
Cada documento é um indicador que pertence a uma delas.

| campo | tipo | conteúdo |
|---|---|---|
| `dim` | number | 1..7 — fora dessa faixa o documento é ignorado |
| `nome` | string | nome do indicador |
| `valor` | number | valor medido |
| `meta` | number | denominador do % da dimensão; `0` não quebra (dimensão vai a 0%) |
| `label` | string | rótulo curto |
| `ies` | string | IES a que se refere, quando aplicável |
| `ppg` | string | PPG, quando aplicável |
| `data_inicio` | string | ISO |
| `atualizado_em` | string | ISO da última medição; vazio significa "nunca preenchido" |
| `atualizado_por` | string | quem atualizou |
| `fonte_auto` | string | **de onde** veio o valor automático, não se ele é automático: `dimensoes.js` normaliza com `texto()` e imprime "Calculado a partir de: {fonte_auto}", caindo em "dados do sistema" quando vazio. Quem é automático ou manual é `tipo` |
| `tipo` | string | `'auto'` \| `'manual'` — qualquer outro valor é lido como `'manual'` |
| `unidade` | string | unidade do valor; `'R$'` formata como moeda e `'sim/não'` imprime Sim/Não em vez do número |
| `proxima` | string | ISO da próxima medição prevista |
| `observacao` | string | livre |
| `ordem` | number | opcional |
| `periodo_referencia` | string | Periodo/ano de referencia da medicao ('AAAA' ou 'AAAA-S'). O Anexo III mede EVOLUCAO ao longo da execucao, mas cada documento de dimensoes guarda um unico 'valor' corrente com 'atualizado_em' — a nova medicao sobrescreve a anterior e a serie historica se perde. |

O % de cada dimensão é `soma(valor) / soma(meta)` dos seus indicadores.

A **fila de pendências** não sai de um campo só: pendente é o indicador
`tipo: 'manual'` que nunca foi preenchido (`atualizado_em` vazio) **ou** cuja
`proxima` já passou — e `proxima` vazia conta como vencida. Indicador `'auto'`
nunca entra na fila: quem o alimenta é o sistema, não uma pessoa.

### `dimensoes_baseline` — diagnóstico inicial por IES

| campo | tipo | conteúdo |
|---|---|---|
| `ies` | string | sigla |
| `label` | string | rótulo no seletor |
| `vals` | number[] | 7 valores, um por dimensão (0-100) |
| `ordem` | number | ordem no seletor |

### `diagnostico` — uma IES por documento

| campo | tipo | conteúdo |
|---|---|---|
| `sigla` | string | sigla da IES |
| `papel` | string | `'coordenadora'` \| `'associada'` |
| `municipio` / `uf` | string | localização |
| `status` | string | `'enviado'` \| `'pendente'` |
| `data_envio` | string | ISO |
| `base` | number[7] | diagnóstico inicial, 0-100 por dimensão |
| `atual` | number[7] | estado atual, 0-100 |
| `ppgs` | object[] | `{ nome, nota, area, municipio, uf, idh_m }` — `idh_m` é o critério 3.1.2 Cada item tem `codigo_sucupira` — **chave de integração** para casar com os dados abertos da CAPES. |
| `infraestrutura` | object | `{ unidade_ri, pei, capacitacao_linguistica, parcerias_consolidadas }` |
| `ordem` | number | opcional |
| `anuencia_proposta` | object | { situacao, data, responsavel } — o "De acordo na proposta" que cada IES Associada precisa dar antes de a Coordenadora submeter a CAPES. E ato formal datado e por IES; os campos status/data_envio existentes referem-se ao envio do diagnostico, nao a anuencia. *(recomendado)* |
| `apoio_fap` | object | { fap, itens_cooperacao, possui_carta } — apoio da Fundacao de Amparo a Pesquisa do estado da IES. As missoes nacionais so podem ser custeadas pela FAP se a modalidade estiver prevista entre os itens de cooperacao pactuados; e uma condicao de elegibilidade de despesa que precisa estar registrada. *(sugerido)* |
| `cnpj` | string | CNPJ da IES participante — campo de qualificacao das partes no Termo de Adesao e requisito para qualquer instrumento de repasse. diagnostico e o cadastro de IES do sistema e so guarda sigla, municipio e uf. |
| `contrapartidas` | object[] | Contrapartidas oferecidas pela IES: {tipo, descricao, valor_estimado, comprovacao}, com os tipos das alineas a-e do item 12.1.12 (temas internacionais nas atividades letivas; paginas dos PPGs em outros idiomas; treinamento e capacitacao; acolhimento de visitantes; compartilhamento da capacitacao lin… |
| `cotutela_dupla_titulacao` | object | { ppgs_cotutela, beneficiados_cotutela, ppgs_dupla_titulacao, beneficiados_dupla_titulacao } no periodo 2017-2024. O schema nao tem nada de dupla titulacao em lugar nenhum (o enum de convenios.tipo so tem 'cotutela') e nao guarda contagem de PPGs com acordo por IES. |
| `curriculo_lingua_estrangeira` | object | { media_disciplinas, media_discentes, periodo_referencia } — media declarada dos ultimos 4 anos (ou 4 periodos letivos) de disciplinas de pos ministradas em lingua estrangeira e de discentes. |
| `dirigente_maximo` | object | { nome, cargo, email } — Reitor(a)/Dirigente Maximo(a) que representa a IES e assina o Termo de Adesao, alem do segundo signatario (Pro-Reitor de pos-graduacao e pesquisa ou equivalente). |
| `endereco_sede` | string | Endereco completo da sede da IES, campo de qualificacao das partes no Termo de Adesao. *(recomendado)* |
| `governanca_institucional` | object | Ampliacao do bloco 'infraestrutura' (hoje 4 booleanos: unidade_ri, pei, capacitacao_linguistica, parcerias_consolidadas) com o que a Dimensao 1 manda medir: normativos[] ({ titulo, tipo, data, link } — regulamentos e documentos referenciais), equipe_ri (numero de pessoas), estrutura_fisica e recurso… *(recomendado)* |
| `instrumento_repasse` | object | { tipo ('ted_simec'\|'transfere_gov'\|'auxpe'), natureza_juridica ('federal'\|'estadual'\|'privada'), termo_adesao_data, termo_adesao_arquivo, plano_trabalho_status }. O caminho do dinheiro muda por IES: federal recebe por TED no SIMEC, estadual por convenio no Transfere.Gov, projeto por AUXPE. *(recomendado)* |
| `integracao_sociedade_civil` | object | { colaboracao, impacto_relevancia_institucional, iniciativas_estrategicas } — descricao da colaboracao com entidades da sociedade civil, seu impacto, e as iniciativas com setores nao academicos, setores economicos e sociais, governos e polos de desenvolvimento. |
| `nao_possui` | object | Flags por secao do diagnostico ({ parcerias_internacionais, cotutela_dupla_titulacao, projetos_cooperacao, producao_intelectual, sociedade_civil, curriculo, mobilidade_por_continente, presenca_internacional, outras_iniciativas, recursos_infraestrutura }). *(recomendado)* |
| `natureza_juridica` | string | 'direito_publico' \| 'direito_privado'. Nao e dado decorativo: o Termo de Adesao determina que a modalidade de repasse (descentralizacao orcamentaria, transferencia voluntaria ou AUXPE) e as respectivas regras de prestacao de contas sao definidas conforme o enquadramento juridico da instituicao receb… |
| `nome_completo` | string | Razao social / nome por extenso da IES, alem da sigla. Documentos oficiais do TED e a lista de composicao das redes da CAPES usam a forma 'SIGLA - NOME COMPLETO'. O schema so tem sigla, o que basta para os cruzamentos internos mas nao para gerar peca formal. |
| `outras_iniciativas` | string | Descricao livre de outras iniciativas de internacionalizacao da IES que nao se enquadram nas demais secoes do diagnostico. *(sugerido)* |
| `outras_redes` | object[] | {rede, papel, tema, ppg} — participacao da IES em outras propostas do CAPES-Global.edu. Coordenadora pode ser associada em ate duas outras redes e associada pode estar em ate tres, sempre em temas estrategicos e com PPG diferentes. *(recomendado)* |
| `pdi` | object | { vigencia_inicio, vigencia_fim, link_ou_arquivo, eixos_alinhados[] } — a IES Associada se obriga a promover o alinhamento das acoes da Rede com o seu Plano de Desenvolvimento Institucional. plano_acao_pei cobre o PEI, nao o PDI, e nao ha referencia ao PDI em nenhuma colecao. *(recomendado)* |
| `periodos_apurados` | string[] | Os quatro periodos letivos usados na apuracao dos indicadores de internacionalizacao do curriculo/multilinguismo, com a memoria do calculo (soma dos 4 periodos dividida por 4 = media anual registrada). *(recomendado)* |
| `porte_ppgs` | number | Quantidade total de PPGs stricto sensu recomendados pela CAPES com nota >= 3 ofertados pela IES, conforme a Plataforma Sucupira no momento da submissao. NAO e o tamanho de ppgs[] (que lista so os PPGs participantes). |
| `ppgs[].conceito_quadrienal` | string | Conceito do PPG na Avaliacao Quadrienal 2021-2024 como STRING, porque o conceito pode ser 'A' - valor que nao cabe no campo 'nota' (number, 3-7) nem em comunicacao_ppgs.nota. |
| `ppgs[].em_rede` | object | Marca o PPG como 'PPG em rede' e, junto com representante_sucupira (boolean), identifica se a IES e a representante do programa perante a CAPES. *(recomendado)* |
| `ppgs[].modalidade` | string | academico \| profissional. Os profissionais com nota >= 3 contam tanto para qualificacao da coordenadora/associadas quanto para o computo geral de notas e para o porte. Sem o campo nao da para reproduzir o filtro usado no calculo do teto. *(recomendado)* |
| `ppgs[].nota_quadrienal_2021_2024` | number | Nota obtida na Avaliacao Quadrienal 2021-2024 (divulgada no inicio de 2026). E o dado que decide a elegibilidade a fomento dos PPGs nota 'A' e a permanencia dos demais; hoje nao ha onde registrar a renota sem apagar a nota do quadrienio 2017-2020 usada na inscricao. |
| `ppgs[].outros_programas_institucionais` | string[] | Outros programas em formato institucional de que o PPG seja beneficiario. O edital veda a participacao simultanea para evitar sombreamento de acoes e sobreposicao de recursos — e uma vedacao que precisa ser conferida na entrada e monitorada durante a vigencia, e nao ha campo algum para isso. |
| `ppgs[].programas_institucionais` | string[] | Outros programas da CAPES em formato institucional de que o PPG participa (ex.: PDSE, MOVE LA AMERICA). A participacao simultanea e vedada para evitar sombreamento de acoes e sobreposicao de recursos; programas de cooperacao internacional (COFECUB, PEC-PG) nao contam. |
| `ppgs[].situacao` | string | Situacao do PPG na Sucupira: em_funcionamento \| em_desativacao \| desativado. Curso em desativacao nao pode compor a proposta nem ser vinculado a tema, e nao entra no computo do porte. Sem esse campo o sistema nao consegue nem validar a composicao nem auditar o porte declarado. |
| `ppgs_em_rede` | object | Dentro de ppgs[]: em_rede (boolean), instituicao_representante (sigla da que representa o PPG perante a CAPES) e codigo_capes/Sucupira, alem do nivel (mestrado\|doutorado\|profissional). *(recomendado)* |
| `ppgs_temas` | string[] | Temas estrategicos da rede em que cada PPG tem expertise (subcampo do objeto `ppgs[]`, junto com os grupos de pesquisa vinculados). *(recomendado)* |
| `presenca_internacional` | object | { docentes, pesquisadores, pos_graduandos, tecnicos } — quantidade de estrangeiros presentes na IES/IP entre 2017 e 2024, EXCLUIDA a mobilidade internacional. |
| `projetos_cooperacao_internacional` | object | { quantidade, descricao } — projetos de cooperacao internacional na pos com pelo menos um membro de IES estrangeira e com fomento nacional e/ou internacional, 2017-2024. projetos guarda os projetos do programa (2026-2029), nao o historico declarado no diagnostico. *(recomendado)* |
| `recursos_infraestrutura` | object[] | [{ tipo_estrutura, descricao }] — lista repetivel dos recursos e infraestrutura de internacionalizacao da IES, com tipo escolhido de lista fechada e descricao livre; os tipos podem se repetir. O campo 'infraestrutura' atual e um objeto de 4 booleanos e nao comporta a lista. |
| `termo_adesao` | object | { assinado: boolean, data: 'AAAA-MM-DD', arquivo, signatario } por IES. O Termo de Adesao e documento formal obrigatorio da coordenadora e de cada associada; o schema tem controle de envio para o PEI (plano_acao_pei) e para o diagnostico (status/data_envio), mas nenhum lugar para o termo de ades… |
| `ies` | string | sigla da IES — mesmo valor de `sigla`, repetido com o nome canônico para que a regra e a consulta usem um campo só em todas as coleções. |

### `diagnostico_swot` — documento único, id `rede`

| campo | tipo | conteúdo |
|---|---|---|
| `forcas` `fraquezas` `oportunidades` `ameacas` | string | texto do SWOT consolidado |

---

## Cooperação

*(Os módulos analíticos legados `convenios`, `curriculo-internacional`, `mobilidade` e `producao-cientifica` foram unificados diretamente dentro das 7 Dimensões do Anexo III em `dimensoes/`: `cooperacao`, `curriculo`, `mobilidade` e `producao`. O Dashboard Gerencial de Cooperação Internacional em `dimensoes/cooperacao/` integra filtros globais (IES, Ano, Status, Tema Estratégico), mapa-múndi interativo D3 com alternância entre países e blocos econômicos/regiões, gráfico temporal comparativo das 6 IES, gráfico de rosca de instrumentos, painel de programas conjuntos (dupla titulação e cotutela) e tabela inferior de consulta detalhada. As tabelas suportam edição rápida via hover `.tb-btn-editar` com sincronização via PUT `/api/{rede}/{colecao}/{doc_id}`).*

### `convenios` — um convênio por documento

| campo | tipo | conteúdo |
|---|---|---|
| `titulo` | string | título do convênio |
| `instituicao` | string | instituição parceira — o parceiro principal, o que abre a linha da tabela |
| `instituicoes` | object[] | `[{ instituicao, pais }]` — quando o convênio é multilateral, uma linha por instituição com o país de cada uma. O campo `instituicao` acima guarda UMA parceira, e um convênio com quatro universidades de quatro países perdia três. Os dois convivem: convênio bilateral continua preenchendo só `instituicao`, e a tela lê o par quando ele existe. É também a única forma que sustenta derivar região e BRICS por instituição, e não por convênio. Escrito pelo campo `pares` de `form-cadastro.js`, declarado em `dimensoes-taxonomia.js` (permanece recolhido no formulário até o usuário clicar em "Acrescentar instituição"). |
| `pais` | string | país |
| `regiao` | string | `'africa'` \| `'america_norte'` \| `'america_latina_caribe'` \| `'asia'` \| `'europa'` \| `'oceania'` |
| `brics` | boolean | conta também na linha BRICS da tabela |
| `tipo` | string | Objeto do acordo: `'cotutela'` \| `'dupla_titulacao'` \| `'projeto_cooperacao'` \| `'rede_pesquisa'` \| `'pesquisa'` \| `'mobilidade_docente'` \| `'mobilidade_discente'` \| `'convenio_estagio'` \| `'outro'` (unifica cotutelas, projetos e acordos sob o mesmo instrumento) |
| `aluno_nome` | string | Nome do discente participante — obrigatório quando `tipo='cotutela'` ou `'dupla_titulacao'` |
| `fomento_origem` | string | `'nacional'` \| `'internacional'` \| `'ambos'` — perguntado quando `tipo` é `'projeto_cooperacao'` ou `'rede_pesquisa'` |
| `fomento_financiador` | string | Financiador / agência de fomento (CAPES, CNPq, DAAD, etc.) quando `tipo` é `'projeto_cooperacao'` ou `'rede_pesquisa'` |
| `titulo_projeto` | string | Título do projeto de cooperação ou da rede quando `tipo` é `'projeto_cooperacao'` ou `'rede_pesquisa'` |
| `status` | string | `'em_negociacao'` \| `'ativo'` \| `'encerrado'` \| `'suspenso'` |
| `inicio` | string | `'AAAA-MM-DD'` |
| `beneficiarios` | number | somado por região |
| `beneficiados_cotutela` | number | só quando `tipo='cotutela'` |
| `presenca_permanente` | boolean | há presença permanente na instituição parceira |
| `presenca_permanente_qtd` | number | quantas pessoas, quando `presenca_permanente` |
| `origem` | string | `'manual'` \| `'pedido'` |
| **`ordem`** | number | **obrigatório** — sem ele o documento some da lista |
| `beneficiados_dupla_titulacao` | number | Numero de beneficiados por acordo de dupla titulacao, e correspondente inclusao de 'dupla_titulacao' no enum de 'tipo'. O schema so preve cotutela (tipo='cotutela' e beneficiados_cotutela); dupla titulacao e categoria separada e obrigatoria no diagnostico. |
| `fim` | string | Data de termino da vigencia ('AAAA-MM-DD'). O schema so guarda 'inicio' e um status textual; sem data de fim nao se acompanha vencimento nem se distingue acordo vigente de acordo expirado sem alguem editar o status a mao. *(sugerido)* |
| `ies` | string | Sigla da IES brasileira detentora da parceria. Confirmei em convenios/convenios.js que o campo nao existe (o documento tem titulo, instituicao, pais, regiao, brics, tipo, status, inicio, beneficiarios...). |
| `instituicao_dados` | object | { nome_sede_campus, sigla, endereco, site } da instituicao parceira. Sao exatamente os dados que a CAPES exige para cadastrar uma IES estrangeira que nao esteja na base; o schema so guarda 'instituicao' (nome) e 'pais'. *(recomendado)* |
| `justificativa` | string | Justificativa da inclusao da instituicao como parceira estrategica da Rede naquele tema. Campo obrigatorio do formulario de parceria internacional; nao existe no schema. |
| `natureza_parceiro` | string | academico \| setor_nao_academico. A proposta exige o cadastro dos parceiros do setor nao academico (organizacoes da sociedade civil, empresas) ao lado das instituicoes estrangeiras, e eles alimentam tambem a producao de impacto na sociedade. |
| `ppg` | string | PPG da IES da rede que detem o acordo. A contagem exigida no diagnostico e de PPGs com pelo menos um acordo de cotutela/dupla titulacao — sem o PPG no convenio essa contagem nao pode ser apurada, so declarada. *(recomendado)* |
| `ppgs` | string[] | PPGs vinculados ao acordo. O indicador 2.3.2.d conta PROGRAMAS que possuem acordo de dupla titulacao e/ou cotutela — o schema so guarda o numero de beneficiados (beneficiados_cotutela), de modo que a contagem de PPGs exigida nao e derivavel. *(recomendado)* |
| `resultados` | object[] | Resultados decorrentes do acordo ({ tipo: projeto\|tecnologia\|inovacao\|extensao\|publicacao, referencia }). *(recomendado)* |
| `setor_parceiro` | string | 'academico' \| 'empresarial' \| 'governo' \| 'sociedade_civil' \| 'organismo_internacional'. A proposta deve detalhar parcerias estrategicas com setores NAO academicos e polos de desenvolvimento, e um objetivo do Programa e estimular a colaboracao com organizacoes da sociedade civil. *(recomendado)* |
| `tema` | string | Tema estrategico ao qual o parceiro esta vinculado (casa com temas.nome). |

### `mobilidade` — uma movimentação por documento

Um documento = uma pessoa, um deslocamento. Toda agregação (por região,
modalidade, vínculo, balanço IN/OUT) é calculada no render.

| campo | tipo | conteúdo |
|---|---|---|
| `sentido` | string | `'out'` (brasileiro ao exterior) \| `'in'` (estrangeiro ao Brasil) |
| `vinculo` | string | `'discente'` \| `'docente'` \| `'tecnico'` |
| `modalidade` | string | `'doutorado_sanduiche'` \| `'prof_visitante_senior'` \| `'prof_visitante_junior'` \| `'pos_doutorado'` \| `'jovem_talento'` \| `'missao'` \| `'capacitacao'` |
| `regiao` | string | `'europa'` \| `'america_latina'` \| `'brics'` \| `'africa'` \| `'asia'` \| `'america_norte'` \| `'oceania'` |
| `pais` | string | destino (OUT) ou origem (IN) |
| `ano` | number | ano de referência |
| `afastamento_autorizado` | object | {tipo (dou\|autorizacao_dirigente), numero, data_publicacao, periodo_inicio, periodo_fim, com_onus_capes}. |
| `nivel_alocacao` | string | Nivel a que a missao esta vinculada: 'comite_gestor' \| 'tema' \| 'projeto', com 'tema' e 'projeto_id' quando couber. |
| `ambito` | string | 'internacional' \| 'nacional'. O enum de sentido so cobre saida ao exterior e entrada de estrangeiro; a mobilidade NACIONAL entre IES da rede, financiavel por FAP, nao tem representacao — e os recursos de outras fontes precisam constar da planilha do relatorio anual (item 6.8). *(recomendado)* |
| `beneficiario_id` | string | Id de beneficiarios da pessoa que se deslocou. O SCHEMA diz que 'um documento = uma pessoa, um deslocamento', mas nao ha nenhum campo que identifique a pessoa. |
| `com_acordo` | boolean | Se o deslocamento ocorreu ao amparo de acordo formal (idealmente acompanhado de convenio_id apontando para convenios). O indicador exige explicitamente a quebra 'com e sem acordo', e o schema atual nao tem como produzi-la. |
| `custo` | object | Composicao financeira da missao: { passagem, auxilio_diario, seguro_saude, total }, com previsto e realizado. Sao exatamente os tres itens que o Anexo V manda somar para calcular uma missao — passagem pelo valor de mercado do destino, diaria pela Tabela II e seguro-saude de USD 90,00 por missao. |
| `custos` | object | Memoria de calculo da missao: { valor_passagem, valor_diaria_tabela, qtd_diarias, valor_diarias, seguro_saude_usd, cotacao_dolar, valor_total }. |
| `data_fim` | string | Data de termino do deslocamento. Ver justificativa de `data_inicio`: e o par que fecha a contagem de diarias, o afastamento autorizado e o teto de 180 dias do coordenador no exterior. |
| `data_inicio` | string | 'AAAA-MM-DD' (com data_fim correspondente). A missao de trabalho so e elegivel entre 7 e 20 dias, e o calculo da diaria depende das datas porque o beneficiario faz jus a MEIA diaria no primeiro e no ultimo dia. |
| `diarias` | object | {quantidade, grupo_pais (A\|B\|C\|D), valor_unitario, moeda, auxilio_deslocamento, auxilio_seguro_saude}. *(recomendado)* |
| `dias` | number | Numero de dias da missao de trabalho, entre 7 e 20. E o multiplicador do auxilio diario, com a regra de meia diaria no primeiro e no ultimo dia (10 dias = 9 diarias). |
| `finalidade` | string | Finalidade da missao de trabalho ('celebracao_parceria' \| 'visita_tecnica' \| 'visita_projeto' \| 'apresentacao_resultados'), com resultado/convenio_gerado. *(sugerido)* |
| `fonte_recurso` | string | Origem do recurso da missao: 'capes' \| 'fap' \| 'contrapartida' \| 'outro'. Regra de conformidade dura: os recursos solicitados a CAPES so podem custear missoes INTERNACIONAIS; missao nacional dentro da Rede so pode ser apoiada por FAP. |
| `formato` | string | 'presencial' \| 'virtual'. A Dimensao 5 define mobilidade incluindo explicitamente a circulacao virtual; o schema so consegue registrar o deslocamento fisico (pais + regiao) e nao distingue os dois formatos na contagem. *(recomendado)* |
| `grupo_diaria` | string | Grupo de paises do destino segundo a Tabela II do Anexo V / Portaria 132-2016: 'A' (ate USD 180), 'B' (ate USD 260), 'C' (ate USD 310) ou 'D' (ate USD 370). O valor da diaria depende exclusivamente desse grupo, e para missoes de estrangeiros ao Brasil aplica-se obrigatoriamente o Grupo B. |
| `ies` | string | Sigla da IES/IP a que o integrante da missao esta vinculado. O item 14.5 obriga a comprovar que missoes internacionais contemplaram integrantes de TODAS as instituicoes da Rede, e o criterio 3.2.1 pontua a distribuicao equitativa considerando a participacao relativa de cada instituicao. |
| `mantenedora` | string | Quem custeou a mobilidade (instituicao mantenedora / agencia). O diagnostico exige informar SOMENTE as bolsas internacionais em que a propria instituicao foi mantenedora, excluindo bolsas CAPES — filtro impossivel de aplicar sem guardar a fonte de financiamento. *(recomendado)* |
| `participante` | object | { beneficiario_id ou usuario_email, nome, papel_no_comite, data_inicio, data_fim, instituicao_destino, unidade_financiadora, contrapartida_institucional (bool) }. |
| `projeto_id` | string | Id de projetos a que a missao/mobilidade se vincula. As missoes de trabalho sao itens financiaveis DO PROJETO, so podem ocorrer dentro da vigencia dele, e a quantidade minima anual de missoes definida no instrumento de selecao condiciona o remanejamento de saldo para custeio. *(recomendado)* |
| `recebe_diaria_outra_fonte` | boolean | Declaracao de que o beneficiario nao percebe diarias da legislacao federal/estadual/municipal nem tem hospedagem, alimentacao e deslocamento urbano custeados por outra fonte para a mesma viagem — nesses casos ele NAO pode receber o auxilio diario da Capes. *(recomendado)* |
| `seguro_saude` | object | { contratado: boolean, vigencia_inicio, vigencia_fim, apolice, valor }. O seguro-saude e item financiavel da missao com exigencia de cobertura: precisa abranger TODO o periodo de permanencia no exterior. |
| `tipo_beneficio` | string | Tipo de beneficio concedido nas 'outras modalidades' de mobilidade, que sao cadastradas fora das listas fechadas de Bolsas no Exterior/no Brasil. O enum de 'modalidade' do schema e fechado e nao acomoda essas linhas. *(sugerido)* |
| `tipo_missao` | string | trabalho_internacional \| apresentacao_resultados \| comite_gestor. Sao rubricas distintas de custeio (missoes do Comite Gestor/Administrativo para viabilizacao de acordos; missoes de execucao dos projetos; missoes para apresentar resultados em congressos). |
| `tema` | string | Tema estratégico da missão — casa com `temas.nome`. **Derivado** de `projetos.tema` quando há `projeto_id`; à mão quando a missão é do Comitê Gestor. Mesma razão de `bolsas.tema`: é o que permite filtrar a consulta por tema. |
| — | — | **Consolidado:** `alocacao` virou `nivel_alocacao`, acima — é a mesma decisão de qual envelope banca a missão. |

### `curriculo_internacional` — coleção polimórfica

O campo `registro` diz o tipo do documento. Serve às Dimensões 3 (IoC) e 4
(internacionalização em casa), e é lida também pelo módulo Dimensões.

#### registro: `ies`

| campo | tipo | conteúdo |
|---|---|---|
| `sigla` | string | sigla da IES |
| `ppgs` | string[] | PPGs da IES considerados nas Dimensões 3 e 4 |

#### registro: `disciplina`

Disciplina ofertada em língua estrangeira (Dimensão 3 — IoC).

| campo | tipo | conteúdo |
|---|---|---|
| `nome` | string | nome da disciplina |
| `ppg` | string | programa que oferta |
| `ies` | string | sigla da IES |
| `idioma` | string | ingles \| espanhol \| frances \| alemao \| italiano \| portugues \| outro |
| `periodo` | string | `'AAAA-S'` — ano e semestre, ex.: 2026-1 |
| `carga_horaria` | number | horas |
| `discentes_matriculados` | number | matriculados na oferta |
| `docente_responsavel` | string | responsável |
| `modalidade` | string | presencial \| hibrida \| remota |
| `ementa_resumo` | string | resumo da ementa |

#### registro: `curso`

Curso de idioma, preparatório ou intercultural (Dimensão 4 — em casa).

| campo | tipo | conteúdo |
|---|---|---|
| `nome` | string | nome do curso |
| `tipo` | string | idioma_estrangeiro \| portugues_estrangeiros \| preparatorio \| intercultural |
| `idioma` | string | idioma do curso |
| `ies` | string | sigla da IES |
| `publico_alvo` | string[] | a quem se destina |
| `parceiro` | string | instituição parceira |
| `periodo` | string | `'AAAA-S'` |
| `status` | string | em_andamento \| concluido \| planejado |
| `vagas` | number | vagas ofertadas |
| `inscritos` | number | inscritos |
| `carga_horaria` | number | horas |
| `certificacao` | boolean | emite certificado |
| `compartilhado_rede` | boolean | aberto às demais IES da rede |
| `descricao` | string | descrição livre |

#### registro: `evento`

Evento internacional sediado pela rede (Dimensão 4).

| campo | tipo | conteúdo |
|---|---|---|
| `titulo` | string | título do evento |
| `tipo` | string | seminario \| congresso \| conferencia \| aula_magna \| coloquio \| workshop \| outro |
| `ies` | string | sigla da IES anfitriã |
| `data_inicio` | string | `'AAAA-MM-DD'` |
| `data_fim` | string | `'AAAA-MM-DD'` |
| `idiomas` | string[] | idiomas do evento |
| `publico_estimado` | number | público total |
| `publico_internacional` | number | parcela estrangeira |
| `atendidos` | number | quantas pessoas a ação de acolhimento alcançou (`registro: 'acolhimento'`). **Não é `publico_internacional`**, que é plateia de evento: somar as duas num relatório misturaria quem assistiu a uma conferência com quem foi alojado, e o edital pergunta coisas diferentes sobre cada uma. |
| `paises_representados` | string[] | países presentes |
| `parceiros` | string[] | instituições parceiras |
| `tema_vinculado` | string | tema estratégico — casa com temas.nome |
| `local` | string | local de realização |
| `transmissao_online` | boolean | houve transmissão |
| `descricao` | string | descrição livre |
| `equipe_envolvida` | object | { docentes, pos_graduandos, tecnicos } — pessoal envolvido em cada iniciativa de diversificacao do curriculo academico (registro='curso'). O schema guarda vagas e inscritos (quem recebe) mas nao quem executa, que e exatamente o que o formulario pede. |
| `registro` | string | Falta o tipo de registro 'acolhimento' (acoes de acolhimento de estrangeiros no campus: recepcao, moradia, apoio linguistico, tutoria), listado nominalmente na Dimensao 4. Os tipos atuais (ies, disciplina, curso, evento) cobrem oferta academica e eventos, nao acolhimento. *(sugerido)* |
| `seminario_anual_rede` | boolean | Marca, no registro 'evento', que aquele evento cumpre a obrigacao do seminario anual da Rede (com o ano de referencia). *(recomendado)* |
| `tema` | string | Tema estratégico do registro — casa com `temas.nome`. Consolidou `tema_vinculado`: é o mesmo dado, com o nome canônico usado por todas as coleções de escopo. |

### `presencas_internacionais` — uma pessoa estrangeira presente por documento

Anexo III **6.2.9** e indicador **2.3.2.g**: *"presença de docentes
internacionais, pesquisadores e técnicos estrangeiros na IES/IP, **exceto
mobilidade internacional**"*.

**Um registro por PESSOA, e não contagem por ano.** A conta que o edital pede é
de pessoa *distinta*: quem esteve de 2026 a 2028 conta **uma vez**, não três.
Contagem anual somaria a mesma pessoa a cada ano, e não há como desfazer isso
depois — por isso o registro é da presença, com período, e a contagem sai dele.

**O que NÃO entra aqui:** quem veio por mobilidade. Isso já está em
`mobilidade` com `sentido: 'in'` (dimensão 5), e o edital separa os dois
justamente para não somar. As opções de `natureza_vinculo` são as que não são
mobilidade.

Guarda o histórico **e** o acompanhamento: **a data classifica**. Não há
formulário separado para o diagnóstico — cadastra-se o registro com a data real
dele, e o que for de 2017 a 2025 conta no histórico, o que for de 2026 em diante
conta no acompanhamento. Assim a contagem que o edital pede é **apurada**, e não
declarada. O campo que decide está no bloco da taxonomia (`campoData`), e o
corte, em `ANO_CORTE` de `tabela.js`.

O objeto `diagnostico.presenca_internacional` continua existindo, e é a
quantidade que a IES declarou na inscrição — mas quem tiver os registros aqui
não precisa dele para chegar ao número.

**Faixa de leitura: RESTRITA** — Comitê Administrativo e Comitê Gestor. Não há
nome nem documento aqui, só o identificador institucional; ainda assim é uma
lista de pessoas identificáveis dentro da instituição, e a origem nacional de
cada uma. A LGPD trata origem racial ou étnica como dado sensível (art. 5º, II);
nacionalidade não é a mesma coisa, mas é vizinha o bastante para não ficar
aberta a toda a rede. Espelhado em `faixaRestrita()` de `firestore.rules` e em
`FAIXA_RESTRITA` de `db.js`.

| campo | tipo | conteúdo |
|---|---|---|
| `identificador` | string | matrícula ou SIAPE na IES. **Não é documento.** É o que sustenta "pessoa distinta": a mesma pessoa que sai e volta gera dois registros, e só ele os une |
| `categoria` | string | `docente` \| `pesquisador` \| `pos_graduando` \| `tecnico` — as quatro do edital |
| `pais` | string | país de origem, na grafia do IBGE (`paises.json`) |
| `ies` | string | sigla da IES onde a pessoa está |
| `natureza_vinculo` | string | `contratado` \| `pos_doc` \| `matriculado` \| `cooperacao_sem_bolsa` \| `outro`. **É a trava contra a dupla contagem**: mobilidade não é uma das opções, e quem não achar a sua provavelmente está diante de um caso da dimensão 5 |
| `inicio` | string | `'AAAA-MM-DD'` — presente desde |
| `fim` | string | `'AAAA-MM-DD'` — em branco enquanto a pessoa está |
| `observacao` | string | texto livre |

---

### `cotutelas` — um acordo de cotutela ou dupla titulação por documento

Anexo III **6.2.3**. O edital conta **programas**, e não acordos: o número de
PPGs *stricto sensu* que têm pelo menos um acordo de cotutela ou dupla
titulação, e ao lado deles o número de beneficiados. Dois acordos do mesmo PPG
contam um programa.

É por isso que `ppg` é **obrigatório** aqui e apenas recomendado em `convenios`:
sem ele a contagem que o edital pede não é apurável, só declarada — a lacuna que
este arquivo já registrava.

Coleção própria, e não filtro de `convenios`, porque as unidades de contagem são
diferentes: as três seções da dimensão 2 contam coisas distintas — acordos
(6.2.2), programas e beneficiados (6.2.3), projetos (6.2.4) —, e as relações
entre elas são n:n. Uma parceria rende várias cotutelas, e uma cotutela pode
existir sem que o acordo guarda-chuva tenha sido cadastrado. Nenhuma contagem
sai da outra, e por isso nenhuma é filtro da outra: o edital nunca pergunta
quantas cotutelas por acordo, e exigir o vínculo impediria de registrar a
cotutela real.

Guarda o histórico **e** o acompanhamento: **a data classifica**. Não há
formulário separado para o diagnóstico — cadastra-se o registro com a data real
dele, e o que for de 2017 a 2025 conta no histórico, o que for de 2026 em diante
conta no acompanhamento. Assim a contagem que o edital pede é **apurada**, e não
declarada. O campo que decide está no bloco da taxonomia (`campoData`), e o
corte, em `ANO_CORTE` de `tabela.js`.

| campo | tipo | conteúdo |
|---|---|---|
| `instituicao` | string | instituição parceira. **Obrigatório** |
| `pais` | string | país da parceira, com a lista do IBGE sugerindo. **Obrigatório** |
| `modalidade` | string | `cotutela` \| `dupla_titulacao`. **Obrigatório** |
| `ppg` | string | o programa que detém o acordo — é ele que o edital conta. **Obrigatório** |
| `beneficiados` | number | quantas pessoas o acordo beneficiou. **Opcional por definição**: no ano da assinatura costuma não haver nenhuma, e exigir o número faria alguém escrever zero como se fosse resposta |
| `inicio` | string | `'AAAA-MM-DD'` — início da vigência. **Obrigatório** |
| `fim` | string | `'AAAA-MM-DD'` — fim da vigência |
| `numero_processo` | string | SEI ou equivalente, quando houver |
| `arquivo` | string | caminho no Storage do PDF do acordo assinado — `redes/{rede}/cotutelas/arquivo-…​.pdf`, e não URL de download. Mesma regra dos demais anexos: sobrescrita e exclusão bloqueadas em `storage.rules` |
| `arquivo_nome_original` | string | o nome que o PDF tinha na máquina de quem o enviou. O caminho no bucket é anonimizado de propósito; sem este campo ninguém sabe qual documento é qual. Gravado por `subirArquivos`, em `form-cadastro.js` |

Está na **faixa da rede** (`db.js` `FAIXA_REDE` e `firestore.rules` `faixaRede`),
e não na faixa de escopo: é perfil de internacionalização da **instituição**, não
há tema da rede a que amarrá-la, e não carrega dado pessoal. Na faixa de escopo
ela seria aparada por um `tema` que o documento não tem — a consulta seria
válida, voltaria zero, e a tela diria a um Coord. de Tema que não há cotutela
nenhuma numa rede que tem.

*Fonte: Edital 13/2025, Anexo III, item 6.2.3*

---

### `projetos_cooperacao` — um projeto de cooperação internacional por documento

Anexo III, **6.2.4**: *"número de projetos de cooperação internacional na
pós-graduação (que inclua pelo menos um membro vinculado a uma IES estrangeira)
com fomento nacional e/ou internacional (…), a descrição"*.

Anexo III **6.2.4**. **Não confundir com `projetos`**, e o nome é comprido de
propósito por causa disso: `projetos` é o projeto *da Rede* dentro de um tema,
com coordenador, beneficiários e orçamento do programa; este é o projeto de
pesquisa ou extensão cadastrado no **sistema acadêmico da instituição**, que
inclua ao menos um membro vinculado a uma IES estrangeira. São centenas, e a
maioria não tem relação com tema nenhum da rede.

`projetos_internacionais` ficaria a um caractere de distância de `projetos` numa
lista — e a confusão entre os dois é justamente o que se quer evitar: este
arquivo chegou a documentar campos de 6.2.4 dentro de `projetos`. Aquele verbete
ganhou `contraparte`, `fomento[]` e `descricao` *(recomendado)* para servir a
6.2.4, e o texto do `fomento` ainda diz que "o indicador qualifica os projetos
por fomento nacional e/ou internacional". Os campos continuam válidos para o
projeto da Rede que tenha contraparte no exterior; **a contagem de 6.2.4 sai
daqui.**

| campo | tipo | conteúdo |
|---|---|---|
| `titulo` | string | título do projeto. **Obrigatório** |
| `ies` | string | sigla da IES executora. **Obrigatório** |
| `ppg` | string | o programa a que o projeto se vincula. **Obrigatório** |
| `instituicoes` | object[] | pares `{ instituicao, pais }` — as parceiras no exterior. **Obrigatório, ao menos uma**: é o que qualifica o projeto como de cooperação internacional. Lista, e não campo único, porque a exigência é "pelo menos um membro vinculado a uma IES estrangeira" e o projeto costuma ter mais de uma; é do `pais` de cada uma que sai a região |
| `inicio` | string | `'AAAA-MM-DD'`. **Obrigatório** |
| `fim` | string | `'AAAA-MM-DD'` |
| `fomento_origem` | string | `nacional` \| `internacional` \| `ambos`. **Obrigatório** |
| `fomento_financiador` | string | quem financia — CAPES, CNPq, Horizon Europe, DAAD… |
| `descricao` | string | o que o projeto investiga. **Obrigatório** — o edital pede a descrição |
| `numero_academico` | string | número no SIGAA, SIPAC ou equivalente, para reencontrar o registro na origem |

Mesma faixa de `cotutelas`, e pela mesma razão.

*Fonte: Edital 13/2025, Anexo III, item 6.2.4*

---

### `setor_nao_academico` — uma parceria ou ação com setor não acadêmico por documento

É a única das 7 dimensões do Anexo III sem lastro documental no schema. Não cabia em `convenios`, que é modelada como convênio **internacional** (país, região e BRICS como eixos), enquanto o setor não acadêmico inclui organizações brasileiras e polos de desenvolvimento do país.

| campo | tipo | conteúdo |
|---|---|---|
| `nome_organizacao` | string | nome do parceiro |
| `tipo_parceiro` | string | `empresa` \| `governo` \| `orgao_publico` \| `sociedade_civil` \| `polo_desenvolvimento` \| `instituicao_cultural` \| `organismo_internacional` |
| `pais` | string | país — pode ser Brasil |
| `ies` | string | sigla da IES envolvida |
| `tema` | string | casa com `temas.nome` |
| `justificativa` | string | por que a parceria existe |
| `foco` | string | `ensino` \| `pesquisa` \| `extensao` \| `inovacao` \| `empreendedorismo` \| `economia_criativa` \| `sustentabilidade` |
| `numero_processo` | string | número do processo (SEI ou equivalente) que instrui a parceria, quando houver. **Opcional por definição**: o Anexo III 6.2.6 pede "iniciativa estratégica", e iniciativa não exige processo aberto. |
| `arquivo` | string | caminho no Storage do PDF do acordo assinado — `redes/{rede}/setor_nao_academico/arquivo-…​.pdf`, e não URL de download: a leitura passa pela regra do bucket, que só libera membro ativo da rede. Sobrescrita e exclusão bloqueadas em `storage.rules`; acordo substituído entra como registro novo. Também opcional — parceria sem instrumento assinado é caso normal. |
| `arquivo_nome_original` | string | o nome que o PDF tinha na máquina de quem o enviou. O caminho no bucket é anonimizado de propósito (nome de objeto aparece em URL e em log), então sem este campo ninguém sabe qual documento é qual. Gravado por `subirArquivos`, em `form-cadastro.js`, para todo campo `tipo: 'arquivo'`. |
| `objeto` | string | texto livre — o que a parceria faz, na prática. Distinto de `foco` (lista fechada, sete gavetas) e de `justificativa` (por que ela existe): o objeto é a frase que o avaliador lê, e o Anexo III 6.2.6 pede "iniciativas estratégicas", não uma categoria. |
| `inicio` | string | `'AAAA-MM-DD'` — início da parceria |
| `fim` | string | `'AAAA-MM-DD'` — fim da parceria. **Substitui o `periodo: { inicio, fim }`** que este verbete declarava e que nenhum código jamais escreveu: `convenios` já modela a vigência em dois campos rasos, e duas formas para a mesma coisa fariam a varredura de prazos perguntar duas vezes. É dele que saem os dois avisos de `notificarPrazos` — renovação a 120 dias do fim, e resultado por registrar depois dele. |
| `resultado` | string | o que a colaboração produziu. **É o que a dimensão 7 é avaliada por ter** — "serão considerados os resultados dessas colaborações" (Anexo III, 6.2.6). Opcional enquanto a parceria corre, obrigatório depois de `fim` (ver `obrigatorioApos` em `form-cadastro.js`); a cobrança de fora é o aviso diário de `notificarPrazos`, e não a regra do Firestore — travar ali impediria de editar qualquer outro campo do registro que se quer que alguém abra e complete. |
| `destaque_impacto` | boolean | marca os casos de impacto a relatar |
| `evidencia` | string | comprovação |
| `situacao` | string | `prospeccao` \| `ativa` \| `encerrada` |

*Fonte: Edital 13/2025, Anexo III, Dimensão 7; Anexo II, itens 2.3.2.i e 2.4.2*

---

## Produção e pessoas

### `producao_cientifica` — uma publicação por documento

| campo | tipo | conteúdo |
|---|---|---|
| `titulo` | string | título |
| `tipo` | string | `'artigo'` \| `'capitulo'` \| `'anais'` \| `'livro'` \| `'tecnica'` |
| `status` | string | `'validado'` \| `'pendente'` \| `'contestado'` |
| `tema` | string | nome do tema — casa com `temas.nome`; popula o filtro |
| `projeto_id` / `projeto_nome` | string | projeto vinculado |
| `autores` | object[] | `{ nome, ies, beneficiario }` |
| `periodico` `volume` `doi` `fonte` | string | metadados |
| `data` | string | `'AAAA-MM'` — ordena o feed (desc) |
| `cita_capes` | string | `'cita'` \| `'nao_cita'` \| `'indefinida'` — Portaria 206/2018 |
| `coautoria` | string | `'internacional'` \| `'nacional'` \| `'individual'` |
| `ods` | number[] | 1..17 |
| `validado_por` `validado_em` `contestado_por` `contestado_motivo` | string | trilha de validação |
| `acesso_aberto` | boolean | Indica se o artigo foi publicado em revista de acesso aberto, que a norma estabelece como forma preferencial para a producao resultante dos projetos apoiados. E dado de acompanhamento que a rede tera de reportar, mas o texto diz 'preferencialmente' e nao cria obrigacao absoluta. *(sugerido)* |
| `categoria_indicacao` | string | significativa \| impacto_sociedade, com o parceiro do setor nao academico quando for impacto_sociedade. A producao de impacto na sociedade e uma cota separada (1 adicional por tema, apresentada por IES) e por isso nao pode ser confundida com as 3 producoes significativas. |
| `descricao` | string | Descricao da producao intelectual. Campo do formulario de cadastro de producao; o schema so tem metadados bibliograficos (periodico, volume, doi, fonte). |
| `destaque_impacto_sociedade` | boolean | Marca a producao como uma das ate 3 producoes por IES de destaque de impacto na sociedade envolvendo parceria com setor nao academico. Essas producoes tem cota propria, separada do limite geral por tema — sem a marcacao nao ha como controlar as duas cotas. |
| `fomentadora` | string | Agencia/entidade fomentadora da producao intelectual. Campo do formulario; 'fonte' no schema e a base bibliografica (Scopus etc.), nao o financiador. |
| `ies` | string | IES da rede a que a producao e atribuida (a que a cadastrou). Regra de calculo dura: no maximo 50% das producoes podem ser da coordenadora, todas as participantes precisam estar representadas, e o limite e de 3 producoes por tema por instituicao. |
| `ies_indicante` | string | Sigla da IES que indicou a producao (distinta das IES dos autores). As cotas sao por IES indicante e por tema: ate 3 producoes por IES por tema, teto de 60/75/90 por rede conforme o numero de IES, no maximo 50% oriundas da coordenadora e todas as instituicoes obrigatoriamente representadas. |
| `impactos_obtidos_esperados` | string | Impactos obtidos ou esperados da producao. Campo obrigatorio do formulario, sem equivalente no schema. |
| `indicada_merito` | boolean | Marca a publicacao como uma das producoes de destaque indicadas pela Rede (ate 3 por tema, teto por porte da Rede, maximo 50% da IES coordenadora, todas as instituicoes representadas). Sem essa marcacao a colecao e um acervo indistinto e as cotas do item 2.4.1 nao podem ser verificadas. *(recomendado)* |
| `numero_processo_capes` | string | Numero do processo Capes que a citacao de agradecimento tem de mencionar quando a producao decorre de PROJETO (redacao diferente da do Codigo 001): 'no ambito do Programa (NOME), processo nº {nº do processo}'. *(recomendado)* |
| `propriedade_intelectual` | object | { tipo: 'patente'\|'registro_software'\|'cultivar'\|'desenho_industrial'\|'outro', numero_deposito, data_deposito, titulares[], vantagens_auferidas, comunicado_capes_em } — coordenador e bolsista sao obrigados a comunicar a CAPES e prestar informacoes sobre descoberta, invencao, inovacao tecnologica ou… *(recomendado)* |
| `registrado_em` | timestamp | Data/hora do cadastro da publicacao no sistema. Regra de corte explicita: quando a Rede excede o limite de producoes, a selecao e feita pela ORDEM DE REGISTRO. O schema so tem 'data' ('AAAA-MM', mes da publicacao) e nenhum carimbo de criacao — confirmado no codigo, que nao le criado_em/ordem. |
| `resultados_obtidos_esperados` | string | Resultados obtidos ou esperados da producao. Campo obrigatorio do formulario, sem equivalente no schema. |
| `subtipo` | string | Subtipo da producao dentro do tipo escolhido. A taxonomia da CAPES e Tipo (Artistico-cultural, Bibliografica, Tecnica, Trabalho de conclusao) x Subtipo; o enum atual de 'tipo' (artigo\|capitulo\|anais\|livro\|tecnica) mistura os dois niveis e nao cobre Artistico-cultural nem Trabalho de conclusao. |
| `veiculo_internacional` | boolean | Se o veiculo (periodico, anais, editora) e internacional. A Dimensao 6 conta producao 'em veiculos internacionais OU em coautoria com estrangeiros'; o schema so tem coautoria ('internacional'\|'nacional'\|'individual'), o que deixa fora o artigo publicado em veiculo internacional sem coautor estrangei… |

**Metadados do export Scopus.** As 45 colunas do CSV são aceitas; as que têm equivalente acima (Title→`titulo`, DOI→`doi`, Source title→`periodico`, Year→`data`, Document Type→`tipo`, Source→`fonte`) não se repetem aqui.

| campo | tipo | conteúdo |
|---|---|---|
| `authors_raw` | string | Coluna `Authors` — sobrenome e iniciais, como o Scopus exporta |
| `author_full_names` | string | Coluna `Author full names` — nome completo com o id do autor |
| `author_ids` | string | Coluna `Author(s) ID` — ids Scopus separados por `;` |
| `issue` | string | Fascículo |
| `art_no` | string | Número do artigo |
| `page_start` | string | Página inicial |
| `page_end` | string | Página final |
| `cited_by` | number | Citações registradas na base |
| `link` | string | URL do registro no Scopus |
| `affiliations` | string | Afiliações — a última parte de cada bloco é o país; é daí que sai `coautoria` |
| `authors_with_affiliations` | string | Autor a autor, com a respectiva afiliação |
| `abstract` | string | Resumo |
| `author_keywords` | string[] | Palavras-chave do autor |
| `index_keywords` | string[] | Termos de indexação da base |
| `molecular_sequence_numbers` | string | Sequências moleculares citadas |
| `chemicals_cas` | string | Substâncias e números CAS |
| `tradenames` | string | Nomes comerciais citados |
| `manufacturers` | string | Fabricantes citados |
| `funding_details` | string | Agências de fomento — é daqui que se deduz `cita_capes` |
| `funding_texts` | string | Texto de agradecimento extraído do PDF |
| `references` | string | Lista de referências |
| `correspondence_address` | string | Autor de correspondência |
| `editors` | string | Editores |
| `publisher` | string | Editora |
| `sponsors` | string | Patrocinadores do evento |
| `conference_name` | string | Nome do evento — só em `conference paper` |
| `conference_date` | string | Data do evento |
| `conference_location` | string | Local do evento |
| `conference_code` | string | Código do evento |
| `issn` | string | ISSN do periódico |
| `isbn` | string | ISBN |
| `coden` | string | CODEN |
| `pubmed_id` | string | PMID |
| `language` | string | Idioma do documento |
| `abbreviated_source_title` | string | Título abreviado do periódico |
| `document_type` | string | Tipo bruto do Scopus (`Article`, `Conference paper`…) — `tipo` é o enum derivado dele |
| `publication_stage` | string | `Final` \| `Article in Press` |
| `open_access` | string | Situação de acesso aberto como o Scopus reporta (gold, green, hybrid) |
| `eid` | string | Identificador Scopus — **chave natural**, usado como id do documento na importação |

### `beneficiarios` — uma pessoa por documento

**Só pessoa e currículo.** Vínculo com projeto vive em `projetos`; bolsa
vive em `bolsas`. O `id` do documento é a chave que as outras duas
coleções referenciam — mantenha-o estável.

| campo | tipo | conteúdo |
|---|---|---|
| `nome` | string | nome completo |
| `vinculo` | string | `'docente'` \| `'discente'` \| `'tecnico'` \| `'externo'` — relação com a IES |
| `ies` | string | sigla da instituição |
| `ppg` | string | programa de pós-graduação a que pertence |
| `genero` | string | `'masculino'` \| `'feminino'` \| `'outro'` \| `'nao_informado'` |
| `pcd` | null \| string | `'fisica'` \| `'visual'` \| `'auditiva'` \| `'intelectual'` \| `'multipla'` |
| `faixa_socioeconomica` | string | `'A'` \| `'B'` \| `'C'` \| `'D-E'` |
| `licenca_maternidade` | null \| object | `{ inicio: 'AAAA-MM-DD', fim: 'AAAA-MM-DD' }` |
| `ordem` | number | opcional |
| `adimplencia` | object | {sem_restricao_cadin, sem_restricao_divida_ativa, quite_obrigacoes_eleitorais, quite_obrigacoes_militares, data_verificacao}. *(recomendado)* Consolidou `regularidade` e `inadimplente`, que descreviam a mesma situação com menos campos. |
| `aposentado` | boolean | { aposentado (bool), integra_corpo_docente_ppg (bool), afastamento_formal_arquivo, afastamento_inicio, afastamento_fim }. |
| `autorizacoes` | object | { uso_dados_parceiros_internacionais, uso_imagem_voz, consulta_bases_publicas_dec_9094, data, base_legal } — os termos condicionam o compartilhamento de dados cadastrais com parceiros internacionais e o uso de imagem/voz a autorizacao expressa do outorgado, e os Termos de Adesao impoem observancia d… *(recomendado)* |
| `bolsas_anteriores` | object[] | Historico de bolsas anteriores de agencia publica, para conferir intersticio e vedacao de repeticao: [{ agencia, modalidade, natureza, pais, data_inicio, data_fim }]. |
| `categoria_docente` | string | permanente \| colaborador \| visitante. O docente colaborador so e beneficiario elegivel se tiver vinculo empregaticio formal com a IES participante E estiver vinculado ao PPG participante; o campo vinculo atual ('docente') nao distingue permanente de colaborador, que e exatamente a distincao que o FA… *(recomendado)* |
| `consentimento_lgpd` | object | {base_legal, data, finalidade} para os dados pessoais sensiveis coletados (pcd, faixa socioeconomica, licenca maternidade e a raca/cor proposta acima). *(sugerido)* |
| `cpf` | string | CPF do outorgado (ou documento de identificacao estrangeiro, quando nao houver CPF). E o identificador usado no termo de outorga, na assinatura e nas consultas de regularidade (CADIN/Divida Ativa). Consolidou `documento_identificacao`: `cpf` e `passaporte` são campos explícitos, um por documento real. |
| `data_nascimento` | string | Data de nascimento ('AAAA-MM-DD'). Requisito de elegibilidade declarado no termo de bolsa (maioridade). Sem a data nao ha como comprovar o atendimento ao requisito no momento da concessao. |
| `data_titulacao_doutorado` | string | Data de obtencao do titulo de doutor (e `titulacao_maxima`). E o dado de que dependem varias regras de elegibilidade puramente aritmeticas: Prof. Visitante Junior ate 10 anos de doutoramento, Senior mais de 10, Pos-doutorado menos de 8, Catedra ao menos 15, proponente de projeto ao menos 5 anos. Consolidou `data_titulo_doutorado`, que era o mesmo dado com outro nome. |
| `email` | string | E-mail do beneficiario, que a norma trata como domicilio eletronico para intimacao e notificacao administrativa. Mudanca precisa ser comunicada em ate 2 dias uteis (10 dias em outro dispositivo), durante a bolsa E durante o intersticio. |
| `endereco_brasil` | string | Enderecos residencial e profissional no Brasil: {logradouro, numero, complemento, cidade, uf, cep, tipo: residencial\|profissional, atualizado_em}. |
| `instituicao_exterior` | string | Instituicao estrangeira de vinculo do beneficiario (e pais). Exigida para o Doutorado Sanduiche no Brasil ('vinculados a IES estrangeira') e para o Professor Visitante no Brasil ('residentes e vinculados a Instituicoes no exterior'). *(recomendado)* |
| `instituicao_origem` | object | { nome, pais, nivel_curso: 'mestrado'\|'doutorado', matricula_regular: boolean, graduacao_concluida: boolean } — para o bolsista estrangeiro no Brasil (Anexo XII) a elegibilidade depende de residir fora do Brasil, ser aluno regular de IES estrangeira em nivel de mestrado/doutorado e ter graduacao con… |
| `nacionalidade` | string | Nacionalidade do outorgado, campo do cabecalho de todos os termos de outorga. Alem de identificar, e o que sustenta o requisito de elegibilidade do coordenador (brasileiro nato/naturalizado ou estrangeiro com visto permanente) e separa bolsista brasileiro (Anexo XI) de estrangeiro no Brasil (Anexo X… |
| `orcid_id` | string | Identificador ORCiD (e `lattes_id`/URL) como STRING, nao boolean. O schema atual guarda so um booleano de pendencia; a norma exige o identificador em si na inscricao da proposta e o Lattes/ORCiD ATUALIZADOS na prestacao de contas do intersticio e do pedido de permanencia. Substituiu o booleano `orcid`: guardar o identificador serve de chave de integração e ainda responde "tem ou não tem". |
| `pais_residencia` | string | Pais de residencia e instituicao de vinculo no exterior do beneficiario. As modalidades Professor Visitante no Brasil, Jovem Talento, Pos-doutorado e Doutorado Sanduiche no Brasil sao restritas a 'residentes no exterior com destino ao Brasil', e o pagamento e feito diretamente pela CAPES ao estrange… |
| `passaporte` | string | Numero do passaporte, exigido no termo quando o outorgado e estrangeiro. Obrigatorio para todo beneficiario do Anexo XII (estrangeiro no Brasil) e para coordenador estrangeiro com visto permanente. Nao existe nenhum campo de documento no schema. |
| `procurador` | object | {nome, cpf, telefone, endereco, cidade, uf, cep, email, data_procuracao}. Instituir procurador por escritura publica e obrigacao expressa do bolsista no exterior, e o Anexo II da Portaria e um formulario com exatamente esses campos para outorgante e outorgado. |
| `proficiencia` | object[] | {idioma, exame, nivel_resultado, data, validade}. A comprovacao de proficiencia e requisito obrigatorio de varias modalidades e o coordenador do projeto responde por respeitar 'as exigencias relativas a proficiencia em lingua estrangeira' ao selecionar bolsistas. *(recomendado)* |
| `raca_cor` | string | Origem etnica / raca-cor autodeclarada. O edital lista explicitamente 'origens etnicas' entre as dimensoes de diversidade que a proposta deve analisar, e inclusao/reducao de assimetrias vale 25 dos 100 pontos da analise de merito. |
| `regime_vinculo` | string | Regime do vinculo empregaticio com a IES: 'efetivo_permanente'\|'substituto'\|'visitante'\|'voluntario'\|'temporario'\|'aposentado'. Consolidou `vinculo_empregaticio`; a condição de aposentado fica no campo `aposentado`. |
| `servidor_publico` | string | Esfera do vinculo como servidor publico (federal \| estadual \| municipal \| nao). Servidor publico federal precisa de ato autodeclaratorio e de autorizacao de afastamento do pais PUBLICADA NO DOU antes de sair; estaduais e municipais tem exigencias equivalentes. *(recomendado)* |
| `situacao_academica` | object | { nivel ('mestrado'\|'doutorado'), matricula, data_matricula, creditos_integralizados, exame_qualificacao_em, periodos_letivos_cursados, data_prevista_conclusao }. |
| `lattes_id` | string | **Chave de integração.** ID Lattes (16 dígitos) do currículo. Substitui o booleano `lattes`: sem o identificador não há como consultar a Plataforma Lattes por programa. |
| `codigo_sucupira_ppg` | string | **Chave de integração.** Código do PPG na Plataforma Sucupira. `ppg` guarda o nome, que muda de grafia entre bases; o código é estável e é por ele que se cruza com os dados abertos da CAPES. |
| `cadastro_completo` | boolean | **false** enquanto o titular não revisou a ficha. É o que faz o lembrete semanal parar de chegar, e o que a tela `/meus-dados` grava ao salvar. |
| `origem` | string | `'pedido'` quando a ficha nasceu de um pedido — hoje a única porta de entrada. |
| `criado_por_pedido` | string | id do pedido que criou a ficha. |

### `projetos` — um projeto por documento

Guarda quem participa de cada projeto. A relação pessoa↔projeto mora aqui, e
não em `beneficiarios`: um projeto tem muitos beneficiários e uma pessoa
pode estar em mais de um.

| campo | tipo | conteúdo |
|---|---|---|
| `nome` | string | nome do projeto |
| `beneficiarios` | string[] | **ids de `beneficiarios`** — quem participa |
| `tema` | string | tema estratégico — casa com `temas.nome` |
| `plano_id` | string \| null | **id de `planos`** — a ação do plano de ação que este projeto executa. Opcional: nem todo projeto nasce de uma ação já cadastrada, e exigi-lo travaria a implantação, que cadastra o projeto antes de o tema estar completo. Não é chave de escopo — quem apara a permissão continua sendo `tema` e `projeto_id` |
| `ies` | string | sigla da IES executora |
| `status` | string | `'planejado'` \| `'em_andamento'` \| `'concluido'` |
| `data_inicio` | string | `'AAAA-MM-DD'` |
| `data_fim` | string | `'AAAA-MM-DD'` |
| `ordem` | number | opcional |
| `afastamentos_coordenador` | object[] | [{ inicio, fim, pais, dias }]. O coordenador de projeto nao pode se afastar ao exterior por mais de 180 dias, consecutivos OU intercalados, durante toda a vigencia do projeto. Como a contagem e cumulativa e intercalada, so e verificavel se cada afastamento estiver registrado com datas. |
| `auxilio` | object | {numero_processo, numero_auxpe, vigencia_inicio, vigencia_fim, extrato_dou, data_publicacao_dou}. A vigencia do AUXILIO FINANCEIRO e publicada em extrato no DOU e nao coincide necessariamente com data_inicio/data_fim do projeto; a Capes nao ressarce despesa realizada fora dessa vigencia. Consolidou `auxpe_numero` e `numero_processo`, que repetiam chaves deste objeto. |
| `contraparte` | object | {instituicao_principal_exterior, instituicoes_associadas_exterior[], coordenador_exterior, pais, agencia_financiadora_estrangeira} e tambem `instituicoes_associadas_brasil[]`. Consolidou `parceiro_internacional` e `parceiros_estrangeiros`. |
| `coordenador_id` | string | Id de beneficiarios do coordenador outorgado. Hoje 'coordenador' e texto livre, e duas regras do termo dependem de IDENTIDADE, nao de nome: a vedacao de coordenar simultaneamente mais de um projeto no mesmo programa, e a vedacao de indicar a si proprio, conjuge, dependente ou parente ate 3 grau… *(recomendado)* Consolidou o nome solto e o objeto `coordenador_dados`: nome, CPF, IES e PPG vêm do documento referenciado. |
| `descricao` | string | Descricao do projeto de pesquisa. O FAQ lista literalmente os campos do cadastro de projeto na plataforma: Titulo, Vigencia e Descricao. Titulo e vigencia existem (nome, data_inicio, data_fim); a descricao nao. *(recomendado)* |
| `evento_coordenacao` | object[] | [{ tipo: 'falecimento'\|'incapacidade_legal'\|'afastamento_involuntario'\|'substituicao', data_fato, comunicado_capes_em (prazo maximo 15 dias corridos), novo_responsavel_id, anuencia_capes, representante_designado_prestacao, saldo_remanescente, devolvido_em }] — obrigacao da IES com prazo fatal de 15… |
| `fomento` | object[] | { financiador, origem: 'nacional'\|'internacional', valor } — fontes de financiamento do projeto. O indicador qualifica os projetos por fomento nacional e/ou internacional e o schema nao guarda financiador algum (orcamento e orcamento do programa por tema/IES, nao fomento externo do projeto). *(recomendado)* |
| `ppgs` | string[] | PPGs vinculados ao projeto. Os recursos do tema podem ser usados em todas as atividades, grupos de pesquisa e PPGs vinculados ao tema, e o proprio formulario adverte que projeto de cooperacao internacional tem de ter vinculo com a pos-graduacao. *(recomendado)* |
| `prestacao_contas` | object[] | {ano_vigencia, data_limite, data_envio, status, sistema (SIPREC), inadimplente}. A prestacao de contas dos recursos e ANUAL, com prazo de ate 60 dias apos o fim de cada ano de vigencia do auxilio, e a nao prestacao na data marca o coordenador como inadimplente e abre processo com risco de Tomada de… |
| `relatorios` | object[] | {tipo (parcial\|final), data_limite, data_envio, status, parecer_ad_hoc}. O coordenador e obrigado a submeter relatorio parcial (com justificativa e planejamento da 2ª etapa, prazo fixado na documentacao de concessao) e relatorio final ate 30 dias apos o encerramento da vigencia; parecer insatisfator… |

### `bolsas` — uma bolsa por documento

Uma linha por concessão. A mesma pessoa pode ter várias bolsas ao longo do
tempo, e é por isso que isto não é campo de `beneficiarios`.

| campo | tipo | conteúdo |
|---|---|---|
| `beneficiario_id` | string | **id de `beneficiarios`** — quem recebe |
| `tipo` | string | modalidade (ex.: Doutorado Sanduíche, Pós-doc, Iniciação Científica) |
| `data_inicio` | string | `'AAAA-MM-DD'` |
| `data_fim` | string | `'AAAA-MM-DD'` — vazio enquanto vigente sem prazo definido |
| `beneficiario_nome` | string | opcional, desnormalizado só para leitura no console |
| `agencia` | string | opcional — CAPES, CNPq, FAPEG… |
| `valor_mensal` | number | opcional |
| `adicional_cidade_alto_custo` | boolean | Marca se a bolsa no exterior faz jus ao adicional de cidade de alto custo. O Anexo VI dimensiona o orcamento supondo que 70% das bolsas terao esse adicional, entao a diferenca entre o previsto e o efetivamente concedido so e apuravel se cada bolsa registrar se recebeu ou nao o adicional. *(recomendado)* |
| `ambito` | string | 'comite_gestor' \| 'tema' \| 'projeto', mais tema (nome) ou projeto_id conforme o caso. O edital distribui as bolsas por esses tres ambitos e exige distribuicao equitativa dos beneficios relacionados aos temas estrategicos, contemplando integrantes de todas as instituicoes participantes NAQUELE tema |
| `auxilios` | object[] | [{ tipo: 'bolsa'\|'assistente_ensino'\|'assistente_pesquisa'\|'bolsa_estagio'\|'outro', fonte_pagadora, esfera: 'federal'\|'outra', nivel, valor, inicio, fim, comunicado_capes_em, suspensa_em }] — o termo veda acumulo com outras bolsas de mesmo nivel financiadas com recursos publicos federais, obriga a s… |
| `beneficios` | object | Decomposicao do valor da bolsa: { mensalidade, adicional_cidade_alto_custo, auxilio_deslocamento, auxilio_instalacao, seguro_saude }. |
| `data_chegada_destino` | string | Data efetiva de chegada ao pais de destino ('AAAA-MM-DD'), mais data_partida. Dispara dois calculos de prazo previstos no termo: (a) 30 dias corridos da chegada para enviar a apolice de seguro-saude, sob pena de suspensao do pagamento; (b) perda do auxilio deslocamento e do auxilio instalacao se a v… Consolidou `data_chegada_exterior`; serve também para o estrangeiro que chega ao Brasil (Anexo XII). |
| `data_prevista_defesa` | string | Data prevista para a defesa da tese/dissertacao no Brasil. Regra de calculo direta: bolsista de Doutorado Sanduiche tem de retornar com no minimo 6 meses de antecedencia dessa data, e o de Mestrado Sanduiche com 4 meses. Sem a data prevista, a rede nao consegue validar a data_fim da bolsa. |
| `data_primeira_matricula` | string | Data da primeira matricula do bolsista no curso (mestrado/doutorado/graduacao) no Brasil ou no exterior. O teto de meses de bolsa NAO conta a partir de data_inicio da bolsa, e sim da primeira matricula no curso — sem esse campo o sistema nao consegue saber se a concessao estoura o limite legal. |
| `data_retorno_brasil` | string | Data de chegada de volta ao Brasil (bolsa exterior) ou ao pais de origem (estrangeiro no Brasil). |
| `declaracao_nao_parentesco` | object | { declarado_em, declarante, coordenador_projeto_id, equipe_selecao_verificada: boolean, arquivo } — a indicacao de bolsista exige comprovar ausencia de parentesco ate 3 grau com o coordenador do projeto e com qualquer membro da equipe de selecao (Decreto 7.203/2010 e Sumula Vinculante 13). |
| `declaracoes_fluencia` | object[] | [{ emissor_papel: 'orientador_brasil'\|'coorientador_exterior'\|'supervisor_capacitacao', emissor_nome, instituicao, data, arquivo, idioma_documento, link_verificacao, codigo_verificador }]. |
| `dependentes` | object[] | {tipo (conjuge\|companheiro\|filho\|enteado), nome, data_nascimento, data_chegada_exterior, data_retorno, comprovante}. |
| `destino` | string | Indica se a concessao segue a tabela do Anexo VI (bolsa no exterior) ou a do Anexo VII (bolsa no Brasil, para residente no exterior). Valores: 'exterior' \| 'brasil' |
| `documentos` | object[] | Documentos comprobatorios exigidos na inscricao/indicacao, por modalidade: [{ tipo ('carta_aceite'\|'fluencia_exterior'\|'fluencia_brasil'\|'fluencia_supervisor'\|'comprovante_aperfeicoamento'\|'termo_outorga'), arquivo, data, assinante, instituicao, idioma, link_verificacao, codigo_verificador }]. |
| `edital_interno_id` | string | Id do processo seletivo interno que originou a concessao. A selecao de bolsistas tem de ser feita por edital com ampla divulgacao e a concessao precisa ser rastreavel ate ele. Consolidou `selecao_id`. |
| `encerramento` | object | { tipo: 'conclusao'\|'conclusao_antecipada'\|'interrupcao'\|'desistencia'\|'suspensao'\|'cancelamento'\|'resolucao'\|'substituicao', data_fato, motivo, justificativa_enviada_em (prazo de 30 dias corridos), comprovante_arquivo, bolsa_substituida_id, acolhida_capes } — evento, nao status derivavel de datas:… |
| `entregaveis_previstos` | object[] | [{ descricao, tipo: 'tese'\|'dissertacao'\|'artigo'\|'produto'\|'patente'\|'peca_artistica'\|'outro', prazo, entregue_em, arquivo/producao_id }] — o bolsista se obriga a entregar os resultados previstos na proposta de candidatura, e a finalizacao da concessao depende da execucao completa das atividades pr… *(recomendado)* |
| `exercicio` | number | Exercicio financeiro (ano) ao qual a bolsa/mensalidade esta alocada. O remanejamento de bolsas e custeio entre exercicios e proibido, logo a execucao precisa ser fechada por ano. data_inicio/data_fim nao resolvem: uma bolsa de 9 meses atravessa dois exercicios e precisa ser rateada. Consolidou `ano_cota`. |
| `idioma_atividades` | string | Lingua estrangeira em que o bolsista vai atuar no destino - e o campo preenchido no corpo das tres declaracoes de fluencia. |
| `ies_anfitria` | string | Sigla da IES/IP da Rede que recebe ou indica o bolsista. Para as bolsas do Anexo VII o beneficiario e residente no exterior — o campo 'ies' de beneficiarios descreve o vinculo da pessoa, nao a instituicao da Rede que ficou com a cota. *(recomendado)* |
| `instituicao_destino` | string | {nome, pais, cidade_campus, alto_custo}. O adicional localidade e determinado pelo endereco do CAMPUS onde o bolsista efetivamente atua (nao pela residencia, nem pela cidade da pesquisa de campo), e mudanca de campus precisa ser comunicada e reanalisada. Consolidou `instituicao_anfitria`. Não confundir com `ies_anfitria`, que é a IES **da rede** que indica o bolsista. |
| `interacoes_previas_coorientador` | string[] | Lista das interacoes previas que o coorientador no exterior precisa declarar: 'reunioes_trabalho_pesquisa', 'entrevista', 'outros' (com descricao livre). E o unico lastro factual da declaracao de fluencia do exterior - o modelo pede que sejam marcadas explicitamente. *(recomendado)* |
| `intersticio` | object | {meses_devidos, inicio, fim_previsto, status, suspensoes[]}. O intersticio e periodo posterior e equivalente ao tempo financiado, com prazo maximo de 60 meses para integralizacao, e o descumprimento gera devolucao PROPORCIONAL ao periodo nao cumprido. |
| `mobilidade_id` | string | Id do documento de mobilidade correspondente. Toda bolsa dos Anexos VI e VII e, por definicao, um deslocamento (OUT para as do Anexo VI, IN para as do Anexo VII), e as duas colecoes usam vocabulario de modalidade quase igual — mobilidade.modalidade ja tem doutorado_sanduiche, prof_visitante_… *(sugerido)* |
| `moeda` | string | Moeda de pagamento dos beneficios, determinada pelo pais de destino (USD, EUR, GBP, CAD, AUD, JPY, SEK, DKK, NOK, CHF, BRL). `valor_mensal` sem moeda e ambiguo para bolsa no exterior e impede qualquer conferencia contra a tabela oficial. *(recomendado)* |
| `nivel_formacao` | string | Nivel de formacao a que a bolsa se imputa (graduacao \| mestrado \| doutorado \| pos_doutorado \| sem_nivel). O limite legal e por NIVEL, nao por modalidade, e modalidades diferentes somam no mesmo nivel. *(recomendado)* |
| `orientacao` | object | { orientador_brasil, coorientador_exterior, idioma_atividade }. As duas declaracoes de fluencia sao assinadas nominalmente pelo orientador no Brasil e pelo coorientador no exterior, e declaram um idioma especifico; sao condicao de elegibilidade do Doutorado Sanduiche. |
| `pais_destino` | string | Pais (e cidade) de destino da bolsa no exterior, ou pais de residencia de origem no caso das bolsas destino Brasil. Determina a cotacao ponderada usada no Anexo VI, o enquadramento no adicional de cidade de alto custo e o pais em que o seguro-saude precisa ter cobertura. |
| `periodos_estadia` | object[] | Periodos de estadia efetiva de uma mesma concessao: [{ inicio, fim }], no maximo 3 para Professor Visitante no Brasil dentro de um ano. Os campos atuais data_inicio/data_fim guardam um unico intervalo continuo e por isso nao conseguem representar a bolsa fracionada. |
| `processo_termo_outorga` | object | {numero_processo, numero_instrumento_selecao, data_assinatura, versao}. O cabecalho do Termo de Outorga e literalmente esse conjunto de campos, e a Capes pode emitir NOVO Termo quando ha alteracao na concessao ou autorizacao de permanencia — logo e preciso versionar. Nada disso existe. |
| `projeto_id` | string | Id de projetos ao qual a concessao esta vinculada. O coordenador do projeto indica o bolsista, responde pelo seu acompanhamento no Brasil e no exterior e responde pela vedacao de parentesco — nada disso e apuravel porque bolsas so aponta para o beneficiario, nunca para o projeto. |
| `renovacoes` | object[] | {ano, data_limite_solicitacao, data_solicitacao, status, parecer}. Bolsas plenas sao concedidas por no maximo 12 meses e renovadas anualmente mediante avaliacao; a solicitacao tem de entrar 90 dias antes do fim de cada ano de concessao, e a omissao suspende e depois cancela a bolsa. *(recomendado)* Consolidou o singular `renovacao`. |
| `seguro_saude` | object | { seguradora, numero_apolice, vigencia_inicio, vigencia_fim, cobre_repatriacao_funeraria, cobre_acompanhante_familiar, comprovante_arquivo, enviado_capes_em } — contratacao obrigatoria pelo periodo TOTAL da concessao, com coberturas minimas nominadas, e envio do comprovante em ate 30 dias sob pena d… |
| `situacao` | string | Estado juridico da concessao: implementada \| suspensa \| cancelada \| desistencia \| retorno_antecipado \| encerrada \| prestacao_pendente. |
| `unidade_alocacao` | object | Unidade da Rede que banca a bolsa: { tipo: 'comite_gestor'\|'tema'\|'projeto', ies, referencia (nome do tema ou id do projeto), cota_id } Consolidou `alocacao` e `nivel_alocacao`: eram três campos para a mesma decisão, e este é o único que guarda a unidade e a cota. |
| `valor_usd` | number | Valor em dolares e a taxa de conversao aplicada (campo 'cambio'), para as bolsas do Anexo VI, que sao definidas em USD. *(recomendado)* |
| `visto` | object | { categoria, numero, emissao, validade, consulado, arquivo }. Exigido para todo bolsista estrangeiro que vem ao Brasil, com validade compativel com a permanencia e prevendo prorrogacao. |
| `tema` | string | Tema estratégico da concessão — casa com `temas.nome`. **Derivado**: quando há `projeto_id`, é copiado de `projetos.tema` (todo projeto pertence a um tema); preenchido à mão só quando a bolsa é alocada direto no tema ou no Comitê Gestor. Existe como campo próprio, e não por consulta ao projeto, porque regra do Firestore não faz join: para o Coord. de Tema ler só as suas bolsas, o tema tem de estar neste documento. |
| `ies` | string | sigla da IES da Rede a que a concessão pertence. **Escopo**. Distinto de `ies_anfitria` (quem recebe o bolsista) e de `instituicao_destino` (o campus no exterior). |
| — | — | **Consolidados noutro lugar:** `afastamento` e `ausencias_autorizadas` viraram a coleção `afastamentos` — um afastamento por documento, com autorização e publicação, que numa lista dentro da bolsa não teria como ter prazo próprio. `bolsas_anteriores` está em `beneficiarios`: o histórico é da PESSOA, e é o que impede conceder duas bolsas de mesmo nível. `numero_processo` é chave de `processo_termo_outorga`. |

Não há campo de status: bolsa vigente é a que tem `data_inicio` no passado e
`data_fim` no futuro (ou vazia). Guardar `'ativa'`/`'expirada'` criaria um dado
que envelhece sozinho e passa a mentir.

### `propriedade_intelectual` — um ativo de proteção intelectual por documento

`producao_cientifica` tem o tipo `tecnica`, mas seus campos são de artigo (periódico, volume, DOI) e não guardam depósito, titularidade nem as **duas** comunicações obrigatórias à CAPES: depósito e licenciamento.

| campo | tipo | conteúdo |
|---|---|---|
| `tipo` | string | `patente_invencao` \| `modelo_utilidade` \| `desenho_industrial` \| `programa_computador` \| `cultivar` \| `topografia` \| `marca` |
| `titulo` | string | título do ativo |
| `numero_deposito` | string | número do depósito |
| `data_deposito` | string | `'AAAA-MM-DD'` |
| `orgao` | string | INPI, EPO, USPTO… |
| `pais` | string | país do depósito |
| `titulares` | string[] | titulares e cotitulares |
| `inventores` | string[] | ids de `beneficiarios` |
| `projeto_id` | string | id de `projetos` |
| `status` | string | `depositado` \| `concedido` \| `licenciado` \| `comercializado` |
| `vantagens_auferidas` | string | retorno obtido |
| `data_comunicacao_capes` | string | `'AAAA-MM-DD'` — comunicação do depósito |
| `publicado_lattes_em` | string | `'AAAA-MM-DD'` |
| `licenciamento` | object | `{ data, parte, comunicado_capes_em }` |
| `ies` | string | sigla da IES titular na Rede. **Escopo**. |

*Fonte: Edital 13/2025, itens 29.2, 29.3.IV e 29.3.V; Portaria 08/2018, art. 78*

### `producoes_impacto_sociedade` — produções e ativos com impacto direto na sociedade e setor produtivo

Registra os resultados concretos de transferência tecnológica, extensão e inovação gerados pelas parcerias com o setor não acadêmico e governamental (Anexo III, Dimensões 6 e 7).

| campo | tipo | conteúdo |
|---|---|---|
| `id` | string | Identificador único (`pis_{instituicao_id}_{slug}`) |
| `instituicao_id` | string | Sigla da IES responsável (`UFG`, `UNIFESP`, `UFRRJ`, `UNISC`, `IFGOIANO`, `URCA`) |
| `titulo` | string | Título da tecnologia, patente, software, política pública ou solução aplicada |
| `tipo_producao` | string | `'patente'` \| `'software'` \| `'politica_publica'` \| `'relatorio_tecnico'` \| `'tecnica'` |
| `tema_id` | string | Nome do Tema Estratégico associado |
| `nome_parceiro` | string | Nome do parceiro receptor/coprodutor (órgão público, empresa, cooperativa, ONG) |
| `ano` | number | Ano de conclusão, depósito ou aplicação da iniciativa |
| `impacto_gerado` | string | Narrativa e métricas do impacto social, econômico ou produtivo alcançado |
| `autores` | string | Pesquisadores, inventores e laboratórios participantes |

*Fonte: Edital 13/2025, Anexo III, itens 6.2.6 (Dimensão 7) e 6.2.5 (Dimensão 6)*

---

## Comunicação

### `comunicacao` — uma publicação/ação por documento

| campo | tipo | conteúdo |
|---|---|---|
| `titulo` | string | título |
| `tipo` | string | `'noticia'` \| `'post_social'` \| `'video'` \| `'podcast'` \| `'materia'` \| `'newsletter'` \| `'infografico'` \| `'outro'` |
| `idioma` | string | `'portugues'` \| `'ingles'` \| `'espanhol'` \| `'frances'` \| `'alemao'` \| `'bilingue'` |
| `canal` / `canal_nome` | string | mídia de veiculação |
| `ies` | string | sigla; popula o filtro |
| `data` | string | `'AAAA-MM-DD'` — ordena o feed (desc) |
| `link` | string | URL (só `http(s)`) |
| `resumo` `autor` | string | livre |
| `destaque` | boolean | destaca no feed |
| `cita_capes` | boolean | Se a peca de divulgacao faz referencia ao financiamento concedido pela CAPES. A obrigacao vale para QUALQUER meio de divulgacao de acoes ou resultados da Rede, nao so para publicacao cientifica. |

### `comunicacao_ppgs` — um PPG por documento

Inventário de páginas traduzidas (Item 12.1.12.b do Edital).

| campo | tipo | conteúdo |
|---|---|---|
| `ppg` | string | nome do programa |
| `ies` | string | sigla |
| `nota` | number | conceito CAPES, 3-7 |
| `traduzido` | boolean | decide badge, contador e barra de progresso |
| `idiomas` | string[] | mesmos códigos de `idioma`; `[]` quando não traduzido |
| `link` | string | URL da versão traduzida |
| `codigo_sucupira` | string | **Chave de integração.** Código do PPG na Sucupira — permite a carga inicial pelos dados abertos da CAPES em vez de digitar programa por programa. |
| `link_original` | string | URL da página do PPG em português. `link` guarda a versão traduzida; sem a original não há como varrer `hreflang` para saber se a tradução ainda existe. |
| `nota_ciclo` | string | Quadriênio a que o conceito se refere (ex.: `2017-2020`). O conceito muda a cada avaliação e o número sozinho fica indatável. |
| `dominio` | string | Domínio da IES, derivado de `link_original`. Agrupa a busca da receita de raspagem. |
| `link_original_candidatos` | object[] | `{ url, score, titulo }` — propostas da descoberta automática, **nunca promovidas sozinhas**. Alguém confirma e move para `link_original`. |
| `link_original_ok` | boolean | A página em português respondeu na última verificação. |
| `traducao_confianca` | string | `hreflang` \| `seletor_da_receita` \| `rota_convencional` \| `nao_encontrada` \| `origem_indisponivel` — quão forte é o sinal. |
| `traducao_verificada_em` | string | ISO da última verificação. O indicador envelhece sozinho. |

---

## Riscos e pedidos

### `riscos` — um risco por documento

| campo | tipo | conteúdo |
|---|---|---|
| `titulo` | string | descrição / título do risco (obrigatório; sincronizado com `descricao` em `RiscoInstitucionalCreate`) |
| `descricao` | string | descrição (alias de compatibilidade) |
| `categoria` | string | categoria do risco (obrigatório em `RiscoInstitucionalCreate`) |
| `probabilidade` | string | `'alta'` \| `'media'` \| `'baixa'` |
| `impacto` | string | `'alto'` \| `'medio'` \| `'baixo'` |
| `mitigacao` | string | ação de mitigação |
| `responsavel` | string | responsável |
| `status` | string | `'aberto'` \| `'mitigado'` \| `'fechado'` |
| `ordem` | number | opcional |
| `data_identificacao` | string | Data de identificacao do risco e data_revisao/proxima_revisao. O criterio exige mecanismos de identificar, AVALIAR e mitigar riscos ao longo da execucao; sem datas o registro nao tem ciclo de reavaliacao e nao se sabe se um risco 'aberto' foi olhado uma vez ou nunca mais. *(sugerido)* |
| `revisado_em` | string | Data da ultima revisao do risco (e, opcionalmente, tema/IES afetada). O Comite Gestor deve avaliar regularmente as atividades e a governanca/mitigacao de riscos vale 10 pontos na analise de merito; sem data de revisao nao se distingue risco monitorado de risco esquecido no cadastro. *(sugerido)* |

*Nota de Governança / KPIs da Matriz de Riscos (migrado do protótipo legado):*
- **Taxa de Mitigação**: `mitigados / total` (percentual de riscos com status `mitigado` ou ação aplicada).
- **Riscos Abertos**: Contagem de riscos com status `aberto` (requerem atenção do Comitê Gestor).
- **Alto Impacto**: Contagem de riscos com impacto `alto` (riscos críticos).
- **Cores padrão de probabilidade/impacto**: Alta (`#c0392b`), Média (`#d97706`), Baixa (`#2E7D32`).

### `pedidos` — um pedido por documento

A interface escreve nos dois sentidos, e por caminhos diferentes:
`assets/pedido-novo.js` **cria** o pedido (`setDoc` em
`redes/{rede}/pedidos/{id}`, status `rascunho` ou `enviado`), e
`capes-pedidos/capes-pedidos.js` **revisa** (`updateDoc`: aprovar, devolver,
prestação).

**Quem pede: coordenador de projeto, coordenador de tema e o Comitê Gestor.** Os
dois primeiros gastam no envelope do tema e do projeto; o Comitê Gestor executa
as **ações institucionais** (a rubrica inteira, 25 itens pedíveis) e as **missões
do próprio comitê** (4). Antes de ele ter o botão esses 29 itens não tinham
requerente em tela nenhuma: o filtro do modal os escondia de quem tinha o botão,
e quem eles nomeiam não conseguia abrir o modal.

O pedido grava **`nivel`** — `comite_gestor` | `tema` | `projeto` —, derivado do
`quem_pede` do item escolhido e do escopo de quem grava. É a chave que a coleção
`orcamento` sempre teve e que faltava do lado do pedido: sem ela o custeio
institucional da rede era lançado contra a IFES de origem de quem clicou (e
`fluxoDoPedido` copiava a mesma `ies` para a despesa, então o carimbo errado
ficava **gravado**). Com ela, o Orçamento mostra o envelope da rede em bloco
próprio, e `saldoDaRubrica` para de somar a missão institucional com a missão da
equipe — que são a mesma rubrica e potes diferentes. Pedido e linha **sem**
`nivel` seguem no comportamento anterior: até o Comitê Gestor ganhar a tela, todo
pedido era de coordenador.

`podeEsteItem` (`pedido-novo.js`) é o **único** lugar da pilha onde essa divisão
existe do lado do pedido — `firestore.rules` não olha rubrica nem item, e
`escopoDeEscrita` devolve `{}` para o Comitê Gestor.

**Quem decide é só o Comitê Administrativo.** A tela separa duas perguntas que
antes eram uma: `PODE_APROVAR` (`plataforma` ou `comite_administrativo`) manda
nos botões — aprovar, devolver, recusar, e o carimbo de cada documento do
pedido e da prestação; `PODE_ACOMPANHAR` (os mesmos, mais `comite_gestor`) manda
na *vista* — a faixa de indicadores, a fila por antiguidade, o selo de idade, o
saldo da rubrica e o histórico do beneficiário. O Comitê Gestor executa as
rubricas institucionais e **pede** nelas; deixá-lo também aprovar punha o pedido
e a decisão sobre ele na mesma instância. Ele continua vendo tudo — a trilha de
auditoria, aliás, nunca dependeu de nenhuma das duas constantes e aparece para
todo mundo que vê o pedido.

A tela só esconde os botões; quem nega de verdade é `firestore.rules`, no
`match /pedidos/{pedidoId}`, que reserva os estados de decisão a
`ehDecisorDePedido(rede)` — **não** a `ehAdministrativo`, que inclui o Comitê
Gestor e continua valendo para a escrita da faixa restrita e das coleções
administrativas. As duas funções são quase iguais e ficam lado a lado: fundi-las
devolve a aprovação ao CG ou tira dele a ata de reunião, o termo e o relatório.

**`prest_pendente` passou a ter autor.** Cinco dias depois do fim da viagem ou
da bolsa — `prazo_prestacao`, que é `fimDoUso + 5` —, o job agendado
`prestacao_pendente` (em `automacao/jobs/prestacao_pendente.py`, 06:30 de
Brasília) move o pedido de `aprovado` para `prest_pendente`. Antes disso o
estado tinha rótulo, cor, filtro e e-mail próprio e **nenhuma linha que o
escrevesse**: o pedido parava em `aprovado` para sempre, e a lista não
distinguia o recurso recém-liberado daquele cuja viagem acabou e cujos
comprovantes estão em falta.

A decisão sai de `deve_passar_a_prestacao_pendente(pedido, hoje)` no serviço
de pedidos. Só de `aprovado`, e só com `prazo_prestacao` em `'AAAA-MM-DD'`: pedido
sem data de uso — 64 dos 84 itens do catálogo — nunca é marcado, porque supor a data
seria inventar a obrigação para depois cobrá-la por e-mail.

**A entrega existe, e é na própria tela de pedidos.** O autor abre "Prestar
contas" na linha ou no painel; o modal do pedido reaparece com o formulário
inteiro **recolhido e desabilitado** — para reler o que pediu, não para mexer —
e, aberto em cima, um campo de arquivo por item de `obrigacoes`, mais um livre
que se multiplica. Os comprovantes vão para `redes/{rede}/pedidos/{id}/prestacao/`.

De `aprovado`, `prest_pendente` ou `prest_pendencia`, e só para
`prest_em_analise`: aprovar a própria prestação continua fora de alcance. A
regra fecha com `affectedKeys().hasOnly(['status','prestacao','historico',
'atualizadoEm'])` mais `historico.size() == anterior + 1` — a trilha só cresce,
e de uma linha por vez.

> **`affectedKeys()` é de primeiro nível, e isso importa.** `prestacao` na lista
> permitida significa o mapa inteiro livre, inclusive `documentos[].status` — a
> regra não itera array. Por isso quem decide não é a string: é o carimbo
> `avaliado_por` / `avaliado_nome` / `avaliado_em`, que só `avaliarDocPrestacao`
> escreve. `todosAprovados` conta carimbos, o painel mostra "Aprovado por
> Fulano", e o Comitê pode agir sobre **qualquer** documento enquanto revisa —
> sem o filtro por `status === 'pendente'`, um documento que chegasse marcado
> pelo próprio autor ficaria sem botão nenhum e, portanto, irrecusável.
>
> Pela mesma razão, `renderDocRow` só emite `href` para `https://`: `esc()`
> escapa `& < > " '` e **não** protege de `javascript:`, que ignora
> `target="_blank"` e roda na sessão de quem clica — e quem clica em
> "Visualizar" é o Comitê Administrativo.

*(Ficava aqui a lacuna que isto fechou: não existia, em tela nenhuma, caminho
para entregar a prestação de contas. `pedido.prestacao.documentos` é
> apenas lido e reescrito por `avaliarDocPrestacao`, que marca cada documento
> como aprovado ou rejeitado; nada jamais cria o array, e o bloco da prestação
> no painel exige `documentos.length > 0` para ser desenhado — é um ciclo
> fechado sem entrada. `firestore.rules` reforça: `statusDeAutor` é
> `['rascunho','enviado']`, então o autor não escreve `prest_*` nem que a tela
> existisse. O caminho no Storage existe e está ocioso
> (`redes/{rede}/pedidos/{id}/**` aceita PDF de qualquer membro ativo). Até que
O e-mail de `prest_pendente` ainda manda entregar ao Comitê Administrativo; com
a tela no ar, ele passa a poder dizer "pelo sistema" de novo — mudança de uma
frase, em `notificarPedido.ts`.)*

O autor transita entre `rascunho`, `enviado` e — a partir de um `devolvido` —
`enviado` de novo. É por isso que **um pedido devolvido reabre no formulário**:
o botão "Corrigir" aparece na linha e no cabeçalho do painel, e o reenvio *não*
renumera, *não* regrava `criadoEm`, *não* reescreve o escopo e *acrescenta* à
trilha em vez de substituí-la. Documento recusado não conta como entregue: o
reenvio é barrado enquanto ele não for substituído, e o arquivo novo aposenta o
recusado (o aprovado fica — é decisão tomada).

O `allow update` começa com `ehPlataforma() ||`, e isso não é redundância: o
resto do bloco chama `noEscopoDaRede`, que faz `get()` no documento de membro
sem `exists()`, e a plataforma não tem esse documento. Sem o desvio, uma rede
sem Comitê Administrativo ativo ficaria com a fila parada e **sem saída pela
interface**. Passava despercebido enquanto o Comitê Gestor decidia qualquer
pedido — sempre havia alguém.

*(Dizia aqui que `pedidos` era a única coleção escrita pela interface, e só por
admin. As duas metades estavam erradas: `assets/form-cadastro.js` grava direto
em `redes/{rede}/{coleção}` para as coleções sem tela própria — a regra genérica
já decide quem escreve —, e quem aprova pedido é a instância administrativa, não
o admin do portal.)*

**O id do documento é o código do pedido**, e não há campo que o repita — não
há como um divergir do outro. Três formas convivem:

| forma | o que é |
|---|---|
| `P00000000`, `P00000001`, … | pedido enviado. O número sai de `contadores/pedidos`, em transação (`proximoCodigo`, em `pedido-novo.js`) |
| `RASC-<carimbo>-<4 aleatórios>` | rascunho. Rascunho **não gasta número**: o código só nasce no envio |
| `PED-<carimbo>-<4 aleatórios>` | pedido aberto antes da numeração existir. Continua como está |

Como id de documento não se renomeia, enviar um rascunho **não** o converte:
nasce outro documento, com o número por nome, e o rascunho é apagado no mesmo
`writeBatch` — atômico, para nunca haver o pedido em duplicata nem o rascunho
perdido. É por isso que `match /pedidos/{pedidoId}` abre exceção no
`allow delete` para o rascunho do próprio autor; o resto continua indelével.

Rascunho abandonado não deixa buraco (nunca teve número), mas **envio que falha
depois de reservar deixa**: a sequência pula. É o lado certo do erro — pular
número é inofensivo, repetir número funde dois pedidos em silêncio, porque a
gravação usa `{ merge: true }`.

| campo | tipo | conteúdo |
|---|---|---|
| `status` | string | `'enviado'` \| `'em_analise'` \| `'aprovado'` \| `'devolvido'` \| `'rejeitado'` \| `'prest_pendente'` \| `'prest_em_analise'` \| `'prest_pendencia'` \| `'prest_aprovada'` |
| `ies` | string | sigla — vira o título do painel lateral |
| `clientName` / `clientContact` | string | solicitante |
| `beneficiario` | string | beneficiário do recurso |
| `tema` `rubrica` `descricao` `observacoes` | string | classificação e texto |
| `valor` | number | valor solicitado |
| `nivel` | string | `'comite_gestor'` \| `'tema'` \| `'projeto'` — o envelope do orçamento. Só no nascimento |
| `campos_valores` | object | campos do formulário, agrupados |
| `cotacoes` | object[] | cotações anexadas |
| `attachments` | object[] | documentos do pedido |
| `prestacao` | object | documentos da prestação de contas |
| `historico` | object[] | trilha de ações |
| `criadoEm` | timestamp | ordena a lista (desc, no cliente) |
| `motivoDevolucao` / `motivoRejeicao` | string | preenchidos pela revisão |
| `natureza_despesa` | string | custeio \| capital, e uma marcacao de item vedado. O item 13.5 lista sete tipos de despesa que a CAPES nao financia (capital, obras, pro-labore para quem tem vinculo ativo, tuition/bench fees, despesas de expediente, capacitacao linguistica, coquetel/certificados/ornamentacao). *(sugerido)* |
| `prazo_prestacao` | string | Data limite da prestacao de contas do recurso liberado ('AAAA-MM-DD'). O objeto prestacao guarda documentos e o status tem os estados prest_*, mas nao ha prazo — e a inadimplencia e definida por descumprimento de prazo. Sem a data nao existe fila de vencidos nem alerta. |
| `beneficiario_email` | string | e-mail de quem recebe. **Chave dupla**: é por ele que o gatilho `fluxoDoPedido` cria a ficha em `beneficiarios`, e é por ele que a regra deixa o próprio beneficiário ler este pedido — regra não faz join, então o e-mail mora aqui. |
| `beneficiario_vinculo` | string | discente \| docente \| tecnico \| pesquisador \| externo. |
| `beneficiario_id` | string | id da ficha em `beneficiarios`, escrito pelo gatilho. Sem ele a bolsa apontaria para um nome digitado, e duas grafias virariam duas pessoas. |
| `item` | string | o que está sendo pedido DENTRO da rubrica, do catálogo gerado do edital (`pedido-itens.js`, 84 itens). É o item — não a rubrica — que decide os documentos exigidos e a conta: a mesma rubrica paga passagem e bolsa de doutorado, e elas não pedem o mesmo papel. Continua sendo gravado por extenso, em português: é o que se lê no console, é o que a exportação para a CAPES imprime, e é a única chave que os pedidos anteriores a `item_id` têm. |
| `item_id` | string | a chave ESTÁVEL do item no catálogo (`pedido-itens.js`, campo `id`). Até ela existir, a junção entre o pedido gravado e o catálogo era feita comparando o `item` — o título por extenso, tal como o edital escreveu. Título muda em duas situações previsíveis: numa retificação, e ao traduzir a tela. Nas duas, todo pedido já gravado deixava de achar o seu item, e com ele iam embora o painel da norma que quem aprova lê e as `obrigacoes` que o beneficiário recebe por e-mail. `window.CGT_PEDIDO_CATALOGO.achar()` tenta o id e cai no título — pedido antigo não foi migrado, e não se migra peça de prestação de contas já enviada. |
| `ano` | string | ano de execução, dentro da vigência da rede. Pedido fora da vigência não tem contra o que ser medido. |
| `destino_pais` | string | país de destino da missão — ou de ORIGEM, quando é estrangeiro vindo ao Brasil. Decide o grupo da diária (Portaria 132/2016, Anexo: A US$ 180, B US$ 260, C US$ 310, D US$ 370). |
| `destino_cidade` | string | cidade de destino. Na bolsa é o *campus*, e é o endereço dele — não o da moradia — que decide o adicional localidade. |
| `data_ida` / `data_volta` | string | 'AAAA-MM-DD'. A diferença MENOS UM é o número de diárias: o primeiro e o último dia valem meia cada. Dez dias rendem nove diárias. |
| `data_inicio` | string | 'AAAA-MM-DD' — início previsto da bolsa. |
| `meses` | number | duração da bolsa. Aceita 0,5: a capacitação de curta duração tem linha de meia mensalidade para estadas de até 15 dias. |
| `participantes` | number | pessoas na missão. O total é o valor por pessoa vezes isto — o exemplo oficial da CAPES orça cinco de uma vez. |
| `cambio` | number | R$ por US$ usados na conta: 6,00 no custeio (Anexo V) e 6,59 nas bolsas no exterior (Anexo VI). É **premissa de orçamento**, não taxa de pagamento — a CAPES paga pela taxa do Banco Central do dia. Guardado porque sem ele não há como refazer a conta depois. |
| `memoria_calculo` | object | `{ modo, dias, linhas: [{ rotulo, detalhe, valor }], por_pessoa, total }` — a conta aberta, parcela por parcela. Quem aprova recebia um número e a palavra do autor; e a prestação de contas é feita meses depois por quem não montou o pedido. |
| `calculo_campos` | object | `{ pais, cidade, uf, municipio, ida, volta, inicio, meses, pessoas, passagem, mensalidade, regiao, altocusto }` — os valores CRUS da calculadora, como foram digitados. A `memoria_calculo` guarda o resultado em prosa ("9 diárias × US$ 370"), e disso não se remonta o formulário: a passagem, a mensalidade e a região não aparecem lá como número isolado. Sem estes, continuar um rascunho devolvia a tela com destino e datas preenchidos e a passagem em branco. |
| `cambio_fonte` | string | `'ptax'` \| `'edital'` — de onde veio a taxa que fechou o pedido. "R$ 5,20" tanto pode ser o fechamento do Banco Central de um dia quanto um número que alguém teclou, e quem aprova precisa saber qual dos dois está assinando. |
| `cambio_data` | string | `'AAAA-MM-DD'` — o dia do pregão da PTAX usada. Nulo quando a fonte é a premissa do edital. |
| `destino_uf` | string | UF da atividade quando ela é NO BRASIL (diárias de pesquisador estrangeiro). Só existe nesse caso: para destino no exterior não há lista de estados. O município escolhido vai em `destino_cidade`, no mesmo campo da cidade digitada — quem lê o pedido quer o lugar, não a origem do dado. |
| `obrigacoes` | string[] | O que o BENEFICIÁRIO tem de guardar, copiado do campo `contas` do item no momento do pedido. Copiado, e não consultado depois: o servidor não tem o catálogo do edital (ele vive sob `public/`), e o edital pode ser retificado entre o pedido e a viagem — o que vale para quem viaja é a regra do dia em que se pediu. Vai no e-mail de aprovação que o beneficiário recebe. |
| `criadoPor` | string | uid de quem montou o pedido. É por ele que a lista decide de quem é um rascunho — rascunho é de quem escreveu, e nem o Comitê Administrativo o vê. |
| `atualizadoEm` | timestamp | carimbo da última gravação. `criadoEm` não serve: continuar um rascunho grava por cima com `merge`. |
| `aprovadoPor` / `aprovadoPor_nome` | string | uid e nome de quem aprovou. Os dois: o uid não muda e é o que uma auditoria persegue; o nome é o que se lê na tela. Só o uid mostraria `KYjCnN4K…`; só o nome perde a âncora quando alguém troca de nome. |

Só `status='enviado'` mostra os botões Aprovar/Devolver.

#### Período de uso — derivado, não guardado

A tela de Orçamento classifica cada pedido aprovado em quatro faixas (pedido e
aprovado → executado → prestado contas → sem prestar contas), e a virada entre
elas depende de **quando o dinheiro pode ser usado**. Não existe campo para
isso: o período é derivado, e por três caminhos de precisão diferente.

| origem | campos | itens do catálogo | exato? |
|---|---|---|---|
| missão, diária, passagem | `data_ida` → `data_volta` | 11 | sim |
| bolsa | `data_inicio` + `meses` | 7 | sim |
| **os demais** | `ano` → o exercício inteiro | **66** | **não** |

Os 66 são 64 itens sem `calculo` em `pedido-itens.js` mais os 2 de
`calculo: 'seguro'`: o modo `seguro` em `MODOS` (`assets/pedido-novo.js`) pede
pessoas e valor da apólice, e nenhuma data — só os modos com `datas` (`missao`,
`diarias`, `diarias_brasil`, `passagem` = 11 itens) e o com `meses`
(`bolsa_exterior` = 7) coletam período. Para os 66 o formulário não pede data
nenhuma, só o ano de execução: o período vira 1º de janeiro a 31 de dezembro, a
virada para "sem prestar contas" cai em 31/12, e a tela marca o total como
aproximado em vez de apresentar estimativa como medida.

Fechar essa lacuna é acrescentar um par de datas de uso ao formulário dos itens
sem modo de cálculo; `orcamento.js` já lê o campo exato quando ele existe, e
passaria a classificar certo sem outra mudança.

**Regras da classificação.** Antes de `aprovado` o pedido não conta (`enviado`,
`em_analise`, `devolvido` e `rejeitado` ficam fora). Aprovado com período ainda
por vir fica em "pedido e aprovado". Depois do fim do período sem prestação vai
para "sem prestar contas", e passa a alarmar quando `prazo_prestacao` vence.
`prest_em_analise` conta como executado: quem entregou não está inadimplente.
Pedido sem período nenhum fica reservado em vez de acusado.

**IFES × tema.** O corte cruzado sai de `ies` + `tema` no próprio pedido e, quando
ele não os carrega, de `projeto_id` → `projetos.ies` / `projetos.tema` — todo
pedido nasce de um projeto, e todo projeto está num tema.

---

### `contadores` — um documento, `pedidos`, com um campo

| campo | tipo | conteúdo |
|---|---|---|
| `proximo` | number | o número que o **próximo** pedido vai receber |

O primeiro pedido da rede leva `P00000000`: quem lê zero grava um. Só
`pedido-novo.js` toca aqui, dentro de `runTransaction` — e a transação não é
zelo, é o que impede dois coordenadores pedindo ao mesmo tempo de receberem o
mesmo número.

Fica **dentro da rede**, e não em `config/` na raiz, por duas razões: um
contador global contaria para uma rede o volume de todas as outras
(`P00000412` diria quantos pedidos existem no sistema inteiro), e amarraria a
numeração de cada uma ao movimento das demais.

`firestore.rules` só aceita a escrita se o valor **subir exatamente um** — não
há como voltar, pular, nem apagar o contador para recomeçar. Sem isso, uma
linha no console do navegador reescreveria `proximo` para trás e o pedido
seguinte se fundiria a um já existente, sem erro nenhum. Por ser regra estreita,
`contadores` está na exclusão do `allow write` do match genérico: match no
Firestore é OR, e sem a exclusão a regra ampla concederia o que esta nega.

Não passa por `db.js` — é lido pelo caminho direto, dentro da transação.

---

## Bolsas

### `afastamentos` — um afastamento do local de estudo ou trabalho por documento

Há tetos que só se conferem com o histórico guardado: 10 dias corridos por evento acadêmico, 30 dias por ano não cumulativos por motivo pessoal, 6 meses de pesquisa de campo, 180 dias no exterior para o coordenador em toda a vigência, e pedido com 30 dias de antecedência. A devolução proporcional dos benefícios depende dos períodos registrados.

| campo | tipo | conteúdo |
|---|---|---|
| `vinculo_tipo` | string | `bolsa` \| `beneficiario` \| `projeto` |
| `vinculo_id` | string | id do registro |
| `motivo` | string | `evento_academico` \| `pessoal` \| `pesquisa_campo` \| `escrita_tese_brasil` \| `viagem_plano_estudos` \| `viagem_nao_relacionada` |
| `destino` | string | cidade/país |
| `data_inicio` | string | `'AAAA-MM-DD'` |
| `data_fim` | string | `'AAAA-MM-DD'` |
| `data_solicitacao` | string | `'AAAA-MM-DD'` — 30 dias de antecedência |
| `autorizacao_capes` | string | `nao_requerida` \| `solicitada` \| `autorizada` \| `negada` |
| `desconto_aplicado` | number | devolução proporcional de benefícios, quando houver |
| `projeto_id` | string | Id de `projetos` a que o afastamento se vincula. **Derivado** do registro em `vinculo_id`: bolsa → `bolsas.projeto_id`; beneficiário → o projeto em que participa; projeto → ele mesmo. |
| `tema` | string | Tema estratégico — casa com `temas.nome`. **Derivado** de `projetos.tema` via `projeto_id`. |
| `ies` | string | sigla da IES de vínculo de quem se afastou. **Escopo**. |

*Fonte: Portaria 289/2018, arts. 166 e 167; Anexo XI, Cláusula Sexta, XII e XXI*

### `bolsas_cotas` — uma cota de bolsa planejada por documento

Coisa diferente da concessão individual. `bolsas` exige `beneficiario_id`, e a cota é cadastrada **antes de existir bolsista**. Sem ela não há como comparar bolsas concedidas contra bolsas aprovadas, que é o controle central da prestação de contas de bolsas, nem calcular as regras de remanejamento (teto de 30%, vedação entre exercícios).

Uma cota por (ano, modalidade, destino, **duração**, instância, tema ou IES): desde o ajuste de 2027 da Rede GAIA (ago/2026) o mesmo tema tem, na mesma modalidade e destino, cotas de 4, 6, 7 e 9 meses, e a duração é o que as distingue. A carga da proposta usa o id `<ano>__<instancia>__<tema-ou-ies>__<modalidade>__<destino>__<duracao>` (`6m`, `15d`), e quem agrega por modalidade (relatórios, abertura pública) soma os documentos.

| campo | tipo | conteúdo |
|---|---|---|
| `ano` | number | exercício financeiro, o mesmo de `orcamento.exercicio`; os anos vêm da proposta carregada (`publico/resumo.anos`). Na Rede GAIA, 2027 a 2030, como na plataforma da CAPES |
| `modalidade` | string | modalidade da bolsa |
| `destino` | string | `exterior` (Anexo VI) \| `brasil` (Anexo VII) |
| `duracao_meses` | number | vigência prevista |
| `quantidade` | number | número de bolsas da cota |
| `valor_unitario` | number | valor por bolsa |
| `valor_total` | number | valor da cota |
| `valor_original_aprovado` | number | valor congelado na aprovação — base do teto de 30% de remanejamento |
| `alocacao_instancia` | string | `comite_gestor` \| `tema` \| `projeto` |
| `alocacao_tema` | string | casa com `temas.nome` |
| `alocacao_projeto_id` | string | id de `projetos` |
| `ies` | string | sigla |
| `anuencia` | object[] | trilha de aprovação do remanejamento: `{ instancia, aprovado_em, aprovado_por }` |
| `tema` | string | Tema estratégico da cota — casa com `temas.nome`. Consolidou `alocacao_tema`. |
| `projeto_id` | string | Id de `projetos` da cota. Consolidou `alocacao_projeto_id`. |

*Fonte: Edital 13/2025, Anexos VI e VII; Manual do Sistema Global v2, itens 9.1.3 e 9.2.3*

### `editais_internos` — um processo seletivo interno de beneficiários por documento

`bolsas` registra a concessão já decidida. As quatro obrigações do item 16.1 — transparência, critérios de mérito, critérios de inelegibilidade e recurso **com resposta** — não tinham onde ser registradas.

| campo | tipo | conteúdo |
|---|---|---|
| `numero` | string | número do edital interno |
| `titulo` | string | título |
| `ies_emissora` | string | sigla |
| `nivel_alocacao` | string | `comite_gestor` \| `tema` \| `projeto` |
| `tema` | string | casa com `temas.nome` |
| `projeto_id` | string | id de `projetos` |
| `modalidades` | string[] | modalidades de bolsa ofertadas |
| `vagas` | number | total de vagas |
| `periodo_inscricao` | object | `{ inicio, fim }` |
| `criterios_merito` | string | critérios de seleção publicados |
| `criterios_inelegibilidade` | string | quem não pode concorrer |
| `canais_divulgacao` | string[] | onde foi divulgado — prova a ampla divulgação |
| `data_publicacao` | string | `'AAAA-MM-DD'` |
| `link` | string | URL do edital publicado |
| `arquivo_edital` | string | URL do PDF |
| `data_resultado` | string | `'AAAA-MM-DD'` |
| `prazo_recurso` | string | `'AAAA-MM-DD'` |
| `recursos` | object[] | `{ candidato, data_interposicao, decisao, data_resposta }` |
| `declaracoes_impedimento` | object[] | `{ pessoa, cpf, relacao, etapa_impedida, declarado_em }` — o coordenador não pode indicar a si próprio, cônjuge, dependente ou parente até 3º grau, e a declaração de impedimento fica no processo, não na observação de alguém. Consolidou `impedimentos`, que era o mesmo dado numa coleção `bolsas_selecao` que não chegou a existir. |
| `ies` | string | sigla da IES dona do processo seletivo. **Escopo**. Igual a `ies_emissora` na maioria dos casos, mas guardado à parte porque é o campo por onde a regra apara. |

*Fonte: Edital 13/2025, item 16.1 (I a IV)*
---

## Instrumentos e prestação de contas

### `documentos` — um documento comprobatório por registro, com prazo

Custódia documental única, com prazo. Hoje só o PEI tem onde ficar (`plano_acao_pei.arquivo`, arquivo único); o sistema oficial admite mais de um arquivo por tipo, e a Portaria 289/2018 nomeia documentos com prazo fatal de 30 e 60 dias.

| campo | tipo | conteúdo |
|---|---|---|
| `escopo` | string | `ies` \| `bolsa` \| `projeto` \| `rede` |
| `vinculo_id` | string | id do registro a que o documento pertence |
| `tipo` | string | `oficio_autoridade_maxima` \| `plano_estrategico_internacionalizacao` \| `formulario_ingles` \| `carta_apoio_fap` \| `comprovante_chegada` \| `apolice_seguro` \| `comprovante_matricula` \| `comprovante_retorno` \| `relatorio_final` \| `certidao_movimentos_migratorios` \| `diploma` \| `parecer_orientador` \| `outro` |
| `etapa` | string | `inscricao` \| `implementacao` \| `chegada` \| `retorno` \| `intersticio` \| `renovacao` |
| `obrigatorio_para` | string | `coordenadora` \| `associada` \| `todas` |
| `prazo` | string | `'AAAA-MM-DD'` — data-limite de envio |
| `data_envio` | string | `'AAAA-MM-DD'` |
| `status` | string | `pendente` \| `enviado` \| `aceito` \| `recusado` |
| `arquivo` | string | URL |
| `enviado_por` | string | e-mail de quem enviou — o mesmo valor de `membros.email` |
| `ies` | string | sigla da IES a que o documento comprobatório pertence. **Escopo**. |

*Fonte: Manual do Sistema Global v2, itens 10 e 11; Portaria 289/2018, arts. 67 e 96*

### `relatorios` — uma entrega periódica à CAPES por documento

`pedidos.prestacao` cobre a prestação de **um** pedido interno de recurso, nunca a entrega periódica da rede. Sem esta coleção não há prazo acompanhável nem prova de cumprimento — e a avaliação intermediária decide a continuidade do financiamento.

| campo | tipo | conteúdo |
|---|---|---|
| `tipo` | string | `relatorio_anual` \| `avaliacao_intermediaria` \| `avaliacao_final` \| `relatorio_tecnico_parcial` \| `relatorio_tecnico_final` \| `prestacao_contas_anual` \| `prestacao_contas_final` \| `solicitacao_avulsa` |
| `escopo` | string | `rede` \| `ies` \| `tema` \| `projeto` \| `bolsa` |
| `vinculo_id` | string | id do registro a que a entrega se refere |
| `ano_referencia` | number | exercício coberto |
| `prazo` | string | `'AAAA-MM-DD'` — data-limite. Consolidou `data_limite`: é o mesmo dado, com o nome usado por todas as coleções de entrega. |
| `data_envio` | string | `'AAAA-MM-DD'` |
| `protocolo_sei` | string | número do protocolo |
| `arquivo` | string | URL |
| `status` | string | `pendente` \| `enviado` \| `em_analise` \| `aprovado` \| `com_pendencia` |
| `percentual_metas_cumpridas` | number | 0-100 — a regra dos 80% depende disto |
| `justificativa_nao_execucao` | string | Texto fundamentado, exigido quando a rede não atinge 80% das metas do Plano de Ação no período avaliado. O edital dá duas saídas e só duas: cumprir a meta ou justificar. `planos.justificativa_nao_execucao` cobre a ação isolada; esta é a justificativa da REDE, que o consultor lê junto com `percentual_metas_cumpridas` para decidir a continuidade do financiamento. |
| `parecer_capes` | string | retorno da CAPES |
| `pendencias` | string | o que ficou pendente |
| `devolucoes` | object[] | `{ valor, motivo, data, comprovante }` |
| `ies` | string | sigla da IES responsável pela entrega. **Escopo**. Vazio quando a entrega é da Rede — e aí só quem responde pela rede a enxerga. |

*Fonte: Edital 13/2025, itens 27.3 (I, II, III) e 17.2.4; Anexo X, Cláusula Quarta, XXII e XXIII*

### `termos` — um instrumento jurídico assinado por documento

A data de assinatura é o marco dos prazos de 60 dias para início das atividades e 30 para desistência. A rede é obrigada a custodiar cópia de cada termo de bolsista e reenviá-la à CAPES quando solicitado.

| campo | tipo | conteúdo |
|---|---|---|
| `tipo` | string | `adesao_coordenadora` (Anexo VIII) \| `adesao_associada` (IX) \| `outorga_projeto` (X) \| `outorga_bolsista_exterior` (XI) \| `outorga_bolsista_brasil` (XII) \| `outorga_rede` |
| `numero_processo` | string | número do processo SEI |
| `parte_tipo` | string | `ies` \| `beneficiario` \| `projeto` — a quem o termo se refere |
| `parte_id` | string | sigla da IES, id de `beneficiarios` ou de `projetos` |
| `signatarios` | object[] | `{ nome, cargo, papel }` |
| `data_assinatura` | string | `'AAAA-MM-DD'` — marco dos prazos |
| `local_assinatura` | string | cidade |
| `vigencia_inicio` | string | `'AAAA-MM-DD'` |
| `vigencia_fim` | string | `'AAAA-MM-DD'` |
| `data_envio_capes` | string | `'AAAA-MM-DD'` |
| `arquivo_assinado` | string | URL do PDF assinado |
| `codigo_validacao_capes` | string | código de validação do documento |
| `aditivos` | object[] | `{ numero, data, objeto, arquivo }` |
| `status` | string | `pendente` \| `assinado` \| `enviado` \| `vigente` \| `encerrado` |
| `ies` | string | sigla da IES signatária. **Escopo**. O termo de adesão é por instituição. |

*Fonte: Edital 13/2025, itens 25.3 e 25.4; Anexo X, Cláusula Quarta, XXI*

### `despesas` — um lançamento de despesa por documento

| campo | tipo | conteúdo |
|---|---|---|
| `analise` | object | { status: 'pendente'\|'aprovado'\|'rejeitado', justificativa_rejeicao, lancamento_origem_id }. A CAPES rejeita lancamento a lancamento e a resposta de diligencia precisa apontar a qual item rejeitado se refere. |
| `comprovante_despesa` | object | { arquivo, formato: 'pdf' }. O upload do comprovante em PDF e condicao para o lancamento existir, e o original precisa ficar guardado pelo prazo legal porque a CAPES pode pedir a qualquer tempo. |
| `comprovante_viagem` | object | { arquivo, tipo: 'cartao_embarque'\|'bilhete'\|'outro' }. Para lancamentos de PASSAGEM e um anexo SEPARADO do comprovante de despesa - sem ele o lancamento fica pendente. Como as missoes de trabalho sao o principal item financiavel do Comite Gestor, esse documento vai existir para toda missao. |
| `data_despesa` | string | 'AAAA-MM-DD' - data do gasto conforme o comprovante. Regra de validacao dura: precisa cair dentro da vigencia do auxilio. Tambem e o inicio do prazo de 90 dias para contestar transacao fraudulenta no cartao. pedidos.criadoEm e a data do pedido, nao a do gasto. |
| `declaracao_ausencia_parentesco` | boolean | Registro de que o favorecido nao e conjuge, companheiro ou parente ate o terceiro grau do coordenador, nem empresa em que estes sejam socios. E vedacao expressa e repetida nos dois manuais de custeio; para controla-la e preciso um campo afirmativo por despesa, alem do documento do favorecido. *(recomendado)* |
| `devolucao_gru` | object | { numero_gru, modalidade: 'simples'\|'cobranca', valor, data_pagamento, comprovante, lancamento_origem_id }. |
| `favorecido` | object | { tipo_documento: 'cpf'\|'cnpj'\|'passaporte'\|'outro', documento, nome }. Quem recebeu o dinheiro. Alem de obrigatorio no lancamento, e o unico dado que permite conferir a vedacao de contratar parente ate 3 grau ou empresa em que ele seja socio. |
| `forma_pagamento` | string | 'compra_credito' \| 'saque' \| 'boleto_gru' \| 'ted'. Existe regra de calculo que depende disso: no minimo 50% do limite do cartao tem de ser usado em compras de bens ou servicos na funcao credito. |
| `numero_comprovante` | string | Numero do cupom fiscal, nota fiscal ou recibo que lastreia o gasto. E campo de busca do proprio SIPREC e a chave de conciliacao entre o gasto lancado e o documento guardado. |
| `pesquisa_preco` | object | { exigida: boolean, arquivo, justificativa }. Acima de R$ 17.600,00 (desde 20/07/2018), exceto diarias, o lancamento fica pendente e destacado em vermelho ate ter documento de pesquisa de preco ou justificativa. |
| `subtipo_despesa` | string | Subtipo dentro do tipo (ex.: 'Diarias', 'Passagem', 'Servicos de Terceiros PJ', 'Material de Consumo'). Nao e cosmetico: o subtipo 'Diarias' e excecao a exigencia de pesquisa de preco e o subtipo 'Passagem' obriga anexo extra de comprovante de viagem. |
| `tipo_despesa` | string | 'custeio' \| 'capital' \| 'devolucao'. O saldo do processo no SIPREC e apurado separadamente por esses tres tipos, e a devolucao de recurso tambem entra como lancamento. pedidos.rubrica e a rubrica interna do pedido, nao essa classificacao. |
| `projeto_id` | string | Id de `projetos` a que o lançamento pertence. **Derivado** do pedido que originou a despesa (`pedidos.projeto_id`). Sem ele não há como o Coord. de Projeto ver os próprios gastos: regra do Firestore não alcança o documento de origem. |
| `tema` | string | Tema estratégico do lançamento — casa com `temas.nome`. **Derivado** de `projetos.tema` via `projeto_id`, ou do pedido quando a despesa não tem projeto. |
| `ies` | string | sigla da IES que lançou a despesa. **Escopo**. |
| `pedido_id` | string | pedido que autorizou o gasto. **Todo gasto sai de um pedido**: a despesa nasce quando o Comitê Administrativo aprova, pelo gatilho `fluxoDoPedido`, e a tela de Orçamento não aceita lançamento avulso. O id da despesa é `PED-{pedido_id}`, para reentrega do gatilho não contar o dinheiro duas vezes. |

*Fonte: Manual do Outorgado do AUXPE - SIPREC, itens 4.10.2.1 e 4.10.2.2*

### `repasses` — um instrumento de repasse por documento

| campo | tipo | conteúdo |
|---|---|---|
| `anexos_formalizacao` | object[] | [{ tipo: 'plano_trabalho'\|'declaracao_capacidade_tecnica'\|'declaracao_compatibilidade_custos'\|'formulario_inscricao'\|'outro', arquivo, data }]. Documentos obrigatorios para formalizar o TED no SIMEC. plano_acao_pei guarda um unico arquivo de PEI por IES e nao serve para este conjunto. |
| `cartao_pesquisa` | object | { agencia_bb, endereco_envio, senha_cadastrada_em, recebido_em, desbloqueado_em, habilitacao_exterior: { solicitada_em, periodo_inicio, periodo_fim }, encerrado_em, comprovante_encerramento }. |
| `cronograma_desembolso` | object[] | [{ exercicio, valor, quantidade_dias }]. O repasse e parcelado por exercicio, com valor anual e quantidade de dias padronizada (180 dias para 2026, 365 para 2027-2030, sem desembolso em 2031). |
| `declaracao_veracidade` | object | { aceita: boolean, declarante, data }. O envio da prestacao so e habilitado depois que o beneficiario declara formalmente a veracidade sob pena de responsabilidade administrativa, civil e penal. E um ato juridico datado e nominal que precisa ficar registrado. *(recomendado)* |
| `diligencias` | object[] | [{ tipo: 'tecnica'\|'financeira', parecer, emitida_em, prazo_resposta, resposta, respondida_em, status }]. A diligencia da CAPES tem prazo proprio cujo estouro tambem gera inadimplencia, e vem separada em tecnica e financeira com historico de pareceres. |
| `numero_auxpe` | string | Numero de identificacao do Auxilio (AUXPE). E a chave pela qual a CAPES localiza o processo no SIPREC e a obrigatoriedade de prestar contas pelo sistema esta amarrada a esse numero (0844/2013 ou posterior). |
| `numero_processo` | string | Numero do processo SEI no formato 99999.999999/9999-99. E o identificador usado para localizar o processo no SIPREC e para toda a correspondencia com a CAPES; nao existe em nenhuma colecao atual. |
| `parcelas` | object[] | [{ numero, valor, data_recebimento, extrato_bancario_parcial, relatorio_execucao, liberada }]. Quando o auxilio e parcelado, a liberacao da parcela seguinte depende de dois documentos especificos ja anexados no SIPREC. |
| `prazo_prestacao_contas` | timestamp | Data-limite para finalizar/enviar a prestacao de contas. Perder essa data inscreve o auxilio automaticamente em inadimplencia, o que impede receber novos recursos da CAPES e pode gerar CADIN/Tomada de Contas Especial. E o prazo mais critico do programa e nao existe campo de prazo em nenhuma colecao. |
| `prorrogacao` | object | { solicitada_em, dias_solicitados, dias_deferidos, justificativa, resultado: 'deferida'\|'deferida_parcial'\|'indeferida' }. A prorrogacao so pode ser pedida UMA VEZ por processo (uma para a prestacao, uma para resposta de diligencia) e so ate o ultimo dia do prazo. |
| `rendimentos_aplicacao` | object | { valor_rendimento, valor_utilizado, valor_devolvido, data_devolucao }. Recursos de TED podem ser aplicados enquanto nao usados, mas o rendimento fica vinculado as mesmas regras e o nao utilizado precisa voltar aos cofres publicos. |
| `situacao` | string | Estagio do processo no SIPREC/SIMEC: 'em_preenchimento' \| 'em_analise' \| 'em_diligencia' \| 'inadimplente' \| 'aprovado' \| 'aprovado_com_ressalva' \| 'concluido' \| 'cobranca_administrativa' (AUXPE); 'em_cadastramento' \| 'em_diligencia' \| 'em_execucao' \| 'rco_em_analise' \| 'arquivado' (TED). |
| `tipo_instrumento` | string | 'auxpe' \| 'ted' \| 'convenio'. Decide quais regras valem: AUXPE paga por Cartao BB Pesquisa e presta contas no SIPREC; TED e creditado na conta unica da IES, presta contas por RCO no SIMEC e admite aplicacao financeira. Sem esse discriminador o sistema nao sabe qual conjunto de documentos cobrar. |
| `ata_primeira_reuniao_comite` | object | `{ data, arquivo, enviada_em }` — a cópia da ata da primeira reunião do Comitê Gestor é o **único** meio de comprovar que as atividades começaram dentro dos 60 dias contados da assinatura do Termo de Outorga. Não enviar suspende a liberação dos recursos, e é por isso que o comprovante mora no repasse, e não numa coleção de atas. A data do marco está em `painel.data_assinatura_termo_outorga`; consolidou `data_assinatura_termo_outorga`, que seria a mesma data copiada uma vez por repasse. |
| `vigencia` | object | { inicio, fim } em 'AAAA-MM-DD'. A vigencia e regra de validacao de TODO gasto: despesa fora dela e rejeitada, o cartao para de funcionar e o TED veda ressarcimento retroativo. Para os TEDs deste Edital o fim e 31/05/2031. |
| `ies` | string | sigla da IES destinatária do repasse. **Escopo** — faixa restrita: só a instância administrativa lê, e a associada só o que é dela. |

*Fonte: Manual TED - Parte 2 SIMEC, item 2.5*
---

## Governança e articulação

### `contrapartidas` — uma contrapartida oferecida por documento

A contrapartida é compromisso com ciclo próprio (oferta → execução → comprovação por exercício), e a IES coordenadora é obrigada a garantir o que ofereceu. Não cabia em `diagnostico.infraestrutura`, que guarda quatro booleanos de diagnóstico.

| campo | tipo | conteúdo |
|---|---|---|
| `ies` | string | sigla |
| `tipo` | string | `temas_internacionais_letivas` \| `paginas_ppg_outros_idiomas` \| `treinamento_capacitacao` \| `acolhimento_visitantes` \| `compartilhamento_capacitacao_linguistica` \| `financeira` \| `infraestrutura` \| `pessoal` \| `manutencao` |
| `descricao` | string | o que foi oferecido |
| `valor_estimado` | number | em reais, quando mensurável |
| `exercicio` | number | ano de referência |
| `responsavel` | string | quem responde pela entrega |
| `status` | string | `ofertada` \| `em_execucao` \| `cumprida` \| `nao_cumprida` |
| `comprovacao` | string | como foi comprovada |
| `arquivo` | string | URL do comprovante |

*Fonte: Edital 13/2025, itens 12.1.12 e 13.5.V; Anexo VIII, item 2.3.IX*

### `faps` — uma adesão de Fundação de Amparo à Pesquisa por documento

O recurso da FAP vai direto dela para a IES, mas a CAPES acompanha essa execução e ela precisa constar da planilha de recursos aplicados do relatório anual — sem coleção própria esse dinheiro fica invisível. Também é o que decide se uma missão **nacional** pode ser custeada.

| campo | tipo | conteúdo |
|---|---|---|
| `fap` | string | sigla da fundação (FAPEG, FAPESP…) |
| `uf` | string | estado |
| `ies_beneficiaria` | string | sigla |
| `itens_fomentados` | string[] | o que a FAP custeia — decide se missão nacional é elegível |
| `valor_estimado` | number | em reais |
| `carta_apoio` | object | `{ arquivo, data }` |
| `act` | object | `{ numero, data }` — Acordo de Cooperação Técnica |
| `plano_trabalho` | object | `{ arquivo }` |
| `valor_repassado` | number | em reais |
| `valor_executado` | number | em reais |
| `exercicio` | number | ano |
| `vigencia` | object | `{ inicio, fim }` |
| `status` | string | `negociacao` \| `vigente` \| `encerrado` |
| `ies` | string | sigla da IES da Rede a que a adesão pertence. **Escopo**. Distinto de `ies_beneficiaria`, que é quem recebe o recurso da FAP. |

*Fonte: Edital 13/2025, itens 15.1 a 15.3 e 6.8; FAQ atualizado III, item 25*

### `reunioes` — uma reunião de instância de governança por documento

A cópia da ata da **primeira** reunião é a comprovação formal do início das atividades; a ausência dela pode suspender a liberação dos recursos.

| campo | tipo | conteúdo |
|---|---|---|
| `instancia` | string | `comite_gestor` \| `comite_administrativo` \| `coordenacao_tema` |
| `data` | string | `'AAAA-MM-DD'` |
| `primeira_reuniao` | boolean | marca a ata que comprova o início das atividades |
| `pauta` | string | pauta da reunião |
| `participantes` | string[] | e-mails de `membros` |
| `deliberacoes` | string | o que foi decidido |
| `arquivo_ata` | string | URL da ata |
| `data_envio_capes` | string | `'AAAA-MM-DD'` — validado em `ReuniaoPayload` para não ser anterior a `data` |
| `ies` | string | sigla da IES quando a reunião é de instância local. **Escopo**. Vazio nas reuniões do Comitê Gestor, que são da Rede. |

*Fonte: Edital 13/2025, item 25.3; Anexo I, definição 15*

### `governanca` — a composição das instâncias de governança da rede

| campo | tipo | conteúdo |
|---|---|---|
| `controle_monitoramento` | string | Mecanismos de controle e monitoramento da Rede, incluindo as estrategias de avaliacao conforme os indicadores do Plano de Acao e a periodicidade dos relatorios de progresso. E a clausula que institui a obrigacao de relatorio periodico — precisa estar registrada com a periodicidade pactuada. |
| `distribuicao_equitativa_comite_gestor` | string | Justificativa de como se dara a distribuicao equitativa de recursos entre as instituicoes da Rede no ambito do Comite Gestor. E rubrica propria do orcamento e criterio de julgamento; nao existe campo para o texto. |
| `estrategias` | object | { assimetrias_e_diversidade, compartilhamento_praticas_gestao, compartilhamento_conhecimento, comunicacao_divulgacao } — os quatro blocos I a IV de estrategias da Rede que a coordenadora e obrigada a descrever. Sao compromissos que a CAPES vai cobrar na avaliacao e nao ha campo para nenhum deles. |
| `gestao_riscos_estrategia` | string | Descricao da estrategia de gestao de riscos da Rede (como identificar, avaliar e mitigar). E texto de politica, distinto de riscos, que guarda os riscos individuais; o schema tem a lista mas nao a politica declarada a CAPES. |
| `justificativa_composicao_rede` | string | Texto da Justificativa da Composicao da Rede, exigido na aba Dados da Rede. Nao ha colecao de governanca/proposta no schema; diagnostico_swot (doc unico 'rede') so tem os quatro blocos do SWOT. |
| `responsabilidades_comite_administrativo` | string | Definicao das responsabilidades do Comite Administrativo (operacionalizacao de editais, gerenciamento das bolsas etc.). Texto exigido no formulario, sem lugar no schema. |
| `responsabilidades_comite_gestor` | object \| string | { responsabilidades, decisoes_exclusivas, periodicidade_reuniao, papeis_atores } ou narrativa consolidada — como o Comite Gestor atuara. |
| `responsabilidades_coordenadores_tema` | string | Responsabilidades dos Coordenadores de Temas Estratégicos (validado por `PlanoGovernancaRedeCreate`). |
| `estrategias_comunicacao_divulgacao` | string | Estratégias para comunicação e divulgação da rede (validado por `PlanoGovernancaRedeCreate`). |
| `distribuicao_equitativa` | string | Texto sobre a distribuição equitativa de recursos entre IES e temas. Consolidado aqui vindo de `orcamento` e `temas`: é narrativa única da rede, exigida no formulário oficial, não um atributo de cada linha orçamentária. |

*Fonte: Manual do Sistema Global v2, item 7.1.3 (I)*
---

## A rede e o vínculo

### `redes` — o documento da rede, um por cliente

Um por cliente. É o registro do contrato, não dado do programa.

| campo | tipo | conteúdo |
|---|---|---|
| `nome` | string | nome por extenso |
| `sigla` | string | sigla |
| `ies_coordenadora` | string | sigla da IES que coordena |
| `descricao` | string | descrição livre |
| `contato_nome` | string | quem assina o rodapé de telas públicas desta rede (ex.: formulário de indicação de comitê) — sem o campo, o rodapé assina "CAPES Global · Qaleph Tecnologia", quem opera a plataforma. *(opcional)* |
| `contato_email` | string | e-mail que acompanha `contato_nome` no mesmo rodapé — sem o campo, cai em `global@qaleph.com`. *(opcional)* |
| `nome_completo` | string | nome da rede por extenso (ex.: "Rede Global para Ações Integradas em Sustentabilidade e Equidade Social" para a GAIA), mostrado numa linha abaixo da marca no cabeçalho do formulário de indicação de comitê — sem o campo, a linha não aparece. *(opcional)* |
| `instituicoes_associadas` | string[] | siglas das IES da rede (coordenadora primeiro), mostradas em logo ao lado do globo no formulário de indicação de comitê — coordenadora e associada juntas, sem campo separado, porque a coluna é só ordem de exibição, não papel. Sigla sem arquivo de logo local correspondente (ver `INSTITUICOES_LOGO` em comite-gestor.js) não aparece. *(opcional)* |
| `vigencia` | object | `{ inicio: 'AAAA-MM', fim: 'AAAA-MM' }` |
| `ativa` | boolean | rede inativa não aceita escrita |
| `plano` | string | faixa contratada |
| `modulos` | string[] | módulos habilitados — **é aqui que se vende em faixas** |
| `criada_em` | timestamp | |
| `criada_por` | string | uid de quem criou (plataforma) |
| `schema_versao` | number | versão do schema aplicada nesta rede |
| `contrato_inicio` | timestamp | início do CONTRATO com a fornecedora |
| `contrato_fim` | timestamp | fim do CONTRATO. **Decide acesso**: um dia depois desta data a rede para de abrir, e a regra do Firestore é quem nega. Não confundir com `vigencia`, que é a do edital e calcula prazo de relatório. Sem este campo a rede não expira — rede antiga não se tranca por omissão de cadastro. Suspender **não apaga nada**: renovar a data devolve o acesso na hora. |

Criado **apenas** pela callable `criarRede`, restrita à claim `plataforma`.

### `publico` — a vitrine: o que a rede mostra a quem ainda não entrou

Documento único, id `resumo`. É o que a **abertura pública** em `/{rede}`
lê: o globo com as logos da rede, o mapa das instituições, os valores por
tema, o Comitê Gestor. As demais subcoleções exigem vínculo para serem
lidas, e a abertura é pública por decisão do cliente — os mesmos números que
a página de divulgação da rede já publica. Então o que ela precisa vai
**pré-agregado aqui**, numa coleção à parte com leitura aberta
(`firestore.rules`, `match /publico`). Nada de pessoal entra.

Um documento só, de propósito: a página é anônima e cada leitura é cobrada;
uma abertura que lesse 150 documentos por visita custaria mais que o resto
do sistema. O documento é gerado a partir das demais coleções; quando o painel ganhar
um "Publicar vitrine", é ele que o reescreve.

| campo | tipo | conteúdo |
|---|---|---|
| `versao` | number | versão do formato (2: a 1 não tinha `analises`) |
| `fonte` | string | de onde os números vieram |
| `hero_logos` | string[] | as logos da barra institucional do hero, entre `gov`, `capes`, `ufg`, `prpg`, `sri`. **São da rede, não do sistema**: rede que não declarar abre sem logo nenhuma |
| `cor_primaria` | string | a cor da rede, `#rrggbb` |
| `anos` | number[] | os exercícios com orçamento |
| `ies` | object[] | `{ sigla, nome, papel, uf, municipio, ordem, ppgs, notas: { '7': n, … }, cor, logo }` — uma por instituição, na ordem de `diagnostico.ordem`, com a cor que o painel também usa; `logo` é o caminho da marca (`/assets/img/ies/<slug>.png`) quando o repositório a tem, e a legenda do mapa vira a fileira de logos (coordenadora à parte, associadas em grupo); `site` é o portal oficial, do campo `site` de `/assets/dados/instituicoes.json`, e com ele a logo vira link (nova aba) |
| `ppgs` | object[] | `{ ppg, ies, nota, temas[], orcamento? }` — os PPGs do Anexo I. `orcamento` (desde 10/2026, `atualizar.py` a partir de `dados/ppgs-orcamento.json`): `{ anos[], bolsas[], missoes_trabalho[], manutencao_projetos[], total[] }` por exercício, `totais { bolsas, missoes_trabalho, manutencao_projetos, total }` e `cotas { doutorado_sanduiche_brasil, doutorado_sanduiche_exterior, capacitacao, prof_visitante_brasil, total }`: o rateio estimado por programa que a abertura abre ao clicar no nome do PPG |
| `ppgs_orcamento` | object | `{ anos[], total, nota, fonte }` — a ressalva que a abertura mostra na caixa do PPG: o rateio por programa é estimativa (anterior à conversão final das bolsas de 2027) e o teto que vale é o do tema |
| `comite` | object | `{ instituicoes: [{ ies, papel, rubricas: [{ rubrica, valores[por ano], total }] }], total }` — as linhas de orçamento de escopo `ies`, com uma linha `Total` por instituição |
| `temas` | object[] | `{ tema, numero, coordenador, ies_participantes[], ods[], politicas[], acoes, indicadores, rubricas: [{ rubrica, valores[por ano], total }] }` — as linhas de escopo `tema` |
| `resumo` | object | `{ rubricas: [{ rubrica, total }], total_temas, total }` |
| `analises` | object | os três painéis explicativos da abertura, já contados: `ods { temas, itens: [{ num, nome, temas }], ausentes: [{ num, nome }] }` e `politicas { temas, total, itens: [{ sigla, nome, temas }] }` (em quantos temas cada um aparece, nomes dos catálogos `/assets/dados`, do mais citado ao menos), e `bolsas { grupos: [{ chave, nome, cotas, valor, modalidades: [{ chave, nome, cotas, valor }], destinos: [{ chave, nome, cotas }] }] }`, com um grupo `rede` (tudo), um `comite_gestor` e um `tema-<n>` por tema, que é o filtro do painel. Rótulos de apresentação já resolvidos: a abertura não carrega catálogo nenhum |

Só o Comitê Administrativo (e a plataforma) escreve. Está **fora** das faixas
de `db.js`: nenhuma tela interna lê daqui, e a abertura lê sem passar por
`carregar()`.

### `membros` — quem tem acesso, desde quando, e com que comprovante

A pessoa vive em `usuarios/{uid}` (raiz, global, uma por sistema). O **vínculo**
dela com esta rede vive aqui — por isso exportar ou apagar um cliente leva os
vínculos junto.

**Não existe `redes/{rede}/usuarios`.** Havia um módulo Usuários, com tela,
rota e coleção por rede; ele foi removido. Quem gere pessoas é
Configurações → Membros, pela callable `cadastrarMembro`, e o que aquele módulo
guardava está na segunda tabela deste verbete. A raiz `usuarios/{uid}` é outra
coisa e continua existindo: é a identidade global, escrita só pelo Admin SDK —
não há `match /usuarios` em `firestore.rules`, então o navegador não a lê nem a
escreve.

Escrita **sempre** por callable: `firestore.rules` tem `allow write: if false`
em `redes/{rede}/membros/{uid}`, porque cadastrar exige validar hierarquia,
exigir o comprovante e acrescentar ao histórico de forma atômica — coisa que
regra não faz.

Das três rotas, **duas têm chamador**: `cadastrarMembro`
(`assets/membros-ui.js` e a tela `/plataforma`) e `desativarMembro`
(`assets/membros-ui.js`). `alterarMembro` existe no backend
(`automacao/services/membros_service.py` e `automacao/routers/membros.py`) e no wrapper `assets/callables.js`, mas
nenhuma tela a chama. Na prática, **hoje não se troca o papel de um membro pela
interface**: `cadastrarMembro` recusa quem já é membro ativo com a mensagem
"Use alterarMembro para trocar o papel", e o caminho que resta é desativar e
cadastrar de novo — o que registra saída e reentrada no `historico`, não a
troca. Quem for ligar a tela ao `alterarMembro` fecha essa lacuna sem tocar no
backend.

O `uid` não é só cópia do id do documento: é o campo pelo qual `minhasRedes`
consulta `membros` por `collectionGroup`, e a consulta depende do
`fieldOverride` de escopo `COLLECTION_GROUP` declarado em
`firestore.indexes.json`. Id de documento não é filtrável entre coleções — daí
o campo repetido.

| campo | tipo | conteúdo |
|---|---|---|
| `uid` | string | id da identidade global |
| `nome` / `email` | string | desnormalizados, para listar sem join |
| `papel` | string | `comite_administrativo` \| `comite_gestor` \| `coord_tema` \| `representante_programa` \| `responsavel_plano_acao` \| `beneficiario` (Nível global: `usuarios.plataforma = true` para Administrador do Sistema) |
| `ies_origem` | string | sigla |
| `tema_id` / `projeto_id` | string \| null | escopo, quando o papel exige |
| `cadastrado_por` | string | uid de quem cadastrou |
| `cadastrado_por_nome` | string | nome, congelado no momento do ato |
| `cadastrado_em` | timestamp | |
| `documento` | object | `{ tipo, arquivo, nome_original, hash_sha256, enviado_em }` — comprova o papel; **obrigatório** para CA, CG e coord. de tema |
| `ativo` | boolean | `false` tira o acesso sem apagar o registro |
| `data_inicio` | string | `'AAAA-MM-DD'` |
| `data_fim` | string \| null | preenchido na desativação |
| `desativado_por` | string \| null | uid |
| `motivo_saida` | string \| null | obrigatório ao desativar |
| `documento_prazo` | string \| null | `'AAAA-MM-DD'`. O dia em que a comprovacao do papel vence. So' existe quando o papel exige documento e ele NAO veio no cadastro — quem entrou com a ata na mao nao tem prazo a cumprir. Escrito por `cadastrarMembro`, apagado por `cobrarDocumentoMembro` quando o documento chega |
| `suspenso_por` | string \| null | `'documento'` quando o acesso caiu por falta da comprovacao no prazo. Distingue a tranca automatica da desativacao feita por alguem, que tem `motivo_saida` e `desativado_por` |
| `suspenso_em` | timestamp \| null | quando a suspensao automatica ocorreu |
| `historico` | object[] | append-only: `{ acao, por, por_nome, em, detalhe, documento }` |

**Campos de domínio** — o que se sabe da pessoa, além do vínculo em si. É o
conteúdo que o módulo Usuários registrava antes de ser removido; ele passou
para cá em vez de sumir junto com a tela.

| campo | tipo | conteúdo |
|---|---|---|
| `nome` | string | nome |
| `email` | string | **chave natural única** |
| `ies` | string | sigla; popula o filtro |
| `papeis` | string[] | `'comite_gestor'` \| `'comite_administrativo'` \| `'coord_tema'` \| `'representante_programa'` \| `'responsavel_plano_acao'` \| `'beneficiario'` |
| `encerrado` | boolean | opcional; ocultos por padrão |
| `atribuicoes` | object | Responsabilidades do ator e o objeto que ele coordena ({ responsabilidades: string, temas: string[], projetos: string[], data_designacao }). O organograma avaliado exige responsabilidade por ator e a designacao formal dos representantes. *(recomendado)* Consolidou o campo solto `responsabilidades`, que já era uma chave deste objeto. |
| `beneficiario_id` | string | Id de beneficiarios da mesma pessoa. O SCHEMA declara que os dois cadastros 'hoje nao se ligam'. *(recomendado)* |
| `cargo` | string | Cargo/funcao que da assento no Comite Gestor: 'pro_reitor_ppg' \| 'responsavel_ri' \| outro. A composicao do Comite Gestor e obrigatoriamente 1 pro-reitor de pesquisa e pos-graduacao + 1 responsavel pelo setor de relacoes internacionais por IES, e a indicacao do responsavel de RI e nominal. |
| `cpf` | string | CPF e a chave de identificacao de pessoa em todo o Sistema Global: delegacao de acesso, membro do Comite Gestor, coordenador de tema e integrante do Comite Administrativo sao cadastrados por CPF (o nome carrega automaticamente). |
| `dados_contato` | object | { telefones: string[], endereco: { logradouro, numero, complemento, bairro, cep, municipio, uf } }. Os 'dados complementares' do beneficiario sao de preenchimento obrigatorio no SIPREC e BLOQUEIAM a finalizacao da prestacao de contas. |
| `data_indicacao` | string | Data de indicacao e data de substituicao do membro. As indicacoes nominais podem ser alteradas a qualquer momento conforme a composicao institucional vigente, e as responsabilidades de cada membro do Comite Administrativo tem de estar definidas. *(recomendado)* |
| `delegacao_acesso` | object[] | [{ cpf_delegado, nome, inicio, fim }] — pessoas a quem o Pro-reitor delegou acesso ao formulario, com data de inicio e fim do acesso. E um controle de quem pode escrever em nome da IES; o schema so tem 'encerrado' booleano. *(sugerido)* |
| `elegibilidade` | object | { vinculo_permanente: boolean, aposentado: boolean, ppg: string } — condicoes de elegibilidade que a CAPES impoe ao coordenador de tema e que a rede precisa poder comprovar/auditar. Sem esses campos nao ha como verificar quem pode ou nao ser indicado. *(recomendado)* Consolidou o booleano solto `vinculo_permanente`, que já era uma chave deste objeto. |
| `mandato` | object | {inicio, fim, comunicado_capes_em} — periodo de exercicio no cargo e data da comunicacao formal a CAPES da substituicao. A transferencia da gestao da Rede so se opera a partir do momento em que a CAPES e formalmente comunicada, o que torna essa data juridicamente relevante. |
| `prestacao_contas_substituicao` | object | {devida: boolean, prazo, data_envio, status} — o gestor substituido deve prestar contas a CAPES dos recursos que recebeu durante o periodo em que exerceu a funcao. *(recomendado)* |
| `tema` | string | Tema estrategico ao qual o coordenador de tema esta vinculado. papeis[] tem 'coord_tema' mas nada diz de qual tema; o cadastro no Sistema Global exige selecionar Tema + Instituicao para cada coordenador. Casa com temas.nome. |
| `titularidade` | string | 'titular' \| 'suplente', acompanhado de 'cargo' (ex.: pro-reitor de pesquisa e pos-graduacao, responsavel pelo setor de relacoes internacionais, area tecnica). O cadastro do TED no SIMEC exige nomear gestor responsavel titular E suplente e a area tecnica responsavel. |
| `lattes_id` | string | ID Lattes, quando o membro também for pesquisador da rede. |
| `orcid_id` | string | ORCID iD, quando aplicável. |

**Desativar nunca apaga.** As aprovações de pedido, validações de produção e
atas que a pessoa assinou apontam para o `uid` dela; apagar o vínculo
transformaria "aprovado por Fulano" em referência órfã — exatamente o que uma
auditoria vai querer conferir. O período de uso fica legível em
`data_inicio` → `data_fim`.

O documento comprobatório fica no Storage em
`redes/{rede}/membros/{uid}/{arquivo}`, e não pode ser excluído pelo cliente.

**`notificacoes`** — subcoleção ou feed de avisos do vínculo, servido por
`GET /api/membros/{rede}/notificacoes`. É o que o sino da barra superior (`nav.js`) lê.
Quem cria é sempre o servidor, e os registros contêm `tipo`, `titulo`,
`mensagem`, `link` do módulo, `rede`, `lida: false`, `created_at` e um `meta`
opcional. Ao cliente a API permite marcar como lida (`PUT /api/membros/{rede}/notificacoes/{id}/lida`).

Mora sob o vínculo, e não sob a identidade global, porque em
`usuarios/{uid}/notificacoes` o aviso era gravado e **nunca podia ser lido**:
não há `match /usuarios` em `firestore.rules`, e o padrão do Firestore é negar.
Aqui, além de ter leitor — só o dono; nem o CA que enxerga o vínculo pela
hierarquia entra —, o aviso some junto com a rede quando um cliente é removido.

### `gestores` — regra, faixa, e nada mais

Tem regra própria em `firestore.rules` (leitura para a plataforma ou membro da
rede; criação, alteração e exclusão só para o admin do portal) e está nas duas
listas de faixa de `assets/db.js` — `FAIXA_REDE`, ao lado de `temas` e
`planos`, e `ESCRITA_ADMINISTRATIVA`.

Fora isso, **nada**: nenhuma tela lê, nenhuma callable escreve, nenhum coletor
grava, e ela não tem aba na planilha de conferência. A única outra aparição no
repositório é `functions/test/isolamento.test.ts`, que cria um documento só para
provar que membro de outra rede não o lê — o `{ nome: 'Coordenacao GAIA' }` de
lá é fixture inventado para o teste, não um campo definido em lugar nenhum.

O verbete existe para dizer exatamente isso — sem ele, a próxima leitura do
`firestore.rules` faz supor que há dado aqui. Quem for usá-la define o formato
do zero, sem campo herdado a respeitar. Quem for removê-la precisa tirar três
coisas juntas: o `match /gestores/{docId}`, as duas menções em `db.js` e o nome
dentro da exclusão do match genérico
(`!(colecao in ['membros', 'gestores', 'temas', 'projetos'])`) — é essa
exclusão que impede a regra ampla de anular a estreita, já que match no
Firestore é OR.

### `solicitacoes_comite_gestor` — indicação pública, sem login

O formulário público `/{rede}/comite-gestor` não exige sessão. Serve os DOIS papéis
"de rede inteira" — Comitê Gestor e Comitê Administrativo —, e por isso o formulário não
cadastra ninguém sozinho, em nenhum dos dois: grava aqui, e é o Comitê
Administrativo quem cadastra formalmente pelo fluxo padrão de membros.

> [!NOTE]
> O bloco de visualização e descarte destas solicitações que ficava na tela
> `/{rede}/configuracoes` foi removido da interface visual para simplificar a gestão.
> O endpoint público e a coleção continuam existindo na base de dados para auditoria.

| campo | tipo | conteúdo |
|---|---|---|
| `papel` | string | `comite_gestor` \| `comite_administrativo` — para qual dos dois é a indicação |
| `cargo` | string | `pro_reitor_ppg` \| `responsavel_ri` \| `outro` — função institucional |
| `nome` | string | nome de quem está sendo indicado |
| `vinculo_institucional` | string | texto livre — a instituição de origem |
| `email` | string | |
| `telefone` | string | |
| `documento` | object | `{ tipo, arquivo, nome_original }` — `tipo` é `declaracao_chefia` \| `portaria_designacao` \| `outro`; `arquivo` é o caminho do arquivo no volume local (`/uploads/{rede}/solicitacoes_comite_gestor/`) |
| `status` | string | sempre `'pendente'` — a solicitação é mantida ou descartada |
| `criado_em` | timestamp | |

Escrita pública pela rota de submissão (`/api/functions/solicitarComiteGestor` ou endpoint equivalente), sem exigir autenticação. O documento anexado mora no volume isolado de uploads.

---

## Coleta e raspagem

### `config_coleta` — uma IES por documento, id = sigla

Onde a rede diz de qual domínio é cada instituição. É dado **da rede**: cada
cliente tem IES diferentes.

| campo | tipo | conteúdo |
|---|---|---|
| `dominio` | string | domínio da instituição (ex.: `ufg.br`) — **o único campo lido**: `ppgs_urls.py` monta `{sigla → domínio}` daqui e é por ele que acha a receita. Documento sem `dominio` é ignorado; nenhum documento com `dominio` faz a coleta parar com "nenhuma IES em config_coleta/" |
| `ies` | string | sigla — redundante com o id do documento, que é a própria sigla (`ppgs_urls.py` usa o id, em maiúsculas, e não este campo) |
| `ativo` | boolean | proposto. Nada o consulta: desmarcar não tira a IES da coleta. Para tirar, apagar o documento ou esvaziar `dominio` |

Não há tela: `config_coleta` não aparece em `assets/cadastro-campos.js` nem em
módulo nenhum. Hoje se popula pelo console do Firestore ou pelo Admin SDK.

**Onde NÃO ficam as regras de raspagem.** `padroes_ppg` e `rotas_idioma` são da
receita, não da IES: quem os lê é `_lib/receitas.py` sobre o documento de
`receitas_scraping`, porque a unidade da raspagem é o domínio e não a
instituição. E `respeitar_robots` / `intervalo_ms` não existem como decisão de
cadastro: `_lib/web.py` lê o `robots.txt` de cada host sempre, obedece a
`Crawl-delay` quando ela pede mais, e nunca desce abaixo de
`CGT_INTERVALO_DOMINIO_S` (2 s por padrão). Não há campo que desligue nem que
afrouxe isso — e é assim de propósito: o User-Agent identifica a Qaleph, e um
bloqueio aplicado a ele atingiria todos os clientes de uma vez.

### `receitas_scraping` — GLOBAL, fora de `redes/`; id = domínio

Como raspar cada domínio. **A unidade é o domínio, não a página**: os 31 PPGs
da UFG compartilham CMS e rota de tradução, então uma receita atende os 31. E
como a mesma IES aparece em mais de uma rede, a receita escrita para um
cliente já serve o próximo — por isso é conhecimento da plataforma, não dado
do cliente.

| campo | tipo | conteúdo |
|---|---|---|
| `dominio` | string | id do documento |
| `estrategia` | string | `padrao` (URL derivável do nome) \| `catalogo` (há página que lista os programas) \| `manual` (só CSV) |
| `padroes_ppg` | string[] | só em `padrao` |
| `catalogo_url` | string | só em `catalogo` — a página que lista os programas |
| `catalogo_regex_link` | string | filtra quais links do catálogo interessam; sem ele vêm centenas de links de menu |
| `deteccao` | string | `hreflang` \| `rota` \| `seletor` |
| `rotas_idioma` | string[] | rotas a testar |
| `seletor_link_idioma` | string | regex que captura o href do trocador de idioma |
| `observacao` | string | por que esta receita é assim |
| `ativa` | boolean | receita inativa manda o domínio para a fila |
| `ppgs_atendidos` | number | quantas páginas ela já resolveu |
| `validada_em` | timestamp | |

### `plataforma_fila_receitas` — GLOBAL; id = domínio

O que falta a plataforma resolver. O trigger `onLinkPpgCadastrado` **agrupa
por domínio**: 31 links da UFG cadastrados de uma vez viram um item, não 31
avisos. Domínio que já tem receita ativa nunca chega aqui — o trabalho manual
é proporcional a domínios novos, não a páginas cadastradas.

| campo | tipo | conteúdo |
|---|---|---|
| `dominio` | string | id |
| `redes` | string[] | quais redes estão esperando |
| `ppgs_aguardando` | number | quantas páginas dependem desta receita |
| `exemplo_url` | string | uma amostra, para abrir e inspecionar sem procurar |
| `status` | string | `pendente` \| `em_analise` \| `resolvido` |
| `esqueleto` | object | receita em branco, pronta para preencher |
| `detectado_em` | timestamp | |
| `atualizado_em` | timestamp | |

---

## Catálogos da raiz

Três coleções fora de `redes/`, cada uma com regra própria em
`firestore.rules`. São catálogos de referência — a mesma lista serve todas as
redes, e por isso não se duplicam por cliente.

**As três estão vazias de código.** Nenhuma tela, callable, ferramenta ou
coletor deste repositório lê ou escreve qualquer uma delas; o que existe é a
regra, e a intenção declarada no comentário ao lado dela. Onde os módulos hoje
precisam desses dados, guardam o valor direto no documento — sigla de IES como
texto, ODS como `number[]` de 1 a 17, política como sigla do Anexo IV — sem
consultar catálogo nenhum. Quem for ligá-los tem duas decisões pela frente:
qual o formato do documento, e se as coleções que hoje guardam o valor passam a
guardar o id.

| coleção | id | leitura | escrita |
|---|---|---|---|
| `ies` | slug da instituição | qualquer um, sem login | admin do portal |
| `ods` | id do objetivo | autenticados | admin do portal |
| `politicas_publicas` | id da política | autenticados | admin do portal |

### `ies` — catálogo de instituições

Único dos três com `allow read: if true`: a regra foi escrita para alimentar
seletor público. Não confundir com o campo `ies` das coleções de rede (sigla,
e o **escopo** por onde a regra apara o que cada IES vê), nem com o registro
`ies` de `curriculo_internacional`. As siglas que o sistema usa hoje são
digitadas em cada coleção e conferidas por convenção — é o que a nota do topo
sobre `UFG` × `ufg` está pedindo, e é o que um catálogo resolveria.

### `ods` — os 17 Objetivos da Agenda 2030

Lista fixa. Os módulos guardam `ods` como `number[]` de 1 a 17
(`temas.ods`, `planos.ods`, `producao_cientifica.ods`), não como ids deste
catálogo. Nada no código lê este catálogo: a lista de 17 que os formulários
mostram é fixa no JS.

### `politicas_publicas` — as políticas do Anexo IV

Lista mutável: muda conforme o edital, e é por isso que não é taxonomia fixa no
JS como as 7 dimensões do Anexo III. `temas.politicas` e `planos.politicas`
guardam as siglas (`PNEDH`, `PNDR`, …), não ids. Vale aqui a mesma observação
de `ods`: nada no código consulta este catálogo.

---

## Como se cruzam

### Por id de documento

O núcleo pessoa / projeto / bolsa usa o `id` do documento como chave. Referência
de verdade, não texto:

```
beneficiarios/{id}
        ▲                    ▲
        │                    │
bolsas               projetos
  .beneficiario_id         .beneficiarios[]   (array de ids)
```

Consequências:

- **o `id` de um beneficiário é permanente.** Apagar e recriar a pessoa quebra
  as bolsas e os projetos que apontam para ela
- **o Firestore não valida a referência.** Um id inexistente em
  `projetos.beneficiarios[]` não dá erro — a pessoa só some da contagem. Quem
  importar precisa conferir
- **remover um beneficiário exige limpar as duas pontas**: as bolsas dele e o
  array de cada projeto onde aparece

### Por texto

O resto do sistema cruza por texto, que precisa bater exatamente:

```
temas.nome  ←→  planos.tema
                     ←→  producao_cientifica.tema
                     ←→  orcamento.nome  (escopo='tema')
                     ←→  projetos.tema
                     ←→  membros.tema_id   (do Coord. de Tema)

planos/{id}  ←  projetos.plano_id   (id de documento, e não texto)

sigla de IES  →  usada igual em: orcamento, plano_acao_pei, dimensoes_baseline,
                 diagnostico.sigla, convenios, beneficiarios, projetos, membros,
                 comunicacao, comunicacao_ppgs, curriculo_internacional, pedidos

membros.email  →  chave natural das pessoas dos comitês
```

`membros` (quem tem acesso à rede) e `beneficiarios` (pessoas dos projetos) são
cadastros separados e hoje não se ligam. Se a mesma pessoa aparecer nos dois,
não há nada que os una automaticamente: `membros.beneficiario_id` está proposto
no verbete de `membros` e não existe em código.

## Ordem sugerida para popular

1. `temas` — os temas são referenciados por orçamento, produção, planos e
   projetos, e o vínculo do Coord. de Tema aponta para o `nome` de um deles
2. `diagnostico` — define as IES e suas siglas
3. `planos` — as ações de cada tema; só existem depois do tema
4. `orcamento`, `dimensoes`, `dimensoes_baseline`
5. **`beneficiarios`** — precisa existir antes das duas seguintes, que
   guardam os ids dele
6. `projetos` e `bolsas`
7. o resto, em qualquer ordem

O painel só fica completo quando 1-4 existirem: ele agrega os outros módulos.

---

## Gerenciamento de Uploads (`arquivos`)

Os conteúdos binários de anexos (Termos, Atas, Comprovações, Editais, Dossiês de Pedidos, etc.) **nunca** são armazenados dentro do PostgreSQL.

1. **Armazenamento Físico (`UPLOAD_DIR`)**:
   - Os arquivos são gravados localmente no diretório configurado por `UPLOAD_DIR` (padrão `./uploads/` ou `/app/uploads` no container) com nome único gerado via `UUIDv4` (preservando a extensão segura), evitando colisão de nomes.
2. **Tabela Relacional `arquivos`**:
   - Armazena exclusivamente os metadados do arquivo:
     | coluna | tipo | descrição |
     |---|---|---|
     | `id` | `UUID` (PK) | Identificador único do arquivo (`UUIDv4`) |
     | `nome_original` | `VARCHAR(500)` | Nome original enviado pelo usuário |
     | `caminho_relativo` | `VARCHAR(500)` | Caminho relativo dentro de `UPLOAD_DIR` |
     | `mime_type` | `VARCHAR(255)` | Content-Type do arquivo |
     | `tamanho_bytes` | `BIGINT` | Tamanho em bytes |
     | `data_upload` | `TIMESTAMPTZ` | Data/hora do envio |
3. **Endpoints de Upload e Download**:
   - `POST /api/upload`: recebe `multipart/form-data`, grava o arquivo físico com nome UUIDv4 em `UPLOAD_DIR`, registra os metadados na tabela `arquivos` e retorna o `id` (`UUID`) do arquivo.
   - `GET /api/files/{id}`: localiza o registro em `arquivos` e serve o arquivo físico via `FileResponse`.
4. **Referência nos Formulários e Endpoints de Negócio**:
   - Campos de anexo nos formulários e payloads de negócio enviam e persistem apenas o `id` (ou array de `id`s) retornado pelo `POST /api/upload`.

---

## Dicionário relacional gerado (estado atual do banco)

Seção gerada a partir do schema PostgreSQL vigente (`alembic upgrade head`): **91 tabelas**, 1539 colunas. É a fonte canônica de tipos, nulabilidade e chaves; os verbetes acima descrevem o conteúdo de negócio de cada entidade. Tabelas com `rede_id` são particionadas por rede.


### `acoes_comunicacao`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,tema.nome,tema.rede_id |
| `data_publicacao` | date | não |  |
| `tipo_midia` | varchar(32) | não |  |
| `idioma` | varchar(32) | não |  |
| `titulo_acao` | varchar(500) | não |  |
| `url_comprovacao` | varchar(500) | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `instituicao_id` | varchar(64) | sim | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `cita_capes` | boolean | não |  |
| `canal` | varchar | sim |  |
| `autor` | varchar | sim |  |
| `destaque` | boolean | não |  |
| `resumo` | text | sim |  |
| `link_ok` | boolean | sim |  |
| `link_status` | integer | sim |  |
| `link_verificado_em` | timestamptz | sim |  |

### `acolhimento_iah`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,tema.nome,tema.rede_id |
| `ies` | varchar(64) | sim |  |
| `instituicao_id` | varchar(64) | sim | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `tipo` | varchar(128) | sim |  |
| `titulo` | varchar(500) | sim |  |
| `data_inicio` | date | sim |  |
| `data_fim` | date | sim |  |
| `publico_alvo` | varchar(255) | sim |  |
| `qtd_atendidos` | integer | sim |  |
| `descricao` | text | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `dados_extras` | jsonb | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `ano` | integer | sim |  |
| `qtd_atendidos_internacional` | integer | não |  |
| `idioma_atendimento` | varchar(64) | sim |  |
| `canal_atendimento` | varchar(64) | sim |  |

### `acordos_cooperacao`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,ppg_rede.codigo_ppg,ppg_rede.rede_id,tema.nome,tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `nome_parceiro` | varchar(255) | não |  |
| `pais` | varchar(128) | não |  |
| `regiao_geografica` | varchar(64) | não |  |
| `tipo_parceria` | varchar(64) | não |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `data_inicio` | date | sim |  |
| `data_fim` | date | sim |  |
| `status` | varchar(32) | não |  |
| `descricao` | text | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `is_brics` | boolean | não |  |
| `finalidade` | varchar(64) | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `ppg_id` | varchar(128) | sim | FK → ppg_rede.codigo_ppg,ppg_rede.rede_id |
| `nivel_abrangencia` | varchar(32) | sim |  |
| `ano` | integer | sim |  |
| `fonte_externa_id` | varchar(120) | sim |  |
| `ror_id` | varchar(64) | sim |  |
| `ror_nome` | varchar(512) | sim |  |
| `ror_pais` | varchar(128) | sim |  |
| `ror_score` | numeric | sim |  |
| `instrumento` | varchar(32) | sim |  |
| `origem` | varchar(32) | sim |  |

### `alembic_version`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `version_num` | varchar(32) | não | PK |

### `arquivos`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `nome_original` | varchar(500) | não |  |
| `caminho_relativo` | varchar(500) | não |  |
| `mime_type` | varchar(255) | não |  |
| `tamanho_bytes` | bigint | não |  |
| `data_upload` | timestamptz | não |  |
| `rede_id` | varchar | sim | FK → painel_config.rede_id |

### `auditoria_acesso_dados`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `usuario_id` | uuid | sim | FK → usuarios.id |
| `tabela` | varchar(64) | não |  |
| `registro_id` | varchar | sim |  |
| `operacao` | varchar(8) | não |  |
| `rede_id` | varchar | sim | FK → painel_config.rede_id |
| `ip` | varchar(45) | sim |  |
| `ocorrido_em` | timestamptz | não |  |

### `auditoria_mutacao`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar | sim | FK → painel_config.rede_id |
| `tabela` | varchar(64) | não |  |
| `registro_id` | varchar | sim |  |
| `operacao` | varchar(8) | não |  |
| `estado_anterior` | jsonb | sim |  |
| `estado_novo` | jsonb | sim |  |
| `motivo` | text | sim |  |
| `usuario_id` | uuid | sim |  |
| `ocorrido_em` | timestamptz | não |  |

### `bancas_internacionais`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(128) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,ppg_rede.codigo_ppg,ppg_rede.rede_id,tema.nome,tema.rede_id |
| `ppg_id` | varchar(255) | não | FK → ppg_rede.codigo_ppg,ppg_rede.rede_id |
| `nivel` | varchar(32) | não |  |
| `titulo_trabalho` | varchar(500) | não |  |
| `discente_nome` | varchar(255) | não |  |
| `membro_estrangeiro_nome` | varchar(255) | não |  |
| `ies_estrangeira` | varchar(255) | não |  |
| `pais_estrangeiro` | varchar(128) | não |  |
| `data_defesa` | date | não |  |
| `formato` | varchar(64) | não |  |
| `criado_em` | timestamp | sim |  |
| `atualizado_em` | timestamp | sim |  |
| `instituicao_id` | varchar(64) | sim | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `tipo_participacao` | varchar(64) | sim |  |
| `regiao_geografica` | varchar(32) | sim |  |
| `is_brics` | boolean | não |  |

### `beneficiarios`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id,tema.nome,tema.rede_id |
| `nome` | varchar(255) | não |  |
| `vinculo` | varchar(64) | sim |  |
| `ies` | varchar(64) | sim |  |
| `ppg` | varchar(255) | sim |  |
| `genero` | varchar(64) | sim |  |
| `pcd` | varchar(32) | sim |  |
| `faixa_socioeconomica` | varchar(64) | sim |  |
| `ordem` | integer | sim |  |
| `aposentado` | boolean | sim |  |
| `cpf` | varchar(32) | sim |  |
| `data_nascimento` | date | sim |  |
| `email` | varchar(255) | sim |  |
| `endereco_brasil` | text | sim |  |
| `instituicao_exterior` | varchar(255) | sim |  |
| `nacionalidade` | varchar(128) | sim |  |
| `orcid_id` | varchar(64) | sim |  |
| `pais_residencia` | varchar(128) | sim |  |
| `passaporte` | varchar(64) | sim |  |
| `raca_cor` | varchar(64) | sim |  |
| `regime_vinculo` | varchar(64) | sim |  |
| `lattes_id` | varchar(64) | sim |  |
| `codigo_sucupira_ppg` | varchar(64) | sim |  |
| `cadastro_completo` | boolean | sim |  |
| `origem` | varchar(64) | sim |  |
| `criado_por_pedido` | varchar(128) | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `cpf_hash` | varchar(64) | sim |  |
| `base_legal_tratamento` | varchar(64) | sim |  |
| `finalidade_tratamento` | text | sim |  |
| `data_consentimento` | date | sim |  |
| `data_expurgo_prevista` | date | sim |  |
| `tema_id` | varchar | sim | FK → tema.nome,tema.rede_id |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `orcid_valido` | boolean | sim |  |
| `orcid_nome` | varchar(255) | sim |  |
| `orcid_afiliacao_atual` | varchar(512) | sim |  |
| `orcid_divergencias` | ARRAY | sim |  |
| `data_titulacao_doutorado` | varchar(10) | sim |  |
| `has_pendencia_orcid` | boolean | sim |  |
| `has_pendencia_lattes` | boolean | sim |  |
| `situacao_prestacao_contas` | varchar(32) | sim |  |
| `procurador_nome` | varchar(255) | sim |  |
| `procurador_documento` | varchar(64) | sim |  |
| `procuracao_arquivo_id` | uuid | sim | FK → arquivos.id |
| `endereco_profissional` | text | sim |  |
| `telefone` | varchar(32) | sim |  |
| `banco` | varchar(120) | sim |  |
| `agencia` | varchar(32) | sim |  |
| `conta` | varchar(32) | sim |  |
| `beneficiario_acoes_afirmativas` | boolean | sim |  |
| `carta_anuencia_brasil_arquivo_id` | uuid | sim | FK → arquivos.id |
| `carta_anuencia_exterior_arquivo_id` | uuid | sim | FK → arquivos.id |

### `bolsa_anexos`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `bolsa_id` | uuid | sim | FK → bolsas_mobilidade.id |
| `missao_id` | uuid | sim | FK → missoes_trabalho.id |
| `tipo_documento` | varchar(64) | não |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `observacao` | text | sim |  |
| `criado_em` | timestamptz | não |  |

### `bolsa_periodos`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `bolsa_id` | uuid | não | FK → bolsas_mobilidade.id |
| `ordem` | integer | não |  |
| `inicio` | date | não |  |
| `fim` | date | não |  |
| `criado_em` | timestamptz | não |  |

### `bolsas_cotas`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id |
| `ies` | varchar(64) | sim |  |
| `tema` | varchar(128) | sim |  |
| `projeto_id` | varchar(128) | sim | FK → projeto.id |
| `ano` | integer | sim |  |
| `modalidade` | varchar(128) | sim |  |
| `destino` | varchar(128) | sim |  |
| `duracao_meses` | integer | sim |  |
| `quantidade` | integer | sim |  |
| `valor_unitario` | numeric | sim |  |
| `valor_total` | numeric | sim |  |
| `valor_original_aprovado` | numeric | sim |  |
| `alocacao_instancia` | varchar(64) | sim |  |
| `alocacao_tema` | varchar(128) | sim |  |
| `alocacao_projeto_id` | varchar(128) | sim | FK → projeto.id |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |

### `bolsas_mobilidade`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,ppg_rede.codigo_ppg,ppg_rede.rede_id,tema.nome,tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `beneficiario_id` | uuid | sim | FK → beneficiarios.id |
| `beneficiario_nome` | varchar(255) | sim |  |
| `modalidade` | varchar(64) | não |  |
| `duracao_meses` | numeric | sim |  |
| `duracao_dias` | integer | sim |  |
| `tipo_fluxo` | varchar(8) | não |  |
| `pais_destino` | varchar(128) | sim |  |
| `data_inicio` | date | sim |  |
| `data_fim` | date | sim |  |
| `status` | varchar(32) | sim |  |
| `valor_mensal` | numeric | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `projeto_id` | varchar(128) | sim | FK → projeto.id |
| `origem_registro` | varchar(32) | não |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `categoria_beneficiario` | varchar(64) | sim |  |
| `pais_origem` | varchar(128) | sim |  |
| `continente` | varchar(64) | sim |  |
| `is_brics` | boolean | não |  |
| `com_acordo` | boolean | não |  |
| `acordo_id` | uuid | sim | FK → acordos_cooperacao.id |
| `ppg_id` | varchar(128) | sim | FK → ppg_rede.codigo_ppg,ppg_rede.rede_id |
| `fonte_recurso` | varchar(64) | sim |  |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `edital_interno_id` | uuid | sim | FK → editais_internos.id |
| `declaracao_ausencia_parentesco` | boolean | não |  |
| `valor_mensalidade` | numeric | sim |  |
| `valor_auxilio_deslocamento` | numeric | sim |  |
| `valor_auxilio_instalacao` | numeric | sim |  |
| `valor_seguro_saude` | numeric | sim |  |
| `valor_adicional_localidade` | numeric | sim |  |
| `is_cidade_alto_custo` | boolean | não |  |
| `moeda` | varchar(8) | não |  |
| `taxa_conversao` | numeric | sim |  |
| `valor_total_concessao` | numeric | sim |  |
| `qtd_periodos_fracionamento` | integer | não |  |
| `duracao_acumulada_meses` | numeric | sim |  |
| `bolsa_origem_id` | uuid | sim | FK → bolsas_mobilidade.id |
| `data_retorno_brasil` | date | sim |  |
| `intersticio_inicio` | date | sim |  |
| `intersticio_fim` | date | sim |  |
| `declaracao_nao_acumulacao` | boolean | não |  |
| `data_suspensao` | date | sim |  |
| `data_retomada` | date | sim |  |
| `motivo_suspensao` | varchar(64) | sim |  |
| `formato` | varchar(12) | não |  |
| `finalidade_capacitacao` | varchar(64) | sim |  |
| `qtd_dependentes` | integer | não |  |
| `valor_adicional_dependente_mensal` | numeric | sim |  |
| `valor_adicional_dependente_deslocamento` | numeric | sim |  |
| `valor_adicional_dependente_instalacao` | numeric | sim |  |
| `valor_adicional_dependente_seguro` | numeric | sim |  |
| `data_retorno_previsto` | date | sim |  |
| `situacao_retorno` | varchar(32) | sim |  |
| `intersticio_adiado_ate` | date | sim |  |
| `janela` | varchar(16) | sim |  |
| `situacao_selecao` | varchar(32) | sim |  |

### `cambio_cotacoes`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `data` | date | não | PK |
| `moeda` | varchar(8) | não | PK |
| `compra` | numeric | sim |  |
| `venda` | numeric | sim |  |
| `fonte` | varchar(32) | sim |  |
| `coletado_em` | timestamptz | sim |  |

### `catalogo_cidade_alto_custo`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `cidade` | varchar(128) | não |  |
| `pais` | varchar(128) | não |  |
| `cidade_normalizada` | varchar(128) | não |  |
| `pais_normalizado` | varchar(128) | não |  |
| `portaria` | varchar(64) | não |  |
| `ativo` | boolean | não |  |
| `criado_em` | timestamptz | não |  |

### `catalogo_grande_area_capes`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `codigo` | varchar(16) | não | PK |
| `nome` | varchar(128) | não |  |

### `catalogo_idhm_municipio`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `codigo_ibge` | varchar(7) | não | PK |
| `municipio` | varchar(255) | não |  |
| `uf` | varchar(2) | não |  |
| `idhm` | numeric | não |  |
| `ano_referencia` | integer | sim |  |

### `catalogo_item_fomento_fap`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `codigo` | varchar(48) | não | PK |
| `descricao` | text | não |  |
| `base_normativa` | varchar(32) | não |  |

### `catalogo_pais_moeda`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `pais` | varchar(128) | não | PK |
| `moeda` | varchar(8) | não |  |
| `regiao` | varchar(64) | sim |  |
| `portaria` | varchar(64) | não |  |

### `catalogo_politica_publica`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `codigo` | varchar(16) | não | PK |
| `nome` | varchar(255) | não |  |
| `ativo` | boolean | não |  |

### `catalogo_subrubrica_auxpe`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `codigo` | varchar(64) | não | PK |
| `categoria` | varchar(32) | não |  |
| `descricao` | text | não |  |
| `exige_justificativa` | boolean | não |  |
| `base_normativa` | varchar(64) | não |  |
| `ativo` | boolean | não |  |

### `catalogo_valor_beneficio`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `modalidade` | varchar(64) | sim |  |
| `beneficio` | varchar(64) | não |  |
| `moeda` | varchar(8) | não |  |
| `regiao` | varchar(64) | sim |  |
| `condicao_familiar` | varchar(32) | sim |  |
| `valor` | numeric | não |  |
| `portaria` | varchar(64) | não |  |
| `vigencia_inicio` | date | não |  |
| `ativo` | boolean | não |  |
| `criado_em` | timestamptz | não |  |

### `catalogo_vedacao`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `codigo` | varchar(32) | não | PK |
| `descricao` | text | não |  |
| `base_normativa` | varchar(128) | não |  |
| `contrapartida_obrigatoria` | boolean | não |  |
| `ativo` | boolean | não |  |

### `chamados`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não |  |
| `tipo` | varchar(32) | sim |  |
| `texto` | text | sim |  |
| `situacao` | varchar(32) | não |  |
| `uid` | varchar(255) | sim |  |
| `email` | varchar(255) | sim |  |
| `nome` | varchar(255) | sim |  |
| `rede` | varchar(64) | sim |  |
| `assunto` | varchar(512) | sim |  |
| `resposta` | text | sim |  |
| `resolvido_em` | timestamptz | sim |  |
| `resolvido_por` | varchar(255) | sim |  |
| `avisado_em` | timestamptz | sim |  |
| `dados_extras` | jsonb | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |

### `coletor_execucoes`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `rede_id` | varchar(64) | não | PK |
| `nome` | varchar(64) | não | PK |
| `descricao` | text | sim |  |
| `ultima_execucao` | timestamptz | sim |  |
| `duracao_s` | numeric | sim |  |
| `lidos` | integer | sim |  |
| `escritos` | integer | sim |  |
| `erros` | integer | sim |  |
| `total` | integer | sim |  |
| `avisos` | ARRAY | sim |  |
| `ok` | boolean | sim |  |

### `comites`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id |
| `tipo_comite` | varchar(32) | não |  |
| `descricao` | text | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `ano_vigencia` | integer | sim |  |
| `arquivo_ato_criacao_id` | uuid | sim | FK → arquivos.id |

### `comparativo_producao_bases`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `rede_id` | varchar(64) | não | PK |
| `ies` | varchar(64) | não | PK |
| `nome` | varchar(255) | sim |  |
| `papel` | varchar(32) | sim |  |
| `openalex_id` | varchar(64) | sim |  |
| `ror` | varchar(64) | sim |  |
| `scopus_total` | integer | sim |  |
| `scopus_coautoria_int` | integer | sim |  |
| `scopus_pct_coautoria` | numeric | sim |  |
| `scopus_nota_d6` | integer | sim |  |
| `openalex_total` | integer | sim |  |
| `openalex_coautoria_int` | integer | sim |  |
| `openalex_pct_coautoria` | numeric | sim |  |
| `openalex_nota_d6` | integer | sim |  |
| `openalex_por_ano` | jsonb | sim |  |
| `periodo` | varchar(32) | sim |  |
| `atualizado_em` | timestamptz | sim |  |

### `compartilhamento_infraestrutura`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(128) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,tema.nome,tema.rede_id |
| `ies_cedente_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `ies_beneficiaria_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `tipo_infraestrutura` | varchar(64) | não |  |
| `descricao_uso` | text | sim |  |
| `qtd_beneficiarios` | integer | sim |  |
| `ano` | integer | sim |  |
| `evidencia_arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |

### `comunicacao_ppgs`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id,tema.nome,tema.rede_id |
| `ies` | varchar(64) | sim |  |
| `ppg` | varchar(255) | sim |  |
| `nota` | varchar(16) | sim |  |
| `idiomas` | jsonb | sim |  |
| `link` | varchar(500) | sim |  |
| `traducao_verificada_em` | date | sim |  |
| `situacao_pagina` | varchar(64) | sim |  |
| `observacoes` | text | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `codigo_sucupira` | varchar(32) | sim |  |
| `area` | varchar(255) | sim |  |
| `nota_ciclo` | varchar(16) | sim |  |
| `uf` | varchar(2) | sim |  |
| `municipio` | varchar(255) | sim |  |
| `link_original` | varchar(1024) | sim |  |
| `link_original_ok` | boolean | sim |  |
| `link_original_candidatos` | jsonb | sim |  |
| `dominio` | varchar(255) | sim |  |
| `traduzido` | boolean | sim |  |
| `traducao_confianca` | varchar(32) | sim |  |

### `config_coleta_ies`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `rede_id` | varchar(64) | não | PK |
| `ies` | varchar(64) | não | PK |
| `dominio` | varchar(255) | não |  |

### `contrapartidas`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id,tema.nome,tema.rede_id |
| `ies` | varchar(64) | não |  |
| `descricao` | text | não |  |
| `valor_estimado` | numeric | não |  |
| `exercicio` | integer | não |  |
| `responsavel` | varchar(255) | sim |  |
| `status` | varchar(32) | não |  |
| `comprovacao` | text | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `codigo_contrapartida` | varchar(64) | sim |  |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `obrigatoria` | boolean | não |  |

### `cotutelas_dupla_titulacao`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,ppg_rede.codigo_ppg,ppg_rede.rede_id,tema.nome,tema.rede_id |
| `ppg_id` | varchar(64) | não | FK → ppg_rede.codigo_ppg,ppg_rede.rede_id |
| `instituicao_id` | varchar(64) | sim | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `tipo_titulacao` | varchar(32) | não |  |
| `ies_estrangeira` | varchar(255) | não |  |
| `qtd_alunos_beneficiados` | integer | não |  |
| `ano_referencia` | integer | sim |  |
| `descricao` | text | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `arquivo_id` | uuid | sim | FK → arquivos.id |

### `despesa_vedacao_checklist`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `despesa_id` | uuid | não | PK FK → despesas.id |
| `vedacao_codigo` | varchar(32) | não | PK FK → catalogo_vedacao.codigo |
| `verificado` | boolean | não |  |
| `verificado_por` | varchar(255) | sim |  |
| `verificado_em` | timestamptz | sim |  |

### `despesas`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,tema.nome,tema.rede_id |
| `ies` | varchar(64) | sim |  |
| `tema` | varchar(128) | sim |  |
| `projeto_id` | varchar(128) | sim | FK → projeto.id |
| `pedido_id` | varchar(128) | sim |  |
| `data_despesa` | date | sim |  |
| `tipo_despesa` | varchar(128) | sim |  |
| `subtipo_despesa` | text | sim |  |
| `forma_pagamento` | varchar(64) | sim |  |
| `numero_comprovante` | varchar(128) | sim |  |
| `declaracao_ausencia_parentesco` | boolean | não |  |
| `valor` | numeric | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `orcamento_id` | varchar | sim | FK → orcamento.id |
| `instituicao_id` | varchar(64) | sim | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `exercicio` | integer | sim |  |
| `rubrica` | varchar(64) | sim |  |
| `meio_pagamento_auxpe` | varchar(64) | sim |  |
| `vedacao_verificada` | boolean | sim |  |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `repasse_id` | uuid | sim | FK → repasses.id |
| `subrubrica_codigo` | varchar(64) | sim | FK → catalogo_subrubrica_auxpe.codigo |
| `justificativa_necessidade` | text | sim |  |
| `favorecido_documento` | varchar(20) | sim |  |
| `favorecido_nome` | varchar(255) | sim |  |
| `favorecido_tipo_documento` | varchar(8) | sim |  |
| `chave` | varchar(160) | sim |  |
| `status` | varchar(32) | sim |  |
| `descricao` | text | sim |  |
| `fonte` | varchar(32) | sim |  |
| `natureza_despesa` | varchar(32) | sim |  |
| `beneficiario_id` | varchar(128) | sim |  |
| `cancelada` | boolean | sim |  |
| `dados_extras` | jsonb | sim |  |
| `moeda` | varchar(8) | sim |  |
| `valor_moeda_original` | numeric | sim |  |
| `taxa_conversao` | numeric | sim |  |
| `favorecido_socios_declarados` | boolean | não |  |
| `plano_trabalho_id` | uuid | sim | FK → plano_trabalho_anual.id |

### `devolucoes`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar | não | FK → painel_config.rede_id,tema.nome,tema.rede_id |
| `relatorio_id` | uuid | sim | FK → relatorios_prestacao_contas.id |
| `orcamento_id` | varchar | sim | FK → orcamento.id |
| `ies` | varchar | sim |  |
| `tema_id` | varchar | sim | FK → tema.nome,tema.rede_id |
| `exercicio` | integer | não |  |
| `valor` | numeric | não |  |
| `motivo` | text | não |  |
| `numero_gru` | varchar(64) | sim |  |
| `data_devolucao` | date | não |  |
| `comprovante_arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |

### `diagnostico_bloco_status`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `rede_id` | varchar | não | PK FK → painel_config.rede_id |
| `ies` | varchar | não | PK |
| `bloco` | varchar(48) | não | PK |
| `nao_possui` | boolean | não |  |
| `concluido` | boolean | não |  |
| `atualizado_em` | timestamptz | sim |  |

### `diagnostico_ies`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `ies` | varchar(64) | não | PK |
| `rede_id` | varchar(64) | não | PK FK → painel_config.rede_id |
| `papel` | varchar(64) | sim |  |
| `is_coordenadora` | boolean | não |  |
| `possui_centro_idiomas` | boolean | não |  |
| `possui_unidade_relacoes_internacionais` | boolean | não |  |
| `municipio` | varchar(255) | sim |  |
| `uf` | varchar(2) | sim |  |
| `status` | varchar(32) | sim |  |
| `data_envio` | date | sim |  |
| `base` | ARRAY | sim |  |
| `atual` | ARRAY | sim |  |
| `anuencia_proposta` | jsonb | sim |  |
| `apoio_fap` | jsonb | sim |  |
| `cnpj` | varchar(14) | sim |  |
| `contrapartidas` | jsonb | sim |  |
| `cotutela_dupla_titulacao` | jsonb | sim |  |
| `curriculo_lingua_estrangeira` | jsonb | sim |  |
| `dirigente_maximo` | jsonb | sim |  |
| `endereco_sede` | varchar(255) | sim |  |
| `instrumento_repasse` | jsonb | sim |  |
| `integracao_sociedade_civil` | jsonb | sim |  |
| `natureza_juridica` | varchar(128) | sim |  |
| `nome_completo` | varchar(255) | sim |  |
| `outras_iniciativas` | text | sim |  |
| `outras_redes` | jsonb | sim |  |
| `pdi` | jsonb | sim |  |
| `periodos_apurados` | ARRAY | sim |  |
| `regiao` | varchar(12) | sim |  |
| `uf_sede` | varchar(2) | sim |  |
| `municipio_sede` | varchar(255) | sim |  |
| `homologada_resultado_final` | boolean | não |  |
| `data_homologacao` | date | sim |  |
| `dirigente_nome` | varchar(255) | sim |  |
| `dirigente_cargo` | varchar(128) | sim |  |
| `dirigente_inicio_mandato` | date | sim |  |

### `diagnostico_mobilidade`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,tema.nome,tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `continente` | varchar(32) | não |  |
| `tipo_fluxo` | varchar(8) | não |  |
| `modalidade` | varchar(128) | não |  |
| `qtd_bolsas` | integer | não |  |
| `ano_referencia` | integer | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `categoria_beneficiario` | varchar(64) | sim |  |
| `agencia_fomento` | varchar(64) | sim |  |
| `com_acordo` | boolean | sim |  |
| `is_brics` | boolean | não |  |
| `formato` | varchar(12) | sim |  |
| `mantenedora` | varchar(128) | sim |  |
| `pais` | varchar(128) | sim |  |

### `diagnostico_swot`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id |
| `forcas` | text | sim |  |
| `fraquezas` | text | sim |  |
| `oportunidades` | text | sim |  |
| `ameacas` | text | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `ano_referencia` | integer | sim |  |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `historico` | jsonb | sim |  |

### `dimensao_baseline_item`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar | não | FK → painel_config.rede_id |
| `ies` | varchar | não |  |
| `dimensao` | integer | não |  |
| `subdimensao_codigo` | varchar(64) | não |  |
| `ano_referencia` | integer | sim |  |
| `valor` | numeric | sim |  |
| `unidade` | varchar(16) | sim |  |
| `fonte` | varchar(64) | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_em` | timestamptz | sim |  |

### `dimensao_indicador`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id,tema.nome,tema.rede_id |
| `dim` | integer | sim |  |
| `nome` | varchar(255) | sim |  |
| `valor` | numeric | sim |  |
| `meta` | numeric | sim |  |
| `label` | varchar(255) | sim |  |
| `ies` | varchar(64) | sim |  |
| `ppg` | varchar(64) | sim |  |
| `data_inicio` | date | sim |  |
| `atualizado_em` | date | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `fonte_auto` | varchar(255) | sim |  |
| `tipo` | varchar(64) | sim |  |
| `unidade` | varchar(64) | sim |  |
| `proxima` | date | sim |  |
| `observacao` | text | sim |  |
| `periodo_referencia` | varchar(64) | sim |  |
| `plano_acao_id` | uuid | sim | FK → plano_acao.id |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `marco_ano_avaliacao` | varchar(32) | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `fase_projeto` | varchar(32) | sim |  |
| `situacao_atual_qualitativa` | varchar(64) | sim |  |
| `meta_intermediaria_texto` | text | sim |  |
| `meta_final_texto` | text | sim |  |
| `chave` | varchar(128) | sim |  |
| `formula` | text | sim |  |
| `limitacao` | text | sim |  |
| `calculado_em` | timestamptz | sim |  |
| `valor_mudou_em` | timestamptz | sim |  |
| `ano_referencia` | integer | sim |  |

### `disciplinas_ioc`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,ppg_rede.codigo_ppg,ppg_rede.rede_id,tema.nome,tema.rede_id |
| `ppg_id` | varchar(64) | não | FK → ppg_rede.codigo_ppg,ppg_rede.rede_id |
| `nome` | varchar(255) | não |  |
| `idioma` | varchar(64) | não |  |
| `ano_letivo` | integer | não |  |
| `semestre` | integer | não |  |
| `matriculados` | integer | não |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `instituicao_id` | varchar(64) | sim | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `arquivo_id` | uuid | sim | FK → arquivos.id |

### `documentos`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id,tema.nome,tema.rede_id |
| `ies` | varchar(64) | sim |  |
| `escopo` | varchar(64) | sim |  |
| `vinculo_id` | varchar(128) | sim |  |
| `tipo` | varchar(64) | sim |  |
| `etapa` | varchar(64) | sim |  |
| `obrigatorio_para` | varchar(128) | sim |  |
| `prazo` | date | sim |  |
| `data_envio` | date | sim |  |
| `status` | varchar(64) | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `tema_id` | varchar | sim | FK → tema.nome,tema.rede_id |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `bolsa_id` | uuid | sim | FK → bolsas_mobilidade.id |

### `editais_internos`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id,tema.nome,tema.rede_id |
| `ies_emissora` | varchar(64) | sim |  |
| `numero` | varchar(128) | sim |  |
| `titulo` | varchar(500) | não |  |
| `tipo_fluxo` | varchar(32) | sim |  |
| `publico_alvo` | text | sim |  |
| `vagas` | integer | sim |  |
| `data_publicacao` | date | sim |  |
| `data_resultado` | date | sim |  |
| `link` | varchar(500) | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `tema_id` | varchar | sim | FK → tema.nome,tema.rede_id |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `criterios_merito` | text | sim |  |
| `criterios_inelegibilidade` | text | sim |  |
| `prazo_recurso_dias` | integer | sim |  |
| `data_limite_recurso` | date | sim |  |
| `qtd_recursos_interpostos` | integer | sim |  |
| `data_resposta_recursos` | date | sim |  |
| `arquivo_decisao_recursos_id` | uuid | sim | FK → arquivos.id |
| `meios_divulgacao` | ARRAY | sim |  |
| `declaracao_lei_15124` | boolean | não |  |

### `eventos_iah`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,tema.nome,tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `titulo` | varchar(255) | não |  |
| `tipo_evento` | varchar(64) | não |  |
| `data_realizacao` | date | não |  |
| `descricao` | text | não |  |
| `publico_estimado` | integer | não |  |
| `publico_internacional` | integer | não |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `is_seminario_anual_rede` | boolean | não |  |

### `execucoes_tarefas`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `tarefa` | varchar(64) | não | PK |
| `dia` | date | não | PK |
| `criado_em` | timestamptz | sim |  |

### `faps`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id,tema.nome,tema.rede_id |
| `fap` | varchar(128) | não |  |
| `ies_beneficiaria` | varchar(64) | não |  |
| `itens_fomentados` | ARRAY | sim |  |
| `valor_estimado` | numeric | não |  |
| `valor_repassado` | numeric | sim |  |
| `valor_executado` | numeric | sim |  |
| `exercicio` | integer | não |  |
| `status` | varchar(32) | não |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `numero_act` | varchar(64) | sim |  |
| `data_assinatura_act` | date | sim |  |
| `vigencia_act_inicio` | date | sim |  |
| `vigencia_act_fim` | date | sim |  |
| `arquivo_act_id` | uuid | sim | FK → arquivos.id |
| `arquivo_plano_trabalho_id` | uuid | sim | FK → arquivos.id |

### `fila_receita_ppg`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | varchar(512) | não | PK |
| `rede_id` | varchar(64) | não |  |
| `ppg_id` | varchar(255) | sim |  |
| `ies` | varchar(64) | sim |  |
| `url` | varchar(1024) | sim |  |
| `dominio` | varchar(255) | sim |  |
| `processado` | boolean | não |  |
| `criado_em` | timestamptz | sim |  |

### `fila_receitas_dominio`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `dominio` | varchar(255) | não | PK |
| `rede_id` | varchar(64) | sim |  |
| `ppgs_aguardando` | integer | sim |  |
| `detectado_em` | timestamptz | sim |  |
| `status` | varchar(32) | não |  |

### `governanca_ies`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id |
| `ies` | varchar(64) | não |  |
| `ano` | integer | sim |  |
| `unidade_ri` | varchar(32) | sim |  |
| `centro_linguistico` | varchar(32) | sim |  |
| `recursos` | ARRAY | sim |  |
| `recursos_descricao` | text | sim |  |
| `sem_recursos` | boolean | sim |  |
| `ppgs_nota_5` | integer | sim |  |
| `ppgs_nota_6` | integer | sim |  |
| `ppgs_nota_7` | integer | sim |  |
| `observacoes` | text | sim |  |
| `semeado_de` | varchar(64) | sim |  |
| `unidade_ri_arquivo_id` | uuid | sim | FK → arquivos.id |
| `centro_linguistico_arquivo_id` | uuid | sim | FK → arquivos.id |
| `recursos_arquivo_id` | uuid | sim | FK → arquivos.id |
| `ppgs_nota_3` | integer | sim |  |
| `ppgs_nota_4` | integer | sim |  |
| `ppgs_total_porte` | integer | sim |  |

### `iniciativas_ioc`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,ppg_rede.codigo_ppg,ppg_rede.rede_id,tema.nome,tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `nome` | varchar(255) | não |  |
| `tipo` | varchar(64) | não |  |
| `data_inicio` | date | não |  |
| `docentes` | integer | não |  |
| `discentes` | integer | não |  |
| `tecnicos` | integer | não |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `ppg_id` | varchar | sim | FK → ppg_rede.codigo_ppg,ppg_rede.rede_id |

### `marcos_governanca`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id,tema.nome,tema.rede_id |
| `tipo_marco` | varchar(64) | não |  |
| `data_limite_capes` | date | não |  |
| `data_entrega_efetiva` | date | sim |  |
| `status_entrega` | varchar(32) | não |  |
| `percentual_cumprimento_metas` | numeric | sim |  |
| `observacoes` | text | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `ies` | varchar | sim |  |
| `tema_id` | varchar | sim | FK → tema.nome,tema.rede_id |
| `arquivo_comprobatorio_id` | uuid | sim | FK → arquivos.id |
| `reuniao_id` | uuid | sim | FK → reunioes.id |
| `liberacao_recursos_suspensa` | boolean | não |  |
| `projeto_id` | varchar | sim | FK → projeto.id |

### `membros_comite`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `comite_id` | uuid | não | FK → comites.id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `nome_representante` | varchar(255) | não |  |
| `cargo_institucional` | varchar(255) | sim |  |
| `papel_comite` | varchar(32) | não |  |
| `email` | varchar(255) | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `ppg_id` | varchar(128) | sim | FK → ppg_rede.codigo_ppg,ppg_rede.rede_id |
| `funcao_rede` | varchar(64) | sim |  |
| `data_inicio` | date | sim |  |
| `data_fim` | date | sim |  |
| `status` | varchar(32) | não |  |
| `motivo_saida` | text | sim |  |
| `portaria_arquivo_id` | uuid | sim | FK → arquivos.id |
| `nacionalidade` | varchar(64) | sim |  |
| `possui_visto_permanente` | boolean | sim |  |
| `data_comunicacao_capes` | date | sim |  |
| `indicado_por_reuniao_id` | uuid | sim | FK → reunioes.id |
| `rede_id` | varchar | sim | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,ppg_rede.codigo_ppg,ppg_rede.rede_id,tema.nome,tema.rede_id |

### `membros_rede`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não |  |
| `email` | varchar(255) | não |  |
| `nome` | varchar(255) | sim |  |
| `papel` | varchar(32) | não |  |
| `funcao_rede` | varchar(64) | sim |  |
| `cargo` | varchar(255) | sim |  |
| `ies_origem` | varchar(64) | sim |  |
| `tema_id` | varchar(255) | sim |  |
| `projeto_id` | varchar(255) | sim |  |
| `ppg` | varchar(255) | sim |  |
| `lattes` | varchar(512) | sim |  |
| `orcid` | varchar(64) | sim |  |
| `cpf_hash` | varchar(128) | sim |  |
| `cpf_ultimos2` | varchar(2) | sim |  |
| `documento` | jsonb | sim |  |
| `documento_prazo` | date | sim |  |
| `data_inicio` | date | sim |  |
| `data_fim` | date | sim |  |
| `motivo_saida` | text | sim |  |
| `ativo` | boolean | não |  |
| `status` | varchar(32) | sim |  |
| `cadastrado_por` | varchar(255) | sim |  |
| `cadastrado_em` | timestamptz | sim |  |
| `desativado_por` | varchar(255) | sim |  |
| `suspenso_por` | varchar(32) | sim |  |
| `suspenso_em` | timestamptz | sim |  |
| `historico` | jsonb | não |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |

### `missoes_trabalho`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,tema.nome,tema.rede_id |
| `titulo` | varchar(255) | não |  |
| `descricao` | text | sim |  |
| `membro_nome` | varchar(255) | sim |  |
| `pais_destino` | varchar(128) | sim |  |
| `duracao_dias` | integer | não |  |
| `auxilio_deslocamento` | boolean | não |  |
| `seguro_viagem` | boolean | não |  |
| `instituicao_id` | varchar(64) | sim | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `projeto_id` | varchar(128) | sim | FK → projeto.id |
| `data_inicio` | date | sim |  |
| `data_fim` | date | sim |  |
| `valor_total` | numeric | sim |  |
| `origem_registro` | varchar(32) | não |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `categoria_membro` | varchar(64) | sim |  |
| `tipo_missao` | varchar(64) | sim |  |
| `com_acordo` | boolean | sim |  |
| `acordo_id` | uuid | sim | FK → acordos_cooperacao.id |
| `valor_passagens` | numeric | sim |  |
| `valor_diarias` | numeric | sim |  |
| `valor_seguro` | numeric | sim |  |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `declaracao_ausencia_parentesco` | boolean | não |  |
| `tipo_fluxo` | varchar(3) | não |  |
| `pais_origem` | varchar(128) | sim |  |
| `grupo_pais_portaria_132` | varchar(1) | sim |  |
| `valor_diaria_unitario` | numeric | sim |  |
| `moeda_diaria` | varchar(8) | sim |  |
| `qtd_diarias` | numeric | sim |  |
| `diarias_equivalentes_auxpe` | numeric | sim |  |
| `fonte_recurso` | varchar(32) | sim |  |
| `recebe_diaria_outra_fonte` | boolean | não |  |
| `membro_comite_id` | uuid | sim | FK → membros_comite.id |
| `taxa_conversao_bc` | numeric | sim |  |
| `data_pagamento_diaria` | date | sim |  |
| `afastamento_arquivo_id` | uuid | sim | FK → arquivos.id |
| `seguro_cortesia` | boolean | não |  |
| `continente` | varchar(32) | sim |  |
| `is_brics` | boolean | não |  |
| `formato` | varchar(16) | não |  |

### `notificacoes`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não |  |
| `destinatario` | varchar(255) | não |  |
| `tipo` | varchar(64) | sim |  |
| `titulo` | varchar(512) | sim |  |
| `mensagem` | text | sim |  |
| `link` | varchar(1024) | sim |  |
| `meta` | jsonb | sim |  |
| `lida` | boolean | não |  |
| `lida_em` | timestamptz | sim |  |
| `criado_em` | timestamptz | não |  |

### `orcamento`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | varchar(128) | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,tema.nome,tema.rede_id |
| `coordenador` | varchar(255) | sim |  |
| `papel` | varchar(64) | sim |  |
| `aprovado` | numeric | sim |  |
| `executado` | numeric | sim |  |
| `exercicio` | integer | sim |  |
| `fonte` | varchar(64) | sim |  |
| `fonte_nome` | varchar(255) | sim |  |
| `instrumento_repasse` | varchar(255) | sim |  |
| `missao_parametros` | jsonb | sim |  |
| `natureza_despesa` | varchar(64) | sim |  |
| `nivel` | varchar(64) | sim |  |
| `instituicao_id` | varchar(64) | sim | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `projeto_id` | varchar(128) | sim | FK → projeto.id |
| `rubrica` | varchar(64) | sim |  |
| `solicitado` | numeric | sim |  |
| `valor_empenhado` | numeric | sim |  |
| `tema` | varchar(255) | sim |  |
| `ies` | varchar(64) | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `tipo_recurso_auxpe` | varchar(64) | sim |  |
| `vedacao_verificada` | boolean | sim |  |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `devolvido` | numeric | sim |  |
| `autorizacao_previa_capes_numero` | varchar(64) | sim |  |
| `autorizacao_previa_capes_data` | date | sim |  |
| `arquivo_autorizacao_id` | uuid | sim | FK → arquivos.id |
| `permitir_remanejamento` | boolean | não |  |

### `orcamento_envelope_linhas`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `envelope_id` | varchar(64) | não | FK → orcamento_envelopes.id |
| `ordem` | integer | não |  |
| `tema` | varchar(255) | sim |  |
| `rubrica` | varchar(64) | sim |  |
| `ano` | integer | sim |  |
| `valor` | numeric | não |  |

### `orcamento_envelopes`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | varchar(64) | não | PK |
| `rede_id` | varchar(64) | não |  |
| `agencia_financiadora` | varchar(128) | não |  |
| `fonte` | varchar(32) | sim |  |
| `fonte_nome` | varchar(128) | sim |  |
| `valor_total_aprovado` | numeric | não |  |
| `vigencia_inicio` | varchar(10) | sim |  |
| `vigencia_fim` | varchar(10) | sim |  |
| `exercicio` | integer | sim |  |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |

### `painel_config`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `rede_id` | varchar(64) | não | PK FK → redes.id |
| `periodo_inicio` | date | sim |  |
| `periodo_fim` | date | sim |  |
| `atualizado_em` | date | sim |  |
| `rede_nome` | varchar(255) | sim |  |
| `tecnico_capes` | jsonb | sim |  |
| `data_assinatura_termo_outorga` | date | sim |  |
| `data_ata_primeira_reuniao` | date | sim |  |
| `numero_processo_capes` | varchar(32) | sim |  |
| `resultado_final_colocacao` | integer | sim |  |
| `resultado_final_data` | date | sim |  |
| `resultado_final_sei` | varchar(32) | sim |  |
| `resultado_final_arquivo_id` | uuid | sim | FK → arquivos.id |
| `tecnico_capes_nome` | varchar(255) | sim |  |
| `tecnico_capes_email` | varchar(255) | sim |  |

### `parceiros_nao_academicos`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,tema.nome,tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `tema_id` | varchar(128) | não | FK → tema.nome,tema.rede_id |
| `nome_entidade` | varchar(255) | não |  |
| `tipo_entidade` | varchar(64) | não |  |
| `justificativa` | text | não |  |
| `data_inicio` | date | sim |  |
| `data_fim` | date | sim |  |
| `status` | varchar(32) | não |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `pais` | varchar | sim |  |
| `is_internacional` | boolean | não |  |
| `instrumento_formalizacao` | varchar | sim |  |
| `eixos_atuacao` | ARRAY | não |  |
| `ror_id` | varchar(64) | sim |  |
| `ror_nome` | varchar(512) | sim |  |
| `ror_pais` | varchar(128) | sim |  |
| `ror_score` | numeric | sim |  |

### `pedidos`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não |  |
| `status` | varchar(32) | não |  |
| `ies` | varchar(64) | sim |  |
| `tema` | varchar(255) | sim |  |
| `tema_id` | varchar(255) | sim |  |
| `projeto_id` | varchar(255) | sim |  |
| `rubrica` | varchar(64) | sim |  |
| `item` | varchar(255) | sim |  |
| `item_id` | varchar(128) | sim |  |
| `descricao` | text | sim |  |
| `ano` | integer | sim |  |
| `valor` | numeric | sim |  |
| `valor_aprovado` | numeric | sim |  |
| `meses` | integer | sim |  |
| `data_inicio` | date | sim |  |
| `data_ida` | date | sim |  |
| `data_volta` | date | sim |  |
| `prazo_prestacao` | date | sim |  |
| `destino_pais` | varchar(128) | sim |  |
| `nivel` | varchar(64) | sim |  |
| `beneficiario` | varchar(255) | sim |  |
| `beneficiario_email` | varchar(255) | sim |  |
| `beneficiario_vinculo` | varchar(64) | sim |  |
| `beneficiario_id` | varchar(128) | sim |  |
| `solicitante_uid` | varchar(255) | sim |  |
| `solicitante_nome` | varchar(255) | sim |  |
| `solicitante_email` | varchar(255) | sim |  |
| `prestacao` | jsonb | sim |  |
| `historico` | jsonb | sim |  |
| `dados_extras` | jsonb | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |

### `plano_acao`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id |
| `tema_nome` | varchar(255) | não |  |
| `ies` | varchar(64) | sim |  |
| `numero` | integer | sim |  |
| `titulo` | varchar(255) | sim |  |
| `descricao` | text | sim |  |
| `tipo` | varchar(64) | sim |  |
| `responsavel` | varchar(255) | sim |  |
| `parceiro` | varchar(255) | sim |  |
| `status` | varchar(32) | sim |  |
| `progresso` | integer | sim |  |
| `data_inicio` | date | sim |  |
| `data_fim` | date | sim |  |
| `prazo` | date | sim |  |
| `orcamento` | numeric | sim |  |
| `ods` | ARRAY | sim |  |
| `politicas` | ARRAY | sim |  |
| `reduz_assimetrias` | boolean | sim |  |
| `justificativa_nao_execucao` | text | sim |  |
| `indicadores` | jsonb | sim |  |
| `justificativa` | text | sim |  |
| `objetivos` | text | sim |  |
| `alinhamento_ods` | jsonb | sim |  |
| `acoes_inclusao` | text | sim |  |
| `indicadores_metas` | jsonb | sim |  |
| `estrategias_comunicacao_externa` | text | sim |  |
| `mecanismos_transferencia_conhecimento` | text | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `ies_participantes` | ARRAY | sim |  |
| `marco_ano_avaliacao` | varchar(32) | sim |  |
| `meta_2_ano` | numeric | sim |  |
| `meta_5_ano` | numeric | sim |  |
| `valor_atingido_2_ano` | numeric | sim |  |
| `valor_atingido_5_ano` | numeric | sim |  |
| `meta_1_ano` | numeric | sim |  |
| `meta_3_ano` | numeric | sim |  |
| `valor_atingido_1_ano` | numeric | sim |  |
| `valor_atingido_3_ano` | numeric | sim |  |

### `plano_acao_pei`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id |
| `ies` | varchar(64) | não |  |
| `papel` | varchar(64) | sim |  |
| `status` | varchar(32) | sim |  |
| `data_envio` | date | sim |  |
| `alinhamento_pdi` | jsonb | sim |  |
| `anuencia` | jsonb | sim |  |
| `pdi_referencia` | jsonb | sim |  |
| `ato_normativo` | varchar(255) | sim |  |
| `ano_inicio` | integer | sim |  |
| `ano_fim` | integer | sim |  |
| `link_publico` | varchar(500) | sim |  |
| `eixos` | jsonb | sim |  |
| `metas_resumo` | text | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `ano_referencia` | integer | sim |  |
| `pdi_inicio` | integer | sim |  |
| `pdi_fim` | integer | sim |  |
| `pdi_link` | varchar(512) | sim |  |
| `anuencia_responsavel_nome` | varchar(255) | sim |  |
| `anuencia_cargo` | varchar(128) | sim |  |
| `anuencia_data` | date | sim |  |
| `anuencia_arquivo_id` | uuid | sim | FK → arquivos.id |

### `plano_governanca`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id |
| `organograma_deliberativo` | text | sim |  |
| `politica_distribuicao_recursos` | text | sim |  |
| `diretrizes_inclusao_assimetrias` | text | sim |  |
| `plano_comunicacao_difusao` | text | sim |  |
| `gestao_riscos_mitigacao` | text | sim |  |
| `contrapartidas_institucionais` | text | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `ano_vigencia` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `compartilhamento_conhecimento_sociedade` | text | sim |  |
| `compartilhamento_praticas_gestao` | text | sim |  |
| `justificativa_composicao_rede` | text | sim |  |
| `responsabilidades_comite_gestor` | text | sim |  |
| `responsabilidades_comite_administrativo` | text | sim |  |
| `responsabilidades_coordenadores_tema` | text | sim |  |
| `controle_monitoramento` | text | sim |  |

### `plano_trabalho_anual`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não |  |
| `nivel` | varchar(32) | não |  |
| `referencia_id` | varchar(128) | sim |  |
| `exercicio` | integer | não |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `aprovado_capes_em` | date | sim |  |
| `criado_em` | timestamptz | não |  |

### `ppg_rede`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `rede_id` | varchar | não | PK FK → painel_config.rede_id |
| `codigo_ppg` | varchar | não | PK |
| `ies` | varchar | sim |  |
| `nome_ppg` | varchar | sim |  |
| `nota_capes` | varchar(16) | sim |  |
| `criado_em` | timestamptz | não |  |

### `presencas_estrangeiros`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,ppg_rede.codigo_ppg,ppg_rede.rede_id,tema.nome,tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `identificador` | varchar(128) | sim |  |
| `nome` | varchar(255) | não |  |
| `categoria` | varchar(64) | não |  |
| `pais_origem` | varchar(128) | não |  |
| `tipo_vinculo` | varchar(64) | não |  |
| `is_mobilidade_formal` | boolean | não |  |
| `data_inicio` | date | não |  |
| `data_fim` | date | sim |  |
| `observacao` | text | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `ppg_id` | varchar | sim | FK → ppg_rede.codigo_ppg,ppg_rede.rede_id |

### `prestacao_contas_gestor`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não |  |
| `membro_comite_id` | uuid | sim | FK → membros_comite.id |
| `periodo_inicio` | date | sim |  |
| `periodo_fim` | date | sim |  |
| `data_envio` | date | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `observacoes` | text | sim |  |
| `criado_em` | timestamptz | não |  |

### `producoes_impacto_sociedade`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,tema.nome,tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `parceiro_id` | uuid | sim | FK → parceiros_nao_academicos.id |
| `nome_parceiro` | varchar(255) | sim |  |
| `titulo` | varchar(500) | não |  |
| `tipo_producao` | varchar(64) | sim |  |
| `impacto_gerado` | text | sim |  |
| `ano` | integer | sim |  |
| `autores` | text | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |

### `producoes_intelectuais`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,ppg_rede.codigo_ppg,ppg_rede.rede_id,tema.nome,tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `tema_id` | varchar(128) | não | FK → tema.nome,tema.rede_id |
| `fase_projeto` | varchar(32) | não |  |
| `categoria` | varchar(32) | não |  |
| `subtipo` | varchar(64) | sim |  |
| `titulo` | varchar(500) | não |  |
| `is_destaque_impacto` | boolean | não |  |
| `descricao` | text | sim |  |
| `resultados_obtidos_esperados` | text | sim |  |
| `impactos_obtidos_esperados` | text | sim |  |
| `agencias_fomentadoras` | varchar(255) | sim |  |
| `possui_credito_capes` | boolean | não |  |
| `registrado_lattes_inpi` | boolean | não |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `ano` | integer | sim |  |
| `doi` | varchar(255) | sim |  |
| `veiculo` | varchar(500) | sim |  |
| `issn_isbn` | varchar(64) | sim |  |
| `coautores_estrangeiros` | text | sim |  |
| `paises_coautores` | ARRAY | sim |  |
| `ppg_id` | varchar(128) | sim | FK → ppg_rede.codigo_ppg,ppg_rede.rede_id |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `tipo_manual` | varchar(32) | sim |  |
| `is_veiculo_internacional` | boolean | não |  |
| `pais_veiculo` | varchar(128) | sim |  |
| `idioma_credito` | varchar(16) | sim |  |
| `texto_credito_capes` | text | sim |  |

### `projeto`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | varchar(128) | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id,ppg_rede.codigo_ppg,ppg_rede.rede_id,tema.nome,tema.rede_id |
| `tema_id` | varchar(128) | não | FK → tema.nome,tema.rede_id |
| `titulo` | varchar(255) | não |  |
| `descricao` | text | sim |  |
| `coordenador` | varchar(255) | sim |  |
| `ies_executora` | varchar(64) | sim |  |
| `status` | varchar(32) | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `coordenador_cpf` | varchar(14) | sim |  |
| `coordenador_beneficiario_id` | uuid | sim | FK → beneficiarios.id |
| `data_titulacao_doutorado` | date | sim |  |
| `regime_vinculo` | varchar(32) | sim |  |
| `ppg_vinculado` | varchar(64) | sim | FK → ppg_rede.codigo_ppg,ppg_rede.rede_id |
| `declaracao_nacionalidade` | boolean | sim |  |
| `declaracao_militar` | boolean | sim |  |
| `declaracao_eleitoral` | boolean | sim |  |
| `declaracao_sem_impedimento_saida` | boolean | sim |  |
| `declaracao_sem_restricao_cadin` | boolean | sim |  |
| `declaracao_adimplente_capes` | boolean | sim |  |
| `vigencia_inicio` | date | sim |  |
| `vigencia_fim` | date | sim |  |
| `numero_auxpe` | varchar(64) | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `declaracao_saude` | boolean | não |  |
| `evento_impeditivo_data` | date | sim |  |
| `evento_impeditivo_tipo` | varchar(64) | sim |  |
| `data_comunicacao_capes` | date | sim |  |
| `coordenador_cpf_hash` | varchar(64) | sim |  |

### `projetos_cooperacao_academica`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,ppg_rede.codigo_ppg,ppg_rede.rede_id,tema.nome,tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `ppg_id` | varchar(64) | sim | FK → ppg_rede.codigo_ppg,ppg_rede.rede_id |
| `nome_projeto` | varchar(255) | não |  |
| `fomento` | varchar(64) | não |  |
| `ies_estrangeira_parceira` | varchar(255) | não |  |
| `pais_parceiro` | varchar(128) | sim |  |
| `data_inicio` | date | sim |  |
| `data_assinatura` | date | sim |  |
| `data_fim` | date | sim |  |
| `descricao` | text | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `ano_inicio` | integer | sim |  |
| `status` | varchar(32) | sim |  |
| `valor_captado` | numeric | sim |  |
| `moeda` | varchar(16) | sim |  |
| `regiao_geografica` | varchar(32) | sim |  |
| `is_brics` | boolean | não |  |

### `propriedade_intelectual`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id,tema.nome,tema.rede_id |
| `ies` | varchar(64) | sim |  |
| `projeto_id` | varchar(128) | sim | FK → projeto.id |
| `tipo` | varchar(64) | sim |  |
| `titulo` | varchar(500) | não |  |
| `numero_deposito` | varchar(128) | sim |  |
| `data_deposito` | date | sim |  |
| `orgao` | varchar(128) | sim |  |
| `pais` | varchar(128) | sim |  |
| `status` | varchar(64) | sim |  |
| `vantagens_auferidas` | text | sim |  |
| `data_comunicacao_capes` | date | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `valor_custo_deposito` | numeric | sim |  |
| `valor_custo_manutencao` | numeric | sim |  |
| `fonte_custeio` | varchar(32) | sim |  |
| `percentual_participacao_criadores` | numeric | sim |  |
| `norma_interna_referencia` | varchar(255) | sim |  |
| `valor_ganho_economico` | numeric | sim |  |
| `registrado_lattes` | boolean | não |  |
| `data_comunicacao_licenciamento` | date | sim |  |
| `possui_credito_capes` | boolean | não |  |

### `receitas_scraping`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `dominio` | varchar(255) | não | PK |
| `estrategia` | varchar(16) | não |  |
| `padroes_ppg` | ARRAY | sim |  |
| `catalogo_url` | varchar(1024) | sim |  |
| `catalogo_regex_link` | text | sim |  |
| `deteccao` | varchar(16) | sim |  |
| `rotas_idioma` | ARRAY | sim |  |
| `seletor_link_idioma` | text | sim |  |
| `observacao` | text | sim |  |
| `validada_em` | timestamptz | sim |  |
| `ppgs_atendidos` | integer | sim |  |
| `ativa` | boolean | não |  |

### `rede_parametros_orcamentarios`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `rede_id` | varchar | não | PK FK → painel_config.rede_id |
| `qtd_ies` | integer | não |  |
| `porte_agregado_ppgs` | integer | não |  |
| `porte_agregado_limitado` | integer | não |  |
| `teto_anual` | numeric | não |  |
| `teto_total_4_anos` | numeric | não |  |
| `valor_solicitado` | numeric | sim |  |
| `valor_aprovado` | numeric | sim |  |
| `percentual_reducao` | numeric | sim |  |
| `data_readequacao` | date | sim |  |
| `arquivo_readequacao_id` | uuid | sim | FK → arquivos.id |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |

### `redes`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | varchar(64) | não | PK |
| `nome` | varchar(255) | não |  |
| `ativa` | boolean | sim |  |
| `config` | jsonb | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |

### `redes_internacionais`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(128) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,ppg_rede.codigo_ppg,ppg_rede.rede_id,tema.nome,tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `ppg_id` | varchar(128) | sim | FK → ppg_rede.codigo_ppg,ppg_rede.rede_id |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `nome_rede` | varchar(500) | não |  |
| `sigla` | varchar(64) | sim |  |
| `pais_sede` | varchar(128) | sim |  |
| `regiao_geografica` | varchar(64) | sim |  |
| `is_brics` | boolean | não |  |
| `papel_ies` | varchar(64) | não |  |
| `qtd_paises` | integer | sim |  |
| `ano_ingresso` | integer | sim |  |
| `ano` | integer | sim |  |
| `status` | varchar(32) | não |  |
| `evidencia_arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |

### `relatorios_prestacao_contas`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id,tema.nome,tema.rede_id |
| `tipo_relatorio` | varchar(64) | não |  |
| `ano_referencia` | integer | sim |  |
| `titulo` | varchar(255) | sim |  |
| `prazo_limite` | date | sim |  |
| `status` | varchar(32) | não |  |
| `conteudo` | jsonb | não |  |
| `percentual_completude` | numeric | não |  |
| `campos_preenchidos` | integer | não |  |
| `campos_totais` | integer | não |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `ies` | varchar(64) | sim |  |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `chave` | varchar(64) | sim |  |
| `data_envio` | date | sim |  |
| `protocolo_sei` | varchar(64) | sim |  |
| `percentual_metas_cumpridas` | numeric | sim |  |
| `justificativa_nao_execucao` | text | sim |  |
| `parecer_capes` | text | sim |  |
| `pendencias` | jsonb | sim |  |

### `repasse_parcelas`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `repasse_id` | uuid | não | FK → repasses.id |
| `exercicio` | integer | não |  |
| `valor_previsto` | numeric | não |  |
| `valor_liberado` | numeric | não |  |
| `data_liberacao` | date | sim |  |
| `criado_em` | timestamptz | não |  |

### `repasses`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id,tema.nome,tema.rede_id |
| `ies` | varchar(64) | sim |  |
| `numero_auxpe` | varchar(128) | sim |  |
| `numero_processo` | varchar(128) | sim |  |
| `situacao` | varchar(64) | sim |  |
| `tipo_instrumento` | varchar(64) | sim |  |
| `valor_repassado` | numeric | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `tema_id` | varchar | sim | FK → tema.nome,tema.rede_id |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_por` | varchar(255) | sim |  |
| `atualizado_por` | varchar(255) | sim |  |
| `chave` | varchar(128) | sim |  |
| `fonte` | varchar(32) | sim |  |
| `projeto_id` | varchar | sim |  |
| `vigencia_inicio` | date | sim |  |
| `vigencia_fim` | date | sim |  |
| `prazo_prestacao_contas` | date | sim |  |
| `parcelas` | jsonb | sim |  |
| `cronograma_desembolso` | jsonb | sim |  |
| `anexos_formalizacao` | jsonb | sim |  |
| `historico` | jsonb | sim |  |
| `data_repasse` | date | sim |  |
| `valor_bruto` | numeric | sim |  |
| `valor_liquido` | numeric | sim |  |
| `numero_ordem_bancaria` | varchar(64) | sim |  |
| `habilitacao_exterior_ate` | date | sim |  |

### `reuniao_participantes`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `reuniao_id` | uuid | não | FK → reunioes.id |
| `membro_comite_id` | uuid | sim | FK → membros_comite.id |
| `nome` | varchar(255) | não |  |
| `instituicao_id` | varchar(64) | sim |  |
| `papel` | varchar(64) | sim |  |
| `presente` | boolean | não |  |
| `criado_em` | timestamptz | não |  |

### `reunioes`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id,tema.nome,tema.rede_id |
| `ies` | varchar(64) | sim |  |
| `instancia` | varchar(128) | sim |  |
| `data` | date | sim |  |
| `primeira_reuniao` | boolean | sim |  |
| `pauta` | text | sim |  |
| `participantes` | jsonb | sim |  |
| `deliberacoes` | text | sim |  |
| `data_envio_capes` | date | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `tema_id` | varchar | sim | FK → tema.nome,tema.rede_id |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |

### `riscos`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,tema.nome,tema.rede_id |
| `instituicao_id` | varchar(64) | sim | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `ano_referencia` | integer | sim |  |
| `titulo` | varchar(500) | não |  |
| `categoria` | varchar(64) | sim |  |
| `probabilidade` | varchar(32) | sim |  |
| `impacto` | varchar(32) | sim |  |
| `responsavel` | varchar(255) | sim |  |
| `status` | varchar(32) | sim |  |
| `mitigacao` | text | sim |  |
| `prazo_mitigacao` | date | sim |  |
| `evidencia_arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |

### `solicitacoes_capes`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar | não | FK → painel_config.rede_id |
| `projeto_id` | varchar | sim | FK → projeto.id |
| `bolsa_id` | uuid | sim | FK → bolsas_mobilidade.id |
| `tipo` | varchar(64) | não |  |
| `descricao` | text | sim |  |
| `data_solicitacao` | date | não |  |
| `prazo` | date | não |  |
| `data_resposta` | date | sim |  |
| `status` | varchar(32) | não |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_em` | timestamptz | não |  |
| `atualizado_em` | timestamptz | não |  |

### `solicitacoes_comite_gestor`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não |  |
| `email` | varchar(255) | não |  |
| `nome` | varchar(255) | não |  |
| `ies` | varchar(64) | sim |  |
| `cargo` | varchar(255) | sim |  |
| `papel` | varchar(32) | não |  |
| `documento` | varchar(255) | sim |  |
| `status` | varchar(32) | não |  |
| `criado_em` | timestamptz | sim |  |

### `tema`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `nome` | varchar(255) | não | PK |
| `rede_id` | varchar(64) | não | PK FK → painel_config.rede_id |
| `numero` | integer | sim |  |
| `coordenador` | varchar(255) | sim |  |
| `coordenador_id` | uuid | sim | FK → membros_comite.id |
| `ods` | ARRAY | sim |  |
| `politicas` | ARRAY | sim |  |
| `coordenadores` | jsonb | sim |  |
| `grandes_areas` | ARRAY | sim |  |
| `ies_participantes` | ARRAY | sim |  |
| `justificativa` | text | sim |  |
| `objetivos` | text | sim |  |
| `ppgs` | jsonb | sim |  |
| `coordenador_cpf` | varchar(14) | sim |  |
| `coordenador_regime_vinculo` | varchar(32) | sim |  |
| `coordenador_ppg` | varchar(64) | sim |  |
| `coordenador_aposentado` | boolean | não |  |
| `ano_referencia` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `indicado_por_reuniao_id` | uuid | sim | FK → reunioes.id |
| `coordenador_data_titulacao` | date | sim |  |
| `coordenador_declaracao_cadin` | boolean | sim |  |
| `coordenador_adimplente_capes` | boolean | sim |  |
| `numero_auxpe` | varchar(64) | sim |  |

### `tema_ppg`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id |
| `tema_nome` | varchar(255) | não |  |
| `ies` | varchar(64) | não |  |
| `codigo_ppg` | varchar(64) | não |  |
| `nome_ppg` | varchar(255) | sim |  |
| `nota` | varchar(2) | não |  |
| `is_ies_coordenadora` | boolean | não |  |
| `area_avaliacao` | varchar(255) | sim |  |
| `modalidade` | varchar(64) | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `situacao_ppg` | varchar(24) | não |  |
| `natureza_ppg` | varchar(16) | sim |  |
| `is_ppg_em_rede` | boolean | não |  |
| `ies_representante_sucupira` | varchar(64) | sim |  |
| `quadrienio_referencia` | varchar(16) | sim |  |
| `elegivel_fomento` | boolean | não |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `declaracao_sem_sombreamento` | boolean | não |  |
| `municipio_ppg` | varchar(255) | sim |  |
| `uf_ppg` | varchar(2) | sim |  |
| `idhm_municipio` | numeric | sim |  |
| `idhm_ate_0699` | boolean | sim |  |

### `termos`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(64) | não | FK → painel_config.rede_id,tema.nome,tema.rede_id |
| `ies` | varchar(64) | sim |  |
| `tipo` | varchar(64) | sim |  |
| `numero_processo` | varchar(128) | sim |  |
| `parte_tipo` | varchar(64) | sim |  |
| `parte_id` | varchar(255) | sim |  |
| `data_assinatura` | date | sim |  |
| `local_assinatura` | varchar(255) | sim |  |
| `vigencia_inicio` | date | sim |  |
| `vigencia_fim` | date | sim |  |
| `data_envio_capes` | date | sim |  |
| `codigo_validacao_capes` | varchar(128) | sim |  |
| `status` | varchar(32) | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `tema_id` | varchar | sim | FK → tema.nome,tema.rede_id |
| `ano` | integer | sim |  |
| `arquivo_id` | uuid | sim | FK → arquivos.id |
| `assinatura_dirigente_maximo` | boolean | não |  |
| `assinatura_pro_reitor` | boolean | não |  |
| `nome_dirigente` | varchar(160) | sim |  |
| `data_assinatura_dirigente` | date | sim |  |
| `nome_pro_reitor` | varchar(160) | sim |  |
| `data_assinatura_pro_reitor` | date | sim |  |
| `data_envio_pela_capes` | date | sim |  |
| `projeto_id` | varchar(128) | sim |  |
| `beneficiario_id` | uuid | sim | FK → beneficiarios.id |
| `bolsa_id` | uuid | sim | FK → bolsas_mobilidade.id |
| `ies_parte` | varchar(64) | sim |  |

### `usuarios`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `google_id` | varchar(128) | sim |  |
| `email` | varchar(255) | não |  |
| `nome` | varchar(255) | sim |  |
| `foto` | varchar(512) | sim |  |
| `plataforma` | boolean | sim |  |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |

### `visibilidade_internacional`

| coluna | tipo | nulo | chave |
|---|---|---|---|
| `id` | uuid | não | PK |
| `rede_id` | varchar(128) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id,painel_config.rede_id,ppg_rede.codigo_ppg,ppg_rede.rede_id,tema.nome,tema.rede_id |
| `instituicao_id` | varchar(64) | não | FK → diagnostico_ies.ies,diagnostico_ies.rede_id |
| `ppg_id` | varchar(128) | sim | FK → ppg_rede.codigo_ppg,ppg_rede.rede_id |
| `tema_id` | varchar(128) | sim | FK → tema.nome,tema.rede_id |
| `tipo_registro` | varchar(64) | não |  |
| `titulo` | varchar(500) | não |  |
| `entidade_organizadora` | varchar(255) | sim |  |
| `pais` | varchar(128) | sim |  |
| `regiao_geografica` | varchar(64) | sim |  |
| `is_brics` | boolean | não |  |
| `cidade` | varchar(128) | sim |  |
| `data_evento` | date | sim |  |
| `ano` | integer | sim |  |
| `papel_participacao` | varchar(128) | sim |  |
| `publico_estimado` | integer | sim |  |
| `descricao` | text | sim |  |
| `evidencia_arquivo_id` | uuid | sim | FK → arquivos.id |
| `criado_em` | timestamptz | sim |  |
| `atualizado_em` | timestamptz | sim |  |
| `categoria_participante` | varchar(24) | sim |  |
