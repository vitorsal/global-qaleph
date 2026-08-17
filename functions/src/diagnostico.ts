/**
 * diagnostico.ts — cadastro do diagnostico de internacionalizacao da rede.
 *
 * Duas callables:
 *
 *   salvarDiagnostico       upsert do diagnostico de UMA IES (redes/{rede}/diagnostico)
 *   salvarDiagnosticoSwot   SWOT consolidado da rede (redes/{rede}/diagnostico_swot/rede)
 *
 * Por que callable e nao escrita direta: o diagnostico e a peca que a rede
 * submete a CAPES. Ele precisa de (1) lista branca de campos, porque o
 * formulario vai crescer e um campo digitado errado vira lixo que ninguem
 * percebe ate a diligencia; (2) dominio fechado nos enums e piso zero nos
 * numeros; (3) trilha de quem mudou o que e quando; e (4) escopo por IES —
 * regra de Firestore nao compara `sigla` do documento com `ies_origem` do
 * membro sem um get() por escrita, e mesmo assim nao registraria historico.
 *
 * ESCOPO DE ESCRITA (Manual, secao 6.1: o diagnostico e preenchido POR IES):
 *
 *   plataforma                      qualquer IES da rede
 *   CA/CG da IES coordenadora       qualquer IES da rede — e quem consolida e
 *                                   submete, e quem destrava associada parada
 *   CA/CG de IES associada          somente o documento da PROPRIA sigla
 *
 * O vinculo sem `ies_origem` e o caso de borda que importa: `criarRede` aceita
 * admin sem IES declarada, entao exigir `ies_origem` de todo mundo trancaria a
 * rede recem-criada. Um comite_administrativo sem IES e tratado como
 * coordenadora (e o admin da rede); um comite_gestor sem IES e recusado com
 * instrucao, porque nele a omissao e cadastro incompleto, nao papel de rede.
 *
 * LEITURA continua sendo da rede inteira (regra generica de
 * `redes/{rede}/{colecao}`), e isso e deliberado: o modulo Diagnostico compara
 * as IES lado a lado (base[]/atual[] por dimensao) e o Comite Gestor precisa
 * enxergar quem esta pendente. Isolar leitura por IES quebraria a tela e a
 * governanca. O que a rede precisa e que ninguem PISE na IES do vizinho — isso
 * o escopo de escrita acima resolve.
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { db } from "./lib/firebase";
import { ehPlataforma, getMembro, getRede, nomeDoAtor } from "./lib/membros";

/* ══════════════════════════════════════════════════════════════════
 * Normalizacao de sigla
 * ══════════════════════════════════════════════════════════════════ */

/**
 * Forma canonica da sigla: sem acento, caixa alta, espacos colapsados.
 * SCHEMA.md: "siglas de IES precisam ser identicas entre colecoes (UFG, nao
 * ufg)" — e esta funcao que faz valer isso na entrada.
 */
