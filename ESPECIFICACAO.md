# Especificação do Qaleph Global

**GERADO** por `automacao/ferramentas/gerar-especificacao.js`, em 2026-08-20.
Não editar à mão — a próxima geração apaga.

Este arquivo responde **o quê**: que telas existem, que coleções existem, quem
alcança o quê, por que estados um pedido passa. Ele **não** responde *por quê*:
a razão de cada decisão mora nos comentários do código e nas mensagens de
commit, e nenhum gerador a extrai. Uma especificação que se diz completa e só
lista nomes é pior que nenhuma — quem a lê para de procurar a explicação onde
ela está.

Para o conteúdo campo a campo de cada coleção, com a norma que o exige, veja
[`public/redes/SCHEMA.md`](public/redes/SCHEMA.md), que é escrito à mão e
conferido por `automacao/ferramentas/conferir-schema.js`.

## Telas

Uma rede é o primeiro segmento do endereço: `global.qaleph.com/{rede}/{módulo}`.

| rota | arquivo |
|---|---|
| `/{rede}/painel` | `/redes/painel/index.html` |
| `/{rede}/meus-dados` | `/redes/meus-dados/index.html` |
| `/{rede}/dimensoes` | `/redes/dimensoes/index.html` |
| `/{rede}/dimensao/**` | `/redes/dimensao/index.html` |
| `/{rede}/diagnostico` | `/redes/diagnostico/index.html` |
| `/{rede}/plano-acao` | `/redes/plano-acao/index.html` |
| `/{rede}/convenios` | `/redes/convenios/index.html` |
| `/{rede}/mobilidade` | `/redes/mobilidade/index.html` |
| `/{rede}/curriculo-internacional` | `/redes/curriculo-internacional/index.html` |
| `/{rede}/producao-cientifica` | `/redes/producao-cientifica/index.html` |
| `/{rede}/beneficiarios` | `/redes/beneficiarios/index.html` |
| `/{rede}/comunicacao` | `/redes/comunicacao/index.html` |
| `/{rede}/riscos` | `/redes/riscos/index.html` |
| `/{rede}/capes-pedidos` | `/redes/capes-pedidos/index.html` |
| `/{rede}/relatorios` | `/redes/relatorios/index.html` |
| `/{rede}/orcamento` | `/redes/orcamento/index.html` |
| `/{rede}/instrumentos` | `/redes/instrumentos/index.html` |
| `/{rede}/configuracoes` | `/redes/configuracoes/index.html` |

## Coleções, por faixa de acesso

Os dados moram em `redes/{rede}/<coleção>`. A faixa decide quem lê o quê —
quem manda é `firestore.rules`; `db.js` só monta a consulta que a regra aceita.

**Faixa da rede** — todo membro ativo lê (11):
`redes`, `painel`, `governanca`, `plano_acao`, `riscos`, `projetos`, `gestores`, `temas`, `cotutelas`, `projetos_cooperacao`, `governanca_ies`

**Faixa restrita** — só Comitê Administrativo e Comitê Gestor (4):
`beneficiarios`, `membros`, `repasses`, `presencas_internacionais`

**Recortadas por projeto** — o Coord. de Projeto lê só o que carrega o
`projeto_id` dele (10):
`bolsas`, `bolsas_cotas`, `mobilidade`, `despesas`, `afastamentos`, `orcamento`, `producao_cientifica`, `editais_internos`, `propriedade_intelectual`, `pedidos`

## Estados de um pedido de gasto

Dois valores podem mostrar o mesmo rótulo: a espera é uma só para quem pede,
e a distinção entre "chegou" e "alguém pegou" é de quem opera a fila.

| valor no banco | rótulo na tela |
|---|---|
| `rascunho` | Rascunho — não enviado |
| `enviado` | Aguardando aprovação |
| `em_analise` | Aguardando aprovação |
| `aprovado` | Aprovado |
| `devolvido` | Devolvido |
| `rejeitado` | Rejeitado |
| `prest_pendente` | Prestação pendente |
| `prest_em_analise` | Prestação em análise |
| `prest_pendencia` | Doc rejeitado |
| `prest_aprovada` | Concluído |

