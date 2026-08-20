/**
 * O id da linha orçamentária, e os dois lados que o derivam.
 *
 * `chaveOrcamento` ganhou um SÉTIMO segmento — a sigla da IES. Antes dela a
 * chave sabia dizer "tema X, rubrica bolsas, 2025" e nada mais: duas linhas do
 * mesmo tema e da mesma rubrica, uma da UFG e outra da UFRRJ, caíam no mesmo
 * documento, e a segunda sobrescrevia a primeira em silêncio. A tela de
 * Configurações passou a cadastrar exatamente esse cruzamento.
 *
 * Este teste protege as duas metades da mudança:
 *
 *   compatibilidade   todo id que já existe no banco continua idêntico. É o
 *                     que permite acrescentar o segmento sem migração — se
 *                     algum caso desta tabela mudar, linhas gravadas ficam
 *                     órfãs das despesas que apontam para elas;
 *   acordo            o importador Python reproduz a função caractere a
 *                     caractere. Nada além desta prova os obriga a concordar,
 *                     e discordar faz a carga criar linhas paralelas às do
 *                     sistema.
 *
 *   npm run test:orcamento-chave
 */

import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chaveOrcamento, type ChaveOrcamento } from '../src/execucaoFinanceira';

function raiz(): string {
  let d = __dirname;
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(d, 'firebase.json'))) return d;
    d = path.dirname(d);
  }
  throw new Error('raiz do repositório não encontrada');
}

/** Os casos, na forma em que a chave chega de cada escritor. */
const CASOS: Array<{ nota: string; k: ChaveOrcamento; id: string }> = [
  {
    nota: 'linha de tema, sem IES — a forma que o importador grava',
    k: { exercicio: 2025, fonte: 'capes', nivel: 'tema', rubrica: 'bolsas',
         escopo: 'tema', nome: 'Sustentabilidade urbana' },
    id: '2025__capes__tema__bolsas__tema__sustentabilidade-urbana',
  },
  {
    nota: 'linha de IES: a sigla já está em `nome`, e não se repete',
    k: { exercicio: 2025, fonte: 'capes', nivel: 'tema', rubrica: 'bolsas',
         escopo: 'ies', nome: 'UFG', ies: 'UFG' },
    id: '2025__capes__tema__bolsas__ies__ufg',
  },
  {
    nota: 'envelope da rede — sem tema e sem IES',
    k: { exercicio: 2026, fonte: 'capes', nivel: 'comite_gestor',
         rubrica: 'acoes_institucionais', escopo: 'tema', nome: 'Rede' },
    id: '2026__capes__comite-gestor__acoes-institucionais__tema__rede',
  },
  {
    nota: 'o cruzamento novo: mesmo tema, mesma rubrica, IES diferentes',
    k: { exercicio: 2025, fonte: 'capes', nivel: 'tema', rubrica: 'bolsas',
         escopo: 'tema', nome: 'Sustentabilidade urbana', ies: 'UFG' },
    id: '2025__capes__tema__bolsas__tema__sustentabilidade-urbana__ufg',
  },
  {
    nota: 'a sigla entra slugada, como todos os outros segmentos',
    k: { exercicio: 2025, fonte: 'fap', nivel: 'tema', rubrica: 'missoes_trabalho',
         escopo: 'tema', nome: 'Equidade', ies: 'IF Goiano' },
    id: '2025__fap__tema__missoes-trabalho__tema__equidade__if-goiano',
  },
];

