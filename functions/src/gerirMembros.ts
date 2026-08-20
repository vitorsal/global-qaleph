/**
 * gerirMembros.ts — cadastro, alteracao e desativacao de membros de uma rede.
 *
 * Tres callables. Todas exigem plataforma OU comite_administrativo da rede.
 *
 *   cadastrarMembro   cria (ou reativa) o vinculo, com documento e trilha
 *   alterarMembro     troca papel/tema/projeto, registrando o que mudou
 *   desativarMembro   tira o acesso SEM apagar o registro
 *
 * A escrita direta em `redes/{rede}/membros` e bloqueada nas regras. Tudo
 * passa por aqui porque cadastrar exige, atomicamente: validar hierarquia,
 * garantir a identidade global, anexar documento e acrescentar ao historico.
 * Regra de Firestore nao faz isso; funcao faz.
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { db } from "./lib/firebase";
import { enviarConvite } from "./lib/convite";
import {
  PAPEIS, exigirPodeGerirMembros, getMembro, getRede, hoje, montarVinculo,
  type DocumentoComprobatorio, type Papel,
} from "./lib/membros";

/* ══════════════════════════════════════════════════════════════════
 * cadastrarMembro
 * ══════════════════════════════════════════════════════════════════ */

interface PayloadCadastro {
  rede: string;
  email: string;
  /** Opcional: quem cadastra costuma ter so o e-mail. A propria pessoa
   *  completa nome e documentacao depois, no cadastro dela. */
  nome?: string;
  papel: Papel;
  cpf?: string;
  ies_origem?: string;
  tema_id?: string;
  projeto_id?: string;
  documento?: DocumentoComprobatorio;
  data_inicio?: string;
}

/** Dias que o membro tem para comprovar o papel antes de ser suspenso. */
export const DIAS_PARA_DOCUMENTO = 3;

