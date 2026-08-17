/**
 * notificar.ts — caminho unico de aviso do CAPES-Global multi-rede.
 *
 * Quem precisa avisar alguem chama `notificar()` e para de pensar em
 * destinatario, escape e transporte. O helper resolve as tres coisas:
 *
 *   1. QUEM   — le `redes/{rede}/membros` (a colecao nova; os vinculos
 *               legados em `usuarios.capes_global_vinculos` nao valem aqui)
 *               e filtra por papel, mantendo so quem esta ativo.
 *   2. ONDE   — grava `usuarios/{uid}/notificacoes` (in-app) E dispara
 *               e-mail por `lib/mailer.ts`. As duas coisas, sempre, para o
 *               aviso nao depender de o e-mail ter chegado.
 *   3. COMO   — monta o HTML com blocos que ja escapam o que veio do banco.
 *
 * Duas coisas que o codigo de notificacao mais antigo erra e que aqui NAO se
 * repetem:
 *
 *   * ESCAPE. `pedidoNotify.ts` interpola motivo de devolucao, nome de
 *     documento e justificativa direto no HTML. Sao textos digitados por
 *     usuario; um `<img onerror>` num motivo de devolucao vira HTML no e-mail
 *     de quem recebe. Aqui todo valor de banco passa por `esc()`, e os blocos
 *     (`tabela`, `lista`, `paragrafo`) escapam por construcao — o call site
 *     nao precisa lembrar.
 *
 *   * LINK. O sistema antigo tinha um mapa fixo com riuds/uniclima/gaia: rede
 *     nova cadastrada por `criarRede` cairia no fallback e o e-mail sairia
 *     apontando para a home. Aqui o endereco e derivado do slug —
 *     `global.qaleph.com/{rede}/{modulo}` — entao qualquer rede futura funciona
 *     sem tocar em codigo.
 *
 * Falha de um destinatario nao derruba o lote: cada envio tem try/catch
 * proprio, como em `notificarCG.ts`. Um endereco invalido no cadastro nao pode
 * impedir que os outros membros do comite sejam avisados.
 */

import * as functions from "firebase-functions";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "./firebase";
import { sendEmail, buildHtml } from "./mailer";
import { FONTE, COR, ESPACO } from "./estilo";
import type { Membro, Papel } from "./membros";

// Reexportado porque varios modulos ja o importavam daqui; a definicao mora em
// `site.ts` para nao fechar ciclo com `mailer.ts`.
export { SITE_URL } from "./site";
import { SITE_URL } from "./site";

// ═══════════════════════════════════════════════════════════════
// Escape e blocos de HTML
// ═══════════════════════════════════════════════════════════════

/**
 * Escapa para contexto de texto HTML. Inclui aspa simples porque os blocos
 * abaixo tambem montam atributos, e um `'` solto ali fecharia o atributo.
 */
export function esc(v: unknown): string {
  return String(v ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c] as string));
}

/** O estilo da prosa: serifa, 16px, entrelinha larga. Ver `estilo.ts`. */
const PROSA = `margin:0 0 ${ESPACO.paragrafo};font-family:${FONTE.serifa};`
  + `font-size:16px;line-height:1.75;color:${COR.tinta};`;

/**
 * Rotulo de sistema: sans, caixa alta, entreletra aberta, corpo pequeno.
 *
 * O par com a serifa e' o que separa as duas camadas do e-mail — o que e'
 * documento se le em serifa, o que e' etiqueta do sistema se le em sans.
 */
const ROTULO = `font-family:${FONTE.sans};font-size:11px;font-weight:600;`
  + "line-height:1.4;letter-spacing:1.2px;text-transform:uppercase;";

/** Paragrafo de texto corrido. O texto entra escapado. */
export function paragrafo(texto: string): string {
  return `<p style="${PROSA}">${esc(texto)}</p>`;
}

/**
 * Paragrafo com HTML ja montado por quem chama — usado quando o texto tem
 * enfase. Quem usa e responsavel por passar os pedacos de banco por `esc()`.
 */
