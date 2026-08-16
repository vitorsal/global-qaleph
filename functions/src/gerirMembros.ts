/**
 * gerirMembros.ts — cadastro, alteracao e desativacao de membros de uma rede.
 *
 * Tres callables. Todas exigem plataforma OU comite_administrativo da rede.
 *
 *   cadastrarMembro   cria (ou reativa) o vinculo, com documento e trilha
 *   alterarMembro     troca papel/tema/projeto, registrando o que mudou
 *   desativarMembro   tira o acesso SEM apagar o registro
 *
 * A escrita direta em `redes/{rede}/membros` e bloqueada nas regras. Tudo
 * passa por aqui porque cadastrar exige, atomicamente: validar hierarquia,
 * garantir a identidade global, anexar documento e acrescentar ao historico.
 * Regra de Firestore nao faz isso; funcao faz.
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { db } from "./lib/firebase";
import { enviarConvite } from "./lib/convite";
import {
  PAPEIS, exigirPodeGerirMembros, getMembro, getRede, hoje, montarVinculo,
  type DocumentoComprobatorio, type Papel,
} from "./lib/membros";

/* ══════════════════════════════════════════════════════════════════
 * cadastrarMembro
 * ══════════════════════════════════════════════════════════════════ */

interface PayloadCadastro {
  rede: string;
  email: string;
  /** Opcional: quem cadastra costuma ter so o e-mail. A propria pessoa
   *  completa nome e documentacao depois, no cadastro dela. */
  nome?: string;
  papel: Papel;
  cpf?: string;
  ies_origem?: string;
  tema_id?: string;
  projeto_id?: string;
  documento?: DocumentoComprobatorio;
  data_inicio?: string;
}

