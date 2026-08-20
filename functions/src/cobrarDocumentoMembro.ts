/**
 * cobrarDocumentoMembro — três dias para comprovar o papel, e depois o acesso
 * é suspenso.
 *
 * O documento que prova a delegação — a ata, a portaria, o ofício — deixou de
 * barrar a entrada do membro. Exigi-lo no ato do cadastro travava a implantação
 * no pior momento: quem administra a rede sabe quem são os membros muito antes
 * de ter o PDF digitalizado na mão, e o vínculo esperava o arquivo para
 * existir.
 *
 * A troca não é "deixar de cobrar": é cobrar DEPOIS, com prazo e consequência.
 * `cadastrarMembro` grava `documento_prazo` quando o papel exige comprovação e
 * ela não veio. Esta rotina roda todo dia e faz três coisas:
 *
 *   avisa, nos dias que faltam, quem ainda não entregou;
 *   SUSPENDE quem passou do prazo — `ativo: false`;
 *   devolve o acesso sozinha quando o documento chega.
 *
 * SUSPENDE, E NÃO APAGA. O vínculo fica, o histórico fica, e anexar o documento
 * reativa sem recadastrar ninguém. Desativação é ato de quem administra, com
 * motivo e data; isto aqui é uma tranca que a própria pessoa abre.
 *
 * O AVISO VAI PARA OS DOIS. Para a pessoa, que é quem tem o documento; e para
 * quem a cadastrou, que é quem responde pela rede e vai descobrir a suspensão
 * de qualquer jeito — melhor antes que pelo chamado de alguém sem acesso.
 */

import { onSchedule } from "firebase-functions/v2/scheduler";
import { FieldValue } from "firebase-admin/firestore";
import * as functions from "firebase-functions";
import { db } from "./lib/firebase";
import {
  enviarNotificacao, paragrafo, paragrafoHtml, destaque, urlModulo,
} from "./lib/notificar";

/** Os dias em que se avisa. 0 é o dia do vencimento. */
const MARCOS = new Set([3, 2, 1, 0]);

export interface Pendencia {
  /** Dias que faltam. Negativo depois do prazo. */
  dias: number;
  /** Passou do prazo e o acesso tem de cair. */
  suspender: boolean;
  /** Está dentro de um dia de aviso. */
  avisar: boolean;
}

/**
 * O que fazer com este membro hoje.
 *
 * Função pura e exportada porque é A REGRA, e o que ela decide tira o acesso
 * de alguém. `dias >= 0` é dentro do prazo; no dia do vencimento ainda dá para
 * enviar, e por isso a suspensão só acontece a partir do dia seguinte.
 */
export function pendenciaDoDocumento(
  m: Record<string, unknown>, hoje: string,
): Pendencia | null {
  // Já entregou, ou o papel nunca exigiu: nada a cobrar.
  const prazo = m.documento_prazo;
  if (typeof prazo !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(prazo)) return null;
  // Documento anexado depois do cadastro: a marca some, e com ela a cobrança.
  if ((m.documento as { arquivo?: unknown } | null)?.arquivo) return null;

  const dias = Math.round(
    (Date.parse(prazo + "T00:00:00Z") - Date.parse(hoje + "T00:00:00Z")) / 86400000,
  );
  if (!Number.isFinite(dias)) return null;

  return { dias, suspender: dias < 0, avisar: MARCOS.has(dias) };
}

export const cobrarDocumentoMembro = onSchedule(
  {
    // Antes das outras varreduras: quem for suspenso hoje não deve receber, na
    // sequência, o aviso de prazo de uma peça que já não pode entregar.
    schedule: "0 6 * * *",
    timeZone: "America/Sao_Paulo",
    region: "us-central1",
    timeoutSeconds: 540,
  },
  async () => {
    const hoje = new Date()
      .toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

    const redes = await db.collection("redes").get();
    for (const redeDoc of redes.docs) {
      if (redeDoc.data()?.ativa === false) continue;
      const rede = redeDoc.id;
      const sigla = String(redeDoc.data()?.sigla || rede).toUpperCase();

      try {
        const snap = await redeDoc.ref.collection("membros").get();
        let avisados = 0;
        let suspensos = 0;

        for (const doc of snap.docs) {
          const m = doc.data() as Record<string, unknown>;
          const achado = pendenciaDoDocumento(m, hoje);
          if (!achado) {
            // O documento chegou depois do cadastro e o vínculo continua
            // suspenso: a tranca se abre sozinha, porque foi ela que fechou.
            if (m.suspenso_por === "documento" && m.ativo === false) {
              await doc.ref.update({
                ativo: true,
                suspenso_por: FieldValue.delete(),
                documento_prazo: FieldValue.delete(),
              });
            }
            continue;
          }

          const nome = String(m.nome || m.email || doc.id);
          const link = urlModulo(rede, "configuracoes");

          if (achado.suspender && m.ativo !== false) {
            await doc.ref.update({
              ativo: false,
              suspenso_por: "documento",
              suspenso_em: FieldValue.serverTimestamp(),
            });
            suspensos++;
            await enviarNotificacao(rede, [
              { uid: doc.id, email: String(m.email || ""), nome },
            ], {
              tipo: "membro_suspenso",
              titulo: `Acesso suspenso — falta o documento do seu papel na ${sigla}`,
              resumo: "O prazo de tres dias venceu sem o envio da comprovacao.",
              link,
              corpoHtml: paragrafoHtml(
                `O seu acesso a rede <strong>${sigla}</strong> esta suspenso porque `
                + "o documento que comprova o seu papel nao foi enviado dentro do "
                + "prazo de tres dias.")
                + destaque(
                  "O acesso volta assim que o documento chegar",
                  paragrafo("Nada foi apagado: o vinculo e o historico continuam "
                    + "onde estavam, e anexar a comprovacao reativa sem recadastrar."),
                  "aviso")
                + paragrafo("Fale com quem administra a rede para anexar a ata, "
                  + "portaria ou oficio que designou voce."),
            });
            continue;
          }

          if (achado.avisar && m.ativo !== false) {
            avisados++;
            const quanto = achado.dias === 0
              ? "hoje e' o ultimo dia"
              : `faltam ${achado.dias} ${achado.dias === 1 ? "dia" : "dias"}`;
            await enviarNotificacao(rede, [
              { uid: doc.id, email: String(m.email || ""), nome },
            ], {
              tipo: "membro_documento",
              titulo: `Falta o documento do seu papel na ${sigla} — ${quanto}`,
              resumo: "Sem a comprovacao, o acesso e' suspenso ao fim do prazo.",
              link,
              corpoHtml: paragrafoHtml(
                `Voce foi cadastrado na rede <strong>${sigla}</strong>, e o papel `
                + "que voce recebe precisa da comprovacao formal — a ata, a portaria "
                + "ou o oficio que designou voce.")
                + destaque(
                  `${quanto[0].toUpperCase()}${quanto.slice(1)}`,
                  paragrafo("Passado o prazo, o acesso e' suspenso ate' o documento "
                    + "chegar. Nada e' apagado."),
                  "aviso")
                + paragrafo("Quem administra a rede anexa o documento pela tela de "
                  + "Configuracoes, em Membros."),
            });
          }
        }

        if (avisados || suspensos) {
          functions.logger.info(
            `[membro] ${rede}: ${avisados} avisado(s), ${suspensos} suspenso(s) em ${hoje}`);
        }
      } catch (e) {
        functions.logger.error(`[membro] cobranca de documento falhou em ${rede}:`, e);
      }
    }
  },
);
