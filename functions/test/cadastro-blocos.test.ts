/**
 * Todo bloco que declara `cadastro` mostra mesmo o botão de cadastrar?
 *
 * A pergunta parece boba, e não é. `cadastroDoBloco()` tem SEIS pontos de
 * desistência, e basta um para a seção nascer sem botão — em silêncio, porque
 * a tela continua desenhando a lista, o cabeçalho e a contagem normalmente.
 * Nada quebra; só não há por onde cadastrar.
 *
 * Foi exatamente o que aconteceu: `cotutelas` e `projetos_cooperacao` foram ao
 * ar declarando nove e dez campos, e sem botão nenhum. O guarda
 * `if (!campos.length) return null` olhava o CATÁLOGO, e coleção nova não tem
 * catálogo — `cadastro-campos.js` é gerado da planilha de schema, que descreve
 * o que já existia. O caminho novo morria no guarda velho.
 *
 * Aqui a função real é extraída do `tabela.js` e exercitada bloco a bloco, com
 * uma sessão de cada papel que cadastra. Mesma técnica de `prazos-bolsa` e
 * `parcerias`: em vez de exportar a função só para o teste, ela é avaliada a
 * partir do próprio fonte.
 *
 *   npm run test:cadastro
 */

import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vm from 'node:vm';

/** A raiz do repositório, subindo até achar `firebase.json`. */
function raiz(): string {
  let d = __dirname;
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(d, 'firebase.json'))) return d;
    d = path.dirname(d);
  }
  throw new Error('raiz do repositório não encontrada');
}

const ASSETS = path.join(raiz(), 'public', 'redes', 'assets');
const ler = (f: string) => fs.readFileSync(path.join(ASSETS, f), 'utf8');

type Bloco = {
  colecao: string;
  titulo?: string;
  filtro?: { campo: string; valor: string };
  cadastro?: { campos?: string[]; obrigatorios?: string[]; ajustes?: Record<string, unknown> };
};
type Dim = { num: number; slug: string; blocos?: Bloco[] };

let DIMENSOES: Dim[] = [];
let cadastroDoBloco: (cfg: Record<string, unknown>, sessao: unknown) => unknown | null;

before(() => {
  // A taxonomia e o catálogo são IIFEs clássicos que escrevem em `window`.
  const ctx: Record<string, unknown> = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(ler('cadastro-campos.js'), ctx);
  vm.runInContext(ler('dimensoes-taxonomia.js'), ctx);
  const w = ctx.window as Record<string, unknown>;
  DIMENSOES = w.CGT_DIMENSOES as Dim[];

  // `cadastroDoBloco` é interna ao IIFE do `tabela.js`. Fatiada do fonte e
  // avaliada com o que ela de fato usa: o catálogo real, o `escopoDeEscrita`
  // que a sessão manda, e o `rotulo()` vizinho.
  const fonte = ler('tabela.js');
  const i = fonte.indexOf('function cadastroDoBloco(');
  assert.ok(i > 0, 'cadastroDoBloco não encontrada em tabela.js');
  const fim = fonte.indexOf('\n  }', i);
  const corpo = fonte.slice(i, fim + 4);

  const deps = `
    function rotulo(v) { return String(v).replace(/_/g, ' '); }
    const window = janela;
  `;
  cadastroDoBloco = new Function('janela', `${deps}\n${corpo}\nreturn cadastroDoBloco;`)({
    CGT_FORM: { render() { /* o teste não desenha */ } },
    CGT_CAMPOS_DE: w.CGT_CAMPOS_DE,
    CGT: { escopoDeEscrita: escopoDeEscritaReal },
  }) as typeof cadastroDoBloco;
});

/**
 * O `escopoDeEscrita` do `db.js`, na parte que decide se HÁ escopo.
 *
 * Não é o arquivo inteiro porque `db.js` importa o SDK do Firebase no topo do
 * módulo; o que interessa aqui é a decisão, e ela cabe nestas linhas — as
 * mesmas do original para os três papéis que cadastram.
 */
