/**
 * mailer.ts — transporte de e-mail da codebase capes-global.
 *
 * Mesmo transporte de `pedidoNotify` (codebase `atendimento`): Gmail API
 * autenticada por OAuth2 com refresh token de uma conta-ponte. Nao ha SMTP nem
 * nodemailer no projeto.
 *
 * O remetente aqui NAO e' o mesmo da codebase `atendimento`: as notificacoes
 * do CAPES-Global saem como Qaleph Tecnologia, a fornecedora, e nao como
 * DAF/PRPG/UFG. Ver a nota em FROM_EMAIL.
 *
 * As credenciais vem de tres params: GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET e
 * GMAIL_REFRESH_TOKEN. (No repositorio de origem havia irmaos gmail/sheets/
 * drive que consumiam os mesmos params; nenhum deles veio na separacao, entao
 * aqui este e' o unico consumidor.)
 *
 * ATENCAO ao deploy: firebase-tools resolve dotenv POR DIRETORIO DE SOURCE.
 * Neste repositorio ha uma codebase so' — firebase.json aponta
 * source: "functions", codebase: "default" —, e o arquivo lido e' entao
 * `functions/.env`. Sem ele o deploy para e pergunta os valores no terminal, e
 * falha em modo nao-interativo. (O texto anterior descrevia o arranjo do
 * repositorio antigo, com `source: functions/capes-global` convivendo com a
 * codebase `atendimento`; nada disso existe aqui.)
 *
 * O remetente NAO e param, e constante — igual a pedidoNotify.ts e
 * latoNotify.ts. Nao adianta usar defineString com `default` aqui: em
 * firebase-functions 7.x o default e apenas o valor sugerido no prompt de
 * deploy, nao um fallback de runtime (StringParam.runtimeValue() devolve
 * `process.env[nome] || ""`), entao sem .env o remetente sairia vazio.
 *
 * NOTA: este arquivo foi RECRIADO. O `.gitignore` da codebase tinha a regra
 * `lib/` sem barra inicial, que casava tanto o build da raiz quanto
 * `src/lib/` — os fontes compartilhados nunca foram commitados e se
 * perderam. A regra virou `/lib/`.
 */

import { google } from "googleapis";
import { defineString } from "firebase-functions/params";
import * as functions from "firebase-functions";
import { SITE_URL } from "./site";
import { FONTE, COR, ESPACO } from "./estilo";

// OAuth2 — a conta que gerou o GMAIL_REFRESH_TOKEN precisa de "Enviar como"
// verificado para o FROM_EMAIL. Os tres params sao os mesmos consumidos por
// functions/src/lib/{gmail,sheets,drive}.ts.
const GMAIL_CLIENT_ID = defineString("GMAIL_CLIENT_ID");
const GMAIL_CLIENT_SECRET = defineString("GMAIL_CLIENT_SECRET");
const GMAIL_REFRESH_TOKEN = defineString("GMAIL_REFRESH_TOKEN");

// Remetente cravado, como em `pedidoNotify.ts` e `latoNotify.ts`. Ver a nota
// sobre defineString/default no cabecalho.
//
// Quem envia e' a Qaleph Tecnologia, fornecedora do sistema — nao a UFG. O
// CAPES-Global.edu e' vendido a redes de varias universidades, e cada rede e'
// de uma instituicao diferente: assinar as notificacoes como DAF/PRPG/UFG
// dizia ao destinatario que a mensagem vinha de uma das concorrentes dele.
//
// ATENCAO: a conta que gerou o GMAIL_REFRESH_TOKEN — hoje ruth@qaleph.com —
// precisa ter ESTE endereco com "Enviar como" VERIFICADO no Gmail. Criar
// global@qaleph.com como GRUPO do Google nao basta: grupo nao vira alias de
// envio sozinho, a verificacao e' um passo separado. Sem ela a API recusa o
// envio, e `sendEmail` engole a falha por desenho — as notificacoes parariam
// em silencio, que e' o pior modo de falha possivel aqui.
// Conferir em Gmail > Configuracoes > Contas > Enviar e-mail como.
const FROM_EMAIL = "global@qaleph.com";
// O nome do remetente e' o do SISTEMA, e so' ele.
//
// Era "CAPES-Global · Qaleph Tecnologia": dois nomes e um separador para dizer
// uma coisa. O remetente e' o primeiro campo que a pessoa le na caixa de
// entrada, e cliente de e-mail corta o que passa de uns 25 caracteres — no
// celular aquilo chegava partido no meio, virando um fragmento que nao era nem
// o sistema nem a empresa. Nome curto sobrevive ao corte.
//
// A razao de NAO assinar como UFG continua valendo (nota acima); o que mudou e'
// que a fornecedora nao precisa aparecer no remetente para isso. Ela aparece no
// rodape, que e' onde se procura quem responde pelo sistema.
const FROM_NAME = "Global.Qaleph";

