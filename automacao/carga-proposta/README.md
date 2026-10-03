# Carga da proposta aprovada na rede

Leva para o sistema o que a proposta aprovada ao CAPES-Global.Edu já traz:
temas e plano de ação (ações e indicadores), orçamento por exercício e rubrica,
diagnóstico de cada IES, governança, parcerias estratégicas, contrapartidas,
PPGs do Anexo I e documentos da rede. É o passo que vem logo depois de
`criarRede`: em vez de o Comitê Administrativo digitar 300 páginas tela a
tela, ele confere e clica.

Três peças:

| arquivo | o que é |
|---|---|
| `gaia-proposta.json` | os documentos prontos, por coleção, com a chave natural de cada uma. Gerado por `montar.py` a partir da extração do PDF (`proposta_aprovada_rede_gaia_Março_2026.pdf`, 304 páginas) |
| `index.html` | a página que grava. Roda no navegador, **com a sessão de quem já entra no site**, e por isso passa pelas mesmas regras do Firestore que as telas |
| `servir.py` | servidor local que serve a página e a configuração pública do Firebase (`/public/assets/js/firebase-config.js`) |
| `conferir.py` | confere o arquivo contra os contratos do sistema antes de qualquer gravação: recalcula os ids de `orcamento` por `chaveOrcamento`, soma o orçamento e compara com os totais impressos na proposta, valida 31 campos de lista fechada, as siglas do Anexo IV, a grafia dos temas, a `ordem` de `convenios` e as contagens (6 IES, 4 temas, 38 ações, 250 indicadores) |
| `comites.json` | os 12 nomes do Comitê Gestor e os 15 do Comitê Administrativo, por IES. **Não é carregado** (ver abaixo): serve para o cadastro em Configurações |

## O que a carga traz

| coleção | documentos | o que é |
|---|---|---|
| `diagnostico` | 6 | uma IES por documento, com PPGs, infraestrutura, cotutelas, currículo em língua estrangeira, presença internacional, sociedade civil e anuência |
| `plano_acao` | 4 | os quatro temas, com objetivo, justificativa, ODS, políticas do Anexo IV, as 38 ações (10 + 12 + 8 + 8) e os 250 indicadores |
| `orcamento` | 100 | uma linha por exercício e rubrica: R$ 62.394.416,28, sendo R$ 7.283.131,84 do Comitê Gestor e R$ 55.111.284,44 dos temas |
| `bolsas_cotas` | 55 | as cotas de bolsa por ano, modalidade e destino: R$ 27.087.032,00 |
| `convenios` | 131 | as parcerias internacionais estratégicas de cada tema |
| `setor_nao_academico` | 43 | as parcerias com empresas, governo, sociedade civil e organismos internacionais |
| `contrapartidas` | 28 | as contrapartidas que cada IES ofereceu |
| `documentos` | 28 | ofícios, cartas das FAPs e PEIs listados na seção 8 |
| `governanca_ies` | 6 | PEI, unidade de RI, centro linguístico e PPGs por nota, por IES, no ano 2025 |
| `plano_acao_pei` | 6 | o envio do PEI de cada IES |
| `riscos` | 8 | os riscos mapeados na seção de governança, abertos |
| `faps` | 5 | FAPEG, FAPERJ, FAPERGS e as cartas de apoio |
| `governanca`, `diagnostico_swot`, `painel` | 1 cada | a narrativa de governança, o SWOT da Rede, e o nome oficial da Rede mais as logos da abertura (`hero_logos`) |
| `publico` | 1 | `publico/resumo`: a vitrine da abertura pública em `/gaia` (instituições com cor e UF, PPGs com nota, Comitê Gestor e temas por ano e rubrica, totais) e, em `analises`, os três painéis explicativos já contados (ODS por tema, políticas públicas do Anexo IV por tema, bolsas por modalidade com um recorte por tema e um pelo Comitê Gestor). Gerado por `montar.py` a partir das outras coleções; **exige a regra `match /publico` publicada** (ver abaixo) |
| `temas` | 4 | só o id de cada tema, para o backend. **A regra recusa** (ver abaixo) |

## Por que pelo navegador, e não por script

Não há chave de conta de serviço neste projeto, e não haverá: a organização
bloqueia a criação (`iam.disableServiceAccountKeyCreation`), e o Admin SDK
ignoraria as regras. A página usa o SDK de cliente: quem grava é a pessoa, com
o papel que ela tem na rede, e o que a regra nega a página relata documento a
documento. É a mesma permissão de cadastrar pelas telas, só que de uma vez.

## Como rodar

```
python automacao/carga-proposta/conferir.py     # antes, sempre
python automacao/carga-proposta/servir.py
```

Abre `http://localhost:8787/automacao/carga-proposta/`.

**Pelo nome, não pelo número.** `localhost` e `127.0.0.1` são o mesmo
computador e dois domínios diferentes para o Firebase Auth: a lista de domínios
autorizados do projeto já vem com `localhost` e não com o endereço numérico.
Por `127.0.0.1` o login morre em `auth/unauthorized-domain` antes de abrir a
janela do Google.

Na página:

1. **Sessão**: entrar com a mesma conta Google de `global.qaleph.com`. A
   página mostra o vínculo encontrado em `redes/gaia/membros` (papel e IES).
   Quem carrega tudo é o Comitê Administrativo da IES coordenadora.
