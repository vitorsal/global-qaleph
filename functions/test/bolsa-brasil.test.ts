/**
 * A bolsa no Brasil sai da TABELA do Anexo VII, e nunca de uma multiplicação.
 *
 * As cinco linhas de bolsa no país são pacote fechado por beneficiário —
 * mensalidade, auxílio-instalação, auxílio-deslocamento e seguro-saúde juntos —
 * com valor tabelado por tempo de vigência. Até aqui elas tinham
 * `calculo: ""`: escolhidas no formulário não abriam campo nenhum, nem o tempo
 * da bolsa nem valor, e quem pedia digitava um número de cabeça.
 *
 * A tentação óbvia seria mensalidade × meses. Ela erra, e erra justamente onde
 * o pedido é maior:
 *
 *   Professor Visitante   10 meses  R$ 151.250,00
 *                         11 meses  R$ 170.700,00   ← salto de R$ 19.450,00
 *   contra R$ 14.400,00 em cada degrau anterior.
 *
 * A tabela é a autoridade, e é ela que este teste guarda — transcrita do campo
 * `valor` de cada item, que por sua vez cita o Anexo VII com "Tabela literal
 * (BRL, por beneficiário)". Um número que mude aqui sem retificação de edital
 * é erro de digitação, e ele vai para dentro de um pedido de recurso público.
 *
 *   npx tsx --test test/bolsa-brasil.test.ts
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

type Item = { id: string; item: string; calculo: string; tabela_meses?: Record<string, number> };
let bolsas: Item[];
let fonte: string;

before(() => {
  const arq = path.join(raiz(), 'public', 'redes', 'assets', 'pedido-itens.js');
  const ctx: Record<string, unknown> = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(arq, 'utf8'), ctx);
  const cat = (ctx.window as Record<string, any>).CGT_PEDIDO_ITENS;
  assert.ok(cat && cat.bolsas, 'catálogo de bolsas não carregou');
  // Cópia funda para o contexto do host: objeto nascido dentro do `vm` traz o
  // Object daquele contexto, e `deepEqual` estrito compara prototype antes de
  // comparar conteúdo — dois objetos idênticos falhariam.
  bolsas = JSON.parse(JSON.stringify(cat.bolsas)) as Item[];

  fonte = fs.readFileSync(
    path.join(raiz(), 'public', 'redes', 'assets', 'pedido-novo.js'), 'utf8');
});

const acha = (id: string) => {
  const i = bolsas.find(x => x.id === id);
  assert.ok(i, `item ${id} sumiu do catálogo`);
  return i!;
};

describe('a tabela do Anexo VII, número a número', () => {
  it('Professor Visitante no Brasil — 1 a 12 meses', () => {
    const t = acha('bo_professor_visitante_no_brasil_pvb_vigencia_de_1_a_12_meses').tabela_meses!;
    assert.deepEqual(t, {
      '1': 21650, '2': 36050, '3': 50450, '4': 64850, '5': 79250, '6': 93650,
      '7': 108050, '8': 122450, '9': 136850, '10': 151250, '11': 170700,
      '12': 185100,
    });
  });

  it('Doutorado Sanduíche no Brasil — só 6 a 10 meses', () => {
    const t = acha('bo_doutorado_sanduiche_no_brasil').tabela_meses!;
    assert.deepEqual(t, { '6': 28250, '7': 31750, '8': 35250, '9': 38750, '10': 42250 });
    // "Não existem linhas de 11 e 12 meses" — o próprio campo `valor` diz.
    // Havendo a linha, o formulário ofereceria um tempo que o edital não prevê.
    assert.deepEqual(Object.keys(t).sort((a, b) => Number(a) - Number(b)),
      ['6', '7', '8', '9', '10']);
  });

  it('Jovem Talento — 6 a 12 meses', () => {
    assert.deepEqual(acha('bo_jovem_talento_com_experiencia_no_exterior').tabela_meses, {
      '6': 57650, '7': 66050, '8': 74450, '9': 82850, '10': 91250,
      '11': 104700, '12': 113100,
    });
  });

  it('Pós-doutorado — 6 a 12 meses', () => {
    assert.deepEqual(acha('bo_pos_doutorado_com_experiencia_no_exterior').tabela_meses, {
      '6': 40850, '7': 46450, '8': 52050, '9': 57650, '10': 63250,
      '11': 73900, '12': 79500,
    });
  });

  it('PVB até 15 dias — linha única de meio mês', () => {
    // "R$ 14.650,00 (valor único da linha 0,5). Não há valor menor previsto."
    // Uma lista de um item só é honesta: impede que alguém digite 0,25 e
    // receba metade de um valor que não se fraciona.
    assert.deepEqual(
      acha('bo_professor_visitante_no_brasil_pvb_vigencia_0_5_ate_15_dias').tabela_meses,
      { '0.5': 14650 });
  });
});

describe('a tabela NÃO é linear — por isso não se multiplica', () => {
  it('o Professor Visitante salta de degrau entre 10 e 11 meses', () => {
    const t = acha('bo_professor_visitante_no_brasil_pvb_vigencia_de_1_a_12_meses').tabela_meses!;
    const degrau = (a: string, b: string) => t[b] - t[a];
    assert.equal(degrau('1', '2'), 14400);
    assert.equal(degrau('9', '10'), 14400);
    assert.equal(degrau('10', '11'), 19450, 'é aqui que a multiplicação erraria');
  });

  it('mensalidade × meses daria um número que a tabela não tem', () => {
    const t = acha('bo_professor_visitante_no_brasil_pvb_vigencia_de_1_a_12_meses').tabela_meses!;
    // R$ 14.000,00/mês é a mensalidade da Portaria 1/2020 para esta modalidade.
    assert.notEqual(t['12'], 14000 * 12);
    // Nem o primeiro degrau, porque o pacote traz instalação e deslocamento.
    assert.notEqual(t['1'], 14000);
  });

  it('o Jovem Talento também salta no 11', () => {
    const t = acha('bo_jovem_talento_com_experiencia_no_exterior').tabela_meses!;
    assert.equal(t['10'] - t['9'], 8400);
    assert.equal(t['11'] - t['10'], 13450);
  });
});

describe('o catálogo e a calculadora combinam', () => {
  it('as cinco bolsas no país têm calculadora e tabela', () => {
    const comTabela = bolsas.filter(b => b.calculo === 'bolsa_brasil');
    assert.equal(comTabela.length, 5);
    for (const b of comTabela) {
      assert.ok(b.tabela_meses && Object.keys(b.tabela_meses).length,
        `${b.id} declara bolsa_brasil e não tem tabela`);
    }
  });

  it('nenhum item declara tabela sem a calculadora que a lê', () => {
    // Tabela sem `calculo` seria dado morto: o formulário nunca a abriria.
    for (const b of bolsas) {
      if (b.tabela_meses) {
        assert.equal(b.calculo, 'bolsa_brasil', `${b.id} tem tabela e calculo ${b.calculo}`);
      }
    }
  });

  it('todo valor da tabela é número inteiro de reais, positivo', () => {
    for (const b of bolsas.filter(x => x.tabela_meses)) {
      for (const [meses, v] of Object.entries(b.tabela_meses!)) {
        assert.ok(Number.isInteger(v) && v > 0, `${b.id} · ${meses} meses = ${v}`);
        assert.ok(Number(meses) > 0, `${b.id} tem tempo inválido: ${meses}`);
      }
    }
  });

  it('a calculadora conhece o modo, e soma em reais e não em dólar', () => {
    assert.ok(fonte.includes("bolsa_brasil:   { meses_tabela: 1 }"),
      'o modo não está declarado em MODOS');
    // O total é `usd * cambio + reais`. Uma linha que entrasse em `usd` seria
    // convertida por câmbio — e o pacote do Anexo VII é em real.
    const i = fonte.indexOf('if (m.meses_tabela) {', fonte.indexOf('let usd = 0'));
    assert.ok(i > 0, 'o ramo do cálculo não foi encontrado');
    const bloco = fonte.slice(i, i + 900);
    assert.ok(bloco.includes('reais += valor;'), 'o valor não entra no acumulador em reais');
    assert.ok(!bloco.includes('usd +='), 'o pacote em real não pode passar por câmbio');
  });
});
