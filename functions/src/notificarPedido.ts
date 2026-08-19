/**
 * notificarPedido (trigger) — avisos do ciclo de vida de um pedido de gasto em
 * `redes/{rede}/pedidos/{id}`.
 *
 * O sistema antigo tem gatilho equivalente em `pedidos_capes/{id}` (colecao da
 * raiz, codebase `atendimento`). Ele nao serve aqui: le outra colecao, monta o
 * link por um mapa fixo de tres redes e — o buraco que mais custa — manda
 * TODO e-mail para o solicitante. Ninguem e avisado de que ha pedido esperando
 * decisao; o comite so descobre abrindo a tela. Aqui a fila de aprovacao e
 * avisada nos tres pontos em que ela precisa agir: pedido novo, pedido que
 * entrou em analise e prestacao de contas enviada.
 *
 * Os seis momentos pedidos, e como caem nos status:
 *
 *   1. pedido criado          -> 'enviado'          (rascunho nao conta)
 *   2. na aprovacao           -> 'em_analise'
 *   3. complementar documento -> 'devolvido' e 'prest_pendencia'
 *   4. quando aprovado        -> 'aprovado'
 *   5. quando faltar algo     -> 'rejeitado' (alem dos dois de cima)
 *   6. prestacao de contas    -> 'prest_pendente', 'prest_em_analise',
 *                                'prest_aprovada'
 *
 * IDEMPOTENCIA. Entrega de evento no Firestore e at-least-once: o mesmo write
 * pode chegar duas vezes. Um pedido tambem pode ser devolvido, corrigido e
 * devolvido de novo — e nesse caso o aviso DEVE sair outra vez. Um carimbo por
 * status ("ja avisei devolvido") erraria o segundo caso. Por isso o carimbo
 * guarda o `event.id`: reentrega do mesmo evento tem o mesmo id e e ignorada,
 * devolucao nova tem id diferente e passa.
 *
 * O carimbo e gravado ANTES do envio, numa transacao. Gatilho v2 de Firestore
 * nao repete por conta propria em caso de erro (nao usamos `retry`), entao
 * gravar antes so troca o risco de e-mail duplicado pelo de e-mail perdido em
 * falha — e duplicar aviso de aprovacao financeira e pior.
 *
 * Escrever o carimbo dispara o gatilho de novo. Nao ha laco: todo momento
 * exige mudanca de `status`, e a escrita do carimbo nao mexe em status.
 */

import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { REGIAO_GATILHO } from "./lib/regiao";
import { FieldValue } from "firebase-admin/firestore";
import * as functions from "firebase-functions";
import { db } from "./lib/firebase";
import type { Papel } from "./lib/membros";
import {
  notificar, getRedeInfo, urlModulo, esc, tabela, lista, destaque,
  paragrafo, paragrafoHtml, fmtValor, fmtData,
  type AlvoNotificacao, type Mensagem,
} from "./lib/notificar";

// Quem decide sobre o pedido — e por isso quem precisa ver a fila.
//
// So' o Comite Administrativo. O Comite Gestor saiu daqui junto com o poder de
// aprovar: manter o aviso seria pior que tira-lo, porque o texto manda AGIR
// ("abra o pedido para aprovar, devolver ou rejeitar") e ele nao consegue mais.
// Aviso que promete o que o destinatario nao pode fazer ensina a ignorar o
// remetente.
//
// Ele continua vendo todo pedido da rede na tela, com a faixa de indicadores e
// o saldo da rubrica: o que mudou foi quem decide, nao quem enxerga.
const FILA_APROVACAO: Papel[] = ["comite_administrativo"];

// Quem executa o pagamento depois do "sim".
const EXECUCAO_FINANCEIRA: Papel[] = ["comite_administrativo"];

// Quem confere a prestacao de contas.
const ANALISE_PRESTACAO: Papel[] = ["comite_administrativo"];

interface Anexo {
  name?: string;
  label?: string;
  nome?: string;
  status?: string;
  justificativaRejeicao?: string;
}

