/**
 * execucaoFinanceira.ts — o caminho de escrita do dinheiro da rede.
 *
 * Quatro callables sobre `redes/{rede}/{orcamento,repasses,despesas}`:
 *
 *   registrarOrcamento   dotacao por (exercicio, fonte, nivel, rubrica, escopo/nome)
 *   registrarRepasse     AUXPE/TED recebido: vigencia, parcelas, prazo de prestacao
 *   registrarDespesa     gasto realizado, com favorecido, comprovante e rubrica
 *   corrigirLancamento   correcao com motivo, sem apagar o que havia antes
 *
 * POR QUE CALLABLE E NAO ESCRITA DIRETA
 * Cada lancamento tem invariantes que uma regra de Firestore nao consegue
 * verificar: se a data do gasto cai dentro da vigencia do repasse, se sobra
 * saldo na rubrica daquele exercicio, se o comprovante existe. Regra le um
 * documento por vez; a checagem de saldo precisa somar uma colecao inteira
 * dentro da mesma transacao em que o lancamento nasce.
 *
 * O CAMPO `executado` NAO E ESCRITO AQUI. Ele e derivado das despesas por
 * `onDespesaEscrita.ts`. Este arquivo escreve dotacao (`aprovado`), empenho
 * (`valor_empenhado`) e os lancamentos; o executado e consequencia deles. Era
 * exatamente esse numero que vinha digitado.
 *
 * QUEM PODE: plataforma e comite_administrativo da rede. Coordenador de
 * projeto NAO lanca despesa da rede — nao por desconfianca, mas porque o
 * dinheiro dele corre por AUXPE proprio, com prestacao de contas propria no
 * SIPREC no CPF dele. O numero que a rede apresenta a CAPES e o que o CA
 * assina. O caminho do coordenador continua sendo `pedidos`: ele pede, o CA
 * aprova, e a aprovacao vira despesa aqui (ver `pedido_id`).
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { db } from "./lib/firebase";
import { ehPlataforma, getMembro, getRede, hoje, nomeDoAtor } from "./lib/membros";

/* ══════════════════════════════════════════════════════════════════
 * Vocabulario controlado (espelha o SCHEMA.md)
 * ══════════════════════════════════════════════════════════════════ */

export const RUBRICAS = [
  "missoes_trabalho", "acoes_institucionais", "manutencao_projetos", "bolsas",
];
export const FONTES = ["capes", "fap", "contrapartida_ies", "internacional", "outra"];
export const NIVEIS = ["comite_gestor", "tema", "projeto"];
export const ESCOPOS = ["tema", "ies"];
export const NATUREZAS = ["custeio", "capital", "missoes", "bolsas"];
export const TIPOS_DESPESA = ["custeio", "capital", "devolucao"];
export const FORMAS_PAGAMENTO = ["compra_credito", "saque", "boleto_gru", "ted"];
export const TIPOS_INSTRUMENTO = ["auxpe", "ted", "convenio"];

/**
 * Teto acima do qual o lancamento exige pesquisa de preco ou justificativa
 * (vigente desde 20/07/2018). Diarias sao excecao expressa.
 */
export const LIMITE_PESQUISA_PRECO = 17600;

/** Janela de exercicios aceita. Barra typo de ano, nao politica. */
const EXERCICIO_MIN = 2020;
const EXERCICIO_MAX = 2040;

const RE_DATA = /^\d{4}-\d{2}-\d{2}$/;
/** Processo SEI: 99999.999999/9999-99. E a chave de busca no SIPREC/SIMEC. */
const RE_PROCESSO_SEI = /^\d{5}\.\d{6}\/\d{4}-\d{2}$/;

/* ══════════════════════════════════════════════════════════════════
 * Helpers puros — compartilhados com onDespesaEscrita.ts
 * ══════════════════════════════════════════════════════════════════ */

