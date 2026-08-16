/**
 * onDespesaEscrita (trigger) — recalcula o `executado` da linha orcamentaria.
 *
 * E o que acaba com o "executado digitado". Antes, o numero que o painel
 * mostrava era um campo que alguem preenchia; agora ele e a soma dos
 * lancamentos de `redes/{rede}/despesas` que apontam para a linha, refeita a
 * cada escrita. Nao existe caminho para digita-lo: `registrarOrcamento` nao o
 * escreve e `corrigirLancamento` nao o aceita na lista de campos corrigiveis.
 *
 * RECURSAO
 * O gatilho observa `despesas` e escreve em `orcamento`. Sao colecoes
 * diferentes, entao a escrita nao se redispara — a protecao e estrutural, nao
 * uma flag de "ignore esta escrita" que alguem esquece de setar. Nenhum
 * gatilho observa `orcamento`; se um dia observar, este e o ponto a revisar.
 * Alem disso, se o valor calculado ja e o que esta gravado, nao escreve nada:
 * corta a escrita inutil de um reprocessamento.
 *
 * CONCORRENCIA E POR QUE SOMA TUDO EM VEZ DE INCREMENTAR
 * O caminho barato seria `FieldValue.increment(delta)`. Nao serve: a entrega
 * de gatilho e AT-LEAST-ONCE — a mesma escrita pode chamar a funcao duas
 * vezes, e incrementar duas vezes dobra o gasto no relatorio. Recalcular do
 * zero e idempotente por construcao: rodar dez vezes da o mesmo numero,
 * porque a fonte da verdade sao os lancamentos, nao o acumulador.
 *
 * As duas leituras (linha + lancamentos dela) acontecem DENTRO da transacao.
 * Nos SDKs de servidor a transacao e pessimista: ela tranca o que leu ate o
 * commit, entao dois gatilhos disparados ao mesmo tempo pela mesma linha se
 * serializam, e o segundo enxerga o lancamento do primeiro. Ler antes e
 * escrever depois produziria a corrida classica: os dois leem o mesmo total e
 * o ultimo a gravar apaga o trabalho do outro.
 *
 * CUSTO
 * A releitura e O(n) nas despesas DAQUELA linha (uma rubrica de um exercicio),
 * nao da rede. Se uma linha passar de alguns milhares de lancamentos, a saida
 * e agregacao incremental com reconciliacao periodica — ver pendencias.
 */

import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { REGIAO_GATILHO } from "./lib/regiao";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "./lib/firebase";
import {
  arredondar, contaNoExecutado, somarExecucao,
  type DespesaCalculavel,
} from "./execucaoFinanceira";

/** Campos cuja mudanca altera a conta. Mexer em descricao nao recalcula nada. */
function assinatura(d: DespesaCalculavel | undefined): string {
  if (!d) return "";
  return [d.orcamento_id ?? "", d.valor ?? "", d.tipo_despesa ?? "", d.cancelada === true].join("|");
}

/**
 * Refaz a conta de UMA linha e grava se mudou.
 * Devolve o executado gravado, ou null quando a linha nem existe (despesa
 * importada apontando para dotacao ainda nao cadastrada, por exemplo).
 */
async function recalcularLinha(rede: string, orcamentoId: string): Promise<number | null> {
  const redeRef = db.collection("redes").doc(rede);
  const orcRef = redeRef.collection("orcamento").doc(orcamentoId);

  return db.runTransaction(async (tx) => {
    const orcSnap = await tx.get(orcRef);
    if (!orcSnap.exists) return null;

    const despesas = await tx.get(
      redeRef.collection("despesas").where("orcamento_id", "==", orcamentoId),
    );
    const linhas = despesas.docs.map((d) => d.data() as DespesaCalculavel);
    const soma = somarExecucao(linhas);

    const orc = orcSnap.data() as Record<string, unknown>;
    const aprovado = Number(orc.aprovado) || 0;
    const saldo = arredondar(aprovado - soma.executado);

    // Quantos lancamentos ainda tem pendencia documental. Vai junto porque e
    // a informacao que decide se a prestacao de contas pode ser finalizada, e
    // apura-la exige exatamente a mesma varredura.
    const pendentes = despesas.docs.filter((d) => {
      const dado = d.data() as DespesaCalculavel & { analise?: { status?: string } };
      return contaNoExecutado(dado) && dado.analise?.status === "pendente";
    }).length;

    const iguais =
      Number(orc.executado) === soma.executado &&
      Number(orc.despesas_contadas) === soma.contadas &&
      Number(orc.saldo) === saldo &&
      Number(orc.despesas_pendentes ?? -1) === pendentes;
    if (iguais) return soma.executado;

    tx.set(orcRef, {
      executado: soma.executado,
      executado_bruto: soma.bruto,
      devolvido: soma.devolvido,
      despesas_contadas: soma.contadas,
      despesas_pendentes: pendentes,
      saldo,
      estourada: saldo < 0,
      // Marca a procedencia do numero. A tela que quiser continuar exibindo
      // valor digitado vai ter de explicar por que ignorou este campo.
      executado_origem: "calculado",
      executado_atualizado_em: FieldValue.serverTimestamp(),
    }, { merge: true });

    return soma.executado;
  });
}

export const onDespesaEscrita = onDocumentWritten(
  {
    document: "redes/{rede}/despesas/{despesaId}",
    region: REGIAO_GATILHO,
    maxInstances: 10,
  },
  async (event) => {
    const antes = event.data?.before.data() as DespesaCalculavel | undefined;
    const depois = event.data?.after.data() as DespesaCalculavel | undefined;
    if (!antes && !depois) return;

    if (assinatura(antes) === assinatura(depois)) return;

    const rede = event.params.rede as string;

    // Duas linhas quando a despesa foi reclassificada: a de origem perde o
    // valor e a de destino ganha. Recalcular so a nova deixaria a antiga
    // eternamente inflada.
    const alvos = new Set<string>();
    for (const d of [antes, depois]) {
      const id = String(d?.orcamento_id || "").trim();
      if (id) alvos.add(id);
    }
    if (!alvos.size) {
      // Lancamento sem linha orcamentaria: nao ha o que recalcular. Acontece
      // com carga inicial de planilha antes de a dotacao ser cadastrada.
      console.warn(
        `[onDespesaEscrita] rede=${rede} despesa=${event.params.despesaId} sem orcamento_id — ` +
        "nao entra em nenhum executado.",
      );
      return;
    }

    // Uma linha que falha nao pode impedir o recalculo da outra — senao a
    // reclassificacao deixaria a linha de origem inflada para sempre. Erra-se
    // no fim, depois de tentar todas; a re-tentativa do gatilho refaz o
    // conjunto inteiro sem estragar o que ja deu certo, porque recalcular e
    // idempotente.
    let falha: unknown = null;
    for (const orcamentoId of alvos) {
      try {
        const executado = await recalcularLinha(rede, orcamentoId);
        if (executado === null) {
          console.warn(
            `[onDespesaEscrita] rede=${rede} linha ${orcamentoId} nao existe; ` +
            `despesa ${event.params.despesaId} fica fora do executado ate a dotacao ser registrada.`,
          );
        }
      } catch (e) {
        console.error(`[onDespesaEscrita] rede=${rede} linha=${orcamentoId} falhou:`, e);
        falha = falha ?? e;
      }
    }
    if (falha) throw falha;
  },
);
