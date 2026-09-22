/**
 * A tela e a regra têm de conceder a MESMA coisa.
 *
 * `firestore.rules` decide quem grava; `escopoDeEscrita` (public/redes/assets/
 * db.js) decide se o FORMULÁRIO aparece. As duas contas são escritas em
 * arquivos diferentes, em linguagens diferentes, e nada as obrigava a
 * concordar — a única ligação era um comentário pedindo que concordassem.
 *
 * Quando `temas` ganhou match próprio, elas divergiram na hora: a regra passou
 * a exigir o CA da IES COORDENADORA para criar e editar tema, e a tela
 * continuou perguntando `papel in [comite_administrativo, comite_gestor]`. O
 * CA de uma associada via "Editar tema", clicava, e levava permission-denied.
 * Botão que só produz erro é pior que botão ausente: o ausente ao menos não
 * promete.
 *
 * O mesmo valia para `projetos`, que tem match próprio desde antes e cuja
 * divergência ninguém tinha notado.
 *
 * Este arquivo trava as três coleções da tela de Plano de Ação. A coluna
 * "regra" abaixo foi lida à mão em `firestore.rules` — é ela que manda, e
 * quem mudar a regra tem de mudar aqui junto.
 *
 * Roda sem emulador: exercita a função do cliente, não o Firestore. As provas
 * de REGRA de verdade estão em `escopo.test.ts`, com emulador.
 *
 *   npx tsx --test test/escopo-tela.test.ts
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

type Sessao = Record<string, unknown>;

let podeGravarNoTema: (colecao: string, chave: string, tema: string) => boolean;
let escopoDeEscrita: (colecao: string, s: Sessao | null) => Record<string, string> | null;
let ctx: { estado: { sessao: Sessao | null } };

const TEMA = 'Saúde';
const OUTRO = 'Clima';

before(() => {
  const R = raiz();

  // `db.js` é uma IIFE que atribui em `window`. Avaliá-la num contexto de
  // mentira devolve a função de verdade — sem supor como ela foi escrita.
  const janela: Record<string, unknown> = {
    CGT_ROTAS: { rede: () => 'gaia' },
    location: { pathname: '/gaia/painel/' },
  };
  const ctxDb: Record<string, unknown> = { window: janela };
  vm.createContext(ctxDb);
  vm.runInContext(fs.readFileSync(path.join(R, 'public', 'redes', 'assets', 'db.js'), 'utf8'), ctxDb);
  const bruta = (janela.CGT as Record<string, unknown>).escopoDeEscrita as typeof escopoDeEscrita;
  assert.ok(typeof bruta === 'function', 'escopoDeEscrita não exportada por db.js');
  // O objeto nasce no contexto isolado, com OUTRO Object.prototype. `deepEqual`
  // estrito compara prototypes, e a comparação falharia com as duas chaves
  // iguais na tela — "same structure but not reference-equal". Copiado para o
  // realm do host, compara conteúdo. Mesma armadilha de `distancia-meta`.
  escopoDeEscrita = (colecao, s) => {
    const r = bruta(colecao, s);
    return r === null || r === undefined ? r : Object.assign({}, r);
  };

  // O portão da tela, extraído do fonte.
  const fonte = fs.readFileSync(
    path.join(R, 'public', 'redes', 'plano-acao', 'plano-acao.js'), 'utf8');
  const i = fonte.indexOf('    function podeGravarNoTema(');
  assert.ok(i > 0, 'podeGravarNoTema não encontrada em plano-acao.js');
  const j = fonte.indexOf('\n    }', i);

  ctx = { estado: { sessao: null } } as typeof ctx;
  (ctx as Record<string, unknown>).window = janela;
  vm.createContext(ctx);
  vm.runInContext(fonte.slice(i, j + 6), ctx);
  podeGravarNoTema = vm.runInContext('podeGravarNoTema', ctx) as typeof podeGravarNoTema;
});

const PAPEIS: Record<string, Sessao> = {
  'CA da coordenadora': { papel: 'comite_administrativo', ies_origem: 'UFG', coordenadora: true },
  'CA de associada':    { papel: 'comite_administrativo', ies_origem: 'UNIFESP', coordenadora: false },
  'Comitê Gestor':      { papel: 'comite_gestor', ies_origem: 'UNIFESP' },
  'Coord. deste tema':  { papel: 'coord_tema', tema_id: TEMA },
  'Coord. de outro':    { papel: 'coord_tema', tema_id: OUTRO },
  'Coord. de Projeto':  { papel: 'coord_projeto', projeto_id: 'p1', tema_id: TEMA },
  'técnico':            { papel: 'tecnico', ies_origem: 'UFG' },
  'leitor':             { papel: 'leitor', ies_origem: 'UFG' },
};

/** O nome do campo que carrega o tema em cada coleção. */
const CHAVE: Record<string, string> = { temas: 'nome', planos: 'tema', projetos: 'tema' };

