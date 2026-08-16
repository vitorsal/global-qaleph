/**
 * minhasRedes — de que redes esta pessoa participa.
 *
 * Existe por causa da porta de entrada sem rede. Em `/{nome}/` o endereco ja
 * diz de que rede se trata, e o gate resolve o vinculo lendo
 * `redes/{rede}/membros/{uid}` — um documento, caminho conhecido. Em `/` nao
 * ha nome nenhum, e a pergunta se inverte: dado o uid, QUAIS redes?
 *
 * O cliente nao consegue responder isso sozinho. `firestore.rules` libera a
 * leitura de `membros/{uid}` apenas dentro de `redes/{rede}` e so' para o
 * proprio dono; nao existe `match /{path=**}/membros/{uid}`, entao uma consulta
 * collectionGroup do navegador e' negada. Abrir essa regra alargaria a
 * superficie so' para atender a tela de entrada. Aqui o Admin SDK ignora as
 * regras por natureza, e o filtro por `uid` e' cravado no servidor a partir de
 * `request.auth` — quem chama nao escolhe de quem sao os vinculos que voltam.
 *
 * Nao decide acesso. Devolve o mapa de para onde a pessoa pode ir; quem barra
 * contrato vencido, vinculo desativado e escopo continua sendo o gate de cada
 * rede e a regra do Firestore. Por isso rede com contrato vencido VOLTA na
 * lista: mandar a pessoa para la' e deixar o gate explicar "acesso suspenso" e'
 * melhor do que sumir com a rede e deixa-la achando que perdeu o cadastro.
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { db } from "./lib/firebase";

interface Vinculo {
  /** Slug da rede — o primeiro segmento do endereco. */
  slug: string;
  /** Nome de exibicao, para a tela de escolha quando ha mais de uma. */
  nome: string;
  papel: string | null;
  /** Veio do modelo legado (`usuarios/{uid}.authz_redes_ca_cg`). */
  legado: boolean;
}

export const minhasRedes = onCall(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
      throw new HttpsError("unauthenticated", "Entre para ver as suas redes.");
    }

    // Modelo novo. O `uid` e' campo, nao so' ID do documento (ver
    // lib/membros.ts montarVinculo) — sem isso nao daria para consultar por
    // collectionGroup, porque ID de documento nao e' filtravel entre colecoes.
    //
    // Exige indice de escopo COLLECTION_GROUP em `membros.uid`, declarado em
    // firestore.indexes.json (fieldOverrides). Sem ele o Firestore recusa a
    // consulta com FAILED_PRECONDITION.
    const porMembro = await db
      .collectionGroup("membros")
      .where("uid", "==", uid)
      .get();

    const encontradas = new Map<string, Vinculo>();

    for (const doc of porMembro.docs) {
      // Vinculo desativado nao e' porta: quem saiu da rede nao volta por aqui.
      if (doc.get("ativo") === false) continue;
      // .../redes/{slug}/membros/{uid} — o avo' do documento e' a rede.
      const slug = doc.ref.parent.parent?.id;
      if (!slug) continue;
      encontradas.set(slug, {
        slug,
        nome: slug,
        papel: (doc.get("papel") as string) || null,
        legado: false,
      });
    }

    // Modelo legado. `membroDaRede()` em firestore.rules ainda aceita este
    // caminho, entao quem entra so' por ele TEM acesso — some-lo da lista
    // mandaria um CA legitimo para a tela de "peca seu cadastro".
    try {
      const usuario = await db.collection("usuarios").doc(uid).get();
      const legadas = (usuario.get("authz_redes_ca_cg") as string[]) || [];
      for (const slug of legadas) {
        if (typeof slug !== "string" || !slug || encontradas.has(slug)) continue;
        encontradas.set(slug, { slug, nome: slug, papel: null, legado: true });
      }
    } catch (e) {
      // Falha aqui nao derruba a resposta: o modelo novo ja respondeu, e negar
      // a entrada inteira por causa do caminho legado seria trocar um problema
      // pequeno por um grande.
      console.warn("[minhasRedes] vinculo legado indisponivel:", e);
    }

    const slugs = [...encontradas.keys()];
    if (!slugs.length) return { redes: [] };

    // O nome de exibicao vem do doc da rede. Uma leitura por rede, e sao
    // poucas por pessoa; `getAll` resolve em uma viagem so'.
    const refs = slugs.map((s) => db.collection("redes").doc(s));
    const docsRede = await db.getAll(...refs);

    for (const docRede of docsRede) {
      const v = encontradas.get(docRede.id);
      if (!v) continue;
      // Rede apagada: o vinculo ficou orfao. Nao oferecer — o destino nao
      // existe, e o gate de la' so' diria "rede nao encontrada".
      if (!docRede.exists) {
        encontradas.delete(docRede.id);
        continue;
      }
      v.nome = (docRede.get("nome") as string) || docRede.id;
    }

    // Ordem estavel e previsivel na tela de escolha.
    const redes = [...encontradas.values()].sort((a, b) =>
      a.nome.localeCompare(b.nome, "pt-BR"),
    );

    return { redes };
  },
);