describe('o id da linha orçamentária', () => {
  for (const c of CASOS) {
    it(c.nota, () => {
      assert.equal(chaveOrcamento(c.k), c.id);
    });
  }

  it('sem IES, o id é o mesmo de antes do sétimo segmento', () => {
    // A prova de que nada precisa migrar: a chave sem `ies` tem seis segmentos,
    // exatamente como quando a função só sabia montar seis.
    const k: ChaveOrcamento = { exercicio: 2025, fonte: 'capes', nivel: 'tema',
      rubrica: 'bolsas', escopo: 'tema', nome: 'Tema A' };
    assert.equal(chaveOrcamento(k).split('__').length, 6);
    assert.equal(chaveOrcamento({ ...k, ies: '' }), chaveOrcamento(k));
    assert.equal(chaveOrcamento({ ...k, ies: undefined }), chaveOrcamento(k));
  });

  it('IES vazia ou só pontuação não acrescenta segmento', () => {
    const k: ChaveOrcamento = { exercicio: 2025, fonte: 'capes', nivel: 'tema',
      rubrica: 'bolsas', escopo: 'tema', nome: 'Tema A' };
    // `slug('###')` é vazio, e um segmento vazio deixaria o id terminando em
    // `__` — outro documento, para a mesma linha.
    assert.equal(chaveOrcamento({ ...k, ies: '###' }), chaveOrcamento(k));
    assert.equal(chaveOrcamento({ ...k, ies: '   ' }), chaveOrcamento(k));
  });

  it('duas IES no mesmo tema e rubrica são dois documentos', () => {
    // O defeito que motivou o sétimo segmento. Sem ele estes dois ids eram
    // iguais, e o teto de uma das instituições sumia na gravação da outra.
    const base: ChaveOrcamento = { exercicio: 2025, fonte: 'capes', nivel: 'tema',
      rubrica: 'bolsas', escopo: 'tema', nome: 'Sustentabilidade urbana' };
    assert.notEqual(chaveOrcamento({ ...base, ies: 'UFG' }),
                    chaveOrcamento({ ...base, ies: 'UFRRJ' }));
  });

  it('acento na sigla não faz um segundo documento', () => {
    const base: ChaveOrcamento = { exercicio: 2025, fonte: 'capes', nivel: 'tema',
      rubrica: 'bolsas', escopo: 'tema', nome: 'Tema A' };
    assert.equal(chaveOrcamento({ ...base, ies: 'Goiás' }),
                 chaveOrcamento({ ...base, ies: 'Goias' }));
  });
});

/* ---------- O espelho Python ---------- */

/**
 * O interpretador disponível, ou `null`.
 *
 * Sem Python o bloco é PULADO, e não reprovado: quem roda a suíte para mexer
 * numa notificação não deve ver vermelho por não ter o interpretador da carga
 * instalado. O acordo continua protegido onde importa — na máquina de quem
 * mexe no importador, e na CI, que tem os dois.
 */
function pythonDisponivel(): string | null {
  for (const exe of ['python3', 'python']) {
    try {
      execFileSync(exe, ['--version'], { stdio: 'ignore' });
      return exe;
    } catch { /* tenta o próximo */ }
  }
  return null;
}

describe('a carga e o servidor derivam IGUAL', () => {
  let py: string | null = null;
  let ids: string[] = [];

  before(() => {
    py = pythonDisponivel();
    if (!py) return;

    // O módulo é importado pelo caminho, e só a função é exercitada: importar
    // `importar_execucao` inteiro puxaria `_lib.contexto` e as credenciais.
    const arquivo = path.join(raiz(), 'automacao', 'importar_execucao.py');
    const roteiro = [
      'import json, sys, importlib.util',
      `spec = importlib.util.spec_from_file_location('imp', ${JSON.stringify(arquivo)})`,
      'mod = importlib.util.module_from_spec(spec)',
      // `sys.argv` limpo: o módulo lê argumentos no topo em algumas versões.
      "sys.argv = ['imp']",
      'spec.loader.exec_module(mod)',
      'casos = json.loads(sys.stdin.read())',
      "print(json.dumps([mod.chave_orcamento(c['exercicio'], c['fonte'], c['nivel'],",
      "    c['rubrica'], c['escopo'], c['nome'], c.get('ies')) for c in casos]))",
    ].join('\n');

    const saida = execFileSync(py, ['-c', roteiro], {
      input: JSON.stringify(CASOS.map(c => c.k)),
      encoding: 'utf8',
    });
    ids = JSON.parse(saida.trim().split('\n').pop() as string);
  });

  it('concorda em toda a tabela de casos', (t) => {
    if (!py) return t.skip('sem interpretador Python nesta máquina');
    CASOS.forEach((c, i) => {
      assert.equal(ids[i], c.id, `divergiram em: ${c.nota}`);
    });
  });
});