export function paragrafoHtml(html: string): string {
  return `<p style="${PROSA}">${html}</p>`;
}

/**
 * Ficha rotulo/valor. Linha com valor vazio some — pedido sem tema nao
 * precisa de uma linha "Tema: —" ocupando espaco.
 *
 * Era um bloco de celulas com fundo cinza, que num e-mail le-se como planilha.
 * Aqui vira o que de fato e': o cabecalho de um documento. Filete fino
 * separando as linhas, rotulo em sans de caixa alta a esquerda, valor em
 * serifa — a mesma divisao do resto da peca.
 */
export function tabela(linhas: Array<[string, unknown]>): string {
  const validas = linhas.filter(
    ([, v]) => v !== null && v !== undefined && String(v).trim() !== "");
  if (!validas.length) return "";

  const corpo = validas.map(([rotulo, valor], i) => {
    // A ultima linha fecha a ficha embaixo; as demais so' abrem em cima, para
    // nao dobrar filete entre duas linhas vizinhas.
    const fim = i === validas.length - 1
      ? `border-bottom:1px solid ${COR.linha};` : "";
    const cel = `padding:12px 0;border-top:1px solid ${COR.linha};${fim}vertical-align:top;`;
    return `
    <tr>
      <td style="${cel}width:34%;padding-right:16px;${ROTULO}color:${COR.tintaSuave};">${esc(rotulo)}</td>
      <td style="${cel}font-family:${FONTE.serifa};font-size:16px;line-height:1.5;color:${COR.tinta};white-space:pre-wrap;">${esc(valor)}</td>
    </tr>`;
  }).join("");

  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"`
    + ` style="width:100%;border-collapse:collapse;margin:${ESPACO.bloco} 0;">${corpo}</table>`;
}

/** Lista de itens. `detalhe` sai depois de dois-pontos, quando houver. */
export function lista(itens: Array<{ rotulo: unknown; detalhe?: unknown }>): string {
  const li = itens
    .filter((i) => i && String(i.rotulo ?? "").trim() !== "")
    .map((i) => {
      const det = String(i.detalhe ?? "").trim();
      return `<li style="margin-bottom:8px;"><strong>${esc(i.rotulo)}</strong>`
        + `${det ? `: ${esc(det)}` : ""}</li>`;
    }).join("");
  if (!li) return "";
  return `<ul style="margin:12px 0 0;padding-left:20px;font-family:${FONTE.serifa};`
    + `font-size:15.5px;line-height:1.7;color:${COR.tinta};">${li}</ul>`;
}

/**
 * "rede X" sem repetir a palavra quando o nome ja' a carrega.
 *
 * O nome cadastrado costuma ser "Rede GAIA", e os textos escreviam
 * `a rede ${nome}`: o convite saia com "Seu acesso à rede Rede GAIA" — no
 * assunto e mais duas vezes no corpo. Quem le nao pensa "o template
 * concatenou"; pensa que o sistema e' mal feito, e essa e' literalmente a
 * primeira impressao que a pessoa tem dele.
 *
 * Quem passar "GAIA" continua recebendo "rede GAIA". Quem passar "Rede GAIA"
 * recebe "Rede GAIA".
 */
export function comRede(nome: unknown): string {
  const limpo = String(nome ?? "").trim();
  if (!limpo) return "rede";
  return /^redes?\b/i.test(limpo) ? limpo : `rede ${limpo}`;
}

export type Tom = "alerta" | "aviso" | "ok" | "info";

/**
 * Os tres primeiros tons SIGNIFICAM alguma coisa: vermelho e' problema, ambar e'
 * prazo se aproximando, verde e' aprovado. Sao lidos assim nas notificacoes de
 * pedido e de prestacao de contas, e mexer neles mudaria o recado.
 *
 * `info` existe porque faltava um tom NEUTRO. O convite usava "ok" na caixa
 * "Como entrar" e "aviso" na "Por onde comecar" — verde e ambar sem que nada
 * tivesse sido aprovado nem estivesse vencendo. Alem de dizer o que nao era, o
 * par verde-e-ambar brigava com o azul do resto do e-mail. `info` e' o azul da
 * hero, e nao promete nada.
 */