interface Pedido {
  status?: string;
  ies?: string;
  tema?: string;
  tema_id?: string | null;
  projeto_id?: string | null;
  rubrica?: string;
  descricao?: string;
  observacoes?: string;
  beneficiario?: string;
  beneficiario_email?: string;
  /** O que o beneficiario tem de guardar, copiado do item quando ele pediu. */
  obrigacoes?: string[];
  destino_pais?: string;
  destino_cidade?: string;
  data_ida?: string;
  data_volta?: string;
  data_inicio?: string;
  meses?: number;
  item?: string;
  valor?: number;

  // Solicitante: os campos canonicos e os herdados do sistema antigo, que a
  // carga inicial da planilha traz.
  solicitante_uid?: string;
  solicitante_nome?: string;
  solicitante_email?: string;
  criadoPor?: string;
  clientName?: string;
  clientContact?: string;

  motivoDevolucao?: string;
  motivoRejeicao?: string;
  prazo_prestacao?: string;
  attachments?: Anexo[];
  prestacao?: {
    status?: string;
    documentos?: Anexo[];
    documentos_exigidos?: Array<{ nome?: string; obrigatorio?: boolean }>;
  };

  /** Carga historica e importadores marcam `true` para nao disparar e-mail. */
  silenciar_notificacoes?: boolean;

  notificacoes_enviadas?: Record<string, { event_id?: string }>;
}

type Momento =
  | "criado"            // 1
  | "em_aprovacao"      // 2
  | "devolvido"         // 3 e 5
  | "aprovado"          // 4
  | "rejeitado"         // 5
  | "prest_pendente"    // 6
  | "prest_em_analise"  // 6
  | "prest_pendencia"   // 3 e 5, dentro da prestacao
  | "prest_aprovada";   // 6

/**
 * Traduz a transicao de status em momento.
 *
 * Documento que NASCE em estado avancado e carga historica — a planilha do
 * Google vira carga inicial, e reprocessar tres anos de pedidos aprovados
 * mandaria centenas de e-mails de aprovacao. So 'enviado' e criacao de
 * verdade; o resto so notifica quando houve transicao dentro do sistema.
 */
function detectarMomento(antes: Pedido | undefined, depois: Pedido): Momento | null {
  const de = antes?.status ?? null;
  const para = depois.status ?? null;

  if (!para || para === "rascunho") return null;
  if (de === para) return null;
  if (de === null && para !== "enviado") return null;

  switch (para) {
    case "enviado": return "criado";
    case "em_analise": return "em_aprovacao";
    case "devolvido": return "devolvido";
    case "aprovado": return "aprovado";
    case "rejeitado": return "rejeitado";
    case "prest_pendente": return "prest_pendente";
    case "prest_em_analise": return "prest_em_analise";
    case "prest_pendencia": return "prest_pendencia";
    case "prest_aprovada": return "prest_aprovada";
    default: return null;
  }
}

interface Contexto {
  rede: string;
  sigla: string;
  pedidoId: string;
  p: Pedido;
  link: string;
  solicitante: { uid: string | null; nome: string; email: string };
}

function acharSolicitante(p: Pedido) {
  const uid = p.solicitante_uid || p.criadoPor || null;
  const email = String(p.solicitante_email || p.clientContact || "").trim();
  const nome = String(p.solicitante_nome || p.clientName || email || "Solicitante").trim();
  return { uid: uid ? String(uid) : null, nome, email };
}

/** Identificacao do pedido, repetida no topo de todos os e-mails. */
function blocoPedido(c: Contexto): string {
  return tabela([
    ["Pedido", c.pedidoId],
    ["Rede", c.sigla],
    ["IES", c.p.ies],
    ["Solicitante", c.solicitante.nome],
    ["Beneficiário", c.p.beneficiario],
    ["Tema", c.p.tema],
    ["Rubrica", c.p.rubrica],
    ["Valor", fmtValor(c.p.valor)],
    ["Descrição", c.p.descricao],
  ]);
}

