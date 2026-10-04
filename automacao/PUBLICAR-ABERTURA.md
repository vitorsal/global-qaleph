# Roteiro: publicar a abertura pública da rede (global.qaleph.com/gaia)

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
| precisa voltar atrás | o hosting guarda as versões anteriores | `firebase hosting:rollback --project global-qaleph` (volta o site; as regras não têm rollback, mas a regra nova só ABRE leitura de `publico`, nada mais) |

## O que fica de aviso

- A abertura é pública e cada visita lê UM documento (`publico/resumo`, uns
  20 KB). Não há leitura de outras coleções sem login.

Detalhes: `automacao/carga-proposta/README.md` (a carga) e
`automacao/previa-painel/README.md` (a prévia local, para ver antes de
publicar).
