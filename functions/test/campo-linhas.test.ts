/**
 * O repetidor de N colunas — o campo que os indicadores do plano de ação usam.
 *
 * `form-cadastro.js` tinha `pares`, um repetidor de duas colunas fixas
 * (instituição e país). Os indicadores da ação são sete colunas e duas
 * naturezas, e escrever a oitava variante de par à mão seria a mesma dupla de
 * `<input>` pela oitava vez. Daí o tipo `linhas`.
 *
 * Ele grava `object[]` dentro do documento da ação, e é ali que a regra dos
 * 80% das metas é medida — o que faz dele o campo mais consequente da tela e o
 * único que nasceu sem prova nenhuma. Três decisões carregam a peça:
 *
 *   1. A LINHA VAZIA NÃO VIRA REGISTRO. Quem clica em "acrescentar" e muda de
 *      ideia deixa uma linha em branco no fim. Gravá-la põe um indicador sem
 *      nome na ação — barra anônima na tela, linha vazia no relatório.
 *
 *   2. "ALGUMA COLUNA PREENCHIDA" NÃO BASTA para decidir isso. A coluna de
 *      natureza abre já escolhida (`padrao`), então a linha abandonada
 *      sobrevivia só por causa dela. Quem manda é a coluna que IDENTIFICA.
 *
 *   3. O `padrao` VALE SÓ NA LINHA NOVA. Numa linha que veio do banco o que
 *      está gravado manda — inclusive o vazio, que pode ter sido escolha.
 *
 *   npx tsx --test test/campo-linhas.test.ts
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

type Col = {
  nome: string; label?: string; tipo?: string; peso?: number;
  padrao?: string; identifica?: boolean; placeholder?: string;
  opcoes?: Array<string | { valor: string; label: string }>;
};
type Linha = Record<string, string | number | null>;

let linhaHTML: (c: { colunas: Col[]; rotuloMais?: string }, v: Linha | null) => string;
let linhaLida: (cols: Col[], lerBruto: (c: Col) => string) => Linha;
let linhaVale: (cols: Col[], o: Linha) => boolean;

before(() => {
  const fonte = fs.readFileSync(
    path.join(raiz(), 'public', 'redes', 'assets', 'form-cadastro.js'), 'utf8');

  const trecho = (assinatura: string) => {
    const i = fonte.indexOf(assinatura);
    assert.ok(i > 0, assinatura.trim() + ' não encontrada em form-cadastro.js');
    const j = fonte.indexOf('\n  }', i);
    return fonte.slice(i, j + 4);
  };

  // `esc` vem de `window.CGT` no arquivo real; aqui basta a mesma conversão.
  const ctx: Record<string, unknown> = {
    esc: (s: unknown) => (s === null || s === undefined ? '' : String(s).replace(
      /[&<>"']/g, (c) => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>
      )[c])),
  };
  vm.createContext(ctx);
  vm.runInContext(trecho('  function linhaLida('), ctx);
  vm.runInContext(trecho('  function linhaVale('), ctx);
  vm.runInContext(trecho('  function linhaHTML('), ctx);

  linhaLida = vm.runInContext('linhaLida', ctx) as typeof linhaLida;
  linhaVale = vm.runInContext('linhaVale', ctx) as typeof linhaVale;
  linhaHTML = vm.runInContext('linhaHTML', ctx) as typeof linhaHTML;
});

/** As sete colunas do indicador, como a tela de Plano de Ação as declara. */
const INDICADOR: Col[] = [
  { nome: 'nome', label: 'Indicador', peso: 2, identifica: true },
  { nome: 'natureza', label: 'Natureza', tipo: 'select', padrao: 'quantitativo',
    opcoes: [
      { valor: 'quantitativo', label: 'Quantitativo' },
      { valor: 'qualitativo', label: 'Qualitativo' },
    ] },
  { nome: 'unidade', label: 'Unidade' },
  { nome: 'situacao_atual', label: 'Situação atual' },
  { nome: 'meta_intermediaria', label: 'Meta intermediária' },
  { nome: 'meta_final', label: 'Meta final' },
  { nome: 'valor', label: 'Valor apurado', tipo: 'numero' },
];

/**
 * Lê uma linha a partir de um mapa coluna -> o que está digitado.
 *
 * O objeto nasce no contexto isolado, com outro `Object.prototype`, e
 * `deepEqual` estrito compara prototypes: sem a cópia, a comparação falha com
 * as duas estruturas idênticas — "same structure but not reference-equal".
 * Mesma armadilha de `distancia-meta` e `escopo-tela`.
 */
const ler = (cols: Col[], digitado: Record<string, string>): Linha =>
  Object.assign({}, linhaLida(cols, (c) => digitado[c.nome] ?? ''));

describe('a linha abandonada não vira indicador', () => {
  it('linha inteiramente em branco sai', () => {
    const o = ler(INDICADOR, {});
    assert.equal(linhaVale(INDICADOR, o), false);
  });

  it('linha com SÓ a natureza escolhida sai — e é o caso que o `padrao` cria', () => {
    // Este é o defeito que `identifica` conserta. Sem ele, a coluna que abre
    // preenchida sozinha segurava a linha, e a ação ganhava um indicador sem
    // nome que a tela desenha como barra anônima.
    const o = ler(INDICADOR, { natureza: 'quantitativo' });
    assert.equal(linhaVale(INDICADOR, o), false);
  });

  it('linha com só um zero no valor apurado também sai', () => {
    const o = ler(INDICADOR, { valor: '0' });
    assert.equal(o.valor, 0, 'o zero é lido como zero, não como vazio');
    assert.equal(linhaVale(INDICADOR, o), false);
  });

  it('mas basta o NOME para a linha valer', () => {
    const o = ler(INDICADOR, { nome: 'Artigos em coautoria' });
    assert.equal(linhaVale(INDICADOR, o), true);
  });

  it('e o nome só de espaços não conta', () => {
    const o = ler(INDICADOR, { nome: '   ' });
    assert.equal(o.nome, '');
    assert.equal(linhaVale(INDICADOR, o), false);
  });
});

