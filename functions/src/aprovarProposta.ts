/**
 * aprovarProposta (callable) — Coord. de Tema aprova ou rejeita proposta.
 *
 * Quem pode chamar:
 *   - admin (role=='admin')
 *   - CA da IES coordenadora da rede do projeto
 *   - Coord. de Tema do tema ao qual o projeto pertence
 *
 * Payload:
 *   {
 *     rede: 'riuds' | 'gaia' | 'uniclima',
 *     projeto_id: string,
 *     acao: 'aprovar' | 'rejeitar',
 *   }
 *
 * Retorno:
 *   { ok: true }
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { FieldValue } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { db } from "./lib/firebase";
import { getRede } from "./lib/membros";
import {
  getVinculosAtivos,
  getIesComPapel,
  type UsuarioDoc,
  type Rede,
} from "./lib/vinculos";

interface Payload {
  rede: Rede;
  projeto_id: string;
  acao: "aprovar" | "rejeitar";
}

export const aprovarProposta = onCall<Payload>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Login necessario.");
    }

    const p = request.data;
    const callerUid = request.auth.uid;

    // Validacoes basicas
    if (!p.rede || !p.projeto_id || !p.acao) {
      throw new HttpsError(
        "invalid-argument",
        "Campos obrigatorios: rede, projeto_id, acao.",
      );
    }
    // Rede valida e' rede que existe e esta ativa no banco — nao rede que
    // constava de uma lista escrita a mao. Ver a nota em lib/vinculos.ts.
    await getRede(p.rede);
    if (!["aprovar", "rejeitar"].includes(p.acao)) {
      throw new HttpsError("invalid-argument", `Acao invalida: ${p.acao}`);
    }

    // Carrega projeto
    const projetoRef = db
      .collection("redes").doc(p.rede)
      .collection("projetos").doc(p.projeto_id);
    const projetoSnap = await projetoRef.get();
    if (!projetoSnap.exists) {
      throw new HttpsError("not-found", "Projeto nao encontrado.");
    }
    const projeto = projetoSnap.data()!;

    if (projeto.status !== "pendente_aprovacao") {
      throw new HttpsError(
        "failed-precondition",
        `Projeto nao esta pendente de aprovacao (status atual: ${projeto.status}).`,
      );
    }

    // Carrega caller (tenta UID, fallback por email sanitizado)
    let callerSnap = await db.collection("usuarios").doc(callerUid).get();
    if (!callerSnap.exists && request.auth.token.email) {
      const emailId = request.auth.token.email
        .toLowerCase()
        .replace(/[.#$/[\]]/g, "_");
      callerSnap = await db.collection("usuarios").doc(emailId).get();
    }
    if (!callerSnap.exists) {
      throw new HttpsError("permission-denied", "Seu cadastro nao foi encontrado.");
    }
    const caller = callerSnap.data() as UsuarioDoc;

    // Autorizacao: admin > CA da IES coordenadora > CT do tema
    const ehAdmin = caller.role === "admin";

    let ehCaDaIesCoordenadora = false;
    if (!ehAdmin) {
      const redeSnap = await db.collection("redes").doc(p.rede).get();
      const redeData = redeSnap.data() as { ies_coordenadora?: string } | undefined;
      if (redeData?.ies_coordenadora) {
        const iesCa = getIesComPapel(caller, p.rede, "comite_administrativo");
        ehCaDaIesCoordenadora = iesCa.includes(redeData.ies_coordenadora);
      }
    }

    const ehCtDoTema = getVinculosAtivos(caller, p.rede).some(
      v => v.papel === "coord_tema" && v.tema_id === projeto.tema_id,
    );

    if (!ehAdmin && !ehCaDaIesCoordenadora && !ehCtDoTema) {
      throw new HttpsError(
        "permission-denied",
        "Voce nao tem permissao para aprovar/rejeitar propostas neste tema.",
      );
    }

    const agora = FieldValue.serverTimestamp();

    if (p.acao === "rejeitar") {
      await projetoRef.update({
        status: "rejeitado",
        updated_at: agora,
        aprovado_por_uid: callerUid,
        aprovado_em: agora,
      });
      return { ok: true };
    }

    // acao === 'aprovar'
    // 1. Muda status do projeto
    await projetoRef.update({
      status: "em_planejamento",
      updated_at: agora,
      aprovado_por_uid: callerUid,
      aprovado_em: agora,
    });

    // 2. Atualiza vinculo do criador para incluir projeto_id
    const criadorUid = projeto.criado_por_uid;
    if (criadorUid) {
      // Encontra doc do criador: tenta UID, depois email sanitizado via Auth
      let criadorSnap = await db.collection("usuarios").doc(criadorUid).get();
      if (!criadorSnap.exists) {
        try {
          const authUser = await getAuth().getUser(criadorUid);
          if (authUser.email) {
            const emailId = authUser.email
              .toLowerCase()
              .replace(/[.#$/[\]]/g, "_");
            criadorSnap = await db.collection("usuarios").doc(emailId).get();
          }
        } catch {
          // Se nao encontrar no Auth, segue sem atualizar vinculo
        }
      }

      if (criadorSnap.exists) {
        const criadorData = criadorSnap.data() as UsuarioDoc;
        const vinculos = criadorData.capes_global_vinculos || [];
        let atualizado = false;
        const novosVinculos = vinculos.map(v => {
          if (
            v.rede === p.rede &&
            v.papel === "coord_projeto" &&
            !v.projeto_id &&
            !atualizado
          ) {
            atualizado = true;
            return { ...v, projeto_id: p.projeto_id };
          }
          return v;
        });

        if (atualizado) {
          await criadorSnap.ref.update({
            capes_global_vinculos: novosVinculos,
            updated_at: agora,
          });
        }
      }
    }

    return { ok: true };
  },
);
