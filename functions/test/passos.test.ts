/**
 * Os passos que a pessoa recebe são os passos do papel dela.
 *
 * Antes, só o Comitê Administrativo recebia lista; os outros recebiam uma
 * frase sobre o que enxergavam e nada sobre o que fazer. Quem coordena um tema
 * abria o sistema sem saber que o projeto se cadastra dentro do tema.
 *
 * O teste também trava a fonte única: `passos.json` alimenta o convite E o
 * manual de implantação. Se alguém escrever a lista direto no `convite.ts`,
 * o manual continuará imprimindo a versão antiga e ninguém perceberá — quem
 * recebe o e-mail não tem como saber qual dos dois está velho.
 *
 * Roda sem emulador.
 *   npm run test:passos
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import PASSOS from '../src/lib/passos.json';

type Bloco = { titulo?: string; resumo?: string; passos?: string[] };
const blocos = PASSOS as unknown as Record<string, Bloco>;

const PAPEIS = [
  'comite_administrativo_coordenadora',
  'comite_administrativo',
  'comite_gestor',
  'coord_tema',
  'coord_projeto',
  'beneficiario',
];

describe('passos.json — todo papel tem o seu roteiro', () => {
  for (const papel of PAPEIS) {
    it(`${papel} tem título, resumo e passos`, () => {
      const b = blocos[papel];
      assert.ok(b, `sem bloco para ${papel}`);
      assert.ok(b.titulo && b.titulo.length > 3, 'sem título');
      assert.ok(b.resumo && b.resumo.length > 20, 'sem resumo');
      assert.ok(Array.isArray(b.passos) && b.passos.length >= 5,
        `${papel}: esperado ao menos 5 passos, veio ${b.passos?.length}`);
    });

    it(`${papel} escreve no imperativo, sem passo vazio`, () => {
      for (const passo of blocos[papel].passos!) {
        assert.ok(passo.trim().length > 15, `passo curto demais: "${passo}"`);
        // Instrução começa com verbo, não com "O sistema…" nem "É preciso…".
        assert.ok(/^[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(passo), `não começa maiúscula: "${passo}"`);
        assert.ok(!/^(O sistema|É preciso|Deve-se|Pode-se)/.test(passo),
          `não está no imperativo: "${passo}"`);
      }
    });
  }

  it('a ordem do Comitê Administrativo põe o tema antes do coordenador', () => {
    // Não é preferência: coordenador é coordenador DE alguma coisa, e cadastrar
    // o coordenador antes do tema simplesmente não funciona.
    const passos = blocos.comite_administrativo_coordenadora.passos!;
    // "Coordenação" ou "Coordenador": o que se trava é a ORDEM, não a palavra.
    const tema = passos.findIndex(p => /temas estratégicos/i.test(p));
    const coord = passos.findIndex(p => /Coordenaç(ões|ão) de Tema|Coordenadores? de Tema/i.test(p));
    assert.ok(tema >= 0 && coord >= 0, 'passos de tema/coordenador não encontrados');
    assert.ok(tema < coord,
      `o Plano de Ação (passo ${tema + 1}) tem de vir antes dos coordenadores (passo ${coord + 1})`);
  });

  it('a IES vem antes de tudo que pertence a ela', () => {
    // Orçamento, pessoa e bolsa são DE uma instituição. Cadastrar qualquer um
    // antes de a IES existir produz registro sem dono — que, com a
    // visibilidade aparada por IES, é registro que ninguém enxerga.
    const passos = blocos.comite_administrativo_coordenadora.passos!;
    const ies = passos.findIndex(p => /IES da Rede/i.test(p));
    const orcamento = passos.findIndex(p => /orçamento aprovado/i.test(p));
    const outrasIes = passos.findIndex(p => /Comitê Administrativo de cada/i.test(p));
    assert.ok(ies >= 0, 'não há passo de cadastrar as IES');
    assert.ok(ies < orcamento, 'o orçamento não pode vir antes das IES');
    assert.ok(ies < outrasIes, 'os CA das outras IES não podem vir antes das IES');
  });

  it('o projeto vem antes de quem o coordena', () => {
    const passos = blocos.comite_administrativo_coordenadora.passos!;
    const projeto = passos.findIndex(p => /projetos dos temas/i.test(p));
    const coord = passos.findIndex(p => /Coordenaç(ões|ão) de Projeto/i.test(p));
    assert.ok(projeto >= 0 && coord >= 0, 'passos de projeto/coordenação não encontrados');
    assert.ok(projeto < coord,
      'coordenador é coordenador DE alguma coisa: o projeto tem de existir antes');
  });

  it('o beneficiário diz que não recebe e-mail', () => {
    // Ele não tem vínculo de acesso: a lista serve a quem o cadastra. Sem esta
    // ressalva, alguém vai esperar que o sistema avise o bolsista sozinho.
    const b = blocos.beneficiario as Bloco & { _sem_email?: string };
    assert.ok(b._sem_email && /NÃO envia/i.test(b._sem_email),
      'falta a ressalva de que nada é enviado ao beneficiário');
  });
});

describe('fonte única — o convite lê o JSON, não uma cópia', () => {
  const convite = readFileSync(
    join(__dirname, '../../src/lib/convite.ts'), 'utf8');

  it('convite.ts importa passos.json', () => {
    assert.match(convite, /import\s+PASSOS\s+from\s+["']\.\/passos\.json["']/,
      'o convite deixou de ler a fonte única');
  });

  it('convite.ts não guarda lista de passos própria', () => {
    // Um array literal com três frases longas aqui dentro é uma segunda
    // verdade nascendo.
    const literais = convite.match(/const\s+PASSOS_[A-Z_]*\s*=\s*\[/g);
    assert.equal(literais, null,
      `lista de passos escrita dentro do convite: ${literais}`);
  });

  it('todo papel de membro tem passos — ninguém recebe convite mudo', () => {
    // Os quatro papéis que existem em `membros`. Se um papel novo entrar sem
    // roteiro, a pessoa recebe um convite que diz o que ela vê e não diz o
    // que fazer — que é exatamente o que este trabalho corrigiu.
    for (const papel of ['comite_administrativo', 'comite_gestor',
                         'coord_tema', 'coord_projeto']) {
      assert.ok(blocos[papel]?.passos?.length, `${papel} sem passos`);
    }
  });
});
