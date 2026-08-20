/**
 * notificarPrazos (agendada, diaria) — varre os prazos de todas as redes e
 * avisa quem responde por eles.
 *
 * Tres fontes de prazo, que sao as que geram inadimplencia:
 *
 *   prestacao de contas  `pedidos.prazo_prestacao` e
 *                        `repasses.prazo_prestacao_contas`
 *   relatorio            `relatorios.prazo` (relatorio anual, avaliacao
 *                        intermediaria, prestacao de contas anual, ...)
 *   vigencia de repasse  `repasses.vigencia.fim` — depois dela toda despesa e
 *                        rejeitada, entao o aviso precisa chegar antes
 *
 * UM E-MAIL POR PESSOA, nao um por item. Molde:
 * `automacao/tarefas/notificador_parcerias.py`. Quem e Comite Administrativo
 * de duas redes recebe um unico resumo com as duas, ordenado do mais urgente
 * para o menos.
 *
 * QUANDO ENVIAR. Rodar todo dia e mandar tudo que esta na janela transformaria
 * o aviso em ruido diario por 60 dias seguidos. A regra tem duas pernas:
 *
 *   - resumo periodico nos dias 1, 10 e 20 (mesma cadencia do notificador de
 *     parcerias, que ja e o ritmo que a casa conhece);
 *   - fora desses dias, so quando algum item do proprio destinatario CRUZA um
 *     marco hoje (60, 30, 15, 7, 3, 1 e 0 dias, e depois 1, 7, 15 e 30 dias de
 *     atraso). Marco exato, entao cada limiar avisa uma vez so.
 *
 * O corpo sempre traz a janela inteira: quem recebeu por causa de um marco ve
 * de uma vez tudo o que esta por vencer, nao so o item que disparou.
 *
 * DEFENSIVO POR DECISAO. `relatorios` e `repasses` sao colecoes previstas no
 * SCHEMA.md que ainda nao existem no banco (nenhuma rede cadastrada). Colecao
 * inexistente no Firestore devolve consulta vazia, e cada varredura tem
 * try/catch proprio: uma colecao que ainda nao chegou nao pode derrubar o
 * aviso de prestacao de contas, que ja tem dado.
 */

import { onSchedule } from "firebase-functions/v2/scheduler";
import * as functions from "firebase-functions";
import { db } from "./lib/firebase";
import type { Papel } from "./lib/membros";
import {
  listarMembrosAtivos, enviarNotificacao, urlModulo,
  grade, paragrafo, paragrafoHtml, destaque, esc, fmtValor,
  type Destinatario, type MembroAtivo, type Mensagem,
} from "./lib/notificar";

/** Olha 60 dias para frente e 30 para tras — vencido nao some da lista. */
const JANELA_DIAS = 60;
const ATRASO_DIAS = 30;

/** Marcos que disparam envio fora dos dias de resumo. Negativo = vencido. */
const MARCOS = new Set([60, 30, 15, 7, 3, 1, 0, -1, -7, -15, -30]);

/** Dias do mes com resumo garantido. */
const DIAS_RESUMO = new Set([1, 10, 20]);

const RESPONSAVEIS_PRESTACAO: Papel[] = ["comite_administrativo"];
const RESPONSAVEIS_RELATORIO: Papel[] = ["comite_administrativo", "comite_gestor"];
const RESPONSAVEIS_REPASSE: Papel[] = ["comite_administrativo"];

// Parceria com setor nao academico tem janela PROPRIA, e mais larga.
//
// 120 dias porque o que se prepara nesse prazo nao e' um pagamento: e' a
// renovacao de um acordo, que passa por conversa com o parceiro, aprovacao
// interna e assinatura. Os 60 dias das outras fontes chegam tarde para isso.
//
// O atraso tambem e' maior. Prazo de prestacao de contas vencido vira
// inadimplencia e alguem corre atras em dias; resultado de parceria por
// registrar nao dispara nada sozinho — se sair da lista em 30 dias, sai para
// sempre, e a Rede chega ao relatorio sem o dado que o Anexo III avalia.
const PARCERIA_JANELA_DIAS = 120;
const PARCERIA_ATRASO_DIAS = 180;
const PARCERIA_MARCOS = new Set([120, 90, 60, 30, 15, 7, 1, 0, -1, -7, -30, -60, -90, -180]);