function anexosPorStatus(lista_: Anexo[] | undefined, status: string): Anexo[] {
  return (lista_ || []).filter((a) => a && a.status === status);
}

function itensDeAnexo(anexos: Anexo[]) {
  return anexos.map((a) => ({
    rotulo: a.label || a.nome || a.name || "(documento sem nome)",
    detalhe: a.justificativaRejeicao,
  }));
}

/** Alvo do solicitante: uid quando ele e membro, e-mail quando so ha contato. */
function alvoSolicitante(c: Contexto): AlvoNotificacao {
  return {
    rede: c.rede,
    extras: [{ uid: c.solicitante.uid, nome: c.solicitante.nome, email: c.solicitante.email }],
  };
}

/**
 * Alvo da fila. O solicitante fica de fora mesmo quando e membro do comite:
 * ele ja recebe a via dele, e dois e-mails do mesmo fato ensinam a ignorar o
 * remetente.
 */
function alvoPapeis(c: Contexto, papeis: Papel[]): AlvoNotificacao {
  return {
    rede: c.rede,
    papeis,
    excluir: [c.solicitante.uid],
    tema_id: c.p.tema_id ?? null,
    projeto_id: c.p.projeto_id ?? null,
  };
}

/**
 * O beneficiario — a pessoa que vai viajar, ou receber a bolsa.
 *
 * Ate' aqui ele nao recebia nada: aparecia como LINHA na tabela do e-mail que
 * ia para os outros, e era o unico envolvido que so' ficava sabendo do proprio
 * pedido por fora do sistema. Quem viaja precisa saber que foi aprovado — e
 * precisa saber o que passa a dever a partir do "sim".
 *
 * `null` quando nao ha' e-mail, ou quando ele E' o solicitante: o coordenador
 * que pede para si mesmo ja' recebe a via dele, e dois e-mails do mesmo fato
 * ensinam a ignorar o remetente.
 */
function alvoBeneficiario(c: Contexto): AlvoNotificacao | null {
  const email = String(c.p.beneficiario_email || "").trim().toLowerCase();
  if (!email) return null;
  if (email === String(c.solicitante.email || "").trim().toLowerCase()) return null;
  return {
    rede: c.rede,
    extras: [{ uid: null, nome: String(c.p.beneficiario || email), email }],
  };
}

/** O que o pedido paga, quando e para onde — na lingua de quem vai usar. */
function blocoParaBeneficiario(c: Contexto): string {
  const p = c.p;
  const destino = [p.destino_cidade, p.destino_pais].filter(Boolean).join(", ");
  const periodo = p.data_ida && p.data_volta
    ? `${fmtData(p.data_ida)} a ${fmtData(p.data_volta)}`
    : (p.data_inicio
        ? `a partir de ${fmtData(p.data_inicio)}` + (p.meses ? ` — ${p.meses} mês(es)` : "")
        : "");
  return tabela(([
    ["O que foi aprovado", p.item || p.rubrica],
    ["Valor", fmtValor(p.valor)],
    ["Destino", destino],
    ["Período", periodo],
    ["Prestar contas até", fmtData(p.prazo_prestacao)],
    ["Pedido", c.pedidoId],
    ["Quem pediu", c.solicitante.nome],
  ] as Array<[string, string | undefined]>).filter((l) => l[1]) as Array<[string, string]>);
}

type Envio = { alvo: AlvoNotificacao; msg: Mensagem };

/**
 * Monta os envios de cada momento. Tudo que vem do banco passa por `esc()` ou
 * pelos blocos de `lib/notificar`, que escapam por construcao.
 */
