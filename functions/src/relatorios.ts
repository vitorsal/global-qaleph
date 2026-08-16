/**
 * relatorios.ts — o ciclo de vida de cada entrega da rede a CAPES.
 *
 * O cronograma (cronogramaRelatorios.ts) diz o que a rede DEVE e quando.
 * Aqui registra-se o que aconteceu com cada entrega:
 *
 *   registrarEnvioRelatorio      pendente | com_pendencia  ->  enviado
 *   registrarParecerRelatorio    enviado | em_analise      ->  aprovado |
 *                                                              com_pendencia |
 *                                                              reprovado
 *   registrarDevolucaoRelatorio  devolucao de recurso ao erario (nao muda status)
 *
 * Por que callable e nao escrita direta: as tres operacoes tem invariante que
 * regra de Firestore nao expressa — transicao de status valida, a regra dos
 * 80% e arrays append-only. Ver `firestore.rules`: `relatorios` e somente
 * leitura para o client.
 *
 * A REGRA DOS 80% (Edital 13/2025, itens 27.3 II e III —
 * docs/capes-global/_conteudo_completo.txt L4417-4419 e L4424-4427): a
 * avaliacao intermediaria e a final precisam demonstrar o cumprimento de pelo
 * menos 80% das metas do Plano de Acao "ou justificativa fundamentada para sua
 * nao execucao". Aqui isso e uma trava: percentual abaixo de 80 sem
 * justificativa nao entra. Deixar entrar seria produzir um dado que a rede
 * leria como "entregue" e a CAPES leria como incompleto — e a intermediaria
 * decide a continuidade do financiamento (27.6, L4440-4442).
 *
 * Nada aqui apaga: cada reenvio entra em `envios[]`, cada devolucao em
 * `devolucoes[]`, cada ato em `historico[]`.
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { db } from "./lib/firebase";
import { getRede, hoje } from "./lib/membros";
import {
  META_MINIMA_PERCENTUAL, MIN_JUSTIFICATIVA, PAPEIS_RELATORIOS,
  diffDias, ehDataValida, exigirPapelNaRede,
  type Ator, type StatusRelatorio, type TipoRelatorio,
} from "./cronogramaRelatorios";

/* ══════════════════════════════════════════════════════════════════
 * Comum
 * ══════════════════════════════════════════════════════════════════ */

interface RelatorioDoc {
  tipo: TipoRelatorio;
  titulo?: string;
  status: StatusRelatorio;
  prazo?: string;
  ano_referencia?: number;
  periodo_referencia?: { inicio: string; fim: string };
  exige_percentual_metas?: boolean;
  meta_minima_percentual?: number | null;
  decide_continuidade?: boolean;
  percentual_metas_cumpridas?: number | null;
  justificativa_nao_execucao?: string | null;
  envios?: unknown[];
  devolucoes?: unknown[];
  total_devolvido?: number;
}

function refRelatorio(rede: string, id: string) {
  return db.collection("redes").doc(rede).collection("relatorios").doc(id);
}

/** Valida os dois campos que toda callable daqui exige e devolve normalizados. */
function alvo(p: { rede?: unknown; relatorio_id?: unknown }): { rede: string; id: string } {
  const rede = String(p.rede || "").trim().toLowerCase();
  const id = String(p.relatorio_id || "").trim();
  if (!rede || !id) {
    throw new HttpsError("invalid-argument", "rede e relatorio_id sao obrigatorios.");
  }
  return { rede, id };
}

function evento(ator: Ator, acao: string, detalhe: string) {
  return { acao, por: ator.uid, por_nome: ator.nome, em: Timestamp.now(), detalhe };
}

/** Data civil valida e nao futura. Registro de fato consumado nao se agenda. */
function dataPassada(valor: unknown, campo: string): string {
  const d = valor ? String(valor).trim() : hoje();
  if (!ehDataValida(d) || d.length !== 10) {
    throw new HttpsError("invalid-argument", `${campo} deve ser uma data 'AAAA-MM-DD' valida.`);
  }
  if (diffDias(hoje(), d) > 0) {
    throw new HttpsError("invalid-argument", `${campo} nao pode estar no futuro (${d}).`);
  }
  return d;
}

/* ══════════════════════════════════════════════════════════════════
 * registrarEnvioRelatorio
 * ══════════════════════════════════════════════════════════════════ */

interface PayloadEnvio {
  rede: string;
  relatorio_id: string;
  data_envio?: string;
  protocolo_sei: string;
  arquivo: string;
  percentual_metas_cumpridas?: number;
  justificativa_nao_execucao?: string;
  observacoes?: string;
}

