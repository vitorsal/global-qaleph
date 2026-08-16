# Coletores — automação do Qaleph Global

Scripts que buscam sozinhos o que dá para buscar e gravam nas coleções da rede
— as mesmas que as telas de `global.qaleph.com/{rede}/{modulo}` leem. Um `.py`
por tarefa, um orquestrador para o agendador do Windows.

O quanto dá para automatizar está classificado campo a campo em
[`docs/capes-global-origem-dados.xlsx`](../docs/capes-global-origem-dados.xlsx),
aba **Resumo**: dos **669** campos das 34 coleções da rede, **100** vêm de API
pública, **493** são cadastro humano ou cópia do Sistema CAPES, e **76** são
derivados pelo próprio sistema — não se coleta o que se calcula.

`docs/` não é versionado. Os números acima estão escritos aqui, e não só na
planilha, porque quem clonar o repositório não recebe o arquivo.

## Os coletores do ciclo automático

A lista `COLETORES` em `executar_diario.py` é a fonte da verdade: é ela que
define ordem, frequência e dependência. A tabela abaixo está na ordem dela.

| script | frequência | depende de | o que traz | precisa, para produzir algo |
|---|---|---|---|---|
| `cambio_ptax.py` | diário | — | PTAX de compra e venda de 10 moedas (USD, EUR, GBP, CAD, AUD, JPY, CHF, SEK, DKK, NOK), uma por moeda por dia | nada — a API Olinda do BC é aberta e sem credencial |
| `producao_openalex.py` | diário | — | os 24 campos bibliográficos de `CAMPOS_GERIDOS`, do título ao `coautoria`, mais `tipo` — este só quando ainda estiver vazio, porque a rede pode ter classificado diferente do OpenAlex | publicação já cadastrada, com DOI |
| `producao_acesso_aberto.py` | diário | `producao_openalex.py` | Unpaywall (o artigo está acessível?) e DOAJ (o periódico é de acesso aberto?) — perguntas diferentes, gravadas separadas | o DOI basta para a metade Unpaywall; a metade DOAJ só roda se houver `issn`, que é o OpenAlex quem traz |
| `beneficiarios_orcid.py` | semanal | — | valida o ORCID iD, traz afiliação atual e data de titulação | beneficiário com `orcid_id` |
| `comunicacao_link.py` | semanal | — | título, veículo e data pelo Open Graph/JSON-LD; checa link quebrado | peça de comunicação com link |
| `instituicoes_ror.py` | semanal | — | `ror_id`, nome canônico e país em `convenios.instituicao` e `setor_nao_academico.nome_organizacao` | convênio ou parceiro com o nome digitado |
| `ppgs_traducao.py` | semanal | `ppgs_sucupira.py` | versão em outro idioma da página do PPG, por `hreflang`, rota ou receita do domínio | `link_original` preenchido |
| `ppgs_urls.py` | semanal | `ppgs_sucupira.py` | propõe a URL da página do PPG (`--descobrir`); grava em `link_original_candidatos`, nunca em `link_original` | `config_coleta/{IES}.dominio` (sem nenhum, sai com código 2), PPG cadastrado e receita do domínio com `ativa: true` |
| `ppgs_sucupira.py` | manual | — | carga dos PPGs pelos dados abertos da CAPES | `CGT_URL_CURSOS_CAPES` no `.env` (ou `--url`) **e** as IES da rede, em `painel/config.ordemInst` ou no campo `sigla` de `diagnostico`; sem elas sai com código 2 antes de baixar o CSV |

Duas coisas que a tabela não mostra e valem saber antes de esperar resultado:

**`ppgs_traducao` roda antes de `ppgs_urls`.** É a ordem da lista, e a
dependência declarada dos dois é `ppgs_sucupira`, não um do outro. Na prática a
URL descoberta numa segunda-feira só tem a tradução verificada na segunda
seguinte. Não é perda de dado, é uma semana de atraso — quem precisar do
resultado no mesmo dia roda `--so ppgs_traducao.py` depois.

**Dependência só bloqueia se tiver falhado.** O orquestrador pula um coletor
quando a dependência dele *rodou e falhou* naquela rede. Como `ppgs_sucupira` é
manual, ele nunca roda no ciclo automático — então `ppgs_urls` e `ppgs_traducao`
rodam mesmo sem PPG nenhum cadastrado, encontram a coleção vazia e não fazem
nada. Correto e silencioso.

## Os scripts que não estão no ciclo

Rodam à mão. Nenhum deles é chamado pelo agendador.

