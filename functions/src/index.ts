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

// ── Callables — us-central1 (22) ────────────────────────────────────────
//
// Governanca da plataforma e das redes
export { criarRede } from "./criarRede";
export { minhasRedes } from "./minhasRedes";           // de que redes o chamador e' membro
export { cadastrarMembro, alterarMembro, desativarMembro } from "./gerirMembros";
export { reenviarConvite } from "./reenviarConvite";
// Formulario publico de indicacao do Comite Gestor — sem login. Nao cria
// vinculo: grava solicitacao pendente, que o Comite Administrativo revisa e
// cadastra pelo cadastrarMembro de sempre.
export {
  solicitarComiteGestor, descartarSolicitacaoComiteGestor,
} from "./solicitarComiteGestor";

// O plano de acao NAO tem callable, e a ausencia e' deliberada.
//
// Havia quatro aqui — `criarCoordTema`, `criarProjeto`, `proporProjeto` e
// `aprovarProposta` —, todas deployadas e nenhuma com chamador. Elas
// dependiam de uma subcolecao `temas` que nada criava, e escreviam em
// `redes/{rede}/projetos` com uma forma (`tema_id`, `titulo`) incompativel
// com a que a tela de Plano de Acao grava (`tema`, `nome`): duas metades do
// mesmo cadastro brigando pela mesma colecao.
//
// O tema e o plano de acao passaram a ser dado comum da rede — `temas` e
// `planos` —, escritos direto pelo cliente e aparados por `firestore.rules`,
// como as outras ~35 colecoes. Quem quiser reintroduzir callable aqui precisa
// de um motivo que a regra nao alcance; "cria um documento" nao e' um.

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
// Semeia a governanca de 2025 da Dimensao 1 a partir do diagnostico inicial,
// uma linha por IES. Estava no bloco dos GATILHOS abaixo, e nao e' um: e'
// `onCall`. O cabecalho diz que esta lista e' completa, e uma funcao no bloco
// errado quebra a contagem de dois blocos de uma vez.
export { semearGovernanca } from "./semearGovernanca";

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
export { onDespesaEscrita } from "./onDespesaEscrita"; // reconsolida o executado
// O suporte tinha ida e nao tinha volta: o chamado era lido e fechado sem que
// quem o abriu ficasse sabendo. Este avisa o autor quando a situacao vira
// 'resolvido', com a resposta que quem atendeu tiver escrito.
export { onChamadoResolvido } from "./onChamadoResolvido";

// ── Agendadas — us-central1 (9) ─────────────────────────────────────────
//
// Todas enviam e-mail. Nenhuma tem tela: se pararem, ninguem percebe olhando o
// sistema — so' pelo aviso que deixou de chegar. Os horarios estao em cada
// arquivo, no fuso de Brasilia.
export { notificarPrazos } from "./notificarPrazos";
// As duas abaixo moravam no bloco dos gatilhos. Sao `onSchedule`, e a segunda
// SUSPENDE acesso: funcao que tira permissao de gente e' a ultima que se quer
// procurando no bloco errado quando algo der errado.
//
// `marcarPrestacaoPendente` vive no arquivo do fluxo do pedido, e nao aqui ao
// lado das outras agendadas, porque e' a data do prazo que a dispara e a regra
// dos cinco dias mora la'.
export { marcarPrestacaoPendente } from "./fluxoDoPedido";
export { cobrarDocumentoMembro } from "./cobrarDocumentoMembro";
export {
  lembrarCadastroIncompleto,   // seg 09h — cadastro de membro pela metade
  resumoDeCadastros,           // seg-sex 18h — resumo do dia
  prazosDaBolsa,               // diario 08h — apolice e retorno
  avisarContratoAVencer,       // diario 07h — contrato da rede
  lembrarDadosDaRede,          // qua 09h — dados da rede incompletos
  lembrarBeneficiarioDaFicha,  // ter 10h — ficha do beneficiario
} from "./notificarCadastros";
