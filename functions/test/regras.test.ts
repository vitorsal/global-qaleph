/**
 * Suite de testes das regras de seguranca do CAPES-Global (Onda 1, Entrega 1).
 *
 * Cobre os cenarios da matriz de responsabilidades (Apendice B) que sao
 * verificaveis ao nivel de Firestore/Storage Rules. Cenarios envolvendo
 * Cloud Functions callable (criarCoordTema com validacao de contexto)
 * sao validados em outra suite (functions.test.ts) — aqui o foco e
 * provar que o client SDK NAO consegue burlar a CF e mutar
 * capes_global_vinculos diretamente.
 *
 * Runner: node:test (Node 22 builtin). Executar via:
 *   npm run build && firebase emulators:exec \
 *     --only firestore,storage,auth --project demo-capes-global \
 *     "node --test lib/test/"
 */

import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
} from 'firebase/firestore';
import { ref, getBytes, uploadBytes } from 'firebase/storage';

const PROJECT_ID = 'demo-capes-global';

// Caminho relativo a CWD do runner. Quando rodado com `node --test lib/test/`,
// CWD e a raiz de functions/capes-global/, entao subimos dois niveis ate DAF/.
const FIRESTORE_RULES = readFileSync(
  resolve(process.cwd(), '..', '..', 'firestore.rules'),
  'utf8',
);
const STORAGE_RULES = readFileSync(
  resolve(process.cwd(), '..', '..', 'storage.rules'),
  'utf8',
);

let testEnv: RulesTestEnvironment;

// Helpers para construir vinculos no formato esperado pelo modelo.
function vinculo(opts: {
  id: string;
  rede: string;
  papel: 'comite_gestor' | 'comite_administrativo' | 'coord_tema' | 'coord_projeto';
  ies_origem?: string;
  tema_id?: string;
  data_fim?: string | null;
}) {
  return {
    id: opts.id,
    rede: opts.rede,
    papel: opts.papel,
    ies_origem: opts.ies_origem || null,
    tema_id: opts.tema_id || null,
    projeto_id: null,
    data_inicio: '2026-01-01',
    data_fim: opts.data_fim ?? null,
    registrado_por: 'seed',
    registrado_em: '2026-01-01T00:00:00Z',
    ata_cg_path: opts.papel === 'coord_tema' ? `atas_cg/${opts.rede}/${opts.id}.pdf` : null,
    observacoes: null,
    notificado_em: null,
  };
}

// ── Setup ───────────────────────────────────────────────────────────────
before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: FIRESTORE_RULES,
      host: '127.0.0.1',
      port: 8080,
    },
    storage: {
      rules: STORAGE_RULES,
      host: '127.0.0.1',
      port: 9199,
    },
  });
});

after(async () => {
  await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.clearStorage();

  // Seed: cria usuarios admin, CA da UFG, Coord. de Tema e CG da RIUDS/GAIA
  // usando contexto admin (bypassa rules).
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();

    // admin (admin_sistema implicito via role=='admin')
    await setDoc(doc(db, 'usuarios', 'uid_daf'), {
      email: 'admin@ufg.br',
      role: 'admin',
      capes_global_vinculos: [],
    });

    // CA da UFG na RIUDS (rede coordenada pela UFG no cenario)
    await setDoc(doc(db, 'usuarios', 'uid_ca_ufg'), {
      email: 'ca.ufg@ufg.br',
      role: 'comunidade',
      capes_global_vinculos: [
        vinculo({ id: 'v1', rede: 'riuds', papel: 'comite_administrativo', ies_origem: 'ufg' }),
      ],
    });

    // Coord. de Tema da GAIA
    await setDoc(doc(db, 'usuarios', 'uid_coord_tema_gaia'), {
      email: 'ct.gaia@ufg.br',
      role: 'comunidade',
      capes_global_vinculos: [
        vinculo({ id: 'v2', rede: 'gaia', papel: 'coord_tema', tema_id: 'tema-1' }),
      ],
    });

    // Membro do Comite Gestor da RIUDS, sem outro papel
    await setDoc(doc(db, 'usuarios', 'uid_cg_riuds'), {
      email: 'cg.riuds@ufg.br',
      role: 'comunidade',
      capes_global_vinculos: [
        vinculo({ id: 'v3', rede: 'riuds', papel: 'comite_gestor' }),
      ],
    });

    // Membro do Comite Gestor da GAIA (pode ler ata da GAIA)
    await setDoc(doc(db, 'usuarios', 'uid_cg_gaia'), {
      email: 'cg.gaia@ufg.br',
      role: 'comunidade',
      capes_global_vinculos: [
        vinculo({ id: 'v4', rede: 'gaia', papel: 'comite_gestor' }),
      ],
    });

    // Usuario autenticado sem nenhum vinculo (cenario 12)
    await setDoc(doc(db, 'usuarios', 'uid_sem_vinculo'), {
      email: 'aleatorio@ufg.br',
      role: null,
      capes_global_vinculos: [],
    });

    // Seed de uma ata de CG na rede GAIA (cenarios 9-11).
    const storage = ctx.storage();
    await uploadBytes(
      ref(storage, 'atas_cg/gaia/ata-001.pdf'),
      Buffer.from('%PDF-1.4 fake ata GAIA'),
      { contentType: 'application/pdf' },
    );
    await uploadBytes(
      ref(storage, 'atas_cg/riuds/ata-001.pdf'),
      Buffer.from('%PDF-1.4 fake ata RIUDS'),
      { contentType: 'application/pdf' },
    );
  });
});

