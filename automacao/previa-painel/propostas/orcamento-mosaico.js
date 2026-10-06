/* ======================================================================
   orcamento-mosaico.js: proposta C, "Mosaico de programas", para a
   apresentacao do orcamento na abertura publica da rede (pedido do
   cliente em 05/10/2026). So a previa local carrega este arquivo.

   O que desenha, num conteiner so, no lugar dos cartoes de KPI:

   1. o total da Rede e o periodo, a composicao por rubrica, a divisao
      temas x Comite Gestor e uma barra fina por exercicio (2026 a 2030);
   2. o MOSAICO: um treemap (algoritmo squarified, implementado aqui) dos
      PPGs com area proporcional ao orcamento de 4 anos de cada um,
      agrupados em quatro regioes, uma por tema (cor por SERIE_COR), e o
      Comite Gestor como bloco a parte, proporcional ao total dele e
      subdividido por instituicao (cor de r.ies[].cor). Cada PPG e um
      <button> que abre a caixa do orcamento do programa;
   3. as tabelas: ano a ano (temas, Comite Gestor, Rede) e o Comite Gestor
      por instituicao com as rubricas, mais as bolsas por modalidade.

   Registro em window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento.mosaico; a
   abertura chama a funcao uma vez com (r, api, raiz) e escolhe por
   ?orcamento=mosaico. Em tela estreita o mosaico reflui numa coluna, com
   cada regiao mais alta; a geometria e recalculada quando a largura muda.
   Sem biblioteca: HTML posicionado para o mosaico, SVG em linha para a
   barra de exercicios.
   ====================================================================== */
