#!/usr/bin/env node
/**
 * conferir-schema.js — o código escreve algo que a referência não documenta?
 *
 * Roda os dois leitores e cruza. Sai com código 1 quando acha campo novo, para
 * poder virar passo de verificação: documentação que só se atualiza quando
 * alguém lembra é documentação que envelhece, e esta já tinha envelhecido nove
 * campos — todos de `pedidos`, todos da mesma semana de trabalho.
 *
 * Uso:  node automacao/ferramentas/conferir-schema.js
 */
'use strict';

const { execFileSync } = require('node:child_process');
const path = require('node:path');

const AQUI = __dirname;
const roda = (arq) => JSON.parse(
  execFileSync(process.execPath, [path.join(AQUI, arq)], { encoding: 'utf8' }));

const inv = roda('inventario-schema.js');
const sch = roda('ler-schema-md.js');

const noMd = {};
sch.colecoes.forEach((c) => {
  noMd[c.colecao] = noMd[c.colecao] || new Set();
  c.campos.forEach((f) => {
    noMd[c.colecao].add(f.nome);
    // `ppgs[].nota` documenta `ppgs`; o catálogo às vezes nomeia o pai.
    noMd[c.colecao].add(f.nome.replace(/\[\]\..*$/, ''));
  });
});

const doCodigo = {};
Object.entries(inv.catalogo).forEach(([c, d]) => {
  doCodigo[c] = new Set(d.campos.map((f) => f.nome));
});
Object.entries(inv.escrita_direta).forEach(([c, lista]) => {
  doCodigo[c] = doCodigo[c] || new Set();
  lista.forEach((x) => doCodigo[c].add(x));
});
// Os campos que a taxonomia das dimensoes pede — inclusive os que ela CRIA em
// `cadastro.ajustes`, fora do catalogo. Era o ponto cego: o conferidor dava o
// SCHEMA.md por em dia enquanto tres campos novos de `setor_nao_academico`
// eram gravados sem verbete nenhum.
Object.entries(inv.da_taxonomia || {}).forEach(([c, lista]) => {
  doCodigo[c] = doCodigo[c] || new Set();
  lista.forEach((x) => doCodigo[c].add(x));
});

let achados = 0;
Object.keys(doCodigo).sort().forEach((col) => {
  const md = noMd[col] || new Set();
  const falta = [...doCodigo[col]].filter((x) => !md.has(x)).sort();
  if (!falta.length) return;
  achados += falta.length;
  console.log(col.padEnd(24) + falta.join(', '));
});

if (!achados) {
  console.log('SCHEMA.md em dia: nenhum campo escrito pelo codigo esta sem documentacao.');
  process.exit(0);
}
console.log('');
console.log(achados + ' campo(s) sem documentacao em public/redes/SCHEMA.md.');
process.exit(1);
