/**
 * A sigla vira id, e os dois lados têm de derivá-lo igual.
 *
 * `diagnostico` tem DOIS escritores: o formulário de "IES da Rede", em
 * `form-cadastro.js`, e o callable `salvarDiagnostico`. Até aqui o formulário
 * usava `addDoc` — id sorteado —, e por isso a mesma IES entrava quantas vezes
 * se clicasse: "IF Goiano" cinco vezes, cinco documentos.
 *
 * A duplicata era a parte visível. A parte silenciosa é pior: uma IES
 * cadastrada pelo formulário e depois atualizada pelo callable virava DOIS
 * documentos da mesma instituição — e é por sigla que o vínculo de cada
 * membro, o escopo de leitura e o casamento entre coleções se fazem.
 *
 * Agora os dois derivam o id da sigla. Este teste existe para que continuem
 * derivando IGUAL: as duas funções vivem em arquivos diferentes, em linguagens
 * diferentes, e nada além desta prova as obriga a concordar. Um `toUpperCase`
 * a mais de um lado e a mesma IES volta a ser duas.
 *
 *   npx tsx --test test/chave-natural.test.ts
 */

import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { idDaSigla } from '../src/semearGovernanca';

function raiz(): string {
  let d = __dirname;
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(d, 'firebase.json'))) return d;
    d = path.dirname(d);
  }
  throw new Error('raiz do repositório não encontrada');
}

let idDaChave: (v: unknown) => string;

before(() => {
  // Fatiada do fonte do navegador, como nos outros testes de regra de tela.
  const fonte = fs.readFileSync(
    path.join(raiz(), 'public', 'redes', 'assets', 'form-cadastro.js'), 'utf8');
  const i = fonte.indexOf('  function idDaChave(v) {');
  assert.ok(i > 0, 'idDaChave não encontrada em form-cadastro.js');
  const j = fonte.indexOf('\n  }', i);

  const ctx: Record<string, unknown> = {};
  vm.createContext(ctx);
  vm.runInContext(fonte.slice(i, j + 4), ctx);
  idDaChave = vm.runInContext('idDaChave', ctx) as typeof idDaChave;
});

/** As formas com que uma mesma sigla chega, e as bordas. */
const CASOS: Array<[unknown, string]> = [
  ['UFG', 'UFG'],
  ['ufg', 'UFG'],
  ['  UFMT  ', 'UFMT'],
  ['IF Goiano', 'IF-GOIANO'],
  ['if goiano', 'IF-GOIANO'],
  ['  IF  GOIANO ', 'IF-GOIANO'],
  ['IF-Goiano', 'IF-GOIANO'],
  ['Unesp', 'UNESP'],
  ['Universidade Federal de Goiás', 'UNIVERSIDADE-FEDERAL-DE-GOIAS'],
  ['--UFG--', 'UFG'],
  ['', ''],
  [null, ''],
  [undefined, ''],
  ['###', ''],
];

describe('a sigla vira sempre o mesmo id', () => {
  for (const [entrada, esperado] of CASOS) {
    it(`${JSON.stringify(entrada)} → ${JSON.stringify(esperado)}`, () => {
      assert.equal(idDaSigla(entrada), esperado);
    });
  }

  it('acento não muda o id — "Goiás" e "Goias" são a mesma casa', () => {
    assert.equal(idDaSigla('Goiás'), idDaSigla('Goias'));
  });

  it('sigla que só tem pontuação não vira id, e a IES é recusada', () => {
    // Sem id não há documento. Criar um com id vazio daria um registro que
    // nenhuma consulta por sigla encontra.
    assert.equal(idDaSigla('---'), '');
  });
});

describe('a tela e o servidor derivam IGUAL', () => {
  // É o que impede a mesma instituição de virar dois documentos conforme a
  // porta por onde entrou. As duas funções vivem em arquivos e linguagens
  // diferentes, e nada além desta prova as obriga a concordar.
  it('concordam em toda a tabela de casos', () => {
    for (const [entrada] of CASOS) {
      assert.equal(idDaChave(entrada), idDaSigla(entrada),
        `divergiram em ${JSON.stringify(entrada)}`);
    }
  });

  it('concordam também em siglas com número e ponto', () => {
    for (const s of ['UNI-9', 'IFG.2', 'Campus 3', 'UF/MT']) {
      assert.equal(idDaChave(s), idDaSigla(s), `divergiram em ${s}`);
    }
  });
});
