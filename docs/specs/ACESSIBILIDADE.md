# Acessibilidade

Como o Qaleph Global (CAPES-Global.edu, `https://global.qaleph.com`) atende
e-MAG 3.1 / WCAG 2.1 AA, o que ainda não atende, e como conferir.

Este documento é **escrito à mão** e deve ser conferido manualmente.

**Não confundir com `/acessibilidade`.** A página `public/institucional/acessibilidade.html` é
para quem *usa* o sistema: diz que recursos existem e como acioná-los. Este
arquivo é para quem *mantém* o sistema: diz por que cada decisão foi tomada.

## Por que isto não é opcional

O sistema atende universidade federal. Obrigam, nesta ordem de força:

- **Lei 13.146/2015 (LBI), art. 63** — acessibilidade obrigatória em sítios,
  com prioridade para entidades públicas.
- **Decreto 5.296/2004, art. 47** — acessibilidade em portais de governo.
- **Lei 10.436/2002 e Decreto 5.626/2005** — Libras.
- **e-MAG 3.1** — o modelo federal, avaliado pela ferramenta oficial **ASES**.
  É ancorado no WCAG 2.1 nível AA.

## A distinção que orienta tudo

Pessoa cega **não usa** o botão de "ouvir o texto". Usa leitor de tela próprio —
NVDA, JAWS, VoiceOver, TalkBack. O que a atende é HTML semântico, rótulo em
campo, `alt` em imagem e navegação por teclado.

A leitura em voz alta da barra serve a **baixa visão, dislexia e baixa
escolaridade**, que são público diferente e igualmente real.

Confundir os dois leva a instalar um widget e declarar o problema resolvido. O
widget é a parte fácil.

## O que existe hoje

### `public/assets/js/acessibilidade.js`

Um arquivo, carregado nas **26 páginas com layout padrão** (de 29 HTMLs no
repositório; ficam de fora apenas `institucional/tutorial-assinatura-externa.html`,
`redes/comunicacao/index.html` e o redirecionamento legado `redes/configuracoes/index.html`),
sem `defer` — o alto contraste e o zoom são aplicados durante o parse, antes do
primeiro paint, pelo mesmo motivo que o `theme.js` não usa `defer`.

Entrega: VLibras, alto contraste, tamanho de texto, destaque de links, leitura
em voz alta, link de pular e os atalhos do e-MAG.

**Por que não dentro do `nav.js`.** O `nav.js` monta a moldura em 20 telas. As
páginas públicas e institucionais sem `nav.js` (`redes/index.html`, `plataforma`,
`institucional/acessibilidade.html`, `institucional/privacidade.html`,
`institucional/termos.html`, `comite-gestor`) incluem justamente as que uma
auditoria alcança sem login.

**Por que canto inferior esquerdo.** Os outros cantos já estavam ocupados:

| elemento | onde | z-index |
|---|---|---|
| faixa de cookies | `fixed`, largura toda, `bottom: 16px` | 9999 |
| botão de suporte | rodapé direito, sobe acima da faixa | — |
| controles do hero | `top: 20px; right: 20px` (só na landing) | — |
| VLibras | direita, por padrão do próprio widget | alto |
| **barra de acessibilidade** | **esquerda** | 9998 |

O recuo acima da faixa de cookies (`--qg-piso`) reusa a mesma medida que
`suporte.js` já fazia do outro lado. Dois cálculos para o mesmo rodapé
divergiriam no primeiro ajuste.

### Alto contraste: por que é bruto

A classe `html.qg-alto-contraste` usa seletor amplo com `!important`. Não é
descuido. Medição no código:

> **460 regras `html.darkmode`** em 17 arquivos CSS, contendo **533 declarações
> de cor literal (`#hex`/`rgb()`) contra 280 via `var(--token)`**.

Dois terços das cores do tema escuro são *hardcoded*. Um `html.alto-contraste`
que redefinisse os 74 tokens de `:root` não alcançaria nenhuma delas, e o modo
ficaria quebrado exatamente nos componentes que mais mudam de cor. Reescrever
as 460 regras é inviável.

O preço é que o seletor amplo apaga gradiente, ícone e gráfico. Daí a lista de
exceções no próprio arquivo: `img`, `canvas`, `svg`, `video` e `[vw]` (o avatar
do VLibras) mantêm fundo transparente e sem filtro.

