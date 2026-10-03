/* ======================================================================
   estilos.js: os estilos PROPOSTOS para o mapa da abertura, um por chave.

   Só a prévia local carrega este arquivo (servir.py, /gaia/propostas/).
   Ele registra os estilos em `window.CGT_ABERTURA_ESTILOS_EXTRA`, que o
   abertura.js funde ao seu registro na hora de desenhar. Quando uma proposta
   for escolhida, ela migra para dentro do abertura.js e do abertura.css, e
   este arquivo volta a ficar vazio.

   Cada estilo pode definir: classe, raio(ppgs, maxPpg), largura(p, detalhe),
   defs(ctx), pais(ctx), estado(cor, ctx, e), malha(ctx), marca(p, rr, ctx),
   rotulo(p, posto, detalhe, ctx), rotuloFundo (ver fundosDosRotulos em
   abertura.js) e legendaItem(i, ctx). O que não definir herda de `atual`.

   ctx = { L, A, escuro, pontos[{sigla,cor,x,y,rr,ppgs,papel,...}], corDe,
           coord (ponto da coordenadora ou null), maxPpg, primaria, pais (d),
           centroUf, porUf }
   ====================================================================== */
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function f1(n) { return Number(n).toFixed(1); }
  function idSeguro(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-'); }
  function hexRgb(h) { h = h.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function hex2(c) { return ('0' + Math.max(0, Math.min(255, Math.round(c))).toString(16)).slice(-2); }
  function escurecer(hex, f) { return '#' + hexRgb(hex).map(function (c) { return hex2(c * f); }).join(''); }
  function clarear(hex, f) { return '#' + hexRgb(hex).map(function (c) { return hex2(c + (255 - c) * f); }).join(''); }
  function hub(ctx) { return ctx.coord || ctx.pontos[0]; }
  function linha(cls, a, b, extra) {
    return '<line class="' + cls + '" x1="' + f1(a.x) + '" y1="' + f1(a.y) + '" x2="' + f1(b.x) + '" y2="' + f1(b.y) + '"' + (extra || '') + '></line>';
  }
  function grupoRotulo(p, posto, cls, extra) {
    return '<g class="map-label ' + cls + '" data-cor="' + p.cor + '" data-anc="' + posto.anc + '" data-dx="' + f1(posto.dx)
      + '" data-dy="' + f1(posto.dy) + '" data-rr="' + f1(p.rr) + '" transform="translate(' + f1(p.x + posto.dx) + ',' + f1(p.y + posto.dy) + ')"' + (extra || '') + '>';
  }

  window.CGT_ABERTURA_ESTILOS_EXTRA = window.CGT_ABERTURA_ESTILOS_EXTRA || {};
  const E = window.CGT_ABERTURA_ESTILOS_EXTRA;

  /* ------------------------------------------------------------------
   * Proposta A: Rede Viva em Fluxo
   * A conexão é a protagonista: cinco fios da coordenadora a cada parceira,
   * em gradiente da cor de origem à de destino, com dashes que escorrem
   * devagar; as demais ligações viram textura. Estados com tinta radial a
   * partir da marca, rótulos em cápsula translúcida, pulso só na UFG.
   * ------------------------------------------------------------------ */
  E['rede-viva'] = {
    classe: 'estilo-rede-viva',
    raio: function (ppgs, maxPpg) { return 6 + (ppgs / maxPpg) * 18; },
    pais: function () { return ''; },
    largura: function (p, detalhe) {
      if (p.papel === 'coordenadora') detalhe += ' · coordenadora';
      return Math.max(String(p.sigla).length * 8.4, detalhe.length * 5.9) + 12;
    },
    defs: function (ctx) {
      const e = ctx.escuro;
      let d = '<filter id="rv-sombra" x="-10%" y="-25%" width="120%" height="150%">'
        + '<feDropShadow dx="0" dy="1" stdDeviation="1.2" flood-color="#000000" flood-opacity="' + (e ? '0.45' : '0.12') + '"></feDropShadow></filter>';
      const stops = e ? ['80', '47', '24'] : ['61', '33', '1A'];
      Object.keys(ctx.porUf).forEach(function (uf) {
        const cor = ctx.porUf[uf][0].cor, c = ctx.centroUf[uf];
        if (!c) return;
        d += '<radialGradient id="rv-rg-' + uf.toLowerCase() + '" gradientUnits="userSpaceOnUse" cx="' + f1(c[0]) + '" cy="' + f1(c[1]) + '" r="95">'
          + '<stop offset="0" stop-color="' + cor + stops[0] + '"></stop>'
          + '<stop offset="0.55" stop-color="' + cor + stops[1] + '"></stop>'
          + '<stop offset="1" stop-color="' + cor + stops[2] + '"></stop></radialGradient>';
      });
      const h = hub(ctx);
      ctx.pontos.forEach(function (p) {
        if (p === h) return;
        d += '<linearGradient id="rv-grad-' + idSeguro(p.sigla) + '" gradientUnits="userSpaceOnUse" x1="' + f1(h.x) + '" y1="' + f1(h.y) + '" x2="' + f1(p.x) + '" y2="' + f1(p.y) + '">'
          + '<stop offset="0" stop-color="' + h.cor + '"></stop><stop offset="0.45" stop-color="' + h.cor + '"></stop>'
          + '<stop offset="1" stop-color="' + p.cor + '"></stop></linearGradient>';
      });
      return d;
    },
    estado: function (cor, ctx, e) {
      const esc_ = ctx.escuro;
      if (!cor) return { fill: esc_ ? '#2a2a2b' : '#ebebe9', stroke: esc_ ? '#1E1E1E' : '#fafafa', width: 0.7, extra: ' stroke-linejoin="round"' };
      return { fill: 'url(#rv-rg-' + String(e.uf).toLowerCase() + ')', stroke: esc_ ? cor + 'D9' : cor, width: 1.3, extra: ' stroke-linejoin="round"' };
    },
    malha: function (ctx) {
      const h = hub(ctx), P = ctx.pontos;
      let fundo = '', fios = '';
      for (let i = 0; i < P.length; i++) {
        for (let j = i + 1; j < P.length; j++) {
          if (P[i] === h || P[j] === h) continue;
          fundo += linha('rv-fundo', P[i], P[j]);
        }
      }
      P.forEach(function (p) {
        if (p === h) return;
        fios += linha('rv-trilho', h, p) + linha('rv-fio', h, p, ' stroke="url(#rv-grad-' + idSeguro(p.sigla) + ')"');
      });
      return '<g class="rv-malha-fundo">' + fundo + '</g><g class="rv-malha-hub">' + fios + '</g>';
    },
    marca: function (p, rr, ctx) {
      const X = f1(p.x), Y = f1(p.y), coord = p === hub(ctx);
      return '<circle cx="' + X + '" cy="' + Y + '" r="' + f1(rr + 8) + '" fill="' + p.cor + '" opacity="' + (ctx.escuro ? '0.18' : '0.14') + '"></circle>'
        + (coord ? '<circle class="rv-pulso" cx="' + X + '" cy="' + Y + '" r="' + f1(rr + 10) + '" fill="' + p.cor + '"></circle>' : '')
        + '<circle class="rv-anel" cx="' + X + '" cy="' + Y + '" r="' + f1(rr + 3.5) + '" fill="none" stroke="' + p.cor + '" stroke-width="1" opacity="0.7"></circle>'
        + '<circle class="rv-disco" cx="' + X + '" cy="' + Y + '" r="' + f1(rr) + '" fill="' + p.cor + '" stroke="' + (ctx.escuro ? '#1E1E1E' : '#fafafa') + '" stroke-width="2"></circle>'
        + (rr >= 18 ? '<text class="rv-num" x="' + X + '" y="' + Y + '" dy="0.35em" text-anchor="middle">' + esc(p.ppgs) + '</text>' : '');
    },
    rotulo: function (p, posto, detalhe) {
      if (p.papel === 'coordenadora') detalhe += ' · coordenadora';
      return grupoRotulo(p, posto, 'rv-rotulo')
        + '<text class="map-label-name" text-anchor="' + posto.anc + '">' + esc(p.sigla) + '</text>'
        + '<text class="map-label-detail" y="14" text-anchor="' + posto.anc + '">' + esc(detalhe) + '</text>'
        + '</g>';
    },
    rotuloFundo: { pad: [6, 4], rx: 5, classe: 'rv-capsula', filtro: 'url(#rv-sombra)', acento: true },
    legendaItem: function (i) {
      const coord = i.papel === 'coordenadora';
      return '<span class="leg-item' + (coord ? ' leg-item-coord' : '') + '"><span class="leg-dot" style="background:' + esc(i.cor) + '"></span>'
        + esc(i.sigla) + ' (' + esc(i.ppgs) + ')' + (coord ? '<span class="leg-tag">coordenadora</span>' : '') + '</span>';
    },
  };

  /* ------------------------------------------------------------------
   * Proposta B: Anel e Traço
   * Instrumento de leitura, não ilustração: traço fino e contínuo no país,
   * tinta média com contorno nítido nos estados participantes, marcas em
   * anel de miolo claro com ponto central (área pela raiz do número de
   * PPGs), malha da coordenadora a cada parceira em traço verde com casco
   * na cor do fundo, rótulos em chip. Sem animação. Um só brilho: a UFG.
   * ------------------------------------------------------------------ */
  E['anel-traco'] = {
    classe: 'estilo-anel-traco',
    raio: function (ppgs, maxPpg) { return 7 + Math.sqrt(ppgs / maxPpg) * 15; },
    largura: function (p, detalhe) { return Math.max(String(p.sigla).length * 7.4, detalhe.length * 5.8) + 30; },
    defs: function (ctx) {
      return '<filter id="at-brilho" x="-60%" y="-60%" width="220%" height="220%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="5"></feGaussianBlur></filter>'
        + '<filter id="at-sombra" x="-10%" y="-25%" width="120%" height="160%" color-interpolation-filters="sRGB">'
        + '<feDropShadow dx="0" dy="1" stdDeviation="1.5" flood-color="#000000" flood-opacity="' + (ctx.escuro ? '0' : '0.10') + '"></feDropShadow></filter>';
    },
    pais: function (ctx) {
      if (!ctx.pais) return '';
      return '<path class="at-pais" d="' + ctx.pais + '" fill="none" stroke="' + (ctx.escuro ? '#4d4d52' : '#b5b5b0') + '" stroke-width="1.2" stroke-linejoin="round"></path>';
    },
    estado: function (cor, ctx) {
      const e = ctx.escuro;
      if (!cor) return { fill: e ? '#2a2a2b' : '#e9e9e6', stroke: e ? '#1E1E1E' : '#fafafa', width: 0.6, extra: ' stroke-linejoin="round"' };
      return {
        fill: cor, stroke: e ? cor : escurecer(cor, 0.7), width: 1.4,
        extra: ' fill-opacity="' + (e ? '0.26' : '0.28') + '" stroke-opacity="' + (e ? '0.9' : '1') + '" stroke-linejoin="round"',
      };
    },
    malha: function (ctx) {
      const h = hub(ctx);
      const corTraco = ctx.escuro ? clarear(ctx.primaria, 0.35) : ctx.primaria;
      const casco = ctx.escuro ? '#1E1E1E' : '#fafafa';
      let segs = [];
      ctx.pontos.forEach(function (p) {
        if (p === h) return;
        const dx = p.x - h.x, dy = p.y - h.y, c = Math.hypot(dx, dy) || 1, ux = dx / c, uy = dy / c;
        const a = h.rr + 4, b = p.rr + 4;
        segs.push({ a: { x: h.x + ux * a, y: h.y + uy * a }, b: { x: p.x - ux * b, y: p.y - uy * b } });
      });
      return '<g class="at-casco">' + segs.map(function (s) { return linha('at-casco-linha', s.a, s.b, ' stroke="' + casco + '"'); }).join('') + '</g>'
        + '<g class="at-traco">' + segs.map(function (s) { return linha('at-traco-linha', s.a, s.b, ' stroke="' + corTraco + '"'); }).join('') + '</g>';
    },
    marca: function (p, rr, ctx) {
      const X = f1(p.x), Y = f1(p.y), coord = p === hub(ctx);
      const miolo = ctx.escuro ? '#252526' : '#ffffff';
      return (coord ? '<circle class="at-brilho" cx="' + X + '" cy="' + Y + '" r="' + f1(rr + 3) + '" fill="' + p.cor + '" filter="url(#at-brilho)" opacity="' + (ctx.escuro ? '0.55' : '0.40') + '"></circle>' : '')
        + '<circle cx="' + X + '" cy="' + Y + '" r="' + f1(rr + 4) + '" fill="none" stroke="' + p.cor + '" stroke-width="1" stroke-opacity="0.35"></circle>'
        + '<circle class="at-anel" cx="' + X + '" cy="' + Y + '" r="' + f1(rr) + '" fill="' + miolo + '" stroke="' + p.cor + '" stroke-width="' + (coord ? 3 : 2.5) + '"></circle>'
        + '<circle cx="' + X + '" cy="' + Y + '" r="' + (coord ? 4 : 3) + '" fill="' + p.cor + '"></circle>';
    },
    rotulo: function (p, posto, detalhe) {
      return grupoRotulo(p, posto, 'at-chip')
        + '<text class="map-label-name" text-anchor="' + posto.anc + '">' + esc(p.sigla) + '</text>'
        + '<text class="map-label-detail" y="13" text-anchor="' + posto.anc + '">' + esc(detalhe) + '</text>'
        + '</g>';
    },
    rotuloFundo: { pad: [8, 5], rx: 6, classe: 'at-chip-bg', filtro: 'url(#at-sombra)', ponto: { r: 3.5 }, guia: true },
    legendaItem: function (i) {
      return '<span class="leg-item"><span class="leg-dot" style="border-color:' + esc(i.cor) + '"></span>'
        + esc(i.sigla) + ' <span class="leg-count">(' + esc(i.ppgs) + ')</span></span>';
    },
  };

  /* ------------------------------------------------------------------
   * Como era: o desenho da página de divulgação (pos-ufg.com/gaia), pixel a
   * pixel. Fica aqui como referência de comparação; em produção vale o
   * `padrao` de abertura.js (a proposta C, Relatório Anual, escolhida em
   * 02/10/2026).
   * ------------------------------------------------------------------ */
  E['divulgacao'] = {
    classe: 'estilo-divulgacao',
    raio: function (ppgs, maxPpg) { return 6 + (ppgs / maxPpg) * 18; },
    largura: function (p, detalhe) { return Math.max(String(p.sigla).length * 7.2, detalhe.length * 5.7); },
    defs: function () { return ''; },
    pais: function () { return ''; },
    estado: function (cor, ctx) {
      const e = ctx.escuro;
      return {
        fill: cor ? cor + (e ? '35' : '20') : (e ? '#2D2D2D' : '#e0e0de'),
        stroke: cor ? (e ? cor + '80' : cor) : (e ? '#444' : '#fff'),
        width: cor ? 1.5 : 0.5,
      };
    },
    malha: function (ctx) {
      const P = ctx.pontos;
      let s = '';
      for (let i = 0; i < P.length; i++) {
        for (let j = i + 1; j < P.length; j++) {
          s += linha('dv-linha', P[i], P[j], ' stroke="' + (ctx.escuro ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.25)') + '" stroke-width="0.5" stroke-dasharray="4,6"');
        }
      }
      return s;
    },
    marca: function (p, rr) {
      return '<circle cx="' + f1(p.x) + '" cy="' + f1(p.y) + '" r="' + f1(rr + 8) + '" fill="' + p.cor + '" opacity="0.15"></circle>'
        + '<circle cx="' + f1(p.x) + '" cy="' + f1(p.y) + '" r="' + f1(rr) + '" fill="' + p.cor + '" stroke="#fff" stroke-width="2"></circle>';
    },
    rotulo: function (p, posto, detalhe) {
      return '<g class="map-label dv-rotulo" transform="translate(' + f1(p.x + posto.dx) + ',' + f1(p.y + posto.dy) + ')">'
        + '<text class="map-label-name" text-anchor="' + posto.anc + '">' + esc(p.sigla) + '</text>'
        + '<text class="map-label-detail" y="14" text-anchor="' + posto.anc + '">' + esc(detalhe) + '</text>'
        + '</g>';
    },
    rotuloFundo: null,
    legendaItem: function (i) {
      return '<span class="leg-item"><span class="leg-dot" style="background:' + esc(i.cor) + '"></span>' + esc(i.sigla) + ' (' + esc(i.ppgs) + ')</span>';
    },
  };

  /* ==================================================================
   * Propostas de BASE do mapa (02/10/2026): só o que está por baixo das
   * instituições. Marcas, rótulos, raios e pontilhado são os do `padrao`,
   * herdados sem mudança. O que cada proposta troca: o oceano, os países
   * vizinhos (do world.json que o globo já traz), as linhas de coordenadas,
   * a cor dos estados e da costa, e, numa delas, uma sombra de relevo.
   * ================================================================== */

  /** Os <defs> do estilo padrão (gradientes dos raios, sombra dos cartões), para somar aos da proposta. */
  function defsPadrao(ctx) {
    const P = window.CGT_ABERTURA_ESTILOS && window.CGT_ABERTURA_ESTILOS.padrao;
    return P && typeof P.defs === 'function' ? P.defs(ctx) : '';
  }

  let _vizinhos = null;
  /** Os países vizinhos do Brasil, do world.json do globo, filtrados ao enquadramento. */
  function carregarVizinhos() {
    if (_vizinhos) return Promise.resolve(_vizinhos);
    return fetch('/redes/hero-globo/data/world.json', { cache: 'force-cache' })
      .then(function (r) { if (!r.ok) throw new Error('world.json ' + r.status); return r.json(); })
      .then(function (topo) {
        if (!window.topojson) throw new Error('sem topojson');
        const fc = window.topojson.feature(topo, topo.objects.countries);
        _vizinhos = fc.features.filter(function (f) {
          const nome = (f.properties || {}).name;
          return nome !== 'Brazil' && dentroDaCaixa(f.geometry, -95, -50, -15, 25);
        }).map(function (f) { return f.geometry; });
        return _vizinhos;
      });
  }
  function dentroDaCaixa(g, x0, y0, x1, y1) {
    const partes = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    return partes.some(function (pol) {
      return (pol[0] || []).some(function (pt) { return pt[0] >= x0 && pt[0] <= x1 && pt[1] >= y0 && pt[1] <= y1; });
    });
  }
  /** O gancho `preparar` que as quatro usam: deixa `ctx.vizinhos` pronto (um `d` só). */
  function prepararBase(ctx) {
    return carregarVizinhos().then(function (lista) {
      ctx.vizinhos = lista.map(function (g) { return ctx.caminho(g, ctx.proj); }).join(' ');
    }).catch(function () { ctx.vizinhos = ''; });
  }
  function oceano(ctx, cls, fill) {
    return '<rect class="' + cls + '" x="0" y="0" width="' + ctx.L + '" height="' + ctx.A + '" rx="14"' + (fill ? ' fill="' + fill + '"' : '') + '></rect>';
  }
  function vizinhos(ctx, cls) {
    return ctx.vizinhos ? '<path class="' + cls + '" d="' + ctx.vizinhos + '"></path>' : '';
  }
  /** Meridianos e paralelos a cada 10 graus, com os rótulos nas bordas. */
  function graticula(ctx, cls, comRotulo) {
    let s = '';
    for (let lon = -90; lon <= -20; lon += 10) {
      const x = ctx.proj(lon, 0)[0];
      if (x <= 2 || x >= ctx.L - 2) continue;
      s += '<line class="' + cls + '" x1="' + f1(x) + '" y1="0" x2="' + f1(x) + '" y2="' + ctx.A + '"></line>';
      if (comRotulo) s += '<text class="' + cls + '-rotulo" x="' + f1(x + 3) + '" y="' + (ctx.A - 6) + '">' + Math.abs(lon) + '°O</text>';
    }
    for (let lat = -40; lat <= 20; lat += 10) {
      const y = ctx.proj(0, lat)[1];
      if (y <= 2 || y >= ctx.A - 2) continue;
      s += '<line class="' + cls + '" x1="0" y1="' + f1(y) + '" x2="' + ctx.L + '" y2="' + f1(y) + '"></line>';
      if (comRotulo && lat !== 0) s += '<text class="' + cls + '-rotulo" x="6" y="' + f1(y - 3) + '">' + Math.abs(lat) + '°' + (lat < 0 ? 'S' : 'N') + '</text>';
      if (comRotulo && lat === 0) s += '<text class="' + cls + '-rotulo" x="6" y="' + f1(y - 3) + '">Equador</text>';
    }
    return s;
  }

  /* 1. Atlas: o mapa de um atlas impresso. */
  E['atlas'] = {
    classe: 'estilo-atlas',
    preparar: prepararBase,
    fundo: function (ctx) {
      return oceano(ctx, 'pb-oceano') + graticula(ctx, 'pb-grat', true) + vizinhos(ctx, 'pb-vizinhos');
    },
  };

  /* 2. Relevo: sombra projetada e luz, o Brasil com volume. */
  E['relevo'] = {
    classe: 'estilo-relevo',
    preparar: prepararBase,
    defs: function (ctx) {
      // Os defs do padrão (gradientes dos raios, sombra dos cartões) ficam;
      // sobrescrever `defs` sem eles apaga os raios da coordenadora.
      return defsPadrao(ctx)
        + '<filter id="pb-sombra" x="-10%" y="-10%" width="125%" height="125%" color-interpolation-filters="sRGB">'
        + '<feGaussianBlur stdDeviation="7"></feGaussianBlur></filter>'
        + '<linearGradient id="pb-luz" gradientUnits="userSpaceOnUse" x1="120" y1="40" x2="640" y2="560">'
        + '<stop class="pb-luz-a" offset="0"></stop><stop class="pb-luz-b" offset="1"></stop></linearGradient>'
        + '<radialGradient id="pb-vinheta" cx="50%" cy="45%" r="70%">'
        + '<stop class="pb-vinheta-a" offset="0"></stop><stop class="pb-vinheta-b" offset="1"></stop></radialGradient>';
    },
    fundo: function (ctx) {
      // A sombra é o próprio contorno do país, borrado e deslocado.
      const sombra = ctx.pais ? '<path class="pb-sombra" d="' + ctx.pais + '" transform="translate(3,6)" filter="url(#pb-sombra)"></path>' : '';
      return oceano(ctx, 'pb-oceano', 'url(#pb-vinheta)') + vizinhos(ctx, 'pb-vizinhos') + sombra;
    },
  };

  /* 3. Verde institucional: base monocromática na cor da rede. */
  E['verde'] = {
    classe: 'estilo-verde',
    preparar: prepararBase,
    fundo: function (ctx) {
      return oceano(ctx, 'pb-oceano') + graticula(ctx, 'pb-grat', false) + vizinhos(ctx, 'pb-vizinhos');
    },
  };

  /* 4. Azul-noite: continuidade com o globo acima. */
  E['noite'] = {
    classe: 'estilo-noite',
    preparar: prepararBase,
    defs: function (ctx) {
      return defsPadrao(ctx) + '<radialGradient id="pb-noite" cx="50%" cy="40%" r="75%">'
        + '<stop offset="0" stop-color="#17325C"></stop><stop offset="1" stop-color="#0B1B33"></stop></radialGradient>';
    },
    fundo: function (ctx) {
      return oceano(ctx, 'pb-oceano', 'url(#pb-noite)') + graticula(ctx, 'pb-grat', false) + vizinhos(ctx, 'pb-vizinhos');
    },
  };

  /* ==================================================================
   * Bases RASTER (02/10/2026): uma imagem de domínio público, reprojetada
   * para a mesma projeção do mapa (automacao/previa-painel/reprojetar.py),
   * por baixo do vetor. Fora do Brasil, um véu de foco; os estados ficam
   * transparentes com divisas finas, para o relevo aparecer; os da rede
   * levam a tinta da instituição. Marcas, rótulos e raios: os do padrão.
   *   satelite  NASA Blue Marble (2004, com topografia e batimetria)
   *   natural   Natural Earth I, relevo sombreado em cores naturais
   *   suave     Natural Earth II, relevo sombreado em cores suaves
   *   cinza     Natural Earth Gray, relevo sombreado e fundo oceânico em cinza
   * ================================================================== */
  function baseRaster(nome, arquivo, graticulaFina) {
    return {
      classe: 'estilo-' + nome,
      defs: function (ctx) {
        // A máscara de foco: branco fora do Brasil (véu aplicado), preto dentro.
        return defsPadrao(ctx)
          + '<mask id="pb-foco-' + nome + '"><rect x="0" y="0" width="' + ctx.L + '" height="' + ctx.A + '" fill="white"></rect>'
          + (ctx.pais ? '<path d="' + ctx.pais + '" fill="black"></path>' : '') + '</mask>';
      },
      fundo: function (ctx) {
        return '<image class="pb-raster" href="' + arquivo + '" x="0" y="0" width="' + ctx.L + '" height="' + ctx.A + '" preserveAspectRatio="none"></image>'
          + '<rect class="pb-veu" x="0" y="0" width="' + ctx.L + '" height="' + ctx.A + '"></rect>'
          + '<rect class="pb-foco" x="0" y="0" width="' + ctx.L + '" height="' + ctx.A + '" mask="url(#pb-foco-' + nome + ')"></rect>'
          + (graticulaFina ? graticula(ctx, 'pb-grat', false) : '');
      },
    };
  }
  E['satelite'] = baseRaster('satelite', '/redes/painel/data/base-satelite.jpg', false);
  E['natural'] = baseRaster('natural', '/redes/painel/data/base-natural.jpg', true);
  /* Como era: a base cinza vetorial, sem imagem (o padrão até 02/10/2026). */
  E['vetor'] = { classe: 'estilo-vetor', fundo: function () { return ''; } };
  E['cinza'] = baseRaster('cinza', '/redes/painel/data/base-cinza.jpg', true);

  /* A lista que a página de comparação mostra, na ordem. */
  window.CGT_ABERTURA_PROPOSTAS_LISTA = [
    { chave: 'padrao', nome: 'Em produção: Relevo suave (proposta 7, escolhida em 02/10/2026)', ideia: 'Relevo sombreado em cores suaves (Natural Earth II), com véu de foco fora do Brasil e linhas de coordenadas finas; os estados da rede levam a tinta da instituição.' },
    { chave: 'vetor', nome: 'Como era: base cinza vetorial', ideia: 'Brasil em cinza-claro sobre o papel da página, sem oceano nem vizinhos.' },
    { chave: 'satelite', nome: 'Proposta 5: Satélite', ideia: 'Imagem de satélite da NASA (Blue Marble, com topografia e fundo do mar) por baixo do vetor; fora do Brasil um véu escuro. O mapa mais real que existe; os cartões brancos e os discos saltam da imagem.' },
    { chave: 'natural', nome: 'Proposta 6: Relevo natural', ideia: 'Relevo sombreado em cores naturais (Natural Earth I): verdes nas planícies, ocres nos planaltos, o oceano em azul com a plataforma continental. Vê-se a Amazônia, o Cerrado, as serras.' },
    { chave: 'cinza', nome: 'Proposta 8: Relevo cinza', ideia: 'Relevo sombreado e fundo oceânico em escala de cinza (Natural Earth Gray): o relevo aparece, mas a única cor do mapa é a das instituições. A base mais sóbria e profissional.' },
    { chave: 'atlas', nome: 'Proposta 1: Atlas', ideia: 'Vetorial: oceano azul-claro, vizinhos em cinza-pedra, Brasil em marfim, costa marcada, coordenadas com o Equador nomeado.' },
    { chave: 'relevo', nome: 'Proposta 2: Relevo', ideia: 'Vetorial: sombra projetada sobre o continente e degradê de luz; vizinhos ao fundo, oceano quase branco.' },
    { chave: 'verde', nome: 'Proposta 3: Verde institucional', ideia: 'Vetorial: base monocromática na cor da rede.' },
    { chave: 'noite', nome: 'Proposta 4: Azul-noite', ideia: 'Vetorial: oceano azul-noite, Brasil em azul-ardósia, continuidade com o globo.' },
  ];

  window.CGT_ABERTURA_PROPOSTAS_UTIL = { esc: esc, f1: f1, idSeguro: idSeguro, escurecer: escurecer, clarear: clarear };
})();