## Servidor

| módulo | exporta |
|---|---|
| `criarRede` | `criarRede` |
| `minhasRedes` | `minhasRedes` |
| `gerirMembros` | `cadastrarMembro`, `alterarMembro`, `desativarMembro` |
| `reenviarConvite` | `reenviarConvite` |
| `criarCoordTema` | `criarCoordTema` |
| `criarProjeto` | `criarProjeto` |
| `proporProjeto` | `proporProjeto` |
| `aprovarProposta` | `aprovarProposta` |
| `beneficiarios/hashCpf` | `hashCpf` |
| `execucaoFinanceira` | `registrarOrcamento`, `registrarRepasse`, `registrarDespesa`, `corrigirLancamento` |
| `relatorios` | `registrarEnvioRelatorio`, `registrarParecerRelatorio`, `registrarDevolucaoRelatorio` |
| `cronogramaRelatorios` | `gerarCronogramaRelatorios` |
| `definirVigencia` | `definirVigencia` |
| `diagnostico` | `salvarDiagnostico`, `salvarDiagnosticoSwot` |
| `dimensoes` | `definirMetaDimensao` |
| `notificarCG` | `notificarCGNovoCoordTema` |
| `notificarCadastros` | `avisarCGdeCoordTema` |
| `beneficiarios/onBeneficiarioWrite` | `onBeneficiarioWrite` |
| `onUsuarioVinculosChange` | `onUsuarioVinculosChange` |
| `onLinkPpgCadastrado` | `onLinkPpgCadastrado` |
| `notificarPedido` | `notificarPedido` |
| `fluxoDoPedido` | `fluxoDoPedido` |
| `fluxoDoPedido` | `marcarPrestacaoPendente` |
| `onDespesaEscrita` | `onDespesaEscrita` |
| `onChamadoResolvido` | `onChamadoResolvido` |
| `notificarPrazos` | `notificarPrazos` |
| `notificarCadastros` | `lembrarCadastroIncompleto`, `// seg 09h — cadastro de membro pela metade
  resumoDeCadastros`, `// seg-sex 18h — resumo do dia
  prazosDaBolsa`, `// diario 08h — apolice e retorno
  avisarContratoAVencer`, `// diario 07h — contrato da rede
  lembrarDadosDaRede`, `// qua 09h — dados da rede incompletos
  lembrarBeneficiarioDaFicha`, `// ter 10h — ficha do beneficiario` |

## Storage

Fora destes caminhos, nada é lido nem escrito.

- `/redes/{rede}/membros/{allPaths=**}`
- `/redes/{rede}/termos/{allPaths=**}`
- `/redes/{rede}/cotutelas/{allPaths=**}`
- `/redes/{rede}/setor_nao_academico/{allPaths=**}`
- `/redes/{rede}/governanca_ies/{allPaths=**}`
- `/redes/{rede}/pedidos/{pedidoId}/{allPaths=**}`

## Listas de referência

Servidas pelo Hosting em `/assets/dados/`, com `max-age=3600`.

| arquivo | registros | fonte |
|---|---|---|
| `estados.json` | 27 | IBGE — Serviço de Dados Abertos (servicodados.ibge.gov.br) |
| `instituicoes.json` | 112 | Edital CAPES nº 13/2025 — Resultado Final (SEI 2787736), 7 páginas |
| `moedas.json` | 145 | IBGE — Serviço de Dados Abertos (servicodados.ibge.gov.br) |
| `municipios.json` | 5571 | IBGE — Serviço de Dados Abertos (servicodados.ibge.gov.br) |
| `ods.json` | 17 |  |
| `paises-regiao.json` | 4 | Agrupamento por continente das 193 nações da lista do IBGE (paises.jso |
| `paises.json` | 193 | IBGE — Serviço de Dados Abertos (servicodados.ibge.gov.br) |
| `politicas.json` | 49 |  |