// Os dois comites. A parceria e' da Rede, nao de uma IES: quem responde por
// ela e' a governanca (Comite Gestor) e quem administra o registro e' o
// Comite Administrativo.
const RESPONSAVEIS_PARCERIA: Papel[] = ["comite_administrativo", "comite_gestor"];

// ── Formulario anual de governanca (Anexo III, dimensao 1) ───────────
//
// Quem responde: os dois comites da universidade. A pergunta e' sobre a
// ESTRUTURA da instituicao — plano estrategico publicado, unidade de relacoes
// internacionais no organograma, centro de capacitacao linguistica — e nenhum
// coordenador de tema tem como responde-la.
const RESPONSAVEIS_GOVERNANCA: Papel[] = ["comite_gestor", "comite_administrativo"];

// O prazo e' 30 de novembro do proprio ano de referencia.
//
// Perto do fim do ano, e nao no comeco, porque a pergunta e' "a instituicao tem
// isto?" e a resposta dada em janeiro envelhece dentro do mesmo ano que ela diz
// retratar. Em novembro a foto e' do ano que esta acabando, que e' o que a
// serie anual precisa para comparar 2026 com 2027.
const GOV_PRAZO_MES_DIA = "-11-30";

// Avisa 60 e 30 dias antes, no dia, e segue cobrando a cada 30 depois. O
// primeiro aviso cai em 1 de outubro: tempo de reunir organograma e ato de
// criacao, que nao se acham na vespera.
const GOV_MARCOS = new Set([60, 30, 0, -30, -60, -90]);

/** O ano cujo formulario esta em cobranca, e o prazo dele. */
export function anoEmCobranca(hoje: string): { ano: number; prazo: string } | null {
  const ano = Number(String(hoje).slice(0, 4));
  if (!Number.isFinite(ano) || ano < 2026) return null;   // ate 2025 e' diagnostico
  return { ano, prazo: ano + GOV_PRAZO_MES_DIA };
}

/**
 * Esta IES deve o formulario de governanca deste ano?
 *
 * Funcao pura e exportada porque e' A REGRA, e ela decide um e-mail que sai
 * para os dois comites de uma universidade. Enterrada no laco, so' daria para
 * exercita-la subindo emulador e mexendo no relogio.
 *
 * O ano de referencia NAO se confunde com o diagnostico: 2017 a 2025 se
 * cadastra quando se quiser, e cobrar retroativamente um formulario de 2019
 * seria cobrar o que ja' passou. So' o ano corrente entra.
 */
export function deveGovernancaDaIes(
  anos: unknown, hoje: string,
): { ano: number; prazo: string; dias: number } | null {
  const alvo = anoEmCobranca(hoje);
  if (!alvo) return null;

  const respondidos = new Set(
    (Array.isArray(anos) ? anos : [])
      .map((a) => Number(a))
      .filter((a) => Number.isFinite(a)),
  );
  if (respondidos.has(alvo.ano)) return null;   // ja' respondeu o ano

  return { ano: alvo.ano, prazo: alvo.prazo, dias: diasAte(alvo.prazo, hoje) };
}


// Parceria que nem comecou nao tem fim a preparar nem resultado a cobrar.
const PARCERIA_PROSPECCAO = "prospeccao";

/** Pedido cujo prazo de prestacao ainda corre contra o solicitante. */
const PEDIDO_PRESTACAO_ABERTA = new Set(["aprovado", "prest_pendente", "prest_pendencia"]);

/** Relatorio ainda nao entregue. */
const RELATORIO_ABERTO = new Set(["", "pendente", "com_pendencia"]);

/** Repasse ja encerrado nao gera aviso de vigencia nem de prestacao. */
const REPASSE_ENCERRADO = new Set(["concluido", "arquivado", "aprovado", "aprovado_com_ressalva"]);

const ROTULO_RELATORIO: Record<string, string> = {
  relatorio_anual: "Relatório anual",
  avaliacao_intermediaria: "Avaliação intermediária",
  avaliacao_final: "Avaliação final",
  relatorio_tecnico_parcial: "Relatório tecnico parcial",
  relatorio_tecnico_final: "Relatório tecnico final",
  prestacao_contas_anual: "Prestação de contas anual",
  prestacao_contas_final: "Prestação de contas final",
  solicitacao_avulsa: "Solicitação avulsa",
};

