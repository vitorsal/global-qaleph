/**
 * site.ts — O endereço do produto, num lugar só.
 *
 * Existia em três cópias (`notificar.ts`, `convite.ts`, `mailer.ts`), e na
 * separação do produto duas delas ficaram para trás apontando para o portal da
 * UFG. E-mail com link errado não quebra teste nenhum: some silenciosamente na
 * caixa de quem recebeu.
 *
 * Mora aqui, e não em `notificar.ts`, porque `notificar` importa `mailer` — pôr
 * a constante lá e importá-la de volta fecharia um ciclo.
 *
 * Para montar o endereço de um módulo use `urlModulo()` de `notificar.ts`, que
 * sanitiza o slug: ele vem de id de documento, que aceita mais caracteres do
 * que `criarRede` valida, e vai parar dentro de uma URL em HTML.
 */
export const SITE_URL = "https://global.qaleph.com";