| script | quando | o que faz |
|---|---|---|
| `dimensoes_calcular.py` | ver nota abaixo | calcula o valor dos indicadores deriváveis do Anexo III a partir das coleções da rede, com a memória do cálculo (`origem`, `formula`, `fontes`) em cada documento |
| `importar_dimensoes.py` | onboarding de rede | as **metas** de todos os indicadores e o **valor** dos não deriváveis, por planilha. É o primeiro a rodar numa rede nova: sem meta, o calculador se recusa a gravar |
| `importar_diagnostico.py` | onboarding de rede | diagnóstico por IES a partir de CSV/XLSX. Dry-run por padrão — nada é gravado sem `--forcar` |
| `importar_execucao.py` | **não roda neste repositório** — ver nota | orçamento e despesas da planilha de execução financeira. Não escreve `executado`: esse número passa a sair do gatilho `onDespesaEscrita`. Dry-run por padrão; a flag que efetiva é `--gravar`, não `--forcar` |

Nota sobre `dimensoes_calcular.py`: o cabeçalho dele diz que o cálculo acontece
"todo dia", mas o script **não está registrado em `COLETORES`** — hoje nada o
agenda. Enquanto isso não for resolvido (registrar na lista ou criar uma tarefa
própria), o valor dos indicadores deriváveis só se atualiza quando alguém roda o
script.

Nota sobre `importar_execucao.py`: ele **aborta antes de ler qualquer coisa**.
`main()` chama `carregar_sync()` sem condição — inclusive quando se passa
`--csv` — e essa função carrega `tarefas/capes_global_sync.py` para reaproveitar
o mapa de colunas e o parser da planilha. Esse arquivo é do repositório do
portal da UFG e não veio na separação. Nem em `automacao/tarefas/`, aliás: a
variável se chama `RAIZ_AUTOMACAO` mas resolve para a **raiz do repositório**,
porque o script mora em `automacao/` e sobe um nível — o mesmo `..` que em
`_lib/contexto.py` dá `automacao/`. Procura, portanto, em `<raiz>/tarefas/`, que
também não existe. O resto do arquivo (chaves estáveis, `conferencia`, despesa de carga
com `analise.status='pendente'`) continua válido como desenho; para rodar,
alguém precisa trazer o parser para dentro deste repositório ou reescrevê-lo.
Está documentado aqui em vez de removido porque a carga histórica ainda é uma
tarefa em aberto, e quem for fazê-la vai procurar por este script.

### Ainda não escritos, e por quê

| tarefa | motivo |
|---|---|
| Lattes (titulação, patentes) | scraping frágil, sem API; vale medir a taxa de acerto numa amostra antes de investir |
| INPI / propriedade intelectual | não há API pública e a busca web tem captcha; depende de confirmar o formato dos dados abertos da RPI |
| DOU (extratos de AUXPE, afastamentos) | INLABS exige cadastro; confirmar se o termo de uso permite consulta recorrente |
| Regularidade RFB/PGFN/CADIN | CADIN não tem consulta pública. Os campos `adimplencia` prometem mais do que qualquer automação entrega |

## Como rodar

A partir da raiz do repositório:

```bash
cd automacao

python executar_diario.py --listar          # o que existe, quando roda, do que depende
python executar_diario.py --dry-run         # ensaio, não grava
python executar_diario.py                   # diários (+ semanais, se hoje for segunda)
python executar_diario.py --rede gaia       # só uma rede
python executar_diario.py --so producao_openalex.py,cambio_ptax.py
python executar_diario.py --incluir-manual  # inclui os marcados como manual
```

O `--so` compara com o nome do arquivo: **inclua o `.py`**. Sem ele a lista não
casa com nada e o orquestrador roda zero coletor sem reclamar.

O cabeçalho de `executar_diario.py` ainda não foi corrigido e contradiz este
README em três pontos — acredite no código, não nele: o exemplo de `--so` vem
sem o `.py`; o resumo é anunciado em `cgt_coletores/_execucao`, quando o código
grava por `contexto.col('coletores')` e portanto em `redes/{rede}/coletores`; e
a linha de `schtasks` aponta para `projeto-UFG\automacao\capes-global\`, caminho
do repositório de onde o produto saiu.

Cada coletor roda sozinho e aceita as mesmas quatro opções, definidas em
`_lib/coletor.py`:

```bash
python producao_openalex.py --dry-run --limite 5
python producao_openalex.py --forcar        # reprocessa o que já foi coletado
python producao_openalex.py --rede gaia
```

Alguns acrescentam opções próprias — `cambio_ptax.py --dias 30`,
`ppgs_urls.py --exportar|--importar|--descobrir`. O cabeçalho de cada arquivo
diz quais.

**Sem `--rede` e sem `CGT_REDE` no `.env` o script não grava nada.** Não há nome
de rede embutido: escolher um cliente por omissão é escrever no cliente errado
em silêncio. Sem rede, o caminho sai como `redes//{colecao}` e o Firestore
recusa a operação na primeira leitura ou escrita — o banner do coletor mostra
`rede=` em branco antes disso. Ver o cabeçalho de `_lib/contexto.py`.

