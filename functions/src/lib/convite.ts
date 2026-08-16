/**
 * convite.ts — o e-mail que a pessoa recebe quando é cadastrada numa rede.
 *
 * Cadastrar sem avisar não serve de nada: a pessoa não sabe que existe uma
 * área dela, e o Comitê Administrativo fica reenviando link no WhatsApp.
 *
 * O convite não carrega credencial. Ele leva ao endereço da rede, e quem
 * autentica é o próprio portão de acesso, com Google ou com link por e-mail.
 * Mandar um link de sessão por e-mail transformaria a caixa postal em chave —
 * e-mail encaminhado viraria acesso concedido.
 *
 * Falha de envio não derruba o cadastro: a pessoa está vinculada mesmo que o
 * e-mail não saia, e o Comitê Administrativo vê o vínculo na tela. O contrário
 * — abortar o cadastro porque o SMTP piscou — seria pior.
 */

import { sendEmail, buildHtml } from "./mailer";
import { esc, paragrafo, tabela, destaque, comRede } from "./notificar";
import { SITE_URL } from "./site";
import type { Papel } from "./membros";
import PASSOS from "./passos.json";

const NOME_DO_PAPEL: Record<Papel, string> = {
  comite_administrativo: "Comitê Administrativo",
  comite_gestor: "Comitê Gestor",
  coord_tema: "Coordenação de Tema",
  coord_projeto: "Coordenação de Projeto",
};

/** O que cada papel vai encontrar quando entrar — evita o "e agora?". */
const PRIMEIRO_PASSO: Record<Papel, string> = {
  comite_administrativo:
    "Você administra a rede no sistema: cadastra o Comitê Gestor e os " +
    "coordenadores, e responde pelos prazos de prestação de contas.",
  comite_gestor:
    "Você acompanha a rede inteira: plano de ação, orçamento, indicadores " +
    "e as peças devidas à CAPES.",
  coord_tema:
    "Você acompanha o seu tema: as ações, as metas, os convênios e as " +
    "bolsas vinculadas a ele.",
  coord_projeto:
    "Você acompanha o seu projeto: a equipe, as bolsas, as missões e a " +
    "produção vinculada a ele.",
};

/**
 * Os passos de quem acabou de ser cadastrado, no papel dele.
 *
 * Vão no convite porque é o momento em que a pessoa está olhando: mandar
 * depois, num segundo e-mail, é mandar para uma caixa que já arquivou o
 * assunto.
 *
 * Antes, só o Comitê Administrativo recebia lista — os outros recebiam uma
 * frase dizendo o que enxergavam, e nada sobre o que fazer. Quem coordena um
 * tema abria o sistema sem saber que o projeto se cadastra dentro do tema, e
 * a resposta virava telefonema para quem administra a rede.
 *
 * A lista sai de `passos.json`, o mesmo arquivo que alimenta o manual de
 * implantação. Se morasse aqui também, o manual e o e-mail passariam a dizer
 * coisas diferentes na primeira correção.
 */
function passosDoPapel(papel: Papel, coordenadora: boolean): string[] {
  const chave = papel === "comite_administrativo" && coordenadora
    ? "comite_administrativo_coordenadora"
    : papel;
  const bloco = (PASSOS as Record<string, { passos?: string[] }>)[chave];
  return bloco && Array.isArray(bloco.passos) ? bloco.passos : [];
}

/**
 * A lista de passos, com folga entre os itens.
 *
 * Era `margin-bottom:6px` e `line-height:1.6`: os passos encostavam uns nos
 * outros e a lista virava um bloco cinza. Quem recebe o convite esta' lendo
 * aquilo pela primeira vez e precisa distinguir onde um passo termina e o
 * proximo comeca — e' a diferenca entre uma lista que se segue e uma que se
 * pula.
 */
function listaNumerada(itens: string[]): string {
  return "<ol style='margin:10px 0 2px;padding-left:22px;font-size:14px;" +
    "line-height:1.75;color:#333'>" +
    itens.map((i) => `<li style='margin-bottom:14px'>${esc(i)}</li>`).join("") +
    "</ol>";
}

