/**
 * firebase.ts — inicializacao do Admin SDK para a codebase capes-global.
 *
 * Importado por `src/index.ts` antes de qualquer funcao, para garantir que o
 * app exista quando os modulos forem carregados.
 *
 * NOTA: este arquivo foi RECRIADO. O `.gitignore` da codebase tinha a regra
 * `lib/` sem barra inicial, que casava tanto o build da raiz quanto
 * `src/lib/` — os fontes compartilhados nunca foram commitados e se perderam.
 * A regra virou `/lib/`. `vinculos.ts` e `mailer.ts` foram reconstruidos do
 * mesmo jeito; o cabecalho de cada um registra de onde saiu a semantica.
 */

import { getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

if (!getApps().length) {
  initializeApp();
}

export const db = getFirestore();
