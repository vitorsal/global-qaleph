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
      { colecao: "projetos" },
      { colecao: "comunicacao" },
      { colecao: "comunicacao_ppgs" },
    ],
  },
  {
    num: 3,
    slug: "curriculo",
    nome: "Internacionalização do currículo (IoC)",
    blocos: [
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
