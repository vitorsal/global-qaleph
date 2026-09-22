/**
 * solicitarComiteGestor.ts — indicacao publica de representante do Comite
 * Gestor OU do Comite Administrativo, sem login.
 *
 * Os dois sao papeis "de rede inteira" (ver PAPEIS_DA_REDE_INTEIRA em
 * gerirMembros.ts): quem os tem enxerga e escreve dado de TODAS as IES da
 * rede. Por isso esta callable NAO cria vinculo nenhum, para nenhum dos dois
 * — grava uma solicitacao pendente em `redes/{rede}/solicitacoes_comite_gestor`
 * (o nome da colecao e' historico, de quando so' existia o Comite Gestor;
 * ver a nota em `public/redes/SCHEMA.md`), avisa o Comite Administrativo, e
 * e' ele quem cadastra de verdade, pelo `cadastrarMembro` de sempre, depois
 * de conferir os dados e o documento.
 *
 * `solicitarComiteGestor` e' a PRIMEIRA callable do sistema pensada para ser
 * chamada por visitante anonimo — nao exige `request.auth`. As demais
 * (`descartarSolicitacaoComiteGestor` inclusa) continuam exigindo hierarquia,
 * como o resto da familia de `gerirMembros.ts`.
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "./lib/firebase";
import { getRede, exigirPodeGerirMembros } from "./lib/membros";
import { notificar, paragrafo, tabela, urlModulo } from "./lib/notificar";

type TipoDocumentoSolicitacao =
  | "declaracao_chefia" | "portaria_designacao" | "outro";

const TIPOS_DOCUMENTO: TipoDocumentoSolicitacao[] =
  ["declaracao_chefia", "portaria_designacao", "outro"];

const ROTULO_TIPO_DOCUMENTO: Record<TipoDocumentoSolicitacao, string> = {
  declaracao_chefia: "Declaração da chefia imediata",
  portaria_designacao: "Portaria de designação",
  outro: "Outro documento",
};

/**
 * Só os dois papeis que este formulário serve — não os quatro de
 * `PAPEIS` em `lib/membros.ts`. `coord_tema` e `coord_projeto` têm escopo
 * (tema/projeto) que um formulário sem login não tem como validar, e não são
 * o que foi pedido.
 */
type PapelSolicitacao = "comite_gestor" | "comite_administrativo";

const PAPEIS_SOLICITACAO: PapelSolicitacao[] =
  ["comite_gestor", "comite_administrativo"];

const ROTULO_PAPEL: Record<PapelSolicitacao, string> = {
  comite_gestor: "Comitê Gestor",
  comite_administrativo: "Comitê Administrativo",
};

/**
 * As duas funções que o Anexo III do edital exige por instituição — mesmos
 * valores que `SCHEMA.md` já documentava para o campo `cargo` (recomendado,
 * nunca antes preenchido por tela nenhuma). `outro` cobre quem não se encaixa
 * nas duas.
 */
type CargoSolicitacao = "pro_reitor_ppg" | "responsavel_ri" | "outro";

const CARGOS_SOLICITACAO: CargoSolicitacao[] =
  ["pro_reitor_ppg", "responsavel_ri", "outro"];

const ROTULO_CARGO: Record<CargoSolicitacao, string> = {
  pro_reitor_ppg: "Pró-Reitoria de Pesquisa e Pós-Graduação (PRPG)",
  responsavel_ri: "Secretaria de Relações Internacionais (SRI)",
  outro: "Outro cargo ou função",
};

interface DocumentoSolicitacao {
  tipo: TipoDocumentoSolicitacao;
  arquivo: string;
  nome_original?: string;
}

interface PayloadSolicitacao {
  rede: string;
  papel: PapelSolicitacao;
  cargo: CargoSolicitacao;
  nome: string;
  vinculo_institucional: string;
  email: string;
  telefone: string;
  documento: DocumentoSolicitacao;
}

/** Mesmo limite de tamanho de texto usado nos demais formularios publicos do sistema. */
const MAX_TEXTO = 300;

const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function textoObrigatorio(v: unknown, campo: string, max = MAX_TEXTO): string {
  const s = String(v ?? "").trim();
  if (!s) throw new HttpsError("invalid-argument", `${campo} e obrigatorio.`);
  if (s.length > max) {
    throw new HttpsError("invalid-argument", `${campo} passa de ${max} caracteres.`);
  }
  return s;
}

interface SolicitacaoValidada {
  papel: PapelSolicitacao;
  cargo: CargoSolicitacao;
  nome: string;
  vinculo_institucional: string;
  email: string;
  telefone: string;
  documento: DocumentoSolicitacao;
}

/**
 * Confere e normaliza o que chegou do formulario publico. Pura de proposito
 * — sem `db`, sem `request.auth` — para ser testavel sem emulador, como o
 * resto das regras de `gerirMembros.ts`.
 *
 * `rede` ja' vem normalizada (minuscula, sem espaco): quem chama confirmou
 * que ela existe antes de validar o resto, porque sem rede nao ha' prefixo de
 * Storage contra o que conferir `documento.arquivo`.
 */
