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
import { DIMENSOES_ANEXO3, caminhoDaDimensao } from '../src/lib/anexo3';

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

/** Executa a taxonomia do frontend e devolve `window.CGT_DIMENSOES`. */
function taxonomiaDoFrontend(): DimFront[] {
  const arquivo = path.join(
    raizDoRepo(), 'public', 'redes', 'assets', 'dimensoes-taxonomia.js');
  const fonte = fs.readFileSync(arquivo, 'utf8');
  const janela: Record<string, unknown> = {};
  const ctx: Record<string, unknown> = { window: janela };
  vm.createContext(ctx);
  vm.runInContext(fonte, ctx);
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
    const valores4 = d4.blocos.map((b) => b.filtro?.valor);
    assert.deepEqual(valores4, ['evento'], 'a D4 é a dos eventos no campus');
  });

  it('o caminho da dimensão leva à tela com o slug, e não à tela sem dimensão', () => {
    for (const d of DIMENSOES_ANEXO3) {
      assert.equal(caminhoDaDimensao(d), `dimensao/${d.slug}`);
      assert.ok(/^dimensao\/[a-z0-9-]+$/.test(caminhoDaDimensao(d)));
    }
  });
});