function montarEnvios(momento: Momento, c: Contexto): Envio[] {
  const id = c.pedidoId;
  const sigla = c.sigla;
  const cab = blocoPedido(c);
  const meta = { pedido_id: id, rede: c.rede, momento };
  const base = { link: c.link, meta };

  switch (momento) {
    // ── 1. Pedido criado ────────────────────────────────────────
    case "criado": {
      const paraSolicitante: Envio = {
        alvo: alvoSolicitante(c),
        msg: {
          ...base,
          tipo: "pedido_criado",
          titulo: "Pedido de gasto recebido",
          assunto: `Pedido #${id} recebido — Rede ${sigla}`,
          resumo: `Seu pedido #${id} foi recebido e aguarda análise.`,
          corpoHtml:
            paragrafo("Seu pedido de gasto foi registrado e entrou na fila de análise.") +
            cab +
            paragrafo("Você será avisado(a) a cada mudança de situação."),
        },
      };

      // A lacuna do sistema antigo: quem decide passa a saber que ha pedido
      // esperando, sem precisar abrir a tela para descobrir.
      const paraFila: Envio = {
        alvo: alvoPapeis(c, FILA_APROVACAO),
        msg: {
          ...base,
          tipo: "pedido_aguardando_analise",
          titulo: "Novo pedido de gasto aguardando análise",
          assunto: `Novo pedido #${id} na fila — Rede ${sigla}`,
          resumo: `Pedido #${id} de ${c.solicitante.nome} entrou na fila de análise.`,
          corpoHtml:
            paragrafoHtml(
              `<strong>${esc(c.solicitante.nome)}</strong> submeteu um pedido de gasto que aguarda decisão do comitê.`,
            ) +
            cab +
            paragrafo("Abra o pedido no sistema para aprovar, devolver para correção ou rejeitar."),
        },
      };

      return [paraSolicitante, paraFila];
    }

    // ── 2. Na aprovacao ─────────────────────────────────────────
    case "em_aprovacao": {
      return [
        {
          alvo: alvoSolicitante(c),
          msg: {
            ...base,
            tipo: "pedido_em_analise",
            titulo: "Pedido em análise",
            assunto: `Pedido #${id} em análise — Rede ${sigla}`,
            resumo: `Seu pedido #${id} entrou em análise.`,
            corpoHtml:
              paragrafo("Seu pedido esta sendo analisado pelo comitê.") + cab,
          },
        },
        {
          alvo: alvoPapeis(c, FILA_APROVACAO),
          msg: {
            ...base,
            tipo: "pedido_para_decisao",
            titulo: "Pedido em análise aguarda decisão",
            assunto: `Pedido #${id} aguarda decisão — Rede ${sigla}`,
            resumo: `Pedido #${id} esta em análise e aguarda decisão.`,
            corpoHtml:
              paragrafo("O pedido abaixo esta em análise e ainda não tem decisão registrada.") + cab,
          },
        },
      ];
    }

    // ── 3 e 5. Devolvido para complementar documento ────────────
    case "devolvido": {
      // O beneficiario e' avisado, mas com outra frase: devolvido NAO e'
      // recusado — o pedido voltou para quem o abriu completar. Quem viaja
      // precisa saber que AINDA NAO pode contar com o recurso, e nao precisa
      // fazer nada: a correcao e' de quem pediu. Sem este aviso ele fica
      // achando que esta' tudo correndo, e compra passagem por conta.
      const paraBenefDev = alvoBeneficiario(c);
      const doBenefDev: Envio[] = paraBenefDev ? [{
        alvo: paraBenefDev,
        msg: {
          ...base,
          tipo: "pedido_devolvido_beneficiario",
          titulo: "Pedido em seu nome ainda não foi aprovado",
          assunto: `Ainda não aprovado: ${c.p.item || c.p.rubrica || "pedido"} — Rede ${sigla}`,
          resumo: `O pedido em seu nome voltou para complementação.`,
          corpoHtml:
            paragrafoHtml(
              `O pedido aberto em seu nome <strong>ainda não foi aprovado</strong>: o comitê `
              + `pediu complementação, e ele voltou para quem o abriu.`,
            )
            + blocoParaBeneficiario(c)
            + paragrafoHtml(
                `<strong>Não ha nada a fazer da sua parte</strong>, e não conte com o recurso `
                + `até receber o aviso de aprovação. Quem responde pela correção e `
                + `${esc(c.solicitante.nome)}.`,
              ),
        },
      }] : [];

      const rejeitados = anexosPorStatus(c.p.attachments, "rejeitado");
      const aprovados = anexosPorStatus(c.p.attachments, "aprovado");
      const motivo = String(c.p.motivoDevolucao || "").trim();

      return doBenefDev.concat([{
        alvo: alvoSolicitante(c),
        msg: {
          ...base,
          tipo: "pedido_devolvido",
          titulo: "Pedido devolvido para correção",
          assunto: `Pedido #${id} devolvido — Rede ${sigla}`,
          resumo: `Seu pedido #${id} foi devolvido para correção.`,
          corpoHtml:
            paragrafo("Seu pedido foi devolvido: falta documento ou informação para a análise seguir.") +
            cab +
            destaque(
              "Motivo da devolução",
              paragrafo(motivo || "Não informado."),
              "aviso",
            ) +
            (rejeitados.length
              ? destaque("Documentos a corrigir", lista(itensDeAnexo(rejeitados)), "alerta")
              : "") +
            (aprovados.length
              ? destaque("Documentos já aceitos", lista(itensDeAnexo(aprovados)), "ok")
              : "") +
            paragrafo("Corrija os itens acima e reenvie o pedido pelo sistema."),
        },
      }]);
    }

    // ── 4. Aprovado ─────────────────────────────────────────────
    case "aprovado": {
      const prazo = fmtData(c.p.prazo_prestacao);

      // O beneficiario entra AQUI, e o e-mail dele nao e' o do solicitante.
      //
      // Quem pediu recebe "seu pedido foi aprovado" — informacao de processo.
      // Quem VIAJA precisa de outra coisa: o que foi aprovado, quanto, para
      // onde, quando, ate' quando prestar contas, e o que guardar desde ja'.
      // Guardar comprovante e' obrigacao que comeca no primeiro gasto, e
      // ninguem a cumpre retroativamente — por isso a lista vai no aviso de
      // aprovacao, e nao no de cobranca da prestacao, que chega tarde.
      const paraBenef = alvoBeneficiario(c);
      const doBenef: Envio[] = paraBenef ? [{
        alvo: paraBenef,
        msg: {
          ...base,
          tipo: "pedido_aprovado_beneficiario",
          titulo: "Pedido aprovado em seu nome",
          assunto: `Aprovado: ${c.p.item || c.p.rubrica || "pedido"} — Rede ${sigla}`,
          resumo: `A Rede aprovou ${fmtValor(c.p.valor)} em seu nome.`,
          corpoHtml:
            paragrafoHtml(
              `A Rede ${esc(sigla)} <span style="color:#2E7D32;font-weight:600;">aprovou</span> `
              + `um pedido em seu nome. Abaixo, o que foi aprovado e o que fica sob a sua `
              + `responsabilidade.`,
            )
            + blocoParaBeneficiario(c)
            + ((c.p.obrigacoes || []).length
                ? destaque(
                    "Guarde desde o primeiro gasto",
                    lista((c.p.obrigacoes || []).map((o) => ({ rotulo: o }))),
                  )
                : "")
            + (prazo
                ? paragrafoHtml(
                    `A prestação de contas vence em <strong>${esc(prazo)}</strong>. `
                    + `Sem ela, o valor pode ser cobrado de volta.`,
                  )
                : "")
            + paragrafo(
                `Dúvidas sobre datas, remarcação ou reembolso: fale com `
                + `${c.solicitante.nome}, que abriu o pedido. Este aviso e automático.`,
              ),
        },
      }] : [];

      return doBenef.concat([
        {
          alvo: alvoSolicitante(c),
          msg: {
            ...base,
            tipo: "pedido_aprovado",
            titulo: "Pedido aprovado",
            assunto: `Pedido #${id} aprovado — Rede ${sigla}`,
            resumo: `Seu pedido #${id} foi aprovado.`,
            corpoHtml:
              paragrafoHtml(
                `Seu pedido foi <span style="color:#2E7D32;font-weight:600;">aprovado</span>.`,
              ) +
              cab +
              destaque(
                "Próximo passo: prestação de contas",
                paragrafo(
                  prazo
                    ? `Após a execução, envie os comprovantes pelo sistema até ${prazo}.`
                    : "Após a execução, envie os comprovantes pelo sistema.",
                ),
                "aviso",
              ),
          },
        },
        {
          alvo: alvoPapeis(c, EXECUCAO_FINANCEIRA),
          msg: {
            ...base,
            tipo: "pedido_aprovado_execucao",
            titulo: "Pedido aprovado — providenciar execução",
            assunto: `Pedido #${id} aprovado, aguardando execução — Rede ${sigla}`,
            resumo: `Pedido #${id} aprovado e aguarda execução financeira.`,
            corpoHtml:
              paragrafo("O pedido abaixo foi aprovado e aguarda a execução financeira.") + cab,
          },
        },
      ]);
    }

    // ── 5. Rejeitado ────────────────────────────────────────────
    case "rejeitado": {
      // Recusado e' definitivo, e o beneficiario tem de saber — e' ele quem
      // deixaria de comprar a passagem, cancelaria a inscricao no congresso ou
      // procuraria outra fonte. Saber tarde custa dinheiro dele.
      const paraBenefRej = alvoBeneficiario(c);
      const doBenefRej: Envio[] = paraBenefRej ? [{
        alvo: paraBenefRej,
        msg: {
          ...base,
          tipo: "pedido_rejeitado_beneficiario",
          titulo: "Pedido em seu nome foi recusado",
          assunto: `Recusado: ${c.p.item || c.p.rubrica || "pedido"} — Rede ${sigla}`,
          resumo: `O pedido em seu nome foi recusado pela Rede.`,
          corpoHtml:
            paragrafoHtml(
              `O pedido aberto em seu nome foi <strong>recusado</strong> pelo comitê da Rede `
              + `${esc(sigla)}. Ele não será pago.`,
            )
            + blocoParaBeneficiario(c)
            + paragrafo(
                `O motivo e as alternativas são assunto de ${c.solicitante.nome}, que abriu `
                + `o pedido. Este aviso e automático.`,
              ),
        },
      }] : [];

      const motivo = String(c.p.motivoRejeicao || "").trim();

      return doBenefRej.concat([{
        alvo: alvoSolicitante(c),
        msg: {
          ...base,
          tipo: "pedido_rejeitado",
          titulo: "Pedido rejeitado",
          assunto: `Pedido #${id} rejeitado — Rede ${sigla}`,
          resumo: `Seu pedido #${id} foi rejeitado.`,
          corpoHtml:
            paragrafoHtml(
              `Seu pedido foi <span style="color:#D32F2F;font-weight:600;">rejeitado</span>.`,
            ) +
            cab +
            destaque("Motivo", paragrafo(motivo || "Não informado."), "alerta") +
            paragrafo("Em caso de dúvida, procure o Comitê Administrativo da rede."),
        },
      }]);
    }

    // ── 6. Prestacao de contas aberta ───────────────────────────
    case "prest_pendente": {
      // O que guardar sai de `obrigacoes` — copiado do item do catálogo no
      // momento do pedido, e por isso a regra do dia em que se pediu.
      //
      // `prestacao.documentos_exigidos`, que este trecho lia, NÃO é escrito por
      // lugar nenhum do sistema: a lista saía sempre vazia e caia na frase de
      // reserva. `obrigacoes` é gravado em todo pedido, por `pedido-novo.js`.
      const guardar = ((c.p.obrigacoes || []).length
        ? (c.p.obrigacoes || []).map((o) => ({ rotulo: o }))
        : (c.p.prestacao?.documentos_exigidos || []).map((d) => ({
            rotulo: d?.nome,
            detalhe: d?.obrigatorio ? "obrigatório" : "",
          })));
      const prazo = fmtData(c.p.prazo_prestacao);

      // O beneficiário junto do solicitante: quem viajou é quem tem os
      // comprovantes na mão, e cobrar só o coordenador o obriga a repassar o
      // recado — mais um passo para o aviso se perder.
      const alvos = [alvoSolicitante(c), alvoBeneficiario(c)]
        .filter((a): a is AlvoNotificacao => a !== null);

      // A frase muda de novo, e desta vez para melhor.
      //
      // Ela dizia "entregue ao Comitê Administrativo" porque, quando foi
      // escrita, não havia em tela nenhuma caminho para anexar comprovante de
      // prestação — o painel só sabia AVALIAR documento que já estivesse lá.
      // Mandar procurar um botão inexistente gasta o tempo de quem recebe e
      // ensina a ignorar o remetente.
      //
      // O botão existe: "Prestar contas", na própria tela de pedidos. E o link
      // deste e-mail abre o pedido, e não a lista.
      const comoEntregar = paragrafoHtml(
        "Abra o pedido no sistema e clique em <strong>Prestar contas</strong>. " +
        "O formulário do pedido aparece recolhido, para você reler o que pediu, " +
        "e os campos para anexar os comprovantes abrem em cima dele.",
      );

      return alvos.map((alvo) => ({
        alvo,
        msg: {
          ...base,
          tipo: "prestacao_pendente",
          titulo: "Prestação de contas pendente",
          assunto: `Prestação de contas do pedido ${id} — Rede ${sigla}`,
          resumo: prazo
            ? `Prestação de contas do pedido ${id} pendente desde ${prazo}.`
            : `Prestação de contas do pedido ${id} pendente.`,
          corpoHtml:
            paragrafo(
              "A viagem ou a bolsa deste pedido terminou, e o prazo de cinco " +
              "dias para a prestação de contas se encerrou. O pedido consta " +
              "agora como aguardando prestação.",
            ) +
            cab +
            destaque(
              prazo ? `Prazo: era até ${prazo}` : "O que guardar",
              guardar.length ? lista(guardar) : comoEntregar,
              "aviso",
            ) +
            (guardar.length ? comoEntregar : "") +
            paragrafo(
              "Perder o prazo de prestação de contas caracteriza inadimplência e impede novos pedidos.",
            ),
        },
      }));
    }

    // ── 6. Prestacao enviada — quem confere precisa saber ───────
    case "prest_em_analise": {
      return [{
        alvo: alvoPapeis(c, ANALISE_PRESTACAO),
        msg: {
          ...base,
          tipo: "prestacao_para_analise",
          titulo: "Prestação de contas aguardando conferência",
          assunto: `Prestação do pedido #${id} para conferir — Rede ${sigla}`,
          resumo: `Prestação de contas do pedido #${id} foi enviada e aguarda conferência.`,
          corpoHtml:
            paragrafoHtml(
              `<strong>${esc(c.solicitante.nome)}</strong> enviou a prestação de contas do pedido abaixo.`,
            ) + cab,
        },
      }];
    }

    // ── 3 e 5, dentro da prestacao ──────────────────────────────
    case "prest_pendencia": {
      const rejeitados = anexosPorStatus(c.p.prestacao?.documentos, "rejeitado");

      return [{
        alvo: alvoSolicitante(c),
        msg: {
          ...base,
          tipo: "prestacao_com_pendencia",
          titulo: "Prestação de contas com pendência",
          assunto: `Prestação do pedido #${id} com pendência — Rede ${sigla}`,
          resumo: `A prestação de contas do pedido #${id} tem documentos a corrigir.`,
          corpoHtml:
            paragrafo("Um ou mais documentos da prestação de contas precisam ser reenviados.") +
            cab +
            (rejeitados.length
              ? destaque("Documentos a corrigir", lista(itensDeAnexo(rejeitados)), "alerta")
              : destaque(
                "Documentos a corrigir",
                paragrafo("Consulte o detalhamento no sistema."),
                "alerta",
              )) +
            // Este e-mail cobrava o reenvio sem dizer por onde — e, até a
            // entrega existir, não havia por onde. Agora há, e o caminho é o
            // mesmo da primeira entrega: o documento recusado aparece em
            // vermelho, com o motivo, e o envio fica barrado enquanto ele não
            // for substituído.
            paragrafoHtml(
              "Abra o pedido e clique em <strong>Prestar contas</strong>. " +
              "O que foi recusado aparece marcado, com o motivo, e só o mesmo " +
              "documento substitui o que foi recusado.",
            ),
        },
      }];
    }

    // ── 6. Prestacao aprovada — fecha o ciclo ───────────────────
    case "prest_aprovada": {
      return [
        {
          alvo: alvoSolicitante(c),
          msg: {
            ...base,
            tipo: "prestacao_aprovada",
            titulo: "Prestação de contas aprovada",
            assunto: `Prestação do pedido #${id} aprovada — Rede ${sigla}`,
            resumo: `A prestação de contas do pedido #${id} foi aprovada.`,
            corpoHtml:
              paragrafoHtml(
                `A prestação de contas foi <span style="color:#2E7D32;font-weight:600;">aprovada</span> e o pedido esta encerrado.`,
              ) + cab,
          },
        },
        {
          alvo: alvoPapeis(c, EXECUCAO_FINANCEIRA),
          msg: {
            ...base,
            tipo: "prestacao_aprovada_registro",
            titulo: "Prestação de contas aprovada",
            assunto: `Prestação do pedido #${id} aprovada — Rede ${sigla}`,
            resumo: `Prestação de contas do pedido #${id} aprovada.`,
            corpoHtml:
              paragrafo("O pedido abaixo teve a prestação de contas aprovada e esta encerrado.") + cab,
          },
        },
      ];
    }
  }
}

