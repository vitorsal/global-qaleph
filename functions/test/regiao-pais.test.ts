/**
 * A região sai do país, e o BRICS é balde exclusivo.
 *
 * Era um `select` de sete ao lado do campo de país, e nada conferia se os dois
 * combinavam. Uma mobilidade para a China lançada como `asia` tirava um da
 * contagem do BRICS e punha um a mais na da Ásia — e o Anexo III 6.2.8 repete
 * "exceto países do BRICS" em cada continente justamente porque essa é a
 * confusão que ele quer evitar.
 *
 * Este teste guarda a tabela, não a função: `paises-regiao.json` é dado, e dado
 * escrito à mão envelhece calado. Um país que entre em `paises.json` e ninguém
 * classifique passaria a gravar mobilidade sem região, e ninguém veria.
 *
 *   npm run test:regiao
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';

function raiz(): string {
  let d = __dirname;
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(d, 'firebase.json'))) return d;
    d = path.dirname(d);
  }
  throw new Error('raiz do repositório não encontrada');
}

const DADOS = path.join(raiz(), 'public', 'assets', 'dados');
const ler = (f: string) => JSON.parse(fs.readFileSync(path.join(DADOS, f), 'utf8'));

const IBGE = ler('paises.json') as { paises: Array<{ iso3: string; nome: string }> };
const TAB = ler('paises-regiao.json') as {
  brics: string[];
  regioes: Record<string, string[]>;
};

/** iso3 -> região, com o BRICS sobrescrevendo o continente. */
function mapa(): Map<string, string> {
  const m = new Map<string, string>();
  for (const [reg, lista] of Object.entries(TAB.regioes)) {
    for (const iso of lista) m.set(iso, reg);
  }
  for (const iso of TAB.brics) m.set(iso, 'brics');
  return m;
}

const iso3De = (nome: string) => {
  const p = IBGE.paises.find(x => x.nome === nome);
  assert.ok(p, `país "${nome}" não está em paises.json`);
  return p!.iso3;
};
const regiaoDe = (nome: string) => mapa().get(iso3De(nome)) || null;

describe('a tabela cobre a lista do IBGE, inteira e sem sobra', () => {
  it('todo país do IBGE tem região', () => {
    const m = mapa();
    const semRegiao = IBGE.paises.filter(p => !m.has(p.iso3));
    assert.deepEqual(semRegiao.map(p => `${p.iso3} ${p.nome}`), [],
      'país sem região grava mobilidade sem região, e ninguém vê');
  });

  it('nenhum iso3 da tabela é inventado', () => {
    const doIbge = new Set(IBGE.paises.map(p => p.iso3));
    const fantasmas = [...mapa().keys()].filter(i => !doIbge.has(i));
    assert.deepEqual(fantasmas, [],
      'iso3 que não existe na lista do IBGE nunca vai casar com nada');
  });

  it('nenhum país aparece em duas regiões', () => {
    const visto = new Map<string, string>();
    const dobrados: string[] = [];
    for (const [reg, lista] of Object.entries(TAB.regioes)) {
      for (const iso of lista) {
        if (visto.has(iso)) dobrados.push(`${iso}: ${visto.get(iso)} e ${reg}`);
        visto.set(iso, reg);
      }
    }
    assert.deepEqual(dobrados, [], 'país em duas regiões conta duas vezes');
  });
});

describe('BRICS é exclusivo, não transversal', () => {
  // O Anexo III 6.2.8 diz "África — Exceto países do BRICS", e repete em cada
  // continente. Um país do bloco NÃO pode também estar no continente dele.
  it('nenhum país do BRICS aparece num continente', () => {
    const emRegiao: string[] = [];
    for (const [reg, lista] of Object.entries(TAB.regioes)) {
      for (const iso of TAB.brics) {
        if (lista.includes(iso)) emRegiao.push(`${iso} em ${reg}`);
      }
    }
    assert.deepEqual(emRegiao, [],
      'BRICS é balde exclusivo: cada continente exclui os países do bloco');
  });

  it('os cinco fundadores estão no bloco', () => {
    for (const nome of ['Brasil', 'Rússia (Federação Russa)', 'Índia', 'China', 'África do Sul']) {
      assert.equal(regiaoDe(nome), 'brics', `${nome} devia ser BRICS`);
    }
  });

  // Decisão de quem opera a Rede: a composição VIGENTE vale para todo o
  // período, inclusive antes da entrada de cada um. Onde o número for
  // impresso, o rodapé diz isso.
  it('os que entraram em 2024-2025 contam como BRICS', () => {
    for (const nome of ['Egito', 'Etiópia', 'Irã', 'Emirados Árabes Unidos',
                        'Arábia Saudita', 'Indonésia']) {
      assert.equal(regiaoDe(nome), 'brics', `${nome} devia ser BRICS`);
    }
  });

  it('a China não é Ásia, e a Rússia não é Europa', () => {
    assert.equal(regiaoDe('China'), 'brics');
    assert.equal(regiaoDe('Rússia (Federação Russa)'), 'brics');
  });
});

describe('as regras que o edital escreve', () => {
  // "Os dados referentes ao México deverão ser incluídos na seção América
  // Latina e Caribe." — Anexo III, 6.2.8, com todas as letras.
  it('o México é América Latina e Caribe, não América do Norte', () => {
    assert.equal(regiaoDe('México'), 'america_latina_caribe');
  });

  it('América do Norte fica com Canadá e Estados Unidos', () => {
    assert.deepEqual(TAB.regioes.america_norte.sort(), ['CAN', 'USA']);
  });
});

describe('amostra de cada região', () => {
  const casos: Array<[string, string]> = [
    ['Angola', 'africa'],
    ['Canadá', 'america_norte'],
    ['Argentina', 'america_latina_caribe'],
    ['Japão', 'asia'],
    ['Portugal', 'europa'],
    ['Austrália', 'oceania'],
  ];
  for (const [nome, esperado] of casos) {
    it(`${nome} → ${esperado}`, () => {
      assert.equal(regiaoDe(nome), esperado);
    });
  }
});
