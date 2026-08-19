/**
 * fluxoDoPedido.ts — o que o pedido produz no resto do sistema.
 *
 * Duas coisas nascem do pedido, e nenhuma delas podia nascer no cliente:
 *
 *   1. A FICHA DO BENEFICIÁRIO. Quem pede informa nome, e-mail e vínculo — o
 *      básico que ele sabe. `beneficiarios` é faixa restrita (dado pessoal,
 *      parte dele sensível pela LGPD): coordenador não lê nem escreve ali, e
 *      não deve mesmo. Escrever pelo servidor mantém a restrição de leitura
 *      de pé e ainda assim deixa a pessoa entrar no sistema pela porta que
 *      existe — que é o pedido.
 *
 *   2. A DESPESA. Todo gasto sai de um pedido, e por isso a tela de Orçamento
 *      não aceita lançamento avulso. A despesa nasce quando o Comitê
 *      Administrativo aprova: antes disso não há gasto autorizado, e depois
 *      dela a execução tem contra o que fechar.
 *
 * Por que gatilho e não callable: aprovar é um `update` na tela de Pedidos,
 * que já existe e funciona. Exigir que ela chame uma rotina nova para o
 * efeito acontecer criaria dois caminhos de aprovação — e o dia em que
 * alguém aprovasse por outro caminho, a despesa não nasceria.
 *
 * Idempotência é o cuidado central: gatilho roda de novo em reentrega, e
 * despesa duplicada é dinheiro contado duas vezes. O id da despesa é derivado
 * do id do pedido, e a escrita confere antes se já existe.
 */

import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { REGIAO_GATILHO } from "./lib/regiao";
import { FieldValue } from "firebase-admin/firestore";
import * as functions from "firebase-functions";
import { db } from "./lib/firebase";

/** Estados em que o pedido está aprovado — a despesa nasce em qualquer um. */
const APROVADO = new Set([
  "aprovado", "em_execucao", "executado",
  "prest_pendente", "prest_em_analise", "prest_pendencia", "prest_aprovada",
]);

/** Id de documento a partir do e-mail. Mesmo e-mail, mesma ficha. */
function idDoEmail(email: string): string {
  return email.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 120);
}

/** Dias entre o fim do uso e a entrega da prestacao de contas. */
const DIAS_PARA_PRESTAR = 5;

/**
 * 'AAAA-MM-DD' + n meses, preservando o fim de mes.
 *
 * Espelha `somarMeses` de orcamento.js. Somar 1 mes a 31/01 daria 03/03 com
 * `Date` puro, porque fevereiro nao tem 31 — aqui o dia e' aparado para o
 * ultimo do mes de destino, que e' o que "bolsa de 1 mes" significa.
 */
function somarMeses(iso: string, n: number): string {
  const [a, m, d] = iso.split("-").map(Number);
  const alvo = new Date(Date.UTC(a, m - 1 + n, 1));
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  const dia = String(Math.min(d, ultimo)).padStart(2, "0");
  return `${alvo.getUTCFullYear()}-${String(alvo.getUTCMonth() + 1).padStart(2, "0")}-${dia}`;
}

