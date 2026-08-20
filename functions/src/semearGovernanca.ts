/**
 * semearGovernanca — o registro de 2025 nasce do diagnóstico, sem redigitação.
 *
 * A dimensão 1 passou a pedir, por IES e por ano, as três perguntas da seção
 * 6.2.1 do Manual do Sistema Global e a contagem de PPGs por nota. Só que boa
 * parte disso a Rede já respondeu uma vez, no diagnóstico inicial — e mandar
 * cada IES redigitar o que ela já declarou é o jeito mais seguro de a série
 * anual nunca começar.
 *
 * O QUE ESTA ROTINA COPIA, E O QUE ELA SE RECUSA A COPIAR
 *
 * `diagnostico.infraestrutura` guarda QUATRO BOOLEANOS. As perguntas do 6.2.1
 * têm TRÊS estados, e o do meio é justamente o que a dimensão existe para
 * medir. O próprio sistema já reconhece a insuficiência: `diagnostico.js` dá
 * meio ponto ao booleano e escreve "Unidade de RI declarada", com o comentário
 * dizendo que "nota cheia exige o registro no organograma, que a forma simples
 * não guarda".
 *
 *   unidade_ri: false            -> 'nao'. Um "não" não superestima nada.
 *   unidade_ri: true             -> NADA. Pode ser 'sim' ou 'em_inclusao', e o
 *                                  booleano não distingue. Escolher seria
 *                                  escolher a resposta mais favorável num
 *                                  documento que vai para a CAPES.
 *   pei: true                    -> NADA. A pergunta é "publicado E integrado
 *                                  ao PDI"; o booleano diz que há PEI.
 *   capacitacao_linguistica:true -> NADA. 'sim' ou 'parceria_externa'.
 *
 * A contagem de PPGs por nota é o oposto: sai exata de `diagnostico.ppgs[]`,
 * que traz a nota de cada um. É também o que mais dá trabalho de levantar à
 * mão, e o que esta rotina de fato poupa.
 *
 * IDEMPOTENTE. O id é `{sigla}-2025`, e um registro que já exista não é tocado
 * — nem para completar. Quem respondeu à mão respondeu, e sobrescrever com o
 * diagnóstico de anos atrás apagaria trabalho.
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { FieldValue } from "firebase-admin/firestore";
import * as functions from "firebase-functions";
import { db } from "./lib/firebase";
import { ehPlataforma, getMembro } from "./lib/membros";

/** O ano do diagnóstico: 2017 a 2025 é histórico, e 2025 é a foto mais recente. */
const ANO = 2025;

/** Quem pode rodar: os dois comitês da Rede, e a plataforma. */
const PAPEIS = ["comite_gestor", "comite_administrativo"];

interface Payload { rede?: string }

export interface Semeado {
  sigla: string;
  criado: boolean;
  motivo?: string;
  respostas: number;
  ppgs: number;
}

