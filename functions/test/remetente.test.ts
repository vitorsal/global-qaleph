/**
 * As notificações são da Qaleph, não da UFG.
 *
 * O CAPES-Global.edu é vendido a redes de universidades diferentes. Assinar a
 * notificação como DAF/PRPG/UFG dizia ao destinatário que a mensagem vinha de
 * uma das instituições concorrentes dele — o mesmo erro que as logos no
 * cabeçalho das telas.
 *
 * Este teste olha o HTML montado, e não a intenção: monta um e-mail de verdade
 * pelo `buildHtml` e procura no resultado.
 *
 *   npm run test:remetente
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const CONTATO = 'global@qaleph.com';
const fonte = readFileSync(join(__dirname, '../../src/lib/mailer.ts'), 'utf8');

/** O corpo do template, sem os comentários — é o que o destinatário vê. */
function templateSemComentarios(): string {
  const i = fonte.indexOf('export function buildHtml');
  assert.ok(i > 0, 'buildHtml não encontrado');
  const trecho = fonte.slice(i, fonte.indexOf('export async function sendEmail'));
  return trecho
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

describe('remetente — quem envia é a fornecedora', () => {
  it('o endereço de origem é o da Qaleph', () => {
    assert.match(fonte, new RegExp(`const FROM_EMAIL = "${CONTATO}"`),
      'FROM_EMAIL deixou de ser o endereço da Qaleph');
  });

  it('o nome exibido não cita a UFG nem a PRPG', () => {
    const m = fonte.match(/const FROM_NAME = "([^"]+)"/);
    assert.ok(m, 'FROM_NAME não encontrado');
    assert.doesNotMatch(m[1], /UFG|PRPG|DAF/,
      `o nome do remetente voltou a citar a universidade: "${m[1]}"`);
    assert.match(m[1], /Qaleph/, 'o nome do remetente não diz quem envia');
  });
});

describe('template — nada de universidade no corpo', () => {
  const html = templateSemComentarios();

  it('não menciona UFG, PRPG nem DAF', () => {
    for (const marca of ['UFG', 'PRPG', 'DAF']) {
      assert.ok(!html.includes(marca),
        `"${marca}" voltou ao template do e-mail`);
    }
  });

  it('não aponta para o portal antigo da universidade', () => {
    assert.ok(!html.includes('financeprpg'),
      'o link do rodapé voltou a apontar para financeprpg.web.app');
  });

  it('não carrega imagem nenhuma', () => {
    // Cliente de e-mail bloqueia imagem externa por padrão: logo remota vira
    // quadrado vazio. E logo de terceiro num e-mail sobre a rede de outra
    // universidade é o erro que este trabalho existe para fechar.
    assert.ok(!/<img/i.test(html), 'entrou <img> no template');
  });

  it('o rodapé mostra o endereço de contato, e clicável', () => {
    // No fonte o endereço é a constante; o valor dela é conferido no teste de
    // ponta a ponta, que monta o HTML de verdade.
    assert.match(html, /\$\{CONTATO\}/,
      'o rodapé deixou de exibir o endereço de contato');
    assert.match(html, /mailto:/,
      'o endereço do rodapé precisa ser clicável');
    assert.match(fonte, new RegExp(`const CONTATO = "${CONTATO}"`),
      'a constante de contato não é mais o endereço da Qaleph');
  });

  it('o rodapé diz quem enviou', () => {
    // O que este teste guarda e' que o rodape IDENTIFIQUE quem manda — nunca
    // foi sobre a razao social. O nome do sistema passou a ser "Global.Qaleph"
    // no remetente, no cabecalho e aqui; "Qaleph Tecnologia" saiu porque dizia
    // duas coisas onde cabia uma, e quem recebe procura o sistema, nao a
    // empresa que o fez.
    assert.match(html, /Global\.Qaleph/,
      'o rodapé não identifica quem manda a mensagem');
  });
});

describe('o convite chega assinado do jeito certo', () => {
  it('monta um e-mail completo sem marca de universidade', async () => {
    // Importa o módulo compilado e monta o HTML de ponta a ponta — pega o que
    // a leitura do fonte não pega, como uma marca vinda de outro módulo.
    const { buildHtml } = await import('../src/lib/mailer');
    const html = buildHtml('Bem-vindo à rede GAIA',
      '<p>Você foi cadastrado.</p>', 'https://global.qaleph.com/gaia/painel');
    for (const marca of ['UFG/', 'PRPG', 'DAF/']) {
      assert.ok(!html.includes(marca), `"${marca}" no e-mail montado`);
    }
    assert.ok(html.includes(CONTATO), 'sem o endereço de contato');
    assert.ok(!/<img/i.test(html), 'imagem no e-mail montado');
  });
});
