/**
 * Testa o isolamento de tickets por mural em firestore.rules (módulo de
 * atendimento — não é específico do CAPES-Global, mas reaproveita a mesma
 * infraestrutura @firebase/rules-unit-testing já configurada neste pacote,
 * já que as regras vivem no mesmo arquivo compartilhado DAF/firestore.rules).
 *
 * Runner: node:test (Node 22 builtin). Executar via:
 *   npm run test:murais:emulator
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
import { doc, setDoc, updateDoc, deleteDoc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';

const PROJECT_ID = 'demo-atendimento-murais';

const FIRESTORE_RULES = readFileSync(
  resolve(process.cwd(), '..', '..', 'firestore.rules'),
  'utf8',
);

let testEnv: RulesTestEnvironment;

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

    // Admin global (users/{uid}.role == 'admin') — vê tudo.
    await setDoc(doc(db, 'users', 'uid_admin'), {
      email: 'admin@ufg.br', role: 'admin', systemRole: 'admin', muralIds: [],
    });
    await setDoc(doc(db, 'usuarios', 'uid_admin'), { email: 'admin@ufg.br', role: 'admin', muralIds: [] });

    // "Diretores" (perfil prpg no atendimento) — NÃO é admin global, deve
    // ficar restrito ao(s) mural(is) atribuído(s) (diferente de isBossOrAdmin(),
    // que historicamente também liberava 'diretores').
    //
    // muralIdsDoUsuario() lê de usuarios/{uid} (não users/{uid} — o doc em
    // 'users' pode ter ID aleatório, criado com addDoc() pelo AdminTab, que
    // não bate com o UID real de quem loga; ver comentário no firestore.rules
    // e o bug real corrigido em 2026-08-03). Por isso cada usuário de teste
    // com mural também precisa do espelho em 'usuarios' com o mesmo uid.
    await setDoc(doc(db, 'users', 'uid_diretor_escola'), {
      email: 'diretor.escola@ufg.br', role: 'diretores', systemRole: 'escola',
      muralIds: ['escola_pos'],
    });
    await setDoc(doc(db, 'usuarios', 'uid_diretor_escola'), { email: 'diretor.escola@ufg.br', role: 'escola', muralIds: ['escola_pos'] });

    // Servidor do mural DAF.
    await setDoc(doc(db, 'users', 'uid_servidor_daf'), {
      email: 'servidor.daf@ufg.br', role: 'servidores', systemRole: 'comunidade',
      muralIds: ['daf_adm_financeira'],
    });
    await setDoc(doc(db, 'usuarios', 'uid_servidor_daf'), { email: 'servidor.daf@ufg.br', role: 'comunidade', muralIds: ['daf_adm_financeira'] });

    // Servidor sem nenhum mural atribuído.
    await setDoc(doc(db, 'users', 'uid_sem_mural'), {
      email: 'sem.mural@ufg.br', role: 'servidores', systemRole: 'comunidade',
      muralIds: [],
    });
    await setDoc(doc(db, 'usuarios', 'uid_sem_mural'), { email: 'sem.mural@ufg.br', role: 'comunidade', muralIds: [] });

    // "Pró-Reitora": não é membro de nenhum mural, mas tem visualização
    // compartilhada do mural DAF (ver murais/daf_adm_financeira abaixo).
    await setDoc(doc(db, 'users', 'uid_pro_reitora'), {
      email: 'proreitora@ufg.br', role: 'servidores', systemRole: 'prpg',
      muralIds: [],
    });
    await setDoc(doc(db, 'usuarios', 'uid_pro_reitora'), { email: 'proreitora@ufg.br', role: 'prpg', muralIds: [] });

    // Murais: DAF tem a Pró-Reitora como visualizadora compartilhada; Escola não.
    await setDoc(doc(db, 'murais', 'daf_adm_financeira'), {
      nome: 'Diretoria Administrativa e Financeira', ativo: true, ordem: 0, cor: '#2E7D32',
      compartilhadoCom: ['uid_pro_reitora'],
    });
    await setDoc(doc(db, 'murais', 'escola_pos'), {
      nome: 'Escola de Pós', ativo: true, ordem: 1, cor: '#8e44ad',
      compartilhadoCom: [],
    });

    // Tickets seed: um em cada mural.
    await setDoc(doc(db, 'tickets', 'ticket_daf'), {
      title: 'Ticket DAF', status: 'open', muralId: 'daf_adm_financeira',
    });
    await setDoc(doc(db, 'tickets', 'ticket_escola'), {
      title: 'Ticket Escola', status: 'open', muralId: 'escola_pos',
    });

    // Tarefa dentro do ticket do mural DAF (rule de delete consulta o
    // muralId do ticket PAI via get(), não um campo na própria tarefa).
    await setDoc(doc(db, 'tickets', 'ticket_daf', 'tasks', 'tarefa_daf'), {
      text: 'Fazer algo', done: false,
    });

    // Integrações por mural: um recurso em cada mural, em cada coleção.
    await setDoc(doc(db, 'gmail_groups', 'grupo_daf'), {
      email: 'daf@ufg.br', muralId: 'daf_adm_financeira',
    });
    await setDoc(doc(db, 'gmail_groups', 'grupo_escola'), {
      email: 'escola@ufg.br', muralId: 'escola_pos',
    });
    await setDoc(doc(db, 'trello_boards', 'board_daf'), {
      label: 'Quadro DAF', muralId: 'daf_adm_financeira',
    });
    await setDoc(doc(db, 'whatsapp_numbers', 'numero_daf'), {
      label: 'Número DAF', muralId: 'daf_adm_financeira', accessToken: 'segredo',
    });

    // Regressão do bug real de 2026-08-03: o doc em 'users' foi criado com
    // addDoc() (ID aleatório 'doc_aleatorio_xyz'), diferente do UID real de
    // login da pessoa ('uid_login_real'). Só 'usuarios/{uid_login_real}'
    // (sincronizado por auth.tsx no login, ou pelo AdminTab ao salvar) tem
    // o muralIds correto — é o que muralIdsDoUsuario() precisa enxergar.
    await setDoc(doc(db, 'users', 'doc_aleatorio_xyz'), {
      email: 'random.id@ufg.br', systemRole: 'prpg', muralIds: ['daf_adm_financeira'],
    });
    await setDoc(doc(db, 'usuarios', 'uid_login_real'), {
      email: 'random.id@ufg.br', role: 'prpg', muralIds: ['daf_adm_financeira'],
    });
  });
});

describe('firestore.rules — isolamento de tickets por mural', () => {
  it('admin global lê ticket de qualquer mural', async () => {
    const db = testEnv.authenticatedContext('uid_admin').firestore();
    await assertSucceeds(getDoc(doc(db, 'tickets', 'ticket_daf')));
    await assertSucceeds(getDoc(doc(db, 'tickets', 'ticket_escola')));
  });

  it('diretores (prpg/escola) NÃO lê ticket de mural que não é o seu', async () => {
    const db = testEnv.authenticatedContext('uid_diretor_escola').firestore();
    await assertFails(getDoc(doc(db, 'tickets', 'ticket_daf')));
  });

  it('diretores (prpg/escola) lê ticket do próprio mural', async () => {
    const db = testEnv.authenticatedContext('uid_diretor_escola').firestore();
    await assertSucceeds(getDoc(doc(db, 'tickets', 'ticket_escola')));
  });

  it('servidor do mural DAF lê ticket do mural DAF, não o da Escola', async () => {
    const db = testEnv.authenticatedContext('uid_servidor_daf').firestore();
    await assertSucceeds(getDoc(doc(db, 'tickets', 'ticket_daf')));
    await assertFails(getDoc(doc(db, 'tickets', 'ticket_escola')));
  });

  it('usuário sem mural atribuído não lê nenhum ticket', async () => {
    const db = testEnv.authenticatedContext('uid_sem_mural').firestore();
    await assertFails(getDoc(doc(db, 'tickets', 'ticket_daf')));
    await assertFails(getDoc(doc(db, 'tickets', 'ticket_escola')));
  });

  it('servidor do mural DAF não consegue atualizar ticket da Escola', async () => {
    const db = testEnv.authenticatedContext('uid_servidor_daf').firestore();
    await assertFails(updateDoc(doc(db, 'tickets', 'ticket_escola'), { status: 'closed' }));
  });

  it('servidor do mural DAF consegue atualizar ticket do próprio mural', async () => {
    const db = testEnv.authenticatedContext('uid_servidor_daf').firestore();
    await assertSucceeds(updateDoc(doc(db, 'tickets', 'ticket_daf'), { status: 'in_progress' }));
  });

  it('qualquer autenticado consegue criar ticket (isolamento só se aplica após criado)', async () => {
    const db = testEnv.authenticatedContext('uid_sem_mural').firestore();
    await assertSucceeds(setDoc(doc(db, 'tickets', 'novo_ticket'), {
      title: 'Novo', status: 'open', muralId: null,
    }));
  });

  it('servidor do mural DAF consegue apagar ticket do próprio mural (não é mais só admin)', async () => {
    const db = testEnv.authenticatedContext('uid_servidor_daf').firestore();
    await assertSucceeds(deleteDoc(doc(db, 'tickets', 'ticket_daf')));
  });

  it('servidor do mural DAF NÃO consegue apagar ticket da Escola', async () => {
    const db = testEnv.authenticatedContext('uid_servidor_daf').firestore();
    await assertFails(deleteDoc(doc(db, 'tickets', 'ticket_escola')));
  });

  it('servidor do mural DAF consegue apagar tarefa de ticket do próprio mural', async () => {
    const db = testEnv.authenticatedContext('uid_servidor_daf').firestore();
    await assertSucceeds(deleteDoc(doc(db, 'tickets', 'ticket_daf', 'tasks', 'tarefa_daf')));
  });

  it('diretor da Escola NÃO consegue apagar tarefa de ticket do mural DAF', async () => {
    const db = testEnv.authenticatedContext('uid_diretor_escola').firestore();
    await assertFails(deleteDoc(doc(db, 'tickets', 'ticket_daf', 'tasks', 'tarefa_daf')));
  });
});

describe('firestore.rules — integrações por mural (Gmail/Trello/WhatsApp)', () => {
  it('servidor do mural DAF edita grupo de Gmail do próprio mural', async () => {
    const db = testEnv.authenticatedContext('uid_servidor_daf').firestore();
    await assertSucceeds(updateDoc(doc(db, 'gmail_groups', 'grupo_daf'), { label: 'Atualizado' }));
  });

  it('servidor do mural DAF NÃO edita grupo de Gmail da Escola', async () => {
    const db = testEnv.authenticatedContext('uid_servidor_daf').firestore();
    await assertFails(updateDoc(doc(db, 'gmail_groups', 'grupo_escola'), { label: 'Hackeado' }));
  });

  it('servidor do mural DAF NÃO consegue mover um grupo de Gmail pra outro mural', async () => {
    const db = testEnv.authenticatedContext('uid_servidor_daf').firestore();
    await assertFails(updateDoc(doc(db, 'gmail_groups', 'grupo_daf'), { muralId: 'escola_pos' }));
  });

  it('servidor do mural DAF cria novo grupo de Gmail já no próprio mural', async () => {
    const db = testEnv.authenticatedContext('uid_servidor_daf').firestore();
    await assertSucceeds(setDoc(doc(db, 'gmail_groups', 'grupo_novo'), {
      email: 'novo@ufg.br', muralId: 'daf_adm_financeira',
    }));
  });

  it('servidor do mural DAF NÃO consegue criar grupo de Gmail direto na Escola', async () => {
    const db = testEnv.authenticatedContext('uid_servidor_daf').firestore();
    await assertFails(setDoc(doc(db, 'gmail_groups', 'grupo_novo_escola'), {
      email: 'novo@ufg.br', muralId: 'escola_pos',
    }));
  });

  it('servidor do mural DAF edita e apaga quadro de Trello do próprio mural', async () => {
    const db = testEnv.authenticatedContext('uid_servidor_daf').firestore();
    await assertSucceeds(updateDoc(doc(db, 'trello_boards', 'board_daf'), { label: 'Renomeado' }));
    await assertSucceeds(deleteDoc(doc(db, 'trello_boards', 'board_daf')));
  });

  it('servidor do mural DAF lê número de WhatsApp do próprio mural, mas não edita sem ser admin em outro mural', async () => {
    const db = testEnv.authenticatedContext('uid_servidor_daf').firestore();
    await assertSucceeds(getDoc(doc(db, 'whatsapp_numbers', 'numero_daf')));
    await assertSucceeds(updateDoc(doc(db, 'whatsapp_numbers', 'numero_daf'), { label: 'Renomeado' }));
  });

  it('diretor da Escola NÃO lê nem edita número de WhatsApp do mural DAF', async () => {
    const db = testEnv.authenticatedContext('uid_diretor_escola').firestore();
    await assertFails(getDoc(doc(db, 'whatsapp_numbers', 'numero_daf')));
    await assertFails(updateDoc(doc(db, 'whatsapp_numbers', 'numero_daf'), { label: 'Hackeado' }));
  });

  it('admin global edita integração de qualquer mural', async () => {
    const db = testEnv.authenticatedContext('uid_admin').firestore();
    await assertSucceeds(updateDoc(doc(db, 'gmail_groups', 'grupo_escola'), { label: 'Admin editou' }));
    await assertSucceeds(updateDoc(doc(db, 'trello_boards', 'board_daf'), { label: 'Admin editou' }));
    await assertSucceeds(updateDoc(doc(db, 'whatsapp_numbers', 'numero_daf'), { label: 'Admin editou' }));
  });
});

describe('firestore.rules — mural compartilhado (view-only, ex. Pró-Reitoria)', () => {
  it('Pró-Reitora lê (getDoc) o ticket do mural DAF, compartilhado com ela', async () => {
    const db = testEnv.authenticatedContext('uid_pro_reitora').firestore();
    await assertSucceeds(getDoc(doc(db, 'tickets', 'ticket_daf')));
  });

  it('Pró-Reitora NÃO lê o ticket da Escola, mural não compartilhado com ela', async () => {
    const db = testEnv.authenticatedContext('uid_pro_reitora').firestore();
    await assertFails(getDoc(doc(db, 'tickets', 'ticket_escola')));
  });

  it('Pró-Reitora consegue LISTAR tickets do mural compartilhado via query (where muralId in [...])', async () => {
    const db = testEnv.authenticatedContext('uid_pro_reitora').firestore();
    const q = query(collection(db, 'tickets'), where('muralId', 'in', ['daf_adm_financeira']));
    const snap = await assertSucceeds(getDocs(q));
    const ids = snap.docs.map((d) => d.id);
    if (!ids.includes('ticket_daf')) {
      throw new Error('Esperava encontrar ticket_daf na query da Pró-Reitora, achou: ' + JSON.stringify(ids));
    }
  });

  it('Pró-Reitora NÃO consegue apagar ticket do mural compartilhado (view-only)', async () => {
    const db = testEnv.authenticatedContext('uid_pro_reitora').firestore();
    await assertFails(deleteDoc(doc(db, 'tickets', 'ticket_daf')));
  });

  it('Pró-Reitora NÃO consegue atualizar (editar) ticket do mural compartilhado (view-only)', async () => {
    const db = testEnv.authenticatedContext('uid_pro_reitora').firestore();
    await assertFails(updateDoc(doc(db, 'tickets', 'ticket_daf'), { status: 'in_progress' }));
  });

  it('Pró-Reitora NÃO consegue editar integração (gmail_groups) do mural compartilhado', async () => {
    const db = testEnv.authenticatedContext('uid_pro_reitora').firestore();
    await assertFails(updateDoc(doc(db, 'gmail_groups', 'grupo_daf'), { label: 'Tentativa' }));
  });
});

describe('firestore.rules — regressão: doc em users/ com ID diferente do UID real de login', () => {
  it('lê e lista tickets mesmo com o doc em users/ tendo ID aleatório, desde que usuarios/{uid_real} tenha o muralId', async () => {
    const db = testEnv.authenticatedContext('uid_login_real').firestore();
    await assertSucceeds(getDoc(doc(db, 'tickets', 'ticket_daf')));
    const q = query(collection(db, 'tickets'), where('muralId', 'in', ['daf_adm_financeira']));
    const snap = await assertSucceeds(getDocs(q));
    if (!snap.docs.map((d) => d.id).includes('ticket_daf')) {
      throw new Error('Esperava ticket_daf na query, mesmo com users/ tendo ID diferente do UID real.');
    }
  });

  it('NÃO lê ticket de mural que não está em usuarios/{uid_real}.muralIds, mesmo com users/ (ID aleatório) tendo esse mural', async () => {
    const db = testEnv.authenticatedContext('uid_login_real').firestore();
    await assertFails(getDoc(doc(db, 'tickets', 'ticket_escola')));
  });
});
