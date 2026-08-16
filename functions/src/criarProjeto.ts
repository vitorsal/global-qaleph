/**
 * criarProjeto (callable) — cria um plano de acao em redes/{rede}/projetos.
 *
 * Quem pode chamar:
 *   - CA da IES coordenadora da rede alvo             — qualquer tema da rede
 *   - Coord. de Tema do tema alvo                     — apenas o proprio tema
 *
 * As regras do Firestore bloqueiam escrita direta em redes/{rede}/projetos
 * por qualquer cliente que nao seja admin. Esta CF e o canal autorizado para
 * CA e CT criarem planos, espelhando o padrao ja estabelecido em
 * criarCoordTema.ts.
 *
 * admin (role=='admin') NAO ganha bypass aqui: a criacao de planos de acao
 * e restrita a CA da IES coordenadora e CT do tema, mesmo para o admin.
 *
 * Payload:
 *   {
 *     rede: 'riuds' | 'gaia' | 'uniclima',
 *     tema_id: string,
 *     tipo: 'projeto_pesquisa'|'missao_tecnica'|'workshop'|'processo_seletivo'|'publicacao'|'edital_interno'|'outro',
 *     titulo: string,
 *     descricao?: string | null,
 *     responsavel_uid: string,
 *     parceiro_estrangeiro?: string | null,
 *     data_inicio: string,                  // ISO 'YYYY-MM-DD' ou ISO 8601
 *     data_termino_prevista?: string | null,
 *     orcamento_previsto?: number | null,
 *     ods_ids: string[],                    // doc ids de /ods
 *     politica_ids: string[],               // doc ids de /politicas_publicas
 *   }
 *
 * Retorno:
 *   { ok: true, projeto_id: string, rede: string }
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { db } from "./lib/firebase";
import { getRede } from "./lib/membros";
import {
  getVinculosAtivos,
  getIesComPapel,
  type UsuarioDoc,
  type Rede,
} from "./lib/vinculos";

const TIPOS_VALIDOS = new Set([
  "projeto_pesquisa", "missao_tecnica", "workshop", "processo_seletivo",
  "publicacao", "edital_interno", "outro",
]);

interface Payload {
  rede: Rede;
  tema_id: string;
  tipo: string;
  titulo: string;
  descricao?: string | null;
  responsavel_uid: string;
  parceiro_estrangeiro?: string | null;
  data_inicio: string;
  data_termino_prevista?: string | null;
  orcamento_previsto?: number | null;
  ods_ids: string[];
  politica_ids: string[];
}

function parseData(s: string | null | undefined): Timestamp | null {
  if (!s) return null;
  // Aceita 'YYYY-MM-DD' (assume meia-noite local) ou ISO 8601 completo.
  const d = s.length === 10 ? new Date(s + "T00:00:00") : new Date(s);
  if (isNaN(d.getTime())) throw new HttpsError("invalid-argument", `Data invalida: ${s}`);
  return Timestamp.fromDate(d);
}

export const criarProjeto = onCall<Payload>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Login necessario.");
    }

    const p = request.data;
    const ator_uid = request.auth.uid;

    // Validacoes basicas
    if (!p.rede || !p.tema_id || !p.tipo || !p.titulo || !p.responsavel_uid || !p.data_inicio) {
      throw new HttpsError("invalid-argument", "Campos obrigatorios: rede, tema_id, tipo, titulo, responsavel_uid, data_inicio.");
    }
    // Rede valida e' rede que existe e esta ativa no banco — nao rede que
    // constava de uma lista escrita a mao. Ver a nota em lib/vinculos.ts.
    await getRede(p.rede);
    if (!TIPOS_VALIDOS.has(p.tipo)) {
      throw new HttpsError("invalid-argument", `Tipo invalido: ${p.tipo}`);
    }
    if (!Array.isArray(p.ods_ids) || p.ods_ids.length === 0) {
      throw new HttpsError("invalid-argument", "ods_ids deve conter pelo menos 1 ODS.");
    }
    if (!Array.isArray(p.politica_ids) || p.politica_ids.length === 0) {
      throw new HttpsError("invalid-argument", "politica_ids deve conter pelo menos 1 politica.");
    }

    // Carrega ator, rede, tema
    const [atorSnap, redeSnap, temaSnap] = await Promise.all([
      db.collection("usuarios").doc(ator_uid).get(),
      db.collection("redes").doc(p.rede).get(),
      db.collection("redes").doc(p.rede).collection("temas").doc(p.tema_id).get(),
    ]);

    if (!atorSnap.exists) throw new HttpsError("permission-denied", "Seu cadastro nao foi encontrado.");
    if (!redeSnap.exists) throw new HttpsError("not-found", `Rede ${p.rede} nao encontrada.`);
    if (!temaSnap.exists) throw new HttpsError("not-found", `Tema ${p.tema_id} nao encontrado na rede ${p.rede}.`);

    const ator = atorSnap.data() as UsuarioDoc;
    const redeData = redeSnap.data() as { ies_coordenadora?: string };

    // Autorizacao: CA da IES coordenadora > CT do tema
    const iesCaDoAtor = getIesComPapel(ator, p.rede, "comite_administrativo");
    const ehCaDaIesCoordenadora =
      !!redeData.ies_coordenadora && iesCaDoAtor.includes(redeData.ies_coordenadora);

    const vincsNaRede = getVinculosAtivos(ator, p.rede);
    const ehCtDoTema = vincsNaRede.some(
      v => v.papel === "coord_tema" && v.tema_id === p.tema_id,
    );

    if (!ehCaDaIesCoordenadora && !ehCtDoTema) {
      throw new HttpsError(
        "permission-denied",
        `Voce nao pode criar plano de acao neste tema. Requer: CA da IES coordenadora da rede ${p.rede}, ou Coord. de Tema de ${p.tema_id}.`,
      );
    }

    // Persistencia
    const agora = FieldValue.serverTimestamp();
    const projetoRef = db.collection("redes").doc(p.rede).collection("projetos").doc();

    const TIPOS_COM_PARCEIRO = new Set(["projeto_pesquisa", "missao_tecnica"]);
    const TIPOS_SEM_ORCAMENTO = new Set(["processo_seletivo", "publicacao"]);

    await projetoRef.set({
      tema_id: p.tema_id,
      rede: p.rede,
      tipo: p.tipo,
      titulo: p.titulo,
      descricao: p.descricao ?? null,
      responsavel_uid: p.responsavel_uid,
      parceiro_estrangeiro: TIPOS_COM_PARCEIRO.has(p.tipo) ? (p.parceiro_estrangeiro ?? null) : null,
      data_inicio: parseData(p.data_inicio),
      data_termino_prevista: parseData(p.data_termino_prevista),
      orcamento_previsto:
        !TIPOS_SEM_ORCAMENTO.has(p.tipo) && typeof p.orcamento_previsto === "number"
          ? p.orcamento_previsto : null,
      ods_ids: p.ods_ids,
      politica_ids: p.politica_ids,
      status: "em_planejamento",
      created_at: agora,
      updated_at: agora,
      created_by_uid: ator_uid,
    });

    return { ok: true, projeto_id: projetoRef.id, rede: p.rede };
  },
);