export function slug(s: unknown): string {
  return String(s ?? "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export interface ChaveOrcamento {
  exercicio: number;
  fonte: string;
  nivel: string;
  rubrica: string;
  escopo: string;
  nome: string;
  /** Sigla da IES dona da linha. Ver o setimo segmento em `chaveOrcamento`. */
  ies?: string;
}

/**
 * Id estavel da linha orcamentaria.
 *
 * O exercicio entra no ID de proposito: remanejar entre exercicios e vedado,
 * e com o ano dentro da chave a proibicao deixa de depender de alguem lembrar
 * de valida-la — mudar o ano vira, estruturalmente, outra linha. O separador
 * e `__` porque os slugs ja usam hifen e `a-b__c` nunca colide com `a__b-c`.
 *
 * A IES e o SETIMO segmento, e entra so quando acrescenta informacao.
 *
 * Ate aqui a chave sabia dizer "tema X, rubrica bolsas, 2025" e nada mais.
 * Duas linhas do mesmo tema e da mesma rubrica, uma da UFG e outra da UFRRJ,
 * caiam no MESMO id: a segunda sobrescrevia a primeira em silencio, e o teto
 * de uma das duas instituicoes desaparecia. E exatamente o cruzamento que
 * `tema` + `ies` existem para responder (ver SCHEMA.md), e que a tela de
 * Configuracoes passou a permitir cadastrar.
 *
 * As duas guardas mantem TODO id ja gravado identico ao que era:
 *
 *   sem `ies`          o segmento nao entra — linha de tema sem IES, ou linha
 *                      vinda do importador, continuam no id de sempre;
 *   `ies` == `nome`    escopo='ies' ja tem a sigla em `nome`, e repeti-la faria
 *                      `2025__capes__tema__bolsas__ies__ufg__ufg`.
 *
 * O importador Python reproduz esta funcao caractere a caractere
 * (automacao/importar_execucao.py:chave_orcamento). Mudar aqui sem mudar la
 * faz a carga criar linhas paralelas as do sistema.
 */
export function chaveOrcamento(k: ChaveOrcamento): string {
  const partes = [
    String(k.exercicio),
    slug(k.fonte), slug(k.nivel), slug(k.rubrica), slug(k.escopo), slug(k.nome),
  ];
  const ies = slug(k.ies);
  if (ies && ies !== slug(k.nome)) partes.push(ies);
  return partes.join("__");
}

/**
 * Id estavel da despesa: comprovante + documento do favorecido.
 *
 * Nao e enfeite — e o antidouble-posting. O mesmo cupom para o mesmo
 * favorecido cai sempre no mesmo documento, entao reimportar a planilha ou
 * clicar duas vezes em "salvar" atualiza em vez de duplicar. `sequencia`
 * atende o caso legitimo de uma nota rateada em mais de um lancamento.
 */
export function idDespesa(
  numeroComprovante: string,
  documentoFavorecido: string,
  sequencia?: number | string | null,
): string {
  const base = `${slug(numeroComprovante) || "sem-comprovante"}__${slug(documentoFavorecido) || "sem-doc"}`;
  return sequencia ? `${base}__${slug(sequencia)}` : base;
}

export interface DespesaCalculavel {
  valor?: number;
  tipo_despesa?: string;
  cancelada?: boolean;
  orcamento_id?: string;
}

/** Despesa cancelada some da conta, mas continua no banco (trilha). */
export function contaNoExecutado(d: DespesaCalculavel | null | undefined): boolean {
  if (!d) return false;
  if (d.cancelada === true) return false;
  return typeof d.valor === "number" && isFinite(d.valor);
}

/**
 * Valor com sinal. Devolucao de recurso e execucao negativa: o dinheiro
 * voltou ao cofre. Guardar `valor` sempre positivo e inverter o sinal aqui
 * mantem a regra "valor zero ou negativo e recusado" valida para TODO
 * lancamento, sem abrir excecao que alguem depois usaria para lancar -R$ 1.
 */
export function valorAssinado(d: DespesaCalculavel): number {
  const v = Number(d.valor) || 0;
  return d.tipo_despesa === "devolucao" ? -v : v;
}

export interface Execucao {
  executado: number;
  bruto: number;
  devolvido: number;
  contadas: number;
}

export function somarExecucao(despesas: DespesaCalculavel[]): Execucao {
  let bruto = 0, devolvido = 0, contadas = 0;
  for (const d of despesas) {
    if (!contaNoExecutado(d)) continue;
    contadas += 1;
    const v = valorAssinado(d);
    if (v < 0) devolvido += -v; else bruto += v;
  }
  return {
    executado: arredondar(bruto - devolvido),
    bruto: arredondar(bruto),
    devolvido: arredondar(devolvido),
    contadas,
  };
}

/** Reais com dois decimais. Ponto flutuante somado 300 vezes derrapa centavos. */
export function arredondar(v: number): number {
  return Math.round((Number(v) || 0) * 100) / 100;
}

/* ══════════════════════════════════════════════════════════════════
 * Validadores de entrada
 * ══════════════════════════════════════════════════════════════════ */

function exigirTexto(v: unknown, campo: string): string {
  const s = String(v ?? "").trim();
  if (!s) throw new HttpsError("invalid-argument", `${campo} e obrigatorio.`);
  return s;
}

function exigirUmDe(v: unknown, valores: string[], campo: string): string {
  const s = String(v ?? "").trim();
  if (!valores.includes(s)) {
    throw new HttpsError("invalid-argument", `${campo} invalido: "${s}". Use um de: ${valores.join(", ")}.`);
  }
  return s;
}

/** Valor monetario positivo. Zero e negativo sao recusados em todo lancamento. */
function exigirValor(v: unknown, campo: string): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!isFinite(n)) throw new HttpsError("invalid-argument", `${campo} nao e um numero.`);
  if (n <= 0) {
    throw new HttpsError(
      "invalid-argument",
      `${campo} deve ser maior que zero (recebido: ${n}). Estorno se lanca como tipo_despesa='devolucao', com valor positivo.`,
    );
  }
  return arredondar(n);
}

/** Valor que pode ser zero (dotacao ainda nao empenhada, por exemplo). */
function valorOpcional(v: unknown, campo: string): number | null {
  if (v === undefined || v === null || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  if (!isFinite(n) || n < 0) {
    throw new HttpsError("invalid-argument", `${campo} deve ser um numero maior ou igual a zero.`);
  }
  return arredondar(n);
}

function exigirData(v: unknown, campo: string): string {
  const s = String(v ?? "").trim();
  if (!RE_DATA.test(s) || isNaN(new Date(`${s}T00:00:00Z`).getTime())) {
    throw new HttpsError("invalid-argument", `${campo} deve estar no formato AAAA-MM-DD (recebido: "${s}").`);
  }
  return s;
}

function exigirExercicio(v: unknown): number {
  const n = typeof v === "number" ? v : parseInt(String(v ?? ""), 10);
  if (!Number.isInteger(n) || n < EXERCICIO_MIN || n > EXERCICIO_MAX) {
    throw new HttpsError(
      "invalid-argument",
      `exercicio e obrigatorio e deve ser um ano entre ${EXERCICIO_MIN} e ${EXERCICIO_MAX}. ` +
      "O teto do programa e anual e o remanejamento entre exercicios e vedado, " +
      "entao nao existe lancamento sem ano.",
    );
  }
  return n;
}

function anoDe(data: string): number {
  return parseInt(data.slice(0, 4), 10);
}

/* ══════════════════════════════════════════════════════════════════
 * Autorizacao
 * ══════════════════════════════════════════════════════════════════ */

interface Ator { uid: string; nome: string; via: "plataforma" | "comite_administrativo" }

/**
 * Plataforma ou Comite Administrativo da rede. Ver o racional no cabecalho:
 * quem responde pelo numero e quem pode escreve-lo.
 */
export async function exigirPodeLancar(
  auth: { uid: string; token?: Record<string, unknown> } | undefined,
  rede: string,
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
      "Apenas o Comite Administrativo lanca execucao financeira da rede. " +
      "Coordenador de tema ou de projeto solicita recurso por `pedidos`; a aprovacao vira despesa.",
    );
  }
  return { uid: auth.uid, nome: nomeDoAtor(m, auth.uid), via: "comite_administrativo" };
}

/** Evento de trilha. `Timestamp.now()` porque serverTimestamp nao vale dentro de array. */
function evento(acao: string, ator: Ator, detalhe: string, extra?: Record<string, unknown>) {
  return {
    acao,
    por: ator.uid,
    por_nome: ator.nome,
    em: Timestamp.now(),
    detalhe,
    ...(extra || {}),
  };
}

function refRede(rede: string) {
  return db.collection("redes").doc(rede);
}

async function prepararContexto(redeBruta: unknown, auth: unknown): Promise<{ rede: string; ator: Ator }> {
  const rede = String(redeBruta ?? "").trim().toLowerCase();
  if (!rede) throw new HttpsError("invalid-argument", "rede e obrigatoria.");
  await getRede(rede);
  const ator = await exigirPodeLancar(auth as never, rede);
  return { rede, ator };
}

/* ══════════════════════════════════════════════════════════════════
 * registrarOrcamento
 * ══════════════════════════════════════════════════════════════════ */

interface PayloadOrcamento {
  rede: string;
  exercicio: number;
  fonte: string;
  nivel: string;
  rubrica: string;
  escopo: string;
  nome: string;
  ies?: string;
  tema?: string;
  fonte_nome?: string;
  natureza_despesa?: string;
  aprovado: number;
  solicitado?: number;
  valor_empenhado?: number;
  data_empenho?: string;
  ies_tema?: string;
  projeto_id?: string;
  coordenador?: string;
  papel?: string;
  ordem?: number;
  instrumento_repasse?: string;
  numero_instrumento?: string;
  missao_parametros?: { quantidade?: number; continente_destino?: string; diarias?: number };
  motivo?: string;
}