/** Hoje em Sao Paulo, 'AAAA-MM-DD' — o mesmo fuso das varreduras. */
export function hojeSP(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

/** 'AAAA-MM-DD' mais n dias, em UTC para o fuso nao empurrar um dia. */
export function somarDias(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const cadastrarMembro = onCall<PayloadCadastro>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const p = request.data || ({} as PayloadCadastro);
    const rede = String(p.rede || "").trim().toLowerCase();
    if (!rede) throw new HttpsError("invalid-argument", "rede e obrigatoria.");

    const redeDoc = await getRede(rede);
    const ator = await exigirPodeGerirMembros(request.auth as never, rede);

    const email = String(p.email || "").trim().toLowerCase();
    if (!email) {
      throw new HttpsError("invalid-argument", "email e obrigatorio.");
    }
    if (!PAPEIS.includes(p.papel)) {
      throw new HttpsError("invalid-argument", `papel invalido: ${p.papel}`);
    }

    // O nome NAO e' obrigatorio. Quem cadastra costuma ter so' o e-mail em
    // maos — e o nome correto e' o que a propria pessoa informa depois. Se a
    // conta ja existir, aproveita-se o nome dela; senao fica vazio, e o
    // convite se dirige a pessoa sem nome em vez de inventar um.
    let nome = String(p.nome || "").trim();

    // O DOCUMENTO DEIXOU DE BARRAR A ENTRADA — e passou a ter prazo.
    //
    // Ele continua sendo o que prova a DELEGACAO dentro da rede: uma ata, uma
    // portaria. Mas exigi-lo no ato do cadastro travava a implantacao no pior
    // momento: quem administra a rede sabe quem sao os membros muito antes de
    // ter a ata digitalizada na mao, e o vinculo esperava o PDF para existir.
    //
    // Agora a pessoa entra e trabalha, com o relogio correndo: `documento_prazo`
    // marca o dia em que a comprovacao vence. `cobrarDocumentoMembro` avisa nos
    // tres dias e SUSPENDE quem nao entregar — `ativo: false`, que e' o que a
    // regra do Firestore le para negar tudo.
    //
    // Suspende, e nao apaga: o vinculo fica, o historico fica, e anexar o
    // documento devolve o acesso sem recadastrar ninguem.
    //
    // A plataforma segue de fora ao criar o PRIMEIRO administrador: e' o ato
    // que funda a cadeia e nao tem ata anterior a que se referir, e ja fica
    // auditado em `cadastrado_por`.
    const exigeDocumento = ator.via !== "plataforma"
      && ["comite_administrativo", "comite_gestor", "coord_tema"].includes(p.papel);
    const semDocumento = exigeDocumento && !p.documento?.arquivo;

    // Papel com escopo SEM escopo nao da erro em lugar nenhum: a pessoa entra,
    // ve o contexto da rede e nada do que deveria ser dela — porque a regra
    // compara o tema do documento com o `tema_id` do vinculo, e vazio nao casa
    // com nada. Falhar aqui e' o unico jeito de isso nao virar um chamado
    // "nao aparece nada para mim" semanas depois.
    if (p.papel === "coord_tema" && !String(p.tema_id || "").trim()) {
      throw new HttpsError(
        "invalid-argument",
        "Coordenacao de Tema exige o tema — sem ele a pessoa entra e nao ve nada do tema dela.",
      );
    }
    if (p.papel === "coord_projeto" && !String(p.projeto_id || "").trim()) {
      throw new HttpsError(
        "invalid-argument",
        "Coordenacao de Projeto exige o projeto — sem ele a pessoa entra e nao ve o projeto dela.",
      );
    }

    // Todo projeto pertence a um tema, entao o vinculo do Coord. de Projeto ja
    // nasce sabendo o tema — e' o que o deixa ver convenio e parceria do
    // proprio tema. Derivar aqui evita pedir duas vezes a mesma informacao.
    let temaId = p.tema_id || null;
    if (p.papel === "coord_projeto" && !temaId) {
      const proj = await db.collection("redes").doc(rede)
        .collection("projetos").doc(String(p.projeto_id)).get();
      temaId = (proj.data()?.tema as string) || null;
    }

    // Identidade global: acha ou cria a conta.
    const auth = getAuth();
    let uid: string;
    try {
      const existenteAuth = await auth.getUserByEmail(email);
      uid = existenteAuth.uid;
      if (!nome) nome = existenteAuth.displayName || "";
    } catch {
      uid = (await auth.createUser({
        email,
        ...(nome ? { displayName: nome } : {}),
        emailVerified: false,
      })).uid;
    }

    const ref = db.collection("redes").doc(rede).collection("membros").doc(uid);
    const existente = await getMembro(rede, uid);

    if (existente?.ativo) {
      throw new HttpsError(
        "already-exists",
        `${nome || email} ja e membro ativo desta rede (papel: ${existente.papel}). ` +
        `Use alterarMembro para trocar o papel.`,
      );
    }

    // O Comite Administrativo responde pela rede a partir da IES que a
    // coordena. Quando quem chama nao informa a IES — e a tela da plataforma
    // nao informava —, `ies_origem` ficava `null`, e nas regras a comparacao de
    // IES exige string nao vazia dos dois lados: `casa()` devolvia falso, e com
    // ela `daIesCoordenadora`, `veTudoCom` e `noEscopoCom`. O CA nascia sem
    // enxergar a propria rede e sem conseguir criar nem o proprio diagnostico,
    // porque a escrita generica exige que o documento caia no escopo de quem
    // escreve. Nao da' para depender de o cliente lembrar de mandar o campo: o
    // default certo mora aqui, e e' o mesmo que criarRede ja' aplicava.
    const iesCoordenadora = (redeDoc.data()?.ies_coordenadora as string | undefined) ?? null;
    const iesDoAtor = ator.via === "plataforma"
      ? null
      : (await getMembro(rede, ator.uid))?.ies_origem ?? null;

    // Papel de rede inteira nao se distribui de dentro de uma associada. Sem
    // isto, fechar `ies_origem` nao adiantava nada: bastava cadastrar um
    // Comite Gestor — que `veTudoCom` enxerga sem olhar IES — com um e-mail
    // proprio e entrar por ele.
    if (!podeAtribuirPapel({ papel: p.papel, ator, iesDoAtor, iesCoordenadora })) {
      throw new HttpsError(
        "permission-denied",
        `"${p.papel}" responde pela rede inteira, entao quem cadastra e' a plataforma `
        + `ou o Comite Administrativo da ${iesCoordenadora}, que a coordena. `
        + "Da sua instituicao voce cadastra os demais papeis normalmente.",
      );
    }

    const iesOrigem = iesDoCadastro({
      pedida: p.ies_origem,
      papel: p.papel,
      ator,
      iesDoAtor,
      iesCoordenadora,
    });

    const lote = db.batch();

    if (existente) {
      // Reativacao: preserva o historico e a data de entrada original.
      lote.update(ref, {
        papel: p.papel,
        nome, email,
        ies_origem: iesOrigem ?? existente.ies_origem ?? null,
        tema_id: temaId,
        projeto_id: p.projeto_id ?? null,
        documento: p.documento ?? existente.documento ?? null,
        ativo: true,
        data_fim: null,
        desativado_por: null,
        motivo_saida: null,
        historico: FieldValue.arrayUnion({
          acao: "reativado",
          por: ator.uid, por_nome: ator.nome, em: Timestamp.now(),
          detalhe: `papel=${p.papel}`,
          ...(p.documento ? { documento: p.documento } : {}),
        }),
      });
    } else {
      lote.set(ref, {
        ...montarVinculo({
          uid, nome, email, papel: p.papel,
          ies_origem: iesOrigem,
          tema_id: temaId,
          projeto_id: p.projeto_id ?? null,
          ator, documento: p.documento ?? null,
          data_inicio: p.data_inicio,
        }),
        // O relogio da comprovacao. So' existe quando o papel exige documento e
        // ele nao veio: quem entrou com a ata na mao nao tem prazo a cumprir, e
        // um campo aqui faria a varredura cobrar quem ja entregou.
        ...(semDocumento
          ? { documento_prazo: somarDias(hojeSP(), DIAS_PARA_DOCUMENTO) }
          : {}),
      });
    }

    lote.set(db.collection("usuarios").doc(uid), {
      nome, email, cpf: p.cpf || null,
      criado_em: FieldValue.serverTimestamp(),
    }, { merge: true });

    await lote.commit();
    // Avisa a pessoa. Falha de envio nao derruba o cadastro: o vinculo ja
    // existe e aparece na tela do Comite Administrativo; abortar porque o
    // e-mail nao saiu seria trocar um problema pequeno por um grande.
    //
    // Mas o resultado do envio VOLTA. Sem isso a tela diria "convite enviado"
    // sem saber, e quem cadastrou ficaria esperando uma resposta que nunca
    // foi pedida — e o convite e' justamente o unico aviso que a pessoa tem
    // de que existe uma area dela.
    let conviteEnviado = false;
    let conviteErro: string | null = null;
    try {
      conviteEnviado = await enviarConvite({
        email,
        nome,
        papel: p.papel,
        rede,
        redeNome: redeDoc?.data()?.nome,
        tema: temaId,
        projeto: p.projeto_id || null,
        // As duas siglas decidem QUAIS passos vao no convite: quem e' da IES
        // coordenadora recebe a ordem de implantacao da rede inteira; quem e'
        // de uma associada recebe a da propria instituicao.
        iesOrigem,
        iesCoordenadora: redeDoc?.data()?.ies_coordenadora ?? null,
      });
      // `enviarConvite` nao lanca quando a Gmail API recusa — devolve false. O
      // catch abaixo cobre o que acontece ANTES do envio (montagem do corpo,
      // leitura de passos); os dois caminhos precisam existir.
      if (!conviteEnviado) {
        conviteErro = "O servidor nao conseguiu enviar o e-mail. "
          + "Veja o log da funcao: se disser que o remetente nao esta autorizado, "
          + "falta concluir a verificacao de \"Enviar como\" na conta do Gmail.";
        console.warn(`[cadastrarMembro] convite nao saiu para ${email}`);
      }
    } catch (e) {
      conviteErro = e instanceof Error ? e.message : String(e);
      console.warn(`[cadastrarMembro] convite nao enviado a ${email}:`, e);
    }

    return {
      ok: true, uid, rede, papel: p.papel, reativado: !!existente,
      convite_enviado: conviteEnviado,
      convite_erro: conviteErro,
    };
  },
);

