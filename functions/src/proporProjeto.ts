/**
 * proporProjeto (callable) — coord_projeto submete proposta de projeto.
 *
 * Cria doc em redes/{rede}/projetos/{auto-id} com status 'pendente_aprovacao'.
 * Diferente de criarProjeto (que exige CA ou CT), esta CF permite que um
 * coord_projeto ja vinculado a rede (mas sem projeto_id) submeta uma proposta
 * que sera analisada pelo Coord. de Tema.
 *
 * Payload:
 *   {
 *     rede: 'riuds' | 'gaia' | 'uniclima',
 *     tema_id: string,
 *     titulo: string,
 *     descricao?: string | null,
 *     valor_estimado?: number | null,
 *     data_inicio: string,           // ISO 'YYYY-MM-DD'
 *     data_termino?: string | null,
 *     qtd_bolsas?: number | null,
 *   }
 *
 * Retorno:
 *   { ok: true, projeto_id: string }
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { db } from "./lib/firebase";
import { getRede } from "./lib/membros";
import {
  getVinculosAtivos,
  type UsuarioDoc,
  type Rede,
} from "./lib/vinculos";

interface Payload {
  rede: Rede;
  tema_id: string;
  titulo: string;
  descricao?: string | null;
  valor_estimado?: number | null;
  data_inicio: string;
  data_termino?: string | null;
  qtd_bolsas?: number | null;
}

function parseData(s: string | null | undefined): Timestamp | null {
  if (!s) return null;
  const d = s.length === 10 ? new Date(s + "T00:00:00") : new Date(s);
  if (isNaN(d.getTime())) throw new HttpsError("invalid-argument", `Data invalida: ${s}`);
  return Timestamp.fromDate(d);
}

export const proporProjeto = onCall<Payload>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Login necessario.");
    }

    const p = request.data;
    const callerUid = request.auth.uid;

    // Validacoes basicas
    if (!p.rede || !p.tema_id || !p.titulo || !p.data_inicio) {
      throw new HttpsError(
        "invalid-argument",
        "Campos obrigatorios: rede, tema_id, titulo, data_inicio.",
      );
    }
    // Rede valida e' rede que existe e esta ativa no banco — nao rede que
    // constava de uma lista escrita a mao. Ver a nota em lib/vinculos.ts.
    await getRede(p.rede);
    if (typeof p.titulo !== "string" || p.titulo.trim().length < 3) {
      throw new HttpsError("invalid-argument", "Titulo deve ter pelo menos 3 caracteres.");
    }

    // Carrega perfil do caller (tenta UID, fallback por email sanitizado)
    let callerSnap = await db.collection("usuarios").doc(callerUid).get();
    if (!callerSnap.exists && request.auth.token.email) {
      const emailId = request.auth.token.email.toLowerCase().replace(/[.#$/[\]]/g, "_");
      callerSnap = await db.collection("usuarios").doc(emailId).get();
    }
    if (!callerSnap.exists) {
      throw new HttpsError("permission-denied", "Seu cadastro nao foi encontrado.");
    }
    const caller = callerSnap.data() as UsuarioDoc;

    // Verifica vinculo ativo de coord_projeto na rede (sem projeto_id atribuido)
    const vincs = getVinculosAtivos(caller, p.rede);
    const vCoord = vincs.find(v => v.papel === "coord_projeto");
    if (!vCoord) {
      throw new HttpsError(
        "permission-denied",
        "Voce nao tem vinculo ativo de Coordenador de Projeto nesta rede.",
      );
    }
    if (vCoord.projeto_id) {
      throw new HttpsError(
        "failed-precondition",
        "Voce ja possui um projeto vinculado nesta rede.",
      );
    }

    // Verifica que o tema existe
    const temaSnap = await db
      .collection("redes").doc(p.rede)
      .collection("temas").doc(p.tema_id)
      .get();
    if (!temaSnap.exists) {
      throw new HttpsError("not-found", `Tema ${p.tema_id} nao encontrado na rede ${p.rede}.`);
    }

    // Verifica se ja existe proposta pendente deste usuario na rede
    const existentes = await db
      .collection("redes").doc(p.rede)
      .collection("projetos")
      .where("criado_por_uid", "==", callerUid)
      .where("status", "==", "pendente_aprovacao")
      .limit(1)
      .get();
    if (!existentes.empty) {
      throw new HttpsError(
        "already-exists",
        "Voce ja possui uma proposta pendente de aprovacao nesta rede.",
      );
    }

    // Persistencia
    const agora = FieldValue.serverTimestamp();
    const projetoRef = db
      .collection("redes").doc(p.rede)
      .collection("projetos")
      .doc();

    await projetoRef.set({
      tema_id: p.tema_id,
      rede: p.rede,
      tipo: "projeto_pesquisa",
      titulo: p.titulo.trim(),
      descricao: p.descricao?.trim() || null,
      responsavel_uid: callerUid,
      criado_por_uid: callerUid,
      data_inicio: parseData(p.data_inicio),
      data_termino_prevista: parseData(p.data_termino),
      orcamento_previsto: typeof p.valor_estimado === "number" ? p.valor_estimado : null,
      qtd_bolsas: typeof p.qtd_bolsas === "number" ? p.qtd_bolsas : null,
      status: "pendente_aprovacao",
      created_at: agora,
      updated_at: agora,
    });

    return { ok: true, projeto_id: projetoRef.id };
  },
);