/** Endereco de contato no rodape — o mesmo do remetente. */
const CONTATO = "global@qaleph.com";

// A paleta, as familias e o ritmo vivem em `estilo.ts` — ver la' a direcao
// inteira e por que serifa na leitura e sans no sistema.

/**
 * Destino do link quando quem chama nao informa outro.
 *
 * Cada rede tem o proprio endereco (/{nome}/painel), e os call sites que sabem
 * de qual rede se trata passam o dele. Este e' so' o porto de chegada de quem
 * nao sabe. Vem de `site.ts` — ver la por que nao mora em `notificar.ts`.
 */

/**
 * Cria um cliente Gmail autenticado via OAuth2.
 * Espelha `functions/src/lib/gmail.ts` — inclusive o redirect do
 * OAuth Playground, que e o registrado no cliente OAuth do GCP.
 */
function getGmailClient() {
  const oauth2 = new google.auth.OAuth2(
    GMAIL_CLIENT_ID.value(),
    GMAIL_CLIENT_SECRET.value(),
    "https://developers.google.com/oauthplayground"
  );

  oauth2.setCredentials({
    refresh_token: GMAIL_REFRESH_TOKEN.value(),
  });

  return google.gmail({ version: "v1", auth: oauth2 });
}

/**
 * Monta o e-mail RFC 2822 ja codificado em Base64 URL-safe, como a Gmail API
 * espera em `requestBody.raw`.
 *
 * Subject e From passam por RFC 2047 quando tem caractere fora do ASCII
 * imprimivel; o corpo vai em base64 quebrado a cada 76 chars (RFC 2045) para
 * sobreviver a relay que nao anuncia 8BITMIME.
 */
