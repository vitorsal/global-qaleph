/**
 * Quando o pedido passa a dizer que aguarda prestacao de contas.
 *
 * Cinco dias depois do fim da viagem ou da bolsa, `aprovado` vira
 * `prest_pendente`. Ate' agora `prest_pendente` era um estado sem autor: tinha
 * rotulo, cor, filtro e e-mail proprio, e nenhuma linha de codigo que o
 * escrevesse — o pedido parava em `aprovado` para sempre.
 *
 * O que estes casos seguram:
 *
 *   1. O DIA do prazo ja' conta. `prazo_prestacao` e' o ultimo dia; no dia
 *      dele o prazo se encerra, e um `>` no lugar de `>=` adiaria tudo em 24
 *      horas sem ninguem perceber.
 *   2. Pedido SEM data de uso nao e' marcado. Sao 64 dos 84 itens do catalogo,
 *      e marca-los seria inventar a obrigacao para depois cobra-la por e-mail.
 *   3. So' sai de `aprovado`. Marcar de novo quem ja' entregou reabriria a
 *      cobranca de quem esta' em dia — e o e-mail sairia junto.
 *
 * Runner: node:test (Node 22 builtin), sem emulador.
 *   npm run test:prestacao
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import { devePassarAPrestacaoPendente } from '../src/fluxoDoPedido';

/** Missao de 1 a 10 de marco: `fluxoDoPedido` grava prazo = 10/03 + 5 = 15/03. */
const APROVADO = {
  status: 'aprovado',
  data_ida: '2026-03-01',
  data_volta: '2026-03-10',
  prazo_prestacao: '2026-03-15',
};

describe('o prazo de cinco dias', () => {
  it('NAO marca antes do prazo', () => {
    assert.strictEqual(devePassarAPrestacaoPendente(APROVADO, '2026-03-10'), false,
      'no dia em que a viagem termina ainda ha cinco dias pela frente');
    assert.strictEqual(devePassarAPrestacaoPendente(APROVADO, '2026-03-14'), false,
      'na vespera tambem nao');
  });

  it('marca NO DIA do prazo', () => {
    // `>=`, e nao `>`: o prazo e' ate' o dia 15, entao no dia 15 ele se encerra.
    assert.strictEqual(devePassarAPrestacaoPendente(APROVADO, '2026-03-15'), true);
  });

  it('e continua marcando depois', () => {
    // Importa: se a rotina agendada falhar por dias, o pedido tem de ser pego
    // na primeira execucao seguinte, e nao escapar por ter passado do dia.
    assert.strictEqual(devePassarAPrestacaoPendente(APROVADO, '2026-04-30'), true);
    assert.strictEqual(devePassarAPrestacaoPendente(APROVADO, '2027-01-01'), true);
  });

  it('a virada do ano nao engana a comparacao de texto', () => {
    const dez = { ...APROVADO, prazo_prestacao: '2026-12-31' };
    assert.strictEqual(devePassarAPrestacaoPendente(dez, '2026-12-30'), false);
    assert.strictEqual(devePassarAPrestacaoPendente(dez, '2027-01-01'), true);
  });
});

describe('pedido sem data de uso nunca e cobrado', () => {
  it('prazo null', () => {
    assert.strictEqual(
      devePassarAPrestacaoPendente({ status: 'aprovado', prazo_prestacao: null },
        '2030-01-01'), false);
  });

  it('prazo ausente', () => {
    assert.strictEqual(
      devePassarAPrestacaoPendente({ status: 'aprovado' }, '2030-01-01'), false);
  });

  it('prazo em formato que nao e data', () => {
    // Importador antigo, campo digitado a mao, timestamp convertido errado: o
    // que nao for 'AAAA-MM-DD' nao entra numa comparacao de texto, porque
    // '15/03/2026' >= '2026-03-15' e' verdadeiro e cobraria o pedido errado.
    for (const lixo of ['15/03/2026', '2026-3-5', '', 'sem prazo', 20260315]) {
      assert.strictEqual(
        devePassarAPrestacaoPendente(
          { status: 'aprovado', prazo_prestacao: lixo }, '2030-01-01'),
        false, `nao devia aceitar ${JSON.stringify(lixo)}`);
    }
  });
});

