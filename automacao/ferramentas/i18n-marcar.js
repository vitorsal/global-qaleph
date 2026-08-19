#!/usr/bin/env node
/**
 * i18n-marcar.js — poe `data-t` / `data-t-html` no HTML e lista as chaves.
 *
 *   node automacao/ferramentas/i18n-marcar.js public/acessibilidade.html
 *   node automacao/ferramentas/i18n-marcar.js --listar public/termos.html
 *
 * O QUE FAZ
 *
 * Percorre o conteudo de `<main>` e marca cada bloco de texto com o atributo
 * que o `i18n.js` le. `data-t` para texto puro, que entra por `textContent` e
 * portanto nunca vira marcacao; `data-t-html` para o bloco que carrega
 * `<strong>` ou `<a>` no meio da frase, que entra por `innerHTML`.
 *
 * MARCA O BLOCO MAIS INTERNO, e essa e' a regra que sustenta tudo. Um `<td>`
 * que contem `<li>` NAO e' marcado: os `<li>` sao. Marcar os dois faria a
 * traducao do pai reescrever o `innerHTML` por cima dos filhos ja' marcados, e
 * o resultado dependeria da ordem em que o navegador devolvesse os nos.
 *
 * O QUE NAO FAZ
 *
 * Nao traduz. Emite a lista de chaves para quem traduz preencher. E nao mexe
 * em `id`: ancora e' endereco, e o sumario das paginas juridicas aponta para
 * `#quem` e `#dados` — traduzir o `id` quebraria todos os links da propria
 * pagina.
 *
 * POR QUE UM SCANNER, E NAO REGEX
 *
 * `<li>` aninha. Casar `<li>...</li>` com expressao regular devolve o
 * fechamento errado no primeiro aninhamento, e o erro e' silencioso: a marca
 * sai no lugar certo e o texto sai truncado. O scanner conta profundidade.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

/* Blocos que carregam frase. Container (section, ul, table, tr, nav, div) fica
 * de fora: ele nao tem frase propria, so' abriga quem tem. */
const BLOCOS = ['h1', 'h2', 'h3', 'h4', 'p', 'li', 'th', 'td', 'figcaption', 'summary', 'caption'];

/* Tag que fecha sozinha e nunca tem conteudo. */
const VAZIAS = new Set(['br', 'hr', 'img', 'input', 'meta', 'link', 'source']);

/**
 * Onde termina o elemento aberto em `abre`, contando profundidade.
 * Devolve o indice do `<` do fechamento, ou -1.
 */
function fimDoElemento(html, tag, abre) {
  const re = new RegExp('<(/?)' + tag + '(?=[\\s/>])', 'gi');
  re.lastIndex = abre;
  let profundidade = 0;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (m[1] === '/') {
      profundidade -= 1;
      if (profundidade === 0) return m.index;
    } else {
      profundidade += 1;
    }
  }
  return -1;
}

/** O conteudo tem algum bloco marcavel dentro? Entao o pai nao se marca. */
function contemBloco(interno) {
  return BLOCOS.some((t) => new RegExp('<' + t + '(?=[\\s/>])', 'i').test(interno));
}

