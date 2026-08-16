/**
 * O vínculo montado não pode conter `undefined` em campo nenhum.
 *
 * O Firestore recusa `undefined` — inclusive dentro de array — e o erro só
 * aparece na gravação, em produção, como "Unhandled error ... Cannot use
 * undefined as a Firestore value". Do lado de quem cadastra, chega apenas
 * "a rotina falhou no servidor".
 *
 * Foi o que aconteceu com a Coordenação de Projeto: é o único papel que
 * dispensa documento comprobatório, então `documento` chegava undefined e o
 * histórico levava a chave junto. Este teste cobre a classe inteira, não só
 * aquele campo: qualquer opcional que passe a viajar como undefined falha
 * aqui, antes de ir ao ar.
 *
 * Roda sem emulador — é função pura.
 *   npm run test:vinculo
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { montarVinculo, type Papel } from '../src/lib/membros';

/** Caminhos, em notação de ponto, de todo valor `undefined` na estrutura. */
function caminhosUndefined(v: unknown, caminho = ''): string[] {
  if (v === undefined) return [caminho || '(raiz)'];
  if (v === null || typeof v !== 'object') return [];
  if (Array.isArray(v)) {
    return v.flatMap((x, i) => caminhosUndefined(x, `${caminho}[${i}]`));
  }
  return Object.entries(v as Record<string, unknown>)
    .flatMap(([k, x]) => caminhosUndefined(x, caminho ? `${caminho}.${k}` : k));
}

const ator = { uid: 'uid_ator', nome: 'Ana' };

const CASOS: Array<[string, Parameters<typeof montarVinculo>[0]]> = [
  ['Coordenação de Projeto, sem documento', {
    uid: 'u1', nome: '', email: 'p@ufg.br', papel: 'coord_projeto' as Papel,
    projeto_id: 'proj1', tema_id: 'Saúde', ator,
  }],
  ['Coordenação de Tema, com documento', {
    uid: 'u2', nome: 'Fulana', email: 't@ufg.br', papel: 'coord_tema' as Papel,
    tema_id: 'Saúde', ator, documento: { tipo: 'ata_cg', arquivo: 'ata.pdf' },
  }],
  ['Comitê Administrativo, sem nenhum opcional', {
    uid: 'u3', nome: '', email: 'a@ufg.br', papel: 'comite_administrativo' as Papel, ator,
  }],
  ['Comitê Gestor, com IES e data', {
    uid: 'u4', nome: 'Beltrano', email: 'g@ufg.br', papel: 'comite_gestor' as Papel,
    ies_origem: 'UFG', data_inicio: '2026-04-01', ator,
  }],
];

describe('montarVinculo — nada viaja como undefined', () => {
  for (const [rotulo, params] of CASOS) {
    it(rotulo, () => {
      const achados = caminhosUndefined(montarVinculo(params));
      assert.deepEqual(achados, [],
        `undefined em: ${achados.join(', ')} — o Firestore recusaria a gravação`);
    });
  }

  it('o documento entra no historico quando existe', () => {
    const v = montarVinculo({
      uid: 'u', nome: 'N', email: 'x@ufg.br', papel: 'coord_tema' as Papel,
      tema_id: 'Saúde', ator, documento: { tipo: 'portaria', arquivo: 'p.pdf' },
    });
    assert.equal(v.historico[0].documento?.arquivo, 'p.pdf');
  });

  it('e a chave nem aparece quando nao existe', () => {
    const v = montarVinculo({
      uid: 'u', nome: '', email: 'x@ufg.br', papel: 'coord_projeto' as Papel,
      projeto_id: 'p1', ator,
    });
    assert.equal('documento' in v.historico[0], false);
  });
});
