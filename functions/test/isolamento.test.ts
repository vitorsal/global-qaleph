/**
 * Isolamento entre redes — estar logado nao e' estar dentro.
 *
 * A causa de todos os cenarios aqui e' a mesma: regra do Firestore e' OR, nao
 * hierarquia. Restricao no documento pai NAO desce para a subcolecao, e um
 * `match` especifico mais permissivo NAO e' estreitado pelo generico — a ordem
 * no arquivo nao muda nada. `gestores`, `temas` e `projetos` tem regra propria,
 * e sao justamente as tres subcolecoes que dizem quem manda em cada rede.
 *
 * Cada teste afirma o comportamento CORRETO: quem nao tem vinculo nao tem
 * caminho ate o dado, e quem tem continua passando. Sao os dois lados de
 * proposito — fechar o acesso indevido sem derrubar o legitimo.
 *
 * Ninguem no elenco e' admin: `isBossOrAdmin()` seria uma porta legitima para
 * tudo isto, e um admin no teste esconderia o buraco.
 *
 * NOTA DA SEPARACAO DO PRODUTO. Este arquivo cobria tambem `tickets`,
 * `tickets_archive` e `prestacoes_contas` — o sistema de atendimento da UFG,
 * que nao veio para este repositorio e cujas regras nao existem aqui. Aqueles
 * blocos saíram: sem os `match` correspondentes eles falhavam com "No matching
 * allow statements", que e' a resposta certa do Firestore e a errada para um
 * teste. Eles continuam valendo no repositorio da UFG.
 *
 * Runner: node:test (Node 22 builtin). Executar via:
 *   npm run test:isolamento:emulator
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
import { doc, getDoc, setDoc } from 'firebase/firestore';

const PROJECT_ID = 'demo-capes-global';

// A CWD de `npm run test:*` e' a raiz de functions/, entao subimos UM nivel
// ate a raiz do repo, onde as regras moram.
const FIRESTORE_RULES = readFileSync(
  resolve(process.cwd(), '..', 'firestore.rules'),
  'utf8',
);

let testEnv: RulesTestEnvironment;

// ── Elenco ──────────────────────────────────────────────────────────────
const MARA = { uid: 'uid_mara', email: 'mara@exemplo.br' };   // membro ativo da rede
const BRUNO = { uid: 'uid_bruno', email: 'bruno@exemplo.br' }; // logado, sem vinculo

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: FIRESTORE_RULES,
      host: '127.0.0.1',
      port: 8080,
    },
  });
});

after(async () => {
  await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();

  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();

    // Rede GAIA: Mara e' membro ativo, Bruno nao tem vinculo nenhum.
    //
    // Nao ha doc em `usuarios/{uid}` para ninguem: `membroLegado()` le de la,
    // e a ausencia e' o que se quer testar — o vinculo que vale e'
    // `redes/{rede}/membros/{uid}.ativo`.
    await setDoc(doc(db, 'redes', 'gaia'), { nome: 'Rede GAIA', sigla: 'GAIA' });
    await setDoc(doc(db, 'redes', 'gaia', 'membros', MARA.uid), {
      papel: 'comite_gestor', ativo: true,
    });
    await setDoc(doc(db, 'redes', 'gaia', 'gestores', 'g1'), { nome: 'Coordenacao GAIA' });
    await setDoc(doc(db, 'redes', 'gaia', 'temas', 't1'), { nome: 'Saude Unica' });
    await setDoc(doc(db, 'redes', 'gaia', 'projetos', 'p1'), { titulo: 'Plano de acao 2026' });
  });
});

function como(quem: { uid: string; email: string }) {
  return testEnv.authenticatedContext(quem.uid, { email: quem.email }).firestore();
}

describe('redes — subcolecoes exigem vinculo, nao so login', () => {
  it('autenticado sem vinculo NAO le os gestores da rede', async () => {
    await assertFails(getDoc(doc(como(BRUNO), 'redes', 'gaia', 'gestores', 'g1')));
  });

  it('autenticado sem vinculo NAO le os temas da rede', async () => {
    await assertFails(getDoc(doc(como(BRUNO), 'redes', 'gaia', 'temas', 't1')));
  });

  it('autenticado sem vinculo NAO le os projetos da rede', async () => {
    await assertFails(getDoc(doc(como(BRUNO), 'redes', 'gaia', 'projetos', 'p1')));
  });

  it('membro ativo da rede continua lendo os gestores', async () => {
    await assertSucceeds(getDoc(doc(como(MARA), 'redes', 'gaia', 'gestores', 'g1')));
  });

  it('membro ativo da rede continua lendo os temas', async () => {
    await assertSucceeds(getDoc(doc(como(MARA), 'redes', 'gaia', 'temas', 't1')));
  });

  it('membro ativo da rede continua lendo os projetos', async () => {
    await assertSucceeds(getDoc(doc(como(MARA), 'redes', 'gaia', 'projetos', 'p1')));
  });
});