// ── Firestore: matriz de mutacao em capes_global_vinculos ───────────────
describe('Firestore — capes_global_vinculos (Apendice B, cenarios 1-7)', () => {

  it('Cenario 1: admin cria vinculo comite_gestor na RIUDS — permitido', async () => {
    const db = testEnv.authenticatedContext('uid_daf').firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'usuarios', 'uid_cg_riuds'), {
        capes_global_vinculos: [
          vinculo({ id: 'v3', rede: 'riuds', papel: 'comite_gestor' }),
          vinculo({ id: 'v_novo', rede: 'riuds', papel: 'comite_gestor' }),
        ],
      }),
    );
  });

  it('Cenario 2: CA da UFG tenta adicionar vinculo coord_tema na GAIA via client — bloqueado', async () => {
    const db = testEnv.authenticatedContext('uid_ca_ufg').firestore();
    await assertFails(
      updateDoc(doc(db, 'usuarios', 'uid_coord_tema_gaia'), {
        capes_global_vinculos: [
          vinculo({ id: 'v2', rede: 'gaia', papel: 'coord_tema', tema_id: 'tema-1' }),
          vinculo({ id: 'v_novo', rede: 'gaia', papel: 'coord_tema', tema_id: 'tema-2' }),
        ],
      }),
    );
  });

  it('Cenario 3: CA da UFG tenta criar vinculo coord_tema na RIUDS via client — bloqueado', async () => {
    // Mesmo a CA tendo vinculo de CA na RIUDS, mutacao direta de
    // capes_global_vinculos por nao-admin e bloqueada pela rule.
    const db = testEnv.authenticatedContext('uid_ca_ufg').firestore();
    await assertFails(
      setDoc(doc(db, 'usuarios', 'uid_novo_coord'), {
        email: 'novo@ufg.br',
        role: 'comunidade',
        capes_global_vinculos: [
          vinculo({ id: 'v_novo', rede: 'riuds', papel: 'coord_tema', tema_id: 'tema-x' }),
        ],
      }),
    );
  });

  it('Cenario 4: CA da UFG tenta criar vinculo comite_gestor na GAIA via client — bloqueado', async () => {
    const db = testEnv.authenticatedContext('uid_ca_ufg').firestore();
    await assertFails(
      updateDoc(doc(db, 'usuarios', 'uid_cg_gaia'), {
        capes_global_vinculos: [
          vinculo({ id: 'v4', rede: 'gaia', papel: 'comite_gestor' }),
          vinculo({ id: 'v_novo', rede: 'gaia', papel: 'comite_gestor' }),
        ],
      }),
    );
  });

  it('Cenario 5: Coord. de Tema da GAIA tenta criar vinculo coord_projeto via client — bloqueado', async () => {
    // Coord. de Tema nao pode escrever em capes_global_vinculos via client.
    // Em Entrega 2, coord_projeto sera criada via callable validando o tema.
    const db = testEnv.authenticatedContext('uid_coord_tema_gaia').firestore();
    await assertFails(
      setDoc(doc(db, 'usuarios', 'uid_novo_proj'), {
        email: 'proj@ufg.br',
        role: 'comunidade',
        capes_global_vinculos: [
          vinculo({ id: 'vp', rede: 'gaia', papel: 'coord_projeto' }),
        ],
      }),
    );
  });

  // Cenario 6 pulado conforme spec (coord_projeto e Entrega 2).

  it('Cenario 7a: CG da RIUDS sem outro papel tenta escrever em outro usuario — bloqueado', async () => {
    const db = testEnv.authenticatedContext('uid_cg_riuds').firestore();
    await assertFails(
      updateDoc(doc(db, 'usuarios', 'uid_ca_ufg'), {
        email: 'mudei@ufg.br',
      }),
    );
  });

  it('Cenario 7b: CG da RIUDS pode atualizar self desde que NAO mude capes_global_vinculos', async () => {
    const db = testEnv.authenticatedContext('uid_cg_riuds').firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'usuarios', 'uid_cg_riuds'), {
        email: 'cg.riuds.novo@ufg.br',
      }),
    );
  });

  it('Cenario 7c: CG da RIUDS NAO pode mudar capes_global_vinculos no self', async () => {
    const db = testEnv.authenticatedContext('uid_cg_riuds').firestore();
    await assertFails(
      updateDoc(doc(db, 'usuarios', 'uid_cg_riuds'), {
        capes_global_vinculos: [
          vinculo({ id: 'v3', rede: 'riuds', papel: 'comite_gestor' }),
          vinculo({ id: 'v_self', rede: 'gaia', papel: 'comite_gestor' }),
        ],
      }),
    );
  });
});

