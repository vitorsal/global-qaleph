/**
 * Três campos opcionais na tela viram seis obrigatórios no banco.
 *
 * O painel de orçamento de Configurações pergunta o que quem implanta a rede
 * sabe responder — valor, IES, tema, rubrica — e o banco exige o que o resto
 * do sistema usa para classificar a linha: `nivel`, `escopo` e `nome`. A
 * tradução mora inteira em `linhaParaDotacao`, e é silenciosa quando erra: a
 * linha grava, a tela diz "Orçamento cadastrado", e o dinheiro aparece na
 * tabela errada do painel — ou em nenhuma.
 *
 * Dois erros concretos que este teste tranca:
 *
 *   nivel     `comite_gestor` numa linha que TEM IES a manda para o envelope
 *             da rede, e ela some de "Execução por IFES" (`ehDaRede`, em
 *             orcamento.js). É o que o importador Python faz com linha de IES
 *             sem tema, e o que esta tela não deve repetir;
 *   escopo    decide em qual das duas tabelas do painel a linha entra, e
 *             `nome` é o rótulo — trocados, a linha de um tema aparece como
 *             se fosse de uma instituição.
 *
 * O terceiro bloco fecha o circuito com `chaveOrcamento`: é a prova de que o
 * cruzamento tema × IES que esta tela passou a permitir cadastrar realmente
 * cai em dois documentos, e não num só.
 *
 * O último cobre `envelopesDoBanco`, que é a volta do caminho: o painel abre
 * com o que JÁ está cadastrado. Ele só sabia criar, e quem lançou o total do
 * edital e voltou para reparti-lo encontrava a tela em branco — sem lugar
 * nenhum para separar o dinheiro por IES, tema e ano, que é o passo seguinte
 * inteiro. O total de um envelope não é campo do banco: é a soma das linhas
 * dele, e é por isso que reabrir e salvar de novo não infla nada.
 *
 *   npm run test:orcamento-envelope
 */

import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vm from 'node:vm';
import { chaveOrcamento } from '../src/execucaoFinanceira';

function raiz(): string {
  let d = __dirname;
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(d, 'firebase.json'))) return d;
    d = path.dirname(d);
  }
  throw new Error('raiz do repositório não encontrada');
}

interface Dotacao {
  rede: string;
  exercicio: number;
  fonte: string;
  fonte_nome: string;
  nivel: string;
  escopo: string;
  nome: string;
  rubrica: string;
  ies: string;
  tema: string;
  aprovado: number;
}

let linhaParaDotacao: (
  d: { valor?: number; ano?: string; ies?: string; tema?: string; rubrica?: string },
  env: { exercicio: number; fonte: string; fonte_nome: string },
) => Dotacao;

let idSemRubrica: (d: Dotacao) => string;

interface LinhaBanco {
  id: string; fonte?: string; fonte_nome?: string; aprovado?: number;
  exercicio?: number; ies?: string; tema?: string; rubrica?: string;
  escopo?: string; nome?: string; executado?: number;
}
interface Envelope {
  fonte: string; fonte_nome: string; total: number;
  exercicio: number | null;
  linhas: Array<{ id: string; valor?: number; ano?: string; ies: string;
                  tema: string; rubrica: string; executado?: number }>;
  ids: string[];
}

/** Roda `envelopesDoBanco` contra uma colecao `orcamento` de mentira. */
let comBanco: (linhas: LinhaBanco[]) => Envelope[];

/** Fatia uma funcao do fonte do navegador, do cabecalho ate a chave que fecha. */
function fatiar(fonte: string, cabecalho: string, ctx: vm.Context): void {
  const i = fonte.indexOf(cabecalho);
  assert.ok(i > 0, `${cabecalho} nao encontrada em configuracoes.js`);
  const j = fonte.indexOf('\n    }', i);
  vm.runInContext(fonte.slice(i, j + 6), ctx);
}

/** O envelope comum a todos os casos: repasse do edital, exercício de 2025. */
const ENV = { exercicio: 2025, fonte: 'capes', fonte_nome: '' };