export const registrarOrcamento = onCall<PayloadOrcamento>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const p = request.data || ({} as PayloadOrcamento);
    const { rede, ator } = await prepararContexto(p.rede, request.auth);

    const chave: ChaveOrcamento = {
      exercicio: exigirExercicio(p.exercicio),
      fonte: exigirUmDe(p.fonte, FONTES, "fonte"),
      nivel: exigirUmDe(p.nivel, NIVEIS, "nivel"),
      rubrica: exigirUmDe(p.rubrica, RUBRICAS, "rubrica"),
      escopo: exigirUmDe(p.escopo, ESCOPOS, "escopo"),
      nome: exigirTexto(p.nome, "nome (tema ou sigla da IES)"),
      ies: String(p.ies || "").trim() || undefined,
    };

    if (chave.nivel === "projeto" && !String(p.projeto_id || "").trim()) {
      throw new HttpsError("invalid-argument", "nivel='projeto' exige projeto_id.");
    }

    const aprovado = exigirValor(p.aprovado, "aprovado");
    const solicitado = valorOpcional(p.solicitado, "solicitado");
    const empenhado = valorOpcional(p.valor_empenhado, "valor_empenhado");
    if (empenhado !== null && empenhado > aprovado) {
      throw new HttpsError(
        "failed-precondition",
        `valor_empenhado (${empenhado}) nao pode superar o aprovado (${aprovado}) no mesmo exercicio.`,
      );
    }

    const id = chaveOrcamento(chave);
    const ref = refRede(rede).collection("orcamento").doc(id);

    const dotacao: Record<string, unknown> = {
      ...chave,
      // `chave.ies` e `undefined` quando a linha nao e de IES nenhuma, e
      // `undefined` nao e valor de Firestore — o `set` abaixo recusaria o
      // documento inteiro. No banco a ausencia e `null`.
      ies: chave.ies || null,
      // `tema` proprio, ao lado de `nome`. Com escopo='tema' os dois dizem a
      // mesma coisa; com escopo='ies', `nome` e a sigla e sem este campo a
      // linha nao tem por onde ser filtrada por tema (SCHEMA.md).
      tema: String(p.tema || "").trim() || (chave.escopo === "tema" ? chave.nome : null),
      natureza_despesa: p.natureza_despesa
        ? exigirUmDe(p.natureza_despesa, NATUREZAS, "natureza_despesa")
        : null,
      aprovado,
      solicitado,
      valor_empenhado: empenhado,
      data_empenho: p.data_empenho ? exigirData(p.data_empenho, "data_empenho") : null,
      ies_tema: String(p.ies_tema || "").trim() || null,
      // Qual agencia, qual edital. `fonte` diz a especie do dinheiro
      // ('fap'), e sozinha nao distingue FAPEG de FAPESP — que e o que a
      // planilha de recursos aplicados do relatorio anual pede nominalmente.
      fonte_nome: String(p.fonte_nome || "").trim() || null,
      projeto_id: String(p.projeto_id || "").trim() || null,
      coordenador: String(p.coordenador || "").trim() || null,
      papel: String(p.papel || "").trim() || null,
      ordem: typeof p.ordem === "number" ? p.ordem : null,
      instrumento_repasse: String(p.instrumento_repasse || "").trim() || null,
      numero_instrumento: String(p.numero_instrumento || "").trim() || null,
      missao_parametros: p.missao_parametros || null,
      atualizado_em: FieldValue.serverTimestamp(),
      atualizado_por: ator.uid,
    };

    const resultado = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);

      if (!snap.exists) {
        tx.set(ref, {
          ...dotacao,
          // Valor inicial. A partir daqui quem manda em `executado` e o
          // trigger; `executado_origem` existe para a tela nunca mais exibir
          // um numero que alguem digitou sem lastro em lancamento.
          executado: 0,
          executado_origem: "calculado",
          executado_atualizado_em: null,
          despesas_contadas: 0,
          saldo: aprovado,
          estourada: false,
          lancamentos_seq: 0,
          ativa: true,
          criado_em: FieldValue.serverTimestamp(),
          criado_por: ator.uid,
          historico: [evento("dotacao_registrada", ator, `aprovado=${aprovado}`)],
        });
        return { criado: true, aprovado_anterior: null as number | null, executado: 0 };
      }

      const atual = snap.data() as Record<string, unknown>;
      const anterior = Number(atual.aprovado) || 0;
      const executado = Number(atual.executado) || 0;

      // Corte da CAPES (ate 30% do solicitado) e evento real: a dotacao pode
      // cair abaixo do que ja foi gasto. Recusar seria obrigar a rede a
      // manter o numero errado; entao aceitamos, exigimos o motivo e deixamos
      // a linha marcada como estourada para ela aparecer na fila de problema.
      if (aprovado < executado && !String(p.motivo || "").trim()) {
        throw new HttpsError(
          "failed-precondition",
          `O novo aprovado (${aprovado}) e menor que o ja executado (${executado}) nesta linha. ` +
          "Se a reducao e real (corte ou readequacao), reenvie com `motivo` — ela fica registrada " +
          "e a linha entra como estourada.",
        );
      }

      const mudancas: string[] = [];
      if (aprovado !== anterior) mudancas.push(`aprovado: ${anterior} -> ${aprovado}`);
      if (empenhado !== null && empenhado !== (atual.valor_empenhado ?? null)) {
        mudancas.push(`valor_empenhado: ${atual.valor_empenhado ?? "—"} -> ${empenhado}`);
      }

      tx.set(ref, {
        ...dotacao,
        saldo: arredondar(aprovado - executado),
        estourada: aprovado - executado < 0,
        historico: FieldValue.arrayUnion(evento(
          aprovado < anterior ? "dotacao_reduzida" : "dotacao_atualizada",
          ator,
          (mudancas.join(" · ") || "sem mudanca de valor") +
            (p.motivo ? ` — ${String(p.motivo).trim()}` : ""),
          { valores_anteriores: { aprovado: anterior, valor_empenhado: atual.valor_empenhado ?? null } },
        )),
      }, { merge: true });

      return { criado: false, aprovado_anterior: anterior, executado };
    });

    return {
      ok: true,
      rede,
      orcamento_id: id,
      criado: resultado.criado,
      aprovado,
      aprovado_anterior: resultado.aprovado_anterior,
      executado: resultado.executado,
      saldo: arredondar(aprovado - resultado.executado),
    };
  },
);

