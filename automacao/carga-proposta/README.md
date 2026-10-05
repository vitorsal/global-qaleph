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
| `planilha-bolsas-2027.py` | lê a planilha de orçamento da PRPG (aba "Bolsas 2027 · Ajuste dos Temas") e escreve `dados/bolsas-2027-ajuste.json`, conferindo linha a linha, tema a tema e contra o resumo da própria aba. A planilha não fica no repositório (outras abas trazem nomes e e-mails); fica o JSON com a origem anotada |
| `atualizar.py` | aplica a `gaia-proposta.json` a atualização de outubro/2026: exercícios como na plataforma da CAPES, cotas de 2027 dos temas pelo ajuste, duração em toda cota, orçamento por PPG, `publico/resumo` regenerado. Idempotente (marca em `atualizacoes` o que já aplicou) |
| `planilha-ppgs.py` | lê a planilha de adequações (abas "Orçamento por PPG e Ano" e "Distribuição por PPG Atualizada") e escreve `dados/ppgs-orcamento.json`: o rateio de cada um dos 54 PPGs por exercício e rubrica, mais as cotas estimadas por modalidade. É o que abre ao clicar no nome do PPG na abertura. Confere somas por linha, por ano, entre as abas e por tema |

## O que a carga traz

| coleção | documentos | o que é |
|---|---|---|
| `diagnostico` | 6 | uma IES por documento, com PPGs, infraestrutura, cotutelas, currículo em língua estrangeira, presença internacional, sociedade civil e anuência |
| `plano_acao` | 4 | os quatro temas, com objetivo, justificativa, ODS, políticas do Anexo IV, as 38 ações (10 + 12 + 8 + 8) e os 250 indicadores |
| `orcamento` | 100 | uma linha por exercício e rubrica, nos anos da plataforma da CAPES (temas 2027 a 2030; Comitê Gestor 2026 a 2029 no custeio e 2027 a 2030 nas bolsas): R$ 62.394.416,28, sendo R$ 7.283.131,84 do Comitê Gestor e R$ 55.111.284,44 dos temas. Traz a lista `desativar` com as linhas que saíram de cena |
| `bolsas_cotas` | 75 | as cotas de bolsa por ano, modalidade, destino e duração: R$ 27.073.949,40 (497 cotas). 2027 dos temas é o ajuste aprovado em ago/2026; o resto é o PDF nos anos da plataforma. Marcada `substituir`: a carga apaga da rede o que não está no arquivo |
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

Duas baixas, que a tabela do pré-voo mostra em "Vão sair" e "Vão
desativar" e a confirmação da carga repete em maiúsculas:

- **sair**: numa coleção marcada `substituir` (hoje só `bolsas_cotas`), o que
  a própria carga gravou (carimbo `carga_proposta`), existe na rede e não
  está mais no arquivo é **apagado** depois das gravações. Documento sem
  carimbo é de outra origem: fica, e o pré-voo o lista. Cota planejada não
  tem execução pendurada nela, então apagar é seguro.
- **desativar**: os ids que o arquivo lista em `desativar` (hoje as 25
  linhas de `orcamento` de 2026) **saem** se não têm execução lançada
  (`executado`, `lancamentos_seq` e `despesas_contadas` zerados), porque a
  tela de Orçamento não olha `ativa` e continuaria abrindo em 2026 com
  elas; com execução lançada recebem `ativa: false` com merge e ficam,
  inativas, que é o que `execucaoFinanceira.ts` espera.
- As baixas só rodam quando todas as gravações da coleção passaram; com
  erro ficam adiadas, e repetir a carga depois de corrigir resolve.
- Linha de `orcamento` existente cujo `aprovado` mudou tem `saldo` e
  `estourada` refeitos a partir do executado que já está na rede, e ganha o
  evento no `historico`, como `registrarDotacao`.

## A atualização de outubro/2026