/**
 * O que `firestore.rules` concede, transcrito à mão.
 *
 *   temas     `match /temas/{temaId}` — create e delete: `caDaCoordenadora`;
 *             update: `veTudoNaRede` OU coord_tema com casa(nome, tema_id).
 *   planos    match genérico; está em `escritaAdministrativa`, então
 *             `ehAdministrativo` (CA de QUALQUER IES, ou CG), mais a exceção
 *             de coord_tema em `podeEscreverNaFaixaRede` casando por `tema`.
 *   projetos  `match /projetos/{projetoId}` — `veTudoNaRede` OU coord_tema
 *             do tema.
 */
const REGRA: Record<string, Record<string, boolean>> = {
  temas: {
    'CA da coordenadora': true,  'CA de associada': false, 'Comitê Gestor': true,
    'Coord. deste tema': true,   'Coord. de outro': false,
    'Coord. de Projeto': false,  'técnico': false, 'leitor': false,
  },
  planos: {
    'CA da coordenadora': true,  'CA de associada': true,  'Comitê Gestor': true,
    'Coord. deste tema': true,   'Coord. de outro': false,
    'Coord. de Projeto': false,  'técnico': false, 'leitor': false,
  },
  projetos: {
    'CA da coordenadora': true,  'CA de associada': false, 'Comitê Gestor': true,
    'Coord. deste tema': true,   'Coord. de outro': false,
    'Coord. de Projeto': false,  'técnico': false, 'leitor': false,
  },
};

for (const colecao of Object.keys(REGRA)) {
  describe(`${colecao} — a tela concede o que a regra concede`, () => {
    for (const [rotulo, sessao] of Object.entries(PAPEIS)) {
      const esperado = REGRA[colecao][rotulo];
      it(`${rotulo}: ${esperado ? 'pode' : 'NÃO pode'}`, () => {
        ctx.estado.sessao = sessao;
        assert.equal(podeGravarNoTema(colecao, CHAVE[colecao], TEMA), esperado);
      });
    }
  });
}

describe('o recorte do Coord. de Tema é por tema, não por papel', () => {
  it('o mesmo coordenador pode no tema dele e não pode no outro', () => {
    ctx.estado.sessao = PAPEIS['Coord. deste tema'];
    assert.equal(podeGravarNoTema('planos', 'tema', TEMA), true);
    assert.equal(podeGravarNoTema('planos', 'tema', OUTRO), false);
  });

  it('e no próprio tema a chave é `nome`, não `tema`', () => {
    // Em `temas` o documento É o tema: a regra compara `resource.data.nome`.
    // Passar a chave errada aqui daria `undefined`, que o portão lê como
    // "sem recorte" — e o coordenador de um tema editaria todos.
    ctx.estado.sessao = PAPEIS['Coord. deste tema'];
    const escopo = escopoDeEscrita('temas', PAPEIS['Coord. deste tema']);
    assert.deepEqual(escopo, { nome: TEMA });
    assert.equal(podeGravarNoTema('temas', 'nome', OUTRO), false);
  });
});

describe('sem sessão a página pública não esconde nada', () => {
  // A tela de Plano de Ação abre sem login. Esconder os formulários ali
  // afirmaria falta de permissão onde não há sessão para julgar — e quem
  // gravar de verdade continua sendo aparado pela regra.
  for (const colecao of Object.keys(REGRA)) {
    it(colecao, () => {
      ctx.estado.sessao = null;
      assert.equal(podeGravarNoTema(colecao, CHAVE[colecao], TEMA), true);
    });
  }
});

describe('escopoDeEscrita carimba o que a regra exige do documento novo', () => {
  it('Coord. de Tema: a ação nasce com o tema dele', () => {
    assert.deepEqual(escopoDeEscrita('planos', PAPEIS['Coord. deste tema']), { tema: TEMA });
  });

  it('CA de associada: a ação nasce com a sigla dela', () => {
    // É o campo que responde "quantas ações cada IES tem" no relatório.
    assert.deepEqual(escopoDeEscrita('planos', PAPEIS['CA de associada']), { ies: 'UNIFESP' });
  });

  it('CA de associada NÃO recebe escopo em tema nem em projeto', () => {
    // Sem o desvio, ela receberia `{ ies: 'UNIFESP' }` nas três — e além de a
    // regra recusar, carimbaria uma sigla de IES num tema, que é da rede.
    assert.equal(escopoDeEscrita('temas', PAPEIS['CA de associada']), null);
    assert.equal(escopoDeEscrita('projetos', PAPEIS['CA de associada']), null);
  });

  it('quem responde pela rede grava sem carimbo', () => {
    assert.deepEqual(escopoDeEscrita('temas', PAPEIS['CA da coordenadora']), {});
    assert.deepEqual(escopoDeEscrita('temas', PAPEIS['Comitê Gestor']), {});
  });
});
