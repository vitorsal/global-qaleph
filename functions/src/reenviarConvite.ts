/**
 * reenviarConvite — manda de novo o aviso de que a pessoa foi cadastrada.
 *
 * O convite sai uma vez, no cadastro. Mas ele se perde: cai no spam, a pessoa
 * apaga sem ler, troca de e-mail, ou o Gmail estava fora do ar no momento
 * exato — e o cadastro nao e' desfeito por isso. Sem reenvio, o unico jeito
 * de reavisar seria desativar e cadastrar de novo, o que sujaria o historico
 * de um problema que e' de entrega de e-mail, nao de vinculo.
 *
 * Nao cria nem altera nada: le o vinculo que ja existe e reenvia o mesmo
 * texto — aviso, endereco da rede e primeiros passos. Se o vinculo nao existe
 * ou esta desativado, recusa: reenviar convite a quem foi desativado seria
 * convidar de volta sem passar pelo cadastro.
 *
 * Quem pode: plataforma, ou o Comite Administrativo da rede — os mesmos que
 * cadastram.
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { getRede, getMembro, exigirPodeGerirMembros, type Membro } from "./lib/membros";
import { enviarConvite } from "./lib/convite";
import { db } from "./lib/firebase";

interface Payload {
  rede: string;
  /** uid do vinculo; se ausente, procura pelo e-mail. */
  uid?: string;
  email?: string;
}

export const reenviarConvite = onCall<Payload>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const p = request.data || ({} as Payload);
    const rede = String(p.rede || "").trim().toLowerCase();
    if (!rede) throw new HttpsError("invalid-argument", "rede e obrigatoria.");
    if (!p.uid && !p.email) {
      throw new HttpsError("invalid-argument", "informe uid ou email.");
    }

    const redeDoc = await getRede(rede);
    // Sem guardar o retorno: o convite deixou de dizer quem o disparou, e aqui
    // nao ha' o que gravar. A chamada FICA — ela e' o portao de autorizacao,
    // lanca quando quem pede nao pode gerir membros desta rede.
    await exigirPodeGerirMembros(request.auth as never, rede);

    // Acha o vinculo: por uid quando veio, senao pelo e-mail cadastrado.
    let membro: Membro | null = p.uid ? await getMembro(rede, p.uid) : null;
    if (!membro && p.email) {
      const email = String(p.email).trim().toLowerCase();
      const snap = await db.collection("redes").doc(rede).collection("membros")
        .where("email", "==", email).limit(1).get();
      if (!snap.empty) membro = snap.docs[0].data() as Membro;
    }

    if (!membro) {
      throw new HttpsError("not-found", "Esta pessoa nao tem vinculo com esta rede.");
    }
    if (membro.ativo === false) {
      throw new HttpsError(
        "failed-precondition",
        "O vinculo desta pessoa esta desativado. Reenviar o convite a convidaria de "
        + "volta sem passar pelo cadastro — se ela deve voltar, cadastre-a de novo.",
      );
    }

    let saiu = false;
    try {
      saiu = await enviarConvite({
        email: membro.email,
        nome: membro.nome,
        papel: membro.papel,
        rede,
        redeNome: redeDoc?.data()?.nome,
        tema: membro.tema_id || null,
        projeto: membro.projeto_id || null,
        iesOrigem: membro.ies_origem ?? null,
        iesCoordenadora: redeDoc?.data()?.ies_coordenadora ?? null,
      });
    } catch (e) {
      // Aqui a falha IMPORTA: reenviar e' a unica coisa que esta rotina faz.
      throw new HttpsError(
        "internal",
        "Nao foi possivel enviar: " + (e instanceof Error ? e.message : String(e)),
      );
    }

    // O catch acima era INALCANCAVEL para a falha que mais acontece: a Gmail
    // API recusando o envio. `sendEmail` engole essa excecao por desenho, e a
    // rotina chegava ao `ok: true` com o convite parado. A unica coisa que esta
    // funcao faz e' enviar — se nao enviou, ela falhou, e quem clicou precisa
    // saber para tentar de novo em vez de esperar.
    if (!saiu) {
      throw new HttpsError(
        "internal",
        "O e-mail nao saiu. Veja o log da funcao: se disser que o remetente nao "
        + "esta autorizado, falta concluir a verificacao de \"Enviar como\" na "
        + "conta do Gmail que assina as notificacoes.",
      );
    }

    return { ok: true, email: membro.email, rede };
  },
);
