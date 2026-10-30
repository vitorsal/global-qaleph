/**
 * dimensoes.ts — a meta dos indicadores do Anexo III.
 *
 * ── Por que existe UMA callable so, e por que ela nao calcula nada ──
 *
 * O cadastro manual do VALOR do indicador acabou. O valor passa a ser
 * calculado (`automacao/capes-global/dimensoes_calcular.py`) ou importado
 * (`importar_dimensoes.py`); os dois rodam com o Admin SDK e nao dependem de
 * regra nem de callable. Para o valor, portanto, nao ha nada a expor.
 *
 * Sobra a META. Ela nao e medicao, e alvo: decisao humana, sem lastro em
 * nenhuma colecao. E ela e critica porque e o denominador do percentual da
 * dimensao — `soma(valor)/soma(meta)` (SCHEMA.md, colecao `dimensoes`). Com a
 * escrita direta do cliente negada (ver regras), a meta ficaria sem caminho
 * algum. Este arquivo e esse caminho: onCall com verificacao de papel,
 * transacao e trilha append-only, exatamente onde cabe validar e auditar.
 *
 * O que esta funcao NAO faz, de proposito:
 *
 *   - nao recalcula sob demanda. As formulas moram no Python. Reimplementa-las
 *     aqui criaria duas fontes para o mesmo numero, que e como um indicador
 *     comeca a divergir de si mesmo. Se o recalculo imediato virar requisito,
 *     o caminho e aumentar a frequencia do coletor (ou publica-lo como funcao
 *     Python), nao duplicar a conta em TypeScript.
 *   - nao cria indicador. O catalogo (dim, nome, unidade) entra por
 *     `importar_dimensoes.py`, que e quem sabe quais indicadores existem e
 *     quais sao derivaveis. Meta em indicador inexistente devolve `not-found`.
 *   - nao toca em `valor`, `origem`, `formula` nem `calculado_em`. Esses campos
 *     sao do coletor; sobrescreve-los pela callable quebraria a auditabilidade
 *     do numero.
 *
 * Payload:
 *   {
 *     rede: 'demo',
 *     indicador_id: 'dim2-ind1',
 *     meta: 50,
 *     justificativa: 'Readequacao apos corte de 30% no valor aprovado.'
 *   }
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { db } from "./lib/firebase";
import { ehPlataforma, getMembro, getRede, nomeDoAtor } from "./lib/membros";

/** Justificativa curta demais nao e trilha de auditoria, e ruido. */
const MIN_JUSTIFICATIVA = 10;

/** Teto sanitario: meta acima disso e quase sempre digito a mais. */
const META_MAXIMA = 1_000_000_000;

interface Payload {
  rede: string;
  indicador_id: string;
  meta: number;
  justificativa: string;
}

interface Ator {
  uid: string;
  nome: string;
  via: "plataforma" | "comite_administrativo";
}

/**
 * Meta e alvo pactuado da rede, nao operacao de rotina: so o Comite
 * Administrativo (ou a plataforma) mexe. Coord. de tema e de projeto escrevem
 * dado nas suas colecoes, mas nao redefinem o denominador da avaliacao.
 */
async function exigirComiteAdministrativo(
  auth: { uid: string; token?: Record<string, unknown> } | undefined,
  rede: string,
): Promise<Ator> {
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
  if (m.papel !== "comite_administrativo") {
    throw new HttpsError(
      "permission-denied",
      "Apenas o Comite Administrativo da rede pode alterar a meta de um indicador.",
    );
  }
  return { uid: auth.uid, nome: nomeDoAtor(m, auth.uid), via: "comite_administrativo" };
}

export const definirMetaDimensao = onCall<Payload>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const p = request.data || ({} as Payload);
    const rede = String(p.rede || "").trim().toLowerCase();
    const indicadorId = String(p.indicador_id || "").trim();
    const justificativa = String(p.justificativa || "").trim();
    const meta = Number(p.meta);

    if (!rede) throw new HttpsError("invalid-argument", "rede e obrigatoria.");
    if (!indicadorId) throw new HttpsError("invalid-argument", "indicador_id e obrigatorio.");
    // `_calculo` e afins sao documentos de controle do coletor; a tela os
    // ignora pelo prefixo e a callable tambem tem de ignorar.
    if (indicadorId.startsWith("_")) {
      throw new HttpsError("invalid-argument", "indicador_id nao pode comecar com '_'.");
    }
    if (!Number.isFinite(meta) || meta < 0 || meta > META_MAXIMA) {
      throw new HttpsError(
        "invalid-argument",
        `meta deve ser um numero entre 0 e ${META_MAXIMA}.`,
      );
    }
    if (justificativa.length < MIN_JUSTIFICATIVA) {
      throw new HttpsError(
        "invalid-argument",
        "justificativa e obrigatoria — mudanca de meta muda o percentual da dimensao.",
      );
    }

    await getRede(rede);                                  // existe e esta ativa
    const ator = await exigirComiteAdministrativo(request.auth, rede);

    const ref = db.collection("redes").doc(rede).collection("dimensoes").doc(indicadorId);

    // Transacao por causa do `historico[]`: duas chamadas simultaneas fora de
    // transacao leriam o mesmo array e uma das duas entradas se perderia — que
    // e justamente o registro que a auditoria vai procurar.
    const resultado = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) {
        throw new HttpsError(
          "not-found",
          `Indicador "${indicadorId}" nao existe na rede "${rede}". ` +
          "O catalogo de indicadores entra por importar_dimensoes.py.",
        );
      }

      const atual = snap.data() as { meta?: number; historico?: unknown[] };
      const metaAnterior = Number.isFinite(Number(atual.meta)) ? Number(atual.meta) : null;

      if (metaAnterior === meta) {
        return { alterado: false, meta_anterior: metaAnterior };
      }

      const evento = {
        acao: "meta_definida",
        por: ator.uid,
        por_nome: ator.nome,
        via: ator.via,
        // serverTimestamp nao funciona dentro de array — mesmo motivo de
        // lib/membros.ts:181.
        em: Timestamp.now(),
        meta_anterior: metaAnterior,
        meta_nova: meta,
        justificativa,
      };

      tx.set(ref, {
        meta,
        meta_definida_por: ator.uid,
        meta_definida_por_nome: ator.nome,
        meta_definida_em: FieldValue.serverTimestamp(),
        meta_justificativa: justificativa,
        historico: FieldValue.arrayUnion(evento),
      }, { merge: true });

      return { alterado: true, meta_anterior: metaAnterior };
    });

    return {
      ok: true,
      rede,
      indicador_id: indicadorId,
      meta,
      ...resultado,
    };
  },
);
