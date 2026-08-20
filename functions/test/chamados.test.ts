/**
 * Chamados de suporte — quem escreve, quem lê, quem fecha.
 *
 * `/chamados` é a única coleção de TOPO que qualquer conta autenticada
 * escreve. Todas as outras ou são catálogo (leitura ampla, escrita de admin)
 * ou vivem dentro de `redes/{rede}`, atrás do vínculo. Superfície nova e
 * aberta pede prova própria, e são três as coisas que ela precisa garantir:
 *
 *   AUTORIA    o `uid` do documento é o de quem escreve, sempre. Sem essa
 *              amarra qualquer pessoa abre chamado em nome de outra, e a fila
 *              da plataforma passa a ter assinatura que não se pode acreditar.
 *
 *   SIGILO     quem relata um defeito descreve o que estava fazendo, e às
 *              vezes com que dado. Isso é da plataforma e do autor — não dos
 *              colegas de rede, que na faixa de `redes/{rede}` leriam tudo.
 *
 *   FORMA      tipo, situação e tamanho são conferidos AQUI. O `maxlength` do
 *              campo e o `situacao: 'aberto'` da tela são conveniência para
 *              quem usa a interface, não trava para quem fala com o banco.
 *
 * Runner: node:test (Node 22 builtin). Executar via:
 *   npm run test:chamados:emulator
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
import {
  doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs,
} from 'firebase/firestore';

const PROJECT_ID = 'demo-capes-chamados';

const FIRESTORE_RULES = readFileSync(
  resolve(process.cwd(), '..', 'firestore.rules'),
  'utf8',
);

let testEnv: RulesTestEnvironment;

// ── Elenco ──────────────────────────────────────────────────────────────
//
// Ninguém aqui é membro de rede nenhuma, e é de propósito: a regra de
// `/chamados` não olha vínculo. Quem abre chamado pode ser o Comitê
// Administrativo de uma rede ou o beneficiário que nem membro é — para a
// regra os dois são a mesma coisa, uma conta autenticada.
const AUTOR = { uid: 'uid_autor' };
const OUTRO = { uid: 'uid_outro' };
const PLAT = { uid: 'uid_plataforma' };

const CH_DO_AUTOR = 'ch_do_autor';

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules: FIRESTORE_RULES, host: '127.0.0.1', port: 8080 },
  });
});

after(async () => { await testEnv?.cleanup(); });

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'chamados', CH_DO_AUTOR), {
      tipo: 'erro',
      texto: 'O botao de cadastrar nao abre o formulario.',
      situacao: 'aberto',
      uid: AUTOR.uid,
      email: 'autor@ufg.br',
      nome: 'Autor de Teste',
      rede: 'gaia',
      url: '/gaia/configuracoes/',
    });
  });
});

function comoUsuario(u: { uid: string }) {
  return testEnv.authenticatedContext(u.uid).firestore();
}

/** A credencial de plataforma é uma marca no token, e não um documento. */
function comoPlataforma() {
  return testEnv.authenticatedContext(PLAT.uid, { plataforma: true }).firestore();
}

function semSessao() {
  return testEnv.unauthenticatedContext().firestore();
}

/** Um chamado válido. Cada caso estraga UM campo, para medir um campo. */
function chamado(extra: object = {}) {
  return Object.assign({
    tipo: 'erro',
    texto: 'A tela nao carrega os indicadores.',
    situacao: 'aberto',
    uid: AUTOR.uid,
    email: 'autor@ufg.br',
    nome: 'Autor de Teste',
  }, extra);
}

function criar(db: any, id: string, dados: object) {
  return setDoc(doc(db, 'chamados', id), dados);
}

// ── Autoria ─────────────────────────────────────────────────────────────
describe('Autoria — o chamado é de quem o escreve', () => {
  it('conta autenticada abre chamado em nome proprio', async () => {
    await assertSucceeds(criar(comoUsuario(AUTOR), 'novo', chamado()));
  });

  it('NAO abre chamado em nome de outra pessoa', async () => {
    await assertFails(
      criar(comoUsuario(OUTRO), 'forjado', chamado({ uid: AUTOR.uid })));
  });

  it('sem sessao nao abre nada', async () => {
    await assertFails(criar(semSessao(), 'anonimo', chamado({ uid: AUTOR.uid })));
  });
});

