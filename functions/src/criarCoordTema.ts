/**
 * criarCoordTema (callable) — cria um vinculo coord_tema em usuarios/{uid_alvo}.
 *
 * Quem pode chamar:
 *   - CA da IES coordenadora da rede alvo             — apenas para a rede que sua IES coordena
 *
 * admin (role=='admin') NAO ganha bypass: a substituicao/insercao de Coord.
 * de Tema e restrita a CA da IES coordenadora, mesmo para o admin.
 *
 * Em caso de substituicao (tema ja tem coord_tema ativo), encerra o vinculo
 * antigo (data_fim = serverTimestamp) no doc do antigo coordenador antes de
 * criar o novo. Atualiza o campo coord_tema_ativo_uid no tema.
 *
 * A funcao apenas grava — a notificacao ao CG e disparada pelo trigger
 * notificarCGNovoCoordTema (idempotente via campo notificado_em).
 *
 * Payload:
 *   {
 *     uid_alvo: string,         // UID do novo coord_tema
 *     rede: 'riuds' | 'gaia' | 'uniclima',
 *     ies_origem: string,        // slug da IES de origem do novo coord
 *     tema_id: string,           // id do tema (subcol redes/{rede}/temas/{tema_id})
 *     ata_cg_path: string,       // caminho da ata no Storage (atas_cg/{rede}/{vinculoId}.pdf)
 *     observacoes?: string
 *   }
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { db } from "./lib/firebase";
import {
  getRede, getMembro, exigirPodeGerirMembros, montarVinculo, type Membro,
} from "./lib/membros";
import { type Rede } from "./lib/vinculos";

interface Payload {
  uid_alvo: string;
  rede: Rede;
  ies_origem: string;
  tema_id: string;
  ata_cg_path: string;
  observacoes?: string;
}

export const criarCoordTema = onCall<Payload>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Login necessario.");
    }

    const { uid_alvo, rede, ies_origem, tema_id, ata_cg_path, observacoes } = request.data;

    // Validacoes basicas
    if (!uid_alvo || !rede || !ies_origem || !tema_id || !ata_cg_path) {
      throw new HttpsError("invalid-argument", "Campos obrigatorios: uid_alvo, rede, ies_origem, tema_id, ata_cg_path.");
    }
    // Rede valida e' rede que existe e esta ativa no banco — nao rede que
    // constava de uma lista escrita a mao. Ver a nota em lib/vinculos.ts.
    const redeSnap = await getRede(rede);

    const temaSnap = await db.collection("redes").doc(rede)
      .collection("temas").doc(tema_id).get();

    // ── Autorizacao, no modelo NOVO ──────────────────────────────────────
    //
    // Esta funcao inteira vivia em `usuarios/{uid}.capes_global_vinculos[]`, o
    // modelo antigo e global. O fluxo novo NUNCA cria esse array: `criarRede` e
    // `cadastrarMembro` gravam em `usuarios/{uid}` apenas nome, e-mail e CPF, e
    // o papel mora em `redes/{rede}/membros/{uid}`. Resultado: todo Comite
    // Administrativo de rede nova batia em "Seu cadastro nao foi encontrado" ou
    // em permission-denied, e nenhuma rede criada depois das tres primeiras
    // conseguia registrar Coordenacao de Tema.
    const ator = await exigirPodeGerirMembros(request.auth, rede);

    const redeData = redeSnap.data() as { ies_coordenadora?: string };

    // A regra e' mais estreita que "cadastrar membro": quem indica Coord. de
    // Tema e' a CA da IES COORDENADORA, nao a CA de uma associada. A plataforma
    // passa direto — ela responde por todas as redes.
    if (ator.via !== "plataforma") {
      const membroAtor = await getMembro(rede, request.auth.uid);
      const iesDoAtor = (membroAtor?.ies_origem || "").trim();
      const iesCoord = (redeData.ies_coordenadora || "").trim();
      if (!iesDoAtor || !iesCoord || iesDoAtor !== iesCoord) {
        throw new HttpsError(
          "permission-denied",
          `Apenas o Comite Administrativo da IES coordenadora pode registrar `
          + `Coord. de Tema na rede ${rede}.`,
        );
      }
    }

    if (!temaSnap.exists) {
      throw new HttpsError("not-found", `Tema ${tema_id} nao encontrado na rede ${rede}.`);
    }

    // ── Substituicao ─────────────────────────────────────────────────────
    //
    // Sem `where('papel', ...)` combinado com `where('tema_id', ...)`: duas
    // igualdades exigiriam indice composto em CADA rede nova. Filtra `ativo` no
    // servidor e o resto em memoria — mesma escolha, pelo mesmo motivo, de
    // `listarMembrosAtivos` em lib/notificar.ts.
    const ativosSnap = await db.collection("redes").doc(rede)
      .collection("membros").where("ativo", "==", true).get();

    const anteriores = ativosSnap.docs.filter((d) => {
      const m = d.data() as Membro;
      return m.papel === "coord_tema" && m.tema_id === tema_id && d.id !== uid_alvo;
    });

    const agora = Timestamp.now();
    const batch = db.batch();

    // No modelo novo cada pessoa tem UM vinculo por rede, e nao um array de
    // vinculos: substituir o Coord. de Tema encerra o vinculo de quem saiu, e
    // nao "uma entrada dele". Mesma forma que `desativarMembro` grava, para a
    // trilha de auditoria ficar homogenea.
    for (const doc of anteriores) {
      batch.update(doc.ref, {
        ativo: false,
        data_fim: agora,
        desativado_por: ator.uid,
        motivo_saida: `substituido na Coordenacao do tema ${tema_id}`,
        historico: FieldValue.arrayUnion({
          acao: "desativado",
          por: ator.uid, por_nome: ator.nome, em: agora,
          detalhe: `substituido por ${uid_alvo} no tema ${tema_id}`,
        }),
      });
    }

    // ── Vinculo de quem entra ────────────────────────────────────────────
    const alvoRef = db.collection("redes").doc(rede).collection("membros").doc(uid_alvo);
    const alvoMembro = await getMembro(rede, uid_alvo);

    const documento = { tipo: "ata_cg" as const, arquivo: ata_cg_path };

    if (alvoMembro) {
      batch.update(alvoRef, {
        papel: "coord_tema",
        ies_origem,
        tema_id,
        projeto_id: null,
        documento,
        observacoes: observacoes || null,
        ativo: true,
        data_fim: null,
        desativado_por: null,
        motivo_saida: null,
        historico: FieldValue.arrayUnion({
          acao: alvoMembro.ativo ? "alterado" : "reativado",
          por: ator.uid, por_nome: ator.nome, em: agora,
          detalhe: `coord_tema do tema ${tema_id}`,
          documento,
        }),
      });
    } else {
      // Quem nunca foi membro desta rede precisa existir como pessoa. O nome
      // vem do Auth, que e' a identidade global — nao de `usuarios/{uid}`, que
      // pode nem ter documento para quem entrou so' por convite.
      let nome = "";
      let emailAlvo = "";
      try {
        const u = await getAuth().getUser(uid_alvo);
        nome = u.displayName || "";
        emailAlvo = u.email || "";
      } catch {
        throw new HttpsError(
          "not-found",
          `Nao ha conta para o uid ${uid_alvo}. Cadastre a pessoa na rede antes `
          + "de indica-la como Coord. de Tema.",
        );
      }
      batch.set(alvoRef, montarVinculo({
        uid: uid_alvo,
        nome: nome || emailAlvo,
        email: emailAlvo,
        papel: "coord_tema",
        ies_origem,
        tema_id,
        ator: { uid: ator.uid, nome: ator.nome },
        documento,
      }));
    }

    // ── O tema aponta para quem coordena ─────────────────────────────────
    const temaRef = db.collection("redes").doc(rede).collection("temas").doc(tema_id);
    batch.update(temaRef, {
      coord_tema_ativo_uid: uid_alvo,
      atualizado_em: FieldValue.serverTimestamp(),
    });

    await batch.commit();

    return {
      ok: true,
      uid: uid_alvo,
      substituicoes: anteriores.length,
      tipo: anteriores.length > 0 ? "substituicao" : "novo",
    };
  }
);
