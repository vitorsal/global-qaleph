/**
 * onChamadoResolvido (trigger) — quem abriu o chamado fica sabendo que ele
 * fechou.
 *
 * Ate' aqui o suporte era um caminho de mao unica. A pessoa clicava em
 * Suporte, descrevia o defeito, recebia um protocolo — e nunca mais ouvia
 * falar do assunto. Do lado de ca' a fila andava: alguem lia, arrumava, e
 * clicava em "Marcar resolvido". Do lado de la' o silencio era o mesmo do
 * chamado que ninguem tinha lido. Quem relata duas vezes e nao ouve resposta
 * nenhuma para de relatar, e o botao de suporte vira enfeite.
 *
 * O gatilho reage a UMA transicao: `aberto -> resolvido`. Reabrir nao avisa
 * ninguem — reabrir e' movimento interno da triagem, e "o seu chamado voltou
 * para a fila" nao e' noticia para quem esta' esperando conserto.
 *
 * E-MAIL SEMPRE, sino quando der. O autor pode ser o Comite Administrativo de
 * uma rede ou o beneficiario que nem membro e' — o sino de `nav.js` so' existe
 * para quem tem vinculo, e um aviso que so' aparece la' nao alcancaria metade
 * de quem abre chamado. Por isso o e-mail e' o canal, e o sino e' o extra de
 * quem por acaso o tem.
 *
 * A RESPOSTA e' opcional e vai no mesmo e-mail. Ela e' escrita por quem
 * atende, na tela da plataforma, no instante de fechar — ver `plataforma.js`.
 * Sem ela o aviso ainda sai, dizendo que o chamado foi atendido; e' o minimo
 * que se deve a quem escreveu.
 *
 * IDEMPOTENCIA por `avisado_em`, e a marca e' posta ANTES do envio, dentro de
 * transacao. Gatilho do Firestore e' at-least-once: a mesma entrega repetida
 * mandaria o segundo e-mail identico ao primeiro. A marca e' limpa quando o
 * chamado reabre — pelo proprio gatilho, e nao pela tela —, para o segundo
 * fechamento poder avisar de novo.
 */

import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { FieldValue } from "firebase-admin/firestore";
import * as functions from "firebase-functions";
import { db } from "./lib/firebase";
import { REGIAO_GATILHO } from "./lib/regiao";
import {
  enviarNotificacao, paragrafo, destaque, tabela, urlModulo, fmtData, SITE_URL,
} from "./lib/notificar";

/** Os mesmos tres tipos que `suporte.js` oferece e a regra do Firestore prende. */
const TIPO: Record<string, string> = {
  erro: "Erro",
  sugestao: "Sugestão",
  duvida: "Dúvida",
};

interface Chamado {
  tipo?: string;
  texto?: string;
  situacao?: string;
  uid?: string;
  email?: string;
  nome?: string;
  rede?: string;
  url?: string;
  resposta?: string;
  criado_em?: unknown;
  avisado_em?: unknown;
}

/**
 * O sino so' vale para quem e' membro ATIVO da rede do chamado.
 *
 * `contexto()` em `suporte.js` grava a rede a partir do gate — mas tem um
 * `window.CGT.REDE` de reserva, que uma tela fora do sistema de gestao pode
 * ter definido. Escrever o aviso in-app sob um membro que nao existe cria uma
 * subcolecao orfa: ninguem le', e a regra do sino exige que o dono seja o uid
 * do caminho. Confirmar custa uma leitura e evita escrita paga sem leitor —
 * que e' exatamente o defeito que a nota de `notificar.ts` registra.
 */
async function ehMembroAtivo(rede: string, uid: string): Promise<boolean> {
  if (!rede || !uid) return false;
  try {
    const snap = await db.collection("redes").doc(rede)
      .collection("membros").doc(uid).get();
    return snap.exists && snap.data()?.ativo === true;
  } catch (err) {
    functions.logger.warn(`[chamado] falha ao conferir membro ${uid}@${rede}:`, err);
    return false;
  }
}

