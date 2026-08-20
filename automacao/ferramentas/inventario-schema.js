#!/usr/bin/env node
/**
 * inventario-schema.js — o que CADA coleção guarda, lido do código.
 *
 * Os documentos de `docs/` foram gerados no repositório de origem por um
 * script que NÃO veio na separação do produto — o mesmo caso de
 * `pedido-itens.js`. Sem ele, a planilha só se atualiza à mão, e à mão ela
 * envelhece a cada campo novo: quando esta ferramenta foi escrita, a aba
 * `pedidos` já ignorava sete campos que o formulário grava.
 *
 * Aqui a lista sai do CÓDIGO, e de três lugares, porque são três os jeitos de
 * um campo nascer:
 *
 *   catálogo    `cadastro-campos.js` — o que os formulários genéricos pedem
 *   escrita     campos que só o código grava (status, histórico, carimbos,
 *               memória de cálculo): não passam por formulário nenhum
 *   servidor    `functions/src/**` — que coleções as callables e os gatilhos
 *               tocam, para a planilha poder dizer quem mais escreve ali
 *
 * Devolve JSON no stdout. Quem desenha documento e' 
 * `gerar-docs-schema.py` — Python porque escrever .xlsx pede openpyxl, que a
 * automacao ja' usa, e nao ha' escritor de planilha no node_modules daqui.
 *
 * Uso:
 *   DATA_GERACAO=2026-08-18 node automacao/ferramentas/inventario-schema.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const RAIZ = path.resolve(__dirname, '..', '..');
const ler = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8');

/* ---------- 1. O catálogo dos formulários ---------- */

function doCatalogo() {
  global.window = {};
  new Function(ler('public/redes/assets/cadastro-campos.js'))();
  const C = global.window.CGT_CAMPOS || {};
  const saida = {};
  Object.keys(C).forEach((col) => {
    const campos = new Map();
    const variantes = (C[col] && C[col].variantes) || {};
    Object.keys(variantes).forEach((v) => {
      (variantes[v] || []).forEach((c) => {
        if (!c || !c.nome) return;
        const antes = campos.get(c.nome);
        campos.set(c.nome, {
          nome: c.nome,
          label: c.label || c.nome,
          tipo: c.tipo || 'texto',
          dica: c.dica || (antes && antes.dica) || '',
          opcoes: c.opcoes || (antes && antes.opcoes) || null,
          variantes: (antes ? antes.variantes : []).concat(v || '(padrão)'),
        });
      });
    });
    saida[col] = { titulo: C[col].titulo || col, campos: [...campos.values()] };
  });
  return saida;
}

/* ---------- 2. O que só o código grava ---------- */

/**
 * As chaves do PRIMEIRO nível de um literal de objeto.
 *
 * Pela indentação, e não por expressão regular solta: `memoria_calculo` tem
 * chaves aninhadas que são campos DE OUTRA COISA, e uma busca por `nome:`
 * traria `modo`, `dias` e `linhas` como se fossem campos da coleção. A
 * primeira chave encontrada fixa a coluna do primeiro nível; o que estiver
 * mais fundo é conteúdo de um campo, não um campo.
 *
 * Entende o espalhamento condicional que o código usa para omitir campo
 * vazio — `...(dados.data_ida ? { data_ida: … } : {})` —, porque é assim que
 * metade dos campos de `pedidos` entra no documento.
 */
function chavesDeNivel1(bloco) {
  const linhas = bloco.split(String.fromCharCode(10)).slice(1);
  let nivel = null;
  const nomes = [];
  for (const l of linhas) {
    if (/^\s*\}\)?;?\s*$/.test(l)) break;
    const m = /^(\s*)(?:\.\.\.\(?[\w.]*\s*\?\s*\{\s*)?([a-zA-Z_]\w*)\s*:/.exec(l);
    if (!m) continue;
    const ind = m[1].length;
    if (nivel === null) nivel = ind;
    if (ind === nivel) nomes.push(m[2]);
  }
  return nomes;
}

function daEscrita() {
  const achados = {};
  const guarda = (col, nomes) => {
    achados[col] = achados[col] || new Set();
    nomes.forEach((n) => achados[col].add(n));
  };

  function bloco(arq, de, ate) {
    let src;
    try { src = ler(arq); } catch (_) { return null; }
    const i = src.indexOf(de);
    if (i < 0) return null;
    const f = src.indexOf(ate, i);
    return f < 0 ? null : src.slice(i, f);
  }

  // O pedido nasce em dois passos: `coletar` junta o que a conta produziu, e
  // `gravar` monta o documento. Os dois entram.
  const b1 = bloco('public/redes/assets/pedido-novo.js',
                   'Object.assign(dados, {', 'return { dados,');
  const b2 = bloco('public/redes/assets/pedido-novo.js',
                   'const doc = Object.assign({}, escopo, {', 'await fs.setDoc');
  if (b1) guarda('pedidos', chavesDeNivel1(b1));
  if (b2) guarda('pedidos', chavesDeNivel1(b2));

  // A revisão acrescenta campos que o formulário nunca escreve: a decisão, o
  // motivo dela e quem a tomou.
  const rev = ler('public/redes/capes-pedidos/capes-pedidos.js');
  const chamadas = rev.match(/gravar\([^,]+,\s*\{[^}]*\}/g) || [];
  chamadas.forEach((m) => {
    guarda('pedidos', (m.match(/(\w+):/g) || []).map((x) => x.replace(':', '')));
  });

  const saida = {};
  Object.keys(achados).forEach((c) => { saida[c] = [...achados[c]].sort(); });
  return saida;
}

