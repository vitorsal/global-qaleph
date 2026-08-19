/**
 * anexo3.ts — as 7 dimensões do Anexo III, do lado do servidor.
 *
 * Espelho de `public/redes/assets/dimensoes-taxonomia.js`, reduzido ao que o
 * backend precisa: qual dimensão é, como se chama, e em que coleções o registro
 * dela mora. As colunas, os ícones e os campos do diagnóstico ficam lá — são
 * apresentação, e o servidor não desenha tela.
 *
 * ── Por que uma segunda cópia, e por que ela não deriva ──
 *
 * A taxonomia é do Edital 13/2025: não muda por rede, e muda raramente. O
 * arquivo do frontend é um `<script>` clássico que escreve `window.CGT_DIMENSOES`
 * — não é módulo, não é JSON, e não há como importá-lo de dentro das Functions
 * sem inventar um passo de build para uma lista de sete itens.
 *
 * O risco de duas cópias é a divergência, e ela não é hipotética: um bloco novo
 * numa dimensão do frontend faria este aviso deixar de cobrar justamente o
 * cadastro recém-criado, em silêncio e para sempre. Por isso a cópia é
 * PINADA por teste (`test/anexo3.test.ts`), que lê o arquivo do frontend, o
 * executa num sandbox e compara item a item. Divergir quebra o build, e não a
 * produção.
 *
 * `filtro` existe por causa de `curriculo_internacional`, que é polimórfica: a
 * mesma coleção guarda disciplina e curso (Dimensão 3) e evento (Dimensão 4).
 * Sem ele, perguntar "a Dimensão 4 tem registro?" responderia sim por causa de
 * uma disciplina, que é da 3.
 */

/** Um lugar onde o registro de uma dimensão mora. */
export interface BlocoDimensao {
  colecao: string;
  filtro?: { campo: string; valor: string };
}

export interface DimensaoAnexo3 {
  num: number;
  slug: string;
  nome: string;
  blocos: BlocoDimensao[];
}

export const DIMENSOES_ANEXO3: DimensaoAnexo3[] = [
  {
    num: 1,
    slug: "governanca",
    nome: "Governança e compromisso institucional",
    blocos: [
      // 6.2.1 do Manual do Sistema Global: as tres perguntas de plano
      // estrategico e a lista de recursos, por IES e por ano.
      { colecao: "governanca_ies" },
      { colecao: "governanca" },
      { colecao: "plano_acao_pei" },
      { colecao: "riscos" },
    ],
  },
  {
    num: 2,
    slug: "cooperacao",
    nome: "Cooperação e visibilidade internacional",
    blocos: [
      { colecao: "convenios" },
      // Anexo III 6.2.3 e 6.2.4. Colecoes proprias, e nao filtros de
      // `convenios`: as contagens do edital sao de unidades diferentes —
      // acordos, PROGRAMAS, beneficiados e projetos — e as relacoes entre elas
      // sao n:n. `projetos_cooperacao` nao e' `projetos`: aquele e' o projeto
      // da Rede dentro de um tema, este e' o do sistema academico da
      // instituicao.
      { colecao: "cotutelas" },
      { colecao: "projetos_cooperacao" },
      // `projetos` e `comunicacao` sairam: nenhuma das duas e' item do Anexo
      // III para esta dimensao. Sem lugar em dimensao nenhuma, elas deixam de
      // ser cobradas pelo aviso semanal — as telas proprias continuam.
    ],
  },
  {
    num: 3,
    slug: "curriculo",
    nome: "Internacionalização do currículo (IoC)",
    blocos: [
      // Multilinguismo e' 6.2.7, e nao 6.2.x da dimensao 2 — veio de la'.
      { colecao: "comunicacao_ppgs" },
      { colecao: "curriculo_internacional", filtro: { campo: "registro", valor: "disciplina" } },
      { colecao: "curriculo_internacional", filtro: { campo: "registro", valor: "curso" } },
    ],
  },
  {
    num: 4,
    slug: "casa",
    nome: "Internacionalização em casa",
    blocos: [
      { colecao: "curriculo_internacional", filtro: { campo: "registro", valor: "evento" } },
      // O acolhimento de estrangeiros, que o Anexo II lista junto com os
      // seminarios e que nunca teve variante propria.
      { colecao: "curriculo_internacional", filtro: { campo: "registro", valor: "acolhimento" } },
      // 6.2.9: um registro por pessoa presente, exceto mobilidade.
      { colecao: "presencas_internacionais" },
    ],
  },
  {
    num: 5,
    slug: "mobilidade",
    nome: "Mobilidade acadêmica internacional",
    blocos: [
      { colecao: "mobilidade" },
      { colecao: "bolsas" },
      { colecao: "editais_internos" },
      { colecao: "afastamentos" },
    ],
  },
  {
    num: 6,
    slug: "producao",
    nome: "Produção intelectual internacionalizada",
    blocos: [
      { colecao: "producao_cientifica" },
      { colecao: "propriedade_intelectual" },
    ],
  },
  {
    num: 7,
    slug: "setor-nao-academico",
    nome: "Ações com setor não acadêmico",
    blocos: [
      { colecao: "setor_nao_academico" },
    ],
  },
];

/**
 * O endereço da dimensão dentro da rede — o mesmo que a barra lateral abre.
 *
 * Não é `urlModulo(rede, 'dimensao')`: sem o slug a URL cai na tela de dimensão
 * sem saber qual, que é o estado "Dimensão não encontrada".
 */
export function caminhoDaDimensao(d: DimensaoAnexo3): string {
  return `dimensao/${d.slug}`;
}

/**
 * Que variante é este documento de `curriculo_internacional`.
 *
 * Porta de `window.CGT_TIPO_REGISTRO`, em
 * `public/redes/assets/dimensoes-taxonomia.js`, e pinada pelo mesmo teste.
 *
 * `registro` manda; sem ele, o formato decide. O documento gravado pelo
 * formulário sempre traz o campo — `fixos` o carimba a partir do próprio
 * `filtro` do bloco —, então quem chega sem ele é seed e importação. E é
 * justamente esse dado que não pode divergir entre as telas e o aviso: um
 * evento importado sem `registro` aparece no módulo Currículo, conta no
 * indicador da Dimensão 4 e apareceria como "nada cadastrado" no e-mail, que é
 * a contradição visível a quem recebe os dois.
 *
 * Por isso o servidor NÃO responde esta pergunta com `where('registro','==',…)`:
 * a consulta do Firestore não casa documento sem o campo, e não há como ensinar
 * a inferência a ela. Ver `blocoTemRegistro`.
 */
export function tipoRegistro(d: Record<string, unknown> | null | undefined): string {
  if (!d) return "";
  const r = String(d.registro ?? "").trim().toLowerCase();
  if (r) return r;
  if (Array.isArray(d.ppgs)) return "ies";
  if (d.ppg || d.discentes_matriculados !== undefined) return "disciplina";
  if (d.publico_estimado !== undefined || d.data_inicio) return "evento";
  if (d.vagas !== undefined || d.publico_alvo) return "curso";
  return "";
}

/** O documento cabe no filtro do bloco? Só `registro` passa pela inferência. */
export function blocoCasa(
  d: Record<string, unknown>,
  filtro?: { campo: string; valor: string },
): boolean {
  if (!filtro) return true;
  if (filtro.campo === "registro") return tipoRegistro(d) === filtro.valor;
  return String(d[filtro.campo] ?? "") === filtro.valor;
}