before(() => {
  // Fatiada do próprio fonte do navegador, como em `chave-natural` e
  // `cadastro-blocos`: exportar a função só para o teste faria o teste
  // exercitar uma cópia, e é a original que roda na tela.
  const fonte = fs.readFileSync(
    path.join(raiz(), 'public', 'redes', 'configuracoes', 'configuracoes.js'), 'utf8');
  const i = fonte.indexOf('    function linhaParaDotacao(d, env) {');
  assert.ok(i > 0, 'linhaParaDotacao não encontrada em configuracoes.js');
  const j = fonte.indexOf('\n    }', i);

  // As duas coisas de fora que a função lê: a rede da URL e a sigla da rede.
  const ctx: Record<string, unknown> = {
    window: { CGT: { REDE: 'gaia' } },
    estado: { rede: { sigla: 'GAIA' } },
  };
  vm.createContext(ctx);
  vm.runInContext(fonte.slice(i, j + 6), ctx);
  linhaParaDotacao = vm.runInContext('linhaParaDotacao', ctx) as typeof linhaParaDotacao;

  fatiar(fonte, '    function pedacoDeId(v) {', ctx);
  fatiar(fonte, '    function idSemRubrica(d) {', ctx);
  idSemRubrica = vm.runInContext('idSemRubrica', ctx) as typeof idSemRubrica;

  fatiar(fonte, '    function envelopesDoBanco() {', ctx);
  const fn = vm.runInContext('envelopesDoBanco', ctx) as () => Envelope[];
  comBanco = (linhas) => {
    (ctx.estado as { dados?: unknown }).dados = { orcamento: linhas };
    return fn();
  };
});

describe('a linha da tela vira uma dotação', () => {
  it('com tema e IES: o nível é do tema, e a IES fica ao lado', () => {
    const d = linhaParaDotacao(
      { valor: 400000, ies: 'UFG', tema: 'Sustentabilidade urbana', rubrica: 'bolsas' }, ENV);
    assert.equal(d.nivel, 'tema');
    assert.equal(d.escopo, 'tema');
    assert.equal(d.nome, 'Sustentabilidade urbana');
    assert.equal(d.tema, 'Sustentabilidade urbana');
    assert.equal(d.ies, 'UFG');
    assert.equal(d.aprovado, 400000);
    assert.equal(d.exercicio, 2025);
    assert.equal(d.fonte, 'capes');
  });

  it('só tema: a linha é do tema, sem IES', () => {
    const d = linhaParaDotacao({ valor: 100, tema: 'Equidade', rubrica: 'bolsas' }, ENV);
    assert.equal(d.nivel, 'tema');
    assert.equal(d.escopo, 'tema');
    assert.equal(d.nome, 'Equidade');
    assert.equal(d.ies, '');
  });

  it('só IES: a sigla vira o nome, e o nível NÃO é do comitê', () => {
    // Se fosse `comite_gestor`, `ehDaRede` mandaria a linha para o envelope da
    // rede e a UFRRJ apareceria sem teto em "Execução por IFES".
    const d = linhaParaDotacao({ valor: 100, ies: 'UFRRJ', rubrica: 'missoes_trabalho' }, ENV);
    assert.equal(d.nivel, 'tema');
    assert.equal(d.escopo, 'ies');
    assert.equal(d.nome, 'UFRRJ');
    assert.equal(d.ies, 'UFRRJ');
    assert.equal(d.tema, '');
  });

  it('sem IES e sem tema: é o envelope da própria rede', () => {
    const d = linhaParaDotacao({ valor: 200000, rubrica: 'acoes_institucionais' }, ENV);
    assert.equal(d.nivel, 'comite_gestor');
    assert.equal(d.nome, 'GAIA');
    assert.equal(d.ies, '');
    assert.equal(d.tema, '');
  });

  it('o resto não distribuído também é do envelope da rede', () => {
    // O que sobra do total vira uma dotação sem nada preenchido. É ela que faz
    // a soma do banco fechar com o total digitado.
    const d = linhaParaDotacao({ valor: 300000 }, ENV);
    assert.equal(d.nivel, 'comite_gestor');
    assert.equal(d.rubrica, '');
    assert.equal(d.aprovado, 300000);
  });

  it('espaço em branco não vira classificação', () => {
    // `'  '` num select não acontece, mas num valor colado acontece — e um
    // `nome` de um espaço seria um tema chamado " ".
    const d = linhaParaDotacao({ valor: 1, ies: '   ', tema: '  ' }, ENV);
    assert.equal(d.nivel, 'comite_gestor');
    assert.equal(d.nome, 'GAIA');
  });

  it('o ano da LINHA vence o do envelope', () => {
    // O teto e anual e remanejar entre exercicios e vedado: dividir o total em
    // quatro anos e a primeira divisao que se faz, e ela e por linha.
    const d = linhaParaDotacao(
      { valor: 1, ano: '2027', ies: 'UFG', rubrica: 'bolsas' }, ENV);
    assert.equal(d.exercicio, 2027);
  });

  it('linha sem ano herda o do envelope', () => {
    const d = linhaParaDotacao({ valor: 1, ies: 'UFG', rubrica: 'bolsas' }, ENV);
    assert.equal(d.exercicio, 2025);
  });

  it('o mesmo destino em dois anos sao dois documentos', () => {
    const a = linhaParaDotacao({ valor: 1, ano: '2025', ies: 'UFG', rubrica: 'bolsas' }, ENV);
    const b = linhaParaDotacao({ valor: 1, ano: '2026', ies: 'UFG', rubrica: 'bolsas' }, ENV);
    assert.notEqual(chaveOrcamento(a), chaveOrcamento(b));
  });

  it('a origem do envelope desce para cada linha dele', () => {
    const d = linhaParaDotacao({ valor: 1, ies: 'UFG', rubrica: 'bolsas' },
      { exercicio: 2027, fonte: 'fap', fonte_nome: 'FAPEG' });
    assert.equal(d.exercicio, 2027);
    assert.equal(d.fonte, 'fap');
    assert.equal(d.fonte_nome, 'FAPEG');
  });
});