/* ══════════════════════════════════════════════════════════════════
 * registrarRepasse
 * ══════════════════════════════════════════════════════════════════ */

interface Parcela {
  numero: number;
  valor: number;
  data_recebimento?: string;
  liberada?: boolean;
  extrato_bancario_parcial?: string;
  relatorio_execucao?: string;
}

interface ItemCronograma {
  exercicio: number;
  valor: number;
  quantidade_dias?: number;
}

interface PayloadRepasse {
  rede: string;
  tipo_instrumento: string;
  numero_processo: string;
  numero_auxpe?: string;
  ies?: string;
  projeto_id?: string;
  fonte?: string;
  valor_total?: number;
  vigencia: { inicio: string; fim: string };
  prazo_prestacao_contas: string;
  parcelas?: Parcela[];
  cronograma_desembolso?: ItemCronograma[];
  situacao?: string;
  anexos_formalizacao?: Array<Record<string, unknown>>;
  motivo?: string;
}

export const registrarRepasse = onCall<PayloadRepasse>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const p = request.data || ({} as PayloadRepasse);
    const { rede, ator } = await prepararContexto(p.rede, request.auth);

    const tipo = exigirUmDe(p.tipo_instrumento, TIPOS_INSTRUMENTO, "tipo_instrumento");
    const processo = exigirTexto(p.numero_processo, "numero_processo");
    if (tipo !== "convenio" && !RE_PROCESSO_SEI.test(processo)) {
      throw new HttpsError(
        "invalid-argument",
        `numero_processo deve seguir 99999.999999/9999-99 (recebido: "${processo}"). ` +
        "E por ele que a CAPES localiza o processo no SIPREC/SIMEC.",
      );
    }
    if (tipo === "auxpe" && !String(p.numero_auxpe || "").trim()) {
      throw new HttpsError("invalid-argument", "AUXPE exige numero_auxpe — e a chave da prestacao no SIPREC.");
    }

    // A vigencia e regra de validacao de TODO gasto. Sem ela, `registrarDespesa`
    // nao teria contra o que conferir, entao aqui ela nao e opcional.
    const inicio = exigirData(p.vigencia?.inicio, "vigencia.inicio");
    const fim = exigirData(p.vigencia?.fim, "vigencia.fim");
    if (inicio > fim) {
      throw new HttpsError("invalid-argument", `vigencia.inicio (${inicio}) e posterior a vigencia.fim (${fim}).`);
    }

    const prazo = exigirData(p.prazo_prestacao_contas, "prazo_prestacao_contas");
    if (prazo < inicio) {
      throw new HttpsError(
        "invalid-argument",
        `prazo_prestacao_contas (${prazo}) e anterior ao inicio da vigencia (${inicio}).`,
      );
    }

    const total = valorOpcional(p.valor_total, "valor_total");

    const parcelas: Parcela[] = [];
    const vistos = new Set<number>();
    let somaParcelas = 0;
    for (const [i, item] of (p.parcelas || []).entries()) {
      const numero = Number(item?.numero);
      if (!Number.isInteger(numero) || numero <= 0) {
        throw new HttpsError("invalid-argument", `parcelas[${i}].numero deve ser inteiro positivo.`);
      }
      if (vistos.has(numero)) {
        throw new HttpsError("invalid-argument", `parcelas[${i}]: numero ${numero} repetido.`);
      }
      vistos.add(numero);
      const valor = exigirValor(item?.valor, `parcelas[${i}].valor`);
      somaParcelas += valor;
      parcelas.push({
        numero,
        valor,
        data_recebimento: item?.data_recebimento
          ? exigirData(item.data_recebimento, `parcelas[${i}].data_recebimento`) : undefined,
        liberada: item?.liberada === true,
        extrato_bancario_parcial: item?.extrato_bancario_parcial || undefined,
        relatorio_execucao: item?.relatorio_execucao || undefined,
      });
    }
    if (total !== null && parcelas.length && Math.abs(arredondar(somaParcelas) - total) > 0.01) {
      throw new HttpsError(
        "failed-precondition",
        `A soma das parcelas (${arredondar(somaParcelas)}) nao fecha com valor_total (${total}).`,
      );
    }

    const cronograma: ItemCronograma[] = [];
    const anosVistos = new Set<number>();
    for (const [i, item] of (p.cronograma_desembolso || []).entries()) {
      const ex = exigirExercicio(item?.exercicio);
      if (anosVistos.has(ex)) {
        throw new HttpsError(
          "invalid-argument",
          `cronograma_desembolso[${i}]: exercicio ${ex} repetido. Um exercicio, uma linha — ` +
          "o desembolso e fechado por ano.",
        );
      }
      anosVistos.add(ex);
      if (ex < anoDe(inicio) || ex > anoDe(fim)) {
        throw new HttpsError(
          "invalid-argument",
          `cronograma_desembolso[${i}]: exercicio ${ex} esta fora da vigencia (${inicio} a ${fim}).`,
        );
      }
      cronograma.push({
        exercicio: ex,
        valor: exigirValor(item?.valor, `cronograma_desembolso[${i}].valor`),
        quantidade_dias: typeof item?.quantidade_dias === "number" ? item.quantidade_dias : undefined,
      });
    }

    const id = slug(processo) || slug(p.numero_auxpe);
    const ref = refRede(rede).collection("repasses").doc(id);

    const dados: Record<string, unknown> = {
      tipo_instrumento: tipo,
      numero_processo: processo,
      numero_auxpe: String(p.numero_auxpe || "").trim() || null,
      ies: String(p.ies || "").trim() || null,
      projeto_id: String(p.projeto_id || "").trim() || null,
      fonte: p.fonte ? exigirUmDe(p.fonte, FONTES, "fonte") : "capes",
      valor_total: total,
      vigencia: { inicio, fim },
      // SCHEMA declara timestamp para este campo (e so para este); a vigencia
      // continua string 'AAAA-MM-DD' porque e comparada lexicograficamente na
      // validacao de cada despesa.
      prazo_prestacao_contas: Timestamp.fromDate(new Date(`${prazo}T00:00:00Z`)),
      prazo_prestacao_contas_data: prazo,
      parcelas,
      cronograma_desembolso: cronograma,
      situacao: String(p.situacao || "").trim() || "em_execucao",
      anexos_formalizacao: p.anexos_formalizacao || [],
      atualizado_em: FieldValue.serverTimestamp(),
      atualizado_por: ator.uid,
    };

    const criado = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) {
        tx.set(ref, {
          ...dados,
          criado_em: FieldValue.serverTimestamp(),
          criado_por: ator.uid,
          historico: [evento("repasse_registrado", ator, `${tipo} ${processo} · ${inicio} a ${fim}`)],
        });
        return true;
      }
      const antes = snap.data() as Record<string, unknown>;
      const vigAntes = (antes.vigencia || {}) as { inicio?: string; fim?: string };
      const mudouVigencia = vigAntes.inicio !== inicio || vigAntes.fim !== fim;
      if (mudouVigencia && !String(p.motivo || "").trim()) {
        // Encolher a vigencia pode deixar despesas ja lancadas fora dela.
        // Nao bloqueia (prorrogacao e aditivo existem), mas exige motivo.
        throw new HttpsError(
          "failed-precondition",
          `A vigencia mudaria de (${vigAntes.inicio} a ${vigAntes.fim}) para (${inicio} a ${fim}). ` +
          "Reenvie com `motivo`: despesas ja lancadas podem ficar fora da nova janela.",
        );
      }
      tx.set(ref, {
        ...dados,
        historico: FieldValue.arrayUnion(evento(
          "repasse_atualizado",
          ator,
          (mudouVigencia ? `vigencia: ${vigAntes.inicio}..${vigAntes.fim} -> ${inicio}..${fim}` : "dados atualizados") +
            (p.motivo ? ` — ${String(p.motivo).trim()}` : ""),
          { valores_anteriores: { vigencia: vigAntes, valor_total: antes.valor_total ?? null } },
        )),
      }, { merge: true });
      return false;
    });

    let foraDaVigencia = 0;
    if (!criado) {
      // Aviso, nao erro: quem alterou a vigencia precisa saber quantos
      // lancamentos ficaram orfaos para corrigi-los ou justifica-los.
      const fora = await refRede(rede).collection("despesas")
        .where("repasse_id", "==", id).get();
      foraDaVigencia = fora.docs.filter((d) => {
        const dt = String(d.data().data_despesa || "");
        return dt && (dt < inicio || dt > fim);
      }).length;
    }

    return { ok: true, rede, repasse_id: id, criado, vigencia: { inicio, fim }, despesas_fora_da_vigencia: foraDaVigencia };
  },
);