### Tamanho do texto: por que `zoom` e não `font-size`

O sistema dimensiona em `px` (`body` em 14px, `--space-*` em px). Mexer no
`font-size` da raiz não escalaria quase nada. `zoom` aumenta a página inteira,
que é o que se pede ao apertar A+. Teto em 1.6 — acima disso as tabelas quebram
em coluna ilegível.

### Preferências

Chave `qg-acessibilidade` no `localStorage`, **separada da `daf-theme`** do
`theme.js`: alto contraste e modo escuro são estados diferentes. Trocar o tema
não pode desligar um recurso de acessibilidade.

### Landmarks e cabeçalhos

- `<main id="conteudo">` nas 26 páginas com `acessibilidade.js` (incluindo as
  páginas em folha A4 `cadastro.html` e `meus-dados/index.html`). O `id` é o
  destino do link de pular; a landing **não tinha `<main>` nenhum** e passou a ter.
- `.sr-only` está em `style-global.css` **e** em `institucional.css` *(ex-`documento.css`)*, não no JS: as
  duas páginas jurídicas não carregam o `style-global.css`, e um
  `<h1 class="sr-only">` definido só por JS aparece na tela até o script rodar.
- `plataforma/index.html` ganhou `<h1 class="sr-only">Plataforma</h1>` — era a
  única tela sem cabeçalho algum, porque não carrega `nav.js` e o
  `plataforma.js` não gera título.

### Correção no hero

`.hgo-audio-hidden` escondia três controles (som, vídeo, CTA) só com
`opacity: 0` + `pointer-events: none`. Eles sumiam da tela e **continuavam no
tab order** — o teclado tabulava por botões invisíveis, na página pública.
Ganharam `visibility: hidden` com atraso de 0.35s na transição, igual à duração
do fade, para não matar a animação.

*(O `<audio>` do hero **não** tem autoplay e já tinha controle visível. WCAG
1.4.2 sempre esteve atendido ali — se alguém reabrir o assunto, é falso
positivo conhecido.)*

## O que ainda não atende

Levantado por auditoria em 19/08/2026: 50 achados brutos, 46 verificados por dois
céticos independentes cada, **12 confirmados e 34 refutados**. A taxa de refutação
é o dado mais importante da tabela — análise estática desta base produz muito falso
positivo, e por isso nada abaixo entrou sem prova em arquivo:linha.

| critério | situação | onde |
|---|---|---|
| **1.4.3** contraste de texto | 4 tokens reprovam. Exceção aceita | `style-global.css:31-61` |
| **1.4.11** contraste de borda | campos quase invisíveis. Exceção aceita | `style-global.css:490` |
| **2.4.3** ordem do foco | painel de pedidos e modal de pedido não movem o foco | `capes-pedidos.js:1767`, `pedido-novo.js:2134` |
| **1.1.1** gráficos | radar do painel sem os percentuais; 12 `<svg>` + 2 `<canvas>` | `painel/index.html:62` |
| **3.3.1** erro | validação só visual em 3 formulários | `comunicacao.js:376`, `dimensao.js:363` |
| **1.2.2** legenda | vídeo do hero — depende do dono do conteúdo | `hero-widget.js:1448` |

Fora da tabela, um defeito não relacionado a acessibilidade que a auditoria achou de
brinde: `pedido-novo.js:2131` só remove o listener de Escape no ramo do Escape, então
fechar por clique **vaza o listener no `document`, e cada abertura empilha mais um**.

### Exceção aceita: contraste (WCAG 1.4.3)

Medido sobre `--color-bg: #fafafa`:

| token | valor | razão | AA (4,5:1) |
|---|---|---|---|
| `--color-info` | `#1976D2` | ~4,4:1 | ❌ |
| `--color-warning` | `#d97706` | ~3,1:1 | ❌ |
| `--color-text-muted` | `#9e9e9e` | ~2,6:1 | ❌ |
| `--color-placeholder` | `#ababab` | ~2,2:1 | ❌ |

**Decisão de projeto em 19/08/2026: não corrigir agora**, porque muda a
identidade visual do sistema inteiro. Agravante em `--color-warning`: o âmbar
foi escolhido de propósito no lugar do vermelho por causa de protanopia, com
razões calculadas em `style-global.css` — escurecê-lo mexe numa decisão que já
teve critério.