/** 'AAAA-MM-DD' + n dias. Aritmetica em UTC: fuso nao troca o dia da virada. */
function somarDias(iso: string, n: number): string {
  const [a, m, d] = iso.split("-").map(Number);
  const t = new Date(Date.UTC(a, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

/**
 * Quando termina o uso do dinheiro deste pedido. `null` quando nao da' para
 * saber.
 *
 * Mesma leitura de `periodoDeUso` (orcamento.js), com uma diferenca deliberada:
 * la o exercicio inteiro serve de aproximacao para o funil, marcada como
 * `exato: false`. Aqui NAO serve. Um prazo e' uma data que se cobra de alguem;
 * derivar "31 de dezembro" de um pedido que nunca declarou data de missao seria
 * inventar a obrigacao e depois cobra-la por e-mail.
 *
 * Dos 84 itens do catalogo, 20 coletam data. Os outros 64 ficam sem prazo — e
 * sem prazo e' melhor que com prazo falso.
 */
function fimDoUso(p: Record<string, unknown>): string | null {
  const iso = (v: unknown) =>
    typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;

  const volta = iso(p.data_volta);
  if (iso(p.data_ida) && volta) return volta;

  const inicio = iso(p.data_inicio);
  const meses = Number(p.meses);
  if (inicio && Number.isFinite(meses) && meses > 0) {
    return somarMeses(inicio, meses);
  }
  return null;
}

export const fluxoDoPedido = onDocumentWritten(
  { region: REGIAO_GATILHO, document: "redes/{rede}/pedidos/{pedidoId}" },
  async (event) => {
    const rede = event.params.rede as string;
    const pedidoId = event.params.pedidoId as string;
    const antes = event.data?.before?.data();
    const depois = event.data?.after?.data();
    if (!depois) return;                       // apagado: nada a produzir

    const base = db.collection("redes").doc(rede);

    // ── 1. Ficha do beneficiário ────────────────────────────────────────
    const nome = String(depois.beneficiario || "").trim();
    const email = String(depois.beneficiario_email || "").trim().toLowerCase();
    if (nome && email && !depois.beneficiario_id) {
      const benefId = idDoEmail(email);
      try {
        // `merge`: se a pessoa já está no sistema, o pedido não apaga o que
        // ela mesma preencheu depois. Só acrescenta o que faltava.
        await base.collection("beneficiarios").doc(benefId).set({
          nome,
          email,
          vinculo: depois.beneficiario_vinculo || null,
          ies: depois.ies || null,
          tema: depois.tema || null,
          projeto_id: depois.projeto_id || null,
          // O ENVELOPE do orcamento — comite_gestor | tema | projeto.
          //
          // Vem junto porque `ies` sozinha mente sobre o gasto institucional:
          // ela e' a instituicao de quem ABRIU o pedido, e nao a dona do
          // dinheiro. Uma acao institucional da rede pedida por um membro do
          // Comite Gestor da UNIFESP nascia aqui como despesa da UNIFESP, e
          // isso fica GRAVADO — nao e' agregacao de tela que se conserta
          // mudando a soma.
          //
          // `nivel` e' a mesma chave que `registrarDespesa` ja' exige para
          // achar a linha do orcamento (exercicio, fonte, nivel, rubrica,
          // escopo, nome). Sem ele, a despesa nascida da aprovacao nao tem como
          // ser ligada a linha nenhuma.
          nivel: depois.nivel || null,
          cadastro_completo: false,
          origem: "pedido",
          criado_em: FieldValue.serverTimestamp(),
          criado_por_pedido: pedidoId,
        }, { merge: true });

        // O pedido guarda o id. Sem ele, a bolsa que vier depois apontaria
        // para um nome digitado, e duas grafias virariam duas pessoas.
        await base.collection("pedidos").doc(pedidoId)
          .set({ beneficiario_id: benefId }, { merge: true });

        functions.logger.info(
          `[pedido] ${rede}/${pedidoId}: beneficiario ${benefId} criado`);
      } catch (e) {
        // Não derruba o pedido: o gasto é o que a pessoa veio fazer, e a ficha
        // se conserta depois. O nome continua no pedido, então nada se perde.
        functions.logger.error(`[pedido] beneficiario nao criado em ${rede}:`, e);
      }
    }

    // ── 1b. Prazo de prestação de contas ────────────────────────────────
    //
    // `prazo_prestacao` era LIDO em três lugares — o funil do orçamento, o
    // aviso de pedido e a varredura agendada de prazos — e ESCRITO em nenhum.
    // A rotina que deveria cobrar prestação varria um campo que nunca existiu.
    //
    // Quem grava é o servidor, e não a tela: é prazo, não preferência. Fica no
    // gatilho de escrita, e não na aprovação, porque a data de uso pode ser
    // corrigida depois — e o prazo tem de acompanhar a correção.
    const fim = fimDoUso(depois);
    const prazo = fim ? somarDias(fim, DIAS_PARA_PRESTAR) : null;
    if ((depois.prazo_prestacao ?? null) !== prazo) {
      try {
        await base.collection("pedidos").doc(pedidoId)
          .set({ prazo_prestacao: prazo }, { merge: true });
        functions.logger.info(
          `[pedido] ${rede}/${pedidoId}: prazo_prestacao = ${prazo ?? "sem data de uso"}`);
      } catch (e) {
        functions.logger.error(`[pedido] prazo nao gravado em ${rede}:`, e);
      }
    }

    // ── 2. Despesa, na aprovação ────────────────────────────────────────
    const eraAprovado = APROVADO.has(String(antes?.status || ""));
    const estaAprovado = APROVADO.has(String(depois.status || ""));
    if (estaAprovado && !eraAprovado) {
      // Id derivado do pedido: reentrega do gatilho cai no mesmo documento em
      // vez de criar uma segunda despesa. Dinheiro contado duas vezes é o
      // erro que este id evita.
      const despesaId = `PED-${pedidoId}`;
      try {
        const ref = base.collection("despesas").doc(despesaId);
        if ((await ref.get()).exists) {
          functions.logger.info(`[pedido] despesa ${despesaId} ja existia`);
          return;
        }
        await ref.set({
          pedido_id: pedidoId,
          origem: "pedido",
          // O valor aprovado, e não o pedido: o Comitê Administrativo pode
          // aprovar menos do que foi solicitado, e é o aprovado que executa.
          valor: Number(depois.valor_aprovado ?? depois.valor) || 0,
          descricao: depois.descricao || null,
          tipo_despesa: depois.rubrica || null,
          exercicio: Number(depois.ano) || null,
          beneficiario_id: depois.beneficiario_id || null,
          // As três chaves de escopo, copiadas do pedido: é por elas que a
          // regra decide quem lê a despesa, e sem elas ela nasceria órfã.
          ies: depois.ies || null,
          tema: depois.tema || null,
          projeto_id: depois.projeto_id || null,
          status: "a_prestar_contas",
          criado_em: FieldValue.serverTimestamp(),
          criado_por: "fluxoDoPedido",
        });
        functions.logger.info(
          `[pedido] ${rede}/${pedidoId} aprovado: despesa ${despesaId} criada`);
      } catch (e) {
        functions.logger.error(`[pedido] despesa nao criada em ${rede}:`, e);
      }
    }
  },
);

// ══════════════════════════════════════════════════════════════════════════
// O pedido aprovado passa a DIZER que deve prestação de contas
// ══════════════════════════════════════════════════════════════════════════

/**
 * Cinco dias depois do fim da viagem ou da bolsa, `aprovado` vira
 * `prest_pendente`.
 *
 * Antes disto, `prest_pendente` era um estado sem autor: tinha rótulo na tela,
 * cor no filtro, e-mail próprio e nenhuma linha de código que o escrevesse. O
 * pedido parava em `aprovado` para sempre, e quem administra a rede não tinha
 * como distinguir, na lista, o recurso que acabou de ser liberado do recurso
 * cuja viagem terminou e cujos comprovantes estão em falta.
 *
 * POR QUE AGENDADA, e não no gatilho de escrita: o que dispara isto é uma DATA
 * chegando, e data que chega não escreve documento. `fluxoDoPedido` só acorda
 * quando alguém mexe no pedido — e ninguém mexe num pedido aprovado.
 *
 * NO MESMO ARQUIVO que `fimDoUso` e `DIAS_PARA_PRESTAR` de propósito. São eles
 * que definem quando o prazo começa a correr, e a regra dos cinco dias
 * duplicada em outro arquivo divergiria na primeira vez que alguém a mudasse.
 *
 * A consulta é por `status`, e não por `prazo_prestacao <= hoje`. Duas razões:
 * igualdade num campo só dispensa índice composto, e o conjunto de pedidos
 * `aprovado` se esvazia sozinho — cada um sai dele ao ser marcado. Filtrar por
 * data traria todo pedido já vencido, todos os dias, para sempre.
 *
 * Pedido SEM data de uso não é marcado, e isso é deliberado: ele tem
 * `prazo_prestacao: null` (ver `fimDoUso`), e 64 dos 84 itens do catálogo não
 * coletam data. Marcar por suposição seria inventar a obrigação e depois
 * cobrá-la por e-mail.
 */
/**
 * Este pedido ja' devia estar dizendo que aguarda prestação?
 *
 * Sai como função pura, e exportada, porque e' A REGRA: cinco dias depois do
 * fim do uso, e só para quem parou em `aprovado`. Enterrada no laço da rotina
 * agendada, ela não teria como ser exercitada sem subir emulador e esperar o
 * relógio — e regra de prazo sem prova volta sozinha na primeira refatoração.
 *
 * `hoje >= prazo`, e não `>`: `prazo_prestacao` é o último dia, então no dia
 * dele o prazo se encerra.
 */
export function devePassarAPrestacaoPendente(
  p: Record<string, unknown>, hoje: string,
): boolean {
  // Só de `aprovado`. Quem já está em `prest_*` andou, e `devolvido`,
  // `rejeitado` e `rascunho` nunca liberaram dinheiro nenhum.
  if (String(p.status || "") !== "aprovado") return false;
  const prazo = prazoDaPrestacao(p);
  // Pedido sem data de uso não tem prazo — 64 dos 84 itens do catálogo não
  // coletam data. Sem prazo não há o que vencer, e supor uma data seria
  // inventar a obrigação para depois cobrá-la.
  if (!prazo) return false;
  return hoje >= prazo;
}

/**
 * O prazo deste pedido: o gravado, quando existe; senão, o calculado agora.
 *
 * LER SÓ O CAMPO NÃO BASTAVA, e o buraco era grande. `prazo_prestacao` nasce
 * no gatilho `fluxoDoPedido`, que só roda quando o pedido é ESCRITO. Todo
 * pedido aprovado antes deste código subir não tem o campo, e ninguém volta
 * para reescrevê-lo — a cobrança jamais chegaria a nenhum deles. Na prática, a
 * rotina cobraria apenas o que fosse aprovado daqui para a frente, e uma
 * missão que terminou em agosto ficaria em `aprovado` para sempre.
 *
 * Calcular aqui não afrouxa a regra que o resto do arquivo defende: `fimDoUso`
 * continua devolvendo `null` para pedido sem data de missão, e sem data
 * continua não havendo o que cobrar.
 */
export function prazoDaPrestacao(p: Record<string, unknown>): string | null {
  const gravado = p.prazo_prestacao;
  // Só 'AAAA-MM-DD' serve: a comparação é de texto, e '15/03/2026' >=
  // '2026-03-15' é verdadeiro — cobraria o pedido errado. O que não estiver
  // nesse formato é recalculado, não aproveitado.
  if (typeof gravado === "string" && /^\d{4}-\d{2}-\d{2}$/.test(gravado)) {
    return gravado;
  }
  const fim = fimDoUso(p);
  return fim ? somarDias(fim, DIAS_PARA_PRESTAR) : null;
}

export const marcarPrestacaoPendente = onSchedule(
  {
    // Meia hora antes de `notificarPrazos`: quando a varredura de prazos rodar,
    // os estados do dia já estão certos, e o aviso fala do que a tela mostra.
    schedule: "30 6 * * *",
    timeZone: "America/Sao_Paulo",
    region: "us-central1",
    timeoutSeconds: 540,
  },
  async () => {
    const hoje = new Date()
      .toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

    const redes = await db.collection("redes").get();
    for (const redeDoc of redes.docs) {
      if (redeDoc.data()?.ativa === false) continue;
      const rede = redeDoc.id;
      try {
        const snap = await redeDoc.ref.collection("pedidos")
          .where("status", "==", "aprovado").get();

        let marcados = 0;
        let datados = 0;
        for (const doc of snap.docs) {
          const p = doc.data() as Record<string, unknown>;

          // Grava o prazo em quem ainda não o tem. A varredura já passa por
          // todo pedido aprovado uma vez por dia; é o único lugar do sistema
          // que alcança os aprovados antigos sem que alguém os reabra. Sem
          // isto a tela continuaria sem data para eles — inclusive na lista
          // de prestações a vencer, que lê `prazo_prestacao` direto.
          const prazo = prazoDaPrestacao(p);
          if (prazo && p.prazo_prestacao !== prazo) {
            await doc.ref.update({ prazo_prestacao: prazo });
            datados++;
          }

          if (!devePassarAPrestacaoPendente(p, hoje)) continue;

          // A trilha ACRESCENTA, como em todo o resto do ciclo: substituir o
          // array apagaria o envio, a aprovação e quem a assinou.
          const antes = Array.isArray(p.historico) ? p.historico : [];
          await doc.ref.update({
            status: "prest_pendente",
            atualizadoEm: FieldValue.serverTimestamp(),
            historico: antes.concat([{
              acao: "prestacao_pendente",
              // Sem `por`: não foi pessoa nenhuma, foi o prazo. Carimbar um uid
              // aqui faria a trilha atribuir a alguém uma decisão que ninguém
              // tomou.
              por_nome: "prazo de prestação de contas",
              em: new Date().toISOString(),
            }]),
          });
          marcados++;
        }
        if (marcados || datados) {
          functions.logger.info(
            `[pedido] ${rede}: ${marcados} passaram a prest_pendente em ${hoje}` +
            `, ${datados} receberam prazo_prestacao`);
        }
      } catch (e) {
        functions.logger.error(`[pedido] prestacao pendente falhou em ${rede}:`, e);
      }
    }
  },
);
