/**
 * Escopo dentro da rede — o que cada papel enxerga.
 *
 * Isolar rede de rede ja era testado (isolamento.test.ts). O que faltava era
 * o degrau seguinte: dentro da MESMA rede, o Coord. de Tema responde pelo
 * tema dele e o Coord. de Projeto pelo projeto dele. Enquanto a regra so'
 * perguntava "e' membro?", vender o sistema para uma rede de dezenas de
 * pessoas significava abrir a folha inteira para todas elas.
 *
 * Tres faixas, e cada uma tem caso positivo e negativo aqui:
 *
 *   REDE      contexto que todo membro precisa (painel, plano de acao, metas)
 *   RESTRITA  dado pessoal e o dinheiro do repasse: so' CA e CG
 *   escopo    o resto, aparado por `tema` ou `projeto_id` do documento
 *
 * O caso do Coord. de Projeto lendo convenio do proprio tema existe porque
 * todo projeto pertence a um tema: o vinculo dele guarda `tema_id` derivado,
 * e sem isso ele nao veria o acordo que sustenta o proprio projeto.
 *
 * Runner: node:test (Node 22 builtin). Executar via:
 *   npm run test:escopo:emulator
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
import { doc, getDoc } from 'firebase/firestore';

const PROJECT_ID = 'demo-capes-escopo';

const FIRESTORE_RULES = readFileSync(
  resolve(process.cwd(), '..', 'firestore.rules'),
  'utf8',
);

let testEnv: RulesTestEnvironment;

// ── Elenco ──────────────────────────────────────────────────────────────
//
// Ninguem e' admin nem plataforma: essas sao portas legitimas para tudo, e
// usa-las aqui esconderia exatamente o que se quer medir.
const REDE = 'redeteste';
// A IES manda: quem responde pela rede inteira e' o CA da COORDENADORA. O de
// uma associada responde pela propria instituicao — dar a ele o conjunto
// entregaria o orcamento e a folha das outras.
const IES_COORD = 'UFG';
const IES_ASSOC = 'UNIFESP';
const CA = { uid: 'uid_ca' };            // comite_administrativo, coordenadora
const CA_ASSOC = { uid: 'uid_ca2' };     // comite_administrativo, associada
const CG = { uid: 'uid_cg' };            // comite_gestor
const CT_A = { uid: 'uid_ct_a' };        // coord_tema, tema A
const CT_B = { uid: 'uid_ct_b' };        // coord_tema, tema B
const CP_1 = { uid: 'uid_cp_1' };        // coord_projeto, projeto 1 (tema A)
const INATIVO = { uid: 'uid_inativo' };  // vinculo desativado
const FORA = { uid: 'uid_fora' };        // autenticado, sem vinculo

const TEMA_A = 'Saude';
const TEMA_B = 'Clima';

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
    const m = (uid: string, papel: string, extra: object = {}) =>
      doc(db, 'redes', REDE, 'membros', uid);

    await Promise.all([
      // vinculos
      setDocRaw(db, `redes/${REDE}`,
        { nome: 'Rede de teste', sigla: 'RT', ativa: true, ies_coordenadora: IES_COORD }),
      setDocRaw(db, `redes/${REDE}/membros/${CA.uid}`,
        { uid: CA.uid, papel: 'comite_administrativo', ies_origem: IES_COORD, ativo: true }),
      setDocRaw(db, `redes/${REDE}/membros/${CA_ASSOC.uid}`,
        { uid: CA_ASSOC.uid, papel: 'comite_administrativo', ies_origem: IES_ASSOC, ativo: true }),
      setDocRaw(db, `redes/${REDE}/membros/${CG.uid}`,
        { uid: CG.uid, papel: 'comite_gestor', ies_origem: IES_ASSOC, ativo: true }),
      setDocRaw(db, `redes/${REDE}/membros/${CT_A.uid}`,
        { uid: CT_A.uid, papel: 'coord_tema', tema_id: TEMA_A, ativo: true }),
      setDocRaw(db, `redes/${REDE}/membros/${CT_B.uid}`,
        { uid: CT_B.uid, papel: 'coord_tema', tema_id: TEMA_B, ativo: true }),
      setDocRaw(db, `redes/${REDE}/membros/${CP_1.uid}`,
        { uid: CP_1.uid, papel: 'coord_projeto', projeto_id: 'proj1', tema_id: TEMA_A, ativo: true }),
      setDocRaw(db, `redes/${REDE}/membros/${INATIVO.uid}`,
        { uid: INATIVO.uid, papel: 'comite_gestor', ativo: false }),

      // Faixa REDE — contexto
      setDocRaw(db, `redes/${REDE}/painel/config`, { periodo_inicio: '2026-04' }),
      setDocRaw(db, `redes/${REDE}/temas/pa1`, { nome: TEMA_A, numero: 1 }),
      setDocRaw(db, `redes/${REDE}/planos/acaoA`,
        { tema: TEMA_A, ies: IES_COORD, titulo: 'Acao do tema A', numero: 1 }),

      // Faixa RESTRITA
      setDocRaw(db, `redes/${REDE}/beneficiarios/b1`, { nome: 'Fulana', cpf: '000' }),
      setDocRaw(db, `redes/${REDE}/repasses/r1`, { numero_auxpe: '123' }),

      // Escopo — por tema e por projeto
      setDocRaw(db, `redes/${REDE}/bolsas/bolsaA`, { tema: TEMA_A, projeto_id: 'proj1' }),
      setDocRaw(db, `redes/${REDE}/bolsas/bolsaB`, { tema: TEMA_B, projeto_id: 'proj2' }),
      setDocRaw(db, `redes/${REDE}/convenios/convA`, { tema: TEMA_A, titulo: 'Acordo A' }),
      setDocRaw(db, `redes/${REDE}/convenios/convB`, { tema: TEMA_B, titulo: 'Acordo B' }),
      // documento orfao: sem tema e sem projeto numa colecao de escopo
      setDocRaw(db, `redes/${REDE}/bolsas/orfa`, { tipo: 'sem ligacao' }),

      // Pedidos: o Coord. de Projeto pede, e "Meus pedidos" tem de ser dele —
      // nao do tema. `p_meu` e `p_vizinho` sao do MESMO tema, projetos
      // diferentes; `p_velho` e' de antes de o pedido carregar projeto.
      setDocRaw(db, `redes/${REDE}/pedidos/p_meu`,
        { tema: TEMA_A, projeto_id: 'proj1', valor: 1000, status: 'enviado' }),
      setDocRaw(db, `redes/${REDE}/pedidos/p_vizinho`,
        { tema: TEMA_A, projeto_id: 'proj9', valor: 2000, status: 'enviado' }),
      setDocRaw(db, `redes/${REDE}/pedidos/p_velho`,
        { tema: TEMA_A, valor: 3000, status: 'aprovado' }),
      // Pedidos DE CP_1, para os casos de decisão. Moram aqui e não dentro de
      // um `it`: o `beforeEach` limpa o Firestore entre testes, então fixture
      // criada num caso não existe no seguinte — e o caso passava por engano,
      // porque documento ausente também nega.
      setDocRaw(db, `redes/${REDE}/pedidos/meu_env`,
        { tema: TEMA_A, projeto_id: 'proj1', valor: 1000,
          status: 'enviado', criadoPor: CP_1.uid }),
      setDocRaw(db, `redes/${REDE}/pedidos/meu_dev`,
        { tema: TEMA_A, projeto_id: 'proj1', valor: 1000,
          status: 'devolvido', criadoPor: CP_1.uid }),
    ]);
  });
});

/** setDoc cru, sem passar pelo tipo do SDK modular no contexto privilegiado. */
async function setDocRaw(db: any, caminho: string, dados: object) {
  const partes = caminho.split('/');
  const { doc: d, setDoc: s } = await import('firebase/firestore');
  return s(d(db, ...(partes as [string, ...string[]])), dados);
}

