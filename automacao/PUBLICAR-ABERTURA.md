# Roteiro: publicar a abertura pública da rede (global.qaleph.com/gaia)

## 20/10/2026: o painel das bolsas vira pequenos múltiplos

O que muda em `/gaia`: o painel "Para onde vão as bolsas?" deixa as barras
por modalidade com filtro (um recorte por vez) e passa aos **pequenos
múltiplos**: um quadro por recorte na MESMA escala, Toda a Rede como total
em linha própria (selo TOTAL), a legenda que destaca uma modalidade em
todos os quadros, a tabela completa num `<details>` e o destaque abrindo
com as 497 cotas no número grande, como nos demais painéis (pedido do
gestor). A cor passa a seguir a CHAVE da modalidade (antes seguia a
posição e mudava entre recortes) e o azul vira #4D96E0 (o #85B7EB falha o
piso de croma do validador de paleta). Escolhido pelo gestor em 20/10/2026
entre seis propostas; a comparação fica em `/gaia/propostas-bolsas.html`
na prévia. O dado é o mesmo `publico/resumo` que já está no ar, e o painel
novo funciona com ele como está.

Arquivos: `public/redes/abertura-bolsas.js` e
`public/assets/css/abertura-bolsas.css`, novos;
`public/redes/abertura.js` (`montarBolsas` chama
`window.CGT_ABERTURA_BOLSAS`; saem `painelBolsas` e `desenharBolsas`; a
`CGT_ABERTURA_API` ganha `slotInfo` e `ligarCaixaInfo`);
`public/redes/index.html` (o `<link>` e o `<script defer>` novos, antes de
abertura.js).

Antes, os cuidados do passo 0 da primeira publicação, mais abaixo
(`git pull`, a conta, o projeto). Publicar: só o Hosting, como no passo 1
da seção de 07/10 (sem regras: a leitura é a mesma). Conferir:

```
curl.exe -s https://global.qaleph.com/redes/abertura-bolsas.js | findstr CGT_ABERTURA_BOLSAS
curl.exe -s https://global.qaleph.com/gaia | findstr abertura-bolsas
```

As duas linhas têm de imprimir algo. Na página (Ctrl+F5): os seis quadros
no painel das bolsas, sem os chips de filtro, e o destaque abrindo com
"497 cotas".

**Publicado em 20/10/2026, à noite, nos dois lugares** (Hosting e domínio
próprio, abaixo).

### O domínio próprio (redegaiacapesglobal.ufg.br) é outra publicação

Desde 20/10/2026 o domínio da rede NÃO é o Weby com quadro (o plano da
seção 4, que ficou para o registro) nem o Hosting do Firebase: é o nginx
da VM do LAMCAD (200.137.215.141, a mesma de gestaoadm.prpg.ufg.br)
servindo uma CÓPIA de `public/` em `/srv/www/rede`, dono `suporte` (sem
sudo para publicar). A config é `/etc/nginx/prpg-rede.inc`, uma tradução
do firebase.json (gerada por lib-nginx.sh; os rewrites dos módulos estão
lá, e qualquer arquivo novo sob `/redes/` ou `/assets/` é servido sem
mudança de config). **O deploy do Firebase não chega lá**: depois do
passo 1, publicar também na VM:

```
cd <clone atualizado>/public
tar -czf ~/rede-front-<commit>.tar.gz .
scp ~/rede-front-<commit>.tar.gz suporte@200.137.215.141:~/
ssh suporte@200.137.215.141 "cp -a /srv/www/rede ~/rede.bak-<data> && tar -C /srv/www/rede -xzf ~/rede-front-<commit>.tar.gz"
curl.exe -s https://redegaiacapesglobal.ufg.br/redes/abertura-bolsas.js | findstr CGT_ABERTURA_BOLSAS
```

A chave é a `~/.ssh/lamcad_prpg` (com passphrase; porta 22). O backup
fica na home do suporte (`/srv/www` é do root, não dá para criar pasta
irmã). Em 20/10/2026 ficou lá o `~/rede.bak-20261020`, a versão de antes
do painel novo. O cache do nginx é de até 5 minutos (max-age=300).

Em 21/10/2026, com a seção `/ajuda`, o `try_files` do `location /` ganhou
`$uri/` (`try_files $uri $uri.html $uri/ /redes/painel/index.html;`):
sem isso, pasta nova com index.html caía no catch-all e abria o PAINEL
(com a tela de login, parecendo página privada), em vez do conteúdo; a
forma sem barra agora redireciona (301) para a com barra. O mesmo
conserto foi aplicado ao modelo do kit na home do suporte
(`kit-vm-lamcad-v3/nginx/prpg-rede-front.inc.tpl`), para uma regeneração
não desfazer o fix. O endereço público oficial do tutorial é
https://redegaiacapesglobal.ufg.br/ajuda/assinatura-externa/ (declarado
como canonical na própria página).

