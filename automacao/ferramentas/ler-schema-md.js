#!/usr/bin/env node
/**
 * ler-schema-md.js — o SCHEMA.md como dado.
 *
 * `public/redes/SCHEMA.md` é a referência de conteúdo das coleções, escrita e
 * mantida à mão. Ele é mais completo que qualquer planilha de `docs/`: traz o
 * campo que vem de importador, o que vem de API e o que ainda é recomendação,
 * cada um com a norma que o exige.
 *
 * Por isso a direção é esta e não a contrária: a planilha SAI daqui. Gerar o
 * SCHEMA.md a partir do código produziria uma lista do que o formulário
 * pergunta hoje — e apagaria as três quartas partes que o edital exige e o
 * sistema ainda não coleta, que é justamente o que a planilha existe para
 * cobrar.
 *
 * Devolve JSON no stdout: uma entrada por coleção, com os campos, o tipo e o
 * texto inteiro da coluna "conteúdo".
 */
'use strict';

const fs = require('fs');
const path = require('path');
const RAIZ = path.resolve(__dirname, '..', '..');
const ARQ = path.join(RAIZ, 'public', 'redes', 'SCHEMA.md');

const NL = String.fromCharCode(10);
const CR = String.fromCharCode(13);

// O retorno de carro sai antes de qualquer expressao regular.
//
// O repositorio grava CRLF no Windows, e uma ancora de fim de linha nao casa
// com a linha que termina em CR: o cabecalho de colecao deixa de ser
// reconhecido e o leitor devolve ZERO colecoes. Em silencio, que e o pior
// jeito de falhar num gerador de documentacao — a planilha sairia vazia e
// com cara de pronta.
const linhas = fs.readFileSync(ARQ, 'utf8')
  .split(NL)
  .map((l) => (l.endsWith(CR) ? l.slice(0, -1) : l));

/** `| a | b | c |` -> ['a','b','c'], respeitando `\|` escapado no texto. */
function celulas(linha) {
  const bruto = linha.trim().replace(/^\|/, '').replace(/\|$/, '');
  const out = [];
  let atual = '';
  for (let i = 0; i < bruto.length; i++) {
    const c = bruto[i];
    if (c === '\\' && bruto[i + 1] === '|') { atual += '|'; i++; continue; }
    if (c === '|') { out.push(atual.trim()); atual = ''; continue; }
    atual += c;
  }
  out.push(atual.trim());
  return out;
}

const colecoes = [];
let atual = null;
let secao = '';

for (const l of linhas) {
  const h2 = /^##\s+(.+?)\s*$/.exec(l);
  if (h2 && !l.startsWith('###')) { secao = h2[1]; continue; }

  // `### \`colecao\` — descricao`
  const h3 = /^###\s+`([\w.]+)`\s*(?:—|-)?\s*(.*)$/.exec(l);
  if (h3) {
    atual = { colecao: h3[1], secao, descricao: h3[2] || '', campos: [] };
    colecoes.push(atual);
    continue;
  }
  if (!atual) continue;

  if (!l.trim().startsWith('|')) continue;
  const c = celulas(l);
  if (c.length < 3) continue;
  // cabecalho e separador
  if (/^campo$/i.test(c[0]) || /^-{2,}$/.test(c[0].replace(/[:\s]/g, ''))) continue;

  // Uma celula pode nomear VARIOS campos: o SCHEMA.md agrupa o que tem a
  // mesma explicacao — `tema` `rubrica` `descricao` `observacoes`, ou
  // `clientName` / `clientContact`. Cada um vira uma entrada, com a mesma
  // descricao. Tratar a celula como um nome so' produzia campos fantasmas
  // ("clientName / clientContact") e fazia os de verdade parecerem ausentes.
  const nomes = (c[0].match(/`([^`]+)`/g) || []).map((x) => x.replace(/`/g, '').trim());
  const soltos = nomes.length ? nomes : [c[0].replace(/`/g, '').trim()];
  for (const nome of soltos) {
    if (!nome) continue;
    atual.campos.push({
      nome,
      tipo: c[1].replace(/`/g, '').trim(),
      conteudo: c.slice(2).join(' · ').trim(),
      // `*(recomendado)*` marca o que o edital pede e o sistema ainda nao guarda.
      recomendado: /\*\(recomendad[oa]\)\*/i.test(l),
      // Campo riscado no markdown foi superado por outro; fica na referencia
      // para ninguem recriar, mas nao e' campo vivo.
      superado: /~~/.test(c[0]) || /\*\*Superado/i.test(l),
      // Vieram juntos na mesma celula, entao dividem a explicacao.
      agrupado: soltos.length > 1,
    });
  }
}

process.stdout.write(JSON.stringify({
  arquivo: 'public/redes/SCHEMA.md',
  colecoes,
}, null, 1));