/* ══════════════════════════════════════════════════════════════════
 * alterarMembro
 * ══════════════════════════════════════════════════════════════════ */

interface PayloadAlteracao {
  rede: string;
  uid: string;
  papel?: Papel;
  ies_origem?: string;
  tema_id?: string | null;
  projeto_id?: string | null;
  documento?: DocumentoComprobatorio;
  motivo?: string;
}

/**
 * A IES do vinculo NAO e' um campo comum, e por isso nao entra no laco dos
 * outros.
 *
 * `ies_origem` e' o que decide o alcance de quem le': `firestore.rules` da' a
 * visao da rede inteira a quem e' `comite_administrativo` E cuja sigla casa com
 * `redes/{rede}.ies_coordenadora` (`veTudoCom`), e `definirVigencia` usa o
 * mesmo par para decidir quem informa a vigencia do edital.
 *
 * Enquanto qualquer Comite Administrativo ativo pudesse grava-lo — inclusive
 * no PROPRIO vinculo, que era o caso —, o corte nao existia: bastava ao CA de
 * uma associada chamar esta rotina com o proprio uid e a sigla da coordenadora
 * para passar a ler beneficiarios, orcamento e repasses de todas as IES da
 * rede. A autorizacao desta callable e' por PAPEL (`exigirPodeGerirMembros`
 * nao olha IES), entao a conferencia precisa estar aqui.
 *
 * Quem troca a IES de alguem e' a plataforma. Nao e' rigor por rigor: mudar a
 * instituicao de um vinculo e' refazer a designacao, e quem responde por isso
 * esta' fora da rede.
 */