const CORES: Record<Tom, { fundo: string; borda: string; texto: string }> = {
  alerta: { fundo: "#FDF3F3", borda: "#C62828", texto: "#B02121" },
  aviso: { fundo: "#FDF8EC", borda: "#C98A08", texto: "#8A5D07" },
  ok: { fundo: "#F1F8F2", borda: "#2E7D32", texto: "#26682A" },
  info: { fundo: COR.painel, borda: COR.destaque, texto: COR.destaque },
};

/**
 * Bloco destacado. `conteudoHtml` vem dos blocos acima, ja escapados.
 *
 * Era um retangulo pastel arredondado com borda de todos os lados — o desenho
 * de "callout" de documentacao de software, que num oficio institucional soa
 * como aviso de aplicativo. Agora e' um painel com filete grosso so' na
 * esquerda: a mesma marcacao de margem que um parecer usa para dizer "este
 * trecho e' o que importa", e que nao rouba a atencao do texto ao redor.
 *
 * O titulo vira rotulo de sistema — sans, caixa alta, entreletra aberta —
 * porque ele nomeia uma secao, nao continua a leitura.
 *
 * As cores ficaram mais escuras: as pastilhas anteriores vinham do Material
 * 2014 e o texto ambar (#F57F17) dava 2,9:1 sobre o proprio fundo. Estas
 * passam de 4,5:1.
 */
export function destaque(titulo: string, conteudoHtml: string, tom: Tom = "aviso"): string {
  const c = CORES[tom];
  return `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"
       style="width:100%;border-collapse:collapse;margin:${ESPACO.secao} 0;">
  <tr>
    <td style="padding:24px 26px;background:${c.fundo};border-left:3px solid ${c.borda};">
      <div style="${ROTULO}color:${c.texto};margin-bottom:14px;">${esc(titulo)}</div>
      ${conteudoHtml}
    </td>
  </tr>
</table>`;
}

/** Tabela com cabecalho — para o resumo de prazos, que tem varias colunas. */
export function grade(cabecalho: string[], linhas: Array<unknown[]>): string {
  if (!linhas.length) return "";
  const th = cabecalho.map((c) =>
    `<th style="padding:6px 8px;border:1px solid #e0e0e0;text-align:left;background:#f5f5f5;">${esc(c)}</th>`).join("");
  const tr = linhas.map((l) =>
    `<tr>${l.map((celula) =>
      `<td style="padding:6px 8px;border:1px solid #e0e0e0;vertical-align:top;">${esc(celula)}</td>`).join("")}</tr>`).join("");
  return `<table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0 16px;"><tr>${th}</tr>${tr}</table>`;
}

// ═══════════════════════════════════════════════════════════════
// Enderecos
// ═══════════════════════════════════════════════════════════════

/**
 * Endereco de um modulo da rede: `global.qaleph.com/{rede}/{modulo}`.
 *
 * Derivado do slug de proposito. O sistema antigo mantinha um mapa com tres
 * redes conhecidas; toda rede vendida depois disso precisaria de deploy para
 * receber um link certo no e-mail.
 *
 * O slug e sanitizado porque ele vem do parametro do gatilho (id de documento,
 * que aceita mais caracteres do que `criarRede` valida) e vai parar dentro de
 * uma URL em HTML.
 *
 * O MODULO aceita subcaminho — `dimensao/mobilidade`. Ate aqui a barra caia na
 * mesma faxina do slug, e `urlModulo(rede, "dimensao/mobilidade")` devolvia
 * `/{rede}/dimensaomobilidade`: uma URL invalida, sem erro e sem log, dentro de
 * um e-mail que existe justamente para levar alguem ate' aquela tela. Quem
 * chamava se defendia com `.split("/")[0]`, que troca o link errado por um link
 * incompleto — `/{rede}/dimensao` sem slug e' a tela "Dimensao nao encontrada".
 *
 * A barra passa, mas so' como separador: segmento vazio e `..` saem, para um
 * rotulo mal digitado nao virar caminho para fora do modulo.
 */
