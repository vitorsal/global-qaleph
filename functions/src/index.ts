/**
 * Cloud Functions do projeto CAPES-Global (codebase 'default' — ha uma so'
 * neste repositorio; ver firebase.json).
 *
 * Funcoes exportadas:
 *   - criarRede (callable v2)             — plataforma cria uma rede cliente
 *   - minhasRedes (callable v2)           — de que redes o chamador participa,
 *                                           para a porta de entrada em `/`
 *   - cadastrarMembro / alterarMembro / desativarMembro (callable v2)
 *                                         — gestao de vinculo com auditoria
 *   - criarCoordTema (callable v2)        — CA registra novo Coord. de Tema
 *   - criarProjeto (callable v2)          — CA/CT criam plano de acao
 *   - proporProjeto (callable v2)         — coord_projeto submete proposta pendente
 *   - aprovarProposta (callable v2)       — CT/CA aprova ou rejeita proposta pendente
 *   - notificarCGNovoCoordTema (trigger)  — apos write em usuarios, notifica CG/CA
 *   - hashCpf (callable v2)               — gera HMAC-SHA-256 do CPF (Entrega 3)
 *   - onBeneficiarioWrite (trigger)       — revalida flags de pendencia
 *   - onLinkPpgCadastrado (trigger)       — avisa a plataforma quando o CA
 *                                         cadastra URL de pagina de PPG
 */

import "./lib/firebase"; // garante init do admin SDK

export { criarRede } from "./criarRede";
export { minhasRedes } from "./minhasRedes";
export { cadastrarMembro, alterarMembro, desativarMembro } from "./gerirMembros";
export { reenviarConvite } from "./reenviarConvite";
export { criarCoordTema } from "./criarCoordTema";
export { criarProjeto } from "./criarProjeto";
export { proporProjeto } from "./proporProjeto";
export { aprovarProposta } from "./aprovarProposta";
export { notificarCGNovoCoordTema } from "./notificarCG";
export { hashCpf } from "./beneficiarios/hashCpf";
export { onBeneficiarioWrite } from "./beneficiarios/onBeneficiarioWrite";
export { onUsuarioVinculosChange } from "./onUsuarioVinculosChange";
export { onLinkPpgCadastrado } from "./onLinkPpgCadastrado";

// ── Notificacoes ────────────────────────────────────────────────────────
//
// `notificarPedido` e `notificarPrazos` estavam ESCRITAS e nao exportadas:
// existiam no repositorio e nada disparava em producao. Contar com um aviso
// que nao sai e' perder prazo achando que seria lembrado.
export { notificarPedido } from "./notificarPedido";

// O que o pedido produz: a ficha do beneficiario e, na aprovacao, a despesa.
export { fluxoDoPedido } from "./fluxoDoPedido";
export { notificarPrazos } from "./notificarPrazos";
export {
  lembrarCadastroIncompleto, resumoDeCadastros, prazosDaBolsa, avisarCGdeCoordTema, avisarContratoAVencer, lembrarDadosDaRede,
  lembrarBeneficiarioDaFicha,
} from "./notificarCadastros";
