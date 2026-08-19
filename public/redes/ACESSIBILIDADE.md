# Acessibilidade

Como o Qaleph Global (CAPES-Global.edu, `https://global.qaleph.com`) atende
e-MAG 3.1 / WCAG 2.1 AA, o que ainda não atende, e como conferir.

Este documento é **escrito à mão** e conferido por
`automacao/ferramentas/conferir-acessibilidade.js` (`npm run acessibilidade`),
que roda dentro do `npm run publicar` — mesma dupla que `SCHEMA.md` e
`conferir-schema.js` formam para o banco.

**Não confundir com `/acessibilidade`.** A página `public/acessibilidade.html` é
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

Um arquivo, carregado nas **22 páginas**, sem `defer` — o alto contraste e o
zoom são aplicados durante o parse, antes do primeiro paint, pelo mesmo motivo
que o `theme.js` não usa `defer`.

Entrega: VLibras, alto contraste, tamanho de texto, destaque de links, leitura
em voz alta, link de pular e os atalhos do e-MAG.

**Por que não dentro do `nav.js`.** O `nav.js` monta a moldura em 17 telas. São
22, e as 5 que faltam (`redes/index.html`, `meus-dados`, `plataforma`,
`privacidade.html`, `termos.html`) incluem justamente as que uma auditoria
alcança sem login.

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

- `<main id="conteudo">` nas 22 páginas. O `id` é o destino do link de pular; a
  landing **não tinha `<main>` nenhum** e passou a ter.
- `.sr-only` está em `style-global.css` **e** em `documento.css`, não no JS: as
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

| critério | situação | onde |
|---|---|---|
| **1.4.3** contraste | 4 tokens reprovam. Exceção aceita — ver abaixo | `style-global.css:31-61` |
| **1.1.1** gráficos | 12 `<svg>` + 2 `<canvas>` sem dados em texto | vários |
| **1.2.2** legenda | vídeo do hero — depende do dono do conteúdo | `hero-widget.js:1448` |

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
razões calculadas em `teste.css:27-66` — escurecê-lo mexe numa decisão que já
teve critério.

**Consequência declarada:** o site não fecha 1.4.3, e o ASES vai apontar. O modo
de alto contraste é a alternativa conforme enquanto isso. A exceção está
repetida em `conferir-acessibilidade.js` para não sumir do radar.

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

1. `npm run acessibilidade` — estrutura das 22 páginas e a dívida de rótulos.
2. **Teclado**: carregar, apertar Tab uma vez. O link de pular tem de ser o
   primeiro foco e tem de ser visível. Percorrer a página inteira e confirmar
   que nenhum foco cai em elemento invisível.
3. **Leitor de tela**: NVDA sobre `redes/index.html`, `privacidade.html`,
   `termos.html` e uma tela de formulário. É o único teste que prova rótulo;
   nenhuma ferramenta automática substitui.
4. **VLibras**: avatar aparece e não cobre o botão de suporte nem a faixa de
   cookies em 360px, 768px e 1440px.
5. **Alto contraste** ligado: percorrer as 22 telas procurando texto que sumiu —
   é onde as regras `html.darkmode` com cor literal vão vazar.
6. **ASES** (`asesweb.governoeletronico.gov.br`) sobre o domínio publicado. É a
   ferramenta que uma auditoria federal usa.

O que o conferidor **não** vê, e só um navegador veria: ordem de foco, contraste
na tela pintada, ARIA que só nasce depois do JS, armadilha de teclado. Para isso
o caminho é `pa11y`/`axe` sobre DOM renderizado — que exige dependência e ainda
não foi adotado.