**Consequência declarada:** o site não fecha 1.4.3, e o ASES vai apontar. O modo
de alto contraste é a alternativa conforme enquanto isso. A exceção está
repetida em `conferir-acessibilidade.js` para não sumir do radar.

### Exceção aceita: contraste de borda de campo (WCAG 1.4.11)

Critério **diferente** do 1.4.3 acima: aquele trata de token de *texto*, este de *borda
de componente*, e exige 3:1.

Em `style-global.css:490-491` o preenchimento do campo é `var(--color-bg)` — a mesma
tinta do `body` — e a borda dá **1,10:1**. No escuro é pior: `--color-border` (`#3E3E42`)
sobre campo `#3C3C3C`, ~1,01:1. Soma-se `appearance: none` na linha 495 sem repor a
seta, e o `<select>` fica indistinguível de um rótulo de texto. Mesmo padrão em
`telas.css:22` e `:306`, e `style-coordenador.css:13,48` *(posteriormente unificado em `pedido.css`)*.

**Decisão de projeto em 19/08/2026: não corrigir.** O modo de alto contraste cobre,
mas é opt-in — e conformidade se julga no estado padrão. Registrado em
`conferir-acessibilidade.js` junto com o 1.4.3.

### Lote corrigido em 19/08/2026

- `form-cadastro.js:430` e `membros-ui.js:240` — as caixas de status ganharam
  `role="status" aria-live="polite"`. São dois formulários **compartilhados** por
  `tabela.js`, `configuracoes.js`, `dimensoes.js`, `meus-dados.js` e `plano-acao.js`:
  "Salvo.", "Preencha X" e as falhas de gravação entravam no DOM sem nenhum anúncio.
- `capes-global.css:2186, 2214, 2269` *(posteriormente unificado em `style-global.css`)* — o foco da barra lateral voltou a ter contorno.
  As três regras traziam `outline: none` agrupado com o `:hover`, e o
  `--color-bg-hover` que deveria compensar **não existe no repositório** — valia sempre
  o fallback de 4%, ~1,08:1. Medido no navegador depois da correção:
  `outline: 2px solid rgb(46,125,50)`, offset `-2px`, em `:focus-visible`.
- `painel/index.html:58` — `<h3>` virou `<h2>`, e `painel.css:261` acompanhou. Era o
  único salto de nível com efeito real.
- `plano-acao.js:421` — o cabeçalho do tema era um `<div>` com `click` e **nenhum**
  `keydown`. Como o corpo fechado é `display: none`, os chips de ODS, os indicadores,
  os planos, os projetos e o formulário de edição do tema ficavam fora da ordem de
  tabulação **e** da árvore de acessibilidade: quem navegava por teclado via uma lista
  de cabeçalhos inertes. Virou `<button type="button">`, que traz foco, Enter e Espaço
  sem handler próprio, com `aria-expanded` sincronizado no toggle e `aria-controls`
  apontando para um `id` novo no corpo. `plano-acao.css:87` ganhou o reset que desfaz
  o que o navegador põe de fábrica em `button` — borda, fundo, fonte e centralização.

  Medido no navegador depois: `display: grid` preservado (`508px 110px 28px`), largura
  cheia, `text-align: left`, foco com `outline: 2px solid rgb(46,125,50)` em
  `:focus-visible`, corpo `display:none` → `block` na ativação, `aria-expanded` virando
  `true`, e o botão de dentro do corpo passando a receber foco.

- `capes-pedidos/index.html`, `diagnostico/index.html`, `meus-dados.js:55` — mais três
  regiões de status mudas, achadas pelo verificador novo (não pela auditoria).

### Quatro checagens novas no verificador

Sem elas, esses defeitos voltam no próximo componente copiado — foi exatamente assim
que `membros-ui.js` e `form-cadastro.js` divergiram de `configuracoes.js` e
`plataforma.js`, que já estavam certos.

| checagem | regra |
|---|---|
| caixa de status vazia sem região viva | dura |
| `outline: none` em `:focus`/`:focus-visible` sem repor indicador | dura |
| `role="dialog"` sem ninguém chamar `focus()` | sinal |
| `role="button"` sem `tabindex` | dura |