export function urlModulo(
  rede: string,
  modulo = "painel",
  query?: Record<string, string | number | null | undefined>,
): string {
  const slug = String(rede || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  const mod = String(modulo || "painel").toLowerCase()
    .split("/")
    .map((p) => p.replace(/[^a-z0-9-]/g, ""))
    .filter((p) => p !== "")
    .join("/");
  const base = `${SITE_URL}/${slug}/${mod || "painel"}`;
  const qs = Object.entries(query || {})
    .filter(([, v]) => v !== null && v !== undefined && String(v) !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");
  return qs ? `${base}?${qs}` : base;
}

// ═══════════════════════════════════════════════════════════════
// Rede
// ═══════════════════════════════════════════════════════════════

export interface RedeInfo {
  id: string;
  nome: string;
  sigla: string;
}

/**
 * Cache do doc da rede pelo tempo de vida da instancia. Uma varredura de
 * prazos avisa dezenas de pessoas da mesma rede; sem cache seria uma leitura
 * do doc da rede por destinatario. Sigla e nome mudam praticamente nunca, e o
 * pior efeito de uma leitura velha e uma sigla desatualizada no assunto.
 */
const cacheRede = new Map<string, RedeInfo>();

export async function getRedeInfo(rede: string): Promise<RedeInfo> {
  const emCache = cacheRede.get(rede);
  if (emCache) return emCache;

  const snap = await db.collection("redes").doc(rede).get();
  const d = (snap.data() || {}) as { nome?: string; sigla?: string };
  const info: RedeInfo = {
    id: rede,
    nome: d.nome || rede,
    sigla: d.sigla || rede.toUpperCase(),
  };
  cacheRede.set(rede, info);
  return info;
}

// ═══════════════════════════════════════════════════════════════
// Destinatarios
// ═══════════════════════════════════════════════════════════════

export interface Destinatario {
  /** null para quem so tem e-mail (solicitante externo, contato do pedido). */
  uid: string | null;
  nome: string;
  email: string;
  papel?: Papel | null;
}

export interface MembroAtivo extends Destinatario {
  uid: string;
  papel: Papel;
  tema_id?: string | null;
  projeto_id?: string | null;
}

/**
 * Membros ativos da rede.
 *
 * Filtra `ativo == true` no servidor e o papel em memoria: combinar a
 * igualdade com `papel in [...]` exigiria indice composto, e a colecao tem
 * dezenas de documentos por rede, nao milhares. Um indice a menos para criar
 * em cada cliente novo.
 */
export async function listarMembrosAtivos(rede: string): Promise<MembroAtivo[]> {
  const snap = await db.collection("redes").doc(rede).collection("membros")
    .where("ativo", "==", true).get();

  return snap.docs.map((d) => {
    const m = d.data() as Membro;
    return {
      uid: m.uid || d.id,
      nome: m.nome || m.email || d.id,
      email: String(m.email || "").trim(),
      papel: m.papel,
      tema_id: m.tema_id ?? null,
      projeto_id: m.projeto_id ?? null,
    };
  });
}

export interface AlvoNotificacao {
  rede: string;
  /** Papeis que devem receber. Vazio = so `uids` e `extras`. */
  papeis?: Papel[];
  /** Uids especificos, mesmo que o papel nao esteja na lista. */
  uids?: Array<string | null | undefined>;
  /** Quem nao tem vinculo de membro (ex.: contato do pedido). So e-mail. */
  extras?: Array<{ uid?: string | null; nome?: string | null; email?: string | null }>;
  /** Nao notificar estes uids — tipicamente quem executou a acao. */
  excluir?: Array<string | null | undefined>;
  /** Escopo: coord_tema/coord_projeto so recebem o que e da area deles. */
  tema_id?: string | null;
  projeto_id?: string | null;
  /** Reaproveita a leitura de membros quando o chamador ja a fez. */
  membros?: MembroAtivo[];
}

/**
 * Coord. de Tema e Coord. de Projeto recebem so o que e da area deles. Mandar
 * o pedido de um tema para o coordenador de outro e vazamento entre equipes da
 * mesma rede — e o alvo perde a serventia se todo aviso chega a todos.
 * Sem escopo declarado pelo chamador, nao ha o que restringir.
 */
function respeitaEscopo(m: MembroAtivo, alvo: AlvoNotificacao): boolean {
  if (m.papel === "coord_tema" && alvo.tema_id && m.tema_id && m.tema_id !== alvo.tema_id) {
    return false;
  }
  if (m.papel === "coord_projeto" && alvo.projeto_id && m.projeto_id && m.projeto_id !== alvo.projeto_id) {
    return false;
  }
  return true;
}

/**
 * Resolve a lista final, sem repetidos.
 *
 * A deduplicacao e por uid E por e-mail: a mesma pessoa pode entrar como
 * membro (com uid) e como contato do pedido (so e-mail), e receber o mesmo
 * aviso duas vezes ensina o destinatario a ignorar o remetente.
 */
export async function resolverDestinatarios(alvo: AlvoNotificacao): Promise<Destinatario[]> {
  const excluir = new Set((alvo.excluir || []).filter(Boolean).map(String));
  const uidsPedidos = new Set((alvo.uids || []).filter(Boolean).map(String));
  const papeis = alvo.papeis || [];

  const saida: Destinatario[] = [];
  const uidsVistos = new Set<string>();
  const emailsVistos = new Set<string>();

  if (papeis.length || uidsPedidos.size) {
    const membros = alvo.membros ?? (await listarMembrosAtivos(alvo.rede));
    for (const m of membros) {
      if (excluir.has(m.uid)) continue;

      const porUid = uidsPedidos.has(m.uid);
      const porPapel = papeis.includes(m.papel) && respeitaEscopo(m, alvo);
      if (!porUid && !porPapel) continue;

      if (uidsVistos.has(m.uid)) continue;
      uidsVistos.add(m.uid);
      if (m.email) emailsVistos.add(m.email.toLowerCase());
      saida.push({ uid: m.uid, nome: m.nome, email: m.email, papel: m.papel });
    }
  }

  for (const e of alvo.extras || []) {
    const uid = e?.uid ? String(e.uid) : null;
    const email = String(e?.email || "").trim();
    const chaveEmail = email.toLowerCase();

    if (uid && excluir.has(uid)) continue;
    if (uid && uidsVistos.has(uid)) continue;
    if (chaveEmail && emailsVistos.has(chaveEmail)) continue;
    if (!uid && !email) continue;

    if (uid) uidsVistos.add(uid);
    if (chaveEmail) emailsVistos.add(chaveEmail);
    saida.push({ uid, nome: String(e?.nome || email || uid || "").trim(), email });
  }

  return saida;
}

// ═══════════════════════════════════════════════════════════════
// Envio
// ═══════════════════════════════════════════════════════════════

export interface Mensagem {
  /** Classifica a notificacao in-app (ex.: 'pedido_aprovado'). */
  tipo: string;
  titulo: string;
  /** Assunto do e-mail. Cai no titulo quando nao informado. */
  assunto?: string;
  /** Texto puro do aviso in-app — sem HTML, aparece no sino. */
  resumo: string;
  /** Corpo do e-mail, montado com os blocos deste arquivo. */
  corpoHtml: string;
  link: string;
  /** Dados extras guardados na notificacao in-app (ex.: pedido_id). */
  meta?: Record<string, unknown>;
}

/**
 * Grava o aviso in-app e manda o e-mail, um destinatario por vez.
 *
 * Devolve quantos foram processados sem erro. Nao e "quantos e-mails
 * chegaram": `sendEmail` engole a falha de envio de proposito, para um
 * endereco morto no cadastro nao interromper o lote.
 */
export async function enviarNotificacao(
  rede: string,
  destinatarios: Destinatario[],
  msg: Mensagem,
): Promise<number> {
  let ok = 0;

  for (const d of destinatarios) {
    try {
      if (d.uid) {
        // Dentro da rede, sob o membro — nao em `usuarios/{uid}/notificacoes`.
        //
        // A colecao `usuarios` e' global a todos os inquilinos, e nao ha' um
        // so' `match /usuarios` em firestore.rules: o padrao do Firestore e'
        // negar, entao o aviso era gravado e NUNCA podia ser lido por ninguem.
        // Escrita paga, sem leitor.
        //
        // Aqui ele fica na subarvore da rede, coberto pela regra que so' deixa
        // o proprio dono ler e marcar como lida, e some junto com a rede
        // quando um cliente e' removido — que e' a promessa de isolamento do
        // produto.
        await db.collection("redes").doc(rede)
          .collection("membros").doc(d.uid)
          .collection("notificacoes").add({
            tipo: msg.tipo,
            titulo: msg.titulo,
            mensagem: msg.resumo,
            link: msg.link,
            rede,
            lida: false,
            created_at: FieldValue.serverTimestamp(),
            ...(msg.meta ? { meta: msg.meta } : {}),
          });
      }

      if (d.email) {
        const saudacao = paragrafoHtml(
          `Prezado(a) <strong>${esc(d.nome || d.email)}</strong>,`,
        );
        await sendEmail(
          d.email,
          msg.assunto || msg.titulo,
          buildHtml(msg.titulo, saudacao + msg.corpoHtml, msg.link),
        );
      }

      ok++;
    } catch (err) {
      functions.logger.error(
        `[notificar] falha ao notificar ${d.uid || d.email} (${msg.tipo}):`, err,
      );
    }
  }

  return ok;
}

/**
 * Resolve os destinatarios e envia. E este o ponto de entrada normal.
 *
 * Zero destinatario vira warning, nao silencio: fila de aprovacao sem nenhum
 * membro ativo de Comite Administrativo e defeito de cadastro da rede, e o
 * sintoma so aparece se o log disser.
 */
export async function notificar(alvo: AlvoNotificacao, msg: Mensagem): Promise<number> {
  const destinatarios = await resolverDestinatarios(alvo);

  if (!destinatarios.length) {
    functions.logger.warn(
      `[notificar] nenhum destinatario para tipo=${msg.tipo} rede=${alvo.rede} papeis=${(alvo.papeis || []).join(",")}`,
    );
    return 0;
  }

  const ok = await enviarNotificacao(alvo.rede, destinatarios, msg);
  functions.logger.info(
    `[notificar] tipo=${msg.tipo} rede=${alvo.rede} destinatarios=${destinatarios.length} ok=${ok}`,
  );
  return ok;
}

// ═══════════════════════════════════════════════════════════════
// Formatacao de valores de banco
// ═══════════════════════════════════════════════════════════════

export function fmtValor(v: unknown): string {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return "";
  return "R$ " + n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Aceita 'AAAA-MM-DD', Date e Timestamp — os tres aparecem no banco.
 *
 * O timestamp e lido em UTC. Prazo gravado como timestamp neste projeto usa
 * meia-noite UTC como marcador de data (ver `execucaoFinanceira`); ler em Sao
 * Paulo daria 21h do dia anterior e a data exibida andaria um dia para tras.
 */
export function fmtData(v: unknown): string {
  if (!v) return "";
  if (typeof v === "string") {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v.trim());
    return m ? `${m[3]}/${m[2]}/${m[1]}` : v.trim();
  }
  const comToDate = v as { toDate?: () => Date };
  const d = typeof comToDate?.toDate === "function" ? comToDate.toDate() : new Date(v as string);
  if (isNaN(d.getTime())) return "";
  const iso = d.toISOString().slice(0, 10).split("-");
  return `${iso[2]}/${iso[1]}/${iso[0]}`;
}