### Agendador do Windows

```
schtasks /Create /TN "Qaleph Global - coletores" /SC DAILY /ST 05:00 ^
  /TR "\"C:\Users\EPG-UFG\Documents\global\automacao\executar_diario.bat\""
```

O caminho é o desta máquina — ajuste para onde o repositório estiver clonado. O
`.bat` **não é versionado** (`*.bat` está no `.gitignore` da raiz, porque esses
arquivos carregam caminho de máquina e às vezes credencial): quem for agendar
numa máquina nova escreve o dele. O que existe aqui faz três coisas — `cd` para
a própria pasta, cria `logs/`, e redireciona a saída de `executar_diario.py`
para `logs\AAAA-MM-DD.log`.

O estado de cada execução fica no banco, não só no log: cada coletor grava
`redes/{rede}/coletores/{nome}` (última execução, duração, lidos, escritos,
erros, avisos) e o orquestrador grava o resumo em
`redes/{rede}/coletores/_execucao`. Dá para montar um painel de saúde em cima
disso e perceber quando algo parou de rodar.

Uma ressalva sobre o resumo: ele vai para a rede de `CGT_REDE`, não para cada
rede percorrida. O orquestrador troca a rede passando `--rede` ao **subprocesso**,
e o processo dele mesmo continua na rede do `.env` — é ela que `contexto.col()`
usa na hora de gravar `_execucao`. Se `CGT_REDE` estiver vazio, o resumo
simplesmente não é gravado: a escrita está dentro de um `try`, e o que se vê é
`[!] nao consegui gravar o resumo`. O estado por coletor, esse sim, cai sempre
na rede certa, porque é o subprocesso que o grava.

## Configuração

`.env.example` é o template; copie para `automacao/.env`. Só estas variáveis são
lidas por algum código deste diretório — o resto do que circulava no `.env` do
portal da UFG não pertence ao produto:

| variável | quem lê | efeito |
|---|---|---|
| `CHAVE_JSON` | `_lib/contexto.py` | caminho do JSON da conta de serviço. A busca é `GOOGLE_APPLICATION_CREDENTIALS`, depois `CHAVE_JSON`, depois `automacao/.secrets/chave.json` |
| `CGT_REDE` | `_lib/contexto.py` | rede usada quando não vem `--rede`. Sem uma das duas, o script para |
| `CGT_LAYOUT` | `_lib/contexto.py` | onde o dado mora. Deixe `por_rede` — ver o aviso abaixo |
| `CGT_PREFIXO` | `_lib/contexto.py` | prefixo do layout `plano`. Em `por_rede` ele só serve para remover um `cgt_` passado por engano no nome da coleção — ver o aviso logo abaixo da tabela |
| `CGT_CONTATO_EMAIL` | `_lib/coletor.py`, `_lib/web.py` | vai no User-Agent. Default `global@qaleph.com` |
| `CGT_INTERVALO_DOMINIO_S` | `_lib/web.py` | segundos entre duas requisições ao mesmo host (default 2.0) |
| `CGT_OPERADOR` | `importar_dimensoes.py` | quem assina a importação (default: `USERNAME` do Windows) |
| `CGT_URL_CURSOS_CAPES` | `ppgs_sucupira.py` | URL do CSV de cursos da CAPES, que muda a cada publicação |

O comentário de `CGT_PREFIXO` no `.env.example` diz que é o "prefixo das coleções
que são conhecimento da PLATAFORMA — câmbio, registro de execução dos coletores,
instituições ROR". **Isso não é o que `col()` faz.** Câmbio e coletores caem em
`redes/{rede}/` como qualquer outra coleção; o que é de fato da plataforma são
`receitas_scraping` e `plataforma_fila_receitas`, e nenhuma das duas passa por
`col()` nem usa este prefixo. Vale para ler o `.env.example`, não para acreditar
nele — a tabela acima é que está conferida contra o código.

### CGT_LAYOUT: `por_rede`, e não é escolha

No `.env` existe uma linha, e ela tem um valor:

```ini
CGT_LAYOUT=por_rede   # redes/{rede}/{colecao}
```

O outro valor que o código aceita é `plano`, que grava `cgt_{colecao}` na raiz
do banco. Ele não aparece acima de propósito: um `.env` é lido de cima para
baixo e a última atribuição vence, então um bloco de exemplo com as duas linhas
é uma armadilha — quem copiar o bloco inteiro fica com `plano`.

