/**
 * cronogramaRelatorios.ts — o calendario de entregas da rede a CAPES.
 *
 * A colecao `redes/{rede}/relatorios` existia no schema e nao tinha uma linha
 * de codigo: ninguem sabia quantas entregas a rede deve, nem quando. Aqui o
 * calendario deixa de ser conhecimento de quem leu o edital e vira dado.
 *
 * O que a norma manda (linhas de docs/capes-global/_conteudo_completo.txt):
 *
 *   L11043-11046  programa de CINCO anos; a alocacao do recurso ocorre dentro
 *                 dos QUATRO primeiros, podendo ser usado ate o fim da vigencia
 *   L4380-4381    26.1 — a liberacao do custeio depende da aprovacao do Plano
 *                 de Trabalho Anual. E entrega anual, e trava dinheiro
 *   L4405        27.3 caput — o monitoramento se faz por relatorios ANUAIS
 *   L4408-4411   27.3 I — exigencia reforcada ao termino do 1o e do 3o ano
 *   L4414-4419   27.3 II — avaliacao intermediaria ao final do 2o ano; exige
 *                 80% das metas dos dois primeiros anos ou justificativa
 *                 fundamentada. Com 27.6 (L4440-4442), DECIDE a continuidade
 *   L4422-4427   27.3 III — avaliacao final 90 dias apos o fim da vigencia;
 *                 80% das metas dos cinco anos ou justificativa
 *   L15531-15535 Portaria 08/2018 art. 70 — prestacao de contas ANUAL, ate 60
 *                 dias apos o fim de cada ano de vigencia do auxilio
 *   L15559-15563 art. 73 — a finalizacao da prestacao de contas so ocorre ao
 *                 final da vigencia total, com a documentacao completa
 *   L15367-15369 art. 61 — relatorio final de atividades ate 30 dias apos o
 *                 encerramento da vigencia
 *   L3953-3963   17.2.4 I e II — relatorio tecnico intermediario e final
 *
 * Duas decisoes de modelagem que evitam entrega fantasma:
 *
 *   1. O relatorio tecnico intermediario (17.2.4 I) e o relatorio parcial do
 *      art. 59 sao o MESMO ato da avaliacao intermediaria de 27.3 II — os tres
 *      textos descrevem um unico documento, entregue no mesmo momento, que
 *      embasa a decisao de continuidade. Geramos UMA entrega com as tres bases
 *      legais. Gerar tres cobraria da rede um documento que nao existe.
 *
 *   2. Ja o art. 61 (30 dias) e o item 27.3 III (90 dias) tem PRAZOS
 *      diferentes e destinatarios diferentes — relatorio final de atividades do
 *      projeto contra avaliacao final da Rede. Sao duas entregas de verdade.
 *
 * Idempotencia: o id de cada documento e deterministico (`tipo-ano`). Rodar de
 * novo recalcula prazo de quem ainda esta pendente, NAO toca no que ja foi
 * enviado e cancela o que saiu do cronograma quando a vigencia encolhe.
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { db } from "./lib/firebase";
import { ehPlataforma, getMembro, getRede, hoje, type Papel, nomeDoAtor } from "./lib/membros";

/* ══════════════════════════════════════════════════════════════════
 * Tipos e constantes do dominio
 * ══════════════════════════════════════════════════════════════════ */

export type TipoRelatorio =
  | "plano_trabalho_anual"
  | "relatorio_anual"
  | "avaliacao_intermediaria"
  | "relatorio_tecnico_final"
  | "avaliacao_final"
  | "prestacao_contas_anual"
  | "prestacao_contas_final";

export type StatusRelatorio =
  | "pendente" | "enviado" | "em_analise"
  | "aprovado" | "com_pendencia" | "reprovado" | "cancelado";

/** Percentual minimo de metas cumpridas (27.3, II e III). */
export const META_MINIMA_PERCENTUAL = 80;

