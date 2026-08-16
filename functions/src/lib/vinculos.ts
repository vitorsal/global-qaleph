/**
 * vinculos.ts — modelo e helpers do array `capes_global_vinculos[]` dos
 * documentos em `usuarios/{uid}`.
 *
 * Espelhado em `firestore.rules` e em
 * `DAF/public/assets/js/capes-global-vinculos.js` (versao client). Qualquer
 * mudanca de semantica aqui precisa acontecer nos tres lugares.
 *
 * Convencao: o papel 'admin_sistema' NAO participa das decisoes de autorizacao
 * deste modulo — ele e implicito quando `usuario.role === 'admin'` (modelo
 * legado preservado). Os helpers abaixo olham apenas o array.
 *
 * NOTA: este arquivo foi RECRIADO. O `.gitignore` da codebase tinha a regra
 * `lib/` sem barra inicial, que casava tanto o build da raiz quanto
 * `src/lib/` — os fontes compartilhados nunca foram commitados e se perderam.
 * A regra virou `/lib/`.
 */

import type { Timestamp } from "firebase-admin/firestore";

/**
 * O identificador de uma rede.
 *
 * Era a uniao fechada `"riuds" | "gaia" | "uniclima"` — as tres redes que
 * existiam quando o sistema atendia um cliente so'. O produto passou a ser
 * vendido a redes de varias universidades, e `criarRede` aceita qualquer slug
 * que case `^[a-z0-9][a-z0-9-]{1,38}$`; manter a uniao aqui fazia quatro
 * callables recusarem, com "Rede invalida", toda rede criada depois dessas
 * tres. O tipo dizia ao compilador uma verdade que o banco ja' nao tinha.
 *
 * Quem valida rede agora e' `getRede` (lib/membros.ts), que confere no banco se
 * ela existe e esta' ativa — checagem que acompanha a realidade sozinha.
 */
export type Rede = string;

/**
 * Papeis que podem aparecer dentro de um vinculo. 'admin_sistema' fica de
 * fora de proposito — ver a convencao no cabecalho.
 */
export type PapelCapesGlobal =
  | "comite_gestor"
  | "comite_administrativo"
  | "coord_tema"
  | "coord_projeto";

/**
 * Uma entrada de `usuarios/{uid}.capes_global_vinculos[]`.
 *
 * As datas sao Timestamp (e nao FieldValue): `serverTimestamp()` nao funciona
 * dentro de array, entao quem grava usa `Timestamp.now()`.
 */
export interface Vinculo {
  id: string;                          // UUID v4
  rede: Rede;
  papel: PapelCapesGlobal;
  // Slug da IES. Nulavel de proposito: o dado real tem entradas sem IES
  // (test/regras.test.ts:65 grava `opts.ies_origem || null`), e
  // onUsuarioVinculosChange.ts:28 filtra defensivamente por
  // `typeof x === "string"` — filtro que so faz sentido se null cabe aqui.
  ies_origem: string | null;
  tema_id: string | null;
  projeto_id: string | null;
  data_inicio: Timestamp;
  data_fim: Timestamp | null;          // null => vinculo ativo
  registrado_por: string;              // uid
  registrado_em: Timestamp;
  ata_cg_path: string | null;
  observacoes: string | null;
  notificado_em: Timestamp | null;     // controle de idempotencia da CF
}

/**
 * Recorte de `usuarios/{uid}` que as funcoes desta codebase leem. O doc tem
 * mais campos (modelo legado); declaramos so o que e consumido aqui.
 */
export interface UsuarioDoc {
  nome?: string;
  email?: string;
  role?: string | null;                // legado; 'admin' => admin_sistema
  capes_global_vinculos?: Vinculo[];
}

/**
 * Formatos de data que podem chegar em `data_fim` em tempo de execucao.
 * O tipo `Vinculo` promete Timestamp, mas docs antigos (migracao, seeds,
 * escrita via client SDK) podem trazer Date ou epoch em ms — o predicado
 * aceita os tres, como o espelho do client.
 */
type DataFimLike = Timestamp | Date | number | null | undefined;

function ehTimestampLike(x: unknown): x is { toMillis(): number } {
  return (
    typeof x === "object" &&
    x !== null &&
    typeof (x as { toMillis?: unknown }).toMillis === "function"
  );
}

/**
 * Vinculo esta ativo se nao tem data_fim ou ela esta no futuro.
 * Data em formato irreconhecivel conta como ativa (nao tira acesso de ninguem
 * por causa de dado malformado).
 */
export function vinculoAtivo(
  vinculo: { data_fim?: DataFimLike } | null | undefined,
  agora: number = Date.now(),
): boolean {
  if (!vinculo) return false;
  const fim = vinculo.data_fim;
  if (!fim) return true;
  const ms = ehTimestampLike(fim) ? fim.toMillis()
    : fim instanceof Date ? fim.getTime()
    : typeof fim === "number" ? fim
    : null;
  return ms === null || ms > agora;
}

/**
 * Retorna apenas os vinculos ativos do usuario (opcionalmente filtrados por
 * rede).
 */
export function getVinculosAtivos(
  usuario: UsuarioDoc | null | undefined,
  rede: Rede | null = null,
): Vinculo[] {
  if (!usuario?.capes_global_vinculos) return [];
  return usuario.capes_global_vinculos.filter(v => {
    if (!vinculoAtivo(v)) return false;
    if (rede && v.rede !== rede) return false;
    return true;
  });
}

/**
 * Retorna os slugs das IES em que o usuario tem vinculo ativo do papel pedido
 * na rede pedida. Usado para "CA da IES coordenadora" (filtro: papel=CA,
 * rede=X, ies_origem === rede.ies_coordenadora).
 */
export function getIesComPapel(
  usuario: UsuarioDoc | null | undefined,
  rede: Rede,
  papel: PapelCapesGlobal,
): (string | null)[] {
  return getVinculosAtivos(usuario, rede)
    .filter(v => v.papel === papel)
    .map(v => v.ies_origem);
}
