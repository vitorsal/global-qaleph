/**
 * notificarCGNovoCoordTema (trigger) — apos qualquer escrita em usuarios/{uid},
 * detecta vinculos coord_tema novos (notificado_em == null) e notifica todos os
 * membros de CG e CA da rede correspondente:
 *   1. cria entrada em usuarios/{membro_uid}/notificacoes/{id}
 *   2. dispara e-mail via Gmail API (mesmo transporte de pedidoNotify)
 *   3. marca o vinculo com notificado_em = serverTimestamp (idempotencia)
 *
 * Tambem detecta substituicoes (vinculo coord_tema que ganhou data_fim) e
 * envia notificacao com tipo='substituicao_coord_tema'.
 */

import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import * as functions from "firebase-functions";
import { db } from "./lib/firebase";
import { sendEmail, buildHtml } from "./lib/mailer";
import { urlModulo, esc } from "./lib/notificar";
import { REGIAO_GATILHO } from "./lib/regiao";
import type { Vinculo, UsuarioDoc, Rede } from "./lib/vinculos";

interface DiffItem {
  vinculo: Vinculo;
  tipo: "novo_coord_tema" | "substituicao_coord_tema";
}

function detectarMudancas(antes: Vinculo[], depois: Vinculo[]): DiffItem[] {
  const items: DiffItem[] = [];
  const antesById = new Map(antes.map(v => [v.id, v]));

  for (const v of depois) {
    if (v.papel !== "coord_tema") continue;
    if (v.notificado_em) continue; // ja foi notificado

    const ant = antesById.get(v.id);
    if (!ant) {
      items.push({ vinculo: v, tipo: "novo_coord_tema" });
    } else if (ant.data_fim === null && v.data_fim !== null) {
      // virou inativo => substituicao
      items.push({ vinculo: v, tipo: "substituicao_coord_tema" });
    }
  }

  return items;
}

export const notificarCGNovoCoordTema = onDocumentWritten(
  { region: REGIAO_GATILHO, document: "usuarios/{uid}" },
  async (event) => {
    const after = event.data?.after.data() as UsuarioDoc | undefined;
    const before = event.data?.before.data() as UsuarioDoc | undefined;

    if (!after) return; // delete: nada a notificar

    const antes = before?.capes_global_vinculos || [];
    const depois = after.capes_global_vinculos || [];
    const mudancas = detectarMudancas(antes, depois);

    if (mudancas.length === 0) return;

    for (const { vinculo, tipo } of mudancas) {
      await processarVinculo(event.params.uid, after, vinculo, tipo);
    }
  }
);

