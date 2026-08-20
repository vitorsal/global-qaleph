/**
 * Cloud Functions do Qaleph Global — plataforma de internacionalizacao.
 *
 * Codebase 'default': ha' uma so' neste repositorio (firebase.json aponta
 * source "functions"). O deploy e' `npm run deploy`, sem sufixo de codebase.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * ESTE CABECALHO E' A LISTA COMPLETA. Ele nao era: nomeava 13 das 25 funcoes,
 * e as sete agendadas — justamente as que ninguem ve' disparar, e que por isso
 * mais precisam estar escritas — nao apareciam em lugar nenhum. Uma funcao que
 * nao consta de lista alguma e' uma funcao que ninguem lembra de conferir.
 *
 * Se voce acrescentar uma funcao, acrescente aqui. Se remover, remova aqui.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * REGIOES — sao duas, de proposito. Ver lib/regiao.ts.
 *
 *   Gatilho de Firestore  →  southamerica-east1, junto do banco. Quem dispara
 *                            e' o Firestore via Eventarc, a partir da regiao
 *                            do banco: funcao noutra regiao faz cada escrita
 *                            atravessar o continente e voltar.
 *   Callable e agendada   →  us-central1. A callable e' chamada pelo
 *                            navegador, e o front fixa a regiao no
 *                            httpsCallable — mudar aqui quebra a chamada do
 *                            outro lado sem teste nenhum reclamar. A agendada
 *                            o Cloud Scheduler acorda onde ela estiver.
 */

import "./lib/firebase"; // garante init do admin SDK

// ── Callables — us-central1 (23) ────────────────────────────────────────
//
// Governanca da plataforma e das redes
export { criarRede } from "./criarRede";
export { minhasRedes } from "./minhasRedes";           // de que redes o chamador e' membro
export { cadastrarMembro, alterarMembro, desativarMembro } from "./gerirMembros";
export { reenviarConvite } from "./reenviarConvite";
export { criarCoordTema } from "./criarCoordTema";

// Plano de acao
export { criarProjeto } from "./criarProjeto";
export { proporProjeto } from "./proporProjeto";       // coord_projeto submete proposta
export { aprovarProposta } from "./aprovarProposta";   // CT/CA aprova ou rejeita

// Dado pessoal
export { hashCpf } from "./beneficiarios/hashCpf";     // HMAC-SHA-256 do CPF

// Execucao financeira.
//
// As quatro estavam ESCRITAS e nao exportadas — o mesmo defeito que a nota
// mais abaixo registra para notificarPedido. Enquanto nao existiam, as telas
// de orcamento gravavam direto no Firestore e passavam ao largo dos limites e
// da checagem de papel que estas funcoes implementam (LIMITE_PESQUISA_PRECO,
// exigirPodeLancar). A regra do Firestore era a unica protecao que restava.
export {
  registrarOrcamento, registrarRepasse, registrarDespesa, corrigirLancamento,
} from "./execucaoFinanceira";

// Prestacao de contas
export {
  registrarEnvioRelatorio, registrarParecerRelatorio, registrarDevolucaoRelatorio,
} from "./relatorios";
export { gerarCronogramaRelatorios } from "./cronogramaRelatorios";
// A vigencia de onde o cronograma conta os prazos. Vive no doc da rede, que a
// regra fecha para todo mundo menos a plataforma — e quem tem o edital em maos
// e' o Comite Administrativo, nao quem vendeu a rede.
export { definirVigencia } from "./definirVigencia";

// Diagnostico e dimensoes
export { salvarDiagnostico, salvarDiagnosticoSwot } from "./diagnostico";
export { definirMetaDimensao } from "./dimensoes";

// ── Gatilhos de Firestore — southamerica-east1 (9) ──────────────────────
//
// `notificarPedido` e `notificarPrazos` estavam ESCRITAS e nao exportadas:
// existiam no repositorio e nada disparava em producao. Contar com um aviso
// que nao sai e' perder prazo achando que seria lembrado. A correcao parou
// nessas duas por um tempo — as outras doze foram ligadas depois, de uma vez.
export { notificarCGNovoCoordTema } from "./notificarCG";
export { avisarCGdeCoordTema } from "./notificarCadastros";
export { onBeneficiarioWrite } from "./beneficiarios/onBeneficiarioWrite";
export { onUsuarioVinculosChange } from "./onUsuarioVinculosChange";
export { onLinkPpgCadastrado } from "./onLinkPpgCadastrado";
export { notificarPedido } from "./notificarPedido";
export { fluxoDoPedido } from "./fluxoDoPedido";       // o pedido vira ficha e despesa
// Agendada, e no mesmo arquivo: e' a data do prazo que a dispara, e a regra
// dos cinco dias mora la'.
export { marcarPrestacaoPendente } from "./fluxoDoPedido";
export { onDespesaEscrita } from "./onDespesaEscrita"; // reconsolida o executado
// O suporte tinha ida e nao tinha volta: o chamado era lido e fechado sem que
// quem o abriu ficasse sabendo. Este avisa o autor quando a situacao vira
// 'resolvido', com a resposta que quem atendeu tiver escrito.
export { onChamadoResolvido } from "./onChamadoResolvido";
export { semearGovernanca } from "./semearGovernanca";
export { cobrarDocumentoMembro } from "./cobrarDocumentoMembro";

// ── Agendadas — us-central1 (7) ─────────────────────────────────────────
//
// Todas enviam e-mail. Nenhuma tem tela: se pararem, ninguem percebe olhando o
// sistema — so' pelo aviso que deixou de chegar. Os horarios estao em cada
// arquivo, no fuso de Brasilia.
export { notificarPrazos } from "./notificarPrazos";
export {
  lembrarCadastroIncompleto,   // seg 09h — cadastro de membro pela metade
  resumoDeCadastros,           // seg-sex 18h — resumo do dia
  prazosDaBolsa,               // diario 08h — apolice e retorno
  avisarContratoAVencer,       // diario 07h — contrato da rede
  lembrarDadosDaRede,          // qua 09h — dados da rede incompletos
  lembrarBeneficiarioDaFicha,  // ter 10h — ficha do beneficiario
} from "./notificarCadastros";