export function podeTrocarIes(
  ator: { uid: string; via: "plataforma" | "comite_administrativo" },
): boolean {
  return ator.via === "plataforma";
}

/** Compara sigla de IES do jeito que as regras comparam: sem caixa, sem borda. */
function mesmaIes(a: unknown, b: unknown): boolean {
  const na = String(a ?? "").trim().toUpperCase();
  const nb = String(b ?? "").trim().toUpperCase();
  return na !== "" && na === nb;
}

/**
 * Quem responde pela REDE INTEIRA, e nao so' pela propria instituicao.
 *
 * A plataforma e o Comite Administrativo da coordenadora. Rede sem
 * `ies_coordenadora` gravada nao tem com que comparar: nesse caso vale
 * qualquer CA, senao a rede antiga ficaria sem cadastro nenhum e sem ninguem
 * que pudesse resolver.
 */
export function mandaNaRede(args: {
  ator: { via: "plataforma" | "comite_administrativo" };
  iesDoAtor: string | null;
  iesCoordenadora: string | null;
}): boolean {
  return args.ator.via === "plataforma"
    || !args.iesCoordenadora
    || mesmaIes(args.iesDoAtor, args.iesCoordenadora);
}

/**
 * Papeis que alcancam a rede inteira, e por isso nao se distribuem de dentro
 * de uma associada.
 *
 * Fechar `ies_origem` nao bastava, e este e' o buraco que sobrou: em
 * `firestore.rules`, `veTudoCom` da' a visao da rede toda a quem e'
 * `comite_gestor` SEM comparar IES nenhuma — a clausula de IES existe so' no
 * ramo do Comite Administrativo. E `ehAdministrativo` inclui o CG, o que soma
 * ESCRITA em termos, relatorios e prestacao de contas de toda a rede.
 *
 * Ou seja: o CA de uma associada nao precisava trocar a propria sigla para
 * enxergar tudo — bastava cadastrar um Comite Gestor com um e-mail que ele
 * controla e entrar por ele. Caminho mais curto e mais forte que o que a
 * fronteira de IES fechou.
 *
 * `comite_administrativo` entra na mesma lista pelo motivo simetrico: um CA
 * novo apontado para a coordenadora tambem ve a rede inteira.
 */
const PAPEIS_DA_REDE_INTEIRA = ["comite_gestor", "comite_administrativo"];

export function podeAtribuirPapel(args: {
  papel: string;
  ator: { via: "plataforma" | "comite_administrativo" };
  iesDoAtor: string | null;
  iesCoordenadora: string | null;
}): boolean {
  if (!PAPEIS_DA_REDE_INTEIRA.includes(args.papel)) return true;
  return mandaNaRede(args);
}