// ═══════════════════════════════════════════════════════════════
// Datas
// ═══════════════════════════════════════════════════════════════

/**
 * Hoje em Sao Paulo, 'AAAA-MM-DD'. A funcao roda em UTC; sem fixar o fuso, a
 * execucao das 21h de Brasilia ja seria "amanha" e o dia de resumo sairia
 * errado. 'en-CA' e o locale que formata em ISO.
 */
function hojeSP(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

/** Meio-dia UTC como ancora: imune a horario de verao e a virada de fuso. */
function ancora(iso: string): number {
  return Date.parse(`${iso}T12:00:00Z`);
}

function somarDias(iso: string, dias: number): string {
  const d = new Date(ancora(iso));
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

function diasAte(prazoIso: string, hoje: string): number {
  const a = ancora(prazoIso);
  const b = ancora(hoje);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
  return Math.round((a - b) / 86400000);
}

/**
 * Normaliza para 'AAAA-MM-DD'. O banco tem prazo como string e como timestamp.
 *
 * O timestamp e lido em UTC, NAO em Sao Paulo. Quem grava prazo como timestamp
 * (`execucaoFinanceira.registrarRepasse`) usa meia-noite UTC como marcador de
 * data; convertido para Sao Paulo isso vira 21h do dia ANTERIOR, e o prazo
 * andaria um dia para tras sozinho. Timestamp usado como data se le no fuso em
 * que foi gravado.
 */
function paraIso(v: unknown): string | null {
  if (!v) return null;
  if (typeof v === "string") {
    const m = /^\d{4}-\d{2}-\d{2}/.exec(v.trim());
    return m ? m[0] : null;
  }
  const comToDate = v as { toDate?: () => Date };
  if (typeof comToDate?.toDate !== "function") return null;
  const d = comToDate.toDate();
  return isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

function situacao(dias: number): string {
  if (dias === 0) return "vence hoje";
  if (dias > 0) return `vence em ${dias} dia${dias === 1 ? "" : "s"}`;
  const atraso = -dias;
  return `VENCIDO ha ${atraso} dia${atraso === 1 ? "" : "s"}`;
}

// ═══════════════════════════════════════════════════════════════
// Itens
// ═══════════════════════════════════════════════════════════════

type Categoria = "prestacao" | "relatorio" | "repasse" | "parceria"
  | "governanca";

const TITULO_CATEGORIA: Record<Categoria, string> = {
  prestacao: "Prestação de contas",
  relatorio: "Relatórios e entregas periodicas",
  repasse: "Vigência de repasse",
  parceria: "Parcerias com setor não academico",
  governanca: "Formulário anual de governança",
};

interface Item {
  rede: string;
  sigla: string;
  categoria: Categoria;
  tipo: string;
  identificacao: string;
  valor?: string;
  prazo: string;
  dias: number;
  gatilho: boolean;
  link: string;
  destinatarios: Destinatario[];
}

function porPapel(membros: MembroAtivo[], papeis: Papel[]): Destinatario[] {
  return membros
    .filter((m) => papeis.includes(m.papel))
    .map((m) => ({ uid: m.uid, nome: m.nome, email: m.email, papel: m.papel }));
}

/** Coordenador da area, quando o item tem dono mais especifico que o comite. */
function coordenadorDe(
  membros: MembroAtivo[],
  escopo: string,
  vinculoId: string,
): Destinatario[] {
  if (!vinculoId) return [];
  const papel: Papel | null =
    escopo === "projeto" ? "coord_projeto" : escopo === "tema" ? "coord_tema" : null;
  if (!papel) return [];

  return membros
    .filter((m) => m.papel === papel &&
      (papel === "coord_projeto" ? m.projeto_id === vinculoId : m.tema_id === vinculoId))
    .map((m) => ({ uid: m.uid, nome: m.nome, email: m.email, papel: m.papel }));
}

// ═══════════════════════════════════════════════════════════════
// Varreduras
// ═══════════════════════════════════════════════════════════════

/**
 * Prestacao de contas de pedido.
 *
 * Unica varredura com consulta por faixa: `pedidos` e a colecao que cresce.
 * `prazo_prestacao` e string 'AAAA-MM-DD', que ordena lexicograficamente igual
 * a cronologia, entao a faixa funciona sem indice composto — o status fica
 * filtrado em memoria de proposito, para nao exigir indice em cada rede nova.
 */
async function varrerPedidos(
  rede: string, sigla: string, membros: MembroAtivo[], hoje: string,
): Promise<Item[]> {
  const de = somarDias(hoje, -ATRASO_DIAS);
  const ate = somarDias(hoje, JANELA_DIAS);
  const itens: Item[] = [];

  const snap = await db.collection("redes").doc(rede).collection("pedidos")
    .where("prazo_prestacao", ">=", de)
    .where("prazo_prestacao", "<=", ate)
    .get();

  for (const doc of snap.docs) {
    const p = doc.data() as Record<string, unknown>;
    if (!PEDIDO_PRESTACAO_ABERTA.has(String(p.status || ""))) continue;

    const prazo = paraIso(p.prazo_prestacao);
    if (!prazo) continue;
    const dias = diasAte(prazo, hoje);
    if (!Number.isFinite(dias)) continue;

    const solicitante: Destinatario = {
      uid: (p.solicitante_uid as string) || (p.criadoPor as string) || null,
      nome: String(p.solicitante_nome || p.clientName || "Solicitante"),
      email: String(p.solicitante_email || p.clientContact || "").trim(),
    };

    itens.push({
      rede, sigla,
      categoria: "prestacao",
      tipo: "Prestação de contas de pedido",
      identificacao: `#${doc.id}${p.rubrica ? ` — ${String(p.rubrica)}` : ""}`,
      valor: fmtValor(p.valor),
      prazo, dias,
      gatilho: MARCOS.has(dias),
      link: urlModulo(rede, "capes-pedidos", { pedido: doc.id }),
      destinatarios: [solicitante, ...porPapel(membros, RESPONSAVEIS_PRESTACAO)],
    });
  }

  return itens;
}

/**
 * Relatorios e entregas periodicas.
 *
 * Leitura inteira da colecao, sem faixa: sao poucas entregas por ano e por
 * rede, e ler tudo dispensa consulta composta e ainda tolera `prazo` gravado
 * como timestamp por algum importador.
 */
async function varrerRelatorios(
  rede: string, sigla: string, membros: MembroAtivo[], hoje: string,
): Promise<Item[]> {
  const itens: Item[] = [];
  const snap = await db.collection("redes").doc(rede).collection("relatorios").get();

  for (const doc of snap.docs) {
    const r = doc.data() as Record<string, unknown>;
    if (r.data_envio) continue;
    if (!RELATORIO_ABERTO.has(String(r.status || ""))) continue;

    const prazo = paraIso(r.prazo);
    if (!prazo) continue;
    const dias = diasAte(prazo, hoje);
    if (!Number.isFinite(dias) || dias > JANELA_DIAS || dias < -ATRASO_DIAS) continue;

    const tipo = String(r.tipo || "");
    const escopo = String(r.escopo || "rede");
    const vinculoId = String(r.vinculo_id || "");

    itens.push({
      rede, sigla,
      categoria: "relatorio",
      tipo: ROTULO_RELATORIO[tipo] || tipo || "Entrega periodica",
      identificacao: [r.ano_referencia ? `exercicio ${String(r.ano_referencia)}` : "", escopo && escopo !== "rede" ? `${escopo} ${vinculoId}` : ""]
        .filter(Boolean).join(" — ") || doc.id,
      prazo, dias,
      gatilho: MARCOS.has(dias),
      link: urlModulo(rede, "painel"),
      destinatarios: [
        ...porPapel(membros, RESPONSAVEIS_RELATORIO),
        ...coordenadorDe(membros, escopo, vinculoId),
      ],
    });
  }

  return itens;
}

/**
 * Repasses: fim de vigencia e prazo de prestacao de contas do instrumento.
 *
 * Um repasse gera ate dois itens, com prazos e consequencias diferentes: fim
 * da vigencia derruba a possibilidade de gastar; prazo de prestacao inscreve
 * em inadimplencia. Colecao pequena (um instrumento por processo), lida
 * inteira pelo mesmo motivo de `relatorios`.
 */
async function varrerRepasses(
  rede: string, sigla: string, membros: MembroAtivo[], hoje: string,
): Promise<Item[]> {
  const itens: Item[] = [];
  const responsaveis = porPapel(membros, RESPONSAVEIS_REPASSE);
  const snap = await db.collection("redes").doc(rede).collection("repasses").get();

  for (const doc of snap.docs) {
    const r = doc.data() as Record<string, unknown>;
    const sit = String(r.situacao || "");
    if (REPASSE_ENCERRADO.has(sit)) continue;

    const vig = (r.vigencia || {}) as { fim?: unknown };
    const identificacao = String(r.numero_processo || r.numero_auxpe || doc.id);
    const link = urlModulo(rede, "painel");

    const fim = paraIso(vig.fim);
    if (fim) {
      const dias = diasAte(fim, hoje);
      if (Number.isFinite(dias) && dias <= JANELA_DIAS && dias >= -ATRASO_DIAS) {
        itens.push({
          rede, sigla,
          categoria: "repasse",
          tipo: `Fim da vigência (${String(r.tipo_instrumento || "repasse")})`,
          identificacao,
          prazo: fim, dias,
          gatilho: MARCOS.has(dias),
          link,
          destinatarios: responsaveis,
        });
      }
    }

    // `registrarRepasse` grava o mesmo prazo duas vezes: timestamp (o que o
    // SCHEMA declara) e string. A string vem primeiro por ser o valor que o
    // operador digitou, sem conversao de fuso no meio.
    const prazoPc = paraIso(r.prazo_prestacao_contas_data ?? r.prazo_prestacao_contas);
    if (prazoPc) {
      const dias = diasAte(prazoPc, hoje);
      if (Number.isFinite(dias) && dias <= JANELA_DIAS && dias >= -ATRASO_DIAS) {
        itens.push({
          rede, sigla,
          categoria: "prestacao",
          tipo: "Prestação de contas do repasse",
          identificacao,
          prazo: prazoPc, dias,
          gatilho: MARCOS.has(dias),
          link,
          destinatarios: responsaveis,
        });
      }
    }
  }

  return itens;
}

/**
 * A pendencia de UMA parceria, ou nada.
 *
 * Separada da varredura de proposito: e' aqui que moram as bordas que falham
 * caladas — 120 dias e nao 121, o dia do fim contando como terminada e nao
 * como a vencer, o resultado preenchido tirando o item da lista sozinho. Sem
 * banco no meio, isso se prova; dentro do `for` do Firestore, so' se descobre
 * quando um aviso deixa de chegar, que e' quando ninguem esta olhando.
 */
function pendenciaDaParceria(
  p: Record<string, unknown>, hoje: string,
): { tipo: string; prazo: string; dias: number } | null {
  if (String(p.situacao || "") === PARCERIA_PROSPECCAO) return null;

  const fim = paraIso(p.fim);
  if (!fim) return null;

  const dias = diasAte(fim, hoje);
  if (!Number.isFinite(dias)) return null;

  // Ainda corre: o assunto e' a renovacao, e o resultado nao se cobra.
  if (dias > 0) {
    if (dias > PARCERIA_JANELA_DIAS) return null;
    return { tipo: "Fim da parceria — preparar renovação", prazo: fim, dias };
  }

  // Terminada — inclusive HOJE, que ja' e' dia de ter o que relatar. So' entra
  // na lista enquanto faltar o resultado: preenchido, o item some sozinho, sem
  // ninguem precisar dar baixa em nada.
  if (String(p.resultado || "").trim().length > 0) return null;
  if (dias < -PARCERIA_ATRASO_DIAS) return null;
  return { tipo: "Resultado da parceria por registrar", prazo: fim, dias };
}

/**
 * Parcerias com o setor nao academico: o fim que se aproxima, e o resultado
 * que ficou por escrever.
 *
 * Sao DOIS itens da mesma data, e nunca ao mesmo tempo:
 *
 *   fim se aproxima     ate' 120 dias antes. O aviso existe para dar tempo de
 *                       preparar a renovacao, quando ela interessar — depois
 *                       do fim nao ha o que renovar, ha o que registrar.
 *
 *   resultado em falta  do dia do fim em diante, e so' enquanto o campo
 *                       estiver vazio. E' o que o Anexo III, 6.2.6, avalia:
 *                       "serao considerados os RESULTADOS dessas
 *                       colaboracoes". Preenchido, o item some da lista
 *                       sozinho, sem ninguem precisar dar baixa.
 *
 * Parceria em prospeccao fica de fora: ela nao comecou, e cobrar o resultado
 * de algo que nao aconteceu e' pedir que se invente um.
 */
async function varrerParcerias(
  rede: string, sigla: string, membros: MembroAtivo[], hoje: string,
): Promise<Item[]> {
  const itens: Item[] = [];
  const responsaveis = porPapel(membros, RESPONSAVEIS_PARCERIA);
  if (!responsaveis.length) return itens;

  const snap = await db.collection("redes").doc(rede)
    .collection("setor_nao_academico").get();

  for (const doc of snap.docs) {
    const p = doc.data() as Record<string, unknown>;
    const achado = pendenciaDaParceria(p, hoje);
    if (!achado) continue;

    itens.push({
      rede, sigla,
      categoria: "parceria",
      tipo: achado.tipo,
      identificacao: String(p.nome_organizacao || doc.id),
      prazo: achado.prazo,
      dias: achado.dias,
      gatilho: PARCERIA_MARCOS.has(achado.dias),
      link: urlModulo(rede, "dimensao/setor-nao-academico"),
      destinatarios: responsaveis,
    });
  }

  return itens;
}

/**
 * Uma pendencia por IES participante que ainda nao respondeu o ano corrente.
 *
 * Por IES, e nao uma so' pela Rede: o formulario da CAPES tem coluna "IES
 * Participante", e uma associada em dia nao paga pela que atrasou.
 */
async function varrerGovernanca(
  rede: string, sigla: string, membros: MembroAtivo[], hoje: string,
): Promise<Item[]> {
  const itens: Item[] = [];
  if (!anoEmCobranca(hoje)) return itens;

  const responsaveis = porPapel(membros, RESPONSAVEIS_GOVERNANCA);
  if (!responsaveis.length) return itens;

  const base = db.collection("redes").doc(rede);
  // `diagnostico`, e NAO `ies`.
  //
  // Erro meu, e silencioso: `redes/{rede}/ies` nao e' a lista de participantes
  // da Rede. O catalogo `ies` e' GLOBAL e publico — o SCHEMA avisa com todas as
  // letras, "nao confundir com o campo `ies` das colecoes de rede" —, e a
  // subcolecao de mesmo nome sob a rede nao existe. A varredura lia o vazio, e
  // por isso nunca cobraria o formulario de ninguem, em rede nenhuma.
  //
  // Quem guarda uma IES participante por documento e' `diagnostico`, com
  // `sigla` e `papel` ('coordenadora' | 'associada'). E' de la' que o painel
  // ja' tira a lista.
  //
  // A prova de `deveGovernancaDaIes` passava: ela afere a REGRA, que estava
  // certa, e nao de onde vem a lista. Prova de funcao pura nao alcanca a
  // consulta — e foi exatamente por essa fresta que o defeito entrou.
  const [iesSnap, govSnap] = await Promise.all([
    base.collection("diagnostico").get(),
    base.collection("governanca_ies").get(),
  ]);

  // Quais anos cada IES ja' respondeu.
  const porIes = new Map<string, number[]>();
  for (const d of govSnap.docs) {
    const g = d.data() as Record<string, unknown>;
    const nome = String(g.ies || "").trim();
    if (!nome) continue;
    const lista = porIes.get(nome) || [];
    lista.push(Number(g.ano));
    porIes.set(nome, lista);
  }

  for (const d of iesSnap.docs) {
    const ies = d.data() as Record<string, unknown>;
    const nome = String(ies.sigla || ies.nome || d.id).trim();
    if (!nome) continue;
    const achado = deveGovernancaDaIes(porIes.get(nome), hoje);
    if (!achado) continue;

    itens.push({
      rede, sigla,
      categoria: "governanca",
      tipo: `formulario de governança ${achado.ano}`,
      identificacao: nome,
      prazo: achado.prazo,
      dias: achado.dias,
      gatilho: GOV_MARCOS.has(achado.dias),
      link: urlModulo(rede, "dimensao/governanca"),
      destinatarios: responsaveis,
    });
  }

  return itens;
}

// ═══════════════════════════════════════════════════════════════
// Resumo por destinatario
// ═══════════════════════════════════════════════════════════════

interface Caixa {
  dest: Destinatario;
  itens: Item[];
}

/** Agrupa por pessoa, nao por rede: quem atua em duas redes recebe um resumo. */
function agrupar(itens: Item[]): Map<string, Caixa> {
  const caixas = new Map<string, Caixa>();

  for (const item of itens) {
    for (const d of item.destinatarios) {
      const chave = d.uid ? `uid:${d.uid}` : d.email ? `email:${d.email.toLowerCase()}` : "";
      if (!chave) continue;

      const caixa = caixas.get(chave);
      if (caixa) {
        // O mesmo item pode chegar por dois caminhos (solicitante que tambem e
        // do comite); uma linha por item, nao duas.
        if (!caixa.itens.includes(item)) caixa.itens.push(item);
      } else {
        caixas.set(chave, { dest: d, itens: [item] });
      }
    }
  }

  return caixas;
}

function montarMensagem(itens: Item[], multiRede: boolean): Mensagem {
  const vencidos = itens.filter((i) => i.dias < 0).length;
  const total = itens.length;

  const secoes = (["prestacao", "relatorio", "repasse", "parceria"] as Categoria[])
    .map((cat) => {
      const doGrupo = itens.filter((i) => i.categoria === cat);
      if (!doGrupo.length) return "";

      const cabecalho = multiRede
        ? ["Rede", "Item", "Identificação", "Prazo", "Situação"]
        : ["Item", "Identificação", "Prazo", "Situação"];

      const linhas = doGrupo.map((i) => {
        const base = [i.tipo, i.identificacao, i.prazo.split("-").reverse().join("/"), situacao(i.dias)];
        return multiRede ? [i.sigla, ...base] : base;
      });

      return `<p style="font-size:14px;color:#333;margin:18px 0 4px;"><strong>${esc(TITULO_CATEGORIA[cat])}</strong></p>`
        + grade(cabecalho, linhas);
    }).join("");

  const abertura = paragrafo(
    "Segue o resumo dos prazos sob sua responsabilidade no CAPES-Global, para acompanhamento e providencias.",
  );

  const alertaVencidos = vencidos
    ? destaque(
      `${vencidos} item(ns) com prazo VENCIDO`,
      paragrafo(
        "Prazo vencido de prestação de contas caracteriza inadimplência, impede o recebimento de novos recursos e pode gerar Tomada de Contas Especial.",
      ),
      "alerta",
    )
    : "";

  // A janela nao e' uma so' desde que as parcerias entraram: prazo financeiro
  // olha 60 dias a' frente, parceria olha 120. Dizer "janela de 60 dias" num
  // resumo que traz um fim de parceria a 90 seria o proprio texto desmentindo
  // a tabela logo acima dele.
  const temParceria = itens.some((i) => i.categoria === "parceria");
  const fecho = paragrafoHtml(
    `Total: <strong>${total}</strong> item(ns) na janela de ${JANELA_DIAS} dias`
    + (temParceria ? `, e de ${PARCERIA_JANELA_DIAS} dias para parcerias` : "")
    + ".",
  );

  const rodape = paragrafo(
    "Mensagem automática: resumo nos dias 1, 10 e 20 de cada mês e sempre que um prazo cruza um marco de alerta.",
  );

  return {
    tipo: "prazos_a_vencer",
    titulo: "Prazos a vencer no CAPES-Global",
    assunto: vencidos
      ? `Prazos CAPES-Global: ${total} item(ns), ${vencidos} vencido(s)`
      : `Prazos CAPES-Global: ${total} item(ns) a vencer`,
    resumo: vencidos
      ? `${total} prazo(s) na janela, ${vencidos} já vencido(s).`
      : `${total} prazo(s) a vencer nos proximos ${JANELA_DIAS} dias.`,
    corpoHtml: abertura + alertaVencidos + secoes + fecho + rodape,
    link: itens[0].link,
    meta: { total, vencidos },
  };
}

// ═══════════════════════════════════════════════════════════════
// Funcao agendada
// ═══════════════════════════════════════════════════════════════

/**
 * Trava de execucao do dia. `create` falha com ALREADY_EXISTS se o documento
 * ja existe, entao a trava e atomica sem transacao. Serve para o caso de o
 * Cloud Scheduler reentregar a execucao: reenviar o resumo inteiro para todo
 * mundo e o tipo de erro que faz o destinatario criar filtro para o remetente.
 */
async function travarExecucao(hoje: string): Promise<boolean> {
  const ref = db.collection("plataforma_execucoes").doc(`notificarPrazos_${hoje}`);
  try {
    await ref.create({ tarefa: "notificarPrazos", dia: hoje, em: new Date() });
    return true;
  } catch (err) {
    const codigo = (err as { code?: number | string })?.code;
    if (codigo === 6 || codigo === "already-exists") return false;
    throw err;
  }
}

export const notificarPrazos = onSchedule(
  {
    schedule: "0 7 * * *",
    timeZone: "America/Sao_Paulo",
    region: "us-central1",
    memory: "512MiB",
    timeoutSeconds: 540,
  },
  async () => {
    const hoje = hojeSP();
    const diaDoMes = Number(hoje.slice(8, 10));
    const diaDeResumo = DIAS_RESUMO.has(diaDoMes);

    if (!(await travarExecucao(hoje))) {
      functions.logger.info(`[notificarPrazos] ${hoje} já processado, nada a fazer`);
      return;
    }

    const redes = await db.collection("redes").where("ativa", "==", true).get();
    if (redes.empty) {
      functions.logger.info("[notificarPrazos] nenhuma rede ativa");
      return;
    }

    const todos: Item[] = [];

    for (const redeDoc of redes.docs) {
      const rede = redeDoc.id;
      const sigla = String(redeDoc.data()?.sigla || rede.toUpperCase());

      let membros: MembroAtivo[] = [];
      try {
        membros = await listarMembrosAtivos(rede);
      } catch (err) {
        functions.logger.error(`[notificarPrazos] rede=${rede} falha ao ler membros:`, err);
        continue;
      }

      // Uma varredura que ainda nao tem colecao (ou que quebra) nao pode levar
      // as outras junto. O `.catch` e ligado na hora de criar a promessa, nao
      // na hora de esperar por ela: as tres correm em paralelo, e uma falha
      // que chegasse antes do `await` seria unhandled rejection — o que no
      // Node 22 derruba a execucao inteira.
      const guardar = (nome: string, p: Promise<Item[]>): Promise<Item[]> =>
        p.catch((err) => {
          functions.logger.error(`[notificarPrazos] rede=${rede} varredura=${nome} falhou:`, err);
          return [];
        });

      const varreduras = [
        guardar("pedidos", varrerPedidos(rede, sigla, membros, hoje)),
        guardar("relatorios", varrerRelatorios(rede, sigla, membros, hoje)),
        guardar("repasses", varrerRepasses(rede, sigla, membros, hoje)),
        guardar("parcerias", varrerParcerias(rede, sigla, membros, hoje)),
        guardar("governanca", varrerGovernanca(rede, sigla, membros, hoje)),
      ];

      for (const promessa of varreduras) {
        todos.push(...(await promessa));
      }
    }

    if (!todos.length) {
      functions.logger.info(`[notificarPrazos] ${hoje}: nenhum prazo na janela`);
      return;
    }

    const caixas = agrupar(todos);
    let enviados = 0;

    for (const caixa of caixas.values()) {
      const temGatilho = caixa.itens.some((i) => i.gatilho);
      if (!diaDeResumo && !temGatilho) continue;

      caixa.itens.sort((a, b) => a.dias - b.dias);
      const multiRede = new Set(caixa.itens.map((i) => i.rede)).size > 1;
      const msg = montarMensagem(caixa.itens, multiRede);

      // A rede do item mais urgente e a que identifica a notificacao in-app.
      await enviarNotificacao(caixa.itens[0].rede, [caixa.dest], msg);
      enviados++;
    }

    functions.logger.info(
      `[notificarPrazos] ${hoje}: itens=${todos.length} caixas=${caixas.size} resumos=${enviados} diaDeResumo=${diaDeResumo}`,
    );
  },
);
