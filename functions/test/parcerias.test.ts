/**
 * A parceria que chega ao fim, e o resultado que fica por escrever.
 *
 * Anexo III, 6.2.6: "Serão considerados os RESULTADOS dessas colaborações,
 * como desenvolvimento de projetos de inovação, iniciativas com impactos
 * sociais e econômicos, transferência de conhecimento e tecnologia". O
 * resultado não é um campo a mais da ficha — é o que a dimensão 7 é avaliada
 * por ter. E ele só existe depois que a parceria termina, então ninguém o
 * escreve no dia do cadastro: alguém precisa voltar meses depois.
 *
 * Daí os dois avisos, e daí este teste. As bordas aqui falham CALADAS — 120
 * dias e não 121, o dia do fim contando como terminada e não como a vencer, o
 * item saindo da lista sozinho quando o resultado chega. Um erro em qualquer
 * uma não quebra nada: só faz um e-mail deixar de sair, e ninguém repara na
 * ausência de uma mensagem.
 *
 *   npm run test:parcerias
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// A função é interna ao módulo — só a varredura agendada a usa. Em vez de
// exportá-la para o teste (o que faria a interface do módulo existir para
// satisfazer o teste, e não o contrário), ela é avaliada a partir do
// compilado. Mesma técnica de `prazos-bolsa.test.ts`.
const compilado = readFileSync(
  join(__dirname, '../src/notificarPrazos.js'), 'utf8');

function extrair(nome: string): Function {
  const i = compilado.indexOf(`function ${nome}(`);
  assert.ok(i > 0, `${nome} não encontrada no compilado`);
  const fim = compilado.indexOf('\n}', i);
  const corpo = compilado.slice(i, fim + 2);
  const deps = `
    const PARCERIA_JANELA_DIAS = 120;
    const PARCERIA_ATRASO_DIAS = 180;
    const PARCERIA_PROSPECCAO = "prospeccao";
    function paraIso(v) {
      if (typeof v === 'string' && /^\\d{4}-\\d{2}-\\d{2}/.test(v)) return v.slice(0, 10);
      return null;
    }
    function diasAte(prazo, hoje) {
      const a = Date.parse(hoje + 'T00:00:00Z');
      const b = Date.parse(prazo + 'T00:00:00Z');
      if (!isFinite(a) || !isFinite(b)) return NaN;
      return Math.round((b - a) / 86400000);
    }`;
  return new Function(`${deps}\n${corpo}\nreturn ${nome};`)();
}

const pendencia = extrair('pendenciaDaParceria') as
  (p: Record<string, unknown>, hoje: string) =>
    { tipo: string; prazo: string; dias: number } | null;

const HOJE = '2026-08-18';

/** Uma parceria ativa que termina na data dada. */
function parceria(fim: string, extra: Record<string, unknown> = {}) {
  return Object.assign({
    nome_organizacao: 'Prefeitura de Goiânia',
    tipo_parceiro: 'governo',
    pais: 'Brasil',
    situacao: 'ativa',
    inicio: '2024-01-10',
    fim,
  }, extra);
}

// ── Enquanto a parceria corre: preparar a renovação ─────────────────────
describe('o fim que se aproxima', () => {
  it('avisa a 120 dias, que é o limite da janela', () => {
    const r = pendencia(parceria('2026-12-16'), HOJE);
    assert.ok(r, 'a 120 dias devia avisar');
    assert.equal(r!.dias, 120);
    assert.match(r!.tipo, /renovação/, 'o assunto a vencer é a renovação');
  });

  it('NÃO avisa a 121 dias — a janela tem borda', () => {
    assert.equal(pendencia(parceria('2026-12-17'), HOJE), null);
  });

  it('avisa a 1 dia do fim', () => {
    const r = pendencia(parceria('2026-08-19'), HOJE);
    assert.ok(r);
    assert.equal(r!.dias, 1);
  });

  // Enquanto corre não há resultado a relatar, e cobrá-lo seria pedir que se
  // invente um. O aviso desta fase é sobre renovar, não sobre registrar.
  it('parceria em curso sem resultado NÃO é cobrada por ele', () => {
    const r = pendencia(parceria('2026-10-01', { resultado: '' }), HOJE);
    assert.ok(r);
    assert.match(r!.tipo, /renovação/);
  });
});

