/**
 * onLinkPpgCadastrado (trigger) — avisa a plataforma quando o CA cadastra
 * URLs de paginas de PPG.
 *
 * O fluxo combinado e: o Comite Administrativo conhece as instituicoes e
 * cadastra as pessoas e os links; a plataforma escreve a receita de raspagem.
 * Este gatilho e a ponte entre os dois.
 *
 * Duas decisoes que importam:
 *
 * 1. AGRUPA POR DOMINIO. 31 links da UFG cadastrados de uma vez geram UM
 *    item de fila, nao 31 avisos. O contador vive em
 *    `plataforma_fila_receitas/{dominio}` e cresce por incremento.
 *
 * 2. SO AVISA O QUE FALTA. Se ja existe receita ativa para o dominio, o
 *    link novo e atendido sozinho pelo coletor e a plataforma nao e
 *    incomodada. O trabalho manual e proporcional a dominios NOVOS, nao a
 *    paginas cadastradas.
 *
 * A fila carrega o esqueleto da receita pronto, para a plataforma so
 * preencher a estrategia e o catalogo.
 */

import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { REGIAO_GATILHO } from "./lib/regiao";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "./lib/firebase";

/** Dominio registravel aproximado — espelha `web.dominio_de()` dos coletores. */
function dominioDe(url: string): string {
  try {
    const host = new URL(url).hostname.toLowerCase();
    const p = host.split(".");
    if (p.length >= 3 && ["edu", "gov", "org", "com", "net"].includes(p[p.length - 2])) {
      return p.slice(-3).join(".");
    }
    return p.length >= 2 ? p.slice(-2).join(".") : host;
  } catch {
    return "";
  }
}

export const onLinkPpgCadastrado = onDocumentWritten(
  {
    document: "redes/{rede}/comunicacao_ppgs/{ppgId}",
    region: REGIAO_GATILHO,
    maxInstances: 10,
  },
  async (event) => {
    const antes = event.data?.before.data();
    const depois = event.data?.after.data();
    if (!depois) return;                     // apagado: nada a fazer

    const urlNova = (depois.link_original || "").trim();
    const urlAntiga = (antes?.link_original || "").trim();
    if (!urlNova || urlNova === urlAntiga) return;   // so reage a link novo/trocado

    const dominio = dominioDe(urlNova);
    if (!dominio) return;

    const rede = event.params.rede as string;

    // Ja ha receita ativa? Entao o coletor resolve sozinho.
    const receita = await db.collection("receitas_scraping").doc(dominio).get();
    if (receita.exists && receita.data()?.ativa === true) {
      await db.collection("receitas_scraping").doc(dominio).set({
        ppgs_atendidos: FieldValue.increment(1),
        ultimo_uso_em: FieldValue.serverTimestamp(),
      }, { merge: true });
      return;
    }

    // Sem receita: entra (ou soma) na fila da plataforma.
    const filaRef = db.collection("plataforma_fila_receitas").doc(dominio);
    await db.runTransaction(async (tx) => {
      const atual = await tx.get(filaRef);
      const redes: string[] = atual.exists ? (atual.data()?.redes || []) : [];
      if (!redes.includes(rede)) redes.push(rede);

      tx.set(filaRef, {
        dominio,
        redes,
        ppgs_aguardando: FieldValue.increment(1),
        // Amostra para a plataforma abrir e inspecionar sem procurar.
        exemplo_url: atual.exists ? (atual.data()?.exemplo_url || urlNova) : urlNova,
        status: atual.exists ? (atual.data()?.status || "pendente") : "pendente",
        detectado_em: atual.exists
          ? (atual.data()?.detectado_em || FieldValue.serverTimestamp())
          : FieldValue.serverTimestamp(),
        atualizado_em: FieldValue.serverTimestamp(),
        esqueleto: {
          dominio,
          estrategia: "manual",       // padrao | catalogo | manual
          padroes_ppg: [],
          catalogo_url: "",
          catalogo_regex_link: "",
          deteccao: "hreflang",
          rotas_idioma: ["/en", "/en-us"],
          ativa: false,
        },
      }, { merge: true });
    });
  },
);