async function processarVinculo(
  uidCoordTema: string,
  usuarioCoordTema: UsuarioDoc,
  vinculo: Vinculo,
  tipo: "novo_coord_tema" | "substituicao_coord_tema"
): Promise<void> {
  const { rede, tema_id, ata_cg_path } = vinculo;

  // Carrega a rede. O tema NAO se le mais: `tema_id` no vinculo E' o nome do
  // tema — e' por ele que `firestore.rules` compara o campo `tema` dos
  // documentos de escopo. A leitura que havia aqui buscava
  // `redes/{rede}/temas/{tema_id}` como se `tema_id` fosse id de documento;
  // nunca resolvia, e o aviso saia pelo fallback. Agora sai pelo caminho
  // curto, que e' o certo.
  const redeSnap = await db.collection("redes").doc(rede).get();

  const redeData = redeSnap.data() as { nome?: string; sigla?: string; ies_coordenadora?: string } | undefined;
  const nomeRede = redeData?.sigla || rede.toUpperCase();
  const nomeTema = tema_id || "(tema sem nome)";

  // Lista membros do CG e CA na rede
  const todosUsuariosSnap = await db.collection("usuarios").get();
  const destinatarios: Array<{ uid: string; doc: UsuarioDoc }> = [];

  for (const d of todosUsuariosSnap.docs) {
    const u = d.data() as UsuarioDoc;
    const vinc = u.capes_global_vinculos || [];
    const ehMembroCgCa = vinc.some(v =>
      v.rede === rede &&
      (v.papel === "comite_gestor" || v.papel === "comite_administrativo") &&
      v.data_fim === null
    );
    if (ehMembroCgCa) destinatarios.push({ uid: d.id, doc: u });
  }

  functions.logger.info(`[notificarCG] ${tipo} rede=${rede} tema=${tema_id} destinatarios=${destinatarios.length}`);

  // Dois usos, duas formas. `titulo` vai cru para o assunto do e-mail, que e'
  // texto (buildRawEmail ja tira CR/LF e codifica em RFC 2047); `tituloHtml`
  // vai para o <h2> do corpo, e ali um `<` no nome da rede seria marcacao.
  // Escapar o assunto encheria a caixa de entrada de `&amp;`.
  const titulo = tipo === "novo_coord_tema"
    ? `Nova indicação de Coord. de Tema na Rede ${nomeRede}`
    : `Substituição de Coord. de Tema na Rede ${nomeRede}`;
  const tituloHtml = esc(titulo);

  // O link levava ao modulo antigo do portal da UFG
  // (financeprpg.web.app/privado/projetos/capes-global/usuarios), que nao e' a
  // tela desta rede nem existe para quem so' tem acesso a ela. Agora leva a
  // Configuracoes da propria rede, que e' onde o vinculo aparece.
  const linkRegistro = urlModulo(rede, "configuracoes");

  // Para cada destinatario, criar notificacao + e-mail
  for (const dest of destinatarios) {
    try {
      // Sob o membro, dentro da rede — ver a nota em lib/notificar.ts. Em
      // `usuarios/{uid}/notificacoes` o aviso era gravado e nunca podia ser
      // lido: nao existe regra para `usuarios`, e o padrao do Firestore nega.
      const notifRef = db.collection("redes").doc(rede)
        .collection("membros").doc(dest.uid)
        .collection("notificacoes").doc();
      await notifRef.set({
        tipo,
        titulo,
        mensagem: `${usuarioCoordTema.nome || usuarioCoordTema.email} foi indicado(a) como Coord. de Tema do tema "${nomeTema}".`,
        link: linkRegistro,
        ata_path: ata_cg_path, // o destinatario pode ou nao baixar — Storage Rules valida
        lida: false,
        created_at: FieldValue.serverTimestamp(),
      });

      if (dest.doc.email) {
        // Todo valor abaixo vem do banco e foi digitado por alguem com poder
        // de cadastro (plataforma ou CA). `esc` impede que um "<" no nome de
        // uma pessoa ou de um tema vire marcacao no e-mail de todo o CG e CA.
        const html = buildHtml(
          tituloHtml,
          `<p>Prezado(a) <strong>${esc(dest.doc.nome || dest.doc.email)}</strong>,</p>
           <p>A ${esc(redeData?.ies_coordenadora?.toUpperCase() || "IES coordenadora")}, na qualidade de coordenadora da Rede ${esc(nomeRede)}, registrou a indicação de
           <strong>${esc(usuarioCoordTema.nome || usuarioCoordTema.email)}</strong> como Coordenador(a) do Tema "<em>${esc(nomeTema)}</em>".</p>
           <p>A indicação foi aprovada pelo Comitê Gestor conforme ata arquivada no sistema.</p>
           <p>Acesse o registro: <a href="${esc(linkRegistro)}">${esc(linkRegistro)}</a></p>`,
          linkRegistro
        );
        await sendEmail(dest.doc.email, titulo, html);
      }
    } catch (err) {
      functions.logger.error(`[notificarCG] falha ao notificar ${dest.uid}:`, err);
      // continua com proximos destinatarios
    }
  }

  // Marca o vinculo como notificado (idempotencia)
  const usrRef = db.collection("usuarios").doc(uidCoordTema);
  const usrSnap = await usrRef.get();
  const usrData = usrSnap.data() as UsuarioDoc;
  const novoArr = (usrData.capes_global_vinculos || []).map(v =>
    v.id === vinculo.id ? { ...v, notificado_em: Timestamp.now() } : v
  );
  await usrRef.update({ capes_global_vinculos: novoArr });
}
