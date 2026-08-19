/**
 * O formulario anual de governanca: quem e' cobrado, de que ano, e quando.
 *
 * A dimensao 1 pergunta o que a instituicao TEM — plano estrategico publicado,
 * unidade de relacoes internacionais no organograma, centro de capacitacao
 * linguistica. A resposta muda com o tempo, e por isso ela e' por IES e por
 * ano: e' a serie que mostra uma associada saindo de "em processo de inclusao"
 * para "sim". Uma resposta so', sem ano, apagaria exatamente o que se quer ver.
 *
 * O que estes casos seguram:
 *
 *   1. O DIAGNOSTICO NAO SE COBRA. De 2017 a 2025 se cadastra quando se
 *      quiser; mandar e-mail cobrando o formulario de 2019 seria cobrar o que
 *      ja' passou, aos dois comites de cada universidade da Rede.
 *   2. QUEM RESPONDEU SAI DA LISTA. A IES que ja' registrou o ano corrente nao
 *      pode continuar recebendo aviso — e a que respondeu OUTRO ano nao pode
 *      ser confundida com ela.
 *   3. O PRAZO E' NOVEMBRO, e nao janeiro. Uma foto tirada em janeiro envelhece
 *      dentro do proprio ano que ela diz retratar.
 *
 * Runner: node:test, sem emulador.
 *   npx tsx --test test/governanca-anual.test.ts
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { anoEmCobranca, deveGovernancaDaIes } from '../src/notificarPrazos';

describe('so o ano corrente e cobrado', () => {
  it('2026 em diante entra em cobranca', () => {
    assert.deepEqual(anoEmCobranca('2026-08-19'), { ano: 2026, prazo: '2026-11-30' });
    assert.deepEqual(anoEmCobranca('2030-01-01'), { ano: 2030, prazo: '2030-11-30' });
  });

  it('ate 2025 e diagnostico, e diagnostico nao se cobra', () => {
    // O historico se cadastra pela mesma tela, com a data real. Cobrar por
    // e-mail o formulario de um ano que ja' passou seria cobrar de todo mundo,
    // todo dia, uma coisa que ninguem pode mais mudar.
    for (const dia of ['2025-11-30', '2025-01-01', '2019-06-30', '2017-01-01']) {
      assert.equal(anoEmCobranca(dia), null, `${dia} nao devia gerar cobranca`);
    }
  });

  it('data ilegivel nao inventa ano', () => {
    for (const lixo of ['', 'sem data', '19/08/2026']) {
      assert.equal(anoEmCobranca(lixo), null);
    }
  });
});

describe('a IES que ja respondeu sai da lista', () => {
  const HOJE = '2026-10-01';

  it('respondeu o ano corrente: nada a cobrar', () => {
    assert.equal(deveGovernancaDaIes([2026], HOJE), null);
    assert.equal(deveGovernancaDaIes([2019, 2025, 2026], HOJE), null);
  });

  it('respondeu OUTRO ano: continua devendo', () => {
    // O diagnostico preenchido nao quita o acompanhamento. Uma IES que
    // cadastrou 2019 e 2020 nao respondeu 2026 — e tratar um pelo outro faria
    // a cobranca sumir justamente para quem foi diligente com o historico.
    const a = deveGovernancaDaIes([2019, 2020, 2025], HOJE);
    assert.ok(a, 'devia haver pendencia');
    assert.equal(a!.ano, 2026);
    assert.equal(a!.prazo, '2026-11-30');
  });

  it('nunca respondeu nada', () => {
    for (const vazio of [[], null, undefined, 'nao e lista']) {
      const a = deveGovernancaDaIes(vazio, HOJE);
      assert.ok(a, `${JSON.stringify(vazio)} devia gerar pendencia`);
      assert.equal(a!.ano, 2026);
    }
  });

  it('ano gravado como texto conta igual', () => {
    // O campo e' numero no formulario, mas documento importado ou corrigido a
    // mao pode trazer '2026'. Um Set de numeros nao acha a string, e a IES
    // seguiria sendo cobrada depois de ter respondido.
    assert.equal(deveGovernancaDaIes(['2026'], HOJE), null);
  });

  it('lixo na lista nao derruba a conta', () => {
    const a = deveGovernancaDaIes([null, 'sim', {}, NaN], HOJE);
    assert.ok(a);
    assert.equal(a!.ano, 2026);
  });
});

describe('a contagem de dias ate o prazo', () => {
  it('60 dias antes cai em 1 de outubro', () => {
    // E' o primeiro marco de aviso: tempo de reunir organograma e ato de
    // criacao, que nao se acham na vespera.
    const a = deveGovernancaDaIes([], '2026-10-01');
    assert.equal(a!.dias, 60);
  });

  it('no dia do prazo, zero', () => {
    assert.equal(deveGovernancaDaIes([], '2026-11-30')!.dias, 0);
  });

  it('depois do prazo, negativo — e a pendencia NAO some', () => {
    // Vencido some da lista e' como um formulario fica um ano inteiro sem ser
    // respondido: o ultimo aviso passa e ninguem mais e' lembrado.
    const a = deveGovernancaDaIes([], '2026-12-30');
    assert.ok(a, 'passou do prazo e ainda deve');
    assert.equal(a!.dias, -30);
  });

  it('a virada do ano troca o ano cobrado', () => {
    // Em 01/01/2027 o formulario de 2026 nao e' mais cobravel — passou a ser
    // historico. O que se cobra e' 2027.
    const a = deveGovernancaDaIes([2026], '2027-01-01');
    assert.ok(a, 'quem respondeu 2026 deve 2027');
    assert.equal(a!.ano, 2027);
    assert.equal(a!.prazo, '2027-11-30');
  });
});