/* ══════════════════════════════════════════════════════════════════
 * registrarDespesa
 * ══════════════════════════════════════════════════════════════════ */

interface Favorecido {
  tipo_documento: string;
  documento: string;
  nome: string;
}

interface PayloadDespesa {
  rede: string;
  repasse_id: string;
  orcamento_id?: string;
  // Alternativa ao orcamento_id: a chave da linha, para o chamador que nao
  // quer montar o id.
  exercicio?: number;
  fonte?: string;
  nivel?: string;
  rubrica?: string;
  escopo?: string;
  nome?: string;
  ies?: string;

  valor: number;
  data_despesa: string;
  favorecido: Favorecido;
  numero_comprovante: string;
  forma_pagamento: string;
  tipo_despesa: string;
  subtipo_despesa?: string;
  natureza_despesa?: string;
  descricao?: string;
  comprovante_despesa?: { arquivo: string; formato?: string };
  comprovante_viagem?: { arquivo: string; tipo?: string };
  pesquisa_preco?: { exigida?: boolean; arquivo?: string; justificativa?: string };
  declaracao_ausencia_parentesco?: boolean;
  projeto_id?: string;
  pedido_id?: string;
  sequencia?: number | string;

  justificativa_exercicio?: string;
  permitir_estouro?: boolean;
  justificativa_estouro?: string;
}

const TIPOS_DOC_FAVORECIDO = ["cpf", "cnpj", "passaporte", "outro"];

/**
 * Pendencias que NAO impedem o lancamento de existir.
 *
 * O SIPREC nao recusa esses casos: marca em vermelho e trava a finalizacao da
 * prestacao. Copiamos o comportamento de proposito — recusar o lancamento faria
 * o gasto, que existe no mundo, sumir do sistema e reaparecer numa planilha.
 */
function apurarPendencias(d: {
  valor: number;
  subtipo_despesa: string;
  tipo_despesa: string;
  comprovante_viagem?: { arquivo?: string } | null;
  pesquisa_preco?: { arquivo?: string; justificativa?: string } | null;
  favorecido: Favorecido;
  declaracao_ausencia_parentesco?: boolean;
}): string[] {
  const pend: string[] = [];
  const subtipo = slug(d.subtipo_despesa);

  if (d.valor > LIMITE_PESQUISA_PRECO && subtipo !== "diarias"
      && !d.pesquisa_preco?.arquivo && !d.pesquisa_preco?.justificativa) {
    pend.push(`pesquisa_preco: acima de R$ ${LIMITE_PESQUISA_PRECO} exige documento ou justificativa`);
  }
  if (subtipo === "passagem" && !d.comprovante_viagem?.arquivo) {
    pend.push("comprovante_viagem: passagem exige cartao de embarque ou bilhete");
  }
  if (d.favorecido.tipo_documento === "cpf" && d.declaracao_ausencia_parentesco !== true) {
    pend.push("declaracao_ausencia_parentesco: pessoa fisica exige a declaracao de ausencia de parentesco");
  }
  return pend;
}