export const cadastrarMembro = onCall<PayloadCadastro>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const p = request.data || ({} as PayloadCadastro);
    const rede = String(p.rede || "").trim().toLowerCase();
    if (!rede) throw new HttpsError("invalid-argument", "rede e obrigatoria.");

    const redeDoc = await getRede(rede);
    const ator = await exigirPodeGerirMembros(request.auth as never, rede);

    const email = String(p.email || "").trim().toLowerCase();
    if (!email) {
      throw new HttpsError("invalid-argument", "email e obrigatorio.");
    }
    if (!PAPEIS.includes(p.papel)) {
      throw new HttpsError("invalid-argument", `papel invalido: ${p.papel}`);
    }

    // O nome NAO e' obrigatorio. Quem cadastra costuma ter so' o e-mail em
    // maos — e o nome correto e' o que a propria pessoa informa depois. Se a
    // conta ja existir, aproveita-se o nome dela; senao fica vazio, e o
    // convite se dirige a pessoa sem nome em vez de inventar um.
    let nome = String(p.nome || "").trim();

    // O documento e' o que prova a DELEGACAO dentro da rede: uma ata, uma
    // portaria. Faz sentido cobra-lo do Comite Administrativo ao indicar os
    // demais — mas nao da plataforma ao criar o PRIMEIRO administrador, que e'
    // o ato que funda a cadeia e nao tem ata anterior a que se referir. Esse
    // ato ja fica auditado em `cadastrado_por`.
    if (ator.via !== "plataforma"
        && ["comite_administrativo", "comite_gestor", "coord_tema"].includes(p.papel)
        && !p.documento?.arquivo) {
      throw new HttpsError(
        "invalid-argument",
        `O papel "${p.papel}" exige o documento que o comprova (ata, portaria ou oficio).`,
      );
    }

    // Papel com escopo SEM escopo nao da erro em lugar nenhum: a pessoa entra,
    // ve o contexto da rede e nada do que deveria ser dela — porque a regra
    // compara o tema do documento com o `tema_id` do vinculo, e vazio nao casa
    // com nada. Falhar aqui e' o unico jeito de isso nao virar um chamado
    // "nao aparece nada para mim" semanas depois.
    if (p.papel === "coord_tema" && !String(p.tema_id || "").trim()) {
      throw new HttpsError(
        "invalid-argument",
        "Coordenacao de Tema exige o tema — sem ele a pessoa entra e nao ve nada do tema dela.",
      );
    }
    if (p.papel === "coord_projeto" && !String(p.projeto_id || "").trim()) {
      throw new HttpsError(
        "invalid-argument",
        "Coordenacao de Projeto exige o projeto — sem ele a pessoa entra e nao ve o projeto dela.",
      );
    }

    // Todo projeto pertence a um tema, entao o vinculo do Coord. de Projeto ja
    // nasce sabendo o tema — e' o que o deixa ver convenio e parceria do
    // proprio tema. Derivar aqui evita pedir duas vezes a mesma informacao.
    let temaId = p.tema_id || null;
    if (p.papel === "coord_projeto" && !temaId) {
      const proj = await db.collection("redes").doc(rede)
        .collection("projetos").doc(String(p.projeto_id)).get();
      temaId = (proj.data()?.tema as string) || null;
    }

    // Identidade global: acha ou cria a conta.
    const auth = getAuth();
    let uid: string;
    try {
      const existenteAuth = await auth.getUserByEmail(email);
      uid = existenteAuth.uid;
      if (!nome) nome = existenteAuth.displayName || "";
    } catch {
      uid = (await auth.createUser({
        email,
        ...(nome ? { displayName: nome } : {}),
        emailVerified: false,
      })).uid;
    }

    const ref = db.collection("redes").doc(rede).collection("membros").doc(uid);
    const existente = await getMembro(rede, uid);

    if (existente?.ativo) {
      throw new HttpsError(
        "already-exists",
        `${nome || email} ja e membro ativo desta rede (papel: ${existente.papel}). ` +
        `Use alterarMembro para trocar o papel.`,
      );
    }

    // O Comite Administrativo responde pela rede a partir da IES que a
    // coordena. Quando quem chama nao informa a IES — e a tela da plataforma
    // nao informava —, `ies_origem` ficava `null`, e nas regras a comparacao de
    // IES exige string nao vazia dos dois lados: `casa()` devolvia falso, e com
    // ela `daIesCoordenadora`, `veTudoCom` e `noEscopoCom`. O CA nascia sem
    // enxergar a propria rede e sem conseguir criar nem o proprio diagnostico,
    // porque a escrita generica exige que o documento caia no escopo de quem
    // escreve. Nao da' para depender de o cliente lembrar de mandar o campo: o
    // default certo mora aqui, e e' o mesmo que criarRede ja' aplicava.
    const iesOrigem = p.ies_origem
      ?? (p.papel === "comite_administrativo"
        ? (redeDoc.data()?.ies_coordenadora as string | undefined) ?? null
        : null);

    const lote = db.batch();

    if (existente) {
      // Reativacao: preserva o historico e a data de entrada original.
      lote.update(ref, {
        papel: p.papel,
        nome, email,
        ies_origem: iesOrigem ?? existente.ies_origem ?? null,
        tema_id: temaId,
        projeto_id: p.projeto_id ?? null,
        documento: p.documento ?? existente.documento ?? null,
        ativo: true,
        data_fim: null,
        desativado_por: null,
        motivo_saida: null,
        historico: FieldValue.arrayUnion({
          acao: "reativado",
          por: ator.uid, por_nome: ator.nome, em: Timestamp.now(),
          detalhe: `papel=${p.papel}`,
          ...(p.documento ? { documento: p.documento } : {}),
        }),
      });
    } else {
      lote.set(ref, montarVinculo({
        uid, nome, email, papel: p.papel,
        ies_origem: iesOrigem,
        tema_id: temaId,
        projeto_id: p.projeto_id ?? null,
        ator, documento: p.documento ?? null,
        data_inicio: p.data_inicio,
      }));
    }

    lote.set(db.collection("usuarios").doc(uid), {
      nome, email, cpf: p.cpf || null,
      criado_em: FieldValue.serverTimestamp(),
    }, { merge: true });

    await lote.commit();
    // Avisa a pessoa. Falha de envio nao derruba o cadastro: o vinculo ja
    // existe e aparece na tela do Comite Administrativo; abortar porque o
    // e-mail nao saiu seria trocar um problema pequeno por um grande.
    //
    // Mas o resultado do envio VOLTA. Sem isso a tela diria "convite enviado"
    // sem saber, e quem cadastrou ficaria esperando uma resposta que nunca
    // foi pedida — e o convite e' justamente o unico aviso que a pessoa tem
    // de que existe uma area dela.
    let conviteEnviado = false;
    let conviteErro: string | null = null;
    try {
      conviteEnviado = await enviarConvite({
        email,
        nome,
        papel: p.papel,
        rede,
        redeNome: redeDoc?.data()?.nome,
        tema: temaId,
        projeto: p.projeto_id || null,
        convidadoPor: ator.nome,
        // As duas siglas decidem QUAIS passos vao no convite: quem e' da IES
        // coordenadora recebe a ordem de implantacao da rede inteira; quem e'
        // de uma associada recebe a da propria instituicao.
        iesOrigem,
        iesCoordenadora: redeDoc?.data()?.ies_coordenadora ?? null,
      });
      // `enviarConvite` nao lanca quando a Gmail API recusa — devolve false. O
      // catch abaixo cobre o que acontece ANTES do envio (montagem do corpo,
      // leitura de passos); os dois caminhos precisam existir.
      if (!conviteEnviado) {
        conviteErro = "O servidor nao conseguiu enviar o e-mail. "
          + "Veja o log da funcao: se disser que o remetente nao esta autorizado, "
          + "falta concluir a verificacao de \"Enviar como\" na conta do Gmail.";
        console.warn(`[cadastrarMembro] convite nao saiu para ${email}`);
      }
    } catch (e) {
      conviteErro = e instanceof Error ? e.message : String(e);
      console.warn(`[cadastrarMembro] convite nao enviado a ${email}:`, e);
    }

    return {
      ok: true, uid, rede, papel: p.papel, reativado: !!existente,
      convite_enviado: conviteEnviado,
      convite_erro: conviteErro,
    };
  },
);

