# Uma subárvore por cliente — registro de decisão

**Status: decidido e implementado.** Registro fechado em 2026-08-16, na
separação da plataforma em repositório próprio.

Este arquivo era uma proposta: descrevia a multi-rede como trabalho futuro e
listava tarefas que hoje estão feitas. Quem o lesse agora sairia procurando
`db.js` para prefixar caminho, `rede-context.js` para reescrever e um script de
migração de dados que não tem o que migrar. Ele foi convertido em registro do
que se decidiu e do que ficou de fato no código.

Ele continua separado do `README.md` porque responde a uma pergunta que o README
não faz: **por que subárvore por cliente, e não campo `rede` no documento nem um
projeto Firebase por cliente**. A resposta muda decisões futuras — a de onboarding,
a de exportação, a de exclusão por fim de contrato — e é a primeira coisa que
alguém questiona ao chegar.

## A decisão

O dado de cada cliente mora em `redes/{rede}/{colecao}/{doc}`. Nada de cliente
mora na raiz do banco.

## As três formas, e por que só uma serve

**1. Campo `rede` no documento** — `beneficiarios/{id}` com `rede: 'gaia'`. Era
o que o portal de origem fazia. Simples de implementar e inadequado para vender:
o isolamento passa a depender de *toda* consulta lembrar do filtro e de *toda*
regra checar o campo. Um `where` esquecido vaza dado de um cliente para outro.
E "me manda tudo que é meu" e "apague tudo que é meu" viram varredura das 34
coleções.

**2. Um projeto Firebase por cliente** — isolamento máximo, custo operacional
multiplicado: N deploys, N conjuntos de regras, N credenciais. Só compensa se
cada cliente for grande e exigir isolamento contratual forte.

**3. Subcoleção por rede** — `redes/{rede}/{colecao}/{doc}`. É a escolhida.

## Por que a subcoleção

O isolamento vira **estrutural, não disciplinar**: a regra casa no caminho, e o
caminho não existe para quem não é membro. Não há consulta mal escrita que
alcance a subárvore do vizinho, porque não há de onde puxar.

O resto vem junto:

- **Exportar um cliente** é ler uma subárvore. **Apagar** é deletar uma
  subárvore — LGPD e fim de contrato resolvidos sem varrer coleção por coleção.
- **Custo por cliente** é mensurável.
- Se um dia for preciso agregar entre redes (visão de fornecedor, não de
  cliente), `collectionGroup` resolve — foi assim que a callable `minhasRedes`
  descobre em que redes uma pessoa tem vínculo.

O preço: consulta entre redes exige `collectionGroup` e índice próprio. Está
pago, e o índice está declarado — ver a última seção, que é a parte perigosa
deste documento.

## O que foi feito

| onde | o que ficou |
|---|---|
| `automacao/jobs/lib/contexto_db.py` | `col()` e `caminho()` resolvem `redes/{rede}/{colecao}`. `CGT_LAYOUT=por_rede` é o default; nenhum coletor escreve nome de coleção literal |
| `public/redes/assets/rotas.js` | resolve a rede pelo **primeiro segmento** do caminho: `global.qaleph.com/{rede}/{modulo}`. Sem prefixo, sem `/rede-{nome}` |
| `public/redes/assets/db.js` | único ponto do frontend que sabe onde o dado mora; os módulos continuam pedindo `carregar('beneficiarios')` |
| `public/redes/assets/gate.js` | descobre o vínculo antes de qualquer consulta e mostra a tela certa a quem não tem. A área da rede deixou de ser pública |
| `firestore.rules` | `match /redes/{rede}/...` com três níveis de autoridade: claim `plataforma`, `comite_administrativo` da rede, demais papéis |
| `firebase.json` | uma linha de rewrite por módulo, com `/*/` no lugar da rede. Criar uma rede nova não mexe em infra |
| `criarRede` (callable) | uma rede nasce por chamada da tela `/plataforma`, não por script na máquina de alguém |
| migração de dados | **não houve, e não havia o que migrar** |

Sobre a última linha, porque ela contradiz a versão anterior deste arquivo: a
proposta previa um script copiando `cgt_x/*` para `redes/gaia/x/*`. Ele nunca
foi escrito e não faz falta. Este repositório é um produto separado, com projeto
Firebase próprio (`global-qaleph`), e o banco **nasceu vazio**. As coleções
planas `cgt_*` são história do portal de origem; aqui elas nunca existiram.

