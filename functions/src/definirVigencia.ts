/**
 * definirVigencia (callable) — o Comite Administrativo informa a vigencia do
 * edital da propria rede.
 *
 * POR QUE UMA ROTINA DE SERVIDOR, e nao escrita direta:
 * `firestore.rules` fecha `redes/{rede}` com `allow write: if ehPlataforma()`,
 * e nao ha' como afrouxar isso por campo — no mesmo documento moram `plano`,
 * `contrato_fim` e `ativa`, que decidem ate quando o cliente tem acesso.
 * Abrir o doc para o CA por causa de duas datas entregaria junto a chave do
 * proprio contrato dele.
 *
 * POR QUE ELE, e nao a plataforma:
 * quem vende a rede nao tem o edital em maos na hora do cadastro — a tela da
 * plataforma parou de pedir estas datas justamente por isso. Quem as tem e'
 * quem opera a rede.
 *
 * DE ONDE VEM A EXIGENCIA: `cronogramaRelatorios.ts` recusa montar o
 * cronograma sem `vigencia.inicio` e `vigencia.fim` — sao elas que dizem de
 * quando ate quando contar os prazos das pecas de prestacao de contas.
 *
 * Formato 'AAAA-MM', que e' a granularidade do edital e o que o campo `month`
 * do formulario devolve. 'AAAA-MM-DD' tambem entra: o cronograma normaliza os
 * dois, e recusar o mais preciso seria implicancia.
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "./lib/firebase";
import { ehPlataforma, getMembro, getRede } from "./lib/membros";
// Quem decide o que e' vigencia valida e' o consumidor dela. Repetir aqui os
// limites (dia que existe no calendario, teto de anos, fim depois do inicio)
// criaria duas definicoes que precisam ser conferidas uma contra a outra — e
// era assim que uma vigencia aceita pela gravacao morria na geracao.
import { normalizarVigencia } from "./cronogramaRelatorios";

interface Payload {
  rede: string;
  vigencia: { inicio?: string; fim?: string };
}

/** 'AAAA-MM' ou 'AAAA-MM-DD'. Forma; o calendario quem confere e' o cronograma. */
const RE_MES = /^\d{4}-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$/;

/**
 * Mesmo desenho de `criarRede`: o id da rede vira caminho de documento, e
 * caminho nao se monta com o que chegou do cliente sem conferir a forma.
 */
const RE_REDE = /^[a-z0-9][a-z0-9-]{1,38}$/;

interface Ator { uid: string; nome: string; via: "plataforma" | "comite_administrativo" }

/**
 * Quem pode informar a vigencia da REDE.
 *
 * O mesmo corte que a tela de Configuracoes usa para os blocos de implantacao:
 * o Comite Administrativo da IES COORDENADORA responde pela rede inteira; o de
 * uma associada responde pela propria instituicao. Vigencia do edital e' da
 * rede toda, e o prazo que ela gera vale para todas as IES.
 *
 * Se a rede nao tem `ies_coordenadora` gravada — as provisionadas antes de o
 * campo existir —, qualquer CA ativo serve: trancar por omissao de cadastro
 * deixaria a rede sem cronograma e sem ninguem que pudesse resolver.
 */
