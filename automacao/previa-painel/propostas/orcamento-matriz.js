/* orcamento-matriz.js: proposta G, "Matriz", para a visualização do
   orçamento na abertura pública da rede (prévia local, 05/10/2026).

   Uma tabela viva com cores de intensidade, na estética de um relatório
   financeiro: linhas = os quatro temas, as seis instituições do Comitê
   Gestor (sob um cabeçalho de grupo com o subtotal) e o Total da Rede;
   colunas = os exercícios e o Total. Cada célula traz o valor compacto
   (o exato no title), um fundo em cinco degraus do verde da rede (escala
   da matriz inteira, de quase branco a verde fechado) e uma barra fina
   proporcional ao maior valor da coluna. A primeira coluna leva o nome
   (botão que expande a linha) e uma curva miniatura pelos exercícios.
     - Grupo de botões (aria-pressed) troca a rubrica: Total, Bolsas,
       Missões, Manutenção, Ações institucionais; a matriz redesenha.
     - O cabeçalho de cada coluna ordena as linhas dentro do grupo
       (aria-sort): decrescente, crescente, ordem original.
     - Um tema expande as rubricas por exercício e os programas por
       instituição (o nome do PPG abre a caixa dele); uma instituição do
       Comitê expande as rubricas por exercício.
   Acima: número-herói e composição por rubrica. Abaixo: bolsas por
   modalidade. Tudo vem de `publico/resumo` (r); nada é lido de coleção.
   SVG e CSS, sem biblioteca. Registrada em
   window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento.matriz; entra por
   ?orcamento=matriz. Em produção nada disto é carregado. */