/**
 * Com que IES um vinculo NOVO nasce.
 *
 * Fechar so' `alterarMembro` deixaria a mesma escalada por outra porta: em vez
 * de trocar a propria IES, o Comite Administrativo de uma associada cadastrava
 * um segundo vinculo — com um e-mail que ele controla — ja' apontando para a
 * sigla da coordenadora, e entrava por ele. O alcance de leitura sai do mesmo
 * campo, entao a fronteira precisa valer nas duas rotinas.
 *
 * Quem escolhe a IES livremente e' quem responde pela rede inteira: a
 * plataforma e o CA da coordenadora — este ultimo ja' enxerga tudo e e' quem
 * cadastra as IES participantes. O CA de uma associada cadastra para a PROPRIA
 * instituicao, e nada mais; e' o que a tela ja' mostrava (`membros-ui.js` fixa
 * o campo em modo leitura para ele), e agora tambem o que o servidor garante.
 *
 * Sem IES nenhuma no pedido, vale o default de sempre: Comite Administrativo
 * nasce na coordenadora, porque e' de la' que ele responde pela rede.
 */
export function iesDoCadastro(args: {
  pedida?: string | null;
  papel: string;
  ator: { via: "plataforma" | "comite_administrativo" };
  iesDoAtor: string | null;
  iesCoordenadora: string | null;
}): string | null {
  const { pedida, papel, ator, iesDoAtor, iesCoordenadora } = args;

  // Ator sem IES no proprio vinculo — vinculo antigo, de quando a tela da
  // plataforma nao informava o campo — nao tem fronteira que se possa aplicar:
  // devolver `iesDoAtor` aqui apagaria em silencio a sigla que o formulario
  // exige como obrigatoria, e o cadastrado nasceria mudo para as regras
  // (`casa()` precisa de string nao vazia dos dois lados). Honra-se o pedido,
  // como antes desta funcao existir. O poder que importa — atribuir papel de
  // rede inteira — nao vem daqui, vem de `podeAtribuirPapel`, e la' ele
  // continua barrado.
  const semIesDeclarada = !String(iesDoAtor ?? "").trim();

  if (mandaNaRede(args) || semIesDeclarada) {
    return pedida ?? (papel === "comite_administrativo" ? iesCoordenadora : null);
  }
  // CA de associada: a propria IES, tenha ele pedido o que for.
  return iesDoAtor;
}

