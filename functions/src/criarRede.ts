/**
 * criarRede (callable) — cria uma rede cliente e o seu primeiro administrador.
 *
 * Exclusiva da PLATAFORMA (custom claim `plataforma: true`). E o unico caminho
 * para uma rede nascer: substitui o script que antes rodava na maquina de
 * alguem, que servia para tres redes conhecidas e nao serve para vender.
 *
 * O que faz, numa transacao:
 *   1. valida a claim e o id da rede
 *   2. cria `redes/{redeId}` com a configuracao e os modulos contratados
 *   3. cria `redes/{redeId}/membros/{uid}` do primeiro comite_administrativo
 *   4. garante `usuarios/{uid}` (identidade global)
 *
 * A semeadura das colecoes de dado NAO acontece aqui: colecao vazia no
 * Firestore simplesmente nao existe, e criar 34 documentos-sentinela dentro de
 * uma transacao e desperdicio. Elas nascem no primeiro dado real. O que a rede
 * precisa para funcionar — o doc dela e o primeiro admin — e o que a funcao
 * garante.
 *
 * Payload:
 *   {
 *     rede_id: 'demo',                    // slug, minusculo, [a-z0-9-]
 *     nome: 'Rede Piloto',
 *     sigla?: 'PILOTO',
 *     ies_coordenadora?: 'UNIVERSIDADE',
 *     descricao?: string,
 *     vigencia?: { inicio: 'AAAA-MM', fim: 'AAAA-MM' },
 *     plano?: 'completo' | 'basico',
 *     modulos?: string[],
 *     admin: {                            // primeiro comite administrativo
 *       email: string,
 *       nome: string,
 *       cpf?: string,
 *       ies_origem?: string,
 *       documento?: { tipo, arquivo, nome_original?, hash_sha256? }
 *     }
 *   }
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { db } from "./lib/firebase";
import { ehPlataforma, montarVinculo, type DocumentoComprobatorio } from "./lib/membros";
import { enviarConvite } from "./lib/convite";

const MODULOS_PADRAO = [
  "painel", "dimensoes", "diagnostico", "plano-acao", "convenios", "mobilidade",
  "curriculo-internacional", "producao-cientifica", "beneficiarios",
  "comunicacao", "riscos", "usuarios", "capes-pedidos",
];

/**
 * Nomes que uma rede nao pode ter.
 *
 * O endereco do cliente e o PRIMEIRO segmento do caminho
 * (`global.qaleph.com/{rede}/{modulo}`), sem prefixo que o separe das rotas do
 * proprio sistema. Entao os dois disputam o mesmo espaco: uma rede chamada
 * `plataforma` nasceria inalcancavel, porque o Hosting serve a rota antes de
 * chegar ao coringa de inquilino — e o dono dela veria telas vazias sem nenhuma
 * explicacao.
 *
 * Os modulos entram na lista mesmo sendo o SEGUNDO segmento: `/painel` sozinho
 * tem de significar "endereco sem rede", e nao uma rede chamada painel.
 *
 * Esta lista e a de `public/redes/assets/rotas.js` sao a mesma lista. Mexeu
 * numa, mexe na outra — o cliente so avisa se souber recusar, e quem decide
 * de verdade e este arquivo.
 */
const SLUGS_RESERVADOS = new Set([
  // Rotas do sistema.
  "plataforma", "assets", "redes", "__",
  // Os modulos, incluindo os que nao estao em MODULOS_PADRAO mas tem rota.
  ...MODULOS_PADRAO,
  "meus-dados", "dimensao", "relatorios", "orcamento", "instrumentos",
  "configuracoes", "comite-gestor",
  // As paginas juridicas publicas. Arquivo estatico na raiz vence o rewrite:
  // uma rede chamada "termos" teria o endereco sequestrado pela pagina.
  "privacidade", "termos",
  // A secao de tutoriais publicos (`/ajuda/...`), pelo mesmo motivo.
  "ajuda",
]);

