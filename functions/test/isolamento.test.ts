/**
 * Isolamento entre setores e entre redes — os casos que a suite de regras
 * ainda nao cobria.
 *
 * Todos os cenarios aqui tem a mesma causa: regra do Firestore e OR, nao
 * hierarquia. Restricao no documento pai NAO desce para a subcolecao, e um
 * `match` especifico mais permissivo NAO e' estreitado pelo generico — a
 * ordem no arquivo nao muda nada. Onde o pai isola por mural e o filho
 * abre para qualquer autenticado, quem vence e' o filho.
 *
 * Cada teste afirma o comportamento CORRETO. Rodados contra as regras como
 * estavam quando este arquivo foi escrito, os casos negativos FALHAM — e' o
 * buraco, reproduzido. Os casos positivos existem para provar que a correcao
 * fecha o acesso indevido sem derrubar o acesso legitimo.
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
import { doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

const PROJECT_ID = 'demo-capes-global';

// Mesmo caminho relativo de regras.test.ts: com `node --test lib/test/`, a CWD
// e' a raiz de functions/capes-global/, entao subimos dois niveis ate DAF/.
const FIRESTORE_RULES = readFileSync(
  resolve(process.cwd(), '..', '..', 'firestore.rules'),
  'utf8',
);

let testEnv: RulesTestEnvironment;

// ── Elenco ──────────────────────────────────────────────────────────────
//
// Ninguem aqui e' admin: `isBossOrAdmin()` e `isAdminGlobal()` sao portas
// legitimas para tudo isto, e um admin no teste esconderia o buraco.
const ANA = { uid: 'uid_ana', email: 'ana@ufg.br' };    // mural_a, coordena a prestacao
const BRUNO = { uid: 'uid_bruno', email: 'bruno@ufg.br' }; // mural_b — o intruso
const MARA = { uid: 'uid_mara', email: 'mara@ufg.br' };  // membro ativo da rede gaia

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

    // muralIdsDoUsuario() le `usuarios/{uid}.muralIds` — o id do doc TEM de
    // ser o uid de login, senao o vinculo nao e' encontrado.
    await setDoc(doc(db, 'usuarios', ANA.uid), {
      email: ANA.email, role: 'comunidade', muralIds: ['mural_a'],
    });
    await setDoc(doc(db, 'usuarios', BRUNO.uid), {
      email: BRUNO.email, role: 'comunidade', muralIds: ['mural_b'],
    });
    await setDoc(doc(db, 'usuarios', MARA.uid), {
      email: MARA.email, role: 'comunidade', muralIds: [],
    });

    // Ticket do mural_a, com uma mensagem e uma nota.
    await setDoc(doc(db, 'tickets', 'tkt_a'), {
      muralId: 'mural_a', assunto: 'Processo 23070.000123/2026-01',
    });
    await setDoc(doc(db, 'tickets', 'tkt_a', 'messages', 'msg1'), {
      de: 'reitoria@ufg.br', corpo: 'Parecer reservado sobre o processo.',
    });
    await setDoc(doc(db, 'tickets', 'tkt_a', 'notes', 'nota1'), {
      autor: ANA.uid, texto: 'Nota interna do setor.',
    });

    // Mesmo ticket, ja arquivado.
    await setDoc(doc(db, 'tickets_archive', 'arq_a'), {
      muralId: 'mural_a', assunto: 'Processo encerrado', encerradoEm: '2026-03-01',
    });

    // Prestacao de contas da Ana, com um documento anexado.
    await setDoc(doc(db, 'prestacoes_contas', 'pc_ana'), {
      coordenadorId: ANA.uid, projeto: 'Edital 03/2026',
    });
    await setDoc(doc(db, 'prestacoes_contas', 'pc_ana', 'documentos', 'nota_fiscal'), {
      nome: 'nota-fiscal.pdf', valor: 4200,
    });

    // Rede GAIA: Mara e' membro ativo, Bruno nao tem vinculo nenhum.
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

// ── Subcolecoes do ticket ───────────────────────────────────────────────
//
// O ticket isola por mural em `allow read: podeLerTicket(resource.data)`.
// As subcolecoes precisam repetir a checagem: a regra do pai nao alcanca o
// filho. `tasks` ja faz isso no delete — foi feito num filho e esquecido nos
// outros, o que indica descuido e nao decisao de projeto.
describe('Ticket — subcolecoes respeitam o mural do pai', () => {
  it('quem e de outro mural NAO le as mensagens', async () => {
    await assertFails(
      getDoc(doc(como(BRUNO), 'tickets', 'tkt_a', 'messages', 'msg1')),
    );
  });

  it('quem e de outro mural NAO le as notas internas', async () => {
    await assertFails(
      getDoc(doc(como(BRUNO), 'tickets', 'tkt_a', 'notes', 'nota1')),
    );
  });

  it('quem e de outro mural NAO apaga nota alheia', async () => {
    await assertFails(
      deleteDoc(doc(como(BRUNO), 'tickets', 'tkt_a', 'notes', 'nota1')),
    );
  });

  it('quem e do mural continua lendo as mensagens', async () => {
    await assertSucceeds(
      getDoc(doc(como(ANA), 'tickets', 'tkt_a', 'messages', 'msg1')),
    );
  });

  it('quem e do mural continua apagando a propria nota', async () => {
    await assertSucceeds(
      deleteDoc(doc(como(ANA), 'tickets', 'tkt_a', 'notes', 'nota1')),
    );
  });
});

// ── Arquivo de tickets ──────────────────────────────────────────────────
//
// `allow create, update: if isAuth()` deixa qualquer autenticado sobrescrever
// um ticket arquivado — justamente o que deveria ser imutavel. Note que o
// `read` do mesmo bloco JA' checa o mural: a inconsistencia esta dentro da
// propria regra.
describe('tickets_archive — arquivado nao se reescreve de fora do mural', () => {
  it('quem e de outro mural NAO sobrescreve o arquivado', async () => {
    await assertFails(
      updateDoc(doc(como(BRUNO), 'tickets_archive', 'arq_a'), { assunto: 'reescrito' }),
    );
  });

  it('quem e do mural continua ajustando o arquivado', async () => {
    await assertSucceeds(
      updateDoc(doc(como(ANA), 'tickets_archive', 'arq_a'), { assunto: 'corrigido' }),
    );
  });
});

// ── Documentos da prestacao de contas ───────────────────────────────────
//
// O pai restringe update a `coordenadorId == uid`; a subcolecao abria
// `read, write` para qualquer autenticado — inclusive apagar comprovante.
describe('prestacoes_contas — anexos seguem o dono da prestacao', () => {
  // A leitura continua aberta a autenticados DE PROPOSITO: e o mesmo criterio
  // do documento pai (`prestacoes_contas` tem `allow read: if isAuth()`).
  // Fechar so o anexo seria politica nova, nao conserto de descuido — e uma
  // decisao que cabe a quem toca o processo, nao a esta correcao. Este teste
  // fixa a escolha para que uma mudanca futura seja deliberada.
  it('terceiro le o documento — mesmo criterio do doc pai, que e aberto', async () => {
    await assertSucceeds(
      getDoc(doc(como(BRUNO), 'prestacoes_contas', 'pc_ana', 'documentos', 'nota_fiscal')),
    );
  });

  it('terceiro NAO apaga comprovante de prestacao alheia', async () => {
    await assertFails(
      deleteDoc(doc(como(BRUNO), 'prestacoes_contas', 'pc_ana', 'documentos', 'nota_fiscal')),
    );
  });

  it('o coordenador continua anexando na propria prestacao', async () => {
    await assertSucceeds(
      setDoc(doc(como(ANA), 'prestacoes_contas', 'pc_ana', 'documentos', 'recibo'), {
        nome: 'recibo.pdf', valor: 300,
      }),
    );
  });
});

// ── Isolamento estrutural entre redes ───────────────────────────────────
//
// O comentario do bloco multi-rede promete que "quem nao e membro nao tem
// caminho ate o dado". `gestores`, `temas` e `projetos` tem regra propria com
// `allow read: if isAuth()`, mais permissiva que a generica — e como regra e'
// OR, a generica nao estreita nada. Sao as tres subcolecoes que dizem quem
// manda em cada rede.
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
