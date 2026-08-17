/**
 * A IES de um vínculo não é campo comum — e este teste guarda a fronteira.
 *
 * `firestore.rules` dá a visão da rede INTEIRA a quem é `comite_administrativo`
 * e cuja `ies_origem` casa com `redes/{rede}.ies_coordenadora` (`veTudoCom`), e
 * `definirVigencia` usa o mesmo par para decidir quem informa a vigência do
 * edital. Enquanto `alterarMembro` deixou qualquer Comitê Administrativo ativo
 * gravar esse campo — inclusive no PRÓPRIO vínculo —, o corte não existia:
 * bastava ao CA de uma associada chamar a rotina com o próprio uid e a sigla da
 * coordenadora para passar a ler beneficiários, orçamento e repasses de todas
 * as IES da rede.
 *
 * A autorização de `alterarMembro` é por PAPEL (`exigirPodeGerirMembros` não
 * olha IES), então a conferência tem de estar na própria rotina. `podeTrocarIes`
 * é essa conferência, isolada para poder ser testada sem emulador.
 *
 * Roda sem emulador — é função pura.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { podeTrocarIes, iesDoCadastro, podeAtribuirPapel, mandaNaRede } from '../src/gerirMembros';

describe('podeTrocarIes — quem troca a IES de um vínculo', () => {
  it('a plataforma troca', () => {
    assert.equal(podeTrocarIes({ uid: 'p1', via: 'plataforma' }), true);
  });

  it('o Comitê Administrativo NÃO troca — nem o de outra pessoa', () => {
    assert.equal(
      podeTrocarIes({ uid: 'ca1', via: 'comite_administrativo' }),
      false,
      'CA capaz de gravar ies_origem reabre a escalada para a visão da rede inteira',
    );
  });

  it('o caminho da escalada continua fechado com qualquer uid', () => {
    // O ator não muda nada: a decisão é pelo caminho da autorização, não por
    // quem é o alvo. O alvo é conferido separadamente (ninguém altera o próprio
    // vínculo), e as duas travas precisam valer juntas.
    for (const uid of ['ca1', 'ca2', '']) {
      assert.equal(podeTrocarIes({ uid, via: 'comite_administrativo' }), false);
    }
  });
});

describe('iesDoCadastro — a mesma fronteira na porta do cadastro', () => {
  const plataforma = { via: 'plataforma' as const };
  const ca = { via: 'comite_administrativo' as const };

  it('CA de associada não cadastra ninguém na coordenadora', () => {
    // Sem isto, ele criava um segundo vínculo com um e-mail próprio já na
    // sigla da coordenadora e entrava por ele — a escalada de `alterarMembro`
    // pela porta do lado.
    assert.equal(
      iesDoCadastro({
        pedida: 'UFG', papel: 'comite_administrativo', ator: ca,
        iesDoAtor: 'UFMT', iesCoordenadora: 'UFG',
      }),
      'UFMT',
    );
  });

  it('e a comparação não é enganada por caixa nem espaço', () => {
    assert.equal(
      iesDoCadastro({
        pedida: 'UFMT', papel: 'coord_tema', ator: ca,
        iesDoAtor: ' ufg ', iesCoordenadora: 'UFG',
      }),
      'UFMT',
      'o CA da coordenadora escreve com a sigla como quiser e continua sendo ele',
    );
  });

  it('CA da coordenadora escolhe livremente', () => {
    assert.equal(
      iesDoCadastro({
        pedida: 'UFMT', papel: 'comite_administrativo', ator: ca,
        iesDoAtor: 'UFG', iesCoordenadora: 'UFG',
      }),
      'UFMT',
    );
  });

  it('a plataforma escolhe livremente', () => {
    assert.equal(
      iesDoCadastro({
        pedida: 'UFMT', papel: 'comite_administrativo', ator: plataforma,
        iesDoAtor: null, iesCoordenadora: 'UFG',
      }),
      'UFMT',
    );
  });

  it('sem IES pedida, o Comitê Administrativo nasce na coordenadora', () => {
    assert.equal(
      iesDoCadastro({
        pedida: undefined, papel: 'comite_administrativo', ator: plataforma,
        iesDoAtor: null, iesCoordenadora: 'UFG',
      }),
      'UFG',
    );
  });

  it('sem IES pedida, os outros papéis nascem sem IES', () => {
    assert.equal(
      iesDoCadastro({
        pedida: undefined, papel: 'coord_tema', ator: plataforma,
        iesDoAtor: null, iesCoordenadora: 'UFG',
      }),
      null,
    );
  });

  it('rede sem coordenadora cadastrada não trava o cadastro', () => {
    // Não há com que comparar; travar deixaria a rede antiga sem cadastro
    // nenhum e sem ninguém que pudesse resolver.
    assert.equal(
      iesDoCadastro({
        pedida: 'UFMT', papel: 'comite_administrativo', ator: ca,
        iesDoAtor: 'UFMT', iesCoordenadora: null,
      }),
      'UFMT',
    );
  });
});

describe('podeAtribuirPapel — o alcance também sai do papel, não só da IES', () => {
  const ca = { via: 'comite_administrativo' as const };
  const plataforma = { via: 'plataforma' as const };
  const associada = { ator: ca, iesDoAtor: 'UFMT', iesCoordenadora: 'UFG' };
  const coordenadora = { ator: ca, iesDoAtor: 'UFG', iesCoordenadora: 'UFG' };

  it('CA de associada NÃO cria Comitê Gestor', () => {
    // Era o caminho curto: em firestore.rules, `veTudoCom` enxerga o CG sem
    // comparar IES nenhuma. Fechar só `ies_origem` deixava a escalada de pé —
    // bastava cadastrar um CG com e-mail próprio e entrar por ele.
    assert.equal(podeAtribuirPapel({ papel: 'comite_gestor', ...associada }), false);
  });

  it('CA de associada NÃO cria outro Comitê Administrativo', () => {
    assert.equal(podeAtribuirPapel({ papel: 'comite_administrativo', ...associada }), false);
  });

  it('mas cadastra normalmente os papéis de escopo', () => {
    for (const papel of ['coord_tema', 'coord_projeto', 'equipe']) {
      assert.equal(
        podeAtribuirPapel({ papel, ...associada }), true,
        `${papel} é o trabalho diário do CA de uma associada`,
      );
    }
  });

  it('CA da coordenadora e plataforma criam qualquer papel', () => {
    assert.equal(podeAtribuirPapel({ papel: 'comite_gestor', ...coordenadora }), true);
    assert.equal(
      podeAtribuirPapel({
        papel: 'comite_gestor', ator: plataforma, iesDoAtor: null, iesCoordenadora: 'UFG',
      }),
      true,
    );
  });

  it('rede sem coordenadora cadastrada não fica sem quem designe', () => {
    assert.equal(
      podeAtribuirPapel({
        papel: 'comite_gestor', ator: ca, iesDoAtor: 'UFMT', iesCoordenadora: null,
      }),
      true,
    );
  });
});

describe('mandaNaRede — quem responde além da própria instituição', () => {
  const ca = { via: 'comite_administrativo' as const };

  it('CA da coordenadora manda; o de associada, não', () => {
    assert.equal(mandaNaRede({ ator: ca, iesDoAtor: 'UFG', iesCoordenadora: 'UFG' }), true);
    assert.equal(mandaNaRede({ ator: ca, iesDoAtor: 'UFMT', iesCoordenadora: 'UFG' }), false);
  });

  it('a plataforma manda sempre', () => {
    assert.equal(
      mandaNaRede({ ator: { via: 'plataforma' }, iesDoAtor: null, iesCoordenadora: 'UFG' }),
      true,
    );
  });
});

describe('iesDoCadastro — vínculo do ator sem IES não apaga a sigla pedida', () => {
  const ca = { via: 'comite_administrativo' as const };

  it('honra a IES pedida quando quem cadastra não tem IES declarada', () => {
    // Vínculo antigo, de quando a tela da plataforma não informava o campo.
    // Devolver `iesDoAtor` aqui gravava null e o cadastrado nascia mudo para as
    // regras — `casa()` exige string não vazia dos dois lados.
    assert.equal(
      iesDoCadastro({
        pedida: 'UFMT', papel: 'coord_tema', ator: ca,
        iesDoAtor: null, iesCoordenadora: 'UFG',
      }),
      'UFMT',
    );
    assert.equal(
      iesDoCadastro({
        pedida: 'UFMT', papel: 'coord_tema', ator: ca,
        iesDoAtor: '   ', iesCoordenadora: 'UFG',
      }),
      'UFMT',
    );
  });

  it('e isso não lhe dá o poder de designar papel de rede inteira', () => {
    assert.equal(
      podeAtribuirPapel({
        papel: 'comite_gestor', ator: ca, iesDoAtor: null, iesCoordenadora: 'UFG',
      }),
      false,
      'a IES do cadastrado é uma coisa; quem pode designar é outra',
    );
  });
});