/* ---------- 3. Que campos a taxonomia das dimensões pede ---------- */

/**
 * O quarto lugar de onde sai campo — e o que escapava.
 *
 * `dimensoes-taxonomia.js` declara, por bloco, o que o formulário de cadastro
 * daquela dimensão pergunta (`cadastro.campos`). Em `cadastro.ajustes` ele pode
 * CRIAR campo que o catálogo não tem: foi assim que `objeto`, `inicio` e `fim`
 * entraram em `setor_nao_academico` — a planilha de schema exclui o que não
 * cabe num <input>, e esses três nasceram fora dela.
 *
 * Sem esta leitura, o conferidor dava o SCHEMA.md por em dia enquanto o código
 * gravava três campos que ele não documentava. Um conferidor com ponto cego é
 * pior que nenhum: ele diz "em dia" com autoridade.
 *
 * Avaliado, e não lido por regex: o arquivo é uma IIFE que atribui em `window`,
 * então rodá-lo num contexto de mentira devolve a estrutura de verdade — sem
 * supor como as chaves foram escritas.
 */
function daTaxonomia() {
  const vm = require('node:vm');
  const achados = {};
  const ctx = { window: {} };
  vm.createContext(ctx);
  try {
    vm.runInContext(ler('public/redes/assets/dimensoes-taxonomia.js'), ctx);
  } catch (e) {
    // Taxonomia que não avalia é problema dela, e o conferidor não é o lugar
    // de descobrir isso — mas calar seria voltar ao ponto cego.
    process.stderr.write('[inventario] taxonomia nao avaliou: ' + e.message + '\n');
    return {};
  }
  for (const dim of (ctx.window.CGT_DIMENSOES || [])) {
    for (const b of (dim.blocos || [])) {
      const cad = b && b.cadastro;
      if (!b || !b.colecao || !cad || !Array.isArray(cad.campos)) continue;
      achados[b.colecao] = achados[b.colecao] || new Set();
      cad.campos.forEach((n) => achados[b.colecao].add(n));
      // Campo de arquivo grava DOIS: o caminho no bucket e o nome que o
      // arquivo tinha na maquina de quem subiu (`subirArquivos`, em
      // `form-cadastro.js`). O segundo e' chave montada em tempo de execucao
      // — nenhuma varredura de texto o encontra —, e por isso escapava.
      const aj = (cad.ajustes || {});
      Object.keys(aj).forEach((n) => {
        if (aj[n] && aj[n].tipo === 'arquivo') {
          achados[b.colecao].add(n + '_nome_original');
        }
      });
    }
  }
  const saida = {};
  Object.keys(achados).forEach((c) => { saida[c] = [...achados[c]].sort(); });
  return saida;
}

/* ---------- 4. Que coleções o servidor toca ---------- */

function doServidor() {
  const achados = {};
  const dir = path.join(RAIZ, 'functions', 'src');
  const arquivos = [];
  (function varrer(d) {
    for (const nome of fs.readdirSync(d)) {
      const p = path.join(d, nome);
      if (fs.statSync(p).isDirectory()) varrer(p);
      else if (nome.endsWith('.ts')) arquivos.push(p);
    }
  })(dir);
  arquivos.forEach((p) => {
    const src = fs.readFileSync(p, 'utf8');
    const cols = new Set((src.match(/collection\(["'](\w+)["']\)/g) || [])
      .map((m) => m.replace(/.*["'](\w+)["'].*/, '$1')));
    cols.forEach((c) => {
      achados[c] = achados[c] || new Set();
      achados[c].add(path.relative(RAIZ, p).split(path.sep).join('/'));
    });
  });
  const saida = {};
  Object.keys(achados).forEach((c) => { saida[c] = [...achados[c]].sort(); });
  return saida;
}

const inventario = {
  gerado_em: process.env.DATA_GERACAO || '',
  catalogo: doCatalogo(),
  escrita_direta: daEscrita(),
  da_taxonomia: daTaxonomia(),
  tocadas_pelo_servidor: doServidor(),
};

process.stdout.write(JSON.stringify(inventario, null, 1));
