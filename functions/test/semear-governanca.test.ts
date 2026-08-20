/**
 * A semeadura do registro de 2025: o que se copia, e o que se recusa a copiar.
 *
 * `diagnostico.infraestrutura` guarda QUATRO BOOLEANOS. As perguntas da seção
 * 6.2.1 têm TRÊS estados, e o do meio — "em processo de inclusão no
 * organograma", "parcerias com instituições fora da IES" — é justamente o que
 * a dimensão 1 existe para medir.
 *
 * Daí a decisão inteira desta rotina, e o que estes casos seguram:
 *
 *   `false` vira "não". Um "não" não superestima nada.
 *   `true`  NÃO VIRA NADA. Poderia ser "sim" ou o estado do meio, e escolher
 *           seria escolher sempre a resposta mais favorável — num documento
 *           que vai para a CAPES. Em branco a pessoa responde; preenchido
 *           errado, ninguém revisa.
 *
 * O próprio sistema já reconhecia a insuficiência antes desta rotina existir:
 * `diagnostico.js` dá meio ponto ao booleano e escreve "Unidade de RI
 * declarada", com o comentário dizendo que "nota cheia exige o registro no
 * organograma, que a forma simples não guarda".
 *
 * A contagem de PPGs é o oposto: sai exata da lista, e é o que a rotina de
 * fato poupa de trabalho.
 *
 *   npx tsx --test test/semear-governanca.test.ts
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  respostaDoBooleano, contarPpgs, registroDe, idDaSigla,
} from '../src/semearGovernanca';

describe('o booleano só afirma o "não"', () => {
  it('false vira "nao"', () => {
    assert.equal(respostaDoBooleano(false), 'nao');
  });

  it('true NÃO vira "sim"', () => {
    // O caso que justifica a rotina inteira. `true` diz que há unidade de RI;
    // não diz se ela consta do organograma — que é o que o 6.2.1 pergunta.
    assert.equal(respostaDoBooleano(true), null);
  });

  it('ausente, nulo e lixo também não afirmam nada', () => {
    for (const v of [undefined, null, '', 'sim', 1, 0, {}]) {
      assert.equal(respostaDoBooleano(v), null,
        `${JSON.stringify(v)} não pode virar resposta`);
    }
  });

  it('o zero não é o false', () => {
    // `0 == false` em JavaScript, e um `==` aqui transformaria uma contagem
    // zerada em "a instituição não possui".
    assert.equal(respostaDoBooleano(0), null);
  });
});

describe('a contagem de PPGs sai exata', () => {
  const ppgs = [
    { nome: 'A', nota: 5 }, { nome: 'B', nota: 5 }, { nome: 'C', nota: 6 },
    { nome: 'D', nota: 7 }, { nome: 'E', nota: 4 }, { nome: 'F', nota: 3 },
  ];

  it('conta 5, 6 e 7, e ignora o resto', () => {
    assert.deepEqual({ ...contarPpgs(ppgs) },
      { ppgs_nota_5: 2, ppgs_nota_6: 1, ppgs_nota_7: 1 });
  });

  it('nota como texto conta igual', () => {
    // Importação antiga e planilha colada trazem '6' em vez de 6.
    assert.deepEqual({ ...contarPpgs([{ nota: '6' }, { nota: '6' }]) },
      { ppgs_nota_6: 2 });
  });

  it('nota que não existe não vira campo', () => {
    assert.deepEqual({ ...contarPpgs([{ nota: 4 }, { nota: null }, {}]) }, {});
  });

  it('lista ausente não quebra', () => {
    for (const v of [undefined, null, 'não é lista', 42]) {
      assert.deepEqual({ ...contarPpgs(v) }, {});
    }
  });
});

describe('o registro que a IES ganha', () => {
  it('a IES que não tem nada recebe os três "não"', () => {
    const doc = registroDe({
      sigla: 'UFMT',
      infraestrutura: { pei: false, unidade_ri: false, capacitacao_linguistica: false },
      ppgs: [{ nota: 5 }],
    });
    assert.equal(doc.ies, 'UFMT');
    assert.equal(doc.ano, 2025);
    assert.equal(doc.pei_publicado, 'nao');
    assert.equal(doc.unidade_ri, 'nao');
    assert.equal(doc.centro_linguistico, 'nao');
    assert.equal(doc.ppgs_nota_5, 1);
  });

  it('a IES equipada recebe as contagens e NENHUMA resposta', () => {
    // É o caso mais importante: tudo `true`, e o registro sai com os PPGs
    // contados e as três perguntas em branco, para a pessoa escolher entre
    // "sim" e o estado do meio.
    const doc = registroDe({
      sigla: 'UFG',
      infraestrutura: { pei: true, unidade_ri: true, capacitacao_linguistica: true },
      ppgs: [{ nota: 5 }, { nota: 7 }],
    });
    assert.equal(doc.pei_publicado, undefined);
    assert.equal(doc.unidade_ri, undefined);
    assert.equal(doc.centro_linguistico, undefined);
    assert.equal(doc.ppgs_nota_5, 1);
    assert.equal(doc.ppgs_nota_7, 1);
  });

  it('mistura: só o que era false vem respondido', () => {
    const doc = registroDe({
      sigla: 'UnB',
      infraestrutura: { pei: true, unidade_ri: false, capacitacao_linguistica: true },
      ppgs: [],
    });
    assert.equal(doc.unidade_ri, 'nao');
    assert.equal(doc.pei_publicado, undefined);
    assert.equal(doc.centro_linguistico, undefined);
  });

  it('diagnóstico sem infraestrutura não inventa nada', () => {
    const doc = registroDe({ sigla: 'UFMS' });
    assert.deepEqual(Object.keys(doc).sort(), ['ano', 'ies']);
  });
});

describe('o id do documento é estável', () => {
  it('a sigla vira id em caixa alta, sem acento', () => {
    assert.equal(idDaSigla('UFG'), 'UFG');
    assert.equal(idDaSigla('ufg'), 'UFG');
    assert.equal(idDaSigla(' Unesp '), 'UNESP');
  });

  it('espaço e pontuação viram hífen, sem sobrar nas pontas', () => {
    assert.equal(idDaSigla('IF Goiano'), 'IF-GOIANO');
    assert.equal(idDaSigla('--UFG--'), 'UFG');
  });

  it('sigla vazia não gera id — e a IES é pulada', () => {
    // Sem id não há documento: criar `-2025` daria um registro órfão que
    // ninguém liga a IES nenhuma.
    for (const v of ['', '   ', null, undefined, '###']) {
      assert.equal(idDaSigla(v), '');
    }
  });
});