function comoUsuario(u: { uid: string }) {
  return testEnv.authenticatedContext(u.uid).firestore();
}

function ler(db: any, caminho: string) {
  const partes = caminho.split('/');
  return getDoc(doc(db, ...(partes as [string, ...string[]])));
}

// ── Faixa REDE ──────────────────────────────────────────────────────────
describe('Faixa REDE — contexto que todo membro precisa', () => {
  it('Coord. de Tema le o painel', async () => {
    await assertSucceeds(ler(comoUsuario(CT_A), `redes/${REDE}/painel/config`));
  });

  it('Coord. de Projeto le o tema e o plano de acao', async () => {
    await assertSucceeds(ler(comoUsuario(CP_1), `redes/${REDE}/temas/pa1`));
    // A acao e' de OUTRO tema que nao o dele? Nao importa: o plano de acao e'
    // o que a rede combinou junto, e recorta-lo por IES faria o cartao do tema
    // abrir pela metade para quem nao cadastrou a acao.
    await assertSucceeds(ler(comoUsuario(CP_1), `redes/${REDE}/planos/acaoA`));
  });

  it('quem nao tem vinculo NAO le nem o painel', async () => {
    await assertFails(ler(comoUsuario(FORA), `redes/${REDE}/painel/config`));
  });

  it('vinculo desativado NAO le', async () => {
    await assertFails(ler(comoUsuario(INATIVO), `redes/${REDE}/painel/config`));
  });
});

// ── Faixa RESTRITA ──────────────────────────────────────────────────────
describe('Faixa RESTRITA — dado pessoal e repasse', () => {
  it('Comite Administrativo le beneficiarios', async () => {
    await assertSucceeds(ler(comoUsuario(CA), `redes/${REDE}/beneficiarios/b1`));
  });

  it('Comite Gestor le beneficiarios', async () => {
    await assertSucceeds(ler(comoUsuario(CG), `redes/${REDE}/beneficiarios/b1`));
  });

  it('Coord. de Tema NAO le beneficiarios', async () => {
    await assertFails(ler(comoUsuario(CT_A), `redes/${REDE}/beneficiarios/b1`));
  });

  it('Coord. de Projeto NAO le beneficiarios', async () => {
    await assertFails(ler(comoUsuario(CP_1), `redes/${REDE}/beneficiarios/b1`));
  });

  it('Coord. de Tema NAO le repasses', async () => {
    await assertFails(ler(comoUsuario(CT_A), `redes/${REDE}/repasses/r1`));
  });

  it('Comite Administrativo le repasses', async () => {
    await assertSucceeds(ler(comoUsuario(CA), `redes/${REDE}/repasses/r1`));
  });
});

// ── Escopo por tema ─────────────────────────────────────────────────────
describe('Escopo — Coord. de Tema so ve o tema dele', () => {
  it('le a bolsa do proprio tema', async () => {
    await assertSucceeds(ler(comoUsuario(CT_A), `redes/${REDE}/bolsas/bolsaA`));
  });

  it('NAO le a bolsa de outro tema', async () => {
    await assertFails(ler(comoUsuario(CT_A), `redes/${REDE}/bolsas/bolsaB`));
  });

  it('le o convenio do proprio tema', async () => {
    await assertSucceeds(ler(comoUsuario(CT_A), `redes/${REDE}/convenios/convA`));
  });

  it('NAO le o convenio de outro tema', async () => {
    await assertFails(ler(comoUsuario(CT_A), `redes/${REDE}/convenios/convB`));
  });

  it('o coordenador do outro tema enxerga o espelho disso', async () => {
    await assertSucceeds(ler(comoUsuario(CT_B), `redes/${REDE}/bolsas/bolsaB`));
    await assertFails(ler(comoUsuario(CT_B), `redes/${REDE}/bolsas/bolsaA`));
  });

  it('NAO le documento sem tema numa colecao de escopo', async () => {
    // Documento orfao nao pode virar porta dos fundos: sem ligacao, ninguem
    // de escopo le. Quem precisa dele e' CA/CG, que veem tudo.
    await assertFails(ler(comoUsuario(CT_A), `redes/${REDE}/bolsas/orfa`));
  });
});

