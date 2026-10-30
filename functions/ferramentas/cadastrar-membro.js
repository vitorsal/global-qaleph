#!/usr/bin/env node
/**
 * cadastrar-membro.js — cadastra (ou reativa) um vínculo de rede pelo Admin
 * SDK, como se fosse a plataforma chamando a callable `cadastrarMembro`.
 *
 * Existe porque às vezes o próprio Comitê Administrativo ainda não existe
 * para cadastrar o primeiro — o mesmo motivo de `bootstrap-plataforma.js`
 * existir para a claim de plataforma. Reaproveita o MESMO código da callable
 * de produção (`lib/lib/membros.js` — `getRede`, `montarVinculo` —, compilado
 * de `src/lib/membros.ts`), em vez de reescrever a forma do documento aqui:
 * assim o vínculo criado por este script é idêntico ao que a tela cria, e as
 * 388 provas de `npm test` continuam cobrindo o formato.
 *
 * Age como a PLATAFORMA agiria: não exige o documento comprobatório (o
 * mesmo alívio que `criarRede` já dá ao primeiro Comitê Administrativo — ver
 * o comentário "A plataforma segue de fora" em `gerirMembros.ts`) e não
 * verifica hierarquia — quem roda isto com a própria credencial de produção
 * JÁ É a autoridade mais alta.
 *
 * USO
 *   gcloud auth application-default login
 *   npm run build              (garante que lib/ existe e está atualizado)
 *   node ferramentas/cadastrar-membro.js <rede> <email> <papel> [opções]
 *
 *   papel: comite_administrativo | comite_gestor | coord_tema | coord_projeto
 *
 * OPÇÕES
 *   --nome="Nome Completo"   opcional — sem ele, o convite chega sem nome, e
 *                            a própria pessoa completa ao entrar
 *   --ies=SIGLA              opcional. Para comite_administrativo, sem esta
 *                            opção o vínculo nasce na IES COORDENADORA da
 *                            rede — é o mesmo default que a plataforma usa
 *   --tema="Nome do Tema"    obrigatório para coord_tema
 *   --projeto=ID             obrigatório para coord_projeto
 *   --sem-convite            grava o vínculo mas NÃO envia o e-mail de convite
 *   --reenviar               a pessoa já é membro ativo (mesmo papel) e só o
 *                            e-mail falhou — reenvia sem tocar no vínculo,
 *                            igual à callable `reenviarConvite`
 *   --dry-run                só mostra o que faria — não grava nada, não envia
 *
 * EXEMPLO (Comitê Administrativo de uma Rede)
 *   node ferramentas/cadastrar-membro.js demo admin@instituicao.edu.br comite_administrativo
 *   node ferramentas/cadastrar-membro.js demo admin@instituicao.edu.br comite_administrativo --reenviar
 *
 * Se a pessoa já for membro ATIVO da rede, o script recusa e não faz nada —
 * trocar o papel de alguém é a tela (desativar + recadastrar), não este
 * atalho, para não perder o histórico de auditoria que só a callable grava
 * com o `por`/`por_nome` de quem decidiu de fato. `--reenviar` é a única
 * exceção: não muda o vínculo, só repete o e-mail.
 */
'use strict';

const admin = require('firebase-admin');

const args = process.argv.slice(2);
const flags = new Map();
const posicionais = [];
for (const a of args) {
  if (a.startsWith('--')) {
    const [chave, ...resto] = a.slice(2).split('=');
    flags.set(chave, resto.length ? resto.join('=') : true);
  } else {
    posicionais.push(a);
  }
}

const [REDE, EMAIL, PAPEL] = posicionais;
const NOME = flags.get('nome') || '';
const IES = flags.get('ies') || null;
const TEMA = flags.get('tema') || null;
const PROJETO_ID = flags.get('projeto') || null;
const SEM_CONVITE = flags.has('sem-convite');
const REENVIAR = flags.has('reenviar');
const DRY_RUN = flags.has('dry-run');

if (!REDE || !EMAIL || !PAPEL) {
  console.error('Falta rede, e-mail ou papel. Veja o cabeçalho do arquivo para o uso.');
  process.exit(1);
}

// Mesma resolução de projeto de `bootstrap-plataforma.js`: com ADC de
// usuário não há project_id embutido, como haveria numa chave de conta de
// serviço. Errar o projeto aqui é escrever no lugar errado.
const PROJETO = process.env.GOOGLE_CLOUD_PROJECT
  || process.env.GCLOUD_PROJECT
  || 'global-qaleph';

