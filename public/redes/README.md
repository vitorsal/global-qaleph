# CAPES Global — ambiente de teste (`/teste`)

Porte dos 13 módulos do sistema CAPES Global
(`/privado/projetos/capes-global/`) para uma área **pública, sem login**, com
**banco próprio** e **sem os dados mockup**.

## O que mudou em relação ao original

No original cada módulo era um `index.html` esqueleto mais um
`/assets/js/<modulo>-mock.js` que trazia, no mesmo arquivo, os dados fictícios
no topo e a lógica de render embaixo — ~446 KB de mock ao todo. Só o
`capes-pedidos` lia Firestore de verdade.

Aqui o render é o mesmo; o bloco de dados foi substituído por leitura do
Firestore. Nenhum registro fictício foi copiado.

| | original | `/teste` |
|---|---|---|
| Dados | embutidos no `*-mock.js` | coleções `cgt_*` no Firestore |
| Redes | seletor RIUDS / GAIA / UNICLIMA | rede única |
| Acesso | privado, com gate por perfil | **público, sem login** |
| Escrita | vários módulos | só `capes-pedidos`, e exige admin |

Constantes **presentacionais** ficaram: mapas de rótulo (`{alta:'Alta'}`),
paletas de cor, as 7 dimensões do Anexo III, as políticas públicas do Anexo IV
e as tabelas de diária das Portarias CAPES. São taxonomia e apresentação, não
dado do projeto.

## Estrutura

```
teste/
  assets/
    nav.js                   topbar + sidebar agrupada
    db.js                    window.CGT — carregar(), esc(), cor(), vazio(), fmt*()
    tabela.js                CGT_TABELA — tabela de coleção com busca e export
    xlsx.js                  CGT_XLSX — escritor de .xlsx e .csv, sem dependência
    dimensoes-taxonomia.js   as 7 dimensões do Anexo III e o que cada uma mostra
    relatorios-catalogo.js   GERADO de RELATORIOS.md — as peças e seus campos
    teste.css                badge de ambiente, tema, estados vazio/carregando
    telas.css                base das telas novas + a tabela compartilhada
    relatorios.css           tela de Relatórios e o CSS de impressão (PDF)
  index.html                 redireciona para painel/
  dimensao/                  uma tela, sete endereços
  <modulo>/index.html + <modulo>.js
```

Os CSS por módulo (`riscos.css`, `painel.css`, …) e `capes-global.css` são
reaproveitados de `/assets/css/` por caminho absoluto — nada foi duplicado.

## Navegação

A sidebar segue o **Anexo III**: as sete dimensões são o critério pelo qual a
CAPES avalia a Rede, então são elas que organizam a tela. O que o Anexo III não
mede — plano, dinheiro, instrumentos — não cabe nelas e vai em blocos próprios.

```
  Painel

AVALIAÇÃO · Anexo III        Execução              Prestação de contas
  1 Governança                 Plano de Ação         Relatórios
  2 Cooperação                 Orçamento             Instrumentos
  3 Currículo internacional    Pedidos
  4 Internacionalização em casa
  5 Mobilidade               ⚙ Configurações
  6 Produção intelectual
  7 Setor não acadêmico
```

O `plano_acao` **não** foi dissolvido nas dimensões de propósito: um tema tem
ações em várias dimensões ao mesmo tempo, e diluí-lo perderia o objeto contra o
qual se mede a regra dos 80%.

### As sete dimensões são uma tela só

`dimensao/` é um arquivo, parametrizado pelo último segmento da URL
(`/{rede}/dimensao/mobilidade`). As sete têm a mesma anatomia — indicadores
medidos contra meta, a fatia do diagnóstico daquela dimensão, e as coleções de
domínio. A taxonomia está em
[`assets/dimensoes-taxonomia.js`](assets/dimensoes-taxonomia.js).

**O diagnóstico entra dentro de cada dimensão**, e não em tela própria, porque
`diagnostico.base` e `diagnostico.atual` já são `number[7]` — um valor por
dimensão. Fatiar por índice é ler o campo como ele foi desenhado.

### Dado pessoal saiu da vitrine

`beneficiarios` guarda `raca_cor`, `pcd`, `faixa_socioeconomica`,
`licenca_maternidade`, `cpf`, `passaporte` e `adimplencia` — raça e saúde são
dado sensível pela LGPD. Em **Configurações**, o agregado continua visível (é o
que sustenta a análise de inclusão, 25 dos 100 pontos de mérito) e o **nominal
exige Comitê Administrativo**.

O portão dessa tela é de interface. **Quem impede de verdade é
[`firestore.rules`](../../firestore.rules)** — enquanto a regra de
`beneficiarios` for a genérica de membro da rede, esconder na tela não protege:
basta ler a coleção direto. A restrição por papel precisa descer para a regra.

### Módulos de segundo nível

Os módulos portados continuam existindo e ficaram como detalhe, alcançados pelo
botão "Ver completo" de cada bloco — o que mudou foi por onde se chega neles:

`dimensoes` · `diagnostico` · `convenios` · `mobilidade` ·
`curriculo-internacional` · `producao-cientifica` · `comunicacao` · `riscos` ·
`beneficiarios` · `usuarios`

### Telas novas, que não vieram do porte

| tela | por quê |
|---|---|
| `dimensao/` × 7 | a navegação pelo critério de avaliação do Anexo III |
| `orcamento` | a camada financeira inteira não tinha tela — `pedidos` é o pedido interno, não a execução |
| `instrumentos` | termos, documentos e atas: a comprovação formal, ordenada por prazo |
| `configuracoes` | membros e beneficiários, com o nominal atrás de papel |
| `relatorios` | as peças devidas à CAPES, com prazo e completude — ver [`RELATORIOS.md`](RELATORIOS.md) |

Duas peças compartilhadas sustentam as quatro:
[`assets/tabela.js`](assets/tabela.js) (tabela de coleção com busca e export) e
[`assets/xlsx.js`](assets/xlsx.js) (escritor de `.xlsx` sem dependência).

Das 38 coleções, **34 têm tela**; 3 são infraestrutura da plataforma e nunca
terão; sobra `diagnostico_swot`, que foi peça da proposta e não do
monitoramento.

## Banco

Hoje são **38 coleções em `redes/{rede}/`**, separadas das de produção
(`capes_global`, `pedidos_capes`, …). A página de teste nunca lê nem escreve
nos dados reais.

A tabela abaixo é a do porte original, com o prefixo `cgt_` plano que existia
antes da migração multi-rede — vale como mapa de módulo × coleção, não como
inventário. O inventário corrente sai do banco:

```bash
node automacao/ferramentas/estado-cgt.js       # o que existe, por rede
```

e o campo a campo das 38 está em [`SCHEMA.md`](SCHEMA.md) e na planilha
`docs/capes-global-teste-schema.xlsx`.

| coleção | tipo | módulos |
|---|---|---|
| `cgt_painel` | doc `config` | painel |
| `cgt_orcamento` | lista | painel |
| `cgt_plano_acao` | lista | plano-acao, painel |
| `cgt_plano_acao_pei` | lista | plano-acao |
| `cgt_dimensoes` | lista | dimensoes, painel |
| `cgt_dimensoes_baseline` | lista | dimensoes |
| `cgt_diagnostico` | lista | diagnostico, painel |
| `cgt_diagnostico_swot` | doc `rede` | diagnostico |
| `cgt_convenios` | lista | convenios, painel |
| `cgt_mobilidade` | lista | mobilidade, painel |
| `cgt_curriculo_internacional` | lista | curriculo-internacional, dimensoes, painel |
| `cgt_producao_cientifica` | lista | producao-cientifica, painel |
| `cgt_beneficiarios` | lista | beneficiarios, painel |
| `cgt_projetos` | lista | — (sem tela ainda) |
| `cgt_bolsas` | lista | — (sem tela ainda) |
| `cgt_comunicacao` | lista | comunicacao, painel |
| `cgt_comunicacao_ppgs` | lista | comunicacao |
| `cgt_riscos` | lista | riscos, painel |
| `cgt_usuarios` | lista | usuarios, painel |
| `cgt_pedidos` | lista | capes-pedidos |

O campo a campo de cada uma está em
[`automacao/ferramentas/seed-cgt.js`](../../../automacao/ferramentas/seed-cgt.js)
e no cabeçalho de cada `<modulo>.js`.

```bash
cd automacao/ferramentas
node seed-cgt.js --status        # conta os documentos de cada coleção
node seed-cgt.js --com-schema    # cria o doc _schema documentando os campos
node seed-cgt.js --limpar        # remove os docs _schema
```

O script **não insere registros** — popular é trabalho do usuário. Com o banco
vazio cada seção mostra qual coleção preencher.

### Chaves entre coleções

**Por id de documento** — o núcleo pessoa / projeto / bolsa:

- `cgt_bolsas.beneficiario_id` → id de `cgt_beneficiarios`
- `cgt_projetos.beneficiarios[]` → ids de `cgt_beneficiarios`

O Firestore não valida essas referências: id inexistente não dá erro, a pessoa
só some da contagem. Apagar um beneficiário exige limpar as duas pontas.

**Por texto** — o resto, e precisa bater exatamente:

- `cgt_producao_cientifica.tema` ↔ `cgt_plano_acao.nome`
- `cgt_orcamento.nome` (escopo `tema`) ↔ `cgt_plano_acao.nome`
- `cgt_projetos.tema` ↔ `cgt_plano_acao.nome`
- a sigla em `ies` é a mesma em todas as coleções que a usam

`cgt_usuarios` (membros de comitê) e `cgt_beneficiarios` (pessoas dos projetos)
são cadastros separados e não se ligam hoje.

## Acesso: quem entra e o que enxerga

A área deixou de ser pública. Vender para várias redes exige três coisas, e
as três moram aqui.

### Entrar

[`assets/gate.js`](assets/gate.js) roda antes do `db.js` em toda página.
Dois caminhos, os dois do Firebase Auth:

- **Google**, para quem tem conta Google;
- **link por e-mail**, para quem não tem — que é boa parte dos membros das
  IES associadas. Sem esse caminho, metade da rede fica de fora.

O link volta para a mesma página da rede e sai da barra de endereço depois de
usado, para não ficar no histórico nem viajar num compartilhamento. O gate
distingue quatro estados: sem sessão, entrou mas sem vínculo com aquela rede,
vínculo desativado, e dentro.

> O login por link precisa estar habilitado no console do Firebase
> (Authentication → Sign-in method → Email/Password → **Email link**). O gate
> detecta quando está desligado e diz isso, em vez de falhar em silêncio.

### Papéis

Quatro, definidos em
[`functions/capes-global/src/lib/membros.ts`](../../functions/capes-global/src/lib/membros.ts):

| papel | cadastra | enxerga |
|---|---|---|
| `plataforma` (claim) | cria redes, cadastra em qualquer uma | tudo |
| `comite_administrativo` | cadastra e desativa na sua rede | tudo da rede |
| `comite_gestor` | não | tudo da rede |
| `coord_tema` | não | o tema dele + o contexto da rede |
| `coord_projeto` | não | o projeto dele + o tema dele + o contexto |

`tecnico` e `leitor` foram removidos.

### Três faixas de visibilidade

| faixa | coleções | quem lê |
|---|---|---|
| **rede** | `painel` `governanca` `plano_acao` `plano_acao_pei` `dimensoes` `dimensoes_baseline` `diagnostico` `diagnostico_swot` `termos` `reunioes` `relatorios` `documentos` `riscos` `comunicacao` `comunicacao_ppgs` `contrapartidas` `faps` | todo membro |
| **restrita** | `beneficiarios` `membros` `repasses` | só CA e CG |
| **escopo** | o resto | aparada por `tema` / `projeto_id` |

A faixa **rede** é o contexto sem o qual ninguém trabalha — não dá para
cumprir meta sem ver a meta. A **restrita** é dado pessoal sensível (LGPD) e o
dinheiro do repasse.

### A ligação mora no documento

Regra do Firestore **não faz join**. Para o Coord. de Tema ler só as bolsas do
tema dele, o tema tem de estar no documento da bolsa — não adianta o sistema
saber chegar lá pelo projeto.

Por isso toda coleção de escopo carrega dois campos canônicos: **`tema`** e
**`projeto_id`**. Como todo projeto pertence a um tema, o `tema` é **derivado**
de `projetos.tema` na escrita — ninguém digita duas vezes. É o mesmo padrão
que `beneficiarios.temas_ids[]` já usa em produção.

E porque regra **não filtra consulta** — autoriza ou nega —, quem tem escopo
precisa pedir só o que pode. Isso resolve num lugar só: o
[`db.js`](assets/db.js) monta a consulta com o `where` do papel, e nenhum
módulo precisa saber disso. Mesma jogada do layout multi-rede.

### Verificação

[`functions/capes-global/test/escopo.test.ts`](../../functions/capes-global/test/escopo.test.ts)
— 22 casos contra o emulador, com positivo e negativo para cada faixa:
Coord. de Tema lê a bolsa do próprio tema e não lê a do outro; não lê
beneficiários nem repasses; Coord. de Projeto lê o convênio do próprio tema;
documento órfão (sem tema e sem projeto) não vira porta dos fundos; membro
desativado e quem não tem vínculo não leem nada.

```bash
cd DAF/functions/capes-global
npm run test:escopo:emulator        # o escopo dentro da rede
npm run test:isolamento:emulator    # o isolamento entre redes
```

## Tratamento de dados do banco

Todo texto vindo do Firestore passa por `CGT.esc()` antes de entrar em
`innerHTML`; toda cor passa por `CGT.cor()`. O dado é tratado como não
confiável porque quem escreve (`isBossOrAdmin`) é um conjunto diferente de quem
lê (qualquer um).

## Verificação

Todas as telas são executadas num DOM real (jsdom), em **dois cenários** — banco
vazio e banco com dado —, com as interações disparadas: cada botão clicado, cada
opção de cada `<select>` percorrida, cada busca digitada. O critério é o mesmo
desde o porte: nenhum erro, nenhuma rejeição não tratada, e nenhum `NaN`,
`Infinity`, `undefined`, `null` ou `[object Object]` visível na tela.

Os 13 módulos do porte passaram assim (102 interações). As telas novas — as 7
dimensões, orçamento, instrumentos, configurações e relatórios — passam nos dois
cenários, incluindo o endereço de dimensão inexistente, que precisa dizer quais
são os válidos em vez de quebrar.

## Cloud Functions

`functions/lib/pedidoNotify.js` dispara em `pedidos_capes/{id}` — coleção de
produção. Como esta página escreve em `cgt_pedidos`, **nenhuma notificação por
e-mail é disparada** por ações feitas aqui. O upload de anexos (Storage)
também está fora: as URLs vêm prontas nos documentos.