export const alterarMembro = onCall<PayloadAlteracao>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const p = request.data || ({} as PayloadAlteracao);
    const rede = String(p.rede || "").trim().toLowerCase();
    if (!rede || !p.uid) {
      throw new HttpsError("invalid-argument", "rede e uid sao obrigatorios.");
    }

    const redeDoc = await getRede(rede);
    const ator = await exigirPodeGerirMembros(request.auth as never, rede);

    const atual = await getMembro(rede, p.uid);
    if (!atual) throw new HttpsError("not-found", "Membro nao encontrado nesta rede.");
    if (p.papel && !PAPEIS.includes(p.papel)) {
      throw new HttpsError("invalid-argument", `papel invalido: ${p.papel}`);
    }

    const iesCoordenadora = (redeDoc.data()?.ies_coordenadora as string | undefined) ?? null;
    const iesDoAtor = ator.via === "plataforma"
      ? null
      : (await getMembro(rede, ator.uid))?.ies_origem ?? null;

    // A mesma fronteira do cadastro: promover alguem a papel de rede inteira
    // vale tanto quanto cadastra-lo assim. Sem esta linha, bastava cadastrar
    // um coordenador qualquer e promove-lo no minuto seguinte.
    if (p.papel && !podeAtribuirPapel({ papel: p.papel, ator, iesDoAtor, iesCoordenadora })) {
      throw new HttpsError(
        "permission-denied",
        `"${p.papel}" responde pela rede inteira, entao quem designa e' a plataforma `
        + `ou o Comite Administrativo da ${iesCoordenadora}, que a coordena.`,
      );
    }

    // Ninguem se altera. Papel e IES sao os dois campos de que depende o
    // alcance de quem le', e mexer neles no proprio vinculo dispensa a segunda
    // pessoa que toda designacao tem. Trocar de papel exige documento; trocar
    // de IES, a plataforma — e as duas exigencias se dissolvem quando o
    // interessado e' tambem quem assina.
    //
    // A plataforma fica de fora: ela ja' pode alterar qualquer vinculo desta e
    // de todas as redes, entao travar o dela nao protege nada — so' cria um
    // caso em que a operacao precisa de duas contas para fazer o que uma ja'
    // podia.
    if (ator.via !== "plataforma"
        && p.uid === ator.uid
        && (p.papel !== undefined || p.ies_origem !== undefined)) {
      throw new HttpsError(
        "permission-denied",
        "Voce nao pode alterar o proprio papel nem a propria IES. "
        + "Peca a outro Comite Administrativo da rede, ou a' plataforma.",
      );
    }

    const patch: Record<string, unknown> = {};
    const mudancas: string[] = [];

    if (p.papel && p.papel !== atual.papel) {
      patch.papel = p.papel;
      mudancas.push(`papel: ${atual.papel} -> ${p.papel}`);
      // Trocar para papel de decisao exige documento novo.
      if (["comite_administrativo", "comite_gestor", "coord_tema"].includes(p.papel)
          && !p.documento?.arquivo) {
        throw new HttpsError(
          "invalid-argument",
          `Mudar para "${p.papel}" exige o documento que comprova a nova designacao.`,
        );
      }
    }
    // `ies_origem` sai do laco: e' campo privilegiado, ver `podeTrocarIes`.
    if (p.ies_origem !== undefined && p.ies_origem !== atual.ies_origem) {
      if (!podeTrocarIes(ator)) {
        throw new HttpsError(
          "permission-denied",
          "Trocar a IES de um vinculo e' da plataforma — e' ela que decide o "
          + "alcance de quem le' na rede.",
        );
      }
      patch.ies_origem = p.ies_origem;
      mudancas.push(`ies_origem: ${atual.ies_origem ?? "—"} -> ${p.ies_origem}`);
    }
    for (const campo of ["tema_id", "projeto_id"] as const) {
      if (p[campo] !== undefined && p[campo] !== atual[campo]) {
        patch[campo] = p[campo];
        mudancas.push(`${campo}: ${atual[campo] ?? "—"} -> ${p[campo] ?? "—"}`);
      }
    }
    if (p.documento?.arquivo) {
      patch.documento = p.documento;
      mudancas.push("documento trocado");
    }
    if (!mudancas.length) return { ok: true, alterado: false };

    // O rotulo era binario — ou "papel_alterado", ou "documento_trocado" —, e
    // uma troca de IES, tema ou projeto sem documento entrava no histórico como
    // "documento_trocado", que nao aconteceu. Trilha que registra o que nao
    // houve e' pior que trilha nenhuma: ela e' consultada quando algo deu
    // errado, e ai' manda quem procura para o lado oposto.
    const acao = p.papel && p.papel !== atual.papel
      ? "papel_alterado"
      : (patch.documento ? "documento_trocado" : "vinculo_alterado");

    patch.historico = FieldValue.arrayUnion({
      acao,
      por: ator.uid, por_nome: ator.nome, em: Timestamp.now(),
      detalhe: mudancas.join(" · ") + (p.motivo ? ` — ${p.motivo}` : ""),
      ...(p.documento ? { documento: p.documento } : {}),
    });

    await db.collection("redes").doc(rede).collection("membros").doc(p.uid).update(patch);
    return { ok: true, alterado: true, mudancas };
  },
);

/* ══════════════════════════════════════════════════════════════════
 * desativarMembro
 * ══════════════════════════════════════════════════════════════════ */

interface PayloadDesativacao {
  rede: string;
  uid: string;
  motivo: string;
  data_fim?: string;
}

