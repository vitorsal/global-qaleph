/**
 * O cadastro de PPG em Configurações, nas duas decisões que ele toma sozinho.
 *
 * A tela ganhou, depois de Membros, o bloco "PPGs das IES": nome do programa,
 * sigla da instituição e o endereço da página. É a ponta que faltava — o
 * servidor já espera que o Comitê Administrativo cadastre essas URLs (é o que
 * `onLinkPpgCadastrado` diz no cabeçalho), e o único caminho até aqui era o
 * CSV de `automacao/ppgs_urls.py`.
 *
 * Duas coisas ali não se veem na tela, e por isso são provadas:
 *
 * 1. QUAL DOCUMENTO recebe o cadastro. `comunicacao_ppgs` tem outro escritor:
 *    `ppgs_sucupira.py` carrega os programas pelos dados abertos da CAPES, com
 *    o código Sucupira como id. Um `addDoc` de id sorteado faria o cadastro
 *    manual nascer como um SEGUNDO documento do mesmo programa — a lista com
 *    "Educação" duas vezes, uma com nota e sem link, outra com link e sem
 *    nota, e a contagem de PPGs da rede dobrada sem ninguém ter cadastrado
 *    duas vezes.
 *
 * 2. O QUE VIRA `href`. O campo é um link vindo do banco, e a tabela o desenha
 *    como âncora em todas as telas. Quem escreve na coleção é membro da rede,
 *    e não a plataforma.
 *
 * As duas funções são lidas do próprio fonte do navegador, como em
 * `chave-natural` e `cadastro-blocos`: exportá-las só para o teste mudaria o
 * código por causa da prova.
 *
 *   npm run test:ppg
 */

import { describe, it, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vm from 'node:vm';

function raiz(): string {
  let d = __dirname;
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(d, 'firebase.json'))) return d;
    d = path.dirname(d);
  }
  throw new Error('raiz do repositório não encontrada');
}

type Doc = { id: string; ies?: string; ppg?: string };

let idDoPpg: (dados: { ies?: string; ppg?: string }) => string | undefined;
let urlSegura: (v: unknown) => string;
let cadastrados: Doc[] = [];

before(() => {
  // ── A identidade do PPG, fatiada de `configuracoes.js` ──
  const tela = fs.readFileSync(
    path.join(raiz(), 'public', 'redes', 'configuracoes', 'configuracoes.js'), 'utf8');

  /** Uma função do fonte, do cabeçalho até a chave que fecha na coluna dela. */
  function fatiar(assinatura: string): string {
    const i = tela.indexOf(assinatura);
    assert.ok(i > 0, assinatura + ' não encontrada em configuracoes.js');
    const fim = tela.indexOf('\n    }', i);
    assert.ok(fim > i, assinatura + ' não fecha em configuracoes.js');
    return tela.slice(i, fim + 6);
  }

  // `estado` é o do módulo, e o teste escreve nele para dizer o que a rede já
  // tem cadastrado — que é o que a tela faz depois de ler a coleção.
  const ctx: Record<string, unknown> = { estado: { dados: {} } };
  vm.createContext(ctx);
  vm.runInContext(
    fatiar('function chave(s) {') + '\n' + fatiar('function idDoPpg(dados) {'), ctx);
  idDoPpg = vm.runInContext('idDoPpg', ctx) as typeof idDoPpg;

  // A ponte entre o teste e o `estado` de dentro do sandbox.
  const dados = (ctx.estado as { dados: Record<string, unknown> }).dados;
  Object.defineProperty(dados, 'comunicacao_ppgs', { get: () => cadastrados });

  // ── A trava de link, do `tabela.js` inteiro ──
  //
  // O módulo carrega sem DOM: no topo ele só tira `esc` de `window.CGT`, e o
  // resto são declarações. Rodá-lo por inteiro prova também que ele continua
  // EXPORTANDO `urlSegura` — a tabela é usada por todas as telas, e a trava
  // some junto se alguém enxugar a lista de exportações.
  const ctxT: Record<string, unknown> = {
    window: {
      CGT: { esc: (s: unknown) => String(s === null || s === undefined ? '' : s) },
    },
  };
  vm.createContext(ctxT);
  vm.runInContext(
    fs.readFileSync(path.join(raiz(), 'public', 'redes', 'assets', 'tabela.js'), 'utf8'),
    ctxT);
  const tabela = (ctxT.window as Record<string, { urlSegura?: unknown }>).CGT_TABELA;
  assert.ok(tabela && typeof tabela.urlSegura === 'function',
    'tabela.js deixou de exportar urlSegura');
  urlSegura = tabela.urlSegura as typeof urlSegura;
});