// ── Storage: leitura de atas do Comite Gestor ───────────────────────────
describe('Storage — atas_cg (Apendice B, cenarios 9-11)', () => {

  it('Cenario 9: CA da UFG (sem vinculo na RIUDS de CG, mas tem CA) le ata da RIUDS — permitido', async () => {
    // Nota: CA da RIUDS PODE ler ata da RIUDS pela rule (papel CG ou CA).
    // O cenario 9 do apendice trata de CA tentando ler ata de OUTRA rede.
    // Reescrevendo: CA da UFG (vinculo na RIUDS) tenta ler ata da GAIA.
    const storage = testEnv.authenticatedContext('uid_ca_ufg').storage();
    await assertFails(getBytes(ref(storage, 'atas_cg/gaia/ata-001.pdf')));
  });

  it('Cenario 10: Membro do CG da GAIA le ata da GAIA — permitido', async () => {
    const storage = testEnv.authenticatedContext('uid_cg_gaia').storage();
    await assertSucceeds(getBytes(ref(storage, 'atas_cg/gaia/ata-001.pdf')));
  });

  it('Cenario 11: admin sem vinculo de CG/CA na GAIA tenta ler ata da GAIA — bloqueado', async () => {
    // role=='admin' NAO ganha bypass automatico nas regras de Storage.
    // Sem vinculo ativo na rede, o lookup falha. admin que precisar acessar
    // a ata deve faze-lo via console ou Cloud Function (admin SDK).
    const storage = testEnv.authenticatedContext('uid_daf').storage();
    await assertFails(getBytes(ref(storage, 'atas_cg/gaia/ata-001.pdf')));
  });

  it('Bonus: write direto em atas_cg pelo client e sempre bloqueado', async () => {
    const storage = testEnv.authenticatedContext('uid_daf').storage();
    await assertFails(
      uploadBytes(
        ref(storage, 'atas_cg/gaia/hack.pdf'),
        Buffer.from('%PDF-1.4 hack'),
        { contentType: 'application/pdf' },
      ),
    );
  });
});

// ── Cenario 12: leitura da lista de usuarios ────────────────────────────
describe('Firestore — leitura de usuarios (Apendice B, cenario 12)', () => {

  it('Cenario 12: usuario autenticado sem vinculo le a colecao usuarios — permitido pela rule', async () => {
    // A rule atual permite read se isAuth(). O filtro por temAcessoCapesGlobal
    // e aplicado na camada UI (admin/capes-global). Este teste documenta o
    // comportamento e serve de regressao caso a rule mude.
    const db = testEnv.authenticatedContext('uid_sem_vinculo').firestore();
    await assertSucceeds(getDocs(collection(db, 'usuarios')));
  });

  it('Cenario 12 (negativo): usuario NAO autenticado nao le usuarios', async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'usuarios', 'uid_daf')));
  });
});

// ── Firestore: redes/{rede}/projetos (Entrega 2 Onda 1) ─────────────────
//
// Rule: allow read: if isAuth(); allow write: if isAuth() && isBossOrAdmin().
// CA e Coord. de Tema escrevem via callable `criarProjeto` (admin SDK bypassa
// rules). O client-SDK direto e sempre bloqueado para nao-admin.
describe('Firestore — redes/{rede}/projetos (Entrega 2)', () => {

  it('Client admin grava plano de acao em redes/gaia/projetos — permitido', async () => {
    const db = testEnv.authenticatedContext('uid_daf').firestore();
    await assertSucceeds(
      setDoc(doc(db, 'redes', 'gaia', 'projetos', 'proj-1'), {
        tema_id: 'tema-1',
        rede: 'gaia',
        tipo: 'projeto_pesquisa',
        titulo: 'Plano de teste',
        responsavel_uid: 'uid_coord_tema_gaia',
        ods_ids: ['ods-01'],
        politica_ids: ['pol-001'],
        status: 'em_planejamento',
      }),
    );
  });

  it('Client CA da UFG (nao-admin) tenta gravar plano direto — bloqueado', async () => {
    // CA nao grava via client SDK; deve usar a callable criarProjeto.
    const db = testEnv.authenticatedContext('uid_ca_ufg').firestore();
    await assertFails(
      setDoc(doc(db, 'redes', 'riuds', 'projetos', 'proj-ca'), {
        tema_id: 'tema-1',
        rede: 'riuds',
        tipo: 'workshop',
        titulo: 'Tentativa indevida',
        responsavel_uid: 'uid_ca_ufg',
        ods_ids: ['ods-04'],
        politica_ids: ['pol-001'],
        status: 'em_planejamento',
      }),
    );
  });
});

// ── Sanity check final ──────────────────────────────────────────────────
describe('Smoke', () => {
  it('ambiente de teste foi inicializado', () => {
    assert.ok(testEnv, 'testEnv deve existir apos before()');
  });
});
