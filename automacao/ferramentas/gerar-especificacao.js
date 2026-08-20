#!/usr/bin/env node
/**
 * gerar-especificacao.js — ESPECIFICACAO.md, lido do código.
 *
 * O que este arquivo produz é a parte da especificação que o código PODE
 * responder sozinho: que telas existem, que coleções existem, que papéis
 * alcançam o quê, por que estados um pedido passa, que callables e gatilhos
 * o servidor expõe, e o que cada regra de Storage protege.
 *
 * O que ele NÃO produz, e não deve: o porquê. A intenção de uma decisão mora
 * nos comentários e nas mensagens de commit, e nenhum gerador a extrai — uma
 * especificação que se diz completa e só lista nomes é pior que nenhuma,
 * porque quem a lê para de procurar a explicação onde ela está.
 *
 * Por isso o arquivo nasce marcado GERADO, e diz na primeira linha o que ele
 * não cobre.
 *
 * Uso:  node automacao/ferramentas/gerar-especificacao.js
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.resolve(__dirname, '..', '..');
const ler = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8');
const existe = (p) => fs.existsSync(path.join(RAIZ, p));
const NL = String.fromCharCode(10);

/* ---------- Fontes ---------- */

/** As telas, pelo rewrite do Hosting: é ele que decide o que existe. */
function telas() {
  const fb = JSON.parse(ler('firebase.json'));
  const rw = ((fb.hosting || {}).rewrites || [])
    .filter((r) => /^\/\*\//.test(r.source))
    .map((r) => ({
      rota: r.source.replace(/\{.*$/, '').replace('/*/', '/{rede}/'),
      arquivo: r.destination,
    }));
  return rw;
}

/** Coleções e a faixa de leitura de cada uma, lidas de `db.js`. */
function colecoes() {
  const src = ler('public/redes/assets/db.js');
  const conj = (nome) => {
    const m = new RegExp('const ' + nome + ' = new Set\\(\\[([\\s\\S]*?)\\]\\)').exec(src);
    if (!m) return [];
    return (m[1].match(/'([\w_]+)'/g) || []).map((x) => x.replace(/'/g, ''));
  };
  return {
    rede: conj('FAIXA_REDE'),
    restrita: conj('FAIXA_RESTRITA'),
    porProjeto: conj('TEM_PROJETO'),
  };
}

/** Os estados de um pedido, com o rótulo que a tela mostra. */
function statusDoPedido() {
  const src = ler('public/redes/capes-pedidos/capes-pedidos.js');
  const bloco = src.slice(src.indexOf('const SC = {'), src.indexOf('const DOT = {'));
  const linhas = [];
  const re = /^\s{8}(\w+):\s*\{[^}]*?t:\s*'([^']+)'/gm;
  let m;
  while ((m = re.exec(bloco))) linhas.push({ valor: m[1], rotulo: m[2] });
  return linhas;
}

/**
 * Callables e gatilhos, pelo que `index.ts` exporta.
 *
 * O comentario de linha sai ANTES da virgula. `index.ts` documenta o horario
 * de cada agendada ao lado do nome — `resumoDeCadastros,  // seg-sex 18h` — e
 * separar por virgula sem podar isso colava o comentario de um nome no
 * seguinte: a tabela saia com `// seg 09h — cadastro de membro pela metade
 * resumoDeCadastros` no lugar de um nome de funcao, e a ultima agendada
 * perdia o nome de vez. Documento gerado que sai ilegivel e' pior que a
 * ausencia dele: quem le' conclui que a funcao se chama assim.
 *
 * Modulo repetido vira UMA linha. `fluxoDoPedido` exporta em dois blocos (o
 * gatilho e a agendada que mora no mesmo arquivo), e a tabela mostrava o
 * modulo duas vezes, cada uma com metade do que ele expoe.
 */
function servidor() {
  if (!existe('functions/src/index.ts')) return [];
  const src = ler('functions/src/index.ts');
  const porModulo = new Map();
  (src.match(/export\s*\{[^}]*\}\s*from\s*"[^"]+"/g) || []).forEach((b) => {
    const nomes = (b.match(/\{([^}]*)\}/) || [, ''])[1]
      .replace(/\/\/.*/g, '')
      .split(',').map((s) => s.trim()).filter(Boolean);
    const de = (b.match(/from\s*"([^"]+)"/) || [, ''])[1].replace(/^\.\//, '');
    const ja = porModulo.get(de) || [];
    porModulo.set(de, ja.concat(nomes.filter((n) => ja.indexOf(n) < 0)));
  });
  return [...porModulo].map(([modulo, exporta]) => ({ modulo, exporta }));
}