export function validarSolicitacao(
  p: Partial<PayloadSolicitacao>, rede: string,
): SolicitacaoValidada {
  const papel = p.papel;
  if (!papel || !PAPEIS_SOLICITACAO.includes(papel)) {
    throw new HttpsError(
      "invalid-argument",
      "escolha para qual comitê é a indicação: Comitê Gestor ou Comitê Administrativo.",
    );
  }
  const cargo = p.cargo;
  if (!cargo || !CARGOS_SOLICITACAO.includes(cargo)) {
    throw new HttpsError(
      "invalid-argument",
      "escolha o cargo ou função na instituição.",
    );
  }
  const nome = textoObrigatorio(p.nome, "nome");
  const vinculo = textoObrigatorio(p.vinculo_institucional, "vínculo institucional");
  const email = textoObrigatorio(p.email, "e-mail", 200).toLowerCase();
  if (!RE_EMAIL.test(email)) {
    throw new HttpsError("invalid-argument", "e-mail invalido.");
  }
  const telefone = textoObrigatorio(p.telefone, "telefone", 40);

  const doc = p.documento;
  const tipoDocumento = doc?.tipo;
  if (!tipoDocumento || !TIPOS_DOCUMENTO.includes(tipoDocumento)) {
    throw new HttpsError(
      "invalid-argument",
      "escolha o tipo do documento anexado.",
    );
  }
  const arquivo = String(doc?.arquivo || "").trim();
  // O caminho e' o que prova que o arquivo passou pela regra de Storage
  // deste formulario, e nao qualquer objeto do bucket citado de proposito.
  const prefixo = `redes/${rede}/solicitacoes_comite_gestor/`;
  if (!arquivo || !arquivo.startsWith(prefixo)) {
    throw new HttpsError(
      "invalid-argument",
      "envie o documento antes de enviar o formulario.",
    );
  }

  return {
    papel,
    cargo,
    nome,
    vinculo_institucional: vinculo,
    email,
    telefone,
    documento: {
      tipo: tipoDocumento,
      arquivo,
      ...(doc?.nome_original ? { nome_original: String(doc.nome_original) } : {}),
    },
  };
}

export const solicitarComiteGestor = onCall<PayloadSolicitacao>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const p = request.data || ({} as PayloadSolicitacao);
    const rede = String(p.rede || "").trim().toLowerCase();
    if (!rede) throw new HttpsError("invalid-argument", "rede e obrigatoria.");

    // Rede inexistente ou inativa: mesma checagem de sempre, e nao ha' o que
    // gravar — nao existe Comite Administrativo para avisar.
    await getRede(rede);

    const { papel, cargo, nome, vinculo_institucional: vinculo, email, telefone, documento }
      = validarSolicitacao(p, rede);
    const rotuloPapel = ROTULO_PAPEL[papel];

    const ref = db.collection("redes").doc(rede)
      .collection("solicitacoes_comite_gestor").doc();
    await ref.set({
      papel,
      cargo,
      nome,
      vinculo_institucional: vinculo,
      email,
      telefone,
      documento,
      status: "pendente",
      criado_em: FieldValue.serverTimestamp(),
    });

    // Aviso ao Comite Administrativo ativo da rede — e' quem cadastra de
    // verdade (dos DOIS papeis: so' ele tem a callable), em Configuracoes ->
    // Membros da rede.
    const linkConfig = urlModulo(rede, "configuracoes");
    await notificar(
      { rede, papeis: ["comite_administrativo"] },
      {
        tipo: "solicitacao_comite_gestor",
        titulo: `Nova indicação para o ${rotuloPapel}`,
        resumo: `${nome} (${vinculo}) enviou dados para o ${rotuloPapel}.`,
        corpoHtml:
          paragrafo(
            `Uma instituição associada preencheu o formulário público de `
            + `indicação, para o ${rotuloPapel}. Os dados abaixo ainda não `
            + "criaram nenhum vínculo — confira o documento anexado e cadastre "
            + "em Configurações → Membros da rede, como de costume.",
          )
          + tabela([
            ["Comitê", rotuloPapel],
            ["Cargo/função", ROTULO_CARGO[cargo]],
            ["Nome", nome],
            ["Vínculo institucional", vinculo],
            ["E-mail", email],
            ["Telefone", telefone],
            ["Documento", ROTULO_TIPO_DOCUMENTO[documento.tipo]],
          ]),
        link: linkConfig,
      },
    );

    return { ok: true };
  },
);

interface PayloadDescarte {
  rede: string;
  id: string;
}

export const descartarSolicitacaoComiteGestor = onCall<PayloadDescarte>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const p = request.data || ({} as PayloadDescarte);
    const rede = String(p.rede || "").trim().toLowerCase();
    if (!rede || !p.id) {
      throw new HttpsError("invalid-argument", "rede e id sao obrigatorios.");
    }

    await getRede(rede);
    // Mesma autoridade de quem cadastra e desativa membro: plataforma ou
    // Comite Administrativo da rede.
    await exigirPodeGerirMembros(request.auth as never, rede);

    const ref = db.collection("redes").doc(rede)
      .collection("solicitacoes_comite_gestor").doc(p.id);
    const snap = await ref.get();
    if (!snap.exists) throw new HttpsError("not-found", "Solicitação não encontrada.");

    await ref.delete();
    return { ok: true };
  },
);