## 11/10/2026: a faixa de capítulo, os ícones novos e o nome da rede no topo

O que muda em `/gaia`: (1) no topo, acima da marca CAPES Global, entra o
nome da rede como título da página ("Rede GAIA", com o nome por extenso
numa linha abaixo), e a marca encolhe; o nome vem do doc `redes/gaia`
(`nome` e `nome_completo`), que a regra já abre a GET anônimo, por isso não
há carga nem regra nova. (2) Na seção do orçamento, o cabeçalho de cada
cartão vira uma faixa verde (no tema escuro, verde-claro com tinta escura)
com o ícone num disco e a etiqueta sobre o título, maior; os ícones passam
a bolsa com cifrão, pizza, pilha de calendários e cúpula com colunas. (3) A
medida do cartão "Distribuição por tema" ficou mais curta. (4) A Inter passa
a carregar o peso 800. (5) Na segunda publicação do dia, a entrada: a
folha vai para o lado do nome, em escala de manchete (96px numa tela de
1920), o nome por extenso logo abaixo, a marca menor, os parágrafos numa
coluna e, no fim, a fileira "A Rede em números · 2026 a 2030" (programas,
instituições, temas, total aprovado), montada do resumo público; globo e
texto viram um grupo centrado nas telas largas; no celular a fileira some.
Escolhida entre cinco propostas e uma combinação (a "combinada").

Arquivos: `public/redes/hero-globo/hero-widget.js` (métodos `rede` e
`fatos`, CSS de `.hgo-com-rede`), `public/redes/abertura.js` (`lerRede`,
`nomeNoHero`, `fatosNoHero`),
`public/redes/abertura-orcamento.js` (`envolverCabecalhos`, glifos, medida),
`public/assets/css/abertura-orcamento.css` (a faixa) e
`public/assets/css/style-global.css` (o `@import`).

Publicar: só o Hosting, como no passo 1 da seção de 07/10. Conferir:

```
curl.exe -s https://global.qaleph.com/redes/abertura-orcamento.js | findstr envolverCabecalhos
curl.exe -s https://global.qaleph.com/redes/hero-globo/hero-widget.js | findstr hgo-rede-nome
curl.exe -s https://global.qaleph.com/redes/hero-globo/hero-widget.js | findstr hgo-fatos
```

As duas linhas têm de imprimir algo. Na página (Ctrl+F5): "Rede GAIA" no
topo e as faixas verdes nos quatro cartões do orçamento.

## 07/10/2026: o orçamento aprovado em quatro cartões

O que muda na página `/gaia`: abaixo do mapa e do painel das bolsas, o
orçamento passa a ser UMA seção, "Orçamento aprovado da Rede, 2026 a 2030",
com quatro cartões: "Orçamento da Rede", "Distribuição por tema" (os temas e
o Comitê Gestor; o nome de cada programa abre o orçamento dele), "Cronograma
orçamentário" (a faixa do total por exercício e um bloco de números por ano)
e "Distribuição por instituição" (o Comitê Gestor). Até 10/10/2026 os
títulos eram perguntas: "Quanto a Rede tem?", "Para quem vai?", "Quando?" e
"Quem executa no Comitê Gestor?". Saem as três seções antigas: os quatro números do
orçamento (Orçamento Total, Executado, Saldo Disponível, Prestação
Pendente), "Comitê Gestor: Missões, Ações e Bolsas" e "Valores por Tema". O
globo, o mapa, os painéis e as logos não mudam.

Arquivos: `public/redes/abertura-orcamento.js` e
`public/assets/css/abertura-orcamento.css`, novos, e as mudanças em
`public/redes/index.html`, `public/redes/abertura.js` e
`public/assets/css/abertura.css`. O dado é o mesmo `publico/resumo` que já
está no ar, e a seção nova funciona com ele como está.

Antes, os cuidados do passo 0 da primeira publicação, mais abaixo
(`git pull`, a conta, o projeto). O deploy publica a pasta `public/` do
clone de onde ele roda: ela tem de ter os arquivos acima.

### Passo 1: só o Hosting

```
firebase deploy --only hosting --project global-qaleph
```

Sem regras: `firestore.rules` não mudou, e a página lê o mesmo documento.

Conferir, no PowerShell ou no Prompt de Comando (`curl.exe` com o `.exe`,
para o PowerShell não trocar pelo `Invoke-WebRequest`):