// ── Escopo por projeto ──────────────────────────────────────────────────
describe('Escopo — Coord. de Projeto so ve o projeto dele', () => {
  it('le a bolsa do proprio projeto', async () => {
    await assertSucceeds(ler(comoUsuario(CP_1), `redes/${REDE}/bolsas/bolsaA`));
  });

  it('NAO le a bolsa de outro projeto', async () => {
    await assertFails(ler(comoUsuario(CP_1), `redes/${REDE}/bolsas/bolsaB`));
  });

  it('le o convenio do proprio TEMA — todo projeto pertence a um tema', async () => {
    await assertSucceeds(ler(comoUsuario(CP_1), `redes/${REDE}/convenios/convA`));
  });

  it('NAO le o convenio de outro tema', async () => {
    await assertFails(ler(comoUsuario(CP_1), `redes/${REDE}/convenios/convB`));
  });
});

// ── CA e CG seguem vendo tudo ───────────────────────────────────────────
describe('Comite Administrativo e Gestor nao sao aparados', () => {
  it('CA le bolsa de qualquer tema', async () => {
    await assertSucceeds(ler(comoUsuario(CA), `redes/${REDE}/bolsas/bolsaA`));
    await assertSucceeds(ler(comoUsuario(CA), `redes/${REDE}/bolsas/bolsaB`));
  });

  it('CG le bolsa de qualquer tema, inclusive a orfa', async () => {
    await assertSucceeds(ler(comoUsuario(CG), `redes/${REDE}/bolsas/bolsaB`));
    await assertSucceeds(ler(comoUsuario(CG), `redes/${REDE}/bolsas/orfa`));
  });
});

// ── O eixo da IES ───────────────────────────────────────────────────────
//
// Numa rede de varias instituicoes, "Comite Administrativo" nao e' um cargo
// so'. Cada IES tem o seu, e cada um responde pela sua casa; quem responde
// pelo conjunto e' o da coordenadora. Antes disto, o CA de uma associada lia o
// orcamento, a producao e a folha de pagamento de todas as outras — que numa
// rede de concorrentes por recurso e' exatamente o que nao pode.
describe('IES — o CA de associada ve so a propria instituicao', () => {
  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await Promise.all([
        setDocRaw(db, `redes/${REDE}/convenios/daCoord`,
          { titulo: 'da coordenadora', ies: IES_COORD, ordem: 1 }),
        setDocRaw(db, `redes/${REDE}/convenios/daAssoc`,
          { titulo: 'da associada', ies: IES_ASSOC, ordem: 2 }),
        setDocRaw(db, `redes/${REDE}/beneficiarios/benefCoord`,
          { nome: 'pessoa da coordenadora', ies: IES_COORD }),
        setDocRaw(db, `redes/${REDE}/beneficiarios/benefAssoc`,
          { nome: 'pessoa da associada', ies: IES_ASSOC }),
      ]);
    });
  });

  it('le o convenio da propria IES', async () => {
    await assertSucceeds(ler(comoUsuario(CA_ASSOC), `redes/${REDE}/convenios/daAssoc`));
  });

  it('NAO le o convenio da outra IES', async () => {
    await assertFails(ler(comoUsuario(CA_ASSOC), `redes/${REDE}/convenios/daCoord`));
  });

  it('o CA da coordenadora le os dois', async () => {
    await assertSucceeds(ler(comoUsuario(CA), `redes/${REDE}/convenios/daAssoc`));
    await assertSucceeds(ler(comoUsuario(CA), `redes/${REDE}/convenios/daCoord`));
  });

  it('faixa restrita segue o mesmo corte: a folha da propria casa, so', async () => {
    await assertSucceeds(ler(comoUsuario(CA_ASSOC), `redes/${REDE}/beneficiarios/benefAssoc`));
    await assertFails(ler(comoUsuario(CA_ASSOC), `redes/${REDE}/beneficiarios/benefCoord`));
  });

  it('o Comite Gestor continua vendo a rede inteira', async () => {
    // Ele e' a instancia de governanca DA REDE, com representantes de todas as
    // instituicoes — nao e' de uma delas, mesmo tendo IES de origem.
    await assertSucceeds(ler(comoUsuario(CG), `redes/${REDE}/convenios/daCoord`));
    await assertSucceeds(ler(comoUsuario(CG), `redes/${REDE}/convenios/daAssoc`));
  });

  it('documento sem `ies` some para a associada, e fica com quem responde pela rede', async () => {
    // Fail-closed de proposito: dado sem dono declarado nao vaza para uma IES
    // qualquer. Quem o enxerga e' quem responde pelo conjunto, ate' alguem
    // dizer de quem e'.
    await assertFails(ler(comoUsuario(CA_ASSOC), `redes/${REDE}/bolsas/orfa`));
    await assertSucceeds(ler(comoUsuario(CA), `redes/${REDE}/bolsas/orfa`));
  });
});

// ── Escalada de privilégio: o que a revisão adversarial encontrou ───────
//
// Cada caso aqui reproduz um caminho REAL de escalada que existia antes da
// correção. Não são hipóteses: os quatro primeiros foram reproduzidos em
// emulador contra a árvore de trabalho.
describe('Escalada — o vínculo não pode ser reescrito pelo próprio dono', () => {
  it('coord_projeto NAO se promove a comite_administrativo', async () => {
    // O match generico /{colecao}/{docId} casava tambem com `membros`, e como
    // match e' OR, o `allow write: if false` do match especifico nao valia.
    const db = comoUsuario(CP_1);
    const { setDoc } = await import('firebase/firestore');
    await assertFails(setDoc(
      doc(db, 'redes', REDE, 'membros', CP_1.uid),
      { papel: 'comite_administrativo', ativo: true },
      { merge: true },
    ));
  });

  it('coord_tema NAO desativa o Comite Administrativo', async () => {
    const db = comoUsuario(CT_A);
    const { setDoc } = await import('firebase/firestore');
    await assertFails(setDoc(
      doc(db, 'redes', REDE, 'membros', CA.uid), { ativo: false }, { merge: true },
    ));
  });

  it('cada um le o proprio vinculo — o gate depende disso', async () => {
    await assertSucceeds(ler(comoUsuario(CT_A), `redes/${REDE}/membros/${CT_A.uid}`));
  });

  it('coord_tema NAO le o vinculo alheio (faixa restrita)', async () => {
    await assertFails(ler(comoUsuario(CT_A), `redes/${REDE}/membros/${CA.uid}`));
  });

  it('Comite Administrativo le o vinculo de todos', async () => {
    await assertSucceeds(ler(comoUsuario(CA), `redes/${REDE}/membros/${CT_A.uid}`));
  });
});