/**
 * Tamanho minimo da justificativa de nao execucao. A norma pede justificativa
 * "fundamentada" — uma palavra nao sobrevive a um consultor ad hoc, e aceitar
 * "atrasos" transformaria a regra dos 80% em campo de texto livre.
 */
export const MIN_JUSTIFICATIVA = 80;

/** Papeis que respondem pelas entregas da rede a CAPES (27.3, I). */
export const PAPEIS_RELATORIOS: Papel[] = ["comite_administrativo", "comite_gestor"];

/** Marca os documentos que nasceram deste calculo — so eles sao recalculados. */
export const ORIGEM_CRONOGRAMA = "cronograma";

/* ══════════════════════════════════════════════════════════════════
 * Autorizacao
 * ══════════════════════════════════════════════════════════════════ */

export interface Ator {
  uid: string;
  nome: string;
  via: "plataforma" | Papel;
}

/**
 * Exige que quem chamou seja plataforma ou tenha um dos papeis pedidos na rede.
 * `exigirPodeGerirMembros` nao serve aqui: ela e sobre cadastro de pessoas e so
 * aceita o Comite Administrativo, e quem envia relatorio e o Comite Gestor.
 */
export async function exigirPapelNaRede(
  auth: { uid: string; token?: Record<string, unknown> } | undefined,
  rede: string,
  papeis: Papel[],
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
  if (!papeis.includes(m.papel)) {
    throw new HttpsError(
      "permission-denied",
      `Este registro e responsabilidade de: ${papeis.join(", ")}. Seu papel: ${m.papel}.`,
    );
  }
  return { uid: auth.uid, nome: nomeDoAtor(m, auth.uid), via: m.papel };
}

/* ══════════════════════════════════════════════════════════════════
 * Datas — aritmetica em UTC
 *
 * Tudo aqui e data civil ('AAAA-MM-DD'), nao instante. Fazer a conta com
 * `new Date(...)` local faria o prazo pular um dia conforme o fuso do servidor,
 * e um prazo legal que anda sozinho e pior do que nao ter prazo.
 * ══════════════════════════════════════════════════════════════════ */

interface Partes { y: number; m: number; d: number }

function partes(data: unknown): Partes | null {
  const s = String(data ?? "").trim();
  const completa = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (completa) return { y: +completa[1], m: +completa[2], d: +completa[3] };
  const mes = /^(\d{4})-(\d{2})$/.exec(s);
  if (mes) return { y: +mes[1], m: +mes[2], d: 1 };
  return null;
}