```
curl.exe -s https://global.qaleph.com/redes/abertura-orcamento.js | findstr CGT_ABERTURA_ORCAMENTO
curl.exe -s https://global.qaleph.com/gaia | findstr secao-orcamento
```

As duas linhas têm de imprimir algo. Depois, abrir
`https://global.qaleph.com/gaia` com Ctrl+F5 (o JS e o CSS ficam até 5
minutos no cache do navegador) e rolar até abaixo do painel das bolsas: os
quatro cartões estão lá, e os quatro números antigos, o Comitê Gestor em
barras e os "Valores por Tema" não aparecem mais. No celular, o cartão
"Cronograma orçamentário" mostra uma linha por ano. Se a seção não aparecer, o console do
navegador (F12) diz por quê, numa linha que começa com
`[CGT] abertura orçamento:`; o resto da página continua de pé.

### Passo 2: recarregar `publico`, para os nomes dos programas

No ar, parte dos nomes dos programas ainda está em maiúsculas
("CIÊNCIAS AMBIENTAIS" ao lado de "Biodiversidade Animal") e um está sem
acento ("Saude Coletiva"). O pacote local já os traz em caixa de título e
com acento (commit af6d7d2); falta gravar `publico` de novo, só essa
coleção. É a ferramenta do passo 3 da primeira publicação:

```
python automacao/carga-proposta/conferir.py
python automacao/carga-proposta/servir.py
```

Abre `http://localhost:8787/automacao/carga-proposta/` (pelo nome
`localhost`, não por `127.0.0.1`). Na página: **Sessão** com a conta Google
do Comitê Administrativo da UFG na rede; no **Pré-voo**, desmarcar todas as
coleções e marcar só `publico` (1 documento); **Carga**: clicar em
Carregar. O relatório tem de trazer `publico: 1 gravados (0 novos, 1
atualizados)` e `0 erros`.

Conferir: recarregar `https://global.qaleph.com/gaia`, abrir um tema em
"Distribuição por tema" e ler os programas: "Ciências Ambientais" e "Saúde
Coletiva", em caixa de título e com acento, e nenhum nome todo em
maiúsculas. O mesmo nome aparece no título da caixa que abre ao clicar nele.

Para voltar atrás: o console do Firebase guarda as versões anteriores do
Hosting (Hosting, histórico de versões), e a anterior pode ser reposta de
lá. A carga do passo 2 só regrava o documento público com os mesmos
valores e os nomes corrigidos.

## A primeira publicação (03/10/2026)

Para quem tem acesso ao projeto Firebase `global-qaleph` (a conta que faz
`firebase deploy`). São três passos, nesta ordem, e o terceiro é o que
costuma ser esquecido: sem ele a página abre só com o globo.

O que está sendo publicado: a abertura pública em `/{rede}` (mapa com relevo,
painéis de ODS, políticas públicas e bolsas, logos das IFES), a regra nova
`match /publico` no Firestore, e tudo o mais que está no `master` do
repositório (inclusive a tela do Comitê Gestor, da outra máquina).

## 0. Antes

```
cd <pasta do clone do global-qaleph>
git pull
firebase login:list
firebase use global-qaleph
```

`firebase login:list` tem de mostrar uma conta que enxergue o projeto. Se
`firebase use global-qaleph` falhar com "not found", a conta logada não tem
acesso: é outra conta, ou é outra pessoa que publica.

## 1. Regras do Firestore e Hosting

```
firebase deploy --only firestore:rules,hosting --project global-qaleph
```

Dois alvos num comando só. As regras vêm primeiro de propósito: a carga do
passo 3 é recusada enquanto `match /publico` não estiver publicado.

Conferir sem abrir a página (ela ainda não vai mostrar nada de novo, ver o
passo 2): o CSS novo tem de estar no ar e a regra nova tem de responder
"não encontrado", e não "sem permissão":

```
curl -s https://global.qaleph.com/assets/css/abertura.css | findstr ab-sangria
curl -s -o NUL -w "%{http_code}" "https://firestore.googleapis.com/v1/projects/global-qaleph/databases/(default)/documents/redes/gaia/publico/resumo?key=<apiKey de public/assets/js/firebase-config.js>"
```

A primeira linha tem de imprimir algo; a segunda, `404` (documento ainda não
existe, regra publicada). `403` significa que a regra não subiu.

## 2. O que a abertura ainda não tem

