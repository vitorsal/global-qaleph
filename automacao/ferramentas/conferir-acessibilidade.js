#!/usr/bin/env node
/**
 * conferir-acessibilidade.js — o que quebrou da acessibilidade que ja estava de pe?
 *
 * O sistema atende universidade federal, e a LBI (Lei 13.146/2015, art. 63) e o
 * e-MAG 3.1 nao sao opcionais. O problema de acessibilidade nao e conquista-la
 * uma vez: e mante-la depois, quando alguem cria a vigesima terceira tela e
 * esquece o <main id="conteudo">, ou tira um rotulo sem perceber. Este arquivo
 * existe para essa segunda parte.
 *
 * O QUE ELE CONSEGUE VER, E O QUE NAO.
 *
 * Ele le o HTML como texto, sem navegador. Isso e barato e roda em qualquer
 * lugar, mas tem um limite duro: em dezessete das vinte e duas telas o <h1>, o
 * <header> e o <nav> nao existem no arquivo — o nav.js os injeta em tempo de
 * execucao. Um conferidor ingenuo acusaria dezessete paginas sem cabecalho.
 * Por isso a regra do <h1> aceita "tem no fonte OU carrega o nav.js".
 *
 * O que ele NAO ve, e que so um navegador de verdade veria: ordem de foco,
 * contraste calculado sobre a tela pintada, ARIA que so aparece depois do JS,
 * e armadilha de teclado. Para isso o caminho e pa11y ou axe sobre DOM
 * renderizado, e a auditoria oficial e o ASES do gov.br. Este arquivo nao
 * substitui nenhum dos dois; ele pega o que erra antes de chegar la.
 *
 * A LINHA DE BASE DOS FORMULARIOS.
 *
 * Campo sem rotulo e a maior divida do projeto e nao se paga num commit. Se a
 * regra reprovasse de cara, o portao nasceria vermelho e seria ignorado — que
 * e o destino de todo portao que nunca fica verde. Entao a contagem tem uma
 * linha de base: passa enquanto nao aumentar, e a base deve ser BAIXADA a cada
 * lote corrigido. Aumentou, reprova.
 *
 * Uso:  node automacao/ferramentas/conferir-acessibilidade.js
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..', '..');
const PUBLICO = path.join(RAIZ, 'public');

/* A divida de campos sem rotulo, medida em 19/08/2026. Baixe este numero a
 * cada lote corrigido — e o unico jeito de a divida encolher de verdade em vez
 * de so nao crescer. */
const BASE_CAMPOS_SEM_ROTULO = 0;

/* Excecoes aceitas, com motivo e data. Ficam aqui e nao no silencio: divida
 * declarada e divida que alguem ainda enxerga. */
const EXCECOES = [
  {
    criterio: 'WCAG 1.4.3 (contraste minimo)',
    o_que: '--color-info 4,4:1 | --color-warning 3,1:1 | --color-text-muted 2,6:1 | --color-placeholder 2,2:1',
    porque: 'corrigir muda a identidade visual do sistema inteiro; adiado por decisao de projeto em 19/08/2026. '
          + 'O modo de alto contraste e a alternativa conforme enquanto isso.'
  },
  {
    criterio: 'WCAG 1.4.11 (contraste de conteudo nao textual)',
    o_que: 'a borda dos campos de formulario da 1,10:1 contra o fundo, e o preenchimento e a MESMA cor da pagina '
         + '(style-global.css:490-491, telas.css:22 e :306, style-coordenador.css:13 e :48). '
         + 'No escuro e pior: --color-border #3E3E42 sobre campo #3C3C3C, ~1,01:1. '
         + 'Soma-se `appearance: none` sem repor a seta, e o <select> fica indistinguivel de texto.',
    porque: 'o usuario decidiu em 19/08/2026 NAO mexer. E criterio diferente do 1.4.3 acima: aquele trata de '
          + 'token de TEXTO, este de BORDA de componente, e exige 3:1. Prejudica baixa visao, catarata e uso '
          + 'sob luz forte. O modo de alto contraste cobre, mas e opt-in — a conformidade se julga no estado padrao.'
  }
];