// ── Depois do fim: o resultado ──────────────────────────────────────────
describe('o resultado por escrever', () => {
  it('no PRÓPRIO dia do fim já cobra o resultado, e não a renovação', () => {
    const r = pendencia(parceria(HOJE), HOJE);
    assert.ok(r, 'no dia do fim devia cobrar');
    assert.equal(r!.dias, 0);
    assert.match(r!.tipo, /Resultado/, 'no dia do fim não há mais o que renovar');
  });

  it('cobra depois do fim enquanto o campo estiver vazio', () => {
    const r = pendencia(parceria('2026-06-30'), HOJE);
    assert.ok(r);
    assert.equal(r!.dias, -49);
    assert.match(r!.tipo, /Resultado/);
  });

  // O item sai da lista sozinho: ninguém precisa dar baixa em nada.
  it('para de cobrar assim que o resultado é preenchido', () => {
    const r = pendencia(
      parceria('2026-06-30', { resultado: '12 professores formados em avaliação de impacto.' }),
      HOJE);
    assert.equal(r, null, 'com resultado escrito, não há pendência');
  });

  it('resultado só com espaço em branco não conta como preenchido', () => {
    const r = pendencia(parceria('2026-06-30', { resultado: '  \n\t ' }), HOJE);
    assert.ok(r, 'espaço em branco não é resultado');
  });

  it('desiste depois de 180 dias — o que não foi escrito em meio ano não sai por e-mail', () => {
    assert.ok(pendencia(parceria('2026-02-19'), HOJE), 'a 180 dias ainda cobra');
    assert.equal(pendencia(parceria('2026-02-18'), HOJE), null, 'a 181 dias, desiste');
  });
});

// ── Quem fica de fora ───────────────────────────────────────────────────
describe('o que não entra na lista', () => {
  // Não começou: cobrar o resultado de algo que não aconteceu é pedir que se
  // invente um, e avisar da renovação de um acordo que não existe é ruído.
  it('parceria em prospecção não gera aviso nenhum', () => {
    assert.equal(
      pendencia(parceria('2026-09-01', { situacao: 'prospeccao' }), HOJE), null);
    assert.equal(
      pendencia(parceria('2026-06-30', { situacao: 'prospeccao' }), HOJE), null);
  });

  // Parceria de vigência indeterminada é o caso comum de acordo guarda-chuva.
  // Sem data de fim não há renovação a preparar nem resultado a datar.
  it('sem data de fim, não há prazo — e não há aviso', () => {
    assert.equal(pendencia(parceria(''), HOJE), null);
    const semCampo = parceria('2026-09-01');
    delete (semCampo as Record<string, unknown>).fim;
    assert.equal(pendencia(semCampo, HOJE), null);
  });

  it('data ilegível não vira aviso com data errada', () => {
    assert.equal(pendencia(parceria('depois'), HOJE), null);
    assert.equal(pendencia(parceria('30/06/2026'), HOJE), null);
  });

  // `encerrada` é o estado normal depois do fim: se ela tirasse o item da
  // lista, dar a parceria por encerrada seria o jeito de nunca mais ser
  // cobrado pelo resultado.
  it('marcar como encerrada NÃO dispensa o resultado', () => {
    const r = pendencia(parceria('2026-06-30', { situacao: 'encerrada' }), HOJE);
    assert.ok(r, 'encerrada sem resultado continua pendente');
    assert.match(r!.tipo, /Resultado/);
  });
});