interface Payload {
  rede_id: string;
  nome: string;
  sigla?: string;
  ies_coordenadora?: string;
  descricao?: string;
  vigencia?: { inicio?: string; fim?: string };
  /**
   * Vigencia do CONTRATO com a fornecedora — nao confundir com `vigencia`,
   * que e' a do edital e serve para calcular prazo de relatorio. Esta decide
   * ACESSO: passada a data, a rede para de abrir. Formato 'AAAA-MM-DD'.
   */
  contrato?: { inicio?: string; fim?: string };
  plano?: string;
  modulos?: string[];
  admin: {
    email: string;
    /**
     * Opcional. A tela da plataforma pede so' o e-mail: o nome chega do
     * Google no primeiro login, junto com a foto. Digita-lo no cadastro era
     * gravar a mao um dado que vem sozinho — e errado, quando a pessoa se
     * apresenta de outro jeito.
     */
    nome?: string;
    cpf?: string;
    ies_origem?: string;
    documento?: DocumentoComprobatorio;
  };
}

/**
 * 'AAAA-MM-DD' -> Timestamp no fim daquele dia, em Brasilia.
 *
 * Fim do dia, e nao inicio: um contrato que vence em 31/12 vale o dia 31
 * inteiro. Guardar a meia-noite tiraria um dia de quem pagou por ele.
 */
function dataOuNull(iso?: string): Timestamp | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  // 23:59:59 de Brasilia = 02:59:59 UTC do dia seguinte (UTC-3).
  return Timestamp.fromDate(new Date(`${iso}T23:59:59-03:00`));
}

