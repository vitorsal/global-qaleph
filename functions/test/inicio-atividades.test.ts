/**
 * O prazo de 60 dias para iniciar as atividades da Rede — Edital 13/2025, 25.3.
 *
 * O texto, na íntegra:
 *
 *   "O prazo de início das atividades da Rede é de até 60 (sessenta) dias, a
 *    contar da data de assinatura e envio do Termo de Outorga pelo Comitê
 *    Gestor, cuja comprovação se dará pelo envio de cópia da ata da primeira
 *    reunião do Comitê Gestor. Caso não ocorra o envio, a liberação dos
 *    recursos poderá ser suspensa."
 *
 * O cabeçalho de `instrumentos.js` sempre disse que a data de assinatura é o
 * marco desse prazo. Nada no sistema o contava: a tela vigiava a vigência dos
 * termos e ignorava o único relógio que pode suspender o dinheiro da Rede.
 *
 * Três precisões que o edital exige, e que são o que estes casos seguram:
 *
 *   1. O MARCO É O TERMO DE OUTORGA DA REDE. Adesão de IES e outorga de
 *      bolsista têm outro papel, e tomar a data de qualquer termo assinado
 *      daria um prazo que não é o do edital — às vezes mais curto, às vezes
 *      mais longo, sempre errado.
 *   2. COMPROVA O ENVIO, NÃO A REUNIÃO. Uma ata guardada na gaveta não
 *      comprova nada. A versão anterior da tela dava por resolvido quem apenas
 *      marcasse a reunião como primeira.
 *   3. A REUNIÃO É DO COMITÊ GESTOR. Primeira reunião de coordenação de tema
 *      não inicia a Rede.
 *
 *   npx tsx --test test/inicio-atividades.test.ts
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

type Termo = { tipo?: string; data_assinatura?: string };
type Reuniao = { instancia?: string; primeira_reuniao?: boolean; data_envio_capes?: string };
type Achado = {
  estado: string; assinatura?: Date; limite?: Date; envio?: Date;
  dentro?: boolean; dias?: number | null;
};

/** Roda a regra com um "hoje" fixo, para o teste não depender do relógio. */
let regra: (termos: Termo[], reunioes: Reuniao[], hoje: string) => Achado;

before(() => {
  // `prazoDoInicio`, `paraData` e `diasAte` são internas ao IIFE de
  // `instrumentos.js`. Fatiadas do fonte e avaliadas, como em
  // `periodo-registro` e `orcamento-manchete` — em vez de exportá-las só para
  // o teste, o que mudaria o arquivo por causa da prova.
  const fonte = fs.readFileSync(
    path.join(raiz(), 'public', 'redes', 'instrumentos', 'instrumentos.js'), 'utf8');

  const fatia = (nome: string) => {
    const i = fonte.indexOf('    function ' + nome + '(');
    assert.ok(i > 0, `${nome} não encontrada em instrumentos.js`);
    const j = fonte.indexOf('\n    }', i);
    return fonte.slice(i, j + 6);
  };

  const mDias = /const DIAS_PARA_INICIAR = (\d+);/.exec(fonte);
  assert.ok(mDias, 'DIAS_PARA_INICIAR não encontrado');
  assert.equal(Number(mDias![1]), 60, 'o edital diz 60 dias, no item 25.3');

  const ctx: Record<string, unknown> = { estado: { dados: {} }, AGORA: 0 };
  vm.createContext(ctx);
  vm.runInContext(
    [
      'const DIAS_PARA_INICIAR = ' + mDias![1] + ';',
      fatia('paraData'),
      // `diasAte` usa Date.now(); aqui ele vira AGORA, para o caso de borda
      // "venceu hoje" não depender da hora em que a suíte roda.
      'function diasAte(d) { return d ? Math.round((d.getTime() - AGORA) / 86400000) : null; }',
      fatia('prazoDoInicio'),
    ].join('\n'), ctx);

  const bruta = vm.runInContext('prazoDoInicio', ctx) as () => Achado;
  regra = (termos, reunioes, hoje) => {
    (ctx.estado as { dados: unknown }).dados = { termos, reunioes };
    ctx.AGORA = Date.parse(hoje + 'T00:00:00Z');
    const r = bruta();
    return { ...r };
  };
});

const OUTORGA = (data: string): Termo[] => [{ tipo: 'outorga_rede', data_assinatura: data }];
const CG = (extra: Partial<Reuniao> = {}): Reuniao[] =>
  [{ instancia: 'comite_gestor', primeira_reuniao: true, ...extra }];
const iso = (d?: Date) => (d ? d.toISOString().slice(0, 10) : null);