// ── Forma ───────────────────────────────────────────────────────────────
describe('Forma — o que a regra confere sozinha', () => {
  it('NAO nasce resolvido', async () => {
    await assertFails(
      criar(comoUsuario(AUTOR), 'ja_feito', chamado({ situacao: 'resolvido' })));
  });

  it('NAO aceita tipo fora dos tres', async () => {
    await assertFails(
      criar(comoUsuario(AUTOR), 'tipo_torto', chamado({ tipo: 'elogio' })));
  });

  it('NAO aceita texto vazio', async () => {
    await assertFails(
      criar(comoUsuario(AUTOR), 'mudo', chamado({ texto: '' })));
  });

  it('NAO aceita texto acima de 2000 caracteres', async () => {
    await assertFails(
      criar(comoUsuario(AUTOR), 'gigante', chamado({ texto: 'x'.repeat(2001) })));
  });

  it('aceita exatamente 2000 caracteres', async () => {
    await assertSucceeds(
      criar(comoUsuario(AUTOR), 'no_limite', chamado({ texto: 'x'.repeat(2000) })));
  });

  it('aceita sugestao e duvida, e nao so erro', async () => {
    await assertSucceeds(
      criar(comoUsuario(AUTOR), 'ideia', chamado({ tipo: 'sugestao' })));
    await assertSucceeds(
      criar(comoUsuario(AUTOR), 'pergunta', chamado({ tipo: 'duvida' })));
  });
});

// ── Sigilo ──────────────────────────────────────────────────────────────
describe('Sigilo — o relato é do autor e de quem atende', () => {
  it('o autor le o proprio chamado', async () => {
    await assertSucceeds(
      getDoc(doc(comoUsuario(AUTOR), 'chamados', CH_DO_AUTOR)));
  });

  it('outra conta NAO le o chamado alheio', async () => {
    await assertFails(
      getDoc(doc(comoUsuario(OUTRO), 'chamados', CH_DO_AUTOR)));
  });

  it('sem sessao NAO le', async () => {
    await assertFails(getDoc(doc(semSessao(), 'chamados', CH_DO_AUTOR)));
  });

  it('a plataforma le qualquer chamado', async () => {
    await assertSucceeds(
      getDoc(doc(comoPlataforma(), 'chamados', CH_DO_AUTOR)));
  });

  // A listagem é o ponto: `get` liberado ao autor daria a fila inteira a
  // qualquer um se `list` viesse junto — em regra do Firestore, `read` cobre
  // os dois, e foi por isso que aqui eles estão separados.
  it('o autor NAO lista a colecao, mesmo tendo chamado nela', async () => {
    await assertFails(getDocs(collection(comoUsuario(AUTOR), 'chamados')));
  });

  it('a plataforma lista a fila', async () => {
    await assertSucceeds(getDocs(collection(comoPlataforma(), 'chamados')));
  });
});

// ── Triagem ─────────────────────────────────────────────────────────────
describe('Triagem — mover a situacao é de quem atende', () => {
  it('a plataforma marca como resolvido', async () => {
    await assertSucceeds(updateDoc(
      doc(comoPlataforma(), 'chamados', CH_DO_AUTOR), { situacao: 'resolvido' }));
  });

  // O relato é o registro do que a pessoa viu naquele instante. Reescrevê-lo
  // depois apagaria o que a triagem leu — e fecharia o proprio chamado.
  it('o autor NAO reescreve o que ja mandou', async () => {
    await assertFails(updateDoc(
      doc(comoUsuario(AUTOR), 'chamados', CH_DO_AUTOR), { texto: 'outra coisa' }));
  });

  it('o autor NAO fecha o proprio chamado', async () => {
    await assertFails(updateDoc(
      doc(comoUsuario(AUTOR), 'chamados', CH_DO_AUTOR), { situacao: 'resolvido' }));
  });

  it('outra conta NAO mexe em chamado nenhum', async () => {
    await assertFails(updateDoc(
      doc(comoUsuario(OUTRO), 'chamados', CH_DO_AUTOR), { situacao: 'resolvido' }));
  });
});