export interface DadosConvite {
  email: string;
  nome?: string;
  papel: Papel;
  rede: string;
  redeNome?: string;
  tema?: string | null;
  projeto?: string | null;
  /** IES da pessoa, e a que coordena a rede — juntas decidem os passos. */
  iesOrigem?: string | null;
  iesCoordenadora?: string | null;
}

/** Devolve `true` se o convite saiu. Ver a nota em mailer.ts:sendEmail. */
export async function enviarConvite(d: DadosConvite): Promise<boolean> {
  // A porta de entrada, e nao o painel da rede.
  //
  // O convite mandava `global.qaleph.com/{rede}/painel`. Isso exigia que a
  // pessoa — que acabou de ser cadastrada e nunca viu o sistema — guardasse o
  // endereco especifico dela, e cada rede tinha um. Quem perdesse o e-mail
  // perdia o caminho.
  //
  // Agora a raiz resolve sozinha: entrou, o servidor responde de que redes a
  // pessoa e' e a leva para a certa; se for de duas, ela escolhe; se ainda nao
  // tiver cadastro, recebe ali o que fazer. Um endereco so' para todo mundo, e
  // que continua valendo se ela trocar de rede ou passar a atuar em duas.
  const url = SITE_URL;
  const papel = NOME_DO_PAPEL[d.papel] || d.papel;
  const rede = d.redeNome || d.rede;

  const linhas: Array<[string, unknown]> = [
    ["Rede", rede],
    ["Seu papel", papel],
  ];
  if (d.tema) linhas.push(["Tema", d.tema]);
  if (d.projeto) linhas.push(["Projeto", d.projeto]);
  // Sem "Cadastrado por". A linha expunha o e-mail pessoal de quem operou o
  // cadastro a alguem que ainda nao faz parte da rede, e nao respondia nenhuma
  // pergunta de quem esta' lendo: o que a pessoa precisa saber e' de que rede
  // se trata, qual o papel dela e como entrar. Quem clicou no botao e' assunto
  // da trilha de auditoria, que registra isso no vinculo.

  const corpo =
    paragrafo(
      `${d.nome ? esc(d.nome) + ", v" : "V"}ocê foi cadastrado no sistema de ` +
      `gestão da ${esc(comRede(rede))}, no programa CAPES-Global.edu.`,
    ) +
    tabela(linhas) +
    paragrafo(PRIMEIRO_PASSO[d.papel] || "") +
    destaque(
      "Como entrar",
      `<p style='margin:0 0 8px'>Abra <strong>${esc(SITE_URL)}</strong> e escolha ` +
      "<strong>Entrar com Google</strong> ou <strong>receber um link por " +
      `e-mail</strong>. Use este mesmo endereço de e-mail (${esc(d.email)}) — é ` +
      "por ele que o seu vínculo foi registrado.</p>" +
      // Vale dizer que o endereco e' um so'. Quem recebe o convite nao sabe que
      // o sistema atende varias redes, e a duvida "sera' que esse link e' o
      // meu?" e' o que faz a pessoa nao clicar.
      "<p style='margin:0'>É o mesmo endereço para todo mundo: o sistema " +
      "reconhece a sua rede pelo seu cadastro e leva você direto para ela.</p>",
      "info",
    ) +
    (() => {
      const coordenadora = !!(d.iesOrigem && d.iesCoordenadora &&
        d.iesOrigem === d.iesCoordenadora);
      const passos = passosDoPapel(d.papel, coordenadora);
      return passos.length
        ? destaque("Por onde começar", listaNumerada(passos), "info")
        : "";
    })() +
    paragrafo(
      "Este convite não é uma senha e não dá acesso sozinho: quem autentica " +
      "é o próprio sistema, na hora em que você entra.",
    );

  // O assunto assina com o nome do SISTEMA, nao com o do programa. Era
  // "— CAPES-Global.edu": o programa e' da CAPES e continua citado no corpo,
  // mas quem manda o e-mail e quem a pessoa vai procurar depois e' o
  // Global.Qaleph — o mesmo nome do remetente e do rodape.
  return sendEmail(
    d.email,
    `Seu acesso à ${comRede(rede)} — Global.Qaleph`,
    buildHtml(`Bem-vindo à ${comRede(rede)}`, corpo, url),
  );
}