/**
 * Reserva o momento para este evento. Devolve false quando o carimbo ja tem o
 * mesmo `event.id` — reentrega da mesma escrita.
 */
async function reservarMomento(
  ref: FirebaseFirestore.DocumentReference,
  momento: Momento,
  eventId: string,
): Promise<boolean> {
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return false;

    const marcas = (snap.data()?.notificacoes_enviadas || {}) as Record<string, { event_id?: string }>;
    if (marcas[momento]?.event_id === eventId) return false;

    tx.update(ref, {
      [`notificacoes_enviadas.${momento}.event_id`]: eventId,
      [`notificacoes_enviadas.${momento}.em`]: FieldValue.serverTimestamp(),
    });
    return true;
  });
}

export const notificarPedido = onDocumentWritten(
  {
    document: "redes/{rede}/pedidos/{pedidoId}",
    region: REGIAO_GATILHO,
    maxInstances: 10,
  },
  async (event) => {
    const depois = event.data?.after.data() as Pedido | undefined;
    if (!depois) return;                       // apagado: nada a avisar
    if (depois.silenciar_notificacoes === true) return;

    const antes = event.data?.before.data() as Pedido | undefined;
    const momento = detectarMomento(antes, depois);
    if (!momento) return;

    const rede = event.params.rede as string;
    const pedidoId = event.params.pedidoId as string;
    const ref = db.collection("redes").doc(rede).collection("pedidos").doc(pedidoId);

    const reservado = await reservarMomento(ref, momento, event.id);
    if (!reservado) {
      functions.logger.info(
        `[notificarPedido] momento=${momento} pedido=${pedidoId} rede=${rede} já notificado (evento repetido)`,
      );
      return;
    }

    const info = await getRedeInfo(rede);
    const contexto: Contexto = {
      rede,
      sigla: info.sigla,
      pedidoId,
      p: depois,
      link: urlModulo(rede, "capes-pedidos", { pedido: pedidoId }),
      solicitante: acharSolicitante(depois),
    };

    functions.logger.info(
      `[notificarPedido] momento=${momento} pedido=${pedidoId} rede=${rede} status=${depois.status}`,
    );

    for (const envio of montarEnvios(momento, contexto)) {
      await notificar(envio.alvo, envio.msg);
    }
  },
);