admin.initializeApp({ projectId: PROJETO });

/**
 * Carrega `functions/.env` em `process.env`, se ainda não estiver lá.
 *
 * `mailer.ts` lê GMAIL_CLIENT_ID/SECRET/REFRESH_TOKEN via `defineString`, que
 * é `process.env[nome]`. Isso só é populado sozinho quando o Firebase CLI
 * roda a função — `firebase deploy`, `firebase emulators:start` — porque é o
 * CLI quem lê o `.env` e prepara o ambiente. Rodando este script direto com
 * `node`, ninguém faz essa parte, e o convite falhava com "No access,
 * refresh token, API key ou refresh handler callback is set" mesmo com o
 * `.env` presente e correto — o arquivo nunca tinha sido lido.
 */
function carregarEnv() {
  const fs = require('fs');
  const path = require('path');
  const caminho = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(caminho)) return;
  for (const linha of fs.readFileSync(caminho, 'utf8').split('\n')) {
    const l = linha.trim();
    if (!l || l.startsWith('#')) continue;
    const m = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(l);
    if (!m) continue;
    const chave = m[1];
    let valor = m[2].trim();
    if ((valor.startsWith('"') && valor.endsWith('"'))
        || (valor.startsWith("'") && valor.endsWith("'"))) {
      valor = valor.slice(1, -1);
    }
    if (!(chave in process.env)) process.env[chave] = valor;
  }
}
carregarEnv();

// Carregado DEPOIS do initializeApp: `lib/lib/firebase.js` só inicializa se
// nenhum app existir ainda, e este script quer o app com o projectId certo.
const { db } = require('../lib/lib/firebase');
const { PAPEIS, getRede, montarVinculo } = require('../lib/lib/membros');
const { enviarConvite } = require('../lib/lib/convite');
const { FieldValue, Timestamp } = require('firebase-admin/firestore');

/** Mesmo diagnóstico de credencial de `bootstrap-plataforma.js`. */
function explicarCredencial(e) {
  const msg = String((e && e.message) || e);
  if (!/credential|default credentials|UNAUTHENTICATED|could not load/i.test(msg)) {
    return false;
  }
  console.error(
    'Não há credencial para falar com o projeto ' + PROJETO + '.\n\n'
    + 'Autentique-se como você mesmo (não cria chave nenhuma):\n'
    + '  gcloud auth application-default login\n\n'
    + 'Detalhe original: ' + msg
  );
  return true;
}