describe('a derivação da tela e o id do servidor se encaixam', () => {
  it('o mesmo tema em duas IES são dois documentos', () => {
    // O motivo de `chaveOrcamento` ter ganhado o sétimo segmento. Antes dele
    // estes dois ids eram iguais: a UFRRJ sobrescrevia a UFG em silêncio, e o
    // teto de uma das duas sumia.
    const a = linhaParaDotacao(
      { valor: 400000, ies: 'UFG', tema: 'Sustentabilidade urbana', rubrica: 'bolsas' }, ENV);
    const b = linhaParaDotacao(
      { valor: 300000, ies: 'UFRRJ', tema: 'Sustentabilidade urbana', rubrica: 'bolsas' }, ENV);
    assert.notEqual(chaveOrcamento(a), chaveOrcamento(b));
  });

  it('a linha de uma IES não repete a sigla no id', () => {
    const d = linhaParaDotacao({ valor: 100, ies: 'UFG', rubrica: 'bolsas' }, ENV);
    assert.equal(chaveOrcamento(d), '2025__capes__tema__bolsas__ies__ufg');
  });

  it('duas rubricas do envelope da rede são dois documentos', () => {
    // Sem IES e sem tema, o que distingue uma linha da outra é a rubrica —
    // e é por isso que a dotação não classificada NÃO pode ter id derivado.
    const a = linhaParaDotacao({ valor: 1, rubrica: 'bolsas' }, ENV);
    const b = linhaParaDotacao({ valor: 1, rubrica: 'missoes_trabalho' }, ENV);
    assert.notEqual(chaveOrcamento(a), chaveOrcamento(b));
  });

  it('cadastrar a mesma linha duas vezes cai no mesmo documento', () => {
    // `registrarOrcamento` grava por id derivado: reenviar corrige o valor em
    // vez de criar uma segunda linha com o mesmo significado.
    const a = linhaParaDotacao({ valor: 400000, ies: 'UFG', tema: 'Equidade', rubrica: 'bolsas' }, ENV);
    const b = linhaParaDotacao({ valor: 450000, ies: 'UFG', tema: 'Equidade', rubrica: 'bolsas' }, ENV);
    assert.equal(chaveOrcamento(a), chaveOrcamento(b));
  });
});