export const registrarDespesa = onCall<PayloadDespesa>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const p = request.data || ({} as PayloadDespesa);
    const { rede, ator } = await prepararContexto(p.rede, request.auth);

    /* ── 1. campos e vocabulario ── */
    const valor = exigirValor(p.valor, "valor");
    const dataDespesa = exigirData(p.data_despesa, "data_despesa");
    const exercicio = exigirExercicio(p.exercicio ?? anoDe(dataDespesa));
    const tipoDespesa = exigirUmDe(p.tipo_despesa, TIPOS_DESPESA, "tipo_despesa");
    const formaPagamento = exigirUmDe(p.forma_pagamento, FORMAS_PAGAMENTO, "forma_pagamento");
    const numeroComprovante = exigirTexto(p.numero_comprovante, "numero_comprovante");

    const favorecido: Favorecido = {
      tipo_documento: exigirUmDe(p.favorecido?.tipo_documento, TIPOS_DOC_FAVORECIDO, "favorecido.tipo_documento"),
      documento: exigirTexto(p.favorecido?.documento, "favorecido.documento"),
      nome: exigirTexto(p.favorecido?.nome, "favorecido.nome"),
    };

    // O comprovante e condicao de existencia do lancamento, nao pendencia:
    // sem ele nao ha o que prestar contas, e o original tem guarda legal.
    const arquivoComprovante = String(p.comprovante_despesa?.arquivo || "").trim();
    if (!arquivoComprovante) {
      throw new HttpsError(
        "invalid-argument",
        "comprovante_despesa.arquivo e obrigatorio: sem o PDF do comprovante o lancamento nao existe.",
      );
    }

    /* ── 2. exercicio x data: remanejamento entre exercicios e vedado ── */
    const anoGasto = anoDe(dataDespesa);
    const exercicioDivergente = exercicio !== anoGasto;
    if (exercicioDivergente && !String(p.justificativa_exercicio || "").trim()) {
      throw new HttpsError(
        "failed-precondition",
        `A despesa e de ${dataDespesa} mas foi enviada no exercicio ${exercicio}. ` +
        "Remanejamento entre exercicios e vedado. Se o caso e legitimo (resto a pagar, " +
        "competencia do ano anterior), reenvie com `justificativa_exercicio` — ela fica " +
        "na trilha e o lancamento sai marcado.",
      );
    }

    /* ── 3. vigencia do repasse: recusa dura, sem override ── */
    const repasseId = exigirTexto(p.repasse_id, "repasse_id");
    const repasseSnap = await refRede(rede).collection("repasses").doc(repasseId).get();
    if (!repasseSnap.exists) {
      throw new HttpsError("not-found", `Repasse "${repasseId}" nao existe nesta rede. Registre o instrumento antes do gasto.`);
    }
    const repasse = repasseSnap.data() as { vigencia?: { inicio?: string; fim?: string }; tipo_instrumento?: string };
    const vi = String(repasse.vigencia?.inicio || "");
    const vf = String(repasse.vigencia?.fim || "");
    if (!vi || !vf) {
      throw new HttpsError("failed-precondition", `O repasse "${repasseId}" esta sem vigencia. Corrija o instrumento antes de lancar gasto nele.`);
    }
    if (dataDespesa < vi || dataDespesa > vf) {
      // Nao ha override para esta: a CAPES nao ressarce despesa fora da
      // vigencia, ponto. Aceitar aqui seria produzir um numero que a
      // prestacao de contas vai devolver.
      throw new HttpsError(
        "failed-precondition",
        `Despesa de ${dataDespesa} esta fora da vigencia do repasse ${repasseId} (${vi} a ${vf}). ` +
        "Gasto fora da vigencia nao e ressarcivel e nao entra na execucao.",
      );
    }

    /* ── 4. natureza vedada (item 13.5) ── */
    const fonte = p.fonte ? exigirUmDe(p.fonte, FONTES, "fonte") : "capes";
    if (tipoDespesa === "capital" && fonte === "capes") {
      throw new HttpsError(
        "failed-precondition",
        "Material permanente (capital) nao e financiavel com recurso CAPES (item 13.5). " +
        "Se o gasto correu por contrapartida ou FAP, informe a `fonte` correspondente.",
      );
    }

    /* ── 5. linha orcamentaria ── */
    const orcamentoId = String(p.orcamento_id || "").trim() || chaveOrcamento({
      exercicio,
      fonte,
      nivel: exigirUmDe(p.nivel, NIVEIS, "nivel"),
      rubrica: exigirUmDe(p.rubrica, RUBRICAS, "rubrica"),
      escopo: exigirUmDe(p.escopo, ESCOPOS, "escopo"),
      nome: exigirTexto(p.nome, "nome (tema ou sigla da IES)"),
      // Sem ela o gasto de um tema dividido entre duas IES procura a linha no
      // id sem sufixo, que nao existe mais desde que a tela passou a cadastrar
      // o cruzamento — e o lancamento morria em "Nao existe linha
      // orcamentaria" com a linha ali, a um segmento de distancia.
      ies: String(p.ies || "").trim() || undefined,
    });

    const pendencias = apurarPendencias({
      valor,
      subtipo_despesa: String(p.subtipo_despesa || ""),
      tipo_despesa: tipoDespesa,
      comprovante_viagem: p.comprovante_viagem,
      pesquisa_preco: p.pesquisa_preco,
      favorecido,
      declaracao_ausencia_parentesco: p.declaracao_ausencia_parentesco,
    });

    const id = idDespesa(numeroComprovante, favorecido.documento, p.sequencia);
    const despesaRef = refRede(rede).collection("despesas").doc(id);
    const orcRef = refRede(rede).collection("orcamento").doc(orcamentoId);

    /* ── 6. saldo + gravacao, na mesma transacao ── */
    const resultado = await db.runTransaction(async (tx) => {
      const orcSnap = await tx.get(orcRef);
      if (!orcSnap.exists) {
        throw new HttpsError(
          "failed-precondition",
          `Nao existe linha orcamentaria "${orcamentoId}" (exercicio ${exercicio}). ` +
          "Registre a dotacao antes do gasto: criar dotacao como efeito colateral de gastar " +
          "e o jeito classico de um controle deixar de controlar.",
        );
      }
      const orc = orcSnap.data() as Record<string, unknown>;
      if (orc.ativa === false) {
        throw new HttpsError("failed-precondition", `A linha orcamentaria "${orcamentoId}" esta inativa.`);
      }

      const jaGravada = await tx.get(despesaRef);
      if (jaGravada.exists) {
        throw new HttpsError(
          "already-exists",
          `Ja existe lancamento com o comprovante "${numeroComprovante}" para o favorecido ` +
          `${favorecido.documento} (id ${id}). Use corrigirLancamento, ou informe \`sequencia\` ` +
          "se a nota realmente foi rateada em mais de um lancamento.",
        );
      }

      // Le a colecao inteira da linha DENTRO da transacao: o saldo e a soma
      // dos lancamentos, nao um contador guardado que pode ter derrapado.
      const irmas = await tx.get(
        refRede(rede).collection("despesas").where("orcamento_id", "==", orcamentoId),
      );
      const atual = somarExecucao(irmas.docs.map((d) => d.data() as DespesaCalculavel));

      const aprovado = Number(orc.aprovado) || 0;
      const depois = arredondar(atual.executado + valorAssinado({ valor, tipo_despesa: tipoDespesa }));
      const estoura = depois > aprovado;

      if (estoura && p.permitir_estouro !== true) {
        throw new HttpsError(
          "failed-precondition",
          `Saldo insuficiente na rubrica "${orc.rubrica}" do exercicio ${exercicio}: ` +
          `aprovado ${aprovado}, executado ${atual.executado}, este lancamento ${valor}, ` +
          `resultado ${depois}. Recusado. Se o gasto realmente ocorreu, reenvie com ` +
          "`permitir_estouro: true` e `justificativa_estouro` — ele entra marcado e a linha " +
          "aparece como estourada.",
        );
      }
      if (estoura && !String(p.justificativa_estouro || "").trim()) {
        throw new HttpsError(
          "invalid-argument",
          "permitir_estouro exige justificativa_estouro. O estouro fica na trilha com o nome de quem autorizou.",
        );
      }

      tx.create(despesaRef, {
        rede,
        orcamento_id: orcamentoId,
        repasse_id: repasseId,
        exercicio,
        fonte,
        rubrica: orc.rubrica ?? null,
        nivel: orc.nivel ?? null,
        escopo: orc.escopo ?? null,
        nome: orc.nome ?? null,

        valor,
        data_despesa: dataDespesa,
        tipo_despesa: tipoDespesa,
        subtipo_despesa: String(p.subtipo_despesa || "").trim() || null,
        natureza_despesa: p.natureza_despesa
          ? exigirUmDe(p.natureza_despesa, NATUREZAS, "natureza_despesa") : null,
        forma_pagamento: formaPagamento,
        numero_comprovante: numeroComprovante,
        favorecido,
        // Denormalizado para consulta: `favorecido.documento` aninhado nao
        // serve de filtro composto sem indice dedicado.
        favorecido_documento: favorecido.documento,
        descricao: String(p.descricao || "").trim() || null,

        comprovante_despesa: { arquivo: arquivoComprovante, formato: p.comprovante_despesa?.formato || "pdf" },
        comprovante_viagem: p.comprovante_viagem || null,
        pesquisa_preco: p.pesquisa_preco || null,
        declaracao_ausencia_parentesco: p.declaracao_ausencia_parentesco === true,

        projeto_id: String(p.projeto_id || "").trim() || null,
        // Chave de juncao com `pedidos`. Ver pendencias: hoje nenhum caminho
        // grava isso, e sem ela o pedido aprovado e a despesa realizada nao se
        // encontram.
        pedido_id: String(p.pedido_id || "").trim() || null,

        cancelada: false,
        estoura_saldo: estoura,
        justificativa_estouro: estoura ? String(p.justificativa_estouro).trim() : null,
        exercicio_divergente: exercicioDivergente,
        justificativa_exercicio: exercicioDivergente ? String(p.justificativa_exercicio).trim() : null,

        analise: {
          status: pendencias.length ? "pendente" : "aprovado",
          justificativa_rejeicao: null,
          lancamento_origem_id: null,
        },
        pendencias,

        origem: "callable",
        criado_em: FieldValue.serverTimestamp(),
        criado_por: ator.uid,
        criado_por_nome: ator.nome,
        historico: [evento(
          "despesa_registrada",
          ator,
          `${valor} · ${dataDespesa} · ${favorecido.nome}` + (estoura ? " · ESTOURO AUTORIZADO" : ""),
        )],
      });

      // Escrita deliberada na linha orcamentaria DENTRO da transacao.
      // Nao e o executado (esse e do trigger): e um ponto de contencao. Duas
      // despesas simultaneas leriam o mesmo saldo e as duas passariam na
      // checagem, porque a leitura de query nao tranca documentos que ainda
      // nao existem. Ambas escrevendo neste contador, a segunda transacao
      // conflita e refaz a conta com o lancamento da primeira ja visivel.
      tx.update(orcRef, {
        lancamentos_seq: FieldValue.increment(1),
        ultimo_lancamento_em: FieldValue.serverTimestamp(),
      });

      return { executado_antes: atual.executado, executado_previsto: depois, aprovado, estoura };
    });

    return {
      ok: true,
      rede,
      despesa_id: id,
      orcamento_id: orcamentoId,
      valor,
      estoura_saldo: resultado.estoura,
      saldo_previsto: arredondar(resultado.aprovado - resultado.executado_previsto),
      pendencias,
      // O `executado` definitivo e escrito por onDespesaEscrita logo apos o
      // commit. O numero aqui e o previsto pela transacao.
      executado_previsto: resultado.executado_previsto,
    };
  },
);

