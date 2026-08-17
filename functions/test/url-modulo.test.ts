/**
 * `urlModulo()` monta o link que vai dentro do e-mail — e o link errado só
 * aparece para quem clica.
 *
 * A sanitização apagava a barra junto com o resto: `dimensao/mobilidade` virava
 * `dimensaomobilidade`, uma URL inválida gerada sem erro e sem log. Quem
 * chamava se defendia com `.split("/")[0]`, que troca o link errado por um link
 * incompleto — `/{rede}/dimensao` sem slug é a tela "Dimensão não encontrada",
 * e o aviso semanal de cadastro pendente levava exatamente para lá.
 *
 * A barra agora passa, mas só como separador. Estes testes guardam as duas
 * pontas: o subcaminho chega inteiro, e nada que pareça caminho para fora do
 * módulo sobrevive à faxina.
 *
 * Roda sem emulador — é função pura sobre string.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { urlModulo, SITE_URL } from '../src/lib/notificar';
import { DIMENSOES_ANEXO3, caminhoDaDimensao } from '../src/lib/anexo3';

describe('urlModulo — o subcaminho do módulo', () => {
  it('a barra sobrevive: a dimensão chega com o slug', () => {
    assert.equal(
      urlModulo('gaia', 'dimensao/mobilidade'),
      `${SITE_URL}/gaia/dimensao/mobilidade`,
    );
  });

  it('módulo simples continua igual', () => {
    assert.equal(urlModulo('gaia', 'plano-acao'), `${SITE_URL}/gaia/plano-acao`);
    assert.equal(urlModulo('gaia', 'configuracoes'), `${SITE_URL}/gaia/configuracoes`);
  });

  it('sem módulo, cai no painel', () => {
    assert.equal(urlModulo('gaia'), `${SITE_URL}/gaia/painel`);
    assert.equal(urlModulo('gaia', ''), `${SITE_URL}/gaia/painel`);
    // Barra sozinha não é módulo: todos os segmentos saem vazios.
    assert.equal(urlModulo('gaia', '///'), `${SITE_URL}/gaia/painel`);
  });

  it('barra repetida e barra no fim não viram segmento vazio', () => {
    assert.equal(
      urlModulo('gaia', 'dimensao//casa/'),
      `${SITE_URL}/gaia/dimensao/casa`,
      'segmento vazio produziria // na URL',
    );
  });

  it('não dá para sair do módulo por caminho relativo', () => {
    // O ponto não está na classe permitida, então `..` vira segmento vazio e
    // é descartado — não sobra nível para subir.
    const u = urlModulo('gaia', '../../etc/passwd');
    assert.ok(!u.includes('..'), `sobrou caminho relativo em ${u}`);
    assert.equal(u, `${SITE_URL}/gaia/etc/passwd`);
  });

  it('a rede continua sanitizada, e ela não aceita barra', () => {
    // O slug da rede vem de id de documento, que aceita mais do que
    // `criarRede` valida. Aqui a barra TEM de cair: rede com barra montaria
    // um caminho de dois segmentos onde o sistema espera um.
    assert.equal(urlModulo('GA IA!', 'painel'), `${SITE_URL}/gaia/painel`);
    assert.equal(urlModulo('gaia/outra', 'painel'), `${SITE_URL}/gaiaoutra/painel`);
  });

  it('a query continua funcionando junto do subcaminho', () => {
    assert.equal(
      urlModulo('gaia', 'dimensao/casa', { origem: 'email' }),
      `${SITE_URL}/gaia/dimensao/casa?origem=email`,
    );
  });

  it('as sete dimensões produzem URL válida — sem vazio e sem barra dupla', () => {
    for (const d of DIMENSOES_ANEXO3) {
      const u = urlModulo('gaia', caminhoDaDimensao(d));
      assert.equal(u, `${SITE_URL}/gaia/dimensao/${d.slug}`, `dimensão ${d.num}`);
      assert.ok(!u.includes('//', u.indexOf('://') + 3), `barra dupla em ${u}`);
      // O rewrite do Hosting é `/*/dimensao/**`: sem o slug, a URL não casa.
      assert.match(u, /\/dimensao\/[a-z0-9-]+$/);
    }
  });
});