// ── Quadro de pessoal: quem responde por quem ───────────────────────────
//
// O CA da coordenadora presta contas pela rede e ve o quadro inteiro. O de
// uma associada administra a propria instituicao: ate' aqui ele so' alcancava
// o proprio vinculo (`request.auth.uid == uid`) e a tela de membros dele vinha
// vazia — sem lista, nao ha' a quem desativar nem para quem reenviar convite.
describe('Membros — o CA de associada ve a propria IES, e so ela', () => {
  it('CA de associada le o vinculo de quem e da mesma IES', async () => {
    // CG tem ies_origem = IES_ASSOC, a mesma do CA_ASSOC.
    await assertSucceeds(ler(comoUsuario(CA_ASSOC), `redes/${REDE}/membros/${CG.uid}`));
  });

  it('CA de associada NAO le o vinculo de outra IES', async () => {
    await assertFails(ler(comoUsuario(CA_ASSOC), `redes/${REDE}/membros/${CA.uid}`));
  });

  it('CA de associada NAO le vinculo sem IES declarada', async () => {
    // CT_A nao tem `ies_origem`. Vazio nao casa com vazio: sem dono declarado,
    // o vinculo fica com quem responde pela rede.
    await assertFails(ler(comoUsuario(CA_ASSOC), `redes/${REDE}/membros/${CT_A.uid}`));
  });

  it('CA de associada lista membros filtrando pela propria IES', async () => {
    const { collection, getDocs, query, where } = await import('firebase/firestore');
    const db = comoUsuario(CA_ASSOC);
    await assertSucceeds(getDocs(query(
      collection(db, 'redes', REDE, 'membros'),
      where('ies_origem', '==', IES_ASSOC),
    )));
  });

  it('CA de associada NAO lista os membros sem filtro', async () => {
    const { collection, getDocs } = await import('firebase/firestore');
    const db = comoUsuario(CA_ASSOC);
    await assertFails(getDocs(collection(db, 'redes', REDE, 'membros')));
  });

  it('CA de associada NAO lista filtrando pela IES alheia', async () => {
    const { collection, getDocs, query, where } = await import('firebase/firestore');
    const db = comoUsuario(CA_ASSOC);
    await assertFails(getDocs(query(
      collection(db, 'redes', REDE, 'membros'),
      where('ies_origem', '==', IES_COORD),
    )));
  });

  it('CA da coordenadora lista o quadro inteiro, sem filtro', async () => {
    const { collection, getDocs } = await import('firebase/firestore');
    await assertSucceeds(getDocs(collection(comoUsuario(CA), 'redes', REDE, 'membros')));
  });

  it('coord_tema NAO lista os membros de jeito nenhum', async () => {
    const { collection, getDocs, query, where } = await import('firebase/firestore');
    const db = comoUsuario(CT_A);
    await assertFails(getDocs(query(
      collection(db, 'redes', REDE, 'membros'),
      where('ies_origem', '==', IES_ASSOC),
    )));
  });
});

// ── Pedidos: "Meus pedidos" é meu ───────────────────────────────────────
//
// O Coord. de Projeto ganhou a tela de pedir, e com ela a de acompanhar. A
// consulta do cliente passou a filtrar por `projeto_id`; a regra já aceitava
// as duas ligações, então o que estes casos guardam é que a do vizinho —
// mesmo tema, outro projeto — continua fora.
describe('Pedidos — o Coord. de Projeto vê o do próprio projeto', () => {
  it('le o pedido do proprio projeto', async () => {
    await assertSucceeds(ler(comoUsuario(CP_1), `redes/${REDE}/pedidos/p_meu`));
  });

  it('le o pedido de outro projeto do mesmo tema — a regra casa pelo tema', async () => {
    // A regra é OR: `tema` do vínculo ainda casa. Quem apara é a consulta, no
    // cliente. Fica registrado para nao se tomar o filtro da tela por barreira.
    await assertSucceeds(ler(comoUsuario(CP_1), `redes/${REDE}/pedidos/p_vizinho`));
  });

  it('lista filtrando pelo proprio projeto', async () => {
    const { collection, getDocs, query, where } = await import('firebase/firestore');
    const db = comoUsuario(CP_1);
    await assertSucceeds(getDocs(query(
      collection(db, 'redes', REDE, 'pedidos'),
      where('projeto_id', '==', 'proj1'),
    )));
  });

  it('cria pedido no proprio projeto', async () => {
    const { setDoc } = await import('firebase/firestore');
    await assertSucceeds(setDoc(
      doc(comoUsuario(CP_1), 'redes', REDE, 'pedidos', 'novo1'),
      { tema: TEMA_A, projeto_id: 'proj1', valor: 500, status: 'enviado',
        criadoPor: CP_1.uid },
    ));
  });

  it('NAO cria pedido no projeto de outro', async () => {
    const { setDoc } = await import('firebase/firestore');
    await assertFails(setDoc(
      doc(comoUsuario(CP_1), 'redes', REDE, 'pedidos', 'novo2'),
      { tema: TEMA_B, projeto_id: 'proj9', valor: 500, status: 'enviado',
        criadoPor: CP_1.uid },
    ));
  });

  it('quem responde pela rede le todos os pedidos', async () => {
    await assertSucceeds(ler(comoUsuario(CA), `redes/${REDE}/pedidos/p_vizinho`));
  });
});