Neste ponto `/gaia` continua mostrando SÓ o globo, igual a antes: a abertura
inteira (mapa, painéis, logos, orçamento, Comitê Gestor, temas) fica
escondida enquanto o documento público `redes/gaia/publico/resumo` não
existe no banco (`init()` em abertura.js desiste sem ele, com um aviso no
console). É a carga do passo 3 que o cria. Medido em 03/10/2026: o deploy do
passo 1 saiu às 23h e a página ficou idêntica à antiga até a carga.

## 3. A carga de `publico` e `painel`

Na mesma pasta do clone, numa máquina com Python 3:

```
python automacao/carga-proposta/conferir.py
python automacao/carga-proposta/servir.py
```

Abre `http://localhost:8787/automacao/carga-proposta/` (pelo nome
`localhost`, não por `127.0.0.1`: o login do Google recusa o número).

Na página:

1. **Sessão**: entrar com a conta Google que é do Comitê Administrativo da
   UFG na rede (a página mostra o vínculo encontrado).
2. **Pré-voo**: a tabela lista as coleções. Desmarcar todas e marcar só:
   - `publico` (o resumo que a abertura lê: 1 documento);
   - `painel` (as logos do hero, `hero_logos`: 1 documento, merge).
   As outras coleções já foram carregadas em 02/10/2026; recarregá-las não
   duplica, mas não é necessário.
3. **Carga**: gravar. O relatório diz "2 gravados". Se disser que `publico`
   foi recusado por permissão, o passo 1 não publicou as regras.

Conferir: recarregar `https://global.qaleph.com/gaia`. Agora aparecem, ao redor
do mapa, "Quais ODS a Rede mais aborda?", "A quais políticas públicas a
proposta responde?", "Para onde vão as bolsas?" e, abaixo do mapa, as seis
logos (Coordenadora e Associadas).

## 4. O domínio da rede na UFG (redegaiacapesglobal.ufg.br)

**Superado em 20/10/2026**: o domínio virou domínio próprio servido pelo
nginx da VM do LAMCAD, sem Weby e sem quadro; o procedimento vigente está
na seção de 20/10/2026, no alto deste arquivo. O que segue fica como
registro do plano original.

O domínio é um site Weby da UFG (DNS no balanceador do Weby,
200.137.218.130; só o CERCOMP mexe nisso). A porta de entrada entra nele
como um quadro na página inicial, com o cabeçalho e o rodapé da UFG em
volta: o HTML para colar está em `automacao/weby-embed-rede-gaia.html`.

Antes de colar, o hosting do Qaleph precisa permitir ser emoldurado por
sites da UFG. Em `firebase.json`, na regra de cabeçalhos de `/**`, trocar

```
{ "key": "X-Frame-Options", "value": "SAMEORIGIN" }
```

por

```
{ "key": "Content-Security-Policy", "value": "frame-ancestors 'self' https://*.ufg.br" }
```

e publicar só o hosting: `firebase deploy --only hosting --project global-qaleph`.
Conferir: `curl -sI https://global.qaleph.com/gaia | findstr -i frame` tem de
mostrar `content-security-policy: frame-ancestors 'self' https://*.ufg.br`.
Isso continua proibindo qualquer outro site de emoldurar o sistema.

O botão Entrar dentro do quadro leva a janela inteira ao sistema
(`sairDoQuadro` em `public/redes/index.html`): o login do Firebase não
funciona dentro de um iframe de outro domínio nos navegadores que bloqueiam
armazenamento de terceiros.

## Se algo der errado

| sintoma | causa provável | o que fazer |
|---|---|---|
| `/gaia` abre só com o globo, sem mapa | hosting não publicado, ou cache | repetir o passo 1; Ctrl+F5 |
| mapa aparece, painéis e logos não | `publico/resumo` não existe | passo 3 |
| carga diz "permission-denied" em `publico` | regras não publicadas | repetir o passo 1 só com `firestore:rules` |
| no console do navegador: `[CGT] abertura: sem publico/resumo: permission-denied` | idem | idem |
| precisa voltar atrás | o hosting guarda as versões anteriores | `firebase hosting:clone global-qaleph@<versão> global-qaleph:live`, com a versão que estava no ar antes (anote-a antes do deploy: `firebase hosting:channel:list --project global-qaleph --json`). Não existe `hosting:rollback` na CLI. As regras não têm rollback, mas a regra nova só ABRE leitura de `publico`, nada mais |

## O que fica de aviso

- A abertura é pública e cada visita lê UM documento (`publico/resumo`, uns
  20 KB). Não há leitura de outras coleções sem login.

Detalhes: `automacao/carga-proposta/README.md` (a carga) e
`automacao/previa-painel/README.md` (a prévia local, para ver antes de
publicar).