/* ---------- Checagens que a auditoria de 19/08/2026 mostrou faltar ---------- */

/* (A) Caixa de status vazia sem regiao viva.
 *
 * `<span class="mb-status"></span>` nasce vazia e e preenchida por JS com
 * "Salvo.", "Preencha X" ou a falha de gravacao. Sem `aria-live`, o texto
 * entra no DOM e o leitor de tela nao anuncia nada: o foco continua no botao,
 * o botao reabilita, e a pessoa nao distingue isso de "nao aconteceu nada".
 *
 * O criterio e' 4.1.3 (Mensagens de Status), AA na WCAG 2.1. Elemento VAZIO
 * com "status" na classe e sinal seguro — se nasce vazio, alguem o preenche
 * depois, e e' por isso que ele existe.
 */
function statusSemRegiaoViva(src) {
  const re = /<(span|div)\b([^>]*)><\/\1>/gi;
  const achados = [];
  let m;
  while ((m = re.exec(src)) !== null) {
    const attrs = m[2];
    const mc = attrs.match(/class\s*=\s*"([^"]*)"/);
    if (!mc) continue;
    /* Tira a expressao dinamica ANTES de procurar a palavra: em
     * `cp-pedido-dot--${DOT[p.status]}` o "status" e o nome do campo lido, nao
     * a classe. Sem isto o conferidor acusa uma pastilha colorida de ser
     * mensagem muda. */
    const classe = mc[1]
      .replace(/\$\{[^}]*\}/g, '')
      .replace(/'\s*\+[\s\S]*?\+\s*'/g, '');
    if (!/status/i.test(classe)) continue;
    if (/aria-live\s*=/.test(attrs)) continue;
    if (/role\s*=\s*["'](status|alert)["']/.test(attrs)) continue;
    achados.push(m[0].slice(0, 70));
  }
  return achados;
}

/* (B) `outline: none` no estado de foco.
 *
 * Apagar o contorno de foco e' 2.4.7. Estava em tres regras da barra lateral,
 * agrupadas com o `:hover`, e o unico retorno virava o mesmo cinza de 4% do
 * hover — indistinguivel do estado normal, em dezessete telas.
 *
 * Tirar o contorno so' e' aceitavel quando a MESMA regra repoe outro
 * indicador; por isso a checagem aceita `box-shadow` ou `border` no bloco.
 */
function focoSemContorno(css) {
  /* O anel pode ser do GRUPO, e nao do campo. `.pl-url:focus-within` desenha
   * um anel em volta do conjunto inteiro, e por isso o <input> de dentro apaga
   * o proprio -- senao ficariam dois retangulos, um dentro do outro. Sem esta
   * conta o conferidor acusa exatamente quem resolveu direito. */
  const grupoTemAnel = new Set();
  const reFW = /([^{}]+):focus-within[^{}]*\{([^}]*)\}/g;
  let f;
  while ((f = reFW.exec(css)) !== null) {
    if (!/outline\s*:|box-shadow\s*:|border(-color)?\s*:/.test(f[2])) continue;
    (f[1].match(/\.[A-Za-z0-9_-]+/g) || []).forEach((c) => grupoTemAnel.add(c));
  }

  const re = /([^{}]+)\{([^}]*)\}/g;
  const achados = [];
  let m;
  while ((m = re.exec(css)) !== null) {
    const seletor = m[1];
    const corpo = m[2];
    if (!/:focus(-visible)?\b/.test(seletor)) continue;
    if (!/outline\s*:\s*(none|0)\b/.test(corpo)) continue;
    /* Repor o indicador por outro caminho e legitimo: borda ou sombra.
     * `background` NAO conta -- foi exatamente o disfarce da barra lateral,
     * que trocava o contorno por um cinza de 4% igual ao do hover. */
    if (/box-shadow\s*:|border(-color)?\s*:/.test(corpo)) continue;
    const classes = seletor.match(/\.[A-Za-z0-9_-]+/g) || [];
    if (classes.some((c) => grupoTemAnel.has(c))) continue;
    achados.push(seletor.trim().replace(/\s+/g, ' ').slice(0, 70));
  }
  return achados;
}

