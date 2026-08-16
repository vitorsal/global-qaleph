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
import { randomUUID } from "crypto";
import { db } from "./lib/firebase";
import { getIesComPapel, type UsuarioDoc, type Vinculo, type Rede } from "./lib/vinculos";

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
    const ator_uid = request.auth.uid;

    // Validacoes basicas
    if (!uid_alvo || !rede || !ies_origem || !tema_id || !ata_cg_path) {
      throw new HttpsError("invalid-argument", "Campos obrigatorios: uid_alvo, rede, ies_origem, tema_id, ata_cg_path.");
    }
    if (!["riuds", "gaia", "uniclima"].includes(rede)) {
      throw new HttpsError("invalid-argument", `Rede invalida: ${rede}`);
    }

    // Carrega ator e rede
    const [atorSnap, redeSnap, temaSnap, alvoSnap] = await Promise.all([
      db.collection("usuarios").doc(ator_uid).get(),
      db.collection("redes").doc(rede).get(),
      db.collection("redes").doc(rede).collection("temas").doc(tema_id).get(),
      db.collection("usuarios").doc(uid_alvo).get(),
    ]);

    if (!atorSnap.exists) throw new HttpsError("permission-denied", "Seu cadastro nao foi encontrado.");
    if (!redeSnap.exists) throw new HttpsError("not-found", `Rede ${rede} nao encontrada.`);
    if (!temaSnap.exists) throw new HttpsError("not-found", `Tema ${tema_id} nao encontrado na rede ${rede}.`);
    if (!alvoSnap.exists) throw new HttpsError("not-found", `Usuario alvo (${uid_alvo}) nao encontrado.`);

    const ator = atorSnap.data() as UsuarioDoc;
    const redeData = redeSnap.data() as { ies_coordenadora: string };

    // Autorizacao: CA da IES coordenadora da rede
    const iesCaDoAtor = getIesComPapel(ator, rede, "comite_administrativo");
    const ehCaDaIesCoordenadora = iesCaDoAtor.includes(redeData.ies_coordenadora);

    if (!ehCaDaIesCoordenadora) {
      throw new HttpsError(
        "permission-denied",
        `Voce nao tem permissao para registrar Coord. de Tema na rede ${rede}. Apenas a CA da IES coordenadora pode.`
      );
    }

    // Substituicao: ha coord_tema ativo no mesmo tema?
    const usrAlvoData = alvoSnap.data() as UsuarioDoc;
    const usuariosComCoordAtivo = await db
      .collection("usuarios")
      .where("capes_global_vinculos", "!=", null)
      .get();

    const substituicoes: Array<{ uid: string; vinculoIdx: number }> = [];
    for (const doc of usuariosComCoordAtivo.docs) {
      const u = doc.data() as UsuarioDoc;
      const vinculos = u.capes_global_vinculos || [];
      vinculos.forEach((v, idx) => {
        if (v.papel === "coord_tema" && v.rede === rede && v.tema_id === tema_id && v.data_fim === null) {
          substituicoes.push({ uid: doc.id, vinculoIdx: idx });
        }
      });
    }

    const agora = Timestamp.now();
    const novoVinculoId = randomUUID();

    const novoVinculo: Vinculo = {
      id: novoVinculoId,
      rede,
      papel: "coord_tema",
      ies_origem,
      tema_id,
      projeto_id: null,
      data_inicio: agora,
      data_fim: null,
      registrado_por: ator_uid,
      registrado_em: agora,
      ata_cg_path,
      observacoes: observacoes || null,
      notificado_em: null,
    };

    const batch = db.batch();

    // 1. Encerrar vinculos antigos (substituicao)
    for (const sub of substituicoes) {
      const subDocRef = db.collection("usuarios").doc(sub.uid);
      const subData = (await subDocRef.get()).data() as UsuarioDoc;
      const novoArr = (subData.capes_global_vinculos || []).map((v, i) =>
        i === sub.vinculoIdx ? { ...v, data_fim: agora } : v
      );
      batch.update(subDocRef, { capes_global_vinculos: novoArr, updated_at: FieldValue.serverTimestamp() });
    }

    // 2. Adicionar novo vinculo no alvo
    const alvoRef = db.collection("usuarios").doc(uid_alvo);
    const novoArrAlvo = [...(usrAlvoData.capes_global_vinculos || []), novoVinculo];
    batch.update(alvoRef, { capes_global_vinculos: novoArrAlvo, updated_at: FieldValue.serverTimestamp() });

    // 3. Atualizar coord_tema_ativo_uid no tema
    const temaRef = db.collection("redes").doc(rede).collection("temas").doc(tema_id);
    batch.update(temaRef, {
      coord_tema_ativo_uid: uid_alvo,
      atualizado_em: FieldValue.serverTimestamp(),
    });

    await batch.commit();

    return {
      ok: true,
      vinculo_id: novoVinculoId,
      substituicoes: substituicoes.length,
      tipo: substituicoes.length > 0 ? "substituicao" : "novo",
    };
  }
);