export const registrarEnvioRelatorio = onCall<PayloadEnvio>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const p = request.data || ({} as PayloadEnvio);
    const { rede, id } = alvo(p);

    await getRede(rede);
    // 27.3, I: quem envia os relatorios e o Comite Gestor. O CA entra porque
    // responde pela rede quando o CG nao esta operando o sistema.
    const ator = await exigirPapelNaRede(request.auth as never, rede, PAPEIS_RELATORIOS);

    const protocolo = String(p.protocolo_sei || "").trim();
    const arquivo = String(p.arquivo || "").trim();
    if (!protocolo) {
      throw new HttpsError(
        "invalid-argument",
        "protocolo_sei e obrigatorio — e a prova de que a entrega chegou a CAPES.",
      );
    }
    if (!arquivo) {
      throw new HttpsError(
        "invalid-argument",
        "arquivo e obrigatorio — sem o documento enviado nao ha o que auditar.",
      );
    }
    const dataEnvio = dataPassada(p.data_envio, "data_envio");

    // Percentual so e validado se veio (ou se o tipo exige). Numero fora de
    // 0-100 e erro de digitacao, nao dado.
    let percentual: number | null = null;
    if (p.percentual_metas_cumpridas !== undefined && p.percentual_metas_cumpridas !== null) {
      const n = Number(p.percentual_metas_cumpridas);
      if (!Number.isFinite(n) || n < 0 || n > 100) {
        throw new HttpsError(
          "invalid-argument",
          `percentual_metas_cumpridas deve estar entre 0 e 100 (recebido: ${p.percentual_metas_cumpridas}).`,
        );
      }
      percentual = n;
    }
    const justificativa = String(p.justificativa_nao_execucao || "").trim();

    const resultado = await db.runTransaction(async (tx) => {
      const ref = refRelatorio(rede, id);
      const snap = await tx.get(ref);
      if (!snap.exists) {
        throw new HttpsError("not-found", `Relatorio "${id}" nao existe na rede "${rede}".`);
      }
      const d = snap.data() as RelatorioDoc;

      // Reenvio so faz sentido depois de a CAPES apontar pendencia. Qualquer
      // outro estado significa que o operador esta na entrega errada.
      const reenvio = d.status === "com_pendencia";
      if (d.status !== "pendente" && !reenvio) {
        throw new HttpsError(
          "failed-precondition",
          `Esta entrega esta como "${d.status}". So cabe registrar envio em ` +
          `"pendente" (1a vez) ou "com_pendencia" (reenvio).`,
        );
      }

      const minimo = d.meta_minima_percentual ?? META_MINIMA_PERCENTUAL;

      if (d.exige_percentual_metas && percentual === null) {
        throw new HttpsError(
          "invalid-argument",
          `A entrega "${d.titulo ?? d.tipo}" precisa declarar percentual_metas_cumpridas: ` +
          `o edital exige demonstrar o cumprimento de pelo menos ${minimo}% das metas do Plano de Acao.`,
        );
      }

      // ── A regra dos 80% ──
      if (percentual !== null && percentual < minimo) {
        if (justificativa.length < MIN_JUSTIFICATIVA) {
          throw new HttpsError(
            "failed-precondition",
            `${percentual}% das metas cumpridas esta abaixo dos ${minimo}% exigidos ` +
            `(Edital 13/2025, item 27.3). Para registrar assim, preencha ` +
            `justificativa_nao_execucao com a justificativa fundamentada da nao execucao ` +
            `(minimo ${MIN_JUSTIFICATIVA} caracteres; recebido: ${justificativa.length}).`,
          );
        }
      }

      const atraso = d.prazo ? diffDias(d.prazo, dataEnvio) : 0;
      const emAtraso = atraso > 0;

      const envios = Array.isArray(d.envios) ? d.envios : [];
      const tentativa = envios.length + 1;

      // Concatenacao explicita, nao arrayUnion: dois envios com os mesmos
      // valores sao dois fatos distintos, e arrayUnion deduplicaria o segundo.
      const novoEnvio = {
        tentativa,
        data_envio: dataEnvio,
        protocolo_sei: protocolo,
        arquivo,
        percentual_metas_cumpridas: percentual,
        justificativa_nao_execucao: justificativa || null,
        observacoes: String(p.observacoes || "").trim() || null,
        reenvio,
        em_atraso: emAtraso,
        dias_atraso: emAtraso ? atraso : 0,
        por: ator.uid,
        por_nome: ator.nome,
        em: Timestamp.now(),
      };

      tx.update(ref, {
        status: "enviado" as StatusRelatorio,
        data_envio: dataEnvio,
        protocolo_sei: protocolo,
        arquivo,
        percentual_metas_cumpridas: percentual,
        justificativa_nao_execucao: justificativa || null,
        em_atraso: emAtraso,
        dias_atraso: emAtraso ? atraso : 0,
        // Marco temporal dos numeros que foram para a CAPES. O PDF do relatorio
        // tem de reproduzir o painel COMO ELE ESTAVA nesta data — depois disso
        // os coletores continuam rodando e os numeros mudam.
        data_corte: dataEnvio,
        envios: [...envios, novoEnvio],
        atualizado_em: FieldValue.serverTimestamp(),
        historico: FieldValue.arrayUnion(evento(
          ator,
          reenvio ? "reenviado" : "enviado",
          `SEI ${protocolo} em ${dataEnvio}` +
          (percentual !== null ? ` · metas ${percentual}%` : "") +
          (emAtraso ? ` · ${atraso} dia(s) apos o prazo` : ""),
        )),
      });

      return {
        tentativa, reenvio, em_atraso: emAtraso, dias_atraso: emAtraso ? atraso : 0,
        abaixo_da_meta: percentual !== null && percentual < minimo,
      };
    });

    return { ok: true, rede, relatorio_id: id, status: "enviado", ...resultado };
  },
);