A PRPG mandou em 04/10/2026 duas planilhas com os dados atualizados (as
origens estão em `dados/bolsas-2027-ajuste.json`). Os totais não mudaram em
um centavo; mudou a estrutura:

1. **Exercícios como a plataforma da CAPES registra.** Os temas em 2027 a
   2030: o primeiro ano do PDF (2026) virou o último (2030) e 2027 a 2029
   ficaram. O Comitê Gestor executa desde 2026: o custeio dele (missões,
   ações institucionais) fica em 2026 a 2029 como no PDF, e só as bolsas da
   UFG no Comitê andam um ano, 2027 a 2030 (aba "Bolsas UFG Comitê Gestor").
   Em 2026, portanto, há só o orçamento do Comitê Gestor. A primeira carga
   de 04/10 tinha andado também o custeio do Comitê; o usuário corrigiu no
   mesmo dia, e `atualizar.py` lista para sair as 12 linhas de 2030 que
   aquela carga criou (`RETIRAR_TAMBEM`).
2. **Cotas de bolsa de 2027 dos temas** trocadas pelo quadro final do ajuste
   aprovado pelos Coordenadores de Tema em agosto de 2026: 188 cotas (eram
   114), por modalidade, destino e duração, R$ 7.421.714,40 dentro do teto
   de R$ 7.434.797,00 (saldo não distribuído de R$ 13.082,60, que não passa
   para 2028). Entra a primeira bolsa de pós-doutorado da Rede.
3. **Duração em toda cota** (`duracao_meses`, deduzida do valor por
   beneficiário dos Anexos VI e VII), que passou a fazer parte da chave
   natural e do id, porque o ajuste tem, no mesmo tema, modalidade e
   destino, cotas de 4, 6, 7 e 9 meses.

4. **Orçamento por PPG** em `publico/resumo.ppgs[].orcamento` (rateio por
   exercício e rubrica, cotas estimadas por modalidade), para o clique no
   nome do PPG na abertura, como a página de divulgação fazia. É estimativa
   de rateio, feita antes da conversão final das bolsas de 2027: soma
   R$ 55.422.332,44, R$ 311.048,00 a mais que o aprovado dos temas, porque
   8 das 10 capacitações dos PPGs nota 3 e sem nota (8 × R$ 38.881; as 2
   de Equidade já estavam descontadas) entraram sem descontar as bolsas que
   as custeiam. A caixa avisa que é estimativa, arredondada ao centavo, e
   que o teto que vale é o do tema.

O que ficou de fora, de propósito: a proposta de 13 capacitações para o
Comitê Gestor UFG em 2027 (a planilha a chama de "sugestão"; mantido o PDF).

Para gravar: `conferir.py`, depois a carga marcando `orcamento`,
`bolsas_cotas` e `publico`. No pré-voo, `orcamento` tem 100 linhas no
arquivo (temas 2027 a 2030, custeio do Comitê 2026 a 2029, bolsas da UFG
2027 a 2030) e, nas baixas, as 12 linhas de tema de 2026, a de bolsas da UFG
de 2026 e as 12 de custeio do Comitê em 2030 da primeira carga, divididas
entre "vão sair" (sem execução) e "vão desativar" (com execução);
`bolsas_cotas` tem 75 cotas, e as de id antigo (sem duração) saem. A lista
de ids abre logo abaixo da tabela.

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
python automacao/carga-proposta/atualizar.py
python automacao/carga-proposta/conferir.py
```

`montar.py` valida travessões, siglas e nomes de tema canônicos, ids
repetidos, e renumera `ordem` em `convenios` (obrigatória: sem ela o
documento some da lista). Ele remonta o PDF puro; `atualizar.py` reaplica a
atualização de outubro/2026 (acima) por cima, e é idempotente: rodar sobre
um arquivo já atualizado não anda os anos de novo. `conferir.py` só aceita
exercícios 2027 a 2030 e cotas com duração.