describe('a dotacao sem rubrica tem id proprio, e estavel', () => {
  it('cadastrar o mesmo total duas vezes nao cria dois "nao distribuido"', () => {
    // Com id sorteado, voltar a tela para corrigir uma linha deixava dois
    // restos de R$ 300 mil somando R$ 600 mil no painel.
    const a = linhaParaDotacao({ valor: 300000 }, ENV);
    const b = linhaParaDotacao({ valor: 300000 }, ENV);
    assert.equal(idSemRubrica(a), idSemRubrica(b));
  });

  it('nunca colide com um id de linha classificada', () => {
    // `sem-rubrica` ocupa o lugar do segmento da rubrica, e nenhuma das quatro
    // do edital se escreve assim.
    const semRubrica = linhaParaDotacao({ valor: 1, ies: 'UFG', tema: 'Equidade' }, ENV);
    const id = idSemRubrica(semRubrica);
    for (const r of ['missoes_trabalho', 'acoes_institucionais',
                     'manutencao_projetos', 'bolsas']) {
      const classificada = linhaParaDotacao(
        { valor: 1, ies: 'UFG', tema: 'Equidade', rubrica: r }, ENV);
      assert.notEqual(id, chaveOrcamento(classificada), `colidiu com ${r}`);
    }
  });

  it('exercicios e origens diferentes sao restos diferentes', () => {
    // O teto e anual, e o resto de um ano nao e o resto do outro.
    const a = linhaParaDotacao({ valor: 1 }, ENV);
    const b = linhaParaDotacao({ valor: 1 }, { ...ENV, exercicio: 2026 });
    const c = linhaParaDotacao({ valor: 1 }, { ...ENV, fonte: 'fap' });
    assert.notEqual(idSemRubrica(a), idSemRubrica(b));
    assert.notEqual(idSemRubrica(a), idSemRubrica(c));
  });

  it('duas IES sem rubrica no mesmo tema sao dois documentos', () => {
    const a = linhaParaDotacao({ valor: 1, ies: 'UFG', tema: 'Equidade' }, ENV);
    const b = linhaParaDotacao({ valor: 1, ies: 'UFRRJ', tema: 'Equidade' }, ENV);
    assert.notEqual(idSemRubrica(a), idSemRubrica(b));
  });
});