/* ══════════════════════════════════════════════════════════════════
 * registrarParecerRelatorio
 * ══════════════════════════════════════════════════════════════════ */

interface PayloadParecer {
  rede: string;
  relatorio_id: string;
  resultado: "aprovado" | "com_pendencia" | "reprovado";
  parecer_capes: string;
  /** Uma pendencia por item. Lista, e nao texto corrido, porque cada item vai
   *  ser respondido e conferido separadamente no reenvio. */
  pendencias?: string[];
  prazo_resposta?: string;
  data_parecer?: string;
}

const RESULTADOS: Record<string, StatusRelatorio> = {
  aprovado: "aprovado",
  com_pendencia: "com_pendencia",
  reprovado: "reprovado",
};

export const registrarParecerRelatorio = onCall<PayloadParecer>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const p = request.data || ({} as PayloadParecer);
    const { rede, id } = alvo(p);

    await getRede(rede);
    const ator = await exigirPapelNaRede(request.auth as never, rede, PAPEIS_RELATORIOS);

    const novoStatus = RESULTADOS[String(p.resultado || "")];
    if (!novoStatus) {
      throw new HttpsError(
        "invalid-argument",
        `resultado deve ser: ${Object.keys(RESULTADOS).join(" | ")}.`,
      );
    }
    const parecer = String(p.parecer_capes || "").trim();
    if (!parecer) {
      throw new HttpsError(
        "invalid-argument",
        "parecer_capes e obrigatorio — transcreva o retorno da CAPES, nao so a conclusao.",
      );
    }

    const pendencias = Array.isArray(p.pendencias)
      ? p.pendencias.map(x => String(x).trim()).filter(Boolean)
      : [];
    if (novoStatus === "com_pendencia" && !pendencias.length) {
      throw new HttpsError(
        "invalid-argument",
        "Parecer com pendencia exige `pendencias` listadas — sem elas ninguem sabe o que reenviar.",
      );
    }

    const dataParecer = dataPassada(p.data_parecer, "data_parecer");
    let prazoResposta: string | null = null;
    if (p.prazo_resposta) {
      prazoResposta = String(p.prazo_resposta).trim();
      if (!ehDataValida(prazoResposta) || prazoResposta.length !== 10) {
        throw new HttpsError("invalid-argument", "prazo_resposta deve ser 'AAAA-MM-DD'.");
      }
    }

    const resultado = await db.runTransaction(async (tx) => {
      const ref = refRelatorio(rede, id);
      const snap = await tx.get(ref);
      if (!snap.exists) {
        throw new HttpsError("not-found", `Relatorio "${id}" nao existe na rede "${rede}".`);
      }
      const d = snap.data() as RelatorioDoc;

      if (d.status !== "enviado" && d.status !== "em_analise") {
        throw new HttpsError(
          "failed-precondition",
          `Nao ha o que analisar: a entrega esta como "${d.status}". ` +
          `Parecer so entra sobre "enviado" ou "em_analise".`,
        );
      }

      // A intermediaria decide a continuidade do financiamento (27.6). Guardar
      // a decisao em campo proprio evita ter de reler o texto do parecer para
      // saber se a rede segue financiada.
      const decisao = d.decide_continuidade
        ? (novoStatus === "aprovado" ? "aprovada"
          : novoStatus === "com_pendencia" ? "condicionada" : "negada")
        : null;

      tx.update(ref, {
        status: novoStatus,
        parecer_capes: parecer,
        data_parecer: dataParecer,
        // Aprovado zera a lista: manter pendencia antiga faria a tela mostrar
        // divida que ja nao existe.
        pendencias: novoStatus === "aprovado" ? [] : pendencias,
        prazo_resposta_pendencia: novoStatus === "com_pendencia" ? prazoResposta : null,
        ...(decisao ? { decisao_continuidade: decisao } : {}),
        atualizado_em: FieldValue.serverTimestamp(),
        historico: FieldValue.arrayUnion(evento(
          ator,
          `parecer_${novoStatus}`,
          `${dataParecer}` +
          (pendencias.length ? ` · ${pendencias.length} pendencia(s)` : "") +
          (prazoResposta ? ` · responder ate ${prazoResposta}` : "") +
          (decisao ? ` · continuidade ${decisao}` : ""),
        )),
      });

      const alertas: string[] = [];
      if (d.decide_continuidade && novoStatus !== "aprovado") {
        alertas.push(
          "Esta e a avaliacao que decide a continuidade do financiamento " +
          "(Edital 13/2025, item 27.6).",
        );
      }
      if (novoStatus === "reprovado") {
        alertas.push(
          "Parecer de rendimento insatisfatorio pode levar a revogacao da concessao " +
          "e a devolucao de recursos ao erario (Portaria 08/2018, art. 72).",
        );
      }
      return { decisao_continuidade: decisao, alertas };
    });

    return { ok: true, rede, relatorio_id: id, status: novoStatus, ...resultado };
  },
);