/** So' marcacao inline, sem frase? Entao nao ha' o que traduzir. */
function temTexto(interno) {
  return interno.replace(/<[^>]*>/g, '').replace(/&[a-z]+;|&#\d+;/gi, ' ').trim().length > 0;
}

/** Espaco de marcacao -> espaco de frase. Igual ao do i18n.js. */
function normalizar(s) {
  return String(s || '').replace(/\s+/g, ' ').trim();
}

/**
 * Texto que nao se traduz: nome proprio, numero, e-mail, sigla solta.
 * Conservador de proposito — na duvida marca, e quem revisa tira.
 */
function naoTraduzir(txt) {
  const t = txt.trim();
  if (!t) return true;
  if (/^[\d\s.,:/()-]+$/.test(t)) return true;              // so' numero
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return true;    // e-mail
  if (/^(Global\.Qaleph|Qaleph Tecnologia|CAPES-Global\.edu)$/i.test(t)) return true;
  if (/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/.test(t)) return true;  // CNPJ
  return false;
}

function processar(arquivo, apenasListar) {
  const original = fs.readFileSync(arquivo, 'utf8');

  // So' dentro do <main>: cabecalho e rodape tem trilha propria.
  const iMain = original.search(/<main\b/i);
  const fMain = original.search(/<\/main>/i);
  if (iMain === -1 || fMain === -1) {
    console.error(arquivo + ': sem <main>. Nada a fazer.');
    return { chaves: [], mudou: false, saida: original };
  }

  const antes = original.slice(0, iMain);
  const depois = original.slice(fMain);
  let corpo = original.slice(iMain, fMain);

  const chaves = [];
  const reAbre = new RegExp('<(' + BLOCOS.join('|') + ')(\\s[^>]*?)?>', 'gi');
  let saida = '';

  /* DOIS ponteiros, e confundi-los apaga texto.
   *
   * `cursor` e' o ponteiro de EMISSAO: tudo antes dele ja' foi copiado para a
   * saida. So' anda quando alguma coisa e' escrita. Avanca-lo ao PULAR um
   * bloco descarta em silencio o trecho entre um e outro — foi exatamente o
   * que a primeira versao fez: as linhas de tabela cujo conteudo caiu em
   * `naoTraduzir` sumiram do arquivo, e o `<th>` de uma linha emendou no
   * `</td>` da seguinte.
   *
   * `pularAte` e' o ponteiro de DECISAO: dentro deste ponto nao se marca nada,
   * porque o elemento que o abriu ja' resolveu. Nao toca na saida. */
  let cursor = 0;
  let pularAte = 0;
  let m;

  while ((m = reAbre.exec(corpo)) !== null) {
    const tag = m[1].toLowerCase();
    if (VAZIAS.has(tag)) continue;
    if (m.index < pularAte) continue;

    const atributos = m[2] || '';
    const fim = fimDoElemento(corpo, tag, m.index);
    if (fim === -1) continue;

    const inicioInterno = m.index + m[0].length;
    const interno = corpo.slice(inicioInterno, fim);

    // Pai de bloco nao se marca: os filhos e' que carregam a frase. E NAO se
    // pula o interior — e' la' dentro que estao os filhos a marcar.
    if (contemBloco(interno)) continue;

    // Daqui para baixo o elemento esta' decidido: nada dentro dele se marca.
    pularAte = fim;

    if (!temTexto(interno)) continue;
    if (/\bdata-t(-html|-attr)?\b/i.test(atributos)) continue;

    const chave = normalizar(interno);
    if (naoTraduzir(chave.replace(/<[^>]*>/g, ''))) continue;

    const comMarcacao = /<[a-z]/i.test(interno);
    const marca = comMarcacao ? ' data-t-html' : ' data-t';

    saida += corpo.slice(cursor, m.index) + '<' + tag + atributos + marca + '>';
    cursor = inicioInterno;
    chaves.push(chave);
  }
  saida += corpo.slice(cursor);

  const novo = antes + saida + depois;

  /* A INVARIANTE, e ela nao e' decorativa.
   *
   * Esta ferramenta so' pode ACRESCENTAR atributo: o texto que chega na tela
   * tem de sair identico ao que entrou. Conferir custa duas linhas e teria
   * impedido que a primeira versao apagasse conteudo de quatro paginas em
   * silencio — o arquivo continuava sendo HTML valido, e o estrago so'
   * apareceria a olho nu num diff de quinhentas linhas. Na duvida, nao
   * escreve. */
  const soTexto = (s) => s.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  if (soTexto(novo) !== soTexto(original)) {
    console.error('\nABORTADO em ' + arquivo + ': a marcacao mudaria o TEXTO da pagina,');
    console.error('e ela so pode acrescentar atributo. Nada foi escrito.');
    console.error('Isto e bug da ferramenta, nao do arquivo.');
    process.exitCode = 1;
    return { chaves: [], mudou: false, saida: original, abortou: true };
  }

  if (!apenasListar && novo !== original) fs.writeFileSync(arquivo, novo, 'utf8');
  return { chaves, mudou: novo !== original, saida: novo };
}

/* ---------- Linha de comando ---------- */

const args = process.argv.slice(2);
const apenasListar = args.includes('--listar');
const alvos = args.filter((a) => !a.startsWith('--'));

if (!alvos.length) {
  console.error('uso: node i18n-marcar.js [--listar] <arquivo.html> [...]');
  process.exit(1);
}

const todas = [];
for (const alvo of alvos) {
  const r = processar(alvo, apenasListar);
  const rel = path.relative(process.cwd(), alvo).replace(/\\/g, '/');
  console.error(rel.padEnd(34) + String(r.chaves.length).padStart(4) + ' chaves'
    + (r.mudou ? (apenasListar ? '  (marcaria)' : '  (marcado)') : '  (ja estava)'));
  todas.push(...r.chaves);
}

// As chaves saem em stdout, prontas para virar dicionario. stderr leva o
// relatorio, para o `>` capturar so' o que interessa.
const vistas = new Set();
for (const c of todas) {
  if (vistas.has(c)) continue;
  vistas.add(c);
  console.log('  ' + JSON.stringify(c) + ': ' + JSON.stringify(c) + ',');
}
console.error('\ntotal: ' + todas.length + ' chaves, ' + vistas.size + ' distintas.');