export const onChamadoResolvido = onDocumentUpdated(
  { document: "chamados/{id}", region: REGIAO_GATILHO, maxInstances: 10 },
  async (event) => {
    const antes = event.data?.before.data() as Chamado | undefined;
    const depois = event.data?.after.data() as Chamado | undefined;
    if (!antes || !depois) return;

    const id = event.params.id as string;
    const ref = db.collection("chamados").doc(id);

    // Reabriu: apaga a marca, para o proximo fechamento poder avisar. Esta
    // escrita dispara o gatilho de novo, e na segunda passagem nenhuma das
    // duas transicoes casa — o `return` logo abaixo fecha o ciclo.
    if (antes.situacao === "resolvido" && depois.situacao !== "resolvido") {
      if (depois.avisado_em) {
        await ref.update({ avisado_em: FieldValue.delete() });
      }
      return;
    }

    if (antes.situacao === "resolvido" || depois.situacao !== "resolvido") return;

    // Reserva o aviso antes de mandar. A transacao le o documento VIVO, e nao
    // o retrato do evento: e' o unico jeito de a segunda entrega da mesma
    // mensagem encontrar a marca ja' posta.
    const reservou = await db.runTransaction(async (tx) => {
      const atual = await tx.get(ref);
      const d = (atual.data() || {}) as Chamado;
      if (!atual.exists || d.situacao !== "resolvido" || d.avisado_em) return false;
      tx.update(ref, { avisado_em: FieldValue.serverTimestamp() });
      return true;
    });
    if (!reservou) return;

    const email = String(depois.email || "").trim();
    const uid = String(depois.uid || "");
    const rede = String(depois.rede || "");
    const resposta = String(depois.resposta || "").trim();

    if (!email && !uid) {
      functions.logger.warn(`[chamado] ${id} resolvido sem autor identificavel`);
      return;
    }

    // Sino so' para membro ativo; para o resto, `uid: null` deixa o e-mail
    // como unico canal — que e' o que `enviarNotificacao` faz com uid nulo.
    const comSino = await ehMembroAtivo(rede, uid);

    const ficha = tabela([
      ["Protocolo", id],
      ["Tipo", TIPO[String(depois.tipo)] || depois.tipo],
      ["Aberto em", fmtData(depois.criado_em)],
      ["Tela", depois.url],
    ]);

    // O relato volta junto. Entre abrir o chamado e receber esta resposta
    // podem ter passado semanas, e "resolvemos o que voce pediu" sem dizer o
    // que era obriga a pessoa a lembrar sozinha de que se trata.
    const corpoHtml = ""
      + paragrafo("O chamado que você abriu pelo botão de suporte foi atendido.")
      + ficha
      + destaque("O que você relatou", paragrafo(String(depois.texto || "")), "info")
      + (resposta ? destaque("Resposta de quem atendeu", paragrafo(resposta), "ok") : "")
      + paragrafo(
        "Se o problema continuar, abra um chamado novo pelo botão de suporte, "
        + "na tela em que ele acontece.");

    const enviados = await enviarNotificacao(
      rede,
      [{ uid: comSino ? uid : null, nome: String(depois.nome || email), email }],
      {
        tipo: "chamado_resolvido",
        titulo: "Chamado atendido",
        assunto: "O seu chamado de suporte foi atendido",
        resumo: resposta
          ? `Chamado atendido: ${resposta.slice(0, 140)}`
          : "O chamado que você abriu pelo botão de suporte foi atendido.",
        corpoHtml,
        link: rede ? urlModulo(rede, "painel") : SITE_URL,
        meta: { chamado_id: id },
      },
    );

    functions.logger.info(
      `[chamado] ${id} resolvido — avisado=${enviados} sino=${comSino} rede=${rede || "-"}`);
  },
);