function buildRawEmail(opts: {
  from: string;
  to: string;
  subject: string;
  htmlBody: string;
}): string {
  const encodeHeader = (s: string) =>
    `=?UTF-8?B?${Buffer.from(s, "utf-8").toString("base64")}?=`;

  // CR/LF fora de um header terminam o header e comecam outro: um endereco com
  // "\r\nBcc: ..." injetaria cabecalho no e-mail enviado.
  //
  // O endereco NAO e' gravado pelo proprio dono — nao existe `match /usuarios`
  // em firestore.rules, e o texto antigo daqui citava uma permissao
  // `docId == request.auth.uid` que nunca existiu. As tres origens reais sao
  // `redes/{rede}/membros` (notificar.ts), `usuarios/{uid}` escrito pelo
  // servidor (notificarCG.ts) e a ficha do beneficiario. Em todas elas quem
  // digita e' alguem com poder de cadastro — o que reduz o risco, mas nao o
  // zera: continua sendo entrada humana chegando a um header.
  //
  // Nenhum endereco ou assunto legitimo contem CR/LF, entao remover e
  // inofensivo para o caso normal.
  const semQuebra = (s: string) => String(s == null ? "" : s).replace(/[\r\n]+/g, " ").trim();

  const to = semQuebra(opts.to);
  const from = semQuebra(opts.from);
  const subject = semQuebra(opts.subject);

  const subjectEncoded = /[^\x20-\x7E]/.test(subject)
    ? encodeHeader(subject)
    : subject;

  const fromEncoded = /[^\x20-\x7E]/.test(from)
    ? from.replace(
        /^(.+?)(\s*<)/,
        (_m: string, nome: string, abre: string) => encodeHeader(nome) + abre
      )
    : from;

  const bodyBase64 = Buffer.from(opts.htmlBody, "utf-8").toString("base64");
  const bodyEncoded = bodyBase64.match(/.{1,76}/g)?.join("\r\n") || bodyBase64;

  const raw = [
    `From: ${fromEncoded}`,
    `To: ${to}`,
    `Subject: ${subjectEncoded}`,
    "MIME-Version: 1.0",
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    bodyEncoded,
  ].join("\r\n");

  return Buffer.from(raw, "utf-8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/**
 * Envolve o corpo no layout padrao: faixa com o nome de quem envia, titulo,
 * corpo (HTML pronto, montado por quem chama) e rodape com o link de volta ao
 * sistema e o endereco de contato.
 *
 * Sem imagem nenhuma: e-mail com logo remota vira quadrado vazio na metade dos
 * clientes, que bloqueiam imagem externa por padrao. A assinatura e' texto.
 *
 * `corpo` entra sem escape — os call sites montam o HTML deles.
 */
export function buildHtml(
  titulo: string,
  corpo: string,
  linkUrl: string = SITE_URL
): string {
  // Layout em <table>, e nao em <div>: o Outlook para Windows renderiza com o
  // motor do Word, que ignora boa parte do box model. Tabela e' o unico
  // container que se comporta igual em todo cliente de e-mail.
  return `
<div style="margin:0;padding:32px 14px;background:${COR.fundo};">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"
         style="max-width:640px;margin:0 auto;border-collapse:collapse;background:${COR.papel};border:1px solid ${COR.linha};">
    <tr>
      <td style="padding:28px ${ESPACO.margem} 24px;background:${COR.marca};">
        <div style="font-family:${FONTE.sans};font-size:14px;font-weight:600;line-height:1;letter-spacing:1.7px;text-transform:uppercase;color:#ffffff;">Global.Qaleph</div>
        <!-- O selo. Um filete de 44px, e a unica coisa quente na faixa. -->
        <div style="width:44px;height:2px;background:${COR.selo};font-size:0;line-height:0;margin-top:15px;">&nbsp;</div>
      </td>
    </tr>
    <tr>
      <td style="padding:${ESPACO.margem} ${ESPACO.margem} 8px;">
        <h1 style="margin:0 0 ${ESPACO.bloco};font-family:${FONTE.serifa};font-size:27px;font-weight:400;line-height:1.25;color:${COR.marca};">${titulo}</h1>
        ${corpo}
      </td>
    </tr>
    <tr>
      <td style="padding:22px ${ESPACO.margem} 28px;border-top:1px solid ${COR.linha};background:${COR.painel};">
        <div style="font-family:${FONTE.sans};font-size:13px;line-height:1.6;">
          <a href="${linkUrl}" style="color:${COR.destaque};font-weight:600;text-decoration:none;">Acessar o sistema</a>
        </div>
        <div style="margin-top:8px;font-family:${FONTE.sans};font-size:12px;line-height:1.65;color:${COR.tintaSuave};">
          Mensagem automática do sistema Global.Qaleph. Dúvidas:
          <a href="mailto:${CONTATO}" style="color:${COR.destaque};text-decoration:none;">${CONTATO}</a>
        </div>
      </td>
    </tr>
  </table>
</div>`;
}

/**
 * Envia um e-mail HTML pela Gmail API. Devolve `true` se saiu.
 *
 * Falha de envio NAO propaga por excecao: um destinatario com endereco
 * invalido nao pode derrubar o restante de um lote de notificacoes. Mas o
 * resultado VOLTA, e quem chama decide o que fazer com ele.
 *
 * Antes esta funcao devolvia `void`, e o silencio era total: `enviarConvite`
 * marcava "enviado" fixo, a callable devolvia `convite_enviado: true` e a tela
 * escrevia "Convite enviado para fulano" — sem que nada disso tivesse sido
 * verificado. Quem cadastrava ficava esperando resposta de um e-mail que podia
 * nunca ter saido, e o convite e' o unico aviso que a pessoa tem de que existe
 * uma area dela. Pior: o modo de falha mais provavel (remetente sem "Enviar
 * como" verificado) derruba TODAS as mensagens de uma vez, e mesmo assim toda
 * tela do sistema continuava dizendo que estava tudo certo.
 *
 * Quem envia em lote (`enviarNotificacao`) continua ignorando o retorno de
 * proposito — ali o certo e' seguir para o proximo destinatario.
 */
export async function sendEmail(
  to: string,
  subject: string,
  htmlBody: string
): Promise<boolean> {
  if (!to) return false;
  try {
    const gmail = getGmailClient();
    const raw = buildRawEmail({
      from: `${FROM_NAME} <${FROM_EMAIL}>`,
      to,
      subject,
      htmlBody,
    });
    await gmail.users.messages.send({
      userId: "me",
      requestBody: { raw },
    });
    functions.logger.info(`[mailer] e-mail enviado a ${to}: ${subject}`);
    return true;
  } catch (err) {
    // Recusa por remetente nao autorizado e' a falha mais provavel logo depois
    // de trocar o FROM, e a mais dificil de reconhecer: a Gmail API responde
    // um 400 generico, e como esta funcao nao propaga erro, TODA notificacao
    // do sistema para sem que nada apareca na tela. Vale gastar tres linhas
    // dizendo o que fazer, em vez de deixar o erro cru no log.
    const msg = err instanceof Error ? err.message : String(err);
    if (/sendAs|from.*address|not.*authorized|Invalid From|delegation/i.test(msg)) {
      functions.logger.error(
        `[mailer] O remetente ${FROM_EMAIL} NAO esta autorizado nesta conta do ` +
        "Gmail, e nenhuma notificacao vai sair enquanto isso durar. " +
        "Va em Gmail > Configuracoes > Contas e importacao > Enviar e-mail como, " +
        `acrescente ${FROM_EMAIL} e conclua a verificacao. Erro cru: ${msg}`,
      );
      return false;
    }
    functions.logger.error(`[mailer] falha ao enviar a ${to}:`, err);
    return false;
  }
}