/* ══════════════════════════════════════════════════════════════════
 * alterarMembro
 * ══════════════════════════════════════════════════════════════════ */

interface PayloadAlteracao {
  rede: string;
  uid: string;
  papel?: Papel;
  ies_origem?: string;
  tema_id?: string | null;
  projeto_id?: string | null;
  documento?: DocumentoComprobatorio;
  motivo?: string;
}

export const alterarMembro = onCall<PayloadAlteracao>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const p = request.data || ({} as PayloadAlteracao);
    const rede = String(p.rede || "").trim().toLowerCase();
    if (!rede || !p.uid) {
      throw new HttpsError("invalid-argument", "rede e uid sao obrigatorios.");
    }

    await getRede(rede);
    const ator = await exigirPodeGerirMembros(request.auth as never, rede);

    const atual = await getMembro(rede, p.uid);
    if (!atual) throw new HttpsError("not-found", "Membro nao encontrado nesta rede.");
    if (p.papel && !PAPEIS.includes(p.papel)) {
      throw new HttpsError("invalid-argument", `papel invalido: ${p.papel}`);
    }

    const patch: Record<string, unknown> = {};
    const mudancas: string[] = [];

    if (p.papel && p.papel !== atual.papel) {
      patch.papel = p.papel;
      mudancas.push(`papel: ${atual.papel} -> ${p.papel}`);
      // Trocar para papel de decisao exige documento novo.
      if (["comite_administrativo", "comite_gestor", "coord_tema"].includes(p.papel)
          && !p.documento?.arquivo) {
        throw new HttpsError(
          "invalid-argument",
          `Mudar para "${p.papel}" exige o documento que comprova a nova designacao.`,
        );
      }
    }
    for (const campo of ["ies_origem", "tema_id", "projeto_id"] as const) {
      if (p[campo] !== undefined && p[campo] !== atual[campo]) {
        patch[campo] = p[campo];
        mudancas.push(`${campo}: ${atual[campo] ?? "—"} -> ${p[campo] ?? "—"}`);
      }
    }
    if (p.documento?.arquivo) {
      patch.documento = p.documento;
      mudancas.push("documento trocado");
    }
    if (!mudancas.length) return { ok: true, alterado: false };

    patch.historico = FieldValue.arrayUnion({
      acao: p.papel && p.papel !== atual.papel ? "papel_alterado" : "documento_trocado",
      por: ator.uid, por_nome: ator.nome, em: Timestamp.now(),
      detalhe: mudancas.join(" · ") + (p.motivo ? ` — ${p.motivo}` : ""),
      ...(p.documento ? { documento: p.documento } : {}),
    });

    await db.collection("redes").doc(rede).collection("membros").doc(p.uid).update(patch);
    return { ok: true, alterado: true, mudancas };
  },
);