beforeEach(() => { cadastrados = []; });

describe('o mesmo PPG não vira dois documentos', () => {
  const EDUCACAO = 'Programa de Pós-Graduação em Educação';

  it('na coleção vazia, o id sai da sigla com o nome', () => {
    assert.equal(idDoPpg({ ies: 'UFG', ppg: EDUCACAO }),
      'ufg-programa-de-pos-graduacao-em-educacao');
  });

  it('o mesmo cadastro, duas vezes, cai no mesmo documento', () => {
    const primeiro = idDoPpg({ ies: 'UFG', ppg: EDUCACAO });
    assert.equal(idDoPpg({ ies: 'UFG', ppg: EDUCACAO }), primeiro);
  });

  it('acento e caixa não fazem um segundo programa', () => {
    cadastrados = [{ id: 'ufg-educacao', ies: 'UFG', ppg: 'Educação' }];
    assert.equal(idDoPpg({ ies: 'ufg', ppg: 'EDUCACAO' }), 'ufg-educacao');
  });

  it('o PPG que veio da Sucupira é COMPLETADO, e não duplicado', () => {
    // O id que `ppgs_sucupira.py` usa é o código do programa na Sucupira. O
    // cadastro manual acha o documento pela IES e pelo nome, e grava o link
    // NELE — senão o mesmo programa aparece duas vezes na lista.
    cadastrados = [{ id: '31001017001P0', ies: 'UFG', ppg: 'Educação' }];
    assert.equal(idDoPpg({ ies: 'UFG', ppg: 'Educação' }), '31001017001P0');
  });

  it('o mesmo nome em duas IES são dois programas', () => {
    // "Educação" existe na UFG e na UFMT, e são programas diferentes. Um id
    // tirado só do nome juntaria os dois no mesmo documento, e o segundo
    // cadastro apagaria a IES do primeiro.
    cadastrados = [{ id: '31001017001P0', ies: 'UFG', ppg: 'Educação' }];
    assert.equal(idDoPpg({ ies: 'UFMT', ppg: 'Educação' }), 'ufmt-educacao');
  });

  it('sem sigla, ou sem nome, não há id derivável', () => {
    assert.equal(idDoPpg({ ies: 'UFG' }), undefined);
    assert.equal(idDoPpg({ ppg: EDUCACAO }), undefined);
    assert.equal(idDoPpg({ ies: '###', ppg: '###' }), undefined);
  });

  it('o id não leva caractere que o Firestore recusa', () => {
    // Barra parte o caminho do documento, e ponto sozinho é caminho relativo.
    const id = idDoPpg({ ies: 'IF Goiano', ppg: 'Ciências/Agrárias (Campus 3)' });
    assert.match(String(id), /^[a-z0-9-]+$/);
  });
});

describe('só http(s) vira link na tabela', () => {
  it('o endereço de uma página de PPG passa', () => {
    assert.equal(urlSegura('https://ppgedu.ufg.br'), 'https://ppgedu.ufg.br');
    assert.equal(urlSegura('http://ppg.ufmt.br/educacao'), 'http://ppg.ufmt.br/educacao');
    assert.equal(urlSegura('HTTPS://PPG.UFG.BR'), 'HTTPS://PPG.UFG.BR');
  });

  it('espaço em volta não desqualifica o endereço', () => {
    assert.equal(urlSegura('  https://ppgedu.ufg.br  '), 'https://ppgedu.ufg.br');
  });

  it('esquema que executa não vira href', () => {
    // Estes são os que importam: gravados no campo de link, virariam código
    // rodando na origem da tela para quem clicasse em "abrir".
    assert.equal(urlSegura('javascript:alert(1)'), '');
    assert.equal(urlSegura('JaVaScRiPt:alert(1)'), '');
    assert.equal(urlSegura('data:text/html,<script>alert(1)</script>'), '');
    assert.equal(urlSegura('vbscript:msgbox(1)'), '');
  });

  it('endereço sem esquema também não vira href', () => {
    // "www.ufg.br/ppgedu" num href é caminho relativo: leva para dentro do
    // próprio sistema, e não para a página do programa.
    assert.equal(urlSegura('www.ufg.br/ppgedu'), '');
    assert.equal(urlSegura('/redes/gaia/painel'), '');
  });

  it('vazio, nulo e não-texto viram vazio', () => {
    assert.equal(urlSegura(''), '');
    assert.equal(urlSegura(null), '');
    assert.equal(urlSegura(undefined), '');
    assert.equal(urlSegura(42), '');
  });
});
