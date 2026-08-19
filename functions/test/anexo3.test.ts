/**
 * A taxonomia do Anexo III existe em dois lugares — e este teste é o que
 * impede que sejam duas taxonomias.
 *
 * `public/redes/assets/dimensoes-taxonomia.js` desenha as sete telas de
 * dimensão; `functions/src/lib/anexo3.ts` decide o que o aviso semanal cobra.
 * Se um bloco novo entra só no primeiro, o e-mail deixa de cobrar exatamente o
 * cadastro recém-criado — em silêncio, e para sempre, porque nada quebra.
 *
 * Aqui o arquivo do frontend é lido do disco e executado num sandbox com um
 * `window` de mentira, que é tudo de que ele precisa: é um IIFE clássico que
 * escreve `window.CGT_DIMENSOES`. Depois as duas listas são comparadas item a
 * item. Divergir quebra o build, e não a produção.
 *
 * Roda sem emulador — é leitura de arquivo e comparação.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vm from 'node:vm';
import {
  DIMENSOES_ANEXO3, caminhoDaDimensao, tipoRegistro, blocoCasa,
} from '../src/lib/anexo3';

/**
 * A raiz do repositório, subindo até achar `firebase.json`.
 *
 * Nem `process.cwd()` nem `__dirname` servem sozinhos: o teste roda compilado
 * em `lib/test/`, e o `npm test` pode ser chamado da raiz ou de `functions/`.
 */
function raizDoRepo(): string {
  let dir = __dirname;
  for (let i = 0; i < 8; i++) {
    if (fs.existsSync(path.join(dir, 'firebase.json'))) return dir;
    const acima = path.dirname(dir);
    if (acima === dir) break;
    dir = acima;
  }
  throw new Error('firebase.json nao encontrado acima de ' + __dirname);
}

interface BlocoFront { colecao: string; filtro?: { campo: string; valor: string } }
interface DimFront { num: number; slug: string; nome: string; blocos: BlocoFront[] }

/** Executa o arquivo do frontend e devolve o `window` que ele montou. */
function janelaDoFrontend(): Record<string, unknown> {
  const arquivo = path.join(
    raizDoRepo(), 'public', 'redes', 'assets', 'dimensoes-taxonomia.js');
  const fonte = fs.readFileSync(arquivo, 'utf8');
  const janela: Record<string, unknown> = {};
  const ctx: Record<string, unknown> = { window: janela };
  vm.createContext(ctx);
  vm.runInContext(fonte, ctx);
  return janela;
}

/** Executa a taxonomia do frontend e devolve `window.CGT_DIMENSOES`. */
function taxonomiaDoFrontend(): DimFront[] {
  const janela = janelaDoFrontend();
  const dims = janela.CGT_DIMENSOES as DimFront[] | undefined;
  assert.ok(Array.isArray(dims), 'o arquivo do frontend nao definiu window.CGT_DIMENSOES');
  // Volta e meia por JSON, e não por gosto: o `vm` cria outro realm, e o array
  // que sai de lá tem OUTRO `Array.prototype`. `deepStrictEqual` compara
  // protótipo, então listas idênticas na tela falhavam com "actual" e
  // "expected" impressos iguais — meia hora de depuração para quem confiasse
  // na mensagem. O round-trip traz tudo para este realm, como objeto simples.
  return JSON.parse(JSON.stringify(dims)) as DimFront[];
}

/** Só o que o backend copia: o resto do bloco é apresentação. */
function blocosComparaveis(blocos: BlocoFront[]) {
  return blocos.map((b) => ({
    colecao: b.colecao,
    filtro: b.filtro ? { campo: b.filtro.campo, valor: b.filtro.valor } : undefined,
  }));
}

