/**
 * A data classifica o registro: diagnóstico ou acompanhamento.
 *
 * Não há formulário separado para o histórico. Cadastra-se a parceria, a
 * cotutela, a mobilidade com a data real dela, e o que for de 2017 a 2025 conta
 * no diagnóstico; de 2026 em diante, no acompanhamento. Uma parceria assinada
 * em 2019 entra pela mesma tela.
 *
 * É por isso que esta função merece prova. O que ela decide não é aparência: é
 * de que lado cada registro cai na contagem que vai à CAPES. Errar a borda —
 * 2025 para um lado, 2026 para o outro — desloca um número que ninguém confere
 * a olho, e o erro não aparece em lugar nenhum da tela.
 *
 * O caso do registro SEM data é o mais perigoso dos três: chutar um lado é
 * escolher pela pessoa, e some. Separado, ele aparece e alguém completa.
 *
 *   npm run test:periodo
 */

import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vm from 'node:vm';

function raiz(): string {
  let d = __dirname;
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(d, 'firebase.json'))) return d;
    d = path.dirname(d);
  }
  throw new Error('raiz do repositório não encontrada');
}

const ASSETS = path.join(raiz(), 'public', 'redes', 'assets');

type Fatias = { diagnostico: unknown[]; acompanhamento: unknown[]; sem: unknown[] };
let porPeriodo: (docs: unknown[], campo: string | null) => Fatias;
let ANO_CORTE: number;

before(() => {
  // A função é interna ao IIFE do `tabela.js`. Fatiada do fonte e avaliada,
  // como em `prazos-bolsa` e `parcerias` — em vez de exportá-la só para o teste.
  const fonte = fs.readFileSync(path.join(ASSETS, 'tabela.js'), 'utf8');

  const mCorte = /const ANO_CORTE = (\d+);/.exec(fonte);
  assert.ok(mCorte, 'ANO_CORTE não encontrado em tabela.js');
  ANO_CORTE = Number(mCorte![1]);

  const i = fonte.indexOf('function porPeriodo(');
  assert.ok(i > 0, 'porPeriodo não encontrada em tabela.js');
  const fim = fonte.indexOf('\n  }', i);
  const corpo = fonte.slice(i, fim + 4);

  const iAno = fonte.indexOf('function anoDe(');
  const fimAno = fonte.indexOf('\n  }', iAno);
  const corpoAno = fonte.slice(iAno, fimAno + 4);

  const ctx: Record<string, unknown> = {};
  vm.createContext(ctx);
  vm.runInContext(
    `const ANO_CORTE = ${ANO_CORTE};\n${corpoAno}\n${corpo}\n`, ctx);
  porPeriodo = vm.runInContext('porPeriodo', ctx) as typeof porPeriodo;
});

/** Um registro com a data no campo que o bloco declarou. */
const reg = (data: unknown) => ({ inicio: data });

describe('a borda do corte', () => {
  it('o último ano do diagnóstico é o próprio ANO_CORTE', () => {
    assert.equal(ANO_CORTE, 2025, 'o corte combinado com quem usa é 2025');
  });

  it('2025 é diagnóstico, e 2026 é acompanhamento', () => {
    const f = porPeriodo([reg('2025-12-31'), reg('2026-01-01')], 'inicio');
    assert.equal(f.diagnostico.length, 1, '31/12/2025 é histórico');
    assert.equal(f.acompanhamento.length, 1, '01/01/2026 é acompanhamento');
  });

  it('uma parceria de 2019 vai para o diagnóstico', () => {
    const f = porPeriodo([reg('2019-06-30')], 'inicio');
    assert.equal(f.diagnostico.length, 1);
    assert.equal(f.acompanhamento.length, 0);
  });

  it('ano anterior à janela do edital ainda conta como histórico', () => {
    // 2016 está fora dos "8 anos" que o Anexo III pede, mas não é
    // acompanhamento — e sumir com ele seria pior que contá-lo no lado certo.
    const f = porPeriodo([reg('2016-01-01')], 'inicio');
    assert.equal(f.diagnostico.length, 1);
  });
});

describe('os formatos de data que aparecem', () => {
  it('lê AAAA-MM-DD, AAAA-MM e o ano cru', () => {
    const f = porPeriodo(
      [reg('2019-06-30'), reg('2019-06'), reg('2019'), reg(2019)], 'inicio');
    assert.equal(f.diagnostico.length, 4, 'os quatro formatos são o mesmo ano');
    assert.equal(f.sem.length, 0);
  });

  it('o ano como número — é assim que `mobilidade.ano` guarda', () => {
    const f = porPeriodo([{ ano: 2027 }], 'ano');
    assert.equal(f.acompanhamento.length, 1);
  });
});

describe('registro sem data: aparece, não some', () => {
  it('vazio, nulo e ausente caem em `sem`', () => {
    const f = porPeriodo(
      [reg(''), reg(null), reg(undefined), {}], 'inicio');
    assert.equal(f.sem.length, 4);
    assert.equal(f.diagnostico.length, 0, 'sem data não é histórico');
    assert.equal(f.acompanhamento.length, 0, 'nem acompanhamento');
  });

  it('data ilegível não vira ano nenhum', () => {
    const f = porPeriodo([reg('depois'), reg('30/06/2019')], 'inicio');
    assert.equal(f.sem.length, 2,
      'dd/mm/aaaa não é o formato guardado, e adivinhá-lo daria 30 como ano');
  });

  it('número fora da faixa de ano não é ano', () => {
    const f = porPeriodo([reg(12), reg(999999)], 'inicio');
    assert.equal(f.sem.length, 2);
  });
});

describe('coleção sem `campoData` não é dividida', () => {
  // Nem toda coleção é contada por período pelo Anexo III. Inventar um corte
  // nelas seria dividir o que ninguém pediu para dividir.
  it('sem o campo declarado, as três fatias vêm vazias', () => {
    const f = porPeriodo([reg('2019-01-01'), reg('2027-01-01')], null);
    assert.equal(f.diagnostico.length, 0);
    assert.equal(f.acompanhamento.length, 0);
    assert.equal(f.sem.length, 0);
  });
});

describe('nada se perde no caminho', () => {
  it('todo documento cai em exatamente uma fatia', () => {
    const docs = [
      reg('2017-01-01'), reg('2025-12-31'), reg('2026-01-01'),
      reg('2030-05-05'), reg(''), reg('lixo'), reg(2020), reg(2026),
    ];
    const f = porPeriodo(docs, 'inicio');
    const total = f.diagnostico.length + f.acompanhamento.length + f.sem.length;
    assert.equal(total, docs.length,
      'a soma das fatias tem de ser o total — registro perdido é contagem errada');
  });
});