Os coletores não precisaram de mudança nenhuma porque nenhum deles escreve o
nome de uma coleção de cliente: todos passam por `col()`, e `automacao/jobs/lib/contexto_db.py` é
o único arquivo que sabe onde o dado mora. As duas exceções são deliberadas e
não são dado de cliente — `receitas_scraping` (`automacao/jobs/lib/receitas.py`) e
`plataforma_fila_receitas` (`automacao/jobs/coletores/ppgs_urls.py`) são escritas direto na raiz, porque
como raspar um domínio é conhecimento da plataforma e a receita escrita para um
cliente serve o próximo.

## O que ainda é transição

**Dois modelos de vínculo convivem.** `membroDaRede()` em `firestore.rules`
aceita o novo (`redes/{rede}/membros/{uid}.ativo`) e o legado
(`usuarios/{uid}.authz_redes_ca_cg[]`, mantido por trigger). Ligar só o novo
quebraria telas que ainda leem o modelo antigo. A desativação já vale para os
dois: `vinculoNovoDesativado()` corta o caminho legado na hora, porque os campos
`authz_*` são derivados por trigger e demoram a refletir.

**Funções herdadas que avaliam `false` — mas não mais pelo motivo escrito.**
`isBossOrAdmin()` e `membroLegado()` leem `users/` e `usuarios/`, e vieram
intactas de propósito: reescrever regra de segurança sem necessidade é risco
maior do que deixá-las negando.

O comentário no topo de `firestore.rules` justifica isso dizendo que as duas
coleções "não existem aqui". Para `users/` continua verdade; para `usuarios/`
**não é mais**: `criarRede.ts` grava `usuarios/{uid}` como identidade global do
primeiro administrador de cada rede. O `exists()` das duas funções passa a ser
verdadeiro, e o que ainda as faz negar é outra coisa — `criarRede` escreve ali
só `nome`, `email`, `cpf` e `criado_em`. Sem `role`, `isBossOrAdmin()` cai; sem
`authz_redes_ca_cg`, `membroLegado()` cai.

Isso muda o que é perigoso mexer. Acrescentar um campo `role` a `usuarios/{uid}`
— coisa que parece inofensiva num documento de identidade — ligaria
`isBossOrAdmin()` para aquela pessoa em **todas** as redes de uma vez, porque
`membroDaRede()` a inclui como terceira alternativa. Quem podar essas funções
resolve o problema; quem só povoar o documento o cria.

**Semeadura de coleção não existe, por decisão.** `criarRede` cria o documento
da rede e o primeiro `comite_administrativo`, e para aí. Coleção vazia não
existe no Firestore, e criar 34 documentos-sentinela numa transação é
desperdício: as coleções nascem no primeiro dado real. Onboarding de rede é
isto mais `importar_dimensoes.py` (as metas, sem as quais o cálculo se recusa a
gravar) e `importar_diagnostico.py`.

## O índice que não pode ser recriado do zero

`firestore.indexes.json` **nunca esteve vazio**, e é o detalhe deste arquivo que
mais custa caro se for ignorado.

Hoje ele tem duas partes. Em `indexes`, seis índices compostos de consulta:
`convenios`, `dimensoes` e `dimensoes_baseline`, cada um por `[ies, ordem]` e
por `[tema, ordem]`. Em `fieldOverrides`, um override de `membros.uid` que
inclui o escopo `COLLECTION_GROUP`. É dele que depende a callable `minhasRedes`,
que responde "em que redes esta pessoa tem vínculo" — a pergunta que a raiz do
domínio faz para saber para onde mandar quem acabou de entrar. Sem esse escopo o
`collectionGroup('membros').where('uid', ...)` não tem índice, e sem o campo
`uid` gravado dentro do documento a consulta nem seria possível: ID de documento
não é filtrável entre coleções.

Quem recriar o arquivo do zero, ou copiar de um documento que diga "não há
índices compostos, o arquivo está vazio", derruba a porta de entrada em `/`. Não
dá erro de deploy: a consulta é que passa a falhar, em produção, para todo mundo
ao mesmo tempo.