/* (C) `role="dialog"` sem ninguem mover o foco.
 *
 * Dialogo que abre sem levar o foco obriga quem usa teclado a tabular a pagina
 * inteira ate alcanca-lo, e quem usa leitor de tela nao e avisado de que algo
 * abriu. A checagem e' grosseira de proposito — so pergunta se o arquivo que
 * declara o papel chama `.focus(` em algum lugar. Nao prova gestao correta;
 * prova que nem foi tentada.
 */
function dialogoSemFoco(src) {
  // `\\?` = uma contrabarra OPCIONAL: em .js o papel aparece escapado dentro
  // de string (role=\"dialog\"), e em .html aparece cru (role="dialog").
  if (!/role\s*=\s*\\?["']dialog\\?["']/.test(src)) return false;
  return !/\.focus\s*\(/.test(src);
}

/* (D) `role="button"` sem `tabindex`.
 *
 * Elemento que se declara botao e nao recebe foco e' pior que um <div> mudo:
 * ele PROMETE a um leitor de tela um controle que o teclado nao alcanca. Foi a
 * forma do defeito do acordeao do Plano de Acao, onde nem o papel havia -- so
 * um <div> com `click`.
 *
 * A checagem nao pega o caso geral de "div clicavel", que exige DOM renderizado
 * para saber quem tem listener. Pega a metade que da para ver daqui.
 */
function papelBotaoSemFoco(src) {
  // `\\?` = contrabarra OPCIONAL: em .js o atributo aparece escapado dentro de
  // string (role=\"button\"), e em .html aparece cru (role="button").
  const re = /<[a-z][^>]*role\s*=\s*\\?["']button\\?["'][^>]*>/gi;
  return (src.match(re) || []).filter((t) => !/tabindex/.test(t));
}

/* ---------- Coleta ---------- */

function listarHtml(dir) {
  const achados = [];
  for (const nome of fs.readdirSync(dir)) {
    if (nome === 'node_modules' || nome.startsWith('.')) continue;
    const p = path.join(dir, nome);
    const st = fs.statSync(p);
    if (st.isDirectory()) achados.push(...listarHtml(p));
    else if (nome.endsWith('.html')) achados.push(p);
  }
  return achados;
}

const paginas = listarHtml(PUBLICO).sort();
const rel = (p) => path.relative(RAIZ, p).replace(/\\/g, '/');

/* ---------- Regras ---------- */

const problemas = [];
const semRotulo = [];
let camposSemRotulo = 0;

/* Um campo conta como rotulado se um leitor de tela tem de onde tirar um nome.
 * `placeholder` NAO entra: ele some quando a pessoa comeca a digitar, e varios
 * leitores nem o anunciam. Era exatamente o atalho usado no membros-ui.js. */
function rotulado(tag, pos, idsComLabel, faixasLabel) {
  if (/\saria-label\s*=/.test(tag)) return true;
  if (/\saria-labelledby\s*=/.test(tag)) return true;
  if (/\stitle\s*=/.test(tag)) return true;
  const mid = tag.match(/\sid\s*=\s*["']([^"']+)["']/);
  if (mid && idsComLabel.has(mid[1])) return true;
  // `<label><input ...><span>Texto</span></label>` rotula sem precisar de `for`,
  // e e a forma que os checkboxes deste projeto usam. Sem esta checagem o
  // conferidor acusa campo certo — e conferidor que da falso positivo e
  // conferidor que as pessoas aprendem a ignorar.
  return faixasLabel.some((f) => pos > f[0] && pos < f[1]);
}

/* Onde cada <label> comeca e termina, para saber quem esta dentro de quem. */
function faixasDeLabel(html) {
  const faixas = [];
  const re = /<label\b[^>]*>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const fim = html.indexOf('</label>', m.index);
    if (fim !== -1) faixas.push([m.index, fim]);
  }
  return faixas;
}

function exento(tag) {
  const m = tag.match(/\stype\s*=\s*["']([^"']+)["']/);
  if (!m) return false;
  return ['hidden', 'submit', 'button', 'reset', 'image'].includes(m[1].toLowerCase());
}

for (const p of paginas) {
  const bruto = fs.readFileSync(p, 'utf8');
  // Comentario nao e marcacao. Este projeto comenta MUITO, e varios
  // comentarios citam <select> e <input> ao explicar a decisao — cita-los
  // como campo sem rotulo seria acusar quem documentou.
  // A troca por espaco de mesmo tamanho preserva os indices, de que a
  // deteccao de <label> envolvente depende.
  const html = bruto.replace(/<!--[\s\S]*?-->/g, (m) => ' '.repeat(m.length));
  const nome = rel(p);
  const erro = (msg) => problemas.push(nome.padEnd(42) + msg);

  // 1. O idioma da pagina. Leitor de tela escolhe a voz por aqui.
  if (!/<html[^>]*\slang\s*=\s*["']pt-BR["']/i.test(html)) {
    erro('sem lang="pt-BR" no <html>');
  }

  // 2. A regiao principal, que e o destino do link de pular.
  if (!/<main[^>]*\sid\s*=\s*["']conteudo["']/i.test(html)) {
    erro('sem <main id="conteudo">');
  }

  // 3. O veiculo de VLibras, alto contraste, voz e link de pular.
  if (!/<script[^>]*src\s*=\s*["'][^"']*acessibilidade\.js["']/i.test(html)) {
    erro('nao carrega o acessibilidade.js');
  }

  // 4. Cabecalho: no fonte, ou injetado pelo nav.js em tempo de execucao.
  const temNav = /<script[^>]*src\s*=\s*["'][^"']*\/nav\.js["']/i.test(html);
  if (!/<h1[\s>]/i.test(html) && !temNav) {
    erro('sem <h1> no fonte e sem nav.js para injetar um');
  }

  // 5. Imagem sem alternativa textual.
  for (const tag of html.match(/<img\b[^>]*>/gi) || []) {
    if (!/\salt\s*=/.test(tag)) erro('<img> sem alt: ' + tag.slice(0, 70));
  }

  // 9. Papel de botao sem foco de teclado (2.1.1).
  papelBotaoSemFoco(html).forEach((t) => erro('role=button sem tabindex: ' + t.slice(0, 58)));

  // 8. Caixa de status vazia que ninguem vai ouvir (4.1.3).
  statusSemRegiaoViva(html).forEach((t) => erro('status sem aria-live: ' + t));

  // 7. Icone decorativo que o leitor de tela leria como lixo.
  iconesSemAriaHidden(html).forEach((t) => erro('<i> sem aria-hidden: ' + t.slice(0, 58)));

  // 6. Campo de formulario sem rotulo. Divida com linha de base.
  const idsComLabel = new Set();
  for (const lab of html.match(/<label\b[^>]*\sfor\s*=\s*["']([^"']+)["'][^>]*>/gi) || []) {
    const m = lab.match(/\sfor\s*=\s*["']([^"']+)["']/);
    if (m) idsComLabel.add(m[1]);
  }
  const faixasLabel = faixasDeLabel(html);
  const reCampo = /<(?:input|select|textarea)\b[^>]*>/gi;
  let mc;
  while ((mc = reCampo.exec(html)) !== null) {
    if (exento(mc[0])) continue;
    if (rotulado(mc[0], mc.index, idsComLabel, faixasLabel)) continue;
    camposSemRotulo++;
    semRotulo.push(nome.padEnd(42) + mc[0].slice(0, 62).replace(/\s+/g, ' '));
  }
}

/* ---------- Geradores de formulario em JS ----------
 * Boa parte dos campos deste sistema nao esta no HTML: nasce de string dentro
 * de um .js. O conferidor nao consegue casar rotulo e campo ali, porque o id
 * costuma ser concatenado em tempo de execucao — dizer "sem rotulo" seria
 * chutar. O que da para medir com honestidade e a PROPORCAO: arquivo que gera
 * dez campos e escreve dois <label> quase certamente deixou oito mudos.
 *
 * Por isso esta secao e sinal, e nao veredito. Ela nao reprova; ela diz onde
 * olhar primeiro. O pedido-novo.js e a prova de que o padrao certo ja existe
 * no projeto: o helper `rot()` emite <label for> para cada campo que cria.
 */
function listarJs(dir) {
  const achados = [];
  for (const nome of fs.readdirSync(dir)) {
    if (nome === 'node_modules' || nome.startsWith('.')) continue;
    const p = path.join(dir, nome);
    const st = fs.statSync(p);
    if (st.isDirectory()) achados.push(...listarJs(p));
    else if (nome.endsWith('.js')) achados.push(p);
  }
  return achados;
}

/* Icone decorativo sem aria-hidden.
 *
 * Este projeto desenha com fonte de icone (<i class="fi ...">), nao com <img>.
 * O glifo mora na area de uso privado do Unicode, e o leitor de tela ou le
 * lixo ou anuncia um caractere sem sentido no meio da frase. `aria-hidden`
 * tira o enfeite da leitura sem tirar da tela.
 *
 * Regra dura, e nao divida: a insercao foi feita e ficou em zero. Ela so entra
 * aqui para nao voltar. Antes de marcar em massa foi preciso conferir que
 * nenhum botao ficaria mudo — icone dentro de botao SEM texto e SEM aria-label
 * e o unico caso em que esconder piora, e os dois que existiam ganharam nome.
 */
function iconesSemAriaHidden(src) {
  return (src.match(/<i\s+class="fi[^>]*>/gi) || [])
    .filter((t) => !/aria-hidden/.test(t));
}

function semComentarios(js) {
  // Mesma licao do HTML: comentario nao e marcacao. Este projeto explica
  // muito, e varios comentarios citam <select> ao justificar a decisao.
  return js
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/^\s*\/\/.*$/gm, ' ');
}

const geradores = [];
for (const p of listarJs(PUBLICO)) {
  const js = semComentarios(fs.readFileSync(p, 'utf8'));
  // Icone e assunto de qualquer .js, tenha formulario ou nao — por isso
  // vem ANTES do `continue` abaixo, que pula arquivo sem campo.
  iconesSemAriaHidden(js).forEach((t) => problemas.push(rel(p).padEnd(42)
    + '<i> sem aria-hidden: ' + t.slice(0, 58)));
  statusSemRegiaoViva(js).forEach((t) => problemas.push(rel(p).padEnd(42)
    + 'status sem aria-live: ' + t));
  papelBotaoSemFoco(js).forEach((t) => problemas.push(rel(p).padEnd(42)
    + 'role=button sem tabindex: ' + t.slice(0, 58)));
  const campos = (js.match(/<(?:input|select|textarea)\b/gi) || []).length;
  if (!campos) continue;
  const rotulos = (js.match(/<label\b/gi) || []).length;
  const comAria = (js.match(/aria-label(?:ledby)?\s*=/gi) || []).length;
  // Nenhum rotulo E nenhum aria, havendo campo, e o unico caso que da para
  // afirmar sem rodar o codigo. O resto exige olho humano: um <label> no
  // fonte pode cobrir catorze campos quando e helper — o form-cadastro.js
  // envolve todo controle num <label>, e o pedido-novo.js monta <label for>
  // com id concatenado. Chamar esses dois de irregulares seria acusar
  // justamente quem fez certo.
  const cego = rotulos === 0 && comAria === 0;
  geradores.push({ nome: rel(p), campos, rotulos, comAria, cego });
}
geradores.sort((a, b) => (b.cego - a.cego) || (b.campos - a.campos));

/* ---------- Foco apagado no CSS (2.4.7) ---------- */
function listarCss(dir) {
  const achados = [];
  for (const nome of fs.readdirSync(dir)) {
    if (nome === 'node_modules' || nome.startsWith('.')) continue;
    const q = path.join(dir, nome);
    const st = fs.statSync(q);
    if (st.isDirectory()) achados.push(...listarCss(q));
    else if (nome.endsWith('.css')) achados.push(q);
  }
  return achados;
}

for (const q of listarCss(PUBLICO)) {
  const css = fs.readFileSync(q, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ');
  focoSemContorno(css).forEach((sel) => problemas.push(rel(q).padEnd(42)
    + 'foco sem contorno: ' + sel));
}

/* ---------- Dialogo sem gestao de foco (sinal) ---------- */
const dialogos = [];
for (const q of listarJs(PUBLICO)) {
  if (dialogoSemFoco(fs.readFileSync(q, 'utf8'))) dialogos.push(rel(q));
}

/* ---------- Saida ---------- */

console.log('Paginas conferidas: ' + paginas.length);
console.log('');

if (problemas.length) {
  console.log('FALHAS');
  problemas.forEach((x) => console.log('  ' + x));
  console.log('');
}

console.log('DIVIDA — campos de formulario sem rotulo');
console.log('  agora: ' + camposSemRotulo + '   linha de base: ' + BASE_CAMPOS_SEM_ROTULO);
semRotulo.forEach((x) => console.log('    ' + x));
if (camposSemRotulo < BASE_CAMPOS_SEM_ROTULO) {
  console.log('  Caiu ' + (BASE_CAMPOS_SEM_ROTULO - camposSemRotulo) + '. Baixe BASE_CAMPOS_SEM_ROTULO para '
            + camposSemRotulo + ' neste arquivo para segurar o ganho.');
}
console.log('');

console.log('SINAL — geradores de formulario em JS (nao reprova, aponta onde olhar)');
console.log('  Campo gerado em JS nao da para casar com rotulo por leitura estatica: o id');
console.log('  e concatenado em tempo de execucao, e um <label> pode ser helper de varios.');
console.log('');
console.log('  ' + 'arquivo'.padEnd(50) + 'campos  <label>  aria  situacao');
geradores.forEach((x) => console.log('  ' + x.nome.padEnd(50)
  + String(x.campos).padStart(6)
  + String(x.rotulos).padStart(9)
  + String(x.comAria).padStart(6)
  + (x.cego ? '  REVISAR' : '  -')));
const cegos = geradores.filter((x) => x.cego).length;
console.log('');
console.log('  REVISAR = gera campo e nao escreve <label> nem aria-label em lugar nenhum.');
console.log('  Total a revisar: ' + cegos + '. Padrao a seguir: rot() em pedido-novo.js:448,');
console.log('  ou o <label> envolvente de form-cadastro.js:240.');
console.log('');

console.log('SINAL — role="dialog" sem ninguem chamar focus() (nao reprova)');
if (!dialogos.length) {
  console.log('  nenhum.');
} else {
  dialogos.forEach((d) => console.log('  ' + d));
  console.log('  Checagem grosseira: nao prova gestao correta, prova que nao foi tentada.');
}
console.log('');

console.log('EXCECOES ACEITAS (nao conformidade declarada, nao esquecida)');
EXCECOES.forEach((e) => {
  console.log('  ' + e.criterio);
  console.log('    o que: ' + e.o_que);
  console.log('    por que: ' + e.porque);
});
console.log('');

console.log('NAO CONFERIDO AQUI: ordem de foco, contraste na tela pintada, ARIA pos-JS.');
console.log('Para isso: pa11y/axe sobre DOM renderizado, e o ASES do gov.br na auditoria.');
console.log('');

const cresceu = camposSemRotulo > BASE_CAMPOS_SEM_ROTULO;
if (cresceu) {
  console.log('A divida de rotulos CRESCEU: ' + BASE_CAMPOS_SEM_ROTULO + ' -> ' + camposSemRotulo + '.');
}
if (problemas.length || cresceu) {
  console.log('Acessibilidade: REPROVADO.');
  process.exit(1);
}
console.log('Acessibilidade: OK.');
process.exit(0);