2. **Arquivo**: confere versão, data e contagens do `gaia-proposta.json`, e
   as decisões interpretativas registradas na montagem.
3. **Pré-voo**: lê o que já existe em cada coleção da rede e casa por chave
   natural (sigla da IES, nome do tema, instituição parceira, id do
   orçamento). O que já existe será **atualizado com merge**; o que não
   existe nasce. A tabela diz quantos de cada. Desmarque o que não quiser.
4. **Carga**: grava documento a documento, registra `carga_proposta`
   (versão, quando, por quem) em cada um, e ao final oferece o relatório em
   JSON, com os erros de permissão por documento, se houver.

Rodar duas vezes não duplica: o pré-voo casa pela chave e os ids dos
documentos novos são determinísticos (`prop-<chave>-<hash>`).

## O que a carga NÃO faz, de propósito

- **Não cria vínculos em `membros`.** Os 12 integrantes do Comitê Gestor (um
  pró-reitor e um responsável de RI por IES) e os 15 do Comitê Administrativo
  estão na proposta, mas vínculo só nasce pela callable `cadastrarMembro`, que
  exige o documento comprobatório e dispara convite por e-mail. A lista está
  em `comites.json`, para o cadastro em Configurações. A proposta não traz os
  e-mails: eles vêm como `null`.
- **Não mexe na vigência** já definida pelo Comitê Administrativo em
  `painel/config` e `redes/gaia`: ali só entra `rede_nome`, com merge.
- **Não preenche os 7 valores por dimensão** (`diagnostico.base`/`atual`):
  a proposta não os traz; isso é a linha de base das Dimensões, lançada à
  parte.
- **`temas/{id}` vai ser recusado, e isso é esperado.** O match próprio em
  `firestore.rules` exige `usuarios/{uid}.role == 'admin'`, que `criarRede`
  não grava: nem a credencial de plataforma escreve ali pelo navegador. A
  coleção vem marcada "só admin" e **desmarcada** no pré-voo. Nenhuma tela a
  lê, e as três callables que a leriam (`criarCoordTema`, `criarProjeto`,
  `proporProjeto`) não têm chamador no frontend. Quem precisar dela: ou
  publica uma Cloud Function que a crie com o Admin SDK, ou dá `role: 'admin'`
  a alguém em `usuarios/{uid}`, e aí vale ler o aviso de `MULTI-REDE.md`,
  porque esse campo liga `isBossOrAdmin()` para a pessoa em **todas** as redes.

## A abertura pública depende de uma regra nova

`publico/resumo` é lido **sem login** por `/redes/abertura.js`, a página de
entrada da rede (`global.qaleph.com/gaia`): mapa das instituições, notas CAPES,
orçamento, Comitê Gestor e valores por tema, como a página de divulgação
`pos-ufg.com/gaia` mostrava. As subcoleções da rede exigem vínculo para serem
lidas, então o que a abertura precisa vai pré-agregado num documento só, numa
coleção com leitura aberta: `firestore.rules` ganhou `match /publico/{docId}`
(leitura pública; escrita pela plataforma ou pelo Comitê Administrativo).

**Enquanto essa regra não for publicada** (`firebase deploy --only
firestore:rules`, por quem tem acesso ao projeto), a carga de `publico` é
recusada e a página relata; a abertura em `/gaia` fica só com o globo, como
sempre foi. Publicada a regra, basta rodar a carga de novo marcando só
`publico` (e `painel`, que leva `hero_logos`).

Nada em `publico/resumo` é dado pessoal: são os totais da proposta aprovada,
as instituições e os PPGs com nota, o mesmo que a página de divulgação já
publicava.

## Duas consequências conhecidas

**O "Orçamento total aprovado" do painel vai mostrar R$ 55.111.284,44, não
R$ 62.394.416,28.** O painel soma as linhas de escopo `tema` e mostra o
Comitê Gestor na tabela por IES, separado, com o comentário no código dizendo
exatamente isso ("totais próprios, separados do total do programa"). É a mesma
divisão que a proposta faz entre 6.3.2 e 6.3.3. As 52 linhas do Comitê Gestor
levam `nivel: 'tema'` e `escopo: 'ies'` porque é o que o sistema grava para
linha de IES (`configuracoes.js:868`, `orcamento-envelope.test.ts:152`); com
`nivel: 'comite_gestor'` elas sumiriam da seção "Execução por IFES" e cada IES
apareceria sem teto.

**Os indicadores qualitativos aparecem como 0 / 0 nas telas.** São 53 dos 250.
A tela normaliza `valor` e `meta` para número, e a situação atual e as metas
deles são texto ("Insuficiente", "Bom", "Redes consolidadas"). O texto está
guardado em `meta_intermediaria` e em `metas_por_ano`, com o ano em que cada
meta vence; o que falta é a tela saber ler indicador qualitativo, que é uma
lacuna já registrada no `SCHEMA.md`.

## Regenerar o arquivo

A extração do PDF vive fora do repositório (é trabalho de uma sessão). Para
remontar a partir dos arquivos mapeados:

```
python automacao/carga-proposta/montar.py <pasta_dos_mapeados>
```

`montar.py` valida travessões, siglas e nomes de tema canônicos, ids
repetidos, e renumera `ordem` em `convenios` (obrigatória: sem ela o
documento some da lista).