describe('so sai de aprovado', () => {
  it('nao mexe em quem ja andou', () => {
    for (const status of ['prest_pendente', 'prest_em_analise',
                          'prest_pendencia', 'prest_aprovada']) {
      assert.strictEqual(
        devePassarAPrestacaoPendente({ ...APROVADO, status }, '2026-04-01'),
        false, `${status} nao pode voltar a ser marcado`);
    }
  });

  it('nao mexe em quem nunca recebeu dinheiro', () => {
    for (const status of ['rascunho', 'enviado', 'em_analise',
                          'devolvido', 'rejeitado']) {
      assert.strictEqual(
        devePassarAPrestacaoPendente({ ...APROVADO, status }, '2026-04-01'),
        false, `${status} nao presta contas de nada`);
    }
  });

  it('nem em documento sem status', () => {
    assert.strictEqual(
      devePassarAPrestacaoPendente({ prazo_prestacao: '2026-03-15' }, '2026-04-01'),
      false);
  });
});

describe('a bolsa fecha pelo fim calculado, e nao pela data de inicio', () => {
  it('bolsa de 3 meses a partir de 01/09 vence em 01/12 + 5', () => {
    // `fimDoUso` soma os meses ao inicio; o prazo sai de la'. Aqui so' se
    // confere que a comparacao usa o prazo gravado, e nao `data_inicio`.
    const bolsa = {
      status: 'aprovado', data_inicio: '2026-09-01', meses: 3,
      prazo_prestacao: '2026-12-06',
    };
    assert.strictEqual(devePassarAPrestacaoPendente(bolsa, '2026-09-15'), false,
      'no meio da bolsa nao se cobra prestacao');
    assert.strictEqual(devePassarAPrestacaoPendente(bolsa, '2026-12-06'), true);
  });
});

describe('pedido aprovado antes do campo existir', () => {
  // O CASO QUE APARECEU NA TELA. Missao de 27 de julho a 6 de agosto,
  // aprovada em julho — antes de existir o gatilho que grava
  // `prazo_prestacao`. O documento nunca foi reescrito, entao nunca ganhou o
  // campo, e a varredura pulava por causa dele: a tela mostrava "aprovado"
  // dez dias depois da viagem terminar.
  //
  // Ler so' o campo gravado significava, na pratica, cobrar apenas o que
  // fosse aprovado depois da data em que o gatilho subiu. Os anteriores
  // ficariam em `aprovado` para sempre, sem ninguem notar.
  const MISSAO = {
    status: 'aprovado',
    data_ida: '2026-07-27',
    data_volta: '2026-08-06',
    // sem prazo gravado: aprovado antes de o gatilho existir
  };

  it('e cobrado mesmo sem o campo, pelo fim da missao + 5', () => {
    assert.strictEqual(devePassarAPrestacaoPendente(MISSAO, '2026-08-10'), false,
      'quatro dias depois da volta ainda esta dentro do prazo');
    assert.strictEqual(devePassarAPrestacaoPendente(MISSAO, '2026-08-11'), true,
      '6 de agosto + 5 dias = 11 de agosto');
    assert.strictEqual(devePassarAPrestacaoPendente(MISSAO, '2026-08-19'), true,
      'e continua vencido nos dias seguintes');
  });

  it('a bolsa antiga tambem, pelo inicio + meses + 5', () => {
    const bolsa = { status: 'aprovado', data_inicio: '2026-01-01', meses: 6 };
    assert.strictEqual(devePassarAPrestacaoPendente(bolsa, '2026-07-05'), false);
    assert.strictEqual(devePassarAPrestacaoPendente(bolsa, '2026-07-06'), true);
  });

  it('e o prazo gravado continua mandando quando existe', () => {
    // Prorrogacao lancada a mao, importacao, ajuste do comite: se alguem
    // gravou uma data valida, ela vale. O calculo e' o que falta, nao o que
    // sobrepoe.
    const prorrogado = { ...MISSAO, prazo_prestacao: '2026-12-01' };
    assert.strictEqual(devePassarAPrestacaoPendente(prorrogado, '2026-08-19'), false,
      'o prazo gravado adiou a cobranca, e o calculo nao pode desfazer isso');
    assert.strictEqual(devePassarAPrestacaoPendente(prorrogado, '2026-12-01'), true);
  });

  it('sem data de missao continua sem cobranca, com campo ou sem', () => {
    // A regra que o arquivo defende desde o inicio: 64 dos 84 itens do
    // catalogo nao coletam data, e inventar prazo para eles seria criar a
    // obrigacao para depois cobra-la por e-mail.
    assert.strictEqual(
      devePassarAPrestacaoPendente({ status: 'aprovado', valor: 5000 },
        '2030-01-01'), false);
    assert.strictEqual(
      devePassarAPrestacaoPendente({ status: 'aprovado', data_ida: '2026-03-01' },
        '2030-01-01'), false, 'ida sem volta nao fecha periodo');
  });
});
