/**
 * Os dois prazos da bolsa que viram dinheiro de volta.
 *
 * O termo de outorga dá 30 dias corridos da chegada ao destino para enviar a
 * apólice de seguro-saúde, sob pena de suspensão do pagamento; e manda o
 * Doutorado Sanduíche voltar 6 meses antes da defesa prevista (Mestrado, 4),
 * sob pena de devolução proporcional.
 *
 * O cálculo é a parte que erra calado: avisar um dia tarde é o mesmo que não
 * avisar. Este teste fixa as datas e confere a conta.
 *
 *   npm run test:prazos
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// A função é interna ao módulo (não exportada, porque só o agendamento a usa).
// Em vez de exportá-la só para o teste — o que faria a interface do módulo
// existir para satisfazer o teste, e não o contrário — ela é avaliada aqui a
// partir do próprio fonte compilado.
const compilado = readFileSync(
  join(__dirname, '../src/notificarCadastros.js'), 'utf8');

function extrair(nome: string): Function {
  const i = compilado.indexOf(`function ${nome}(`);
  assert.ok(i > 0, `${nome} não encontrada no compilado`);
  // Vai até a linha que fecha a função na coluna zero.
  const fim = compilado.indexOf('\n}', i);
  const corpo = compilado.slice(i, fim + 2);
  const deps = `
    const PRAZO_APOLICE_DIAS = 30;
    const ANTECEDENCIA_RETORNO_MESES = { doutorado: 6, mestrado: 4 };
    function ehData(v) { return typeof v === 'string' && /^\\d{4}-\\d{2}-\\d{2}$/.test(v); }
    function diasEntre(de, ate) {
      const a = Date.parse(de + 'T00:00:00Z'); const b = Date.parse(ate + 'T00:00:00Z');
      if (!isFinite(a) || !isFinite(b)) return NaN;
      return Math.round((b - a) / 86400000);
    }`;
  return new Function(`${deps}\n${corpo}\nreturn ${nome};`)();
}

const pendenciasDaBolsa = extrair('pendenciasDaBolsa') as
  (b: Record<string, unknown>, hoje: string) => Array<{ oque: string; prazo: string; dias: number }>;

describe('apólice de seguro-saúde — 30 dias da chegada', () => {
  const base = {
    beneficiario_nome: 'Fulana', tipo: 'Doutorado Sanduíche',
    data_chegada_destino: '2026-03-01',
  };

  it('o prazo é 30 dias corridos depois da chegada', () => {
    const [p] = pendenciasDaBolsa(base, '2026-03-25');
    assert.equal(p.prazo, '2026-03-31', 'a data-limite saiu errada');
  });

  it('avisa quando faltam 10 dias ou menos', () => {
    assert.equal(pendenciasDaBolsa(base, '2026-03-21').length, 1, 'faltando 10 dias: devia avisar');
    assert.equal(pendenciasDaBolsa(base, '2026-03-20').length, 0, 'faltando 11 dias: cedo demais');
  });

  it('continua avisando depois de vencido, com o atraso em dias', () => {
    const [p] = pendenciasDaBolsa(base, '2026-04-05');
    assert.equal(p.dias, -5, 'devia acusar 5 dias de atraso');
  });

  it('cala quando a apólice já foi enviada', () => {
    const com = { ...base, seguro_saude: { comprovante_arquivo: 'apolice.pdf' } };
    assert.equal(pendenciasDaBolsa(com, '2026-04-05').length, 0,
      'cobrou apólice que já está no sistema');
  });

  it('cala quando não há data de chegada — não há de onde contar', () => {
    const sem = { ...base, data_chegada_destino: undefined };
    assert.equal(pendenciasDaBolsa(sem, '2026-04-05').length, 0);
  });
});

describe('retorno — antecedência da defesa, por nível', () => {
  const doutorado = {
    beneficiario_nome: 'Beltrano', tipo: 'Doutorado Sanduíche',
    nivel_formacao: 'doutorado', data_prevista_defesa: '2027-06-10',
  };

  it('doutorado volta 6 meses antes', () => {
    const [p] = pendenciasDaBolsa(doutorado, '2026-12-01');
    assert.equal(p.prazo, '2026-12-10');
  });

  it('mestrado volta 4 meses antes', () => {
    const m = { ...doutorado, nivel_formacao: 'mestrado' };
    const [p] = pendenciasDaBolsa(m, '2027-01-20');
    assert.equal(p.prazo, '2027-02-10');
  });

  it('cala quando o retorno já foi registrado', () => {
    const voltou = { ...doutorado, data_retorno_brasil: '2026-11-30' };
    assert.equal(pendenciasDaBolsa(voltou, '2026-12-01').length, 0);
  });

  it('cala quando o nível não é sanduíche — a regra é por nível, não por rótulo', () => {
    const posdoc = { ...doutorado, nivel_formacao: 'pos_doutorado' };
    assert.equal(pendenciasDaBolsa(posdoc, '2026-12-01').length, 0);
  });
});

describe('os dois prazos convivem', () => {
  it('a mesma bolsa pode dever apólice e retorno ao mesmo tempo', () => {
    const b = {
      beneficiario_nome: 'Ciclana', tipo: 'Doutorado Sanduíche',
      nivel_formacao: 'doutorado',
      data_chegada_destino: '2026-03-01',
      data_prevista_defesa: '2026-09-15',
    };
    const p = pendenciasDaBolsa(b, '2026-03-25');
    assert.equal(p.length, 2, `esperava dois avisos, veio ${p.length}`);
    assert.ok(p.some(x => /apólice/i.test(x.oque)), 'faltou a apólice');
    assert.ok(p.some(x => /Retornar/i.test(x.oque)), 'faltou o retorno');
  });
});
