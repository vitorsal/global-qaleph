/**
 * O que a prestação de contas cobra, e de onde essa lista vem.
 *
 * O pedido guarda `obrigacoes` — cópia do campo `contas` do item, feita no
 * instante em que se pede. A cópia é deliberada: o edital pode ser retificado
 * entre o pedido e a viagem, e o que se cobra de quem viajou é a regra do dia
 * em que ele pediu. Essa cópia tem de vencer o catálogo sempre.
 *
 * Só que ela nasceu em 18/08/2026. Todo pedido anterior não tem o campo, e a
 * tela caía numa frase genérica — "Anexe os comprovantes da despesa" — com um
 * único campo "Outro documento". Quem prestava contas de uma missão não ficava
 * sabendo que o edital pede o lançamento no SIPREC, o cartão de embarque e a
 * apólice do seguro, cada um na sua linha.
 *
 * Duas regras, e uma não pode passar por cima da outra:
 *
 *   1. HAVENDO CÓPIA, é ela. Mesmo que o catálogo de hoje diga outra coisa —
 *      principalmente se disser.
 *   2. NÃO HAVENDO, o catálogo de hoje é a melhor informação que existe, e
 *      calar seria pior. Mas a tela precisa dizer de onde veio: é a diferença
 *      entre "isto é o que você assumiu" e "isto é o que o edital pede hoje".
 *
 *   npx tsx --test test/obrigacoes-prestacao.test.ts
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

type Pedido = { obrigacoes?: string[]; item_id?: string; rubrica?: string; item?: string };
type Saida = { lista: string[]; doCatalogo: boolean };

let obrigacoesDoPedido: (p: Pedido | null) => Saida;
let itemDeMissao: { id: string; contas: string[] };

before(() => {
  const assets = path.join(raiz(), 'public', 'redes', 'assets');
  const ctx: Record<string, unknown> = { window: {} };
  vm.createContext(ctx);
  for (const f of ['pedido-itens.js', 'pedido-catalogo.js']) {
    vm.runInContext(fs.readFileSync(path.join(assets, f), 'utf8'), ctx);
  }

  // A função é interna ao IIFE de `pedido-novo.js`: fatiada e avaliada no mesmo
  // contexto, para enxergar o `window.CGT_PEDIDO_CATALOGO` que os dois
  // arquivos acima acabaram de montar.
  const fonte = fs.readFileSync(path.join(assets, 'pedido-novo.js'), 'utf8');
  const i = fonte.indexOf('  function obrigacoesDoPedido(p) {');
  assert.ok(i > 0, 'obrigacoesDoPedido não encontrada');
  const j = fonte.indexOf('\n  }', i);
  vm.runInContext(fonte.slice(i, j + 4), ctx);

  const bruta = vm.runInContext('obrigacoesDoPedido', ctx) as typeof obrigacoesDoPedido;
  obrigacoesDoPedido = (p) => {
    const r = bruta(p);
    return { lista: [...r.lista], doCatalogo: r.doCatalogo };
  };

  const cat = (ctx.window as Record<string, any>).CGT_PEDIDO_ITENS;
  const achado = cat.missoes_trabalho.find(
    (x: any) => x.calculo === 'missao' && (x.contas || []).length > 1);
  assert.ok(achado, 'nenhum item de missão com obrigações no catálogo');
  itemDeMissao = { id: achado.id, contas: [...achado.contas] };
});

describe('a cópia congelada vence o catálogo', () => {
  it('havendo obrigações no pedido, são elas', () => {
    const r = obrigacoesDoPedido({
      obrigacoes: ['Relatório de viagem'], item_id: itemDeMissao.id,
    });
    assert.deepEqual(r.lista, ['Relatório de viagem']);
    assert.equal(r.doCatalogo, false);
  });

  it('mesmo divergindo do catálogo de hoje — principalmente aí', () => {
    // É o caso que justifica a cópia existir: edital retificado depois do
    // pedido. Cobrar a lista nova de quem pediu sob a antiga inverteria a
    // regra que o próprio comentário do código defende.
    const r = obrigacoesDoPedido({
      obrigacoes: ['Exigência que saiu do edital'], item_id: itemDeMissao.id,
    });
    assert.deepEqual(r.lista, ['Exigência que saiu do edital']);
    assert.notDeepEqual(r.lista, itemDeMissao.contas);
  });
});

describe('sem cópia, o catálogo de hoje — e a tela diz isso', () => {
  it('pedido anterior a 18/08 recupera a lista pelo item_id', () => {
    const r = obrigacoesDoPedido({ item_id: itemDeMissao.id });
    assert.deepEqual(r.lista, itemDeMissao.contas);
    assert.ok(r.lista.length > 1, 'a missão tem mais de uma obrigação');
    assert.equal(r.doCatalogo, true, 'a tela precisa poder dizer a procedência');
  });

  it('array vazio conta como sem cópia', () => {
    // `obrigacoes: []` é o que um pedido de item sem obrigações grava, e é
    // também o que sobra de uma gravação que falhou. Nos dois casos o catálogo
    // é melhor que a frase genérica.
    const r = obrigacoesDoPedido({ obrigacoes: [], item_id: itemDeMissao.id });
    assert.deepEqual(r.lista, itemDeMissao.contas);
    assert.equal(r.doCatalogo, true);
  });
});

describe('o que não dá para recuperar não é inventado', () => {
  it('item que saiu do catálogo devolve lista vazia', () => {
    const r = obrigacoesDoPedido({ item_id: 'item_que_nunca_existiu' });
    assert.deepEqual(r.lista, []);
  });

  it('pedido sem item nenhum não quebra', () => {
    assert.deepEqual(obrigacoesDoPedido({}).lista, []);
    assert.deepEqual(obrigacoesDoPedido(null).lista, []);
  });
});
