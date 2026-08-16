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
 *   gcloud auth application-default login
 *   node ferramentas/bootstrap-plataforma.js alguem@qaleph.com
 *   node ferramentas/bootstrap-plataforma.js alguem@qaleph.com --remover
 *   node ferramentas/bootstrap-plataforma.js --listar
 *
 * CREDENCIAL — duas possíveis, e a ordem importa.
 *
 * O jeito antigo era GOOGLE_APPLICATION_CREDENTIALS apontando para uma chave de
 * conta de serviço. Organizações novas bloqueiam a criação dessas chaves
 * (constraints/iam.disableServiceAccountKeyCreation), e com razão: é credencial
 * eterna, que não expira, não se rastreia até uma pessoa e vaza em repositório.
 * O `qaleph.com` bloqueia. A variável continua funcionando para quem já tem uma
 * chave, mas não é mais o caminho.
 *
 * O caminho é o Application Default Credentials: `gcloud auth
 * application-default login` autentica a PESSOA, o token expira sozinho, e
 * `gcloud auth application-default revoke` desfaz. Nada permanente em disco.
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

// Com ADC de usuário não há project_id embutido, como haveria numa chave de
// conta de serviço. Sem dizer qual é, o SDK não sabe em que projeto mexer — e
// errar o projeto aqui é conceder acesso total no lugar errado.
const PROJETO = process.env.GOOGLE_CLOUD_PROJECT
  || process.env.GCLOUD_PROJECT
  || 'global-qaleph';

admin.initializeApp({ projectId: PROJETO });

/** Falta de credencial tem conserto conhecido — vale dizer qual, não só falhar. */
function explicarCredencial(e) {
  const msg = String((e && e.message) || e);
  if (!/credential|default credentials|UNAUTHENTICATED|could not load/i.test(msg)) {
    return false;
  }
  console.error(
    'Não há credencial para falar com o projeto ' + PROJETO + '.\n\n'
    + 'Autentique-se como você mesmo (não cria chave nenhuma):\n'
    + '  gcloud auth application-default login\n\n'
    + 'Se preferir usar uma chave de conta de serviço que já exista:\n'
    + '  set GOOGLE_APPLICATION_CREDENTIALS=C:\\caminho\\chave.json\n\n'
    + 'Detalhe original: ' + msg
  );
  return true;
}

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
  if (!explicarCredencial(e)) console.error(e && e.message ? e.message : e);
  process.exit(1);
});