describe('sem coluna que identifique, vale a regra do `pares`', () => {
  const PAR: Col[] = [{ nome: 'instituicao' }, { nome: 'pais' }];

  it('qualquer coluna preenchida segura a linha', () => {
    assert.equal(linhaVale(PAR, ler(PAR, { pais: 'Portugal' })), true);
    assert.equal(linhaVale(PAR, ler(PAR, { instituicao: 'U. Porto' })), true);
  });

  it('e nenhuma preenchida a derruba', () => {
    assert.equal(linhaVale(PAR, ler(PAR, {})), false);
  });
});

describe('a conversão de tipo da coluna', () => {
  it('coluna numérica vira número, e vazio vira null — não zero', () => {
    // `null` e `0` são coisas diferentes num indicador: um é "não apurado", o
    // outro é "apurado, e deu zero". Gravar zero no lugar de null faria a
    // faixa de metas dizer que o indicador foi medido.
    assert.equal(ler(INDICADOR, { valor: '42' }).valor, 42);
    assert.equal(ler(INDICADOR, { valor: '' }).valor, null);
    assert.equal(ler(INDICADOR, { valor: 'abc' }).valor, null);
  });

  it('vírgula decimal do teclado brasileiro é entendida', () => {
    assert.equal(ler(INDICADOR, { valor: '3,5' }).valor, 3.5);
  });

  it('coluna de texto continua texto, e é aparada nas pontas', () => {
    assert.equal(ler(INDICADOR, { meta_final: '  1.200  ' }).meta_final, '1.200');
  });
});

describe('o `padrao` da coluna', () => {
  it('vem escolhido na linha NOVA', () => {
    const html = linhaHTML({ colunas: INDICADOR }, null);
    assert.match(html, /<option value="quantitativo" selected>/);
  });

  it('NÃO sobrescreve o que veio do banco', () => {
    const html = linhaHTML({ colunas: INDICADOR },
      { nome: 'Política publicada', natureza: 'qualitativo' });
    assert.match(html, /<option value="qualitativo" selected>/);
    assert.doesNotMatch(html, /<option value="quantitativo" selected>/);
  });

  it('e um vazio gravado de propósito continua vazio', () => {
    // Linha que existe no banco com a natureza em branco: quem gravou pode ter
    // querido isso. O padrão é para linha nova, não para reescrever o passado.
    const html = linhaHTML({ colunas: INDICADOR }, { nome: 'X', natureza: '' });
    assert.doesNotMatch(html, /<option value="quantitativo" selected>/);
    assert.doesNotMatch(html, /<option value="qualitativo" selected>/);
  });
});

describe('o HTML da linha', () => {
  it('tem um controle por coluna, e o botão de tirar', () => {
    const html = linhaHTML({ colunas: INDICADOR }, null);
    for (const col of INDICADOR) {
      assert.ok(html.includes('data-col="' + col.nome + '"'),
        'faltou a coluna ' + col.nome);
    }
    assert.match(html, /data-linha-tirar/);
  });

  it('cada campo tem rótulo programático — a grade não alcança leitor de tela', () => {
    const html = linhaHTML({ colunas: INDICADOR }, null);
    assert.equal((html.match(/aria-label="/g) || []).length, INDICADOR.length + 1,
      'um por coluna, mais o do botão de tirar');
  });

  it('a coluna numérica sai como <input type="number">', () => {
    const html = linhaHTML({ colunas: INDICADOR }, null);
    assert.match(html, /<input type="number"[^>]*data-col="valor"/);
  });

  it('escapa o que veio do banco', () => {
    const html = linhaHTML({ colunas: INDICADOR }, { nome: 'A <b>&"' });
    assert.ok(html.includes('value="A &lt;b&gt;&amp;&quot;"'));
    assert.ok(!html.includes('<b>'), 'marcação vazou para o HTML');
  });
});

describe('ida e volta: o que se digita é o que se grava', () => {
  it('um indicador quantitativo completo', () => {
    const digitado = {
      nome: 'Artigos em coautoria internacional',
      natureza: 'quantitativo',
      unidade: 'artigos',
      situacao_atual: '9',
      meta_intermediaria: '20',
      meta_final: '45',
      valor: '9',
    };
    const o = ler(INDICADOR, digitado);
    assert.equal(linhaVale(INDICADOR, o), true);
    assert.deepEqual(o, {
      nome: 'Artigos em coautoria internacional',
      natureza: 'quantitativo',
      unidade: 'artigos',
      situacao_atual: '9',
      meta_intermediaria: '20',
      meta_final: '45',
      valor: 9,
    });
  });

  it('um indicador qualitativo, cuja meta é uma frase', () => {
    const o = ler(INDICADOR, {
      nome: 'Política de internacionalização',
      natureza: 'qualitativo',
      situacao_atual: 'em minuta',
      meta_intermediaria: 'em consulta pública',
      meta_final: 'publicada e vigente',
    });
    assert.equal(linhaVale(INDICADOR, o), true);
    assert.equal(o.meta_final, 'publicada e vigente');
    // Sem valor apurado: não há o que apurar num indicador que é uma frase.
    assert.equal(o.valor, null);
  });
});