async function cadastrar() {
  const rede = String(REDE).trim().toLowerCase();
  const email = String(EMAIL).trim().toLowerCase();
  const papel = String(PAPEL).trim();

  if (!PAPEIS.includes(papel)) {
    console.error(`papel inválido: "${papel}". Use um de: ${PAPEIS.join(', ')}`);
    process.exit(1);
  }
  if (papel === 'coord_tema' && !TEMA) {
    console.error('coord_tema exige --tema="Nome do Tema" — sem ele a pessoa entra e não vê nada do tema dela.');
    process.exit(1);
  }
  if (papel === 'coord_projeto' && !PROJETO_ID) {
    console.error('coord_projeto exige --projeto=ID — sem ele a pessoa entra e não vê o projeto dela.');
    process.exit(1);
  }

  const redeSnap = await getRede(rede); // lança se a rede não existir, ou estiver inativa
  const redeData = redeSnap.data() || {};
  const iesCoordenadora = redeData.ies_coordenadora || null;

  let temaId = TEMA || null;
  if (papel === 'coord_projeto' && !temaId) {
    const proj = await db.collection('redes').doc(rede)
      .collection('projetos').doc(String(PROJETO_ID)).get();
    temaId = (proj.data() || {}).tema || null;
  }

  // Mesmo default que `iesDoCadastro` usa quando quem cadastra é a
  // plataforma: sem IES pedida, o Comitê Administrativo nasce na
  // coordenadora — é de lá que ele responde pela rede.
  const iesOrigem = IES || (papel === 'comite_administrativo' ? iesCoordenadora : null);

  // Identidade global: acha ou cria a conta — o mesmo caminho de
  // `cadastrarMembro`. Não exige login prévio, ao contrário de
  // `bootstrap-plataforma.js`: aqui a conta pode nascer agora mesmo.
  let nome = NOME;
  let uid;
  try {
    const existenteAuth = await admin.auth().getUserByEmail(email);
    uid = existenteAuth.uid;
    if (!nome) nome = existenteAuth.displayName || '';
  } catch (e) {
    if (e.code !== 'auth/user-not-found') throw e;
    uid = DRY_RUN ? '(novo uid — não criado em dry-run)' : (await admin.auth().createUser({
      email, ...(nome ? { displayName: nome } : {}), emailVerified: false,
    })).uid;
  }

  const ref = uid.startsWith('(')
    ? null
    : db.collection('redes').doc(rede).collection('membros').doc(uid);
  const existenteSnap = ref && await ref.get();
  const existente = existenteSnap && existenteSnap.exists ? existenteSnap.data() : null;

  if (existente && existente.ativo) {
    if (!REENVIAR) {
      console.log(
        `${nome || email} já é membro ATIVO desta rede (papel: ${existente.papel}). `
        + 'Nada a fazer — trocar o papel é pela tela (desativar e recadastrar), '
        + 'para manter o histórico de auditoria. Se o convite não chegou, rode '
        + 'de novo com --reenviar.'
      );
      return;
    }

    // Não toca no vínculo — só repete o e-mail, com os dados que já estão
    // gravados (e não os que vieram na linha de comando, que podem nem ter
    // sido passados). Mesmo caminho da callable `reenviarConvite`.
    if (DRY_RUN) {
      console.log(`[dry-run] reenviaria o convite a ${existente.email} (papel: ${existente.papel}).`);
      return;
    }
    const saiu = await enviarConvite({
      email: existente.email, nome: existente.nome, papel: existente.papel, rede,
      redeNome: redeData.nome, tema: existente.tema_id || null,
      projeto: existente.projeto_id || null,
      iesOrigem: existente.ies_origem ?? null, iesCoordenadora,
    });
    console.log(saiu
      ? 'Convite reenviado para ' + existente.email + '.'
      : 'ATENÇÃO: o convite NÃO saiu. Confira "Enviar como" para global@qaleph.com '
        + 'no Gmail, e os logs da função.');
    return;
  }

  const resumo = `${email} (uid ${uid}) como ${papel} em "${rede}"`
    + (iesOrigem ? ` — IES: ${iesOrigem}` : '')
    + (temaId ? ` — tema: ${temaId}` : '')
    + (PROJETO_ID ? ` — projeto: ${PROJETO_ID}` : '');

  if (DRY_RUN) {
    console.log('[dry-run] cadastraria: ' + resumo);
    console.log('[dry-run] convite: ' + (SEM_CONVITE ? 'não enviaria' : 'enviaria'));
    return;
  }

  // Quem age aqui é quem tem a credencial de produção nas mãos — a mesma
  // autoridade que a callable reserva à plataforma. Fica registrado como tal
  // no histórico, e não como um uid de pessoa qualquer.
  const ator = { uid: 'ferramenta:cadastrar-membro', nome: 'Script administrativo (via plataforma)' };

  if (existente) {
    await ref.update({
      papel, nome, email,
      ies_origem: iesOrigem ?? existente.ies_origem ?? null,
      tema_id: temaId,
      projeto_id: PROJETO_ID || null,
      ativo: true, data_fim: null, desativado_por: null, motivo_saida: null,
      historico: FieldValue.arrayUnion({
        acao: 'reativado', por: ator.uid, por_nome: ator.nome, em: Timestamp.now(),
        detalhe: `papel=${papel} (ferramenta cadastrar-membro.js)`,
      }),
    });
  } else {
    await ref.set(montarVinculo({
      uid, nome, email, papel,
      ies_origem: iesOrigem, tema_id: temaId, projeto_id: PROJETO_ID || null,
      ator,
    }));
  }

  await db.collection('usuarios').doc(uid).set({
    nome, email, criado_em: FieldValue.serverTimestamp(),
  }, { merge: true });

  console.log('Cadastrado: ' + resumo);

  if (SEM_CONVITE) {
    console.log('Convite NÃO enviado (--sem-convite).');
    return;
  }

  const enviado = await enviarConvite({
    email, nome, papel, rede, redeNome: redeData.nome,
    tema: temaId, projeto: PROJETO_ID || null,
    iesOrigem, iesCoordenadora,
  });
  console.log(enviado
    ? 'Convite enviado para ' + email + '.'
    : 'ATENÇÃO: o convite NÃO saiu. Confira se "Enviar como" está verificado '
      + 'para global@qaleph.com no Gmail, e os logs da função.');
}

cadastrar().catch((e) => {
  if (!explicarCredencial(e)) console.error(e && e.message ? e.message : e);
  process.exit(1);
});