export const criarRede = onCall<Payload>(
  { region: "us-central1", maxInstances: 5 },
  async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Login necessario.");
    if (!ehPlataforma(request.auth)) {
      throw new HttpsError(
        "permission-denied",
        "Apenas o administrador da plataforma pode criar uma rede.",
      );
    }

    const p = request.data || ({} as Payload);
    const redeId = String(p.rede_id || "").trim().toLowerCase();

    if (!/^[a-z0-9][a-z0-9-]{1,38}$/.test(redeId)) {
      throw new HttpsError(
        "invalid-argument",
        "rede_id deve ter de 2 a 39 caracteres, so minusculas, numeros e hifen.",
      );
    }
    if (SLUGS_RESERVADOS.has(redeId)) {
      throw new HttpsError(
        "invalid-argument",
        `"${redeId}" e uma rota do sistema e nao pode ser endereco de rede. `
        + "A rede seria criada e ninguem conseguiria abri-la.",
      );
    }
    if (!p.nome?.trim()) throw new HttpsError("invalid-argument", "nome e obrigatorio.");
    if (!p.admin?.email?.trim()) {
      throw new HttpsError(
        "invalid-argument",
        "admin.email e obrigatorio — uma rede nao nasce sem administrador.",
      );
    }

    const redeRef = db.collection("redes").doc(redeId);
    if ((await redeRef.get()).exists) {
      throw new HttpsError("already-exists", `A rede "${redeId}" ja existe.`);
    }

    // ── conta do primeiro admin ──
    // Se ainda nao tem conta, criamos desabilitada de senha: o acesso e por
    // Google ou por link de redefinicao. Nunca definimos senha aqui.
    const auth = getAuth();
    const email = p.admin.email.trim().toLowerCase();
    // Vazio quando nao veio — e vazio e' o certo, nao o e-mail no lugar do
    // nome. `gate.js` le `membro.nome || user.displayName || user.email`: com
    // o e-mail gravado como nome, o primeiro termo vence para sempre e o nome
    // do Google nunca aparece. Em branco, a pessoa entra e o proprio nome dela
    // assume.
    const nomeAdmin = p.admin.nome?.trim() || "";
    let adminUid: string;
    try {
      adminUid = (await auth.getUserByEmail(email)).uid;
    } catch {
      adminUid = (await auth.createUser({
        email,
        // Sem nome, sem displayName: o login pelo Google traz o dele.
        ...(nomeAdmin ? { displayName: nomeAdmin } : {}),
        emailVerified: false,
      })).uid;
    }

    const ator = {
      uid: request.auth.uid,
      nome: (request.auth.token?.email as string) || request.auth.uid,
    };

    const membro = montarVinculo({
      uid: adminUid,
      nome: nomeAdmin,
      email,
      papel: "comite_administrativo",
      ies_origem: p.admin.ies_origem ?? p.ies_coordenadora ?? null,
      ator,
      documento: p.admin.documento ?? null,
    });

    const lote = db.batch();

    lote.set(redeRef, {
      nome: p.nome.trim(),
      sigla: (p.sigla || redeId).toUpperCase(),
      ies_coordenadora: p.ies_coordenadora || null,
      descricao: p.descricao || null,
      vigencia: { inicio: p.vigencia?.inicio || null, fim: p.vigencia?.fim || null },
      // Duas datas, dois papeis. `vigencia` e' o edital e calcula prazos;
      // `contrato_fim` e' o contrato e decide se a rede abre. Guardado como
      // timestamp porque quem compara e' a regra do Firestore, que sabe
      // comparar com `request.time` e nao sabe interpretar 'AAAA-MM-DD'.
      contrato_inicio: dataOuNull(p.contrato?.inicio),
      contrato_fim: dataOuNull(p.contrato?.fim),
      ativa: true,
      plano: p.plano || "completo",
      modulos: Array.isArray(p.modulos) && p.modulos.length ? p.modulos : MODULOS_PADRAO,
      criada_em: FieldValue.serverTimestamp(),
      criada_por: ator.uid,
      criada_por_email: ator.nome,
      schema_versao: 2,
    });

    lote.set(redeRef.collection("membros").doc(adminUid), membro);

    // A IES coordenadora ja' e' conhecida aqui — foi informada nesta mesma
    // chamada — e mesmo assim a rede nascia com a lista de IES vazia. Quem
    // implantava abria Configuracoes, via "0 instituicoes" e cadastrava a
    // propria coordenadora a mao, repetindo o que o sistema acabara de ouvir.
    // Pior: cadastrando com sigla diferente, o vinculo do proprio Comite
    // Administrativo deixava de casar e ele perdia a visao da rede.
    //
    // A instituicao entra como registro de `diagnostico`, que e' onde uma IES
    // existe. Sem `merge` nao ha risco de pisar em nada: a rede acabou de ser
    // criada.
    if (p.ies_coordenadora) {
      const sigla = p.ies_coordenadora.trim().toUpperCase();
      lote.set(redeRef.collection("diagnostico").doc(sigla), {
        sigla,
        papel: "coordenadora",
        ies: sigla,
        criado_em: FieldValue.serverTimestamp(),
        criado_por: "criarRede",
      });
    }

    // Identidade global — merge para nao pisar em quem ja existe. `nome` so'
    // entra quando veio: e' um merge, e gravar "" aqui APAGARIA o nome de
    // alguem que ja usa o sistema em outra rede.
    lote.set(db.collection("usuarios").doc(adminUid), {
      ...(nomeAdmin ? { nome: nomeAdmin } : {}),
      email,
      cpf: p.admin.cpf || null,
      criado_em: FieldValue.serverTimestamp(),
    }, { merge: true });

    await lote.commit();

    // O convite sai daqui.
    //
    // Antes nao saia: esta funcao devolvia um `proximo_passo` dizendo "envie ao
    // admin o convite", com a justificativa de nao acoplar o provedor de
    // e-mail. Isso ja' nao vale — `cadastrarMembro`, que grava o mesmo tipo de
    // vinculo, chama `enviarConvite` desde entao, e o acoplamento existe de
    // qualquer forma, num lugar so' (lib/mailer.ts). O que restava era a
    // assimetria: a pessoa cadastrada pelo Comite Administrativo recebia
    // e-mail, e a primeira pessoa da rede — a que nao tem quem a avise — nao
    // recebia. Ela ficava esperando um endereco que ninguem mandou.
    //
    // Depois do commit, de proposito: convite e' aviso, nao transacao. Se o
    // e-mail falhar, a rede EXISTE e o vinculo tambem; desfazer os dois porque
    // uma mensagem nao saiu seria trocar um problema pequeno por um grande. O
    // resultado volta em `convite_enviado`, e a tela sabe dizer a verdade.
    const conviteEnviado = await enviarConvite({
      email,
      // Sem nome o convite abre com "Você foi cadastrado…", em vez de
      // "Fulano, você foi cadastrado…" — `convite.ts` ja' escreve as duas.
      nome: nomeAdmin || undefined,
      papel: "comite_administrativo",
      rede: redeId,
      redeNome: p.nome.trim(),
      // Quem abre a rede responde por ela pela IES que a coordena — mesmo
      // default que o vinculo acima grava.
      iesOrigem: p.admin.ies_origem ?? p.ies_coordenadora ?? null,
      iesCoordenadora: p.ies_coordenadora ?? null,
    });

    return {
      ok: true,
      rede_id: redeId,
      admin_uid: adminUid,
      admin_email: email,
      convite_enviado: conviteEnviado,
    };
  },
);