(function () {
  'use strict';
  window.CGT_ABERTURA_VARIANTES_EXTRA = window.CGT_ABERTURA_VARIANTES_EXTRA || {};
  window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento = window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento || {};

  /** As rubricas na ordem do relatório (custeio antes das bolsas). */
  const ORDEM = ['missoes_trabalho', 'acoes_institucionais', 'manutencao_projetos', 'bolsas'];
  const NOME = {
    missoes_trabalho: 'Missões de trabalho',
    acoes_institucionais: 'Ações institucionais',
    manutencao_projetos: 'Manutenção de projetos',
    bolsas: 'Bolsas',
  };
  /** As métricas da matriz: o Total e cada rubrica, no rótulo do botão. */
  const METRICAS = [
    { chave: 'Total', rotulo: 'Total' },
    { chave: 'bolsas', rotulo: 'Bolsas' },
    { chave: 'missoes_trabalho', rotulo: 'Missões' },
    { chave: 'manutencao_projetos', rotulo: 'Manutenção' },
    { chave: 'acoes_institucionais', rotulo: 'Ações institucionais' },
  ];
  const CHEVRON = '<svg class="orc-chev" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">'
    + '<path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
  const SETAS = '<svg class="orc-setas" viewBox="0 0 10 16" width="10" height="16" aria-hidden="true" focusable="false">'
    + '<path class="orc-seta-cima" d="M5 2l3.5 4h-7z"></path><path class="orc-seta-baixo" d="M5 14l-3.5-4h7z"></path></svg>';

  /** "seis instituições", "quatro temas": a quantidade por extenso até dez. */
  const EXTENSO = ['zero', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
  function extenso(n, um, muitos) {
    const q = Number(n) || 0;
    return (q >= 0 && q <= 10 ? EXTENSO[q] : q.toLocaleString('pt-BR')) + ' ' + (q === 1 ? um : muitos);
  }

  /** Texto branco ou tinta sobre uma cor de fundo, pela luminância. */
  function textoSobre(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return '#ffffff';
    const n = parseInt(m[1], 16);
    const l = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
    return l > 0.6 ? '#1a1a1a' : '#ffffff';
  }
  /** A cor misturada com branco (p de 0 a 1): a versão para o tema escuro. */
  function clarear(hex, p) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return hex;
    const n = parseInt(m[1], 16);
    const f = function (c) { return Math.round(c + (255 - c) * p).toString(16).padStart(2, '0'); };
    return '#' + f((n >> 16) & 255) + f((n >> 8) & 255) + f(n & 255);
  }
  function idSeguro(s) { return String(s).replace(/[^A-Za-z0-9]+/g, '-'); }
  /** "No Brasil" vira "no Brasil": só a inicial baixa, para entrar no meio da frase. */
  function minuscula(s) { s = String(s || ''); return s.charAt(0).toLowerCase() + s.slice(1); }

  window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento['matriz'] = function (r, api, raiz) {
    const esc = api.esc, num = api.num, fmtMoeda = api.fmtMoeda, fmtCompacto = api.fmtCompacto;
    const fmtInt = api.fmtInt, plural = api.plural, linhaRubrica = api.linhaRubrica, corNota = api.corNota;
    const COR = api.COR_RUBRICA, SERIE = api.SERIE_COR;
    raiz.classList.add('orc-matriz');

    function pc(parte, todo) { return todo ? (num(parte) / num(todo)) * 100 : 0; }
    function fmtPct(x, casas) {
      return num(x).toLocaleString('pt-BR', { minimumFractionDigits: casas || 0, maximumFractionDigits: casas || 0 }) + '%';
    }
    /** "4,12 mi": o compacto sem o R$, para as células (a legenda diz que é em reais). */
    function semRs(v) { return fmtCompacto(v).replace('R$ ', ''); }
    function soma(lista) { return (lista || []).reduce(function (s, v) { return s + num(v); }, 0); }
    function somaColunas(series) {
      return anos.map(function (_, i) { return series.reduce(function (s, v) { return s + num((v || [])[i]); }, 0); });
    }
    /** Os valores de uma rubrica por exercício; zeros quando a linha não existe. */
    function valoresDe(rubricas, chave) {
      const l = linhaRubrica(rubricas, chave);
      return anos.map(function (_, i) { return l ? num((l.valores || [])[i]) : 0; });
    }
    /** Primeiro e último exercício com valor numa série; null quando toda zero. */
    function periodo(valores) {
      const com = anos.filter(function (_, i) { return num((valores || [])[i]) > 0; });
      return com.length ? { de: com[0], ate: com[com.length - 1] } : null;
    }
    function textoPeriodo(p) { return p ? (p.de === p.ate ? String(p.de) : p.de + ' a ' + p.ate) : ''; }
    function swatch(cor) { return '<span class="orc-sw" style="background:' + esc(cor) + '" aria-hidden="true"></span>'; }
    function metricaDe(chave) { return METRICAS.find(function (m) { return m.chave === chave; }) || METRICAS[0]; }
    function nomeMetrica(chave) { return chave === 'Total' ? 'todas as rubricas' : NOME[chave] || chave; }

    /* ---------- Os dados ---------- */
    const anos = r.anos || [];
    const primeiro = anos[0], ultimo = anos[anos.length - 1];
    const resumo = r.resumo || {};
    const total = num(resumo.total);
    const totalTemas = num(resumo.total_temas);
    const comite = r.comite || {};
    const totalComite = num(comite.total);
    const instituicoes = comite.instituicoes || [];
    const ies = (r.ies || []).slice().sort(function (a, b) { return num(a.ordem) - num(b.ordem); });
    const corIes = {}, infoIes = {};
    ies.forEach(function (i) { corIes[i.sigla] = i.cor || '#999999'; infoIes[i.sigla] = i; });
    const coordenadora = (ies.find(function (i) { return i.papel === 'coordenadora'; }) || {}).sigla || '';
    const temas = (r.temas || []).slice().sort(function (a, b) { return num(a.numero) - num(b.numero); });
    const ppgs = r.ppgs || [];
    const grupos = (((r.analises || {}).bolsas || {}).grupos) || [];
    function grupo(chave) { return grupos.find(function (g) { return g.chave === chave; }) || null; }
    const bolsasRede = grupo('rede');
    const bolsasComite = grupo('comite_gestor');
    const rubricas = ORDEM.map(function (k) {
      const l = linhaRubrica(resumo.rubricas, k);
      return { chave: k, nome: NOME[k], total: l ? num(l.total) : 0, cor: COR[k] };
    });

    /* As linhas da matriz: os temas e depois as instituições do Comitê. */
    const linhas = [];
    temas.forEach(function (t, i) {
      const numero = t.numero != null ? t.numero : i + 1;
      const doTema = ppgs.filter(function (p) { return Array.isArray(p.temas) && p.temas.indexOf(t.tema) !== -1; });
      const nIes = {};
      doTema.forEach(function (p) { nIes[p.ies] = true; });
      linhas.push({
        chave: 'tema-' + numero, grupo: 'temas', nome: t.tema, selo: String(numero),
        cor: SERIE[i % SERIE.length],
        meta: plural(doTema.length, 'programa', 'programas') + ' em ' + plural(Object.keys(nIes).length, 'instituição', 'instituições'),
        rubricas: t.rubricas || [], tema: t, ppgs: doTema, bolsas: grupo('tema-' + numero),
        presentes: ORDEM.filter(function (k) { return soma(valoresDe(t.rubricas, k)) > 0; }),
      });
    });
    instituicoes.forEach(function (inst) {
      const info = infoIes[inst.ies] || {};
      linhas.push({
        chave: 'ies-' + idSeguro(inst.ies), grupo: 'comite', nome: inst.ies, selo: '',
        cor: corIes[inst.ies] || '#999999',
        meta: (inst.papel || 'associada') + (info.ppgs ? ' · ' + plural(info.ppgs, 'programa na Rede', 'programas na Rede') : ''),
        rubricas: inst.rubricas || [], inst: inst,
        presentes: ORDEM.filter(function (k) { return soma(valoresDe(inst.rubricas, k)) > 0; }),
      });
    });

    /* O custeio e as bolsas do Comitê: para a leitura em texto. */
    const custeioComite = somaColunas(instituicoes.map(function (inst) {
      return somaColunas([valoresDe(inst.rubricas, 'missoes_trabalho'), valoresDe(inst.rubricas, 'acoes_institucionais')]);
    }));
    const bolsasComitePorAno = somaColunas(instituicoes.map(function (inst) { return valoresDe(inst.rubricas, 'bolsas'); }));
    const quemTemBolsaCG = instituicoes.filter(function (inst) { return soma(valoresDe(inst.rubricas, 'bolsas')) > 0; }).map(function (i) { return i.ies; });

    /* ---------- O estado da matriz ---------- */
    const estado = { metrica: 'Total', ordem: { col: null, dir: 'desc' }, abertos: {} };

    /** Tudo o que a matriz precisa para uma métrica: valores, subtotais e máximos. */
    function calcular(metrica) {
      const dados = linhas.map(function (l) {
        const v = valoresDe(l.rubricas, metrica);
        return { linha: l, valores: v, total: soma(v) };
      });
      const porGrupo = {
        temas: dados.filter(function (d) { return d.linha.grupo === 'temas'; }),
        comite: dados.filter(function (d) { return d.linha.grupo === 'comite'; }),
      };
      const subtotal = {};
      ['temas', 'comite'].forEach(function (g) {
        const vs = somaColunas(porGrupo[g].map(function (d) { return d.valores; }));
        subtotal[g] = { valores: vs, total: soma(vs) };
      });
      const totalAno = somaColunas([subtotal.temas.valores, subtotal.comite.valores]);
      const maxCol = anos.map(function (_, i) { return Math.max.apply(null, dados.map(function (d) { return d.valores[i]; }).concat([0])); });
      return {
        metrica: metrica, dados: dados, porGrupo: porGrupo, subtotal: subtotal,
        totalAno: totalAno, totalGeral: soma(totalAno),
        maxCol: maxCol,
        maxTotal: Math.max.apply(null, dados.map(function (d) { return d.total; }).concat([0])),
        maxCel: Math.max.apply(null, maxCol.concat([0])),
      };
    }
    /** O degrau de cor (1 a 5) de um valor na escala da matriz inteira; 0 para zero. */
    function degrau(v, maxCel) {
      if (!(v > 0) || !(maxCel > 0)) return 0;
      const q = v / maxCel;
      return q <= 0.2 ? 1 : q <= 0.4 ? 2 : q <= 0.6 ? 3 : q <= 0.8 ? 4 : 5;
    }
    function ordenar(lista) {
      const o = estado.ordem;
      if (!o.col) return lista.slice();
      const dir = o.dir === 'asc' ? 1 : -1;
      return lista.slice().sort(function (a, b) {
        if (o.col === 'nome') return a.linha.nome.localeCompare(b.linha.nome, 'pt-BR') * dir;
        const va = o.col === 'total' ? a.total : a.valores[Number(o.col)];
        const vb = o.col === 'total' ? b.total : b.valores[Number(o.col)];
        if (va === vb) return linhas.indexOf(a.linha) - linhas.indexOf(b.linha);
        return (va - vb) * dir;
      });
    }

    /* ---------- Peças ---------- */
    /** A curva miniatura da linha pelos exercícios, na escala da própria linha. */
    function sparkline(valores, cor, rotulo) {
      const W = 64, H = 24, px = 3, py = 4;
      const n = valores.length;
      const max = Math.max.apply(null, valores.concat([1]));
      const pts = valores.map(function (v, i) {
        const x = px + (n > 1 ? (i * (W - 2 * px)) / (n - 1) : 0);
        const y = H - py - (num(v) / max) * (H - 2 * py);
        return [x, y];
      });
      if (!n) return '';
      const linha = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join('');
      const area = linha + 'L' + pts[n - 1][0].toFixed(1) + ',' + (H - py) + 'L' + pts[0][0].toFixed(1) + ',' + (H - py) + 'Z';
      const fim = pts[n - 1];
      return '<svg class="orc-spark" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(rotulo) + '"'
        + ' style="--cor:' + esc(cor) + ';--cor-escuro:' + esc(clarear(cor, 0.45)) + '">'
        + '<path class="orc-spark-area" d="' + area + '"></path>'
        + '<path class="orc-spark-linha" d="' + linha + '"></path>'
        + '<circle class="orc-spark-ponto" cx="' + fim[0].toFixed(1) + '" cy="' + fim[1].toFixed(1) + '" r="3"></circle>'
        + '</svg>';
    }
    /** Uma célula de valor: compacto no texto, exato no title, calor e barra. */
    function celula(v, maxColuna, titulo, o) {
      o = o || {};
      const z = !(v > 0);
      const cls = ['orc-cel'];
      if (o.calor) cls.push('orc-n' + degrau(v, o.maxCel));
      if (o.total) cls.push('orc-cel-total');
      if (o.forte) cls.push('orc-cel-forte');
      if (o.sub) cls.push('orc-cel-sub');
      if (z) cls.push('orc-cel-zero');
      const larg = maxColuna > 0 ? Math.max(0, Math.min(100, (num(v) / maxColuna) * 100)) : 0;
      return '<td class="' + cls.join(' ') + '" title="' + esc(titulo) + '">'
        + '<span class="orc-val">' + (z ? '0' : esc(semRs(v))) + '</span>'
        + (o.barra && !z ? '<span class="orc-barra" aria-hidden="true"><i style="width:' + larg.toFixed(1) + '%"></i></span>' : '')
        + (o.extra || '')
        + '</td>';
    }
    function detalhesIds(l) {
      const ids = l.presentes.map(function (_, j) { return 'orc-det-' + l.chave + '-' + j; });
      if (l.grupo === 'temas') ids.push('orc-det-' + l.chave + '-ppgs');
      return ids;
    }

    /** Os programas de um tema, por instituição: o nome do PPG abre a caixa dele. */
    function painelTema(l) {
      const t = l.tema;
      const g = l.bolsas;
      const porIes = {};
      l.ppgs.forEach(function (p) { (porIes[p.ies] = porIes[p.ies] || []).push(p); });
      const siglas = Object.keys(porIes).sort(function (a, b) {
        return num((infoIes[a] || { ordem: 99 }).ordem) - num((infoIes[b] || { ordem: 99 }).ordem);
      });
      const ficha = '<dl class="orc-ficha">'
        + (t.coordenador ? '<div><dt>Coordenação</dt><dd>' + esc(t.coordenador) + '</dd></div>' : '')
        + (Array.isArray(t.ies_participantes) && t.ies_participantes.length
          ? '<div><dt>Instituições</dt><dd>' + esc(t.ies_participantes.join(', ')) + '</dd></div>' : '')
        + (g ? '<div><dt>Bolsas</dt><dd>' + esc(plural(g.cotas, 'cota', 'cotas') + ', ' + fmtCompacto(g.valor)
          + ((g.modalidades || []).length ? ': ' + g.modalidades.map(function (m) { return fmtInt(m.cotas) + ' ' + minuscula(m.nome); }).join(', ') : '')
          + ((g.destinos || []).length ? '; ' + g.destinos.map(function (d) { return fmtInt(d.cotas) + ' ' + minuscula(d.nome); }).join(' e ') : '')
          + '.') + '</dd></div>' : '')
        + '</dl>';
      const grade = '<div class="orc-ies-grade">' + siglas.map(function (sg) {
        const lista = porIes[sg];
        const cor = corIes[sg] || '#999999';
        return '<div class="orc-ies">'
          + '<div class="orc-ies-cab"><span class="orc-ponto" style="--cor:' + esc(cor) + ';--cor-escuro:' + esc(clarear(cor, 0.45)) + '" aria-hidden="true"></span>'
          + '<b>' + esc(sg) + '</b>' + (sg === coordenadora ? '<i>coordenadora</i>' : '') + '<span>' + esc(plural(lista.length, 'PPG', 'PPGs')) + '</span></div>'
          + '<ul class="orc-ppgs">' + lista.map(function (p) {
            const idx = ppgs.indexOf(p);
            const nc = corNota(p.nota);
            const selo = '<span class="orc-nota" style="background:' + esc(nc.bg) + ';color:' + esc(nc.text) + '" aria-hidden="true">' + esc(p.nota || '?') + '</span>';
            const rotulo = p.ppg + (p.nota ? ', nota ' + p.nota : '') + ', ' + sg + '. Abre o orçamento do programa.';
            return '<li>' + (p.orcamento && idx >= 0
              ? '<button type="button" class="orc-ppg-btn" data-acao="ppg" data-ppg="' + idx + '" aria-haspopup="dialog" aria-label="' + esc(rotulo) + '">'
                + selo + '<span class="orc-ppg-nome">' + esc(p.ppg) + '</span></button>'
              : '<span class="orc-ppg-btn orc-ppg-texto">' + selo + '<span class="orc-ppg-nome">' + esc(p.ppg) + '</span></span>')
              + '</li>';
          }).join('') + '</ul></div>';
      }).join('') + '</div>';
      const nota = (r.ppgs_orcamento && r.ppgs_orcamento.nota)
        ? '<p class="orc-nota-rodape">' + esc(r.ppgs_orcamento.nota) + '</p>' : '';
      return '<div class="orc-painel-cab"><span class="orc-selo" style="background:' + esc(l.cor) + ';color:' + esc(textoSobre(l.cor)) + '" aria-hidden="true">' + esc(l.selo) + '</span>'
        + '<span class="orc-painel-titulo">Programas do tema ' + esc(l.selo) + ', por instituição</span>'
        + '<span class="orc-painel-meta">' + esc(l.meta) + '. O nome do programa abre o orçamento dele.</span></div>'
        + ficha + grade + nota;
    }

    /** As linhas de detalhe de uma linha: as rubricas por exercício e, num tema, os programas. */
    function detalhesHtml(l, aberto) {
      const h = aberto ? '' : ' hidden';
      let s = l.presentes.map(function (k, j) {
        const v = valoresDe(l.rubricas, k);
        return '<tr class="orc-sub" id="orc-det-' + l.chave + '-' + j + '"' + h + '>'
          + '<th scope="row" class="orc-cab-linha orc-sub-cab">' + swatch(COR[k]) + '<span>' + esc(NOME[k]) + '</span></th>'
          + anos.map(function (a, i) {
            return celula(v[i], 0, a + ' · ' + l.nome + ', ' + NOME[k] + ': ' + fmtMoeda(v[i]), { sub: true });
          }).join('')
          + celula(soma(v), 0, 'Total ' + primeiro + ' a ' + ultimo + ' · ' + l.nome + ', ' + NOME[k] + ': ' + fmtMoeda(soma(v)), { sub: true, total: true })
          + '</tr>';
      }).join('');
      if (l.grupo === 'temas') {
        s += '<tr class="orc-painel" id="orc-det-' + l.chave + '-ppgs"' + h + '>'
          + '<td colspan="' + (anos.length + 2) + '"><div class="orc-painel-int">' + painelTema(l) + '</div></td></tr>';
      }
      return s;
    }

    /** Uma linha da matriz (tema ou instituição) com as linhas de detalhe. */
    function linhaHtml(d, c) {
      const l = d.linha;
      const aberto = estado.abertos[l.chave] === true;
      const vazia = !(d.total > 0);
      const rotuloSpark = 'Curva de ' + primeiro + ' a ' + ultimo + ': ' + anos.map(function (a, i) {
        return a + ' ' + (d.valores[i] > 0 ? semRs(d.valores[i]) : '0');
      }).join(', ');
      const marca = l.grupo === 'temas'
        ? '<span class="orc-selo" style="background:' + esc(l.cor) + ';color:' + esc(textoSobre(l.cor)) + '" aria-hidden="true">' + esc(l.selo) + '</span>'
        : '<span class="orc-ponto" style="--cor:' + esc(l.cor) + ';--cor-escuro:' + esc(clarear(l.cor, 0.45)) + '" aria-hidden="true"></span>';
      const cab = '<th scope="row" class="orc-cab-linha"><div class="orc-cab-int">'
        + '<button type="button" class="orc-nome" data-acao="expandir" data-chave="' + l.chave + '" aria-expanded="' + (aberto ? 'true' : 'false') + '" aria-controls="' + detalhesIds(l).join(' ') + '">'
        + marca
        + '<span class="orc-nome-txt"><span class="orc-nome-principal">' + esc(l.nome) + '</span><span class="orc-nome-meta">' + esc(l.meta) + '</span></span>'
        + CHEVRON + '</button>'
        + sparkline(d.valores, l.cor, rotuloSpark)
        + '</div></th>';
      const cels = anos.map(function (a, i) {
        return celula(d.valores[i], c.maxCol[i], a + ' · ' + l.nome + ': ' + fmtMoeda(d.valores[i]), { calor: true, barra: true, maxCel: c.maxCel });
      }).join('')
        + celula(d.total, c.maxTotal, 'Total ' + primeiro + ' a ' + ultimo + ' · ' + l.nome + ': ' + fmtMoeda(d.total), { total: true, barra: true });
      return '<tr class="orc-linha' + (vazia ? ' orc-linha-vazia' : '') + '" data-chave="' + l.chave + '">' + cab + cels + '</tr>' + detalhesHtml(l, aberto);
    }

    /** Um grupo (tbody): a linha de cabeçalho com o subtotal e as linhas ordenadas. */
    function grupoHtml(g, c, titulo, meta) {
      const st = c.subtotal[g];
      return '<tbody class="orc-grupo" data-grupo="' + g + '">'
        + '<tr class="orc-grupo-linha"><th scope="row" class="orc-cab-linha"><span class="orc-grupo-nome">' + esc(titulo) + '</span><span class="orc-grupo-meta">' + esc(meta) + '</span></th>'
        + anos.map(function (a, i) {
          return celula(st.valores[i], 0, a + ' · ' + titulo + ': ' + fmtMoeda(st.valores[i]), { forte: true });
        }).join('')
        + celula(st.total, 0, 'Total ' + primeiro + ' a ' + ultimo + ' · ' + titulo + ': ' + fmtMoeda(st.total), {
          forte: true, total: true,
          extra: c.totalGeral > 0 ? '<small class="orc-parte">' + esc(fmtPct(pc(st.total, c.totalGeral))) + '</small>' : '',
        })
        + '</tr>'
        + ordenar(c.porGrupo[g]).map(function (d) { return linhaHtml(d, c); }).join('')
        + '</tbody>';
    }
    function rodapeHtml(c) {
      return '<tfoot><tr class="orc-total-linha"><th scope="row" class="orc-cab-linha"><span class="orc-grupo-nome">Total da Rede</span><span class="orc-grupo-meta">' + esc(nomeMetrica(c.metrica)) + '</span></th>'
        + anos.map(function (a, i) {
          return celula(c.totalAno[i], 0, a + ' · Total da Rede: ' + fmtMoeda(c.totalAno[i]), { forte: true });
        }).join('')
        + celula(c.totalGeral, 0, 'Total ' + primeiro + ' a ' + ultimo + ' · Total da Rede: ' + fmtMoeda(c.totalGeral), { forte: true, total: true })
        + '</tr></tfoot>';
    }
    function cabecalhoHtml() {
      function th(col, rotulo, sub, classe) {
        return '<th scope="col" class="' + classe + '" aria-sort="none" data-col="' + col + '">'
          + '<button type="button" class="orc-ordenar" data-acao="ordenar" data-col="' + col + '">'
          + '<span class="orc-th-txt">' + esc(rotulo) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' + SETAS + '</button></th>';
      }
      return '<thead><tr>'
        + th('nome', 'Destino', 'temas e Comitê Gestor', 'orc-cab-linha orc-th-nome')
        + anos.map(function (a, i) { return th(String(i), String(a), '', 'orc-th-num'); }).join('')
        + th('total', 'Total', primeiro + ' a ' + ultimo, 'orc-th-num orc-th-total')
        + '</tr></thead>';
    }
    /** A legenda dos degraus de cor, nos limites da métrica atual, e da barra. */
    function legendaCalor(c) {
      const m = c.maxCel;
      const passos = [1, 2, 3, 4, 5].map(function (n) { return { n: n, de: (m * (n - 1)) / 5, ate: (m * n) / 5 }; });
      return '<span class="orc-leg-rotulo">Cor da célula</span>'
        + '<span class="orc-leg-passo"><i class="orc-n0" aria-hidden="true"></i>0</span>'
        + passos.map(function (p) {
          return '<span class="orc-leg-passo"><i class="orc-n' + p.n + '" aria-hidden="true"></i>'
            + esc(p.n === 5 ? 'acima de ' + semRs(p.de) : 'até ' + semRs(p.ate)) + '</span>';
        }).join('')
        + '<span class="orc-leg-sep" aria-hidden="true"></span>'
        + '<span class="orc-leg-rotulo">Barra</span><span class="orc-leg-txt">parte do maior valor da coluna</span>';
    }
    /** A leitura em texto da matriz para a métrica atual. */
    function leitura(c) {
      const st = c.subtotal;
      const iMax = c.totalAno.indexOf(Math.max.apply(null, c.totalAno.concat([0])));
      const maior = c.dados.slice().sort(function (a, b) { return b.total - a.total; })[0];
      const semValor = c.dados.filter(function (d) { return !(d.total > 0); }).length;
      let s;
      if (c.metrica === 'Total') {
        const pTemas = periodo(st.temas.valores);
        const pCusteio = periodo(custeioComite), pBolsasCG = periodo(bolsasComitePorAno);
        s = 'Os ' + extenso(temas.length, 'tema', 'temas') + ' de pesquisa recebem ' + fmtCompacto(st.temas.total)
          + ' (' + fmtPct(pc(st.temas.total, c.totalGeral)) + ')' + (pTemas ? ', de ' + textoPeriodo(pTemas) : '')
          + '; o Comitê Gestor, ' + fmtCompacto(st.comite.total) + ' (' + fmtPct(pc(st.comite.total, c.totalGeral)) + ')'
          + ': custeio das ' + extenso(instituicoes.length, 'instituição', 'instituições') + (pCusteio ? ' de ' + textoPeriodo(pCusteio) : '')
          + (quemTemBolsaCG.length ? ' e bolsas, só da ' + quemTemBolsaCG.join(' e da ') + (pBolsasCG ? ', de ' + textoPeriodo(pBolsasCG) : '') : '') + '.';
      } else {
        s = NOME[c.metrica] + ': ' + fmtCompacto(c.totalGeral) + ', ' + fmtPct(pc(c.totalGeral, total)) + ' do orçamento. '
          + 'Temas ' + fmtCompacto(st.temas.total) + (c.totalGeral > 0 ? ' (' + fmtPct(pc(st.temas.total, c.totalGeral)) + ')' : '')
          + ' e Comitê Gestor ' + (st.comite.total > 0 ? fmtCompacto(st.comite.total) + ' (' + fmtPct(pc(st.comite.total, c.totalGeral)) + ')' : 'sem valor') + '.';
      }
      if (iMax >= 0 && c.totalAno[iMax] > 0) {
        s += ' O exercício de maior valor é ' + anos[iMax] + ' (' + fmtCompacto(c.totalAno[iMax]) + ')';
        const soComite = anos.filter(function (_, i) { return !(st.temas.valores[i] > 0) && st.comite.valores[i] > 0; });
        if (soComite.length) {
          s += '; em ' + soComite.join(' e ') + ' só o Comitê Gestor tem valor (' + soComite.map(function (a) { return fmtCompacto(c.totalAno[anos.indexOf(a)]); }).join(' e ') + ')';
        }
        s += '.';
      }
      if (maior && maior.total > 0) s += ' A maior linha é ' + maior.linha.nome + ', ' + fmtCompacto(maior.total) + '.';
      if (semValor) s += ' ' + plural(semValor, 'linha não tem', 'linhas não têm') + ' valor nesta rubrica.';
      return s;
    }

    /* ---------- 1. Herói e composição ---------- */
    const heroTxt = fmtCompacto(total);
    const heroMi = / mi$/.test(heroTxt);
    const heroNum = heroTxt.replace(/^R\$ /, '').replace(/ mi$/, '');
    const descFaixa = 'Composição do orçamento por rubrica: ' + rubricas.map(function (x) {
      return x.nome + ', ' + fmtCompacto(x.total) + ' (' + fmtPct(pc(x.total, total)) + ')';
    }).join('; ') + '.';
    const heroi = '<section class="orc-heroi" aria-label="Total do orçamento e composição por rubrica">'
      + '<div class="orc-heroi-esq">'
      + '<p class="orc-rotulo">Orçamento aprovado da Rede</p>'
      + '<p class="orc-heroi-num"><span class="orc-heroi-moeda">R$</span>' + esc(heroNum) + (heroMi ? '<span class="orc-heroi-unid">mi</span>' : '') + '</p>'
      + '<p class="orc-heroi-exato">' + esc(fmtMoeda(total)) + ' <span>para ' + esc(primeiro + ' a ' + ultimo) + '</span></p>'
      + '<dl class="orc-fatos">'
      + '<div><dt>Temas de pesquisa</dt><dd>' + esc(fmtPct(pc(totalTemas, total))) + '<small>' + esc(fmtCompacto(totalTemas)) + '</small></dd></div>'
      + '<div><dt>Comitê Gestor</dt><dd>' + esc(fmtPct(pc(totalComite, total))) + '<small>' + esc(fmtCompacto(totalComite)) + '</small></dd></div>'
      + '<div><dt>Programas</dt><dd>' + esc(fmtInt(ppgs.length)) + '<small>em ' + esc(extenso(ies.length, 'instituição', 'instituições')) + '</small></dd></div>'
      + (bolsasRede ? '<div><dt>Cotas de bolsa</dt><dd>' + esc(fmtInt(bolsasRede.cotas)) + '<small>' + esc(fmtCompacto(bolsasRede.valor)) + '</small></dd></div>' : '')
      + '</dl>'
      + '</div>'
      + '<div class="orc-faixa">'
      + '<p class="orc-rotulo">Composição por rubrica</p>'
      + '<div class="orc-faixa-barra" role="img" aria-label="' + esc(descFaixa) + '">'
      + rubricas.map(function (x) {
        return '<span class="orc-seg" style="flex-basis:' + pc(x.total, total).toFixed(2) + '%;background:' + esc(x.cor) + '" title="' + esc(x.nome + ': ' + fmtMoeda(x.total)) + '"></span>';
      }).join('')
      + '</div>'
      + '<ul class="orc-faixa-legenda" aria-label="Rubricas">' + rubricas.map(function (x) {
        return '<li>' + swatch(x.cor) + '<span class="orc-leg-nome">' + esc(x.nome) + '</span>'
          + '<span class="orc-leg-val" title="' + esc(fmtMoeda(x.total)) + '">' + esc(fmtCompacto(x.total)) + '</span>'
          + '<span class="orc-leg-pct">' + esc(fmtPct(pc(x.total, total))) + '</span></li>';
      }).join('') + '</ul>'
      + '</div>'
      + '</section>';

    /* ---------- 2. A matriz ---------- */
    const botoes = METRICAS.map(function (m) {
      return '<button type="button" class="orc-metrica" data-acao="metrica" data-metrica="' + m.chave + '" aria-pressed="' + (m.chave === estado.metrica ? 'true' : 'false') + '">'
        + (COR[m.chave] ? swatch(COR[m.chave]) : '<span class="orc-sw orc-sw-tinta" aria-hidden="true"></span>') + esc(m.rotulo) + '</button>';
    }).join('');
    const matriz = '<section class="orc-bloco" aria-labelledby="orc-matriz-titulo">'
      + '<div class="orc-ferramentas">'
      + '<div class="orc-ferr-txt"><h3 class="orc-titulo" id="orc-matriz-titulo">Matriz por destino e exercício</h3>'
      + '<p class="orc-sub">Temas de pesquisa e instituições do Comitê Gestor nas linhas, exercícios nas colunas. '
      + 'Valores em reais (mi = milhões, mil = milhares); o valor exato aparece ao passar o mouse. '
      + 'Clique num nome para abrir os detalhes e num cabeçalho de coluna para ordenar.</p></div>'
      + '<div class="orc-botoes" role="group" aria-label="Rubrica mostrada na matriz">' + botoes + '</div>'
      + '</div>'
      + '<div class="orc-rolagem" role="region" aria-label="Matriz do orçamento; em tela estreita rola na horizontal">'
      + '<table class="orc-tabela"><caption class="orc-sr">Orçamento da Rede por destino (temas de pesquisa e instituições do Comitê Gestor) e por exercício, em reais. '
      + 'A cor de fundo de cada célula segue a escala da legenda abaixo da tabela; os botões acima trocam a rubrica mostrada.</caption>'
      + cabecalhoHtml()
      + '</table></div>'
      + '<div class="orc-legenda-calor" id="orc-legenda-calor"></div>'
      + '<p class="orc-leitura" id="orc-leitura" aria-live="polite"></p>'
      + '</section>';

    /* ---------- 3. Bolsas por modalidade ---------- */
    let bolsas = '';
    if (bolsasRede) {
      const mods = (bolsasRede.modalidades || []).slice().sort(function (a, b) { return num(b.cotas) - num(a.cotas); });
      const maxCotas = Math.max.apply(null, mods.map(function (m) { return num(m.cotas); }).concat([1]));
      const destinos = (bolsasRede.destinos || []).map(function (d) { return fmtInt(d.cotas) + ' ' + minuscula(d.nome); }).join(' e ');
      const pb = periodo(somaColunas(linhas.map(function (l) { return valoresDe(l.rubricas, 'bolsas'); })));
      bolsas = '<section class="orc-bloco orc-bolsas" aria-labelledby="orc-bolsas-titulo">'
        + '<div class="orc-ferramentas"><div class="orc-ferr-txt"><h3 class="orc-titulo" id="orc-bolsas-titulo">Bolsas por modalidade</h3>'
        + '<p class="orc-sub">' + esc(plural(bolsasRede.cotas, 'cota', 'cotas') + (pb ? ' de ' + textoPeriodo(pb) : '') + ', ' + fmtCompacto(bolsasRede.valor)
          + (destinos ? ': ' + destinos : '')
          + (bolsasComite ? '. ' + plural(bolsasComite.cotas, 'cota', 'cotas') + ' (' + fmtCompacto(bolsasComite.valor) + ') ' + (bolsasComite.cotas === 1 ? 'é' : 'são') + ' do Comitê Gestor'
            + (quemTemBolsaCG.length ? ', só da ' + quemTemBolsaCG.join(' e da ') : '') : '')
          + '; o restante, dos temas.') + '</p></div></div>'
        + '<ul class="orc-modalidades">' + mods.map(function (m) {
          return '<li class="orc-mod" title="' + esc(m.nome + ': ' + plural(m.cotas, 'cota', 'cotas') + ', ' + fmtMoeda(m.valor)) + '">'
            + '<span class="orc-mod-cotas">' + esc(fmtInt(m.cotas)) + '<small>' + esc(num(m.cotas) === 1 ? 'cota' : 'cotas') + '</small></span>'
            + '<span class="orc-mod-nome">' + esc(m.nome) + '</span>'
            + '<span class="orc-mod-val">' + esc(fmtCompacto(m.valor) + ' · ' + fmtPct(pc(m.cotas, bolsasRede.cotas)) + ' das cotas') + '</span>'
            + '<span class="orc-mod-trilho" aria-hidden="true"><i style="width:' + pc(m.cotas, maxCotas).toFixed(1) + '%"></i></span>'
            + '</li>';
        }).join('') + '</ul>'
        + '</section>';
    }

    /* ---------- Monta ---------- */
    const fonte = 'Proposta aprovada da Rede no Edital CAPES-Global.edu'
      + (r.fonte ? ' (' + r.fonte + ')' : '') + '. Os temas somados ao Comitê Gestor, em reais.';
    raiz.innerHTML = '<header class="orc-cab"><h2 class="orc-rotulo">Orçamento da Rede</h2>'
      + '<p class="orc-sub">A proposta aprovada numa matriz: quanto vai a cada tema de pesquisa e a cada instituição do Comitê Gestor, exercício a exercício, de ' + esc(primeiro + ' a ' + ultimo) + '.</p></header>'
      + heroi + matriz + bolsas
      + '<footer class="orc-fonte">' + esc(fonte) + '</footer>';

    const tabela = raiz.querySelector('.orc-tabela');
    const rolagem = raiz.querySelector('.orc-rolagem');

    /** Redesenha os grupos e o rodapé para a métrica e a ordem atuais; o cabeçalho e os botões ficam. */
    function render() {
      const c = calcular(estado.metrica);
      tabela.querySelectorAll('tbody, tfoot').forEach(function (n) { n.remove(); });
      tabela.insertAdjacentHTML('beforeend',
        grupoHtml('temas', c, 'Temas de pesquisa', extenso(temas.length, 'tema', 'temas') + ' · ' + plural(ppgs.length, 'programa', 'programas'))
        + grupoHtml('comite', c, 'Comitê Gestor', extenso(instituicoes.length, 'instituição', 'instituições'))
        + rodapeHtml(c));
      tabela.querySelectorAll('thead th[data-col]').forEach(function (th) {
        const ativo = th.getAttribute('data-col') === estado.ordem.col;
        th.setAttribute('aria-sort', ativo ? (estado.ordem.dir === 'asc' ? 'ascending' : 'descending') : 'none');
      });
      raiz.querySelectorAll('.orc-metrica').forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-metrica') === estado.metrica ? 'true' : 'false');
      });
      raiz.querySelector('#orc-legenda-calor').innerHTML = legendaCalor(c);
      raiz.querySelector('#orc-leitura').textContent = leitura(c);
    }
    render();

    /* ---------- Liga ---------- */
    raiz.addEventListener('click', function (ev) {
      const b = ev.target.closest('button[data-acao]');
      if (!b || !raiz.contains(b)) return;
      const acao = b.getAttribute('data-acao');
      if (acao === 'metrica') {
        const m = b.getAttribute('data-metrica');
        if (m === estado.metrica) return;
        estado.metrica = metricaDe(m).chave;
        render();
      } else if (acao === 'ordenar') {
        const col = b.getAttribute('data-col');
        const o = estado.ordem;
        // decrescente, crescente, e de volta à ordem original (o nome vai de A a Z primeiro)
        if (o.col !== col) { o.col = col; o.dir = col === 'nome' ? 'asc' : 'desc'; }
        else if (o.dir === (col === 'nome' ? 'asc' : 'desc')) { o.dir = col === 'nome' ? 'desc' : 'asc'; }
        else { o.col = null; o.dir = 'desc'; }
        render();
      } else if (acao === 'expandir') {
        const chave = b.getAttribute('data-chave');
        const aberto = b.getAttribute('aria-expanded') === 'true';
        estado.abertos[chave] = !aberto;
        b.setAttribute('aria-expanded', aberto ? 'false' : 'true');
        (b.getAttribute('aria-controls') || '').split(' ').forEach(function (id) {
          const alvo = id && document.getElementById(id);
          if (alvo) alvo.hidden = aberto;
        });
      } else if (acao === 'ppg') {
        const p = ppgs[Number(b.getAttribute('data-ppg'))];
        if (p) api.abrirPopupPpg(r, p, b);
      }
    });

    /* A largura visível do bloco que rola: o painel dos programas (uma célula
       da largura da tabela) fica fixo nela, e o bloco só entra no Tab quando
       de fato rola. */
    function medir() {
      const w = Math.floor(rolagem.clientWidth || 0);
      if (w) rolagem.style.setProperty('--orc-vw', w + 'px');
      const rola = rolagem.scrollWidth > rolagem.clientWidth + 1;
      if (rola) rolagem.setAttribute('tabindex', '0'); else rolagem.removeAttribute('tabindex');
      rolagem.classList.toggle('orc-rola', rola);
    }
    medir();
    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(function () { medir(); }).observe(rolagem);
    } else {
      window.addEventListener('resize', medir);
    }
  };
})();