(function () {
  'use strict';

  window.CGT_ABERTURA_VARIANTES_EXTRA = window.CGT_ABERTURA_VARIANTES_EXTRA || {};
  window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento = window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento || {};

  /* Medidas do mosaico, em px: altura do cabecalho de cada regiao, folga
     lateral e de baixo do corpo, intervalo entre regioes, e a largura
     abaixo da qual o mosaico vira uma coluna. */
  const CAB = 34, DOBRA = 3, FUNDO = 6, VAO = 10, ESTREITO = 720;
  /* Na coluna, quantos px de altura o mosaico inteiro ocupa (a area de
     cada regiao continua proporcional ao valor). */
  const ALTURA_COLUNA = 2200;
  /* Largura estimada de um caractere, em em, para decidir se o nome do
     tema cabe numa linha do cabecalho (Inter, negrito). */
  const EM_POR_CHAR = 0.58;

  const RUBRICA_NOME = {
    missoes_trabalho: 'Missões de trabalho',
    acoes_institucionais: 'Ações institucionais',
    manutencao_projetos: 'Manutenção de projetos',
    bolsas: 'Bolsas',
  };
  const RUBRICA_CURTO = {
    missoes_trabalho: 'Missões',
    acoes_institucionais: 'Ações inst.',
    manutencao_projetos: 'Manutenção',
    bolsas: 'Bolsas',
  };
  const MINUSCULAS = ['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'para', 'a', 'o', 'as', 'os', 'na', 'no', 'nas', 'nos', 'com', 'por'];

  /* ---------- Utilitarios ---------- */

  function pct(v, total) {
    return total ? (100 * v / total).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%' : '0%';
  }
  function pc(v, base) { return base ? (100 * v / base).toFixed(3) + '%' : '0%'; }
  function hex6(hex) {
    const h = String(hex || '#999999').replace('#', '');
    return h.length === 3 ? h.split('').map(function (c) { return c + c; }).join('') : h.slice(0, 6);
  }
  /** '#RRGGBB' com alfa 0..1 -> '#RRGGBBAA' (fallback de navegador sem color-mix). */
  function alfa(hex, a) {
    const aa = Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16);
    return '#' + hex6(hex) + (aa.length < 2 ? '0' + aa : aa);
  }
  /** Texto escuro ou claro sobre a cor solida, pelo maior contraste. */
  function textoSobre(hex) {
    const h = hex6(hex);
    const lin = function (c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    const L = 0.2126 * lin(parseInt(h.slice(0, 2), 16)) + 0.7152 * lin(parseInt(h.slice(2, 4), 16)) + 0.0722 * lin(parseInt(h.slice(4, 6), 16));
    return (L + 0.05) / 0.05 >= 1.05 / (L + 0.05) ? '#1a1a1a' : '#ffffff';
  }
  /** "MEDICINA TROPICAL E SAÚDE PÚBLICA" -> "Medicina Tropical e Saúde Pública"; o que ja e misto fica como esta. */
  function nomeLegivel(nome) {
    const s = String(nome || '').trim();
    if (!s || s !== s.toUpperCase() || s === s.toLowerCase()) return s;
    return s.toLowerCase().split(' ').map(function (w, i) {
      if (i > 0 && MINUSCULAS.indexOf(w) !== -1) return w;
      return w.split('-').map(function (p) { return p.charAt(0).toUpperCase() + p.slice(1); }).join('-');
    }).join(' ');
  }
  /**
   * Hifens brandos (U+00AD) em palavras longas, nas fronteiras vogal | consoante
   * vogal ("Gastroente-rologia", "Biodiversi-dade"): o navegador so quebra
   * ali se precisar, com hifen, em vez de partir a palavra em qualquer lugar.
   */
  function hifenizar(texto) {
    const vogal = /[aeiouáéíóúâêôãõàü]/i;
    return String(texto || '').split(' ').map(function (w) {
      if (w.length < 10) return w;
      let saida = '';
      for (let i = 0; i < w.length; i++) {
        saida += w.charAt(i);
        if (i >= 3 && i <= w.length - 5 && vogal.test(w.charAt(i)) && !vogal.test(w.charAt(i + 1)) && /[a-záéíóúâêôãõàüç]/i.test(w.charAt(i + 1)) && vogal.test(w.charAt(i + 2))) {
          saida += '­';
        }
      }
      return saida;
    }).join(' ');
  }
  /** Largura estimada de um texto, em px, para um tamanho de fonte. */
  function medir(texto, px) { return String(texto || '').length * px * EM_POR_CHAR; }
  function escuro() { return document.documentElement.classList.contains('darkmode'); }
  function debounce(fn, ms) {
    let t = null;
    return function () { clearTimeout(t); t = setTimeout(fn, ms); };
  }

  /**
   * Treemap squarified (Bruls, Huizing e van Wijk): `itens` = [{ v, ... }]
   * em ordem decrescente de v, todos > 0; devolve [{ x, y, w, h, item }]
   * dentro do retangulo (x, y, w, h), com area proporcional a v.
   */
  function squarify(itens, x, y, w, h) {
    const total = itens.reduce(function (s, i) { return s + i.v; }, 0);
    if (!total || w <= 0 || h <= 0) return [];
    const escala = (w * h) / total;
    const nos = itens.map(function (i) { return { item: i, a: i.v * escala }; });
    const saida = [];
    let rx = x, ry = y, rw = w, rh = h;

    function pior(linha, lado) {
      let s = 0, mx = -Infinity, mn = Infinity;
      linha.forEach(function (n) { s += n.a; if (n.a > mx) mx = n.a; if (n.a < mn) mn = n.a; });
      if (!s) return Infinity;
      const l2 = lado * lado, s2 = s * s;
      return Math.max((l2 * mx) / s2, s2 / (l2 * mn));
    }
    function assentar(linha) {
      const s = linha.reduce(function (a, n) { return a + n.a; }, 0);
      if (rw >= rh) {
        const lw = s / rh;
        let cy = ry;
        linha.forEach(function (n) { const lh = n.a / lw; saida.push({ x: rx, y: cy, w: lw, h: lh, item: n.item }); cy += lh; });
        rx += lw; rw -= lw;
      } else {
        const lh = s / rw;
        let cx = rx;
        linha.forEach(function (n) { const lw = n.a / lh; saida.push({ x: cx, y: ry, w: lw, h: lh, item: n.item }); cx += lw; });
        ry += lh; rh -= lh;
      }
    }
    let linha = [], i = 0;
    while (i < nos.length) {
      const lado = Math.min(rw, rh);
      const n = nos[i];
      if (!linha.length || pior(linha.concat([n]), lado) <= pior(linha, lado)) { linha.push(n); i++; }
      else { assentar(linha); linha = []; }
    }
    if (linha.length) assentar(linha);
    return saida;
  }

  /* ====================================================================
   * A proposta
   * ==================================================================== */

  window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento.mosaico = function (r, api, raiz) {
    const esc = api.esc, num = api.num, fmtMoeda = api.fmtMoeda, fmtCompacto = api.fmtCompacto;
    const fmtInt = api.fmtInt, plural = api.plural, linhaRubrica = api.linhaRubrica, corNota = api.corNota;
    const COR_RUBRICA = api.COR_RUBRICA || {}, SERIE_COR = api.SERIE_COR || [];
    raiz.classList.add('orc-mosaico');

    /* ---------- Os dados, preparados uma vez ---------- */

    const anos = (r.anos || []).map(num);
    const periodo = anos.length ? anos[0] + ' a ' + anos[anos.length - 1] : '';
    const temas = (r.temas || []).slice().sort(function (a, b) { return num(a.numero) - num(b.numero); });
    const ies = (r.ies || []).slice().sort(function (a, b) { return num(a.ordem) - num(b.ordem); });
    const corIes = {};
    ies.forEach(function (i) { corIes[i.sigla] = i.cor || '#999999'; });
    const ppgs = r.ppgs || [];
    const resumo = r.resumo || {};
    const comite = r.comite || {};
    const insts = comite.instituicoes || [];

    function serieTotal(rubricas) {
      const t = linhaRubrica(rubricas, 'Total');
      return anos.map(function (_, k) { return t && t.valores ? num(t.valores[k]) : 0; });
    }
    function soma(lista) { return lista.reduce(function (s, v) { return s + num(v); }, 0); }

    const infoTemas = temas.map(function (t, i) {
      const lista = ppgs.map(function (p, idx) {
        return { p: p, idx: idx, v: num(p.orcamento && p.orcamento.totais && p.orcamento.totais.total) };
      }).filter(function (x) { return Array.isArray(x.p.temas) && x.p.temas.indexOf(t.tema) !== -1; })
        .sort(function (a, b) { return b.v - a.v; });
      const tot = linhaRubrica(t.rubricas, 'Total');
      const cor = SERIE_COR[i % SERIE_COR.length] || '#2E7D32';
      return {
        t: t, i: i, numero: t.numero != null ? num(t.numero) : i + 1, cor: cor, corTexto: textoSobre(cor),
        total: tot ? num(tot.total) : soma(lista.map(function (x) { return x.v; })),
        serie: serieTotal(t.rubricas),
        ppgs: lista,
        ies: lista.reduce(function (acc, x) { if (acc.indexOf(x.p.ies) === -1) acc.push(x.p.ies); return acc; }, []),
      };
    });
    const totalTemas = num(resumo.total_temas) || soma(infoTemas.map(function (t) { return t.total; }));

    const infoCg = insts.map(function (inst) {
      const m = linhaRubrica(inst.rubricas, 'missoes_trabalho');
      const a = linhaRubrica(inst.rubricas, 'acoes_institucionais') || linhaRubrica(inst.rubricas, 'manutencao_projetos');
      const b = linhaRubrica(inst.rubricas, 'bolsas');
      const tt = linhaRubrica(inst.rubricas, 'Total');
      const missoes = m ? num(m.total) : 0, acoes = a ? num(a.total) : 0, bolsas = b ? num(b.total) : 0;
      return {
        ies: inst.ies, papel: inst.papel, missoes: missoes, acoes: acoes, bolsas: bolsas,
        total: tt ? num(tt.total) : missoes + acoes + bolsas,
        serie: serieTotal(inst.rubricas), cor: corIes[inst.ies] || '#999999',
      };
    }).sort(function (x, y) { return y.total - x.total; });
    const totalCg = num(comite.total) || soma(infoCg.map(function (c) { return c.total; }));
    const totalRede = num(resumo.total) || totalTemas + totalCg;

    const porAnoCg = anos.map(function (_, k) { return soma(infoCg.map(function (c) { return c.serie[k]; })); });
    const porAnoRede = anos.map(function (_, k) { return porAnoCg[k] + soma(infoTemas.map(function (t) { return t.serie[k]; })); });

    const rubricas = (resumo.rubricas || []).map(function (x) {
      return { chave: x.rubrica, nome: RUBRICA_NOME[x.rubrica] || x.rubrica, total: num(x.total), cor: COR_RUBRICA[x.rubrica] || '#999999' };
    });
    const maiorRubrica = rubricas.slice().sort(function (a, b) { return b.total - a.total; })[0];
    const totalPpgs = infoTemas.reduce(function (s, t) { return s + t.ppgs.length; }, 0);
    const anosPpg = (r.ppgs_orcamento && r.ppgs_orcamento.anos) || (ppgs[0] && ppgs[0].orcamento && ppgs[0].orcamento.anos) || [];
    const periodoPpg = anosPpg.length ? anosPpg[0] + ' a ' + anosPpg[anosPpg.length - 1] : periodo;
    let anoMaior = -1;
    porAnoRede.forEach(function (v, k) { if (anoMaior < 0 || v > porAnoRede[anoMaior]) anoMaior = k; });

    const bolsas = (r.analises && r.analises.bolsas && r.analises.bolsas.grupos) || [];
    const bolsasRede = bolsas.find(function (g) { return g.chave === 'rede'; }) || null;

    /* ---------- Pecas de HTML ---------- */

    function barraSegmentada(segs, rotulo, classe) {
      const total = soma(segs.map(function (s) { return s.v; }));
      return '<div class="om-barra' + (classe ? ' ' + classe : '') + '" role="img" aria-label="' + esc(rotulo) + '">'
        + segs.map(function (s) {
          return '<span class="om-barra-seg" style="flex-basis:' + pc(s.v, total) + ';background:' + esc(s.cor) + '" title="' + esc(s.nome + ': ' + fmtMoeda(s.v) + ' (' + pct(s.v, total) + ')') + '"></span>';
        }).join('')
        + '</div>';
    }
    function legendaSegmentos(segs) {
      const total = soma(segs.map(function (s) { return s.v; }));
      return '<ul class="om-legenda">' + segs.map(function (s) {
        return '<li><span class="om-sw" style="background:' + esc(s.cor) + '"></span>'
          + '<span class="om-legenda-nome">' + esc(s.nome) + '</span>'
          + '<span class="om-legenda-val">' + esc(fmtCompacto(s.v)) + ' <small>' + esc(pct(s.v, total)) + '</small></span></li>';
      }).join('') + '</ul>';
    }

    const leitura = fmtCompacto(totalTemas) + ' (' + pct(totalTemas, totalRede) + ') vão para '
      + plural(infoTemas.length, 'tema', 'temas') + ' e ' + plural(totalPpgs, 'programa de pós-graduação', 'programas de pós-graduação')
      + ' em ' + plural(ies.length, 'instituição', 'instituições') + '; ' + fmtCompacto(totalCg) + ' (' + pct(totalCg, totalRede) + ') ficam com o Comitê Gestor.'
      + (maiorRubrica ? ' A maior rubrica é ' + maiorRubrica.nome.toLowerCase() + ', com ' + pct(maiorRubrica.total, totalRede) + ' do total' : '')
      + (anoMaior >= 0 ? '; o exercício de maior valor é ' + anos[anoMaior] + ', com ' + fmtCompacto(porAnoRede[anoMaior]) + '.' : '.');

    const topo = '<div class="om-topo">'
      + '<div class="om-hero">'
      + '<p class="om-rotulo">Orçamento aprovado da Rede</p>'
      + '<p class="om-hero-num">' + esc(fmtMoeda(totalRede)) + '</p>'
      + '<p class="om-hero-sub"><strong>' + esc(periodo) + '</strong> · ' + esc(fmtCompacto(totalRede)) + ' em ' + esc(plural(anos.length, 'exercício', 'exercícios')) + '</p>'
      + '<p class="om-leitura">' + esc(leitura) + '</p>'
      + '</div>'
      + '<div class="om-comp">'
      + '<h3 class="om-h3">Composição por rubrica</h3>'
      + barraSegmentada(rubricas.map(function (x) { return { nome: x.nome, v: x.total, cor: x.cor }; }),
        'Composição por rubrica: ' + rubricas.map(function (x) { return x.nome + ' ' + fmtCompacto(x.total) + ' (' + pct(x.total, totalRede) + ')'; }).join(', '), 'om-barra-rubricas')
      + legendaSegmentos(rubricas.map(function (x) { return { nome: x.nome, v: x.total, cor: x.cor }; }))
      + '<h3 class="om-h3">Temas x Comitê Gestor</h3>'
      + barraSegmentada([{ nome: 'Temas', v: totalTemas, cor: 'var(--om-acento)' }, { nome: 'Comitê Gestor', v: totalCg, cor: 'var(--mapa-detalhe)' }],
        'Temas ' + fmtCompacto(totalTemas) + ' (' + pct(totalTemas, totalRede) + '), Comitê Gestor ' + fmtCompacto(totalCg) + ' (' + pct(totalCg, totalRede) + ')', 'om-barra-split')
      + legendaSegmentos([{ nome: 'Quatro temas', v: totalTemas, cor: 'var(--om-acento)' }, { nome: 'Comitê Gestor', v: totalCg, cor: 'var(--mapa-detalhe)' }])
      + '</div>'
      + '</div>'
      + '<div class="om-anos"><h3 class="om-h3">Por exercício</h3><div class="om-anos-wrap" data-om="anos"></div></div>';

    /* Legendas do mosaico: temas (na ordem numerica), notas, instituicoes do Comite. */
    const notasPresentes = [];
    ppgs.forEach(function (p) { if (p.nota && notasPresentes.indexOf(String(p.nota)) === -1) notasPresentes.push(String(p.nota)); });
    const ORDEM_NOTAS = ['7', '6', '5', '4', '4/SD', '3', 'A'];
    notasPresentes.sort(function (a, b) {
      const ia = ORDEM_NOTAS.indexOf(a), ib = ORDEM_NOTAS.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    const legendas = '<div class="om-legendas">'
      + '<div class="om-legendas-grupo"><span class="om-legendas-rotulo">Temas</span>'
      + infoTemas.map(function (t) {
        return '<span class="om-leg-item"><span class="om-chip" style="--om-cor:' + esc(t.cor) + ';--om-chip-texto:' + t.corTexto + '">T' + esc(t.numero) + '</span>'
          + '<span>' + esc(t.t.tema) + '</span><span class="om-leg-val">' + esc(fmtCompacto(t.total)) + '</span></span>';
      }).join('')
      + '</div>'
      + '<div class="om-legendas-grupo"><span class="om-legendas-rotulo">Nota CAPES</span>'
      + notasPresentes.map(function (n) {
        const nc = corNota(n);
        return '<span class="om-leg-item"><span class="om-nota" style="background:' + nc.bg + ';color:' + nc.text + '">' + esc(n) + '</span></span>';
      }).join('')
      + '<span class="om-leg-item om-leg-dica">selo em cada programa</span>'
      + '</div>'
      + '<div class="om-legendas-grupo"><span class="om-legendas-rotulo">Comitê Gestor</span>'
      + infoCg.map(function (c) {
        return '<span class="om-leg-item"><span class="om-sw" style="background:' + esc(c.cor) + '"></span>' + esc(c.ies) + '</span>';
      }).join('')
      + '</div>'
      + '</div>';

    const mosaico = '<section class="om-bloco" aria-labelledby="om-mosaico-tit">'
      + '<div class="om-bloco-cab"><h2 class="om-h2" id="om-mosaico-tit">Mosaico dos ' + esc(fmtInt(totalPpgs)) + ' programas</h2>'
      + '<p class="om-bloco-sub">Área proporcional ao orçamento de ' + esc(periodoPpg) + ' de cada programa, agrupados por tema; o Comitê Gestor ao lado, por instituição. Clique num programa para abrir o orçamento dele.</p></div>'
      + '<div class="om-canvas" data-om="canvas" role="group" aria-label="Mosaico dos programas por tema e o Comitê Gestor por instituição; área proporcional ao orçamento"></div>'
      + legendas
      + '</section>';

    /* Tabela ano a ano: temas, Comite Gestor, Rede. */
    function celula(v) { return v ? '<td>' + esc(fmtMoeda(v)) + '</td>' : '<td class="om-zero">0</td>'; }
    function celulas(serie) { return serie.map(celula).join(''); }
    /* A tabela rola dentro do bloco na tela estreita; a dica so aparece la. */
    function rolagem(html) {
      return '<div class="om-rolagem">' + html + '</div>'
        + '<p class="om-rolagem-dica">Deslize a tabela para os lados para ver todas as colunas.</p>';
    }
    const tabelaAnos = '<section class="om-bloco" aria-labelledby="om-anos-tit">'
      + '<div class="om-bloco-cab"><h2 class="om-h2" id="om-anos-tit">Ano a ano</h2>'
      + '<p class="om-bloco-sub">Os temas começam em ' + esc(anosPpg[0] || '') + '; em ' + esc(anos[0] || '') + ' só o Comitê Gestor tem valor.</p></div>'
      + rolagem('<table class="om-tabela">'
      + '<caption class="om-sr">Orçamento por exercício, por tema e Comitê Gestor, em reais</caption>'
      + '<thead><tr><th scope="col">Parcela</th>' + anos.map(function (a) { return '<th scope="col">' + esc(a) + '</th>'; }).join('') + '<th scope="col">Total</th></tr></thead>'
      + '<tbody>'
      + infoTemas.map(function (t) {
        return '<tr><th scope="row"><span class="om-chip om-chip-mini" style="--om-cor:' + esc(t.cor) + ';--om-chip-texto:' + t.corTexto + '">T' + esc(t.numero) + '</span>' + esc(t.t.tema) + '</th>'
          + celulas(t.serie) + '<td>' + esc(fmtMoeda(t.total)) + '</td></tr>';
      }).join('')
      + '<tr><th scope="row"><span class="om-chip om-chip-mini om-chip-cg">CG</span>Comitê Gestor</th>' + celulas(porAnoCg) + '<td>' + esc(fmtMoeda(totalCg)) + '</td></tr>'
      + '<tr class="om-total"><th scope="row">Total da Rede</th>' + celulas(porAnoRede) + '<td>' + esc(fmtMoeda(totalRede)) + '</td></tr>'
      + '</tbody></table>')
      + '</section>';

    /* Comite Gestor por instituicao, com as rubricas. */
    const somaCg = { missoes: soma(infoCg.map(function (c) { return c.missoes; })), acoes: soma(infoCg.map(function (c) { return c.acoes; })), bolsas: soma(infoCg.map(function (c) { return c.bolsas; })) };
    const maxCg = Math.max.apply(null, infoCg.map(function (c) { return c.total; }).concat([1]));
    function barraCg(c) {
      const segs = [['missoes_trabalho', c.missoes], ['acoes_institucionais', c.acoes], ['bolsas', c.bolsas]];
      return '<div class="om-barra om-barra-cg" style="width:' + pc(c.total, maxCg) + '" aria-hidden="true">'
        + segs.map(function (s) {
          return s[1] ? '<span class="om-barra-seg" style="flex-basis:' + pc(s[1], c.total) + ';background:' + esc(COR_RUBRICA[s[0]] || '#999') + '"></span>' : '';
        }).join('') + '</div>';
    }
    const tabelaCg = '<section class="om-bloco" aria-labelledby="om-cg-tit">'
      + '<div class="om-bloco-cab"><h2 class="om-h2" id="om-cg-tit">Comitê Gestor por instituição</h2>'
      + '<p class="om-bloco-sub">' + esc(fmtMoeda(totalCg)) + ' em ' + esc(periodo) + ': missões ' + esc(fmtCompacto(somaCg.missoes)) + ', ações institucionais ' + esc(fmtCompacto(somaCg.acoes)) + ', bolsas ' + esc(fmtCompacto(somaCg.bolsas)) + '.</p></div>'
      + '<div class="om-legendas om-legendas-rubricas">' + ['missoes_trabalho', 'acoes_institucionais', 'bolsas'].map(function (k) {
        return '<span class="om-leg-item"><span class="om-sw" style="background:' + esc(COR_RUBRICA[k] || '#999') + '"></span>' + esc(RUBRICA_NOME[k]) + '</span>';
      }).join('') + '</div>'
      + rolagem('<table class="om-tabela om-tabela-cg">'
      + '<caption class="om-sr">Comitê Gestor por instituição e rubrica, em reais</caption>'
      + '<thead><tr><th scope="col">Instituição</th><th scope="col">Missões</th><th scope="col">Ações inst.</th><th scope="col">Bolsas</th><th scope="col">Total</th><th scope="col" class="om-col-barra"><span class="om-sr">Composição</span></th></tr></thead>'
      + '<tbody>'
      + infoCg.map(function (c) {
        return '<tr><th scope="row"><span class="om-sw" style="background:' + esc(c.cor) + '"></span>' + esc(c.ies)
          + (c.papel === 'coordenadora' ? ' <small class="om-papel">coordenadora</small>' : '') + '</th>'
          + celula(c.missoes) + celula(c.acoes) + celula(c.bolsas)
          + '<td class="om-forte">' + esc(fmtMoeda(c.total)) + '</td><td class="om-col-barra">' + barraCg(c) + '</td></tr>';
      }).join('')
      + '<tr class="om-total"><th scope="row">Comitê Gestor</th><td>' + esc(fmtMoeda(somaCg.missoes)) + '</td><td>' + esc(fmtMoeda(somaCg.acoes)) + '</td><td>' + esc(fmtMoeda(somaCg.bolsas)) + '</td><td>' + esc(fmtMoeda(totalCg)) + '</td><td class="om-col-barra"></td></tr>'
      + '</tbody></table>')
      + '<details class="om-detalhe"><summary>Ver o Comitê Gestor ano a ano, por instituição</summary>'
      + rolagem('<table class="om-tabela">'
      + '<caption class="om-sr">Comitê Gestor por instituição e exercício, em reais</caption>'
      + '<thead><tr><th scope="col">Instituição</th>' + anos.map(function (a) { return '<th scope="col">' + esc(a) + '</th>'; }).join('') + '<th scope="col">Total</th></tr></thead>'
      + '<tbody>' + infoCg.map(function (c) {
        return '<tr><th scope="row">' + esc(c.ies) + '</th>' + celulas(c.serie) + '<td>' + esc(fmtMoeda(c.total)) + '</td></tr>';
      }).join('')
      + '<tr class="om-total"><th scope="row">Comitê Gestor</th>' + celulas(porAnoCg) + '<td>' + esc(fmtMoeda(totalCg)) + '</td></tr>'
      + '</tbody></table>') + '</details>'
      + '</section>';

    /* Bolsas por modalidade (vai alem do minimo). */
    let blocoBolsas = '';
    if (bolsasRede) {
      const mods = (bolsasRede.modalidades || []).slice().sort(function (a, b) { return num(b.cotas) - num(a.cotas); });
      const dest = bolsasRede.destinos || [];
      blocoBolsas = '<section class="om-bloco om-bolsas" aria-labelledby="om-bolsas-tit">'
        + '<div class="om-bloco-cab"><h2 class="om-h2" id="om-bolsas-tit">Bolsas</h2>'
        + '<p class="om-bloco-sub">' + esc(plural(bolsasRede.cotas, 'cota', 'cotas')) + ' em ' + esc(periodoPpg) + ', ' + esc(fmtCompacto(bolsasRede.valor))
        + (dest.length ? ': ' + dest.map(function (d) { const n = String(d.nome || ''); return fmtInt(d.cotas) + ' ' + n.charAt(0).toLowerCase() + n.slice(1); }).join(' e ') : '') + '.</p></div>'
        + '<ul class="om-chips">' + mods.map(function (m) {
          return '<li class="om-chip-bolsa"><span class="om-chip-bolsa-n">' + esc(fmtInt(m.cotas)) + '</span><span class="om-chip-bolsa-nome">' + esc(m.nome) + '</span><span class="om-chip-bolsa-val">' + esc(fmtCompacto(m.valor)) + '</span></li>';
        }).join('') + '</ul>'
        + '</section>';
    }

    const fonte = '<p class="om-fonte">'
      + esc((r.ppgs_orcamento && r.ppgs_orcamento.nota) || '')
      + (r.ppgs_orcamento && r.ppgs_orcamento.fonte ? ' Fonte: ' + esc(r.ppgs_orcamento.fonte) + '.' : '')
      + (r.fonte ? ' Resumo: ' + esc(r.fonte) + '.' : '')
      + '</p>';

    raiz.innerHTML = topo + mosaico + tabelaAnos + tabelaCg + blocoBolsas + fonte;

    /* ---------- O mosaico (recalculado quando a largura muda) ---------- */

    const canvas = raiz.querySelector('[data-om="canvas"]');
    const anosWrap = raiz.querySelector('[data-om="anos"]');

    /**
     * O cabecalho de uma regiao: chip, nome, quantidade e total numa linha.
     * Quando o nome nao cabe na largura, o cabecalho cresce (ate 3 linhas)
     * em vez de cortar o nome; numa coluna estreita (o Comite Gestor ao
     * lado), o total desce para uma segunda linha. Devolve o HTML e a
     * altura usada, que o corpo desconta.
     */
    function cabRegiao(chip, chipTexto, nome, meta, total, largura, classe) {
      const fixo = 30 + 8 * (meta ? 3 : 2) + 6 + medir(total, 13) + (meta ? medir(meta, 12) : 0);
      const livre = largura - fixo;
      let linhas = 1, pilha = false;
      if (livre < 90) {
        pilha = true;
      } else {
        linhas = Math.max(1, Math.min(3, Math.ceil(medir(nome, 13.5) / livre)));
      }
      const alt = pilha ? 54 : 34 + 15 * (linhas - 1);
      return {
        alt: alt,
        html: '<div class="om-regiao-cab' + (pilha ? ' om-regiao-cab-pilha' : '') + (classe ? ' ' + classe : '') + '" style="height:' + alt + 'px;--om-cab-linhas:' + linhas + '">'
          + '<span class="om-chip" style="--om-chip-texto:' + chipTexto + '">' + esc(chip) + '</span>'
          + '<span class="om-regiao-nome" title="' + esc(nome) + '">' + esc(nome) + '</span>'
          + (meta && !pilha ? '<span class="om-regiao-meta">' + esc(meta) + '</span>' : '')
          + '<span class="om-regiao-total">' + esc(total) + '</span>'
          + '</div>',
      };
    }

    function botaoPpg(rc, bw, bh) {
      const x = rc.item.ref, p = x.p;
      const nc = corNota(p.nota);
      const w = rc.w, h = rc.h;
      /* g: sigla, nome, nota e valor; m: sem valor quando estreito; p: so
         sigla e nota; x: so a cor (o rotulo acessivel carrega tudo). */
      const nivel = (w >= 118 && h >= 74) ? 'g'
        : ((w >= 80 && h >= 46) || (w >= 60 && h >= 62)) ? 'm'
        : (w >= 40 && h >= 26) ? 'p' : 'x';
      const linhas = Math.max(1, Math.min(5, Math.floor((h - 46) / 14)));
      const rotulo = p.ppg + ', ' + p.ies + (p.nota ? ', nota ' + p.nota : '') + ': ' + fmtMoeda(x.v) + ' em ' + periodoPpg;
      return '<button type="button" class="om-ppg om-ppg-' + nivel + (w < 104 ? ' om-ppg-semval' : '') + (w < 80 ? ' om-ppg-estreito' : '') + '" data-ppg="' + x.idx + '" aria-haspopup="dialog"'
        + ' title="' + esc(rotulo) + '" aria-label="' + esc(rotulo + '. Abre o orçamento do programa') + '"'
        + ' style="left:' + pc(rc.x, bw) + ';top:' + pc(rc.y, bh) + ';width:' + pc(w, bw) + ';height:' + pc(h, bh) + ';--om-linhas:' + linhas + '">'
        + '<span class="om-ppg-ies" aria-hidden="true">' + esc(p.ies) + '</span>'
        + '<span class="om-ppg-nome" aria-hidden="true">' + esc(hifenizar(nomeLegivel(p.ppg))) + '</span>'
        + '<span class="om-ppg-pe" aria-hidden="true">'
        + (p.nota ? '<span class="om-nota" style="background:' + nc.bg + ';color:' + nc.text + '">' + esc(p.nota) + '</span>' : '')
        + '<span class="om-ppg-val">' + esc(fmtCompacto(x.v)) + '</span></span>'
        + '</button>';
    }

    function caixaIes(rc, bw, bh) {
      const c = rc.item.ref;
      const nivel = (rc.w >= 56 && rc.h >= 34) ? 'g' : (rc.w >= 40 && rc.h >= 18) ? 'p' : 'x';
      const rotulo = c.ies + ': ' + fmtMoeda(c.total) + ' no Comitê Gestor';
      return '<div class="om-ies om-ies-' + nivel + '" role="img" aria-label="' + esc(rotulo) + '" title="' + esc(rotulo) + '"'
        + ' style="left:' + pc(rc.x, bw) + ';top:' + pc(rc.y, bh) + ';width:' + pc(rc.w, bw) + ';height:' + pc(rc.h, bh)
        + ';--om-cor:' + esc(c.cor) + ';--om-fundo:' + alfa(c.cor, escuro() ? 0.34 : 0.24) + '">'
        + '<span class="om-ies-sigla" aria-hidden="true">' + esc(c.ies) + '</span>'
        + '<span class="om-ies-val" aria-hidden="true">' + esc(fmtCompacto(c.total)) + '</span>'
        + '</div>';
    }

    function desenharMosaico() {
      if (!canvas) return;
      const W = canvas.clientWidth;
      if (!W) return;
      const estreito = W < ESTREITO;
      const blocos = [];
      let H;
      const temasComValor = infoTemas.filter(function (t) { return t.total > 0; }).sort(function (a, b) { return b.total - a.total; });
      if (!estreito) {
        /* Lado a lado: os temas num retangulo squarified, o Comite Gestor
           numa coluna a direita com a largura proporcional ao valor dele. */
        H = Math.max(520, Math.min(720, Math.round(640 * 1248 / W)));
        const cgW = totalCg > 0 ? Math.round((W - VAO) * totalCg / (totalCg + totalTemas)) : 0;
        const temasW = W - (cgW ? VAO + cgW : 0);
        squarify(temasComValor.map(function (t) { return { v: t.total, ref: t }; }), 0, 0, temasW, H).forEach(function (rc) {
          blocos.push({ tipo: 'tema', ref: rc.item.ref, x: rc.x, y: rc.y, w: rc.w, h: rc.h });
        });
        if (cgW) blocos.push({ tipo: 'cg', x: temasW + VAO, y: 0, w: cgW, h: H });
      } else {
        /* Coluna: uma regiao embaixo da outra, cada uma com a altura
           proporcional ao valor (a mesma area por real em todas). */
        const porReal = ALTURA_COLUNA / (totalCg + totalTemas);
        let y = 0;
        temasComValor.forEach(function (t) {
          const h = Math.round(t.total * porReal);
          blocos.push({ tipo: 'tema', ref: t, x: 0, y: y, w: W, h: h });
          y += h + VAO;
        });
        if (totalCg > 0) {
          const h = Math.round(totalCg * porReal);
          blocos.push({ tipo: 'cg', x: 0, y: y, w: W, h: h });
          y += h;
        } else {
          y -= VAO;
        }
        H = y;
      }
      canvas.style.height = H + 'px';
      canvas.classList.toggle('om-coluna', estreito);

      canvas.innerHTML = blocos.map(function (b) {
        const pos = 'left:' + pc(b.x, W) + ';top:' + pc(b.y, H) + ';width:' + pc(b.w, W) + ';height:' + pc(b.h, H);
        const bw = b.w - 2 * DOBRA;
        if (b.tipo === 'tema') {
          const t = b.ref;
          const cab = cabRegiao('T' + t.numero, t.corTexto, t.t.tema, plural(t.ppgs.length, 'PPG', 'PPGs'), fmtCompacto(t.total), b.w);
          const bh = b.h - cab.alt - FUNDO;
          const rects = squarify(t.ppgs.filter(function (x) { return x.v > 0; }).map(function (x) { return { v: x.v, ref: x }; }), 0, 0, bw, bh);
          return '<div class="om-regiao om-regiao-tema" role="group" aria-label="' + esc('Tema ' + t.numero + ', ' + t.t.tema + ': ' + fmtMoeda(t.total) + ', ' + plural(t.ppgs.length, 'programa', 'programas'))
            + '" style="' + pos + ';--om-cor:' + esc(t.cor) + ';--om-fundo:' + alfa(t.cor, escuro() ? 0.34 : 0.24) + '">'
            + cab.html
            + '<div class="om-corpo" style="top:' + cab.alt + 'px">' + rects.map(function (rc) { return botaoPpg(rc, bw, bh); }).join('') + '</div>'
            + '</div>';
        }
        const cab = cabRegiao('CG', '#ffffff', 'Comitê Gestor', '', fmtCompacto(totalCg), b.w, 'om-regiao-cab-cg');
        const bh = b.h - cab.alt - FUNDO;
        const rects = squarify(infoCg.filter(function (c) { return c.total > 0; }).map(function (c) { return { v: c.total, ref: c }; }), 0, 0, bw, bh);
        return '<div class="om-regiao om-regiao-cg" role="group" aria-label="' + esc('Comitê Gestor: ' + fmtMoeda(totalCg) + ' em ' + periodo + ', por instituição') + '" style="' + pos + '">'
          + cab.html
          + '<div class="om-corpo" style="top:' + cab.alt + 'px">' + rects.map(function (rc) { return caixaIes(rc, bw, bh); }).join('') + '</div>'
          + '</div>';
      }).join('');
    }

    /* A barra fina por exercicio: segmentos a escala, rotulos em casas de
       largura igual embaixo, ligados ao segmento por um fio. */
    function desenharAnos() {
      if (!anosWrap) return;
      const W = anosWrap.clientWidth;
      if (!W || !anos.length) return;
      const n = anos.length, ALT = 100, Y = 4, ESP = 12, VAO2 = 2;
      const total = soma(porAnoRede);
      let x = 0;
      const segs = porAnoRede.map(function (v, i) {
        const w = Math.max(0, (W - VAO2 * (n - 1)) * (total ? v / total : 0));
        const s = { x: x, w: w, v: v, ano: anos[i] };
        x += w + VAO2;
        return s;
      });
      const casa = W / n;
      const descricao = 'Orçamento por exercício: ' + segs.map(function (s) { return s.ano + ' ' + fmtCompacto(s.v) + ' (' + pct(s.v, total) + ')'; }).join(', ');
      anosWrap.innerHTML = '<svg class="om-anos-svg" width="' + W + '" height="' + ALT + '" viewBox="0 0 ' + W + ' ' + ALT + '" role="img" aria-label="' + esc(descricao) + '">'
        + '<title>' + esc(descricao) + '</title>'
        + segs.map(function (s) {
          return '<rect class="om-anos-seg" x="' + s.x.toFixed(1) + '" y="' + Y + '" width="' + s.w.toFixed(1) + '" height="' + ESP + '" rx="2"><title>' + esc(s.ano + ': ' + fmtMoeda(s.v)) + '</title></rect>';
        }).join('')
        + segs.map(function (s, i) {
          const cx = (s.x + s.w / 2).toFixed(1), lx = (casa * (i + 0.5)).toFixed(1);
          const y0 = Y + ESP;
          return '<polyline class="om-anos-elo" fill="none" points="' + cx + ',' + (y0 + 2) + ' ' + cx + ',' + (y0 + 9) + ' ' + lx + ',' + (y0 + 20) + ' ' + lx + ',' + (y0 + 26) + '"></polyline>'
            + '<text class="om-anos-ano" x="' + lx + '" y="' + (y0 + 44) + '" text-anchor="middle">' + esc(s.ano) + '</text>'
            + '<text class="om-anos-val" x="' + lx + '" y="' + (y0 + 61) + '" text-anchor="middle">' + esc(fmtCompacto(s.v)) + '</text>'
            + '<text class="om-anos-pct" x="' + lx + '" y="' + (y0 + 77) + '" text-anchor="middle">' + esc(pct(s.v, total)) + '</text>';
        }).join('')
        + '</svg>';
    }

    /* Clique no PPG: delegado ao canvas, que sobrevive aos redesenhos. */
    if (canvas) {
      canvas.addEventListener('click', function (e) {
        const b = e.target && e.target.closest ? e.target.closest('.om-ppg') : null;
        if (!b || !canvas.contains(b)) return;
        const p = ppgs[Number(b.getAttribute('data-ppg'))];
        if (p) api.abrirPopupPpg(r, p, b);
      });
    }

    let larguraAntes = -1;
    function redesenhar() {
      const w = raiz.clientWidth;
      if (!w || w === larguraAntes) return;
      larguraAntes = w;
      desenharMosaico();
      desenharAnos();
    }
    redesenhar();
    const aoMudar = debounce(redesenhar, 120);
    if ('ResizeObserver' in window) {
      new ResizeObserver(aoMudar).observe(raiz);
    } else {
      window.addEventListener('resize', aoMudar);
    }
  };
})();