Uma versão anterior deste arquivo trazia exatamente essa armadilha:
`CGT_LAYOUT=plano` no `.env` de exemplo, e `plano` rotulado como "(hoje)". Era
falso em duas frentes — `_lib/contexto.py` tem default `por_rede`, e o
`firestore.rules` só autoriza caminho sob `redes/{rede}/`. Quem copiasse aquele
bloco fazia **todos** os coletores gravarem `cgt_<coleção>` na raiz do banco:
fora da subárvore do cliente, fora do alcance das regras, e invisível para as
telas, que leem `redes/{rede}/`.

O layout `plano` nunca existiu neste banco: ele nasceu vazio na separação do
produto. O código continua sabendo lê-lo porque removê-lo é mexer em `col()` sem
necessidade, não porque haja dado esperando lá.

### Credencial: hoje isto é um bloqueio, não um passo de instalação

`_lib/contexto.py` inicializa o Admin SDK com `credentials.Certificate(...)`,
ou seja, exige um **arquivo** de chave de conta de serviço. A organização
`qaleph.com` bloqueia a criação dessas chaves
(`constraints/iam.disableServiceAccountKeyCreation`), e com razão: é credencial
eterna, que não expira e não se rastreia até uma pessoa.

`gcloud auth application-default login` — o caminho que
`functions/ferramentas/bootstrap-plataforma.js` já usa — **não resolve aqui**,
porque o Python nunca chama `ApplicationDefault`. Enquanto `_chave()` não
aceitar ADC, os coletores só autenticam contra `global-qaleph` com uma chave que
a organização não deixa criar. Quem for rodá-los precisa fechar essa lacuna
primeiro; não adianta procurar o passo que faltou no `.env`.

## Duas regras que todo coletor segue

**Nunca sobrescreve dado humano.** Cada script declara `CAMPOS_GERIDOS` e
`gravar()` descarta o que estiver fora da lista, mesmo que a API tenha trazido.
Classificação, tema, status e validação ficam intactos.

**Grava só o que mudou.** `gravar()` lê o documento atual, compara campo a
campo e escreve apenas a diferença — economiza escrita no Firestore e mantém
`coletado_em` significando alguma coisa.

Divergência entre o cadastro e a fonte externa vira campo de sinalização
(`orcid_divergencias`, `ror_candidatos`, `link_original_candidatos`), nunca
correção automática.

Os dois coletores de PPG — `ppgs_urls.py --descobrir` e `ppgs_traducao.py` —
leem página de terceiro por `_lib/web.py`: `robots.txt` respeitado por domínio,
intervalo mínimo entre dois acessos ao **mesmo** host, e cache diário da mesma
URL. O limite é por domínio de propósito: 31 PPGs da UFG não podem virar 31
requisições no mesmo servidor, e não há razão para atrasar a UFRRJ por causa
disso.

`comunicacao_link.py` é a exceção, e é defeito, não decisão: ele busca a URL da
peça com a `sessao()` de `_lib/coletor.py`, que só põe o User-Agent. Não lê
`robots.txt`, não espera entre dois acessos ao mesmo host e não usa cache. Numa
rede com muitas peças do mesmo veículo isso é uma rajada. Quem for mexer no
arquivo troca a chamada por `web.buscar()` — a única diferença de uso é que
`buscar()` devolve dict e nunca lança.

## Onde o dado mora

`_lib/contexto.py` é o único lugar que sabe. Nenhum coletor escreve o nome
completo da coleção: todos chamam `col('beneficiarios')`, e em `por_rede` isso
vira `redes/{rede}/beneficiarios`.

Isso vale para tudo que passa por `col()`, inclusive o que parece infraestrutura:
`col('cambio')` grava em `redes/{rede}/cambio`, `col('coletores')` em
`redes/{rede}/coletores`. As duas coleções que ficam de fato **fora** de `redes/`
são as que não passam por `col()`, e por decisão explícita:
`receitas_scraping/{dominio}` (`_lib/receitas.py`) e
`plataforma_fila_receitas/{dominio}` (`ppgs_urls.py`) — como raspar um domínio é
conhecimento da plataforma, e a receita escrita para um cliente serve o próximo.

O orquestrador percorre `redes_ativas()`, que lê os documentos de `redes/` e
mantém os que não têm `ativa: false`. Nenhuma lista de redes está embutida em
lugar nenhum do Python: criar `redes/{slug}` basta para que os coletores passem
a atender aquele cliente.

O caso de borda vale saber: quando `redes/` não devolve nada, `redes_ativas()`
cai para `[REDE]`, a rede do `.env`. Num projeto recém-criado, em que `redes/`
está vazia e `CGT_REDE` também, isso é uma volta de laço com a rede `''` — cada
coletor sobe, imprime `rede=` em branco e falha na primeira consulta. É o
comportamento correto (falhar alto), mas quem vir esse erro num banco novo deve
procurar a rede que falta, não a credencial.

A decisão de arquitetura por trás disso, e o que foi feito para chegar aqui,
está em [`MULTI-REDE.md`](MULTI-REDE.md).