export const desativarMembro = onCall<PayloadDesativacao>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const p = request.data || ({} as PayloadDesativacao);
    const rede = String(p.rede || "").trim().toLowerCase();
    if (!rede || !p.uid) {
      throw new HttpsError("invalid-argument", "rede e uid sao obrigatorios.");
    }
    if (!String(p.motivo || "").trim()) {
      throw new HttpsError("invalid-argument", "motivo e obrigatorio — fica na trilha de auditoria.");
    }

    const redeDoc = await getRede(rede);
    const ator = await exigirPodeGerirMembros(request.auth as never, rede);

    const atual = await getMembro(rede, p.uid);
    if (!atual) throw new HttpsError("not-found", "Membro nao encontrado nesta rede.");
    if (!atual.ativo) return { ok: true, ja_estava_inativo: true };

    // Desativar tambem cruza a fronteira de instituicao, e a autorizacao desta
    // rotina e' por papel. Sem esta conferencia, o Comite Administrativo de uma
    // associada desativava o da coordenadora — o uid dele esta' em
    // `cadastrado_por` do proprio vinculo, e a unica trava existente era nao
    // zerar os CAs ativos, contagem em que o atacante entra. A rede perdia
    // quem informa a vigencia e quem cadastra, e trocava de dono.
    //
    // Desativar gente da PROPRIA instituicao continua com o CA da associada,
    // que e' o caso legitimo de todo dia.
    const iesCoordenadora = (redeDoc.data()?.ies_coordenadora as string | undefined) ?? null;
    const iesDoAtor = ator.via === "plataforma"
      ? null
      : (await getMembro(rede, ator.uid))?.ies_origem ?? null;
    const daOutraIes = !mesmaIes(atual.ies_origem, iesDoAtor);
    if (daOutraIes && !mandaNaRede({ ator, iesDoAtor, iesCoordenadora })) {
      throw new HttpsError(
        "permission-denied",
        "Este vinculo e' de outra instituicao. Quem desativa alem da propria IES "
        + `e' a plataforma ou o Comite Administrativo da ${iesCoordenadora}, que coordena a rede.`,
      );
    }

    // Nao deixa a rede ficar sem administrador.
    if (atual.papel === "comite_administrativo") {
      const ativos = await db.collection("redes").doc(rede).collection("membros")
        .where("papel", "==", "comite_administrativo")
        .where("ativo", "==", true).get();
      if (ativos.size <= 1) {
        throw new HttpsError(
          "failed-precondition",
          "Este e o unico Comite Administrativo ativo da rede. " +
          "Cadastre outro antes de desativar — senao ninguem podera cadastrar ninguem.",
        );
      }
    }

    // Desativa: o documento NAO e apagado. As aprovacoes e validacoes feitas
    // por esta pessoa continuam apontando para o uid, e o registro continua
    // legivel com data de inicio e fim de uso.
    await db.collection("redes").doc(rede).collection("membros").doc(p.uid).update({
      ativo: false,
      data_fim: p.data_fim || hoje(),
      desativado_por: ator.uid,
      motivo_saida: p.motivo.trim(),
      historico: FieldValue.arrayUnion({
        acao: "desativado",
        por: ator.uid, por_nome: ator.nome, em: Timestamp.now(),
        detalhe: p.motivo.trim(),
      }),
    });

    // Encerra tambem o vinculo LEGADO da mesma rede. Sem isso a pessoa
    // continuaria entrando por `usuarios/{uid}.authz_redes_ca_cg[]`, que e'
    // um caminho paralelo e independente do `ativo` daqui.
    //
    // Encerrar, nao apagar: a entrada permanece no array com `data_fim`, e o
    // documento da pessoa permanece no sistema. O que ela aprovou continua
    // apontando para o uid dela — apagar transformaria "aprovado por Fulano"
    // em referencia orfa, que e' justamente o que uma auditoria procura.
    await encerrarVinculoLegado(p.uid, rede, p.data_fim || hoje());

    return { ok: true, uid: p.uid, rede, data_fim: p.data_fim || hoje() };
  },
);

/**
 * Marca `data_fim` na entrada de `capes_global_vinculos[]` correspondente a
 * rede, deixando o trigger `onUsuarioVinculosChange` recalcular os campos
 * derivados `authz_*`. Nada e' removido do array.
 */
async function encerrarVinculoLegado(uid: string, rede: string, dataFim: string) {
  const ref = db.collection("usuarios").doc(uid);
  const snap = await ref.get();
  if (!snap.exists) return;

  const vinculos = (snap.data()?.capes_global_vinculos || []) as Array<Record<string, unknown>>;
  if (!Array.isArray(vinculos) || !vinculos.length) return;

  let mudou = false;
  const atualizados = vinculos.map((v) => {
    if (String(v.rede || "") !== rede || v.data_fim) return v;
    mudou = true;
    return { ...v, data_fim: dataFim, encerrado_em: dataFim };
  });

  if (mudou) await ref.update({ capes_global_vinculos: atualizados });
}