/* ══════════════════════════════════════════════════════════════════
 * registrarDevolucaoRelatorio
 *
 * `devolucoes[]` do schema e `{ valor, motivo, data, comprovante }`: e
 * devolucao de RECURSO ao erario (saldo nao aplicado, glosa, revogacao pelo
 * art. 72), nao "relatorio devolvido para correcao" — esse caso e o parecer
 * com pendencia acima, seguido de novo registrarEnvioRelatorio.
 * ══════════════════════════════════════════════════════════════════ */

interface PayloadDevolucao {
  rede: string;
  relatorio_id: string;
  valor: number;
  motivo: string;
  data?: string;
  /** Comprovante do recolhimento (GRU paga). Pode chegar depois do registro. */
  comprovante?: string;
  numero_gru?: string;
}

export const registrarDevolucaoRelatorio = onCall<PayloadDevolucao>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const p = request.data || ({} as PayloadDevolucao);
    const { rede, id } = alvo(p);

    await getRede(rede);
    const ator = await exigirPapelNaRede(request.auth as never, rede, PAPEIS_RELATORIOS);

    const valor = Number(p.valor);
    if (!Number.isFinite(valor) || valor <= 0) {
      throw new HttpsError("invalid-argument", "valor deve ser um numero maior que zero.");
    }
    const motivo = String(p.motivo || "").trim();
    if (!motivo) {
      throw new HttpsError(
        "invalid-argument",
        "motivo e obrigatorio — a auditoria pergunta por que o dinheiro voltou.",
      );
    }
    const data = dataPassada(p.data, "data");

    const resultado = await db.runTransaction(async (tx) => {
      const ref = refRelatorio(rede, id);
      const snap = await tx.get(ref);
      if (!snap.exists) {
        throw new HttpsError("not-found", `Relatorio "${id}" nao existe na rede "${rede}".`);
      }
      const d = snap.data() as RelatorioDoc;
      if (d.status === "cancelado") {
        throw new HttpsError(
          "failed-precondition",
          "Entrega cancelada nao recebe devolucao — lance na entrega vigente do periodo.",
        );
      }

      const atuais = Array.isArray(d.devolucoes) ? d.devolucoes : [];
      const comprovante = String(p.comprovante || "").trim() || null;

      // Concatenacao explicita em vez de arrayUnion: duas devolucoes do mesmo
      // valor pelo mesmo motivo no mesmo dia sao dois recolhimentos, e
      // arrayUnion engoliria o segundo por serem objetos iguais.
      const nova = {
        seq: atuais.length + 1,
        valor,
        motivo,
        data,
        comprovante,
        numero_gru: String(p.numero_gru || "").trim() || null,
        comprovado: !!comprovante,
        por: ator.uid,
        por_nome: ator.nome,
        em: Timestamp.now(),
      };

      const total = Number(((d.total_devolvido || 0) + valor).toFixed(2));

      tx.update(ref, {
        devolucoes: [...atuais, nova],
        total_devolvido: total,
        atualizado_em: FieldValue.serverTimestamp(),
        historico: FieldValue.arrayUnion(evento(
          ator, "devolucao_registrada",
          `R$ ${valor.toFixed(2)} em ${data} — ${motivo}` +
          (comprovante ? "" : " (sem comprovante ainda)"),
        )),
      });

      return { seq: nova.seq, total_devolvido: total, comprovado: nova.comprovado };
    });

    return { ok: true, rede, relatorio_id: id, ...resultado };
  },
);