/** O que cada caminho do Storage protege. */
function storage() {
  const src = ler('storage.rules');
  const out = [];
  const re = /match\s+(\/[^\s]+)\s*\{/g;
  let m;
  while ((m = re.exec(src))) {
    if (m[1].includes('{allPaths=**}') && m[1] === '/{allPaths=**}') continue;
    if (m[1].startsWith('/b/')) continue;
    out.push(m[1]);
  }
  return out;
}

/** As listas de referência servidas pelo Hosting. */
function listas() {
  const dir = path.join(RAIZ, 'public', 'assets', 'dados');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => {
    const p = path.join(dir, f);
    const j = JSON.parse(fs.readFileSync(p, 'utf8'));
    const chave = Object.keys(j).find((k) => Array.isArray(j[k]));
    return {
      arquivo: f,
      registros: chave ? j[chave].length : 0,
      fonte: j.fonte || '',
    };
  });
}

/* ---------- Desenho ---------- */

const tab = (cab, linhas) => [
  '| ' + cab.join(' | ') + ' |',
  '|' + cab.map(() => '---').join('|') + '|',
  ...linhas.map((l) => '| ' + l.join(' | ') + ' |'),
].join(NL);

const t = telas();
const c = colecoes();
const st = statusDoPedido();
const sv = servidor();
const stg = storage();
const ls = listas();
const data = process.env.DATA_GERACAO || new Date().toISOString().slice(0, 10);

const doc = `# Especificação do Qaleph Global

**GERADO** por \`automacao/ferramentas/gerar-especificacao.js\`, em ${data}.
Não editar à mão — a próxima geração apaga.

Este arquivo responde **o quê**: que telas existem, que coleções existem, quem
alcança o quê, por que estados um pedido passa. Ele **não** responde *por quê*:
a razão de cada decisão mora nos comentários do código e nas mensagens de
commit, e nenhum gerador a extrai. Uma especificação que se diz completa e só
lista nomes é pior que nenhuma — quem a lê para de procurar a explicação onde
ela está.

Para o conteúdo campo a campo de cada coleção, com a norma que o exige, veja
[\`public/redes/SCHEMA.md\`](public/redes/SCHEMA.md), que é escrito à mão e
conferido por \`automacao/ferramentas/conferir-schema.js\`.

## Telas

Uma rede é o primeiro segmento do endereço: \`global.qaleph.com/{rede}/{módulo}\`.

${tab(['rota', 'arquivo'], t.map((x) => ['`' + x.rota + '`', '`' + x.arquivo + '`']))}

## Coleções, por faixa de acesso

Os dados moram em \`redes/{rede}/<coleção>\`. A faixa decide quem lê o quê —
quem manda é \`firestore.rules\`; \`db.js\` só monta a consulta que a regra aceita.

**Faixa da rede** — todo membro ativo lê (${c.rede.length}):
${c.rede.map((x) => '`' + x + '`').join(', ')}

**Faixa restrita** — só Comitê Administrativo e Comitê Gestor (${c.restrita.length}):
${c.restrita.map((x) => '`' + x + '`').join(', ')}

**Recortadas por projeto** — o Coord. de Projeto lê só o que carrega o
\`projeto_id\` dele (${c.porProjeto.length}):
${c.porProjeto.map((x) => '`' + x + '`').join(', ')}

## Estados de um pedido de gasto

Dois valores podem mostrar o mesmo rótulo: a espera é uma só para quem pede,
e a distinção entre "chegou" e "alguém pegou" é de quem opera a fila.

${tab(['valor no banco', 'rótulo na tela'], st.map((x) => ['`' + x.valor + '`', x.rotulo]))}

## Servidor

${tab(['módulo', 'exporta'], sv.map((x) => ['`' + x.modulo + '`',
  x.exporta.map((e) => '`' + e + '`').join(', ')]))}

## Storage

Fora destes caminhos, nada é lido nem escrito.

${stg.map((x) => '- `' + x + '`').join(NL)}

## Listas de referência

Servidas pelo Hosting em \`/assets/dados/\`, com \`max-age=3600\`.

${tab(['arquivo', 'registros', 'fonte'], ls.map((x) => [
  '`' + x.arquivo + '`', String(x.registros), x.fonte.slice(0, 70)]))}
`;

fs.writeFileSync(path.join(RAIZ, 'ESPECIFICACAO.md'), doc, 'utf8');
process.stdout.write('ESPECIFICACAO.md: ' + t.length + ' telas, '
  + (c.rede.length + c.restrita.length) + ' colecoes, ' + st.length + ' status, '
  + sv.length + ' modulos de servidor, ' + ls.length + ' listas' + NL);
