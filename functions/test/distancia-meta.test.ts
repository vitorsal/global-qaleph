/**
 * Distância até a meta: quais metas entram, e em que ordem.
 *
 * O cartão de tema mostra a média do progresso que os coordenadores digitaram
 * nas ações — autorrelato. A CAPES mede outra coisa: os indicadores de cada
 * ação, com valor, meta e unidade. A faixa resume a distância entre os dois.
 *
 * Três decisões carregam a peça, e são o que estes casos seguram:
 *
 *   1. META 0 NÃO É META. É o que a normalização produz para meta ausente ou
 *      não numérica. Tratá-la como válida daria divisão por zero e fração
 *      infinita — e a linha apareceria no topo da lista, como se fosse a mais
 *      distante de todas. Ela sai do denominador e é CONTADA à parte, senão o
 *      "4 de 15 metas atingidas" mente sobre quantas metas existem.
 *
 *   2. A ORDEM É POR FRAÇÃO, e não pelo buraco absoluto. É a única comparação
 *      possível entre unidades diferentes: 0 de 4 patentes está mais longe do
 *      que 9 de 45 artigos, ainda que 36 seja maior que 4. O empate desempata
 *      pelo buraco, depois pelo número do tema — ordem estável, senão a lista
 *      dança a cada leitura sem que nada tenha mudado.
 *
 *   3. O QUALITATIVO NÃO ENTRA. A meta dele é uma frase, não um número: não
 *      há fração a calcular. E ele também não conta como "ainda sem meta" —
 *      tem meta, ela é que não é numérica.
 *
 *   npx tsx --test test/distancia-meta.test.ts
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

type Ind = {
  nome: string; valor: number; meta: number;
  unidade?: string; natureza?: string;
};
type Tema = { id: string; numero: number | null; nome: string; indicadores: Ind[] };
type Plano = { id: string; tema: string; titulo: string; indicadores: Ind[] };
type Linha = { nome: string; razao: number; falta: number; temaNum: number | null };

let metasDaRede: (temas: Tema[]) => { linhas: Linha[]; semMeta: number };

/**
 * Duas funções entram no contexto, e não uma.
 *
 * O indicador saiu do tema e passou a morar na AÇÃO — é lá que o Sistema
 * Global o cadastra, e enquanto ficava solto no tema não se sabia qual
 * indicador media qual ação. `metasDaRede` chega aos indicadores por
 * `planosDoTema`, então extrair só ela daria ReferenceError.
 *
 * Os casos abaixo continuam escritos em termos de TEMA com indicadores: é a
 * regra de distância que eles seguram, e não o formato de armazenamento. O
 * construtor abaixo faz a ponte, pondo os indicadores de cada tema numa ação
 * dele.
 */
before(() => {
  const fonte = fs.readFileSync(
    path.join(raiz(), 'public', 'redes', 'plano-acao', 'plano-acao.js'), 'utf8');

  const trecho = (assinatura: string) => {
    const i = fonte.indexOf(assinatura);
    assert.ok(i > 0, assinatura.trim() + ' não encontrada em plano-acao.js');
    const j = fonte.indexOf('\n    }', i);
    return fonte.slice(i, j + 6);
  };

  const ctx: Record<string, unknown> = { estado: { temas: [], planos: [] } };
  vm.createContext(ctx);
  vm.runInContext(trecho('    function planosDoTema('), ctx);
  vm.runInContext(trecho('    function metasDaRede()'), ctx);
  const bruta = vm.runInContext('metasDaRede', ctx) as () => { linhas: Linha[]; semMeta: number };

  metasDaRede = (temas) => {
    const est = ctx.estado as { temas: unknown[]; planos: Plano[] };
    est.temas = temas.map(t => ({ id: t.id, numero: t.numero, nome: t.nome }));
    est.planos = temas.map((t, k) => ({
      id: 'acao' + k, tema: t.nome, titulo: 'Ação do tema ' + t.nome,
      indicadores: t.indicadores,
    }));
    const r = bruta();
    // O objeto nasce no contexto isolado: copiado para o do host, senão
    // `deepEqual` estrito compara prototypes em vez de conteúdo.
    return { linhas: [...r.linhas], semMeta: r.semMeta };
  };
});

const tema = (numero: number, nome: string, indicadores: Ind[]): Tema =>
  ({ id: 't' + numero, numero, nome, indicadores });

/** A mesma ordenação de `renderMetas`, para aferir só a regra de ordem. */
const ordenar = (linhas: Linha[]) => linhas.filter(m => m.falta > 0).sort((a, b) => {
  if (a.razao !== b.razao) return a.razao - b.razao;
  if (a.falta !== b.falta) return b.falta - a.falta;
  const na = a.temaNum === null ? Infinity : a.temaNum;
  const nb = b.temaNum === null ? Infinity : b.temaNum;
  if (na !== nb) return na - nb;
  return String(a.nome).localeCompare(String(b.nome), 'pt-BR');
});

