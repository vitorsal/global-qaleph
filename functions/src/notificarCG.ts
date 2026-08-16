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
import { urlModulo } from "./lib/notificar";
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

  // Carrega rede + tema
  const [redeSnap, temaSnap] = await Promise.all([
    db.collection("redes").doc(rede).get(),
    tema_id ? db.collection("redes").doc(rede).collection("temas").doc(tema_id).get() : null,
  ]);

  const redeData = redeSnap.data() as { nome?: string; sigla?: string; ies_coordenadora?: string } | undefined;
  const temaData = temaSnap?.data() as { nome?: string } | undefined;
  const nomeRede = redeData?.sigla || rede.toUpperCase();
  const nomeTema = temaData?.nome || tema_id || "(tema sem nome)";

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

  const titulo = tipo === "novo_coord_tema"
    ? `Nova indicacao de Coord. de Tema na Rede ${nomeRede}`
    : `Substituicao de Coord. de Tema na Rede ${nomeRede}`;

  // O link levava ao modulo antigo do portal da UFG
  // (financeprpg.web.app/privado/projetos/capes-global/usuarios), que nao e' a
  // tela desta rede nem existe para quem so' tem acesso a ela. Agora leva a
  // Configuracoes da propria rede, que e' onde o vinculo aparece.
  const linkRegistro = urlModulo(rede, "configuracoes");

  // Para cada destinatario, criar notificacao + e-mail
  for (const dest of destinatarios) {
    try {
      const notifRef = db.collection("usuarios").doc(dest.uid).collection("notificacoes").doc();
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
        const html = buildHtml(
          titulo,
          `<p>Prezado(a) <strong>${dest.doc.nome || dest.doc.email}</strong>,</p>
           <p>A ${redeData?.ies_coordenadora?.toUpperCase() || "IES coordenadora"}, na qualidade de coordenadora da Rede ${nomeRede}, registrou a indicacao de
           <strong>${usuarioCoordTema.nome || usuarioCoordTema.email}</strong> como Coordenador(a) do Tema "<em>${nomeTema}</em>".</p>
           <p>A indicacao foi aprovada pelo Comite Gestor conforme ata arquivada no sistema.</p>
           <p>Acesse o registro: <a href="${linkRegistro}">${linkRegistro}</a></p>`,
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
