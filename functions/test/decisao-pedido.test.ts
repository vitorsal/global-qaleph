/**
 * Quem decide um pedido de gasto.
 *
 * Era `ehAdministrativo`, que inclui o Comite Gestor. Mas o CG executa as
 * rubricas institucionais — acoes institucionais e missoes do proprio comite —
 * e podia, na mesma credencial, abrir o pedido e dizer sim a ele. A decisao
 * passou a ser so' do Comite Administrativo.
 *
 * O que estes casos seguram, e por que cada um existe:
 *
 *   1. O CG NAO aprova. E' o pedido do usuario, e sem caso negativo a regra
 *      volta sozinha na proxima leitura — `ehDecisorDePedido` e
 *      `ehAdministrativo` sao quase iguais e ficam lado a lado no arquivo.
 *   2. O CG continua PEDINDO e LENDO. Tirar o "sim" nao podia tirar o resto.
 *   3. O CA de ASSOCIADA decide o pedido da SUA IES, e nao o de outra. Com o
 *      CG fora, essa fronteira deixou de ter folga: antes ele cobria tudo.
 *   4. A PLATAFORMA decide. Sem ela, uma rede sem CA ativo ficaria com a fila
 *      parada e sem saida pela interface — o bloco de `pedidos` nao tinha o
 *      desvio de plataforma que o resto do arquivo tem.
 *   5. O AUTOR reenvia o que foi devolvido. E' a outra metade do conserto: de
 *      nada adianta a tela abrir o formulario se a regra recusar a gravacao.
 *
 * Runner: node:test (Node 22 builtin). Executar via:
 *   npm run test:decisao:emulator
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
import { doc, setDoc, updateDoc, getDoc } from 'firebase/firestore';

const PROJECT_ID = 'demo-capes-decisao';
const FIRESTORE_RULES = readFileSync(
  resolve(process.cwd(), '..', 'firestore.rules'),
  'utf8',
);

let testEnv: RulesTestEnvironment;

const REDE = 'redeteste';
const IES_COORD = 'UFG';
const IES_ASSOC = 'UNIFESP';
const TEMA = 'Saude';

const CA = { uid: 'uid_ca' };          // comite_administrativo, coordenadora
const CA_ASSOC = { uid: 'uid_ca2' };   // comite_administrativo, associada
const CG = { uid: 'uid_cg' };          // comite_gestor
const CP = { uid: 'uid_cp' };          // coord_projeto — quem pede
const PLAT = { uid: 'uid_plat' };      // custom claim plataforma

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

const como = (u: { uid: string }) => testEnv.authenticatedContext(u.uid).firestore();
const comoPlataforma = () =>
  testEnv.authenticatedContext(PLAT.uid, { plataforma: true }).firestore();
const ped = (db: any, id: string) => doc(db, 'redes', REDE, 'pedidos', id);

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await crua(db, `redes/${REDE}`,
      { nome: 'Rede de teste', sigla: 'RT', ativa: true, ies_coordenadora: IES_COORD });
    await crua(db, `redes/${REDE}/membros/${CA.uid}`,
      { uid: CA.uid, papel: 'comite_administrativo', ies_origem: IES_COORD, ativo: true });
    await crua(db, `redes/${REDE}/membros/${CA_ASSOC.uid}`,
      { uid: CA_ASSOC.uid, papel: 'comite_administrativo', ies_origem: IES_ASSOC, ativo: true });
    await crua(db, `redes/${REDE}/membros/${CG.uid}`,
      { uid: CG.uid, papel: 'comite_gestor', ies_origem: IES_ASSOC, ativo: true });
    await crua(db, `redes/${REDE}/membros/${CP.uid}`,
      { uid: CP.uid, papel: 'coord_projeto', projeto_id: 'proj1',
        tema_id: TEMA, ies_origem: IES_COORD, ativo: true });

    const base = {
      criadoPor: CP.uid, projeto_id: 'proj1', tema: TEMA, valor: 1000,
      rubrica: 'manutencao_projetos',
    };
    await crua(db, `redes/${REDE}/pedidos/P00000000`,
      { ...base, status: 'enviado', ies: IES_COORD });
    await crua(db, `redes/${REDE}/pedidos/P00000001`,
      { ...base, status: 'enviado', ies: IES_ASSOC });
    await crua(db, `redes/${REDE}/pedidos/P00000002`,
      { ...base, status: 'devolvido', ies: IES_COORD,
        motivoDevolucao: 'A nota fiscal esta ilegivel.' });
    await crua(db, `redes/${REDE}/pedidos/P00000003`,
      { ...base, status: 'prest_em_analise', ies: IES_COORD });
  });
});

describe('o Comite Gestor nao decide pedido', () => {
  it('NAO aprova', async () => {
    await assertFails(updateDoc(ped(como(CG), 'P00000000'), { status: 'aprovado' }));
  });

  it('NAO devolve nem recusa', async () => {
    await assertFails(updateDoc(ped(como(CG), 'P00000000'),
      { status: 'devolvido', motivoDevolucao: 'faltou nota' }));
    await assertFails(updateDoc(ped(como(CG), 'P00000000'), { status: 'rejeitado' }));
  });

  it('NAO aprova a prestacao de contas', async () => {
    // Sai junto, e de proposito: carimbar o comprovante de um pedido que nao
    // se pode aprovar nao e' meia autoridade, e' autoridade pela porta dos
    // fundos.
    await assertFails(updateDoc(ped(como(CG), 'P00000003'), { status: 'prest_aprovada' }));
  });

  it('NAO decide nem o pedido da propria IES', async () => {
    // O CG deste elenco e' da UNIFESP, e `P00000001` tambem. Se a regra
    // tivesse trocado `ehAdministrativo` por "e' da mesma IES", este caso
    // passaria — e a mudanca seria so' aparente.
    await assertFails(updateDoc(ped(como(CG), 'P00000001'), { status: 'aprovado' }));
  });

  it('mas continua LENDO todo pedido da rede', async () => {
    await assertSucceeds(getDoc(ped(como(CG), 'P00000000')));
    await assertSucceeds(getDoc(ped(como(CG), 'P00000001')));
  });

  it('e continua podendo ABRIR pedido', async () => {
    // Ele executa as rubricas institucionais. Tirar o "sim" nao podia tirar o
    // direito de pedir.
    await assertSucceeds(setDoc(ped(como(CG), 'P00000009'), {
      status: 'enviado', criadoPor: CG.uid, ies: IES_ASSOC,
      projeto_id: 'proj1', tema: TEMA, valor: 500,
    }));
  });

  it('abre pedido INSTITUCIONAL — sem projeto_id e sem tema', async () => {
    // O caso de verdade, e o que faltava. `escopoDeEscrita` (db.js) devolve
    // `{}` para o Comite Gestor, entao o pedido dele NAO nasce com projeto_id
    // nem com tema — o caso acima, com os dois preenchidos, nao e' a forma que
    // a interface produz. Quem o aprova na regra e' `veTudoCom`, que basta o
    // papel.
    await assertSucceeds(setDoc(ped(como(CG), 'P00000010'), {
      status: 'enviado', criadoPor: CG.uid, ies: IES_ASSOC,
      nivel: 'comite_gestor', rubrica: 'acoes_institucionais', valor: 5000,
    }));
  });

  it('e o institucional continua sendo decidido pelo CA da coordenadora', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await crua(ctx.firestore(), `redes/${REDE}/pedidos/P00000011`,
        { status: 'enviado', criadoPor: CG.uid, ies: IES_ASSOC,
          nivel: 'comite_gestor', rubrica: 'acoes_institucionais', valor: 5000 });
    });
    await assertSucceeds(updateDoc(ped(como(CA), 'P00000011'), { status: 'aprovado' }));
    // E o proprio CG segue sem decidir o que ele mesmo pediu.
    await assertFails(updateDoc(ped(como(CG), 'P00000011'), { status: 'aprovado' }));
  });
});

describe('o Comite Administrativo decide', () => {
  it('o CA da coordenadora aprova qualquer pedido da rede', async () => {
    await assertSucceeds(updateDoc(ped(como(CA), 'P00000000'), { status: 'aprovado' }));
    await assertSucceeds(updateDoc(ped(como(CA), 'P00000001'), { status: 'aprovado' }));
  });

  it('o CA de associada decide o pedido da SUA IES', async () => {
    await assertSucceeds(updateDoc(ped(como(CA_ASSOC), 'P00000001'), { status: 'aprovado' }));
  });

  it('o CA de associada NAO decide o pedido de outra IES', async () => {
    // Com o CG fora, esta fronteira deixou de ter folga: antes ele cobria
    // qualquer pedido, e o buraco nunca aparecia.
    await assertFails(updateDoc(ped(como(CA_ASSOC), 'P00000000'), { status: 'aprovado' }));
  });
});

describe('a plataforma continua sendo a saida de emergencia', () => {
  it('ABRE pedido mesmo sem vinculo em `membros`', async () => {
    // O `allow create` tinha o mesmo defeito que o `update`: `noEscopoDaRede`
    // le o doc de membro sem `exists()`, e a plataforma nao tem esse doc.
    await assertSucceeds(setDoc(ped(comoPlataforma(), 'P00000020'), {
      status: 'enviado', criadoPor: PLAT.uid, ies: IES_COORD,
      nivel: 'comite_gestor', rubrica: 'acoes_institucionais', valor: 100,
    }));
  });

  it('mas NAO abre pedido em nome de outra pessoa', async () => {
    await assertFails(setDoc(ped(comoPlataforma(), 'P00000021'), {
      status: 'enviado', criadoPor: CP.uid, ies: IES_COORD, valor: 100,
    }));
  });

  it('decide pedido mesmo sem vinculo em `membros`', async () => {
    // O bloco de `pedidos` chamava `noEscopoDaRede` para todo mundo, e ele faz
    // `get()` no doc de membro sem `exists()`. A plataforma nao tem esse doc:
    // era deref de nulo, e ela era negada. Passava despercebido enquanto o CG
    // decidia qualquer pedido — sempre havia alguem. Sem este desvio, uma rede
    // sem CA ativo ficaria travada sem saida pela interface.
    await assertSucceeds(updateDoc(ped(comoPlataforma(), 'P00000000'), { status: 'aprovado' }));
  });
});

describe('o autor entrega a prestacao de contas', () => {
  // A outra ponta que faltava: `avaliarDocPrestacao` sabia AVALIAR documento de
  // prestacao, e nenhum caminho criava esse documento.
  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      const base = {
        criadoPor: CP.uid, projeto_id: 'proj1', tema: TEMA, ies: IES_COORD,
        valor: 1000, rubrica: 'manutencao_projetos', ano: '2026', nivel: 'projeto',
        attachments: [{ label: 'Nota fiscal', name: 'nf.pdf', url: 'x' }],
      };
      await crua(db, `redes/${REDE}/pedidos/PREST_APROV`, { ...base, status: 'aprovado' });
      await crua(db, `redes/${REDE}/pedidos/PREST_PEND`, { ...base, status: 'prest_pendente' });
      await crua(db, `redes/${REDE}/pedidos/PREST_PENDENCIA`,
        { ...base, status: 'prest_pendencia' });
      await crua(db, `redes/${REDE}/pedidos/PREST_ANALISE`,
        { ...base, status: 'prest_em_analise' });
    });
  });

  const entrega = {
    status: 'prest_em_analise',
    prestacao: { documentos: [{ nome: 'Relatorio', url: 'https://x/y.pdf' }] },
    historico: [{ acao: 'prestacao_enviada', por: CP.uid, em: '2026-04-01' }],
  };

  it('entrega a partir de aprovado — antes do prazo e virtude, nao erro', async () => {
    await assertSucceeds(updateDoc(ped(como(CP), 'PREST_APROV'), entrega));
  });

  it('entrega a partir de prest_pendente', async () => {
    await assertSucceeds(updateDoc(ped(como(CP), 'PREST_PEND'), entrega));
  });

  it('reentrega a partir de prest_pendencia — o Comite recusou e pediu outro', async () => {
    await assertSucceeds(updateDoc(ped(como(CP), 'PREST_PENDENCIA'), entrega));
  });

  it('NAO aprova a propria prestacao', async () => {
    await assertFails(updateDoc(ped(como(CP), 'PREST_ANALISE'),
      { status: 'prest_aprovada' }));
    await assertFails(updateDoc(ped(como(CP), 'PREST_PEND'),
      { status: 'prest_aprovada',
        prestacao: { documentos: [{ nome: 'x', url: 'y', status: 'aprovado' }] } }));
  });

  it('NAO reescreve o pedido aprovado por baixo da entrega', async () => {
    // A trava de verdade e' o `hasOnly`. Sem ela, entregar comprovante seria
    // porta aberta para mudar o valor de um pedido JA APROVADO.
    await assertFails(updateDoc(ped(como(CP), 'PREST_PEND'),
      { ...entrega, valor: 999999 }));
    await assertFails(updateDoc(ped(como(CP), 'PREST_PEND'),
      { ...entrega, rubrica: 'bolsas' }));
    await assertFails(updateDoc(ped(como(CP), 'PREST_PEND'),
      { ...entrega, ano: '2027' }));
    await assertFails(updateDoc(ped(como(CP), 'PREST_PEND'),
      { ...entrega, nivel: 'comite_gestor' }));
    // Nem trocar os anexos que o Comite ja' carimbou.
    await assertFails(updateDoc(ped(como(CP), 'PREST_PEND'),
      { ...entrega, attachments: [] }));
  });

  it('NAO apaga a trilha ao entregar', async () => {
    // `affectedKeys()` e' de primeiro nivel: `historico` na lista permitida
    // significa o array INTEIRO substituivel. Sem a conta de tamanho, o autor
    // apagaria a devolucao que recebeu e escreveria entradas assinadas com o
    // nome do Comite — a unica conferencia cruzada que sobra.
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await crua(ctx.firestore(), `redes/${REDE}/pedidos/COM_TRILHA`,
        { criadoPor: CP.uid, projeto_id: 'proj1', tema: TEMA, ies: IES_COORD,
          valor: 1000, status: 'prest_pendente',
          historico: [
            { acao: 'pedido_enviado', por: CP.uid },
            { acao: 'pedido_aprovado', por: CA.uid },
          ] });
    });
    const doc = (h: unknown[]) => ({
      status: 'prest_em_analise',
      prestacao: { documentos: [{ nome: 'x', url: 'https://b/x.pdf' }] },
      historico: h,
    });
    // Apagar a trilha e comecar outra.
    await assertFails(updateDoc(ped(como(CP), 'COM_TRILHA'),
      doc([{ acao: 'prestacao_enviada', por: CP.uid }])));
    // Trocar as duas por duas forjadas tambem nao — o tamanho tem de SUBIR.
    await assertFails(updateDoc(ped(como(CP), 'COM_TRILHA'),
      doc([{ acao: 'doc_aprovado', por: CA.uid }, { acao: 'doc_aprovado', por: CA.uid }])));
    // Nem empilhar varias de uma vez.
    await assertFails(updateDoc(ped(como(CP), 'COM_TRILHA'),
      doc([{ acao: 'a' }, { acao: 'b' }, { acao: 'c' }, { acao: 'd' }])));
    // Acrescentar UMA, preservando as anteriores: passa.
    await assertSucceeds(updateDoc(ped(como(CP), 'COM_TRILHA'),
      doc([{ acao: 'pedido_enviado', por: CP.uid },
           { acao: 'pedido_aprovado', por: CA.uid },
           { acao: 'prestacao_enviada', por: CP.uid }])));
  });

  it('e quem nao e o autor nao entrega por ele', async () => {
    await assertFails(updateDoc(ped(como(CG), 'PREST_PEND'), entrega));
    await assertFails(updateDoc(ped(como(CA_ASSOC), 'PREST_PEND'), entrega));
  });

  it('o Comite Administrativo continua avaliando', async () => {
    await assertSucceeds(updateDoc(ped(como(CA), 'PREST_ANALISE'),
      { status: 'prest_aprovada' }));
  });
});

describe('o autor conserta o que foi devolvido', () => {
  it('reenvia o pedido devolvido', async () => {
    // A outra metade do conserto da tela: de nada adianta o formulario abrir
    // se a regra recusar a gravacao.
    await assertSucceeds(updateDoc(ped(como(CP), 'P00000002'),
      { status: 'enviado', motivoDevolucao: null }));
  });

  it('mas NAO se aprova', async () => {
    await assertFails(updateDoc(ped(como(CP), 'P00000000'), { status: 'aprovado' }));
    await assertFails(updateDoc(ped(como(CP), 'P00000002'), { status: 'aprovado' }));
  });

  it('e nao mexe no pedido de quem nao e ele', async () => {
    await assertFails(updateDoc(ped(como(CA_ASSOC), 'P00000002'),
      { criadoPor: CA_ASSOC.uid }));
  });
});