describe('meta 0 sai do denominador e é contada à parte', () => {
  it('indicador sem meta não vira linha', () => {
    const r = metasDaRede([tema(1, 'Bioeconomia', [
      { nome: 'Com meta', valor: 2, meta: 10 },
      { nome: 'Sem meta', valor: 5, meta: 0 },
    ])]);
    assert.equal(r.linhas.length, 1);
    assert.equal(r.linhas[0].nome, 'Com meta');
  });

  it('e é contado, senão a fração mente sobre quantas metas existem', () => {
    const r = metasDaRede([tema(1, 'A', [
      { nome: 'i1', valor: 0, meta: 0 },
      { nome: 'i2', valor: 0, meta: 0 },
      { nome: 'i3', valor: 1, meta: 4 },
    ])]);
    assert.equal(r.semMeta, 2);
    assert.equal(r.linhas.length, 1);
  });

  it('meta negativa também não é meta', () => {
    const r = metasDaRede([tema(1, 'A', [{ nome: 'i', valor: 1, meta: -5 }])]);
    assert.equal(r.linhas.length, 0);
    assert.equal(r.semMeta, 1);
  });

  it('tema sem indicador nenhum não contribui com nada', () => {
    const r = metasDaRede([tema(1, 'A', []), tema(2, 'B', [])]);
    assert.deepEqual(r, { linhas: [], semMeta: 0 });
  });
});

describe('o indicador qualitativo fica fora dos dois lados da conta', () => {
  it('não vira linha: não há distância entre dois textos', () => {
    // A meta dele é uma frase ("política publicada e vigente"). Medir a
    // fração entre a situação atual e ela não é uma conta que exista.
    const r = metasDaRede([tema(1, 'A', [
      { nome: 'Política de internacionalização', valor: 0, meta: 0,
        natureza: 'qualitativo' },
      { nome: 'Artigos', valor: 2, meta: 10 },
    ])]);
    assert.deepEqual(r.linhas.map(m => m.nome), ['Artigos']);
  });

  it('e NÃO conta como "ainda sem meta"', () => {
    // Ele TEM meta — ela é que não é numérica. Somá-lo ao aviso mandaria
    // procurar um campo vazio que está preenchido.
    const r = metasDaRede([tema(1, 'A', [
      { nome: 'Política publicada', valor: 0, meta: 0, natureza: 'qualitativo' },
    ])]);
    assert.deepEqual(r, { linhas: [], semMeta: 0 });
  });
});

describe('a distância que falta', () => {
  it('valor acima da meta não vira falta negativa', () => {
    // Meta superada é meta atingida. "faltam -3" seria uma frase sem sentido,
    // e a linha ainda apareceria na lista de metas em aberto.
    const r = metasDaRede([tema(1, 'A', [{ nome: 'i', valor: 12, meta: 8 }])]);
    assert.equal(r.linhas[0].falta, 0);
  });

  it('valor exatamente na meta é atingida', () => {
    const r = metasDaRede([tema(1, 'A', [{ nome: 'i', valor: 6, meta: 6 }])]);
    assert.equal(r.linhas[0].falta, 0);
  });

  it('nada feito é a meta inteira', () => {
    const r = metasDaRede([tema(1, 'A', [{ nome: 'i', valor: 0, meta: 4 }])]);
    assert.equal(r.linhas[0].falta, 4);
    assert.equal(r.linhas[0].razao, 0);
  });
});

describe('a ordem é por fração, não pelo buraco', () => {
  it('0 de 4 vem antes de 9 de 45', () => {
    // 36 é maior que 4, mas 9/45 já andou 20% do caminho e 0/4 não saiu do
    // lugar. Ordenar pelo buraco absoluto poria o tema mais adiantado no topo.
    const r = metasDaRede([
      tema(3, 'Transição', [{ nome: 'Artigos', valor: 9, meta: 45 }]),
      tema(4, 'Saúde', [{ nome: 'Patentes', valor: 0, meta: 4 }]),
    ]);
    assert.deepEqual(ordenar(r.linhas).map(m => m.nome), ['Patentes', 'Artigos']);
  });

  it('empate em fração desempata pelo buraco maior', () => {
    // 9/45 e 2/10 são ambos 20%. O que exige mais trabalho vem primeiro.
    const r = metasDaRede([
      tema(5, 'Agricultura', [{ nome: 'Disciplinas', valor: 2, meta: 10 }]),
      tema(3, 'Transição', [{ nome: 'Artigos', valor: 9, meta: 45 }]),
    ]);
    assert.deepEqual(ordenar(r.linhas).map(m => m.nome), ['Artigos', 'Disciplinas']);
  });

  it('empate em fração e em buraco desempata pelo número do tema', () => {
    // Sem terceiro critério a ordem viria da varredura dos temas, que muda
    // quando alguém edita um tema — a lista dançaria sem nada ter mudado.
    const r = metasDaRede([
      tema(6, 'F', [{ nome: 'x', valor: 1, meta: 5 }]),
      tema(2, 'B', [{ nome: 'y', valor: 1, meta: 5 }]),
    ]);
    assert.deepEqual(ordenar(r.linhas).map(m => m.temaNum), [2, 6]);
  });

  it('tema sem número vai para o fim, e não para o começo', () => {
    const semNum: Tema = { id: 'tx', numero: null, nome: 'X',
      indicadores: [{ nome: 'z', valor: 1, meta: 5 }] };
    const r = metasDaRede([semNum, tema(4, 'D', [{ nome: 'w', valor: 1, meta: 5 }])]);
    assert.deepEqual(ordenar(r.linhas).map(m => m.temaNum), [4, null]);
  });

  it('metas atingidas não entram na lista de abertas', () => {
    const r = metasDaRede([tema(1, 'A', [
      { nome: 'feita', valor: 6, meta: 6 },
      { nome: 'aberta', valor: 1, meta: 6 },
    ])]);
    assert.equal(r.linhas.length, 2, 'as duas contam no denominador');
    assert.deepEqual(ordenar(r.linhas).map(m => m.nome), ['aberta']);
  });
});
