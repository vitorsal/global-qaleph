/**
 * onBeneficiarioWrite (trigger) — revalida flags derivadas de pendência.
 *
 * Racional: o cliente calcula has_pendencia_orcid e has_pendencia_lattes antes
 * do write (para manter KPI/UI consistentes), mas se algum caminho de escrita
 * (script de migração, admin SDK, outra rota) esquecer de setá-las, este trigger
 * reidrata a invariante: as flags refletem exatamente !orcid_id / !lattes_id.
 *
 * Guard anti-loop: só escreve quando o valor calculado difere do persistido.
 */

import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "../lib/firebase";
import { REGIAO_GATILHO } from "../lib/regiao";

function calcularPendencias(dados: Record<string, unknown>) {
  const orcid = (dados.orcid_id as string | null | undefined) || "";
  const lattes = (dados.lattes_id as string | null | undefined) || "";
  return {
    has_pendencia_orcid: !orcid.trim(),
    has_pendencia_lattes: !lattes.trim(),
  };
}

export const onBeneficiarioWrite = onDocumentWritten(
  { region: REGIAO_GATILHO, document: "beneficiarios/{id}" },
  async (event) => {
    const afterSnap = event.data?.after;
    if (!afterSnap || !afterSnap.exists) return;

    const depois = afterSnap.data() as Record<string, unknown>;
    const esperado = calcularPendencias(depois);

    const divergeOrcid = depois.has_pendencia_orcid !== esperado.has_pendencia_orcid;
    const divergeLattes = depois.has_pendencia_lattes !== esperado.has_pendencia_lattes;
    if (!divergeOrcid && !divergeLattes) return;

    await db.collection("beneficiarios").doc(event.params.id).update({
      ...esperado,
      updated_at: FieldValue.serverTimestamp(),
    });
  }
);