/** Sigla em forma de id: sem acento, maiúscula, e o que não for letra vira '-'. */
export function idDaSigla(bruta: unknown): string {
  return String(bruta ?? "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toUpperCase().trim()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * O que dá para afirmar a partir de um booleano do diagnóstico.
 *
 * `false` vira 'nao'. `true` não vira nada — e essa é a decisão inteira desta
 * rotina. Pura e exportada porque é A REGRA, e porque o que ela decide vai
 * para dentro de um documento de avaliação.
 */
export function respostaDoBooleano(v: unknown): "nao" | null {
  return v === false ? "nao" : null;
}

/** Quantos PPGs em cada nota, a partir da lista do diagnóstico. */
export function contarPpgs(ppgs: unknown): Record<string, number> {
  const fora: Record<string, number> = {};
  if (!Array.isArray(ppgs)) return fora;
  for (const p of ppgs) {
    const nota = Number((p as { nota?: unknown } | null)?.nota);
    if (nota === 5 || nota === 6 || nota === 7) {
      const k = "ppgs_nota_" + nota;
      fora[k] = (fora[k] || 0) + 1;
    }
  }
  return fora;
}

/** O documento que a IES ganha, com o que se pôde afirmar — e só isso. */
export function registroDe(diag: Record<string, unknown>): Record<string, unknown> {
  const infra = (diag.infraestrutura || {}) as Record<string, unknown>;
  const doc: Record<string, unknown> = {
    ies: String(diag.sigla || "").trim(),
    ano: ANO,
  };

  const pei = respostaDoBooleano(infra.pei);
  if (pei) doc.pei_publicado = pei;
  const ri = respostaDoBooleano(infra.unidade_ri);
  if (ri) doc.unidade_ri = ri;
  const ling = respostaDoBooleano(infra.capacitacao_linguistica);
  if (ling) doc.centro_linguistico = ling;

  Object.assign(doc, contarPpgs(diag.ppgs));
  return doc;
}

export const semearGovernanca = onCall<Payload>(
  { region: "us-central1", maxInstances: 5 },
  async (request) => {
    const rede = String(request.data?.rede || "").trim().toLowerCase();
    if (!rede) throw new HttpsError("invalid-argument", "rede e obrigatoria.");

    const uid = request.auth?.uid;
    if (!uid) throw new HttpsError("unauthenticated", "Entre para continuar.");

    if (!ehPlataforma(request.auth)) {
      const membro = await getMembro(rede, uid);
      const papel = String((membro || {}).papel || "");
      if (!membro || membro.ativo === false || PAPEIS.indexOf(papel) < 0) {
        throw new HttpsError(
          "permission-denied",
          "So' o Comite Gestor ou o Comite Administrativo da Rede pode semear.",
        );
      }
    }

    const base = db.collection("redes").doc(rede);
    // `diagnostico`, uma IES por documento — e nao o catalogo `ies`, que e'
    // global. O SCHEMA avisa, e ja' custou um defeito nesta mesma dimensao.
    const [diagSnap, govSnap] = await Promise.all([
      base.collection("diagnostico").get(),
      base.collection("governanca_ies").get(),
    ]);

    const jaTem = new Set(
      govSnap.docs
        .map((d) => d.data() as Record<string, unknown>)
        .filter((g) => Number(g.ano) === ANO)
        .map((g) => idDaSigla(g.ies)),
    );

    const feito: Semeado[] = [];
    for (const d of diagSnap.docs) {
      const diag = d.data() as Record<string, unknown>;
      const sigla = String(diag.sigla || "").trim();
      const id = idDaSigla(sigla);
      if (!id) continue;

      if (jaTem.has(id)) {
        // Nem para completar. Quem respondeu a' mao respondeu, e sobrescrever
        // com o diagnostico de anos atras apagaria trabalho.
        feito.push({ sigla, criado: false, motivo: "ja respondido", respostas: 0, ppgs: 0 });
        continue;
      }

      const doc = registroDe(diag);
      const respostas = ["pei_publicado", "unidade_ri", "centro_linguistico"]
        .filter((k) => doc[k]).length;
      const ppgs = ["ppgs_nota_5", "ppgs_nota_6", "ppgs_nota_7"]
        .reduce((s, k) => s + (Number(doc[k]) || 0), 0);

      await base.collection("governanca_ies").doc(id + "-" + ANO).set({
        ...doc,
        // A procedencia fica gravada: quem abrir o registro precisa saber que
        // as respostas em branco nao foram esquecidas — elas nao puderam ser
        // deduzidas de um booleano.
        semeado_de: "diagnostico",
        criadoEm: FieldValue.serverTimestamp(),
      });
      feito.push({ sigla, criado: true, respostas, ppgs });
    }

    const criados = feito.filter((f) => f.criado).length;
    functions.logger.info(
      `[governanca] ${rede}: ${criados} registro(s) de ${ANO} semeados do diagnostico`,
    );
    return { ano: ANO, criados, total: feito.length, detalhe: feito };
  },
);
