/**
 * validarSolicitacao — o que o formulario publico de indicacao do Comite
 * Gestor pode mandar, antes de virar documento em
 * `redes/{rede}/solicitacoes_comite_gestor`.
 *
 * Pura de proposito, sem `db` nem `request.auth`, para ser testavel sem
 * emulador — a regra de acesso `so' o Comite Administrativo le'` e' testada
 * contra o emulador em `test/isolamento.test.ts`; aqui e' so' o formato do
 * que chega.
 *
 *   npx tsx --test test/solicitar-comite-gestor.test.ts
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validarSolicitacao } from '../src/solicitarComiteGestor';

const REDE = 'gaia';

const OK = {
  papel: 'comite_gestor' as const,
  cargo: 'pro_reitor_ppg' as const,
  nome: 'Fulana de Tal',
  vinculo_institucional: 'Universidade Federal de Goiás (UFG)',
  email: 'fulana@ufg.br',
  telefone: '(62) 90000-0000',
  documento: {
    tipo: 'portaria_designacao' as const,
    arquivo: 'redes/gaia/solicitacoes_comite_gestor/abc123.pdf',
    nome_original: 'portaria.pdf',
  },
};

function comErro(fn: () => unknown, pedaco: string) {
  assert.throws(fn, (e: unknown) => {
    const msg = e instanceof Error ? e.message : String(e);
    return msg.includes(pedaco);
  });
}

describe('validarSolicitacao — o que chega do formulário sem login', () => {
  it('aceita o payload completo e devolve normalizado', () => {
    const r = validarSolicitacao(OK, REDE);
    assert.equal(r.papel, 'comite_gestor');
    assert.equal(r.nome, OK.nome);
    assert.equal(r.email, 'fulana@ufg.br');
    assert.equal(r.documento.tipo, 'portaria_designacao');
    assert.equal(r.documento.arquivo, OK.documento.arquivo);
  });

  it('aceita também o Comitê Administrativo — o mesmo formulário serve os dois', () => {
    const r = validarSolicitacao({ ...OK, papel: 'comite_administrativo' }, REDE);
    assert.equal(r.papel, 'comite_administrativo');
  });

  it('recusa sem papel escolhido', () => {
    const { papel, ...semPapel } = OK;
    void papel;
    comErro(() => validarSolicitacao(semPapel, REDE), 'comitê');
  });

  it('recusa papel fora dos dois que o formulário serve (ex.: coord_tema)', () => {
    comErro(() => validarSolicitacao({ ...OK, papel: 'coord_tema' as never }, REDE), 'comitê');
  });

  it('aceita os três cargos — PRPG, SRI e outro', () => {
    assert.equal(validarSolicitacao({ ...OK, cargo: 'pro_reitor_ppg' }, REDE).cargo, 'pro_reitor_ppg');
    assert.equal(validarSolicitacao({ ...OK, cargo: 'responsavel_ri' }, REDE).cargo, 'responsavel_ri');
    assert.equal(validarSolicitacao({ ...OK, cargo: 'outro' }, REDE).cargo, 'outro');
  });

  it('recusa sem cargo escolhido', () => {
    const { cargo, ...semCargo } = OK;
    void cargo;
    comErro(() => validarSolicitacao(semCargo, REDE), 'cargo');
  });

  it('recusa cargo fora do catálogo', () => {
    comErro(() => validarSolicitacao({ ...OK, cargo: 'reitor' as never }, REDE), 'cargo');
  });

  it('e-mail sobe para minúsculas', () => {
    const r = validarSolicitacao({ ...OK, email: 'FULANA@UFG.BR' }, REDE);
    assert.equal(r.email, 'fulana@ufg.br');
  });

  it('recusa sem nome', () => {
    comErro(() => validarSolicitacao({ ...OK, nome: '  ' }, REDE), 'nome');
  });

  it('recusa sem vínculo institucional', () => {
    comErro(() => validarSolicitacao({ ...OK, vinculo_institucional: '' }, REDE),
      'vínculo institucional');
  });

  it('recusa e-mail sem formato de e-mail', () => {
    comErro(() => validarSolicitacao({ ...OK, email: 'não é um e-mail' }, REDE),
      'e-mail invalido');
  });

  it('recusa sem telefone', () => {
    comErro(() => validarSolicitacao({ ...OK, telefone: '' }, REDE), 'telefone');
  });

  it('recusa tipo de documento fora do catálogo', () => {
    comErro(() => validarSolicitacao({
      ...OK, documento: { ...OK.documento, tipo: 'outro_tipo' as never },
    }, REDE), 'tipo do documento');
  });

  it('recusa documento sem arquivo (formulário enviado antes do upload)', () => {
    comErro(() => validarSolicitacao({
      ...OK, documento: { ...OK.documento, arquivo: '' },
    }, REDE), 'envie o documento');
  });

  // O caminho prova que o arquivo passou pela regra de Storage deste
  // formulário — sem a checagem, dava para citar QUALQUER objeto do bucket
  // (inclusive o comprovante de outra rede, ou de `redes/{rede}/membros/`) e
  // a callable gravaria a referência como se fosse o anexo do formulário.
  it('recusa arquivo fora de solicitacoes_comite_gestor/ desta rede', () => {
    comErro(() => validarSolicitacao({
      ...OK, documento: { ...OK.documento, arquivo: 'redes/gaia/membros/abc.pdf' },
    }, REDE), 'envie o documento');
  });

  it('recusa arquivo de OUTRA rede, mesmo que a coleção bata', () => {
    comErro(() => validarSolicitacao({
      ...OK,
      documento: {
        ...OK.documento,
        arquivo: 'redes/uniclima/solicitacoes_comite_gestor/abc.pdf',
      },
    }, REDE), 'envie o documento');
  });

  it('nome_original é opcional', () => {
    const { nome_original, ...semNomeOriginal } = OK.documento;
    void nome_original;
    const r = validarSolicitacao({ ...OK, documento: semNomeOriginal }, REDE);
    assert.equal('nome_original' in r.documento, false);
  });
});