/* ══════════════════════════════════════════════════════════════════
 * desativarMembro
 * ══════════════════════════════════════════════════════════════════ */

interface PayloadDesativacao {
  rede: string;
  uid: string;
  motivo: string;
  data_fim?: string;
}

export const desativarMembro = onCall<PayloadDesativacao>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const p = request.data || ({} as PayloadDesativacao);
    const rede = String(p.rede || "").trim().toLowerCase();
    if (!rede || !p.uid) {
      throw new HttpsError("invalid-argument", "rede e uid sao obrigatorios.");
    }
    if (!String(p.motivo || "").trim()) {
      throw new HttpsError("invalid-argument", "motivo e obrigatorio — fica na trilha de auditoria.");
    }

    await getRede(rede);
    const ator = await exigirPodeGerirMembros(request.auth as never, rede);

    const atual = await getMembro(rede, p.uid);
    if (!atual) throw new HttpsError("not-found", "Membro nao encontrado nesta rede.");
    if (!atual.ativo) return { ok: true, ja_estava_inativo: true };

    // Nao deixa a rede ficar sem administrador.
    if (atual.papel === "comite_administrativo") {
      const ativos = await db.collection("redes").doc(rede).collection("membros")
        .where("papel", "==", "comite_administrativo")
        .where("ativo", "==", true).get();
      if (ativos.size <= 1) {
        throw new HttpsError(
          "failed-precondition",
          "Este e o unico Comite Administrativo ativo da rede. " +
          "Cadastre outro antes de desativar — senao ninguem podera cadastrar ninguem.",
        );
      }
    }

    // Desativa: o documento NAO e apagado. As aprovacoes e validacoes feitas
    // por esta pessoa continuam apontando para o uid, e o registro continua
    // legivel com data de inicio e fim de uso.
    await db.collection("redes").doc(rede).collection("membros").doc(p.uid).update({
      ativo: false,
      data_fim: p.data_fim || hoje(),
      desativado_por: ator.uid,
      motivo_saida: p.motivo.trim(),
      historico: FieldValue.arrayUnion({
        acao: "desativado",
        por: ator.uid, por_nome: ator.nome, em: Timestamp.now(),
        detalhe: p.motivo.trim(),
      }),
    });

    // Encerra tambem o vinculo LEGADO da mesma rede. Sem isso a pessoa
    // continuaria entrando por `usuarios/{uid}.authz_redes_ca_cg[]`, que e'
    // um caminho paralelo e independente do `ativo` daqui.
    //
    // Encerrar, nao apagar: a entrada permanece no array com `data_fim`, e o
    // documento da pessoa permanece no sistema. O que ela aprovou continua
    // apontando para o uid dela — apagar transformaria "aprovado por Fulano"
    // em referencia orfa, que e' justamente o que uma auditoria procura.
    await encerrarVinculoLegado(p.uid, rede, p.data_fim || hoje());

    return { ok: true, uid: p.uid, rede, data_fim: p.data_fim || hoje() };
  },
);

/**
 * Marca `data_fim` na entrada de `capes_global_vinculos[]` correspondente a
 * rede, deixando o trigger `onUsuarioVinculosChange` recalcular os campos
 * derivados `authz_*`. Nada e' removido do array.
 */
async function encerrarVinculoLegado(uid: string, rede: string, dataFim: string) {
  const ref = db.collection("usuarios").doc(uid);
  const snap = await ref.get();
  if (!snap.exists) return;

  const vinculos = (snap.data()?.capes_global_vinculos || []) as Array<Record<string, unknown>>;
  if (!Array.isArray(vinculos) || !vinculos.length) return;

  let mudou = false;
  const atualizados = vinculos.map((v) => {
    if (String(v.rede || "") !== rede || v.data_fim) return v;
    mudou = true;
    return { ...v, data_fim: dataFim, encerrado_em: dataFim };
  });

  if (mudou) await ref.update({ capes_global_vinculos: atualizados });
}
