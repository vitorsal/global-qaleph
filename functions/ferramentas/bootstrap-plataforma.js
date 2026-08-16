#!/usr/bin/env node
/**
 * bootstrap-plataforma.js — A primeira credencial de plataforma.
 *
 * Num projeto Firebase novo o banco está vazio e ninguém tem a custom claim
 * `plataforma: true`. Sem ela:
 *
 *   - `criarRede` recusa a chamada (ehPlataforma() em lib/membros.ts)
 *   - `firestore.rules` nega a escrita direta em redes/{rede}
 *   - a tela /plataforma abre sem nada e sem explicar
 *
 * E a claim não se concede por documento — é justamente o ponto: ela mora no
 * token, e por isso não se forja do cliente. Então alguém precisa dá-la de
 * fora, uma vez, com o Admin SDK. É este script.
 *
 * A pessoa precisa já ter uma conta no projeto: entre uma vez em
 * global.qaleph.com com o Google antes de rodar isto, senão não há uid.
 *
 * USO
 *   set GOOGLE_APPLICATION_CREDENTIALS=C:\caminho\chave-do-projeto-novo.json
 *   node ferramentas/bootstrap-plataforma.js alguem@qaleph.com
 *   node ferramentas/bootstrap-plataforma.js alguem@qaleph.com --remover
 *   node ferramentas/bootstrap-plataforma.js --listar
 *
 * Depois de conceder, a pessoa precisa SAIR E ENTRAR de novo: a claim entra no
 * token na próxima emissão, e o token em mãos continua valendo sem ela por até
 * uma hora.
 */
'use strict';

const admin = require('firebase-admin');

const args = process.argv.slice(2);
const remover = args.includes('--remover');
const listar = args.includes('--listar');
const email = args.find((a) => !a.startsWith('--'));

if (!listar && !email) {
  console.error('Falta o e-mail. Veja o cabeçalho do arquivo para o uso.');
  process.exit(1);
}

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error(
    'GOOGLE_APPLICATION_CREDENTIALS não está definida.\n'
    + 'Aponte para a conta de serviço do projeto do PRODUTO — não a do financeprpg.'
  );
  process.exit(1);
}

admin.initializeApp();

async function listarTodos() {
  const donos = [];
  let pagina = await admin.auth().listUsers(1000);
  for (;;) {
    for (const u of pagina.users) {
      if (u.customClaims && u.customClaims.plataforma === true) {
        donos.push(u.email || u.uid);
      }
    }
    if (!pagina.pageToken) break;
    pagina = await admin.auth().listUsers(1000, pagina.pageToken);
  }
  if (donos.length === 0) {
    console.log('Ninguém tem a credencial de plataforma neste projeto.');
  } else {
    console.log('Com credencial de plataforma:');
    donos.forEach((d) => console.log('  ' + d));
  }
}

async function conceder() {
  let user;
  try {
    user = await admin.auth().getUserByEmail(email);
  } catch (e) {
    if (e.code === 'auth/user-not-found') {
      console.error(
        `Não existe conta para ${email} neste projeto.\n`
        + 'Peça para essa pessoa entrar uma vez no site antes — é o login que cria o uid.'
      );
      process.exit(1);
    }
    throw e;
  }

  // Preserva o que já houver: sobrescrever o objeto inteiro apagaria qualquer
  // outra claim que venha a existir.
  const claims = Object.assign({}, user.customClaims || {});
  if (remover) delete claims.plataforma;
  else claims.plataforma = true;

  await admin.auth().setCustomUserClaims(user.uid, claims);

  console.log(
    (remover ? 'Removida' : 'Concedida')
    + ` a credencial de plataforma para ${email} (uid ${user.uid}).`
  );
  console.log('A pessoa precisa sair e entrar de novo para o token refletir isso.');
}

(listar ? listarTodos() : conceder()).catch((e) => {
  console.error(e && e.message ? e.message : e);
  process.exit(1);
});