describe('anexo3 — a cópia do servidor não pode divergir do frontend', () => {
  const front = taxonomiaDoFrontend();

  it('as sete dimensões estão nos dois lados, na mesma ordem', () => {
    assert.equal(front.length, 7, 'o Anexo III tem sete dimensões');
    assert.equal(
      DIMENSOES_ANEXO3.length, front.length,
      'o backend perdeu ou ganhou uma dimensão em relação ao frontend',
    );
    assert.deepEqual(
      DIMENSOES_ANEXO3.map((d) => d.num),
      front.map((d) => d.num),
    );
  });

  it('num, slug e nome são os mesmos', () => {
    for (let i = 0; i < front.length; i++) {
      const f = front[i];
      const b = DIMENSOES_ANEXO3[i];
      assert.equal(b.num, f.num, `dimensão ${i}: num divergiu`);
      assert.equal(b.slug, f.slug, `dimensão ${f.num}: slug divergiu`);
      assert.equal(b.nome, f.nome, `dimensão ${f.num}: nome divergiu`);
    }
  });

  it('cada dimensão cobra exatamente as coleções que a tela mostra', () => {
    for (let i = 0; i < front.length; i++) {
      const f = front[i];
      const b = DIMENSOES_ANEXO3[i];
      assert.deepEqual(
        blocosComparaveis(b.blocos),
        blocosComparaveis(f.blocos),
        `dimensão ${f.num} (${f.slug}): os blocos divergiram — um cadastro que ` +
        'a tela mostra deixaria de ser cobrado pelo aviso, ou o contrário',
      );
    }
  });

  it('a coleção polimórfica continua separada por filtro entre a D3 e a D4', () => {
    // `curriculo_internacional` guarda disciplina, curso e evento. Sem filtro,
    // "a Dimensão 4 tem registro?" responderia sim por causa de uma disciplina.
    const d3 = DIMENSOES_ANEXO3.find((d) => d.num === 3)!;
    const d4 = DIMENSOES_ANEXO3.find((d) => d.num === 4)!;
    for (const bloco of [...d3.blocos, ...d4.blocos]) {
      if (bloco.colecao !== 'curriculo_internacional') continue;
      assert.ok(
        bloco.filtro && bloco.filtro.campo === 'registro' && bloco.filtro.valor,
        'bloco de curriculo_internacional sem filtro de registro',
      );
    }
    // A D4 tem DUAS variantes: o evento no campus e o acolhimento de
    // estrangeiros. O Anexo II lista as duas na mesma frase — "seminarios,
    // congressos, conferencias, reunioes das redes, aulas magnas, coloquios,
    // ACOLHIMENTO DE ESTRANGEIROS" —, e o acolhimento nao e' evento: um
    // programa de moradia tem periodo e gente atendida, nao data de um dia e
    // publico estimado.
    //
    // A lista e' fixada aqui de proposito. Nao e' burocracia: e' o que faz
    // acrescentar variante ser uma decisao, e nao um efeito colateral — quem
    // puser uma terceira tem de vir dizer aqui por que ela existe.
    // So' os blocos da colecao polimorfica. A D4 tem tambem
    // `presencas_internacionais`, que e' colecao propria e nao precisa de
    // filtro — mapear TODOS os blocos poria um `undefined` na lista e o
    // deepEqual quebraria por um motivo que nao e' o que este caso vigia.
    const valores4 = d4.blocos
      .filter((b) => b.colecao === 'curriculo_internacional')
      .map((b) => b.filtro?.valor);
    assert.deepEqual(valores4, ['evento', 'acolhimento'],
      'a D4 e a dos eventos no campus e do acolhimento de estrangeiros');
    assert.equal(new Set(valores4).size, valores4.length,
      'duas vezes o mesmo registro na D4 contaria o dobro');
  });

  it('o caminho da dimensão leva à tela com o slug, e não à tela sem dimensão', () => {
    for (const d of DIMENSOES_ANEXO3) {
      assert.equal(caminhoDaDimensao(d), `dimensao/${d.slug}`);
      assert.ok(/^dimensao\/[a-z0-9-]+$/.test(caminhoDaDimensao(d)));
    }
  });
});

/**
 * A segunda cópia dentro da cópia.
 *
 * `registro` é opcional: sem ele a variante é inferida pelo formato, para que
 * seed e importação não sumam da tela. Se o servidor inferir diferente, um
 * evento importado sem o campo aparece no módulo Currículo, conta no indicador
 * da Dimensão 4 e ainda assim é cobrado pelo e-mail como "nada cadastrado" —
 * e quem recebe os dois vê a contradição sem ter como explicá-la.
 */
