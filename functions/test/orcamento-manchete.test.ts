/**
 * A manchete do orçamento: os números que a frase afirma.
 *
 * Eram cinco cartões iguais — aprovado, reservado, executado, disponível e sem
 * prestar contas — e o desenho dizia que eram cinco medidas irmãs. Não são: o
 * aprovado é o TODO, reservado + executado + disponível é a PARTIÇÃO dele, e o
 * que falta prestar é uma fatia de DENTRO do executado. `saldoDosPedidos` soma
 * o mesmo valor nos dois, de propósito.
 *
 * A faixa virou uma razão indentada, e a proporção ao lado de cada linha
 * afirma. O que ela afirma tem de ser verdade, e é o que estes casos seguram:
 *
 *   1. DUAS CASAS, e não uma. Uma casa transformaria 0,155% em "0,2%" — 29%
 *      acima do verdadeiro. Numa tela cujo assunto é a pequenez do que foi
 *      comprometido, esse é justamente o número que não pode subir.
 *   2. SEM TETO NÃO HÁ PERCENTUAL. `aprovado = 0` com pedido aprovado é caso
 *      real, e "0%" ou "Infinity%" afirmariam uma medida que não existe.
 *   3. AS DUAS PROPORÇÕES SOMAM 100. Comprometido e disponível particionam o
 *      teto; arredondados em separado davam 100,01%, e o erro apareceria
 *      justamente na peça cujo argumento é que os números fecham.
 *
 *   npx tsx --test test/orcamento-manchete.test.ts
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

let pctTexto: (parte: number, todo: number) => string;
let diasEntre: (a: string, b: string) => number;
let pctPar: (parte: number, todo: number) => [string, string];

before(() => {
  // As duas são internas ao IIFE de `orcamento.js`. Fatiadas do fonte e
  // avaliadas, como em `periodo-registro` e `prazos-bolsa` — em vez de
  // exportá-las só para o teste.
  const fonte = fs.readFileSync(
    path.join(raiz(), 'public', 'redes', 'orcamento', 'orcamento.js'), 'utf8');

  const fatia = (nome: string) => {
    const i = fonte.indexOf('    function ' + nome + '(');
    assert.ok(i > 0, `${nome} não encontrada em orcamento.js`);
    const j = fonte.indexOf('\n    }', i);
    return fonte.slice(i, j + 6);
  };

  const ctx: Record<string, unknown> = {};
  vm.createContext(ctx);
  vm.runInContext(
    [fatia('diasEntre'), fatia('pctTexto'), fatia('pctPar')].join('\n'), ctx);
  pctTexto = vm.runInContext('pctTexto', ctx) as typeof pctTexto;
  diasEntre = vm.runInContext('diasEntre', ctx) as typeof diasEntre;
  // O array volta com o Array do contexto isolado, e o `deepEqual` estrito
  // compara prototype: copiar para um array do host é o que se quer aferir.
  const cru = vm.runInContext('pctPar', ctx) as typeof pctPar;
  pctPar = (p, t) => [...cru(p, t)] as [string, string];
});

describe('o percentual do comprometido', () => {
  it('0,155% sai como 0,16% — e nunca como 0,2%', () => {
    // Os números reais da tela: R$ 31.000,00 comprometidos de R$ 20.000.000,00.
    assert.equal(pctTexto(31_000, 20_000_000), '0,16%');
  });

  it('vírgula decimal, que é o separador de quem lê', () => {
    assert.ok(pctTexto(31_000, 20_000_000).includes(','));
    assert.ok(!pctTexto(31_000, 20_000_000).includes('.'));
  });

  it('valor pequeno demais não vira "0,00%"', () => {
    // "0,00%" se lê como zero, e zero é falso: alguém comprometeu dinheiro.
    assert.equal(pctTexto(1, 20_000_000), 'menos de 0,01%');
    assert.equal(pctTexto(1000, 20_000_000), 'menos de 0,01%');
  });

  it('zero comprometido é zero de verdade', () => {
    assert.equal(pctTexto(0, 20_000_000), '0,00%');
  });

  it('estouro passa de cem', () => {
    assert.equal(pctTexto(21_400_000, 20_000_000), '107,00%');
  });

  it('sem teto não há percentual nenhum', () => {
    // Sem denominador não há proporção. Devolver '0%' ou 'Infinity%' seria
    // afirmar uma medida que não existe.
    for (const todo of [0, -1, NaN, undefined as unknown as number]) {
      assert.equal(pctTexto(31_000, todo), '',
        `todo=${todo} não podia render percentual`);
    }
  });
});

describe('os dias até o fim do exercício', () => {
  it('19/08 a 31/12 de 2026 são 134 dias', () => {
    assert.equal(diasEntre('2026-08-19', '2026-12-31'), 134);
  });

  it('o mesmo dia é zero, e o dia seguinte é um', () => {
    assert.equal(diasEntre('2026-12-31', '2026-12-31'), 0);
    assert.equal(diasEntre('2026-12-30', '2026-12-31'), 1);
  });

  it('ano bissexto conta o 29 de fevereiro', () => {
    assert.equal(diasEntre('2028-01-01', '2028-12-31'), 365);
    assert.equal(diasEntre('2026-01-01', '2026-12-31'), 364);
  });

  it('a conta é em UTC — fuso não empurra um dia', () => {
    // Feita com `new Date('...')` local, esta conta erra por um em parte do
    // ano no fuso de Brasília, e a frase diria 133 dias onde faltam 134.
    assert.equal(diasEntre('2026-03-01', '2026-03-02'), 1);
    assert.equal(diasEntre('2026-10-17', '2026-10-18'), 1);
  });
});

describe('as duas proporções que particionam o teto somam 100%', () => {
  /** Soma os dois percentuais formatados, de volta a número. */
  const soma = (par: [string, string]) =>
    par.map(t => Number(t.replace('%', '').replace('.', '').replace(',', '.')))
       .reduce((a, b) => a + b, 0);

  it('0,155% não vira 0,16% + 99,85%', () => {
    // O caso real da tela. Arredondados em separado eles davam 100,01%, e
    // quem conferisse a soma encontraria o erro justamente na peça cujo
    // argumento é que os números fecham.
    const par = pctPar(31_000, 20_000_000);
    assert.deepEqual(par, ['0,16%', '99,84%']);
    assert.equal(soma(par), 100);
  });

  it('fecham em 100 numa varredura de proporções', () => {
    const teto = 20_000_000;
    for (const parte of [1, 7, 999, 31_000, 250_000, 3_333_333,
                         10_000_000, 19_000_000, 19_999_000]) {
      const par = pctPar(parte, teto);
      if (par[0].startsWith('menos') || par[0].startsWith('mais')) continue;
      assert.equal(soma(par), 100,
        `${parte}/${teto} deu ${par[0]} + ${par[1]}`);
    }
  });

  it('o extremo pequeno tem complemento à altura', () => {
    // "menos de 0,01%" com "100,00%" ao lado voltaria a furar a soma.
    assert.deepEqual(pctPar(1, 20_000_000), ['menos de 0,01%', 'mais de 99,99%']);
    assert.deepEqual(pctPar(19_999_999, 20_000_000), ['mais de 99,99%', 'menos de 0,01%']);
  });

  it('metade e metade', () => {
    assert.deepEqual(pctPar(10_000_000, 20_000_000), ['50,00%', '50,00%']);
  });

  it('nada comprometido deixa o teto inteiro', () => {
    assert.deepEqual(pctPar(0, 20_000_000), ['0,00%', '100,00%']);
  });

  it('sem teto não há par nenhum', () => {
    assert.deepEqual(pctPar(31_000, 0), ['', '']);
    assert.deepEqual(pctPar(31_000, NaN), ['', '']);
  });
});
