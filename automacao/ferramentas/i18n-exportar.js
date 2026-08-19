#!/usr/bin/env node
/**
 * i18n-exportar.js — tira do HTML ja' marcado as chaves que precisam de traducao.
 *
 *   node automacao/ferramentas/i18n-exportar.js public/*.html
 *   node automacao/ferramentas/i18n-exportar.js --csv public/termos.html > t.csv
 *   node automacao/ferramentas/i18n-exportar.js --faltando en public/*.html
 *
 * Le `data-t`, `data-t-html` e `data-t-attr` e devolve a chave — que neste
 * projeto E' a frase em portugues. Tres saidas:
 *
 *   (padrao)     linhas prontas para colar num dicionario .js
 *   --csv        planilha para quem revisa e nao programa
 *   --faltando   so' o que ainda nao tem traducao no idioma pedido
 *
 * O CSV leva a coluna de CONTEXTO, e ela nao e' enfeite: sem saber de que tela
 * e de que rotulo se trata, "Status" e "Ativo" sao traduzidos errado com
 * certeza. Planilha porque e' o que um revisor de pro-reitoria de fato usa — o
 * projeto ja' tem esse habito, com os .xlsx em docs/.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const args = process.argv.slice(2);
const modoCsv = args.includes('--csv');
const iFaltando = args.indexOf('--faltando');
const idioma = iFaltando !== -1 ? args[iFaltando + 1] : null;
const alvos = args.filter((a, i) =>
  !a.startsWith('--') && !(iFaltando !== -1 && i === iFaltando + 1));

if (!alvos.length) {
  console.error('uso: node i18n-exportar.js [--csv] [--faltando <en|es>] <arquivo.html> [...]');
  process.exit(1);
}

/** Dicionario ja' existente, para saber o que falta. */
function carregarDicionario(lang) {
  const p = path.join('public', 'redes', 'assets', 'i18n', lang + '.js');
  if (!fs.existsSync(p)) return {};
  global.window = global.window || {};
  delete require.cache[require.resolve(path.resolve(p))];
  require(path.resolve(p));
  return ((global.window.CGT_DIC || {})[lang] || {}).texto || {};
}

const jaTem = idioma ? carregarDicionario(idioma) : {};

/** Onde termina o elemento aberto em `abre`, contando profundidade. */
function fimDoElemento(html, tag, abre) {
  const re = new RegExp('<(/?)' + tag + '(?=[\\s/>])', 'gi');
  re.lastIndex = abre;
  let profundidade = 0;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (m[1] === '/') { profundidade -= 1; if (!profundidade) return m.index; }
    else profundidade += 1;
  }
  return -1;
}

const normalizar = (s) => String(s || '').replace(/\s+/g, ' ').trim();

const achados = [];   // { chave, arquivo, linha, tipo }

for (const alvo of alvos) {
  const html = fs.readFileSync(alvo, 'utf8');
  const rel = path.relative(process.cwd(), alvo).replace(/\\/g, '/');
  const linhaDe = (i) => html.slice(0, i).split('\n').length;

  // Conteudo: data-t e data-t-html.
  const reBloco = /<([a-z0-9]+)((?:\s[^>]*?)?\sdata-t(-html)?(?:\s[^>]*?)?)?>/gi;
  let m;
  while ((m = reBloco.exec(html)) !== null) {
    if (!m[2]) continue;
    const tag = m[1].toLowerCase();
    const fim = fimDoElemento(html, tag, m.index);
    if (fim === -1) continue;
    const chave = normalizar(html.slice(m.index + m[0].length, fim));
    if (chave) achados.push({ chave, arquivo: rel, linha: linhaDe(m.index), tipo: m[3] ? 'html' : 'texto' });
  }

  // Atributos: data-t-attr="aria-label|title".
  const reAttr = /<[a-z0-9]+[^>]*\sdata-t-attr\s*=\s*"([^"]*)"[^>]*>/gi;
  while ((m = reAttr.exec(html)) !== null) {
    for (const nome of m[1].split('|').map((s) => s.trim()).filter(Boolean)) {
      const v = new RegExp('\\s' + nome + '\\s*=\\s*"([^"]*)"', 'i').exec(m[0]);
      if (v && v[1]) achados.push({ chave: normalizar(v[1]), arquivo: rel, linha: linhaDe(m.index), tipo: 'attr:' + nome });
    }
  }
}

/* Deduplica preservando a PRIMEIRA ocorrencia — e' ela que da o contexto. */
const vistas = new Map();
for (const a of achados) if (!vistas.has(a.chave)) vistas.set(a.chave, a);

let saida = [...vistas.values()];
if (idioma) saida = saida.filter((a) => !Object.prototype.hasOwnProperty.call(jaTem, a.chave));

if (modoCsv) {
  const c = (s) => '"' + String(s).replace(/"/g, '""') + '"';
  console.log('chave,traducao,contexto,tipo');
  for (const a of saida) console.log([c(a.chave), c(''), c(a.arquivo + ':' + a.linha), c(a.tipo)].join(','));
} else {
  for (const a of saida) console.log('    ' + JSON.stringify(a.chave) + ': ' + JSON.stringify(a.chave) + ',');
}

console.error('\n' + achados.length + ' marcas, ' + vistas.size + ' chaves distintas'
  + (idioma ? ', ' + saida.length + ' sem traducao em ' + idioma : '') + '.');