// ── Pedido de gasto: quem pede não decide ───────────────────────────────
//
// Com a tela de pedir na mão do Coord. de Projeto, o escopo sozinho deixava o
// ciclo inteiro do dinheiro numa credencial só: ele criava, se aprovava e
// marcava a prestação como aprovada. E como a cláusula dele em `noEscopoCom` é
// OR (projeto OU tema), o pedido do vizinho de tema — outro projeto, outra IES
// no documento — também cabia. Cada caso aqui foi medido em emulador contra a
// árvore ANTES da correção, e passava.
describe('Pedidos — quem pede não aprova, e mexe só no que é dele', () => {
  const meuPedido = { tema: TEMA_A, projeto_id: 'proj1', valor: 1000,
                      status: 'enviado', criadoPor: CP_1.uid };

  it('cria o proprio pedido como rascunho', async () => {
    const { setDoc } = await import('firebase/firestore');
    await assertSucceeds(setDoc(
      doc(comoUsuario(CP_1), 'redes', REDE, 'pedidos', 'novo_rasc'),
      { ...meuPedido, status: 'rascunho' },
    ));
  });

  it('NAO cria pedido ja aprovado', async () => {
    const { setDoc } = await import('firebase/firestore');
    await assertFails(setDoc(
      doc(comoUsuario(CP_1), 'redes', REDE, 'pedidos', 'novo_aprov'),
      { ...meuPedido, status: 'aprovado' },
    ));
  });

  it('NAO cria pedido em nome de outra pessoa', async () => {
    const { setDoc } = await import('firebase/firestore');
    await assertFails(setDoc(
      doc(comoUsuario(CP_1), 'redes', REDE, 'pedidos', 'novo_alheio'),
      { ...meuPedido, status: 'enviado', criadoPor: CA.uid },
    ));
  });

  it('NAO aprova o proprio pedido', async () => {
    const { updateDoc } = await import('firebase/firestore');
    await assertFails(updateDoc(
      doc(comoUsuario(CP_1), 'redes', REDE, 'pedidos', 'meu_env'),
      { status: 'aprovado' },
    ));
  });

  it('NAO marca a propria prestacao como aprovada', async () => {
    const { updateDoc } = await import('firebase/firestore');
    await assertFails(updateDoc(
      doc(comoUsuario(CP_1), 'redes', REDE, 'pedidos', 'meu_env'),
      { status: 'prest_aprovada' },
    ));
  });

  it('reenvia o proprio pedido depois de devolvido', async () => {
    const { updateDoc } = await import('firebase/firestore');
    await assertSucceeds(updateDoc(
      doc(comoUsuario(CP_1), 'redes', REDE, 'pedidos', 'meu_dev'),
      { status: 'enviado', valor: 900 },
    ));
  });

  it('NAO altera o proprio pedido depois de enviado', async () => {
    const { updateDoc } = await import('firebase/firestore');
    await assertFails(updateDoc(
      doc(comoUsuario(CP_1), 'redes', REDE, 'pedidos', 'meu_env'),
      { valor: 999999 },
    ));
  });

  it('NAO altera o pedido do vizinho de tema', async () => {
    const { updateDoc } = await import('firebase/firestore');
    await assertFails(updateDoc(
      doc(comoUsuario(CP_1), 'redes', REDE, 'pedidos', 'p_vizinho'),
      { valor: 1, status: 'aprovado' },
    ));
  });

  it('NAO apaga pedido nenhum — nem o proprio', async () => {
    const { deleteDoc } = await import('firebase/firestore');
    await assertFails(deleteDoc(doc(comoUsuario(CP_1), 'redes', REDE, 'pedidos', 'p_vizinho')));
    await assertFails(deleteDoc(doc(comoUsuario(CP_1), 'redes', REDE, 'pedidos', 'meu_env')));
    await assertFails(deleteDoc(doc(comoUsuario(CA), 'redes', REDE, 'pedidos', 'p_meu')));
  });

  it('o Comite Administrativo aprova', async () => {
    const { updateDoc } = await import('firebase/firestore');
    await assertSucceeds(updateDoc(
      doc(comoUsuario(CA), 'redes', REDE, 'pedidos', 'meu_env'),
      { status: 'aprovado' },
    ));
  });

  it('o autor nao transfere o pedido para outro dono', async () => {
    const { updateDoc } = await import('firebase/firestore');
    await assertFails(updateDoc(
      doc(comoUsuario(CP_1), 'redes', REDE, 'pedidos', 'meu_dev'),
      { criadoPor: CT_A.uid },
    ));
  });
});

describe('Escrita — não pode virar leitura', () => {
  it('coord_tema NAO reetiqueta a bolsa de outro tema para si', async () => {
    // Sem escopo na escrita, ele mudaria `tema` para o dele e leria em seguida.
    const db = comoUsuario(CT_A);
    const { updateDoc } = await import('firebase/firestore');
    await assertFails(updateDoc(
      doc(db, 'redes', REDE, 'bolsas', 'bolsaB'), { tema: TEMA_A },
    ));
  });

  it('coord_tema NAO empurra a propria bolsa para outro tema', async () => {
    const db = comoUsuario(CT_A);
    const { updateDoc } = await import('firebase/firestore');
    await assertFails(updateDoc(
      doc(db, 'redes', REDE, 'bolsas', 'bolsaA'), { tema: TEMA_B },
    ));
  });

  it('coord_tema escreve na propria bolsa sem mexer no tema', async () => {
    const db = comoUsuario(CT_A);
    const { updateDoc } = await import('firebase/firestore');
    await assertSucceeds(updateDoc(
      doc(db, 'redes', REDE, 'bolsas', 'bolsaA'), { situacao: 'implementada' },
    ));
  });

  it('coord_tema NAO escreve em repasses (faixa restrita)', async () => {
    const db = comoUsuario(CT_A);
    const { setDoc } = await import('firebase/firestore');
    await assertFails(setDoc(
      doc(db, 'redes', REDE, 'repasses', 'r1'), { numero_auxpe: '999' }, { merge: true },
    ));
  });

  it('Comite Administrativo escreve em repasses', async () => {
    const db = comoUsuario(CA);
    const { setDoc } = await import('firebase/firestore');
    await assertSucceeds(setDoc(
      doc(db, 'redes', REDE, 'repasses', 'r1'), { numero_auxpe: '999' }, { merge: true },
    ));
  });
});