// ── Resposta ──────────────────────────────────────────────────────
//
// Fechar o chamado agora manda um e-mail a quem o abriu — o gatilho
// `onChamadoResolvido`. O que a triagem escreve aqui SAI do sistema, e por
// isso a regra confere a forma antes: o campo tem teto como o relato tem, e a
// lista de campos que a plataforma pode tocar é fechada nos quatro da triagem.
describe('Resposta — o que a triagem escreve, e o que ela não toca', () => {
  it('a plataforma resolve com resposta', async () => {
    await assertSucceeds(updateDoc(doc(comoPlataforma(), 'chamados', CH_DO_AUTOR), {
      situacao: 'resolvido',
      resposta: 'O botao ja abre o formulario preenchido. Obrigado por avisar.',
      resolvido_por: PLAT.uid,
    }));
  });

  it('a plataforma resolve sem resposta — o campo é opcional', async () => {
    await assertSucceeds(updateDoc(
      doc(comoPlataforma(), 'chamados', CH_DO_AUTOR),
      { situacao: 'resolvido', resolvido_por: PLAT.uid }));
  });

  it('NAO aceita resposta acima de 2000 caracteres', async () => {
    await assertFails(updateDoc(doc(comoPlataforma(), 'chamados', CH_DO_AUTOR), {
      situacao: 'resolvido', resposta: 'x'.repeat(2001),
    }));
  });

  it('NAO aceita resposta que nao seja texto', async () => {
    await assertFails(updateDoc(doc(comoPlataforma(), 'chamados', CH_DO_AUTOR), {
      situacao: 'resolvido', resposta: 42,
    }));
  });

  // O chamado é o registro do que a pessoa viu naquele instante. Quem atende
  // responde ao lado; corrigir o relato por dentro faria a triagem substituir a
  // queixa pelo entendimento que ela teve da queixa.
  it('a plataforma NAO reescreve o relato ao fechar', async () => {
    await assertFails(updateDoc(doc(comoPlataforma(), 'chamados', CH_DO_AUTOR), {
      situacao: 'resolvido', texto: 'na verdade era outra coisa',
    }));
  });

  it('a plataforma NAO troca o autor do chamado', async () => {
    await assertFails(updateDoc(doc(comoPlataforma(), 'chamados', CH_DO_AUTOR), {
      situacao: 'resolvido', uid: PLAT.uid,
    }));
  });

  it('NAO aceita situacao fora de aberto/resolvido', async () => {
    await assertFails(updateDoc(
      doc(comoPlataforma(), 'chamados', CH_DO_AUTOR), { situacao: 'arquivado' }));
  });

  // `avisado_em` é a marca que impede o segundo e-mail idêntico. Quem a põe é o
  // gatilho, pelo Admin SDK, que passa ao largo destas regras — e apagá-la da
  // tela reabriria o envio para o mesmo chamado.
  it('a plataforma NAO mexe na marca de aviso enviado', async () => {
    await assertFails(updateDoc(doc(comoPlataforma(), 'chamados', CH_DO_AUTOR), {
      situacao: 'resolvido', avisado_em: null,
    }));
  });

  it('o autor NAO escreve resposta no proprio chamado', async () => {
    await assertFails(updateDoc(
      doc(comoUsuario(AUTOR), 'chamados', CH_DO_AUTOR), { resposta: 'eu mesmo' }));
  });
});

// ── Apagar ──────────────────────────────────────────────────────────────
describe('Apagar — ninguem, nem a plataforma', () => {
  it('o autor NAO apaga', async () => {
    await assertFails(deleteDoc(doc(comoUsuario(AUTOR), 'chamados', CH_DO_AUTOR)));
  });

  // Chamado sumido é reclamacao que virou silencio. Se um dia precisar sair
  // da fila, o caminho é a situacao — que fica registrada.
  it('a plataforma NAO apaga', async () => {
    await assertFails(deleteDoc(doc(comoPlataforma(), 'chamados', CH_DO_AUTOR)));
  });
});