describe('o painel abre com o que ja esta cadastrado', () => {
  it('so o total lancado: um envelope cheio e nenhuma linha de rateio', () => {
    // O caso que motivou esta parte. Quem lancou 62 milhoes e voltou para
    // repartir encontrava a tela em branco: o painel so sabia criar, e nao
    // havia lugar nenhum para separar o dinheiro por IES, tema e ano.
    const envs = comBanco([
      { id: '2025__capes__sem-rubrica__tema__gaia', fonte: 'capes',
        aprovado: 62000000, exercicio: 2025 },
    ]);
    assert.equal(envs.length, 1);
    assert.equal(envs[0].total, 62000000);
    assert.equal(envs[0].exercicio, 2025);
    assert.equal(envs[0].linhas.length, 0, 'o que nao tem destino nao e linha do rateio');
  });

  it('o total do envelope e a SOMA das linhas, e nao um campo do banco', () => {
    // E por isso que reabrir e salvar de novo nao infla nada: as linhas caem
    // nos mesmos documentos, e o sem-destino continua sendo a diferenca.
    const envs = comBanco([
      { id: 'a', fonte: 'capes', aprovado: 40000000, exercicio: 2025 },
      { id: 'b', fonte: 'capes', aprovado: 15000000, exercicio: 2025,
        ies: 'UFG', tema: 'Equidade', rubrica: 'bolsas' },
      { id: 'c', fonte: 'capes', aprovado: 7000000, exercicio: 2026,
        ies: 'UFRRJ', rubrica: 'missoes_trabalho' },
    ]);
    assert.equal(envs[0].total, 62000000);
    assert.equal(envs[0].linhas.length, 2);
    // Copiado para o realm do teste: array nascido dentro do `vm` tem outro
    // `Array.prototype`, e `deepStrictEqual` recusa por tipo.
    assert.deepEqual([...envs[0].ids].sort(), ['a', 'b', 'c']);
  });

  it('o ano de cada linha volta para a coluna dela', () => {
    const envs = comBanco([
      { id: 'b', fonte: 'capes', aprovado: 1, exercicio: 2027,
        ies: 'UFG', rubrica: 'bolsas' },
    ]);
    assert.equal(envs[0].linhas[0].ano, '2027');
  });

  it('linha antiga, com o destino em `nome`, volta na coluna certa', () => {
    // Antes de `tema` e `ies` existirem como campos proprios, o destino morava
    // em `nome` com `escopo` dizendo qual dos dois era.
    const envs = comBanco([
      { id: 'x', fonte: 'capes', aprovado: 1, exercicio: 2025,
        escopo: 'ies', nome: 'UNIFESP', rubrica: 'bolsas' },
      { id: 'y', fonte: 'capes', aprovado: 1, exercicio: 2025,
        escopo: 'tema', nome: 'Bioeconomia', rubrica: 'bolsas' },
    ]);
    const porId = Object.fromEntries(envs[0].linhas.map(l => [l.id, l]));
    assert.equal(porId.x.ies, 'UNIFESP');
    assert.equal(porId.y.tema, 'Bioeconomia');
  });

  it('cada origem e um envelope, e o repasse do edital vem primeiro', () => {
    const envs = comBanco([
      { id: 'f', fonte: 'fap', fonte_nome: 'FAPEG', aprovado: 250000, exercicio: 2025 },
      { id: 'c', fonte: 'capes', aprovado: 62000000, exercicio: 2025 },
    ]);
    assert.equal(envs.length, 2);
    assert.equal(envs[0].fonte, 'capes', 'o envelope que nao se tira vem primeiro');
    assert.equal(envs[1].fonte_nome, 'FAPEG');
    assert.equal(envs[1].total, 250000);
  });

  it('duas FAPs diferentes nao viram um envelope so', () => {
    // `fonte` diz a especie do dinheiro; sozinha, juntaria FAPEG e FAPESP num
    // total unico, e cada uma tem regra propria.
    const envs = comBanco([
      { id: 'a', fonte: 'fap', fonte_nome: 'FAPEG', aprovado: 1, exercicio: 2025 },
      { id: 'b', fonte: 'fap', fonte_nome: 'FAPESP', aprovado: 2, exercicio: 2025 },
    ]);
    assert.equal(envs.length, 2);
  });

  it('linhas soltas do cadastro antigo somam no total, sem virar rateio', () => {
    // O formulario anterior gravava com id sorteado: tres cliques em "salvar"
    // deixavam tres documentos sem destino. Todos entram no total, e o painel
    // passa a mostra-los como uma diferenca so.
    const envs = comBanco([
      { id: 'r1', fonte: 'capes', aprovado: 10, exercicio: 2025 },
      { id: 'r2', fonte: 'capes', aprovado: 20, exercicio: 2025 },
      { id: 'r3', fonte: 'capes', aprovado: 30, exercicio: 2025 },
    ]);
    assert.equal(envs[0].total, 60);
    assert.equal(envs[0].linhas.length, 0);
    assert.equal(envs[0].ids.length, 3, 'os tres continuam conhecidos, para a limpeza');
  });

  it('banco vazio nao inventa envelope', () => {
    assert.equal(comBanco([]).length, 0);
  });
});