describe('Escopo nulo não casa com escopo nulo', () => {
  it('coordenador SEM tema_id nao le documento de tema nulo', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDocRaw(db, `redes/${REDE}/membros/uid_sem_escopo`,
        { uid: 'uid_sem_escopo', papel: 'coord_tema', tema_id: null, ativo: true });
      await setDocRaw(db, `redes/${REDE}/bolsas/tema_nulo`, { tema: null, valor: 1 });
    });
    await assertFails(ler(comoUsuario({ uid: 'uid_sem_escopo' }),
      `redes/${REDE}/bolsas/tema_nulo`));
  });
});

describe('usuarios — a colecao de topo e fechada ao client', () => {
  // No portal da UFG esta colecao era auto-sincronizada no login, e o proprio
  // usuario gravava nome e foto. Neste produto ela NAO tem `match` nenhum, o
  // que a fecha por ausencia — o mais estreito que existe.
  //
  // Nao e' perda de recurso: quem grava aqui e' `criarRede`/`cadastrarMembro`
  // pelo Admin SDK, que ignora as regras, e o frontend nunca toca esta colecao
  // — `carregar('usuarios')` resolve para `redes/{rede}/usuarios`, a subcolecao
  // do inquilino, e nao para esta.
  //
  // O que estes testes guardam: `role` alimenta `isBossOrAdmin()`, que e' uma
  // porta para tudo. Com login por link de e-mail, "autenticado" e' qualquer
  // pessoa com um endereco.
  it('autenticado NAO se da role admin no proprio documento', async () => {
    const db = comoUsuario(FORA);
    const { setDoc } = await import('firebase/firestore');
    await assertFails(setDoc(
      doc(db, 'usuarios', FORA.uid), { role: 'admin', email: 'x@y.br' }, { merge: true },
    ));
  });

  it('autenticado NAO se da authz_redes_ca_cg', async () => {
    const db = comoUsuario(FORA);
    const { setDoc } = await import('firebase/firestore');
    await assertFails(setDoc(
      doc(db, 'usuarios', FORA.uid), { authz_redes_ca_cg: [REDE] }, { merge: true },
    ));
  });

  it('autenticado NAO escreve nem o proprio nome — a colecao inteira e fechada', async () => {
    const db = comoUsuario(FORA);
    const { setDoc } = await import('firebase/firestore');
    await assertFails(setDoc(
      doc(db, 'usuarios', FORA.uid),
      { nome: 'Fulano', photoURL: 'https://x/y.png', email: 'x@y.br' },
      { merge: true },
    ));
  });
});

// ── Projetos: quem coordena o tema manda nos projetos dele ──────────────
describe('Projetos — o Coord. de Tema cria e edita os do próprio tema', () => {
  it('cria projeto no proprio tema', async () => {
    const db = comoUsuario(CT_A);
    const { setDoc } = await import('firebase/firestore');
    await assertSucceeds(setDoc(doc(db, 'redes', REDE, 'projetos', 'novo'),
      { nome: 'Projeto A', tema: TEMA_A, ies: 'UFG' }));
  });

  it('NAO cria projeto em outro tema', async () => {
    const db = comoUsuario(CT_A);
    const { setDoc } = await import('firebase/firestore');
    await assertFails(setDoc(doc(db, 'redes', REDE, 'projetos', 'intruso'),
      { nome: 'Projeto B', tema: TEMA_B }));
  });

  it('NAO cria projeto sem tema', async () => {
    // Sem tema o projeto ficaria fora de qualquer escopo — e visivel a quem
    // ve tudo, o que e' o contrario do que o coordenador queria.
    const db = comoUsuario(CT_A);
    const { setDoc } = await import('firebase/firestore');
    await assertFails(setDoc(doc(db, 'redes', REDE, 'projetos', 'orfao'),
      { nome: 'Sem tema' }));
  });

  it('NAO puxa para si o projeto de outro tema', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDocRaw(ctx.firestore(), `redes/${REDE}/projetos/doB`,
        { nome: 'Do tema B', tema: TEMA_B });
    });
    const db = comoUsuario(CT_A);
    const { updateDoc } = await import('firebase/firestore');
    await assertFails(updateDoc(doc(db, 'redes', REDE, 'projetos', 'doB'), { tema: TEMA_A }));
  });

  it('NAO empurra o proprio projeto para outro tema', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDocRaw(ctx.firestore(), `redes/${REDE}/projetos/doA`,
        { nome: 'Do tema A', tema: TEMA_A });
    });
    const db = comoUsuario(CT_A);
    const { updateDoc } = await import('firebase/firestore');
    await assertFails(updateDoc(doc(db, 'redes', REDE, 'projetos', 'doA'), { tema: TEMA_B }));
  });

  it('edita o proprio projeto sem mexer no tema', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDocRaw(ctx.firestore(), `redes/${REDE}/projetos/doA2`,
        { nome: 'Do tema A', tema: TEMA_A });
    });
    const db = comoUsuario(CT_A);
    const { updateDoc } = await import('firebase/firestore');
    await assertSucceeds(updateDoc(doc(db, 'redes', REDE, 'projetos', 'doA2'),
      { status: 'em_andamento', tema: TEMA_A }));
  });

  it('Coord. de Projeto NAO cria projeto', async () => {
    const db = comoUsuario(CP_1);
    const { setDoc } = await import('firebase/firestore');
    await assertFails(setDoc(doc(db, 'redes', REDE, 'projetos', 'porCP'),
      { nome: 'X', tema: TEMA_A }));
  });

  it('Comite Administrativo cria em qualquer tema', async () => {
    const db = comoUsuario(CA);
    const { setDoc } = await import('firebase/firestore');
    await assertSucceeds(setDoc(doc(db, 'redes', REDE, 'projetos', 'porCA'),
      { nome: 'X', tema: TEMA_B }));
  });
});

