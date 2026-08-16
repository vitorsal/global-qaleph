/**
 * estilo.ts — os tokens visuais dos e-mails, num lugar so'.
 *
 * Mora fora de `mailer.ts` e de `notificar.ts` porque os DOIS precisam deles:
 * o mailer monta a moldura, o notificar monta os blocos de dentro, e um
 * importar do outro fecharia um ciclo. Um terceiro modulo, sem dependencia
 * nenhuma, resolve.
 *
 * ── A direcao ────────────────────────────────────────────────────────────
 *
 * O e-mail e' um DOCUMENTO, nao um cartao de aplicativo. O que ele comunica e'
 * uma designacao — alguem foi posto num papel dentro de uma rede de pesquisa
 * federal, com ata ou portaria por tras. O registro certo e' o do oficio
 * institucional, e nao o do aviso de SaaS.
 *
 * Dai as tres decisoes que sustentam o resto:
 *
 * 1. SERIFA NA COLUNA DE LEITURA. Titulo, prosa e passos saem em Georgia.
 *    E-mail transacional e' quase sempre todo em sans — e e' justamente por
 *    isso que todos se parecem. A serifa e' o que uma universidade usa quando
 *    imprime alguma coisa que importa, e este texto sera' lido de cabo a rabo
 *    (sao treze passos), nao varrido em tres segundos.
 *
 *    Georgia, e nao uma fonte bonita do Google: cliente de e-mail nao carrega
 *    webfont. Outlook ignora `@font-face`, e o Gmail remove o `<link>`. Uma
 *    familia que nao chega vira Times New Roman no destinatario — escolher uma
 *    web-safe e' escolher o que a pessoa vai de fato ver. Georgia foi desenhada
 *    para tela, tem numerais de texto e esta' em Windows, macOS e iOS.
 *
 * 2. SANS NA CAMADA DE SISTEMA. Rotulos, cabecalhos de bloco, rodape e botao.
 *    A divisao carrega sentido: o que e' documento tem serifa, o que e'
 *    interface tem sans. Quem le nao precisa saber a regra para senti-la.
 *
 * 3. O SELO. Um unico acento quente (#A16207) contra o azul, usado duas vezes:
 *    o filete sob a marca e os numerais da sequencia. E' a cor de carimbo e de
 *    lacre em papel oficial, e e' o que impede a peca de virar mais um e-mail
 *    azul. Fora desses dois lugares ele nao aparece — acento que aparece em
 *    tudo deixa de ser acento.
 *
 * O azul e' o da hero (`hero-widget.js`), para o e-mail e a tela de entrada se
 * reconhecerem: quem recebe o convite ve esta peca primeiro e o sistema
 * depois.
 */

/**
 * Familias.
 *
 * Sem `font` abreviado nas declaracoes que usam estes valores: o Outlook
 * desktop trata mal o atalho e perde a altura de linha. Longhand em tudo.
 */
export const FONTE = {
  /** Coluna de leitura: titulo, prosa, passos, valores da ficha. */
  serifa: "Georgia,'Times New Roman',Times,serif",
  /** Camada de sistema: rotulos, cabecalhos de bloco, botao, rodape. */
  sans: "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif",
};

/**
 * Cores.
 *
 * Todas as combinacoes de texto sobre fundo aqui passam de 4,5:1. O
 * `--primary-blue` da hero (#42A5F5) NAO esta nesta lista de proposito: sobre
 * branco ele da' 2,6:1, e num e-mail lido no celular ao sol simplesmente some.
 * Ele e' cor de tela escura, e a tela escura ficou na hero.
 */
export const COR = {
  /** Faixa da marca e titulos. Da hero: `--bg-mid`. */
  marca: "#0a1f45",
  /** Links e cabecalhos de bloco. Da hero: `--bg-accent`. ~8:1 sobre branco. */
  destaque: "#1a3a6e",
  /** O selo. ~5,3:1 sobre branco. */
  selo: "#A16207",

  /** Prosa. Preto puro cansa em texto longo; este e' azulado e assenta. */
  tinta: "#25303f",
  /** Rotulos e rodape — informacao de segunda ordem. ~5,2:1 sobre branco. */
  tintaSuave: "#5d6b82",

  /** Fundo da pagina, atras da folha. */
  fundo: "#eef1f6",
  /** A folha. */
  papel: "#ffffff",
  /** Painel de bloco destacado e rodape. */
  painel: "#f5f8fc",
  /** Filetes. */
  linha: "#dde5f0",
};

/**
 * Ritmo vertical.
 *
 * Multiplos de 4, e usados de fato — o pedido que originou esta revisao foi
 * "mais espaco entre as secoes", e espaco so' funciona se for consistente:
 * folga aleatoria le-se como descuido, nao como respiro.
 */
export const ESPACO = {
  /** Entre paragrafos. */
  paragrafo: "18px",
  /** Entre blocos dentro de uma secao. */
  bloco: "28px",
  /** Entre secoes. E' este que o pedido pedia. */
  secao: "40px",
  /** Respiro interno da folha. */
  margem: "40px",
};
