/* ======================================================================
   mapa-brasil.js: o mapa do Brasil em SVG, sem d3.

   Duas telas desenham o mesmo mapa com as instituições da rede: a abertura
   pública (/{rede}) e o painel. O que elas têm em comum mora aqui (carregar
   a topologia, projetar, traçar cada estado, achar o centro de cada UF) e
   o que é delas (classes, rótulos, cores) fica em cada uma.

   NÃO HÁ d3. A página de divulgação de onde este mapa veio usava d3 mais
   topojson, uns 250 KB; a projeção de Mercator são oito linhas e o caminho de
   um estado é uma concatenação de pontos. Sobra o `topojson-client`, 10 KB, o
   mesmo que o widget do globo já carrega. E o mapa vem do próprio
   repositório (`/redes/painel/data/bra.topo.json`), não de CDN de terceiro:
   é tela de abertura, aberta por quem ainda não entrou, e não deve depender
   de um domínio que ninguém aqui controla.

   Exposto como `window.CGT_MAPA_BRASIL`, global e não ES module, pelo mesmo
   motivo de db.js: os controladores que o usam são scripts clássicos.
   ====================================================================== */
(function () {
  'use strict';

  if (window.CGT_MAPA_BRASIL) return;

  const TOPO_URL = '/redes/painel/data/bra.topo.json';
  const ESTADOS_URL = '/assets/dados/estados.json';
  const TOPOJSON_CDN = 'https://cdn.jsdelivr.net/npm/topojson-client@3/dist/topojson-client.min.js';

  let _geo = null;
  let _pais = null;
  let _porNome = null;

  function carregarScript(src) {
    return new Promise(function (ok, erro) {
      const s = document.createElement('script');
      s.src = src;
      s.onload = function () { ok(); };
      s.onerror = function () { erro(new Error('não carregou ' + src)); };
      document.head.appendChild(s);
    });
  }

  /** Normaliza nome de estado para casar com o catálogo do IBGE. */
  function chaveNome(s) {
    return String(s == null ? '' : s)
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  /**
   * A topologia já convertida em Features, uma por estado.
   *
   * `topojson.feature()` devolve Features, cujo `type` é 'Feature'; as
   * coordenadas estão em `.geometry`. Quem passar a Feature inteira para
   * `caminho()` recebe um mapa em branco, sem erro. Foi assim que o primeiro
   * mapa do painel nasceu com 27 estados de `d=""`.
   */
  async function geo() {
    if (_geo) return _geo;
    if (!window.topojson) await carregarScript(TOPOJSON_CDN);
    const r = await fetch(TOPO_URL, { cache: 'force-cache' });
    if (!r.ok) throw new Error('mapa não encontrado (HTTP ' + r.status + ')');
    const topo = await r.json();
    const chave = Object.keys(topo.objects)[0];
    _geo = window.topojson.feature(topo, topo.objects[chave]);
    // O contorno do país é a união dos estados: `merge` dissolve as
    // fronteiras internas. Serve para um traço de borda mais firme.
    try { _pais = window.topojson.merge(topo, topo.objects[chave].geometries); } catch (_) { _pais = null; }
    return _geo;
  }

  /** nome do estado -> sigla, pelo catálogo do IBGE que o repositório já tem. */
  async function porNome() {
    if (_porNome) return _porNome;
    const mapa = {};
    try {
      const r = await fetch(ESTADOS_URL, { cache: 'force-cache' });
      const j = await r.json();
      (j.estados || []).forEach(function (e) { mapa[chaveNome(e.nome)] = e.sigla; });
    } catch (_) { /* segue com os ids `BR.XX`, que cobrem quase tudo */ }
    _porNome = mapa;
    return mapa;
  }

  /**
   * Mercator, sem biblioteca.
   *
   * É a mesma projeção que `d3.geoMercator().center(c).scale(k).translate(t)`
   * calcula: x cresce com a longitude e y com o logaritmo da tangente da
   * latitude.
   */
  function projetor(centro, escala, deslocamento) {
    const rad = Math.PI / 180;
    const y0 = Math.log(Math.tan(Math.PI / 4 + (centro[1] * rad) / 2));
    return function (lon, lat) {
      const x = escala * (lon - centro[0]) * rad;
      const y = -escala * (Math.log(Math.tan(Math.PI / 4 + (lat * rad) / 2)) - y0);
      return [deslocamento[0] + x, deslocamento[1] + y];
    };
  }

  /** Um `d` de <path> a partir dos anéis de um Polygon ou MultiPolygon. */
  function caminho(geometria, proj) {
    const partes = geometria.type === 'Polygon' ? [geometria.coordinates]
      : geometria.type === 'MultiPolygon' ? geometria.coordinates : [];
    let d = '';
    partes.forEach(function (poligono) {
      poligono.forEach(function (anel) {
        for (let i = 0; i < anel.length; i++) {
          const p = proj(anel[i][0], anel[i][1]);
          d += (i === 0 ? 'M' : 'L') + p[0].toFixed(1) + ',' + p[1].toFixed(1);
        }
        d += 'Z';
      });
    });
    return d;
  }

  /**
   * O centro de um estado, para pousar a marca da instituição.
   *
   * É o centro da caixa do MAIOR anel, e não a média de todos os pontos:
   * estado com ilhas ou litoral recortado tem muito ponto de um lado só, e a
   * média puxa a marca para fora do corpo do estado.
   */
  function centro(geometria) {
    const partes = geometria.type === 'Polygon' ? [geometria.coordinates]
      : geometria.type === 'MultiPolygon' ? geometria.coordinates : [];
    let maior = null, maiorN = -1;
    partes.forEach(function (poligono) {
      const anel = poligono[0] || [];
      if (anel.length > maiorN) { maiorN = anel.length; maior = anel; }
    });
    if (!maior || !maior.length) return null;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    maior.forEach(function (p) {
      if (p[0] < x0) x0 = p[0];
      if (p[0] > x1) x1 = p[0];
      if (p[1] < y0) y0 = p[1];
      if (p[1] > y1) y1 = p[1];
    });
    return [(x0 + x1) / 2, (y0 + y1) / 2];
  }

  /**
   * A mesma geometria sem os polígonos cuja caixa (em graus) seja menor que
   * `minimo` nos dois eixos. Marajó e Ilhabela passam; Noronha e Trindade não.
   */
  function semIlhasMinusculas(geometria, minimo) {
    if (!geometria || geometria.type !== 'MultiPolygon') return geometria;
    const grandes = geometria.coordinates.filter(function (poligono) {
      const anel = poligono[0] || [];
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      anel.forEach(function (p) {
        if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0];
        if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1];
      });
      return Math.max(x1 - x0, y1 - y0) >= minimo;
    });
    return { type: 'MultiPolygon', coordinates: grandes };
  }

  /** UF de cada feature: do id (`BR.GO`) e, quando ele falta, pelo nome. */
  function ufDaFeature(f, nomes) {
    const m = String(f.id || '').match(/^BR\.([A-Z]{2})$/);
    if (m) return m[1];
    return nomes[chaveNome(f.properties && f.properties.name)] || null;
  }

  /**
   * Tudo o que um desenho precisa, de uma vez: os estados com UF, caminho e
   * centro já projetados.
   *
   *   const { estados, proj } = await preparar({ largura, altura, centro, escala });
   *   estados: [{ uf, d, centro: [x, y] }]
   */
  async function preparar(opts) {
    const o = Object.assign({ largura: 700, altura: 580, centro: [-52, -15], escala: 750 }, opts || {});
    const proj = projetor(o.centro, o.escala, [o.largura / 2, o.altura / 2]);
    const g = await geo();
    const nomes = await porNome();
    const estados = g.features.map(function (f) {
      const c = centro(f.geometry);
      return {
        uf: ufDaFeature(f, nomes),
        d: caminho(f.geometry, proj),
        centro: c ? proj(c[0], c[1]) : null,
      };
    });
    return {
      estados: estados, proj: proj, largura: o.largura, altura: o.altura,
      // `pais`: o `d` do contorno externo do Brasil, ou '' se o merge falhou.
      // Sem as ilhas oceânicas (Noronha, Trindade): com um traço de contorno
      // elas viram dois pontos soltos no oceano, que parecem sujeira.
      pais: _pais ? caminho(semIlhasMinusculas(_pais, 0.4), proj) : '',
    };
  }

  window.CGT_MAPA_BRASIL = { preparar, projetor, caminho, centro, chaveNome };
})();