// ── O tema: criar e editar nao tem o mesmo dono ─────────────────────────
//
// `temas` tem `match` proprio em `firestore.rules`, e e' por isso: o generico
// decide os tres atos de uma vez, e aqui criar e' da IES coordenadora enquanto
// editar tambem e' de quem coordena o tema.
describe('Tema estrategico — quem cria nao e quem completa', () => {
  it('CA da coordenadora CRIA tema', async () => {
    const db = comoUsuario(CA);
    const { setDoc } = await import('firebase/firestore');
    await assertSucceeds(setDoc(doc(db, 'redes', REDE, 'temas', 'novoCA'),
      { nome: 'Tema novo', numero: 3 }));
  });

  it('CA de ASSOCIADA nao cria tema', async () => {
    // Quais sao os temas e' o desenho da rede, e esta' na proposta que a
    // coordenadora assinou. Acrescentar um seria acrescentar um compromisso a
    // rede inteira. Antes desta regra `ehAdministrativo` deixava passar.
    const db = comoUsuario(CA_ASSOC);
    const { setDoc } = await import('firebase/firestore');
    await assertFails(setDoc(doc(db, 'redes', REDE, 'temas', 'novoAssoc'),
      { nome: 'Tema da associada', numero: 4 }));
  });

  it('Comite Gestor nao cria tema, mas EDITA', async () => {
    const db = comoUsuario(CG);
    const { setDoc, updateDoc } = await import('firebase/firestore');
    await assertFails(setDoc(doc(db, 'redes', REDE, 'temas', 'novoCG'),
      { nome: 'Tema do CG', numero: 5 }));
    await assertSucceeds(updateDoc(doc(db, 'redes', REDE, 'temas', 'pa1'),
      { objetivos: 'Objetivo escrito pelo CG' }));
  });

  it('Coord. de Tema completa o PROPRIO tema', async () => {
    const db = comoUsuario(CT_A);
    const { updateDoc } = await import('firebase/firestore');
    await assertSucceeds(updateDoc(doc(db, 'redes', REDE, 'temas', 'pa1'),
      { ods: [3, 4], politicas: ['PNEDH'] }));
  });

  it('Coord. de Tema NAO edita o tema de outro', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDocRaw(ctx.firestore(), `redes/${REDE}/temas/paB`,
        { nome: TEMA_B, numero: 2 });
    });
    const db = comoUsuario(CT_A);
    const { updateDoc } = await import('firebase/firestore');
    await assertFails(updateDoc(doc(db, 'redes', REDE, 'temas', 'paB'), { ods: [1] }));
  });

  it('Coord. de Tema NAO renomeia o proprio tema', async () => {
    // O nome e a chave: orcamento, plano, projeto e producao se ligam por ele,
    // e o vinculo de quem coordena guarda o NOME, nao o id do documento.
    const db = comoUsuario(CT_A);
    const { updateDoc } = await import('firebase/firestore');
    await assertFails(updateDoc(doc(db, 'redes', REDE, 'temas', 'pa1'), { nome: 'Outro' }));
  });

  it('Coord. de Tema NAO cria tema', async () => {
    const db = comoUsuario(CT_A);
    const { setDoc } = await import('firebase/firestore');
    await assertFails(setDoc(doc(db, 'redes', REDE, 'temas', 'porCT'),
      { nome: 'Tema do CT', numero: 6 }));
  });

  // ── O nome nao muda, e para ninguem ──────────────────────────────────
  //
  // Ele e' a chave: `planos.tema`, `projetos.tema`, `orcamento.nome`,
  // `bolsas.tema`, `producao_cientifica.tema` e o `tema_id` de cada
  // Coordenacao de Tema apontam para ele por TEXTO. Regra do Firestore nao faz
  // join nem cascata: renomear o tema desliga os cinco de uma vez, em
  // silencio, e o tema reaparece vazio com o dado dele orfao atras do nome
  // antigo.
  //
  // Antes so' o Coord. de Tema era barrado, e por efeito colateral das duas
  // comparacoes com o `tema_id` dele. Quem responde pela rede renomeava a
  // vontade.
  it('CA da coordenadora NAO renomeia o tema', async () => {
    const db = comoUsuario(CA);
    const { updateDoc } = await import('firebase/firestore');
    await assertFails(updateDoc(doc(db, 'redes', REDE, 'temas', 'pa1'),
      { nome: 'Outro nome' }));
  });

  it('Comite Gestor NAO renomeia o tema', async () => {
    const db = comoUsuario(CG);
    const { updateDoc } = await import('firebase/firestore');
    await assertFails(updateDoc(doc(db, 'redes', REDE, 'temas', 'pa1'),
      { nome: 'Outro nome' }));
  });

  it('mas edita o resto do tema sem tocar no nome', async () => {
    // A trava e' do CAMPO, e nao do documento: reescrever o mesmo nome junto
    // com o resto passa, que e' o que o `merge` do formulario faz.
    const db = comoUsuario(CA);
    const { setDoc } = await import('firebase/firestore');
    await assertSucceeds(setDoc(doc(db, 'redes', REDE, 'temas', 'pa1'),
      { nome: TEMA_A, objetivos: 'Objetivo novo' }, { merge: true }));
  });

  // ── Apagar ───────────────────────────────────────────────────────────
  it('CA da coordenadora apaga o tema', async () => {
    const db = comoUsuario(CA);
    const { deleteDoc } = await import('firebase/firestore');
    await assertSucceeds(deleteDoc(doc(db, 'redes', REDE, 'temas', 'pa1')));
  });

  it('CA de associada NAO apaga o tema', async () => {
    const db = comoUsuario(CA_ASSOC);
    const { deleteDoc } = await import('firebase/firestore');
    await assertFails(deleteDoc(doc(db, 'redes', REDE, 'temas', 'pa1')));
  });

  it('Comite Gestor NAO apaga o tema', async () => {
    const db = comoUsuario(CG);
    const { deleteDoc } = await import('firebase/firestore');
    await assertFails(deleteDoc(doc(db, 'redes', REDE, 'temas', 'pa1')));
  });

  it('Coord. de Tema NAO apaga o proprio tema', async () => {
    // Ele COMPLETA o tema; quem o desfaz e' quem o criou. Tema apagado leva
    // junto o vinculo de quem o coordena — inclusive o dele.
    const db = comoUsuario(CT_A);
    const { deleteDoc } = await import('firebase/firestore');
    await assertFails(deleteDoc(doc(db, 'redes', REDE, 'temas', 'pa1')));
  });
});