describe('sem Termo de Outorga da Rede não há prazo correndo', () => {
  it('nenhum termo: estado próprio, e não pendência', () => {
    // Cobrar aqui seria cobrar o que não venceu — a Rede que ainda não assinou
    // não tem relógio andando, e um alarme nesse estado some com a diferença
    // entre ela e a que passou dos 60 dias.
    assert.equal(regra([], [], '2026-08-19').estado, 'sem_termo');
  });

  it('termo de OUTRO tipo não serve de marco', () => {
    for (const tipo of ['adesao_coordenadora', 'adesao_associada',
                        'outorga_projeto', 'outorga_bolsista_exterior']) {
      const r = regra([{ tipo, data_assinatura: '2026-01-10' }], [], '2026-08-19');
      assert.equal(r.estado, 'sem_termo', `${tipo} não é o marco do 25.3`);
    }
  });

  it('outorga da rede sem data de assinatura não vira marco', () => {
    assert.equal(regra([{ tipo: 'outorga_rede' }], [], '2026-08-19').estado, 'sem_termo');
    assert.equal(
      regra([{ tipo: 'outorga_rede', data_assinatura: '10/01/2026' }], [], '2026-08-19').estado,
      'sem_termo', 'dd/mm/aaaa não é o formato gravado');
  });
});

describe('a contagem dos 60 dias', () => {
  it('o limite é a assinatura mais 60 dias', () => {
    assert.equal(iso(regra(OUTORGA('2026-07-20'), [], '2026-08-19').limite), '2026-09-18');
  });

  it('atravessa a virada do ano', () => {
    assert.equal(iso(regra(OUTORGA('2026-12-01'), [], '2026-12-05').limite), '2027-01-30');
  });

  it('conta o 29 de fevereiro do ano bissexto', () => {
    assert.equal(iso(regra(OUTORGA('2028-01-15'), [], '2028-02-01').limite), '2028-03-15');
  });

  it('havendo dois termos de outorga, vale o mais antigo', () => {
    // O prazo corre da assinatura, e a primeira é a que o iniciou. Pegar a
    // última daria mais fôlego do que o edital concede.
    const r = regra(
      [{ tipo: 'outorga_rede', data_assinatura: '2026-09-01' },
       { tipo: 'outorga_rede', data_assinatura: '2026-07-20' }], [], '2026-08-19');
    assert.equal(iso(r.limite), '2026-09-18');
  });
});

describe('o que comprova é o ENVIO da cópia da ata', () => {
  it('ata registrada e não enviada continua sendo pendência', () => {
    // A distinção que a tela não fazia: ela dava por resolvido quem apenas
    // marcasse a reunião como primeira.
    const r = regra(OUTORGA('2026-07-20'), CG(), '2026-08-19');
    assert.equal(r.estado, 'ata_sem_envio');
    assert.equal(r.dias, 30);
  });

  it('nenhuma reunião registrada', () => {
    assert.equal(regra(OUTORGA('2026-07-20'), [], '2026-08-19').estado, 'sem_ata');
  });

  it('enviada dentro do prazo: comprovado', () => {
    const r = regra(OUTORGA('2026-07-20'), CG({ data_envio_capes: '2026-08-10' }), '2026-08-19');
    assert.equal(r.estado, 'comprovado');
    assert.equal(r.dentro, true);
  });

  it('enviada no ÚLTIMO dia ainda vale', () => {
    // O prazo é "de até 60 dias": o sexagésimo dia é dentro dele.
    const r = regra(OUTORGA('2026-07-20'), CG({ data_envio_capes: '2026-09-18' }), '2026-10-01');
    assert.equal(r.dentro, true);
  });

  it('enviada um dia depois já é fora do prazo', () => {
    const r = regra(OUTORGA('2026-07-20'), CG({ data_envio_capes: '2026-09-19' }), '2026-10-01');
    assert.equal(r.estado, 'comprovado');
    assert.equal(r.dentro, false, 'comprovou, mas fora do prazo — e a tela tem de dizer isso');
  });
});

describe('a reunião é do Comitê Gestor', () => {
  it('primeira reunião de outra instância não inicia a Rede', () => {
    for (const instancia of ['coordenacao_tema', 'comite_administrativo']) {
      const r = regra(OUTORGA('2026-07-20'),
        [{ instancia, primeira_reuniao: true, data_envio_capes: '2026-08-10' }], '2026-08-19');
      assert.equal(r.estado, 'sem_ata', `${instancia} não comprova o início`);
    }
  });

  it('reunião do CG que não é a primeira também não serve', () => {
    const r = regra(OUTORGA('2026-07-20'),
      [{ instancia: 'comite_gestor', data_envio_capes: '2026-08-10' }], '2026-08-19');
    assert.equal(r.estado, 'sem_ata');
  });
});

describe('vencido não some da lista', () => {
  it('depois do prazo, os dias ficam negativos', () => {
    const r = regra(OUTORGA('2026-05-01'), [], '2026-08-19');
    assert.equal(iso(r.limite), '2026-06-30');
    assert.equal(r.dias, -50);
  });

  it('no dia do vencimento, zero — e ainda dá para enviar', () => {
    assert.equal(regra(OUTORGA('2026-07-20'), [], '2026-09-18').dias, 0);
  });
});