As três nasceram dando **falso positivo** e precisaram de refino, o que vale registrar:
a de status acusava `cp-pedido-dot--${DOT[p.status]}` porque a palavra estava na
*expressão*, não na classe; a de foco acusava `.pl-url input`, cujo anel é do grupo via
`:focus-within`, e dois campos que compensam com `border-color`. Análise estática desta
base erra por padrão — todo checador novo aqui precisa ser testado contra os arquivos
que fazem *certo*, não só contra os que fazem errado.

### Rótulos: resolvido, e o número real era outro

O levantamento inicial estimou "~117 campos sem rótulo". **Era falso.** Medido campo
a campo, o sistema já estava quase todo certo, e o que faltava eram **3 campos**:

- `beneficiarios/index.html` — busca só com `placeholder` → ganhou `aria-label`
- `capes-pedidos.js` — 2 `<textarea>` de justificativa só com `placeholder` → ganharam
  `aria-label`

O que inflou a estimativa foram três erros de contagem que vale registrar, porque
qualquer auditoria futura vai tropeçar nos mesmos:

1. **`<label>` envolvente não tem `for=`.** `form-cadastro.js:240` embrulha todo
   controle num `<label>` com `<span class="fc-rot">`, e `membros-ui.js` faz igual.
   Contar só `for=` os dá por irregulares — estão certos.
2. **Helper conta uma vez no fonte e N vezes em execução.** `pedido-novo.js:448`
   emite `<label for>` para cada campo que cria, a partir de uma linha só.
3. **Comentário não é marcação.** Este projeto explica muito, e vários comentários
   citam `<select>` ao justificar a decisão. Três dos cinco "campos" do
   `capes-pedidos.js` eram menções em comentário.

O `conferir-acessibilidade.js` desconta os três casos. Por isso ele trata a parte
gerada em JS como **sinal, não veredito**, e só afirma irregularidade quando o
arquivo gera campo e não escreve `<label>` nem `aria-label` em lugar nenhum.

### Ícones decorativos

O sistema desenha com fonte de ícone (`<i class="fi ...">`), não com `<img>`. O glifo
mora na área de uso privado do Unicode, e o leitor de tela lê lixo. **140 ícones
ganharam `aria-hidden="true"`** (114 inseridos; 27 já tinham), e o conferidor trava
regressão com regra dura.

Antes da inserção em massa foi preciso confirmar que nenhum controle ficaria mudo:
ícone dentro de botão sem texto e sem `aria-label` é o único caso em que esconder
piora. Havia **dois**, e ganharam nome antes:

- `capes-pedidos.js` — o X de fechar o painel
- `relatorios.js` — o botão de expandir, cujo título fica fora do botão

## Como conferir

1. `npm run test:e2e` — suíte Playwright E2E (o antigo script estático
   `conferir-acessibilidade.js` / `npm run acessibilidade` foi removido na
   reestruturação para FastAPI/Docker).
2. **Teclado**: carregar, apertar Tab uma vez. O link de pular tem de ser o
   primeiro foco e tem de ser visível. Percorrer a página inteira e confirmar
   que nenhum foco cai em elemento invisível.
3. **Leitor de tela**: NVDA sobre `redes/index.html`,
   `institucional/privacidade.html`, `institucional/termos.html` e uma tela de
   formulário (`cadastro.html` ou `meus-dados`). É o único teste que prova
   rótulo; nenhuma ferramenta automática substitui.
4. **VLibras**: avatar aparece e não cobre o botão de suporte nem a faixa de
   cookies em 360px, 768px e 1440px.
5. **Alto contraste** ligado: percorrer as telas (incluindo `cadastro.html`,
   `meus-dados`, `estrutura` e `orcamento`) procurando texto que sumiu — é onde
   as regras `html.darkmode` com cor literal vão vazar.
6. **ASES** (`asesweb.governoeletronico.gov.br`) sobre o domínio publicado. É a
   ferramenta que uma auditoria federal usa.

O que o conferidor **não** vê, e só um navegador veria: ordem de foco, contraste
na tela pintada, ARIA que só nasce depois do JS, armadilha de teclado. Para isso
o caminho é `pa11y`/`axe` sobre DOM renderizado — que exige dependência e ainda
não foi adotado.