// ── A acao do plano de acao ─────────────────────────────────────────────
//
// Passa pelo `match` generico, com a excecao de `podeEscreverNaFaixaRede`: e'
// so' aqui que o Coord. de Tema escreve, e a comparacao e' `planos.tema`
// contra o `tema_id` do vinculo — nas duas pontas.
describe('Plano de acao — a acao tem dono, e o tema nao tinha como dar', () => {
  it('Coord. de Tema cria acao NO PROPRIO tema', async () => {
    const db = comoUsuario(CT_A);
    const { setDoc } = await import('firebase/firestore');
    await assertSucceeds(setDoc(doc(db, 'redes', REDE, 'planos', 'nova'),
      { tema: TEMA_A, titulo: 'Missao tecnica', ies: IES_COORD }));
  });

  it('Coord. de Tema NAO cria acao no tema de outro', async () => {
    const db = comoUsuario(CT_A);
    const { setDoc } = await import('firebase/firestore');
    await assertFails(setDoc(doc(db, 'redes', REDE, 'planos', 'novaB'),
      { tema: TEMA_B, titulo: 'Acao alheia', ies: IES_COORD }));
  });

  it('Coord. de Tema NAO move a acao dele para outro tema', async () => {
    // As duas pontas, o documento como esta' e como ficara'. Sem a segunda ele
    // reetiquetaria a propria acao para o tema do vizinho.
    const db = comoUsuario(CT_A);
    const { updateDoc } = await import('firebase/firestore');
    await assertFails(updateDoc(doc(db, 'redes', REDE, 'planos', 'acaoA'),
      { tema: TEMA_B }));
  });

  it('CA de ASSOCIADA cadastra acao — e e para isso que a acao tem `ies`', async () => {
    // Coordenadora e associadas cadastram acoes no MESMO tema. Era isto que o
    // array `planos[]` dentro do tema nao sabia fazer: permissao no Firestore
    // e' por documento, e nao por elemento de array.
    const db = comoUsuario(CA_ASSOC);
    const { setDoc } = await import('firebase/firestore');
    await assertSucceeds(setDoc(doc(db, 'redes', REDE, 'planos', 'daAssoc'),
      { tema: TEMA_A, titulo: 'Acao da associada', ies: IES_ASSOC }));
  });

  it('Coord. de Projeto NAO escreve no plano de acao', async () => {
    const db = comoUsuario(CP_1);
    const { setDoc } = await import('firebase/firestore');
    await assertFails(setDoc(doc(db, 'redes', REDE, 'planos', 'novoCP'),
      { tema: TEMA_A, titulo: 'Acao do CP' }));
  });

  it('Coord. de Tema NAO escreve no painel nem em termos', async () => {
    const db = comoUsuario(CT_A);
    const { setDoc } = await import('firebase/firestore');
    await assertFails(setDoc(doc(db, 'redes', REDE, 'painel', 'config'),
      { periodo_inicio: '2020-01' }, { merge: true }));
    await assertFails(setDoc(doc(db, 'redes', REDE, 'termos', 'novo'), { tipo: 'outorga_rede' }));
  });

  it('Comite Gestor escreve na faixa REDE', async () => {
    const db = comoUsuario(CG);
    const { setDoc } = await import('firebase/firestore');
    await assertSucceeds(setDoc(doc(db, 'redes', REDE, 'planos', 'porCG'),
      { tema: TEMA_B, titulo: 'Acao do CG' }));
  });

  // ── Apagar a acao ────────────────────────────────────────────────────
  //
  // Aqui, diferente do tema, quem coordena APAGA a propria: a acao e' plano de
  // trabalho, muda enquanto o programa corre, e o Coord. de Tema que cadastrou
  // uma errada nao precisa de fila para desfaze-la. O que ele nao alcanca e' a
  // do vizinho.
  it('Coord. de Tema apaga a acao do PROPRIO tema', async () => {
    const db = comoUsuario(CT_A);
    const { deleteDoc } = await import('firebase/firestore');
    await assertSucceeds(deleteDoc(doc(db, 'redes', REDE, 'planos', 'acaoA')));
  });

  it('Coord. de Tema NAO apaga acao de outro tema', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDocRaw(ctx.firestore(), `redes/${REDE}/planos/acaoB`,
        { tema: TEMA_B, ies: IES_ASSOC, titulo: 'Acao do tema B' });
    });
    const db = comoUsuario(CT_A);
    const { deleteDoc } = await import('firebase/firestore');
    await assertFails(deleteDoc(doc(db, 'redes', REDE, 'planos', 'acaoB')));
  });

  it('Coord. de Projeto NAO apaga acao nenhuma', async () => {
    const db = comoUsuario(CP_1);
    const { deleteDoc } = await import('firebase/firestore');
    await assertFails(deleteDoc(doc(db, 'redes', REDE, 'planos', 'acaoA')));
  });
});
