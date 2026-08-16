/**
 * onUsuarioVinculosChange (trigger) — mantém campos derivados de autorização
 * no próprio doc de usuarios/{uid}, usados pelas rules de beneficiarios e
 * potencialmente outras coleções que precisem de authz sem múltiplos gets.
 *
 * Campos calculados a partir de capes_global_vinculos[] (apenas vínculos ativos):
 *   - authz_ies_ca:        string[]  — IES onde o usuário é CA ativo
 *   - authz_redes_ca_cg:   string[]  — redes onde é CA ou CG ativo
 *   - authz_temas_ct:      string[]  — temas onde é Coord. de Tema ativo
 *   - authz_projetos_cp:   string[]  — projetos onde é Coord. de Projeto ativo
 *
 * Guard anti-loop: só escreve se a derivação diferir do estado atual.
 */

import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { REGIAO_GATILHO } from "./lib/regiao";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "./lib/firebase";
import type { UsuarioDoc, Vinculo } from "./lib/vinculos";

function vinculoAtivoMs(v: Vinculo, agora: number): boolean {
  if (!v.data_fim) return true;
  return v.data_fim.toMillis() > agora;
}

function computarAuthz(usuario: UsuarioDoc) {
  const agora = Date.now();
  const ativos = (usuario.capes_global_vinculos || []).filter(v => vinculoAtivoMs(v, agora));
  const dedup = (arr: (string | null | undefined)[]) =>
    [...new Set(arr.filter((x): x is string => typeof x === "string" && x.length > 0))].sort();
  return {
    authz_ies_ca: dedup(ativos.filter(v => v.papel === "comite_administrativo").map(v => v.ies_origem)),
    authz_redes_ca_cg: dedup(
      ativos
        .filter(v => v.papel === "comite_administrativo" || v.papel === "comite_gestor")
        .map(v => v.rede)
    ),
    authz_temas_ct: dedup(ativos.filter(v => v.papel === "coord_tema").map(v => v.tema_id)),
    authz_projetos_cp: dedup(ativos.filter(v => v.papel === "coord_projeto").map(v => v.projeto_id)),
  };
}

function arraysIguais(a: string[] | undefined, b: string[]): boolean {
  if (!Array.isArray(a)) return false;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

export const onUsuarioVinculosChange = onDocumentWritten(
  { region: REGIAO_GATILHO, document: "usuarios/{uid}" },
  async (event) => {
    const after = event.data?.after;
    if (!after || !after.exists) return;

    const usuario = after.data() as UsuarioDoc & {
      authz_ies_ca?: string[];
      authz_redes_ca_cg?: string[];
      authz_temas_ct?: string[];
      authz_projetos_cp?: string[];
    };
    const esperado = computarAuthz(usuario);

    const diverge =
      !arraysIguais(usuario.authz_ies_ca, esperado.authz_ies_ca) ||
      !arraysIguais(usuario.authz_redes_ca_cg, esperado.authz_redes_ca_cg) ||
      !arraysIguais(usuario.authz_temas_ct, esperado.authz_temas_ct) ||
      !arraysIguais(usuario.authz_projetos_cp, esperado.authz_projetos_cp);

    if (!diverge) return;

    await db.collection("usuarios").doc(event.params.uid).update({
      ...esperado,
      authz_atualizado_em: FieldValue.serverTimestamp(),
    });
  }
);