function ultimoDiaDoMes(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function iso(y: number, m: number, d: number): string {
  return new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
}

/** Data valida no calendario (rejeita 2026-02-31). */
export function ehDataValida(data: unknown): boolean {
  const p = partes(data);
  if (!p) return false;
  return p.m >= 1 && p.m <= 12 && p.d >= 1 && p.d <= ultimoDiaDoMes(p.y, p.m);
}

export function somarMeses(data: string, n: number): string {
  const p = partes(data)!;
  const total = p.y * 12 + (p.m - 1) + n;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  return iso(y, m, Math.min(p.d, ultimoDiaDoMes(y, m)));
}

export function somarDias(data: string, n: number): string {
  const p = partes(data)!;
  const dt = new Date(Date.UTC(p.y, p.m - 1, p.d));
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}

/** Dias de `a` ate `b` (positivo se b e depois de a). */
export function diffDias(a: string, b: string): number {
  const pa = partes(a)!, pb = partes(b)!;
  const ms = Date.UTC(pb.y, pb.m - 1, pb.d) - Date.UTC(pa.y, pa.m - 1, pa.d);
  return Math.round(ms / 86400000);
}

/* ══════════════════════════════════════════════════════════════════
 * Montagem do cronograma
 * ══════════════════════════════════════════════════════════════════ */

export interface Vigencia { inicio: string; fim: string; anos: number }

/**
 * Normaliza a vigencia da rede. `criarRede` grava 'AAAA-MM'; aceitamos tambem
 * 'AAAA-MM-DD'. Mes sem dia vira 1o dia no inicio e ULTIMO dia no fim — senao
 * a vigencia perderia o mes de encerramento inteiro.
 */
export function normalizarVigencia(v: { inicio?: unknown; fim?: unknown } | undefined): Vigencia {
  const pi = partes(v?.inicio);
  const pf = partes(v?.fim);
  if (!pi || !pf) {
    throw new HttpsError(
      "failed-precondition",
      "A rede precisa de vigencia (inicio e fim) para ter cronograma. " +
      "Informe em `vigencia` no payload ou preencha no documento da rede.",
    );
  }
  // Dia que nao existe no calendario: '2026-02-31' separa em partes sem
  // reclamar, e `iso()` monta `Date.UTC(2026, 1, 31)`, que o proprio Date
  // empurra para 3 de marco. O deslize e' silencioso e contamina TODOS os
  // prazos derivados — e desde que `definirVigencia` grava o resultado desta
  // funcao, ele passou a ficar gravado no documento da rede. `ehDataValida`
  // existe neste arquivo justamente para isso e nao estava sendo usada aqui.
  for (const [rotulo, valor] of [["inicio", v?.inicio], ["fim", v?.fim]] as const) {
    if (!ehDataValida(valor)) {
      throw new HttpsError(
        "invalid-argument",
        `Vigencia com ${rotulo} invalido: "${String(valor)}" nao e uma data do calendario.`,
      );
    }
  }

  const inicio = iso(pi.y, pi.m, pi.d);
  // Sem dia informado no fim, o encerramento e o ultimo dia daquele mes.
  const fimDia = /^\d{4}-\d{2}$/.test(String(v?.fim).trim())
    ? ultimoDiaDoMes(pf.y, pf.m)
    : pf.d;
  const fim = iso(pf.y, pf.m, fimDia);

  if (diffDias(inicio, fim) <= 0) {
    throw new HttpsError("invalid-argument", `Vigencia invalida: ${inicio} ate ${fim}.`);
  }

  // Meses corridos, inclusivo — 2026-08 a 2031-07 sao 60 meses, 5 anos.
  const meses = (pf.y * 12 + pf.m) - (pi.y * 12 + pi.m) + 1;
  const anos = Math.max(1, Math.round(meses / 12));
  if (anos > 10) {
    throw new HttpsError("invalid-argument", `Vigencia de ${anos} anos e implausivel — confira as datas.`);
  }
  return { inicio, fim, anos };
}

export interface EntregaPlanejada {
  id: string;
  tipo: TipoRelatorio;
  titulo: string;
  ano_vigencia: number;
  ano_referencia: number;
  periodo_referencia: { inicio: string; fim: string };
  prazo: string;
  /**
   * 'norma'    a data sai literalmente do texto legal
   * 'derivado' o sistema arbitrou o marco porque a norma nao fixa data
   * A distincao importa: prazo derivado pode ser corrigido pela documentacao
   * de concessao sem que ninguem tenha errado.
   */
  prazo_origem: "norma" | "derivado";
  base_legal: string[];
  exigencia_reforcada: boolean;
  exige_percentual_metas: boolean;
  meta_minima_percentual: number | null;
  decide_continuidade: boolean;
  bloqueia_liberacao: boolean;
  observacao: string | null;
}

/** Periodo coberto pelo ano N de vigencia, sem passar do fim da vigencia. */
function anoDeVigencia(v: Vigencia, n: number): { inicio: string; fim: string } {
  const inicio = somarMeses(v.inicio, (n - 1) * 12);
  const fimBruto = somarDias(somarMeses(v.inicio, n * 12), -1);
  const fim = diffDias(fimBruto, v.fim) < 0 ? v.fim : fimBruto;
  return { inicio, fim };
}

function anoCivil(data: string): number {
  return partes(data)!.y;
}

/**
 * Traduz a vigencia no conjunto de entregas devidas. Puro: nao le nem escreve
 * no banco, o que deixa a regra do edital testavel sem Firestore.
 */
export function montarCronograma(v: Vigencia): EntregaPlanejada[] {
  const entregas: EntregaPlanejada[] = [];
  const totalAnos = v.anos;
  const temIntermediaria = totalAnos >= 3;
  const rotulo = (n: number) => {
    const a = anoDeVigencia(v, n);
    return `ano ${n} (${anoCivil(a.inicio)}/${anoCivil(a.fim)})`;
  };

  // ── Plano de Trabalho Anual ──
  // A alocacao do recurso ocorre nos quatro primeiros anos (L11046) e a
  // liberacao do custeio depende da aprovacao do plano (26.1, L4380-4381).
  // O 5o ano so executa saldo, entao nao gera plano novo.
  // Prazo derivado: a norma nao fixa data, mas o plano precisa estar aprovado
  // ANTES de o dinheiro do ano sair — o marco util e o inicio do ano.
  for (let n = 1; n <= Math.min(4, totalAnos); n++) {
    const per = anoDeVigencia(v, n);
    entregas.push({
      id: `plano_trabalho_anual-${anoCivil(per.inicio)}`,
      tipo: "plano_trabalho_anual",
      titulo: `Plano de Trabalho Anual — ${rotulo(n)}`,
      ano_vigencia: n,
      ano_referencia: anoCivil(per.inicio),
      periodo_referencia: per,
      prazo: per.inicio,
      prazo_origem: "derivado",
      base_legal: ["Edital 13/2025, item 26.1"],
      exigencia_reforcada: false,
      exige_percentual_metas: false,
      meta_minima_percentual: null,
      decide_continuidade: false,
      bloqueia_liberacao: true,
      observacao:
        "Sem aprovacao deste plano a CAPES nao libera o custeio do ano (item 26.1).",
    });
  }

  // ── Relatorios anuais de monitoramento ──
  // O caput de 27.3 manda relatorio anual; o inciso I nomeia o 1o e o 3o ano.
  // Pulamos o ano 2 (a avaliacao intermediaria cobre o periodo) e o ultimo ano
  // (a avaliacao final cobre a vigencia inteira) — senao a rede veria duas
  // entregas para o mesmo periodo e entregaria o mesmo documento duas vezes.
  for (let n = 1; n <= totalAnos; n++) {
    if (n === totalAnos) continue;
    if (n === 2 && temIntermediaria) continue;
    const per = anoDeVigencia(v, n);
    const reforcada = n === 1 || n === 3;
    entregas.push({
      id: `relatorio_anual-${anoCivil(per.inicio)}`,
      tipo: "relatorio_anual",
      titulo: `Relatorio anual de monitoramento — ${rotulo(n)}`,
      ano_vigencia: n,
      ano_referencia: anoCivil(per.inicio),
      periodo_referencia: per,
      prazo: per.fim,
      prazo_origem: reforcada ? "norma" : "derivado",
      base_legal: [
        reforcada ? "Edital 13/2025, item 27.3, I" : "Edital 13/2025, item 27.3, caput",
      ],
      exigencia_reforcada: reforcada,
      exige_percentual_metas: false,
      meta_minima_percentual: null,
      decide_continuidade: false,
      bloqueia_liberacao: false,
      observacao: reforcada
        ? "Entrega nominalmente exigida pelo inciso I; pode ir a consultor especializado."
        : "Decorre do caput de 27.3; o inciso I nomeia apenas o 1o e o 3o ano.",
    });
  }

  // ── Avaliacao intermediaria (decide a continuidade) ──
  if (temIntermediaria) {
    const a1 = anoDeVigencia(v, 1);
    const a2 = anoDeVigencia(v, 2);
    entregas.push({
      id: `avaliacao_intermediaria-${anoCivil(a2.inicio)}`,
      tipo: "avaliacao_intermediaria",
      titulo: `Avaliacao intermediaria — anos 1 e 2 (${anoCivil(a1.inicio)}/${anoCivil(a2.fim)})`,
      ano_vigencia: 2,
      ano_referencia: anoCivil(a2.inicio),
      // Cobre os DOIS primeiros anos, nao so o segundo (27.3 II).
      periodo_referencia: { inicio: a1.inicio, fim: a2.fim },
      prazo: a2.fim,
      prazo_origem: "norma",
      base_legal: [
        "Edital 13/2025, item 27.3, II",
        "Edital 13/2025, itens 27.5 e 27.6",
        "Edital 13/2025, item 17.2.4, I",
        "Portaria 08/2018, arts. 59 e 60",
      ],
      exigencia_reforcada: true,
      exige_percentual_metas: true,
      meta_minima_percentual: META_MINIMA_PERCENTUAL,
      decide_continuidade: true,
      bloqueia_liberacao: false,
      observacao:
        "Decide a continuidade do financiamento (27.6). Exige 80% das metas dos " +
        "dois primeiros anos ou justificativa fundamentada, e deve trazer o " +
        "planejamento da segunda etapa (Portaria 08/2018, art. 59).",
    });
  }

  // ── Prestacao de contas anual ──
  // Art. 70: anual, ate 60 dias apos o fim de cada ano de vigencia. O ultimo
  // ano nao gera anual porque o art. 73 manda finalizar ao fim da vigencia
  // total — e a prestacao final abaixo.
  for (let n = 1; n <= totalAnos - 1; n++) {
    const per = anoDeVigencia(v, n);
    entregas.push({
      id: `prestacao_contas_anual-${anoCivil(per.inicio)}`,
      tipo: "prestacao_contas_anual",
      titulo: `Prestacao de contas anual — ${rotulo(n)}`,
      ano_vigencia: n,
      ano_referencia: anoCivil(per.inicio),
      periodo_referencia: per,
      prazo: somarDias(per.fim, 60),
      prazo_origem: "norma",
      base_legal: [
        "Portaria 08/2018, art. 70",
        "Portaria 59/2013 (Manual de Utilizacao de Recursos)",
      ],
      exigencia_reforcada: false,
      exige_percentual_metas: false,
      meta_minima_percentual: null,
      decide_continuidade: false,
      bloqueia_liberacao: false,
      observacao: "Enviada pelo SIPREC. Parecer insatisfatorio pode revogar a concessao (art. 72).",
    });
  }

  // ── Encerramento: tres entregas, tres prazos ──
  const ultimo = anoDeVigencia(v, totalAnos);
  const anoFinal = anoCivil(ultimo.inicio);
  const periodoTotal = { inicio: v.inicio, fim: v.fim };

  entregas.push({
    id: `relatorio_tecnico_final-${anoFinal}`,
    tipo: "relatorio_tecnico_final",
    titulo: "Relatorio final de atividades",
    ano_vigencia: totalAnos,
    ano_referencia: anoFinal,
    periodo_referencia: periodoTotal,
    prazo: somarDias(v.fim, 30),
    prazo_origem: "norma",
    base_legal: ["Portaria 08/2018, art. 61", "Edital 13/2025, item 17.2.4, II"],
    exigencia_reforcada: false,
    exige_percentual_metas: false,
    meta_minima_percentual: null,
    decide_continuidade: false,
    bloqueia_liberacao: false,
    observacao: "Ate 30 dias apos o encerramento; avaliado por consultores ad hoc.",
  });

  entregas.push({
    id: `prestacao_contas_final-${anoFinal}`,
    tipo: "prestacao_contas_final",
    titulo: "Prestacao de contas final",
    ano_vigencia: totalAnos,
    ano_referencia: anoFinal,
    periodo_referencia: periodoTotal,
    prazo: somarDias(v.fim, 60),
    prazo_origem: "norma",
    base_legal: ["Portaria 08/2018, arts. 70 e 73"],
    exigencia_reforcada: false,
    exige_percentual_metas: false,
    meta_minima_percentual: null,
    decide_continuidade: false,
    bloqueia_liberacao: false,
    observacao: "Finaliza a prestacao de contas com a documentacao completa (art. 73).",
  });

  entregas.push({
    id: `avaliacao_final-${anoFinal}`,
    tipo: "avaliacao_final",
    titulo: "Avaliacao final da Rede",
    ano_vigencia: totalAnos,
    ano_referencia: anoFinal,
    periodo_referencia: periodoTotal,
    prazo: somarDias(v.fim, 90),
    prazo_origem: "norma",
    base_legal: ["Edital 13/2025, item 27.3, III"],
    exigencia_reforcada: true,
    exige_percentual_metas: true,
    meta_minima_percentual: META_MINIMA_PERCENTUAL,
    decide_continuidade: false,
    bloqueia_liberacao: false,
    observacao:
      "90 dias apos o fim da vigencia. Exige 80% das metas dos cinco anos ou " +
      "justificativa fundamentada.",
  });

  entregas.sort((a, b) => (a.prazo < b.prazo ? -1 : a.prazo > b.prazo ? 1 : a.id < b.id ? -1 : 1));
  return entregas;
}

/* ══════════════════════════════════════════════════════════════════
 * gerarCronogramaRelatorios (callable)
 * ══════════════════════════════════════════════════════════════════ */

interface Payload {
  rede: string;
  /** Sobrepoe a vigencia do doc da rede — util para simular antes de assinar. */
  vigencia?: { inicio?: string; fim?: string };
  /** `{ 'relatorio_anual-2027': '2027-09-15' }` — quando a concessao fixa data. */
  prazos_override?: Record<string, string>;
  /** Nao escreve nada; devolve o plano para conferencia. */
  simular?: boolean;
}

export const gerarCronogramaRelatorios = onCall<Payload>(
  { region: "us-central1", maxInstances: 5 },
  async (request) => {
    const p = request.data || ({} as Payload);
    const rede = String(p.rede || "").trim().toLowerCase();
    if (!rede) throw new HttpsError("invalid-argument", "rede e obrigatoria.");

    const redeSnap = await getRede(rede);
    // Gerar cronograma e ato estrutural da rede, nao operacao do dia: fica com
    // o Comite Administrativo (ou com a plataforma, ao criar a rede).
    const ator = await exigirPapelNaRede(
      request.auth as never, rede, ["comite_administrativo"],
    );

    const vigenciaDoc = (redeSnap.data() as { vigencia?: { inicio?: string; fim?: string } })
      .vigencia;
    const v = normalizarVigencia(p.vigencia ?? vigenciaDoc);

    const overrides = p.prazos_override || {};
    for (const [id, data] of Object.entries(overrides)) {
      if (!ehDataValida(data)) {
        throw new HttpsError("invalid-argument", `prazos_override["${id}"] nao e uma data valida: ${data}`);
      }
    }

    const plano = montarCronograma(v).map(e =>
      overrides[e.id]
        ? { ...e, prazo: overrides[e.id], prazo_origem: "derivado" as const,
            observacao: `${e.observacao ?? ""} Prazo ajustado conforme a documentacao de concessao.`.trim() }
        : e,
    );

    if (p.simular) {
      return { ok: true, simulacao: true, rede, vigencia: v, total: plano.length, plano };
    }

    const col = db.collection("redes").doc(rede).collection("relatorios");
    const criados: string[] = [];
    const atualizados: string[] = [];
    const inalterados: string[] = [];
    const preservados: string[] = [];
    const cancelados: string[] = [];
    const fora_do_cronograma: string[] = [];

    await db.runTransaction(async (tx) => {
      // Uma leitura so: os documentos que ESTE calculo criou. Entregas de outro
      // escopo (projeto, bolsa) ou lancadas a mao ficam de fora — nao e nosso
      // lugar cancelar o que nao geramos.
      const existentesSnap = await tx.get(col.where("origem", "==", ORIGEM_CRONOGRAMA));
      const existentes = new Map(existentesSnap.docs.map(d => [d.id, d]));
      const idsPlanejados = new Set(plano.map(e => e.id));

      const evento = (acao: string, detalhe: string) => ({
        acao, por: ator.uid, por_nome: ator.nome,
        em: Timestamp.now(), detalhe,
      });

      for (const e of plano) {
        const ref = col.doc(e.id);
        const atual = existentes.get(e.id);

        if (!atual) {
          tx.set(ref, {
            tipo: e.tipo,
            escopo: "rede",
            vinculo_id: rede,
            origem: ORIGEM_CRONOGRAMA,
            titulo: e.titulo,
            ano_vigencia: e.ano_vigencia,
            ano_referencia: e.ano_referencia,
            periodo_referencia: e.periodo_referencia,
            prazo: e.prazo,
            prazo_origem: e.prazo_origem,
            base_legal: e.base_legal,
            exigencia_reforcada: e.exigencia_reforcada,
            exige_percentual_metas: e.exige_percentual_metas,
            meta_minima_percentual: e.meta_minima_percentual,
            decide_continuidade: e.decide_continuidade,
            bloqueia_liberacao: e.bloqueia_liberacao,
            observacao: e.observacao,

            status: "pendente" as StatusRelatorio,
            data_envio: null,
            protocolo_sei: null,
            arquivo: null,
            percentual_metas_cumpridas: null,
            justificativa_nao_execucao: null,
            parecer_capes: null,
            data_parecer: null,
            pendencias: [],
            prazo_resposta_pendencia: null,
            decisao_continuidade: null,
            em_atraso: false,
            dias_atraso: 0,
            // Data de corte dos numeros que foram para a CAPES. Enquanto for
            // null, nao existe versao congelada deste relatorio.
            data_corte: null,
            envios: [],
            devolucoes: [],
            total_devolvido: 0,

            gerado_em: FieldValue.serverTimestamp(),
            gerado_por: ator.uid,
            atualizado_em: FieldValue.serverTimestamp(),
            historico: [evento("cronograma_gerado", `prazo=${e.prazo} (${e.prazo_origem})`)],
          });
          criados.push(e.id);
          continue;
        }

        const d = atual.data() as { status?: StatusRelatorio; prazo?: string };
        if (d.status !== "pendente") {
          // Ja entregue ou em analise: recalcular o prazo aqui reescreveria a
          // historia de uma entrega que ja aconteceu.
          preservados.push(e.id);
          continue;
        }

        const mudouPrazo = d.prazo !== e.prazo;
        if (!mudouPrazo) { inalterados.push(e.id); continue; }

        tx.update(ref, {
          titulo: e.titulo,
          periodo_referencia: e.periodo_referencia,
          prazo: e.prazo,
          prazo_origem: e.prazo_origem,
          base_legal: e.base_legal,
          observacao: e.observacao,
          atualizado_em: FieldValue.serverTimestamp(),
          historico: FieldValue.arrayUnion(
            evento("prazo_recalculado", `${d.prazo ?? "—"} -> ${e.prazo}`),
          ),
        });
        atualizados.push(e.id);
      }

      // Vigencia encolheu: o que sobrou vira 'cancelado', nunca apagado — a
      // trilha precisa mostrar que a entrega existiu e por que deixou de ser
      // devida. O que ja foi entregue so e reportado.
      for (const [id, doc] of existentes) {
        if (idsPlanejados.has(id)) continue;
        const d = doc.data() as { status?: StatusRelatorio };
        if (d.status === "pendente") {
          tx.update(doc.ref, {
            status: "cancelado" as StatusRelatorio,
            atualizado_em: FieldValue.serverTimestamp(),
            historico: FieldValue.arrayUnion(
              evento("cancelado", `Fora do cronograma da vigencia ${v.inicio} a ${v.fim}.`),
            ),
          });
          cancelados.push(id);
        } else if (d.status !== "cancelado") {
          fora_do_cronograma.push(id);
        }
      }
    });

    return {
      ok: true,
      rede,
      vigencia: v,
      total_planejado: plano.length,
      criados, atualizados, inalterados, preservados, cancelados,
      // Entregas ja enviadas que a nova vigencia nao preve. Nao mexemos nelas;
      // quem decide o que fazer com um relatorio entregue e a CAPES.
      fora_do_cronograma,
      gerado_em: hoje(),
    };
  },
);