/* ══════════════════════════════════════════════════════════════════
 * corrigirLancamento
 * ══════════════════════════════════════════════════════════════════ */

/**
 * Campos corrigiveis por colecao.
 *
 * O que esta FORA da lista esta fora por motivo, nao por esquecimento:
 *   orcamento  exercicio/fonte/nivel/rubrica/escopo/nome compoem o id — mudar
 *              qualquer um e criar outra linha, e no caso do exercicio seria
 *              remanejamento, que e vedado. `executado` e derivado.
 *   despesas   numero_comprovante e favorecido.documento compoem o id; trocar
 *              um deles e outro lancamento (cancele este e registre o certo).
 */
const CORRIGIVEIS: Record<string, string[]> = {
  orcamento: [
    "aprovado", "solicitado", "valor_empenhado", "data_empenho", "coordenador",
    "papel", "ordem", "ies_tema", "projeto_id", "instrumento_repasse",
    "numero_instrumento", "missao_parametros", "natureza_despesa", "ativa",
  ],
  repasses: [
    "vigencia", "prazo_prestacao_contas", "parcelas", "cronograma_desembolso",
    "situacao", "valor_total", "numero_auxpe", "anexos_formalizacao",
    "rendimentos_aplicacao", "prorrogacao", "diligencias",
    "declaracao_veracidade", "cartao_pesquisa", "ies", "projeto_id",
  ],
  despesas: [
    "valor", "data_despesa", "descricao", "subtipo_despesa", "tipo_despesa",
    "forma_pagamento", "natureza_despesa", "comprovante_despesa",
    "comprovante_viagem", "pesquisa_preco", "declaracao_ausencia_parentesco",
    "analise", "pedido_id", "projeto_id", "repasse_id", "orcamento_id",
    "favorecido",
  ],
};

interface PayloadCorrecao {
  rede: string;
  colecao: string;
  id: string;
  campos?: Record<string, unknown>;
  cancelar?: boolean;
  motivo: string;
  permitir_estouro?: boolean;
}

