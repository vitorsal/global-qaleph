/**
 * Três dias para comprovar o papel, e depois o acesso cai.
 *
 * O documento que prova a delegação — a ata, a portaria, o ofício — deixou de
 * barrar a entrada do membro. Exigi-lo no ato travava a implantação no pior
 * momento: quem administra a rede sabe quem são os membros muito antes de ter
 * o PDF digitalizado, e o vínculo esperava o arquivo para existir.
 *
 * A troca não foi deixar de cobrar: foi cobrar DEPOIS, com prazo e
 * consequência. E é o que estes casos seguram:
 *
 *   1. NO DIA DO VENCIMENTO AINDA DÁ. O prazo é "três dias"; suspender no dia
 *      zero tiraria um dia inteiro de quem foi avisado que tinha três.
 *   2. QUEM ENTREGOU NÃO É COBRADO. Nem o que nunca teve prazo — o coordenador
 *      de projeto, cujo papel não exige comprovação, não pode receber e-mail
 *      sobre um documento que ninguém lhe pediu.
 *   3. VENCIDO NÃO SOME. Se a rotina falhar por dias, a suspensão tem de
 *      acontecer na primeira execução seguinte, e não escapar por ter passado.
 *
 *   npx tsx --test test/documento-membro.test.ts
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { pendenciaDoDocumento } from '../src/cobrarDocumentoMembro';

/** Membro cadastrado sem o documento, com prazo em 12/09. */
const DEVE = { ativo: true, email: 'a@b.c', documento_prazo: '2026-09-12' };

describe('o prazo de três dias', () => {
  it('avisa no dia do cadastro, faltando três', () => {
    const r = pendenciaDoDocumento(DEVE, '2026-09-09');
    assert.equal(r!.dias, 3);
    assert.equal(r!.avisar, true);
    assert.equal(r!.suspender, false);
  });

  it('avisa também com dois e com um dia', () => {
    assert.equal(pendenciaDoDocumento(DEVE, '2026-09-10')!.avisar, true);
    assert.equal(pendenciaDoDocumento(DEVE, '2026-09-11')!.avisar, true);
  });

  it('NO DIA do vencimento avisa, e ainda não suspende', () => {
    // O prazo é de três dias; suspender no dia zero tiraria um dia inteiro de
    // quem foi avisado que tinha três.
    const r = pendenciaDoDocumento(DEVE, '2026-09-12');
    assert.equal(r!.dias, 0);
    assert.equal(r!.avisar, true);
    assert.equal(r!.suspender, false);
  });

  it('no dia seguinte, suspende', () => {
    const r = pendenciaDoDocumento(DEVE, '2026-09-13');
    assert.equal(r!.dias, -1);
    assert.equal(r!.suspender, true);
  });

  it('e continua suspendendo depois — vencido não some', () => {
    // Se a rotina falhar por dias, a suspensão acontece na primeira execução
    // seguinte, e não escapa por ter passado da data.
    assert.equal(pendenciaDoDocumento(DEVE, '2026-10-30')!.suspender, true);
    assert.equal(pendenciaDoDocumento(DEVE, '2027-01-01')!.suspender, true);
  });

  it('depois do vencimento não fica avisando todo dia', () => {
    // Quem já foi suspenso não recebe o aviso de prazo: o e-mail da suspensão
    // é outro, e mandar os dois seria dizer duas coisas diferentes no mesmo dia.
    assert.equal(pendenciaDoDocumento(DEVE, '2026-09-20')!.avisar, false);
  });

  it('a virada do ano não engana a contagem', () => {
    const dez = { ...DEVE, documento_prazo: '2026-12-31' };
    assert.equal(pendenciaDoDocumento(dez, '2026-12-30')!.dias, 1);
    assert.equal(pendenciaDoDocumento(dez, '2027-01-02')!.suspender, true);
  });
});

describe('quem não deve nada não é cobrado', () => {
  it('membro sem prazo — o papel nunca exigiu documento', () => {
    // Coordenador de projeto não precisa de comprovação. Um e-mail sobre um
    // documento que ninguém lhe pediu é ruído que ensina a ignorar avisos.
    assert.equal(pendenciaDoDocumento({ ativo: true }, '2026-09-13'), null);
  });

  it('membro que entregou o documento depois', () => {
    // A marca fica, mas o documento chegou: a cobrança para na hora, e a
    // rotina ainda reativa quem estiver suspenso.
    const entregou = { ...DEVE, documento: { arquivo: 'redes/gaia/membros/ata.pdf' } };
    assert.equal(pendenciaDoDocumento(entregou, '2026-10-30'), null);
  });

  it('documento sem arquivo não conta como entregue', () => {
    // `{ tipo: 'ata_cg' }` sem arquivo é meia intenção, e já foi recusado na
    // tela — se chegar assim, não pode valer como comprovação.
    const meio = { ...DEVE, documento: { tipo: 'ata_cg' } };
    assert.equal(pendenciaDoDocumento(meio, '2026-09-13')!.suspender, true);
  });

  it('prazo em formato que não é data não vira cobrança', () => {
    for (const lixo of ['12/09/2026', '2026-9-1', '', 'sem prazo', 20260912, null]) {
      assert.equal(
        pendenciaDoDocumento({ ativo: true, documento_prazo: lixo }, '2027-01-01'),
        null, `não devia aceitar ${JSON.stringify(lixo)}`);
    }
  });
});