export function siglaCanonica(bruta: unknown): string {
  return String(bruta ?? "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

/**
 * Id do documento a partir da sigla. Separado da sigla porque ha siglas com
 * espaco ("IF GOIANO") e o id precisa ser um segmento de caminho estavel e
 * digitavel. O importador Python usa exatamente a mesma regra — se as duas
 * divergirem, importar cria um documento paralelo em vez de atualizar.
 */
export function idDaSigla(bruta: unknown): string {
  return siglaCanonica(bruta).replace(/[^A-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

/* ══════════════════════════════════════════════════════════════════
 * Lista branca de campos — o SCHEMA.md e a fonte
 * ══════════════════════════════════════════════════════════════════ */

type Campos = Record<string, Tipo>;

type Tipo =
  | { t: "texto"; max?: number; dominio?: readonly string[] }
  | { t: "numero"; min?: number; max?: number; inteiro?: boolean }
  | { t: "booleano" }
  | { t: "data" }
  | { t: "email" }
  | { t: "cnpj" }
  | { t: "lista_texto"; maxItens?: number; max?: number; dominio?: readonly string[] }
  | { t: "lista_numero"; tamanho?: number; min?: number; max?: number }
  | { t: "objeto"; campos: Campos }
  | { t: "lista_objeto"; campos: Campos; maxItens?: number };

const UFS = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
  "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const;

const PAPEL_IES = ["coordenadora", "associada"] as const;
const STATUS = ["enviado", "pendente"] as const;

/**
 * Alineas a-e do item 12.1.12 do edital. O SCHEMA.md descreve os tipos em
 * prosa; aqui viram tokens, porque so token fecha dominio. Qualquer mudanca
 * precisa entrar no SCHEMA.md junto.
 */
const TIPOS_CONTRAPARTIDA = [
  "temas_internacionais_atividades_letivas",
  "paginas_ppgs_outros_idiomas",
  "treinamento_capacitacao",
  "acolhimento_visitantes",
  "compartilhamento_capacitacao_linguistica",
  "outra",
] as const;

/** Subcampos de `ppgs[]`. Ver SCHEMA.md — as linhas `ppgs[].*` sao daqui. */
const CAMPOS_PPG: Campos = {
  nome: { t: "texto", max: 300 },
  ppg: { t: "texto", max: 300 },
  nota: { t: "numero", min: 3, max: 7 },
  nota_quadrienal_2021_2024: { t: "numero", min: 1, max: 7 },
  conceito_quadrienal: { t: "texto", max: 4 },
  area: { t: "texto", max: 200 },
  municipio: { t: "texto", max: 120 },
  uf: { t: "texto", dominio: UFS },
  idh_m: { t: "numero", min: 0, max: 1 },
  codigo_sucupira: { t: "texto", max: 40 },
  codigo_capes: { t: "texto", max: 40 },
  nivel: { t: "texto", dominio: ["mestrado", "doutorado", "profissional"] },
  modalidade: { t: "texto", dominio: ["academico", "profissional"] },
  situacao: { t: "texto", dominio: ["em_funcionamento", "em_desativacao", "desativado"] },
  em_rede: { t: "booleano" },
  instituicao_representante: { t: "texto", max: 120 },
  representante_sucupira: { t: "booleano" },
  temas: { t: "lista_texto", maxItens: 20, max: 200 },
  grupos_pesquisa: { t: "lista_texto", maxItens: 50, max: 200 },
  programas_institucionais: { t: "lista_texto", maxItens: 30, max: 120 },
  outros_programas_institucionais: { t: "lista_texto", maxItens: 30, max: 120 },
};

/**
 * Lista branca de `diagnostico`. Campo que nao esta aqui e recusado — nunca
 * gravado "por via das duvidas". O custo de recusar e uma mensagem de erro; o
 * custo de aceitar e um campo fantasma que so aparece quando a CAPES pedir.
 */
const CAMPOS_DIAGNOSTICO: Campos = {
  // identificacao
  papel: { t: "texto", dominio: PAPEL_IES },
  nome_completo: { t: "texto", max: 300 },
  cnpj: { t: "cnpj" },
  municipio: { t: "texto", max: 120 },
  uf: { t: "texto", dominio: UFS },
  endereco_sede: { t: "texto", max: 400 },
  natureza_juridica: { t: "texto", dominio: ["direito_publico", "direito_privado"] },
  dirigente_maximo: {
    t: "objeto",
    campos: {
      nome: { t: "texto", max: 200 },
      cargo: { t: "texto", max: 150 },
      email: { t: "email" },
    },
  },

  // controle de envio. `arquivo`/`tamanho` NAO entram: sao de plano_acao_pei,
  // que e outra colecao — a semelhanca das duas tabelas no SCHEMA.md engana.
  status: { t: "texto", dominio: STATUS },
  data_envio: { t: "data" },
  ordem: { t: "numero", min: 0 },

  // avaliacao por dimensao (Anexo III)
  base: { t: "lista_numero", tamanho: 7, min: 0, max: 100 },
  atual: { t: "lista_numero", tamanho: 7, min: 0, max: 100 },

  // programas
  ppgs: { t: "lista_objeto", campos: CAMPOS_PPG, maxItens: 300 },
  porte_ppgs: { t: "numero", min: 0, inteiro: true },

  // governanca e infraestrutura
  infraestrutura: {
    t: "objeto",
    campos: {
      unidade_ri: { t: "booleano" },
      pei: { t: "booleano" },
      capacitacao_linguistica: { t: "booleano" },
      parcerias_consolidadas: { t: "booleano" },
    },
  },
  governanca_institucional: {
    t: "objeto",
    campos: {
      normativos: {
        t: "lista_objeto",
        maxItens: 60,
        campos: {
          titulo: { t: "texto", max: 300 },
          tipo: { t: "texto", max: 80 },
          data: { t: "data" },
          link: { t: "texto", max: 500 },
        },
      },
      equipe_ri: { t: "numero", min: 0, inteiro: true },
      estrutura_fisica: { t: "texto", max: 3000 },
      recursos: { t: "texto", max: 3000 },
    },
  },
  recursos_infraestrutura: {
    t: "lista_objeto",
    maxItens: 60,
    campos: {
      // O SCHEMA.md diz "tipo escolhido de lista fechada" mas nao publica a
      // lista. Fechar dominio por adivinhacao recusaria dado valido, entao
      // aqui e texto ate a lista sair do Manual.
      tipo_estrutura: { t: "texto", max: 120 },
      descricao: { t: "texto", max: 2000 },
    },
  },

  // cooperacao declarada (2017-2024)
  cotutela_dupla_titulacao: {
    t: "objeto",
    campos: {
      ppgs_cotutela: { t: "numero", min: 0, inteiro: true },
      beneficiados_cotutela: { t: "numero", min: 0, inteiro: true },
      ppgs_dupla_titulacao: { t: "numero", min: 0, inteiro: true },
      beneficiados_dupla_titulacao: { t: "numero", min: 0, inteiro: true },
    },
  },
  projetos_cooperacao_internacional: {
    t: "objeto",
    campos: {
      quantidade: { t: "numero", min: 0, inteiro: true },
      descricao: { t: "texto", max: 5000 },
    },
  },
  presenca_internacional: {
    t: "objeto",
    campos: {
      docentes: { t: "numero", min: 0, inteiro: true },
      pesquisadores: { t: "numero", min: 0, inteiro: true },
      pos_graduandos: { t: "numero", min: 0, inteiro: true },
      tecnicos: { t: "numero", min: 0, inteiro: true },
    },
  },
  curriculo_lingua_estrangeira: {
    t: "objeto",
    campos: {
      media_disciplinas: { t: "numero", min: 0 },
      media_discentes: { t: "numero", min: 0 },
      periodo_referencia: { t: "texto", max: 40 },
    },
  },
  periodos_apurados: { t: "lista_texto", maxItens: 8, max: 20 },
  integracao_sociedade_civil: {
    t: "objeto",
    campos: {
      colaboracao: { t: "texto", max: 5000 },
      impacto_relevancia_institucional: { t: "texto", max: 5000 },
      iniciativas_estrategicas: { t: "texto", max: 5000 },
    },
  },
  outras_iniciativas: { t: "texto", max: 5000 },
  outras_redes: {
    t: "lista_objeto",
    maxItens: 5,
    campos: {
      rede: { t: "texto", max: 120 },
      papel: { t: "texto", dominio: PAPEL_IES },
      tema: { t: "texto", max: 200 },
      ppg: { t: "texto", max: 200 },
    },
  },

  // instrumentos formais
  termo_adesao: {
    t: "objeto",
    campos: {
      assinado: { t: "booleano" },
      data: { t: "data" },
      arquivo: { t: "texto", max: 400 },
      signatario: { t: "texto", max: 200 },
    },
  },
  anuencia_proposta: {
    t: "objeto",
    campos: {
      situacao: { t: "texto", dominio: ["pendente", "de_acordo", "recusada"] },
      data: { t: "data" },
      responsavel: { t: "texto", max: 200 },
    },
  },
  instrumento_repasse: {
    t: "objeto",
    campos: {
      tipo: { t: "texto", dominio: ["ted_simec", "transfere_gov", "auxpe"] },
      natureza_juridica: { t: "texto", dominio: ["federal", "estadual", "privada"] },
      termo_adesao_data: { t: "data" },
      termo_adesao_arquivo: { t: "texto", max: 400 },
      plano_trabalho_status: { t: "texto", max: 80 },
    },
  },
  apoio_fap: {
    t: "objeto",
    campos: {
      fap: { t: "texto", max: 200 },
      itens_cooperacao: { t: "lista_texto", maxItens: 40, max: 200 },
      possui_carta: { t: "booleano" },
    },
  },
  pdi: {
    t: "objeto",
    campos: {
      vigencia_inicio: { t: "data" },
      vigencia_fim: { t: "data" },
      link_ou_arquivo: { t: "texto", max: 500 },
      eixos_alinhados: { t: "lista_texto", maxItens: 40, max: 300 },
    },
  },
  contrapartidas: {
    t: "lista_objeto",
    maxItens: 60,
    campos: {
      tipo: { t: "texto", dominio: TIPOS_CONTRAPARTIDA },
      descricao: { t: "texto", max: 2000 },
      valor_estimado: { t: "numero", min: 0 },
      comprovacao: { t: "texto", max: 500 },
    },
  },

  // "nao possui" e declaracao explicita, diferente de campo em branco: quem
  // nao respondeu e quem respondeu "nada a declarar" sao pendencias distintas.
  nao_possui: {
    t: "objeto",
    campos: {
      parcerias_internacionais: { t: "booleano" },
      cotutela_dupla_titulacao: { t: "booleano" },
      projetos_cooperacao: { t: "booleano" },
      producao_intelectual: { t: "booleano" },
      sociedade_civil: { t: "booleano" },
      curriculo: { t: "booleano" },
      mobilidade_por_continente: { t: "booleano" },
      presenca_internacional: { t: "booleano" },
      outras_iniciativas: { t: "booleano" },
      recursos_infraestrutura: { t: "booleano" },
    },
  },
};

const CAMPOS_SWOT: Campos = {
  forcas: { t: "texto", max: 20000 },
  fraquezas: { t: "texto", max: 20000 },
  oportunidades: { t: "texto", max: 20000 },
  ameacas: { t: "texto", max: 20000 },
};

/* ══════════════════════════════════════════════════════════════════
 * Validacao
 * ══════════════════════════════════════════════════════════════════ */

function recusar(caminho: string, msg: string): never {
  throw new HttpsError("invalid-argument", `${caminho}: ${msg}`);
}

function ehObjeto(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** CNPJ so pelo formato: 14 digitos e nao todos iguais. Guarda so os digitos. */
function validarCnpj(caminho: string, v: unknown): string {
  const d = String(v ?? "").replace(/\D/g, "");
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) {
    recusar(caminho, "CNPJ deve ter 14 digitos.");
  }
  return d;
}

function validarData(caminho: string, v: unknown): string {
  const s = String(v ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}([T ].*)?$/.test(s) || isNaN(new Date(s.slice(0, 10)).getTime())) {
    recusar(caminho, `data invalida "${s}" — use AAAA-MM-DD.`);
  }
  return s.slice(0, 10);
}

function validar(caminho: string, valor: unknown, tipo: Tipo): unknown {
  // null/'' zeram o campo de proposito: corrigir um erro de digitacao tem de
  // ser possivel sem apagar o documento inteiro.
  if (valor === null || valor === undefined) return null;

  switch (tipo.t) {
    case "texto": {
      if (typeof valor !== "string") recusar(caminho, "esperava texto.");
      const v = valor.trim();
      if (!v) return null;
      if (tipo.dominio && !tipo.dominio.includes(v)) {
        recusar(caminho, `"${v}" fora do dominio. Aceitos: ${tipo.dominio.join(" | ")}.`);
      }
      const max = tipo.max ?? 500;
      if (v.length > max) recusar(caminho, `texto com ${v.length} caracteres; o limite e ${max}.`);
      return v;
    }

    case "numero": {
      const bruto = typeof valor === "string" ? valor.trim().replace(",", ".") : valor;
      const n = typeof bruto === "string" ? (bruto === "" ? null : Number(bruto)) : bruto;
      if (n === null) return null;
      if (typeof n !== "number" || !isFinite(n)) recusar(caminho, "esperava numero.");
      // Piso zero por padrao: nenhum campo do diagnostico e contagem negativa.
      const min = tipo.min ?? 0;
      if (n < min) recusar(caminho, `nao pode ser menor que ${min} (recebi ${n}).`);
      if (tipo.max !== undefined && n > tipo.max) {
        recusar(caminho, `nao pode ser maior que ${tipo.max} (recebi ${n}).`);
      }
      if (tipo.inteiro && !Number.isInteger(n)) recusar(caminho, `esperava inteiro (recebi ${n}).`);
      return n;
    }

    case "booleano": {
      if (typeof valor === "boolean") return valor;
      const s = String(valor).trim().toLowerCase();
      if (["true", "sim", "1", "s"].includes(s)) return true;
      if (["false", "nao", "0", "n", ""].includes(s)) return s === "" ? null : false;
      return recusar(caminho, "esperava booleano.");
    }

    case "data":
      return validarData(caminho, valor);

    case "cnpj":
      return validarCnpj(caminho, valor);

    case "email": {
      const s = String(valor).trim().toLowerCase();
      if (!s) return null;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) recusar(caminho, `e-mail invalido: "${s}".`);
      return s;
    }

    case "lista_texto": {
      if (!Array.isArray(valor)) recusar(caminho, "esperava lista de textos.");
      const max = tipo.maxItens ?? 50;
      if (valor.length > max) recusar(caminho, `lista com ${valor.length} itens; o limite e ${max}.`);
      const itens: string[] = [];
      valor.forEach((x, i) => {
        const v = validar(`${caminho}[${i}]`, x, { t: "texto", max: tipo.max, dominio: tipo.dominio });
        if (typeof v === "string") itens.push(v);
      });
      return itens;
    }

    case "lista_numero": {
      if (!Array.isArray(valor)) recusar(caminho, "esperava lista de numeros.");
      if (tipo.tamanho !== undefined && valor.length !== tipo.tamanho) {
        recusar(caminho, `esperava exatamente ${tipo.tamanho} valores (recebi ${valor.length}).`);
      }
      return valor.map((x, i) =>
        validar(`${caminho}[${i}]`, x, { t: "numero", min: tipo.min, max: tipo.max }) ?? 0);
    }

    case "objeto": {
      if (!ehObjeto(valor)) recusar(caminho, "esperava objeto.");
      return aplicarLista(valor, tipo.campos, `${caminho}.`);
    }

    case "lista_objeto": {
      if (!Array.isArray(valor)) recusar(caminho, "esperava lista de objetos.");
      const max = tipo.maxItens ?? 200;
      if (valor.length > max) recusar(caminho, `lista com ${valor.length} itens; o limite e ${max}.`);
      return valor.map((x, i) => {
        if (!ehObjeto(x)) recusar(`${caminho}[${i}]`, "esperava objeto.");
        return aplicarLista(x, tipo.campos, `${caminho}[${i}].`);
      });
    }
  }
}

/**
 * Percorre o payload contra a lista branca. Campo fora dela e ERRO, nao
 * descarte silencioso: quem digitou `municipo` precisa saber, senao passa o
 * programa inteiro achando que preencheu.
 */
function aplicarLista(
  entrada: Record<string, unknown>,
  spec: Campos,
  prefixo: string,
): Record<string, unknown> {
  const saida: Record<string, unknown> = {};
  for (const [chave, valor] of Object.entries(entrada)) {
    if (valor === undefined) continue;
    const tipo = spec[chave];
    if (!tipo) {
      const aceitos = Object.keys(spec).sort();
      throw new HttpsError(
        "invalid-argument",
        `Campo desconhecido: ${prefixo}${chave}. ` +
        `Aceitos aqui: ${aceitos.slice(0, 14).join(", ")}` +
        `${aceitos.length > 14 ? ` (+${aceitos.length - 14})` : ""}. ` +
        `A lista branca vem do SCHEMA.md — se o campo e legitimo, ele entra la primeiro.`,
      );
    }
    saida[chave] = validar(prefixo + chave, valor, tipo);
  }
  return saida;
}

/* ══════════════════════════════════════════════════════════════════
 * Diferenca entre o que esta gravado e o que chegou
 * ══════════════════════════════════════════════════════════════════ */

/** Serializacao com chaves ordenadas — sem isso, reordenar chaves vira "mudou". */
function estavel(v: unknown): string {
  if (v === null || v === undefined) return "null";
  if (Array.isArray(v)) return `[${v.map(estavel).join(",")}]`;
  if (ehObjeto(v)) {
    return `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${estavel(v[k])}`).join(",")}}`;
  }
  return JSON.stringify(v);
}

function resumir(v: unknown): string {
  if (v === null || v === undefined) return "—";
  if (Array.isArray(v)) return `${v.length} item(ns)`;
  if (ehObjeto(v)) return "(objeto)";
  const s = String(v);
  return s.length > 40 ? `${s.slice(0, 39)}…` : s;
}

/* ══════════════════════════════════════════════════════════════════
 * Autorizacao
 * ══════════════════════════════════════════════════════════════════ */

interface Ator {
  uid: string;
  nome: string;
  via: "plataforma" | "comite_administrativo" | "comite_gestor";
  /** 'rede' escreve o diagnostico de qualquer IES; 'ies' so o da propria. */
  abrangencia: "rede" | "ies";
  ies: string | null;
}

const PAPEIS_QUE_PREENCHEM = ["comite_administrativo", "comite_gestor"];

async function exigirPodeEditarDiagnostico(
  auth: { uid: string; token?: Record<string, unknown> } | undefined,
  rede: string,
  iesCoordenadora: string | null,
): Promise<Ator> {
  if (!auth) throw new HttpsError("unauthenticated", "Login necessario.");

  if (ehPlataforma(auth)) {
    const u = await db.collection("usuarios").doc(auth.uid).get();
    return {
      uid: auth.uid,
      nome: (u.data()?.nome as string) || (auth.token?.email as string) || auth.uid,
      via: "plataforma",
      abrangencia: "rede",
      ies: null,
    };
  }

  const m = await getMembro(rede, auth.uid);
  if (!m || !m.ativo) {
    throw new HttpsError("permission-denied", `Voce nao e membro ativo da rede "${rede}".`);
  }
  if (!PAPEIS_QUE_PREENCHEM.includes(m.papel)) {
    throw new HttpsError(
      "permission-denied",
      "So o Comite Administrativo e o Comite Gestor preenchem o diagnostico " +
      `(seu papel: ${m.papel}).`,
    );
  }

  const ies = siglaCanonica(m.ies_origem) || null;
  const daCoordenadora = !!ies && !!iesCoordenadora && ies === iesCoordenadora;

  // Ver o cabecalho: CA sem IES declarada e o admin da rede, nao um orfao.
  if (!ies) {
    if (m.papel === "comite_administrativo") {
      return { uid: auth.uid, nome: nomeDoAtor(m, auth.uid), via: "comite_administrativo", abrangencia: "rede", ies: null };
    }
    throw new HttpsError(
      "failed-precondition",
      "Seu vinculo nao registra a IES de origem, entao nao da para saber qual " +
      "diagnostico e o seu. Peca ao Comite Administrativo para preencher ies_origem.",
    );
  }

  return {
    uid: auth.uid,
    nome: nomeDoAtor(m, auth.uid),
    via: m.papel === "comite_administrativo" ? "comite_administrativo" : "comite_gestor",
    abrangencia: daCoordenadora ? "rede" : "ies",
    ies,
  };
}

/* ══════════════════════════════════════════════════════════════════
 * salvarDiagnostico
 * ══════════════════════════════════════════════════════════════════ */

interface PayloadDiagnostico {
  rede: string;
  sigla: string;
  dados?: Record<string, unknown>;
}

export const salvarDiagnostico = onCall<PayloadDiagnostico>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const p = request.data || ({} as PayloadDiagnostico);
    const rede = String(p.rede || "").trim().toLowerCase();
    if (!rede) throw new HttpsError("invalid-argument", "rede e obrigatoria.");

    const sigla = siglaCanonica(p.sigla);
    const docId = idDaSigla(p.sigla);
    if (!sigla || !docId) {
      throw new HttpsError(
        "invalid-argument",
        "sigla da IES e obrigatoria e precisa ter letra ou numero (ex.: UFG, IF GOIANO).",
      );
    }
    if (sigla.length > 40) {
      throw new HttpsError("invalid-argument", "sigla longa demais (limite 40 caracteres).");
    }

    const redeSnap = await getRede(rede);
    const iesCoordenadora = siglaCanonica((redeSnap.data() as { ies_coordenadora?: string })
      ?.ies_coordenadora) || null;

    const ator = await exigirPodeEditarDiagnostico(request.auth as never, rede, iesCoordenadora);
    if (ator.abrangencia === "ies" && ator.ies !== sigla) {
      throw new HttpsError(
        "permission-denied",
        `Voce responde pela IES ${ator.ies} e so pode preencher o diagnostico dela. ` +
        `Para mexer no de ${sigla}, fale com a IES coordenadora` +
        `${iesCoordenadora ? ` (${iesCoordenadora})` : ""}.`,
      );
    }

    // Lista branca. Roda ANTES de qualquer leitura: payload torto nao merece
    // nem uma ida ao Firestore.
    // `sigla` vem no topo do payload e e a chave do documento; se vier
    // repetida dentro de `dados`, a de cima manda.
    const { sigla: _repetida, ...entrada } = (p.dados && ehObjeto(p.dados) ? p.dados : {});
    const valores = aplicarLista(entrada, CAMPOS_DIAGNOSTICO, "");

    const colRef = db.collection("redes").doc(rede).collection("diagnostico");
    const ref = colRef.doc(docId);

    const resultado = await db.runTransaction(async (t) => {
      const snap = await t.get(ref);
      const atual = (snap.data() || {}) as Record<string, unknown>;
      const criado = !snap.exists;

      // `papel` deriva de quem e a coordenadora quando a rede declara isso —
      // caso contrario duas IES poderiam se declarar coordenadoras e a peca
      // que vai para a CAPES sairia incoerente.
      let papel = (valores.papel as string | null | undefined)
        ?? (atual.papel as string | undefined)
        ?? null;
      if (iesCoordenadora) {
        const derivado = sigla === iesCoordenadora ? "coordenadora" : "associada";
        if (papel && papel !== derivado) {
          throw new HttpsError(
            "failed-precondition",
            `A rede "${rede}" declara ${iesCoordenadora} como coordenadora, entao ` +
            `${sigla} e "${derivado}" — nao "${papel}". Corrija em redes/${rede} se a ` +
            "coordenacao mudou.",
          );
        }
        papel = derivado;
      } else if (papel === "coordenadora") {
        // Sem ies_coordenadora no doc da rede, a unicidade so se garante
        // olhando as irmas — e dentro da transacao, senao duas chamadas
        // simultaneas passam as duas.
        const outras = await t.get(colRef.where("papel", "==", "coordenadora"));
        const conflito = outras.docs.find(d => d.id !== docId);
        if (conflito) {
          throw new HttpsError(
            "failed-precondition",
            `${conflito.id} ja esta marcada como coordenadora desta rede. ` +
            "Uma rede tem uma coordenadora so.",
          );
        }
      }
      if (!papel) papel = "associada";

      // Diferenca campo a campo — o historico guarda O QUE MUDOU, nao o
      // documento inteiro; senao cada salvamento duplicaria o diagnostico
      // dentro do proprio documento e o 1 MB acabaria rapido.
      const mudancas: string[] = [];
      const camposAlterados: string[] = [];
      for (const [campo, novo] of Object.entries(valores)) {
        if (estavel(atual[campo]) === estavel(novo)) continue;
        camposAlterados.push(campo);
        mudancas.push(`${campo}: ${resumir(atual[campo])} -> ${resumir(novo)}`);
      }
      if (papel !== atual.papel) {
        camposAlterados.push("papel");
        mudancas.push(`papel: ${resumir(atual.papel)} -> ${papel}`);
      }

      // Campos digitados por gente. O importador le esta lista e nao encosta
      // neles — e o unico jeito de a planilha e o formulario conviverem sem um
      // apagar o outro toda madrugada.
      const jaManuais = new Set(
        Array.isArray(atual.campos_manuais) ? (atual.campos_manuais as string[]) : [],
      );
      const novosManuais = Object.keys(valores).filter(c => !jaManuais.has(c));

      if (!criado && !camposAlterados.length && !novosManuais.length) {
        return { criado: false, alterado: false, campos: [] as string[] };
      }

      const patch: Record<string, unknown> = {
        ...valores,
        sigla,
        papel,
        atualizado_em: FieldValue.serverTimestamp(),
        atualizado_por: ator.uid,
        atualizado_por_nome: ator.nome,
        fonte_ultima_escrita: "callable",
      };

      // Marcar como enviado sem data de envio deixaria o controle de prazo
      // cego; a data do ato e hoje.
      if (patch.status === "enviado" && !valores.data_envio && !atual.data_envio) {
        patch.data_envio = new Date().toISOString().slice(0, 10);
      }

      if (criado) {
        patch.criado_em = FieldValue.serverTimestamp();
        patch.criado_por = ator.uid;
        patch.criado_por_nome = ator.nome;
        if (patch.status === undefined || patch.status === null) patch.status = "pendente";
      }

      if (camposAlterados.length) {
        patch.historico = FieldValue.arrayUnion({
          acao: criado ? "criado" : "atualizado",
          por: ator.uid,
          por_nome: ator.nome,
          via: ator.via,
          em: Timestamp.now(),          // serverTimestamp nao funciona em array
          campos: camposAlterados.slice(0, 40),
          detalhe: mudancas.join(" · ").slice(0, 1500),
        });
      }
      if (novosManuais.length) {
        patch.campos_manuais = FieldValue.arrayUnion(...novosManuais);
      }

      t.set(ref, patch, { merge: true });
      return { criado, alterado: camposAlterados.length > 0, campos: camposAlterados };
    });

    return {
      ok: true,
      rede,
      sigla,
      id: docId,
      papel_escopo: ator.abrangencia,
      ...resultado,
    };
  },
);

/* ══════════════════════════════════════════════════════════════════
 * salvarDiagnosticoSwot
 * ══════════════════════════════════════════════════════════════════ */

interface PayloadSwot {
  rede: string;
  dados?: Record<string, unknown>;
}

/**
 * SWOT e peca CONSOLIDADA da rede (documento unico, id "rede"), nao ha uma por
 * IES. Por isso exige abrangencia de rede: se cada associada pudesse reescrever
 * o texto, o ultimo a salvar apagaria a analise das outras sem deixar rastro no
 * lugar certo. A contribuicao de cada associada entra no diagnostico dela.
 */
export const salvarDiagnosticoSwot = onCall<PayloadSwot>(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const p = request.data || ({} as PayloadSwot);
    const rede = String(p.rede || "").trim().toLowerCase();
    if (!rede) throw new HttpsError("invalid-argument", "rede e obrigatoria.");

    const redeSnap = await getRede(rede);
    const iesCoordenadora = siglaCanonica((redeSnap.data() as { ies_coordenadora?: string })
      ?.ies_coordenadora) || null;

    const ator = await exigirPodeEditarDiagnostico(request.auth as never, rede, iesCoordenadora);
    if (ator.abrangencia !== "rede") {
      throw new HttpsError(
        "permission-denied",
        "O SWOT e a analise consolidada da rede: so a IES coordenadora" +
        `${iesCoordenadora ? ` (${iesCoordenadora})` : ""} ou a plataforma o editam. ` +
        `Registre a contribuicao de ${ator.ies} no diagnostico da propria IES.`,
      );
    }

    const entrada = p.dados && ehObjeto(p.dados) ? p.dados : {};
    const valores = aplicarLista(entrada, CAMPOS_SWOT, "");
    if (!Object.keys(valores).length) {
      throw new HttpsError(
        "invalid-argument",
        "Nada a salvar. Informe ao menos um de: forcas, fraquezas, oportunidades, ameacas.",
      );
    }

    const ref = db.collection("redes").doc(rede).collection("diagnostico_swot").doc("rede");

    const resultado = await db.runTransaction(async (t) => {
      const snap = await t.get(ref);
      const atual = (snap.data() || {}) as Record<string, unknown>;
      const criado = !snap.exists;

      const mudancas: string[] = [];
      const camposAlterados: string[] = [];
      for (const [campo, novo] of Object.entries(valores)) {
        if (estavel(atual[campo]) === estavel(novo)) continue;
        camposAlterados.push(campo);
        // Bloco de SWOT e texto corrido: no historico vai o tamanho, nao o
        // texto — dois paragrafos por versao estouram o documento em um ano.
        const tam = (x: unknown) => (typeof x === "string" ? `${x.length} car.` : "—");
        mudancas.push(`${campo}: ${tam(atual[campo])} -> ${tam(novo)}`);
      }
      if (!criado && !camposAlterados.length) return { criado: false, alterado: false, campos: [] as string[] };

      const patch: Record<string, unknown> = {
        ...valores,
        atualizado_em: FieldValue.serverTimestamp(),
        atualizado_por: ator.uid,
        atualizado_por_nome: ator.nome,
        historico: FieldValue.arrayUnion({
          acao: criado ? "criado" : "atualizado",
          por: ator.uid,
          por_nome: ator.nome,
          via: ator.via,
          em: Timestamp.now(),
          campos: camposAlterados,
          detalhe: mudancas.join(" · ").slice(0, 500),
        }),
      };
      if (criado) {
        patch.criado_em = FieldValue.serverTimestamp();
        patch.criado_por = ator.uid;
        patch.criado_por_nome = ator.nome;
      }

      t.set(ref, patch, { merge: true });
      return { criado, alterado: true, campos: camposAlterados };
    });

    return { ok: true, rede, id: "rede", ...resultado };
  },
);