export const corrigirLancamento = onCall<PayloadCorrecao>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const p = request.data || ({} as PayloadCorrecao);
    const { rede, ator } = await prepararContexto(p.rede, request.auth);

    const colecao = exigirUmDe(p.colecao, Object.keys(CORRIGIVEIS), "colecao");
    const id = exigirTexto(p.id, "id");
    const motivo = exigirTexto(p.motivo, "motivo");
    if (motivo.length < 5) {
      throw new HttpsError("invalid-argument", "motivo precisa dizer alguma coisa — ele e a defesa em auditoria.");
    }

    const campos = p.campos || {};
    const proibidos = Object.keys(campos).filter((c) => !CORRIGIVEIS[colecao].includes(c));
    if (proibidos.length) {
      throw new HttpsError(
        "invalid-argument",
        `Campo(s) nao corrigivel(is) em ${colecao}: ${proibidos.join(", ")}. ` +
        `Corrigiveis: ${CORRIGIVEIS[colecao].join(", ")}.`,
      );
    }
    if (!Object.keys(campos).length && p.cancelar !== true) {
      throw new HttpsError("invalid-argument", "Informe `campos` a corrigir ou `cancelar: true`.");
    }
    if (p.cancelar === true && colecao !== "despesas") {
      throw new HttpsError(
        "invalid-argument",
        "So despesa se cancela. Linha orcamentaria se desativa (campos.ativa=false); " +
        "repasse muda de situacao (campos.situacao).",
      );
    }

    const ref = refRede(rede).collection(colecao).doc(id);

    const saida = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) throw new HttpsError("not-found", `${colecao}/${id} nao existe na rede ${rede}.`);
      const atual = snap.data() as Record<string, unknown>;

      const patch: Record<string, unknown> = {};
      const anteriores: Record<string, unknown> = {};
      const mudancas: string[] = [];

      for (const [campo, valorNovo] of Object.entries(campos)) {
        if (JSON.stringify(atual[campo] ?? null) === JSON.stringify(valorNovo ?? null)) continue;
        anteriores[campo] = atual[campo] ?? null;
        patch[campo] = valorNovo ?? null;
        mudancas.push(campo);
      }

      /* ── revalidacao: correcao passa pelas mesmas regras do lancamento ── */
      if (colecao === "despesas") {
        const valorFinal = "valor" in patch
          ? exigirValor(patch.valor, "campos.valor") : Number(atual.valor) || 0;
        if ("valor" in patch) patch.valor = valorFinal;

        const dataFinal = "data_despesa" in patch
          ? exigirData(patch.data_despesa, "campos.data_despesa") : String(atual.data_despesa || "");
        if ("data_despesa" in patch) patch.data_despesa = dataFinal;

        const repasseFinal = String(("repasse_id" in patch ? patch.repasse_id : atual.repasse_id) || "");
        const orcFinal = String(("orcamento_id" in patch ? patch.orcamento_id : atual.orcamento_id) || "");

        // Reclassificar de rubrica e legitimo; mudar de ANO nao e. O exercicio
        // esta no prefixo do id da linha, entao a checagem e uma comparacao.
        if ("orcamento_id" in patch) {
          const exAtual = String(atual.orcamento_id || "").split("__")[0];
          const exNovo = orcFinal.split("__")[0];
          if (exAtual && exNovo && exAtual !== exNovo) {
            throw new HttpsError(
              "failed-precondition",
              `A nova linha e do exercicio ${exNovo} e a atual e de ${exAtual}. ` +
              "Remanejamento entre exercicios e vedado — cancele o lancamento e registre no ano correto.",
            );
          }
        }

        if (p.cancelar !== true && repasseFinal) {
          const rSnap = await tx.get(refRede(rede).collection("repasses").doc(repasseFinal));
          const vig = (rSnap.data()?.vigencia || {}) as { inicio?: string; fim?: string };
          if (vig.inicio && vig.fim && (dataFinal < vig.inicio || dataFinal > vig.fim)) {
            throw new HttpsError(
              "failed-precondition",
              `A data corrigida (${dataFinal}) fica fora da vigencia do repasse ${repasseFinal} (${vig.inicio} a ${vig.fim}).`,
            );
          }
        }

        // Saldo: so reconfere quando a correcao muda o que entra na conta.
        const mexeNoSaldo = "valor" in patch || "tipo_despesa" in patch
          || "orcamento_id" in patch || p.cancelar === true;
        if (mexeNoSaldo && p.cancelar !== true && orcFinal) {
          const orcSnap = await tx.get(refRede(rede).collection("orcamento").doc(orcFinal));
          if (!orcSnap.exists) {
            throw new HttpsError("failed-precondition", `Linha orcamentaria "${orcFinal}" nao existe.`);
          }
          const irmas = await tx.get(
            refRede(rede).collection("despesas").where("orcamento_id", "==", orcFinal),
          );
          const outras = irmas.docs
            .filter((d) => d.id !== id)
            .map((d) => d.data() as DespesaCalculavel);
          const tipoFinal = String(("tipo_despesa" in patch ? patch.tipo_despesa : atual.tipo_despesa) || "");
          const depois = arredondar(
            somarExecucao(outras).executado + valorAssinado({ valor: valorFinal, tipo_despesa: tipoFinal }),
          );
          const aprovado = Number(orcSnap.data()?.aprovado) || 0;
          if (depois > aprovado && p.permitir_estouro !== true) {
            throw new HttpsError(
              "failed-precondition",
              `A correcao levaria o executado a ${depois}, acima do aprovado ${aprovado}. ` +
              "Reenvie com `permitir_estouro: true` se o gasto e real.",
            );
          }
          patch.estoura_saldo = depois > aprovado;
        }
      }

      if (colecao === "repasses") {
        if ("vigencia" in patch) {
          const v = (patch.vigencia || {}) as { inicio?: string; fim?: string };
          const vi = exigirData(v.inicio, "campos.vigencia.inicio");
          const vf = exigirData(v.fim, "campos.vigencia.fim");
          if (vi > vf) throw new HttpsError("invalid-argument", `vigencia.inicio (${vi}) e posterior a vigencia.fim (${vf}).`);
          patch.vigencia = { inicio: vi, fim: vf };
        }
        // Normaliza para nao deixar o campo virar string em uma correcao e
        // Timestamp no registro — o SCHEMA declara timestamp aqui.
        if ("prazo_prestacao_contas" in patch && typeof patch.prazo_prestacao_contas === "string") {
          const d = exigirData(patch.prazo_prestacao_contas, "campos.prazo_prestacao_contas");
          patch.prazo_prestacao_contas = Timestamp.fromDate(new Date(`${d}T00:00:00Z`));
          patch.prazo_prestacao_contas_data = d;
        }
      }

      if (colecao === "orcamento" && "aprovado" in patch) {
        patch.aprovado = exigirValor(patch.aprovado, "campos.aprovado");
        const executado = Number(atual.executado) || 0;
        patch.saldo = arredondar((patch.aprovado as number) - executado);
        patch.estourada = (patch.aprovado as number) < executado;
      }

      if (p.cancelar === true) {
        if (atual.cancelada === true) return { alterado: false, mudancas: [] as string[], cancelada: true };
        patch.cancelada = true;
        patch.cancelada_em = FieldValue.serverTimestamp();
        patch.cancelada_por = ator.uid;
        patch.motivo_cancelamento = motivo;
        mudancas.push("cancelada");
      }

      if (!mudancas.length) return { alterado: false, mudancas: [] as string[], cancelada: false };

      // Nada e apagado: o valor de antes vai inteiro para dentro do evento.
      patch.historico = FieldValue.arrayUnion(evento(
        p.cancelar === true ? "lancamento_cancelado" : "lancamento_corrigido",
        ator,
        `${mudancas.join(", ")} — ${motivo}`,
        { valores_anteriores: anteriores },
      ));
      patch.atualizado_em = FieldValue.serverTimestamp();
      patch.atualizado_por = ator.uid;
      patch.corrigido_em = hoje();

      tx.set(ref, patch, { merge: true });
      return { alterado: true, mudancas, cancelada: p.cancelar === true };
    });

    return { ok: true, rede, colecao, id, ...saida };
  },
);