async function exigirPodeDefinirVigencia(
  auth: { uid: string; token?: Record<string, unknown> } | undefined,
  rede: string,
  iesCoordenadora: string | null,
): Promise<Ator> {
  if (!auth) throw new HttpsError("unauthenticated", "Login necessario.");

  if (ehPlataforma(auth)) {
    const u = await db.collection("usuarios").doc(auth.uid).get();
    return {
      uid: auth.uid,
      nome: (u.data()?.nome as string) || (auth.token?.email as string) || auth.uid,
      via: "plataforma",
    };
  }

  const m = await getMembro(rede, auth.uid);
  if (!m || !m.ativo) {
    throw new HttpsError("permission-denied", `Voce nao e membro ativo da rede "${rede}".`);
  }
  if (m.papel !== "comite_administrativo") {
    throw new HttpsError(
      "permission-denied",
      "Apenas o Comite Administrativo pode informar a vigencia do edital.",
    );
  }
  const daCoordenadora = !iesCoordenadora
    || (m.ies_origem || "").trim().toUpperCase() === iesCoordenadora.trim().toUpperCase();
  if (!daCoordenadora) {
    throw new HttpsError(
      "permission-denied",
      `A vigencia do edital vale para a rede inteira, entao quem a informa e' o `
      + `Comite Administrativo da ${iesCoordenadora}, que a coordena.`,
    );
  }
  // `m.nome` pode ser vazio de proposito: desde que `criarRede` parou de pedir
  // o nome do primeiro administrador, o vinculo nasce sem ele e so' ganha nome
  // quando a pessoa entra pelo Google. Sem os degraus abaixo, a trilha de
  // auditoria — que existe para responder "de onde saiu esta data?" — gravaria
  // string vazia justamente no caso mais comum.
  return { uid: auth.uid, nome: m.nome || m.email || auth.uid, via: "comite_administrativo" };
}

export const definirVigencia = onCall<Payload>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    // Login primeiro. Antes a existencia da rede era conferida antes de saber
    // quem chamava — barato de responder e sem segredo nenhum (`redes/{rede}`
    // tem `allow get: if true`), mas trabalho feito para quem nao se
    // identificou, e a ordem certa nao custa nada.
    if (!request.auth) throw new HttpsError("unauthenticated", "Login necessario.");

    const p = request.data || ({} as Payload);
    const rede = String(p.rede || "").trim().toLowerCase();
    // A forma antes do banco: `rede` vira caminho de documento em `getRede`, e
    // uma string com barra monta um caminho de outra profundidade, que o SDK
    // rejeita com erro cru — 'internal' na cara de quem chamou, no lugar de
    // "endereco invalido".
    if (!RE_REDE.test(rede)) {
      throw new HttpsError(
        "invalid-argument",
        "Endereco de rede invalido: minusculas, numeros e hifen, de 2 a 39 caracteres.",
      );
    }

    const snap = await getRede(rede);
    const iesCoordenadora = (snap.data()?.ies_coordenadora as string) || null;

    const ator = await exigirPodeDefinirVigencia(request.auth, rede, iesCoordenadora);

    const inicio = String(p.vigencia?.inicio || "").trim();
    const fim = String(p.vigencia?.fim || "").trim();
    // As duas, sempre. Meia vigencia nao gera cronograma nenhum, e gravar so'
    // uma ponta deixa a rede num estado que parece preenchido e nao e'.
    if (!RE_MES.test(inicio) || !RE_MES.test(fim)) {
      throw new HttpsError(
        "invalid-argument",
        "Informe inicio e fim da vigencia no formato AAAA-MM.",
      );
    }

    // Daqui para baixo quem manda e' o cronograma. `normalizarVigencia` recusa
    // dia que nao existe no calendario ('2026-02-31' passava na regex e virava
    // 03/03 por overflow silencioso), exige o fim depois do inicio e barra
    // duracao implausivel — e devolve as duas pontas em 'AAAA-MM-DD', com o fim
    // no ULTIMO dia do mes.
    //
    // E' esse resultado que se grava, e nao o que o formulario mandou. 'AAAA-MM'
    // no fim se lia de dois jeitos: dia 1o para a tela de Relatorios, ultimo dia
    // para o cronograma — o mesmo dado significando dois meses diferentes. Com
    // o dia explicito no banco, so' resta uma leitura.
    const normal = normalizarVigencia({ inicio, fim });

    await snap.ref.update({
      vigencia: { inicio: normal.inicio, fim: normal.fim },
      // Quem informou e quando. Sao datas que movem TODOS os prazos da rede:
      // quando um relatorio vencer no dia errado, a primeira pergunta e' de
      // onde saiu a vigencia.
      vigencia_definida_por: ator.uid,
      vigencia_definida_por_nome: ator.nome,
      vigencia_definida_via: ator.via,
      vigencia_definida_em: FieldValue.serverTimestamp(),
    });

    return { ok: true, vigencia: { inicio: normal.inicio, fim: normal.fim } };
  },
);