describe('tipoRegistro — a inferência não pode divergir do frontend', () => {
  const janela = janelaDoFrontend();
  const doFront = janela.CGT_TIPO_REGISTRO as (d: unknown) => string;
  const casaNoFront = janela.CGT_BLOCO_CASA as
    (d: unknown, f?: { campo: string; valor: string }) => boolean;

  // Um caso por ramo da heurística, mais as bordas que separam um ramo do
  // seguinte — a ordem dos `if` é parte do contrato: um documento com `ppgs` E
  // `ppg` é `ies`, e não `disciplina`.
  const CASOS: Array<[string, Record<string, unknown>]> = [
    ['campo explícito manda', { registro: 'evento', ppg: 'PPGX' }],
    ['campo com espaço e caixa', { registro: '  Disciplina ' }],
    ['ppgs array vira ies', { ppgs: ['PPGA', 'PPGB'] }],
    ['ppgs vazio ainda é ies', { ppgs: [] }],
    ['ppg vira disciplina', { ppg: 'PPGA' }],
    ['discentes zero vira disciplina', { discentes_matriculados: 0 }],
    ['publico_estimado vira evento', { publico_estimado: 300 }],
    ['publico zero ainda é evento', { publico_estimado: 0 }],
    ['data_inicio vira evento', { data_inicio: '2026-05-10' }],
    ['vagas vira curso', { vagas: 30 }],
    ['publico_alvo vira curso', { publico_alvo: 'discentes' }],
    ['documento sem pista nenhuma', { titulo: 'algo' }],
    ['documento vazio', {}],
    ['registro nulo cai na inferência', { registro: null, vagas: 10 }],
    ['registro vazio cai na inferência', { registro: '', ppg: 'PPGA' }],
    ['ppgs vence ppg', { ppgs: ['A'], ppg: 'B' }],
    ['ppg vence publico_estimado', { ppg: 'A', publico_estimado: 9 }],
    ['publico_estimado vence vagas', { publico_estimado: 9, vagas: 3 }],
  ];

  for (const [nome, doc] of CASOS) {
    it(nome, () => {
      assert.equal(
        tipoRegistro(doc), doFront(doc),
        `divergiu para ${JSON.stringify(doc)}`,
      );
    });
  }

  it('null e undefined não quebram nenhum dos dois', () => {
    assert.equal(tipoRegistro(null), doFront(null));
    assert.equal(tipoRegistro(undefined), doFront(undefined));
  });

  it('blocoCasa concorda com o frontend nos filtros que a taxonomia usa', () => {
    const filtros = DIMENSOES_ANEXO3
      .flatMap((d) => d.blocos)
      .map((b) => b.filtro)
      .filter((f): f is { campo: string; valor: string } => !!f);
    assert.ok(filtros.length >= 3, 'a taxonomia deveria ter os filtros da D3 e da D4');

    for (const f of filtros) {
      for (const [, doc] of CASOS) {
        assert.equal(
          blocoCasa(doc, f), casaNoFront(doc, f),
          `divergiu em ${f.campo}=${f.valor} para ${JSON.stringify(doc)}`,
        );
      }
    }
  });

  it('sem filtro, tudo cabe — nos dois lados', () => {
    assert.equal(blocoCasa({}, undefined), true);
    assert.equal(casaNoFront({}, undefined), true);
  });

  it('um evento SEM `registro` cabe no bloco da Dimensão 4', () => {
    // É o caso que motivou tudo isto: com `where('registro','==','evento')` o
    // servidor não o encontraria, e cobraria a D4 de uma rede que a tem.
    const d4 = DIMENSOES_ANEXO3.find((d) => d.num === 4)!;
    const evento = { publico_estimado: 300, data_inicio: '2026-05-10' };
    assert.ok(d4.blocos.some((b) => blocoCasa(evento, b.filtro)));
  });
});
