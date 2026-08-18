/**
 * O contador que da numero ao pedido.
 *
 * O codigo do pedido (`P00000000`, `P00000001`, …) e o ID do documento, e sai
 * de `redes/{rede}/contadores/pedidos`. O que esta sob prova aqui nao e o
 * formato — e o que acontece quando ele falha.
 *
 * Numero repetido NAO daria erro. O pedido e gravado com `{ merge: true }`,
 * entao um numero ja usado se fundiria ao pedido de outra pessoa, calado, e o
 * primeiro deixaria de existir sem que ninguem visse acontecer. Uma linha no
 * console do navegador — `setDoc(contador, { proximo: 1 })` — bastaria para
 * abrir essa porta.
 *
 * Por isso a regra so aceita a escrita se o valor SUBIR exatamente um. Os
 * casos negativos abaixo sao os quatro jeitos de tentar burla-la: voltar,
 * pular, repetir e apagar.
 *
 * Runner: node:test (Node 22 builtin). Executar via:
 *   npm run test:contador:emulator
 */

import { describe, it, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, deleteDoc, getDoc } from 'firebase/firestore';

const PROJECT_ID = 'demo-capes-contador';
const FIRESTORE_RULES = readFileSync(
  resolve(process.cwd(), '..', 'firestore.rules'),
  'utf8',
);

let testEnv: RulesTestEnvironment;

const REDE = 'redeteste';
const IES = 'UFG';
const CP = { uid: 'uid_cp' };        // coord_projeto — quem abre pedido
const FORA = { uid: 'uid_fora' };    // autenticado, sem vinculo nenhum

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules: FIRESTORE_RULES, host: '127.0.0.1', port: 8080 },
  });
});

after(async () => { await testEnv?.cleanup(); });

async function crua(db: any, caminho: string, dados: object) {
  const partes = caminho.split('/');
  return setDoc(doc(db, ...(partes as [string, ...string[]])), dados);
}

function como(u: { uid: string }) {
  return testEnv.authenticatedContext(u.uid).firestore();
}

const contador = (db: any) => doc(db, 'redes', REDE, 'contadores', 'pedidos');

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await crua(db, `redes/${REDE}`,
      { nome: 'Rede de teste', sigla: 'RT', ativa: true, ies_coordenadora: IES });
    await crua(db, `redes/${REDE}/membros/${CP.uid}`,
      { uid: CP.uid, papel: 'coord_projeto', projeto_id: 'proj1',
        tema_id: 'Saude', ies_origem: IES, ativo: true });
  });
});

describe('contador de pedidos', () => {
  it('nasce em 1 — porque o primeiro pedido leva o numero 0', async () => {
    const db = como(CP);
    await assertSucceeds(setDoc(contador(db), { proximo: 1 }));
  });

  it('nao nasce em outro valor: comecar em 500 e escolher o proprio codigo', async () => {
    const db = como(CP);
    await assertFails(setDoc(contador(db), { proximo: 500 }));
    await assertFails(setDoc(contador(db), { proximo: 0 }));
  });

  it('sobe de um, e so de um', async () => {
    const db = como(CP);
    await assertSucceeds(setDoc(contador(db), { proximo: 1 }));
    await assertSucceeds(updateDoc(contador(db), { proximo: 2 }));
    await assertSucceeds(updateDoc(contador(db), { proximo: 3 }));
    const lido = await getDoc(contador(db));
    if (lido.data()?.proximo !== 3) throw new Error('o contador tem de estar em 3');
  });

  it('NAO volta — e voltar e o ataque: o proximo pedido se fundiria a um existente',
    async () => {
      const db = como(CP);
      await assertSucceeds(setDoc(contador(db), { proximo: 1 }));
      await assertSucceeds(updateDoc(contador(db), { proximo: 2 }));
      await assertSucceeds(updateDoc(contador(db), { proximo: 3 }));
      await assertFails(updateDoc(contador(db), { proximo: 1 }));
      await assertFails(setDoc(contador(db), { proximo: 0 }));
    });

  it('NAO pula, NAO repete e NAO se apaga', async () => {
    const db = como(CP);
    await assertSucceeds(setDoc(contador(db), { proximo: 1 }));
    await assertFails(updateDoc(contador(db), { proximo: 9 }), );
    await assertFails(updateDoc(contador(db), { proximo: 1 }));
    // Apagar seria a volta ao zero por outro caminho: o documento sumido faz
    // o `create` valer de novo, e o `create` aceita 1.
    await assertFails(deleteDoc(contador(db)));
  });

  it('quem nao e da rede nao reserva numero', async () => {
    const db = como(FORA);
    await assertFails(setDoc(contador(db), { proximo: 1 }));
  });

  it('o generico nao anula a regra estreita', async () => {
    // `contadores` esta na exclusao do `allow write` do match generico. Sem
    // ela, esta escrita passaria pela regra ampla — que so pergunta escopo — e
    // a trava monotonica viraria enfeite. Regra no Firestore e OR.
    const db = como(CP);
    await assertSucceeds(setDoc(contador(db), { proximo: 1 }));
    await assertFails(setDoc(contador(db), { proximo: 42, tema: 'Saude', projeto_id: 'proj1' }));
  });
});

describe('rascunho: o autor apaga, e so ele', () => {
  // O rascunho vira pedido nascendo de novo com o numero por nome — id de
  // documento nao se renomeia. Sem este `delete`, o rascunho sobreviveria ao
  // envio e a pessoa veria o mesmo pedido duas vezes.
  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await crua(db, `redes/${REDE}/pedidos/RASC-meu`,
        { status: 'rascunho', criadoPor: CP.uid, projeto_id: 'proj1',
          tema: 'Saude', ies: IES, valor: 1000 });
      await crua(db, `redes/${REDE}/pedidos/RASC-de-outro`,
        { status: 'rascunho', criadoPor: 'uid_alguem', projeto_id: 'proj1',
          tema: 'Saude', ies: IES, valor: 1000 });
      await crua(db, `redes/${REDE}/pedidos/P00000000`,
        { status: 'enviado', criadoPor: CP.uid, projeto_id: 'proj1',
          tema: 'Saude', ies: IES, valor: 1000 });
      await crua(db, `redes/${REDE}/pedidos/P00000001`,
        { status: 'aprovado', criadoPor: CP.uid, projeto_id: 'proj1',
          tema: 'Saude', ies: IES, valor: 1000 });
    });
  });

  const ped = (db: any, id: string) => doc(db, 'redes', REDE, 'pedidos', id);

  it('apaga o proprio rascunho', async () => {
    await assertSucceeds(deleteDoc(ped(como(CP), 'RASC-meu')));
  });

  it('NAO apaga rascunho alheio', async () => {
    await assertFails(deleteDoc(ped(como(CP), 'RASC-de-outro')));
  });

  it('NAO apaga pedido enviado nem aprovado — a trava original continua de pe',
    async () => {
      // A excecao do rascunho existe por necessidade, e nao por conveniencia.
      // Pedido carrega anexo de prestacao de contas: apagar o documento
      // levaria o comprovante junto.
      await assertFails(deleteDoc(ped(como(CP), 'P00000000')));
      await assertFails(deleteDoc(ped(como(CP), 'P00000001')));
    });
});