function escopoDeEscritaReal(_colecao: string, s: Record<string, unknown> | null) {
  if (!s) return null;
  if (s.plataforma || s.papel === 'comite_gestor'
      || (s.papel === 'comite_administrativo' && s.coordenadora === true)) return {};
  if (s.papel === 'comite_administrativo' && s.ies_origem) return { ies: s.ies_origem };
  if (s.papel === 'coord_tema' && s.tema_id) return { tema: s.tema_id };
  return null;
}

const PAPEIS = [
  { nome: 'CA da coordenadora', sessao: { papel: 'comite_administrativo', coordenadora: true, ies_origem: 'UFG' } },
  { nome: 'Comitê Gestor', sessao: { papel: 'comite_gestor' } },
  { nome: 'CA de associada', sessao: { papel: 'comite_administrativo', ies_origem: 'UNIFESP' } },
];

/** Os blocos que declaram cadastro, achatados com a dimensão de origem. */
function comCadastro(): Array<{ dim: number; b: Bloco }> {
  const saida: Array<{ dim: number; b: Bloco }> = [];
  for (const d of DIMENSOES) {
    for (const b of (d.blocos || [])) {
      if (b.cadastro && b.cadastro.campos) saida.push({ dim: d.num, b });
    }
  }
  return saida;
}

describe('bloco que declara cadastro tem botão de cadastrar', () => {
  it('há blocos declarando cadastro — senão este teste não prova nada', () => {
    assert.ok(comCadastro().length >= 3,
      'esperava ao menos as três seções da dimensão 2');
  });

  for (const p of PAPEIS) {
    it(`para ${p.nome}`, () => {
      for (const { dim, b } of comCadastro()) {
        const cfg = Object.assign({}, b, { docs: [], sessao: p.sessao });
        const r = cadastroDoBloco(cfg, p.sessao);
        assert.ok(r, `D${dim} ${b.colecao}: sem cadastro — a seção nasceria sem botão`);
      }
    });
  }

  // O caso que escapou: coleção que não está no catálogo gerado.
  it('coleção FORA do catálogo também ganha cadastro', () => {
    const fora = comCadastro().filter(({ b }) => {
      const ctx: Record<string, unknown> = { window: {} };
      vm.createContext(ctx);
      vm.runInContext(ler('cadastro-campos.js'), ctx);
      const campos = (ctx.window as Record<string, any>).CGT_CAMPOS;
      return !campos[b.colecao];
    });
    assert.ok(fora.length >= 2,
      'esperava cotutelas e projetos_cooperacao fora do catálogo');
    for (const { dim, b } of fora) {
      const r = cadastroDoBloco(
        Object.assign({}, b, { docs: [], sessao: PAPEIS[0].sessao }), PAPEIS[0].sessao);
      assert.ok(r, `D${dim} ${b.colecao}: coleção sem catálogo ficou sem cadastro`);
      const campos = (r as { campos: Array<{ nome: string }> }).campos;
      for (const nome of (b.cadastro!.campos || [])) {
        assert.ok(campos.some(c => c.nome === nome),
          `D${dim} ${b.colecao}: o campo declarado "${nome}" não chegou ao formulário`);
      }
    }
  });

  // Obrigatório declarado tem de chegar como obrigatório: é o que o navegador
  // usa para barrar o envio, e um `obrigatorios` que não pega passa despercebido.
  it('o que o bloco declara obrigatório chega obrigatório', () => {
    for (const { dim, b } of comCadastro()) {
      const r = cadastroDoBloco(
        Object.assign({}, b, { docs: [], sessao: PAPEIS[0].sessao }), PAPEIS[0].sessao);
      const campos = (r as { campos: Array<{ nome: string; obrigatorio?: boolean }> }).campos;
      for (const nome of (b.cadastro!.obrigatorios || [])) {
        const c = campos.find(x => x.nome === nome);
        assert.ok(c, `D${dim} ${b.colecao}: obrigatório "${nome}" não está no formulário`);
        assert.equal(c!.obrigatorio, true,
          `D${dim} ${b.colecao}: "${nome}" foi declarado obrigatório e não chegou assim`);
      }
    }
  });
});
