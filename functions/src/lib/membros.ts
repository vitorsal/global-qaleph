/**
 * membros.ts — modelo de vinculo pessoa↔rede no layout multi-rede.
 *
 * Uma pessoa vive em `usuarios/{uid}` (identidade global, uma so no sistema
 * inteiro). O vinculo dela com cada rede vive em `redes/{rede}/membros/{uid}`,
 * dentro da subarvore da rede — e por isso que exportar ou apagar um cliente
 * leva os vinculos junto.
 *
 * Tres niveis de autoridade:
 *
 *   plataforma              custom claim `plataforma: true`. Nao e papel de
 *                           rede: cria rede e cadastra em qualquer uma.
 *   comite_administrativo   admin da rede. Cadastra e desativa na SUA rede.
 *   demais papeis           operam, nao cadastram.
 *
 * Desativar NUNCA apaga. As aprovacoes e validacoes que a pessoa fez apontam
 * para o uid dela; apagar o vinculo transformaria "aprovado por Fulano" em
 * referencia orfa — exatamente o que uma auditoria vai querer conferir.
 */

import { HttpsError } from "firebase-functions/v2/https";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { db } from "./firebase";

export type Papel =
  | "comite_administrativo"
  | "comite_gestor"
  | "coord_tema"
  | "coord_projeto";

export const PAPEIS: Papel[] = [
  "comite_administrativo", "comite_gestor", "coord_tema", "coord_projeto",
];

/** Papeis que podem cadastrar outras pessoas na rede. */
export const PAPEIS_QUE_CADASTRAM: Papel[] = ["comite_administrativo"];

export type TipoDocumento =
  | "ata_cg" | "portaria" | "oficio" | "termo_posse" | "designacao" | "outro";

export interface DocumentoComprobatorio {
  tipo: TipoDocumento;
  arquivo: string;          // caminho no Storage
  nome_original?: string;
  hash_sha256?: string;
  enviado_em?: Timestamp | FieldValue;
}

export interface EventoHistorico {
  acao: "cadastrado" | "papel_alterado" | "desativado" | "reativado" | "documento_trocado";
  por: string;
  por_nome?: string;
  em: Timestamp | FieldValue;
  detalhe?: string;
  documento?: DocumentoComprobatorio;
}

export interface Membro {
  uid: string;
  nome: string;
  email: string;
  papel: Papel;
  ies_origem?: string | null;
  tema_id?: string | null;
  projeto_id?: string | null;

  // auditoria de entrada
  cadastrado_por: string;
  cadastrado_por_nome?: string;
  cadastrado_em: Timestamp | FieldValue;
  documento?: DocumentoComprobatorio | null;

  // ciclo de vida
  ativo: boolean;
  data_inicio: string;              // 'AAAA-MM-DD'
  data_fim?: string | null;
  desativado_por?: string | null;
  motivo_saida?: string | null;

  historico: EventoHistorico[];
}

/** True se o chamador tem a claim de plataforma. */
export function ehPlataforma(auth: { token?: Record<string, unknown> } | undefined): boolean {
  return auth?.token?.plataforma === true;
}

export async function getMembro(rede: string, uid: string): Promise<Membro | null> {
  const snap = await db.collection("redes").doc(rede).collection("membros").doc(uid).get();
  return snap.exists ? (snap.data() as Membro) : null;
}

/**
 * Como chamar quem agiu, numa trilha de auditoria.
 *
 * `membro.nome` pode ser vazio de proposito: desde que `criarRede` parou de
 * pedir o nome do primeiro administrador, o vinculo nasce sem ele e so' ganha
 * nome quando a pessoa entra pelo Google. Sem os degraus, toda trilha gravava
 * string vazia no caso que virou o mais comum — e trilha existe para responder
 * "quem fez isto?" muito depois, quando ninguem lembra.
 *
 * O uid no fim nunca e' bonito, mas e' sempre resolvivel.
 */
export function nomeDoAtor(m: { nome?: string; email?: string }, uid: string): string {
  return m.nome || m.email || uid;
}

export async function getRede(rede: string) {
  const snap = await db.collection("redes").doc(rede).get();
  if (!snap.exists) throw new HttpsError("not-found", `Rede "${rede}" nao existe.`);
  const d = snap.data() as { ativa?: boolean };
  if (d.ativa === false) throw new HttpsError("failed-precondition", `Rede "${rede}" esta inativa.`);
  return snap;
}

/**
 * Garante que quem chamou pode cadastrar/desativar na rede.
 * Devolve o rotulo de quem agiu, para a trilha de auditoria.
 */
export async function exigirPodeGerirMembros(
  auth: { uid: string; token?: Record<string, unknown> } | undefined,
  rede: string,
): Promise<{ uid: string; nome: string; via: "plataforma" | "comite_administrativo" }> {
  if (!auth) throw new HttpsError("unauthenticated", "Login necessario.");

  if (ehPlataforma(auth)) {
    const u = await db.collection("usuarios").doc(auth.uid).get();
    return {
      uid: auth.uid,
      nome: (u.data()?.nome as string) || (auth.token?.email as string) || auth.uid,
      via: "plataforma",
    };
  }

  const m = await getMembro(rede, auth.uid);
  if (!m || !m.ativo) {
    throw new HttpsError("permission-denied", `Voce nao e membro ativo da rede "${rede}".`);
  }
  if (!PAPEIS_QUE_CADASTRAM.includes(m.papel)) {
    throw new HttpsError(
      "permission-denied",
      "Apenas o Comite Administrativo da rede pode cadastrar ou desativar membros.",
    );
  }
  return { uid: auth.uid, nome: nomeDoAtor(m, auth.uid), via: "comite_administrativo" };
}

export function hoje(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Cria (ou reativa) o vinculo, com trilha completa.
 * Nunca sobrescreve o historico — sempre acrescenta.
 */
export function montarVinculo(params: {
  uid: string;
  nome: string;
  email: string;
  papel: Papel;
  ies_origem?: string | null;
  tema_id?: string | null;
  projeto_id?: string | null;
  ator: { uid: string; nome: string };
  documento?: DocumentoComprobatorio | null;
  data_inicio?: string;
}): Membro {
  const agora = FieldValue.serverTimestamp();
  return {
    uid: params.uid,
    nome: params.nome,
    email: params.email,
    papel: params.papel,
    ies_origem: params.ies_origem ?? null,
    tema_id: params.tema_id ?? null,
    projeto_id: params.projeto_id ?? null,

    cadastrado_por: params.ator.uid,
    cadastrado_por_nome: params.ator.nome,
    cadastrado_em: agora,
    documento: params.documento ?? null,

    ativo: true,
    data_inicio: params.data_inicio || hoje(),
    data_fim: null,
    desativado_por: null,
    motivo_saida: null,

    // `documento` entra so' quando existe. O Firestore recusa `undefined`
    // dentro de array — e a chave nem sequer some, porque o objeto ja foi
    // construido com ela. Quem cai aqui e' o unico papel que dispensa
    // comprovante: a Coordenacao de Projeto, indicada dentro do projeto.
    historico: [Object.assign({
      acao: "cadastrado" as const,
      por: params.ator.uid,
      por_nome: params.ator.nome,
      em: Timestamp.now(),        // serverTimestamp nao funciona dentro de array
      detalhe: `papel=${params.papel}`,
    }, params.documento ? { documento: params.documento } : {})],
  };
}
